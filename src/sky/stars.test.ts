import { describe, expect, it } from 'vitest';
import {
  COMB_CLUSTERS, CRYSTALS, layoutCluster, makeClouds, makeFireflies, makeLanterns, makeLeaves, makePawTrail, makePetals, makePollen, makeSnow, makeStars, makeStillStars,
} from './stars';
import { seededRandom } from '../util/random';

describe('makeStars', () => {
  it('is stable for the same screen and within the plan ranges', () => {
    const a = makeStars(400, 800);
    expect(a).toEqual(makeStars(400, 800));
    expect(a).toHaveLength(40);
    for (const s of a) {
      expect(s.size).toBeGreaterThanOrEqual(4);
      expect(s.size).toBeLessThanOrEqual(12);
      expect(s.brightness).toBeGreaterThanOrEqual(0.35);
      expect(s.duration).toBeGreaterThanOrEqual(50);
      expect(s.duration).toBeLessThanOrEqual(100);
      expect(s.delay).toBeLessThanOrEqual(0);
      expect(Math.hypot(s.x, s.y / 1.5)).toBeLessThanOrEqual(400 * 0.45 + 1e-9);
    }
  });
});

describe('makeClouds', () => {
  it('puts one cloud in each of five bands', () => {
    const clouds = makeClouds();
    expect(clouds).toHaveLength(5);
    clouds.forEach((c, i) => {
      expect(c.top).toBeGreaterThanOrEqual(i / 5);
      expect(c.top).toBeLessThan((i + 1) / 5);
      expect(c.width).toBeGreaterThanOrEqual(90);
      expect(c.width).toBeLessThanOrEqual(160);
    });
  });
});

describe('makeSnow', () => {
  it('is stable and within the plan ranges for each mode', () => {
    const ranges = { light: { count: 44, size: [3, 7.5], opacity: 0.65 }, dark: { count: 48, size: [2.5, 7], opacity: 0.55 } };
    for (const mode of ['light', 'dark'] as const) {
      const flakes = makeSnow(mode);
      const r = ranges[mode];
      expect(flakes).toEqual(makeSnow(mode));
      expect(flakes).toHaveLength(r.count);
      for (const f of flakes) {
        expect(f.size).toBeGreaterThanOrEqual(r.size[0]);
        expect(f.size).toBeLessThanOrEqual(r.size[1]);
        expect(f.opacity).toBeGreaterThanOrEqual(r.opacity);
        expect(f.opacity).toBeLessThanOrEqual(1);
        expect(f.duration).toBeGreaterThanOrEqual(9);
        expect(f.duration).toBeLessThanOrEqual(17);
        expect(f.delay).toBeLessThanOrEqual(0);
        expect(f.sway).toBeGreaterThanOrEqual(2.6);
        expect(f.sway).toBeLessThanOrEqual(5);
        expect(f.left).toBeGreaterThanOrEqual(0);
        expect(f.left).toBeLessThan(1);
      }
      expect(CRYSTALS[mode]).toHaveLength(3);
    }
  });
});

describe('Honeycomb and Forest skies', () => {
  it('makes the planned number of pollen specks, leaves, fireflies and still stars, within range', () => {
    expect(makePollen('light')).toHaveLength(22);
    expect(makePollen('dark')).toHaveLength(26);
    expect(makePollen('light')).toEqual(makePollen('light'));
    for (const p of [...makePollen('light'), ...makePollen('dark')]) {
      expect(p.size).toBeGreaterThanOrEqual(2.4);
      expect(p.size).toBeLessThanOrEqual(6);
      expect(p.duration).toBeGreaterThanOrEqual(26);
      expect(p.duration).toBeLessThanOrEqual(48);
      expect(p.delay).toBeLessThanOrEqual(0);
    }
    const leaves = makeLeaves();
    expect(leaves).toHaveLength(14);
    for (const l of leaves) {
      expect(l.size).toBeGreaterThanOrEqual(12);
      expect(l.size).toBeLessThanOrEqual(20);
      expect(l.duration).toBeGreaterThanOrEqual(14);
      expect(l.duration).toBeLessThanOrEqual(24);
    }
    const flies = makeFireflies();
    expect(flies).toHaveLength(18);
    for (const f of flies) {
      expect(f.top).toBeGreaterThanOrEqual(0.15);
      expect(Math.abs(f.dx)).toBeLessThanOrEqual(30);
      expect(Math.abs(f.dy)).toBeLessThanOrEqual(30);
    }
    const still = makeStillStars();
    expect(still).toHaveLength(14);
    expect(still.every((s) => s.top <= 0.4)).toBe(true);
  });

  it('lays out each honeycomb cluster from (0, 0) with every cell inside its box', () => {
    for (const cluster of COMB_CLUSTERS) {
      const { centers, width, height } = layoutCluster(cluster);
      expect(centers).toHaveLength(cluster.cells.length);
      for (const [x, y] of centers) {
        expect(x).toBeGreaterThanOrEqual((cluster.r * Math.sqrt(3)) / 2 - 1e-9);
        expect(y).toBeGreaterThanOrEqual(cluster.r - 1e-9);
        expect(x).toBeLessThanOrEqual(width);
        expect(y).toBeLessThanOrEqual(height);
      }
      expect(cluster.filled.every((i) => i < cluster.cells.length)).toBe(true);
    }
  });
});

describe('Koi Garden', () => {
  it('drifts petals down by day and lanterns up by night', () => {
    const petals = makePetals();
    expect(petals).toHaveLength(16);
    expect(petals.every((p) => p.size >= 8 && p.size <= 13 && p.delay <= 0)).toBe(true);
    const lanterns = makeLanterns();
    expect(lanterns).toHaveLength(11);
    expect(lanterns.every((l) => l.dy < 0 && l.top >= 0.12 && l.left >= 0 && l.left <= 1)).toBe(true);
  });
});

describe('makePawTrail', () => {
  it('walks 12 prints a stride apart, left and right in turn, through a spot on the screen', () => {
    for (let seed = 1; seed < 20; seed++) {
      const random = seededRandom(seed);
      const trail = makePawTrail(random, 400, 800);
      expect(trail).toHaveLength(12);
      // Every second print is on the same side, so prints two apart are about two strides apart
      for (let k = 2; k < trail.length; k++) {
        const d = Math.hypot(trail[k].x - trail[k - 2].x, trail[k].y - trail[k - 2].y);
        expect(d).toBeGreaterThan(45);
        expect(d).toBeLessThan(58);
      }
      // The middle of the trail is on the screen
      const mid = trail[6];
      expect(mid.x).toBeGreaterThan(-30);
      expect(mid.x).toBeLessThan(430);
      expect(mid.y).toBeGreaterThan(-30);
      expect(mid.y).toBeLessThan(830);
    }
  });
});
