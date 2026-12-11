import { describe, expect, it } from 'vitest';
import { cardId } from '../../cards/deck';
import { call, computerMove, newGame, play, type FishyState } from './rules';
import { readAsk, readView, sendView } from './table';

/** A steady random for repeatable games. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

const wire = (game: FishyState, seat: number, knew = 0) => JSON.parse(JSON.stringify(sendView(game, seat, knew)));

/** Every card id anywhere in what was sent. */
function idsIn(value: unknown): string[] {
  if (typeof value === 'string') return /^\d{1,2}[hdsc]$/.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(idsIn);
  if (value && typeof value === 'object') return Object.values(value).flatMap(idsIn);
  return [];
}

describe('Fishy at the table', () => {
  it('sends each phone its own cards and the turned-over ones, never anyone else’s', () => {
    const random = seeded(7);
    let game = newGame(3, { random });
    let calls = 0;
    for (let k = 0; k < 400 && game.phase !== 'done'; k++) {
      const before = game;
      game = computerMove(game, random);
      if (game.last?.kind === 'call' && before.last?.kind !== 'call') calls++;
      for (let seat = 0; seat < 4; seat++) {
        const sent = wire(game, seat);
        const allowed = new Set([
          ...game.hands[seat].map(cardId),
          ...(game.last?.kind === 'call' ? game.last.cards.map(cardId) : []),
        ]);
        for (const id of idsIn(sent)) expect(allowed.has(id)).toBe(true);
      }
    }
    expect(calls).toBeGreaterThan(0);
  });

  it('rebuilds the game a seat sees: its hand, everyone’s counts, the pile as claimed', () => {
    const random = seeded(3);
    let game = newGame(2, { random });
    game = play(game, [cardId(game.hands[0][0])])!;
    const got = readView(wire(game, 1, 0), 3, 1)!;
    expect(got.game.hands[1]).toEqual(game.hands[1]);
    expect(got.game.hands.map((h) => h.length)).toEqual(game.hands.map((h) => h.length));
    expect(got.game.pile.map((p) => [p.seat, p.cards.length, p.rank])).toEqual([[0, 1, 1]]);
    expect(got.game.phase).toBe('call');
    expect(got.game.asking).toBe(1);
    expect(got.game.last).toEqual(game.last);

    const called = call(game)!;
    const back = readView(wire(called, 2, 2), 3, 2)!;
    expect(back.game.last).toEqual(called.last);
    expect(back.knew).toBe(2);
    expect(back.game.hands[2]).toEqual(called.hands[2]);
  });

  it('keeps the two-player set-aside cards hidden but counted', () => {
    const game = newGame(1, { random: seeded(5) });
    const got = readView(wire(game, 1), 2, 1)!;
    expect(got.game.aside.length).toBe(18);
    expect(idsIn(wire(game, 1)).length).toBe(17);
  });

  it('refuses a view that doesn’t fit the table or adds up wrong', () => {
    const game = newGame(2, { random: seeded(9) });
    expect(readView(wire(game, 1), 4, 1)).toBeNull();
    expect(readView(wire(game, 0), 3, 1)).toBeNull();
    expect(readView({ ...wire(game, 1), x: 3 }, 3, 1)).toBeNull();
    expect(readView('junk', 3, 1)).toBeNull();
  });

  it('reads a friend’s play, call and let go', () => {
    expect(readAsk({ k: 'play', ids: ['7h', '7d'] })).toEqual({ k: 'play', ids: ['7h', '7d'] });
    expect(readAsk({ k: 'play', ids: [] })).toBeNull();
    expect(readAsk({ k: 'play', ids: ['1h', '2h', '3h', '4h', '5h'] })).toBeNull();
    expect(readAsk({ k: 'call' })).toEqual({ k: 'call' });
    expect(readAsk({ k: 'letGo' })).toEqual({ k: 'letGo' });
    expect(readAsk({ k: 'fly' })).toBeNull();
  });
});
