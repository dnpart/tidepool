import { useEffect, useMemo, useRef, useState } from 'react';
import type { Eyes } from '../../art/Creature';
import { Card } from '../../cards/Card';
import { BACKS, CardBack } from '../../cards/CardBack';
import { cardId, cardName, type Card as CardData, type Rank } from '../../cards/deck';
import { capitalize, DECKS } from '../../decks/decks';
import { useCardBack, useDeck } from '../../decks/useDeck';
import buttons from '../../screens/Buttons.module.css';
import { BackButton } from '../../screens/BackButton';
import { Segmented, Switch } from '../../settings/controls';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { andList, Overlay, TableCards } from '../../together/TableCards';
import { useTable } from '../../together/useTable';
import { SeatCharacter, seatLabel, seatWho } from '../seats';
import {
  actingSeat,
  call,
  claimText,
  computerMove,
  lastPlay,
  letGo,
  MAX_PLAY,
  newGame,
  nextGame,
  pileSize,
  play,
  provenFib,
  rankPlural,
  resetTally,
  type FishyState,
  type LastEvent,
  type Opponents,
  viewFor,
  EMPTY_TALLY,
} from './rules';
import { loadSaved, save } from './storage';
import { readAsk, readView, sendView, type FishyAsk, type FishyView } from './table';
import styles from './Fishy.module.css';

/** How long an opponent thinks before playing, and before answering a claim. */
const THINK_MS = 900;
const ASK_MS = 650;
/** How long called cards stay turned over, and when the verdict bubbles appear. */
const REVEAL_MS = 2000;
const VERDICT_MS = 650;
const BUBBLE_MS = 1800;

const HAND_CARD = 62;
const PILE_CARD = 70;
const REVEAL_CARD = 62;

type CallEvent = Extract<LastEvent, { kind: 'call' }>;
/** Who sits in a seat, for the middle of a sentence: "you", "Pip" or "the octopus". */
type Who = (seat: number) => string;

const LET_GO_LINES = ['Okay…', 'I believe you', 'Hmm, fine', 'Go on then'];

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** "a 7", "an Ace", "two 7s", "all four Queens": how many of a rank a caller had. */
function howMany(count: number, rank: Rank): string {
  if (count === 4) return `all four ${rankPlural(rank)}`;
  if (count > 1) return lower(claimText(count, rank));
  const one = claimText(1, rank).slice(4); // "Ace", "7"
  return `${rank === 1 || rank === 8 ? 'an' : 'a'} ${one}`;
}

/** "The octopus was fibbing! You pick up 12 cards." for the status line while called cards are turned over. */
function verdictText(e: CallEvent, knew: number, who: Who): string {
  const Who = (seat: number) => capitalize(who(seat));
  const cards = `${e.size} ${e.size === 1 ? 'card' : 'cards'}`;
  const picker = who(e.pickedUp) === 'you' ? 'You pick up' : `${Who(e.pickedUp)} picks up`;
  const lead = e.lie
    ? who(e.player) === 'you' ? 'You were fibbing!' : `${Who(e.player)} was fibbing!`
    : who(e.player) === 'you' ? 'Your cards were true!' : 'It was true!';
  const why = knew > 0 ? ` ${Who(e.caller)} had ${howMany(knew, e.rank)}.` : '';
  return `${lead}${why} ${picker} ${cards}.`;
}

interface Bubble {
  text: string;
  id: number;
  loud?: boolean;
}

export function FishyScreen() {
  const { settings } = useSettings();
  const names = DECKS[useDeck()].names;
  const reduced = useReducedMotion();
  const backColor = BACKS[useCardBack()].bg;
  const saved = useMemo(() => loadSaved(), []);

  const [game, setGame] = useState<FishyState>(() => saved?.game ?? newGame(2));
  const [opponents, setOpponents] = useState<Opponents>(() => saved?.opponents ?? 2);
  const [showTally, setShowTally] = useState(() => saved?.showTally ?? false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [bubbles, setBubbles] = useState<Record<number, Bubble>>({});
  const [moods, setMoods] = useState<Record<number, Eyes>>({});
  /** A call being shown: the cards turned over, then who was right. */
  const [reveal, setReveal] = useState<{ event: CallEvent; verdict: boolean; knew: number } | null>(null);
  const [showEnd, setShowEnd] = useState(() => game.phase === 'done');
  /** Plays and answers made, so friends' phones can tell each one apart (two let-gos in a row look the same). */
  const [stamp, setStamp] = useState(0);
  /** A friend's phone asked to play or answer and is waiting for the host. */
  const [asked, setAsked] = useState(false);

  const gameRef = useRef(game);
  gameRef.current = game;
  const bubbleId = useRef(0);
  /** The last call's sure thing ("I had three 7s!"), sent to friends' phones with the game. */
  const knewRef = useRef(0);
  /** The host's count last heard on a friend's phone (null before the first). */
  const heardStamp = useRef<number | null>(null);
  const lastWinner = useRef(game.winner);

  const name = displayName(settings);
  const seats = game.hands.length;
  const slow = (ms: number) => (reduced ? ms / 2 : ms);

  // --- playing with friends on other phones (useTable): the host referees and deals, each phone sees its own cards ---
  const freshUi = () => {
    setSelected([]);
    setBubbles({});
    setMoods({});
    setReveal(null);
    setShowEnd(false);
    setAsked(false);
    lastWinner.current = null;
  };
  const table = useTable<FishyView, FishyAsk>({
    gameId: 'fishy',
    me: { name: settings.name.trim() || name, deck: settings.deck },
    seatsNow: game.hands.length,
    viewFor: (seat) => sendView(gameRef.current, seat, knewRef.current),
    deps: [game],
    stamp,
    readView,
    readAsk,
    menuOrRules: menuOpen || rulesOpen,
    onView: ({ game: next, knew }, info, you) => {
      const prevStamp = heardStamp.current;
      heardStamp.current = info.stamp;
      if (next.plays === 0 && next.last === null && gameRef.current.plays > 0) freshUi();
      if (prevStamp !== null && info.stamp !== prevStamp && next.last) {
        effectsOf(next.last, knew, (s) => whoAt(s, you, info.seats));
      }
      if (next.winner === null) {
        lastWinner.current = null;
        setShowEnd(false);
      }
      setAsked(false);
      // A card played is gone from the hand, so it's no longer picked
      setSelected((sel) => sel.filter((id) => next.hands[you].some((c) => cardId(c) === id)));
      setGame(next);
    },
    onAsk: (seat, ask) => {
      const g = gameRef.current;
      if (ask.k === 'play') {
        if (g.phase === 'play' && g.turn === seat) apply(play(g, ask.ids));
      } else if (g.phase === 'call' && g.asking === seat) {
        apply(ask.k === 'call' ? call(g) : letGo(g));
      }
    },
    onSeats: (n) => {
      setGame(newGame((n - 1) as Opponents, { tally: EMPTY_TALLY }));
      freshUi();
    },
    onEnd: () => {
      // Back to the game against the computer, as it was saved
      const back = loadSaved();
      setGame(back?.game ?? newGame(opponents));
      heardStamp.current = null;
      freshUi();
      setShowEnd(back?.game.phase === 'done');
      lastWinner.current = back?.game.winner ?? null;
    },
  });
  const together = table.role !== null;
  const guest = table.role === 'guest';
  /** This phone's seat: 0 against the computer and for the host; a friend's phone sits where the host put it. */
  const me = together ? table.mySeat : 0;
  const people = table.info?.seats;
  const held = menuOpen || rulesOpen || table.held;
  /** Seats the computer plays (on the host, or alone). */
  const isComputer = (seat: number) => (together ? people?.[seat] === null : seat !== 0);
  function whoAt(seat: number, mine: number, at: typeof people): string {
    if (seat === mine) return 'you';
    return at?.[seat]?.name ?? seatWho(names, seat);
  }
  const who: Who = (seat) => whoAt(seat, me, people);
  const Who = (seat: number) => capitalize(who(seat));
  const label = (seat: number) => (seat === me ? 'You' : (people?.[seat]?.name ?? seatLabel(names, seat)));

  // --- autosave (the game against the computer only; a game with friends lives on the host's phone) ---
  useEffect(() => {
    if (!together) save({ game, opponents, showTally });
  }, [game, opponents, showTally, together]);

  // A friend's ask the host didn't take up (it came as the game paused, say): the buttons wake again
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => setAsked(false), 3000);
    return () => clearTimeout(t);
  }, [asked]);

  const say = (seat: number, text: string, loud = false) => {
    const id = ++bubbleId.current;
    setBubbles((b) => ({ ...b, [seat]: { text, id, loud } }));
    setTimeout(() => setBubbles((b) => (b[seat]?.id === id ? (({ [seat]: _, ...rest }) => rest)(b) : b)), slow(BUBBLE_MS));
  };

  /** The speech bubbles and sounds for what just happened (here, or on the host's phone). */
  function effectsOf(e: LastEvent, knew: number, whoNow: Who) {
    if (e.kind === 'play') {
      say(e.seat, `${claimText(e.count, e.rank)}!`);
      playSound('flip');
    } else if (e.kind === 'letGo') {
      if (whoNow(e.seat) !== 'you') say(e.seat, LET_GO_LINES[Math.floor(Math.random() * LET_GO_LINES.length)]);
    } else {
      say(e.caller, 'Fishy!', true);
      playSound('blub');
      setReveal({ event: e, verdict: false, knew });
    }
  }

  /** Moves the game on (on the host's phone, or alone), with the speech bubbles and sounds for what just happened. */
  const apply = (next: FishyState | null) => {
    if (!next) return;
    const before = gameRef.current;
    const e = next.last;
    // A computer that held enough of the rank to know it was a fib says so at the verdict
    knewRef.current = e?.kind === 'call' && isComputer(e.caller) && before.phase === 'call' ? provenFib(viewFor(before, e.caller)) : 0;
    setSelected([]);
    setGame(next);
    setStamp((n) => n + 1);
    if (e) effectsOf(e, knewRef.current, who);
  };

  // --- a call: the cards turn over, then the verdict, then the pile goes to whoever picks it up ---
  useEffect(() => {
    if (!reveal) return;
    const e = reveal.event;
    if (!reveal.verdict) {
      const t = setTimeout(() => {
        setReveal({ ...reveal, verdict: true });
        if (e.lie) {
          if (e.player !== me) say(e.player, 'Oops…');
          if (e.caller !== me) say(e.caller, reveal.knew > 0 ? `I had ${howMany(reveal.knew, e.rank)}!` : 'Ha! Caught you', true);
          playSound('boop');
        } else {
          if (e.player !== me) say(e.player, 'All true!', true);
          if (e.caller !== me) say(e.caller, 'Oh no…');
        }
        setMoods({ [e.player]: e.lie ? 'sleepy' : 'happy', [e.caller]: e.lie ? 'happy' : 'sleepy' });
      }, slow(VERDICT_MS));
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setReveal(null);
      setMoods({});
      playSound('whoosh');
    }, slow(REVEAL_MS - VERDICT_MS));
    return () => clearTimeout(t);
    // say and slow only read refs and settings
  }, [reveal]);

  // --- the computers: think, then play or answer the claim (people play from their own phones) ---
  useEffect(() => {
    if (guest || held || reveal || game.phase === 'done') return;
    const seat = actingSeat(game);
    if (seat === null || !isComputer(seat)) return;
    const t = setTimeout(() => apply(computerMove(gameRef.current)), slow(game.phase === 'play' ? THINK_MS : ASK_MS));
    return () => clearTimeout(t);
    // apply only reads refs and the deck's names
  }, [game, held, reveal, reduced, guest, people]);

  // --- the end of a game: a sound, then the end card once the last play has settled ---
  useEffect(() => {
    if (game.winner === null || game.winner === lastWinner.current || reveal) return;
    lastWinner.current = game.winner;
    const won = game.winner === me;
    const t = setTimeout(() => {
      if (won) playSound('win');
      setShowEnd(true);
    }, slow(700));
    return () => clearTimeout(t);
  }, [game.winner, reveal, reduced, me]);

  // --- your cards ---
  const myTurn = game.phase === 'play' && game.turn === me && !held && !reveal && !asked;
  const myCall = game.phase === 'call' && game.asking === me && !held && !reveal && !asked;

  /** Your play or answer: made here, or asked of the host from a friend's phone. */
  const act = (ask: FishyAsk) => {
    if (!guest) {
      const g = gameRef.current;
      return apply(ask.k === 'play' ? play(g, ask.ids) : ask.k === 'call' ? call(g) : letGo(g));
    }
    setAsked(true);
    table.ask(ask);
  };

  const toggle = (id: string) => {
    if (!myTurn) return;
    if (selected.includes(id)) return setSelected(selected.filter((s) => s !== id));
    if (selected.length >= MAX_PLAY) {
      setShake(id);
      playSound('invalid');
      setTimeout(() => setShake((s) => (s === id ? null : s)), 400);
      return;
    }
    setSelected([...selected, id]);
  };

  // --- the menu ---
  const startGame = (count: Opponents, fresh: FishyState) => {
    setGame(fresh);
    if (!together) setOpponents(count);
    freshUi();
  };

  const changeOpponents = (value: string) => {
    const count: Opponents = value === '1' ? 1 : value === '3' ? 3 : 2;
    setOpponents(count);
    // Before anyone has played, the new table is dealt at once; mid-game it waits for the next game
    if (game.plays === 0 && game.phase === 'play') {
      startGame(count, newGame(count, { starter: game.starter, tally: game.tally }));
    }
  };

  const onNewGame = () => {
    if (game.phase !== 'done' && game.plays > 0 && !confirmNew) return setConfirmNew(true);
    startGame(opponents, nextGame(gameRef.current, opponents));
    setConfirmNew(false);
    setMenuOpen(false);
    playSound('whoosh');
  };

  // --- what the status line says ---
  const claim = game.phase === 'call' ? lastPlay(game) : null;
  let status: string;
  if (reveal) status = reveal.verdict ? verdictText(reveal.event, reveal.knew, who) : `${Who(reveal.event.caller)} called it!`;
  else if (game.phase === 'done') status = 'Game over';
  else if (claim && game.asking === me) {
    status = `${Who(claim.seat)} says ${lower(claimText(claim.cards.length, claim.rank))}. Call it, or let it go?`;
  } else if (claim) {
    status = claim.seat === me ? 'Will anyone call it?' : `${Who(game.asking!)} is deciding…`;
  } else if (game.turn === me) {
    status = selected.length
      ? `They'll go down as ${rankPlural(game.due)}, whatever they are`
      : `Your turn: ${rankPlural(game.due)} are due. Pick 1 to 4 cards`;
  } else status = `${Who(game.turn)} is thinking…`;

  // While called cards are turned over, the pile is still shown until it goes to whoever picks it up
  const size = reveal ? reveal.event.size : pileSize(game);
  const shownClaim = reveal
    ? { count: reveal.event.cards.length, rank: reveal.event.rank }
    : claim && { count: claim.cards.length, rank: claim.rank };
  const pending = !together && game.phase !== 'done' && game.plays > 0 && opponents !== seats - 1;
  const hand = game.hands[me];
  /** Everyone else, going round the table from your left, the order plays and calls go in. */
  const others = Array.from({ length: seats - 1 }, (_, k) => (me + 1 + k) % seats);
  const host = people?.[0]?.name ?? 'your friend';
  const eyesFor = (seat: number): Eyes | 'rest' => moods[seat] ?? (actingSeat(game) === seat && !reveal ? 'open' : 'rest');

  return (
    <main className={styles.screen} data-reduced={reduced}>
      <header className={styles.topBar}>
        <BackButton />
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Fishy</h1>
          {showTally && (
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
            {together ? (
              <>
                <p className={styles.menuNote}>
                  Playing with {andList(others.filter((s) => people?.[s]).map((s) => label(s))) || 'friends'}. The game waits while this menu is open.
                </p>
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
                <span id="fishy-opponents" className={styles.menuLabel}>Opponents</span>
                <Segmented
                  options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: '3', label: 'Three' }]}
                  value={String(opponents)}
                  onChange={changeOpponents}
                  labelledBy="fishy-opponents"
                />
                {pending && <span className={styles.menuNote}>Starts with the next game</span>}
                <button type="button" className={styles.primary} onClick={onNewGame}>
                  {confirmNew ? 'Tap again to end this game' : 'New game'}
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
              <span id="fishy-tally" className={styles.menuLabel}>Show tally</span>
              <Switch checked={showTally} onChange={setShowTally} labelledBy="fishy-tally" />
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
          const cards = game.hands[seat];
          const person = people?.[seat];
          const bubble = bubbles[seat];
          return (
            <div key={seat} className={styles.opponent} data-turn={actingSeat(game) === seat || undefined}>
              <div className={styles.avatar}>
                <SeatCharacter seat={seat} eyes={eyesFor(seat)} size={44} deck={person?.deck} />
              </div>
              {person && <span className={styles.oppName} aria-hidden="true">{person.name}</span>}
              <span className={styles.oppCount}>
                <span className={styles.miniFan} aria-hidden="true" style={{ ['--back' as string]: backColor }}>
                  <span /><span /><span />
                </span>
                {cards.length}
                <span className={styles.hidden}> {cards.length === 1 ? 'card' : 'cards'}, {label(seat)}</span>
              </span>
              {bubble && (
                <span key={bubble.id} className={styles.bubble} data-loud={bubble.loud || undefined} aria-hidden="true">
                  {bubble.text}
                </span>
              )}
            </div>
          );
        })}
      </section>

      <div className={styles.table}>
        <div className={styles.pileArea}>
          <div className={styles.pile} aria-label={size ? `Pile of ${size} ${size === 1 ? 'card' : 'cards'}` : 'Empty pile'} role="img">
            {size === 0 && <div className={styles.emptyPile} />}
            {Array.from({ length: Math.min(4, Math.ceil(size / 3)) }, (_, k) => (
              <CardBack key={k} width={PILE_CARD} className={styles.pileCard} style={{ transform: `translate(${k * 2}px, ${-k * 2}px) rotate(${(k % 2 ? 4 : -3)}deg)` }} />
            ))}
            {reveal && (
              <div className={styles.revealed} data-lie={reveal.verdict ? reveal.event.lie : undefined}>
                {reveal.event.cards.map((c, k) => (
                  <Card key={cardId(c)} card={c} width={REVEAL_CARD} className={styles.revealCard} style={{ ['--k' as string]: k - (reveal.event.cards.length - 1) / 2 }} />
                ))}
              </div>
            )}
          </div>
          <div className={styles.pileText}>
            <span className={styles.pileCount}>{size ? `${size} ${size === 1 ? 'card' : 'cards'}` : 'Empty'}</span>
            {shownClaim ? (
              <span className={styles.due}>Claimed: {lower(claimText(shownClaim.count, shownClaim.rank))}</span>
            ) : (
              <span className={styles.due}>Now: {rankPlural(game.due)}</span>
            )}
            {game.aside.length > 0 && <span className={styles.aside}>{game.aside.length} set aside</span>}
          </div>
        </div>
        {bubbles[me] && (
          <span key={bubbles[me].id} className={`${styles.bubble} ${styles.myBubble}`} data-loud={bubbles[me].loud || undefined} aria-hidden="true">
            {bubbles[me].text}
          </span>
        )}
      </div>

      <p className={styles.status} role="status">{status}</p>

      <div className={styles.handArea}>
        <div className={styles.hand} role="group" aria-label={`Your cards, ${hand.length}`}>
          {hand.map((c: CardData) => {
            const id = cardId(c);
            const lifted = selected.includes(id);
            return (
              <button
                key={id}
                type="button"
                className={styles.handCard}
                data-lifted={lifted || undefined}
                data-due={(myTurn && c.rank === game.due) || undefined}
                data-shake={shake === id || undefined}
                aria-pressed={lifted}
                aria-disabled={!myTurn}
                aria-label={cardName(c)}
                data-silent
                onClick={() => {
                  if (myTurn) playSound('tap');
                  toggle(id);
                }}
              >
                <Card card={c} width={HAND_CARD} />
              </button>
            );
          })}
        </div>
      </div>

      <footer className={styles.bottomBar}>
        {myCall ? (
          <>
            <button type="button" className={styles.primary} data-silent onClick={() => act({ k: 'call' })}>Fishy!</button>
            <button type="button" className={styles.secondary} onClick={() => act({ k: 'letGo' })}>Let it go</button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={styles.primary}
              data-silent
              disabled={!myTurn || selected.length === 0}
              onClick={() => act({ k: 'play', ids: selected })}
            >
              {myTurn && selected.length ? `Play ${lower(claimText(selected.length, game.due))}` : 'Play'}
            </button>
            <button type="button" className={styles.secondary} onClick={() => setMenuOpen(true)}>Menu</button>
          </>
        )}
      </footer>

      {rulesOpen && (
        <Overlay labelledBy="fishy-rules">
          <h2 id="fishy-rules" className={styles.overlayTitle}>How to play</h2>
          <ul className={styles.rules}>
            <li>Get rid of all your cards by putting them face down on the pile, 1 to 4 at a time.</li>
            <li>The pile goes up in order: Aces, 2s, 3s and on to Kings, then Aces again. Whatever you put down, you say it's the rank that's due: "Two 7s".</li>
            <li>You can fib! Put down any cards you like. Everyone sees how many, so the number is always true. The rank might not be.</li>
            <li>After each play, everyone else in turn can call "Fishy!" or let it go.</li>
            <li>A call turns the cards over. If they were a fib, the player picks up the whole pile. If they were true, the caller does.</li>
            <li>Get rid of your last card without being caught to win.</li>
            <li>With two players, 18 cards are set aside unseen, so nobody knows where every card is.</li>
            <li>Play with friends (in the menu): up to four phones, each holding its own cards. Empty seats can be computer players.</li>
          </ul>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={() => setRulesOpen(false)} autoFocus>Got it</button>
          </div>
        </Overlay>
      )}

      {showEnd && game.winner !== null && table.card === null && (
        <Overlay labelledBy="fishy-end">
          <div className={styles.bob}>
            <SeatCharacter seat={game.winner} eyes="happy" wave={game.winner === me} size={90} deck={people?.[game.winner]?.deck} />
          </div>
          <h2 id="fishy-end" className={styles.overlayTitle}>
            {game.winner === me
              ? `You got rid of every card, ${name}!`
              : `${Who(game.winner)} played ${people?.[game.winner] ? 'their' : 'its'} last card`}
          </h2>
          <p className={styles.overlaySub}>{endLine(game, who)}</p>
          {showTally && (
            <div className={styles.chips}>
              {game.hands.map((_, seat) => (
                <span key={seat} className={styles.chip}>{label(seat)} {game.tally[seat]}</span>
              ))}
            </div>
          )}
          {guest ? (
            <>
              <p className={styles.overlaySub} role="status">Waiting for {host} to start the next game…</p>
              <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
            </>
          ) : together ? (
            <>
              <div className={styles.overlayButtons}>
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => startGame(opponents, nextGame(gameRef.current))}
                  autoFocus
                >
                  Play again
                </button>
              </div>
              <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
            </>
          ) : (
            <div className={styles.overlayButtons}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => startGame(opponents, nextGame(gameRef.current, opponents))}
                autoFocus
              >
                Play again
              </button>
              <a className={styles.secondary} href="#/">Home</a>
            </div>
          )}
        </Overlay>
      )}

      <TableCards table={table} gameId="fishy" title="Fishy" label={label} />
    </main>
  );
}

/** "You had 5 cards left, the octopus 3." Everyone but the winner. */
function endLine(game: FishyState, who: Who): string {
  const others = game.hands.map((h, seat) => ({ seat, left: h.length })).filter(({ seat }) => seat !== game.winner);
  const parts = others.map(({ seat, left }, i) =>
    i === 0 ? `${capitalize(who(seat))} had ${left} ${left === 1 ? 'card' : 'cards'} left` : `${who(seat)} ${left}`,
  );
  return `${parts.join(', ')}.`;
}
