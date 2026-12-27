import test from 'node:test';
import assert from 'node:assert/strict';
import { empty, validate, merge, load, save, KEY, counted, clearStats } from '../web/store.js';

const mem = () => { const d = {}; return { d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const sample = () => ({
  ...empty(), players: [{ id: 'aaaa', name: 'Alex', removed: false }, { id: 'bbbb', name: 'Sam', removed: false }],
  matches: [{ id: 'mmmm', game: '501', players: ['aaaa', 'bbbb'], legs: 1, doubleOut: true, darts: ['T20'], startedAt: 1, finishedAt: null }],
});

test('save and load round trip', () => {
  const s = mem();
  assert.ok(save(s, sample()));
  assert.deepEqual(load(s).data, sample());
});

test('damaged data is kept aside', () => {
  const s = mem();
  s.d[KEY] = '{broken';
  assert.equal(load(s).problem, 'damaged');
  assert.ok(Object.entries(s.d).some(([k, v]) => k.includes('damaged') && v === '{broken'));
});

test('bad backups are refused', () => {
  assert.throws(() => validate({}));
  const b = sample(); b.matches[0].darts = ['T25'];
  assert.throws(() => validate(b));
  const c = sample(); c.matches[0].players = ['aaaa', 'zzzz'];
  assert.throws(() => validate(c));
});

test('merge matches players by name and is repeatable', () => {
  const here = { ...empty(), players: [{ id: 'cccc', name: 'alex', removed: false }] };
  const once = merge(here, sample());
  assert.equal(once.added, 1);
  assert.deepEqual(once.data.players.map((p) => p.id), ['cccc', 'bbbb']);
  assert.deepEqual(once.data.matches[0].players, ['cccc', 'bbbb']);
  const twice = merge(once.data, sample());
  assert.equal(twice.added, 0);
  assert.deepEqual(twice.data, once.data);
});

test('merge takes the further-along copy of a match', () => {
  const later = sample(); later.matches[0].darts = ['T20', 'S5'];
  assert.equal(merge(sample(), later).data.matches[0].darts.length, 2);
  assert.equal(merge(later, sample()).data.matches[0].darts.length, 2);
});

const history = () => ({
  ...sample(), matches: [
    { id: 'old1', game: '501', players: ['aaaa', 'bbbb'], legs: 1, doubleOut: true, darts: [], startedAt: 10, finishedAt: 20 },
    { id: 'solo', game: '501', players: ['aaaa'], legs: 1, doubleOut: true, darts: [], startedAt: 30, finishedAt: 40 },
    { id: 'open', game: '501', players: ['aaaa', 'bbbb'], legs: 1, doubleOut: true, darts: [], startedAt: 50, finishedAt: null },
  ],
});

test('deleting statistics: from zero for one player, unchanged for the others', () => {
  const d = history();
  clearStats(d, 'aaaa', 100);
  assert.equal(counted(d, 'aaaa').length, 0);
  assert.deepEqual(counted(d, 'bbbb').map((m) => m.id), ['old1', 'open']);
  assert.deepEqual(d.matches.map((m) => m.id), ['old1', 'open'], 'only solo practice is dropped');
  d.matches.push({ ...d.matches[0], id: 'new1', startedAt: 200, finishedAt: 210 });
  assert.deepEqual(counted(d, 'aaaa').map((m) => m.id), ['new1']);
  assert.equal(validate(JSON.parse(JSON.stringify(d))).players[0].clearedAt, 100, 'kept in backups');
});

test('an old backup does not bring deleted statistics back', () => {
  const d = history();
  clearStats(d, 'aaaa', 100);
  const { data } = merge(d, validate(history()));
  assert.equal(counted(data, 'aaaa').length, 0);
  assert.equal(counted(data, 'bbbb').length, 2);
  const moved = merge(empty(), validate(d)).data;
  assert.equal(counted(moved, 'aaaa').length, 0);
});

test('the new games survive a backup, and Shanghai keeps its rounds', () => {
  const d = sample();
  d.matches = ['elimination', 'shanghai', 'clock', 'killer', 'halve'].map((game) => ({ ...d.matches[0], id: `m${game}`, game, ...(game === 'shanghai' ? { rounds: 20 } : {}) }));
  assert.deepEqual(validate(JSON.parse(JSON.stringify(d))).matches, d.matches);
  d.matches[3].players = ['aaaa'];
  assert.throws(() => validate(d), 'Killer needs two');
});
