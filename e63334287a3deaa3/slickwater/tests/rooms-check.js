/*
 * Walks into every room (or those named) the way a player would and checks that it works:  node tests/rooms-check.js [garage diner ...]
 * Needs a web server on the repo's root (python3 -m http.server 8971). For each room: it comes in with no error, its front wall opens, the way in
 * from the street is clear once its door is open and shut when it is not, every point can be stood at (or is out of reach on purpose), nobody
 * can walk out through a wall, and everything is taken away again on leaving.
 */
const { chromium } = require('playwright'), names = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }), errs = []; let bad = 0;
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 600)); }); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 600)));
  const list = names.length ? names : ['garage'];
  for (const id of list) {
    await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/rooms.html?test=1&q=low&reach=60&room=${id}&x=0&y=1.6&z=-4`);
    try { await p.waitForFunction(i => window.RP && RP.Rooms && RP.Rooms.all[i] && /in|broken/.test(RP.Rooms.all[i].st) && RP.Rooms.all[i].walls.length && RP.Rooms.all[i].walls[0].t.near, id, { timeout: 80000 }); } catch (e) { errs.push(id + ' did not come in'); }
    const r = await p.evaluate(id => {
      const X = RP.Rooms, r = X.all[id], W = RP.W, out = { st: r.st, why: r.why, bad: [] }, B = (t, v) => { if (!v) out.bad.push(t); return v; }; if (r.st !== 'in') return out;
      const walk = (x0, z0, x1, z1) => { const a = r.at(x0, 0, z0), c = r.at(x1, 0, z1), q = { x: a.x, y: .15, z: a.z }; for (let i = 0; i < 400; i++) { const dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz); if (d < .05) break; W.move(q, dx / d * Math.min(.05, d), dz / d * Math.min(.05, d), .3, 1.8); } const e = r.loc(q.x, q.z); return { d: Math.hypot(e.x - x1, e.z - z1), x: e.x, z: e.z }; };
      const step = n => { for (let i = 0; i < n; i++) r.partL.forEach(q => q.step(1 / 60)); };
      const doors = r.partL.filter(q => q.kind === 'door'), street = doors.filter(q => Math.abs(q.q.at[2]) < .5 && Math.abs(q.q.at[0]) < r.fronts[0].w / 2); B('a hole in the wall', !!r.hole); B('wall boxes cut', r.found === r.fronts.length && r.walls.every(w => w.cut || w.inner)); B('a street door', street.length > 0);
      for (const d of street) { const x = d.q.at[0] - Math.cos(d.q.yaw) * d.q.side * d.q.w / 2, z = d.q.at[2]; d.open(0); step(200); B(d.name + ' shut stops you', walk(x, z - 1.2, x, z + 1.2).d > .5); d.dir = 1; d.want = 1; step(200); const w = walk(x, z - 1.2, x, z + 1.3); B(d.name + ' open lets you in ' + JSON.stringify(w), w.d < .1); }
      doors.forEach(d => { d.want = 1; }); step(200);
      r.partL.forEach(q => { if (q.kind === 'slide') q.want = 1; }); step(200);
      // (doors out of the way: in the game they swing away from whoever opens them; tests/rooms-up.js walks through them)
      doors.forEach(d => d.show(false));
      // a flood from just inside every street door, 25 cm a step and up and down the stairs: what can be reached, and whether any of it lies outside
      const G = .25, H = .4, seen = new Map(), Q = street.map(d => [Math.round((d.q.at[0] - Math.cos(d.q.yaw) * d.q.side * d.q.w / 2) / G), Math.round((d.q.at[2] + 1.2) / G), .15]), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / H); Q.forEach(q => seen.set(key(...q), q)); let out_ = 0, lo = r.vlo, hi = r.vhi;
      while (Q.length && seen.size < 40000) { const [i, j, y] = Q.pop(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + c) * G, w = r.at(x, 0, z); if (z < .2 || x * r.side[0] + z * r.side[1] > r.side[2] - .2) continue; const h = Math.max(.15, W.ground(w.x, w.z, y + .45, 0).y); if (h < y - .5 || h > y + .45) continue; const k = key(i + a, j + c, h); if (seen.has(k)) continue; if (W.blocked(w.x, h + .42, w.z, .27, 1.3)) continue; seen.set(k, [i + a, j + c, h]); if (x < lo[0] - .3 || x > hi[0] + .3 || z > hi[2] + .3) { out_++; continue; } Q.push([i + a, j + c, h]); } }
      B('nobody gets out through a wall (' + out_ + ')', !out_); out.area = +(seen.size * G * G).toFixed(1); const S = [...seen.values()];
      for (const k in r.points) { const q = r.points[k], e = r.loc(q.x, q.z); let near = 9; for (const s of S) if (s[2] < q.y + .5 && s[2] > q.y - (q.kind === 'far' || q.kind === 'stand' ? .9 : 2)) near = Math.min(near, Math.hypot(s[0] * G - e.x, s[1] * G - e.z)); if (near > (q.kind === 'stand' || q.kind === 'bay' || q.kind === 'far' ? .6 : 1.3) && q.kind !== 'roof' && q.kind !== 'street') out.bad.push('point ' + k + ' out of reach ' + near.toFixed(2)); }
      out.boxes = r.boxes.length; const n0 = W.boxes.length, use0 = Object.keys(RP.Use.all).length; RP.G.focus.x += 400; for (let i = 0; i < 30; i++) RP.sys.get('rooms').frame(.016, .016, false); B('goes away', r.st === 'far'); B('its boxes go too', W.boxes.length <= n0 - r.head.solids.length); B('and its prompts ' + Object.keys(RP.Use.all), !Object.keys(RP.Use.all).length); out.sys = RP.sys.errors.slice(0, 3); return out;
    }, id);
    if (r.st !== 'in' || r.bad.length || (r.sys || []).length) bad++; console.log(id, r.st !== 'in' ? r.st + ' ' + r.why : r.bad.length ? 'BAD ' + r.bad.join(' | ') : 'ok', 'floor ' + r.area + ' m2, ' + r.boxes + ' boxes', (r.sys || []).join(' '));
  }
  if (errs.length) { bad++; console.log('ERRORS\n' + [...new Set(errs)].slice(0, 6).join('\n--\n')); } await b.close(); process.exit(bad ? 1 : 0);
})();
