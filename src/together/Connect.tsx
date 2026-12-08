// Play with a friend, inside a game (PLAN.md "Playing together on two phones"): asks for a name the first time, then
// walks both phones through swapping QR codes, and hands the game a Session once both phones are in the same game.
// Lazy-loaded by the game screens, so the QR and camera code only loads when someone wants to play together.
import { useEffect, useId, useRef, useState } from 'react';
import type { DeckId } from '../decks/decks';
import { useSettings } from '../settings/SettingsContext';
import { play } from '../sound/sfx';
import { warmCamera } from './camera';
import { kindOf } from './code';
import { finishHost, host, join, type Link } from './link';
import { QrCode } from './QrCode';
import type { Role } from './race';
import { Scanner } from './Scanner';
import { openSession, type Session, type SessionProblem } from './session';
import styles from './Together.module.css';

type Step =
  | { name: 'name' }
  | { name: 'start' }
  | { name: 'making' }
  | { name: 'hostShow'; code: string }
  | { name: 'hostScan' }
  | { name: 'joinScan' }
  | { name: 'joinShow'; code: string }
  | { name: 'connecting' }
  | { name: 'failed'; why: 'network' | SessionProblem['problem']; title?: string };

/** How long to wait, once the codes are swapped, before saying the phones couldn't connect. */
const CONNECT_MS = 20000;

export interface ConnectProps {
  /** The game's registry id and its name. */
  game: string;
  title: string;
  /** Connecting again after a lost link: each phone keeps the part it had, and the friend's name is known. */
  again?: { role: Role; friend: string };
  onConnected: (session: Session) => void;
  onCancel: () => void;
}

export function Connect({ game, title, again, onConnected, onCancel }: ConnectProps) {
  const { settings, update } = useSettings();
  const headingId = useId();
  const nameId = useId();
  const [step, setStep] = useState<Step>(() => (settings.name.trim() ? { name: 'start' } : { name: 'name' }));
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const linkRef = useRef<Link | null>(null);
  const hostCodeRef = useRef('');
  const handedOver = useRef(false);
  const alive = useRef(true);
  const me = useRef<{ name: string; deck: DeckId }>({ name: settings.name.trim(), deck: settings.deck });
  me.current = { name: settings.name.trim() || draft.trim(), deck: settings.deck };

  const drop = () => {
    if (!handedOver.current) linkRef.current?.pc.close();
    linkRef.current = null;
  };
  useEffect(() => () => {
    alive.current = false;
    drop();
  }, []);

  const onHost = async () => {
    setNote(null);
    setStep({ name: 'making' });
    await warmCamera();
    const made = await host();
    if (!alive.current) return made.link.pc.close();
    linkRef.current = made.link;
    hostCodeRef.current = made.code;
    setStep({ name: 'hostShow', code: made.code });
  };

  // Connecting again skips the choice: each phone takes the part it had
  const begun = useRef(false);
  useEffect(() => {
    if (!again || step.name !== 'start' || begun.current) return;
    begun.current = true;
    if (again.role === 'host') onHost();
    else setStep({ name: 'joinScan' });
  });

  /** Once the codes are swapped: wait for the line, say hello, and hand the game the session. */
  const whenOpen = (link: Link, role: Role) => {
    const timer = setTimeout(() => alive.current && !handedOver.current && setStep({ name: 'failed', why: 'network' }), CONNECT_MS);
    link.open
      .then((channel) => openSession(link, channel, role, { game, title, ...me.current }))
      .then((result) => {
        clearTimeout(timer);
        if (!alive.current) return;
        if ('problem' in result) {
          link.pc.close();
          setStep({ name: 'failed', why: result.problem, title: 'title' in result ? result.title : undefined });
          return;
        }
        handedOver.current = true;
        play('foundation');
        onConnected(result);
      })
      .catch(() => {
        clearTimeout(timer);
        if (alive.current) setStep({ name: 'failed', why: 'network' });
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
      return setStep(again ? { name: 'joinScan' } : { name: 'start' });
    }
    setStep({ name: 'making' });
    const made = await join(code);
    if (!alive.current) return made?.link.pc.close();
    if (!made) {
      setNote('That isn’t a Tidepool code. Scan the code on the other phone’s screen.');
      return setStep(again ? { name: 'joinScan' } : { name: 'start' });
    }
    linkRef.current = made.link;
    setNote(null);
    setStep({ name: 'joinShow', code: made.code });
    whenOpen(made.link, 'guest');
  };

  const tryAgain = () => {
    drop();
    setNote(null);
    begun.current = false;
    setStep({ name: 'start' });
  };

  const saveName = () => {
    const name = draft.trim();
    if (!name) return;
    update({ name });
    setStep({ name: 'start' });
  };

  const friend = again?.friend;
  const failedTitle =
    step.name !== 'failed' ? '' : step.why === 'otherGame' ? `The other phone is in ${step.title}` : step.why === 'version' ? 'The phones have different versions' : 'The phones couldn’t connect';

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

        {step.name === 'start' && !again && (
          <>
            <h2 id={headingId} className={styles.heading}>Play {title} with a friend</h2>
            <ol className={styles.steps}>
              <li>Put both phones on the same Wi-Fi, or turn on one phone&rsquo;s hotspot and join it with the other. No internet needed.</li>
              <li>Open {title} on both phones and choose Play with a friend.</li>
              <li>On one phone, tap <b>Start</b>. On the other, tap <b>Join</b>. Each phone then scans the other&rsquo;s code.</li>
            </ol>
            {note && <p className={styles.note} role="status">{note}</p>}
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={onHost} autoFocus>Start</button>
              <button type="button" className={styles.secondary} onClick={() => { setNote(null); setStep({ name: 'joinScan' }); }}>Join</button>
            </div>
          </>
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
            <p className={styles.sub}>
              {step.why === 'otherGame'
                ? `Open ${title} on both phones, choose Play with a friend, and try again.`
                : step.why === 'version'
                  ? 'Close Tidepool on both phones and open it again (or tap Restart on Home if it says a new version is ready), then try again.'
                  : 'Check that both phones are on the same Wi-Fi. Some Wi-Fi (guest, hotel and café networks) keeps phones apart; a phone’s hotspot usually works instead.'}
            </p>
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={tryAgain} autoFocus>Try again</button>
            </div>
          </>
        )}

        {step.name !== 'name' && (
          <button type="button" className={styles.link} onClick={onCancel}>
            {step.name === 'start' || step.name === 'failed' ? 'Not now' : 'Cancel'}
          </button>
        )}
      </section>
    </div>
  );
}
