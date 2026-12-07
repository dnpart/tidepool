import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../util/random';
import { chooseMove, LEVELS, search, selfAtari, type Level } from './ai';
import { finish, legalPoints, newGame, pass, play, score, toFast, type GoState, type Seat } from './rules';

/** A 9 × 9 position from rows: '.' empty, x seat 0's stone, o seat 1's. */
const position = (rows: string, extra: Partial<GoState> = {}): GoState => ({
  ...newGame(),
  board: [...rows.replace(/\s+/g, '')].map((c) => (c === '.' ? null : c === 'x' ? 0 : 1)),
  ...extra,
});
const at = (r: number, c: number) => r * 9 + c;
const quick = { maxMs: Infinity };

// o's four stones in the middle have one liberty left, at (4,6)
const atari = `
  .........
  .........
  ...xxx...
  ..xooox..
  ..xooo...
  ...xxx...
  .........
  .........
  .........`;

// The settled board from the rules tests: x owns the left, o the right, with two neutral points
const settled = `
  .x.xo.o..
  xx.xo.ooo
  ...xooo.o
  xxxxo..oo
  ..x.oo...
  xx.xoooo.
  .xxxo...o
  x.x.ooo.o
  .x.xo.o..`;

describe('the computer', () => {
  it('takes a group in atari, at every level', () => {
    for (const level of ['easy', 'medium', 'hard'] as Level[]) {
      expect(chooseMove(position(atari, { turn: 0 }), level, { ...quick, playouts: Math.min(LEVELS[level].playouts, 1500) })).toBe(
        at(4, 6),
      );
    }
  });

  it('rescues its own group in atari', () => {
    expect(chooseMove(position(atari, { turn: 1 }), 'hard', { ...quick, playouts: 1500 })).toBe(at(4, 6));
  });

  it('passes back when the other side has passed and it is ahead', () => {
    // o (seat 1) is ahead on the settled board; x has just passed
    const s = position(settled, { turn: 1, passes: 1 });
    expect(score(s).total[1]).toBeGreaterThan(score(s).total[0]);
    expect(chooseMove(s, 'hard', quick)).toBe(null);
  });

  it("on a settled board it fills a neutral point or passes, never playing inside anyone's area", () => {
    const owner = score(position(settled)).owner;
    const neutral = owner.flatMap((o, p) => (o === null ? [p] : []));
    expect(neutral).toEqual([at(4, 3), at(7, 3)]);
    for (const turn of [0, 1] as Seat[]) {
      const p = chooseMove(position(settled, { turn }), 'medium', { ...quick, playouts: 800 });
      expect(p === null || neutral.includes(p)).toBe(true);
    }
  });

  it('gives the same answer for the same position', () => {
    const s = position(atari, { turn: 1 });
    const a = search(s, 400);
    const b = search(s, 400);
    expect(a.moves.slice(0, 5)).toEqual(b.moves.slice(0, 5));
  });

  it('stops at its time cap', () => {
    const t = Date.now();
    const r = search(newGame(), 1_000_000, 150);
    expect(Date.now() - t).toBeLessThan(1500);
    expect(r.playouts).toBeLessThan(1_000_000);
    expect(r.playouts).toBeGreaterThan(0);
  });

  it('only plays legal moves, and never into its own eye, through a whole game', () => {
    let s = newGame();
    const random = seededRandom(3);
    while (s.phase === 'play' && s.moves < 200) {
      const p = chooseMove(s, 'easy', { ...quick, playouts: 120, random });
      if (p === null) {
        s = pass(s);
        continue;
      }
      expect(legalPoints(s)).toContain(p);
      expect(toFast(s).isEye(p, s.turn === 0 ? 1 : 2)).toBe(false);
      s = play(s, p)!;
    }
    expect(s.phase).toBe('marking');
  });

  it('knows self-atari: two stones left with one liberty, taking nothing', () => {
    const s = position(`
      .........
      .........
      ...ooo...
      ..ox.xo..
      ...ooo...
      .........
      .........
      .........
      .........`);
    // with (2,4) opened up, x joining its two stones at (3,4) leaves the three with that one liberty
    const open = { ...s, board: s.board.map((v, p) => (p === at(2, 4) ? null : v)) };
    const fast = toFast(open);
    expect(selfAtari(fast, at(3, 4), 1)).toBe(true);
    // a lone stone in atari isn't counted (it may be a throw-in or a ko)
    expect(selfAtari(fast, at(8, 8), 1)).toBe(false);
  });

  it('Hard beats Easy', () => {
    // Smaller budgets than the phone uses, so the test stays quick; each plays both colors
    let hardWins = 0;
    for (let i = 0; i < 4; i++) {
      const hardSeat = (i % 2) as Seat;
      let s = newGame({ starter: (Math.floor(i / 2) % 2) as Seat });
      const random = seededRandom(50 + i);
      while (s.phase === 'play' && s.moves < 200) {
        const hard = s.turn === hardSeat;
        const p = chooseMove(s, hard ? 'hard' : 'easy', { ...quick, playouts: hard ? 400 : 100, random });
        s = p === null ? pass(s) : play(s, p)!;
      }
      s = finish(s);
      if (s.result?.winner === hardSeat) hardWins++;
    }
    expect(hardWins).toBe(4);
  }, 120_000);
});

describe('asking the computer', () => {
  it('answers on the main thread where there are no workers, and only the newest question', async () => {
    const { makeComputer } = await import('./computer');
    const computer = makeComputer();
    const s = position(atari, { turn: 0 });
    const first = computer.think(s, 'easy');
    const second = computer.think(s, 'medium');
    let firstAnswered = false;
    void first.then(() => (firstAnswered = true));
    expect(await second).toBe(at(4, 6));
    expect(firstAnswered).toBe(false);
    computer.stop();
  });
});
