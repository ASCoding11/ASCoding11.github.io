/* WWII: Frontline: the level loader. A mission (see missions.js and maps/) gives a ground paint function and a build
   function that adds its static world to a Builder; this file builds it, merges it into chunks, makes the
   objective targets, the light pool and the grass, and builds the path grid. */
(function () {
  'use strict';
  const MO = window.MO, L = MO.level = {}, PR = MO.props;

  L.build = (def) => {
    const R = MO.R, S = R.scene, b = new MO.Builder(), P = MO.phys;
    P.reset(); PR.lights.length = 0; PR.dry.length = 0; PR.fires.length = 0; PR.scorch.length = 0; PR.burning.length = 0; PR.wear.length = 0; PR.craters.length = 0; PR.seed(def.seed || 6644);
    MO.ground.build(def.paint, def.flow, def.sea);
    L.def = def; L.posts = []; L.gates = []; L.targets = [];
    MO.lightBoxes = R.Q.name === 'low';      // (see lightBox in geo.js)
    PR.winter = !!MO.mood.snow;      // a winter map: broadleaf trees bare (props.js)
    def.build(b, L, MO.rng((def.seed || 6644) + 33));
    PR.backdrop(b, def.backdrop || 118, def.backdropSkip);      // backdropSkip(x, z): no far hills there (the sea)
    MO.lightBoxes = false;
    L.meshes = b.build(S, { chunk: 40 });
    P.add(b.colliders);
    // the world's edge: you cannot leave the map
    const E = def.edge || 70;
    P.add([{ minX: -E, maxX: -E + 9, minY: 0, maxY: 6, minZ: -90, maxZ: 90, tag: 'leaf' }, { minX: E - 9, maxX: E, minY: 0, maxY: 6, minZ: -90, maxZ: 90, tag: 'leaf' }, { minX: -E, maxX: E, minY: 0, maxY: 6, minZ: 77, maxZ: 86, tag: 'leaf' }, { minX: -E, maxX: E, minY: 0, maxY: 6, minZ: -86, maxZ: -77, tag: 'leaf' }]);
    // the objective targets (separate meshes: they blow up)
    for (const t of L.targets) { const k = PR.target[t.kind](t); t.group = k.group; t.k = k; k.group.position.set(t.x, t.y0 || 0, t.z); k.group.rotation.y = t.ry || 0; S.add(k.group);
      t.box = { minX: t.x - k.r, maxX: t.x + k.r, minY: 0, maxY: k.h, minZ: t.z - k.r, maxZ: t.z + k.r, tag: 'metal' }; if (k.r > 0) P.add([t.box]); t.my = t.my || k.my || 2.3; }
    if (def.after) def.after(L, S);
    P.buildNav(); P.via = def.via || null;
    // practical lights: a small fixed pool of point lights that moves to the lamps nearest the player, so the cost
    // per pixel stays the same however many lamps the map has (fewer on low quality)
    L.lights = []; L.lightN = R.Q.name === 'low' ? 4 : R.Q.name === 'medium' ? 6 : 8; L.lightT = -9;
    for (let i = 0; i < L.lightN; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 2); l.layers.enableAll(); l.userData = { src: null, ph: Math.random() * 9 }; S.add(l); L.lights.push(l); }
    grass(S, def.reeds);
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
  };

  /* grass: thin blades in tufts wherever the mask says grass, as one mesh. They lean in gusts (vertex shader).
     A mission with water can give reeds(x, z) (0 to 1): tall straw-coloured tufts in the same mesh, along the banks. */
  function grass(S, reeds) {
    const rnd = MO.rng(99), low = MO.R.Q.name === 'low', ng = low ? 14000 : 34000, nr = reeds ? (low ? 1500 : 2600) : 0, n = ng + nr;
    const P = new Float32Array(n * 27), N = new Float32Array(n * 27), U = new Float32Array(n * 18), C = new Float32Array(n * 27); let k = 0;
    const tuft = (x, z, tall, w0, lean, spread, cr, cg, cb) => {
      for (let bl = 0; bl < 3; bl++) { const a = rnd() * 6.283, w = w0 * (0.5 + rnd() * 0.6), h = tall * (0.6 + rnd() * 0.5), ox = (rnd() - 0.5) * spread, oz = (rnd() - 0.5) * spread, lx = Math.cos(a) * h * lean, lz = Math.sin(a) * h * lean, o = (k * 3 + bl) * 9;
        P[o] = x + ox - Math.sin(a) * w; P[o + 1] = 0; P[o + 2] = z + oz + Math.cos(a) * w; P[o + 3] = x + ox + Math.sin(a) * w; P[o + 4] = 0; P[o + 5] = z + oz - Math.cos(a) * w; P[o + 6] = x + ox + lx; P[o + 7] = h; P[o + 8] = z + oz + lz;
        for (let v = 0; v < 3; v++) { N[o + v * 3 + 1] = 1; C[o + v * 3] = cr; C[o + v * 3 + 1] = cg; C[o + v * 3 + 2] = cb; U[(k * 3 + bl) * 6 + v * 2 + 1] = v === 2 ? 1 : 0; } }
      k++; };
    const winter = !!MO.mood.snow;      // under snow: a few tufts of dead straw standing out of it, taller (December 2026)
    for (let t = 0; t < ng * 3 && k < ng; t++) {
      const x = (rnd() - 0.5) * 124, z = (rnd() - 0.5) * 156, g = MO.ground.at(x, z); if (g.grass < 0.7 || g.low < 0.44 || !MO.phys.walkable(x, z)) continue;
      const tall = 0.14 + rnd() * 0.22 + (rnd() < 0.06 ? 0.35 : 0), c = 0.7 + rnd() * 0.9;
      if (winter) { if (rnd() > 0.28) continue; tuft(x, z, tall * 1.5 + 0.12, 0.02, 0.3, 0.3, 1.1 * c, 0.92 * c, 0.55 * c); } else tuft(x, z, tall, 0.024, 0.4, 0.25, 0.55 * c, 0.8 * c, 0.3 * c);
    }
    for (let t = 0; t < nr * 40 && k < n && reeds; t++) {
      const x = (rnd() - 0.5) * 124, z = (rnd() - 0.5) * 156; if (rnd() > reeds(x, z)) continue;
      const c = 0.8 + rnd() * 0.8; tuft(x, z, 0.75 + rnd() * 0.75, 0.05, 0.14, 0.3, 1.5 * c, 1.35 * c, 0.6 * c);
    }
    // one mesh for each 52 m square of the map, so what is behind the camera is not drawn (a tuft is 27 numbers of position)
    const CELL = 52, cells = {}; for (let t = 0; t < k; t++) { const key = Math.floor(P[t * 27] / CELL) + ',' + Math.floor(P[t * 27 + 2] / CELL); (cells[key] = cells[key] || []).push(t); }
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
    for (const key in cells) { const ts = cells[key], n = ts.length, p = new Float32Array(n * 27), nn = new Float32Array(n * 27), u = new Float32Array(n * 18), c = new Float32Array(n * 27);
      ts.forEach((t, i) => { p.set(P.subarray(t * 27, t * 27 + 27), i * 27); nn.set(N.subarray(t * 27, t * 27 + 27), i * 27); u.set(U.subarray(t * 18, t * 18 + 18), i * 18); c.set(C.subarray(t * 27, t * 27 + 27), i * 27); });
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
