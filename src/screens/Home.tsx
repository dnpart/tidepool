import { useEffect, useRef, useState } from 'react';
import { ChevronRight, SlidersIcon } from '../art/icons';
import { move, useGameOrder } from '../app/gameOrder';
import { hrefFor } from '../app/router';
import { applyUpdate, useUpdateReady } from '../app/updates';
import { hasUnseenUpdates } from '../app/whatsNew';
import { DECKS, restingEyes } from '../decks/decks';
import { DeckCreature } from '../decks/DeckCreature';
import { useDeck } from '../decks/useDeck';
import { findGame, GAMES } from '../games/registry';
import { useSettings } from '../settings/SettingsContext';
import { displayName } from '../settings/settings';
import { useTheme } from '../theme/ThemeProvider';
import buttons from './Buttons.module.css';
import styles from './Home.module.css';
import { Tips } from './Tips';

/** When a new version of Tidepool has downloaded: one tap restarts into it. Only on Home, so it never interrupts a game. */
function UpdateBar() {
  const ready = useUpdateReady();
  if (!ready) return null;
  return (
    <section className={`panel ${styles.update}`} aria-label="Update">
      <p className={styles.updateText} role="status">A new version of Tidepool is ready.</p>
      <button type="button" className={styles.updateButton} onClick={applyUpdate}>Restart</button>
    </section>
  );
}

type Step = 'top' | 'up' | 'down';
const STEP_LABEL: Record<Step, string> = { top: 'Move to top', up: 'Move up', down: 'Move down' };
const STEP_ICON: Record<Step, React.ReactElement> = {
  top: <><path d="M6 5h12" /><path d="M12 19V9M7 14l5-5 5 5" /></>,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
};

/**
 * The games, in the player's order. Arrange turns each row into its name and three buttons (to the top, up, down);
 * Done goes back. Focus stays on the button that was pressed, or moves to one that still works at the ends.
 */
function Games({ deck }: { deck: (typeof DECKS)[keyof typeof DECKS] }) {
  const { order, set, reset, custom } = useGameOrder(GAMES.map((g) => g.id));
  const [arranging, setArranging] = useState(false);
  const [said, setSaid] = useState('');
  const focusNext = useRef<{ id: string; step: Step } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const want = focusNext.current;
    if (!want || !listRef.current) return;
    focusNext.current = null;
    const i = order.indexOf(want.id);
    const step = (want.step !== 'down' && i === 0) ? 'down' : want.step === 'down' && i === order.length - 1 ? 'up' : want.step;
    listRef.current.querySelector<HTMLButtonElement>(`[data-game="${want.id}"][data-step="${step}"]`)?.focus();
  });

  const onStep = (id: string, step: Step) => {
    const i = order.indexOf(id);
    const to = step === 'top' ? 0 : step === 'up' ? i - 1 : i + 1;
    if (to < 0 || to >= order.length || to === i) return;
    set(move(order, i, to));
    focusNext.current = { id, step };
    setSaid(`${findGame(id)?.title} moved to ${to + 1} of ${order.length}`);
  };

  return (
    <>
      <div className={styles.sectionRow}>
        <h2 className={styles.sectionTitle}>Your games</h2>
        <span className={styles.count}>{GAMES.length} {GAMES.length === 1 ? 'game' : 'games'}</span>
        <button type="button" className={styles.arrange} aria-pressed={arranging} onClick={() => setArranging((a) => !a)}>
          {arranging ? 'Done' : 'Arrange'}
        </button>
      </div>
      {arranging && <p className={styles.arrangeHint}>Move the games you play most to the top.</p>}

      <ul ref={listRef} className={styles.list}>
        {order.map((id, i) => {
          const game = findGame(id);
          if (!game) return null;
          const { title, description, icon: Icon } = game;
          if (arranging) {
            return (
              <li key={id} className={`${styles.row} ${styles.arrangeRow}`}>
                <span className={styles.tile}><Icon size={40} /></span>
                <span className={`${styles.rowText} ${styles.rowTitle}`}>{title}</span>
                <span className={styles.steps}>
                  {(['top', 'up', 'down'] as const).map((step) => {
                    const off = step === 'down' ? i === order.length - 1 : i === 0;
                    return (
                      <button key={step} type="button" className={styles.step} data-game={id} data-step={step} disabled={off}
                        aria-label={`${STEP_LABEL[step]}: ${title}`} onClick={() => onStep(id, step)}>
                        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
                          strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">{STEP_ICON[step]}</svg>
                      </button>
                    );
                  })}
                </span>
              </li>
            );
          }
          return (
            <li key={id}>
              <a className={styles.row} href={hrefFor({ name: 'play', gameId: id })}>
                <span className={styles.tile}><Icon size={40} /></span>
                <span className={styles.rowText}>
                  <span className={styles.rowTitle}>{title}</span>
                  <span className={styles.rowSub}>{description(deck)}</span>
                </span>
                <ChevronRight className={styles.chevron} />
              </a>
            </li>
          );
        })}
      </ul>
      {arranging && (
        <div className={styles.arrangeButtons}>
          {custom && (
            <button type="button" className={styles.arrangeSecondary} onClick={() => {
              reset();
              setSaid('Back to the usual order');
            }}>
              Reset to the usual order
            </button>
          )}
          <button type="button" className={styles.arrangeDone} onClick={() => setArranging(false)}>Done</button>
        </div>
      )}
      <p className={styles.hidden} role="status">{said}</p>
    </>
  );
}

export function Home() {
  const { settings } = useSettings();
  const [unseen] = useState(hasUnseenUpdates);
  const { octo, octo2, manta } = useTheme();
  const deckId = useDeck();
  const deck = DECKS[deckId];
  return (
    <>
      <main className={`screen ${styles.home}`}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>TIDEPOOL</p>
            <h1 className={styles.title}>Hi, {displayName(settings)}</h1>
          </div>
          <a className={`${buttons.iconButton} ${buttons.dotted}`} href={hrefFor({ name: 'settings' })}
            aria-label={unseen ? "Settings, with something new in What's new" : 'Settings'}>
            <SlidersIcon />
            {unseen && <span className="newDot" aria-hidden="true" />}
          </a>
        </header>

        <UpdateBar />

        <Tips />

        <Games deck={deck} />
      </main>

      <div className={styles.decor} aria-hidden="true">
        <DeckCreature
          sea={{ kind: 'octopus', color: octo2, eyes: 'happy' }}
          arctic={{ kind: 'fox', suit: 'diamonds' }}
          garden={{ team: 'red', suit: 'diamonds', eyes: restingEyes(deckId) }}
          size={66}
        />
        {/* The sleepy owl sits 6px higher in the mockup, against the manta's 14px */}
        <DeckCreature
          sea={{ kind: 'manta', color: manta, eyes: 'sleepy' }}
          arctic={{ kind: 'owl', suit: 'spades', eyes: 'sleepy' }}
          garden={{ team: 'sleeper', eyes: 'sleepy' }}
          size={88}
          gardenSize={76}
          arcticSize={80}
          arcticStyle={{ marginTop: -6 }}
        />
        <DeckCreature
          sea={{ kind: 'octopus', color: octo, eyes: 'happy' }}
          arctic={{ kind: 'fox', suit: 'hearts' }}
          garden={{ team: 'red', suit: 'hearts', eyes: restingEyes(deckId) }}
          size={66}
        />
      </div>
    </>
  );
}
