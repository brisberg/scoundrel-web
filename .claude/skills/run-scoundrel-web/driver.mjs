#!/usr/bin/env node
// Drives the Scoundrel web client in headless Chromium.
// Starts its own Vite dev server (unless SCOUNDREL_URL is set), reads one command per line
// from stdin, prints results, and shuts everything down at EOF. Exits 1 on the first failed command.
//
//   node .claude/skills/run-scoundrel-web/driver.mjs <<'EOF'
//   open 42
//   state
//   move 0 Fight
//   shot after-fight
//   EOF

import { mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const SHOTS = process.env.SHOTS_DIR ?? path.join(tmpdir(), 'scoundrel-shots');
mkdirSync(SHOTS, { recursive: true });

let vite = null;
let baseUrl = process.env.SCOUNDREL_URL;
if (!baseUrl) {
  const { createServer } = await import(path.join(ROOT, 'node_modules/vite/dist/node/index.js'));
  vite = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5199, strictPort: false } });
  await vite.listen();
  baseUrl = vite.resolvedUrls.local[0];
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
const consoleLog = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') consoleLog.push(`${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => consoleLog.push(`pageerror: ${e.message}`));

/** Snapshot of everything visible, read from the DOM (what a player sees). */
async function readState() {
  return page.evaluate(() => {
    const text = (el) => el?.textContent?.trim() ?? null;
    const over = document.querySelector('.gameover');
    const stats = [...document.querySelectorAll('.status__stat .status__value')].map(text);
    const weaponCard = document.querySelector('.weapon__stack > .card .card__corner');
    return {
      status: over ? text(over.querySelector('h2')) : 'playing',
      health: text(document.querySelector('.healthbar__text')),
      dungeon: Number(stats[0]),
      discard: Number(stats[1]),
      progress: text(document.querySelector('.room__header .muted')),
      avoidEnabled: !document.querySelector('.room__header button')?.disabled,
      room: [...document.querySelectorAll('.room__slot')].map((slot, index) => ({
        index,
        card: text(slot.querySelector('.card__corner')),
        highlighted: !!slot.querySelector('.card--highlight'),
        buttons: [...slot.querySelectorAll('.room__actions button')].map(text),
      })),
      weapon: weaponCard
        ? { card: text(weaponCard), slain: [...document.querySelectorAll('.weapon__slain .card__corner')].map(text) }
        : null,
      gameOver: over ? { score: text(over.querySelector('.gameover__score')), seed: text(over.querySelector('.muted')) } : null,
    };
  });
}

const clickButton = (name) => page.getByRole('button', { name, exact: true }).click({ timeout: 2000 });

const commands = {
  /** open [seed]: load the app, optionally with ?seed=N for a reproducible game. */
  async open(seed) {
    await page.goto(seed ? `${baseUrl}?seed=${seed}` : baseUrl);
    await page.waitForSelector('.room__slot');
    return `opened ${page.url()}`;
  },
  async state() {
    return JSON.stringify(await readState(), null, 2);
  },
  /** move <roomIndex> [label prefix]: click a card's action button, e.g. `move 2 Drink`. */
  async move(index, ...label) {
    const prefix = label.join(' ');
    const buttons = page.locator('.room__slot').nth(Number(index)).locator('.room__actions button');
    const all = await buttons.allTextContents();
    const matches = all.filter((t) => t.startsWith(prefix));
    if (matches.length !== 1) throw new Error(`move ${index} "${prefix}": expected 1 match in [${all.join(' | ')}]`);
    await buttons.filter({ hasText: matches[0] }).click();
    return `clicked "${matches[0]}"`;
  },
  async avoid() {
    await clickButton('Avoid room');
    return 'avoided';
  },
  async undo() {
    await clickButton('Undo');
    return 'undone';
  },
  /** new: header "New game" (random seed). */
  async new() {
    await page.locator('.app__controls').getByRole('button', { name: 'New game' }).click();
    return 'new game';
  },
  /** replay: "Replay this seed" on the game-over dialog. */
  async replay() {
    await clickButton('Replay this seed');
    return 'replayed';
  },
  /** autoplay [maxMoves]: click the first action button repeatedly until the game ends. */
  async autoplay(max = '300') {
    let moves = 0;
    while (!(await page.$('.gameover')) && moves < Number(max)) {
      await page.locator('.room__actions button').first().click();
      moves++;
    }
    return `${moves} moves; ${(await readState()).status}`;
  },
  /** shot <name>: screenshot to $SHOTS_DIR/<name>.png. */
  async shot(name = 'screenshot') {
    const file = path.join(SHOTS, `${name}.png`);
    // Let CSS transitions (health bar: 250ms) finish, or the shot shows a stale bar width.
    await page.waitForTimeout(400);
    await page.screenshot({ path: file });
    return file;
  },
  /** errors: console errors/warnings and uncaught exceptions seen so far. */
  async errors() {
    return consoleLog.length ? consoleLog.join('\n') : 'none';
  },
  /** eval <js>: evaluate an expression in the page. */
  async eval(...js) {
    return JSON.stringify(await page.evaluate(js.join(' ')));
  },
};

let failed = false;
// Read the whole script first: piped stdin can end while a command is still awaiting.
const script = readFileSync(0, 'utf8').split('\n');
for (const line of script) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const [name, ...args] = trimmed.split(/\s+/);
  console.log(`> ${trimmed}`);
  try {
    const run = commands[name];
    if (!run) throw new Error(`unknown command; known: ${Object.keys(commands).join(', ')}`);
    console.log(await run(...args));
  } catch (e) {
    console.log(`ERROR: ${e.message.split('\n')[0]}`);
    failed = true;
    break;
  }
}

await browser.close();
await vite?.close();
process.exit(failed ? 1 : 0);
