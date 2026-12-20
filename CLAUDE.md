# CLAUDE.md

## Project

A TypeScript web version of **Scoundrel**, a single-player roguelike card game (Zach Gage & Kurt Bieg, 2011). It is a rapid prototype, deployed as a static site.

**Status:** engine API and tests are scaffolded. Every engine function is a stub that throws `Not implemented`, so all tests currently fail. The client is not started.

## TODO (remind the user)

- [ ] **Promote provisional rulings before the rules are finalized.** [docs/Scoundrel-Rules.md](docs/Scoundrel-Rules.md) has several callouts marked **Ruling (provisional)**. Walk the user through each one: either promote it to a numbered House Rule in §0 or change it. Do not promote any without the user's explicit decision. When the user says they are finalizing the rules (or before calling the engine complete), raise this item and list the remaining provisional rulings.

## Docs (read before changing behavior)

- [docs/Scoundrel-Rules.md](docs/Scoundrel-Rules.md): the authoritative rules spec. Engine behavior must match it, including the **Ruling** callouts. If you change a rule, update this doc in the same change.
- [docs/Tech-Stack.md](docs/Tech-Stack.md): stack choices, architecture, deployment, and known risks.

## Layout

```
docs/          Design documents
src/engine/    View-agnostic game rules: pure TypeScript reducer, zero runtime dependencies
src/client/    React UI, graphics, assets; consumes src/engine's public API
```

## Architecture Rules

- **`client` depends on `engine`; `engine` never imports from `client`**, React, the DOM, or any npm package.
- The engine is a **pure reducer**: `step(state, action) → { ok: true, state } | { ok: false, error }`.
  - It never mutates its input and never throws on illegal actions.
  - Rule logic lives in pure functions under `src/engine/rules/`.
- `GameState` and `Action` must stay plain, JSON-serializable data.
- The client imports the engine only through `src/engine/index.ts`.
- The client never re-implements rules. Every button, label, highlight and health preview comes from `legalMoves(state)`. The rule helpers (`damageFor`, `healFor`, `canUseWeapon`, `canAvoidRoom`) are engine-internal and not exported.
- The only randomness is the initial shuffle, using the seeded PRNG in `src/engine/rng.ts`. Never use `Math.random()` in the engine. A game must be fully reproducible from `seed + action list`.
- The Dungeon order is hidden information. The client renders only `toView(state)`, never the raw Dungeon.

## Commands

- `npm test`: run all tests once (Vitest)
- `npm run test:watch`: run tests in watch mode
- `npm run typecheck`: `tsc --noEmit` over all of `src/`

The client (Vite, React) is not scaffolded yet. `npm run dev` and `npm run build` will be added with it.

## Testing

- Tests sit next to the code they test (`foo.ts` → `foo.test.ts`).
- Shared fixtures live in `src/engine/testing/testUtils.ts`. Build states with `makeState()` and cards with `cards('5S 10D KC 7H')`.

- The engine gets thorough unit tests (Vitest), especially edge cases from the rules doc: weapon degradation boundary, the second potion in a turn, avoiding twice, the final room with fewer than 4 cards, and scoring on death or victory.
- Client tests are optional for the prototype.
