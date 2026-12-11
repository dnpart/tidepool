// Pond Hop for up to four phones (phase 51; the table itself is together/table.ts): what the host sends each phone
// (the whole game, nothing in it is secret, and whether the die is tumbling) and what a friend's phone asks (roll, or
// move a marble).
import { MARBLES, type Move, type PondHopState } from './rules';
import { deserialize, serialize } from './storage';

/** What every phone sees: the game, as a saved game is written, and the die tumbling for whoever's turn it is. */
export interface HopView {
  game: PondHopState;
  tumbling: boolean;
}

export type HopAsk = { k: 'roll' } | { k: 'move'; marble: number; to: number; hop: boolean };

export const encodeGame = (game: PondHopState): string =>
  serialize({ game, opponents: Math.min(3, Math.max(1, game.marbles.length - 1)) as 1 | 2 | 3, showTally: false });

export const sendView = (game: PondHopState, tumbling: boolean) => ({ game: encodeGame(game), tumbling });

/** The host's view, read back the way a saved game is (which checks it), and fitting the table's seats. */
export function readView(raw: unknown, seats: number): HopView | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as { game?: unknown; tumbling?: unknown };
  if (typeof v.game !== 'string') return null;
  const saved = deserialize(v.game);
  if (!saved || saved.game.marbles.length !== seats) return null;
  return { game: saved.game, tumbling: v.tumbling === true };
}

export function readAsk(raw: unknown): HopAsk | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (a.k === 'roll') return { k: 'roll' };
  if (a.k !== 'move') return null;
  if (!Number.isInteger(a.marble) || (a.marble as number) < 0 || (a.marble as number) >= MARBLES || !Number.isInteger(a.to)) return null;
  return { k: 'move', marble: a.marble as number, to: a.to as number, hop: a.hop === true };
}

/** A friend's move as the rules know it (the host finds the full move among the legal ones). */
export const sameAsAsked = (m: Move, asked: { marble: number; to: number; hop: boolean }): boolean =>
  m.marble === asked.marble && m.to === asked.to && m.hop === asked.hop;
