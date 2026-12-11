// A game's line to the friend's phone, once the QR codes are swapped (Connect.tsx): who the friend is, sending and
// hearing messages as JSON, and one call when the line is lost. Kept free of the QR and camera code, so game screens
// can use it without loading those.
import { DECK_IDS, type DeckId } from '../decks/decks';
import type { Channel, Link } from './link';
import type { Role } from './race';

/** Bumped when phones on different versions of Tidepool could no longer understand each other. */
export const PROTOCOL = 1;
/** How long a shaky link may stay "disconnected" before the game says it was lost. */
const SHAKY_MS = 4000;
/** How long to wait for the friend's hello once the line is open. */
const HELLO_MS = 8000;

export interface FriendInfo {
  name: string;
  deck: DeckId;
}

export interface Hello extends FriendInfo {
  t: 'hello';
  v: number;
  /** The game the phone is in (its registry id), and its name for saying so. */
  game: string;
  title: string;
}

export interface Session {
  role: Role;
  friend: FriendInfo;
  /** Online: the room's code, so Connect again can ask for the same room. Nearby: undefined. */
  room?: string;
  send(message: object): void;
  /** Every message after the hello, parsed (anything that isn't JSON is dropped). Kept until someone listens. */
  listen(handler: (message: unknown) => void): void;
  /** Called once when the line is lost (not after `close`). */
  onLost(handler: () => void): void;
  close(): void;
}

export type SessionProblem = { problem: 'otherGame'; title: string } | { problem: 'version' } | { problem: 'silent' };

function isHello(m: unknown): m is Hello {
  if (!m || typeof m !== 'object') return false;
  const o = m as Record<string, unknown>;
  return o.t === 'hello' && typeof o.v === 'number' && typeof o.game === 'string' && typeof o.name === 'string';
}

/** Says hello on a fresh line and waits for the friend's; the session if both are in the same game. */
export function openSession(link: Link, channel: Channel, role: Role, me: Omit<Hello, 't' | 'v'>): Promise<Session | SessionProblem> {
  return new Promise((resolve) => {
    let handler: ((m: unknown) => void) | null = null;
    const early: unknown[] = [];
    let lostHandler: (() => void) | null = null;
    let closed = false;
    let lost = false;
    let shaky: ReturnType<typeof setTimeout> | undefined;
    let hello: Hello | null = null;

    const markLost = () => {
      if (closed || lost) return;
      lost = true;
      lostHandler?.();
    };
    const session = (friend: FriendInfo): Session => ({
      role,
      friend,
      send: (m) => channel.send(JSON.stringify(m)),
      listen: (h) => {
        handler = h;
        early.splice(0).forEach(h);
      },
      onLost: (h) => {
        lostHandler = h;
        if (lost) h();
      },
      close: () => {
        closed = true;
        clearTimeout(shaky);
        channel.close();
        link.pc.close();
      },
    });

    const timer = setTimeout(() => !hello && resolve({ problem: 'silent' }), HELLO_MS);
    channel.listen((text) => {
      let m: unknown;
      try {
        m = JSON.parse(text);
      } catch {
        return;
      }
      if (!hello) {
        if (!isHello(m)) return;
        hello = m;
        clearTimeout(timer);
        if (m.v !== PROTOCOL) return resolve({ problem: 'version' });
        if (m.game !== me.game) return resolve({ problem: 'otherGame', title: typeof m.title === 'string' ? m.title.slice(0, 40) : 'another game' });
        const deck = DECK_IDS.includes(m.deck) ? m.deck : 'sea';
        return resolve(session({ name: m.name.slice(0, 40) || 'friend', deck }));
      }
      if (handler) handler(m);
      else early.push(m);
    });
    channel.onClose(markLost);
    link.pc.addEventListener('connectionstatechange', () => {
      const s = link.pc.connectionState;
      clearTimeout(shaky);
      if (s === 'failed' || s === 'closed') markLost();
      else if (s === 'disconnected') shaky = setTimeout(markLost, SHAKY_MS);
    });
    channel.send(JSON.stringify({ t: 'hello', v: PROTOCOL, ...me } satisfies Hello));
  });
}
