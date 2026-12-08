import { describe, expect, it } from 'vitest';
import { GAP, MARGIN, pointAt, pointName, starPoints, viewSize } from './Board';

describe('the Go board drawing', () => {
  it('names points as Go players do: no I, rows counted from the bottom', () => {
    expect(pointName(9, 0)).toBe('A9');
    expect(pointName(9, 80)).toBe('J1');
    expect(pointName(9, 40)).toBe('E5');
  });

  it('puts the star points on the 3-3 points and the middle of a 9 × 9 board', () => {
    expect(starPoints(9).sort((a, b) => a - b)).toEqual([20, 24, 40, 56, 60]);
  });

  it('finds the nearest point to a tap, and nothing outside the lines', () => {
    const size = viewSize(9);
    const at = (x: number, y: number) => pointAt(9, x / size, y / size);
    expect(at(MARGIN, MARGIN)).toBe(0);
    expect(at(MARGIN + 4 * GAP + 15, MARGIN + 4 * GAP - 15)).toBe(40);
    expect(at(size - 12, size - 12)).toBe(80);
    expect(at(MARGIN - GAP * 0.6, MARGIN)).toBe(null);
  });
});
