/*
 * Agent 00X's first graphics and its pause menu: `node e63334287a3deaa3/blacktie/tests/pause-check.js [part]`.
 *   start   nothing chosen: Low on ChromeOS, a phone or a weak machine, Medium elsewhere; a choice always wins; Settings
 *           shows what is in use
 *   ask     Restart mission and Quit ask first, Esc and Go back do nothing; the checkpoint is still there after a no
 *   look    four sizes, both languages, with and without a checkpoint and with the question up: nothing over anything
 * SHOTS=<folder> keeps pictures.
 */
const { ok, page, run } = require('./lib');
const UA = { cros: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' };
run({
  async start(b) {
    const at = async (what, want, o) => {
      const p = await page(b, { q: 'none', touch: o.touch, init: o => {
        const put = (k, v) => Object.defineProperty(Navigator.prototype, k, { configurable: true, get: () => v }); put('deviceMemory', o.mem); put('hardwareConcurrency', o.cores); put('userAgentData', o.plat ? { platform: o.plat } : undefined); if (o.ua) put('userAgent', o.ua);
        if (o.saved && !localStorage.getItem('blacktie:settings')) localStorage.setItem('blacktie:settings', JSON.stringify({ quality: o.saved }));
      }, arg: o });
      const r = await p.evaluate(() => { document.getElementById('btnSettings').click(); return { on: RP.R.qname, shown: document.getElementById('sQ').value, kept: RP.settings.quality }; }); await p.context().close();
      console.log(what, JSON.stringify(r)); ok(r.on === want && r.shown === want, what + ': ' + want + ', and Settings says so', r); ok((r.kept || null) === (o.saved || null), what + ': nothing chosen for the player is saved as a choice', r);
    };
    await at('a Chromebook', 'low', { ua: UA.cros, mem: 8, cores: 8 }); await at('ChromeOS by its platform', 'low', { plat: 'Chrome OS', mem: 8, cores: 8 }); await at('4 GB', 'low', { mem: 4, cores: 8 }); await at('two cores', 'low', { mem: 8, cores: 2 });
    await at('an ordinary computer', 'medium', { mem: 8, cores: 4 }); await at('one that says nothing', 'medium', {}); await at('a phone', 'low', { touch: true, mem: 8, cores: 8 });
    await at('a Chromebook set to High', 'high', { ua: UA.cros, saved: 'high' }); await at('a fast one set to Low', 'low', { mem: 8, cores: 16, saved: 'low' });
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
