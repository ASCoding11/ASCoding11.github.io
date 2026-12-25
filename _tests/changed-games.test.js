// Which games `node _tests/run.mjs --changed` picks (lib/changed.mjs). A shared script that only another shared script loads is in every
// game that loads the second one, so changing it has to pick them all.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const BR = 'e63334287a3deaa3', ROOT = path.join(__dirname, '..');

test('a script that stats.js loads picks every game, as stats.js does', async () => {
  const { gamesFor } = await import('./lib/changed.mjs'), pick = f => Object.keys(gamesFor([f])).sort();
  const all = pick(`${BR}/stats.js`);
  assert.ok(all.length > 50, 'stats.js is in nearly every game, and it picked ' + all.length);
  assert.match(fs.readFileSync(path.join(ROOT, BR, 'stats.js'), 'utf8'), /\/keepsave\.js'/, 'stats.js still loads keepsave.js (if not, test this with another script)');
  assert.deepStrictEqual(pick(`${BR}/keepsave.js`), all);
  assert.deepStrictEqual(pick(`${BR}/leaderboard.js`), all);
});

test('a page, a note and one game still pick what they did', async () => {
  const { gamesFor } = await import('./lib/changed.mjs'), pick = f => Object.keys(gamesFor([f]));
  assert.deepStrictEqual(pick('index.html'), []);
  assert.deepStrictEqual(pick('_docs/site/tests.md'), []);
  assert.deepStrictEqual(pick(`${BR}/news.js`), []);
  assert.deepStrictEqual(pick(`${BR}/melon-merge/index.html`), ['melon-merge']);
});
