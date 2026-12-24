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
  // the white lattice that keeps a junction clear, where some of it was still to be seen in the State of New Jersey's aerial pictures of 2023: a middle, then lines from x z to x z in tenths of a metre from there
  var LATTICE = [
    [-3, 636, 5, -45, 56, -1, 48, -45, 96, -4, -33, 0, 0, 28, -51, 22, -7, 58, 3, -15, 27, 12, 64, 6, 94, 31, -2, -20, 22, -46, 17, -1, 65, -46, 58, -1, 99, -38, -45, 56, 17, 1, -51, 24, -29, 2, 39, 19, 60, -1, 81, 49, 92, 40],
    [-3, 557, -47, -46, 6, 5, -10, -46, 10, -33, 8, -33, -49, 20],
    [271, -405, 40, -66, 98, -20, 40, -38, 103, 5, 42, -13, 92, -49, 74, 1, 98, -16, -90, -49, -40, 19, -54, -52, -15, -20, -90, 9, -19, -45, -86, -16, -51, -45],
    [271, -967, 19, -13, 64, 26, 68, -8, 98, 21, 26, 23, 44, 41, -70, 44, -27, 84, -11, 60, 9, 84, 39, 7, 59, -13, 62, 26, 85, 1, 44, 41, 62, 26, -68, 80, -31, 42, -24, 78, 9, 44, 7, 80, 18, 69],
    [894, -1054, -131, -39, -86, 0, -140, -14, -126, 2, 55, -2, 98, 43, 80, -12, 110, 16, 55, 36, 74, 54, -44, 43, -22, 62, -15, 32, 3, 48, -140, -25, -126, -39, -126, -5, -86, -39, -97, 9, -86, -4, 55, 36, 110, -25, 74, 54, 110, 16, -44, 61, -15, 32, -15, 64, 5, 48, 17, 66, 35, 50]];
  A.load = function () {
    var pic = fetch('assets/streets/paint.png?v=1').then(function (q) { return q.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); }).then(function (m) {
      var t = new THREE.Texture(m); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, RP.R && RP.R.aniso || 4); t.needsUpdate = true; tex.value = t; });
    return Promise.all([fetch('assets/streets/paint.json?v=34').then(function (r) { if (!r.ok) throw new Error('paint.json ' + r.status); return r.json(); }), pic]).then(function (q) { A.data = q[0]; }, function (e) { console.warn('Paint: ' + e.message + ', the streets keep their plain lines'); });
  };
  A.more = [];   // f(tile, low, top): pushes [kind, x, z, x, z, width, 0, number] on either
  A.of = function (e) { return sec[e.i]; };
  // crossings of wide streets are painted 5 to 6 m deep, not the 3.3 m of a side street (measured on aerial photos): 1.4 m of it away from the junction, 1 m toward it. e.xa, e.xb: by how much an end was moved out
  var OUT = 1.4, IN = 1; function deep(e) { var w = e.wl + e.wr; return e.kind === 'street' && e.L > 45 && (w >= 11 || w >= 7 && /\bAv\b|^Av |Broadway|Bowery/.test(e.name)); }

  A.init = function () {
    var R = RP.Roads, D = A.data; if (!R.E.length) return;
    if (D) D.R.forEach(function (q) {
      var e = R.E[q[0]], m; if (!e || e.kind === 'deck' || e.kind === 'park') return; m = R.at(e, e.L / 2, 0, _a); if (Math.hypot(m.x - q[1] / 10, m.z - q[2] / 10) > 3 || e.f.length > 0 !== q[3].length > 0 || e.r.length > 0 !== q[4].length > 0) { A.lost = (A.lost || 0) + 1; return; }   // (roads.json was made anew: make this anew too)
      var c = function (v) { return v / 100; }, o = sec[e.i] = { pl: q[5] / 100, pr: q[6] / 100, B: q[7].map(function (b) { return [b[0], b[1] / 100, b[2] / 100, b[3]]; }), was: e.park };
      e.f = q[3].map(c); e.r = q[4].map(c); e.park = (o.pl ? 1 : 0) | (o.pr ? 2 : 0); var all = e.f.concat(e.r); e.wl = Math.max(e.wl, 1.4 - Math.min.apply(null, all)); e.wr = Math.max(e.wr, 1.4 + Math.max.apply(null, all)); e.w = e.wl + e.wr; e.kl = e.kr = 0.3; A.n++;   // (a street whose lanes were moved to where its roadway is)
      if (o.pl) e.kl = e.wl + o.pl + 1.18; if (o.pr) e.kr = e.wr - o.pr + 1.18;
      o.B.forEach(function (b) { if (b[0] < 20 || b[0] === 27 || b[0] === 35) return; if (b[1] - b[2] / 2 < -e.wl + 3.3) e.kl = Math.max(e.kl, e.wl + b[1] + b[2] / 2); if (b[1] + b[2] / 2 > e.wr - 3.3) e.kr = Math.max(e.kr, e.wr - b[1] + b[2] / 2); });
    });
    if (R.ring) R.ring();   // (the lanes of Columbus Circle: js/city/roads.js)
    R.E.forEach(function (e) {
      if (e.kind !== 'street' && !sec[e.i]) return; var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i; for (i = 0; i < e.P.length; i += 2) { x0 = Math.min(x0, e.P[i]); x1 = Math.max(x1, e.P[i]); z0 = Math.min(z0, e.P[i + 1]); z1 = Math.max(z1, e.P[i + 1]); }
      e.box = [x0 - 20, z0 - 20, x1 + 20, z1 + 20]; if (!sec[e.i] && Math.max(e.f.length, e.r.length) < 3 && !deep(e)) return;
      for (var x = Math.floor((x0 - 16) / TILE); x <= Math.floor((x1 + 16) / TILE); x++) for (var z = Math.floor((z0 - 16) / TILE); z <= Math.floor((z1 + 16) / TILE); z++) { var k = x + '_' + z, l = lots.get(k); if (!l) lots.set(k, l = []); l.push(e); }
    });
    // Route 9A knows its own crossings (highway.js); what the network guessed there goes
    var H9 = RP.Highway; if (D && D.X && H9 && !A.nine) { A.nine = H9.crossings(); if (A.nine.length) D.X = D.X.filter(function (q) { return !H9.over(q[0] / 10, q[1] / 10, q[2] / 10, q[3] / 10); }).concat(A.nine); }
    // crossings the City's outlines had no paint for: [x, z, x, z] from curb to curb
    if (D && D.X && !A.lost) D.X.forEach(function (q) { var k = Math.floor((q[0] + q[2]) / 20 / TILE) + '_' + Math.floor((q[1] + q[3]) / 20 / TILE), l = cross.get(k); if (!l) cross.set(k, l = []); l.push(q); });
    // and whoever drives stops before them: the crossing's far side (e.sa, e.sb) moves out to where it is painted
    A.moved = 0; if (D && D.X && !A.lost) { var near = new Map(); R.E.forEach(function (e) { if (e.kind !== 'street' && e.kind !== 'highway') return; [0, 1].forEach(function (w) { var j = w ? e.P.length - 2 : 0, k = Math.floor(e.P[j] / 32) + '_' + Math.floor(e.P[j + 1] / 32), l = near.get(k); if (!l) near.set(k, l = []); l.push([e, w]); }); });
      D.X.forEach(function (q) {
        var x = (q[0] + q[2]) / 20, z = (q[1] + q[3]) / 20, hl = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1, hx = (q[2] - q[0]) / hl, hz = (q[3] - q[1]) / hl, a = Math.floor(x / 32), b = Math.floor(z / 32), best = hl / 20, E = null, W = 0, at = 0;
        for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) (near.get((a + i) + '_' + (b + j)) || []).forEach(function (c) { var e = c[0]; if (!on(e, x, z) || _p.s < 0 || _p.s > e.L) return; var s = c[1] ? e.L - _p.s : _p.s, o = Math.abs(_p.o); if (s > (q[5] ? 40 : 24) || s > e.L * 0.5 || o > best) return; R.at(e, Math.max(0.5, Math.min(e.L - 0.5, _p.s)), 0, _a); var m = R.at(e, Math.min(e.L, Math.max(0.5, _p.s) + 0.5), 0, _b), dx = m.x - _a.x, dz = m.z - _a.z, l = Math.hypot(dx, dz) || 1; if (Math.abs(dx * hx + dz * hz) / l > 0.6) return; best = o; E = e; W = c[1]; at = s; });
        if (E && q[4] && E.f.length && E.r.length && on(E, x, z)) { var c = (Math.min.apply(null, E.f) + Math.max.apply(null, E.r)) / 2; R.at(E, Math.max(0.5, Math.min(E.L - 0.5, _p.s)), c, _a); q.half = Math.max(2, Math.min(hl / 10, (_a.x - q[0] / 10) * hx + (_a.z - q[1] / 10) * hz)); }   // (on a two-way street only the half that comes up to it stops: from the curb on their right to the middle)
        if (!E) return; var v = at + (q[5] ? q[5] / 20 : 1.7); if (q[5]) E[W ? 'xb' : 'xa'] = 0; if (W) { if (v > (E.sb || E.db)) { E.sb = v; A.moved++; } } else if (v > (E.sa || E.da)) { E.sa = v; A.moved++; } }); }
    R.E.forEach(function (e) { if (!deep(e)) return; if (e.sa > 0 && e.xa !== 0) { e.xa = OUT; e.sa += OUT; } if (e.sb > 0 && e.xb !== 0) { e.xb = OUT; e.sb += OUT; } });
    if (tex.value && RP.Ground.markMat) material();
  };

  // the ground's own paint material with more kinds in it: it keeps its weather, wear and light
  function material() {
    var M = RP.Ground.markMat, from = 'a *= 1.0 - wear; if (a < 0.004) discard;'; mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.name = 'paint'; mat.defines = Object.assign({}, M.defines); mat.customProgramCacheKey = function () { return 'gb-streets-paint'; };
    mat.onBeforeCompile = function (s, r) {
      M.onBeforeCompile.call(mat, s, r); s.uniforms.uPaintT = tex; if (s.fragmentShader.indexOf(from) < 0) { console.warn('Paint: the ground\'s shader has changed'); return; }
      s.fragmentShader = s.fragmentShader.replace('flat varying float vLen;', 'flat varying float vLen; uniform sampler2D uPaintT;').replace(from, [
        'if (k == 29) { float e = min(min(l, L - l), hw - abs(x)); a = 0.96 * smoothstep(0.0, 0.03, e); c = vec3(0.205, 0.198, 0.182) * (0.72 + 0.22 * s.r / 0.0441 + 0.16 * vn(P.xz * 2.1)); c *= 1.0 - 0.5 * smoothstep(0.05, 0.015, e); wear = 0.0; gRough = 0.9; }',   // a square of concrete round a cover
        'else if (k == 34) { float e = min(min(l, L - l), hw - abs(x)); a = 1.0; float p = grid(l + x, 0.06, 0.012, w.x) * 0.3 + grid(l - x, 0.06, 0.012, w.x) * 0.3; c = mix(vec3(0.060, 0.056, 0.052), vec3(0.082, 0.062, 0.046), smoothstep(0.40, 0.90, vn(P.xz * 2.7 + 11.0) * 0.6 + vn(P.xz * 11.0) * 0.4) * 0.6) * (0.85 + 0.5 * p); c = mix(vec3(0.020), c, smoothstep(0.0, 0.07, e)); wear = 0.0; gRough = 0.5; gMetal = 0.5; }',   // a steel plate over a hole, asphalt smeared along its edge
        'else if (k == 35) { float d = hw - abs(x), ln = max(cov(d, 0.0, 0.11, w.y), cov(d, 0.24, 0.35, w.y)); a = cov(x, -hw, hw, w.y) * 0.96; c = vec3(0.335, 0.262, 0.180) * (0.66 + 0.34 * s.r / 0.0441) * (0.88 + 0.24 * vn(P.xz * 0.5 + 3.0)); c = mix(c, c * 0.55, smoothstep(0.62, 0.85, vn(P.xz * 1.3 + 77.0)) * 0.5); c = mix(c, vec3(0.66, 0.66, 0.63), ln); wear *= 0.45; gRough = 0.85; }',   // walking space painted on the road: beige gravel paint inside a double white line
        'else if (k == 37) { a = cov(x, -hw, hw, w.y) * 0.96; c = vec3(0.175, 0.250, 0.375) * (0.70 + 0.30 * s.r / 0.0441) * (0.88 + 0.24 * vn(P.xz * 0.5 + 3.0)); c = mix(c, vec3(0.16, 0.18, 0.21), smoothstep(0.62, 0.85, vn(P.xz * 1.1 + 31.0)) * 0.45); wear *= 0.4; gRough = 0.8; }',   // a square painted blue (tenth.js)
        'else if (k == 36) { a = cov(x, -hw, hw, w.y); c = vec3(0.62, 0.36, 0.035); }',
        'else if (k == 19) c *= mix(0.62, 1.75, fract(vK.w * 0.137));',   // some patches are fresh and black, others grey with age
        'else if (k >= 20 && k < 30) { float d = abs(x), g = (s.r / 0.0441); bool field = k == 20 || k == 21 || k == 24 || k == 28; float ln = 0.0;',
        '  if (field) { a = cov(x, -hw, hw, w.y) * (k == 20 ? 0.93 : 0.90); if (k == 28) a *= mix(cov(mod(l, 1.5), 0.0, 0.75, w.x), 0.5, smoothstep(0.7, 2.0, w.x));',
        '    c = (k == 20 ? vec3(0.250, 0.052, 0.038) : mix(vec3(0.072, 0.176, 0.082), vec3(0.060, 0.180, 0.128), smoothstep(0.42, 0.58, vn(P.xz * 0.0023 + 9.0)))) * clamp(0.62 + 0.38 * g, 0.5, 1.4) * (0.86 + 0.28 * vn(P.xz * 0.33 + 7.0)); float tr = k == 20 ? smoothstep(0.55, 0.0, abs(d - 0.92)) : 0.0; c *= 1.0 - 0.30 * tr * vn(vec2(l * 0.12, 3.0)); wear *= k == 20 ? 0.40 + 0.35 * tr : 0.40; gRough = 0.72;',
        '    if (k == 24) { ln = cov(x, -0.05, 0.05, w.y) * mix(cov(mod(l, 4.0), 0.0, 1.6, w.x), 0.4, smoothstep(1.5, 4.0, w.x)); c = mix(c, vec3(0.62, 0.36, 0.035), ln); } }',
        '  else { float p = k == 22 ? 2.4 : 1.5, u = l + (k == 22 ? x * 1.1 : x), ww = length(vec2(dFdx(u), dFdy(u))) + 1e-4; a = max(cov(d, hw - 0.12, hw, w.y), cov(d, -1.0, hw, w.y) * mix(cov(mod(u, p), 0.0, k == 22 ? 0.26 : 0.42, ww), (k == 22 ? 0.26 : 0.42) / p, smoothstep(p * 0.4, p, ww))); if (k == 26) a = max(a, max(cov(l, 0.0, 0.12, w.x), cov(l, L - 0.12, L, w.x))); } }',
        'else if (k >= 30) { vec2 q = clamp(vec2(x / hw * 0.5 + 0.5, l / L), 0.004, 0.996), sc = vec2(0.25, 1.0); vec2 gx = vec2(dFdx(x), dFdx(l)) / vec2(2.0 * hw, L) * sc, gy = vec2(dFdy(x), dFdy(l)) / vec2(2.0 * hw, L) * sc; a = textureGrad(uPaintT, vec2((float(k - 30) + q.x) * 0.25, q.y), gx, gy).r; a = mix(smoothstep(0.35, 0.65, a), a, smoothstep(0.02, 0.06, w.y)); wear *= 0.8; }',
        // white and yellow paint is a hard skin: it cracks into plates a hand wide, and plates break out, most where the paint is old. From afar only what is left of it counts
        'if (k < 16 || k == 22 || k == 23 || k >= 25 && k != 28 && k != 29 && k < 34 || k == 36) { float age = smoothstep(0.30, 0.72, vn(P.xz * 0.013 + 40.0) * 0.52 + vn(P.xz * 0.11 + 5.0) * 0.22 + vK.w / 255.0 * 0.26 + (k == 9 || k == 10 ? 0.42 : k == 8 ? 0.20 : k == 4 || k == 5 || k == 14 ? 0.06 : 0.0)), fw = max(w.x, w.y), near = smoothstep(0.030, 0.008, fw); float gone = mix(0.03, 0.30, age), chip = gone;',
        '  if (near > 0.0) { vec2 q = P.xz * 11.0 + vec2(vn(P.xz * 9.0), vn(P.xz * 9.0 + 31.0)) * 1.3 + vec2(vn(P.xz * 38.0), vn(P.xz * 38.0 + 7.0)) * 0.22, i = floor(q), f = q - i; float d1 = 9.0, d2 = 9.0, id = 0.0; for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec2 o = vec2(float(y), float(z)), h = i + o; float a1 = h21(h), a2 = h21(h + 17.3); vec2 e = o + 0.1 + 0.8 * vec2(a1, a2) - f; float d = dot(e, e); if (d < d1) { d2 = d1; d1 = d; id = h21(h + 5.1); } else if (d < d2) d2 = d; }',
        '    float ed = sqrt(d2) - sqrt(d1), cr = smoothstep((0.015 + 0.085 * age) * (0.3 + 1.4 * vn(P.xz * 5.0 + 3.0)) + fw * 6.0, 0.0, ed) * smoothstep(0.25, 0.6, age * 0.7 + 0.45 * vn(P.xz * 1.1 + 50.0)); chip = mix(gone, max(cr * 0.85, smoothstep(0.03, -0.03, id * 0.75 + 0.25 * vn(P.xz * 2.3) * 2.0 - gone * 1.15)), near); }',
        '  wear = 1.0 - (1.0 - wear * (0.45 + 0.75 * age)) * (1.0 - chip); c *= mix(1.0, 0.80, age); }',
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
    var C = t.props && t.props[3], H = t.props && t.props[1] || [], W = t.props && t.props[6] || [], out = [], i, j; if (!t.props) return; C = Array.prototype.slice.call(C || []);
    function rel(Q, i, x, z, along) { var dx = x - Q[i], dz = z - Q[i + 2], s = Math.sin(Q[i + 3]), c = Math.cos(Q[i + 3]), f = dx * s + dz * c, a = dx * c - dz * s; return f > 0 && f < 5 && Math.abs(a) < along; }
    var E = RP.Roads.E.filter(function (e) { var b = e.box; return b && e.ok && b[0] < t.x0 + TILE && b[2] > t.x0 && b[1] < t.z0 + TILE && b[3] > t.z0; }), put = 0; row(t, E, C);
    for (j = 0; j < C.length; j += 6) { var x = C[j], z = C[j + 2], g = RP.City.kind(x, z), no = g === 1 || g === 2 || g === 4 || g === 5 || g === 6 || g === 8; for (i = 0; i < H.length && !no; i += 6) no = Math.hypot(H[i] - x, H[i + 2] - z) < 4.6; for (i = 0; i < W.length && !no; i += 6) no = rel(W, i, x, z, 15); if (!no) no = onCross(x, z) || turning(x, z); if (!no && g === 0) { var c = clear(E, x, z, C[j + 3]); if (!c) no = true; else if (c !== true) { for (i = 0; i < C.length && !no; i += 6) no = i !== j && Math.hypot(C[i] - c[0], C[i + 2] - c[1]) < 4.6; C[j] = c[0]; C[j + 2] = c[1]; put++; } } if (!no) for (i = 0; i < 6; i++) out.push(C[j + i]); }
    A.put = (A.put || 0) + put; t.props[3] = new Float32Array(out);
  };
  // curbs along which cars stand in life (paint.json, F: number of the street x 2, and 1 for its right side) and the City's list has none: one in every 6.4 m, five in six of them taken
  function row(t, E, C) {
    var F = A.data && A.data.F; if (!F || A.lost) return; if (!A.fill) { A.fill = new Map(); F.forEach(function (f) { A.fill.set(f, null); }); (A.data.G || []).forEach(function (g) { A.fill.set(g[0], g); }); }   // (G: only from here to there, by the parking signs: tools/streets/curbs.py)
   
    E.forEach(function (e) { [0, 1].forEach(function (r) {
      if (!A.fill.has(e.i * 2 + r)) return; var o = sec[e.i], p = o && (r ? o.pr : o.pl) || (r ? e.wr - 1.2 : 1.2 - e.wl), way = e.f.length && e.r.length ? (r ? 1 : -1) : e.f.length ? 1 : -1;
      var only = A.fill.get(e.i * 2 + r); for (var s = (e.sa || e.da) + 7, i = 0; s < e.L - (e.sb || e.db) - 7; s += 6.4, i++) { if (only) { for (var k = 1, ok = false; k < only.length && !ok; k += 2) ok = s > only[k] + 2.5 && s < only[k + 1] - 2.5; if (!ok) continue; }
        var q = RP.Roads.at(e, s, p, _a), x = q.x, z = q.z; if (x < t.x0 || z < t.z0 || x >= t.x0 + TILE || z >= t.z0 + TILE || hash(x, z) > 0.84) continue; var g = RP.Roads.at(e, s + 1, p, _b), u = (g.x - x) * way, v = (g.z - z) * way;
        for (var j = 0, no = false; j < C.length && !no; j += 6) no = Math.hypot(C[j] - x, C[j + 2] - z) < 5; if (!no) { C.push(x, 0, z, Math.atan2(u, v) + (hash(z, x) - 0.5) * 0.04, Math.floor(hash(x + 5, z) * 100), 0); A.filled = (A.filled || 0) + 1; }
      } }); });
  }
  // is a parked car out of the way of those who drive: true, or where it stands clear of them by the curb, or null if there is no room for it
  function clear(E, x, z, yaw) {
    for (var i = 0, was = true; i < E.length; i++) {
      var e = E[i], b = e.box; if (x < b[0] || z < b[1] || x > b[2] || z > b[3] || !on(e, x, z) || _p.s < 1 || _p.s > e.L - 1) continue;
      var s = _p.s, o = _p.o, n = 9, l = 0; e.f.concat(e.r).forEach(function (v) { if (Math.abs(o - v) < Math.abs(n)) { n = o - v; l = v; } }); if (Math.abs(n) > 1.75) continue;
      var p = RP.Roads.at(e, s, 0, _a), q = RP.Roads.at(e, Math.min(e.L, s + 1), 0, _b), ux = q.x - p.x, uz = q.z - p.z, h = Math.hypot(ux, uz) || 1; ux /= h; uz /= h;
      if (was !== true || Math.abs(Math.sin(yaw) * ux + Math.cos(yaw) * uz) < 0.9) return null;
      var w = (n < 0 ? -1 : 1) * 1.95 - n, nx = x - uz * w, nz = z + ux * w, y = (n < 0 ? -1 : 1) * 0.9; if (RP.City.kind(nx - uz * y, nz + ux * y) !== 0 || RP.City.kind(nx, nz) !== 0) return null; was = [nx, nz]; x = nx; z = nz; i = -1;   // (and once more through all of them from there: moved a second time it has no room)
    }
    return was;
  }
  // where the last 30 m before the signal are a lane for turning right instead of a row of parked cars: which way they drive on which street, seen on photographs
  var RIGHT = { 9508: 1 };   // (Chambers Street, down to West Street)
  function turning(x, z) { for (var i in RIGHT) { var e = RP.Roads.E[i], o = sec[i], w = RIGHT[i]; if (!e || !o || !on(e, x, z) || Math.abs(_p.o - (w > 0 ? o.pr : o.pl)) > 1.6) continue; if ((w > 0 ? e.L - _p.s : _p.s) < (w > 0 ? e.sb || e.db : e.sa || e.da) + 32) return true; } return false; }
  // the middle of a car within 4.6 m of a crossing painted by us (half of the car, half of the stripes, a step)
  function onCross(x, z) {
    for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var l = cross.get((Math.floor(x / TILE) + a) + '_' + (Math.floor(z / TILE) + b)); if (l) for (var i = 0; i < l.length; i++) { var q = l[i], hx = q[2] / 10 - q[0] / 10, hz = q[3] / 10 - q[1] / 10, hl = Math.hypot(hx, hz) || 1, dx = x - q[0] / 10, dz = z - q[1] / 10, u = (dx * hx + dz * hz) / hl; if (u > -1 && u < hl + 1 && Math.abs(dx * hz - dz * hx) / hl < 4.6) return true; } }
    return false;
  }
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
  function drive(e) { return !!RP.Drive && RP.Drive.mine(e); }
  A.tile = function (t) {
    var L = lots.get(t.tx + '_' + t.tz), more = cross.get(t.tx + '_' + t.tz); var bay = lot(t); if (!L && (more || bay.length)) L = []; if (!L && t.painted) L = []; if (!L || !t.marks || !mat) return; var t0 = performance.now(), R = RP.Roads, G = t.marks.geometry, I = G.attributes.aP.data.array, U = G.attributes.aK.data.array, n = U.length / 64, ox = t.x0 + TILE / 2, oz = t.z0 + TILE / 2, low = [], top = [], keep = [], i, k, e;
    var S = L.filter(function (e) { return sec[e.i]; });
    // two crossings painted over each other (at slanting corners): the striped one stays before the plain one, the shorter before the longer
    // on Route 9A only its own list counts: a crossing of the City's there goes, and so does a stop line within 30 m of one of ours
    function nine(p, stop) {
      if (!A.nine || !A.nine.length || p[0] > 640 || p[0] < -1440) return false; var l0 = Math.hypot(p[2] - p[0], p[3] - p[1]), l1 = Math.hypot(p[6] - p[0], p[7] - p[1]), m = l0 > l1 ? [(p[0] + p[6]) / 2, (p[1] + p[7]) / 2, (p[2] + p[4]) / 2, (p[3] + p[5]) / 2] : [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2, (p[4] + p[6]) / 2, (p[5] + p[7]) / 2], w = RP.Highway.over(m[0], m[1], m[2], m[3]); if (!w) return false; if (!stop) return true;
      var z = (m[1] + m[3]) / 2; return A.nine.some(function (q) { return q[4] && (q[2] > q[0] ? 1 : 2) === w && Math.abs((q[1] + q[3]) / 20 - z) < 30; });
    }
    var Z = [], dead = {}; for (i = 0; i < n; i++) { k = U[i * 64 + 8]; if (k !== 4 && k !== 14) continue; var c4 = []; for (var c = 0; c < 4; c++) c4.push(I[i * 32 + c * 8] / 64 + ox, I[i * 32 + c * 8 + 1] / 64 + oz); if (nine(c4, 0)) { dead[i] = true; continue; } Z.push({ i: i, k: k, p: c4, l: Math.max(Math.hypot(c4[2] - c4[0], c4[3] - c4[1]), Math.hypot(c4[6] - c4[0], c4[7] - c4[1])) }); }
    Z.sort(function (a, b) { return a.k - b.k || a.l - b.l; }); var laid = []; Z.forEach(function (q) { if (laid.some(function (o) { return over(q.p, o.p) > 0.12 || over(o.p, q.p) > 0.12; })) dead[q.i] = true; else laid.push(q); });
    // the way out of the junction at a mark `back` metres from where a deepened crossing ended, or null; h: the mark's own direction
    function outward(x, z, hx, hz, back, tol) {
      for (var j = 0; j < L.length; j++) { var e = L[j], b = e.box; if (!e.xa && !e.xb || x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue; on(e, x, z); var s = _p.s; if (_p.o < -e.wl - 1 || _p.o > e.wr + 1) continue;
        var w = e.xa && Math.abs(s - (e.sa - e.xa + back)) < tol ? 1 : e.xb && Math.abs(e.L - s - (e.sb - e.xb + back)) < tol ? -1 : 0; if (!w) continue; var m = Math.max(0.5, Math.min(e.L - 0.5, s)), p = R.at(e, m - 0.5, 0, _a), q = R.at(e, m + 0.5, 0, _b), ux = (q.x - p.x) * w, uz = (q.z - p.z) * w; if (Math.abs(ux * hx + uz * hz) < 0.5) return [ux, uz]; }
      return null;
    }
    // a strip from curb to curb [x, z, x, z, width] made deeper; o: its own entry in `laid`
    function deeper(q, o) {
      var hx = q[2] - q[0], hz = q[3] - q[1], l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l; var d = outward((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, hx, hz, -1.65, 1.6); if (!d) return null; var nx = -hz, nz = hx; if (nx * d[0] + nz * d[1] < 0) { nx = -nx; nz = -nz; }
      for (var k = 0; k < 2; k++) { var inn = k ? 0 : IN, m = (OUT - inn) / 2, w = q[4] + OUT + inn, a = [q[0] + nx * m, q[1] + nz * m, q[2] + nx * m, q[3] + nz * m, w], x = -hz * w / 2, z = hx * w / 2, p = [a[0] - x, a[1] - z, a[2] - x, a[3] - z, a[2] + x, a[3] + z, a[0] + x, a[1] + z]; if (!k && laid.some(function (c) { return c !== o && over(p, c.p) > 0.03; })) continue; o.p = p; return a; }
    }
    laid.forEach(function (o) { var p = o.p, w = Math.hypot(p[6] - p[0], p[7] - p[1]); if (w > 4.4) return; var a = deeper([(p[0] + p[6]) / 2, (p[1] + p[7]) / 2, (p[2] + p[4]) / 2, (p[3] + p[5]) / 2, w], o); if (a) { dead[o.i] = true; top.push(o.k, a[0], a[1], a[2], a[3], a[4], 0, o.i); } });
    for (i = 0; i < n; i++) { if (U[i * 64 + 8] !== 5) continue; var g = i * 32; if (nine([0, 1, 2, 3].map(function (c) { return [I[g + c * 8] / 64 + ox, I[g + c * 8 + 1] / 64 + oz]; }).reduce(function (a, b) { return a.concat(b); }), 1)) { dead[i] = true; continue; } var gx = (I[g] + I[g + 24]) / 128 + ox, gz = (I[g + 1] + I[g + 25]) / 128 + oz, hx = (I[g + 8] + I[g + 16]) / 128 + ox, hz = (I[g + 9] + I[g + 17]) / 128 + oz, gl = Math.hypot(hx - gx, hz - gz) || 1, go = outward((gx + hx) / 2, (gz + hz) / 2, (hx - gx) / gl, (hz - gz) / gl, 1.3, 1.5); if (go) { dead[i] = true; top.push(5, gx + go[0] * OUT, gz + go[1] * OUT, hx + go[0] * OUT, hz + go[1] * OUT, U[i * 64 + 9] / 32, 0, i); } }
    for (i = 0; i < n; i++) {
      k = U[i * 64 + 8]; if (dead[i] || k >= 8 && k <= 10) continue; if (t.low && k < 3 && RP.City.flat((I[i * 32] + I[i * 32 + 16]) / 128 + ox, (I[i * 32 + 1] + I[i * 32 + 17]) / 128 + oz)) continue;   // (no lane line across a painted island)
      if (k < 3 || k === 17) { var a = i * 32, x = (I[a] + I[a + 8] + I[a + 16] + I[a + 24]) / 256 + ox, z = (I[a + 1] + I[a + 9] + I[a + 17] + I[a + 25]) / 256 + oz, gone = false; for (var j = 0; j < S.length && !gone; j++) gone = inside(S[j], x, z, 1); if (gone) continue; }
      keep.push(i);
    }
    // a strip along e from s0 to s1, off to the right of its middle, read by those going `way`: pieces of 60 m at most, each in the tile its middle lies in
    function strip(to, kind, e, s0, s1, off, w, way) {
      if (t.lowEnd && e.kind !== 'deck') { for (var h = s0, from = hid(e, s0, off) ? null : s0; h < s1; h += 0.5) { var g = hid(e, h, off); if (g && from != null) { if (h - from > 1) cut(from, h); from = null; } else if (!g && from == null) from = h; } if (from == null) return; if (from > s0) return cut(from, s1); }   // (nothing under a low end of the FDR Drive: its deck has its own paint)
      cut(s0, s1); function cut(s0, s1) {
      var c = [s0], j, s; for (j = 1; j < e.S.length - 1; j++) if (e.S[j] > s0 + 0.5 && e.S[j] < s1 - 0.5) c.push(e.S[j]); c.push(s1);
      for (j = 0; j < c.length - 1; j++) { var m = Math.ceil((c[j + 1] - c[j]) / 60), d = (c[j + 1] - c[j]) / m; for (s = 0; s < m; s++) quad(to, kind, e, c[j] + s * d, c[j] + (s + 1) * d, off, w, way, c[j] + s * d - s0); } }
    }
    function hid(e, s, off) { var p = R.at(e, s, off, _b); return t.lowEnd.some(function (q) { for (var i = 0; i < 4; i++) { var P = q[i], Q = q[(i + 1) % 4]; if ((Q[0] - P[0]) * (p.z - P[1]) - (Q[1] - P[1]) * (p.x - P[0]) < 0) return false; } return true; }); }
    function quad(to, kind, e, s0, s1, off, w, way, ph) { if (t.lowEnd && e.kind !== 'deck' && hid(e, (s0 + s1) / 2, off)) return; var p = R.at(e, s0, off, _a), q = R.at(e, s1, off, _b), x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; if (x < t.x0 || z < t.z0 || x >= t.x0 + TILE || z >= t.z0 + TILE) return; if (way < 0) to.push(kind, q.x, q.z, p.x, p.z, w, 0, e.i); else to.push(kind, p.x, p.z, q.x, q.z, w, ph || 0, e.i); }
    // something `len` long, `s` metres before (s > 0) the stop line of those going `way`, or -s metres after they came in
    function sign(kind, e, way, s, off, w, len) { var end = way > 0 ? e.L - (e.sb || e.db) - 1.8 : (e.sa || e.da) + 1.8, start = way > 0 ? (e.sa || e.da) + 1.8 : e.L - (e.sb || e.db) - 1.8, m = s > 0 ? end - way * s : start - way * s; var a = way > 0 ? m : m - len;
      for (var j = 0; j < 3; j++) { var p = R.at(e, a + len * j / 2, off, _a); if (p.x >= t.x0 && p.z >= t.z0 && p.x < t.x0 + TILE && p.z < t.z0 + TILE && RP.City.kind(p.x, p.z) !== 0) return; if (more && more.some(function (c) { var hx = c[2] - c[0], hz = c[3] - c[1], hl = Math.hypot(hx, hz) || 1, u = ((p.x * 10 - c[0]) * hx + (p.z * 10 - c[1]) * hz) / hl; return u > -10 && u < hl + 10 && Math.abs((p.z * 10 - c[1]) * hx - (p.x * 10 - c[0]) * hz) / hl < 38; })) return; } quad(top, kind, e, a, a + len, off, w, way); }   // (none on an island, none on a crossing)
    L.forEach(function (e) {
      var o = sec[e.i], s0 = (e.sa || e.da) + 1.8, s1 = e.L - (e.sb || e.db) - 1.8, long = s1 - s0; if (long < 9 || drive(e)) return;
      if (o) o.B.forEach(function (b) {
        var k = b[0], way = b[3] || 1, s; if (k === 20 || k === 21 || k === 24 || k === 35) strip(low, k, e, s0, s1, b[1], b[2], way); else if (k === 22 || k < 20) strip(k === 17 ? low : top, k, e, s0, s1, b[1], b[2], way);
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
        if (RIGHT[e.i] === way) { var c0 = way > 0 ? o.pr : o.pl; for (var s = 6; s < 24; s += 13) { sign(31, e, way, s, c0 - way * 0.35, 1.8, 2.4); sign(10, e, way, s + 5, c0 - way * 0.35, 1.5, 3); } }
        if (l.length < 3 || long < 45) return; var first = !T; T = T || turns(e, way); by.forEach(function (c, j) { sign(j === 0 && T.l && first ? 9 : j === by.length - 1 && T.r ? 10 : 8, e, way, 11, c, 1.5, 3); });
      });
    });
    // round a cover the road was opened and closed again: a darker patch or a square of concrete, cut through whatever is painted there. Nearly always on a crossing, now and then elsewhere
    var open = []; keep = keep.filter(function (i) {
      k = U[i * 64 + 8]; if (k !== 16 && k !== 18) return true; var a = i * 32, x = 0, z = 0; for (var j = 0; j < 4; j++) { x += I[a + j * 8] / 256; z += I[a + j * 8 + 1] / 256; } x += ox; z += oz; var h = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1, d = [x - 0.6, z - 0.6, x + 0.6, z - 0.6, x + 0.6, z + 0.6, x - 0.6, z + 0.6]; if (RP.City.kind(x, z) !== 0 || h > 0.3 && !laid.some(function (o) { return over(d, o.p) > 0.1; })) return true;
      var ux = I[a + 8] - I[a], uz = I[a + 9] - I[a + 1], l = Math.hypot(ux, uz) || 1, r = l / 128, q = r + 0.22 + 0.5 * (h * 37 % 1), e = h * 91 % 1 < 0.45 ? 29 : 19; ux /= l; uz /= l;
      open.push(e, x - ux * q, z - uz * q, x + ux * q, z + uz * q, 2 * (r + 0.22 + 0.35 * (h * 53 % 1)), 0, i, k, x - ux * r, z - uz * r, x + ux * r, z + uz * r, U[i * 64 + 9] / 32, 0, i); return false; });
    // what is under an avenue has been dug up again and again: long trenches along a lane, short ones across, square holes, now and then a steel plate, and covers in a line along the main
    L.forEach(function (e) {
      var wide = e.f.length + e.r.length, s0 = (e.sa || e.da) + 5, s1 = e.L - (e.sb || e.db) - 5; if (e.kind !== 'street' && e.kind !== 'highway' || s1 - s0 < 15 || drive(e)) return; var M = R.at(e, e.L / 2, 0, _a), g = hash(M.x, M.z), l = e.f.concat(e.r), main = l[Math.floor(g * 97) % l.length] + (g - 0.5) * 0.8, s, j = 0;
      if (l.length) for (s = s0 + g * 14; s < s1; s += 12 + 16 * hash(M.x + s, M.z), j++) {
        var a = hash(M.x + j, M.z + 1), b = hash(M.x + j, M.z + 7), o = l[Math.floor(b * 61) % l.length] + (a - 0.5) * 1.1, n = Math.round(M.x + M.z) + j * 7;
        if (a < 0.34) strip(low, 19, e, s, Math.min(s1, s + 7 + 24 * b), o, 0.7 + 0.8 * hash(M.x, M.z + j), 1); else if (a < 0.52) quad(low, 19, e, s, s + 0.8 + 0.7 * b, (e.wr - e.wl) / 2, (e.wl + e.wr) * (0.45 + 0.5 * b), 1); else if (a < 0.86) quad(low, 19, e, s, s + 1.4 + 2.6 * b, o, 1.3 + 1.2 * a, 1);
        else if (a > 0.955 && wide > 2) quad(top, 34, e, s, s + 2.4, o, 1.5, 1);
      }
      if (wide > 2 && l.length) for (s = s0 + 8 + g * 20; s < s1; s += 31) { var q = R.at(e, s, main, _a), h = hash(q.x, q.z); if (h < 0.5) quad(low, h < 0.2 ? 29 : 19, e, s - 0.7, s + 0.7, main, 1.5, 1); quad(top, h * 7 % 1 < 0.6 ? 16 : 18, e, s - 0.36, s + 0.36, main, 0.72, 1); }
      // and the small iron caps over the valves of water, gas and steam, often two or three beside each other; a second line of covers under a wide avenue
      if (l.length) for (s = s0 + 3 + 9 * g; s < s1; s += 9 + 13 * hash(M.x, M.z + s)) { var y = hash(M.z + s, M.x), c0 = l[Math.floor(y * 83) % l.length] + (hash(s, M.x) - 0.5) * 2.6, m = y < 0.55 ? 1 : y < 0.85 ? 2 : 3; for (var v = 0; v < m; v++) { var f = c0 + v * 0.42, w = 0.2 + 0.1 * hash(s + v, M.z), z = s + 0.7 * (hash(v, M.x + s) - 0.5); if (v === 0 && y * 7 % 1 < 0.4) quad(low, 19, e, z - 0.45, z + 0.45, f + (m - 1) * 0.2, 0.8 + 0.4 * m, 1); quad(top, 18, e, z - w / 2, z + w / 2, f, w, 1); } }
      if (wide > 3) { var second = l[(Math.floor(g * 97) + 2) % l.length] - 0.9; for (s = s0 + 21 + g * 11; s < s1; s += 43) { q = R.at(e, s, second, _a); h = hash(q.x, q.z); if (h < 0.4) quad(low, 19, e, s - 0.8, s + 0.8, second, 1.7, 1); quad(top, h * 7 % 1 < 0.5 ? 16 : 18, e, s - 0.36, s + 0.36, second, 0.72, 1); } }
    });
    // the big junctions have more covers than the City's list, on and beside the crossings
    laid.forEach(function (o, i) {
      var c = o.p, h = hash(c[0], c[1]), n = h < 0.35 ? 0 : h < 0.8 ? 1 : 2; for (var j = 0; j < n; j++) { var u = 0.15 + 0.7 * hash(c[0] + j, c[1]), v = -0.6 + 2.2 * hash(c[0], c[1] + j + 3), x = (c[0] * (1 - u) + c[2] * u) * (1 - v) + (c[6] * (1 - u) + c[4] * u) * v, z = (c[1] * (1 - u) + c[3] * u) * (1 - v) + (c[7] * (1 - u) + c[5] * u) * v; if (x < t.x0 + 1 || z < t.z0 + 1 || x > t.x0 + 255 || z > t.z0 + 255 || RP.City.kind(x, z) !== 0 || RP.City.kind(x + 1, z) !== 0 || RP.City.kind(x - 1, z) !== 0 || RP.City.kind(x, z + 1) !== 0 || RP.City.kind(x, z - 1) !== 0) continue;
        var l = Math.hypot(c[2] - c[0], c[3] - c[1]) || 1, ux = (c[2] - c[0]) / l, uz = (c[3] - c[1]) / l, q = 0.62 + 0.5 * hash(x, z), e = hash(z, x) < 0.45 ? 29 : 19; open.push(e, x - ux * q, z - uz * q, x + ux * q, z + uz * q, 1.3 + 0.6 * hash(x + 1, z), 0, i, h * 31 % 1 < 0.6 ? 16 : 18, x - ux * 0.36, z - uz * 0.36, x + ux * 0.36, z + uz * 0.36, 0.72, 0, i); }
    });
    if (more) more.forEach(function (q, i) {
      var W = (q[5] || 34) / 10, hx = (q[2] - q[0]) / 10, hz = (q[3] - q[1]) / 10, hl = Math.hypot(hx, hz) || 1, wx = -hz / hl, wz = hx / hl, a = q[0] / 10, b = q[1] / 10, v = W / 2, m = [a + wx * v, b + wz * v, a + hx + wx * v, b + hz + wz * v, a + hx - wx * v, b + hz - wz * v, a - wx * v, b - wz * v]; if (laid.some(function (o) { return over(m, o.p) > 0.12 || over(o.p, m) > 0.12; })) return;
      var o = { p: m }, d = q[5] ? null : deeper([a, b, a + hx, b + hz, W], o), c = d || [a, b, a + hx, b + hz, W]; laid.push(o); top.push(4, c[0], c[1], c[2], c[3], c[4], 0, i);
      if (q[4]) { var u = v + 1.5, y = d ? outward(a + hx / 2, b + hz / 2, hx / hl, hz / hl, -1.65, 1.6) : null; a += y ? y[0] * OUT : 0; b += y ? y[1] * OUT : 0; if (q[5]) { wx = Math.abs(wx); } var hf = q.half ? q.half / hl : 1; top.push(5, a - wx * u, b - wz * u, a + hx * hf - wx * u, b + hz * hf - wz * u, 0.5, 0, i); } });
    LATTICE.forEach(function (q) { if (q[0] < t.x0 || q[1] < t.z0 || q[0] >= t.x0 + TILE || q[1] >= t.z0 + TILE) return; for (i = 2; i < q.length; i += 4) top.push(0, q[0] + q[i] / 10, q[1] + q[i + 1] / 10, q[0] + q[i + 2] / 10, q[1] + q[i + 3] / 10, 0.3, 0, 180 + i); });
    if (RP.Drive) RP.Drive.paint(t, low, top);   // (the FDR Drive on the ground brings its own: js/city/drive.js)
    if (RP.Highway && t.x0 < -1290 && t.x0 > -1600 && t.z0 < -460 && t.z0 > -770) RP.Highway.net().forEach(function (q, i) { var x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2; if (x >= t.x0 && x < t.x0 + TILE && z >= t.z0 && z < t.z0 + TILE) top.push(0, q[0], q[1], q[2], q[3], 0.16, 0, 60 + i); });
    A.more.forEach(function (f) { f(t, low, top); });   // (what other files paint on the ground themselves: tenth.js, rotary.js)
    // the outlines and stripes of the islands that are only paint (flat.js, worker.js)
    var F = t.painted; if (F) { for (i = 0; i < F.length; i += 6) top.push(F[i + 5], F[i], F[i + 1], F[i + 2], F[i + 3], F[i + 4], 0, -1 - i / 6); t.painted = null; }
    top = top.concat(open, bay); var N = low.length / 8 + keep.length + top.length / 8, buf = new ArrayBuffer(N * 64), V = new Int16Array(buf), B = new Uint8Array(buf), X = new Uint16Array(N * 6), at = 0;
    function put(l) {
      for (var i = 0; i < l.length; i += 8, at++) {
        var x0 = (l[i + 1] - ox) * 64, z0 = (l[i + 2] - oz) * 64, x1 = (l[i + 3] - ox) * 64, z1 = (l[i + 4] - oz) * 64, w = l[i + 5] * 32, len = Math.hypot(x1 - x0, z1 - z0) || 1, px = -(z1 - z0) / len * w, pz = (x1 - x0) / len * w, hw = Math.max(1, Math.min(255, Math.round(w))), eo = l[i] === 4 || l[i] === 5 ? null : R.E[l[i + 7]], old = (l[i + 7] * 37) & 255; old = eo && eo.f.length + eo.r.length > 2 ? 130 + (old >> 1) : old >> 1;   // (avenues wear faster)
       
        for (var j = 0; j < 4; j++) { var o = (at * 4 + j) * 8, b = (at * 4 + j) * 16, e = j === 1 || j === 2, s = j < 2 ? -1 : 1; V[o] = Math.round((e ? x1 : x0) + px * s); V[o + 1] = Math.round((e ? z1 : z0) + pz * s); V[o + 2] = e ? Math.min(32767, len) : 0; V[o + 3] = s * hw; V[o + 6] = Math.min(32767, len); B[b + 8] = l[i]; B[b + 9] = hw; B[b + 10] = Math.round((l[i + 6] % 12.2) * 20); B[b + 11] = old; }
      }
    }
    put(low); keep.forEach(function (q) { B.set(U.subarray ? new Uint8Array(I.buffer, I.byteOffset + q * 64, 64) : U, at * 64); at++; }); put(top);
    for (i = 0; i < N; i++) { var v = i * 4, q = i * 6; X[q] = v; X[q + 1] = v + 1; X[q + 2] = v + 2; X[q + 3] = v; X[q + 4] = v + 2; X[q + 5] = v + 3; }
    var m = RP.Ground.marks({ v: buf, i: X, n: N * 4 }, G.boundingBox); t.marks.geometry = m.geometry; t.marks.material = mat; G.dispose();
    cars(t, S); t.paintMs = performance.now() - t0;
  };
  function hash(x, z) { var h = Math.sin(Math.round(x * 8) * 12.9898 + Math.round(z * 8) * 78.233) * 43758.5453; return h - Math.floor(h); }
  // the City's parking lots: bays along the nearest street in rows either side of an aisle, two cars in three there. Gives back the lines between the bays; nothing where a mission has its set
  function lot(t) {
    var K = t.kinds, out = [], cars = []; if (!K || !t.props) return out; var W = 128, M = new Uint8Array(W * W), i, j, any = 0; for (j = 0; j < W; j++) for (i = 0; i < W; i++) if (K[(j * 4 + 2) * 512 + i * 4 + 2] === 7) { M[j * W + i] = 1; any++; } if (any < 60) return out;
    function seven(x, z) { var a = Math.floor((x - t.x0) * 2), b = Math.floor((z - t.z0) * 2); return a >= 0 && b >= 0 && a < 512 && b < 512 && K[b * 512 + a] === 7; }
    var T = []; [0, 2, 16].forEach(function (k) { var B = t.props[k] || []; for (var q = 0; q < B.length; q += 6) if (seven(B[q], B[q + 2])) T.push(B[q], B[q + 2]); });
    for (var s = 0; s < W * W; s++) {
      if (M[s] !== 1) continue; var Q = [s], h = 0, cx = 0, cz = 0; M[s] = 2; while (h < Q.length) { var c = Q[h++], a = c % W, b = (c - a) / W; cx += a; cz += b; if (a && M[c - 1] === 1) { M[c - 1] = 2; Q.push(c - 1); } if (a < W - 1 && M[c + 1] === 1) { M[c + 1] = 2; Q.push(c + 1); } if (b && M[c - W] === 1) { M[c - W] = 2; Q.push(c - W); } if (b < W - 1 && M[c + W] === 1) { M[c + W] = 2; Q.push(c + W); } }
      if (Q.length < 60) continue; cx = t.x0 + cx / Q.length * 2 + 1; cz = t.z0 + cz / Q.length * 2 + 1;
      var best = 150 * 150, E = null, ux = 1, uz = 0; RP.Roads.E.forEach(function (e) { var P = e.P; if (e.kind !== 'street' || Math.abs(P[0] - cx) > 400 || Math.abs(P[1] - cz) > 400) return; for (var k = 0; k < P.length - 2; k += 2) { var dx = P[k + 2] - P[k], dz = P[k + 3] - P[k + 1], l = Math.hypot(dx, dz); if (l < 1) continue; var g = Math.max(0, Math.min(1, ((cx - P[k]) * dx + (cz - P[k + 1]) * dz) / l / l)), d = Math.pow(cx - P[k] - g * dx, 2) + Math.pow(cz - P[k + 1] - g * dz, 2); if (d < best) { best = d; E = e; ux = dx / l; uz = dz / l; } } }); if (!E) continue;
      var u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; Q.forEach(function (c) { var x = c % W * 2 + 1 + t.x0 - cx, z = Math.floor(c / W) * 2 + 1 + t.z0 - cz, u = x * ux + z * uz, v = z * ux - x * uz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); });
      var got = [], w = 2.7; for (var n = 0, v = v0 + 2.4; v < v1; n++, v += n % 2 ? 11.4 : 5.2) for (var m = 0, u = u0 + 1; u < u1; m++, u += w) {
        var f = n % 2 ? -1 : 1, ok = true; [[0, 0], [-1.35, -2.6], [1.35, -2.6], [-1.35, 2.6], [1.35, 2.6], [0, f * 5.6]].forEach(function (o) { if (ok) ok = seven(cx + (u + o[0]) * ux - (v + o[1]) * uz, cz + (u + o[0]) * uz + (v + o[1]) * ux); }); if (!ok) continue;
        var x = cx + u * ux - v * uz, z = cz + u * uz + v * ux; for (var y = 0; y < T.length && ok; y += 2) ok = Math.hypot(T[y] - x, T[y + 1] - z) > 2.9; if (!ok || RP.Sets && RP.Sets.has(x, z, 5) || RP.Yards && RP.Yards.at(x, z)) continue; got.push([x, z, f]);   // (Yards laid that one out)
      }
      if (got.length < 6) continue; got.forEach(function (g) {
        var x = g[0], z = g[1], f = g[2]; for (var k = -1; k < 2; k += 2) out.push(0, x + ux * w / 2 * k + uz * 2.5, z + uz * w / 2 * k - ux * 2.5, x + ux * w / 2 * k - uz * 2.5, z + uz * w / 2 * k + ux * 2.5, 0.1, 0, Math.round(x + k * 1.35)); var q = hash(x, z); if (q > 0.62) return;
        if (hash(z, x) < 0.25) f = -f; var o = (hash(x + 3, z) - 0.5) * 0.3; cars.push(x + ux * o, 0, z + uz * o, Math.atan2(-uz * f, ux * f) + (hash(x, z + 3) - 0.5) * 0.05, Math.floor(q / 0.62 * 100), 0); });
    }
    if (cars.length) { var C = t.props[3] || [], N = new Float32Array(C.length + cars.length); N.set(C); N.set(cars, C.length); t.props[3] = N; } return out;
  }
  // a flexible post every 3 m along the traffic's side of the painted walking space of a tile: fn(x, z)
  A.posts = function (t, fn) { (lots.get(t.tx + '_' + t.tz) || []).forEach(function (e) { var o = sec[e.i]; if (o) o.B.forEach(function (b) { if (b[0] !== 35) return; for (var s = (e.sa || e.da) + 3; s < e.L - (e.sb || e.db) - 2; s += 3) { var p = RP.Roads.at(e, s, b[1] - (b[1] > 0 ? 1 : -1) * (b[2] / 2 - 0.5), _a); if (p.x >= t.x0 && p.z >= t.z0 && p.x < t.x0 + TILE && p.z < t.z0 + TILE && RP.City.kind(p.x, p.z) === 0) fn(p.x, p.z); } }); }); };
  // parked cars that stand clear of the curb, with the bike lane behind them
  function float(o, p) { return o.B.some(function (b) { return (b[0] === 21 || b[0] === 24) && b[1] * p > 0 && Math.abs(b[1]) > Math.abs(p); }); }
  // is a place in a bike lane that lies outside the curbs, behind an island
  function inBikes(e, x, z) { var o = sec[e.i], b = e.box; if (!o || x < b[0] || z < b[1] || x > b[2] || z > b[3]) return false; for (var i = 0; i < o.B.length; i++) { var q = o.B[i]; if (q[0] !== 21 && q[0] !== 24) continue; on(e, x, z); return _p.s > 0 && _p.s < e.L && Math.abs(_p.o - q[1]) < q[2] / 2 + 0.8; } return false; }
  function cars(t, S) {
    var B = t.props && t.props[3], out = []; if (!B || !S.length) return;
    for (var i = 0; i < B.length; i += 6) {
      var x = B[i], z = B[i + 2], e = null, o; if (S.some(function (h) { return inside(h, x, z, Math.max(h.sa, h.sb)) && _p.s > 0 && _p.s < h.L && (h.sa && _p.s < h.sa + 2.6 || h.sb && _p.s > h.L - h.sb - 2.6); })) continue;   // (none on a crossing)
      for (var j = 0; j < S.length && !e; j++) if (inside(S[j], x, z, 4)) e = S[j]; if (!e && S.some(function (h) { return inBikes(h, x, z); })) continue; if (!e) { var g = RP.City.kind(x, z); if (g === 1 || g === 3 || g === 4 || g === 6) continue; for (j = 0; j < 6; j++) out.push(B[i + j]); continue; }
      o = sec[e.i]; var p = _p.o < 0 ? o.pl : o.pr, s = _p.s; if (!p) continue;
      if (float(o, p)) { var way = e.f.length ? 1 : -1, d = way > 0 ? e.L - e.sb - s : s - e.sa; if (d < (turns(e, way).l ? 24 : 12)) continue; }   // (the last metres are for those who turn, or kept clear to see)
      var q = RP.Roads.at(e, s, p, _a); if (q.x >= t.x0 && q.z >= t.z0 && q.x < t.x0 + TILE && q.z < t.z0 + TILE && (RP.City.kind(q.x, q.z) !== 0 || RP.City.kind(q.x + Math.cos(B[i + 3]) * 0.6, q.z - Math.sin(B[i + 3]) * 0.6) !== 0 || RP.City.kind(q.x - Math.cos(B[i + 3]) * 0.6, q.z + Math.sin(B[i + 3]) * 0.6) !== 0)) continue; out.push(q.x, B[i + 1], q.z, B[i + 3], B[i + 4], B[i + 5]);
    }
    t.props[3] = new Float32Array(out);
  }
})();
