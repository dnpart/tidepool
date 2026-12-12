// Tide Swap (PLAN.md "Game 10: Tide Swap"): Solo, a run of levels won by making pearls from the clam shells each one
// starts with, Versus against the deck's racer, and Versus against a friend on another phone (PLAN.md "Racing on two
// phones": each phone runs its own columns; useFriendGame carries pebbles, pauses and the result). The rules run in rules.ts and
// the opponent in ai.ts; this screen keeps time for each side (useTankLoop), hands pebbles between them, and shows what
// happened with sounds, words and animation. Built from the shared falling-block parts in games/falling/.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { capitalize, DECKS } from '../../decks/decks';
import { useDeck } from '../../decks/useDeck';
import buttons from '../../screens/Buttons.module.css';
import { BackButton } from '../../screens/BackButton';
import { useSettings } from '../../settings/SettingsContext';
import { displayName } from '../../settings/settings';
import { play as playSound } from '../../sound/sfx';
import { useReducedMotion } from '../../theme/ThemeProvider';
import { GreeterFace, RacerFace } from '../falling/Faces';
import { Friend, FRIEND_NAMES } from '../falling/Friend';
import { FriendCards } from '../falling/FriendCards';
import shared from '../falling/Falling.module.css';
import { Incoming } from '../falling/Incoming';
import { ModePicker } from '../falling/ModePicker';
import { Overlay } from '../falling/Overlay';
import { PACE_NAMES } from '../falling/speed';
import { usePauseWhenHidden } from '../falling/usePlayKeys';
import { FLICK_PX, isDownward } from '../falling/useTankGestures';
import { useFriendGame } from '../falling/useFriendGame';
import { roundOfMatch } from '../../together/race';
import { useTankLoop } from '../falling/useTankLoop';
import { chooseSwaps } from './ai';
import { Tide, TIDE_MS } from './Tide';
import { Board, boardHeight, boardWidth, MiniBoard, NEXT_H, NextRow, PEEK, type Effect, type Geometry } from './Board';
import {
  COLS,
  exchange,
  fall,
  HEIGHT,
  isPal,
  level,
  pearlsFor,
  newTank,
  resolve,
  soloFallMs,
  swap,
  versusFallMs,
  type Item,
  type Landing,
  type Pace,
  type Tank,
} from './rules';
import { load, save, type Mode, type SavedTideSwap } from './storage';
import styles from './TideSwap.module.css';

const END_MS = 700;
/** The opponent's thinking time when a drop comes, and the time between its taps. */
const OPPONENT: Record<Pace, { think: number; press: number }> = {
  gentle: { think: 1100, press: 450 },
  steady: { think: 650, press: 300 },
  quick: { think: 350, press: 170 },
};
const SIDE_W = 108;
const SIDE_GAP = 10;
/** Room above the columns (Score and Best, or "pebbles coming", then the Next boxes) and below them (the swap buttons). */
const LINE_H = 26;
const ABOVE = LINE_H + NEXT_H + 6;
const BELOW = 62;
const MINI_CELL = 20;
const EFFECT_MS = 800;
/** The tide going out: long enough for it to come and go, and the last piece's wash. */
const WASH_MS = TIDE_MS + 300;
/** A Solo level's card waits for the tide to go out. */
const CLEARED_MS = TIDE_MS + 400;
/** Milliseconds a slot once you flick the drop down (it glides the rest of the way and lands). */
const HURRY_MS = 50;
/** Moving this far sideways starts a drag. */
const DRAG_START_PX = 10;

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
const commas = (n: number) => n.toLocaleString('en-US');
const pebbles = (n: number) => `${n} ${n === 1 ? 'pebble' : 'pebbles'}`;
const PEBBLE = <Friend kind="pebble" cx={0} cy={0} size={30} />;

/** What the friend's phone needs to draw your columns. */
interface SwapSnap {
  stacks: Tank['stacks'];
  incoming: number;
  busy: boolean;
}

/**
 * Solo starts at level 1 (the second tank is unused); both sides of Versus share a seed, so they get the same drops
 * (with a friend, the host's seed, and `race`: the same starting columns to clear).
 */
function makeTanks(mode: Mode, seed = randomSeed(), race = false): [Tank, Tank] {
  return mode === 'solo' ? [newTank({ seed, stage: 1 }), newTank({ seed })] : [newTank({ seed, race }), newTank({ seed, race })];
}

/** A race with a friend is a match: best of three rounds. */
const BEST_OF = 3;

/**
 * Slots and columns from the room there is: slots as tall as the height allows, columns as wide as the width allows,
 * but neither more than a third bigger than the other (Solo has room for wider columns; Versus for taller slots).
 */
function fitGeometry(width: number, height: number, versus: boolean): Geometry {
  const gap = versus ? 6 : 10;
  const byWidth = (width - (COLS - 1) * gap) / COLS;
  const byHeight = (height - ABOVE - BELOW - PEEK) / HEIGHT;
  const cell = Math.floor(Math.max(28, Math.min(byHeight, byWidth * 1.35, 72)));
  const colW = Math.floor(Math.max(28, Math.min(byWidth, cell * 1.3)));
  return { cell, colW, gap };
}

const itemsIn = (t: Tank) => t.stacks.reduce((n, s) => n + s.length, 0);

/** What a landing takes away, for the board to show leaving. */
function effectFor(stackBefore: readonly Item[], l: Landing, key: number): Effect | null {
  const slot = stackBefore.length;
  if (l.result === 'match') {
    return { key, col: l.col, kind: 'match', items: [{ slot: slot - 1, item: l.item }, { slot, item: l.item }], center: slot };
  }
  if (l.result === 'clam') {
    const bottom = stackBefore.lastIndexOf('bottom');
    const items = stackBefore.slice(bottom).map((item, i) => ({ slot: bottom + i, item }));
    return { key, col: l.col, kind: 'clam', items: [...items, { slot, item: 'top' }], center: (bottom + slot) / 2 };
  }
  if (l.result === 'melt') return { key, col: l.col, kind: 'melt', items: [{ slot, item: 'top' }], center: slot };
  return null;
}

export function TideSwapScreen() {
  const { settings } = useSettings();
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  /** The tide at the end of a Solo level: how many slots high it comes. */
  const [tide, setTide] = useState<{ key: number; slots: number } | null>(null);
  const name = displayName(settings);
  const rival = DECKS[useDeck()].names.opponent;

  const [saved, setSaved] = useState<SavedTideSwap>(load);
  const pace = saved.pace;

  const [first] = useState(() => makeTanks(saved.mode));
  const [tank, setTank] = useState<Tank>(first[0]);
  const [opp, setOpp] = useState<Tank>(first[1]);
  const [ids, setIds] = useState([0, 1, 2, 3]);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [showEnd, setShowEnd] = useState(false);
  const [newBest, setNewBest] = useState(false);
  const [status, setStatus] = useState('');
  const [shout, setShout] = useState<{ text: string; id: number } | null>(null);
  const [effects, setEffects] = useState<Effect[]>([]);
  /** Flicked down (or Space / Down arrow): the drop falls fast until it has landed, like Drop in the other games. */
  const [hurry, setHurry] = useState(false);
  const [oppBusy, setOppBusy] = useState(false);
  const [geo, setGeo] = useState<Geometry>({ cell: 48, colW: 56, gap: 10 });

  const tankRef = useRef(tank);
  tankRef.current = tank;
  const oppRef = useRef(opp);
  oppRef.current = opp;
  const effectKey = useRef(0);
  const seconds = useRef(0);
  const areaRef = useRef<HTMLDivElement>(null);

  const friendGame = useFriendGame<SwapSnap>({
    gameId: 'tideswap',
    pace,
    bestOf: BEST_OF,
    menuOrRules: menuOpen || rulesOpen,
    onGo: (seed) => reset(true, 'versus', undefined, seed, true),
    onStart: () => reset(false, 'versus'),
    onLeft: () => reset(false, saved.mode),
    onSnapshot: (snap, secs, role) => {
      const next: Tank = { ...oppRef.current, stacks: snap.stacks, incoming: snap.incoming };
      oppRef.current = next;
      setOpp(next);
      setOppBusy(snap.busy);
      // The host's clock sets the speed for both
      if (role === 'guest') seconds.current = secs;
    },
    onPebbles: (n, from) => {
      const t = tankRef.current;
      const next = { ...t, incoming: t.incoming + n };
      tankRef.current = next;
      setTank(next);
      setStatus(`${from} sent ${pebbles(n)}`);
      playSound('whoosh');
    },
  });
  const { race, rs, friend } = friendGame;
  const mode: Mode = friendGame.active ? 'versus' : saved.mode;
  const versus = mode === 'versus';
  /** The other side, in words: the friend's name or "the octopus". */
  const them = friend ? friend.name : `the ${rival}`;
  const Them = friend ? friend.name : `The ${rival}`;
  const themShort = friend ? friend.name : capitalize(rival);
  const tally = rs ? rs.wins : saved.tally;

  const youLost = rs ? rs.loser === 'me' : tank.phase === 'over';
  const oppLost = rs ? rs.loser === 'them' : versus && opp.phase === 'over';
  const over = youLost || oppLost;
  /** Solo: this level's pearls are made, and the level card is coming. */
  const cleared = !rs && tank.phase === 'cleared';
  /** With a friend: your columns are clear (the round is yours, unless theirs were first). */
  const raceCleared = !!rs && tank.phase === 'cleared';
  const busy = friendGame.busy;
  const running = rs ? friendGame.running : started && !paused && !busy && !over && !cleared;
  const dimmed = rs ? rs.stage === 'playing' && (!!rs.paused || !rs.linked || busy) : started && (paused || menuOpen || rulesOpen);
  const target = pearlsFor(level(tank));
  const idleStatus = rs?.waiting === 'filled'
    ? 'A column is full…'
    : rs?.waiting === 'cleared'
      ? 'All clear!'
      : rs && rs.stage !== 'playing'
        ? `Playing with ${them}`
        : rs ? 'Clear every friend and shell from your columns first to win the round'
        : versus ? 'First to overflow a column loses' : `Close ${target} clams to make ${target} pearls`;
  /** Solo: the best level before this run, to tell whether this one beat it. */
  const bestBefore = useRef(saved.bestLevel);

  const update = (next: SavedTideSwap) => {
    setSaved(next);
    save(next);
  };

  // --- fit the columns to the space they have (beside the side column in Versus) ---
  useLayoutEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const fit = () => setGeo(fitGeometry(el.clientWidth - (versus ? SIDE_W + SIDE_GAP : 0), el.clientHeight, versus));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [versus]);

  // Pause when the app goes to the background (with a friend, both phones pause)
  const dispatchRace = race.dispatch;
  usePauseWhenHidden(useCallback(() => {
    setPaused(true);
    dispatchRace({ kind: 'pause', away: true });
  }, [dispatchRace]));

  // Versus speeds up with playing time (pauses don't count)
  useEffect(() => {
    if (!running || !versus) return;
    const t = setInterval(() => { seconds.current += 1; }, 1000);
    return () => clearInterval(t);
  }, [running, versus]);

  const fallMs = useCallback(
    () => (hurry ? HURRY_MS : versus ? versusFallMs(rs ? rs.pace : pace, seconds.current) : soloFallMs(level(tankRef.current))),
    [hurry, versus, pace, rs?.pace],
  );

  // A hurried drop ends once it has landed (the next one falls at the usual speed), or when play stops
  useEffect(() => {
    if (!running || tank.phase !== 'falling') setHurry(false);
  }, [running, tank.phase, tank.dealt]);
  /** Sends the drop now falling straight down, as the Drop button does in Bubble Pals and Coral Stack. */
  const dropNow = useCallback(() => {
    if (tankRef.current.phase === 'falling') setHurry(true);
  }, []);

  /** Pebbles either side has sent go into the other's waiting row (with a friend, off to their phone). */
  const passPebbles = useCallback(() => {
    if (rs) {
      const t = tankRef.current;
      if (!t.outgoing) return;
      const next = { ...t, outgoing: 0 };
      tankRef.current = next;
      setTank(next);
      dispatchRace({ kind: 'send', pebbles: t.outgoing });
      return;
    }
    const a = tankRef.current, b = oppRef.current;
    if (!a.outgoing && !b.outgoing) return;
    const [a2, b2] = exchange(a, b);
    tankRef.current = a2;
    oppRef.current = b2;
    setTank(a2);
    setOpp(b2);
    if (b.outgoing) {
      setStatus(`The ${rival} sent ${pebbles(b.outgoing)}`);
      playSound('whoosh');
    }
  }, [rival, rs, dispatchRace]);

  /** Your side moves on, with the sounds, words and animation for what just happened. */
  const apply = useCallback((next: Tank) => {
    const prev = tankRef.current;
    if (next === prev) return;
    tankRef.current = next;
    setTank(next);
    const e = next.last;
    if (!e) return;
    if (e.kind === 'swap') {
      setIds((cur) => {
        const out = [...cur];
        [out[e.at], out[e.at + 1]] = [out[e.at + 1], out[e.at]];
        return out;
      });
    } else if (e.kind === 'land') {
      const added: Effect[] = [];
      for (const l of e.landings) {
        const fx = effectFor(prev.stacks[l.col], l, ++effectKey.current);
        if (fx) added.push(fx);
      }
      if (added.length) {
        setEffects((cur) => [...cur, ...added]);
        const keys = new Set(added.map((a) => a.key));
        setTimeout(() => setEffects((cur) => cur.filter((x) => !keys.has(x.key))), EFFECT_MS);
      }
      const of = (r: Landing['result']) => e.landings.filter((l) => l.result === r);
      const clams = of('clam'), matches = of('match').filter((l) => isPal(l.item));
      const pebblePairs = of('match').filter((l) => l.item === 'pebble'), melts = of('melt'), stacked = of('stack');
      const shellPairs = of('match').filter((l) => l.item === 'bottom');
      const points = e.landings.reduce((n, l) => n + l.points, 0);
      if (clams.length) {
        const inside = clams.reduce((n, l) => n + l.inside, 0);
        const progress = next.stage !== null && next.pearls < pearlsFor(next.stage)
          ? ` Pearl ${next.pearls} of ${pearlsFor(next.stage)}.` : '';
        setStatus(inside
          ? `Clam closed with ${inside} ${inside === 1 ? 'friend' : 'friends'} inside! +${commas(points)}${progress}`
          : `Clam closed! +${commas(points)}${progress}`);
        setShout({ text: 'Clam closed!', id: effectKey.current });
        playSound('foundation');
      } else if (matches.length) {
        const kind = matches[0].item;
        setStatus(matches.length > 1
          ? `Two pairs swam away! +${points}`
          : `The ${isPal(kind) ? FRIEND_NAMES[kind][1] : 'friends'} swam away. +${points}`);
        if (matches.length > 1) setShout({ text: 'Two pairs!', id: effectKey.current });
        playSound('pop', matches.length > 1 ? 2 ** (2 / 12) : 1);
      } else if (shellPairs.length) {
        setStatus(next.stage !== null
          ? 'Two bottom shells washed away. No pearl for those'
          : 'Two bottom shells washed away');
        playSound('pop', 0.85);
      } else if (pebblePairs.length) {
        setStatus('Two pebbles crumbled away');
        playSound('pop', 0.75);
      } else if (melts.length) {
        setStatus('The top shell melted: it needs a bottom shell below it');
        playSound('invalid');
      } else if (stacked.length) {
        playSound(stacked.some((l) => l.item === 'pebble') ? 'thunk' : 'land');
      }
    } else if (e.kind === 'cleared') {
      // The tide goes out with whatever is left
      const washed: Effect[] = e.washed.flatMap((stack, col) => stack.length
        ? [{ key: ++effectKey.current, col, kind: 'wash' as const, items: stack.map((item, slot) => ({ slot, item })), center: 0 }]
        : []);
      if (washed.length && !reducedRef.current) {
        // The water comes up to just over the tallest stack left (and at least a third of the way)
        const tallest = Math.max(...e.washed.map((s) => s.length));
        setTide({ key: effectKey.current, slots: Math.max(tallest + 0.6, HEIGHT / 3) });
        setTimeout(() => setTide(null), WASH_MS);
      }
      if (washed.length) {
        setEffects((cur) => [...cur, ...washed]);
        const keys = new Set(washed.map((w) => w.key));
        setTimeout(() => setEffects((cur) => cur.filter((x) => !keys.has(x.key))), WASH_MS);
      }
      const lvl = level(next);
      if (next.race) {
        setStatus(e.left
          ? `All clear! The tide took ${e.left === 1 ? 'the last pebble' : `the last ${e.left} pebbles`}`
          : 'All clear!');
        setShout({ text: 'All clear!', id: ++effectKey.current });
        playSound('foundation');
      } else if (e.left === 0) {
        setStatus(`Spotless! Level ${lvl} cleared with nothing left. Tidy bonus +${commas(e.bonus)}`);
        setShout({ text: 'Spotless!', id: ++effectKey.current });
        playSound('foundation');
      } else {
        const pieces = `${e.left} ${e.left === 1 ? 'piece' : 'pieces'}`;
        setStatus(e.bonus
          ? `Level ${lvl} cleared! The tide took ${pieces}. Tidy bonus +${commas(e.bonus)}`
          : `Level ${lvl} cleared! The tide took ${pieces}`);
        setShout({ text: 'Level cleared!', id: ++effectKey.current });
        playSound('wave');
      }
    } else if (e.kind === 'settled') {
      const words = [
        versus && e.sent ? `${capitalize(pebbles(e.sent))} for ${them}!` : '',
        e.cancelled ? `You cancelled ${pebbles(e.cancelled)}.` : '',
        e.pebbles ? `${capitalize(pebbles(e.pebbles))} coming down.` : '',
      ].filter(Boolean);
      if (words.length) setStatus(words.join(' '));
      if (versus && e.sent) playSound('whoosh');
      if (versus) passPebbles();
    }
  }, [versus, them, passPebbles]);

  /** The opponent's side moves on: quietly, apart from passing pebbles. */
  const applyOpp = useCallback((next: Tank) => {
    if (next === oppRef.current) return;
    oppRef.current = next;
    setOpp(next);
    const e = next.last;
    if (e?.kind === 'land' && (e.landings.some((l) => l.result === 'clam') || e.landings.filter((l) => l.result === 'match').length > 1)) {
      setOppBusy(true);
    }
    if (e?.kind === 'settled') {
      setOppBusy(false);
      passPebbles();
    }
  }, [passPebbles]);

  useTankLoop({ tank, tankRef, apply, running, fallMs, reduced, fall, resolve, restartKey: hurry });
  useTankLoop({
    tank: opp,
    tankRef: oppRef,
    apply: applyOpp,
    running: running && versus && !rs,
    fallMs: () => versusFallMs(pace, seconds.current),
    reduced,
    fall,
    resolve,
  });

  // --- the opponent: picks an order for its stacks when a drop comes, then taps its swaps ---
  useEffect(() => {
    if (!running || !versus || rs || opp.phase !== 'falling') return;
    const timing = OPPONENT[pace];
    const taps = chooseSwaps(oppRef.current, pace);
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const t = oppRef.current;
      if (t.phase === 'over' || i >= taps.length) return;
      applyOpp(swap(t, taps[i++]));
      timer = setTimeout(step, timing.press);
    };
    timer = setTimeout(step, timing.think);
    return () => clearTimeout(timer);
  }, [running, versus, !!rs, opp.phase, opp.dealt, pace, applyOpp]);

  // --- with a friend: show them your columns as they change, and say when one overflows ---
  const sendSnap = race.sendSnap;
  const linked = !!rs?.linked;
  useEffect(() => {
    if (!linked) return;
    const e = tank.last;
    const busyNow = e?.kind === 'land' && (e.landings.some((l) => l.result === 'clam') || e.landings.filter((l) => l.result === 'match').length > 1);
    sendSnap({ stacks: tank.stacks, incoming: tank.incoming, busy: busyNow }, seconds.current);
  }, [tank, linked, sendSnap]);
  useEffect(() => {
    if (rs && tank.phase === 'over') dispatchRace({ kind: 'filled' });
    if (rs && tank.phase === 'cleared') dispatchRace({ kind: 'cleared' });
  }, [!!rs, tank.phase, dispatchRace]);

  // --- the end of a game, or of a Solo level: a moment to see the columns, then the card ---
  useEffect(() => {
    if (!over && !cleared) return;
    let best = false;
    if (over && rs) {
      // A friend's games keep their own tally, just for this time together
    } else if (over && versus) {
      const tally: [number, number] = youLost ? [saved.tally[0], saved.tally[1] + 1] : [saved.tally[0] + 1, saved.tally[1]];
      update({ ...saved, tally });
    } else if (over) {
      best = level(tank) > bestBefore.current || tank.score > saved.best;
      if (tank.score > saved.best) update({ ...saved, best: tank.score });
    }
    setNewBest(best);
    const t = setTimeout(() => {
      setShowEnd(true);
      playSound(cleared || (versus ? !youLost : best) ? 'win' : 'boop');
    }, cleared || raceCleared ? CLEARED_MS : END_MS);
    return () => clearTimeout(t);
    // Only when a game or a level ends
  }, [over, cleared]);

  useEffect(() => {
    if (!shout) return;
    const t = setTimeout(() => setShout(null), 900);
    return () => clearTimeout(t);
  }, [shout]);

  // --- your swaps ---
  const doSwap = useCallback((at: number) => {
    const t = tankRef.current;
    if (!running || t.phase === 'over') return;
    playSound('flip');
    apply(swap(t, at));
  }, [running, apply]);

  // Keyboard: 1, 2 and 3 tap the swap buttons; Space or the Down arrow drops, as in the other falling-block games
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!e.repeat) dropNow();
        return;
      }
      const at = ['1', '2', '3'].indexOf(e.key);
      if (at < 0) return;
      e.preventDefault();
      doSwap(at);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [running, doSwap, dropNow]);

  /**
   * A finger (or the mouse) on the columns: dragging sideways carries the column under it over to its neighbor once
   * the finger passes half a column, one swap per drag, like a swap button (lift and drag again for another); a flick
   * down drops, as in Bubble Pals and Coral Stack.
   */
  const drag = useRef<{ id: number; x0: number; y0: number; col: number; dragging: boolean; swapped: boolean } | null>(null);
  const letGo = () => { drag.current = null; };
  // Pausing, the menu or the end lets go of a drag
  useEffect(() => { if (!running) letGo(); }, [running]);
  const gestures: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown: (e) => {
      if (!running || e.button > 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const left = e.currentTarget.getBoundingClientRect().left;
      const col = Math.min(COLS - 1, Math.max(0, Math.floor((e.clientX - left + geo.gap / 2) / (geo.colW + geo.gap))));
      drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, col, dragging: false, swapped: false };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId || !running || d.swapped) return;
      if (!d.dragging) {
        // A flick down on its way isn't a sideways drag
        if (Math.abs(e.clientX - d.x0) < DRAG_START_PX || isDownward(e.clientX - d.x0, e.clientY - d.y0)) return;
        d.dragging = true;
      }
      const half = (geo.colW + geo.gap) / 2;
      const dx = e.clientX - d.x0;
      if (dx >= half && d.col < COLS - 1) {
        doSwap(d.col);
        d.swapped = true;
      } else if (dx <= -half && d.col > 0) {
        doSwap(d.col - 1);
        d.swapped = true;
      }
    },
    onPointerUp: (e) => {
      const d = drag.current;
      letGo();
      if (!d || d.id !== e.pointerId || !running || d.swapped) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (dy > FLICK_PX && isDownward(dx, dy)) dropNow();
    },
    onPointerCancel: letGo,
    onLostPointerCapture: letGo,
    onContextMenu: (e) => e.preventDefault(),
  };

  /** Fresh columns: a new game in this mode (Solo at level 1), or with `next`, Solo's next level. `start` skips the Start card. */
  const reset = (start: boolean, m: Mode = mode, next?: Tank, seed?: number, race = false) => {
    const [a, b] = next ? [next, oppRef.current] : makeTanks(m, seed, race);
    if (!next) bestBefore.current = saved.bestLevel;
    tankRef.current = a;
    oppRef.current = b;
    setTank(a);
    setOpp(b);
    setIds([0, 1, 2, 3]);
    seconds.current = 0;
    setEffects([]);
    setShout(null);
    setOppBusy(false);
    setStatus(next ? `Level ${level(a)}: close ${pearlsFor(level(a))} clams` : '');
    setShowEnd(false);
    setPaused(false);
    setMenuOpen(false);
    setStarted(start);
    setHurry(false);
  };

  const changeMode = (m: Mode) => {
    if (m === mode) return;
    update({ ...saved, mode: m });
    reset(false, m);
  };

  /** Solo: on to the next level, a little faster, keeping the run's score. */
  const nextLevel = () => {
    const stage = level(tank) + 1;
    if (stage > saved.bestLevel) update({ ...saved, bestLevel: stage });
    reset(true, 'solo', newTank({ seed: randomSeed(), stage, score: tank.score }));
    playSound('whoosh');
  };

  const openConnect = () => {
    setMenuOpen(false);
    setPaused(false);
    friendGame.openConnect();
  };
  const closeMenu = () => {
    setMenuOpen(false);
    friendGame.resume();
  };
  const startGame = () => {
    reset(true);
    playSound('whoosh');
  };

  const modePicker = (id: string) => (
    <ModePicker id={id} mode={mode} pace={pace} rival={rival} onMode={changeMode} onPace={(p) => update({ ...saved, pace: p })} />
  );

  const width = boardWidth(geo);
  const gapCenter = (i: number) => (i + 1) * (geo.colW + geo.gap) - geo.gap / 2;
  const friends = itemsIn(tank);

  return (
    <main
      className={shared.screen}
      data-reduced={reduced}
      style={{ '--side-w': `${SIDE_W}px`, '--side-gap': `${SIDE_GAP}px` } as React.CSSProperties}
    >
      <header className={shared.topBar}>
        <BackButton />
        <h1 className={shared.title}>Tide Swap</h1>
        <span className={shared.tag}>{rs ? (rs.stage === 'lobby' ? PACE_NAMES[rs.pace] : `Round ${Math.max(1, roundOfMatch(rs))} of ${BEST_OF}`) : versus ? PACE_NAMES[pace] : `Level ${level(tank)}`}</span>
        <button
          type="button"
          className={buttons.iconButton}
          aria-label="Game menu"
          aria-expanded={menuOpen}
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
          </svg>
        </button>
      </header>

      <div className={shared.play} ref={areaRef} data-dim={dimmed || undefined} {...(dimmed ? { inert: '' } : {})}>
        <div className={shared.group}>
          <div className={styles.boardColumn} style={{ width }}>
            {versus ? (
              <Incoming count={tank.incoming} width={width} words={pebbles} icon={PEBBLE} />
            ) : (
              <div className={styles.scoreLine} style={{ height: LINE_H - 6 }}>
                <span>Score <b>{commas(tank.score)}</b></span>
                <span>Pearls <b>{Math.min(tank.pearls, target)} of {target}</b></span>
              </div>
            )}
            <NextRow tank={tank} geo={geo} />
            <Board
              tank={tank}
              ids={ids}
              geo={geo}
              fallMs={fallMs()}
              smooth={!reduced}
              effects={effects}
              mode={settings.mode}
              gestures={gestures}
              label={`Your columns: ${friends} ${friends === 1 ? 'thing' : 'things'} stacked, tallest ${Math.max(...tank.stacks.map((s) => s.length))} of ${HEIGHT}`}
            >
              {tide && (
                <Tide key={tide.key} width={boardWidth(geo)} height={boardHeight(geo)}
                  peak={Math.max(0, boardHeight(geo) - tide.slots * geo.cell - 14)} />
              )}
              {shout && <span key={shout.id} className={shared.shout} aria-hidden="true">{shout.text}</span>}
            </Board>
            <div className={styles.swaps} style={{ width }}>
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  type="button"
                  className={styles.swap}
                  style={{ left: gapCenter(i) }}
                  aria-label={`Swap columns ${i + 1} and ${i + 2}`}
                  data-silent
                  disabled={!running}
                  onClick={() => doSwap(i)}
                >
                  <svg width="26" height="26" viewBox="-13 -13 26 26" aria-hidden="true" fill="none" stroke="currentColor"
                    strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M-10 -5 H9 M4 -10 L9 -5 L4 0" />
                    <path d="M10 5 H-9 M-4 0 L-9 5 L-4 10" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {versus && (
            <aside className={shared.side} aria-label={Them}>
              <div className={shared.sideCard}>
                <div className={shared.avatar} data-busy={oppBusy || undefined}>
                  <RacerFace eyes={oppLost ? 'sleepy' : oppBusy ? 'happy' : 'open'} size={52} deck={friend?.deck} />
                </div>
                <span className={shared.sideName}>{Them}</span>
              </div>
              <div className={shared.mini}>
                <Incoming count={opp.incoming} width={COLS * MINI_CELL + 9} small words={pebbles} icon={PEBBLE} />
                <MiniBoard
                  tank={opp}
                  cell={MINI_CELL}
                  mode={settings.mode}
                  label={`${friend ? `${friend.name}'s` : `The ${rival}'s`} columns: ${itemsIn(opp)} things stacked${opp.incoming ? `, ${pebbles(opp.incoming)} coming` : ''}`}
                />
              </div>
              <div className={shared.sideCard} role="img" aria-label={`${rs ? 'Rounds won' : 'Wins'}: you ${tally[0]}, ${them} ${tally[1]}`}>
                <span className={shared.sideLabel}>{rs ? 'Rounds' : 'Wins'}</span>
                <span className={shared.wins} aria-hidden="true">
                  <span>You</span><b>{tally[0]}</b>
                  <span>{themShort}</span><b>{tally[1]}</b>
                </span>
              </div>
            </aside>
          )}
        </div>
      </div>

      <p className={shared.status} role="status">{status || idleStatus}</p>

      {menuOpen && (
        <>
          <div className={shared.scrim} onClick={closeMenu} />
          <div className={`panel ${shared.menu}`} role="dialog" aria-label="Game menu">
            <button type="button" className={shared.menuItem} data-primary onClick={closeMenu} autoFocus>
              {rs ? (friendGame.myPause ? 'Resume' : 'Close') : started && !over ? 'Resume' : 'Close'}
            </button>
            {rs ? (
              <button type="button" className={shared.menuItem} onClick={() => { setMenuOpen(false); friendGame.leave(); }}>
                Stop playing with {friend?.name}
              </button>
            ) : (
              <>
                {modePicker('menu')}
                <button type="button" className={shared.menuItem} onClick={startGame}>
                  {versus ? 'New game' : 'Start over from level 1'}
                </button>
                <button type="button" className={shared.menuItem} onClick={openConnect}>Play with a friend</button>
              </>
            )}
            <button type="button" className={shared.menuItem} onClick={() => { setMenuOpen(false); setRulesOpen(true); }}>
              How to play
            </button>
          </div>
        </>
      )}

      {rulesOpen && (
        <Overlay labelledBy="swap-rules">
          <h2 id="swap-rules" className={shared.overlayTitle}>How to play</h2>
          <ul className={shared.rules}>
            <li>Sea friends drift down into four columns, one or two at a time. You can't steer them.</li>
            <li>Instead, tap a swap button to trade the two stacks beside it, so each friend lands on its twin.</li>
            <li>The boxes over the columns show what will fall into each one next.</li>
            <li>You can also drag a column sideways onto its neighbor to swap them.</li>
            <li>Flick down on the columns to send the drop straight down (or press Space).</li>
            <li>A friend that lands on its twin: both swim away. Anything else stacks up.</li>
            <li>
              Clam shells come in halves. Land a top half on a column with a bottom half in it, and everything between
              closes into a pearl, with a bonus for each friend inside. A top half with nothing to close melts away. Two
              bottom halves that meet wash away, with no pearl.
            </li>
            <li>
              Solo: each level starts with clam bottom shells in the columns. Make that many pearls to clear the level (four
              on level 1, one more each level after). Then the tide goes out and washes away whatever is left, and the
              fewer pieces it takes, the bigger your Tidy bonus: 500 for an empty board. Each level is a little faster. If
              something lands on a full column, you start again from level 1.
            </li>
            <li>
              Versus: closing a clam sends a pebble into {them}'s columns for each friend inside, and two matches in
              one drop send one. Pebbles fall with the next drop; two that meet crumble away. Your matches cancel pebbles
              coming your way first. The first to overflow a column loses.
            </li>
            <li>
              Play with a friend (in the menu): race a friend on their own phone. You both start with the same eight
              friends in your columns and get the same drops. Clear every friend and shell first to win the round (pebbles
              don't count: the tide takes them), or win it when {friend ? friend.name : 'your friend'} overflows a column.
              Pebbles fly as in Versus. Best of three rounds wins the match.
            </li>
          </ul>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => { setRulesOpen(false); friendGame.resume(); }} autoFocus>Got it</button>
          </div>
        </Overlay>
      )}

      {!rs && friendGame.connecting === false && !started && !rulesOpen && !menuOpen && (
        <Overlay labelledBy="swap-start">
          {versus ? <RacerFace eyes="open" size={90} wave className={shared.bob} /> : <GreeterFace eyes="open" size={90} wave className={shared.bob} />}
          <h2 id="swap-start" className={shared.overlayTitle}>{versus ? `Ready for a race, ${name}?` : `Ready to swap, ${name}?`}</h2>
          <p className={shared.overlaySub}>
            {versus
              ? `Close clams, or make two matches at once, to send pebbles to the ${rival}. First to overflow a column loses.`
              : `Swap columns (tap a swap button, or drag a column over) so friends land on their twins, and top shells land on bottom shells. Close ${pearlsFor(1)} clams to clear level 1.${saved.bestLevel > 1 ? ` Your best: level ${saved.bestLevel}.` : ''}`}
          </p>
          {modePicker('start')}
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.secondary} onClick={() => setRulesOpen(true)}>How to play</button>
            <button type="button" className={shared.primary} onClick={() => { setStarted(true); playSound('whoosh'); }} autoFocus>Start</button>
          </div>
          <button type="button" className={shared.textButton} onClick={openConnect}>Play with a friend</button>
        </Overlay>
      )}

      {!rs && started && paused && !over && !menuOpen && !rulesOpen && friendGame.connecting === false && (
        <Overlay labelledBy="swap-paused">
          {versus ? <RacerFace eyes="sleepy" size={90} /> : <GreeterFace eyes="sleepy" size={90} />}
          <h2 id="swap-paused" className={shared.overlayTitle}>Paused</h2>
          <p className={shared.overlaySub}>{versus ? `The ${rival} is waiting for you.` : 'Your columns are waiting for you.'}</p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={() => setPaused(false)} autoFocus>Resume</button>
          </div>
        </Overlay>
      )}

      {showEnd && over && versus && !rs && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="swap-end">
          <RacerFace eyes={youLost ? 'open' : 'happy'} size={90} wave className={shared.bob} />
          <h2 id="swap-end" className={shared.overlayTitle}>{youLost ? `The ${rival} won this one` : `You won, ${name}!`}</h2>
          <p className={shared.overlaySub}>
            {youLost ? 'One of your columns overflowed first.' : `The ${rival}'s column overflowed first.`} You {saved.tally[0]} · {capitalize(rival)} {saved.tally[1]}
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={startGame} autoFocus>Play again</button>
            <a className={shared.secondary} href="#/">Home</a>
          </div>
        </Overlay>
      )}

      {showEnd && cleared && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="swap-cleared">
          <GreeterFace eyes="happy" size={90} wave className={shared.bob} />
          <h2 id="swap-cleared" className={shared.overlayTitle}>Level {level(tank)} cleared!</h2>
          {tank.last?.kind === 'cleared' && (
            <p className={shared.overlayScore}>
              {tank.last.left === 0
                ? `Spotless! +${commas(tank.last.bonus)}`
                : tank.last.bonus ? `Tidy bonus +${commas(tank.last.bonus)}` : 'No tidy bonus'}
            </p>
          )}
          <p className={shared.overlaySub}>
            Next: level {level(tank) + 1}, a little faster, with {pearlsFor(level(tank) + 1)} clams to close. Score {commas(tank.score)}.
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={nextLevel} autoFocus>Next level</button>
          </div>
        </Overlay>
      )}

      {showEnd && over && !versus && !menuOpen && !rulesOpen && (
        <Overlay labelledBy="swap-end">
          <GreeterFace eyes={newBest ? 'happy' : 'sleepy'} size={90} wave={newBest} className={newBest ? shared.bob : undefined} />
          <h2 id="swap-end" className={shared.overlayTitle}>{newBest ? `Your best yet, ${name}!` : 'A column is full'}</h2>
          <p className={shared.overlayScore}>Level {level(tank)}</p>
          <p className={shared.overlaySub}>
            Score {commas(tank.score)} · Best level {Math.max(saved.bestLevel, level(tank))} · Best score {commas(Math.max(saved.best, tank.score))}.
            The next game starts from level 1.
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={startGame} autoFocus>Play again</button>
            <a className={shared.secondary} href="#/">Home</a>
          </div>
        </Overlay>
      )}

      <FriendCards
        game={friendGame}
        gameId="tideswap"
        title="Tide Swap"
        name={name}
        showEnd={showEnd}
        intro="You both start with the same columns. Clear every friend and shell first to win a round, and send pebbles to slow the other phone down. Best of three."
        lostYours="One of your columns overflowed first."
        lostTheirs={(f) => `${f}’s column overflowed first.`}
        clearedYours="You cleared your columns first."
        clearedTheirs={(f) => `${f} cleared their columns first.`}
        onPace={(p) => update({ ...saved, pace: p })}
      />
    </main>
  );
}
