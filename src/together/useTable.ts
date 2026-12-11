// A turn-based game with friends on other phones (together/table.ts has the protocol). The host's phone keeps one
// Session per friend, hears their asks and passes them to the game to check, and sends every phone the table and its
// view of the game after each change. A friend's phone keeps one Session to the host and shows what it sends. Both
// pause the table from the menu or when the app goes to the background, and handle lost links, connecting again, and
// leaving. Used by Pond Hop, Fishy, Go, Dominoes and Speed.
import { useEffect, useRef, useState } from 'react';
import { takeJoin } from './rooms';
import type { Session } from './session';
import {
  parseGuest,
  parseHost,
  rejoinSeat,
  seatsFor,
  tableHeld,
  toComputer,
  TABLE_SEATS,
  type GuestMessage,
  type Person,
  type TableInfo,
} from './table';

export type TableCard = 'lobby' | 'paused' | 'lost' | 'left' | null;
/** Why the table ended from the other side: the host stopped, the game went on without this phone, or every friend left. */
export type LeftReason = 'host' | 'gone' | 'everyone';

export interface TableOptions<V, A> {
  /** The game's registry id (a friend's room link names it). */
  gameId: string;
  /** Players at most, people and computers (four; two for Go). */
  maxSeats?: number;
  me: Person;
  /** The host: how many seats its game has now, and each seat's view of it as sent (`readView` reads it back). */
  seatsNow: number;
  viewFor: (seat: number) => unknown;
  /** What the views depend on (the game, the die…): a change sends them again. */
  deps: unknown[];
  /** Moves made so far, so friends' phones can tell each one apart. */
  stamp: number;
  /** A friend's phone: reads the host's view (null if it isn't one). */
  readView: (raw: unknown, seats: number, you: number) => V | null;
  /** The host: reads a friend's ask (null if it isn't one). */
  readAsk: (raw: unknown) => A | null;
  /** This phone's menu or How to play is open, which pauses the table. */
  menuOrRules: boolean;
  /** A friend's phone: the host sent the table. */
  onView: (view: V, info: TableInfo, you: number) => void;
  /** The host: a friend asks to do something (the game checks it's theirs to do and allowed). */
  onAsk: (seat: number, ask: A) => void;
  /** The host's lobby: set a fresh game for this many seats, the tally from 0. */
  onSeats: (seats: number) => void;
  /** Playing together ended: back to the game against the computer. */
  onEnd: () => void;
}

export function useTable<V, A>(o: TableOptions<V, A>) {
  const maxSeats = o.maxSeats ?? TABLE_SEATS;
  const opts = useRef(o);
  opts.current = o;
  const [role, setRole] = useState<'host' | 'guest' | null>(null);
  const [info, setInfo] = useState<TableInfo | null>(null);
  const infoRef = useRef<TableInfo | null>(null);
  const [mySeat, setMySeat] = useState(0);
  const mySeatRef = useRef(0);
  mySeatRef.current = mySeat;
  const [joinCode, setJoinCode] = useState(() => takeJoin(o.gameId));
  const [connecting, setConnecting] = useState<false | 'new' | 'again'>(() => (joinCode ? 'new' : false));
  const [left, setLeft] = useState<LeftReason | null>(null);
  const [hostLost, setHostLost] = useState(false);
  const [computers, setComputers] = useState(0);
  const computersRef = useRef(0);
  const [hidden, setHidden] = useState(false);
  /** The host: each friend's line, by seat. A friend's phone: its line to the host at seat 0. */
  const lines = useRef(new Map<number, Session>());
  /** The host: who has paused (seat → left the app), the first shown. */
  const pausers = useRef(new Map<number, boolean>());
  const roomRef = useRef<string | undefined>(undefined);
  const roleRef = useRef(role);
  roleRef.current = role;

  const setBoth = (next: TableInfo | null) => {
    infoRef.current = next;
    setInfo(next);
  };
  const change = (f: (i: TableInfo) => TableInfo) => infoRef.current && setBoth(f(infoRef.current));
  const seatOf = (s: Session) => [...lines.current].find(([, line]) => line === s)?.[0];
  const firstPause = (): TableInfo['paused'] => {
    const first = [...pausers.current][0];
    return first ? { seat: first[0], away: first[1] } : null;
  };

  /** The lobby's seats: the people in the order they joined, then the computers asked for. */
  const lobby = (people: Person[], n = computersRef.current): TableInfo => {
    const fits = Math.min(n, maxSeats - people.length);
    const seats = seatsFor(people, Math.max(fits, people.length < 2 ? 1 : 0), maxSeats);
    return { seats, started: false, paused: null, lost: [], stamp: 0 };
  };
  const people = (i: TableInfo | null) => (i ? i.seats.filter((p): p is Person => p !== null) : []);

  // --- the host ---

  /** A friend left the lobby: everyone after them moves up a seat. */
  const dropFromLobby = (seat: number) => {
    const moved = new Map<number, Session>();
    lines.current.forEach((line, s) => s !== seat && moved.set(s > seat ? s - 1 : s, line));
    lines.current = moved;
    const i = infoRef.current;
    if (!i) return;
    const rest = i.seats.filter((p, s) => p !== null && s !== seat) as Person[];
    if (rest.length < 2) return setLeft('everyone');
    setBoth(lobby(rest));
  };

  /** A friend's seat is gone (they left, or the host played on without them): a computer takes it. */
  const freeSeat = (seat: number) => {
    lines.current.get(seat)?.close();
    lines.current.delete(seat);
    pausers.current.delete(seat);
    const i = infoRef.current;
    if (!i) return;
    if (!i.started) return dropFromLobby(seat);
    const next = toComputer(i, seat);
    setBoth({ ...next, paused: firstPause() });
    if (next.seats.filter(Boolean).length < 2) setLeft('everyone');
  };

  const heard = (seat: number, m: GuestMessage<A>) => {
    const i = infoRef.current;
    if (!i) return;
    if (m.t === 'act') {
      // Taken during a pause too: a friend resigning from their menu asks while it holds the table open
      if (i.started && !i.lost.length) opts.current.onAsk(seat, m.a);
    } else if (m.t === 'pause') {
      pausers.current.set(seat, m.away);
      change((x) => ({ ...x, paused: firstPause() }));
    } else if (m.t === 'resume') {
      pausers.current.delete(seat);
      change((x) => ({ ...x, paused: firstPause() }));
    } else if (m.t === 'bye') freeSeat(seat);
  };

  /** A friend's line at their seat: hear their asks, and mark the seat lost if the line goes. */
  const seatLine = (seat: number, s: Session) => {
    lines.current.set(seat, s);
    roomRef.current = s.room ?? roomRef.current;
    s.listen((raw) => {
      const at = seatOf(s);
      const m = parseGuest(raw, opts.current.readAsk);
      if (at !== undefined && m) heard(at, m);
    });
    s.onLost(() => {
      const at = seatOf(s);
      if (at === undefined) return;
      lines.current.delete(at);
      pausers.current.delete(at);
      const i = infoRef.current;
      if (i && !i.started) return dropFromLobby(at);
      change((x) => ({ ...x, lost: x.lost.includes(at) ? x.lost : [...x.lost, at], paused: firstPause() }));
    });
  };

  const hostConnected = (s: Session, again: boolean) => {
    if (again) {
      // Back after a lost link: wait for the phone to say which seat it had
      s.listen((raw) => {
        const m = parseGuest(raw, opts.current.readAsk);
        if (m?.t !== 'hi') return;
        const seat = rejoinSeat(infoRef.current?.lost ?? [], m.seat);
        if (seat === null) {
          s.send({ t: 'bye', gone: true });
          return s.close();
        }
        seatLine(seat, s);
        change((x) => ({
          ...x,
          lost: x.lost.filter((k) => k !== seat),
          seats: x.seats.map((p, k) => (k === seat ? { ...s.friend } : p)),
        }));
      });
      return;
    }
    const now = people(infoRef.current);
    const base = now.length ? now : [opts.current.me];
    if (base.length >= maxSeats) return s.close();
    seatLine(base.length, s);
    setBoth(lobby([...base, { ...s.friend }]));
  };

  // --- a friend's phone ---

  const guestConnected = (s: Session, again: boolean) => {
    lines.current.forEach((line) => line.close());
    lines.current = new Map([[0, s]]);
    roomRef.current = s.room;
    setHostLost(false);
    s.listen((raw) => {
      const m = parseHost(raw, opts.current.readView);
      if (!m || lines.current.get(0) !== s) return;
      if (m.t === 'bye') {
        s.close();
        lines.current.clear();
        return setLeft(m.gone ? 'gone' : 'host');
      }
      setMySeat(m.you);
      setBoth(m.info);
      opts.current.onView(m.view, m.info, m.you);
    });
    s.onLost(() => lines.current.get(0) === s && setHostLost(true));
    if (again) s.send({ t: 'hi', seat: mySeatRef.current });
  };

  const connected = (s: Session) => {
    const again = connecting === 'again';
    setJoinCode(null);
    if (s.role === 'host') {
      if (roleRef.current === 'guest') return s.close();
      setRole('host');
      roleRef.current = 'host';
      setMySeat(0);
      hostConnected(s, again);
    } else {
      if (roleRef.current === 'host') return s.close();
      setRole('guest');
      roleRef.current = 'guest';
      guestConnected(s, again);
    }
  };

  // The host sends every friend the table on each change (once the game matches the seats)
  useEffect(() => {
    if (role !== 'host' || !info || o.seatsNow !== info.seats.length) return;
    const sent = { ...info, stamp: o.stamp };
    lines.current.forEach((line, seat) => line.send({ t: 'table', you: seat, info: sent, view: opts.current.viewFor(seat) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, info, o.seatsNow, o.stamp, ...o.deps]);

  // The host's lobby: a fresh game for the seats chosen
  const lobbySeats = role === 'host' && info && !info.started ? info.seats.length : 0;
  useEffect(() => {
    if (lobbySeats) opts.current.onSeats(lobbySeats);
  }, [lobbySeats]);

  // Leaving the app pauses the table, as does the menu; coming back carries on
  useEffect(() => {
    const onVisible = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  const pausedHere = !!role && (o.menuOrRules || hidden) && connecting === false;
  useEffect(() => {
    if (!role) return;
    if (role === 'host') {
      if (pausedHere) pausers.current.set(0, hidden);
      else pausers.current.delete(0);
      change((x) => ({ ...x, paused: firstPause() }));
    } else {
      lines.current.get(0)?.send(pausedHere ? { t: 'pause', away: hidden } : { t: 'resume' });
    }
  }, [role, pausedHere, hidden]);

  const reset = () => {
    lines.current.forEach((line) => line.close());
    lines.current.clear();
    pausers.current.clear();
    roomRef.current = undefined;
    setRole(null);
    roleRef.current = null;
    setBoth(null);
    setMySeat(0);
    setLeft(null);
    setHostLost(false);
    setConnecting(false);
    setJoinCode(null);
    opts.current.onEnd();
  };

  const lost = role === 'guest' ? (hostLost ? [0] : (info?.lost ?? [])) : (info?.lost ?? []);
  const held = !!role && (!info || tableHeld(info) || hostLost || connecting !== false);
  const card: TableCard =
    !role || connecting !== false ? null
      : left ? 'left'
        : lost.length ? 'lost'
          : !info || !info.started ? 'lobby'
            : info.paused && info.paused.seat !== mySeat ? 'paused' : null;

  return {
    role,
    info,
    mySeat,
    maxSeats,
    /** The game should wait (and this phone's own moves too). */
    held,
    card,
    left,
    /** Seats whose link was lost (a friend's phone: the host's, seat 0, when its own link to the host went). */
    lost,
    connecting,
    joinCode,
    room: roomRef.current,
    computers,
    openConnect: () => setConnecting('new'),
    connectAgain: () => setConnecting('again'),
    cancelConnect: () => {
      setConnecting(false);
      setJoinCode(null);
    },
    connected,
    connectDone: () => setConnecting(false),
    /** The host's lobby: how many computers join in. */
    chooseComputers: (n: number) => {
      setComputers(n);
      computersRef.current = n;
      const i = infoRef.current;
      if (i && !i.started) setBoth(lobby(people(i), n));
    },
    start: () => change((x) => ({ ...x, started: true })),
    /** The host: carry on with a computer in a lost friend's seat. */
    playOn: (seat: number) => freeSeat(seat),
    /** Stop playing together (and tell the others). */
    leave: () => {
      if (role === 'host') lines.current.forEach((line) => line.send({ t: 'bye' }));
      else lines.current.get(0)?.send({ t: 'bye' });
      reset();
    },
    /** OK on the card saying the table ended. */
    dismiss: reset,
    /** A friend's phone: ask the host to do something. */
    ask: (a: A) => lines.current.get(0)?.send({ t: 'act', a }),
  };
}

/** The table as the shared cards use it (any game's). */
export type Table = Omit<ReturnType<typeof useTable<unknown, unknown>>, 'ask'>;
