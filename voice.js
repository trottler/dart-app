// Spoken scores, with the voice built into the phone or browser. Nothing is downloaded or sent by the app.
import { finishes, isX01, clockTarget, replay } from './engine.js';
import { lang, tr } from './lang.js';

const count = (n, one, many) => (n === 1 ? tr(one) : tr(many, { n }));

/** What the caller says after the latest dart, or '' while the turn goes on. r: the match replayed. */
export function announcement(m, r, name) {
  const t = r.lastTurn;
  if (!t || r.leg.turn.length) return '';
  const who = (i) => name(m.players[i]), say = [];
  if (t.wonLeg) {
    if (t.shanghai) say.push('Shanghai!');
    if (r.winner === null) say.push(tr('{name} won leg {n}', { name: who(t.winner), n: r.legNumber - 1 }));
    else say.push(tr(m.players.length > 1 ? '{name} wins' : '{name} finished', { name: who(t.winner) }));
    return sentences(say);
  }
  if (t.again) return tr('Throw again');
  if (t.number) return `${who(t.player)}, ${t.number}`;
  const start = replay({ ...m, darts: m.darts.slice(0, -t.darts.length) }); // as it was before this turn
  const marks = r.stats[t.player].marks - start.stats[t.player].marks;
  if (t.bust) say.push(tr('Bust'));
  else if (t.halved) say.push(tr('halved, {n} left', { n: t.left }));
  else if (m.game === 'cricket') {
    say.push(marks ? count(marks, '1 hit', '{n} hits') : tr('No hit'));
    if (t.total) say.push(count(t.total, '1 point', '{n} points'));
  } else if (m.game === 'clock') say.push(t.total ? count(t.total, '1 hit', '{n} hits') : tr('No hit'));
  else if (m.game !== 'killer') say.push(t.total ? String(t.total) : tr('No score'));
  for (const i of new Set(t.hurt)) {
    if (m.game === 'elimination') say.push(tr('{name} is back to 0', { name: who(i) }));
    else say.push(r.leg.lives[i] ? tr('{name} has {n} left', { name: who(i), n: count(r.leg.lives[i], '1 life', '{n} lives') }) : tr('{name} is out', { name: who(i) }));
  }
  if (m.game === 'killer') {
    if (r.leg.killer[t.player] && !start.leg.killer[t.player]) say.unshift(tr('{name} is a killer', { name: who(t.player) }));
    if (!say.length) say.push(tr('No hit'));
  }
  const next = r.leg.cur, left = r.leg.score[next];
  if (isX01(m.game) && finishes(left, 3, m.doubleOut, 1).length) say.push(`${who(next)}, ${tr('{n} left', { n: left })}`);
  if (m.game === 'clock') { const x = clockTarget(left); say.push(`${who(next)}, ${x === 25 ? 'Bull' : x}`); }
  return sentences(say);
}
const sentences = (list) => list.map((x) => (/[.!?]$/.test(x) ? x : `${x}.`)).join(' ');

const synth = globalThis.speechSynthesis && globalThis.SpeechSynthesisUtterance ? globalThis.speechSynthesis : null;
export const canSpeak = !!synth;
let current = null, timer = 0; // some browsers drop an utterance nobody holds on to
export function hush() { clearTimeout(timer); if (synth?.speaking || synth?.pending) synth.cancel(); }
/** Says the text, cutting off whatever is still being said. */
export function speak(text) {
  if (!synth || !text) return;
  const busy = synth.speaking || synth.pending;
  hush();
  const go = () => {
    current = new SpeechSynthesisUtterance(text);
    current.lang = lang === 'de' ? 'de-DE' : 'en-GB';
    synth.resume(); // can be left paused after the phone was locked
    synth.speak(current);
  };
  if (busy) timer = setTimeout(go, 80); // straight after cancel, some browsers swallow the next text
  else go(); // at once, because iPhones only allow the first text during a tap
}
