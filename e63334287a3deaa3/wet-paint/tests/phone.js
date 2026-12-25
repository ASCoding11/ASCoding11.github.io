// Wet Paint on a phone, what the other checks don't look at: short upright screens, the thumb-stick (walking is the whole ring, running a push past it), the
// notch, coming back from another app, graphics taken away by the phone, and the crowd to hide in.
//   python3 -m http.server 8123 (repo root), then NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/phone.js     SHOTS=<folder>: pictures
const { chromium } = require('playwright'), BASE = process.env.BASE || 'http://localhost:8123', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const ok = (v, t, x) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + t + (x === undefined ? '' : '   ' + JSON.stringify(x))); };
  async function open(w, h, lang, insets) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => ok(false, w + 'x' + h + ' page error', e.message)); p.cdp = await c.newCDPSession(p);
    if (insets) await p.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await p.route(/firebase|gstatic|googleapis\.com\/identity/, r => r.abort()); await p.addInitScript(l => { localStorage.setItem('lang:v1', l); localStorage.setItem('wetpaint:levels', '{"thief":[9,9,9,9],"guard":[9,9,9,9]}'); }, lang);
    await p.goto(BASE + '/e63334287a3deaa3/wet-paint/', { timeout: 120000 }); await p.waitForFunction(() => window.WP && WP.museum && !document.getElementById('ls'), null, { polling: 100, timeout: 120000 });
    // time passes only when it is asked to
    await p.evaluate(() => { AutoRes.off(); window.requestAnimationFrame = () => 0; WP.twist.only = 'none'; window.play = lv => { const J = WP.museum.job; J.list(); document.getElementById('sideThief').click(); document.querySelectorAll('#levels button')[lv].click(); J.start(); WP.museum.step(.05); }; });
    p.shot = n => SHOTS ? p.screenshot({ path: SHOTS + '/phone-' + w + 'x' + h + lang + '-' + n + '.png' }) : null; return p;
  }
  const inside = s => `(() => { const q = document.querySelector('${s}').getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight; })()`;
  const tests = {
    async upright() {
      for (const [w, h, lang] of [[320, 460, 'en'], [360, 512, 'es']]) { const p = await open(w, h, lang), n = w + 'x' + h + ' upright: ';
        ok(await p.evaluate(inside('#go')), n + 'Play is in sight on the start card');
        let e; for (let k = 0; k < 5 && !(e && e.on); k++) { if (k) await p.waitForTimeout(1000);      // (on a busy computer the painting may still be on its way)
        e = await p.evaluate(() => { play(0); const M = WP.museum, J = M.job; J.wanted.forEach(q => { q.step = 1; }); for (let i = 0; i < 80 && !WP.easel.on; i++) { M.keys.act = true; M.keys.tap = i === 8; M.step(.05); } M.keys.act = false; const q = document.getElementById('ePaint').getBoundingClientRect(); return { on: WP.easel.on, w: Math.round(q.width), h: Math.round(q.height), all: [...document.querySelectorAll('#easel button')].filter(t => t.getClientRects().length && (t.getBoundingClientRect().right > innerWidth + 1 || t.getBoundingClientRect().bottom > innerHeight + 1)).length }; }); }
        await p.shot('easel'); ok(e.on && Math.max(e.w, e.h) >= 130 && Math.min(e.w, e.h) >= 90 && !e.all, n + 'the paper is big enough to paint on, and every button of the easel is on the screen', e);
        await p.evaluate(() => { WP.easel.shut(); WP.museum.showMap(true); }); await p.shot('map'); ok(await p.evaluate(inside('#mapClose')), n + 'Close is on the screen on the map page'); await p.context().close(); }
    },
    async stick() {
      const p = await open(750, 340, 'en'), t = (type, x, y) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] }), go = () => p.evaluate(() => { for (let i = 0; i < 30; i++) WP.museum.step(.05); return { speed: +WP.museum.info().moving.toFixed(1), run: document.getElementById('nub').classList.contains('run') }; });
      await p.evaluate(() => { play(0); WP.museum.put(22.5, 30, 0); });
      const push = async (x, y, dx, dy) => { await p.evaluate(() => WP.museum.put(29, 21, Math.PI)); await t('touchStart', x, y); await t('touchMove', x + dx / 2, y + dy / 2); await t('touchMove', x + dx, y + dy); await p.waitForTimeout(150); const r = await go(); await t('touchEnd'); return r; };
      const a = await push(130, 220, 0, -40), c = await push(130, 220, 0, -58), d = await push(130, 220, 0, -85), e = await push(40, 220, -36, 0), r = await p.evaluate(() => { for (let i = 0; i < 20; i++) WP.museum.step(.05); return { speed: WP.museum.info().moving, run: document.getElementById('nub').classList.contains('run') }; });
      ok(a.speed > 0.8 && a.speed < 2 && !a.run, 'a push of 40 px walks at full pace', a); ok(c.speed < 2 && !c.run, 'the edge of the ring is still walking', c); ok(d.speed > 2.5 && d.run, 'a push well past the ring runs, and the stick shows it', d);
      ok(e.run, 'a thumb that lands 40 px from the edge of the glass can still run that way', e); ok(r.speed < 0.2 && !r.run, 'letting go stops it', r); await p.context().close();
    },
    async notch() {
      const p = await open(750, 340, 'en', { left: 47, right: 47, bottom: 21, top: 0 });
      const q = await p.evaluate(() => { const r = document.querySelector('#jobCard .paper').getBoundingClientRect(), g = document.getElementById('go').getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, go: innerHeight - g.bottom }; }); ok(q.left >= 47 && q.right >= 47 && q.go >= 21, 'the start card keeps off the notch and the home bar', q);
      const m = await p.evaluate(() => { play(0); const M = WP.museum, out = []; for (const a of [0, 1, 2, 3, 4, 5]) { M.turn(a, 0.17); M.step(.05); M.frame(.05); const e = document.getElementById('pin'), r = e.getBoundingClientRect(); if (e.classList.contains('on') && e.classList.contains('off')) out.push(Math.round(Math.min(r.left + r.width / 2, innerWidth - r.left - r.width / 2))); } return out; });
      ok(m.length && m.every(v => v >= 47 + 24), 'the marker at the edge of the screen is clear of it, too', m); await p.context().close();
    },
    async away() {
      const p = await open(667, 325, 'en'), hide = on => p.evaluate(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on), map = () => p.evaluate(() => !document.getElementById('mapview').hidden);
      await hide(true); await hide(false); ok(!await map(), 'leaving at the start card changes nothing');
      await p.evaluate(() => play(0)); await hide(true); await hide(false); ok(await map(), 'whoever comes back to a round alone finds it stopped behind the map'); await p.evaluate(() => WP.museum.showMap(false));
      const gone = await p.evaluate(async () => { const x = WP.museum.renderer.getContext().getExtension('WEBGL_lose_context'), wait = t => new Promise(r => setTimeout(r, t)); x.loseContext(); await wait(400); const a = { map: !document.getElementById('mapview').hidden, msg: !document.getElementById('glost').hidden }; await wait(7000); a.late = !document.getElementById('glost').hidden; x.restoreContext(); await wait(1500); a.back = document.getElementById('glost').hidden; WP.museum.showMap(false); WP.museum.render(); a.calls = WP.museum.info().calls; return a; });
      await p.shot('restored'); ok(gone.map && !gone.msg, 'the round stops when the phone takes the graphics', gone); ok(gone.late, 'and says so when they do not come back'); ok(gone.back && gone.calls > 20, 'and goes on when they do'); await p.context().close();
    },
    async mild() {                 // the first level: heard running twice, and still no chase
      const p = await open(667, 325, 'en');
      const r = await p.evaluate(() => { const M = WP.museum, J = M.job, said = []; J.saved.thiefRounds = 5; play(0); M.put(22.5, 22, 0); let chase = 0, best = 0; const g = J.guards.find(g => !g.p.gone), el = document.getElementById('toast');
        for (let i = 0; i < 900; i++) { const run = i < 40 || (i > 260 && i < 300); g.p.x = M.pos.x + 3; g.p.z = M.pos.z; M.keys.run = M.keys.right = run && i % 40 < 20; M.keys.left = run && i % 40 >= 20; if (M.keys.left) M.keys.run = true; M.step(.05); if (g.mode === 'chase') chase++; best = Math.max(best, g.sus); const t = el.textContent; if (said[said.length - 1] !== t) said.push(t); } return { chase, best: +best.toFixed(2), wary: J.info().wary, said }; });
      ok(r.said.filter(t => /heard you run/.test(t)).length >= 1, 'on the first level a guard comes to look at somebody who runs', r); ok(!r.chase && !r.wary && !r.said.some(t => /know your face/.test(t)), 'and running alone never starts a chase there');
      await p.context().close();
    }
  };
  const want = process.argv.slice(2); for (const k in tests) if (!want.length || want.includes(k)) await tests[k]().catch(e => ok(false, k + ' stopped', e.message.slice(0, 300)));
  console.log(bad ? bad + ' failed' : 'all right'); await b.close(); process.exit(bad ? 1 : 0);
})();
