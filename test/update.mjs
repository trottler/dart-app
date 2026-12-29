// Checks that an update reaches a phone that has the old version. Run: node test/update.mjs <folder with the old web files>
// The server allows files to be reused for 10 minutes, as GitHub Pages does.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(process.env.PW_ROOT || import.meta.url)('playwright');
const next = fileURLToPath(new URL('../web', import.meta.url));
let root = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', bin: 'application/octet-stream', webmanifest: 'application/manifest+json' };
const server = http.createServer((q, s) => {
  const f = path.join(root, new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html'));
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  const body = fs.readFileSync(f), etag = `"${body.length}-${root.length}"`;
  const h = { 'content-type': types[f.split('.').pop()], 'cache-control': 'max-age=600', etag };
  if (q.headers['if-none-match'] === etag) { s.writeHead(304, h); return s.end(); }
  s.writeHead(200, h); s.end(body);
}).listen(0);
const url = `http://localhost:${server.address().port}/`;
const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 360, height: 643 } }), p = await ctx.newPage();
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
const same = async () => { const live = await p.evaluate(() => [...document.styleSheets].filter((x) => x.href?.includes('style.css')).map((x) => x.cssRules.length)[0]); return live; };
await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.reload();
await p.evaluate(() => localStorage.setItem('dart-scoring.v1', JSON.stringify({ version: 1, players: [{ id: 'aaaa', name: 'Kim', removed: false }], matches: [{ id: 'mmmm', game: '501', players: ['aaaa'], legs: 1, doubleOut: true, darts: ['T20'], startedAt: 1, finishedAt: null }], prefs: {} })));
await p.goto(`${url}#play-mmmm`); await p.reload(); await p.waitForSelector('.play');
const before = await same();
root = next;
await p.reload(); // one reload is all the person does; the app then reloads itself
for (let i = 0; i < 60; i++) {
  await p.waitForTimeout(250);
  if (await p.evaluate(() => performance.getEntriesByType('navigation')[0].name.includes('?v=')).catch(() => false)) break;
}
await p.waitForSelector('.play');
await p.waitForTimeout(1000);
const now = await p.evaluate(async () => ({ keys: await caches.keys(), url: location.href, app: await (await fetch('app.js')).text() }));
console.log('style rules before and after:', before, await same(), '| caches:', now.keys.join(), '| address:', now.url);
assert.equal(now.app, fs.readFileSync(`${next}/app.js`, 'utf8'));
assert.ok(now.keys.includes(/'(dart-scoring-\d+)'/.exec(fs.readFileSync(`${next}/sw.js`, 'utf8'))[1])); assert.equal(now.url, `${url}#play-mmmm`);
assert.equal(await p.innerText('.now strong'), '441', 'the match is still there');
if (process.argv[3]) assert.equal(await same(), Number(process.argv[3]), 'new styles in use');
await ctx.setOffline(true); server.close(); await p.reload(); await p.waitForSelector('.play'); // offline copy
assert.deepEqual(errors, []); await b.close(); server.closeAllConnections(); console.log('Update check passed');
