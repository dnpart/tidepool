import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Card } from '../../cards/Card';
import { CardBack } from '../../cards/CardBack';
import { cardId, cardName, type Card as CardData } from '../../cards/deck';
import { capitalize, DECKS, restingEyes } from '../../decks/decks';
import { DeckCreature } from '../../decks/DeckCreature';
import { useDeck } from '../../decks/useDeck';
import { BackButton } from '../../screens/BackButton';
import { Segmented } from '../../settings/controls';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion, useTheme } from '../../theme/ThemeProvider';
import { TableCards } from '../../together/TableCards';
import { useTable } from '../../together/useTable';
import { SeatCharacter } from '../seats';
import { chooseMove, nextDelay, PACE_NAMES, type Pace } from './ai';
import { canPlay, deal, isStalemate, pilesFor, play, stalemateFlip, type SpeedMove, type SpeedState } from './rules';
import { readAsk, readView, sendView, shownAhead, type Arrival, type SpeedAsk, type SpeedView } from './table';
import styles from './Speed.module.css';

const PACE_KEY = 'tidepool.speed';
const STALEMATE_PAUSE_MS = 1500;
const CENTER_W = 80;
const HAND_W = 64;
const OCTO_CARD_W = 34;
const SIDE_W = 44;
const FAN_TILT = [-7, -3.5, 0, 3.5, 7];
const FAN_DROP = [8, 2, 0, 2, 8];
/** Each number of the 3-2-1 before a race with a friend starts or carries on. */
const COUNT_MS = 700;
/** A play the host hasn't answered in this long is taken back. */
const ASK_TIMEOUT_MS = 3000;

function loadPace(): Pace {
  try {
    const pace = JSON.parse(localStorage.getItem(PACE_KEY) ?? '{}').pace;
    return pace === 'normal' || pace === 'quick' ? pace : 'gentle';
  } catch {
    return 'gentle';
  }
}

function savePace(pace: Pace) {
  try {
    localStorage.setItem(PACE_KEY, JSON.stringify({ pace }));
  } catch {
    // not saved; the game still works
  }
}

/** A friend's play shown ahead of the host's answer. */
interface Pending {
  n: number;
  card: string;
  pile: 0 | 1;
  at: number;
}

interface Held {
  slot: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

export function SpeedScreen() {
  const { settings } = useSettings();
  const { octo: octoColor } = useTheme();
  // The opponent: the octopus, or the Diamonds fox in the Fox + Owl deck
  const deck = useDeck();
  const rival = DECKS[deck].names.opponent;
  const reduced = useReducedMotion();

  const [hostGame, setGame] = useState<SpeedState>(() => deal());
  const [pace, setPace] = useState<Pace>(loadPace);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [arrivals, setArrivals] = useState<[Arrival, Arrival]>(['side', 'side']);
  const [held, setHeld] = useState<Held | null>(null);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);
  const [octoPlaying, setOctoPlaying] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  /** With a friend: 3, 2, 1 before the race starts or carries on (0 while racing). */
  const [count, setCount] = useState(0);
  const [flips, setFlips] = useState(0);
  /** With a friend: who tapped Play again, by seat. */
  const [again, setAgain] = useState<[boolean, boolean]>([false, false]);
  const [stamp, setStamp] = useState(0);
  /** A friend's phone: what the host sent last, and its own plays shown ahead of the host's answers. */
  const [view, setView] = useState<SpeedView | null>(null);
  const [pending, setPending] = useState<Pending[]>([]);

  const gameRef = useRef(hostGame);
  gameRef.current = hostGame;
  const plannedRef = useRef<SpeedMove | null>(null);
  const heldRef = useRef<Held | null>(null);
  const pileRefs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  /** The host: cards played by each seat, and its answers to the friend's plays. */
  const playsRef = useRef<[number, number]>([0, 0]);
  const answersRef = useRef<[number, boolean][]>([]);
  const askNo = useRef(0);
  const pendingRef = useRef<Pending[]>([]);
  pendingRef.current = pending;

  // --- racing a friend on their phone (useTable, two seats): the host's phone runs the race and decides close calls ---
  const fresh = (game: SpeedState) => {
    setGame(game);
    gameRef.current = game;
    setArrivals(['side', 'side']);
    setShowEnd(false);
    setAgain([false, false]);
    playsRef.current = [0, 0];
  };
  const table = useTable<SpeedView, SpeedAsk>({
    gameId: 'speed',
    maxSeats: 2,
    me: { name: settings.name.trim() || displayName(settings), deck: settings.deck },
    seatsNow: 2,
    viewFor: (seat) =>
      sendView(gameRef.current, seat, { count, flipping, flips, arrivals, plays: playsRef.current, answers: answersRef.current, again }),
    deps: [hostGame, count, flipping, flips, arrivals, again],
    stamp,
    readView: (raw, seats) => readView(raw, seats),
    readAsk,
    menuOrRules: menuOpen || paused,
    onView: (next) => {
      const prev = viewRef.current;
      // The friend played or the side piles flipped
      if (prev && next.plays[1] > prev.plays[1]) {
        playSound('flip');
        setOctoPlaying(true);
        setTimeout(() => setOctoPlaying(false), 600);
      }
      if (prev && next.flips > prev.flips) playSound('whoosh');
      // The host's answers to this phone's plays: a card that didn't count slides back with a shake
      const answered = new Map(next.answers);
      for (const p of pendingRef.current) {
        if (answered.get(p.n) === false) {
          const slot = next.game.you.hand.findIndex((c) => c && cardId(c) === p.card);
          if (slot >= 0) reject(slot);
        }
      }
      setPending((list) => list.filter((p) => !answered.has(p.n) && Date.now() - p.at < ASK_TIMEOUT_MS));
      if (!next.game.winner) setShowEnd(false);
      viewRef.current = next;
      setView(next);
    },
    onAsk: (seat, ask) => {
      if (seat !== 1) return;
      if (ask.k === 'again') return setAgain((a) => [a[0], true]);
      const g = gameRef.current;
      const slot = g.octo.hand.findIndex((c) => c && cardId(c) === ask.card);
      const next = runningRef.current && slot >= 0 ? play(g, 'octo', { slot, pile: ask.pile }) : null;
      answersRef.current = [...answersRef.current.slice(-7), [ask.n, !!next]];
      setStamp((n) => n + 1);
      if (!next) return;
      setGame(next);
      gameRef.current = next;
      playsRef.current = [playsRef.current[0], playsRef.current[1] + 1];
      setArrivals((a) => (ask.pile === 0 ? ['octo', a[1]] : [a[0], 'octo']));
      setOctoPlaying(true);
      setTimeout(() => setOctoPlaying(false), 600);
      playSound('flip');
    },
    onSeats: () => {
      fresh(deal());
      answersRef.current = [];
    },
    onEnd: () => {
      fresh(deal());
      setStarted(false);
      setCount(0);
      setView(null);
      viewRef.current = null;
      setPending([]);
    },
  });
  const viewRef = useRef<SpeedView | null>(null);
  const together = table.role !== null;
  const guest = table.role === 'guest';
  const friend = table.info?.seats[guest ? 0 : 1] ?? null;
  /** What this phone shows: its own race, or on a friend's phone the host's, with its own plays shown ahead. */
  const game = guest && view ? pending.reduce((g, p) => shownAhead(g, p.card, p.pile), view.game) : hostGame;
  const shownArrivals = guest && view ? pending.reduce<[Arrival, Arrival]>((a, p) => (p.pile === 0 ? ['you', a[1]] : [a[0], 'you']), view.arrivals) : arrivals;
  const counting = guest ? (view?.count ?? 0) : count;
  const stalled = guest ? !!view?.flipping : flipping;
  const startedNow = together || started;

  const shownRef = useRef(game);
  shownRef.current = game;
  const guestRef = useRef(guest);
  guestRef.current = guest;
  const askRef = useRef(table.ask);
  askRef.current = table.ask;

  const running = startedNow && !paused && !menuOpen && !game.winner && (!together || (!table.held && counting === 0));
  const runningRef = useRef(running);
  runningRef.current = running;

  // The host counts 3-2-1 whenever the race starts or carries on after a pause or a lost link
  const free = table.role === 'host' && !table.held && !hostGame.winner;
  useEffect(() => {
    if (free) setCount(3);
  }, [free]);
  useEffect(() => {
    if (count <= 0) return;
    const t = setTimeout(() => setCount((c) => c - 1), COUNT_MS);
    return () => clearTimeout(t);
  }, [count]);

  // Both tapped Play again: a new race
  useEffect(() => {
    if (table.role !== 'host' || !again[0] || !again[1]) return;
    fresh(deal());
    playSound('whoosh');
  }, [again, table.role]);

  // A play the host never answered (the link dropped, say) comes back to the hand
  useEffect(() => {
    if (!pending.length) return;
    const t = setTimeout(() => setPending((list) => list.filter((p) => Date.now() - p.at < ASK_TIMEOUT_MS)), ASK_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [pending]);

  // Pause when the app goes to the background
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && setPaused(true);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // --- the octopus: plays a random legal card on each paced tick ---
  useEffect(() => {
    if (!running || together) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      plannedRef.current = chooseMove(gameRef.current);
      timer = setTimeout(() => {
        const current = gameRef.current;
        const planned = plannedRef.current;
        const move = planned && canPlay(current, 'octo', planned) ? planned : chooseMove(current);
        plannedRef.current = null;
        const next = move && play(current, 'octo', move);
        if (move && next) {
          setGame(next);
          setArrivals((a) => (move.pile === 0 ? ['octo', a[1]] : [a[0], 'octo']));
          setOctoPlaying(true);
          setTimeout(() => setOctoPlaying(false), 600);
          playSound('flip');
        }
        schedule();
      }, nextDelay(pace));
    };
    schedule();
    return () => {
      clearTimeout(timer);
      plannedRef.current = null;
    };
  }, [running, pace, together]);

  // --- stalemate: after a short pause, both side piles flip onto the center (the host's phone decides) ---
  const stuck = running && !guest && isStalemate(hostGame);
  useEffect(() => {
    if (!stuck) return;
    setFlipping(true);
    const t = setTimeout(() => {
      setFlipping(false);
      const { state } = stalemateFlip(gameRef.current);
      setGame(state);
      gameRef.current = state;
      setArrivals(['side', 'side']);
      setFlips((n) => n + 1);
      playSound('whoosh');
    }, STALEMATE_PAUSE_MS);
    return () => {
      clearTimeout(t);
      setFlipping(false);
    };
  }, [stuck, hostGame]);

  // --- the end ---
  useEffect(() => {
    if (!game.winner) return;
    const t = setTimeout(() => {
      setShowEnd(true);
      playSound(game.winner === 'you' ? 'win' : 'foundation');
    }, reduced ? 100 : 500);
    return () => clearTimeout(t);
  }, [game.winner, reduced]);

  // --- your plays ---
  const playYours = useCallback((move: SpeedMove): boolean => {
    if (guestRef.current) {
      // Shown on the pile at once; the host says whether it got there first
      const shown = shownRef.current;
      const card = shown.you.hand[move.slot];
      if (!card || !canPlay(shown, 'you', move)) return false;
      const n = ++askNo.current;
      setPending((list) => [...list, { n, card: cardId(card), pile: move.pile, at: Date.now() }]);
      askRef.current({ k: 'play', n, card: cardId(card), pile: move.pile });
      playSound('land');
      return true;
    }
    const current = gameRef.current;
    const next = play(current, 'you', move);
    if (!next) return false;
    gameRef.current = next;
    if (together) playsRef.current = [playsRef.current[0] + 1, playsRef.current[1]];
    // You beat the octopus if your card took the pile it was about to play on
    const planned = plannedRef.current;
    const beatOcto = !!planned && planned.pile === move.pile && !canPlay(next, 'octo', planned);
    setGame(next);
    setArrivals((a) => (move.pile === 0 ? ['you', a[1]] : [a[0], 'you']));
    playSound(beatOcto ? 'speedFast' : 'land');
    return true;
    // reads refs only (together only changes when a friend joins or leaves)
  }, [together]);

  const reject = (slot: number) => {
    playSound('invalid');
    setShakeSlot(slot);
    setTimeout(() => setShakeSlot(null), 320);
  };

  const tapSlot = (slot: number) => {
    const piles = pilesFor(shownRef.current, 'you', slot);
    if (!piles.length || !playYours({ slot, pile: piles[0] })) reject(slot);
  };

  const pileUnder = (x: number, y: number): 0 | 1 | null => {
    for (const pile of [0, 1] as const) {
      const r = pileRefs[pile].current?.getBoundingClientRect();
      // a little forgiving around each pile
      if (r && x > r.left - 24 && x < r.right + 24 && y > r.top - 30 && y < r.bottom + 30) return pile;
    }
    return null;
  };

  const onPointerDown = (e: ReactPointerEvent, slot: number) => {
    if (!running || e.button > 0 || !shownRef.current.you.hand[slot]) return;
    const h: Held = { slot, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, moved: false };
    heldRef.current = h;
    setHeld(h);

    const onMove = (ev: PointerEvent) => {
      const cur = heldRef.current;
      if (!cur) return;
      const dx = ev.clientX - cur.startX;
      const dy = ev.clientY - cur.startY;
      const next = { ...cur, dx, dy, moved: cur.moved || Math.hypot(dx, dy) > 6 };
      heldRef.current = next;
      setHeld(next);
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const cur = heldRef.current;
      heldRef.current = null;
      setHeld(null);
      if (!cur || ev.type === 'pointercancel') return;
      if (!cur.moved) return tapSlot(cur.slot);
      const pile = pileUnder(ev.clientX, ev.clientY);
      if (pile === null || !playYours({ slot: cur.slot, pile })) reject(cur.slot);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const glowing = useMemo(
    () => (held && running ? pilesFor(game, 'you', held.slot) : []),
    [held, running, game],
  );

  const newGame = () => {
    fresh(deal());
    setPaused(false);
    setMenuOpen(false);
    setStarted(true);
    playSound('whoosh');
  };

  const changePace = (p: Pace) => {
    setPace(p);
    savePace(p);
  };

  const name = displayName(settings);
  const dimmed = startedNow && (paused || menuOpen);
  const octoHand = game.octo.hand.filter(Boolean).length;
  /** Who you race: the deck's racer, or your friend (their name, their deck's racer). */
  const rivalName = friend?.name ?? `the ${rival}`;
  const Rival = capitalize(rivalName);
  const tappedAgain = guest ? !!view?.again[0] : again[0];
  const theyTappedAgain = guest ? !!view?.again[1] : again[1];

  return (
    <main className={styles.screen} data-reduced={reduced}>
      <header className={styles.topBar}>
        <BackButton />
        <h1 className={styles.title}>Speed</h1>
        <span className={styles.paceTag}>{together ? 'With a friend' : PACE_NAMES[pace]}</span>
      </header>

      <div
        className={styles.table}
        data-mode={settings.mode}
        data-dim={dimmed || undefined}
        // While dimmed the table can't be touched or read out; React 18 needs inert as a string
        {...(dimmed ? { inert: '' } : {})}
      >
        <section className={styles.opponent} aria-label={Rival}>
          <div className={styles.avatar} data-playing={octoPlaying || undefined}>
            {friend ? (
              <SeatCharacter seat={1} eyes={octoPlaying ? 'open' : 'happy'} size={56} deck={friend.deck} />
            ) : (
              <DeckCreature
                sea={{ kind: 'octopus', color: octoColor, eyes: octoPlaying ? 'open' : 'happy' }}
                arctic={{ kind: 'fox', suit: 'diamonds', eyes: octoPlaying ? 'open' : 'happy' }}
                garden={{ team: 'racer', eyes: octoPlaying ? 'open' : restingEyes(deck) }}
                size={56}
              />
            )}
          </div>
          {friend && <span className={styles.count}>{friend.name}</span>}
          <div className={styles.octoFan} aria-label={`${Rival} holds ${octoHand} cards`} role="img">
            {game.octo.hand.map((card, i) =>
              card ? (
                <CardBack key={i} width={OCTO_CARD_W} className={styles.octoCard} style={{ rotate: `${FAN_TILT[i] * 1.4}deg` }} />
              ) : (
                <span key={i} className={styles.octoGap} />
              ),
            )}
          </div>
          <span className={styles.count}>{game.octo.draw.length} to draw</span>
        </section>

        <section className={styles.middle} aria-label="Center piles">
          <SidePile cards={game.side[0]} />
          {([0, 1] as const).map((pile) => (
            <div
              key={pile}
              ref={pileRefs[pile]}
              className={styles.center}
              data-glow={glowing.includes(pile) || undefined}
              style={{ width: CENTER_W, height: CENTER_W * 1.4 }}
            >
              <CenterPile cards={game.center[pile]} arrival={shownArrivals[pile]} pile={pile} />
            </div>
          ))}
          <SidePile cards={game.side[1]} />
          {stalled && <p className={styles.flipNote} role="status">No moves. Flipping new cards…</p>}
        </section>

        <section className={styles.yours} aria-label="Your hand">
          <div className={styles.hand}>
            {game.you.hand.map((card, slot) => {
              const isHeld = held?.slot === slot && held.moved;
              if (!card) return <div key={`empty-${slot}`} className={styles.emptySlot} style={{ width: HAND_W, height: HAND_W * 1.4 }} />;
              return (
                <div
                  key={cardId(card)}
                  className={styles.handCard}
                  role="button"
                  tabIndex={0}
                  aria-label={cardName(card)}
                  data-held={isHeld || undefined}
                  data-shaking={shakeSlot === slot || undefined}
                  style={{
                    transform: isHeld
                      ? `translate(${held!.dx}px, ${held!.dy}px) scale(1.06)`
                      : `translateY(${FAN_DROP[slot]}px) rotate(${FAN_TILT[slot]}deg)`,
                  }}
                  onPointerDown={(e) => onPointerDown(e, slot)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && running && (e.preventDefault(), tapSlot(slot))}
                >
                  <Card card={card} width={HAND_W} />
                </div>
              );
            })}
          </div>
          <span className={styles.count}>{game.you.draw.length} to draw</span>
        </section>
      </div>

      <footer className={styles.bottomBar}>
        <button type="button" className={styles.pause} onClick={() => setPaused((p) => !p)} disabled={!startedNow || !!game.winner}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        <button type="button" className={styles.menuButton} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          Menu
        </button>
      </footer>

      {menuOpen && (
        <>
          <div className={styles.scrim} onClick={() => setMenuOpen(false)} />
          <div className={`panel ${styles.menu}`} role="dialog" aria-label="Speed menu">
            {together ? (
              <>
                <p className={styles.friendNote}>Racing {friend?.name ?? 'your friend'}. The race waits while this menu is open.</p>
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
              </>
            ) : (
              <>
                <span id="speed-pace" className={styles.menuLabel}>{capitalize(rival)} pace</span>
                <Segmented<Pace>
                  labelledBy="speed-pace"
                  value={pace}
                  onChange={changePace}
                  options={(['gentle', 'normal', 'quick'] as const).map((p) => ({ value: p, label: PACE_NAMES[p] }))}
                />
                <button type="button" className={styles.primary} onClick={newGame}>New game</button>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => {
                    setMenuOpen(false);
                    table.openConnect();
                  }}
                >
                  Race a friend on their phone
                </button>
              </>
            )}
          </div>
        </>
      )}

      {!startedNow && table.connecting === false && (
        <Overlay labelledBy="speed-start">
          <DeckCreature
            sea={{ kind: 'octopus', color: octoColor, eyes: 'open', wave: true }}
            arctic={{ kind: 'fox', suit: 'diamonds', wave: true }}
            garden={{ team: 'racer', eyes: 'open', wave: true }}
            size={96}
            className={styles.bob}
          />
          <h2 id="speed-start" className={styles.overlayTitle}>Ready for a race, {name}?</h2>
          <p className={styles.overlaySub}>
            Play cards one higher or lower than a center card. King and Ace connect. Pace: {PACE_NAMES[pace]}.
          </p>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={() => setStarted(true)} autoFocus>Start</button>
          </div>
          <button type="button" className={styles.textButton} onClick={table.openConnect}>Race a friend on their phone</button>
        </Overlay>
      )}

      {together && counting > 0 && table.card === null && !paused && !menuOpen && (
        <div className={styles.countdown} role="status" aria-label={`Starting in ${counting}`}>
          <span key={counting}>{counting}</span>
        </div>
      )}

      {startedNow && paused && !game.winner && !menuOpen && (
        <Overlay labelledBy="speed-paused">
          {friend ? (
            <SeatCharacter seat={1} eyes="sleepy" size={90} deck={friend.deck} />
          ) : (
            <DeckCreature
              sea={{ kind: 'octopus', color: octoColor, eyes: 'sleepy' }}
              arctic={{ kind: 'fox', suit: 'diamonds', eyes: 'sleepy' }}
              garden={{ team: 'racer', eyes: 'sleepy' }}
              size={90}
            />
          )}
          <h2 id="speed-paused" className={styles.overlayTitle}>Paused</h2>
          <p className={styles.overlaySub}>{Rival} is waiting for you.</p>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={() => setPaused(false)} autoFocus>Resume</button>
          </div>
        </Overlay>
      )}

      {showEnd && game.winner && table.card === null && (
        <Overlay labelledBy="speed-end">
          {friend ? (
            <SeatCharacter seat={1} eyes={game.winner === 'you' ? 'happy' : 'open'} wave size={100} deck={friend.deck} />
          ) : game.winner === 'you' ? (
            <DeckCreature
              sea={{ kind: 'octopus', color: octoColor, eyes: 'happy', wave: true }}
              arctic={{ kind: 'fox', suit: 'diamonds', eyes: 'happy', wave: true }}
              garden={{ team: 'racer', eyes: 'happy', wave: true }}
              size={100}
              className={styles.clap}
            />
          ) : (
            <DeckCreature
              sea={{ kind: 'octopus', color: octoColor, eyes: 'open', wave: true }}
              arctic={{ kind: 'fox', suit: 'diamonds', wave: true }}
              garden={{ team: 'racer', eyes: 'open', wave: true }}
              size={100}
              className={styles.bob}
            />
          )}
          <h2 id="speed-end" className={styles.overlayTitle}>
            {game.winner === 'you' ? `You won, ${name}` : `${Rival} won this one`}
          </h2>
          {together ? (
            <>
              <p className={styles.overlaySub} role="status">
                {tappedAgain
                  ? `Waiting for ${friend?.name ?? 'your friend'} to tap Play again…`
                  : theyTappedAgain
                    ? `${friend?.name ?? 'Your friend'} wants another race.`
                    : 'Another race starts once you both tap Play again.'}
              </p>
              <div className={styles.overlayButtons}>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={tappedAgain}
                  onClick={() => (guest ? table.ask({ k: 'again' }) : setAgain((a) => [true, a[1]]))}
                  autoFocus
                >
                  Play again
                </button>
              </div>
              <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
            </>
          ) : (
            <div className={styles.overlayButtons}>
              <button type="button" className={styles.primary} onClick={newGame} autoFocus>Play again</button>
              <a className={styles.secondary} href="#/">Home</a>
            </div>
          )}
        </Overlay>
      )}

      <TableCards table={table} gameId="speed" title="Speed" label={(seat) => (seat === table.mySeat ? 'You' : (table.info?.seats[seat]?.name ?? 'Friend'))} />
    </main>
  );
}

function Overlay({ children, labelledBy }: { children: React.ReactNode; labelledBy?: string }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.overlayCard} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}

function SidePile({ cards }: { cards: CardData[] }) {
  return (
    <div className={styles.side} aria-label={`Side pile, ${cards.length} cards`} role="img">
      {cards.length > 0 ? (
        <>
          {cards.length > 1 && <CardBack width={SIDE_W} className={styles.sideUnder} />}
          <CardBack width={SIDE_W} />
        </>
      ) : (
        <div className={styles.sideEmpty} style={{ width: SIDE_W, height: SIDE_W * 1.4 }} />
      )}
      <span className={styles.sideCount}>{cards.length}</span>
    </div>
  );
}

function CenterPile({ cards, arrival, pile }: { cards: CardData[]; arrival: Arrival; pile: 0 | 1 }) {
  const topCard = cards[cards.length - 1];
  const under = cards[cards.length - 2];
  return (
    <>
      {under && <Card card={under} width={CENTER_W} className={styles.centerCard} />}
      {topCard && (
        <div
          key={cardId(topCard)}
          className={styles.centerCard}
          data-arrival={arrival}
          data-pile={pile}
          aria-label={`Center pile ${pile + 1}: ${cardName(topCard)}`}
        >
          <Card card={topCard} width={CENTER_W} />
        </div>
      )}
    </>
  );
}
