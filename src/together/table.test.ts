import { describe, expect, it } from 'vitest';
import {
  computerChoices,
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
  stamp: 3,
  ...over,
});

const readAsk = (a: unknown) => (a === 'roll' ? 'roll' : null);
const readView = (raw: unknown) => (typeof raw === 'string' ? raw : null);

describe('Table messages', () => {
  it('reads friends’ messages, the ask by the game, and drops anything else', () => {
    expect(parseGuest({ t: 'act', a: 'roll' }, readAsk)).toEqual({ t: 'act', a: 'roll' });
    expect(parseGuest({ t: 'act', a: 'fly' }, readAsk)).toBeNull();
    expect(parseGuest({ t: 'hi', seat: 2 }, readAsk)).toEqual({ t: 'hi', seat: 2 });
    expect(parseGuest({ t: 'hi', seat: 'x' }, readAsk)).toEqual({ t: 'hi', seat: null });
    expect(parseGuest({ t: 'pause' }, readAsk)).toEqual({ t: 'pause', away: false });
    expect(parseGuest({ t: 'nope' }, readAsk)).toBeNull();
    expect(parseGuest('roll', readAsk)).toBeNull();
  });

  it('reads the host’s table and view back the same', () => {
    const sent = JSON.parse(JSON.stringify({ t: 'table', you: 1, info: info(), view: 'game' }));
    expect(parseHost(sent, readView)).toEqual({ t: 'table', you: 1, info: info(), view: 'game' });
  });

  it('refuses a table that puts the phone in a computer seat, or a view the game can’t read', () => {
    expect(parseHost({ t: 'table', you: 2, info: info(), view: 'game' }, readView)).toBeNull();
    expect(parseHost({ t: 'table', you: 1, info: info(), view: 7 }, readView)).toBeNull();
    expect(parseHost({ t: 'table', you: 1, info: info({ seats: [night] }), view: 'game' }, readView)).toBeNull();
    expect(parseHost({ t: 'bye' }, readView)).toEqual({ t: 'bye', gone: false });
  });
});

describe('Table seats', () => {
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
