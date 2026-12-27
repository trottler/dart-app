// Scoring rules. A match is a list of darts; everything else is worked out by
// replaying them, so undo, resume and statistics can never disagree.
//
// Dart notation: "S20" single, "D20" double, "T20" treble,
// "S25" outer bull, "D25" inner bull, "M" miss.

export const TARGETS = [20, 19, 18, 17, 16, 15, 25];
export const GAMES = { 501: '501', 301: '301', cricket: 'Cricket', elimination: 'Elimination', shanghai: 'Shanghai', clock: 'Around the Clock', killer: 'Killer', halve: 'Halve-It' };
export const isX01 = (game) => game === '501' || game === '301';
export const minPlayers = (game) => (game === 'killer' ? 2 : 1);
export const ELIMINATION_GOAL = 301;
export const LIVES = 3; // Killer
export const HALVE_TARGETS = [20, 'D', 19, 'T', 18, 17, 16, 15, 25]; // 'D' any double, 'T' any treble
export const roundsOf = (match) => (match.game === 'halve' ? HALVE_TARGETS.length : match.game === 'shanghai' ? match.rounds ?? 7 : 0);

export function parseDart(code) {
  if (code === 'M') return { code, mult: 0, num: 0, value: 0 };
  const hit = /^([SDT])(\d{1,2})$/.exec(code);
  if (!hit) throw new Error(`Unknown dart: ${code}`);
  const mult = 'SDT'.indexOf(hit[1]) + 1;
  const num = Number(hit[2]);
  if (!((num >= 1 && num <= 20) || (num === 25 && mult < 3))) throw new Error(`Unknown dart: ${code}`);
  return { code, mult, num, value: mult * num };
}

export function dartName(code) {
  const d = parseDart(code);
  if (!d.mult) return 'Miss';
  if (d.num === 25) return d.mult === 2 ? 'Bull 50' : 'Bull 25';
  return ['', '', 'D', 'T'][d.mult] + d.num;
}

const emptyStats = () => ({
  darts: 0, points: 0, marks: 0, legsPlayed: 0, legsWon: 0,
  attempts: 0, doubleOuts: 0, bestCheckout: 0, bestLeg: 0,
  t60: 0, t100: 0, t140: 0, t180: 0,
  first9Points: 0, first9Darts: 0, bestTurn: 0, busts: 0,
  bestRound: 0, goodRounds: 0, // Cricket: most marks in a turn, and turns with five or more
  knockouts: 0, knockedOut: 0, // Elimination: opponents sent back to 0, and times sent back
  shanghais: 0, halved: 0, livesTaken: 0, bestScore: 0,
  hits: {}, // darts by segment, such as { T20: 12, M: 3 }
  doubles: {}, // darts at a finishing double and how many won the leg, such as { 20: [8, 3] }
});

/**
 * match: { game, players: [id], legs, doubleOut, darts: [code], rounds?, starts? }
 * rounds: Shanghai only, 7 unless given.
 * starts: who began each leg so far, only needed after a player was taken out.
 * Without it the start moves on by one player each leg.
 */
export function replay(match) {
  const n = match.players.length;
  const cricket = match.game === 'cricket';
  const x01 = isX01(match.game);
  const rounds = roundsOf(match); // games in which everyone throws the same number of turns
  const start = x01 ? Number(match.game) : 0;
  const stats = match.players.map(emptyStats);
  const legsWon = Array(n).fill(0);
  const legWinners = [];
  const starts = [], throwers = []; // who began each leg; for each dart: who threw it, in which leg, in which turn, and whether it was for a Killer number
  let turnNo = 0;
  let leg, winner = null, lastTurn = null, used = 0;

  const newLeg = () => {
    const l = legWinners.length;
    const first = match.starts?.[l] ?? (l ? (starts[l - 1] + 1) % n : 0);
    starts.push(first);
    leg = {
      cur: first, first, turn: [], turnStart: start, turnMarks: 0,
      score: Array(n).fill(start), darts: Array(n).fill(0),
      marks: match.players.map(() => Object.fromEntries(TARGETS.map((t) => [t, 0]))),
      in: match.players.map((_, i) => i), // who still throws: not those out in Killer, or beaten before a tie-break
      round: 0, turns: Array(n).fill(0), hurt: [],
      number: Array(n).fill(null), killer: Array(n).fill(false), lives: Array(n).fill(LIVES),
    };
  };
  const after = (p) => { for (let k = 1; k <= n; k++) if (leg.in.includes((p + k) % n)) return (p + k) % n; return p; };
  const pass = () => { leg.cur = after(leg.cur); leg.turnStart = leg.score[leg.cur]; };
  const endTurn = (bust, extra = {}) => {
    const p = leg.cur;
    const total = bust ? 0 : x01 ? leg.turnStart - leg.score[p] : leg.score[p] - leg.turnStart;
    if (match.game === 'elimination') {
      stats[p].points += total;
      stats[p].bestTurn = Math.max(stats[p].bestTurn, total);
      if (bust) stats[p].busts++;
    } else if (x01) {
      stats[p].points += total;
      stats[p].bestTurn = Math.max(stats[p].bestTurn, total);
      if (bust) stats[p].busts++;
      if (leg.darts[p] <= 9) { stats[p].first9Points += total; stats[p].first9Darts += leg.turn.length; }
      if (total === 180) stats[p].t180++;
      else if (total >= 140) stats[p].t140++;
      else if (total >= 100) stats[p].t100++;
      else if (total >= 60) stats[p].t60++;
    } else if (cricket) {
      stats[p].bestRound = Math.max(stats[p].bestRound, leg.turnMarks);
      if (leg.turnMarks >= 5) stats[p].goodRounds++;
    }
    lastTurn = { player: p, darts: leg.turn, total, bust, hurt: leg.hurt, ...extra };
    leg.turn = [];
    leg.hurt = [];
    leg.turnMarks = 0;
    turnNo++;
    pass();
  };
  const endLeg = (p = leg.cur, open = true) => { // open: the last turn has not been closed yet
    const s = stats[p];
    if (x01) {
      s.bestCheckout = Math.max(s.bestCheckout, leg.turnStart);
      if (match.doubleOut) s.doubleOuts++;
    }
    s.legsWon++;
    if (!s.bestLeg || leg.darts[p] < s.bestLeg) s.bestLeg = leg.darts[p];
    stats.forEach((x) => x.legsPlayed++);
    if (rounds) stats.forEach((x, i) => { x.points += leg.score[i]; x.bestScore = Math.max(x.bestScore, leg.score[i]); });
    legsWon[p]++;
    if (open) endTurn(false);
    legWinners.push(p);
    lastTurn.wonLeg = true;
    lastTurn.winner = p;
    if (legsWon[p] >= match.legs) winner = p;
    else newLeg();
  };

  // Shanghai and Halve-It: the leg is decided once everyone has thrown the last round.
  // Those level at the top then throw at the last target again until one is ahead.
  const endRoundTurn = () => {
    const p = leg.cur, extra = {};
    if (match.game === 'halve' && !leg.turnMarks && leg.round < rounds) {
      extra.halved = leg.score[p] > 0;
      if (extra.halved) stats[p].halved++;
      leg.score[p] = Math.ceil(leg.score[p] / 2);
      extra.left = leg.score[p];
      leg.turnStart = leg.score[p];
    }
    endTurn(false, extra);
    leg.turns[p]++;
    if (!leg.in.every((i) => leg.turns[i] > leg.round)) return;
    leg.round++;
    if (leg.round < rounds) return;
    const best = Math.max(...leg.in.map((i) => leg.score[i]));
    leg.in = leg.in.filter((i) => leg.score[i] === best);
    if (leg.in.length === 1) endLeg(leg.in[0], false);
    else { leg.cur = p; pass(); }
  };

  const extraGames = {
    elimination(d, p) {
      const now = leg.score[p] + d.value;
      if (now > ELIMINATION_GOAL) { leg.score[p] = leg.turnStart; return endTurn(true); }
      leg.score[p] = now;
      if (d.value) leg.score.forEach((x, i) => {
        if (i === p || x !== now) return;
        leg.score[i] = 0;
        leg.hurt.push(i);
        stats[p].knockouts++;
        stats[i].knockedOut++;
      });
      if (now === ELIMINATION_GOAL) endLeg();
      else if (leg.turn.length === 3) endTurn(false);
    },
    clock(d, p) {
      if (d.num === clockTarget(leg.score[p])) { leg.score[p]++; stats[p].marks++; }
      if (leg.score[p] === 21) endLeg();
      else if (leg.turn.length === 3) endTurn(false);
    },
    shanghai(d, p) {
      const target = roundTarget(match, leg.round);
      if (d.num === target) leg.score[p] += d.value;
      const all = ['S', 'D', 'T'].every((m) => leg.turn.includes(m + target));
      if (all) { stats[p].shanghais++; endLeg(); lastTurn.shanghai = true; } else if (leg.turn.length === 3) endRoundTurn();
    },
    halve(d, p) {
      const target = roundTarget(match, leg.round);
      if (target === 'D' ? d.mult === 2 : target === 'T' ? d.mult === 3 : d.num === target) { leg.score[p] += d.value; leg.turnMarks++; }
      if (leg.turn.length === 3) endRoundTurn();
    },
    killer(d, p) {
      const hit = d.mult === 2 ? leg.number.indexOf(d.num) : -1;
      if (hit === p && !leg.killer[p]) leg.killer[p] = true;
      else if (hit >= 0 && leg.killer[p] && leg.lives[hit]) { // a killer who hits their own double pays for it
        leg.lives[hit]--;
        leg.hurt.push(hit);
        if (hit !== p) stats[p].livesTaken++;
        if (!leg.lives[hit]) leg.in = leg.in.filter((i) => i !== hit);
      }
      if (leg.in.length === 1) endLeg(leg.in[0]);
      else if (leg.turn.length === 3 || !leg.lives[p]) endTurn(false);
    },
  };

  newLeg();
  for (const code of match.darts) {
    if (winner !== null) break;
    const d = parseDart(code);
    const p = leg.cur;
    used++;
    const forNumber = match.game === 'killer' && leg.number[p] === null;
    throwers.push([p, legWinners.length, turnNo, forNumber]);
    if (forNumber) { // not a scoring dart, so it stays out of the statistics
      const free = d.num >= 1 && d.num <= 20 && !leg.number.includes(d.num);
      lastTurn = { player: p, darts: [code], total: 0, bust: false, hurt: [], ...(free ? { number: d.num } : { again: true }) };
      if (free) { leg.number[p] = d.num; turnNo++; pass(); }
      continue;
    }
    stats[p].darts++;
    leg.darts[p]++;
    leg.turn.push(code);
    stats[p].hits[code] = (stats[p].hits[code] || 0) + 1;

    if (extraGames[match.game]) extraGames[match.game](d, p);
    else if (cricket) {
      const mine = leg.marks[p];
      if (d.num in mine) {
        const closing = Math.min(3 - mine[d.num], d.mult);
        const extra = d.mult - closing;
        mine[d.num] += closing;
        stats[p].marks += closing;
        leg.turnMarks += closing;
        if (extra && leg.marks.some((m, i) => i !== p && m[d.num] < 3)) {
          leg.score[p] += extra * d.num;
          stats[p].marks += extra;
          leg.turnMarks += extra;
        }
      }
      const closedAll = TARGETS.every((t) => mine[t] === 3);
      if (closedAll && leg.score.every((x) => x <= leg.score[p])) endLeg();
      else if (leg.turn.length === 3) endTurn(false);
    } else {
      const before = leg.score[p];
      // On 50 many players set up a double first, so it only counts as an
      // attempt if the dart hit the bull or was the last of the turn.
      const atBull = before === 50 && (d.num === 25 || leg.turn.length === 3);
      const aimed = match.doubleOut && (atBull || (before <= 40 && before % 2 === 0));
      if (aimed) {
        const double = stats[p].doubles[before / 2] ??= [0, 0];
        stats[p].attempts++;
        double[0]++;
        if (d.mult === 2 && d.value === before) double[1]++;
      }
      const left = before - d.value;
      const out = left === 0 && (!match.doubleOut || d.mult === 2);
      const bust = !out && (left <= 0 || (match.doubleOut && left === 1));
      if (bust) {
        leg.score[p] = leg.turnStart;
        endTurn(true);
      } else {
        leg.score[p] = left;
        if (out) endLeg();
        else if (leg.turn.length === 3) endTurn(false);
      }
    }
  }
  return { leg, legsWon, legNumber: legWinners.length + (winner === null ? 1 : 0), legWinners, lastTurn, winner, stats, used, starts, throwers, turnNo };
}

/** Around the Clock: the number to hit after `done` hits, 1 to 20 and then the bull. */
export const clockTarget = (done) => (done >= 20 ? 25 : done + 1);
/** Shanghai and Halve-It: what counts in a round, counted from 0. A tie-break repeats the last target. */
export function roundTarget(match, round) {
  const at = Math.min(round, roundsOf(match) - 1);
  return match.game === 'halve' ? HALVE_TARGETS[at] : at + 1;
}

/** The segments the player should aim at now, for lighting them up on the board. */
export function goals(match, leg) {
  const p = leg.cur, all = (n) => (n === 25 ? ['S25', 'D25'] : [`S${n}`, `D${n}`, `T${n}`]);
  if (match.game === 'clock') return all(clockTarget(leg.score[p]));
  if (match.game === 'shanghai' || match.game === 'halve') {
    const t = roundTarget(match, leg.round);
    return typeof t === 'number' ? all(t) : ALL_DARTS.filter((d) => d.code[0] === t).map((d) => d.code);
  }
  if (match.game === 'elimination') {
    const gaps = [ELIMINATION_GOAL, ...leg.score.filter((_, i) => i !== p)].map((x) => x - leg.score[p]);
    return ALL_DARTS.filter((d) => gaps.includes(d.value)).map((d) => d.code);
  }
  if (match.game === 'killer' && leg.number[p] !== null) {
    return leg.killer[p] ? leg.in.filter((i) => i !== p).map((i) => `D${leg.number[i]}`) : [`D${leg.number[p]}`];
  }
  return [];
}

/**
 * Elimination and Killer: without one player, a turn can end sooner or later than it did, and
 * someone who was out can be back in. So the turns are played again one by one, and
 * darts that were never thrown count as misses.
 */
function replayTurns(match, turns) {
  const darts = [];
  const now = () => replay({ ...match, darts });
  for (const t of turns) {
    let r = now();
    if (r.winner !== null) break;
    if (!r.leg.in.includes(t.player)) continue;
    while (r.leg.cur !== t.player) { darts.push('M'); r = now(); }
    const turn = r.turnNo;
    const same = () => r.winner === null && r.turnNo === turn;
    for (const code of t.darts) { if (!same()) break; darts.push(code); r = now(); }
    if (t.done && !t.forNumber) while (same()) { darts.push('M'); r = now(); }
  }
  return darts;
}
function turnsOf(match, before, leg, out) {
  const turns = new Map();
  before.throwers.forEach(([p, l, no, forNumber], i) => {
    if (l !== leg || p === out) return;
    const t = turns.get(no) ?? { player: p > out ? p - 1 : p, darts: [], forNumber, done: no < before.turnNo };
    t.darts.push(match.darts[i]);
    turns.set(no, t);
  });
  // Of the throws for a number, only the one that counted is kept.
  return [...turns.values()].filter((t) => t.done || !t.forNumber).map((t) => (t.forNumber ? { ...t, darts: t.darts.slice(-1) } : t));
}

/**
 * The match as if player number `out` had never joined: { players, darts, starts }.
 * Legs they won are dropped, and so is a leg that is no longer won the same way without them.
 */
export function withoutPlayer(match, out) {
  const before = replay(match), n = match.players.length;
  const players = match.players.filter((_, i) => i !== out);
  const darts = [], starts = [];
  before.starts.forEach((start, l) => {
    const done = l < before.legWinners.length;
    if (done && before.legWinners[l] === out) return;
    const first = start === out ? (start + 1) % n : start;
    const one = { ...match, players, legs: 1, starts: [first > out ? first - 1 : first], darts: match.darts.filter((_, i) => before.throwers[i]?.[1] === l && before.throwers[i][0] !== out) };
    if (match.game === 'elimination' || match.game === 'killer') one.darts = replayTurns({ ...one, darts: [] }, turnsOf(match, before, l, out));
    const r = replay(one);
    const winner = before.legWinners[l];
    if (done && r.winner !== (winner > out ? winner - 1 : winner)) return;
    darts.push(...one.darts.slice(0, r.used)); // Cricket can now end a dart or two earlier
    starts.push(one.starts[0]);
  });
  return { players, darts, starts };
}

const ratio = (a, b) => (b ? a / b : null);
export const average = (s) => ratio(s.points * 3, s.darts);
export const first9 = (s) => ratio(s.first9Points * 3, s.first9Darts);
export const marksPerRound = (s) => ratio(s.marks * 3, s.darts);
export const checkoutRate = (s) => ratio(s.doubleOuts, s.attempts);
const perLeg = (key) => (s) => ratio(s[key], s.legsPlayed);
export const pointsPerLeg = perLeg('points'), livesPerLeg = perLeg('livesTaken');
const MAIN = { cricket: marksPerRound, clock: marksPerRound, shanghai: pointsPerLeg, halve: pointsPerLeg, killer: livesPerLeg };
export const mainFigure = (s, game) => (MAIN[game] ?? average)(s);

// Finished matches do not change, so each is only replayed once.
const cache = new WeakMap();
function finished(m) {
  const stamp = `${m.finishedAt}/${m.darts.length}/${m.players.length}`;
  let hit = cache.get(m);
  if (hit?.stamp !== stamp) cache.set(m, hit = { stamp, r: replay(m) });
  return hit.r;
}

/** One player's finished matches in one game, oldest first. period: 'all', '30' (days) or 'last10'. */
export function matchesFor(matches, playerId, game, period = 'all', now = Date.now()) {
  let mine = matches.filter((m) => m.game === game && m.players.includes(playerId) && finished(m).winner !== null)
    .sort((a, b) => a.startedAt - b.startedAt);
  if (period === '30') mine = mine.filter((m) => m.startedAt >= now - 30 * 864e5);
  if (period === 'last10') mine = mine.slice(-10);
  return mine;
}

const HIGHEST = ['bestCheckout', 'bestTurn', 'bestRound', 'bestScore'];

/** Career statistics for one player and one game, from finished matches only. */
export function careerStats(matches, playerId, game, period, now) {
  const total = { ...emptyStats(), matches: 0, matchesWon: 0, compLegs: 0, compLegsWon: 0, streak: 0, bestStreak: 0, form: [], trend: [] };
  for (const m of matchesFor(matches, playerId, game, period, now)) {
    const i = m.players.indexOf(playerId);
    const r = finished(m);
    const s = r.stats[i];
    for (const k of Object.keys(s)) {
      if (k === 'hits') for (const c in s.hits) total.hits[c] = (total.hits[c] || 0) + s.hits[c];
      else if (k === 'doubles') for (const d in s.doubles) { const t = total.doubles[d] ??= [0, 0]; t[0] += s.doubles[d][0]; t[1] += s.doubles[d][1]; }
      else if (HIGHEST.includes(k)) total[k] = Math.max(total[k], s[k]);
      else if (k === 'bestLeg') total[k] = s[k] && (!total[k] || s[k] < total[k]) ? s[k] : total[k];
      else total[k] += s[k];
    }
    const value = mainFigure(s, game);
    if (value !== null) total.trend.push({ id: m.id, at: m.startedAt, value });
    // Playing alone is practice: it counts for averages, not for wins.
    if (m.players.length > 1) {
      const won = r.winner === i;
      total.matches++;
      if (won) total.matchesWon++;
      total.streak = won ? total.streak + 1 : 0;
      total.bestStreak = Math.max(total.bestStreak, total.streak);
      total.form.push(won);
      total.compLegs += s.legsPlayed;
      total.compLegsWon += s.legsWon;
    }
  }
  return total;
}

/** Results against each opponent: [{ id, matches, won, lost }]. In bigger groups, a third player can win. */
export function headToHead(matches, playerId, game, period, now) {
  const rows = new Map();
  for (const m of matchesFor(matches, playerId, game, period, now)) {
    const winner = m.players[finished(m).winner];
    for (const id of m.players) {
      if (id === playerId) continue;
      const row = rows.get(id) ?? { id, matches: 0, won: 0, lost: 0 };
      row.matches++;
      if (winner === playerId) row.won++;
      if (winner === id) row.lost++;
      rows.set(id, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.matches - a.matches);
}

/* ---------- ways to finish ---------- */
// How hard a dart is to hit, roughly. Lower is easier; only the order matters.
const GOOD_DOUBLES = [20, 16, 18, 12, 8, 10, 14, 4, 6, 2];
const effort = ({ mult, num }, last) => {
  if (num === 25) return mult === 2 ? 6.5 : 3.5;
  if (mult === 1) return 1;
  if (mult === 3) return 3 + (20 - num) * 0.06;
  const at = GOOD_DOUBLES.indexOf(num);
  return (at < 0 ? 4.6 : 3 + at * 0.1) + (last ? 0 : 1.5);
};
const ALL_DARTS = ['S', 'D', 'T'].flatMap((m) => [...Array.from({ length: 20 }, (_, i) => i + 1), ...(m === 'T' ? [] : [25])].map((n) => parseDart(m + n)));

/** The easiest ways to finish `left` with the darts in hand, best first: [[code, ...]]. */
export function finishes(left, dartsInHand, doubleOut, limit = 3) {
  const found = [];
  const search = (rest, darts, setup, cost) => {
    for (const d of ALL_DARTS) {
      const prev = setup[setup.length - 1];
      const inOrder = !prev || d.value < prev.value || (d.value === prev.value && d.code >= prev.code);
      if (d.value === rest && (doubleOut ? d.mult === 2 : inOrder)) {
        found.push({ darts: [...setup, d].map((x) => x.code), cost: cost + effort(d, true) });
      }
      // Darts go from high to low, so the same set is not listed twice.
      if (darts > 1 && d.value < rest && inOrder) {
        search(rest - d.value, darts - 1, [...setup, d], cost + effort(d, false) + 2.2);
      }
    }
  };
  if (left > 1 || !doubleOut) search(left, dartsInHand, [], 0);
  found.sort((a, b) => a.cost - b.cost);
  // Leave out options that are clearly harder than the best one.
  return found.filter((f) => f.cost <= found[0].cost + 3).slice(0, limit).map((f) => f.darts);
}
