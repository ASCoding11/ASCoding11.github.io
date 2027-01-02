/* WWII: Frontline: F (melee), G (grenade) and R (reload) pressed while your hands are busy happen as soon as they can: F and G leave a reload
   off, at once, and what has gone in stays in; after a swap, a swing, a throw or the bolt they follow by themselves. In Warzone such a press
   does nothing, as before. And a gun with nothing left for it: the click brings up the other one. Real key events on a computer's size, the real player, gun and grenade, stepped by hand.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/hands.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + 'ironveil/?q=low&unlock&nocine&m=bridge'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 });
  const o = await p.evaluate(() => {
    const out = {}, P = MO.player, W = MO.weapon, I = MO.input, A = MO.actions, KEYS = ['KeyR', 'KeyF', 'KeyG', 'KeyQ', 'Enter'];
    const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
    for (let i = 0; i < 600 && __mo.state() !== 'play'; i++) __mo.step(1); MO.enemies.clear(); P.god = true; const at = P.pos.clone();
    MO.settings.autoReload = false;
    /* `keys` is [key, when] in seconds. Gives the times of the swings (f), throws (g: the pin), rounds (n), reloads begun and ended (r, e: with the rounds in the gun), the
       magazines in (m) and the bolt (u, d), the rounds in the gun and in the bag at the end, and the grenades */
    const run = (gun, secs, keys, x) => { x = x || {}; const dt = 1 / (x.fps || 60), q = [], L = { f: [], g: [], n: [], r: [], e: [], m: [], u: [], d: [], c: [], s: [] }, NAME = { nade_off: 'g', mag_in: 'm', bolt_up: 'u', bolt_down: 'd', dry: 'c' }, say = MO.hud.msg;
      for (const [k, t] of keys) q.push([t, k, true], [t + 0.06, k, false]); q.sort((a, b) => a[0] - b[0]);
      I.reset(); I.locked = true; A.reset(); W.reset([gun, gun === 1 ? 0 : 1]); MO.R.hideWeapon = false; if (x.nades !== undefined) W.nades = x.nades;
      if (x.left) for (const l of x.left) { W.ammo = l[0]; W.reserve = l[1]; W.swap(l === x.left[0] ? 1 : 0); for (let i = 0; i < 60; i++) W.update(1 / 60); }
      let t = -1.5, was = false, sh = P.shots; const play = MO.audio.play, mel = P.lunge, all0 = W.ammo + W.reserve;
      MO.audio.play = function (n, o) { if (NAME[n]) L[NAME[n]].push(+t.toFixed(2)); if (n === 'swing' && A.throwT < 0) L.f.push(+t.toFixed(2)); return play.apply(this, arguments); };
      MO.hud.msg = (m) => { L.s.push([+t.toFixed(2), m]); };
      for (; t < secs; t += dt) { while (q.length && q[0][0] <= t) { const e = q.shift(); key(e[1], e[2]); } I.poll(dt); P.pos.copy(at); P.update(dt); if (x.mp) { MO.mp = {}; window.WZ_ONLINE = !!x.net; } W.update(dt); A.update(dt); if (x.mp) { MO.mp = null; window.WZ_ONLINE = false; } I.endFrame();
        if (P.shots > sh) { sh = P.shots; L.n.push(+t.toFixed(2)); } if (W.reloading !== was) { was = W.reloading; L[was ? 'r' : 'e'].push([+t.toFixed(2), W.ammo]); } }
      MO.audio.play = play; MO.hud.msg = say; L.gun = W.mag; for (const c of KEYS) key(c, false); I.reset(); L.ammo = W.ammo; L.lost = all0 - W.ammo - W.reserve; L.nades = W.nades; L.asked = W.asked; return L; };
    const shot = ['Enter', -1.2], R = ['KeyR', 0], F = (t) => ['KeyF', t], G = (t) => ['KeyG', t], Q = (t) => ['KeyQ', t], fire = (t) => ['Enter', t];
    out.guns = [0, 1, 2].map((g) => ({ full: run(g, 4, [shot, R]), f: run(g, 3, [shot, R, F(0.5)]), g: run(g, 3, [shot, R, G(0.5)]), late: run(g, 3, [shot, R, F(1.45)]), lateG: run(g, 3, [shot, R, G(1.45)]), none: run(g, 4, [shot, R, G(0.5)], { nades: 0 }),
      swap: run(g, 3, [Q(0), F(0.2)]), swapG: run(g, 3, [Q(0), G(0.2)]), after: run(g, 4, [shot, R, F(0.5), ['KeyR', 0.9]]), then: run(g, 3, [shot, R, F(0.5), fire(1.4)]), swR: run(g, 4, [shot, F(0), ['KeyR', 0.2]]), qR: run(g, 3, [shot, F(0), ['KeyR', 0.1], Q(0.2)]),
      fg: run(g, 3, [F(0), G(0.2)]), gf: run(g, 4, [G(0), F(1.3)]), ff: run(g, 3, [F(0), F(0.6)]), dbl: run(g, 3, [F(0), F(0.15)]), dblG: run(g, 4, [G(0), G(0.2)]), mp: run(g, 4, [shot, R, F(0.5), G(0.8)], { mp: true }), slow: run(g, 3, [shot, R, F(0.5)], { fps: 15 }) }));
    MO.settings.autoReload = true; const dry = (g, k) => { const n = [30, 8, 5][g], gap = [0.09, 0.22, 1.2][g], t0 = -1.2, keys = []; for (let i = 0; i < n; i++) keys.push(['Enter', t0 + i * gap]); const end = t0 + (n - 1) * gap; return run(g, end + 9, keys.concat(k ? [[k, end + [1, 1, 1.3][g]]] : [])); };
    out.dry = [0, 1, 2].map((g) => [dry(g), dry(g, 'KeyF'), dry(g, 'KeyG')]); MO.settings.autoReload = false;
    out.bolt = { free: run(2, 4, [fire(0), fire(1.15)]), f: run(2, 4, [fire(0), F(0.2), fire(1.3), fire(2.3)]), g: run(2, 4, [fire(0), G(0.2)]), late: run(2, 4, [fire(0), F(0.9)]), r: run(2, 4, [fire(0), ['KeyR', 0.3]]) };
    /* `left`: the rounds in the gun in your hands and in the bag for it, then the same for the other one */
    const clicks = [fire(0), fire(1), fire(1.6), fire(2.2)], hold = [['Enter', 0]];
    out.empty = [0, 1, 2].map((g) => ({ other: run(g, 3, clicks, { left: [[0, 0], [5, 0]] }), bag: run(g, 3, clicks.slice(0, 1), { left: [[0, 0], [0, 10]] }), own: run(g, 5, clicks.slice(0, 1), { left: [[0, 10], [5, 5]] }), none: run(g, 3, clicks, { left: [[0, 0], [0, 0]] }),
      last: run(g, 3, [fire(0), fire(1.3)], { left: [[1, 0], [5, 0]] }), mp: run(g, 3, clicks, { left: [[0, 0], [5, 0]], mp: true }), mpNone: run(g, 3, clicks, { left: [[0, 0], [0, 0]], mp: true }),
      net: run(g, 3, clicks, { left: [[0, 0], [5, 0]], mp: true, net: true }), netNone: run(g, 3, clicks, { left: [[0, 0], [0, 0]], mp: true, net: true }) }));
    return out; });
  const near = (x, t) => x !== undefined && Math.abs(x - t) < 0.06;
  o.guns.forEach((g, i) => { const n = ['Thompson', 'M1', 'bolt rifle'][i], full = g.full.ammo;
    check(g.full.e.length === 1 && g.full.lost === 1 && full === [30, 8, 5][i], n + ': a reload left alone fills it', g.full.e);
    check(near(g.f.f[0], 0.5) && g.f.ammo === full - 1 && g.f.lost === 1, 'F half a second into it: you swing at once, no round is lost', [g.f.f, g.f.ammo]);
    check(g.g.g.length === 1 && g.g.g[0] < 1 && g.g.nades === 1 && g.g.lost === 1, 'G: a grenade', g.g.g);
    check(g.late.f.length === 1 && g.late.f[0] < 2 && g.late.ammo === full && g.late.lost === 1, 'F once the magazine (or the round) is in: it stays in', [g.late.f, g.late.ammo]); check(g.lateG.g.length === 1 && g.lateG.ammo === full && g.lateG.lost === 1, 'G the same', [g.lateG.g, g.lateG.ammo]);
    check(g.none.e.length === 1 && g.none.e[0][0] === g.full.e[0][0] && g.none.ammo === full, 'G with no grenades left does not stop the reload', g.none.e);
    check(g.after.r.length === 2 && g.after.ammo === full && g.after.lost === 1, 'R after the swing starts it again', g.after.r); check(g.then.n.length === 2 && near(g.then.n[1], 1.4), 'and the gun fires after a reload left off', g.then.n);
    check(g.swap.f.length === 1 && g.swap.f[0] < 0.65, 'F while you change guns: a swing when the gun is up', g.swap.f); check(g.swapG.g.length === 1, 'G too', g.swapG.g);
    check(g.swR.r.length === 1 && g.swR.ammo === full, 'R during a swing: a reload after it', g.swR.r); check(g.qR.r.length === 0, 'not for the other gun, if you change guns meanwhile', g.qR.r);
    check(g.fg.f.length === 1 && g.fg.g.length === 1, 'G during a swing: a throw after it', [g.fg.f, g.fg.g]); check(g.gf.g.length === 1 && g.gf.f.length === 1, 'F near the end of a throw: a swing after it', [g.gf.g, g.gf.f]);
    check(g.ff.f.length === 2 && g.dbl.f.length === 1 && g.dblG.g.length === 1, 'F twice near the end of a swing swings twice; a quick double tap of F or G does it once', [g.ff.f, g.dbl.f, g.dblG.g]);
    check(near(g.slow.f[0], 0.53) && g.slow.ammo === full - 1, 'the same at 15 frames a second', g.slow.f);
    check(!g.mp.f.length && !g.mp.g.length && g.mp.e.length === 1 && g.mp.ammo === full, 'Warzone: nothing stops a reload, as before', [g.mp.f, g.mp.e]);
    check(Object.values(g).every((r) => !r.asked), 'no press is left over'); });
  o.dry.forEach(([a, f, g], i) => { const full = [30, 8, 5][i]; check(a.n.length === full && a.r.length === 1 && a.ammo === full && f.r.length === 2 && f.f.length === 1 && f.ammo === full && f.lost === full && g.r.length === 2 && g.g.length === 1 && g.ammo === full && g.lost === full,
    ['Thompson', 'M1', 'bolt rifle'][i] + ' shot dry: it reloads by itself, and again after F or G in the middle', [a.r, f.r, g.r]); });
  const b = o.bolt, gap = +(b.free.n[1] - b.free.n[0]).toFixed(2);
  check(b.f.f.length === 1 && near(b.f.f[0], 0.2) && b.f.u.length >= 1 && b.f.u[0] > b.f.f[0] + 0.5, 'bolt rifle: F right after a shot swings at once, and the bolt is worked after it', [b.f.f, b.f.u, b.f.d]);
  check(b.f.n.length === 2 && b.f.n[1] - b.f.n[0] > gap && b.f.n[1] > b.f.d[0], 'so a swing is no way to skip the bolt', [gap, b.f.n]);
  check(b.g.g.length === 1 && b.g.d[0] < b.g.g[0] && b.g.lost === 1, 'G: the bolt first, then the grenade', [b.g.d, b.g.g]); check(near(b.late.f[0], 0.9), 'F with the bolt home: at once', b.late.f); check(b.r.r.length === 1 && b.r.r[0][0] < 1.3 && b.r.ammo === 5, 'R while you work it: a reload after it', b.r.r);
  o.empty.forEach((g, i) => { const mag = [30, 8, 5], n = ['Thompson', 'M1', 'bolt rifle'][i], me = mag[i], it = mag[i === 1 ? 0 : 1];
    check(g.other.gun === it && near(g.other.c[0], 0) && g.other.c.length === 1 && near(g.other.n[0], 1) && !g.other.s.length, n + ' with nothing left for it: the click brings up the other gun, and the next one fires that', [g.other.c, g.other.n, g.other.gun]);
    check(g.bag.gun === it, 'also when the other has rounds only in the bag', g.bag.gun); check(g.own.gun === me && g.own.r.length === 1 && g.own.ammo === Math.min(me, 10), 'with rounds in the bag it reloads instead', [g.own.r, g.own.ammo]);
    check(g.last.gun === it && g.last.n.length === (i ? 1 : 2) && g.last.c.length === 1, i ? 'the last round fires, the click after it changes guns' : 'the last round fires, and the trigger still held changes guns', [g.last.n, g.last.c, g.last.gun]);
    check(g.none.gun === me && g.none.c.length === 4 && g.none.s.length === 1 && !g.none.n.length, 'nothing in either: it clicks, says so once and stays in your hands', [g.none.c, g.none.s]);
    check(g.mp.gun === it && g.mp.c.length === 1 && near(g.mp.n[0], 1) && g.mpNone.gun === me && g.mpNone.s.length === 1, 'Warzone with online play off: the same', [g.mp.c, g.mp.n, g.mp.gun, g.mpNone.s]);
    check(g.net.gun === me && g.net.c.length === 4 && !g.net.n.length && !g.netNone.s.length, 'Warzone with online play on: it only clicks, as before', [g.net.c, g.net.gun]); });
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
