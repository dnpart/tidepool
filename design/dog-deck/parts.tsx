// Parts shared by the mockup (mockup.tsx) and the page to share (share.tsx). Mockup (Dec 2): the Pug + Terrier deck from the owner's drawings, three Driftwood palettes, and three puppy ponds for
// Pond Hop with paw prints. Built into dogs.html by `node design/dog-deck/build.mjs`.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Suit } from '../../src/cards/deck';
import { Marble } from '../../src/games/pondhop/Board';
import { Rock } from '../../src/games/pondhop/Pond';
import { CENTER as C, CORNER_SPOTS, cornerOf, holeAt, laneAt, MARBLE_COLORS, POND, type PondLook } from '../../src/games/pondhop/board';
import { PADS, STARTS, TRACK } from '../../src/games/pondhop/rules';
import { ArtPiece } from '../../src/art/Piece';
import { DOG_NAME, DogArt, type DogProps } from './Dog';
import { DOG_DECK, DogCard, tieFor } from './DogCard';
import { Card } from '../../src/cards/Card';
import { SettingsProvider } from '../../src/settings/SettingsContext';
import type { Rank as AppRank, Suit as AppSuit } from '../../src/cards/deck';

export type Mode = 'light' | 'dark';
export const SUITS: Suit[] = ['hearts', 'diamonds', 'spades', 'clubs'];
export const SUIT_WORD: Record<Suit, string> = { hearts: 'Hearts', diamonds: 'Diamonds', spades: 'Spades', clubs: 'Clubs' };
export const r2 = (n: number) => Math.round(n * 100) / 100;

// ---------- Driftwood: three palettes to choose from ----------
export interface Tok { bg: string; surface: string; ink: string; sub: string; accent: string; onAccent: string; soft: string; line: string }
/**
 * Round four (Dec 2, the owner: start over, mostly neutral and not too dark; turquoise is fine, the name is Driftwood).
 * Every pair the app checks passes 4.5:1 (lowest 4.7 light, 5.6 dark); the dark modes are soft charcoals, not near black.
 */
export type Option = 'seaglass' | 'pebble' | 'linen';
export const OPTION_NAME: Record<Option, string> = { seaglass: 'Sea glass', pebble: 'Pebble', linen: 'Linen' };
export const OPTION_NOTE: Record<Option, string> = {
  seaglass: 'Cool pale grays with a hint of sea green, slate text and the turquoise. The most beachy of the three.',
  pebble: 'Warm stone grays with no brown in them, charcoal text and a softer seafoam green.',
  linen: 'Warm off-white linen, blue-charcoal text and a dusty blue, like faded denim.',
};
export const OPTIONS: Record<Option, Record<Mode, Tok>> = {
  seaglass: {
    light: { bg: '#EDF0EE', surface: '#FAFBFA', ink: '#2E3A3C', sub: '#5A6668', accent: '#2E7980', onAccent: '#FFFFFF', soft: '#D5EAE8', line: '#DAE1DF' },
    dark: { bg: '#2C3436', surface: '#364144', ink: '#EEF4F3', sub: '#BCC9C9', accent: '#8ACFD0', onAccent: '#1E2729', soft: '#33494B', line: '#475452' },
  },
  pebble: {
    light: { bg: '#EFEEEB', surface: '#FBFAF9', ink: '#333537', sub: '#606366', accent: '#3B7A74', onAccent: '#FFFFFF', soft: '#DCEAE6', line: '#E0DDD8' },
    dark: { bg: '#31302F', surface: '#3B3A39', ink: '#F0EEEA', sub: '#C5C1BB', accent: '#93CFC6', onAccent: '#232322', soft: '#33443F', line: '#4B4947' },
  },
  linen: {
    light: { bg: '#F3F0EA', surface: '#FFFDFA', ink: '#32363C', sub: '#60646B', accent: '#4A6F8C', onAccent: '#FFFFFF', soft: '#DEE7EE', line: '#E5DFD5' },
    dark: { bg: '#2F3237', surface: '#3A3E44', ink: '#F1EFEA', sub: '#C4C7CC', accent: '#A6C3DB', onAccent: '#202429', soft: '#36475A', line: '#4B4F56' },
  },
};
/** Bath time's water follows the palette's accent. */
export const TUB_WATER: Record<Option, Record<Mode, { inner: string; outer: string; hop: string; prints: string; printEdge: string }>> = {
  seaglass: {
    light: { inner: '#E4F2F1', outer: '#AFD4D4', hop: '#5F9DA2', prints: '#6C9FA3', printEdge: '#FFFFFF' },
    dark: { inner: '#3A5759', outer: '#283E40', hop: '#8ACFD0', prints: '#D3EAE9', printEdge: '#283E40' },
  },
  pebble: {
    light: { inner: '#E6F2EE', outer: '#B2D3CB', hop: '#5E9890', prints: '#6B9A92', printEdge: '#FFFFFF' },
    dark: { inner: '#3C5450', outer: '#2A3C39', hop: '#93CFC6', prints: '#D5EAE5', printEdge: '#2A3C39' },
  },
  linen: {
    light: { inner: '#E7EEF3', outer: '#B8CADA', hop: '#6E8DA8', prints: '#7894AC', printEdge: '#FFFFFF' },
    dark: { inner: '#3D4B5A', outer: '#2B3642', hop: '#A6C3DB', prints: '#D8E3EC', printEdge: '#2B3642' },
  },
};
let OPTION: Option = 'seaglass';
export const driftwood = (mode: Mode, option: Option = OPTION): Tok => OPTIONS[option][mode];
export const BARNWOOD = new Proxy({} as Record<Mode, Tok>, { get: (_, mode: string) => driftwood(mode as Mode) });
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const HONEYCOMB: Record<Mode, Tok> = {
  light: { bg: '#F4EEE4', surface: '#FFFDF9', ink: '#3A2A1C', sub: '#6B5644', accent: '#8A5A2E', onAccent: '#FFFFFF', soft: '#EADFCD', line: '#E3D6C2' },
  dark: { bg: '#1C1611', surface: '#2A2119', ink: '#F4EADB', sub: '#C7B39B', accent: '#E2B271', onAccent: '#1C1611', soft: '#3A2D20', line: '#463626' },
};

// ---------- the puppy ponds ----------
export type PondKind = 'rug' | 'mud' | 'tub';
export const POND_NAME: Record<PondKind, string> = { rug: 'Rag rug', mud: 'Mud puddle', tub: 'Bath time' };
export const POND_NOTE: Record<PondKind, string> = {
  rug: 'A braided rag rug in muted barn colors. The hop spots are little dog beds and the lanes are woven runners with fringe. A hop leaves muddy paw prints trotting across the rug, which fade after a moment ("who let the puppy in?").',
  mud: 'A backyard mud puddle ringed by mossy stones and grass, with planks laid across it for the lanes. The hop spots are clear rain puddles: the marble lands with a splash. A hop presses paw prints into the mud, which slowly fill back in.',
  tub: 'An old tin washtub on bath day, with soap suds, rivets round the rim and wooden bath boards for the lanes. The hop spots are clumps of bubbles. A hop leaves sudsy paw prints and a few bubbles that float off and pop.',
};

export interface PondColors { look: PondLook; prints: string; printEdge?: string; edge: string[]; extra: Record<string, string> }
export const PONDS: Record<PondKind, Record<Mode, PondColors>> = {
  rug: {
    light: {
      look: { inner: '#D9CDBB', outer: '#C9B9A2', mark: '#FFFFFF', hop: '#8C7058', stone: ['#B9A58C', '#9C886F'], pier: '#CDBBA1', plank: '#9C7F63' },
      prints: '#5A3E2A', edge: ['#A98467', '#C9B79D', '#8E9A86', '#B89878', '#7F8C99', '#D3C3AB'],
      extra: { bed: '#A8776A', bedIn: '#EDE2D2', fringe: '#BCA88C', stripe: '#8E9A86' },
    },
    dark: {
      look: { inner: '#5A4C3F', outer: '#433830', mark: '#E8DCCB', hop: '#C9B08F', stone: ['#6E5E4E', '#54473B'], pier: '#6A5A49', plank: '#4E4135' },
      prints: '#2A1E15', edge: ['#6E5443', '#5E5142', '#4E5A4C', '#6A5644', '#4A5562', '#655747'],
      extra: { bed: '#7A5048', bedIn: '#8A7B69', fringe: '#7F6E5A', stripe: '#4E5A4C' },
    },
  },
  mud: {
    light: {
      look: { inner: '#8E6E52', outer: '#6C4F38', mark: '#D8C3A8', hop: '#E8D9C2', stone: ['#BDB3A2', '#9A9080', '#8DB86B'], pier: '#C29A6C', plank: '#9A774F' },
      prints: '#4A3221', printEdge: '#B08F6E', edge: [],
      extra: { puddle: '#A9BDC4', puddleIn: '#CFDEE2', grass: '#7FA860', drop: '#6C4F38' },
    },
    dark: {
      look: { inner: '#4E3B2C', outer: '#33261C', mark: '#9C846A', hop: '#C9B08F', stone: ['#7A7468', '#5C574E', '#5E8A4E'], pier: '#7E6449', plank: '#5C4834' },
      prints: '#21170F', printEdge: '#6E5741', edge: [],
      extra: { puddle: '#41525A', puddleIn: '#6C8590', grass: '#4F7444', drop: '#33261C' },
    },
  },
  tub: {
    light: {
      look: { inner: '#E4F2F1', outer: '#AFD4D4', mark: '#FFFFFF', hop: '#5F9DA2', stone: ['#BFC5C8', '#9AA2A6', '#E6EAEC'], pier: '#C9A57C', plank: '#A6835B' },
      prints: '#6C9FA3', printEdge: '#FFFFFF', edge: [],
      extra: { metal: '#AEB6BA', metalDark: '#8C959A', rivet: '#DDE2E4', suds: '#FFFFFF' },
    },
    dark: {
      look: { inner: '#33504F', outer: '#203635', mark: '#CFE6E6', hop: '#8CCFD2', stone: ['#6E777C', '#52595D', '#8E979B'], pier: '#7E6449', plank: '#5C4834' },
      prints: '#D3EAE9', printEdge: '#203635', edge: [],
      extra: { metal: '#5E676C', metalDark: '#454C50', rivet: '#848D92', suds: '#DCE8EB' },
    },
  },
};

export const wob = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

/** A paw print 8 long pointing along +x: the big pad behind, four toes in front. */
export const Paw = ({ color, edge }: { color: string; edge?: string }) => (
  <g transform="scale(1.5)">
    {edge && <g transform="translate(0.5 0.7)" fill={edge}>
      <path d="M-3.4 0 C-3.4 -3.2 -1.2 -3.6 0.4 -2.4 C1.6 -1.4 1.6 1.4 0.4 2.4 C-1.2 3.6 -3.4 3.2 -3.4 0 Z" />
    </g>}
    <g fill={color}>
      <path d="M-3.4 0 C-3.4 -3.2 -1.2 -3.6 0.4 -2.4 C1.6 -1.4 1.6 1.4 0.4 2.4 C-1.2 3.6 -3.4 3.2 -3.4 0 Z" />
      <ellipse cx={2.6} cy={-3.2} rx={1.15} ry={0.95} />
      <ellipse cx={3.6} cy={-1.1} rx={1.15} ry={0.95} />
      <ellipse cx={3.6} cy={1.1} rx={1.15} ry={0.95} />
      <ellipse cx={2.6} cy={3.2} rx={1.15} ry={0.95} />
    </g>
  </g>
);

/** A pond's colors; Bath time's water takes the chosen palette's. */
export function pondOf(kind: PondKind, mode: Mode): PondColors {
  const P = PONDS[kind][mode];
  if (kind !== 'tub') return P;
  const w = TUB_WATER[OPTION][mode];
  return { ...P, look: { ...P.look, inner: w.inner, outer: w.outer, hop: w.hop }, prints: w.prints, printEdge: w.printEdge };
}

export function PondScene({ kind, mode }: { kind: PondKind; mode: Mode }) {
  const P = pondOf(kind, mode);
  const look = P.look;
  const holes = Array.from({ length: TRACK }, (_, i) => i).filter((i) => !(PADS as readonly number[]).includes(i));
  const angleOf = (start: number) => { const [ax, ay] = cornerOf(start).axis; return (Math.atan2(ay, ax) * 180) / Math.PI; };
  if (kind === 'rug') {
    const rings = Array.from({ length: 16 }, (_, i) => POND + 2 - i * 8.2).filter((r) => r > 3);
    return (
      <g>
        <circle cx={C} cy={C} r={POND + 6} fill={P.edge[0]} />
        {rings.map((r, i) => (
          <g key={r}>
            <circle cx={C} cy={C} r={r} fill="none" stroke={P.edge[i % P.edge.length]} strokeWidth={8.4} />
            {/* the braid: short slanted ticks round each ring */}
            <circle cx={C} cy={C} r={r} fill="none" stroke="#000" strokeOpacity={mode === 'dark' ? 0.18 : 0.07} strokeWidth={6.6}
              strokeDasharray={`2.2 ${r2(Math.max(2.4, (2 * Math.PI * r) / Math.round((2 * Math.PI * r) / 5) - 2.2))}`} />
          </g>
        ))}
        <circle cx={C} cy={C} r={6} fill={P.edge[1]} />
        {STARTS.map((s) => (
          <g key={s} transform={`translate(${C} ${C}) rotate(${angleOf(s)})`}>
            <rect x={48} y={-10} width={80} height={20} rx={2} fill={look.pier} />
            {[0, 1, 2].map((k) => <rect key={k} x={48} y={-6.5 + k * 5.5} width={80} height={2} fill={P.extra.stripe} opacity={0.8} />)}
            {Array.from({ length: 7 }, (_, k) => <path key={k} d={`M48 ${-8.5 + k * 2.8} l-4 0`} stroke={P.extra.fringe} strokeWidth={1.1} strokeLinecap="round" />)}
          </g>
        ))}
        {PADS.map((p) => {
          const [x, y] = holeAt(p);
          return (
            <g key={p}>
              <circle cx={x} cy={y + 1.5} r={14} fill="#000" opacity={0.12} />
              <circle cx={x} cy={y} r={14} fill={P.extra.bed} />
              <circle cx={x} cy={y} r={9.5} fill={P.extra.bedIn} />
            </g>
          );
        })}
      </g>
    );
  }
  if (kind === 'mud') {
    return (
      <g>
        <defs>
          <radialGradient id={`mud${mode}`} cx={C} cy={C} r={POND + 14} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={look.inner} /><stop offset="1" stopColor={look.outer} />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={POND} fill={`url(#mud${mode})`} />
        {/* wet shine and lumps in the mud */}
        <g fill={look.mark} opacity={mode === 'dark' ? 0.25 : 0.4}>
          <ellipse cx={C - 52} cy={C - 60} rx={18} ry={4} transform={`rotate(-30 ${C - 52} ${C - 60})`} />
          <ellipse cx={C + 58} cy={C + 40} rx={12} ry={3} transform={`rotate(-30 ${C + 58} ${C + 40})`} />
          <ellipse cx={C + 26} cy={C - 76} rx={8} ry={2.2} transform={`rotate(-30 ${C + 26} ${C - 76})`} />
        </g>
        <g fill={look.outer} opacity={0.6}>
          {[[C - 70, C + 20, 6], [C + 76, C - 30, 5], [C - 20, C + 82, 5], [C + 30, C + 10, 4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}
        </g>
        {STARTS.map((s) => {
          const boards = [52, 66, 80, 94, 108, 120];
          return (
            <g key={s} transform={`translate(${C} ${C}) rotate(${angleOf(s)})`}>
              {boards.map((x, k) => (
                <g key={x} transform={`rotate(${r2((wob(s + k, 4) - 0.5) * 8)} ${x + 6} 0)`}>
                  <rect x={x} y={-11} width={12.5} height={22} rx={1.5} fill={look.plank} />
                  <rect x={x} y={-11.6} width={12.5} height={21} rx={1.5} fill={look.pier} />
                  <path d={`M${x + 3} -7 l0 14 M${x + 9} -6 l0 10`} stroke={look.plank} strokeWidth={0.6} opacity={0.6} />
                </g>
              ))}
            </g>
          );
        })}
        {holes.map((i) => { const [x, y] = holeAt(i); return <Rock key={i} kind="leaves" look={look} x={x} y={y} i={i} />; })}
        {/* grass tufts between the stones */}
        {holes.filter((i) => i % 3 === 1).map((i) => {
          const [x, y] = holeAt(i + 0.5, POND + 8);
          return <path key={i} d={`M${x - 4} ${y + 2} q1 -6 2 -7 M${x} ${y + 2} q0 -7 1 -9 M${x + 4} ${y + 2} q-1 -6 -2 -7`} stroke={P.extra.grass} strokeWidth={1.6} strokeLinecap="round" fill="none" />;
        })}
        {PADS.map((p) => {
          const [x, y] = holeAt(p);
          return (
            <g key={p}>
              <ellipse cx={x} cy={y} rx={15} ry={13} fill={P.extra.puddle} />
              <ellipse cx={x - 4} cy={y - 5} rx={6} ry={2} fill={P.extra.puddleIn} transform={`rotate(-25 ${x - 4} ${y - 5})`} />
            </g>
          );
        })}
      </g>
    );
  }
  // tub
  return (
    <g>
      <defs>
        <radialGradient id={`tub${mode}`} cx={C} cy={C} r={POND + 14} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={look.inner} /><stop offset="1" stopColor={look.outer} />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={POND + 8} fill={P.extra.metalDark} />
      <circle cx={C} cy={C} r={POND + 5} fill={P.extra.metal} />
      <circle cx={C} cy={C} r={POND - 6} fill={`url(#tub${mode})`} />
      <circle cx={C} cy={C} r={POND - 6} fill="none" stroke={P.extra.metalDark} strokeWidth={2} />
      {/* suds floating on the water */}
      <g fill={P.extra.suds} opacity={0.85}>
        {[[C - 60, C - 40], [C + 50, C - 66], [C + 64, C + 36], [C - 40, C + 64], [C + 6, C + 18]].map(([x, y], k) => (
          <g key={k}>{[0, 1, 2, 3].map((j) => <circle key={j} cx={x + (wob(k, j) - 0.5) * 14} cy={y + (wob(k, j + 4) - 0.5) * 8} r={2.5 + wob(k, j + 8) * 3} />)}</g>
        ))}
      </g>
      {STARTS.map((s) => (
        <g key={s} transform={`translate(${C} ${C}) rotate(${angleOf(s)})`}>
          <rect x={50} y={-9.5} width={78} height={19} rx={3} fill={look.plank} />
          <rect x={50} y={-10.5} width={78} height={18} rx={3} fill={look.pier} />
          {[60, 74, 88, 102, 116].map((x) => <path key={x} d={`M${x} -10 l0 18`} stroke={look.plank} strokeWidth={0.8} opacity={0.6} />)}
        </g>
      ))}
      {holes.map((i) => { const [x, y] = holeAt(i); return <circle key={i} cx={x} cy={y} r={10} fill={P.extra.rivet} stroke={P.extra.metalDark} strokeWidth={1.2} />; })}
      {PADS.map((p) => {
        const [x, y] = holeAt(p);
        return <g key={p} fill={P.extra.suds}>{Array.from({ length: 7 }, (_, j) => { const a = (j / 7) * Math.PI * 2; return <circle key={j} cx={x + Math.cos(a) * 9} cy={y + Math.sin(a) * 9} r={5} />; })}<circle cx={x} cy={y} r={9} /></g>;
      })}
    </g>
  );
}

export const HOP_MS = 700;
/** The hop across: paw prints left in step as the marble passes, then fading. */
export function HopPrints({ from, to, kind, mode }: { from: [number, number]; to: [number, number]; kind: PondKind; mode: Mode }) {
  const P = pondOf(kind, mode);
  const [x1, y1] = from, [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  const n = 9;
  const steps = Array.from({ length: n }, (_, k) => (k + 1) / (n + 1));
  const life = kind === 'mud' ? 5200 : kind === 'rug' ? 3600 : 3000;
  return (
    <g pointerEvents="none">
      {steps.map((t, k) => {
        const side = k % 2 ? 1 : -1;
        const x = x1 + (x2 - x1) * t + nx * side * 4.5, y = y1 + (y2 - y1) * t + ny * side * 4.5;
        return (
          <g key={k} transform={`translate(${r2(x)} ${r2(y)}) rotate(${r2(ang + side * 8)})`}>
            <g className="print" style={{ animationDelay: `${Math.round(t * HOP_MS)}ms`, animationDuration: `${life}ms` }} opacity={0.9}>
              <Paw color={P.prints} edge={P.printEdge} />
            </g>
          </g>
        );
      })}
      {kind === 'mud' && (
        <g className="splash" style={{ animationDelay: `${HOP_MS - 60}ms` }}>
          <circle cx={x2} cy={y2} r={15} fill="none" stroke={PONDS.mud[mode].extra.puddleIn} strokeWidth={2} />
          {Array.from({ length: 7 }, (_, i) => { const a = (i * Math.PI * 2) / 7 + 0.4; return <circle key={i} cx={x2 + Math.cos(a) * 18} cy={y2 + Math.sin(a) * 18} r={2.2} fill={PONDS.mud[mode].extra.drop} />; })}
        </g>
      )}
      {kind === 'tub' && steps.filter((_, k) => k % 3 === 1).map((t, k) => (
        <circle key={k} className="bubble" cx={x1 + (x2 - x1) * t} cy={y1 + (y2 - y1) * t} r={3} fill="none" stroke={P.printEdge} strokeWidth={0.9}
          style={{ animationDelay: `${Math.round(t * HOP_MS) + 200}ms` }} />
      ))}
    </g>
  );
}

export function PondBoard({ kind, mode, size = 330 }: { kind: PondKind; mode: Mode; size?: number }) {
  const T = BARNWOOD[mode];
  const [hop, setHop] = useState(0);
  useEffect(() => { const t = setInterval(() => setHop((h) => h + 1), 4200); return () => clearInterval(t); }, []);
  const pads: [number, number][] = [[5, 25], [15, 35]];
  const [a, b] = pads[Math.floor(hop / 2) % 2];
  const [from, to] = hop % 2 ? [holeAt(b), holeAt(a)] : [holeAt(a), holeAt(b)];
  const hole = mode === 'dark' ? 'rgba(239,232,223,.16)' : 'rgba(51,42,34,.14)';
  return (
    <svg width={size} height={size} viewBox="0 0 360 360" role="img" aria-label={`Pond Hop board: ${POND_NAME[kind]}, ${mode}`}>
      <rect x={1} y={1} width={358} height={358} rx={36} fill={T.surface} stroke={T.line} strokeWidth={1.5} />
      <PondScene kind={kind} mode={mode} />
      {[[5, 25], [15, 35]].map(([p, q]) => {
        const [px, py] = holeAt(p), [qx, qy] = holeAt(q);
        return <path key={p} d={`M${px} ${py} L${qx} ${qy}`} stroke={pondOf(kind, mode).look.hop} strokeWidth={2} strokeDasharray="3 6" strokeLinecap="round" opacity={0.5} />;
      })}
      <HopPrints key={hop} from={from as [number, number]} to={to as [number, number]} kind={kind} mode={mode} />
      {Array.from({ length: TRACK }, (_, i) => { const [x, y] = holeAt(i); return <circle key={i} cx={x} cy={y} r={6.6} fill={hole} />; })}
      {STARTS.slice(0, 2).map((start, seat) => {
        const [x, y] = holeAt(start);
        const [color, light] = MARBLE_COLORS[seat];
        const [bx, by] = cornerOf(start).base;
        return (
          <g key={start}>
            <circle cx={x} cy={y} r={9.5} fill="none" stroke={color} strokeWidth={2.4} />
            {[0, 1, 2, 3].map((k) => { const [lx, ly] = laneAt(start, k); return <circle key={k} cx={lx} cy={ly} r={6.6} fill={light} opacity={0.85} />; })}
            <rect x={bx - 28} y={by - 28} width={56} height={56} rx={18} fill={light} opacity={0.35} />
            {CORNER_SPOTS.slice(1).map(([dx, dy], k) => <circle key={k} cx={bx + dx} cy={by + dy} r={7} fill={hole} />)}
            {CORNER_SPOTS.slice(1).map(([dx, dy], k) => <Marble key={`m${k}`} x={bx + dx} y={by + dy} r={7.5} seat={seat} />)}
          </g>
        );
      })}
      <g className="glide" style={{ transform: `translate(${to[0]}px, ${to[1]}px)`, transition: `transform ${HOP_MS}ms ease-in-out` }}>
        <Marble x={0} y={0} r={8} seat={0} />
      </g>
    </svg>
  );
}

// ---------- the sky: paw print trails ----------
export interface Trail { id: number; x: number; y: number; a: number; bend: number }
export const SKY_W = 300, SKY_H = 600, STEPS = 12, STRIDE = 17, STEP_MS = 280;

/** A puppy wandering across: a new trail of paw prints every few seconds, from a random spot, each print fading behind. */
export function PawTrails({ mode }: { mode: Mode }) {
  const [trails, setTrails] = useState<Trail[]>([]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const add = () => setTrails((t) => [...t.slice(-2), {
      id: id++, x: 30 + Math.random() * (SKY_W - 60), y: 60 + Math.random() * (SKY_H - 120),
      a: Math.random() * Math.PI * 2, bend: (Math.random() - 0.5) * 0.35,
    }]);
    add();
    const timer = setInterval(add, 2400);
    return () => clearInterval(timer);
  }, []);
  return (
    <svg className="trails" viewBox={`0 0 ${SKY_W} ${SKY_H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {trails.map((t) => {
        // Start half a trail back, so it walks through the chosen spot
        let a = t.a, x = t.x - Math.cos(a) * STRIDE * STEPS / 2, y = t.y - Math.sin(a) * STRIDE * STEPS / 2;
        return (
          <g key={t.id} opacity={mode === 'dark' ? 0.22 : 0.32}>
            {Array.from({ length: STEPS }, (_, k) => {
              a += t.bend / 2; x += Math.cos(a) * STRIDE; y += Math.sin(a) * STRIDE;
              const side = k % 2 ? 1 : -1;
              const px = x - Math.sin(a) * side * 6, py = y + Math.cos(a) * side * 6;
              return (
                <g key={k} transform={`translate(${r2(px)} ${r2(py)}) rotate(${r2((a * 180) / Math.PI)})`}>
                  <g className="skyPrint" style={{ animationDelay: `${k * STEP_MS}ms` }}><Paw color={BARNWOOD[mode].sub} /></g>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export const Sky = ({ mode }: { mode: Mode }) => <div className="sky" aria-hidden><PawTrails mode={mode} /></div>;

/** Who runs the games: the fawn pug, his princess, is the star; her boy, the King white terrier, deals Blackjack. */
const GAME_ROWS: { game: string; line: string; dog: DogProps }[] = [
  { game: 'Speed', line: 'A quick race against the pug', dog: { suit: 'hearts', eyes: 'open' } },
  { game: 'Blackjack', line: 'Get to 21 while the King terrier deals', dog: { suit: 'spades', hat: 'king' } },
  { game: 'Pond Hop', line: 'Hop your marbles home', dog: { suit: 'hearts', hat: 'queen' } },
];

export function HomeMock({ mode }: { mode: Mode }) {
  const T = BARNWOOD[mode];
  const style = { '--bg': T.bg, '--surface': T.surface, '--ink': T.ink, '--sub': T.sub, '--accent': T.accent, '--on-accent': T.onAccent, '--soft': T.soft, '--line': T.line, colorScheme: mode } as React.CSSProperties;
  return (
    <div className="phone" style={style}>
      <Sky mode={mode} />
      <div className="phoneIn">
        <div className="greet">
          {/* the fawn pug is the deck's star (the owner, Dec 2): it waves on Home and races you in Speed */}
          <svg width={58} height={62} viewBox="0 -8 64 68"><DogArt suit="hearts" wave /></svg>
          <div><b>Hi, friend</b><span>What shall we play?</span></div>
        </div>
        {GAME_ROWS.map(({ game, line, dog }) => (
          <div key={game} className="gameRow">
            <span className="icon"><svg width={30} height={32} viewBox="0 -8 64 68"><DogArt {...dog} /></svg></span>
            <span><b>{game}</b><small>{line}</small></span>
          </div>
        ))}
        <button className="btn" type="button">Play</button>
      </div>
    </div>
  );
}

export function Swatches({ t, label }: { t: Tok; label: string }) {
  return (
    <div className="swatches" aria-label={label}>
      {(['bg', 'surface', 'soft', 'line', 'sub', 'ink', 'accent'] as const).map((k) => (
        <span key={k} title={`${k} ${t[k]}`}><i style={{ background: t[k] }} /><small>{k === 'soft' ? 'soft' : k}<br />{t[k]}</small></span>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ label, value, options, names, onChange }: { label: string; value: T; options: readonly T[]; names: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => <button key={o} type="button" role="radio" aria-checked={o === value} className="chip" onClick={() => onChange(o)}>{names[o]}</button>)}
    </div>
  );
}

export const POSES: { label: string; p: Omit<DogProps, 'suit'> }[] = [
  { label: 'As drawn', p: {} }, { label: 'Happy', p: { eyes: 'happy' } }, { label: 'Sleepy', p: { eyes: 'sleepy' } },
  { label: 'Paw up', p: { wave: true, eyes: 'happy' } }, { label: 'Jack', p: { bowtie: 'suit' } }, { label: 'Queen', p: { hat: 'queen' } }, { label: 'Happy Queen', p: { hat: 'queen', eyes: 'happy' } },
  { label: 'King', p: { hat: 'king' } },
];


/** Which Driftwood choice the pages draw. */
export const setOption = (o: Option) => { OPTION = o; };
