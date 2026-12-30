/* WWII: Frontline: the level loader. A mission (see missions.js and maps/) gives a ground paint function and a build
   function that adds its static world to a Builder; this file builds it, merges it into chunks, makes the
   objective targets, the light pool and the grass, and builds the path grid. */
(function () {
  'use strict';
  const MO = window.MO, L = MO.level = {}, PR = MO.props;

  L.build = (def) => { for (const f of L.steps(def)) f(); };
  /* the same in pieces, to be run in this order: the campaign's menu is up while its world is built (main.js), and the page can answer between two of them */
  L.steps = (def) => { const R = MO.R, S = R.scene, b = new MO.Builder(), P = MO.phys; return [() => {
    P.reset(); PR.lights.length = 0; PR.dry.length = 0; PR.fires.length = 0; PR.scorch.length = 0; PR.burning.length = 0; PR.wear.length = 0; PR.craters.length = 0; PR.seed(def.seed || 6644);
    MO.ground.build(def.paint, def.flow, def.sea);
  }, () => {
    L.def = def; L.posts = []; L.gates = []; L.targets = [];
    MO.lightBoxes = R.Q.name === 'low';      // (see lightBox in geo.js)
    PR.winter = !!MO.mood.snow;      // a winter map: broadleaf trees bare (props.js)
    def.build(b, L, MO.rng((def.seed || 6644) + 33));
    PR.backdrop(b, def.backdrop || 118, def.backdropSkip);      // backdropSkip(x, z): no far hills there (the sea)
    MO.lightBoxes = false;
  }, () => {
    L.meshes = b.build(S, { chunk: 40 });
  }, () => {
    P.add(b.colliders);
    // the world's edge: you cannot leave the map
    const E = def.edge || 70;
    P.add([{ minX: -E, maxX: -E + 9, minY: 0, maxY: 6, minZ: -90, maxZ: 90, tag: 'leaf' }, { minX: E - 9, maxX: E, minY: 0, maxY: 6, minZ: -90, maxZ: 90, tag: 'leaf' }, { minX: -E, maxX: E, minY: 0, maxY: 6, minZ: 77, maxZ: 86, tag: 'leaf' }, { minX: -E, maxX: E, minY: 0, maxY: 6, minZ: -86, maxZ: -77, tag: 'leaf' }]);
    // the objective targets (separate meshes: they blow up)
    for (const t of L.targets) { const k = PR.target[t.kind](t); t.group = k.group; t.k = k; k.group.position.set(t.x, t.y0 || 0, t.z); k.group.rotation.y = t.ry || 0; S.add(k.group);
      t.box = { minX: t.x - k.r, maxX: t.x + k.r, minY: 0, maxY: k.h, minZ: t.z - k.r, maxZ: t.z + k.r, tag: 'metal' }; if (k.r > 0) P.add([t.box]); t.my = t.my || k.my || 2.3; }
    if (def.after) def.after(L, S);
    P.buildNav();
    // practical lights: a small fixed pool of point lights that moves to the lamps nearest the player, so the cost
    // per pixel stays the same however many lamps the map has (fewer on low quality)
    L.lights = []; L.lightN = R.Q.name === 'low' ? 4 : R.Q.name === 'medium' ? 6 : 8; L.lightT = -9;
    for (let i = 0; i < L.lightN; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.layers.enableAll(); l.userData = { src: null, ph: Math.random() * 9 }; S.add(l); L.lights.push(l); }
    grass(S, def.reeds, b.banks);
    // what the weathering layer needs (tex.js): the roofed boxes, where no rain or snow falls, shrunk a little so a wall's
    // outer face stays out in the weather, up to their ceiling (y); and the burnt places that blacken what is round them
    const sh = MO.shared, dry = PR.dry, sc = PR.scorch; sh.uDryN.value = Math.min(16, dry.length); sh.uScN.value = Math.min(8, sc.length);
    for (let i = 0; i < 16; i++) { const d = dry[i]; if (d) { sh.uDryB.value[i].set(d.minX + 0.25, d.minZ + 0.25, d.maxX - 0.25, d.maxZ - 0.25); sh.uDryY.value[i] = d.y !== undefined ? d.y : d.maxY - 1; }
      else { sh.uDryB.value[i].set(1e6, 1e6, 1e6, 1e6); sh.uDryY.value[i] = -1e6; } }
    for (let i = 0; i < 8; i++) { const s = sc[i]; if (s) sh.uScorch.value[i].set(s.x, s.y, s.z, s.r); else sh.uScorch.value[i].set(1e6, 1e6, 1e6, 1); }
    // how worn each building is (December 2026, second pass: tex.js), and in a winter mood how the snow lies: drifted
    // against what stands up out of it, trodden on the paths and the patrol routes, rutted by wheels, dirty round fires
    // and craters (ground.js: worked out here, once the colliders are known)
    MO.wear.paint(PR.wear);
    if (MO.mood.snow && MO.ground.snowField) MO.ground.snowField(def, L, P.boxes);
    if (MO.weather) MO.weather.init(def);      // snow, ash, the fires of the wrecks (weather.js)
  }]; };

  /* grass: thin blades in tufts wherever the mask says grass, as one mesh, each a clump leaning outward, dark at the root and paler to the tip. They
     lean in gusts (vertex shader). A mission with water can give reeds(x, z) (0 to 1): beds of tall straw-coloured reeds in
     the same mesh, along the banks, with a few bulrushes standing over them. A hedge's earth bank (PR.hedge in props.js) is
     overgrown with long grass on each side somebody can stand on. Its numbers are its own, so how many blades a
     tuft has can differ by quality. */
  function grass(S, reeds, banks) {
    const rnd = MO.rng(99), low = MO.R.Q.name === 'low', ng = low ? 14000 : 34000, nr = reeds ? (low ? 1000 : 2100) : 0, B = low ? 3 : MO.R.Q.name === 'high' ? 6 : 5, T9 = B * 9, T6 = B * 6;
    const P = new Float32Array(ng * T9), N = new Float32Array(ng * T9), U = new Float32Array(ng * T6), C = new Float32Array(ng * T9); let k = 0;
    const tuft = (x, z, tall, w0, lean, spread, cr, cg, cb) => {
      for (let bl = 0; bl < B; bl++) { const a = rnd() * 6.283, w = w0 * (0.5 + rnd() * 0.6), h = tall * (0.55 + rnd() * 0.55), rr = spread * rnd(), ox = Math.cos(a) * rr, oz = Math.sin(a) * rr, ln = lean * (0.35 + 0.9 * rnd()), lx = Math.cos(a) * h * ln, lz = Math.sin(a) * h * ln, o = (k * B + bl) * 9;
        P[o] = x + ox - Math.sin(a) * w; P[o + 1] = 0; P[o + 2] = z + oz + Math.cos(a) * w; P[o + 3] = x + ox + Math.sin(a) * w; P[o + 4] = 0; P[o + 5] = z + oz - Math.cos(a) * w; P[o + 6] = x + ox + lx; P[o + 7] = h; P[o + 8] = z + oz + lz;
        for (let v = 0; v < 3; v++) { const s = v === 2 ? 1.35 : 0.8; N[o + v * 3 + 1] = 1; C[o + v * 3] = cr * s; C[o + v * 3 + 1] = cg * s; C[o + v * 3 + 2] = cb * s; U[(k * B + bl) * 6 + v * 2 + 1] = v === 2 ? 1 : 0; } }
      k++; };
    const winter = !!MO.mood.snow;      // under snow: a few tufts of dead straw standing out of it, taller (December 2026)
    for (let t = 0; t < ng * 3 && k < ng; t++) {
      const x = (rnd() - 0.5) * 124, z = (rnd() - 0.5) * 156, g = MO.ground.at(x, z); if (g.grass < 0.7 || g.low < 0.44 || !MO.phys.walkable(x, z)) continue;
      const tall = 0.14 + rnd() * 0.22 + (rnd() < 0.06 ? 0.35 : 0), c = 0.7 + rnd() * 0.9, wk = low ? 1 : 0.72;
      if (winter) { if (rnd() > 0.28) continue; tuft(x, z, tall * 1.5 + 0.12, 0.02 * wk, 0.35, low ? 0.15 : 0.09, 1.1 * c, 0.92 * c, 0.55 * c); } else tuft(x, z, tall, 0.024 * wk, 0.6, low ? 0.14 : 0.08, 0.55 * c, 0.8 * c, 0.3 * c);
    }
    // one mesh for each 52 m square of the map, so what is behind the camera is not drawn
    const CELL = 52, cells = {}, at = (x, z) => { const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); return (cells[key] = cells[key] || { t: [], p: [], n: [], u: [], c: [] }); };
    for (let t = 0; t < k; t++) at(P[t * T9], P[t * T9 + 2]).t.push(t);
    // a reed's leaf: a strip that bends over towards its tip (until December 2026 three flat triangles 5 cm wide made a clump)
    const strip = (q, x, z, a, h, w, bend, turn, col, y0) => { const ca = Math.cos(a), sa = Math.sin(a), ta = Math.cos(a + turn), tb = Math.sin(a + turn), L = low ? [0, 0.6, 1] : [0, 0.4, 0.75, 1], W = low ? [0.8, 0.9, 0] : [0.7, 1, 0.7, 0], pt = (i, e) => { const u = L[i], d = bend * u * u * h; return [x + ca * d + ta * W[i] * w * e, (y0 || 0) + h * u * (1 - 0.35 * bend * u * u), z + sa * d + tb * W[i] * w * e, u]; };
      for (let i = 0; i < L.length - 1; i++) { const a0 = pt(i, -1), a1 = pt(i, 1), b0 = pt(i + 1, -1), b1 = pt(i + 1, 1); for (const v of W[i + 1] ? [a0, a1, b1, a0, b1, b0] : [a0, a1, b0]) { const s = 0.4 + 0.85 * v[3]; q.p.push(v[0], v[1], v[2]); q.n.push(0, 1, 0); q.u.push(0, v[3] * v[3]); q.c.push(col[0] * s, col[1] * s, col[2] * s); } } };
    for (let t = 0, m = 0; t < 104000 && m < nr && reeds; t++) {
      const x = (rnd() - 0.5) * 124, z = (rnd() - 0.5) * 156; if (rnd() > reeds(x, z)) continue; m++;
      const c = 0.75 + rnd() * 0.7, old = rnd(), col = [1.5 * c * (0.75 + 0.35 * old), 1.4 * c * (1 - 0.1 * old), 0.6 * c * (0.8 + 0.2 * old)], tall = 0.7 + rnd() * 0.75, q = at(x, z);
      for (let i = 0, nb = low ? 3 : 5; i < nb; i++) { const a = rnd() * 6.283, r = rnd() * 0.16; strip(q, x + Math.cos(a) * r, z + Math.sin(a) * r, a, tall * (0.65 + rnd() * 0.45), 0.011 + rnd() * 0.009, 0.12 + rnd() * rnd() * 0.75, 1.57 + (rnd() - 0.5), col); }
      if (rnd() < 0.2) { const a = rnd() * 6.283, h = tall * 1.12 + 0.12, hd = 0.13 + rnd() * 0.06, bx = x + Math.cos(a) * 0.05, bz = z + Math.sin(a) * 0.05;      // a bulrush: a thin stem and its brown head
        for (const e of [0, 1.57]) { strip(q, bx, bz, a, h, 0.005, 0.02, e, [1.2 * c, 1.1 * c, 0.6 * c]); const cx = Math.cos(a + e) * 0.012, cz = Math.sin(a + e) * 0.012, y0 = h * 0.86 - hd, y1 = h * 0.86, dx = Math.cos(a) * 0.015 * h, dz = Math.sin(a) * 0.015 * h, uu = 0.74;
          for (const v of [[-1, y0], [1, y0], [1, y1], [-1, y0], [1, y1], [-1, y1]]) { q.p.push(bx + dx + cx * v[0], v[1], bz + dz + cz * v[0]); q.n.push(0, 1, 0); q.u.push(0, uu); q.c.push(0.75, 0.42, 0.24); } } }
    }
    (banks || []).forEach((h, i) => { const r2 = MO.rng(4100 + i * 37), nb = Math.ceil(h.len * (low ? 4 : 5) * (winter ? 0.45 : 1));
      for (let j = 0; j < nb * 2; j++) { const side = j & 1 ? 1 : -1, al = (r2() - 0.5) * (h.len + 0.4), u = r2(), th = u * u * 1.1 - 0.4, out = 1 + r2() * r2() * 0.35, tall = (0.35 + r2() * 0.45) * (winter ? 0.8 : 1), c = 0.8 + r2() * 0.8, dry = r2();
        const o = h.at(al, side * 1.75 / h.w, 0.1, 1); if (!MO.phys.walkable(o[0], o[2])) continue;
        const v = h.at(al, side * Math.cos(th), Math.sin(th), th < 0 ? out : 1); if (th < 0 && MO.ground.at(v[0], v[2]).grass < 0.4) continue;
        for (let e = low ? 2 : B - 2; e--;) { const f = h.a + (side < 0 ? 3.1416 : 0) + (r2() - 0.5) * 3.6, rr = r2() * 0.09;      // a tuft: a few blades falling away from the hedge
          strip(at(v[0], v[2]), v[0] + Math.cos(f) * rr, v[2] + Math.sin(f) * rr, f, tall * (0.6 + r2() * 0.55), (low ? 0.024 : 0.021) * (0.7 + r2() * 0.6), 0.25 + r2() * 0.8, 1.57 + (r2() - 0.5), winter ? [1.1 * c, 0.92 * c, 0.55 * c] : [(0.6 + 0.4 * dry) * c, 0.85 * c, 0.32 * c], v[1] - 0.04); } } });
    const m = new THREE.MeshStandardMaterial({ color: winter ? new THREE.Color(0.17, 0.135, 0.075) : new THREE.Color(0.05, 0.065, 0.03), roughness: 0.8, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
    MO.patchStd(m, { wet: 0, macro: 0.8, key: 'blade', snow: 0, grime: 0, dust: 0.35, uniforms: { uTime: MO.shared.uTime }, vpars: 'uniform float uTime;', fend: 'reflectedLight.indirectSpecular *= 0.35;',
      vbegin: 'float gw = sin(uTime * 1.3 + position.x * 0.21 + position.z * 0.17) * 0.6 + sin(uTime * 3.1 + position.x * 1.3) * 0.4; transformed.x += uv.y * (0.05 + 0.09 * gw); transformed.z += uv.y * 0.05 * gw;' });
    // a blade keeps a fifth of the moon's (or sun's) highlight and about a third of the sky's reflection (fend above). Its
    // normal points straight up like the ground's, so looking toward a low moon every blade caught the full glare and the
    // field read as white straw (mission 6, December 2026); real blades stand up and scatter it. Lamps, fires and flashes
    // still glint on them. Done as in ground.js (gSpec).
    { const ob = m.onBeforeCompile, a = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', e = '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )';
      m.onBeforeCompile = (sh, r) => { ob(sh, r); const f = sh.fragmentShader;
        if (f.indexOf(a) > 0 && f.indexOf(e) > f.indexOf(a)) sh.fragmentShader = f.replace(a, 'vec3 bS0 = reflectedLight.directSpecular;\n' + a).replace(e, 'reflectedLight.directSpecular = bS0 + (reflectedLight.directSpecular - bS0) * 0.2;\n' + e); }; }
    L.grass = new THREE.Group(); L.grass.matrixAutoUpdate = false; S.add(L.grass);
    if (!reeds) MO.on('reflect', (on) => { L.grass.visible = !on; });      // (short grass is left out of the puddles' mirror; the reeds along a river are not)
    for (const key in cells) { const q = cells[key], ts = q.t, n = ts.length * T9, p = new Float32Array(n + q.p.length), nn = new Float32Array(p.length), u = new Float32Array(p.length / 3 * 2), c = new Float32Array(p.length);
      ts.forEach((t, i) => { p.set(P.subarray(t * T9, t * T9 + T9), i * T9); nn.set(N.subarray(t * T9, t * T9 + T9), i * T9); u.set(U.subarray(t * T6, t * T6 + T6), i * T6); c.set(C.subarray(t * T9, t * T9 + T9), i * T9); });
      p.set(q.p, n); nn.set(q.n, n); u.set(q.u, n / 3 * 2); c.set(q.c, n);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 1.5;      // (blades lean in the wind)
      const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; L.grass.add(mesh); }
  }
  let lastT = 0;
  L.update = (time) => {
    const p = MO.player.pos, dt = Math.min(0.05, Math.max(0, time - lastT)); lastT = time;
    for (const t of L.targets || []) if (t.k && t.k.update) t.k.update(dt, time);
    if (time - L.lightT > 0.4 || time < L.lightT) { L.lightT = time;
      const pick = MO.props.lights.filter((q) => !q.off).map((q) => ({ q: q, s: Math.hypot(q.x - p.x, q.z - p.z) - q.d * 0.9 })).sort((a, c) => a.s - c.s).slice(0, L.lights.length).map((e) => e.q);
      const free = L.lights.filter((l) => pick.indexOf(l.userData.src) < 0), used = L.lights.map((l) => l.userData.src);
      for (const l of L.lights) if (l.userData.src && l.userData.src.off) { l.userData.src = null; l.intensity = 0; }
      for (const q of pick) if (used.indexOf(q) < 0) { const l = free.shift(); if (!l) break; l.userData.src = q; l.position.set(q.x, q.y, q.z); l.color.setRGB(q.c[0], q.c[1], q.c[2]); l.distance = q.d; l.intensity = 0; } }
    for (const l of L.lights) { const q = l.userData.src; if (!q) { l.intensity = 0; continue; }
      const want = q.i * (q.flicker ? 0.75 + 0.25 * Math.sin(time * 9 + l.userData.ph) * Math.sin(time * 13.7) + 0.15 * Math.sin(time * 31) : 1);
      l.intensity = q.flicker ? want : MO.lerp(l.intensity, want, 0.15); }
  };
  L.relight = () => { L.lightT = -9; };
})();
