// Play with a friend, inside a game (PLAN.md "Playing together on two phones" and "Playing online with room codes"):
// asks for a name the first time, then connects the phones online by room code (the default) or nearby by swapping QR
// codes, and hands the game a Session once both phones are in the same game. Lazy-loaded by the game screens, so the
// QR, camera and room code only loads when someone wants to play together.
import { useEffect, useId, useRef, useState } from 'react';
import type { DeckId } from '../decks/decks';
import { findGame } from '../games/registry';
import { useSettings } from '../settings/SettingsContext';
import { play } from '../sound/sfx';
import { warmCamera } from './camera';
import { kindOf } from './code';
import { accept, answer, finishHost, host, join, offer, type Link } from './link';
import { QrCode } from './QrCode';
import type { Role } from './race';
import { Scanner } from './Scanner';
import { iceServers, joinLink, joinRoom, makeRoom, normalizeCode, ROOM_MINUTES, type RoomEvent, type RoomLine, type RoomProblem } from './rooms';
import { openSession, PROTOCOL, type Session, type SessionProblem } from './session';
import styles from './Together.module.css';

type Why = 'network' | 'online' | 'offline' | 'expired' | 'hostLeft' | Exclude<RoomProblem, 'busy'> | SessionProblem['problem'];

type Step =
  | { name: 'name' }
  | { name: 'start' }
  | { name: 'nearby' }
  | { name: 'opening' }
  | { name: 'room'; code: string }
  | { name: 'enterCode' }
  | { name: 'finding'; waiting?: boolean }
  | { name: 'making' }
  | { name: 'hostShow'; code: string }
  | { name: 'hostScan' }
  | { name: 'joinScan' }
  | { name: 'joinShow'; code: string }
  | { name: 'connecting' }
  | { name: 'failed'; why: Why; title?: string };

/** How long to wait, once the codes are swapped, before saying the phones couldn't connect. */
const CONNECT_MS = 20000;
/** Connecting again online: how long the friend's phone keeps looking for the host's room. */
const REJOIN_MS = 90000;
const REJOIN_EVERY_MS = 1500;

/** An offer or answer passed through a room. */
type Signal = { kind: 'offer' | 'answer'; sdp: string };
const isSignal = (d: unknown, kind: Signal['kind']): d is Signal =>
  !!d && typeof d === 'object' && (d as Signal).kind === kind && typeof (d as Signal).sdp === 'string';

export interface ConnectProps {
  /** The game's registry id and its name. */
  game: string;
  title: string;
  /** Connecting again after a lost link: each phone keeps the part it had (and the room, online), and the friend's name is known. */
  again?: { role: Role; friend: string; room?: string };
  /** A join link opened the game: join this room. */
  joinCode?: string;
  /**
   * A game for more than two phones (Pond Hop): the host's room takes up to `seats - 1` friends, each handed over with
   * onConnected as it connects, until the host taps Everyone's in (or, connecting again, until `expect` are back); then
   * onDone. A friend's phone, or nearby, connects one friend and calls onDone straight after onConnected.
   */
  table?: { seats: number; expect?: number; onDone: () => void };
  onConnected: (session: Session) => void;
  onCancel: () => void;
}

export function Connect({ game, title, again, joinCode, table, onConnected, onCancel }: ConnectProps) {
  const { settings, update } = useSettings();
  /** A table for more than two (Pond Hop, Fishy); Go's table is two, worded like a race. */
  const many = !!table && table.seats > 2;
  const headingId = useId();
  const nameId = useId();
  const codeId = useId();
  const [typed, setTyped] = useState(joinCode ?? '');
  const roomRef = useRef<RoomLine | null>(null);
  /** Which way the phones are connecting, for the right words and Try again. */
  const via = useRef<'online' | 'nearby'>(again && !again.room ? 'nearby' : 'online');
  const [step, setStep] = useState<Step>(() => (settings.name.trim() ? { name: 'start' } : { name: 'name' }));
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const linkRef = useRef<Link | null>(null);
  /** A table's room: the link being made to each friend, by their place in the room, and the names of those in. */
  const pendingLinks = useRef(new Map<number, Link>());
  const [arrived, setArrived] = useState<string[]>([]);
  const arrivedRef = useRef(0);
  const hostCodeRef = useRef('');
  const handedOver = useRef(false);
  const alive = useRef(true);
  const me = useRef<{ name: string; deck: DeckId }>({ name: settings.name.trim(), deck: settings.deck });
  me.current = { name: settings.name.trim() || draft.trim(), deck: settings.deck };

  const closeRoom = () => {
    roomRef.current?.close();
    roomRef.current = null;
  };
  const drop = () => {
    if (!handedOver.current) linkRef.current?.pc.close();
    linkRef.current = null;
    pendingLinks.current.forEach((l) => l.pc.close());
    pendingLinks.current.clear();
    closeRoom();
  };
  /** A table's host is done taking friends: the room closes and the game takes over. */
  const finishTable = () => {
    handedOver.current = true;
    drop();
    table?.onDone();
  };
  useEffect(() => () => {
    alive.current = false;
    drop();
  }, []);

  const fail = (why: Why, title?: string) => {
    if (!alive.current || handedOver.current) return;
    drop();
    setStep({ name: 'failed', why, title });
  };

  const onHost = async () => {
    via.current = 'nearby';
    setNote(null);
    setStep({ name: 'making' });
    await warmCamera();
    const made = await host();
    if (!alive.current) return made.link.pc.close();
    linkRef.current = made.link;
    hostCodeRef.current = made.code;
    setStep({ name: 'hostShow', code: made.code });
  };

  // Connecting again skips the choice: each phone takes the part it had (online, the host asks for the same room and
  // the friend's phone waits for it); a join link goes straight to its room
  const begun = useRef(false);
  const linkCode = joinCode ? normalizeCode(joinCode) : null;
  useEffect(() => {
    if (step.name !== 'start' || begun.current) return;
    if (again) {
      begun.current = true;
      if (again.room) return again.role === 'host' ? onMakeRoom(again.room) : onJoinRoom(again.room, true);
      if (again.role === 'host') onHost();
      else setStep({ name: 'joinScan' });
    } else if (linkCode) {
      begun.current = true;
      onJoinRoom(linkCode);
    }
  });

  /** Online, the first phone: makes a room, shows its code, and sends the friend an offer once they're in. */
  const onMakeRoom = (want?: string) => {
    via.current = 'online';
    drop();
    setNote(null);
    setStep({ name: 'opening' });
    const ice = iceServers();
    const line = makeRoom(game, PROTOCOL, table?.seats ?? 2, want);
    roomRef.current = line;
    let code = '';
    line.listen(async (e) => {
      if (roomRef.current !== line || !alive.current || handedOver.current) return;
      if (table) return tableRoomEvent(line, e, code, (c) => (code = c));
      if (e.t === 'room') {
        code = e.code;
        setStep({ name: 'room', code });
      } else if (e.t === 'joined') {
        linkRef.current?.pc.close();
        setNote(null);
        setStep({ name: 'connecting' });
        const made = await offer(await ice);
        if (roomRef.current !== line) return made.link.pc.close();
        linkRef.current = made.link;
        line.send({ kind: 'offer', sdp: made.sdp } satisfies Signal, e.id);
      } else if (e.t === 'from') {
        const link = linkRef.current;
        if (!link || !isSignal(e.data, 'answer')) return;
        await accept(link, e.data.sdp);
        whenOpen(link, 'host', code);
      } else if (e.t === 'left') {
        linkRef.current?.pc.close();
        linkRef.current = null;
        setNote(again ? null : 'Your friend left the room. It’s still open if they come back.');
        setStep({ name: 'room', code });
      } else if (e.t === 'expired') fail('expired');
      else if (e.t === 'error' || (e.t === 'gone' && !linkRef.current)) fail('offline');
    });
  };

  /**
   * A table's room on the host: every friend who joins gets their own link (an offer through the room, their answer
   * back), handed to the game as soon as it opens. The room stays open for more until Everyone's in.
   */
  const tableRoomEvent = async (line: RoomLine, e: RoomEvent, code: string, setCode: (c: string) => void) => {
    const links = pendingLinks.current;
    if (e.t === 'room') {
      setCode(e.code);
      setStep({ name: 'room', code: e.code });
    } else if (e.t === 'joined') {
      links.get(e.id)?.pc.close();
      const made = await offer(await iceServers());
      if (roomRef.current !== line || handedOver.current) return made.link.pc.close();
      links.set(e.id, made.link);
      setNote(null);
      line.send({ kind: 'offer', sdp: made.sdp } satisfies Signal, e.id);
    } else if (e.t === 'from') {
      const link = links.get(e.from);
      if (!link || !isSignal(e.data, 'answer')) return;
      await accept(link, e.data.sdp);
      const timer = setTimeout(() => link.pc.close(), CONNECT_MS);
      link.open
        .then((channel) => {
          // Open: the friend closing their line to the room now is just them leaving it, not giving up
          if (links.get(e.from) === link) links.delete(e.from);
          return openSession(link, channel, 'host', { game, title, ...me.current });
        })
        .then((result) => {
          clearTimeout(timer);
          if (!alive.current || handedOver.current || 'problem' in result) return link.pc.close();
          play('foundation');
          onConnected(Object.assign(result, { room: code }));
          arrivedRef.current += 1;
          setArrived((names) => [...names, result.friend.name]);
          if (arrivedRef.current >= (table?.expect ?? (table?.seats ?? 2) - 1)) finishTable();
        })
        .catch(() => {
          clearTimeout(timer);
          if (links.get(e.from) === link) links.delete(e.from);
          setNote('A friend’s phone couldn’t connect. They can join again with the same code.');
        });
    } else if (e.t === 'left') {
      // A friend who's in closes their line to the room; one still connecting gave up
      const link = links.get(e.id);
      if (link) {
        link.pc.close();
        links.delete(e.id);
      }
    } else if (e.t === 'expired') {
      if (arrivedRef.current > 0) finishTable();
      else fail('expired');
    } else if (e.t === 'error' || e.t === 'gone') {
      if (arrivedRef.current > 0) finishTable();
      else fail('offline');
    }
  };

  /** Online, the second phone: joins the room and answers the host's offer. */
  const onJoinRoom = (code: string, waitForHost = false) => {
    via.current = 'online';
    drop();
    setNote(null);
    setStep({ name: 'finding', waiting: waitForHost });
    const ice = iceServers();
    const until = Date.now() + REJOIN_MS;
    const attempt = () => {
      const line = joinRoom(code, game, PROTOCOL);
      roomRef.current = line;
      let settled = false;
      line.listen(async (e) => {
        if (roomRef.current !== line || !alive.current || handedOver.current || settled) return;
        if (e.t === 'from') {
          if (!isSignal(e.data, 'offer')) return;
          setStep({ name: 'connecting' });
          linkRef.current?.pc.close();
          const made = await answer(e.data.sdp, await ice);
          if (roomRef.current !== line) return made.link.pc.close();
          linkRef.current = made.link;
          line.send({ kind: 'answer', sdp: made.sdp } satisfies Signal);
          whenOpen(made.link, 'guest', code);
        } else if (e.t === 'error') {
          settled = true;
          if (e.why === 'noRoom' && waitForHost && Date.now() < until) {
            roomRef.current = null;
            setTimeout(() => alive.current && !handedOver.current && attempt(), REJOIN_EVERY_MS);
          } else if (e.why === 'otherGame') fail('otherGame', findGame(e.game ?? '')?.title ?? 'another game');
          else fail(e.why === 'busy' ? 'offline' : e.why);
        } else if (e.t === 'closed') {
          settled = true;
          if (!linkRef.current) fail('hostLeft');
        } else if (e.t === 'expired') {
          settled = true;
          fail('expired');
        } else if (e.t === 'gone' && !linkRef.current) {
          settled = true;
          fail('offline');
        }
      });
    };
    attempt();
  };

  const submitCode = () => {
    const code = normalizeCode(typed);
    if (!code) return setNote('A room code is four letters and numbers, like K7MQ.');
    onJoinRoom(code);
  };

  const share = async (code: string) => {
    const url = joinLink(game, code);
    const text = `Play ${title} with me in Tidepool! Room code ${code}`;
    try {
      if (navigator.share) return await navigator.share({ title: 'Tidepool', text, url });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(`${text}: ${url}`);
      setNote('Link copied. Paste it in a message to your friend.');
    } catch {
      setNote(`Send your friend this link: ${url}`);
    }
  };

  /** Once the codes are swapped: wait for the line, say hello, and hand the game the session. */
  const whenOpen = (link: Link, role: Role, room?: string) => {
    const network: Why = room ? 'online' : 'network';
    const timer = setTimeout(() => fail(network), CONNECT_MS);
    link.open
      .then((channel) => openSession(link, channel, role, { game, title, ...me.current }))
      .then((result) => {
        clearTimeout(timer);
        if (!alive.current) return;
        if ('problem' in result) {
          link.pc.close();
          return fail(result.problem, 'title' in result ? result.title : undefined);
        }
        handedOver.current = true;
        closeRoom();
        play('foundation');
        onConnected(room ? Object.assign(result, { room }) : result);
        table?.onDone();
      })
      .catch(() => {
        clearTimeout(timer);
        fail(network);
      });
  };

  const onHostScanned = async (code: string) => {
    const link = linkRef.current;
    if (!link) return;
    if (kindOf(code) === 'offer') {
      setNote('That phone tapped Start too. On the other phone, tap Join instead.');
      return setStep({ name: 'hostShow', code: hostCodeRef.current });
    }
    if (!(await finishHost(link, code))) {
      setNote('That isn’t a Tidepool code. Scan the code on the other phone’s screen.');
      return setStep({ name: 'hostScan' });
    }
    setNote(null);
    setStep({ name: 'connecting' });
    whenOpen(link, 'host');
  };

  const onJoinScanned = async (code: string) => {
    if (kindOf(code) === 'answer') {
      setNote('That code is for the first phone. Scan the code on the phone that tapped Start.');
      return setStep(again ? { name: 'joinScan' } : { name: 'nearby' });
    }
    via.current = 'nearby';
    setStep({ name: 'making' });
    const made = await join(code);
    if (!alive.current) return made?.link.pc.close();
    if (!made) {
      setNote('That isn’t a Tidepool code. Scan the code on the other phone’s screen.');
      return setStep(again ? { name: 'joinScan' } : { name: 'nearby' });
    }
    linkRef.current = made.link;
    setNote(null);
    setStep({ name: 'joinShow', code: made.code });
    whenOpen(made.link, 'guest');
  };

  const tryAgain = () => {
    const why = step.name === 'failed' ? step.why : null;
    drop();
    setNote(null);
    begun.current = false;
    if (again) return setStep({ name: 'start' });
    if (why === 'noRoom') return setStep({ name: 'enterCode' });
    setStep(via.current === 'nearby' ? { name: 'nearby' } : { name: 'start' });
  };

  const saveName = () => {
    const name = draft.trim();
    if (!name) return;
    update({ name });
    setStep({ name: 'start' });
  };

  const nearbyInstead = () => {
    drop();
    setNote(null);
    via.current = 'nearby';
    setStep({ name: 'nearby' });
  };

  const friend = again?.friend;
  const FAILED: Record<Why, [string, string]> = {
    otherGame: [`The other phone is in ${step.name === 'failed' ? step.title : ''}`, `Open ${title} on both phones, choose Play with a friend, and try again.`],
    version: ['The phones have different versions', 'Close Tidepool on both phones and open it again (or tap Restart on Home if it says a new version is ready), then try again.'],
    network: ['The phones couldn’t connect', 'Check that both phones are on the same Wi-Fi. Some Wi-Fi (guest, hotel and café networks) keeps phones apart; a phone’s hotspot usually works instead.'],
    silent: ['The phones couldn’t connect', 'Check that both phones are on the same Wi-Fi. Some Wi-Fi (guest, hotel and café networks) keeps phones apart; a phone’s hotspot usually works instead.'],
    online: ['The phones couldn’t connect', 'Some networks, often mobile data, keep phones from reaching each other. Try again, or try with both phones on Wi-Fi. If you’re together, scan codes instead.'],
    offline: ['Tidepool couldn’t reach the room service', 'Check that this phone is online. With no internet, play nearby instead: both phones on the same Wi-Fi or one phone’s hotspot.'],
    noRoom: ['There’s no room with that code', `Check the code with your friend. A room closes after ${ROOM_MINUTES} minutes, or when the phone that made it leaves.`],
    full: ['That room is full', 'Ask your friend for their room’s code, or make a new room.'],
    expired: ['The room closed', `A room waits ${ROOM_MINUTES} minutes for a friend. Make a new one when you’re both ready.`],
    hostLeft: [friend ? `${friend} closed the room` : 'Your friend closed the room', 'Ask them to make a new room, then join it with its code.'],
  };
  if (via.current === 'online') FAILED.silent = FAILED.online;
  const [failedTitle, failedSub] = step.name === 'failed' ? FAILED[step.why] : ['', ''];

  return (
    <div className={styles.backdrop}>
      <section className={`panel ${styles.sheet}`} role="dialog" aria-modal="true" aria-labelledby={headingId}>
        {step.name === 'name' && (
          <>
            <h2 id={headingId} className={styles.heading}>What should your friend see you as?</h2>
            <p className={styles.sub}>Your friend&rsquo;s phone shows this name. You can change it later in Settings.</p>
            <label htmlFor={nameId} className={styles.hidden}>Your name</label>
            <input
              id={nameId}
              className={styles.input}
              value={draft}
              maxLength={24}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
            />
            <div className={styles.buttons}>
              <button type="button" className={styles.secondary} onClick={onCancel}>Cancel</button>
              <button type="button" className={styles.primary} onClick={saveName} disabled={!draft.trim()}>Next</button>
            </div>
          </>
        )}

        {step.name === 'start' && !again && !(linkCode && !begun.current) && (
          <>
            <h2 id={headingId} className={styles.heading}>Play {title} with {many ? 'friends' : 'a friend'}</h2>
            <p className={styles.sub}>
              {many
                ? `Your friends can be anywhere with internet. One of you makes a room, and up to ${table.seats - 1} others join it with the room’s code.`
                : 'Your friend can be anywhere with internet. One of you makes a room, and the other joins it with the room’s code.'}
            </p>
            {note && <p className={styles.note} role="status">{note}</p>}
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={() => onMakeRoom()} autoFocus>Make a room</button>
              <button type="button" className={styles.secondary} onClick={() => { setNote(null); setStep({ name: 'enterCode' }); }}>Join a room</button>
            </div>
            <button type="button" className={styles.link} onClick={nearbyInstead}>Together with no internet? Scan codes instead</button>
          </>
        )}

        {step.name === 'nearby' && (
          <>
            <h2 id={headingId} className={styles.heading}>Play nearby, with no internet</h2>
            <ol className={styles.steps}>
              <li>Put both phones on the same Wi-Fi, or turn on one phone&rsquo;s hotspot and join it with the other. No internet needed.</li>
              <li>Open {title} on both phones and choose Play with {many ? 'friends' : 'a friend'}, then Scan codes instead.</li>
              <li>On one phone, tap <b>Start</b>. On the other, tap <b>Join</b>. Each phone then scans the other&rsquo;s code.</li>
            </ol>
            {many && <p className={styles.sub}>Scanning codes links two phones. For more players, play online.</p>}
            {note && <p className={styles.note} role="status">{note}</p>}
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={onHost} autoFocus>Start</button>
              <button type="button" className={styles.secondary} onClick={() => { setNote(null); setStep({ name: 'joinScan' }); }}>Join</button>
            </div>
            <button type="button" className={styles.link} onClick={() => { setNote(null); via.current = 'online'; setStep({ name: 'start' }); }}>Play online instead</button>
          </>
        )}

        {step.name === 'opening' && <p id={headingId} className={styles.waiting} role="status">Making a room…</p>}

        {step.name === 'room' && (
          <>
            <h2 id={headingId} className={styles.heading}>{friend ? `Waiting for ${friend}` : 'Your room is ready'}</h2>
            <p className={styles.roomCode} aria-label={`Room code ${step.code.split('').join(' ')}`}>{step.code}</p>
            <p className={styles.sub}>
              {friend
                ? `On ${friend}’s phone, tap Connect again. It finds this room by itself.`
                : many
                  ? `Tell your friends this code. On their phones: open ${title}, tap Play with friends, then Join a room.`
                  : `Tell your friend this code. On their phone: open ${title}, tap Play with a friend, then Join a room.`}
            </p>
            {table && arrived.length > 0 && (
              <p className={styles.arrived} role="status">
                {arrived.length === 1 ? `${arrived[0]} is in.` : `${arrived.slice(0, -1).join(', ')} and ${arrived[arrived.length - 1]} are in.`}
              </p>
            )}
            {note && <p className={styles.note} role="status">{note}</p>}
            {!friend && (
              <div className={styles.buttons}>
                <button
                  type="button"
                  className={table && arrived.length > 0 ? styles.secondary : styles.primary}
                  onClick={() => share(step.code)}
                  autoFocus
                >
                  Send the code
                </button>
                {table && arrived.length > 0 && (
                  <button type="button" className={styles.primary} onClick={finishTable}>Everyone&rsquo;s in</button>
                )}
              </div>
            )}
            {!(table && arrived.length >= table.seats - 1) && (
              <p className={styles.waiting} role="status">
                {many && !friend ? 'Waiting for friends…' : 'Waiting for your friend…'} The room stays open for {ROOM_MINUTES} minutes.
              </p>
            )}
          </>
        )}

        {step.name === 'enterCode' && (
          <>
            <h2 id={headingId} className={styles.heading}>Join a room</h2>
            <label htmlFor={codeId} className={styles.sub}>Type the code your friend&rsquo;s phone shows.</label>
            <input
              id={codeId}
              className={`${styles.input} ${styles.codeInput}`}
              value={typed}
              maxLength={6}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="go"
              placeholder="K7MQ"
              autoFocus
              onChange={(e) => { setTyped(e.target.value.toUpperCase()); setNote(null); }}
              onKeyDown={(e) => e.key === 'Enter' && submitCode()}
            />
            {note && <p className={styles.note} role="status">{note}</p>}
            <div className={styles.buttons}>
              <button type="button" className={styles.secondary} onClick={() => { setNote(null); setStep({ name: 'start' }); }}>Back</button>
              <button type="button" className={styles.primary} onClick={submitCode} disabled={!normalizeCode(typed)}>Join</button>
            </div>
          </>
        )}

        {step.name === 'finding' && (
          <p id={headingId} className={styles.waiting} role="status">
            {step.waiting && friend ? `Waiting for ${friend} to tap Connect again…` : 'Looking for the room…'}
          </p>
        )}

        {step.name === 'making' && <p id={headingId} className={styles.waiting} role="status">Getting a code ready…</p>}

        {step.name === 'hostShow' && (
          <>
            <h2 id={headingId} className={styles.heading}>1. Let the other phone scan this</h2>
            <p className={styles.sub}>
              {friend ? `On ${friend}’s phone, tap Connect again and point it at this code.` : 'On the other phone, tap Join and point it at this code.'}
            </p>
            <div className={styles.qr}><QrCode text={step.code} size={280} label="Code for the other phone to scan" /></div>
            {note && <p className={styles.note} role="status">{note}</p>}
            <p className={styles.sub}>When the other phone shows a code, tap below.</p>
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={() => setStep({ name: 'hostScan' })} autoFocus>Scan their code</button>
            </div>
          </>
        )}

        {step.name === 'hostScan' && (
          <>
            <h2 id={headingId} className={styles.heading}>2. Scan the other phone&rsquo;s code</h2>
            <Scanner onCode={onHostScanned} />
            {note && <p className={styles.note} role="status">{note}</p>}
            <div className={styles.buttons}>
              <button type="button" className={styles.secondary} onClick={() => setStep({ name: 'hostShow', code: hostCodeRef.current })}>
                Show my code again
              </button>
            </div>
          </>
        )}

        {step.name === 'joinScan' && (
          <>
            <h2 id={headingId} className={styles.heading}>
              {friend ? `1. Scan the code on ${friend}’s phone` : '1. Scan the first phone’s code'}
            </h2>
            {friend && <p className={styles.sub}>On {friend}&rsquo;s phone, tap Connect again first.</p>}
            <Scanner onCode={onJoinScanned} />
            {note && <p className={styles.note} role="status">{note}</p>}
          </>
        )}

        {step.name === 'joinShow' && (
          <>
            <h2 id={headingId} className={styles.heading}>2. Now let the first phone scan this</h2>
            <div className={styles.qr}><QrCode text={step.code} size={280} label="Code for the first phone to scan" /></div>
            <p className={styles.waiting} role="status">Waiting for the first phone…</p>
          </>
        )}

        {step.name === 'connecting' && <p id={headingId} className={styles.waiting} role="status">Connecting…</p>}

        {step.name === 'failed' && (
          <>
            <h2 id={headingId} className={styles.heading}>{failedTitle}</h2>
            <p className={styles.sub}>{failedSub}</p>
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={tryAgain} autoFocus>Try again</button>
            </div>
            {!again && via.current === 'online' && (step.why === 'online' || step.why === 'offline') && (
              <button type="button" className={styles.link} onClick={nearbyInstead}>Scan codes instead</button>
            )}
          </>
        )}

        {step.name !== 'name' && !(table && arrived.length > 0) && (
          <button type="button" className={styles.link} onClick={onCancel}>
            {step.name === 'start' || step.name === 'nearby' || step.name === 'failed' ? 'Not now' : 'Cancel'}
          </button>
        )}
      </section>
    </div>
  );
}
