/*
 * Sloped's models and materials: everything you see that isn't the deck itself, the sky or an effect. The game
 * (index.html) places these; nothing here knows the rules. Loaded after three.min.js (r128); makes window.Skyway.
 *
 * Skyway.mat      the lit material that also glows: per vertex a colour, a glow (`emi`) and how metal and how rough it is
 * Skyway.panels   the deck's textures (shade and glow in one; bumps and shine in the other)
 * Skyway.models   the hazards, supports, arches, lamps and shards, built once out of small shaped parts
 * city.js adds the towers, streets and air traffic (Skyway.city) and the soft glow (Skyway.bloom)
 *
 * Sizes are metres. A hazard's solid part is as big as the shape it hits with (RA.clearance in index.html), so what
 * looks like a miss is one: change them together. Shapes named "unit" are stretched to size by the game.
 */
(function () {
  'use strict';
  const T = THREE;
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const lit = (h, k) => lin(h).multiplyScalar(k == null ? 1 : k); // a glow (linear, can go past 1 for a hot core)
  const NONE = new T.Color(0, 0, 0);
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- the palette ----------
  const PAL = {
    gun: lin(0x4a4768), gunD: lin(0x26233d), steel: lin(0x8a87a8), frame: lin(0x37335a), frameD: lin(0x1d1a33),
    amber: lin(0xd98416), amberD: lin(0x6a3d10), white: lin(0xfff1d6), black: lin(0x0c0b14), pink: lin(0xff7ad8),
    hot: lit(0xffa22e, 1.7), hotLow: lit(0xffa22e, 0.55), blaze: lit(0xfff1d6, 1.7), beam: lit(0xffb84a, 2.4),
    cy: lit(0x2be4ff, 1.5), cyLow: lit(0x2be4ff, 0.4), mg: lit(0xff3fb0, 1.4), mgLow: lit(0xff3fb0, 0.4), lamp: lit(0x7ff2ff, 1.5)
  };
  const METAL = [0.75, 0.34], PAINT = [0.25, 0.42], RUBBER = [0.1, 0.7], CHROME = [0.95, 0.14], LIGHT = [0, 0.5];

  // ---------- building shapes ----------
  // A Kit collects parts into one geometry. Parts are flat shaded unless they say smooth.
  function curve(g) { // (about the y axis, before the part is turned)
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) { const mx = p[i] + p[i + 3] + p[i + 6], mz = p[i + 2] + p[i + 5] + p[i + 8], nr = Math.hypot(n[i], n[i + 2]) * (n[i] * mx + n[i + 2] * mz < 0 ? -1 : 1);
      for (let k = i; k < i + 9; k += 3) { const r = Math.hypot(p[k], p[k + 2]); if (r > 1e-3) { n[k] = p[k] / r * nr; n[k + 2] = p[k + 2] / r * nr; } } }
  }
  function Kit() { this.p = []; this.n = []; this.c = []; this.e = []; this.m = []; }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  // o: c colour, e glow, f [metal, rough], at [x, y, z], r [turns], s [stretch], smooth, round (a turned shape: smooth
  // going round, its edges still crisp), ao [low, high, darkest]
  Kit.prototype.add = function (g, o) {
    o = o || {}; g = g.index ? g.toNonIndexed() : g.clone();
    if (!o.smooth) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    if (o.round) curve(g);
    const at = o.at || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s || [1, 1, 1];
    _m.compose(_a.set(at[0], at[1], at[2]), _q.setFromEuler(_e.set(r[0], r[1], r[2])), _b.set(s[0], s[1], s[2])); g.applyMatrix4(_m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = o.c || PAL.gun, e = o.e || NONE, f = o.f || METAL;
    for (let i = 0; i < p.length; i += 3) {
      let k = 1; if (o.ao) { k = (p[i + 1] - o.ao[0]) / (o.ao[1] - o.ao[0]); k = o.ao[2] + (1 - o.ao[2]) * Math.max(0, Math.min(1, k)); }
      this.p.push(p[i], p[i + 1], p[i + 2]); this.n.push(n[i], n[i + 1], n[i + 2]); this.c.push(c.r * k, c.g * k, c.b * k); this.e.push(e.r, e.g, e.b); this.m.push(f[0], f[1]);
    }
    return this;
  };
  Kit.prototype.geo = function () {
    const g = new T.BufferGeometry(), F = T.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('emi', new F(this.e, 3)); g.setAttribute('pbr', new F(this.m, 2));
    return g;
  };
  // a box with cut edges: b is how much is cut off
  function cbox(w, h, d, b) {
    const H = [w / 2, h / 2, d / 2], P = []; b = b == null ? Math.min(w, h, d) * 0.14 : b;
    const v = (ax, s) => [0, 1, 2].map(i => s[i] * (i === ax ? H[i] : H[i] - b));
    const tri = (A, B, C) => { // wound so it faces away from the middle
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      const out = (uy * vz - uz * vy) * (A[0] + B[0] + C[0]) + (uz * vx - ux * vz) * (A[1] + B[1] + C[1]) + (ux * vy - uy * vx) * (A[2] + B[2] + C[2]) > 0;
      P.push(...A, ...(out ? B : C), ...(out ? C : B));
    };
    const quad = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); }, S = [-1, 1];
    for (let ax = 0; ax < 3; ax++) { const o = (ax + 1) % 3, q = (ax + 2) % 3;
      for (const s of S) { const k = (x, y) => { const r = [0, 0, 0]; r[ax] = s; r[o] = x; r[q] = y; return v(ax, r); }; quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1)); }
      for (const s of S) for (const t of S) { const k = (face, z) => { const r = [0, 0, 0]; r[o] = s; r[q] = t; r[ax] = z; return v(face, r); }; quad(k(o, -1), k(q, -1), k(q, 1), k(o, 1)); } }
    for (const x of S) for (const y of S) for (const z of S) tri(v(0, [x, y, z]), v(1, [x, y, z]), v(2, [x, y, z]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g;
  }
  // a turned shape: pts are [radius, height] going up the outside; n sides
  const turn = (n, pts) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
  const drum = (n, r0, r1, h) => new T.CylinderGeometry(r1, r0, h, n);
  const hoop = (n, r0, r1, h) => turn(n, [[r0, -h / 2], [r1, -h / 2], [r1, h / 2], [r0, h / 2], [r0, -h / 2]]); // a flat ring
  // a thin bar between two points
  Kit.prototype.bar = function (a, b, r, o, sides) {
    _a.fromArray(a); _b.fromArray(b); _d.subVectors(_b, _a); const L = _d.length();
    const g = new T.CylinderGeometry(r, r, L, sides || 4, 1, true); g.rotateY(Math.PI / 4); g.translate(0, L / 2, 0);
    _q.setFromUnitVectors(_up, _d.normalize()); g.applyMatrix4(_m.makeRotationFromQuaternion(_q)); g.translate(a[0], a[1], a[2]);
    return this.add(g, o);
  };
  Kit.prototype.round = function (n, fn) { for (let i = 0; i < n; i++) fn(this, (i / n) * Math.PI * 2, i); return this; };
  // the same outline all the way along x, 1 m long: pts are [z, y] going round; paint(i) gives each side its look
  Kit.prototype.sweep = function (pts, paint, cap) {
    const n = pts.length, geo = (P, x, y, z) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return facing(g, x, y, z); };
    let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1, X = 0.5;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; this.add(geo([-X, a[1], a[0], X, a[1], a[0], X, b[1], b[0], -X, a[1], a[0], X, b[1], b[0], -X, b[1], b[0]], 0, -sg * (b[0] - a[0]), sg * (b[1] - a[1])), paint(i)); }
    if (cap) for (const x of [-X, X]) { const P = []; for (let i = 1; i < n - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) P.push(x, q[1], q[0]); this.add(geo(P, x, 0, 0), cap); }
    return this;
  };
  // turn a flat piece's triangles so they face the given way
  function facing(g, x, y, z) {
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) {
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
      if ((uy * vz - uz * vy) * x + (uz * vx - ux * vz) * y + (ux * vy - uy * vx) * z < 0) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
    }
    return g;
  }

  // ---------- the material ----------
  // A standard lit material plus: vertex glow (`emi`, tinted by an instance's colour when it has one), metal and rough
  // per vertex (`pbr`), a rim of coloured light round the outline so dark shapes stand out from the dark city, and for
  // the deck a glow mask in the map's green channel (its red shades the colour) and a second texture with bumps and shine.
  const GLSL_NR = 'uniform sampler2D uNR;\nuniform float uBump;\nvec3 deckN(vec3 n, vec3 tx){\n\tvec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);\n\tvec2 s0 = dFdx(vUv), s1 = dFdy(vUv);\n\tvec3 S = q0 * s1.t - q1 * s0.t, U = q1 * s0.s - q0 * s1.s;\n\tfloat d = max(dot(S, S), dot(U, U));\n\tfloat k = d == 0. ? 0. : inversesqrt(d);\n\tfloat det = s0.s * s1.t - s0.t * s1.s; k *= det < 0. ? -1. : 1.;\n\tvec2 b = (tx.xy * 2. - 1.) * uBump;\n\treturn normalize(n + (S * b.x + U * b.y) * k);\n}\n';
  function mat(opts, o) {
    o = o || {}; const m = new T.MeshStandardMaterial(opts), D = m.defines || (m.defines = {});
    if (o.pbr) D.PER_VERTEX_PBR = ''; if (o.rim) D.RIM = '';
    const u = m.userData.u = { uGlow: { value: o.glow || new T.Color(0, 0, 0) }, uRim: { value: o.rim || new T.Color(0, 0, 0) }, uNR: { value: o.nr || null }, uBump: { value: 0.9 } };
    m.extensions = { derivatives: true };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); const nr = !!u.uNR.value && m.userData.fine !== false;
      sh.vertexShader = 'attribute vec3 emi;\nvarying vec3 vEmi;\n#ifdef PER_VERTEX_PBR\nattribute vec2 pbr;\nvarying vec2 vPbr;\n#endif\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n\tvEmi = emi;\n#ifdef USE_INSTANCING_COLOR\n\tvEmi *= instanceColor;\n#endif\n#ifdef PER_VERTEX_PBR\n\tvPbr = pbr;\n#endif');
      sh.fragmentShader = 'uniform vec3 uGlow;\nuniform vec3 uRim;\nvarying vec3 vEmi;\n#ifdef PER_VERTEX_PBR\nvarying vec2 vPbr;\n#endif\n' + sh.fragmentShader
        .replace('void main() {', (nr ? GLSL_NR : '') + 'void main() {')
        .replace('#include <map_fragment>', '#ifdef USE_MAP\n\tvec4 texelColor = texture2D( map, vUv );\n\tdiffuseColor.rgb *= texelColor.r * texelColor.r * 1.35;\n\tfloat glowMask = texelColor.g;\n#else\n\tfloat glowMask = 0.0;\n#endif')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef PER_VERTEX_PBR\n\troughnessFactor = vPbr.y;\n#endif' + (nr ? '\n\tvec3 nrTx = texture2D( uNR, vUv ).xyz;\n\troughnessFactor = clamp(roughnessFactor * (0.35 + 1.3 * nrTx.z), 0.06, 1.);' : ''))
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n#ifdef PER_VERTEX_PBR\n\tmetalnessFactor = vPbr.x;\n#endif')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (nr ? '\n\tnormal = deckN(normal, nrTx);' : ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vEmi + uGlow * glowMask;\n#ifdef RIM\n\t{ float rimK = 1. - abs(dot(normalize(vViewPosition), normal)); totalEmissiveRadiance += uRim * rimK * rimK * rimK; }\n#endif');
    };
    m.customProgramCacheKey = () => 'neon' + (u.uNR.value && m.userData.fine !== false ? 'N' : '');
    return m;
  }

  // ---------- the deck's textures: 8 m of plates, repeated ----------
  // `map`: red is the plate's shade, green the light in it (a rung across the deck every 4 m, thin circuit runs).
  // `nr`: red and green are the slope of the surface, blue how rough it is.
  function* panels() { // (in parts: the game runs it a part at a time)
    const S = 1024, r = rng(7), mk = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
    const col = mk(S), hgt = mk(S), g = col.getContext('2d'), h = hgt.getContext('2d'), G = v => `rgb(${v | 0},0,0)`, W = v => `rgb(${v | 0},${v | 0},${v | 0})`;
    const rough = mk(S), q = rough.getContext('2d');
    g.fillStyle = G(70); g.fillRect(0, 0, S, S); h.fillStyle = W(60); h.fillRect(0, 0, S, S); q.fillStyle = W(150); q.fillRect(0, 0, S, S);
    const box = (x, y, w, d, v, hh, rr) => { g.fillStyle = G(v); g.fillRect(x, y, w, d); h.fillStyle = W(hh); h.fillRect(x, y, w, d); if (rr != null) { q.fillStyle = W(rr); q.fillRect(x, y, w, d); } };
    // plates: 2 m squares, some split in two or four, each with its own shade, shine and finish
    const plate = (x, y, w, d) => {
      const v = 186 + r() * 52, rr = 70 + r() * 90, kind = r(); box(x + 5, y + 5, w - 10, d - 10, v, 190, rr);
      g.strokeStyle = G(Math.min(255, v + 26)); g.lineWidth = 2; g.strokeRect(x + 7, y + 7, w - 14, d - 14);
      const bolt = (bx, by) => { g.fillStyle = G(95); g.beginPath(); g.arc(bx, by, 5, 0, 7); g.fill(); h.fillStyle = W(240); h.beginPath(); h.arc(bx, by, 4.5, 0, 7); h.fill(); };
      if (w > 60 && d > 60) for (const [a, b] of [[20, 20], [w - 20, 20], [20, d - 20], [w - 20, d - 20]]) bolt(x + a, y + b);
      if (kind < 0.24) { // grip: rows of small raised bars
        for (let j = 38; j < d - 32; j += 15) for (let i = 38; i < w - 36; i += 24) { const o = (j / 15 & 1) * 12; g.fillStyle = G(v + 18); g.fillRect(x + i + o - 6, y + j - 2, 12, 4); h.fillStyle = W(236); h.fillRect(x + i + o - 6, y + j - 2, 12, 4); }
      } else if (kind < 0.36) { // a grille
        box(x + w * 0.24, y + d * 0.24, w * 0.52, d * 0.52, 74, 90, 170); for (let j = 0; j < 7; j++) box(x + w * 0.26, y + d * 0.26 + j * d * 0.07, w * 0.48, d * 0.032, v * 0.8, 200, 90);
      } else if (kind < 0.5) { // a hatch
        g.strokeStyle = G(84); g.lineWidth = 5; h.strokeStyle = W(110); h.lineWidth = 5; for (const c of [g, h]) c.strokeRect(x + w * 0.2, y + d * 0.2, w * 0.6, d * 0.6); box(x + w * 0.44, y + d * 0.68, w * 0.12, 9, 100, 240, 60);
      } else if (kind < 0.62) { g.fillStyle = G(v * 0.86); g.fillRect(x + 12, y + d * 0.44, w - 24, d * 0.12); h.fillStyle = W(150); h.fillRect(x + 12, y + d * 0.44, w - 24, d * 0.12); }
    };
    for (let y = 0; y < S; y += 256) { for (let x = 0; x < S; x += 256) { const k = r(); if (k < 0.5) plate(x, y, 256, 256); else if (k < 0.7) { plate(x, y, 128, 256); plate(x + 128, y, 128, 256); } else if (k < 0.86) { plate(x, y, 256, 128); plate(x, y + 128, 256, 128); } else for (let a = 0; a < 4; a++) plate(x + (a & 1) * 128, y + (a >> 1) * 128, 128, 128); } yield; }
    // wear: scuffs along the way the balls roll, and fine speckle
    for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, L = 20 + r() * 130; g.strokeStyle = `rgba(${r() < 0.6 ? 255 : 60},0,0,${0.05 + r() * 0.1})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y + L); g.stroke(); q.strokeStyle = `rgba(${r() < 0.5 ? '30,30,30' : '230,230,230'},.18)`; q.lineWidth = 2 + r() * 5; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - 0.5) * 12, y + L); q.stroke(); }
    for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, R = 30 + r() * 110, gr = q.createRadialGradient(x, y, 2, x, y, R); gr.addColorStop(0, 'rgba(12,12,12,.75)'); gr.addColorStop(0.6, 'rgba(12,12,12,.4)'); gr.addColorStop(1, 'rgba(12,12,12,0)'); q.fillStyle = gr; q.fillRect(x - R, y - R, R * 2, R * 2); } // damp patches: rain on the plates
    yield;
    // light: two rungs, and circuit runs with cut corners that end in a pad
    g.globalCompositeOperation = 'lighter';
    for (const y of [0, 512]) { g.fillStyle = 'rgb(0,255,0)'; g.fillRect(0, y, S, 8); g.fillStyle = 'rgb(0,60,0)'; g.fillRect(0, y - 12, S, 32); }
    h.fillStyle = W(120); for (const y of [0, 512]) h.fillRect(0, y - 3, S, 14);
    g.lineJoin = 'round';
    for (let k = 0; k < 22; k++) {
      let x = 40 + r() * (S - 80), y = 40 + r() * (S - 80), d = r() * 4 | 0; const P = [[x, y]], D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let s = 0; s < 4; s++) { const L = 26 + r() * 84, c = 14, a = D[d], n = (d + (r() < 0.5 ? 1 : 3)) % 4, b = D[n]; x = Math.max(26, Math.min(S - 26, x + a[0] * L)); y = Math.max(26, Math.min(S - 26, y + a[1] * L)); P.push([x, y]); x = Math.max(26, Math.min(S - 26, x + (a[0] + b[0]) * c)); y = Math.max(26, Math.min(S - 26, y + (a[1] + b[1]) * c)); P.push([x, y]); d = n; }
      for (const [w, v] of [[11, 26], [4, 150]]) { g.strokeStyle = `rgb(0,${v},0)`; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
      for (const p of [P[0], P[P.length - 1]]) { g.fillStyle = 'rgb(0,220,0)'; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill(); }
    }
    yield;
    const tex = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    const map = tex(col); map.anisotropy = 8;
    const N = 512, small = mk(N), c2 = small.getContext('2d'); c2.drawImage(hgt, 0, 0, N, N); const H = c2.getImageData(0, 0, N, N).data; yield; c2.drawImage(rough, 0, 0, N, N); const Q = c2.getImageData(0, 0, N, N), out = Q.data;
    yield;
    const RR = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) RR[i] = out[i * 4];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const at = (a, b) => H[(((b + N) % N) * N + (a + N) % N) * 4], i = (y * N + x) * 4; out[i] = 128 + Math.max(-127, Math.min(127, (at(x - 1, y) - at(x + 1, y)) * 0.8)); out[i + 1] = 128 + Math.max(-127, Math.min(127, (at(x, y + 1) - at(x, y - 1)) * 0.8)); out[i + 2] = RR[y * N + x]; out[i + 3] = 255; }
    c2.putImageData(Q, 0, 0); const nr = tex(small); // (left to blur with distance: far off, bumps only sparkle)
    return { map, nr };
  }

  // ---------- hazards ----------
  // Dark metal with amber paint, hot amber light and white-hot tips; nothing safe is shaped or lit like them.
  const M = {};
  M.pylon = lite => { // stands 1.95 m, 0.45 m round; the thin light above it shows from far off
    const k = new Kit();
    k.add(turn(8, [[0.53, 0], [0.53, 0.05], [0.47, 0.1], [0.4, 0.1]]), { c: PAL.gun });
    k.add(turn(6, [[0.4, 0.08], [0.43, 0.2], [0.43, 0.4], [0.37, 0.45]]), { c: PAL.gun, ao: [0, 0.4, 0.5] });
    k.add(turn(6, [[0.38, 0.45], [0.38, 0.6]]), { c: PAL.amber, e: PAL.hot, f: LIGHT });
    k.add(turn(6, [[0.37, 0.6], [0.43, 0.65], [0.42, 0.98], [0.36, 1.03]]), { c: PAL.gunD });
    k.add(turn(6, [[0.37, 1.03], [0.365, 1.17]]), { c: PAL.amber, e: PAL.hot, f: LIGHT });
    k.add(turn(6, [[0.355, 1.17], [0.41, 1.22], [0.39, 1.36], [0.27, 1.46], [0.2, 1.46]]), { c: PAL.gun });
    k.add(turn(6, [[0.25, 1.46], [0.3, 1.56], [0.001, 1.95]]), { c: PAL.white, e: PAL.blaze, f: LIGHT });
    k.round(6, (K, a) => { const x = Math.sin(a), z = Math.cos(a); // ribs up the corners, then claws round the tip
      K.add(cbox(0.1, 1.12, 0.12, 0.03), { c: PAL.amber, f: PAINT, at: [x * 0.4, 0.78, z * 0.4], r: [0, a, 0], ao: [0.1, 0.8, 0.45] });
      if (!lite) K.add(cbox(0.07, 0.34, 0.07, 0.02), { c: PAL.gun, at: [x * 0.31, 1.53, z * 0.31], r: [-0.22 * z, a, 0.22 * x] });
      if (!lite) K.add(drum(5, 0.035, 0.03, 0.05), { c: PAL.steel, at: [Math.sin(a + 0.5) * 0.475, 0.1, Math.cos(a + 0.5) * 0.475] }); });
    k.add(drum(4, 0.032, 0.014, 2.5), { c: PAL.amber, e: PAL.beam, f: LIGHT, at: [0, 3.2, 0] });
    if (!lite) k.add(hoop(6, 0.07, 0.12, 0.05), { c: PAL.gun, at: [0, 2.12, 0] });
    return k.geo();
  };
  M.slider = lite => { // a roller 1.1 m across and 1.5 m long, its axis along the track; two lit treads show it roll
    const k = new Kit(), n = lite ? 10 : 16;
    k.add(turn(n, [[0.4, -0.75], [0.47, -0.75], [0.51, -0.7], [0.51, 0.7], [0.47, 0.75], [0.4, 0.75]]), { c: PAL.gunD, r: [Math.PI / 2, 0, 0], round: true });
    k.round(8, (K, a, i) => { const hotBar = i % 4 === 0; K.add(cbox(hotBar ? 0.15 : 0.1, 0.09, 1.44, 0.025), { c: hotBar ? PAL.amber : PAL.gun, e: hotBar ? PAL.hot : NONE, f: hotBar ? LIGHT : METAL, at: [Math.sin(a) * 0.515, Math.cos(a) * 0.515, 0], r: [0, 0, -a] }); });
    for (const z of [-0.5, 0, 0.5]) k.add(hoop(n, 0.5, 0.56, z ? 0.1 : 0.13), { c: z ? PAL.amber : PAL.white, e: z ? PAL.hot : PAL.blaze, f: LIGHT, r: [Math.PI / 2, 0, 0], at: [0, 0, z] });
    for (const s of [-1, 1]) { // the ends: a dished hub with spokes and a lit ring
      k.add(new T.CircleGeometry(0.41, n), { c: PAL.black, at: [0, 0, s * 0.68], r: [0, s > 0 ? 0 : Math.PI, 0] });
      k.add(hoop(n, 0.3, 0.35, 0.04), { c: PAL.amber, e: PAL.hot, f: LIGHT, r: [Math.PI / 2, 0, 0], at: [0, 0, s * 0.7] });
      k.add(drum(6, 0.13, 0.1, 0.12), { c: PAL.steel, r: [s * Math.PI / 2, 0, 0], at: [0, 0, s * 0.71] });
      if (!lite) k.round(5, (K, a) => K.add(cbox(0.07, 0.24, 0.05, 0.015), { c: PAL.gun, at: [Math.sin(a) * 0.22, Math.cos(a) * 0.22, s * 0.7], r: [0, 0, -a] }));
    }
    return k.geo();
  };
  M.hammer = lite => { // a wrecking weight, 1.3 m across at its white-hot waist, pointed below
    const k = new Kit();
    k.add(turn(8, [[0.001, -1.0], [0.12, -0.84], [0.3, -0.5], [0.36, -0.5], [0.58, -0.12]]), { c: PAL.gun });
    k.add(turn(8, [[0.56, -0.13], [0.64, -0.1], [0.65, 0.1], [0.56, 0.13]]), { c: PAL.white, e: PAL.blaze, f: LIGHT });
    k.add(turn(8, [[0.58, 0.12], [0.44, 0.34], [0.38, 0.34], [0.26, 0.6], [0.16, 0.66], [0.16, 0.78], [0.001, 0.78]]), { c: PAL.gun });
    k.add(turn(8, [[0.37, -0.42], [0.415, -0.34]]), { c: PAL.amber, e: PAL.hot, f: LIGHT });
    k.add(turn(8, [[0.44, 0.27], [0.4, 0.34]]), { c: PAL.amber, e: PAL.hot, f: LIGHT });
    k.round(8, (K, a) => { a += Math.PI / 8; const x = Math.sin(a), z = Math.cos(a); // plates gripping the waist, and flutes below
      K.add(cbox(0.13, 0.34, 0.12, 0.035), { c: PAL.amber, f: PAINT, at: [x * 0.6, 0, z * 0.6], r: [0, a, 0] });
      if (!lite) K.add(cbox(0.05, 0.42, 0.06, 0.015), { c: PAL.steel, at: [x * 0.29, -0.6, z * 0.29], r: [0, a, 0] }); });
    k.add(new T.TorusGeometry(0.15, 0.045, 6, 12), { c: PAL.amber, e: PAL.hotLow, f: PAINT, at: [0, 0.88, 0], smooth: true });
    return k.geo();
  };
  M.hammerArm = (L, lite) => { // the swinging arm, hanging L metres from its bearing
    const k = new Kit();
    k.add(cbox(0.13, L - 0.2, 0.1, 0.03), { c: PAL.gun, at: [0, -L / 2 - 0.1, 0] });
    for (const z of [-0.056, 0.056]) k.add(cbox(0.055, L - 0.5, 0.02, 0.006), { c: PAL.amber, e: lit(0xffa22e, 1.3), f: LIGHT, at: [0, -L / 2 - 0.1, z] });
    for (let y = 0.55; y < L; y += lite ? 1.6 : 0.8) k.add(cbox(0.19, 0.1, 0.16, 0.03), { c: PAL.amber, f: PAINT, at: [0, -y, 0] });
    k.add(drum(10, 0.26, 0.26, 0.5), { c: PAL.gun, r: [Math.PI / 2, 0, 0] });
    for (const z of [-0.26, 0.26]) { k.add(hoop(10, 0.13, 0.2, 0.03), { c: PAL.amber, e: PAL.hot, f: LIGHT, r: [Math.PI / 2, 0, 0], at: [0, 0, z] }); }
    return k.geo();
  };
  M.gantryPost = lite => { // 6.6 m, with a magenta light line; stands outside the deck
    const k = new Kit();
    k.add(cbox(0.8, 0.22, 0.8, 0.06), { c: PAL.frame, at: [0, 0.02, 0] }); k.add(cbox(0.4, 6.4, 0.46, 0.09), { c: PAL.frame, at: [0, 3.25, 0], ao: [0, 3, 0.5] });
    for (const z of [-0.235, 0.235]) k.add(cbox(0.07, 5.7, 0.02, 0.005), { c: PAL.black, e: PAL.mg, f: LIGHT, at: [0, 3.2, z] });
    if (!lite) for (let y = 0.9; y < 6.2; y += 1.05) k.add(cbox(0.48, 0.09, 0.54, 0.025), { c: PAL.steel, at: [0, y, 0] });
    k.add(cbox(0.62, 0.3, 0.68, 0.08), { c: PAL.frame, at: [0, 6.45, 0] }); k.add(drum(6, 0.09, 0.05, 0.22), { c: PAL.amber, e: PAL.hot, f: LIGHT, at: [0, 6.7, 0] });
    return k.geo();
  };
  M.gantryBeam = () => { // unit: stretched across the deck
    const k = new Kit();
    k.sweep([[-0.34, -0.12], [-0.22, -0.24], [0.22, -0.24], [0.34, -0.12], [0.34, 0.14], [0.2, 0.26], [-0.2, 0.26], [-0.34, 0.14]], () => ({ c: PAL.frame }), { c: PAL.frameD });
    for (const z of [-0.345, 0.345]) k.add(cbox(0.96, 0.05, 0.03, 0.005), { c: PAL.black, e: PAL.mg, f: LIGHT, at: [0, 0.01, z] });
    k.add(cbox(0.96, 0.03, 0.14, 0.005), { c: PAL.black, e: PAL.mgLow, f: LIGHT, at: [0, -0.245, 0] });
    for (let i = 0; i < 7; i++) k.add(cbox(0.012, 0.56, 0.74, 0.004), { c: PAL.steel, at: [-0.45 + i * 0.15, 0.01, 0] });
    return k.geo();
  };
  M.crusher = () => { // unit cube, top at 0: rises out of the deck; from above, stripes and white edges
    const k = new Kit();
    k.add(cbox(1, 1, 1, 0.045), { c: PAL.gunD, at: [0, -0.5, 0] });
    k.add(cbox(1.012, 0.1, 1.012, 0.02), { c: PAL.amber, e: PAL.hot, f: LIGHT, at: [0, -0.88, 0] });
    k.add(cbox(1.012, 0.07, 1.012, 0.02), { c: PAL.amber, e: lit(0xffa22e, 0.9), f: LIGHT, at: [0, -0.46, 0] });
    for (const s of [-1, 1]) { k.add(cbox(1.006, 0.05, 0.1, 0.012), { c: PAL.white, e: PAL.blaze, f: LIGHT, at: [0, -0.021, s * 0.455] });
      for (const x of [-0.36, 0, 0.36]) { k.add(cbox(0.26, 0.26, 0.03, 0.01), { c: PAL.gun, at: [x, -0.24, s * 0.497] }); k.add(cbox(0.26, 0.26, 0.03, 0.01), { c: PAL.gun, at: [x, -0.665, s * 0.497] }); }
      for (const z of [-0.3, 0.02, 0.34]) k.add(cbox(0.03, 0.26, 0.24, 0.01), { c: PAL.gun, at: [s * 0.497, -0.665, z] });
      for (const z of [-1, 1]) k.add(drum(6, 0.07, 0.07, 1), { c: PAL.steel, f: CHROME, at: [s * 0.462, -0.5, z * 0.462] }); }
    // diagonal stripes on top (flat pieces just above it)
    const n = 5; for (let i = 0; i < n; i++) { const x = -0.46 + i * 0.2, P = [x, 0.004, 0.36, x + 0.1, 0.004, 0.36, x + 0.22, 0.004, -0.36, x, 0.004, 0.36, x + 0.22, 0.004, -0.36, x + 0.12, 0.004, -0.36], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); k.add(g, { c: PAL.amberD, e: lit(0xffa22e, 0.16), f: PAINT }); } // (dim: a crusher that is down is safe to roll over)
    return k.geo();
  };
  M.rotorHub = lite => { // 0.45 m round, 1.5 m tall; the arm turns at 0.55
    const k = new Kit(), n = lite ? 8 : 12;
    k.add(turn(n, [[0.52, 0], [0.52, 0.07], [0.45, 0.12], [0.42, 0.12], [0.42, 0.34], [0.46, 0.38]]), { c: PAL.gun, ao: [0, 0.4, 0.5], round: true });
    k.add(turn(n, [[0.38, 0.36], [0.47, 0.38], [0.47, 0.44], [0.38, 0.46]]), { c: PAL.amber, e: PAL.hot, f: LIGHT, round: true });
    k.add(turn(n, [[0.36, 0.44], [0.36, 0.66]]), { c: PAL.steel, f: CHROME, round: true });
    k.add(turn(n, [[0.38, 0.64], [0.47, 0.66], [0.47, 0.72], [0.38, 0.74]]), { c: PAL.amber, e: PAL.hot, f: LIGHT, round: true });
    k.add(turn(n, [[0.4, 0.73], [0.44, 0.78], [0.42, 0.98], [0.3, 1.1], [0.2, 1.1]]), { c: PAL.gun, round: true });
    k.add(turn(6, [[0.24, 1.1], [0.27, 1.18], [0.001, 1.5]]), { c: PAL.white, e: PAL.blaze, f: LIGHT });
    k.round(6, (K, a) => K.add(cbox(0.1, 0.2, 0.08, 0.02), { c: PAL.amber, f: PAINT, at: [Math.sin(a) * 0.43, 0.88, Math.cos(a) * 0.43], r: [0, a, 0] }));
    if (!lite) k.round(8, (K, a) => K.add(drum(5, 0.035, 0.03, 0.05), { c: PAL.steel, at: [Math.sin(a) * 0.48, 0.09, Math.cos(a) * 0.48] }));
    return k.geo();
  };
  M.rotorArm = lite => { // unit: 1 long from the hub along +x, 0.32 m tall; the tip pokes a little past the end
    const k = new Kit();
    k.add(cbox(0.92, 0.22, 0.24, 0.05), { c: PAL.gun, at: [0.5, 0, 0] });
    for (const z of [-0.13, 0.13]) { k.add(cbox(0.7, 0.09, 0.05, 0.015), { c: PAL.amber, e: PAL.hot, f: LIGHT, at: [0.55, 0.0, z] }); }
    k.add(cbox(0.8, 0.05, 0.12, 0.015), { c: PAL.amber, e: PAL.hot, f: LIGHT, at: [0.52, 0.125, 0] });
    for (let i = 0; i < (lite ? 3 : 5); i++) k.add(cbox(0.04, 0.34, 0.36, 0.04), { c: PAL.amber, f: PAINT, at: [0.24 + i * (lite ? 0.32 : 0.165), 0, 0] });
    k.add(cbox(0.07, 0.38, 0.4, 0.03), { c: PAL.gun, at: [0.965, 0, 0] });
    k.add(new T.ConeGeometry(0.15, 0.12, 6), { c: PAL.white, e: PAL.blaze, f: LIGHT, r: [0, 0, -Math.PI / 2], at: [1.05, 0, 0] });
    return k.geo();
  };
  M.wall = () => { // unit: a piece of the moving wall, 1 wide, 0 to 1 high
    const k = new Kit();
    k.sweep([[-0.5, 0], [0.5, 0], [0.5, 0.14], [0.4, 0.2], [0.4, 0.84], [-0.4, 0.84], [-0.4, 0.2], [-0.5, 0.14]], i => ({ c: i === 3 || i === 5 ? PAL.gunD : PAL.gun, ao: [0, 0.6, 0.5] }), { c: PAL.gun });
    k.add(cbox(1, 0.12, 1.04, 0.03), { c: PAL.amber, e: PAL.hot, f: LIGHT, at: [0, 0.93, 0] });
    for (const z of [-0.42, 0.42]) k.add(cbox(1, 0.05, 0.08, 0.012), { c: PAL.amber, e: lit(0xffa22e, 0.9), f: LIGHT, at: [0, 0.46, z] });
    for (let i = 0; i < 4; i++) k.add(cbox(0.05, 0.66, 0.96, 0.015), { c: PAL.amber, f: PAINT, at: [-0.4 + i * 0.267, 0.51, 0] });
    return k.geo();
  };
  M.wallEnd = () => { // the white post on each side of the gap
    const k = new Kit();
    k.add(cbox(0.12, 1.5, 0.52, 0.03), { c: PAL.white, e: PAL.blaze, f: LIGHT, at: [0, 0.9, 0] });
    k.add(cbox(0.2, 0.18, 0.66, 0.04), { c: PAL.gun, at: [0, 0.09, 0] }); k.add(cbox(0.18, 0.1, 0.62, 0.03), { c: PAL.gun, at: [0, 1.68, 0] });
    return k.geo();
  };

  // ---------- the skyway's structure ----------
  M.slab = () => { // unit: a tilting slab, 1 wide and long, top at 0; its long edges glow like the deck's
    const k = new Kit();
    k.add(cbox(1, 0.72, 1, 0.03), { c: lin(0x342c63), at: [0, -0.375, 0] }); k.add(cbox(0.7, 0.3, 0.86, 0.05), { c: PAL.frameD, at: [0, -0.84, 0] });
    for (const s of [-1, 1]) { k.add(cbox(0.045, 0.06, 0.99, 0.01), { c: lin(0x0a2a3a), e: PAL.cy, f: LIGHT, at: [s * 0.478, -0.024, 0] }); k.add(cbox(0.9, 0.05, 0.03, 0.008), { c: lin(0x0a2a3a), e: PAL.cyLow, f: LIGHT, at: [0, -0.02, s * 0.482] }); }
    return k.geo();
  };
  M.slabTop = () => { const g = new T.PlaneGeometry(0.9, 0.93); g.rotateX(-Math.PI / 2); g.translate(0, 0.008, 0); const n = g.attributes.position.count, u = g.attributes.uv; for (let i = 0; i < n; i++) u.setXY(i, u.getX(i) * 0.45, u.getY(i) * 0.45); return g; };
  M.pier = lite => { // under the deck: a crossbeam on a tall column, stayed by two struts, light lines front and back
    const k = new Kit();
    k.add(cbox(1.9, 0.34, 1.3, 0.1), { c: PAL.frame, at: [0, -0.17, 0] });
    k.add(turn(8, [[0.36, -90], [0.36, -9], [0.44, -8.6], [0.44, -7.6], [0.36, -7.2], [0.36, -1.6], [0.7, -0.4], [0.7, -0.3]]), { c: PAL.frameD });
    for (const z of [-0.4, 0.4]) k.add(cbox(0.1, 88, 0.06, 0.01), { c: PAL.black, e: z < 0 ? lit(0x2be4ff, 0.8) : lit(0xff3fb0, 0.7), f: LIGHT, at: [0, -45.4, z] });
    for (const s of [-1, 1]) k.bar([s * 0.85, -0.3, 0], [s * 0.36, -7.6, 0], 0.07, { c: PAL.frame });
    if (!lite) for (let y = -16; y > -60; y -= 14) k.add(hoop(8, 0.34, 0.5, 0.3), { c: PAL.frame, at: [0, y, 0] });
    return k.geo();
  };
  M.mast = lite => { // a lattice mast from far below to 52 m up, ringed with level lights every 4 m
    const k = new Kit(), W = 0.42, lo = -72, hi = 52, C = [[-W, -W], [W, -W], [W, W], [-W, W]], mc = { c: PAL.frame };
    for (const [x, z] of C) k.add(new T.BoxGeometry(0.1, hi - lo + 1, 0.1), { c: PAL.frame, at: [x, (hi + lo) / 2, z] });
    let i = 0;
    for (let y = lo + 2; y <= hi; y += 4, i++) {
      const pink = i & 1, e = pink ? lit(0xff3fb0, 1.25) : lit(0x2be4ff, 1.15);
      k.add(hoop(lite ? 4 : 8, 0.66, 0.84, 0.1), { c: PAL.black, e, f: LIGHT, at: [0, y, 0], r: [0, Math.PI / 8, 0] });
      if (!lite) { k.add(hoop(8, 0.56, 0.67, 0.2), { c: PAL.frame, e: e.clone().multiplyScalar(0.12), at: [0, y, 0], r: [0, Math.PI / 8, 0] });
        if (y > -38) for (let s = 0; s < 4; s++) { const a = C[s], b = C[(s + 1) % 4], f = (i + s) & 1; k.bar([f ? a[0] : b[0], y, f ? a[1] : b[1]], [f ? b[0] : a[0], y + 4, f ? b[1] : a[1]], 0.035, mc, 3); } }
    }
    k.add(turn(4, [[0.5, hi], [0.34, hi + 1.4], [0.06, hi + 5]]), { c: PAL.frame, r: [0, Math.PI / 4, 0] }); k.add(drum(5, 0.12, 0.12, 0.3), { c: PAL.amber, e: lit(0xff4038, 2), f: LIGHT, at: [0, hi + 5.1, 0] });
    return k.geo();
  };
  M.lamp = lite => { // the plumb lamps along every drop edge
    const k = new Kit(); if (!lite) k.add(new T.BoxGeometry(0.15, 0.1, 0.15), { c: PAL.frame, at: [0, 0.0, 0] });
    k.add(new T.BoxGeometry(0.075, 0.66, 0.075), { c: PAL.black, e: PAL.lamp, f: LIGHT, at: [0, 0.38, 0] }); if (!lite) k.add(new T.BoxGeometry(0.12, 0.06, 0.12), { c: PAL.frame, at: [0, 0.74, 0] });
    return k.geo();
  };
  M.archPost = lite => { // one side of an arch over the deck (it leans in along +x); its light takes the arch's colour
    const k = new Kit(), P = [[0, -0.7], [0, 5.0], [0.7, 6.1]];
    for (let i = 0; i < 2; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], r = [0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])];
      k.add(cbox(0.24, L + 0.08, 0.34, 0.06), { c: PAL.frame, at, r }); for (const z of [-0.175, 0.175]) k.add(cbox(0.06, L, 0.02, 0.004), { c: PAL.black, e: new T.Color(1.2, 1.2, 1.2), f: LIGHT, at: [at[0], at[1], z], r }); }
    k.add(cbox(0.42, 0.26, 0.56, 0.07), { c: PAL.frame, at: [0, -0.5, 0] }); if (!lite) { k.add(cbox(0.34, 0.2, 0.44, 0.05), { c: PAL.steel, at: [0.02, 5.05, 0] }); for (const y of [1.0, 2.6]) k.add(cbox(0.1, 0.5, 0.2, 0.03), { c: PAL.steel, at: [-0.13, y, 0] }); }
    return k.geo();
  };
  M.archBeam = () => { // unit: across the top
    const k = new Kit(); k.sweep([[-0.17, -0.07], [-0.09, -0.12], [0.09, -0.12], [0.17, -0.07], [0.17, 0.07], [0.09, 0.12], [-0.09, 0.12], [-0.17, 0.07]], () => ({ c: PAL.frame }), { c: PAL.frame });
    for (const z of [-0.175, 0.175]) k.add(cbox(1, 0.06, 0.02, 0.004), { c: PAL.black, e: new T.Color(1.2, 1.2, 1.2), f: LIGHT, at: [0, 0, z] });
    return k.geo();
  };
  M.gatePost = () => { // the 500 m gate: a finned pylon 8 m tall (the wing points along +x)
    const k = new Kit();
    k.add(cbox(1.0, 0.5, 1.1, 0.12), { c: PAL.frame, at: [0, 0.1, 0] }); k.add(cbox(0.5, 8, 0.5, 0.1), { c: PAL.frame, at: [0, 4, 0], ao: [0, 4, 0.55] });
    for (const z of [-0.26, 0.26]) { k.add(cbox(0.12, 7.2, 0.03, 0.006), { c: PAL.black, e: PAL.cy, f: LIGHT, at: [0, 4.1, z] }); for (const x of [-0.17, 0.17]) k.add(cbox(0.03, 6.4, 0.03, 0.006), { c: PAL.black, e: PAL.cyLow, f: LIGHT, at: [x, 4.1, z] }); }
    for (let i = 0; i < 5; i++) { const s = 1 - i * 0.14; k.add(cbox(0.9 * s, 0.09, 0.5, 0.03), { c: PAL.steel, at: [0.45 * s, 2.6 + i * 1.1, 0], r: [0, 0, 0.5] }); }
    k.add(cbox(0.8, 0.5, 0.8, 0.12), { c: PAL.frame, at: [0, 8.2, 0] }); k.add(turn(4, [[0.24, 8.4], [0.03, 10.2]]), { c: PAL.steel }); k.add(drum(5, 0.07, 0.07, 0.2), { c: PAL.pink, e: PAL.mg, f: LIGHT, at: [0, 10.3, 0] });
    return k.geo();
  };
  M.gateBeam = () => { // unit: the truss across the gate
    const k = new Kit(), fr = { c: PAL.frame };
    for (const y of [-0.24, 0.36]) for (const z of [-0.26, 0.26]) k.add(cbox(1, 0.13, 0.13, 0.03), Object.assign({ at: [0, y, z] }, fr));
    for (let i = 0; i < 12; i++) for (const z of [-0.26, 0.26]) { const x0 = -0.5 + i / 12, x1 = x0 + 1 / 12, up = i & 1; k.bar([x0, up ? -0.24 : 0.36, z], [x1, up ? 0.36 : -0.24, z], 0.03, { c: PAL.steel }, 4); }
    for (const z of [-0.34, 0.34]) k.add(cbox(1, 0.07, 0.03, 0.006), { c: PAL.black, e: PAL.mg, f: LIGHT, at: [0, -0.24, z] });
    return k.geo();
  };
  M.shard = () => { // a cut crystal 0.8 m tall: every face its own brightness, so it glitters as it turns
    const k = new Kit(), g = turn(6, [[0.001, -0.4], [0.17, -0.13], [0.26, 0.05], [0.13, 0.27], [0.001, 0.4]]).toNonIndexed(), r = rng(5), p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 9) { const t = new T.BufferGeometry(); t.setAttribute('position', new T.Float32BufferAttribute(p.slice(i, i + 9), 3)); const a = r(); k.add(t, { c: lin(a > 0.75 ? 0xffa8e4 : 0xf04fbe), e: lit(a > 0.8 ? 0xff8ade : 0xff1fa8, a > 0.8 ? 1.25 : 0.12 + a * 0.75), f: [0.35, 0.1] }); }
    return k.geo();
  };

  // ---------- the ball ----------
  // A marble (its pattern is drawn in index.html) in a steel cage: two bands round it that cross at two hubs, each with
  // a groove of light in the marble's own colour, so the roll always shows. Radius 0.5; the bands stand 1 cm proud.
  M.ballCage = () => {
    const k = new Kit(), n = 56;
    for (const r of [[0, 0, 0], [0, 0, Math.PI / 2]]) k.add(turn(n, [[0.47, -0.062], [0.5, -0.062], [0.511, -0.05], [0.511, -0.024], [0.499, -0.02], [0.499, 0.02], [0.511, 0.024], [0.511, 0.05], [0.5, 0.062], [0.47, 0.062]]), { c: PAL.steel, f: CHROME, r, round: true });
    for (const s of [-1, 1]) { k.add(turn(20, [[0.115, -0.03], [0.115, 0.0], [0.1, 0.016], [0.075, 0.018], [0.07, 0.008], [0.045, 0.008], [0.04, 0.02], [0.001, 0.024]]), { c: PAL.steel, f: CHROME, r: [s * Math.PI / 2, 0, 0], at: [0, 0, s * 0.503], round: true });
      k.round(6, (K, a) => K.add(drum(6, 0.0105, 0.009, 0.012), { c: PAL.gunD, r: [Math.PI / 2, 0, 0], at: [Math.sin(a) * 0.09, Math.cos(a) * 0.09, s * 0.521] })); }
    return k.geo();
  };
  M.ballLight = () => { // plain shape: one glowing colour, set by the marble
    const k = new Kit(), n = 56; for (const r of [[0, 0, 0], [0, 0, Math.PI / 2]]) k.add(turn(n, [[0.5035, -0.02], [0.5035, 0.02]]), { r });
    for (const s of [-1, 1]) k.add(turn(20, [[0.0725, 0], [0.0425, 0]]), { r: [s * Math.PI / 2, 0, 0], at: [0, 0, s * 0.5135] });
    return k.geo();
  };

  window.Skyway = { mat, panels, models: M, PAL, lin, lit, rng };
})();
