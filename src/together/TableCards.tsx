// The cards of a turn-based game with friends on other phones (Pond Hop, Fishy, Go, Dominoes, Speed): the lobby (who's in, how many
// computers, Start), a friend paused, a lost link (Connect again, or play on with a computer in their seat), the table
// ending, and the connect sheet.
import { lazy, Suspense } from 'react';
import { SeatCharacter } from '../games/seats';
import { Segmented } from '../settings/controls';
import { computerChoices, type TableInfo } from './table';
import type { Table } from './useTable';
import styles from './TableCards.module.css';

const Connect = lazy(() => import('./Connect').then((m) => ({ default: m.Connect })));

const COUNT_WORDS = ['None', 'One', 'Two', 'Three'];

/** "Pip", "Pip and Sam", "Pip, Sam and Jo". */
export const andList = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export interface TableCardsProps {
  table: Table;
  /** The game's registry id (also the cards' id prefix) and its name. */
  gameId: string;
  title: string;
  /** "Pip", "You" or "Octopus", for a seat's label. */
  label: (seat: number) => string;
  /** A seat's color behind its character (Pond Hop: its marbles), and its name for screen readers. */
  tint?: (seat: number) => string;
  colorName?: (seat: number) => string;
}

export function TableCards({ table, gameId, title, label, tint, colorName }: TableCardsProps) {
  const { info, card, mySeat, role } = table;
  const host = info?.seats[0]?.name ?? 'your friend';
  const lostNames = table.lost.map((s) => (s === 0 && role === 'guest' ? host : (info?.seats[s]?.name ?? 'your friend')));
  const stop = (
    <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
  );
  const people = info ? info.seats.filter(Boolean).length : 0;
  const choices = computerChoices(people, table.maxSeats);
  /** With only two people, playing on without one isn't playing together any more. */
  const canPlayOn = people - table.lost.length >= 2;

  return (
    <>
      {card === 'lobby' && info && (
        <Overlay labelledBy={`${gameId}-lobby`}>
          <h2 id={`${gameId}-lobby`} className={styles.overlayTitle}>
            {role === 'host' ? 'Who’s playing' : `${host} is setting up the game`}
          </h2>
          <SeatsRow info={info} mySeat={mySeat} label={label} tint={tint} colorName={colorName} />
          {role === 'host' ? (
            <>
              {choices.length > 1 && (
                <div className={styles.choice}>
                  <span id={`${gameId}-computers`} className={styles.menuLabel}>Computer players</span>
                  <Segmented
                    options={choices.map((n) => ({ value: String(n), label: COUNT_WORDS[n] }))}
                    value={String(info.seats.length - people)}
                    onChange={(v) => table.chooseComputers(Number(v))}
                    labelledBy={`${gameId}-computers`}
                  />
                </div>
              )}
              <div className={styles.overlayButtons}>
                <button type="button" className={styles.primary} onClick={table.start} autoFocus>Start</button>
              </div>
            </>
          ) : (
            <p className={styles.overlaySub} role="status">Waiting for {host} to start…</p>
          )}
          {stop}
        </Overlay>
      )}

      {card === 'paused' && info?.paused && (
        <Overlay labelledBy={`${gameId}-paused`}>
          <SeatCharacter seat={info.paused.seat} eyes="sleepy" size={80} deck={info.seats[info.paused.seat]?.deck} />
          <h2 id={`${gameId}-paused`} className={styles.overlayTitle}>
            {info.paused.away ? `${label(info.paused.seat)} left the app` : `${label(info.paused.seat)} paused the game`}
          </h2>
          <p className={styles.overlaySub}>The game carries on when they come back.</p>
          {stop}
        </Overlay>
      )}

      {card === 'lost' && (
        <Overlay labelledBy={`${gameId}-lost`}>
          <h2 id={`${gameId}-lost`} className={styles.overlayTitle}>
            {lostNames.length > 1 ? `The links to ${andList(lostNames)} were lost` : `The link to ${lostNames[0]} was lost`}
          </h2>
          {role === 'host' ? (
            <>
              <p className={styles.overlaySub}>
                {table.room
                  ? `Tap Connect again here and on ${andList(lostNames)}’s phone. The game carries on where it stopped.`
                  : `Tap Connect again on both phones and scan the codes again. The game carries on where it stopped.`}
              </p>
              <div className={styles.overlayButtons}>
                {canPlayOn ? (
                  <button type="button" className={styles.secondary} onClick={() => table.lost.forEach(table.playOn)}>
                    Play on without {lostNames.length > 1 ? 'them' : lostNames[0]}
                  </button>
                ) : (
                  <button type="button" className={styles.secondary} onClick={table.leave}>Stop playing</button>
                )}
                <button type="button" className={styles.primary} onClick={table.connectAgain} autoFocus>Connect again</button>
              </div>
              {canPlayOn && <p className={styles.overlaySub}>Playing on, a computer takes their seat.</p>}
            </>
          ) : table.lost.includes(0) ? (
            <>
              <p className={styles.overlaySub}>
                {table.room
                  ? 'Tap Connect again on both phones. The game carries on where it stopped.'
                  : 'Tap Connect again on both phones and scan the codes again. The game carries on where it stopped.'}
              </p>
              <div className={styles.overlayButtons}>
                <button type="button" className={styles.secondary} onClick={table.leave}>Stop playing</button>
                <button type="button" className={styles.primary} onClick={table.connectAgain} autoFocus>Connect again</button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.overlaySub} role="status">{host} can connect again, or play on without them.</p>
              {stop}
            </>
          )}
        </Overlay>
      )}

      {card === 'left' && (
        <Overlay labelledBy={`${gameId}-left`}>
          <h2 id={`${gameId}-left`} className={styles.overlayTitle}>
            {table.left === 'host' ? `${host} stopped playing` : table.left === 'gone' ? 'The game went on without you' : 'Your friends stopped playing'}
          </h2>
          <p className={styles.overlaySub}>
            {table.left === 'gone' ? `${host} played on while your phone was away. ` : ''}Your own game against the computer is just as you left it.
          </p>
          <div className={styles.overlayButtons}>
            <button type="button" className={styles.primary} onClick={table.dismiss} autoFocus>OK</button>
          </div>
        </Overlay>
      )}

      {table.connecting !== false && (
        <Suspense fallback={null}>
          <Connect
            game={gameId}
            title={title}
            table={{
              seats: table.maxSeats,
              expect: table.connecting === 'again' && role === 'host' ? table.lost.length : undefined,
              onDone: table.connectDone,
            }}
            again={
              table.connecting === 'again' && role
                ? { role, friend: role === 'host' ? andList(lostNames) : host, room: table.room }
                : undefined
            }
            joinCode={table.joinCode ?? undefined}
            onConnected={table.connected}
            onCancel={table.cancelConnect}
          />
        </Suspense>
      )}
    </>
  );
}

/** Everyone at the table: their character on a tint of their marble color, and their name. */
function SeatsRow({ info, mySeat, label, tint, colorName }: Pick<TableCardsProps, 'label' | 'tint' | 'colorName'> & { info: TableInfo; mySeat: number }) {
  return (
    <ul className={styles.seats}>
      {info.seats.map((person, seat) => (
        <li key={seat} className={styles.seat}>
          <span className={styles.avatar} style={{ background: tint ? `color-mix(in srgb, ${tint(seat)} 40%, var(--surface))` : 'var(--accent-soft)' }}>
            <SeatCharacter seat={seat} eyes={seat === mySeat ? 'happy' : 'rest'} size={44} deck={person?.deck} />
          </span>
          <span className={styles.seatName}>{label(seat)}</span>
          <span className={styles.hidden}>
            {[colorName?.(seat), person ? null : 'a computer player'].filter(Boolean).join(', ')}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Overlay({ children, labelledBy }: { children: React.ReactNode; labelledBy: string }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.overlayCard} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  );
}
