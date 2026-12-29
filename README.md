# Dart scoring app

501, 301, Cricket, Elimination, Shanghai, Around the Clock, Killer and Halve-It for up to 8 players on one shared device. Plain HTML, CSS and JavaScript with no build step.

- `web/engine.js`: scoring rules and statistics. A match is a list of darts that gets replayed.
- `web/store.js`: data on the device, plus backup and restore.
- `web/board.js`: the painted dartboard and its tap zones.
- `web/lang.js`: English and German (the default). The English text is the key; add the German line there when you add a text.
- `web/voice.js`: which clips the caller plays after each dart. `web/voice-<language>-<f or m>.bin` hold the clips of the female and the male caller; `tools/voice` has the texts and makes the files.
- `web/app.js`, `web/style.css`: the screens.
- `web/sw.js`: offline use when hosted on a normal website. It does not run in a Claude artifact.

`npm test` runs the rule tests. `npm start`, then `node test/browser.mjs http://localhost:8080/`, plays full matches in a browser by tapping the dartboard (needs Playwright). `node test/games.mjs http://localhost:8080/` does the same for Elimination, Shanghai and the other games. Add `keys` at the end of either to test the number keys instead.

Hosting: https://darts.robeal.com is served by GitHub Pages from the root of the `gh-pages` branch, which holds the contents of `web/` plus `CNAME` and `.nojekyll`. For each update, raise the `CACHE` number in `web/sw.js`, commit to `main`, then copy `web/` to `gh-pages`. Keep `CNAME`.

Updates: `web/sw.js` checks the app's files with the server on every visit, and open pages reload by themselves when `CACHE` has a new number. `node test/update.mjs <folder with the old web files>` tests that (needs Playwright).
