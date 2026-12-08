// The order of the games on Home. Players can arrange it (Home's Arrange button); the order is kept on the phone in
// `tidepool.gameOrder` as a list of game ids. The usual order leads with Pond Hop, Tidepool's own game (Dec 8, the
// owner's call). Games added later than a saved order slot into their usual place in it.
import { useCallback, useState } from 'react';

export const ORDER_KEY = 'tidepool.gameOrder';

export const DEFAULT_ORDER = [
  'pondhop', 'solitaire', 'speed', 'fishy', 'pairs', 'blackjack', 'dominoes', 'bubblepals', 'coralstack', 'tideswap', 'go',
];

/**
 * The games in the saved order: ids that no longer exist are dropped, and a game the saved order doesn't name goes in
 * just after the game before it in the usual order (or first, if none of those are there).
 */
export function arrange(ids: string[], saved: string[] | null): string[] {
  const usual = [...ids].sort((a, b) => rank(a) - rank(b));
  if (!saved) return usual;
  const known = new Set(ids);
  const out = saved.filter((id, i) => known.has(id) && saved.indexOf(id) === i);
  usual.forEach((id, i) => {
    if (out.includes(id)) return;
    const before = usual.slice(0, i).reverse().find((b) => out.includes(b));
    out.splice(before === undefined ? 0 : out.indexOf(before) + 1, 0, id);
  });
  return out;
}

/** Usual position; games missing from DEFAULT_ORDER go last. */
const rank = (id: string) => {
  const i = DEFAULT_ORDER.indexOf(id);
  return i < 0 ? DEFAULT_ORDER.length : i;
};

/** Moves the game at `from` to `to`. */
export function move(order: string[], from: number, to: number): string[] {
  const next = order.slice();
  const [id] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, id);
  return next;
}

export function loadOrder(): string[] | null {
  try {
    const d = JSON.parse(localStorage.getItem(ORDER_KEY) ?? 'null');
    return Array.isArray(d) && d.every((x) => typeof x === 'string') ? d : null;
  } catch {
    return null;
  }
}

function saveOrder(order: string[] | null) {
  try {
    if (order) localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    else localStorage.removeItem(ORDER_KEY);
  } catch {
    // Blocked storage: the order lasts until the app closes
  }
}

/** The game ids in the player's order, a way to change it, and a way back to the usual order. */
export function useGameOrder(ids: string[]) {
  const [saved, setSaved] = useState(loadOrder);
  const order = arrange(ids, saved);
  const set = useCallback((next: string[]) => {
    setSaved(next);
    saveOrder(next);
  }, []);
  const reset = useCallback(() => {
    setSaved(null);
    saveOrder(null);
  }, []);
  return { order, set, reset, custom: saved !== null };
}
