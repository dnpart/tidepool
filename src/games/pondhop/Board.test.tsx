// The pond fills the circle (design/pond-palettes/koi-ponds.html, chosen Nov 4): each palette has its own water and
// edge, the home lanes run on piers, and a hop leaves its mark on the water.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Board, type HopTrail } from './Board';
import { holeAt, pondFor, POND_LOOK, type PondKind } from './board';

const marbles = [[-1, -1, -1, 2], [-1, -1, -1, -1]];
const hop: HopTrail = { id: 1, from: holeAt(5), to: holeAt(25) };
const draw = (pond: PondKind, mode: 'light' | 'dark' = 'light', withHop = true) =>
  renderToStaticMarkup(<Board marbles={marbles} size={360} targets={[]} label="board" pond={pond} mode={mode} hop={withHop ? hop : null} />);

describe('the Pond Hop board', () => {
  it('gives each palette its pond', () => {
    expect(['lagoon', 'coral', 'winter', 'forest', 'honeycomb', 'koi'].map((p) => pondFor(p))).toEqual(['water', 'water', 'ice', 'leaves', 'honey', 'koi']);
    // Driftwood has the mud puddle in light mode and the washtub in dark
    expect([pondFor('driftwood', 'light'), pondFor('driftwood', 'dark'), pondFor('lagoon', 'dark')]).toEqual(['mud', 'tub', 'water']);
  });

  for (const kind of ['water', 'ice', 'leaves', 'honey', 'koi'] as const) {
    for (const mode of ['light', 'dark'] as const) {
      it(`draws the ${kind} pond in ${mode}: its water, an edge piece under each of the 36 holes off the lily pads, four piers`, () => {
        const svg = draw(kind, mode, false);
        const look = POND_LOOK[kind][mode];
        expect(svg).toContain(look.inner);
        const edge = kind === 'honey' ? `fill="${look.stone[0]}" stroke="${look.stone[1]}" stroke-width="1.6"` : `fill="${look.stone[0]}"`;
        expect(svg.split(edge).length - 1).toBe(36);
        expect(svg).toContain(look.pier);
      });
    }
  }

  it('marks a hop: ripples, a wake and a splash on water, a skate mark on ice, a honey trail in honey', () => {
    for (const kind of ['water', 'leaves', 'koi'] as const) {
      const svg = draw(kind);
      expect(svg.match(/animation-delay:\d+ms/g)).toHaveLength(5);
      expect(svg.match(/pathLength="1"/g)).toHaveLength(2);
      expect(svg.match(/--dx/g)).toHaveLength(6);
    }
    // On Lagoon's pale water the ripples are a deeper teal, not white
    expect(draw('water', 'light')).toContain('#3E8F9C');
    expect(draw('ice').match(/pathLength="1"/g)).toHaveLength(2);
    expect(draw('honey')).toContain('#A9620F');
    expect(draw('water', 'light', false)).not.toContain('animation-delay');
  });

  for (const mode of ['light', 'dark'] as const) {
    it(`draws Driftwood's puppy ponds in ${mode}: mud with stones and rain puddles, a washtub with rivets and suds`, () => {
      const mud = draw('mud', mode, false), mudLook = POND_LOOK.mud[mode];
      expect(mud).toContain(mudLook.inner);
      expect(mud.split(`fill="${mudLook.stone[0]}"`).length - 1).toBe(36);
      expect(mud.split(`fill="${mudLook.puddle![0]}"`).length - 1).toBe(4);
      const tub = draw('tub', mode, false), tubLook = POND_LOOK.tub[mode];
      expect(tub).toContain(tubLook.inner);
      expect(tub.split(`fill="${tubLook.metal![2]}"`).length - 1).toBe(36);
      expect(tub).toContain(tubLook.pier);
      // No lily pads in either: rain puddles in the mud, clumps of bubbles in the tub
      expect(mud).not.toContain('#7cc08a');
      expect(tub).not.toContain('#7cc08a');
    });
  }

  it('marks a hop on the puppy ponds with nine paw prints, a mud splat or rising bubbles', () => {
    const mud = draw('mud');
    expect(mud.split(`fill="${POND_LOOK.mud.light.paw![0]}"`).length - 1).toBe(9);
    expect(mud.match(/--dx/g)).toHaveLength(6);
    const tub = draw('tub', 'dark');
    expect(tub.split(`fill="${POND_LOOK.tub.dark.paw![0]}"`).length - 1).toBe(9);
    expect(tub.match(/animation-delay:\d+ms/g)).toHaveLength(9 + 3);
    expect(draw('mud', 'light', false)).not.toContain('animation-delay');
  });

  it('shows fireflies over the forest pond at night only', () => {
    expect(draw('leaves', 'dark', false)).toContain('#FFF4D6');
    expect(draw('leaves', 'light', false)).not.toContain('#FFF4D6');
  });
});
