// The Pond Hop board, with the geometry of design/garden-mockup/pond-hop.html (40 track holes, four lily pads with their
// hops, a corner and home lane per seat) on the pond the owner chose Nov 4 (Pond.tsx: water filling the circle, the
// track's stones as its rocky edge, the home lanes on piers).
import { useId, type KeyboardEvent } from 'react';
import { ArtPiece } from '../../art/Piece';
import { type WaterLifeKind } from './WaterLife';
import { BOARD, CENTER as C, CORNER_SPOTS, cornerOf, DIE_COLORS, holeAt, isPuppyPond, laneAt, MARBLE_COLORS, marbleAt, POND, POND_LOOK, type PondKind } from './board';
import { Fireflies, PondScene } from './Pond';
import { STARTS, TRACK } from './rules';
import styles from './PondHop.module.css';

/** A marble, as the owner drew it (src/art/piecesArt.ts), `r` units in radius. */
export function Marble({ x, y, r, seat, opacity }: { x: number; y: number; r: number; seat: number; opacity?: number }) {
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${r / 8})`}>
      <ArtPiece id={`marble${seat}` as 'marble0'} />
    </g>
  );
}

/** A spot to tap: a marble that can move, or a hole a marble can reach. */
export interface Target {
  key: string;
  x: number;
  y: number;
  label: string;
  /** A marble rather than a hole: drawn as a solid ring. */
  marble?: boolean;
  selected?: boolean;
  onSelect: () => void;
}

/** The last hop across the pond, for its mark: a skate mark on ice, ripples on water, a trail in honey. */
export interface HopTrail {
  /** A new id for every hop, so the mark draws again. */
  id: number;
  from: [number, number];
  to: [number, number];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

type Mode = 'light' | 'dark';

/** Where a hop's straight path is over the pond: the fractions of the way along it that enter and leave the water. */
function overPond([x1, y1]: [number, number], [x2, y2]: [number, number]): [number, number] {
  const dx = x2 - x1, dy = y2 - y1, fx = x1 - C, fy = y1 - C;
  const a = dx * dx + dy * dy || 1, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - POND * POND;
  const d = b * b - 4 * a * c;
  if (d <= 0) return [0.5, 0.5];
  return [Math.max(0, (-b - Math.sqrt(d)) / (2 * a)), Math.min(1, (-b + Math.sqrt(d)) / (2 * a))];
}

/** Lines along the hop's path, shifted `offset` to one side or the other (pass 1, -1 or 0). */
const sidePaths = (hop: HopTrail, offset: number) => {
  const [x1, y1] = hop.from;
  const [x2, y2] = hop.to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / len) * offset;
  const ny = ((x2 - x1) / len) * offset;
  return (s: number) => `M${r2(x1 + s * nx)} ${r2(y1 + s * ny)} L${r2(x2 + s * nx)} ${r2(y2 + s * ny)}`;
};

/** A hop's mark: ripple rings where it skips over water, a skate mark on ice, a honey trail that sinks back in. */
/** One paw print 12 long pointing along +x: the big pad behind, four toes in front; `rim` a shadow under the pad. */
function PawPrint({ color, rim }: { color: string; rim?: string }) {
  const pad = 'M-3.4 0 C-3.4 -3.2 -1.2 -3.6 0.4 -2.4 C1.6 -1.4 1.6 1.4 0.4 2.4 C-1.2 3.6 -3.4 3.2 -3.4 0 Z';
  return (
    <g transform="scale(1.5)">
      {rim && <path d={pad} fill={rim} transform="translate(0.5 0.7)" />}
      <g fill={color}>
        <path d={pad} />
        {[[2.6, -3.2], [3.6, -1.1], [3.6, 1.1], [2.6, 3.2]].map(([x, y]) => <ellipse key={y} cx={x} cy={y} rx={1.15} ry={0.95} />)}
      </g>
    </g>
  );
}

/**
 * Driftwood's puppy ponds: paw prints trotting across with the marble, left and right in turn, each stepping in as the
 * marble passes and fading after (slowly in the mud, as it fills back in); a mud splat where it lands in the rain
 * puddle, or a few bubbles floating off in the washtub.
 */
function PawTrail({ hop, kind, mode }: { hop: HopTrail; kind: PondKind; mode: Mode }) {
  const look = POND_LOOK[kind][mode];
  const [x1, y1] = hop.from;
  const [x2, y2] = hop.to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
  const steps = Array.from({ length: 9 }, (_, k) => (k + 1) / 10);
  const at = (t: number): [number, number] => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  const [paw, rim] = look.paw ?? [look.hop, undefined];
  return (
    <g pointerEvents="none" data-kind={kind}>
      <g className={styles.paws} data-pond={kind}>
        {steps.map((t, k) => {
          const side = k % 2 ? 1 : -1;
          const [x, y] = at(t);
          return (
            <g key={k} transform={`translate(${r2(x + nx * side * 6)} ${r2(y + ny * side * 6)}) rotate(${r2(angle + side * 8)})`}>
              <g style={{ animationDelay: `${Math.round(t * 360)}ms` }}><PawPrint color={paw} rim={rim} /></g>
            </g>
          );
        })}
      </g>
      {kind === 'mud' && look.puddle && (
        <g className={styles.splash} fill={look.outer} stroke={look.puddle[1]}>
          <circle cx={x2} cy={y2} r={16} fill="none" strokeWidth={2} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i * Math.PI) / 3 + 0.3;
            return <circle key={i} cx={x2} cy={y2} r={2.2} stroke="none"
              style={{ '--dx': `${r2(Math.cos(a) * 16)}px`, '--dy': `${r2(Math.sin(a) * 16)}px` } as React.CSSProperties} />;
          })}
        </g>
      )}
      {kind === 'tub' && (
        <g className={styles.bubbles} fill="none" stroke={rim} strokeWidth={0.9}>
          {[0.2, 0.5, 0.8].map((t) => {
            const [x, y] = at(t);
            return <circle key={t} cx={r2(x)} cy={r2(y)} r={3} style={{ animationDelay: `${Math.round(t * 360) + 200}ms` }} />;
          })}
        </g>
      )}
    </g>
  );
}

function HopMark({ hop, kind, mode, id }: { hop: HopTrail; kind: PondKind; mode: Mode; id: string }) {
  if (isPuppyPond(kind)) return <PawTrail hop={hop} kind={kind} mode={mode} />;
  if (kind === 'water' || kind === 'leaves' || kind === 'koi') {
    const [enter, leave] = overPond(hop.from, hop.to);
    const ring = POND_LOOK[kind][mode].ripple ?? (mode === 'dark' ? '#CFE8DA' : '#FFFFFF');
    const at = (t: number): [number, number] => [r2(hop.from[0] + (hop.to[0] - hop.from[0]) * t), r2(hop.from[1] + (hop.to[1] - hop.from[1]) * t)];
    const wake = sidePaths(hop, 4);
    const [lx, ly] = hop.to;
    return (
      <g pointerEvents="none">
        {/* the wake: two lines spreading behind the marble as it skims across, then fading */}
        <g className={styles.trail} data-kind="wake" clipPath={`url(#hop${id})`} fill="none" stroke={ring} strokeWidth={2}
          strokeLinecap="round" opacity={0.55}>
          <clipPath id={`hop${id}`}>
            <circle cx={C} cy={C} r={POND - 1} />
          </clipPath>
          {[1, -1].map((s) => <path key={s} pathLength={1} d={wake(s)} />)}
        </g>
        {/* rings spreading where it skips over the water, each as the marble passes */}
        <g className={styles.ripples} fill="none" stroke={ring} strokeWidth={2}>
          {[0.15, 0.35, 0.55, 0.75, 0.9].map((k) => {
            const t = enter + (leave - enter) * k;
            const [x, y] = at(t);
            return <circle key={k} cx={x} cy={y} r={20} style={{ animationDelay: `${Math.round(t * 360)}ms` }} />;
          })}
        </g>
        {/* a splash where it lands */}
        <g className={styles.splash} fill={ring} stroke={ring}>
          <circle cx={lx} cy={ly} r={16} fill="none" strokeWidth={2} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i * Math.PI) / 3 + 0.3;
            return <circle key={i} cx={lx} cy={ly} r={2} stroke="none"
              style={{ '--dx': `${r2(Math.cos(a) * 14)}px`, '--dy': `${r2(Math.sin(a) * 14)}px` } as React.CSSProperties} />;
          })}
        </g>
      </g>
    );
  }
  const clip = (
    <clipPath id={`hop${id}`}>
      <circle cx={C} cy={C} r={POND - 1} />
    </clipPath>
  );
  if (kind === 'honey') {
    const line = sidePaths(hop, 0.7);
    return (
      <g className={styles.trail} data-kind="honey" clipPath={`url(#hop${id})`} fill="none" strokeLinecap="round">
        {clip}
        <path pathLength={1} d={line(0)} stroke={mode === 'dark' ? '#6E3D08' : '#A9620F'} strokeWidth={4.5} opacity={0.75} />
        <path pathLength={1} d={line(-1)} stroke={mode === 'dark' ? '#FFF3D6' : '#FFFFFF'} strokeWidth={1.2} opacity={0.7} />
      </g>
    );
  }
  const line = sidePaths(hop, 2);
  return (
    <g className={styles.trail} clipPath={`url(#hop${id})`} fill="none" stroke={mode === 'dark' ? '#DCEBFA' : '#FFFFFF'} strokeWidth={1.2} strokeLinecap="round">
      {clip}
      {[1, -1].map((s) => <path key={s} pathLength={1} d={line(s)} />)}
    </g>
  );
}

const press = (onSelect: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onSelect();
  }
};

export function Board({
  marbles, size, targets, label, pond = 'water', mode = 'light', hop, swim = false, life = null, seat: mine = 0,
}: {
  marbles: number[][]; size: number; targets: Target[]; label: string;
  /** The palette's pond: water, Winter's ice, Forest's leaves, Honeycomb's honey or Koi Garden's koi. */
  pond?: PondKind;
  mode?: Mode;
  /** The last hop, marked on the pond. */
  hop?: HopTrail | null;
  /** Let Koi Garden's koi swim, and Lagoon's mantas and Coral Reef's tentacles come and go (off with Reduce motion). */
  swim?: boolean;
  /** What lives under the water: Lagoon's mantas or Coral Reef's tentacles. */
  life?: WaterLifeKind | null;
  /** This phone's seat: the board turns so its corner is at the bottom left, where seat 0's is. */
  seat?: number;
}) {
  const id = useId().replace(/:/g, '');
  const turn = boardTurn(mine);
  const seats = marbles.length;
  // Corners nobody sits in are drawn faintly
  const empty: number[] = STARTS.slice(seats);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${BOARD} ${BOARD}`} className={styles.board}>
      <title>{label}</title>
      <rect x={1} y={1} width={BOARD - 2} height={BOARD - 2} rx={36} className={styles.panel} strokeWidth={1.5} />
      <g transform={turn ? `rotate(${turn} ${C} ${C})` : undefined}>
      <PondScene kind={pond} mode={mode} id={id} swim={swim} life={life}>
        {hop && <HopMark key={hop.id} hop={hop} kind={pond} mode={mode} id={id} />}
      </PondScene>
      {/* track holes, on the stones and lily pads */}
      {Array.from({ length: TRACK }, (_, i) => {
        const [x, y] = holeAt(i);
        return <circle key={i} cx={x} cy={y} r={6.6} className={styles.hole} />;
      })}
      {/* each seat's start ring, lane and corner */}
      {STARTS.slice(0, seats).map((start, seat) => {
        const [x, y] = holeAt(start);
        const [color, light] = MARBLE_COLORS[seat];
        const [bx, by] = cornerOf(start).base;
        return (
          <g key={start}>
            <circle cx={x} cy={y} r={9.5} fill="none" stroke={color} strokeWidth={2.4} />
            {[0, 1, 2, 3].map((k) => {
              const [lx, ly] = laneAt(start, k);
              return <circle key={k} cx={lx} cy={ly} r={6.6} fill={light} opacity={0.85} />;
            })}
            <rect x={bx - 28} y={by - 28} width={56} height={56} rx={18} fill={light} opacity={0.35} />
            {CORNER_SPOTS.map(([dx, dy], k) => (
              <circle key={k} cx={bx + dx} cy={by + dy} r={7} className={styles.hole} />
            ))}
          </g>
        );
      })}
      {empty.map((start) => {
        const [x, y] = holeAt(start);
        const [bx, by] = cornerOf(start).base;
        return (
          <g key={start} className={styles.emptySeat}>
            <circle cx={x} cy={y} r={9.5} fill="none" strokeWidth={2} />
            {[0, 1, 2, 3].map((k) => {
              const [lx, ly] = laneAt(start, k);
              return <circle key={k} cx={lx} cy={ly} r={7} />;
            })}
            <rect x={bx - 28} y={by - 28} width={56} height={56} rx={18} />
          </g>
        );
      })}
      {/* the marbles, which slide to their new spots */}
      {marbles.map((own, seat) =>
        own.map((progress, i) => {
          const [x, y] = marbleAt(seat, i, progress);
          return (
            <g key={`${seat}-${i}`} className={styles.marble} style={{ transform: `translate(${x}px, ${y}px)` }}>
              {/* turned back, so the marble's shine stays at its top left */}
              <g transform={turn ? `rotate(${-turn})` : undefined}><Marble x={0} y={0} r={8} seat={seat} /></g>
            </g>
          );
        }),
      )}
      {pond === 'leaves' && mode === 'dark' && <Fireflies />}
      {/* where you can move: glowing marbles and holes, each a button */}
      {targets.map((t) => (
        <g
          key={t.key}
          role="button"
          tabIndex={0}
          aria-label={t.label}
          aria-pressed={t.marble ? t.selected === true : undefined}
          className={styles.target}
          data-marble={t.marble || undefined}
          data-selected={t.selected || undefined}
          onClick={t.onSelect}
          onKeyDown={press(t.onSelect)}
        >
          <circle cx={t.x} cy={t.y} r={16} className={styles.hit} />
          <circle
            cx={t.x}
            cy={t.y}
            r={12}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.6}
            strokeDasharray={t.marble ? undefined : '4 3'}
            className={styles.ring}
          />
        </g>
      ))}
      </g>
      <text x={42} y={318 - 34} textAnchor="middle" className={styles.you}>You</text>
    </svg>
  );
}

/** How far the board turns (degrees, clockwise) to put a seat's corner at the bottom left. */
export const boardTurn = (seat: number) => (((30 - STARTS[seat]) * 9) % 360 + 360) % 360;

/** A die face (games.js `die`), in the color of the seat whose turn it is, with white pips. */
export function Die({ value, size, seat = 0 }: { value: number; size: number; seat?: number }) {
  const spots: Record<number, [number, number][]> = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
    5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  };
  const [face, edge] = DIE_COLORS[seat];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x={3} y={3} width={58} height={58} rx={14} fill={face} stroke={edge} strokeWidth={2.5} />
      {spots[value].map(([c, r], i) => (
        <circle key={i} cx={16 + c * 16} cy={16 + r * 16} r={5.4} fill="#FFFFFF" />
      ))}
    </svg>
  );
}
