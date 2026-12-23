/*
 * Powder Flip: the mountain you see. Turns the core's height(x, d) and its lists of things into meshes, 48 metres at a time, a few
 * rows a frame so nothing ever hitches, and throws away what's behind you. Nothing here changes how the game plays.
 * three.js places: x is x, y is y, and down the mountain is -z (so z = -d). A core angle a is rotation.y = -a.
 */
(function () {
  'use strict';
  const PF = window.PF, T = window.THREE, MK = window.MK, { clamp, lerp, smooth, rng } = PF, PI = Math.PI, TAU = PI * 2;
  const CH = 48, SW = 128; // chunk length; metres across that carry baked shadows

  // ---------- shapes ----------
  function geom(P, C, I, surf) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const n = P.length / 3, s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { s[i * 3] = surf ? surf[0] : 0.95; s[i * 3 + 2] = surf ? surf[2] || 0 : 0; } g.setAttribute('surf', new T.BufferAttribute(s, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  const SNOW = [0.90, 0.925, 0.965];
  // a fir under a load of snow: skirts of branches, each with a white back, green tips and a dark underside
  function fir(seed, hi, slim) {
    const r = rng(seed), P = [], C = [], I = [], H = 8, tiers = hi ? 7 : 4, n = hi ? 13 : 7, v = (x, y, z, c) => { P.push(x, y, z); C.push(c[0], c[1], c[2]); return P.length / 3 - 1; };
    const dark = PF.lin('#16322f'), mid = PF.lin('#2c5748'), tip = PF.lin('#5f8a78'), bark = PF.lin('#4a342a');
    const b0 = []; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b0.push([v(Math.cos(a) * 0.22, -1.2, Math.sin(a) * 0.22, bark), v(Math.cos(a) * 0.15, 1.6, Math.sin(a) * 0.15, bark)]); } for (let k = 0; k < 5; k++) { const a = b0[k], b = b0[(k + 1) % 5]; I.push(a[0], a[1], b[0], b[0], a[1], b[1]); }
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1), y0 = lerp(0.55, H - 1.35, Math.pow(f, 0.92)), rad = lerp(2.05, 0.42, Math.pow(f, 0.85)) * (slim ? 0.74 : 1), th = lerp(2.0, 1.45, f) * (hi ? 1 : 1.45), tw = r() * TAU, wob = 0.1 * rad, ox = (r() - 0.5) * wob, oz = (r() - 0.5) * wob;
      const ap = v(ox, y0 + th, oz, SNOW), A = [], B = [], U = [];
      for (let k = 0; k < n * 2; k++) {
        const a = tw + k / (n * 2) * TAU, out = k % 2 === 0, j = 0.86 + r() * 0.28, R = rad * (out ? 1 : 0.66) * j, load = r();
        A.push(v(ox + Math.cos(a) * R * 0.56, y0 + th * (0.36 + (out ? 0.10 : -0.04)), oz + Math.sin(a) * R * 0.56, MK.mix(SNOW, mid, out ? 0.02 + 0.1 * load : 0.55)));
        B.push(v(ox + Math.cos(a) * R, y0 - (out ? 0.16 : -0.12) * rad * (0.6 + 0.6 * load), oz + Math.sin(a) * R, out ? (load > 0.72 ? tip : MK.mix(SNOW, tip, 0.18 + 0.3 * load)) : mid));
        if (hi || out) U.push(v(ox + Math.cos(a) * R * 0.25, y0 + th * 0.13, oz + Math.sin(a) * R * 0.25, dark)); else U.push(U[U.length - 1]);
      }
      const m = n * 2; for (let k = 0; k < m; k++) { const q = (k + 1) % m; I.push(ap, A[q], A[k], A[k], A[q], B[k], A[q], B[q], B[k]); I.push(B[k], B[q], U[k]); if (U[q] !== U[k]) I.push(B[q], U[q], U[k]); }
    }
    return geom(P, C, I);
  }
  function rock(seed) { const n = MK.noise(seed), g = MK.facet(MK.blob(12, 8, (d) => { const k = 1 + 0.42 * n(d[0] * 1.3 + 3, d[1] * 1.3, d[2] * 1.3) + 0.14 * n(d[0] * 3.4, d[1] * 3.4 + 5, d[2] * 3.4); return [d[0] * k * 1.15, d[1] * k * 1.05 + 0.25, d[2] * k]; })); return MK.paint(g, (x, y, z) => MK.mix('#3b3d4a', '#6a6068', clamp(0.5 + 0.5 * n(x * 2, y * 5, z * 2), 0, 1)), { r: 0.9 }); }
  function shard(seed) { const r = rng(seed), L = []; for (let i = 0; i < 6; i++) { const a = r() * TAU, R = i ? 0.32 + r() * 0.3 : 0, h = i ? 0.7 + r() * 0.9 : 2.1, w = i ? 0.2 + r() * 0.12 : 0.34; L.push(MK.at(MK.facet(MK.turn([[w, -0.4], [w * 1.08, h * 0.55], [0, h]], 5)), Math.cos(a) * R, 0, Math.sin(a) * R, Math.sin(a) * 0.4 * (i ? 1 : 0.2), r() * 3, -Math.cos(a) * 0.4 * (i ? 1 : 0.2))); } return MK.paint(MK.join(L), '#9fe3f0', { r: 0.12 }); }
  function pillar(seed) { const n = MK.noise(seed), P = []; for (let i = 0; i <= 14; i++) { const t = i / 14, y = -1 + t * 20; P.push([0.62 + 1.5 * Math.pow(Math.abs(t - 0.42) * 1.72, 2.2) + 0.12 * n(0, t * 9, 1), y]); } const g = MK.facet(MK.turn(P, 11)), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = n(q.getX(i) * 0.8, q.getY(i) * 0.35, q.getZ(i) * 0.8) * 0.3; q.setXYZ(i, q.getX(i) * (1 + a), q.getY(i), q.getZ(i) * (1 + a)); } MK.facet(g); g.computeVertexNormals(); return MK.paint(g, '#8fdcec', { r: 0.12 }); }
  function wand() { return MK.join([MK.paint(MK.at(MK.turn([[0.035, -0.8], [0.026, 2.1], [0, 2.12]], 5), 0, 0, 0), '#8a6a45', { r: 0.8 }), MK.paint(MK.at(MK.turn([[0.05, 1.5], [0.045, 2.14], [0, 2.18]], 6), 0, 0, 0), '#ff5a26', { r: 0.6 })]); }

  // the cheap parts houses are made of: a plain box, and a log (eight sides, seen from outside only)
  const bx = (w, h, d) => { const g = new T.BoxGeometry(w, h, d); g.deleteAttribute('uv'); return g; };
  const log = (w, h, d, n) => { const alongX = w > d, len = alongX ? w : d, th = alongX ? d : w, P = [], I = [], k = n || 6; for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * TAU, u = Math.cos(a) * th * 0.55, v = Math.sin(a) * h * 0.56; for (const e of [-0.5, 0.5]) alongX ? P.push(e * len, v, u) : P.push(u, v, e * len); } for (let i = 0; i < k; i++) { const a = i * 2, b = (i + 1) % k * 2; if (alongX) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); if (i > 1) { if (alongX) I.push(0, i * 2 - 2, i * 2, 1, i * 2 + 1, i * 2 - 1); else I.push(0, i * 2, i * 2 - 2, 1, i * 2 - 1, i * 2 + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  // log walls: rounded logs one above another. Windows glow by the light's lamp number
  function win(L, x, y, z, w, h, ry) { const on = '#ffc36b'; L.push(MK.paint(MK.at(bx(w + 0.24, h + 0.24, 0.14), x, y, z, 0, ry, 0), '#e9e2d4', { r: 0.8 })); L.push(MK.paint(MK.at(bx(w, h, 0.18), x, y, z, 0, ry, 0), on, { r: 0.3, e: 0.85 })); L.push(MK.paint(MK.at(bx(0.06, h, 0.22), x, y, z, 0, ry, 0), '#6b3f2a', { r: 0.8 })); L.push(MK.paint(MK.at(bx(w, 0.06, 0.22), x, y, z, 0, ry, 0), '#6b3f2a', { r: 0.8 })); L.push(MK.paint(MK.at(bx(w + 0.3, 0.13, 0.34), x, y - h / 2 - 0.1, z, 0, ry, 0), '#eef3fa', { r: 0.95 })); }
  function logs(L, w, d, y0, y1, c) { const h = 0.42; for (let y = y0; y < y1; y += h) { const q = MK.mix(c, '#2a1712', 0.12 + 0.22 * ((Math.sin(y * 91.7) + 1) / 2)); for (const s of [-1, 1]) { L.push(MK.paint(MK.at(log(0.36, h * 1.02, d + 0.7), s * w / 2, y + h / 2, 0), q, { r: 0.85 })); L.push(MK.paint(MK.at(log(w + 0.7, h * 1.02, 0.36), 0, y + h / 2 + 0.02, s * d / 2), q, { r: 0.85 })); } } }
  function gable(L, w, d, y, rise, th, over) { // two slabs of snow on dark eaves, and the triangles of wall under them
    const hw = w / 2 + over, a = Math.atan2(rise, w / 2), len = Math.hypot(hw, hw * rise / (w / 2)); for (const s of [-1, 1]) { const cx = s * hw / 2, cy = y + rise - Math.abs(cx) * rise / (w / 2); L.push(MK.paint(MK.at(bx(len, 0.16, d + over * 2), cx, cy, 0, 0, 0, -s * a), '#4a2d22', { r: 0.8 })); L.push(MK.paint(MK.at(MK.box(len + 0.16, th, d + over * 2 + 0.22, th * 0.46, 2), cx, cy + th * 0.56, 0, 0, 0, -s * a), '#f2f5fa', { r: 0.95 })); }
    for (const s of [-1, 1]) L.push(MK.paint(MK.at(MK.slab([[-w / 2, 0], [w / 2, 0], [0, rise]], 0.2, 0.02), 0, y, s * d / 2), '#5d3a2a', { r: 0.85 }));
  }
  function cabin(k) {
    const L = [], c = ['#7c4a30', '#8a5636', '#6e4334'][k], w = 6.4, d = 7.4, h = 3.5 + k * 0.5; logs(L, w, d, -2.2, h, c); gable(L, w, d, h, 2.7, 0.62, 0.85);
    for (const s of [-1, 1]) { win(L, s * (w / 2 + 0.14), 1.9, -1.8, 1.15, 1.25, PI / 2); win(L, s * (w / 2 + 0.14), 1.9, 1.7, 1.15, 1.25, PI / 2); }
    win(L, -1.5, 1.9, d / 2 + 0.14, 1.1, 1.2, 0); win(L, 0, h + 1.0, d / 2 + 0.06, 0.8, 0.8, 0); L.push(MK.paint(MK.at(bx(1.15, 2.2, 0.2), 1.4, 0.9, d / 2 + 0.16), ['#a8442b', '#2f5f73', '#3c6b52'][k], { r: 0.7 }));
    L.push(MK.paint(MK.at(bx(0.95, 2.6, 0.95), 1.7, h + 2.2, -1.6), '#6f6a70', { r: 0.9 })); L.push(MK.paint(MK.at(MK.box(1.25, 0.4, 1.25, 0.18, 2), 1.7, h + 3.6, -1.6), '#f2f5fa', { r: 0.95 }));
    return MK.join(L);
  }
  function lamp() { const L = [MK.paint(MK.turn([[0.11, -1], [0.08, 0.4], [0.06, 3.4], [0, 3.42]], 7), '#27303f', { r: 0.6 }), MK.paint(MK.at(bx(0.42, 0.52, 0.42), 0, 3.66, 0), '#ffb858', { r: 0.4, e: 1 }), MK.paint(MK.at(MK.turn([[0.36, 0], [0.3, 0.14], [0.06, 0.34], [0, 0.36]], 8), 0, 3.92, 0), '#eef3fa', { r: 0.9 })]; for (const s of [-1, 1]) for (const q of [-1, 1]) L.push(MK.paint(MK.at(bx(0.05, 0.56, 0.05), s * 0.2, 3.66, q * 0.2), '#27303f', { r: 0.6 })); return MK.join(L); }

  // ---------- the world ----------
  class World {
    constructor(M, scene, q, G) {
      this.M = M; this.scene = scene; this.q = q; this.G = G; this.g = new T.Group(); scene.add(this.g); this.ch = new Map(); this.jobs = []; this.start(); this.free = []; this.feats = new Map(); this.view = q > 1 ? 11 : q > 0 ? 10 : 7;
      const c = [], step = q > 0 ? 1.7 : 2.6, edge = 40; for (let u = step / 2; u < edge; u += step) c.push(u); for (let u = edge + 2, s = 4; u < 112; u += s, s *= 1.3) c.push(u); c.push(118);
      this.u = c.slice().reverse().map((v) => -v).concat(c); this.nc = this.u.length; this.rs = q > 0 ? 1.5 : 2.4; this.nr = Math.round(CH / this.rs) + 1;
      const I = []; for (let j = 0; j < this.nr - 1; j++) for (let i = 0; i < this.nc - 1; i++) { const a = j * this.nc + i, b = a + 1, e = a + this.nc, f = e + 1; I.push(a, b, e, b, f, e); } this.index = new T.BufferAttribute(new Uint16Array(I), 1);
      this.H = new Float32Array((this.nr + 2) * this.nc); this.X = new Float32Array((this.nr + 2) * this.nc);
    }
    // strings of pennants down both sides of the start, and three across it: the first things to go past you
    start() {
      const M = this.M, P = [], C = [], I = [], cs = ['#ff6a2c', '#f7f2ea', '#22315a', '#ffb066'].map((c) => PF.lin(c)), rope = PF.lin('#3a3340'), wood = PF.lin('#8a6a45'), v = (p, c) => { P.push(p[0], p[1], p[2]); C.push(c[0], c[1], c[2]); return P.length / 3 - 1; };
      const tri = (a, b, c, k) => { const i = v(a, k), j = v(b, k), l = v(c, k); I.push(i, j, l); const m = v(a, k), n = v(b, k), o = v(c, k); I.push(m, o, n); }, quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
      const line = (a, b, n, sag, h) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; quad(p, q, [q[0], q[1] - 0.03, q[2]], [p[0], p[1] - 0.03, p[2]], rope); const m = (k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k) - 0.02, lerp(p[2], q[2], k)], e = m(0.5); e[1] -= h * (0.9 + 0.2 * Math.sin(i * 7.3)); e[0] += 0.1 * Math.sin(i * 3.1); tri(m(0.16), m(0.84), e, cs[i % 4]); p = q; } };
      const post = (x, d, h) => { const y = M.height(x, d), r = 0.055, z = -d; for (let k = 0; k < 4; k++) { const a = k * PI / 2, b = a + PI / 2; quad([x + Math.cos(a) * r, y - 1, z + Math.sin(a) * r], [x + Math.cos(b) * r, y - 1, z + Math.sin(b) * r], [x + Math.cos(b) * r, y + h, z + Math.sin(b) * r], [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], wood); } return [x, y + h, z]; };
      for (const s of [-1, 1]) { let p = null; for (let d = 12; d <= 150; d += 9) { const q = post(M.at(M.C, d) + s * (M.at(M.W, d) * 0.62 + 1.5), d, 1.55); if (p) line(p, q, 9, 0.3, 0.42); p = q; } }
      for (const d of [34, 78, 124]) { const w = M.at(M.W, d) + 2, c = M.at(M.C, d); line(post(c - w, d, 5.4), post(c + w, d, 5.4), 30, 1.5, 0.62); }
      this.st = new T.Mesh(geom(P, C, I), this.G.mWood); this.st.frustumCulled = false; this.g.add(this.st);
    }
    static kit() { // shapes and materials shared by every run
      const L = { fir: [fir(3, 1, 0), fir(8, 1, 1)], firLo: [fir(3, 0, 0), fir(8, 0, 1)], rock: [rock(4), rock(11)], shard: shard(5), pillar: pillar(2), cabin: [cabin(0), cabin(1), cabin(2)], lamp: lamp(), wand: wand() };
      L.mTree = PF.propMat({ rim: 0.8 }); L.mRock = PF.propMat({ cap: 1, rim: 0.3 }); L.mIce = PF.propMat({ ice: 1 }); L.mWood = PF.propMat({ rim: 0.4 }); L.mIce2 = PF.propMat({ ice: 1, side: T.DoubleSide });
      L.mGlow = new T.ShaderMaterial({ uniforms: Object.assign(PF.std(), { uPx: { value: 600 } }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 aG; varying vec3 vC; varying float vF; uniform float uPx, uT; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float l = -m.z; gl_PointSize = min(220.0, aG.w * uPx / l); vC = aG.rgb * (0.9 + 0.1 * sin(uT * 3.0 + position.x * 7.0)); vF = exp(-l * 0.0045) * smoothstep(0.8, 4.0, l); }',
        fragmentShader: 'varying vec3 vC; varying float vF; uniform float uLamp; void main() { vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.6) * 0.55 + smoothstep(0.16, 0.05, r) * 0.9; gl_FragColor = vec4(vC * a * vF * smoothstep(0.05, 0.8, uLamp), 1.0); }' });
      L.mShaft = new T.ShaderMaterial({ uniforms: PF.std(), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 v; varying vec3 vN, vW; void main() { v = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'varying vec2 v; varying vec3 vN, vW; uniform float uCave; void main() { vec3 V = cameraPosition - vW; float l = length(V); float f = pow(abs(dot(vN, V / l)), 1.6) * smoothstep(0.0, 0.3, v.y) * (0.35 + 0.65 * v.y) * exp(-l * 0.006) * smoothstep(2.0, 12.0, l); gl_FragColor = vec4(vec3(0.42, 0.78, 0.86) * f * 0.20 * uCave, 1.0); }' });
      L.mBuilt = PF.snowMat(1, true); L.shaft = new T.CylinderGeometry(2.1, 4.6, 26, 18, 1, true);
      const wt = new T.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1, T.RGBAFormat); wt.needsUpdate = true; L.white = wt; return L;
    }
    newChunk() {
      const n = this.nr * this.nc, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aux', new T.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(this.index);
      const cv = document.createElement('canvas'); cv.width = this.q > 1 ? 512 : 320; cv.height = this.q > 1 ? 192 : 128; const tx = new T.CanvasTexture(cv); tx.flipY = false; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter;
      const m = PF.snowMat(this.q, false); m.uniforms.tShade.value = tx; const c = { mesh: new T.Mesh(g, m), cv, x: cv.getContext('2d'), tx, inst: {}, extra: [] }; c.mesh.frustumCulled = true; c.mesh.matrixAutoUpdate = true; return c;
    }
    inst(c, key, geo, mat, cap) {
      let m = c.inst[key]; if (!m) { const g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setAttribute('iTint', new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); m = c.inst[key] = new T.InstancedMesh(g, mat, cap); m.userData.cap = cap; m.frustumCulled = false; this.g.add(m); }
      m.count = 0; m.visible = false; return m;
    }
    add(m, x, y, z, ry, sx, sy, sz, tint, sun) {
      if (m.count >= m.userData.cap) return; const i = m.count++, c = Math.cos(ry), s = Math.sin(ry), e = m.instanceMatrix.array, o = i * 16; e[o] = c * sx; e[o + 1] = 0; e[o + 2] = -s * sx; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = sy; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = s * sz; e[o + 9] = 0; e[o + 10] = c * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
      const t = m.geometry.attributes.iTint.array; t[i * 4] = t[i * 4 + 1] = t[i * 4 + 2] = tint; t[i * 4 + 3] = sun; m.visible = true;
    }
    // ---- building a chunk, in steps ----
    *build(c, k) {
      const M = this.M, d0 = k * CH, nc = this.nc, nr = this.nr, H = this.H, X = this.X; M.ensure(d0 + CH + 60); c.k = k; c.d0 = d0; const Y0 = c.Y0 = M.height(M.at(M.C, d0 + 24), d0 + 24), xm = c.xm = M.at(M.C, d0 + 24);
      for (let j = -1; j <= nr; j++) { const d = d0 + j * this.rs, C = M.at(M.C, d); for (let i = 0; i < nc; i++) { const q = (j + 1) * nc + i, x = C + this.u[i]; X[q] = x; H[q] = M.height(x, d); } if (j % 3 === 2) yield; }
      const P = c.mesh.geometry.attributes.position.array, N = c.mesh.geometry.attributes.normal.array, A = c.mesh.geometry.attributes.aux.array; let lo = 1e9, hi = -1e9;
      for (let j = 0; j < nr; j++) {
        const d = d0 + j * this.rs, ice = smooth(0.45, 0.95, M.at(M.ice, d)), W = M.at(M.W, d), rd = M.at(M.rd, d), fl = M.at(M.Y, d), gaps = (M.bf[d >> 5] || []).filter((f) => f.t === 'g'), cave = M.at(M.cv, d);
        for (let i = 0; i < nc; i++) {
          const q = (j + 1) * nc + i, o = (j * nc + i) * 3, a = (j * nc + i) * 4, l = i ? q - 1 : q, r = i < nc - 1 ? q + 1 : q, y = H[q]; P[o] = X[q] - xm; P[o + 1] = y - Y0; P[o + 2] = -(d - d0); lo = Math.min(lo, y); hi = Math.max(hi, y);
          const gx = (H[r] - H[l]) / (X[r] - X[l]), xs = (X[q + nc] - X[q - nc]) / (2 * this.rs), gd = (H[q + nc] - H[q - nc]) / (2 * this.rs) - gx * xs, n = 1 / Math.sqrt(gx * gx + gd * gd + 1); N[o] = -gx * n; N[o + 1] = n; N[o + 2] = gd * n;
          const e = Math.abs(this.u[i]) - W; A[a] = ice * smooth(9, 0, e + 2 * M.noise(X[q] / 7, d / 7)); A[a + 1] = smooth(2, 14, e) * (1 - cave * 0.7); let deep = 0; for (const f of gaps) { const L = (X[q] - f.x) * f.s + (d - f.d) * f.c; if (L > -2 && L < f.L + 2 && Math.abs(X[q] - f.x) < f.w + 2) { deep = Math.max(deep, smooth(-0.6, -5, y - (fl + 0.3)) ); } } A[a + 2] = deep; A[a + 3] = 0;
          if (rd > 0.3 && y < fl - 60) A[a + 1] = 2; // the foot of the ridge is lost in cloud
        }
      }
      const g = c.mesh.geometry; g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.aux.needsUpdate = true; g.boundingSphere = new T.Sphere(new T.Vector3(0, (lo + hi) / 2 - Y0, -CH / 2), Math.hypot(120, 30, (hi - lo) / 2)); c.mesh.position.set(xm, Y0, -d0); const uo = c.mesh.material.uniforms.uOrg.value; uo.set(xm, 1 / SW, d0); yield;
      yield* this.dress(c); this.shade(c); yield; c.ready = true; c.mesh.visible = true;
    }
    each(d0, d1, fn) { for (let b = Math.floor(d0 / 16); b <= d1 / 16; b++) { const q = this.M.bs[b]; if (q) for (const o of q) if (!o.gone && o.d >= d0 && o.d < d1) fn(o); } }
    *dress(c) {
      const K = this.G, M = this.M, d0 = c.d0, d1 = d0 + CH, far = c.far, I = c.I = { t0: this.inst(c, 't0', K.firLo[0], K.mTree, 90), t1: this.inst(c, 't1', K.firLo[1], K.mTree, 90) };
      const place = M.placeAt(d0 + 20).i, need = { k: 0, i: 0, p: 0, c: 0 }; this.each(d0, d1, (o) => { if (o.k in need) need[o.k]++; });
      const low = this.q < 1; if (need.k) { I.k0 = this.inst(c, 'k0', K.rock[0], K.mRock, 24); I.k1 = this.inst(c, 'k1', K.rock[1], K.mRock, 24); } if (need.i) I.i = this.inst(c, 'i', K.shard, K.mIce, 40); if (need.p) I.p = this.inst(c, 'p', K.pillar, K.mIce, 10); if (need.c) for (let q = 0; q < 3; q++) I['c' + q] = this.inst(c, 'c' + q, K.cabin[q], K.mWood, 6);
      let n = 0; this.each(d0, d1, (o) => {
        const z = -o.d, t = 0.86 + o.v * 0.24;
        if (o.k === 't') { if (low && o.out && o.v < 0.35) return; this.add(o.v < 0.5 ? I.t0 : I.t1, o.x, o.y - 0.25, z, o.a, o.s, o.s * (0.9 + 0.3 * ((o.v * 7) % 1)), o.s, t, place === 2 && o.out ? 0.78 : 1); }
        else if (o.k === 'k') this.add(o.v < 0.5 ? I.k0 : I.k1, o.x, o.y - 0.15 * o.s, z, o.a, o.s * 0.9, o.s * 0.85, o.s * 0.9, t, 1); else if (o.k === 'i') this.add(I.i, o.x, o.y - 0.1, z, o.a, o.s, o.s, o.s, 1, 1); else if (o.k === 'p') this.add(I.p, o.x, o.y, z, o.a, o.s, 1, o.s, 1, 1); else if (o.k === 'c') this.add(I['c' + Math.min(2, o.v * 3 | 0)], o.x, o.y, z, -o.a, o.s, o.s, o.s, 1, 1);
      }); yield;
      c.lamps = []; const glow = [];
      if (place !== 2 && place !== 4) { // route wands down both sides
        const w = I.w = this.inst(c, 'w', K.wand, K.mWood, 8); for (let d = Math.ceil(d0 / 24) * 24; d < d1; d += 24) if (d > 158) for (const s of [-1, 1]) { const x = M.at(M.C, d) + s * (M.at(M.W, d) + 0.6); this.add(w, x, M.height(x, d), -d, d, 1, 1, 1, 1, 1); }
      }
      if (place === 5) {
        const w = I.l = this.inst(c, 'l', K.lamp, K.mWood, 8); for (let d = Math.ceil(d0 / 16) * 16; d < d1; d += 16) { const s = (d / 16) % 2 ? 1 : -1, x = M.at(M.C, d) + s * (M.at(M.W, d) - 0.5); if (M.blocked(x, d, 1)) continue; const y = M.height(x, d); this.add(w, x, y, -d, 0, 1, 1, 1, 1, 1); c.lamps.push([x, d, 8.5, 1]); glow.push(x, y + 3.7, -d, 1, 0.55, 0.2, 5.2); }
        for (let d = Math.ceil(d0 / 38) * 38 + 6; d < d1; d += 38) { // strings of lights over the street
          const C = M.at(M.C, d), W = M.at(M.W, d) + 5, ya = M.height(C - W, d) + 8, yb = M.height(C + W, d) + 8; for (let i = 0; i <= 26; i++) { const t = i / 26, col = [[1, 0.62, 0.25], [1, 0.36, 0.22], [0.45, 0.85, 1], [1, 0.8, 0.45]][i % 4]; glow.push(C - W + t * 2 * W, Math.max(lerp(ya, yb, t) - 3.4 * 4 * t * (1 - t), 0 + M.height(C, d) + 8.5 - 0.0), -d + Math.sin(t * PI) * 1.5, col[0] * 0.8, col[1] * 0.8, col[2] * 0.8, 0.95); }
        }
      }
      this.each(d0, d1, (o) => { if (o.k === 'c') { const s = o.x > M.at(M.C, o.d) ? -1 : 1; c.lamps.push([o.x + s * 5.4, o.d, 7, 0.75]); c.lamps.push([o.x, o.d - 5.6, 6, 0.6]); glow.push(o.x + s * 3.6 * o.s, o.y + 1.9 * o.s, -o.d, 1, 0.5, 0.18, 4.2); } });
      if (glow.length) { let p = c.pts; if (!p) { p = c.pts = new T.Points(new T.BufferGeometry(), K.mGlow); p.frustumCulled = false; p.renderOrder = 5; this.g.add(p); } p.geometry.dispose(); const g = p.geometry = new T.BufferGeometry(), n = glow.length / 7, a = new Float32Array(n * 3), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) a[i * 3 + j] = glow[i * 7 + j]; for (let j = 0; j < 4; j++) b[i * 4 + j] = glow[i * 7 + 3 + j]; } g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('aG', new T.BufferAttribute(b, 4)); p.visible = true; } else if (c.pts) c.pts.visible = false;
      for (const k in I) { const m = I[k]; m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iTint.needsUpdate = true; } yield;
      this.cave(c, place); yield;
      for (const f of M.feats) if (f.d >= d0 && f.d < d1 && !this.feats.has(f)) { this.feature(f); yield; }
      for (const b of M.bells) if (b.d >= d0 && b.d < d1 && !this.feats.has(b)) this.bellMesh(b);
      this.lod(c);
    }
    lod(c) { // near trees are the full shape, far ones a simpler one with the same outline
      if (!c.I || !c.I.t0) return; const hi = this.q > 0 && c.near; if (c.hi === hi && c.I.hk === c.k) return; c.hi = hi; c.I.hk = c.k; const K = this.G; [['t0', 0], ['t1', 1]].forEach(([k, i]) => { const s = (hi ? K.fir : K.firLo)[i], g = c.I[k].geometry; for (const a of ['position', 'normal', 'color', 'surf']) g.setAttribute(a, s.attributes[a]); g.setIndex(s.index); });
    }
    // the ice cave's walls and roof, with holes that let the light down
    cave(c, place) {
      if (c.shell) { c.shell.visible = false; } if (c.shafts) c.shafts.forEach((s) => { s.visible = false; }); c.pools = [];
      const M = this.M, p = M.placeAt(c.d0 + 24), nx = M.places[M.places.indexOf(p) + 1], a = Math.max(c.d0, p.d0 + 34), b = Math.min(c.d0 + CH, (nx ? nx.d0 : 1e9) - 14); c.inCave = place === 4 && b > a; if (!c.inCave) return;
      const n = 20, m = 12, P = [], C = [], I = [], cx = c.xm, Y0 = c.Y0, h = (i, j) => M.hash(i * 3 + 5, j + 900); // seen from inside; joins up between chunks because it only depends on d
      for (let j = 0; j <= m; j++) { const d = lerp(a, b, j / m), row = Math.round(d / 4), W = M.at(M.W, d) + 11, ce = M.at(M.C, d), yf = M.at(M.Y, d); for (let i = 0; i <= n; i++) { const th = i / n * PI, r = 1 + (M.noise(i * 0.55 + 3, d / 9) * 0.13 + M.noise(i * 1.3, d / 4.1) * 0.06), ic = Math.max(0, h(i, row) - 0.72) * 9 * Math.sin(th); P.push(ce - Math.cos(th) * W * r - cx, yf - 3 + Math.pow(Math.sin(th), 0.72) * 19 * r - ic - Y0, -(d - c.d0)); C.push(0.6, 0.85, 0.95); if (i < n && j < m) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } }
      const g = geom(P, C, I, [0.15]), f = MK.facet(g); f.computeVertexNormals(); if (!c.shell) { c.shell = new T.Mesh(f, this.G.mIce2); this.g.add(c.shell); c.shell.frustumCulled = false; } else { c.shell.geometry.dispose(); c.shell.geometry = f; } c.shell.position.set(cx, Y0, -c.d0); c.shell.visible = true;
      for (let d = Math.ceil(c.d0 / 27) * 27, i = 0; d < c.d0 + CH; d += 27, i++) { if (d < a + 6 || d > b - 6) continue; const x = M.at(M.C, d) + (M.hash(d, 5) - 0.5) * 26; c.pools.push([x, d, 6.5]); c.shafts = c.shafts || []; let s = c.shafts[i]; if (!s) { s = c.shafts[i] = new T.Mesh(this.G.shaft, this.G.mShaft); s.renderOrder = 6; this.g.add(s); } s.position.set(x, M.height(x, d) + 11, -d); s.rotation.set(-0.12, 0, 0.1); s.visible = true; }
    }
    // shadows of trees, rocks, cabins and jumps, and the lamplight, painted once into the chunk's own picture
    shade(c) {
      const M = this.M, g = c.x, W = c.cv.width, H = c.cv.height, sx = W / SW, sy = H / CH, L = PF.LIGHT[M.placeAt(c.d0 + 24).i], az = L.sun[0] * PI / 180, el = L.sun[1] * PI / 180; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgb(255,255,0)'; g.fillRect(0, 0, W, H);
      const X = (x) => (x - c.xm + SW / 2) * sx, Y = (d) => (d - c.d0) * sy, slope = M.gr[Math.max(0, Math.round(c.d0 + 24))], ux = -Math.sin(az), ud = -Math.cos(az), reach = 1 / (Math.tan(el) + slope * Math.cos(az)); g.globalCompositeOperation = 'multiply';
      const tri = (x, d, w, l, a) => { const px = -ud, pd = ux; g.fillStyle = `rgba(0,255,255,${a})`; g.beginPath(); g.moveTo(X(x + px * w), Y(d + pd * w)); for (let i = 1; i < 5; i++) { const t = i / 5, k = w * (1 - t) * 1.18; g.lineTo(X(x + ux * l * (t - 0.1) + px * k), Y(d + ud * l * (t - 0.1) + pd * k)); g.lineTo(X(x + ux * l * t + px * k * 0.72), Y(d + ud * l * t + pd * k * 0.72)); } g.lineTo(X(x + ux * l), Y(d + ud * l)); for (let i = 4; i > 0; i--) { const t = i / 5, k = w * (1 - t) * 1.18; g.lineTo(X(x + ux * l * t - px * k * 0.72), Y(d + ud * l * t - pd * k * 0.72)); g.lineTo(X(x + ux * l * (t - 0.1) - px * k), Y(d + ud * l * (t - 0.1) - pd * k)); } g.lineTo(X(x - px * w), Y(d - pd * w)); g.fill(); };
      const blob = (x, d, r, a, ch) => { const q = g.createRadialGradient(X(x), Y(d), 0, X(x), Y(d), r * sx); q.addColorStop(0, `rgba(${ch},${a})`); q.addColorStop(0.5, `rgba(${ch},${a * 0.45})`); q.addColorStop(1, `rgba(${ch},0)`); g.fillStyle = q; g.save(); g.translate(X(x), Y(d)); g.scale(1, sy / sx); g.translate(-X(x), -Y(d)); g.fillRect(X(x) - r * sx, Y(d) - r * sx, 2 * r * sx, 2 * r * sx); g.restore(); };
      if (c.inCave) { g.fillStyle = 'rgb(60,235,255)'; g.fillRect(0, 0, W, H); } const dim = c.inCave ? 0.25 : 1;
      this.each(c.d0 - 12, c.d0 + CH + 40, (o) => {
        if (Math.abs(o.x - c.xm) > SW / 2 + 10) return; const l = Math.min(26, o.h * reach * 1.0);
        if (o.k === 't') { tri(o.x, o.d, 1.9 * o.s, l, 0.38 * dim); tri(o.x, o.d, 1.55 * o.s, l * 0.96, 0.62 * dim); blob(o.x, o.d, 2.5 * o.s, 0.5, '255,0,255'); } else if (o.k === 'c') { const w = 4.1 * o.s, e = 7.5 * o.s * reach; g.fillStyle = `rgba(0,255,255,0.8)`; g.beginPath(); const px = -ud, pd = ux; g.moveTo(X(o.x + px * w), Y(o.d + pd * w)); g.lineTo(X(o.x + px * w + ux * e * 0.7), Y(o.d + pd * w + ud * e * 0.7)); g.lineTo(X(o.x + ux * e), Y(o.d + ud * e)); g.lineTo(X(o.x - px * w + ux * e * 0.7), Y(o.d - pd * w + ud * e * 0.7)); g.lineTo(X(o.x - px * w), Y(o.d - pd * w)); g.fill(); blob(o.x, o.d, 8 * o.s, 0.7, '255,0,255'); }
        else { const w = o.R * 1.05; tri(o.x, o.d, w, l * 1.15, 0.7 * dim); blob(o.x, o.d, o.R * 2.1, 0.55, '255,0,255'); }
      });
      const b0 = (c.d0 - 20) >> 5, seen = new Set(); for (let b = Math.max(0, b0); b <= (c.d0 + CH + 40) >> 5; b++) for (const f of M.bf[b] || []) { if (seen.has(f)) continue; seen.add(f);
        if (f.t === 'k') { const l = f.H * reach, p = [[-f.w / 2, 0], [f.w / 2, 0], [f.w / 2, -f.L], [-f.w / 2, -f.L]].map(([m, l2]) => [f.x + m * f.c + l2 * f.s, f.d - m * f.s + l2 * f.c]); g.fillStyle = 'rgba(0,255,255,0.6)'; for (const e of [[1, 2], [3, 0]]) { const A = p[e[0]], B = p[e[1]], ta = e[0] === 1 ? 1 : 0, tb = 1 - ta; g.beginPath(); g.moveTo(X(A[0]), Y(A[1])); g.lineTo(X(B[0]), Y(B[1])); g.lineTo(X(B[0] + ux * l * tb), Y(B[1] + ud * l * tb)); g.lineTo(X(A[0] + ux * l * ta), Y(A[1] + ud * l * ta)); g.fill(); } g.lineWidth = 1.2 * sx; g.strokeStyle = 'rgba(255,60,255,0.35)'; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo : g.moveTo).call(g, X(q[0]), Y(q[1]))); g.closePath(); g.stroke(); }
        else if (f.t === 'r') { const l = 0.9 * reach; g.strokeStyle = 'rgba(0,255,255,0.6)'; g.lineWidth = Math.max(1.5, 0.45 * sx); g.beginPath(); g.moveTo(X(f.x + ux * l), Y(f.d + ud * l)); g.lineTo(X(f.x + f.s * f.L + ux * l), Y(f.d + f.c * f.L + ud * l)); g.stroke(); }
        else if (f.t === 'h') { const w = f.w / 2, l = 3.4 * reach, q = [[-w, 0], [w, 0], [w, f.L], [-w, f.L]].map(([m, k]) => [f.x + m * f.c + k * f.s, f.d - m * f.s + k * f.c]); g.fillStyle = 'rgba(0,255,255,0.78)'; g.beginPath(); q.concat(q.map((e) => [e[0] + ux * l, e[1] + ud * l])).forEach((e, i) => (i ? g.lineTo : g.moveTo).call(g, X(e[0]), Y(e[1]))); g.fill(); c.lamps.push([f.x + f.s * (f.L + 4), f.d + f.c * (f.L + 4), 8, 1]); } }
      if (c.inCave || c.lamps.length) { g.globalCompositeOperation = 'lighter'; if (c.pools) for (const p of c.pools) blob(p[0], p[1], p[2], 0.95, '255,0,0'); for (const l of c.lamps) blob(l[0], l[1], l[2], 0.85 * l[3], '0,0,255'); }
      c.tx.needsUpdate = true;
    }
    // ---- built things ----
    feature(f) {
      const M = this.M, K = this.G, G = new T.Group(); this.feats.set(f, G); this.g.add(G); G.position.set(f.x, 0, -f.d); G.rotation.y = -f.a; const own = []; G.userData.own = own;
      const at = (m, l) => M.height(f.x + m * f.c + l * f.s, f.d - m * f.s + l * f.c), snow = (P, A, I) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeVertexNormals(); own.push(g); const n = g.attributes.normal, c = f.c, s = f.s; for (let i = 0; i < n.count; i++) { const x = n.getX(i), z = n.getZ(i); n.setXYZ(i, x * c - z * s, n.getY(i), x * s + z * c); } const m = new T.Mesh(g, K.mBuilt); G.add(m); return m; };
      if (f.t === 'k') {
        const nl = 14, mm = [-1.12, -1, -0.97, -0.6, -0.2, 0.2, 0.6, 0.97, 1, 1.12], P = [], A = [], I = [], w = f.w / 2, V = (m, y, l, dye) => { P.push(m, y, -l); A.push(0, 0, dye || 0, m); return P.length / 3 - 1; };
        for (let j = 0; j <= nl; j++) { const l = -f.L * (1 - j / nl), t = j / nl; for (let i = 0; i < mm.length; i++) { const e = i === 0 || i === mm.length - 1, m = mm[i] * w + (e ? Math.sign(mm[i]) * f.H * t * 0.35 : 0), y = at(m, l); V(m, e ? y - 0.3 : y + f.H * Math.pow(t, 1.8) + 0.015, l, f.size !== 'r' && t > 0.93 ? 1 : 0); } }
        const n = mm.length; for (let j = 0; j < nl; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
        const top = nl * n, lo = []; for (let i = 0; i < n; i++) { lo.push(P.length / 3); V(P[(top + i) * 3], P[(top + i) * 3 + 1], 0, 0); V(P[(top + i) * 3] * 1.03, at(mm[i] * w, 0.7) - 0.4, 0.55, 0); } for (let i = 0; i < n - 1; i++) { const a = lo[i], b = lo[i + 1]; I.push(a, b, a + 1, b, b + 1, a + 1); }
        snow(P, A, I);
        if (f.size !== 'r') { const L = []; for (const s of [-1, 1]) { const m = s * (w + 0.45), y = at(m, 0); L.push(MK.paint(MK.at(MK.turn([[0.05, -0.8], [0.04, f.H + 2.2], [0, f.H + 2.22]], 6), m, y, 0), '#1c2c4c', { r: 0.6 })); L.push(MK.paint(MK.at(MK.slab([[0, 0], [0.95, 0.24], [0, 0.62]], 0.03, 0.005), m, y + f.H + 1.5, 0, 0, s < 0 ? 0.5 : PI - 0.5, 0), '#ff5a26', { r: 0.7, e: 0.12 })); } const g = MK.join(L); own.push(g); G.add(new T.Mesh(g, K.mWood)); }
      } else if (f.t === 'r') {
        const L = [], q = f.kind, y = (l) => lerp(f.y0, f.y1, l / f.L), n = Math.ceil(f.L / 4);
        if (q === 'log') { const pts = [], rad = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * f.L; pts.push([0.05 * Math.sin(i * 2.1), y(t) - 0.33, -t]); rad.push(0.33 + 0.03 * Math.sin(i * 1.7)); } L.push(MK.paint(MK.tube(pts, rad, 10), (x, yy, z, nx, ny) => ny > 0.72 ? [0.86, 0.89, 0.94] : MK.mix('#6b4630', '#3e2a20', 0.5 + 0.5 * Math.sin(nx * 23 + z * 0.4)), { r: 0.85 })); for (const e of [0, f.L]) L.push(MK.paint(MK.at(MK.turn([[0, -0.03], [0.31, -0.03], [0.31, 0.03], [0, 0.03]], 12), 0, y(e) - 0.33, -e, PI / 2, 0, 0), '#d9a86c', { r: 0.8 })); }
        else if (q === 'rail') { L.push(MK.paint(MK.tube([[0, y(0) - 0.1, 0.15], [0, y(f.L) - 0.1, -f.L - 0.15]], 0.1, 10), '#ff5a26', { r: 0.35 })); L.push(MK.paint(MK.tube([[0, y(0) - 0.4, 0], [0, y(f.L) - 0.4, -f.L]], 0.045, 6), '#22304c', { r: 0.4 })); }
        else L.push(MK.paint(MK.tube([[0, y(0) - 0.32, 0.2], [0, y(f.L) - 0.32, -f.L - 0.2]], 0.32, 9), '#9fe3f0', { r: 0.1 }));
        for (let i = 0; i <= n; i++) { const l = clamp(i / n * f.L, 0.6, f.L - 0.6), g0 = at(0, l), h = y(l) - (q === 'rail' ? 0.1 : 0.4) - g0 + 0.7; if (q === 'log') for (const s of [-1, 1]) L.push(MK.paint(MK.at(MK.box(0.16, h * 1.12, 0.16, 0.03, 1), s * 0.26, g0 - 0.7 + h / 2, -l, 0, 0, s * 0.42), '#5a3c2a', { r: 0.85 })); else if (q === 'rail') L.push(MK.paint(MK.at(MK.box(0.1, h, 0.1, 0.02, 1), 0, g0 - 0.7 + h / 2, -l), '#22304c', { r: 0.5 })); else L.push(MK.paint(MK.at(MK.box(0.4, h, 0.5, 0.12, 1), 0, g0 - 0.7 + h / 2, -l), '#9fe3f0', { r: 0.1 })); }
        const g = MK.join(L); own.push(g); G.add(new T.Mesh(g, q === 'ice' ? K.mIce : K.mWood));
      } else if (f.t === 'h') this.roof(f, G, at, snow, own);
      else if (f.t === 'g') { const L = []; for (const m of [-f.w + 1, -f.w / 2, f.w / 2, f.w - 1]) { const y = at(m, -1.4); L.push(MK.at(wand(), m, y, 1.4)); } const g = MK.join(L); own.push(g); G.add(new T.Mesh(g, K.mWood)); }
    }
    roof(f, G, at, snow, own) {
      const L = [], w = f.w / 2, P = [], A = [], I = [], ty = (m, l) => f.y0 - l * f.sl - 0.06 * Math.abs(m); // the snow you ski on, with a soft rolled edge
      const ms = [-1.05, -1.0, -0.9, -0.5, 0, 0.5, 0.9, 1.0, 1.05], ls = [-5, -2.5, 0, f.L * 0.33, f.L * 0.66, f.L - 0.85, f.L - 0.72, f.L, f.L + 0.12]; ls.forEach((l, j) => ms.forEach((m, i) => { const x = m * w, e = Math.abs(m) > 1.02 ? 0.55 : Math.abs(m) > 0.95 ? 0.12 : 0, b = l > f.L ? 0.6 : l === f.L ? 0.14 : 0, y = l < 0 ? lerp(ty(x, 0), at(0, -5), -l / 5) - e * 1.6 - (Math.abs(m) > 0.95 ? -l * 0.35 : 0) : ty(x, l) - Math.max(e, b); P.push(x, y + 0.01, -l); A.push(0, 0, l > f.L - 0.8 && l <= f.L ? 1 : 0, 0); if (j < ls.length - 1 && i < ms.length - 1) { const a = j * ms.length + i; I.push(a, a + 1, a + ms.length, a + 1, a + ms.length + 1, a + ms.length); } })); snow(P, A, I);
      const deep = f.y0 - at(0, f.L) + 1.4, n = Math.ceil(deep / 0.44); for (let i = 0; i < n; i++) { const q = MK.mix('#7c4a30', '#2a1712', 0.12 + 0.25 * ((i * 37 % 10) / 10)); const yy = -0.75 - i * 0.44; for (const s of [-1, 1]) L.push(MK.paint(MK.at(log(0.34, 0.45, f.L + 0.2), s * (w - 0.42), f.y0 + yy - f.L * f.sl / 2, -f.L / 2, -f.sl, 0, 0), q, { r: 0.85 })); L.push(MK.paint(MK.at(log(f.w - 0.5, 0.45, 0.34), 0, f.y0 + yy - f.L * f.sl, -f.L + 0.4), q, { r: 0.85 })); }
      L.push(MK.paint(MK.at(MK.box(f.w + 0.1, 0.18, f.L + 0.3, 0.04, 1), 0, f.y0 - 0.62 - f.L * f.sl / 2, -f.L / 2, -f.sl, 0, 0), '#4a2d22', { r: 0.8 }));
      const y = f.y0 - f.L * f.sl; for (const m of [-0.5, 0, 0.5]) win(L, m * w, y - 1.8, -f.L + 0.2, 1.1, 1.0, PI); for (const s of [-1, 1]) for (const l of [0.55, 0.82]) win(L, s * (w - 0.3), f.y0 - l * f.L * f.sl - 1.75, -l * f.L, 1.1, 0.95, PI / 2);
      for (const s of [-1, 1]) { const m = s * (w + 0.25), l = 0; L.push(MK.paint(MK.at(MK.turn([[0.05, -0.8], [0.04, 2.6], [0, 2.62]], 6), m, at(m, l), 0), '#1c2c4c', { r: 0.6 })); L.push(MK.paint(MK.at(MK.slab([[0, 0], [0.95, 0.24], [0, 0.62]], 0.03, 0.005), m, at(m, l) + 1.95, 0, 0, s < 0 ? 0.5 : PI - 0.5, 0), '#ff5a26', { r: 0.7, e: 0.12 })); }
      const g = MK.join(L); own.push(g); G.add(new T.Mesh(g, this.G.mWood));
    }
    bellMesh(b) {
      const M = this.M, G = new T.Group(), L = []; this.feats.set(b, G); this.g.add(G); G.position.set(b.x, 0, -b.d); G.rotation.y = -b.a; const top = b.y + 1.9; for (const s of [-1, 1]) { const m = s * 6.4, y = M.height(b.x + m * Math.cos(b.a), b.d - m * Math.sin(b.a)); L.push(MK.paint(MK.at(MK.turn([[0.17, -1], [0.11, top - y + 0.6], [0, top - y + 0.62]], 7), m, y, 0), '#5a3c2a', { r: 0.85 })); }
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * 2 - 1; pts.push([t * 6.4, top - 0.75 * (1 - t * t), 0]); } L.push(MK.paint(MK.tube(pts, 0.035, 5), '#2a2f3c', { r: 0.8 })); for (let i = 1; i < 10; i++) if (i !== 5) L.push(MK.paint(MK.at(MK.slab([[-0.2, 0], [0.2, 0], [0, -0.42]], 0.02, 0.003), pts[i][0], pts[i][1], 0), ['#ff5a26', '#f4c04a', '#2f7f96'][i % 3], { r: 0.8, e: 0.1 }));
      const g = MK.join(L), bg = MK.paint(MK.turn([[0, 0.62], [0.16, 0.6], [0.3, 0.42], [0.36, 0], [0.5, -0.3], [0.52, -0.36], [0.42, -0.36], [0.28, 0]], 18), '#f0b23a', { r: 0.22, m: 1, e: 0.25 }), clap = MK.paint(MK.at(MK.ball(0.12, 0.12, 0.12, 8), 0, -0.4, 0), '#8a5a1c', { r: 0.4 }); const own = [g, MK.join([bg, clap])]; G.userData.own = own; G.add(new T.Mesh(g, this.G.mWood)); const bell = new T.Mesh(own[1], this.G.mGold || this.G.mWood); bell.position.set(0, top - 0.75 - 0.7, 0); bell.scale.setScalar(1.5); G.add(bell); b.mesh = bell; b.sw = 0;
    }
    // ---- keeping up with the skier ----
    want(d) { const k0 = Math.max(0, Math.floor((d - 40) / CH)), k1 = Math.floor(d / CH) + this.view; return [k0, k1]; }
    update(d, ms) {
      const [a, b] = this.want(d);
      for (const [k, c] of this.ch) if (k < a) { this.ch.delete(k); this.hide(c); this.free.push(c); }
      if (a !== this.la) { this.la = a; for (const [f, g] of this.feats) if (f.d < d - 80) { this.drop(g); this.feats.delete(f); } }
      for (let k = a; k <= b; k++) if (!this.ch.has(k)) { const c = this.free.pop() || this.newChunk(); if (!c.in) { c.in = true; this.g.add(c.mesh); } c.ready = false; c.mesh.visible = false; c.near = k * CH - d < 150; c.I = null; this.ch.set(k, c); c.k = k; c.job = this.build(c, k); this.jobs.push([c, c.job]); }
      const t0 = performance.now(); while (this.jobs.length && performance.now() - t0 < ms) { const [c, j] = this.jobs[0]; if (c.job !== j || j.next().done) this.jobs.shift(); }
      this.st.visible = d < 170; const nk = Math.floor(d / 12); if (nk !== this.nk) { this.nk = nk; for (const [k, c] of this.ch) { c.near = k * CH - d < (this.q > 1 ? 130 : this.q > 0 ? 70 : 30); if (c.ready) this.lod(c); } }
    }
    hide(c) { c.job = null; c.ready = false; c.mesh.visible = false; for (const k in c.inst) c.inst[k].visible = false; if (c.pts) c.pts.visible = false; if (c.shell) c.shell.visible = false; if (c.shafts) c.shafts.forEach((s) => { s.visible = false; }); }
    drop(g) { this.g.remove(g); (g.userData.own || []).forEach((q) => q.dispose()); }
    dispose() { this.scene.remove(this.g); this.st.geometry.dispose(); for (const c of [...this.ch.values(), ...this.free]) { c.mesh.geometry.dispose(); c.mesh.material.dispose(); c.tx.dispose(); for (const k in c.inst) { c.inst[k].dispose(); } if (c.pts) c.pts.geometry.dispose(); if (c.shell) c.shell.geometry.dispose(); } for (const g of this.feats.values()) this.drop(g); this.ch.clear(); this.feats.clear(); }
  }
  PF.World = World;

  // ---------- two grooves that stay in the snow behind you ----------
  PF.Trail = class {
    constructor(scene, n) {
      this.n = n; const v = n * 2 * 4; this.p = new Float32Array(v * 3); this.a = new Float32Array(v * 3); const I = []; for (let s = 0; s < 2; s++) for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = (s * n + i) * 4 + k, b = a + 4; I.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aT', new T.BufferAttribute(this.a, 3).setUsage(T.DynamicDrawUsage)); g.setIndex(I);
      this.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: Object.assign(PF.std(), { uNoise: PF.U.uNoise }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
        vertexShader: 'attribute vec3 aT; varying vec3 vT, vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vT = aT; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: PF.GLSL + `uniform sampler2D uNoise; varying vec3 vT, vW;
          void main() { // a real groove: a floor in shadow, the far wall catching the sun, and crumbs of snow pushed up along both edges
            vec2 p = vec2(vW.x, mod(vW.z, 2048.0)); float n = texture2D(uNoise, p * 0.31).r, n2 = texture2D(uNoise, p * 0.9 + 0.4).r, l = distance(vW, cameraPosition);
            float x = vT.x, s = x * sign(uSun.x + 0.001), a = abs(x) + ((n - 0.5) * 0.5 + (n2 - 0.5) * 0.34) * smoothstep(0.25, 0.6, abs(x)) * exp(-l * 0.02);
            float inn = 1.0 - smoothstep(0.46, 0.60, a), rim = smoothstep(0.50, 0.66, a) * (1.0 - smoothstep(0.76, 0.98, a));
            float lit = smoothstep(-0.12, -0.42, s) * inn, crumb = smoothstep(0.35, 0.65, n2);
            vec3 sn = vec3(0.90, 0.925, 0.965), dark = sn * (uShade * 0.56 + uSunC * 0.05), sun = sn * (uShade * 0.62 + uSunC * 0.66);
            vec3 c = mix(mix(dark, sun, lit), mix(dark * 1.25, sun, clamp(0.5 + s * 0.9 + (n2 - 0.5), 0.0, 1.0)), rim);
            float al = max(inn * mix(0.62 + 0.2 * (n - 0.5), 0.75, lit), rim * mix(0.35, 0.8, crumb));
            gl_FragColor = vec4(finish(haze(c, vW, 0.0)), al * vT.y * exp(-l * 0.010)); }` })); this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m); this.clear();
    }
    clear() { this.i = 0; this.a.fill(0); this.p.fill(0); this.lx = 1e9; this.ld = 1e9; this.dirty = true; }
    // a new pair of points each half metre: where each ski is, how hard it's cutting, and which way is across
    add(M, x, d, h, gap, w, cut) {
      const dx = x - this.lx, dd = d - this.ld, l2 = dx * dx + dd * dd; if (l2 < 0.3) return; const br = l2 > 9; this.lx = x; this.ld = d; const c = Math.cos(h), s = Math.sin(h);
      if (this.i >= this.n - 1) { const keep = this.n * 3 >> 2, cutn = this.i - keep; for (let q = 0; q < 2; q++) { const o = q * this.n * 12; this.p.copyWithin(o, o + cutn * 12, o + this.i * 12); this.a.copyWithin(o, o + cutn * 12, o + this.i * 12); } this.i = keep; for (let q = 0; q < 2; q++) this.a.fill(0, (q * this.n + keep) * 12, (q + 1) * this.n * 12); }
      for (let q = 0; q < 2; q++) { const m = (q ? 1 : -1) * gap / 2, bx = x + m * c, bd = d - m * s; for (let r = this.i; r < this.n; r++) { const last = r > this.i; for (let k = 0; k < 4; k++) { const e = (k / 3 * 2 - 1), o = ((q * this.n + r) * 4 + k) * 3; if (!last) { const px = bx + e * w * c, pd = bd - e * w * s; this.p[o] = px; this.p[o + 1] = M.surface(px, pd) + 0.02; this.p[o + 2] = -pd; } else { this.p[o] = this.p[((q * this.n + this.i) * 4 + k) * 3]; this.p[o + 1] = this.p[((q * this.n + this.i) * 4 + k) * 3 + 1]; this.p[o + 2] = this.p[((q * this.n + this.i) * 4 + k) * 3 + 2]; } this.a[o] = e; this.a[o + 1] = last || br ? 0 : cut; } if (last && r > this.i + 1) break; } }
      if (br && this.i > 0) for (let q = 0; q < 2; q++) for (let k = 0; k < 4; k++) this.a[((q * this.n + this.i - 1) * 4 + k) * 3 + 1] = 0;
      this.i++; this.dirty = true;
    }
    flush() { if (!this.dirty) return; this.dirty = false; this.geo.setDrawRange(0, Infinity); this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aT.needsUpdate = true; }
  };

  // ---------- powder: soft puffs and hard grains, lit by the same sun ----------
  PF.Powder = class {
    constructor(scene, n) {
      this.n = n; this.k = 0; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.s = new Float32Array(n * 4); this.l = new Float32Array(n); this.L = new Float32Array(n).fill(1); this.z = new Float32Array(n); this.al = new Float32Array(n); this.dr = new Float32Array(n);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aS', new T.BufferAttribute(this.s, 4).setUsage(T.DynamicDrawUsage)); this.g = g; this.uPx = { value: 600 };
      this.m = new T.Points(g, new T.ShaderMaterial({ uniforms: Object.assign(PF.std(), { uPx: this.uPx, uNoise: PF.U.uNoise }), transparent: true, depthWrite: false,
        vertexShader: 'attribute vec4 aS; uniform float uPx; varying vec4 vS; varying vec3 vW; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vW = position; vS = aS; float l = -m.z; vS.y *= smoothstep(0.7, 3.2, l); gl_Position = projectionMatrix * m; gl_PointSize = aS.y <= 0.002 ? 0.0 : clamp(aS.x * uPx / l, 1.0, 240.0); }',
        fragmentShader: PF.GLSL + 'uniform sampler2D uNoise; varying vec4 vS; varying vec3 vW; void main() { vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0 || vS.y < 0.002) discard; float puff = vS.z, n = texture2D(uNoise, gl_PointCoord * 0.34 + vS.w).r; float a = mix(smoothstep(1.0, 0.25, r), smoothstep(1.0, 0.0, r + (0.5 - n) * 0.9), puff) * vS.y; vec3 V = normalize(cameraPosition - vW); float back = pow(max(dot(-V, uSun), 0.0), 2.0); float top = clamp(0.52 - p.y * 1.15 - p.x * sign(uSun.x) * -0.5 + (n - 0.5) * 0.9, 0.0, 1.0); vec3 c = vec3(0.92, 0.94, 0.97) * (uShade * (0.58 + 0.32 * top) + uSunC * (0.05 + 0.60 * top * top + 0.62 * back)); gl_FragColor = vec4(finish(haze(c, vW, 0.0)), a); }' })); this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m);
    }
    emit(x, y, z, vx, vy, vz, size, life, alpha, puff, drag) { const i = this.k; this.k = (this.k + 1) % this.n; const o = i * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; this.v[o] = vx; this.v[o + 1] = vy; this.v[o + 2] = vz; this.l[i] = this.L[i] = life; this.z[i] = size; this.al[i] = alpha; this.s[i * 4 + 2] = puff; this.s[i * 4 + 3] = Math.random(); this.dr[i] = drag; }
    tick(dt) { for (let i = 0; i < this.n; i++) { const l = this.l[i]; if (l <= 0) { this.s[i * 4 + 1] = 0; continue; } this.l[i] = l - dt; const t = 1 - l / this.L[i], o = i * 3, pf = this.s[i * 4 + 2], k = 1 - Math.min(0.9, this.dr[i] * dt); this.v[o] *= k; this.v[o + 1] = this.v[o + 1] * k - (pf ? 1.3 : 8.5) * dt; this.v[o + 2] *= k; this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt; this.s[i * 4] = this.z[i] * (pf ? 1 + 2.4 * Math.sqrt(t) : 1); this.s[i * 4 + 1] = this.al[i] * (pf ? Math.min(1, t * 9) * (1 - t) * (1 - t * 0.4) : 1 - t * t); } this.g.attributes.position.needsUpdate = true; this.g.attributes.aS.needsUpdate = true; }
  };

  // ---------- falling snow, all in the shader ----------
  PF.flakes = function (n) {
    const p = new Float32Array(n * 3), g = new T.BufferGeometry(), r = rng(8); for (let i = 0; i < n * 3; i++) p[i] = r(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const u = Object.assign(PF.std(), { uC: { value: new T.Vector3() }, uW: { value: new T.Vector3() }, uA: { value: 0.3 }, uPx: { value: 600 } });
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'uniform vec3 uC, uW; uniform float uA, uPx, uT; varying float vA; varying vec3 vP; void main() { vec3 q = position; vec3 w = q * vec3(44.0, 26.0, 44.0) - uW + vec3(sin(uT * (0.5 + q.y) + q.x * 40.0), 0.0, cos(uT * (0.4 + q.x) + q.z * 40.0)) * 0.7; vec3 b = vec3(44.0, 26.0, 44.0); vec3 rel = mod(w - uC + b * 0.5, b) - b * 0.5; vec4 m = viewMatrix * vec4(uC + rel, 1.0); gl_Position = projectionMatrix * m; float l = -m.z; vA = step(q.x * 0.5 + q.z * 0.5, uA + 0.12) * smoothstep(22.0, 9.0, length(rel)) * smoothstep(1.0, 4.0, l); vP = uC + rel; gl_PointSize = clamp((0.035 + 0.05 * q.y) * uPx / l, 1.5, 14.0); }',
      fragmentShader: PF.GLSL + 'varying float vA; varying vec3 vP; void main() { if (vA < 0.01) discard; float r = length(gl_PointCoord - 0.5) * 2.0; float b = pow(max(dot(normalize(vP - cameraPosition), uSun), 0.0), 4.0); gl_FragColor = vec4(finish(uShade * 0.9 + uSunC * (0.35 + 0.8 * b)), vA * smoothstep(1.0, 0.2, r) * 0.75); }' })); m.frustumCulled = false; m.renderOrder = 8; m.userData.u = u; return m;
  };
})();
