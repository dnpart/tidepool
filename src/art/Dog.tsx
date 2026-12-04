// The Pug + Terrier deck (Dec 4; PLAN.md "Driftwood palette and the Pug + Terrier deck"): the owner's pug and terrier
// (dogArt.ts, from design/art-export/Terrier.svg) wearing the owner's crowns, bow tie, mustache and Queen lashes
// (gardenParts.tsx), with the suit-shaped blush, happy and sleepy eyes and raised paw's pads borrowed from the owner's fox
// and owl (file 02), like the cats. Drawn through <Garden kind="dog" suit>: pugs on hearts and diamonds, terriers on
// spades and clubs.
import { createElement } from 'react';
import type { Suit } from '../cards/deck';
import type { Eyes, Hat } from './Creature';
import { DOG_SHAPES, type DogKind, type DogShape } from './dogArt';
import { FOX_OWL_CELLS, type FoxOwlCellId, type FoxOwlNode } from './foxOwlArt';
import { BowTie, Crown, Lash, Mustache } from './gardenParts';

/** Pugs are the red team (the owner, Dec 2): girls, the fawn pug the princess; terriers the black team, boys. */
export const DOG_KIND: Record<Suit, DogKind> = { hearts: 'pug', diamonds: 'pug', spades: 'terrier', clubs: 'terrier' };
export const DOG_NAME: Record<Suit, string> = { hearts: 'Fawn pug', diamonds: 'Black pug', spades: 'White terrier', clubs: 'Wheaten terrier' };

/** Each suit's coat: the owner's colors swapped (keys as drawn). Hearts and clubs are the owner's own colors. */
const COAT: Record<Suit, Record<string, string>> = {
  hearts: {},
  diamonds: { '#CCBCAF': '#6B625C', '#BEAA99': '#5C544F', '#473529': '#2B2624', '#3A2B21': '#2B2624', '#1E140E': '#141010' },
  spades: {},
  clubs: { '#D2D2D2': '#D9B98E', '#D8D8D8': '#E2C59C' },
};
/** Closed eyes and lashes: dark on the terriers; on the pugs a shade that shows on their dark masks. */
const LID: Record<Suit, string> = { hearts: '#1A110B', diamonds: '#9C8F86', spades: '#3C2916', clubs: '#3C2916' };

/** The black pug's eyes are a warm brown, or they vanish into its mask. */
const EYE: Partial<Record<Suit, string>> = { diamonds: '#6E5444' };
/** The Queen's lashes take the eyes' own color, so they blend in (the owner, Dec 2). */
const LASH: Record<Suit, string> = { hearts: '#1E140E', diamonds: '#6E5444', spades: '#3C2916', clubs: '#3C2916' };

const m6 = (m: number[]) => `matrix(${m.join(' ')})`;

function Shape({ s, coat, transform }: { s: DogShape; coat: Record<string, string>; transform?: string }) {
  const { tag, m, fill, stroke, strokeWidth, linecap } = s;
  const geo = tag === 'path' ? { d: s.d } : tag === 'rect' ? { x: s.x, y: s.y, width: s.width, height: s.height, rx: s.rx, ry: s.ry }
    : { cx: s.cx, cy: s.cy, rx: s.rx, ry: s.ry };
  const paint = (c?: string) => (c ? coat[c] ?? c : c);
  return createElement(tag, {
    ...geo, transform: transform ? `${transform} ${m6(m)}` : m6(m),
    fill: fill ? paint(fill) : 'none',
    ...(stroke ? { stroke: paint(stroke), strokeWidth, strokeLinecap: linecap, strokeLinejoin: 'round' } : {}),
  });
}

const cellOf = (id: FoxOwlCellId) => FOX_OWL_CELLS[id];
const FOX_INK = '#3e4a5a';
/** The fox's happy and sleepy eyes, left then right. */
const CLOSED: Record<'happy' | 'sleepy', { cell: FoxOwlCellId; nodes: FoxOwlNode[] }> = {
  happy: { cell: 'Hearts_Ace', nodes: cellOf('Hearts_Ace').nodes.filter((n) => n.part === 'eyes').sort((a, b) => a.box[0] - b.box[0]) },
  sleepy: { cell: 'Sleepy_fox', nodes: cellOf('Sleepy_fox').nodes.filter((n) => n.part === 'eyes').sort((a, b) => a.box[0] - b.box[0]) },
};
/** The cheering fox Queen's happy eyes and lashes (file 02): per side, the arc and the lash that sits on it. */
const QUEEN_CLOSED = (() => {
  const nodes = cellOf('Cheering_Queen_fox').nodes.filter((n) => n.part === 'eyes').sort((a, b) => a.box[0] - b.box[0]);
  const arcs = nodes.filter((n) => n.box[2] > 5), lashes = nodes.filter((n) => n.box[2] <= 5);
  return [0, 1].map((i) => ({ arc: arcs[i], lash: lashes[i] }));
})();

/** Each suit's blush, from the fox and owl number cards (foxes' hearts and diamonds, owls' spades and clubs). */
const BLUSH_CELL: Record<Suit, FoxOwlCellId> = {
  hearts: 'Hearts_number_cards', diamonds: 'Diamonds_number_cards', spades: 'Spades_number_cards', clubs: 'Clubs_number_cards',
};
const blushOf = (suit: Suit) => cellOf(BLUSH_CELL[suit]).nodes.filter((n) => n.attrs.fill === '#e85477').sort((a, b) => a.box[0] - b.box[0]);

/** One borrowed sheet shape, its middle moved to (x, y) and scaled to `width` wide. */
function Borrowed({ cell, node, x, y, width, color }: { cell: FoxOwlCellId; node: FoxOwlNode; x: number; y: number; width: number; color?: string }) {
  const [bx, by, bw, bh] = node.box;
  const k = width / bw;
  const paint = (v?: string) => (v && v !== 'none' && color && v.toLowerCase() === FOX_INK ? color : v);
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) translate(${-(bx + bw / 2)} ${-(by + bh / 2)}) ${cellOf(cell).transform}`}>
      {createElement(node.tag, { ...node.attrs, fill: paint(node.attrs.fill), stroke: paint(node.attrs.stroke) })}
    </g>
  );
}

/** Where each dog's parts sit (viewBox units), picked by eye on the owner's drawing; crowns in gardenParts' CROWN_FIT. */
const FIT: Record<DogKind, {
  cx: number; closedW: number; closedDy: number; lashMin: number; blush: [number, number, number]; bowtie: [number, number, number];
  mustache: [number, number, number, string?]; wave: number;
}> = {
  terrier: {
    cx: 28.5, closedW: 4.4, closedDy: 0.3, lashMin: 3.6, blush: [7.6, 23.6, 4.2], bowtie: [28.5, 31.6, 10.5],
    mustache: [28.5, 25.1, 8], wave: 0,
  },
  pug: {
    cx: 31.9, closedW: 4.8, closedDy: 0, lashMin: 4.2, blush: [10.2, 25.7, 4.2], bowtie: [31.9, 35.6, 11.5],
    mustache: [31.9, 26.4, 9.5, '#EADBC8'], wave: 1,
  },
};

export interface DogProps {
  suit: Suit;
  eyes?: Eyes;
  hat?: Hat;
  wave?: boolean;
  bowtie?: string;
  blush?: boolean;
}

/** The black pug's Jack wears a light bow tie, since a dark one vanishes on her (like the black cat's). */
const BLACK_PUG_BOWTIE = '#F5E3CD';

/** The pink pads on the owner's waving fox's raised paw (file 02), to put on a dog's raised paw. */
const FOX_WAVE: FoxOwlCellId = 'Waving_fox';
const FOX_PADS = cellOf(FOX_WAVE).nodes.filter((n) => n.attrs.fill === '#d1808b' && n.box[1] > 20);
const padBox = (() => {
  const l = Math.min(...FOX_PADS.map((n) => n.box[0])), t = Math.min(...FOX_PADS.map((n) => n.box[1]));
  const r = Math.max(...FOX_PADS.map((n) => n.box[0] + n.box[2])), b = Math.max(...FOX_PADS.map((n) => n.box[1] + n.box[3]));
  return { cx: (l + r) / 2, cy: (t + b) / 2, w: r - l };
})();
/** The fox's paw is 6.5 wide (its arm's stroke), and its pads cover this much of it. */
const PADS_OF_PAW = padBox.w / 6.5;

/** A dog drawn in the viewBox 0 -8 64 68, for use inside an svg. */
export function DogArt({ suit, eyes = 'open', hat, wave = false, bowtie, blush = true }: DogProps) {
  const kind = DOG_KIND[suit];
  const fit = FIT[kind];
  const coat = COAT[suit];
  const shapes = DOG_SHAPES[kind];
  const eyeShapes = shapes.filter((s) => s.role === 'eye');
  const lid = LID[suit];
  // The raised arm turns about its shoulder, up and out to the viewer's left
  const armBox = shapes.find((s) => s.role === 'arm' && s.which === fit.wave)!.box;
  const pivot = [(armBox[0] + armBox[2]) / 2, armBox[1] + 3];
  const raise = `rotate(150 ${pivot[0]} ${pivot[1]})`;
  /** The raised arm's paw: the second of its two shapes (the first is the arm). */
  const raisedFoot = shapes.filter((s) => s.role === 'arm' && s.which === fit.wave)[1];
  const out: React.ReactNode[] = [];
  shapes.forEach((s, i) => {
    if ((s.role === 'eye' || s.role === 'shine') && eyes !== 'open') return;
    // The shine goes on last, over the Queen's lashes
    if (s.role === 'shine') return;
    if (s.role === 'mouth' && hat === 'king' && kind !== 'pug') return;
    const raised = wave && s.role === 'arm' && s.which === fit.wave;
    const own = s.role === 'eye' && EYE[suit] ? { ...coat, [s.fill!]: EYE[suit]! } : coat;
    if (raised && s === raisedFoot) {
      // Raised, the paw shows its underside: a rounder oval than the owner's foot, the same width, color and place
      // (the owner, Dec 3), with the fox's pads on it (below)
      const [l, t, r, b] = s.box;
      const rx = ((r - l) / 2) * 0.92;
      out.push(<ellipse key={i} cx={(l + r) / 2} cy={(t + b) / 2 - 1} rx={rx} ry={rx * 0.88} fill={coat[s.fill!] ?? s.fill} transform={raise} />);
    } else {
      out.push(<Shape key={i} s={s} coat={own} transform={raised ? raise : undefined} />);
    }
    // Face parts go on once the head and its markings are down: after the last eye-level shape
    if (s.role === (kind === 'pug' ? 'nose' : 'mouth') || (kind === 'terrier' && s.role === 'nose' && hat === 'king')) {
      out.push(<Face key="face" suit={suit} kind={kind} eyes={eyes} hat={hat} lid={lid} eyeShapes={eyeShapes} blush={blush} />);
    }
  });
  // Lashes and closed eyes sit on top of the eyes
  if (eyes !== 'open') {
    const set = CLOSED[eyes];
    eyeShapes.forEach((e) => {
      const side = (e.box[0] + e.box[2]) / 2 < fit.cx ? 0 : 1;
      const [x, y] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2 + fit.closedDy];
      if (eyes === 'happy' && hat === 'queen') {
        // The fox Queen's own arc and lash, moved and sized together so the lash keeps its root on the line
        const { arc, lash } = QUEEN_CLOSED[side];
        const [bx, by, bw, bh] = arc.box;
        const k = fit.closedW / bw;
        const paint = (n: FoxOwlNode, color: string) => createElement(n.tag, { ...n.attrs, fill: n.attrs.fill && n.attrs.fill !== 'none' ? color : n.attrs.fill, stroke: n.attrs.stroke && n.attrs.stroke !== 'none' ? color : n.attrs.stroke });
        out.push(
          <g key={`closed${side}`} transform={`translate(${x} ${y}) scale(${k}) translate(${-(bx + bw / 2)} ${-(by + bh / 2)}) ${cellOf('Cheering_Queen_fox').transform}`}>
            {paint(arc, lid)}
            {paint(lash, LASH[suit])}
          </g>,
        );
      } else {
        out.push(<Borrowed key={`closed${side}`} cell={set.cell} node={set.nodes[side]} x={x} y={y} width={fit.closedW} color={lid} />);
      }
    });
  }
  // The Queen's lashes on open eyes (closed ones carry their own, above); only the Queen wears them (the owner, Dec 3)
  if (hat === 'queen' && eyes === 'open') {
    eyeShapes.forEach((e) => {
      const left = (e.box[0] + e.box[2]) / 2 < fit.cx;
      const w = Math.max(fit.lashMin, e.box[2] - e.box[0]);
      const mid = (e.box[0] + e.box[2]) / 2;
      out.push(<Lash key={`lash${left}`} side={left ? 'left' : 'right'} eye={[mid - w / 2, e.box[1], w, e.box[3] - e.box[1]]} color={LASH[suit]} />);
    });
  }
  if (eyes === 'open') shapes.forEach((s, i) => { if (s.role === 'shine') out.push(<Shape key={`shine${i}`} s={s} coat={coat} />); });
  if (wave) {
    // The fox's pads on the raised paw: the paw's middle, turned up with the arm, the pads sized to its width
    const foot = shapes.filter((s) => s.role === 'arm' && s.which === fit.wave)[1].box;
    const [fx, fy] = [(foot[0] + foot[2]) / 2, (foot[1] + foot[3]) / 2 - 1];
    const a = (150 * Math.PI) / 180;
    const [px, py] = [pivot[0] + (fx - pivot[0]) * Math.cos(a) - (fy - pivot[1]) * Math.sin(a), pivot[1] + (fx - pivot[0]) * Math.sin(a) + (fy - pivot[1]) * Math.cos(a)];
    const k = ((foot[2] - foot[0]) * PADS_OF_PAW * 0.85) / padBox.w;
    out.push(
      <g key="pads" transform={`translate(${px} ${py}) scale(${k}) translate(${-padBox.cx} ${-padBox.cy}) ${cellOf(FOX_WAVE).transform}`}>
        {FOX_PADS.map((n, i) => createElement(n.tag, { key: i, ...n.attrs }))}
      </g>,
    );
  }
  return (
    <g>
      {out}
      {hat === 'king' && kind !== 'pug' && <Mustache cx={fit.mustache[0]} cy={fit.mustache[1]} width={fit.mustache[2]} color={fit.mustache[3] ?? (kind === 'terrier' ? '#3C2916' : undefined)} />}
      <BowTie cx={fit.bowtie[0]} cy={fit.bowtie[1]} width={fit.bowtie[2]} color={bowtie && suit === 'diamonds' ? BLACK_PUG_BOWTIE : bowtie} />
      <Crown hat={hat} suit={suit} fit={kind} cx={fit.cx} />
    </g>
  );
}

function Face({ suit, kind, blush }: { suit: Suit; kind: DogKind; eyes: Eyes; hat?: Hat; lid: string; eyeShapes: DogShape[]; blush: boolean }) {
  if (!blush) return null;
  const [dx, y, w] = FIT[kind].blush;
  const cx = FIT[kind].cx;
  return (
    <>
      {blushOf(suit).map((n, i) => (
        <g key={i} opacity={0.85}>
          <Borrowed cell={BLUSH_CELL[suit]} node={n} x={cx + (i === 0 ? -dx : dx)} y={y} width={w} />
        </g>
      ))}
    </>
  );
}

/** A dog in its own svg, `size` wide. */
export function Dog({ size, ...props }: DogProps & { size: number }) {
  return (
    <svg width={size} height={(size * 68) / 64} viewBox="0 -8 64 68" overflow="visible" role="img" aria-label={DOG_NAME[props.suit]}>
      <DogArt {...props} />
    </svg>
  );
}
