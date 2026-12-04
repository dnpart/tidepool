// The page the owner shares with the person choosing the Driftwood palette (Dec 2): the three choices live, in light and
// dark, on Home, under the dogs and cards, and in Bath time, and a place to save their pick. Picks are kept in the
// artifact's `db` (picks/<viewer id>: palette, note, time), which everyone on the page reads and each person writes only
// their own. Built into share.html by `node design/dog-deck/build.mjs`.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Suit } from '../../src/cards/deck';
import { DogArt, type DogProps } from './Dog';
import { DogCard } from './DogCard';
import { Chips, driftwood, HomeMock, type Mode, type Option, OPTION_NAME, OPTION_NOTE, PawTrails, PondBoard, type PondKind, POND_NAME, POND_NOTE, setOption } from './parts';

const PONDS: PondKind[] = ['tub', 'mud', 'rug'];
/** "with Bath time", "with the Mud puddle", "with the Rag rug" */
const withPond = (pond: PondKind) => (pond === 'tub' ? `with ${POND_NAME.tub}` : `with the ${POND_NAME[pond]}`);

const OPTIONS: Option[] = ['seaglass', 'pebble', 'linen'];

/** The cast on the palette's own background. */
const STAGE: { label: string; dog: DogProps }[] = [
  { label: 'The princess', dog: { suit: 'hearts', hat: 'queen' } },
  { label: 'She says hi', dog: { suit: 'hearts', wave: true } },
  { label: 'Her boy, the King', dog: { suit: 'spades', hat: 'king' } },
  { label: 'Her boy', dog: { suit: 'spades' } },
  { label: 'In her bow tie', dog: { suit: 'hearts', bowtie: '#B03A48' } },
];
const HAND: [Suit, number][] = [['hearts', 12], ['spades', 13], ['hearts', 11], ['clubs', 12], ['hearts', 7]];

// ---------- saving picks ----------
type Pick = { palette: Option; pond?: PondKind; note: string; at: number };
interface Db { doc(path: string): { set(d: Record<string, unknown>): Promise<void> }; collection(path: string): { onSnapshot(next: (s: { docs: { id: string; exists: boolean; data(): Record<string, unknown> | undefined }[] }) => void, error?: (e: { code: string }) => void): () => void } }
interface UserApi { id(): Promise<string | null>; profiles(ids: string[]): Promise<Record<string, { name: string }>> }
type ClaudeRuntime = { use(name: string): Promise<unknown> };
const runtime = (): ClaudeRuntime | undefined => (window as unknown as { claude?: ClaudeRuntime }).claude;

type SaveState = 'loading' | 'ready' | 'saving' | 'saved' | 'offline' | 'error';

function usePicks() {
  const [db, setDb] = useState<Db | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [state, setState] = useState<SaveState>('loading');
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let timer: number | undefined;
    let done = false;
    (async () => {
      const c = runtime();
      const [d, u] = c ? await Promise.all([c.use('db') as Promise<Db | null>, c.use('user') as Promise<UserApi | null>]) : [null, null];
      if (done) return;
      const id = u ? await u.id() : null;
      if (!d || !id) { setState('offline'); return; }
      setDb(d); setMe(id); setState('ready');
      timer = window.setTimeout(() => setStale(true), 10000);
      stop = d.collection('picks').onSnapshot((snap) => {
        window.clearTimeout(timer); setStale(false);
        const next: Record<string, Pick> = {};
        for (const doc of snap.docs) {
          const v = doc.data();
          if (doc.exists && v && OPTIONS.includes(v.palette as Option)) {
            next[doc.id] = { palette: v.palette as Option, pond: PONDS.includes(v.pond as PondKind) ? (v.pond as PondKind) : undefined, note: typeof v.note === 'string' ? v.note : '', at: Number(v.at) || 0 };
          }
        }
        setPicks(next);
      }, () => { window.clearTimeout(timer); setStale(true); });
    })();
    return () => { done = true; stop?.(); window.clearTimeout(timer); };
  }, []);

  // Names are resolved on every change of who has picked, never stored
  const ids = Object.keys(picks).sort().join(',');
  useEffect(() => {
    if (!ids) return;
    let live = true;
    (async () => {
      const u = (await runtime()?.use('user')) as UserApi | null;
      if (!u || !live) return;
      const ps = await u.profiles(ids.split(','));
      if (live) setNames(Object.fromEntries(Object.entries(ps).map(([k, p]) => [k, p.name])));
    })();
    return () => { live = false; };
  }, [ids]);

  const save = async (palette: Option, pond: PondKind, note: string) => {
    if (!db || !me) return;
    setState('saving');
    try {
      await db.doc(`picks/${me}`).set({ palette, pond, note: note.slice(0, 500), at: Date.now() });
      setState('saved');
    } catch (e) {
      // A viewer who may only look (or is from outside) can't save: say so and offer the words to send instead
      setState((e as { code?: string }).code === 'invalid_argument' ? 'offline' : 'error');
    }
  };
  return { me, picks, names, state, stale, save };
}

function Strip({ option, mode }: { option: Option; mode: Mode }) {
  const t = driftwood(mode, option);
  return (
    <span className="strip" aria-hidden>
      {[t.bg, t.surface, t.soft, t.sub, t.ink, t.accent].map((c, i) => <i key={i} style={{ background: c }} />)}
    </span>
  );
}

function PickPanel({ option, setOptionState, mode, pond }: { option: Option; setOptionState: (o: Option) => void; mode: Mode; pond: PondKind }) {
  const { me, picks, names, state, stale, save } = usePicks();
  const [note, setNote] = useState('');
  const mine = me ? picks[me] : undefined;
  useEffect(() => { if (mine) setNote(mine.note); }, [mine?.at]);
  const others = Object.entries(picks).sort((a, b) => b[1].at - a[1].at);
  return (
    <section className="panel pick" aria-labelledby="pick-title">
      <h2 id="pick-title">Your pick</h2>
      <div className="choices" role="radiogroup" aria-label="Palette to pick">
        {OPTIONS.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === option} className="choice" onClick={() => setOptionState(o)}>
            <Strip option={o} mode={mode} />
            <b>{OPTION_NAME[o]}</b>
          </button>
        ))}
      </div>
      <label htmlFor="pick-note" className="label">Anything to add? (optional)</label>
      <textarea id="pick-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
        placeholder="What you like about it, or what you'd change" />
      {state === 'offline' ? (
        <p className="note">When you've chosen, just tell the person who sent you this page which palette and pond you picked:
          <span className="sendText">{`I pick ${OPTION_NAME[option]} ${withPond(pond)}${note ? `: ${note}` : ''}`}</span></p>
      ) : (
        <div className="saveRow">
          <button type="button" className="btn" disabled={state === 'loading' || state === 'saving'} onClick={() => save(option, pond, note)}>
            {state === 'saving' ? 'Saving…' : mine ? `Change my pick to ${OPTION_NAME[option]}` : `Pick ${OPTION_NAME[option]}`}
          </button>
          <span className="note" role="status">
            {state === 'loading' ? 'Getting ready…' : state === 'saved' ? `Saved: ${OPTION_NAME[option]} ${withPond(pond)}.` : state === 'error' ? "That didn't save. Try again in a moment." : mine ? `You picked ${OPTION_NAME[mine.palette]}${mine.pond ? ` ${withPond(mine.pond)}` : ''}.` : ''}
          </span>
        </div>
      )}
      {stale && <p className="note">Saved picks can't be reached right now; what shows may be out of date.</p>}
      {others.length > 0 && (
        <div className="picks">
          <span className="label">Picks so far</span>
          <ul>
            {others.map(([id, p]) => (
              <li key={id}>
                <b>{id === me ? 'You' : names[id] || 'Someone'}</b>: {OPTION_NAME[p.palette]}{p.pond ? `, ${POND_NAME[p.pond]}` : ''}{p.note ? <span className="sub"> ("{p.note}")</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function App() {
  const [mode, setMode] = useState<Mode>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [option, setOptionState] = useState<Option>('seaglass');
  const [pond, setPond] = useState<PondKind>('tub');
  setOption(option);
  const T = driftwood(mode, option);
  const style = { '--bg': T.bg, '--surface': T.surface, '--ink': T.ink, '--sub': T.sub, '--accent': T.accent, '--on-accent': T.onAccent, '--soft': T.soft, '--line': T.line, colorScheme: mode } as React.CSSProperties;
  return (
    <div className="app" style={style}>
      <div className="pageTrails"><PawTrails mode={mode} /></div>
      <main>
        <h1>Help pick the Driftwood palette</h1>
        <p className="intro">Driftwood is a new color palette for Tidepool, a little card and board games app, made to go with a new deck of
          pugs and terriers. There are three versions. Try each one with the buttons below, in light and dark, then pick your favorite at the
          bottom of the page.</p>
        <div className="bar">
          <Chips label="Palette" value={option} options={OPTIONS} names={OPTION_NAME} onChange={setOptionState} />
          <Chips label="Light or dark" value={mode} options={['light', 'dark'] as const} names={{ light: 'Light', dark: 'Dark' }} onChange={setMode} />
        </div>
        <p className="note"><b>{OPTION_NAME[option]}:</b> {OPTION_NOTE[option]}</p>

        <h2>Home</h2>
        <p className="note">Light and dark side by side. A puppy wanders across the background, leaving paw prints.</p>
        <div className="homes">
          <HomeMock mode="light" />
          <HomeMock mode="dark" />
        </div>

        <h2>The pups on it</h2>
        <section className="panel stage">
          <div className="poses five">
            {STAGE.map(({ label, dog }) => (
              <figure key={label}>
                <svg width="100%" viewBox="0 -8 64 68" role="img" aria-label={label}><DogArt {...dog} /></svg>
                <figcaption>{label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <div className="table">
          {HAND.map(([s, r]) => <DogCard key={`${s}${r}`} suit={s} rank={r} width={120} />)}
        </div>

        <h2>Pond Hop</h2>
        <p className="note">Three ideas for the Pond Hop board. A marble hops across every few seconds, leaving paw prints.</p>
        <Chips label="Pond" value={pond} options={PONDS} names={POND_NAME} onChange={setPond} />
        <section className="panel board">
          <PondBoard key={`${pond}${option}${mode}`} kind={pond} mode={mode} />
          <p className="note">{POND_NOTE[pond]}</p>
        </section>

        <PickPanel option={option} setOptionState={setOptionState} mode={mode} pond={pond} />
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
