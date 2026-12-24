/*
 * What moves over the city and round it (RP.Transit): the subway under the decks of the Manhattan and the Williamsburg Bridge, the red
 * cabins of the tramway to Roosevelt Island, and the ships: the orange harbour ferry, the sightseeing boat, the small ferries, a tug and its barge.
 * You can't board any of them; they are there to be seen, near and from far away.
 *
 *   .trains        the trains out on a bridge now: [{ id, e, s, v, x, y, z }], e: the deck's edge in RP.Roads.E, s: metres along it of the train's
 *                  middle, v: m/s (below 0: toward Manhattan), x y z: its middle, at the rail (placesound.js can follow one)
 *   .next(id)      seconds until the next one comes out on 'manhattan' or 'williamsburg'
 *   .ships .cabins what floats and what hangs: { x, y, z, yaw, v, name }
 *   .skip(s)       lets s seconds go by at once (tests)
 *
 * The timetable is worked out from the time alone (T.t): a track has a train every `every` seconds. In life the trains share the lower deck of
 * the Manhattan Bridge with nothing but the road's middle lanes, and on the Williamsburg Bridge they run between the roads; here every lane is on
 * one level, so on both bridges the tracks hang under the road. That is also where you see them from the river and the streets.
 *
 * Everything is made here in code: a shape in two degrees (near and far), one material, colours and lamps in its corners. The tracks, the
 * portals and the tramway's towers are the landmarks' kit (city/landmarks.js).
 */
(function () {
  'use strict'; if (!RP.Landmarks) return;   // (a test page without the city)
  var T = THREE, M = RP.M, PI = Math.PI, X = RP.Transit = { t: 0, trains: [], ships: [], cabins: [], tris: 0 }, L = RP.Landmarks, W = RP.W, root = null, mat = null;

  // ------------------------------------------------------------------ shapes. A colour: [hex, roughness, metal, glow by day (its own colour), light at night (warm; below 0: cold)]
  function Shape() { this.P = []; this.N = []; this.C = []; this.M = []; this.near = []; this.far = []; this.lod = 3; this.n = 0; }
  var S = Shape.prototype, _c = {};
  function col(m) { return _c[m[0]] || (_c[m[0]] = RP.col(m[0])); }
  S.only = function (l) { this.lod = l; return this; };                                   // 1: only near, 2: only far, 3: both
  // a flat piece; out: any point on its inner side, so it faces away from there
  S.poly = function (pts, m, inn) {
    var a = pts[0], b = pts[1], c = pts[2], n = L.norm(L.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])), k = this.n, i, q = col(m), flip = inn && n[0] * (a[0] - inn[0]) + n[1] * (a[1] - inn[1]) + n[2] * (a[2] - inn[2]) < 0; if (flip) n = [-n[0], -n[1], -n[2]];
    for (i = 0; i < pts.length; i++) { this.P.push(pts[i][0], pts[i][1], pts[i][2]); this.N.push(n[0], n[1], n[2]); this.C.push(q.r, q.g, q.b); this.M.push(m[1], m[2] || 0, m[3] || 0, m[4] || 0); this.n++; }
    for (i = 1; i + 1 < pts.length; i++) { var f = flip ? [k, k + i + 1, k + i] : [k, k + i, k + i + 1]; if (this.lod & 1) this.near.push(f[0], f[1], f[2]); if (this.lod & 2) this.far.push(f[0], f[1], f[2]); } return this;
  };
  function mid(o) { var x = 0, z = 0; o.forEach(function (p) { x += p[0]; z += p[1]; }); return [x / o.length, z / o.length]; }
  // walls round an outline [[x, z] ...] (bulging outward), from y0 to y1; o.to: the outline at the top, o.top, o.foot: false for no lid
  S.prism = function (o, y0, y1, m, q) {
    q = q || {}; var c = mid(o), t = q.to || o, i, inn = [c[0], (y0 + y1) / 2, c[1]]; for (i = 0; i < o.length; i++) { var j = (i + 1) % o.length; this.poly([[o[i][0], y0, o[i][1]], [o[j][0], y0, o[j][1]], [t[j][0], y1, t[j][1]], [t[i][0], y1, t[i][1]]], m, inn); }
    if (q.top !== false) this.poly(t.map(function (p) { return [p[0], y1, p[1]]; }), q.top || m, inn); if (q.foot) this.poly(o.map(function (p) { return [p[0], y0, p[1]]; }), q.foot, inn); return this;
  };
  function rect(x, z, w, l) { return [[x - w / 2, z - l / 2], [x + w / 2, z - l / 2], [x + w / 2, z + l / 2], [x - w / 2, z + l / 2]]; }
  S.box = function (x, z, w, l, y0, y1, m, q) { return this.prism(rect(x, z, w, l), y0, y1, m, Object.assign({ foot: m }, q || {})); };
  // panes along the walls of an outline: one every `step` metres, `w` wide; far off a band instead. skip(x, z): none here
  S.panes = function (o, y0, y1, step, w, m, q) {
    q = q || {}; var c = mid(o), out = q.out || 0.03, was = this.lod, i, j, k; for (i = 0; i < o.length; i++) {
      j = (i + 1) % o.length; var dx = o[j][0] - o[i][0], dz = o[j][1] - o[i][1], l = Math.hypot(dx, dz), n = Math.floor((l - (q.end || 0) * 2) / step); if (n < 1) continue; dx /= l; dz /= l; var nx = dz, nz = -dx; if (nx * (o[i][0] - c[0]) + nz * (o[i][1] - c[1]) < 0) { nx = -nx; nz = -nz; } if (q.side && Math.abs(nx) < 0.7) continue;
      var self = this, put = function (a, b) { var p = [o[i][0] + dx * a + nx * out, o[i][1] + dz * a + nz * out], r = [o[i][0] + dx * b + nx * out, o[i][1] + dz * b + nz * out]; self.poly([[p[0], y0, p[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [p[0], y1, p[1]]], m, [p[0] - nx, (y0 + y1) / 2, p[1] - nz]); }, e = (l - n * step) / 2;
      if (was & 1) { this.lod = 1; for (k = 0; k < n; k++) put(e + k * step + (step - w) / 2, e + k * step + (step + w) / 2); } if (was & 2) { this.lod = 2; put(e, l - e); }
    } this.lod = was; return this;
  };
  // a rail round an outline: posts near, bars always
  S.rail = function (o, y, h, m) { var was = this.lod, i; if (was & 1) { this.lod = 1; for (i = 0; i < o.length; i++) { var a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)), k; [0.5, 1].forEach(function (f) { this.bar([a[0], y + h * f, a[1]], [b[0], y + h * f, b[1]], 0.05, m); }, this); for (k = 0; k < n; k++) { var x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; this.bar([x, y, z], [x, y + h, z], 0.05, m); } } } this.lod = was; return this; };
  S.bar = function (a, b, r, m, n) {
    n = n || 4; var d = L.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = L.norm(L.cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = L.cross(d, u), i, R = []; for (i = 0; i <= n; i++) { var t = i / n * 2 * PI + PI / 4; R.push([(u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r]); }
    for (i = 0; i < n; i++) { var p = R[i], q = R[i + 1]; this.poly([[a[0] + p[0], a[1] + p[1], a[2] + p[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]]], m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); } return this;
  };
  // a boat's outline, z forward: pointed over `bow` metres, `stern` the same at the back (0: cut straight), k: how full its nose is
  function plan(w, l, bow, stern, k) { var A = [], n = 6, i, t, f = function (t) { return Math.pow(1 - Math.pow(t, k || 2), 0.75); }; for (i = 0; i <= n; i++) { t = i / n; A.push([w / 2 * f(t), l / 2 - bow + bow * t]); } A = A.concat(A.slice(0, n).reverse().map(function (p) { return [-p[0], p[1]]; })); if (!stern) A.push([-w / 2, -l / 2], [w / 2, -l / 2]); else { var B = []; for (i = 0; i <= n; i++) { t = i / n; B.push([-w / 2 * f(t), -l / 2 + stern - stern * t]); } A = A.concat(B, B.slice(0, n).reverse().map(function (p) { return [-p[0], p[1]]; })); } return A; }
  function scale(o, a, b, dz) { return o.map(function (p) { return [p[0] * a, p[1] * b + (dz || 0)]; }); }
  S.done = function () {
    var self = this, at = { position: new T.BufferAttribute(new Float32Array(this.P), 3), normal: new T.BufferAttribute(new Float32Array(this.N), 3), color: new T.BufferAttribute(new Float32Array(this.C), 3), aM: new T.BufferAttribute(new Float32Array(this.M), 4) };
    var r = ['near', 'far'].map(function (k) { var g = new T.BufferGeometry(); for (var a in at) g.setAttribute(a, at[a]); g.setIndex(new T.BufferAttribute(self.n > 65535 ? new Uint32Array(self[k]) : new Uint16Array(self[k]), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }); return { near: r[0], far: r[1], tris: [this.near.length / 3, this.far.length / 3] };
  };
  function material() {
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); mat.name = 'transit';
    mat.onBeforeCompile = function (s) { s.uniforms.uNight = RP.nightU; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec4 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; uniform float uNight;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vM.z + (vM.w < 0.0 ? vec3(0.80, 0.93, 1.0) * -vM.w : vec3(1.0, 0.72, 0.40) * vM.w) * uNight;'); };
  }

  // the colours
  var STEEL = ['#b9bdc0', 0.34, 0.85], RIB = ['#8d9296', 0.45, 0.8], DARK = ['#1c1e21', 0.7, 0], ROOF = ['#6e7174', 0.7, 0.2], GLASS = ['#26303a', 0.12, 0, 0, 0], BLUE = ['#1f4d8f', 0.4, 0], WHITE = ['#e4e4de', 0.45, 0], HEAD = ['#fff4dc', 0.3, 0, 2.4, 4], TAIL = ['#ff2a1c', 0.3, 0, 2, 0];
  var PANE = ['#1d262e', 0.1, 0, 0, 0.9], COLD = ['#222b30', 0.1, 0, 0, -0.9];

  // ------------------------------------------------------------------ the subway car: 18.3 m of ribbed stainless steel, four doors a side
  function car() {
    var s = new Shape(), w = 1.5, z, i, o = rect(0, 0, 3, 18); s.prism(o, 1.0, 3.35, STEEL, { top: false, foot: DARK });
    var a = [[-1.5, 3.35], [-1.25, 3.62], [-0.7, 3.76], [0.7, 3.76], [1.25, 3.62], [1.5, 3.35]]; for (i = 0; i < 5; i++) s.poly([[a[i][0], a[i][1], -9], [a[i + 1][0], a[i + 1][1], -9], [a[i + 1][0], a[i + 1][1], 9], [a[i][0], a[i][1], 9]], ROOF, [0, 2, 0]); [-9, 9].forEach(function (e) { s.poly(a.map(function (p) { return [p[0], p[1], e]; }), STEEL, [0, 2, 0]); });
    s.only(1); [1.12, 1.28, 1.44, 1.6].forEach(function (y) { [-1, 1].forEach(function (m) { s.poly([[m * (w + 0.015), y, -8.95], [m * (w + 0.015), y + 0.07, -8.95], [m * (w + 0.015), y + 0.07, 8.95], [m * (w + 0.015), y, 8.95]], RIB, [0, y, 0]); }); });
    [-6.6, -2.2, 2.2, 6.6].forEach(function (d) { [-1, 1].forEach(function (m) { var x = m * (w + 0.02), f = function (z0, z1, y0, y1, c, e) { s.poly([[x + m * e, y0, d + z0], [x + m * e, y1, d + z0], [x + m * e, y1, d + z1], [x + m * e, y0, d + z1]], c, [0, 2, d]); }; f(-0.72, 0.72, 1.04, 3.1, RIB, 0); [-0.36, 0.36].forEach(function (c) { f(c - 0.31, c + 0.31, 1.08, 3.05, STEEL, 0.01); f(c - 0.2, c + 0.2, 1.95, 2.85, COLD, 0.02); }); }); });
    [-4.4, 0, 4.4].forEach(function (d) { [-1, 1].forEach(function (m) { var x = m * (w + 0.02); [-0.68, 0.68].forEach(function (c) { s.poly([[x, 1.9, d + c - 0.6], [x, 2.85, d + c - 0.6], [x, 2.85, d + c + 0.6], [x, 1.9, d + c + 0.6]], COLD, [0, 2, d]); }); }); }); [-8.3, 8.3].forEach(function (d) { [-1, 1].forEach(function (m) { var x = m * (w + 0.02); s.poly([[x, 1.9, d - 0.35], [x, 2.85, d - 0.35], [x, 2.85, d + 0.35], [x, 1.9, d + 0.35]], COLD, [0, 2, d]); }); });
    s.only(2); [-1, 1].forEach(function (m) { var x = m * (w + 0.02); s.poly([[x, 1.95, -8.6], [x, 2.8, -8.6], [x, 2.8, 8.6], [x, 1.95, 8.6]], ['#59615f', 0.2, 0, 0, -0.55], [0, 2, 0]); });
    s.only(3); [-1, 1].forEach(function (m) { var x = m * (w + 0.018); s.poly([[x, 3.12, -8.95], [x, 3.27, -8.95], [x, 3.27, 8.95], [x, 3.12, 8.95]], BLUE, [0, 2, 0]); });
    // its ends: a black mask, two windows and the door between them (the lamps are lamps(): only the first and the last car show them)
    [-1, 1].forEach(function (e) { var f = function (x0, x1, y0, y1, c, d) { s.poly([[x0, y0, e * (9 + d)], [x1, y0, e * (9 + d)], [x1, y1, e * (9 + d)], [x0, y1, e * (9 + d)]], c, [0, 2, 0]); }; f(-1.38, 1.38, 1.75, 3.3, DARK, 0.02); s.only(1); f(-1.25, -0.5, 1.95, 2.95, GLASS, 0.03); f(0.5, 1.25, 1.95, 2.95, GLASS, 0.03); f(-0.36, 0.36, 1.05, 3.1, RIB, 0.04); f(-0.24, 0.24, 2.0, 2.9, COLD, 0.05); s.only(3); });
    s.box(0, 0, 2.5, 6.5, 0.45, 1.0, DARK); [-6.3, 6.3].forEach(function (d) { s.box(0, d, 2.3, 3.4, 0.35, 0.85, DARK); s.only(1); [-1.05, 1.05].forEach(function (q) { [-0.8, 0.8].forEach(function (x) { var P = [], k; for (k = 0; k < 8; k++) P.push([x, 0.43 + Math.sin(k * PI / 4) * 0.43, d + q + Math.cos(k * PI / 4) * 0.43]); s.poly(P, RIB, [0, 0.4, d + q]); }); }); s.only(3); }); s.only(1); [-1, 1].forEach(function (e) { s.box(0, e * 9.12, 1.4, 0.3, 1.0, 3.0, DARK); }); return s.done();
  }

  function lamps(e) { var s = new Shape(); [-1.1, 1.1].forEach(function (x) { s.poly([[x - 0.2, 1.3, e * 9.05], [x + 0.2, 1.3, e * 9.05], [x + 0.2, 1.52, e * 9.05], [x - 0.2, 1.52, e * 9.05]], e > 0 ? HEAD : TAIL, [0, 2, 0]); }); return s.done().near; }

  // ------------------------------------------------------------------ the bridges: where the rails hang, and when a train comes
  // off: the tracks, metres right of the deck's middle; dir: 1 away from Manhattan; from, to: metres along it between the two dark mouths; at: when its first one comes
  var LOW = -6.35, CAR = 18.6, LINES = [
    { id: 'manhattan', style: 'manhattan', cars: 8, v: 13, from: 585, to: 1475, piers: [], tracks: [{ off: 12.15, dir: 1, every: 230, at: 20 }, { off: 15.35, dir: 1, every: 310, at: 170 }, { off: -12.15, dir: -1, every: 230, at: 120 }, { off: -15.35, dir: -1, every: 310, at: 15 }] },
    { id: 'williamsburg', style: 'williamsburg', cars: 8, v: 11, from: 317, to: 1678, piers: [790], tracks: [{ off: 1.95, dir: 1, every: 200, at: 60 }, { off: -1.95, dir: -1, every: 200, at: 160 }] }
  ];
  function tracks() {   // runs with the bridges' own building (landmarks.js, L.before)
    var B = RP.Bridges; if (!B) return; LINES.forEach(function (l) {
      var w = B.list.filter(function (w) { return w.d.style === l.style; })[0]; if (!w) return; l.way = w; var s = l.style === 'manhattan' ? 'mbSteel' : 'wbSteel', wide = l.style === 'manhattan' ? [[10.45, 17.05], [-17.05, -10.45]] : [[-4.05, 4.05]], y = LOW, stone = 'granite';
      function floor(k, a, b, step) { var A = w.run(a, b, step); wide.forEach(function (o) { k.sweep(A, [[o[0], y - 0.05], [o[1], y - 0.05], [o[1], y - 0.5], [o[0], y - 0.5], [o[0], y - 0.05]], 'trackbed'); [o[0], o[1]].forEach(function (x) { k.sweep(A, [[x - 0.16, y - 1], [x - 0.16, y + 0.75], [x + 0.16, y + 0.75], [x + 0.16, y - 1], [x - 0.16, y - 1]], s); }); }); }
      L.add('rails-' + l.id, { x: w.at((l.from + l.to) / 2).x, z: w.at((l.from + l.to) / 2).z, near: 0, group: l.style === 'manhattan' ? 'mb' : 'wb', shell: function (k) {
        floor(k, l.from, l.to, 16); for (var a = l.from + 6; a < l.to; a += 24) { var q = w.at(a); if (l.piers.concat([l.from, l.to]).some(function (p) { return Math.abs(p - a) < 15; })) continue; wide.forEach(function (o) { [o[0], o[1]].forEach(function (x) { k.tube([w.p(q, x, y + 0.5), w.p(q, x, -1.7)], 0.17, 4, s, { turn: PI / 4 }); }); }); }
        // where it goes into the stone: a dark mouth with a frame round it, on both faces
        l.piers.concat(l.style === 'manhattan' ? [l.from, l.to] : [l.to]).forEach(function (p) { [-1, 1].forEach(function (m) { if (p === l.from && m < 0 || p === l.to && m > 0) return; mouth(k, w.at(p), m, l.style === 'manhattan' ? 15 : 14); }); });
        if (l.style === 'williamsburg') { q = w.at(l.from); k.at(q.x, q.z, q.yaw); k.box(0, 0, 11, 20, -0.2, q.y - 1.7, stone, { plain: true, top: null }); k.solid(q.x, q.z, 5.5, 10, 0, q.y - 1.7, q.yaw); k.at(); mouth(k, q, 1, 10); }
        function mouth(k, q, m, d) { k.at(q.x, q.z, m > 0 ? q.yaw : q.yaw + PI); wide.forEach(function (o) { var c = (o[0] + o[1]) / 2 * m, h = (o[1] - o[0]) / 2 + 0.1, y0 = q.y + y - 0.5, y1 = q.y - 1.85, z = d + 0.04; k.quad([c - h, y0, z], [c + h, y0, z], [c + h, y1, z], [c - h, y1, z], 'trackhole', { plain: true }); [-1, 1].forEach(function (e) { k.box(c + e * (h + 0.45), d + 0.2, 0.9, 0.7, y0 - 1.2, y1, 'marbleP', { plain: true }); }); k.box(c, d + 0.25, h * 2 + 2.2, 0.9, y0 - 1.3, y0 - 0.1, 'marbleP', { plain: true }); }); k.at(); }
      } });
      var n = Math.round((l.to - l.from) / 130), i; for (i = 0; i < n; i++) (function (a, b) { var q = w.at((a + b) / 2); L.add('rails-' + l.id + i, { x: q.x, z: q.z, near: 170, high: q.y + 40, group: l.style === 'manhattan' ? 'mb' : 'wb', shell: function () { }, detail: function (k) {
        var A = w.run(a, b, 13); l.tracks.forEach(function (t) { [-0.72, 0.72].forEach(function (r) { k.sweep(A, [[t.off + r - 0.04, y - 0.05], [t.off + r - 0.04, y + 0.1], [t.off + r + 0.04, y + 0.1], [t.off + r + 0.04, y - 0.05]], 'steel'); }); });
        for (var s0 = a; s0 < b - 1; s0 += 6) { var q0 = w.at(s0), q1 = w.at(Math.min(b, s0 + 3)), q2 = w.at(Math.min(b, s0 + 6)); wide.forEach(function (o) { [o[0], o[1]].forEach(function (x) { k.tube([w.p(q0, x, y + 0.7), w.p(q1, x, -1.75)], 0.07, 4, s); k.tube([w.p(q1, x, -1.75), w.p(q2, x, y + 0.7)], 0.07, 4, s); }); k.tube([w.p(q0, o[0], y - 0.75), w.p(q0, o[1], y - 0.75)], 0.14, 4, s); }); }
      } }); })(l.from + (l.to - l.from) * i / n, l.from + (l.to - l.from) * (i + 1) / n);
    });
  }
  L.style('trackbed', { kind: 0, tex: 'stucco', wall: '#4a443c', rough: 0.95, grit: 0.7 }); L.style('trackhole', { kind: 0, tex: 'stucco', wall: '#050506', rough: 1, grit: 0 });
  // the trains on a line's tracks now. A car shows while its middle is between the mouths; behind them there is stone
  function trains(l, f) { l.tracks.forEach(function (t, j) { var half = l.cars * CAR / 2, len = l.to - l.from, take = (len + half * 2) / l.v, u = X.t - t.at; if (u < 0) return; u %= t.every; if (u > take) return; var s = -half + u * l.v; f(t, t.dir > 0 ? l.from + s : l.to - s, half, j); }); }
  X.next = function (id) { var l = LINES.filter(function (l) { return l.id === id; })[0], b = 1e9; if (l) l.tracks.forEach(function (t) { var u = X.t - t.at; b = Math.min(b, u < 0 ? -u : t.every - u % t.every); }); return b; };
  var cars = null, heads = null, tails = null, shapeCar = null, MOST = 64, _m = new T.Matrix4(), _q = { x: 0, y: 0, z: 0, yaw: 0 }, _e = new T.Euler(0, 0, 0, 'YXZ'), _qt = new T.Quaternion(), _v = new T.Vector3(), _1 = new T.Vector3(1, 1, 1);
  function run(draw) {
    var A = X.trains, n = 0, k = 0, near = 1e9, f = RP.G.focus; if (draw) heads.count = tails.count = 0; LINES.forEach(function (l) {
      if (!l.way) return; var e = l.way.e; trains(l, function (t, s, half) {
        var o = A[n] || (A[n] = {}); n++; o.id = l.id; o.e = e; o.s = s; o.v = l.v * t.dir; RP.Roads.at(e, M.clamp(s, 0, e.L), 0, _q); o.x = _q.x - Math.cos(_q.yaw) * t.off; o.y = _q.y + LOW + 0.1; o.z = _q.z + Math.sin(_q.yaw) * t.off; if (!draw) return;
        for (var i = 0; i < l.cars; i++) {
          var c = s + (i - (l.cars - 1) / 2) * CAR * t.dir; if (c < l.from || c > l.to || k >= MOST) continue; RP.Roads.at(e, c - 7, 0, _q); var x0 = _q.x - Math.cos(_q.yaw) * t.off, y0 = _q.y, z0 = _q.z + Math.sin(_q.yaw) * t.off; RP.Roads.at(e, c + 7, 0, _q); var x1 = _q.x - Math.cos(_q.yaw) * t.off, y1 = _q.y, z1 = _q.z + Math.sin(_q.yaw) * t.off, sg = t.dir;
          _e.set(-Math.atan2((y1 - y0) * sg, 14), Math.atan2((x1 - x0) * sg, (z1 - z0) * sg), 0); _qt.setFromEuler(_e); _v.set((x0 + x1) / 2, (y0 + y1) / 2 + LOW + 0.1, (z0 + z1) / 2); _m.compose(_v, _qt, _1); cars.setMatrixAt(k++, _m); if (i === l.cars - 1 && heads.count < 8) heads.setMatrixAt(heads.count++, _m); if (!i && tails.count < 8) tails.setMatrixAt(tails.count++, _m); if (f) near = Math.min(near, Math.hypot(_v.x - f.x, _v.z - f.z)); 
        }
      });
    }); A.length = n; if (!draw) return; if (cars.count || k) cars.instanceMatrix.needsUpdate = true; cars.count = k; cars.visible = heads.visible = tails.visible = k > 0 && near < 4000; heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true; cars.geometry = near < 260 ? shapeCar.near : shapeCar.far;
  }

  // ------------------------------------------------------------------ the tramway: three towers, four track ropes, and cabins that go
  // (this stands in for the shell of 'tram' in landmarks/mideast-lex.js: the same station and stairs, the cabins no longer part of it)
  // Measured in the laser scan of 2017 (tools/photos/scan.py): one straight line from Second Avenue to the island; each cabin rolls on two ropes 4.4 m apart, the haul rope
  // between them. S: where the ropes lie on each tower's saddles and how high above the street, G: how far they sag between them.
  var TX = 1581.8, TZ = -1203.9, MX = 1900, UX = 2260, EX = 2341, EZ = -1231.2, RIDE = 4.4, ROPE = 2.2,   // the first stands on its real foot, beside the bridge's upper road; the second over the end of East 60th Street
    S = [[1404, 19], [1573.5, 44.6], [1590, 45.4], [1891.5, 76], [1908.5, 76], [2251, 49], [2262, 47.6], [EX - 6, 17]], G = [1.1, 0, 3, 0, 4.9, 0, 1.2];
  function mid(x) { return -1196.1 - (x - 1404) * 0.03728; }
  function lineZ(m, x) { return mid(M.clamp(x, 1404, EX)) + m * RIDE; }
  function lineY(x) { if (x <= S[0][0]) return S[0][1]; for (var i = 1; i < S.length; i++) if (x < S[i][0]) { var a = S[i - 1], u = (x - a[0]) / (S[i][0] - a[0]); return a[1] + (S[i][1] - a[1]) * u - 4 * u * (1 - u) * G[i - 1]; } return S[S.length - 1][1]; }
  L.style('tramceil', { kind: 4, sp: '#9aa0a4', tex: 'stucco', wall: '#fff1d8', glow: 0.55, grit: 0 });   // a lit ceiling you can look at
  function tramway() {
    var o = L.by.tram; if (!o) return; o.x = 1470;
    o.shell = function (k) {
      function R(x0, z0, x1, z1) { return [x0, z0, x1, z0, x1, z1, x0, z1]; } var A = R(1378, -1206.3, 1407.5, -1185.4), i;
      [[1380, -1204], [1380, -1187.6], [1393, -1204], [1393, -1187.6], [1405.4, -1204], [1405.4, -1187.6]].forEach(function (c) { k.box(c[0], c[1], 1.5, 1.5, 0, 9, 'trC', { plain: true }); k.solid(c[0], c[1], 0.8, 0.8, 0, 9); }); k.prism(A, 9, 10.4, 'trC'); k.cap(A, 10.4, 'pave'); k.cap(A, 9, 'trC', { down: true }); k.solid(1392.7, -1196, 14.7, 10.4, 9, 10.4); k.prism(R(1378, -1206.3, 1391, -1185.4), 10.4, 17.2, 'trG', { fl: 2 }); k.prism(A, 17.2, 19.4, 'trR'); k.cap(A, 19.4, 'gravel'); k.cap(A, 17.2, 'tramceil', { down: true }); [-1206, -1196, -1185.8].forEach(function (z) { k.box(1406.6, z, 0.9, 0.7, 10.4, 17.2, 'trB', { plain: true }); });
      for (i = 0; i < 28; i++) { k.box(1405 - i * 0.44, -1183.6, 0.44, 3.4, 0, (i + 1) * 0.3714, 'trC', { plain: true }); k.solid(1405 - i * 0.44, -1183.6, 0.22, 1.75, 0, (i + 1) * 0.3714); }
      tower(TX, TZ, 0, 45.4, [[0, 3.1, 2.8], [30, 2.6, 1.5], [51, 2.6, 1.2]]); tower(MX, mid(MX), 0, 76, [[0, 4.4, 9], [38, 3, 3.3], [52, 2.6, 2.3], [70, 2.2, 1.3], [82, 2.2, 1.2]]); tower(UX, mid(UX), -1.5, 47.6, [[0, 5.2, 5.6], [20, 4.2, 3.2], [36, 2.6, 1.6], [53, 2.4, 1.3]]);
      // P: half its width along the line and across it, at each height. The ropes (at height H) lie in long saddles hung from a frame above them, so that a cabin passes between shaft and saddles
      function tower(x, z, y0, H, P) {
        var top = P[P.length - 1][0], zz = function (y) { return M.lerp(z, mid(x), Math.min(1, Math.max(0, y) / H)); }, at = function (y) { for (var i = 1; i < P.length - 1 && P[i][0] < y; i++); var a = P[i - 1], b = P[i], u = M.clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { k.tube(P.map(function (q) { return [x + s[0] * q[1], q[0] || y0, zz(q[0]) + s[1] * q[2]]; }), P.map(function (q) { return 0.8 - 0.35 * q[0] / top; }), 4, 'trB', { turn: PI / 4 }); if (!y0) { var a = at(3); k.solid(x + s[0] * a[0], zz(3) + s[1] * a[1], 0.8, 0.8, 0, 9); } });
        for (var y = 9.5, n = Math.round((H - 12) / 8), d = (H - 3 - y) / n, i = 0; i <= n; i++, y += d) { var a = at(y), b = at(y + d), c = zz(y), e = zz(y + d); [-1, 1].forEach(function (s) { k.tube([[x - a[0], y, c + s * a[1]], [x + a[0], y, c + s * a[1]]], 0.26, 4, 'trB'); k.tube([[x + s * a[0], y, c - a[1]], [x + s * a[0], y, c + a[1]]], 0.26, 4, 'trB'); if (i < n) { k.tube([[x - s * a[0], y, c + s * a[1]], [x + s * b[0], y + d, e + s * b[1]]], 0.17, 4, 'trB'); k.tube([[x + s * a[0], y, c + s * a[1]], [x + s * b[0], y + d, e - s * b[1]]], 0.17, 4, 'trB'); } }); }
        z = mid(x); [-1, 1].forEach(function (s) { k.box(x + s * 2.9, z, 0.6, 14.8, H + 2.5, H + 3.2, 'trR', { plain: true, under: true }); k.box(x + s * 2.4, z, 0.45, 9.4, top - 0.5, top, 'trB', { plain: true, under: true }); [-1, 1].forEach(function (t) { k.tube([[x + s * 2.6, top - 0.3, z + t * 4.5], [x + s * 2.9, H + 3, z + t * 7.2]], 0.2, 4, 'trB'); k.tube([[x + s * 2.4, top - 0.3, z + t * 4.5], [x + s * 2.4, H + 2.8, z + t * 1.2]], 0.16, 4, 'trB'); }); });
        [-1, 1].forEach(function (m) { [-1, 1].forEach(function (t) { var g = z + m * RIDE + t * ROPE, o = g + t * 0.5, p = [], q; for (q = -8.4; q <= 8.41; q += 2.8) p.push([x + q, lineY(x + q) - 0.3, lineZ(m, x + q) + t * ROPE]); k.tube(p, 0.24, 4, 'darkmetal'); [-2.9, 2.9].forEach(function (v) { k.tube([[x + v, H + 2.6, o], [x + v, lineY(x + v) - 0.35, o]], 0.17, 4, 'trB'); k.tube([[x + v, H + 2.6, o], [x + v * 2.6, lineY(x + v * 2.6) - 0.35, o + (lineZ(0, x + v * 2.6) - z)]], 0.12, 4, 'trB'); }); }); });
      }
      [-1, 1].forEach(function (m) { [-ROPE, 0, ROPE].forEach(function (d) { var P = [], x, j; for (j = 1; j < S.length; j++) { var n = G[j - 1] ? Math.max(6, Math.round((S[j][0] - S[j - 1][0]) / 16)) : 2; for (i = j === 1 ? 0 : 1; i <= n; i++) { x = S[j - 1][0] + (S[j][0] - S[j - 1][0]) * i / n; P.push([x, lineY(x) - (d ? 0 : 0.5), lineZ(m, x) + d]); } } k.tube(P, d ? 0.07 : 0.04, 3, 'darkmetal'); }); });
      // the station on the island
      A = R(EX - 6, EZ - 10.5, EX + 16, EZ + 10.5); k.prism(A, -1, 8.4, 'trC');  k.solid(EX + 5, EZ, 11, 10.5, 0, 8.4); k.solid(EX + 9, EZ, 7, 10.5, 8.4, 17.8); k.cap(A, 8.4, 'pave'); k.prism(R(EX + 2, EZ - 10.5, EX + 16, EZ + 10.5), 8.4, 15.6, 'trG', { fl: 2 }); [-10, 0, 10].forEach(function (z) { k.box(EX - 5.4, EZ + z, 0.9, 0.7, 8.4, 15.6, 'trB', { plain: true }); }); k.prism(A, 15.6, 17.8, 'trR'); k.cap(A, 17.8, 'gravel'); k.cap(A, 15.6, 'tramceil', { down: true });
    };
  }
  function cabin() {
    var s = new Shape(), RED = ['#b5241f', 0.32, 0], c = function (w, l) { var k = 0.7; return [[-w / 2 + k, -l / 2], [w / 2 - k, -l / 2], [w / 2, -l / 2 + k], [w / 2, l / 2 - k], [w / 2 - k, l / 2], [-w / 2 + k, l / 2], [-w / 2, l / 2 - k], [-w / 2, -l / 2 + k]]; }, o = c(4, 6.6);
    s.prism(c(3.4, 6), -0.95, -0.55, DARK, { foot: DARK, top: false }); s.prism(o, -0.55, 0.35, RED, { top: false }); s.prism(o, 0.35, 2.3, GLASS, { top: false }); s.prism(o, 2.3, 2.75, RED, { top: false }); s.prism(o, 2.75, 3.0, RED, { to: c(3, 5.4) }); s.panes(o, 0.42, 2.24, 1.28, 1.16, PANE);
    s.box(0, 0, 0.7, 2.6, 3.0, 3.35, DARK); s.bar([0, 3.3, 0.9], [0, 7.2, 0], 0.13, STEEL); s.bar([0, 3.3, -0.9], [0, 7.2, 0], 0.13, STEEL); s.box(0, 0, 0.5, 3, 7.05, 7.4, DARK); [-2.2, 2.2].forEach(function (x) { s.box(x, 0, 0.3, 6.2, 7.3, 7.6, DARK); }); [-1.3, 1.3].forEach(function (z) { s.box(0, z, 4.6, 0.34, 7.1, 7.4, DARK); }); s.only(1); [-2.8, -1.9, -0.9, 0.9, 1.9, 2.8].forEach(function (z) { [-2.2, 2.2].forEach(function (x) { s.box(x, z, 0.16, 0.6, 7.45, 7.95, RIB); }); });
    // the people in it, as you see them through the glass: heads and shoulders against the light
    s.only(3); [-1, 1].forEach(function (e) { s.poly([[-0.35, -0.3, e * 3.32], [0.35, -0.3, e * 3.32], [0.35, -0.12, e * 3.32], [-0.35, -0.12, e * 3.32]], HEAD, [0, -0.2, 0]); }); return s.done();
  }
  var A0 = 1402, A1 = EX - 3.5, V = 8;
  function hang(c, dt) {   // c.x runs between the stations: it waits, gathers way, slows down
    if (c.wait > 0) { c.wait -= dt; c.v = 0; } else { var left = c.dir > 0 ? A1 - c.x : c.x - A0; c.v = Math.min(c.v + 0.35 * dt, V * (Math.abs(c.x - TX) < 26 || Math.abs(c.x - MX) < 26 || Math.abs(c.x - UX) < 26 ? 0.55 : 1), Math.sqrt(2 * 0.3 * Math.max(0, left)) + 0.05); c.x += c.dir * c.v * dt; if (left < 0.06) { c.x = c.dir > 0 ? A1 : A0; c.dir = -c.dir; c.wait = 45; } }
    c.y = c.x <= 1404 ? 10.95 : c.x >= EX - 6 ? 9.35 : M.lerp(c.x < 1430 ? 10.95 : lineY(c.x) - 7.6, lineY(c.x) - 7.6, M.clamp((c.x - 1404) / 26, 0, 1)); if (c.x > EX - 40) c.y = Math.max(9.35, c.y); c.z = lineZ(c.m, c.x); c.yaw = PI / 2;
    c.sway += ((c.want || 0) - c.sway) * 0.4 * dt; c.want = -(c.v - c.was) / dt * 0.05 * c.dir; c.was = c.v;
  }

  // ------------------------------------------------------------------ the ships. z forward, y = 0 the water
  function hull(s, o, y, m, boot, b) { s.prism(scale(o, 0.8, 0.93), -1.6, 0.35, boot, { to: scale(o, 0.93, 0.975), top: false }); s.prism(scale(o, 0.93, 0.975), 0.35, y, m, { to: o, top: b || ['#7a6f62', 0.85, 0] }); }
  function harbourFerry() {   // 94 m, orange all over, the same at both ends
    var s = new Shape(), OR = ['#d9651c', 0.5, 0], OD = ['#b9500f', 0.55, 0], DK = ['#6b7074', 0.85, 0], o = plan(21, 94, 26, 26, 2.2), p = plan(19.6, 88, 20, 20, 2.4), t = plan(18.4, 74, 9, 9, 3), i; hull(s, o, 3.2, OR, ['#23272b', 0.7, 0], DK);
    s.prism(p, 3.2, 7.4, OR, { top: DK }); s.panes(p, 4.7, 6.1, 3.1, 1.5, PANE, { side: true }); s.prism(scale(p, 1.03, 1.02), 7.2, 7.5, OD, { top: DK, foot: OD });
    // the mouths the cars and people went through, and the folding gates
    [-1, 1].forEach(function (e) { s.box(0, e * 42.6, 9, 3.4, 3.2, 6.6, DARK); s.box(0, e * 44.4, 8.4, 0.12, 3.2, 4.5, ['#c9ccc8', 0.6, 0]); });
    s.prism(t, 7.5, 11, OR, { top: DK }); s.panes(t, 8.5, 10.2, 2.0, 1.55, PANE); s.prism(scale(p, 1.0, 0.97), 11, 11.3, OD, { top: DK, foot: OD }); s.rail(scale(p, 0.99, 0.96), 7.5, 1.1, WHITE); s.prism(scale(t, 0.86, 0.86), 11.3, 14.2, OR, { top: DK }); s.panes(scale(t, 0.86, 0.86), 12.1, 13.5, 2.0, 1.5, PANE); s.prism(scale(t, 0.98, 0.92), 14.2, 14.45, OD, { top: DK, foot: OD }); s.rail(scale(p, 0.98, 0.95), 11.3, 1.1, WHITE);
    s.only(1); for (i = -9; i <= 9; i++) [-1, 1].forEach(function (m) { s.bar([m * 9.1, 7.5, i * 3.6], [m * 9.1, 11, i * 3.6], 0.1, OR); s.box(m * 6.6, i * 3.4, 1.1, 2.2, 14.45, 15.2, i & 1 ? WHITE : ['#c8451a', 0.6, 0]); }); s.only(3);
    [-1, 1].forEach(function (e) { var h = scale(plan(8.4, 6.4, 2.4, 2.4, 3), 1, 1, e * 27); s.prism(h, 14.45, 17.4, OR, { top: OD }); s.panes(h, 15.5, 16.8, 0.98, 0.84, PANE); s.bar([0, 17.4, e * 26], [0, 22.5, e * 26], 0.12, WHITE); s.box(0, e * 26, 0.4, 0.4, 22.5, 22.9, HEAD); });
    [-1, 1].forEach(function (e) { s.prism(scale(plan(4.6, 6.6, 2, 2, 2.5), 1, 1, e * 9), 14.45, 20.6, OR, { top: DARK }); s.prism(scale(plan(4.75, 6.75, 2, 2, 2.5), 1, 1, e * 9), 18.9, 20.7, ['#20242a', 0.6, 0], { top: DARK }); }); return s.done();
  }
  function people(s, R, x0, x1, z0, z1, y, share, dz) { var HUE = ['#33415c', '#a33b32', '#d8d2c4', '#3c6e57', '#c99a3b', '#5b3f63', '#20242a', '#8fa9bf'], x, z; for (z = z0; z <= z1; z += dz || 1.15) for (x = x0; x <= x1; x += 0.62) { if (Math.abs(x) < 0.45 || R() > share) continue; var h = y + 0.45, c = [HUE[R() * 8 | 0], 0.9, 0]; s.box(x, z, 0.44, 0.3, h, h + 0.6, c); s.box(x, z + 0.02, 0.2, 0.22, h + 0.64, h + 0.9, [['#d9ab8a', '#8a5a3c', '#c58f6a', '#5b3a28'][R() * 4 | 0], 0.8, 0]); } }
  function sightseer() {   // 50 m, three decks, the top one open and full of benches
    var s = new Shape(), R = M.rng(41), o = plan(10.4, 50, 14, 0, 1.9), a = scale(plan(9.6, 42, 8, 0, 2.4), 1, 1, -3.4), b = scale(plan(9.2, 37, 6, 0, 2.6), 1, 1, -4.6), NV = ['#1d3a63', 0.4, 0], GD = ['#e0a52c', 0.45, 0], DK = ['#8a8f90', 0.85, 0]; hull(s, o, 2.5, WHITE, NV, DK); s.prism(scale(o, 0.985, 0.995), 1.2, 1.75, GD, { to: scale(o, 0.992, 0.998), top: false });
    s.prism(a, 2.5, 5.2, WHITE, { top: DK }); s.panes(a, 3.3, 4.6, 1.9, 1.65, PANE); s.prism(scale(a, 1.04, 1.01), 5.1, 5.3, NV, { top: DK, foot: NV }); s.prism(b, 5.3, 7.9, WHITE, { top: DK }); s.panes(b, 6.0, 7.3, 1.9, 1.65, PANE); s.prism(scale(b, 1.05, 1.01), 7.8, 8.0, NV, { top: DK, foot: NV }); s.rail(scale(b, 1.03, 1.0), 8, 1.1, WHITE); s.rail(scale(o, 0.97, 0.98), 2.5, 1.05, WHITE);
    s.prism(scale(plan(5.4, 5, 2, 0, 2.6), 1, 1, 9), 8, 10.6, WHITE, { top: NV }); s.panes(scale(plan(5.4, 5, 2, 0, 2.6), 1, 1, 9), 9, 10.1, 0.95, 0.82, PANE); s.bar([0, 10.6, 8.5], [0, 14.5, 8.5], 0.09, WHITE); s.box(0, 8.5, 0.35, 0.35, 14.5, 14.85, HEAD); s.box(0, -19.5, 3, 3, 8, 10.4, NV); s.only(1); for (var z = -17; z <= 4; z += 1.15) [-2.5, 2.5].forEach(function (x) { s.box(x, z - 0.2, 3.7, 0.4, 8, 8.42, ['#a8743c', 0.8, 0]); }); people(s, R, -4.2, 4.2, -17, 4, 8, 0.45); s.only(3); return s.done();
  }
  function cat(m1, m2, seed) {   // 27 m, two narrow hulls and a low house
    var s = new Shape(), R = M.rng(seed), o = scale(plan(8.4, 25, 6, 0, 2.2), 1, 1, 0), a = scale(plan(8, 20, 5, 0, 2.6), 1, 1, -1.6), DK = ['#84898b', 0.85, 0], c = [m1, 0.4, 0], d = [m2, 0.4, 0];
    [-1, 1].forEach(function (e) { var h = plan(2.3, 27, 8, 0, 1.7).map(function (p) { return [p[0] + e * 2.9, p[1]]; }); s.prism(h.map(function (p) { return [(p[0] - e * 2.9) * 0.7 + e * 2.9, p[1] * 0.96]; }), -1, 0.35, ['#23272b', 0.7, 0], { to: h, top: false }); s.prism(h, 0.35, 1.9, c, { top: DK }); });
    s.prism(o, 1.5, 2.1, d, { top: DK, foot: DARK }); s.prism(a, 2.1, 4.7, WHITE, { top: DK }); s.panes(a, 2.9, 4.1, 1.6, 1.42, PANE); s.prism(scale(a, 1.02, 1.01), 4.5, 4.75, c, { top: DK, foot: c }); s.rail(scale(a, 0.96, 0.96), 4.75, 1.05, WHITE); var h = scale(plan(4.6, 4.4, 1.8, 0, 2.6), 1, 1, 4.6); s.prism(h, 4.75, 7.1, WHITE, { top: c }); s.panes(h, 5.6, 6.6, 0.9, 0.78, PANE); s.bar([0, 7.1, 4], [0, 9.8, 4], 0.07, WHITE); s.box(0, 4, 0.3, 0.3, 9.8, 10.1, HEAD); s.only(1); people(s, R, -3.1, 3.1, -10, 1.5, 4.75, 0.3); s.only(3); return s.done();
  }
  function tug() {   // 28 m behind a barge of 76
    var s = new Shape(), R = M.rng(9), BK = ['#1b1d20', 0.7, 0], RD = ['#8e2b22', 0.6, 0], TAN = ['#c9b48c', 0.6, 0], DK = ['#5b4a40', 0.9, 0] , at = function (w, l, b, z) { return scale(plan(w, l, b, 0, 3), 1, 1, z); }, i; hull(s, plan(9.6, 28, 7, 5, 2.6), 2.2, BK, RD, DK); s.P.forEach(function (v, j) { if (j % 3 === 2) s.P[j] = v - 40; });
    s.prism(at(6.6, 14, 3, -39), 2.2, 4.9, RD, { top: DK }); s.panes(at(6.6, 14, 3, -39), 3.2, 4.2, 2.3, 0.8, PANE); s.prism(at(5.4, 7, 2, -36.6), 4.9, 7.3, TAN, { top: DK }); s.panes(at(5.4, 7, 2, -36.6), 5.7, 6.6, 1.8, 0.8, PANE); s.prism(at(4, 3.8, 1.4, -35.8), 7.3, 10, RD, { top: TAN }); s.panes(at(4, 3.8, 1.4, -35.8), 8.3, 9.5, 0.86, 0.72, PANE); s.bar([0, 10, -36.4], [0, 16, -36.4], 0.1, TAN); [13, 14.4, 15.8].forEach(function (y) { s.box(0, -36.1, 0.26, 0.26, y, y + 0.26, HEAD); }); [-1.7, 1.7].forEach(function (x) { s.prism(scale(plan(1.1, 1.3, 0.5, 0.5, 2), 1, 1, 0).map(function (p) { return [p[0] + x, p[1] - 41.5]; }), 4.9, 9.4, BK, { top: DARK }); });
    s.only(1); for (i = -5; i <= 5; i++) [-1, 1].forEach(function (m) { s.box(m * 4.75, -40 + i * 1.7, 0.5, 1.1, 1.3, 2.1, DARK); }); s.only(3);
    // the barge: a rusty box, its coamings, five heaps of gravel
    var B = [[-7.6, -26], [7.6, -26], [7.6, 50], [-7.6, 50]], G = [['#8b8378', 1, 0], ['#a08e74', 1, 0]]; s.prism(scale(B, 0.99, 1).map(function (p) { return [p[0], Math.min(46, p[1])]; }), -1.4, 0.5, RD, { to: B, top: false }); s.prism(B, 0.5, 2.6, ['#6d3b2b', 0.85, 0], { top: DK }); s.prism([[-6.5, -23], [6.5, -23], [6.5, 46], [-6.5, 46]], 2.6, 3.7, ['#5b3427', 0.9, 0], { top: DARK });
    for (i = 0; i < 5; i++) { var z = -15 + i * 13.4, h = 3.1 + R() * 1.1, ring = [], j, inn = [0, 0, z], up = [0.3, 3.4 + h, z + R()]; for (j = 0; j < 10; j++) { var t = j / 10 * 2 * PI, k = 0.93 + R() * 0.1; ring.push([Math.cos(t) * 6.2 * k, 3.4, z + Math.sin(t) * 7 * k]); } for (j = 0; j < 10; j++) { var a = ring[j], b = ring[(j + 1) % 10], c = [a[0] * 0.45 + 0.1, 3.4 + h * 0.72, z + (a[2] - z) * 0.45], d = [b[0] * 0.45 + 0.1, 3.4 + h * 0.72, z + (b[2] - z) * 0.45]; s.poly([a, b, d, c], G[i & 1], inn); s.poly([c, d, up], G[i & 1], inn); } } return s.done();
  }

  // where they go: closed lines through these points, x and z; stops: [the nearest point, seconds]
  var FLEET = [
    { name: 'ferry', make: harbourFerry, len: 94, wid: 21, h: 14, v: 8, both: true, at: 0.0, line: [[1010, 6761], [1000, 6900], [900, 7300], [640, 8000], [300, 9200], [120, 10400]] },
    { name: 'ferry', make: harbourFerry, len: 94, wid: 21, h: 14, v: 8, both: true, at: 0.55, line: [[1114, 6758], [1112, 6900], [1040, 7300], [800, 8000], [480, 9200], [310, 10400]] },
    { name: 'sightseer', make: sightseer, len: 50, wid: 10, h: 8, v: 5.6, at: 0.32, line: [[-1890, -3600], [-1800, -1500], [-1790, 300], [-1690, 1500], [-1450, 2400], [-1050, 3300], [-760, 4100], [-330, 5200], [50, 6300], [520, 7050], [420, 7230], [-80, 6500], [-480, 5300], [-900, 4150], [-1200, 3350], [-1590, 2400], [-1840, 1500], [-1930, 300], [-1950, -1500], [-2020, -3500], [-1980, -3700]] },
    { name: 'hudson', make: function () { return cat('#27508c', '#c23a2e', 5); }, len: 27, wid: 8.4, h: 5, v: 9, at: 0.05, stops: [[0, 40], [4, 25]], line: [[-1600, 350], [-1700, 336], [-1900, 275], [-2350, 250], [-2620, 330], [-2560, 400], [-2300, 435], [-1900, 432], [-1660, 404], [-1565, 392], [-1540, 368]] },
    { name: 'eastriver', make: function () { return cat('#1d5a6e', '#e6e4da', 6); }, len: 27, wid: 8.4, h: 5, v: 9.5, at: 0.3, stops: [[0, 40], [7, 40]], line: 'east' },
    { name: 'tug', make: tug, len: 104, wid: 15, h: 5, v: 3.6, at: 0.42, line: 'tug' }
  ];
  // a line up the East River that keeps `off` metres inside the end of the map, which runs down its middle (RP.Roads.over: metres past it)
  function river(off, z0, z1) {
    var o = RP.Roads.over, A = [], x = 800, z = z0, up = z1 < z0 ? -1 : 1, i; while (x < 3400 && o(x, z) < -off) x += 5;
    for (i = 0; i < 400 && (z1 - z) * up > 0; i++) { A.push([x, z]); for (var j = 0; j < 12; j++) { var gx = (o(x + 6, z) - o(x - 6, z)) / 12, gz = (o(x, z + 6) - o(x, z - 6)) / 12, l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l; var d = M.clamp(-off - o(x, z), -10, 10); x += gx * d; z += gz * d; var tx = -gz, tz = gx; if (tz * up < 0) { tx = -tx; tz = -tz; } x += tx * 15; z += tz * 15; } }
    return A;
  }
  function spline(P, open) {
    var n = P.length, A = [], len = 0, i, j, N = 24, m = open ? n - 1 : n; for (i = 0; i < m; i++) { var p = function (k) { return open ? P[M.clamp(k, 0, n - 1)] : P[(k + n) % n]; }, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); for (j = 0; j < N; j++) { var t = j / N, f = function (k) { return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); }; A.push([f(0), f(1), 0]); } } A.push(open ? [P[n - 1][0], P[n - 1][1], 0] : [A[0][0], A[0][1], 0]);
    for (i = 1; i < A.length; i++) { len += Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]); A[i][2] = len; } return { A: A, len: len, open: open, per: N };
  }
  function on(l, s, out) { var A = l.A, a = 0, b = A.length - 1; if (!l.open) s = ((s % l.len) + l.len) % l.len; else s = M.clamp(s, 0, l.len); while (b - a > 1) { var m = (a + b) >> 1; if (A[m][2] <= s) a = m; else b = m; } var p = A[a], q = A[b], t = (s - p[2]) / Math.max(1e-6, q[2] - p[2]); out.x = p[0] + (q[0] - p[0]) * t; out.z = p[1] + (q[1] - p[1]) * t; return out; }
  var _a = {}, _b = {};
  function sail(o, dt) {
    var f = o.f, l = o.l, i, d, best = 1e9, stop = null; if (o.wait > 0) { o.wait -= dt; o.v = Math.max(0, o.v - 0.3 * dt); if (o.wait <= 0 && l.open) o.dir = o.next; }
    else { if (l.open) { best = o.dir > 0 ? l.len - o.s : o.s; stop = 60; } else for (i = 0; i < o.stops.length; i++) { d = ((o.stops[i][0] - o.s) % l.len + l.len) % l.len; if (d < best && d > 0) { best = d; stop = o.stops[i][1]; } }
      o.v = Math.min(o.v + (f.len > 60 ? 0.12 : 0.35) * dt, f.v, stop == null ? 1e9 : Math.sqrt(2 * (f.len > 60 ? 0.11 : 0.3) * Math.max(0, best)) + 0.06); var go = o.v * dt; o.s += go * o.dir; if (stop != null && best <= go + 0.02) { o.wait = stop; o.next = -o.dir; if (l.open) o.s = o.dir > 0 ? l.len : 0; else o.s = (o.s - go + best + 0.03) % l.len; } }
    on(l, o.s, _a); var h = f.len * 0.36; on(l, o.s + h, _b); var bx = _b.x, bz = _b.z; on(l, o.s - h, _b); var yaw = Math.atan2(bx - _b.x, bz - _b.z); o.x = _a.x; o.z = _a.z; if (o.yaw == null) o.yaw = yaw; o.yaw = M.wrap(o.yaw + M.wrap(yaw - o.yaw) * Math.min(1, dt * 0.5)); if (dt > 1) o.yaw = yaw;
  }
  function fleet() {
    var made = new Map(); FLEET.forEach(function (f, i) {
      var P = f.line; if (P === 'east') { var up = river(-5, 6250, 1900), dn = river(-70, 1900, 6250); P = up.concat(dn); f.stops = [[0, 40], [up.length - 1, 40]]; } if (P === 'tug') P = river(-215, 900, 6450).concat(river(-140, 6450, 900)); if (P.length < 3) return;
      var l = spline(P, !!f.both), g = made.get(f.make); if (!g) made.set(f.make, g = f.make()); var m = new T.Mesh(g.near, mat); m.name = 'ship ' + f.name; m.rotation.order = 'YXZ'; m.receiveShadow = true; root.add(m); X.tris += g.tris[1];
      var o = { f: f, l: l, g: g, m: m, name: f.name, s: f.at * l.len, v: f.v, dir: 1, next: -1, wait: 0, stops: (f.stops || []).map(function (s) { return [l.A[s[0] * l.per][2], s[1]]; }), x: 0, y: W.water, z: 0, yaw: null, box: null, wake: wake(f) }; root.add(o.wake); X.ships.push(o); sail(o, 1 / 60);
    });
  }
  // the water a ship leaves white: two arms from the bow and the churned lane behind, on one flat sheet
  var foam = null; function wake(f) {
    if (!foam) { var c = document.createElement('canvas'); c.width = 256; c.height = 1024; var g = c.getContext('2d'), im = g.createImageData(256, 1024), R = M.rng(77), x, y, i = 0, N = []; for (i = 0; i < 4096; i++) N.push(R()); var noise = function (u, v) { var a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, n = function (e, h) { return N[((e & 63) + (h & 63) * 64)]; }; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); return (n(a, b) * (1 - p) + n(a + 1, b) * p) * (1 - q) + (n(a, b + 1) * (1 - p) + n(a + 1, b + 1) * p) * q; };
      for (y = 0; y < 1024; y++) for (x = 0; x < 256; x++) { var u = Math.abs(x - 127.5) / 127.5, v = y / 1023, n = noise(x / 9, y / 13) * 0.42 + noise(x / 4, y / 5) * 0.33 + noise(x / 1.7, y / 2.1) * 0.25, arm = Math.exp(-Math.pow((u - 0.2 - v * 0.72) / (0.05 + v * 0.05), 2)) * Math.pow(1 - v, 1.3), lane = v > 0.18 ? Math.exp(-Math.pow(u / (0.16 + v * 0.12), 4)) * Math.pow(1 - v, 0.9) * M.clamp((v - 0.18) * 14, 0, 1) : 0, a = Math.max(arm * M.clamp((n - 0.38) * 3.2, 0, 1), lane * M.clamp((n - 0.44) * 2.8, 0, 1)); i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.min(255, a * 205); }
      g.putImageData(im, 0, 0); foam = new T.CanvasTexture(c); foam.anisotropy = 8; }
    var l = f.len * 3 + 40, w = f.wid * 5, p = new T.PlaneGeometry(w, l, 1, 1); p.rotateX(-PI / 2); p.rotateY(PI); p.translate(0, 0, f.len * 0.47 - l / 2); var m = new T.Mesh(p, new T.MeshLambertMaterial({ map: foam, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); m.renderOrder = 2; m.name = 'wake'; return m;
  }

  // ------------------------------------------------------------------ one step, one picture
  function box(o, len, wid, h, near) {   // something to bump into, while you are near
    if (near && !o.box) o.box = W.addBox({ x: o.x, z: o.z, y0: o.y - 1.5, y1: o.y + h, hx: wid / 2, hz: len / 2, yaw: o.yaw, mat: 'metal', dyn: true, kind: 'ship' }); else if (!near && o.box) { W.drop(o.box); o.box = null; } else if (o.box) W.shift(o.box, o.x, o.z, o.yaw, o.y - 1.5, o.y + h);
  }
  function move(dt) {
    X.t += dt; var i, o, f = RP.G.focus; for (i = 0; i < X.ships.length; i++) { o = X.ships[i]; sail(o, dt); box(o, o.f.len, o.f.wid, o.f.h, f && Math.hypot(o.x - f.x, o.z - f.z) < 260); } for (i = 0; i < X.cabins.length; i++) { hang(o = X.cabins[i], dt); box(o, 6.4, 3.8, 3, f && Math.hypot(o.x - f.x, o.z - f.z) < 120); } run(false);
  }
  X.at = function (i, x) { return { x: x, y: lineY(x) - 7.6, z: lineZ(i ? 1 : -1, x) }; };   // where cabin i hangs when it is at x
  X.skip = function (s) { for (; s > 0; s -= 0.5) move(0.5); };
  function put(o, far) { var c = RP.R.camera.position, d = Math.hypot(o.x - c.x, o.z - c.z), m = o.m; m.visible = d < 6500; m.geometry = d < far ? o.g.near : o.g.far; m.position.set(o.x, o.y, o.z); return d; }
  function init() {
    root = X.root = new T.Group(); root.name = 'transit'; RP.R.scene.add(root); material(); shapeCar = car(); cars = new T.InstancedMesh(shapeCar.near, mat, MOST); cars.name = 'subway'; cars.count = 0; cars.frustumCulled = false; cars.receiveShadow = true; cars.instanceMatrix.setUsage(T.DynamicDrawUsage); root.add(cars);
    heads = new T.InstancedMesh(lamps(1), mat, 8); tails = new T.InstancedMesh(lamps(-1), mat, 8); [heads, tails].forEach(function (m) { m.count = 0; m.frustumCulled = false; root.add(m); });
    var g = cabin(); [-1, 1].forEach(function (m, i) { var c = { name: 'tram', m: m, g: g, x: i ? A1 : A0, y: 0, z: 0, yaw: PI / 2, v: 0, was: 0, sway: 0, dir: i ? -1 : 1, wait: 20, box: null }, h = new T.Mesh(g.near, mat); h.rotation.order = 'YXZ'; h.name = 'tram'; root.add(h); X.cabins.push(c); c.mesh = h; hang(c, 1 / 60); });
    fleet(); X.t = 200;
  }
  function frame() {
    if (!root) return; run(true); var t = (RP.Sea && RP.Sea.t) || 0; X.ships.forEach(function (o, i) { var d = put(o, o.f.len > 60 ? 420 : 300), k = M.clamp(o.v / o.f.v, 0, 1); o.y = W.water; o.m.rotation.set(Math.sin(t * 0.5 + i) * 0.12 / o.f.len * 6, o.yaw, Math.sin(t * 0.7 + i * 2) * 0.012); var w = o.wake; w.visible = d < 3500 && k > 0.06; if (w.visible) { w.position.set(o.x, W.water + 0.16, o.z); w.rotation.y = o.yaw + (o.f.both && o.dir < 0 ? PI : 0); w.material.opacity = k * 0.85; } });
    X.cabins.forEach(function (c) { c.mesh.visible = true; var p = RP.R.camera.position, d = Math.hypot(c.x - p.x, c.z - p.z); c.mesh.visible = d < 3000; c.mesh.geometry = d < 260 ? c.g.near : c.g.far; c.mesh.position.set(c.x, c.y, c.z); c.mesh.rotation.set(c.sway, PI / 2, 0); });
  }
  L.before = (L.before || []).concat(tracks, tramway);
  RP.sys.add('transit', { order: 34, init: init, step: move, frame: frame });
})();
