import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES } from '../web/engine.js';
import { tr, setLang, german, lang } from '../web/lang.js';

const read = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');
const holes = (s) => [...s.matchAll(/\{\w+\}/g)].map(String).sort();

test('every text in the app has a German version with the same placeholders', () => {
  const texts = new Set(Object.values(GAMES));
  for (const f of ['app.js', 'board.js', 'voice.js']) {
    const src = read(f);
    for (const m of src.matchAll(/\btr\((?:[^'"()]*\? )?(?:'([^']+)'|"([^"]+)")/g)) texts.add(m[1] ?? m[2]);
    for (const m of src.matchAll(/\['([^']+)', \((?:s)?\) =>/g)) texts.add(m[1]); // statistics rows
  }
  for (const m of read('voice.js').matchAll(/'(1 [a-z]+|\{n(?:ame)?\} [a-z][^']*)'/g)) texts.add(m[1]);
  for (const f of ['app.js', 'store.js']) for (const m of read(f).matchAll(/new Error\('([A-Z][^']+)'\)/g)) texts.add(m[1]);
  assert.ok(texts.size > 120, `only found ${texts.size} texts`);
  for (const x of texts) {
    assert.ok(german(x) !== undefined, `not translated: ${x}`);
    assert.deepEqual(holes(german(x)), holes(x), x);
  }
});

test('translation and starting language', () => {
  assert.equal(lang, 'de');
  setLang('en');
  assert.equal(tr('{name} wins', { name: '{name} $&' }), '{name} $& wins');
  setLang('de');
  assert.equal(tr('{name} wins', { name: 'Kim' }), 'Kim gewinnt');
  assert.equal(tr('no such text'), 'no such text');
});
