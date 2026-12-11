// Who sits where in the games against the deck's characters (Dominoes and Pond Hop): seat 0 is you, seat 1 Speed's
// opponent, seat 2 the other team's character (PLAN.md "Game 5: Dominoes", Opponents), and in Pond Hop seat 3 the
// deck's King, the Blackjack dealer, so three opponents can fill the board. With Pug + Terrier seat 2 is the white
// terrier and seat 3 the King wheaten terrier (GARDEN_CAST `second` and `king`), so no dog sits at the table twice.
import type { Eyes } from '../art/Creature';
import { capitalize, restingEyes, type DeckId, type DeckStyle } from '../decks/decks';
import { DeckCreature } from '../decks/DeckCreature';
import { useDeck } from '../decks/useDeck';
import { useTheme } from '../theme/ThemeProvider';

/** "you", "the black cat" or "the orange cat", for the middle of a sentence. */
const seatName = (names: DeckStyle['names'], seat: number): string =>
  seat === 1 ? names.opponent : seat === 2 ? names.second : names.dealer;

export const seatWho = (names: DeckStyle['names'], seat: number): string => (seat === 0 ? 'you' : `the ${seatName(names, seat)}`);

/** "You", "Black cat" or "Orange cat", for labels. */
export const seatLabel = (names: DeckStyle['names'], seat: number): string =>
  seat === 0 ? 'You' : capitalize(seatName(names, seat));

/**
 * The deck's character for a seat: 1 is Speed's opponent, 2 the other team's, 3 the King who deals Blackjack, and 0 the
 * waving greeter for your wins. `rest` is how a character looks waiting its turn (`restingEyes`).
 */
export function SeatCharacter({ seat, eyes: asked, wave = false, size, deck: forDeck }: {
  seat: number; eyes: Eyes | 'rest'; wave?: boolean; size: number;
  /** A friend's character, drawn in their own deck. */
  deck?: DeckId;
}) {
  const { octo, manta } = useTheme();
  const chosen = useDeck();
  const deck = forDeck ?? chosen;
  const eyes = asked === 'rest' ? restingEyes(deck) : asked;
  if (seat === 3) {
    return (
      <DeckCreature
        sea={{ kind: 'manta', color: manta, hat: 'king', eyes }}
        arctic={{ kind: 'owl', suit: 'spades', hat: 'king', eyes }}
        garden={{ team: 'king', hat: 'king', eyes }}
        size={size}
        deck={forDeck}
      />
    );
  }
  if (seat === 2) {
    return (
      <DeckCreature
        sea={{ kind: 'manta', color: manta, eyes }}
        arctic={{ kind: 'owl', suit: 'spades', eyes, wave }}
        garden={{ team: 'second', eyes, wave }}
        size={size}
        deck={forDeck}
      />
    );
  }
  return (
    <DeckCreature
      sea={{ kind: 'octopus', color: octo, eyes, wave }}
      arctic={{ kind: 'fox', suit: 'diamonds', eyes, wave }}
      garden={{ team: seat === 1 ? 'racer' : 'greeter', eyes, wave }}
      size={size}
      deck={forDeck}
    />
  );
}
