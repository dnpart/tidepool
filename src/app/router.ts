import { useEffect, useState } from 'react';
import { rememberJoin } from '../together/rooms';

export type Route =
  | { name: 'home' }
  | { name: 'settings' }
  | { name: 'gallery' }
  /** Every drawn asset laid out for the Illustrator export (scripts/export-art.mjs). */
  | { name: 'art' }
  | { name: 'together' }
  /** `from: 'home'` when opened from Home's tips, so Back returns there instead of to Settings. */
  | { name: 'about'; from?: 'home' }
  | { name: 'feedback'; from?: 'home' }
  /** Settings → What's new (`#/whats-new`). */
  | { name: 'whatsNew'; from?: 'home' }
  /** `join`: a room code from a friend's link (`#/play/bubblepals/join/K7MQ`), for online play. */
  | { name: 'play'; gameId: string; join?: string };

/** Parses a location hash such as "#/play/solitaire". Anything unknown goes Home. */
export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'settings' && parts.length === 1) return { name: 'settings' };
  if (parts[0] === 'gallery' && parts.length === 1) return { name: 'gallery' };
  if (parts[0] === 'art' && parts.length === 1) return { name: 'art' };
  if (parts[0] === 'together' && parts.length === 1) return { name: 'together' };
  if (parts[0] === 'whats-new' && parts.length <= 2) {
    if (parts.length === 1) return { name: 'whatsNew' };
    if (parts[1] === 'home') return { name: 'whatsNew', from: 'home' };
  }
  if ((parts[0] === 'about' || parts[0] === 'feedback') && parts.length <= 2) {
    if (parts.length === 1) return { name: parts[0] };
    if (parts[1] === 'home') return { name: parts[0], from: 'home' };
  }
  if (parts[0] === 'play' && parts.length === 2) return { name: 'play', gameId: parts[1] };
  if (parts[0] === 'play' && parts.length === 4 && parts[2] === 'join') return { name: 'play', gameId: parts[1], join: parts[3] };
  return { name: 'home' };
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'settings':
      return '#/settings';
    case 'gallery':
      return '#/gallery';
    case 'art':
      return '#/art';
    case 'together':
      return '#/together';
    case 'about':
    case 'feedback':
      return route.from === 'home' ? `#/${route.name}/home` : `#/${route.name}`;
    case 'whatsNew':
      return route.from === 'home' ? '#/whats-new/home' : '#/whats-new';
    case 'play':
      return `#/play/${route.gameId}`;
  }
}

/**
 * The route for the address bar. A friend's room link is handed to the game's friend sheet (`rememberJoin`) and the
 * address goes back to the plain game, so a reload or coming back later doesn't join again.
 */
function current(): Route {
  const route = parseHash(window.location.hash);
  if (route.name !== 'play' || !route.join) return route;
  rememberJoin(route.gameId, route.join);
  const plain: Route = { name: 'play', gameId: route.gameId };
  history.replaceState(history.state, '', hrefFor(plain));
  return plain;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(current);
  useEffect(() => {
    const onChange = () => setRoute(current());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
