import { describe, expect, it } from 'vitest';
import { cardId } from '../../cards/deck';
import { deal, legalMoves, play, type SpeedState } from './rules';
import { readAsk, readView, sendView, shownAhead, type SpeedExtras } from './table';

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

const extras: SpeedExtras = {
  count: 0,
  flipping: false,
  flips: 2,
  arrivals: ['you', 'side'],
  plays: [4, 7],
  answers: [[3, true], [4, false]],
  again: [true, false],
};
const wire = (game: SpeedState, seat: number) => JSON.parse(JSON.stringify(sendView(game, seat, extras)));

/** A few plays in, so the piles have grown. */
function midGame(): SpeedState {
  const random = seeded(9);
  let game = deal(random);
  for (let k = 0; k < 12; k++) {
    const who = k % 2 ? 'octo' : 'you';
    const moves = legalMoves(game, who);
    if (moves.length) game = play(game, who, moves[Math.floor(random() * moves.length)])!;
  }
  return game;
}

describe('Speed at the table', () => {
  it('shows each phone the race from its own side', () => {
    const game = midGame();
    const host = readView(wire(game, 0), 2)!;
    const friend = readView(wire(game, 1), 2)!;
    expect(host.game.you.hand).toEqual(game.you.hand);
    expect(friend.game.you.hand).toEqual(game.octo.hand);
    expect(friend.game.you.draw.length).toBe(game.octo.draw.length);
    expect(friend.game.octo.draw.length).toBe(game.you.draw.length);
    expect(friend.game.center.map((p) => p[p.length - 1])).toEqual(game.center.map((p) => p[p.length - 1]));
    expect(friend.arrivals).toEqual(['octo', 'side']);
    expect(friend.plays).toEqual([7, 4]);
    expect(friend.again).toEqual([false, true]);
    expect(friend.answers).toEqual([[3, true], [4, false]]);
    expect(host.answers).toEqual([]);
    // The friend's plays work out the same on their phone
    expect(legalMoves(friend.game, 'you')).toEqual(legalMoves(game, 'octo'));
    expect(readView(wire({ ...game, winner: 'octo' }, 1), 2)!.game.winner).toBe('you');
  });

  it('never sends the other hand or anyone’s face-down cards', () => {
    const game = midGame();
    for (const seat of [0, 1]) {
      const sent = JSON.stringify(wire(game, seat));
      const theirs = seat ? game.you : game.octo;
      const mine = seat ? game.octo : game.you;
      const hidden = [...theirs.hand.filter((c) => c !== null), ...theirs.draw, ...mine.draw, ...game.side.flat()].map(cardId);
      const shown = new Set([...mine.hand.filter((c) => c !== null), ...game.center.flatMap((p) => p.slice(-2))].map(cardId));
      for (const id of hidden) if (!shown.has(id)) expect(sent).not.toContain(`"${id}"`);
    }
  });

  it('shows a play ahead of the host’s answer only when it fits', () => {
    let game = deal(seeded(1));
    for (let seed = 2; !legalMoves(game, 'you').length; seed++) game = deal(seeded(seed));
    const [move] = legalMoves(game, 'you');
    const id = cardId(game.you.hand[move.slot]!);
    const ahead = shownAhead(game, id, move.pile);
    expect(ahead.you.hand[move.slot]).toBeNull();
    expect(ahead.center[move.pile][ahead.center[move.pile].length - 1]).toEqual(game.you.hand[move.slot]);
    const misfit = game.you.hand.find((c, slot) => c && !legalMoves(game, 'you').some((m) => m.slot === slot && m.pile === 0));
    if (misfit) expect(shownAhead(game, cardId(misfit), 0)).toBe(game);
  });

  it('refuses anything that isn’t a two-phone Speed view, and reads asks', () => {
    expect(readView(wire(midGame(), 1), 3)).toBeNull();
    expect(readView({ v: 1, h: [] }, 2)).toBeNull();
    expect(readAsk({ k: 'play', n: 3, card: '12h', pile: 1 })).toEqual({ k: 'play', n: 3, card: '12h', pile: 1 });
    expect(readAsk({ k: 'again' })).toEqual({ k: 'again' });
    expect(readAsk({ k: 'play', n: 3, card: '14h', pile: 1 })).toBeNull();
    expect(readAsk({ k: 'play', n: 3, card: '12h', pile: 2 })).toBeNull();
  });
});
