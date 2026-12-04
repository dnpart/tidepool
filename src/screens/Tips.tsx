import { useEffect, useRef, useState, type ReactNode } from 'react';
import { hrefFor } from '../app/router';
import { ChevronLeft, ChevronRight } from '../art/icons';
import { DeckCreature } from '../decks/DeckCreature';
import { useDeck } from '../decks/useDeck';
import { useSettings } from '../settings/SettingsContext';
import { useReducedMotion, useTheme } from '../theme/ThemeProvider';
import styles from './Tips.module.css';

/** How long each tip shows before the next one fades in, until someone touches the tips. */
export const TIP_SECONDS = 8;

export interface Tip {
  id: string;
  title: string;
  text: string;
  action?: { label: string; href: string };
}

export function tipsFor(installed: boolean): Tip[] {
  // Kept to the few that matter (the owner's call, Nov 7); news goes on the What's new page, not in a tip
  const tips: Tip[] = [
    {
      id: 'new',
      title: "What's new",
      text: 'See what changed lately. When a new version is ready, a bar up here lets you restart into it.',
      action: { label: "See what's new", href: hrefFor({ name: 'whatsNew', from: 'home' }) },
    },
    {
      id: 'yours',
      title: 'Make it yours',
      text: 'Palettes, decks, dark mode, bigger text and your name are in Settings: the sliders button at the top.',
      action: { label: 'Open Settings', href: hrefFor({ name: 'settings' }) },
    },
    {
      id: 'beta',
      title: 'Tidepool is in beta',
      text: 'Something odd, or an idea? Your feedback really helps.',
      action: { label: 'Send feedback', href: hrefFor({ name: 'feedback', from: 'home' }) },
    },
    {
      id: 'install',
      title: 'Keep it on your phone',
      text: 'In Chrome, tap ⋮ then Install app. On an iPhone, tap Share, then Add to Home Screen. Your games save on this phone, with no account.',
    },
  ];
  // Once installed, the install tip has done its job
  return installed ? tips.filter((t) => t.id !== 'install') : tips;
}

const isInstalled = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches;

/**
 * The deck's character waving hello. It stays beside the messages while they change (the owner, Dec 4: it used to
 * leave with the greeting slide).
 */
function Waver() {
  const { octo } = useTheme();
  return (
    <DeckCreature
      sea={{ kind: 'octopus', color: octo, eyes: 'open', wave: true }}
      arctic={{ kind: 'fox', suit: 'diamonds', wave: true }}
      garden={{ team: 'greeter', eyes: 'open', wave: true }}
      size={84}
      className={styles.waver}
    />
  );
}

/** The greeting that has always opened Home; the first slide, and all of the box when tips are hidden. */
function Greeting() {
  return (
    <div className={styles.greetingText}>
      <h2 className={styles.greetingTitle}>What sounds nice right now?</h2>
      <p className={styles.greetingSub}>No timers unless you want them.</p>
    </div>
  );
}

function Glider() {
  const { manta } = useTheme();
  const deck = useDeck();
  return (
    <DeckCreature
      sea={{ kind: 'manta', color: manta }}
      arctic={{ kind: 'owl', suit: 'spades' }}
      // With Pug + Terrier the racer is the waving fawn pug herself, so her white terrier sits in the corner (the owner, Dec 4)
      garden={deck === 'dogs' ? { team: 'black', suit: 'spades' } : { team: 'racer' }}
      size={50}
      arcticSize={46}
      gardenSize={46}
      className={styles.glider}
    />
  );
}

/**
 * Home's top box: the greeting, then tips about the app. It moves on every few seconds until it is touched, focused or
 * hovered, never with Reduce motion, and "Hide tips" turns it back into the plain greeting.
 */
export function Tips() {
  const { settings, update } = useSettings();
  const reduced = useReducedMotion();
  const [tips] = useState(() => tipsFor(isInstalled()));
  const [index, setIndex] = useState(0);
  // Turns off for good (until Home opens again) once the person takes over
  const [auto, setAuto] = useState(true);
  const [hovered, setHovered] = useState(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const count = tips.length + 1;
  const running = settings.showTips && auto && !reduced && !hovered;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), TIP_SECONDS * 1000);
    return () => window.clearInterval(id);
  }, [running, count]);

  if (!settings.showTips) {
    return (
      <section className={`${styles.box} ${styles.plain}`} aria-label="Welcome">
        <div className={styles.stage}>
          <Waver />
          <Greeting />
        </div>
        <Glider />
      </section>
    );
  }

  const go = (step: number) => {
    setAuto(false);
    setIndex((i) => (i + step + count) % count);
  };

  const slides: ReactNode[] = [
    <Greeting key="hello" />,
    ...tips.map((tip) => (
      <div key={tip.id} className={styles.tipSlide}>
        <h2 className={styles.tipTitle}>{tip.title}</h2>
        <p className={styles.tipText}>{tip.text}</p>
        {tip.action && <a className={styles.action} href={tip.action.href}>{tip.action.label}</a>}
      </div>
    )),
  ];

  return (
    <section
      className={styles.box}
      aria-roledescription="carousel"
      aria-label="Welcome and tips"
      onFocus={() => setAuto(false)}
      onPointerDown={() => setAuto(false)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
    >
      <div className={styles.stage}>
      <Waver />
      <div
        className={styles.slides}
        aria-live={running ? 'off' : 'polite'}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y)) go(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (swipe.current = null)}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className={styles.slide}
            data-active={i === index}
            // React 18 needs inert as a string
            {...(i === index ? {} : { inert: '' })}
          >
            {slide}
          </div>
        ))}
      </div>
      </div>
      <Glider />

      <div className={styles.controls}>
        <div className={styles.nav}>
          <button type="button" className={styles.arrow} aria-label="Previous tip" onClick={() => go(-1)}>
            <ChevronLeft size={20} />
          </button>
          <span className={styles.dots} aria-hidden="true">
            {slides.map((_, i) => <span key={i} className={styles.dot} data-active={i === index} />)}
          </span>
          <button type="button" className={styles.arrow} aria-label="Next tip" onClick={() => go(1)}>
            <ChevronRight size={20} />
          </button>
        </div>
        <button type="button" className={styles.hide} onClick={() => update({ showTips: false })}>
          Hide tips
        </button>
      </div>
    </section>
  );
}
