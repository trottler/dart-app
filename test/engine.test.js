import test from 'node:test';
import assert from 'node:assert/strict';
import { replay, parseDart, careerStats, average, marksPerRound, checkoutRate, finishes, first9, headToHead, matchesFor, withoutPlayer, goals, GAMES } from '../web/engine.js';

const m = (game, n, darts, o = {}) => ({
  id: 'test', game: String(game), players: 'abcdefgh'.slice(0, n).split(''), legs: 1, doubleOut: true,
  darts: darts.split(' ').filter(Boolean), ...o,
});
const x3 = (d) => `${d} ${d} ${d} `;
const MISS = x3('M');

test('rejects darts that do not exist', () => {
  for (const c of ['T25', 'S21', 'S0', 'X5', '']) assert.throws(() => parseDart(c));
  assert.equal(parseDart('D25').value, 50);
});

test('501: nine-dart leg', () => {
  const r = replay(m(501, 2, x3('T20') + MISS + x3('T20') + MISS + 'T20 T19 D12'));
  assert.equal(r.winner, 0);
  assert.equal(r.stats[0].bestLeg, 9);
  assert.equal(r.stats[0].bestCheckout, 141);
  assert.equal(r.stats[0].t180, 2);
  assert.equal(r.stats[0].t140, 1);
  assert.equal(average(r.stats[0]), 167);
  assert.deepEqual([r.stats[0].attempts, r.stats[0].doubleOuts], [1, 1]);
});

test('301: busts restore the score and end the turn', () => {
  const to41 = x3('T20') + MISS + 'T20 S20 M ' + MISS; // 301-180-80 = 41
  for (const [dart, why] of [['T20', 'below zero'], ['D20', 'leaves 1']]) {
    const r = replay(m(301, 2, to41 + dart));
    assert.equal(r.leg.score[0], 41, why);
    assert.equal(r.leg.cur, 1, why);
    assert.equal(r.lastTurn.bust, true, why);
  }
  // Zero without a double: 41 -> S1 -> 40 -> S20 S20
  const r = replay(m(301, 2, to41 + 'S1 S20 S20'));
  assert.equal(r.leg.score[0], 41);
  assert.equal(r.lastTurn.bust, true);
  assert.equal(r.stats[0].points, 260);
  assert.equal(replay(m(301, 2, to41 + 'S1 D20')).winner, 0);
});

test('straight out allows a single finish and leaving 1', () => {
  const o = { doubleOut: false };
  const to41 = x3('T20') + 'T20 S20 M ';
  assert.equal(replay(m(301, 1, to41 + 'S1 S20 S20', o)).winner, 0);
  assert.equal(replay(m(301, 1, to41 + 'D20', o)).leg.score[0], 1);
  assert.equal(replay(m(301, 1, to41 + 'S1 S20 S20', o)).stats[0].attempts, 0);
});

test('inner bull finishes, outer bull does not', () => {
  const to50 = x3('T20') + 'T20 S11 M '; // 301-180-71 = 50
  assert.equal(replay(m(301, 1, to50 + 'D25')).winner, 0);
  assert.equal(replay(m(301, 1, to50 + 'S25 S25')).lastTurn.bust, true);
});

test('checkout rate counts darts at a one-dart finish', () => {
  const r = replay(m(301, 1, x3('T20') + 'T20 S20 S1 ' + 'M M D20')); // leaves 40
  assert.equal(checkoutRate(r.stats[0]), 1 / 3);
  // On 50, a first-dart S10 is a set-up shot, not an attempt.
  const r2 = replay(m(301, 1, x3('T20') + 'M T20 S11 ' + 'S10 D20'));
  assert.equal(checkoutRate(r2.stats[0]), 1);
});

test('starting player rotates each leg, match ends at the leg target', () => {
  const win = x3('T20') + 'T20 T7 D20 '; // 301 in six darts
  // Leg 1: a starts and wins. Leg 2: b starts.
  let r = replay(m(301, 2, x3('T20') + MISS + 'T20 T7 D20 ', { legs: 2 }));
  assert.deepEqual(r.legsWon, [1, 0]);
  assert.equal(r.leg.cur, 1);
  assert.equal(r.winner, null);
  r = replay(m(301, 2, x3('T20') + MISS + 'T20 T7 D20 ' + MISS + x3('T20') + MISS + 'T20 T7 D20', { legs: 2 }));
  assert.equal(r.winner, 0);
  assert.equal(r.stats[1].legsPlayed, 2);
  assert.equal(replay(m(301, 1, win + 'S1')).used, 6);
});

test('undo is dropping the last dart, back into the previous turn', () => {
  const full = m(501, 2, 'S20 S20 S20');
  assert.equal(replay(full).leg.cur, 1);
  const r = replay({ ...full, darts: full.darts.slice(0, -1) });
  assert.equal(r.leg.cur, 0);
  assert.deepEqual([r.leg.turn.length, r.leg.score[0]], [2, 461]);
});

test('cricket: closing, scoring and dead numbers', () => {
  let r = replay(m('cricket', 2, 'S20 T20 S5'));
  assert.equal(r.leg.marks[0][20], 3);
  assert.equal(r.leg.score[0], 20);
  assert.equal(r.stats[0].marks, 4);
  r = replay(m('cricket', 2, 'T20 M M T20 M M T20 S20'));
  assert.equal(r.leg.score[0], 0, 'no points once everyone closed');
  assert.equal(r.stats[0].marks, 3);
  r = replay(m('cricket', 3, 'T20 M M T20 M M M M M S20'));
  assert.equal(r.leg.score[0], 20, 'third player still open');
  r = replay(m('cricket', 2, 'D25 D25'));
  assert.deepEqual([r.leg.marks[0][25], r.leg.score[0]], [3, 25]);
});

test('cricket: must close everything and not be behind', () => {
  const closeAll = 'T20 T19 T18 ' + MISS + 'T17 T16 T15 ' + MISS + 'D25 S25';
  assert.equal(replay(m('cricket', 2, closeAll)).winner, 0);
  // b scores 57 on 19 first, so a closing everything is not enough
  const behind = 'T20 T18 T17 ' + 'T19 T19 M ' + 'T16 T15 T19 ' + MISS + 'D25 S25 M ';
  let r = replay(m('cricket', 2, behind));
  assert.equal(r.winner, null);
  r = replay(m('cricket', 2, behind + MISS + 'T20'));
  assert.equal(r.winner, 0, 'three more 20s make 60 against 57');
  assert.equal(marksPerRound(replay(m('cricket', 1, 'T20 T19 T18')).stats[0]), 9);
});

test('career: finished matches only, solo is practice', () => {
  const done = m(301, 2, x3('T20') + MISS + 'T20 T7 D20');
  const solo = m(301, 1, x3('T20') + 'T20 T7 D20');
  const open = m(301, 2, x3('T20'));
  const a = careerStats([done, solo, open], 'a', '301');
  assert.deepEqual([a.matches, a.matchesWon, a.legsPlayed, a.compLegs, a.darts], [1, 1, 2, 1, 12]);
  assert.equal(careerStats([done], 'b', '301').matchesWon, 0);
  assert.equal(careerStats([done], 'a', '501').darts, 0);
});

test('finishes: every score that can be finished, and only those', () => {
  const none = (darts) => Array.from({ length: 180 }, (_, i) => i + 1).filter((x) => !finishes(x, darts, true).length);
  assert.deepEqual(none(3), [1, 159, 162, 163, 165, 166, 168, 169, ...Array.from({ length: 10 }, (_, i) => i + 171)]);
  assert.deepEqual(none(2).filter((x) => x <= 110), [1, 99, 102, 103, 105, 106, 108, 109]);
  assert.ok(finishes(180, 3, false).length && !finishes(179, 3, false).length);
});

test('finishes: every option really wins the leg', () => {
  for (const dout of [true, false]) for (let left = 1; left <= 180; left++) for (const n of [1, 2, 3]) {
    const all = finishes(left, n, dout);
    assert.ok(all.length <= 3 && new Set(all.map((o) => o.join())).size === all.length);
    for (const o of all) {
      assert.ok(o.length <= n);
      assert.equal(o.reduce((s, c) => s + parseDart(c).value, 0), left);
      if (dout) assert.equal(o.at(-1)[0], 'D');
    }
  }
});

test('finishes: sensible first choices', () => {
  const best = (x, n = 3) => finishes(x, n, true)[0].join(' ');
  assert.equal(best(170), 'T20 T20 D25');
  assert.equal(best(100), 'T20 D20');
  assert.equal(best(40), 'D20');
  assert.equal(best(32), 'D16');
  assert.equal(best(50), 'S10 D20');
  assert.equal(best(50, 1), 'D25');
});

test('extended turn figures', () => {
  const r = replay(m(501, 1, x3('T20') + x3('S20') + 'T20 S20 M ' + x3('T19') + 'M S10 D10')).stats[0]; // 180, 60, 80, bust?, ...
  assert.equal(first9(r), (180 + 60 + 80) / 3);
  assert.deepEqual([r.t180, r.t60, r.bestTurn], [1, 2, 180]);
  const b = replay(m(301, 2, x3('T20') + MISS + 'T20 T20 S5')).stats[0];
  assert.deepEqual([b.busts, b.points, b.bestTurn], [1, 180, 180]);
  assert.deepEqual(b.hits, { T20: 5 });
  const c = replay(m('cricket', 2, 'T20 T20 S19 ' + MISS + 'T5 S15 M')).stats[0];
  assert.deepEqual([c.bestRound, c.goodRounds, c.marks], [7, 1, 8]);
});

test('favourite doubles count darts at the double left', () => {
  const r = replay(m(301, 1, x3('T20') + 'T20 S20 S1 ' + 'M S20 D10')).stats[0]; // 40, miss, S20 leaves 20, D10
  assert.deepEqual(r.doubles, { 10: [1, 1], 20: [2, 0] });
  assert.equal(r.attempts, 3);
  const bull = replay(m(301, 1, x3('T20') + 'M T20 S11 ' + 'D25')).stats[0];
  assert.deepEqual(bull.doubles, { 25: [1, 1] });
});

test('periods, streaks, form and head to head', () => {
  const day = 864e5, now = 100 * day;
  const aWins = x3('T20') + MISS + 'T20 T7 D20', bWins = MISS + x3('T20') + MISS + 'T20 T7 D20';
  const game = (d, darts, n = 2) => m(301, n, darts, { startedAt: d * day, finishedAt: d * day + 1 });
  const all = [game(95, aWins), game(10, bWins), game(90, aWins), game(80, bWins), game(20, aWins)];
  assert.deepEqual(matchesFor(all, 'a', '301', 'all', now).map((x) => x.startedAt / day), [10, 20, 80, 90, 95]);
  assert.equal(matchesFor(all, 'a', '301', '30', now).length, 3);
  const s = careerStats(all, 'a', '301', 'all', now);
  assert.deepEqual([s.streak, s.bestStreak, s.form], [2, 2, [false, true, false, true, true]]);
  assert.equal(s.trend.length, 5);
  assert.deepEqual(headToHead(all, 'a', '301', 'all', now), [{ id: 'b', matches: 5, won: 3, lost: 2 }]);
  const many = Array.from({ length: 14 }, (_, i) => game(i, aWins));
  assert.equal(matchesFor(many, 'a', '301', 'last10', now)[0].startedAt, 4 * day);
});

const drop = (match, i) => { const x = { ...match, ...withoutPlayer(match, i) }; return [x, replay(x)]; };

test('taking out a player keeps everyone else as they were', () => {
  // a, b, c in 501; c has thrown twice; b is one dart into a turn
  const g = m(501, 3, 'T20 S20 S20 ' + 'S5 S5 S5 ' + 'S1 S1 S1 ' + 'S20 S20 S20 ' + 'S7');
  let [x, r] = drop(g, 2);
  assert.deepEqual([x.players, r.leg.score, r.leg.cur, r.leg.turn], [['a', 'b'], [341, 479], 1, ['S7']]);
  [x, r] = drop(g, 0); // the one who began the leg
  assert.deepEqual([x.players, r.leg.score, r.leg.cur, r.leg.turn], [['b', 'c'], [479, 498], 0, ['S7']]);
  [x, r] = drop(g, 1); // the one throwing now: their dart goes, c is next
  assert.deepEqual([x.players, r.leg.score, r.leg.cur, r.leg.turn], [['a', 'c'], [341, 498], 1, []]);
  [x, r] = drop({ ...g, darts: [] }, 1);
  assert.deepEqual([x.players, r.leg.cur], [['a', 'c'], 0]);
});

test('taking out a player: legs, starters and later legs', () => {
  const win = 'T20 T7 D20 ';
  // leg 1: a wins. leg 2: b begins; b, c, a, then b wins. leg 3: c begins.
  const g = m(301, 3, x3('T20') + MISS + MISS + win + x3('T20') + 'S1 S1 S1 ' + x3('S2') + win + 'S9', { legs: 3 });
  assert.deepEqual([replay(g).legsWon, replay(g).leg.cur], [[1, 1, 0], 2]);
  let [x, r] = drop(g, 2);
  assert.deepEqual([r.legsWon, r.leg.cur, r.leg.turn], [[1, 1], 0, []]);
  [x, r] = drop(g, 0); // a's leg goes; b's leg and c's dart stay
  assert.deepEqual([x.players, r.legsWon, r.leg.cur, r.leg.turn], [['b', 'c'], [1, 0], 1, ['S9']]);
  const more = replay({ ...x, darts: [...x.darts, 'M', 'M', ...(x3('T20') + MISS + win).trim().split(' ')] });
  assert.deepEqual([more.legsWon, more.leg.cur], [[2, 0], 0], 'the start keeps moving on');
});

test('taking out a player from Cricket recounts the points', () => {
  const g = m('cricket', 3, 'T20 M M ' + 'T20 M M ' + MISS + 'S20 T19 M'); // a scores 20 only because c is open
  assert.equal(replay(g).leg.score[0], 20);
  assert.equal(drop(g, 2)[1].leg.score[0], 0);
  // c is ahead on points, so a has closed everything but not won. Without c, a has won.
  const h = m('cricket', 3, 'T20 T18 T17 ' + MISS + 'T19 T19 M ' + 'T16 T15 T19 ' + MISS + MISS + 'D25 S25 M');
  assert.equal(replay(h).winner, null);
  assert.equal(drop(h, 2)[1].winner, 0);
});

test('taking out any player never misreads a random match', () => {
  let seed = 7; const rnd = (k) => (seed = (seed * 48271) % 2147483647) % k;
  for (let i = 0; i < 300; i++) {
    const n = 2 + rnd(4), g = m(i % 2 ? 301 : 'cricket', n, '', { legs: 3 });
    for (let d = 0; d < 40 + rnd(260); d++) g.darts.push(['T20', 'T19', 'T18', 'T17', 'S16', 'D16', 'T15', 'D25', 'S1', 'D20', 'D10', 'M'][rnd(12)]);
    const full = replay(g); g.darts.length = full.used;
    if (full.winner !== null) continue;
    const out = rnd(n), [x, r] = drop(g, out);
    assert.equal(r.used, x.darts.length);
    const keep = (arr) => arr.filter((_, j) => j !== out);
    if (g.game !== 'cricket') {
      assert.deepEqual(r.legsWon, keep(full.legsWon));
      assert.deepEqual(r.leg.score, keep(full.leg.score));
      if (full.leg.cur !== out) assert.equal(x.players[r.leg.cur], g.players[full.leg.cur]);
    }
  }
});

test('elimination: exact 301, busts, and sending opponents back', () => {
  let r = replay(m('elimination', 3, 'S20 S20 S20 ' + 'T20 S5 M ' + 'D20 S20 S5')); // b lands on 60, c on 65
  assert.deepEqual(r.leg.score, [0, 0, 65]);
  assert.deepEqual([r.stats[1].knockouts, r.stats[2].knockouts, r.stats[0].knockedOut, r.stats[1].knockedOut], [1, 1, 1, 1]);
  r = replay(m('elimination', 2, MISS + MISS));
  assert.deepEqual([r.stats[0].knockouts, r.stats[1].knockouts], [0, 0], 'being level at 0 costs nothing');
  const to = x3('T20') + MISS + 'T20 S20 M ' + MISS; // a at 260
  r = replay(m('elimination', 2, to + 'S1 T20'));
  assert.deepEqual([r.leg.score[0], r.leg.cur, r.lastTurn.bust], [260, 1, true]);
  r = replay(m('elimination', 2, to + 'S1 D20'));
  assert.deepEqual([r.winner, r.stats[0].bestLeg, r.stats[0].points], [0, 8, 301]);
  assert.deepEqual(goals({ game: 'elimination' }, replay(m('elimination', 2, 'T20 T20 M S20 T20')).leg), ['D20']);
});

test('shanghai: only the round counts, instant win, and tie-break', () => {
  let r = replay(m('shanghai', 2, 'S1 D1 T20 ' + 'S1 S2 M ' + 'T2 M M'));
  assert.deepEqual([r.leg.score, r.leg.round], [[9, 1], 1]);
  r = replay(m('shanghai', 2, MISS + 'T1 S1 M ' + 'D2 T2 S2'));
  assert.deepEqual([r.winner, r.stats[0].shanghais, r.lastTurn.shanghai], [0, 1, true]);
  const zeros = MISS.repeat(2 * 6);
  assert.equal(replay(m('shanghai', 2, zeros + MISS + 'S7 M M')).winner, 1);
  // Three players: a and b level, c behind. Only a and b throw again, at the 7.
  const level = MISS.repeat(3 * 6) + 'S7 M M ' + 'S7 M M ' + MISS;
  r = replay(m('shanghai', 3, level));
  assert.deepEqual([r.winner, r.leg.cur, r.leg.in], [null, 0, [0, 1]]);
  r = replay(m('shanghai', 3, level + MISS + MISS + MISS + 'D7'));
  assert.deepEqual([r.winner, r.leg.cur, r.leg.score], [null, 1, [7, 21, 0]]);
  assert.equal(replay(m('shanghai', 3, level + MISS + MISS + MISS + 'D7 M M')).winner, 1);
  assert.equal(replay(m('shanghai', 1, MISS.repeat(7))).winner, 0, 'alone: over after the last round');
  assert.equal(replay(m('shanghai', 1, MISS.repeat(7), { rounds: 20 })).leg.round, 7);
});

test('around the clock: in order, then the bull', () => {
  const upTo20 = Array.from({ length: 20 }, (_, i) => `S${i + 1}`).join(' ');
  let r = replay(m('clock', 1, 'S2 T1 S1'));
  assert.deepEqual([r.leg.score[0], r.stats[0].marks], [1, 1]);
  assert.equal(replay(m('clock', 1, upTo20 + ' S20')).winner, null);
  r = replay(m('clock', 1, upTo20 + ' S25'));
  assert.deepEqual([r.winner, r.stats[0].bestLeg], [0, 21]);
});

test('halve-it: hits add up, a blank turn halves and rounds up', () => {
  let r = replay(m('halve', 1, 'S20 T20 S5 ' + 'S20 S1 M '));
  assert.deepEqual([r.leg.score[0], r.lastTurn.halved, r.leg.round], [40, true, 2]);
  r = replay(m('halve', 1, 'S20 M M ' + 'D25 D1 T1 ' + 'S19 M M ' + MISS));
  assert.equal(r.leg.score[0], Math.ceil((20 + 52 + 19) / 2));
  r = replay(m('halve', 1, 'S20 M M ' + MISS.repeat(8)));
  assert.deepEqual([r.winner, r.stats[0].bestScore, r.stats[0].halved], [0, 1, 8]);
});

test('killer: numbers, becoming a killer, lives and the last one standing', () => {
  const numbers = 'S5 M D5 S25 S9 T14 '; // a: 5; b misses, 5 is taken, no bull, then 9; c: 14
  let r = replay(m('killer', 3, numbers));
  assert.deepEqual([r.leg.number, r.leg.cur, r.stats[1].darts], [[5, 9, 14], 0, 0]);
  r = replay(m('killer', 3, numbers + 'D9 D5 D9'));
  assert.deepEqual([r.leg.lives, r.leg.killer], [[3, 2, 3], [true, false, false]]);
  r = replay(m('killer', 3, numbers + 'D5 D5 S9'));
  assert.deepEqual(r.leg.lives, [2, 3, 3], 'a killer pays for their own double');
  r = replay(m('killer', 3, numbers + 'D5 D9 D9 ' + MISS + MISS + 'D9'));
  assert.deepEqual(r.leg.in, [0, 2]);
  r = replay(m('killer', 3, numbers + 'D5 D9 D9 ' + MISS + MISS + 'D9 D14 D14 ' + MISS));
  assert.equal(r.leg.cur, 0, 'c throws straight after a, then a again');
});

test('killer: whoever is left wins, even on a killer\u2019s own mistake', () => {
  const g = m('killer', 2, 'S5 S9 ' + 'D5 D9 D9 ' + MISS + 'D9', { legs: 2 });
  assert.deepEqual([replay(g).legsWon, replay(g).leg.cur], [[1, 0], 1]);
  assert.deepEqual(replay(m('killer', 2, 'S5 S9 ' + 'D5 D5 D5 ' + MISS + 'D5')).winner, 1);
});

test('taking out a player works at any point in every game', () => {
  let seed = 11; const rnd = (k) => (seed = (seed * 48271) % 2147483647) % k;
  for (const game of Object.keys(GAMES)) for (let i = 0; i < 60; i++) {
    const n = 3 + rnd(3), g = m(game, n, '', { legs: 3 });
    for (let d = rnd(150); d > 0; d--) {
      const r = replay(g);
      if (r.winner !== null) break;
      const aims = goals(g, r.leg);
      g.darts.push(aims.length && rnd(2) ? aims[rnd(aims.length)] : 'SDT'[rnd(3)] + (1 + rnd(20)));
    }
    const full = replay(g);
    if (full.winner !== null) continue;
    const out = rnd(n), [x, r] = drop(g, out);
    assert.equal(r.used, x.darts.length, game);
    assert.equal(x.players.length, n - 1);
    r.legsWon.forEach((w, j) => assert.ok(w <= full.legsWon[j >= out ? j + 1 : j] + 1, `${game}: legs`));
    if (game === 'killer' && r.legNumber === full.legNumber && full.leg.number.every((v) => v !== null)) {
      assert.deepEqual(r.leg.number, full.leg.number.filter((_, j) => j !== out), 'everyone keeps their number');
    }
  }
});

test('career figures of the new games', () => {
  const s = careerStats([m('halve', 2, 'S20 M M ' + MISS.repeat(17))], 'a', 'halve');
  assert.deepEqual([s.matches, s.matchesWon, s.trend[0].value], [1, 1, 1]);
});
