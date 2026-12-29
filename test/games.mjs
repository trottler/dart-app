// Plays a whole match of each of the other games. Run: node test/games.mjs <url> [keys]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright');
const url = process.argv[2], shots = process.env.SHOTS, board = process.argv[3] !== 'keys';
const b = await chromium.launch(), errors = [];
const settle = () => new Promise((r) => setTimeout(r, 60));
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const spot = async (pg, code) => { // the middle of a segment, in screen pixels
  const n = Number(code.slice(1)), a = ((ORDER.indexOf(n) * 18 - 90) * Math.PI) / 180;
  const r = n === 25 ? (code[0] === 'D' ? 0 : 28) : { S: 145, T: 111, D: 183 }[code[0]];
  return pg.evaluate(([x, y]) => { const o = new DOMPoint(x, y).matrixTransform(document.querySelector('#dartboard').getScreenCTM()); return [o.x, o.y]; }, [r * Math.cos(a), r * Math.sin(a)]);
};
const dart = async (code, pg) => {
  if (code !== 'M' && board) return pg.mouse.click(...(await spot(pg, code)));
  if (code === 'M') return pg.click('#miss');
  if (code === 'S25') return pg.click('#b25');
  if (code === 'D25') return pg.click('#b50');
  if (code[0] !== 'S') await pg.click(code[0] === 'D' ? '#m2' : '#m3');
  await pg.click(`#n${code.slice(1)}`);
};
// The other games, on a small phone: a whole match of each, in English and with every text checked in German
{
  const c4 = await b.newContext({ viewport: { width: 360, height: 640 } }); const g = await c4.newPage(); g.setDefaultTimeout(5000);
  g.on('pageerror', (e) => errors.push(e.message));
  const play = async (list) => { for (const c of list.trim().split(/ +/)) await dart(c, g); };
  const boxes = () => g.locator('.board strong').allInnerTexts();
  const see = async (n, sel = '.play') => {
    await g.waitForSelector(sel);
    for (const l of ['de', 'en']) {
      const swap = async (v) => { await g.evaluate((x) => { const k = 'dart-scoring.v1', d = JSON.parse(localStorage.getItem(k)); d.prefs.lang = x; localStorage.setItem(k, JSON.stringify(d)); dispatchEvent(new StorageEvent('storage', { key: k })); }, v); await settle(); };
      await swap(l);
      assert.ok(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} ${l}: scrolls sideways`);
      assert.deepEqual(await g.evaluate(() => [...document.querySelectorAll('button,.board strong,.fin li,.key div,.st thead th')].filter((e) => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map((e) => e.innerText)), [], `${n} ${l}: text cut off`);
      if (sel === '.play') {
        assert.ok(await g.evaluate(() => { const h = document.querySelector('.top h1'); return h.scrollWidth <= h.clientWidth; }), `${n} ${l}: the title runs into the buttons`);
        assert.ok(await g.evaluate(() => document.querySelector('.last').getBoundingClientRect().bottom <= document.querySelector('.pad,.bp').getBoundingClientRect().top + 2 && document.querySelector('#miss').getBoundingClientRect().bottom <= innerHeight + 1), `${n} ${l}: something is hidden`);
        assert.deepEqual(await g.evaluate(() => [...document.querySelectorAll('.board div')].map((e) => { const a = e.getBoundingClientRect(), s = e.querySelector('strong').getBoundingClientRect(); return [Math.round(s.bottom - a.bottom), Math.round(e.querySelector('span').getBoundingClientRect().bottom - s.top)]; }).filter(([low, high]) => low > 0 || (high > 6 && !document.querySelector('.board.four')))), [], `${n} ${l}: a box is too full`);
      }
      if (shots) await g.screenshot({ path: `${shots}/game-${n}-${l}.jpg`, type: 'jpeg', quality: 80, fullPage: sel !== '.play' });
    }
  };
  const begin = async (game, names, extra) => {
    await g.evaluate(() => { location.hash = 'new'; }); await g.waitForSelector('.foot'); await g.click(`#g${game}`);
    for (const x of names) { await g.fill('#newname', x); await g.click('.add button'); }
    if (extra) await g.click(extra);
    await see(`${game}-new`, '.foot'); await g.click('[data-act=start]'); await g.waitForSelector('.play'); if (!board && await g.locator('#dartboard').count()) await g.click('#swap');
  };
  const lit = async (n) => { if (board) assert.equal(await g.locator('#dartboard .goal').count(), n); };
  await g.goto(url); await g.click('#len');
  const M3 = ' M M M ';

  await begin('elimination', ['Alex', 'Sam', 'Kim']);
  await play('S20 S20 S20 T20'); assert.deepEqual(await boxes(), ['0', '60', '0']); await play('S5 M'); assert.match(await text4('.last'), /Sam: T20, 5, Miss = 65 \(Alex → 0\)/); await see('elimination');
  await g.click('#undo'); await g.click('#undo'); await g.click('#undo'); assert.deepEqual(await boxes(), ['60', '0', '0'], 'undo gives the score back'); await play('M M M');
  await g.click('[data-act=lineup]'); await g.click('dialog [aria-label="Remove Kim from this match"]'); await g.click('dialog .go'); assert.deepEqual(await boxes(), ['60', '0']);
  await play('T20 T20 T20' + M3 + 'S20 S20 S19 '); assert.deepEqual(await boxes(), ['299', '0']); await play(M3 + 'S5'); assert.match(await text4('.last'), /bust/); assert.deepEqual(await boxes(), ['299', '0']);
  await play(M3); assert.ok(await g.locator('.fin li').count()); await play('D1'); assert.match(await text4('.win h1'), /Alex wins/); await see('elimination-result', '.win'); assert.equal(await g.locator('.win ~ main [data-act=lineup], main [data-act=lineup]').count(), 0);

  await begin('shanghai', ['Alex', 'Sam'], '#r7'); await lit(4); await play('S1 D1 M' + M3); assert.match(await text4('.top small'), /round 2 of 7/i); await see('shanghai');
  await play('D2 T2 S2'); assert.match(await text4('.win h1'), /Alex wins/); await see('shanghai-result', '.win');
  await begin('clock', ['Alex', 'Sam']); await play('S1 D2 S3' + M3); await lit(4); assert.deepEqual(await boxes(), ['4', '1']); await see('clock');
  for (let i = 4; i < 19; i += 3) await play(`S${i} S${i + 1} S${i + 2}` + M3);
  await play('S19 S20 M'); assert.deepEqual(await boxes(), ['Bull', '1']); await lit(1 + 3); await see('clock-bull'); await play(M3 + 'S25'); assert.match(await text4('.win h1'), /Alex wins/); await see('clock-result', '.win');
  await begin('halve', ['Alex', 'Sam']); await play('S20 T20 M' + M3); await lit(21); await see('halve'); await play(M3); assert.match(await text4('.last'), /halved, 40 left/); assert.deepEqual(await boxes(), ['40', '0']);
  await play(M3 + (M3 + M3).repeat(7)); assert.match(await text4('.win h1'), /Alex wins/); await see('halve-result', '.win');

  await g.evaluate(() => { location.hash = 'new'; }); await g.waitForSelector('.foot'); await g.click('#gkiller'); await g.fill('#newname', 'Alex'); await g.click('.add button'); assert.ok(await g.locator('[data-act=start]').isDisabled(), 'Killer needs two'); await see('killer-new', '.foot'); await g.fill('#newname', 'Sam'); await g.click('.add button'); await g.click('[data-act=start]'); await g.waitForSelector('.play'); if (!board && await g.locator('#dartboard').count()) await g.click('#swap');
  await see('killer-number'); await play('S5 S5'); assert.match(await text4('.last'), /throw again/); await see('killer-again'); await play('S9'); await lit(1); await play('D5 D9 D9'); assert.match(await text4('.last'), /Sam −2/); await see('killer');
  await play(M3 + 'D9'); assert.match(await text4('.win h1'), /Alex wins/); await see('killer-result', '.win');
  // Eight players: the most crowded boxes and the longest list of doubles
  await begin('killer', ['Alex', 'Sam', 'Kim', 'Player number 1', 'Player number 2', 'Player number 3', 'Player number 4', 'Player number 5']);
  await play('S20 S19 S18 S17 S16 S15 S14 S13 D20 M'); assert.equal(await g.locator('.fin li').count(), 7); assert.ok(await g.locator('.fin').evaluate((e) => e.offsetHeight < 44), 'seven doubles on one line'); await see('killer-eight');
  for (const n of [3, 4, 5]) { await begin(n === 3 ? 'killer' : n === 4 ? 'clock' : 'elimination', ['Alex', 'Sam', 'Kim', 'Jo', 'Maximilian'].slice(0, n)); if (n === 3) await play('S20 S19 S18 D20'); await see(`players-${n}`); }

  // Statistics of every game
  const id = await g.evaluate(() => JSON.parse(localStorage.getItem('dart-scoring.v1')).players.find((x) => x.name === 'Alex').id);
  for (const v of ['elimination', 'shanghai', 'clock', 'killer', 'halve']) {
    await g.evaluate((h) => { location.hash = h; }, `player-${id}`); await g.waitForSelector('.key'); await g.click(`#v${v}`); assert.match(await g.innerText('.key'), /100%/); await see(`${v}-stats`, '.key');
    await g.evaluate(() => { location.hash = 'compare'; }); await see(`${v}-compare`, '.rank');
  }
  assert.deepEqual(await g.evaluate(async () => [...(await import('./lang.js')).missing]), []);
  await c4.close();
  function text4(sel) { return g.locator(sel).first().innerText(); }
}
assert.deepEqual(errors, []);
await b.close(); console.log('Game checks passed');
