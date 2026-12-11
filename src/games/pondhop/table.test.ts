import { describe, expect, it } from 'vitest';
import { move, newGame, roll, legalMoves } from './rules';
import {
  computerChoices,
  encodeGame,
  parseGuest,
  parseHost,
  rejoinSeat,
  seatsFor,
  tableHeld,
  toComputer,
  type TableInfo,
} from './table';

const night = { name: 'Night', deck: 'sea' as const };
const pip = { name: 'Pip', deck: 'cats' as const };

const info = (over: Partial<TableInfo> = {}): TableInfo => ({
  seats: [night, pip, null],
  started: true,
  paused: null,
  lost: [],
  tumbling: false,
  stamp: 3,
  ...over,
});

describe('Pond Hop table messages', () => {
  it('reads guest messages and drops anything else', () => {
    expect(parseGuest({ t: 'roll' })).toEqual({ t: 'roll' });
    expect(parseGuest({ t: 'move', marble: 2, to: 7, hop: true })).toEqual({ t: 'move', marble: 2, to: 7, hop: true });
    expect(parseGuest({ t: 'move', marble: 9, to: 7 })).toBeNull();
    expect(parseGuest({ t: 'hi', seat: 2 })).toEqual({ t: 'hi', seat: 2 });
    expect(parseGuest({ t: 'hi', seat: 'x' })).toEqual({ t: 'hi', seat: null });
    expect(parseGuest({ t: 'pause' })).toEqual({ t: 'pause', away: false });
    expect(parseGuest({ t: 'nope' })).toBeNull();
    expect(parseGuest('roll')).toBeNull();
  });

  it('sends the game and table whole, and reads them back the same', () => {
    let game = roll(newGame(2), 6)!;
    game = move(game, legalMoves(game)[0])!;
    const sent = JSON.parse(JSON.stringify({ t: 'table', you: 1, info: info(), game: encodeGame(game) }));
    const got = parseHost(sent);
    expect(got && got.t === 'table' && got.game.marbles).toEqual(game.marbles);
    expect(got && got.t === 'table' && got.game.last).toEqual(game.last);
    expect(got && got.t === 'table' && got.info).toEqual(info());
    expect(got && got.t === 'table' && got.you).toBe(1);
  });

  it('refuses a table that does not fit its game, or puts the phone in a computer seat', () => {
    const game = encodeGame(newGame(2));
    expect(parseHost({ t: 'table', you: 1, info: info({ seats: [night, pip] }), game })).toBeNull();
    expect(parseHost({ t: 'table', you: 2, info: info(), game })).toBeNull();
    expect(parseHost({ t: 'table', you: 1, info: info(), game: 'junk' })).toBeNull();
    expect(parseHost({ t: 'bye' })).toEqual({ t: 'bye', gone: false });
  });
});

describe('Pond Hop table seats', () => {
  it('puts the people first, then the computers, four at most', () => {
    expect(seatsFor([night, pip], 1)).toEqual([night, pip, null]);
    expect(seatsFor([night, pip, pip], 3)).toEqual([night, pip, pip, null]);
  });

  it('offers computers so there are two to four players', () => {
    expect(computerChoices(2)).toEqual([0, 1, 2]);
    expect(computerChoices(3)).toEqual([0, 1]);
    expect(computerChoices(4)).toEqual([0]);
  });

  it('gives a phone connecting again its own seat when it can', () => {
    expect(rejoinSeat([1, 3], 3)).toBe(3);
    expect(rejoinSeat([1, 3], 2)).toBe(1);
    expect(rejoinSeat([], 1)).toBeNull();
  });

  it('lets a computer take over a seat, and waits in the lobby, a pause or a lost link', () => {
    const t = toComputer(info({ lost: [1], paused: { seat: 1, away: true } }), 1);
    expect(t.seats).toEqual([night, null, null]);
    expect(t.lost).toEqual([]);
    expect(t.paused).toBeNull();
    expect(tableHeld(t)).toBe(false);
    expect(tableHeld(info({ started: false }))).toBe(true);
    expect(tableHeld(info({ lost: [1] }))).toBe(true);
  });
});
