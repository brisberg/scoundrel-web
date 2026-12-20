---
name: run-scoundrel-web
description: Run, start, build, test, screenshot, or play the Scoundrel web card game. Use when asked to launch the app, drive or click through the UI, play a game in the browser, take a screenshot, check for console errors, or verify a client change actually works.
---

Scoundrel is a Vite + React static web app. Agents drive it with `.claude/skills/run-scoundrel-web/driver.mjs`, a Playwright script that starts its own Vite dev server, runs headless Chromium, and executes commands piped on stdin. All paths are relative to the repo root.

## Prerequisites

Verified on macOS (Apple Silicon) with Node 26 and npm 11 from Homebrew. `playwright` is a devDependency. Its browser is downloaded separately, once per machine (into `~/Library/Caches/ms-playwright/`):

```bash
npm install
npx playwright install --only-shell chromium
```

## Run (agent path)

Pipe commands to the driver, one per line. It starts Vite on port 5199 (or the next free port), runs the commands in order, stops at the first failure (exit 1), and shuts everything down at the end of input.

```bash
node .claude/skills/run-scoundrel-web/driver.mjs <<'EOF'
open 42
state
shot 1-start
avoid
move 0
undo
autoplay
shot 2-gameover
replay
state
errors
EOF
```

Screenshots go to `$SHOTS_DIR` (default `$TMPDIR/scoundrel-shots/<name>.png`). The `shot` command prints the full path. **Open the PNG and look at it.**

| command | what it does |
|---|---|
| `open [seed]` | Load the app. With a seed, loads `?seed=N`: the same seed always deals the same game. |
| `state` | JSON of what's on screen: status, health, dungeon/discard counts, turn progress, whether avoid is enabled, room cards with their button labels and highlight, weapon and slain stack, game-over score and seed. |
| `move <i> [label prefix]` | Click an action button under room card `i`, e.g. `move 2 Drink` or `move 0 Fight with weapon`. The prefix must match exactly one button; with only one button, omit it. |
| `avoid` / `undo` / `new` / `replay` | Click Avoid room, Undo, header New game (random seed), or game-over "Replay this seed". |
| `autoplay [max]` | Click the first action button until the game ends (default max 300). Ends in a loss almost every time. |
| `shot <name>` | Screenshot after waiting 400 ms for CSS transitions. |
| `errors` | Console errors/warnings and uncaught page errors so far (`none` if clean). |
| `eval <js>` | Evaluate a JS expression in the page and print it as JSON. |

To drive a dev server that is already running instead of starting one, set `SCOUNDREL_URL`:

```bash
SCOUNDREL_URL=http://localhost:5173/ node .claude/skills/run-scoundrel-web/driver.mjs <<'EOF'
open 7
eval location.href
errors
EOF
```

## Run (human path)

```bash
npm run dev       # http://localhost:5173/. Add ?seed=N for a specific game. Ctrl-C to stop.
npm run build     # typecheck + static build into dist/
npm run preview   # serve dist/
```

## Test

```bash
npm run typecheck
npm test
```

The engine has 117 Vitest tests, all passing, in about 0.6 s. There are no client tests; use the driver.

## Gotchas

- **Use `?seed=N` for reproducible runs.** Without it the app picks a random seed, so `state` and screenshots differ on every run. The seed is shown only on the game-over dialog, since mid-game it would reveal the deck order.
- **Vite 8 locks the project to one CLI dev server.** If anyone (e.g. the user) already has `npm run dev` running, a second `npm run dev` fails with `Found another Vite dev process for this project at http://localhost:5173/`. The driver isn't affected: it uses Vite's `createServer` API, which ignores the lock. To reuse the existing server, set `SCOUNDREL_URL` (see above). Never kill a dev server you didn't start.
- **The health bar animates (250 ms).** A screenshot right after a move shows a stale width. The `shot` command waits 400 ms; do the same if you screenshot some other way.
- **`move` matches button-label prefixes, which change with the game.** Labels include the health change ("Fight barehanded (−13)", "Drink (±0)"), so run `state` first and use a stable prefix such as `Fight with weapon`, `Fight barehanded`, `Drink`, `Equip` or `Discard`.
- **The driver reads all of stdin before running anything.** It's a script, not an interactive REPL: you can't feed it commands one at a time under tmux. (A readline `for await` loop over piped stdin quit silently after the first command, which is why it works this way.)
- **`npm install` prints `install-scripts` warnings for `fsevents`.** They're harmless: Vite and Playwright work without the blocked script.

## Troubleshooting

- **`browserType.launch: Executable doesn't exist at …/ms-playwright/chromium_headless_shell-<N>/…`**: the installed `playwright` version expects a browser build that isn't downloaded. Run `npx playwright install --only-shell chromium`.
- **`ERROR: page.goto: net::ERR_CONNECTION_REFUSED`** with `SCOUNDREL_URL` set: nothing is listening there (often a second `npm run dev` that died on the Vite lock above). Check with `lsof -nP -iTCP:5173 -sTCP:LISTEN`, or unset `SCOUNDREL_URL` and let the driver start its own server.
- **`ERROR: move 0 "X": expected 1 match in [...]`**: the prefix matched zero or several buttons. The error lists the actual labels; pick a prefix from those.
