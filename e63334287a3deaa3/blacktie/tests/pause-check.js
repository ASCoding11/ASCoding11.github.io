/*
 * Agent 00X's first graphics and its pause menu: `node e63334287a3deaa3/blacktie/tests/pause-check.js [part]`.
 *   start   nothing chosen: Low on ChromeOS, a phone, a weak machine or one with no graphics card, Medium elsewhere; a
 *           choice always wins; Settings shows what is in use
 *   slow    made-up frame times: Medium the game picked goes to Low once, at the next start, retry or title, with the run,
 *           armour and attachments kept; a fast computer, one long pause and a chosen Medium stay as they are
 *   ask     Restart mission and Quit ask first, Esc and Go back do nothing; the checkpoint is still there after a no
 *   look    four sizes, both languages, with and without a checkpoint and with the question up: nothing over anything
 * SHOTS=<folder> keeps pictures.
 */
const { ok, page, run } = require('./lib');
const UA = { cros: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' };
// what the browser says about itself (the checks run on a software renderer, so an ordinary computer has to be named)
const CARD = 'ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11 vs_5_0 ps_5_0, D3D11)';
const machine = o => {
  const put = (k, v) => Object.defineProperty(Navigator.prototype, k, { configurable: true, get: () => v }); put('deviceMemory', o.mem); put('hardwareConcurrency', o.cores); put('userAgentData', o.plat ? { platform: o.plat } : undefined); if (o.ua) put('userAgent', o.ua);
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { const get = C.prototype.getParameter; C.prototype.getParameter = function (n) { return n === 37446 ? o.card : get.apply(this, arguments); }; }
  if (o.saved && !localStorage.getItem('blacktie:settings')) localStorage.setItem('blacktie:settings', JSON.stringify({ quality: o.saved }));
  if (o.lang) localStorage.setItem('lang:v1', o.lang); localStorage.setItem('autores:' + location.pathname, String(o.res || 1));
};
run({
  async start(b) {
    const at = async (what, want, o) => {
      const p = await page(b, { q: 'none', touch: o.touch, init: machine, arg: Object.assign({ card: CARD }, o) });
      const r = await p.evaluate(() => { document.getElementById('btnSettings').click(); return { on: RP.R.qname, shown: document.getElementById('sQ').value, kept: RP.settings.quality }; }); await p.context().close();
      console.log(what, JSON.stringify(r)); ok(r.on === want && r.shown === want, what + ': ' + want + ', and Settings says so', r); ok((r.kept || null) === (o.saved || null), what + ': nothing chosen for the player is saved as a choice', r);
    };
    await at('a Chromebook', 'low', { ua: UA.cros, mem: 8, cores: 8 }); await at('ChromeOS by its platform', 'low', { plat: 'Chrome OS', mem: 8, cores: 8 }); await at('4 GB', 'low', { mem: 4, cores: 8 }); await at('two cores', 'low', { mem: 8, cores: 2 });
    await at('an ordinary computer', 'medium', { mem: 8, cores: 4 }); await at('one that says nothing', 'medium', {}); await at('a phone', 'low', { touch: true, mem: 8, cores: 8 });
    await at('a computer with no graphics card', 'low', { mem: 8, cores: 8, card: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)' }); await at('one drawn by llvmpipe', 'low', { mem: 8, cores: 8, card: 'llvmpipe (LLVM 15.0.7, 256 bits)' }); await at('one that hides its card', 'low', { mem: 8, cores: 8, card: '' }); await at('no graphics card, set to Medium', 'medium', { card: '', saved: 'medium' });
    await at('a Chromebook set to High', 'high', { ua: UA.cros, saved: 'high' }); await at('a fast one set to Low', 'low', { mem: 8, cores: 16, saved: 'low' });
  },
  async slow(b) {
    const open = o => page(b, { q: 'none', init: machine, arg: Object.assign({ card: CARD, mem: 8, cores: 4, res: 0.5 }, o) });
    const kit = () => { window.said = []; RP.on('sub', t => said.push(t)); window.feed = (ms, n) => { let k = 0; for (let i = 0; i < n; i++) { RP.watch(ms); if (RP.settings.autoLow) k++; } return k; }; window.now = () => [RP.R.qname, RP.settings.autoLow, RP.settings.quality, said.filter(t => /^The game is slow/.test(t)).length]; RP._noDraw = true; };
    const js = JSON.stringify, near = [];
    // what must not move it
    const tries = { 'a fast computer': [[16, 3000]], 'just quick enough': [[23, 3000]], 'one long pause': [[16, 400], [9000, 1], [16, 400], [4000, 1], [16, 400]], 'seven long frames': [[16, 400], [400, 7], [16, 400], [400, 7], [16, 400]], 'five slow seconds': [[16, 400], [40, 125], [16, 2000]], 'a slow start': [[900, 4], [16, 900]] };
    for (const k in tries) near.push([k, tries[k]]);
    let p = await open(); await p.evaluate(kit);
    for (const [k, f] of near) { const r = await p.evaluate(f => { __RP__.start('villa'); __RP__.step(1); RP.R.watch(16, false); f.forEach(a => feed(a[0], a[1])); return now(); }, f); ok(js(r) === js(['medium', false, null, 0]), k + ' stays on Medium', r); }
    // not in a menu, however slow
    let r = await p.evaluate(() => { RP.emit('wantPause'); feed(400, 60); const a = now(); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); feed(400, 60); return [a, now()]; }); ok(r.every(x => js(x) === js(['medium', false, null, 0])), 'nothing is judged in the pause menu or on the title', r); await p.context().close();
    // the resolution still has room to go down
    p = await open({ res: 0.8 }); await p.evaluate(kit); r = await p.evaluate(() => { __RP__.start('villa'); __RP__.step(1); feed(40, 600); return now(); }); ok(js(r) === js(['medium', false, null, 0]), 'slow, but the resolution can still go down: stays', r); await p.context().close();
    // chosen by the player
    p = await open({ saved: 'medium' }); await p.evaluate(kit); r = await p.evaluate(() => { __RP__.start('villa'); __RP__.step(1); feed(60, 600); feed(700, 40); return now(); }); ok(js(r) === js(['medium', false, 'medium', 0]), 'a chosen Medium stays', r); await p.context().close();
    // too slow: said once, nothing changes until the retry, and then the run goes on from its checkpoint
    const again = async (p, act) => { await Promise.all([p.waitForNavigation({ timeout: 120000 }), p.evaluate(act)]); await p.waitForFunction('window.__ready', null, { timeout: 120000 }); await p.evaluate(kit); };
    for (const [what, f] of [['under 40 a second for six seconds', [40, 400]], ['eight frames over a quarter of a second', [700, 16]]]) {
      p = await open(); await p.evaluate(kit);
      r = await p.evaluate(f => { const t = __RP__, G = RP.G; t.start('villa'); t.step(1); G.time = 80; G.player.armour = 90; for (const w in G.player.inv) if (RP.Weapons.DEFS[w].mag) G.player.inv[w].mods = { muzzle: 'silencer' }; G.player.pos.set(-171, 20.4, 8); t.step(4); feed(f[0], f[1]); feed(f[0], f[1]); t.step(30); RP.Run.falls = { at: 'villa:1', n: 2 };
        return { now: now(), cp: RP.Run.cp, on: G.running && !G.paused, kit: JSON.stringify(RP.Run.cpKit) }; }, f);
      ok(js(r.now) === js(['medium', true, null, 1]) && r.on && r.cp === 1, what + ': said once, and the mission goes on as it was', r);
      await again(p, () => { RP.emit('wantPause'); document.getElementById('pRestart').click(); });
      const q = await p.evaluate(() => { const $ = id => document.getElementById(id), a = { now: now(), note: !$('swapNote').hidden, go: !$('btnGoOn').hidden && document.activeElement.id }; $('btnGoOn').click(); const P = RP.G.player; __RP__.step(2); a.at = [RP.G.mission.id, RP.G.mission.step, Math.round(RP.G.time), Math.hypot(P.pos.x + 171, P.pos.z - 8) < 2, P.armour, RP.Run.falls.n]; a.kit = JSON.stringify(RP.Run.cpKit); feed(400, 100); a.then = now(); return a; });
      ok(js(q.now) === js(['low', true, null, 0]) && q.note && q.go === 'btnGoOn', what + ': the retry comes up on Low, says so, with Continue in hand', q); ok(js(q.at) === js(['villa', 1, 80, true, 90, 2]) && q.kit === r.kit, what + ': the checkpoint, the time, armour, attachments and falls are all there', [q.at, q.kit, r.kit]); ok(js(q.then) === js(['low', true, null, 0]), 'and nothing more happens', q.then);
      if (f[0] === 40) {   // the way back: Medium chosen in Settings, and never overruled again
        await again(p, () => { const $ = id => document.getElementById(id), s = $('sQ'); RP.emit('wantPause'); $('pSettings').click(); s.value = 'medium'; s.dispatchEvent(new Event('change', { bubbles: true })); $('setBack').click(); });
        r = await p.evaluate(() => { const n = !document.getElementById('swapNote').hidden; document.getElementById('btnGoOn').click(); __RP__.step(1); feed(60, 600); return [now(), n]; }); ok(js(r) === js([['medium', true, 'medium', 0], false]), 'Medium chosen in Settings stays from then on', r);
      }
      await p.context().close();
    }
    // chosen before the change came: Medium picked again in Settings keeps it, and the title is the other natural stop
    p = await open(); await p.evaluate(kit); r = await p.evaluate(() => { const $ = id => document.getElementById(id), s = $('sQ'); __RP__.start('villa'); __RP__.step(1); feed(700, 16); RP.emit('wantPause'); $('pSettings').click(); const shown = s.value; s.value = 'medium'; s.dispatchEvent(new Event('change', { bubbles: true })); $('setBack').click(); $('pRestart').click(); return [shown, now().slice(0, 3), RP.G.running]; }); ok(js(r) === js(['low', ['medium', true, 'medium'], true]), 'Settings shows Low is coming, and Medium chosen there stops it', r); await p.context().close();
    p = await open({ lang: 'es' }); await p.evaluate(kit); await p.evaluate(() => { __RP__.start('villa'); __RP__.step(1); feed(700, 16); }); await again(p, () => { RP.emit('wantPause'); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); });
    r = await p.evaluate(() => [now()[0], document.getElementById('swapNote').textContent, document.getElementById('btnGoOn').hidden]); ok(r[0] === 'low' && /^Los gráficos ahora/.test(r[1]) && r[2], 'quitting to the title: Low, said in Spanish, with no run to go on with', r); await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 120000 }); ok(await p.evaluate(() => document.getElementById('swapNote').hidden && RP.R.qname === 'low'), 'said once, and still Low next time');
    await p.context().close();
  },
  async ask(b) {
    const p = await page(b), r = await p.evaluate(() => {
      const t = __RP__, $ = id => document.getElementById(id), see = id => !!$(id) && $(id).offsetParent !== null, scr = () => (document.querySelector('.screen:not([hidden])') || {}).id || '', o = {}, act = () => document.activeElement.id, esc = () => { t.press('pause', true); t.step(1); t.press('pause', false); };
      const hit = id => { if ($(id)) $(id).click(); };
      RP._noDraw = true; t.start('villa'); RP.emit('wantPause'); o.fresh = [see('pRestart'), see('pAgain'), see('pAsk')]; hit('pQuit'); o.quit = [scr(), RP.G.running, see('pAsk'), see('pResume'), act()]; hit('pNo'); o.no = [scr(), RP.G.paused, see('pAsk'), see('pResume'), act()]; hit('pResume');
      RP.G.time = 80; RP.G.player.pos.set(-171, 20.4, 8); t.step(4); RP.emit('wantPause'); o.cp = [RP.Run.cp, see('pRestart'), see('pAgain')]; hit('pAgain'); o.again = [scr(), RP.G.mission.step, see('pYes')]; hit('pNo'); hit('pRestart'); o.kept = [RP.G.mission.step, Math.round(RP.G.time)];
      RP.emit('wantPause'); hit('pAgain'); hit('pYes'); o.over = [scr(), RP.G.mission.step, RP.Run.cp, Math.round(RP.G.time), RP.G.guards.filter(g => g.alive).length];
      RP.emit('wantPause'); hit('pQuit'); hit('pYes'); o.out = [scr(), RP.G.running, sessionStorage.getItem('blacktie:run')]; t.start('job-sprint'); t.step(60); RP.emit('wantPause'); hit('pAgain'); o.job = [scr(), Math.round(RP.G.time)]; return o; });
    // Esc on the question: back to the menu, not into the game
    await p.evaluate(() => { RP.emit('wantPause'); document.getElementById('pQuit').click(); }); await p.keyboard.down('Escape'); await p.evaluate(() => __RP__.step(1)); await p.keyboard.up('Escape'); await p.evaluate(() => __RP__.step(1));
    r.esc = await p.evaluate(() => [document.getElementById('pause').hidden, (document.getElementById('pAsk') || {}).hidden, RP.G.paused, RP.G.running]);
    console.log('ask', JSON.stringify(r)); const eq = (a, w) => JSON.stringify(a) === JSON.stringify(w);
    ok(eq(r.fresh, [false, true, false]), 'before a checkpoint: Restart mission alone', r.fresh); ok(eq(r.quit, ['pause', true, true, false, 'pNo']), 'Quit asks, with Go back in hand', r.quit); ok(eq(r.no, ['pause', true, false, true, 'pQuit']), 'Go back: the menu as it was', r.no);
    ok(eq(r.cp, [1, true, true]) && eq(r.again, ['pause', 1, true]), 'at a checkpoint both, and Restart mission asks', [r.cp, r.again]); ok(eq(r.kept, [1, 80]), 'a no leaves the checkpoint', r.kept); ok(eq(r.over, ['', 0, 0, 0, 9]), 'a yes starts the mission from its beginning', r.over);
    ok(eq(r.out, ['title', false, null]), 'Quit, yes: the title', r.out); ok(eq(r.job, ['', 0]), 'a job starts again at once', r.job); ok(eq(r.esc, [false, true, true, true]), 'Esc on the question goes back to the menu', r.esc);
  },
  async look(b) {
    for (const [w, h, touch] of [[1366, 768], [844, 390, true], [667, 375, true], [390, 844, true]]) for (const lang of ['en', 'es']) {
      const p = await page(b, { w, h, touch, init: l => localStorage.setItem('lang:v1', l), arg: lang }), name = w + 'x' + h + '-' + lang;
      for (const at of ['start', 'checkpoint', 'quit', 'again', 'free', 'job']) {
        const r = await p.evaluate(at => { const t = __RP__, $ = id => document.getElementById(id); RP._noDraw = true; if (at === 'start') t.start('villa'); if (at === 'free') t.start('free'); if (at === 'job') t.start('job-high'); if (at === 'checkpoint') { $('pResume').click(); RP.G.player.pos.set(-171, 20.4, 8); } t.step(20); RP.emit('wantPause'); if (at === 'quit') $('pQuit').click(); if (at === 'again') $('pAgain').click();
          const card = document.querySelector('#pause .card'), C = card.getBoundingClientRect(), S = $('pause'), seen = [...card.querySelectorAll('.btn, h2, #pObj, #pHint, #pGoals, #pAsk p')].filter(e => e.offsetParent !== null), q = seen.map(e => e.getBoundingClientRect()), out = [];
          seen.forEach((e, i) => { if (e.scrollWidth > e.clientWidth + 2) out.push('cut: ' + e.textContent); if (q[i].left < C.left || q[i].right > C.right || q[i].bottom > C.bottom + 1) out.push('outside: ' + e.textContent.slice(0, 30)); for (let j = 0; j < i; j++) if (Math.min(q[i].right, q[j].right) - Math.max(q[i].left, q[j].left) > 1 && Math.min(q[i].bottom, q[j].bottom) - Math.max(q[i].top, q[j].top) > 1) out.push(e.textContent.slice(0, 20) + ' over ' + seen[j].textContent.slice(0, 20)); if (e.matches('.btn') && q[i].height < 34) out.push('small: ' + e.textContent); });
          if (card.scrollHeight > card.clientHeight) out.push('the card scrolls'); return { out, over: Math.round(S.scrollHeight - S.clientHeight), wide: document.documentElement.scrollWidth - innerWidth, h: Math.round(C.height) }; }, at);
        console.log(name, at, JSON.stringify(r)); ok(!r.out.length && r.wide <= 0 && r.over <= 0, name + ' ' + at + ': all of it on the screen, nothing over anything', r);
        if (process.env.SHOTS) { await p.evaluate(() => { RP._noDraw = false; RP.R.draw(0.016); RP._noDraw = true; }); await p.screenshot({ path: process.env.SHOTS + '/pause-' + name + '-' + at + '.png', timeout: 120000 }); }
      }
      await p.context().close();
    }
  }
});
