/* WWII: Frontline: M opens the paper map in every mission, and it stays open. In December 2026 the red "Enemy attack" markers broke it on The Bridge
   and The Crossroads: the map took them for Warzone's strongpoints, stopped with an error and shut itself again, all game long.
   Also: no two names on the map are written over each other, in English and in Spanish.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/map.js [mission id ...] */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/', only = process.argv.slice(2);
const ALL = ['nightdrop', 'radiomast', 'bridge', 'railyard', 'clocktower', 'battery', 'crossroads', 'chateau'];
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
/* Where every name on the paper map is written, and which two are on top of each other by more than a pixel or three */
const watch = () => { const P = CanvasRenderingContext2D.prototype, F = P.fillText; window.__at = {}; P.fillText = function (t, x, y, ...a) { if (window.__rec && this.canvas.width === this.canvas.height && this.canvas.width > 300) { const m = this.measureText(t); __at[t + Math.round(x) + ',' + Math.round(y)] = [t, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]; } return F.call(this, t, x, y, ...a); }; };
const clash = () => { const n = Object.values(__at), out = []; n.forEach((A, i) => n.slice(i + 1).forEach((B) => { const w = Math.min(A[3], B[3]) - Math.max(A[1], B[1]), h = Math.min(A[4], B[4]) - Math.max(A[2], B[2]); if (w > 2 && h > 3) out.push(A[0] + ' on ' + B[0]); })); return { names: n.length, over: out }; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of ALL) { if (only.length && !only.includes(id)) continue;
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=' + id); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
    await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 });
    /* What is written on the paper map in one drawing of it (the fixed part is drawn once, into its own canvas) */
    await p.evaluate(() => { MO.player.god = true; const c = document.getElementById('h-mapc').getContext('2d'), F = c.fillText; window.__txt = []; c.fillText = function (t, ...a) { __txt.push(t); return F.call(this, t, ...a); }; });
    const on = () => p.evaluate(() => document.getElementById('h-map').classList.contains('on')), words = async () => { await p.evaluate(() => { __txt.length = 0; }); await p.waitForTimeout(500); return p.evaluate(() => [...new Set(__txt)]); };
    await p.keyboard.press('m'); await p.waitForTimeout(700); const a = await on(), t = a ? await words() : []; await p.keyboard.press('m'); await p.waitForTimeout(500); const b = await on();
    check(a && !b && !errs.length, id + ': M opens the map and M closes it', { open: a, closed: !b, errs: errs.slice(0, 2) }); check(!t.includes('Enemy attack'), id + ': no attack is marked on it before there is one');
    const foes = await p.evaluate(() => MO.missions.current.marks ? MO.missions.current.marks(MO.mission).filter((m) => m.foe).length : 0);
    if (foes) {      // an attack is on: its side is on the map too, inside the edges
      errs.length = 0; await p.evaluate(() => { const M = MO.mission, F = MO.missions.current.marks(M); window.__foe = F.filter((m) => m.foe)[0]; const f = M.foeSide; MO.hud.setMarks([M.foeSide(__foe.x, __foe.z, () => true)]); });
      await p.keyboard.press('m'); await p.waitForTimeout(700); const o = await on(), w = await words(); check(o && w.includes('Enemy attack') && !errs.length, id + ': with an attack on, the map opens and names its side', { open: o, words: w, errs: errs.slice(0, 2) });
      if (process.env.SHOT) await p.locator('#h-map').screenshot({ path: process.env.SHOT + id + '.png' }); }
    for (const lang of ['en', 'es']) {      // the map is drawn from new in each language (last: another page in front pauses the first one)
      const q = await ctx.newPage(); await q.addInitScript((l) => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('lang:v1', l); }, lang); await q.addInitScript(watch); await q.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
      await q.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=' + id); await q.waitForFunction(() => window.__ready, null, { timeout: 300000 });
      await q.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await q.waitForFunction(() => __mo.state() === 'play', null, { timeout: 60000 }); await q.evaluate(() => { MO.player.god = true; __rec = 1; });
      await q.keyboard.press('m'); await q.waitForTimeout(1200); const c = await q.evaluate(clash); check(c.names > 4 && !c.over.length, id + ': no name on the map is written over another (' + lang + ')', c); await q.close(); }
    await ctx.close(); }
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + String(e).slice(0, 300)); process.exit(1); });
