// Pond Hop for up to four phones (PLAN.md "Playing together on two phones", the star; phase 51): the host's phone is the
// referee. It holds the game, checks every guest's roll and move with rules.ts, and sends every phone the whole table
// after each change (a few hundred bytes). Guests only ask: roll, move, pause. Seats are the rules' own: the host is 0,
// friends 1 to 3 in the order they joined, computers in the seats after them.
import { DECK_IDS, type DeckId } from '../../decks/decks';
import { MARBLES, type Move, type PondHopState } from './rules';
import { deserialize, serialize } from './storage';

/** Phones at most: the host and three friends, one per corner. */
export const TABLE_SEATS = 4;

export interface Person {
  name: string;
  deck: DeckId;
}

/** Who sits where, and what's holding the game up. Sent whole to every phone. */
export interface TableInfo {
  /** By seat: a person, or null for a computer. Its length is the game's number of seats. */
  seats: (Person | null)[];
  /** False while the host is still choosing how many computers join in (the lobby). */
  started: boolean;
  /** Someone has the menu open or left the app; the game waits for them. */
  paused: { seat: number; away: boolean } | null;
  /** Seats whose phone lost its link. The game waits until they're back, or play on without them. */
  lost: number[];
  /** The die is tumbling for whoever's turn it is. */
  tumbling: boolean;
  /** Goes up with every move, so a phone can tell two identical passes apart. */
  stamp: number;
}

export type HostMessage =
  | { t: 'table'; you: number; info: TableInfo; game: string }
  /** The host stopped playing (`gone`: this phone came back after the game went on without it). */
  | { t: 'bye'; gone?: boolean };

export type GuestMessage =
  /** First thing a phone says after connecting again: the seat it had. */
  | { t: 'hi'; seat: number | null }
  | { t: 'roll' }
  | { t: 'move'; marble: number; to: number; hop: boolean }
  | { t: 'pause'; away: boolean }
  | { t: 'resume' }
  | { t: 'bye' };

export const encodeGame = (game: PondHopState): string =>
  serialize({ game, opponents: Math.min(3, Math.max(1, game.marbles.length - 1)) as 1 | 2 | 3, showTally: false });

const isObject = (m: unknown): m is Record<string, unknown> => !!m && typeof m === 'object';
const isSeat = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < TABLE_SEATS;

/** A guest's message, or null if it isn't one. */
export function parseGuest(m: unknown): GuestMessage | null {
  if (!isObject(m)) return null;
  switch (m.t) {
    case 'hi':
      return { t: 'hi', seat: isSeat(m.seat) ? m.seat : null };
    case 'roll':
    case 'resume':
    case 'bye':
      return { t: m.t };
    case 'pause':
      return { t: 'pause', away: m.away === true };
    case 'move':
      if (!Number.isInteger(m.marble) || (m.marble as number) < 0 || (m.marble as number) >= MARBLES) return null;
      if (!Number.isInteger(m.to)) return null;
      return { t: 'move', marble: m.marble as number, to: m.to as number, hop: m.hop === true };
    default:
      return null;
  }
}

function parsePerson(p: unknown): Person | null {
  if (!isObject(p) || typeof p.name !== 'string') return null;
  return { name: p.name.slice(0, 40) || 'friend', deck: DECK_IDS.includes(p.deck as DeckId) ? (p.deck as DeckId) : 'sea' };
}

/** The host's message, checked, with the game read back the way a saved game is. Null if it isn't one. */
export function parseHost(m: unknown): { t: 'table'; you: number; info: TableInfo; game: PondHopState } | { t: 'bye'; gone: boolean } | null {
  if (!isObject(m)) return null;
  if (m.t === 'bye') return { t: 'bye', gone: m.gone === true };
  if (m.t !== 'table' || !isSeat(m.you) || !isObject(m.info) || typeof m.game !== 'string') return null;
  const saved = deserialize(m.game);
  const i = m.info;
  if (!saved || !Array.isArray(i.seats) || i.seats.length !== saved.game.marbles.length) return null;
  const raw: unknown[] = i.seats;
  const seats = raw.map((p) => (p === null ? null : parsePerson(p)));
  if (seats.some((p, k) => p === null && raw[k] !== null)) return null;
  if (m.you >= seats.length || !seats[m.you]) return null;
  const paused = isObject(i.paused) && isSeat(i.paused.seat) ? { seat: i.paused.seat, away: i.paused.away === true } : null;
  const lost = Array.isArray(i.lost) ? i.lost.filter(isSeat) : [];
  return {
    t: 'table',
    you: m.you,
    info: { seats, started: i.started === true, paused, lost, tumbling: i.tumbling === true, stamp: Number.isInteger(i.stamp) ? (i.stamp as number) : 0 },
    game: saved.game,
  };
}

/** The table's seats: the people first (the host at 0), then the computers. */
export const seatsFor = (people: readonly Person[], computers: number): (Person | null)[] => [
  ...people,
  ...Array<null>(Math.max(0, Math.min(computers, TABLE_SEATS - people.length))).fill(null),
];

/** How many computers can join a table of this many people: at least one other player, at most four in all. */
export const computerChoices = (people: number): number[] =>
  Array.from({ length: TABLE_SEATS - people + 1 }, (_, n) => n).filter((n) => people + n >= 2);

/** The seat a phone connecting again takes: the one it asks for if that seat lost its link, else the first lost seat. */
export const rejoinSeat = (lost: readonly number[], asked: number | null): number | null =>
  asked !== null && lost.includes(asked) ? asked : (lost[0] ?? null);

/** A seat whose person left or was let go: a computer plays its marbles from now on. */
export const toComputer = (info: TableInfo, seat: number): TableInfo => ({
  ...info,
  seats: info.seats.map((p, s) => (s === seat ? null : p)),
  lost: info.lost.filter((s) => s !== seat),
  paused: info.paused?.seat === seat ? null : info.paused,
});

/** Whether the game should wait: the lobby, someone paused, or a lost link. */
export const tableHeld = (info: TableInfo): boolean => !info.started || info.paused !== null || info.lost.length > 0;

/** A guest's move as the rules know it (the host finds the full move among the legal ones). */
export const sameAsAsked = (m: Move, asked: { marble: number; to: number; hop: boolean }): boolean =>
  m.marble === asked.marble && m.to === asked.to && m.hop === asked.hop;
