import { GAMES, TARGETS, replay, withoutPlayer, dartName as codeName, average, marksPerRound, checkoutRate, first9, mainFigure, careerStats, matchesFor, headToHead, finishes, isX01, minPlayers, roundsOf, roundTarget, clockTarget, goals, pointsPerLeg, livesPerLeg, ELIMINATION_GOAL, LIVES } from './engine.js';
import * as store from './store.js';
import { boardPicture, tapZones, settle, dartMap, magnify } from './board.js';
import { LANGS, lang, setLang, tr } from './lang.js';
import { announcement, canSpeak, hush, prepare, speak, wake } from './voice.js';

const $ = (sel) => document.querySelector(sel);
const app = $('#app'), dlg = $('#dlg');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
let { data, problem } = store.load(storage);
let mult = 1;
let notice = '';
let pins = []; // where this turn's darts were tapped, for show only

const persist = () => { problem = store.save(storage, data) ? (problem === 'damaged' ? problem : null) : 'unavailable'; };
const player = (id) => data.players.find((p) => p.id === id);
const name = (id) => esc(player(id)?.name ?? tr('Removed player'));
const statsOf = (id) => store.counted(data, id); // the matches that count for this player
const match = (id) => data.matches.find((m) => m.id === id);
const active = () => data.players.filter((p) => !p.removed);
const gameName = (g) => tr(GAMES[g]);
const label = (m) => (!isX01(m.game) || m.doubleOut ? gameName(m.game) : tr('{game}, straight out', { game: m.game }));
const day = (t) => new Date(t).toLocaleDateString(lang === 'de' ? 'de-DE' : /^en\b/.test(navigator.language) ? undefined : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const pct = (x) => (x === null ? '–' : `${Math.round(x * 100)}${lang === 'de' ? '\u00a0' : ''}%`);
const dec = (x, n = 1) => (x === null ? '–' : lang === 'de' ? x.toFixed(n).replace('.', ',') : x.toFixed(n));
const dartName = (code) => (code === 'M' ? tr('Miss') : codeName(code));
const some = (x) => x || '–';
const go = (hash) => { if (location.hash === `#${hash}`) render(); else location.hash = hash; };

const setup = () => {
  const p = data.prefs;
  const known = new Set(active().map((x) => x.id));
  return {
    game: Object.hasOwn(GAMES, p.game) ? p.game : '501',
    rounds: p.rounds === 20 ? 20 : 7, // Shanghai
    legs: Number.isInteger(p.legs) && p.legs >= 1 && p.legs <= 50 ? p.legs : 1,
    doubleOut: p.doubleOut !== false,
    input: p.input === 'keys' ? 'keys' : 'board',
    voice: p.voice !== false, // scores are spoken unless switched off
    caller: ['m', 'i'].includes(p.caller) ? p.caller : 'f', // female, male, or the Irishman, who calls in English whatever the language
    lang: Object.hasOwn(LANGS, p.lang ?? '') ? p.lang : undefined, // unset: German
    players: (Array.isArray(p.lineup) ? p.lineup : []).filter((x) => known.has(x)).slice(0, 8),
  };
};
const keepSetup = (change) => { const { players: lineup, ...rest } = { ...setup(), ...change }; data.prefs = { ...rest, lineup }; };
const clips = (caller) => (caller === 'i' ? ['en', 'm'] : [lang, caller]);
const call = (names) => { const { voice, caller } = setup(); if (voice) speak(names, ...clips(caller)); };
const setPref = (change) => { keepSetup(change); persist(); render(); };
const typedHere = new Set(); // players first added on the New match screen since the app was opened

/* ---------- pictures ---------- */
const MARKS = ['', '<path d="M5 19 19 5"/>', '<path d="M5 19 19 5M5 5l14 14"/>', '<circle cx="12" cy="12" r="10"/><path d="M7 17 17 7M7 7l10 10"/>'];
const markSvg = (k) => (k ? `<svg viewBox="0 0 24 24" role="img" aria-label="${tr(['', 'one mark', 'two marks', 'closed'][k])}">${MARKS[k]}</svg>` : '');

const speaker = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>${on ? '<path class="wave" d="M15.5 8.5a5 5 0 0 1 0 7M18 5.5a9 9 0 0 1 0 13"/>' : '<path class="wave" d="m16 9 6 6M22 9l-6 6"/>'}</svg>`;

/* ---------- screens ---------- */
const warning = () => (problem === 'unavailable'
  ? `<p class="warn">${tr('This browser is not saving data, so matches will be lost when you close the page.')}</p>`
  : problem === 'damaged' ? `<p class="warn">${tr('The saved data could not be read. It has been set aside, and you are starting empty. You can restore a backup under Players.')}</p>` : '');
const bar = (title, back = 'home', extra = '') => `<header class="green"><div class="wrap top"><button data-go="${back}" aria-label="${tr('Back')}">←</button><h1>${title}</h1>${extra}</div></header>${warning()}`;

function matchRow(m, forPlayer) {
  const r = replay(m);
  const who = m.players.map((id, i) => `${name(id)}${m.legs > 1 ? ` ${r.legsWon[i]}` : ''}`).join(', ');
  const won = r.winner !== null;
  return `<li><button class="plain" data-go="${won ? 'result' : 'play'}-${m.id}"><b>${label(m)}: ${won ? tr('{name} won', { name: name(m.players[r.winner]) }) : tr('leg {n}', { n: r.legNumber })}</b>${who}, ${day(m.startedAt)}</button>${won && forPlayer ? `<span class="fig">${figure(mainFigure(r.stats[m.players.indexOf(forPlayer)], m.game), m.game)}</span>` : ''}
    ${won ? '' : `<button class="go" data-go="play-${m.id}">${tr('Resume')}</button><button data-act="discard" data-id="${m.id}">${tr('Discard')}</button>`}</li>`;
}

function home() {
  const newest = [...data.matches].sort((a, b) => b.startedAt - a.startedAt);
  const { voice, caller } = setup();
  // In English the male caller is the Irishman already, so he is only offered separately in German.
  const callers = [['f', tr('Female')], ['m', lang === 'en' ? tr('Irishman') : tr('Male')], ...(lang === 'en' ? [] : [['i', tr('Irishman')]]), ['', tr('Off')]];
  const chosen = !voice ? '' : lang === 'en' && caller === 'i' ? 'm' : caller;
  const open = newest.filter((m) => !m.finishedAt), done = newest.filter((m) => m.finishedAt).slice(0, 5);
  return `<header class="green hero"><i data-board="plain"></i><div class="wrap"><h1>${tr('Dart scoring')}</h1><button class="go big" data-go="new">${tr('New match')}</button></div></header>${warning()}
  <main class="wrap">
    ${open.length ? `<h2 style="margin-top:8px">${tr('Unfinished')}</h2><ul class="rows">${open.map((m) => matchRow(m)).join('')}</ul>` : ''}
    ${done.length ? `<h2>${tr('Latest results')}</h2><ul class="rows">${done.map((m) => matchRow(m)).join('')}</ul>` : ''}
    ${newest.length ? '' : `<p>${tr('Play 501, 301, Cricket and other games with up to 8 players on this device. Results and statistics appear here after your first match.')}</p>`}
    <div class="btns"><button class="big" data-go="players">${tr('Players and statistics')}</button></div>
    <div class="seg lang" role="group" aria-label="${tr('Language')}">${Object.entries(LANGS).map(([k, own]) => `<button id="l${k}" lang="${k}" data-act="lang" data-v="${k}" class="${lang === k ? 'on' : ''}" aria-pressed="${lang === k}">${own}</button>`).join('')}</div>
    ${canSpeak ? `<p class="note callers" id="callers">${tr('Voice')}</p><div class="seg lang voices" role="group" aria-labelledby="callers">${callers.map(([k, text]) => `<button id="c${k || 'off'}" data-act="caller" data-v="${k}" class="${k === chosen ? 'on' : ''}" aria-pressed="${k === chosen}">${text}</button>`).join('')}</div>${chosen === 'i' ? `<p class="note callers">${tr('He calls in English.')}</p>` : ''}` : ''}
  </main>`;
}

// The rules in short, shown under the game picker.
const rules = {
  elimination: () => tr('Count up from 0 to exactly 301. Going over ends the turn, and its points do not count. Land exactly on an opponent’s score with any dart and they go back to 0.'),
  shanghai: () => tr('In round 1 only the 1 counts, in round 2 only the 2, and so on. The highest total wins. Single, double and treble of the number in one turn is a Shanghai and wins at once.'),
  clock: () => tr('Hit 1 to 20 in order, then the bull. Any part of the number counts. Whoever gets there first wins.'),
  killer: () => tr('First everyone throws one dart for their number, best with the other hand. Hit your own double to become a killer. Killers take a life with each opponent’s double, but lose one if they hit their own. Last one with lives wins.'),
  halve: () => tr('Nine rounds: 20, any double, 19, any treble, 18, 17, 16, 15 and bull. Hits add up. Miss with all three darts and your score is halved.'),
};
const optionPick = (id, act, v, on, text) => `<button id="${id}" data-act="${act}" data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${on}">${text}</button>`;

/** Saved players who can still join the match being set up, those who played last first. */
function savedPlayers(lineup) {
  if (lineup.length >= 8) return [];
  const last = (p) => data.matches.reduce((t, m) => (m.players.includes(p.id) ? Math.max(t, m.startedAt) : t), 0);
  return active().filter((p) => !lineup.includes(p.id)).map((p) => [last(p), p]).sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map(([, p]) => p);
}

function newMatch() {
  const s = setup();
  const saved = savedPlayers(s.players);
  const tooFew = s.players.length < minPlayers(s.game);
  const gameButtons = (list) => list.map((g) => optionPick(`g${g}`, 'game', g, s.game === g, gameName(g))).join('');
  return `${bar(tr('New match'))}<main class="wrap">
    <h2 style="margin-top:8px">${tr('Game')}</h2>
    <div class="pick">${gameButtons(['501', '301', 'cricket'])}</div>
    <div class="pick small more">${gameButtons(['elimination', 'shanghai', 'clock', 'killer', 'halve'])}</div>
    ${rules[s.game] ? `<p class="note rule">${rules[s.game]()}</p>` : ''}
    <h2>${tr('Players')}</h2>
    ${s.players.length ? `<ol class="rows lineup">${s.players.map((id, i) => `<li><span><i>${i + 1}</i>${name(id)}</span><button data-act="unpick" data-id="${id}" aria-label="${tr('Remove {name} from this match', { name: name(id) })}">${tr('Remove')}</button></li>`).join('')}</ol>
      <p class="note">${tr('The first player throws first, and the start moves on each leg.')}</p>` : `<p class="note">${saved.length ? tr('Tap saved players or type new names, in throwing order.') : tr('Type the name of everyone who is playing, in throwing order.')}</p>`}
    ${saved.length ? `<div class="saved" role="group" aria-label="${tr('Saved players')}">${saved.map((p) => `<button data-act="pick" data-id="${p.id}" aria-label="${tr('Add {name} to this match', { name: name(p.id) })}"><b aria-hidden="true">+</b><span>${name(p.id)}</span></button>`).join('')}</div>` : ''}
    <form class="add" data-form="add" data-pick="1"><input type="text" id="newname" maxlength="20" placeholder="${tr('Player name')}" aria-label="${tr('Player name')}" autocomplete="off"><button>${tr('Add')}</button></form>
    <p class="note" role="alert">${esc(notice)}</p>
    ${s.players.length > 1 ? `<button data-act="shuffle">${tr('Shuffle order')}</button>` : ''}
    <h2>${tr('Legs to win')}</h2>
    <div class="step"><button id="less" data-act="legs" data-v="-1" aria-label="${tr('Fewer legs')}">−</button><output>${s.legs}</output><button id="more" data-act="legs" data-v="1" aria-label="${tr('More legs')}">+</button></div>
    ${isX01(s.game) ? `<h2>${tr('Finish')}</h2><div class="pick small two">${optionPick('fd', 'out', '1', s.doubleOut, tr('Double out'))}${optionPick('fs', 'out', '', !s.doubleOut, tr('Straight out'))}</div>` : ''}
    ${s.game === 'shanghai' ? `<h2>${tr('Rounds')}</h2><div class="pick small two">${optionPick('r7', 'rounds', 7, s.rounds === 7, tr('1 to 7'))}${optionPick('r20', 'rounds', 20, s.rounds === 20, tr('1 to 20'))}</div>` : ''}
    <div class="foot"><button class="go big" data-act="start" ${tooFew ? 'disabled style="opacity:.5"' : ''}>${s.players.length && tooFew ? tr('Killer needs at least 2 players') : s.players.length === 1 ? tr('Start solo practice') : s.players.length ? tr('Start match') : tr('Add a player to start')}</button></div>
  </main>`;
}

function boardPad(m, aims) {
  return `<div class="bp"><div class="face"><i data-board="${m.game === 'cricket' ? 'cricket' : 'plain'}"></i>${tapZones(pins, tr('Dartboard. Tap where the dart landed. Use Keys at the top for buttons instead.'), aims)}</div>
    <button id="undo" data-act="undo" aria-label="${tr('Take back the last dart')}" ${m.darts.length ? '' : 'disabled'}>${tr('Undo')}</button><button id="miss" data-act="throw" data-v="M">${tr('Miss')}</button></div>`;
}

function keypad(m, aims) {
  const aimed = new Set(aims.map((c) => c.slice(1)));
  const cricket = m.game === 'cricket';
  const nums = cricket ? [20, 19, 18, 17, 16, 15] : Array.from({ length: 20 }, (_, i) => i + 1);
  const pre = ['', '', 'D', 'T'][mult];
  const w = cricket ? 't3' : '';
  return `<div class="pad x${mult}">
    ${['Single', 'Double', 'Treble'].map((t, i) => `<button class="m ${mult === i + 1 ? 'on' : ''}" id="m${i + 1}" data-act="mult" data-v="${i + 1}" aria-pressed="${mult === i + 1}">${tr(t)}</button>`).join('')}
    <button class="m" id="undo" data-act="undo" aria-label="${tr('Take back the last dart')}" ${m.darts.length ? '' : 'disabled'}>${tr('Undo')}</button>
    ${nums.map((n) => `<button class="n ${w} ${aimed.has(String(n)) ? 'goal' : ''}" id="n${n}" data-act="dart" data-n="${n}">${pre ? `<small>${pre}</small>` : ''}${n}</button>`).join('')}
    <button class="${cricket ? 't3' : 'm4'}" id="b25" data-act="throw" data-v="S25">Bull 25</button>
    <button class="${cricket ? 't3' : 'm4'}" id="b50" data-act="throw" data-v="D25">Bull 50</button>
    <button style="grid-column:span ${cricket ? 20 : 10}" id="miss" data-act="throw" data-v="M">${cricket ? tr('Miss or other number') : tr('Miss')}</button>
  </div>`;
}

// "Bull" is the inner bull here, as players say it; the outer bull is "25".
const finishName = (code) => ({ D25: 'Bull', S25: '25' })[code] ?? dartName(code);
function finishList(leg, m) {
  const left = m.game === 'elimination' ? ELIMINATION_GOAL - leg.score[leg.cur] : leg.score[leg.cur];
  const options = finishes(left, 3 - leg.turn.length, isX01(m.game) && m.doubleOut);
  return `<div class="fin">${options.length ? `<span>${tr('Finish')}</span><ul>${options.map((o) => `<li>${o.map(finishName).join(' ')}</li>`).join('')}</ul>` : ''}</div>`;
}

const targetName = (t) => (t === 25 ? 'Bull' : t === 'D' ? tr('Any double') : t === 'T' ? tr('Any treble') : t);
/** What a player's box shows as the big figure. */
function shown(m, leg, i) {
  if (m.game === 'clock') return targetName(clockTarget(leg.score[i]));
  if (m.game === 'killer') return leg.number[i] ?? '–';
  return leg.score[i];
}
/** The line under the scores: what to aim at, or ways to finish. */
function aimLine(m, leg) {
  if (isX01(m.game) || m.game === 'elimination') return finishList(leg, m);
  const p = leg.cur;
  const items = m.game === 'clock' ? [targetName(clockTarget(leg.score[p]))]
    : m.game !== 'killer' ? [targetName(roundTarget(m, leg.round))]
      : leg.number[p] === null ? [tr('Throw for your number')] : goals(m, leg);
  const lead = m.game === 'killer' && leg.number[p] === null ? '' : m.game === 'killer' && leg.killer[p] ? tr('Killer, hit') : tr('Hit');
  return `<div class="fin aims ${items.length > 4 ? 'full' : ''}">${lead ? `<b>${lead}</b>` : ''}<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
}
function lastLine(m, r) {
  const lt = r.lastTurn, who = (i) => name(m.players[i]);
  if (!lt) return '&nbsp;';
  if (lt.wonLeg) return `${lt.shanghai ? 'Shanghai! ' : ''}${tr('{name} won leg {n}', { name: who(lt.winner), n: r.legNumber - 1 })}`;
  const thrown = lt.darts.map(dartName).join(', ');
  const hurt = [...new Set(lt.hurt)];
  let text = `${thrown} = ${lt.total}`;
  if (lt.again) text = tr('{dart} does not give a free number, throw again', { dart: thrown });
  else if (lt.number) text = tr('plays for {n}', { n: lt.number });
  else if (lt.bust) text = tr('bust');
  else if (lt.halved) text = tr('halved, {n} left', { n: lt.left });
  else if (m.game === 'cricket') text = `${thrown}${lt.total ? `, ${tr('{n} points', { n: lt.total })}` : ''}`;
  else if (m.game === 'clock' || m.game === 'killer') text = thrown;
  if (hurt.length) text += ` (${hurt.map((i) => `${who(i)} ${m.game === 'killer' ? `−${lt.hurt.filter((x) => x === i).length}` : '→ 0'}`).join(', ')})`;
  return `${who(lt.player)}: ${text}`;
}

function play(id) {
  const m = match(id);
  if (!m) return home();
  const r = replay(m);
  if (r.winner !== null) return result(id);
  const { leg } = r;
  const cricket = m.game === 'cricket';
  const n = m.players.length;
  const lt = r.lastTurn;
  const x01 = isX01(m.game), killer = m.game === 'killer';
  const lastText = lastLine(m, r), aims = goals(m, leg);
  const sofar = x01 ? leg.turnStart - leg.score[leg.cur] : killer ? '' : leg.score[leg.cur] - leg.turnStart;
  const turn = `<div class="turn">${[0, 1, 2].map((i) => `<span class="${leg.turn[i] ? 'hit' : ''}">${leg.turn[i] ? dartName(leg.turn[i]) : ''}</span>`).join('')}<b>${sofar}</b></div>
    <p class="last ${lt?.bust || lt?.halved || lt?.again ? 'bust' : lt?.wonLeg ? 'won' : ''}">${lastText}</p>`;
  const legs = (i) => (m.legs > 1 ? `<span aria-label="${tr('legs won')}">${r.legsWon[i]}</span>` : '');
  const lives = (i) => (killer ? `<small role="img" aria-label="${tr('Lives: {n}', { n: leg.lives[i] })}${leg.killer[i] ? ', Killer' : ''}">${'●'.repeat(leg.lives[i])}${'○'.repeat(LIVES - leg.lives[i])}</small>` : '');
  const middle = cricket
    ? `<table class="ck"><thead><tr><th style="width:46px"></th>${m.players.map((p, i) => `<th class="${i === leg.cur ? 'cur' : ''}">${name(p)}${m.legs > 1 ? ` (${r.legsWon[i]})` : ''}</th>`).join('')}</tr></thead><tbody>
      ${TARGETS.map((t) => `<tr class="${leg.marks.every((x) => x[t] === 3) ? 'dead' : ''}"><th>${t === 25 ? 'Bull' : t}</th>${leg.marks.map((x, i) => `<td class="${i === leg.cur ? 'cur' : ''}">${markSvg(x[t])}</td>`).join('')}</tr>`).join('')}
      <tr class="pts"><th>${tr('Pts')}</th>${leg.score.map((x, i) => `<td class="${i === leg.cur ? 'cur' : ''}">${x}</td>`).join('')}</tr></tbody></table>`
    : `${n > 1 ? `<div class="board ${n > 4 ? 'many' : n === 4 ? 'four' : ''}" style="--c:${n > 4 ? 4 : n}">${m.players.map((p, i) => `<div class="${i === leg.cur ? 'cur' : ''} ${leg.in.includes(i) ? '' : 'out'} ${leg.killer[i] ? 'armed' : ''}"><span><em>${name(p)}</em>${legs(i)}</span><strong class="${shown(m, leg, i) === 'Bull' ? 'word' : ''}">${shown(m, leg, i)}${lives(i)}</strong></div>`).join('')}</div>` : ''}
      <div class="now"><h2>${name(m.players[leg.cur])}</h2><strong>${shown(m, leg, leg.cur)}</strong>${aimLine(m, leg)}</div>`;
  const total = roundsOf(m);
  const details = [x01 && !m.doubleOut ? tr('Straight out') : '', total ? (leg.round < total ? tr('round {n} of {m}', { n: leg.round + 1, m: total }) : tr('tie-break')) : '', m.legs > 1 ? tr('leg {n}, first to {m}', { n: r.legNumber, m: m.legs }) : ''].filter(Boolean).join(', ');
  const { input, voice, caller } = setup();
  if (voice && canSpeak) prepare(...clips(caller)); // so the first dart is called without a wait
  pins = pins.slice(0, leg.turn.length);
  return `<div class="play ${input === 'board' ? 'green brd' : ''} ${cricket ? 'cr' : ''} g-${m.game}"><div class="green"><div class="wrap">
    <div class="top"><button data-go="home" aria-label="${tr('Back to home')}">←</button><h1>${gameName(m.game)}${details ? `<small>${details}</small>` : ''}</h1>
      ${canSpeak ? `<button id="voice" data-act="voice" aria-pressed="${voice}" aria-label="${tr('Announce scores')}">${speaker(voice)}</button>` : ''}<button data-act="lineup" data-id="${m.id}" aria-label="${tr('Edit players in this match')}">${tr('Edit')}</button><button id="swap" data-act="input" data-v="${input === 'board' ? 'keys' : 'board'}">${input === 'board' ? tr('Keys') : tr('Board')}</button></div>
    ${middle}${turn}</div></div>${input === 'board' ? boardPad(m, aims) : keypad(m, aims)}</div>`;
}

// Each row: name, value, and for comparing players: the number to rank by (lower is better when 'low').
const X01_ROWS = [
  ['Three-dart average', (s) => dec(average(s)), average], ['First nine average', (s) => dec(first9(s)), first9],
  ['Highest turn', (s) => some(s.bestTurn), (s) => s.bestTurn], ['Best leg (darts)', (s) => some(s.bestLeg), (s) => s.bestLeg || null, 'low'],
  ['Highest checkout', (s) => some(s.bestCheckout), (s) => s.bestCheckout], ['Checkout rate', (s) => pct(checkoutRate(s)), checkoutRate],
  ['60 to 99', (s) => s.t60], ['100 to 139', (s) => s.t100], ['140 to 179', (s) => s.t140], ['180', (s) => s.t180, (s) => s.t180], ['Busts', (s) => s.busts],
];
const CRICKET_ROWS = [
  ['Marks per round', (s) => dec(marksPerRound(s), 2), marksPerRound], ['Best turn (marks)', (s) => some(s.bestRound), (s) => s.bestRound],
  ['Turns with 5+ marks', (s) => s.goodRounds, (s) => s.goodRounds], ['Best leg (darts)', (s) => some(s.bestLeg), (s) => s.bestLeg || null, 'low'],
];
const BEST_LEG = CRICKET_ROWS[3];
const EXTRA_ROWS = {
  elimination: [X01_ROWS[0], X01_ROWS[2], ['Opponents sent to 0', (s) => s.knockouts, (s) => s.knockouts], ['Sent back to 0', (s) => s.knockedOut], BEST_LEG, ['Busts', (s) => s.busts]],
  shanghai: [['Points per leg', (s) => dec(pointsPerLeg(s)), pointsPerLeg], ['Best score', (s) => some(s.bestScore), (s) => s.bestScore], ['Shanghais', (s) => s.shanghais, (s) => s.shanghais]],
  clock: [['Numbers per turn', (s) => dec(marksPerRound(s), 2), marksPerRound], BEST_LEG],
  killer: [['Lives taken per leg', (s) => dec(livesPerLeg(s), 2), livesPerLeg], ['Lives taken', (s) => s.livesTaken, (s) => s.livesTaken]],
  halve: [['Points per leg', (s) => dec(pointsPerLeg(s)), pointsPerLeg], ['Best score', (s) => some(s.bestScore), (s) => s.bestScore], ['Times halved', (s) => s.halved]],
};
const rowsFor = (game) => (game === 'cricket' ? CRICKET_ROWS : EXTRA_ROWS[game] ?? X01_ROWS);
// The main figure of each game: under the big number, and as the heading of the chart.
const mainText = (game) => ({
  cricket: () => [tr('marks per round'), tr('Marks per round by match')], clock: () => [tr('numbers per turn'), tr('Numbers per turn by match')],
  shanghai: () => [tr('points per leg'), tr('Points per leg by match')], halve: () => [tr('points per leg'), tr('Points per leg by match')],
  killer: () => [tr('lives taken per leg'), tr('Lives taken per leg by match')],
}[game] ?? (() => [tr('three-dart average'), tr('Average by match')]))();

// A finished Elimination or Killer match cannot be recounted fairly without one of its players.
const canRemove = (m, r) => m.players.length > minPlayers(m.game) && !(r.winner !== null && (m.game === 'elimination' || m.game === 'killer'));

function result(id) {
  const m = match(id);
  if (!m) return home();
  const r = replay(m);
  if (r.winner === null) return play(id);
  const rows = [['Legs won', (s) => s.legsWon], ...rowsFor(m.game), ['Darts thrown', (s) => s.darts]];
  return `${bar(label(m))}<div class="green"><div class="wrap win"><h1>${m.players.length > 1 ? tr('{name} wins', { name: name(m.players[r.winner]) }) : tr('{name} finished', { name: name(m.players[r.winner]) })}</h1><p>${m.players.length > 1 && m.legs > 1 ? `${m.players.map((p, i) => `${name(p)} ${r.legsWon[i]}`).join(', ')}. ` : ''}${day(m.startedAt)}</p></div></div>
  <main class="wrap"><div class="scroll"><table class="st"><thead><tr><th></th>${m.players.map((p) => `<th scope="col">${name(p)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([t, f]) => `<tr><th scope="row">${tr(t)}</th>${r.stats.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="btns"><button class="go big" data-act="rematch" data-id="${m.id}">${tr('Rematch')}</button><button class="big" data-go="home">${tr('Home')}</button>
    <button class="link" data-act="reopen" data-id="${m.id}">${tr('Wrong last dart? Undo it')}</button>${canRemove(m, r) ? `<button class="link" data-act="lineup" data-id="${m.id}">${tr('Remove a player from this match')}</button>` : ''}<button class="link" data-act="discard" data-id="${m.id}">${tr('Delete this match')}</button></div></main>`;
}

function players() {
  const canSave = data.players.length > 0;
  return `${bar(tr('Players'))}<main class="wrap">
    <ul class="rows">${active().map((p) => {
      const played = statsOf(p.id).filter((m) => m.finishedAt).length;
      return `<li><button class="plain" data-go="player-${p.id}"><b>${esc(p.name)}</b>${played === 1 ? tr('1 finished match') : tr('{n} finished matches', { n: played })}</button><button data-go="player-${p.id}">${tr('Statistics')}</button></li>`;
    }).join('')}</ul>
    ${data.matches.some((m) => m.finishedAt) ? `<div class="btns"><button class="big" data-go="compare">${tr('Compare players')}</button></div>` : ''}
    <form class="add" data-form="add"><input type="text" id="newname" maxlength="20" placeholder="${tr('Player name')}" aria-label="${tr('Player name')}" autocomplete="off"><button>${tr('Add')}</button></form>
    <p class="note" role="alert">${esc(notice)}</p>
    <h2>${tr('Backup')}</h2>
    <p>${tr("Everything is kept on this device only. Clearing the browser's data deletes it, so save a backup now and then. You can also use the file to move your statistics to another device.")}</p>
    <div class="btns">${canSave ? `<button data-act="export">${tr('Save a backup')}</button>` : ''}<button data-act="import">${tr('Restore from a backup')}</button></div>
    <input type="file" id="file" accept=".json,application/json" hidden>
  </main>`;
}

/* ---------- statistics ---------- */
const GAME_ORDER = ['501', '301', 'cricket', 'elimination', 'shanghai', 'clock', 'killer', 'halve'];
const PERIODS = { all: 'All time', 30: 'Last 30 days', last10: 'Last 10 matches' };
const view = { game: null, period: 'all' }; // what the statistics screens are showing
const figure = (x, game) => dec(x, ['cricket', 'clock', 'killer'].includes(game) ? 2 : 1);

function filters(who) {
  const theirs = who.flatMap(statsOf).filter((m) => m.finishedAt);
  const played = (g) => theirs.some((m) => m.game === g);
  const games = GAME_ORDER.filter(played);
  if (!games.length) return '';
  if (!games.includes(view.game)) {
    view.game = theirs.sort((a, b) => b.startedAt - a.startedAt)[0].game;
  }
  const tab = (key, v, text) => `<button id="v${v}" data-act="view" data-k="${key}" data-v="${v}" class="${view[key] === v ? 'on' : ''}" aria-pressed="${view[key] === v}">${text}</button>`;
  return `<div class="filters"><div class="seg games">${games.map((g) => tab('game', g, gameName(g))).join('')}</div><div class="seg">${['all', '30', 'last10'].map((v) => tab('period', v, tr(PERIODS[v]))).join('')}</div></div>`;
}

const barRow = (labelText, share, value) => `<li><span>${labelText}</span><i><b style="width:${(share * 100).toFixed(1)}%"></b></i><em>${value}</em></li>`;

function profile(id) {
  const p = player(id);
  if (!p) return players();
  const controls = filters([id]);
  const g = view.game;
  const s = controls ? careerStats(statsOf(id), id, g, view.period) : null;
  const mine = controls ? matchesFor(statsOf(id), id, g, view.period).reverse() : [];
  const edit = `<div class="btns">${statsOf(id).length ? `<button data-act="wipe" data-id="${id}">${tr('Delete statistics')}</button>` : ''}<button data-act="rename" data-id="${id}">${tr('Rename')}</button><button data-act="remove" data-id="${id}">${tr('Remove player')}</button></div>`;
  const head = `${bar(esc(p.name), 'players')}<main class="wrap">${controls}`;
  if (!controls) return `${head}<p>${p.clearedAt ? tr('Statistics were deleted on {day}. New ones appear after the next finished match.', { day: day(p.clearedAt) }) : tr('No finished matches yet. Statistics appear after the first one.')}</p>${edit}</main>`;
  if (!s.darts) return `${head}<p style="margin-top:20px">${tr('No {game} matches in this period.', { game: gameName(g) })}</p>${edit}</main>`;

  const form = s.form.slice(-8);
  const thrown = (test) => Object.entries(s.hits).reduce((sum, [c, n]) => sum + (test(c) ? n : 0), 0) / s.darts;
  const doubles = Object.entries(s.doubles).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6);
  const rivals = headToHead(statsOf(id), id, g, view.period);
  const rows = [['Matches won', () => tr('{a} of {b}', { a: s.matchesWon, b: s.matches })], ['Legs won', () => tr('{a} of {b}', { a: s.compLegsWon, b: s.compLegs })], ...rowsFor(g).slice(1), ['Darts thrown', () => s.darts]];
  return `${head}
    <div class="key"><div><strong>${figure(mainFigure(s, g), g)}</strong>${mainText(g)[0]}</div><div><strong>${pct(s.matches ? s.matchesWon / s.matches : null)}</strong>${tr('matches won')}</div><div><strong>${pct(s.compLegs ? s.compLegsWon / s.compLegs : null)}</strong>${tr('legs won')}</div></div>
    ${form.length ? `<h2>${tr('Form')}</h2><p class="form">${form.map((w) => `<span class="${w ? 'w' : ''}">${w ? tr('W') : tr('L')}</span>`).join('')}</p>
      <p>${s.streak > 1 ? tr('{n} wins in a row now. ', { n: s.streak }) : ''}${s.bestStreak > 1 ? tr('Best run: {n} wins in a row.', { n: s.bestStreak }) : tr('No winning run yet.')} ${tr('Latest match on the right.')}</p>` : ''}
    ${s.trend.length > 1 ? `<h2>${mainText(g)[1]}</h2><p class="read" id="trendread" aria-live="polite"></p><div class="trend" id="trend" tabindex="0" role="img" aria-label="${tr('Line chart by match. The same values are in the match list below.')}"></div>` : ''}
    <h2>${tr('In numbers')}</h2><table class="st"><tbody>${rows.map(([t, f]) => `<tr><th scope="row">${tr(t)}</th><td>${f(s)}</td></tr>`).join('')}</tbody></table>
    ${doubles.length ? `<h2>${tr('Doubles')}</h2><p>${tr('How often a dart at each finishing double won the leg.')}</p><ul class="bars">${doubles.map(([d, [tries, hit]]) => barRow(d === '25' ? 'Bull' : `D${d}`, hit / tries, tr('{a} of {b}', { a: hit, b: tries }))).join('')}</ul>` : ''}
    <h2>${tr('Where the darts land')}</h2><p class="read" id="mapread" aria-live="polite">${tr('Tap the board for the count. Stronger colour means more darts.')}</p>
    <div class="map">${dartMap(s.hits)}</div>
    <ul class="bars">${[['Trebles', thrown((c) => c[0] === 'T')], ['Doubles', thrown((c) => c[0] === 'D' && c !== 'D25')], ['Bull', thrown((c) => c.endsWith('25'))], ['Misses', thrown((c) => c === 'M')]].map(([t, x]) => barRow(tr(t), x, x > 0 && x < 0.01 ? `&lt;${pct(0.01)}` : pct(x))).join('')}</ul>
    ${rivals.length ? `<h2>${tr('Against each player')}</h2><table class="st"><thead><tr><th></th><th scope="col">${tr('Matches')}</th><th scope="col">${tr('Won')}</th><th scope="col">${tr('Lost to them')}</th></tr></thead><tbody>${rivals.map((x) => `<tr><th scope="row">${name(x.id)}</th><td>${x.matches}</td><td>${x.won}</td><td>${x.lost}</td></tr>`).join('')}</tbody></table>` : ''}
    <h2>${tr('Matches')}</h2><ul class="rows">${mine.slice(0, 50).map((m) => matchRow(m, id)).join('')}</ul>
    <p class="note" style="margin-top:12px">${tr('Only finished matches count. Solo practice counts for averages, not for wins.')}</p>${edit}</main>`;
}

function compare() {
  const everyone = active().map((p) => p.id);
  const controls = filters(everyone);
  const g = view.game;
  const list = controls ? everyone.map((id) => ({ id, s: careerStats(statsOf(id), id, g, view.period) })).filter((x) => x.s.darts).sort((a, b) => mainFigure(b.s, g) - mainFigure(a.s, g)) : [];
  if (!list.length) return `${bar(tr('Compare players'), 'players')}<main class="wrap">${controls}<p style="margin-top:20px">${controls ? tr('No {game} matches in this period.', { game: gameName(g) }) : tr('No finished matches yet.')}</p></main>`;
  const top = mainFigure(list[0].s, g) || 1;
  const rate = (a, b) => (b ? a / b : null);
  const rows = [
    ['Matches played', (s) => s.matches], ['Matches won', (s) => pct(rate(s.matchesWon, s.matches)), (s) => rate(s.matchesWon, s.matches)],
    ['Legs won', (s) => pct(rate(s.compLegsWon, s.compLegs)), (s) => rate(s.compLegsWon, s.compLegs)], ['Best winning run', (s) => s.bestStreak, (s) => s.bestStreak], ...rowsFor(g).slice(1),
  ];
  const cells = ([t, show, rank, low]) => {
    const v = list.map((x) => (rank ? rank(x.s) : null));
    const real = v.filter((x) => x !== null);
    const best = real.length > 1 ? (low ? Math.min(...real) : Math.max(...real)) : null;
    const tie = real.every((x) => x === best);
    return `<tr><th scope="row">${tr(t)}</th>${list.map((x, i) => `<td class="${best !== null && !tie && v[i] === best ? 'best' : ''}">${show(x.s)}</td>`).join('')}</tr>`;
  };
  return `${bar(tr('Compare players'), 'players')}<main class="wrap">${controls}
    <h2>${tr(rowsFor(g)[0][0])}</h2>
    <ul class="bars rank">${list.map((x) => `<li><button class="link" data-go="player-${x.id}">${name(x.id)}</button><i><b style="width:${((mainFigure(x.s, g) / top) * 100).toFixed(1)}%"></b></i><em>${figure(mainFigure(x.s, g), g)}</em></li>`).join('')}</ul>
    <h2>${tr('Side by side')}</h2>${list.length > 1 ? `<p>${tr('The best value in a row is marked with ★.')}</p>` : ''}
    <div class="scroll"><table class="st"><thead><tr><th></th>${list.map((x) => `<th scope="col">${name(x.id)}</th>`).join('')}</tr></thead><tbody>${rows.map(cells).join('')}</tbody></table></div>
    <p class="note" style="margin-top:12px">${tr('Only finished matches count.')}</p></main>`;
}

/** Line chart of one figure per match. Move or tap to read a match. */
function drawTrend() {
  const box = $('#trend'), id = /^#player-([a-z0-9]+)$/.exec(location.hash)?.[1];
  if (!box || !id) return;
  const g = view.game, points = careerStats(statsOf(id), id, g, view.period).trend.slice(-40);
  const w = box.clientWidth, h = 190, left = 36, right = 14, topY = 12, base = h - 14;
  const values = points.map((q) => q.value);
  const step = [0.25, 0.5, 1, 2, 5, 10, 20, 50].find((x) => (Math.max(...values) - Math.min(...values)) / x <= 3.5) ?? 50;
  let lo = Math.floor(Math.min(...values) / step) * step, hi = Math.ceil(Math.max(...values) / step) * step;
  if (lo === hi) { lo = Math.max(0, lo - step); hi += step; }
  const x = (i) => left + ((w - left - right) * i) / (points.length - 1), y = (v) => base - ((base - topY) * (v - lo)) / (hi - lo);
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const dots = points.length <= 20;
  box.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${ticks.map((t) => `<line x1="${left}" x2="${w - right}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${left - 8}" y="${y(t)}" text-anchor="end" dominant-baseline="central">${step < 1 ? dec(t, 2) : t}</text>`).join('')}
    <line class="hair" y1="${topY}" y2="${base}"/><polyline points="${points.map((q, i) => `${x(i).toFixed(1)},${y(q.value).toFixed(1)}`).join(' ')}"/>
    ${dots ? points.map((q, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(q.value).toFixed(1)}" r="4"/>`).join('') : ''}<circle class="cur" r="6.5"/></svg>`;
  let at;
  const show = (i) => {
    at = Math.max(0, Math.min(points.length - 1, i));
    const q = points[at], m = match(q.id), others = m.players.filter((o) => o !== id).map((o) => player(o)?.name ?? tr('Removed player'));
    const cur = box.querySelector('.cur'), hair = box.querySelector('.hair');
    cur.setAttribute('cx', x(at)); cur.setAttribute('cy', y(q.value)); hair.setAttribute('x1', x(at)); hair.setAttribute('x2', x(at));
    const strong = document.createElement('b');
    strong.textContent = figure(q.value, g);
    $('#trendread').replaceChildren(strong, ` ${others.length ? tr('on {day}, against {names}', { day: day(q.at), names: others.join(', ') }) : tr('on {day}, solo practice', { day: day(q.at) })}`);
  };
  const near = (e) => show(Math.round(((e.clientX - box.getBoundingClientRect().left - left) / (w - left - right)) * (points.length - 1)));
  box.onpointermove = near; box.onpointerdown = near;
  box.onkeydown = (e) => { const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (move) { e.preventDefault(); show(at + move); } };
  show(points.length - 1);
}
addEventListener('resize', drawTrend);

function readMap(target) {
  const seg = target.closest?.('.map [data-c]');
  if (!seg) return;
  $('.map .sel')?.classList.remove('sel');
  document.querySelectorAll(`.map [data-c="${seg.dataset.c}"]`).forEach((x) => { x.classList.add('sel'); if (x.tagName === 'path') x.parentNode.append(x); });
  $('#mapread').textContent = seg.dataset.t;
}

/* ---------- drawing ---------- */
const routes = [[/^new$/, newMatch], [/^players$/, players], [/^compare$/, compare], [/^player-([a-z0-9]+)$/, profile], [/^play-([a-z0-9]+)$/, play], [/^result-([a-z0-9]+)$/, result]];
function render() {
  setLang(setup().lang ?? 'de');
  document.documentElement.lang = lang;
  const hash = location.hash.slice(1);
  const focus = document.activeElement?.id;
  const typed = $('#newname')?.value;
  let html = null;
  for (const [re, fn] of routes) { const hit = re.exec(hash); if (hit) { html = fn(hit[1]); break; } }
  app.innerHTML = html ?? home();
  for (const slot of app.querySelectorAll('[data-board]')) slot.replaceWith(boardPicture(slot.dataset.board));
  drawTrend();
  if (typed && $('#newname')) $('#newname').value = typed;
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => { mult = 1; pins = []; aim = null; notice = ''; if (dlg.open) dlg.close(); const f = $('#newname'); if (f) f.value = ''; render(); window.scrollTo(0, 0); });
window.addEventListener('storage', (e) => { if (e.key === store.KEY) { ({ data, problem } = store.load(storage)); render(); } });

/* ---------- tapping the dartboard ---------- */
// Press to aim, slide to adjust, lift to score. Sliding off the board cancels.
let aim = null;
const LOUPE = 150, ZOOM = 2.2;
const tip = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tip', hidden: true, innerHTML: '<b></b><canvas></canvas>' }));
const loupe = tip.querySelector('canvas');
const onBoard = (x, y) => new DOMPoint(x, y).matrixTransform($('#dartboard').getScreenCTM().inverse());
function aimAt(x, y) {
  const seg = document.elementFromPoint(x, y)?.closest('#dartboard [data-s]') ?? null;
  const lit = seg && $(`#dartboard [data-lit="${seg.dataset.k}"]`);
  $('#dartboard .aim')?.classList.remove('aim');
  lit?.classList.add('aim');
  aim.code = seg?.dataset.s ?? null;
  tip.hidden = !aim.code;
  if (!aim.code) return;
  tip.querySelector('b').textContent = dartName(aim.code);
  loupe.hidden = !aim.touch;
  if (aim.touch) { // a finger hides the board, so show what is under it
    const dpr = Math.min(3, devicePixelRatio || 1), p = onBoard(x, y);
    if (loupe.width !== LOUPE * dpr) loupe.width = loupe.height = LOUPE * dpr;
    magnify(loupe, match(aim.match).game === 'cricket' ? 'cricket' : 'plain', p.x, p.y, $('#dartboard').getScreenCTM().a * ZOOM * dpr, lit);
  }
  const w = tip.offsetWidth, h = tip.offsetHeight, above = y - h - 44;
  // Above the finger; beside it when there is no room above.
  const left = above >= 4 ? x - w / 2 : x > innerWidth / 2 ? x - w - 60 : x + 60;
  tip.style.left = `${Math.min(innerWidth - w - 6, Math.max(6, left))}px`;
  tip.style.top = `${Math.max(4, above)}px`;
}
const stopAim = () => { aim = null; tip.hidden = true; $('#dartboard .aim')?.classList.remove('aim'); };
document.addEventListener('pointerdown', (e) => {
  if (aim) return stopAim(); // a second finger cancels
  if (e.button || !e.target.closest('#dartboard')) return;
  aim = { id: e.pointerId, code: null, touch: e.pointerType !== 'mouse', match: location.hash.replace(/^#play-/, '') };
  aimAt(e.clientX, e.clientY);
});
document.addEventListener('pointermove', (e) => { if (aim?.id === e.pointerId) aimAt(e.clientX, e.clientY); });
document.addEventListener('pointercancel', stopAim);
document.addEventListener('pointerup', (e) => {
  if (aim?.id !== e.pointerId) return;
  aimAt(e.clientX, e.clientY);
  const { code } = aim, at = onBoard(e.clientX, e.clientY);
  stopAim();
  if (code) throwDart(code, settle(at.x, at.y, code));
});

/* ---------- dialogs ---------- */
function ask({ title, text = '', body = '', yes, onYes, no = tr('Cancel') }) {
  dlg.innerHTML = `<form method="dialog"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}${body}<div class="btns">${yes ? `<button class="go" value="yes">${yes}</button>` : ''}<button value="no" ${yes ? 'type="button" data-close' : ''}>${no}</button></div></form>`;
  dlg.querySelector('form').onsubmit = (e) => { e.preventDefault(); if (!yes || onYes() !== false) dlg.close(); };
  const close = dlg.querySelector('[data-close]');
  if (close) close.onclick = () => dlg.close();
  dlg.showModal();
}

/* ---------- actions ---------- */
function throwDart(code, pin = null) {
  const id = location.hash.replace(/^#play-/, '');
  const m = match(id);
  if (!m || replay(m).winner !== null) return;
  m.darts.push(code);
  pins.push(pin);
  mult = 1;
  const r = replay(m);
  if (!r.leg.turn.length) pins = [];
  if (r.winner !== null) m.finishedAt = Date.now();
  persist();
  const next = r.winner !== null ? tr('{name} wins', { name: player(m.players[r.winner])?.name }) : r.leg.turn.length ? dartName(code)
    : (r.lastTurn.bust ? tr('Bust. ') : '') + tr('{name} to throw, {n}', { name: player(m.players[r.leg.cur])?.name, n: shown(m, r.leg, r.leg.cur) });
  $('#say').textContent = next;
  call(announcement(m, r));
  if (r.winner !== null) { history.replaceState(null, '', `#result-${id}`); render(); window.scrollTo(0, 0); } else render();
}
function startMatch(from) {
  const m = { id: store.newId(), game: from.game, players: [...from.players], legs: from.legs, doubleOut: from.doubleOut, ...(from.game === 'shanghai' ? { rounds: from.rounds ?? 7 } : {}), darts: [], startedAt: Date.now(), finishedAt: null };
  data.matches.push(m);
  persist();
  navigator.storage?.persist?.().catch(() => {});
  call(['start']);
  go(`play-${m.id}`);
}
async function exportData() {
  const text = JSON.stringify(data);
  const d = new Date(), two = (x) => String(x).padStart(2, '0');
  const filename = `dart-scoring-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
  try {
    if (window.claude?.use) {
      const downloads = await window.claude.use('downloads');
      if (!downloads) throw new Error('unavailable');
      await downloads.save({ filename, data: text });
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: filename });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch {
    ask({ title: tr('The file was not saved'), text: tr('You can copy this text instead and save it as a .json file.'), body: `<textarea readonly aria-label="${tr('Backup text')}">${esc(text)}</textarea>`, no: tr('Close') });
  }
}
async function importFile(file) {
  try {
    if (file.size > 2e7) throw new Error('This file is too large to be a backup.');
    let raw;
    try { raw = JSON.parse(await file.text()); } catch { throw new Error('This is not a dart scoring backup.'); }
    const { data: merged, added } = store.merge(data, store.validate(raw));
    const before = data;
    data = merged;
    if (!store.save(storage, data)) { data = before; throw new Error('There is not enough space to save the backup here.'); }
    render();
    ask({ title: tr('Backup restored'), text: added === 1 ? tr('1 match added. What was already here is unchanged.') : tr('{n} matches added. What was already here is unchanged.', { n: added }), no: tr('Close') });
  } catch (e) { ask({ title: tr('Nothing was restored'), text: esc(tr(e.message)), no: tr('Close') }); }
}

const actions = {
  view: (b) => { view[b.dataset.k] = b.dataset.v; render(); },
  game: (b) => setPref({ game: b.dataset.v }),
  rounds: (b) => setPref({ rounds: Number(b.dataset.v) }),
  out: (b) => setPref({ doubleOut: !!b.dataset.v }),
  legs: (b) => setPref({ legs: Math.min(50, Math.max(1, setup().legs + Number(b.dataset.v))) }),
  pick: (b) => {
    const { players: lineup } = setup(), id = b.dataset.id;
    notice = '';
    if (!lineup.includes(id) && lineup.length < 8) setPref({ players: [...lineup, id] });
  },
  unpick: (b) => {
    const id = b.dataset.id;
    notice = '';
    keepSetup({ players: setup().players.filter((x) => x !== id) });
    // A name typed here by mistake should not linger in the player list.
    if (typedHere.has(id) && !data.matches.some((m) => m.players.includes(id))) data.players = data.players.filter((p) => p.id !== id);
    persist();
    render();
  },
  lang: (b) => setPref({ lang: b.dataset.v }),
  voice: () => { const voice = !setup().voice; hush(); setPref({ voice }); call(['start']); },
  caller: (b) => { hush(); setPref(b.dataset.v ? { voice: true, caller: b.dataset.v } : { voice: false }); call(['start']); },
  input: (b) => { mult = 1; setPref({ input: b.dataset.v }); },
  shuffle: () => { const a = setup().players; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } setPref({ players: a }); },
  start: () => { const s = setup(); if (!s.players.length) return; keepSetup({ players: [] }); typedHere.clear(); startMatch(s); },
  rematch: (b) => { const m = match(b.dataset.id); startMatch({ ...m, players: [...m.players.slice(1), m.players[0]] }); },
  mult: (b) => { const v = Number(b.dataset.v); mult = mult === v ? 1 : v; render(); },
  dart: (b) => throwDart('SDT'[mult - 1] + b.dataset.n),
  throw: (b) => throwDart(b.dataset.v),
  undo: () => { const m = match(location.hash.replace(/^#play-/, '')); if (!m?.darts.length) return; const d = m.darts.pop(); mult = 1; hush();
    pins.pop(); persist(); $('#say').textContent = tr('{dart} removed', { dart: dartName(d) }); render(); },
  lineup: (b) => {
    const m = match(b.dataset.id), r = replay(m);
    const rows = m.players.map((id, i) => `<li><span>${name(id)}</span>${canRemove(m, r) && i !== r.winner ? `<button type="button" data-act="takeout" data-id="${m.id}" data-v="${i}" aria-label="${tr('Remove {name} from this match', { name: name(id) })}">${tr('Remove')}</button>` : ''}</li>`).join('');
    ask({ title: tr('Players in this match'), body: `<ul class="rows">${rows}</ul>${canRemove(m, r) ? '' : `<p class="note">${tr('To drop this match, go back and choose Discard.')}</p>`}`, no: tr('Close') });
  },
  takeout: (b) => {
    const m = match(b.dataset.id), i = Number(b.dataset.v), id = m.players[i];
    const now = replay(m), next = { ...m, ...withoutPlayer(m, i) }, then = replay(next);
    const threw = now.throwers.some(([p]) => p === i);
    const rest = m.players.map((_, j) => j).filter((j) => j !== i);
    const notes = [threw ? tr('Their darts in this match are deleted, and this cannot be undone.') : tr('They have not thrown yet, so nothing else changes.')];
    if (now.legsWon[i]) notes.push(now.legsWon[i] === 1 ? tr('The leg they won is dropped.') : tr('The legs they won are dropped.'));
    if (rest.some((j, k) => now.legsWon[j] > then.legsWon[k])) notes.push(tr('A leg that was only won because of them is dropped too.'));
    else if (m.game === 'cricket' && rest.some((j, k) => now.leg.score[j] !== then.leg.score[k]) && then.winner === now.winner) notes.push(tr('Cricket points that only counted because of them are taken off.'));
    if (threw && (m.game === 'elimination' || m.game === 'killer')) notes.push(tr('The scores are worked out again without them, so they can change.'));
    if (then.winner !== null && now.winner === null) notes.push(tr('{name} then wins the match.', { name: name(next.players[then.winner]) }));
    if (next.players.length === 1) notes.push(tr('Only one player is left, so the match becomes solo practice.'));
    ask({
      title: tr('Remove {name} from this match?', { name: name(id) }), text: `${notes.join(' ')} ${tr('{name} stays in your player list.', { name: name(id) })}`, yes: tr('Remove from match'),
      onYes: () => {
        Object.assign(m, { players: next.players, darts: next.darts, starts: next.starts });
        if (then.winner === null) m.finishedAt = null; else m.finishedAt ??= Date.now();
        pins = []; mult = 1;
        persist();
        history.replaceState(null, '', `#${then.winner === null ? 'play' : 'result'}-${m.id}`);
        render();
      },
    });
  },
  reopen: (b) => { const m = match(b.dataset.id); m.darts.pop(); m.finishedAt = null; persist(); history.replaceState(null, '', `#play-${m.id}`); render(); },
  discard: (b) => ask({
    title: match(b.dataset.id)?.finishedAt ? tr('Delete this match?') : tr('Discard this match?'), text: tr("It will be gone for good, and it will not count in anyone's statistics."), yes: tr('Delete match'), no: tr('Keep it'),
    onYes: () => { data.matches = data.matches.filter((m) => m.id !== b.dataset.id); persist(); go('home'); },
  }),
  rename: (b) => {
    const p = player(b.dataset.id);
    ask({
      title: tr('Rename player'), body: `<input type="text" id="rename" maxlength="20" aria-label="${tr('New name')}" value="${esc(p.name)}"><p class="note" id="renote" role="alert"></p>`, yes: tr('Save name'),
      onYes: () => {
        const v = $('#rename').value.trim(), clash = v && store.findByName(data, v);
        if (!v || (clash && clash !== p)) { $('#renote').textContent = v ? tr('That name is already used, now or by a removed player.') : tr('Type a name first.'); return false; }
        p.name = v; persist(); render(); return true;
      },
    });
  },
  wipe: (b) => {
    const id = b.dataset.id, n = statsOf(id).filter((m) => m.finishedAt).length, open = statsOf(id).some((m) => !m.finishedAt);
    ask({
      title: tr("Delete {name}'s statistics?", { name: name(id) }),
      text: [
        !n ? tr('{name} starts again from zero.', { name: name(id) }) : n === 1 ? tr('{name} starts again from zero: 1 finished match will no longer count for them.', { name: name(id) })
          : tr('{name} starts again from zero: {n} finished matches will no longer count for them.', { name: name(id), n }),
        open ? tr('Their unfinished match will not count either.') : '',
        tr('This cannot be undone. Everyone else keeps their statistics, so matches against {name} stay in their history.', { name: name(id) }),
      ].filter(Boolean).join(' '),
      yes: tr('Delete statistics'), no: tr('Keep them'),
      onYes: () => { store.clearStats(data, id); persist(); render(); window.scrollTo(0, 0); },
    });
  },
  remove: (b) => {
    const id = b.dataset.id, has = statsOf(id).length > 0;
    ask({
      title: tr('Remove {name}?', { name: name(id) }), text: tr('They leave the player list, but old matches keep their name.') + (has ? ` ${tr('Unless you also delete their statistics, adding the same name again brings them back.')}` : ''),
      body: has ? `<label class="check"><input type="checkbox" id="alsostats"> ${tr('Also delete their statistics for good')}</label>` : '', yes: tr('Remove player'),
      onYes: () => { if ($('#alsostats')?.checked) store.clearStats(data, id); player(id).removed = true; persist(); go('players'); },
    });
  },
  export: exportData,
  import: () => $('#file').click(),
};

document.addEventListener('click', (e) => {
  if (setup().voice) wake();
  readMap(e.target);
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.go) go(b.dataset.go);
  else if (b.dataset.act) actions[b.dataset.act](b);
});
document.addEventListener('change', (e) => { if (e.target.id === 'file' && e.target.files[0]) importFile(e.target.files[0]); });
app.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#newname'), v = input.value.trim();
  if (!v) return;
  const forMatch = !!e.target.dataset.pick, lineup = setup().players;
  let p = store.findByName(data, v);
  if (forMatch && p && lineup.includes(p.id)) { notice = tr('{name} is already in this match.', { name: p.name }); return render(); }
  if (forMatch && lineup.length >= 8) { notice = tr('A match can have up to 8 players.'); return render(); }
  if (!forMatch && p && !p.removed) { notice = tr('{name} is already on the list.', { name: p.name }); return render(); }
  if (p) {
    const has = statsOf(p.id).some((m) => m.finishedAt);
    notice = !has ? '' : p.removed ? tr('{name} is back, with their old statistics.', { name: p.name }) : tr('{name} is a saved player, so this match adds to their statistics.', { name: p.name });
    p.removed = false;
  } else {
    p = { id: store.newId(), name: v, removed: false };
    data.players.push(p);
    notice = '';
    if (forMatch) typedHere.add(p.id);
  }
  input.value = '';
  if (forMatch) keepSetup({ players: [...lineup, p.id] });
  persist();
  render();
});

if (!window.claude && new URLSearchParams(location.search).has('v')) history.replaceState(null, '', location.pathname + location.hash); // added by sw.js to load an update
render();
// Works offline once installed. Preview frames do not allow this, and that is fine.
if ('serviceWorker' in navigator && !window.claude) {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // The home screen app can stay open for days, so look for an update whenever it comes back into view.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
