/*
 * What tests/cars-check.js doesn't say: how a car moves on its springs, how it lets go, and what damage does to it. Prints a table; exit 1 when a class of
 * car has lost its character or damage does nothing. Web server as there.      node tests/cars-feel.js [kind ...]
 *   dive, squat, roll   degrees the body leans: full brakes from 80 km/h, full throttle from standing, half lock at 50 km/h
 *   settle              seconds until it stands level again after braking to a stop
 *   warn                wheel turned slowly further and further at 70 km/h: how far the slip grows (degrees) from 90 % of its best grip to the best: what one feels before it lets go
 *   after               the grip left at the end of that, as a part of the best (1: it doesn't fall off at all)
 *   spin                the largest slide meanwhile, throttle down
 *   power               full throttle out of a tight corner (25 km/h, 60 % lock): the largest slide, degrees
 *   lift                throttle let go in a bend at 90 km/h: how much further it turns in (degrees of slide)
 *   weave               left, right, left at 60 km/h, a second each: how far it gets off a straight line (m): how nimble it is
 *   60 / 30 / 12 hp     how long 0 to 60 km/h takes at that health, times what it takes when whole
 *   pull                m it wanders in 100 m, wheel straight, after a hard hit on one front corner (55 km/h, half the front, into a wall)
 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 400)); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/cars.html?test=1&q=low'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.evaluate(() => { window.__pause = true; });
  const kinds = process.argv.length > 2 ? process.argv.slice(2) : ['saloon', 'cab', 'hatch', 'suv', 'sports', 'muscle', 'duchess', 'pickup', 'van', 'boxtruck', 'bus', 'motorbike'], rows = [], bad = [];
  for (const k of kinds) rows.push(await p.evaluate(kind => {
    const V = RP.Vehicles, S = 1 / 60, D = 180 / Math.PI, t = V.type(kind), o = { kind }, top = q => Math.min(q / 3.6, t.top * 0.8); let v;
    const at = (x, z, yaw, sp) => { V.clear(); v = V.spawn(kind, x, z, yaw || 0); v.wild = true; v.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0 }; v.vx = Math.sin(v.yaw) * (sp || 0); v.vz = Math.cos(v.yaw) * (sp || 0); return v; }, run = (n, f) => { for (let i = 0; i < n; i++) { V.step(S); if (f && f(i) === false) return i + 1; } return n; };
    const slip = () => Math.abs(v.slip) * D, g = () => Math.abs(v.w * Math.hypot(v.vx, v.vz)) / 9.81;
    at(-200, -100, 0, top(80)); run(20); o.dive = 0; v.ctl.throttle = -1; run(600, () => { o.dive = Math.max(o.dive, Math.abs(v.pitch) * D); return v.v > 0.3; }); v.ctl.throttle = 0; v.ctl.brake = 1; let last = 0; run(240, i => { if (Math.abs(v.pitch) * D > 0.25) last = i; }); o.settle = last * S;
    at(-200, -200, 0, 0); run(30); v.ctl.throttle = 1; o.squat = 0; run(90, () => { o.squat = Math.max(o.squat, Math.abs(v.pitch) * D); });
    at(-200, -100, 0, top(50)); v.ctl.steer = 0.5; o.roll = 0; run(150, () => { v.ctl.throttle = v.v < top(50) ? 0.6 : 0; o.roll = Math.max(o.roll, Math.abs(v.roll) * D); });
    at(-200, -200, 0, top(70)); const L = []; run(360, i => { v.ctl.steer = Math.min(1, i / 300); v.ctl.throttle = v.v < top(70) ? 1 : 0; L.push([g(), slip(), v.steer * D]); }); const sm = L.map((q, i) => { const w = L.slice(Math.max(0, i - 8), i + 9); return w.reduce((x, y) => x + y[0], 0) / w.length; }), best = Math.max(...sm.slice(10, 340)), ib = sm.indexOf(best), i9 = sm.findIndex((q, i) => i > 10 && q > best * 0.9);
    o.warn = Math.abs(L[ib][2] - L[i9][2]); o.after = sm[345] / best; o.best = best; o.spin = Math.max(...L.map(q => q[1]));
    at(-200, -100, 0, top(25)); v.ctl.steer = 0.6; v.ctl.throttle = 1; o.power = 0; run(150, () => { o.power = Math.max(o.power, slip()); });
    at(-200, -200, 0, top(90)); v.ctl.steer = 0.45; v.ctl.throttle = 0.7; run(70); const s0 = slip(); v.ctl.throttle = 0; o.lift = 0; run(60, () => { o.lift = Math.max(o.lift, slip() - s0); });
    at(-200, -200, 0, top(60)); let lo = 0, hi = 0; run(180, i => { v.ctl.throttle = v.v < top(60) ? 0.7 : 0; v.ctl.steer = i < 60 || i >= 120 ? 1 : -1; lo = Math.min(lo, v.pos.x + 200); hi = Math.max(hi, v.pos.x + 200); }); o.weave = hi - lo;
    const up = hp => { at(-200, -300, 0, 0); v.hp = hp; v.ctl.throttle = 1; return run(1800, () => v.v < top(60)) * S; }; const u = up(100); o.h60 = up(60) / u; o.h30 = up(30) / u; o.h12 = up(12) / u;
    at(29.5 + t.wid * 0.15, 172 - t.len, 0, top(55)); /* (the wall ends at x 30) */ run(60); o.hit = 100 - v.hp; const T0 = v.tyres.slice(), be = v.bend || 0, hp = v.hp, bits = v.bits, bk = v.brk; at(-200, -200, 0, top(50)); v.tyres = T0; v.bend = be; v.hp = hp; v.brk = bk; const z0 = v.pos.z; run(900, () => { v.ctl.throttle = v.v < top(50) ? 0.6 : 0; return v.pos.z - z0 < 100 && Math.abs(v.pos.x + 200) < 60; }); o.pull = v.pos.x + 200; o.flat = 4 - T0.reduce((x, y) => x + y, 0); o.bend = be * D; V.clear(); return o;
  }, k));
  const H = [['kind', 'kind', 10], ['dive', 'dive', 5, 1], ['squat', 'squat', 5, 1], ['roll', 'roll', 5, 1], ['settle', 'settle', 6, 2], ['best g', 'best', 6, 2], ['spin', 'spin', 4, 0], ['warn', 'warn', 5, 1], ['after', 'after', 5, 2], ['power', 'power', 5, 0], ['lift', 'lift', 5, 1], ['weave', 'weave', 5, 1], ['60hp', 'h60', 5, 2], ['30hp', 'h30', 5, 2], ['12hp', 'h12', 5, 2], ['hit', 'hit', 4, 0], ['flat', 'flat', 4, 0], ['bend', 'bend', 5, 1], ['pull', 'pull', 6, 1]];
  console.log(H.map(h => h[0].padEnd(h[2])).join(' ')); for (const r of rows) console.log(H.map(h => (h[3] == null ? r[h[1]] : (+r[h[1]]).toFixed(h[3])).toString().padEnd(h[2])).join(' '));
  const R = {}; rows.forEach(r => { R[r.kind] = r; if (r.h30 < 1.1 && !/bike/.test(r.kind)) bad.push(r.kind + ': damage does not slow it'); if (r.h12 > 3.2) bad.push(r.kind + ': a damaged one hardly moves'); if (r.power > 60 || r.lift > 40 || r.spin > 60) bad.push(r.kind + ': spins by itself'); });
  if (R.sports && R.van && !(R.sports.roll < R.van.roll * 0.6)) bad.push('a sports car leans like a van'); if (R.muscle && R.saloon && !(R.muscle.power > R.saloon.power + 4)) bad.push('the tail of a muscle car stays where it is'); if (R.sports && R.bus && !(R.sports.weave > R.bus.weave * 1.5)) bad.push('a bus is as nimble as a sports car');
  if (errs.length) bad.push('errors: ' + [...new Set(errs)].slice(0, 3).join(' | ')); console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'all good'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
