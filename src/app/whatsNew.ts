// The "What's new" page's list (Settings → What's new): what changed for players, newest first, grouped by day.
// Every change people can see adds a line here in the same commit (see CLAUDE.md "What's new"). Keep each line short
// and in players' words; behind-the-scenes work (tests, the art export) stays out.

export interface Update {
  /** The day, as YYYY-MM-DD. */
  date: string;
  items: string[];
}

export const UPDATES: Update[] = [
  {
    date: '2026-12-12',
    items: [
      'Tide Swap with a friend: you both start with the same columns, and the first to clear every friend and shell wins the round. Best of three wins the match.',
    ],
  },
  {
    date: '2026-12-11',
    items: [
      'Speed: race a friend on their own phone. Tap Race a friend on their phone on the Start card or in the menu, make a room, and send its code.',
      'Dominoes: play with up to two friends, each with their own tiles on their own phone. Tap Play with friends in the menu, make a room, and send its code.',
      'Go: play a friend on their own phone. Tap Play with a friend on their phone in the menu, make a room, and send its code.',
      'Fishy: play with up to three friends, each holding their own cards on their own phone. Tap Play with friends in the menu, make a room, and send its code.',
      'Pond Hop: play with up to three friends, each on their own phone. Tap Play with friends in the menu, make a room, and send its code. Empty corners can be computer players.',
      'Bubble Pals and Tide Swap: race a friend anywhere online. Tap Play with a friend, make a room, and send your friend its code.',
    ],
  },
  {
    date: '2026-12-10',
    items: ["Coral Stack: keeps getting faster past level 20, for players who've gone far."],
  },
  {
    date: '2026-12-08',
    items: [
      'Tide Swap: race a friend on their own phone too. Tap Play with a friend on the Start card or in the menu.',
      'Bubble Pals: race a friend on their own phone. Tap Play with a friend, then scan each other’s codes (same Wi-Fi or a hotspot).',
      'Home: tap Arrange beside Your games to put the games in your own order. Pond Hop now starts the list.',
      'Coral Stack and Bubble Pals: bigger Left, Turn, Right and Drop buttons.',
      'New game: Go. Surround more of the pond than the computer (easy, medium or hard), or pass the phone to a friend.',
      'Coral Stack: a piece waits a moment after it touches down, so you can still slide it into place on the fast levels.',
    ],
  },
  {
    date: '2026-12-07',
    items: ['Checkers has left Tidepool to make room for Go, coming soon.'],
  },
  {
    date: '2026-12-04',
    items: [
      'New colors: Driftwood, soft stone grays with a seafoam green, and paw print trails across the sky.',
      'Pond Hop in Driftwood: a mud puddle by day and a bathtub at night, and every hop leaves paw prints.',
      'New deck: Pug + Terrier, with a fawn pug princess and her white terrier King. Pick it in Settings.',
      'Pug + Terrier: the white terrier keeps the waving pug company on Home.',
      'Pug + Terrier: the white terrier is your second opponent in Dominoes and Pond Hop, and the dogs keep their eyes open on Home and the game icons.',
      'Home: the character waving hello now stays while the tips change.',
      'New card backs: Driftwood shore for every deck, and Pug + Terrier backs for every palette, from a pug paddling in a swim ring to a princess on her cushion.',
      'Driftwood card backs: a softer sun.',
    ],
  },
  {
    date: '2026-11-28',
    items: [
      'Cats deck: the other four card backs are now seen from above too.',
      'Coral Stack: two new shapes, the zigzag at level 9 and the flipped hook at level 10.',
    ],
  },
  {
    date: '2026-11-27',
    items: [
      'Cats deck: the cats have updated art.',
      'Cats deck: a new card back for the Lagoon colors, the black cat fishing in the koi pond.',
    ],
  },
  {
    date: '2026-11-23',
    items: [
      'Mushroom + Moth: the luna moths have a new hand-drawn look.',
      'The Kings, Queens and Jacks of the bee, sloth, toadstool, moth and cat decks wear new crowns, bow ties and mustaches.',
    ],
  },
  {
    date: '2026-11-22',
    items: [
      "Pond Hop: the koi have a new look, with whiskers, and the black-and-white one has new colors. You'll see them on Koi Garden's card backs too.",
      "Pond Hop: the piers reach right in under the rocks, and Winter's posts have snow on top.",
    ],
  },
  {
    date: '2026-11-17',
    items: [
      'Pulling down on the screen no longer reloads Tidepool, so a game can\'t restart by accident.',
      "Solitaire: the hints are smarter, and the Hint button goes quiet when nothing can help. When a game can't be won any more, it tells you, and you can play the same deal again, start a new one, or quit.",
      'Solitaire: turn on Tap to play in the game menu, and one tap sends a card where it fits.',
      'When a new version of Tidepool is ready, a bar on Home says so. Tap Restart to get it, no more closing and reopening.',
    ],
  },
  {
    date: '2026-11-07',
    items: [
      "What's new lives here now, in Settings, and the tips on Home are shorter. A dot on the Settings button means there's something new.",
      'Coral Stack: a new shape or coral color arrives with each level up to level 8, starting with the branch (three blocks with one on top) at level 2.',
      'Tide Swap: swipe down on the columns to drop, just like Bubble Pals and Coral Stack.',
      "Tide Swap: two bottom shells that meet now wash away. They don't make a pearl.",
      'Tide Swap: when you clear a level, the tide goes out and washes away what is left. The fewer pieces it takes, the bigger your Tidy bonus, and an empty board scores 500.',
      'Tide Swap: the tide now rises over your columns and pulls the leftovers out with it.',
      'Pond Hop: in Lagoon a manta glides under the water now and then, and in Coral Reef a tentacle curls up out of the pond.',
      'Pond Hop: marbles hopping across the water leave a wake, ripples you can actually see, and a splash where they land.',
    ],
  },
  {
    date: '2026-11-06',
    items: ['New game: Checkers. Play the computer (easy, medium or hard), or pass the phone to a friend.'],
  },
  {
    date: '2026-11-05',
    items: [
      'Dominoes: All Fives, a second way to play, scoring points to 100. An opening double becomes a spinner that can be played on all four sides. Switch to it in the game menu.',
      'The fox and owl are hand-drawn now, all 28 of them.',
      'Pond Hop: in Koi Garden, the koi swim around the pond.',
    ],
  },
  {
    date: '2026-11-04',
    items: [
      'New palette: Koi Garden, with cherry petals falling by day and paper lanterns at night.',
      'Pond Hop: new ponds with rocky edges and piers, and the die is now the only button at the bottom.',
      'The pieces in Bubble Pals, Coral Stack, Tide Swap and Pond Hop are hand-drawn now, and so are the clouds and snowflakes.',
    ],
  },
  {
    date: '2026-11-02',
    items: [
      'Three new games: Bubble Pals, Coral Stack and Tide Swap.',
      'The octopus and manta are hand-drawn now, and the app has a new icon.',
      'Pond Hop: Winter freezes the pond, and Forest and Honeycomb give it their own look and hop sound.',
      'Card tables in dark mode follow your palette.',
      'Sounds come back after a phone call or switching apps.',
    ],
  },
  {
    date: '2026-11-01',
    items: ['Fishy: when the computer catches a fib it was sure about, it tells you why ("I had three 7s!").'],
  },
];

const SEEN_KEY = 'tidepool.seenUpdates';

/** Changes whenever a line is added to the newest day, or a new day starts. */
export const latestStamp = (updates: Update[] = UPDATES): string =>
  updates.length ? `${updates[0].date}#${updates[0].items.length}` : '';

/** True when there's an update this phone hasn't seen on the What's new page (a fresh install counts as unseen). */
export function hasUnseenUpdates(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== latestStamp();
  } catch {
    return false;
  }
}

/** Called when the What's new page opens. */
export function markUpdatesSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, latestStamp());
  } catch {
    // not saved: the dot just stays
  }
}

/** "November 7", from YYYY-MM-DD, read as a local day. */
export function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}
