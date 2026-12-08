// Mockup (Dec 8): three looks for the Go board, for the owner to choose before phase 42 (PLAN.md "Game 8: Go"). Built
// into boards.html by `node design/go-boards/build.mjs`. The positions, the danger rings and the end-of-game count come
// from the game's own rules (src/games/go/rules.ts); the stones are the checkers tokens the owner chose (cream for you,
// ink for the other side).
import { createRoot } from 'react-dom/client';
import { useId } from 'react';
import { guessDead, newGame, score, stonesInAtari, type Board, type GoState } from '../../src/games/go/rules';
import { POND_LOOK, pondFor } from '../../src/games/pondhop/board';
import { resolveTokens, type Mode, type Palette } from '../../src/theme/tokens';

const N = 9;
const S = 36;
const M = 24;
const SIZE = S * (N - 1) + M * 2;
const STARS = [20, 24, 56, 60, 40];
const at = (r: number, c: number) => r * N + c;
const px = (p: number) => ({ x: M + (p % N) * S, y: M + Math.floor(p / N) * S });

const STONE = {
  0: { face: '#FFFBF2', edge: '#B9AE98' },
  1: { face: '#24323B', edge: '#0B1A20' },
} as const;
const DANGER = '#E8833A';

type Look = 'wood' | 'palette' | 'pond';

function boardOf(rows: string): Board {
  return [...rows.replace(/\s+/g, '')].map((c) => (c === '.' ? null : c === 'x' ? 0 : 1));
}

/** Mid-game: the ink stone at (6,3) is in atari, the ink side just played (4,6), and you're about to take at (6,4). */
const PLAYING: GoState = {
  ...newGame(),
  board: boardOf(`
    .........
    ..o...x..
    ...ox.x..
    ..oxx.o..
    ..ox..o..
    ...x.x...
    ..xo.....
    ...x..o..
    .........`),
  turn: 0,
};
const LAST = at(4, 6);
const PREVIEW = at(6, 4);

/** A finished game: ink's lone stone at (2,1) and cream's at (6,7) are dead. */
const ENDED: GoState = {
  ...newGame(),
  board: boardOf(`
    .x.xo.o..
    xx.xo.ooo
    .o.xooo.o
    xxxxo..oo
    ..x.oo...
    xx.xoooo.
    .xxxo..x.
    x.x.ooo.o
    .x.xo.o..`),
};

function colorsFor(look: Look, palette: Palette, mode: Mode) {
  const t = resolveTokens(palette, mode, false);
  if (look === 'wood') {
    return mode === 'light'
      ? { board: '#E6C78F', grain: '#C9A56A', line: '#4A3420', rim: '#B98F57', bg: t.bg }
      : { board: '#B8915A', grain: '#9C7846', line: '#2A1C0F', rim: '#8A6638', bg: t.bg };
  }
  if (look === 'palette') {
    return { board: mix(t.surface, t.accent, mode === 'light' ? 0.16 : 0.22), grain: null, line: t.ink, rim: mix(t.surface, t.accent, 0.4), bg: t.bg };
  }
  const p = POND_LOOK[pondFor(palette, mode)][mode];
  return { board: p.outer, inner: p.inner, grain: null, line: p.mark, rim: p.stone[0], rimShade: p.stone[1], bg: t.bg };
}

function GoBoard({ look, palette, mode, state, width, playing }: {
  look: Look; palette: Palette; mode: Mode; state: GoState; width: number; playing: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const c = colorsFor(look, palette, mode) as ReturnType<typeof colorsFor> & { inner?: string; rimShade?: string };
  const danger = playing ? new Set(stonesInAtari(state.board, N)) : new Set<number>();
  const dead = playing ? new Set<number>() : new Set(guessDead(state));
  const owner = playing ? null : score(state, [...dead]).owner;
  const lineOpacity = look === 'pond' ? 0.8 : look === 'palette' ? 0.55 : 1;
  const r = S * 0.46;
  return (
    <svg width={width} height={width} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`${look} board`}>
      <defs>
        <radialGradient id={`${uid}w`} cx="50%" cy="45%" r="70%">
          <stop offset="0" stopColor={c.inner ?? c.board} />
          <stop offset="1" stopColor={c.board} />
        </radialGradient>
      </defs>
      {/* The board */}
      {look === 'pond' ? (
        <>
          <rect x={2} y={2} width={SIZE - 4} height={SIZE - 4} rx={26} fill={c.rimShade} />
          <rect x={2} y={1} width={SIZE - 4} height={SIZE - 5} rx={26} fill={c.rim} />
          <rect x={9} y={9} width={SIZE - 18} height={SIZE - 18} rx={20} fill={`url(#${uid}w)`} />
          {/* a couple of soft ripples in open water */}
          <ellipse cx={M + 7.5 * S} cy={M + 0.6 * S} rx={10} ry={4} fill="none" stroke={c.line} strokeOpacity={0.35} strokeWidth={1.2} />
          <ellipse cx={M + 0.5 * S} cy={M + 7.4 * S} rx={12} ry={5} fill="none" stroke={c.line} strokeOpacity={0.3} strokeWidth={1.2} />
        </>
      ) : (
        <>
          <rect x={0} y={2} width={SIZE} height={SIZE - 2} rx={14} fill={c.rim} />
          <rect x={0} y={0} width={SIZE} height={SIZE - 3} rx={14} fill={c.board} />
          {c.grain && [0.12, 0.3, 0.55, 0.72, 0.9].map((f, i) => (
            <path key={i} d={`M8 ${SIZE * f} C ${SIZE * 0.3} ${SIZE * f - 6}, ${SIZE * 0.6} ${SIZE * f + 7}, ${SIZE - 8} ${SIZE * f - 2}`}
              fill="none" stroke={c.grain} strokeOpacity={0.35} strokeWidth={1.4} />
          ))}
        </>
      )}
      {/* The lines and star points */}
      <g stroke={c.line} strokeOpacity={lineOpacity} strokeWidth={look === 'pond' ? 1.4 : 1.2} strokeLinecap="round">
        {Array.from({ length: N }, (_, i) => (
          <g key={i}>
            <line x1={M} y1={M + i * S} x2={M + (N - 1) * S} y2={M + i * S} />
            <line x1={M + i * S} y1={M} x2={M + i * S} y2={M + (N - 1) * S} />
          </g>
        ))}
      </g>
      {STARS.map((p) => <circle key={p} {...cxy(p)} r={3.2} fill={c.line} fillOpacity={lineOpacity} />)}
      {/* Counted points at the end */}
      {owner?.map((o, p) => o !== null && state.board[p] === null || (o !== null && dead.has(p))
        ? <rect key={`t${p}`} x={px(p).x - 6} y={px(p).y - 6} width={12} height={12} rx={3}
            fill={STONE[o!].face} stroke={STONE[o!].edge} strokeWidth={1} />
        : null)}
      {/* The stones */}
      {state.board.map((s, p) => s === null ? null : (
        <g key={p} opacity={dead.has(p) ? 0.35 : 1}>
          <Stone seat={s} {...px(p)} r={r} />
          {playing && p === LAST && <circle {...cxy(p)} r={5.5} fill="none" stroke={STONE[s === 0 ? 1 : 0].face} strokeWidth={2.2} />}
        </g>
      ))}
      {/* The danger hint, on top of the stones around it: a soft glow and a ring */}
      {[...danger].map((p) => (
        <g key={`d${p}`} fill="none" stroke={DANGER}>
          <circle {...cxy(p)} r={r + 2.5} strokeOpacity={0.35} strokeWidth={6} />
          <circle {...cxy(p)} r={r + 2.5} strokeWidth={2.4} />
        </g>
      ))}
      {/* Your next move, tapped once: see-through until you tap again */}
      {playing && (
        <g opacity={0.55}>
          <Stone seat={0} {...px(PREVIEW)} r={r} />
        </g>
      )}
    </svg>
  );
}

const cxy = (p: number) => ({ cx: px(p).x, cy: px(p).y });

function Stone({ seat, x, y, r }: { seat: 0 | 1; x: number; y: number; r: number }) {
  const { face, edge } = STONE[seat];
  return (
    <g>
      <circle cx={x} cy={y + 1.6} r={r} fill={edge} />
      <circle cx={x} cy={y} r={r} fill={face} stroke={edge} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={r * 0.72} fill="none" stroke={edge} strokeOpacity={0.55} strokeWidth={1.1} />
    </g>
  );
}

function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

const SHOWN: [Palette, Mode, string][] = [
  ['lagoon', 'light', 'Lagoon'],
  ['coral', 'dark', 'Coral Reef, dark'],
  ['winter', 'light', 'Winter'],
  ['driftwood', 'light', 'Driftwood'],
];

const LOOKS: { look: Look; name: string; about: string }[] = [
  { look: 'wood', name: 'A. Wooden board', about: 'The classic Go look: warm wood with a little grain, the same in every palette (a shade deeper in dark mode).' },
  { look: 'palette', name: 'B. Palette board', about: "Tinted with the palette's own colors, like the rest of the app, so it changes when you change palettes." },
  { look: 'pond', name: 'C. Pond board', about: "The board is a pond seen from above, Pond Hop's water for each palette inside a stone rim, and the stones sit on it like pebbles." },
];

function App() {
  return (
    <div className="app">
      <main>
        <h1>Go boards</h1>
        <p className="intro">
          Three looks for the board. Each shows a game in progress: the <b>ring</b> marks the stone just played, the
          dashed <b>orange ring</b> is the danger hint (that ink stone has one liberty left), and the <b>see-through
          stone</b> is your move after one tap (tap again to place it).
        </p>
        {LOOKS.map(({ look, name, about }) => (
          <section key={look}>
            <h2>{name}</h2>
            <p className="note">{about}</p>
            <div className="grid">
              {SHOWN.map(([palette, mode, label]) => (
                <figure key={palette + mode} style={{ background: resolveTokens(palette, mode, false).bg }}>
                  <GoBoard look={look} palette={palette} mode={mode} state={PLAYING} width={260} playing />
                  <figcaption style={{ color: resolveTokens(palette, mode, false).sub }}>{label}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
        <h2>The end of a game</h2>
        <p className="note">
          After both pass: stones the app thinks are dead turn faint (tap a group to change it), and every point counts
          with a small square in its side's color. Shown in Lagoon.
        </p>
        <div className="grid">
          {LOOKS.map(({ look, name }) => (
            <figure key={look} style={{ background: resolveTokens('lagoon', 'light', false).bg }}>
              <GoBoard look={look} palette="lagoon" mode="light" state={ENDED} width={260} playing={false} />
              <figcaption>{name.slice(3)}</figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
