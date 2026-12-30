/* WWII: Frontline: the sounds are made in a Worker, not between the frames (js/audio.js, sendOut). On the campaign's page and on Warzone's: all of them arrive, the
   same to the last sample as the page itself makes them. Then a browser with no Workers, one whose Worker breaks, one whose Worker never answers and one asked
   for everything at once half-way: all of them still arrive, each once.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/sounds.js */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', HOME = '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=nightdrop';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (url, how) => { const ctx = await b.newContext({ viewport: { width: 320, height: 200 } }), p = await ctx.newPage(); p.errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => p.errs.push(e.message)); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' }));
    await p.addInitScript((how) => { sessionStorage.setItem('ironveil:preview', '1'); sessionStorage.setItem('warzone:preview', '1'); localStorage.setItem('ironveil:terms', '1');
      const Wk = window.Worker; window.__asked = 0;
      if (how === 'none') delete window.Worker; else if (how === 'broken') window.Worker = function () { return new Wk('/no-such-file.js'); }; else if (how === 'silent') window.Worker = function () { return new Wk(URL.createObjectURL(new Blob([';']))); };
      else window.Worker = function (u) { __asked++; window.__from = String(u); return new Wk(u); }; }, how);
    await p.goto(BASE + url); await p.waitForFunction(() => window.__ready, null, { polling: 200 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); return p; };
  // starts the sound and waits until nothing is left to make: how long, how many, whether a Worker had them all the way, the longest the page stood still
  const make = (p, half) => p.evaluate(async (half) => { const A = MO.audio, t0 = performance.now(), o = { away: true, still: 0 }; A.init(); let last = performance.now(), st = A._stats(); if (half) { await new Promise((r) => setTimeout(r, 250)); o.left = A._stats().pending; A._drain(); }
    while ((st = A._stats()).pending && performance.now() - t0 < 120000) { if (!st.away) o.away = false; await new Promise((r) => setTimeout(r, 0)); const n = performance.now(); o.still = Math.max(o.still, Math.round(n - last)); last = n; }
    o.ms = Math.round(performance.now() - t0); o.built = st.built; o.total = st.total; o.twice = Object.keys(A._recipes).filter((n) => A._recipes[n].bufs.length !== A._recipes[n].vars); o.errors = MO.errors; return o; }, !!half);
  const same = (p) => p.evaluate(() => { const A = MO.audio, bad = [], rate = A._recipes.ui_click.bufs[0].sampleRate; let n = 0; for (const name of A._order) { const d = A._recipes[name]; d.bufs.forEach((buf, v) => { const r = A._render(name, v, rate); n++;
      if (buf.sampleRate !== r.sr || buf.length !== r.ch[0].length || buf.numberOfChannels !== r.ch.length || r.ch.some((c, i) => { const g = buf.getChannelData(i); for (let k = 0; k < c.length; k++) if (g[k] !== c[k]) return true; return false; })) bad.push(name + '#' + v); }); } return { compared: n, different: bad }; });
  for (const [name, url] of [['the campaign', HOME], ['Warzone', '/e63334287a3deaa3/warzone/?q=low']]) { const p = await open(url, 'watch'), r = await make(p); const w = await p.evaluate(() => [__asked, window.__from]);
    check(r.away && w[0] === 1 && /ironveil\/js\/audio\.js/.test(w[1]) && r.built === r.total && r.total > 150 && !r.twice.length, name + ': every sound made in a Worker', { ms: r.ms, sounds: r.built, 'page stood still for at most, ms': r.still }); const s = await same(p); check(s.compared > 150 && !s.different.length, name + ': the same sounds, sample for sample', s); check(!p.errs.length && !r.errors.length, name + ': no errors', p.errs.concat(r.errors)); await p.context().close(); }
  await Promise.all(['none', 'broken', 'silent'].map(async (how) => { const p = await open(HOME, how), r = await make(p); check(r.built === r.total && !r.twice.length && !p.errs.length, { none: 'no Workers in this browser', broken: 'the Worker breaks', silent: 'the Worker never answers' }[how] + ': all made here instead', { ms: r.ms, sounds: r.built, errors: p.errs }); await p.context().close(); }));
  { const p = await open(HOME, 'watch'), r = await make(p, true); check(r.left > 0 && r.built === r.total && !r.twice.length, 'everything asked for at once, half-way: each sound once', { left: r.left, sounds: r.built, twice: r.twice }); await p.context().close(); }
  await b.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
