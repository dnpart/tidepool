// Go (PLAN.md "Game 8: Go", phase 42): you play cream against the deck's character in ink at three levels, or a friend
// passing the phone. Tap a point to see a see-through stone, tap it again to place it. Two passes in a row go to the
// marking: the stones the app thinks are dead turn faint, a tap on a group changes it, and Done counts the pond.
import { useEffect, useMemo, useRef, useState } from 'react';
import { capitalize, DECKS } from '../../decks/decks';
import { useDeck } from '../../decks/useDeck';
import buttons from '../../screens/Buttons.module.css';
import { BackButton } from '../../screens/BackButton';
import { Segmented, Switch } from '../../settings/controls';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { SeatCharacter } from '../seats';
import type { GoChoice, Level } from './ai';
import { GoBoard, pointAt, pointName, Stone } from './Board';
import { makeComputer, type Computer } from './computer';
import {
  finish,
  KOMI,
  newGame,
  nextGame,
  pass,
  resetTally,
  resign,
  resume,
  score,
  stonesInAtari,
  toggleDead,
  tryPlay,
  whyIllegal,
  type GoState,
  type Illegal,
  type Seat,
} from './rules';
import { loadSaved, save, type Opponent } from './storage';
import styles from './Go.module.css';

/** The computer shows it's thinking for at least this long, so its stone doesn't land the instant yours does. */
const MIN_THINK_MS = 550;
const SHAKE_MS = 450;
const LEVEL_NAME: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

const WHY: Record<Illegal, string> = {
  taken: 'There’s a stone there already',
  suicide: 'A stone there would have no open points next to it, so it can’t go there',
  ko: 'Ko: that would take straight back. Play somewhere else first',
  over: 'The game is over',
};

/** 7.5 as "7½". */
const points = (x: number) => (Number.isInteger(x) ? `${x}` : `${Math.floor(x)}½`);
const stones = (n: number) => `${n} ${n === 1 ? 'stone' : 'stones'}`;

export function GoScreen() {
  const { settings } = useSettings();
  const names = DECKS[useDeck()].names;
  const reduced = useReducedMotion();
  const saved = useMemo(() => loadSaved(), []);

  const [game, setGame] = useState<GoState>(() => saved?.game ?? newGame());
  const [level, setLevel] = useState<Level>(() => saved?.level ?? 'medium');
  const [opponent, setOpponent] = useState<Opponent>(() => saved?.opponent ?? 'computer');
  const [dangerHint, setDangerHint] = useState(() => saved?.dangerHint ?? true);
  const [showTally, setShowTally] = useState(() => saved?.showTally ?? false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirm, setConfirm] = useState<'new' | 'resign' | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showEnd, setShowEnd] = useState(() => game.phase === 'done');
  const [size, setSize] = useState(320);

  const gameRef = useRef(game);
  gameRef.current = game;
  const computerRef = useRef<Computer | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout>>();
  const middleRef = useRef<HTMLDivElement>(null);
  const belowRef = useRef<HTMLDivElement>(null);

  const name = displayName(settings);
  const friend = opponent === 'friend';
  const held = menuOpen || rulesOpen;
  /** Who's shown for the other side: the deck's Speed opponent, or for a friend the deck's other character. */
  const topSeat = friend ? 2 : 1;
  const sideName = (seat: Seat) => (friend ? (seat === 0 ? 'Cream' : 'Ink') : seat === 0 ? 'You' : `The ${names.opponent}`);
  const topName = friend ? 'Ink' : `the ${names.opponent}`;
  const topLabel = friend ? 'Ink' : capitalize(names.opponent);

  useEffect(() => {
    const el = middleRef.current;
    const below = belowRef.current;
    if (!el || !below) return;
    // The board takes what's left once the status line and buttons have their room, up to 460px
    const update = () =>
      setSize(Math.max(200, Math.floor(Math.min(el.clientWidth - 16, el.clientHeight - below.offsetHeight - 10, 460))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    observer.observe(below);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const computer = makeComputer();
    computerRef.current = computer;
    return () => computer.stop();
  }, []);

  useEffect(() => () => clearTimeout(shakeTimer.current), []);

  // --- autosave ---
  useEffect(() => save({ game, level, opponent, dangerHint, showTally }), [game, level, opponent, dangerHint, showTally]);

  /** Plays a stone or a pass for whoever's turn it is, with its sound and a line for the status. */
  const commit = (p: GoChoice, byComputer: boolean) => {
    const before = gameRef.current;
    let next: GoState;
    if (p === null) next = pass(before);
    else {
      const r = tryPlay(before, p);
      if ('illegal' in r) return;
      next = r.state;
    }
    const who = sideName(before.turn);
    setPreview(null);
    setGame(next);
    if (p === null) {
      if (byComputer) playSound('flip');
      setNote(null);
      return;
    }
    playSound('stone');
    const taken = next.last?.captured.length ?? 0;
    if (taken) {
      // Pitch climbs a whole tone for each stone taken, up to seven
      setTimeout(() => playSound('pop', 2 ** ((Math.min(taken, 7) - 1) / 6)), 90);
      setNote(`${who} took ${stones(taken)}`);
    } else setNote(null);
  };

  // --- the computer's turn: ask the worker, show it thinking a moment, then play ---
  const computerTurn = !friend && game.phase === 'play' && game.turn === 1;
  useEffect(() => {
    if (!computerTurn || held) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const asked = gameRef.current;
    const started = Date.now();
    void computerRef.current?.think(asked, level).then((p) => {
      if (!live) return;
      const wait = Math.max(0, (reduced ? MIN_THINK_MS / 2 : MIN_THINK_MS) - (Date.now() - started));
      timer = setTimeout(() => {
        if (live && gameRef.current === asked) commit(p, true);
      }, wait);
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // commit only changes with the game, which is here
  }, [computerTurn, held, level, reduced, game]);

  // --- the end: a sound, then the end card ---
  const lastResult = useRef(game.result);
  useEffect(() => {
    if (!game.result || game.result === lastResult.current) return;
    lastResult.current = game.result;
    setNote(null);
    const t = setTimeout(() => {
      if (game.result!.winner === 0 || friend) playSound('win');
      else playSound('boop');
      setShowEnd(true);
    }, reduced ? 150 : 400);
    return () => clearTimeout(t);
  }, [game.result, reduced, friend]);

  // --- your taps (and your friend's, passing the phone) ---
  const myTurn = game.phase === 'play' && !computerTurn;

  const refuse = (p: number, why: Illegal) => {
    playSound('invalid');
    setNote(WHY[why]);
    clearTimeout(shakeTimer.current);
    if (why === 'taken') {
      setPreview(null);
      return;
    }
    setPreview(p);
    setShaking(true);
    shakeTimer.current = setTimeout(() => {
      setShaking(false);
      setPreview(null);
    }, SHAKE_MS);
  };

  const onPoint = (p: number) => {
    if (game.phase === 'marking') {
      if (game.board[p] === null) return;
      playSound('flip');
      setGame(toggleDead(game, p));
      return;
    }
    if (!myTurn || shaking) return;
    setNote(null);
    if (preview === p) {
      const r = tryPlay(game, p);
      if ('illegal' in r) return refuse(p, r.illegal);
      return commit(p, false);
    }
    const why = whyIllegal(game, p);
    if (why) return refuse(p, why);
    playSound('flip');
    setPreview(p);
  };

  const onBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const svg = e.currentTarget.querySelector('svg');
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const p = pointAt(game.size, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
    if (p !== null) onPoint(p);
  };

  /** Keyboard: the arrows move the see-through stone, Enter or Space places it. */
  const onBoardKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!myTurn || shaking) return;
    const n = game.size;
    const step: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (step[e.key]) {
      e.preventDefault();
      const from = preview ?? Math.floor((n * n) / 2);
      const row = Math.min(n - 1, Math.max(0, Math.floor(from / n) + (preview === null ? 0 : step[e.key][0])));
      const col = Math.min(n - 1, Math.max(0, (from % n) + (preview === null ? 0 : step[e.key][1])));
      setNote(null);
      setPreview(row * n + col);
    } else if ((e.key === 'Enter' || e.key === ' ') && preview !== null) {
      e.preventDefault();
      const r = tryPlay(game, preview);
      if ('illegal' in r) refuse(preview, r.illegal);
      else commit(preview, false);
    }
  };

  // --- the menu and the buttons ---
  const startGame = (fresh: GoState) => {
    setGame(fresh);
    setPreview(null);
    setNote(null);
    setShowEnd(false);
    setConfirm(null);
    lastResult.current = null;
  };

  const onNewGame = () => {
    if (game.phase !== 'done' && game.moves > 0 && confirm !== 'new') return setConfirm('new');
    startGame(nextGame(game));
    setMenuOpen(false);
    playSound('whoosh');
  };

  const onResign = () => {
    if (confirm !== 'resign') return setConfirm('resign');
    setMenuOpen(false);
    setConfirm(null);
    setPreview(null);
    setGame(resign(game, friend ? game.turn : 0));
  };

  const onPass = () => {
    if (!myTurn) return;
    commit(null, false);
  };

  // --- what the status line says ---
  const count = game.phase === 'marking' ? score(game) : null;
  const theyPassed = game.phase === 'play' && game.passes === 1 && game.last?.point === null;
  let status = '';
  if (game.phase === 'done' && game.result)
    status = game.result.score
      ? `${sideName(game.result.winner)} won by ${points(Math.abs(game.result.score.total[0] - game.result.score.total[1]))}`
      : `${sideName(otherOf(game.result.winner))} resigned`;
  else if (game.phase === 'marking') status = 'Both passed. Faint stones count as taken: tap a group to change it, then Done';
  else if (note) status = note;
  else if (computerTurn) status = `${capitalize(topName)} is thinking…`;
  else if (preview !== null) status = 'Tap the see-through stone again to place it';
  else if (theyPassed) status = `${sideName(game.last!.seat)} passed. Pass too to end the game, or keep playing`;
  else if (friend) status = `${sideName(game.turn)}’s turn${game.moves === 0 ? ' (plays first)' : ''}: tap a point, then tap it again`;
  else if (game.moves === 0) status = 'You play first: tap a point, then tap it again to place your stone';
  else status = 'Your turn: tap a point, then tap it again';

  const onBoard: [number, number] = [0, 0];
  game.board.forEach((s) => s !== null && onBoard[s]++);
  const lastPoint = game.last?.point ?? null;
  const danger = dangerHint && game.phase === 'play' ? stonesInAtari(game.board, game.size) : [];
  const owner = game.phase === 'marking' ? count!.owner : game.phase === 'done' ? game.result?.score?.owner ?? null : null;
  const taken = game.last?.point != null ? game.last.captured.map((point) => ({ point, seat: otherOf(game.last!.seat) })) : [];
  const boardLabel =
    `Go board, ${game.size} by ${game.size}. ${friend ? 'Cream' : 'You'} ${stones(onBoard[0])}, ${topName} ${onBoard[1]}.` +
    (lastPoint !== null ? ` Last stone at ${pointName(game.size, lastPoint)}.` : '') +
    (preview !== null ? ` See-through stone at ${pointName(game.size, preview)}.` : '') +
    (myTurn ? ' Arrow keys move a stone, Enter places it.' : '');
  const tallyText = `${friend ? 'Cream' : 'You'} ${game.tally[0]} · ${topLabel} ${game.tally[1]}`;
  const result = game.result;
  const final = result?.score;

  return (
    <main className={styles.screen} data-reduced={reduced} data-mode={settings.mode}>
      <header className={styles.topBar}>
        <BackButton />
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Go</h1>
          {showTally && <span className={styles.tally}>{tallyText}</span>}
        </div>
        <button
          type="button"
          className={buttons.iconButton}
          aria-label="Game menu"
          aria-expanded={menuOpen}
          onClick={() => {
            setMenuOpen((o) => !o);
            setConfirm(null);
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
          </svg>
        </button>
      </header>

      {menuOpen && (
        <>
          <div className={styles.scrim} onClick={() => setMenuOpen(false)} />
          <div className={`panel ${styles.menu}`} role="dialog" aria-label="Game menu">
            <span id="go-opponent" className={styles.menuLabel}>Play against</span>
            <Segmented
              options={[{ value: 'computer', label: capitalize(names.opponent) }, { value: 'friend', label: 'A friend' }]}
              value={opponent}
              onChange={(v) => setOpponent(v === 'friend' ? 'friend' : 'computer')}
              labelledBy="go-opponent"
            />
            {friend ? (
              <span className={styles.menuNote}>Pass the phone: you play cream, your friend plays ink.</span>
            ) : (
              <>
                <span id="go-level" className={styles.menuLabel}>How hard</span>
                <Segmented
                  options={(['easy', 'medium', 'hard'] as const).map((l) => ({ value: l, label: LEVEL_NAME[l] }))}
                  value={level}
                  onChange={(v) => setLevel(v as Level)}
                  labelledBy="go-level"
                />
              </>
            )}
            <div className={styles.menuRow}>
              <span id="go-danger" className={styles.menuLabel}>Danger hint</span>
              <Switch checked={dangerHint} onChange={setDangerHint} labelledBy="go-danger" />
            </div>
            <span className={styles.menuNote}>A ring round stones that are one move from being taken.</span>
            <button type="button" className={styles.primary} onClick={onNewGame}>
              {confirm === 'new' ? 'Tap again to end this game' : 'New game'}
            </button>
            {game.phase !== 'done' && (
              <button type="button" className={styles.secondary} onClick={onResign}>
                {confirm === 'resign' ? 'Tap again to resign' : friend ? `Resign (${sideName(game.turn)})` : 'Resign'}
              </button>
            )}
            <div className={styles.menuRow}>
              <span id="go-tally" className={styles.menuLabel}>Show tally</span>
              <Switch checked={showTally} onChange={setShowTally} labelledBy="go-tally" />
            </div>
            {showTally && (
              <button type="button" className={styles.secondary} onClick={() => setGame((g) => resetTally(g))}>
                Reset tally
              </button>
            )}
            <button
              type="button"
              className={styles.secondary}
              onClick={() => {
                setMenuOpen(false);
                setRulesOpen(true);
              }}
            >
              Rules
            </button>
          </div>
        </>
      )}

      <section className={styles.players} aria-label="Players">
        <Player seat={0} label={friend ? 'Cream' : 'You'} taken={game.captures[0]}
          turn={game.phase === 'play' && game.turn === 0} first={game.starter === 0} dark={settings.mode === 'dark'} />
        <Player seat={1} character={topSeat} label={topLabel} taken={game.captures[1]}
          turn={game.phase === 'play' && game.turn === 1} first={game.starter === 1} dark={settings.mode === 'dark'} />
      </section>

      <div ref={middleRef} className={styles.middle}>
        <div
          className={styles.boardArea}
          role="group"
          aria-label={boardLabel}
          tabIndex={0}
          onClick={onBoardClick}
          onKeyDown={onBoardKey}
          data-marking={game.phase === 'marking' || undefined}
        >
          <GoBoard
            n={game.size} board={game.board} palette={settings.palette} mode={settings.mode} width={size}
            last={game.phase === 'play' || game.phase === 'marking' ? lastPoint : null}
            taken={taken} moveKey={game.moves} danger={danger}
            preview={preview !== null && myTurn ? { point: preview, seat: game.turn, shaking } : null}
            dead={game.dead} owner={owner}
          />
        </div>
        <div ref={belowRef} className={styles.below}>
          <p className={styles.status} role="status">{status}</p>
          {count && (
            <p className={styles.count}>
              {friend ? 'Cream' : 'You'} {points(count.total[0])} · {topLabel} {points(count.total[1])}
            </p>
          )}
          <div className={styles.buttons}>
            {game.phase === 'play' && (
              <button type="button" className={styles.secondary} onClick={onPass} disabled={!myTurn}>
                Pass
              </button>
            )}
            {game.phase === 'marking' && (
              <>
                <button type="button" className={styles.secondary} onClick={() => setGame(resume(game))}>Keep playing</button>
                <button type="button" className={styles.primary} onClick={() => setGame(finish(game))}>Done</button>
              </>
            )}
            {game.phase === 'done' && (
              <button type="button" className={styles.primary} onClick={() => startGame(nextGame(game))}>New game</button>
            )}
          </div>
        </div>
      </div>

      {rulesOpen && (
        <Overlay labelledBy="go-rules">
          <h2 id="go-rules" className={styles.overlayTitle}>How to play</h2>
          <ul className={styles.rules}>
            <li>Take turns placing a stone where the lines cross. You play cream, {topName} plays ink. Stones never move.</li>
            <li>Tap a point to see a see-through stone, then tap it again to place it.</li>
            <li>Stones of one color joined along the lines are a group. Fill every open point next to a group and it’s taken off the board.</li>
            <li>You can’t place a stone where it would have no open points at once, unless it takes something.</li>
            <li>Ko: if a stone takes just one stone, the other side can’t take straight back. They play somewhere else first.</li>
            <li>{dangerHint ? 'An orange ring marks stones one move from being taken.' : 'The menu can turn on a ring round stones one move from being taken.'}</li>
            <li>When there’s nothing useful left to do, pass. Two passes in a row end the game.</li>
            <li>Then the stones that couldn’t be saved turn faint. Tap a group if it’s marked wrong, then Done.</li>
            <li>Each side counts its stones plus the empty points only it surrounds. Whoever went second gets {points(KOMI)} extra. Most points wins.</li>
          </ul>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={() => setRulesOpen(false)} autoFocus>Got it</button>
          </div>
        </Overlay>
      )}

      {showEnd && result && (
        <Overlay labelledBy="go-end">
          {result.winner === 0 ? (
            <div className={styles.cheer}><SeatCharacter seat={0} eyes="happy" wave size={96} /></div>
          ) : (
            <div className={styles.bob}><SeatCharacter seat={topSeat} eyes="happy" size={90} /></div>
          )}
          <h2 id="go-end" className={styles.overlayTitle}>
            {friend ? `${sideName(result.winner)} won` : result.winner === 0 ? `You won, ${name}!` : `${capitalize(topName)} won`}
          </h2>
          <p className={styles.overlaySub}>
            {final
              ? `By ${points(Math.abs(final.total[0] - final.total[1]))} ${Math.abs(final.total[0] - final.total[1]) === 1 ? 'point' : 'points'}: ` +
                `${friend ? 'cream' : 'you'} ${points(final.total[0])}, ${friend ? 'ink' : topName} ${points(final.total[1])}` +
                ` (with ${points(KOMI)} for going second).`
              : `${sideName(otherOf(result.winner))} resigned.`}
          </p>
          {showTally && (
            <div className={styles.chips}>
              <span className={styles.chip}>{friend ? 'Cream' : 'You'} {game.tally[0]}</span>
              <span className={styles.chip}>{topLabel} {game.tally[1]}</span>
            </div>
          )}
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.secondary} onClick={() => setShowEnd(false)}>See the board</button>
            <button type="button" className={styles.primary} onClick={() => startGame(nextGame(game))} autoFocus>Play again</button>
          </div>
        </Overlay>
      )}
    </main>
  );
}

const otherOf = (s: Seat): Seat => (s === 0 ? 1 : 0);

/** A side's card: its stone or character, who it is, and how many stones it has taken. */
function Player({ seat, character, label, taken, turn, first, dark }: {
  seat: Seat; character?: number; label: string; taken: number; turn: boolean; first: boolean; dark: boolean;
}) {
  return (
    <div className={styles.player} data-turn={turn || undefined}>
      <div className={styles.avatar} data-stone={character === undefined || undefined}>
        {character === undefined ? (
          <svg width={34} height={34} viewBox="0 0 40 40" aria-hidden="true"><Stone seat={seat} x={20} y={19} r={16} dark={dark} /></svg>
        ) : (
          <SeatCharacter seat={character} eyes={turn ? 'open' : 'rest'} size={40} />
        )}
      </div>
      <div className={styles.playerText}>
        <span className={styles.playerName}>
          {label}
          <span className={styles.hidden}>{seat === 0 ? ', cream stones' : ', ink stones'}{first ? ', played first' : ''}</span>
        </span>
        <span className={styles.playerCount}>
          <svg width={14} height={14} viewBox="0 0 40 40" aria-hidden="true"><Stone seat={seat === 0 ? 1 : 0} x={20} y={19} r={16} dark={dark} /></svg>
          {taken} taken
        </span>
      </div>
    </div>
  );
}

function Overlay({ children, labelledBy }: { children: React.ReactNode; labelledBy: string }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.overlayCard} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}

