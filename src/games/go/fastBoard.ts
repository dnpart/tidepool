// A fast, mutable Go board for random playouts: the dead-stone guess at the end of a game (rules.ts `guessDead`) and,
// from phase 41, the computer opponent. `rules.ts` is the referee for real games and keeps its boards immutable; this
// one changes in place and uses the simple ko point, which is the same as the rules' "no going back to the position
// before the opponent's last move" for every single-stone ko (the only kind a random playout meets in practice).
// The tests play random games on both and check they agree move for move.

/** 0 empty, 1 seat 0's stone, 2 seat 1's stone. */
export type Color = 0 | 1 | 2;

export const other = (c: 1 | 2): 1 | 2 => (c === 1 ? 2 : 1);

export class FastBoard {
  readonly size: number;
  readonly area: number;
  readonly color: Int8Array;
  /** The point that can't be played this move (a ko just taken), or -1. */
  ko = -1;
  /** Neighbors (up to 4) and diagonals (up to 4) of each point. */
  readonly adj: Int16Array[];
  readonly diag: Int16Array[];
  private seen: Int32Array;
  private libSeen: Int32Array;
  private stamp = 0;
  private stack: Int16Array;

  constructor(size: number, shared?: FastBoard) {
    this.size = size;
    this.area = size * size;
    this.color = new Int8Array(this.area);
    this.seen = new Int32Array(this.area);
    this.libSeen = new Int32Array(this.area);
    this.stack = new Int16Array(this.area);
    if (shared) {
      this.adj = shared.adj;
      this.diag = shared.diag;
      return;
    }
    this.adj = [];
    this.diag = [];
    for (let p = 0; p < this.area; p++) {
      const r = Math.floor(p / size);
      const c = p % size;
      const a: number[] = [];
      const d: number[] = [];
      if (r > 0) a.push(p - size);
      if (c > 0) a.push(p - 1);
      if (c < size - 1) a.push(p + 1);
      if (r < size - 1) a.push(p + size);
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) d.push(rr * size + cc);
      }
      this.adj.push(Int16Array.from(a));
      this.diag.push(Int16Array.from(d));
    }
  }

  clone(): FastBoard {
    const b = new FastBoard(this.size, this);
    b.color.set(this.color);
    b.ko = this.ko;
    return b;
  }

  copyFrom(src: FastBoard): void {
    this.color.set(src.color);
    this.ko = src.ko;
  }

  /**
   * Walks the chain of stones at `p` (which must hold a stone) and returns its number of liberties. When `out` is given
   * the chain's points are pushed onto it. Stops counting at `limit` liberties (the chain is walked whole only when
   * `out` is given).
   */
  liberties(p: number, out?: number[], limit = Infinity): number {
    const c = this.color[p];
    const s = ++this.stamp;
    const stack = this.stack;
    let top = 0;
    let libs = 0;
    stack[top++] = p;
    this.seen[p] = s;
    while (top > 0) {
      const q = stack[--top];
      if (out) out.push(q);
      const adj = this.adj[q];
      for (let i = 0; i < adj.length; i++) {
        const n = adj[i];
        const nc = this.color[n];
        if (nc === 0) {
          if (this.libSeen[n] !== s) {
            this.libSeen[n] = s;
            libs++;
            if (libs >= limit && !out) return libs;
          }
        } else if (nc === c && this.seen[n] !== s) {
          this.seen[n] = s;
          stack[top++] = n;
        }
      }
    }
    return libs;
  }

  private remove(p: number): number {
    const chain: number[] = [];
    this.liberties(p, chain);
    for (const q of chain) this.color[q] = 0;
    return chain.length;
  }

  /**
   * Plays `c` at `p` if it's legal and returns the number of stones taken (0 or more), or -1 (and changes nothing) if
   * the point is taken, is the ko point, or the stone would have no liberties without taking anything.
   */
  play(p: number, c: 1 | 2): number {
    if (this.color[p] !== 0 || p === this.ko) return -1;
    this.color[p] = c;
    const o = other(c);
    let taken = 0;
    let takenAt = -1;
    const adj = this.adj[p];
    for (let i = 0; i < adj.length; i++) {
      const n = adj[i];
      if (this.color[n] === o && this.liberties(n, undefined, 1) === 0) {
        const k = this.remove(n);
        taken += k;
        takenAt = n;
      }
    }
    if (taken === 0 && this.liberties(p, undefined, 1) === 0) {
      this.color[p] = 0;
      return -1;
    }
    // A ko: one stone taken by a lone stone left with that one liberty
    this.ko = -1;
    if (taken === 1) {
      let lone = true;
      for (let i = 0; i < adj.length; i++) if (this.color[adj[i]] === c) lone = false;
      if (lone && this.liberties(p, undefined, 2) === 1) this.ko = takenAt;
    }
    return taken;
  }

  /** Whether `c` may play at `p`: empty, not the ko point, and the stone keeps a liberty or takes something. */
  isLegal(p: number, c: 1 | 2): boolean {
    if (this.color[p] !== 0 || p === this.ko) return false;
    const adj = this.adj[p];
    for (let i = 0; i < adj.length; i++) {
      const n = adj[i];
      const nc = this.color[n];
      if (nc === 0) return true;
      const libs = this.liberties(n, undefined, 2);
      // joining one of its own chains that has another liberty, or taking a chain of the other side's
      if (nc === c ? libs >= 2 : libs === 1) return true;
    }
    return false;
  }

  pass(): void {
    this.ko = -1;
  }

  /** An eye of `c`'s: every neighbor is `c`'s, and the diagonals don't let the other side in. */
  isEye(p: number, c: 1 | 2): boolean {
    if (this.color[p] !== 0) return false;
    const adj = this.adj[p];
    for (let i = 0; i < adj.length; i++) if (this.color[adj[i]] !== c) return false;
    const diag = this.diag[p];
    const o = other(c);
    let bad = 0;
    for (let i = 0; i < diag.length; i++) if (this.color[diag[i]] === o) bad++;
    return diag.length < 4 ? bad === 0 : bad <= 1;
  }

  /** Plays random moves (never filling its own eye) from `toPlay` until both pass or the move limit, changing the board. */
  playout(toPlay: 1 | 2, random: () => number, maxMoves = this.area * 3): void {
    const empties = new Int16Array(this.area);
    let c = toPlay;
    let passes = 0;
    for (let move = 0; move < maxMoves && passes < 2; move++) {
      let k = 0;
      for (let p = 0; p < this.area; p++) if (this.color[p] === 0) empties[k++] = p;
      let played = false;
      while (k > 0) {
        const i = Math.floor(random() * k);
        const p = empties[i];
        if (!this.isEye(p, c) && this.isLegal(p, c)) {
          this.play(p, c);
          played = true;
          break;
        }
        empties[i] = empties[--k];
      }
      if (played) passes = 0;
      else {
        this.pass();
        passes++;
      }
      c = other(c);
    }
  }

  /**
   * Who owns each point once the board is settled: the stone on it, or for an empty point the one color all its
   * neighbors are (0 if both or none). After a playout every empty point is an eye, so this is the area score.
   */
  ownerOf(p: number): Color {
    const c = this.color[p];
    if (c !== 0) return c as Color;
    let seen: Color = 0;
    const adj = this.adj[p];
    for (let i = 0; i < adj.length; i++) {
      const n = this.color[adj[i]] as Color;
      if (n === 0) return 0;
      if (seen === 0) seen = n;
      else if (seen !== n) return 0;
    }
    return seen;
  }
}

/**
 * How likely each point is to end up seat 0's (+1) or seat 1's (-1), averaged over `count` random playouts from
 * `board`. Half the playouts start with `toPlay` and half with the other side, so whoever moves first doesn't tilt it.
 */
export function ownership(board: FastBoard, toPlay: 1 | 2, count: number, random: () => number): Float32Array {
  const sum = new Float32Array(board.area);
  const work = board.clone();
  for (let i = 0; i < count; i++) {
    work.copyFrom(board);
    work.playout(i % 2 === 0 ? toPlay : other(toPlay), random);
    for (let p = 0; p < board.area; p++) {
      const o = work.ownerOf(p);
      if (o === 1) sum[p] += 1;
      else if (o === 2) sum[p] -= 1;
    }
  }
  for (let p = 0; p < board.area; p++) sum[p] /= count;
  return sum;
}
