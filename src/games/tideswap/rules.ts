// Tide Swap rules as pure functions (PLAN.md "Game 10: Tide Swap"): our own column-swapping game in the family of
// Yoshi. Friends drift down into four columns; you don't steer them, you swap neighboring stacks underneath so each one
// lands on its twin. Solo is a run of levels: each starts with clam bottom shells in the columns and is won by making
// that many pearls; Versus races the deck's racer. Nothing here mutates its input, and nothing here knows about time: the screen calls `fall` on its
// own timer (everything falling moves down a slot) and `resolve` once the whole drop has landed. One `Tank` is one
// player's side; Versus is two tanks passing pebbles with `exchange`, so either side could later be a person on
// another phone.
import { seededRandom } from '../../util/random';
import type { Pace } from '../falling/speed';

export const COLS = 4;
/** A column holds 8; something that would stack onto a full column ends the game. */
export const HEIGHT = 8;
/** Where a drop starts: the slot above the top of the tank (slot 0 is the floor). */
export const SPAWN_Y = HEIGHT;
/** Chance a drop brings two friends rather than one. */
export const TWO_CHANCE = 0.6;
/**
 * Chance each falling thing is a bottom or a top clam shell half. Versus: split evenly. Solo: the levels bring their
 * own bottoms, so more tops fall and fewer bottoms.
 */
export const SHELLS = { versus: { bottom: 0.08, top: 0.08 }, solo: { bottom: 0.04, top: 0.125 } } as const;
/** Solo: pearls to make on level 1 (one bottom shell in each column), one more each level, at most MAX_PEARLS. */
export const FIRST_PEARLS = 4;
export const MAX_PEARLS = 12;
/** Points: a match, and a closed clam plus a bonus for each friend inside. */
export const MATCH_POINTS = 20;
export const CLAM_POINTS = 50;
export const CLAM_FRIEND_POINTS = 40;
/**
 * Solo: when a level is won the tide goes out, washing away whatever is left, and the Tidy bonus pays for a clean
 * board: SPOTLESS_BONUS for an empty one, otherwise TIDY_BONUS less TIDY_STEP a piece left (nothing from 6 pieces).
 */
export const SPOTLESS_BONUS = 500;
export const TIDY_BONUS = 300;
export const TIDY_STEP = 50;
export const tidyBonus = (left: number): number => (left === 0 ? SPOTLESS_BONUS : Math.max(0, TIDY_BONUS - TIDY_STEP * left));
/** Most pebbles one drop can send. */
export const MAX_SENT = 8;

export const KINDS = ['octo', 'manta', 'star', 'turtle'] as const;
export type Pal = (typeof KINDS)[number];
/** What can sit in a column: a friend, the bottom or top half of a clam shell, or a pebble (Versus). */
export type Item = Pal | 'bottom' | 'top' | 'pebble';
/** Each column's stack, bottom first. */
export type Stacks = Item[][];

export interface Falling {
  /** Stays the same for the whole fall, so the screen can follow it. */
  id: number;
  col: number;
  /** The slot it's in: 0 is the floor; it lands once it rests on its column's stack. */
  y: number;
  item: Item;
}

/** What one falling thing did when it landed. */
export type LandResult =
  /** Joined the stack. */
  | 'stack'
  /**
   * Landed on its twin, a pebble on a pebble, or a bottom shell half on a bottom half: both left. Only a friend pair
   * scores and counts as a match; shell halves that leave this way make no pearl.
   */
  | 'match'
  /** A top half closed a clam: it, its bottom half and everything between left. */
  | 'clam'
  /** A top half with no bottom half below it melted away. */
  | 'melt'
  /** Would have stacked onto a full column: the game is over. */
  | 'over';

export interface Landing {
  id: number;
  col: number;
  item: Item;
  result: LandResult;
  /** How many things left the stack (the twin; for a clam, the bottom half and everything above it). */
  removed: number;
  /** Friends closed inside a clam. */
  inside: number;
  points: number;
}

export type TankEvent =
  | { kind: 'land'; landings: Landing[] }
  | { kind: 'swap'; at: number }
  /** The drop is over: pebbles sent and cancelled, pebbles in the new drop, and the next drop is coming. */
  | { kind: 'settled'; sent: number; cancelled: number; pebbles: number }
  /**
   * Solo: the level's pearls are made, once the drop has landed. The tide goes out: `washed` is what was left in the
   * columns (now empty), `left` how many pieces, and `bonus` the Tidy bonus added to the score. A race with a friend:
   * no friend or shell is left (`left` counts the pebbles the tide takes; no bonus).
   */
  | { kind: 'cleared'; left: number; bonus: number; washed: Stacks }
  | null;

export interface Tank {
  stacks: Stacks;
  falling: Falling[];
  /**
   * 'falling': a drop is coming down. 'resolving': it has all landed; call `resolve` for the next. 'cleared': Solo, the
   * level's pearls are made, or a race's columns are clear. 'over': something stacked onto a full column.
   */
  phase: 'falling' | 'resolving' | 'cleared' | 'over';
  /** The drop sequence: two tanks with the same seed get the same drops, which keeps Versus fair. */
  seed: number;
  /** Drops dealt so far. */
  dealt: number;
  /** Solo: the level being played (its shells, pearls to make and speed). Null in Versus. */
  stage: number | null;
  /** Solo: pearls made this level. */
  pearls: number;
  /** Versus with a friend: a race to clear the columns, which start with `raceStacks`. */
  race: boolean;
  nextId: number;
  score: number;
  /** Friend pairs matched and clams closed this game. */
  matches: number;
  /** In the drop now falling: friend matches, and pebbles earned by clams. */
  dropMatches: number;
  dropPebbles: number;
  /** Pebbles waiting to join this tank's drops. */
  incoming: number;
  /** Pebbles this tank has sent and the other tank hasn't taken yet (`exchange`). */
  outgoing: number;
  last: TankEvent;
}

export const isPal = (item: Item): item is Pal => (KINDS as readonly string[]).includes(item);

// --- what landing does ---

/** What `item` does landing on top of `stack`, and the stack after. Pure, so the opponent can look ahead with it. */
export function land(stack: readonly Item[], item: Item): { result: LandResult; stack: Item[]; removed: number; inside: number } {
  const top = stack[stack.length - 1];
  if (item === 'top') {
    const bottom = stack.lastIndexOf('bottom');
    if (bottom < 0) return { result: 'melt', stack: [...stack], removed: 0, inside: 0 };
    const closed = stack.slice(bottom + 1);
    return { result: 'clam', stack: stack.slice(0, bottom), removed: closed.length + 1, inside: closed.filter(isPal).length };
  }
  if (top !== undefined && top === item) {
    return { result: 'match', stack: stack.slice(0, -1), removed: 1, inside: 0 };
  }
  if (stack.length >= HEIGHT) return { result: 'over', stack: [...stack], removed: 0, inside: 0 };
  return { result: 'stack', stack: [...stack, item], removed: 0, inside: 0 };
}

export function pointsFor(result: LandResult, item: Item, inside: number): number {
  if (result === 'match') return isPal(item) ? MATCH_POINTS : 0;
  if (result === 'clam') return CLAM_POINTS + inside * CLAM_FRIEND_POINTS;
  return 0;
}

/** Pebbles a finished drop sends: one for each friend closed in a clam (at least one a clam), one for two matches. */
export const pebblesFor = (clamPebbles: number, friendMatches: number): number =>
  Math.min(MAX_SENT, clamPebbles + Math.floor(friendMatches / 2));

// --- drops ---

/** The friends (and shell halves) in drop `index` for this seed, each in its own column. */
export function dropAt(seed: number, index: number, mode: 'solo' | 'versus' = 'versus'): { col: number; item: Item }[] {
  const shells = SHELLS[mode];
  const random = seededRandom((seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0);
  const count = random() < TWO_CHANCE ? 2 : 1;
  const cols = [0, 1, 2, 3];
  for (let i = cols.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cols[i], cols[j]] = [cols[j], cols[i]];
  }
  return cols.slice(0, count).sort((a, b) => a - b).map((col) => {
    const r = random();
    const item: Item = r < shells.bottom ? 'bottom' : r < shells.bottom + shells.top ? 'top' : KINDS[Math.floor(random() * KINDS.length)];
    return { col, item };
  });
}

export const level = (tank: Tank): number => tank.stage ?? 1;

/** Solo: pearls to make on a level, which is also how many bottom shells it starts with. */
export const pearlsFor = (stage: number): number => Math.min(MAX_PEARLS, FIRST_PEARLS + stage - 1);

/**
 * The columns when a Solo level starts: a bottom shell on the floor of each, and for each pearl past four, a friend and
 * another bottom shell on top of a column (the shortest, picked at random among ties), so later clams close over friends.
 */
export function startStacks(seed: number, stage: number): Stacks {
  const random = seededRandom((seed ^ 0x2545f491) >>> 0);
  const stacks: Item[][] = [['bottom'], ['bottom'], ['bottom'], ['bottom']];
  for (let k = FIRST_PEARLS; k < pearlsFor(stage); k++) {
    const low = Math.min(...stacks.map((s) => s.length));
    const cols = [0, 1, 2, 3].filter((c) => stacks[c].length === low);
    const c = cols[Math.floor(random() * cols.length)];
    stacks[c].push(KINDS[Math.floor(random() * KINDS.length)], 'bottom');
  }
  return stacks;
}

/** A race with a friend: friends in each column at the start (two each), the same on both phones. */
export const RACE_FRIENDS = 8;

/**
 * The columns when a race starts: RACE_FRIENDS friends shared out evenly, never one on its twin (it would match at
 * once), the same for both phones since they share the seed.
 */
export function raceStacks(seed: number): Stacks {
  const random = seededRandom((seed ^ 0x3c6ef372) >>> 0);
  const stacks: Item[][] = [[], [], [], []];
  for (let i = 0; i < RACE_FRIENDS; i++) {
    const s = stacks[i % COLS];
    const kinds = KINDS.filter((k) => k !== s[s.length - 1]);
    s.push(kinds[Math.floor(random() * kinds.length)]);
  }
  return stacks;
}

/** A race is won once no friend or shell is left: pebbles don't count (the tide takes them). */
export const isClear = (stacks: Stacks): boolean => stacks.every((s) => s.every((item) => item === 'pebble'));

const modeOf = (tank: Tank) => (tank.stage === null ? 'versus' : 'solo');

/** What the next drop will bring (pebbles aside), for the preview. */
export const preview = (tank: Tank): { col: number; item: Item }[] => dropAt(tank.seed, tank.dealt, modeOf(tank));

/** Brings the next drop in above the tank, with any waiting pebbles in the columns it leaves free. */
function spawn(tank: Tank): Tank {
  const drop = dropAt(tank.seed, tank.dealt, modeOf(tank));
  const free = [0, 1, 2, 3].filter((c) => !drop.some((d) => d.col === c));
  const pebbles = Math.min(tank.incoming, free.length);
  const random = seededRandom(((tank.seed ^ 0x5bd1e995) + Math.imul(tank.dealt, 7919)) >>> 0);
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  const items = [...drop, ...free.slice(0, pebbles).map((col) => ({ col, item: 'pebble' as Item }))].sort((a, b) => a.col - b.col);
  let id = tank.nextId;
  return {
    ...tank,
    falling: items.map(({ col, item }) => ({ id: id++, col, y: SPAWN_Y, item })),
    phase: 'falling',
    dealt: tank.dealt + 1,
    nextId: id,
    incoming: tank.incoming - pebbles,
    dropMatches: 0,
    dropPebbles: 0,
  };
}

/**
 * A new tank: Versus (empty columns), a race with a friend (`race`: `raceStacks`), or with `stage`, that Solo level on
 * its shells. A run's score carries on.
 */
export function newTank(opts: { seed: number; stage?: number; score?: number; race?: boolean }): Tank {
  const seed = opts.seed >>> 0;
  const stage = opts.stage ?? null;
  const race = stage === null && !!opts.race;
  return spawn({
    stacks: stage !== null ? startStacks(seed, stage) : race ? raceStacks(seed) : [[], [], [], []],
    falling: [],
    phase: 'falling',
    seed,
    dealt: 0,
    stage,
    pearls: 0,
    race,
    nextId: 1,
    score: opts.score ?? 0,
    matches: 0,
    dropMatches: 0,
    dropPebbles: 0,
    incoming: 0,
    outgoing: 0,
    last: null,
  });
}

// --- playing ---

/**
 * Trades the whole columns `at` and `at + 1`: each stack, and anything falling that has already come down inside its
 * column, below the top of the stack it would meet coming the other way. Anything falling higher than that stays in its
 * lane, so the stack swapped in underneath is what it lands on.
 */
export function swap(tank: Tank, at: number): Tank {
  if (tank.phase === 'over' || tank.phase === 'cleared' || at < 0 || at >= COLS - 1) return tank;
  const stacks = [...tank.stacks];
  [stacks[at], stacks[at + 1]] = [stacks[at + 1], stacks[at]];
  const other = (col: number) => (col === at ? at + 1 : col === at + 1 ? at : col);
  const falling = tank.falling.map((f) => (f.y < stacks[f.col].length ? { ...f, col: other(f.col) } : f));
  return { ...tank, stacks, falling, last: { kind: 'swap', at } };
}

/**
 * One beat, on the screen's timer: everything falling moves down a slot, and whatever is already resting on its
 * stack lands (a match, a clam, a melt, or onto the stack). Once the whole drop is down the tank is 'resolving'.
 */
export function fall(tank: Tank): Tank {
  if (tank.phase !== 'falling') return tank;
  const stacks = [...tank.stacks];
  const falling: Falling[] = [];
  const landings: Landing[] = [];
  let { score, matches, pearls, dropMatches, dropPebbles } = tank;
  let over = false;
  for (const f of tank.falling) {
    if (f.y > stacks[f.col].length) {
      falling.push({ ...f, y: f.y - 1 });
      continue;
    }
    const after = land(stacks[f.col], f.item);
    const points = pointsFor(after.result, f.item, after.inside);
    landings.push({ id: f.id, col: f.col, item: f.item, result: after.result, removed: after.removed, inside: after.inside, points });
    stacks[f.col] = after.stack;
    score += points;
    if (after.result === 'over') over = true;
    if (after.result === 'match' && isPal(f.item)) { matches++; dropMatches++; }
    if (after.result === 'clam') { matches++; pearls++; dropPebbles += Math.max(1, after.inside); }
  }
  const last: TankEvent = landings.length ? { kind: 'land', landings } : null;
  const phase = over ? 'over' : falling.length ? 'falling' : 'resolving';
  return { ...tank, stacks, falling: over ? [] : falling, phase, score, matches, pearls, dropMatches, dropPebbles, last };
}

/** Lets the whole drop fall and land at once (the opponent's look-ahead, and tests). */
export function settleDrop(tank: Tank): Tank {
  let t = tank;
  while (t.phase === 'falling') t = fall(t);
  return t;
}

/**
 * After a drop has landed: in Solo, the level is won once its pearls are made, and a race once the columns are clear;
 * otherwise its pebbles go out (first cancelling pebbles waiting here) and the next drop comes, with any pebbles still
 * waiting in the columns it leaves free.
 */
export function resolve(tank: Tank): Tank {
  if (tank.phase !== 'resolving') return tank;
  if (tank.race && isClear(tank.stacks)) {
    const left = tank.stacks.reduce((n, s) => n + s.length, 0);
    return { ...tank, stacks: tank.stacks.map(() => []), phase: 'cleared', last: { kind: 'cleared', left, bonus: 0, washed: tank.stacks } };
  }
  if (tank.stage !== null && tank.pearls >= pearlsFor(tank.stage)) {
    const left = tank.stacks.reduce((n, s) => n + s.length, 0);
    const bonus = tidyBonus(left);
    return {
      ...tank,
      stacks: tank.stacks.map(() => []),
      phase: 'cleared',
      score: tank.score + bonus,
      last: { kind: 'cleared', left, bonus, washed: tank.stacks },
    };
  }
  const attack = pebblesFor(tank.dropPebbles, tank.dropMatches);
  const cancelled = Math.min(attack, tank.incoming);
  const settled = { ...tank, incoming: tank.incoming - cancelled, outgoing: tank.outgoing + attack - cancelled };
  const next = spawn(settled);
  const pebbles = next.falling.filter((f) => f.item === 'pebble').length;
  return { ...next, last: { kind: 'settled', sent: attack - cancelled, cancelled, pebbles } };
}

/** Versus: each tank's sent pebbles join the other's waiting pebbles. */
export function exchange(a: Tank, b: Tank): [Tank, Tank] {
  if (!a.outgoing && !b.outgoing) return [a, b];
  return [
    { ...a, outgoing: 0, incoming: a.incoming + b.outgoing },
    { ...b, outgoing: 0, incoming: b.incoming + a.outgoing },
  ];
}

// --- speed ---

export { PACES, type Pace } from '../falling/speed';

/** Milliseconds a slot in Solo: 520 at level 1, a little quicker each level (gradually), never under 120. */
export const soloFallMs = (lvl: number): number => Math.max(120, Math.round(520 * 0.94 ** (lvl - 1)));

const VERSUS_START: Record<Pace, number> = { gentle: 560, steady: 420, quick: 300 };
/** Milliseconds a slot in Versus: set by the pace, and a little quicker every 45 seconds so a game always ends. */
export const versusFallMs = (pace: Pace, seconds: number): number =>
  Math.max(110, Math.round(VERSUS_START[pace] * 0.9 ** Math.floor(seconds / 45)));
