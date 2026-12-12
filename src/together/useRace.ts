// Runs race.ts for a falling-block screen playing a friend: wires its messages to the session, counts 3-2-1, and hands
// the screen what it needs (a new round's seed, the friend's tank, pebbles that arrived). Inert while there's no session.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Pace } from '../games/falling/speed';
import { play } from '../sound/sfx';
import { isRaceMessage, newRace, racing, step, type RaceEvent, type RaceState } from './race';
import type { Session } from './session';

/** Each number of the 3-2-1 stays this long. */
export const COUNT_MS = 700;

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

/** The friend's tank as it is now, sent on every change; `secs` is the host's playing time, which sets the speed. */
interface SnapMessage<S> {
  t: 'snap';
  round: number;
  secs: number;
  snap: S;
}

export interface RaceOptions<S> {
  session: Session | null;
  /** The host's pace at the start (its saved one). */
  pace: Pace;
  /** Rounds in a match (1, or 3 for best of three). */
  bestOf?: number;
  onGo: (seed: number, pace: Pace) => void;
  onSnapshot: (snap: S, secs: number) => void;
  onPebbles: (count: number) => void;
}

export interface Race<S> {
  /** Null when not playing a friend. */
  state: RaceState | null;
  /** The 3-2-1 showing, or null. */
  count: number | null;
  /** Whether this phone's tank should move (leaving out the screen's own menus). */
  racing: boolean;
  dispatch: (e: RaceEvent) => void;
  sendSnap: (snap: S, secs: number) => void;
}

export function useRace<S>(options: RaceOptions<S>): Race<S> {
  const { session } = options;
  const [state, setState] = useState<RaceState | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const ref = useRef<RaceState | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const opts = useRef(options);
  opts.current = options;

  const dispatch = useCallback((e: RaceEvent) => {
    const s = ref.current;
    if (!s) return;
    const r = step(s, e);
    ref.current = r.state;
    setState(r.state);
    for (const m of r.out) sessionRef.current?.send(m);
    if (r.state.round !== s.round) opts.current.onGo(r.state.seed, r.state.pace);
    if (r.arrived) opts.current.onPebbles(r.arrived);
  }, []);

  // A new session starts the race; a session after a lost link carries it on
  useEffect(() => {
    sessionRef.current = session;
    if (!session) {
      ref.current = null;
      setState(null);
      return;
    }
    if (!ref.current) {
      const s = newRace(session.role, opts.current.pace, opts.current.bestOf);
      ref.current = s;
      setState(s);
      if (s.role === 'host') session.send({ t: 'pace', pace: s.pace });
    } else dispatch({ kind: 'relinked' });
    session.listen((m) => {
      if (sessionRef.current !== session) return;
      const o = m as Partial<SnapMessage<S>>;
      if (o && o.t === 'snap') {
        if (o.round === ref.current?.round && typeof o.secs === 'number') opts.current.onSnapshot(o.snap as S, o.secs);
        return;
      }
      if (isRaceMessage(m)) dispatch({ kind: 'msg', msg: m, seed: randomSeed() });
    });
    session.onLost(() => sessionRef.current === session && dispatch({ kind: 'linkLost' }));
  }, [session, dispatch]);

  // Leaving the screen tells the friend and closes the line
  useEffect(() => () => {
    const s = sessionRef.current;
    if (!s) return;
    s.send({ t: 'bye' });
    s.close();
  }, []);

  // The 3-2-1, on both phones at once
  const counting = !!state?.counting && !state.paused && state.linked;
  useEffect(() => {
    if (!counting) return setCount(null);
    let n = 3;
    setCount(n);
    play('tap');
    const t = setInterval(() => {
      n -= 1;
      if (n > 0) {
        setCount(n);
        play('tap');
      } else {
        clearInterval(t);
        setCount(null);
        play('whoosh');
        dispatch({ kind: 'counted' });
      }
    }, COUNT_MS);
    return () => clearInterval(t);
  }, [counting, state?.round, dispatch]);

  const sendSnap = useCallback((snap: S, secs: number) => {
    const s = ref.current;
    if (s?.linked) sessionRef.current?.send({ t: 'snap', round: s.round, secs, snap } satisfies SnapMessage<S>);
  }, []);

  return { state, count, racing: !!state && racing(state), dispatch, sendSnap };
}
