import test from 'node:test';
import assert from 'node:assert/strict';
import { replay } from '../web/engine.js';
import { setLang } from '../web/lang.js';
import { announcement } from '../web/voice.js';

const said = (game, darts, more = {}) => {
  const m = { game, players: ['Alex', 'Sam'], legs: 1, doubleOut: true, ...more, darts: darts.trim().split(/ +/) };
  return announcement(m, replay(m), (x) => x);
};
const X = ' M M M ';

test('what the caller says, in English', () => {
  setLang('en');
  assert.equal(said('501', 'T20 T20'), '');
  assert.equal(said('501', 'T20 T20 T20'), '180.');
  assert.equal(said('501', X), 'No score.');
  assert.equal(said('301', `T20 T20 T20${X}`), 'No score. Alex, 121 left.');
  assert.equal(said('301', `T20 T20 T20${X}T20 T20`), 'Bust.');
  const out = `T20 T20 T20${X}T20 T7 D20`;
  assert.equal(said('301', out), 'Alex wins.');
  assert.equal(said('301', out, { legs: 2 }), 'Alex won leg 1.');
  assert.equal(said('301', 'T20 T20 T20 T20 T7 D20', { players: ['Alex'] }), 'Alex finished.');
  assert.equal(said('cricket', 'T20 S20 M'), '4 hits. 20 points.');
  assert.equal(said('cricket', 'S20 M S3'), '1 hit.');
  assert.equal(said('cricket', X), 'No hit.');
  assert.equal(said('elimination', 'S20 S20 S20 T20 M M'), '60. Alex is back to 0.');
  assert.equal(said('shanghai', 'S1 D1 M'), '3.');
  assert.equal(said('shanghai', 'S1 D1 T1'), 'Shanghai! Alex wins.');
  assert.equal(said('halve', `S20 M M${X}${X}`), 'halved, 10 left.');
  assert.equal(said('clock', 'S1 S2 M'), '2 hits. Sam, 1.');
  assert.equal(said('killer', 'S5'), 'Alex, 5');
  assert.equal(said('killer', 'S5 S5'), 'Throw again');
  assert.equal(said('killer', 'S5 S9 D5 D9 M'), 'Alex is a killer. Sam has 2 lives left.');
  assert.equal(said('killer', `S5 S9${X}`), 'No hit.');
  assert.equal(said('killer', 'S5 S9 S12 D5 D9 D9 M M M M M M D9', { players: ['Alex', 'Sam', 'Kim'] }), '');
  assert.equal(said('killer', 'S5 S9 S12 D5 D9 D9 M M M M M M D9 M M', { players: ['Alex', 'Sam', 'Kim'] }), 'Sam is out.');
});

test('what the caller says, in German', () => {
  setLang('de');
  assert.equal(said('301', `T20 T20 T20${X}`), 'Keine Punkte. Alex, noch 121.');
  assert.equal(said('killer', 'S5 S9 D5 D9 D9'), 'Alex ist Killer. Sam hat noch ein Leben.');
});
