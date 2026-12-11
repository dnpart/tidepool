// Speed with a friend on their own phone (PLAN.md "Playing together on two phones", Speed): the shared table with two
// seats, but a race, not turns. The host's phone runs the game and decides close calls: a friend's card counts if it
// still fits when it reaches the host, and otherwise slides back to their hand. Each phone is sent the game from its
// own side ('you' is that phone's player), with the cards it can't see (the other hand, both draw piles, the side
// piles) sent only as counts, plus the 3-2-1, the stalemate flip, and the answers to its plays.
import { cardId, createDeck, type Card } from '../../cards/deck';
import type { SpeedState, Who } from './rules';

/** How the newest card on a center pile arrived, for its entrance animation. */
export type Arrival = Who | 'side';

export interface SpeedExtras {
  /** 3, 2, 1 before the race starts or carries on; 0 while racing. */
  count: number;
  /** The table is stuck and the side piles are about to flip. */
  flipping: boolean;
  /** Stalemate flips so far, so the friend's phone plays the whoosh once each. */
  flips: number;
  arrivals: [Arrival, Arrival];
  /** Cards played so far by each seat. */
  plays: [number, number];
  /** The host's answers to the friend's last few plays: [ask number, counted]. */
  answers: [number, boolean][];
  /** Who tapped Play again, by seat. */
  again: [boolean, boolean];
}

export interface SpeedView extends Omit<SpeedExtras, 'plays' | 'again'> {
  game: SpeedState;
  /** Cards played: [yours, theirs]. */
  plays: [number, number];
  /** Play again: [you, them]. */
  again: [boolean, boolean];
}

export type SpeedAsk = { k: 'play'; n: number; card: string; pile: 0 | 1 } | { k: 'again' };

/** A card this phone can't see: only ever drawn face down. */
const UNSEEN: Card = { suit: 'spades', rank: 1 };
const unseen = (n: number): Card[] => Array.from({ length: n }, () => UNSEEN);
const BY_ID = new Map(createDeck().map((c) => [cardId(c), c]));

const swapWho = <T extends Arrival | null>(w: T): T => (w === 'you' ? 'octo' : w === 'octo' ? 'you' : w) as T;

/** What the host sends one seat (0 the host, 1 the friend, whose side is the game's 'octo'). */
export function sendView(game: SpeedState, seat: number, x: SpeedExtras) {
  const flip = seat === 1;
  const mine = flip ? game.octo : game.you;
  const theirs = flip ? game.you : game.octo;
  const order = <T>(pair: [T, T]): [T, T] => (flip ? [pair[1], pair[0]] : pair);
  return {
    v: 1,
    h: mine.hand.map((c) => (c ? cardId(c) : null)),
    o: theirs.hand.map(Boolean),
    d: [mine.draw.length, theirs.draw.length],
    s: game.side.map((p) => p.length),
    c: game.center.map((p) => p.slice(-2).map(cardId)),
    w: flip ? swapWho(game.winner) : game.winner,
    n: x.count,
    f: x.flipping,
    fc: x.flips,
    a: flip ? x.arrivals.map(swapWho) : x.arrivals,
    p: order(x.plays),
    r: flip ? x.answers : [],
    g: order(x.again),
  };
}

const int = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
const card = (id: unknown) => (typeof id === 'string' ? BY_ID.get(id) : undefined);
const pair = <T>(raw: unknown, ok: (v: unknown) => v is T): [T, T] | null =>
  Array.isArray(raw) && raw.length === 2 && ok(raw[0]) && ok(raw[1]) ? [raw[0], raw[1]] : null;
const isArrival = (v: unknown): v is Arrival => v === 'you' || v === 'octo' || v === 'side';
const isCount = (v: unknown): v is number => int(v, 0, 52);
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

/** The host's view, checked and rebuilt as a game from this phone's side. Null if it isn't one. */
export function readView(raw: unknown, seats: number): SpeedView | null {
  if (!raw || typeof raw !== 'object' || seats !== 2) return null;
  const d = raw as Record<string, unknown>;
  if (d.v !== 1 || !Array.isArray(d.h) || d.h.length !== 5 || !Array.isArray(d.o) || d.o.length !== 5) return null;
  const hand = d.h.map((id) => (id === null ? null : card(id)));
  if (hand.some((c) => c === undefined)) return null;
  const draws = pair(d.d, isCount);
  const sides = pair(d.s, isCount);
  const arrivals = pair(d.a, isArrival);
  const plays = pair(d.p, isCount);
  const again = pair(d.g, isBool);
  if (!draws || !sides || !arrivals || !plays || !again || !Array.isArray(d.c) || d.c.length !== 2) return null;
  const center = d.c.map((p) => (Array.isArray(p) && p.length >= 1 && p.length <= 2 ? p.map(card) : [undefined]));
  if (center.some((p) => p.some((c) => !c))) return null;
  const winner = d.w === 'you' || d.w === 'octo' ? d.w : null;
  const answers = Array.isArray(d.r)
    ? d.r.filter((a): a is [number, boolean] => Array.isArray(a) && int(a[0], 0, 1e9) && isBool(a[1])).slice(-8)
    : [];
  const game: SpeedState = {
    you: { hand: hand as (Card | null)[], draw: unseen(draws[0]) },
    octo: { hand: d.o.map((x) => (x ? UNSEEN : null)), draw: unseen(draws[1]) },
    center: center as [Card[], Card[]],
    side: [unseen(sides[0]), unseen(sides[1])],
    winner,
  };
  return {
    game,
    count: int(d.n, 0, 9) ? d.n : 0,
    flipping: d.f === true,
    flips: int(d.fc, 0, 1e6) ? d.fc : 0,
    arrivals,
    plays,
    answers,
    again,
  };
}

/** A friend's ask, or null if it isn't one. */
export function readAsk(raw: unknown): SpeedAsk | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (a.k === 'play' && int(a.n, 0, 1e9) && typeof a.card === 'string' && BY_ID.has(a.card) && (a.pile === 0 || a.pile === 1)) {
    return { k: 'play', n: a.n, card: a.card, pile: a.pile };
  }
  if (a.k === 'again') return { k: 'again' };
  return null;
}

/**
 * The friend's phone shows its own plays at once, before the host answers: the card goes on the pile and its slot
 * stays empty until the host's view brings the card that refills it. Unchanged if the card isn't there or doesn't fit.
 */
export function shownAhead(game: SpeedState, id: string, pile: 0 | 1): SpeedState {
  const slot = game.you.hand.findIndex((c) => c && cardId(c) === id);
  const target = game.center[pile][game.center[pile].length - 1];
  const played = game.you.hand[slot];
  if (slot < 0 || !played || !target || game.winner) return game;
  const diff = Math.abs(played.rank - target.rank);
  if (diff !== 1 && diff !== 12) return game;
  const center = game.center.map((p, i) => (i === pile ? [...p, played] : p)) as [Card[], Card[]];
  return { ...game, you: { ...game.you, hand: game.you.hand.map((c, i) => (i === slot ? null : c)) }, center };
}
