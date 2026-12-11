import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { BACKS } from '../../cards/CardBack';
import { capitalize, DECKS } from '../../decks/decks';
import { useCardBack, useDeck } from '../../decks/useDeck';
import buttons from '../../screens/Buttons.module.css';
import { BackButton } from '../../screens/BackButton';
import { Segmented, Switch } from '../../settings/controls';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { andList, TableCards } from '../../together/TableCards';
import { useTable } from '../../together/useTable';
import { SeatCharacter, seatLabel, seatWho } from '../seats';
import { Domino, DominoBack } from './Domino';
import { layoutCross, layoutLine, type CrossLayout } from './layout';
import {
  draw,
  EMPTY_TALLY,
  endsTotal,
  FIVES_TARGET,
  isDouble,
  legalPlays,
  mustDraw,
  mustPass,
  newGame,
  newRound,
  nextRound,
  openEnds,
  openList,
  pass,
  play,
  resetTally,
  scoreOf,
  takeTurn,
  tileId,
  type DominoesState,
  type End,
  type LastTurn,
  type Mode,
  type Opponents,
  type Tile,
} from './rules';
import { loadSaved, save } from './storage';
import { readAsk, readView, sendView, type DominoesAsk, type DominoesView, type Happened } from './table';
import styles from './Dominoes.module.css';

/** Pause before an opponent plays, then how long its move stays in the status line. */
const THINK_MS = 700;
const NOTE_MS = 900;
const DRAW_GAP_MS = 260;
/** Where the first tile of a round goes: a dashed spot at the start of the line. */
const START_SPOT = { x: 0, y: 0, w: 124, h: 56 };

/** How an end is named in words: the spinner's arms are its top and bottom. */
const END_WORD: Record<End, string> = { left: 'left', right: 'right', up: 'top', down: 'bottom' };

const tileName = (t: Tile) => (isDouble(t) ? `double ${t.a}` : `${t.a} and ${t.b}`);
const tileKey = (a: number, b: number) => `${Math.min(a, b)}${Math.max(a, b)}`;

/** "The black cat drew 2 and played double 5, scoring 20" for the status line. */
function noteFor(last: LastTurn, who: string): string {
  const drew = last.drew ? ` drew ${last.drew} and` : '';
  const scored = last.scored ? `, scoring ${last.scored}` : '';
  return `${capitalize(who)}${drew} ${last.played ? `played ${tileName(last.played)}${scored}` : 'passed'}`;
}

export function DominoesScreen() {
  const { settings } = useSettings();
  const names = DECKS[useDeck()].names;
  const backColor = BACKS[useCardBack()].bg;
  const reduced = useReducedMotion();
  const saved = useMemo(() => loadSaved(), []);

  const [game, setGame] = useState<DominoesState>(() => saved?.game ?? newGame(2));
  const [opponents, setOpponents] = useState<Opponents>(() => saved?.opponents ?? 2);
  /** The way to play from the next round on; the round on the table keeps its own (`game.mode`). */
  const [mode, setMode] = useState<Mode>(() => saved?.mode ?? 'draw');
  /** Points just scored, floating up from the table for a moment. */
  const [pop, setPop] = useState<{ id: number; points: number } | null>(null);
  const [showTally, setShowTally] = useState(() => saved?.showTally ?? false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  /** A hand tile being dragged: how far it has moved from where the finger went down. */
  const [drag, setDrag] = useState<{ index: number; dx: number; dy: number } | null>(null);
  const [drawing, setDrawing] = useState(false);
  /** What the last opponent did, shown for a moment before the next turn. */
  const [note, setNote] = useState<string | null>(null);
  const [shaking, setShaking] = useState<number | null>(null);
  const [showEnd, setShowEnd] = useState(() => game.phase === 'done');
  const [box, setBox] = useState({ width: 320, height: 300 });
  /** Turns and draws made, so friends' phones can tell each one apart. */
  const [stamp, setStamp] = useState(0);
  /** A friend's phone asked to play, draw or pass and is waiting for the host. */
  const [asked, setAsked] = useState(false);

  const gameRef = useRef(game);
  gameRef.current = game;
  const lineRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  // A drag ends with a click on the tile; that click must not also pick the tile up
  const dragged = useRef(false);
  // Tiles already on the table don't replay their landing
  const seen = useRef(new Set([...game.line, ...game.up, ...game.down].map((p) => tileKey(p.left, p.right))));
  useEffect(() => {
    for (const p of [...game.line, ...game.up, ...game.down]) seen.current.add(tileKey(p.left, p.right));
  }, [game.line, game.up, game.down]);

  /** What the host's last change was, sent to friends' phones with the game. */
  const happenedRef = useRef<Happened>(null);
  /** The host's count last heard on a friend's phone (null before the first). */
  const heardStamp = useRef<number | null>(null);
  const lastResult = useRef(resultKey(game));

  const name = displayName(settings);
  const seats = game.hands.length;

  // --- playing with friends on other phones (useTable): the host referees and deals, each phone sees its own tiles ---
  const freshUi = () => {
    seen.current.clear();
    setSelected(null);
    setNote(null);
    setDrawing(false);
    setShowEnd(false);
    setAsked(false);
    lastResult.current = null;
  };
  const table = useTable<DominoesView, DominoesAsk>({
    gameId: 'dominoes',
    maxSeats: 3,
    me: { name: settings.name.trim() || name, deck: settings.deck },
    seatsNow: game.hands.length,
    viewFor: (seat) => sendView(gameRef.current, seat, happenedRef.current),
    deps: [game],
    stamp,
    readView,
    readAsk,
    menuOrRules: menuOpen || rulesOpen,
    onView: ({ game: next, happened }, info, you) => {
      const prevStamp = heardStamp.current;
      heardStamp.current = info.stamp;
      const prev = gameRef.current;
      // A new round dealt
      if (next.line.length === 0 && next.last === null && (prev.line.length > 0 || prev.phase === 'done')) freshUi();
      if (prevStamp !== null && info.stamp !== prevStamp) {
        effectsOf(next, happened, you, (s) => whoAt(s, you, info.seats), (s) => info.seats[s] !== null);
      }
      if (!next.result) setShowEnd(false);
      setAsked(false);
      if (next.phase !== 'play' || next.turn !== you) setSelected(null);
      setGame(next);
    },
    onAsk: (seat, ask) => perform(seat, ask),
    onSeats: (n) => {
      setGame(newRound((n - 1) as Opponents, EMPTY_TALLY, Math.random, mode));
      freshUi();
    },
    onEnd: () => {
      // Back to the game against the computer, as it was saved
      const back = loadSaved();
      const g = back?.game ?? newGame(opponents);
      setGame(g);
      heardStamp.current = null;
      freshUi();
      for (const p of [...g.line, ...g.up, ...g.down]) seen.current.add(tileKey(p.left, p.right));
      lastResult.current = resultKey(g);
      setShowEnd(g.phase === 'done');
    },
  });
  const together = table.role !== null;
  const guest = table.role === 'guest';
  /** This phone's seat: 0 against the computer and for the host; a friend's phone sits where the host put it. */
  const me = together ? table.mySeat : 0;
  const people = table.info?.seats;
  /** Seats the computer plays (on the host, or alone). */
  const isComputer = (seat: number) => (together ? people?.[seat] === null : seat !== 0);
  function whoAt(seat: number, mine: number, at: typeof people): string {
    if (seat === mine) return 'you';
    return at?.[seat]?.name ?? seatWho(names, seat);
  }
  const who = (seat: number) => whoAt(seat, me, people);
  const label = (seat: number) => (seat === me ? 'You' : (people?.[seat]?.name ?? seatLabel(names, seat)));
  const held = menuOpen || rulesOpen || table.held;

  useEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    const update = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // --- autosave (the game against the computer only; a game with friends lives on the host's phone) ---
  useEffect(() => {
    if (!together) save({ game, opponents, mode, showTally });
  }, [game, opponents, mode, showTally, together]);

  // A friend's ask the host didn't take up (it came as the link dropped, say): the buttons wake again
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => setAsked(false), 3000);
    return () => clearTimeout(t);
  }, [asked]);

  // --- All Fives: a chime and the points floating up whenever a play scores ---
  const popTimer = useRef<number | undefined>(undefined);
  const popPoints = (points: number) => {
    setTimeout(() => playSound('foundation'), reduced ? 0 : 160);
    setPop({ id: Date.now(), points });
    clearTimeout(popTimer.current);
    popTimer.current = window.setTimeout(() => setPop(null), reduced ? 900 : 1300);
  };
  useEffect(() => () => clearTimeout(popTimer.current), []);

  /**
   * The sounds and status note for what just happened (here, or on the host's phone). A person's draws were heard one
   * at a time as they went; a computer's come with its turn.
   */
  function effectsOf(next: DominoesState, happened: Happened, mine: number, whoNow: (seat: number) => string, person: (seat: number) => boolean) {
    if (happened === 'draw') return playSound('flip');
    const last = next.last;
    if (happened !== 'turn' || !last) return;
    const drew = person(last.seat) ? 0 : last.drew;
    for (let i = 0; i < drew; i++) setTimeout(() => playSound('flip'), reduced ? 0 : i * 120);
    if (last.played) setTimeout(() => playSound('land'), reduced ? 0 : drew * 120);
    if (last.scored) popPoints(last.scored);
    if (next.phase !== 'play') return;
    if (last.seat === mine) setNote(last.scored ? `You scored ${last.scored}!` : null);
    else setNote(noteFor(last, whoNow(last.seat)));
  }

  /** Moves the game on (on the host's phone, or alone), with the sounds and note for what just happened. */
  const apply = (next: DominoesState | null, happened: Happened) => {
    if (!next) return;
    happenedRef.current = happened;
    setGame(next);
    setStamp((n) => n + 1);
    effectsOf(next, happened, me, who, (s) => !isComputer(s));
  };

  /** A seat plays, draws or passes, if it's their turn and allowed (on the host's phone, or alone). */
  const perform = (seat: number, ask: DominoesAsk) => {
    const g = gameRef.current;
    if (g.phase !== 'play' || g.turn !== seat) return;
    if (ask.k === 'play') {
      const index = g.hands[seat].findIndex((t) => tileId(t) === ask.tile);
      if (index >= 0) apply(play(g, index, ask.end), 'turn');
    } else if (ask.k === 'draw') apply(draw(g), 'draw');
    else apply(pass(g), 'turn');
  };

  /** Your move: made here, or asked of the host from a friend's phone. */
  const act = (ask: DominoesAsk) => {
    if (!guest) return perform(me, ask);
    setAsked(true);
    table.ask(ask);
  };

  // --- the opponents' turns: think, play, then leave their move in the status line for a moment ---
  useEffect(() => {
    if (game.phase !== 'play' || held) return;
    if (note !== null) {
      const t = setTimeout(() => setNote(null), reduced ? NOTE_MS / 2 : game.turn === 0 ? NOTE_MS * 1.5 : NOTE_MS);
      return () => clearTimeout(t);
    }
    if (guest || !isComputer(game.turn)) return;
    const t = setTimeout(() => apply(takeTurn(gameRef.current), 'turn'), reduced ? THINK_MS / 2 : THINK_MS);
    return () => clearTimeout(t);
    // apply only reads refs, the deck's names and the seats
  }, [game, note, held, reduced, guest, people]);

  // --- your draws: one tile at a time until one fits ---
  useEffect(() => {
    if (!drawing) return;
    if (!mustDraw(game) || game.turn !== me) return setDrawing(false);
    if (asked || table.held) return;
    const t = setTimeout(() => act({ k: 'draw' }), reduced ? 60 : DRAW_GAP_MS);
    return () => clearTimeout(t);
    // act only reads refs and the table
  }, [drawing, game, reduced, asked, table.held, me]);

  // --- the end of a round: a sound, then the end card once the last tile has landed ---
  // (A friend's phone reads a new result with every message, so rounds are told apart by what they say)
  const roundKey = resultKey(game);
  useEffect(() => {
    if (roundKey === lastResult.current) return;
    lastResult.current = roundKey;
    if (!game.result) return;
    setNote(null);
    setSelected(null);
    const won = game.result.winner === me;
    const blocked = game.result.blocked;
    const t = setTimeout(() => {
      if (won) playSound(blocked ? 'foundation' : 'win');
      setShowEnd(true);
    }, reduced ? 300 : 900);
    return () => clearTimeout(t);
  }, [roundKey, reduced, me]);

  // --- your moves ---
  /** Your turn, whether or not you can move yet (the plays are worked out for the status line too). */
  const yourMove = game.phase === 'play' && game.turn === me && !drawing;
  const myTurn = yourMove && !asked && !table.held;
  const plays = yourMove ? legalPlays(game) : [];
  const fitting = new Set(plays.map((p) => p.index));
  const endsFor = (index: number): End[] => [...new Set(plays.filter((p) => p.index === index).map((p) => p.end))];

  const playTile = (index: number, end: End) => {
    if (!plays.some((p) => p.index === index && (p.end === end || game.line.length === 0))) return;
    setSelected(null);
    act({ k: 'play', tile: tileId(game.hands[me][index]), end });
  };

  const refuse = (index: number) => {
    playSound('invalid');
    setShaking(index);
    setTimeout(() => setShaking(null), 400);
  };

  /** A tap picks a tile up (or puts it back down); nothing is played until you choose the end. */
  const onTile = (index: number) => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (!myTurn) return;
    if (!fitting.has(index)) return refuse(index);
    if (selected !== index) playSound('flip');
    setSelected((s) => (s === index ? null : index));
  };

  /** Drag a tile onto an end. Let go near a glowing end to play it there; anywhere else it goes back to your hand. */
  const onTileDown = (e: ReactPointerEvent, index: number) => {
    if (!myTurn || e.button > 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let active = false;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!active && Math.hypot(dx, dy) < 8) return;
      if (!active) {
        active = true;
        dragged.current = true;
        setSelected(index);
      }
      setDrag({ index, dx, dy });
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setDrag(null);
      if (!active) return;
      // Clear the click guard once the click (if any) has gone by
      setTimeout(() => (dragged.current = false), 0);
      if (ev.type === 'pointercancel') return setSelected(null);
      const end = endAt(ev.clientX, ev.clientY, index);
      if (end) return playTile(index, end);
      setSelected(null);
      const table = tableRef.current?.getBoundingClientRect();
      // Dropped on the table but not on an end it fits: a little shake. Dropped back by the hand: nothing.
      if (table && ev.clientY < table.bottom) refuse(index);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  /** The end a tile can be played on near a point on screen, with some room around each target. */
  const endAt = (x: number, y: number, index: number): End | null => {
    const box = lineRef.current?.getBoundingClientRect();
    if (!box) return null;
    const fitsOn = endsFor(index);
    const reach = 30;
    const spots = layout.items.length
      ? layout.items.flatMap((item) =>
          item.kind === 'end' && fitsOn.includes(item.end)
            ? [{ end: item.end, x: item.x * layout.scale, y: item.y * layout.scale, w: layout.target * layout.scale, h: layout.target * layout.scale }]
            : [],
        )
      : fitsOn.length
        ? [{ end: 'right' as End, ...START_SPOT }]
        : [];
    let best: { end: End; dist: number } | null = null;
    for (const spot of spots) {
      const dx = Math.max(box.left + spot.x - x, 0, x - (box.left + spot.x + spot.w));
      const dy = Math.max(box.top + spot.y - y, 0, y - (box.top + spot.y + spot.h));
      const dist = Math.hypot(dx, dy);
      if (dist <= reach && (!best || dist < best.dist)) best = { end: spot.end, dist };
    }
    return best?.end ?? null;
  };

  const onDraw = () => {
    if (mustPass(game)) return act({ k: 'pass' });
    if (mustDraw(game)) setDrawing(true);
  };

  // --- the menu ---
  /** The next round (All Fives keeps the game's points), or with `fresh`, a new game from 0. */
  const startRound = (count: Opponents, how: Mode = mode, fresh = false) => {
    const prev = gameRef.current;
    setGame(fresh ? newRound(count, prev.tally, Math.random, how) : nextRound(prev, count, how));
    freshUi();
  };
  /** Players besides you at the table now (with friends, the seats don't change between rounds). */
  const tableCount = (together ? seats - 1 : opponents) as Opponents;

  const changeOpponents = (value: string) => {
    const count: Opponents = value === '1' ? 1 : 2;
    setOpponents(count);
    // Before the first tile, the new table is dealt at once; mid-round it waits for the next round
    if (game.line.length === 0 && game.phase === 'play') startRound(count);
  };

  const changeMode = (value: string) => {
    const how: Mode = value === 'fives' ? 'fives' : 'draw';
    setMode(how);
    if (game.line.length === 0 && game.phase === 'play') startRound(tableCount, how);
  };

  // In All Fives the menu starts a new game (from 0 points); in Draw, a new round
  const fivesNow = game.mode === 'fives';
  const onNewRound = () => {
    const started = game.line.length > 0 || (fivesNow && game.scores.some((n) => n > 0));
    if (game.phase === 'play' && started && !confirmNew) return setConfirmNew(true);
    startRound(opponents, mode, fivesNow);
    setConfirmNew(false);
    setMenuOpen(false);
    playSound('whoosh');
  };

  // --- what the status line says ---
  const ends = openEnds(game);
  let status: string;
  if (game.phase === 'done') status = 'Round over';
  else if (note) status = note;
  else if (game.turn !== me) status = `${capitalize(who(game.turn))} ${game.drawn > 0 ? 'is drawing' : 'is thinking'}…`;
  else if (drawing) status = 'Drawing…';
  else if (mustPass(game)) status = 'No tile fits and the boneyard is empty. Tap Pass';
  else if (mustDraw(game)) status = 'No tile fits. Tap Draw';
  else if (!ends) status = `You start: drag your ${tileName(game.hands[me][plays[0].index])} onto the table`;
  else if (selected !== null) status = drag ? 'Let go on a glowing end' : scoreHint(game, selected, endsFor(selected)) ?? 'Now tap the glowing end to play it on, or drag it there';
  else if (game.drawn > 0) status = `You drew ${game.drawn}. Drag the glowing tile to an end`;
  else status = 'Your turn: drag a glowing tile to an end that matches';

  // With a spinner the table is a cross that zooms out once it needs the room; otherwise a snake of shrinking tiles
  const layout: CrossLayout = game.spinner !== null
    ? layoutCross({ line: game.line, spinner: game.spinner, up: game.up, down: game.down }, openList(game), box.width, box.height)
    : { ...layoutLine(game.line, box.width, box.height), scale: 1 };
  const onTable = game.line.length + game.up.length + game.down.length;
  const choosable = selected !== null ? endsFor(selected) : [];
  /** All Fives: what playing the picked-up tile on an end would score. */
  const gain = (end: End) => (selected !== null && choosable.includes(end) && game.line.length > 0 ? scoreOf(game, selected, end) : 0);
  const handSize = game.hands[me].length > 7 ? 30 : 36;
  const pending = !guest && game.phase === 'play' && game.line.length > 0 && ((!together && opponents !== seats - 1) || mode !== game.mode);
  /** Everyone else, going round the table from your left, the order turns go in. */
  const others = Array.from({ length: seats - 1 }, (_, k) => (me + 1 + k) % seats);
  const host = people?.[0]?.name ?? 'your friend';
  const fives = game.mode === 'fives';

  return (
    <main className={styles.screen} data-reduced={reduced}>
      <header className={styles.topBar}>
        <BackButton />
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Dominoes</h1>
          {fives && <span className={styles.tally}>All Fives · first to {FIVES_TARGET}</span>}
          {showTally && !fives && (
            <span className={styles.tally}>
              {game.hands.map((_, seat) => `${label(seat)} ${game.tally[seat]}`).join(' · ')}
            </span>
          )}
        </div>
        <button
          type="button"
          className={buttons.iconButton}
          aria-label="Game menu"
          aria-expanded={menuOpen}
          onClick={() => {
            setMenuOpen((o) => !o);
            setConfirmNew(false);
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
            {together && (
              <p className={styles.menuNote}>
                Playing with {andList(others.filter((s) => people?.[s]).map((s) => label(s))) || 'friends'}. The game waits while this menu is open.
              </p>
            )}
            {!guest && (
              <>
                <span id="dom-mode" className={styles.menuLabel}>Game</span>
                <Segmented
                  options={[{ value: 'draw', label: 'Draw' }, { value: 'fives', label: 'All Fives' }]}
                  value={mode}
                  onChange={changeMode}
                  labelledBy="dom-mode"
                />
              </>
            )}
            {!together && (
              <>
                <span id="dom-opponents" className={styles.menuLabel}>Opponents</span>
                <Segmented
                  options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two' }]}
                  value={String(opponents)}
                  onChange={changeOpponents}
                  labelledBy="dom-opponents"
                />
              </>
            )}
            {pending && <span className={styles.menuNote}>Starts with the next round</span>}
            {together ? (
              <button
                type="button"
                className={styles.secondary}
                onClick={() => {
                  setMenuOpen(false);
                  table.leave();
                }}
              >
                Stop playing together
              </button>
            ) : (
              <>
                <button type="button" className={styles.primary} onClick={onNewRound}>
                  {confirmNew ? (fivesNow ? 'Tap again to start over from 0' : 'Tap again to end this round') : fivesNow ? 'New game' : 'New round'}
                </button>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => {
                    setMenuOpen(false);
                    table.openConnect();
                  }}
                >
                  Play with friends
                </button>
              </>
            )}
            <div className={styles.menuRow}>
              <span id="dom-tally" className={styles.menuLabel}>{fivesNow ? 'Show games won' : 'Show tally'}</span>
              <Switch checked={showTally} onChange={setShowTally} labelledBy="dom-tally" />
            </div>
            {showTally && !together && (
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

      <section className={styles.opponents} aria-label={together ? 'Other players' : 'Opponents'}>
        {others.map((seat) => {
          const hand = game.hands[seat];
          const turn = game.phase === 'play' && game.turn === seat;
          return (
            <div key={seat} className={styles.opponent} data-turn={turn || undefined}>
              <div className={styles.avatar}>
                <SeatCharacter seat={seat} eyes={turn ? 'open' : 'rest'} size={44} deck={people?.[seat]?.deck} />
              </div>
              <div className={styles.oppText}>
                <span className={styles.oppName}>{label(seat)}</span>
                <span className={styles.oppCount}>
                  <span className={styles.backs} aria-hidden="true">
                    {hand.slice(0, 7).map((_, k) => <DominoBack key={k} size={9} color={backColor} />)}
                  </span>
                  {hand.length} {hand.length === 1 ? 'tile' : 'tiles'}
                </span>
                {fives && <span className={styles.points}><strong>{game.scores[seat]}</strong> points</span>}
              </div>
            </div>
          );
        })}
      </section>

      <p className={styles.status} role="status">{status}</p>

      <div ref={tableRef} className={styles.table} data-mode={settings.mode}>
        <div
          ref={lineRef}
          className={styles.line}
          role="img"
          aria-label={
            ends
              ? `Line of play, ${onTable} ${onTable === 1 ? 'tile' : 'tiles'}${game.spinner !== null ? ' round a spinner' : ''}. Open ends: ${openList(game).map((o) => o.value).join(', ')}`
              : 'The table is empty'
          }
        >
          {!ends && myTurn && (
            <button
              type="button"
              className={styles.target}
              data-choosable={selected !== null || undefined}
              disabled={selected === null}
              aria-label="Start here: play the first tile"
              style={{ width: START_SPOT.w, height: START_SPOT.h, transform: `translate(${START_SPOT.x}px, ${START_SPOT.y}px)` }}
              onClick={() => selected !== null && playTile(selected, 'right')}
            >
              Start here
            </button>
          )}
          <div
            className={styles.zoom}
            style={{ width: box.width / layout.scale, height: box.height / layout.scale, transform: `scale(${layout.scale})` }}
          >
          {layout.items.map((item) => {
            if (item.kind === 'end') {
              const can = choosable.includes(item.end);
              return (
                <button
                  key={item.end}
                  type="button"
                  className={styles.target}
                  data-choosable={can || undefined}
                  disabled={!can}
                  aria-label={`Play on the ${END_WORD[item.end]} end, ${item.value}${gain(item.end) ? `, scores ${gain(item.end)}` : ''}`}
                  style={{ width: layout.target, height: layout.target, transform: `translate(${item.x}px, ${item.y}px)` }}
                  onClick={() => selected !== null && playTile(selected, item.end)}
                >
                  {item.value}
                  {gain(item.end) > 0 && <span className={styles.gain} aria-hidden="true">+{gain(item.end)}</span>}
                </button>
              );
            }
            const key = tileKey(item.a, item.b);
            return (
              <div
                key={key}
                className={styles.placed}
                data-fresh={!seen.current.has(key) || undefined}
                style={{ transform: `translate(${item.x - 2}px, ${item.y - 2}px)` }}
              >
                <Domino a={item.a} b={item.b} size={layout.size} vertical={item.vertical} />
              </div>
            );
          })}
          </div>
        </div>
        {fives && (
          <div className={styles.fivesInfo}>
            <span>You: <strong>{game.scores[me]}</strong> points</span>
            {ends && <span>Ends make {endsTotal(game.line, game.up, game.down)}</span>}
          </div>
        )}
        {pop && (
          <div key={pop.id} className={styles.pop} aria-hidden="true">+{pop.points}</div>
        )}
        <div className={styles.boneyard} role="img" aria-label={`Boneyard, ${game.boneyard.length} left`}>
          {game.boneyard.length > 0 && <DominoBack size={14} color={backColor} />}
          {game.boneyard.length > 1 && <DominoBack size={14} color={backColor} />}
          <span>Boneyard<br />{game.boneyard.length} left</span>
        </div>
      </div>

      <section className={styles.hand} aria-label="Your tiles">
        {game.hands[me].map((t, index) => {
          const fits = fitting.has(index);
          return (
            <button
              key={tileId(t)}
              type="button"
              className={styles.handTile}
              data-fits={(myTurn && fits) || undefined}
              data-dim={(myTurn && !fits) || undefined}
              data-selected={selected === index || undefined}
              data-shaking={shaking === index || undefined}
              data-dragging={drag?.index === index || undefined}
              style={drag?.index === index ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
              data-silent
              aria-label={`${tileName(t)}${myTurn ? (fits ? ', fits' : ", doesn't fit") : ''}`}
              aria-pressed={selected === index}
              onClick={() => onTile(index)}
              onPointerDown={(e) => onTileDown(e, index)}
            >
              <Domino a={t.a} b={t.b} size={handSize} vertical glow={myTurn && fits} />
            </button>
          );
        })}
      </section>

      <footer className={styles.bottomBar}>
        <button
          type="button"
          className={styles.primary}
          disabled={!myTurn || (!mustDraw(game) && !mustPass(game))}
          onClick={onDraw}
        >
          {mustPass(game) && myTurn ? 'Pass' : 'Draw'}
        </button>
        <button type="button" className={styles.secondary} onClick={() => setMenuOpen(true)}>Menu</button>
      </footer>

      {rulesOpen && (
        <Overlay labelledBy="dom-rules">
          <h2 id="dom-rules" className={styles.overlayTitle}>How to play</h2>
          <ul className={styles.rules}>
            <li>28 tiles, 0 to 6. With two opponents everyone draws 5; with one, 7. The rest are the boneyard.</li>
            <li>Whoever holds the highest double plays it first, then turns go around.</li>
            <li>On your turn, play a tile whose number matches one of the two open ends. Doubles go crosswise.</li>
            <li>If nothing fits, tap Draw: you take tiles from the boneyard until one fits. If the boneyard is empty, you pass.</li>
            <li>The first to play their last tile wins the round. If nobody can move, the lowest total of pips wins.</li>
          </ul>
          <h3 className={styles.rulesHeading}>All Fives</h3>
          <ul className={styles.rules}>
            <li>Played the same way, with points. After each tile, add up the two open ends. A double at an end counts both halves.</li>
            <li>If they make 5, 10, 15, 20 or more in fives, you score that many points.</li>
            <li>Going out scores the pips left in everyone else's tiles, rounded to the nearest 5.</li>
            <li>An opening double is the spinner. Once both its sides have a tile, its top and bottom open too, so four ends can count.</li>
            <li>The first to {FIVES_TARGET} points wins the game. Choose Draw or All Fives in the menu.</li>
          </ul>
          <h3 className={styles.rulesHeading}>With friends</h3>
          <ul className={styles.rules}>
            <li>Up to three can play, each with their own tiles on their own phone. Tap Play with friends in the menu, make a room, and send its code. A computer can fill the third seat.</li>
            <li>Whoever made the room chooses Draw or All Fives.</li>
          </ul>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={() => setRulesOpen(false)} autoFocus>Got it</button>
          </div>
        </Overlay>
      )}

      {showEnd && game.result && table.card === null && (
        <Overlay labelledBy="dom-end">
          {game.result.winner === me ? (
            <div className={styles.cheer}><SeatCharacter seat={me} eyes="happy" wave size={96} /></div>
          ) : game.result.winner === null ? (
            <SeatCharacter seat={me} eyes="sleepy" size={90} />
          ) : (
            <div className={styles.bob}><SeatCharacter seat={game.result.winner} eyes="happy" size={90} deck={people?.[game.result.winner]?.deck} /></div>
          )}
          <h2 id="dom-end" className={styles.overlayTitle}>{endTitle(game, name, who, me)}</h2>
          <p className={styles.overlaySub}>
            {game.result.gameOver && game.result.bonus === 0 ? '' : pipsLine(game, who, me)}
            {game.result.bonus > 0 && ` ${capitalize(who(game.result.winner!))} ${game.result.winner === me ? 'score' : 'scores'} ${game.result.bonus} for them.`}
          </p>
          {fives && (
            <div className={styles.chips}>
              {game.hands.map((_, seat) => (
                <span key={seat} className={styles.chip}>{label(seat)} {game.scores[seat]}</span>
              ))}
            </div>
          )}
          {showTally && (!fives || game.result.gameOver) && (
            <>
              {fives && <p className={styles.overlaySub}>Games won</p>}
              <div className={styles.chips}>
                {game.hands.map((_, seat) => (
                  <span key={seat} className={styles.chip}>{label(seat)} {game.tally[seat]}</span>
                ))}
              </div>
            </>
          )}
          {guest ? (
            <>
              <p className={styles.overlaySub} role="status">
                Waiting for {host} to start the next {game.result.gameOver ? 'game' : 'round'}…
              </p>
              <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
            </>
          ) : (
            <>
              <div className={styles.overlayButtons}>
                <button type="button" className={styles.primary} onClick={() => startRound(tableCount)} autoFocus>
                  {game.result.gameOver ? 'New game' : 'Next round'}
                </button>
                {!together && <a className={styles.secondary} href="#/">Home</a>}
              </div>
              {together && <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>}
            </>
          )}
        </Overlay>
      )}

      <TableCards table={table} gameId="dominoes" title="Dominoes" label={label} />
    </main>
  );
}

/** Tells finished rounds apart (a friend's phone reads a new result object with every message). */
function resultKey(game: DominoesState): string | null {
  return game.result ? JSON.stringify([game.result, game.tally, game.scores]) : null;
}

function endTitle(game: DominoesState, name: string, who: (seat: number) => string, me: number): string {
  const { winner, blocked, gameOver } = game.result!;
  if (gameOver && winner !== null) {
    return winner === me ? `You reached ${FIVES_TARGET}, ${name}! You win the game` : `${capitalize(who(winner))} reached ${FIVES_TARGET} and wins the game`;
  }
  if (winner === null) return "Nobody can play, and it's a tie";
  if (blocked) return winner === me ? `Nobody can play. You win, ${name}!` : `Nobody can play. ${capitalize(who(winner))} wins`;
  return winner === me ? `You went out first, ${name}!` : `${capitalize(who(winner))} went out first`;
}

/** "The black cat had 9 left, the orange cat 14." Everyone but the winner; on a blocked round, everyone. */
function pipsLine(game: DominoesState, who: (seat: number) => string, me: number): string {
  const { winner, blocked, pips } = game.result!;
  // You first, then round the table
  const order = game.hands.map((_, k) => (me + k) % game.hands.length);
  const seats = order.filter((seat) => blocked || seat !== winner);
  const parts = seats.map((seat, i) => {
    const name = seat === me ? (i === 0 ? 'You' : 'you') : i === 0 ? capitalize(who(seat)) : who(seat);
    return i === 0 ? `${name} had ${pips[seat]} left` : `${name} ${pips[seat]}`;
  });
  return `${parts.join(', ')}.`;
}

/** All Fives: "Play it on the right end to score 10" while a tile is picked up, if it can score. */
function scoreHint(game: DominoesState, index: number, ends: End[]): string | null {
  if (game.mode !== 'fives' || game.line.length === 0) return null;
  const scoring = ends.map((end) => ({ end, points: scoreOf(game, index, end) })).filter((x) => x.points > 0);
  if (scoring.length === 0) return null;
  if (ends.length === 1) return `Tap the glowing end to play it and score ${scoring[0].points}`;
  if (scoring.length === 2 && scoring[0].points === scoring[1].points) return `Either end scores ${scoring[0].points}`;
  const best = scoring.reduce((a, b) => (b.points > a.points ? b : a));
  return `Play it on the ${END_WORD[best.end]} end to score ${best.points}`;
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
