// Go on two phones (the table itself is together/table.ts): the host plays cream (seat 0), the friend ink (seat 1),
// and whoever starts alternates by game. Nothing in Go is hidden, so the host sends both phones the whole game, as a
// saved game is written, plus who has tapped Done while marking (the count stands once both have). A friend's phone
// asks to place a stone, pass, resign, change a group's marking, keep playing or tap Done.
import { SIZE, type GoState } from './rules';
import { deserialize, serialize } from './storage';

export interface GoView {
  game: GoState;
  /** Seats that tapped Done while marking. */
  done: number[];
}

export type GoAsk =
  | { k: 'play'; p: number }
  | { k: 'pass' }
  | { k: 'resign' }
  | { k: 'toggle'; p: number }
  | { k: 'resume' }
  | { k: 'done' };

export const sendView = (game: GoState, done: readonly number[]) => ({
  g: serialize({ game, level: 'medium', opponent: 'computer', dangerHint: true, showTally: false }),
  d: done,
});

/** The host's view, read back the way a saved game is (which checks it). Go's table is always two. */
export function readView(raw: unknown, seats: number): GoView | null {
  if (!raw || typeof raw !== 'object' || seats !== 2) return null;
  const v = raw as { g?: unknown; d?: unknown };
  if (typeof v.g !== 'string') return null;
  const saved = deserialize(v.g);
  if (!saved) return null;
  const done = Array.isArray(v.d) ? v.d.filter((s): s is number => s === 0 || s === 1) : [];
  return { game: saved.game, done: saved.game.phase === 'marking' ? done : [] };
}

const isPoint = (p: unknown): p is number => Number.isInteger(p) && (p as number) >= 0 && (p as number) < SIZE * SIZE;

export function readAsk(raw: unknown): GoAsk | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  switch (a.k) {
    case 'pass':
    case 'resign':
    case 'resume':
    case 'done':
      return { k: a.k };
    case 'play':
    case 'toggle':
      return isPoint(a.p) ? { k: a.k, p: a.p } : null;
    default:
      return null;
  }
}
