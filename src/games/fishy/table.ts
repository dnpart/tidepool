// Fishy for up to four phones (the table itself is together/table.ts): the host holds every hand and sends each phone
// only what that seat may see: its own cards, how many everyone else holds, the plays on the pile as they were claimed
// (who, how many, which rank), and the cards turned over by a call, which everyone saw. A friend's phone rebuilds the
// game from that with face-down stand-ins for everything it can't see, so the screen draws it as it draws its own.
import { cardId, RANKS, type Card, type Rank } from '../../cards/deck';
import { MAX_PLAY, type FishyState, type LastEvent, type Play } from './rules';
import { cardsFrom } from './storage';

/** A card this phone can't see: never drawn face up, only counted. */
const UNSEEN: Card = { suit: 'spades', rank: 1 };
const unseen = (n: number): Card[] => Array.from({ length: n }, () => UNSEEN);

export interface FishyView {
  /** The game as this seat sees it: other hands, the pile and the cards set aside are stand-ins. */
  game: FishyState;
  /** A computer's call that was a sure thing: how many of the rank it had ("I had three 7s!"), else 0. */
  knew: number;
}

export type FishyAsk = { k: 'play'; ids: string[] } | { k: 'call' } | { k: 'letGo' };

const ids = (cards: readonly Card[]) => cards.map(cardId);

function sendLast(e: LastEvent | null): unknown {
  if (!e) return null;
  return e.kind === 'call' ? { ...e, cards: ids(e.cards) } : e;
}

/** What the host sends one seat. */
export function sendView(game: FishyState, seat: number, knew: number) {
  return {
    v: 1,
    h: ids(game.hands[seat]),
    n: game.hands.map((h) => h.length),
    p: game.pile.map((p) => [p.seat, p.cards.length, p.rank]),
    x: game.aside.length,
    d: game.due,
    ph: game.phase,
    t: game.turn,
    a: game.asking,
    w: game.winner,
    st: game.starter,
    pl: game.plays,
    ta: game.tally,
    l: sendLast(game.last),
    k: knew,
  };
}

const int = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
const isRank = (n: unknown): n is Rank => RANKS.includes(n as Rank);

function readLast(raw: unknown, seats: number): LastEvent | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== 'object') return undefined;
  const e = raw as Record<string, unknown>;
  const seat = (n: unknown): n is number => int(n, 0, seats - 1);
  if (e.kind === 'play' && seat(e.seat) && int(e.count, 1, MAX_PLAY) && isRank(e.rank)) {
    return { kind: 'play', seat: e.seat, count: e.count, rank: e.rank };
  }
  if (e.kind === 'letGo' && seat(e.seat)) return { kind: 'letGo', seat: e.seat };
  if (e.kind === 'call' && seat(e.caller) && seat(e.player) && seat(e.pickedUp) && isRank(e.rank) && int(e.size, 1, 52)) {
    const cards = cardsFrom(e.cards);
    if (!cards || cards.length < 1 || cards.length > MAX_PLAY) return undefined;
    return { kind: 'call', caller: e.caller, player: e.player, rank: e.rank, lie: e.lie === true, cards, pickedUp: e.pickedUp, size: e.size };
  }
  return undefined;
}

/** A seat's view from the host, checked and rebuilt as a game. Null if it isn't one or doesn't fit the table. */
export function readView(raw: unknown, seats: number, you: number): FishyView | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const seat = (n: unknown): n is number => int(n, 0, seats - 1);
  if (d.v !== 1 || !Array.isArray(d.n) || d.n.length !== seats || !d.n.every((n) => int(n, 0, 52))) return null;
  const counts = d.n as number[];
  const hand = cardsFrom(d.h);
  if (!hand || hand.length !== counts[you]) return null;
  if (!Array.isArray(d.p) || !int(d.x, 0, 52) || !isRank(d.d) || !seat(d.t) || !seat(d.st)) return null;
  const pile: Play[] = [];
  for (const p of d.p as unknown[]) {
    if (!Array.isArray(p) || !seat(p[0]) || !int(p[1], 1, MAX_PLAY) || !isRank(p[2])) return null;
    pile.push({ seat: p[0], cards: unseen(p[1]), rank: p[2] });
  }
  const total = counts.reduce((a, b) => a + b, 0) + pile.reduce((n, p) => n + p.cards.length, 0) + d.x;
  if (total !== 52) return null;
  const phase = d.ph;
  if (phase !== 'play' && phase !== 'call' && phase !== 'done') return null;
  if (phase === 'call' && (!seat(d.a) || !pile.length)) return null;
  if (phase === 'done' && (!seat(d.w) || counts[d.w] !== 0)) return null;
  const last = readLast(d.l, seats);
  if (last === undefined) return null;
  const tally = Array.isArray(d.ta) ? d.ta : [];
  const game: FishyState = {
    hands: counts.map((n, s) => (s === you ? hand : unseen(n))),
    aside: unseen(d.x),
    pile,
    due: d.d,
    phase,
    turn: d.t,
    asking: phase === 'call' ? (d.a as number) : null,
    last,
    winner: phase === 'done' ? (d.w as number) : null,
    starter: d.st,
    plays: int(d.pl, 0, 1e6) ? d.pl : 0,
    tally: [0, 1, 2, 3].map((s) => (int(tally[s], 0, 1e6) ? (tally[s] as number) : 0)),
  };
  return { game, knew: int(d.k, 0, 4) ? d.k : 0 };
}

export function readAsk(raw: unknown): FishyAsk | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (a.k === 'call' || a.k === 'letGo') return { k: a.k };
  if (a.k !== 'play' || !Array.isArray(a.ids) || a.ids.length < 1 || a.ids.length > MAX_PLAY) return null;
  return a.ids.every((id) => typeof id === 'string' && id.length <= 3) ? { k: 'play', ids: a.ids as string[] } : null;
}
