// Checks which clips are really played. Run: node test/voice.mjs <url>
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 640 } }), errors = [];
p.setDefaultTimeout(5000); p.on('pageerror', (e) => errors.push(e.message));
await p.addInitScript(() => {
  window.played = []; window.stopped = 0;
  const { start, stop } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (when) { window.played.push([when, this.buffer.duration, this.buffer.getChannelData(0).reduce((a, x) => Math.max(a, x), 0), this.context.state]); return start.call(this, when); };
  AudioBufferSourceNode.prototype.stop = function () { window.stopped++; return stop.call(this); };
});
const heard = async () => { await p.waitForTimeout(250); return p.evaluate(() => window.played.splice(0)); };
const stopped = () => p.evaluate(() => { const n = window.stopped; window.stopped = 0; return n; });
const asked = []; p.on('request', (r) => { if (r.url().endsWith('.bin') && !r.serviceWorker()) asked.push(r.url().split('/').pop()); });
await p.goto(process.argv[2]); await p.waitForSelector('#cf.on'); // the switch on the home screen
await p.click('#cm'); await p.waitForTimeout(500); assert.equal((await heard()).length, 1, 'the voice introduces itself'); assert.ok(asked.includes('voice-de-m.bin')); assert.equal(await p.getAttribute('#cm', 'aria-pressed'), 'true');
await p.click('#ci'); await p.waitForTimeout(500); assert.equal((await heard()).length, 1); assert.ok(asked.includes('voice-en-m.bin'), 'the Irishman calls in English'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/voice-irish.png`, fullPage: true });
await p.click('#len'); assert.equal(await p.locator('#ci').count(), 0); assert.equal(await p.getAttribute('#cm', 'aria-pressed'), 'true'); await p.click('#lde'); await heard();
await p.click('#coff'); assert.deepEqual(await heard(), []); await p.click('#cf'); await p.waitForTimeout(500); assert.equal((await heard()).length, 1); assert.ok(asked.includes('voice-de-f.bin'));
if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/voice-home.png`, fullPage: true });
await p.click('[data-go=new]');
for (const n of ['Alex', 'Sam']) { await p.fill('#newname', n); await p.click('.add button'); }
await p.click('[data-act=start]'); await p.waitForSelector('.play'); await p.click('#swap');
await p.waitForTimeout(500); let h = await heard(); assert.equal(h.length, 1, 'greets at the start'); assert.ok(h[0][1] > 0.8 && h[0][2] > 0.1); assert.equal(h[0][3], 'running');
await stopped(); await p.click('#n20'); assert.equal((await heard()).length, 1, 'a dart is called');
await p.click('#miss'); assert.equal((await heard()).length, 1); assert.equal(await stopped(), 2, 'a new call cuts off the last');
await p.click('#n5'); h = await heard(); assert.equal(h.length, 2, 'the third dart, then the total'); assert.ok(h[1][0] >= h[0][0] + h[0][1], 'one after the other');
await p.click('#undo'); assert.equal((await heard()).length, 0, 'undo is quiet'); assert.equal(await stopped(), 3);
await p.click('#voice'); assert.equal(await p.getAttribute('#voice', 'aria-pressed'), 'false');
await p.click('#miss'); assert.deepEqual(await heard(), [], 'switched off');
await p.reload(); await p.waitForSelector('.play'); assert.equal(await p.getAttribute('#voice', 'aria-pressed'), 'false', 'the choice is kept');
await p.click('#voice'); assert.equal((await heard()).length, 1);
await stopped(); for (let i = 0; i < 6; i++) await p.click('#miss'); const n = (await heard()).length; assert.ok(n - (await stopped()) <= 1, 'fast tapping does not pile up');
{ // without the recordings the app still scores
  const c = await b.newContext({ serviceWorkers: 'block' }), q = await c.newPage(); q.setDefaultTimeout(5000); q.on('pageerror', (e) => errors.push(e.message));
  await q.route('**/voice-*.bin', (r) => r.abort()); await q.goto(process.argv[2]); await q.click('[data-go=new]'); await q.fill('#newname', 'Kim'); await q.click('.add button'); await q.click('[data-act=start]');
  await q.waitForSelector('.play'); await q.click('#miss'); assert.equal(await q.locator('.turn .hit').count(), 1);
}
assert.deepEqual(errors, []); await b.close(); console.log('Voice checks passed');
