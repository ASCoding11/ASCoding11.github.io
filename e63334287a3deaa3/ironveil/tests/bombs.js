/* WWII: Frontline: a mortar bomb near you is fair in every mission that has them: heard coming down a second before it lands, shown with the arrow a grenade
   has, it hurts in the open and a wall between stops it.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/bombs.js */
const { chromium } = require('playwright');
const HOME = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/ironveil/?q=low&unlock&nocine&m=';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  for (const id of ['bridge', 'radiomast', 'crossroads', 'clocktower']) {
    const ctx = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(300000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(HOME + id); await p.waitForFunction(() => window.__ready); await p.evaluate(() => { window.requestAnimationFrame = () => 0; MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => /intro|play/.test(MO.mission.state));
    const r = await p.evaluate(() => {
      const P = MO.player, Ph = MO.phys, N = document.getElementById('h-nade'), bombs = MO.missions.current.bombs(), out = {}; __mo.step(30); MO.mission.state = 'play'; MO.enemies.clear(); MO.squad.clear();
      let said = null; const play = MO.audio.play; MO.audio.play = function (n) { if (n === 'incoming' && said === null) said = MO.time; return play.apply(this, arguments); }; let hurt = 0; P.damage = (d) => { hurt += d; };
      // some maps whistle as they send one, so a bomb put here by hand (nobody sent it) is heard only where the map does it as it falls
      const drop = (x, z, t) => { bombs.length = 0; hurt = 0; said = null; const t0 = MO.time; let shown = null, word = ''; bombs.push({ x: x, z: z, y: 0, t: t }); const mine = bombs[0]; while (MO.time - t0 < t + 0.3) { __mo.step(1); if (shown === null && N.classList.contains('on')) { shown = MO.time; word = N.lastChild.textContent; } if (!bombs.includes(mine)) break; bombs.length = 1; } const at = MO.time; for (let i = 0; i < 20; i++) { bombs.length = 0; __mo.step(1); } return { hurt: hurt, shown: shown === null ? -1 : at - shown, heard: said === null ? -1 : at - said, word: word, off: !N.classList.contains('on') }; };
      // in the open: where you start, or the nearest place with 3 m clear to one side
      const S = { x: P.pos.x, z: P.pos.z }; let open = null, wall = null; const eye = 1;
      for (let r = 0; r < 60 && !(open && wall); r += 1.5) for (let a = 0; a < 6.28; a += 0.4) { const x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; if (Math.abs(x) > 70 || Math.abs(z) > 70 || !Ph.walkable(x, z) || Ph.floor(x, 0.4, z, 0.3) > 0.1) continue;
        for (let b = 0; b < 6.28; b += 0.8) { const bx = x + Math.sin(b) * 3, bz = z + Math.cos(b) * 3; if (!Ph.walkable(bx, bz) || Ph.floor(bx, 1, bz, 0.2) > 0.1) continue; const c = Ph.los(bx, 0.6, bz, x, eye, z), c2 = Ph.los(bx, 0.5, bz, x, eye, z) || Ph.los(bx, 0.8, bz, x, eye, z);
          if (c && !open) open = [x, z, bx, bz]; if (!c && !c2 && !wall) wall = [x, z, bx, bz]; } }
      for (const [k, q] of [['open', open], ['wall', wall]]) { if (!q) { out[k] = null; continue; } P.pos.set(q[0], 0, q[1]); __mo.step(2); out[k] = drop(q[2], q[3], 2.4); }
      return { out: out, errors: MO.errors }; });
    const o = r.out.open, w = r.out.wall; check(o && o.hurt > 8, id + ': 3 m from you in the open, it hurts', o); check(w && w.hurt === 0, id + ': with a wall between, it does not', w);
    check(o && o.shown > 0.9 && o.shown < 1.7 && /incoming/i.test(o.word) && o.off, id + ': the arrow is there more than a second before, and goes after', o);
    if (/bridge|radiomast/.test(id)) check(o && o.heard > 0.9, id + ': and you hear it coming down', o); check(!errs.length && !r.errors.length, id + ': no errors', errs.concat(r.errors)); await ctx.close(); }
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
