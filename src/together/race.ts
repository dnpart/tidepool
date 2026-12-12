// A race between two phones in a falling-block game (PLAN.md "Racing on two phones"): each phone runs its own tank with
// the game's own rules, and they only tell each other what the other needs: the pace and the seed for a round (the
// host's), who is ready, pebbles sent, pausing, and who filled up (or, in Tide Swap, cleared their columns) first: the
// host decides, so both phones agree. A game can be played as a match, best of three: the first to two rounds wins it.
// `step` is a pure function of the state and one event, so two of them wired together can be tested without phones.
import type { Pace } from '../games/falling/speed';

export type Role = 'host' | 'guest';
export type How = 'filled' | 'cleared';

export interface RaceState {
  role: Role;
  /** Counts the rounds started; every message about a round carries it, so stale ones are ignored. */
  round: number;
  /** Lobby before the first round; playing from `go` until someone fills up; over until both are ready again. */
  stage: 'lobby' | 'playing' | 'over';
  pace: Pace;
  seed: number;
  /** Ready for the next round: [this phone, the friend]. */
  ready: [boolean, boolean];
  /** The 3-2-1 before a round and after a pause. */
  counting: boolean;
  paused: null | { by: 'me' | 'them'; away: boolean };
  /** Who lost this round, once the host has said, and how: the loser filled up, or the winner cleared their columns. */
  loser: null | 'me' | 'them';
  how: How;
  /** The guest's tank filled up ('filled') or cleared ('cleared') and it's waiting for the host's word. */
  waiting: false | How;
  /** Pebbles this phone sent this round, and pebbles taken from the friend so far (running totals, so a message lost
   *  to a dropped link or heard twice still adds up right). */
  sent: number;
  got: number;
  /** Rounds in a match: 1, or 3 for best of three. */
  bestOf: number;
  /** Rounds won in this match: [this phone, the friend]. */
  wins: [number, number];
  /** Matches won this time together (with bestOf 1, rounds): [this phone, the friend]. */
  tally: [number, number];
  linked: boolean;
  /** The friend tapped Stop playing. */
  left: boolean;
}

export type RaceMessage =
  | { t: 'pace'; pace: Pace }
  | { t: 'ready'; round: number }
  | { t: 'go'; round: number; seed: number; pace: Pace }
  | { t: 'pause'; away: boolean }
  | { t: 'resume' }
  | { t: 'lost'; round: number }
  | { t: 'won'; round: number }
  | { t: 'result'; round: number; loser: Role; how: How }
  | { t: 'pebbles'; round: number; total: number }
  | { t: 'bye' };

export type RaceEvent =
  /** This phone: the host's pace picker. */
  | { kind: 'pace'; pace: Pace }
  /** This phone: Ready (or Play again). `seed` is used if this makes the host start a round. */
  | { kind: 'ready'; seed: number }
  | { kind: 'counted' }
  | { kind: 'pause'; away: boolean }
  | { kind: 'resume' }
  /** This phone's tank filled up. */
  | { kind: 'filled' }
  /** This phone's columns are clear (Tide Swap with a friend): it wins the round, if it's first. */
  | { kind: 'cleared' }
  | { kind: 'send'; pebbles: number }
  | { kind: 'linkLost' }
  | { kind: 'relinked' }
  | { kind: 'leave' }
  /** A message from the friend. `seed` as for ready. */
  | { kind: 'msg'; msg: RaceMessage; seed: number };

export interface StepResult {
  state: RaceState;
  /** Messages for the friend. */
  out: RaceMessage[];
  /** Pebbles that just arrived from the friend. */
  arrived: number;
}

export function newRace(role: Role, pace: Pace, bestOf = 1): RaceState {
  return {
    role, round: 0, stage: 'lobby', pace, seed: 0, ready: [false, false], counting: false, paused: null, loser: null,
    how: 'filled', waiting: false, sent: 0, got: 0, bestOf, wins: [0, 0], tally: [0, 0], linked: true, left: false,
  };
}

/** Rounds needed to win a match. */
export const toWin = (s: RaceState) => Math.floor(s.bestOf / 2) + 1;
/** The match is decided (so the next round starts a new one). */
export const matchOver = (s: RaceState) => Math.max(...s.wins) >= toWin(s);
/** The round being played, or just played, in this match (1 to bestOf). */
export const roundOfMatch = (s: RaceState) => s.wins[0] + s.wins[1] + (s.stage === 'playing' && !s.loser ? 1 : 0);

/** Whether this phone's tank should be moving. */
export const racing = (s: RaceState) => s.stage === 'playing' && s.linked && !s.counting && !s.paused && !s.loser && !s.waiting;

/** A new round begins (on the host when both are ready, on the guest when the host says go). */
function begin(s: RaceState, round: number, seed: number, pace: Pace): RaceState {
  const wins: [number, number] = matchOver(s) ? [0, 0] : s.wins;
  return { ...s, round, seed, pace, stage: 'playing', ready: [false, false], counting: true, paused: null, loser: null, waiting: false, sent: 0, got: 0, wins };
}

/** The host starts a round once both phones are ready. */
function maybeGo(s: RaceState, seed: number, out: RaceMessage[]): RaceState {
  if (s.role !== 'host' || !s.ready[0] || !s.ready[1]) return s;
  const next = begin(s, s.round + 1, seed, s.pace);
  out.push({ t: 'go', round: next.round, seed, pace: next.pace });
  return next;
}

/** The round ends: `loser` filled up, or the other cleared, first. Winning the match's last round counts in the tally. */
function decide(s: RaceState, loser: 'me' | 'them', how: How): RaceState {
  const wins: [number, number] = loser === 'me' ? [s.wins[0], s.wins[1] + 1] : [s.wins[0] + 1, s.wins[1]];
  const next = { ...s, stage: 'over' as const, loser, how, waiting: false as const, counting: false, paused: null, wins };
  if (!matchOver(next)) return next;
  return { ...next, tally: loser === 'me' ? [s.tally[0], s.tally[1] + 1] : [s.tally[0] + 1, s.tally[1]] };
}

const asRole = (s: RaceState, who: 'me' | 'them'): Role => ((who === 'me') === (s.role === 'host') ? 'host' : 'guest');

const pausable = (s: RaceState) => s.stage === 'playing' && !s.loser;

export function step(s: RaceState, e: RaceEvent): StepResult {
  const out: RaceMessage[] = [];
  let arrived = 0;
  let next = s;
  switch (e.kind) {
    case 'pace':
      if (s.role === 'host' && s.stage !== 'playing' && e.pace !== s.pace) {
        next = { ...s, pace: e.pace };
        out.push({ t: 'pace', pace: e.pace });
      }
      break;
    case 'ready':
      if (s.stage === 'playing' || s.ready[0]) break;
      next = { ...s, ready: [true, s.ready[1]] };
      out.push({ t: 'ready', round: s.round });
      next = maybeGo(next, e.seed, out);
      break;
    case 'counted':
      if (s.counting && !s.paused) next = { ...s, counting: false };
      break;
    case 'pause':
      if (pausable(s) && !s.paused) {
        next = { ...s, paused: { by: 'me', away: e.away } };
        out.push({ t: 'pause', away: e.away });
      }
      break;
    case 'resume':
      if (s.paused?.by === 'me' && s.linked) {
        next = { ...s, paused: null, counting: true };
        out.push({ t: 'resume' });
      }
      break;
    case 'filled':
    case 'cleared': {
      if (s.stage !== 'playing' || s.loser || s.waiting) break;
      const how: How = e.kind;
      const loser = how === 'filled' ? 'me' : 'them';
      if (s.role === 'host') {
        next = decide(s, loser, how);
        out.push({ t: 'result', round: s.round, loser: asRole(s, loser), how });
      } else {
        next = { ...s, waiting: how };
        out.push({ t: how === 'filled' ? 'lost' : 'won', round: s.round });
      }
      break;
    }
    case 'send':
      if (e.pebbles > 0 && s.stage === 'playing') {
        next = { ...s, sent: s.sent + e.pebbles };
        out.push({ t: 'pebbles', round: s.round, total: next.sent });
      }
      break;
    case 'linkLost':
      if (s.linked) next = { ...s, linked: false };
      break;
    case 'relinked': {
      // Either phone may resume after a lost link; then catch the friend up on anything it may have missed
      next = { ...s, linked: true, left: false, paused: pausable(s) ? { by: 'me', away: false } : null, counting: false };
      if (s.role === 'host' && s.stage !== 'lobby') out.push({ t: 'go', round: s.round, seed: s.seed, pace: s.pace });
      if (s.role === 'host') out.push({ t: 'pace', pace: s.pace });
      if (s.ready[0]) out.push({ t: 'ready', round: s.round });
      if (s.sent) out.push({ t: 'pebbles', round: s.round, total: s.sent });
      if (s.role === 'host' && s.loser) out.push({ t: 'result', round: s.round, loser: asRole(s, s.loser), how: s.how });
      if (s.waiting) out.push({ t: s.waiting === 'filled' ? 'lost' : 'won', round: s.round });
      break;
    }
    case 'leave':
      if (s.linked) out.push({ t: 'bye' });
      next = { ...s, linked: false };
      break;
    case 'msg': {
      const m = e.msg;
      switch (m.t) {
        case 'pace':
          if (s.role === 'guest') next = { ...s, pace: m.pace };
          break;
        case 'ready':
          if (m.round === s.round && s.stage !== 'playing') next = maybeGo({ ...s, ready: [s.ready[0], true] }, e.seed, out);
          break;
        case 'go':
          // A go heard again after a lost link (same round) changes nothing
          if (s.role === 'guest' && m.round > s.round) next = begin(s, m.round, m.seed, m.pace);
          break;
        case 'pause':
          if (pausable(s) && !s.paused) next = { ...s, paused: { by: 'them', away: m.away } };
          break;
        case 'resume':
          if (s.paused) next = { ...s, paused: null, counting: true };
          break;
        case 'lost':
        case 'won':
          if (s.role === 'host' && m.round === s.round && s.stage === 'playing' && !s.loser) {
            const how: How = m.t === 'lost' ? 'filled' : 'cleared';
            const loser = how === 'filled' ? 'them' : 'me';
            next = decide(s, loser, how);
            out.push({ t: 'result', round: s.round, loser: asRole(s, loser), how });
          }
          break;
        case 'result':
          if (s.role === 'guest' && m.round === s.round && !s.loser) next = decide(s, m.loser === 'guest' ? 'me' : 'them', m.how);
          break;
        case 'pebbles':
          if (m.round === s.round && m.total > s.got) {
            arrived = m.total - s.got;
            next = { ...s, got: m.total };
          }
          break;
        case 'bye':
          next = { ...s, linked: false, left: true };
          break;
      }
      break;
    }
  }
  return { state: next, out, arrived };
}

const PACES: readonly string[] = ['gentle', 'steady', 'quick'];

/** Whether something heard from the other phone is a race message (anything else is ignored). */
export function isRaceMessage(m: unknown): m is RaceMessage {
  if (!m || typeof m !== 'object') return false;
  const o = m as Record<string, unknown>;
  const num = (k: string) => typeof o[k] === 'number' && Number.isFinite(o[k]);
  switch (o.t) {
    case 'pace': return PACES.includes(o.pace as string);
    case 'ready': case 'lost': case 'won': return num('round');
    case 'go': return num('round') && num('seed') && PACES.includes(o.pace as string);
    case 'pause': return typeof o.away === 'boolean';
    case 'resume': case 'bye': return true;
    case 'result': return num('round') && (o.loser === 'host' || o.loser === 'guest') && (o.how === 'filled' || o.how === 'cleared');
    case 'pebbles': return num('round') && num('total');
    default: return false;
  }
}
