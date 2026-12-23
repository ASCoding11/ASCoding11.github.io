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
  function paint(low) {
    var S = N * 4, D = new Uint8Array(S * S * 4), H = new Float32Array(N * N), Q = low ? null : new Uint8Array(S * S * 4), c = [0, 0, 0, 0, 0], t, i, j;
    for (t = 0; t < 16; t++) {
      var kind = 'stone'; for (var k in KIND) if (t >= KIND[k][0] && t < KIND[k][0] + KIND[k][1]) kind = k; var ox = t % 4 * N, oy = (t >> 2) * N, f = DRAW[kind];
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        var u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v); c[0] = c[1] = c[2] = 0.5; c[3] = c[4] = 0; if (r < 1) f(u, v, r, t * 7.3 + 3, c);
        var o = ((oy + j) * S + ox + i) * 4; D[o] = M.clamp(c[0], 0, 1) * 255; D[o + 1] = M.clamp(c[1], 0, 1) * 255; D[o + 2] = M.clamp(c[2], 0, 1) * 255; D[o + 3] = M.clamp(c[3], 0, 1) * M.clamp((1 - r) * 8, 0, 1) * 255; H[j * N + i] = c[4];
      }
      if (Q) for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
        var a = j * N + i, gx = (H[j * N + Math.max(0, i - 1)] - H[j * N + Math.min(N - 1, i + 1)]) * N * 0.12, gy = (H[Math.max(0, j - 1) * N + i] - H[Math.min(N - 1, j + 1) * N + i]) * N * 0.12, l = Math.sqrt(gx * gx + gy * gy + 1); o = ((oy + j) * S + ox + i) * 4;
        Q[o] = 128 + gx / l * 127; Q[o + 1] = 128 + gy / l * 127; Q[o + 2] = 128 + 127 / l; Q[o + 3] = 255;
      }
    }
    function tex(d, srgb) { var x = new T.DataTexture(d, S, S, T.RGBAFormat); if (srgb) x.encoding = T.sRGBEncoding; x.minFilter = T.LinearMipmapLinearFilter; x.magFilter = T.LinearFilter; x.generateMipmaps = true; x.anisotropy = R.aniso || 4; x.needsUpdate = true; return x; }
    return { map: tex(D, true), nrm: Q && tex(Q) };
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
    A = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); B = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); g.setAttribute('aA', A); g.setAttribute('aB', B);     // aA: tile (-1: a broken pane), alpha, gloss, how deep behind the wall it sits · aB: width, height, seed
    mat = new T.MeshStandardMaterial({ map: P.map, normalMap: P.nrm, side: T.DoubleSide /* cracks in a room's window, from the street too */, transparent: true, depthWrite: false, roughness: 0.95, metalness: 0 }); if (P.nrm) mat.normalScale.set(1.1, 1.1);
    mat.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec4 aA; attribute vec4 aB; flat varying vec4 vA; flat varying vec4 vB; varying vec2 vQ;\n' + s.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vA = aA; vB = aB; vQ = uv; { vec2 tq = (vec2(mod(max(aA.x, 0.0), 4.0), floor(max(aA.x, 0.0) * 0.25)) + 0.02 + uv * 0.96) * 0.25; vMapUv = tq;' + (P.nrm ? ' vNormalMapUv = tq;' : '') + ' }')
        // nearer to the eye than it is, as far as what hides it goes: the wall it lies on, or the wall a recessed pane is only painted on
        .replace('#include <project_vertex>', '#include <project_vertex>\n { float l = length(mvPosition.xyz), f = abs(dot(normalize(mvPosition.xyz), normalize(transformedNormal))); float pull = min(l * 0.5, 0.012 + 0.0015 * l + aA.w / max(f, 0.12)); vec4 c2 = projectionMatrix * vec4(mvPosition.xyz * (1.0 - pull / l), 1.0); gl_Position.z = c2.z / c2.w * gl_Position.w; }');
      s.fragmentShader = 'flat varying vec4 vA; flat varying vec4 vB; varying vec2 vQ; float mk1(float n){ return fract(sin(n * 91.7) * 4375.85); }\nfloat teeth(float t, float s){ float r = 0.0; for (int j = 0; j < 2; j++) { float k = t * (j == 0 ? 2.3 : 6.1) + s, i = floor(k), f = k - i, c = 0.15 + 0.7 * mk1(i + s), h = mk1(i * 1.7 + s + 5.0); h = j == 0 ? h * h : h * 0.32; r = max(r, h * (f < c ? f / c : (1.0 - f) / (1.0 - c))); } return 0.07 + r; }\n' + s.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vA.y;\n' +
          // a pane that is gone: teeth of glass round the frame, the dark of the room between them
          ' if (vA.x < 0.0) { vec2 p = vQ * vB.xy, e = min(p, vB.xy - p); float big = min(0.62, min(vB.x, vB.y) * 0.42); float a = e.x - big * teeth(p.y, vB.z + (p.x < vB.x * 0.5 ? 0.0 : 7.0)), b = e.y - big * teeth(p.x, vB.z + (p.y < vB.y * 0.5 ? 3.0 : 11.0)) * (p.y < vB.y * 0.5 ? 1.3 : 0.7), d = min(a, b), w = max(fwidth(d), 0.004); float edge = 1.0 - smoothstep(0.002, 0.005 + w, abs(d)), hole = smoothstep(0.0, w, d); diffuseColor = vec4(mix(mix(vec3(0.42, 0.52, 0.50), vec3(0.006), hole), vec3(0.72, 0.84, 0.82), edge), max(edge * 0.55, mix(0.13, 0.66, hole)) * vA.y); }')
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
    var i = next; next = (next + 1) % cap; var o = L[i] || (L[i] = { i: i, m: new T.Matrix4(), h: null, key: null }); if (o.key && panes[o.key]) delete panes[o.key]; o.h = null; o.key = null; o.on = true;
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
    var O = RP.Cars.O; if (!O || !h || h.lvl > 3 || budget <= 0 || !O.getGeometryRangeAt) return false; budget--;
    var id = O.getGeometryIdAt(h.i), q = O.getGeometryRangeAt(id), P = O.geometry.attributes.position.array, X = O.geometry.index.array; if (!q) return false;     // (numbers as they are stored: 1 / 4096 m)
    _inv.copy(h.m).invert(); _o.set(hx - dx * 0.4, hy - dy * 0.4, hz - dz * 0.4).applyMatrix4(_inv).multiplyScalar(4096); _d.set(dx, dy, dz).transformDirection(_inv); var ox = _o.x, oy = _o.y, oz = _o.z, ex = _d.x, ey = _d.y, ez = _d.z, bt = 1.9 * 4096, bx = 0, by = 0, bz = 0, e = q.start + q.count;
    for (var i = q.start; i < e; i += 3) {
      var a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az, px = ey * vz - ez * vy, py = ez * vx - ex * vz, pz = ex * vy - ey * vx, det = ux * px + uy * py + uz * pz;
      if (det > -1e-3 && det < 1e-3) continue; var tx = ox - ax, ty = oy - ay, tz = oz - az, iu = (tx * px + ty * py + tz * pz) / det; if (iu < 0 || iu > 1) continue; var qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, iv = (ex * qx + ey * qy + ez * qz) / det; if (iv < 0 || iu + iv > 1) continue;
      var t = (vx * qx + vy * qy + vz * qz) / det; if (t > 0 && t < bt) { bt = t; bx = uy * vz - uz * vy; by = uz * vx - ux * vz; bz = ux * vy - uy * vx; }
    }
    if (bt >= 1.9 * 4096) return false; if (bx * ex + by * ey + bz * ez > 0) { bx = -bx; by = -by; bz = -bz; } bt /= 4096;
    _p.set(hx + dx * (bt - 0.4), hy + dy * (bt - 0.4), hz + dz * (bt - 0.4)); _o.set(bx, by, bz).transformDirection(h.m); var o = put(4 + Math.random() * 3 | 0, 1, 1, 0.02, size, size, 0); lay(o, _p.x, _p.y, _p.z, _o.x, _o.y, _o.z, size, size, Math.random() * 6.283); o.h = h; o.hi = h.i; o.at = (o.at || new T.Matrix4()).copy(_inv).multiply(o.m); o.was = (o.was || new T.Matrix4()).copy(h.m); K.last = _p; return true;
  }

  // ------------------------------------------------------------------ which pane of glass
  var panes = {}, w = {}, q = { u: 0, y: 0 };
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
  function out(u0, u1, y0, y1, dep, id) { q.u0 = u0; q.u1 = u1; q.y0 = y0; q.y1 = y1; q.dep = dep; q.key = w.t.k + '.' + w.b + '.' + w.si + '.' + Math.round(w.x0 + w.z0 * 3) + '.' + id; return q.u > u0 && q.u < u1 && q.y > y0 && q.y < y1 ? q : null; }
  K.pane = function (x, y, z, dx, dy, dz) {
    if (!wallAt(x, y, z)) return null; var F = RP.Fronts, s = w.st, L2 = w.L, u = L2 - w.off - w.s, seed = w.sd + w.si * 7, g = w.gh, into = Math.max(0.15, -(dx * w.nx + dz * w.nz)), al = -(dx * w.dx + dz * w.dz) / into, dn = dy / into, foot = !!(w.wf & 128), k, n, sw, sx, i, j, a, b;
    function go(d) { q.u = u + al * d; q.y = y + dn * d; }
    if (foot && y < g) {
      if (w.bf & 1 && w.wf & 16) {     // a shop window, or the glass of its door
        n = Math.max(1, Math.floor(L2 / 6.2 + 0.5)); sw = L2 / n; k = M.clamp(Math.floor(u / sw), 0, n - 1); var id = k * 13 + seed, r2 = F.h11(id + 2.3), r3 = F.h11(id + 6.1), pier = 0.32, sy0 = g - 0.22 - Math.min(0.95, g * 0.24), kick = 0.38 + 0.25 * r2, doorX = r3 > 0.3 && r3 < 0.6 ? sw * 0.5 : r3 < 0.5 ? pier + 0.7 : sw - pier - 0.7;
        var H = RP.Clock ? RP.Clock.h : 12, da = F.h11(id + 8.8), off = 6.6 + 3 * da + (r2 >= 0.5 ? 3.2 : 0), on = 19.2 + 2.6 * (da * 7.3 % 1); if (H < off || H >= on) if (da < 0.94 && F.h11(id + 5.2) > 0.45) return 'metal';     // the shutter is down
        go(0.22); sx = q.u - k * sw; if (Math.abs(sx - doorX) < 0.5 && q.y < 2.3) return out(k * sw + doorX - 0.4, k * sw + doorX + 0.4, 0.25, 2.2, 0.22, 'd' + k);
        n = Math.max(1, Math.floor((sw - 2 * pier) / 1.9)); a = (sw - 2 * pier) / n; j = M.clamp(Math.floor((sx - pier) / a), 0, n - 1); return out(k * sw + pier + j * a + 0.05, k * sw + pier + (j + 1) * a - 0.05, kick, sy0 - 0.1, 0.22, 's' + k + '.' + j);
      }
      if (L2 < 2.4) return null; var base = s.base, B0 = s.bay; if (base === 4) return null; b = Math.min(s.edge, L2 * 0.12); var gb = base === 3 ? 3.1 : base === 2 ? 3.3 : (L2 - 2 * b) / Math.max(1, Math.floor((L2 - 2 * b) / B0 + 0.5));
      n = Math.max(1, Math.floor((L2 - 0.8) / gb + 0.5)); sw = (L2 - 0.8) / n; k = M.clamp(Math.floor((u - 0.4) / sw), 0, n - 1); if (base === 0 && F.h11(k * 7 + seed) >= 0.6) return null; var dk = (w.wf & 12) || (w.wf & 3) === 1 ? Math.floor(n * (base === 1 ? (F.h11(seed + 1) < 0.5 ? 0.02 : 0.98) : 0.5)) : -9; if (k === dk && L2 > 3.5) return null;
      var ow = base === 3 ? sw - 0.3 : base === 2 ? Math.min(2.1, sw - 0.9) : Math.min(1.05, sw - 0.6), oh = base === 3 ? g - 0.55 : base === 2 ? Math.min(3, g - 0.75) : 1.75, os = base === 3 ? 0.12 : base === 2 ? 0.55 : Math.max(0.9, g - oh - 0.7), dp = base === 3 ? 0.35 : 0.22, nx = base === 3 ? 2 : base === 2 ? 3 : 1, ny = base === 3 ? 1 : base === 2 ? 3 : 2; if (ow < 0.3) return null;
      go(dp); a = q.u - (0.4 + (k + 0.5) * sw - ow / 2); b = q.y - os; if (a < 0 || a > ow || b < 0 || b > oh) return null; i = Math.min(nx - 1, Math.floor(a / ow * nx)); j = Math.min(ny - 1, Math.floor(b / oh * ny)); a = 0.4 + (k + 0.5) * sw - ow / 2; return out(a + i * ow / nx + 0.04, a + (i + 1) * ow / nx - 0.04, os + j * oh / ny + 0.04, os + (j + 1) * oh / ny - 0.04, dp, 'g' + k + '.' + i + '.' + j);
    }
    // the windows above
    if (!s.type || s.type === 7 || L2 < 2.3) return null; var edge = Math.min(s.edge, L2 * 0.12), nb2 = Math.max(1, Math.floor((L2 - 2 * edge) / s.bay + 0.5)), bw = (L2 - 2 * edge) / nb2, bi = M.clamp(Math.floor((u - edge) / bw), 0, nb2 - 1), fh = w.fh, fit = (w.H - g) / Math.max(1, Math.floor((w.H - g) / fh + 0.5)); if (fit > fh * 0.85 && fit < fh * 1.18) fh = fit;
    var fl = Math.floor((y - g) / fh), corH = s.cor > 0 && w.wf & 64 ? s.ch : 0, room = w.H - corH * 0.7 - (g + fl * fh), wide = s.type === 5 || s.type === 4, ww = Math.min(s.w * Math.min(bw / s.bay, 1.25), bw - (wide ? 0 : 0.34)), wh = Math.min(s.h, fh - s.sill - 0.25); if (room < s.sill + wh + 0.1) { wh = room - s.sill - 0.1; if (wh < 0.85) return null; }
    if ((w.wf & 3) === 0 && !wide && w.si !== 23 && F.h11(w.id + seed) < 0.8) return null;     // (a wall at the back: half of them have none)
    go(s.dep); a = q.u - (edge + (bi + 0.5) * bw - ww / 2); b = q.y - g - fl * fh - s.sill; if (a < 0 || a > ww || b < 0 || b > wh) return null; var cx = Math.max(1, s.px), cy = Math.max(1, s.py); i = Math.min(cx - 1, Math.floor(a / ww * cx)); j = Math.min(cy - 1, Math.floor(b / wh * cy)); a = edge + (bi + 0.5) * bw - ww / 2; b = g + fl * fh + s.sill;
    return out(a + i * ww / cx + 0.05, a + (i + 1) * ww / cx - 0.05, b + j * wh / cy + 0.05, b + (j + 1) * wh / cy - 0.05, s.dep, 'w' + bi + '.' + fl + '.' + i + '.' + j);
  };
  function ptOf(u, y, dep, v) { var s = w.L - w.off - u; return v.set(w.x0 + w.dx * s - w.nx * dep, y, w.z0 + w.dz * s - w.nz * dep); }
  function onPane(p, heavy, dx, dy, dz) {
    var pw = p.u1 - p.u0, ph = p.y1 - p.y0, st2 = panes[p.key]; if (st2 && st2.gone) return 'air'; st2 = st2 || (panes[p.key] = { n: 0, gone: false, L: [] }); st2.n += heavy ? 2 : 1; ptOf(p.u, p.y, p.dep, _p); K.last = _p;
    if (st2.n < 3 && !(pw * ph < 0.4 && (heavy || st2.n > 1))) { var sz = Math.min((pw * ph > 1.5 ? 0.75 : 0.5) + Math.random() * 0.35, 2.2 * Math.min(p.u - p.u0, p.u1 - p.u, p.y - p.y0, p.y1 - p.y) + 0.16), o = put(9 + Math.random() * 3 | 0, 1, 0.8, p.dep, sz, sz, 0); lay(o, _p.x, _p.y, _p.z, w.nx, 0, w.nz, sz, sz, Math.random() * 6.283); st2.L.push(o); K.shards(_p.x, _p.y, _p.z, w.nx * 1.2, 0.3, w.nz * 1.2, 3); return 'glass'; }
    st2.gone = true; st2.L.forEach(function (m) { mesh.setMatrixAt(m.i, OFF); m.on = false; }); st2.L = []; dirty = true; ptOf((p.u0 + p.u1) / 2, (p.y0 + p.y1) / 2, p.dep, _p); var x = _p.x, y = _p.y, z = _p.z, g = put(-1, 1, 0.9, p.dep, pw, ph, Math.random() * 50); g.key = p.key;
    g.m.makeBasis(_x.set(-w.dx * pw, 0, -w.dz * pw), _y.set(0, ph, 0), _z.set(w.nx, 0, w.nz)).setPosition(x + w.nx * 0.004, y, z + w.nz * 0.004); mesh.setMatrixAt(g.i, g.m);
    K.shards(x + w.nx * (p.dep + 0.05), y, z + w.nz * (p.dep + 0.05), w.nx * 0.7, -0.2, w.nz * 0.7, Math.round(9 + pw * ph * 8), pw, ph, w.dx, w.dz); if (RP.Audio) RP.Audio.impact('glass', _p, 1.6); RP.emit('broke', { kind: 'glass', pos: new T.Vector3(x, y, z), by: K.by || null }); return 'glass';
  }

  // ------------------------------------------------------------------ the mark of one round
  K.hit = function (h, dx, dy, dz, heavy) {
    var mat = h.mat || 'stone', b = h.box, x = h.x, y = h.y, z = h.z, s = heavy ? 1.5 : 1; if (!mesh) return mat; K.last = null;
    if (mat === 'water' || mat === 'cloth' || mat === 'flesh') return mat;
    if (b && (b.veh || b.parked || mat === 'car')) { var v = b.veh || b.parked; if (v && v.h) onCar(v.h, x, y, z, dx, dy, dz, rnd(0.07, 0.1) * s); return 'car'; }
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
      if (!mesh || !on) return; if (sdt) fall(sdt);
      for (var i = 0; i < L.length; i++) {
        var o = L[i], h = o.h; if (!h) continue; if (h.i !== o.hi) { o.h = null; mesh.setMatrixAt(i, OFF); dirty = true; continue; } if (o.was.equals(h.m)) continue; o.was.copy(h.m); _m.multiplyMatrices(h.m, o.at); mesh.setMatrixAt(i, _m); dirty = true;
      }
      if (dirty) { dirty = false; mesh.instanceMatrix.needsUpdate = true; A.needsUpdate = B.needsUpdate = true; }
    },
    clear: function () { L = []; S = []; next = ns = 0; panes = {}; if (mesh) mesh.count = bits.count = 0; }
  });
})();
