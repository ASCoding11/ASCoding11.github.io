/*
 * Guns, melee weapons and throwables (RP.GunModels.build(id)), made in code. Every design is generic and invented: no real
 * maker's shapes, markings or logos.
 *
 * How they are made: stocks, grips and handguards are LOFTS (rounded sections joined along the gun, so wood and plastic
 * swell and taper as they do under a hand); receivers and slides are SLABS (a side outline with rounded corners and
 * bevelled edges); barrels, scopes and cans are TURNED. The vertex colours carry the finish: edges worn paler, vents and
 * bores black, bare steel lighter than the bluing.
 *
 * Contract: barrel along +Z, up +Y, +X the gun's LEFT (its right side, where the shells come out, is -X), the origin in the
 * middle of the right hand's grip; userData.muzzle, .gripL (left hand, long guns), .eject, .mag (the magazine, a group, for
 * reloads), .parts (what else moves, each a group about its own pivot: slide, drum, pump, brk (barrels that break open),
 * bolt, sight), .load (how it is loaded and where the hand goes for it: see LOAD in chars.js), .oneHand, .len. Three levels of
 * detail (GM.setFar): 0 in the hand (two to six meshes), 1 a few metres off and 2 far away (one mesh each, nothing moves).
 * GM.round(kind): a round in the fingers. GM.fit(gun, mods): a silencer, a sight, a foregrip, a longer magazine.
 */
(function () {
  'use strict';
  var T = THREE, D = Math.PI / 180, MM = 0.001;
  var GM = RP.GunModels = {};

  // ------------------------------------------------------------------ materials (shared)
  var MATS = null, WORN = { blued: 1.7, steel: 0.7, alu: 0.2, poly: 0.5, tan: 0.22, green: 0.3, wood: 0.15 };   // how much paler an edge is
  function noiseTex(seed, scale, mid) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), im = x.createImageData(128, 128);
    var s = seed;
    for (var i = 0; i < 128 * 128; i++) { s = (s * 16807) % 2147483647; var v = (mid || 150) + ((s % 1000) / 1000 - 0.5) * scale; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6); return t;
  }
  // oiled walnut, the grain along u: slow bands of dark and light, fine lines that wander, open pores. 40 x 20 cm of wood
  function woodTex() {
    var W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
    var P = 6.2832, lo = [44, 27, 17], hi = [124, 82, 52], i = 0;
    for (var v = 0; v < H; v++) for (var u = 0; u < W; u++, i += 4) {
      var a = u / W * P, b = v / H * P, w = b * 9 + 1.5 * Math.sin(a + 2 * b) + 0.8 * Math.sin(2 * a - 3 * b + 1) + 0.3 * Math.sin(5 * a + 4 * b);
      var band = 0.5 + 0.5 * Math.sin(w), line = Math.pow(0.5 + 0.5 * Math.sin(w * 5 + 0.8 * Math.sin(3 * a)), 2), fine = 0.5 + 0.5 * Math.sin(w * 13 + 1.7 * Math.sin(4 * a + b)), wide = 0.5 + 0.5 * Math.sin(b * 2 + 1.2 * Math.sin(a) + 0.7);
      var pore = Math.sin(v * 12.9898 + Math.floor(u / 11 + 7 * Math.sin(v * 78.2)) * 37.7) * 43758.55; pore = pore - Math.floor(pore) > 0.94 ? 0.74 : 1;
      var k = (0.3 + 0.2 * band + 0.2 * wide + 0.14 * fine - 0.2 * line) * pore; k = k < 0 ? 0 : k > 1 ? 1 : k;
      d[i] = lo[0] + (hi[0] - lo[0]) * k; d[i + 1] = lo[1] + (hi[1] - lo[1]) * k; d[i + 2] = lo[2] + (hi[2] - lo[2]) * k; d[i + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.5, 5); t.anisotropy = 4; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t;
  }
  function mats() {
    if (MATS) return MATS;
    // the roughness maps multiply the roughness by about 0.8-1 (a little wear). Gun metal stays fairly rough: glossier, the
    // flat side of a receiver caught the sun like a mirror for a frame at some angles, so a slung rifle flashed white as
    // the player turned. The names stay (the Locker's finishes find metal and furniture by them)
    var rn = noiseTex(7, 44, 228), rp = noiseTex(11, 36, 232);
    function std(name, hex, r, m, o) { var mm = new T.MeshStandardMaterial(Object.assign({ color: RP.col(hex), roughness: r, metalness: m, vertexColors: true }, o || {})); mm.name = 'gun-' + name; return mm; }
    MATS = {
      blued: std('#24272b', '#33373d', 0.62, 0.75, { roughnessMap: rn }), steel: std('#3a3d41', '#6b7076', 0.56, 0.8, { roughnessMap: rn }),
      poly: std('#1b1c1e', '#25272a', 0.84, 0.03, { roughnessMap: rp }), tan: std('#6e6049', '#7d6d52', 0.86, 0.03, { roughnessMap: rp }),
      green: std('#3b4334', '#48523d', 0.84, 0.05, { roughnessMap: rp }), wood: std('wood', '#ffffff', 0.5, 0, { map: woodTex() }),
      glass: std('#10151c', '#10151c', 0.05, 0.2, { emissive: RP.col('#0c1a14') }), red: std('#7d2219', '#7d2219', 0.5, 0.1), alu: std('#a6abb0', '#a6abb0', 0.32, 0.9),
      blade: std('#c3c7cb', '#c3c7cb', 0.2, 1), rubber: std('#151515', '#151515', 0.95, 0), grip: std('#2d2017', '#2d2017', 0.9, 0), yellow: std('#b59a3a', '#b59a3a', 0.5, 0.2), brass: std('#b08a3e', '#b08a3e', 0.3, 0.9)
    };
    return MATS;
  }

  // ------------------------------------------------------------------ shapes. Sizes in millimetres, turns in degrees
  var L = 0;                       // the level of detail being made: 0 in the hand, 1 a few metres off, 2 far away
  var LEAST = [0, 24, 60];         // a part smaller than this is left out at each level
  // every shape ends here: turned and moved (o.rx, o.ry, o.rz, o.at), left out where it is too small to see (o.fine: only
  // made in the hand), its tone noted (o.k: 1 the material's own colour, 0 black, 2 twice as light)
  function fin(g, o) {
    o = o || {}; if (L && o.fine) return null;
    if (g.index) g = g.toNonIndexed();
    if (o.rx) g.rotateX(o.rx * D); if (o.ry) g.rotateY(o.ry * D); if (o.rz) g.rotateZ(o.rz * D);
    if (o.at) g.translate(o.at[0] * MM, o.at[1] * MM, o.at[2] * MM);
    g.computeBoundingBox(); var b = g.boundingBox;
    if (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < LEAST[L] * MM) return null;
    g.tone = o.k == null ? 1 : o.k; return g;
  }
  function raw(P, N, U) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    return g;
  }

  // A rounded bar along z. rows: [z, bottom, top, half its width, how square (2 an ellipse, 4 a rounded box), how much
  // narrower its top is than its bottom]; the line between the rows is curved, two rows less than 1 mm apart make an edge
  function loft(rows, o) {
    o = o || {};
    var S = rows.map(function (r) { return [r[0], r[1], r[2], r[3], r[4] || 3, r[5] || 0]; }).sort(function (a, b) { return a[0] - b[0]; });
    if (L > 1) S = S.filter(function (r, i) { return i % (S.length > 9 ? 4 : 3) === 0 || i === S.length - 1; });
    var n = [o.n || 16, 8, 4][L], sub = L ? 1 : o.sub || 3, m = S.length, R = [], i, j, k, f, fat = L > 1 ? 1.14 : 1;
    function edge(i) { return i < 0 || i >= m - 1 || S[i + 1][0] - S[i][0] < 1; }
    function slope(i, f) {   // never past the rows on either side
      var a = edge(i - 1) ? null : (S[i][f] - S[i - 1][f]) / (S[i][0] - S[i - 1][0]), b = edge(i) ? null : (S[i + 1][f] - S[i][f]) / (S[i + 1][0] - S[i][0]);
      return a == null ? b || 0 : b == null ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b);
    }
    for (i = 0; i < m; i++) {
      R.push({ r: S[i], a: edge(i - 1), b: edge(i) }); if (edge(i)) continue;
      var dz = S[i + 1][0] - S[i][0];
      for (j = 1; j < sub; j++) {
        var t = j / sub, q = [S[i][0] + dz * t], t2 = t * t, t3 = t2 * t;
        for (f = 1; f < 6; f++) q.push((2 * t3 - 3 * t2 + 1) * S[i][f] + (t3 - 2 * t2 + t) * dz * slope(i, f) + (3 * t2 - 2 * t3) * S[i + 1][f] + (t3 - t2) * dz * slope(i + 1, f));
        R.push({ r: q });
      }
    }
    var pts = R.map(function (e) {
      var r = e.r, out = [], h = (r[2] - r[1]) / 2, y = (r[1] + r[2]) / 2, x2 = 2 / r[4];
      for (var k = 0; k < n; k++) {
        var a = (k + 0.5) / n * 6.283185, c = Math.cos(a), s = Math.sin(a), ty = Math.sign(s) * Math.pow(Math.abs(s), x2) * fat;
        out.push([Math.sign(c) * Math.pow(Math.abs(c), x2) * fat * r[3] * (1 - r[5] * ty), y + ty * h, r[0]]);
      }
      return out;
    });
    var P = [], N = [], U = [], girth = 0, nr = [];
    pts.forEach(function (ring) { var g = 0; ring.forEach(function (p, k) { var q = ring[(k + 1) % n]; g += Math.hypot(p[0] - q[0], p[1] - q[1]); }); girth = Math.max(girth, g); });
    var A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
    for (i = 0; i < R.length; i++) {
      nr.push([]);
      for (k = 0; k < n; k++) {
        var p0 = pts[i][(k + n - 1) % n], p1 = pts[i][(k + 1) % n], b0 = R[i].a || !i ? pts[i][k] : pts[i - 1][k], b1 = R[i].b || i === R.length - 1 ? pts[i][k] : pts[i + 1][k];
        A.set(p1[0] - p0[0], p1[1] - p0[1], 0); B.set(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]); if (B.lengthSq() < 1e-6) B.set(0, 0, 1);
        nr[i].push(C.crossVectors(A, B).normalize().toArray());
      }
    }
    function put(i, k, kk) { var p = pts[i][k % n], q = nr[i][k % n]; P.push(p[0] * MM, p[1] * MM, p[2] * MM); N.push(q[0], q[1], q[2]); U.push(p[2] * MM, kk / n * girth * MM); }
    for (i = 0; i < R.length - 1; i++) for (k = 0; k < n; k++) { put(i, k, k); put(i, k + 1, k + 1); put(i + 1, k + 1, k + 1); put(i, k, k); put(i + 1, k + 1, k + 1); put(i + 1, k, k); }
    [0, R.length - 1].forEach(function (i, e) {
      for (k = 1; k < n - 1; k++) (e ? [0, k, k + 1] : [0, k + 1, k]).forEach(function (j) { var p = pts[i][j]; P.push(p[0] * MM, p[1] * MM, p[2] * MM); N.push(0, 0, e ? 1 : -1); U.push(p[1] * MM, p[0] * MM); });
    });
    return fin(raw(P, N, U), o);
  }

  // A flat part seen from the side: its outline [z, y, how round that corner is], w thick, centred on o.x, its edges bevelled
  // (o.b), o.holes: outlines cut out of it
  function outline(sh, pts) {
    var n = pts.length;
    for (var i = 0; i < n; i++) {
      var p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = L > 1 ? 0 : p[2] || 0;
      var la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ra = Math.min(r, la * 0.48), rb = Math.min(r, lb * 0.48);
      var s = [p[0] + (a[0] - p[0]) / la * ra, p[1] + (a[1] - p[1]) / la * ra], e = [p[0] + (b[0] - p[0]) / lb * rb, p[1] + (b[1] - p[1]) / lb * rb];
      if (i) sh.lineTo(s[0] * MM, s[1] * MM); else sh.moveTo(s[0] * MM, s[1] * MM);
      if (r) sh.quadraticCurveTo(p[0] * MM, p[1] * MM, e[0] * MM, e[1] * MM);
    }
    sh.closePath(); return sh;
  }
  function slab(pts, w, o) {
    o = o || {}; var b = L ? 0 : (o.b == null ? Math.min(2, w * 0.18) : o.b) * MM, sh = outline(new T.Shape(), pts); w *= MM;
    if (L < 2) (o.holes || []).forEach(function (h) { sh.holes.push(outline(new T.Path(), h)); });
    var g = new T.ExtrudeGeometry(sh, { depth: Math.max(1e-4, w - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: L ? 1 : 3 });
    if (g.index) g = g.toNonIndexed();
    g.rotateY(-Math.PI / 2); g.translate((w - 2 * b) / 2 + (o.x || 0) * MM, 0, 0);
    var N = g.attributes.normal, e = g.edge = new Float32Array(N.count);
    for (var i = 0; i < N.count; i++) { var x = Math.abs(N.getX(i)); e[i] = x > 0.15 && x < 0.95 ? 1 : 0; }
    return fin(g, o);
  }
  // a turned part along the barrel: its outline [z, radius] from back to front (then back again, for a bore), y its axis
  function turn(P, y, o) {
    o = o || {}; var n = [o.n || 14, 8, 5][L], i, k;
    if (L) { P = P.filter(function (p, i) { return !i || P[i][0] >= P[i - 1][0]; }); P = P.concat([[P[P.length - 1][0], 0]]); }
    if (L > 1) P = P.filter(function (p, i) { return !i || i > P.length - 3 || Math.abs(p[0] - P[i - 1][0]) + 2 * Math.abs(p[1] - P[i - 1][1]) > 14; });
    var F = [], pos = [], nor = [], uv = [];
    for (i = 0; i < P.length - 1; i++) { var dz = P[i + 1][0] - P[i][0], dr = P[i + 1][1] - P[i][1], l = Math.hypot(dz, dr) || 1; F.push([dz / l, -dr / l]); }
    function norm(i, j) { var a = F[i], b = F[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.8) return a; var x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
    for (i = 0; i < F.length; i++) {
      if (P[i][0] === P[i + 1][0] && P[i][1] === P[i + 1][1]) continue;
      var a = norm(i, i - 1), b = norm(i, i + 1);
      for (k = 0; k < n; k++) {
        var v = [[P[i], a, k], [P[i], a, k + 1], [P[i + 1], b, k + 1], [P[i + 1], b, k]];
        [0, 1, 2, 0, 2, 3].forEach(function (q) {
          var p = v[q][0], m = v[q][1], w = v[q][2] / n * 6.283185, c = Math.cos(w), s = Math.sin(w);
          pos.push(p[1] * c * MM, (y + p[1] * s) * MM, p[0] * MM); nor.push(m[0] * c, m[0] * s, m[1]); uv.push(p[0] * MM, v[q][2] / n * 0.1);
        });
      }
    }
    if (o.x) o = Object.assign({}, o, { at: [o.x, 0, 0] });
    return fin(raw(pos, nor, uv), o);
  }
  function rod(r, z0, z1, y, o) { return turn([[z0, 0], [z0, r], [z1, (o && o.r2) || r], [z1, 0]], y, o); }
  function pin(r, x0, x1, y, z, o) { return turn([[x0, 0], [x0, r], [x1, r], [x1, 0]], 0, Object.assign({ n: 10 }, o, { ry: 90, at: [0, y, z] })); }
  function post(r, y0, y1, x, z, o) { return turn([[y0, 0], [y0, r], [y1, (o && o.r2) || r], [y1, 0]], 0, Object.assign({ n: 10 }, o, { rx: -90, at: [x, 0, z] })); }
  function ball(r, x, y, z, o) { return fin(new T.SphereGeometry(r * MM, L ? 6 : 10, L ? 4 : 7), Object.assign({}, o, { at: [x, y, z] })); }
  // a box with its edges cut (o.c), its middle at x, y, z
  function block(w, h, d, x, y, z, o) {
    o = o || {}; var H = [w / 2, h / 2, d / 2], c = L ? 0 : o.c == null ? Math.min(1.4, Math.min(w, h, d) * 0.22) : o.c, P = [], N = [], E = [];
    if (!c) { var g0 = new T.BoxGeometry(w * MM, h * MM, d * MM); return fin(g0, Object.assign({}, o, { at: [x, y, z] })); }
    function tri(a, b, d, n, e) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      var f = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
      (f > 0 ? [a, b, d] : [a, d, b]).forEach(function (p) { P.push(p[0] * MM, p[1] * MM, p[2] * MM); N.push(n[0], n[1], n[2]); E.push(e); });
    }
    function quad(a, b, c2, d, n, e) { tri(a, b, c2, n, e); tri(a, c2, d, n, e); }
    function at(i, vi, j, vj, k, vk) { var p = [0, 0, 0]; p[i] = vi; p[j] = vj; p[k] = vk; return p; }
    for (var i = 0; i < 3; i++) {
      var j = (i + 1) % 3, k = (i + 2) % 3, a = H[i], b = H[j], e = H[k];
      [-1, 1].forEach(function (s) {
        quad(at(i, s * a, j, b - c, k, e - c), at(i, s * a, j, c - b, k, e - c), at(i, s * a, j, c - b, k, c - e), at(i, s * a, j, b - c, k, c - e), at(i, s, j, 0, k, 0), 0);
        [-1, 1].forEach(function (t) { quad(at(i, s * a, j, t * (b - c), k, e - c), at(i, s * (a - c), j, t * b, k, e - c), at(i, s * (a - c), j, t * b, k, c - e), at(i, s * a, j, t * (b - c), k, c - e), at(i, s * 0.7071, j, t * 0.7071, k, 0), 1); });
      });
    }
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { [-1, 1].forEach(function (sz) { tri([sx * H[0], sy * (H[1] - c), sz * (H[2] - c)], [sx * (H[0] - c), sy * H[1], sz * (H[2] - c)], [sx * (H[0] - c), sy * (H[1] - c), sz * H[2]], [sx * 0.577, sy * 0.577, sz * 0.577], 1); }); }); });
    var U = []; for (i = 0; i < P.length; i += 3) U.push(P[i + 2], P[i + 1]);
    var g = raw(P, N, U); g.edge = new Float32Array(E); return fin(g, Object.assign({}, o, { at: [x, y, z] }));
  }
  function hole(w, h, d, x, y, z, o) { return L > 1 || (L && Math.max(w, h, d) < 40) ? null : block(w, h, d, x, y, z, Object.assign({ c: 0, k: 0.03 }, o)); }   // a vent, a port, a bore: a black patch on the skin
  function both(f) { return [f(1), f(-1)]; }                 // the same on either side
  // the same on both sides of a loft (its rows), let into its skin at height y
  function vents(rows, y, z, h, d, o) {
    var i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
    var a = rows[i], b = rows[i + 1], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), q = [1, 2, 3, 4].map(function (f) { return a[f] + (b[f] - a[f]) * t; });
    var u = Math.min(1, Math.abs((y - (q[0] + q[1]) / 2) / ((q[1] - q[0]) / 2))), x = q[2] * Math.pow(1 - Math.pow(u, q[3]), 1 / q[3]);
    return both(function (s) { return hole(2.4, h, d, s * (x - 0.6), y, z, o); });
  }
  // a bent rod through points [x, y, z]
  function wire(P, r, o) {
    var c = new T.CatmullRomCurve3(P.map(function (p) { return new T.Vector3(p[0] * MM, p[1] * MM, p[2] * MM); }), false, 'centripetal');
    return fin(new T.TubeGeometry(c, (P.length - 1) * [6, 2, 1][L], r * MM, [7, 4, 3][L], false), o);
  }
  // a bent strip: a line [z, y] seen from the side, t thick, w wide (trigger guards, triggers, levers)
  function band(P, t, w, o) {
    var c = new T.CatmullRomCurve3(P.map(function (p) { return new T.Vector3(p[0], p[1], 0); }), false, 'centripetal'), q = c.getPoints((P.length - 1) * [5, 2, 1][L]), a = [], b = [];
    q.forEach(function (p, i) { var u = q[Math.max(0, i - 1)], v = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(v.x - u.x, v.y - u.y) || 1, x = -(v.y - u.y) / l * t / 2, y = (v.x - u.x) / l * t / 2; a.push([p.x + x, p.y + y]); b.unshift([p.x - x, p.y - y]); });
    return slab(a.concat(b), w, Object.assign({ b: 0.7 }, o));
  }

  // ------------------------------------------------------------------ parts the guns share
  // a rail for sights along the top: a strip cut across every centimetre
  function rail(z0, z1, y, w) {
    if (L) return [block(w || 21, 7, z1 - z0, 0, y + 3.5, (z0 + z1) / 2)];
    var out = [block((w || 21) - 4, 5, z1 - z0, 0, y + 2.5, (z0 + z1) / 2, { c: 0 })];
    for (var z = z0 + 3; z < z1 - 2; z += 10) out.push(block(w || 21, 4, 5.4, 0, y + 6, z, { c: 0 }));
    return out;
  }
  function guard(z0, z1, y, deep) {                           // the trigger and the guard round it
    return [band([[z0, y + 2], [z0 + 1, y - deep * 0.7], [z0 + 9, y - deep], [z1 - 15, y - deep - 1], [z1 - 3, y - deep * 0.62], [z1, y + 2]], 3, 9), band([[z0 + 21, y + 3], [z0 + 18, y - 7], [z0 + 24, y - deep + 6]], 3.6, 6, { k: 1.6, fine: true })];
  }
  // a raked pistol grip through the origin, its top at y: a swell for the palm, two soft finger grooves down its front
  function grip(y, rake) {
    var s = -y / Math.cos(rake * D) - 6;
    return loft([[s, -24, 28, 14, 3.4], [-4, -22.5, 21.5, 14.8, 2.8], [10, -23, 22.5, 15.4, 2.6], [22, -24, 19.8, 15.8, 2.6], [36, -25, 21.6, 16, 2.6], [50, -26, 19.6, 16, 2.6], [64, -28, 20.6, 16.2, 2.6], [77, -30, 19.4, 16, 2.7], [80, -28.5, 18, 14.6, 2.7]], { rx: 90 + rake, n: 14, sub: 2 });
  }
  // a box magazine, its top at y, bending forward as it goes down; ribs, a floor plate
  function mag(y, z, len, deep, bend, w) {
    function at(t, u) { var q = bend * Math.pow(t, 1.5), a = bend * 0.35 * t / len; return [z + (u - 0.5) * deep + q * (0.85 + 0.15 * u), y - len * t + (u - 0.5) * deep * a * 2]; }
    function strip(u0, u1, t0, t1, n) { var a = [], b = []; for (var i = 0; i <= n; i++) { var t = t0 + (t1 - t0) * i / n; a.push(at(t, u1)); b.unshift(at(t, u0)); } return a.concat(b); }
    var n = bend > 12 ? [7, 3, 2][L] : 1, out = [slab(strip(0, 1, 0, 0.98, n), w, { b: 2.2 }), slab(strip(-0.05, 1.07, 0.955, 1.01, 1).map(function (p) { return [p[0], p[1], 2]; }), w + 4, { b: 1.4, k: 1.25 })];
    if (!L) [0.26, 0.6].forEach(function (u) { out.push(slab(strip(u - 0.07, u + 0.07, 0.24, 0.9, n), w + 3, { b: 1.3, k: 1.1 })); });
    return out;
  }
  // a scope from z0 to z1 on rings: [metal parts, glass parts]
  function scope(z0, z1, y, r, base) {
    var e = r * 1.32, f = r * 1.6, zm = z0 + (z1 - z0) * 0.46, m = [turn([[z0 + 9, 0], [z0 + 9, e - 3.5], [z0, e - 2.5], [z0, e], [z0 + 6, e + 1], [z0 + 50, e + 1], [z0 + 51, e - 0.5], [z0 + 58, e - 0.5], [z0 + 82, r], [z1 - 96, r], [z1 - 58, f - 1], [z1 - 8, f - 1], [z1 - 7, f + 0.5], [z1, f + 0.5], [z1, f - 2], [z1 - 12, f - 3], [z1 - 12, 0]], y, { n: 18 })];
    m.push(rod(r + 4.5, zm - 17, zm + 17, y, { n: 14 }), post(9.5, y + r, y + r + 15, 0, zm, { n: 12 }), pin(9.5, -r - 15, -r, y, zm, { n: 12 }), pin(8, r, r + 11, y, zm, { n: 12 }));
    [z0 + 94, z1 - 108].forEach(function (z) { m.push(rod(r + 3, z - 8, z + 8, y, { n: 12 }), block(17, y - base - 2, 15, 0, base + (y - base) / 2 - 2, z)); });
    return [m, [rod(e - 3.6, z0 + 7, z0 + 9.5, y, { n: 14 }), rod(f - 3, z1 - 12.5, z1 - 10, y, { n: 14 })]];
  }
  // the butt of a sporting stock with a grip for the hand (wood): comb, heel, toe; its pad and the pale line before it
  function sport(drop) {
    return loft([[26, 10, 58, 13.5, 3.4], [17, -5, 55, 15.2, 2.8], [8, -32, 51, 16, 2.5], [0, -54, 46.5, 16.4, 2.4], [-12, -69, 41, 16.6, 2.3], [-26, -74, 36.5, 16.4, 2.3], [-36, -68, 34.5, 16, 2.3], [-43, -52, 34, 15.6, 2.3], [-53, -36, 34.5, 15.8, 2.3], [-72, -27, 37, 16.8, 2.4],
      [-104, -27, 42, 19, 2.5, 0.05], [-150, -34, 44, 20.6, 2.6, 0.12], [-240, -52 - drop * 0.6, 42 - drop * 0.4, 21.6, 2.7, 0.14], [-330, -69 - drop, 39 - drop, 22, 2.8, 0.12], [-370, -77 - drop, 37.5 - drop, 22, 2.9, 0.1]], { n: 18, sub: 3 });
  }
  function pad(z, b, t, h, deep) { return [loft([[z, b - 1, t + 1, h + 0.4, 2.9, 0.1], [z - deep + 5, b - 2, t, h + 0.2, 2.9, 0.1], [z - deep, b + 4, t - 6, h - 4, 2.8, 0.1]], { n: 16, sub: 2, k: 0.7 }), loft([[z + 0.4, b - 1.4, t + 1.4, h + 0.7, 2.9, 0.1], [z + 2.6, b - 1.4, t + 1.4, h + 0.7, 2.9, 0.1]], { n: 16, sub: 1, k: 5, fine: true })]; }

  // ------------------------------------------------------------------ the guns: p parts by material, mag the magazine's parts, o its points
  var B = {};
  // compact pistol: a steel slide with rounded shoulders, cut grips front and rear, on a polymer frame
  B.corsa = function () {
    var s = [], p = [], i;
    s.push(slab([[-42, 30, 2], [-45, 47, 4], [-39, 58.5, 4], [148, 58.5, 3], [157, 50, 5], [157, 34, 3], [150, 30, 2]], 26, { b: 4 }));
    for (i = 0; i < 6; i++) s.push(both(function (x) { return hole(1, 20, 2.2, x * 12.8, 43, -34 + i * 5.4, { rx: -9, fine: true, k: 0.25 }); }));
    for (i = 0; i < 4; i++) s.push(both(function (x) { return hole(1, 14, 2.2, x * 12.8, 45, 118 + i * 5.4, { rx: -9, fine: true, k: 0.25 }); }));
    s.push(hole(17, 12, 34, -5.2, 53, 50, { fine: true, c: 2 }), block(17, 10.6, 28, -5.6, 53.9, 49, { k: 2.2, c: 2.4, fine: true }));   // the port, the breech in it
    s.push(turn([[150, 0], [150, 7], [161, 7], [161, 4.6], [146, 4.6]], 45, { k: 1.8, n: 12 }), rod(4.6, 153, 154, 45, { k: 0.02, fine: true }));
    s.push(block(4, 6, 9, 0, 61, 145), block(19, 7, 8, 0, 61.5, -33), hole(5, 5, 9, 0, 63.5, -33, { fine: true }), ball(1.3, 0, 62, 140.4, { k: 12, fine: true }), both(function (x) { return ball(1.2, x * 5.6, 62, -37.2, { k: 12, fine: true }); }));
    // the frame: a tail over the hand, a grooved cover under the barrel, the guard in one with it
    p.push(slab([[-45, 30, 1], [-51, 27.5, 3], [-46, 18, 8], [-38, 6, 6], [26, 6, 8], [31, 14, 6], [60, 15, 4], [146, 15, 3], [148, 30, 1]], 25, { b: 3 }));
    p.push(loft([[-26, -25, 27, 12.6, 3.4], [-6, -23, 23, 14, 3], [18, -24, 22.5, 15.2, 2.7], [36, -26, 20.6, 15.6, 2.7], [52, -26.5, 22, 15.6, 2.7], [70, -27, 20.4, 15.4, 2.8], [84, -28, 22, 15.2, 3], [87, -27, 21, 14.2, 3]], { rx: 106, n: 14, sub: 2 }));
    for (i = 0; i < 7; i++) p.push(both(function (x) { return hole(1.2, 1.6, 30, x * 15.4, -20 - i * 7.4, -6 - i * 2.1, { rx: 0, fine: true, k: 0.45 }); }));
    p.push(band([[25, 10], [26, -8], [34, -15], [54, -15], [63, -7], [66, 16]], 3.4, 11), band([[42, 14], [39, 3], [44, -8]], 3.8, 6, { k: 1.8, fine: true }));
    for (i = 0; i < 3; i++) p.push(hole(21, 2, 5, 0, 14.6, 88 + i * 16, { fine: true }));
    p.push(both(function (x) { return block(2, 4.4, 24, x * 12.6, 25.4, 18, { k: 2.2, fine: true }); }), pin(3, -13, 13, 23, 50, { k: 1.8, fine: true }));   // slide stop, take-down pin
    var m = [loft([[-18, -20, 16, 9.4, 5], [86, -21, 16, 9.4, 5]], { rx: 106, n: 12, sub: 1, k: 1.4 }), loft([[87.4, -28, 21, 14.2, 3.4], [88.4, -30, 24, 15, 3.4], [94, -31, 25, 15, 3.4], [96, -29, 23, 13.6, 3.4]], { rx: 106, n: 14, sub: 1, k: 0.8 })];
    return { p: { poly: p }, sub: { slide: { p: { blued: s } } }, mag: { blued: m }, o: { muzzle: [0, 45, 162], eject: [-16, 56, 52], oneHand: true, len: 0.2 }, load: { how: 'pistol', take: [0, -118, -34], act: [2, 58, -22], pull: [0, 0, -27], hold: 'over' } };
  };
  // big revolver: fluted cylinder in a solid frame, a rib and a full lug along the barrel, a round walnut grip
  B.bastion = function () {
    var s = [], w = [], d = [], i;
    s.push(slab([[-32, 12, 6], [-42, 34, 8], [-38, 56, 8], [-24, 66, 6], [54, 66, 2], [56, 15, 3], [14, 11, 6]], 21, { b: L ? 3.5 : 2.6, holes: L ? null : [[[-11.5, 18.5, 2], [-11.5, 61, 2], [39.5, 61, 2], [39.5, 18.5, 2]]] }));
    if (L) d.push(rod(21, -9, 36, 40)); else {
      // the cylinder: six flutes and six chambers
      var cs = new T.Shape(), n = 60; for (i = 0; i <= n; i++) { var a = i / n * 6.283185, r = (21.8 - 4.4 * Math.pow(Math.max(0, Math.cos(a * 6)), 5)) * MM; if (i) cs.lineTo(Math.cos(a) * r, Math.sin(a) * r); else cs.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      d.push(fin(new T.ExtrudeGeometry(cs, { depth: 0.027, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelOffset: -0.0012, bevelSegments: 1 }), { at: [0, 40, 8], k: 1.35 }), rod(21.8, -9, 9, 40, { n: 30, k: 1.35 }));
      for (i = 0; i < 6; i++) { var b = (i + 0.5) / 6 * 6.283185; [36.8, -9.6].forEach(function (z) { d.push(rod(4.6, z, z + 0.6, 40 + Math.sin(b) * 14, { x: Math.cos(b) * 14, n: 8, k: 0.02 })); }); }
      d.push(rod(3, 37, 74, 40, { n: 8, k: 1.4 }), block(6, 25, 4, 4, 30, 39, { k: 1.1 }));                                     // the rod that clears it, the arm it swings on
    }
    s.push(loft([[50, 21, 64, 9, 3.6], [64, 21, 64, 9.2, 3.2], [186, 26, 64, 8.8, 3], [198, 31, 63, 8.4, 2.8], [203, 37, 61, 7.2, 2.6]], { n: 18, sub: 2 }), slab([[46, 58, 1], [46, 69.5, 1], [190, 70, 3], [197, 60, 2]], 8, { b: 1 }));
    for (i = 0; i < 4; i++) s.push(hole(9, 3.6, 20, 0, 64, 76 + i * 30, { fine: true }));                                       // the vented rib
    s.push(rod(8.2, 203, 203.6, 50, { n: 14, k: 1.6 }), rod(5.6, 203.4, 204, 50, { n: 12, k: 0.02 }), slab([[168, 69], [192, 80, 2], [196, 69]], 4), slab([[-30, 65], [-32, 74, 1], [-22, 74, 1], [-14, 65]], 18, { b: 0.8 }));
    s.push(slab([[-26, 50, 2], [-38, 56, 6], [-50, 60, 3], [-53, 66, 2], [-44, 72, 5], [-36, 74, 2], [-26, 66, 2]], 8, { b: 1.6, k: 1.3 }));     // the hammer
    s.push.apply(s, guard(8, 62, 14, 25));
    w.push(loft([[-26, -21, 22, 11.5, 3], [-10, -20, 21, 13.4, 2.6], [8, -21, 17, 15, 2.4], [28, -22, 14.5, 16, 2.3], [48, -24, 15.5, 16.8, 2.3], [68, -28, 18, 17.8, 2.4], [82, -30, 19.5, 18, 2.5], [88, -26, 16, 15, 2.5]], { rx: 110, n: 16, sub: 3 }));
    w.push(pin(4.2, -16.4, 16.4, -20, -8, { k: 1.8, n: 12, fine: true }));
    return { p: { steel: s, wood: w }, sub: { drum: { at: [9, 20, 14], p: { steel: d } } }, o: { muzzle: [0, 50, 204], eject: [-20, 50, 10], oneHand: true, len: 0.26 }, load: { how: 'drum', act: [30, 38, 14], round: 'loader', seat: [0, 40, -9], port: [0, 40, -30] } };
  };
  // compact SMG: a tube of a receiver, a slotted jacket round the barrel, a long curved magazine, a wire stock
  B.vespa = function () {
    var s = [], p = [], i, q;
    s.push(turn([[-76, 0], [-76, 9], [-72, 11], [-66, 11], [-65, 19], [-60, 21.5], [202, 21.5], [204, 19.5]], 42, { n: 20 }));
    s.push(turn([[202, 17], [208, 17.5], [250, 17.5], [254, 15.5], [254, 9]], 42, { n: 16 }), turn([[250, 0], [250, 8], [284, 8], [285, 11], [298, 11], [300, 9.5], [300, 5], [284, 5]], 42, { n: 12, k: 1.3 }), rod(5, 291, 292, 42, { k: 0.02, fine: true }));
    for (i = 0; i < 3; i++) for (q = 0; q < 8; q++) s.push(hole(5.5, 1, 8, Math.sin(q * Math.PI / 4) * 17.3, 42 + Math.cos(q * Math.PI / 4) * 17.3, 216 + i * 13, { rz: -q * 45, fine: true }));
    for (i = 0; i < 2; i++) s.push(turn([[i ? 184 : 30, 21], [i ? 184 : 30, 22.6], [i ? 189 : 35, 22.6], [i ? 189 : 35, 21]], 42, { n: 20, fine: true, k: 1.2 }));   // rolled bands
    s.push(hole(2, 15, 46, -20.6, 47, 66, { k: 0.02 }), block(3, 11, 40, -20.2, 47, 66, { k: 2.4, fine: true }));                                                      // the port and the bolt
    s.push(hole(2, 5, 82, 20.8, 50, 142, { k: 0.02, fine: true }), pin(4, 18, 36, 50, 158), pin(6.5, 32, 46, 50, 158, { k: 1.3 }));                                         // the cocking handle in its slot
    s.push.apply(s, rail(-26, 84, 62, 18));
    s.push(slab([[222, 58], [226, 82, 2], [236, 82, 2], [240, 58]], 5), wire([[-7, 70, 231], [-10, 80, 231], [-7, 89, 231], [0, 92, 231], [7, 89, 231], [10, 80, 231], [7, 70, 231]], 1.7, { fine: true }), block(20, 14, 9, 0, 68, -44), hole(5, 7, 10, 0, 73, -44, { fine: true }));
    // the stock, unfolded: two rods from the hinge back to the shoulder plate
    s.push(pin(9, -19, 19, 24, -62, { n: 12 }));
    [1, -1].forEach(function (x) { s.push(wire([[x * 16, 24, -62], [x * 17, 22, -84], [x * 17, 1, -304]], 3.8)); });
    s.push(slab([[-300, 44, 3], [-309, 42, 3], [-314, 0, 6], [-311, -46, 3], [-303, -48, 3], [-306, 0, 6]], 34, { b: 1.6 }), pin(3.4, -17, 17, 8, -230, { n: 8 }));
    // the housing under it, with the magazine's well; the grip; a short fore-end
    p.push(slab([[-60, 26, 1], [-64, 10, 7], [-28, 3, 5], [76, 3, 3], [80, -20, 3], [122, -22, 3], [126, 10, 4], [128, 26, 1]], 29, { b: 2.5 }), slab([[78, -17, 1], [79, -25, 2], [124, -27, 2], [124, -19, 1]], 33, { b: 1.4 }), grip(4, 18));
    p.push(loft([[128, 2, 30, 19, 3], [134, -6, 32, 22.5, 3], [160, -8, 33, 23.5, 2.8], [196, -6, 32, 23, 2.8], [206, 2, 30, 19, 2.8]], { sub: 2 }));
    p.push.apply(p, guard(23, 77, 4, 23));
    return { p: { blued: s, poly: p }, mag: { blued: mag(0, 101, 176, 33, 34, 21) }, o: { muzzle: [0, 42, 300], gripL: [0, 5, 165], eject: [-26, 48, 66], len: 0.6 }, load: { how: 'mag', take: [0, -128, 116], act: [40, 50, 158], pull: [0, 0, -66], hold: 'side' } };
  };
  // carbine: two-part receiver, a long vented handguard under a full rail, a red dot sight, a sliding butt
  B.tern = function () {
    var s = [], p = [], g = [], i, z;
    s.push(slab([[-88, 28, 1], [-93, 38, 5], [-90, 60, 6], [-78, 64, 2], [178, 64, 1], [178, 28, 1]], 32, { b: 3 }));
    s.push(slab([[-90, 27, 1], [-97, 16, 8], [-86, 5, 6], [-28, 3, 4], [80, 3, 4], [84, -19, 2], [156, -23, 2], [161, 10, 5], [160, 27, 1]], 35, { b: 2.4, k: 0.85 }), slab([[81, -15, 1], [82, -24, 2], [159, -28, 2], [159, -19, 1]], 39, { b: 1.4, k: 0.85 }));
    s.push(hole(3, 18, 62, -15.4, 46, 66, { k: 0.02 }), block(4, 13, 54, -15.2, 46.5, 66, { k: 1.7, c: 2, fine: true }), slab([[34, 36, 1], [34, 28, 2], [98, 28, 2], [98, 36, 1]], 2.4, { x: -17.4, fine: true }));    // the port, the bolt carrier in it, the cover hanging open
    s.push(slab([[14, 38, 1], [14, 54, 3], [30, 50, 2], [30, 42, 2]], 9, { x: -15, fine: true }), pin(5, -26, -14, 50, -34, { k: 1.4, fine: true }));                                                              // the case deflector, the forward assist
    [[-70, 17], [148, 17]].forEach(function (q) { s.push(pin(4, -18.4, 18.4, q[1], q[0], { k: 2, fine: true })); });
    s.push(both(function (x) { return block(3, 6, 20, x * 18, 15, -8, { k: 1.8, fine: true }); }), block(3, 13, 9, -18.4, 14, 74, { k: 1.7, fine: true }), block(36, 6, 15, 0, 61, -94), block(20, 5, 14, 0, 61, -84));
    s.push.apply(s, rail(-78, 176, 64)); s.push.apply(s, rail(180, 436, 65));
    s.push(turn([[430, 8.6], [468, 8.6], [469, 7.4], [476, 7.4], [477, 11.4], [480, 12.4], [512, 12.4], [516, 10.6], [516, 5], [496, 5]], 42, { n: 14, k: 1.2 }), rod(5, 503, 504, 42, { k: 0.02, fine: true }));
    for (i = 0; i < 3; i++) s.push(hole(26, 4.5, 6, 0, 45, 485 + i * 10, { fine: true }), hole(4.5, 26, 6, 0, 42, 485 + i * 10, { fine: true }));
    s.push(slab([[404, 74, 1], [406, 80, 2], [432, 80, 2], [434, 74, 1]], 16), slab([[-72, 72, 1], [-70, 80, 2], [-44, 80, 2], [-42, 72, 1]], 18), rod(14.4, -232, -88, 42, { n: 14 }), turn([[-98, 15], [-97, 19], [-92, 19], [-91, 15]], 42, { n: 14, fine: true }));
    // the handguard: eight-sided, vented on every side
    var hg = [[178, 21, 62, 20.5, 5], [183, 17, 65, 23.5, 5], [432, 18, 65, 22.8, 5], [440, 22, 62, 20, 5]]; p.push(loft(hg, { sub: 1 }));
    for (i = 0; i < 7; i++) { z = 202 + i * 33; p.push(vents(hg, 42, z, 9, 22), hole(9, 1.4, 22, 0, 17.4, z, { fine: true })); }
    p.push(grip(4, 20)); p.push.apply(p, guard(24, 82, 4, 24));
    // the butt on its tube: cheek, toe, a slot through it, the catch under it, a ribbed pad
    p.push(loft([[-192, 20, 62, 16, 3.6], [-202, 8, 65, 18, 3.4], [-232, -4, 66.5, 18.8, 3.2], [-286, -26, 67.5, 19.2, 3.2], [-334, -45, 68, 19.6, 3.4]], { sub: 3 }), loft([[-334.6, -47, 69, 20.2, 3.4], [-346, -48, 68.5, 20, 3.4], [-351, -43, 63, 16.5, 3.2]], { sub: 2, k: 0.6 }), slab([[-222, 0, 3], [-228, -10, 5], [-196, 2, 4], [-196, 12, 2]], 10, { fine: true }));
    // the sight: a tube on a riser, its lamp dial and cap, the lens with a tint of green
    var d = [];
    d.push(block(24, 11, 46, 0, 75, 28), block(12, 14, 34, 0, 84, 28), turn([[2, 0], [2, 15], [-6, 15.5], [-6, 18.4], [2, 19], [5, 17.6], [52, 17.6], [55, 19.4], [66, 19.4], [66, 16.4], [56, 15.4], [56, 0]], 101, { n: 18, k: 0.8 }), post(7.5, 118, 127, 0, 28, { fine: true }), pin(9, -31, -16, 101, 30, { k: 0.9 }));
    g.push(rod(15.4, 1.2, 2.6, 101, { n: 16 }), rod(15.6, 55, 57, 101, { n: 16 }));
    return { p: { blued: s, poly: p }, sub: { sight: { p: { blued: d, glass: g } } }, mag: { poly: mag(-2, 119, 172, 60, 40, 23) }, o: { muzzle: [0, 42, 516], gripL: [0, 18, 300], eject: [-24, 46, 66], len: 0.86 }, load: { how: 'mag', take: [0, -126, 134], act: [52, 44, 50], pull: [-26, 0, 0], hold: 'side' } };
  };
  // battle rifle: tan furniture, a deep handguard, a straight magazine, a long barrel with a brake, a low-power scope
  B.gale = function () {
    var s = [], p = [], d = [], i, z, sc = scope(-104, 196, 109, 14, 71);
    s.push(slab([[-108, 8, 4], [-114, 36, 8], [-104, 62, 9], [-88, 67, 3], [200, 67, 2], [202, 8, 3], [168, 4, 4], [-84, 4, 6]], 37, { b: 3.4 }), slab([[84, 6, 1], [87, -13, 2], [166, -15, 2], [168, 6, 1]], 41, { b: 2 }));
    s.push(hole(3, 18, 66, -18, 48, 74, { k: 0.02 }), block(4, 14, 60, -17.6, 48, 74, { k: 1.7, c: 2, fine: true }), pin(5, 16, 36, 55, 128), ball(7.5, 38, 55, 128), pin(4.4, -19.6, 19.6, 18, -66, { k: 2, fine: true }), pin(4.4, -19.6, 19.6, 18, 176, { k: 2, fine: true }), both(function (x) { return block(3, 7, 22, x * 19, 19, -4, { k: 1.8, fine: true }); }));
    s.push.apply(s, rail(-86, 196, 67));
    s.push(turn([[452, 9.6], [536, 9.6], [537, 8.4], [545, 8.4], [546, 13.6], [552, 14.8], [594, 14.8], [601, 12.4], [601, 5.4], [580, 5.4]], 42, { n: 14, k: 1.15 }), rod(5.4, 588, 589, 42, { k: 0.02, fine: true }));
    for (i = 0; i < 3; i++) s.push(hole(30.4, 9, 7, 0, 42, 561 + i * 12, { fine: true }));
    s.push(slab([[484, 28, 2], [486, 58, 2], [494, 64, 2], [510, 58, 3], [512, 28, 2]], 22, { b: 2 }), slab([[492, 60], [496, 84, 1], [502, 84, 1], [510, 60]], 5));
    var hg = [[202, 8, 66, 24, 3.6], [209, 0, 70, 28, 3.4], [300, 1, 70, 28.4, 3.2], [410, 8, 67, 26, 3.2], [450, 13, 64, 23.4, 3.2], [457, 19, 59, 19, 3]]; p.push(loft(hg, { n: 18, sub: 3 }));
    for (i = 0; i < 5; i++) p.push(vents(hg, 46, 238 + i * 40, 8, 26));
    p.push(grip(6, 20));
    p.push(loft([[-106, 10, 63, 17, 3.4], [-112, 4, 65, 19.5, 3.3], [-150, -2, 63, 19.6, 3], [-220, -18, 61, 20.4, 2.9], [-310, -42, 62, 21.4, 2.9], [-388, -62, 63, 22, 3]], { n: 18, sub: 3 }), loft([[-364, 56, 68, 13, 3], [-352, 56, 78, 16.4, 3], [-250, 56, 78, 16.4, 3], [-236, 56, 66, 13, 3]], { n: 14, sub: 2 }));
    d.push(loft([[-388.6, -64, 64.5, 22.6, 3], [-404, -66, 64, 22.4, 3], [-410, -60, 58, 18.5, 3]], { sub: 2, k: 0.7 })); d.push.apply(d, guard(24, 86, 5, 25)); d.push(block(6, 16, 6, 0, -34, -262, { fine: true }));
    return { p: { blued: s, tan: p, poly: d }, sub: { sight: { p: { blued: sc[0], glass: sc[1] } } }, mag: { blued: mag(-2, 126, 128, 70, 9, 26) }, o: { muzzle: [0, 42, 601], gripL: [0, 28, 318], eject: [-26, 48, 74], len: 1.0 }, load: { how: 'mag', take: [0, -96, 130], act: [40, 55, 128], pull: [0, 0, -60], hold: 'side' } };
  };
  // pump shotgun: a milled receiver, a ribbed barrel over the magazine tube, walnut furniture
  B.breaker = function () {
    var s = [], w = [], d = pad(-370, -80, 34.5, 22, 22), i, z, rows = [[214, 5, 45, 18, 2.6], [222, 0, 48, 22.6, 2.6], [236, -1, 48.6, 23.8, 2.6]];
    s.push(slab([[14, 12, 6], [3, 34, 10], [6, 56, 8], [24, 69, 9], [194, 69, 3], [196, 11, 3], [40, 8, 5]], 35, { b: 5.5 }));
    s.push(hole(3, 21, 72, -16.8, 48, 118, { k: 0.02 }), block(4, 16, 66, -16.6, 48.5, 118, { k: 1.7, c: 2, fine: true }), hole(22, 1.6, 62, 0, 7.6, 144, { fine: true }), pin(4, -18, 18, 22, 66, { k: 2, fine: true }));
    s.push(turn([[192, 14], [204, 13], [240, 11.8], [640, 11.4], [640, 9.4], [600, 9.4]], 51, { n: 16 }), rod(9.4, 622, 623, 51, { k: 0.02 }), slab([[196, 64, 1], [198, 69.5, 1], [630, 68.5, 1], [630, 62, 1]], 7, { b: 0.8 }));
    if (!L) for (i = 0; i < 14; i++) s.push(hole(8, 2.6, 20, 0, 64.6 - i * 0.05, 218 + i * 29));
    s.push(ball(2.8, 0, 72, 626, { k: 10, fine: true }), turn([[192, 11], [556, 11], [557, 13], [584, 13], [590, 10.5], [590, 0]], 25, { n: 14 }), slab([[540, 14, 4], [538, 58, 6], [554, 58, 6], [552, 14, 4]], 28, { b: 3 }), both(function (x) { return block(3, 7, 60, x * 13, 28, 198, { k: 1.5 }); }));
    // the pump: a fat walnut sleeve with cut grooves
    if (!L) for (i = 0; i < 9; i++) { z = 246 + i * 12; rows.push([z, -1, 48.6, 23.8, 2.6], [z + 0.6, 1.2, 46.6, 21.8, 2.6], [z + 4.4, 1.2, 46.6, 21.8, 2.6], [z + 5, -1, 48.6, 23.8, 2.6]); }
    rows.push([364, -1, 48.6, 23.6, 2.6], [378, 2, 47, 21.6, 2.6], [384, 7, 44, 17, 2.6]);
    w.push(sport(2));
    s.push.apply(s, guard(26, 84, 9, 25));
    return { p: { blued: s, wood: w, poly: d }, sub: { pump: { p: { wood: [loft(rows, { sub: 1 })] } } }, o: { muzzle: [0, 51, 640], gripL: [0, 8, 298], eject: [-26, 48, 118], len: 1.05 }, load: { how: 'shell', round: 'shell', seat: [0, 20, 124], port: [0, 15, 150], push: [10, -52, -40] } };
  };
  // side-by-side shotgun: a bright engraved action, two barrels under one rib, two triggers, a brass butt plate's glint
  B.twinbore = function () {
    var s = [], b = [], d = pad(-370, -77, 37.5, 21.8, 12);
    s.push(slab([[14, 12, 6], [2, 32, 10], [5, 54, 9], [22, 66, 10], [96, 66, 3], [112, 40, 6], [110, 14, 6], [40, 9, 5]], 49, { b: 8 }), slab([[26, 20, 8], [22, 38, 10], [30, 54, 8], [84, 54, 8], [96, 38, 8], [90, 20, 8]], 50.6, { b: 0.8, k: 0.62, fine: true }), slab([[31, 24, 7], [28, 38, 8], [35, 50, 7], [80, 50, 7], [90, 38, 7], [85, 24, 7]], 51.4, { b: 0.8, k: 1.1, fine: true }));
    s.push(pin(5, -25.6, 25.6, 24, 100, { k: 0.6, n: 12, fine: true }), slab([[-12, 62, 2], [-14, 70, 3], [18, 72, 3], [22, 64, 2]], 9, { x: -3 }));                                  // the hinge, the lever on top
    s.push(band([[26, 11], [27, -9], [35, -16], [70, -17], [84, -8], [88, 11]], 3, 10), band([[46, 12], [43, 1], [48, -9]], 3.4, 5, { fine: true }), band([[62, 12], [59, 1], [64, -9]], 3.4, 5, { fine: true }));
    [12.6, -12.6].forEach(function (x) { b.push(turn([[104, 15], [150, 14], [260, 12.6], [636, 11.6], [636, 9.6], [600, 9.6]], 50, { x: x, n: 16 }), rod(9.6, 618, 619, 50, { x: x, k: 0.02 })); });
    b.push(slab([[104, 58, 1], [104, 65, 1], [634, 62.5, 1], [634, 56, 1]], 9, { b: 1 }), block(7, 6, 500, 0, 41, 380), ball(2.8, 0, 65, 630, { k: 10, fine: true }));
    b.push(block(44, 34, 2, 0, 48, 103.4, { k: 1.4 }), rod(9.2, 102, 103, 50, { x: 12.6, k: 0.02 }), rod(9.2, 102, 103, 50, { x: -12.6, k: 0.02 }));                                       // the breech ends, seen when it is open
    var f = loft([[112, 16, 46, 23, 3], [120, 11, 48, 26, 2.8], [190, 12, 48, 26, 2.8], [270, 18, 47, 23, 2.7], [292, 24, 46, 17, 2.5], [297, 30, 45, 10, 2.4]], { n: 18, sub: 3 });
    return { p: { steel: s, wood: [sport(0)], poly: d }, sub: { brk: { at: [0, 24, 100], p: { blued: b, wood: [f] } } }, o: { muzzle: [0, 50, 636], gripL: [0, 12, 205], eject: [0, 60, 100], len: 1.05 }, load: { how: 'break', open: 36, round: 'shells', seat: [0, 50, 105], port: [0, 58, 84], push: [0, 14, -70] } };
  };
  // bolt-action rifle for long range: a heavy fluted barrel, a thumb-hole stock with a raised cheek piece, a big scope, a bipod
  B.longreach = function () {
    var s = [], p = [], d = [], i, sc = scope(-124, 236, 118, 17, 66);
    s.push(turn([[-62, 9], [-62, 17.5], [150, 17.5], [152, 15.5], [196, 14], [690, 11], [691, 9.6], [698, 9.6], [699, 15.4], [704, 17], [752, 17], [760, 14], [760, 6], [735, 6]], 47, { n: 18 }), rod(6, 746, 747, 47, { k: 0.02, fine: true }));
    s.push(hole(3, 14, 64, -16.4, 50, 76, { k: 0.02 }), block(4, 10, 58, -16, 50, 76, { k: 1.8, c: 2, fine: true }));
    for (i = 0; i < 3; i++) s.push(hole(35, 9, 8, 0, 47, 713 + i * 14, { fine: true }));
    [11, -11].forEach(function (x) { s.push(hole(2, 4, 330, x * 1.1, 47, 400, { k: 0.25, fine: true })); });
    // the bolt: its cap behind the receiver, its bright body inside, its handle on the right
    var bt = [turn([[-84, 0], [-84, 9], [-80, 12.5], [-64, 14.5], [-62, 14.5], [-62, 0]], 47, { n: 18 }), rod(8.6, -62, 34, 47, { n: 12, k: 2.4, fine: true }), wire([[-14, 46, -70], [-30, 41, -71], [-46, 27, -73], [-56, 14, -74]], 4.6, { k: 1.7 }), ball(9.4, -58, 9, -74.5, { k: 1.2 })];
    s.push.apply(s, rail(-58, 146, 63)); s.push.apply(s, sc[0]);
    // the stock, in one piece: fore-end, a grip with a hole for the thumb behind it, the butt
    var hg = [[-72, 8, 40, 19, 3.4], [-56, 3, 42, 22.5, 3.4], [90, 2, 42, 25, 3.3], [260, 4, 42, 25.4, 3.2], [380, 10, 41, 22.4, 3], [408, 16, 39, 18, 2.8], [414, 22, 36, 13, 2.6]]; p.push(loft(hg, { n: 18, sub: 3 }));
    for (i = 0; i < 5; i++) p.push(vents(hg, 21, 178 + i * 40, 7, 30, { fine: true }));
    p.push(grip(6, 14));
    p.push(loft([[-48, 10, 41, 18, 3], [-80, 15, 45, 17.4, 2.8], [-120, 14, 48, 17.4, 2.8], [-150, 4, 50, 18.4, 2.8], [-172, -18, 51, 19.6, 2.8], [-186, -52, 52, 20.6, 2.9], [-196, -74, 52.5, 21, 3], [-212, -80, 53, 21.4, 3], [-300, -81, 55, 22.2, 3], [-410, -82, 58, 22.8, 3]], { n: 18, sub: 3 }));
    p.push(loft([[-10, -88, -72, 12, 2.8], [-34, -93, -71, 13.4, 2.7], [-90, -91, -68, 14, 2.7], [-150, -87, -60, 16, 2.7], [-190, -82, -44, 18, 2.8], [-206, -80, -40, 18, 2.8]], { sub: 3 }));
    d.push(loft([[-352, 52, 70, 15, 3], [-340, 52, 86, 19, 2.9], [-196, 52, 86, 19, 2.9], [-180, 52, 68, 14, 3]], { n: 16, sub: 2 }), loft([[-411, -84, 59.5, 23.4, 3], [-428, -85, 59, 23.2, 3], [-435, -78, 52, 19, 3]], { sub: 2, k: 0.7 }));
    d.push.apply(d, guard(24, 86, 4, 24)); d.push(block(22, 9, 60, 0, -1, 352));
    // the bipod, folded forward under the barrel
    d.push(block(38, 14, 20, 0, 4, 388));
    [1, -1].forEach(function (x) { d.push(wire([[x * 15, 4, 390], [x * 17, 8, 470], [x * 19, 12, 560]], 4.6, { k: 1.6 }), wire([[x * 17.4, 9, 486], [x * 19, 12, 566]], 6, { k: 0.8 }), ball(8, x * 19, 12, 570, { k: 0.8 })); });
    return { p: { blued: s, green: p, poly: d, glass: sc[1] }, sub: { bolt: { at: [0, 47, 0], p: { blued: bt } } }, mag: { blued: mag(2, 118, 56, 76, 2, 25) }, o: { muzzle: [0, 47, 760], gripL: [0, 2, 300], eject: [-26, 50, 76], len: 1.2 }, load: { how: 'mag', take: [0, -50, 118], knob: [-58, 9, -74.5] } };
  };
  // light machine gun: a square receiver under a hinged cover, a belt from a green box, a shrouded barrel, a folded bipod
  B.mauler = function () {
    var s = [], p = [], a = [], c = [], i, z;
    s.push(slab([[-118, 6, 6], [-124, 40, 8], [-116, 72, 6], [240, 72, 3], [244, 0, 4], [80, -4, 3], [-96, -4, 6]], 50, { b: 3 }), slab([[4, 72, 1], [0, 88, 7], [18, 97, 8], [188, 95, 8], [206, 72, 1]], 58, { b: 4, k: 0.85 }), pin(6, -30, 30, 80, 200, { n: 10 }));
    s.push.apply(s, rail(24, 172, 96, 20));
    s.push(block(20, 22, 10, 0, 86, -60), hole(6, 8, 11, 0, 94, -60, { fine: true }), hole(3, 15, 60, -24.6, 40, 60, { k: 0.02 }), pin(5, -46, -24, 30, 150), ball(8, -48, 30, 150));
    s.push(turn([[236, 17], [262, 17], [263, 12.6], [604, 12.6], [606, 11], [612, 11], [613, 14], [650, 17], [660, 17], [660, 13], [630, 6]], 46, { n: 16 }), rod(7, 640, 641, 46, { k: 0.02, fine: true }), rod(9.5, 240, 466, 18, { n: 12 }), slab([[454, 6, 3], [452, 62, 3], [476, 62, 3], [474, 6, 3]], 26, { b: 2.5 }), slab([[588, 56], [592, 84, 1], [600, 84, 1], [606, 56]], 5));
    // the shroud over the barrel, pierced; the carrying handle
    s.push(loft([[246, 52, 68, 19, 3], [254, 50, 71, 21, 3], [430, 50, 70, 20, 3], [440, 53, 66, 17, 3]], { sub: 1, n: 14 }));
    for (i = 0; i < 6; i++) { z = 276 + i * 27; s.push(hole(9, 1.6, 16, 0, 70.6, z, { fine: true }), hole(1.6, 7, 16, 20.4, 60, z, { fine: true }), hole(1.6, 7, 16, -20.4, 60, z, { fine: true })); }
    s.push(wire([[0, 66, 246], [0, 96, 252], [0, 122, 268], [0, 126, 300], [0, 126, 372]], 5)); p.push(rod(10, 290, 376, 126, { n: 12 }));
    // the belt: brass rounds from the box up into the feed
    a.push(block(74, 96, 128, 42, -52, 128, { c: 5, k: 0.8 }), block(78, 13, 132, 42, 0, 128, { c: 3, k: 0.95 }), block(80, 60, 5, 42, -56, 128, { k: 0.6, fine: true }), block(76, 4, 130, 42, -84, 128, { k: 0.6, fine: true })); s.push(block(12, 30, 60, 30, 12, 128), block(26, 5, 74, 40, 62, 128));
    if (!L) for (i = 0; i < 7; i++) c.push(turn([[96, 0], [96, 5], [136, 5], [140, 3.6], [150, 3], [158, 0]], 0, { n: 8, at: [30 + 26 * Math.sin(i / 6 * 1.7), 68 - i * 9.6, 0] }));
    // furniture: grip, fore-end, the butt with its pad and shoulder rest; the bipod folded back along the fore-end
    p.push(grip(-2, 18), loft([[246, 2, 36, 23, 3], [256, -6, 40, 27, 3], [330, -8, 40, 28, 2.9], [430, -4, 40, 26, 2.9], [442, 4, 36, 21, 2.9]], { sub: 2 }));
    p.push(loft([[-118, 2, 70, 21, 3.6], [-124, -2, 73, 24, 3.4], [-180, -10, 71, 23, 3], [-280, -38, 70, 23, 3], [-380, -64, 71, 24, 3]], { n: 18, sub: 3 }), loft([[-380.6, -66, 73, 24.6, 3], [-398, -68, 72, 24.4, 3], [-405, -60, 64, 20, 3]], { sub: 2, k: 0.65 }), block(30, 7, 60, 0, 76, -352));
    p.push.apply(p, guard(22, 78, -3, 23));
    s.push(block(48, 16, 20, 0, 10, 470)); [1, -1].forEach(function (x) { s.push(wire([[x * 26, 8, 470], [x * 31, 4, 390], [x * 32, 0, 286]], 5), ball(8, x * 32, -1, 282)); });
    return { p: { blued: s, poly: p }, mag: { green: a, brass: c }, o: { muzzle: [0, 46, 660], gripL: [0, 14, 330], eject: [-32, 38, 60], len: 1.1 }, load: { how: 'belt', take: [44, -100, 128], act: [4, 124, 104], pull: [0, -24, 0], hold: 'over' } };
  };
  // break-open grenade launcher: one short fat barrel, a ladder sight, tan furniture
  B.thumper = function () {
    var s = [], p = [], d = [], b = [], i, z, rows = [[106, 4, 54, 24, 2.8], [116, -6, 58, 32, 2.7]];
    s.push(slab([[16, 12, 6], [4, 30, 10], [4, 58, 12], [22, 84, 14], [58, 92, 6], [64, 60, 2], [64, 12, 6]], 44, { b: 5 }), pin(7, -24, 24, 20, 58, { n: 12, k: 1.3 }));
    b.push(rod(21, 56, 57.6, 62, { n: 16, k: 0.02 }), turn([[58, 21], [58, 27], [62, 31], [84, 31], [86, 28.5], [330, 28], [332, 31], [350, 31], [354, 29], [354, 21.5], [300, 21.5]], 62, { n: 22 }), rod(21.5, 318, 319, 62, { n: 16, k: 0.02 }));
    // the ladder sight, up; the post at the muzzle; the thumb lever
    b.push(block(20, 9, 26, 0, 93, 128)); [1, -1].forEach(function (x) { b.push(block(3.4, 62, 4, x * 12.4, 124, 132)); }); [104, 124, 153.4].forEach(function (y, i) { b.push(block(27, 3.6, 4, 0, y, 132, { k: i === 1 ? 2 : 1 })); });
    b.push(slab([[326, 90], [331, 112, 1], [337, 112, 1], [344, 90]], 5)); s.push(slab([[-6, 78, 2], [-10, 87, 3], [20, 92, 3], [26, 84, 2]], 9));
    if (!L) for (i = 0; i < 7; i++) { z = 134 + i * 15; rows.push([z, -7, 58, 32.6, 2.7], [z + 0.6, -4.6, 56, 30.2, 2.7], [z + 6, -4.6, 56, 30.2, 2.7], [z + 6.6, -7, 58, 32.6, 2.7]); }
    rows.push([246, -5, 58, 31.6, 2.7], [258, 6, 54, 24, 2.7]); var f = loft(rows, { sub: 1, n: 18 });
    // the stock: a grip through the hand, the butt with a deep comb
    p.push(loft([[24, 10, 62, 15, 3.4], [16, -6, 60, 17, 2.8], [8, -32, 57, 17.6, 2.5], [0, -54, 53, 18, 2.4], [-12, -70, 48, 18.2, 2.3], [-28, -76, 44, 18, 2.3], [-39, -70, 42, 17.4, 2.3], [-46, -52, 41.5, 17, 2.3], [-58, -34, 42.5, 17.4, 2.4], [-84, -26, 46, 19.4, 2.5], [-130, -32, 49, 22, 2.6], [-220, -52, 48, 24, 2.7], [-318, -72, 46, 25, 2.8]], { n: 18, sub: 3 }));
    d.push(loft([[-318.6, -74, 47.4, 25.6, 2.8], [-342, -76, 47, 25.4, 2.8], [-351, -68, 39, 20.5, 2.8]], { sub: 2, k: 0.7 }), hole(52, 4, 1.4, 0, 0, -330, { fine: true })); d.push.apply(d, guard(26, 84, 10, 27));
    return { p: { blued: s, tan: p, poly: d }, sub: { brk: { at: [0, 20, 58], p: { blued: b, tan: [f] } } }, o: { muzzle: [0, 62, 354], gripL: [0, 2, 196], eject: [0, 80, 70], len: 0.7 }, load: { how: 'break', open: 44, round: 'gl', seat: [0, 62, 60], port: [0, 66, 44], push: [0, 10, -76] } };
  };
  // shoulder-fired rocket launcher: a green tube with a bell at the back, a padded rest, two grips, an optical sight on its left
  B.hornet = function () {
    var s = [], p = [], g = [], k = [], w = [turn([[262, 0], [262, 16], [470, 16], [500, 40], [560, 41], [600, 36], [650, 20], [676, 7], [680, 0]], 88, { n: 18 }), turn([[552, 41.2], [552, 42], [562, 42], [562, 40.6]], 88, { n: 18, k: 3, fine: true })];
    s.push(turn([[-352, 0], [-352, 34], [-352, 49], [-340, 50], [488, 50], [490, 56], [496, 58], [540, 58], [544, 55], [544, 47], [470, 45], [470, 0]], 88, { n: 24 }));
    k.push(turn([[-372, 20], [-420, 41], [-420, 58], [-414, 60], [-408, 58], [-372, 51], [-346, 51.6]], 88, { n: 24, k: 1.2 }), rod(20, -374, -372, 88, { k: 0.02 }), rod(45, 470, 471, 88, { n: 20, k: 0.05 }));
    [[-240, 1], [96, 1], [330, 1]].forEach(function (q) { k.push(turn([[q[0], 49], [q[0], 53], [q[0] + 16, 53], [q[0] + 16, 49]], 88, { n: 24 })); });
    s.push(turn([[430, 50], [430, 50.8], [452, 50.8], [452, 50]], 88, { n: 24, k: 3.4, fine: true }));                                                                                           // a painted ring
    // the pad on the shoulder, the grip and its trigger housing, the grip for the left hand
    p.push(loft([[-226, 30, 80, 47, 2.4], [-214, 24, 84, 56, 2.3], [-96, 24, 84, 56, 2.3], [-84, 30, 80, 47, 2.4]], { n: 20, sub: 2 }));
    p.push(slab([[-34, 40, 2], [-38, 24, 6], [-24, 16, 6], [88, 16, 5], [102, 40, 2]], 34, { b: 3 }), grip(16, 14)); p.push.apply(p, guard(24, 82, 17, 25));
    p.push(slab([[236, 40, 2], [240, 26, 4], [286, 26, 4], [290, 40, 2]], 36, { b: 3 }), loft([[-34, -17, 19, 14, 3], [-10, -17, 18, 15, 2.7], [20, -18, 17, 16, 2.6], [50, -18, 18, 16, 2.6], [64, -16, 16, 14, 2.6]], { rx: 94, at: [0, 0, 262], n: 14, sub: 2 }));
    // the sight: a box on a bracket, an eyecup behind, a lens in front
    k.push(block(26, 26, 40, 44, 118, 20), block(46, 62, 118, 66, 146, 34, { c: 5 }), block(38, 8, 60, 66, 180, 26)); k.push(turn([[-62, 0], [-62, 17], [-56, 18], [-34, 14], [-24, 14]], 146, { x: 66, n: 14, k: 0.5 }));
    k.push(turn([[92, 21], [108, 21], [108, 18], [98, 18]], 148, { x: 66, n: 16 })); g.push(rod(18, 97, 99, 148, { x: 66, n: 16 }), rod(12, -63, -62, 146, { x: 66, n: 12 }));
    k.push(wire([[0, 138, 214], [0, 156, 228], [0, 158, 262], [0, 156, 296], [0, 138, 310]], 4.4));
    return { p: { green: s, poly: p, blued: k, glass: g }, mag: { tan: w }, o: { muzzle: [0, 88, 544], gripL: [0, 4, 262], eject: [0, 88, -400], len: 1.0 }, load: { how: 'rocket', take: [0, 88, 590] } };
  };

  // ------------------------------------------------------------------ melee and throwables
  B.knife = function () {   // a folding knife: clip-point blade, a scale with a finger groove, the pivot
    return { p: { blade: [slab([[-4, 10], [55, 11, 8], [86, 7, 18], [104, -3, 1], [82, -11, 20], [50, -12.4, 6], [-4, -10.6]], 3.4, { b: 1 })],
      poly: [slab([[5, 12.5, 3], [-90, 12.5, 8], [-113, 8, 14], [-112, -13, 14], [-72, -15.5, 10], [-44, -8.5, 14], [-18, -14.5, 8], [5, -13.5, 3]], 15, { b: 3.6 })], steel: [pin(3.6, -9, 9, 0, -4, { k: 1.6 }), slab([[-60, 14], [-62, 10], [4, 10], [2, 14]], 6, { fine: true }), block(18, 3, 40, 0, 0, -82, { k: 1.2, fine: true })] },
    o: { muzzle: [0, 0, 100], oneHand: true, len: 0.21 } };
  };
  B.bat = function () { return { p: { wood: [turn([[-60, 0], [-60, 22], [-55, 26], [-50, 20], [-44, 15], [180, 14], [330, 20], [500, 30], [640, 34], [710, 34], [742, 28], [755, 14], [757, 0]], 0, { n: 18 })], rubber: [turn([[-42, 15.4], [-41, 16.6], [168, 16], [170, 14.4]], 0, { n: 14 })] }, o: { muzzle: [0, 0, 720], oneHand: true, len: 0.8 } }; };
  B.crowbar = function () {   // one bent bar: a flat chisel at the hand end, a hook with a split claw at the other
    return { p: { red: [wire([[0, 0, -70], [0, 0, 60], [0, 0, 200], [0, 0, 350], [0, 0, 490], [0, 12, 540], [0, 50, 566], [0, 80, 540], [0, 78, 512]], 10.5), slab([[-68, 9, 2], [-112, 3, 1], [-112, -3, 1], [-68, -9, 2]], 23, { b: 1 })], steel: [block(8, 6, 50, 6.5, 73, 492), block(8, 6, 50, -6.5, 73, 492)] }, o: { muzzle: [0, 50, 560], oneHand: true, len: 0.68 } };
  };
  B.hammer = function () {   // a claw hammer: the face looks the way it swings (down), the claw curves back over the top
    return { p: { wood: [turn([[-80, 0], [-78, 14], [-70, 16.5], [-36, 16.5], [30, 13], [150, 12], [280, 11.5], [280, 0]], 0, { n: 14 })],
      steel: [post(15.6, -66, -48, 0, 292, { n: 16, k: 1.2 }), post(11, -50, -18, 0, 292, { n: 14 }), block(26, 38, 31, 0, -2, 292, { c: 3 }), slab([[279, 12], [305, 12], [309, 48, 14], [270, 90, 1], [286, 48, 10]], 23, { b: 2 })] }, o: { muzzle: [0, 0, 300], oneHand: true, len: 0.36 } };
  };
  B.club = function () { return { p: { alu: [rod(6.4, 0, 846, 0, { n: 10, r2: 5 }), loft([[836, -10, 8, 7, 2.4], [852, -26, 8, 9, 2.8], [880, -46, 0, 10, 3], [902, -50, -10, 8, 3]], { rx: 0, sub: 3 })], rubber: [turn([[-60, 0], [-60, 12], [-54, 13.4], [40, 12], [184, 9.6], [186, 0]], 0, { n: 12 })] }, o: { muzzle: [0, 0, 880], oneHand: true, len: 0.95 } }; };
  B.machete = function () {   // a cane knife: the blade widens toward a blunt, turned-up tip; three rivets in the grip
    return { p: { blade: [slab([[30, 13], [350, 17], [430, 24, 6], [456, 8, 10], [446, -22, 14], [410, -42, 14], [350, -38, 20], [200, -24], [30, -14]], 3.6, { b: 1.2 })], grip: [slab([[40, 16, 3], [-75, 15, 8], [-100, 10, 10], [-98, -22, 12], [-76, -18, 8], [-20, -14.5, 10], [40, -17, 3]], 23, { b: 6 })], brass: [-60, -20, 20].map(function (z) { return pin(4.2, -11.9, 11.9, 0, z, { n: 10 }); }) },
      o: { muzzle: [0, 0, 450], oneHand: true, len: 0.56 } };
  };
  B.frag = function () {   // a ribbed egg, its neck, the lever down its side, the ring
    var P = [[-17, 0], [-17, 12]]; for (var i = 0; i < 6; i++) { var a = -0.95 + i * 0.36, r = 32 * Math.cos(a), z = 20 + 36 * Math.sin(a), z2 = 20 + 36 * Math.sin(a + 0.28), r2 = 32 * Math.cos(a + 0.28); P.push([z, r - 2], [z + 0.6, r], [z2, r2], [z2 + 0.6, r2 - 2]); }
    P.push([53, 10], [53, 0]); var up = { rx: -90, at: [0, 0, 20] };
    return { p: { green: [turn(P.map(function (p) { return [p[0] - 20, p[1]]; }), 0, Object.assign({ n: 16 }, up))], steel: [post(9.5, 32, 46, 0, 20, { n: 10 }), block(12, 5, 22, 0, 47, 25), slab([[33, 48, 2], [40, 44, 4], [57, 4, 6], [54, -22, 2], [51, -20, 2], [53, 4, 6], [36, 40, 4]], 10, { b: 0.8 }), fin(new T.TorusGeometry(0.011, 0.0016, 5, 12), { at: [13, 44, 14], ry: 40, fine: true, k: 1.6 })] }, o: { muzzle: [0, 0, 40], oneHand: true, len: 0.08 } };
  };
  B.sticky = function () {   // a taped charge: a yellow block, a black timer with its lamp, two straps
    return { p: { yellow: [block(60, 50, 90, 0, 0, 15, { c: 4 })], poly: [block(62, 52, 12, 0, 0, -10, { c: 3 }), block(62, 52, 12, 0, 0, 40, { c: 3 }), block(34, 13, 40, 0, 30, 15, { c: 2 })], red: [block(8, 5, 8, 9, 38, 24, { k: 2.4 }), block(12, 3, 12, -8, 37, 10, { k: 0.5, fine: true })] }, o: { muzzle: [0, 0, 60], oneHand: true, len: 0.1 } };
  };
  B.smoke = function () {   // a canister with two rolled rims, a cap and a lever
    return { p: { alu: [turn([[-22, 0], [-22, 28], [-18, 30], [-14, 28.4], [90, 28.4], [94, 30], [98, 28], [100, 14], [112, 12], [112, 0]], 0, { n: 18 })], steel: [turn([[10, 28.6], [10, 29.2], [26, 29.2], [26, 28.6]], 0, { n: 18, k: 0.5, fine: true }), slab([[112, 6, 2], [116, 12, 3], [104, 34, 4], [30, 38, 2], [30, 35, 2], [102, 30, 4]], 10, { b: 0.8 })] }, o: { muzzle: [0, 0, 100], oneHand: true, len: 0.13 } };
  };

  // ------------------------------------------------------------------ add-ons (RP.Weapons.MODS), each made to measure for the guns it goes on
  // where they go: a silencer over the muzzle [where it starts, how thick, how long], a sight on the rail [its middle, the rail's top], a post
  // for the left hand under the handguard [where, the handguard's underside]
  var CAN = { corsa: [159, 14.6, 126], vespa: [262, 17.4, 148], tern: [470, 18.6, 166], gale: [540, 19.6, 176], longreach: [694, 21, 188] };
  var OPTIC = { vespa: [30, 69], tern: [26, 71], gale: [40, 74] }, POST = { vespa: [167, -8], tern: [238, 17], gale: [252, 0], breaker: [292, -1], mauler: [262, -7] };
  var ADD = {
    // a knurled collar, a long can with two bands turned into it, a cap with a dark bore
    suppressor: function (id) {
      var c = CAN[id]; if (!c) return null; var a = c[0], r = c[1], z = a + c[2], y = MADE[id].o.muzzle[1], s = [], i, t;
      s.push(turn([[a, 0], [a, r - 4.4], [a + 1.4, r - 3], [a + 22, r - 3], [a + 22.6, r - 4.4], [a + 24.6, r - 4.4], [a + 25.4, r - 0.8], [a + 27, r], [a + 46, r], [a + 46.6, r - 1], [a + 49, r - 1], [a + 49.6, r], [z - 26, r], [z - 25.4, r - 1], [z - 23, r - 1], [z - 22.4, r], [z - 3.4, r], [z, r - 3], [z, 5.6], [z - 14, 5.6]], y, { n: 22 }));
      for (i = 0; i < 14; i++) { t = i / 14 * 360; s.push(block(1.5, 1.5, 18, Math.sin(t * D) * (r - 2.7), y + Math.cos(t * D) * (r - 2.7), a + 11.6, { k: 1.5, c: 0 })); }
      s.push(rod(5.6, z - 9, z - 8, y, { k: 0.02, n: 10 }));
      return { blued: s };
    },
    // a compact prism sight: an eyepiece, a square-shouldered body, a wide front lens, on a mount with two clamp screws.
    // (The battle rifle, which comes with a low-power scope, gets a long one.)
    scope: function (id) {
      var o = OPTIC[id]; if (!o) return null; var c = o[0], b = o[1], y = b + 34; if (id === 'gale') { var q = scope(-112, 218, 115, 16.4, 74); return { blued: q[0], glass: q[1] }; }
      return { blued: [block(27, 9, 82, 0, b + 4.5, c - 2), block(15, 10, 60, 0, b + 13, c - 2), both(function (x) { return block(3, 5, 74, x * 14, b + 3, c - 2, { k: 0.7, fine: true }); }), pin(5.4, 12, 21, b + 5, c - 27, { k: 1.4 }), pin(5.4, 12, 21, b + 5, c + 22, { k: 1.4 }),
        loft([[c - 66, y - 17.6, y + 17.6, 17.6, 2], [c - 63, y - 19, y + 19, 19, 2], [c - 47, y - 19, y + 19, 19, 2], [c - 46.4, y - 15.6, y + 15.6, 15.6, 2.1], [c - 34, y - 15.6, y + 15.6, 15.6, 2.2], [c - 28, y - 19, y + 17.6, 17, 3.8], [c + 16, y - 19, y + 17.6, 17, 3.8], [c + 34, y - 18.4, y + 19, 18.6, 2.5], [c + 50, y - 20.6, y + 20.6, 20.6, 2], [c + 64, y - 21, y + 21, 21, 2], [c + 68, y - 19.6, y + 19.6, 19.6, 2]], { n: 20, sub: 2 }),
        rod(17.2, c - 66.6, c - 65.8, y, { n: 18, k: 0.03 }), rod(18.6, c + 67.8, c + 68.6, y, { n: 18, k: 0.03 }), post(8, y + 17, y + 27, 0, c - 6, { n: 14 }), post(5.6, y + 27, y + 28, 0, c - 6, { n: 10, k: 1.6 }), pin(8, -27, -16, y, c - 6, { n: 14 }), pin(5.6, -28, -27, y, c - 6, { k: 1.6 }), slab([[c + 14, y + 17], [c + 18, y + 24, 2], [c + 48, y + 26, 2], [c + 54, y + 20]], 6, { b: 1 })],
        glass: [rod(14.6, c - 67.2, c - 66.4, y, { n: 18 }), rod(16.4, c + 68.4, c + 69.2, y, { n: 18 })] };
    },
    // a short post to hold on to: a foot on the handguard, a swell for the palm, rings cut round it, a cap
    grip: function (id) {
      var o = POST[id]; if (!o) return null; var z = o[0], y = o[1], up = { rx: 90, at: [0, y, z] };
      return { poly: [block(27, 7, 52, 0, y - 1.5, z, { c: 2 }), loft([[2, -17, 17, 13, 2.6], [8, -14.4, 14.4, 12.6, 2.4], [24, -15.8, 15.8, 14, 2.3], [44, -15, 15, 13.4, 2.3], [62, -16.4, 16.4, 14.8, 2.3], [68, -16.4, 16.4, 14.8, 2.3], [71, -13.6, 13.6, 12.4, 2.3]], Object.assign({ n: 16, sub: 2 }, up)), [16, 22, 28, 34, 40, 46, 52].map(function (h) { var r = 14.9 + 0.7 * Math.sin((h - 8) / 14); return loft([[h, -r - 0.7, r + 0.7, r - 1, 2.3], [h + 2.4, -r - 0.7, r + 0.7, r - 1, 2.3]], Object.assign({ n: 14, sub: 1, k: 1.5, fine: true }, up)); }), pin(3.6, -14.6, 14.6, y - 2, z - 16, { k: 1.8, fine: true }), pin(3.6, -14.6, 14.6, y - 2, z + 16, { k: 1.8, fine: true })] };
    }
  };

  // ------------------------------------------------------------------ parts into models
  // sets of parts [parts, how much paler their edges are, their colour] into one shape: each part keeps its own normals; the
  // vertex colours carry its tone
  function merge(sets) {
    var parts = [], n = 0;
    sets.forEach(function (s) { (function flat(l) { l.forEach(function (g) { if (Array.isArray(g)) flat(g); else if (g) { parts.push([g, s[1] || 0, s[2]]); n += g.attributes.position.count; } }); })(s[0]); });
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), o = 0;
    parts.forEach(function (q) {
      var g = q[0], a = g.attributes, m = a.position.count, c = q[2];
      P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (a.uv) U.set(a.uv.array, o * 2);
      for (var i = 0; i < m; i++) { var k = g.tone * (g.edge && g.tone > 0.1 ? 1 + g.edge[i] * q[1] : 1), j = (o + i) * 3; C[j] = c ? c.r * k : k; C[j + 1] = c ? c.g * k : k; C[j + 2] = c ? c.b * k : k; }
      o += m;
    });
    var out = new T.BufferGeometry();
    [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]].forEach(function (a) { out.setAttribute(a[0], new T.BufferAttribute(a[1], a[2])); });
    out.computeBoundingSphere(); return out;
  }
  // Every gun of a kind is made once and shares its shapes (never dispose them): one of its own for each would cost time at
  // every shot of a fight that brings somebody new, and stay on the graphics card after it
  var MADE = {};
  function vec(a) { return new T.Vector3().fromArray(a).multiplyScalar(MM); }
  function near(set) { var out = []; for (var k in set) out.push([merge([[set[k], WORN[k]]]), k]); return out; }
  function make(id) {
    var M = mats(), r = { mesh: [], mag: [], sub: {} }, d;
    function far(l) { L = l; var s = [], q = B[id](), all = [q.p, q.mag || {}]; for (var n in q.sub) all.push(q.sub[n].p); all.forEach(function (set) { for (var k in set) s.push([set[k], WORN[k], k === 'wood' ? RP.col('#5b3b26') : M[k].color]); }); return merge(s); }
    L = 0; d = B[id](); r.o = d.o; r.mesh = near(d.p); r.mag = near(d.mag);
    for (var n in d.sub) { var at = vec(d.sub[n].at || [0, 0, 0]); r.sub[n] = { at: at, mesh: near(d.sub[n].p) }; r.sub[n].mesh.forEach(function (q) { q[0].translate(-at.x, -at.y, -at.z); }); }
    if (d.load) { r.load = { how: d.load.how, hold: d.load.hold, round: d.load.round, open: (d.load.open || 0) * D }; ['take', 'act', 'pull', 'port', 'push', 'seat', 'knob'].forEach(function (k) { if (d.load[k]) r.load[k] = vec(d.load[k]); }); }
    r.far = far(1); r.far2 = far(2); L = 0; return (MADE[id] = r);
  }
  // rounds put in by hand, one mesh each: the base at the origin, the nose along +z
  var RED = '#8f2a20', ROUNDS = {}, ROUND = {
    shell: function (x) { return [[[turn([[0, 0], [0, 11], [2.4, 11], [2.6, 9.9], [15, 9.9], [15, 0]], 0, { x: x || 0, n: 12 })], 0.2, '#c79a45'], [[turn([[15, 0], [15, 9.6], [60, 9.6], [64, 7.6], [64, 0]], 0, { x: x || 0, n: 12 })], 0.2, RED]]; },
    shells: function () { return ROUND.shell(12.6).concat(ROUND.shell(-12.6)); },
    gl: function () { return [[[turn([[0, 0], [0, 21.4], [3, 21.4], [3.4, 19.8], [44, 19.8], [44, 0]], 0, { n: 18 })], 0.2, '#a6abb0'], [[turn([[44, 20], [62, 20], [80, 16], [92, 9], [97, 0]], 0, { n: 18 })], 0.2, '#8d7430']]; },
    loader: function () {
      var a = [], i, t; for (i = 0; i < 6; i++) { t = (i + 0.5) / 6 * 6.283185; a.push(turn([[0, 0], [0, 6.6], [1.8, 6.6], [2, 5.7], [30, 5.7], [36, 4.4], [41, 1.6], [42, 0]], Math.sin(t) * 14, { x: Math.cos(t) * 14, n: 8 })); }
      return [[a, 0.2, '#c79a45'], [[turn([[-22, 0], [-22, 9], [-8, 9], [-7, 20], [-0.6, 20], [-0.6, 0]], 0, { n: 14 })], 0.3, '#2b2d30']];
    }
  };
  GM.round = function (kind) {
    var g = ROUNDS[kind]; if (!g) { L = 0; g = ROUNDS[kind] = merge(ROUND[kind]().map(function (q) { return [q[0], q[1], RP.col(q[2])]; })); }
    var m = new T.Mesh(g, RP.farMat()); m.castShadow = true; m.name = 'round'; return m;
  };
  GM.build = function (id) {
    if (!B[id]) return null;
    var r = MADE[id] || make(id), M = mats(), o = r.o, g = new T.Group(), u = g.userData, m;
    // (they take shadows too: without, a low sun shone through the man onto the gun on his back)
    function mesh(to, q) { m = new T.Mesh(q[0], M[q[1]]); m.castShadow = m.receiveShadow = true; to.add(m); }
    r.mesh.forEach(function (q) { mesh(g, q); });
    if (r.mag.length) { u.mag = new T.Group(); u.mag.name = 'mag'; r.mag.forEach(function (q) { mesh(u.mag, q); }); g.add(u.mag); }
    u.parts = {}; for (var n in r.sub) { var s = u.parts[n] = new T.Group(); s.name = 'part'; s.userData.at = r.sub[n].at; s.position.copy(s.userData.at); r.sub[n].mesh.forEach(function (q) { mesh(s, q); }); g.add(s); }
    u.load = r.load;
    function point(name, p) { var e = new T.Object3D(); e.name = name; e.position.fromArray(p).multiplyScalar(MM); g.add(e); return e; }
    u.muzzle = point('muzzle', o.muzzle); u.eject = point('eject', o.eject || [-20, 50, 50]); if (o.gripL) u.gripL = point('gripL', o.gripL);
    [['far', r.far], ['far2', r.far2]].forEach(function (f) { m = new T.Mesh(f[1], RP.farMat()); m.name = f[0]; m.castShadow = false; m.receiveShadow = true; m.visible = false; g.add(m); u[f[0]] = m; });
    if (o.oneHand) u.oneHand = true; u.len = o.len || 0.5; u.id = id; u.long = !u.oneHand; return g;
  };
  // Add-ons put on a gun (mods: {suppressor, scope, grip, extmag}). The muzzle moves to the end of a silencer; another sight takes the place of
  // the gun's own; a post gives the left hand something to close round (userData.post: see _post in chars.js) and goes with a pump. Left out far away.
  var FIT = {};
  GM.fit = function (g, mods) {
    var u = g.userData, id = u.id, M = mats();
    ['suppressor', 'scope', 'grip'].forEach(function (k) {
      if (!mods[k]) return; var key = k + ':' + id, r = FIT[key], set; if (r === undefined) { L = 0; set = ADD[k](id); r = FIT[key] = set ? near(set) : null; } if (!r) return;
      r.forEach(function (q) { var m = new T.Mesh(q[0], M[q[1]]); m.castShadow = m.receiveShadow = true; m.name = 'add'; (k === 'grip' && u.parts.pump || g).add(m); });
      if (k === 'suppressor') u.muzzle.position.z = (CAN[id][0] + CAN[id][2]) * MM;
      if (k === 'scope' && u.parts.sight) { g.remove(u.parts.sight); delete u.parts.sight; }
      if (k === 'grip') { u.gripL.position.set(0, (POST[id][1] - 36) * MM, POST[id][0] * MM); u.post = true; }
    });
    if (mods.extmag && u.mag) u.mag.scale.y = 1.32;
    return g;
  };
  // show the full model (0 or false), the merged one (1 or true) or the plain one (2)
  GM.setFar = function (g, lvl) {
    lvl = lvl === true ? 1 : lvl === false ? 0 : lvl; var u = g.userData;
    if (!u.far || u._far === lvl) return; u._far = lvl;
    g.children.forEach(function (c) { if (c === u.far) c.visible = lvl === 1; else if (c === u.far2) c.visible = lvl === 2; else if (c.name === 'round') c.visible = false; else if (c.name === 'add') c.visible = lvl < 2; else if (c.isMesh || c.name === 'mag' || c.name === 'part') c.visible = lvl === 0; });
  };
  GM.ids = Object.keys(B);
})();
