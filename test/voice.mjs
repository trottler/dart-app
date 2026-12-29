// Checks when scores are spoken, with a stand-in for the device's voice. Run: node test/voice.mjs <url>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 640 } }), errors = [];
p.setDefaultTimeout(5000); p.on('pageerror', (e) => errors.push(e.message));
await p.addInitScript(() => {
  window.said = []; window.cancels = 0;
  const s = { speaking: false, pending: false, resume() {}, cancel() { window.cancels++; this.speaking = false; }, speak(u) { this.speaking = true; window.said.push([u.lang, u.text]); } };
  Object.defineProperty(window, 'speechSynthesis', { value: s });
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
});
const shot = (n) => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/voice-${n}.png` });
const heard = async () => { await p.waitForTimeout(150); return p.evaluate(() => window.said.splice(0)); };
const miss = async (n) => { for (let i = 0; i < n; i++) await p.click('#miss'); };
await p.goto(process.argv[2]); await p.click('[data-go=new]');
for (const n of ['Alex', 'Sam']) { await p.fill('#newname', n); await p.click('.add button'); }
await p.click('[data-act=start]'); await p.waitForSelector('.play');
await miss(2); assert.deepEqual(await heard(), [], 'quiet during a turn');
await miss(1); assert.deepEqual(await heard(), [['de-DE', 'Keine Punkte.']]); await shot('on');
await miss(3); assert.equal((await heard()).length, 1, 'speaks again while the last text still runs'); assert.equal(await p.evaluate(() => window.cancels), 1);
await p.click('#undo'); assert.deepEqual(await heard(), [], 'undo is quiet'); assert.equal(await p.evaluate(() => window.cancels), 2);
await p.click('#voice'); assert.equal(await p.getAttribute('#voice', 'aria-pressed'), 'false'); await shot('off');
await miss(4); assert.deepEqual(await heard(), [], 'switched off');
await p.reload(); await p.waitForSelector('.play'); assert.equal(await p.getAttribute('#voice', 'aria-pressed'), 'false', 'the choice is kept');
await p.click('#voice'); assert.deepEqual(await heard(), [['de-DE', 'Ansage an']]);
assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#swap').getBoundingClientRect().right <= innerWidth));
assert.deepEqual(errors, []); await b.close(); console.log('Voice checks passed');
