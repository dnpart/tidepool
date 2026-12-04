// Mockup (Dec 4): the new card backs for the owner, step 4 of the Pug + Terrier and Driftwood work (approved, with
// Paddle's ripples moved under the pug). Built into backs.html by `node design/driftwood-backs/build.mjs`; the drawings
// are the app's own, src/cards/DriftwoodBacks.tsx and KoiBacks.tsx.
import { createRoot } from 'react-dom/client';
import { CardBack } from '../../src/cards/CardBack';
import { CARD_BACK_NAMES, type CardBackStyle } from '../../src/decks/decks';
import { SettingsProvider } from '../../src/settings/SettingsContext';

type NewBack = CardBackStyle;
const NewBackCard = ({ back, width }: { back: NewBack; width: number }) => <CardBack back={back} width={width} />;
const NEW_BACKS = Object.fromEntries(Object.entries(CARD_BACK_NAMES).map(([k, name]) => [k, { name }])) as Record<NewBack, { name: string }>;

const DRIFT: [NewBack, string][] = [
  ['driftSea', 'Octo + Manta'], ['driftArctic', 'Fox + Owl'], ['driftHoney', 'Bee + Sloth'],
  ['driftWoodland', 'Mushroom + Moth'], ['driftCats', 'Cats'], ['driftDogs', 'Pug + Terrier'],
];
const DOGS: [NewBack, string][] = [
  ['paddle', 'Lagoon'], ['cushion', 'Coral Reef'], ['firstSnow', 'Winter'], ['dogBed', 'Honeycomb'],
  ['stickHunt', 'Forest'], ['koiDogs', 'Koi Garden'], ['driftDogs', 'Driftwood'],
];

function Row({ items }: { items: [NewBack, string][] }) {
  return (
    <div className="grid">
      {items.map(([back, label]) => (
        <figure key={back}>
          <NewBackCard back={back} width={132} />
          <div className="small"><NewBackCard back={back} width={52} /></div>
          <figcaption><b>{NEW_BACKS[back].name}</b><br />{label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function App() {
  return (
    <div className="app">
      <main>
        <h1>New card backs</h1>
        <p className="intro">Step 4: a Driftwood back for every deck, and the Pug + Terrier deck's own back for every palette. Each card is shown
          big (as in Solitaire's draw pile and the gallery) and at play size (small cards drop the extra details).</p>
        <h2>1. Driftwood, every deck</h2>
        <p className="note">One scene like Koi Garden's: a pebble beach at dusk in Driftwood's stone grays and seafoam, gulls, a pale sun, and
          the deck's friend sitting on a driftwood log. The Cats deck's Siamese sits on the log seen from behind, like on every Cats back,
          batting at a little crab (named Tide watch).</p>
        <Row items={DRIFT} />
        <h2>2. Pug + Terrier, every palette</h2>
        <p className="note">Each palette's back keeps its usual ground color. Eyes are open everywhere.
          <b> Paddle</b>: the fawn pug floating in a swim ring on the night lagoon, a tennis ball bobbing by.
          <b> Princess cushion</b>: your princess in her Queen's crown on a tasseled pillow, with little hearts.
          <b> First snow</b>: the wheaten terrier in a red knit scarf, snowflakes falling.
          <b> Dog bed</b>: the fawn pug and the white terrier together in one bed, lamplight and honeycomb, a bone biscuit.
          <b> Stick hunt</b>: the white terrier with a big stick among ferns and fireflies.
          <b> Koi garden</b>: the fawn pug on the rock by the koi pond, like the other decks' Koi Garden back.
          <b> Driftwood shore</b>: the fawn pug on the log (from row 1).</p>
        <Row items={DOGS} />
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<SettingsProvider><App /></SettingsProvider>);
