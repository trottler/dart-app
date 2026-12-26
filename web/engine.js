// Scoring rules. A match is a list of darts; everything else is worked out by
// replaying them, so undo, resume and statistics can never disagree.
//
// Dart notation: "S20" single, "D20" double, "T20" treble,
// "S25" outer bull, "D25" inner bull, "M" miss.

export const TARGETS = [20, 19, 18, 17, 16, 15, 25];
export const GAMES = { 501: '501', 301: '301', cricket: 'Cricket' };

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
  hits: {}, // darts by segment, such as { T20: 12, M: 3 }
  doubles: {}, // darts at a finishing double and how many won the leg, such as { 20: [8, 3] }
});

/**
 * match: { game, players: [id], legs, doubleOut, darts: [code], starts? }
 * starts: who began each leg so far, only needed after a player was taken out.
 * Without it the start moves on by one player each leg.
 */
export function replay(match) {
  const n = match.players.length;
  const cricket = match.game === 'cricket';
  const start = cricket ? 0 : Number(match.game);
  const stats = match.players.map(emptyStats);
  const legsWon = Array(n).fill(0);
  const legWinners = [];
  const starts = [], throwers = []; // who began each leg; who threw each dart, and in which leg
  let leg, winner = null, lastTurn = null, used = 0;

  const newLeg = () => {
    const l = legWinners.length;
    const first = match.starts?.[l] ?? (l ? (starts[l - 1] + 1) % n : 0);
    starts.push(first);
    leg = {
      cur: first, first, turn: [], turnStart: start, turnMarks: 0,
      score: Array(n).fill(start), darts: Array(n).fill(0),
      marks: match.players.map(() => Object.fromEntries(TARGETS.map((t) => [t, 0]))),
    };
  };
  const endTurn = (bust) => {
    const p = leg.cur;
    const total = bust ? 0 : cricket ? leg.score[p] - leg.turnStart : leg.turnStart - leg.score[p];
    if (!cricket) {
      stats[p].points += total;
      stats[p].bestTurn = Math.max(stats[p].bestTurn, total);
      if (bust) stats[p].busts++;
      if (leg.darts[p] <= 9) { stats[p].first9Points += total; stats[p].first9Darts += leg.turn.length; }
      if (total === 180) stats[p].t180++;
      else if (total >= 140) stats[p].t140++;
      else if (total >= 100) stats[p].t100++;
      else if (total >= 60) stats[p].t60++;
    } else {
      stats[p].bestRound = Math.max(stats[p].bestRound, leg.turnMarks);
      if (leg.turnMarks >= 5) stats[p].goodRounds++;
    }
    lastTurn = { player: p, darts: leg.turn, total, bust };
    leg.cur = (p + 1) % n;
    leg.turn = [];
    leg.turnMarks = 0;
    leg.turnStart = leg.score[leg.cur];
  };
  const endLeg = () => {
    const p = leg.cur;
    const s = stats[p];
    if (!cricket) {
      s.bestCheckout = Math.max(s.bestCheckout, leg.turnStart);
      if (match.doubleOut) s.doubleOuts++;
    }
    s.legsWon++;
    if (!s.bestLeg || leg.darts[p] < s.bestLeg) s.bestLeg = leg.darts[p];
    stats.forEach((x) => x.legsPlayed++);
    legsWon[p]++;
    endTurn(false);
    legWinners.push(p);
    lastTurn.wonLeg = true;
    if (legsWon[p] >= match.legs) winner = p;
    else newLeg();
  };

  newLeg();
  for (const code of match.darts) {
    if (winner !== null) break;
    const d = parseDart(code);
    const p = leg.cur;
    used++;
    throwers.push([p, legWinners.length]);
    stats[p].darts++;
    leg.darts[p]++;
    leg.turn.push(code);
    stats[p].hits[code] = (stats[p].hits[code] || 0) + 1;

    if (cricket) {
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
  return { leg, legsWon, legNumber: legWinners.length + (winner === null ? 1 : 0), legWinners, lastTurn, winner, stats, used, starts, throwers };
}

/**
 * The match as if player number `out` had never joined: { players, darts, starts }.
 * Legs they won are dropped, and so is a Cricket leg that is no longer won without them.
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
    const r = replay(one);
    if (done && r.winner === null) return;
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
export const mainFigure = (s, game) => (game === 'cricket' ? marksPerRound(s) : average(s));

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

const HIGHEST = ['bestCheckout', 'bestTurn', 'bestRound'];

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
