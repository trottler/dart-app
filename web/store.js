// Data kept on this device: players, matches and the last match settings.
import { GAMES, minPlayers, parseDart } from './engine.js';

export const KEY = 'dart-scoring.v1';
export const empty = () => ({ version: 1, players: [], matches: [], prefs: {} });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const findByName = (data, name) => data.players.find((p) => same(p.name, name));

const isId = (x) => typeof x === 'string' && /^[a-z0-9]{4,40}$/.test(x);

/** Returns clean data, or throws if this isn't one of our files. */
export function validate(raw) {
  if (!raw || raw.version !== 1 || !Array.isArray(raw.players) || !Array.isArray(raw.matches)) {
    throw new Error('This is not a dart scoring backup.');
  }
  const players = raw.players.map((p) => {
    if (!isId(p?.id) || typeof p.name !== 'string' || !p.name.trim()) throw new Error('The backup has a damaged player.');
    return { id: p.id, name: p.name.trim().slice(0, 20), removed: !!p.removed, ...(Number.isFinite(p.clearedAt) ? { clearedAt: p.clearedAt } : {}) };
  });
  const known = new Set(players.map((p) => p.id));
  const matches = raw.matches.map((m) => {
    const ok = isId(m?.id) && Object.hasOwn(GAMES, m.game) && Array.isArray(m.players) && m.players.length >= minPlayers(m.game) &&
      m.players.length <= 8 && new Set(m.players).size === m.players.length && m.players.every((p) => known.has(p)) &&
      Number.isInteger(m.legs) && m.legs >= 1 && m.legs <= 50 && Array.isArray(m.darts) && Number.isFinite(m.startedAt);
    if (!ok) throw new Error('The backup has a damaged match.');
    try { m.darts.forEach(parseDart); } catch { throw new Error('The backup has a damaged match.'); }
    const starts = Array.isArray(m.starts) && m.starts.every((x) => Number.isInteger(x) && x >= 0 && x < m.players.length) ? { starts: [...m.starts] } : {};
    return {
      ...starts, ...(m.game === 'shanghai' ? { rounds: m.rounds === 20 ? 20 : 7 } : {}), id: m.id, game: String(m.game), players: [...m.players], legs: m.legs, doubleOut: !!m.doubleOut, darts: [...m.darts],
      startedAt: m.startedAt, finishedAt: Number.isFinite(m.finishedAt) ? m.finishedAt : null,
    };
  });
  return { version: 1, players, matches, prefs: raw.prefs && typeof raw.prefs === 'object' ? raw.prefs : {} };
}

/** The matches that count for a player: all of theirs, or those begun since their statistics were deleted. */
export const counted = (data, id) => {
  const since = data.players.find((p) => p.id === id)?.clearedAt ?? -Infinity;
  return data.matches.filter((m) => m.players.includes(id) && m.startedAt > since);
};

/**
 * Deletes one player's statistics. Matches against others stay, because they are part of
 * the other players' statistics too, but they no longer count for this player.
 */
export function clearStats(data, id, now = Date.now()) {
  data.matches = data.matches.filter((m) => !(m.finishedAt && m.players.length === 1 && m.players[0] === id));
  data.players.find((p) => p.id === id).clearedAt = now;
}

/** Adds a backup to what is here. Importing the same file twice changes nothing. */
export function merge(data, incoming) {
  const out = structuredClone(data);
  const idMap = new Map();
  for (const p of incoming.players) {
    const mine = out.players.find((x) => x.id === p.id) || findByName(out, p.name);
    if (mine) {
      // Statistics deleted on either device stay deleted, unless that would wipe results this device has.
      if (p.clearedAt && (mine.id === p.id || !data.matches.some((m) => m.players.includes(mine.id)))) mine.clearedAt = Math.max(p.clearedAt, mine.clearedAt ?? 0);
      idMap.set(p.id, mine.id);
    }
    else { out.players.push({ ...p }); idMap.set(p.id, p.id); }
  }
  let added = 0;
  for (const m of incoming.matches) {
    const copy = { ...m, players: m.players.map((id) => idMap.get(id)) };
    if (new Set(copy.players).size !== copy.players.length) continue;
    const at = out.matches.findIndex((x) => x.id === m.id);
    if (at < 0) { out.matches.push(copy); added++; }
    else if (!out.matches[at].finishedAt && (m.finishedAt || m.darts.length > out.matches[at].darts.length)) out.matches[at] = copy;
  }
  return { data: out, added };
}

export function load(storage) {
  let text = null;
  try { text = storage.getItem(KEY); } catch { return { data: empty(), problem: 'unavailable' }; }
  if (!text) return { data: empty(), problem: null };
  try { return { data: validate(JSON.parse(text)), problem: null }; } catch {
    // Never overwrite data we could not read.
    try { storage.setItem(`${KEY}.damaged-${Date.now()}`, text); } catch { /* full */ }
    return { data: empty(), problem: 'damaged' };
  }
}

export function save(storage, data) {
  try { storage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
}
