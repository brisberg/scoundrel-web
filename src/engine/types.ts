export type Suit = 'clubs' | 'spades' | 'diamonds' | 'hearts';

/** Card value: 2–10 face value, J=11, Q=12, K=13, A=14. */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  readonly suit: Suit;
  readonly rank: Rank;
}

export type CardKind = 'monster' | 'weapon' | 'potion';

export interface EquippedWeapon {
  readonly card: Card;
  /** Monsters slain with this weapon, oldest first. Only the last one constrains further use. */
  readonly slain: readonly Card[];
}

export type GameStatus = 'playing' | 'won' | 'lost';

export interface GameState {
  readonly seed: number;
  /** Face-down draw pile. Index 0 is the top. */
  readonly dungeon: readonly Card[];
  /** Face-up cards in display order. Resolved cards are removed; the survivor carries into the next Room at index 0. */
  readonly room: readonly Card[];
  readonly weapon: EquippedWeapon | null;
  readonly discard: readonly Card[];
  readonly health: number;
  /** Cards resolved in the current Room (0–3). */
  readonly resolvedThisTurn: number;
  /** Whether a potion has already healed during the current Room. */
  readonly potionUsedThisTurn: boolean;
  /** Whether the previous Room was avoided. Blocks avoiding the current one. */
  readonly avoidedLastRoom: boolean;
  /** Most recently resolved card. Used for the victory potion bonus. */
  readonly lastResolved: Card | null;
  readonly status: GameStatus;
}

export type Action =
  | { readonly type: 'avoidRoom' }
  | {
      readonly type: 'resolveCard';
      /** Index into `room`. */
      readonly index: number;
      /**
       * Monsters only; ignored for weapons and potions.
       * Required when the equipped weapon can be used on the monster.
       * Omitted or `false` means fight barehanded.
       */
      readonly useWeapon?: boolean;
    };

export type MoveKind =
  | 'avoidRoom'
  | 'equipWeapon'
  /** Heals; may heal 0 at full health, but still uses up this turn's potion. */
  | 'drinkPotion'
  /** A potion already healed this turn: this one is discarded with no effect (HR-5: never a voluntary choice). */
  | 'discardPotion'
  | 'fightWithWeapon'
  | 'fightBarehanded';

/** A legal action annotated with what it will do, for the UI to label and preview without knowing the rules. */
export interface LegalMove {
  /** Exactly what to pass to `step`. */
  readonly action: Action;
  readonly kind: MoveKind;
  /** Room card this move resolves; null for `avoidRoom`. */
  readonly roomIndex: number | null;
  /** Change to health if this move is taken: negative for damage, positive for healing. */
  readonly healthChange: number;
}

export type ActionError =
  | 'GAME_OVER'
  | 'INVALID_INDEX'
  | 'AVOID_TWICE'
  | 'AVOID_AFTER_RESOLVE'
  | 'AVOID_PARTIAL_ROOM'
  | 'WEAPON_CHOICE_REQUIRED'
  | 'NO_WEAPON'
  | 'WEAPON_NOT_USABLE';

export type StepResult =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly error: ActionError };

/** Client-safe projection of GameState: the Dungeon order and seed are hidden. */
export interface GameView extends Omit<GameState, 'dungeon' | 'seed'> {
  /** Face-down cards left in the Dungeon (`dungeon.length`); excludes the Room. */
  readonly dungeonCount: number;
}
