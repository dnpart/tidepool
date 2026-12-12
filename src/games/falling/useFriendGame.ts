// Playing a friend on another phone in a falling-block race (PLAN.md "Racing on two phones"): the session, the connect
// sheet, the race (useRace), pausing both phones from the menu, leaving, and which card shows. Shared by Bubble Pals and
// Tide Swap; FriendCards draws the cards.
import { useEffect, useRef, useState } from 'react';
import type { Role } from '../../together/race';
import type { FriendInfo, Session } from '../../together/session';
import { takeJoin } from '../../together/rooms';
import { useRace } from '../../together/useRace';
import type { Pace } from './speed';

export type FriendCard = 'lobby' | 'end' | 'paused' | 'lost' | 'left' | null;

export interface FriendGameOptions<S> {
  /** The game's registry id (a friend's room link names it). */
  gameId: string;
  /** The saved pace, which the host starts with. */
  pace: Pace;
  /** Rounds in a match (1, or 3 for best of three). */
  bestOf?: number;
  /** The game's own menu or How to play is open (which pauses both phones). */
  menuOrRules: boolean;
  onGo: (seed: number, pace: Pace) => void;
  onSnapshot: (snap: S, secs: number, role: Role) => void;
  onPebbles: (count: number, from: string) => void;
  /** A new friend connected: put the game on fresh Versus tanks. */
  onStart: () => void;
  /** Stopped playing with the friend: back to the computer. */
  onLeft: () => void;
}

export function useFriendGame<S>(o: FriendGameOptions<S>) {
  const [session, setSession] = useState<Session | null>(null);
  /** The connect sheet: off, a new friend, or the same friend again after a lost link. */
  // A friend's room link opened this game: the connect sheet joins that room straight away
  const [joinCode, setJoinCode] = useState(() => takeJoin(o.gameId));
  const [connecting, setConnecting] = useState<false | 'new' | 'again'>(() => (joinCode ? 'new' : false));
  const friendRef = useRef<FriendInfo | null>(null);
  if (session) friendRef.current = session.friend;

  const race = useRace<S>({
    session,
    pace: o.pace,
    bestOf: o.bestOf,
    onGo: o.onGo,
    onSnapshot: (snap, secs) => session && o.onSnapshot(snap, secs, session.role),
    onPebbles: (n) => o.onPebbles(n, friendRef.current?.name ?? 'Your friend'),
  });
  const rs = race.state;
  const friend = rs ? friendRef.current : null;
  const busy = o.menuOrRules || connecting !== false;
  const myPause = rs?.paused?.by === 'me';
  const { dispatch } = race;

  // The menu and How to play pause both phones
  useEffect(() => {
    if (o.menuOrRules && connecting === false) dispatch({ kind: 'pause', away: false });
  }, [o.menuOrRules, connecting, dispatch]);

  const connected = (s: Session) => {
    if (connecting === 'new') o.onStart();
    session?.close();
    setConnecting(false);
    setJoinCode(null);
    setSession(s);
  };
  /** The room the race was in (online), for Connect again. */
  const roomRef = useRef<string | undefined>(undefined);
  if (session) roomRef.current = session.room;

  return {
    race,
    /** The race, or null when not playing a friend. */
    rs,
    friend,
    /** Playing a friend (or reconnecting to one): the game shows Versus. */
    active: !!session || connecting === 'again',
    busy,
    /** Whether this phone's tank should move, menus included. */
    running: race.racing && !busy,
    myPause,
    connecting,
    joinCode,
    room: roomRef.current,
    /** Which friend card shows (one at a time); 'end' only once the screen has shown its end. */
    card: (showEnd: boolean): FriendCard =>
      !rs || busy ? null
        : rs.left ? 'left'
          : !rs.linked ? 'lost'
            : rs.stage === 'lobby' ? 'lobby'
              : rs.stage === 'over' ? (showEnd ? 'end' : null)
                : rs.paused ? 'paused' : null,
    openConnect: () => setConnecting('new'),
    connectAgain: () => setConnecting('again'),
    cancelConnect: () => {
      setConnecting(false);
      setJoinCode(null);
    },
    connected,
    leave: () => {
      dispatch({ kind: 'leave' });
      session?.close();
      setSession(null);
      setConnecting(false);
      friendRef.current = null;
      roomRef.current = undefined;
      o.onLeft();
    },
    /** Closing the menu or How to play: resume, if this phone paused for them. */
    resume: () => {
      if (myPause && !rs?.paused?.away) dispatch({ kind: 'resume' });
    },
    pauseAway: () => dispatch({ kind: 'pause', away: true }),
  };
}

export type FriendGame = ReturnType<typeof useFriendGame<never>>;
