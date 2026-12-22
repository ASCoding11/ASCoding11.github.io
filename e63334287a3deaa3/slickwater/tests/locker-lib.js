/* Shared by the locker checks: serves the game's files with the Locker's hook-ups in them. While the hook-ups are not in
   the game yet, HOOKS puts them into the files on their way to the browser; once they are, each edit is skipped. */
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node-tools/node_modules/playwright'); } })();
const BASE = process.env.BASE || 'http://localhost:' + (process.env.PORT || 8971), GAME = BASE + '/e63334287a3deaa3/slickwater/';
// [file, already there?, find, put]
const HOOKS = [
  ['index.html', 'lockerkit.js', "['js/main.js'])", "['../captains.js', '../shop/catalog/slickwater.js', '../lockerkit.js', 'locker.js', 'js/main.js'])"],
  ['js/player.js', 'P.rig = J', 'fig = buildFigure();', 'fig = buildFigure(); P.rig = J;      // the joints, for locker.js'],
  ['js/audio.js', 'o.tune) return', 'horn(d, t, p, a, o) {', 'horn(d, t, p, a, o) {\n      if (o && o.tune) return o.tune(ctx, d, t, a);           // the player\'s own horn from the Locker (locker.js)'],
  ['js/audio.js', "tune(d, t, p, a, o)", "    'ui-move'(d, t, p, a) {", "    tune(d, t, p, a, o) { return o.tune(ctx, d, t, a); },      // hearing a horn in the Locker\n    'ui-move'(d, t, p, a) {"],
  ['js/audio.js', 'const UI = { tune: 1', "const UI = { 'ui-move': 1", "const UI = { tune: 1, 'ui-move': 1"],
  ['js/audio.js', 'tune: mine', 'src: src || null, dur: 0.3 });', 'src: src || null, dur: 0.3, tune: mine && SW.Locker ? SW.Locker.horn() : null });'],
  ['js/hud.js', 'SW.Locker.isOpen()', '  function onKey(e) {', '  function onKey(e) {\n    if (SW.Locker && SW.Locker.isOpen()) return;              // the Locker has its own keys'],
  ['js/hud.js', 'SW.Locker.won', "card.querySelector('.res-d').textContent = d;", "card.querySelector('.res-d').textContent = d;\n    if (ok && SW.Locker) SW.Locker.won(card.querySelector('.res-d'));      // maybe one small note: a look earned"]
];
let ok = 0, bad = 0; const res = (name, pass, more) => { if (pass) ok++; else bad++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (more !== undefined && !pass ? '  ' + JSON.stringify(more) : '')); return pass; };
/* opts: w, h, touch, q (more of the address), storage ({key: value}), live (the catalogue says live: true), seen (array for requests) */
async function open(browser, opts) {
  const o = Object.assign({ w: 1366, h: 768, q: 'locker=1' }, opts || {});
  const cx = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: !!o.touch, isMobile: !!o.touch }), p = await cx.newPage(); p.errs = []; p.missed = [];
  p.on('pageerror', (e) => p.errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|404|Failed to load/.test(m.text())) p.errs.push(m.text().slice(0, 900)); });
  if (o.seen) p.on('request', (r) => o.seen.push(r.url()));
  await p.route((u) => !u.href.startsWith(BASE), (r) => r.abort());
  for (const f of new Set(HOOKS.map((h) => h[0]))) await p.route((u) => u.pathname === '/e63334287a3deaa3/slickwater/' + (f === 'index.html' ? '' : f), async (r) => {
    const a = await r.fetch(); let t = await a.text(); for (const h of HOOKS) if (h[0] === f && t.indexOf(h[1]) < 0) { if (t.split(h[2]).length !== 2) p.missed.push(h[2]); t = t.replace(h[2], () => h[3]); } r.fulfill({ response: a, body: t });
  });
  if (o.live) await p.route('**/shop/catalog/slickwater.js*', async (r) => { const a = await r.fetch(); r.fulfill({ response: a, body: (await a.text()).replace("game: 'slickwater',", "game: 'slickwater', live: true,") }); });
  await p.addInitScript((s) => { try { if (!localStorage.getItem('slickwater:preview')) { localStorage.setItem('slickwater:preview', '1'); for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); } } catch (e) {} }, o.storage || {});
  await p.goto(GAME + '?test&manual&' + o.q, { waitUntil: 'load' }); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.waitForTimeout(300); return p;
}
const launch = () => chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const finish = async (b) => { await b.close(); console.log(ok + ' ok, ' + bad + ' failed'); process.exit(bad ? 1 : 0); };
module.exports = { open, launch, finish, res, HOOKS, BASE };
