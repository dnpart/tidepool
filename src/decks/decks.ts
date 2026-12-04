// Everything that differs between the two decks (PLAN.md "Decks" and "Fox + Owl card colors"), so a later deck is
// one new entry. Game rules only care about red and black teams, which both decks share.
import type { Suit } from '../cards/deck';
import { DRIFTWOOD_BACKS, type DriftwoodBackStyle } from '../cards/DriftwoodBacks';
import { KOI_BACKS, type KoiBackStyle } from '../cards/KoiBacks';
import { PALETTE_BACKS, type PaletteBackStyle } from '../cards/PaletteBacks';
import type { Palette } from '../theme/tokens';

export type DeckId = 'sea' | 'arctic' | 'honey' | 'woodland' | 'cats' | 'dogs';
export const DECK_IDS: readonly DeckId[] = ['sea', 'arctic', 'honey', 'woodland', 'cats', 'dogs'];

export interface SuitColors {
  /** Pips, corner suit symbols and badges. */
  symbol: string;
  /** Corner rank text, darker than the symbol where needed for 4.5:1 (CSS var --rank-<deck>-<suit> holds it). */
  rank: string;
  /** Rank text with high contrast on, 7:1. */
  rankHigh: string;
  /** The big suit symbol behind an Ace's creature. */
  ace: { color: string; opacity: number };
  /** Face card background and suit buddy circles. */
  tint: string;
  /** Face card inner frame. */
  frame: string;
  /** Sea deck creature body color (the other decks' art carries its own colors). */
  creature: string;
  /**
   * Face cards on a dark tint (the moth's royals) draw their rank and suits in this light ink instead, which already
   * passes high contrast.
   */
  faceInk?: string;
}

export interface DeckStyle {
  name: string;
  blurb: string;
  /**
   * Lowercase names used in the games' wording, e.g. "The fox won this one". `second` is the other team's character,
   * the second opponent in Dominoes and Pond Hop.
   */
  names: { opponent: string; second: string; dealer: string; friends: string };
  /** Number card and Ace background, and the card edge. */
  face: string;
  border: string;
  suits: Record<Suit, SuitColors>;
}

export const DECKS: Record<DeckId, DeckStyle> = {
  sea: {
    name: 'Octo + Manta',
    blurb: 'Octopuses and manta rays',
    names: { opponent: 'octopus', second: 'manta', dealer: 'King manta', friends: 'sea friends' },
    face: '#FFFDF8',
    border: '#DDD5C4',
    suits: {
      hearts: {
        symbol: '#D23F5B', rank: '#BF3953', rankHigh: '#8B2A3C', ace: { color: '#EE8C9E', opacity: 0.3 },
        tint: '#FDE6EB', frame: '#F2A9B7', creature: '#EE8C9E',
      },
      diamonds: {
        symbol: '#C8501F', rank: '#B84A1D', rankHigh: '#883615', ace: { color: '#F6B07A', opacity: 0.3 },
        tint: '#FFEBDC', frame: '#F7BE96', creature: '#F6B07A',
      },
      spades: {
        symbol: '#1E3557', rank: '#1E3557', rankHigh: '#1E3557', ace: { color: '#7A9EB0', opacity: 0.3 },
        tint: '#E3ECF9', frame: '#A9C1E6', creature: '#7A9EB0',
      },
      clubs: {
        symbol: '#1D4F4A', rank: '#1D4F4A', rankHigh: '#1D4F4A', ace: { color: '#6FAFA3', opacity: 0.3 },
        tint: '#DFF2EC', frame: '#9ED3C6', creature: '#6FAFA3',
      },
    },
  },
  arctic: {
    name: 'Fox + Owl',
    blurb: 'Arctic foxes and snowy owls',
    names: { opponent: 'fox', second: 'owl', dealer: 'King owl', friends: 'snow friends' },
    face: '#FBFCFE',
    border: '#C9D6E4',
    suits: {
      hearts: {
        symbol: '#B5294A', rank: '#9E2341', rankHigh: '#7E1A33', ace: { color: '#EE8C9E', opacity: 0.3 },
        tint: '#F7D3DC', frame: '#E07C93', creature: '#EE8C9E',
      },
      diamonds: {
        symbol: '#B8461A', rank: '#9C3A12', rankHigh: '#7A2C0B', ace: { color: '#F6B07A', opacity: 0.3 },
        tint: '#FADBC2', frame: '#E39A5E', creature: '#F6B07A',
      },
      spades: {
        symbol: '#1E3557', rank: '#1E3557', rankHigh: '#0E1C36', ace: { color: '#9DB6E2', opacity: 1 },
        tint: '#9DB6E2', frame: '#4E6BA3', creature: '#5873A6',
      },
      clubs: {
        symbol: '#1D4F4A', rank: '#1D4F4A', rankHigh: '#0A2420', ace: { color: '#94C8B6', opacity: 1 },
        tint: '#94C8B6', frame: '#3F7A73', creature: '#3F7A73',
      },
    },
  },
  honey: {
    name: 'Bee + Sloth',
    blurb: 'Bumblebees and sloths',
    names: { opponent: 'bee', second: 'sloth', dealer: 'King bee', friends: 'honey friends' },
    face: '#FFFBF2',
    border: '#E2D2B6',
    suits: {
      hearts: {
        symbol: '#B5364A', rank: '#A32F42', rankHigh: '#7F2533', ace: { color: '#EE9A8E', opacity: 0.3 },
        tint: '#F6D7CF', frame: '#D98A80', creature: '#DFA28E',
      },
      diamonds: {
        symbol: '#B24E16', rank: '#9E4512', rankHigh: '#78340E', ace: { color: '#F2B277', opacity: 0.3 },
        tint: '#F8DFC0', frame: '#DB9A5C', creature: '#E6A774',
      },
      spades: {
        symbol: '#2B3A55', rank: '#2B3A55', rankHigh: '#28354E', ace: { color: '#B9C6DC', opacity: 1 },
        tint: '#B9C6DC', frame: '#5F7397', creature: '#FFCD2E',
      },
      clubs: {
        symbol: '#264A3E', rank: '#264A3E', rankHigh: '#203E34', ace: { color: '#B5D2BE', opacity: 1 },
        tint: '#B5D2BE', frame: '#5A8A70', creature: '#FFCD2E',
      },
    },
  },
  woodland: {
    name: 'Mushroom + Moth',
    blurb: 'Toadstools and luna moths',
    names: { opponent: 'moth', second: 'toadstool', dealer: 'King moth', friends: 'forest friends' },
    face: '#FCFBF5',
    border: '#D3D6C3',
    suits: {
      hearts: {
        symbol: '#B03044', rank: '#A02A3D', rankHigh: '#802231', ace: { color: '#EE939B', opacity: 0.3 },
        tint: '#F6D6D3', frame: '#D9848A', creature: '#D9505E',
      },
      diamonds: {
        symbol: '#B04D18', rank: '#9C4413', rankHigh: '#77340E', ace: { color: '#F0AE78', opacity: 0.3 },
        tint: '#F7DEC3', frame: '#D99862', creature: '#DE8650',
      },
      spades: {
        symbol: '#2E3664', rank: '#2E3664', rankHigh: '#2E3664', ace: { color: '#3A4687', opacity: 1 },
        tint: '#3A4687', frame: '#A3AEDF', creature: '#CDD7F6', faceInk: '#FFFDF5',
      },
      clubs: {
        symbol: '#1F4A33', rank: '#1F4A33', rankHigh: '#1F4A33', ace: { color: '#2F5E3F', opacity: 1 },
        tint: '#2F5E3F', frame: '#8FC79B', creature: '#BFE7B0', faceInk: '#FFFDF5',
      },
    },
  },
  cats: {
    name: 'Cats',
    blurb: 'Orange, calico, black and Siamese cats',
    names: { opponent: 'black cat', second: 'orange cat', dealer: 'King Siamese', friends: 'kitty friends' },
    face: '#FFFCF7',
    border: '#E3D7C8',
    suits: {
      hearts: {
        symbol: '#B5364A', rank: '#A32F42', rankHigh: '#822635', ace: { color: '#F2A04E', opacity: 0.3 },
        tint: '#F9D9DC', frame: '#E18A97', creature: '#F2A04E',
      },
      diamonds: {
        symbol: '#B24E16', rank: '#9E4512', rankHigh: '#7B360E', ace: { color: '#F2A35E', opacity: 0.3 },
        tint: '#FBE1C6', frame: '#DE9E62', creature: '#FFF8F0',
      },
      spades: {
        symbol: '#2B3350', rank: '#2B3350', rankHigh: '#2B3350', ace: { color: '#DCDDF0', opacity: 1 },
        tint: '#DCDDF0', frame: '#7F84B5', creature: '#3D3B4A',
      },
      clubs: {
        symbol: '#24493F', rank: '#24493F', rankHigh: '#24493F', ace: { color: '#2D5743', opacity: 1 },
        tint: '#2D5743', frame: '#9CC4AE', creature: '#F4E6D2', faceInk: '#FFFDF5',
      },
    },
  },
  // Pug + Terrier (Dec 4, the owner's drawings; PLAN.md "Driftwood palette and the Pug + Terrier deck"): pugs on the red
  // suits, terriers on the black. The pale dogs have no outline, so their royals sit on deep tints with cream letters, like
  // the Siamese: deep rose for the fawn pug (5.1:1), deep slate for the white terrier (7.1:1), deep green for the wheaten
  // (5.4:1); the black pug shows on pale peach (4.8:1). The deep suits' Aces are solid too.
  dogs: {
    name: 'Pug + Terrier',
    blurb: 'Pugs and terriers',
    names: { opponent: 'pug', second: 'terrier', dealer: 'King terrier', friends: 'puppy pals' },
    face: '#FDFBF7',
    border: '#DDD3C6',
    suits: {
      hearts: {
        symbol: '#B03A48', rank: '#A0313F', rankHigh: '#7E2532', ace: { color: '#6E3440', opacity: 1 },
        tint: '#6E3440', frame: '#D99AA4', creature: '#CCBCAF', faceInk: '#FFFDF5',
      },
      diamonds: {
        symbol: '#AE5220', rank: '#9C471A', rankHigh: '#78360F', ace: { color: '#F0AE78', opacity: 0.3 },
        tint: '#F5E3CD', frame: '#D6A577', creature: '#6B625C',
      },
      spades: {
        symbol: '#2F3340', rank: '#2F3340', rankHigh: '#2F3340', ace: { color: '#3B4252', opacity: 1 },
        tint: '#3B4252', frame: '#A3AAC0', creature: '#D8D8D8', faceInk: '#FFFDF5',
      },
      clubs: {
        symbol: '#33493A', rank: '#33493A', rankHigh: '#2A3D30', ace: { color: '#35503F', opacity: 1 },
        tint: '#35503F', frame: '#9CBFA5', creature: '#E2C59C', faceInk: '#FFFDF5',
      },
    },
  },
};

/**
 * The species on each team for the decks drawn by `<Garden>`, and which suit plays which part: the greeter waves on Home,
 * the cheering Queen celebrates a Solitaire win, the racer is Speed's opponent, the sleeper naps on Home's bottom edge,
 * the dealer deals Blackjack and cheers with the Queen, `second` is the second opponent in Dominoes and Pond Hop (and the
 * friend's side in Checkers), and `king` Pond Hop's third opponent, wearing the King's crown. A part's species follows
 * its suit's color: red suits are the red team.
 */
export const GARDEN_CAST = {
  honey: { red: 'sloth', black: 'bee', greeter: 'diamonds', cheer: 'hearts', racer: 'spades', sleeper: 'spades', dealer: 'clubs', second: 'diamonds', king: 'clubs' },
  woodland: { red: 'mushroom', black: 'moth', greeter: 'diamonds', cheer: 'hearts', racer: 'clubs', sleeper: 'clubs', dealer: 'spades', second: 'diamonds', king: 'spades' },
  cats: { red: 'cat', black: 'cat', greeter: 'hearts', cheer: 'diamonds', racer: 'spades', sleeper: 'spades', dealer: 'clubs', second: 'hearts', king: 'clubs' },
  // The fawn pug (hearts), the friend's princess, is the star: she waves, cheers and races. Her boy, the white terrier, deals
  // and is the second opponent; the wheaten terrier naps on Home and is Pond Hop's third opponent, so no dog shows twice.
  dogs: { red: 'dog', black: 'dog', greeter: 'hearts', cheer: 'hearts', racer: 'hearts', sleeper: 'clubs', dealer: 'spades', second: 'spades', king: 'clubs' },
} as const;
export type GardenDeckId = keyof typeof GARDEN_CAST;
export const isGardenDeck = (deck: DeckId): deck is GardenDeckId => deck in GARDEN_CAST;
export type GardenPart = 'greeter' | 'cheer' | 'racer' | 'sleeper' | 'dealer' | 'second' | 'king';

/**
 * Eyes for a character just sitting there (Home's bottom edge, the game icons, an opponent waiting its turn): happy, or
 * open with Pug + Terrier, since closed eyes everywhere confused the friend it was made for (Dec 4).
 */
export const restingEyes = (deck: DeckId) => (deck === 'dogs' ? 'open' : 'happy') as 'open' | 'happy';

export type CardBackStyle = 'starry' | 'tide' | 'garden' | 'aurora' | 'knit' | 'snowfall' | PaletteBackStyle | KoiBackStyle | DriftwoodBackStyle;

/**
 * Each deck has one card back per palette (PLAN.md "Card backs follow the palette" and "Card backs for every palette").
 * Driftwood (Dec 4) has Driftwood shore for every deck (Tide watch for Cats), and the Pug + Terrier deck its own back in
 * every palette (DriftwoodBacks.tsx; Koi garden in KoiBacks.tsx).
 */
export const CARD_BACKS: Record<DeckId, Record<Palette, CardBackStyle>> = {
  sea: { lagoon: 'tide', coral: 'garden', winter: 'starry', honeycomb: 'sandy', forest: 'kelp', koi: 'koiSea', driftwood: 'driftSea' },
  arctic: { lagoon: 'aurora', coral: 'knit', winter: 'snowfall', honeycomb: 'den', forest: 'pines', koi: 'koiArctic', driftwood: 'driftArctic' },
  honey: { lagoon: 'lazyLagoon', coral: 'beeGarden', winter: 'hive', honeycomb: 'honeycomb', forest: 'canopy', koi: 'koiHoney', driftwood: 'driftHoney' },
  woodland: { lagoon: 'lilyPond', coral: 'fairyRing', winter: 'frosted', honeycomb: 'lamplight', forest: 'glade', koi: 'koiWoodland', driftwood: 'driftWoodland' },
  cats: { lagoon: 'fishbowl', coral: 'yarn', winter: 'snowDay', honeycomb: 'sunbeam', forest: 'nightProwl', koi: 'koiCats', driftwood: 'driftCats' },
  dogs: { lagoon: 'paddle', coral: 'cushion', winter: 'firstSnow', honeycomb: 'dogBed', forest: 'stickHunt', koi: 'koiDogs', driftwood: 'driftDogs' },
};

export const CARD_BACK_NAMES: Record<CardBackStyle, string> = {
  starry: 'Starry sea', tide: 'Night tide', garden: 'Coral garden',
  aurora: 'Northern lights', knit: 'Winter knit', snowfall: 'Snowfall',
  ...(Object.fromEntries(Object.entries(PALETTE_BACKS).map(([k, v]) => [k, v.name])) as Record<PaletteBackStyle, string>),
  ...(Object.fromEntries(Object.entries(KOI_BACKS).map(([k, v]) => [k, v.name])) as Record<KoiBackStyle, string>),
  ...(Object.fromEntries(Object.entries(DRIFTWOOD_BACKS).map(([k, v]) => [k, v.name])) as Record<DriftwoodBackStyle, string>),
};

/** CSS variables for rank text, set on <html> by ThemeProvider for every deck, so any card can read its own. */
export function rankVariables(highContrast: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const deck of DECK_IDS) {
    for (const [suit, c] of Object.entries(DECKS[deck].suits)) {
      vars[`--rank-${deck}-${suit}`] = highContrast ? c.rankHigh : c.rank;
    }
  }
  return vars;
}

/** "octopus" -> "Octopus", for names at the start of a sentence or label. */
export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
