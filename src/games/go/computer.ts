// Asks the worker (computerWorker.ts) for the computer's move. Where workers aren't available it thinks on the main
// thread instead, after a beat so the screen can show the stone just played first.
import { chooseMove, type GoChoice, type Level } from './ai';
import type { MoveAnswer, MoveRequest } from './computerWorker';
import type { GoState } from './rules';

export interface Computer {
  /** The move for the side to move. A newer request (or `stop`) leaves an older one unanswered. */
  think(state: GoState, level: Level): Promise<GoChoice>;
  stop(): void;
}

export function makeComputer(): Computer {
  let worker: Worker | null = null;
  try {
    if (typeof Worker !== 'undefined') worker = new Worker(new URL('./computerWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    worker = null;
  }
  let latest = 0;
  const waiting = new Map<number, (p: GoChoice) => void>();
  if (worker) {
    worker.onmessage = (e: MessageEvent<MoveAnswer>) => {
      const resolve = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      if (resolve && e.data.id === latest) resolve(e.data.point);
    };
  }
  return {
    think(state, level) {
      const id = ++latest;
      return new Promise((resolve) => {
        if (worker) {
          waiting.set(id, resolve);
          const request: MoveRequest = { id, state, level };
          worker.postMessage(request);
        } else {
          setTimeout(() => {
            if (id === latest) resolve(chooseMove(state, level));
          }, 50);
        }
      });
    },
    stop() {
      latest++;
      waiting.clear();
      worker?.terminate();
      worker = null;
    },
  };
}
