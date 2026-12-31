/*
 * Drives every kind of car on the skid pad (tests/cars.html), prints what it does, and fails (exit 1) when one can't be driven any more.
 * Needs a web server on the repo's root:  python3 -m http.server 8971          node tests/cars-check.js [kind ...]
 *   0-100, 100-0      seconds and metres to and from 100 km/h (from 0.8 of its top speed when it can't go that fast)
 *   top               km/h after 60 s flat out · turn: the most it corners with (g), at 50 km/h, driven by a player, at whatever lock is best
 *   lock 100          full lock at 100 km/h for 2 s: its largest slide (degrees). More than 75 is a spin: a fail
 *   hand              the handbrake for 0.7 s at 60 km/h with full lock: how far it turned, and seconds until it runs straight again
 *   kerb              up a 15 cm kerb at 30 km/h: how far its body jumps (cm) · wall: straight into one at 60 km/h: how far it bounces back (m/s)
 *   wet               how much further it needs to stop on a soaked road
 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600)));
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 8971) + '/e63334287a3deaa3/slickwater/tests/cars.html?test=1&q=low'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.evaluate(() => { window.__pause = true; });
  const kinds = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => Object.keys(RP.Cars.kinds).filter(k => !/speedboat|heli/.test(k))), rows = [], bad = [];
  for (const k of kinds) {
    const r = await p.evaluate(kind => {
      const V = RP.Vehicles, S = 1 / 60, D = 180 / Math.PI, at = (x, z, yaw, sp) => { V.clear(); const v = V.spawn(kind, x, z, yaw || 0); v.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0 }; v.vx = Math.sin(v.yaw) * (sp || 0); v.vz = Math.cos(v.yaw) * (sp || 0); return v; }, run = (n, f) => { for (let i = 0; i < n; i++) { if (f && f(i) === false) return i; V.step(S); } return n; }, o = { kind }, t = V.type(kind), hun = Math.min(27.8, t.top * 0.8);
      let v = at(-200, -380, 0); v.ctl.throttle = 1; let a = run(60 * 45, () => { if (v.pos.z > 0) { v.pos.z -= 300; } return v.v < hun; }); o.up = a * S; run(60 * 40, () => { if (v.pos.z > 0) v.pos.z -= 300; }); o.top = v.v * 3.6;
      const stop = () => { v = at(-200, -100, 0, hun); run(5); const z = v.pos.z; v.ctl.throttle = -1; run(900, () => v.v > 0.3); return v.pos.z - z; }; o.stop = stop(); RP.Weather = RP.Weather || {}; const w0 = RP.Weather.wet; RP.Weather.wet = 1; o.wet = stop() / o.stop; RP.Weather.wet = w0 || 0;
      o.g = 0; for (const st of [1, 0.85, 0.7, 0.6]) { v = at(-200, -100, 0, Math.min(13.9, t.top * 0.8)); v.wild = true; v.ctl.steer = st; const L = []; run(240, i => { v.ctl.throttle = v.v < 13.9 ? 0.7 : 0; if (i > 90) L.push(Math.abs(v.w * v.v) / 9.81); }); o.g = Math.max(o.g, L.reduce((x, y) => x + y, 0) / L.length); }
      v = at(-200, -200, 0, hun); v.ctl.steer = 1; v.ctl.throttle = 0.5; o.slide = 0; run(120, () => { o.slide = Math.max(o.slide, Math.abs(v.slip) * D); }); 
      v = at(-200, -100, 0, Math.min(16.7, t.top * 0.8)); v.ctl.steer = 1; v.ctl.hand = 1; run(42); o.hand = Math.abs(RP.M.wrap(v.yaw)) * D; o.handMax = 0; v.ctl.steer = 0; v.ctl.hand = 0; v.ctl.throttle = 0.3; o.back = run(360, () => { o.handMax = Math.max(o.handMax, Math.abs(v.slip) * D); return Math.abs(v.slip) > 0.04 || Math.abs(v.w) > 0.12; }) * S;
      v = at(-60, 10, 0, 8.3); v.ctl.throttle = 0.2; let hi = 0; run(150, () => { hi = Math.max(hi, v.pos.y); }); o.kerb = (hi - 0.15) * 100;
      v = at(0, 160 - t.len, 0, Math.min(16.7, t.top * 0.8)); let mn = 0, in0 = 0; const hp0 = v.hp; run(120, () => { mn = Math.min(mn, v.v); in0 = Math.max(in0, v.pos.z + t.oz + t.len / 2 - 179.5); }); o.wall = -mn; o.deep = in0; o.hurt = hp0 - v.hp;
      for (const an of [20, 45, 70, 88]) { v = at(-26, 150 - (an > 80 ? -26 : 0), an / D, Math.min(30, t.top)); v.ctl.throttle = 1; run(180, () => { if (Math.abs(v.pos.x) < 29 && v.pos.z > 179.3) o.through = an; return Math.abs(v.pos.x) < 29; }); }
      v = at(-200, 0, 0); run(180); o.rest = Math.abs(v.v) + Math.abs(v.w) + Math.abs(v.pitch) + Math.abs(v.roll) + Math.abs(v.pos.y); o.sleep = v.asleep; v.ctl = null; run(90); o.sleep = v.asleep; const t0 = performance.now(); v = at(-200, -100, 0, 15); v.ctl.throttle = 0.6; v.ctl.steer = 0.3; run(1200); o.us = (performance.now() - t0) / 1200 * 1000; V.clear(); return o;
    }, k); rows.push(r); const f = [];
    const two = /bike/.test(k); if (!(r.up < 40)) f.push('never gets going'); if (r.slide > 75) f.push('spins on full lock'); if (r.back > 4.5) f.push('does not come out of a slide'); if (r.deep > 0.5 || r.through) f.push('goes into walls: ' + r.deep.toFixed(2) + ' m, at ' + r.through); if (!r.sleep || r.rest > 0.08) f.push('does not stand still: ' + r.rest.toFixed(3)); if (r.wet < 1.1) f.push('wet roads do nothing'); if (f.length) bad.push(k + ': ' + f.join(', '));
  }
  const H = [['kind', 'kind', 12], ['0-100 s', 'up', 8, 1], ['top', 'top', 5, 0], ['100-0 m', 'stop', 8, 1], ['wet x', 'wet', 6, 2], ['turn g', 'g', 7, 2], ['lock 100', 'slide', 9, 0], ['hand', 'hand', 5, 0], ['slid', 'handMax', 5, 0], ['back s', 'back', 7, 2], ['kerb cm', 'kerb', 8, 1], ['wall', 'wall', 5, 1], ['hurt', 'hurt', 5, 0], ['µs/step', 'us', 8, 0]];
  console.log(H.map(h => h[0].padEnd(h[2])).join(' ')); for (const r of rows) console.log(H.map(h => (h[3] == null ? r[h[1]] : (+r[h[1]]).toFixed(h[3])).toString().padEnd(h[2])).join(' '));
  if (errs.length) bad.push('errors: ' + [...new Set(errs)].slice(0, 4).join(' | ')); console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'all ' + rows.length + ' kinds drive'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
