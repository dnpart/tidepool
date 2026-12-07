import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../util/random';
import { FastBoard } from './fastBoard';
import {
  chainAt,
  finish,
  guessDead,
  KOMI,
  legalPoints,
  newGame,
  nextGame,
  pass,
  play,
  resign,
  resume,
  score,
  stonesInAtari,
  toFast,
  toggleDead,
  tryPlay,
  whyIllegal,
  type Board,
  type GoState,
  type Seat,
} from './rules';
import { deserialize, encodeBoard, serialize, type SavedGo } from './storage';

// --- helpers ---

/** A board from rows: '.' empty, x seat 0's stone, o seat 1's. */
function board(rows: string): { board: Board; size: number } {
  const lines = rows.trim().split('\n').map((l) => l.replace(/\s+/g, ''));
  const size = lines.length;
  const cells = lines.join('');
  if (cells.length !== size * size) throw new Error(`need ${size * size} points, got ${cells.length}`);
  return { size, board: [...cells].map((c) => (c === '.' ? null : c === 'x' ? 0 : 1)) };
}
const state = (rows: string, extra: Partial<GoState> = {}): GoState => {
  const b = board(rows);
  return { ...newGame({ size: b.size }), ...b, ...extra };
};
/** A point from row and column. */
const at = (s: GoState, r: number, c: number) => r * s.size + c;
const must = (s: GoState | null): GoState => {
  if (!s) throw new Error('move was illegal');
  return s;
};

describe('placing stones and captures', () => {
  it('takes a stone with no liberties left and counts it', () => {
    const s = state(`
      .....
      ..o..
      .oxo.
      .....
      .....`, { turn: 1 });
    const after = must(play(s, at(s, 3, 2)));
    expect(after.board[at(s, 2, 2)]).toBe(null);
    expect(after.captures).toEqual([0, 1]);
    expect(after.turn).toBe(0);
    expect(after.last).toEqual({ seat: 1, point: at(s, 3, 2), captured: [at(s, 2, 2)] });
  });

  it('takes a stone in the corner', () => {
    const s = state(`
      x....
      .....
      .....
      .....
      .....`, { turn: 1 });
    const a = must(play(s, at(s, 0, 1)));
    const b = must(play(a, at(s, 4, 4)));
    const c = must(play(b, at(s, 1, 0)));
    expect(c.board[0]).toBe(null);
    expect(c.captures).toEqual([0, 1]);
  });

  it('takes a whole chain at once', () => {
    const s = state(`
      .oo..
      oxx..
      .oo..
      .....
      .....`, { turn: 1 });
    expect(chainAt(s.board, s.size, at(s, 1, 1)).liberties).toEqual([at(s, 1, 3)]);
    const after = must(play(s, at(s, 1, 3)));
    expect(after.board[at(s, 1, 1)]).toBe(null);
    expect(after.board[at(s, 1, 2)]).toBe(null);
    expect(after.captures[1]).toBe(2);
    expect(after.last?.captured).toEqual([at(s, 1, 1), at(s, 1, 2)]);
  });

  it("can't play on a stone", () => {
    const s = state(`
      x....
      .....
      .....
      .....
      .....`);
    expect(whyIllegal(s, 0)).toBe('taken');
    expect(play(s, 0)).toBe(null);
  });

  it('forbids suicide, but not a move that takes stones', () => {
    const s = state(`
      .o...
      o....
      .....
      .....
      .....`);
    expect(whyIllegal(s, 0)).toBe('suicide');
    const takes = state(`
      .ox..
      ox...
      x....
      .....
      .....`);
    // each o stone's last liberty is the corner
    expect(whyIllegal(takes, 0)).toBe(null);
    const after = must(play(takes, 0));
    expect(after.board[1]).toBe(null);
    expect(after.board[5]).toBe(null);
    expect(after.captures[0]).toBe(2);
  });
});

describe('ko', () => {
  // The classic shape: seat 1 playing (1,1) takes x's stone at (1,2), and x could take straight back
  const ko = () =>
    state(`
      .xo..
      x.xo.
      .xo..
      .....
      .....`, { turn: 1 });

  it("can't retake at once, but can after a move elsewhere", () => {
    const s = ko();
    // seat 1 plays into the middle and takes x's stone at (1,2)
    const taken = must(play(s, at(s, 1, 1)));
    expect(taken.board[at(s, 1, 2)]).toBe(null);
    expect(taken.last?.captured).toEqual([at(s, 1, 2)]);
    // seat 0 can't take straight back
    expect(whyIllegal(taken, at(s, 1, 2))).toBe('ko');
    expect(legalPoints(taken)).not.toContain(at(s, 1, 2));
    // a threat elsewhere, an answer, and now it can
    const a = must(play(taken, at(s, 4, 4)));
    const b = must(play(a, at(s, 4, 0)));
    expect(whyIllegal(b, at(s, 1, 2))).toBe(null);
    const back = must(play(b, at(s, 1, 2)));
    expect(back.board[at(s, 1, 1)]).toBe(null);
    // and now seat 1 can't take straight back either
    expect(whyIllegal(back, at(s, 1, 1))).toBe('ko');
  });

  it('passing counts as the move elsewhere', () => {
    const taken = must(play(ko(), at(ko(), 1, 1)));
    const passed = pass(taken); // seat 0 passes instead of retaking
    const a = must(play(passed, at(taken, 4, 4))); // seat 1 plays elsewhere
    expect(whyIllegal(a, at(taken, 1, 2))).toBe(null);
  });
});

describe('the end of the game', () => {
  // x owns the left, o the right; each has a living shape, and the middle column is the wall between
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

  it('two passes in a row go to marking, a move in between carries on', () => {
    const s = state(settled);
    const one = pass(s);
    expect(one.phase).toBe('play');
    expect(one.passes).toBe(1);
    const moved = must(play(one, at(s, 0, 7)));
    expect(moved.passes).toBe(0);
    const two = pass(pass(moved));
    expect(two.phase).toBe('marking');
    expect(play(two, at(s, 4, 3))).toBe(null);
    expect(resume(two).phase).toBe('play');
    expect(resume(two).dead).toEqual([]);
  });

  it('scores the area: stones plus the empty points only one side surrounds, plus komi', () => {
    const s = state(settled);
    const sc = score(s);
    const xStones = s.board.filter((p) => p === 0).length;
    const oStones = s.board.filter((p) => p === 1).length;
    expect(sc.stones).toEqual([xStones, oStones]);
    // two empty points touch both sides and count for no one
    expect(sc.owner.filter((o) => o === null).length).toBe(2);
    expect(sc.stones[0] + sc.stones[1] + sc.area[0] + sc.area[1]).toBe(79);
    expect(sc.komi).toEqual([0, KOMI]);
    expect(sc.total).toEqual([sc.stones[0] + sc.area[0], sc.stones[1] + sc.area[1] + KOMI]);
    expect(sc.owner[0]).toBe(0);
    expect(sc.owner[8]).toBe(1);
  });

  it('a point touching both sides counts for no one', () => {
    const s = state(`
      x.o
      x.o
      x.o`);
    const sc = score(s);
    expect(sc.area).toEqual([0, 0]);
    expect(sc.owner[1]).toBe(null);
  });

  it('komi goes to whoever did not start', () => {
    const s = state(settled, { starter: 1 });
    expect(score(s).komi).toEqual([KOMI, 0]);
  });

  it("guesses a lone stone in the other side's area is dead, and living groups aren't", () => {
    const invaded = settled
      .trim()
      .split('\n')
      .map((l, r) => (r === 2 ? l.trim().slice(0, 1) + 'o' + l.trim().slice(2) : l.trim()))
      .join('\n');
    const s = state(invaded);
    const lone = at(s, 2, 1);
    expect(s.board[lone]).toBe(1);
    const dead = guessDead(s);
    expect(dead).toEqual([lone]);
    // steady: the same position gives the same guess
    expect(guessDead(s)).toEqual(dead);
    // and with no invader nothing is dead
    expect(guessDead(state(settled))).toEqual([]);
  });

  it('a group with two eyes lives; one eye, or one eye of two points, is dead', () => {
    const top = `
      ....x.o..
      .x..x.o..
      ....x.o.o
      xxxxx.o..
      ooooooooo`;
    const marked = (bottom: string) => {
      const s = state(top + bottom);
      const dead = new Set(guessDead(s));
      return s.board.flatMap((v, p) => (v === 0 && p >= 45 ? [dead.has(p)] : []));
    };
    // two eyes (and a third): alive
    expect(marked(`
      ..o.ooxxx
      .o..oxx.x
      ..o.ox.xx
      ....ox.x.`).every((d) => !d)).toBe(true);
    // one eye: dead
    expect(marked(`
      ..o.ooooo
      .o..oxxxo
      ..o.ox.xo
      ....oxxxo`).every((d) => d)).toBe(true);
    // one eye two points long: dead
    expect(marked(`
      ..o.ooooo
      .o.oxxxxo
      ..o.x..xo
      ....xxxxo`).every((d) => d)).toBe(true);
  });

  it('the guess lands in marking, a tap changes a whole chain, and finish counts the dead for the surrounder', () => {
    const s = state(`
      .x.xo.o..
      xx.xo.ooo
      .o.xooo.o
      xxxxo..oo
      ..x.oo...
      xx.xoooo.
      .xxxo..x.
      x.x.ooo.o
      .x.xo.o..`);
    const marking = pass(pass(s));
    expect(marking.phase).toBe('marking');
    expect(new Set(marking.dead)).toEqual(new Set([at(s, 2, 1), at(s, 6, 7)]));
    // tap the x stone in o's area: alive again, tap again: dead
    const alive = toggleDead(marking, at(s, 6, 7));
    expect(alive.dead).toEqual([at(s, 2, 1)]);
    expect(toggleDead(alive, at(s, 6, 7)).dead).toEqual(marking.dead);
    const done = finish(marking);
    expect(done.phase).toBe('done');
    const sc = done.result!.score!;
    expect(sc.owner[at(s, 2, 1)]).toBe(0);
    expect(sc.owner[at(s, 6, 7)]).toBe(1);
    expect(done.result!.winner).toBe(sc.total[0] > sc.total[1] ? 0 : 1);
    expect(done.tally[done.result!.winner]).toBe(1);
  });

  it('resigning ends the game for the other side', () => {
    const s = newGame();
    const done = resign(s, 0);
    expect(done.phase).toBe('done');
    expect(done.result).toEqual({ winner: 1, reason: 'resign', score: null });
    expect(done.tally).toEqual([0, 1]);
    expect(resign(done, 1)).toBe(done);
  });

  it('the next game has the other side starting, and keeps the tally', () => {
    const done = resign(newGame(), 1);
    const next = nextGame(done);
    expect(next.starter).toBe(1);
    expect(next.turn).toBe(1);
    expect(next.tally).toEqual([1, 0]);
    expect(next.board.every((p) => p === null)).toBe(true);
    expect(nextGame(next).starter).toBe(0);
  });
});

describe('the danger hint', () => {
  it('lists the stones of every chain with one liberty left', () => {
    const s = state(`
      xo...
      .....
      ..x..
      .xox.
      .....`);
    expect(stonesInAtari(s.board, s.size)).toEqual([at(s, 0, 0), at(s, 3, 2)].sort((a, b) => a - b));
  });
});

describe('the fast board agrees with the rules', () => {
  it('in random games, move for move: the same legal points, captures and boards', () => {
    const random = seededRandom(7);
    for (let game = 0; game < 12; game++) {
      let s = newGame({ starter: (game % 2) as Seat });
      const fast = toFast(s);
      for (let move = 0; move < 150 && s.phase === 'play'; move++) {
        const legal = legalPoints(s);
        const fastLegal = s.board.flatMap((_, p) => {
          const t = fast.clone();
          return t.play(p, s.turn === 0 ? 1 : 2) >= 0 ? [p] : [];
        });
        expect(fastLegal).toEqual(legal);
        expect(s.board.flatMap((_, p) => (fast.isLegal(p, s.turn === 0 ? 1 : 2) ? [p] : []))).toEqual(legal);
        if (legal.length === 0 || random() < 0.03) {
          s = pass(s);
          fast.pass();
          continue;
        }
        const p = legal[Math.floor(random() * legal.length)];
        const taken = fast.play(p, s.turn === 0 ? 1 : 2);
        const r = tryPlay(s, p);
        if (!('state' in r)) throw new Error('legal move refused');
        expect(taken).toBe(r.state.last!.captured.length);
        s = r.state;
        expect(encodeBoard([...fast.color].map((c) => (c === 0 ? null : c === 1 ? 0 : 1)))).toBe(encodeBoard(s.board));
      }
    }
  });

  it('toFast keeps a ko that was just taken', () => {
    const s = state(`
      .xo..
      x.xo.
      .xo..
      .....
      .....`, { turn: 1 });
    const taken = must(play(s, at(s, 1, 1)));
    const fast = toFast(taken);
    expect(fast.ko).toBe(at(s, 1, 2));
    expect(fast.play(at(s, 1, 2), 1)).toBe(-1);
  });

  it('a fast board knows an eye', () => {
    const f = new FastBoard(5);
    for (const p of [1, 5, 7, 11]) f.color[p] = 1;
    // point 6 is surrounded by 1s on all four sides, with no 2s on its diagonals
    expect(f.isEye(6, 1)).toBe(true);
    f.color[0] = 2;
    expect(f.isEye(6, 1)).toBe(true);
    f.color[12] = 2;
    expect(f.isEye(6, 1)).toBe(false);
  });
});

describe('saving', () => {
  const saved = (game: GoState): SavedGo => ({ game, level: 'hard', opponent: 'friend', dangerHint: false, showTally: true });

  it('round-trips a game in play, with the ko still in force', () => {
    const s = state(`
      .xo......
      x.xo.....
      .xo......
      .........
      .........
      .........
      .........
      .........
      .........`, { turn: 1 });
    const taken = must(play(s, at(s, 1, 1)));
    const back = deserialize(serialize(saved(taken)))!;
    expect(back.game).toEqual(taken);
    expect(back.level).toBe('hard');
    expect(back.opponent).toBe('friend');
    expect(back.dangerHint).toBe(false);
    expect(back.showTally).toBe(true);
    expect(whyIllegal(back.game, at(s, 1, 2))).toBe('ko');
  });

  it('round-trips marking and a finished game, working the score out again', () => {
    let s = newGame();
    for (const p of [40, 41, 30, 31, 50, 51]) s = must(play(s, p));
    const marking = pass(pass(s));
    expect(deserialize(serialize(saved(marking)))!.game).toEqual(marking);
    const done = finish(marking);
    expect(deserialize(serialize(saved(done)))!.game).toEqual(done);
    const resigned = resign(s, 0);
    expect(deserialize(serialize(saved(resigned)))!.game).toEqual(resigned);
  });

  it('defaults: medium, the computer, the danger hint on', () => {
    const raw = JSON.parse(serialize(saved(newGame())));
    delete raw.l;
    delete raw.o;
    delete raw.dh;
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.level).toBe('medium');
    expect(back.opponent).toBe('computer');
    expect(back.dangerHint).toBe(true);
  });

  it('throws away a damaged save', () => {
    expect(deserialize(null)).toBe(null);
    expect(deserialize('{')).toBe(null);
    const raw = JSON.parse(serialize(saved(newGame())));
    expect(deserialize(JSON.stringify({ ...raw, b: 'x' }))).toBe(null);
    expect(deserialize(JSON.stringify({ ...raw, v: 2 }))).toBe(null);
    expect(deserialize(JSON.stringify({ ...raw, b: raw.b.replace('.', 'q') }))).toBe(null);
    expect(deserialize(JSON.stringify({ ...raw, ph: 'done', r: null }))).toBe(null);
  });
});
