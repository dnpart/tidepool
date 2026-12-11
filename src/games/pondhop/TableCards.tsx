// The cards of Pond Hop with friends on other phones (phase 51): the lobby (who's in, how many computers, Start), a
// friend paused, a lost link (Connect again, or play on with a computer in their seat), the table ending, and the
// connect sheet.
import { lazy, Suspense } from 'react';
import { Segmented } from '../../settings/controls';
import { SeatCharacter } from '../seats';
import { MARBLE_COLORS, MARBLE_NAMES } from './board';
import { computerChoices, TABLE_SEATS, type TableInfo } from './table';
import type { Table } from './useTable';
import styles from './PondHop.module.css';

const Connect = lazy(() => import('../../together/Connect').then((m) => ({ default: m.Connect })));

const COUNT_WORDS = ['None', 'One', 'Two', 'Three'];

/** "Pip", "Pip and Sam", "Pip, Sam and Jo". */
export const andList = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export interface TableCardsProps {
  table: Table;
  /** "Pip", "You" or "Octopus", for a seat's label. */
  label: (seat: number) => string;
}

export function TableCards({ table, label }: TableCardsProps) {
  const { info, card, mySeat, role } = table;
  const host = info?.seats[0]?.name ?? 'your friend';
  const lostNames = table.lost.map((s) => (s === 0 && role === 'guest' ? host : (info?.seats[s]?.name ?? 'your friend')));
  const stop = (
    <button type="button" className={styles.textButton} onClick={table.leave}>Stop playing together</button>
  );

  return (
    <>
      {card === 'lobby' && info && (
        <Overlay labelledBy="ph-lobby">
          <h2 id="ph-lobby" className={styles.overlayTitle}>
            {role === 'host' ? 'Who’s playing' : `${host} is setting up the game`}
          </h2>
          <SeatsRow info={info} mySeat={mySeat} label={label} />
          {role === 'host' ? (
            <>
              <div className={styles.choice}>
                <span id="ph-computers" className={styles.menuLabel}>Computer players</span>
                <Segmented
                  options={computerChoices(info.seats.filter(Boolean).length).map((n) => ({ value: String(n), label: COUNT_WORDS[n] }))}
                  value={String(info.seats.length - info.seats.filter(Boolean).length)}
                  onChange={(v) => table.chooseComputers(Number(v))}
                  labelledBy="ph-computers"
                />
              </div>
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
        <Overlay labelledBy="ph-paused">
          <SeatCharacter seat={info.paused.seat} eyes="sleepy" size={80} deck={info.seats[info.paused.seat]?.deck} />
          <h2 id="ph-paused" className={styles.overlayTitle}>
            {info.paused.away ? `${label(info.paused.seat)} left the app` : `${label(info.paused.seat)} paused the game`}
          </h2>
          <p className={styles.overlaySub}>The game carries on when they come back.</p>
          {stop}
        </Overlay>
      )}

      {card === 'lost' && (
        <Overlay labelledBy="ph-lost">
          <h2 id="ph-lost" className={styles.overlayTitle}>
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
                <button type="button" className={styles.secondary} onClick={() => table.lost.forEach(table.playOn)}>
                  Play on without {lostNames.length > 1 ? 'them' : lostNames[0]}
                </button>
                <button type="button" className={styles.primary} onClick={table.connectAgain} autoFocus>Connect again</button>
              </div>
              <p className={styles.overlaySub}>Playing on, the computer moves their marbles.</p>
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
        <Overlay labelledBy="ph-left">
          <h2 id="ph-left" className={styles.overlayTitle}>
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
            game="pondhop"
            title="Pond Hop"
            table={{
              seats: TABLE_SEATS,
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
function SeatsRow({ info, mySeat, label }: { info: TableInfo; mySeat: number; label: (seat: number) => string }) {
  return (
    <ul className={styles.seats}>
      {info.seats.map((person, seat) => (
        <li key={seat} className={styles.seat}>
          <span className={styles.avatar} style={{ background: `color-mix(in srgb, ${MARBLE_COLORS[seat][1]} 40%, var(--surface))` }}>
            <SeatCharacter seat={seat} eyes={seat === mySeat ? 'happy' : 'rest'} size={44} deck={person?.deck} />
          </span>
          <span className={styles.seatName}>{label(seat)}</span>
          <span className={styles.hidden}>
            {MARBLE_NAMES[seat]} marbles{person ? '' : ', a computer player'}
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
