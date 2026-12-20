# Tech Stack

## Goals

- Rapid prototype, written in TypeScript end to end.
- Deployable as a **static site** with no backend, servers, or database for v1.
- The rules engine (`src/engine/`) is view-agnostic, has **zero runtime dependencies**, and is unit-testable without a DOM.
- The client (`src/client/`) can be restyled or replaced without touching game rules.

## Recommended Stack

| Concern | Choice | Why |
|---------|--------|-----|
| Language | **TypeScript** (strict mode) | Required. Strict mode catches state-shape bugs in the reducer. |
| Game engine | **Hand-written pure reducer** + seeded PRNG | Scoundrel is single-player with no turn order, no networking, and one shuffle. A framework adds conventions and dependency risk without paying for itself. See [Why No Game Framework](#why-no-game-framework). |
| UI | **React 19** | Largest ecosystem. The engine plugs in via `useReducer`. |
| Client state | React `useReducer` (start here). **Zustand** only if many distant components need the game state | One state object, one dispatch. Don't add a store library until prop-drilling actually hurts. |
| Build / dev server | **Vite** | Fast HMR, zero-config TS, outputs a static `dist/` folder. |
| Styling | **CSS Modules** (or plain CSS) | No runtime cost and no extra dependency. Only add Tailwind if the UI grows. |
| Animation | **CSS transitions** first; **Motion** (`motion/react`) only if card movement needs layout animations | Card games need deal/flip/move animations. Start without a library. |
| Card art | **SVG** in `src/client/assets/` | Resolution independent, small, easy to theme. |
| Testing | **Vitest** | Native to Vite and Jest-compatible. The engine gets most of the coverage. |
| Lint / format | **ESLint** (typescript-eslint) + **Prettier** | Standard. |
| Package manager | **npm** | Already installed. Commit `package-lock.json`. |
| Hosting | **GitHub Pages** via GitHub Actions (alternative: **Cloudflare Pages** / **Netlify**) | Free static hosting. Every push to `main` builds and deploys. |

## Architecture

```
src/
  engine/            # Pure TypeScript. No React, no DOM, no runtime dependencies.
    types.ts         # Card, Suit, GameState, Action, LegalMove, GameView, StepResult
    constants.ts     # MAX_HEALTH, ROOM_SIZE, CARDS_PER_TURN
    rng.ts           # Seeded PRNG (e.g. mulberry32) + Fisher–Yates shuffle
    rules/           # Pure functions: cards, combat, potion, room, scoring, legal actions
    reducer.ts       # createGame(seed) and step(state, action)
    view.ts          # toView(state): client-safe projection (hides Dungeon order)
    index.ts         # Public API surface for the client
    testing/         # Test-only fixtures (card parser, makeState); not exported from index.ts
    *.test.ts        # Vitest specs, next to the module they test
  client/            # Depends on engine's public API + React
    hooks/           # useScoundrel(): wraps the engine reducer in React state
    cardText.ts      # Card labels, suit symbols, move button labels (display only, no rules)
    App.tsx          # Top-level layout
    components/      # Card, Room, Dungeon, WeaponStack, HealthBar, GameOver...
    assets/          # SVG card faces, icons, fonts
    styles/
    main.tsx         # Vite entry point
```

**Dependency rule:** `client → engine`, never the reverse. Enforce it with an ESLint `no-restricted-imports` rule in `src/engine/`. The engine's `package.json` footprint is zero: it may import only from itself.

### Engine API (shape, not final signatures)

```ts
createGame(seed: number): GameState
step(state: GameState, action: Action): StepResult   // { ok: true, state } | { ok: false, error }
toView(state: GameState): GameView                    // what the UI is allowed to render
legalMoves(state: GameState): LegalMove[]             // every legal action + its kind and health change
```

- **Actions** are plain serializable objects: `{ type: 'avoidRoom' }` and `{ type: 'resolveCard', index, useWeapon? }`.
- **`step` is pure.** It never mutates its input and never throws on illegal moves. An illegal action returns `{ ok: false, error }` with a typed reason, so tests and the UI can tell *why* it was rejected.
- **State is plain, immutable data**, updated with spread/copy (the state is small; Immer is unnecessary). It must be JSON-serializable, so it can be saved, logged, and compared in tests.

### Randomness and Replay

The **only** random event in the game is the initial shuffle in `createGame(seed)`. Avoided rooms go to the bottom without shuffling (HR-4 in the [rules](Scoundrel-Rules.md)). As a result:

- A game is fully determined by `seed + action list`.
- **Undo** is free: keep a history array of states, or replay `actions.slice(0, -1)` from the seed.
- **Daily-seed** mode and bug reports ("seed 1234, actions […]") need no extra infrastructure.
- `Math.random()` is banned in the engine. The PRNG is a ~10-line function in `rng.ts`, so there is no dependency.

### Hidden Information

`GameState` holds the full Dungeon order. The client renders **only** `toView(state)`, which exposes the Dungeon's *count*, not its cards. In a client-only build the full state still sits in browser memory. That is acceptable for a single-player game: `toView` exists to stop the UI from accidentally rendering hidden cards, not to stop cheating.

### Client Integration

`useScoundrel(seed)` wraps `useReducer` around the engine:

- It holds `GameState` plus a history stack (for undo).
- It exposes `view`, `moves` (from `legalMoves`), `score`, `seed`, `lastError`, `canUndo`, `dispatch(action)`, `undo()`, and `newGame(seed?)`.
- `seed` is `null` until the game is over, because it would reveal the Dungeon order.
- On `{ ok: false }` it leaves state unchanged and sets `lastError` (also logged to the console in dev). This should be unreachable if the UI only dispatches `move.action` from `legalMoves`.

The UI never re-implements rules. Buttons, labels, highlights and previews all come from `legalMoves`:

- one button per move, with the label taken from `kind` (e.g. `drinkPotion` → "Drink (+5)", `discardPotion` → "Discard");
- highlight the weapon when any move has `kind === 'fightWithWeapon'`;
- show `healthChange` as the preview;
- dispatch `move.action` when clicked.

## Why No Game Framework

boardgame.io was considered and dropped:

- Its core value (multiplayer sync, turn order, per-player views, a lobby) is unused in a single-player game.
- The features we would use (seeded RNG, move validation, undo, log) are each a few lines in a pure reducer.
- Its last npm release is 0.50.2 (November 2022). Depending on it adds ESM/peer-dependency risk for no benefit.

Revisit this only if real-time online multiplayer becomes a goal. Async "same seed, compare scores" play does **not** need a framework.

## Deployment

1. `npm run build` (typecheck + `vite build`) produces `dist/`, a fully static site.
2. `vite.config.ts` uses `base: './'` (relative asset URLs), so the same build works at `/scoundrel-web/` on GitHub Pages or at any other path.
3. [.github/workflows/ci.yml](../.github/workflows/ci.yml) calls the shared workflows in [brisberg/ci](https://github.com/brisberg/ci):
   - `npm-test.yml` runs on every push: `npm ci`, then build, lint and test (each if present).
   - `npm-pages.yml` runs only on `main`, after the tests pass, and deploys `dist/` to GitHub Pages.

   Both are pinned to `@v2`, which is a moving tag in `brisberg/ci`. Changes to the shared workflows reach this repo without editing it.
4. One-time repo setting: **Settings → Pages → Source = "GitHub Actions"**. Without it, `npm-pages.yml` fails at its `configure-pages` step.

## Risks and Trade-offs

- **We own all engine code.** There is no framework to lean on, so correctness rests on tests. Mitigation: the rules doc is precise, the engine is pure, and every House Rule and edge case gets a dedicated Vitest case.
- **No debug panel out of the box.** Add a dev-only overlay that dumps the state as JSON and lists the action log. Build it only when needed.
- **Persistence.** v1 has none. Since a game is `seed + actions`, saving to `localStorage` is a single small JSON write. Still no backend.

## Future Options (Not v1)

- PWA manifest and service worker for offline play and home-screen installation (`vite-plugin-pwa`).
- Daily-seed mode, which the seeded RNG makes trivial.
- Leaderboard with replay verification: the server re-runs `seed + actions` through the same engine to validate scores. This needs a backend (e.g. Cloudflare Workers + D1) and is out of scope until the core game is fun.
