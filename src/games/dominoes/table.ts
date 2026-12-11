// Dominoes for up to three phones (the table itself is together/table.ts): the host holds every hand and the boneyard
// and sends each phone only what that seat may see: its own tiles, how many everyone else holds, how many are left in
// the boneyard, and the table (the line, the spinner's arms, whose turn, the last turn, the points). A friend's phone
// rebuilds the game from that with face-down stand-ins for every tile it can't see, so the screen draws it as it
// draws its own. Only the screen reads it; the rules never run on it.
import { EMPTY_TALLY, tileId, type DominoesState, type End, type LastTurn, type Placed, type RoundResult, type Tile } from './rules';
import { BY_ID, dec, decPlaced } from './storage';

/**
 * A tile this phone can't see: never drawn face up, only counted. The lowest tile there is for who opens a round
 * (`opening`), so a stand-in never looks like the opening tile on the phone whose turn it is.
 */
const UNSEEN: Tile = { a: 0, b: 1 };
const unseen = (n: number): Tile[] => Array.from({ length: n }, () => UNSEEN);

/** What the host's last change was, so friends' phones play its sound and note once: a tile drawn, or a turn ended. */
export type Happened = 'draw' | 'turn' | null;

export interface DominoesView {
  game: DominoesState;
  happened: Happened;
}

export type DominoesAsk = { k: 'play'; tile: string; end: End } | { k: 'draw' } | { k: 'pass' };

const placed = (line: readonly Placed[]) => line.map((p) => `${p.left}${p.right}`);

/** What the host sends one seat. */
export function sendView(game: DominoesState, seat: number, happened: Happened) {
  const g = game;
  return {
    v: 1,
    h: g.hands[seat].map(tileId),
    n: g.hands.map((h) => h.length),
    b: g.boneyard.length,
    l: placed(g.line),
    sp: g.spinner,
    u: placed(g.up),
    dn: placed(g.down),
    t: g.turn,
    dr: g.drawn,
    la: g.last && { s: g.last.seat, d: g.last.drew, p: g.last.played && tileId(g.last.played), sc: g.last.scored },
    r: g.result,
    ta: g.tally,
    m: g.mode,
    sc: g.scores,
    e: happened,
  };
}

const int = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
const ends: End[] = ['left', 'right', 'up', 'down'];
const key = (p: Placed) => tileId({ a: Math.min(p.left, p.right), b: Math.max(p.left, p.right) });

function readResult(r: unknown, seats: number): RoundResult | null | undefined {
  if (r === null) return null;
  if (!r || typeof r !== 'object') return undefined;
  const x = r as Record<string, unknown>;
  if (!Array.isArray(x.pips) || x.pips.length !== seats || !x.pips.every((n) => int(n, 0, 168))) return undefined;
  if (x.winner !== null && !int(x.winner, 0, seats - 1)) return undefined;
  return {
    winner: x.winner as number | null,
    blocked: x.blocked === true,
    pips: x.pips as number[],
    bonus: int(x.bonus, 0, 1000) ? x.bonus : 0,
    gameOver: x.gameOver === true,
  };
}

/** A seat's view from the host, checked and rebuilt as a game. Null if it isn't one or doesn't fit the table. */
export function readView(raw: unknown, seats: number, you: number): DominoesView | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (d.v !== 1 || (seats !== 2 && seats !== 3) || !int(you, 0, seats - 1)) return null;
  if (!Array.isArray(d.n) || d.n.length !== seats || !d.n.every((n) => int(n, 0, 28)) || !int(d.b, 0, 28)) return null;
  const counts = d.n as number[];
  try {
    const hand = dec(d.h);
    const line = decPlaced(d.l);
    const up = d.u === undefined ? [] : decPlaced(d.u);
    const down = d.dn === undefined ? [] : decPlaced(d.dn);
    if (hand.length !== counts[you]) return null;
    // Every tile is somewhere, and the ones this phone can see are each in one place
    const onTable = [...line, ...up, ...down];
    if (counts.reduce((a, b) => a + b, 0) + (d.b as number) + onTable.length !== 28) return null;
    const seen = [...hand.map(tileId), ...onTable.map(key)];
    if (new Set(seen).size !== seen.length) return null;
    if (line.some((p, i) => i > 0 && line[i - 1].right !== p.left)) return null;
    const spinner = int(d.sp, 0, line.length - 1) && line[d.sp].left === line[d.sp].right ? d.sp : null;
    if ((up.length || down.length) && spinner === null) return null;
    if (!int(d.t, 0, seats - 1)) return null;
    const la = d.la as Record<string, unknown> | null;
    const last: LastTurn | null =
      la && int(la.s, 0, seats - 1)
        ? { seat: la.s, drew: int(la.d, 0, 28) ? la.d : 0, played: la.p ? (BY_ID.get(String(la.p)) ?? null) : null, scored: int(la.sc, 0, 1000) ? la.sc : 0 }
        : null;
    const result = readResult(d.r, seats);
    if (result === undefined) return null;
    const tally = EMPTY_TALLY.map((_, s) => (Array.isArray(d.ta) && int(d.ta[s], 0, 1e6) ? (d.ta[s] as number) : 0));
    const scores = counts.map((_, s) => (Array.isArray(d.sc) && int(d.sc[s], 0, 1000) ? (d.sc[s] as number) : 0));
    const game: DominoesState = {
      hands: counts.map((n, s) => (s === you ? hand : unseen(n))),
      boneyard: unseen(d.b as number),
      line,
      spinner,
      up,
      down,
      turn: d.t as number,
      drawn: int(d.dr, 0, 28) ? d.dr : 0,
      last,
      phase: result ? 'done' : 'play',
      result,
      tally,
      mode: d.m === 'fives' ? 'fives' : 'draw',
      scores,
    };
    return { game, happened: d.e === 'draw' || d.e === 'turn' ? d.e : null };
  } catch {
    return null;
  }
}

/** A friend's ask, or null if it isn't one. */
export function readAsk(raw: unknown): DominoesAsk | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (a.k === 'play' && typeof a.tile === 'string' && BY_ID.has(a.tile) && ends.includes(a.end as End)) {
    return { k: 'play', tile: a.tile, end: a.end as End };
  }
  if (a.k === 'draw' || a.k === 'pass') return { k: a.k };
  return null;
}
