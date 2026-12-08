// The Go board as a pond seen from above (look C of design/go-boards/boards.html, chosen by the owner Dec 8): Pond Hop's
// water for the palette inside a rim of its edge stones, the lines and star points in the pond's mark color, and the
// stones sitting on it like pebbles. Taps are turned into the nearest point by the screen (`pointAt`).
import { useId } from 'react';
import { POND_LOOK, pondFor } from '../pondhop/board';
import type { Board as Stones, Seat } from './rules';
import styles from './Go.module.css';

/** Spacing between lines and the margin round them, in viewBox units. */
export const GAP = 36;
export const MARGIN = 24;
export const viewSize = (n: number) => GAP * (n - 1) + MARGIN * 2;

export const STONE: Record<Seat, { face: string; edge: string }> = {
  0: { face: '#FFFBF2', edge: '#B9AE98' },
  1: { face: '#24323B', edge: '#0B1A20' },
};
const DANGER = '#E8833A';

/** The star points: the four 3-3 points and the middle (9 × 9); 4-4 points and the middle on bigger boards. */
export function starPoints(n: number): number[] {
  const at = (r: number, c: number) => r * n + c;
  const e = n >= 13 ? 3 : 2;
  const m = (n - 1) / 2;
  return [at(e, e), at(e, n - 1 - e), at(n - 1 - e, e), at(n - 1 - e, n - 1 - e), at(m, m)];
}

const COLUMNS = 'ABCDEFGHJKLMNOPQRST';
/** A point's name as Go players write it: a column letter (no I) and a row number counted from the bottom. */
export const pointName = (n: number, p: number) => `${COLUMNS[p % n]}${n - Math.floor(p / n)}`;

const xy = (n: number, p: number) => ({ x: MARGIN + (p % n) * GAP, y: MARGIN + Math.floor(p / n) * GAP });

/** The point under a spot on the drawn board (fractions of its width and height), or null outside the lines. */
export function pointAt(n: number, fx: number, fy: number): number | null {
  const size = viewSize(n);
  const col = Math.round((fx * size - MARGIN) / GAP);
  const row = Math.round((fy * size - MARGIN) / GAP);
  if (col < 0 || row < 0 || col >= n || row >= n) return null;
  return row * n + col;
}

export interface BoardProps {
  n: number;
  board: Stones;
  palette: string;
  mode: 'light' | 'dark';
  width: number;
  /** The stone just played (ringed). */
  last: number | null;
  /** Stones taken by the last move, fading away; `moveKey` restarts the fade for each move. */
  taken: { point: number; seat: Seat }[];
  moveKey: number;
  /** Stones in atari (the danger hint). */
  danger: number[];
  /** The see-through stone after one tap, and whether it's shaking (an illegal point). */
  preview: { point: number; seat: Seat; shaking: boolean } | null;
  /** While marking and at the end: stones counted as taken, and who each point counts for. */
  dead: number[];
  owner: (Seat | null)[] | null;
}

export function GoBoard({ n, board, palette, mode, width, last, taken, moveKey, danger, preview, dead, owner }: BoardProps) {
  const uid = useId().replace(/:/g, '');
  const look = POND_LOOK[pondFor(palette, mode)][mode];
  const size = viewSize(n);
  const end = MARGIN + (n - 1) * GAP;
  const r = GAP * 0.46;
  const deadSet = new Set(dead);
  const lineOpacity = 0.8;
  return (
    <svg className={styles.board} width={width} height={width} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}w`} cx="50%" cy="45%" r="70%">
          <stop offset="0" stopColor={look.inner} />
          <stop offset="1" stopColor={look.outer} />
        </radialGradient>
      </defs>
      {/* The rim, the water and two soft ripples in open water */}
      <rect x={2} y={2} width={size - 4} height={size - 4} rx={26} fill={look.stone[1]} />
      <rect x={2} y={1} width={size - 4} height={size - 5} rx={26} fill={look.stone[0]} />
      <rect x={9} y={9} width={size - 18} height={size - 18} rx={20} fill={`url(#${uid}w)`} />
      <ellipse cx={MARGIN + (n - 1.5) * GAP} cy={MARGIN + 0.6 * GAP} rx={10} ry={4} fill="none" stroke={look.mark} strokeOpacity={0.35} strokeWidth={1.2} />
      <ellipse cx={MARGIN + 0.5 * GAP} cy={MARGIN + (n - 1.6) * GAP} rx={12} ry={5} fill="none" stroke={look.mark} strokeOpacity={0.3} strokeWidth={1.2} />
      {/* The lines and star points */}
      <g stroke={look.mark} strokeOpacity={lineOpacity} strokeWidth={1.4} strokeLinecap="round">
        {Array.from({ length: n }, (_, i) => (
          <g key={i}>
            <line x1={MARGIN} y1={MARGIN + i * GAP} x2={end} y2={MARGIN + i * GAP} />
            <line x1={MARGIN + i * GAP} y1={MARGIN} x2={MARGIN + i * GAP} y2={end} />
          </g>
        ))}
      </g>
      {starPoints(n).map((p) => <circle key={p} cx={xy(n, p).x} cy={xy(n, p).y} r={3.2} fill={look.mark} fillOpacity={lineOpacity} />)}
      {/* Who each point counts for, at the end: a small square in that side's color */}
      {owner?.map((o, p) =>
        o !== null && (board[p] === null || deadSet.has(p)) ? (
          <rect key={`t${p}`} className={styles.owned} x={xy(n, p).x - 6} y={xy(n, p).y - 6} width={12} height={12} rx={3}
            fill={STONE[o].face} stroke={STONE[o].edge} strokeWidth={1} />
        ) : null,
      )}
      {/* The stones */}
      {board.map((s, p) =>
        s === null ? null : (
          <g key={`${p}-${s}`} className={styles.stone} data-dead={deadSet.has(p) || undefined} data-fresh={p === last || undefined}>
            <Stone seat={s} {...xy(n, p)} r={r} dark={mode === 'dark'} />
          </g>
        ),
      )}
      {last !== null && board[last] !== null && (
        <circle cx={xy(n, last).x} cy={xy(n, last).y} r={5.5} fill="none" stroke={STONE[board[last] === 0 ? 1 : 0].face} strokeWidth={2.2} />
      )}
      {/* Stones just taken, fading away */}
      {taken.map((t) => (
        <g key={`x${moveKey}-${t.point}`} className={styles.taken}>
          <Stone seat={t.seat} {...xy(n, t.point)} r={r} dark={mode === 'dark'} />
        </g>
      ))}
      {/* The danger hint, on top of the stones round it: a soft glow and a ring */}
      {danger.map((p) => (
        <g key={`d${p}`} fill="none" stroke={DANGER}>
          <circle cx={xy(n, p).x} cy={xy(n, p).y} r={r + 2.5} strokeOpacity={0.35} strokeWidth={6} />
          <circle cx={xy(n, p).x} cy={xy(n, p).y} r={r + 2.5} strokeWidth={2.4} />
        </g>
      ))}
      {/* The next move after one tap, see-through until it's tapped again */}
      {preview && (
        <g key={`p${preview.point}`} className={styles.preview} data-shaking={preview.shaking || undefined}>
          <Stone seat={preview.seat} {...xy(n, preview.point)} r={r} dark={mode === 'dark'} />
        </g>
      )}
    </svg>
  );
}

/** A stone: its shadow, its face with a darker edge, and a faint inner ring. In dark mode the ink stone gets a pale rim. */
export function Stone({ seat, x, y, r, dark = false }: { seat: Seat; x: number; y: number; r: number; dark?: boolean }) {
  const { face, edge } = STONE[seat];
  const rim = dark && seat === 1 ? '#6F8590' : edge;
  return (
    <g>
      <circle cx={x} cy={y + 1.6} r={r} fill={edge} />
      <circle cx={x} cy={y} r={r} fill={face} stroke={rim} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={dark && seat === 1 ? rim : edge} strokeOpacity={0.55} strokeWidth={1.1} />
    </g>
  );
}
