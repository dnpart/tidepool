// Mockup (Dec 2): the Pug + Terrier deck, three Driftwood palettes and the puppy ponds, for the owner. Built into
// dogs.html by `node design/dog-deck/build.mjs`; parts.tsx holds the pieces, share.tsx the page for the palette's chooser.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Suit } from '../../src/cards/deck';
import { DOG_NAME, DogArt, type DogProps } from './Dog';
import { DOG_DECK, DogCard, tieFor } from './DogCard';
import { Card } from '../../src/cards/Card';
import { SettingsProvider } from '../../src/settings/SettingsContext';
import type { Rank as AppRank, Suit as AppSuit } from '../../src/cards/deck';
import { Mode, SUITS, SUIT_WORD, Option, OPTION_NAME, OPTION_NOTE, driftwood, BARNWOOD, PondKind, POND_NAME, POND_NOTE, PondBoard, PawTrails, HomeMock, Swatches, Chips, POSES, setOption } from './parts';

function App() {
  const [mode, setMode] = useState<Mode>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [pond, setPond] = useState<PondKind>('tub');
  const [option, pickOption] = useState<Option>('seaglass');
  setOption(option);
  const T = BARNWOOD[mode];
  const style = { '--bg': T.bg, '--surface': T.surface, '--ink': T.ink, '--sub': T.sub, '--accent': T.accent, '--on-accent': T.onAccent, '--soft': T.soft, '--line': T.line, colorScheme: mode } as React.CSSProperties;
  return (
    <div className="app" style={style}>
      <div className="pageTrails"><PawTrails mode={mode} /></div>
      <main>
        <h1>Pug + Terrier</h1>
        <p className="intro">Your two drawings as a deck, three choices for the Driftwood palette, and three puppy ponds for Pond Hop. The page
          takes the palette you pick at the top.</p>
        <div className="bar">
          <span className="label">Look</span>
          <Chips label="Light or dark" value={mode} options={['light', 'dark'] as const} names={{ light: 'Light', dark: 'Dark' }} onChange={setMode} />
          <Chips label="Palette" value={option} options={['seaglass', 'pebble', 'linen'] as const} names={OPTION_NAME} onChange={pickOption} />
        </div>

        <h2>1. The deck</h2>
        <p className="note">Pugs are the red team and girls, terriers the black team and boys. Hearts is your fawn pug as you drew her, the
          princess; Diamonds a black pug (eyes a warm brown so they show on her dark mask, a light bow tie on her
          Jack). Spades is your white terrier as drawn, the King who deals; Clubs a wheaten terrier. Pug Kings wear the crown but no mustache.
          Everything they
          wear is yours: the crowns, bow tie, mustache and Queen lashes from your octopus and manta, and the blush in each suit's shape and the
          closed eyes from your fox and owl, as the cats have, and the pink pads on the raised paw are your waving fox's. No outlines: the
          cards give the pale dogs their contrast instead (below).</p>
        <section className="panel stage">
          <div className="friends">
            {SUITS.map((s) => (
              <div key={s} className="friendRow">
                <b>{SUIT_WORD[s]}: {DOG_NAME[s]}</b>
                <div className="poses">
                  {POSES.map(({ label, p }) => (
                    <figure key={label}>
                      <svg width="100%" viewBox="0 -8 64 68" role="img" aria-label={`${DOG_NAME[s]}, ${label}`}>
                        <DogArt suit={s} {...p} bowtie={p.bowtie ? tieFor(s) : undefined} />
                      </svg>
                      <figcaption>{label}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
        <h3>Card faces</h3>
        <p className="note">Laid out exactly like the other decks' cards: the same corner letters, pips with the dog peeking up from the bottom
          edge, the Ace's big suit, and the face card frame. With no outlines, the pale dogs' royals sit on deep tints with cream letters, as the
          Siamese's do in the Cats deck: deep rose for the fawn pug, deep slate for the white terrier, deep green for the wheaten. Those
          Aces' suits are solid too. The black pug shows on pale peach. Every letter passes the app's contrast checks, with high contrast too.</p>
        <div className="cards">
          {SUITS.map((s) => (
            <div key={s} className="cardRow">
              {[1, 9, 11, 12, 13].map((r) => <DogCard key={r} suit={s} rank={r} width={120} />)}
            </div>
          ))}
        </div>
        <h3>Beside the Cats deck</h3>
        <p className="note">The top row is the app's own Cats cards, as they are now; the row under it is the same cards in Pug + Terrier.</p>
        <SettingsProvider>
          <div className="cards">
            <div className="cardRow">
              {([['hearts', 1], ['clubs', 9], ['spades', 11], ['diamonds', 12], ['clubs', 13]] as [AppSuit, AppRank][]).map(([su, r]) => (
                <Card key={`${su}${r}`} card={{ suit: su, rank: r }} width={120} deck="cats" />
              ))}
            </div>
            <div className="cardRow">
              {([['hearts', 1], ['clubs', 9], ['spades', 11], ['diamonds', 12], ['clubs', 13]] as [Suit, number][]).map(([su, r]) => (
                <DogCard key={`${su}${r}`} suit={su} rank={r} width={120} />
              ))}
            </div>
          </div>
          <h3>At play size</h3>
          <div className="playRow">
            {([['spades', 13], ['hearts', 10], ['clubs', 9], ['diamonds', 1], ['hearts', 12], ['spades', 11], ['clubs', 12], ['diamonds', 5]] as [Suit, number][]).map(([su, r]) => (
              <DogCard key={`${su}${r}`} suit={su} rank={r} width={46} />
            ))}
          </div>
          <div className="playRow">
            {([['spades', 13], ['hearts', 10], ['clubs', 9], ['diamonds', 1], ['hearts', 12], ['spades', 11], ['clubs', 12], ['diamonds', 5]] as [AppSuit, AppRank][]).map(([su, r]) => (
              <Card key={`${su}${r}`} card={{ suit: su, rank: r }} width={46} deck="cats" />
            ))}
          </div>
        </SettingsProvider>
        <p className="note">Who runs the games: your fawn pug is the star. She waves hello on Home (paw up), races you in Speed, cheers a
          Solitaire win as Queen and is the deck's picture in Settings. Her boy, the King white terrier, deals Blackjack and is the second
          opponent in Dominoes and Pond Hop. Wording: "A quick race against the pug", "Get to 21 while the King terrier deals",
          "Find the matching puppy pals".</p>

        <h2>2. Driftwood palette: three choices</h2>
        <p className="note">Started over: mostly neutral, nothing dark or brown, and dark mode a soft charcoal instead of near black. Pick one
          with the Palette switch at the top; the whole page, the phones and Bath time's water follow it. In the sky, a puppy wanders across
          the screen leaving paw print trails, in light and dark.</p>
        <p className="note"><b>{OPTION_NAME[option]}:</b> {OPTION_NOTE[option]}</p>
        <div className="homes">
          <HomeMock mode="light" />
          <HomeMock mode="dark" />
        </div>
        <section className="panel">
          {(['seaglass', 'pebble', 'linen'] as Option[]).map((o) => (
            <div key={o}>
              <b>{OPTION_NAME[o]}, light</b><Swatches t={driftwood('light', o)} label={`${OPTION_NAME[o]} light`} />
              <b>{OPTION_NAME[o]}, dark</b><Swatches t={driftwood('dark', o)} label={`${OPTION_NAME[o]} dark`} />
            </div>
          ))}
        </section>

        <h2>3. Pond Hop: puppy ponds</h2>
        <p className="note">Each board hops a marble across every few seconds so you can see the paw prints. Switch Light and Dark at the top.</p>
        <Chips label="Pond" value={pond} options={['tub', 'mud', 'rug'] as const} names={POND_NAME} onChange={setPond} />
        <section className="panel board">
          <PondBoard key={`${pond}${mode}`} kind={pond} mode={mode} />
          <p className="note">{POND_NOTE[pond]}</p>
        </section>
        <p className="note">Sounds to match: a soft squelch for the mud, a pitter-pat of little feet on the rug, a sudsy blub in the tub.</p>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
