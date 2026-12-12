// The cards of a race with a friend on another phone (PLAN.md "Racing on two phones"): before the first round (the
// host's pace, Ready), the 3-2-1, paused, the end of a round (Play again), a lost link (Connect again) and the friend
// leaving; plus the connect sheet. Shared by Bubble Pals and Tide Swap.
import { lazy, Suspense } from 'react';
import { Segmented } from '../../settings/controls';
import { RacerFace } from './Faces';
import shared from './Falling.module.css';
import { Overlay } from './Overlay';
import { PACE_NAMES, PACES, type Pace } from './speed';
import type { FriendGame } from './useFriendGame';
import { matchOver, roundOfMatch, toWin } from '../../together/race';

const Connect = lazy(() => import('../../together/Connect').then((m) => ({ default: m.Connect })));

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);

export interface FriendCardsProps {
  game: FriendGame;
  /** The registry id and name, for the connect sheet. */
  gameId: string;
  title: string;
  /** Your name. */
  name: string;
  showEnd: boolean;
  /** Under the title before the first round. */
  intro: string;
  /** How a round was lost, for the end card: yours, and the friend's (given their name). */
  lostYours: string;
  lostTheirs: (friend: string) => string;
  /** How a round was won by clearing (Tide Swap): by you, and by the friend. */
  clearedYours?: string;
  clearedTheirs?: (friend: string) => string;
  /** The host changed the pace (to save it as the game's pace too). */
  onPace: (p: Pace) => void;
}

export function FriendCards({ game, gameId, title, name, showEnd, intro, lostYours, lostTheirs, clearedYours, clearedTheirs, onPace }: FriendCardsProps) {
  const { rs, friend, race } = game;
  const card = game.card(showEnd);
  const id = `${gameId}-friend`;
  const racer = (eyes: 'open' | 'happy' | 'sleepy', wave = false) => (
    <RacerFace eyes={eyes} size={90} wave={wave} className={wave ? shared.bob : undefined} deck={friend?.deck} />
  );
  const ready = () => race.dispatch({ kind: 'ready', seed: randomSeed() });
  const stop = friend && <button type="button" className={shared.textButton} onClick={game.leave}>Stop playing with {friend.name}</button>;

  return (
    <>
      {race.count !== null && game.connecting === false && (
        <div className={shared.countdown} role="status" aria-label={`Starting in ${race.count}`}>
          <span key={race.count}>{race.count}</span>
        </div>
      )}

      {rs && friend && card === 'lobby' && (
        <Overlay labelledBy={`${id}-lobby`}>
          {racer('open', true)}
          <h2 id={`${id}-lobby`} className={shared.overlayTitle}>Racing {friend.name}</h2>
          <p className={shared.overlaySub}>{intro}</p>
          <div className={shared.choice}>
            <span id={`${id}-pace`} className={shared.choiceLabel}>Pace</span>
            {rs.role === 'host' ? (
              <Segmented<Pace>
                labelledBy={`${id}-pace`}
                value={rs.pace}
                onChange={(p) => { race.dispatch({ kind: 'pace', pace: p }); onPace(p); }}
                options={PACES.map((p) => ({ value: p, label: PACE_NAMES[p] }))}
              />
            ) : (
              <span className={shared.friendNote}>{PACE_NAMES[rs.pace]}: {friend.name} picks the pace</span>
            )}
          </div>
          <ReadyRow ready={rs.ready} friend={friend.name} label="Ready" onReady={ready} />
          {stop}
        </Overlay>
      )}

      {rs && friend && card === 'end' && (() => {
        const youLost = rs.loser === 'me';
        const how = rs.how === 'cleared'
          ? (youLost ? clearedTheirs?.(friend.name) : clearedYours)
          : (youLost ? lostYours : lostTheirs(friend.name));
        const decided = matchOver(rs);
        const n = roundOfMatch(rs);
        const heading = rs.bestOf === 1
          ? (youLost ? `${friend.name} won this one` : `You won, ${name}!`)
          : !decided
            ? (youLost ? `${friend.name} took round ${n}` : `You took round ${n}!`)
            : (youLost ? `${friend.name} won the match` : `You won the match, ${name}!`);
        const score = rs.bestOf === 1
          ? `You ${rs.tally[0]} · ${friend.name} ${rs.tally[1]}`
          : !decided
            ? `Rounds: you ${rs.wins[0]} · ${friend.name} ${rs.wins[1]}. First to ${toWin(rs)} wins.`
            : `Rounds ${rs.wins[0]} to ${rs.wins[1]}. Matches: you ${rs.tally[0]} · ${friend.name} ${rs.tally[1]}`;
        return (
          <Overlay labelledBy={`${id}-end`}>
            {youLost ? racer('happy', true) : racer('sleepy')}
            <h2 id={`${id}-end`} className={shared.overlayTitle}>{heading}</h2>
            <p className={shared.overlaySub}>{how} {score}</p>
            <ReadyRow ready={rs.ready} friend={friend.name} label={decided ? 'Play again' : 'Next round'} onReady={ready} />
            {stop}
          </Overlay>
        );
      })()}

      {rs && friend && card === 'paused' && rs.paused && (
        <Overlay labelledBy={`${id}-paused`}>
          {racer('sleepy')}
          <h2 id={`${id}-paused`} className={shared.overlayTitle}>
            {game.myPause ? 'Paused' : rs.paused.away ? `${friend.name} left the app` : `${friend.name} paused the game`}
          </h2>
          <p className={shared.overlaySub}>
            {game.myPause ? `${friend.name} is waiting for you.` : `The race carries on when ${friend.name} comes back.`}
          </p>
          {game.myPause && (
            <div className={shared.overlayButtons}>
              <button type="button" className={shared.primary} onClick={() => race.dispatch({ kind: 'resume' })} autoFocus>Resume</button>
            </div>
          )}
        </Overlay>
      )}

      {rs && friend && card === 'lost' && (
        <Overlay labelledBy={`${id}-lost`}>
          {racer('sleepy')}
          <h2 id={`${id}-lost`} className={shared.overlayTitle}>The link to {friend.name} was lost</h2>
          <p className={shared.overlaySub}>
            {game.room
              ? 'Tap Connect again on both phones. The race carries on where it stopped.'
              : 'Tap Connect again on both phones and scan the codes again. The race carries on where it stopped.'}
          </p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.secondary} onClick={game.leave}>Stop playing</button>
            <button type="button" className={shared.primary} onClick={game.connectAgain} autoFocus>Connect again</button>
          </div>
        </Overlay>
      )}

      {rs && friend && card === 'left' && (
        <Overlay labelledBy={`${id}-left`}>
          {racer('sleepy')}
          <h2 id={`${id}-left`} className={shared.overlayTitle}>{friend.name} stopped playing</h2>
          <p className={shared.overlaySub}>You {rs.tally[0]} · {friend.name} {rs.tally[1]}</p>
          <div className={shared.overlayButtons}>
            <button type="button" className={shared.primary} onClick={game.leave} autoFocus>OK</button>
          </div>
        </Overlay>
      )}

      {game.connecting !== false && (
        <Suspense fallback={null}>
          <Connect
            game={gameId}
            title={title}
            again={game.connecting === 'again' && rs && friend ? { role: rs.role, friend: friend.name, room: game.room } : undefined}
            joinCode={game.joinCode ?? undefined}
            onConnected={game.connected}
            onCancel={game.cancelConnect}
          />
        </Suspense>
      )}
    </>
  );
}

/** Ready (or Play again) with a friend: the button, then who's still to tap it. */
function ReadyRow({ ready, friend, label, onReady }: { ready: [boolean, boolean]; friend: string; label: string; onReady: () => void }) {
  const [me, them] = ready;
  return (
    <>
      <p className={shared.friendNote} role="status">
        {me ? `Waiting for ${friend}…` : them ? `${friend} is ready.` : `Tap ${label} on both phones.`}
      </p>
      <div className={shared.overlayButtons}>
        <button type="button" className={shared.primary} onClick={onReady} disabled={me} autoFocus>
          {label}
        </button>
      </div>
    </>
  );
}
