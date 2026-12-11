// Tidepool's room service (PLAN.md "Playing online with room codes"): two to four phones meet in a room by a short code
// and pass each other the few messages that set up a direct WebRTC link, then leave. It keeps nothing: rooms live in
// memory (one Durable Object each, with no storage but its closing alarm), nothing is logged, and it never sees names,
// decks or moves, which travel phone to phone over the encrypted link. It also hands out short-lived relay (TURN)
// credentials when the relay key is set.
import { DurableObject } from 'cloudflare:workers';
import {
  allowedOrigin,
  Limiter,
  makeCode,
  MAX_MESSAGES,
  MAX_SIZE,
  nextFriend,
  normalizeCode,
  parseClient,
  ROOM_MS,
  route,
  validWord,
  type ServerMessage,
} from './rules';

interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
}

/** What the room remembers about each phone's line (kept with the line itself, not stored). */
interface Phone {
  id: number;
  sent: number;
  /** The host's only: what kind of room it is. */
  game?: string;
  v?: string;
  size?: number;
}

const send = (ws: WebSocket, m: ServerMessage) => {
  try {
    ws.send(JSON.stringify(m));
  } catch {
    // already closed
  }
};

const shut = (ws: WebSocket, code = 1000, reason = '') => {
  try {
    ws.close(code, reason);
  } catch {
    // already closed
  }
};

export class Room extends DurableObject<Env> {
  private phones(): { ws: WebSocket; phone: Phone }[] {
    return this.ctx
      .getWebSockets()
      .map((ws) => ({ ws, phone: (ws.deserializeAttachment() as Phone | null) ?? { id: -1, sent: 0 } }))
      .filter((p) => p.phone.id >= 0);
  }

  private host() {
    return this.phones().find((p) => p.phone.id === 0) ?? null;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    const game = url.searchParams.get('game')!;
    const v = url.searchParams.get('v')!;

    if (url.pathname === '/host') {
      // A code already in use: the Worker tries another
      if (this.host()) return new Response('busy', { status: 409 });
      const size = Math.min(MAX_SIZE, Math.max(2, Number(url.searchParams.get('size')) || 2));
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ id: 0, sent: 0, game, v, size } satisfies Phone);
      await this.ctx.storage.setAlarm(Date.now() + ROOM_MS);
      send(server, { t: 'room', code: url.searchParams.get('code')! });
      return new Response(null, { status: 101, webSocket: client });
    }

    // A friend: accepted either way, so the page can be told why it can't join
    const host = this.host();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: -1, sent: 0 } satisfies Phone);
    const refuse = (m: ServerMessage) => {
      send(server, m);
      shut(server);
      return new Response(null, { status: 101, webSocket: client });
    };
    if (!host) return refuse({ t: 'error', why: 'noRoom' });
    if (host.phone.game !== game) return refuse({ t: 'error', why: 'otherGame', game: host.phone.game });
    if (host.phone.v !== v) return refuse({ t: 'error', why: 'version' });
    const taken = this.phones().map((p) => p.phone.id).filter((id) => id > 0);
    const id = nextFriend(taken, host.phone.size ?? 2);
    if (id === null) return refuse({ t: 'error', why: 'full' });
    server.serializeAttachment({ id, sent: 0 } satisfies Phone);
    send(server, { t: 'welcome', id });
    send(host.ws, { t: 'joined', id });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, text: string | ArrayBuffer) {
    const phone = (ws.deserializeAttachment() as Phone | null) ?? { id: -1, sent: 0 };
    const m = typeof text === 'string' ? parseClient(text) : null;
    if (!m || phone.id < 0 || phone.sent >= MAX_MESSAGES) return shut(ws, 1008, 'refused');
    ws.serializeAttachment({ ...phone, sent: phone.sent + 1 });
    const r = route(phone.id, m);
    const target = r && this.phones().find((p) => p.phone.id === r.to);
    if (r && target) send(target.ws, r.out);
  }

  async webSocketClose(ws: WebSocket) {
    await this.gone(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.gone(ws);
  }

  private async gone(ws: WebSocket) {
    const phone = (ws.deserializeAttachment() as Phone | null) ?? { id: -1, sent: 0 };
    shut(ws);
    if (phone.id === 0) {
      // The host left: the room closes
      for (const p of this.phones()) {
        if (p.ws === ws) continue;
        send(p.ws, { t: 'closed' });
        shut(p.ws);
      }
      await this.ctx.storage.deleteAlarm();
    } else if (phone.id > 0) {
      const host = this.host();
      if (host) send(host.ws, { t: 'left', id: phone.id });
    }
  }

  async alarm() {
    for (const { ws } of this.phones()) {
      send(ws, { t: 'expired' });
      shut(ws);
    }
  }
}

const limiter = new Limiter();

function withCors(response: Response, origin: string): Response {
  const r = new Response(response.body, response);
  r.headers.set('Access-Control-Allow-Origin', origin);
  r.headers.set('Vary', 'Origin');
  r.headers.set('Cache-Control', 'no-store');
  return r;
}

const STUN_ONLY = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] };

/** Short-lived relay credentials from Cloudflare's TURN service, or just the address check if there's no relay key. */
async function iceServers(env: Env): Promise<unknown> {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN_ONLY;
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: 3600 }),
  });
  if (!r.ok) return STUN_ONLY;
  const body = (await r.json()) as { iceServers?: { urls: string | string[]; username?: string; credential?: string } | { urls: string | string[] }[] };
  const list = Array.isArray(body.iceServers) ? body.iceServers : body.iceServers ? [body.iceServers] : [];
  // Browsers time out on port 53, so leave those addresses out
  const servers = list
    .map((s) => ({ ...s, urls: ([] as string[]).concat(s.urls).filter((u) => !/:53(\?|$)/.test(u)) }))
    .filter((s) => s.urls.length > 0);
  return servers.length > 0 ? { iceServers: servers } : STUN_ONLY;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    if (!allowedOrigin(origin)) return new Response('Not here', { status: 403 });
    const address = request.headers.get('CF-Connecting-IP') ?? 'unknown';

    if (url.pathname === '/ice') {
      if (!limiter.allow(address)) return withCors(new Response('Slow down', { status: 429 }), origin!);
      return withCors(Response.json(await iceServers(env)), origin!);
    }

    const game = url.searchParams.get('game');
    const v = url.searchParams.get('v');
    if (request.headers.get('Upgrade') !== 'websocket' || !validWord(game) || !validWord(v)) {
      return new Response('Not here', { status: 400 });
    }

    if (url.pathname === '/rooms/new') {
      if (!limiter.allow(address)) return new Response('Slow down', { status: 429 });
      // Connecting again after a lost link asks for the last room's code, so the friend's phone finds it by itself
      const want = normalizeCode(url.searchParams.get('want') ?? '');
      for (let tries = 0; tries < 5; tries++) {
        const code = tries === 0 && want ? want : makeCode();
        const room = env.ROOMS.get(env.ROOMS.idFromName(code));
        const inner = new URL(`https://room/host?code=${code}&game=${game}&v=${v}&size=${url.searchParams.get('size') ?? '2'}`);
        const r = await room.fetch(new Request(inner, request));
        if (r.status !== 409) return r;
      }
      return new Response('Busy', { status: 503 });
    }

    const match = /^\/rooms\/([^/]+)$/.exec(url.pathname);
    const code = match && normalizeCode(decodeURIComponent(match[1]));
    if (!code) return new Response('Not here', { status: 404 });
    const room = env.ROOMS.get(env.ROOMS.idFromName(code));
    return room.fetch(new Request(new URL(`https://room/guest?game=${game}&v=${v}`), request));
  },
};
