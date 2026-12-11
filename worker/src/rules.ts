// The room service's rules, kept free of Cloudflare's runtime so they can be tested anywhere (PLAN.md "Playing online
// with room codes"): room codes, which pages may use the service, message limits, and where a message goes.

/** Letters and digits that can't be mixed up when read aloud or typed: no 0/O, 1/I/L. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;

export function makeCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return code;
}

/** A typed code as the service stores it, or null: case and spaces don't matter, and O/0, I/1/L read as their twins. */
export function normalizeCode(typed: string): string | null {
  const code = typed
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[O0]/g, 'Q')
    .replace(/[I1L]/g, 'J');
  if (code.length !== CODE_LENGTH) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/** A room waits this long for its friends, then closes. */
export const ROOM_MS = 10 * 60 * 1000;
/** Largest message (a WebRTC description with relay addresses is about 3 KB). */
export const MAX_MESSAGE = 16 * 1024;
/** Messages one phone may send through a room: setting up a link takes a handful, so this only stops misuse. */
export const MAX_MESSAGES = 60;
/** Rooms per game: the host and up to three friends (Pond Hop). */
export const MAX_SIZE = 4;
/** New rooms and relay keys one address may ask for per minute. */
export const PER_MINUTE = 20;

/** The pages allowed to use the service: the live app and local testing. */
export function allowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (origin === 'https://dnpart.github.io') return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

/** Game ids and versions are short words; anything else is refused. */
export const validWord = (s: string | null): s is string => !!s && /^[a-z0-9]{1,24}$/.test(s);

/** What a phone may send through the room (anything else closes its line). */
export type ClientMessage = { t: 'to'; to?: number; data: unknown };

/** What the room sends a phone. */
export type ServerMessage =
  | { t: 'room'; code: string }
  | { t: 'welcome'; id: number }
  | { t: 'joined'; id: number }
  | { t: 'left'; id: number }
  | { t: 'from'; from: number; data: unknown }
  | { t: 'closed' }
  | { t: 'expired' }
  | { t: 'error'; why: 'noRoom' | 'full' | 'otherGame' | 'version' | 'busy'; game?: string };

export function parseClient(text: string): ClientMessage | null {
  if (text.length > MAX_MESSAGE) return null;
  try {
    const m = JSON.parse(text) as Partial<ClientMessage>;
    if (!m || m.t !== 'to' || !('data' in m)) return null;
    if (m.to !== undefined && !(Number.isInteger(m.to) && m.to >= 1 && m.to < MAX_SIZE)) return null;
    return { t: 'to', to: m.to, data: m.data };
  } catch {
    return null;
  }
}

/**
 * Where a message goes. The host is phone 0 and friends are 1 to 3; a friend only ever talks to the host (the star of
 * PLAN.md "More than two players"), and the host names which friend.
 */
export function route(from: number, m: ClientMessage): { to: number; out: ServerMessage } | null {
  if (from === 0) return m.to === undefined ? null : { to: m.to, out: { t: 'from', from: 0, data: m.data } };
  return { to: 0, out: { t: 'from', from, data: m.data } };
}

/** The lowest friend number not in use, or null when the room is full. */
export function nextFriend(taken: number[], size: number): number | null {
  for (let id = 1; id < size; id++) if (!taken.includes(id)) return id;
  return null;
}

/** A simple per-address count of requests in the current minute (kept in memory only, never stored). */
export class Limiter {
  private counts = new Map<string, number>();
  private minute = -1;
  constructor(private readonly perMinute = PER_MINUTE) {}
  allow(key: string, now = Date.now()): boolean {
    const minute = Math.floor(now / 60000);
    if (minute !== this.minute) {
      this.minute = minute;
      this.counts.clear();
    }
    const n = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, n);
    return n <= this.perMinute;
  }
}
