// Saves the game in progress, the tally and the settings to localStorage (key tidepool.go).
import { EMPTY_TALLY, score, SIZE, type Board, type GoMove, type GoResult, type GoState, type Seat } from './rules';

export const STORAGE_KEY = 'tidepool.go';

/** How strong the computer plays (phase 41 gives each its playouts). */
export type Level = 'easy' | 'medium' | 'hard';

/** Who plays the other side: the deck's character, or a friend passing the phone. */
export type Opponent = 'computer' | 'friend';

export interface SavedGo {
  game: GoState;
  level: Level;
  opponent: Opponent;
  /** The soft ring round chains with one liberty left (on by default). */
  dangerHint: boolean;
  showTally: boolean;
}

const count = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 ? (n as number) : 0);
const isSeat = (n: unknown): n is Seat => n === 0 || n === 1;

/** A board as one letter a point: '.' empty, 'x' seat 0's stone, 'o' seat 1's. */
export const encodeBoard = (board: Board) => board.map((s) => (s === null ? '.' : s === 0 ? 'x' : 'o')).join('');

function decodeBoard(s: unknown, size: number): Board {
  if (typeof s !== 'string' || s.length !== size * size) throw new Error('bad board');
  return [...s].map((c) => {
    if (c === '.') return null;
    if (c === 'x') return 0;
    if (c === 'o') return 1;
    throw new Error('bad point');
  });
}

function decodePoints(a: unknown, size: number): number[] {
  if (!Array.isArray(a) || !a.every((p) => Number.isInteger(p) && p >= 0 && p < size * size)) throw new Error('bad points');
  return a as number[];
}

function decodeMove(m: unknown, size: number): GoMove | null {
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  if (!isSeat(o.s)) return null;
  const point = o.p === null ? null : decodePoints([o.p], size)[0];
  return { seat: o.s, point, captured: decodePoints(o.c, size) };
}

export function serialize(saved: SavedGo): string {
  const g = saved.game;
  return JSON.stringify({
    v: 1,
    z: g.size,
    b: encodeBoard(g.board),
    pv: g.previous && encodeBoard(g.previous),
    t: g.turn,
    s: g.starter,
    c: g.captures,
    ps: g.passes,
    n: g.moves,
    la: g.last && { s: g.last.seat, p: g.last.point, c: g.last.captured },
    ph: g.phase,
    d: g.dead,
    r: g.result && { w: g.result.winner, why: g.result.reason },
    ta: g.tally,
    l: saved.level,
    o: saved.opponent,
    dh: saved.dangerHint,
    st: saved.showTally,
  });
}

/** Restores a saved game, or null if there is none or it is damaged. */
export function deserialize(raw: string | null): SavedGo | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    const size = d?.z ?? SIZE;
    if (d?.v !== 1 || !Number.isInteger(size) || size < 2 || size > 19 || !isSeat(d.t) || !isSeat(d.s)) return null;
    const phase = d.ph === 'marking' || d.ph === 'done' ? d.ph : 'play';
    const r = d.r;
    const game: GoState = {
      size,
      board: decodeBoard(d.b, size),
      previous: d.pv ? decodeBoard(d.pv, size) : null,
      turn: d.t,
      starter: d.s,
      captures: [count(d.c?.[0]), count(d.c?.[1])],
      passes: count(d.ps),
      moves: count(d.n),
      last: decodeMove(d.la, size),
      phase,
      dead: phase === 'marking' || phase === 'done' ? decodePoints(d.d ?? [], size) : [],
      result: null,
      tally: EMPTY_TALLY.map((_, i) => count(Array.isArray(d.ta) ? d.ta[i] : 0)) as [number, number],
    };
    if (phase === 'done') {
      if (!r || !isSeat(r.w) || (r.why !== 'score' && r.why !== 'resign')) return null;
      // The count is worked out again from the board and the dead stones rather than saved
      const result: GoResult = { winner: r.w, reason: r.why, score: r.why === 'score' ? score(game) : null };
      game.result = result;
    }
    const level: Level = d.l === 'easy' || d.l === 'hard' ? d.l : 'medium';
    return {
      game,
      level,
      opponent: d.o === 'friend' ? 'friend' : 'computer',
      dangerHint: d.dh !== false,
      showTally: d.st === true,
    };
  } catch {
    return null;
  }
}

export function loadSaved(): SavedGo | null {
  try {
    return deserialize(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function save(saved: SavedGo): void {
  try {
    localStorage.setItem(STORAGE_KEY, serialize(saved));
  } catch {
    // not saved; the game still works
  }
}

