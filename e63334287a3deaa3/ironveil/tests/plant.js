/* WWII: Frontline: while you hold E at a charge, a paper or a wire the gun goes down and your hands do that job (work.js); let go, finish, die
   or walk off and the gun is back. A reload or a throw under way is finished first. How long the job takes has not changed. The real E key and
   the real player on a computer's size, stepped by hand; then what each mission asks the hands to do; then Warzone, which has none of it.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/plant.js */
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const errs = [], open = async (path) => {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + path); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); return p; };
  const mission = async (m) => { const p = await open('ironveil/?q=low&unlock&nocine&m=' + m);
    await p.evaluate(() => { MO.R.render = () => {}; __mo.deploy(false); }); await p.waitForFunction(() => MO.mission.state !== 'title', null, { timeout: 60000 }); return p; };

  const p = await mission('nightdrop');
  const o = await p.evaluate(() => {
    const out = {}, P = MO.player, W = MO.weapon, M = MO.mission, A = MO.actions, WK = MO.work || {}, T = window.__mo, dt = 1 / 30, list = MO.level.targets, t = list[0];
    const key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
    for (let i = 0; i < 600 && T.state() !== 'play'; i++) T.step(1); MO.enemies.clear(); MO.input.locked = true; MO.settings.autoReload = false;
    let spot = null; for (let a = 0; a < 6.28 && !spot; a += 0.2) for (const r of [1.3, 1.6, 2]) { const x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; if (!spot && MO.phys.walkable(x, z)) spot = [x, z]; }
    const go = () => { MO.enemies.clear(); T.tp(spot[0], spot[1], Math.atan2(-(t.x - spot[0]), -(t.z - spot[1]))); };
    const seen = () => Object.values(WK.sets || {}).filter((s) => s && s.root.visible).length, now = () => ({ stow: +W.stowK.toFixed(2), hands: seen(), kind: WK.kind });
    const step = (s) => T.step(Math.round(s / dt)); const fresh = () => { for (const c of ['KeyE', 'KeyG', 'KeyR', 'Enter']) key(c, false); go(); step(2.5); };
    P.god = true; fresh(); out.rest = now();
    /* let go half way */
    key('KeyE', true); step(0.1); out.soon = now(); step(0.9); out.half = now(); out.k = +(M.workK || 0).toFixed(2);
    let n = P.shots; key('Enter', true); step(0.3); key('Enter', false); out.fired = P.shots - n; key('KeyE', false); step(0.5); out.back = now();
    n = P.shots; key('Enter', true); step(0.3); key('Enter', false); out.fires = P.shots - n;
    /* every job, held to the end but not quite */
    out.kinds = {}; const was = t.work; for (const k of ['charge', 'papers', 'flare', 'cut']) { t.work = k; WK.reset && WK.reset(); fresh(); key('KeyE', true); const seenAt = []; for (let i = 0; i < 6; i++) { step(0.36); seenAt.push(seen()); } out.kinds[k] = [WK.kind, seenAt]; } t.work = was; WK.reset && WK.reset();
    /* walked off */
    fresh(); key('KeyE', true); step(1); T.tp(spot[0] + 8, spot[1] + 8, 0); step(0.5); out.off = now();
    /* a reload under way ends first, and loses nothing */
    fresh(); W.ammo = 3; const all = W.ammo + W.reserve; key('KeyR', true); step(0.1); key('KeyR', false); step(0.2); out.rel = W.reloading; key('KeyE', true); step(0.3); out.during = Object.assign(now(), { rel: W.reloading });
    let i = 0; while (W.reloading && i++ < 150) T.step(1); key('KeyE', false); step(1); out.full = [W.ammo, W.mag, W.ammo + W.reserve - all]; out.relEnd = now();
    /* a grenade already on its way */
    fresh(); W.nades = 2; key('KeyG', true); step(0.1); key('KeyG', false); step(0.1); out.thr = A.throwT >= 0; key('KeyE', true); step(0.1); out.thrHands = seen(); for (i = 0; i < 90 && A.throwT >= 0; i++) T.step(1); key('KeyE', false); step(1); out.thrEnd = now(); out.nades = W.nades;
    /* down with it in your hands */
    fresh(); key('KeyE', true); step(1); P.god = false; P.damage(999, P.pos.x + 3, P.pos.z, 'gun'); step(0.1); out.dead = Object.assign(now(), { alive: P.alive }); key('KeyE', false);
    return out; });
  check(o.rest.stow === 0 && !o.rest.hands, 'standing by it, the gun is up and nobody is doing anything', o.rest);
  check(o.soon.stow > 0.05 && o.soon.stow < 0.95, 'E held for a tenth of a second: the gun is on its way down', o.soon.stow);
  check(o.half.stow === 1 && o.half.hands === 1 && o.half.kind === 'charge', 'a second in: the gun is down and the hands set the charge', [o.half, o.k]);
  check(o.fired === 0, 'the trigger does nothing with your hands full', o.fired);
  check(o.back.stow === 0 && !o.back.hands && o.fires > 0, 'let go: half a second later the gun is up and fires', [o.back, o.fires]);
  for (const k in o.kinds) check(o.kinds[k][0] === k && o.kinds[k][1].every((n) => n === 1), 'the hands know the job: ' + k, o.kinds[k]);
  check(o.off.stow === 0 && !o.off.hands, 'gone from there with E still down: the gun is back', o.off);
  check(o.rel && o.during.rel && !o.during.hands && o.full[0] === o.full[1] && o.full[2] === 0, 'a reload under way is finished first and loses no rounds', [o.during, o.full]);
  check(o.relEnd.stow === 0 && !o.relEnd.hands, '... and the gun is up after it', o.relEnd);
  check(o.thr && !o.thrHands && o.nades === 1 && o.thrEnd.stow === 0 && !o.thrEnd.hands, 'so is a grenade: thrown once, then the gun', [o.thrHands, o.nades, o.thrEnd]);
  check(!o.dead.alive && !o.dead.hands && o.dead.stow === 0, 'shot while at it: no hands left hanging there', o.dead);
  const e = await p.evaluate(() => { const P = MO.player, W = MO.weapon, T = window.__mo, M = MO.mission, t = MO.level.targets[0]; __mo.deploy(false); return MO.errors.filter((x) => /working hands/.test(x)); });
  check(!e.length, 'all four jobs could be built', e);
  await p.waitForFunction(() => MO.player.alive && MO.mission.state !== 'title', null, { timeout: 60000 });
  const d = await p.evaluate(() => { const P = MO.player, W = MO.weapon, T = window.__mo, M = MO.mission, t = MO.level.targets[0], key = (c, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c }));
    for (let i = 0; i < 600 && T.state() !== 'play'; i++) T.step(1); MO.enemies.clear(); MO.input.locked = true; P.god = true; const first = W.stowK;
    let spot = null; for (let a = 0; a < 6.28 && !spot; a += 0.2) for (const r of [1.3, 1.6, 2]) { const x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; if (!spot && MO.phys.walkable(x, z)) spot = [x, z]; }
    T.tp(spot[0], spot[1], Math.atan2(-(t.x - spot[0]), -(t.z - spot[1]))); T.step(20); key('KeyE', true); let n = 0; while (!t.planted && n++ < 200) T.step(1); T.step(1); const at = W.stowK; T.step(14); key('KeyE', false);
    return { first, secs: +(n / 30).toFixed(2), planted: !!t.planted, at: +at.toFixed(2), end: W.stowK, hands: Object.values(MO.work ? MO.work.sets : {}).filter((s) => s && s.root.visible).length }; });
  check(d.first === 0, 'sent in again: the gun is in your hands', d.first);
  check(d.planted && d.secs > 2.3 && d.secs < 2.55, 'the job takes the 2.4 seconds it always did', d.secs);
  check(d.at > 0.5 && d.end === 0 && !d.hands, 'done: the hands go down, the gun comes up', d);
  await p.context().close();

  /* what each mission asks for (two at a time) */
  const want = { battery: ['flare'], bridge: ['cut', 'cut'], chateau: ['papers', 'papers'], railyard: [] };
  for (const pair of [['battery', 'bridge'], ['chateau', 'railyard']]) await Promise.all(pair.map(async (m) => { const q = await mission(m);
    const r = await q.evaluate(() => ({ w: MO.level.targets.filter((t) => t.work && t.work !== 'charge').map((t) => t.work), sets: Object.values(MO.work ? MO.work.sets : {}).filter(Boolean).length, e: MO.errors.slice(-2) }));
    check(JSON.stringify(r.w) === JSON.stringify(want[m]) && r.sets > 0 && !r.e.length, m + ': the right job for what is there', [r.w, r.sets, r.e]); await q.context().close(); }));
  const w = await open('warzone/?map=bridge'); const wz = await w.evaluate(() => [!!MO.mp, !!MO.work]); check(wz[0] && !wz[1], 'Warzone is left as it was', wz);
  check(!errs.length, 'no script errors', errs);
  await browser.close(); console.log(failed ? '\n' + failed + ' failed' : '\nall good'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
