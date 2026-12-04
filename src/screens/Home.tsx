import { useState } from 'react';
import { ChevronRight, SlidersIcon } from '../art/icons';
import { hrefFor } from '../app/router';
import { applyUpdate, useUpdateReady } from '../app/updates';
import { hasUnseenUpdates } from '../app/whatsNew';
import { DECKS, restingEyes } from '../decks/decks';
import { DeckCreature } from '../decks/DeckCreature';
import { useDeck } from '../decks/useDeck';
import { GAMES } from '../games/registry';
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

        <div className={styles.sectionRow}>
          <h2 className={styles.sectionTitle}>Your games</h2>
          <span className={styles.count}>{GAMES.length} {GAMES.length === 1 ? 'game' : 'games'}</span>
        </div>

        <ul className={styles.list}>
          {GAMES.map(({ id, title, description, icon: Icon }) => (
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
          ))}
        </ul>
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
