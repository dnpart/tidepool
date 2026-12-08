import { describe, expect, it } from 'vitest';
import { GAMES } from '../games/registry';
import { arrange, DEFAULT_ORDER, move } from './gameOrder';

const ids = GAMES.map((g) => g.id);

describe('the order of the games on Home', () => {
  it('names every game, Pond Hop first', () => {
    expect([...DEFAULT_ORDER].sort()).toEqual([...ids].sort());
    expect(arrange(ids, null)[0]).toBe('pondhop');
  });

  it('keeps a saved order, dropping games that are gone and repeats', () => {
    const saved = ['go', 'checkers', 'solitaire', 'go', ...DEFAULT_ORDER.filter((id) => id !== 'go' && id !== 'solitaire')];
    const out = arrange(ids, saved);
    expect(out.slice(0, 2)).toEqual(['go', 'solitaire']);
    expect(out).toHaveLength(ids.length);
    expect(out).not.toContain('checkers');
  });

  it('slots a game the saved order lacks in after its usual neighbor', () => {
    const saved = DEFAULT_ORDER.filter((id) => id !== 'speed').reverse();
    const out = arrange(ids, saved);
    expect(out.indexOf('speed')).toBe(out.indexOf('solitaire') + 1);
    // with no usual neighbor before it, it goes first
    expect(arrange(ids, DEFAULT_ORDER.slice(1))[0]).toBe('pondhop');
  });

  it('moves a game up, down and to the top', () => {
    expect(move(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(move(['a', 'b', 'c'], 1, 9)).toEqual(['a', 'c', 'b']);
  });
});
