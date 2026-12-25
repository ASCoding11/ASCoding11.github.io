/*
 * What stays behind (RP.Scars): bullet holes by material, panes that crack and then break, glass on the ground, holes that ride along with a car.
 *
 *   RP.Scars.hit(h, dx, dy, dz, heavy)   the mark of a round that hit h (from W.ray): returns the material it really was ('glass' for a window the
 *                                        city only paints on its walls; 'air' through a pane that is already gone)
 *   RP.Scars.add(kind, x, y, z, nx, ny, nz, size)   one mark: 'stone' 'metal' 'wood' 'glass' 'plaster' 'dirt' 'scorch'
 *   RP.Scars.shards(x, y, z, vx, vy, vz, n, w, h, ux, uz)   glass that falls, lands and lies there; w, h, ux, uz: from a pane that size, lying along (ux, uz)
 *   RP.Scars.glassAt(x, z, y)            is there broken glass underfoot?
 *   RP.Scars.pane(x, y, z, dx, dy, dz)   which pane of the city's walls is that? (the sums of js/city/facade.js and shopfront.js, done here for one point)
 *
 * All marks are one draw, all shards another. The oldest makes room for the newest.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, K = RP.Scars = {}, R = RP.R, N = 128;
  var MAX = { low: 90, medium: 260, high: 420 }, BITS = { low: 40, medium: 130, high: 200 };
  var KIND = { stone: [0, 4], metal: [4, 3], wood: [7, 2], glass: [9, 3], plaster: [12, 1], dirt: [13, 2], scorch: [15, 1] };   // first tile, how many

  // ------------------------------------------------------------------ the sixteen little pictures, with their relief
  // (seconds of work on a phone, and nobody shoots on the title: a few rows with every picture from there on, all that is left at the first mark. todo: null once done)
  var todo = null;
  function paint(low) {
    var S = N * 4, D = new Uint8Array(S * S * 4), H = new Float32Array(N * N), Q = low ? null : new Uint8Array(S * S * 4), c = [0, 0, 0, 0, 0], t = 0, j = 0, L = [tex(D, true), Q && tex(Q)];
    todo = function (ms) {
      var t0 = performance.now(); do { row(); } while (todo && performance.now() - t0 < ms);
    };
    function row() {
      var i;
      var kind = 'stone'; for (var k in KIND) if (t >= KIND[k][0] && t < KIND[k][0] + KIND[k][1]) kind = k; var ox = t % 4 * N, oy = (t >> 2) * N, f = DRAW[kind];
      for (i = 0; i < N; i++) {
        var u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v); c[0] = c[1] = c[2] = 0.5; c[3] = c[4] = 0; if (r < 1) f(u, v, r, t * 7.3 + 3, c);
        var o = ((oy + j) * S + ox + i) * 4; D[o] = M.clamp(c[0], 0, 1) * 255; D[o + 1] = M.clamp(c[1], 0, 1) * 255; D[o + 2] = M.clamp(c[2], 0, 1) * 255; D[o + 3] = M.clamp(c[3], 0, 1) * M.clamp((1 - r) * 8, 0, 1) * 255; H[j * N + i] = c[4];
      }
      if (++j < N) return; j = 0;
      if (Q) for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        var a = j * N + i, gx = (H[j * N + Math.max(0, i - 1)] - H[j * N + Math.min(N - 1, i + 1)]) * N * 0.12, gy = (H[Math.max(0, j - 1) * N + i] - H[Math.min(N - 1, j + 1) * N + i]) * N * 0.12, l = Math.sqrt(gx * gx + gy * gy + 1); o = ((oy + j) * S + ox + i) * 4;
        Q[o] = 128 + gx / l * 127; Q[o + 1] = 128 + gy / l * 127; Q[o + 2] = 128 + 127 / l; Q[o + 3] = 255;
      }
      j = 0; if (++t === 16) { todo = null; L.forEach(function (x) { if (x) x.needsUpdate = true; }); }
    }
    function tex(d, srgb) { var x = new T.DataTexture(d, S, S, T.RGBAFormat); if (srgb) x.encoding = T.sRGBEncoding; x.minFilter = T.LinearMipmapLinearFilter; x.magFilter = T.LinearFilter; x.generateMipmaps = true; x.anisotropy = R.aniso || 4; x.needsUpdate = true; return x; }
    return { map: L[0], nrm: L[1] };
  }
  function n2(x, y) { return M.fbm(x, y, 3) / 0.875; }
  function round(u, v, r, s, k) { r = r || 1e-4; return n2(u / r * k + s, v / r * k + s * 1.7) - 0.5; }     // a ragged edge: noise that only depends on the way out
  function mix(c, r, g, b, k) { c[0] += (r - c[0]) * k; c[1] += (g - c[1]) * k; c[2] += (b - c[2]) * k; }
  function st(a, b, x) { x = M.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  var DRAW = {
    stone: function (u, v, r, s, c) {     // a chipped bowl of fresh stone, the hole in it, dust round it
      var e = 0.44 + round(u, v, r, s, 1.9) * 0.5, g = n2(u * 9 + s, v * 9), core = 0.13 + round(u, v, r, s + 5, 1.5) * 0.1, L = 0.60 + g * 0.22; c[0] = L; c[1] = L * 0.955; c[2] = L * 0.89; var in1 = st(e + 0.03, e - 0.03, r);
      mix(c, 0.30, 0.275, 0.25, st(0.36, 0.1, r) * 0.75); mix(c, 0.035, 0.03, 0.028, st(core + 0.05, core - 0.03, r)); c[3] = Math.max(in1 * 0.97, st(0.95, e, r) * 0.2 * (0.5 + g)); c[4] = -in1 * (1.3 - r * 1.6) * 1.5 + g * 0.5 * in1;
      if (in1 < 0.5) mix(c, 0.70, 0.67, 0.61, 0.6);
    },
    plaster: function (u, v, r, s, c) { DRAW.stone(u, v, r, s, c); if (r > 0.2) { var L = 0.86 + n2(u * 8, v * 8 + s) * 0.1; mix(c, L, L, L * 0.97, 0.85); } },
    metal: function (u, v, r, s, c) {     // a clean hole with a bright torn lip, paint chipped off round it, the sheet pushed in
      var h = 0.17 + round(u, v, r, s, 1.6) * 0.09, chip = 0.36 + round(u, v, r, s + 9, 2.2) * 0.34, lip = st(h, h + 0.03, r) * st(h + 0.16, h + 0.05, r), sc = n2(u * 14 + s, v * 3); c[0] = 0.40 + sc * 0.2; c[1] = c[0] * 1.0; c[2] = c[0] * 1.02;
      mix(c, 0.92, 0.91, 0.88, lip * 0.85); mix(c, 0.008, 0.008, 0.008, st(h + 0.02, h - 0.02, r)); c[3] = Math.max(st(chip + 0.02, chip - 0.02, r), st(0.85, 0.3, r) * 0.22); if (r > chip + 0.02) mix(c, 0.05, 0.05, 0.05, 1); c[4] = -st(0.8, 0.1, r) * 2.0 + lip * 1.4;
    },
    wood: function (u, v, r, s, c) {      // torn along the grain: pale splinters, a dark slot
      var g = n2(u * 16 + s, v * 1.6), e = 0.25 + (g - 0.5) * 0.34, a = Math.abs(u) / Math.max(0.05, e), b = Math.abs(v) / (0.62 + (n2(u * 20 + s, 3) - 0.5) * 0.7), d = Math.sqrt(a * a + b * b), h = Math.hypot(u, v * 0.62) - 0.13 - (g - 0.5) * 0.08; c[0] = 0.66 + (g - 0.5) * 0.4; c[1] = c[0] * 0.84; c[2] = c[0] * 0.64;
      mix(c, 0.05, 0.032, 0.02, st(0.06, -0.02, h)); c[3] = st(1.05, 0.92, d); c[4] = c[3] * (g * 1.6 - st(0.25, 0, h) * 2);
    },
    dirt: function (u, v, r, s, c) { var e = 0.6 + round(u, v, r, s, 1.6) * 0.5, g = n2(u * 7 + s, v * 7), L = 0.20 + g * 0.2 - st(0.4, 0, r) * 0.14; c[0] = L; c[1] = L * 0.85; c[2] = L * 0.66; c[3] = st(e, e - 0.3, r) * 0.85; c[4] = -st(0.55, 0, r) * 2 + g; },
    glass: function (u, v, r, s, c) {     // a hole, crushed white round it, cracks out from it and a ring or two between them
      var a = Math.atan2(v, u), n = 9 + s % 5 | 0, best = 9, i, h = 0.055 + round(u, v, r, s, 1.4) * 0.03, w = 0; for (i = 0; i < n; i++) { var q = (i + 0.5 * n2(i * 3.1 + s, 1)) / n * 6.283 + (n2(r * 5 + i * 7, s) - 0.5) * 0.3, len = 0.42 + 0.56 * n2(i * 5.7 + s, 9), d = Math.abs(M.wrap(a - q)) * r; if (r < len) best = Math.min(best, d + Math.max(0, r - len + 0.15) * 0.05); }
      var ring = Math.min(Math.abs(r - 0.25 - round(u, v, r, s, 2.6) * 0.16), Math.abs(r - 0.47 - round(u, v, r, s + 4, 2.6) * 0.24) + 0.006); w = Math.max(st(0.016, 0.002, best), st(0.013, 0.002, ring) * step(n2(a * 2 + s, 4), 0.46) * 0.8);
      c[0] = 0.86; c[1] = 0.93; c[2] = 0.92; c[3] = Math.max(w * 0.85, st(0.17, 0.07, r) * 0.75, st(0.8, 0.1, r) * 0.1); mix(c, 0.01, 0.012, 0.014, st(h + 0.02, h, r)); if (r < h) c[3] = 0.95; c[4] = w;
    },
    scorch: function (u, v, r, s, c) { var a = round(u, v, r, s, 2.4), e = 0.72 + a * 0.75, g = n2(u * 6 + s, v * 6); c[0] = 0.035 + g * 0.03; c[1] = c[0] * 0.94; c[2] = c[0] * 0.9; c[3] = st(e, e * 0.25, r) * (0.72 + g * 0.4); mix(c, 0.34, 0.32, 0.30, st(0.3, 0.0, r) * 0.45 * g); }
  };
  function step(x, e) { return x > e ? 1 : 0; }

  // ------------------------------------------------------------------ the one mesh for all of them
  var mesh = null, A = null, B = null, L = [], next = 0, cap = 0, dirty = false, _m = new T.Matrix4(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _p = new T.Vector3(), OFF = new T.Matrix4().makeScale(0, 0, 0);
  function build() {
    var low = R.qname === 'low', P = paint(low), g = new T.PlaneGeometry(1, 1), mat; cap = MAX[R.qname] || 200;
    A = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); B = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aA', A); g.setAttribute('aB', B);     // aA: tile (-1: a broken pane, -2: one with a real room behind it), alpha, gloss, how deep behind the wall it sits · aB: width, height, seed
    mat = new T.MeshStandardMaterial({ map: P.map, normalMap: P.nrm, side: T.DoubleSide /* cracks in a room's window, from the street too */, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0 }); if (P.nrm) mat.normalScale.set(1.1, 1.1);
    mat.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec4 aA; attribute vec4 aB; flat varying vec4 vA; flat varying vec4 vB; varying vec2 vQ;\n' + s.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vA = aA; vB = aB; vQ = uv; { vec2 tq = (vec2(mod(max(aA.x, 0.0), 4.0), floor(max(aA.x, 0.0) * 0.25)) + 0.02 + uv * 0.96) * 0.25; vMapUv = tq;' + (P.nrm ? ' vNormalMapUv = tq;' : '') + ' }')
        // nearer to the eye than it is, as far as what hides it goes: the wall it lies on, or the wall a recessed pane is only painted on
        .replace('#include <project_vertex>', '#include <project_vertex>\n { float l = length(mvPosition.xyz), f = abs(dot(normalize(mvPosition.xyz), normalize(transformedNormal))); float pull = min(l * 0.5, 0.012 + 0.0015 * l + aA.w / max(f, 0.12)); vec4 c2 = projectionMatrix * vec4(mvPosition.xyz * (1.0 - pull / l), 1.0); gl_Position.z = c2.z / c2.w * gl_Position.w; }');
      s.fragmentShader = 'flat varying vec4 vA; flat varying vec4 vB; varying vec2 vQ; float mk1(float n){ return fract(sin(n * 91.7) * 4375.85); }\nfloat teeth(float t, float s){ float r = 0.0; for (int j = 0; j < 2; j++) { float k = t * (j == 0 ? 2.3 : 6.1) + s, i = floor(k), f = k - i, c = 0.15 + 0.7 * mk1(i + s), h = mk1(i * 1.7 + s + 5.0); h = j == 0 ? h * h : h * 0.32; r = max(r, h * (f < c ? f / c : (1.0 - f) / (1.0 - c))); } return 0.07 + r; }\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vA.y;\n' +
          // a pane that is gone: teeth of glass round the frame, the dark of the room between them
          ' if (vA.x < 0.0) { vec2 p = vQ * vB.xy, e = min(p, vB.xy - p); float big = min(0.62, min(vB.x, vB.y) * 0.42); float a = e.x - big * teeth(p.y, vB.z + (p.x < vB.x * 0.5 ? 0.0 : 7.0)), b = e.y - big * teeth(p.x, vB.z + (p.y < vB.y * 0.5 ? 3.0 : 11.0)) * (p.y < vB.y * 0.5 ? 1.3 : 0.7), d = min(a, b), w = max(fwidth(d), 0.004); float edge = 1.0 - smoothstep(0.002, 0.005 + w, abs(d)), hole = smoothstep(0.0, w, d); diffuseColor = vec4(mix(mix(vec3(0.42, 0.52, 0.50), vec3(0.006), hole), vec3(0.72, 0.84, 0.82), edge), max(edge * 0.55, mix(0.13, vA.x < -1.5 ? 0.0 : 0.66, hole)) * vA.y); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.32, vA.z);');
      if (P.nrm) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'if (vA.x >= 0.0) {\n#include <normal_fragment_maps>\n}');
    };
    mat.customProgramCacheKey = function () { return 'gb-marks' + (low ? 'L' : ''); };
    mesh = K.mesh = new T.InstancedMesh(g, mat, cap); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.receiveShadow = true; mesh.name = 'marks'; R.scene.add(mesh);
    // broken glass: crooked triangles
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, -0.35, 0.5, 0, -0.2, 0.1, 0, 0.55, -0.5, 0, -0.35, 0.1, 0, 0.55, -0.42, 0, 0.2], 3)); bg.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0.12, 1, 0, 0, 1, 0.1, 0, 1, 0, 0, 1, 0.1, -0.1, 1, 0], 3));
    nb = BITS[R.qname] || 100; bits = K.bits = new T.InstancedMesh(bg, new T.MeshStandardMaterial({ color: RP.col('#a9c4bf'), roughness: 0.2, metalness: 0.25, transparent: true, opacity: 0.62, side: T.DoubleSide, depthWrite: false }), nb); bits.count = 0; bits.frustumCulled = false; bits.renderOrder = 2; bits.name = 'shards'; R.scene.add(bits);
  }
  function put(tile, alpha, gloss, deep, w, h, seed) {
    if (todo) todo(1e9); var i = next; next = (next + 1) % cap; var o = L[i] || (L[i] = { i: i, m: new T.Matrix4(), h: null, key: null }); if (o.key && panes[o.key]) { var had = panes[o.key].at; delete panes[o.key]; if (had) tell(); } o.h = null; o.key = null; o.rm = o.rs = null; o.on = true;
    A.setXYZW(i, tile, alpha, gloss, deep); B.setXYZW(i, w, h, seed, 0); mesh.count = Math.max(mesh.count, i + 1); dirty = true; return o;
  }
  // flat against n at p, turned by a
  function lay(o, x, y, z, nx, ny, nz, w, h, a) {
    _z.set(nx, ny, nz).normalize(); _x.set(0, 1, 0); if (Math.abs(_z.y) > 0.9) _x.set(1, 0, 0); _x.cross(_z).normalize(); _y.crossVectors(_z, _x); var c = Math.cos(a), s = Math.sin(a), ax = _x.x * c + _y.x * s, ay = _x.y * c + _y.y * s, az = _x.z * c + _y.z * s; _y.set(_y.x * c - _x.x * s, _y.y * c - _x.y * s, _y.z * c - _x.z * s); _x.set(ax, ay, az);
    o.m.makeBasis(_x.multiplyScalar(w), _y.multiplyScalar(h), _z).setPosition(x + nx * 0.004, y + ny * 0.004, z + nz * 0.004); mesh.setMatrixAt(o.i, o.m); return o;
  }
  K.add = function (kind, x, y, z, nx, ny, nz, size, deep) {
    if (!mesh) return null; var k = KIND[kind] || KIND.stone, o = put(k[0] + Math.random() * k[1] | 0, 1, kind === 'metal' ? 1 : kind === 'glass' ? 0.8 : 0, deep || 0, size, size, 0); return lay(o, x, y, z, nx, ny, nz, size, size, kind === 'wood' ? 0 : Math.random() * 6.283);
  };

  // ------------------------------------------------------------------ on a car: where the round meets the bodywork itself, not the box round it
  var _inv = new T.Matrix4(), _o = new T.Vector3(), _d = new T.Vector3(), budget = 0;
  function onCar(h, hx, hy, hz, dx, dy, dz, size) {
    var q = budget > 0 && h && RP.Cars.skin(h); if (!q) return false; budget--; var P = q.P, X = q.X;     // (numbers as they are stored: 1 / 4096 m)
    _inv.copy(h.m).invert(); _o.set(hx - dx * 0.4, hy - dy * 0.4, hz - dz * 0.4).applyMatrix4(_inv).multiplyScalar(4096); _d.set(dx, dy, dz).transformDirection(_inv); var ox = _o.x, oy = _o.y, oz = _o.z, ex = _d.x, ey = _d.y, ez = _d.z, bt = 1.9 * 4096, bx = 0, by = 0, bz = 0, e = X.length;
    for (var i = 0; i < e; i += 3) {
      var a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, px = ey * vz - ez * vy, py = ez * vx - ex * vz, pz = ex * vy - ey * vx, det = ux * px + uy * py + uz * pz;
      if (det > -1e-3 && det < 1e-3) continue; var tx = ox - ax, ty = oy - ay, tz = oz - az, iu = (tx * px + ty * py + tz * pz) / det; if (iu < 0 || iu > 1) continue; var qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, iv = (ex * qx + ey * qy + ez * qz) / det; if (iv < 0 || iu + iv > 1) continue;
      var t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0 && t < bt) { bt = t; bx = uy * vz - uz * vy; by = uz * vx - ux * vz; bz = ux * vy - uy * vx; }
    }
    if (bt >= 1.9 * 4096) return false; if (bx * ex + by * ey + bz * ez > 0) { bx = -bx; by = -by; bz = -bz; } bt /= 4096;
    _p.set(hx + dx * (bt - 0.4), hy + dy * (bt - 0.4), hz + dz * (bt - 0.4)); _o.set(bx, by, bz).transformDirection(h.m); var o = put(4 + Math.random() * 3 | 0, 1, 1, 0.02, size, size, 0); lay(o, _p.x, _p.y, _p.z, _o.x, _o.y, _o.z, size, size, Math.random() * 6.283); o.h = h; o.hi = h.i; o.at = (o.at || new T.Matrix4()).copy(_inv).multiply(o.m); o.was = (o.was || new T.Matrix4()).copy(h.m); K.last = _p; return true;
  }

  // ------------------------------------------------------------------ which pane of glass
  var panes = {}, SY = {}, w = {}, q = { u: 0, y: 0 };
  function wallAt(x, y, z) {     // the wall whose face is here
    var i, tx = Math.floor(x / 256), tz = Math.floor(z / 256), C = RP.City; if (!C || !C.tiles) return null;
    for (var n = 0; n < 5; n++) {
      var t = C.tiles[(tx + (n === 1 ? 1 : n === 2 ? -1 : 0)) + '_' + (tz + (n === 3 ? 1 : n === 4 ? -1 : 0))]; if (!t || !t.wallBuf || n && !(n === 1 ? x > t.x0 - 40 : n === 2 ? x < t.x0 + 296 : n === 3 ? z > t.z0 - 40 : z < t.z0 + 296)) continue;
      if (!t._see || t._see.of !== t.wallBuf) t._see = { of: t.wallBuf, I: new Int16Array(t.wallBuf), U: new Uint16Array(t.wallBuf), b: new Uint8Array(t.wallBuf) }; var I = t._see.I, U = t._see.U, b = t._see.b, px = (x - t.x0 - 128) * 64, pz = (z - t.z0 - 128) * 64, len = I.length / 16;
      for (i = 0; i < len; i++) {
        var o = i * 16, x0 = I[o], z0 = I[o + 1], dx = I[o + 2] - x0, dz = I[o + 3] - z0; if (dx > 0 ? px < x0 - 12 || px > x0 + dx + 12 : px > x0 + 12 || px < x0 + dx - 12) continue; if (dz > 0 ? pz < z0 - 12 || pz > z0 + dz + 12 : pz > z0 + 12 || pz < z0 + dz - 12) continue;
        var l = Math.sqrt(dx * dx + dz * dz); if (l < 20) continue; var ax = px - x0, az = pz - z0, s = (ax * dx + az * dz) / l, d = (ax * dz - az * dx) / l; if (d < -8 || d > 12 || s < 0 || s > l) continue;
        var e = i * 32, y0 = U[o + 4] / 64, par = b[e + 28] * 0.1, y1 = U[o + 5] / 64 + par; if (y < y0 || y > y1 || b[e + 29] > 3) continue;
        w.t = t; w.i = i; w.x0 = t.x0 + 128 + x0 / 64; w.z0 = t.z0 + 128 + z0 / 64; w.dx = dx / l; w.dz = dz / l; w.s = s / 64; w.off = U[o + 12] / 64; w.L = Math.max(U[o + 13] / 64, l / 64); w.H = y1 - par; w.si = b[e + 16]; w.sd = b[e + 18]; w.bf = b[e + 19]; w.fh = b[e + 20] * 0.02 + 2; w.gh = b[e + 21] * 0.1; w.wf = b[e + 23]; w.b = b[e + 30]; w.id = b[e + 31];
        w.nx = w.dz; w.nz = -w.dx; w.st = RP.Facade.STYLES[w.si]; return w.st ? w : null;
      }
    }
    return null;
  }
  // a shop's glass stops at its door: the pane to its left, to its right, or the light over it
  function beside(p) {
    var O = w.shops, s = O && O.shops[+p.id.slice(1).split('.')[0]]; if (!s) return true; var y = RP.Shopfront.lay(O, s, SY), d = y.u + y.door; if (p.u1 < d - 0.5 || p.u0 > d + 0.5) return true;
    if (Math.abs(p.u - d) < 0.5) { if (p.y1 < 2.6) return null; p.u0 = Math.max(p.u0, d - 0.41); p.u1 = Math.min(p.u1, d + 0.41); p.y0 = 2.35; p.id += 'o'; }
    else if (p.u < d) { p.u1 = d - 0.5; p.id += 'l'; } else { p.u0 = d + 0.5; p.id += 'r'; } return p.u1 - p.u0 > 0.15 && p.u > p.u0 && p.u < p.u1 ? true : null;
  }
  // the glass that hangs between SoHo's iron columns and in hand-made houses' shops (js/city/shops.js, GLASS): one mesh, sixteen numbers a pane, the glass 0.16 m behind it
  function hung(x, y, z, dx, dy, dz) {
    var G = RP.Shops && RP.Shops.glass, g = G && G.geometry, a = g && g.attributes.aP.data.array, n = g ? g.instanceCount * 16 : 0;
    for (var i = 0; i < n; i += 16) {
      var ex = x - a[i], ez = z - a[i + 2]; if (ex > 5 || ex < -5 || ez > 5 || ez < -5 || y < a[i + 1] - 0.3 || y > a[i + 1] + a[i + 5] + 0.3) continue;
      var s = Math.sin(a[i + 3]), c = Math.cos(a[i + 3]), into = -(dx * s + dz * c), d = ex * s + ez * c; if (into < 0.15 || d < -0.6 || d > 0.3) continue;
      var u = ex * c - ez * s + (dx * c - dz * s) / into * (d + 0.16), v = y - a[i + 1] + dy / into * (d + 0.16), h = a[i + 4] / 2 - 0.055, y0 = 0.055, y1 = a[i + 5] - 0.055, u0 = -h, u1 = h, E = a[i + 11], leaf = Math.min(0.92, a[i + 4] * 0.275), id;
      if (E > 1.5) y1 = Math.min(y1, a[i + 5] - E + 1); if (v > a[i + 5] - 0.82) { y0 = a[i + 5] - 0.79; id = 't'; } else { y1 = Math.min(y1, a[i + 5] - 0.85); id = 'b'; }
      if (a[i + 9] % 1 >= 0.25 && id === 'b') { if (Math.abs(u) > leaf + 0.045) { y0 = 0.42; id = u < 0 ? 'l' : 'r'; if (u < 0) u1 = -leaf - 0.09; else u0 = leaf + 0.09; } else if (v > 2.47) { y0 = 2.52; u0 = -leaf; u1 = leaf; id = 'o'; } else { y0 = 0.24; y1 = Math.min(y1, 2.42); id = u < 0 ? 'e' : 'f'; if (u < 0) { u0 = -leaf; u1 = -0.04; } else { u0 = 0.04; u1 = leaf; } } }
      if (u < u0 || u > u1 || v < y0 || v > y1 || u1 - u0 < 0.15) continue;
      w.x0 = a[i]; w.z0 = a[i + 2]; w.dx = -c; w.dz = s; w.nx = s; w.nz = c; w.L = w.off = 0; var f = a[i + 1]; q.u = u; q.y = f + v; q.u0 = u0; q.u1 = u1; q.y0 = f + y0; q.y1 = f + y1; q.dep = 0.16; q.shop = true; q.id = id; q.key = 'g' + Math.round(a[i] * 10) + '.' + Math.round(a[i + 2] * 10) + '.' + Math.round(f * 10) + id; return q;
    }
    return null;
  }
  K.pane = function (x, y, z, dx, dy, dz) {     // (where the panes are: RP.Facade.pane)
    var g = hung(x, y, z, dx, dy, dz); if (g) return g;
    if (!wallAt(x, y, z)) return null; w.shops = RP.Shopfront.at(w.t, w.i); var into = Math.max(0.15, -(dx * w.nx + dz * w.nz)), p = RP.Facade.pane(w, w.L - w.off - w.s, y, -(dx * w.dx + dz * w.dz) / into, dy / into, q);
    if (p && p !== 'metal') p.shop = /^s/.test(p.id) && beside(p); if (p && p.shop === null) return null;
    if (p && p !== 'metal') p.key = w.t.k + '.' + w.b + '.' + w.si + '.' + Math.round(w.x0 + w.z0 * 3) + '.' + p.id; return p;
  };
  // the wall's own shader (js/city/shopfront.js, goneAt) draws nothing on twelve of the panes that went: those nearest the camera
  var tellAt = new T.Vector3(), shops = 0;
  function tell() {
    var U = RP.Shopfront.U, G = [], k; for (k in panes) if (panes[k].gone && panes[k].at) G.push(panes[k].at); var c = tellAt.copy(R.camera.position); shops = G.length; G.sort(function (a, b) { return (a.x - c.x) * (a.x - c.x) + (a.z - c.z) * (a.z - c.z) + (a.y - c.y) * (a.y - c.y) - (b.x - c.x) * (b.x - c.x) - (b.z - c.z) * (b.z - c.z) - (b.y - c.y) * (b.y - c.y); });
    for (var i = 0; i < Math.min(12, G.length); i++) { var g = G[i], a = U.uGone.value, j = i * 4; a[j] = g.x; a[j + 1] = g.y; a[j + 2] = g.z; a[j + 3] = Math.round(g.h * 100) + Math.min(0.99, g.w / 10); } U.uGoneN.value = Math.min(12, G.length);
  }
  function ptOf(u, y, dep, v) { var s = w.L - w.off - u; return v.set(w.x0 + w.dx * s - w.nx * dep, y, w.z0 + w.dz * s - w.nz * dep); }
  function onPane(p, heavy, dx, dy, dz) {
    var pw = p.u1 - p.u0, ph = p.y1 - p.y0, st2 = panes[p.key]; if (st2 && st2.gone) return 'air'; st2 = st2 || (panes[p.key] = { n: 0, gone: false, L: [] }); st2.n += heavy ? 2 : 1; ptOf(p.u, p.y, p.dep, _p); K.last = _p;
    if (st2.n < 3 && !(pw * ph < 0.4 && (heavy || st2.n > 1))) { var sz = Math.min((pw * ph > 1.5 ? 0.75 : 0.5) + Math.random() * 0.35, 2.2 * Math.min(p.u - p.u0, p.u1 - p.u, p.y - p.y0, p.y1 - p.y) + 0.16), o = put(9 + Math.random() * 3 | 0, 1, 0.8, p.dep, sz, sz, 0); lay(o, _p.x, _p.y, _p.z, w.nx, 0, w.nz, sz, sz, Math.random() * 6.283); st2.L.push(o); K.shards(_p.x, _p.y, _p.z, w.nx * 1.2, 0.3, w.nz * 1.2, 3); return 'glass'; }
    st2.gone = true; st2.L.forEach(function (m) { mesh.setMatrixAt(m.i, OFF); m.on = false; }); st2.L = []; dirty = true; ptOf((p.u0 + p.u1) / 2, (p.y0 + p.y1) / 2, p.dep, _p); st2.at = p.shop ? { x: _p.x, y: _p.y, z: _p.z, w: pw / 2 + 0.05, h: ph / 2 + 0.05 } : null; var x = _p.x, y = _p.y, z = _p.z, g = put(p.shop ? -2 : -1, 1, 0.9, p.dep, pw, ph, Math.random() * 50); g.key = p.key; if (st2.at) tell();
    g.m.makeBasis(_x.set(-w.dx * pw, 0, -w.dz * pw), _y.set(0, ph, 0), _z.set(w.nx, 0, w.nz)).setPosition(x + w.nx * 0.004, y, z + w.nz * 0.004); mesh.setMatrixAt(g.i, g.m);
    K.shards(x + w.nx * (p.dep + 0.05), y, z + w.nz * (p.dep + 0.05), w.nx * 0.7, -0.2, w.nz * 0.7, Math.round(9 + pw * ph * 8), pw, ph, w.dx, w.dz); if (RP.Audio) RP.Audio.impact('glass', _p, 1.6); RP.emit('broke', { kind: 'glass', pos: new T.Vector3(x, y, z), by: K.by || null }); return 'glass';
  }

  // ------------------------------------------------------------------ the glass in a room: windows, partitions, the panes of its doors
  // It is one mesh for each part of the room (js/rooms.js), four corners and six indices a pane. A pane that goes has its triangles folded away; it is whole
  // again when the room is next loaded. Mirrors stay, and so do the cases that js/rooms/rob.js breaks
  var _ri = new T.Matrix4(), _ro = new T.Vector3(), _rd = new T.Vector3(), _ra = new T.Vector3(), _ru = new T.Vector3(), _rv = new T.Vector3(), _rn = new T.Vector3(), rp = { m: null, j: 0, w: 0, h: 0, s: 0, t: 0 };
  function roomPane(h, dx, dy, dz) {
    var r = h.box && h.box.room && RP.Rooms && RP.Rooms.all[h.box.room], bt = 0.6, i, j; rp.m = null; if (!r || !r.meshes) return null;
    for (i = 0; i < r.meshes.length; i++) {
      var m = r.meshes[i], g = m.parent; if (m.kind !== 'G' || !g || !g.visible || h.box.part && h.box.part.m && h.box.part.m.indexOf(m) < 0) continue; if (r.partL.some(function (q) { return q.g === g && q.kind === 'break'; })) continue;
      var P = m.geometry.attributes.position.array, A = m.geometry.attributes.aG.array; _ri.copy(m.matrixWorld).invert(); _ro.set(h.x - dx * 0.3, h.y - dy * 0.3, h.z - dz * 0.3).applyMatrix4(_ri); _rd.set(dx, dy, dz).transformDirection(_ri);
      for (j = 0; j < P.length / 12; j++) {
        if (A[j * 16] > 1.5) continue; var o = j * 12; _ra.set(P[o], P[o + 1], P[o + 2]); _ru.set(P[o + 3], P[o + 4], P[o + 5]).sub(_ra); _rv.set(P[o + 9], P[o + 10], P[o + 11]).sub(_ra); _rn.crossVectors(_ru, _rv).normalize();
        var dn = _rd.dot(_rn); if (Math.abs(dn) < 0.05) continue; var t = (_ra.dot(_rn) - _ro.dot(_rn)) / dn; if (t < 0 || t > bt) continue; var w = _ru.length(), hh = _rv.length(), px = _ro.x + _rd.x * t - _ra.x, py = _ro.y + _rd.y * t - _ra.y, pz = _ro.z + _rd.z * t - _ra.z, a = (px * _ru.x + py * _ru.y + pz * _ru.z) / w, b = (px * _rv.x + py * _rv.y + pz * _rv.z) / hh;
        if (a < 0 || a > w || b < 0 || b > hh) continue; bt = t; rp.m = m; rp.j = j; rp.w = w; rp.h = hh; rp.s = a; rp.t = b; rp.x = h.x + dx * (t - 0.3); rp.y = h.y + dy * (t - 0.3); rp.z = h.z + dz * (t - 0.3);
      }
    }
    if (!rp.m) return null; rp.r = r; var S0 = rp.m._panes || (rp.m._panes = {}); rp.st = S0[rp.j] || (S0[rp.j] = { n: 0, gone: false, L: [] }); return rp;
  }
  // did this ray meet glass in a room that is no longer there? Then it goes on
  K.open = function (h, d) { var p = h.box && h.box.room ? roomPane(h, d.x, d.y, d.z) : null; return !!p && p.st.gone; };
  // marks on a room's glass go when the room does
  function keep(o, p) { o.rm = p.r; o.rs = p.r.meshes; }
  // What hangs on a room's pane goes with it: papers and letters lie within 3 cm of the glass, neon (what glows) within 10; the bars of a frame do neither.
  // Looking for it is spread over a few pictures: a room has up to 60,000 triangles. (A lamp strip along a case is longer than any stroke of neon, the plate of a lock smaller than any paper)
  var strips = [];
  function strip(p) {
    var gm = p.m, o = p.j * 12, P = gm.geometry.attributes.position.array, q = { r: p.r, rs: p.r.meshes, w: p.w, h: p.h, x: P[o], y: P[o + 1], z: P[o + 2], L: [] }, seen = {};
    q.ux = (P[o + 3] - q.x) / p.w; q.uy = (P[o + 4] - q.y) / p.w; q.uz = (P[o + 5] - q.z) / p.w; q.vx = (P[o + 9] - q.x) / p.h; q.vy = (P[o + 10] - q.y) / p.h; q.vz = (P[o + 11] - q.z) / p.h; q.nx = q.uy * q.vz - q.uz * q.vy; q.ny = q.uz * q.vx - q.ux * q.vz; q.nz = q.ux * q.vy - q.uy * q.vx;
    p.r.meshes.forEach(function (m) {
      var g = m.geometry, d = g.drawRange; if (m.parent !== gm.parent || !g.attributes.aP || !/[SOPK]/.test(m.kind)) return;
      (m.rg || [[d.start, d.count]]).forEach(function (a) { if (!seen[m.kind + a[0]]) { seen[m.kind + a[0]] = 1; q.L.push({ X: g.attributes.aP.array, ix: g.index, t: a[0], e: a[0] + a[1], S: m.kind === 'S' }); } });
    });
    q.L.sort(function (a, b) { return a.S - b.S; }); strips.push(q);
  }
  function look(q, g, e) {
    var X = g.X, I = g.ix.array, far = g.S ? 0.1 : 0.03, t, k;
    for (t = g.t; t < e; t += 3) {
      if (g.S && (X[I[t] * 4 + 3] >> 8 & 255) <= 30) continue; var a0 = 1e3, a1 = -1e3, b0 = 1e3, b1 = -1e3;
      for (k = 0; k < 3; k++) {
        var i = I[t + k] * 4, x = X[i] / 512 - q.x, y = X[i + 1] / 512 - q.y, z = X[i + 2] / 512 - q.z, d = x * q.nx + y * q.ny + z * q.nz; if (d > far || d < -far) break; var a = x * q.ux + y * q.uy + z * q.uz, b = x * q.vx + y * q.vy + z * q.vz; if (a < -0.01 || a > q.w + 0.01 || b < -0.01 || b > q.h + 0.01) break;
        a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
      }
      if (k < 3 || I[t] === I[t + 1]) continue; var big = Math.max(a1 - a0, b1 - b0); if (g.S ? big > 0.6 : big < 0.06) continue;
      I[t + 1] = I[t + 2] = I[t]; g.ix.addUpdateRange(t, 3); g.ix.needsUpdate = true;
    }
    g.t = e;
  }
  function strike() {
    var t0 = performance.now(); while (strips.length) { var q = strips[0], g = q.L[0]; if (!g || q.r.meshes !== q.rs) { strips.shift(); continue; } look(q, g, Math.min(g.e, g.t + 3000)); if (g.t >= g.e) q.L.shift(); if (performance.now() - t0 > 1) return; }
  }
  function onRoomPane(p, heavy, dx, dy, dz) {
    var st = p.st, m = p.m, o = p.j * 12, P = m.geometry.attributes.position.array, k; if (st.gone) return 'air'; st.n += heavy ? 2 : 1; K.last = _p.set(p.x, p.y, p.z);
    _ra.set(P[o], P[o + 1], P[o + 2]); _ru.set(P[o + 3], P[o + 4], P[o + 5]).sub(_ra).transformDirection(m.matrixWorld); _rv.set(P[o + 9], P[o + 10], P[o + 11]).sub(_ra).transformDirection(m.matrixWorld); _rn.crossVectors(_ru, _rv).normalize(); if (_rn.x * dx + _rn.y * dy + _rn.z * dz > 0) _rn.negate();
    if (st.n < 3 && !(p.w * p.h < 0.4 && (heavy || st.n > 1))) { var sz = Math.min(rnd(0.5, 0.85), 2.2 * Math.min(p.s, p.w - p.s, p.t, p.h - p.t) + 0.16), c = K.add('glass', p.x, p.y, p.z, _rn.x, _rn.y, _rn.z, sz); if (c) { st.L.push(c); keep(c, p); } K.shards(p.x, p.y, p.z, _rn.x * 1.2, 0.3, _rn.z * 1.2, 3); return 'glass'; }
    st.gone = true; st.L.forEach(function (c) { if (c.rm !== p.r) return; mesh.setMatrixAt(c.i, OFF); c.on = false; c.rm = c.rs = null; }); st.L = []; dirty = true;
    var I = m.geometry.index; for (k = 0; k < 6; k++) I.array[p.j * 6 + k] = p.j * 4; I.needsUpdate = true;
    strip(p);
    _ra.addScaledVector(_rd.set(P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]), 0.5).applyMatrix4(m.matrixWorld); K.shards(_ra.x, _ra.y, _ra.z, dx * 0.9, -0.2, dz * 0.9, Math.round(9 + p.w * p.h * 8), p.w, p.h, _ru.x, _ru.z);
    var g = put(-2, 1, 0.9, 0.002, p.w, p.h, Math.random() * 50); g.m.makeBasis(_x.copy(_ru).multiplyScalar(p.w), _y.copy(_rv).multiplyScalar(p.h), _z.copy(_rn)).setPosition(_ra.x + _rn.x * 0.004, _ra.y + _rn.y * 0.004, _ra.z + _rn.z * 0.004); mesh.setMatrixAt(g.i, g.m); keep(g, p); if (p.m.parent !== p.r.root) { mesh.setMatrixAt(g.i, OFF); g.on = false; }   // (not on a door: it swings)
    if (RP.Audio) RP.Audio.impact('glass', _p, 1.6); RP.emit('broke', { kind: 'pane', room: true, pos: new T.Vector3(_ra.x, _ra.y, _ra.z), by: K.by || null }); return 'glass';
  }

  // ------------------------------------------------------------------ the mark of one round
  K.hit = function (h, dx, dy, dz, heavy) {
    var mat = h.mat || 'stone', b = h.box, x = h.x, y = h.y, z = h.z, s = heavy ? 1.5 : 1; if (!mesh) return mat; K.last = null;
    if (mat === 'water' || mat === 'cloth' || mat === 'flesh') return mat;
    if (b && (b.veh || b.parked || mat === 'car')) { var v = b.veh || b.parked; if (v && v.h) onCar(v.h, x, y, z, dx, dy, dz, rnd(0.07, 0.1) * s); return 'car'; }
    if (b && b.room) { var rq = roomPane(h, dx, dy, dz); if (rq) return onRoomPane(rq, heavy, dx, dy, dz); }
    if (b && b.dyn) return mat;     // (it may move or be gone in a moment)
    if (b && b.kind === 'building' && Math.abs(h.ny) < 0.3) { var p = K.pane(x, y, z, dx, dy, dz); if (p === 'metal') mat = p; else if (p) return onPane(p, heavy, dx, dy, dz); else if (mat === 'glass') mat = 'metal'; }
    else if (mat === 'glass') { K.add('glass', x, y, z, h.nx, h.ny, h.nz, rnd(0.35, 0.55)); return mat; }
    K.add(mat === 'sand' ? 'dirt' : mat, x, y, z, h.nx || 0, h.ny == null ? 1 : h.ny, h.nz || 0, (mat === 'stone' ? rnd(0.12, 0.19) : mat === 'dirt' || mat === 'sand' ? rnd(0.16, 0.24) : mat === 'wood' ? rnd(0.13, 0.18) : mat === 'plaster' ? rnd(0.13, 0.2) : rnd(0.08, 0.11)) * s); return mat;
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ------------------------------------------------------------------ glass on the ground
  var bits = null, nb = 0, S = [], ns = 0, _q = new T.Quaternion(), _eu = new T.Euler(), _s = new T.Vector3();
  K.shards = function (x, y, z, vx, vy, vz, n, wd, ht, ux, uz) {
    if (!bits) return; n = Math.max(1, Math.round(n * R.q.particles)); var fl = W.ground(x + vx * 0.3, z + vz * 0.3, y + 0.3).y, k = Math.min(nb * 0.4, n);
    for (var i = 0; i < k; i++) {
      var o = S[ns] || (S[ns] = { p: new T.Vector3(), v: new T.Vector3() }), a = wd ? rnd(-0.48, 0.48) * wd : 0, c = ht ? rnd(-0.48, 0.48) * ht : 0; ns = (ns + 1) % nb; o.p.set(x + (ux || 0) * a, Math.max(fl + 0.03, y + c), z + (uz || 0) * a); var j = wd ? 0.45 : 1.3; o.v.set(vx * rnd(0.3, 1.5) + rnd(-j, j), vy + rnd(-0.4, wd ? 0.3 : 1.8), vz * rnd(0.3, 1.5) + rnd(-j, j));
      o.rx = rnd(0, 6); o.ry = rnd(0, 6); o.w = rnd(3, 11); o.s = wd ? rnd(0.05, 0.2) : rnd(0.02, 0.055); o.f = fl; o.t = 0; o.still = false; o.on = true; o.n = 0;
    }
  };
  K.glassAt = function (x, z, y) { for (var i = 0; i < S.length; i++) { var o = S[i]; if (o.on && o.still && o.s > 0.05 && Math.abs(o.p.x - x) < 0.35 && Math.abs(o.p.z - z) < 0.35 && Math.abs(o.p.y - y) < 0.4) return true; } return false; };
  function fall(dt) {
    var any = false, top = 0, rang = false;
    for (var i = 0; i < S.length; i++) {
      var o = S[i]; if (!o.on) continue; o.t += dt; top = i + 1; if (o.still && o.t < 50) continue; any = true; if (o.t > 51) { o.on = false; bits.setMatrixAt(i, OFF); continue; }
      if (!o.still) { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); o.rx += o.w * dt; if (o.p.y < o.f + 0.008) { if (o.n === 0 && !rang && Math.random() < 0.12) { rang = true; RP.Audio.impact('glass', o.p, 0.12); } o.p.y = o.f + 0.008; o.n++; o.v.y *= -0.22; o.v.x *= 0.55; o.v.z *= 0.55; o.w *= 0.4; if (o.n > 2) { o.still = true; o.rx = 0; } } }
      _eu.set(o.rx, o.ry, o.rx * 0.6); _m.compose(o.p, _q.setFromEuler(_eu), _s.setScalar(o.s * Math.max(0, Math.min(1, 51 - o.t)))); bits.setMatrixAt(i, _m);
    }
    bits.count = Math.max(top, any ? top : 0); if (any) bits.instanceMatrix.needsUpdate = true;
  }

  RP.sys.add('scars', { order: 59,
    init: build, step: function () { budget = 3; },
    frame: function (dt, sdt, on) {
      if (todo && !RP.G.loading) RP.sys.bit('marks', function () { todo(on ? 1 : 4); }); if (strips.length) strike(); if (!mesh || !on) return; if (shops > 12 && tellAt.distanceToSquared(R.camera.position) > 9) tell(); if (sdt) fall(sdt);
      for (var i = 0; i < L.length; i++) {
        var o = L[i], h = o.h; if (o.rm && o.rm.meshes !== o.rs) { mesh.setMatrixAt(i, OFF); o.on = false; o.rm = o.rs = null; dirty = true; } if (!h) continue; if (h.i !== o.hi) { o.h = null; mesh.setMatrixAt(i, OFF); dirty = true; continue; } if (o.was.equals(h.m)) continue; o.was.copy(h.m); _m.multiplyMatrices(h.m, o.at); mesh.setMatrixAt(i, _m); dirty = true;
      }
      if (dirty) { dirty = false; mesh.instanceMatrix.needsUpdate = true; A.needsUpdate = B.needsUpdate = true; }
    },
    clear: function () { L = []; S = []; next = ns = 0; panes = {}; strips = []; tell(); if (mesh) mesh.count = bits.count = 0; }
  });
})();
