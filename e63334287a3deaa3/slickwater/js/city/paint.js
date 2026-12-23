/*
 * What is painted on the road (RP.Paint): red bus lanes, green bike lanes with their buffers, words, bicycles and turn arrows, block by
 * block as the City's records have them (assets/streets/paint.json, tools/streets/paint.py). A street with such lanes is divided
 * anew from curb to curb: RP.Roads' lanes move over (e.f, e.r), and so do the cars parked beside them.
 * After paint.py, tools/city/lanes.py must run again: it moves the lanes that still lie beside their road, on highways too.
 *
 * It draws nothing of its own: a tile's paint (RP.Ground.marks) is taken apart as the tile comes in, the lines that no longer hold are
 * left out, and one mesh with everything goes back in its place, so it costs no draw call. The kinds from 20 on are drawn here.
 *
 *   RP.Paint.of(e)     the record of a piece of street, or undefined: { pl, pr: the middle of the parked cars left and right, metres right of
 *                      its middle, 0: none, B: [[kind, middle, width, way]] } (the kinds: paint.py)
 *   e.kl, e.kr         how many metres from the curb on the left and right of a piece of street are not for driving (bikes, parked cars)
 *   RP.Paint.tile(t)   for streets.js: before anybody else looks at a tile
 */
(function () {
  'use strict';
  var A = RP.Paint = { data: null, n: 0 }, sec = [], lots = new Map(), cross = new Map(), mat = null, tex = { value: null }, _a = {}, _b = {}, TILE = 256;
  A.load = function () {
    var pic = fetch('assets/streets/paint.png?v=1').then(function (q) { return q.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); }).then(function (m) {
      var t = new THREE.Texture(m); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, RP.R && RP.R.aniso || 4); t.needsUpdate = true; tex.value = t; });
    return Promise.all([fetch('assets/streets/paint.json?v=6').then(function (r) { if (!r.ok) throw new Error('paint.json ' + r.status); return r.json(); }), pic]).then(function (q) { A.data = q[0]; }, function (e) { console.warn('Paint: ' + e.message + ', the streets keep their plain lines'); });
  };
  A.of = function (e) { return sec[e.i]; };

  A.init = function () {
    var R = RP.Roads, D = A.data; if (!R.E.length) return;
    if (D) D.R.forEach(function (q) {
      var e = R.E[q[0]], m; if (!e || e.kind === 'deck' || e.kind === 'park') return; m = R.at(e, e.L / 2, 0, _a); if (Math.hypot(m.x - q[1] / 10, m.z - q[2] / 10) > 3 || e.f.length > 0 !== q[3].length > 0 || e.r.length > 0 !== q[4].length > 0) { A.lost = (A.lost || 0) + 1; return; }   // (roads.json was made anew: make this anew too)
      var c = function (v) { return v / 100; }, o = sec[e.i] = { pl: q[5] / 100, pr: q[6] / 100, B: q[7].map(function (b) { return [b[0], b[1] / 100, b[2] / 100, b[3]]; }), was: e.park };
      e.f = q[3].map(c); e.r = q[4].map(c); e.park = (o.pl ? 1 : 0) | (o.pr ? 2 : 0); var all = e.f.concat(e.r); e.wl = Math.max(e.wl, 1.4 - Math.min.apply(null, all)); e.wr = Math.max(e.wr, 1.4 + Math.max.apply(null, all)); e.w = e.wl + e.wr; e.kl = e.kr = 0.3; A.n++;   // (a street whose lanes were moved to where its roadway is)
      if (o.pl) e.kl = e.wl + o.pl + 1.18; if (o.pr) e.kr = e.wr - o.pr + 1.18;
      o.B.forEach(function (b) { if (b[0] < 20 || b[0] === 27) return; if (b[1] - b[2] / 2 < -e.wl + 3.3) e.kl = Math.max(e.kl, e.wl + b[1] + b[2] / 2); if (b[1] + b[2] / 2 > e.wr - 3.3) e.kr = Math.max(e.kr, e.wr - b[1] + b[2] / 2); });
    });
    R.E.forEach(function (e) {
      if (e.kind !== 'street' && !sec[e.i]) return; var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < e.P.length; i += 2) { x0 = Math.min(x0, e.P[i]); x1 = Math.max(x1, e.P[i]); z0 = Math.min(z0, e.P[i + 1]); z1 = Math.max(z1, e.P[i + 1]); }
      e.box = [x0 - 20, z0 - 20, x1 + 20, z1 + 20]; if (!sec[e.i] && Math.max(e.f.length, e.r.length) < 3) return;
      for (var x = Math.floor((x0 - 16) / TILE); x <= Math.floor((x1 + 16) / TILE); x++) for (var z = Math.floor((z0 - 16) / TILE); z <= Math.floor((z1 + 16) / TILE); z++) { var k = x + '_' + z, l = lots.get(k); if (!l) lots.set(k, l = []); l.push(e); }
    });
    // crossings the City's outlines had no paint for: [x, z, x, z] from curb to curb
    if (D && D.X && !A.lost) D.X.forEach(function (q) { var k = Math.floor((q[0] + q[2]) / 20 / TILE) + '_' + Math.floor((q[1] + q[3]) / 20 / TILE), l = cross.get(k); if (!l) cross.set(k, l = []); l.push(q); });
    if (tex.value && RP.Ground.markMat) material();
  };

  // the ground's own paint material with more kinds in it: it keeps its weather, wear and light
  function material() {
    var M = RP.Ground.markMat, from = 'a *= 1.0 - wear; if (a < 0.004) discard;'; mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.name = 'paint'; mat.defines = Object.assign({}, M.defines); mat.customProgramCacheKey = function () { return 'gb-streets-paint'; };
    mat.onBeforeCompile = function (s, r) {
      M.onBeforeCompile.call(mat, s, r); s.uniforms.uPaintT = tex; if (s.fragmentShader.indexOf(from) < 0) { console.warn('Paint: the ground\'s shader has changed'); return; }
      s.fragmentShader = s.fragmentShader.replace('flat varying float vLen;', 'flat varying float vLen; uniform sampler2D uPaintT;').replace(from, [
        'if (k >= 20 && k < 30) { float d = abs(x), g = (s.r / 0.0441); bool field = k == 20 || k == 21 || k == 24 || k == 28; float ln = 0.0;',
        '  if (field) { a = cov(x, -hw, hw, w.y) * (k == 20 ? 0.93 : 0.90); if (k == 28) a *= mix(cov(mod(l, 1.5), 0.0, 0.75, w.x), 0.5, smoothstep(0.7, 2.0, w.x));',
        '    c = (k == 20 ? vec3(0.250, 0.052, 0.038) : vec3(0.058, 0.185, 0.078)) * clamp(0.62 + 0.38 * g, 0.5, 1.4) * (0.86 + 0.28 * vn(P.xz * 0.33 + 7.0)); float tr = k == 20 ? smoothstep(0.55, 0.0, abs(d - 0.92)) : 0.0; c *= 1.0 - 0.30 * tr * vn(vec2(l * 0.12, 3.0)); wear *= k == 20 ? 0.40 + 0.35 * tr : 0.40; gRough = 0.72;',
        '    if (k == 24) { ln = cov(x, -0.05, 0.05, w.y) * mix(cov(mod(l, 4.0), 0.0, 1.6, w.x), 0.4, smoothstep(1.5, 4.0, w.x)); c = mix(c, vec3(0.62, 0.36, 0.035), ln); } }',
        '  else { float p = k == 22 ? 2.4 : 1.5, u = l + (k == 22 ? x * 1.1 : x), ww = length(vec2(dFdx(u), dFdy(u))) + 1e-4; a = max(cov(d, hw - 0.12, hw, w.y), cov(d, -1.0, hw, w.y) * mix(cov(mod(u, p), 0.0, k == 22 ? 0.26 : 0.42, ww), (k == 22 ? 0.26 : 0.42) / p, smoothstep(p * 0.4, p, ww))); if (k == 26) a = max(a, max(cov(l, 0.0, 0.12, w.x), cov(l, L - 0.12, L, w.x))); } }',
        'else if (k >= 30) { vec2 q = clamp(vec2(x / hw * 0.5 + 0.5, l / L), 0.004, 0.996), sc = vec2(0.25, 1.0); vec2 gx = vec2(dFdx(x), dFdx(l)) / vec2(2.0 * hw, L) * sc, gy = vec2(dFdy(x), dFdy(l)) / vec2(2.0 * hw, L) * sc; a = textureGrad(uPaintT, vec2((float(k - 30) + q.x) * 0.25, q.y), gx, gy).r; a = mix(smoothstep(0.35, 0.65, a), a, smoothstep(0.02, 0.06, w.y)); wear *= 0.8; }',
        from].join('\n')).replace('c * (k < 16 ?', 'c * (k < 16 || k >= 20 ?');
    };
  }

  // where a place lies along a piece of street: _p.s metres along, _p.o metres to the right of its middle
  var _p = { s: 0, o: 0, d: 0 };
  function on(e, x, z) {
    var best = 1e9, P = e.P; for (var j = 0; j < e.S.length - 1; j++) { var x0 = P[j * 2], z0 = P[j * 2 + 1], l = e.S[j + 1] - e.S[j]; if (l < 1e-3) continue; var u = (P[j * 2 + 2] - x0) / l, v = (P[j * 2 + 3] - z0) / l, s = (x - x0) * u + (z - z0) * v, c = Math.max(0, Math.min(l, s)), dx = x - x0 - u * c, dz = z - z0 - v * c, d = dx * dx + dz * dz; if (d < best) { best = d; _p.s = e.S[j] + s; _p.o = (z - z0) * u - (x - x0) * v; } }
    return best < 1e9;
  }
  function inside(e, x, z, pad) { var b = e.box; if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) return false; on(e, x, z); return _p.s > e.sa - pad && _p.s < e.L - e.sb + pad && _p.o > -e.wl - 0.4 && _p.o < e.wr + 0.4; }
  var known = new Map(); function turns(e, way) { var key = e.i * 2 + (way > 0 ? 1 : 0), was = known.get(key); if (was) return was; var o = { l: false, r: false, s: null }, w = 1; RP.Roads.next(e, way).forEach(function (q) { if (q.back || !q.e.ok && q.e.kind === 'street') return; if (q.turn < -0.5) o.l = true; else if (q.turn > 0.5) o.r = true; else if (Math.abs(q.turn) < w) { w = Math.abs(q.turn); o.s = q; } }); known.set(key, o); return o; }

  // nobody parks on a sidewalk, a plaza or an island, before a hydrant (15 feet) or in a bus stop: 15 m to either side of its shelter. Said of a tile's own hydrants and shelters
  A.free = function (t) {
    var C = t.props && t.props[3], H = t.props && t.props[1] || [], W = t.props && t.props[6] || [], out = [], i, j; if (!C || !C.length) return;
    function rel(Q, i, x, z, along) { var dx = x - Q[i], dz = z - Q[i + 2], s = Math.sin(Q[i + 3]), c = Math.cos(Q[i + 3]), f = dx * s + dz * c, a = dx * c - dz * s; return f > 0 && f < 5 && Math.abs(a) < along; }
    for (j = 0; j < C.length; j += 6) { var x = C[j], z = C[j + 2], g = RP.City.kind(x, z), no = g === 1 || g === 2 || g === 4 || g === 5 || g === 6 || g === 8; for (i = 0; i < H.length && !no; i += 6) no = Math.hypot(H[i] - x, H[i + 2] - z) < 4.6; for (i = 0; i < W.length && !no; i += 6) no = rel(W, i, x, z, 15); if (!no) for (i = 0; i < 6; i++) out.push(C[j + i]); }
    if (out.length < C.length) t.props[3] = new Float32Array(out);
  };
  // how much of the four-cornered a lies in b (0 to 1)
  A.over = over;
  function over(a, b) {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 70) return 0; var n = 0, m = 0; for (var u = 0.04; u < 1; u += 0.08) for (var v = 0.1; v < 1; v += 0.2) {
      var x = (a[0] * (1 - u) + a[2] * u) * (1 - v) + (a[6] * (1 - u) + a[4] * u) * v, z = (a[1] * (1 - u) + a[3] * u) * (1 - v) + (a[7] * (1 - u) + a[5] * u) * v, s = 0; m++;
      for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; s += (b[j * 2] - b[i * 2]) * (z - b[i * 2 + 1]) - (b[j * 2 + 1] - b[i * 2 + 1]) * (x - b[i * 2]) > 0 ? 1 : -1; } if (s === 4 || s === -4) n++; } return n / m;
  }
  // a park has come in after its tile, and what was road is a plaza now: whoever stood there is gone
  A.late = function () {
    for (var k in RP.City.tiles) { var t = RP.City.tiles[k], C = t.props && t.props[3], out = [], j, i; if (!C) continue;
      for (j = 0; j < C.length; j += 6) { var g = RP.City.kind(C[j], C[j + 2]); if (g === 1 || g === 2 || g === 4 || g === 5 || g === 6 || g === 8) { if (RP.Parked && RP.Parked.clearAt) RP.Parked.clearAt(C[j], C[j + 2], 0.6); } else for (i = 0; i < 6; i++) out.push(C[j + i]); }
      if (out.length < C.length) t.props[3] = new Float32Array(out); }
  };
  A.tile = function (t) {
    var L = lots.get(t.tx + '_' + t.tz), more = cross.get(t.tx + '_' + t.tz); if (!L && more) L = []; if (!L || !t.marks || !mat) return; var t0 = performance.now(), R = RP.Roads, G = t.marks.geometry, I = G.attributes.aP.data.array, U = G.attributes.aK.data.array, n = U.length / 64, ox = t.x0 + TILE / 2, oz = t.z0 + TILE / 2, low = [], top = [], keep = [], i, k, e;
    var S = L.filter(function (e) { return sec[e.i]; });
    // two crossings painted over each other (at slanting corners): the striped one stays before the plain one, the shorter before the longer
    var Z = [], dead = {}; for (i = 0; i < n; i++) { k = U[i * 64 + 8]; if (k !== 4 && k !== 14) continue; var c4 = []; for (var c = 0; c < 4; c++) c4.push(I[i * 32 + c * 8] / 64 + ox, I[i * 32 + c * 8 + 1] / 64 + oz); Z.push({ i: i, k: k, p: c4, l: Math.max(Math.hypot(c4[2] - c4[0], c4[3] - c4[1]), Math.hypot(c4[6] - c4[0], c4[7] - c4[1])) }); }
    Z.sort(function (a, b) { return a.k - b.k || a.l - b.l; }); var laid = []; Z.forEach(function (q) { if (laid.some(function (o) { return over(q.p, o.p) > 0.12 || over(o.p, q.p) > 0.12; })) dead[q.i] = true; else laid.push(q); });
    for (i = 0; i < n; i++) {
      k = U[i * 64 + 8]; if (dead[i] || k >= 8 && k <= 10) continue; if (k < 3 || k === 17) { var a = i * 32, x = (I[a] + I[a + 8] + I[a + 16] + I[a + 24]) / 256 + ox, z = (I[a + 1] + I[a + 9] + I[a + 17] + I[a + 25]) / 256 + oz, gone = false; for (var j = 0; j < S.length && !gone; j++) gone = inside(S[j], x, z, 1); if (gone) continue; }
      keep.push(i);
    }
    // a strip along e from s0 to s1, off to the right of its middle, read by those going `way`: pieces of 60 m at most, each in the tile its middle lies in
    function strip(to, kind, e, s0, s1, off, w, way) {
      var c = [s0], j, s; for (j = 1; j < e.S.length - 1; j++) if (e.S[j] > s0 + 0.5 && e.S[j] < s1 - 0.5) c.push(e.S[j]); c.push(s1);
      for (j = 0; j < c.length - 1; j++) { var m = Math.ceil((c[j + 1] - c[j]) / 60), d = (c[j + 1] - c[j]) / m; for (s = 0; s < m; s++) quad(to, kind, e, c[j] + s * d, c[j] + (s + 1) * d, off, w, way, c[j] + s * d - s0); }
    }
    function quad(to, kind, e, s0, s1, off, w, way, ph) { var p = R.at(e, s0, off, _a), q = R.at(e, s1, off, _b), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; if (x < t.x0 || z < t.z0 || x >= t.x0 + TILE || z >= t.z0 + TILE) return; if (way < 0) to.push(kind, q.x, q.z, p.x, p.z, w, 0, e.i); else to.push(kind, p.x, p.z, q.x, q.z, w, ph || 0, e.i); }
    // something `len` long, `s` metres before (s > 0) the stop line of those going `way`, or -s metres after they came in
    function sign(kind, e, way, s, off, w, len) { var end = way > 0 ? e.L - (e.sb || e.db) - 1.8 : (e.sa || e.da) + 1.8, start = way > 0 ? (e.sa || e.da) + 1.8 : e.L - (e.sb || e.db) - 1.8, m = s > 0 ? end - way * s : start - way * s; var a = way > 0 ? m : m - len; for (var j = 0; j < 3; j++) { var p = R.at(e, a + len * j / 2, off, _a); if (p.x >= t.x0 && p.z >= t.z0 && p.x < t.x0 + TILE && p.z < t.z0 + TILE && RP.City.kind(p.x, p.z) !== 0) return; } quad(top, kind, e, a, a + len, off, w, way); }   // (none on an island)
    L.forEach(function (e) {
      var o = sec[e.i], s0 = (e.sa || e.da) + 1.8, s1 = e.L - (e.sb || e.db) - 1.8, long = s1 - s0; if (long < 9) return;
      if (o) o.B.forEach(function (b) {
        var k = b[0], way = b[3] || 1, s; if (k === 20 || k === 21 || k === 24) strip(low, k, e, s0, s1, b[1], b[2], way); else if (k === 22 || k < 20) strip(k === 17 ? low : top, k, e, s0, s1, b[1], b[2], way);
        if (k === 20 || k === 25) for (s = 7; s < long - 9; s += 48) { sign(30, e, way, -s, b[1], 2.3, 2.6); sign(31, e, way, -s - 3.9, b[1], 2.3, 2.6); }
        if (k === 21 || k === 23) for (s = 3; s < long - 4; s += 42) sign(32, e, way, -s, b[1], 1.05, 2.7);
        if (k === 24) for (s = 3; s < long - 4; s += 42) { sign(32, e, way, -s, b[1] + way * b[2] / 4, 0.95, 2.5); sign(32, e, -way, -s, b[1] - way * b[2] / 4, 0.95, 2.5); }
        if (k === 27) for (s = 5; s < long - 5; s += 50) sign(33, e, way, -s, b[1], 1.05, 2.9);
        if (k === 21 || k === 24) {                                          // and on across the junction in green dashes, to the lane that goes on
          var q = turns(e, way).s, g = q && sec[q.e.i] && sec[q.e.i].B.filter(function (c) { return (c[0] === 21 || c[0] === 24) && (c[3] || 1) === q.dir; })[0];
          if (g) { var p = R.at(e, way > 0 ? e.L - e.db : e.da, b[1], _a), r = R.at(q.e, q.dir > 0 ? q.e.da : q.e.L - q.e.db, g[1], _b), x = (p.x + r.x) / 2, z = (p.z + r.z) / 2, d = Math.hypot(p.x - r.x, p.z - r.z); if (d > 4 && d < 60 && x >= t.x0 && z >= t.z0 && x < t.x0 + TILE && z < t.z0 + TILE) low.push(28, p.x, p.z, r.x, r.z, Math.min(b[2], g[2]), 0, e.i); }
        }
      });
      [[e.f, 1], [e.r, -1]].forEach(function (h) {
        var l = h[0], way = h[1]; if (!l.length) return; var T = null, by = l.slice().sort(function (a, b) { return (a - b) * way; });
        if (o && !(e.f.length && e.r.length)) { var p = way > 0 ? o.pl : o.pr; if (p && float(o, p)) { T = turns(e, way); if (long > 34) { if (T.l) { sign(9, e, way, 11, p, 1.5, 3); sign(31, e, way, 6, p, 1.8, 2.4); } else strip(top, 26, e, way > 0 ? s1 - 7 : s0, way > 0 ? s1 : s0 + 7, p, 2.0, way); } } }
        if (l.length < 3 || long < 45) return; var first = !T; T = T || turns(e, way); by.forEach(function (c, j) { sign(j === 0 && T.l && first ? 9 : j === by.length - 1 && T.r ? 10 : 8, e, way, 11, c, 1.5, 3); });
      });
    });
    if (more) more.forEach(function (q, i) { var hx = (q[2] - q[0]) / 10, hz = (q[3] - q[1]) / 10, hl = Math.hypot(hx, hz) || 1, wx = -hz / hl * 1.7, wz = hx / hl * 1.7, a = q[0] / 10, b = q[1] / 10, m = [a + wx, b + wz, a + hx + wx, b + hz + wz, a + hx - wx, b + hz - wz, a - wx, b - wz]; if (laid.some(function (o) { return over(m, o.p) > 0.12 || over(o.p, m) > 0.12; })) return; laid.push({ p: m }); top.push(4, q[0] / 10, q[1] / 10, q[2] / 10, q[3] / 10, 3.4, 0, i); });
    var N = low.length / 8 + keep.length + top.length / 8, buf = new ArrayBuffer(N * 64), V = new Int16Array(buf), B = new Uint8Array(buf), X = new Uint16Array(N * 6), at = 0;
    function put(l) {
      for (var i = 0; i < l.length; i += 8, at++) {
        var x0 = (l[i + 1] - ox) * 64, z0 = (l[i + 2] - oz) * 64, x1 = (l[i + 3] - ox) * 64, z1 = (l[i + 4] - oz) * 64, w = l[i + 5] * 32, len = Math.hypot(x1 - x0, z1 - z0) || 1, px = -(z1 - z0) / len * w, pz = (x1 - x0) / len * w, hw = Math.max(1, Math.min(255, Math.round(w)));
        for (var j = 0; j < 4; j++) { var o = (at * 4 + j) * 8, b = (at * 4 + j) * 16, e = j === 1 || j === 2, s = j < 2 ? -1 : 1; V[o] = Math.round((e ? x1 : x0) + px * s); V[o + 1] = Math.round((e ? z1 : z0) + pz * s); V[o + 2] = e ? Math.min(32767, len) : 0; V[o + 3] = s * hw; V[o + 6] = Math.min(32767, len); B[b + 8] = l[i]; B[b + 9] = hw; B[b + 10] = Math.round((l[i + 6] % 12.2) * 20); B[b + 11] = (l[i + 7] * 37) & 255; }
      }
    }
    put(low); keep.forEach(function (q) { B.set(U.subarray ? new Uint8Array(I.buffer, I.byteOffset + q * 64, 64) : U, at * 64); at++; }); put(top);
    for (i = 0; i < N; i++) { var v = i * 4, q = i * 6; X[q] = v; X[q + 1] = v + 1; X[q + 2] = v + 2; X[q + 3] = v; X[q + 4] = v + 2; X[q + 5] = v + 3; }
    var m = RP.Ground.marks({ v: buf, i: X, n: N * 4 }, G.boundingBox); t.marks.geometry = m.geometry; t.marks.material = mat; G.dispose();
    cars(t, S); t.paintMs = performance.now() - t0;
  };
  // parked cars that stand clear of the curb, with the bike lane behind them
  function float(o, p) { return o.B.some(function (b) { return (b[0] === 21 || b[0] === 24) && b[1] * p > 0 && Math.abs(b[1]) > Math.abs(p); }); }
  // is a place in a bike lane that lies outside the curbs, behind an island
  function inBikes(e, x, z) { var o = sec[e.i], b = e.box; if (!o || x < b[0] || z < b[1] || x > b[2] || z > b[3]) return false; for (var i = 0; i < o.B.length; i++) { var q = o.B[i]; if (q[0] !== 21 && q[0] !== 24) continue; on(e, x, z); return _p.s > 0 && _p.s < e.L && Math.abs(_p.o - q[1]) < q[2] / 2 + 0.8; } return false; }
  function cars(t, S) {
    var B = t.props && t.props[3], out = []; if (!B || !S.length) return;
    for (var i = 0; i < B.length; i += 6) {
      var x = B[i], z = B[i + 2], e = null, o; for (var j = 0; j < S.length && !e; j++) if (inside(S[j], x, z, 4)) e = S[j]; if (!e && S.some(function (h) { return inBikes(h, x, z); })) continue; if (!e) { for (j = 0; j < 6; j++) out.push(B[i + j]); continue; }
      o = sec[e.i]; var p = _p.o < 0 ? o.pl : o.pr, s = _p.s; if (!p) continue;
      if (float(o, p)) { var way = e.f.length ? 1 : -1, d = way > 0 ? e.L - e.sb - s : s - e.sa; if (d < (turns(e, way).l ? 24 : 12)) continue; }   // (the last metres are for those who turn, or kept clear to see)
      var q = RP.Roads.at(e, s, p, _a); if (q.x >= t.x0 && q.z >= t.z0 && q.x < t.x0 + TILE && q.z < t.z0 + TILE && (RP.City.kind(q.x, q.z) !== 0 || RP.City.kind(q.x + Math.cos(B[i + 3]) * 0.6, q.z - Math.sin(B[i + 3]) * 0.6) !== 0 || RP.City.kind(q.x - Math.cos(B[i + 3]) * 0.6, q.z + Math.sin(B[i + 3]) * 0.6) !== 0)) continue; out.push(q.x, B[i + 1], q.z, B[i + 3], B[i + 4], B[i + 5]);
    }
    t.props[3] = new Float32Array(out);
  }
})();
