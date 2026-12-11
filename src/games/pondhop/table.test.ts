import { describe, expect, it } from 'vitest';
import { legalMoves, move, newGame, roll } from './rules';
import { readAsk, readView, sendView } from './table';

describe('Pond Hop at the table', () => {
  it('reads a friend’s roll and move, and drops anything else', () => {
    expect(readAsk({ k: 'roll' })).toEqual({ k: 'roll' });
    expect(readAsk({ k: 'move', marble: 2, to: 7, hop: true })).toEqual({ k: 'move', marble: 2, to: 7, hop: true });
    expect(readAsk({ k: 'move', marble: 9, to: 7 })).toBeNull();
    expect(readAsk('roll')).toBeNull();
  });

  it('sends the game whole and reads it back the same', () => {
    let game = roll(newGame(2), 6)!;
    game = move(game, legalMoves(game)[0])!;
    const got = readView(JSON.parse(JSON.stringify(sendView(game, true))), 3);
    expect(got?.game.marbles).toEqual(game.marbles);
    expect(got?.game.last).toEqual(game.last);
    expect(got?.tumbling).toBe(true);
  });

  it('refuses a game that does not fit the table', () => {
    const view = sendView(newGame(2), false);
    expect(readView(view, 2)).toBeNull();
    expect(readView({ game: 'junk' }, 3)).toBeNull();
  });
});
