// A turn-based game for up to four phones (PLAN.md "Playing together on two phones", the star): the host's phone is
// the referee. It holds the game, checks every friend's ask with the game's own rules, and after each change sends each
// phone the table and that phone's view of the game (all of it in Pond Hop; your own hand and the counts in Fishy).
// Friends' phones only ask. Seats are the rules' own: the host is 0, friends 1 to 3 in the order they joined,
// computers in the seats after them. Each game gives its view and its asks (see games/pondhop/table.ts, fishy/table.ts).
import { DECK_IDS, type DeckId } from '../decks/decks';

/** Phones at most: the host and three friends. */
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
  /** Goes up with every move, so a phone can tell two moves that look the same apart. */
  stamp: number;
}

export type HostMessage =
  | { t: 'table'; you: number; info: TableInfo; view: unknown }
  /** The host stopped playing (`gone`: this phone came back after the game went on without it). */
  | { t: 'bye'; gone?: boolean };

export type GuestMessage<A> =
  /** First thing a phone says after connecting again: the seat it had. */
  | { t: 'hi'; seat: number | null }
  /** The game's own ask: roll, move, play these cards, call. */
  | { t: 'act'; a: A }
  | { t: 'pause'; away: boolean }
  | { t: 'resume' }
  | { t: 'bye' };

const isObject = (m: unknown): m is Record<string, unknown> => !!m && typeof m === 'object';
export const isSeat = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < TABLE_SEATS;

/** A friend's message, its ask read by the game (`readAsk`), or null if it isn't one. */
export function parseGuest<A>(m: unknown, readAsk: (a: unknown) => A | null): GuestMessage<A> | null {
  if (!isObject(m)) return null;
  switch (m.t) {
    case 'hi':
      return { t: 'hi', seat: isSeat(m.seat) ? m.seat : null };
    case 'resume':
    case 'bye':
      return { t: m.t };
    case 'pause':
      return { t: 'pause', away: m.away === true };
    case 'act': {
      const a = readAsk(m.a);
      return a === null ? null : { t: 'act', a };
    }
    default:
      return null;
  }
}

function parsePerson(p: unknown): Person | null {
  if (!isObject(p) || typeof p.name !== 'string') return null;
  return { name: p.name.slice(0, 40) || 'friend', deck: DECK_IDS.includes(p.deck as DeckId) ? (p.deck as DeckId) : 'sea' };
}

/** The table part of the host's message, checked. Null if it isn't one, or puts this phone in a computer's seat. */
export function parseInfo(raw: unknown, you: number): TableInfo | null {
  if (!isObject(raw) || !Array.isArray(raw.seats) || raw.seats.length < 2 || raw.seats.length > TABLE_SEATS) return null;
  const list: unknown[] = raw.seats;
  const seats = list.map((p) => (p === null ? null : parsePerson(p)));
  if (seats.some((p, k) => p === null && list[k] !== null)) return null;
  if (you >= seats.length || !seats[you]) return null;
  const paused = isObject(raw.paused) && isSeat(raw.paused.seat) ? { seat: raw.paused.seat, away: raw.paused.away === true } : null;
  const lost = Array.isArray(raw.lost) ? raw.lost.filter(isSeat) : [];
  return { seats, started: raw.started === true, paused, lost, stamp: Number.isInteger(raw.stamp) ? (raw.stamp as number) : 0 };
}

/** The host's message, the view read by the game (`readView`, given the seats). Null if it isn't one. */
export function parseHost<V>(
  m: unknown,
  readView: (raw: unknown, seats: number, you: number) => V | null,
): { t: 'table'; you: number; info: TableInfo; view: V } | { t: 'bye'; gone: boolean } | null {
  if (!isObject(m)) return null;
  if (m.t === 'bye') return { t: 'bye', gone: m.gone === true };
  if (m.t !== 'table' || !isSeat(m.you)) return null;
  const info = parseInfo(m.info, m.you);
  if (!info) return null;
  const view = readView(m.view, info.seats.length, m.you);
  return view === null ? null : { t: 'table', you: m.you, info, view };
}

/** The table's seats: the people first (the host at 0), then the computers, `max` in all (four, or two for Go). */
export const seatsFor = (people: readonly Person[], computers: number, max = TABLE_SEATS): (Person | null)[] => [
  ...people,
  ...Array<null>(Math.max(0, Math.min(computers, max - people.length))).fill(null),
];

/** How many computers can join a table of this many people: at least one other player, at most `max` in all. */
export const computerChoices = (people: number, max = TABLE_SEATS): number[] =>
  Array.from({ length: Math.max(0, max - people + 1) }, (_, n) => n).filter((n) => people + n >= 2);

/** The seat a phone connecting again takes: the one it asks for if that seat lost its link, else the first lost seat. */
export const rejoinSeat = (lost: readonly number[], asked: number | null): number | null =>
  asked !== null && lost.includes(asked) ? asked : (lost[0] ?? null);

/** A seat whose person left or was let go: a computer plays it from now on. */
export const toComputer = (info: TableInfo, seat: number): TableInfo => ({
  ...info,
  seats: info.seats.map((p, s) => (s === seat ? null : p)),
  lost: info.lost.filter((s) => s !== seat),
  paused: info.paused?.seat === seat ? null : info.paused,
});

/** Whether the game should wait: the lobby, someone paused, or a lost link. */
export const tableHeld = (info: TableInfo): boolean => !info.started || info.paused !== null || info.lost.length > 0;
