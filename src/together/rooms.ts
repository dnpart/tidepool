// Online play (PLAN.md "Playing online with room codes"): talks to Tidepool's small room service (worker/), where two
// phones meet by a short code and pass each other the WebRTC offer and answer. Nothing else goes through it: names,
// decks and moves travel phone to phone once the link is open, and the room closes.

/** The room service. `VITE_ROOM_SERVICE` points a local build at `wrangler dev` for testing. */
export const ROOM_SERVICE: string = import.meta.env.VITE_ROOM_SERVICE ?? 'https://tidepool-rooms.drnightphlox.workers.dev';

/** A room waits this long for friends (the service closes it then too). */
export const ROOM_MINUTES = 10;

/** Free public address check, used if the service can't be reached for relay keys. */
const STUN_ONLY: RTCIceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];

/** The address check plus, when the service has a relay key, short-lived relay credentials. */
export async function iceServers(): Promise<RTCIceServer[]> {
  try {
    const r = await fetch(`${ROOM_SERVICE}/ice`, { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!r.ok) return STUN_ONLY;
    const body = (await r.json()) as { iceServers?: RTCIceServer[] };
    return Array.isArray(body.iceServers) && body.iceServers.length > 0 ? body.iceServers : STUN_ONLY;
  } catch {
    return STUN_ONLY;
  }
}

/** Letters and digits that can't be mixed up (matches worker/src/rules.ts). */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A typed code as the service reads it, or null: case and spaces don't matter, and O/0, I/1/L read as their twins. */
export function normalizeCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[\s-]/g, '').replace(/[O0]/g, 'Q').replace(/[I1L]/g, 'J');
  if (code.length !== 4) return null;
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return null;
  return code;
}

export type RoomProblem = 'noRoom' | 'full' | 'otherGame' | 'version' | 'busy';

/** What the room tells a phone (worker/src/rules.ts `ServerMessage`), plus `gone` when the line to it drops. */
export type RoomEvent =
  | { t: 'room'; code: string }
  | { t: 'welcome'; id: number }
  | { t: 'joined'; id: number }
  | { t: 'left'; id: number }
  | { t: 'from'; from: number; data: unknown }
  | { t: 'closed' }
  | { t: 'expired' }
  | { t: 'error'; why: RoomProblem; game?: string }
  | { t: 'gone' };

/** The line to a room. Events that arrive before anyone listens are kept. */
export interface RoomLine {
  /** To the host (a friend), or to friend `to` (the host). */
  send(data: unknown, to?: number): void;
  listen(handler: (e: RoomEvent) => void): void;
  close(): void;
}

function openLine(url: string): RoomLine {
  const early: RoomEvent[] = [];
  let handler: ((e: RoomEvent) => void) | null = null;
  let done = false;
  const emit = (e: RoomEvent) => (handler ? handler(e) : early.push(e));
  let ws: WebSocket;
  try {
    ws = new WebSocket(url);
  } catch {
    queueMicrotask(() => emit({ t: 'gone' }));
    return { send: () => {}, listen: (h) => { handler = h; early.splice(0).forEach(h); }, close: () => {} };
  }
  ws.addEventListener('message', (e) => {
    try {
      emit(JSON.parse(String(e.data)) as RoomEvent);
    } catch {
      // not ours
    }
  });
  ws.addEventListener('close', () => !done && emit({ t: 'gone' }), { once: true });
  return {
    send: (data, to) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ t: 'to', to, data })),
    listen: (h) => {
      handler = h;
      early.splice(0).forEach(h);
    },
    close: () => {
      done = true;
      ws.close();
    },
  };
}

const wsBase = () => ROOM_SERVICE.replace(/^http/, 'ws');

/** Makes a room for `size` phones (asking for `want`, the last room's code, if it's free) and waits there. */
export function makeRoom(game: string, v: number, size = 2, want?: string): RoomLine {
  const q = new URLSearchParams({ game, v: String(v), size: String(size) });
  if (want) q.set('want', want);
  return openLine(`${wsBase()}/rooms/new?${q}`);
}

/** Joins the room with this code. */
export function joinRoom(code: string, game: string, v: number): RoomLine {
  return openLine(`${wsBase()}/rooms/${encodeURIComponent(code)}?${new URLSearchParams({ game, v: String(v) })}`);
}

/** The link that opens this game and joins the room (`#/play/<game>/join/<code>`). */
export function joinLink(game: string, code: string): string {
  return `${location.origin}${location.pathname}#/play/${game}/join/${code}`;
}

// A join link opened the game: the game's friend sheet picks the code up once (pendingJoin)
let pending: { game: string; code: string } | null = null;
export function rememberJoin(game: string, code: string) {
  pending = { game, code };
}
export function takeJoin(game: string): string | null {
  if (!pending || pending.game !== game) return null;
  const { code } = pending;
  pending = null;
  return code;
}
