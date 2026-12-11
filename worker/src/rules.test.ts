import { describe, expect, it } from 'vitest';
import { allowedOrigin, CODE_ALPHABET, Limiter, makeCode, MAX_MESSAGE, nextFriend, normalizeCode, parseClient, route } from './rules';

describe('room codes', () => {
  it('are four letters and digits with no look-alikes', () => {
    for (let i = 0; i < 200; i++) {
      const code = makeCode();
      expect(code).toMatch(/^[A-Z2-9]{4}$/);
      expect(code).not.toMatch(/[01OIL]/);
    }
    expect(CODE_ALPHABET).toHaveLength(31);
  });

  it('read back however they are typed', () => {
    expect(normalizeCode('k7mq')).toBe('K7MQ');
    expect(normalizeCode(' K7 MQ ')).toBe('K7MQ');
    expect(normalizeCode('k7-mq')).toBe('K7MQ');
    expect(normalizeCode('Q0J1')).toBe('QQJJ');
    expect(normalizeCode('ABC')).toBeNull();
    expect(normalizeCode('ABCDE')).toBeNull();
    expect(normalizeCode('AB?D')).toBeNull();
  });
});

describe('who may use the service', () => {
  it('allows the live app and local testing only', () => {
    expect(allowedOrigin('https://dnpart.github.io')).toBe(true);
    expect(allowedOrigin('http://localhost:4173')).toBe(true);
    expect(allowedOrigin('http://127.0.0.1:5173')).toBe(true);
    expect(allowedOrigin('https://example.com')).toBe(false);
    expect(allowedOrigin('https://dnpart.github.io.example.com')).toBe(false);
    expect(allowedOrigin(null)).toBe(false);
  });
});

describe('messages', () => {
  it('a friend talks only to the host, and the host names the friend', () => {
    const m = (to?: number) => parseClient(JSON.stringify({ t: 'to', to, data: { sdp: 'x' } }))!;
    expect(route(2, m())).toEqual({ to: 0, out: { t: 'from', from: 2, data: { sdp: 'x' } } });
    expect(route(2, m(3))).toEqual({ to: 0, out: { t: 'from', from: 2, data: { sdp: 'x' } } });
    expect(route(0, m(1))).toEqual({ to: 1, out: { t: 'from', from: 0, data: { sdp: 'x' } } });
    expect(route(0, m())).toBeNull();
  });

  it('refuses anything else', () => {
    expect(parseClient('nonsense')).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'hello' }))).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'to' }))).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'to', to: 9, data: 1 }))).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'to', data: 'x'.repeat(MAX_MESSAGE) }))).toBeNull();
  });

  it('numbers friends from 1 and fills gaps, up to the room size', () => {
    expect(nextFriend([], 2)).toBe(1);
    expect(nextFriend([1], 2)).toBeNull();
    expect(nextFriend([1, 3], 4)).toBe(2);
    expect(nextFriend([1, 2, 3], 4)).toBeNull();
  });
});

describe('limiter', () => {
  it('allows so many a minute per address, then starts again the next minute', () => {
    const l = new Limiter(3);
    const t = 120_000;
    expect([1, 2, 3, 4].map(() => l.allow('a', t))).toEqual([true, true, true, false]);
    expect(l.allow('b', t)).toBe(true);
    expect(l.allow('a', t + 60_000)).toBe(true);
  });
});
