// Coral Stack (PLAN.md "Game 9: Coral Stack"): Continuous (mode 'solo'), and Levels, where each level starts on uneven
// sand and is won by washing every block away, sand and coral. The rules run in rules.ts; this screen keeps time (useTankLoop) and shows what happened with
// sounds, words and animation. Built from the shared falling-block parts in games/falling/.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import buttons from '../../screens/Buttons.module.css';
import { BackButton } from '../../screens/BackButton';
import { Segmented } from '../../settings/controls';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { Controls, type Control } from '../falling/Controls';
import { GreeterFace } from '../falling/Faces';
import { fallDistances, riseDistances } from '../falling/fallDistances';
import shared from '../falling/Falling.module.css';
import { Overlay } from '../falling/Overlay';
import { usePauseWhenHidden, usePlayKeys } from '../falling/usePlayKeys';
import { useTankGestures } from '../falling/useTankGestures';
import { useTankLoop } from '../falling/useTankLoop';
import { Block, CORAL_NAMES } from './Block';
import {
  blocksLeft,
  COLS,
  drop,
  fall,
  landing,
  level,
  levelsFallMs,
  move,
  resting,
  newTank,
  pieceCells,
  preview,
  resolve,
  ROWS_PER_LEVEL,
  sandLeft,
  sandRows,
  continuousFallMs,
  lockMsFor,
  turn,
  UNLOCKS,
  type Preview,
  type Shape,
  type Tank,
} from './rules';
import { load, save, type Mode, type SavedCoralStack } from './storage';
import { CoralTank, TANK_ROWS, type CoralAnimation } from './Tank';
import styles from './CoralStack.module.css';

/** A moment to see the tank before the end or level card. */
const END_MS = 700;
const SIDE_W = 86;
const SIDE_GAP = 10;
/** The sand sinks once the wave has washed past. */
const SINK_DELAY = 260;
/**
 * Lock delay (Dec 8, players found later levels laggy): a piece that touches down waits at least `lockMsFor(level)`
 * (500ms, shorter from level 30) before it locks, however fast the level, and each slide or turn while it sits there
 * starts the wait again, up to MAX_LOCK_RESETS times a piece. Before, it locked on its next fall step: 800ms at level
 * 1, but about 230ms by level 16, and sliding onto a ledge just before a step locked it at once, so presses seemed to
 * be ignored.
 */
const MAX_LOCK_RESETS = 15;

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
const commas = (n: number) => n.toLocaleString('en-US');
const NUMBER_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

/** Each shape in players' words. */
export const SHAPE_WORDS: Record<Shape, string> = {
  straight: 'straight', bent: 'bent', branch: 'branch', square: 'square', long: 'long', hook: 'hook', zigzag: 'zigzag',
  flippedHook: 'flipped hook',
};

/** What level `lvl` brings, in words ("the branch shape", "lavender coral"), and a picture of it; null if nothing. */
function unlockAt(lvl: number): { words: string; kind: 'shape' | 'color'; piece: Preview } | null {
  const u = UNLOCKS[lvl];
  if (!u) return null;
  return 'shape' in u
    ? { words: `the ${SHAPE_WORDS[u.shape]} shape`, kind: 'shape', piece: { shape: u.shape, color: 'a' } }
    : { words: `${CORAL_NAMES[u.color]} coral`, kind: 'color', piece: { shape: 'bent', color: u.color } };
}

const makeTank = (mode: Mode, stage = 1): Tank => newTank({ seed: randomSeed(), stage: mode === 'levels' ? stage : undefined });

export function CoralStackScreen() {
  const { settings } = useSettings();
  const reduced = useReducedMotion();
  const name = displayName(settings);

  const [saved, setSaved] = useState<SavedCoralStack>(load);
  const mode = saved.mode;
  const levels = mode === 'levels';

  const [tank, setTank] = useState<Tank>(() => makeTank(mode));
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [status, setStatus] = useState('');
  const [shout, setShout] = useState<{ text: string; id: number } | null>(null);
  const [anim, setAnim] = useState<CoralAnimation | null>(null);
  const [cell, setCell] = useState(28);

  const tankRef = useRef(tank);
  tankRef.current = tank;
  /** Slides and turns that restarted this piece's lock delay (see lockMsFor). */
  const lockResets = useRef({ dealt: -1, count: 0 });
  const animKey = useRef(0);
  /** Levels: the best level before this run, to tell whether this one beat it. */
  const bestBefore = useRef(saved.bestLevel);
  const areaRef = useRef<HTMLDivElement>(null);

  const over = tank.phase === 'over';
  const cleared = tank.phase === 'cleared';
  const running = started && !paused && !menuOpen && !rulesOpen && !over && !cleared;
  const dimmed = started && (paused || menuOpen || rulesOpen);
  const idleStatus = levels ? 'Wash away every block' : 'Fill a row from side to side';

  const update = (next: SavedCoralStack) => {
    setSaved(next);
    save(next);
  };

  // --- fit the tank to the space it has, beside the side column ---
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const fit = () => {
      const w = (el.clientWidth - SIDE_W - SIDE_GAP) / COLS;
      const h = el.clientHeight / TANK_ROWS;
      setCell(Math.max(14, Math.floor(Math.min(w, h))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause when the app goes to the background
  usePauseWhenHidden(useCallback(() => setPaused(true), []));

  /** The tank moves on, with the sounds, words and animation for what just happened. */
  const apply = useCallback((next: Tank) => {
    const prev = tankRef.current;
    if (next === prev) return;
    tankRef.current = next;
    setTank(next);
    const e = next.last;
    if (!e) return;
    const key = ++animKey.current;
    if (e.kind === 'lock') {
      const added = prev.piece ? pieceCells(prev.piece) : [];
      setAnim({ key, drops: fallDistances(prev.board, next.board, new Set(), added), pops: [], dropDelay: 0, waveRows: [] });
      playSound('land');
    } else if (e.kind === 'wave') {
      const { wave } = e;
      const gone = new Set<string>();
      const pops: CoralAnimation['pops'] = [];
      for (const row of wave.rows) {
        prev.board[row].forEach((c, col) => {
          gone.add(`${row},${col}`);
          if (c) pops.push({ row, col, cell: c });
        });
      }
      setAnim({ key, drops: fallDistances(prev.board, next.board, gone, []), pops, dropDelay: SINK_DELAY, waveRows: wave.rows });
      playSound('wave', 2 ** (((wave.chain - 1) * 2) / 12));
      const n = wave.rows.length;
      const plus = next.stage !== null ? '' : ` +${commas(wave.points)}`;
      if (wave.chain > 1) {
        setStatus(`Chain ×${wave.chain}! The sand filled ${n === 1 ? 'a row' : `${n} rows`}.${plus}`);
        setShout({ text: `Chain ×${wave.chain}!`, id: key });
      } else if (n > 1) {
        setStatus(`${NUMBER_WORDS[n] ?? n} rows at once!${plus}`);
        setShout({ text: `${NUMBER_WORDS[n] ?? n} rows!`, id: key });
      } else {
        setStatus(`Wave! One row washed away.${plus}`);
        setShout({ text: 'Wave!', id: key });
      }
      if (next.stage === null && level(next) > level(prev)) {
        const lvl = level(next);
        const u = unlockAt(lvl);
        setStatus(u ? `Level ${lvl}! New: ${u.words}, and a little faster` : `Level ${lvl}! A little faster now`);
        if (u) setShout({ text: u.kind === 'shape' ? 'New shape!' : 'New coral!', id: key });
      }
      if (next.stage !== null && sandLeft(prev.board) > 0 && sandLeft(next.board) === 0 && blocksLeft(next.board) > 0) {
        setStatus('The sand is gone! Now wash away the coral');
      }
    } else if (e.kind === 'cleared') {
      setAnim(null);
      setStatus(`Level ${level(next)} cleared!`);
      setShout({ text: 'All clear!', id: key });
      playSound('foundation');
    } else {
      setAnim(null);
    }
  }, []);

  useTankLoop({
    tank,
    tankRef,
    apply,
    running,
    fallMs: () => {
      const t = tankRef.current;
      return t.stage !== null ? levelsFallMs(t.stage) : continuousFallMs(level(t));
    },
    reduced,
    fall,
    resolve,
    lock: { resting, lockMs: lockMsFor(level(tank)) },
    // A slide or turn while the piece sits on something starts its lock delay again (and so does landing on a ledge)
    restartKey: resting(tank) ? `rest${tank.dealt}:${lockResets.current.count}` : `air${tank.dealt}`,
  });

  // --- the end of a game, or of a level: a moment to see the tank, then the card ---
  useEffect(() => {
    if (!over && !cleared) return;
    let best = false;
    if (over && tank.stage === null && tank.score > saved.best) {
      best = true;
      update({ ...saved, best: tank.score });
    }
    if (over && tank.stage !== null) best = tank.stage > bestBefore.current;
    setNewBest(best);
    const t = setTimeout(() => {
      setShowEnd(true);
      playSound(cleared || best ? 'win' : 'boop');
    }, END_MS);
    return () => clearTimeout(t);
    // Only when a game or level ends
  }, [over, cleared]);

  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), 900);
    return () => clearTimeout(t);
  }, [shout]);

  // --- your moves ---
  const press = useCallback((c: Control) => {
    const t = tankRef.current;
    if (!running || t.phase !== 'falling') return;
    if (c === 'drop') {
      apply(drop(t));
      return;
    }
    const next = c === 'turn' ? turn(t) : move(t, c === 'left' ? -1 : 1);
    if (c === 'turn' && next !== t) playSound('flip');
    // Moving while sitting on something counts towards the piece's lock delay restarts
    const r = lockResets.current;
    if (r.dealt !== t.dealt) lockResets.current = { dealt: t.dealt, count: 0 };
    if (next !== t && resting(t) && lockResets.current.count < MAX_LOCK_RESETS) lockResets.current.count++;
    apply(next);
  }, [running, apply]);

  const gestures = useTankGestures({
    cellPx: cell,
    enabled: running,
    onSlide: (dx) => press(dx < 0 ? 'left' : 'right'),
    onTurn: () => press('turn'),
    onDrop: () => press('drop'),
  });

  usePlayKeys(running, press);

  /** A fresh tank: a new game in this mode, or the next level. `start` skips the Start card. */
  const begin = (m: Mode, stage: number, start: boolean) => {
    const t = makeTank(m, stage);
    tankRef.current = t;
    setTank(t);
    // In Levels the sand rises in from the bottom
    setAnim(m === 'levels' && start && !reduced
      ? { key: ++animKey.current, drops: riseDistances(t.board, sandRows(stage)), pops: [], dropDelay: 0, waveRows: [] }
      : null);
    setShout(null);
    const u = m === 'levels' ? unlockAt(stage) : null;
    setStatus(m === 'levels' && stage > 1 ? (u ? `Level ${stage}: new ${u.words}!` : `Level ${stage}: wash away every block`) : '');
    setShowEnd(false);
    setPaused(false);
    setMenuOpen(false);
    setStarted(start);
  };

  const newGame = (m: Mode, start: boolean) => {
    bestBefore.current = saved.bestLevel;
    begin(m, 1, start);
    if (start) playSound('whoosh');
  };

  const nextLevel = () => {
    const stage = level(tank) + 1;
    if (stage > saved.bestLevel) update({ ...saved, bestLevel: stage });
    begin('levels', stage, true);
    playSound('whoosh');
  };

  const changeMode = (m: Mode) => {
    if (m === mode) return;
    update({ ...saved, mode: m });
    newGame(m, false);
  };

  const modePicker = (id: string) => (
    <div className={shared.choice}>
      <span id={`${id}-mode`} className={shared.choiceLabel}>Play</span>
      <Segmented<Mode>
        labelledBy={`${id}-mode`}
        value={mode}
        onChange={changeMode}
        options={[{ value: 'solo', label: 'Continuous' }, { value: 'levels', label: 'Levels' }]}
      />
    </div>
  );

  const stage = level(tank);
  /** Levels: what the next level brings, for the level card. */
  const comingNext = levels ? unlockAt(stage + 1) : null;
  const bestLevel = Math.max(saved.bestLevel, tank.stage ?? 1);
  const sand = sandLeft(tank.board);
  const left = blocksLeft(tank.board);
  const higher = sandRows(stage + 1) > sandRows(stage);

  return (
    <main
      className={shared.screen}
      data-reduced={reduced}
      style={{ '--side-w': `${SIDE_W}px`, '--side-gap': `${SIDE_GAP}px` } as React.CSSProperties}
    >
      <header className={shared.topBar}>
        <BackButton />
        <h1 className={shared.title}>Coral Stack</h1>
        <span className={shared.tag}>Level {stage}</span>
        <button
          type="button"
          className={buttons.iconButton}
          aria-label="Game menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
          </svg>
        </button>
      </header>

      <div className={shared.play} ref={areaRef} data-dim={dimmed || undefined} {...(dimmed ? { inert: '' } : {})}>
        <div className={shared.group}>
          <div
            className={shared.tank}
            data-mode={settings.mode}
            style={{ width: cell * COLS, height: Math.round(cell * TANK_ROWS) }}
            role="img"
            aria-label={levels
              ? `Your tank: ${left} ${left === 1 ? 'block' : 'blocks'} left, ${sand} of them sand`
              : `Your tank: ${left} ${left === 1 ? 'block' : 'blocks'}`}
            {...gestures}
          >
            <CoralTank board={tank.board} piece={tank.piece} landing={landing(tank)} anim={anim} smooth={!reduced} />
            {shout && <span key={shout.id} className={shared.shout} aria-hidden="true">{shout.text}</span>}
          </div>

          <aside className={shared.side} aria-label={levels ? 'Progress' : 'Score'}>
            <div className={shared.sideCard}>
              <span className={shared.sideLabel}>Next</span>
              <span className={shared.next}><NextPiece next={preview(tank)} /></span>
            </div>
            {levels ? (
              <>
                <div className={shared.sideCard}>
                  <span className={shared.sideLabel}>Level</span>
                  <span className={shared.sideValue}>{stage}</span>
                </div>
                <div className={shared.sideCard} role="img" aria-label={`Blocks left: ${left}`}>
                  <span className={shared.sideLabel}>Left</span>
                  <span className={shared.sideValue} aria-hidden="true">{left}</span>
                </div>
                <div className={shared.sideCard}>
                  <span className={shared.sideLabel}>Best</span>
                  <span className={shared.sideValue}>{bestLevel}</span>
                </div>
              </>
            ) : (
              <>
                <div className={shared.sideCard}>
                  <span className={shared.sideLabel}>Rows</span>
                  <span className={shared.sideValue}>{commas(tank.rows)}</span>
                </div>
                <div className={shared.sideCard}>
                  <span className={shared.sideLabel}>Score</span>
                  <span className={shared.sideValue}>{commas(tank.score)}</span>
                </div>
                <div className={shared.sideCard}>
                  <span className={shared.sideLabel}>Best</span>
                  <span className={shared.sideValue}>{commas(Math.max(saved.best, tank.score))}</span>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>

      <p className={shared.status} role="status">{status || idleStatus}</p>
      <Controls onPress={press} disabled={!running} />

      {menuOpen && (
        <>
          <div className={shared.scrim} onClick={() => setMenuOpen(false)} />
          <div className={`panel ${shared.menu}`} role="dialog" aria-label="Game menu">
            <button type="button" className={shared.menuItem} data-primary onClick={() => setMenuOpen(false)} autoFocus>
              {started && !over && !cleared ? 'Resume' : 'Close'}
            </button>
            {modePicker('menu')}
            <button type="button" className={shared.menuItem} onClick={() => newGame(mode, true)}>
              {levels ? 'Start over from level 1' : 'New game'}
            </button>
            <button type="button" className={shared.menuItem} onClick={() => { setMenuOpen(false); setRulesOpen(true); }}>
              How to play
            </button>
          </div>
        </>
      )}

      {rulesOpen && (
        <Overlay labelledBy="coral-rules">
          <h2 id="coral-rules" className={shared.overlayTitle}>How to play</h2>
          <ul className={shared.rules}>
            <li>Coral pieces drift down. Slide them with Left and Right, or drag sideways on the tank.</li>
            <li>
              You start with pieces of three blocks, straight or bent. Each level up to 10 brings something new: the branch
              (three in a row with one on top), lavender coral, the square, blue coral, the long piece, yellow coral, the
              hook, the zigzag and the flipped hook. In Levels the bigger shapes come along less often.
            </li>
            <li>Turn spins the piece (or tap the tank). Drop sends it straight down (or flick down).</li>
            <li>Fill a row from side to side and a wave washes it away.</li>
            <li>Then every loose block sinks like sand into the holes below it. If that fills another row, it washes away too: a chain.</li>
            <li>
              Continuous: play for as long as you can. One row scores 100, two at once 300, three 600, four 1,000, and each link
              of a chain doubles it. It gets a little faster every {ROWS_PER_LEVEL} rows.
            </li>
            <li>
              Levels: each level starts on uneven sand. Wash every block away, the sand and your own coral, to clear the
              level. Each level is a little faster, and every other level the sand starts a row higher. If the tank fills up, you
              start again from level 1.
            </li>
            <li>The game ends when a new piece has no room to come out.</li>
          </ul>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => setRulesOpen(false)} autoFocus>Got it</button>
          </div>
        </Overlay>
      )}

      {!started && !rulesOpen && !menuOpen && (
        <Overlay labelledBy="coral-start">
          <GreeterFace eyes="open" size={90} wave className={shared.bob} />
          <h2 id="coral-start" className={shared.overlayTitle}>{levels ? `Ready to dig, ${name}?` : `Ready to stack, ${name}?`}</h2>
          <p className={shared.overlaySub}>
            {levels
              ? `Wash away every block, sand and coral, to clear a level. Each level is a little faster, and the sand grows.${saved.bestLevel > 1 ? ` Your best: level ${saved.bestLevel}.` : ''}`
              : 'Fill rows from side to side. After a wave the sand sinks, and can fill another row.'}
          </p>
          {modePicker('start')}
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.secondary} onClick={() => setRulesOpen(true)}>How to play</button>
            <button type="button" className={shared.primary} onClick={() => newGame(mode, true)} autoFocus>Start</button>
          </div>
        </Overlay>
      )}

      {started && paused && !over && !cleared && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="coral-paused">
          <GreeterFace eyes="sleepy" size={90} />
          <h2 id="coral-paused" className={shared.overlayTitle}>Paused</h2>
          <p className={shared.overlaySub}>Your tank is waiting for you.</p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => setPaused(false)} autoFocus>Resume</button>
          </div>
        </Overlay>
      )}

      {showEnd && cleared && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="coral-cleared">
          <GreeterFace eyes="happy" size={90} wave className={shared.bob} />
          <h2 id="coral-cleared" className={shared.overlayTitle}>Level {stage} cleared!</h2>
          <p className={shared.overlaySub}>
            Next: level {stage + 1}, a little faster{higher ? ', and the sand starts a row higher' : ''}.
            {comingNext && ` New: ${comingNext.words}!`}
          </p>
          {comingNext && <span className={styles.unlock}><PiecePicture piece={comingNext.piece} block={22} /></span>}
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={nextLevel} autoFocus>Next level</button>
          </div>
        </Overlay>
      )}

      {showEnd && over && levels && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="coral-end">
          <GreeterFace eyes={newBest ? 'happy' : 'sleepy'} size={90} wave={newBest} className={newBest ? shared.bob : undefined} />
          <h2 id="coral-end" className={shared.overlayTitle}>{newBest ? `Your best yet, ${name}!` : 'The tank is full'}</h2>
          <p className={shared.overlayScore}>Level {stage}</p>
          <p className={shared.overlaySub}>
            {newBest ? 'The tank is full.' : `Your best is level ${saved.bestLevel}.`} The next game starts from level 1.
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => newGame('levels', true)} autoFocus>Play again</button>
            <a className={shared.secondary} href="#/">Home</a>
          </div>
        </Overlay>
      )}

      {showEnd && over && !levels && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="coral-end">
          <GreeterFace eyes={newBest ? 'happy' : 'sleepy'} size={90} wave={newBest} className={newBest ? shared.bob : undefined} />
          <h2 id="coral-end" className={shared.overlayTitle}>{newBest ? `A new best, ${name}!` : 'The tank is full'}</h2>
          <p className={shared.overlayScore}>{commas(tank.score)}</p>
          <p className={shared.overlaySub}>
            Level {stage} · {commas(tank.rows)} {tank.rows === 1 ? 'row' : 'rows'}{newBest ? '' : ` · Best ${commas(saved.best)}`}
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => newGame('solo', true)} autoFocus>Play again</button>
            <a className={shared.secondary} href="#/">Home</a>
          </div>
        </Overlay>
      )}
    </main>
  );
}

/** The next piece, 16px a block (14 for the long piece, so it fits the side column). */
function NextPiece({ next }: { next: Preview }) {
  return <PiecePicture piece={next} block={next.shape === 'long' ? 14 : 16}
    label={`Next: ${/^[aeiou]/.test(CORAL_NAMES[next.color]) ? 'an' : 'a'} ${CORAL_NAMES[next.color]} ${SHAPE_WORDS[next.shape]} piece`} />;
}

/** A piece as it comes out (turn 0), `block` px a block. Decorative unless given a `label`. */
function PiecePicture({ piece, block, label }: { piece: Preview; block: number; label?: string }) {
  const cells = pieceCells({ ...piece, row: 1, col: 1, turn: 0 });
  const rows = cells.map((c) => c.row), cols = cells.map((c) => c.col);
  const top = Math.min(...rows), left = Math.min(...cols);
  const w = Math.max(...cols) - left + 1, h = Math.max(...rows) - top + 1;
  return (
    <svg width={w * block} height={h * block} viewBox={`0 0 ${w * 32} ${h * 32}`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {cells.map(({ row, col }) => (
        <Block key={`${row},${col}`} kind={piece.color} cx={(col - left) * 32 + 16} cy={(row - top) * 32 + 16} size={32} />
      ))}
    </svg>
  );
}
