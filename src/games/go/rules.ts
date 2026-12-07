// Go rules as pure functions (PLAN.md "Game 8: Go"). Nothing here mutates its input, and the rules never ask who is a
// computer: seat 0 is you (cream stones), seat 1 the other side (ink), which can be the deck's character, a friend
// passing the phone, or later a friend's phone.
//
// - The board is `size` × `size` points (9 in the app; the rules take any size), numbered row by row from the top-left.
// - Players take turns placing a stone on an empty point, or passing. Whoever starts (`starter`) plays first; the other
//   side gets `KOMI` points to make up for it. The starter alternates from game to game.
// - A chain is stones of one side joined along the lines; its liberties are the empty points next to it. Placing a
//   stone first takes every chain of the other side left with no liberties. A stone that would leave its own chain
//   with none, without taking anything, can't be played (no suicide).
// - Ko: a move may not bring back the board as it was before the opponent's last move.
// - Two passes in a row end play. The game then goes to `marking`: `guessDead` marks the chains that look dead, either
//   side can change a chain with `toggleDead`, `resume` goes back to play, and `finish` scores it.
// - Area scoring: each side's stones still on the board (dead ones taken off) plus the empty points only it surrounds,
//   plus komi for the side that didn't start. KOMI has a half point, so there are no ties.
// - Resigning ends the game at once.

import { seededRandom } from '../../util/random';
import { FastBoard, ownership } from './fastBoard';

export type Seat = 0 | 1;

/** Each point's stone (the seat it belongs to) or null. */
export type Board = (Seat | null)[];

export const SIZE = 9;
export const KOMI = 7.5;

export type Illegal = 'taken' | 'suicide' | 'ko' | 'over';

export interface GoMove {
  seat: Seat;
  /** The point played, or null for a pass. */
  point: number | null;
  /** The other side's stones it took. */
  captured: number[];
}

export interface GoScore {
  /** Stones each side has on the board, dead ones left out. */
  stones: [number, number];
  /** Empty points (and points of dead stones) only each side surrounds. */
  area: [number, number];
  /** Komi, for each side (0 for the starter). */
  komi: [number, number];
  total: [number, number];
  /** Who each point counts for, for drawing the score. */
  owner: (Seat | null)[];
}

export interface GoResult {
  winner: Seat;
  reason: 'score' | 'resign';
  /** The final count, when it was scored. */
  score: GoScore | null;
}

export interface GoState {
  size: number;
  board: Board;
  turn: Seat;
  /** Who played first this game. */
  starter: Seat;
  /** The board before the last move, for the ko rule (null at the start). */
  previous: Board | null;
  /** Stones each side has taken this game. */
  captures: [number, number];
  /** Passes in a row. */
  passes: number;
  /** Moves this game, passes included. */
  moves: number;
  last: GoMove | null;
  phase: 'play' | 'marking' | 'done';
  /** Points of stones marked dead while marking (whole chains). */
  dead: number[];
  result: GoResult | null;
  /** Games won by seat 0 and seat 1. */
  tally: [number, number];
}

export const EMPTY_TALLY: [number, number] = [0, 0];
export const otherSeat = (s: Seat): Seat => (s === 0 ? 1 : 0);

// --- the board ---

export const rowOf = (size: number, p: number) => Math.floor(p / size);
export const colOf = (size: number, p: number) => p % size;

export function neighbors(size: number, p: number): number[] {
  const r = rowOf(size, p);
  const c = colOf(size, p);
  const out: number[] = [];
  if (r > 0) out.push(p - size);
  if (c > 0) out.push(p - 1);
  if (c < size - 1) out.push(p + 1);
  if (r < size - 1) out.push(p + size);
  return out;
}

/** The chain of stones at `p` and its liberties. Empty if `p` is empty. */
export function chainAt(board: Board, size: number, p: number): { stones: number[]; liberties: number[] } {
  const seat = board[p];
  if (seat === null) return { stones: [], liberties: [] };
  const stones = [p];
  const seen = new Set([p]);
  const libs = new Set<number>();
  for (let i = 0; i < stones.length; i++) {
    for (const n of neighbors(size, stones[i])) {
      if (board[n] === null) libs.add(n);
      else if (board[n] === seat && !seen.has(n)) {
        seen.add(n);
        stones.push(n);
      }
    }
  }
  return { stones: stones.sort((a, b) => a - b), liberties: [...libs].sort((a, b) => a - b) };
}

/** Every chain on the board, each once. */
export function chains(board: Board, size: number): { seat: Seat; stones: number[]; liberties: number[] }[] {
  const done = new Set<number>();
  const out: { seat: Seat; stones: number[]; liberties: number[] }[] = [];
  board.forEach((s, p) => {
    if (s === null || done.has(p)) return;
    const c = chainAt(board, size, p);
    c.stones.forEach((q) => done.add(q));
    out.push({ seat: s, ...c });
  });
  return out;
}

/** Stones in chains with one liberty left (atari), for the danger hint. */
export function stonesInAtari(board: Board, size: number): number[] {
  return chains(board, size)
    .filter((c) => c.liberties.length === 1)
    .flatMap((c) => c.stones)
    .sort((a, b) => a - b);
}

const sameBoard = (a: Board, b: Board) => a.every((s, i) => s === b[i]);

/** The board after `seat` plays at `p`, and the stones it took; or why it can't be played. */
export function placeStone(
  board: Board,
  size: number,
  seat: Seat,
  p: number,
  previous: Board | null = null,
): { board: Board; captured: number[] } | { illegal: Illegal } {
  if (p < 0 || p >= board.length || board[p] !== null) return { illegal: 'taken' };
  const next = [...board];
  next[p] = seat;
  const captured: number[] = [];
  for (const n of neighbors(size, p)) {
    if (next[n] !== otherSeat(seat)) continue;
    const c = chainAt(next, size, n);
    if (c.liberties.length === 0) {
      for (const q of c.stones) next[q] = null;
      captured.push(...c.stones);
    }
  }
  if (captured.length === 0 && chainAt(next, size, p).liberties.length === 0) return { illegal: 'suicide' };
  if (previous && sameBoard(next, previous)) return { illegal: 'ko' };
  return { board: next, captured: captured.sort((a, b) => a - b) };
}

// --- a game ---

export function newGame(opts: { size?: number; starter?: Seat; tally?: [number, number] } = {}): GoState {
  const size = opts.size ?? SIZE;
  const starter = opts.starter ?? 0;
  return {
    size,
    board: Array(size * size).fill(null),
    turn: starter,
    starter,
    previous: null,
    captures: [0, 0],
    passes: 0,
    moves: 0,
    last: null,
    phase: 'play',
    dead: [],
    result: null,
    tally: [...(opts.tally ?? EMPTY_TALLY)] as [number, number],
  };
}

/** The next game: the other side starts, the board size and tally carry on. */
export const nextGame = (prev: GoState): GoState =>
  newGame({ size: prev.size, starter: otherSeat(prev.starter), tally: prev.tally });

export const resetTally = (state: GoState): GoState => ({ ...state, tally: [...EMPTY_TALLY] as [number, number] });

/** Why the side to move can't play at `p`, or null if it can. */
export function whyIllegal(state: GoState, p: number): Illegal | null {
  if (state.phase !== 'play') return 'over';
  const r = placeStone(state.board, state.size, state.turn, p, state.previous);
  return 'illegal' in r ? r.illegal : null;
}

/** Every point the side to move may play. */
export function legalPoints(state: GoState): number[] {
  if (state.phase !== 'play') return [];
  return state.board.flatMap((_, p) => (whyIllegal(state, p) === null ? [p] : []));
}

/** Plays a stone for the side to move; the new state, or why it can't be played. */
export function tryPlay(state: GoState, p: number): { state: GoState } | { illegal: Illegal } {
  if (state.phase !== 'play') return { illegal: 'over' };
  const r = placeStone(state.board, state.size, state.turn, p, state.previous);
  if ('illegal' in r) return r;
  const captures = [...state.captures] as [number, number];
  captures[state.turn] += r.captured.length;
  return {
    state: {
      ...state,
      board: r.board,
      previous: state.board,
      captures,
      turn: otherSeat(state.turn),
      passes: 0,
      moves: state.moves + 1,
      last: { seat: state.turn, point: p, captured: r.captured },
    },
  };
}

/** Plays a stone for the side to move, or returns null if it can't be played there. */
export function play(state: GoState, p: number): GoState | null {
  const r = tryPlay(state, p);
  return 'state' in r ? r.state : null;
}

/** The side to move passes. A second pass in a row ends play and marks the stones that look dead. */
export function pass(state: GoState): GoState {
  if (state.phase !== 'play') return state;
  const next: GoState = {
    ...state,
    previous: state.board,
    turn: otherSeat(state.turn),
    passes: state.passes + 1,
    moves: state.moves + 1,
    last: { seat: state.turn, point: null, captured: [] },
  };
  if (next.passes < 2) return next;
  return { ...next, phase: 'marking', dead: guessDead(next) };
}

/** Back to play from marking (someone disagrees about what's dead): the side to move carries on. */
export function resume(state: GoState): GoState {
  if (state.phase !== 'marking') return state;
  return { ...state, phase: 'play', passes: 0, dead: [] };
}

/** While marking, marks the chain at `p` dead, or alive again if it was marked. */
export function toggleDead(state: GoState, p: number): GoState {
  if (state.phase !== 'marking' || state.board[p] === null) return state;
  const stones = chainAt(state.board, state.size, p).stones;
  const marked = new Set(state.dead);
  const wasDead = marked.has(p);
  for (const q of stones) {
    if (wasDead) marked.delete(q);
    else marked.add(q);
  }
  return { ...state, dead: [...marked].sort((a, b) => a - b) };
}

/** The count with the `dead` stones taken off. */
export function score(state: GoState, dead: number[] = state.dead): GoScore {
  const { size } = state;
  const deadSet = new Set(dead);
  const board: Board = state.board.map((s, p) => (deadSet.has(p) ? null : s));
  const owner: (Seat | null)[] = board.map((s) => s);
  const stones: [number, number] = [0, 0];
  board.forEach((s) => s !== null && stones[s]++);
  const area: [number, number] = [0, 0];
  const seen = new Set<number>();
  board.forEach((s, p) => {
    if (s !== null || seen.has(p)) return;
    // One empty region and the sides that touch it
    const region = [p];
    seen.add(p);
    const touches = new Set<Seat>();
    for (let i = 0; i < region.length; i++) {
      for (const n of neighbors(size, region[i])) {
        const ns = board[n];
        if (ns === null) {
          if (!seen.has(n)) {
            seen.add(n);
            region.push(n);
          }
        } else touches.add(ns);
      }
    }
    if (touches.size !== 1) return;
    const [who] = touches;
    area[who] += region.length;
    for (const q of region) owner[q] = who;
  });
  const komi: [number, number] = state.starter === 0 ? [0, KOMI] : [KOMI, 0];
  const total: [number, number] = [stones[0] + area[0] + komi[0], stones[1] + area[1] + komi[1]];
  return { stones, area, komi, total, owner };
}

/** Ends marking: scores the board with the stones marked dead and counts the win. */
export function finish(state: GoState): GoState {
  if (state.phase !== 'marking') return state;
  const s = score(state);
  return end(state, s.total[0] > s.total[1] ? 0 : 1, 'score', s);
}

/** `seat` resigns: the other side wins at once. */
export function resign(state: GoState, seat: Seat): GoState {
  if (state.phase === 'done') return state;
  return end({ ...state, dead: [] }, otherSeat(seat), 'resign', null);
}

function end(state: GoState, winner: Seat, reason: GoResult['reason'], s: GoScore | null): GoState {
  const tally = [...state.tally] as [number, number];
  tally[winner]++;
  return { ...state, phase: 'done', result: { winner, reason, score: s }, tally };
}

// --- the dead-stone guess ---

/** Playouts behind the guess: enough that a settled board gives the same answer every time. */
export const GUESS_PLAYOUTS = 400;

/**
 * The stones that look dead: random playouts from the position (neither side filling its own eyes), and a chain is
 * dead when its points end up the other side's more often than its own by a clear margin. Steady for a given position.
 */
export function guessDead(state: GoState, playouts = GUESS_PLAYOUTS): number[] {
  const fast = toFast(state);
  const seed = state.board.reduce((h: number, s, p) => (s === null ? h : Math.imul(h ^ (p * 3 + s + 1), 0x9e3779b1)), 17);
  const own = ownership(fast, state.turn === 0 ? 1 : 2, playouts, seededRandom(seed));
  const dead: number[] = [];
  for (const c of chains(state.board, state.size)) {
    const mean = c.stones.reduce((sum, p) => sum + own[p], 0) / c.stones.length;
    // + is seat 0's: a seat 0 chain is dead when its points lean to seat 1, and the other way round
    if ((c.seat === 0 ? -mean : mean) > 0.3) dead.push(...c.stones);
  }
  return dead.sort((a, b) => a - b);
}

/** The position as a FastBoard, with the ko point when the last move took a ko. */
export function toFast(state: GoState): FastBoard {
  const b = new FastBoard(state.size);
  state.board.forEach((s, p) => (b.color[p] = s === null ? 0 : s === 0 ? 1 : 2));
  if (state.previous && state.last?.point != null && state.last.captured.length === 1) {
    const k = state.last.captured[0];
    if (whyIllegal(state, k) === 'ko') b.ko = k;
  }
  return b;
}
