/*
 * Wet Paint: the kit for things that stand still (WP.kit). Benches, plinths, pots, shelves and the rest of the museum's
 * furniture are put together in code from a few plain shapes, and every shape drawn into one kit ends up in ONE mesh
 * (one draw call), however many things it holds. js/world.js keeps a kit per room.
 *
 *   var K = WP.kit();
 *   K.box(x, y, z, w, h, d, colour, opts)          centre x and z, standing on y. opts: rx, ry, rz (turned about its
 *                                                   own middle), top (another colour for the top), skip ('tb' leaves
 *                                                   out top and bottom: letters from t b s n e w), r (how far its edges
 *                                                   are rounded; big enough boxes are rounded anyway, 0 keeps them sharp)
 *   K.cyl(x, y, z, r0, r1, h, colour, sides, opts)  a post or cone standing on y: r0 at the foot, r1 at the top
 *   K.ball(x, y, z, rx, ry, rz, colour, sides)      centred on (x, y, z)
 *   K.lathe(x, y, z, [[r, y], ...], colour, sides)  a turned shape (pot, baluster): its outline from foot to top
 *   K.bar(x0, y0, z0, x1, y1, z1, r, colour, sides) a rod from one point to another
 *   K.quad([a, b, c, d], colour)                    a flat patch (corners anticlockwise seen from its front)
 *   K.at(x, z, turn, function (K) { ... })          draw a thing in its own space: origin moved to (x, 0, z), turned
 *   K.rbox(x, y, z, w, h, d, r, colour, opts)       a box with its edges rounded over by r: cushions, sofas, counter tops
 *   scene.add(K.mesh(kind, tint))                   a Group with the mesh; tint colours the whole room's light
 *   WP.kit.detail = 1.5                             more sides on everything round, and rounded edges on boxes and posts
 *                                                   (set before building; 1 on phones: fewer sides, plain edges)
 *
 * Colours are '#rrggbb' strings from the palette in js/map.js. The shading is the characters' own soft one
 * (WP.Figure.soft), from the scene's lights, with no lines: edges read because they are rounded and catch the light.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, TAU = PI * 2;
  var cache = {}, V = new T.Vector3(), N = new T.Vector3(), E = new T.Euler(), Q = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1), P = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function rgb(hex) { var c = cache[hex]; if (!c) { c = new T.Color(hex).convertSRGBToLinear(); c = cache[hex] = [c.r, c.g, c.b]; } return c; }

  function sides(n, r) { return Math.min(44, Math.round(n * (r > 0.09 ? WP.kit.detail : 1) * (r > 0.22 && n > 8 ? (r > 0.4 ? 1.9 : 1.5) : 1))); }     // small knobs keep the few they have

  function Kit() { this.p = []; this.n = []; this.c = []; this.i = []; this.st = []; this.m = null; }
  Kit.prototype.push = function (x, y, z, ry, s) {
    var m = new T.Matrix4(); E.set(0, ry || 0, 0, 'XYZ'); Q.setFromEuler(E); m.compose(P.set(x, y, z), Q, new T.Vector3(s || 1, s || 1, s || 1));
    if (this.m) m.premultiply(this.m);
    this.st.push(this.m); this.m = m; return this;
  };
  Kit.prototype.pop = function () { this.m = this.st.pop(); return this; };
  Kit.prototype.at = function (x, z, ry, fn, s) { this.push(x, 0, z, ry, s); fn.call(this, this); this.pop(); return this; };
  Kit.prototype._v = function (L, x, y, z, nx, ny, nz, c) {
    V.set(x, y, z); N.set(nx, ny, nz);
    if (L) { V.applyMatrix4(L); N.transformDirection(L); }
    if (this.m) { V.applyMatrix4(this.m); N.transformDirection(this.m); }
    N.normalize(); this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  };
  function local(o, x, y, z) {               // a shape's own turn, about the point (x, y, z)
    if (!o || !(o.rx || o.ry || o.rz)) return null;
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E);
    return new T.Matrix4().compose(P.set(x, y, z), Q, ONE);
  }

  // A box is six faces; with a radius, each face is drawn in from its edges and the gaps are filled by twelve strips and
  // eight corners that run from one face's normal to the next, so the edge looks round however flat the strip is.
  var FACE = [[1, 1], [1, -1], [2, 1], [2, -1], [0, 1], [0, -1]], LETTERS = 'tbsnew';      // which way each looks: [axis, sign]
  Kit.prototype.rbox = function (x, y, z, w, h, d, r, col, o) {
    o = o || {};
    var c = rgb(col), ct = o.top ? rgb(o.top) : c, L = local(o, x, y + h / 2, z), cy = y + h / 2, H = [w / 2, h / 2, d / 2], mid = L ? [0, 0, 0] : [x, cy, z], self = this, id = {}, off = {}, a, b, e, s, t, u;
    r = Math.min(r, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9); (o.skip || '').split('').forEach(function (l) { var f = FACE[LETTERS.indexOf(l)]; off[f[0] + ',' + f[1]] = 1; }); if (o.flat) off['1,-1'] = 1;
    // the corner of a face: the axis it looks along, and which corner of the box
    function v(ax, q) {
      var k = ax + ':' + q, p, n; if (id[k] !== undefined) return id[k]; p = [0, 1, 2].map(function (i) { return mid[i] + q[i] * (H[i] - (i === ax || off[i + ',' + q[i]] ? 0 : r)); }); n = [0, 0, 0]; n[ax] = q[ax];
      return (id[k] = self._v(L, p[0], p[1], p[2], n[0], n[1], n[2], ax === 1 && q[1] > 0 ? ct : c));
    }
    function put(list, n) {                   // turned round if it would face inwards
      var p = self.p, i = list[0] * 3, j = list[1] * 3, k = list[2] * 3, ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2], vx = p[k] - p[i], vy = p[k + 1] - p[i + 1], vz = p[k + 2] - p[i + 2];
      N.set(n[0], n[1], n[2]); if (L) N.transformDirection(L); if (self.m) N.transformDirection(self.m);
      if ((uy * vz - uz * vy) * N.x + (uz * vx - ux * vz) * N.y + (ux * vy - uy * vx) * N.z < 0) list.reverse();
      self.i.push(list[0], list[1], list[2]); if (list.length > 3) self.i.push(list[0], list[2], list[3]);
    }
    function at(ax, s, i, t, j, u) { var q = [0, 0, 0]; q[ax] = s; q[i] = t; q[j] = u; return q; }
    for (a = 0; a < 6; a++) { e = FACE[a]; if (off[e[0] + ',' + e[1]]) continue; s = (e[0] + 1) % 3; t = (e[0] + 2) % 3; b = [0, 0, 0]; b[e[0]] = e[1]; put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (m) { return v(e[0], at(e[0], e[1], s, m[0], t, m[1])); }), b); }
    if (r < 0.0015) return this;
    for (a = 0; a < 3; a++) for (s = -1; s < 2; s += 2) for (t = -1; t < 2; t += 2) {          // the strip along axis a, between the faces that look along the other two
      b = (a + 1) % 3; e = (a + 2) % 3; if (off[b + ',' + s] || off[e + ',' + t]) continue; u = [0, 0, 0]; u[b] = s; u[e] = t;
      put([v(b, at(a, -1, b, s, e, t)), v(b, at(a, 1, b, s, e, t)), v(e, at(a, 1, b, s, e, t)), v(e, at(a, -1, b, s, e, t))], u);
    }
    for (s = -1; s < 2; s += 2) for (t = -1; t < 2; t += 2) for (u = -1; u < 2; u += 2) { if (off['0,' + s] || off['1,' + t] || off['2,' + u]) continue; b = [s, t, u]; put([v(0, b), v(1, b), v(2, b)], b); }
    return this;
  };
  Kit.prototype.box = function (x, y, z, w, h, d, col, o) {
    var lo = Math.min(w, h, d), r = o && o.r !== undefined ? o.r : WP.kit.detail > 1 && lo >= 0.045 && Math.max(w, h, d) > 0.2 ? Math.min(0.022, lo * 0.22) : 0;
    return this.rbox(x, y, z, w, h, d, r, col, o);
  };
  Kit.prototype._cyl = function (L, x, y, z, r0, r1, h, c, ct, n, o) {
    var self = this, sx = o.sx || 1, sz = o.sz || 1, slope = (r0 - r1) / h, nl = 1 / Math.sqrt(1 + slope * slope), i, a, b, m, cap = o.cap !== false && r1 > 1e-4;
    var e = cap && WP.kit.detail > 1 && r1 > 0.09 ? Math.min(0.018, h * 0.3, r1 * 0.25) : 0;           // how far the rim is rounded
    function ring(r, yy, out, up, col) { var q = [], k, t; for (k = 0; k <= n; k++) { t = k / n * TAU + (o.turn || 0); q.push(self._v(L, x + Math.cos(t) * r * sx, yy, z + Math.sin(t) * r * sz, Math.cos(t) * out, up, Math.sin(t) * out, col)); } return q; }
    function wall(p, q) { for (i = 0; i < n; i++) self.i.push(p[i], q[i], q[i + 1], p[i], q[i + 1], p[i + 1]); }
    a = ring(r0, y, nl, slope * nl, c); b = ring(r1 + slope * e, y + h - e, nl, slope * nl, c); wall(a, b);
    if (cap) { a = ring(r1 - e, y + h, 0, 1, ct); if (e) wall(b, a); m = this._v(L, x, y + h, z, 0, 1, 0, ct); for (i = 0; i < n; i++) this.i.push(m, a[i + 1], a[i]); }
    if (o.bottom && r0 > 1e-4) { a = ring(r0, y, 0, -1, c); m = this._v(L, x, y, z, 0, -1, 0, c); for (i = 0; i < n; i++) this.i.push(m, a[i], a[i + 1]); }
    return this;
  };
  Kit.prototype.cyl = function (x, y, z, r0, r1, h, col, n, o) {
    o = o || {}; var L = local(o, x, y, z);
    return L ? this._cyl(L, 0, 0, 0, r0, r1, h, rgb(col), rgb(o.top || col), sides(n || 10, Math.max(r0, r1)), o) : this._cyl(null, x, y, z, r0, r1, h, rgb(col), rgb(o.top || col), sides(n || 10, Math.max(r0, r1)), o);
  };
  Kit.prototype.bar = function (x0, y0, z0, x1, y1, z1, r, col, n, o) {
    V.set(x1 - x0, y1 - y0, z1 - z0); var len = V.length(); if (len < 1e-5) return this;
    Q.setFromUnitVectors(UP, V.divideScalar(len));
    var L = new T.Matrix4().compose(P.set(x0, y0, z0), Q, ONE); o = o || {}; if (o.bottom === undefined) o.bottom = true;
    return this._cyl(L, 0, 0, 0, r, o.r1 === undefined ? r : o.r1, len, rgb(col), rgb(col), n || 6, o);
  };
  Kit.prototype.ball = function (x, y, z, rx, ry, rz, col, n, o) {
    n = sides(n || 10, Math.max(rx, ry, rz)); o = o || {};
    var m = Math.max(4, Math.round(n * 0.6)), c = rgb(col), i, j, ph, th, sx, sy, sz, rows = [], row, a, b, c2, d, L = local(o, x, y, z);
    if (L) { x = 0; y = 0; z = 0; }
    for (j = 0; j <= m; j++) {
      ph = j / m * PI; row = [];
      for (i = 0; i <= n; i++) {
        th = i / n * TAU; sx = Math.sin(ph) * Math.cos(th); sy = Math.cos(ph); sz = Math.sin(ph) * Math.sin(th);
        row.push(this._v(L, x + sx * rx, y + sy * ry, z + sz * rz, sx / rx, sy / ry, sz / rz, c));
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
    o = o || {}; n = sides(n || 12, 1);
    var c = rgb(col), m = pts.length, k, i, th, rows = [], row, p0, p1, dr, dy, l, nr, ny, a, b, cc, d, ck, mid, cap, top = pts[m - 1], L = local(o, x, y, z);
    if (L) { x = 0; y = 0; z = 0; }
    for (k = 0; k < m; k++) {
      p0 = pts[Math.max(0, k - 1)]; p1 = pts[Math.min(m - 1, k + 1)]; dr = p1[0] - p0[0]; dy = p1[1] - p0[1]; l = Math.sqrt(dr * dr + dy * dy) || 1; nr = dy / l; ny = -dr / l;
      ck = o.cols && o.cols[k] ? rgb(o.cols[k]) : c; row = [];
      for (i = 0; i <= n; i++) { th = i / n * TAU; row.push(this._v(L, x + Math.cos(th) * pts[k][0], y + pts[k][1], z + Math.sin(th) * pts[k][0], Math.cos(th) * nr, ny, Math.sin(th) * nr, ck)); }
      rows.push(row);
    }
    for (k = 0; k < m - 1; k++) for (i = 0; i < n; i++) { a = rows[k][i]; b = rows[k + 1][i]; cc = rows[k + 1][i + 1]; d = rows[k][i + 1]; this.i.push(a, b, cc, a, cc, d); }
    if (top[0] > 1e-4 && o.cap !== false) {
      ck = o.top ? rgb(o.top) : (o.cols && o.cols[m - 1] ? rgb(o.cols[m - 1]) : c);
      mid = this._v(L, x, y + top[1], z, 0, 1, 0, ck); cap = [];
      for (i = 0; i <= n; i++) { th = i / n * TAU; cap.push(this._v(L, x + Math.cos(th) * top[0], y + top[1], z + Math.sin(th) * top[0], 0, 1, 0, ck)); }
      for (i = 0; i < n; i++) this.i.push(mid, cap[i + 1], cap[i]);
    }
    return this;
  };
  Kit.prototype.quad = function (q, col) {
    var c = rgb(col), a = [], k, e1 = new T.Vector3(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]), e2 = new T.Vector3(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]);
    e1.cross(e2).normalize();
    for (k = 0; k < 4; k++) a.push(this._v(null, q[k][0], q[k][1], q[k][2], e1.x, e1.y, e1.z, c));
    this.i.push(a[0], a[1], a[2], a[0], a[2], a[3]); return this;
  };
  Kit.prototype.tris = function () { return this.i.length / 3; };
  Kit.prototype.geometry = function (from) {
    var g = new T.BufferGeometry(), nv = this.p.length / 3, l, k;
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    if (from !== undefined) { l = new Uint8Array(nv); for (k = from; k < this.i.length; k++) l[this.i[k]] = 1; g.setAttribute('loose', new T.BufferAttribute(l, 1)); }
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };

  var mats = {}, glass = null;
  function matOf(tint, clear) { tint = tint || '#ffffff'; var k = tint + (clear ? '+' : ''); return mats[k] || (mats[k] = WP.Figure.soft({ vertexColors: true, gloss: 0.12, clear: clear, color: new T.Color(tint).convertSRGBToLinear() })); }
  // mesh('glass'): one see-through mesh (display cases). from: what was drawn from that corner on may be cut away in front of the player (Fig.soft, clear)
  Kit.prototype.mesh = function (kind, tint, from) {
    var g = this.geometry(from), grp = new T.Group(), m;
    if (kind === 'glass') {
      glass = glass || new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false });
      m = new T.Mesh(g, glass); m.renderOrder = 4; grp.add(m); return grp;
    }
    grp.add(new T.Mesh(g, matOf(tint, from !== undefined))); return grp;
  };
  // heights(under, from, fn): fn(x0, z0, x1, z1, top) for every triangle that starts below `under` metres (skipping the first `from` corners), so the camera knows what is tall
  Kit.prototype.heights = function (under, from, fn) {
    var p = this.p, i = this.i, k, a, b, c;
    for (k = from || 0; k < i.length; k += 3) {
      a = i[k] * 3; b = i[k + 1] * 3; c = i[k + 2] * 3;
      if (Math.min(p[a + 1], p[b + 1], p[c + 1]) > under) continue;
      fn(Math.min(p[a], p[b], p[c]), Math.min(p[a + 2], p[b + 2], p[c + 2]), Math.max(p[a], p[b], p[c]), Math.max(p[a + 2], p[b + 2], p[c + 2]), Math.max(p[a + 1], p[b + 1], p[c + 1]));
    }
  };

  WP.kit = function () { return new Kit(); };
  WP.kit.rgb = rgb; WP.kit.detail = 1.5;
})();
