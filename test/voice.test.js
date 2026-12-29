import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { replay } from '../web/engine.js';
import { announcement, pick, unpack } from '../web/voice.js';

const said = (game, darts, more = {}) => {
  const m = { game, players: ['Alex', 'Sam'], legs: 1, doubleOut: true, ...more, darts: darts.trim().split(/ +/) };
  return announcement(m, replay(m)).join(' ');
};
const X = ' M M M ';

test('which clips are played', () => {
  assert.equal(said('501', 'T20'), 'T20');
  assert.equal(said('501', 'T20 S5'), 'n5');
  assert.equal(said('501', 'M'), 'miss');
  assert.equal(said('501', 'T20 T20 T20'), 'T20 n180');
  assert.equal(said('501', 'T20 S25 M'), 'miss n85');
  assert.equal(said('501', X), 'allmiss');
  assert.equal(said('301', `T20 T20 T20${X}`), 'allmiss left121');
  assert.equal(said('301', `T20 T20 T20${X}T20 T20`), 'T20 bust');
  const out = `T20 T20 T20${X}T20 T7 D20`;
  assert.equal(said('301', out), 'D20 match');
  assert.equal(said('301', out, { legs: 2 }), 'D20 leg');
  assert.equal(said('cricket', 'T20 S20 M'), 'miss n20');
  assert.equal(said('cricket', 'S20 M S3'), 'n3');
  assert.equal(said('cricket', 'S1 M S3'), 'n3 nohit');
  assert.equal(said('elimination', 'S20 S20 S20 T20 M M'), 'miss n60 reset');
  assert.equal(said('shanghai', 'S5 D5 M'), 'miss zero');
  assert.equal(said('shanghai', 'S1 D1 T1'), 'T1 shanghai match');
  assert.equal(said('halve', `S20 M M${X}${X}`), 'allmiss halved');
  assert.equal(said('clock', 'S1 S2 M'), 'miss aim1');
  assert.equal(said('clock', 'S5 S7 D25'), 'D25 nohit aim1');
  assert.equal(said('killer', 'S5'), 'n5 yours');
  assert.equal(said('killer', 'S5 S5'), 'n5 again');
  assert.equal(said('killer', 'S5 S9 D5 D9 M'), 'miss killer lives2');
  assert.equal(said('killer', 'S5 S9 S12 D5 D9 D9 M M M M M M D9 M M', { players: ['Alex', 'Sam', 'Kim'] }), 'miss out');
});

const packs = Object.fromEntries(['de-f', 'de-m', 'en-f', 'en-m'].map((l) => { const b = fs.readFileSync(new URL(`../web/voice-${l}.bin`, import.meta.url)); return [l, unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))]; }));

test('the lists fit the files, and both languages of a voice have the same clips', () => {
  for (const v of ['f', 'm']) assert.deepEqual(Object.keys(packs[`de-${v}`].list), Object.keys(packs[`en-${v}`].list));
  for (const p of Object.values(packs)) {
    assert.equal(p.base + Object.values(p.list).reduce((n, x) => n + x[1], 0), p.buffer.byteLength);
    for (const [at] of Object.values(p.list)) assert.equal(new Uint8Array(p.buffer, p.base + at, 1)[0], 0xff);
  }
});

test('there is a clip for everything the caller can say', () => {
  const darts = ['M', 'S25', 'D25', ...['S', 'D', 'T'].flatMap((x) => Array.from({ length: 20 }, (_, i) => `${x}${i + 1}`))];
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const game of ['501', '301', 'cricket', 'elimination', 'shanghai', 'clock', 'killer', 'halve']) {
    for (let k = 0; k < 40; k++) {
      const m = { game, players: ['a', 'b', 'c'], legs: 2, doubleOut: k % 2 === 0, darts: [] };
      for (let i = 0; i < 90; i++) {
        const five = ['D1', 'D2', 'D3', 'S1', 'S2', 'S3'];
        m.darts.push(game === 'killer' ? five[Math.floor(random() * 6)] : darts[Math.floor(random() * darts.length)]);
        const r = replay(m);
        for (const name of announcement(m, r)) for (const v of ['de-f', 'de-m']) assert.ok(pick(name, packs[v].list), `${game}, ${v}: no clip for ${name}`);
        if (r.winner !== null) break;
      }
    }
  }
  for (const l of Object.values(packs)) for (let n = 1; n <= 180; n++) assert.ok(pick(`n${n}`, l.list) && l.list[`left${n}`]);
});

test('lines with several versions do not repeat soon', () => {
  let last = [];
  for (let i = 0; i < 200; i++) { const one = pick('miss', packs['de-f'].list); assert.ok(!last.includes(one)); last = [...last, one].slice(-8); }
});
