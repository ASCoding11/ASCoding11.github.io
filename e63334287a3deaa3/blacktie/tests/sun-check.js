/*
 * Agent 00X: the town's own shadows (js/sunmap.js) and Low's colours. `node e63334287a3deaa3/blacktie/tests/sun-check.js [part]`.
 *   shade    in four places a spot on the ground lies in the shade wherever something solid stands between it and the sun, and the sun gets
 *            to the open ones (Low; the square on Medium too)
 *   bodies   on Low the shadow of a person or a car, worked out from a few rods or boxes (js/shades.js), covers what the sun really throws of
 *            its triangles on flat ground: standing, walking, running, aiming, sneaking, lying dead; three cars. The nearest eight have one, nobody
 *            behind the camera takes a place, and it costs no drawing call. Parked cars and boats are in the town's map
 *   drive    along the whole coast road at 32 m/s: one square drawn a picture at most, small enough not to be felt, and the fine sheet always
 *            reaches well past the player; standing still draws nothing; a jump and another time of day draw everything at once
 *   colours  every material on Low takes its exposure, curve and tints from the one shared list, and no material on any quality has a copy
 *            of its own of what they share; none asks for more than the 16 pictures and 224 uniform vectors every phone and laptop has
 */
const { ok, page, run } = require('./lib');
// the shader's own answer for a list of places on the ground (x0, z0 to x1, z1, every st metres), beside a ray to the sun
const ASK = ([x0, z0, x1, z1, st]) => {
  const RP = __RP__.RP, W = RP.W, T = THREE, SM = RP.SunMap, D = RP.R.sunDir, rd = RP.R.renderer, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, P = []; RP._noDraw = true;
  RP.R.followSun(new T.Vector3(cx, W.terrainH(cx, cz), cz)); for (let i = 0; i < 40; i++) SM.draw(0.1);
  for (let z = z0; z <= z1; z += st) for (let x = x0; x <= x1; x += st) { const n = W.terrainN(x, z), g = n.x === undefined ? [n[0], n[1], n[2]] : [n.x, n.y, n.z]; P.push([x, W.terrainH(x, z), z, g[0], g[1], g[2], g[0] * D.x + g[1] * D.y + g[2] * D.z]); }
  const w = 128, h = Math.ceil(P.length / w), A = new Float32Array(w * h * 4), B = new Float32Array(w * h * 4); P.forEach((p, i) => { A.set([p[0], p[1], p[2]], i * 4); B.set([p[4], p[6]], i * 4); });
  const tex = a => { const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return { value: t }; };
  const m = new T.ShaderMaterial({ uniforms: { tA: tex(A), tB: tex(B), uSunMap: SM.U, tSunNear: SM.near, tSunFar: SM.far }, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; uniform sampler2D tA, tB; vec3 vFogDir = vec3(100.0);\n' + SM.GLSL + '\nvoid main(){ ivec2 c = ivec2(gl_FragCoord.xy); vec2 b = texelFetch(tB, c, 0).xy; gl_FragColor = vec4(sunMap(texelFetch(tA, c, 0).xyz, b.x, b.y), 0.0, 0.0, 1.0); }' });
  const rt = new T.WebGLRenderTarget(w, h, { depthBuffer: false }), sc = new T.Scene(), out = new Uint8Array(w * h * 4); sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); rd.setRenderTarget(rt); rd.render(sc, new T.Camera()); rd.readRenderTargetPixels(rt, 0, 0, w, h, out); rd.setRenderTarget(null);
  const r = { n: 0, shade: 0, sun: 0, leak: 0, more: 0, at: [] };   // (more: in the shade of something you can walk through or that only looks solid: leaves, awnings, rocks)
  P.forEach((p, i) => { if (p[6] < 0.25 || p[1] < 0.3) return; r.n++; const hit = !!W.ray(p[0] + p[3] * 0.3, p[1] + p[4] * 0.3 + 0.1, p[2] + p[5] * 0.3, D.x, D.y, D.z, 500, { noWater: true, skip: b => b.see }), dark = out[i * 4] < 128; if (hit && dark) r.shade++; else if (hit) { r.leak++; if (r.at.length < 6) r.at.push([p[0], p[2]]); } else if (dark) r.more++; else r.sun++; });
  return r;
};
// how well a body's worked-out shadow covers the one its own triangles would throw on flat ground at height y (both on a grid of dots 4 cm apart): 1 = the same
const COVER = car => {
  const RP = __RP__.RP, T = THREE, D = RP.R.sunDir, rd = RP.R.renderer, S = RP.Shades, p = RP.G.player, who = window.__who || p.actor, g = car ? window.__car.g : who.root, y = g.position.y + (car ? 0.02 : 0), v = new T.Vector3();
  const L = (car ? 5 : 2.4) + 1.9 / D.y * (car ? 0.8 : 1), w = Math.ceil(L / 0.04), x0 = g.position.x - D.x / D.y * (car ? 0.7 : 0.9) - L / 2, z0 = g.position.z - D.z / D.y * (car ? 0.7 : 0.9) - L / 2, real = new Uint8Array(w * w);
  RP.R.camera.position.set(x0 + L / 2, y + 9, z0 + L / 2); RP.R.camera.lookAt(x0 + L / 2 + 0.1, y, z0 + L / 2); RP.R.camera.updateMatrixWorld(true); S.frame();
  const one = m => { m.updateMatrixWorld(true); const ps = m.geometry.attributes.position, ix = m.geometry.index, P = new Float32Array(ps.count * 2); for (let i = 0; i < ps.count; i++) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(ps, i); v.applyMatrix4(m.matrixWorld); const k = Math.max(0, v.y - y) / D.y; P[i * 2] = (v.x - D.x * k - x0) / 0.04; P[i * 2 + 1] = (v.z - D.z * k - z0) / 0.04; }
    for (let i = 0, k = i => ix ? ix.getX(i) * 2 : i * 2, n = ix ? ix.count : ps.count; i < n; i += 3) { const a = k(i), b = k(i + 1), c = k(i + 2), ax = P[a], ay = P[a + 1], bx = P[b] - ax, by = P[b + 1] - ay, cx = P[c] - ax, cy = P[c + 1] - ay, q = bx * cy - by * cx; if (Math.abs(q) < 1e-9) continue;
      for (let j = Math.max(0, Math.floor(ay + Math.min(0, by, cy))); j <= Math.min(w - 1, ay + Math.max(0, by, cy)); j++) for (let k = Math.max(0, Math.floor(ax + Math.min(0, bx, cx))); k <= Math.min(w - 1, ax + Math.max(0, bx, cx)); k++) { const px = k - ax, py = j - ay, s = (px * cy - py * cx) / q, t = (bx * py - by * px) / q; if (s >= 0 && t >= 0 && s + t <= 1) real[j * w + k] = 1; } } };
  if (car) one(g.userData.shade); else { who.meshes.filter(m => m.visible && m.isSkinnedMesh).forEach(one); if (who.held) who.held.traverseVisible(m => m.isMesh && one(m)); }
  const m = new T.ShaderMaterial({ uniforms: { uShade: S.U, tShade: S.tex, o: { value: new T.Vector3(x0, y, z0) } }, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec3 o; vec3 vFogDir = vec3(1.0);\n' + S.GLSL + '\nvoid main(){ gl_FragColor = vec4(bodyShade(o + vec3(gl_FragCoord.x - 0.5, 0.0, gl_FragCoord.y - 0.5) * 0.04, 0.04), 0.0, 0.0, 1.0); }' });
  const rt = new T.WebGLRenderTarget(w, w, { depthBuffer: false }), sc = new T.Scene(), out = new Uint8Array(w * w * 4); sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); rd.setRenderTarget(rt); rd.render(sc, new T.Camera()); rd.readRenderTargetPixels(rt, 0, 0, w, w, out); rd.setRenderTarget(null);
  let both = 0, any = 0, n = 0; for (let i = 0; i < w * w; i++) { const d = out[i * 4] < 128; if (real[i]) n++; if (d && real[i]) both++; if (d || real[i]) any++; } if (window.__pic) window.__pic = [w, Array.from(real), Array.from({ length: w * w }, (_, i) => out[i * 4])]; return { cover: +(both / any).toFixed(3), size: +(n * 0.0016).toFixed(2), count: S.count };
};
// how much of a body's own sunlit side its rods darken without any of its triangles standing in the way (every jacket would wear the outline of a rod)
const SELF = glsl => {
  const RP = __RP__.RP, T = THREE, D = RP.R.sunDir, rd = RP.R.renderer, S = RP.Shades, a = RP.G.player.actor, P = [], v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), e = new T.Vector3();
  a.root.updateMatrixWorld(true); S.frame();
  const tri = []; a.meshes.filter(m => m.visible && m.isSkinnedMesh).forEach(m => { const ix = m.geometry.index; for (let i = 0; i < ix.count; i += 3) { v.forEach((p, k) => m.getVertexPosition(ix.getX(i + k), p).applyMatrix4(m.matrixWorld)); tri.push(v.map(p => p.clone())); if (i % 21 || P.length > 8191) continue; n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize(); if (n.dot(D) > 0.4) P.push((v[0].x + v[1].x + v[2].x) / 3, (v[0].y + v[1].y + v[2].y) / 3, (v[0].z + v[1].z + v[2].z) / 3, 1); } });
  const N = P.length / 4, q = new T.DataTexture(new Float32Array(P), N, 1, T.RGBAFormat, T.FloatType), rt = new T.WebGLRenderTarget(N, 1, { depthBuffer: false }), sc = new T.Scene(), out = new Uint8Array(N * 4); q.needsUpdate = true;
  sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uShade: S.U, tShade: S.tex, q: { value: q } }, depthTest: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform highp sampler2D q; vec3 vFogDir = vec3(1.0);\n' + (glsl || S.GLSL) + '\nvoid main(){ gl_FragColor = vec4(bodyShade(texelFetch(q, ivec2(int(gl_FragCoord.x), 0), 0).xyz, 0.16), 0.0, 0.0, 1.0); }' })));
  rd.setRenderTarget(rt); rd.render(sc, new T.Camera()); rd.readRenderTargetPixels(rt, 0, 0, N, 1, out); rd.setRenderTarget(null); let dark = 0, wrong = 0; const ray = new T.Ray(new T.Vector3(), D.clone().normalize());
  for (let i = 0; i < N; i++) if (out[i * 4] < 200) { dark++; ray.origin.set(P[i * 4], P[i * 4 + 1], P[i * 4 + 2]).addScaledVector(ray.direction, 0.03); if (!tri.some(t => ray.intersectTriangle(t[0], t[1], t[2], false, e))) wrong++; }
  return { of: N, dark, wrong };
};
run({
  async bodies(b) {
    const p = await page(b, { w: 320, h: 200 }), quiet = () => p.evaluate(() => { const RP = __RP__.RP, G = RP.G; RP._noDraw = true; G.mission.def = Object.assign({}, G.mission.def, { steps: [{ text: '', check: () => false }] }); G.mission.step = 0; G.mission.reinforce = false; RP.AI.step = () => {}; RP.AI.stepCivs = () => {}; G.player.godT = 1e9; G.ents = [G.player]; RP.Traffic.update = () => {}; });
    const ask = (car, prep) => p.evaluate(prep).then(() => p.evaluate(COVER, !!car)), R = {}, own = [];
    for (const [id, sun] of [['free', 'noon'], ['chase', 'evening']]) {
      await p.evaluate(`__RP__.start('${id}')`); await quiet(); await p.evaluate(() => { const RP = __RP__.RP, P = RP.G.player; P.pos.set(-6, RP.W.ground(-6, 24, 4).y, 24); P.fallStart = P.pos.y; RP.Vehicles.list.slice().forEach(v => RP.Vehicles.remove(v)); __RP__.step(60); });
      R[sun + ' standing'] = await ask(0, () => { __RP__.step(20); }); R[sun + ' walking'] = await ask(0, () => { __RP__.move(0, 0.4); __RP__.step(50); }); R[sun + ' running'] = await ask(0, () => { __RP__.move(0, 1); __RP__.step(40); }); for (const y of [0, 2, 4]) { await p.evaluate(y => { const P = __RP__.G.player; __RP__.RP.Cam.yaw = P.yaw = y; __RP__.step(40); }, y); own.push(await p.evaluate(SELF)); }
      R[sun + ' aiming'] = await ask(0, () => { __RP__.move(0, 0); __RP__.press('aim', true); __RP__.step(50); }); R[sun + ' sneaking'] = await ask(0, () => { __RP__.press('aim', false); __RP__.press('stealth', true); __RP__.step(3); __RP__.press('stealth', false); __RP__.step(50); });
      R[sun + ' with a rifle'] = await ask(0, () => { const RP = __RP__.RP, P = RP.G.player; __RP__.press('stealth', true); __RP__.step(3); __RP__.press('stealth', false); P.inv.tern = { mag: 20, reserve: 0, mods: {} }; RP.Player.equip(P, 'tern', true); P.swap = null; __RP__.press('aim', true); __RP__.step(60); }); await p.evaluate(() => { __RP__.press('aim', false); __RP__.step(20); });
      R[sun + ' fallen'] = await ask(0, () => { const RP = __RP__.RP, P = RP.G.player; RP.Player.tumble(P, new THREE.Vector3(1.5, 1, 1)); __RP__.step(50); });
      for (const t of ['city', 'spider', 'berlina']) R[sun + ' ' + t] = await ask(1, `(() => { const RP = __RP__.RP, W = RP.W; if (window.__car) RP.Vehicles.remove(window.__car); RP.G.ents = []; window.__car = RP.Vehicles.spawn('${t}', -10, 26, 0.7, '#cc4444', 4); __RP__.step(20); __car.g.updateMatrixWorld(true); })()`);
      await p.evaluate(() => { __RP__.RP.Vehicles.remove(window.__car); window.__car = null; });
    }
    console.log(Object.keys(R).map(k => k + ' ' + R[k].cover).join(', '));
    for (const k in R) ok(R[k].cover > (/city|spider|berlina/.test(k) ? 0.82 : 0.74) && R[k].count === 1, k + ': the shadow is where the sun throws it', R[k]);
    ok(own.every(o => o.of > 100 && o.wrong <= o.of * 0.08), 'nobody\'s sunlit side wears the outline of the body\'s own rods', own);
    await p.evaluate(`__RP__.start('free')`);
    const c = await p.evaluate(() => {
      const RP = __RP__.RP, G = RP.G, S = RP.Shades, P = G.player, D = RP.R.sunDir, W = RP.W, all = G.ents.filter(e => e !== P && e.actor), a = Math.atan2(-D.x, -D.z), o = {}; RP._noDraw = true; RP.AI.step = () => {}; RP.AI.stepCivs = () => {};
      P.pos.set(-6, W.ground(-6, 24, 4).y, 24); P.fallStart = P.pos.y; RP.Cam.yaw = P.yaw = a; RP.Cam.pitch = -0.1; RP.Vehicles.list.slice().forEach(v => RP.Vehicles.remove(v)); __RP__.step(60); const f = RP.R.camera.position.clone(), dx = Math.sin(a), dz = Math.cos(a), one = all[0];
      const at = (e, d, s) => { e.actor.root.visible = true; e.actor.root.position.set(f.x + dx * d + dz * s, P.pos.y, f.z + dz * d - dx * s); }, count = () => { S.frame(); return S.count; };
      G.ents = [P]; o.alone = count(); G.ents = [P, one]; at(one, 9, 1); o.ahead = count(); at(one, -20, 0); o.behind = count(); at(one, 40, 1); o.far = count(); G.ents = [P].concat(all.slice(0, 14)); all.slice(0, 14).forEach((e, i) => at(e, 7 + i, (i % 5) - 2)); o.crowd = count();
      const t = performance.now(); for (let i = 0; i < 200; i++) S.frame(); o.ms = (performance.now() - t) / 200; o.parked = RP.Cars.parked().filter(e => !e.bob && (e.type === 'city' || e.type === 'van' || e.type === 'coach')).map(e => { const k = e.type === 'van' ? 0.6 : 0; return [e.type, e.x - Math.sin(e.yaw) * k, e.z - Math.cos(e.yaw) * k]; }); return o;   // (a van's own middle lies behind its nose)
    });
    ok(c.alone === 1 && c.ahead === 2 && c.behind === 1 && c.far === 1, 'who is near and in the picture has one, who is far off or behind you takes no place', c); ok(c.crowd <= 8 && c.crowd > 5, 'in a crowd the nearest have one', c.crowd); ok(c.ms < 0.5, 'and working them out takes no time to speak of', c.ms);
    for (const [t, x, z] of c.parked) { const r = await p.evaluate(ASK, [x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0.1]); ok(r.n > 10 && r.shade + r.more === r.n, `it is dark under the parked ${t} at ${x.toFixed(0)}, ${z.toFixed(0)}`, r); }
    await p.close();
  },
  async shade(b) {
    for (const [q, id, area] of [['low', 'piazza', [-90, -110, 90, 60, 4]], ['low', 'villa', [-200, -60, -60, 100, 4]], ['low', 'free', [820, -130, 960, 60, 4]], ['low', 'chase', [1290, -160, 1500, 20, 5]], ['medium', 'piazza', [-90, -110, 90, 60, 4]]]) {
      const p = await page(b, { q, w: 320, h: 200 }); await p.evaluate(`__RP__.start('${id}')`); const r = await p.evaluate(ASK, area), t = `${id} on ${q}: `;
      ok(r.shade > 60 && r.leak <= 0.03 * r.shade + 3, t + 'whatever something solid stands in front of is in the shade', r); ok(r.sun > 100 && r.sun > r.more * 0.8, t + 'the sun gets to the open ground', r); await p.close();
    }
  },
  // The villa's pool from straight above: as deep, and so as blue, in all four quarters. (A sign taken twice had left it without
  // any depth for every line of sight that ran north or west: half of it was pale and had no tiles.)
  async pool(b) {
    for (const q of ['low', 'medium']) {
      const p = await page(b, { q, w: 320, h: 200 }); await p.evaluate(`__RP__.start('free')`);
      const r = await p.evaluate(() => {
        const RP = __RP__.RP, R = RP.R, cam = R.camera, gl = R.renderer.getContext(), at = new THREE.Vector3(-146, 24, 26); RP._noDraw = true; RP.G.player.pos.set(-156, RP.W.ground(-156, 40, 25).y, 40); __RP__.step(3);
        cam.position.set(at.x, 33, at.z); cam.rotation.set(-Math.PI / 2, 0, 0); cam.fov = 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.followSun(at); while (RP.SunMap.wait) RP.SunMap.draw(1);
        RP.Sea.update(20, cam); RP.Sky.rooms(cam.position, 1); RP.Sky.dome.position.copy(cam.position); R.draw(0); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, m = H / 2 / (9 * Math.tan(Math.PI / 6)), out = [];
        for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const n = Math.round(2.6 * m), a = new Uint8Array(n * n * 4), s = [0, 0, 0]; gl.readPixels(Math.round(W / 2 + (sx > 0 ? 1 : -3.6) * m), Math.round(H / 2 + (sz > 0 ? 1 : -3.6) * m), n, n, gl.RGBA, gl.UNSIGNED_BYTE, a); for (let i = 0; i < a.length; i++) if (i % 4 < 3) s[i % 4] += a[i] / (n * n); out.push(s.map(Math.round)); }
        return out; });
      const red = r.map(c => c[0] / (c[1] + c[2])); ok(r.every(c => c[1] > 60) && Math.max(...red) < Math.min(...red) + 0.06, `the pool is as deep in all four corners, on ${q}`, r); await p.close();
    }
  },
  async drive(b) {
    const p = await page(b, { w: 320, h: 200 }); await p.evaluate(`__RP__.start('chase')`);
    const r = await p.evaluate(() => {
      const RP = __RP__.RP, SM = RP.SunMap, L = RP.map.driveLine, U = SM.U.value, p = new THREE.Vector3(), o = { squares: 0, most: 0, calls: 0, tris: 0, near: 1e9, far: 1e9, wait: 0, n: 0 }; RP._noDraw = true;
      const at = (x, y, z, dt) => { RP.R.followSun(p.set(x, y, z)); SM.draw(dt); };
      at(L[0][0], L[0][2], L[0][1], 0); o.first = SM.stats.squares; at(L[0][0], L[0][2], L[0][1], 0.1); o.still = SM.stats.squares; let d0 = 0;
      for (let i = 0; i + 1 < L.length; i++) { const a = L[i], c = L[i + 1], d = Math.hypot(c[0] - a[0], c[1] - a[1]);
        for (; d0 < d; d0 += 32 / 30) { const k = d0 / d; at(a[0] + (c[0] - a[0]) * k, a[2] + (c[2] - a[2]) * k, a[1] + (c[1] - a[1]) * k, 1 / 30); const S = SM.stats, qx = p.x - U[0] * p.y, qz = p.z - U[1] * p.y, e = SM.sheets.map(s => Math.min(qx - s.r[0], s.r[2] - qx, qz - s.r[1], s.r[3] - qz)); o.n++; o.squares += S.squares; o.most = Math.max(o.most, S.squares); if (S.squares) { o.calls = Math.max(o.calls, S.calls); o.tris = Math.max(o.tris, S.tris); } o.near = Math.min(o.near, e[0]); o.far = Math.min(o.far, e[1]); o.wait = Math.max(o.wait, SM.wait); }
        d0 -= d; }
      at(-160, 24, 30, 1 / 30); o.jump = [SM.stats.squares, SM.wait]; RP.R.setAtmos('dusk'); at(-160, 24, 30, 1 / 30); o.dusk = [SM.stats.squares, SM.wait]; return o;
    });
    console.log(`drive: ${r.n} pictures, ${r.squares} squares, the largest ${r.calls} calls and ${r.tris} triangles, at most ${r.wait} waiting, the fine sheet reaches ${r.near.toFixed(0)} m or more, the coarse one ${r.far.toFixed(0)} m`);
    ok(r.first === 128 || r.first === 0, 'a start draws all of it at once', r.first); ok(r.still === 0, 'and standing still nothing', r.still); ok(r.most === 1, 'on the road one square a picture at most', r.most);
    ok(r.calls <= 32 && r.tris <= 75000, 'and a small one', [r.calls, r.tris]); ok(r.near > 60 && r.far > 250, 'the shade always reaches well past you', [r.near, r.far]);
    ok(r.jump[0] > 20 && r.jump[1] === 0 && r.dusk[0] === 128 && r.dusk[1] === 0, 'after a jump, and when the time of day changes, everything is there at once', [r.jump, r.dusk]);
  },
  async colours(b) {
    for (const q of ['low', 'medium', 'high']) {
      const p = await page(b, { q, w: 320, h: 200 }); await p.waitForFunction('window.__late', null, { timeout: 60000 });
      for (const id of q === 'low' ? ['villa', 'free'] : ['villa']) {
        const r = await p.evaluate(id => {
          const t = __RP__, RP = t.RP, R = RP.R, gl = R.renderer.getContext(), P = () => RP.G.player.pos, seen = new Set(), bad = new Set(), o = { tex: 0, vec: 0 }; t.start(id); RP._noDraw = false;
          RP.FX.explosion(P().clone().add(new THREE.Vector3(3, 0, 3)), 4); RP.FX.burnAt(P().x + 2, P().y, P().z, 3, 1); t.step(3);
          const shared = { uGrade: R.gradeU.value, uSunMap: RP.SunMap.U.value, tSunNear: RP.SunMap.near.value, tSunFar: RP.SunMap.far.value, uShade: RP.Shades.U.value, tShade: RP.Shades.tex.value }, S = [gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW];
          R.scene.traverse(x => [].concat(x.material || []).forEach(m => {
            const pr = R.renderer.properties.get(m), g = pr.currentProgram && pr.currentProgram.program; if (seen.has(m) || !g) return; seen.add(m); const U = pr.uniforms || m.uniforms || {}, nm = (x.name || x.type) + ' ' + (m.name || m.type); let tx = 0, vc = 0, graded = false;
            for (let i = 0, n = gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(g, i), k = a.name.replace(/\[0\]$/, ''); if (S.includes(a.type)) tx += a.size; else vc += a.size * (a.type === gl.FLOAT_MAT4 ? 4 : a.type === gl.FLOAT_MAT3 ? 3 : 1); if (k === 'uGrade') graded = true; if (shared[k] && !(U[k] && U[k].value === shared[k])) bad.add(nm + ': ' + k); }
            if (R.qname === 'low' && m.toneMapped !== false && !graded) bad.add(nm + ' is not graded'); o.tex = Math.max(o.tex, tx); o.vec = Math.max(o.vec, vc);
          })); o.n = seen.size; o.bad = [...bad].slice(0, 6); return o;
        }, id);
        ok(r.n > 40 && !r.bad.length, `${id} on ${q}: every material shares the colours and the shadows`, r); ok(r.tex <= 16 && r.vec <= 224, `${id} on ${q}: within what every graphics chip has`, [r.tex, r.vec]);
      }
      await p.close();
    }
  }
});
