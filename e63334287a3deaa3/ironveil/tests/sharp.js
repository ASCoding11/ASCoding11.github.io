/* WWII: Frontline and Warzone: how sharp the picture is when you come in. ../autores.js lowers it on a slow computer and remembers that;
   a visit must start two steps sharper than the last one ended, and a slow computer must still lose them. About a minute; one browser, a computer's window.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/sharp.js */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  // [page, what the last visit left behind, how sharp this one must start]
  for (const [game, left, want] of [['ironveil', null, 1], ['ironveil', '0.5', 0.7], ['ironveil', '0.9', 1], ['warzone', '0.6', 0.8]]) {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 400 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript((left) => { try { for (const g of ['ironveil', 'warzone']) sessionStorage.setItem(g + ':preview', '1'); localStorage.setItem('ironveil:terms', '1'); if (left) localStorage.setItem('autores:' + location.pathname, left); } catch (e) {}
      // written down as autores.js starts, before any frame is drawn: slow frames count from then on, the loading ones too
      let auto; Object.defineProperty(window, 'AutoRes', { configurable: true, get: () => auto, set: (v) => { auto = v; window.__sharp = [v.scale, localStorage.getItem('autores:' + location.pathname)]; } });
      // a slow computer: every frame takes at least 45 ms
      const busy = () => { const t = performance.now(); while (performance.now() - t < 45); requestAnimationFrame(busy); }; requestAnimationFrame(busy); }, left);
    await p.route(/fonts\.(googleapis|gstatic)\.com|firebase|gstatic/, (r) => r.abort());
    await p.goto(BASE + '/e63334287a3deaa3/' + game + '/?q=low&unlock&nocine'); await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
    const got = await p.evaluate(() => window.__sharp), name = game + (left ? ', left at ' + left : ', first visit');
    check(got[0] === want && (got[1] === null ? !left : +got[1] === want), name + ': starts with the picture at ' + want, got);
    // and frames that slow bring it down as before
    const down = await p.waitForFunction((w) => AutoRes.scale < w, want, { timeout: 20000 }).then(() => true, () => false); check(down, name + ': a slow computer still steps down');
    check(!errs.length, name + ': no errors', errs); await ctx.close(); }
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all fine'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL the check stopped: ' + String(e).slice(0, 300)); process.exit(1); });
