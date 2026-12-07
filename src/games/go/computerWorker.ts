// Picks the computer's move (ai.ts `chooseMove`) off the main thread: Hard thinks for up to about a second on a phone,
// and the board must never freeze while it does.
import { chooseMove, type GoChoice, type Level } from './ai';
import type { GoState } from './rules';

export interface MoveRequest {
  id: number;
  state: GoState;
  level: Level;
}

export interface MoveAnswer {
  id: number;
  point: GoChoice;
}

self.onmessage = (e: MessageEvent<MoveRequest>) => {
  const { id, state, level } = e.data;
  const answer: MoveAnswer = { id, point: chooseMove(state, level) };
  self.postMessage(answer);
};
