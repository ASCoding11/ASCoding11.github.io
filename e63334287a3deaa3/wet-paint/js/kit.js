/*
 * Wet Paint: the kit for things that stand still (WP.kit). Benches, plinths, pots, shelves and the rest of the museum's
 * furniture are put together in code from a few plain shapes, and every shape drawn into one kit ends up in ONE mesh
 * (two draw calls with its ink line), however many things it holds. js/world.js keeps a kit per room.
 *
 *   var K = WP.kit();
 *   K.box(x, y, z, w, h, d, colour, opts)          centre x and z, standing on y. opts: rx, ry, rz (turned about its
 *                                                   own middle), top (another colour for the top), skip ('tb' leaves
 *                                                   out top and bottom: letters from t b s n e w)
 *   K.cyl(x, y, z, r0, r1, h, colour, sides, opts)  a post or cone standing on y: r0 at the foot, r1 at the top
 *   K.ball(x, y, z, rx, ry, rz, colour, sides)      centred on (x, y, z)
 *   K.lathe(x, y, z, [[r, y], ...], colour, sides)  a turned shape (pot, baluster): its outline from foot to top
 *   K.bar(x0, y0, z0, x1, y1, z1, r, colour, sides) a rod from one point to another
 *   K.quad([a, b, c, d], colour)                    a flat patch (corners anticlockwise seen from its front), no line
 *   K.at(x, z, turn, function (K) { ... })          draw a thing in its own space: origin moved to (x, 0, z), turned
 *   K.line = 0.6                                    how heavy the ink line is on what is drawn next (0: none)
 *   scene.add(K.mesh())                             a Group: the toon mesh and its ink line
 *
 * Colours are '#rrggbb' strings from the palette in js/map.js. Lighting is the same three bands as the characters
 * (WP.Figure.toonRamp), from the scene's lights; the ink line is the mesh again, inside out and pushed outwards.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, TAU = PI * 2;
  var cache = {}, V = new T.Vector3(), N = new T.Vector3(), O = new T.Vector3(), E = new T.Euler(), Q = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1), P = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function rgb(hex) { var c = cache[hex]; if (!c) { c = new T.Color(hex).convertSRGBToLinear(); c = cache[hex] = [c.r, c.g, c.b]; } return c; }

  function Kit() { this.p = []; this.n = []; this.c = []; this.o = []; this.i = []; this.st = []; this.m = null; this.line = 1; }
  Kit.prototype.push = function (x, y, z, ry, s) {
    var m = new T.Matrix4(); E.set(0, ry || 0, 0, 'XYZ'); Q.setFromEuler(E); m.compose(P.set(x, y, z), Q, new T.Vector3(s || 1, s || 1, s || 1));
    if (this.m) m.premultiply(this.m);
    this.st.push(this.m); this.m = m; return this;
  };
  Kit.prototype.pop = function () { this.m = this.st.pop(); return this; };
  Kit.prototype.at = function (x, z, ry, fn, s) { this.push(x, 0, z, ry, s); fn.call(this, this); this.pop(); return this; };
  Kit.prototype._v = function (L, x, y, z, nx, ny, nz, ox, oy, oz, c) {
    V.set(x, y, z); N.set(nx, ny, nz); O.set(ox, oy, oz);
    if (L) { V.applyMatrix4(L); N.transformDirection(L); O.transformDirection(L); }
    if (this.m) { V.applyMatrix4(this.m); N.transformDirection(this.m); O.transformDirection(this.m); }
    N.normalize(); O.normalize().multiplyScalar(this.line);
    this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.o.push(O.x, O.y, O.z); this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  };
  function local(o, x, y, z) {               // a shape's own turn, about the point (x, y, z)
    if (!o || !(o.rx || o.ry || o.rz)) return null;
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E);
    return new T.Matrix4().compose(P.set(x, y, z), Q, ONE);
  }

  var BOX = [                                // a face: its normal, then four corners, anticlockwise from outside
    [[0, 1, 0], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]],
    [[0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
    [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
    [[0, 0, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]],
    [[1, 0, 0], [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
    [[-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]
  ], S3 = 0.5773;
  Kit.prototype.box = function (x, y, z, w, h, d, col, o) {
    o = o || {};
    var c = rgb(col), ct = o.top ? rgb(o.top) : c, L = local(o, x, y + h / 2, z), skip = o.skip || '', f, k, q, a, cy = y + h / 2;
    if (L) { x = 0; z = 0; cy = 0; }
    for (f = 0; f < 6; f++) {
      if (skip.indexOf('tbsnew'.charAt(f)) >= 0) continue;
      q = BOX[f]; a = [];
      for (k = 1; k < 5; k++) a.push(this._v(L, x + q[k][0] * w / 2, cy + q[k][1] * h / 2, z + q[k][2] * d / 2, q[0][0], q[0][1], q[0][2], q[k][0] * S3, q[k][1] * S3, q[k][2] * S3, f === 0 ? ct : c));
      this.i.push(a[0], a[1], a[2], a[0], a[2], a[3]);
    }
    return this;
  };
  Kit.prototype._cyl = function (L, x, y, z, r0, r1, h, c, ct, n, o) {
    var i, a, ca, sa, sx = o.sx || 1, sz = o.sz || 1, b = [], t = [], cap = [], slope = (r0 - r1) / h, nl = 1 / Math.sqrt(1 + slope * slope), mid;
    for (i = 0; i <= n; i++) {
      a = i / n * TAU + (o.turn || 0); ca = Math.cos(a); sa = Math.sin(a);
      b.push(this._v(L, x + ca * r0 * sx, y, z + sa * r0 * sz, ca * nl, slope * nl, sa * nl, ca, -0.5, sa, c));
      t.push(this._v(L, x + ca * r1 * sx, y + h, z + sa * r1 * sz, ca * nl, slope * nl, sa * nl, ca, 0.5, sa, c));
    }
    for (i = 0; i < n; i++) this.i.push(b[i], t[i], t[i + 1], b[i], t[i + 1], b[i + 1]);
    if (o.cap !== false && r1 > 1e-4) {
      mid = this._v(L, x, y + h, z, 0, 1, 0, 0, 1, 0, ct);
      for (i = 0; i <= n; i++) { a = i / n * TAU + (o.turn || 0); cap.push(this._v(L, x + Math.cos(a) * r1 * sx, y + h, z + Math.sin(a) * r1 * sz, 0, 1, 0, Math.cos(a), 0.5, Math.sin(a), ct)); }
      for (i = 0; i < n; i++) this.i.push(mid, cap[i + 1], cap[i]);
    }
    if (o.bottom && r0 > 1e-4) {
      cap = []; mid = this._v(L, x, y, z, 0, -1, 0, 0, -1, 0, c);
      for (i = 0; i <= n; i++) { a = i / n * TAU + (o.turn || 0); cap.push(this._v(L, x + Math.cos(a) * r0 * sx, y, z + Math.sin(a) * r0 * sz, 0, -1, 0, Math.cos(a), -0.5, Math.sin(a), c)); }
      for (i = 0; i < n; i++) this.i.push(mid, cap[i], cap[i + 1]);
    }
    return this;
  };
  Kit.prototype.cyl = function (x, y, z, r0, r1, h, col, n, o) {
    o = o || {}; var L = local(o, x, y, z);
    return L ? this._cyl(L, 0, 0, 0, r0, r1, h, rgb(col), rgb(o.top || col), n || 10, o) : this._cyl(null, x, y, z, r0, r1, h, rgb(col), rgb(o.top || col), n || 10, o);
  };
  Kit.prototype.bar = function (x0, y0, z0, x1, y1, z1, r, col, n, o) {
    V.set(x1 - x0, y1 - y0, z1 - z0); var len = V.length(); if (len < 1e-5) return this;
    Q.setFromUnitVectors(UP, V.divideScalar(len));
    var L = new T.Matrix4().compose(P.set(x0, y0, z0), Q, ONE); o = o || {}; if (o.bottom === undefined) o.bottom = true;
    return this._cyl(L, 0, 0, 0, r, o.r1 === undefined ? r : o.r1, len, rgb(col), rgb(col), n || 6, o);
  };
  Kit.prototype.ball = function (x, y, z, rx, ry, rz, col, n, o) {
    n = n || 10; o = o || {};
    var m = Math.max(4, Math.round(n * 0.6)), c = rgb(col), i, j, ph, th, sx, sy, sz, rows = [], row, a, b, c2, d, L = local(o, x, y, z);
    if (L) { x = 0; y = 0; z = 0; }
    for (j = 0; j <= m; j++) {
      ph = j / m * PI; row = [];
      for (i = 0; i <= n; i++) {
        th = i / n * TAU; sx = Math.sin(ph) * Math.cos(th); sy = Math.cos(ph); sz = Math.sin(ph) * Math.sin(th);
        row.push(this._v(L, x + sx * rx, y + sy * ry, z + sz * rz, sx / rx, sy / ry, sz / rz, sx, sy, sz, c));
      }
      rows.push(row);
    }
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) {
      a = rows[j][i]; b = rows[j][i + 1]; c2 = rows[j + 1][i]; d = rows[j + 1][i + 1];
      if (j > 0) this.i.push(a, b, c2);
      if (j < m - 1) this.i.push(b, d, c2);
    }
    return this;
  };
  Kit.prototype.lathe = function (x, y, z, pts, col, n, o) {
    o = o || {}; n = n || 12;
    var c = rgb(col), m = pts.length, k, i, th, rows = [], row, p0, p1, dr, dy, l, nr, ny, a, b, cc, d, ck, mid, cap, top = pts[m - 1], L = local(o, x, y, z);
    if (L) { x = 0; y = 0; z = 0; }
    for (k = 0; k < m; k++) {
      p0 = pts[Math.max(0, k - 1)]; p1 = pts[Math.min(m - 1, k + 1)]; dr = p1[0] - p0[0]; dy = p1[1] - p0[1]; l = Math.sqrt(dr * dr + dy * dy) || 1; nr = dy / l; ny = -dr / l;
      ck = o.cols && o.cols[k] ? rgb(o.cols[k]) : c; row = [];
      for (i = 0; i <= n; i++) { th = i / n * TAU; row.push(this._v(L, x + Math.cos(th) * pts[k][0], y + pts[k][1], z + Math.sin(th) * pts[k][0], Math.cos(th) * nr, ny, Math.sin(th) * nr, Math.cos(th) * nr, ny, Math.sin(th) * nr, ck)); }
      rows.push(row);
    }
    for (k = 0; k < m - 1; k++) for (i = 0; i < n; i++) { a = rows[k][i]; b = rows[k + 1][i]; cc = rows[k + 1][i + 1]; d = rows[k][i + 1]; this.i.push(a, b, cc, a, cc, d); }
    if (top[0] > 1e-4 && o.cap !== false) {
      ck = o.top ? rgb(o.top) : (o.cols && o.cols[m - 1] ? rgb(o.cols[m - 1]) : c);
      mid = this._v(L, x, y + top[1], z, 0, 1, 0, 0, 1, 0, ck); cap = [];
      for (i = 0; i <= n; i++) { th = i / n * TAU; cap.push(this._v(L, x + Math.cos(th) * top[0], y + top[1], z + Math.sin(th) * top[0], 0, 1, 0, Math.cos(th), 0.5, Math.sin(th), ck)); }
      for (i = 0; i < n; i++) this.i.push(mid, cap[i + 1], cap[i]);
    }
    return this;
  };
  Kit.prototype.quad = function (q, col, o) {
    var c = rgb(col), a = [], k, was = this.line, e1 = new T.Vector3(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]), e2 = new T.Vector3(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]);
    e1.cross(e2).normalize(); this.line = o && o.line ? o.line : 0;
    for (k = 0; k < 4; k++) a.push(this._v(null, q[k][0], q[k][1], q[k][2], e1.x, e1.y, e1.z, e1.x, e1.y, e1.z, c));
    this.i.push(a[0], a[1], a[2], a[0], a[2], a[3]); this.line = was; return this;
  };
  Kit.prototype.tris = function () { return this.i.length / 3; };
  Kit.prototype.geometry = function () {
    var g = new T.BufferGeometry(), nv = this.p.length / 3;
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('ink', new T.Float32BufferAttribute(this.o, 3));
    g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };

  var toon = null, ink = null, glass = null, uLine = { value: 0.011 };
  function toonMat() { return toon || (toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: WP.Figure.toonRamp() })); }
  function inkMat() {
    if (ink) return ink;
    ink = new T.MeshBasicMaterial({ color: new T.Color(WP.Figure.INK).convertSRGBToLinear(), side: T.BackSide });
    ink.onBeforeCompile = function (sh) {
      sh.uniforms.uLine = uLine;
      sh.vertexShader = 'uniform float uLine;\nattribute vec3 ink;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed += ink * uLine;');
    };
    return ink;
  }
  // mesh(): the toon mesh and its ink line. mesh('glass'): one see-through mesh, no line (display cases).
  Kit.prototype.mesh = function (kind) {
    var g = this.geometry(), grp = new T.Group(), m;
    if (kind === 'glass') {
      glass = glass || new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26, depthWrite: false });
      m = new T.Mesh(g, glass); m.renderOrder = 4; grp.add(m); return grp;
    }
    grp.add(new T.Mesh(g, toonMat()));
    if (kind !== 'plain') grp.add(new T.Mesh(g, inkMat()));
    return grp;
  };

  WP.kit = function () { return new Kit(); };
  WP.kit.rgb = rgb; WP.kit.line = uLine;
})();
