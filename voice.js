// The caller: recorded clips played after each dart. The clips and how they were made: tools/voice.
import { finishes, isX01, clockTarget, replay } from './engine.js';

/**
 * The clips to play after the latest dart, in order. r: the match replayed.
 * 'miss', 'allmiss', 'bust', 'leg' and 'match' exist in several versions, see pick().
 */
export function announcement(m, r) {
  const t = r.lastTurn, code = m.darts[m.darts.length - 1];
  const dart = code === 'M' ? 'miss' : code === 'D25' ? code : code[0] === 'S' ? `n${code.slice(1)}` : code;
  if (!t || r.leg.turn.length) return [dart]; // the turn goes on
  if (t.wonLeg) return [dart, ...(t.shanghai ? ['shanghai'] : []), r.winner === null ? 'leg' : 'match'];
  if (t.again) return [dart, 'again'];
  if (t.number) return [dart, 'yours'];
  const start = replay({ ...m, darts: m.darts.slice(0, -t.darts.length) }); // as it was before this turn
  const allMissed = t.darts.length === 3 && t.darts.every((d) => d === 'M');
  const say = [allMissed ? 'allmiss' : dart];
  if (t.bust) say.push('bust');
  else if (t.halved) say.push('halved');
  else if (m.game === 'cricket' || m.game === 'clock') {
    if (m.game === 'cricket' && t.total) say.push(`n${t.total}`);
    else if (!allMissed && r.stats[t.player].marks === start.stats[t.player].marks) say.push('nohit');
  } else if (m.game !== 'killer') {
    if (t.total) say.push(`n${t.total}`);
    else if (!allMissed) say.push('zero');
  }
  if (m.game === 'elimination' && t.hurt.length) say.push('reset');
  if (m.game === 'killer') {
    if (r.leg.killer[t.player] && !start.leg.killer[t.player]) say.push('killer');
    for (const i of new Set(t.hurt)) say.push(r.leg.lives[i] ? `lives${r.leg.lives[i]}` : 'out');
  }
  const left = r.leg.score[r.leg.cur];
  if (isX01(m.game) && finishes(left, 3, m.doubleOut, 1).length) say.push(`left${left}`); // for the next player
  if (m.game === 'clock') say.push(`aim${clockTarget(left)}`);
  return say;
}

/** A clip file: the length of the list (4 bytes), the list { name: [start, length] } as JSON, then the clips as MP3. */
export function unpack(buffer) {
  const size = new DataView(buffer).getUint32(0, true);
  return { list: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size))), buffer, base: 4 + size };
}

const recent = [];
/** The clip itself, or one of its versions (name#1, name#2 ...), leaving out those heard lately. */
export function pick(name, list, random = Math.random) {
  if (list[name]) return name;
  const all = Object.keys(list).filter((k) => k.startsWith(`${name}#`));
  const used = recent.filter((k) => all.includes(k)).slice(-Math.floor(all.length / 2));
  const fresh = all.filter((k) => !used.includes(k));
  const one = fresh[Math.floor(random() * fresh.length)];
  if (one) { recent.push(one); if (recent.length > 60) recent.shift(); }
  return one;
}

const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
export const canSpeak = !!Audio;
const packs = {}, playing = new Set();
let audio = null, turn = 0;

/** Fetches the clips of a language and a caller ('f' or 'm'), once. A failed try can be repeated. */
export function prepare(lang, caller) {
  const id = `${lang}-${caller}`;
  packs[id] ??= fetch(`voice-${id}.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(unpack).catch(() => { delete packs[id]; return null; });
  return packs[id];
}
/** Phones only allow sound that a tap has started, so every tap calls this. */
export function wake() {
  if (!Audio) return;
  audio ??= new Audio();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
export function hush() { turn++; for (const s of playing) s.stop(); playing.clear(); }
/** Plays the clips one after the other, cutting off whatever is still being said. */
export async function speak(names, lang, caller) {
  if (!Audio) return;
  hush();
  wake();
  const mine = turn, pack = await prepare(lang, caller);
  if (!pack) return;
  const clips = await Promise.all(names.map((n) => pick(n, pack.list)).filter(Boolean).map((n) => {
    const [at, length] = pack.list[n];
    return audio.decodeAudioData(pack.buffer.slice(pack.base + at, pack.base + at + length)).catch(() => null);
  }));
  if (mine !== turn) return; // the next dart came in the meantime
  let when = audio.currentTime + 0.02;
  for (const clip of clips) {
    if (!clip) continue;
    const s = audio.createBufferSource();
    s.buffer = clip;
    s.connect(audio.destination);
    s.onended = () => playing.delete(s);
    s.start(when);
    playing.add(s);
    when += clip.duration + 0.25;
  }
}
