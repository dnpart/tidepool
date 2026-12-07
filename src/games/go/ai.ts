// The computer opponent for Go (PLAN.md "Game 8: Go", phase 41): Monte Carlo tree search with RAVE on the fast board.
// Each simulation walks down the tree of moves tried so far, adds one, then finishes the game with a quick playout and
// counts who won; moves that win more get looked at more. RAVE also credits a move with every playout in which its
// player played that point later on, which makes a few hundred playouts worth much more on a small board.
//
// Playouts are random, never fill their own eye, and with high probability answer the last move: take a chain it left
// in atari, or rescue their own chain it put in atari. Levels differ by how many playouts they get (capped by time on the
// phone) and, for Easy, by sometimes taking a lesser move.
//
// The computer passes when the other side has just passed and it's ahead on the board as it stands (scored with the
// same dead-stone guess as the end of the game), or when its best move is somewhere already settled: inside an area
// the playouts give to one side nearly every time, capturing nothing and saving nothing. It never resigns.

import { seededRandom } from '../../util/random';
import { FastBoard, other } from './fastBoard';
import { guessDead, KOMI, score, toFast, type GoState, type Seat } from './rules';
import type { Level } from './storage';

export type { Level } from './storage';

export interface LevelSettings {
  /** Playouts per move. */
  playouts: number;
  /** Time cap per move, in ms (the phone is slower than a laptop; the cap keeps it about a second). */
  maxMs: number;
  /** How often it takes one of its next-best moves instead of the best. */
  wander: number;
  /** How many of the best moves it chooses among when it wanders (only those visited nearly as much as the best). */
  wanderAmong: number;
}

export const LEVELS: Record<Level, LevelSettings> = {
  easy: { playouts: 300, maxMs: 300, wander: 0.35, wanderAmong: 5 },
  medium: { playouts: 1500, maxMs: 700, wander: 0.1, wanderAmong: 3 },
  hard: { playouts: 6000, maxMs: 1200, wander: 0, wanderAmong: 1 },
};

/** A point, or null to pass. */
export type GoChoice = number | null;

export interface ChooseOptions {
  /** Overrides the level's playouts (tests use smaller numbers). */
  playouts?: number;
  /** Overrides the level's time cap; Infinity for none. */
  maxMs?: number;
  random?: () => number;
}

const colorOf = (seat: Seat): 1 | 2 => (seat === 0 ? 1 : 2);

/** How sure the playouts must be that a point is settled before a move there counts as pointless. */
const SETTLED = 0.8;
/** Easy and Medium only wander to moves with at least this share of the best move's visits. */
const WANDER_FLOOR = 0.35;
/** RAVE's weight on its playout-wide statistics fades as a move's own visits grow past about this. */
const RAVE_K = 600;
/** How much of a playout's reward is the margin rather than the win, and the margin that counts as most of it. */
const MARGIN_WEIGHT = 0.2;
const MARGIN_SCALE = 15;
/** How often a playout answers the last move (a capture or a rescue) when it can. */
const ANSWER = 0.9;

interface Node {
  /** The point played to reach this node (-1 at the root). */
  move: number;
  /** Who played it. */
  color: 1 | 2;
  visits: number;
  /** The rewards of the playouts through this node, for whoever played its move (a win is about 1, a loss about 0). */
  wins: number;
  raveVisits: number;
  raveWins: number;
  children: Node[] | null;
}

const newNode = (move: number, color: 1 | 2): Node => ({ move, color, visits: 0, wins: 0, raveVisits: 0, raveWins: 0, children: null });

export interface SearchResult {
  /** The moves at the root, most visited first, with their average reward for the side to move (about its chance to win). */
  moves: { point: number; visits: number; value: number }[];
  /** How likely each point is to end up seat 0's (+1) or seat 1's (-1). */
  ownership: Float32Array;
  playouts: number;
}

/** Runs the search from the position for the side to move. */
export function search(state: GoState, playouts: number, maxMs = Infinity, random = seededRandom(seedOf(state))): SearchResult {
  const root = toFast(state);
  const toPlay = colorOf(state.turn);
  // Komi goes to whoever didn't start: color 1 wins when its count beats color 2's by more than this
  const komi1 = state.starter === 0 ? KOMI : -KOMI;
  const tree = newNode(-1, other(toPlay));
  const board = root.clone();
  const own = new Float32Array(root.area);
  const firstBy = new Int8Array(root.area);
  const moves: number[] = [];
  const colors: (1 | 2)[] = [];
  const path: Node[] = [];
  const started = Date.now();
  let done = 0;

  for (; done < playouts; done++) {
    if ((done & 63) === 0 && done > 0 && Date.now() - started > maxMs) break;
    board.copyFrom(root);
    moves.length = 0;
    colors.length = 0;
    path.length = 0;
    path.push(tree);
    let node = tree;
    let c = toPlay;
    // Down the tree
    while (node.children) {
      if (node.children.length === 0) break;
      node = select(node);
      board.play(node.move, c);
      moves.push(node.move);
      colors.push(c);
      path.push(node);
      c = other(c);
    }
    // Grow it by one
    if (!node.children && (node.visits > 0 || node === tree)) {
      node.children = expand(board, c);
      if (node.children.length > 0) {
        node = select(node);
        board.play(node.move, c);
        moves.push(node.move);
        colors.push(c);
        path.push(node);
        c = other(c);
      }
    }
    // Finish the game
    playout(board, c, random, moves, colors);
    let count = 0;
    for (let p = 0; p < board.area; p++) {
      const o = board.ownerOf(p);
      if (o === 1) {
        count++;
        own[p]++;
      } else if (o === 2) {
        count--;
        own[p]--;
      }
    }
    // Mostly who won, partly by how much, so it still takes stones when it's already winning (and fights to lose by
    // less when it isn't) rather than playing anywhere because every move wins
    const margin = count - komi1;
    const reward1 = (1 - MARGIN_WEIGHT) * (margin > 0 ? 1 : 0) + MARGIN_WEIGHT * (0.5 + 0.5 * Math.tanh(margin / MARGIN_SCALE));
    // Back up: visits along the path, and RAVE for each node's children from the moves played after it
    firstBy.fill(0);
    let j = moves.length - 1;
    for (let i = path.length - 1; i >= 0; i--) {
      // moves[i] onward were played after path[i]
      for (; j >= i; j--) firstBy[moves[j]] = colors[j];
      const n = path[i];
      n.visits++;
      n.wins += n.color === 1 ? reward1 : 1 - reward1;
      if (n.children) {
        for (const ch of n.children) {
          if (firstBy[ch.move] === ch.color) {
            ch.raveVisits++;
            ch.raveWins += ch.color === 1 ? reward1 : 1 - reward1;
          }
        }
      }
    }
  }

  for (let p = 0; p < own.length; p++) own[p] /= Math.max(1, done);
  const children = tree.children ?? [];
  return {
    moves: [...children]
      .sort((a, b) => b.visits - a.visits || b.raveVisits - a.raveVisits)
      .map((ch) => ({ point: ch.move, visits: ch.visits, value: ch.visits ? ch.wins / ch.visits : 0.5 })),
    ownership: own,
    playouts: done,
  };
}

/** The computer's move for the side to move: a point, or null to pass. */
export function chooseMove(state: GoState, level: Level, opts: ChooseOptions = {}): GoChoice {
  if (state.phase !== 'play') return null;
  const settings = LEVELS[level];
  const random = opts.random ?? seededRandom(seedOf(state) ^ 0x5bd1e995);
  const me = state.turn;
  // The other side passed: stop too if that wins
  if (state.passes > 0 && winningAsItStands(state, me)) return null;
  const result = search(state, opts.playouts ?? settings.playouts, opts.maxMs ?? settings.maxMs, random);
  const useful = result.moves.filter((m) => isUseful(state, m.point, result.ownership));
  if (useful.length === 0) return null;
  let pick = useful[0];
  if (settings.wander > 0 && random() < settings.wander) {
    // only among moves the search liked nearly as much, so it never throws away a big capture or rescue
    const among = useful.slice(0, settings.wanderAmong).filter((m) => m.visits >= pick.visits * WANDER_FLOOR);
    if (among.length > 0) pick = among[Math.floor(random() * among.length)];
  }
  return pick.point;
}

/** Whether `seat` wins if the game is scored now, with the dead-stone guess. */
export function winningAsItStands(state: GoState, seat: Seat): boolean {
  const s = score(state, guessDead(state));
  return s.total[seat] > s.total[seat === 0 ? 1 : 0];
}

/**
 * A move worth making: somewhere not yet settled, or one that takes a chain or saves (or threatens) one, which can
 * matter inside a settled area too.
 */
function isUseful(state: GoState, p: number, own: Float32Array): boolean {
  if (Math.abs(own[p]) < SETTLED) return true;
  const fast = toFast(state);
  for (const n of fast.adj[p]) {
    if (fast.color[n] !== 0 && fast.liberties(n, undefined, 3) <= 2) return true;
  }
  return false;
}

// --- the tree ---

function select(node: Node): Node {
  const children = node.children!;
  let best = children[0];
  let bestValue = -Infinity;
  for (const ch of children) {
    let value: number;
    if (ch.visits === 0 && ch.raveVisits === 0) value = 1.1;
    else {
      const beta = ch.raveVisits / (ch.raveVisits + ch.visits + (ch.raveVisits * ch.visits) / RAVE_K + 1e-9);
      const q = ch.visits ? ch.wins / ch.visits : 0.5;
      const r = ch.raveVisits ? ch.raveWins / ch.raveVisits : 0.5;
      value = (1 - beta) * q + beta * r + 0.1 * Math.sqrt(Math.log(node.visits + 1) / (ch.visits + 1));
    }
    if (value > bestValue) {
      bestValue = value;
      best = ch;
    }
  }
  return best;
}

/** The moves `c` could make here (not filling its own eye), with a small head start for a few kinds of move. */
function expand(board: FastBoard, c: 1 | 2): Node[] {
  const out: Node[] = [];
  const size = board.size;
  let stones = 0;
  for (let p = 0; p < board.area; p++) if (board.color[p] !== 0) stones++;
  const opening = stones < board.area / 6;
  for (let p = 0; p < board.area; p++) {
    if (board.isEye(p, c) || !board.isLegal(p, c)) continue;
    const n = newNode(p, c);
    const r = Math.floor(p / size);
    const col = p % size;
    const edge = Math.min(r, col, size - 1 - r, size - 1 - col);
    // Priors as pretend RAVE results: the first line is rarely right early on; taking a chain usually is
    let tries = 0;
    let wins = 0;
    if (edge === 0) {
      tries += 20;
      wins += opening ? 2 : 7;
    } else if (opening && edge === 1) {
      tries += 20;
      wins += 7;
    }
    for (const q of board.adj[p]) {
      if (board.color[q] === other(c) && board.liberties(q, undefined, 2) === 1) {
        tries += 20;
        wins += 18;
        break;
      }
    }
    if (selfAtari(board, p, c)) {
      tries += 20;
      wins += 2;
    }
    n.raveVisits = tries;
    n.raveWins = wins;
    out.push(n);
  }
  return out;
}

// --- playouts ---

/**
 * Finishes the game from `board` with `c` to move: answer the last move when it can (take a chain it left in atari,
 * rescue a chain of its own it put in atari), otherwise a random legal move that isn't into its own eye. Records each
 * move in `moves` / `colors`.
 */
function playout(board: FastBoard, c: 1 | 2, random: () => number, moves: number[], colors: (1 | 2)[]): void {
  const empties = new Int16Array(board.area);
  let passes = 0;
  let last = moves.length > 0 ? moves[moves.length - 1] : -1;
  const limit = board.area * 3;
  for (let move = 0; move < limit && passes < 2; move++) {
    let p = last >= 0 && random() < ANSWER ? answer(board, last, c) : -1;
    if (p < 0) {
      let k = 0;
      for (let q = 0; q < board.area; q++) if (board.color[q] === 0) empties[k++] = q;
      while (k > 0) {
        const i = Math.floor(random() * k);
        const q = empties[i];
        if (!board.isEye(q, c) && board.isLegal(q, c) && !selfAtari(board, q, c)) {
          p = q;
          break;
        }
        empties[i] = empties[--k];
      }
    }
    if (p >= 0) {
      board.play(p, c);
      moves.push(p);
      colors.push(c);
      passes = 0;
    } else {
      board.pass();
      passes++;
    }
    last = p;
    c = other(c);
  }
}

const scratch: number[] = [];

/** A move answering the last one at `last`: a capture or a rescue, or -1 if there's none. */
function answer(board: FastBoard, last: number, c: 1 | 2): number {
  const o = other(c);
  // Take: the stone just played, or a chain of the other side's next to it, left with one liberty
  const around = [last, ...board.adj[last]];
  for (const q of around) {
    if (board.color[q] !== o) continue;
    const lib = onlyLiberty(board, q);
    if (lib >= 0 && board.isLegal(lib, c)) return lib;
  }
  // Rescue: a chain of ours next to it with one liberty; extend if that gives it room, or take something touching it
  for (const q of board.adj[last]) {
    if (board.color[q] !== c) continue;
    const lib = onlyLiberty(board, q);
    if (lib < 0) continue;
    scratch.length = 0;
    board.liberties(q, scratch);
    for (const s of scratch) {
      for (const n of board.adj[s]) {
        if (board.color[n] !== o) continue;
        const cap = onlyLiberty(board, n);
        if (cap >= 0 && board.isLegal(cap, c)) return cap;
      }
    }
    if (board.isLegal(lib, c) && libertiesAfter(board, lib, c) >= 2) return lib;
  }
  return -1;
}

let work: FastBoard | null = null;

/**
 * Whether `c` playing at `p` leaves a chain of two or more of its stones with one liberty, taking nothing: a move that
 * random play makes all the time and that gives the group away. (A lone stone in atari can be a fine move: a ko, or
 * a throw-in.)
 */
export function selfAtari(board: FastBoard, p: number, c: 1 | 2): boolean {
  let empty = 0;
  let joins = false;
  for (const n of board.adj[p]) {
    if (board.color[n] === 0) empty++;
    else if (board.color[n] === c) joins = true;
  }
  if (empty >= 2 || !joins) return false;
  if (!work || work.size !== board.size) work = board.clone();
  else work.copyFrom(board);
  if (work.play(p, c) !== 0) return false;
  return work.liberties(p, undefined, 2) === 1;
}

/** The one liberty of the chain at `p`, or -1 if it has more (or none). */
function onlyLiberty(board: FastBoard, p: number): number {
  if (board.liberties(p, undefined, 2) !== 1) return -1;
  const chain: number[] = [];
  board.liberties(p, chain);
  for (const s of chain) for (const n of board.adj[s]) if (board.color[n] === 0) return n;
  return -1;
}

/** Liberties `c`'s chain at `p` would have after playing there (counting up to 2). */
function libertiesAfter(board: FastBoard, p: number, c: 1 | 2): number {
  const t = board.clone();
  t.play(p, c);
  return t.liberties(p, undefined, 2);
}

// --- helpers ---

/** A steady seed from the position, so the same position gets the same answer. */
export function seedOf(state: GoState): number {
  return state.board.reduce((h: number, s, p) => (s === null ? h : Math.imul(h ^ (p * 3 + s + 1), 0x9e3779b1)), state.moves + 101);
}
