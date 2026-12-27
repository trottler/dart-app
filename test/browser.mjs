// Plays real matches in a phone-sized browser. Run: node test/browser.mjs <url>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright');
const url = process.argv[2], shots = process.env.SHOTS;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 740 }, acceptDownloads: true });
const p = await ctx.newPage(); p.setDefaultTimeout(5000);
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const settle = () => new Promise((r) => setTimeout(r, 120)); // screens change on hashchange
const shot = async (n) => { await settle(); if (shots) await p.screenshot({ path: `${shots}/${n}.jpg`, type: 'jpeg', quality: 80 }); };
const fits = async (w) => { await settle(); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}: scrolls sideways`); };
const board = process.argv[3] !== 'keys'; // default: tap the dartboard
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const spot = async (pg, code) => { // the middle of a segment, in screen pixels
  const n = Number(code.slice(1)), a = ((ORDER.indexOf(n) * 18 - 90) * Math.PI) / 180;
  const r = n === 25 ? (code[0] === 'D' ? 0 : 28) : { S: 145, T: 111, D: 183 }[code[0]];
  return pg.evaluate(([x, y]) => { const o = new DOMPoint(x, y).matrixTransform(document.querySelector('#dartboard').getScreenCTM()); return [o.x, o.y]; }, [r * Math.cos(a), r * Math.sin(a)]);
};
const dart = async (code, pg = p) => {
  if (code !== 'M' && board) return pg.mouse.click(...(await spot(pg, code)));
  if (code === 'M') return pg.click('#miss');
  if (code === 'S25') return pg.click('#b25');
  if (code === 'D25') return pg.click('#b50');
  if (code[0] !== 'S') await pg.click(code[0] === 'D' ? '#m2' : '#m3');
  await pg.click(`#n${code.slice(1)}`);
};
const darts = async (s) => { for (const c of s.split(' ')) await dart(c); };
const text = (sel) => p.locator(sel).first().innerText();

await p.goto(url); await p.waitForSelector('.hero'); await p.click('#len'); await shot('home-empty'); await fits('home');
await p.click('text=New match');
for (const n of ['Alex', 'Sam']) { await p.fill('#newname', n); await p.click('.add button'); }
await p.fill('#newname', 'alex'); await p.click('.add button');
assert.match(await text('[role=alert]'), /already/);
await p.fill('#newname', '');
await p.click('#g301'); await p.click('#more'); await shot('new'); await fits('new');
await p.click('text=Start match'); await p.waitForSelector('.play'); if (!board) await p.click('#swap');
await darts('T20 T20 T20 S20 S5 S1'); assert.equal(await text('.board .cur strong'), '121');
assert.equal(await p.locator('.fin li').count(), 3); assert.equal(await text('.fin li'), 'T20 25 D18'); await shot('finish'); await fits('finish');
assert.ok(await p.locator('.last').evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector('.pad,.bp').getBoundingClientRect().top + 1), 'finish: turn visible');
assert.ok(await p.locator('.fin ul').evaluate((e) => e.scrollWidth <= e.clientWidth && e.offsetHeight < 40), 'finishes on one line');
await darts('T20'); assert.equal(await text('.fin li'), '25 D18', 'two darts left'); await shot('x01'); await fits('x01');
assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'x01 fits one screen');
await p.click('#undo'); await p.click('#undo'); // back into Sam's turn
assert.equal(await text('.board .cur em'), 'Sam'); await dart('S1');
await p.reload(); await p.waitForSelector('.play'); assert.equal(await text('.board .cur strong'), '121');
await darts('T20 T20'); assert.match(await text('.last'), /bust/i); await shot('bust');
await darts('M M M T20 T7 D20'); assert.match(await text('.last'), /Alex won leg 1/);
assert.equal(await text('.board .cur em'), 'Sam');
await darts('M M M T20 T20 T20 M M M T20 T7 D20');
assert.match(await text('.win h1'), /Alex wins/); await shot('result'); await fits('result');
await p.click('text=Wrong last dart'); assert.equal(await text('.board .cur strong'), '40'); await dart('D20');
assert.match(await text('.win h1'), /Alex wins/);

// Cricket, three players
await p.click('main >> text=Home'); await p.click('text=New match'); await p.click('#gcricket'); await p.click('#less');
assert.equal(await p.locator('.lineup li').count(), 0, 'nobody is in a new match until picked');
// Saved players can be tapped, taken out again, and are only offered while they are not in the match
assert.deepEqual(await p.locator('.saved span').allInnerTexts(), ['Alex', 'Sam']); await shot('saved'); await p.click('.saved >> text=Sam');
assert.deepEqual(await p.locator('.saved span').allInnerTexts(), ['Alex']); assert.match(await text('.lineup li'), /Sam/);
await p.click('.saved >> text=Alex'); assert.equal(await p.locator('.saved').count(), 0); assert.equal(await p.locator('.lineup li').count(), 2);
for (const n of ['Sam', 'Alex']) await p.click(`[aria-label="Remove ${n} from this match"]`); assert.equal(await p.locator('.saved button').count(), 2);
await p.fill('#newname', 'ALEX'); await p.click('.add button'); assert.match(await text('[role=alert]'), /saved player/); await p.fill('#newname', 'Sam'); await p.click('.add button');
for (const n of ['Kim', 'Oops']) { await p.fill('#newname', n); await p.click('.add button'); }
assert.equal(await p.locator('.lineup li').count(), 4); await shot('setup'); await p.click('[aria-label="Remove Oops from this match"]'); assert.equal(await p.locator('.lineup li').count(), 3); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('dart-scoring.v1')).players.length), 3, 'a mistyped name does not linger');
 await p.click('text=Start match');
await p.waitForSelector('.cr'); await darts('T20 T20 S19 S20 D19 M T18 S17 D17 T19'); await shot('cricket'); await fits('cricket');
assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'cricket fits one screen');
// Someone added by accident: Kim leaves, Alex and Sam keep their marks, and it is still Alex's turn
await p.click('text=Edit'); await shot('lineup'); await p.click('dialog [aria-label="Remove Kim from this match"]'); assert.match(await text('dialog'), /cannot be undone/); await shot('takeout');
await p.click('dialog >> text=Cancel'); assert.equal(await p.locator('.ck thead th').count(), 4);
await p.click('text=Edit'); await p.click('dialog [aria-label="Remove Kim from this match"]'); await p.click('dialog >> text=Remove from match');
assert.equal(await p.locator('.ck thead th').count(), 3); assert.equal(await text('.ck thead .cur'), 'Alex'); assert.equal(await text('.turn .hit'), 'T19');
await p.click('[aria-label="Back to home"]'); await shot('home'); assert.equal(await p.locator('text=Resume').count(), 1);

await p.click('text=Players and statistics'); await shot('players');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=export]')]);
const file = `/tmp/dart-backup-${board}.json`; await dl.saveAs(file);
await p.click('.rows >> text=Alex'); await shot('profile'); await fits('profile');
assert.match(await text('.key'), /100%/);
assert.match(await p.innerText('main'), /1 wins? in a row|No winning run yet/);
// More history, to fill the charts: Alex and Sam, 12 matches of 301 over 60 days
await p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem('dart-scoring.v1')), ids = ['Alex', 'Sam'].map((n) => d.players.find((x) => x.name === n).id), day = 864e5;
  const turns = ['T20 S20 S5', 'S20 S20 S20', 'T20 S1 S5', 'T19 S7 S3', 'S5 S1 S20', 'T20 T20 S1'];
  for (let i = 0; i < 12; i++) {
    const left = [301, 301], darts = []; let t = 0;
    for (;; t++) {
      const who = t % 2, plan = turns[(t * 5 + i * 7 + (t >> 1)) % 6].split(' ');
      const v = plan.reduce((s, c) => s + 'SDT'.indexOf(c[0]) * +c.slice(1) + +c.slice(1), 0);
      if (left[who] - v >= 40) { darts.push(...plan); left[who] -= v; continue; }
      if (left[who] > 40) { const s = Math.min(20, left[who] - 40); darts.push(`S${s}`, 'M', 'M'); left[who] -= s; continue; }
      if ((t + i) % 3) { darts.push('M', 'S5', 'S20'); left[who] -= 25; if (left[who] < 40) { darts.splice(-3); darts.push('M', 'M', 'M'); left[who] += 25; } continue; }
      darts.push('M', 'D20'); break;
    }
    d.matches.push({ id: `seed${i}`, game: '301', players: ids, legs: 1, doubleOut: true, darts, startedAt: Date.now() - (60 - i * 5) * day, finishedAt: Date.now() - (60 - i * 5) * day + 1 });
  }
  localStorage.setItem('dart-scoring.v1', JSON.stringify(d));
});
await p.reload(); await p.waitForSelector('#trend svg'); await fits('long profile');
const saved = await p.evaluate(() => localStorage.getItem('dart-scoring.v1'));
const latest = await text('#trendread'); await p.locator('#trend').hover({ position: { x: 45, y: 60 } }); assert.notEqual(await text('#trendread'), latest);
await p.locator('.map [data-c=T20]').click(); assert.match(await text('#mapread'), /^Treble 20: \d+ darts$/);
if (shots) await p.screenshot({ path: `${shots}/stats.jpg`, type: 'jpeg', fullPage: true });
await p.click('#vlast10'); assert.equal(await p.locator('.fig').count(), 10); await p.click('#v30'); assert.ok(await p.locator('.fig').count() < 10);
await p.click('#vall'); await p.click('[aria-label=Back]'); await p.click('text=Compare players'); await p.waitForSelector('.rank'); await fits('compare');
assert.equal(await p.locator('.rank li').count(), 2);
await p.emulateMedia({ colorScheme: 'dark' }); if (shots) await p.screenshot({ path: `${shots}/compare.jpg`, type: 'jpeg', fullPage: true });
await p.locator('.rank button').first().click(); await p.waitForSelector('#trend svg'); if (shots) await p.screenshot({ path: `${shots}/stats-dark.jpg`, type: 'jpeg', fullPage: true });
await p.emulateMedia({ colorScheme: 'light' });
// Delete one player's statistics; the opponent keeps theirs, and an old backup does not undo it
{
  await p.evaluate(() => { location.hash = 'players'; }); await p.click('.rows >> text=Alex'); await p.waitForSelector('.key');
  await p.click('text=Delete statistics'); await shot('wipe'); await p.click('dialog >> text=Keep them'); assert.equal(await p.locator('.key').count(), 1);
  await p.click('text=Delete statistics'); await p.click('dialog .go'); assert.match(await p.innerText('main'), /Statistics were deleted on/); await shot('wiped');
  assert.equal(await p.locator('main >> text=Delete statistics').count(), 0);
  await p.click('[aria-label=Back]'); await p.waitForSelector('#file', { state: 'attached' }); assert.match(await p.innerText('.rows'), /Alex\s+0 finished matches/); assert.match(await p.innerText('.rows'), /Sam\s+13 finished matches/);
  await p.setInputFiles('#file', file); await p.click('dialog button'); assert.match(await p.innerText('.rows'), /Alex\s+0 finished matches/);
  await p.click('text=Compare players'); await p.waitForSelector('.rank'); assert.equal(await p.locator('.rank li').count(), 1);
  await p.evaluate(() => { location.hash = 'players'; }); await p.click('.rows >> text=Sam'); await p.waitForSelector('.key'); assert.match(await p.innerText('main'), /Alex\s+13/);
  await p.click('text=Remove player'); await shot('removeboth'); await p.check('#alsostats'); await p.click('dialog .go'); await p.waitForSelector('#file', { state: 'attached' });
  await p.fill('#newname', 'sam'); await p.click('.add button'); assert.match(await p.innerText('.rows'), /Sam\s+0 finished matches/);
}

// Restore on a "new device"
const c2 = await b.newContext({ viewport: { width: 360, height: 640 } }); const q = await c2.newPage(); q.setDefaultTimeout(5000);
q.on('pageerror', (e) => errors.push(e.message));
await q.goto(url); await q.click('#len'); await q.goto(`${url}#players`); await q.setInputFiles('#file', file); await q.waitForSelector('dialog[open]');
assert.match(await q.locator('dialog').innerText(), /2 matches added/); await q.click('dialog button');
assert.equal(await q.locator('.rows li').count(), 3);
await q.evaluate(() => { location.hash = 'home'; }); await q.click('.rows >> text=Resume'); await q.waitForSelector('.play');
assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '360 cricket');
if (shots) await q.screenshot({ path: `${shots}/small-cricket.jpg`, type: 'jpeg' });
if (!board) await q.click('#swap');

if (board) { // every segment, sliding to adjust, and sliding off to cancel
  await q.evaluate(() => { location.hash = 'new'; }); await q.waitForSelector('.foot'); await q.click('#g501'); await q.fill('#newname', 'Alex'); await q.click('.add button'); await q.click('text=Start solo'); await q.waitForSelector('#dartboard');
  for (const c of ['S25', 'D25', ...ORDER.flatMap((n) => [`S${n}`, `D${n}`, `T${n}`])]) {
    const [x, y] = await spot(q, c);
    assert.equal(await q.evaluate(([a, b]) => document.elementFromPoint(a, b).dataset.s, [x, y]), c);
  }
  const from = await spot(q, 'S5'), to = await spot(q, 'T20');
  await q.mouse.move(...from); await q.mouse.down(); assert.equal(await q.locator('#tip b').innerText(), '5');
  await q.mouse.move(...to); assert.equal(await q.locator('#tip b').innerText(), 'T20'); if (shots) await q.screenshot({ path: `${shots}/aim.jpg`, type: 'jpeg' });
  await q.mouse.up(); assert.equal(await q.locator('.turn .hit').innerText(), 'T20');
  await q.mouse.move(...from); await q.mouse.down(); await q.mouse.move(100, 20); await q.mouse.up();
  assert.equal(await q.locator('.turn .hit').count(), 1, 'sliding off cancels');
  await q.click('#undo'); assert.equal(await q.locator('.turn .hit').count(), 0);
}
// Eight players, small phone and tablet
await q.evaluate(() => { location.hash = 'new'; });
const eight = ['Alex', 'Sam', 'Kim', 1, 2, 3, 4, 5].map((x) => (x > 0 ? `Player number ${x}` : x));
for (const g of ['501', 'cricket']) {
  await q.evaluate(() => { location.hash = 'new'; }); await q.waitForSelector('.foot'); for (const x of eight) { await q.fill('#newname', x); await q.click('.add button'); }
  await q.fill('#newname', 'Ninth'); await q.click('.add button'); assert.match(await q.locator('[role=alert]').innerText(), /up to 8/); await q.fill('#newname', '');
  await q.click(`#g${g}`); await q.click('text=Start match'); await q.waitForSelector('.play');
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `8 players ${g}`);
  assert.equal(await q.locator(g === '501' ? '.board div' : '.ck thead th').count(), g === '501' ? 8 : 9);
  if (g === '501') { // the most crowded case: 8 players, someone on a three-dart finish
    for (let turn = 0; turn < 17; turn++) for (let i = 0; i < 3; i++) { if (turn === 16) break; await dart(turn % 8 ? 'M' : 'T20', q); }
    assert.equal(await q.locator('.fin li').count(), 3);
    assert.ok(await q.locator('.fin').evaluate((e) => e.scrollWidth <= e.clientWidth && e.offsetHeight < 40), '360: finishes on one line');
    if (shots) await q.screenshot({ path: `${shots}/eight-finish.jpg`, type: 'jpeg' });
  }
  assert.ok(await q.locator('.last').evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector('.pad,.bp').getBoundingClientRect().top + 1), `8 players ${g}: turn visible`);
  assert.ok(await q.locator('#miss').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight), `8 players ${g}: keys on screen`);
  if (shots) await q.screenshot({ path: `${shots}/eight-${g}.jpg`, type: 'jpeg' });
}
await q.emulateMedia({ colorScheme: 'dark' }); await q.setViewportSize({ width: 1024, height: 768 });
if (shots) await q.screenshot({ path: `${shots}/tablet-dark.jpg`, type: 'jpeg' });
for (const [w, h] of [[740, 360], [820, 1180], [412, 915]]) {
  await q.setViewportSize({ width: w, height: h });
  assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w}x${h}`);
  if (shots) await q.screenshot({ path: `${shots}/v${w}.jpg`, type: 'jpeg' });
}

// German, on a small phone: the default even on an English device, leaves no English behind, and can be switched
{
  const c3 = await b.newContext({ viewport: { width: 360, height: 640 }, locale: 'en-US' }); const g = await c3.newPage(); g.setDefaultTimeout(5000);
  g.on('pageerror', (e) => errors.push(e.message));
  const english = /\b(the|this|your?|their|players?|match(es)?|won|wins?|of|to|and|no|not|yet|remove|delete|finished|start|save|days?|back|undo|miss|close|cancel|points?|turn|best|highest|against|game)\b/i;
  const look = async (n) => {
    await settle();
    const seen = await g.evaluate(() => { const at = document.querySelector('dialog[open]') ?? document.querySelector('#app'); return [at.innerText, ...[...at.querySelectorAll('[aria-label],[placeholder],[data-t]')].map((e) => e.getAttribute('aria-label') ?? e.getAttribute('placeholder') ?? e.dataset.t)].join('\n'); });
    assert.equal(english.exec(seen)?.[0], undefined, `${n}: English left in\n${seen}`);
    assert.ok(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: scrolls sideways in German`);
    const cut = await g.evaluate(() => [...document.querySelectorAll('button,.seg button,.key div,.bars span,.pick button')].filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map((e) => e.innerText));
    assert.deepEqual(cut, [], `${n}: text cut off`);
    if (shots) await g.screenshot({ path: `${shots}/de-${n}.jpg`, type: 'jpeg', fullPage: true });
  };
  const at = async (hash, sel) => { await g.evaluate((h) => { location.hash = h; }, hash); await g.waitForSelector(sel); };
  const clear = async (what) => { // the two corner buttons must not cover any part of the board, on any screen
    for (const [w, h] of [[360, 560], [360, 643], [360, 745], [375, 600], [390, 740], [412, 732], [412, 915], [320, 568], [740, 360], [640, 360], [915, 412], [820, 1180], [1024, 768], [1280, 800]]) {
      await g.setViewportSize({ width: w, height: h });
      const gaps = await g.evaluate(() => { const m = document.querySelector('#dartboard').getScreenCTM(); return ['#undo', '#miss'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(), x = Math.min(Math.max(m.e, r.left), r.right), y = Math.min(Math.max(m.f, r.top), r.bottom); return Math.round(Math.hypot(x - m.e, y - m.f) - 210 * m.a); }); });
      assert.ok(Math.min(...gaps) >= 2, `${what} ${w}x${h}: a button covers the board, gaps ${gaps}`);
      assert.ok(await g.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1) || h < 600, `${what} ${w}x${h}: scrolls`);
    }
    await g.setViewportSize({ width: 360, height: 640 });
  };
  await g.goto(url); await g.waitForSelector('.hero'); assert.equal(await g.evaluate(() => document.documentElement.lang), 'de'); await look('empty');
  await g.click('#len'); assert.match(await g.innerText('.hero h1'), /Dart scoring/); await g.reload(); await g.waitForSelector('.hero'); assert.match(await g.innerText('.hero h1'), /Dart scoring/, 'the choice is kept');
  await g.evaluate((d) => { const x = JSON.parse(d); delete x.prefs.lang; x.prefs.input = 'board'; localStorage.setItem('dart-scoring.v1', JSON.stringify(x)); }, saved); await g.reload(); await g.waitForSelector('.rows'); await look('home');
  const ids = await g.evaluate(() => { const d = JSON.parse(localStorage.getItem('dart-scoring.v1')); return { alex: d.players.find((x) => x.name === 'Alex').id, open: d.matches.find((m) => !m.finishedAt).id, done: d.matches.find((m) => m.finishedAt && m.legs > 1).id }; });
  await at('players', '[data-act=import]'); await look('players');
  await g.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await g.waitForSelector('dialog[open]'); await look('badfile'); await g.click('dialog button');
  await g.setInputFiles('#file', file); await g.waitForSelector('dialog[open]'); await look('restored'); await g.click('dialog button');
  await at('compare', '.rank'); await look('compare');
  await at(`player-${ids.alex}`, '#trend svg'); assert.match(await g.innerText('.key'), /\d,\d/, 'decimal comma'); await look('profile'); await g.click('.map [data-c=T20]'); assert.match(await g.innerText('#mapread'), /^Triple 20: \d+ Darts$/);
  if (await g.locator('#vcricket').count()) { await g.click('#vcricket'); await look('profile-cricket'); }
  for (const act of ['wipe', 'rename', 'remove']) { await g.click(`[data-act=${act}]`); await look(act); await g.click('dialog [data-close]'); }
  await at(`result-${ids.done}`, '.win'); await look('result'); await g.click('[data-act=discard]'); await look('discard'); await g.click('dialog [data-close]');
  await at(`play-${ids.open}`, '.play'); await look('cricket'); await clear('cricket'); await g.click('[data-act=lineup]'); await look('lineup'); await g.click('dialog [data-act=takeout]'); await look('takeout'); await g.click('dialog [data-close]');
  await g.click('#swap'); await look('cricket-keys'); await g.click('#swap');
  await at('new', '.foot'); await look('new-empty');
  for (const n of ['Alex', 'Jo', 'jo']) { await g.fill('#newname', n); await g.click('.add button'); await look(`add-${n}`); } await g.fill('#newname', '');
  await g.click('#g301'); await g.click('#fs'); await g.click('#more'); await look('new'); await g.click('[data-act=start]'); await g.waitForSelector('#dartboard');
  await clear('x01');
  if (board) for (const c of ['T20', 'T20', 'T20', 'M', 'M', 'M', 'T20', 'S1']) await dart(c, g);
  await look('x01'); if (board) assert.ok(await g.locator('.last').evaluate((e) => e.getBoundingClientRect().bottom <= document.querySelector('.bp').getBoundingClientRect().top + 1));
  assert.deepEqual(await g.evaluate(async () => [...(await import('./lang.js')).missing]), []);
  await c3.close();
}

// Offline
await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.reload(); await p.waitForTimeout(500);
await ctx.setOffline(true); await p.reload(); await p.waitForSelector('#app h1'); 
assert.deepEqual(errors, []);
await b.close(); fs.rmSync(file, { force: true }); console.log('Browser checks passed');
