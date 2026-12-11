import { describe, expect, it } from 'vitest';
import { newGame, pass, play } from './rules';
import { readAsk, readView, sendView } from './table';

describe('Go at the table', () => {
  it('sends the whole game and reads it back the same', () => {
    let game = play(newGame(), 40)!;
    game = play(game, 41)!;
    const got = readView(JSON.parse(JSON.stringify(sendView(game, []))), 2)!;
    expect(got.game.board).toEqual(game.board);
    expect(got.game.turn).toBe(game.turn);
    expect(got.game.last).toEqual(game.last);
    expect(got.game.previous).toEqual(game.previous);
  });

  it('keeps who tapped Done only while marking', () => {
    const marking = pass(pass(play(newGame(), 40)!));
    expect(marking.phase).toBe('marking');
    expect(readView(sendView(marking, [1]), 2)!.done).toEqual([1]);
    expect(readView(sendView(newGame(), [1]), 2)!.done).toEqual([]);
  });

  it('refuses anything that isn’t a two-seat Go game', () => {
    expect(readView(sendView(newGame(), []), 3)).toBeNull();
    expect(readView({ g: 'junk' }, 2)).toBeNull();
  });

  it('reads a friend’s asks and drops anything else', () => {
    expect(readAsk({ k: 'play', p: 40 })).toEqual({ k: 'play', p: 40 });
    expect(readAsk({ k: 'toggle', p: 3 })).toEqual({ k: 'toggle', p: 3 });
    expect(readAsk({ k: 'play', p: 81 })).toBeNull();
    expect(readAsk({ k: 'pass' })).toEqual({ k: 'pass' });
    expect(readAsk({ k: 'done' })).toEqual({ k: 'done' });
    expect(readAsk({ k: 'jump' })).toBeNull();
  });
});
