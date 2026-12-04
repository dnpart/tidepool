import { describe, expect, it } from 'vitest';
import { CARD_BACK_NAMES, CARD_BACKS, DECK_IDS, DECKS, GARDEN_CAST, isGardenDeck, restingEyes } from './decks';
import { PALETTES } from '../theme/tokens';

describe('card backs follow the palette (PLAN.md)', () => {
  it('matches the approved table', () => {
    expect(CARD_BACKS.sea).toEqual({ lagoon: 'tide', coral: 'garden', winter: 'starry', honeycomb: 'sandy', forest: 'kelp', koi: 'koiSea', driftwood: 'driftSea' });
    expect(CARD_BACKS.arctic).toEqual({ lagoon: 'aurora', coral: 'knit', winter: 'snowfall', honeycomb: 'den', forest: 'pines', koi: 'koiArctic', driftwood: 'driftArctic' });
    expect(CARD_BACKS.honey).toEqual({
      lagoon: 'lazyLagoon', coral: 'beeGarden', winter: 'hive', honeycomb: 'honeycomb', forest: 'canopy', koi: 'koiHoney', driftwood: 'driftHoney',
    });
    expect(CARD_BACKS.woodland).toEqual({
      lagoon: 'lilyPond', coral: 'fairyRing', winter: 'frosted', honeycomb: 'lamplight', forest: 'glade', koi: 'koiWoodland', driftwood: 'driftWoodland',
    });
  });

  it('gives every deck and palette its own named back', () => {
    const backs = DECK_IDS.flatMap((deck) => PALETTES.map((palette) => CARD_BACKS[deck][palette]));
    expect(new Set(backs).size).toBe(42);
    for (const back of backs) expect(CARD_BACK_NAMES[back]).toBeTruthy();
  });
});

describe('Bee + Sloth and Mushroom + Moth (PLAN.md)', () => {
  it('puts sloths and toadstools on the red team, bees and moths on the black team', () => {
    expect(GARDEN_CAST.honey).toEqual({
      red: 'sloth', black: 'bee', greeter: 'diamonds', cheer: 'hearts', racer: 'spades', sleeper: 'spades', dealer: 'clubs', second: 'diamonds', king: 'clubs',
    });
    expect(GARDEN_CAST.woodland).toEqual({
      red: 'mushroom', black: 'moth', greeter: 'diamonds', cheer: 'hearts', racer: 'clubs', sleeper: 'clubs', dealer: 'spades', second: 'diamonds',
      king: 'spades',
    });
    expect(DECK_IDS.filter(isGardenDeck)).toEqual(['honey', 'woodland', 'cats', 'dogs']);
  });

  it('uses the planned wording', () => {
    expect(DECKS.honey.names).toEqual({ opponent: 'bee', second: 'sloth', dealer: 'King bee', friends: 'honey friends' });
    expect(DECKS.woodland.names).toEqual({ opponent: 'moth', second: 'toadstool', dealer: 'King moth', friends: 'forest friends' });
  });

  it('gives only the moth, Siamese and pale dogs\' royals a light face card ink', () => {
    const withInk = DECK_IDS.flatMap((d) => Object.entries(DECKS[d].suits).filter(([, c]) => c.faceInk).map(([s]) => `${d} ${s}`));
    expect(withInk).toEqual(['woodland spades', 'woodland clubs', 'cats clubs', 'dogs hearts', 'dogs spades', 'dogs clubs']);
  });
});

describe('Cats (PLAN.md "Cats deck")', () => {
  it('is all cats: the orange cat greets, the calico cheers, the black cat races and the Siamese deals', () => {
    expect(GARDEN_CAST.cats).toEqual({
      red: 'cat', black: 'cat', greeter: 'hearts', cheer: 'diamonds', racer: 'spades', sleeper: 'spades', dealer: 'clubs', second: 'hearts',
      king: 'clubs',
    });
    expect(DECKS.cats.names).toEqual({ opponent: 'black cat', second: 'orange cat', dealer: 'King Siamese', friends: 'kitty friends' });
    expect(CARD_BACKS.cats).toEqual({ lagoon: 'fishbowl', coral: 'yarn', winter: 'snowDay', honeycomb: 'sunbeam', forest: 'nightProwl', koi: 'koiCats', driftwood: 'driftCats' });
  });
});

describe('Pug + Terrier (PLAN.md "Driftwood palette and the Pug + Terrier deck")', () => {
  it('is all dogs: the fawn pug greets, cheers and races, her white terrier deals and is the second opponent', () => {
    expect(GARDEN_CAST.dogs).toEqual({
      red: 'dog', black: 'dog', greeter: 'hearts', cheer: 'hearts', racer: 'hearts', sleeper: 'clubs', dealer: 'spades', second: 'spades',
      king: 'clubs',
    });
    expect(DECKS.dogs.names).toEqual({ opponent: 'pug', second: 'terrier', dealer: 'King terrier', friends: 'puppy pals' });
    expect(CARD_BACKS.dogs).toEqual({
      lagoon: 'paddle', coral: 'cushion', winter: 'firstSnow', honeycomb: 'dogBed', forest: 'stickHunt', koi: 'koiDogs', driftwood: 'driftDogs',
    });
    expect(CARD_BACK_NAMES.driftCats).toBe('Tide watch');
  });

  it('never seats the same dog twice at a table, nor on Home', () => {
    const { racer, second, king, greeter, sleeper } = GARDEN_CAST.dogs;
    expect(new Set([racer, second, king]).size).toBe(3);
    // Home's bottom edge: a pug either side of a napping terrier (not the white one, who sits in the greeting's corner)
    expect([greeter, sleeper]).toEqual(['hearts', 'clubs']);
  });

  it('keeps resting eyes open only with Pug + Terrier', () => {
    expect(DECK_IDS.map(restingEyes)).toEqual(['happy', 'happy', 'happy', 'happy', 'happy', 'open']);
  });
});
