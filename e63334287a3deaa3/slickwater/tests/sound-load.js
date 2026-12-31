/*
 * What sound is fetched when, with nothing kept from before:  node tests/sound-load.js   (web server on the repo's root, port 8971 or PORT)
 * The page as a player opens it (no ?test). An impatient click comes while it still loads; then New game, and 60 s of it.
 * Rules: nothing before the title (on it, the first pack may come: 1.3 MB); in the first minute at most LIMIT MB. CLICK=0 leaves the early click out.
 */
// (the first-visit note is skipped: its screen comes before the title)
const { chromium } = require('playwright'), E = process.env, LIMIT = 9;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(), got = [], t0 = Date.now(); let all = 0;
  p.on('response', async r => { const n = +(r.headers()['content-length'] || 0); all += n; const m = /assets\/(sound|story\/voice)\/(.*?)(\?|$)/.exec(r.url()); if (m) got.push([Date.now(), m[2], n]); });
  await p.addInitScript(() => localStorage.setItem('slickwater:note', '2')); await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/?q=low`); if (E.CLICK !== '0') { await p.waitForTimeout(1500); await p.mouse.click(300, 180); }
  await p.waitForFunction(() => { const t = document.getElementById('title'); return t && !t.hidden && t.getClientRects().length && getComputedStyle(t).visibility !== 'hidden' && window.RP && !RP.G.loading && RP.sys && document.getElementById('btnPlay'); }, null, { timeout: 200000 }).catch(() => console.log('no title seen')); const title = Date.now(), before = all;
  await p.waitForTimeout(4000); const click = Date.now(); await p.evaluate(() => { const e = document.getElementById('btnPlay'); e.click(); RP.Game.play('new'); }); await p.waitForFunction(() => RP.G.running && !RP.G.loading, null, { timeout: 120000 }).catch(() => {}); const start = Date.now(); await p.waitForTimeout(+(E.SECS || 60) * 1000);
  const sum = (a, z) => got.filter(g => g[0] >= a && g[0] < z).reduce((s, g) => s + g[2], 0) / 1e6; let bad = 0; const say = (w, v, max) => { const f = v > max; bad += f; console.log((f ? 'FAIL ' : 'ok   ') + w + ': ' + v.toFixed(2) + ' MB'); };
  got.forEach(g => console.log(((g[0] - title) / 1000).toFixed(1).padStart(7) + ' s ' + (g[2] / 1000).toFixed(0).padStart(5) + ' KB  ' + g[1]));
  console.log('(seconds from the title; the game began at ' + ((start - title) / 1000).toFixed(1) + '; everything else before the title ' + (before / 1e6).toFixed(1) + ' MB)');
  say('before the title', sum(0, title), 0.02); say('on the title', sum(title, click), 1.4); say('the first minute', sum(click, start + 60000), LIMIT); await b.close(); process.exit(bad ? 1 : 0);
})();
