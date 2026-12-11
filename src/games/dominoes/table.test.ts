import { describe, expect, it } from 'vitest';
import { draw, legalPlays, mustDraw, newGame, takeTurn, tileId, type DominoesState, type Tile } from './rules';
import { readAsk, readView, sendView } from './table';

/** A steady random for repeatable games. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

const wire = (game: DominoesState, seat: number) => JSON.parse(JSON.stringify(sendView(game, seat, 'turn')));

/** The same game with every tile this seat can't see dealt out again among the others and the boneyard. */
function reshuffled(game: DominoesState, seat: number, random: () => number): DominoesState {
  const hidden: Tile[] = [...game.hands.flatMap((h, s) => (s === seat ? [] : h)), ...game.boneyard];
  for (let i = hidden.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [hidden[i], hidden[j]] = [hidden[j], hidden[i]];
  }
  let k = 0;
  const take = (n: number) => hidden.slice(k, (k += n));
  const hands = game.hands.map((h, s) => (s === seat ? h : take(h.length)));
  return { ...game, hands, boneyard: take(game.boneyard.length) };
}

describe('Dominoes at the table', () => {
  it('sends each phone its own tiles and nothing about anyone else’s or the boneyard', () => {
    const random = seeded(11);
    for (const opponents of [1, 2] as const) {
      for (const mode of ['draw', 'fives'] as const) {
        let game = newGame(opponents, random, mode);
        for (let k = 0; k < 60 && game.phase === 'play'; k++) {
          for (let seat = 0; seat <= opponents; seat++) {
            // Moving the hidden tiles around changes nothing this seat is sent
            expect(wire(reshuffled(game, seat, random), seat)).toEqual(wire(game, seat));
          }
          game = takeTurn(game);
        }
      }
    }
  });

  it('rebuilds the table, the counts and the seat’s own hand', () => {
    const random = seeded(3);
    let game = newGame(2, random, 'fives');
    for (let k = 0; k < 6; k++) game = takeTurn(game);
    for (let seat = 0; seat < 3; seat++) {
      const got = readView(wire(game, seat), 3, seat)!.game;
      expect(got.hands[seat]).toEqual(game.hands[seat]);
      expect(got.hands.map((h) => h.length)).toEqual(game.hands.map((h) => h.length));
      expect(got.boneyard.length).toBe(game.boneyard.length);
      expect([got.line, got.up, got.down, got.spinner]).toEqual([game.line, game.up, game.down, game.spinner]);
      expect([got.turn, got.last, got.scores, got.mode, got.phase]).toEqual([game.turn, game.last, game.scores, game.mode, game.phase]);
    }
  });

  it('works out the same plays and draws on a friend’s phone as on the host', () => {
    const random = seeded(5);
    for (let round = 0; round < 20; round++) {
      let game = newGame(round % 2 ? 1 : 2, random);
      for (let k = 0; k < 40 && game.phase === 'play'; k++) {
        const seat = game.turn;
        const got = readView(wire(game, seat), game.hands.length, seat)!.game;
        expect(legalPlays(got)).toEqual(legalPlays(game));
        expect(mustDraw(got)).toBe(mustDraw(game));
        game = mustDraw(game) ? draw(game)! : takeTurn(game);
      }
    }
  });

  it('refuses a view that doesn’t add up or fit the table', () => {
    const game = newGame(2, seeded(1));
    expect(readView(wire(game, 0), 2, 0)).toBeNull();
    expect(readView({ ...wire(game, 0), b: 3 }, 3, 0)).toBeNull();
    expect(readView({ ...wire(game, 0), h: [...wire(game, 0).h, tileId(game.hands[1][0])] }, 3, 0)).toBeNull();
    expect(readView('junk', 3, 0)).toBeNull();
    expect(readView(wire(game, 1), 3, 1)!.happened).toBe('turn');
  });

  it('reads a friend’s asks and drops anything else', () => {
    expect(readAsk({ k: 'play', tile: '36', end: 'left' })).toEqual({ k: 'play', tile: '36', end: 'left' });
    expect(readAsk({ k: 'draw' })).toEqual({ k: 'draw' });
    expect(readAsk({ k: 'pass' })).toEqual({ k: 'pass' });
    expect(readAsk({ k: 'play', tile: '77', end: 'left' })).toBeNull();
    expect(readAsk({ k: 'play', tile: '36', end: 'middle' })).toBeNull();
    expect(readAsk({ k: 'resign' })).toBeNull();
  });
});
