import { describe, expect, it } from 'vitest';
import { isRaceMessage, matchOver, newRace, racing, roundOfMatch, step, type RaceEvent, type RaceMessage, type RaceState } from './race';

/** Two phones wired together: events on one deliver its messages to the other, unless the link is cut. */
function pair(bestOf = 1) {
  const phones = { host: newRace('host', 'steady', bestOf), guest: newRace('guest', 'steady', bestOf) };
  const arrived = { host: 0, guest: 0 };
  let cut = false;
  let seed = 100;
  const other = (who: 'host' | 'guest') => (who === 'host' ? 'guest' : 'host');
  const deliver = (to: 'host' | 'guest', msgs: RaceMessage[]) => {
    if (cut) return;
    for (const msg of msgs) run(to, { kind: 'msg', msg, seed: seed++ });
  };
  const run = (who: 'host' | 'guest', e: RaceEvent) => {
    const r = step(phones[who], e);
    phones[who] = r.state;
    arrived[who] += r.arrived;
    deliver(other(who), r.out);
    return r;
  };
  return {
    phones, arrived, run,
    cut: (v: boolean) => { cut = v; },
    both: (e: RaceEvent) => { run('host', e); run('guest', e); },
  };
}

const startRound = (p: ReturnType<typeof pair>) => {
  p.run('host', { kind: 'ready', seed: 7 });
  p.run('guest', { kind: 'ready', seed: 8 });
  p.both({ kind: 'counted' });
};

describe('racing on two phones', () => {
  it('starts a round with the host’s seed and pace once both are ready', () => {
    const p = pair();
    p.run('host', { kind: 'pace', pace: 'quick' });
    expect(p.phones.guest.pace).toBe('quick');
    p.run('guest', { kind: 'pace', pace: 'gentle' });
    expect(p.phones.host.pace).toBe('quick');
    p.run('host', { kind: 'ready', seed: 7 });
    expect(p.phones.host.stage).toBe('lobby');
    p.run('guest', { kind: 'ready', seed: 8 });
    for (const s of [p.phones.host, p.phones.guest]) {
      expect(s).toMatchObject({ stage: 'playing', round: 1, seed: p.phones.host.seed, pace: 'quick', counting: true });
      expect(racing(s)).toBe(false);
    }
    p.both({ kind: 'counted' });
    expect(racing(p.phones.host) && racing(p.phones.guest)).toBe(true);
  });

  it('the guest being ready first works too', () => {
    const p = pair();
    p.run('guest', { kind: 'ready', seed: 8 });
    p.run('host', { kind: 'ready', seed: 9 });
    expect(p.phones.guest).toMatchObject({ stage: 'playing', seed: 9 });
    expect(p.phones.host.seed).toBe(9);
  });

  it('passes pebbles as running totals, so repeats and gaps still add up', () => {
    const p = pair();
    startRound(p);
    p.run('host', { kind: 'send', pebbles: 3 });
    expect(p.arrived.guest).toBe(3);
    p.cut(true);
    p.run('host', { kind: 'send', pebbles: 2 });
    p.cut(false);
    p.run('host', { kind: 'send', pebbles: 1 });
    expect(p.arrived.guest).toBe(6);
    // Heard twice: nothing more
    const again = step(p.phones.guest, { kind: 'msg', msg: { t: 'pebbles', round: 1, total: 6 }, seed: 0 });
    expect(again.arrived).toBe(0);
    // From an old round: ignored
    expect(step(p.phones.guest, { kind: 'msg', msg: { t: 'pebbles', round: 0, total: 99 }, seed: 0 }).arrived).toBe(0);
  });

  it('the host decides who filled up first, and both phones agree', () => {
    const p = pair();
    startRound(p);
    p.run('guest', { kind: 'filled' });
    expect(p.phones.guest).toMatchObject({ loser: 'me', stage: 'over', tally: [0, 1] });
    expect(p.phones.host).toMatchObject({ loser: 'them', stage: 'over', tally: [1, 0] });
  });

  it('when both fill up at nearly the same moment, whichever the host heard first lost', () => {
    const p = pair();
    startRound(p);
    p.cut(true);
    p.run('guest', { kind: 'filled' });
    expect(p.phones.guest.waiting).toBe('filled');
    expect(racing(p.phones.guest)).toBe(false);
    p.run('host', { kind: 'filled' });
    p.cut(false);
    // The guest's "lost" arrives after the host already lost: the host stays the loser
    p.run('host', { kind: 'msg', msg: { t: 'lost', round: 1 }, seed: 0 });
    p.run('guest', { kind: 'msg', msg: { t: 'result', round: 1, loser: 'host', how: 'filled' }, seed: 0 });
    expect(p.phones.host.loser).toBe('me');
    expect(p.phones.guest.loser).toBe('them');
  });

  it('plays again once both tap Play again, with a fresh seed and the tally kept', () => {
    const p = pair();
    startRound(p);
    p.run('host', { kind: 'filled' });
    p.run('guest', { kind: 'ready', seed: 1 });
    expect(p.phones.host.ready).toEqual([false, true]);
    p.run('host', { kind: 'ready', seed: 42 });
    expect(p.phones.guest).toMatchObject({ round: 2, seed: 42, stage: 'playing', tally: [1, 0], sent: 0, got: 0 });
  });

  it('a pause stops both phones until whoever paused resumes, then counts down again', () => {
    const p = pair();
    startRound(p);
    p.run('guest', { kind: 'pause', away: true });
    expect(p.phones.host.paused).toEqual({ by: 'them', away: true });
    expect(racing(p.phones.host)).toBe(false);
    p.run('host', { kind: 'resume' });
    expect(p.phones.host.paused).not.toBeNull();
    p.run('guest', { kind: 'resume' });
    for (const s of [p.phones.host, p.phones.guest]) expect(s).toMatchObject({ paused: null, counting: true });
  });

  it('a lost link stops both; after scanning again either phone resumes and missed messages are sent again', () => {
    const p = pair();
    startRound(p);
    p.cut(true);
    p.run('host', { kind: 'send', pebbles: 4 });
    p.both({ kind: 'linkLost' });
    expect(racing(p.phones.host) || racing(p.phones.guest)).toBe(false);
    p.cut(false);
    p.run('host', { kind: 'relinked' });
    expect(p.arrived.guest).toBe(4);
    p.run('guest', { kind: 'relinked' });
    expect(p.phones.guest.round).toBe(1);
    p.run('guest', { kind: 'resume' });
    expect(p.phones.host).toMatchObject({ paused: null, counting: true });
  });

  it('a result lost with the link is sent again after scanning', () => {
    const p = pair();
    startRound(p);
    p.cut(true);
    p.run('guest', { kind: 'filled' });
    p.run('host', { kind: 'filled' });
    p.both({ kind: 'linkLost' });
    p.cut(false);
    p.run('host', { kind: 'relinked' });
    expect(p.phones.guest).toMatchObject({ loser: 'them', stage: 'over' });
  });

  it('clearing your columns first wins the round, whichever phone does it', () => {
    const p = pair();
    startRound(p);
    p.run('guest', { kind: 'cleared' });
    expect(p.phones.host).toMatchObject({ loser: 'me', how: 'cleared', stage: 'over', tally: [0, 1] });
    expect(p.phones.guest).toMatchObject({ loser: 'them', how: 'cleared', stage: 'over', tally: [1, 0] });
    p.both({ kind: 'ready', seed: 3 });
    p.both({ kind: 'counted' });
    p.run('host', { kind: 'cleared' });
    expect(p.phones.guest).toMatchObject({ loser: 'me', how: 'cleared', tally: [1, 1] });
  });

  it('a clear the host hears after the round was decided changes nothing', () => {
    const p = pair();
    startRound(p);
    p.cut(true);
    p.run('guest', { kind: 'cleared' });
    expect(p.phones.guest.waiting).toBe('cleared');
    expect(racing(p.phones.guest)).toBe(false);
    p.run('host', { kind: 'cleared' });
    p.cut(false);
    p.run('host', { kind: 'msg', msg: { t: 'won', round: 1 }, seed: 0 });
    p.run('guest', { kind: 'msg', msg: { t: 'result', round: 1, loser: 'guest', how: 'cleared' }, seed: 0 });
    expect(p.phones.host).toMatchObject({ loser: 'them', tally: [1, 0] });
    expect(p.phones.guest).toMatchObject({ loser: 'me', tally: [0, 1] });
  });

  it('best of three: the first to two rounds wins the match, then the next round starts a new one', () => {
    const p = pair(3);
    const round = (e: 'filled' | 'cleared', who: 'host' | 'guest') => {
      p.both({ kind: 'ready', seed: 9 });
      p.both({ kind: 'counted' });
      p.run(who, { kind: e });
    };
    round('cleared', 'host');
    expect(p.phones.host).toMatchObject({ wins: [1, 0], tally: [0, 0] });
    expect(matchOver(p.phones.host)).toBe(false);
    expect(roundOfMatch(p.phones.host)).toBe(1);
    round('filled', 'host');
    expect(p.phones.guest).toMatchObject({ wins: [1, 1], tally: [0, 0] });
    p.both({ kind: 'ready', seed: 9 });
    expect(roundOfMatch(p.phones.guest)).toBe(3);
    p.both({ kind: 'counted' });
    p.run('guest', { kind: 'cleared' });
    expect(p.phones.guest).toMatchObject({ wins: [2, 1], tally: [1, 0] });
    expect(p.phones.host).toMatchObject({ wins: [1, 2], tally: [0, 1] });
    expect(matchOver(p.phones.host) && matchOver(p.phones.guest)).toBe(true);
    p.both({ kind: 'ready', seed: 9 });
    expect(p.phones.host).toMatchObject({ wins: [0, 0], tally: [0, 1], stage: 'playing' });
    expect(roundOfMatch(p.phones.host)).toBe(1);
  });

  it('Stop playing tells the friend', () => {
    const p = pair();
    p.run('guest', { kind: 'leave' });
    expect(p.phones.host).toMatchObject({ left: true, linked: false });
  });

  it('only accepts well-formed messages', () => {
    const good: RaceMessage[] = [
      { t: 'pace', pace: 'quick' }, { t: 'ready', round: 0 }, { t: 'go', round: 1, seed: 5, pace: 'gentle' },
      { t: 'pause', away: false }, { t: 'resume' }, { t: 'lost', round: 1 }, { t: 'result', round: 1, loser: 'guest', how: 'cleared' }, { t: 'won', round: 2 },
      { t: 'pebbles', round: 1, total: 3 }, { t: 'bye' },
    ];
    for (const m of good) expect(isRaceMessage(JSON.parse(JSON.stringify(m)))).toBe(true);
    for (const m of [null, 3, {}, { t: 'pace', pace: 'zoom' }, { t: 'go', round: 1 }, { t: 'pebbles', round: 'x', total: 1 }, { t: 'result', round: 1, loser: 'guest' }]) {
      expect(isRaceMessage(m)).toBe(false);
    }
  });

  it('keeps the state unchanged for events that don’t apply', () => {
    const s: RaceState = newRace('guest', 'steady');
    expect(step(s, { kind: 'counted' }).state).toBe(s);
    expect(step(s, { kind: 'pace', pace: 'quick' }).state).toBe(s);
    expect(step(s, { kind: 'filled' }).state).toBe(s);
  });
});
