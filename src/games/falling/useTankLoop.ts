// Keeps time for one tank of a falling-block game: its piece falls a row each tick, and after a landing each step
// (a chain link, a wave) resolves on its own beat. The effect restarts only when play starts or stops or the phase
// changes, so sliding and turning never reset the fall timer. Used for your tank and, in Versus, the opponent's.
import { useEffect, useRef, type MutableRefObject } from 'react';

/** The beat after a piece lands, and between links of a chain. */
export const LAND_MS = 160;
export const LINK_MS = 520;

/** What the loop needs from a game's tank. */
export interface LoopTank {
  /** The loop acts on 'falling' and 'resolving'; anything else (over, a level won) waits. */
  phase: string;
  /** Pieces dealt so far: a new piece restarts the fall timer. */
  dealt: number;
}

export function useTankLoop<T extends LoopTank>({ tank, tankRef, apply, running, fallMs, reduced, fall, resolve, restartKey, lock }: {
  tank: T;
  tankRef: MutableRefObject<T>;
  apply: (next: T) => void;
  running: boolean;
  /** Read on every tick, so the speed can change as the game goes on. */
  fallMs: () => number;
  reduced: boolean;
  /** The game's own rules: one row down, and one step after a landing. */
  fall: (t: T) => T;
  resolve: (t: T) => T;
  /** Changing this restarts the timer at once, e.g. when the speed changes mid-fall (Tide Swap's flick down). */
  restartKey?: unknown;
  /**
   * A lock delay (Coral Stack): while `resting` says the piece sits on something, its next step (which locks it) waits
   * at least `lockMs`, not just one fall step, so fast levels still leave a moment to slide or turn it. The screen
   * restarts the wait by changing `restartKey`.
   */
  lock?: { resting: (t: T) => boolean; lockMs: number };
}) {
  const fallRef = useRef(fallMs);
  fallRef.current = fallMs;
  const applyRef = useRef(apply);
  applyRef.current = apply;
  const rules = useRef({ fall, resolve });
  rules.current = { fall, resolve };
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (!running) return;
    let timer: ReturnType<typeof setTimeout>;
    const link = reduced ? LINK_MS / 2 : LINK_MS;
    /** How long until the next fall step: one step, or the lock delay if the piece is sitting on something. */
    const step = (t: T) => {
      const l = lockRef.current;
      return l && l.resting(t) ? Math.max(fallRef.current(), l.lockMs) : fallRef.current();
    };
    const tick = () => {
      const t = tankRef.current;
      if (t.phase === 'falling') {
        applyRef.current(rules.current.fall(t));
        if (tankRef.current.phase === 'falling') timer = setTimeout(tick, step(tankRef.current));
      } else if (t.phase === 'resolving') {
        applyRef.current(rules.current.resolve(t));
        if (tankRef.current.phase === 'resolving') timer = setTimeout(tick, link);
      }
    };
    timer = setTimeout(tick, tank.phase === 'falling' ? step(tankRef.current) : LAND_MS);
    return () => clearTimeout(timer);
  }, [running, tank.phase, tank.dealt, tankRef, reduced, restartKey]);
}
