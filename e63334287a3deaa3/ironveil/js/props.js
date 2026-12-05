/* Midnight Ops: props. Each function adds parts to a Builder (see geo.js) and writes its colliders by hand. Nothing
   here is a file: a Norman hamlet of stone walls, hedgerow banks, trees, houses, a barn, sandbags, a truck, the flak
   guns and the small clutter around them, all from boxes, lathes, extrusions and tubes with seeded variation. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props = {};
  let rnd = MO.rng(1944);
  PR.seed = (s) => { rnd = MO.rng(s); };
  PR.lights = [];      // {x, y, z, c: [r,g,b], i, d}: practical lights the level turns into point lights
  PR.dry = [];         // boxes the rain does not fall in (under a roof)
  PR.fires = [];       // {x, y, z, s}: places that burn
  const xf = MO.xf, PI = Math.PI, hyp = Math.hypot;
  const jit = (a) => (rnd() - 0.5) * a;
  let LOW = false; MO.on('boot', () => { LOW = MO.R.Q.name === 'low'; });

  MO.on('boot', () => {
    MO.addMat('window_lit', new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.75, 0.55) }), { noCast: true });
    MO.addMat('glow_warm', new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.3) }), { noCast: true });
    MO.addMat('glow_red', new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.5, 0.2) }), { noCast: true });
    MO.addMat('glow_blue', new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 5) }), { noCast: true });
    MO.addMat('glass', MO.patchStd(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.012, 0.016, 0.02), roughness: 0.08, metalness: 0 }), { wet: 0, macro: 0, key: 'glass' }), {});
    MO.addMat('void', new THREE.MeshBasicMaterial({ color: 0x000000 }), { noCast: true });
    const far = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.009, 0.012), vertexColors: true }); MO.addMat('far', far, { noCast: true });
    MO.addMat('sky_dark', new THREE.MeshBasicMaterial({ color: new THREE.Color(0.0035, 0.0045, 0.006), fog: false }), { noCast: true });      // aircraft: a shape darker than any cloud
  });

  // ---- walls and hedgerows
  PR.wall = (b, x1, z1, x2, z2, h, t, mat) => {
    h = h || 1.25; t = t || 0.5; mat = mat || 'stone';
    const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    b.add(MO.chamferBox(t, h, len, 0.05), mat, xf(mx, h / 2, mz, 0, a, 0));
    const n = Math.max(1, Math.round(len / 0.6));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, gone = rnd() < 0.06;
      if (!gone) b.add(LOW ? new THREE.BoxGeometry(t + 0.08 + jit(0.06), 0.13 + rnd() * 0.07, len / n * 0.93) : MO.chamferBox(t + 0.08 + jit(0.06), 0.13 + rnd() * 0.07, len / n * 0.93, 0.04), mat, xf(x1 + (x2 - x1) * u, h + 0.06, z1 + (z2 - z1) * u, jit(0.06), a + jit(0.05), jit(0.09)), 0.8 + rnd() * 0.4); }
    b.colSeg(x1, z1, x2, z2, t, 0, h + 0.13, 'stone');
  };
  /* a long lumpy mass along local z (len long, w its half width, hh its half height): a tube pushed in and out by
     noise along it and round it, its top rising and falling, its ends rounded off. rough is how lumpy (1 for leaves,
     less for an earth bank; foliage shades it like leaves, half leaves out its underside); its numbers come from q.
     Returns the geometry and at(al, cx, up, out), the point on its surface (times out) al along it and round it at
     (cx, up) (a unit circle across it), for putting leaf cards on it. */
  function mound(len, w, hh, q, rough, seg, rad, foliage, half) {
    const o = q() * 90, o2 = q() * 90, o3 = q() * 90, E = 1.1;
    const end = (al) => { const d = MO.clamp((len / 2 - Math.abs(al)) / E, 0, 1); return Math.sqrt(d * (2 - d)); };      // a quarter circle
    const f = (al, cx, up) => 1 + rough * (0.75 * (MO.fbm(al * 0.42 + o + cx * 0.7, up * 0.7 + o2, 3) - 0.44) + 0.5 * (MO.fbm(al * 1.9 + o2 + cx * 1.3, up * 1.3 + o, 2) - 0.375));
    const top = (al) => rough * hh * 0.45 * (MO.fbm(al * 0.2 + o3, 3.3, 3) - 0.44);      // the line of the top, rising and falling along it
    const at = (al, cx, up, out) => { const k = f(al, cx, up) * end(al) * (out || 1); return [cx * w * k, up * hh * k + top(al) * Math.max(0, up) * end(al)]; };
    const g = half ? new THREE.CylinderGeometry(1, 1, len, rad, seg, true, PI / 2 - 0.6, PI + 1.2) : new THREE.CylinderGeometry(1, 1, len, rad, seg, true), p = g.attributes.position, V = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k);
      const cx = V.x, up = -V.z, al = MO.clamp(V.y, -len / 2, len / 2), r = at(al, cx, up), e = f(al, cx, up), tip = 1 - end(al);
      p.setXYZ(k, r[0], r[1], al);
      if (foliage) leafy(g, k, V.set(r[0] * 2, r[1] * 2, al), cx / w, up / hh, Math.sign(al) * tip * 2.5, 0.9, (0.5 + 0.7 * MO.clamp((e - 0.8) / 0.45, 0, 1)) * (0.7 + 0.3 * Math.max(0, up)));
      else leafy(g, k, V.set(r[0] * 3, r[1] * 3, al * 1.5), cx / w, up / hh, Math.sign(al) * tip * 2.5, 0.3, (0.45 + 0.55 * MO.clamp((up + 0.35) / 0.9, 0, 1)) * (0.75 + 0.9 * (e - 1)) * (0.6 + 0.8 * MO.fbm(al * 0.7 + o3, cx * 1.5 + up, 2))); }
    return { g: g, at: at };
  }
  PR.hedge = (b, x1, z1, x2, z2, h, t) => {
    h = h || 3.2; t = t || 2.2;
    const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, ax = (x2 - x1) / len, az = (z2 - z1) / len;
    const dxn = Math.cos(a), dzn = -Math.sin(a);       // across the hedge
    // the shapes take their numbers from a stream of their own (seeded from where the hedge is): the shared stream is
    // drawn exactly as before, so nothing built after a hedge moves
    const q = MO.rng((Math.imul(Math.round(mx * 10), 73856093) ^ Math.imul(Math.round(mz * 10), 19349663) ^ Math.round(len * 100)) >>> 0);
    const cy = 0.95 + (h - 1.35) / 2, hh = (h - 1.35) / 2 + 0.15;      // (both shapes first, so they are the same on every quality)
    const bank = mound(len + 0.6, t * 0.56, 0.78, q, 0.6, Math.ceil(len / (LOW ? 2.4 : 0.9)), LOW ? 4 : 8, false, true);
    const body = mound(len + 0.3, t * 0.33, hh, q, 1, Math.ceil(len / (LOW ? 1.2 : 0.6)), LOW ? 6 : 9, true);
    b.add(bank.g, 'grass', xf(mx, 0.3, mz, 0, a, 0), 0.42);
    for (let i = 0, nb = Math.ceil(len * (LOW ? 2.5 : 6)); i < nb; i++) {      // brambles and weeds over the bank's upper side
      const side = i & 1 ? 1 : -1, al = (q() - 0.5) * len, th = 0.25 + q() * 0.85, cx = side * Math.cos(th), up = Math.sin(th), r = bank.at(al, cx, up, 1.03);
      const sz = (0.55 + q() * 0.45) * (LOW ? 1.4 : 1), y = 0.3 + r[1];
      b.card('leafcard', sz, mx + ax * al + dxn * r[0], y, mz + az * al + dzn * r[0], dxn * cx, 0.3 + up * 0.7, dzn * cx, 0.22 + q() * 0.4); }
    b.add(body.g, 'hedge', xf(mx, cy, mz, 0, a, 0), 0.17);
    const n = Math.ceil(len * 26);      // the same draws from the shared stream as before, on every quality: Low builds every other card, larger
    for (let i = 0; i < n; i++) { const u = rnd(), th = -0.5 + rnd() * 4.14, jy = jit(0.4), sprig = rnd() < 0.06;
      const sz = (0.9 + rnd() * 0.6) * (LOW ? 1.3 : 1), ja = jit(0.3), jl = jit(0.3), c = 0.3 + rnd() * 0.55;
      if (LOW && i % 2) continue;
      // round the body from low on one side to low on the other (the lowest cards hang over the top of the bank)
      const tw = -0.9 + (th + 0.5) * (PI + 1.8) / 4.14, cx = Math.cos(tw), up = Math.max(-0.8, Math.sin(tw)), al = (u - 0.5) * len + ja, r = body.at(al, cx, up, 1.02);
      const lat = r[0] + jl * 0.4, y = cy + r[1] + jy * 0.25 + (sprig ? 0.45 : 0);
      if (y < 0.9) continue;
      b.card('leafcard', sz, mx + ax * al + dxn * lat, y, mz + az * al + dzn * lat, dxn * cx, 0.15 + up * 0.85, dzn * cx, c * (0.95 - 0.2 * Math.max(0, up))); }
    b.colSeg(x1, z1, x2, z2, t * 0.75, 0, 1.15, 'dirt');
    b.colSeg(x1, z1, x2, z2, t * 0.7, 1.15, h - 0.2, 'leaf', true);
  };
  PR.fence = (b, x1, z1, x2, z2) => {
    const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.1));
    for (let i = 0; i <= n; i++) { const u = i / n; b.box('planks_dark', 0.1, 1.25 + jit(0.1), 0.1, x1 + (x2 - x1) * u, 0.6, z1 + (z2 - z1) * u, { ry: a + jit(0.2), rz: jit(0.07), ch: 0.015, col: 0.8 + rnd() * 0.3 }); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { if (rnd() < 0.08) continue; const u = (i + 0.5) / n;
      b.box('planks_dark', 0.035, 0.11, len / n + 0.1, x1 + (x2 - x1) * u, 0.45 + k * 0.5 + jit(0.03), z1 + (z2 - z1) * u, { ry: a, rx: jit(0.03), ch: 0.01, col: 0.8 + rnd() * 0.3 }); }
    b.colSeg(x1, z1, x2, z2, 0.12, 0, 1.05, 'wood');
  };
  /* A tree at x, z, scale s (bare: no leaves). kind is the species: 'oak' (the default: three to five limbs from a fork
     carry one broad, lumpy crown), 'apple' (low and wide, for orchards), 'poplar' (tall and narrow, like the Lombardy
     poplars along French roads and rivers) or 'pine' (a spruce: whorls of drooping branches, each a ragged star); or a
     mix, picked tree by tree: 'woods' (oak and pine), 'field' (mostly oak, some poplars), 'river' (mostly poplars).
     Leaves are lumpy masses that run into each other, with leaf cards over their outer side so a crown's edge is
     ragged against the sky. Only the trunk stops a bullet or a soldier's sight, so leaves start above head height, as
     the old crowns' did. Until December 2026 every tree was seven to ten balls of leaves round the top of a trunk.
     The trunk's collider and the draws from the shared random stream are exactly the old tree's (at High, on every
     quality: Low used to draw fewer, which moved what was built after it, so Low's maps differed a little from High's),
     so nothing built after a tree moves and nothing about play changes; the shapes take their numbers from a stream of
     their own, and may differ by quality. */
  const MIX = { woods: [['oak', 0.55], ['pine', 1]], field: [['oak', 0.8], ['poplar', 1]], river: [['poplar', 0.6], ['oak', 1]] };
  const whorls = [];
  function whorl(i) {     // one whorl of a spruce: seven branches round the trunk whose tips droop, a ragged star; four shapes cached
    i = i % 4; if (whorls[i]) return whorls[i];
    const S = LOW ? 10 : 14, g = new THREE.ConeGeometry(1, 1, S, LOW ? 2 : 3), p = g.attributes.position, n = g.attributes.normal, V = new THREE.Vector3(), r = MO.rng(71 + i);
    const len = []; for (let j = 0; j < S; j++) len.push(j & 1 ? 0.55 + r() * 0.12 : 0.8 + r() * 0.35);   // even edges are branch tips
    for (let k = 0; k < p.count; k++) {
      V.fromBufferAttribute(p, k); const cap = n.getY(k) < -0.99, d = Math.hypot(V.x, V.z), t = cap ? d : 0.5 - V.y;   // t: 0 at the trunk, 1 at the tips
      const j = Math.round(((Math.atan2(V.x, V.z) / 6.2832 * S) % S + S) % S) % S, R = t * (2 - t) * (1 + (len[j] - 1) * t * t), sc = d > 1e-6 ? R / d : 0;
      V.x *= sc; V.z *= sc; V.y = (cap ? -0.5 + (1 - t) * 0.55 : V.y) - R * R * (j & 1 ? 0.16 : 0.3); p.setXYZ(k, V.x, V.y, V.z);
      const W = V.clone(); if (cap) V.set(V.x * 0.5, -1, V.z * 0.5); else V.set(V.x, 0.6 + 0.4 * (1 - t), V.z); V.normalize();
      leafy(g, k, W.multiplyScalar(3), V.x, V.y, V.z, 0.5, cap ? 0.5 : 0.55 + 0.6 * t * t);
    }
    g.userData.tips = len.map((l, j) => [j / S * 6.2832, l]).filter((e, j) => !(j & 1));      // [angle round the trunk, reach] of each branch tip
    return (whorls[i] = g);
  }
  const lumps = [], columns = [], J = new THREE.Vector3();
  /* leaves face every way, so a mass of them is not shaded like a smooth ball: turn the normal at random by noise about
     the size of a twig, and darken the hollows and the underside (a colour the builder multiplies in) */
  function leafy(g, k, V, nx, ny, nz, amt, shade) {
    J.set(MO.fbm(V.x * 5 + 3, V.y * 5 + V.z * 3 + 1, 2) - 0.375, MO.fbm(V.y * 5 + 11, V.z * 5 + V.x * 3 + 7, 2) - 0.375, MO.fbm(V.z * 5 + 23, V.x * 5 + V.y * 3 + 5, 2) - 0.375);
    J.multiplyScalar(amt * 2.6).add(V.set(nx, ny, nz)).normalize(); g.attributes.normal.setXYZ(k, J.x, J.y, J.z);
    let c = g.attributes.color; if (!c) { c = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3); g.setAttribute('color', c); }
    c.setXYZ(k, shade, shade, shade);
  }
  function lump(i) {      // a mass of leaves: a ball pushed in and out by noise, ragged at the size of a leafy twig; six shapes cached
    i = i % 6; if (lumps[i]) return lumps[i];
    const g = new THREE.IcosahedronGeometry(1, LOW ? 1 : 2), p = g.attributes.position, n = g.attributes.normal, V = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k);
      const a = MO.fbm(V.x * 1.5 + i * 9.1 + 20, V.y * 1.5 + V.z * 1.2 + i * 3.7 + 20, 3), c = MO.fbm(V.x * 9 + V.z * 6 + i * 13 + 80, V.y * 9 - V.z * 5 + 80, 2);
      const f = 0.66 + 0.5 * a + 0.45 * (c - 0.375), y = V.y; V.multiplyScalar(f); p.setXYZ(k, V.x, V.y, V.z);
      leafy(g, k, V.clone(), V.x / f, y, V.z / f, 0.9, (0.6 + 0.8 * MO.clamp((f - 0.66) / 0.5, 0, 1)) * (0.72 + 0.32 * (y * 0.5 + 0.5))); }
    return (lumps[i] = g);
  }
  function column(i) {    // a poplar's crown: a tall, narrow, lumpy spindle, widest a third of the way up (y 0 to 1); four shapes cached
    i = i % 4; if (columns[i]) return columns[i];
    const g = new THREE.CylinderGeometry(1, 1, 1, LOW ? 8 : 11, LOW ? 14 : 22, true), p = g.attributes.position, n = g.attributes.normal, V = new THREE.Vector3();
    for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k);
      const t = V.y + 0.5, th = Math.atan2(V.x, V.z), co = Math.cos(th), sn = Math.sin(th);
      const e = 0.45 + 1.0 * MO.fbm(co * 1.4 + i * 7 + 10, sn * 1.4 + t * 14 + i * 3 + 10, 3) + 0.6 * (MO.fbm(co * 3.5 + 40, sn * 3.5 + t * 34 + i * 5 + 40, 2) - 0.375), f = (Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.04) * e;
      p.setXYZ(k, sn * f, t, co * f); leafy(g, k, V.set(sn * 2, t * 12, co * 2), sn, 0.2 + 2.5 * Math.max(0, t - 0.8), co, 0.9, 0.55 + 0.6 * MO.clamp((e - 0.45) / 0.8, 0, 1)); }
    return (columns[i] = g);
  }
  /* the foot of a trunk, where it spreads into four or five roots and runs into the ground (until December 2026 every
     trunk stood on a plinth: a short, wider cylinder). r is the trunk's radius where they meet, h the foot's height,
     and rx, rz lean it with the trunk. Which of four cached shapes a tree gets comes from where it stands, so it draws
     nothing from any stream; each shape is 1 across at the top and starts 0.14 m under the ground. */
  const feet = [];
  function foot(b, x, z, r, h, rx, rz) {
    const i = (Math.round(x * 7) ^ Math.round(z * 13)) & 3;
    if (!feet[i]) {
      const S = LOW ? 9 : 14, g = new THREE.CylinderGeometry(1, 1, 1, S, LOW ? 3 : 5, true), p = g.attributes.position, V = new THREE.Vector3(), q = MO.rng(131 + i);
      const nr = 4 + (i & 1), ang = [], amp = [], C = new Float32Array(p.count * 3);
      for (let k = 0; k < nr; k++) { ang.push((k + (q() - 0.5) * 0.5) * 6.2832 / nr); amp.push(0.7 + q() * 0.6); }
      for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k);
        const u = V.y + 0.5, th = Math.atan2(V.x, V.z); let L = 0;
        for (let m = 0; m < nr; m++) { let a = th - ang[m]; a -= 6.2832 * Math.round(a / 6.2832); L = Math.max(L, amp[m] * Math.exp(-a * a / 0.11)); }
        const R = 1 + Math.pow(1 - u, 2.2) * (0.22 + 1.15 * L), c = 0.72 + 0.28 * Math.pow(u, 0.7);      // darker where it meets the soil
        p.setXYZ(k, Math.sin(th) * R, u, Math.cos(th) * R); C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = c; }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); feet[i] = g;
    }
    b.add(feet[i], 'bark', xf(x, -0.14, z, rx, 0, rz, r, h, r));
  }
  /* a branch along points: MO.tube's shape, with fewer segments on Low */
  const limb = (pts, r, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), LOW ? Math.max(3, pts.length * 2 - 1) : Math.max(4, pts.length * 4), r, LOW ? 4 : seg, false);
  /* one mass of leaves with leaf cards over the half that faces out from the crown's middle (ox, oy, oz) */
  function clump(b, q, s, cx, cy, cz, r, sy, ox, oy, oz, shade, cards, floor, mat, core, cm) {
    const rc = r * (core || 1); b.add(lump(Math.floor(q() * 6)), mat || 'leaves', xf(cx, cy, cz, (q() - 0.5) * 0.4, q() * 6.28, 0, rc, rc * sy, rc), 0.3 * shade);
    for (let k = 0; k < cards; k++) {
      let dx = q() * 2 - 1, dy = q() * 2 - 1, dz = q() * 2 - 1; const l = Math.hypot(dx, dy, dz) || 1, e = r * (0.9 + q() * 0.25); dx /= l; dy /= l; dz /= l;
      if (dx * ox + dy * oy + dz * oz < 0) { dx = -dx; dy = -dy; dz = -dz; }
      const sz = (1.3 + q() * 0.8) * s, y = cy + dy * e * sy, c = (0.45 + q() * 0.8) * shade * (cm || 1); if (y - 0.45 * sz < (floor === undefined ? 2.5 * s : floor)) continue;     // none below head height (a tree's)
      b.card('leafcard', sz, cx + dx * e, y, cz + dz * e, dx, dy + 0.2, dz, c);
    }
  }
  function broadleaf(b, q, x, z, s, h, lx, lz, th, bare, apple) {
    const fork = apple ? (2.9 + q() * 0.4) * s : th, tx = x + lx * fork, tz = z + lz * fork, cards = LOW ? 10 : 16;
    b.cyl('bark', (apple ? 0.11 : 0.13) * s, (apple ? 0.2 : 0.27) * s, fork + 0.25 * s, x + lx * fork * 0.5, (fork + 0.25 * s) / 2, z + lz * fork * 0.5, { seg: LOW ? 6 : 8, rz: -lx, rx: lz });
    { const bot = (apple ? 0.2 : 0.27) * s, top = (apple ? 0.11 : 0.13) * s, fh = (apple ? 0.55 : 0.75) * s; foot(b, x, z, bot - (bot - top) * (fh - 0.14) / (fork + 0.25 * s), fh, lz, -lx); }
    const L = 3 + Math.floor(q() * 3), a0 = q() * 6.283, reach = (apple ? 2.0 : 2.1) * s, lift = apple ? 0.6 : 1.0, ends = [];
    for (let i = 0; i < L; i++) {
      const a = a0 + i * 6.283 / L + (q() - 0.5) * 0.8, d = reach * (0.7 + q() * 0.55), up = d * lift * (0.68 + q() * 0.3), y0 = fork - (q() * (apple ? 0.3 : 0.6)) * s;
      const ca = Math.cos(a), sa = Math.sin(a), ex = tx + ca * d, ey = y0 + up, ez = tz + sa * d;
      b.add(limb([[tx, y0, tz], [tx + ca * d * 0.45, y0 + up * 0.38, tz + sa * d * 0.45], [ex, ey, ez]], (apple ? 0.075 : 0.09) * s, 5), 'bark');
      if (bare || q() < 0.5) { const b2 = a + (q() - 0.5) * 1.6, l2 = d * 0.5;
        b.add(limb([[tx + ca * d * 0.5, y0 + up * 0.45, tz + sa * d * 0.5], [tx + ca * d * 0.5 + Math.cos(b2) * l2, y0 + up * 0.45 + l2 * lift * 0.8, tz + sa * d * 0.5 + Math.sin(b2) * l2]], 0.05 * s, 4), 'bark'); }
      ends.push([ex, ey, ez]);
    }
    if (bare) return;
    // the crown: a mass on the end of every limb, a core and one or two over it, big enough to run into each other
    const cy = fork + reach * lift * 0.75 + (apple ? 0.4 : 0.8) * s, top = cy + 1.7 * s, sh = (y) => 0.72 + 0.5 * MO.clamp((y - fork) / Math.max(0.5, top - fork), 0, 1);
    for (const [ex, ey, ez] of ends) {
      const r = (apple ? 1.15 + q() * 0.3 : 1.45 + q() * 0.4) * s, py = ey + r * 0.3;
      clump(b, q, s, ex, py, ez, r, 0.8 + q() * 0.15, ex - tx, py - cy, ez - tz, sh(py), cards);
    }
    clump(b, q, s, tx, cy - 0.3 * s, tz, (apple ? 1.4 : 1.9) * s, 0.7, 0, -1, 0, sh(cy) * 0.85, LOW ? 3 : 5);     // a core, so no sky shows between the masses
    for (let i = 0, nt = apple ? 1 : 1 + Math.floor(q() * 2); i < nt; i++) {
      const a = q() * 6.28, d = (nt > 1 ? 0.7 : 0.3) * s, px = tx + Math.cos(a) * d, pz = tz + Math.sin(a) * d, r = (apple ? 1.25 : 1.55 + q() * 0.3) * s, py = cy + (apple ? 0.1 : 0.35) * s;
      clump(b, q, s, px, py, pz, r, 0.85, px - tx, 1.2, pz - tz, sh(py + r * 0.5), cards);
    }
  }
  function poplar(b, q, x, z, s, h, lx, lz) {
    const H = h * (2.0 + q() * 0.5), y0 = (2.5 + q() * 0.4) * s, C = H - y0, R = (1.15 + q() * 0.3) * s, cards = LOW ? 18 : 34;
    const w = (t) => R * (Math.sin(Math.PI * Math.pow(t, 0.75)) + 0.04);       // the crown's half width t of the way up it
    b.cyl('bark', 0.06 * s, 0.24 * s, H * 0.75, x + lx * H * 0.06, H * 0.375, z + lz * H * 0.06, { seg: LOW ? 5 : 7, rz: -lx * 0.15, rx: lz * 0.15 });
    foot(b, x, z, 0.24 * s - 0.18 * s * (0.6 * s - 0.14) / (H * 0.75), 0.6 * s, lz * 0.15, -lx * 0.15);
    b.add(column(Math.floor(q() * 4)), 'leaves', xf(x, y0, z, 0, q() * 6.28, 0, R, C, R), 0.3);
    for (let i = 0, n = LOW ? 3 : 5; i < n; i++) { const t = 0.15 + 0.65 * (i + q() * 0.7) / n, a = q() * 6.28, r = w(t) * (0.55 + q() * 0.2);
      b.add(lump(Math.floor(q() * 6)), 'leaves', xf(x + Math.cos(a) * w(t) * 0.6, y0 + C * t, z + Math.sin(a) * w(t) * 0.6, 0, q() * 6.28, 0, r, r * (1.6 + q() * 0.6), r), 0.3 * (0.85 + 0.35 * t)); }
    for (let k = 0; k < cards; k++) { const t = 0.03 + q() * 0.92, a = q() * 6.28, e = w(t) * (0.85 + q() * 0.3), nx = Math.cos(a), nz = Math.sin(a), sz = (1.1 + q() * 0.6) * s;
      if (y0 + C * t - 0.45 * sz < 2.5 * s) continue; b.card('leafcard', sz, x + nx * e, y0 + C * t, z + nz * e, nx, 0.15, nz, (0.45 + q() * 0.8) * (0.85 + 0.35 * t)); }
  }
  /* a card of needles: from (px, py, pz) along the unit direction d, len long and wid wide, its face turned by roll
     about d from lying flat (w, at right angles to d, is the way across it when flat); lit as if it faced n */
  const branchG = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0).toNonIndexed(), FA = new THREE.Vector3(), FB = new THREE.Vector3(), FC = new THREE.Vector3();
  function needles(b, px, py, pz, d, w, roll, len, wid, col, n) {
    FA.copy(w).multiplyScalar(Math.cos(roll)).addScaledVector(FB.crossVectors(d, w), Math.sin(roll)); FC.crossVectors(d, FA);
    b.add(branchG, 'needlecard', new THREE.Matrix4().makeBasis(FB.copy(d).multiplyScalar(len), FA.multiplyScalar(wid), FC).setPosition(px, py, pz), col, { keepUV: true, normal: n });
  }
  function pine(b, q, x, z, s, h) {
    const H = h * (1.6 + q() * 0.45), R0 = (1.7 + q() * 0.5) * s, T = LOW ? 8 : 11, y0 = (3.2 + q() * 0.5) * s, step = (H - y0) / (T + 0.8), tint = [0.19, 0.23, 0.2];
    b.cyl('bark', 0.05 * s, 0.24 * s, H * 0.95, x, H * 0.475, z, { seg: LOW ? 5 : 7 });
    foot(b, x, z, 0.24 * s - 0.19 * s * (0.6 * s - 0.14) / (H * 0.95), 0.6 * s, 0, 0);
    // the branches take their numbers from a stream of their own, from where the tree stands, so the whorls are as before
    const qf = MO.rng((Math.imul(Math.round(x * 10), 2246822519) ^ Math.imul(Math.round(z * 10), 3266489917) ^ 0x2545f491) >>> 0), U = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3();
    /* a branch card from (ax, ay, az) heading f round the trunk, drooping dr, k as wide as it is long. Like a broadleaf's
       leaves, no needles come below 2.5 times the tree's scale (only the trunk stops a bullet or a soldier's sight, so
       needles must hide no one the enemy can see): a card that would droops less, and if that is not enough, is shorter.
       The whorl's solid mass keeps above that line too (until December 2026 the lowest whorls reached 2 times the scale) */
    const branch = (ax, ay, az, f, dr, roll, len, k, col) => {
      const sf = Math.sin(f), cf = Math.cos(f), room = ay - 2.5 * s, side = len * k * 0.5 * Math.abs(Math.sin(roll));
      if (len * Math.sin(dr) + side * Math.cos(dr) > room) dr = Math.max(0.05, Math.asin(MO.clamp((room - side) / len, -1, 1)));
      const low = len * Math.sin(dr) + side * Math.cos(dr); if (low > room) len *= Math.max(0.2, room / low);
      U.set(sf, 0, cf); W.set(cf, 0, -sf); D.copy(U).multiplyScalar(Math.cos(dr)).setY(-Math.sin(dr));
      needles(b, ax, ay, az, D, W, roll, len, len * k, col, [sf * 0.85, 0.45, cf * 0.85]);
    };
    for (let i = 0; i < T; i++) { const t = i / T, y = y0 + step * i, r = (R0 * Math.pow(1 - t, 0.9) + 0.35 * s) * (0.88 + q() * 0.24), hh = step * 2.3, sh = 0.65 + 0.5 * t;
      const g = whorl(i + Math.floor(q() * 4)), cx = x + (q() - 0.5) * 0.15 * s, cy = y + hh * 0.5, cz = z + (q() - 0.5) * 0.15 * s, rx = (q() - 0.5) * 0.1, ry = q() * 6.28;
      /* the whorl's solid mass is the dark inside of the tree (and most of its shadow); its branches are cards of needles
         round it, from the trunk out to the whorl's full reach, drooping more on the lower whorls: one lying along the
         branch, seen from below and above, one on edge, seen from the side, and (not on Low) one more lying beside it. Until December 2026 the
         whorls were the whole tree, solid cones whose undersides made a flat dark roof */
      const lw = Math.max(...g.userData.tips.map((e) => e[1])), hv = Math.min(hh * 0.9, (cy - 2.5 * s - 0.62 * r * lw * 0.075) / (0.5 + 0.3 * lw * lw));   // (its lowest tip, tilted, no lower than its needles may go)
      b.add(g, 'leaves', xf(cx, cy, cz, rx, ry, (q() - 0.5) * 0.1, r * 0.62, hv, r * 0.62), tint.map((c) => c * sh));
      for (const [th, L] of g.userData.tips) {
        const f = th + ry, c = sh * (0.75 + qf() * 0.3), len = r * L * (1.1 + qf() * 0.12), dr = 0.32 + 0.3 * (1 - t) + (qf() - 0.5) * 0.16, ax = cx + Math.sin(f) * 0.1, ay = cy + hh * 0.12, az = cz + Math.cos(f) * 0.1;
        branch(ax, ay, az, f, dr, (qf() - 0.5) * 0.5, len, 0.5, c);
        branch(ax, ay - 0.05, az, f, dr, 1.57 + (qf() - 0.5) * 0.6, len * 0.92, 0.46, c * 0.9);
        if (!LOW) branch(ax, ay - 0.1, az, f + (qf() < 0.5 ? -1 : 1) * (0.22 + qf() * 0.12), dr + 0.1, (qf() - 0.5) * 1.2, len * 0.85, 0.53, c * 0.95);
      }
    }
    b.add(whorl(3), 'leaves', xf(x, y0 + step * T + 0.9 * s, z, 0, q() * 6.28, 0, 0.35 * s, 1.8 * s, 0.35 * s), tint.map((c) => c * 1.15));
  }
  /* a bush (r its radius): a leafy mass on top and a ring of four or five round it, with leaf cards over them. Its
     numbers come from where it stands, so it draws nothing from the shared stream (the map gives it its collider), and
     each mass has a stream of its own, so Low's bush is High's with three of the ring, each a little bigger with a few more cards.
     Its masses are coloured by col, as the old one-ball bush was, and its cards a little less brightly than a tree's
     share of that (cm 0.6), so the side facing the moon doesn't glare; the cards of the ring go right round their
     masses and down to the ground, so a bush's outline is leafy all the way down. */
  PR.bush = (b, r, x, z, col) => {
    const q = MO.rng((Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ 0x5bd1e995) >>> 0), sh = col / 0.3;
    const own = () => MO.rng(Math.floor(q() * 4294967296) >>> 0), n = 4 + Math.floor(q() * 2), a0 = q() * 6.28;
    clump(b, own(), 0.5, x, 0.5 + r * 0.25, z, r * 0.62, 0.85, 0, 1, 0, sh, 14, 0.2, 'hedge', 0.8, 0.6);      // the top
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 6.283 / n + (q() - 0.5) * 0.6, d = r * (0.45 + q() * 0.15), rr = r * (0.44 + q() * 0.14), ca = Math.cos(a), sa = Math.sin(a), y = 0.3 + q() * 0.15, c = sh * (0.8 + q() * 0.35), qi = own();
      if (LOW && i !== 0 && i !== Math.round(n / 3) && i !== Math.round(2 * n / 3)) continue;
      clump(b, qi, 0.5, x + ca * d, y, z + sa * d, rr * (LOW ? 1.15 : 1), 0.9, ca, 0.15, sa, c, LOW ? 12 : 9, -0.15, 'hedge', 0.8, 0.6); }
  };
  PR.tree = (b, x, z, s, bare, kind) => {
    s = s || 1; const h = (5.2 + rnd() * 2.4) * s, lx = jit(0.12), lz = jit(0.12), th = h * 0.55;
    const seed = rnd(); for (let i = 1; i < 12; i++) rnd();                                                  // the old tree's limbs
    if (!bare) { const n = 7 + Math.floor(rnd() * 4); for (let i = n * (7 + 4 * 16); i > 0; i--) rnd(); }      // and its balls and leaf cards (High's count on every quality)
    const q = MO.rng((Math.floor(seed * 4294967296) ^ Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663)) >>> 0);
    if (MIX[kind]) { const u = q(); kind = MIX[kind].find((m) => u < m[1])[0]; }
    if (kind === 'poplar' && !bare) poplar(b, q, x, z, s, h, lx, lz);
    else if (kind === 'pine' && !bare) pine(b, q, x, z, s, h);
    else broadleaf(b, q, x, z, s, h, lx, lz, th, bare, kind === 'apple');
    b.col(x, th / 2, z, 0.5 * s, th, 0.5 * s, 'wood');
  };

  // ---- buildings
  function windowAt(b, x, y, z, ry, lit, mat) {       // on a wall face whose outward normal is +Z after ry
    const m = xf(x, y, z, 0, ry, 0), put = (g, mt, lx, ly, lz, col, rry) => b.add(g, mt, m.clone().multiply(xf(lx, ly, lz, 0, rry || 0, 0)), col);
    put(MO.chamferBox(1.3, 0.24, 0.16, 0.03), 'stone', 0, 0.82, 0.04, 1.25); put(MO.chamferBox(1.36, 0.1, 0.24, 0.02), 'stone', 0, -0.76, 0.07, 1.2);
    put(new THREE.BoxGeometry(0.98, 1.44, 0.03), lit ? 'window_lit' : 'glass', 0, 0.02, 0.0);
    put(new THREE.BoxGeometry(0.05, 1.44, 0.05), 'planks_dark', 0, 0.02, 0.02, 0.6); put(new THREE.BoxGeometry(0.98, 0.05, 0.05), 'planks_dark', 0, 0.25, 0.02, 0.6); put(new THREE.BoxGeometry(0.98, 0.05, 0.05), 'planks_dark', 0, -0.3, 0.02, 0.6);
    const st = rnd();      // shutters: open flat, one ajar, or closed
    if (st < 0.25 && !lit) { put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), mat, -0.25, 0.02, 0.06, 0.9); put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), mat, 0.25, 0.02, 0.06, 1.05); }
    else { put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), mat, -0.78, 0.02, 0.05, 0.9, st < 0.5 ? 0.5 : 0); put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), mat, 0.78, 0.02, 0.05, 1.05, st > 0.8 ? -0.7 : 0); }
    if (lit) { const p = new THREE.Vector3(0, 0, 1.1).applyMatrix4(b.base ? b.base.clone().multiply(m) : m); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.52, 0.2], i: 1.1, d: 9 }); }
  }
  function roof(b, w, d, h, rh, mat, over) {
    const sl = hyp(d / 2 + over, rh * (1 + over / (d / 2))), pitch = Math.atan2(rh, d / 2);
    b.box(mat, w + over * 2, 0.16, sl, 0, h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, (d / 2 + over) / 2 - 0.02, { rx: pitch, ch: 0.03 });
    b.box(mat, w + over * 2, 0.16, sl, 0, h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, -(d / 2 + over) / 2 + 0.02, { rx: -pitch, ch: 0.03 });
    b.box(mat, w + over * 2 + 0.05, 0.14, 0.3, 0, h + rh + 0.06, 0, { ch: 0.05, col: 0.8 });
  }
  /* a two-storey stone or plaster house; ry in quarter turns keeps its collider exact */
  PR.house = (b, x, z, ry, w, d, o) => {
    o = o || {}; const h = o.h || 5.6, rh = o.rh || d * 0.42, mat = o.mat || 'stone', sh = o.shutter || 'paint_blue', lit = o.lit || [];
    b.at(x, 0, z, ry);
    b.box(mat, w, h, d, 0, h / 2, 0, { ch: 0.04 });
    b.box('stone', w + 0.14, 0.55, d + 0.14, 0, 0.27, 0, { ch: 0.04, col: 0.8 });
    b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], w - 0.02), mat, xf(0, h - 0.01, 0, 0, PI / 2, 0));
    roof(b, w, d, h, rh, 'slate', 0.4);
    let k = 0; const cols = Math.max(2, Math.floor(w / 2.7));
    for (let f = 0; f < 2; f++) for (let c = 0; c < cols; c++) { const wx = (c + 0.5) / cols * w - w / 2, wy = 1.75 + f * 2.5;
      if (!(f === 0 && c === (o.door === undefined ? Math.floor(cols / 2) : o.door))) windowAt(b, wx, wy, d / 2, 0, lit.indexOf(k) >= 0, sh); k++;
      windowAt(b, wx, wy, -d / 2, PI, lit.indexOf(k) >= 0, sh); k++; }
    for (let f = 0; f < 2; f++) { windowAt(b, w / 2, 1.75 + f * 2.5, 0, PI / 2, lit.indexOf(k) >= 0, sh); k++; windowAt(b, -w / 2, 1.75 + f * 2.5, 0, -PI / 2, lit.indexOf(k) >= 0, sh); k++; }
    const dx = ((o.door === undefined ? Math.floor(cols / 2) : o.door) + 0.5) / cols * w - w / 2;
    b.box('planks_dark', 1.05, 2.15, 0.1, dx, 1.08, d / 2 + 0.02, { ch: 0.015, col: 0.75 }); b.box('stone', 1.5, 0.26, 0.2, dx, 2.3, d / 2 + 0.05, { ch: 0.03, col: 1.25 });
    b.box('stone', 0.2, 2.2, 0.16, dx - 0.64, 1.1, d / 2 + 0.04, { ch: 0.03, col: 1.2 }); b.box('stone', 0.2, 2.2, 0.16, dx + 0.64, 1.1, d / 2 + 0.04, { ch: 0.03, col: 1.2 });
    b.box('stone', 1.6, 0.16, 0.5, dx, 0.08, d / 2 + 0.25, { ch: 0.03 }); b.box('brass', 0.03, 0.12, 0.05, dx + 0.38, 1.05, d / 2 + 0.08, { ch: 0.01 });
    for (let c = 0; c < (o.chimneys || 1); c++) { const cx = (c ? -1 : 1) * (w / 2 - 0.7);
      b.box('stone', 0.75, rh + 1.3, 0.75, cx, h + (rh + 1.3) / 2, 0, { ch: 0.04, col: 0.85 }); b.box('stone', 0.9, 0.14, 0.9, cx, h + rh + 1.3, 0, { ch: 0.03 });
      b.cyl('paint_red', 0.11, 0.14, 0.4, cx - 0.16, h + rh + 1.55, 0, { seg: 8 }); b.cyl('paint_red', 0.11, 0.14, 0.4, cx + 0.16, h + rh + 1.55, 0, { seg: 8 }); }
    b.col(0, (h + rh * 0.6) / 2, 0, w, h + rh * 0.6, d, 'stone');
    b.at();
  };
  /* a farmhouse you fight through. The ground floor is rooms (stone walls, a plank floor, a beamed ceiling); the upper floor
     and the roof are a shell. o.open lists the openings as [side, centre, width, door]: side 'f' is the front (+Z), 'b' the
     back, 'l' the -X end, 'r' the +X end; centre is measured along that wall in the house's own frame. A doorway the path
     grid must get through is 2 m wide with its centre on a whole metre in the world. A window has a sill you can kneel
     behind and shoot over. o.part is an inner wall across the house: [x, doorway centre z, doorway width]. o.lamps: where
     a lamp hangs, [x, z] each. Use quarter turns for ry so the colliders stay exact. */
  PR.farmhouse = (b, x, z, ry, w, d, o) => {
    o = o || {}; const h = o.h || 5.6, rh = d * 0.42, T = 0.45, H1 = 2.7, SILL = 1.05, TOP = 2.15, mat = o.mat || 'stone', sh = o.shutter || 'paint_blue', lit = o.lit || [];
    b.at(x, 0, z, ry);
    // one wall along x (at z = c) or along z (at x = c) from a0 to a1, with its holes; out: which way is outside (0: an inner wall)
    const run = (ax, c, a0, a1, holes, out, th, top) => { th = th || T; top = top || h;
      const part = (u0, u1, y0, y1, col) => { if (u1 - u0 < 0.02 || y1 - y0 < 0.02) return; const m = (u0 + u1) / 2, l = u1 - u0, cy = (y0 + y1) / 2, hh = y1 - y0;
        if (ax === 'x') { b.box(mat, l, hh, th, m, cy, c, { ch: 0.02, col: col }); b.col(m, cy, c, l, hh, th, 'stone'); } else { b.box(mat, th, hh, l, c, cy, m, { ch: 0.02, col: col }); b.col(c, cy, m, th, hh, l, 'stone'); } };
      const trim = (mt, a, y, e, l, hh, t2, col) => { if (ax === 'x') b.box(mt, l, hh, t2, a, y, c + out * e, { ch: 0.02, col: col }); else b.box(mt, t2, hh, l, c + out * e, y, a, { ch: 0.02, col: col }); };
      let at = a0;
      for (const g of holes.slice().sort((p, q) => p[0] - q[0])) { const g0 = g[0] - g[1] / 2, g1 = g[0] + g[1] / 2; part(at, g0, 0, top); if (!g[2]) part(g0, g1, 0, SILL); part(g0, g1, TOP, top, 0.92); at = g1;
        if (!out) continue;
        trim('stone', g[0], TOP + 0.13, th / 2 + 0.03, g[1] + 0.5, 0.26, 0.16, 1.25);                                                  // lintel
        for (const q of [-1, 1]) trim('stone', g[0] + q * (g[1] / 2 + 0.1), (g[2] ? 0 : SILL) / 2 + TOP / 2, th / 2 + 0.02, 0.2, TOP - (g[2] ? 0 : SILL), 0.12, 1.2);      // jambs
        if (g[2]) trim('stone', g[0], 0.07, th / 2 + 0.2, g[1] + 0.3, 0.14, 0.5, 1);                                                    // doorstep
        else { trim('stone', g[0], SILL + 0.04, th / 2 + 0.06, g[1] + 0.26, 0.1, 0.26, 1.2); for (const q of [-1, 1]) trim(sh, g[0] + q * (g[1] / 2 + 0.36), (SILL + TOP) / 2, th / 2 + 0.04, 0.5, TOP - SILL, 0.05, q > 0 ? 1.05 : 0.9); } }      // sill, shutters open flat
      part(at, a1, 0, top); };
    const side = (k) => (o.open || []).filter((q) => q[0] === k).map((q) => q.slice(1));
    run('x', d / 2 - T / 2, -w / 2, w / 2, side('f'), 1); run('x', -d / 2 + T / 2, -w / 2, w / 2, side('b'), -1);
    run('z', -w / 2 + T / 2, -d / 2 + T, d / 2 - T, side('l'), -1); run('z', w / 2 - T / 2, -d / 2 + T, d / 2 - T, side('r'), 1);
    if (o.part) run('z', o.part[0], -d / 2 + T, d / 2 - T, [[o.part[1], o.part[2], true]], 0, 0.3, H1);
    b.box('planks_dark', w - 2 * T, 0.06, d - 2 * T, 0, 0.03, 0, { ch: 0, col: 0.55 });                                                 // floor
    b.box('planks', w - 2 * T + 0.1, 0.1, d - 2 * T + 0.1, 0, H1 + 0.05, 0, { ch: 0, col: 0.4 });                                       // ceiling, its beams
    for (let i = 0; i < 6; i++) b.box('planks_dark', 0.18, 0.2, d - 2 * T, -w / 2 + (i + 0.5) * w / 6, H1 - 0.1, 0, { ch: 0.02, col: 0.5 });
    b.col(0, (H1 + 0.1 + h + rh * 0.6) / 2, 0, w, h + rh * 0.6 - H1 - 0.1, d, 'stone');                                                 // everything above the ceiling is solid
    b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], w - 0.02), mat, xf(0, h - 0.01, 0, 0, PI / 2, 0)); roof(b, w, d, h, rh, 'slate', 0.4);
    let k = 0; const cols = Math.max(2, Math.floor(w / 2.7));                                                                           // the upper windows, as on the other houses
    for (let c = 0; c < cols; c++) { const wx = (c + 0.5) / cols * w - w / 2; windowAt(b, wx, 4.25, d / 2, 0, lit.indexOf(k) >= 0, sh); k++; windowAt(b, wx, 4.25, -d / 2, PI, lit.indexOf(k) >= 0, sh); k++; }
    windowAt(b, w / 2, 4.25, 0, PI / 2, false, sh); windowAt(b, -w / 2, 4.25, 0, -PI / 2, false, sh);
    for (let c = 0; c < (o.chimneys || 1); c++) { const cx = (c ? -1 : 1) * (w / 2 - 0.7);
      b.box('stone', 0.75, rh + 1.3, 0.75, cx, h + (rh + 1.3) / 2, 0, { ch: 0.04, col: 0.85 }); b.box('stone', 0.9, 0.14, 0.9, cx, h + rh + 1.3, 0, { ch: 0.03 });
      b.cyl('paint_red', 0.11, 0.14, 0.4, cx - 0.16, h + rh + 1.55, 0, { seg: 8 }); b.cyl('paint_red', 0.11, 0.14, 0.4, cx + 0.16, h + rh + 1.55, 0, { seg: 8 }); }
    for (const q of o.lamps || []) { b.cyl('steel_dark', 0.006, 0.006, H1 - 2.25, q[0], (H1 + 2.25) / 2, q[1], { seg: 4 }); b.cyl('paint_dark', 0.16, 0.04, 0.1, q[0], 2.25, q[1], { seg: 10 }); b.sph('glow_warm', 0.05, q[0], 2.17, q[1], { seg: 6, seg2: 4 });
      const p = new THREE.Vector3(q[0], 2.0, q[1]).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.2], i: 1.9, d: 9 }); }
    const c0 = new THREE.Vector3(-w / 2, 0, -d / 2).applyMatrix4(b.base), c1 = new THREE.Vector3(w / 2, 0, d / 2).applyMatrix4(b.base);
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: h + rh });
    b.at();
  };
  /* an open-fronted barn you can walk into: stone base, plank walls, a wide doorway on +Z */
  PR.barn = (b, x, z, ry, w, d) => {
    w = w || 13; d = d || 9; const h = 4.6, rh = d * 0.38, t = 0.32, dw = 4.2, dh = 3.6;
    b.at(x, 0, z, ry);
    const slab = (mt, sw, shh, sd, sx, sy, sz, tag) => { b.box(mt, sw, shh, sd, sx, sy, sz, { ch: 0.03 }); b.col(sx, sy, sz, sw, shh, sd, tag); };
    slab('stone', w, 1.1, t + 0.1, 0, 0.55, -d / 2, 'stone'); slab('planks_dark', w, h - 1.1, t, 0, 1.1 + (h - 1.1) / 2, -d / 2, 'wood');
    for (const s of [-1, 1]) { slab('stone', t + 0.1, 1.1, d, s * w / 2, 0.55, 0, 'stone'); slab('planks_dark', t, h - 1.1, d, s * w / 2, 1.1 + (h - 1.1) / 2, 0, 'wood');
      const fw = (w - dw) / 2; slab('stone', fw, 1.1, t + 0.1, s * (dw / 2 + fw / 2), 0.55, d / 2, 'stone'); slab('planks_dark', fw, h - 1.1, t, s * (dw / 2 + fw / 2), 1.1 + (h - 1.1) / 2, d / 2, 'wood');
      b.box('planks', dw / 2, dh, 0.09, s * (dw / 2 + dw / 4 + 0.05), dh / 2 + 0.1, d / 2 + 0.25, { ch: 0.015, col: 0.8, ry: s * 0.06 });     // doors swung open
      b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], 0.2), 'planks_dark', xf(s * (w / 2 - 0.1), h - 0.01, 0, 0, PI / 2, 0)); }
    slab('planks_dark', dw, h - dh, t, 0, dh + (h - dh) / 2, d / 2, 'wood'); b.box('planks', dw + 0.5, 0.3, 0.36, 0, dh + 0.1, d / 2, { ch: 0.03, col: 0.7 });
    roof(b, w, d, h, rh, 'slate', 0.5);
    for (let i = 0; i < 5; i++) b.box('planks', 0.22, 0.24, d - 0.5, -w / 2 + (i + 0.5) * w / 5, h - 0.15, 0, { ch: 0.02, col: 0.6 });    // tie beams
    for (const s of [-1, 1]) b.box('planks', 0.24, h - 0.3, 0.24, s * 2.6, (h - 0.3) / 2, 0.5, { ch: 0.02, col: 0.6 });
    b.col(-2.6, 2, 0.5, 0.28, 4, 0.28, 'wood'); b.col(2.6, 2, 0.5, 0.28, 4, 0.28, 'wood');
    PR.haystack(b, -w / 2 + 2.2, -d / 2 + 1.7, 3); PR.haystack(b, -w / 2 + 2.0, 1.2, 2); PR.crate(b, w / 2 - 1.6, 0, -d / 2 + 1.4, 0.3, 1.1); PR.crate(b, w / 2 - 1.5, 0, -0.6, 0.1, 0.9); PR.barrel(b, w / 2 - 1.4, 1.2);
    const c0 = new THREE.Vector3(-w / 2, 0, -d / 2).applyMatrix4(b.base), c1 = new THREE.Vector3(w / 2, 0, d / 2).applyMatrix4(b.base);
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: h + rh });
    const lp = new THREE.Vector3(0, 3.3, 0.6).applyMatrix4(b.base); b.cyl('steel_dark', 0.01, 0.01, 0.9, 0, 3.9, 0.6, { seg: 4 }); b.sph('glow_warm', 0.07, 0, 3.4, 0.6, { seg: 6, seg2: 4 }); b.cyl('paint_dark', 0.2, 0.05, 0.12, 0, 3.5, 0.6, { seg: 10 });
    PR.lights.push({ x: lp.x, y: lp.y, z: lp.z, c: [1, 0.5, 0.18], i: 2.2, d: 13 });
    b.at();
  };
  PR.church = (b, x, z, ry) => {
    b.at(x, 0, z, ry);
    b.box('stone', 6.4, 17, 6.4, 0, 8.5, 0, { ch: 0.06 }); b.box('stone', 6.9, 0.5, 6.9, 0, 12.5, 0, { ch: 0.05, col: 1.15 }); b.box('stone', 7.0, 1.0, 7.0, 0, 0.5, 0, { ch: 0.05, col: 0.8 });
    b.add(new THREE.ConeGeometry(4.9, 8.5, 4, 1), 'slate', xf(0, 21.2, 0, 0, PI / 4, 0)); b.box('steel_dark', 0.06, 1.6, 0.06, 0, 26.2, 0, { ch: 0 }); b.box('steel_dark', 0.7, 0.06, 0.06, 0, 26.5, 0, { ch: 0 });
    for (let s = 0; s < 4; s++) { const a = s * PI / 2, m = xf(Math.sin(a) * 3.21, 14.6, Math.cos(a) * 3.21, 0, a, 0);
      b.add(new THREE.BoxGeometry(1.1, 2.6, 0.06), 'void', m); b.add(MO.chamferBox(1.5, 0.25, 0.2, 0.03), 'stone', xf(Math.sin(a) * 3.25, 13.15, Math.cos(a) * 3.25, 0, a, 0), 1.2); }
    b.box('planks_dark', 1.8, 3.0, 0.14, 0, 1.5, 3.24, { ch: 0.02, col: 0.7 }); b.box('stone', 2.5, 0.4, 0.3, 0, 3.25, 3.25, { ch: 0.04, col: 1.2 });
    b.col(0, 8.5, 0, 6.4, 17, 6.4, 'stone');
    // the nave behind the tower: shelled, walls broken to different heights
    const L = 16, W = 9; let u = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const hh = [6.5, 6.2, 3.4, 5.8, 2.2, 4.6][(i + (s > 0 ? 2 : 0)) % 6] + jit(0.6), zz = -3.2 - (i + 0.5) * L / 6;
      b.box('stone', 0.8, hh, L / 6 + 0.02, s * W / 2, hh / 2, zz, { ch: 0.05, col: 0.9 + jit(0.2) }); b.col(s * W / 2, hh / 2, zz, 0.8, hh, L / 6, 'stone');
      if (hh > 5) b.add(new THREE.BoxGeometry(0.1, 2.6, 1.0), 'void', xf(s * (W / 2 + 0.38), 3.6, zz, 0, 0, 0)); u++; }
    b.box('stone', W, 7.5, 0.8, 0, 3.75, -3.2 - L, { ch: 0.05 }); b.col(0, 3.75, -3.2 - L, W, 7.5, 0.8, 'stone');
    for (let i = 0; i < 9; i++) { const rx = jit(W - 2.5), rz = -5 - rnd() * (L - 4), s2 = 0.4 + rnd() * 0.7; b.box('stone', s2 * 1.3, s2 * 0.7, s2, rx, s2 * 0.3, rz, { ch: 0.08, ry: rnd() * 3, rz: jit(0.5), col: 0.7 + rnd() * 0.4 }); }
    b.col(0, 0.25, -11, 5, 0.5, 9, 'stone'); void u;
    b.at();
  };
  PR.grave = (b, x, z, ry) => {
    const t = rnd();
    if (t < 0.55) { b.box('stone', 0.16, 1.15 + rnd() * 0.3, 0.16, x, 0.6, z, { ry: ry, rz: jit(0.12), ch: 0.03, col: 1.1 }); b.box('stone', 0.62, 0.15, 0.15, x, 0.85, z, { ry: ry, rz: jit(0.12), ch: 0.03, col: 1.1 }); }
    else b.box('stone', 0.6, 0.85 + rnd() * 0.3, 0.14, x, 0.42, z, { ry: ry, rx: jit(0.2), ch: 0.06, col: 0.9 + rnd() * 0.3 });
    b.box('grass', 0.8, 0.16, 1.8, x - Math.sin(ry) * 1.0, 0.05, z - Math.cos(ry) * 1.0, { ry: ry, ch: 0.07 });
    b.col(x, 0.5, z, 0.5, 1.0, 0.5, 'stone');
  };

  // ---- cover and clutter
  PR.sandbags = (b, x1, z1, x2, z2, rows) => {
    rows = rows || 3; const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.6));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) { const u = (i + 0.5 + (r % 2) * 0.5) / n;
      b.add(MO.chamferBox(0.36 + jit(0.04), 0.2, len / n * 1.02, 0.09), 'burlap', xf(x1 + (x2 - x1) * u + jit(0.04), 0.1 + r * 0.185, z1 + (z2 - z1) * u + jit(0.04), jit(0.07), a + jit(0.09), jit(0.07)), 0.75 + rnd() * 0.5); }
    b.colSeg(x1, z1, x2, z2, 0.4, 0, rows * 0.185 + 0.03, 'dirt');
  };
  PR.sandbagRing = (b, x, z, r, gapA, rows) => {
    const n = Math.round(2 * PI * r / 0.6);
    for (let i = 0; i < n; i++) { const a0 = i / n * PI * 2, a1 = (i + 1) / n * PI * 2, am = (a0 + a1) / 2; if (Math.abs(MO.angDiff(am, gapA)) < 0.42) continue;
      PR.sandbags(b, x + Math.sin(a0) * r, z + Math.cos(a0) * r, x + Math.sin(a1) * r, z + Math.cos(a1) * r, rows || 4); }
  };
  PR.crate = (b, x, y, z, ry, s, mat) => {
    s = s || 1; mat = mat || 'planks'; const w = 0.9 * s, h = 0.6 * s, d = 0.6 * s, m = xf(x, y + h / 2, z, 0, ry || 0, 0), c = 0.8 + rnd() * 0.4;
    b.add(MO.chamferBox(w, h, d, 0.012), mat, m, c);
    for (const sx of [-1, 1]) { b.add(MO.chamferBox(0.07, h + 0.03, d + 0.03, 0.008), mat, m.clone().multiply(xf(sx * (w / 2 - 0.1), 0, 0)), c * 0.8); }
    b.add(MO.chamferBox(w + 0.03, 0.06, d + 0.03, 0.008), mat, m.clone().multiply(xf(0, h / 2 - 0.03, 0)), c * 0.85);
    b.add(new THREE.BoxGeometry(0.1, 0.02, 0.012), 'steel_dark', m.clone().multiply(xf(0, 0.05, d / 2 + 0.02)));
    const r = Math.max(w, d) * 0.5 * (Math.abs(Math.sin(2 * (ry || 0))) * 0.25 + 1); b.col(x, y + h / 2, z, r * 2 * (w / Math.max(w, d)), h, r * 2 * (d / Math.max(w, d)), 'wood');
  };
  PR.crates = (b, x, z, ry, n) => { let k = 0; const c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < n; i++) { const lx = (i % 3 - 1) * 1.0 + jit(0.1), lz = Math.floor(i / 3) * 0.75 + jit(0.08), top = i % 3 === 1 && rnd() < 0.7;
      PR.crate(b, x + lx * c + lz * s, 0, z - lx * s + lz * c, ry + jit(0.15), 1, i % 2 ? 'planks' : 'paint_olive'); if (top) { PR.crate(b, x + lx * c + lz * s + jit(0.1), 0.6, z - lx * s + lz * c, ry + jit(0.3), 0.85, 'paint_olive'); k++; } } void k; };
  PR.barrel = (b, x, z, mat) => {
    b.add(MO.lathe([[0, 0], [0.27, 0], [0.285, 0.02], [0.285, 0.28], [0.3, 0.3], [0.285, 0.32], [0.285, 0.58], [0.3, 0.6], [0.285, 0.62], [0.285, 0.86], [0.27, 0.88], [0.25, 0.86], [0, 0.86]], 14), mat || 'paint_olive', xf(x, 0, z, 0, rnd() * 6, 0), 0.8 + rnd() * 0.4);
    b.col(x, 0.44, z, 0.56, 0.88, 0.56, 'metal');
  };
  PR.jerry = (b, x, z, ry) => { const m = xf(x, 0.23, z, 0, ry, jit(0.05)); b.add(MO.chamferBox(0.34, 0.46, 0.15, 0.03), 'paint_olive', m, 0.9 + rnd() * 0.3); b.add(MO.chamferBox(0.16, 0.03, 0.03, 0.01), 'paint_olive', m.clone().multiply(xf(-0.03, 0.25, 0)), 0.8); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), 'steel_dark', m.clone().multiply(xf(0.12, 0.25, 0))); };
  PR.haystack = (b, x, z, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < (n - i); j++) b.add(MO.chamferBox(1.1, 0.48, 0.55, 0.07), 'burlap', xf(x + jit(0.1), 0.24 + i * 0.47, z + (j - (n - i) / 2 + 0.5) * 0.6, 0, jit(0.1), 0), [1.25 + rnd() * 0.3, 1.1 + rnd() * 0.2, 0.7]);
    b.col(x, n * 0.24, z, 1.1, n * 0.47, n * 0.6, 'dirt'); };
  PR.well = (b, x, z) => {
    b.add(MO.lathe([[0.72, 0], [0.98, 0], [1.0, 0.85], [0.95, 0.95], [0.75, 0.95], [0.72, 0.85], [0.72, 0]], 14), 'stone', xf(x, 0, z));
    b.add(new THREE.CircleGeometry(0.73, 14), 'void', xf(x, 0.25, z, -PI / 2, 0, 0));
    for (const s of [-1, 1]) b.box('planks_dark', 0.14, 2.3, 0.14, x + s * 0.92, 1.15, z, { ch: 0.02 });
    b.box('planks_dark', 2.2, 0.12, 0.12, x, 2.05, z, { ch: 0.02 }); b.cyl('planks', 0.09, 0.09, 1.6, x, 1.75, z, { rz: PI / 2, seg: 8 });
    b.box('slate', 2.5, 0.08, 0.95, x, 2.45, z + 0.4, { rx: 0.6, ch: 0.02 }); b.box('slate', 2.5, 0.08, 0.95, x, 2.45, z - 0.4, { rx: -0.6, ch: 0.02 });
    b.cyl('steel_dark', 0.008, 0.008, 0.75, x + 0.2, 1.35, z, { seg: 4 }); b.add(MO.lathe([[0, 0], [0.13, 0], [0.16, 0.26], [0.145, 0.26], [0.12, 0.02], [0, 0.02]], 10), 'paint_dark', xf(x + 0.2, 0.75, z));
    b.col(x, 0.5, z, 2.0, 1.0, 2.0, 'stone');
  };
  function wheel(b, m, r, wd, spoked) {
    if (spoked) { b.add(new THREE.TorusGeometry(r, 0.045, 6, 22), 'planks_dark', m.clone().multiply(xf(0, 0, 0, 0, PI / 2, 0)), 0.7); b.add(new THREE.TorusGeometry(r + 0.03, 0.02, 4, 22), 'steel_dark', m.clone().multiply(xf(0, 0, 0, 0, PI / 2, 0)));
      for (let i = 0; i < 10; i++) b.add(new THREE.CylinderGeometry(0.025, 0.03, r, 5), 'planks_dark', m.clone().multiply(xf(0, 0, 0, i / 10 * PI * 2, 0, 0)).multiply(xf(0, r / 2, 0)), 0.8);
      b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8), 'planks_dark', m.clone().multiply(xf(0, 0, 0, 0, 0, PI / 2)), 0.6); }
    else { b.add(MO.lathe([[0, -wd / 2], [r * 0.82, -wd / 2], [r * 0.96, -wd * 0.36], [r, -wd * 0.15], [r, wd * 0.15], [r * 0.96, wd * 0.36], [r * 0.82, wd / 2], [0, wd / 2]], 16), 'rubber', m.clone().multiply(xf(0, 0, 0, 0, 0, PI / 2)));
      b.add(MO.lathe([[0, -wd / 2 - 0.02], [r * 0.55, -wd / 2 - 0.02], [r * 0.6, -wd / 2 + 0.03], [r * 0.6, wd / 2 - 0.03], [r * 0.55, wd / 2 + 0.02], [0, wd / 2 + 0.02]], 12), 'paint_field', m.clone().multiply(xf(0, 0, 0, 0, 0, PI / 2)), 0.7);
      b.add(new THREE.CylinderGeometry(0.09, 0.09, wd + 0.1, 8), 'steel_dark', m.clone().multiply(xf(0, 0, 0, 0, 0, PI / 2))); }
  }
  PR.cart = (b, x, z, ry) => {
    b.at(x, 0, z, ry);
    b.box('planks', 1.5, 0.08, 3.0, 0, 0.95, 0, { ch: 0.015, rx: -0.09 });
    for (const s of [-1, 1]) { b.box('planks', 0.06, 0.5, 3.0, s * 0.74, 1.2, 0, { ch: 0.012, rx: -0.09, col: 0.85 }); wheel(b, xf(s * 0.92, 0.72, -0.1), 0.72, 0.1, true);
      b.box('planks_dark', 0.08, 0.08, 2.6, s * 0.45, 0.68, 2.55, { ch: 0.012, rx: 0.27 }); }
    b.box('planks', 1.5, 0.5, 0.06, 0, 1.3, -1.48, { ch: 0.012 }); b.cyl('steel_dark', 0.04, 0.04, 1.9, 0, 0.72, -0.1, { rz: PI / 2, seg: 6 });
    b.box('burlap', 1.2, 0.5, 1.6, 0, 1.25, -0.3, { ch: 0.2, col: [1.2, 1.05, 0.7] });
    b.col(0, 0.8, 0, 2.0, 1.6, 3.2, 'wood'); b.at();
  };
  /* a three-ton army truck, nose toward local +Z */
  PR.truck = (b, x, z, ry, mat) => {
    mat = mat || 'paint_field'; b.at(x, 0, z, ry);
    for (const s of [-1, 1]) { b.box('steel_dark', 0.1, 0.16, 5.6, s * 0.42, 0.72, -0.2, { ch: 0.02 }); wheel(b, xf(s * 0.92, 0.46, 2.0), 0.46, 0.24); wheel(b, xf(s * 0.82, 0.46, -1.9), 0.46, 0.22); wheel(b, xf(s * 1.07, 0.46, -1.9), 0.46, 0.22);
      b.add(MO.extrude([[-0.62, 0], [-0.5, 0.36], [-0.2, 0.52], [0.25, 0.52], [0.55, 0.34], [0.66, 0], [0.56, 0], [0.45, 0.26], [0.2, 0.42], [-0.18, 0.42], [-0.42, 0.28], [-0.52, 0]], 0.34), mat, xf(s * 0.93, 0.62, 2.0, 0, PI / 2 * -1, 0));
      b.cyl('steel_dark', 0.13, 0.13, 0.14, s * 0.62, 1.08, 2.92, { rx: PI / 2, seg: 10 }); b.cyl('glass', 0.06, 0.06, 0.02, s * 0.62, 1.08, 3.0, { rx: PI / 2, seg: 8 });
      b.box(mat, 0.05, 1.05, 1.25, s * 1.0, 1.78, 0.55, { ch: 0.02 }); b.box('glass', 0.02, 0.45, 0.8, s * 1.02, 2.05, 0.55, { ch: 0 }); b.box('steel_dark', 0.03, 0.03, 0.14, s * 1.04, 1.7, 0.2, { ch: 0.008 });
      b.box('planks', 0.07, 0.55, 3.5, s * 1.08, 1.5, -2.0, { ch: 0.012, col: 0.8 }); for (let i = 0; i < 4; i++) b.box(mat, 0.05, 0.6, 0.07, s * 1.13, 1.5, -3.5 + i, { ch: 0.01 }); }
    b.box(mat, 1.1, 0.72, 1.7, 0, 1.38, 2.05, { ch: 0.12 }); b.box(mat, 1.0, 0.1, 1.6, 0, 1.76, 2.05, { ch: 0.05, col: 0.9 });
    b.box('paint_dark', 0.92, 0.6, 0.06, 0, 1.36, 2.93, { ch: 0.02 }); for (let i = 0; i < 9; i++) b.box('steel_dark', 0.04, 0.56, 0.03, -0.4 + i * 0.1, 1.36, 2.97, { ch: 0.006 });
    b.box('steel_dark', 2.05, 0.14, 0.1, 0, 0.72, 3.08, { ch: 0.03 });
    b.box(mat, 2.02, 1.5, 1.35, 0, 1.75, 0.55, { ch: 0.1 }); b.box('glass', 1.7, 0.5, 0.03, 0, 2.12, 1.235, { ch: 0, rx: -0.12 }); b.box(mat, 0.06, 0.54, 0.05, 0, 2.12, 1.25, { ch: 0.01, rx: -0.12 });
    b.box('planks', 2.2, 0.1, 3.6, 0, 1.2, -2.0, { ch: 0.015, col: 0.75 }); b.box('planks', 2.2, 0.55, 0.07, 0, 1.5, -3.78, { ch: 0.012, col: 0.8 }); b.box('planks', 2.2, 0.55, 0.07, 0, 1.5, -0.22, { ch: 0.012, col: 0.8 });
    const arch = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI; arch.push([Math.cos(a) * 1.12, Math.sin(a) * 0.85 + 0.5]); } arch.push([-1.12, 0], [1.12, 0]);
    b.add(MO.extrude(arch.slice(0, 11).concat([[-1.12, 0], [1.12, 0]]), 3.5), 'canvas', xf(0, 1.75, -2.0), 0.9);
    b.col(0, 1.3, 1.6, 2.1, 2.6, 3.2, 'metal'); b.col(0, 1.55, -2.0, 2.3, 3.1, 3.7, 'wood');
    b.at();
  };
  PR.pole = (b, x, z, ry) => {
    b.cyl('planks_dark', 0.085, 0.12, 8.2, x, 4.1, z, { seg: 8, rz: jit(0.03), col: 0.7 });
    b.box('planks_dark', 1.7, 0.1, 0.1, x, 7.5, z, { ry: ry, ch: 0.015, col: 0.7 }); b.box('planks_dark', 1.3, 0.1, 0.1, x, 7.0, z, { ry: ry, ch: 0.015, col: 0.7 });
    for (const s of [-0.75, -0.3, 0.3, 0.75]) b.cyl('concrete', 0.035, 0.045, 0.12, x + Math.cos(ry) * s, 7.61, z - Math.sin(ry) * s, { seg: 6, col: 2.2 });
    b.col(x, 4, z, 0.26, 8, 0.26, 'wood');
  };
  PR.wire = (b, x1, y1, z1, x2, y2, z2, sag) => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(t * PI) * (sag || 0.7), z1 + (z2 - z1) * t]); } b.add(MO.tube(p, 0.012, 3), 'steel_dark'); };
  PR.lamp = (b, x, z, ry, h) => {      // a bracket lamp on a post
    h = h || 3.4; b.cyl('paint_dark', 0.05, 0.07, h, x, h / 2, z, { seg: 8 }); const ox = Math.sin(ry) * 0.5, oz = Math.cos(ry) * 0.5;
    b.box('paint_dark', 0.04, 0.04, 0.6, x + ox / 2, h - 0.05, z + oz / 2, { ry: ry, ch: 0.01 });
    b.add(MO.lathe([[0, 0.14], [0.05, 0.13], [0.22, 0.0], [0.2, -0.01], [0.04, 0.1], [0, 0.1]], 12), 'paint_dark', xf(x + ox, h - 0.16, z + oz));
    b.sph('glow_warm', 0.055, x + ox, h - 0.14, z + oz, { seg: 6, seg2: 4 });
    PR.lights.push({ x: x + ox, y: h - 0.3, z: z + oz, c: [1, 0.55, 0.2], i: 3.0, d: 15 }); b.col(x, h / 2, z, 0.16, h, 0.16, 'metal');
  };
  PR.signpost = (b, x, z, ry) => { b.cyl('planks_dark', 0.06, 0.07, 2.7, x, 1.35, z, { seg: 6 });
    for (let i = 0; i < 3; i++) b.add(MO.extrude([[-0.5, -0.09], [0.38, -0.09], [0.5, 0], [0.38, 0.09], [-0.5, 0.09]], 0.03), 'paint_tan', xf(x, 2.45 - i * 0.26, z, 0, ry + i * 1.9 + jit(0.3), 0), 1.6);
    b.col(x, 1.3, z, 0.2, 2.6, 0.2, 'wood'); };
  PR.hedgehog = (b, x, z) => { const r = rnd() * 6; for (let i = 0; i < 3; i++) { const m = xf(x, 0.62, z, 0, r, 0).multiply(xf(0, 0, 0, i === 0 ? PI / 4 + 0.15 : (i === 1 ? -PI / 4 : 0.1), i * 1.2, i === 2 ? PI / 2 - 0.5 : 0.2));
      b.add(MO.chamferBox(0.12, 1.9, 0.12, 0.012), 'paint_dark', m, 0.9); b.add(MO.chamferBox(0.03, 1.9, 0.14, 0.006), 'paint_dark', m.clone().multiply(xf(0.07, 0, 0)), 0.8); }
    b.col(x, 0.55, z, 1.0, 1.1, 1.0, 'metal'); };
  PR.wireCoil = (b, x1, z1, x2, z2) => { const len = hyp(x2 - x1, z2 - z1), n = Math.round(len * 14), p = []; const a = Math.atan2(x2 - x1, z2 - z1);
    for (let i = 0; i <= n; i++) { const t = i / n, ph = t * len * 2.6 * PI, r = 0.42 + 0.05 * Math.sin(ph * 0.37); p.push([x1 + (x2 - x1) * t + Math.cos(a) * Math.cos(ph) * r, 0.44 + Math.sin(ph) * r, z1 + (z2 - z1) * t - Math.sin(a) * Math.cos(ph) * r]); }
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), n * 2, 0.012, 3, false), 'steel_dark');
    for (let i = 0; i <= Math.ceil(len / 2.5); i++) { const t = i / Math.ceil(len / 2.5); b.box('planks_dark', 0.08, 1.2, 0.08, x1 + (x2 - x1) * t, 0.55, z1 + (z2 - z1) * t, { rz: jit(0.2), rx: jit(0.2), ch: 0.01 }); }
    b.colSeg(x1, z1, x2, z2, 0.7, 0, 0.9, 'metal'); };
  PR.tent = (b, x, z, ry) => { b.at(x, 0, z, ry);
    b.add(MO.extrude([[-1.6, 0], [1.6, 0], [0, 1.9]], 3.6), 'canvas_dark', xf(0, 0, 0), 1.0); b.add(new THREE.BoxGeometry(1.5, 1.3, 0.04), 'void', xf(0, 0.65, 1.81));
    for (const s of [-1, 1]) { b.cyl('planks_dark', 0.03, 0.03, 2.0, 0, 1.0, s * 1.82, { seg: 5 }); PR.wire(b, 0, 1.9, s * 1.8, 0, 0.02, s * 3.2, 0.05); }
    b.col(0, 0.8, 0, 2.6, 1.6, 3.6, 'cloth'); b.at(); };
  PR.table = (b, x, z, ry) => { b.at(x, 0, z, ry); b.box('planks', 1.6, 0.05, 0.8, 0, 0.78, 0, { ch: 0.012 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('planks_dark', 0.06, 0.76, 0.06, sx * 0.72, 0.38, sz * 0.33, { ch: 0.01 });
    b.box('paint_olive', 0.42, 0.3, 0.26, -0.3, 0.955, 0.05, { ch: 0.02 }); b.cyl('steel_dark', 0.004, 0.004, 0.7, -0.44, 1.45, 0.05, { seg: 4 }); b.box('paint_dark', 0.2, 0.02, 0.26, -0.3, 1.0, 0.19, { ch: 0.005 });
    b.sph('glow_warm', 0.035, 0.42, 0.95, 0.0, { seg: 6, seg2: 4 }); b.cyl('brass', 0.05, 0.07, 0.12, 0.42, 0.87, 0, { seg: 8 });
    const p = new THREE.Vector3(0.42, 1.1, 0).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.5, 0.16], i: 1.4, d: 8 });
    b.col(0, 0.4, 0, 1.6, 0.8, 0.8, 'wood'); b.at(); };
  /* a crashed assault glider: split fuselage, one wing down, the other dug in. It burns. */
  PR.glider = (b, x, z, ry) => { b.at(x, 0, z, ry);
    const fus = (len, zc, rx, rz) => b.add(MO.lathe([[0, -len / 2], [0.7, -len / 2 + 0.1], [1.05, -len / 4], [1.1, 0], [1.05, len / 4], [0.8, len / 2 - 0.1], [0, len / 2]], 12), 'paint_olive', xf(0, 1.0, zc, PI / 2 + rx, 0, rz), 0.8);
    fus(7.5, 2.5, 0.05, 0.25); fus(6, -5.2, -0.12, -0.4);
    b.box('paint_olive', 12, 0.3, 2.6, 5.2, 1.6, 2.2, { ch: 0.1, rz: -0.22, ry: 0.15, col: 0.8 }); b.box('paint_olive', 8, 0.3, 2.5, -3.6, 0.7, 2.6, { ch: 0.1, rz: 0.16, ry: -0.3, col: 0.7 });
    b.box('paint_olive', 0.2, 2.4, 1.9, 0.6, 1.9, -7.6, { ch: 0.06, rz: -0.5, col: 0.8 }); b.box('paint_olive', 3.4, 0.15, 1.2, 0.3, 1.4, -7.7, { ch: 0.05, rz: -0.45, col: 0.8 });
    for (const s of [3.2, 4.2, 5.2]) b.box('concrete', 0.9, 0.31, 2.62, s, 1.6 - (s - 5.2 + 5.2) * 0.22 + 1.14 - 0.0, 2.2 - (s - 5.2) * 0.15, { ch: 0.1, rz: -0.22, ry: 0.15, col: s === 4.2 ? 0.25 : 2.4 });
    for (let i = 0; i < 7; i++) b.box('planks', 0.5 + rnd(), 0.06, 0.2 + rnd() * 0.4, jit(5), 0.05, -1.5 + jit(3), { ry: rnd() * 3, rx: jit(0.3), ch: 0.01, col: 0.7 });
    b.col(0, 1.0, 2.5, 2.2, 2.0, 7.4, 'wood'); b.col(0, 0.9, -5.2, 2.2, 1.8, 5.8, 'wood'); b.col(5, 0.9, 2.2, 9, 1.8, 2.4, 'wood');
    const f = new THREE.Vector3(0.4, 0.9, -1.3).applyMatrix4(b.base); PR.fires.push({ x: f.x, y: f.y, z: f.z, s: 1.5 }); PR.lights.push({ x: f.x, y: f.y + 0.9, z: f.z, c: [1, 0.42, 0.1], i: 6, d: 26, flicker: 1 });
    b.at(); };
  /* a parachute caught in a tree at x, z: the canopy hangs off the branches, lines down to a kit bag */
  PR.chute = (b, x, z) => {
    const g = new THREE.SphereGeometry(2.6, 14, 8, 0, PI * 2, 0, PI * 0.55), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = 1 + 0.12 * Math.sin(a * 8) * (1 - py / 2.6);
      p.setXYZ(i, px * k, py - 0.9 * MO.fbm(px * 0.6 + 3, pz * 0.6, 3) - (px > 0 ? px * 0.55 : 0), pz * k); }
    g.computeVertexNormals(); b.add(g, 'silk', xf(x + 1.2, 4.4, z + 0.4, 0.25, 0, 0.3), 1);
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; PR.wire(b, x + 1.2 + Math.cos(a) * 2.3, 4.2 - (Math.cos(a) > 0 ? 1.4 : 0), z + 0.4 + Math.sin(a) * 2.3, x + 2.6, 1.0, z + 1.2, 0.3); }
    b.box('canvas', 0.5, 0.75, 0.32, x + 2.6, 0.75, z + 1.2, { ch: 0.1, rz: 0.2 });
  };
  /* dark shapes far off so the horizon is never a clean line: tree lines, a hill, roofs */
  PR.backdrop = (b, R) => {
    for (let i = 0; i < 150; i++) { const a = i / 150 * PI * 2 + jit(0.03), r = R + rnd() * 50, s = 6 + rnd() * 9;
      b.add(MO.blob(i), 'far', xf(Math.cos(a) * r, s * 0.2, Math.sin(a) * r, 0, rnd() * 6, 0, s * 2.2, s * (0.45 + rnd() * 0.3), s * 1.4), [1, 1, 1].map(() => 0.5 + rnd() * 0.9)); }
  };

  /* the objective: a light anti-aircraft gun on a three-legged ground mount. Returns {group, upper}: upper holds the
     cradle and barrel so the game can slump it when the charge goes off. Built at the origin, facing +Z. */
  PR.flak = () => {
    const group = new THREE.Group(), upper = new THREE.Group(); group.add(upper); upper.position.set(0, 1.05, 0);
    const b = new MO.Builder(), u = new MO.Builder(), G = 'paint_field';
    for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + PI; b.box(G, 0.22, 0.14, 1.5, Math.sin(a) * 0.8, 0.16, Math.cos(a) * 0.8, { ry: a, ch: 0.03 });
      b.cyl(G, 0.2, 0.24, 0.08, Math.sin(a) * 1.5, 0.05, Math.cos(a) * 1.5, { seg: 10 }); b.cyl('steel_dark', 0.03, 0.03, 0.3, Math.sin(a) * 1.5, 0.2, Math.cos(a) * 1.5, { seg: 6 }); }
    b.cyl(G, 0.58, 0.62, 0.2, 0, 0.3, 0, { seg: 18 }); b.cyl('steel_dark', 0.5, 0.5, 0.06, 0, 0.43, 0, { seg: 18 }); b.cyl(G, 0.2, 0.26, 0.5, 0, 0.7, 0, { seg: 12 });
    b.box('planks', 0.5, 0.3, 0.34, -1.25, 0.15, -0.5, { ry: 0.4, ch: 0.02 }); b.box('paint_olive', 0.42, 0.26, 0.3, -1.4, 0.13, 0.25, { ry: -0.2, ch: 0.02 }); b.box('paint_olive', 0.42, 0.26, 0.3, -1.3, 0.39, 0.1, { ry: 0.3, ch: 0.02 });
    for (const s of [-1, 1]) { u.add(MO.extrude([[-0.45, -0.1], [0.5, -0.1], [0.42, 0.34], [0.1, 0.5], [-0.3, 0.42]], 0.04), G, xf(s * 0.34, 0, 0, 0, -PI / 2, 0));
      u.add(new THREE.TorusGeometry(0.15, 0.018, 5, 14), 'steel_dark', xf(s * 0.47, 0.12, -0.25, 0, PI / 2, 0)); u.cyl('steel_dark', 0.02, 0.02, 0.12, s * 0.42, 0.12, -0.25, { rz: PI / 2, seg: 6 }); }
    u.cyl('steel_dark', 0.07, 0.07, 0.8, 0, 0.3, 0, { rz: PI / 2, seg: 10 }); u.box(G, 0.72, 0.06, 0.9, 0, -0.08, 0, { ch: 0.02 });
    const el = 0.62, c = Math.cos(el), sn = Math.sin(el), along = (d, up) => [0, 0.3 + sn * d + c * (up || 0), c * d - sn * (up || 0)];
    let p = along(0.1); u.box(G, 0.22, 0.26, 1.0, p[0], p[1], p[2], { rx: -el, ch: 0.03 });
    p = along(0.2, 0.2); u.box('paint_dark', 0.12, 0.34, 0.24, -0.17, p[1], p[2], { rx: -el, ch: 0.02 });
    p = along(1.45); u.add(MO.lathe([[0, -0.9], [0.05, -0.9], [0.05, -0.2], [0.04, -0.15], [0.034, 0.62], [0.05, 0.66], [0.075, 0.9], [0.06, 0.92], [0.03, 0.9], [0, 0.9]], 12), 'steel_dark', xf(p[0], p[1], p[2], PI / 2 - el, 0, 0));
    p = along(0.75, -0.11); u.cyl(G, 0.045, 0.045, 0.7, p[0], p[1], p[2], { rx: PI / 2 - el, seg: 8 });
    p = along(-0.75, 0.05); u.box(G, 0.4, 0.06, 0.36, 0, 0.12, -0.72, { ch: 0.03 }); u.box(G, 0.4, 0.4, 0.05, 0, 0.36, -0.9, { ch: 0.03, rx: 0.2 }); u.cyl('steel_dark', 0.03, 0.03, 0.5, 0, -0.1, -0.6, { rx: 0.5, seg: 6 });
    for (const s of [-1, 1]) u.box(G, 0.62, 0.9, 0.03, s * 0.47, 0.42, 0.52, { ry: s * -0.32, rx: -0.25, ch: 0.012, col: 0.9 });
    p = along(0.5, 0.3); u.add(new THREE.TorusGeometry(0.07, 0.008, 4, 12), 'steel_dark', xf(0, p[1], p[2], -el, 0, 0));
    b.build(group, { dynamic: true }); u.build(upper, { dynamic: true, ao: false });
    return { group: group, upper: upper };
  };

  /* objective targets. Each kind returns {group, r (collider half-size, 0 for none), h (collider height), my (marker
     height), blow(instant), mend()} for a target t at its position. */
  const darken = (group, k) => group.traverse((o) => { if (o.isMesh && !o.userData.burnt) { o.userData.burnt = 1; const c = o.geometry.attributes.color; if (c) { o.userData.orig = c.array.slice(); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * 0.95, c.getZ(i) * k * 0.95); c.needsUpdate = true; } } });
  const undarken = (group) => group.traverse((o) => { if (o.isMesh && o.userData.burnt) { o.userData.burnt = 0; const c = o.geometry.attributes.color; c.array.set(o.userData.orig); c.needsUpdate = true; } });
  const burn = (t, y, s) => { if (!t.fire) { t.fire = { x: t.x, y: y, z: t.z, s: s }; PR.fires.push(t.fire); } };
  const unburn = (t) => { if (t.fire) { const i = PR.fires.indexOf(t.fire); if (i >= 0) PR.fires.splice(i, 1); t.fire = null; } };
  PR.target = {
    flak: (t) => { const f = PR.flak();
      return { group: f.group, r: 0.75, h: 1.7, my: 2.3,
        blow: () => { f.upper.rotation.set(0.75, 0.3, 0.5); f.upper.position.y = 0.92; darken(f.group, 0.16); burn(t, 0.9, 0.8); },
        mend: () => { f.upper.rotation.set(0, 0, 0); f.upper.position.y = 1.05; undarken(f.group); unburn(t); } }; }
  };
  PR.darken = darken; PR.undarken = undarken; PR.burn = burn; PR.unburn = unburn;

  // ---- mission 2: the signals compound
  /* a wire fence: posts with an outward-leaning arm, chain-link mesh and barbed strands. It stops you, but bullets and
     eyes pass through it ('thin' collider). */
  PR.wireFence = (b, x1, z1, x2, z2, o) => {
    o = o || {}; const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 3)), ox = Math.cos(a) * (o.out || 1), oz = -Math.sin(a) * (o.out || 1);
    for (let i = 0; i <= n; i++) { const u = i / n, px = x1 + (x2 - x1) * u, pz = z1 + (z2 - z1) * u;
      b.box('concrete', 0.14, 2.3, 0.14, px, 1.15, pz, { ry: a, ch: 0.02, col: 0.75 + rnd() * 0.2 }); b.box('steel_dark', 0.05, 0.6, 0.05, px + ox * 0.2, 2.5, pz + oz * 0.2, { ry: a, rx: 0, rz: 0, ch: 0.008 }); }
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, mx = x1 + (x2 - x1) * (u0 + u1) / 2, mz = z1 + (z2 - z1) * (u0 + u1) / 2, sl = len / n;
      if (o.gap && o.gap(i)) continue;
      b.add(new THREE.PlaneGeometry(sl, 2.1), 'chain', xf(mx, 1.1, mz, 0, a + Math.PI / 2, 0), 0.8 + rnd() * 0.3); }
    for (let k = 0; k < 3; k++) PR.wire(b, x1 + ox * (0.1 + k * 0.1), 2.25 + k * 0.17, z1 + oz * (0.1 + k * 0.1), x2 + ox * (0.1 + k * 0.1), 2.25 + k * 0.17, z2 + oz * (0.1 + k * 0.1), 0.05);
    if (!o.noCol) for (let i = 0; i < n; i++) { if (o.gap && o.gap(i)) continue; const u0 = i / n, u1 = (i + 1) / n;
      b.colSeg(x1 + (x2 - x1) * u0, z1 + (z2 - z1) * u0, x1 + (x2 - x1) * u1, z1 + (z2 - z1) * u1, 0.16, 0, 2.6, 'metal'); b.colliders[b.colliders.length - 1].thin = true; }
  };
  /* a wooden barrack hut on blocks, tar-paper roof, door on +Z, windows; lit: list of lit window indices */
  PR.hut = (b, x, z, ry, w, d, lit) => {
    w = w || 9; d = d || 5; const h = 2.7; b.at(x, 0, z, ry);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box('concrete', 0.4, 0.45, 0.4, -w / 2 + 0.4 + i * (w - 0.8) / 3, 0.22, (j ? 1 : -1) * (d / 2 - 0.3), { ch: 0.03 });
    b.box('planks_dark', w, h, d, 0, 0.45 + h / 2, 0, { ch: 0.03 });
    for (let i = 0; i < Math.floor(w / 0.32); i++) b.box('planks_dark', 0.05, h, 0.04, -w / 2 + 0.16 + i * 0.32, 0.45 + h / 2, d / 2 + 0.005, { ch: 0.004, col: 0.75 + rnd() * 0.5 });
    b.add(MO.extrude([[-d / 2 - 0.35, 0], [d / 2 + 0.35, 0], [0, 1.25]], w + 0.6), 'paint_dark', xf(0, 0.45 + h, 0, 0, PI / 2, 0), 0.6);
    for (const s of [-1, 1]) { b.box('planks', 0.06, 0.06, w + 0.6, 0, 0.45 + h + 0.62, s * 0.01, { ch: 0, col: 0.5 }); }
    b.box('planks', 1.0, 2.0, 0.08, 0, 1.45, d / 2 + 0.03, { ch: 0.01, col: 0.7 }); b.box('planks_dark', 1.4, 0.18, 0.9, 0, 0.36, d / 2 + 0.45, { ch: 0.02 }); b.box('planks_dark', 1.4, 0.18, 0.5, 0, 0.14, d / 2 + 1.05, { ch: 0.02 });
    let k = 0; for (const s of [-1, 1]) for (const fx of [-0.3, 0.3]) { const lt = (lit || []).indexOf(k++) >= 0;
      b.box(lt ? 'window_lit' : 'glass', 0.9, 0.7, 0.04, fx * w, 1.9, s * (d / 2 + 0.01), { ch: 0 }); b.box('planks', 1.05, 0.08, 0.1, fx * w, 1.52, s * (d / 2 + 0.03), { ch: 0.01 });
      if (lt) { const p = new THREE.Vector3(fx * w, 1.9, s * (d / 2 + 1)).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.22], i: 0.9, d: 7 }); } }
    b.box('steel_dark', 0.12, 1.4, 0.12, w / 2 - 0.6, 3.9, 0, { ch: 0.01 });
    b.col(0, (0.45 + h + 1.2) / 2, 0, w, 0.45 + h + 1.2, d, 'wood'); b.at();
  };
  /* the signals bunker: thick concrete, walk-in, the door on local +X; returns the inside centre in world space */
  PR.bunker = (b, x, z, ry) => {
    const W = 10, D = 7, H = 3.0, t = 0.5, dw = 2.0; b.at(x, 0, z, ry);        // the doorway is 2 m so the path grid has a free cell in it: soldiers and the squad go in and out
    const slab = (sw, shh, sd, sx, sy, sz) => { b.box('concrete', sw, shh, sd, sx, sy, sz, { ch: 0.06 }); b.col(sx, sy, sz, sw, shh, sd, 'stone'); };
    slab(W, H, t, 0, H / 2, -D / 2 + t / 2); slab(W, H, t, 0, H / 2, D / 2 - t / 2); slab(t, H, D, -W / 2 + t / 2, H / 2, 0);
    const side = (D - dw) / 2; slab(t, H, side, W / 2 - t / 2, H / 2, -D / 2 + side / 2); slab(t, H, side, W / 2 - t / 2, H / 2, D / 2 - side / 2); slab(t, H - 2.2, dw, W / 2 - t / 2, 2.2 + (H - 2.2) / 2, 0);
    b.box('concrete', W + 0.6, 0.45, D + 0.6, 0, H + 0.2, 0, { ch: 0.1, col: 0.9 }); b.col(0, H + 0.2, 0, W + 0.6, 0.45, D + 0.6, 'stone');
    b.box('concrete', W - 2 * t, 0.06, D - 2 * t, 0, 0.03, 0, { ch: 0, col: 0.55 });
    for (const s of [-1, 1]) PR.sandbags(b, W / 2 + 1.0, s * 1.4, W / 2 + 1.0, s * 3.9, 3);
    for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.06, 0.2, 0.8), 'void', xf(-W / 2 + 0.02, 2.2, -2 + i * 2));
    b.box('steel_dark', 0.06, 0.06, D - 1.2, 0, H - 0.25, 0, { ch: 0 });
    b.cyl('steel_dark', 0.006, 0.006, 0.5, 0.6, H - 0.5, 0, { seg: 4 }); b.sph('glow_warm', 0.05, 0.6, H - 0.78, 0, { seg: 6, seg2: 4 }); b.cyl('paint_dark', 0.16, 0.04, 0.1, 0.6, H - 0.7, 0, { seg: 10 });
    const lp = new THREE.Vector3(0.6, H - 0.9, 0).applyMatrix4(b.base); const light = { x: lp.x, y: lp.y, z: lp.z, c: [1, 0.55, 0.2], i: 1.6, d: 8 }; PR.lights.push(light);
    const c0 = new THREE.Vector3(-W / 2, 0, -D / 2).applyMatrix4(b.base), c1 = new THREE.Vector3(W / 2, 0, D / 2).applyMatrix4(b.base);
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: H });
    b.at(); return { light: light };
  };
  /* a floodlight on a pole aimed at the ground; returns its light entry so the generator can switch it off */
  PR.flood = (b, x, z, ry, h) => {
    h = h || 6; b.cyl('planks_dark', 0.09, 0.13, h, x, h / 2, z, { seg: 8, col: 0.7 }); const ox = Math.sin(ry) * 0.45, oz = Math.cos(ry) * 0.45;
    b.box('steel_dark', 0.06, 0.06, 0.55, x + ox / 2, h - 0.1, z + oz / 2, { ry: ry, ch: 0.01 });
    b.add(MO.lathe([[0, 0.2], [0.12, 0.2], [0.22, 0.02], [0.24, -0.02], [0.2, -0.02], [0.1, 0.16], [0, 0.16]], 12), 'paint_grey', xf(x + ox, h - 0.25, z + oz, 0.5 * Math.cos(ry), 0, -0.5 * Math.sin(ry)));
    const q = { x: x + ox * 2.2, y: h - 0.6, z: z + oz * 2.2, c: [1, 0.85, 0.6], i: 5.5, d: 22, grid: true, gx: x + ox, gy: h - 0.3, gz: z + oz }; PR.lights.push(q);
    b.col(x, h / 2, z, 0.26, h, 0.26, 'wood'); return q;
  };
  /* the targets for mission 2 */
  const mastGeo = (u, guy) => { const H = 32, B = 1.1, Tt = 0.3, seg = 16;
    const w = (y) => MO.lerp(B, Tt, y / H);
    for (let i = 0; i < seg; i++) { const y0 = i * H / seg, y1 = (i + 1) * H / seg, w0 = w(y0), w1 = w(y1);
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
        u.add(MO.tube([[sx * w0, y0, sz * w0], [sx * w1, y1, sz * w1]], 0.045 * (1 - y0 / H * 0.5), 5), (i >> 1) % 2 ? 'paint_red' : 'paint_grey'); }
      for (let e = 0; e < 4; e++) { const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], A = c[e], Bc = c[(e + 1) % 4];
        u.add(MO.tube([[A[0] * w1, y1, A[1] * w1], [Bc[0] * w1, y1, Bc[1] * w1]], 0.022, 4), 'steel_dark');
        u.add(MO.tube([[A[0] * w0, y0, A[1] * w0], [Bc[0] * w1, y1, Bc[1] * w1]], 0.016, 4), 'steel_dark'); } }
    u.box('steel_dark', 0.1, 3.2, 0.1, 0, H + 1.5, 0, { ch: 0 }); for (let k = 0; k < 3; k++) u.box('steel_dark', 1.4 - k * 0.3, 0.05, 0.05, 0, H + 0.6 + k * 0.8, 0, { ry: k, ch: 0 });
    u.box('paint_grey', 0.4, 0.3, 0.3, 0.3, 3, 0.3, { ch: 0.02 });
    for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + 0.4; guy.add(MO.tube([[0, 26, 0], [Math.cos(a) * 7, 13, Math.sin(a) * 7], [Math.cos(a) * 14, 0.5, Math.sin(a) * 14]], 0.012, 3), 'steel_dark');
      guy.add(MO.tube([[0, 16, 0], [Math.cos(a) * 14, 0.5, Math.sin(a) * 14]], 0.012, 3), 'steel_dark'); }
  };
  PR.target.mast = (t) => {
    const group = new THREE.Group(), tower = new THREE.Group(), guys = new THREE.Group(), beacon = new THREE.Group(); group.add(tower); tower.add(guys); tower.add(beacon);
    const u = new MO.Builder(), g = new MO.Builder(), base = new MO.Builder(), bc = new MO.Builder(); mastGeo(u, g);
    base.box('concrete', 2.8, 0.5, 2.8, 0, 0.25, 0, { ch: 0.08 }); for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3 + 0.4; base.box('concrete', 0.9, 0.5, 0.9, Math.cos(a) * 14, 0.25, Math.sin(a) * 14, { ch: 0.06, ry: a }); }
    PR.sandbagRing(base, 0, 0, 2.6, PI / 2, 2);
    bc.sph('glow_red', 0.16, 0, 32.4, 0, { seg: 8, seg2: 6 });
    u.build(tower, { dynamic: true, ao: false }); g.build(guys, { dynamic: true, ao: false, cast: false }); base.build(group, { dynamic: true }); bc.build(beacon, { dynamic: true, ao: false, cast: false });
    tower.position.y = 0.5;
    let fall = -1, w = 0, landed = false; const dir = t.fallDir || 0;
    return { group: group, r: 1.4, h: 0.6, my: 3.2,
      blow: (instant) => { guys.visible = false; beacon.visible = false; if (instant) { fall = 1.5; landed = true; } else { fall = 0.01; w = 0.05; landed = false; } tower.rotation.set(0, dir, 0); tower.rotateZ(-fall); PR.darken(tower, 0.35); },
      mend: () => { fall = -1; guys.visible = true; beacon.visible = true; tower.rotation.set(0, 0, 0); PR.undarken(tower); },
      update: (dt, time) => {
        beacon.visible = fall < 0 && (time % 1.6) < 0.8;
        if (fall < 0 || landed) return;
        w += Math.sin(fall) * 1.6 * dt + 0.02 * dt; fall = Math.min(1.5, fall + w * dt); tower.rotation.set(0, dir, 0); tower.rotateZ(-fall);
        if (fall >= 1.5) { landed = true; const fx = Math.cos(dir), fz = -Math.sin(dir);
          for (let k = 4; k < 34; k += 5) MO.fx.explosion(t.x + fx * k, 0.2, t.z + fz * k, 0.35);
          MO.audio.play('explosion_far', { x: t.x + fx * 18, y: 1, z: t.z + fz * 18, vol: 1 }); MO.fx.shake = Math.max(MO.fx.shake, 0.8); } } };
  };
  PR.target.radio = (t) => {
    const group = new THREE.Group(), b = new MO.Builder();
    for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.72;
      b.box('paint_grey', 0.5, 1.8, 0.66, 0, 0.9, z, { ch: 0.02, col: 0.8 }); b.box('paint_dark', 0.04, 1.6, 0.58, 0.26, 0.9, z, { ch: 0.006 });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { b.cyl('steel_dark', 0.035, 0.035, 0.03, 0.29, 0.5 + r * 0.32, z - 0.16 + c * 0.16, { rz: PI / 2, seg: 10 }); b.box('glass', 0.012, 0.05, 0.05, 0.31, 0.5 + r * 0.32, z - 0.16 + c * 0.16, { ch: 0 }); }
      b.sph(i === 1 ? 'glow_red' : 'glow_warm', 0.018, 0.29, 1.66, z + 0.2, { seg: 5, seg2: 4 }); b.sph('glow_warm', 0.015, 0.29, 1.66, z + 0.12, { seg: 5, seg2: 4 }); }
    b.box('planks', 0.7, 0.05, 1.5, 0.75, 0.78, 0, { ch: 0.01 }); for (const s of [-1, 1]) b.box('planks_dark', 0.05, 0.76, 0.05, 0.75, 0.38, s * 0.68, { ch: 0.005 });
    b.box('steel_dark', 0.2, 0.04, 0.12, 0.7, 0.82, -0.3, { ch: 0.005 }); b.add(new THREE.TorusGeometry(0.08, 0.012, 5, 12, PI), 'rubber', xf(0.72, 0.86, 0.3, 0, PI / 2, 0));
    b.add(MO.tube([[0.25, 1.75, -0.5], [0.3, 2.4, -0.5], [0.3, 2.75, -1.6]], 0.02, 4), 'rubber');
    b.build(group, { dynamic: true, ao: false });
    return { group: group, r: 0, h: 0, my: 2.0,
      blow: () => { PR.darken(group, 0.12); PR.burn(t, 0.6, 0.45); if (t.light) t.light.off = true; MO.level.relight(); },
      mend: () => { PR.undarken(group); PR.unburn(t); if (t.light) t.light.off = false; MO.level.relight(); } };
  };
  PR.target.generator = (t) => {
    const group = new THREE.Group(), b = new MO.Builder();
    b.box('concrete', 2.6, 0.3, 1.4, 0, 0.15, 0, { ch: 0.04 }); b.box('paint_olive', 1.5, 0.9, 0.9, -0.2, 0.75, 0, { ch: 0.05 }); b.box('paint_olive', 0.5, 0.7, 0.8, 0.9, 0.65, 0, { ch: 0.04, col: 0.85 });
    b.box('steel_dark', 0.03, 0.6, 0.78, 1.16, 0.65, 0, { ch: 0 });
    b.cyl('steel_dark', 0.36, 0.36, 0.12, -1.05, 0.75, 0, { rz: PI / 2, seg: 16 }); b.cyl('steel', 0.06, 0.06, 0.3, -0.95, 0.75, 0, { rz: PI / 2, seg: 8 });
    b.add(MO.tube([[-0.4, 1.2, -0.2], [-0.4, 1.8, -0.2], [-0.4, 2.6, -0.4], [-0.4, 3.6, -0.4]], 0.05, 6), 'steel_dark');
    for (let i = 0; i < 4; i++) b.cyl('steel_dark', 0.03, 0.03, 0.12, -0.7 + i * 0.3, 1.24, 0.15, { seg: 6 });
    b.add(MO.tube([[0.2, 0.6, 0.45], [0.6, 0.2, 0.9], [1.6, 0.05, 1.4], [3, 0.05, 3]], 0.025, 4), 'rubber');
    b.build(group, { dynamic: true });
    return { group: group, r: 1.3, h: 1.2, my: 2.0,
      blow: () => { PR.darken(group, 0.14); PR.burn(t, 1.0, 0.9); },
      mend: () => { PR.undarken(group); PR.unburn(t); },
      update: (dt, time) => { if (!t.destroyed && Math.random() < dt * 6) MO.fx.smoke.add({ x: t.x - 0.4 + Math.sin(t.ry || 0) * 0, y: 3.6, z: t.z - 0.4, vx: 0.3 + (Math.random() - 0.5) * 0.3, vy: 1.1, vz: (Math.random() - 0.5) * 0.3, life: 2.5, size: 0.2, grow: 0.5, r: 0.07, g: 0.068, b: 0.065, a: 0.35, drag: 0.4, fade: 1 }); } };
  };
  /* the searchlight tower: a wooden tower with a lamp that sweeps; returns {group, head, light, beam} */
  PR.searchTower = (S, x, z) => {
    const group = new THREE.Group(), head = new THREE.Group(), b = new MO.Builder(), hb = new MO.Builder(), H = 6.5;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('planks_dark', 0.2, H + 0.1, 0.2, sx * 1.1, H / 2, sz * 1.1, { ch: 0.02, rx: -sz * 0.04, rz: sx * 0.04 });
    for (let k = 0; k < 3; k++) for (let e = 0; e < 4; e++) { const a = e * PI / 2; b.box('planks', 0.08, 0.1, 2.5, Math.sin(a) * 1.12, 1 + k * 2, Math.cos(a) * 1.12, { ry: a + PI / 2, ch: 0.01, col: 0.7 }); }
    b.box('planks', 3.0, 0.12, 3.0, 0, H, 0, { ch: 0.02 }); for (let e = 0; e < 4; e++) { const a = e * PI / 2; b.box('planks', 3.0, 0.9, 0.06, Math.sin(a) * 1.47, H + 0.5, Math.cos(a) * 1.47, { ry: a, ch: 0.01, col: 0.75 }); }
    b.box('paint_dark', 3.4, 0.08, 3.4, 0, H + 2.4, 0, { ch: 0.02, rx: 0.06 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('planks_dark', 0.1, 2.4, 0.1, sx * 1.4, H + 1.2, sz * 1.4, { ch: 0.01 });
    for (let k = 0; k < 9; k++) b.box('steel_dark', 0.5, 0.03, 0.03, 0, 0.4 + k * 0.7, 1.25, { ch: 0 }); for (const s of [-1, 1]) b.box('steel_dark', 0.04, H, 0.04, s * 0.25, H / 2, 1.25, { ch: 0 });
    b.build(group);
    hb.cyl('paint_grey', 0.32, 0.36, 0.55, 0, 0, 0, { rx: PI / 2, seg: 16 }); hb.cyl('glow_warm', 0.29, 0.29, 0.02, 0, 0, 0.28, { rx: PI / 2, seg: 16, col: 0.6 });
    for (const s of [-1, 1]) hb.box('steel_dark', 0.04, 0.5, 0.04, s * 0.4, -0.25, 0, { ch: 0 }); hb.box('steel_dark', 0.84, 0.05, 0.05, 0, -0.5, 0, { ch: 0 });
    hb.build(head, { dynamic: true, ao: false });
    head.position.set(0, H + 1.05, 0); group.add(head); group.position.set(x, 0, z); S.add(group);
    const light = new THREE.SpotLight(new THREE.Color(1, 0.92, 0.75), 70, 70, 0.17, 0.35, 1.3); light.layers.enableAll(); light.position.set(0, 0, 0.3); head.add(light);
    const tg = new THREE.Object3D(); tg.position.set(0, 0, 10); head.add(tg); light.target = tg;
    // the visible beam: an open cone, brightest near the lamp and along its axis, fading with distance
    const L = 48, cone = new THREE.CylinderGeometry(0.3, 0.3 + Math.tan(0.17) * L, L, 20, 1, true); cone.translate(0, -L / 2, 0); cone.rotateX(-PI / 2);
    const beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 1 } },
      vertexShader: 'varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z / 48.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'precision highp float; uniform float uK; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float f = (1.0 - vZ) * (1.0 - vZ); gl_FragColor = vec4(vec3(0.55, 0.52, 0.45) * e * f * 0.22 * uK, 1.0); }' }));
    beam.frustumCulled = false; beam.renderOrder = 19; beam.position.z = 0.3; head.add(beam);
    MO.phys.add([{ minX: x - 1.3, maxX: x + 1.3, minY: 0, maxY: H, minZ: z - 1.3, maxZ: z + 1.3, tag: 'wood', thin: true }]);
    return { group: group, head: head, light: light, beam: beam, H: H };
  };

  // ---- trenches, a ruin, machine-gun nests, the sky over the drop (mission 1)
  /* one wall of a trench. The ground is flat, so a trench is built up, not dug: a plank revetment facing the trench,
     posts and walers, an earth bank behind it with a grassed outer slope, a row of sandbags on the crest. Head high:
     you can't see or shoot over it. x1,z1 to x2,z2 runs along x or along z; (ox, oz) points away from the trench. */
  PR.trenchWall = (b, x1, z1, x2, z2, ox, oz, h) => {
    h = h || 1.8; const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    b.add(new THREE.BoxGeometry(0.07, h, len), 'planks_dark', xf(mx - ox * 0.04, h / 2, mz - oz * 0.04, 0, a, 0), 0.62);
    const np = Math.max(2, Math.round(len / 1.5) + 1);
    for (let i = 0; i < np; i++) { const u = i / (np - 1); b.box('planks_dark', 0.13, h + 0.12, 0.13, x1 + (x2 - x1) * u - ox * 0.1, (h + 0.12) / 2, z1 + (z2 - z1) * u - oz * 0.1, { ch: 0.015, col: 0.45 + rnd() * 0.25, rz: jit(0.05), rx: jit(0.05) }); }
    for (let k = 0; k < 3; k++) b.box('planks', 0.05, 0.15, len, mx - ox * 0.085, 0.32 + k * 0.6, mz - oz * 0.085, { ry: a, ch: 0, col: 0.4 + rnd() * 0.2 });
    b.add(MO.chamferBox(0.95, h - 0.05, len + 0.5, 0.3), 'mud', xf(mx + ox * 0.5, (h - 0.05) / 2, mz + oz * 0.5, 0, a, 0), 0.8);
    b.add(MO.chamferBox(1.5, h * 0.5, len + 0.9, 0.35), 'grass', xf(mx + ox * 1.1, h * 0.25 - 0.05, mz + oz * 1.1, 0, a, 0), 0.6);
    const n = Math.max(1, Math.round(len / 0.6));
    for (let i = 0; i < n; i++) { if (rnd() < 0.12) continue; const u = (i + 0.5) / n; b.add(MO.chamferBox(0.36 + jit(0.04), 0.2, len / n * 1.02, 0.09), 'burlap', xf(x1 + (x2 - x1) * u + ox * 0.14 + jit(0.04), h + 0.05, z1 + (z2 - z1) * u + oz * 0.14 + jit(0.04), jit(0.07), a + jit(0.09), jit(0.07)), 0.7 + rnd() * 0.5); }
    b.colSeg(x1 + ox * 0.45, z1 + oz * 0.45, x2 + ox * 0.45, z2 + oz * 0.45, 1.0, 0, h + 0.2, 'dirt'); b.colSeg(x1 + ox * 1.35, z1 + oz * 1.35, x2 + ox * 1.35, z2 + oz * 1.35, 0.9, 0, h * 0.45, 'dirt');
  };
  PR.duckboards = (b, x1, z1, x2, z2) => {
    const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), n = Math.round(len / 0.42);
    for (const s of [-0.32, 0.32]) b.box('planks_dark', 0.07, 0.05, len, (x1 + x2) / 2 + Math.cos(a) * s, 0.03, (z1 + z2) / 2 - Math.sin(a) * s, { ry: a, ch: 0, col: 0.5 });
    for (let i = 0; i < n; i++) { if (rnd() < 0.1) continue; const u = (i + 0.5) / n; b.box('planks', 0.95, 0.03, 0.3, x1 + (x2 - x1) * u, 0.07, z1 + (z2 - z1) * u, { ry: a + jit(0.06), ch: 0, col: 0.4 + rnd() * 0.3 }); }
  };
  /* a shelled cottage with no roof: ragged stone walls with openings, rubble, charred beams. Axis-aligned, x0..x1 and
     z0..z1. gaps: {n|s|e|w: [[from, to], ...]} in world x (n, s) or world z (e, w); a side given as false has no wall
     of its own (it backs onto another wall). */
  PR.ruin = (b, x0, z0, x1, z1, gaps) => {
    const T = 0.5, side = (ax, c, a0, a1, key) => { if (gaps[key] === false) return; const gs = (gaps[key] || []).slice().sort((p, q) => p[0] - q[0]); let at = a0;
      const run = (u0, u1) => { let u = u0; while (u < u1 - 0.05) { const l = Math.min(u1 - u, 1.1 + rnd() * 1.1), hh = 1.6 + rnd() * 2.2 + (rnd() < 0.3 ? 0.9 : 0), m = u + l / 2, cl = 0.78 + rnd() * 0.25;
        if (ax === 'x') { b.box('stone', l + 0.02, hh, T, m, hh / 2, c, { ch: 0.05, col: cl }); b.col(m, hh / 2, c, l, hh, T, 'stone'); }
        else { b.box('stone', T, hh, l + 0.02, c, hh / 2, m, { ch: 0.05, col: cl }); b.col(c, hh / 2, m, T, hh, l, 'stone'); }
        u += l; } };
      for (const g of gs) { run(at, g[0]); at = g[1]; } run(at, a1); };
    side('x', z0, x0, x1, 'n'); side('x', z1, x0, x1, 's'); side('z', x0, z0, z1, 'w'); side('z', x1, z0, z1, 'e');
    b.box('planks_dark', x1 - x0 - 0.6, 0.06, z1 - z0 - 0.6, (x0 + x1) / 2, 0.03, (z0 + z1) / 2, { ch: 0, col: 0.45 });
    for (let i = 0; i < 18; i++) { const x = x0 + 0.5 + rnd() * (x1 - x0 - 1), z = z0 + 0.5 + rnd() * (z1 - z0 - 1), edge = Math.min(x - x0, x1 - x, z - z0, z1 - z) < 1.2;
      b.blob('stone', edge ? 0.28 + rnd() * 0.32 : 0.12 + rnd() * 0.14, x, 0.06, z, { i: i, sy: 0.6, col: 0.6 + rnd() * 0.4 }); }
    for (let i = 0; i < 5; i++) b.box('planks_dark', 0.16, 0.16, 2.2 + rnd() * 2.2, x0 + 1.2 + rnd() * (x1 - x0 - 2.4), 0.25 + rnd() * 0.8, z0 + 1.2 + rnd() * (z1 - z0 - 2.4), { ry: rnd() * 3, rx: (rnd() - 0.5) * 0.8, ch: 0.02, col: 0.28 + rnd() * 0.2 });
  };
  /* a machine-gun nest: a horseshoe of sandbags open to the rear, facing `face` (0 = south, +z; PI / 2 = east) */
  PR.mgNest = (b, x, z, face) => {
    const fx = Math.sin(face), fz = Math.cos(face), rx = Math.cos(face), rz = -Math.sin(face), P = (f, r) => [x + fx * f + rx * r, z + fz * f + rz * r];
    const a = P(1.05, -2.0), c = P(1.05, 2.0), d = P(-0.9, -2.2), e = P(-0.9, 2.2);
    PR.sandbags(b, a[0], a[1], c[0], c[1], 4); PR.sandbags(b, a[0], a[1], d[0], d[1], 4); PR.sandbags(b, c[0], c[1], e[0], e[1], 4);
    const m = P(0.2, 1.25); PR.crate(b, m[0], 0, m[1], face + 0.3, 0.6, 'paint_olive');
  };
  /* the nest's gun on its bipod, pointing +z, the pivot under the bipod: a group the mission turns to follow the gunner */
  PR.mgGun = () => {
    const g = new THREE.Group(), b = new MO.Builder(), S = 'steel_dark';
    b.cyl(S, 0.016, 0.016, 0.64, 0, 0.3, 0.46, { rx: PI / 2, seg: 8 }); b.cyl(S, 0.027, 0.027, 0.5, 0, 0.3, 0.3, { rx: PI / 2, seg: 8, open: true, col: 1.4 });
    b.box(S, 0.05, 0.075, 0.44, 0, 0.3, -0.13, { ch: 0.012 }); b.box('walnut', 0.045, 0.1, 0.26, 0, 0.27, -0.46, { ch: 0.015, rx: -0.12 }); b.box(S, 0.03, 0.09, 0.03, 0, 0.22, -0.2, { ch: 0.005, rx: 0.3 });
    for (const s of [-1, 1]) b.cyl(S, 0.008, 0.008, 0.36, s * 0.1, 0.15, 0.5, { rz: s * 0.55, seg: 5 });
    b.cyl(S, 0.075, 0.075, 0.05, -0.07, 0.25, -0.05, { rz: PI / 2, seg: 10 });
    b.build(g, { dynamic: true, ao: false }); return g;
  };
  /* a searchlight far outside the map: a long thin cone of light on the cloud. Returns the mesh (turn its rotation). */
  PR.skyBeam = (S, x, z) => {
    const L = 420, cone = new THREE.CylinderGeometry(1.2, 14, L, 10, 1, true); cone.translate(0, L / 2, 0);
    const m = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y / 420.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'precision highp float; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); gl_FragColor = vec4(vec3(0.5, 0.56, 0.72) * e * (1.0 - vY * 0.9) * 0.06, 1.0); }' }));
    m.position.set(x, 0, z); m.frustumCulled = false; m.renderOrder = 2; S.add(m); return m;
  };
  /* a transport aircraft seen from below, nose toward +z: a dark shape against the cloud */
  PR.plane = (S) => {
    const g = new THREE.Group(), b = new MO.Builder(), K = 'sky_dark';
    b.cyl(K, 1.1, 0.45, 19, 0, 0, 0, { rx: PI / 2, seg: 8 }); b.box(K, 29, 0.35, 3.6, 0, 0.2, 1.5, { ch: 0 }); b.box(K, 9.5, 0.25, 2.2, 0, 0.3, -8.4, { ch: 0 }); b.box(K, 0.3, 3.2, 2.4, 0, 1.6, -8.6, { ch: 0 });
    for (const s of [-1, 1]) b.cyl(K, 0.75, 0.6, 3.2, s * 4.4, 0, 2.6, { rx: PI / 2, seg: 8 });
    b.build(g, { dynamic: true, ao: false, cast: false, receive: false }); g.visible = false; S.add(g); return g;
  };

  // ---- mission 3: the river bridge
  /* a low stone bridge along x, from x0 to x1 at z, over a river in flood: the water laps the crowns of its arches.
     The deck is 0.36 m up (DECK), reached by a ramp at each end, so soldiers and the path grid cross it like ground
     (anything under 0.42 m is walked over). Parapets either side, pointed piers, the dark slivers of the arches at
     the waterline. Unseen walls just outside the parapets stop anyone climbing off into the river. Returns the piers' x. */
  PR.DECK = 0.36;
  PR.bridge = (b, x0, x1, z, w) => {
    w = w || 5.4; const D = PR.DECK, len = x1 - x0, cx = (x0 + x1) / 2, hw = w / 2, pz = hw - 0.25, R = 3.3, top = D + 0.95;
    b.box('cobble', len, D, w - 1, cx, D / 2, z, { ch: 0 }); b.col(cx, D / 2, z, len, D, w - 1, 'stone');
    for (const s of [-1, 1]) {      // ramps: a sloped slab to look at, three low steps to stand on
      const ex = s > 0 ? x1 : x0; b.box('cobble', Math.hypot(R, D), 0.24, w - 1, ex + s * R / 2, D / 2 - 0.12, z, { rz: -s * Math.atan2(D, R), ch: 0 });
      for (let k = 0; k < 3; k++) b.col(ex + s * (k + 0.5) * R / 3, D * (3 - k) / 8, z, R / 3, D * (3 - k) / 4, w - 1, 'stone');
      for (const q of [-1, 1]) { b.box('stone', 0.85, top + 0.45, 0.85, ex + s * 0.7, (top + 0.45) / 2, z + q * pz, { ch: 0.05, col: 0.9 }); b.box('stone', 1.0, 0.16, 1.0, ex + s * 0.7, top + 0.5, z + q * pz, { ch: 0.04, col: 1.15 }); b.col(ex + s * 0.7, (top + 0.5) / 2, z + q * pz, 0.9, top + 0.55, 0.9, 'stone'); } }
    const n = Math.max(2, Math.round(len / 5.4)), piers = [];
    for (const q of [-1, 1]) {
      b.box('stone', len + 0.6, top, 0.5, cx, top / 2, z + q * pz, { ch: 0.04 }); b.col(cx, top / 2, z + q * pz, len + 0.6, top, 0.5, 'stone');
      const cn = Math.round(len / 0.62);        // coping stones along the top
      for (let i = 0; i < cn; i++) { if (rnd() < 0.05) continue; b.add(LOW ? new THREE.BoxGeometry(len / cn * 0.94, 0.14 + rnd() * 0.05, 0.6) : MO.chamferBox(len / cn * 0.94, 0.14 + rnd() * 0.05, 0.6, 0.04), 'stone', xf(x0 + (i + 0.5) * len / cn, top + 0.06, z + q * pz, jit(0.05), jit(0.05), jit(0.05)), 0.85 + rnd() * 0.35); }
      b.box('stone', len + 0.3, 0.12, 0.62, cx, D - 0.02, z + q * (pz + 0.03), { ch: 0.03, col: 0.75 });      // string course at deck level
      for (let i = 1; i < n; i++) { const px = x0 + i * len / n;       // piers with pointed cutwaters, and between them the tops of the arches
        b.add(MO.extrude([[-0.95, 0], [0.95, 0], [0, 1.5]], top - 0.25), 'stone', xf(px, (top - 0.25) / 2, z + q * (pz + 0.25), q * PI / 2, 0, 0), 0.85);
        b.add(MO.extrude([[-1.05, 0], [1.05, 0], [0, 1.6]], 0.14), 'stone', xf(px, top - 0.2, z + q * (pz + 0.25), q * PI / 2, 0, 0), 1.15); if (q < 0) piers.push(px); }
      for (let i = 0; i < n; i++) { const ax = x0 + (i + 0.5) * len / n, aw = len / n / 2 - 1.15;
        b.add(new THREE.CircleGeometry(1, 14, 0, PI), 'void', xf(ax, 0, z + q * (pz + 0.262), 0, q < 0 ? PI : 0, 0, aw, 0.3, 1));
        for (let k = 0; k < 7; k++) { const a = (k + 0.5) / 7 * PI; b.box('stone', 0.34, 0.2, 0.08, ax + Math.cos(a) * (aw + 0.12), Math.sin(a) * 0.4, z + q * (pz + 0.27), { rz: a + PI / 2, ch: 0.02, col: 1.1 + rnd() * 0.25 }); } }
      const g = { minX: x0 - 0.3, maxX: x1 + 0.3, minY: 0, maxY: 3.6, minZ: z + q * (hw + 0.2) - 0.15, maxZ: z + q * (hw + 0.2) + 0.15, tag: 'stone', thin: true, hide: true }; b.colliders.push(g);
    }
    return piers;
  };
  /* a mill's water wheel, its axle along x: returns a group to turn about x */
  PR.waterWheel = (r, wd) => {
    const g = new THREE.Group(), b = new MO.Builder(), W = 'planks_dark';
    for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(r, 0.07, 5, 20), W, xf(s * wd / 2, 0, 0, 0, PI / 2, 0), 0.7); b.add(new THREE.TorusGeometry(r * 0.55, 0.05, 4, 14), W, xf(s * wd / 2, 0, 0, 0, PI / 2, 0), 0.7);
      for (let k = 0; k < 4; k++) b.box(W, 0.07, r * 2, 0.1, s * wd / 2, 0, 0, { rx: k * PI / 4, ch: 0, col: 0.8 }); }
    for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2; b.box('planks', wd + 0.1, 0.46, 0.05, 0, Math.cos(a) * (r - 0.2), Math.sin(a) * (r - 0.2), { rx: a, ch: 0, col: 0.6 + rnd() * 0.3 }); }
    b.cyl('steel_dark', 0.09, 0.09, wd + 1.3, 0.3, 0, 0, { rz: PI / 2, seg: 8 }); b.cyl(W, 0.2, 0.2, wd + 0.2, 0, 0, 0, { rz: PI / 2, seg: 8, col: 0.7 });
    b.build(g, { dynamic: true, ao: false }); return g;
  };
  /* a medium tank of ours, plain olive with no markings, its nose toward +x: a group to drive along a road */
  PR.tank = () => {
    const g = new THREE.Group(), b = new MO.Builder(), O = 'paint_olive', S = 'steel_dark';
    b.add(MO.extrude([[-2.9, 0.62], [2.3, 0.62], [2.95, 1.12], [2.35, 1.78], [-2.6, 1.78], [-2.9, 1.3]], 2.5), O);                                  // hull: sloped nose, flat deck
    for (const s of [-1, 1]) { b.box('rubber', 5.9, 0.78, 0.52, 0, 0.42, s * 1.3, { ch: 0.3, col: 1.6 });                                              // tracks, road wheels, the guard over them
      for (let i = 0; i < 6; i++) b.cyl(S, 0.27, 0.27, 0.56, -2.2 + i * 0.88, 0.36, s * 1.3, { rx: PI / 2, seg: 10, col: 1.3 });
      b.cyl(S, 0.33, 0.33, 0.56, 2.72, 0.62, s * 1.3, { rx: PI / 2, seg: 10, col: 1.3 }); b.cyl(S, 0.3, 0.3, 0.56, -2.75, 0.56, s * 1.3, { rx: PI / 2, seg: 10, col: 1.3 });
      b.box(O, 5.7, 0.06, 0.6, -0.05, 0.86, s * 1.32, { ch: 0.02, col: 0.9 }); b.box(O, 0.9, 0.34, 0.4, -1.7, 1.96, s * 0.95, { ch: 0.04, col: 0.85 }); }
    b.cyl(O, 0.98, 1.14, 0.8, 0.35, 2.18, 0, { seg: 14 }); b.box(O, 0.5, 0.62, 1.0, 1.42, 2.16, 0, { ch: 0.1, col: 0.9 });                             // turret and mantlet
    b.cyl(S, 0.06, 0.075, 2.7, 2.9, 2.18, 0, { rz: PI / 2, seg: 8, col: 1.4 }); b.cyl(O, 0.3, 0.32, 0.22, -0.05, 2.68, 0.35, { seg: 10, col: 0.9 });  // gun, cupola
    b.box(S, 0.06, 0.06, 0.9, 0.3, 2.86, 0.35, { ch: 0.01, ry: 0.3 }); b.box(O, 0.7, 0.3, 2.2, -2.5, 1.5, 0, { ch: 0.05, col: 0.8 });                   // the hatch's gun, stowage on the tail
    for (let i = 0; i < 4; i++) b.box(S, 0.05, 0.3, 0.36, 2.72 - i * 0.02, 1.2, -0.75 + i * 0.5, { rz: -0.72, ch: 0.01, col: 1.5 });                   // spare track links on the nose
    b.build(g, { dynamic: true }); return g;
  };
  /* a demolition charge strapped to the inside of a parapet (the parapet's face is local z = 0, the charge faces +z):
     blocks of explosive in a canvas wrap, a detonator, and two wires running off along the stone. "Blowing" it here
     means the wires have been cut: they drop away and the detonator hangs loose. */
  PR.target.charge = () => {
    const group = new THREE.Group(), wires = new THREE.Group(), cut = new THREE.Group(), b = new MO.Builder(), wb = new MO.Builder(), cb = new MO.Builder(); group.add(wires); group.add(cut);
    b.box('burlap', 0.56, 0.36, 0.2, 0, 0.5, 0.11, { ch: 0.04, col: 0.8 }); for (let i = 0; i < 4; i++) b.box('paint_tan', 0.115, 0.3, 0.09, -0.195 + i * 0.13, 0.5, 0.2, { ch: 0.012, col: 1.3 + (i % 2) * 0.3 });
    for (const y of [0.4, 0.6]) b.box('leather_dark', 0.6, 0.035, 0.27, 0, y, 0.13, { ch: 0.006 });
    b.box('steel_dark', 0.06, 0.5, 0.03, -0.31, 0.62, 0.02, { ch: 0.004 }); b.box('steel_dark', 0.06, 0.5, 0.03, 0.31, 0.62, 0.02, { ch: 0.004 });      // hooks over the coping
    wb.cyl('brass', 0.011, 0.011, 0.11, 0.06, 0.7, 0.2, { seg: 6 });
    for (const [o, mat] of [[0, 'paint_red'], [0.03, 'paint_dark']]) wb.add(MO.tube([[0.06 + o, 0.75, 0.2], [0.2 + o, 0.9, 0.12 + o], [0.8, 0.99 + o, 0.07], [2.2, 0.97 + o, 0.06], [3.6, 0.99 + o, 0.07]], 0.016, 5), mat, null, mat === 'paint_red' ? 2.2 : 1);
    cb.cyl('brass', 0.011, 0.011, 0.11, 0.09, 0.56, 0.24, { seg: 6, rz: 0.9 }); for (const [o, mat] of [[0, 'paint_red'], [0.03, 'paint_dark']]) cb.add(MO.tube([[0.13 + o, 0.58, 0.24], [0.2 + o, 0.5, 0.26], [0.22 + o, 0.36, 0.25]], 0.011, 4), mat);
    b.build(group, { dynamic: true, ao: false }); wb.build(wires, { dynamic: true, ao: false, cast: false }); cb.build(cut, { dynamic: true, ao: false, cast: false }); cut.visible = false;
    return { group: group, r: 0, h: 0, my: PR.DECK + 1.45, blow: () => { wires.visible = false; cut.visible = true; }, mend: () => { wires.visible = true; cut.visible = false; } };
  };

  void jit;
})();
