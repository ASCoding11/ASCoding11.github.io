/*
 * Plays the real game from a script. Needs a web server on the repo's root:  python3 -m http.server 8971
 *
 *   node tests/play.js tests/smoke.js                       the quick check of everything: start, walk, run, shoot, take a car, drive
 *   OUT=/tmp/shots/a_ W=960 H=540 node tests/play.js my.js  pictures go to /tmp/shots/a_<name>.jpg
 *   TOUCH=1 W=844 H=390 …  a phone on its side · Q=low|medium|high · LIVE=1 the game's own loop runs too (slow here) · PORT=8972 · LANG=es
 *   NOTCH=59,59,21,0  what an iPhone with a notch keeps free on its left, right, bottom and top (with W=852 H=343; upright 0,0,34,59)
 *
 *   WS=$(cat ws)  uses a browser that is already open (tests/browser.js), which keeps the shaders it has built: a second script is ready much sooner
 *   INIT=file.js  runs in the page before anything else does (a counter, a stand-in)
 *
 * The script is the inside of an async function with: p (the Playwright page), shot(name), ev(fn, arg) (runs fn in the page), log(...), ok(what, test).
 * In the page, window.__RP__ (end of js/main.js) has: await start('new'|'load'), await go(x, z, yaw, { car, fresh }), sim(n) n steps of 1/60 s
 * drawing only the last, step(n) drawing all, press('fire', true/false), move(x, y) the left stick (y 1 = forward), look(dx, dy) the mouse, state().
 * Prints what failed (ok), errors from the page and from systems, and the time each system took (S.cost). Exit code 1 if anything failed.
 */
const { chromium } = require('playwright'), fs = require('fs'), E = process.env, OUT = E.OUT || '/tmp/play_';
(async () => {
  const b = E.WS ? await chromium.connect(E.WS) : await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-angle-features=enableParallelCompileAndLink'] }), touch = !!E.TOUCH, bad = [], errs = [], t0 = Date.now();
  const c = await b.newContext({ viewport: { width: +(E.W || 960), height: +(E.H || 540) }, hasTouch: touch, isMobile: touch }), p = await c.newPage();
  if (E.NOTCH) { const [left, right, bottom, top] = E.NOTCH.split(',').map(Number); await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { left, right, bottom: bottom || 0, top: top || 0 } }); }
  p.on('pageerror', e => { errs.push('PAGE ' + e.stack); if (errs.length === 200) { console.log([...new Set(errs)].slice(0, 6).join('\n') + '\nFAILED: the page breaks in every picture'); process.exit(1); } }); p.on('requestfailed', r => errs.push('FAILED ' + r.url())); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  // (glGetProgramiv …: Chromium's own, when a shader is thrown away while it is still being built, as when a street is left quickly; js/render.js, ahead, drops it from its list)
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|GL Driver Message|swiftshader|deprecat|glGetProgramiv: Program object expected/i.test(m.text())) errs.push(m.type() + ' ' + m.text().slice(0, 600)); });
  if (E.LANG === 'es') await p.addInitScript(() => localStorage.setItem('lang:v1', 'es')); if (E.INIT) await p.addInitScript({ path: E.INIT });
  await p.goto(`http://localhost:${E.PORT || 8971}/e63334287a3deaa3/slickwater/?test&q=${E.Q || 'medium'}${E.PART ? '&part=' + E.PART : ''}`, { timeout: 120000, waitUntil: 'domcontentloaded' }); const ready = await p.waitForFunction('window.__ready', null, { timeout: 150000 }).then(() => true, () => false);
  console.log(ready ? 'ready in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' : 'NEVER READY: ' + await p.evaluate(() => ((document.getElementById('ls') || {}).innerText || '').replace(/\s+/g, ' ').slice(-60) + '  waiting for: ' + (window.RP && RP.sys && RP.sys.waiting ? RP.sys.waiting() : 'the scripts') + '  lost: ' + JSON.stringify(window.RP && RP.lost))); if (!ready) bad.push('ready');
  const shot = n => p.screenshot({ path: OUT + n + '.jpg', type: 'jpeg', quality: 84, timeout: 90000 }), ev = (f, a) => p.evaluate(f, a), ok = (what, test) => { console.log((test ? 'ok   ' : 'FAIL ') + what); if (!test) bad.push(what); };
  if (ready) try { if (!E.LIVE) await ev(() => { (RP.Sharp || AutoRes).off(); });   // (it empties the canvas when it changes its size; a script that draws frame by frame could catch it empty)
    if (E.LIVE) await ev(() => { RP.live = true; }); await ev(() => { document.getElementById('fade').style.transition = 'none'; }); await (new (Object.getPrototypeOf(async function () {}).constructor)('p', 'shot', 'ev', 'log', 'ok', fs.readFileSync(process.argv[2] || __dirname + '/smoke.js', 'utf8')))(p, shot, ev, console.log, ok); } catch (e) { bad.push('script'); console.log('SCRIPT ' + e.message.slice(0, 800)); }
  const sys = await ev(() => window.RP && RP.sys ? { e: RP.sys.errors.slice(0, 6), c: RP.sys.cost(true) } : null).catch(() => null); if (sys) { if (sys.e.length) { bad.push('systems'); console.log('SYSTEMS', sys.e); } console.log('cost', sys.c); }
  if (errs.length) { bad.push('errors'); console.log([...new Set(errs)].slice(0, 12).join('\n')); }
  console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'all good', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
