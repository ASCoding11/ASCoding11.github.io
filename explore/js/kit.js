/*
 * Explore: the building kit (see explore/ in README.md). It began as the intro film's (intro/kit.js) and has gone its own way since:
 * changes to one are not needed in the other.
 *
 * Every hand-made building, tree and lamp post is made here from numbers: no model files, no photographs. This file only makes
 * shapes (positions, normals, texture coordinates and a tint per corner) and never touches the page or the
 * graphics card, so it runs the same in a Web Worker (worker.js) or on the page itself.
 *
 * A Builder collects triangles into named buckets, one per material ("lime" for limestone walls, "slate" for
 * roofs, "glass" and so on; surfaces.js holds the list and what each looks like). Shapes are written in the local
 * space of whatever is being built (metres; x to the right, y up, z out of the wall towards the viewer) and
 * placed with push() / move() / turn() / pop().
 *
 * Texture coordinates are worked out from where a face ends up in the world: u runs level along the face and
 * v runs up it, both in metres divided by the bucket's tile size (SIZES). So courses of stone stay level and
 * line up round corners, and roofs get their slates the right size whatever the pitch.
 */
(function (G) {
  'use strict';
  var THREE = G.THREE;
  var K = {};
  var PI = Math.PI, TAU = PI * 2;

  // metres covered by one repeat of each bucket's texture
  var SIZES = K.SIZES = {
    lime: 2.4, trim: 1.6, sand: 3.2, schist: 3.0, slate: 2.4, tile: 2.4, lead: 1.5, glass: 0.9, pane: 1.2,
    wood: 1.2, paint: 1.0, iron: 1.0, bronze: 1.0, gold: 1.0, lawn: 5.0, pathC: 3.0, pathB: 3.2, bark: 1.5,
    dark: 1.0, brick: 1.6, gravel: 2.0
  };

  /* ---------- random numbers and noise (seeded: the same film every time) ---------- */
  function RNG(seed) {
    var s = (seed >>> 0) || 1;
    var f = function () {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = function (a, b) { return a + (b - a) * f(); };
    f.int = function (a, b) { return a + Math.floor(f() * (b - a + 1)); };
    f.pick = function (arr) { return arr[Math.floor(f() * arr.length)]; };
    f.sign = function () { return f() < 0.5 ? -1 : 1; };
    return f;
  }
  K.RNG = RNG;
  function hash2(x, y) {
    var h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct) {
    var s = 0, a = 0.5, n = 0;
    for (var i = 0; i < (oct || 4); i++) { s += a * vnoise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
    return s / n;
  }
  K.vnoise = vnoise; K.fbm = fbm;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  K.clamp = clamp; K.lerp = lerp; K.sstep = sstep;

  /* ---------- a growable set of corners for one bucket ---------- */
  function Buf() {
    this.n = 0; this.cap = 3072;
    this.p = new Float32Array(this.cap * 3); this.nr = new Float32Array(this.cap * 3);
    this.uv = new Float32Array(this.cap * 2); this.c = new Uint8Array(this.cap * 4);
  }
  Buf.prototype.need = function (k) {
    if (this.n + k <= this.cap) return;
    var cap = this.cap; while (cap < this.n + k) cap *= 2;
    var p = new Float32Array(cap * 3), nr = new Float32Array(cap * 3), uv = new Float32Array(cap * 2), c = new Uint8Array(cap * 4);
    p.set(this.p.subarray(0, this.n * 3)); nr.set(this.nr.subarray(0, this.n * 3));
    uv.set(this.uv.subarray(0, this.n * 2)); c.set(this.c.subarray(0, this.n * 4));
    this.p = p; this.nr = nr; this.uv = uv; this.c = c; this.cap = cap;
  };

  /* ---------- the builder ---------- */
  function Builder(detail) {
    this.bufs = {};
    this.m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];   // 3 x 4, row-major: rotation (with scale) and translation
    this.stack = [];
    this.key = 'lime'; this.buf = null;
    this.cr = 255; this.cg = 255; this.cb = 255; this.ca = 255;
    this.detail = detail === undefined ? 2 : detail;   // 2 high, 1 medium, 0 low
    this.uvo = 0; this.uvp = 0;                        // a shift of the texture, so repeats don't line up between parts
    this.flip = false;
    this.set('lime');
  }
  K.Builder = Builder;
  var Bp = Builder.prototype;
  // which bucket the next shapes go in. Buckets are kept apart by group too (group('harper') then set('lime') fills
  // "harper:lime"), so a part of the set that is out of view can be skipped whole when the film is drawn.
  Bp.set = function (key) { this.key = key; var id = this.grp ? this.grp + ':' + key : key; this.buf = this.bufs[id] || (this.bufs[id] = new Buf()); this.size = SIZES[key] || 1; return this; };
  Bp.group = function (g) { this.grp = g; return this.set(this.key); };
  Bp.tint = function (r, g, b, a) { this.cr = clamp(Math.round(r * 255), 0, 255); this.cg = clamp(Math.round((g === undefined ? r : g) * 255), 0, 255); this.cb = clamp(Math.round((b === undefined ? r : b) * 255), 0, 255); this.ca = a === undefined ? 255 : clamp(Math.round(a * 255), 0, 255); return this; };
  Bp.push = function () { this.stack.push(this.m.slice(), this.key, this.cr, this.cg, this.cb, this.ca, this.uvo, this.uvp); return this; };
  Bp.pop = function () {
    var s = this.stack;
    this.uvp = s.pop(); this.uvo = s.pop(); this.ca = s.pop(); this.cb = s.pop(); this.cg = s.pop(); this.cr = s.pop();
    this.set(s.pop()); this.m = s.pop(); return this;
  };
  Bp.move = function (x, y, z) {
    var m = this.m;
    m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z;
    return this;
  };
  function mul3(m, r) {   // m (3x4) times rotation r (3x3, row-major), in place
    for (var i = 0; i < 3; i++) {
      var a = m[i * 4], b = m[i * 4 + 1], c = m[i * 4 + 2];
      m[i * 4] = a * r[0] + b * r[3] + c * r[6]; m[i * 4 + 1] = a * r[1] + b * r[4] + c * r[7]; m[i * 4 + 2] = a * r[2] + b * r[5] + c * r[8];
    }
  }
  Bp.turn = function (a) { var c = Math.cos(a), s = Math.sin(a); mul3(this.m, [c, 0, s, 0, 1, 0, -s, 0, c]); return this; };    // about y
  Bp.pitch = function (a) { var c = Math.cos(a), s = Math.sin(a); mul3(this.m, [1, 0, 0, 0, c, -s, 0, s, c]); return this; };   // about x
  Bp.roll = function (a) { var c = Math.cos(a), s = Math.sin(a); mul3(this.m, [c, -s, 0, s, c, 0, 0, 0, 1]); return this; };    // about z
  Bp.scale = function (x, y, z) { if (y === undefined) { y = x; z = x; } mul3(this.m, [x, 0, 0, 0, y, 0, 0, 0, z]); return this; };
  Bp.mirror = function () { mul3(this.m, [-1, 0, 0, 0, 1, 0, 0, 0, 1]); this.flipToggle = !this.flipToggle; return this; };
  // where a local point lands in the world
  Bp.world = function (x, y, z) { var m = this.m; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; };

  // one flat triangle, anticlockwise seen from outside; texture coordinates from the face's place in the world
  Bp.tri = function (ax, ay, az, bx, by, bz, cx, cy, cz) {
    var m = this.m, B = this.buf; B.need(3);
    var det = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
    var x0 = m[0] * ax + m[1] * ay + m[2] * az + m[3], y0 = m[4] * ax + m[5] * ay + m[6] * az + m[7], z0 = m[8] * ax + m[9] * ay + m[10] * az + m[11];
    var x1 = m[0] * bx + m[1] * by + m[2] * bz + m[3], y1 = m[4] * bx + m[5] * by + m[6] * bz + m[7], z1 = m[8] * bx + m[9] * by + m[10] * bz + m[11];
    var x2 = m[0] * cx + m[1] * cy + m[2] * cz + m[3], y2 = m[4] * cx + m[5] * cy + m[6] * cz + m[7], z2 = m[8] * cx + m[9] * cy + m[10] * cz + m[11];
    if (det < 0) { var t; t = x1; x1 = x2; x2 = t; t = y1; y1 = y2; y2 = t; t = z1; z1 = z2; z2 = t; }   // a mirrored part: keep the outside out
    var ux = x1 - x0, uy = y1 - y0, uz = z1 - z0, vx = x2 - x0, vy = y2 - y0, vz = z2 - z0;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-12) return;
    nx /= l; ny /= l; nz /= l;
    // u level along the face, v up it
    var tx, tz, bx2, by2, bz2;
    if (ny > 0.9995 || ny < -0.9995) { tx = 1; tz = 0; bx2 = 0; by2 = 0; bz2 = 1; }
    else { var h = Math.sqrt(nx * nx + nz * nz); tx = nz / h; tz = -nx / h; bx2 = -ny * nx / h; by2 = h; bz2 = -ny * nz / h; }
    var s = 1 / this.size, n = B.n, p = B.p, nr = B.nr, uv = B.uv, c = B.c, o = this.uvo, o2 = this.uvp;
    p[n * 3] = x0; p[n * 3 + 1] = y0; p[n * 3 + 2] = z0; p[n * 3 + 3] = x1; p[n * 3 + 4] = y1; p[n * 3 + 5] = z1; p[n * 3 + 6] = x2; p[n * 3 + 7] = y2; p[n * 3 + 8] = z2;
    for (var i = 0; i < 3; i++) { nr[(n + i) * 3] = nx; nr[(n + i) * 3 + 1] = ny; nr[(n + i) * 3 + 2] = nz; c[(n + i) * 4] = this.cr; c[(n + i) * 4 + 1] = this.cg; c[(n + i) * 4 + 2] = this.cb; c[(n + i) * 4 + 3] = this.ca; }
    uv[n * 2] = (x0 * tx + z0 * tz) * s + o; uv[n * 2 + 1] = (x0 * bx2 + y0 * by2 + z0 * bz2) * s + o2;
    uv[n * 2 + 2] = (x1 * tx + z1 * tz) * s + o; uv[n * 2 + 3] = (x1 * bx2 + y1 * by2 + z1 * bz2) * s + o2;
    uv[n * 2 + 4] = (x2 * tx + z2 * tz) * s + o; uv[n * 2 + 5] = (x2 * bx2 + y2 * by2 + z2 * bz2) * s + o2;
    B.n = n + 3;
  };
  Bp.quad = function (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
    this.tri(ax, ay, az, bx, by, bz, cx, cy, cz); this.tri(ax, ay, az, cx, cy, cz, dx, dy, dz);
  };
  // one corner with its own normal and texture coordinates (for rounded things, leaves and grass)
  Bp.vert = function (x, y, z, nx, ny, nz, u, v) {
    var m = this.m, B = this.buf; B.need(1);
    var n = B.n, p = B.p, nr = B.nr;
    p[n * 3] = m[0] * x + m[1] * y + m[2] * z + m[3]; p[n * 3 + 1] = m[4] * x + m[5] * y + m[6] * z + m[7]; p[n * 3 + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    var a = m[0] * nx + m[1] * ny + m[2] * nz, b = m[4] * nx + m[5] * ny + m[6] * nz, c = m[8] * nx + m[9] * ny + m[10] * nz, l = Math.sqrt(a * a + b * b + c * c) || 1;
    nr[n * 3] = a / l; nr[n * 3 + 1] = b / l; nr[n * 3 + 2] = c / l;
    B.uv[n * 2] = u; B.uv[n * 2 + 1] = v;
    B.c[n * 4] = this.cr; B.c[n * 4 + 1] = this.cg; B.c[n * 4 + 2] = this.cb; B.c[n * 4 + 3] = this.ca;
    B.n = n + 1;
  };

  /* ---------- solid shapes ---------- */
  // a box between two corners; skip is a string of faces to leave out: any of x X y Y z Z (small letter = low side)
  Bp.box = function (x0, y0, z0, x1, y1, z1, skip) {
    skip = skip || '';
    if (skip.indexOf('Z') < 0) this.quad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
    if (skip.indexOf('z') < 0) this.quad(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
    if (skip.indexOf('X') < 0) this.quad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
    if (skip.indexOf('x') < 0) this.quad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
    if (skip.indexOf('Y') < 0) this.quad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0);
    if (skip.indexOf('y') < 0) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
    return this;
  };
  // a box that narrows to its top (a plinth, a merlon cap, a stage of a buttress)
  Bp.taper = function (x0, y0, z0, x1, y1, z1, dx, dz, skip) {
    skip = skip || '';
    var a0 = x0 + dx, a1 = x1 - dx, c0 = z0 + dz, c1 = z1 - dz;
    if (skip.indexOf('Z') < 0) this.quad(x0, y0, z1, x1, y0, z1, a1, y1, c1, a0, y1, c1);
    if (skip.indexOf('z') < 0) this.quad(x1, y0, z0, x0, y0, z0, a0, y1, c0, a1, y1, c0);
    if (skip.indexOf('X') < 0) this.quad(x1, y0, z1, x1, y0, z0, a1, y1, c0, a1, y1, c1);
    if (skip.indexOf('x') < 0) this.quad(x0, y0, z0, x0, y0, z1, a0, y1, c1, a0, y1, c0);
    if (skip.indexOf('Y') < 0) this.quad(a0, y1, c1, a1, y1, c1, a1, y1, c0, a0, y1, c0);
    if (skip.indexOf('y') < 0) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
    return this;
  };
  // a regular prism with n flat sides about the y axis (r0 at the bottom, r1 at the top); rot turns the first corner
  Bp.prism = function (n, r0, r1, y0, y1, rot, caps) {
    rot = rot || 0; caps = caps === undefined ? 'Y' : caps;
    for (var i = 0; i < n; i++) {
      var a = rot + i / n * TAU, b = rot + (i + 1) / n * TAU;
      var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      if (r1 > 1e-6) this.quad(r0 * sa, y0, r0 * ca, r0 * sb, y0, r0 * cb, r1 * sb, y1, r1 * cb, r1 * sa, y1, r1 * ca);
      else this.tri(r0 * sa, y0, r0 * ca, r0 * sb, y0, r0 * cb, 0, y1, 0);
      if (caps.indexOf('Y') >= 0 && r1 > 1e-6) this.tri(0, y1, 0, r1 * sa, y1, r1 * ca, r1 * sb, y1, r1 * cb);
      if (caps.indexOf('y') >= 0) this.tri(0, y0, 0, r0 * sb, y0, r0 * cb, r0 * sa, y0, r0 * ca);
    }
    return this;
  };
  // a rounded shape turned about the y axis from a profile [[r, y], ...] going up; smooth unless flat is set
  Bp.lathe = function (prof, seg, flat, rot) {
    rot = rot || 0;
    var i, j, s = 1 / this.size;
    if (flat) {
      for (i = 0; i < seg; i++) {
        var a = rot + i / seg * TAU, b = rot + (i + 1) / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        for (j = 0; j < prof.length - 1; j++) {
          var r0 = prof[j][0], y0 = prof[j][1], r1 = prof[j + 1][0], y1 = prof[j + 1][1];
          if (r0 < 1e-6 && r1 < 1e-6) continue;
          if (r1 < 1e-6) this.tri(r0 * sa, y0, r0 * ca, r0 * sb, y0, r0 * cb, 0, y1, 0);
          else if (r0 < 1e-6) this.tri(0, y0, 0, r1 * sb, y1, r1 * cb, r1 * sa, y1, r1 * ca);
          else this.quad(r0 * sa, y0, r0 * ca, r0 * sb, y0, r0 * cb, r1 * sb, y1, r1 * cb, r1 * sa, y1, r1 * ca);
        }
      }
      return this;
    }
    // smooth: normals from the profile's slope
    var nrm = [], len = [0];
    for (j = 0; j < prof.length; j++) {
      var p0 = prof[Math.max(0, j - 1)], p1 = prof[Math.min(prof.length - 1, j + 1)];
      var dr = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.sqrt(dr * dr + dy * dy) || 1;
      nrm.push([dy / l, -dr / l]);
      if (j) len.push(len[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    }
    for (i = 0; i < seg; i++) {
      var a0 = rot + i / seg * TAU, a1 = rot + (i + 1) / seg * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      for (j = 0; j < prof.length - 1; j++) {
        var q0 = prof[j], q1 = prof[j + 1], n0 = nrm[j], n1 = nrm[j + 1];
        var rm = Math.max(q0[0], q1[0]), u0 = i / seg * TAU * rm * s, u1 = (i + 1) / seg * TAU * rm * s, v0 = len[j] * s, v1 = len[j + 1] * s;
        this.vert(q0[0] * s0, q0[1], q0[0] * c0, n0[0] * s0, n0[1], n0[0] * c0, u0, v0);
        this.vert(q0[0] * s1, q0[1], q0[0] * c1, n0[0] * s1, n0[1], n0[0] * c1, u1, v0);
        this.vert(q1[0] * s1, q1[1], q1[0] * c1, n1[0] * s1, n1[1], n1[0] * c1, u1, v1);
        this.vert(q0[0] * s0, q0[1], q0[0] * c0, n0[0] * s0, n0[1], n0[0] * c0, u0, v0);
        this.vert(q1[0] * s1, q1[1], q1[0] * c1, n1[0] * s1, n1[1], n1[0] * c1, u1, v1);
        this.vert(q1[0] * s0, q1[1], q1[0] * c0, n1[0] * s0, n1[1], n1[0] * c0, u0, v1);
      }
    }
    return this;
  };
  Bp.cyl = function (r0, r1, y0, y1, seg, flat) { return this.lathe([[r0, y0], [r1, y1]], seg, flat); };
  Bp.ball = function (r, seg, sy) {
    var prof = [], n = Math.max(3, seg >> 1);
    for (var i = 0; i <= n; i++) { var a = -PI / 2 + i / n * PI; prof.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * (sy || 1)]); }
    prof[0][0] = 0; prof[n][0] = 0;
    return this.lathe(prof, seg);
  };
  // a skin over rings: each ring is { p: [x,y,z], r: [rx, ry] (or a number), t: [dx,dy,dz] (which way the spine runs) }.
  // Smooth. Used for branches, and for anything animal.
  Bp.loft = function (rings, seg, opts) {
    opts = opts || {};
    var pts = [], i, j, s = 1 / this.size;
    var ux = 0, uy = 1, uz = 0;
    for (i = 0; i < rings.length; i++) {
      var R = rings[i], t = R.t;
      if (!t) { var a = rings[Math.max(0, i - 1)].p, b = rings[Math.min(rings.length - 1, i + 1)].p; t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; }
      var tl = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
      // a frame across the spine that doesn't twist: carry the last "up" along
      var d = ux * t[0] + uy * t[1] + uz * t[2]; var vx = ux - d * t[0], vy = uy - d * t[1], vz = uz - d * t[2], vl = Math.hypot(vx, vy, vz);
      if (vl < 1e-4) { vx = 1 - t[0] * t[0]; vy = -t[0] * t[1]; vz = -t[0] * t[2]; vl = Math.hypot(vx, vy, vz) || 1; }
      vx /= vl; vy /= vl; vz /= vl; ux = vx; uy = vy; uz = vz;
      var wx = vy * t[2] - vz * t[1], wy = vz * t[0] - vx * t[2], wz = vx * t[1] - vy * t[0];   // this way round, so that the skin faces outwards
      var rx = typeof R.r === 'number' ? R.r : R.r[0], ry = typeof R.r === 'number' ? R.r : R.r[1];
      var ring = [];
      for (j = 0; j <= seg; j++) {
        var an = j / seg * TAU, ca = Math.cos(an), sa = Math.sin(an);
        var sh = R.shape ? R.shape(an) : 1;
        var ox = (wx * ca * rx + vx * sa * ry) * sh, oy = (wy * ca * rx + vy * sa * ry) * sh, oz = (wz * ca * rx + vz * sa * ry) * sh;
        var nx = wx * ca / rx + vx * sa / ry, ny = wy * ca / rx + vy * sa / ry, nz = wz * ca / rx + vz * sa / ry;
        ring.push([R.p[0] + ox, R.p[1] + oy, R.p[2] + oz, nx, ny, nz]);
      }
      pts.push(ring);
    }
    var vv = 0, rmx = 0.05;
    for (i = 0; i < rings.length; i++) rmx = Math.max(rmx, typeof rings[i].r === 'number' ? rings[i].r : (rings[i].r[0] + rings[i].r[1]) / 2);
    var cuAll = opts.uRep || Math.max(1, Math.round(TAU * rmx * s));
    for (i = 0; i < rings.length - 1; i++) {
      var A = pts[i], B2 = pts[i + 1];
      var dl = Math.hypot(rings[i + 1].p[0] - rings[i].p[0], rings[i + 1].p[1] - rings[i].p[1], rings[i + 1].p[2] - rings[i].p[2]);
      var v0 = vv * s, v1 = (vv + dl) * s, cu = cuAll; vv += dl;
      for (j = 0; j < seg; j++) {
        var a0 = A[j], a1 = A[j + 1], b0 = B2[j], b1 = B2[j + 1], u0 = j / seg * cu, u1 = (j + 1) / seg * cu;
        this.vert(a0[0], a0[1], a0[2], a0[3], a0[4], a0[5], u0, v0); this.vert(a1[0], a1[1], a1[2], a1[3], a1[4], a1[5], u1, v0); this.vert(b1[0], b1[1], b1[2], b1[3], b1[4], b1[5], u1, v1);
        this.vert(a0[0], a0[1], a0[2], a0[3], a0[4], a0[5], u0, v0); this.vert(b1[0], b1[1], b1[2], b1[3], b1[4], b1[5], u1, v1); this.vert(b0[0], b0[1], b0[2], b0[3], b0[4], b0[5], u0, v1);
      }
    }
    if (opts.capEnd) {
      var L = pts[pts.length - 1], e = rings[rings.length - 1].p;
      for (j = 0; j < seg; j++) this.tri(e[0], e[1], e[2], L[j][0], L[j][1], L[j][2], L[j + 1][0], L[j + 1][1], L[j + 1][2]);
    }
    return this;
  };

  /* ---------- flat outlines (arrays of [x, y], anticlockwise) ---------- */
  function area(p) { var a = 0; for (var i = 0, n = p.length; i < n; i++) { var q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
  function rectPts(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function shift(p, dx, dy) { return p.map(function (q) { return [q[0] + dx, q[1] + dy]; }); }
  function circlePts(cx, cy, r, n) { var p = []; for (var i = 0; i < n; i++) { var a = i / n * TAU; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
  // a foiled circle (a quatrefoil with lobes = 4): the outline of `lobes` circles set round a centre
  function foilPts(cx, cy, r, lobes, n) {
    var c = r * 0.5, rho = r * 0.5, p = [];
    n = n || lobes * 8;
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, best = r * 0.2;
      for (var k = 0; k < lobes; k++) {
        var d = a - (k / lobes * TAU + PI / 2), sd = Math.sin(d), cd = Math.cos(d), q = rho * rho - c * c * sd * sd;
        if (q >= 0 && cd > 0) best = Math.max(best, c * cd + Math.sqrt(q));
      }
      p.push([cx + Math.cos(a) * best, cy + Math.sin(a) * best]);
    }
    return p;
  }
  // An arch: { w, h } is the whole opening (h to the point); type 'two' is a pointed arch of two arcs (k = radius /
  // width: 1 is the classic pointed arch, 0.5 a round one, more is a lancet), 'four' a low Tudor arch of four arcs
  // (rise = how far the point stands above the springing), 'flat' a plain rectangle.
  function Arch(o) {
    var w = o.w, h = o.h, type = o.type || 'two', half = w / 2, A = { w: w, h: h, type: type };
    if (type === 'flat') {
      A.spring = h; A.yAt = function () { return h; };
      A.head = function () { return [[half, h], [-half, h]]; };
    } else if (type === 'two') {
      var r = (o.k || 1) * w, rise = Math.sqrt(Math.max(0, r * r - (r - half) * (r - half)));
      var sp = A.spring = h - rise, cx = r - half;
      A.yAt = function (x) { var ax = Math.abs(x); if (ax >= half) return sp; var d = ax + cx; return sp + Math.sqrt(Math.max(0, r * r - d * d)); };
      A.head = function (seg) {
        var p = [], a0 = Math.acos(clamp((half + cx) / r, -1, 1)), a1 = Math.acos(clamp(cx / r, -1, 1)), i;
        for (i = 0; i <= seg; i++) { var a = lerp(a0, a1, i / seg); p.push([-cx + Math.cos(a) * r, sp + Math.sin(a) * r]); }
        for (i = seg - 1; i >= 0; i--) { var b = lerp(a0, a1, i / seg); p.push([cx - Math.cos(b) * r, sp + Math.sin(b) * r]); }
        return p;
      };
    } else {   // four-centred
      var rs = o.rise || w * 0.28, r1 = (o.r1 || 0.2) * w, phi = (o.phi || 62) * PI / 180;
      var sp4 = A.spring = h - rs, c1x = -half + r1, dxx = -Math.cos(phi), dyy = Math.sin(phi);
      var ax0 = 0 - c1x, ay0 = rs, ad = ax0 * dxx + ay0 * dyy;
      var r2 = (ax0 * ax0 + ay0 * ay0 - 2 * r1 * ad + r1 * r1) / (2 * (r1 - ad));
      var c2x = c1x - (r2 - r1) * dxx, c2y = sp4 - (r2 - r1) * dyy, jx = c1x + r1 * dxx;
      A.yAt = function (x) {
        var ax = -Math.abs(x); if (ax <= -half) return sp4;
        if (ax < jx) return sp4 + Math.sqrt(Math.max(0, r1 * r1 - (ax - c1x) * (ax - c1x)));
        return c2y + Math.sqrt(Math.max(0, r2 * r2 - (ax - c2x) * (ax - c2x)));
      };
      A.head = function (seg) {
        var L = [], i, n1 = Math.max(2, Math.round(seg * 0.4)), n2 = Math.max(2, seg - n1);
        for (i = 0; i <= n1; i++) { var a = PI - phi * i / n1; L.push([c1x + Math.cos(a) * r1, sp4 + Math.sin(a) * r1]); }
        var b0 = Math.atan2(sp4 + r1 * dyy - c2y, jx - c2x), b1 = Math.atan2(sp4 + rs - c2y, 0 - c2x);
        for (i = 1; i <= n2; i++) { var b = lerp(b0, b1, i / n2); L.push([c2x + Math.cos(b) * r2, c2y + Math.sin(b) * r2]); }
        var p = [];
        for (i = 0; i < L.length; i++) p.push([-L[i][0], L[i][1]]);          // right side, springing to point
        for (i = L.length - 2; i >= 0; i--) p.push([L[i][0], L[i][1]]);      // left side, point to springing
        return p;
      };
    }
    // the whole opening, standing on y = 0 and centred on x = 0
    A.outline = function (seg) { var p = [[-half, 0], [half, 0]]; if (A.spring > 1e-6 || type === 'flat') { } return p.concat(A.head(seg || 10)); };
    return A;
  }
  K.Arch = Arch; K.rectPts = rectPts; K.circlePts = circlePts; K.foilPts = foilPts; K.shift = shift;
  // an opening's outline at (x, y) with its jambs: Arch.outline starts and ends on the sill
  function openingPts(o, seg) {
    var A = Arch(o), p = A.outline(seg);
    if (o.type === 'flat') p = rectPts(-o.w / 2, 0, o.w / 2, o.h);
    return shift(p, o.x || 0, o.y || 0);
  }
  K.openingPts = openingPts;
  // grow (d > 0) or shrink an outline by d, corners mitred
  function offsetPts(p, d) {
    var n = p.length, out = [], sgn = area(p) >= 0 ? 1 : -1;
    for (var i = 0; i < n; i++) {
      var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      var e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1];
      var l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
      var n1x = e1y / l1 * sgn, n1y = -e1x / l1 * sgn, n2x = e2y / l2 * sgn, n2y = -e2x / l2 * sgn;
      var mx = n1x + n2x, my = n1y + n2y, ml = Math.hypot(mx, my);
      if (ml < 1e-6) { out.push([b[0] + n1x * d, b[1] + n1y * d]); continue; }
      mx /= ml; my /= ml;
      var k = d / Math.max(0.35, mx * n1x + my * n1y);
      out.push([b[0] + mx * k, b[1] + my * k]);
    }
    return out;
  }
  K.offsetPts = offsetPts;

  // A flat outline with holes, pushed out from z0 (back) to z1 (front). o: { back, front (default on), sides (the
  // outer edge, default on), holes (the holes' inner faces, default on), holeTint (how much darker those are),
  // chamfer (a cut along the front edges, in metres) }
  Bp.extrude = function (outline, holes, z0, z1, o) {
    o = o || {}; holes = holes || [];
    var V2 = THREE.Vector2, i, j, k;
    if (area(outline) < 0) outline = outline.slice().reverse();
    holes = holes.map(function (h) { return area(h) > 0 ? h.slice().reverse() : h; });
    var ch = o.chamfer || 0, fo = outline, fh = holes;
    if (ch > 0) { fo = offsetPts(outline, -ch); fh = holes.map(function (h) { return offsetPts(h, -ch); }); }   // holes run clockwise, so -ch grows them
    if (o.front !== false || o.back) {
      var con = fo.map(function (p) { return new V2(p[0], p[1]); }), hs = fh.map(function (h) { return h.map(function (p) { return new V2(p[0], p[1]); }); });
      var all = fo.slice(); for (i = 0; i < fh.length; i++) all = all.concat(fh[i]);
      var faces = THREE.ShapeUtils.triangulateShape(con, hs);
      for (i = 0; i < faces.length; i++) {
        var a = all[faces[i][0]], b = all[faces[i][1]], c = all[faces[i][2]];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0) { var t = b; b = c; c = t; }
        if (o.front !== false) this.tri(a[0], a[1], z1, b[0], b[1], z1, c[0], c[1], z1);
        if (o.back) this.tri(a[0], a[1], z0, c[0], c[1], z0, b[0], b[1], z0);
      }
    }
    var zs = z1 - ch, self = this;
    function sides(p, q) {   // p at the body's edge, q at the (chamfered) front
      for (var m = 0, n = p.length; m < n; m++) {
        var a = p[m], b = p[(m + 1) % n];
        self.quad(a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], zs, a[0], a[1], zs);
        if (ch > 0) { var c = q[m], d = q[(m + 1) % n]; self.quad(a[0], a[1], zs, b[0], b[1], zs, d[0], d[1], z1, c[0], c[1], z1); }
      }
    }
    if (o.sides !== false) sides(outline, fo);
    if (o.holes !== false && holes.length) {
      var keep = [this.cr, this.cg, this.cb], ht = o.holeTint === undefined ? 1 : o.holeTint;
      this.cr = Math.round(keep[0] * ht); this.cg = Math.round(keep[1] * ht); this.cb = Math.round(keep[2] * ht);
      for (k = 0; k < holes.length; k++) sides(holes[k], fh[k]);
      this.cr = keep[0]; this.cg = keep[1]; this.cb = keep[2];
    }
    return this;
  };
  // a moulding: a profile [[z, y], ...] (anticlockwise looking along +x) run along x from x0 to x1
  Bp.run = function (prof, x0, x1, caps) {
    var n = prof.length, i;
    if (area(prof) < 0) prof = prof.slice().reverse();
    for (i = 0; i < n; i++) {
      var a = prof[i], b = prof[(i + 1) % n];
      this.quad(x0, a[1], a[0], x0, b[1], b[0], x1, b[1], b[0], x1, a[1], a[0]);
    }
    if (caps !== false) {
      var con = prof.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), f = THREE.ShapeUtils.triangulateShape(con, []);
      for (i = 0; i < f.length; i++) {
        var p = prof[f[i][0]], q = prof[f[i][1]], r = prof[f[i][2]];
        if ((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) < 0) { var t = q; q = r; r = t; }
        this.tri(x1, p[1], p[0], x1, q[1], q[0], x1, r[1], r[0]);
        this.tri(x0, p[1], p[0], x0, r[1], r[0], x0, q[1], q[0]);
      }
    }
    return this;
  };

  /* ---------- masonry ---------- */
  // A wall along x from 0 to len and up to h, its face at z = 0 and its body going back to -t, with openings cut
  // through it: each { x (centre), y (sill), w, h, type, k, rise } as Arch takes, plus `fill`, a function drawn
  // in the opening (origin at the middle of the sill, on the wall's face). `outline` replaces the plain rectangle
  // (a gable, say). Returns the openings.
  Bp.wall = function (len, h, t, openings, o) {
    o = o || {}; openings = openings || [];
    var out = o.outline || rectPts(0, 0, len, h), seg = o.seg || (this.detail > 1 ? 10 : this.detail > 0 ? 7 : 5), self = this;
    var holes = openings.map(function (op) { return openingPts(op, seg); });
    this.extrude(out, holes, -t, 0, { sides: o.sides !== false, back: !!o.back, holeTint: o.holeTint === undefined ? 0.82 : o.holeTint });
    openings.forEach(function (op) {
      if (!op.fill) return;
      self.push(); self.move(op.x || 0, op.y || 0, 0); op.fill(self, op); self.pop();
    });
    return openings;
  };

  // A Gothic window for an opening { w, h, type, k, rise }: a stone plate pierced with lights (tall ones below,
  // small panels in the head, the way English Perpendicular windows are built), leaded glass behind it, a moulded
  // edge round the opening and a hood mould over it. Origin: the middle of the sill, on the wall's face.
  // o: { lights, transom (0 to 1 up the lights, or 0 for none), recess, hood, sill, lit (0 to 1: lamps on inside) }
  Bp.gothicWindow = function (op, o) {
    o = o || {};
    var d = this.detail, seg = d > 1 ? 12 : d > 0 ? 8 : 5, A = Arch(op), w = op.w, half = w / 2;
    var rec = o.recess === undefined ? 0.26 : o.recess, pd = 0.16, fm = o.frame === undefined ? Math.min(0.14, w * 0.07) : o.frame;
    var n = o.lights || Math.max(1, Math.round(w / 0.75)), mw = Math.min(0.15, w * 0.06 + 0.05), sm = mw * 0.62;
    var lw = (w - 2 * fm - (n - 1) * mw) / n, holes = [], i, x0, x1;
    var keyStone = o.key || 'trim', keyGlass = o.glass || 'glass';
    // the main lights: from the sill to a little under the springing, each with a small pointed head
    var lightTop = Math.max(op.h * 0.45, A.spring - (A.type === 'two' ? 0.0 : 0.05)), hr = lw * 0.62;
    function light(xa, xb, ya, yb, cusp) {
      var lwd = xb - xa, a = Arch({ w: lwd, h: yb - ya, type: 'two', k: cusp ? 0.85 : 1.1 }), p = a.outline(d > 1 ? 6 : 4);
      return shift(p, (xa + xb) / 2, ya);
    }
    for (i = 0; i < n; i++) {
      x0 = -half + fm + i * (lw + mw); x1 = x0 + lw;
      var top = Math.min(lightTop, A.yAt(x0 + 0.001) - fm * 0.8, A.yAt(x1 - 0.001) - fm * 0.8);
      if (A.type === 'flat') top = op.h - fm;
      var tr = o.transom ? fm + (top - fm) * o.transom : 0;
      if (tr) { holes.push(light(x0, x1, fm, tr - sm / 2, true)); holes.push(light(x0, x1, tr + sm / 2, top, true)); }
      else holes.push(light(x0, x1, fm, top, true));
      // panels in the head: two narrow ones above each light, as tall as the arch lets them be
      if (A.type !== 'flat' && n > 1) {
        var pw = (lw - sm) / 2;
        for (var s = 0; s < 2; s++) {
          var px0 = x0 + s * (pw + sm), px1 = px0 + pw, pb = top + mw * 0.9;
          var pt = Math.min(A.yAt(px0), A.yAt(px1)) - fm * 0.9;
          if (pt - pb > pw * 0.9) holes.push(light(px0, px1, pb, pt, false));
        }
      } else if (A.type !== 'flat' && n === 1) { /* a single lancet: its own head is the arch */ }
    }
    if (n === 1 && A.type !== 'flat') { holes = [offsetPts(A.outline(seg), -fm)]; }
    var out = A.outline(seg);
    this.push(); this.set(keyStone);
    // the moulded edge of the opening: one step in from the wall's face
    if (rec > 0.12) {
      this.tint(0.96);
      this.extrude(offsetPts(out, 0.001), [offsetPts(out, -fm * 0.55)], -rec + 0.02, -rec * 0.42, { sides: false, chamfer: d > 0 ? 0.03 : 0 });
    }
    this.tint(1);
    this.extrude(out, holes, -rec - pd, -rec, { sides: false, holeTint: 0.86, chamfer: d > 1 ? 0.022 : 0 });
    // glass, halfway back in the plate
    this.set(keyGlass); this.tint(1, 1, 1, o.lit ? o.lit : 0);
    this.uvo = (hash2(Math.round(this.m[3] * 7), Math.round(this.m[7] * 7 + this.m[11] * 3))) * 3.1; this.uvp = this.uvo * 1.7;
    this.extrude(offsetPts(out, -fm * 0.5), [], -rec - pd, -rec - pd * 0.55, { sides: false });
    this.uvo = 0; this.uvp = 0;
    // the hood mould over the head, and the sill
    this.set(keyStone); this.tint(1);
    if (o.hood !== false && A.type !== 'flat') {
      var hd = A.head(seg), inner = [], outer, band = Math.max(0.09, w * 0.045), drop = Math.min(0.35, A.spring * 0.3);
      inner.push([half, A.spring - drop]); for (i = 0; i < hd.length; i++) inner.push(hd[i]); inner.push([-half, A.spring - drop]);
      var grown = offsetPts([[-half, A.spring - drop - 5], [half, A.spring - drop - 5]].concat(inner.slice(0)), band);
      outer = grown.slice(2);
      var ring = inner.concat(outer.reverse());
      this.extrude(ring, [], 0, 0.075, { chamfer: d > 0 ? 0.02 : 0, back: false });
    } else if (o.hood !== false) {
      this.box(-half - 0.14, op.h + 0.05, 0, half + 0.14, op.h + 0.15, 0.08);
      this.box(-half - 0.14, op.h - 0.22, 0, -half - 0.04, op.h + 0.05, 0.08); this.box(half + 0.04, op.h - 0.22, 0, half + 0.14, op.h + 0.05, 0.08);
    }
    if (o.sill !== false) {
      this.quad(-half - 0.08, -0.14, 0.1, half + 0.08, -0.14, 0.1, half + 0.08, 0.02, -rec, -half - 0.08, 0.02, -rec);
      this.quad(-half - 0.08, -0.2, 0, half + 0.08, -0.2, 0, half + 0.08, -0.14, 0.1, -half - 0.08, -0.14, 0.1);
      this.tri(half + 0.08, -0.2, 0, half + 0.08, 0.02, -rec, half + 0.08, -0.14, 0.1); this.tri(-half - 0.08, -0.2, 0, -half - 0.08, -0.14, 0.1, -half - 0.08, 0.02, -rec);
    }
    this.pop();
    return this;
  };
  // the same as a `fill` for wall(): b.wall(..., [{ x, y, w, h, type, fill: K.gothic({ lights: 3 }) }])
  K.gothic = function (o) { return function (b, op) { b.gothicWindow(op, o); }; };

  // A plain mullioned window (square-headed lights in a stone frame, the everyday window of a Gothic college).
  // o: { lights, rows, recess, hood, lit }
  Bp.mullionWindow = function (op, o) {
    o = o || {};
    var w = op.w, h = op.h, half = w / 2, rec = o.recess === undefined ? 0.2 : o.recess, pd = 0.12, fm = 0.09;
    var n = o.lights || Math.max(1, Math.round(w / 0.62)), rows = o.rows || (h > 2.3 ? 2 : 1), mw = 0.11;
    var lw = (w - 2 * fm - (n - 1) * mw) / n, lh = (h - 2 * fm - (rows - 1) * mw) / rows, holes = [], i, j;
    for (i = 0; i < n; i++) for (j = 0; j < rows; j++) {
      var x0 = -half + fm + i * (lw + mw), y0 = fm + j * (lh + mw);
      if (o.arched && j === rows - 1 && this.detail > 0) holes.push(shift(Arch({ w: lw, h: lh, type: 'four', rise: lw * 0.22 }).outline(5), x0 + lw / 2, y0));
      else holes.push(rectPts(x0, y0, x0 + lw, y0 + lh));
    }
    this.push(); this.set(o.key || 'trim'); this.tint(1);
    this.extrude(rectPts(-half, 0, half, h), holes, -rec - pd, -rec, { sides: false, holeTint: 0.86, chamfer: this.detail > 1 ? 0.018 : 0 });
    this.set(o.glass || 'glass'); this.tint(1, 1, 1, o.lit ? o.lit : 0);
    this.uvo = hash2(Math.round(this.m[3] * 5), Math.round(this.m[7] * 5 + this.m[11] * 3)) * 2.7; this.uvp = this.uvo * 1.3;
    this.quad(-half, 0, -rec - pd * 0.6, half, 0, -rec - pd * 0.6, half, h, -rec - pd * 0.6, -half, h, -rec - pd * 0.6);
    this.uvo = 0; this.uvp = 0;
    this.set(o.key || 'trim'); this.tint(1);
    if (o.hood !== false) {
      this.box(-half - 0.16, h + 0.04, 0, half + 0.16, h + 0.14, 0.07);
      this.box(-half - 0.16, h - 0.3, 0, -half - 0.06, h + 0.04, 0.07); this.box(half + 0.06, h - 0.3, 0, half + 0.16, h + 0.04, 0.07);
    }
    this.quad(-half - 0.06, -0.12, 0.08, half + 0.06, -0.12, 0.08, half + 0.06, 0.02, -rec, -half - 0.06, 0.02, -rec);
    this.quad(-half - 0.06, -0.17, 0, half + 0.06, -0.17, 0, half + 0.06, -0.12, 0.08, -half - 0.06, -0.12, 0.08);
    this.pop();
    return this;
  };
  K.mullion = function (o) { return function (b, op) { b.mullionWindow(op, o); }; };

  // A door for an opening: boards and iron straps, set back under a moulded arch.
  Bp.door = function (op, o) {
    o = o || {};
    var A = Arch(op), seg = this.detail > 1 ? 12 : 8, out = A.outline(seg), rec = o.recess === undefined ? 0.5 : o.recess, half = op.w / 2, i;
    this.push();
    this.set(o.key || 'trim');
    var orders = o.orders === undefined ? 3 : o.orders, rgb = o.rgb || [1, 1, 1];
    for (i = 0; i < orders; i++) {   // stepped mouldings, each a little smaller and further back
      var f = i / orders, g = (i + 1) / orders;
      this.tint((0.97 - i * 0.04) * rgb[0], (0.97 - i * 0.04) * rgb[1], (0.97 - i * 0.04) * rgb[2]);
      this.extrude(offsetPts(out, -f * 0.3 * (op.w * 0.2 + 0.2) + 0.001), [offsetPts(out, -g * 0.3 * (op.w * 0.2 + 0.2))], -rec * g, -rec * f - 0.001, { sides: false, chamfer: this.detail > 0 ? 0.03 : 0 });
    }
    var inn = offsetPts(out, -0.3 * (op.w * 0.2 + 0.2));
    this.set('wood'); this.tint(o.tint || 0.9, o.tint || 0.9, o.tint || 0.9);
    this.extrude(inn, [], -rec - 0.08, -rec, { sides: false });
    this.set('iron'); this.tint(1);
    var iw = half - 0.3 * (op.w * 0.2 + 0.2);
    for (i = 0; i < 3; i++) {
      var y = A.spring * (0.18 + i * 0.3);
      this.box(-iw + 0.03, y, -rec, -iw * 0.25, y + 0.07, -rec + 0.015); this.box(iw * 0.25, y, -rec, iw - 0.03, y + 0.07, -rec + 0.015);
    }
    this.box(-0.012, 0, -rec, 0.012, A.h - 0.3 * (op.w * 0.2 + 0.2) - 0.05, -rec + 0.01);
    this.set(o.key || 'trim'); this.tint(rgb[0], rgb[1], rgb[2]);
    if (o.hood !== false && A.type !== 'flat') {
      var hd = A.head(seg), inner = [[half, A.spring - 0.3]].concat(hd, [[-half, A.spring - 0.3]]);
      var grown = offsetPts([[-half, A.spring - 5], [half, A.spring - 5]].concat(inner), 0.13).slice(2);
      this.extrude(inner.concat(grown.reverse()), [], 0, 0.09, { chamfer: 0.02 });
    }
    this.pop();
    return this;
  };
  K.doorFill = function (o) { return function (b, op) { b.door(op, o); }; };

  // A string course: a moulded band along x from x0 to x1 at height y, standing out from the face at z = 0
  Bp.course = function (x0, x1, y, hgt, out) {
    hgt = hgt || 0.16; out = out || 0.07;
    return this.run([[0, y - hgt], [out * 0.5, y - hgt], [out, y - hgt * 0.45], [out, y - hgt * 0.12], [0, y]], x0, x1);
  };
  // A buttress standing out of the face at z = 0, centred on x = 0: stages of [height, depth], each stepped back
  // under a sloped weathering, the last sloping back into the wall. cap: 'slope' or 'gablet'
  Bp.buttress = function (wd, stages, o) {
    o = o || {};
    var hw = wd / 2, y = 0, i;
    for (i = 0; i < stages.length; i++) {
      var h = stages[i][0], dp = stages[i][1], nd = i + 1 < stages.length ? stages[i + 1][1] : 0, sl = Math.min(h * 0.5, (dp - nd) * (o.steep || 1.5));
      this.box(-hw, y, 0, hw, y + h - sl, dp, 'zY' + (i ? '' : 'y'));
      // the weathering: a sloped top
      this.quad(-hw, y + h - sl, dp, hw, y + h - sl, dp, hw, y + h, nd, -hw, y + h, nd);
      this.tri(hw, y + h - sl, dp, hw, y + h - sl, nd, hw, y + h, nd); this.tri(-hw, y + h - sl, dp, -hw, y + h, nd, -hw, y + h - sl, nd);
      if (nd > 0) { /* the next stage starts on top */ }
      // a drip moulding under the slope
      if (this.detail > 0) this.box(-hw - 0.03, y + h - sl - 0.07, 0, hw + 0.03, y + h - sl, dp + 0.03, 'z');
      y += h;
    }
    return y;
  };
  // A pinnacle standing on y = 0: a square shaft, small gables round its top and a crocketed spire with a finial
  Bp.pinnacle = function (s, shaft, spire, o) {
    o = o || {};
    var hs = s / 2, d = this.detail, i, k;
    this.box(-hs, 0, -hs, hs, shaft, hs, 'yY');
    if (d > 0) {
      // panels sunk in the shaft's faces would be lost at this size; a band and four gablets carry the look
      this.box(-hs - 0.025, shaft * 0.55, -hs - 0.025, hs + 0.025, shaft * 0.55 + 0.05, hs + 0.025);
      for (k = 0; k < 4; k++) {
        this.push(); this.turn(k * PI / 2);
        this.tri(-hs, shaft, hs + 0.02, hs, shaft, hs + 0.02, 0, shaft + s * 0.75, hs + 0.02);
        this.quad(-hs, shaft, hs + 0.02, 0, shaft + s * 0.75, hs + 0.02, 0, shaft + s * 0.75, 0, -hs, shaft, hs * 0.2);
        this.quad(hs, shaft, hs + 0.02, hs, shaft, hs * 0.2, 0, shaft + s * 0.75, 0, 0, shaft + s * 0.75, hs + 0.02);
        this.pop();
      }
    }
    var y0 = shaft + (d > 0 ? s * 0.25 : 0), b0 = hs * 0.86;
    this.push(); this.move(0, y0, 0); this.turn(PI / 4); this.prism(4, b0 * 1.414, 0.03, 0, spire, 0, ''); this.pop();
    if (d > 1 && o.crockets !== false) {
      var nc = Math.max(3, Math.round(spire / 0.42));
      for (k = 0; k < 4; k++) for (i = 1; i <= nc; i++) {
        var f = i / (nc + 1), r = b0 * 1.414 * (1 - f) + 0.02, a = k * PI / 2 + PI / 4, cs = s * 0.2 * (1 - f * 0.45);
        this.push(); this.move(Math.sin(a) * r, y0 + spire * f, Math.cos(a) * r); this.turn(a); this.pitch(-0.5);
        this.box(-cs * 0.45, -cs * 0.3, -cs * 0.2, cs * 0.45, cs * 0.55, cs * 0.75); this.pop();
      }
    }
    // the finial: a knop and a little cross of leaves
    var ty = y0 + spire, fs = s * 0.26;
    this.push(); this.move(0, ty - fs * 0.2, 0);
    if (d > 0) { this.prism(4, fs * 0.5, fs * 1.0, 0, fs * 0.5, PI / 4, ''); this.prism(4, fs * 1.0, 0.01, fs * 0.5, fs * 1.5, PI / 4, 'y'); }
    else this.prism(4, fs * 0.9, 0.01, 0, fs * 1.4, PI / 4, 'y');
    this.pop();
    return ty + fs * 1.3;
  };
  // Battlements along x from 0 to len on top of a wall whose face is z = 0 and whose body goes back to -t: a low
  // parapet, merlons with sloped copings, and a string course under the lot.
  Bp.battlement = function (len, t, o) {
    o = o || {};
    var hb = o.base === undefined ? 0.55 : o.base, hm = o.merlon === undefined ? 0.75 : o.merlon, mw = o.mw || 1.0, cw = o.cw || 0.62, i;
    var n = Math.max(1, Math.round((len + cw) / (mw + cw))), sc = len / (n * mw + (n - 1) * cw); mw *= sc; cw *= sc;
    var ov = 0.045, ct = 0.1;
    if (o.course !== false) this.course(0, len, 0.0, 0.2, 0.09);
    this.box(0, 0, -t, len, hb, 0, 'y');
    // coping on the low parts
    for (i = 0; i < n; i++) {
      var x0 = i * (mw + cw), x1 = x0 + mw;
      this.box(x0, hb, -t, x1, hb + hm, 0, 'yY');
      // a coping with a ridge (two slopes) over each merlon
      this.box(x0 - ov, hb + hm, -t - ov, x1 + ov, hb + hm + ct * 0.5, ov, 'Y');
      this.quad(x0 - ov, hb + hm + ct * 0.5, ov, x1 + ov, hb + hm + ct * 0.5, ov, x1 + ov, hb + hm + ct * 1.6, -t / 2, x0 - ov, hb + hm + ct * 1.6, -t / 2);
      this.quad(x1 + ov, hb + hm + ct * 0.5, -t - ov, x0 - ov, hb + hm + ct * 0.5, -t - ov, x0 - ov, hb + hm + ct * 1.6, -t / 2, x1 + ov, hb + hm + ct * 1.6, -t / 2);
      this.tri(x1 + ov, hb + hm + ct * 0.5, ov, x1 + ov, hb + hm + ct * 0.5, -t - ov, x1 + ov, hb + hm + ct * 1.6, -t / 2);
      this.tri(x0 - ov, hb + hm + ct * 0.5, -t - ov, x0 - ov, hb + hm + ct * 0.5, ov, x0 - ov, hb + hm + ct * 1.6, -t / 2);
      if (i < n - 1) {
        this.box(x1, hb, -t - ov * 0.6, x1 + cw, hb + ct * 0.6, ov * 0.6, 'yxX');
      }
    }
    return hb + hm + ct * 1.6;
  };
  // An eight-sided turret about the y axis from y = 0 to h, radius r (to the corners): string courses, arrow
  // slits and a top: 'cren' (battlements), 'ogee' (a lead cap) or 'spire' (a stone one). Returns its full height.
  Bp.turret = function (r, h, o) {
    o = o || {};
    var rot = PI / 8, i, k, d = this.detail, keyS = this.key;
    this.prism(8, r, r, 0, h, rot, o.capBottom ? 'y' : '');
    var bands = o.bands || [];
    for (i = 0; i < bands.length; i++) this.prism(8, r + 0.06, r + 0.06, bands[i] - 0.14, bands[i], rot, 'yY');
    if (o.slits && d > 0) {
      this.set('dark'); this.tint(0.5);
      for (i = 0; i < o.slits.length; i++) for (k = 0; k < 8; k += 2) {
        var a = rot + (k + 0.5) / 8 * TAU + (i % 2 ? TAU / 8 : 0), rr = r * Math.cos(PI / 8) + 0.012;
        this.push(); this.turn(a); this.move(0, o.slits[i], rr);
        this.quad(-0.07, 0, 0, 0.07, 0, 0, 0.07, 1.1, 0, -0.07, 1.1, 0); this.pop();
      }
      this.set(keyS); this.tint(1);
    }
    var top = o.top || 'cren', y = h;
    if (top === 'cren') {
      var hb = 0.4, hm = 0.6;
      this.prism(8, r + 0.09, r + 0.09, y - 0.18, y, rot, 'yY');
      this.prism(8, r + 0.02, r + 0.02, y, y + hb, rot, 'Y');
      for (k = 0; k < 8; k++) {   // a merlon at every corner
        var a2 = rot + k / 8 * TAU, cx = Math.sin(a2) * (r - 0.02), cz = Math.cos(a2) * (r - 0.02), mwid = r * 0.42;
        this.push(); this.move(cx, y + hb, cz); this.turn(a2);
        this.box(-mwid / 2, 0, -0.3, mwid / 2, hm, 0.06, 'y');
        this.taper(-mwid / 2 - 0.03, hm, -0.33, mwid / 2 + 0.03, hm + 0.1, 0.09, 0.05, 0.1, 'y');
        this.pop();
      }
      return y + hb + hm + 0.1;
    }
    if (top === 'ogee') {
      this.prism(8, r + 0.1, r + 0.1, y - 0.2, y, rot, 'yY');
      this.set(o.capKey || 'lead'); this.tint(1);
      var ch = o.capH || r * 2.6, prof = [], N = d > 1 ? 14 : 8;
      for (i = 0; i <= N; i++) {
        var f = i / N, rad = (r + 0.04) * (1 - f) * (1 + 0.42 * Math.sin(f * PI) * (1 - f)) + 0.03 * (1 - f);
        if (f > 0.55) rad = (r + 0.04) * (1 - f) * (1 + 0.42 * Math.sin(f * PI) * (1 - f)) * lerp(1, 0.55, sstep(0.55, 1, f));
        prof.push([Math.max(0.02, rad), y + f * ch]);
      }
      this.lathe(prof, 8, true, rot);
      this.set(o.finialKey || 'gold'); this.move(0, y + ch + 0.12, 0); this.ball(0.13, 8); this.move(0, -(y + ch + 0.12), 0);
      this.set(keyS);
      return y + ch + 0.25;
    }
    if (top === 'spire') {
      this.prism(8, r + 0.1, r + 0.1, y - 0.2, y, rot, 'yY');
      var sh = o.capH || r * 3.2;
      this.prism(8, r, 0.04, y, y + sh, rot, '');
      this.push(); this.move(0, y + sh - 0.1, 0); this.prism(4, 0.1, 0.2, 0, 0.14, PI / 4, ''); this.prism(4, 0.2, 0.01, 0.14, 0.42, PI / 4, 'y'); this.pop();
      return y + sh + 0.4;
    }
    this.prism(8, r, r, y, y, rot, 'Y');
    return y;
  };
  // A pitched roof: ridge along x from 0 to len, eaves at z = -span/2 and +span/2 on y = 0. Returns the ridge height.
  Bp.gableRoof = function (len, span, pitch, o) {
    o = o || {};
    var hh = Math.tan(pitch) * span / 2, e = o.eave || 0, hz = span / 2 + e, ey = -Math.tan(pitch) * e;
    this.quad(0, ey, hz, len, ey, hz, len, hh, 0, 0, hh, 0);
    this.quad(len, ey, -hz, 0, ey, -hz, 0, hh, 0, len, hh, 0);
    if (o.ridge !== false) {
      var k = this.key; this.set(o.ridgeKey || 'lead');
      this.run([[-0.14, hh - 0.07], [0.14, hh - 0.07], [0.09, hh + 0.035], [0, hh + 0.075], [-0.09, hh + 0.035]], 0, len);
      this.set(k);
    }
    return hh;
  };
  // A hipped roof over a rectangle len by span (eaves on y = 0, the rectangle from x = 0 to len and z = -span/2 to span/2)
  Bp.hipRoof = function (len, span, pitch, o) {
    o = o || {};
    var e = o.eave || 0, hz = span / 2 + e, hh = Math.tan(pitch) * hz, x0 = -e, x1 = len + e, r0 = x0 + hz, r1 = x1 - hz;
    this.quad(x0, 0, hz, x1, 0, hz, r1, hh, 0, r0, hh, 0);
    this.quad(x1, 0, -hz, x0, 0, -hz, r0, hh, 0, r1, hh, 0);
    this.tri(x0, 0, -hz, x0, 0, hz, r0, hh, 0);
    this.tri(x1, 0, hz, x1, 0, -hz, r1, hh, 0);
    return hh;
  };
  // A gable end: the wall under a pitched roof, with a coping up both slopes and a finial. In the plane z = 0, the
  // base from x = -span/2 to span/2 on y = 0.
  Bp.gable = function (span, pitch, t, openings, o) {
    o = o || {};
    var half = span / 2, hh = Math.tan(pitch) * half, up = o.raise === undefined ? 0.35 : o.raise;
    var out = [[-half, 0], [half, 0], [half, up * 0.3], [0, hh + up], [-half, up * 0.3]];
    this.push(); this.move(-half, 0, 0);
    this.wall(span, hh, t, (openings || []).map(function (q) { var c = {}; for (var k in q) c[k] = q[k]; c.x = (q.x || 0) + half; return c; }), { outline: shift(out, half, 0), back: !!o.back });
    this.pop();
    // coping: a moulded strip up each slope
    var k = this.key; this.set(o.copeKey || 'trim');
    var L = Math.hypot(half, hh + up * 0.7), ang = Math.atan2(hh + up * 0.7, half), cw = 0.2, ct = 0.12;
    for (var s = -1; s <= 1; s += 2) {
      this.push(); this.move(s * half, up * 0.3, 0); if (s > 0) { this.turn(PI); this.move(0, 0, t); }
      this.roll(ang);
      this.box(-0.05, 0, -t - 0.05, L + 0.02, ct, 0.06);
      this.pop();
    }
    // kneelers and the finial
    this.box(-half - 0.08, up * 0.3 - 0.2, -t - 0.06, -half + 0.35, up * 0.3 + 0.12, 0.08); this.box(half - 0.35, up * 0.3 - 0.2, -t - 0.06, half + 0.08, up * 0.3 + 0.12, 0.08);
    if (o.finial !== false) {
      this.push(); this.move(0, hh + up + 0.05, -t / 2);
      this.box(-0.14, 0, -0.14, 0.14, 0.3, 0.14); this.prism(4, 0.2, 0.26, 0.3, 0.42, PI / 4, 'y'); this.prism(4, 0.26, 0.01, 0.42, 0.95, PI / 4, '');
      this.pop();
    }
    this.set(k);
    return hh + up;
  };
  // A chimney stack on y = 0, with a cap and pots
  Bp.chimney = function (wd, dp, h, pots, o) {
    o = o || {};
    this.box(-wd / 2, 0, -dp / 2, wd / 2, h, dp / 2, 'y');
    this.box(-wd / 2 - 0.07, h - 0.5, -dp / 2 - 0.07, wd / 2 + 0.07, h - 0.36, dp / 2 + 0.07);
    this.box(-wd / 2 - 0.09, h, -dp / 2 - 0.09, wd / 2 + 0.09, h + 0.14, dp / 2 + 0.09);
    var k = this.key; this.set(o.potKey || 'tile');
    pots = pots || 2;
    for (var i = 0; i < pots; i++) {
      var x = pots === 1 ? 0 : lerp(-wd / 2 + 0.22, wd / 2 - 0.22, i / (pots - 1));
      this.push(); this.move(x, h + 0.14, 0); this.lathe([[0.13, 0], [0.11, 0.5], [0.13, 0.56], [0.09, 0.6]], 8); this.pop();
    }
    this.set(k);
    return this;
  };
  // Steps rising towards -z from z = 0: n steps of `rise` by `tread`, between x0 and x1
  Bp.steps = function (x0, x1, n, rise, tread, nose) {
    nose = nose === undefined ? 0.03 : nose;
    for (var i = 0; i < n; i++) {
      var y0 = i * rise, z1 = -i * tread;
      this.box(x0, y0, z1 - tread, x1, y0 + rise, z1 + nose, 'yz');
    }
    return this;
  };

  /* ---------- trees ---------- */
  // Grows one tree at the origin: a trunk and limbs (bucket `bark`) and cards of leaves (bucket `leaf`, each card a
  // cluster cut out of the leaf texture). sp is the kind of tree:
  //   { h, trunk (radius at the ground), fork (share of the height where the limbs start), spread (how far limbs
  //     lean out, radians), up (pull back towards the sky), droop, levels, kids: [n per level], ratio (child length /
  //     parent), leaves (cards per metre of twig), card (card size), tints: [[r,g,b], ...] }
  K.tree = function (b, sp, seed) {
    var R = RNG(seed), d = b.detail, cards = [], maxLv = sp.levels || 4;
    var barkKey = sp.bark || 'bark', leafKey = sp.leaf || 'leaf';
    function grow(p, dir, len, r, lv) {
      var seg = lv === 0 ? 5 : lv === 1 ? 5 : 4, rings = [], pts = [], i;
      var x = p[0], y = p[1], z = p[2], dx = dir[0], dy = dir[1], dz = dir[2];
      var bend = lv === 0 ? 0.035 : 0.16, tips = r * (lv >= maxLv ? 0.25 : sp.taper || 0.62);
      for (i = 0; i <= seg; i++) {
        var f = i / seg, rad = lerp(r, tips, f);
        if (lv === 0 && i === 0) rad *= 1.45;               // the flare at the ground
        if (lv === 0 && i === 1) rad *= 1.08;
        rings.push({ p: [x, y, z], r: rad }); pts.push([x, y, z, rad, dx, dy, dz]);
        if (i < seg) {
          var st = len / seg;
          dx += (R() - 0.5) * 2 * bend; dz += (R() - 0.5) * 2 * bend;
          dy += (lv === 0 ? 0.0 : (sp.up || 0.1) * (lv < maxLv - 1 ? 1 : 0.2)) - (lv >= maxLv - 1 ? (sp.droop || 0) : 0) + (R() - 0.5) * bend;
          var l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
          x += dx * st; y += dy * st; z += dz * st;
        }
      }
      var sides = lv === 0 ? (d > 1 ? 12 : 8) : lv === 1 ? (d > 1 ? 8 : 6) : lv === 2 ? (d > 0 ? 6 : 4) : 4;
      if (lv <= (sp.barkTo !== undefined ? sp.barkTo : d > 1 ? maxLv : d > 0 ? maxLv - 1 : 2)) { b.set(barkKey); b.tint(1); b.loft(rings, sides, { capEnd: lv >= maxLv }); }
      // leaves along the outer twigs
      if (lv >= maxLv - 1) {
        var per = (sp.leaves || 1.6) * (d > 1 ? 1 : d > 0 ? 0.7 : 0.45), nc = Math.max(1, Math.round(len * per * (lv === maxLv ? 1.25 : 0.7)));
        for (i = 0; i < nc; i++) {
          var q = pts[Math.min(seg, Math.floor(lerp(lv === maxLv ? 0.15 : 0.45, 1, R()) * seg + R()))], sc = sp.card || 1.2;
          cards.push([q[0] + (R() - 0.5) * sc * 0.9, q[1] + (R() - 0.5) * sc * 0.7, q[2] + (R() - 0.5) * sc * 0.9, sc * lerp(0.75, 1.25, R())]);
        }
      }
      if (lv >= maxLv) return;
      var kids = sp.kids[lv] || 2;
      for (i = 0; i < kids; i++) {
        var last = i === kids - 1, tpos = last ? 1 : lerp(lv === 0 ? 0.72 : 0.3, 0.95, (i + R() * 0.8) / kids), q2 = pts[Math.round(tpos * seg)];
        // lean away from the parent's line by `spread`, at a turn about it of the golden angle each time
        var az = i * 2.399963 + R() * 0.9 + lv * 1.3, sprd = (sp.spread[lv] === undefined ? 0.6 : sp.spread[lv]) * lerp(0.7, 1.25, R()) * (last && lv > 0 ? 0.45 : 1);
        var px = q2[4], py = q2[5], pz = q2[6];
        var ax = Math.abs(py) > 0.95 ? 1 : 0, ay = Math.abs(py) > 0.95 ? 0 : 1, az2 = 0;
        var ux = py * az2 - pz * ay, uy = pz * ax - px * az2, uz = px * ay - py * ax, ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
        var vx = py * uz - pz * uy, vy = pz * ux - px * uz, vz = px * uy - py * ux;
        var cs = Math.cos(sprd), sn = Math.sin(sprd), ca = Math.cos(az), sa = Math.sin(az);
        var nd = [px * cs + (ux * ca + vx * sa) * sn, py * cs + (uy * ca + vy * sa) * sn, pz * cs + (uz * ca + vz * sa) * sn];
        grow([q2[0], q2[1], q2[2]], nd, len * (sp.ratio || 0.7) * lerp(0.8, 1.15, R()), Math.max(0.012, q2[3] * (last ? 0.8 : lerp(0.5, 0.7, R()))), lv + 1);
      }
    }
    var h = sp.h, trunkLen = h * (sp.fork || 0.3);
    grow([0, 0, 0], [(R() - 0.5) * 0.06, 1, (R() - 0.5) * 0.06], trunkLen, sp.trunk || h * 0.024, 0);
    // a sprig on its own at the end of a long twig looks as if it floats once the twigs are left out further off: keep only leaves that touch a mass
    (function () {
      var m = cards.length, id = [], k, q, todo, keep = {};
      for (k = 0; k < m; k++) {
        if (id[k] !== undefined) continue;
        id[k] = k; todo = [k]; var size = 0;
        while (todo.length) { var e = cards[todo.pop()]; size++; for (q = 0; q < m; q++) if (id[q] === undefined && Math.hypot(e[0] - cards[q][0], e[1] - cards[q][1], e[2] - cards[q][2]) < (e[3] + cards[q][3]) * 0.42) { id[q] = k; todo.push(q); } }
        keep[k] = size > Math.max(5, m * 0.05);
      }
      cards = cards.filter(function (c, i) { return keep[id[i]]; });
    })();
    // the crown's middle and reach, so inner leaves can be darker and every card can be shaded as part of one round mass
    var n = cards.length, cx = 0, cy = 0, cz = 0, i, rmax = 0;
    for (i = 0; i < n; i++) { cx += cards[i][0]; cy += cards[i][1]; cz += cards[i][2]; }
    cx /= n || 1; cy /= n || 1; cz /= n || 1;
    for (i = 0; i < n; i++) rmax = Math.max(rmax, Math.hypot(cards[i][0] - cx, (cards[i][1] - cy) * 1.2, cards[i][2] - cz));
    b.set(leafKey);
    var tints = sp.tints || [[1, 1, 1]], base = R.pick(tints), cells = sp.cells || 4;
    for (i = 0; i < n; i++) {
      var c = cards[i], ox = c[0] - cx, oy = (c[1] - cy) * 1.2, oz = c[2] - cz, dist = Math.hypot(ox, oy, oz) / (rmax || 1);
      var ol = Math.hypot(ox, oy, oz) || 1, nx = ox / ol, ny = oy / ol + 0.35, nz = oz / ol, nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      // the card faces mostly outwards, tipped at random
      var fx = nx + (R() - 0.5) * 1.5, fy = ny + (R() - 0.5) * 1.5, fz = nz + (R() - 0.5) * 1.5, fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      var rx = fy * 0 - fz * 1, ry = fz * 0 - fx * 0, rz = fx * 1 - fy * 0, rl = Math.hypot(rx, ry, rz);
      if (rl < 1e-3) { rx = 1; ry = 0; rz = 0; rl = 1; } rx /= rl; ry /= rl; rz /= rl;
      var tx = fy * rz - fz * ry, ty = fz * rx - fx * rz, tz = fx * ry - fy * rx;
      var roll = R() * TAU, cr = Math.cos(roll), sr = Math.sin(roll), s2 = c[3] / 2;
      var ax2 = (rx * cr + tx * sr) * s2, ay2 = (ry * cr + ty * sr) * s2, az3 = (rz * cr + tz * sr) * s2;
      var bx = (-rx * sr + tx * cr) * s2, by = (-ry * sr + ty * cr) * s2, bz = (-rz * sr + tz * cr) * s2;
      var ao = lerp(0.34, 1, sstep(0.25, 0.95, dist)) * lerp(0.86, 1, sstep(-0.6, 0.4, oy / (rmax || 1)));
      var tn = R() < 0.72 ? base : R.pick(tints), v = lerp(0.82, 1.12, R());
      b.tint(tn[0] * ao * v, tn[1] * ao * v, tn[2] * ao * v);
      var cell = Math.floor(R() * cells), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5;
      // the normal used for light: mostly "out from the middle of the crown", a little of the card's own
      var sx = lerp(fx, nx, 0.7), sy = lerp(fy, ny, 0.7), sz = lerp(fz, nz, 0.7);
      b.vert(c[0] - ax2 - bx, c[1] - ay2 - by, c[2] - az3 - bz, sx, sy, sz, cu, cv);
      b.vert(c[0] + ax2 - bx, c[1] + ay2 - by, c[2] + az3 - bz, sx, sy, sz, cu + 0.5, cv);
      b.vert(c[0] + ax2 + bx, c[1] + ay2 + by, c[2] + az3 + bz, sx, sy, sz, cu + 0.5, cv + 0.5);
      b.vert(c[0] - ax2 - bx, c[1] - ay2 - by, c[2] - az3 - bz, sx, sy, sz, cu, cv);
      b.vert(c[0] + ax2 + bx, c[1] + ay2 + by, c[2] + az3 + bz, sx, sy, sz, cu + 0.5, cv + 0.5);
      b.vert(c[0] - ax2 + bx, c[1] - ay2 + by, c[2] - az3 + bz, sx, sy, sz, cu, cv + 0.5);
    }
    b.tint(1);
    return { cards: n, r: rmax, c: [cx, cy, cz] };
  };

  // Ivy on a wall: leaf cards over the rectangle x0..x1, y0..y1 of the face z = 0, thick near the ground and in
  // patches higher up, never over the `avoid` rectangles [[x0, y0, x1, y1], ...]. tints as for trees.
  K.ivy = function (b, x0, x1, y0, y1, o) {
    o = o || {};
    var R = RNG(o.seed || 7), step = (o.step || 0.26) * (b.detail > 1 ? 1 : b.detail > 0 ? 1.3 : 1.8), avoid = o.avoid || [], cover = o.cover === undefined ? 0.55 : o.cover;
    var tints = o.tints || [[1, 1, 1]], sc = o.scale || 0.09, n = 0, key = b.key;
    b.push(); b.set(o.key || 'ivy');
    for (var y = y0; y < y1; y += step) for (var x = x0; x < x1; x += step) {
      var px = x + (R() - 0.5) * step, py = y + (R() - 0.5) * step, r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R(), r6 = R();
      var hf = (py - y0) / (y1 - y0);
      var m = fbm(px * sc + (o.seed || 0) * 3.7, py * sc * 0.7 + 11, 4) + (1 - hf) * 0.34 - 0.17 + (fbm(px * 0.6, py * 0.6, 2) - 0.5) * 0.12;
      if (m < 1 - cover) continue;
      var skip = false;
      for (var k = 0; k < avoid.length; k++) { var a = avoid[k]; if (px > a[0] - 0.12 && px < a[2] + 0.12 && py > a[1] - 0.15 && py < a[3] + 0.12) { skip = true; break; } }
      if (skip) continue;
      var edge = sstep(1 - cover, 1 - cover + 0.12, m), s = lerp(0.2, 0.36, r1) * lerp(0.7, 1, edge), z = 0.03 + r2 * 0.1 * edge;
      var tn = tints[Math.floor(r3 * tints.length)], v = lerp(0.7, 1.1, r4) * lerp(0.75, 1, edge);
      b.tint(tn[0] * v, tn[1] * v, tn[2] * v);
      var rot = r5 * TAU, c = Math.cos(rot) * s, sn = Math.sin(rot) * s, tilt = (r6 - 0.5) * 0.9, cell = Math.floor(r1 * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5;
      var nx = Math.sin(tilt) * 0.6, ny = 0.35, nz = 1;
      var dz = s * Math.sin(tilt) * 0.5;
      b.vert(px - c + sn, py - sn - c, z - dz, nx, ny, nz, cu, cv); b.vert(px + c + sn, py + sn - c, z + dz, nx, ny, nz, cu + 0.5, cv); b.vert(px + c - sn, py + sn + c, z + dz + 0.03, nx, ny, nz, cu + 0.5, cv + 0.5);
      b.vert(px - c + sn, py - sn - c, z - dz, nx, ny, nz, cu, cv); b.vert(px + c - sn, py + sn + c, z + dz + 0.03, nx, ny, nz, cu + 0.5, cv + 0.5); b.vert(px - c - sn, py - sn + c, z - dz + 0.03, nx, ny, nz, cu, cv + 0.5);
      n++;
    }
    b.pop(); b.set(key);
    return n;
  };

  // Fallen leaves lying on the ground (y = 0) over a rectangle; `where(x, z)` gives 0 to 1, how thick they lie there
  K.litter = function (b, x0, z0, x1, z1, count, o) {
    o = o || {};
    var R = RNG(o.seed || 3), tints = o.tints || [[1, 1, 1]], key = b.key;
    b.push(); b.set(o.key || 'litter');
    count = Math.round(count * (b.detail > 1 ? 1 : b.detail > 0 ? 0.6 : 0.3));
    for (var i = 0; i < count; i++) {
      var x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), keepR = R(), sR = R(), rR = R(), tR = R(), vR = R(), cR = R(), lR = R();
      if (o.where && keepR > o.where(x, z)) continue;
      var s = lerp(0.05, 0.085, sR) * (o.size || 1), rot = rR * TAU, c = Math.cos(rot) * s, sn = Math.sin(rot) * s, lift = lR * 0.02 + 0.006;
      var tn = tints[Math.floor(tR * tints.length)], v = lerp(0.65, 1.1, vR);
      b.tint(tn[0] * v, tn[1] * v, tn[2] * v);
      var cell = Math.floor(cR * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5, y = (o.y || 0) + 0.008;
      var nx = (cR - 0.5) * 0.5, nz = (lR - 0.5) * 0.5;
      b.vert(x - c + sn, y, z - sn - c, nx, 1, nz, cu, cv); b.vert(x - c - sn, y + lift, z - sn + c, nx, 1, nz, cu, cv + 0.5); b.vert(x + c - sn, y + lift * 1.6, z + sn + c, nx, 1, nz, cu + 0.5, cv + 0.5);
      b.vert(x - c + sn, y, z - sn - c, nx, 1, nz, cu, cv); b.vert(x + c - sn, y + lift * 1.6, z + sn + c, nx, 1, nz, cu + 0.5, cv + 0.5); b.vert(x + c + sn, y + lift * 0.5, z + sn - c, nx, 1, nz, cu + 0.5, cv);
    }
    b.pop(); b.set(key);
  };

  // Leaves coming down through a box of air. Each is one card whose six corners all sit at the place the leaf starts
  // from; the film's shader works out from the time where it has fallen to, turns it over and over, and spreads the
  // corners (surfaces.js, "fall"). The texture coordinates say which corner is which.
  K.falling = function (b, x0, y0, z0, x1, y1, z1, count, o) {
    o = o || {};
    var R = RNG(o.seed || 11), tints = o.tints || [[1, 1, 1]], key = b.key;
    b.push(); b.set(o.key || 'fall');
    count = Math.round(count * (b.detail > 1 ? 1 : b.detail > 0 ? 0.6 : 0.35));
    for (var i = 0; i < count; i++) {
      var x = lerp(x0, x1, R()), y = lerp(y0, y1, R()), z = lerp(z0, z1, R()), tn = tints[Math.floor(R() * tints.length)], v = lerp(0.75, 1.1, R());
      var cell = Math.floor(R() * 4), cu = (cell % 2) * 0.5, cv = Math.floor(cell / 2) * 0.5, a = 0.01, c = 0.49;
      b.tint(tn[0] * v, tn[1] * v, tn[2] * v);
      b.vert(x, y, z, 0, 1, 0, cu + a, cv + a); b.vert(x, y, z, 0, 1, 0, cu + c, cv + a); b.vert(x, y, z, 0, 1, 0, cu + c, cv + c);
      b.vert(x, y, z, 0, 1, 0, cu + a, cv + a); b.vert(x, y, z, 0, 1, 0, cu + c, cv + c); b.vert(x, y, z, 0, 1, 0, cu + a, cv + c);
    }
    b.pop(); b.set(key);
  };

  // Blades of grass standing on the ground round a line the camera runs close to: [[x, z], ...]; thick within
  // `near` metres of it and thinning out to `far`. `keep(x, z)` says where grass may grow.
  K.grass = function (b, line, near, far, perM2, o) {
    o = o || {};
    var R = RNG(o.seed || 5), key = b.key, i;
    b.push(); b.set('grass');
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (i = 0; i < line.length; i++) { x0 = Math.min(x0, line[i][0]); x1 = Math.max(x1, line[i][0]); z0 = Math.min(z0, line[i][1]); z1 = Math.max(z1, line[i][1]); }
    x0 -= far; x1 += far; z0 -= far; z1 += far;
    var count = Math.round((x1 - x0) * (z1 - z0) * perM2 * (b.detail > 1 ? 1 : b.detail > 0 ? 0.5 : 0.2));
    function distLine(x, z) {
      var best = 1e9;
      for (var j = 0; j < line.length - 1; j++) {
        var ax = line[j][0], az = line[j][1], bx = line[j + 1][0], bz = line[j + 1][1], dx = bx - ax, dz = bz - az;
        var t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
      }
      return line.length === 1 ? Math.hypot(x - line[0][0], z - line[0][1]) : best;
    }
    for (i = 0; i < count; i++) {
      var x = lerp(x0, x1, R()), z = lerp(z0, z1, R()), kR = R(), hR = R(), aR = R(), bR = R(), vR = R(), wR = R();
      var dl = distLine(x, z), dens = 1 - sstep(near, far, dl);
      if (kR > dens * dens) continue;
      if (o.keep && !o.keep(x, z)) continue;
      var patch = fbm(x * 0.9, z * 0.9, 3);
      var h = lerp(0.045, 0.1, hR) * lerp(0.75, 1.35, patch) * (o.height || 1), w = lerp(0.006, 0.011, wR) * lerp(1, 2.4, sstep(near * 0.5, far, dl));
      var a = aR * TAU, cx = Math.cos(a) * w, cz = Math.sin(a) * w, lean = (bR - 0.5) * 0.9, lx = -Math.sin(a) * lean * h, lz = Math.cos(a) * lean * h;
      var g = lerp(0.72, 1.12, vR) * lerp(0.85, 1.1, patch);
      var dry = vR > 0.9 ? 1 : 0;
      b.tint(g * (dry ? 1.25 : 1), g * (dry ? 1.12 : 1), g * (dry ? 0.75 : 1));
      var nx = -Math.sin(a) * 0.35, nz = Math.cos(a) * 0.35;
      b.vert(x - cx, 0, z - cz, nx, 1, nz, 0, 0); b.vert(x + cx, 0, z + cz, nx, 1, nz, 1, 0); b.vert(x + cx * 0.6 + lx * 0.45, h * 0.55, z + cz * 0.6 + lz * 0.45, nx, 1, nz, 1, 0.55);
      b.vert(x - cx, 0, z - cz, nx, 1, nz, 0, 0); b.vert(x + cx * 0.6 + lx * 0.45, h * 0.55, z + cz * 0.6 + lz * 0.45, nx, 1, nz, 1, 0.55); b.vert(x - cx * 0.6 + lx * 0.45, h * 0.55, z - cz * 0.6 + lz * 0.45, nx, 1, nz, 0, 0.55);
      b.vert(x - cx * 0.6 + lx * 0.45, h * 0.55, z - cz * 0.6 + lz * 0.45, nx, 1, nz, 0, 0.55); b.vert(x + cx * 0.6 + lx * 0.45, h * 0.55, z + cz * 0.6 + lz * 0.45, nx, 1, nz, 1, 0.55); b.vert(x + lx, h, z + lz, nx, 1, nz, 0.5, 1);
    }
    b.pop(); b.set(key);
  };

  /* ---------- larger parts that both sets use ---------- */
  // A range of a Gothic college: a long wall of mullioned windows under a steep roof, with gabled bays standing
  // forward, dormers, chimneys and ivy. Origin at the left end of the front, on the ground; it runs along +x.
  // o: { len, bays, floors: [[sill, height, width], ...], eave, depth, roof ('tile' or 'slate'), pitch, gables: [bay, ...],
  //      gw (a gable's width), ivy (0 to 1), ivyTo (how high), seed, lit (share of windows with lamps on), door: bay }
  function range(b, o) {
    var len = o.len, bays = o.bays, bw = len / bays, eave = o.eave, depth = o.depth || 13, pitch = (o.pitch || 50) * PI / 180, t = 0.6, R = K.RNG(o.seed || 1);
    var gables = o.gables || [], gw = o.gw || Math.min(bw * 1.6, 8), i, f, ops = [], avoid = [], key = o.key || 'lime';
    function isGable(i2) { return gables.indexOf(i2) >= 0; }
    function win(x, fl, wide) {
      var F = o.floors[fl], w = (wide || 1) * F[2], lit = R() < (o.lit || 0) ? 0.35 + R() * 0.5 : 0;
      avoid.push([x - w / 2 - 0.2, F[0] - 0.3, x + w / 2 + 0.2, F[0] + F[1] + 0.3]);
      return { x: x, y: F[0], w: w, h: F[1], type: 'flat', fill: K.mullion({ lights: Math.max(2, Math.round(w / 0.62)), rows: F[1] > 2.2 ? 2 : 1, lit: lit, arched: fl === o.floors.length - 1 }) };
    }
    for (i = 0; i < bays; i++) {
      if (isGable(i)) continue;
      for (f = 0; f < o.floors.length; f++) {
        if (o.door === i && f === 0) { ops.push({ x: (i + 0.5) * bw, y: 0.3, w: 1.9, h: 3.3, type: 'four', rise: 0.5, fill: K.doorFill({ recess: 0.45, orders: 2 }) }); avoid.push([(i + 0.5) * bw - 1.4, 0, (i + 0.5) * bw + 1.4, 4]); continue; }
        ops.push(win((i + 0.5) * bw, f));
      }
    }
    b.set(key); b.tint(1);
    b.wall(len, eave, t, ops);
    b.set('trim');
    b.box(-0.1, 0, 0, len + 0.1, 0.7, 0.14, 'zy'); b.quad(-0.1, 0.7, 0.14, len + 0.1, 0.7, 0.14, len + 0.1, 0.9, 0, -0.1, 0.9, 0);
    for (f = 1; f < o.floors.length; f++) b.course(0, len, o.floors[f][0] - 0.55, 0.16, 0.07);
    b.course(0, len, eave, 0.3, 0.16);
    // the roof, a little back from the wall's face, and its gutter line
    b.set(o.roof || 'tile'); b.tint(1);
    b.push(); b.move(0, eave, -depth / 2); var ridge = b.gableRoof(len, depth, pitch, { eave: 0.25 }); b.pop();
    // end walls up to the ridge
    b.set(key);
    for (i = 0; i < 2; i++) {
      b.push(); b.move(i ? len : 0, 0, 0); b.turn(i ? PI / 2 : -PI / 2); b.move(i ? 0 : -depth, 0, 0);
      b.wall(depth, eave, t, [], { sides: false });
      b.move(depth / 2, eave, 0); b.gable(depth, pitch, t, [{ x: 0, y: 1.0, w: 1.6, h: 2.6, type: 'two', k: 0.9, fill: K.gothic({ lights: 2, hood: true }) }], {});
      b.pop();
    }
    // gabled bays standing forward
    for (var g = 0; g < gables.length; g++) {
      var xc = (gables[g] + 0.5) * bw, fw = 0.7, hc = Math.tan(pitch) * gw / 2;
      b.push(); b.move(xc - gw / 2, 0, fw); b.set(key); b.tint(1);
      var gops = [];
      for (f = 0; f < o.floors.length; f++) { var q = win(gw / 2, f, 1.35); gops.push(q); }
      avoid.push([xc - gw / 2 - 0.2, 0, xc + gw / 2 + 0.2, eave + 8]);
      b.wall(gw, eave, t, gops, { sides: true });
      // its cheeks back to the main wall
      b.quad(0, 0, -t, 0, 0, 0, 0, eave, 0, 0, eave, -t); b.quad(gw, 0, 0, gw, 0, -fw, gw, eave, -fw, gw, eave, 0); b.quad(0, 0, -fw, 0, 0, 0, 0, eave, 0, 0, eave, -fw);
      b.set('trim'); b.box(-0.08, 0, 0, gw + 0.08, 0.7, 0.14, 'zy'); b.course(0, gw, eave, 0.24, 0.1);
      b.set(key);
      b.push(); b.move(gw / 2, eave, 0); b.gable(gw, pitch, t, [{ x: 0, y: 0.7, w: 1.3, h: Math.min(2.4, hc * 0.5), type: 'two', k: 0.95, fill: K.gothic({ lights: 2 }) }], {}); b.pop();
      // its roof, running back into the main one
      b.set(o.roof || 'tile');
      var zm = -(hc / Math.tan(pitch)) - fw - 0.3;
      b.quad(gw + 0.2, eave - 0.2, -fw, gw + 0.2, eave - 0.2, -t, gw / 2, eave + hc, -t, gw / 2, eave + hc, zm);
      b.quad(-0.2, eave - 0.2, -t, -0.2, eave - 0.2, -fw, gw / 2, eave + hc, zm, gw / 2, eave + hc, -t);
      b.pop();
    }
    // dormers between the gables, and chimneys on the ridge
    for (i = 0; i < bays; i++) {
      if (isGable(i) || isGable(i - 1) || isGable(i + 1) || (i % 2)) continue;
      var dx = (i + 0.5) * bw, dy = eave + 0.9, dz = -Math.tan(PI / 2 - pitch) * 0.9 - 0.25;
      b.push(); b.move(dx, dy, dz + 0.05); b.set(key); b.tint(1);
      b.wall(1.9, 1.7, 0.3, [{ x: 0.95, y: 0.25, w: 1.2, h: 1.25, type: 'flat', fill: K.mullion({ lights: 2, rows: 1, hood: false, recess: 0.1, lit: R() < (o.lit || 0) ? 0.5 : 0 }) }], { sides: true });
      b.move(0.95, 1.7, 0); b.gable(1.9, 0.95, 0.3, [], { raise: 0.2, finial: false });
      b.set(o.roof || 'tile'); var dh = Math.tan(0.95) * 0.95, back = -2.6;
      b.quad(1.05, -0.05, 0, 1.05, -0.05, back, 0, dh, back, 0, dh, 0); b.quad(-1.05, -0.05, back, -1.05, -0.05, 0, 0, dh, 0, 0, dh, back);
      b.set(key); b.quad(0.95, -1.7, 0, 0.95, -1.7, back, 0.95, 0, back, 0.95, 0, 0); b.quad(-0.95, -1.7, back, -0.95, -1.7, 0, -0.95, 0, 0, -0.95, 0, back);
      b.pop();
    }
    var nch = o.chimneys === undefined ? Math.max(2, Math.round(len / 16)) : o.chimneys;
    for (i = 0; i < nch; i++) {
      b.push(); b.move((i + 0.5) * len / nch + (R() - 0.5) * 3, eave + ridge - 1.6, -depth / 2 + (R() - 0.5) * 2); b.set(key); b.tint(0.95);
      b.chimney(1.5, 0.95, 4.2 + R() * 0.8, 3); b.pop();
    }
    if (o.ivy) {
      b.push(); b.move(0, 0, 0.0);
      K.ivy(b, 0.2, len - 0.2, 0.1, o.ivyTo || eave * 0.85, { seed: (o.seed || 1) * 13 + 5, avoid: avoid, cover: o.ivy, tints: o.ivyTints || [[0.1, 0.16, 0.04]], step: 0.3 });
      b.pop();
    }
    return ridge;
  }
  K.range = range;

  // a lamp standard: a cast-iron post and a four-sided lantern, lit
  function lamp(b) {
    b.set('iron'); b.tint(1);
    b.prism(8, 0.2, 0.13, 0, 0.5, PI / 8, ''); b.prism(8, 0.13, 0.075, 0.5, 0.75, PI / 8, ''); b.cyl(0.062, 0.05, 0.75, 3.3, 8);
    b.prism(8, 0.05, 0.11, 3.3, 3.42, PI / 8, ''); b.prism(4, 0.3, 0.3, 3.42, 3.46, PI / 4, 'yY');
    for (var k = 0; k < 4; k++) { var a = k * PI / 2 + PI / 4, x0 = Math.sin(a) * 0.19, z0 = Math.cos(a) * 0.19, x1 = Math.sin(a) * 0.27, z1 = Math.cos(a) * 0.27; b.push(); b.move(0, 3.46, 0); b.quad(x0 - 0.012, 0, z0, x0 + 0.012, 0, z0, x1 + 0.012, 0.52, z1, x1 - 0.012, 0.52, z1); b.quad(x0, 0, z0 - 0.012, x0, 0, z0 + 0.012, x1, 0.52, z1 + 0.012, x1, 0.52, z1 - 0.012); b.pop(); }
    b.prism(4, 0.42, 0.06, 3.98, 4.2, PI / 4, 'y'); b.push(); b.move(0, 4.26, 0); b.ball(0.05, 6); b.pop();
    b.set('glass'); b.tint(1, 1, 1, 1); b.prism(4, 0.255, 0.365, 3.47, 3.97, PI / 4, '');
    b.tint(1);
  }
  K.lamp = lamp;

  /* ---------- finishing: join up shared corners, hand back plain arrays ---------- */
  // Each bucket becomes { pos, nrm, uv, col, idx }, with corners that are the same in every respect stored once.
  K.finish = function (b) {
    var out = {}, transfer = [];
    Object.keys(b.bufs).forEach(function (key) {
      var B = b.bufs[key], n = B.n; if (!n) return;
      var p = B.p, nr = B.nr, uv = B.uv, c = B.c;
      var size = 1; while (size < n * 2) size <<= 1;
      var table = new Int32Array(size).fill(-1), mask = size - 1, remap = new Uint32Array(n), m = 0;
      var q = new Int32Array(n * 9), i, j;
      for (i = 0; i < n; i++) {
        q[i * 9] = Math.round(p[i * 3] * 2000); q[i * 9 + 1] = Math.round(p[i * 3 + 1] * 2000); q[i * 9 + 2] = Math.round(p[i * 3 + 2] * 2000);
        q[i * 9 + 3] = Math.round(nr[i * 3] * 120); q[i * 9 + 4] = Math.round(nr[i * 3 + 1] * 120); q[i * 9 + 5] = Math.round(nr[i * 3 + 2] * 120);
        q[i * 9 + 6] = Math.round(uv[i * 2] * 4096); q[i * 9 + 7] = Math.round(uv[i * 2 + 1] * 4096);
        q[i * 9 + 8] = c[i * 4] | (c[i * 4 + 1] << 8) | (c[i * 4 + 2] << 16) | (c[i * 4 + 3] << 24);
      }
      var first = new Uint32Array(n);
      for (i = 0; i < n; i++) {
        var h = 0; for (j = 0; j < 9; j++) h = Math.imul(h ^ q[i * 9 + j], 0x9E3779B1) + 0x7F4A7C15 | 0;
        h = (h ^ (h >>> 15)) & mask;
        for (;;) {
          var e = table[h];
          if (e < 0) { table[h] = m; first[m] = i; remap[i] = m++; break; }
          var f = first[e], same = true;
          for (j = 0; j < 9; j++) if (q[f * 9 + j] !== q[i * 9 + j]) { same = false; break; }
          if (same) { remap[i] = e; break; }
          h = (h + 1) & mask;
        }
      }
      var pos = new Float32Array(m * 3), nrm = new Float32Array(m * 3), uvs = new Float32Array(m * 2), col = new Uint8Array(m * 4);
      for (i = 0; i < m; i++) {
        var s = first[i];
        pos[i * 3] = p[s * 3]; pos[i * 3 + 1] = p[s * 3 + 1]; pos[i * 3 + 2] = p[s * 3 + 2];
        nrm[i * 3] = nr[s * 3]; nrm[i * 3 + 1] = nr[s * 3 + 1]; nrm[i * 3 + 2] = nr[s * 3 + 2];
        uvs[i * 2] = uv[s * 2]; uvs[i * 2 + 1] = uv[s * 2 + 1];
        col[i * 4] = c[s * 4]; col[i * 4 + 1] = c[s * 4 + 1]; col[i * 4 + 2] = c[s * 4 + 2]; col[i * 4 + 3] = c[s * 4 + 3];
      }
      out[key] = { pos: pos, nrm: nrm, uv: uvs, col: col, idx: remap, tris: n / 3 };
      transfer.push(pos.buffer, nrm.buffer, uvs.buffer, col.buffer, remap.buffer);
    });
    return { buckets: out, transfer: transfer };
  };

  K.sets = {};   // the sets register themselves here: K.sets.harper = function (detail) { ... return { buckets, ... } }
  G.ASKit = K; (G.EX = G.EX || {}).kit = K;
})(typeof self !== 'undefined' ? self : this);
