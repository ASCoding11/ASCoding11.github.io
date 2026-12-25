/*
 * Idle Woodshop Tycoon's shape maker: rounded boxes, turned posts, bent tubes, leafy crowns, fir boughs, shingled roofs and
 * boarded walls, all worked out in code (no files). trees.js, folk.js and yard.js build everything in the camp with it.
 *
 *   var b = HW.Craft();                       a new, empty shape
 *   b.box(w, h, d, { x, y, z, c: '#c98b4b' })  add a piece; every piece takes a place (x y z), a turn (rx ry rz) and a colour
 *   scene.add(b.mesh())                       one mesh, one draw call, however many pieces went in
 *
 * COLOURS are written on the corners. `c` is a colour, or '$name' to be filled in later from a palette (b.mesh({ pal })),
 * so forty customers in different clothes share one shape. `k` makes a piece lighter (over 1) or darker: that is how
 * creases, undersides and the foot of a wall get their soft shade without a single extra light.
 */
(function () {
  'use strict';
  var HW = window.HW = window.HW || {}, TAU = Math.PI * 2;
  function rng(s) { s = (s * 7919 + 17) % 233280; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  var LIN = {};
  function lin(c) { return LIN[c] || (LIN[c] = new THREE.Color(c).convertSRGBToLinear()); }
  var V = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Euler();

  function Shape() { if (!(this instanceof Shape)) return new Shape(); this.p = []; this.n = []; this.u = []; this.i = []; this.ck = []; this.kk = []; this.keys = []; this.at = null; this.nm = null; this.c = '#ffffff'; this.k = 1; }
  var S = Shape.prototype;
  // everything fn adds is placed by o: { x, y, z, rx, ry, rz, s | sx, sy, sz }
  S.put = function (o, fn) {
    var was = this.at, wn = this.nm, m = place(o); this.at = was ? was.clone().multiply(m) : m; this.nm = new THREE.Matrix3().getNormalMatrix(this.at);
    fn(this); this.at = was; this.nm = wn; return this;
  };
  function place(o) {
    var s = o.s || 1; E.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
    return new THREE.Matrix4().compose(new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(E), new THREE.Vector3((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
  }
  S.key = function (c) { var j = this.keys.indexOf(c); if (j < 0) { j = this.keys.length; this.keys.push(c); } return j; };
  // one corner: where, which way it faces, its colour and shade
  S.v = function (x, y, z, nx, ny, nz, c, k, u, v) {
    V.set(x, y, z); N.set(nx, ny, nz);
    if (this.at) { V.applyMatrix4(this.at); N.applyMatrix3(this.nm).normalize(); }
    this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.u.push(u || 0, v || 0); this.ck.push(this.key(c || this.c)); this.kk.push(k == null ? 1 : k);
    return this.p.length / 3 - 1;
  };
  S.tri = function (a, b, c) { this.i.push(a, b, c); return this; };
  // a flat face through 3 or 4 points, anticlockwise from the front. k: one shade, or one for each point
  S.face = function (q, c, k) {
    var a = q[0], b = q[1], d = q[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, s = this, id = q.map(function (w, j) { return s.v(w[0], w[1], w[2], nx / l, ny / l, nz / l, c, k && k.length ? k[j] : k); });
    this.tri(id[0], id[1], id[2]); if (q.length > 3) this.tri(id[0], id[2], id[3]); return this;
  };
  function placed(fn) { return function () { var a = [].slice.call(arguments), o = a[fn.length - 1] = a[fn.length - 1] || {}, s = this; if (o.x || o.y || o.z || o.rx || o.ry || o.rz || o.s || o.sx || o.sy || o.sz) return this.put(o, function () { fn.apply(s, a); }); fn.apply(this, a); return this; }; }

  // a box with softly rounded edges (r), as many corners as a plain one. kt, kb: the shade of its top and bottom edge
  S.box = placed(function (w, h, d, o) {
    var r = Math.min(o.r == null ? 0.035 : o.r, w * 0.45, h * 0.45, d * 0.45), H = [w / 2, h / 2, d / 2], id = {}, s = this, c = o.c, k = o.k == null ? 1 : o.k, kt = o.kt == null ? 1 : o.kt, kb = o.kb == null ? 1 : o.kb;
    function key(sx, sy, sz, ax) { return ((sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)) * 3 + ax; }
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { [-1, 1].forEach(function (sz) { for (var ax = 0; ax < 3; ax++) {
      var q = [sx * (H[0] - (ax === 0 ? 0 : r)), sy * (H[1] - (ax === 1 ? 0 : r)), sz * (H[2] - (ax === 2 ? 0 : r))], n = [ax === 0 ? sx : 0, ax === 1 ? sy : 0, ax === 2 ? sz : 0];
      id[key(sx, sy, sz, ax)] = s.v(q[0], q[1], q[2], n[0], n[1], n[2], c, k * (sy > 0 ? kt : kb));
    } }); }); });
    function K(a, b, cc, ax) { return id[key(a, b, cc, ax)]; }
    function quad(a, b, cc, dd, flip) { if (flip) s.i.push(a, cc, b, a, dd, cc); else s.i.push(a, b, cc, a, cc, dd); }
    [-1, 1].forEach(function (q) {
      quad(K(q, -1, -1, 0), K(q, 1, -1, 0), K(q, 1, 1, 0), K(q, -1, 1, 0), q < 0);
      quad(K(-1, q, -1, 1), K(-1, q, 1, 1), K(1, q, 1, 1), K(1, q, -1, 1), q < 0);
      quad(K(-1, -1, q, 2), K(1, -1, q, 2), K(1, 1, q, 2), K(-1, 1, q, 2), q < 0);
    });
    if (r > 1e-4) {
      [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) {
        quad(K(a, b, -1, 0), K(a, b, -1, 1), K(a, b, 1, 1), K(a, b, 1, 0), a * b < 0);
        quad(K(-1, a, b, 1), K(-1, a, b, 2), K(1, a, b, 2), K(1, a, b, 1), a * b < 0);
        quad(K(a, -1, b, 0), K(a, 1, b, 0), K(a, 1, b, 2), K(a, -1, b, 2), a * b < 0);
        [-1, 1].forEach(function (cc) { if (a * b * cc > 0) s.i.push(K(a, b, cc, 0), K(a, b, cc, 1), K(a, b, cc, 2)); else s.i.push(K(a, b, cc, 0), K(a, b, cc, 2), K(a, b, cc, 1)); });
      }); });
    }
  });
  // turned round the y axis: pf = [[radius, y, shade?, colour?], ...] from the bottom up; bends sharper than `hard` stay crisp.
  // rf(angle, y, j): a wobble of the radius (roots, flutes); kf(angle, y, j): of the shade. uv: wrap a texture round it n times
  S.lathe = placed(function (pf, seg, o) {
    var s = this, m = pf.length - 1, hard = Math.cos(o.hard == null ? 0.75 : o.hard), c = o.c, k = o.k == null ? 1 : o.k, sn = [], j, a0 = o.a0 || 0, a1 = o.a1 == null ? TAU : o.a1;
    for (j = 0; j < m; j++) { var dr = pf[j + 1][0] - pf[j][0], dy = pf[j + 1][1] - pf[j][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    function nrm(j, side) { var a = sn[Math.min(m - 1, Math.max(0, j))], b = sn[Math.min(m - 1, Math.max(0, j + side))], x = a[0], y = a[1]; if (a[0] * b[0] + a[1] * b[1] > hard) { x += b[0]; y += b[1]; } var l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
    for (j = 0; j < m; j++) {
      var A = pf[j], B = pf[j + 1], na = nrm(j, -1), nb = nrm(j, 1), row = [];
      for (var t = 0; t <= seg; t++) {
        var an = a0 + (a1 - a0) * t / seg, sa = Math.sin(an), ca = Math.cos(an), ra = A[0] * (o.rf ? o.rf(an, A[1], j) : 1), rb = B[0] * (o.rf ? o.rf(an, B[1], j + 1) : 1);
        row.push([s.v(sa * ra, A[1], ca * ra, sa * na[0], na[1], ca * na[0], (o.cf && o.cf(an, A[1], j)) || A[3] || c, k * (A[2] == null ? 1 : A[2]) * (o.kf ? o.kf(an, A[1], j) : 1), t / seg * (o.uv || 1), A[1] * (o.vv || 1)),
          s.v(sa * rb, B[1], ca * rb, sa * nb[0], nb[1], ca * nb[0], (o.cf && o.cf(an, B[1], j + 1)) || B[3] || A[3] || c, k * (B[2] == null ? 1 : B[2]) * (o.kf ? o.kf(an, B[1], j + 1) : 1), t / seg * (o.uv || 1), B[1] * (o.vv || 1))]);
      }
      for (t = 0; t < seg; t++) { var q = row[t], w = row[t + 1]; if (A[0] > 1e-5) s.i.push(q[0], w[0], w[1]); if (B[0] > 1e-5) s.i.push(q[0], w[1], q[1]); }
    }
  });
  S.cyl = function (r, h, seg, o) { o = o || {}; var e = Math.min(o.r == null ? 0.02 : o.r, r * 0.4, h * 0.4), t = o.taper == null ? 1 : o.taper, kb = o.kb == null ? 1 : o.kb, kt = o.kt == null ? 1 : o.kt; var q = e ? [[0, -h / 2, kb], [r - e, -h / 2, kb], [r, -h / 2 + e, kb], [r * t, h / 2 - e, kt], [r * t - e, h / 2, kt], [0, h / 2, kt]] : [[0, -h / 2, kb], [r, -h / 2, kb], [r * t, h / 2, kt], [0, h / 2, kt]]; return this.lathe(q, seg, o); };
  // an egg: rx, ry, rz; df(nx, ny, nz) moves its skin in or out, kf the same for the shade, cf its colour
  S.ball = placed(function (rx, ry, rz, o) {
    var s = this, W = o.seg || 12, H = o.rows || Math.max(4, Math.round(W * 0.7)), g = [], P = [], i, j, c = o.c, k = o.k == null ? 1 : o.k, top = o.top == null ? 0 : o.top, bot = o.bot == null ? Math.PI : o.bot;
    for (j = 0; j <= H; j++) { g.push([]); for (i = 0; i <= W; i++) {
      var th = top + (bot - top) * j / H, ph = i / W * TAU, x = Math.sin(th) * Math.sin(ph), y = Math.cos(th), z = Math.sin(th) * Math.cos(ph), d = o.df ? o.df(x, y, z) : 1;
      P.push([x * rx * d, y * ry * d, z * rz * d, x, y, z]); g[j].push(P.length - 1);
    } }
    var nr = P.map(function (q) { var l = Math.hypot(q[3] / rx, q[4] / ry, q[5] / rz) || 1; return [q[3] / rx / l, q[4] / ry / l, q[5] / rz / l]; });
    if (o.df) smooth(P, g, nr, W, H);
    var id = P.map(function (q, a) { return s.v(q[0], q[1], q[2], nr[a][0], nr[a][1], nr[a][2], (o.cf && o.cf(q[3], q[4], q[5])) || c, k * (o.kf ? o.kf(q[3], q[4], q[5]) : 1), (a % (W + 1)) / W * (o.uv || 1), 1 - Math.floor(a / (W + 1)) / H * (o.vv || 1)); });
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var a = id[g[j][i]], b = id[g[j + 1][i]], cc = id[g[j + 1][i + 1]], d2 = id[g[j][i + 1]]; if (j > 0 || top > 0.01) s.i.push(a, b, d2); if (j < H - 1 || bot < 3.13) s.i.push(b, cc, d2); }
  });
  function smooth(P, g, nr, W, H, flat) {   // flat: a sheet, its two sides don't meet
    var acc = P.map(function () { return [0, 0, 0]; }), i, j;
    function add(a, b, c) { var p = P[a], q = P[b], r = P[c], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; [a, b, c].forEach(function (e) { acc[e][0] += x; acc[e][1] += y; acc[e][2] += z; }); }
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { add(g[j][i], g[j + 1][i], g[j][i + 1]); add(g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]); }
    if (!flat) for (j = 0; j <= H; j++) { var a = g[j][0], b = g[j][W]; for (var e = 0; e < 3; e++) acc[a][e] = acc[b][e] = acc[a][e] + acc[b][e]; }
    acc.forEach(function (v, q) { var l = Math.hypot(v[0], v[1], v[2]); if (l > 1e-9) nr[q] = [v[0] / l, v[1] / l, v[2] / l]; });
  }
  // a bent, tapering tube through pts = [[x, y, z, radius, shade?], ...]. rf(angle, j), kf(angle, j); ends are rounded off
  // (pt: with a single point, cheaper, for thin things)
  S.tube = placed(function (pts, seg, o) {
    var s = this, n = pts.length, c = o.c, k = o.k == null ? 1 : o.k, T = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), R = [], j, i;
    for (j = 0; j < n; j++) { var a = pts[Math.max(0, j - 1)], b = pts[Math.min(n - 1, j + 1)]; T.push(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()); }
    X.set(0, 0, 1); if (Math.abs(T[0].z) > 0.9) X.set(1, 0, 0);
    var rows = [];
    function ring(q, r, t, nk, kk) {
      X.addScaledVector(t, -X.dot(t)).normalize(); Y.crossVectors(t, X); var row = [];
      for (i = 0; i <= seg; i++) { var an = i / seg * TAU, ca = Math.cos(an), sa = Math.sin(an), rr = r * (o.rf ? o.rf(an, j) : 1), nx = X.x * ca + Y.x * sa, ny = X.y * ca + Y.y * sa, nz = X.z * ca + Y.z * sa;
        row.push(s.v(q[0] + nx * rr, q[1] + ny * rr, q[2] + nz * rr, nx + t.x * nk, ny + t.y * nk, nz + t.z * nk, c, k * (kk == null ? 1 : kk) * (o.kf ? o.kf(an, j) : 1), i / seg * (o.uv || 1), j / (n - 1) * (o.vv || 1))); }
      rows.push(row);
    }
    function tip(j0, dir) { var q = pts[j0], t = T[j0], e = q[3] * 0.55; return [q[0] + t.x * e * dir, q[1] + t.y * e * dir, q[2] + t.z * e * dir]; }
    j = 0; if (!o.open) { ring(tip(0, -1), 0.0001, T[0], -9, pts[0][4]); if (!o.pt) ring(tip(0, -0.6), pts[0][3] * 0.7, T[0], -0.8, pts[0][4]); }
    for (j = 0; j < n; j++) ring(pts[j], pts[j][3], T[j], 0, pts[j][4]);
    j = n - 1; if (!o.open || o.open === 1) { if (!o.pt) ring(tip(n - 1, 0.6), pts[n - 1][3] * 0.7, T[n - 1], 0.8, pts[n - 1][4]); ring(tip(n - 1, 1), 0.0001, T[n - 1], 9, pts[n - 1][4]); }
    for (j = 0; j + 1 < rows.length; j++) for (i = 0; i < seg; i++) s.i.push(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]);
  });
  // a flat outline [[x, y], ...] (anticlockwise, star-shaped round its middle) made d thick, with an edge bevelled by r
  S.slab = placed(function (q, d, o) {
    var s = this, n = q.length, cx = 0, cy = 0, r = o.r || 0, k = o.k == null ? 1 : o.k, c = o.c;
    q.forEach(function (p) { cx += p[0] / n; cy += p[1] / n; });
    var inn = q.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - r / l); return [cx + dx * f, cy + dy * f]; });
    [1, -1].forEach(function (z) {
      var zc = z * d / 2, m = s.v(cx, cy, zc, 0, 0, z, c, k), row = inn.map(function (p) { return s.v(p[0], p[1], zc, 0, 0, z, c, k); });
      for (var i = 0; i < n; i++) { var a = row[i], b = row[(i + 1) % n]; if (z > 0) s.i.push(m, a, b); else s.i.push(m, b, a); }
    });
    for (var i = 0; i < n; i++) {
      var A = q[i], B = q[(i + 1) % n], a = inn[i], b = inn[(i + 1) % n], zb = d / 2 - r * 0.8;
      if (r) { s.face([[A[0], A[1], zb], [B[0], B[1], zb], [b[0], b[1], d / 2], [a[0], a[1], d / 2]], c, k * 1.08); s.face([[a[0], a[1], -d / 2], [b[0], b[1], -d / 2], [B[0], B[1], -zb], [A[0], A[1], -zb]], c, k * 0.9); }
      s.face([[A[0], A[1], r ? -zb : -d / 2], [B[0], B[1], r ? -zb : -d / 2], [B[0], B[1], r ? zb : d / 2], [A[0], A[1], r ? zb : d / 2]], c, k * (o.ks || 0.88));
    }
  });
  // a sheet of cloth or metal: at(u, v) gives [x, y, z, shade?, colour?] for u, v from 0 to 1. It faces the side where u runs right
  // and v runs up (flip: the other side); two: seen from behind as well, a little darker
  S.grid = placed(function (nu, nv, at, o) {
    var s = this, P = [], g = [], i, j, k = o.k == null ? 1 : o.k;
    for (j = 0; j <= nv; j++) { g.push([]); for (i = 0; i <= nu; i++) { P.push(at(i / nu, j / nv)); g[j].push(P.length - 1); } }
    [-1, 1].forEach(function (q) {
      if (q > 0 && !o.two) return; var f = o.flip ? -q : q;
      var nr = P.map(function () { return [0, 0, 1]; }); smooth(P, g, nr, nu, nv, !o.wrap);
      var id = P.map(function (q, a) { return s.v(q[0], q[1], q[2], nr[a][0] * f, nr[a][1] * f, nr[a][2] * f, q[4] || o.c, k * (q[3] == null ? 1 : q[3]) * (q > 0 ? 0.72 : 1), a % (nu + 1) / nu * (o.uv || 1), Math.floor(a / (nu + 1)) / nv * (o.vv || 1)); });
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = id[g[j][i]], b = id[g[j + 1][i]], c = id[g[j + 1][i + 1]], d = id[g[j][i + 1]]; if (f > 0) s.i.push(a, b, c, a, c, d); else s.i.push(a, c, b, a, d, c); }
    });
  });
  // a strap w wide and th thick laid along pts, its width across x (or along `ax`)
  S.strap = placed(function (pts, w, th, o) {
    var s = this, k = o.k == null ? 1 : o.k, X = o.ax || [1, 0, 0];
    var R = pts.map(function (p, i) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), n = norm(cross(t, X)); return [-1, 1].map(function (e) { return [p[0] + X[0] * e * w / 2, p[1] + X[1] * e * w / 2, p[2] + X[2] * e * w / 2, n[0] * th, n[1] * th, n[2] * th]; }); });
    function lo(q) { return q.slice(0, 3); } function up(q) { return [q[0] + q[3], q[1] + q[4], q[2] + q[5]]; }
    for (var i = 0; i + 1 < R.length; i++) { var a = R[i], b = R[i + 1]; s.face([up(a[0]), up(a[1]), up(b[1]), up(b[0])], o.c, k).face([lo(a[1]), lo(b[1]), up(b[1]), up(a[1])], o.c, k * 0.8).face([lo(b[0]), lo(a[0]), up(a[0]), up(b[0])], o.c, k * 0.8); }
  });
  Shape.star = function (n, R, r, turn) { var q = []; for (var i = 0; i < n * 2; i++) { var a = (turn || 0) + Math.PI / 2 + i * Math.PI / n, l = i % 2 ? r : R; q.push([Math.cos(a) * l, Math.sin(a) * l]); } return q; };

  // ---------------------------------------------------------------- growing things
  var ICO = {};
  function ico(d) {
    if (ICO[d]) return ICO[d];
    var g = new THREE.IcosahedronGeometry(1, d), P = g.attributes.position, map = {}, v = [], f = [];
    for (var i = 0; i < P.count; i++) { var k = [P.getX(i), P.getY(i), P.getZ(i)].map(function (x) { return Math.round(x * 1e4); }).join(); if (map[k] == null) { map[k] = v.length; v.push([P.getX(i), P.getY(i), P.getZ(i)]); } f.push(map[k]); }
    g.dispose(); return (ICO[d] = { v: v, f: f });
  }
  function spots(n, r) { var q = [], off = r() * TAU; for (var i = 0; i < n; i++) { var y = 1 - (i + 0.5) / n * 2, a = i * 2.39996 + off, l = Math.sqrt(1 - y * y); q.push([Math.cos(a) * l + (r() - 0.5) * 0.25, y + (r() - 0.5) * 0.2, Math.sin(a) * l + (r() - 0.5) * 0.25]); } return q.map(function (p) { var l = Math.hypot(p[0], p[1], p[2]); return [p[0] / l, p[1] / l, p[2] / l]; }); }
  // A LEAFY CROWN from round clumps balls = [[x, y, z, radius, colour?, squash?], ...]: each clump is knobbly like a cauliflower,
  // they grow into one another with a dark crease between, the top is lit and the underside is in shade, and loose leaves
  // stand off the outside. o: { seed, det (2 or 3), knobs, bump, leaves, leaf (their length), lc: [leaf colours] }
  S.crown = function (balls, o) {
    var s = this, r = rng(o.seed || 1), G = ico(o.det || 2), y0 = 1e9, y1 = -1e9, out = [], c = o.c;
    balls.forEach(function (b) { y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); });
    balls.forEach(function (b, bi) {
      var R = b[3], sq = b[5] || 0.88, kn = spots(o.knobs || 11, r), P = [], nr = [], ks = [], inside = [];
      G.v.forEach(function (d) {
        var m = 0; kn.forEach(function (q) { var e = d[0] * q[0] + d[1] * q[1] + d[2] * q[2]; if (e > m) m = e; });
        var h = Math.max(0, (m - 0.72) / 0.28), f = R * (1 - (o.bump || 0.16) + (o.bump || 0.16) * Math.sqrt(1 - (1 - h) * (1 - h)));
        var x = b[0] + d[0] * f, y = b[1] + d[1] * f * sq, z = b[2] + d[2] * f, near = 9;
        balls.forEach(function (q, qi) { if (qi !== bi) near = Math.min(near, Math.hypot(x - q[0], (y - q[1]) / (q[5] || 0.88), z - q[2]) / q[3]); });
        P.push([x, y, z]); inside.push(near < 0.8);
        var up = (y - y0) / (y1 - y0);
        ks.push((0.66 + 0.5 * up) * (0.8 + 0.24 * h) * (near < 1.25 ? 0.72 + 0.28 * Math.max(0, (near - 0.85) / 0.4) : 1) * (d[1] < -0.35 ? 0.86 : 1));
        nr.push([0, 0, 0]);
      });
      for (var i = 0; i < G.f.length; i += 3) { var a = P[G.f[i]], q = P[G.f[i + 1]], e = P[G.f[i + 2]], ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], nn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (var j = 0; j < 3; j++) for (var w = 0; w < 3; w++) nr[G.f[i + j]][w] += nn[w]; }
      var id = P.map(function (p, i) { var l = Math.hypot(nr[i][0], nr[i][1], nr[i][2]) || 1; nr[i] = [nr[i][0] / l, nr[i][1] / l, nr[i][2] / l]; if (!inside[i]) out.push([p, nr[i], b[4] || c, ks[i]]); return s.v(p[0], p[1], p[2], nr[i][0], nr[i][1], nr[i][2], b[4] || c, ks[i]); });
      for (i = 0; i < G.f.length; i += 3) if (!(inside[G.f[i]] && inside[G.f[i + 1]] && inside[G.f[i + 2]])) s.i.push(id[G.f[i]], id[G.f[i + 1]], id[G.f[i + 2]]);
    });
    for (var L = 0; L < (o.leaves || 0); L++) { var q = out[Math.floor(r() * out.length)]; if (q[1][1] < -0.5) continue; s.leaf(q[0], q[1], (o.leaf || 0.2) * (0.75 + r() * 0.6), r() * TAU, o.lc && r() < 0.45 ? o.lc[Math.floor(r() * o.lc.length)] : q[2], q[3] * (0.98 + r() * 0.3), r); }
    s.skin = out; return s;
  };
  // one leaf standing off a surface at p facing n, folded along its middle
  S.leaf = function (p, n, len, spin, c, k, r) {
    var a = Math.abs(n[1]) > 0.85 ? [1, 0, 0] : [0, 1, 0], t = norm(cross(a, n)), b = cross(n, t), ca = Math.cos(spin), sa = Math.sin(spin), d = [0, 1, 2].map(function (i) { return t[i] * ca + b[i] * sa; }), e = cross(n, d), lift = 0.35 + (r ? r() * 0.4 : 0.2), w = len * 0.34;
    function at(l, sd, up) { return [0, 1, 2].map(function (i) { return p[i] + d[i] * l + e[i] * sd + n[i] * up; }); }
    var A = at(-len * 0.15, 0, 0.01), T = at(len * 0.85, 0, len * lift), m = at(len * 0.35, 0, len * lift * 0.35), Lf = at(len * 0.3, w, len * lift * 0.62), R = at(len * 0.3, -w, len * lift * 0.62);
    return this.face([A, T, Lf], c, [k * 0.8, k * 1.1, k]).face([A, R, T], c, [k * 0.72, k, k]).face([m, m, m], c, k);
  };
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  // A LAYER OF FIR BOUGHS hung round the trunk: n boughs that droop from the top and flick up at the tips, with a dark
  // gap between each. y: the height of the tips; r: how far they reach; h: how high the layer climbs. o: { c, seed, cut, side }
  S.boughs = function (y, r, h, n, o) {
    var s = this, R = rng(o.seed || 1), c = o.c, k = o.k == null ? 1 : o.k, m = o.side === false ? 2 : 4, cut = o.cut == null ? 0.7 : o.cut, cols = n * m, row = [], i, j, tw = R() * TAU, ln = [], dp = [];
    for (i = 0; i < n; i++) { ln.push(0.92 + R() * 0.16); dp.push((R() - 0.5) * 0.12 * h); }
    var st = [[0.05, 1, 0.7], [0.4, 0.6, 0.86], [0.76, 0.2, 1], [1, 0.03, 1.16]];
    st.forEach(function (q, qi) {
      row.push([]);
      for (i = 0; i <= cols; i++) {
        var w = i % cols, g = Math.floor((w + m / 2) / m) % n, ph = w % m, ridge = ph === 0 ? 1 : m === 4 && ph !== 2 ? 0.55 : 0, len = ridge === 1 ? ln[g] : ridge ? 0.86 * ln[g] : cut, a = tw + i / cols * TAU;
        var rad = r * q[0] * (1 + (len - 1) * Math.min(1, q[0] * 1.15)), yy = y + h * q[1] + dp[g] * q[0] - (1 - ridge) * h * 0.09 * q[0] + (qi === 3 && ridge < 1 ? h * 0.05 : 0);
        row[qi].push([Math.sin(a) * rad, yy, Math.cos(a) * rad, q[2] * (0.8 + 0.2 * ridge) * k]);
      }
    });
    for (j = 0; j < 3; j++) for (i = 0; i < cols; i++) { var A = row[j][i], B = row[j][i + 1], C = row[j + 1][i + 1], D = row[j + 1][i]; s.face([A, D, C], c, [A[3], D[3], C[3]]); if (j) s.face([A, C, B], c, [A[3], C[3], B[3]]); else s.face([A, C, B], c, [A[3], C[3], B[3]]); }
    if (o.under !== false) for (i = 0; i < cols; i++) { var P = row[3][i], Q = row[3][i + 1]; s.face([[0, y + h * 0.34, 0], [Q[0], Q[1], Q[2]], [P[0], P[1], P[2]]], c, k * 0.5); }
    return s;
  };
  // A TRUNK with roots that spread at the foot and ridged bark: bends through pts like a tube
  S.trunk = function (R, h, o) {
    var seg = o.seg || 11, lobes = o.lobes || 5, fl = o.flare == null ? 0.7 : o.flare, tp = o.taper == null ? 0.78 : o.taper, r = rng(o.seed || 3), rid = [], i, pf = [], ys = o.ys || [0, 0.07, 0.2, 0.42, 0.75, 1];
    for (i = 0; i <= seg; i++) rid.push(0.84 + r() * 0.3); rid[seg] = rid[0];
    var ph = r() * TAU;
    ys.forEach(function (t) { pf.push([R * (1 + (tp - 1) * t), t * h, 0.72 + 0.3 * Math.min(1, t * 3)]); });
    pf.push([0, h]);
    return this.lathe(pf, seg, { c: o.c, x: o.x, y: o.y, z: o.z, rx: o.rx, rz: o.rz, rf: function (a, y) { return 1 + fl * Math.exp(-y / h * (o.root || 11)) * (0.55 + 0.45 * Math.cos(a * lobes + ph)) + (o.wob || 0.05) * Math.sin(a * 3 + y * 4); }, kf: function (a) { return rid[Math.round(a / TAU * seg) % (seg + 1)]; } });
  };

  // ---------------------------------------------------------------- building work
  // a wall of upright boards w x h, its face at z = 0: every board a shade of its own, a dark gap between
  S.boards = placed(function (w, h, n, o) {
    var r = rng(o.seed || 5), bw = w / n, d = o.d || 0.05, lay = o.lay;   // lay: the boards lie flat, one on another
    for (var i = 0; i < n; i++) { var k = (o.k || 1) * (0.9 + r() * 0.17), at = -w / 2 + (i + 0.5) * bw; if (lay) this.box(h, bw - 0.018, d, { x: 0, y: at, z: d / 2, c: o.c, k: k, r: 0.018, kb: 0.9 }); else this.box(bw - 0.018, h, d, { x: at, y: 0, z: d / 2, c: o.c, k: k, r: 0.018, kb: o.kb || 0.8 }); }
  });
  // A HIPPED ROOF over w x d, its eaves at y and h high, laid in rows of shingles that overlap downhill
  S.hip = function (w, d, y, h, o) {
    var s = this, r = rng(o.seed || 9), rows = o.rows || 6, c = o.c, k0 = o.k || 1, top = o.top || 0.04, sw = o.sw || 0.42;
    var sides = [[0, 1, w, d], [1, 0, d, w], [0, -1, w, d], [-1, 0, d, w]];
    sides.forEach(function (sd) {
      var W = sd[2] / 2, Dd = sd[3] / 2;   // half the eave, and how far the slope runs in
      function P(t, u, up) { var f = 1 - t * (1 - top), x = u * W * f, z = Dd * f, yy = y + h * t + up; return [sd[1] ? sd[1] * x : z * sd[0], yy, sd[1] ? z * sd[1] : -x * sd[0]]; }
      for (var j = 0; j < rows; j++) {
        var t0 = j / rows, t1 = Math.min(1, (j + 1.12) / rows), n = Math.max(1, Math.round(W * 2 * (1 - t0) / sw)), th = 0.055;
        for (var i = 0; i < n; i++) {
          var u0 = -1 + 2 * i / n, u1 = -1 + 2 * (i + 1) / n, k = k0 * (0.86 + r() * 0.22), g = 0.012 / W, jj = (r() - 0.5) * 0.02;
          var a = P(t0 + jj, u0 + g, th), b = P(t0 + jj, u1 - g, th), e = P(t1, u1 - g, 0.004), f = P(t1, u0 + g, 0.004), a0 = P(t0 + jj, u0 + g, -0.02), b0 = P(t0 + jj, u1 - g, -0.02);
          s.face([a, b, e, f], c, [k * 1.05, k * 1.05, k * 0.8, k * 0.8]).face([a0, b0, b, a], c, k * 0.72);
        }
      }
    });
    // a dark deck under the shingles, closed below, so no daylight comes through the gaps between them
    var A = [[-w / 2, y - 0.03, d / 2], [w / 2, y - 0.03, d / 2], [w / 2, y - 0.03, -d / 2], [-w / 2, y - 0.03, -d / 2]], B = A.map(function (q) { return [q[0] * top, y + h - 0.03, q[2] * top]; });
    for (var m = 0; m < 4; m++) s.face([A[m], A[(m + 1) % 4], B[(m + 1) % 4], B[m]], c, 0.5 * k0);
    s.face([A[3], A[2], A[1], A[0]], c, 0.6 * k0);
    // ridge caps down the four corners and a finial block on top
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function (q) {
      s.tube([[q[0] * w / 2, y + 0.05, q[1] * d / 2, 0.075], [q[0] * w / 2 * 0.52, y + h * 0.5 + 0.05, q[1] * d / 2 * 0.52, 0.07], [q[0] * w / 2 * top, y + h + 0.03, q[1] * d / 2 * top, 0.06]], 5, { c: o.cap || c, k: o.cap ? 1 : 0.84 * k0 });
    });
    return s;
  };
  // A GABLED ROOF over w x d (the ridge along x): shingles on both slopes, w wide, d deep, h high, eaves at y
  S.gable = function (w, d, y, h, o) {
    var s = this, r = rng(o.seed || 9), rows = o.rows || 6, c = o.c, k0 = o.k || 1, sw = o.sw || 0.42, n = Math.max(2, Math.round(w / sw));
    [1, -1].forEach(function (sd) {
      function P(t, u, up) { return [sd * u * w / 2, y + h * t + up, sd * d / 2 * (1 - t)]; }
      for (var j = 0; j < rows; j++) for (var i = 0; i < n; i++) {
        var t0 = j / rows, t1 = Math.min(1, (j + 1.12) / rows), of = j % 2 ? 0.5 / n : 0, u0 = Math.max(-1, -1 + 2 * (i / n - of)), u1 = Math.min(1, -1 + 2 * ((i + 1) / n - of) + (i === n - 1 ? 1 : 0)), k = k0 * (0.86 + r() * 0.22), g = 0.012;
        var a = P(t0, u0 + g, 0.055), b = P(t0, u1 - g, 0.055), e = P(t1, u1 - g, 0.004), f = P(t1, u0 + g, 0.004);
        s.face([a, b, e, f], c, [k * 1.05, k * 1.05, k * 0.8, k * 0.8]).face([P(t0, u0 + g, -0.02), P(t0, u1 - g, -0.02), b, a], c, k * 0.72);
      }
    });
    var x = w / 2 - 0.02, z = d / 2 - 0.02, L = y - 0.03, H = y + h - 0.03;   // the dark deck under the shingles
    s.face([[-x, L, z], [x, L, z], [x, H, 0], [-x, H, 0]], c, 0.5 * k0).face([[x, L, -z], [-x, L, -z], [-x, H, 0], [x, H, 0]], c, 0.5 * k0).face([[-x, L, -z], [x, L, -z], [x, L, z], [-x, L, z]], c, 0.6 * k0);
    s.box(w + 0.06, 0.09, 0.2, { y: y + h + 0.03, c: o.cap || c, k: o.cap ? 1 : 0.84 * k0 });
    return s;
  };

  // ---------------------------------------------------------------- finished meshes
  var MATS = {};
  // kind: 'toon' (the camp's three steps of light), 'basic' (no light: eyes, lit windows). glow: a colour it shines with
  function material(kind, glow) {
    var k = (kind || 'toon') + (glow || ''); if (MATS[k]) return MATS[k];
    var m = MATS[k] = kind === 'basic' ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: HW.grad });
    if (glow && kind !== 'basic') m.emissive.copy(lin(glow));
    return m;
  }
  // the colours for a palette, in the order of the shape's corners. Shade is a touch cooler, light a touch warmer.
  function paint(sh, pal, arr) {
    var cs = sh.keys.map(function (c) { return lin(c[0] === '$' ? (pal && pal[c.slice(1)]) || '#ffffff' : c); }), n = sh.kk.length;
    for (var i = 0; i < n; i++) { var c = cs[sh.ck[i]], k = sh.kk[i]; arr[i * 3] = c.r * k * (k < 1 ? 0.94 + 0.06 * k : 1); arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k * (k < 1 ? 1.07 - 0.07 * k : 1); }
    return arr;
  }
  S.done = function () {   // the parts every copy shares: places, facings, which corners join up
    if (this.base) return this.base;
    var n = this.p.length / 3, f = this.base = { pos: new THREE.BufferAttribute(new Float32Array(this.p), 3), nor: new THREE.BufferAttribute(new Float32Array(this.n), 3), idx: new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1), uv: null };
    var u = this.u, any = u.some(function (x) { return x; }); if (any) f.uv = new THREE.BufferAttribute(new Float32Array(u), 2);
    this.p = this.n = this.u = this.i = null; return f;
  };
  S.geo = function (pal) {
    var f = this.done(), g = new THREE.BufferGeometry();
    g.setAttribute('position', f.pos); g.setAttribute('normal', f.nor); g.setIndex(f.idx); if (f.uv) g.setAttribute('uv', f.uv);
    g.setAttribute('color', new THREE.BufferAttribute(paint(this, pal, new Float32Array(this.kk.length * 3)), 3)); g.userData.shape = this;
    return g;
  };
  S.paint = function (pal, arr) { return paint(this, pal, arr); };   // the colours alone, into a list of your own (folk.js)
  S.repaint = function (g, pal) { paint(this, pal, g.attributes.color.array); g.attributes.color.needsUpdate = true; return g; };
  // o: { pal, kind, glow, mat (a material of its own), shadow: false }
  S.mesh = function (o) {
    o = o || {}; var m = new THREE.Mesh(o.geo || this.geo(o.pal), o.mat || material(o.kind, o.glow));
    if (o.shadow !== false && o.kind !== 'basic') { m.castShadow = true; m.receiveShadow = true; }
    return m;
  };
  Shape.rng = rng; Shape.lin = lin; Shape.material = material; Shape.ico = ico; Shape.spots = spots;
  HW.Craft = Shape;
})();
