/* WWII: Frontline: props. Each function adds parts to a Builder (see geo.js) and writes its colliders by hand. Nothing
   here is a file: a Norman hamlet of stone walls, hedgerow banks, trees, houses, a barn, sandbags, a truck, the flak
   guns and the small clutter around them, all from boxes, lathes, extrusions and tubes with seeded variation. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props = {};
  let rnd = MO.rng(1944);
  PR.seed = (s) => { rnd = MO.rng(s); };
  PR.lights = [];      // {x, y, z, c: [r,g,b], i, d}: practical lights the level turns into point lights
  PR.dry = [];         // boxes the rain does not fall in (under a roof)
  PR.fires = [];       // {x, y, z, s}: small fires (a hearth, a campfire: fx.js)
  PR.burning = [];     // {x, y, z, s}: wrecks that burn with a column of smoke (weather.js lights them when the level is built)
  PR.scorch = [];      // {x, y, z, r}: burnt places whose soot blackens what is round them (the first 8: tex.js)
  PR.wear = [];        // {minX, minZ, maxX, maxZ, wear, burnt, top, seed}: how worn each building is (tex.js: MO.wear; level.js paints it)
  PR.craters = [];     // {x, z, r}: shell holes (the snow round them is dirty with the earth they threw out: ground.js)
  const xf = MO.xf, PI = Math.PI, hyp = Math.hypot;
  const jit = (a) => (rnd() - 0.5) * a;
  /* December 2026: everything added for wear, damage and wrecks takes its numbers from a stream of its own, seeded from
     where it is, so the shared stream (rnd) is drawn exactly as before and nothing built after it moves */
  const KEEP = { keepUV: true }, ku = (mt) => (mt === 'window' || mt === 'decal' ? KEEP : undefined);
  /* a decal's seed (its vertex colour: the decal shader varies its shape by it), from where it is: until December 2026 the
     shader took it from the world position of each pixel in half-metre cells, which drew a big mark as a grid of squares */
  const dsd = (b, m, u, v) => { const e = m ? m.elements : null, f = b.base ? b.base.elements : null;
    const s = Math.sin((e ? e[12] * 12.9898 + e[14] * 78.233 : 0) + (f ? f[12] * 3.71 + f[14] * 9.13 : 0) + (u || 0) * 5.3 + (v || 0) * 2.9 + 0.7) * 43758.5453; return 0.05 + 0.9 * (s - Math.floor(s)); };      // (a pane's and a decal's UVs carry their data: the builder must keep them)
  const own = (x, z, k) => MO.rng((Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ (k || 0x2545f491)) >>> 0);
  let LOW = false; MO.on('boot', () => { LOW = MO.R.Q.name === 'low'; });
  /* December 2026, second pass: how worn a building is, for the weathering (tex.js). (x0, z0)-(x1, z1) its footprint in
     the builder's frame (b.at), top the height of its walls; wear, burnt and seed 0 to 1 */
  const wearBox = (b, x0, z0, x1, z1, top, wear, burnt, seed) => { let a = 1e9, c = -1e9, e = 1e9, f = -1e9;
    for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const v = new THREE.Vector3(px, 0, pz); if (b.base) v.applyMatrix4(b.base); a = Math.min(a, v.x); c = Math.max(c, v.x); e = Math.min(e, v.z); f = Math.max(f, v.z); }
    PR.wear.push({ minX: a, maxX: c, minZ: e, maxZ: f, wear: wear, burnt: burnt || 0, top: top, seed: seed }); };
  /* shutters and doors are painted wood (tex.js: 'shutter', one material for every colour): the colour of each paint a
     map names, as a colour scaled to that paint's own brightness, times k */
  const SHC = {};
  const paintCol = (name, k) => { if (!SHC[name]) { const p = MO.matInfo(name); if (!p || p.f !== 'paint' || p.c === undefined) return null;
      const c = MO.lin(p.c), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, sc = Math.pow(l / 0.065, 0.6) / l; SHC[name] = [c.r * sc, c.g * sc, c.b * sc]; }
    const c = SHC[name]; return [c[0] * k, c[1] * k, c[2] * k]; };

  MO.on('boot', () => {
    MO.addMat('window', MO.windowMat(), { noCast: true, whole: true });      // a pane with a room behind it (tex.js); one mesh for the map: a pane is two triangles
    MO.addMat('decal', MO.decalMat(), { noCast: true, whole: true });      // soot, scorch, runs and stains laid on surfaces (tex.js)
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
    { const q = own(mx, mz, 0x3f84d5b5); PR.wear.push({ seg: [x1, z1, x2, z2], t: t, wear: 0.45 + 0.5 * q(), burnt: 0, top: h + 0.2, seed: q() }); }      // (worn: tex.js)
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
  /* a post-and-rail fence. Since the second pass it has had a war too: posts knocked askew, rails hanging off one nail
     and broken ones in the grass (all from a stream of its own: the shared stream is drawn exactly as before) */
  PR.fence = (b, x1, z1, x2, z2) => {
    const len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.1)), q = own((x1 + x2) / 2, (z1 + z2) / 2, 0x1f83d9ab);
    for (let i = 0; i <= n; i++) { const u = i / n, ph = 1.25 + jit(0.1), pry = a + jit(0.2), prz = jit(0.07), pc = 0.8 + rnd() * 0.3, lean = q() < 0.2 ? (q() - 0.5) * 0.7 : 0;
      b.box('planks_dark', 0.1, ph, 0.1, x1 + (x2 - x1) * u, 0.6, z1 + (z2 - z1) * u, { ry: pry, rz: prz + lean, ch: 0.015, col: pc }); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, rl = len / n + 0.1;
      if (rnd() < 0.08) { if (q() < 0.6) b.box('planks_dark', 0.035, 0.11, rl * (0.5 + q() * 0.4), x1 + (x2 - x1) * u + (q() - 0.5) * 0.8, 0.03, z1 + (z2 - z1) * u + (q() - 0.5) * 0.8, { ry: a + (q() - 0.5) * 1.2, rz: PI / 2, ch: 0.01, col: 0.6 }); continue; }      // gone: broken, in the grass
      const ry0 = 0.45 + k * 0.5 + jit(0.03), rx0 = jit(0.03), rc = 0.8 + rnd() * 0.3, hang = q() < 0.16 ? (q() < 0.5 ? -1 : 1) * Math.min(0.25 + q() * 0.35, Math.asin(Math.min(1, (ry0 - 0.05) / (0.95 * rl)))) : 0;      // one hanging off its nail (its low end above the grass)
      b.box('planks_dark', 0.035, 0.11, rl, x1 + (x2 - x1) * u, ry0 - Math.abs(Math.sin(hang)) * rl * 0.45, z1 + (z2 - z1) * u, { ry: a, rx: rx0 + hang, ch: 0.01, col: rc }); }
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
  /* a crown's masses (December 2026): the solid ball inside is under two thirds of the mass and lighter, and its cards stand at every depth
     round it, some on the inner side too. It was as big as the mass, with cards only on its skin: on Low a black, faceted boulder with specks
     round it. (CORE its share, CORECOL its brightness.) */
  const CORE = 0.62, CORECOL = 0.7;
  function clump(b, q, s, cx, cy, cz, r, sy, ox, oy, oz, shade, cards, floor, mat, core, cm) {
    const rc = r * (core || 1), crown = mat === 'leaves', low = floor === undefined ? 2.5 * s : floor; b.add(lump(Math.floor(q() * 6)), mat || 'leaves', xf(cx, cy, cz, (q() - 0.5) * 0.4, q() * 6.28, 0, rc, rc * sy, rc), (crown ? CORECOL : 0.3) * shade);
    for (let k = 0; k < cards; k++) {
      let dx = q() * 2 - 1, dy = q() * 2 - 1, dz = q() * 2 - 1; const l = Math.hypot(dx, dy, dz) || 1, e = r * (crown ? 0.62 + q() * 0.48 : 0.9 + q() * 0.25); dx /= l; dy /= l; dz /= l;
      if (dx * ox + dy * oy + dz * oz < 0 && !(crown && k % 5 < 2)) { dx = -dx; dy = -dy; dz = -dz; }
      const sz = (1.3 + q() * 0.8) * s, c = (0.45 + q() * 0.8) * shade * (cm || 1); let y = cy + dy * e * sy;
      if (y - 0.45 * sz < low) { if (!crown || y < low - 0.3 * s) continue; y = low + 0.45 * sz; }     // none below head height (a tree's); one a little too low goes up to it, so the crown's underside is leaves too
      b.card('leafcard', sz, cx + dx * e, y, cz + dz * e, dx, dy + 0.2, dz, c);
    }
  }
  function broadleaf(b, q, x, z, s, h, lx, lz, th, bare, apple) {
    const fork = apple ? (2.9 + q() * 0.4) * s : th, tx = x + lx * fork, tz = z + lz * fork, cards = LOW ? 22 : 26;
    b.cyl('bark', (apple ? 0.11 : 0.13) * s, (apple ? 0.2 : 0.27) * s, fork + 0.25 * s, x + lx * fork * 0.5, (fork + 0.25 * s) / 2, z + lz * fork * 0.5, { seg: LOW ? 6 : 8, rz: -lx, rx: lz });
    { const bot = (apple ? 0.2 : 0.27) * s, top = (apple ? 0.11 : 0.13) * s, fh = (apple ? 0.55 : 0.75) * s; foot(b, x, z, bot - (bot - top) * (fh - 0.14) / (fork + 0.25 * s), fh, lz, -lx); }
    const L = 3 + Math.floor(q() * 3), a0 = q() * 6.283, reach = (apple ? 2.0 : 2.1) * s, lift = apple ? 0.6 : 1.0, ends = [];
    for (let i = 0; i < L; i++) {
      const a = a0 + i * 6.283 / L + (q() - 0.5) * 0.8, d = reach * (0.7 + q() * 0.55), up = d * lift * (0.68 + q() * 0.3), y0 = fork - (q() * (apple ? 0.3 : 0.6)) * s;
      const ca = Math.cos(a), sa = Math.sin(a), ex = tx + ca * d, ey = y0 + up, ez = tz + sa * d;
      b.add(limb([[tx, y0, tz], [tx + ca * d * 0.45, y0 + up * 0.38, tz + sa * d * 0.45], [ex, ey, ez]], (apple ? 0.075 : 0.09) * s, 5), 'bark');
      if (bare || PR.winter || q() < 0.5) { const b2 = a + (q() - 0.5) * 1.6, l2 = d * 0.5;
        b.add(limb([[tx + ca * d * 0.5, y0 + up * 0.45, tz + sa * d * 0.5], [tx + ca * d * 0.5 + Math.cos(b2) * l2, y0 + up * 0.45 + l2 * lift * 0.8, tz + sa * d * 0.5 + Math.sin(b2) * l2]], 0.05 * s, 4), 'bark'); }
      ends.push([ex, ey, ez]);
    }
    if (bare || PR.winter) return;      // (in winter, PR.winter, a broadleaf stands bare: the shared stream's draws are as before)
    // the crown: a mass on the end of every limb, a core and one or two over it, big enough to run into each other
    const cy = fork + reach * lift * 0.75 + (apple ? 0.4 : 0.8) * s, top = cy + 1.7 * s, sh = (y) => 0.72 + 0.5 * MO.clamp((y - fork) / Math.max(0.5, top - fork), 0, 1);
    for (const [ex, ey, ez] of ends) {
      const r = (apple ? 1.15 + q() * 0.3 : 1.45 + q() * 0.4) * s, py = ey + r * 0.3;
      clump(b, q, s, ex, py, ez, r, 0.8 + q() * 0.15, ex - tx, py - cy, ez - tz, sh(py), cards, undefined, 'leaves', CORE);
    }
    clump(b, q, s, tx, cy - 0.3 * s, tz, (apple ? 1.05 : 1.35) * s, 0.7, 0, -1, 0, sh(cy) * 0.85, LOW ? 3 : 5);     // a core, so no sky shows between the masses
    for (let i = 0, nt = apple ? 1 : 1 + Math.floor(q() * 2); i < nt; i++) {
      const a = q() * 6.28, d = (nt > 1 ? 0.7 : 0.3) * s, px = tx + Math.cos(a) * d, pz = tz + Math.sin(a) * d, r = (apple ? 1.25 : 1.55 + q() * 0.3) * s, py = cy + (apple ? 0.1 : 0.35) * s;
      clump(b, q, s, px, py, pz, r, 0.85, px - tx, 1.2, pz - tz, sh(py + r * 0.5), cards, undefined, 'leaves', CORE);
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
  /* a window on a wall face whose outward normal is +Z after ry. Since December 2026 the pane is a room seen through
     dirty, often broken glass (the window material, tex.js), not a flat dark or orange rectangle; and windows have had
     a war: some boarded up, a shutter hanging off one hinge or gone, glass on the sill, dirty runs under the sill, now
     and then a burnt room with soot over it. The shutters' draw from the shared stream is as before; everything else
     takes its numbers from a stream of its own */
  function windowAt(b, x, y, z, ry, lit, mat, wo) {
    wo = wo || {}; const brn = wo.burnt || 0; if (brn) lit = false;      // (wo.burnt: the room behind it burnt out, 1, or 2 with the roof gone over it: tex.js)
    const m = xf(x, y, z, 0, ry, 0), put = (g, mt, lx, ly, lz, col, rry, rrz) => b.add(g, mt, m.clone().multiply(xf(lx, ly, lz, 0, rry || 0, rrz || 0)), col, ku(mt));
    const W0 = new THREE.Vector3(x, y, z); if (b.base) W0.applyMatrix4(b.base); const q = own(W0.x, W0.z, Math.round(W0.y * 7) + 0x51ed27);
    put(MO.chamferBox(1.3, 0.24, 0.16, 0.03), 'stone', 0, 0.82, 0.04, 1.25); put(MO.chamferBox(1.36, 0.1, 0.24, 0.02), 'stone', 0, -0.76, 0.07, 1.2);
    put(MO.paneGeo(0.98, 1.44, lit, brn), 'window', 0, 0.02, 0.012);
    const fc = brn ? 0.22 : 0.6; put(new THREE.BoxGeometry(0.05, 1.44, 0.05), 'planks_dark', 0, 0.02, 0.03, fc); put(new THREE.BoxGeometry(0.98, 0.05, 0.05), 'planks_dark', 0, 0.25, 0.03, fc); put(new THREE.BoxGeometry(0.98, 0.05, 0.05), 'planks_dark', 0, -0.3, 0.03, fc);
    // the shutters: painted wood (second pass: they were painted steel, chipped to rust), charred on a burnt house
    const sm = paintCol(mat, 1) ? 'shutter' : mat, sc = (k) => (sm === 'shutter' ? paintCol(mat, k * (brn ? 0.25 : 1)) : k);
    const st = rnd(), fate = q();      // shutters: open flat, one ajar, or closed; and what the war did to it
    if (st < 0.25 && !lit && !brn) { put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), sm, -0.25, 0.02, 0.06, sc(0.9)); put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), sm, 0.25, 0.02, 0.06, sc(1.05)); }
    else {
      if (fate < 0.2 && !lit) for (let i = 0; i < 3; i++) put(LOW ? new THREE.BoxGeometry(1.3, 0.15, 0.035) : MO.chamferBox(1.3, 0.15, 0.035, 0.008), q() < 0.5 ? 'planks' : 'planks_dark', (q() - 0.5) * 0.1, 0.48 - i * 0.48 + (q() - 0.5) * 0.12, 0.08, 0.7 + q() * 0.4, 0, (q() - 0.5) * 0.3);      // boarded up
      if (fate > 0.2 && fate < 0.34) put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), sm, -0.62, -0.18, 0.1, sc(0.85), 0.25, 0.5 + q() * 0.35);      // a shutter hanging off its lower hinge
      else if (fate < 0.2 || fate > 0.44) put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), sm, -0.78, 0.02, 0.05, sc(0.9), st < 0.5 ? 0.5 : 0);
      else b.add(new THREE.BoxGeometry(0.5, 1.46, 0.05), sm, m.clone().multiply(xf(-0.35 - q() * 0.9, -y + 0.035, 0.55 + q() * 1.1 + y * 0.12, -PI / 2 + (q() - 0.5) * 0.12, q() * 3, (q() - 0.5) * 0.1)), sc(0.75), ku(sm));      // (0.34 to 0.44) blown off: it lies in the street below
      if (!(brn && q() < 0.45)) put(MO.chamferBox(0.5, 1.46, 0.05, 0.01), sm, 0.78, 0.02, 0.05, sc(1.05), st > 0.8 ? -0.7 : 0); }
    if (q() < 0.5) for (let i = 0, n = 2 + Math.floor(q() * 4); i < n; i++) { const gw = 0.05 + q() * 0.09, gd = 0.04 + q() * 0.07, gx = (q() - 0.5) * 1.0, gz = 0.07 + q() * 0.1, gr = q() * 3; if (!LOW) put(new THREE.BoxGeometry(gw, 0.006, gd), 'glass', gx, -0.7, gz, 1, gr); }      // glass on the sill (not on Low; the same draws)
    if (q() < 0.6) put(MO.decalGeo(2, 1.0, 0.95), 'decal', 0, -1.28, 0.035, dsd(b, m, 1));      // dirty runs under the sill
    if (brn) put(MO.decalGeo(0, 1.9 + q() * 0.6, 2.6 + q() * 1.2), 'decal', 0, 1.45, 0.04, dsd(b, m, 2));      // the fire came out of it: soot up the wall
    else if (!lit && q() < 0.13) put(MO.decalGeo(0, 1.7, 2.5), 'decal', 0, 1.35, 0.04, dsd(b, m, 2));      // a room that burnt: soot up the wall over it
    if (lit) { const p = new THREE.Vector3(0, 0, 1.1).applyMatrix4(b.base ? b.base.clone().multiply(m) : m); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.52, 0.2], i: 1.1, d: 9 }); }
  }
  function roof(b, w, d, h, rh, mat, over) {
    const sl = hyp(d / 2 + over, rh * (1 + over / (d / 2))), pitch = Math.atan2(rh, d / 2);
    b.box(mat, w + over * 2, 0.16, sl, 0, h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, (d / 2 + over) / 2 - 0.02, { rx: pitch, ch: 0.03 });
    b.box(mat, w + over * 2, 0.16, sl, 0, h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, -(d / 2 + over) / 2 + 0.02, { rx: -pitch, ch: 0.03 });
    b.box(mat, w + over * 2 + 0.05, 0.14, 0.3, 0, h + rh + 0.06, 0, { ch: 0.05, col: 0.8 });
  }
  /* ---- December 2026: what the war did to the buildings. All of it in the building's own frame (b.at), with numbers
     from q, a stream of the building's own. The second pass (the same month: walls still looked new) added roofs fallen
     in, houses burnt out to their walls, shell holes you see into, corners shot away, chimneys broken off, shutters
     blown into the street and painted wood peeling, and with them the wear of each building (MO.props.wear: tex.js) */
  /* a ragged outline round the origin: n points, radius r, roughness k */
  const ragged = (q, n, r, k) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, rr2 = r * (1 - k * 0.5 + k * q()); p.push([Math.cos(a) * rr2, Math.sin(a) * rr2 * 0.85]); } return p; };
  /* a frame for a shape drawn flat on a wall: its x along (tx, tz), its y up, its z out along (nx, nz), at (px, py, pz) */
  const onWall = (tx, tz, nx, nz, px, py, pz) => new THREE.Matrix4().makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz)).setPosition(px, py, pz);
  /* a shell hole through a wall: you see into it (the window material draws the opening: the depth of the wall round
     it, a burnt room behind, the sky in it too where the roof over it has gone, sky true); a ring of broken brick and
     stone round it, chunks of the face standing proud, joists broken off in it upstairs, soot above. (lx, ly) on the
     face at lz facing +Z after ry; r its radius */
  function shellHole(b, q, lx, ly, lz, ry, r, sky) {
    const m = xf(lx, ly, lz, 0, ry, 0), at = (g, mt, x, y, z, col, rx, rry, rz) => b.add(g, mt, m.clone().multiply(xf(x, y, z, rx || 0, rry || 0, rz || 0)), col, ku(mt));
    const np = LOW ? 8 : 15, hole = ragged(q, np, r, 0.55); at(MO.holeGeo(hole, sky ? 2 : 1), 'window', 0, 0, 0.012);
    const ring = ragged(q, np, r * 1.55, 0.5); at(MO.extrude(ring, 0.04, [hole.slice().reverse()]), 'rubble', 0, 0, 0.022, 0.85);      // the broken edge: brick and stone where the face came away
    for (let i = 0, n = LOW ? 4 : 11; i < n; i++) { const a = q() * PI * 2, dd = r * (0.95 + q() * 0.7), s = 0.08 + q() * 0.16;
      at(new THREE.BoxGeometry(s * 1.4, s, s * 0.8), q() < 0.5 ? 'stone' : 'rubble', Math.cos(a) * dd, Math.sin(a) * dd * 0.85, 0.04 + q() * 0.05, 0.8 + q() * 0.4, (q() - 0.5) * 0.6, q() * 3, (q() - 0.5) * 0.6); }      // (plain boxes: a bevel on a chunk this small is not seen, and on High it is 108 triangles)
    if (ly > 2.6) for (let i = 0, n = 2 + Math.floor(q() * 2); i < n; i++) at(new THREE.BoxGeometry(0.07, 0.09, 0.45 + q() * 0.4), q() < 0.6 ? 'charcoal' : 'planks_dark', (q() - 0.5) * r * 1.1, -r * (0.15 + q() * 0.45), 0.06, 0.6, (q() - 0.5) * 0.5, (q() - 0.5) * 0.5, 0);      // joists broken off in it
    at(MO.decalGeo(0, r * 3.4, r * 4.6), 'decal', 0, r * 1.25, 0.03, dsd(b, m, r));      // scorched round it, more above
  }
  /* rubble fallen at the foot of a wall (no collider: it lies low enough to walk over) at (lx, lz) in this frame */
  function footRubble(b, q, lx, lz, r, mat) {
    b.add(MO.blob(Math.floor(q() * 6)), 'rubble', xf(lx, -r * 0.08, lz, 0, q() * 6.28, 0, r, r * 0.3, r * 0.75), 0.85);
    for (let i = 0, n = LOW ? 3 : 10; i < n; i++) { const a = q() * PI * 2, dd = r * (0.3 + q() * 1.2), s = 0.08 + q() * 0.18;
      b.box(q() < 0.5 ? mat : 'rubble', s * 1.4, s * 0.55, s, lx + Math.cos(a) * dd, s * 0.25 + Math.max(0, r * 0.22 - dd * 0.2), lz + Math.sin(a) * dd * 0.6, { ch: 0, ry: q() * 3, rz: (q() - 0.5) * 0.5, col: 0.75 + q() * 0.4 }); }
    if (q() < 0.5) b.box(q() < 0.6 ? 'charcoal' : 'planks_dark', 0.13, 0.12, 1.4 + q() * 1.2, lx + (q() - 0.5) * r, 0.12, lz + (q() - 0.5) * 0.4, { ch: 0.02, ry: q() * 3, rx: (q() - 0.5) * 0.4, col: 0.7 });      // a beam in it
  }
  /* a hole in a pitched roof (the slab of roof() on side sd, +1 the front): slates gone, charred rafters across it, slates
     fallen on the ground below the eaves */
  function roofHole(b, q, w, d, h, rh, over, sd) {
    const pitch = Math.atan2(rh, d / 2), sl = hyp(d / 2 + over, rh * (1 + over / (d / 2))), m = xf(0, h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, sd * ((d / 2 + over) / 2 - 0.02), sd * pitch, 0, 0);
    const hx = (q() - 0.5) * (w - 2.5), ht = (q() - 0.3) * sl * 0.4, r = 0.7 + q() * 0.7, hole = ragged(q, 12, r, 0.6);
    b.add(MO.extrude(hole, 0.02), 'void', m.clone().multiply(xf(hx, 0.085, ht, -PI / 2, 0, 0)));
    for (let i = -1; i <= 1; i++) b.add(new THREE.BoxGeometry(0.11, 0.12, r * (2.0 + q() * 0.4)), 'charcoal', m.clone().multiply(xf(hx + i * r * 0.55 + (q() - 0.5) * 0.15, 0.04, ht + (q() - 0.5) * 0.3, 0, (q() - 0.5) * 0.2, 0)));
    for (let i = 0, n = LOW ? 5 : 10; i < n; i++) b.box('slate', 0.3 + q() * 0.2, 0.025, 0.2 + q() * 0.15, hx + (q() - 0.5) * 3, 0.03, sd * (d / 2 + 0.6 + q() * 1.6), { ch: 0, ry: q() * 3, rx: (q() - 0.5) * 0.3, col: 0.7 + q() * 0.4 });
  }
  /* a pitched roof with a section fallen in on side sd (+1 the front), gw wide round gx along the ridge: the slates and
     battens gone, the rafters still across the gap, charred, some broken off short, the dark of the attic under them, a
     slab of roof hanging into it at one side, a batten or two across, and slates down in the street */
  function brokenRoof(b, q, w, d, h, rh, mat, over, sd, gx, gw) {
    const sl = hyp(d / 2 + over, rh * (1 + over / (d / 2))), pitch = Math.atan2(rh, d / 2), cy = h + rh / 2 + 0.02 - Math.sin(pitch) * over * 0.5, W = w + over * 2;
    b.box(mat, W, 0.16, sl, 0, cy, -sd * ((d / 2 + over) / 2 - 0.02), { rx: -sd * pitch, ch: 0.03 });      // the other side, whole
    const m = xf(0, cy, sd * ((d / 2 + over) / 2 - 0.02), sd * pitch, 0, 0), a1 = gx - gw / 2, c0 = gx + gw / 2;
    if (a1 + W / 2 > 0.1) b.add(MO.chamferBox(a1 + W / 2, 0.16, sl, 0.03), mat, m.clone().multiply(xf((a1 - W / 2) / 2, 0, 0)));
    if (W / 2 - c0 > 0.1) b.add(MO.chamferBox(W / 2 - c0, 0.16, sl, 0.03), mat, m.clone().multiply(xf((c0 + W / 2) / 2, 0, 0)));
    b.box(mat, W + 0.05, 0.14, 0.3, 0, h + rh + 0.06, 0, { ch: 0.05, col: 0.8 });      // the ridge
    b.add(new THREE.PlaneGeometry(gw + 0.1, sl * 0.94), 'void', m.clone().multiply(xf(gx, -0.07, 0.03 * sd, -PI / 2, 0, 0)));      // the dark of the attic
    for (let x = a1 + 0.28; x < c0 - 0.12; x += LOW ? 0.8 : 0.55) { const k = q(); if (k < 0.12) continue; const l = k < 0.42 ? sl * (0.25 + q() * 0.4) : sl * 0.97, top = k < 0.27;      // rafters: whole, or broken off at the eaves or the ridge
      b.add(new THREE.BoxGeometry(0.09, 0.13, l), 'charcoal', m.clone().multiply(xf(x, -0.02, top ? -sl / 2 + l / 2 : sl / 2 - l / 2, (q() - 0.5) * 0.12, 0, (q() - 0.5) * 0.05)), 0.8); }
    for (let i = 0; i < 2; i++) { const bl = gw * (0.4 + q() * 0.55), bz = (q() - 0.5) * sl * 0.7;      // battens hanging on across it
      b.add(new THREE.BoxGeometry(bl, 0.04, 0.05), q() < 0.5 ? 'charcoal' : 'planks_dark', m.clone().multiply(xf(gx + (q() < 0.5 ? -1 : 1) * (gw - bl) / 2, 0.05, bz, 0, 0, (q() - 0.5) * 0.25)), 0.6); }
    b.add(new THREE.BoxGeometry(0.7 + q() * 0.5, 0.14, 1.0 + q() * 0.6), mat, m.clone().multiply(xf(a1 + 0.3, -0.25, (q() - 0.5) * sl * 0.4, 0.5 + q() * 0.4, 0.2, 0.35)), 0.75);      // a slab of roof hanging into the hole
    for (let i = 0, n = LOW ? 4 : 12; i < n; i++) b.box('slate', 0.3 + q() * 0.2, 0.025, 0.2 + q() * 0.15, gx + (q() - 0.5) * gw * 1.4, 0.03, sd * (d / 2 + 0.5 + q() * 1.8), { ch: 0, ry: q() * 3, rx: (q() - 0.5) * 0.3, col: 0.7 + q() * 0.4 });
  }
  /* a house burnt out to its walls: no roof, the gables standing with their tops broken, the ridge beam and a few black
     rafters left across or fallen in, the inside full of what came down (seen from above, from a tower), loose stones
     along the tops of the walls */
  function shellTop(b, q, w, d, h, rh, mat) {
    const gable = [[-d / 2, 0], [d / 2, 0], [d * 0.18, rh * (0.55 + q() * 0.2)], [d * 0.04, rh * (0.75 + q() * 0.2)], [-d * 0.12, rh * (0.6 + q() * 0.3)], [-d * 0.3, rh * (0.35 + q() * 0.2)]];
    for (const s of [-1, 1]) b.add(MO.extrude(gable, 0.45), mat, xf(s * (w / 2 - 0.225), h - 0.01, 0, 0, PI / 2, 0));
    b.box('charcoal', w - 0.9, 0.06, d - 0.9, 0, h + 0.02, 0, { ch: 0 });      // what is left inside, charred
    for (let i = 0, n = LOW ? 3 : 6; i < n; i++) b.add(MO.blob(Math.floor(q() * 6)), 'rubble', xf((q() - 0.5) * (w - 2), h + 0.05, (q() - 0.5) * (d - 2), 0, q() * 6, 0, 0.7 + q() * 0.8, 0.3, 0.6 + q() * 0.6), 0.6);
    if (q() < 0.65) b.box('charcoal', w - 0.6, 0.2, 0.2, 0, h + rh * 0.62, 0, { ch: 0.02 });      // the ridge beam, if it held
    for (let x = -w / 2 + 1.0; x < w / 2 - 0.8; x += 1.1 + q() * 0.8) { const k = q(); if (k < 0.35) continue;
      for (const s of [-1, 1]) { if (k < 0.6 && s > 0) continue; const len = hyp(d / 2, rh * 0.62) * (k < 0.75 ? 0.5 + q() * 0.3 : 1);
        b.box('charcoal', 0.1, 0.14, len, x + (q() - 0.5) * 0.2, h + rh * 0.31 - (k < 0.75 ? 0.15 : 0), s * d / 4, { ch: 0.01, rx: s * Math.atan2(rh * 0.62, d / 2) * (k < 0.75 ? 0.5 : 1), rz: (q() - 0.5) * 0.15, col: 0.8 }); } }
    for (let i = 0, n = LOW ? 8 : 16; i < n; i++) { const e = q() < 0.5, s = q() < 0.5 ? -1 : 1, a = (q() - 0.5) * (e ? d : w) * 0.9, sz = 0.15 + q() * 0.2;      // loose along the wall tops
      b.box(q() < 0.6 ? mat : 'rubble', sz * 1.4, sz * 0.7, sz, e ? s * (w / 2 - 0.2) : a, h + sz * 0.3, e ? a : s * (d / 2 - 0.2), { ch: 0, ry: q() * 3, rz: (q() - 0.5) * 0.4, col: 0.75 }); }
  }
  /* a corner shot away: the face broken off round it on both walls (the stone under it showing), bits at its foot.
     (sx, sz) which corner of a w by d house, y how high, r how far along each wall */
  function chipCorner(b, q, w, d, sx, sz, y, r) {
    const sh = ragged(q, LOW ? 6 : 11, r, 0.65).map((p) => [Math.abs(p[0]), p[1] * 1.3]);
    b.add(MO.extrude(sh, 0.035), 'rubble', onWall(-sx, 0, 0, sz, sx * w / 2, y, sz * (d / 2 + 0.014)), 0.8);
    b.add(MO.extrude(sh.map((p) => [p[0] * (0.7 + q() * 0.5), p[1]]), 0.035), 'rubble', onWall(0, -sz, sx, 0, sx * (w / 2 + 0.014), y, sz * d / 2), 0.8);
    for (let i = 0, n = LOW ? 1 : 4; i < n; i++) { const s = 0.1 + q() * 0.16;
      b.box(q() < 0.5 ? 'stone' : 'rubble', s * 1.4, s * 0.6, s, sx * (w / 2 + 0.3 + q() * 0.8), s * 0.25, sz * (d / 2 + 0.3 + q() * 0.8), { ch: 0, ry: q() * 3, rz: (q() - 0.5) * 0.4, col: 0.75 }); }
  }
  /* a chimney stack at cx on a roof of height rh; broken: a shell took its top off (shorter, ragged, its pots gone, a
     few bricks left on it and slid down the roof) */
  function chimney(b, q, cx, h, rh, broken) {
    if (!broken) { b.box('stone', 0.75, rh + 1.3, 0.75, cx, h + (rh + 1.3) / 2, 0, { ch: 0.04, col: 0.85 }); b.box('stone', 0.9, 0.14, 0.9, cx, h + rh + 1.3, 0, { ch: 0.03 });
      b.cyl('paint_red', 0.11, 0.14, 0.4, cx - 0.16, h + rh + 1.55, 0, { seg: 8 }); b.cyl('paint_red', 0.11, 0.14, 0.4, cx + 0.16, h + rh + 1.55, 0, { seg: 8 }); return; }
    const hh = rh + 0.15 + q() * 0.55; b.box('stone', 0.75, hh, 0.75, cx, h + hh / 2, 0, { ch: 0.04, col: 0.8 });
    for (let i = 0; i < 4; i++) b.box(q() < 0.5 ? 'stone' : 'rubble', 0.22 + q() * 0.2, 0.12 + q() * 0.22, 0.2 + q() * 0.2, cx + (q() - 0.5) * 0.5, h + hh + 0.05, (q() - 0.5) * 0.5, { ch: 0, ry: q() * 3, rz: (q() - 0.5) * 0.7, col: 0.7 });
    b.add(MO.decalGeo(0, 0.9, 1.4), 'decal', xf(cx, h + hh - 0.5, 0.385, 0, 0, 0), dsd(b, null, cx, hh), KEEP);
  }
  /* the damage one house took, picked from q: shell holes (in the band between the floors on the long walls, where they
     miss the windows; bigger ones off to one side on an end wall that shows), with rubble below, soot, its corners shot
     away. o: { wear, burnt, sky (the roof is gone over its upper floor), ends (which end walls show: see PR.house) } */
  function damage(b, q, w, d, h, rh, mat, door, o) {
    const wear = o.wear, n = (q() < 0.45 + 0.3 * wear ? 1 : 0) + (wear > 0.6 && q() < 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) { const sd = q() < 0.5 ? 1 : -1; let hx = (q() - 0.5) * (w - 2.6); const r = 0.3 + q() * 0.13, hy = 3.0 + q() * 0.14;
      if (sd > 0 && door !== undefined && Math.abs(hx - door) < 1.5) hx = MO.clamp(door + (hx < door ? -1.6 : 1.6), -w / 2 + 1.2, w / 2 - 1.2);      // (the rubble not in front of the door)
      shellHole(b, q, hx, hy, sd * (d / 2 + 0.002), sd > 0 ? 0 : PI, r, false); footRubble(b, q, hx + (q() - 0.5), sd * (d / 2 + 0.6), 0.8 + q() * 0.5, mat); }
    for (const e of ['r', 'l']) if ((o.ends || '').indexOf(e) >= 0 && q() < 0.25 + 0.45 * wear) { const s = e === 'r' ? 1 : -1, r = 0.45 + q() * 0.3, hz = (q() < 0.5 ? -1 : 1) * (1.12 + r + q() * Math.max(0, d / 2 - 1.4 - 2 * r)), hy = 1.9 + q() * 2.6;      // (clear of the end's windows, in its middle)
      shellHole(b, q, s * (w / 2 + 0.002), hy, hz, s * PI / 2, r, o.sky && hy > 3); footRubble(b, q, s * (w / 2 + 0.7), hz + (q() - 0.5), 0.9 + q() * 0.6, mat); }
    if (q() < 0.3 || o.burnt > 0.3) { const sd = q() < 0.5 ? 1 : -1, hx = door !== undefined && sd > 0 ? door : (q() - 0.5) * (w - 2);      // the ground floor burnt: soot up the face from a doorway or a window
      b.add(MO.decalGeo(0, 2.4, 4.0), 'decal', xf(hx, 2.1, sd * (d / 2 + 0.03), 0, sd > 0 ? 0 : PI, 0), dsd(b, null, hx, sd), KEEP); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (q() < 0.2 + 0.55 * wear) chipCorner(b, q, w, d, sx, sz, 0.8 + q() * (h - 1.8), 0.35 + q() * 0.55);
  }
  /* a two-storey stone or plaster house; ry in quarter turns keeps its collider exact. How it has worn (December 2026,
     second pass) comes from a stream of its own unless o says: o.wear and o.burnt (0 to 1; one house in seven burns),
     o.cave (a section of its roof fallen in: more likely the more worn or burnt it is), o.shell (burnt out to its walls,
     no roof: its collider stops at the tops of the walls) */
  PR.house = (b, x, z, ry, w, d, o) => {
    o = o || {}; const h = o.h || 5.6, rh = o.rh || d * 0.42, mat = o.mat || 'stone', sh = o.shutter || 'paint_blue', lit = o.lit || [];
    const qw = own(x, z, 0x2c1b3c6d), wear = o.wear !== undefined ? o.wear : 0.3 + 0.7 * qw(), qb = qw(), burnt = o.burnt !== undefined ? o.burnt : (qb < 0.14 ? 0.6 + 0.4 * qw() : 0), shell = !!o.shell;
    const cave = !shell && (o.cave !== undefined ? o.cave : qw() < 0.12 + 0.4 * burnt + 0.2 * wear), cs = qw() < 0.5 ? 1 : -1, cg = Math.min(w - 2.2, 2.2 + qw() * 2.4), cx = (qw() - 0.5) * (w - cg - 1.8);
    b.at(x, 0, z, ry);
    b.box(mat, w, h, d, 0, h / 2, 0, { ch: 0.04 });
    b.box('stone', w + 0.14, 0.55, d + 0.14, 0, 0.27, 0, { ch: 0.04, col: 0.8 });
    if (shell) shellTop(b, qw, w, d, h, rh, mat);
    else { b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], w - 0.02), mat, xf(0, h - 0.01, 0, 0, PI / 2, 0)); if (cave) brokenRoof(b, qw, w, d, h, rh, 'slate', 0.4, cs, cx, cg); else roof(b, w, d, h, rh, 'slate', 0.4); }
    const b1 = burnt > 0 ? 1 : 0, b2 = (sd, wx) => (!b1 ? 0 : shell || (cave && sd === cs && Math.abs(wx - cx) < cg / 2 + 0.7) ? 2 : 1);      // (a room upstairs under the gap, or in a shell, has the sky over it)
    let k = 0; const cols = Math.max(2, Math.floor(w / 2.7));
    for (let f = 0; f < 2; f++) for (let c = 0; c < cols; c++) { const wx = (c + 0.5) / cols * w - w / 2, wy = 1.75 + f * 2.5;
      if (!(f === 0 && c === (o.door === undefined ? Math.floor(cols / 2) : o.door))) windowAt(b, wx, wy, d / 2, 0, lit.indexOf(k) >= 0, sh, { burnt: f ? b2(1, wx) : b1 }); k++;
      windowAt(b, wx, wy, -d / 2, PI, lit.indexOf(k) >= 0, sh, { burnt: f ? b2(-1, wx) : b1 }); k++; }
    const ends = o.ends === undefined ? 'lr' : (o.ends || '');      // o.ends: which gable ends have windows ('r' the +X end, 'l' the -X end; '' for a house in the middle of a terrace)
    for (let f = 0; f < 2; f++) { if (ends.indexOf('r') >= 0) windowAt(b, w / 2, 1.75 + f * 2.5, 0, PI / 2, lit.indexOf(k) >= 0, sh, { burnt: f && shell ? 2 : b1 }); k++; if (ends.indexOf('l') >= 0) windowAt(b, -w / 2, 1.75 + f * 2.5, 0, -PI / 2, lit.indexOf(k) >= 0, sh, { burnt: f && shell ? 2 : b1 }); k++; }
    const dx = ((o.door === undefined ? Math.floor(cols / 2) : o.door) + 0.5) / cols * w - w / 2, DC = ['paint_red', 'paint_blue', 'paint_olive', 'paint_dark', 'paint_tan'], dp = qw();
    if (burnt > 0.5) { b.box('void', 1.05, 2.15, 0.02, dx, 1.08, d / 2 + 0.01, { ch: 0 }); b.box('charcoal', 1.0, 2.0, 0.07, dx - 0.5 + Math.cos(1.2) * 0.5, 1.02, d / 2 + 0.04 + Math.sin(1.2) * 0.5, { ch: 0.01, ry: -1.2, rz: 0.05 }); }      // burnt through: a charred door hanging open on the dark
    else if (dp < 0.5) b.box('shutter', 1.05, 2.15, 0.1, dx, 1.08, d / 2 + 0.02, { ch: 0.015, col: paintCol(DC[Math.floor(qw() * DC.length)], 0.85) });      // a painted door, the paint peeling
    else b.box('planks_dark', 1.05, 2.15, 0.1, dx, 1.08, d / 2 + 0.02, { ch: 0.015, col: 0.75 });
    b.box('stone', 1.5, 0.26, 0.2, dx, 2.3, d / 2 + 0.05, { ch: 0.03, col: 1.25 });
    b.box('stone', 0.2, 2.2, 0.16, dx - 0.64, 1.1, d / 2 + 0.04, { ch: 0.03, col: 1.2 }); b.box('stone', 0.2, 2.2, 0.16, dx + 0.64, 1.1, d / 2 + 0.04, { ch: 0.03, col: 1.2 });
    b.box('stone', 1.6, 0.16, 0.5, dx, 0.08, d / 2 + 0.25, { ch: 0.03 }); if (burnt <= 0.5) b.box('brass', 0.03, 0.12, 0.05, dx + 0.38, 1.05, d / 2 + 0.08, { ch: 0.01 });
    if (burnt > 0) b.add(MO.decalGeo(0, 2.2, 3.4), 'decal', xf(dx, 3.0, d / 2 + 0.035, 0, 0, 0), dsd(b, null, dx, 7), KEEP);      // soot up from the door
    for (let c = 0; c < (o.chimneys || 1); c++) chimney(b, qw, (c ? -1 : 1) * (w / 2 - 0.7), h, rh, qw() < 0.12 + 0.35 * wear + 0.3 * burnt);
    damage(b, own(x, z, 0x1b873593), w, d, h, rh, mat, dx, { wear: wear, burnt: burnt, sky: shell || (cave && burnt > 0), ends: ends });      // December 2026: shell holes, soot, corners shot away (its own numbers)
    if (shell) b.col(0, h / 2, 0, w, h, d, 'stone'); else b.col(0, (h + rh * 0.6) / 2, 0, w, h + rh * 0.6, d, 'stone');
    wearBox(b, -w / 2, -d / 2, w / 2, d / 2, h, Math.min(1, wear + 0.3 * burnt), burnt, qw());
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
    // how it has worn (second pass): a house that is fought through is well worn; o.wear and o.burnt as for PR.house
    const qw = own(x, z, 0x4a7484aa), wear = o.wear !== undefined ? o.wear : 0.55 + 0.45 * qw(), burnt = o.burnt || 0, SM = paintCol(sh, 1) ? 'shutter' : sh, shc = (k) => paintCol(sh, k) || k;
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
        else { trim('stone', g[0], SILL + 0.04, th / 2 + 0.06, g[1] + 0.26, 0.1, 0.26, 1.2); for (const q of [-1, 1]) trim(SM, g[0] + q * (g[1] / 2 + 0.36), (SILL + TOP) / 2, th / 2 + 0.04, 0.5, TOP - SILL, 0.05, shc(q > 0 ? 1.05 : 0.9)); } }      // sill, shutters open flat (painted wood, peeling)
      part(at, a1, 0, top); };
    const side = (k) => (o.open || []).filter((q) => q[0] === k).map((q) => q.slice(1));
    run('x', d / 2 - T / 2, -w / 2, w / 2, side('f'), 1); run('x', -d / 2 + T / 2, -w / 2, w / 2, side('b'), -1);
    run('z', -w / 2 + T / 2, -d / 2 + T, d / 2 - T, side('l'), -1); run('z', w / 2 - T / 2, -d / 2 + T, d / 2 - T, side('r'), 1);
    if (o.part) run('z', o.part[0], -d / 2 + T, d / 2 - T, [[o.part[1], o.part[2], true]], 0, 0.3, H1);
    b.box('planks_dark', w - 2 * T, 0.06, d - 2 * T, 0, 0.03, 0, { ch: 0, col: 0.55 });                                                 // floor
    b.box('planks', w - 2 * T + 0.1, 0.1, d - 2 * T + 0.1, 0, H1 + 0.05, 0, { ch: 0, col: 0.4 });                                       // ceiling, its beams
    for (let i = 0; i < 6; i++) b.box('planks_dark', 0.18, 0.2, d - 2 * T, -w / 2 + (i + 0.5) * w / 6, H1 - 0.1, 0, { ch: 0.02, col: 0.5 });
    b.col(0, (H1 + 0.1 + h + rh * 0.6) / 2, 0, w, h + rh * 0.6 - H1 - 0.1, d, 'stone');                                                 // everything above the ceiling is solid
    b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], w - 0.02), mat, xf(0, h - 0.01, 0, 0, PI / 2, 0));
    const cave = !!o.cave, cs = qw() < 0.5 ? 1 : -1, cg = Math.min(w - 2.2, 2.4 + qw() * 1.8), cx0 = (qw() - 0.5) * (w - cg - 1.8);      // o.cave: a section of the roof fallen in
    if (cave) brokenRoof(b, qw, w, d, h, rh, 'slate', 0.4, cs, cx0, cg); else roof(b, w, d, h, rh, 'slate', 0.4);
    let k = 0; const cols = Math.max(2, Math.floor(w / 2.7)), ub = (sd, wx) => (!burnt ? 0 : cave && sd === cs && Math.abs(wx - cx0) < cg / 2 + 0.7 ? 2 : 1);      // the upper windows, as on the other houses
    for (let c = 0; c < cols; c++) { const wx = (c + 0.5) / cols * w - w / 2; windowAt(b, wx, 4.25, d / 2, 0, lit.indexOf(k) >= 0, sh, { burnt: ub(1, wx) }); k++; windowAt(b, wx, 4.25, -d / 2, PI, lit.indexOf(k) >= 0, sh, { burnt: ub(-1, wx) }); k++; }
    windowAt(b, w / 2, 4.25, 0, PI / 2, false, sh, { burnt: burnt ? 1 : 0 }); windowAt(b, -w / 2, 4.25, 0, -PI / 2, false, sh, { burnt: burnt ? 1 : 0 });
    for (let c = 0; c < (o.chimneys || 1); c++) chimney(b, qw, (c ? -1 : 1) * (w / 2 - 0.7), h, rh, qw() < 0.15 + 0.35 * wear);
    { const q = own(x, z, 0x5be0cd19); for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (q() < 0.25 + 0.5 * wear) chipCorner(b, q, w, d, sx, sz, 0.7 + q() * (h - 1.6), 0.35 + q() * 0.5);      // corners shot away
      if (q() < 0.5 + 0.4 * wear) { const sd = q() < 0.5 ? 1 : -1, hx = (q() - 0.5) * (w - 3); shellHole(b, q, hx, 2.98 + q() * 0.12, sd * (d / 2 + 0.002), sd > 0 ? 0 : PI, 0.3 + q() * 0.14, false); footRubble(b, q, hx, sd * (d / 2 + 0.6), 0.8 + q() * 0.5, mat); } }      // a shell hole upstairs
    for (const q of o.lamps || []) { b.cyl('steel_dark', 0.006, 0.006, H1 - 2.25, q[0], (H1 + 2.25) / 2, q[1], { seg: 4 }); b.cyl('paint_dark', 0.16, 0.04, 0.1, q[0], 2.25, q[1], { seg: 10 }); b.sph('glow_warm', 0.05, q[0], 2.17, q[1], { seg: 6, seg2: 4 });
      const p = new THREE.Vector3(q[0], 2.0, q[1]).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.2], i: 1.9, d: 9 }); }
    const c0 = new THREE.Vector3(-w / 2, 0, -d / 2).applyMatrix4(b.base), c1 = new THREE.Vector3(w / 2, 0, d / 2).applyMatrix4(b.base);
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: h + rh, y: H1 + 0.25 });      // (y: under the ceiling no rain or snow falls: tex.js, weather.js)
    wearBox(b, -w / 2, -d / 2, w / 2, d / 2, h, wear, burnt, qw());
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
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: h + rh, y: h });
    { const q = own(x, z, 0x6c44198c); wearBox(b, -w / 2, -d / 2, w / 2, d / 2, h, 0.55 + 0.45 * q(), 0, q()); }      // (worn: tex.js)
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
    wearBox(b, -3.5, -3.5, 3.5, 3.5, 12.5, 0.8, 0.15, 0.37); wearBox(b, -W / 2 - 0.4, -3.2 - L - 0.4, W / 2 + 0.4, -3.2, 6.5, 1, 0.55, 0.61);      // (worn; the nave shelled and burnt: tex.js)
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
    b.colR(ry || 0, x, y + h / 2, z, w, h, d, 'wood');      // turned with it (until December 2026 a square grown by up to a quarter when turned)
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
  PR.truck = (b, x, z, ry, mat, o) => {      // o.open: the canvas rolled up at the back, dark inside (a truck you climb into)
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
    if (o && o.open) b.add(MO.extrude(arch.slice(0, 11).map((p) => [p[0] * 0.9, (p[1] - 0.5) * 0.9 + 0.5]).concat([[-1.0, 0.06], [1.0, 0.06]]), 0.02), 'void', xf(0, 1.75, -3.77));
    /* colliders fitted to it (until December 2026 two boxes 2.6 and 3.1 m tall over the whole cab and bonnet, and the
       bed): the front (wheels, wings, bumper), the bonnet, the cab, the bed to the top of its sides, the canvas in two */
    b.col(0, 0.57, 2.19, 2.2, 1.14, 1.88, 'metal'); b.col(0, 1.45, 2.08, 1.1, 0.62, 1.78, 'metal'); b.col(0, 1.25, 0.55, 2.1, 2.5, 1.4, 'metal');
    b.col(0, 0.8875, -2.0, 2.3, 1.775, 3.6, 'wood'); b.col(0, 2.1875, -2.0, 2.24, 0.825, 3.5, 'cloth'); b.col(0, 2.85, -2.0, 1.6, 0.5, 3.5, 'cloth');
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
    b.col(0, 0.3, 0, 2.7, 0.6, 3.6, 'cloth'); b.col(0, 0.9, 0, 1.68, 0.6, 3.6, 'cloth'); b.col(0, 1.5, 0, 0.68, 0.6, 3.6, 'cloth'); b.at(); };      // (the ridge in three steps)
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
    b.col(0, 1.0, 2.5, 2.2, 2.0, 7.4, 'wood'); b.col(0, 0.9, -5.2, 2.2, 1.8, 5.8, 'wood');
    /* the wings: each a sloping slab, so its collider is a run of short turned boxes that follow it (len along the wing,
       its middle at cx, cy, cz, turned rz then ry, as the box that draws it). Where the wing is overhead the box is only
       the wing, so you walk or crouch under the raised end; where it is under 0.6 m off the ground it is solid down to
       it, and each box's top is a step up from the last, so you can walk up the wing from its tip. Until December 2026
       the raised wing was one block 9 m long and 1.8 m tall with the wing well above most of it, and the other wing
       had no collider at all. */
    const wing = (len, chord, cx, cy, cz, rz, ry, from, to) => { const n = Math.ceil((to - from) / 1.4), st = (to - from) / n, cr = Math.cos(rz), sr = Math.sin(rz);
      for (let i = 0; i < n; i++) { const a = from + i * st, e = a + st, m = (a + e) / 2, lo = cy + Math.min(a * sr, e * sr) - 0.15, hi = cy + Math.max(a * sr, e * sr) + 0.15, y0 = lo < 0.6 ? 0 : lo;
        b.colR(ry, cx + m * cr * Math.cos(ry), (y0 + hi) / 2, cz - m * cr * Math.sin(ry), st * cr + 0.04, hi - y0, chord, 'wood'); } };
    wing(12, 2.6, 5.2, 1.6, 2.2, -0.22, 0.15, -4.2, 6); wing(8, 2.5, -3.6, 0.7, 2.6, 0.16, -0.3, -4, 2.4);
    const f = new THREE.Vector3(0.4, 0.9, -1.3).applyMatrix4(b.base);
    b.at(); PR.blaze(b, f.x, f.y, f.z, 1.7); };      // (December 2026: the wrecks' fire, with its column of smoke; it was the small flames of fx.js)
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
  PR.backdrop = (b, R, skip) => {
    for (let i = 0; i < 150; i++) { const a = i / 150 * PI * 2 + jit(0.03), r = R + rnd() * 50, s = 6 + rnd() * 9;
      if (skip && skip(Math.cos(a) * r, Math.sin(a) * r)) continue;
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
  /* a target that blows burns: since December 2026 with the wrecks' fire (weather.js: layered flames, embers, a column of
     smoke, a flickering light), a little bigger than its old flames; the old small fire (fx.js) if that is not there */
  const burn = (t, y, s) => { if (t.fire) return; const W = MO.weather;
    if (W && W.fire) t.fire = W.fire(t.x, y, t.z, s * 1.25, { smoke: 0.8 }); else { t.fire = { x: t.x, y: y, z: t.z, s: s }; PR.fires.push(t.fire); } };
  const unburn = (t) => { if (!t.fire) return; const W = MO.weather;
    if (W && W.fires.indexOf(t.fire) >= 0) W.unfire(t.fire); else { const i = PR.fires.indexOf(t.fire); if (i >= 0) PR.fires.splice(i, 1); } t.fire = null; };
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
  /* icicles along an eave (second pass, the winter map): from x -w/2 to w/2 at local z, hanging from y, most short, a few
     long; their numbers from q */
  let icicle = null;
  function icicles(b, q, w, y, z) { if (!icicle) { icicle = new THREE.ConeGeometry(0.02, 1, 5, 1, true); icicle.rotateX(PI); }
    for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += 0.1 + q() * 0.3) { const l = 0.05 + Math.pow(q(), 2.4) * 0.6, r = 0.01 + l * 0.04;
      b.add(icicle, 'ice', xf(x, y - l / 2, z + (q() - 0.5) * 0.04, 0, q() * 6, 0, r / 0.02, l, r / 0.02), 0.9 + q() * 0.2); } }
  /* a wooden barrack hut on blocks, door on +Z, windows; lit: list of lit window indices. Rebuilt in December 2026,
     when it looked like a clean new shed: weathered siding with its paint flaking off (siding in tex.js) over a sill beam,
     corner boards and a fascia; boards gone here and there with the dark inside showing, one hanging off a nail, a patch
     of rusty tin nailed over a hole; a roof of corrugated tin with sheets missing and the rafters showing; a stovepipe; a
     door left ajar on the dark; windows with rooms behind them (one in four boarded over), dirty runs under the sills,
     and on some huts the soot of a fire. The footprint, the collider, the lights and the shared stream's draws are as
     before; the rest takes its numbers from the hut's own stream */
  PR.hut = (b, x, z, ry, w, d, lit) => {
    w = w || 9; d = d || 5; const h = 2.7, y0 = 0.45, top = y0 + h, q = own(x, z, 0x7f4a7c15); b.at(x, 0, z, ry);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box('concrete', 0.4, 0.45, 0.4, -w / 2 + 0.4 + i * (w - 0.8) / 3, 0.22, (j ? 1 : -1) * (d / 2 - 0.3), { ch: 0.03 });
    for (let i = 0; i < Math.floor(w / 0.32); i++) rnd();      // (the old battens' draws)
    const sid = q() < 0.6 ? 'siding' : 'siding_red', winX = [-0.3 * w, 0.3 * w];
    b.box(sid, w, h, d, 0, y0 + h / 2, 0, { ch: 0.015 });
    b.box('planks_dark', w + 0.1, 0.18, d + 0.1, 0, y0 + 0.09, 0, { ch: 0.02, col: 0.5 });      // the sill beam
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box('planks_dark', 0.15, h, 0.15, sx * (w / 2 + 0.01), y0 + h / 2, sz * (d / 2 + 0.01), { ch: 0.015, col: 0.55 + q() * 0.2 });      // corner boards
    for (const s of [-1, 1]) b.box('planks_dark', w + 0.24, 0.2, 0.05, 0, top - 0.08, s * (d / 2 + 0.05), { ch: 0.01, col: 0.55 });      // the fascia under the eaves
    // boards gone (the dark inside shows through), one left hanging off a nail; not over the door or a window
    for (let i = 0, n = 3 + Math.floor(q() * 3); i < n; i++) {
      const s = q() < 0.55 ? 1 : -1, bx = (q() - 0.5) * (w - 1.2), bw = 0.16 + q() * 0.22, bh = 0.45 + q() * 1.3, by = y0 + 0.12 + q() * (h - bh - 0.3);
      if ((s > 0 && Math.abs(bx) < 1.0) || winX.some((wx) => Math.abs(bx - wx) < 0.75 && by + bh > 1.45 && by < 2.35)) continue;
      b.box('void', bw, bh, 0.02, bx, by + bh / 2, s * (d / 2 + 0.006), { ch: 0 });
      if (q() < 0.55) b.box(sid, bw * 0.95, bh * 0.85, 0.025, bx + bw * 0.55 * s, by + bh * 0.45, s * (d / 2 + 0.03), { ch: 0.004, rz: (q() - 0.5) * 0.7, col: 0.85 }); }
    { const s = q() < 0.5 ? 1 : -1, px = (q() < 0.5 ? -1 : 1) * (0.5 + q() * 0.3) * w / 2, py = y0 + 0.5 + q() * 0.6;      // tin nailed over a hole
      if (!(s > 0 && Math.abs(px) < 1.2)) b.box('tin', 1.0 + q() * 0.5, 0.7 + q() * 0.5, 0.02, px, py, s * (d / 2 + 0.02), { ch: 0, rz: (q() - 0.5) * 0.25, col: 0.9 }); }
    // the gables boarded, the roof corrugated tin on rafters, sheets missing here and there
    const rh = 1.15, pitch = Math.atan2(rh, d / 2 + 0.35), sl = hyp(d / 2 + 0.4, rh) + 0.1, nsh = Math.max(4, Math.round((w + 0.6) / 0.95));
    for (const s of [-1, 1]) b.add(MO.extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], 0.12), sid, xf(s * (w / 2 - 0.04), top, 0, 0, PI / 2, 0), 0.9);
    for (const sd of [-1, 1]) for (let i = 0; i < nsh; i++) { const sx = -(w + 0.6) / 2 + (i + 0.5) * (w + 0.6) / nsh, gone = q() < 0.1 && i > 0 && i < nsh - 1;
      const cy = top + rh / 2 + 0.02, cz = sd * (d / 2 + 0.4) / 2;
      if (gone) { b.box('void', (w + 0.6) / nsh, 0.02, sl * 0.8, sx, cy - 0.06, cz, { ch: 0, rx: sd * pitch });      // the dark through the gap, and the rafters across it
        for (const o of [-0.3, 0.3]) b.box('planks_dark', 0.07, 0.1, sl * 0.95, sx + o, cy - 0.02, cz, { ch: 0, rx: sd * pitch, col: 0.5 }); continue; }
      b.box(q() < 0.8 ? 'tin' : 'tin_red', (w + 0.6) / nsh + 0.06, 0.035, sl, sx, cy + (i & 1) * 0.012, cz, { ch: 0, rx: sd * pitch + (q() - 0.5) * 0.03, rz: (q() - 0.5) * 0.04, col: 0.8 + q() * 0.35 }); }
    b.box('tin', w + 0.7, 0.1, 0.24, 0, top + rh + 0.04, 0, { ch: 0.02, col: 0.7 });      // the ridge
    if (PR.winter) for (const sd of [-1, 1]) icicles(b, q, w + 0.5, top - 0.02, sd * (d / 2 + 0.38));      // in winter, icicles along the eaves
    // a stovepipe through the roof, soot on the tin round it
    { const px = w / 2 - 0.9; b.cyl('steel_dark', 0.075, 0.075, 1.7, px, top + rh * 0.55 + 0.6, -0.5, { seg: 8 }); b.cyl('steel_dark', 0.14, 0.09, 0.12, px, top + rh * 0.55 + 1.5, -0.5, { seg: 8 });
      b.add(MO.decalGeo(3, 1.3, 1.3), 'decal', xf(px, top + rh * 0.55 + 0.03, -0.55, -PI / 2 + pitch, 0, 0), dsd(b, null, px, top), KEEP); }
    // the door, ajar on the dark inside; its steps
    b.box('void', 1.0, 2.0, 0.02, 0, 1.45, d / 2 + 0.008, { ch: 0 });
    { const a = 0.35 + q() * 0.6; b.box('planks', 1.0, 2.0, 0.06, -0.5 + Math.cos(a) * 0.5, 1.45, d / 2 + 0.03 + Math.sin(a) * 0.5, { ch: 0.01, ry: -a, col: 0.7 }); }
    b.box('planks_dark', 1.4, 0.18, 0.9, 0, 0.36, d / 2 + 0.45, { ch: 0.02 }); b.box('planks_dark', 1.4, 0.18, 0.5, 0, 0.14, d / 2 + 1.05, { ch: 0.02 });
    // windows: a room behind each (tex.js), a frame round it, its sill, dirty runs under it; one in four boarded over
    let k = 0; for (const s of [-1, 1]) for (const fx of [-0.3, 0.3]) { const lt = (lit || []).indexOf(k++) >= 0, wx = fx * w, wz = s * (d / 2 + 0.012), r = s > 0 ? 0 : PI;
      b.add(MO.paneGeo(0.9, 0.7, lt), 'window', xf(wx, 1.9, wz, 0, r, 0), 1, KEEP);
      for (const yy of [-0.38, 0.38]) b.box('planks_dark', 1.02, 0.07, 0.07, wx, 1.9 + yy, wz + s * 0.02, { ch: 0.008, col: 0.55 });
      for (const xx of [-0.48, 0.48]) b.box('planks_dark', 0.07, 0.83, 0.07, wx + xx, 1.9, wz + s * 0.02, { ch: 0.008, col: 0.55 });
      b.box('planks_dark', 0.04, 0.7, 0.04, wx, 1.9, wz + s * 0.02, { ch: 0, col: 0.5 }); b.box('planks', 1.05, 0.08, 0.1, wx, 1.52, s * (d / 2 + 0.03), { ch: 0.01 });
      if (!lt && q() < 0.25) for (const yy of [-0.18, 0.15]) b.box('planks', 1.1, 0.14, 0.03, wx, 1.9 + yy, wz + s * 0.05, { ch: 0.006, rz: (q() - 0.5) * 0.4, col: 0.7 });
      if (q() < 0.75) b.add(MO.decalGeo(2, 1.0, 0.85), 'decal', xf(wx, 1.06, s * (d / 2 + 0.035), 0, r, 0), dsd(b, null, wx, s), KEEP);
      if (lt) { const p = new THREE.Vector3(wx, 1.9, s * (d / 2 + 1)).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.55, 0.22], i: 0.9, d: 7 }); } }
    if (q() < 0.4) { const s = q() < 0.5 ? 1 : -1; b.add(MO.decalGeo(0, 2.0, 2.8), 'decal', xf(winX[q() < 0.5 ? 0 : 1], 2.6, s * (d / 2 + 0.04), 0, s > 0 ? 0 : PI, 0), dsd(b, null, s, 4), KEEP); }      // a fire inside once: soot up the wall
    b.col(0, (0.45 + h + 1.2) / 2, 0, w, 0.45 + h + 1.2, d, 'wood'); wearBox(b, -w / 2, -d / 2, w / 2, d / 2, top, 0.75 + 0.25 * q(), q() < 0.3 ? 0.35 : 0, q()); b.at();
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
    PR.dry.push({ minX: Math.min(c0.x, c1.x), maxX: Math.max(c0.x, c1.x), minZ: Math.min(c0.z, c1.z), maxZ: Math.max(c0.z, c1.z), maxY: H, y: H });
    if (PR.winter) { const q = own(x, z, 0x3c6ef372); for (const sd of [-1, 1]) icicles(b, q, W + 0.4, H - 0.04, sd * (D / 2 + 0.29)); }      // (icicles along the roof's edge in winter)
    wearBox(b, -W / 2, -D / 2, W / 2, D / 2, H, 0.75, 0.1, 0.53); b.at(); return { light: light };
  };
  /* a floodlight on a pole aimed at the ground; returns its light entry so the generator can switch it off */
  PR.flood = (b, x, z, ry, h) => {
    h = h || 6; b.cyl('planks_dark', 0.09, 0.13, h, x, h / 2, z, { seg: 8, col: 0.7 }); const ox = Math.sin(ry) * 0.45, oz = Math.cos(ry) * 0.45;
    b.box('steel_dark', 0.06, 0.06, 0.55, x + ox / 2, h - 0.1, z + oz / 2, { ry: ry, ch: 0.01 });
    b.add(MO.lathe([[0, 0.2], [0.12, 0.2], [0.22, 0.02], [0.24, -0.02], [0.2, -0.02], [0.1, 0.16], [0, 0.16]], 12), 'paint_grey', xf(x + ox, h - 0.25, z + oz, 0.5 * Math.cos(ry), 0, -0.5 * Math.sin(ry)));
    const q = { x: x + ox * 2.2, y: h - 0.6, z: z + oz * 2.2, c: [1, 0.85, 0.6], i: PR.winter ? 3.4 : 5.5, d: 22, grid: true, gx: x + ox, gy: h - 0.3, gz: z + oz }; PR.lights.push(q);      // (dimmer over snow, which gives so much of it back: second pass)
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
    PR.wear.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, wear: 1, burnt: 0.7, top: 0, seed: own(x0, z0)() });      // (shelled and burnt out: tex.js)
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

  // ---- mission 4: the rail yard
  PR.RAIL = 0.26;      // the top of a rail above the ground
  /* a straight track from (x0, z0) to (x1, z1): a ballast bed half sunk in the ground, sleepers every 0.68 m and two rails
     at standard gauge (1.435 m). No collider: all of it is lower than a step. */
  PR.track = (b, x0, z0, x1, z1) => {
    const len = hyp(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len, a = Math.atan2(dx, dz);
    for (let s = 0; s < len - 0.05; s += 20) { const l = Math.min(20, len - s), cx = x0 + dx * (s + l / 2), cz = z0 + dz * (s + l / 2);
      b.box('stone', 3.4, 0.12, l, cx, 0, cz, { ry: a, ch: 0.05, uv: 2.5, col: 0.4 });
      for (const k of [-0.72, 0.72]) { const rx = cx + dz * k, rz = cz - dx * k;
        b.box('steel', 0.07, 0.12, l - 0.02, rx, PR.RAIL - 0.06, rz, { ry: a, ch: 0.012 }); b.box('steel_dark', 0.15, 0.03, l - 0.02, rx, 0.155, rz, { ry: a, ch: 0 }); } }
    for (let s = 0.34; s < len; s += 0.68) b.box('planks_dark', 2.6, 0.1, 0.24, x0 + dx * s, 0.1, z0 + dz * s, { ry: a + jit(0.04), ch: 0, col: 0.4 + rnd() * 0.25 });
  };
  const WR = 0.46, AY = PR.RAIL + WR;      // a wagon's wheel radius; its axle height
  /* the running gear every wagon shares, in the frame b.at set (the wagon's length along local x, centred): its axles
     (at axles, else two at half the wheelbase wb either side), each with wheels, axle boxes and leaf springs; the
     solebars; and at each end a headstock with two buffers and a coupling hook. len: over the headstocks */
  function gear(b, len, wb, axles) {
    const sg = LOW ? 12 : 18;
    for (const ax of axles || [-wb / 2, wb / 2]) {
      b.cyl('steel_dark', 0.065, 0.065, 1.66, ax, AY, 0, { rx: PI / 2, seg: 6 });
      for (const s of [-1, 1]) {
        b.cyl('steel_dark', WR, WR, 0.13, ax, AY, s * 0.75, { rx: PI / 2, seg: sg, col: 1.2 });
        if (!LOW) b.cyl('steel', WR + 0.03, WR + 0.03, 0.03, ax, AY, s * 0.67, { rx: PI / 2, seg: sg, col: 0.6 });      // the flange, inside (hidden behind the wheel on Low)
        b.box('steel_dark', 0.34, 0.36, 0.2, ax, AY + 0.05, s * 0.97, { ch: 0.03, col: 1.3 });                 // axle box
        b.box('steel_dark', 1.6, 0.1, 0.11, ax, AY + 0.33, s * 0.97, { ch: 0.02, col: 1.1 });                  // leaf spring
        for (const k of [-1, 1]) b.box('steel_dark', 0.06, 0.3, 0.06, ax + k * 0.78, AY + 0.24, s * 0.97, { ch: 0 }); } }
    for (const s of [-1, 1]) {
      b.box('steel_dark', len, 0.3, 0.1, 0, 1.15, s * 0.97, { ch: 0.015 });                                    // solebars
      b.box('paint_red', 0.18, 0.36, 2.72, s * len / 2, 1.12, 0, { ch: 0.02, col: 0.75 });                     // headstocks
      for (const t of [-1, 1]) { b.cyl('steel_dark', 0.085, 0.11, 0.42, s * (len / 2 + 0.2), 1.08, t * 0.875, { rz: PI / 2, seg: 10 });
        b.cyl('steel', 0.21, 0.21, 0.05, s * (len / 2 + 0.43), 1.08, t * 0.875, { rz: PI / 2, seg: 14, col: 0.7 }); }      // buffers
      b.box('steel_dark', 0.38, 0.07, 0.08, s * (len / 2 + 0.17), 1.08, 0, { ch: 0 }); }                       // coupling hook
  }
  PR.WAGON = { box: 9.54, tank: 8.74, open: 8.94, flat: 9.74 };      // length over the buffers of each kind (for laying out a rake)
  /* a covered goods wagon on a track along X, centred at x, z: red-brown boards on a steel frame, a shallow curved roof,
     a sliding door in each side (o.open: how far the +z one stands open, 0 to 1). 4 m to the top of the roof; the
     collider is the whole wagon. */
  PR.boxcar = (b, x, z, o) => {
    o = o || {}; const L = 8.6, W = 2.76, H = 2.25, y0 = 1.3, mat = o.mat || 'wagon_red', op = o.open || 0, R = 2.6, hw = Math.asin((W / 2 + 0.06) / R), c = 0.8 + rnd() * 0.35;
    b.at(x, 0, z, o.ry || 0); gear(b, L, 4.5);
    b.box('planks_dark', L, 0.09, W + 0.04, 0, y0 - 0.03, 0, { ch: 0.01, col: 0.6 });
    b.box(mat, L - 0.12, H, W, 0, y0 + H / 2, 0, { ch: 0.025, col: c });
    for (let i = 0; i <= 6; i++) { const px = -L / 2 + 0.12 + i * (L - 0.24) / 6; if (Math.abs(px) < 1.2) continue;
      for (const s of [-1, 1]) b.box('steel_dark', 0.08, H - 0.04, 0.05, px, y0 + H / 2, s * (W / 2 + 0.02), { ch: 0 }); }
    for (const s of [-1, 1]) { const d = s > 0 ? op : 0;
      if (d > 0.05) b.box('void', 1.95 * d, H - 0.22, 0.02, -0.97 + 0.97 * d, y0 + H / 2 - 0.05, s * (W / 2 + 0.01), { ch: 0 });      // the dark inside, where the door has slid away
      b.box(mat, 2.0, H - 0.1, 0.07, 1.9 * d, y0 + H / 2 - 0.03, s * (W / 2 + 0.065), { ch: 0.02, col: c * 0.88 });
      for (const k of [-0.68, 0, 0.68]) b.box('steel_dark', 0.06, H - 0.16, 0.03, 1.9 * d + k, y0 + H / 2 - 0.03, s * (W / 2 + 0.11), { ch: 0 });
      b.box('steel_dark', 4.4, 0.07, 0.07, 0.95, y0 + H - 0.02, s * (W / 2 + 0.11), { ch: 0 }); b.box('steel_dark', 4.4, 0.05, 0.06, 0.95, y0 + 0.08, s * (W / 2 + 0.1), { ch: 0 });
      b.box('paint_grey', 0.55, 0.34, 0.02, -2.85, y0 + 0.8, s * (W / 2 + 0.035), { ch: 0, col: 1.5 }); }      // the label board
    const arc = []; for (let i = 0; i <= 8; i++) { const t = -hw + i / 8 * 2 * hw; arc.push([R * Math.sin(t), R * Math.cos(t) - R * Math.cos(hw)]); }
    for (const s of [-1, 1]) b.add(MO.extrude(arc, 0.06), mat, xf(s * (L / 2 - 0.09), y0 + H, 0, 0, PI / 2, 0), c);      // the ends follow the roof's curve
    b.add(new THREE.CylinderGeometry(R, R, L + 0.14, LOW ? 10 : 16, 1, true, PI / 2 - hw, 2 * hw), 'paint_dark', xf(0, y0 + H - R * Math.cos(hw) + 0.02, 0, 0, 0, PI / 2), 0.8);
    b.col(0, (y0 + H + 0.45) / 2, 0, L + 1.0, y0 + H + 0.45, W + 0.22, 'wood');
    b.at();
  };
  /* a tank wagon: a black barrel on saddles with dished ends, two bands, a dome with its lid, handrails along the top and a
     ladder up the +z side. o.hut: a brakeman's hut at the -x end. o.noCol leaves the collider out (for a tank wagon drawn
     apart from the map, whose collider the map adds: see tankerBox). */
  PR.tanker = (b, x, z, o) => {
    o = o || {}; const L = 7.8, R = 1.06, cy = 1.45 + R, TL = L - (o.hut ? 2.2 : 1.0), tx = o.hut ? 0.6 : 0, mat = o.mat || 'paint_dark', sg = LOW ? 14 : 22, c = o.col || 1;
    b.at(x, 0, z, o.ry || 0); gear(b, L, 4.0);
    b.box('steel_dark', L - 0.3, 0.1, 2.0, 0, 1.34, 0, { ch: 0.01 });
    for (const sx of [-1.7, 1.7]) b.box('steel_dark', 0.32, 0.4, 1.9, sx * (TL / 6) + tx, 1.55, 0, { ch: 0.03 });
    b.cyl(mat, R, R, TL, tx, cy, 0, { rz: PI / 2, seg: sg, col: c });
    const cap = new THREE.SphereGeometry(R, sg, 5, 0, PI * 2, 0, PI / 2);
    for (const s of [-1, 1]) b.add(cap, mat, xf(tx + s * TL / 2, cy, 0, 0, 0, -s * PI / 2, 1, 0.24, 1), c);      // dished ends
    for (const bx of [-0.22, 0.22]) b.add(new THREE.TorusGeometry(R + 0.01, 0.028, 4, sg), 'steel_dark', xf(tx + bx * TL, cy, 0, 0, PI / 2, 0));      // bands
    b.cyl(mat, 0.42, 0.44, 0.42, tx, cy + R + 0.08, 0, { seg: 14, col: c }); b.cyl('steel_dark', 0.47, 0.47, 0.07, tx, cy + R + 0.3, 0, { seg: 14 });      // dome, lid
    b.cyl('steel_dark', 0.07, 0.07, 0.5, tx, cy - R - 0.15, 0, { seg: 8 }); b.box('steel_dark', 0.06, 0.06, 0.7, tx, cy - R - 0.38, 0, { ch: 0 });      // outlet, valve bar
    for (const s of [-1, 1]) { b.cyl('steel_dark', 0.018, 0.018, TL - 0.6, tx, cy + R * 0.8, s * R * 0.66, { rz: PI / 2, seg: 4 });
      for (const k of [-1, 0, 1]) b.cyl('steel_dark', 0.016, 0.016, 0.24, tx + k * (TL / 2 - 0.4), cy + R * 0.72, s * R * 0.66, { seg: 4 }); }
    for (const k of [-0.22, 0.22]) b.box('steel_dark', 0.04, cy - 1.0, 0.04, tx + k, (1.4 + cy + 0.4) / 2, R + 0.13, { ch: 0 });      // ladder
    for (let i = 0; i < 4; i++) b.box('steel_dark', 0.44, 0.03, 0.03, tx, 1.6 + i * 0.36, R + 0.13, { ch: 0 });
    if (o.hut) { const hx = -L / 2 + 0.75;
      b.box('planks_dark', 1.3, 2.2, 2.5, hx, 2.5, 0, { ch: 0.03, col: 0.75 }); b.box('paint_dark', 1.45, 0.08, 2.7, hx, 3.62, 0, { ch: 0.02 });
      for (const s of [-1, 1]) b.box('void', 0.5, 0.45, 0.02, hx, 2.95, s * 1.26, { ch: 0 });
      b.box('void', 0.02, 0.45, 0.7, hx - 0.66, 2.95, 0, { ch: 0 }); }
    if (!o.noCol) PR.tankerBox(b, 0, 0);
    b.at();
  };
  PR.tankerBox = (b, x, z) => b.col(x, 1.95, z, 8.8, 3.9, 2.7, 'metal');      // a tank wagon's collider
  /* an open wagon: plank sides 1.25 m high on a steel frame; o.load 'coal' heaps coal above the sides */
  PR.openWagon = (b, x, z, o) => {
    o = o || {}; const L = 8.0, W = 2.7, y0 = 1.3, H = 1.25, c = 0.75 + rnd() * 0.4;
    b.at(x, 0, z, o.ry || 0); gear(b, L, 4.2);
    b.box('planks_dark', L, 0.09, W, 0, y0 - 0.03, 0, { ch: 0.01, col: 0.5 });
    for (const s of [-1, 1]) { b.box(o.mat || 'planks', L - 0.1, H, 0.09, 0, y0 + H / 2, s * (W / 2 - 0.05), { ch: 0.012, col: 0.6 * c }); b.box(o.mat || 'planks', 0.09, H, W - 0.1, s * (L / 2 - 0.1), y0 + H / 2, 0, { ch: 0.012, col: 0.55 * c });
      for (let i = 0; i <= 5; i++) b.box('steel_dark', 0.07, H + 0.04, 0.04, -L / 2 + 0.2 + i * (L - 0.4) / 5, y0 + H / 2, s * (W / 2 + 0.01), { ch: 0 }); }
    if (o.load === 'coal') for (let i = 0; i < 6; i++) b.blob('coal', 0.95 + rnd() * 0.25, -L / 2 + 0.9 + i * (L - 1.8) / 5 + jit(0.3), y0 + H - 0.4, jit(0.35), { i: i, sy: 0.55, col: 0.8 + rnd() * 0.4 });
    b.col(0, (y0 + H + 0.1) / 2, 0, L + 1.0, y0 + H + 0.1, W + 0.1, 'wood');
    b.at();
  };
  /* a flat wagon with stakes and o.load: 'tarp' (something big under a tarpaulin), 'crates' or 'rails' */
  PR.flatWagon = (b, x, z, o) => {
    o = o || {}; const L = 8.8, W = 2.7, y0 = 1.3; let top = y0 + 0.1;
    b.at(x, 0, z, o.ry || 0); gear(b, L, 5.0);
    b.box('planks', L, 0.1, W, 0, y0, 0, { ch: 0.012, col: 0.5 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box('steel_dark', 0.07, 0.9, 0.07, -L / 2 + 0.6 + i * (L - 1.2) / 3, y0 + 0.45, s * (W / 2 - 0.02), { ch: 0 });
    if (o.load === 'tarp') { b.add(MO.chamferBox(L - 1.4, 1.7, W - 0.3, 0.42), 'canvas_dark', xf(0, y0 + 0.92, 0), 0.85 + rnd() * 0.3); top = y0 + 1.8;
      for (const k of [-2.6, 0, 2.6]) b.add(MO.tube([[k, y0 + 0.1, -W / 2 + 0.1], [k, y0 + 1.45, -W / 2 + 0.16], [k + 0.05, y0 + 1.79, 0], [k, y0 + 1.45, W / 2 - 0.16], [k, y0 + 0.1, W / 2 - 0.1]], 0.02, 4), 'burlap', null, 0.6); }
    else if (o.load === 'crates') { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) PR.crate(b, -2.7 + i * 2.7, y0 + 0.05, -0.62 + j * 1.24, jit(0.1), 1.05, 'paint_olive'); top = y0 + 0.7; }
    else if (o.load === 'rails') { for (let i = 0; i < 8; i++) b.box('steel', L - 0.4, 0.12, 0.12, 0, y0 + 0.11 + (i >> 2) * 0.13, -0.6 + (i & 3) * 0.4, { ch: 0.01, col: 0.6 }); top = y0 + 0.4; }
    b.col(0, top / 2, 0, L + 1.0, top, W + 0.1, 'wood');
    b.at();
  };
  /* a rake of wagons along a track at z, from x0 eastward: kinds is a string, one letter a wagon (b covered, t tank, o
     open with coal, e empty open, f tarpaulin flat, c crate flat, r rail flat). Returns where the rake ends. */
  PR.rake = (b, x0, z, kinds) => {
    let x = x0;
    for (const k of kinds) { const L = k === 'b' ? PR.WAGON.box : k === 't' ? PR.WAGON.tank : k === 'o' || k === 'e' ? PR.WAGON.open : PR.WAGON.flat, cx = x + L / 2;
      if (k === 'b') PR.boxcar(b, cx, z, { open: rnd() < 0.2 ? 0.3 + rnd() * 0.6 : 0, ry: rnd() < 0.5 ? PI : 0 });
      else if (k === 't') PR.tanker(b, cx, z, { ry: rnd() < 0.5 ? PI : 0, mat: rnd() < 0.4 ? 'tank_grey' : 'loco_black' });
      else if (k === 'o' || k === 'e') PR.openWagon(b, cx, z, { load: k === 'o' ? 'coal' : '', ry: rnd() < 0.5 ? PI : 0 });
      else PR.flatWagon(b, cx, z, { load: k === 'f' ? 'tarp' : k === 'c' ? 'crates' : 'rails' });
      x += L; }
    return x;
  };
  /* a steam locomotive and its tender on a track along X, the engine's front toward +x (o.ry: PI turns it round), the
     middle of the engine at x, z: a boiler with a smokebox, chimney, two domes and smoke deflectors; four coupled axles
     of red driving wheels with their rods; a pony truck; the cylinders; a cab whose fire door is open (o.fire: it lights
     the footplate); a tender with coal. 21 m over the buffers. Returns where the chimney top and the cylinders are, for
     the steam. */
  PR.loco = (b, x, z, o) => {
    o = o || {}; const sg = LOW ? 14 : 22, BY = 2.95, BR = 0.86, DR = 0.7, DY = PR.RAIL + DR, BL = 'loco_black', RD = 'paint_red';
    b.at(x, 0, z, o.ry || 0);
    for (const s of [-1, 1]) b.box(RD, 11.8, 0.8, 0.06, 0.25, 1.15, s * 0.6, { ch: 0.01, col: 0.8 });      // frames
    b.box(RD, 0.22, 0.5, 2.9, 6.2, 1.15, 0, { ch: 0.03 });                                                  // buffer beam, buffers
    for (const t of [-1, 1]) { b.cyl('steel_dark', 0.09, 0.12, 0.42, 6.52, 1.08, t * 0.875, { rz: PI / 2, seg: 10 }); b.cyl('steel', 0.22, 0.22, 0.05, 6.75, 1.08, t * 0.875, { rz: PI / 2, seg: 14, col: 0.7 }); }
    // the driving wheels: four coupled axles, red centres in steel tyres, each with a counterweight and a crank pin
    const AXL = [-2.4, -0.8, 0.8, 2.4], CR = 0.3, CA = 0.5, pxo = CR * Math.cos(CA), py = DY + CR * Math.sin(CA);
    for (const ax of AXL) { b.cyl('steel_dark', 0.08, 0.08, 1.7, ax, DY, 0, { rx: PI / 2, seg: 6 });
      for (const s of [-1, 1]) {
        b.cyl('steel_dark', DR, DR, 0.13, ax, DY, s * 0.75, { rx: PI / 2, seg: sg, col: 1.15 });
        b.cyl(RD, DR - 0.09, DR - 0.09, 0.14, ax, DY, s * 0.75, { rx: PI / 2, seg: sg, col: 0.8 });
        b.cyl(RD, 0.15, 0.15, 0.2, ax, DY, s * 0.78, { rx: PI / 2, seg: 10, col: 0.9 });
        b.box(RD, 0.62, 0.22, 0.05, ax - 0.36 * Math.cos(CA), DY - 0.36 * Math.sin(CA), s * 0.83, { rz: CA + PI / 2, ch: 0.02, col: 0.75 });      // counterweight
        b.cyl('steel', 0.05, 0.05, 0.14, ax + pxo, py, s * 0.86, { rx: PI / 2, seg: 6, col: 0.8 }); } }
    for (const s of [-1, 1]) {
      b.box('steel', 4.95, 0.1, 0.05, pxo, py, s * 0.91, { ch: 0.02, col: 0.7 });                                // coupling rod
      b.cyl(BL, 0.34, 0.34, 0.95, 4.15, 1.2, s * 1.08, { rz: PI / 2, seg: 14 });                                  // cylinder, its covers, the valve chest
      for (const cx of [3.65, 4.65]) b.cyl('steel_dark', 0.36, 0.36, 0.06, cx, 1.2, s * 1.08, { rz: PI / 2, seg: 14 });
      b.box(BL, 0.85, 0.34, 0.42, 4.15, 1.7, s * 1.02, { ch: 0.04 });
      for (const y of [1.08, 1.32]) b.box('steel', 1.0, 0.05, 0.06, 3.15, y, s * 1.0, { ch: 0, col: 0.8 });      // slide bars, crosshead
      b.box('steel_dark', 0.22, 0.28, 0.12, 3.0, 1.2, s * 1.0, { ch: 0.02 });
      const mx0 = 3.0, my0 = 1.2, mx1 = 0.8 + pxo, ml = hyp(mx1 - mx0, py - my0);                               // the main rod, to the third axle
      b.box('steel', ml, 0.11, 0.05, (mx0 + mx1) / 2, (my0 + py) / 2, s * 0.96, { rz: Math.atan2(py - my0, mx1 - mx0), ch: 0.02, col: 0.75 });
      b.cyl('steel_dark', 0.43, 0.43, 0.12, 5.2, PR.RAIL + 0.43, s * 0.75, { rx: PI / 2, seg: sg });              // pony truck
      b.box('steel_dark', 8.9, 0.05, 0.42, 1.3, 1.98, s * 1.27, { ch: 0.01 }); b.box(BL, 8.9, 0.22, 0.04, 1.3, 1.86, s * 1.47, { ch: 0.01, col: 0.9 });      // running board, valance
      b.cyl('steel', 0.016, 0.016, 6.6, 1.6, BY + 0.25, s * (BR + 0.1), { rz: PI / 2, seg: 4, col: 0.7 });         // handrail
      b.box(BL, 1.7, 1.75, 0.04, 5.25, 3.05, s * 1.3, { ch: 0.01 }); }                                            // smoke deflector
    // boiler and its bands, smokebox and its door, chimney, domes, safety valves
    b.cyl(BL, BR, BR, 7.0, 1.1, BY, 0, { rz: PI / 2, seg: sg });
    for (const bx of [-1.6, 0.2, 2.0, 3.8]) b.add(new THREE.TorusGeometry(BR + 0.008, 0.02, 4, sg), 'steel', xf(bx, BY, 0, 0, PI / 2, 0), 0.7);
    b.cyl('steel_dark', BR + 0.04, BR + 0.04, 1.4, 5.3, BY, 0, { rz: PI / 2, seg: sg, col: 0.9 });
    b.add(new THREE.SphereGeometry(BR - 0.06, sg, 5, 0, PI * 2, 0, PI / 2), 'steel_dark', xf(6.0, BY, 0, 0, 0, -PI / 2, 1, 0.16, 1), 0.85);
    b.box('steel', 0.06, 0.06, 0.8, 6.14, BY, 0, { ch: 0, col: 0.8 });
    b.cyl('steel_dark', 0.25, 0.3, 0.75, 5.35, BY + BR + 0.3, 0, { seg: 14 }); b.cyl('steel_dark', 0.31, 0.31, 0.06, 5.35, BY + BR + 0.67, 0, { seg: 14 });
    for (const [dx, r, hh] of [[1.7, 0.42, 0.5], [-0.3, 0.36, 0.42]]) { b.cyl(BL, r, r + 0.04, hh, dx, BY + BR + 0.08, 0, { seg: 14 });
      b.add(new THREE.SphereGeometry(r, 14, 4, 0, PI * 2, 0, PI / 2), BL, xf(dx, BY + BR + 0.08 + hh / 2, 0, 0, 0, 0, 1, 0.45, 1)); }
    for (const k of [-0.12, 0.12]) b.cyl('brass', 0.05, 0.05, 0.3, -2.0, BY + BR + 0.12, k, { seg: 8 });
    // firebox and cab
    b.box(BL, 1.6, 1.85, 1.9, -3.3, 2.85, 0, { ch: 0.18 });
    const CX = -4.65;
    b.box(BL, 0.08, 2.25, 3.0, CX + 0.95, 3.07, 0, { ch: 0.02 });
    for (const k of [-1, 1]) b.cyl('glass', 0.2, 0.2, 0.02, CX + 1.0, 3.75, k * 1.05, { rz: PI / 2, seg: 12 });
    for (const s of [-1, 1]) { b.box(BL, 1.9, 1.0, 0.06, CX, 2.45, s * 1.47, { ch: 0.01 }); b.box(BL, 0.45, 1.25, 0.06, CX + 0.72, 3.55, s * 1.47, { ch: 0.01 }); b.box(BL, 0.2, 1.25, 0.06, CX - 0.85, 3.55, s * 1.47, { ch: 0.01 }); }
    const CRR = 3.2, chw = Math.asin(1.6 / CRR);
    b.add(new THREE.CylinderGeometry(CRR, CRR, 2.3, 12, 1, true, PI / 2 - chw, 2 * chw), BL, xf(CX - 0.15, 4.2 - CRR * Math.cos(chw), 0, 0, 0, PI / 2), 0.9);
    b.box('planks_dark', 1.9, 0.06, 2.9, CX, 1.98, 0, { ch: 0, col: 0.5 });
    b.box('glow_warm', 0.02, 0.3, 0.4, -4.12, 2.5, 0, { ch: 0 });                                                 // the fire door, open
    for (const t of [-1, 1]) { b.box(BL, 0.2, 0.24, 0.2, 6.28, 1.58, t * 0.9, { ch: 0.02 }); b.box('glow_warm', 0.02, 0.03, 0.12, 6.39, 1.58, t * 0.9, { ch: 0 }); }      // lamps, blacked out to a slit
    // the tender
    const TX = -10.4;
    for (const ax of [-2.7, -1.0, 1.0, 2.7]) { b.cyl('steel_dark', 0.065, 0.065, 1.66, TX + ax, PR.RAIL + 0.5, 0, { rx: PI / 2, seg: 6 });
      for (const s of [-1, 1]) { b.cyl('steel_dark', 0.5, 0.5, 0.13, TX + ax, PR.RAIL + 0.5, s * 0.75, { rx: PI / 2, seg: sg, col: 1.15 }); b.box('steel_dark', 0.34, 0.36, 0.2, TX + ax, PR.RAIL + 0.55, s * 0.97, { ch: 0.03, col: 1.3 }); } }
    for (const s of [-1, 1]) { b.box(RD, 7.9, 0.5, 0.08, TX, 1.15, s * 1.0, { ch: 0.02, col: 0.75 }); b.box('steel_dark', 7.6, 0.1, 0.12, TX, 1.32, s * 0.97, { ch: 0.01 }); }
    b.box(BL, 7.6, 2.05, 2.9, TX, 2.42, 0, { ch: 0.08 });
    for (const s of [-1, 1]) b.box(BL, 4.6, 0.55, 0.06, TX + 1.3, 3.72, s * 1.42, { ch: 0.01 });
    b.box(BL, 0.06, 0.55, 2.9, TX - 0.95, 3.72, 0, { ch: 0.01 });
    for (let i = 0; i < 5; i++) b.blob('coal', 0.92, TX + 3.1 - i * 0.92, 3.5, jit(0.3), { i: i + 2, sy: 0.5, col: 0.9 + rnd() * 0.3 });
    b.cyl('steel_dark', 0.32, 0.32, 0.2, TX - 2.6, 3.52, 0, { seg: 12 });
    b.box(RD, 0.22, 0.5, 2.9, TX - 3.95, 1.15, 0, { ch: 0.03 });
    for (const t of [-1, 1]) { b.cyl('steel_dark', 0.09, 0.12, 0.42, TX - 4.27, 1.08, t * 0.875, { rz: PI / 2, seg: 10 }); b.cyl('steel', 0.22, 0.22, 0.05, TX - 4.5, 1.08, t * 0.875, { rz: PI / 2, seg: 14, col: 0.7 }); }
    b.col(0.4, 2.3, 0, 12.8, 4.6, 3.1, 'metal'); b.col(TX, 2.0, 0, 8.4, 4.0, 3.0, 'metal');
    const fp = new THREE.Vector3(-4.5, 2.6, 0).applyMatrix4(b.base); if (o.fire) PR.lights.push({ x: fp.x, y: fp.y, z: fp.z, c: [1, 0.42, 0.12], i: 2.4, d: 8, flicker: true });
    const out = { chimney: new THREE.Vector3(5.35, BY + BR + 0.75, 0).applyMatrix4(b.base), cyl: [1, -1].map((s) => new THREE.Vector3(4.15, 0.9, s * 1.3).applyMatrix4(b.base)) };
    b.at(); return out;
  };
  /* a signal box: a stone ground floor, a timber upper floor glazed on three sides (o.lit: its lamp is on), a slate roof
     and an outside stair up the -x end. The windows face +z. */
  PR.signalBox = (b, x, z, ry, o) => {
    o = o || {}; const w = 5.2, d = 3.6, h1 = 3.0, h2 = 2.6, N = 4;
    b.at(x, 0, z, ry || 0);
    b.box('stone', w, h1, d, 0, h1 / 2, 0, { ch: 0.04 }); b.box('stone', w + 0.14, 0.4, d + 0.14, 0, 0.2, 0, { ch: 0.04, col: 0.8 });
    for (const k of [-1.5, 0, 1.5]) { b.box('void', 0.6, 0.8, 0.02, k, 1.7, d / 2 + 0.01, { ch: 0 }); for (const q of [-0.15, 0, 0.15]) b.box('steel_dark', 0.03, 0.8, 0.03, k + q, 1.7, d / 2 + 0.03, { ch: 0 }); }
    b.box('planks_dark', w + 0.3, h2, d + 0.3, 0, h1 + h2 / 2, 0, { ch: 0.03, col: 0.8 });
    for (let i = 0; i < N; i++) b.add(MO.paneGeo(w / N - 0.2, 1.3, !!(o.lit && (i === 1 || i === 2))), 'window', xf(-w / 2 + (i + 0.5) * w / N, h1 + 1.45, d / 2 + 0.16), 1, KEEP);      // (rooms behind the glass since December 2026)
    for (let i = 0; i <= N; i++) b.box('planks_dark', 0.08, 1.42, 0.06, -w / 2 + i * w / N, h1 + 1.45, d / 2 + 0.18, { ch: 0, col: 0.6 });
    for (const s of [-1, 1]) b.add(MO.paneGeo(d - 0.5, 1.3, false), 'window', xf(s * (w / 2 + 0.16), h1 + 1.45, 0, 0, s * PI / 2, 0), 1, KEEP);
    b.add(MO.extrude([[-(d + 0.3) / 2, 0], [(d + 0.3) / 2, 0], [0, 1.3]], w + 0.28), 'planks_dark', xf(0, h1 + h2 - 0.01, 0, 0, PI / 2, 0), 0.7);
    roof(b, w + 0.3, d + 0.3, h1 + h2, 1.3, 'slate', 0.35);
    const sx = -w / 2 - 0.55;      // the stair, climbing toward -z to a landing by the door
    for (let i = 0; i < 9; i++) b.box('planks_dark', 0.9, 0.06, 0.3, sx, 0.33 * (i + 1), d / 2 - 0.15 - i * 0.33, { ch: 0, col: 0.65 });
    for (const k of [-0.45, 0.45]) b.box('planks_dark', 0.06, 0.2, 4.2, sx + k, 1.55, 0.3, { rx: PI / 4, ch: 0, col: 0.5 });
    b.box('planks_dark', 1.0, 0.08, 1.0, sx, h1, -d / 2 + 0.2, { ch: 0, col: 0.6 }); b.box('planks', 0.06, 2.0, 0.9, -w / 2 - 0.17, h1 + 1.0, -d / 2 + 0.55, { ch: 0.01, col: 0.6 });
    if (o.lit) { const p = new THREE.Vector3(0, h1 + 1.4, d / 2 + 1.0).applyMatrix4(b.base); PR.lights.push({ x: p.x, y: p.y, z: p.z, c: [1, 0.6, 0.25], i: 2.0, d: 11 }); }
    b.col(0, (h1 + h2 + 0.8) / 2, 0, w + 0.3, h1 + h2 + 0.8, d + 0.3, 'stone'); b.col(sx, h1 / 2, 0, 1.0, h1, d, 'wood');
    wearBox(b, -w / 2 - 0.15, -d / 2 - 0.15, w / 2 + 0.15, d / 2 + 0.15, h1 + h2, 0.7, 0, 0.29);      // (worn: tex.js)
    b.at();
  };
  /* a water tower for the engines: a riveted tank on four steel legs with a conical roof, a ladder, and an arm with a
     leather hose that swings out over the track toward -z. You can walk under it: below the tank only the legs collide. */
  PR.waterTower = (b, x, z, ry) => {
    const H = 6.2, R = 2.5, TH = 3.0, sg = LOW ? 16 : 28, br = hyp(3.5, 2.8), ba = Math.atan2(3.5, 2.8);
    b.at(x, 0, z, ry || 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.cyl('steel_dark', 0.14, 0.17, H, sx * 1.75, H / 2, sz * 1.75, { seg: 8 }); b.box('concrete', 0.6, 0.3, 0.6, sx * 1.75, 0.15, sz * 1.75, { ch: 0.04 }); b.col(sx * 1.75, H / 2, sz * 1.75, 0.4, H, 0.4, 'metal'); }
    for (const s of [-1, 1]) for (const y of [1.6, 4.4]) for (const k of [-1, 1]) {      // crossed bracing on every side, two tiers
      b.box('steel_dark', 0.05, br, 0.05, s * 1.75, y, 0, { rx: k * ba, ch: 0 }); b.box('steel_dark', 0.05, br, 0.05, 0, y, s * 1.75, { rz: k * ba, ch: 0 }); }
    for (const s of [-1, 1]) { b.box('steel_dark', 3.6, 0.16, 0.12, 0, H - 0.1, s * 1.75, { ch: 0.01 }); b.box('steel_dark', 0.12, 0.16, 3.6, s * 1.75, H - 0.1, 0, { ch: 0.01 }); }
    b.cyl('paint_dark', R, R, TH, 0, H + TH / 2, 0, { seg: sg, col: 1.2 }); b.cyl('steel_dark', R + 0.06, R + 0.06, 0.12, 0, H + 0.06, 0, { seg: sg });
    for (const y of [H + 1.0, H + 2.0, H + TH - 0.05]) b.add(new THREE.TorusGeometry(R + 0.006, 0.022, 4, sg), 'steel_dark', xf(0, y, 0, PI / 2, 0, 0));
    b.add(new THREE.ConeGeometry(R + 0.2, 1.1, sg, 1, true), 'paint_dark', xf(0, H + TH + 0.55, 0), 0.75); b.sph('steel_dark', 0.12, 0, H + TH + 1.12, 0, { seg: 8, seg2: 6 });
    for (const k of [-0.22, 0.22]) b.box('steel_dark', 0.04, H + TH, 0.04, k, (H + TH) / 2, R + 0.16, { ch: 0 });      // ladder
    for (let y = 0.35; y < H + TH; y += 0.32) b.box('steel_dark', 0.44, 0.03, 0.03, 0, y, R + 0.16, { ch: 0 });
    b.cyl('steel_dark', 0.16, 0.16, 1.2, 0, H - 0.6, -R + 0.5, { seg: 8 }); b.cyl('steel_dark', 0.14, 0.14, 3.2, 0, H - 1.2, -R - 1.0, { rx: PI / 2, seg: 8 });      // the arm and its hose
    b.cyl('rubber', 0.12, 0.1, 1.6, 0, H - 2.0, -R - 2.5, { seg: 8 });
    b.col(0, H + TH / 2, 0, 2 * R, TH, 2 * R, 'metal');
    b.at();
  };
  /* an engine shed you can fight through: a long hall of stone walls h high, from x0, z0 to x1, z1, under a slate roof with
     a vent along the ridge, open inside to the roof trusses. open: its openings, [side, centre, width, height], side 'n'
     (-z), 's' (+z), 'w' (-x) or 'e' (+x), centre in world metres along that wall; a doorway the path grid must get
     through is at least 2 m wide with its centre on a whole metre. Windows high in the long walls; lamps: [x, z] where a
     lamp hangs inside. */
  PR.shed = (b, x0, z0, x1, z1, h, open, lamps) => {
    const T = 0.5, W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rh = D * 0.3;
    const run = (ax, c, a0, a1, holes) => {
      const part = (u0, u1, y0, y1, col) => { if (u1 - u0 < 0.02 || y1 - y0 < 0.02) return; const m = (u0 + u1) / 2, l = u1 - u0, cy = (y0 + y1) / 2, hh = y1 - y0;
        if (ax === 'x') { b.box('stone', l, hh, T, m, cy, c, { ch: 0.02, col: col }); b.col(m, cy, c, l, hh, T, 'stone'); } else { b.box('stone', T, hh, l, c, cy, m, { ch: 0.02, col: col }); b.col(c, cy, m, T, hh, l, 'stone'); } };
      let at = a0;
      for (const g of holes.slice().sort((p, q) => p[0] - q[0])) { const g0 = g[0] - g[1] / 2, g1 = g[0] + g[1] / 2; part(at, g0, 0, h); part(g0, g1, g[2], h, 0.9); at = g1;
        if (ax === 'x') b.box('stone', g[1] + 0.5, 0.3, T + 0.12, g[0], g[2] + 0.15, c, { ch: 0.03, col: 1.2 }); else b.box('stone', T + 0.12, 0.3, g[1] + 0.5, c, g[2] + 0.15, g[0], { ch: 0.03, col: 1.2 }); }      // lintel
      part(at, a1, 0, h); };
    const side = (k) => open.filter((q) => q[0] === k).map((q) => q.slice(1)), near = (k, a) => side(k).some((q) => Math.abs(q[0] - a) < q[1] / 2 + 1.6);
    run('x', z0 + T / 2, x0, x1, side('n')); run('x', z1 - T / 2, x0, x1, side('s'));
    run('z', x0 + T / 2, z0 + T, z1 - T, side('w')); run('z', x1 - T / 2, z0 + T, z1 - T, side('e'));
    for (let px = x0 + 2.25; px < x1 - 1; px += 4.5) for (const s of [-1, 1]) { const wz = s < 0 ? z0 : z1;      // pilasters outside; tall windows between them, glazed both faces
      b.box('stone', 0.6, h, 0.2, px, h / 2, wz + s * 0.1, { ch: 0.03, col: 0.82 });
      if (px + 2.25 < x1 - 1 && !near(s < 0 ? 'n' : 's', px + 2.25)) for (const f of [s * 0.02, -s * (T + 0.02)]) {
        b.box('glass', 2.4, 2.4, 0.03, px + 2.25, h - 2.1, wz + f, { ch: 0 });
        for (const k of [-0.6, 0, 0.6]) b.box('steel_dark', 0.05, 2.4, 0.05, px + 2.25 + k, h - 2.1, wz + f, { ch: 0 });
        b.box('steel_dark', 2.4, 0.05, 0.05, px + 2.25, h - 2.1, wz + f, { ch: 0 }); } }
    b.box('concrete_in', W - 2 * T, 0.04, D - 2 * T, cx, 0.02, cz, { ch: 0, col: 0.55 });      // the floor (dry: it is under a roof)
    b.at(cx, 0, cz, 0);
    for (let px = -W / 2 + 4.5; px < W / 2 - 1; px += 4.5) { b.box('steel_dark', 0.14, 0.24, D - 0.4, px, h - 0.12, 0, { ch: 0.01 });      // roof trusses
      for (const s of [-1, 1]) b.box('steel_dark', 0.1, 0.14, hyp(D / 2, rh) - 0.3, px, h + rh / 2 - 0.1, s * D / 4, { rx: s * Math.atan2(rh, D / 2), ch: 0 }); }
    for (const s of [-1, 1]) b.add(MO.extrude([[-D / 2, 0], [D / 2, 0], [0, rh]], T), 'stone', xf(s * (W / 2 - T / 2), h - 0.01, 0, 0, PI / 2, 0), 0.9);      // gable ends
    roof(b, W, D, h, rh, 'slate', 0.4);
    b.box('slate', W - 4, 0.6, 1.4, 0, h + rh + 0.42, 0, { ch: 0.04, col: 0.8 }); b.box('void', W - 4.4, 0.36, 1.5, 0, h + rh + 0.3, 0, { ch: 0 });      // the smoke vent
    b.at();
    for (const q of lamps || []) { b.cyl('steel_dark', 0.008, 0.008, 1.5, q[0], h - 0.75, q[1], { seg: 4 }); b.cyl('paint_dark', 0.22, 0.05, 0.14, q[0], h - 1.5, q[1], { seg: 10 }); b.sph('glow_warm', 0.06, q[0], h - 1.58, q[1], { seg: 6, seg2: 4 });
      PR.lights.push({ x: q[0], y: h - 1.8, z: q[1], c: [1, 0.55, 0.2], i: 2.4, d: 12 }); }
    b.col(cx, h + rh * 0.3, cz, W, rh * 0.6, D, 'stone');      // the roof stops bullets
    PR.wear.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, wear: 0.85, burnt: 0.3, top: h, seed: 0.71 });      // (worn, and black with the engines' smoke: tex.js)
    PR.dry.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, maxY: h + rh, y: h });
  };
  /* the end of a track: a timber beam with two buffers on posts, braced back to the rails. Faces +x. */
  PR.bufferStop = (b, x, z, ry) => {
    b.at(x, 0, z, ry || 0);
    for (const s of [-1, 1]) { b.box('steel_dark', 0.25, 1.2, 0.25, 0, 0.6, s * 0.72, { ch: 0.02 }); b.box('steel_dark', 1.7, 0.16, 0.12, -0.72, 0.6, s * 0.72, { rz: 0.62, ch: 0.01 }); }
    b.box('paint_red', 0.35, 0.5, 2.6, 0.12, 1.08, 0, { ch: 0.03 });
    for (const t of [-1, 1]) { b.cyl('steel_dark', 0.1, 0.12, 0.35, 0.45, 1.08, t * 0.875, { rz: PI / 2, seg: 10 }); b.cyl('steel', 0.21, 0.21, 0.05, 0.64, 1.08, t * 0.875, { rz: PI / 2, seg: 14, col: 0.7 }); }
    b.col(0, 0.7, 0, 1.4, 1.4, 2.8, 'metal');
    b.at();
  };
  /* a fire in a perforated drum on legs, where sentries warm their hands: it burns and lights the ground round it */
  PR.brazier = (b, x, z) => {
    b.cyl('steel_dark', 0.28, 0.24, 0.55, x, 0.62, z, { seg: 10 }); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; b.box('steel_dark', 0.04, 0.4, 0.04, x + Math.cos(a) * 0.2, 0.2, z + Math.sin(a) * 0.2, { ch: 0 }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.box('glow_red', 0.05, 0.05, 0.02, x + Math.cos(a) * 0.265, 0.55, z + Math.sin(a) * 0.265, { ry: -a + PI / 2, ch: 0 }); }      // coals through the holes
    b.sph('glow_warm', 0.24, x, 0.9, z, { seg: 8, seg2: 4, sy: 0.35 });
    PR.fires.push({ x: x, y: 0.95, z: z, s: 0.32 }); PR.lights.push({ x: x, y: 1.4, z: z, c: [1, 0.48, 0.15], i: 2.0, d: 8, flicker: true });
    b.col(x, 0.45, z, 0.6, 0.9, 0.6, 'metal');
  };
  /* old sleepers stacked crosswise, n layers (n = 6 is about knee high): cover */
  PR.sleeperStack = (b, x, z, ry, n) => {
    b.at(x, 0, z, ry || 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const alt = i % 2, u = -0.9 + j * 0.6;
      b.box('planks_dark', alt ? 0.24 : 2.6, 0.14, alt ? 2.6 : 0.24, alt ? u : jit(0.08), 0.07 + i * 0.14, alt ? jit(0.08) : u, { ch: 0.01, ry: jit(0.06), col: 0.35 + rnd() * 0.2 }); }
    b.col(0, n * 0.07, 0, 2.7, n * 0.14, 2.7, 'wood');
    b.at();
  };
  /* a narrow pile of old sleepers laid lengthwise (along local x), four wide and n deep, against the side of a train:
     cover you crouch behind, 1.1 m from front to back */
  PR.sleeperPile = (b, x, z, ry, n) => {
    b.at(x, 0, z, ry || 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { if (i === n - 1 && rnd() < 0.3) continue;
      b.box('planks_dark', 2.6, 0.15, 0.24, jit(0.12), 0.075 + i * 0.15, -0.39 + j * 0.26, { ch: 0.012, ry: jit(0.03), col: 0.35 + rnd() * 0.2 }); }
    b.col(0, n * 0.075, 0, 2.75, n * 0.15, 1.1, 'wood');
    b.at();
  };
  /* a heap of coal by the coaling stage, r metres across, held back by a wall of old sleepers on its -z side */
  PR.coalHeap = (b, x, z, r) => {
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, d = i ? r * 0.45 : 0; b.blob('coal', r * (i ? 0.45 : 0.6), x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d, { i: i, sy: 0.55, col: 0.8 + rnd() * 0.4 }); }
    for (let i = 0; i < 4; i++) b.box('planks_dark', 2 * r + 0.6, 0.24, 0.16, x, 0.12 + i * 0.24, z - r - 0.15, { ch: 0.01, col: 0.4 });
    b.col(x, 0.6, z, 2 * r, 1.2, 2 * r + 0.4, 'dirt');
  };
  /* the satchel charge you set on a tank wagon of the fuel train (the wagon's side is local z = 0, the bag faces +z): explosive
     in a canvas bag strapped to the frame, a time pencil, the cord running off along the frame to the next. Nothing
     shows until it is set ("blowing" it here is setting it: see mission.js, targets marked instant). */
  PR.target.satchel = () => {
    const group = new THREE.Group(), b = new MO.Builder();
    b.box('canvas', 0.42, 0.32, 0.16, 0, 1.24, 0.06, { ch: 0.05, col: 0.85 }); b.box('leather_dark', 0.44, 0.04, 0.18, 0, 1.3, 0.06, { ch: 0.006 }); b.box('leather_dark', 0.04, 0.5, 0.17, 0.12, 1.3, 0.05, { ch: 0.006 });
    b.cyl('brass', 0.012, 0.012, 0.16, -0.08, 1.46, 0.12, { seg: 6 }); b.cyl('paint_red', 0.014, 0.014, 0.05, -0.08, 1.56, 0.12, { seg: 6 });
    b.add(MO.tube([[-0.16, 1.22, 0.1], [-0.4, 1.1, 0.08], [-1.2, 1.12, 0.03], [-2.4, 1.13, 0.03]], 0.008, 4), 'paint_dark', null, 1);
    b.build(group, { dynamic: true, ao: false, cast: false }); group.visible = false;
    return { group: group, r: 0, h: 2.5, my: 2.7, blow: () => { group.visible = true; }, mend: () => { group.visible = false; } };
  };

  // ---- mission 8: the château
  /* the general's safe: a steel box of riveted plates on a walnut plinth, its door (hinged on the left as you face it)
     with a dial, a handle and two hinges, the front toward local +z. The charge blows the door open: it swings back
     past square and the safe smokes for a while. Inside, a shelf (the plans sit on it: see papers) and bundles of
     paper above. */
  PR.target.safe = (t) => {
    const group = new THREE.Group(), door = new THREE.Group(), b = new MO.Builder(), d = new MO.Builder(), W = 0.9, H = 1.3, D = 0.72, Y = 0.12, th = 0.06;
    b.box('walnut', W + 0.06, Y, D + 0.06, 0, Y / 2, 0, { ch: 0.015, col: 0.6 });
    const G = [0.62, 0.78, 0.66];      // the safe's paint: a deep green
    b.box('paint_dark', W, th, D, 0, Y + th / 2, 0, { ch: 0.01, col: G }); b.box('paint_dark', W, th, D, 0, Y + H - th / 2, 0, { ch: 0.02, col: G });
    for (const s of [-1, 1]) b.box('paint_dark', th, H, D, s * (W - th) / 2, Y + H / 2, 0, { ch: 0.02, col: G });
    b.box('paint_dark', W, H, th, 0, Y + H / 2, -(D - th) / 2, { ch: 0.01, col: G });
    b.box('void', W - 2 * th, H - 2 * th, 0.01, 0, Y + H / 2, -(D - th) / 2 + th / 2 + 0.006, { ch: 0 });      // the dark inside
    b.box('steel', W - 2 * th, 0.04, D - th - 0.04, 0, 0.5, 0, { ch: 0, col: 0.4 }); b.box('steel', W - 2 * th, 0.03, D - th - 0.04, 0, 0.98, 0, { ch: 0, col: 0.4 });
    for (let i = 0; i < 3; i++) b.box('silk', 0.22, 0.16 - i * 0.03, 0.3, -0.2 + i * 0.2, 1.08 - i * 0.015, -0.04, { ch: 0.004, col: [1.25, 1.2, 1.0].map((v) => v * (0.8 + i * 0.1)) });
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.cyl('steel', 0.012, 0.012, 0.01, s * (W / 2 + 0.003), Y + 0.12 + k * 0.21, 0.28, { rz: PI / 2, seg: 6, col: 0.6 });
    b.build(group, { dynamic: true });
    // the door, drawn from its hinge: the plate, a raised panel, the dial with its ring of marks, the handle, the hinges
    d.box('paint_dark', W, H, 0.08, W / 2, H / 2, 0.04, { ch: 0.02, col: G }); d.box('paint_dark', W - 0.16, H - 0.16, 0.02, W / 2, H / 2, 0.09, { ch: 0.008, col: G.map((v) => v * 1.15) });
    for (const [w, h, x, y] of [[W - 0.24, 0.012, W / 2, 0.12], [W - 0.24, 0.012, W / 2, H - 0.12], [0.012, H - 0.24, 0.12, H / 2], [0.012, H - 0.24, W - 0.12, H / 2]]) d.box('brass', w, h, 0.006, x, y, 0.1, { ch: 0, col: 0.8 });
    d.cyl('steel', 0.09, 0.1, 0.05, W / 2, H * 0.62, 0.12, { rx: PI / 2, seg: 18, col: 0.85 }); d.cyl('brass', 0.03, 0.03, 0.06, W / 2, H * 0.62, 0.15, { rx: PI / 2, seg: 10 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; d.box('brass', 0.008, 0.02, 0.006, W / 2 + Math.cos(a) * 0.115, H * 0.62 + Math.sin(a) * 0.115, 0.1, { ch: 0, rz: a }); }
    d.cyl('steel', 0.02, 0.02, 0.07, W * 0.78, H * 0.45, 0.13, { rx: PI / 2, seg: 8 }); d.box('steel', 0.03, 0.2, 0.03, W * 0.78, H * 0.45 - 0.08, 0.17, { ch: 0.01 });
    d.box('brass', 0.2, 0.08, 0.008, W / 2, H * 0.84, 0.1, { ch: 0.003, col: 0.8 });      // a plain brass plate (nothing written on it)
    for (const y of [0.2, H - 0.2]) d.cyl('steel_dark', 0.035, 0.035, 0.18, 0, y, 0.05, { seg: 10 });
    d.build(door, { dynamic: true });
    door.position.set(-W / 2, Y, D / 2); group.add(door);
    let smokeT = 0;
    return { group: group, r: 0.5, h: Y + H + 0.03, my: 2.0,
      blow: (instant) => { door.rotation.y = -2.0; PR.darken(door, 0.35); smokeT = instant ? 0 : 9; },
      mend: () => { door.rotation.y = 0; PR.undarken(door); smokeT = 0; },
      update: (dt) => { if (smokeT <= 0) return; smokeT -= dt; if (Math.random() < dt * 9) { const a = t.ry || 0, fx = Math.sin(a), fz = Math.cos(a);
        MO.fx.smoke.add({ x: t.x + fx * 0.45, y: 0.8, z: t.z + fz * 0.45, vx: fx * 0.4 + (Math.random() - 0.5) * 0.2, vy: 0.5, vz: fz * 0.4 + (Math.random() - 0.5) * 0.2, life: 3, size: 0.25, grow: 0.6, r: 0.11, g: 0.105, b: 0.1, a: 0.3 * Math.min(1, smokeT / 3), drag: 0.6, fade: 1 }); } } };
  };
  /* papers to take: a leather dispatch case with its strap (t.py: the height it lies at), or, with t.flat, a buff folder of
     maps tied with tape and a rolled map beside it. Taking them hides them. */
  PR.target.papers = (t) => {
    const group = new THREE.Group(), b = new MO.Builder(), y = t.py || 0;
    if (t.flat) { b.box('canvas', 0.36, 0.025, 0.5, 0, y + 0.0125, 0, { ch: 0.004, col: [1.45, 1.3, 0.85], ry: 0.2 }); b.box('silk', 0.33, 0.012, 0.47, 0.01, y + 0.03, 0.01, { ch: 0.002, ry: 0.15, col: 1.3 });
      b.box('paint_red', 0.37, 0.034, 0.03, 0, y + 0.017, 0, { ch: 0, ry: 0.2 }); b.cyl('silk', 0.035, 0.035, 0.6, 0.28, y + 0.035, -0.05, { rx: PI / 2, ry: -0.4, seg: 8, col: [1.3, 1.25, 1.0] }); }
    else { b.box('leather', 0.42, 0.09, 0.3, 0, y + 0.045, 0, { ch: 0.02, col: [0.75, 0.48, 0.3] }); b.box('leather', 0.42, 0.02, 0.18, 0, y + 0.095, 0.07, { ch: 0.008, col: [0.68, 0.42, 0.26] });
      b.box('brass', 0.05, 0.03, 0.02, 0, y + 0.08, 0.155, { ch: 0.004 }); b.box('leather_dark', 0.03, 0.006, 0.34, 0.12, y + 0.094, 0, { ch: 0 }); b.box('leather_dark', 0.03, 0.006, 0.34, -0.12, y + 0.094, 0, { ch: 0 }); }
    b.build(group, { dynamic: true, ao: false, cast: false });
    return { group: group, r: 0, h: 0, my: y + 1.0, blow: () => { group.visible = false; }, mend: () => { group.visible = true; } };
  };

  // ---- December 2026: wrecks, rubble and the litter of a fight (every map: see each map's "war" section)
  /* run fn with the shared stream swapped for one of its own (k), so whatever it builds with the props above (sandbags,
     crates, barrels: they draw from the shared stream) moves nothing that was built before or after it */
  PR.apart = (k, fn) => { const keep = rnd; rnd = MO.rng(k >>> 0); try { fn(); } finally { rnd = keep; } };
  /* a fire that burns on (weather.js: flames, embers, a column of smoke, a flickering light), soot on what is round it
     (the first eight on a map: tex.js) and scorch on the ground under it. World coordinates, whatever b.at is set to */
  PR.blaze = (b, x, y, z, s, o) => { o = o || {}; const keep = b.base; b.base = null;
    PR.burning.push({ x: x, y: y, z: z, s: s, smoke: o.smoke });
    if (o.soot !== false) PR.scorch.push({ x: x, y: y + 0.5 * s, z: z, r: 1.5 + 1.5 * s });
    if (o.ground !== false) b.add(MO.decalGeo(1, 3.2 * s + 1.6, 3.2 * s + 1.6), 'decal', xf(x, 0.03, z, -PI / 2, 0, own(x, z)() * 6.28), dsd(b, null, x, z), KEEP);
    b.base = keep; };
  /* a scorch mark on the ground, world coordinates (r its radius) */
  PR.scorchMark = (b, x, z, r) => { const keep = b.base; b.base = null; b.add(MO.decalGeo(1, r * 2, r * 2), 'decal', xf(x, 0.028, z, -PI / 2, 0, own(x, z, 7)() * 6.28), dsd(b, null, x, z), KEEP); b.base = keep; };
  /* a wheel's steel rim, its tyre burnt away (wd its width), at matrix m */
  const rim = (b, m, r, wd) => { b.add(MO.lathe([[0, -wd / 2], [r * 0.55, -wd / 2], [r * 0.62, -wd * 0.3], [r * 0.66, wd * 0.3], [r * 0.6, wd / 2], [0, wd / 2]], LOW ? 10 : 14), 'wreck', m.clone().multiply(xf(0, 0, 0, 0, 0, PI / 2)), 0.7); };
  /* a lorry burnt out on its frame: the cab a shell with no glass, the bonnet sprung, the canvas gone from its hoops, the
     bed's planks charred through, tyres burnt off the rims, one wheel gone and that corner down. Nose toward local +Z.
     o.fire: still burning; o.mat: what is left of its paint (wreck, wreck_olive) */
  PR.wreckTruck = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0x6a09e667), M = o.mat || 'wreck', tilt = (q() < 0.5 ? -1 : 1) * (0.05 + q() * 0.06);
    b.at(x, 0, z, ry); const T = (mt, w, h, d, lx, ly, lz, op) => b.box(mt, w, h, d, lx, ly - lx * tilt * 0.5, lz, Object.assign({ ch: 0.02, rz: tilt }, op || {}));
    for (const s of [-1, 1]) T('wreck', 0.1, 0.16, 5.6, s * 0.42, 0.6, -0.2);
    for (const [wx, wz, gone] of [[0.92, 2.0, q() < 0.4], [-0.92, 2.0, false], [0.95, -1.9, false], [-0.95, -1.9, q() < 0.3]]) { if (gone) continue;
      rim(b, xf(wx, 0.32 - wx * tilt * 0.5, wz, 0, 0, tilt), 0.46, 0.24); if (q() < 0.35) b.add(new THREE.TorusGeometry(0.3, 0.055, 5, 12, PI * (0.6 + q())), 'rubber', xf(wx * 1.02, 0.32 - wx * tilt * 0.5, wz, 0, PI / 2, q() * 6), 0.6); }
    T(M, 1.1, 0.62, 1.7, 0, 1.3, 2.05, { ch: 0.1, rx: 0.07 }); T('wreck', 1.0, 0.08, 0.7, 0.12, 1.66, 2.5, { ch: 0.02, rx: -0.6 - q() * 0.4 });      // the bonnet, one half sprung up
    T('steel_dark', 0.92, 0.6, 0.06, 0, 1.3, 2.93, { ch: 0.02 }); T('steel_dark', 2.05, 0.14, 0.1, 0, 0.66, 3.08, { ch: 0.03, rz: tilt + 0.08 });
    T(M, 2.02, 1.45, 1.35, 0, 1.73, 0.55, { ch: 0.08 }); T('void', 1.66, 0.48, 0.03, 0, 2.08, 1.24, { ch: 0, rx: -0.12 }); for (const s of [-1, 1]) T('void', 0.03, 0.42, 0.8, s * 1.02, 2.02, 0.55, { ch: 0 });
    T('charcoal', 1.8, 0.5, 0.5, 0, 1.25, 0.4, { ch: 0.05 });      // what is left of the seat
    for (let i = 0; i < 9; i++) { if (q() < 0.3) continue; T(q() < 0.6 ? 'charcoal' : 'planks_dark', 0.22, 0.08, 3.4 - q() * 1.4, -0.98 + i * 0.245, 1.17, -2.0 + (q() - 0.5) * 0.5, { ch: 0.01, rx: (q() - 0.5) * 0.08, col: 0.6 }); }      // the bed, burnt through
    for (const s of [-1, 1]) T('charcoal', 0.07, 0.4 - q() * 0.2, 3.5, s * 1.08, 1.4, -2.0, { ch: 0.01 });
    for (let i = 0; i < 4; i++) { if (q() < 0.25) continue; const zz = -3.5 + i * 1.0, bend = (q() - 0.5) * 0.4, p = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; p.push([Math.cos(a) * 1.08, 1.4 + Math.sin(a) * 0.85 + (k === 8 || k === 0 ? 0 : bend * Math.sin(a)), zz]); }
      b.add(MO.tube(p, 0.018, 4), 'steel_dark', xf(0, -tilt * 0.2, 0, 0, 0, tilt)); }      // the canvas's hoops, bare
    for (let i = 0; i < (LOW ? 3 : 6); i++) T(q() < 0.5 ? 'charcoal' : 'wreck', 0.15 + q() * 0.5, 0.04, 0.1 + q() * 0.3, (q() - 0.5) * 4, 0.03 + q() * 0.02 + 0.3, (q() - 0.5) * 7, { ch: 0, ry: q() * 3, rz: 0 });
    b.col(0, 0.55, 2.19, 2.2, 1.1, 1.88, 'metal'); b.col(0, 1.36, 2.08, 1.1, 0.52, 1.78, 'metal'); b.col(0, 1.225, 0.55, 2.1, 2.45, 1.4, 'metal');      // the front, the bonnet, the cab
    b.col(0, 0.605, -2.0, 2.24, 1.21, 3.6, 'metal'); for (const s of [-1, 1]) b.col(s * 1.08, 1.4, -2.0, 0.12, 0.4, 3.5, 'wood');      // the bed and what is left of its sides
    const c = new THREE.Vector3(0, 0, -0.6).applyMatrix4(b.base), f = new THREE.Vector3(0.1, 1.2, o.fire === 'cab' ? 1.2 : -1.4).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, f.x, f.y, f.z, o.fs || 1.5, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 3.4);
  };
  /* a staff car burnt out: the body down on its rims, the roof sagging, no glass, the seats burnt to their springs.
     Nose toward local +Z */
  PR.wreckCar = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0x3c6ef372), M = o.mat || 'wreck', tilt = (q() - 0.5) * 0.1;
    b.at(x, 0, z, ry); const T = (mt, w, h, d, lx, ly, lz, op) => b.box(mt, w, h, d, lx, ly - lx * tilt * 0.4, lz, Object.assign({ ch: 0.06, rz: tilt }, op || {}));
    T(M, 1.72, 0.55, 4.4, 0, 0.62, 0, { ch: 0.12 }); T(M, 1.6, 0.18, 1.6, 0, 0.96, 1.25, { ch: 0.08, rx: 0.04 });      // the body, the bonnet
    for (const s of [-1, 1]) { T(M, 0.36, 0.3, 1.0, s * 0.78, 0.66, 1.45, { ch: 0.1 }); T(M, 0.36, 0.3, 1.0, s * 0.78, 0.66, -1.45, { ch: 0.1 });      // wings over the wheels
      for (const wz of [1.45, -1.45]) rim(b, xf(s * 0.8, 0.3 - s * 0.8 * tilt * 0.4, wz, 0, 0, tilt), 0.34, 0.16); }
    for (const [px, pz] of [[0.78, 0.55], [-0.78, 0.55], [0.78, -0.95], [-0.78, -0.95]]) T(M, 0.07, 0.62, 0.07, px, 1.2, pz, { ch: 0.01, rz: tilt + (q() - 0.5) * 0.1 });      // the pillars
    T(M, 1.62, 0.06, 1.65, 0, 1.5 - 0.08, -0.2, { ch: 0.02, rx: (q() - 0.5) * 0.15, rz: tilt + (q() - 0.5) * 0.12 });      // the roof, sagging
    T('charcoal', 1.4, 0.35, 0.5, 0, 0.98, -0.3, { ch: 0.04 }); T('charcoal', 1.4, 0.35, 0.5, 0, 0.98, -1.2, { ch: 0.04 });
    T('steel_dark', 1.3, 0.45, 0.05, 0, 0.78, 2.22, { ch: 0.02 }); T('void', 1.5, 0.4, 0.02, 0, 1.22, 0.62, { ch: 0, rx: -0.4 });
    /* colliders fitted to it: the body, the bonnet, the seats, the sagging roof on its four pillars, so a round through
       the empty windows goes through and you can climb onto the bonnet or the roof */
    b.col(0, 0.45, 0, 1.92, 0.9, 4.4, 'metal'); b.col(0, 0.975, 1.25, 1.6, 0.15, 1.6, 'metal'); b.col(0, 0.99, -0.75, 1.4, 0.18, 1.4, 'cloth');
    b.col(0, 1.42, -0.2, 1.64, 0.1, 1.68, 'metal'); for (const [px, pz] of [[0.78, 0.55], [-0.78, 0.55], [0.78, -0.95], [-0.78, -0.95]]) b.col(px, 1.15, pz, 0.1, 0.5, 0.1, 'metal');
    const c = new THREE.Vector3(0, 1.0, -0.3).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, c.x, c.y, c.z, o.fs || 1.1, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 2.6);
  };
  /* a tank knocked out and burnt: the hull, its turret knocked askew and the gun drooping, one track broken and run off
     its wheels onto the ground behind, a hatch blown open. Plain, no markings. Nose toward local +Z */
  PR.wreckTank = (b, x, z, ry, o) => { o = o || {}; const q = own(x, z, 0xbb67ae85), M = o.mat || 'wreck';
    b.at(x, 0, z, ry);
    b.box(M, 2.5, 0.85, 5.6, 0, 0.95, 0, { ch: 0.06 }); b.box(M, 2.5, 0.7, 1.6, 0, 1.0, 3.0, { ch: 0.06, rx: 0.55 }); b.box(M, 3.1, 0.45, 4.2, 0, 1.55, -0.3, { ch: 0.05 });      // the hull: lower, the glacis, the upper over the tracks
    b.box(M, 2.4, 0.3, 1.6, 0, 1.85, -2.0, { ch: 0.04, col: 0.8 }); for (let i = 0; i < 5; i++) b.box('steel_dark', 2.0, 0.03, 0.08, 0, 2.02, -2.6 + i * 0.3, { ch: 0 });      // the engine deck and its louvres
    for (const s of [-1, 1]) { b.box('steel_dark', 0.5, 0.75, s < 0 || !o.broken ? 5.9 : 3.6, s * 1.33, 0.48, s < 0 || !o.broken ? 0 : 1.15, { ch: 0.04, col: 0.6 });      // the tracks
      for (let i = 0; i < 6; i++) b.cyl(M, 0.32, 0.32, 0.18, s * 1.1, 0.42, -2.3 + i * 0.92, { rz: PI / 2, seg: LOW ? 10 : 14, col: 0.7 }); }
    if (o.broken) for (let i = 0; i < 5; i++) b.box('steel_dark', 0.5, 0.06, 0.9, 1.5 + i * 0.05, 0.04, -2.6 - i * 0.85, { ch: 0.01, ry: i * 0.06, col: 0.6 });      // the broken track, run off onto the ground
    const ta = (q() - 0.5) * 1.4 + (o.turn || 0), tt = (q() - 0.5) * 0.16;
    b.add(MO.lathe([[0, 0], [1.05, 0], [1.1, 0.1], [1.02, 0.62], [0.85, 0.75], [0, 0.75]], LOW ? 10 : 16), M, xf(0.15, 1.78, 0.2, tt, ta, tt * 0.6, 1, 1, 1.15));      // the turret, knocked askew
    { const gx = 0.15 + Math.sin(ta) * 1.1, gz = 0.2 + Math.cos(ta) * 1.1, el = -0.12 - q() * 0.12; b.add(new THREE.CylinderGeometry(0.075, 0.09, 3.2, 10), M, xf(gx + Math.sin(ta) * 1.5 * Math.cos(el), 2.1 + Math.sin(el) * 1.5, gz + Math.cos(ta) * 1.5 * Math.cos(el), PI / 2 - el, ta, 0)); }
    b.box(M, 0.6, 0.06, 0.6, 0.6, 2.62, -0.1, { ch: 0.02, rx: -1.1, ry: ta });      // a hatch blown open
    b.col(0, 0.665, 0, 3.16, 1.33, 5.9, 'metal'); b.col(0, 1.0, 3.25, 2.5, 0.9, 0.7, 'metal'); b.col(0, 1.555, -0.3, 3.1, 0.45, 4.2, 'metal');      // the tracks and hull, the glacis, the upper hull
    b.col(0, 1.89, -2.0, 2.4, 0.22, 1.6, 'metal'); b.col(0.15, 2.21, 0.2, 1.7, 0.86, 1.7, 'metal');      // the engine deck, the turret (until December 2026 one 2 m box: the turret stopped nothing)
    const c = new THREE.Vector3(0.1, 1.9, -0.6).applyMatrix4(b.base); b.at();
    if (o.fire) PR.blaze(b, c.x, c.y, c.z, o.fs || 1.6, { soot: o.soot }); else PR.scorchMark(b, c.x, c.z, 4);
  };
  /* a shell crater: a rim of thrown-up earth, lumpy, higher in places; the bowl scorched; clods thrown out round it.
     No collider: you walk through it */
  PR.crater = (b, x, z, r, o) => { o = o || {}; const q = own(x, z, 0xa54ff53a), hk = Math.min(0.55, r * 0.22), seg = LOW ? 14 : 24;
    const g = MO.lathe([[r * 0.5, -0.03], [r * 0.78, hk * 0.65], [r * 0.95, hk], [r * 1.15, hk * 0.6], [r * 1.55, -0.03]], seg), p = g.attributes.position, s0 = q() * 90;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), a = Math.atan2(pz, px), k = 0.55 + 0.9 * MO.fbm(Math.cos(a) * 1.6 + s0, Math.sin(a) * 1.6 + s0, 3);
      p.setXYZ(i, px * (0.92 + 0.16 * k), py > 0 ? py * k : py, pz * (0.92 + 0.16 * k)); }
    PR.craters.push({ x: x, z: z, r: r });
    g.computeVertexNormals(); const em = o.mat || (PR.winter ? 'earth' : 'mud'); b.add(g, em, xf(x, 0, z, 0, q() * 6.28, 0), 0.75);      // (earth that snow does not lie on, in winter)
    b.add(MO.decalGeo(1, r * 2.5, r * 2.5), 'decal', xf(x, 0.026, z, -PI / 2, 0, q() * 6.28), dsd(b, null, x, z), KEEP);
    for (let i = 0, n = LOW ? 5 : 11; i < n; i++) { const a = q() * 6.28, d = r * (1.15 + q() * 1.5), s = 0.07 + q() * 0.15;
      b.box(em, s * 1.3, s * 0.7, s, x + Math.cos(a) * d, s * 0.25, z + Math.sin(a) * d, { ch: 0, ry: q() * 3, rx: (q() - 0.5) * 0.6, col: 0.6 + q() * 0.4 }); }
  };
  /* a heap of rubble: broken brick and stone, a beam or two, slates. r its radius, o.h its height, o.col false: no collider
     (it is low cover: r * 1.5 across) */
  PR.rubble = (b, x, z, r, o) => { o = o || {}; const q = own(x, z, 0x510e527f), h = (o.h || 0.75) * (0.85 + q() * 0.3);
    b.add(MO.blob(Math.floor(q() * 6)), 'rubble', xf(x, -h * 0.12, z, 0, q() * 6.28, 0, r, h, r * (0.75 + q() * 0.4)), 0.8 + q() * 0.3);
    for (let i = 0, n = LOW ? 8 : 16; i < n; i++) { const a = q() * 6.28, d = r * Math.sqrt(q()) * 1.3, s = 0.1 + q() * 0.3, hy = Math.max(0, h * (1 - (d / (r * 1.3)) ** 2)) * 0.85;
      b.box(q() < 0.6 ? (o.mat || 'stone') : 'rubble', s * (1 + q()), s * 0.6, s, x + Math.cos(a) * d, hy + s * 0.2, z + Math.sin(a) * d, { ch: LOW || s < 0.25 ? 0 : 0.03, ry: q() * 3, rx: (q() - 0.5) * 0.8, rz: (q() - 0.5) * 0.8, col: 0.7 + q() * 0.4 }); }      // (the small ones plain: second pass)
    for (let i = 0; i < 2; i++) { const a = q() * 6.28, l = 1.6 + q() * 1.4; b.box(q() < 2 ? 'planks_dark' : 'charcoal', 0.15, 0.15, l, x + Math.cos(a) * r * 0.3, h * 0.55, z + Math.sin(a) * r * 0.3, { ch: 0.02, ry: q() * 3, rx: (q() - 0.5) * 0.6, col: 0.7 }); }
    // (its collider is never between 0.42 m, what a body steps over, and 0.45 m, the lowest the path grid counts: a pile
    //  in that band was walkable to the grid and a wall to soldiers, nine such links round the crossroads in Night Drop)
    const ch = Math.max(h * 0.84, 0.47); if (o.col !== false) b.col(x, ch / 2, z, r * 1.5, ch, r * 1.5, 'stone');
  };
  /* what a fight leaves lying about, in a circle of radius r: bricks and stones, boards, scraps of tin, a few spent cases
     and tins, paper. No collider */
  PR.litter = (b, x, z, r, n) => { const q = own(x, z, 0x9b05688c); n = Math.round((n || 14) * (LOW ? 0.6 : 1));      // (four materials every map has: each more is a draw call in every 40 m cell it lies in)
    for (let i = 0; i < n; i++) { const a = q() * 6.28, d = r * Math.sqrt(q()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, k = q(), ry = q() * 6.28;
      if (k < 0.35) b.box('stone', 0.2, 0.08, 0.1, px, 0.04, pz, { ch: 0, ry: ry, col: 0.6 + q() * 0.5 });
      else if (k < 0.65) b.box('planks_dark', 0.1 + q() * 0.08, 0.025, 0.6 + q() * 0.9, px, 0.015, pz, { ch: 0, ry: ry, rz: (q() - 0.5) * 0.2, col: 0.4 + q() * 0.4 });
      else if (k < 0.82) b.box('tin', 0.5 + q() * 0.6, 0.012, 0.4 + q() * 0.5, px, 0.02, pz, { ch: 0, ry: ry, rx: (q() - 0.5) * 0.2, col: 0.8 });
      else b.cyl(q() < 0.5 ? 'steel_dark' : 'paint_olive', 0.04, 0.04, 0.12, px, 0.04, pz, { rz: PI / 2, ry: ry, seg: 6 }); }
  };
  /* kit dropped where a man fell or ran: a helmet, an ammunition box, a jerrycan, a pack, a rifle. No collider */
  PR.kit = (b, x, z, o) => { o = o || {}; const q = own(x, z, 0x1f83d9ab), c = o.col || 'paint_field';
    if (q() < 0.8) b.add(new THREE.SphereGeometry(0.145, 10, 6, 0, PI * 2, 0, PI * 0.52), c, xf(x + (q() - 0.5), 0.02, z + (q() - 0.5), PI * (q() < 0.4 ? 1 : 0) + (q() - 0.5) * 0.6, q() * 6, 0));
    if (q() < 0.7) { const ax = x + (q() - 0.5) * 1.4, az = z + (q() - 0.5) * 1.4, ar = q() * 3; b.box('paint_olive', 0.3, 0.18, 0.14, ax, 0.09, az, { ch: 0.015, ry: ar }); b.box('paint_olive', 0.31, 0.03, 0.15, ax + 0.04, 0.2, az, { ch: 0.005, ry: ar, rz: 0.5 }); }
    if (q() < 0.5) b.box('paint_olive', 0.34, 0.46, 0.15, x + (q() - 0.5) * 1.6, 0.075, z + (q() - 0.5) * 1.6, { ch: 0.03, ry: q() * 3, rz: PI / 2 });      // a jerrycan on its side
    if (q() < 0.6) b.box('paint_olive', 0.42, 0.22, 0.3, x + (q() - 0.5) * 1.2, 0.11, z + (q() - 0.5) * 1.2, { ch: 0.08, ry: q() * 3, rx: (q() - 0.5) * 0.3 });      // a pack
    if (q() < 0.45) { const rx = x + (q() - 0.5) * 1.5, rz = z + (q() - 0.5) * 1.5, rr2 = q() * 6.28; b.box('planks_dark', 0.06, 0.06, 0.75, rx, 0.04, rz, { ch: 0.01, ry: rr2 }); b.cyl('steel_dark', 0.012, 0.012, 0.5, rx + Math.sin(rr2) * 0.55, 0.05, rz + Math.cos(rr2) * 0.55, { rx: PI / 2, ry: rr2, seg: 5 }); }
  };
  /* a wall left standing after the house went: a ragged top, stone or brick showing, rubble along its foot. Colliders
     piece by piece at their own heights (cover). From (x1, z1) to (x2, z2), at most h high */
  PR.brokenWall = (b, x1, z1, x2, z2, h, o) => { o = o || {}; const q = own((x1 + x2) / 2, (z1 + z2) / 2, 0x5be0cd19), len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), t = o.t || 0.45, mat = o.mat || 'stone';
    const n = Math.max(2, Math.round(len / 0.9));
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2, hh = h * (0.35 + 0.65 * Math.pow(MO.fbm(um * 3 + q() * 0.2, 2.5, 2) * 1.35, 1.4) * (0.75 + q() * 0.25)), cx = x1 + (x2 - x1) * um, cz = z1 + (z2 - z1) * um;
      const hc = Math.max(0.5, Math.min(h, hh)); b.add(MO.chamferBox(t, hc, len / n + 0.02, 0.04), mat, xf(cx, hc / 2, cz, 0, a, 0), 0.8 + q() * 0.3);
      for (let k = 0; k < 2; k++) { const sx = t * (0.4 + q() * 0.5), sy = 0.15 + q() * 0.2, sz = len / n * (0.3 + q() * 0.5), mt = q() < 0.5 ? mat : 'rubble', ox = (q() - 0.5) * 0.1, rx = (q() - 0.5) * 0.4, rz = (q() - 0.5) * 0.5;      // (the same draws on every quality: the pieces' heights, and so their colliders, must not depend on it)
        if (!LOW || k === 0) b.add(MO.chamferBox(sx, sy, sz, 0.03), mt, xf(cx + ox, hc + 0.05, cz, rx, a, rz), 0.8); }
      b.colSeg(x1 + (x2 - x1) * u0, z1 + (z2 - z1) * u0, x1 + (x2 - x1) * u1, z1 + (z2 - z1) * u1, t, 0, hc + 0.1, 'stone'); }
    PR.wear.push({ seg: [x1, z1, x2, z2], t: t, wear: 1, burnt: 0.35, top: 0, seed: q() });      // (worn: tex.js)
    if (o.foot !== false) for (let i = 0, m = Math.max(1, Math.round(len / 3)); i < m; i++) { const u = (i + 0.5) / m, side = q() < 0.5 ? 1 : -1, px = x1 + (x2 - x1) * u + Math.cos(a) * side * (t / 2 + 0.45), pz = z1 + (z2 - z1) * u - Math.sin(a) * side * (t / 2 + 0.45);
      footRubble(b, q, px, pz, 0.6 + q() * 0.5, mat); }
  };
  /* a tree blown down: the trunk lying, its root plate torn up with earth on it, broken limbs. Collider along the trunk
     (cover, about 0.9 m) */
  PR.fallenTree = (b, x, z, ry, len, s) => { s = s || 1; const q = own(x, z, 0x428a2f98), ca = Math.sin(ry), sa = Math.cos(ry), r = 0.26 * s;
    b.add(new THREE.CylinderGeometry(r * 0.45, r, len, LOW ? 7 : 10), 'bark', xf(x, r * 0.9, z, PI / 2, ry, 0));
    const rx = x - ca * len / 2, rz = z - sa * len / 2; b.add(MO.blob(Math.floor(q() * 6)), 'mud', xf(rx - ca * 0.2, 0.75 * s, rz - sa * 0.2, 0, ry, 0, 0.35 * s, 1.0 * s, 1.15 * s), 0.6);
    for (let i = 0; i < (LOW ? 3 : 6); i++) { const t = 0.35 + q() * 0.6, px = x + ca * (t - 0.5) * len, pz = z + sa * (t - 0.5) * len, side = q() < 0.5 ? 1 : -1, l = (0.8 + q() * 1.4) * s;
      b.add(limb([[px, r, pz], [px + sa * side * l * 0.6 + ca * l * 0.3, r + l * 0.3 * q(), pz - ca * side * l * 0.6 + sa * l * 0.3], [px + sa * side * l + ca * l * 0.5, 0.15 + q() * 0.5, pz - ca * side * l + sa * l * 0.5]], 0.06 * s, 4), 'bark'); }
    b.colSeg(x - ca * len / 2, z - sa * len / 2, x + ca * len * 0.35, z + sa * len * 0.35, r * 2, 0, Math.max(0.9, r * 2), 'wood');
  };
  /* a sheet of corrugated tin, lying or leaning (rx, rz tilt it), w by l */
  PR.tinSheet = (b, x, y, z, ry, rx, rz, w, l) => b.box(own(x, z)() < 0.75 ? 'tin' : 'tin_red', w || 1.0, 0.02, l || 2.2, x, y, z, { ch: 0, ry: ry, rx: rx || 0, rz: rz || 0, col: 0.85 });
  /* burnt beams lying across each other (no collider), or one beam with o.col: a low collider */
  PR.timber = (b, x, z, ry, n) => { const q = own(x, z, 0x923f82a4);
    for (let i = 0; i < (n || 3); i++) { const l = 1.8 + q() * 2.2, a = ry + (q() - 0.5) * 1.4; b.box(q() < 0.7 ? 'charcoal' : 'planks_dark', 0.2, 0.2, l, x + (q() - 0.5) * 1.2, 0.1 + i * 0.12, z + (q() - 0.5) * 1.2, { ch: 0.03, ry: a, rx: (q() - 0.5) * 0.15, col: 0.7 }); } };
  /* snow banked up along a line (wind-driven against a fence or a wall), h high */
  PR.snowBank = (b, x1, z1, x2, z2, h, w) => { const q = own((x1 + x2) / 2, (z1 + z2) / 2, 0xab1c5ed5), len = hyp(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
    const m = mound(len, w || 0.9, h || 0.4, q, 0.45, Math.ceil(len / (LOW ? 2 : 1)), LOW ? 5 : 8, false, true);
    b.add(m.g, 'snow', xf((x1 + x2) / 2, -0.04, (z1 + z2) / 2, 0, a, 0), 1); };
  /* a heap of snow shovelled off a path (second pass), r across and about h high, lumps of it round its foot; no collider
     (you wade through it) */
  PR.snowHeap = (b, x, z, r, h) => { const q = own(x, z, 0x2e1b2138);
    b.add(MO.blob(Math.floor(q() * 6)), 'snow', xf(x, -h * 0.42, z, 0, q() * 6.28, 0, r, h, r * (0.65 + q() * 0.3)), 0.95);
    for (let i = 0, n = LOW ? 3 : 6; i < n; i++) { const a = q() * 6.28, d = r * (0.9 + q() * 0.6), s = 0.12 + q() * 0.2; b.add(MO.blob(Math.floor(q() * 6)), 'snow', xf(x + Math.cos(a) * d, -s * 0.3, z + Math.sin(a) * d, 0, q() * 6, 0, s, s * 0.7, s), 0.9); } };

  void jit;
})();
