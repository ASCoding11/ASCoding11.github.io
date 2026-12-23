/* Low graphics check: BASE=... node tests/low-check.js   (exit 1 on any failure). About 60 s.
   The plain cars and wheels, who keeps the fuller ones, wheels out of view, the harbour and beach by distance, what a street
   costs, High left alone, and changing the setting back and forth (it applies on reload). */
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('/opt/node-tools/node_modules/playwright'); } })();
const BASE = process.env.BASE || 'http://localhost:8812', GAME = BASE + '/e63334287a3deaa3/slickwater/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const SAVE = { v: 1, cash: 5000, missions: { 'borrowed-time': { done: true, best: 90 } }, garage: { owned: { car: [1], paint: [2] }, worn: { car: 1 } }, hints: { move: 1, jobs: 1, heat: 1, drive: 1, map: 1 } };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (q) => {
    const cx = await b.newContext({ viewport: { width: 844, height: 390 } }), p = await cx.newPage(); p.setDefaultTimeout(180000); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    await p.addInitScript((s) => { try { localStorage.setItem('slickwater:preview', '1'); if (!localStorage.getItem('slickwater:save')) localStorage.setItem('slickwater:save', s); } catch (e) {} }, JSON.stringify(SAVE));
    await p.goto(GAME + '?test&manual' + q); await p.waitForFunction('window.__ready'); await help(p); return p;
  };
  const help = (p) => p.evaluate(() => {
    window.H = { run: (n) => { const d = SW.R.draw; SW.R.draw = () => {}; __sw.step(n); SW.R.draw = d; },
      wheels: () => { const o = []; SW.R.scene.traverse((m) => { if (m.isInstancedMesh && m.userData.tint) o.push({ count: m.count, tris: SW.shapes.tris(m.geometry) }); }); return o; },
      body: (v) => { const m = v.spec.model, c = v.mesh.children, is = (P, D) => c[0].geometry === P && c[1].geometry === D; return is(m.paintLow, m.detailLow) ? 'plain' : is(m.paint, m.detail) ? 'full' : '?'; },
      clear: () => { const V = SW.vehicles; V.list.slice().forEach((v) => V.remove(v)); } };
  });

  const p = await open('&low');
  // ---- 1. the shapes
  const m = await p.evaluate(() => { const o = {}; for (const id in SW.vehicles.TYPES) {
    const q = SW.vehicles.TYPES[id].model, size = (list) => { const b = new THREE.Box3(); list.forEach((g) => { g.computeBoundingBox(); b.union(g.boundingBox); }); return b.min.toArray().concat(b.max.toArray()); }, a = size([q.paint, q.detail]), c = size([q.paintLow, q.detailLow]);
    let bad = 0; for (const g of [q.paintLow, q.detailLow]) for (const k in g.attributes) for (const x of g.attributes[k].array) if (x !== x) bad++;
    const cols = (g) => { const s = new Set(), C = g.attributes.color.array; for (let i = 0; i < C.length; i += 3) s.add([0, 1, 2].map((k) => C[i + k].toFixed(2)).join()); return s; }, was = cols(q.detail); let odd = 0; cols(q.detailLow).forEach((x) => { if (!was.has(x)) odd++; });
    o[id] = { tris: q.trisLow, full: q.trisFar, off: Math.max(...a.map((x, i) => (i === 1 ? 0 : Math.abs(x - c[i])))), bad, odd, bands: q.detailLow.attributes.color.count }; } return { o, w: SW.shapes.tris(SW.shapes.wheelPlain()) }; });
  for (const id in m.o) { const q = m.o[id]; ok(q.tris <= 600 && q.tris >= 300 && q.off < 0.03 && !q.bad && !q.odd, id + ': plain body ' + q.tris + ' triangles (' + q.full + '), length, width and height within ' + (q.off * 100).toFixed(1) + ' cm, ' + q.odd + ' colours of its own'); }
  ok(m.w <= 70, 'plain wheel: ' + m.w + ' triangles');

  // ---- 2. who wears what: a parked car, one stolen, left, walked away from, wrecked; the player's own
  const w = await p.evaluate(() => { __sw.start(); __sw.step(5); const V = SW.vehicles, P = SW.player, G = SW.garage, out = {}; out.own = G.own && H.body(G.own); H.clear(); SW.traffic.density = 0; SW.TUNING.traffic.density = 0;
    P.place(392, 250, 0); H.run(2); H.clear(); const v = V.spawn('sedan', 395, 252, 0, { sim: 'parked' }), at = () => { const g = v.mesh; g.updateMatrixWorld(true); return [g.position.x, g.position.y, g.position.z, g.rotation.y].map((x) => +x.toFixed(3)).join(); };
    __sw.step(1); out.parked = H.body(v); const spot = at(); V.enter(v); __sw.step(1); out.stolen = H.body(v); out.still = spot === at(); out.wheels = H.wheels();
    v.health = 0; __sw.step(20); out.wrecked = H.body(v); v.health = 100; V.exit(); __sw.step(2); out.left = H.body(v); P.place(392, 250 + 60, 0); __sw.step(3); out.away = v.removed ? 'gone' : H.body(v);
    P.place(392, 250, 0); __sw.step(3); out.back = v.removed ? 'gone' : H.body(v); H.clear();
    // the same mesh given to another car is plain again
    const u = V.spawn('sedan', 395, 252, 0, { sim: 'parked' }); __sw.step(1); out.reused = H.body(u); H.clear();
    const own = G.bring(395, 252, 0); __sw.step(1); out.garage = H.body(own); const had = own.mesh.userData.paint.material; G.wear('paint', 2); __sw.step(1); out.sprayed = own.mesh.userData.paint.material !== had && H.body(own) === 'full'; const o2 = V.spawn('hatch', 399, 260, 0, { sim: 'parked', colour: 'carB' }); __sw.step(1); out.other = H.body(o2) === 'plain' && o2.mesh.userData.paint.material === SW.R.paint('carB');
    H.clear(); return out; });
  ok(w.own === 'full' && w.garage === 'full', "the player's own car keeps the fuller body"); ok(w.sprayed && w.other, 'a respray goes on it, and on nobody else’s');
  ok(w.parked === 'plain' && w.stolen === 'full' && w.still, 'a parked car is plain, and full from the first frame somebody is in it, standing where it stood'); ok(w.wheels.some((q) => q.tris === 260 && q.count === 4), 'on its old wheels');
  ok(w.wrecked === 'full' && w.left === 'full' && ['plain', 'gone'].includes(w.away) && ['plain', 'gone'].includes(w.back) && w.reused === 'plain', 'wrecked and left it stays so; plain again once out of the way (' + [w.wrecked, w.left, w.away, w.back, w.reused] + ')');

  // ---- 3. wheels only for cars in view, in the very frame the camera turns, for every direction
  const t = await p.evaluate(() => { const V = SW.vehicles, P = SW.player; H.clear(); P.place(392, 300, 0); __sw.step(3); H.clear(); const cars = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cars.push(V.spawn('hatch', 392 + Math.sin(a) * 14, 300 + Math.cos(a) * 14, a, { sim: 'parked' })); }
    const r = { bad: 0, min: 99, max: 0 }, v3 = new THREE.Vector3(), c = SW.R.camera; for (let k = 0; k < 24; k++) { P.camYaw = k * 2.4; __sw.step(1); c.updateMatrixWorld();
      let seen = 0; for (const v of V.list) { let on = false; for (const q of v.spec.model.wheels) { const s = Math.sin(v.iyaw), d = Math.cos(v.iyaw); for (const y of [0, 0.3, 0.6]) { v3.set(v.ix + d * q.x + s * q.z, y, v.iz - s * q.x + d * q.z).project(c); if (Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1 && v3.z < 1) on = true; } } if (on) seen++; }
      const n = H.wheels().reduce((a, q) => a + q.count, 0) / 4; if (n < seen) r.bad++; r.min = Math.min(r.min, n); r.max = Math.max(r.max, n); r.cars = V.list.length; } H.clear(); return r; });
  ok(t.bad === 0 && t.min < t.cars && t.max > 0, 'turning on the spot among ' + t.cars + ' cars: wheels for ' + t.min + ' to ' + t.max + ' of them, never missing on one in view (' + t.bad + ')');

  // ---- 4. the harbour and the beach
  const h = await p.evaluate(() => { const c = SW.R.camera, st = SW.systems.find((s) => s.name === 'stream'), get = (n) => SW.R.scene.children.find((o) => o.name === n), S = get('sw-harbour'), N = get('sw-parasols'), LS = SW.TUNING.stream2.lowSee;
    const see = (m, x, z, X, Z) => { c.position.set(x, 3, z); c.lookAt(X, 5, Z); c.updateMatrixWorld(); st.frame(0, 0); return m.visible ? m.geometry.drawRange.count / 3 : 0; }, all = (m) => m.geometry.index.count / 3; const o = { all: [all(S), all(N)] };
    o.near = see(S, 330, 3, 455, -46); o.away = see(S, 330, 3, 330, 200); o.far = see(S, 440, LS.crane + 60, 440, 0); o.beach = see(N, 500, 940, 500, 1000); o.beachFar = see(N, 500, 973 - LS.parasol - 40, 500, 1000);
    // every one that is near enough and has its middle in the picture is inside the range that is drawn
    o.miss = 0; const v3 = new THREE.Vector3(); for (let i = 0; i < 60; i++) { const m = i % 2 ? S : N, x = 20 + i * 16, z = i % 2 ? 4 : 950, a = i * 1.7; see(m, x, z, x + Math.sin(a) * 50, z + Math.cos(a) * 50); const g = m.geometry.drawRange; for (const s of m.userData.stands) { v3.set(s.x, 4, s.z).project(c); if (v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1 && Math.hypot(s.x - x, s.z - z) < LS[s.kind] && (!m.visible || s.i0 < g.start || s.i1 > g.start + g.count)) o.miss++; } }
    const L = S.userData.stands.concat(); o.whole = L[0].i0 === 0 && L[L.length - 1].i1 === S.geometry.index.count && L.every((s, i) => !i || (s.i0 === L[i - 1].i1 && s.x >= L[i - 1].x)); return o; });
  ok(h.whole && h.near > 3000 && h.near < h.all[0] && h.away === 0 && h.far === 0, 'harbour: ' + h.near + ' of ' + h.all[0] + ' triangles from the quay, none looking away or from across the city'); ok(h.beach > 0 && h.beach < h.all[1] && h.beachFar === 0, 'beach: ' + h.beach + ' of ' + h.all[1] + ' from the sand, none from far off'); ok(h.miss === 0, 'nothing near enough and in view is left out (' + h.miss + ')');

  // ---- 5. what a street costs, and the same after ten goes round
  const c = await open('&low'), k = await c.evaluate(() => { __sw.start(); const P = SW.player, C = [[392, 300], [540, 300], [104, 392], [500, 8], [130, 590]], T = []; let calls = 0; const I = SW.R.renderer.info, mem = []; for (let g = 0; g < 4; g++) { for (const [x, z] of C) { P.place(x, z, 0); H.run(200); for (let q = 0; q < 8; q++) { P.camYaw = q * Math.PI / 4; __sw.step(1); if (!g) { T.push(SW.R.tris); calls = Math.max(calls, SW.R.calls); } } } mem.push([I.memory.geometries, I.memory.textures]); } T.sort((a, b) => a - b); return { med: T[20], max: T[39], calls, mem, err: SW.errors }; });
  ok(k.med < 65000 && k.max < 95000 && k.calls <= 50, '40 street views on Low: ' + k.med + ' triangles in the middle one, ' + k.max + ' at most, ' + k.calls + ' draw calls at most'); ok(k.mem[3][0] <= k.mem[1][0] + 3 && k.mem[3][1] <= k.mem[1][1], 'going round again keeps nothing: geometries and textures ' + JSON.stringify(k.mem));

  // ---- 6. the setting, changed in play and back, several times over: the save is kept and each look is the right one
  const s = await open(''), seq = []; for (const q of ['low', 'high', 'low', 'high', 'low', 'high']) {
    await s.evaluate((q) => { __sw.start(); __sw.step(5); SW.settings.quality = q; SW.store(); }, q); const before = await s.evaluate(() => { __sw.step(5); return { low: SW.low, state: SW.state }; }); await s.reload(); await s.waitForFunction('window.__ready'); await help(s);
    seq.push(await s.evaluate((before) => { __sw.start(); H.run(60); SW.vehicles.spawn('van', SW.player.pos.x + 4, SW.player.pos.z + 4, 0, { sim: 'parked' }); __sw.step(1); const I = SW.R.renderer.info.memory, m = SW.vehicles.TYPES.van.model; return { before, low: SW.low, cash: SW.save.cash, plain: !!m.paintLow, wheels: H.wheels().map((w) => w.tris).join(), own: SW.garage.own.mesh.children[0].geometry.index.count > 3000, g: I.geometries, t: I.textures, err: SW.errors.length }; }, before)); }
  ok(seq.every((q, i) => q.low === (i % 2 === 0) && q.plain === q.low && q.cash === 5000 && !q.err && q.before.state === 'play'), 'Low and High in turn, three times each: right look, same save, play not disturbed until the reload'); ok(seq[0].wheels === seq[4].wheels && seq[1].wheels === seq[5].wheels && seq[1].wheels.split(',').length === 2, 'wheels: Low ' + seq[0].wheels + ', High ' + seq[1].wheels);
  ok(seq[0].g === seq[4].g && seq[0].t === seq[4].t && seq[1].g === seq[5].g && seq[1].t === seq[5].t, 'and the last time holds what the first did: geometries ' + seq.map((q) => q.g) + ', textures ' + seq.map((q) => q.t));

  // ---- 7. High: the harbour whole and by its shore only, and the site's automatic resolution still in charge of both
  const g = await s.evaluate(() => { const S = SW.R.scene.children.find((o) => o.name === 'sw-harbour'); return { range: S.geometry.drawRange.count, stands: S.userData.stands === undefined, auto: !!window.AutoRes }; }); ok(g.range === Infinity && g.stands && g.auto, 'High draws the harbour as before');
  const errs = [p, c, s].flatMap((x) => x.errs).concat(k.err); ok(!errs.length, 'no errors ' + JSON.stringify(errs)); await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log(e); process.exit(1); });
