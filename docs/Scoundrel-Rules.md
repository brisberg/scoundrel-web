# Scoundrel — Rules Specification

Scoundrel is a single-player roguelike card game designed by Zach Gage and Kurt Bieg (2011), played with a standard deck of playing cards. This document is the **authoritative rules spec for this implementation**.

Two kinds of callout mark where this spec goes beyond the official rules:

- **House Rule (HR-n):** a clarification or deviation **chosen for this project**. It is *not* part of the official rules. It is a fixed requirement for `src/engine/`. All House Rules are listed in §0.
- **Ruling (provisional):** an interpretation of ambiguous official text that has not been confirmed yet. Implement it as written, but it may be revisited.

---

## 0. House Rules

These are deliberate choices for this implementation. They are not the official Scoundrel rules. Other versions of Scoundrel may play differently.

| ID | House Rule | Where |
|----|------------|-------|
| **HR-1** | **Weapon wear-down is strict.** A weapon that has slain a monster can only be used on monsters of **strictly lower** value than the last one it slew. Equal value is not allowed. | §3.4 |
| **HR-2** | **The last room must be fully played.** When the Dungeon cannot refill the Room to 4 cards, the player must resolve **every** remaining card and **cannot avoid** that Room. | §3.2, §4 |
| **HR-3** | **Death score counts the Room.** On death, subtract the monsters left in the current Room as well as those in the Dungeon. | §5.1 |
| **HR-4** | **Avoided rooms keep their order.** Avoided cards go to the bottom of the Dungeon in their displayed order, left to right, **without shuffling**. | §3.2 |
| **HR-5** | **Potions cannot be discarded voluntarily.** Choosing a potion always means drinking it, even at full health, where it heals 0 but still uses up the turn's potion. A potion is only discarded without effect when one has already healed this turn. | §3.4 |

---

## 1. Components

### 1.1 The Deck

Start with a standard 52-card deck, then **remove**:

- Both jokers (if present)
- All red face cards: J♥ Q♥ K♥ J♦ Q♦ K♦
- Both red aces: A♥ A♦

That leaves **44 cards**, which form the **Dungeon** once shuffled.

### 1.2 Card Types

| Suit | Role | Cards | Count |
|------|------|-------|-------|
| ♣ Clubs | Monster | 2–10, J, Q, K, A | 13 |
| ♠ Spades | Monster | 2–10, J, Q, K, A | 13 |
| ♦ Diamonds | Weapon | 2–10 | 9 |
| ♥ Hearts | Health Potion | 2–10 | 9 |

### 1.3 Card Values

Number cards are worth their face value. For monsters: **J = 11, Q = 12, K = 13, A = 14**.

### 1.4 Zones

| Zone | Description | Visibility |
|------|-------------|------------|
| **Dungeon** | Face-down draw pile | Hidden (count is public) |
| **Room** | Up to 4 face-up cards the player must deal with | Public |
| **Equipped Weapon** | At most one diamond | Public |
| **Weapon Stack** | Monsters slain with the current weapon, in order | Public (only the last one matters for rules) |
| **Discard** | Resolved cards | Public |

---

## 2. Setup

1. Build the 44-card deck (§1.1) and shuffle it to form the Dungeon.
2. Set **Health = 20**. **Max Health = 20**.
3. No weapon is equipped.
4. Deal the first Room (§3.1).

---

## 3. Gameplay

The game is a series of **Rooms**. Each Room is one turn.

### 3.1 Dealing a Room

Draw cards from the top of the Dungeon face up into the Room until the Room holds **4 cards** or the Dungeon is empty.

The first Room has 4 new cards. Every later Room has 1 card carried over from the previous Room plus 3 new cards (§3.3).

> **Ruling (provisional):** The carried-over card is displayed first (leftmost, index 0). Newly drawn cards follow it in draw order.

### 3.2 Avoiding a Room

Before resolving any card in a Room, the player **may avoid** it:

- All cards currently in the Room go to the **bottom** of the Dungeon, keeping their order.
- A new Room is dealt immediately (§3.1).
- The player **cannot avoid two Rooms in a row**. After avoiding, the next Room must be faced.

> **Ruling (provisional):** Avoiding is only allowed while the Room is untouched: no cards resolved this turn.
>
> **House Rule HR-4:** Avoided cards go to the bottom in their displayed order, left to right, without shuffling.
>
> **House Rule HR-2:** Avoiding is not allowed when the Room has fewer than 4 cards (the Dungeon can no longer refill it).

### 3.3 Facing a Room

If the player does not avoid, they must resolve **3 of the 4 cards**, one at a time, in any order they choose. The 4th card stays in place and becomes part of the next Room.

Once 3 cards are resolved, the turn ends and the next Room is dealt (§3.1). After facing a Room, the player may avoid the next one again.

### 3.4 Resolving Cards

#### Weapons (♦)

- Choosing a weapon **equips** it.
- If a weapon is already equipped, it is discarded, along with every monster on its Weapon Stack.
- Equipping is mandatory once the card is chosen. A weapon cannot be discarded without equipping it.

#### Health Potions (♥)

- Add the potion's value to Health, capped at **Max Health (20)**.
- **Only one potion may heal per turn (Room).** A second potion chosen in the same turn is discarded with no effect, but it still counts as one of the 3 cards resolved.
- The potion is then discarded.

> **House Rule HR-5:** There is no voluntary discard. Choosing a potion always drinks it, even at full health, where it heals 0 but uses up the turn's potion. Only a second potion in the same turn is discarded without effect, and that is automatic, not a choice.

#### Monsters (♣ ♠)

The player chooses how to fight:

**Barehanded**

- Lose Health equal to the monster's full value.
- The monster is discarded.

**With the equipped weapon** (if allowed, see below)

- Damage taken = `max(0, monsterValue − weaponValue)`.
- The monster goes on top of the weapon's Weapon Stack.

**Weapon degradation:** once a weapon has slain a monster, it can only be used against monsters with a value **strictly lower** than the **last** monster it slew.

> **House Rule HR-1:** The comparison is **strict** (`<`). A weapon whose last kill was a 7 can fight a 6, but not another 7.
>
> **Ruling (provisional):** When the weapon is allowed, the player still chooses whether to use it or fight barehanded. Saving a weapon's durability is a key strategic choice, so the engine must never pick for the player.

A freshly equipped weapon with an empty stack can fight any monster.

---

## 4. Game End

The game ends immediately when either:

- **Death:** Health drops to 0 or below, or
- **Victory:** the Dungeon is empty **and** the Room is cleared.

> **House Rule HR-2 (final room):** When the Dungeon cannot refill the Room to 4 cards, the player must resolve **every** remaining card, and cannot avoid that Room (§3.2). The "leave one card behind" rule only applies while the Dungeon still has cards to carry it into a next Room.
>
> **Standard ending (44-card deck):** every game that is not lost ends with a **2-card final Room** and an empty Dungeon.
>
> - The Dungeon starts at 40 cards. Facing a Room draws 3; avoiding returns 4 and draws 4, so the count is unchanged.
> - At the start of each turn the Dungeon therefore holds 40, 37, …, 4, then 1.
> - Facing the Room with 1 card left keeps 1 card back and draws the last card, giving a 2-card final Room. Both cards must be resolved.
>
> **Finishing rule (independent of deck size):** the engine must not assume 44 cards, because other rule sets may use a different deck. In general:
>
> - A turn ends after 3 cards are resolved, or as soon as the Room is empty, whichever comes first.
> - When a turn ends, the next Room is dealt (§3.1) with however many cards the Dungeon has. That is a new turn: the potion limit and the avoid restriction reset as usual.
> - The game is won when the Room and the Dungeon are both empty.
>
> With other deck sizes this produces final Rooms of 1 or 3 cards, and full Rooms with an empty Dungeon, which can be avoided like any full Room. These cases cannot happen with 44 cards, but they are tested.
>
> **Ruling (provisional):** Death is checked before victory. Dying on the very last card is a loss.

---

## 5. Scoring

### 5.1 On Death

Score = current Health (≤ 0) **minus** the sum of the values of all monsters that are still unresolved.

> **House Rule HR-3:** "Unresolved" means monsters still in the Dungeon **and** in the current Room. The official text only names the Dungeon.

The result is zero or negative.

> **Ruling (provisional):** Health is not clamped at 0. Overkill carries into the score: 5 Health hit by a King (13) leaves Health at −8, and the score starts from −8.

### 5.2 On Victory

Score = remaining Health.

**Bonus:** if Health is exactly 20 **and** the last card resolved was a Health Potion, Score = 20 + that potion's value.

> **Ruling (provisional):** The bonus potion is the full card value. It counts even though the heal itself was capped or blocked by the one-potion-per-turn limit.

---

## 6. Engine Requirements Derived From These Rules

These rules govern how `src/engine/` is built:

- **Actions** (player-initiated, validated by the engine reducer):
  - `{ type: 'avoidRoom' }`: legal only if the Room is untouched, the previous Room was not avoided, and the Room is full (4 cards, per HR-2).
  - `{ type: 'resolveCard', index, useWeapon? }`:
    - **Monster, weapon usable:** `useWeapon` is **required**. Omitting it is rejected with `WEAPON_CHOICE_REQUIRED`. This enforces the §3.4 ruling that the engine never picks for the player.
    - **Monster, weapon not usable (or none equipped):** omitting `useWeapon`, or passing `false`, fights barehanded. Passing `true` is rejected (`NO_WEAPON` / `WEAPON_NOT_USABLE`).
    - **Weapon or potion:** `useWeapon` is ignored, not rejected.
- **Derived/queryable state** the client needs without re-implementing rules:
  - `legalMoves(state)`: every legal action, each with a `kind` (`avoidRoom`, `equipWeapon`, `drinkPotion`, `discardPotion`, `fightWithWeapon`, `fightBarehanded`) and the `healthChange` it would cause. This covers whether avoiding is allowed, whether the weapon can be used, and whether a potion would heal. Each potion yields exactly one move (HR-5).
  - Final score, which is `null` while the game is in progress. There is no live score in v1.
- **Hidden information:** Dungeon order must not be exposed to the client. The client view (`GameView`) replaces the Dungeon with `dungeonCount`: the number of face-down cards left in the Dungeon (`dungeon.length`), not counting the Room. The seed is hidden too, since it would reveal the order.
- **Determinism:** shuffling must use a seeded RNG so games are reproducible for tests and "daily seed" modes. The shuffle in §2 is the game's only random event (HR-4). `createGame(seed)` deals the first Room as the top 4 cards of `shuffle(buildDeck(), seed)`, and the rest form the Dungeon in order (index 0 = top). A game is therefore fully determined by its seed and its list of actions.
- **House Rules are hard-coded.** No variant config flags for v1. Each House Rule (HR-1 to HR-5) gets at least one dedicated engine test.

---

## 7. Glossary

- **Dungeon**: the face-down draw pile.
- **Room**: the set of up to 4 face-up cards the player is currently facing.
- **Turn**: dealing with one Room, either by avoiding it or by resolving 3 cards.
- **Weapon Stack**: monsters slain by the current weapon; only the top one constrains future use.
