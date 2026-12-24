/*
 * Static scenery builder and chunk streaming (RP.B). Maps call these helpers (mostly through RP.Kit in mapkit.js); each
 * one writes triangles into a bucket per 128 m chunk and per detail class, and (where it says so) a collision box
 * into RP.W. B.finish() turns every bucket into one mesh that shares one material (RP.mat.town, a texture array, see
 * maptex.js), so a chunk of town is three draw calls however many surfaces it has:
 *
 *   'shell'   walls, roofs, paving, roads: drawn out to the preset's draw distance, casts shadows
 *   'detail'  balconies, props, street clutter: drawn near the camera only, casts shadows
 *   'flat'    windows, shutters, signs, lamps: drawn near the camera only, no shadows
 *   'veil'    railings: blended, so far off they thin out to a grey haze instead of breaking up into dashes
 *   'far'     one plain box per building, all chunks in one mesh: drawn for the chunks beyond the draw distance
 *
 * The terrain is cut into the same chunks at three resolutions (2 m, 4 m, and 8 m merged into one mesh for the far
 * coast, 16 m on Low). The middle and far meshes list only the chunks that are in view, so each is one draw call. On Low
 * every class is one mesh for the whole map, drawn in pieces (B.low). B.stream(camera), called every frame from
 * RP.Sea.update, shows what is near, hides the rest, and builds a chunk's terrain meshes the first time they are needed.
 * Plants are drawn by flora.js.
 *
 * UVs are in metres (the code-made textures tile per metre or per few metres). Every vertex carries a colour that
 * tints the texture and holds a little baked ambient occlusion (darker at the foot of walls and under eaves); the
 * colour's alpha byte is the material id (RP.MT), which the shader turns into a texture layer and roughness.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var B = RP.B = {};
  var CH = B.CH = 128, CELL = 64;   // chunk side (m); the many small things go in smaller cells, so fewer are drawn round the edges
  // how far each class is drawn, per quality preset (metres from the camera to the chunk's edge)
  B.RANGE = {
    // near: detail and flat classes; fol: the soft shade under trees and tables; tnear: finest terrain; far: shells and mid terrain (beyond it a
    // chunk is in the far meshes); civ: how far bystanders are drawn; steps: terrain cell size (m) near, mid, far
    low:    { near: 72,  fol: 100, tnear: 28,  far: 250, civ: 110, steps: [2, 4, 16] },
    medium: { near: 150, fol: 200, tnear: 80,  far: 480, civ: 240, steps: [2, 4, 8] },
    high:   { near: 250, fol: 360, tnear: 190, far: 720, civ: 500, steps: [2, 4, 8] }
  };

  // ------------------------------------------------------------------ buckets (growable typed arrays)
  function Bucket(cls, cx, cz) {
    this.cls = cls; this.cx = cx; this.cz = cz; this.n = 0; this.ni = 0; this.cap = 512; this.icap = 1024;
    this.pos = new Float32Array(this.cap * 3); this.nrm = new Int8Array(this.cap * 3); this.uv = new Float32Array(this.cap * 2);
    this.col = new Uint8Array(this.cap * 4); this.idx = new Uint32Array(this.icap);
  }
  Bucket.prototype.need = function (nv, ni) {
    if (this.n + nv > this.cap) {
      var c = this.cap; while (this.n + nv > c) c *= 2;
      var p = new Float32Array(c * 3); p.set(this.pos.subarray(0, this.n * 3)); this.pos = p;
      var nn = new Int8Array(c * 3); nn.set(this.nrm.subarray(0, this.n * 3)); this.nrm = nn;
      var u = new Float32Array(c * 2); u.set(this.uv.subarray(0, this.n * 2)); this.uv = u;
      var cl = new Uint8Array(c * 4); cl.set(this.col.subarray(0, this.n * 4)); this.col = cl;
      this.cap = c;
    }
    if (this.ni + ni > this.icap) {
      var ic = this.icap; while (this.ni + ni > ic) ic *= 2;
      var ix = new Uint32Array(ic); ix.set(this.idx.subarray(0, this.ni)); this.idx = ix; this.icap = ic;
    }
  };
  function enc(v) { return v <= 0 ? 0 : v >= 1 ? 255 : Math.sqrt(v) * 255 + 0.5 | 0; }   // linear -> gamma 2 byte (squared in the shader)
  Bucket.prototype.vert = function (x, y, z, nx, ny, nz, u, v, r, g, b, mt) {
    var i = this.n++, a = i * 3;
    this.pos[a] = x; this.pos[a + 1] = y; this.pos[a + 2] = z;
    this.nrm[a] = nx * 127; this.nrm[a + 1] = ny * 127; this.nrm[a + 2] = nz * 127;
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v;
    a = i * 4; this.col[a] = enc(r); this.col[a + 1] = enc(g); this.col[a + 2] = enc(b); this.col[a + 3] = mt;
    return i;
  };

  var WHITE = new T.Color(1, 1, 1);
  B.reset = function () {
    B.lite = RP.R.qname === 'low';   // the makers of small things give Low plainer shapes: the same places, fewer triangles
    B.buckets = {}; B.handles = {}; B.chunks = {}; B.chunkList = []; B.meshes = []; B.instanced = []; B.tris = 0; B.cls = 'shell';
    B.crowns = {}; B.strips = []; B.shades = {}; B.cells = []; B.land = null; RP.Open.reset(); B.farTown = null; B.farLand = null; B.midLand = null; B.rings = []; B.patches = []; B.wings = []; B.hills = []; B.low = {}; B.places = [];
  };
  function chunkOf(cx, cz) {
    var k = cx + '|' + cz, c = B.chunks[k];
    if (!c) {
      c = B.chunks[k] = { cx: cx, cz: cz, x0: cx * CH, z0: cz * CH, x1: (cx + 1) * CH, z1: (cz + 1) * CH, d: 1e9,
        shell: null, open: null, trim: null, flat: null, veil: null, shade: null, tn: null, pc: {}, far: false, mid: false, farTown: null, farLand: null, midLand: null };
      B.chunkList.push(c);
    }
    return c;
  }
  B.chunkAt = function (x, z) { return chunkOf(Math.floor(x / CH), Math.floor(z / CH)); };
  // a handle to write one material into the bucket of the chunk that holds (x, z). cls: 'shell' | 'detail' | 'flat' | 'far'
  function bucket(mat, x, z, cls) {
    if (cls && cls.indexOf('noshadow') >= 0) cls = 'flat';
    var def = RP.MTDEF[mat] || RP.MTDEF.stucco;
    cls = cls || def.cls || B.cls;
    var S = cls === 'detail' ? CELL : CH, cx = Math.floor(x / S), cz = Math.floor(z / S), k = cls + '|' + cx + '|' + cz, hk = k + '|' + mat;
    var h = B.handles[hk];
    if (h) return h;
    var b = B.buckets[k];
    if (!b) { b = B.buckets[k] = new Bucket(cls, cx, cz); if (S === CH) chunkOf(cx, cz); }
    return (B.handles[hk] = { b: b, mt: def.id, tint: def.tint || null, dbl: !!def.dbl });
  }
  B.bucket = bucket;

  // a quad from 4 corners (counter-clockwise seen from the front), UVs given per corner, colour per corner
  var _a = new T.Vector3(), _b = new T.Vector3(), _n = new T.Vector3();
  B.quad = function (h, p0, p1, p2, p3, uv, c0, c1, c2, c3) {
    var bk = h.b, t = h.tint;
    _a.subVectors(p1, p0); _b.subVectors(p3, p0); _n.crossVectors(_a, _b);
    if (_n.lengthSq() < 1e-10) { _a.subVectors(p2, p1); _b.subVectors(p3, p1); _n.crossVectors(_a, _b); if (_n.lengthSq() < 1e-10) return; }   // no area: nothing to draw
    _n.normalize();
    c0 = c0 || WHITE; c1 = c1 || c0; c2 = c2 || c0; c3 = c3 || c0;
    var tr = t ? t.r : 1, tg = t ? t.g : 1, tb = t ? t.b : 1;
    bk.need(h.dbl ? 8 : 4, h.dbl ? 12 : 6);
    var i0 = bk.vert(p0.x, p0.y, p0.z, _n.x, _n.y, _n.z, uv[0], uv[1], c0.r * tr, c0.g * tg, c0.b * tb, h.mt);
    bk.vert(p1.x, p1.y, p1.z, _n.x, _n.y, _n.z, uv[2], uv[3], c1.r * tr, c1.g * tg, c1.b * tb, h.mt);
    bk.vert(p2.x, p2.y, p2.z, _n.x, _n.y, _n.z, uv[4], uv[5], c2.r * tr, c2.g * tg, c2.b * tb, h.mt);
    bk.vert(p3.x, p3.y, p3.z, _n.x, _n.y, _n.z, uv[6], uv[7], c3.r * tr, c3.g * tg, c3.b * tb, h.mt);
    var ix = bk.idx, k = bk.ni;
    ix[k] = i0; ix[k + 1] = i0 + 1; ix[k + 2] = i0 + 2; ix[k + 3] = i0; ix[k + 4] = i0 + 2; ix[k + 5] = i0 + 3; bk.ni += 6;
    if (h.dbl) {   // cloth is seen from both sides
      var j0 = bk.vert(p0.x, p0.y, p0.z, -_n.x, -_n.y, -_n.z, uv[0], uv[1], c0.r * tr, c0.g * tg, c0.b * tb, h.mt);
      bk.vert(p1.x, p1.y, p1.z, -_n.x, -_n.y, -_n.z, uv[2], uv[3], c1.r * tr, c1.g * tg, c1.b * tb, h.mt);
      bk.vert(p2.x, p2.y, p2.z, -_n.x, -_n.y, -_n.z, uv[4], uv[5], c2.r * tr, c2.g * tg, c2.b * tb, h.mt);
      bk.vert(p3.x, p3.y, p3.z, -_n.x, -_n.y, -_n.z, uv[6], uv[7], c3.r * tr, c3.g * tg, c3.b * tb, h.mt);
      k = bk.ni; ix = bk.idx;
      ix[k] = j0; ix[k + 1] = j0 + 2; ix[k + 2] = j0 + 1; ix[k + 3] = j0; ix[k + 4] = j0 + 3; ix[k + 5] = j0 + 2; bk.ni += 6;
    }
  };
  // a triangle (for gables and fans)
  // the same with a normal for each corner (N: four Vector3s), for ground that has to be lit like the land it meets
  B.quadN = function (h, P, N, uv, c) {
    var bk = h.b, i0, i; bk.need(4, 6);
    for (i = 0; i < 4; i++) { var k = bk.vert(P[i].x, P[i].y, P[i].z, N[i].x, N[i].y, N[i].z, uv[i * 2], uv[i * 2 + 1], c[i].r, c[i].g, c[i].b, h.mt); if (!i) i0 = k; }
    [0, 1, 2, 0, 2, 3].forEach(function (q) { bk.idx[bk.ni++] = i0 + q; });
  };
  B.tri = function (h, p0, p1, p2, uv, c) {
    var bk = h.b, t = h.tint; c = c || WHITE;
    _a.subVectors(p1, p0); _b.subVectors(p2, p0); _n.crossVectors(_a, _b); if (_n.lengthSq() < 1e-10) return; _n.normalize();
    var r = c.r * (t ? t.r : 1), g = c.g * (t ? t.g : 1), b = c.b * (t ? t.b : 1);
    bk.need(3, 3);
    var i0 = bk.vert(p0.x, p0.y, p0.z, _n.x, _n.y, _n.z, uv[0], uv[1], r, g, b, h.mt);
    bk.vert(p1.x, p1.y, p1.z, _n.x, _n.y, _n.z, uv[2], uv[3], r, g, b, h.mt);
    bk.vert(p2.x, p2.y, p2.z, _n.x, _n.y, _n.z, uv[4], uv[5], r, g, b, h.mt);
    bk.idx[bk.ni++] = i0; bk.idx[bk.ni++] = i0 + 1; bk.idx[bk.ni++] = i0 + 2;
  };

  // oriented box: centre (x, z), bottom y0, size w (local x) h d (local z), yaw. opts:
  //   col (THREE.Color linear), uvs (metres per texture repeat, default 1), ao (darken bottom, 0..1), noTop, noSides,
  //   bottom, collide (adds a W box with mat/cover/kind from opts), topCol, cls (detail class), topMat (another
  //   material for the top face), fitUV ([nu, nv]: the side faces show exactly nu x nv texture tiles), noBack, noEnds (no
  //   side at -z, at -x and +x: they are against something)
  var _p = [];
  for (var _i = 0; _i < 8; _i++) _p.push(new T.Vector3());
  B.box = function (mat, x, y0, z, w, h, d, yaw, opts) {
    opts = opts || {};
    var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0), hx = w / 2, hz = d / 2, y1 = y0 + h;
    var col = opts.col || WHITE, ao = opts.ao == null ? 0.25 : opts.ao, us = opts.uvs || 1;
    var cb = ao ? col.clone().multiplyScalar(1 - ao) : col, ct = opts.topCol || col;
    function P(i, lx, y, lz) { return _p[i].set(x + lx * c + lz * s, y, z - lx * s + lz * c); }
    var bk = bucket(mat, x, z, opts.cls || opts.flags);
    // corners: 0..3 bottom (-x-z, +x-z, +x+z, -x+z), 4..7 top
    P(0, -hx, y0, -hz); P(1, hx, y0, -hz); P(2, hx, y0, hz); P(3, -hx, y0, hz);
    P(4, -hx, y1, -hz); P(5, hx, y1, -hz); P(6, hx, y1, hz); P(7, -hx, y1, hz);
    var p = _p;
    // UVs: u along the face, v up the face (metres / us), world-anchored v so stacked boxes line up
    var v0 = y0 / us, v1 = y1 / us, uw = w / us, ud = d / us;
    if (opts.fitUV) { v0 = 0; v1 = opts.fitUV[1]; uw = ud = opts.fitUV[0]; }
    if (!opts.noSides) {   // (noEnds: the two ends along x, or along z if it says 'z', aren't drawn)
      var ez = opts.noEnds === 'z', ex = opts.noEnds && !ez;
      if (!ez) B.quad(bk, p[3], p[2], p[6], p[7], [0, v0, uw, v0, uw, v1, 0, v1], cb, cb, col, col);   // +z (front)
      if (!ez && !opts.noBack) B.quad(bk, p[1], p[0], p[4], p[5], [0, v0, uw, v0, uw, v1, 0, v1], cb, cb, col, col);   // -z
      if (!ex) B.quad(bk, p[2], p[1], p[5], p[6], [0, v0, ud, v0, ud, v1, 0, v1], cb, cb, col, col);   // +x
      if (!ex) B.quad(bk, p[0], p[3], p[7], p[4], [0, v0, ud, v0, ud, v1, 0, v1], cb, cb, col, col);   // -x
    }
    if (!opts.noTop) {
      var tk = opts.topMat ? bucket(opts.topMat, x, z, opts.cls || opts.flags) : bk, ts = opts.topUvs || us;
      B.quad(tk, p[7], p[6], p[5], p[4], [x / ts - hx / ts, z / ts + hz / ts, x / ts + hx / ts, z / ts + hz / ts, x / ts + hx / ts, z / ts - hz / ts, x / ts - hx / ts, z / ts - hz / ts], ct);
    }
    if (opts.bottom) B.quad(bk, p[0], p[1], p[2], p[3], [0, 0, w / us, 0, w / us, d / us, 0, d / us], cb);
    if (opts.collide) {
      return W.addBox({ x: x, z: z, y0: y0, y1: y1, hx: hx, hz: hz, yaw: yaw || 0, mat: opts.collide, cover: !!opts.cover, kind: opts.kind || '', see: !!opts.see, deck: !!opts.deck });
    }
    return null;
  };

  // geometry from a THREE.BufferGeometry, transformed, into a bucket (columns, domes, boat hulls...). opts: uvs, uScale,
  // vScale, uOff, vOff, pitch, roll, cls, aoY + ao, inside (draw the inner faces: the underside of a vault), matrix (a
  // THREE.Matrix4 used in place of x, y, z, yaw and the scales)
  var _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _nm = new T.Matrix3(), _gv = new T.Vector3(), _gn = new T.Vector3();
  B.geo = function (mat, g, x, y, z, yaw, sx, sy, sz, col, opts) {
    opts = opts || {};
    if (opts.matrix) _m4.copy(opts.matrix);   // a ready-made world matrix (a baked model's part); x, z still pick the chunk
    else {
      _e.set(opts.pitch || 0, yaw || 0, opts.roll || 0, 'YXZ'); _q.setFromEuler(_e);
      _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy == null ? sx : sy, sz == null ? sx : sz));
    }
    _nm.getNormalMatrix(_m4);
    var h = bucket(mat, x, z, opts.cls || opts.flags), bk = h.b, t = h.tint;
    var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, I = g.index;
    col = col || WHITE;
    var tr = col.r * (t ? t.r : 1), tg = col.g * (t ? t.g : 1), tb = col.b * (t ? t.b : 1);
    var uvs = opts.uvs || 1, v = _gv, n = _gn, nI = I ? I.count : P.count, flip = opts.matrix ? _m4.determinant() < 0 : (sx * (sy == null ? sx : sy) * (sz == null ? sx : sz)) < 0;
    bk.need(P.count * (h.dbl ? 2 : 1), nI * (h.dbl ? 2 : 1));
    var base = bk.n, uS = (opts.uScale || 1) / uvs, vS = (opts.vScale || 1) / uvs, uO = opts.uOff || 0, vO = opts.vOff || 0;
    for (var pass = 0; pass < (h.dbl ? 2 : 1); pass++) {
      for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(_m4);
        if (N) n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); else n.set(0, 1, 0);
        // lumps: each vertex pushed in or out along its normal by a hash of where it is (so copies of a vertex on a
        // seam move together); a tree's crown stops being a smooth ellipsoid
        if (opts.lump) v.addScaledVector(n, (M.hash2(v.x * 0.61 + v.y * 0.29, v.z * 0.61 - v.y * 0.17) - 0.5) * opts.lump);
        // a crown's normals point out from a spot well below its middle, so it is lit as one rounded mass and its
        // underside (facing the ground, so lit by almost nothing) no longer shows as a black disc against the sky
        if (opts.normFrom) n.subVectors(v, opts.normFrom).normalize();
        if (pass || opts.inside) n.multiplyScalar(pass && opts.inside ? 1 : -1);
        var k = 1;
        if (opts.aoY != null) k = 1 - opts.ao * M.clamp(1 - (v.y - opts.aoY) / 1.2, 0, 1);
        var cr = tr * k, cg = tg * k, cb = tb * k;
        if (C) { cr *= C.getX(i); cg *= C.getY(i); cb *= C.getZ(i); }
        bk.vert(v.x, v.y, v.z, n.x, n.y, n.z, U ? U.getX(i) * uS + uO : v.x / uvs, U ? U.getY(i) * vS + vO : v.z / uvs, cr, cg, cb, h.mt);
      }
      var b0 = base + pass * P.count, rev = (flip !== !!pass) !== !!opts.inside;
      for (i = 0; i < nI; i += 3) {
        var a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
        bk.idx[bk.ni++] = b0 + a; bk.idx[bk.ni++] = b0 + (rev ? c : b); bk.idx[bk.ni++] = b0 + (rev ? b : c);
      }
    }
  };

  // A strip along a line: roads, lanes, paths. pts [{x, z, y?}]: it lies on the ground (what people stand on) unless y is
  // given. opts: col, lift, uvs, cls; cols: where its lengthwise lines run, in metres from the middle, left to right
  // (as many as a strip that wide needs, unless given); centre: u counts from the middle; skirt: its rims turn down
  // this far; ground(x, z): what it lies on; step: metres between its rows (2); dense: the points are close enough together already
  B.ribbon = function (mat, pts, width, opts) {
    opts = opts || {};
    var col = opts.col || WHITE, lift = opts.lift == null ? 0.015 : opts.lift, us = opts.uvs || 2, hw = width / 2, rs = [], cols = opts.cols, sk = opts.skirt || 0, dim = col.clone().multiplyScalar(0.6), i, j, k;
    if (!cols) { k = Math.max(1, Math.ceil(width / 1.9)); cols = []; for (i = 0; i <= k; i++) cols.push(-hw + width * i / k); }
    if (opts.dense) rs = pts;
    else {
      for (i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (opts.step || 2)));
        for (k = 0; k < n; k++) { var t = k / n; rs.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y != null && b.y != null ? a.y + (b.y - a.y) * t : null }); }
      }
      rs.push(pts[pts.length - 1]);
    }
    var m = cols.length, R = [], dist = 0;
    for (i = 0; i < rs.length; i++) {
      var p = rs[i], q = rs[Math.min(rs.length - 1, i + 1)], o = rs[Math.max(0, i - 1)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, row = [];
      if (i) dist += Math.hypot(p.x - o.x, p.z - o.z);
      for (j = 0; j < m; j++) {
        var x = p.x - nx * cols[j], z = p.z - nz * cols[j], w = i && R[i - 1][j];
        if (w && (x - w.x) * (p.x - o.x) + (z - w.z) * (p.z - o.z) < 0) { x = w.x; z = w.z; }   // (inside a hairpin the edge would run backwards)
        var y = p.y != null ? p.y : (opts.ground || W.terrainH)(x, z); if (p.low != null && y < p.low) y = p.low; if (p.high != null && y > p.high) y = p.high;   // (low, high: a road keeps its own level there, see K.roads)
        row.push({ x: x, y: y + lift, z: z, u: (cols[j] + (opts.centre ? 0 : hw)) / us });
      }
      row.v = dist / us; row.x = p.x; row.z = p.z; row.nx = nx; row.nz = nz; R.push(row);
    }
    B.strips.push(R.map(function (r) { return [(r[0].x + r[m - 1].x) / 2, (r[0].z + r[m - 1].z) / 2, Math.hypot(r[0].x - r[m - 1].x, r[0].z - r[m - 1].z) / 2]; }));   // (nothing grows on it: grass.js)
    var last = null, base = 0;
    function put(h, i) {
      var row = R[i], up = R[Math.min(R.length - 1, i + 1)], dn = R[Math.max(0, i - 1)], b0 = h.b.n;
      function v(x, y, z, u, c) { h.b.vert(x, y, z, _n.x, _n.y, _n.z, u, row.v, c.r, c.g, c.b, h.mt); }
      for (var j = 0; j < m; j++) {
        var p = row[j], l = row[Math.max(0, j - 1)], r = row[Math.min(m - 1, j + 1)];
        _a.set(up[j].x - dn[j].x, up[j].y - dn[j].y, up[j].z - dn[j].z); _b.set(r.x - l.x, r.y - l.y, r.z - l.z); _n.crossVectors(_a, _b); if (_n.lengthSq() < 1e-9) _n.set(0, 1, 0); _n.normalize(); if (_n.y < 0.2) _n.set(0, 1, 0);
        if (sk && !j) v(p.x + row.nx * 0.08, p.y - sk, p.z + row.nz * 0.08, p.u - 0.08 / us, dim);
        v(p.x, p.y, p.z, p.u, col);
        if (sk && j === m - 1) v(p.x - row.nx * 0.08, p.y - sk, p.z - row.nz * 0.08, p.u + 0.08 / us, dim);
      }
      return b0;
    }
    var nc = m + (sk ? 2 : 0);
    for (i = 1; i < R.length; i++) {
      var h = bucket(mat, (R[i].x + R[i - 1].x) / 2, (R[i].z + R[i - 1].z) / 2, opts.cls); h.b.need(nc * 2, (nc - 1) * 6);
      if (h !== last) { base = put(h, i - 1); last = h; }
      var top = put(h, i), ix = h.b.idx;
      for (j = 0; j < nc - 1; j++) { k = h.b.ni; ix[k] = base + j; ix[k + 1] = top + j; ix[k + 2] = top + j + 1; ix[k + 3] = base + j; ix[k + 4] = top + j + 1; ix[k + 5] = base + j + 1; h.b.ni += 6; }
      base = top;
    }
    return R;
  };

  // ------------------------------------------------------------------ crowns, for the guards' eyes
  // How many metres of leaves lie on the line between two points (guards who have not noticed you yet can't see through
  // them, just as you can't: see AI's canSee). Crowns are ellipsoids (B.crowns, written by flora.js): near enough for this.
  B.leavesBetween = function (x0, y0, z0, x1, y1, z1) {
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.sqrt(dx * dx + dy * dy + dz * dz), n = Math.ceil(L / 4), seen = [], sum = 0, last = '';
    for (var i = 0; i <= n; i++) {
      var k = Math.floor((x0 + dx * i / n) / 8) + '|' + Math.floor((z0 + dz * i / n) / 8), l = k !== last && B.crowns[k]; last = k; if (!l) continue;
      for (var j = 0; j < l.length; j++) {
        var e = l[j]; if (seen.indexOf(e) >= 0) continue; seen.push(e);
        var ox = (x0 - e[0]) / e[3], oy = (y0 - e[1]) / e[4], oz = (z0 - e[2]) / e[5], ux = dx / e[3], uy = dy / e[4], uz = dz / e[5];
        var a = ux * ux + uy * uy + uz * uz, b = ox * ux + oy * uy + oz * uz, c = ox * ox + oy * oy + oz * oz - 1, q = b * b - a * c; if (q <= 0) continue;
        q = Math.sqrt(q); sum += Math.max(0, Math.min(1, (-b + q) / a) - Math.max(0, (-b - q) / a)) * L;
      }
    }
    return sum;
  };
  // ------------------------------------------------------------------ ground shade (one InstancedMesh per chunk)
  // A soft dark patch on the ground under a tree, a parasol, a table, a parked car: what makes things stand on the
  // ground where the sun's shadow map does not reach (everywhere on Low, beyond about 34 m on the other presets).
  // rx, rz: half sizes in metres; on open ground the patch lies along the slope, on anything built it lies flat.
  var _sm = new T.Matrix4(), _sq = new T.Quaternion(), _sq2 = new T.Quaternion(), _sp = new T.Vector3(), _ss = new T.Vector3(), _sn = new T.Vector3(), _sup = new T.Vector3(0, 1, 0);
  B.shade = function (x, y, z, rx, rz, yaw) {
    var k = Math.floor(x / CH) + '|' + Math.floor(z / CH), l = B.shades[k];
    if (!l) l = B.shades[k] = { m: [], cx: Math.floor(x / CH), cz: Math.floor(z / CH) };
    _sq.setFromAxisAngle(_sup, yaw || 0);
    if (Math.abs(y - W.terrainH(x, z)) < 0.3) { W.terrainN(x, z, _sn); _sq2.setFromUnitVectors(_sup, _sn); _sq.premultiply(_sq2); }
    _sm.compose(_sp.set(x, y + 0.035, z), _sq, _ss.set(rx * 2, 1, (rz == null ? rx : rz) * 2));
    for (var i = 0; i < 16; i++) l.m.push(_sm.elements[i]);
  };

  // ------------------------------------------------------------------ finish: buckets -> meshes, per chunk
  function geoFrom(b) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(b.pos.slice(0, b.n * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(b.nrm.slice(0, b.n * 3), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(b.uv.slice(0, b.n * 2), 2));
    g.setAttribute('aCol', new T.BufferAttribute(b.col.slice(0, b.n * 4), 4, true));
    g.setIndex(new T.BufferAttribute(b.n > 65535 ? b.idx.slice(0, b.ni) : new Uint16Array(b.idx.subarray(0, b.ni)), 1));
    g.computeBoundingSphere();
    return g;
  }
  // ------------------------------------------------------------------ Low: every block of a kind in one mesh
  // The lowest setting has few draw calls to spend, so there each class of scenery is one mesh for the whole map, its triangles listed in pieces
  // SQ metres across (B.low). B.stream takes the pieces that are near enough and in the picture; three.js draws the first run of them, and the
  // others go out in one more call straight after it (onAfterRender), while their vertices and shader are still in place. Nothing is uploaded
  // as the view turns, and what lies behind the camera is not drawn.
  var SQ = 32;
  function joined(g, mat, name, scene) {   // (scene: one of its own, for what is drawn into the sun's map)
    var m = new T.Mesh(g, mat), by = g.index.array.BYTES_PER_ELEMENT, st = new Int32Array(256), ct = new Int32Array(256), n = 0;
    m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false;
    m.none = function () { n = 0; };
    m.take = function (p) {   // a piece: { at: its first index, n: how many, box }
      if (n && st[n - 1] + ct[n - 1] * by === p.at * by) { ct[n - 1] += p.n; return; }
      if (n === st.length) { var a = new Int32Array(n * 2), b = new Int32Array(n * 2); a.set(st); b.set(ct); st = a; ct = b; }
      st[n] = p.at * by; ct[n++] = p.n;
    };
    m.done = function () { m.visible = n > 0; g.setDrawRange(st[0] / by, n ? ct[0] : 0); };
    m.onAfterRender = function (r) {
      if (n < 2) return;
      var gl = r.getContext(), ty = by === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, many = r.extensions.has('WEBGL_multi_draw') && r.extensions.get('WEBGL_multi_draw'), sum = 0, i;
      if (many) many.multiDrawElementsWEBGL(gl.TRIANGLES, ct, 1, ty, st, 1, n - 1);
      for (i = 1; i < n; i++) { sum += ct[i]; if (!many) gl.drawElements(gl.TRIANGLES, ct[i], ty, st[i]); }
      r.info.update(sum, gl.TRIANGLES, 1);
    };
    if (scene) { scene.add(m); return m; } RP.R.scene.add(m); return (B.low[name] = m);
  }
  // sorts triangles (the first ni of ix, corners in P) into squares, writes them into `to` from `at` on with v0 added to each corner's number -> the pieces
  function pieces(P, ix, ni, to, at, v0, size) {
    var by = {}, L = [], i, j, k;
    for (i = 0; i < ni; i += 3) {
      var a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; k = Math.floor((P[a] + P[b] + P[c]) / 3 / size) + '|' + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / size);
      (by[k] || (by[k] = [])).push(i);
    }
    for (k in by) {
      var q = by[k], x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, o = { at: at, n: q.length * 3, box: null, d: 0, on: false };
      for (i = 0; i < q.length; i++) for (j = 0; j < 3; j++) {
        var v = ix[q[i] + j], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; to[at++] = v + v0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      o.box = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1)); L.push(o);
    }
    return L;
  }
  // buckets of one class -> its mesh; each bucket's pieces are left in b.pc
  function join(name, list, mat) {
    var nv = 0, ni = 0, v0 = 0, at = 0, g = new T.BufferGeometry(); list.forEach(function (b) { nv += b.n; ni += b.ni; }); if (!ni) return;
    var pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 3), uv = new Float32Array(nv * 2), col = new Uint8Array(nv * 4), idx = new Uint32Array(ni);
    list.forEach(function (b) {
      pos.set(b.pos.subarray(0, b.n * 3), v0 * 3); nrm.set(b.nrm.subarray(0, b.n * 3), v0 * 3); uv.set(b.uv.subarray(0, b.n * 2), v0 * 2); col.set(b.col.subarray(0, b.n * 4), v0 * 4);
      b.pc = pieces(b.pos, b.idx, b.ni, idx, at, v0, SQ); at += b.ni; v0 += b.n; B.tris += b.ni / 3;
    });
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nrm, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('aCol', new T.BufferAttribute(col, 4, true));
    g.setIndex(new T.BufferAttribute(idx, 1)); g = joined(g, mat, name); g.receiveShadow = true; if (name === 'shell') g.renderOrder = -3;
  }
  // the soft shade under things, one square each (elsewhere they are instances)
  function joinShades(mat) {
    var P = [], U = [], I = [], cs = Object.keys(B.shades), at = 0, L = [], C = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], ix, g = new T.BufferGeometry();
    cs.forEach(function (k) {
      var l = B.shades[k], m = l.m, from = I.length;
      for (var i = 0; i < m.length; i += 16) { var v = P.length / 3; C.forEach(function (c) { P.push(m[i] * c[0] + m[i + 8] * c[1] + m[i + 12], m[i + 1] * c[0] + m[i + 9] * c[1] + m[i + 13], m[i + 2] * c[0] + m[i + 10] * c[1] + m[i + 14]); U.push(c[0] + 0.5, c[1] + 0.5); }); I.push(v, v + 2, v + 1, v + 2, v + 3, v + 1); }
      L.push([l, from, I.length]);
    });
    if (!I.length) return; ix = new Uint32Array(I.length);
    L.forEach(function (q) { chunkOf(q[0].cx, q[0].cz).pc.shade = pieces(P, I.slice(q[1], q[2]), q[2] - q[1], ix, at, 0, SQ); at += q[2] - q[1]; });
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(new T.BufferAttribute(ix, 1));
    joined(g, mat, 'shade').renderOrder = 1;
  }
  // the hills beyond the map: all their patches (B.addPatch) in one mesh, in pieces of 480 m
  function joinHills() {
    var nv = 0, ni = 0, v0 = 0, at = 0, g = new T.BufferGeometry(); B.patches.forEach(function (p) { nv += p.P.length / 3; ni += p.I.length; });
    var pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 3), col = new Uint8Array(nv * 4), idx = new Uint32Array(ni); B.hills = [];
    B.patches.forEach(function (p) { pos.set(p.P, v0 * 3); nrm.set(p.N, v0 * 3); col.set(p.C, v0 * 4); B.hills = B.hills.concat(pieces(p.P, p.I, p.I.length, idx, at, v0, 480)); v0 += p.P.length / 3; at += p.I.length; });
    B.patches = null; g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nrm, 3, true)); g.setAttribute('aCol', new T.BufferAttribute(col, 4, true));
    g.setIndex(new T.BufferAttribute(idx, 1)); joined(g, RP.mat.land, 'hills');
  }
  // the finest ground: room for PLACES chunks of it in one mesh. A chunk is given a place when it first comes near; when all are taken, the one
  // farthest from the camera makes room
  var PLACES = 12, PV = 4485, PN = 26112;   // (65 x 65 corners and four skirts of 65; 8192 triangles and 512 of the skirts)
  function groundFor(c) {
    var m = B.low.ground, P = [], N = [], C = [], I = [], g, i, p, far = null; gridPatch(P, N, C, I, c.x0, c.z0, CH, CH, B.range.steps[0], null, B.range.steps[0] * 1.2); if (!I.length) return null;
    if (!m) {
      g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(PLACES * PV * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(PLACES * PV * 3), 3, true));
      g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(PLACES * PV * 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(PLACES * PN), 1)); m = joined(g, RP.mat.land, 'ground'); B.places = [];
      g = new T.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); g.setIndex(m.geometry.index); joined(g, depthOnly(), 'first').renderOrder = -4;
    }
    if (B.places.length < PLACES) { p = { k: B.places.length, c: null, pc: null, visible: false }; B.places.push(p); }
    else { for (i = 0; i < PLACES; i++) { p = B.places[i]; if (!p.visible && (!far || p.c.d > far.c.d)) far = p; } if (!far) return null; p = far; p.c.tn = null; p.c._tnTried = false; }
    g = m.geometry; p.c = c; p.visible = false; p.pc = pieces(P, I, I.length, g.index.array, p.k * PN, p.k * PV, SQ);
    [['position', P, 3], ['normal', N, 3], ['aCol', C, 4]].forEach(function (q) { var a = g.attributes[q[0]]; a.array.set(q[1], p.k * PV * q[2]); a.addUpdateRange(p.k * PV * q[2], q[1].length); a.needsUpdate = true; });
    g.index.addUpdateRange(p.k * PN, I.length); g.index.needsUpdate = true; return p;
  }
  // What hides the most is drawn first, so that what it hides is never coloured in: the ground near the camera (its depth alone, FIRST metres
  // round), then the walls, nearest first (renderOrder -3), the rocks (flora.js), everything else, and the sky in what is left. It more than
  // halves the work inside the villa's rooms; the order here changes nothing in the picture.
  var FIRST = 48, _depth;
  function depthOnly() { return _depth || (_depth = new T.MeshBasicMaterial({ colorWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })); }   // (set back a hair: the ground itself still passes)
  // what is near enough and in the picture, nearest blocks first
  var _near = [], _walls = [];
  function byD(a, b) { return a.d - b.d; }
  function gap2(b, px, pz) { var dx = px < b.min.x ? b.min.x - px : px > b.max.x ? px - b.max.x : 0, dz = pz < b.min.z ? b.min.z - pz : pz > b.max.z ? pz - b.max.z : 0; return dx * dx + dz * dz; }
  function takeAll(m, L, fr) { if (m && L) for (var i = 0; i < L.length; i++) if (fr.intersectsBox(L[i].box)) m.take(L[i]); }
  function around(c) {   // a block's own box and everything in it: a house written by its middle can stand well over the line
    var b = c.box.clone(); ['shell', 'flat', 'veil', 'shade'].forEach(function (k) { (c.pc[k] || []).forEach(function (p) { b.union(p.box); }); }); return b;
  }
  function pickLow(px, pz, fr) {
    var J = B.low, L = B.chunkList, rg = B.range, i, k, c, d, b; for (k in J) J[k].none();
    _near.length = _walls.length = 0; for (i = 0; i < L.length; i++) { c = L[i]; if (!c.vFar && (!c.box || fr.intersectsBox(c.all || (c.all = around(c))))) _near.push(c); } _near.sort(byD);
    for (i = 0; i < _near.length; i++) {
      c = _near[i]; if (c.pc.shell) for (k = 0; k < c.pc.shell.length; k++) { b = c.pc.shell[k]; if (fr.intersectsBox(b.box)) { b.d = gap2(b.box, px, pz); _walls.push(b); } }
      if (c.vNear) { takeAll(J.flat, c.pc.flat, fr); takeAll(J.veil, c.pc.veil, fr); } if (c.vFol) takeAll(J.shade, c.pc.shade, fr);
      if (c.tn && c.tn.visible) for (k = 0; k < c.tn.pc.length; k++) { b = c.tn.pc[k]; if (!fr.intersectsBox(b.box)) continue; J.ground.take(b); if (gap2(b.box, px, pz) < FIRST * FIRST) J.first.take(b); }
    }
    _walls.sort(byD); for (i = 0; i < _walls.length; i++) J.shell.take(_walls[i]);
    _near.length = 0;
    for (i = 0; i < B.cells.length; i++) {
      c = B.cells[i]; b = c.box; c.d = d = gap2(b, px, pz);
      c.on = d < (c.on ? (rg.near + 8) * (rg.near + 8) : rg.near * rg.near); if (c.on && fr.intersectsBox(b)) _near.push(c);
    }
    _near.sort(byD); if (J.detail) for (i = 0; i < _near.length; i++) J.detail.take(_near[i]);
    takeAll(J.hills, B.hills, fr);
    for (k in J) J[k].done();
  }

  B.finish = function () {
    var R = RP.R, low = R.qname === 'low';
    B.range = B.RANGE[R.qname] || B.RANGE.medium; RP.MapTex.veilU.value = B.range.near;
    var farParts = [], kinds = {};
    Object.keys(B.buckets).forEach(function (k) {
      var b = B.buckets[k]; if (!b.ni) return;
      if (b.cls === 'far') { farParts.push(b); return; }
      if (low) { (kinds[b.cls] || (kinds[b.cls] = [])).push(b); return; }
      var pcs = null, ix = (b.cls === 'shell' || b.cls === 'detail') && new Uint32Array(b.ni); if (ix) { pcs = pieces(b.pos, b.idx, b.ni, ix, 0, 0, SQ); b.idx = ix; }   // (in squares of 32 m, for the sun's map)
      var veil = b.cls === 'veil', mesh = new T.Mesh(geoFrom(b), veil ? RP.mat.veil : RP.mat.town); mesh.userData.pc = pcs;
      mesh.castShadow = b.cls !== 'flat' && !veil; mesh.receiveShadow = true;
      if (mesh.castShadow) mesh.customDepthMaterial = RP.MapTex.depth;   // shadows cut out like the town shader (railings)
      if (b.cls === 'shell') mesh.renderOrder = -3;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.visible = false;
      R.scene.add(mesh); B.meshes.push(mesh);
      var S = b.cls === 'detail' ? CELL : CH, at = { x0: b.cx * S, z0: b.cz * S, x1: (b.cx + 1) * S, z1: (b.cz + 1) * S };
      if (b.cls === 'detail') { at.m = mesh; at.on = false; B.cells.push(at); } else chunkOf(b.cx, b.cz)[b.cls] = mesh;
      B.tris += b.ni / 3;
    });
    for (var kd in kinds) { join(kd, kinds[kd], kd === 'veil' ? RP.mat.veil : RP.mat.town); kinds[kd].forEach(function (b) { if (kd === 'detail') B.cells = B.cells.concat(b.pc); else chunkOf(b.cx, b.cz).pc[kd] = b.pc; }); }
    // the far town: every chunk's building boxes in one mesh; the index buffer lists only the chunks that are far
    if (farParts.length) {
      var nv = 0, ni = 0; farParts.forEach(function (b) { nv += b.n; ni += b.ni; });
      var all = new Bucket('far', 0, 0); all.need(nv, ni);
      farParts.forEach(function (b) {
        var c = chunkOf(b.cx, b.cz), base = all.n;
        all.pos.set(b.pos.subarray(0, b.n * 3), base * 3); all.nrm.set(b.nrm.subarray(0, b.n * 3), base * 3);
        all.uv.set(b.uv.subarray(0, b.n * 2), base * 2); all.col.set(b.col.subarray(0, b.n * 4), base * 4);
        var idx = new Uint32Array(b.ni); for (var i = 0; i < b.ni; i++) idx[i] = b.idx[i] + base;
        c.farTown = idx; all.n += b.n;
      });
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(all.pos.slice(0, nv * 3), 3));
      g.setAttribute('normal', new T.BufferAttribute(all.nrm.slice(0, nv * 3), 3, true));
      g.setAttribute('uv', new T.BufferAttribute(all.uv.slice(0, nv * 2), 2));
      g.setAttribute('aCol', new T.BufferAttribute(all.col.slice(0, nv * 4), 4, true));
      var ia = new T.BufferAttribute(new Uint32Array(ni), 1); ia.setUsage(T.DynamicDrawUsage); g.setIndex(ia); g.setDrawRange(0, 0);
      var fm = new T.Mesh(g, RP.mat.town); fm.frustumCulled = false; fm.castShadow = false; fm.receiveShadow = false; fm.matrixAutoUpdate = false;
      R.scene.add(fm); B.farTown = fm;
    }
    B.buckets = {}; B.handles = {};
    RP.Open.finish();   // windows and doors
    // ground shade
    var sg = null, smat = null;
    Object.keys(B.shades).forEach(function (k) {
      var l = B.shades[k], n = l.m.length / 16; if (!n) return;
      if (!sg) {
        sg = new T.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
        smat = new T.MeshBasicMaterial({ map: RP.tex.blob, color: 0x000000, transparent: true, opacity: low ? 0.46 : 0.32, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      }
      if (low) return;
      var im = new T.InstancedMesh(sg, smat, n);
      for (var i = 0; i < n; i++) { _sm.fromArray(l.m, i * 16); im.setMatrixAt(i, _sm); }
      im.castShadow = false; im.receiveShadow = false; im.matrixAutoUpdate = false; im.renderOrder = 1;
      im.computeBoundingSphere(); im.visible = false;
      R.scene.add(im); B.instanced.push(im); chunkOf(l.cx, l.cz).shade = im;
    });
    if (low && smat) joinShades(smat);
    B.shades = {};
    // the far coast is seen well past the preset's draw distance (as bare terrain and plain boxes), so the camera's
    // far plane moves out; the chunks' own ranges keep the cost where it was
    R.camera.far = 9000; R.camera.updateProjectionMatrix();
    B._farKey = null;
  };

  // ------------------------------------------------------------------ terrain chunks
  // B.setLand({ hf, outer(x, z) -> height beyond the bounds, x0, x1, z0: where the coarse ring starts to the west, east and north (B.addPatch
  // fills what lies between there and hf), colour(x, z, h, slope, out[10]) })
  //   builds the land textures (normals and tint, one texel per heightfield cell) and the far mesh (8 m cells for
  //   every chunk plus a coarse ring of hills beyond the map's edge); 2 m and 4 m meshes are made when first shown.
  B.setLand = function (land) {
    B.land = land;
    var hf = land.hf, R = RP.R;
    B.range = B.RANGE[R.qname] || B.RANGE.medium;
    var ST = B.range.steps;
    RP.Land.set(land);
    // mid and far meshes: every chunk at the middle and the coarse cell size, each merged into one mesh whose index
    // buffer lists only the chunks at that distance; the far one also carries the ring of hills beyond the map
    var cx0 = Math.floor(hf.x0 / CH), cx1 = Math.ceil((hf.x0 + (hf.nx - 1) * hf.cell) / CH) - 1, cz0 = Math.floor(hf.z0 / CH), cz1 = Math.ceil((hf.z0 + (hf.nz - 1) * hf.cell) / CH) - 1;
    var mp = [], mn = [], mc = [], mi = [], cz, cx, c, i0;
    for (cz = cz0; cz <= cz1; cz++) for (cx = cx0; cx <= cx1; cx++) {
      c = chunkOf(cx, cz); i0 = mi.length;
      gridPatch(mp, mn, mc, mi, c.x0, c.z0, CH, CH, ST[1], null, ST[1] * 1.2);
      c.midLand = new Uint32Array(mi.slice(i0)); mi.length = i0;
      // the chunk's box (for the view test): the terrain's height range, with room for buildings on top
      var lo = 1e9, hi = -1e9;
      for (var zz = Math.max(c.z0, hf.z0); zz <= Math.min(c.z1, hf.z0 + (hf.nz - 1) * hf.cell); zz += 8) for (var xx = Math.max(c.x0, hf.x0); xx <= Math.min(c.x1, hf.x0 + (hf.nx - 1) * hf.cell); xx += 8) { var hh = W.terrainH(xx, zz); if (hh < lo) lo = hh; if (hh > hi) hi = hh; }
      c.box = new T.Box3(new T.Vector3(c.x0, Math.min(lo, 0) - 4, c.z0), new T.Vector3(c.x1, hi + 45, c.z1));
    }
    B.midLand = landGlobal(mp, mn, mc, B.chunkList.reduce(function (n, q) { return n + (q.midLand ? q.midLand.length : 0); }, 0));
    var pos = [], nrm = [], col = [], idx = [];
    for (cz = cz0; cz <= cz1; cz++) for (cx = cx0; cx <= cx1; cx++) {
      c = chunkOf(cx, cz); i0 = idx.length;
      gridPatch(pos, nrm, col, idx, c.x0, c.z0, CH, CH, ST[2], null, ST[2] * 0.9);
      c.farLand = new Uint32Array(idx.slice(i0)); idx.length = i0;
    }
    // the ring of hills is listed in blocks of 640 m, each with its box, so what lies behind the camera is left out
    var rings = {};
    function put(x, z, vs, ix) {
      var k = Math.floor(x / 640) + '|' + Math.floor(z / 640), r = rings[k] || (rings[k] = { box: new T.Box3(), ix: [] }); ix.forEach(function (n) { r.ix.push(n); });
      vs.forEach(function (n) { r.box.expandByPoint(_rv.set(pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2])); });
    }
    if (land.outer) {
      var S = land.ringCell || 64, bx0 = land.x0 == null ? hf.x0 : land.x0, bx1 = land.x1 == null ? hf.x0 + (hf.nx - 1) * hf.cell : land.x1, bz0 = land.z0 == null ? hf.z0 : land.z0, bz1 = hf.z0 + (hf.nz - 1) * hf.cell;
      var ex = land.ringX || 1536, en = land.ringN || 1280;
      var rx0 = bx0 - ex, rx1 = bx1 + ex, rz0 = bz0 - en, rz1 = bz1;
      var nxr = Math.round((rx1 - rx0) / S), nzr = Math.round((rz1 - rz0) / S), base = pos.length / 3, tmpC = [0, 0, 0, 0], nn = new T.Vector3();
      for (var j = 0; j <= nzr; j++) for (var i = 0; i <= nxr; i++) {
        var x = rx0 + i * S, z = rz0 + j * S, inside = x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
        if (x > bx0 && x < bx1 && z > bz0 && z < bz1) { pos.push(x, 0, z); nrm.push(0, 127, 0); col.push(181, 181, 181, 200); continue; }   // (never drawn: the map and its wings lie there)
        var h = land.outer(x, z) - (inside ? 0.5 : 0), e = S * 0.75, hx = land.outer(x + e, z) - land.outer(x - e, z), hz = land.outer(x, z + e) - land.outer(x, z - e); nn.set(-hx, 2 * e, -hz).normalize();
        pos.push(x, h, z); nrm.push(nn.x * 127, nn.y * 127, nn.z * 127);
        land.colour(x, z, h, 1 - nn.y, tmpC, true);
        col.push(enc(tmpC[0] * 0.5), enc(tmpC[1] * 0.5), enc(tmpC[2] * 0.5), Math.min(tmpC[3], 0.95) * 250);
      }
      for (j = 0; j < nzr; j++) for (i = 0; i < nxr; i++) {
        var xa = rx0 + i * S, za = rz0 + j * S;
        if (xa >= bx0 && xa + S <= bx1 && za >= bz0 && za + S <= bz1) continue;   // the map itself fills the hole
        var a = base + j * (nxr + 1) + i, b = a + 1, cc = a + nxr + 1, d = cc + 1;
        if (pos[a * 3 + 1] < -6 && pos[b * 3 + 1] < -6 && pos[cc * 3 + 1] < -6 && pos[d * 3 + 1] < -6) continue;   // open sea
        put(xa + S / 2, za + S / 2, [a, b, cc, d], [a, cc, b, b, cc, d]);
      }
      // a curtain hanging from the ring's inner edge closes the slit where it stands above the map's own edge
      var curtain = function (i0, j0, i1, j1) {
        var va = base + j0 * (nxr + 1) + i0, vb = base + j1 * (nxr + 1) + i1, s0 = pos.length / 3;
        if (pos[va * 3 + 1] < 0 && pos[vb * 3 + 1] < 0) return;
        [va, vb].forEach(function (v) { pos.push(pos[v * 3], pos[v * 3 + 1] - 70, pos[v * 3 + 2]); nrm.push(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); col.push(col[v * 4], col[v * 4 + 1], col[v * 4 + 2], col[v * 4 + 3]); });
        put((pos[va * 3] + pos[vb * 3]) / 2, (pos[va * 3 + 2] + pos[vb * 3 + 2]) / 2, [va, vb, s0, s0 + 1], [va, vb, s0, vb, s0 + 1, s0, va, s0, vb, vb, s0, s0 + 1]);
      };
      var ia = Math.round((bx0 - rx0) / S), ib = Math.round((bx1 - rx0) / S), ja = Math.round((bz0 - rz0) / S), jb = Math.round((bz1 - rz0) / S);
      for (i = ia; i < ib; i++) curtain(i, ja, i + 1, ja);
      for (j = ja; j < jb; j++) { curtain(ia, j, ia, j + 1); curtain(ib, j, ib, j + 1); }
    }
    B.rings = Object.keys(rings).map(function (k) { return { box: rings[k].box, farLand: new Uint32Array(rings[k].ix), far: false }; });
    B.farLand = landGlobal(pos, nrm, col, B.rings.reduce(function (n, q) { return n + q.farLand.length; }, 0) + B.chunkList.reduce(function (n, q) { return n + (q.farLand ? q.farLand.length : 0); }, 0));
    B._farKey = B._midKey = null;   // (not '': that is also the key when nothing of the map is far off, and the hills beyond it would never be drawn)
  };
  function landGlobal(pos, nrm, col, indexCount) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(nrm), 3, true));
    g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(col), 4, true));
    var ia = new T.BufferAttribute(new Uint32Array(indexCount), 1); ia.setUsage(T.DynamicDrawUsage); g.setIndex(ia); g.setDrawRange(0, 0);
    var m = new T.Mesh(g, RP.mat.land); m.frustumCulled = false; m.receiveShadow = false; m.castShadow = false; m.matrixAutoUpdate = false;
    RP.R.scene.add(m);
    return m;
  }
  // a square patch of the heightfield as a grid with skirts round the edge. Appends to plain arrays (pos, nrm, col,
  // idx); positions outside the heightfield are clamped onto its edge.
  var _tn = new T.Vector3(), _rv = new T.Vector3();
  function gridPatch(pos, nrm, col, idx, x0, z0, w, d, step, unused, skirt0) {
    var hf = B.land.hf, bx0 = hf.x0, bx1 = hf.x0 + (hf.nx - 1) * hf.cell, bz0 = hf.z0, bz1 = hf.z0 + (hf.nz - 1) * hf.cell;
    var xa = Math.max(x0, bx0), xb = Math.min(x0 + w, bx1), za = Math.max(z0, bz0), zb = Math.min(z0 + d, bz1);
    if (xb <= xa || zb <= za) return;
    var nx = Math.round((xb - xa) / step), nz = Math.round((zb - za) / step), base = pos.length / 3;
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) {
      var x = xa + i * step, z = za + j * step, th = W.terrainH(x, z);
      if (step > hf.cell && B.land.cap) { var cp = B.land.cap(x, z, step); if (cp < th) th = cp; }   // coarse cells keep off the roads
      else if (B.land.bed) th -= B.land.bed[Math.round((z - bz0) / hf.cell) * hf.nx + Math.round((x - bx0) / hf.cell)] / 100;   // (lowered a little under them)
      pos.push(x, th, z);
      W.terrainN(x, z, _tn); nrm.push(_tn.x * 127, _tn.y * 127, _tn.z * 127);
      col.push(181, 181, 181, 200);
    }
    // each square is split along its flatter diagonal: where one corner is up a bank (or under a house) and three are at a
    // road's level, the other split lifted half the square into a tall spike at the road's edge, a row of grey teeth
    // along the house fronts
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var q0 = base + j * (nx + 1) + i, q1 = q0 + 1, q2 = q0 + nx + 1, q3 = q2 + 1;
      if (Math.abs(pos[q0 * 3 + 1] - pos[q3 * 3 + 1]) < Math.abs(pos[q1 * 3 + 1] - pos[q2 * 3 + 1])) idx.push(q0, q2, q3, q0, q3, q1);
      else idx.push(q0, q2, q1, q1, q2, q3);
    }
    // skirts: a strip hanging from each edge hides the cracks between resolutions
    function skirtEdge(get, n, onEdge, face) {
      var s0 = pos.length / 3, skirt = onEdge ? Math.max(skirt0, 30) : skirt0;   // the map's own edge hangs lower: the far ring beyond it is coarse
      for (var k = 0; k <= n; k++) {
        var a = base + get(k), px = pos[a * 3], py = pos[a * 3 + 1], pz = pos[a * 3 + 2];
        pos.push(px, py - skirt, pz); nrm.push(nrm[a * 3], nrm[a * 3 + 1], nrm[a * 3 + 2]); col.push(181, 181, 181, 200);
      }
      for (k = 0; k < n; k++) {
        var t0 = base + get(k), t1 = base + get(k + 1), b0 = s0 + k, b1 = s0 + k + 1;
        if (face >= 0 || !B.lite) idx.push(t0, b0, t1, t1, b0, b1); if (face <= 0 || !B.lite) idx.push(t0, t1, b0, t1, b1, b0);   // both ways round: seen from either side (on Low only from outside)
      }
    }
    skirtEdge(function (k) { return k; }, nx, za <= bz0, -1);                      // north edge (j = 0)
    skirtEdge(function (k) { return nz * (nx + 1) + k; }, nx, zb >= bz1, 1);       // south edge
    skirtEdge(function (k) { return k * (nx + 1); }, nz, xa <= bx0, 1);            // west edge
    skirtEdge(function (k) { return k * (nx + 1) + nx; }, nz, xb >= bx1, -1);      // east edge
  }
  function landMesh(c, step) {
    var pos = [], nrm = [], col = [], idx = [];
    gridPatch(pos, nrm, col, idx, c.x0, c.z0, CH, CH, step, null, step * 1.2);
    if (!idx.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(nrm), 3, true));
    g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(col), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
    g.computeBoundingSphere();
    var m = new T.Mesh(g, RP.mat.land); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; m.visible = false;
    RP.R.scene.add(m);
    return m;
  }

  // ground outside the map's own bounds, drawn whole from its own heightfield (far.js), or its columns i0 to i1 of it; open sea is left out
  B.addPatch = function (hf, colour, i0, i1) {
    i0 = i0 || 0; if (i1 == null) i1 = hf.nx - 1;
    var W0 = hf.nx, n = i1 - i0 + 1, m = hf.nz, H = new Float32Array(n * m), P = [], N = [], C = [], I = [], c = [1, 1, 1, 1], i, j, k, v = new T.Vector3();
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) H[j * n + i] = hf.h[j * W0 + i + i0];
    function at(i, j) { return hf.h[Math.min(m - 1, Math.max(0, j)) * W0 + Math.min(W0 - 1, Math.max(0, i + i0))]; }
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) {
      var h = at(i, j); v.set((at(i - 1, j) - at(i + 1, j)) / (i + i0 && i + i0 < W0 - 1 ? 2 : 1), hf.cell, (at(i, j - 1) - at(i, j + 1)) / (j && j < m - 1 ? 2 : 1)).normalize();
      P.push(hf.x0 + (i + i0) * hf.cell, h, hf.z0 + j * hf.cell); N.push(v.x * 127, v.y * 127, v.z * 127); colour(P[P.length - 3], P[P.length - 1], h, 1 - v.y, c);
      C.push(enc(c[0] * 0.5), enc(c[1] * 0.5), enc(c[2] * 0.5), Math.min(c[3], 0.95) * 250);
    }
    for (j = 0; j < m - 1; j++) for (i = 0; i < n - 1; i++) {
      var a = j * n + i, b = a + 1, d = a + n, e = d + 1; if (Math.max(H[a], H[b], H[d], H[e]) < -7) continue;
      if (Math.abs(H[a] - H[e]) < Math.abs(H[b] - H[d])) I.push(a, d, e, a, e, b); else I.push(a, d, b, b, d, e);
    }
    // a strip hanging from each edge closes the slits to its coarser or finer neighbours
    function hang(get, l) { for (k = 0; k < l; k++) { var a = get(k), b = get(k + 1), s = P.length / 3; if (Math.max(H[a], H[b]) < -7) continue; [a, b].forEach(function (q) { P.push(P[q * 3], P[q * 3 + 1] - 40, P[q * 3 + 2]); N.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); C.push(C[q * 4], C[q * 4 + 1], C[q * 4 + 2], C[q * 4 + 3]); }); I.push(a, s, b, b, s, s + 1, a, b, s, b, s + 1, s); } }
    hang(function (k) { return k; }, n - 1); hang(function (k) { return (m - 1) * n + k; }, n - 1); hang(function (k) { return k * n; }, m - 1); hang(function (k) { return k * n + n - 1; }, m - 1);
    if (B.lite) { B.patches.push({ P: P, N: N, C: C, I: I }); return null; }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 3, true)); g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(C), 4, true));
    g.setIndex(new T.BufferAttribute(new (P.length / 3 > 65535 ? Uint32Array : Uint16Array)(I), 1)); g.computeBoundingSphere();
    var o = new T.Mesh(g, RP.mat.land); o.matrixAutoUpdate = false; RP.R.scene.add(o); B.wings.push(o);
    return o;
  };

  // ------------------------------------------------------------------ streaming: called every frame with the camera
  function setVis(m, on) { if (m && m.visible !== on) m.visible = on; }
  var _fr = new T.Frustum(), _pm = new T.Matrix4(), _pv = new T.Matrix4();
  B.stream = function (cam) {
    var L = B.chunkList; if (!L || !L.length || !B.range) return;
    var px = cam.position.x, pz = cam.position.z, rg = B.range, fkey = '', mkey = '', H = 10, t0 = performance.now(), i;
    // the merged middle and far meshes list only the chunks the camera can see
    cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, _pv.copy(cam.matrixWorld).invert()); _fr.setFromProjectionMatrix(_pm);
    for (i = 0; i < L.length; i++) {
      var c = L[i];
      var dx = px < c.x0 ? c.x0 - px : px > c.x1 ? px - c.x1 : 0, dz = pz < c.z0 ? c.z0 - pz : pz > c.z1 ? pz - c.z1 : 0;
      var d = Math.sqrt(dx * dx + dz * dz); c.d = d;
      // each flag has a little hysteresis so a chunk on the edge does not flicker
      c.vFar = c.vFar ? d > rg.far - H : d > rg.far;
      c.vNear = c.vNear ? d < rg.near + H : d < rg.near;
      c.vFol = c.vFol ? d < rg.fol + H : d < rg.fol;
      c.vTn = c.vTn ? d < rg.tnear + H : d < rg.tnear;
      var inR = !c.vFar;
      setVis(c.shell, inR); setVis(c.open, inR); setVis(c.flat, c.vNear); if (c.veil) setVis(c.veil, c.vNear); setVis(c.shade, c.vFol);
      if (c.extra) for (var q = 0; q < c.extra.length; q++) setVis(c.extra[q], inR);
      if (B.land && c.farLand) {
        // the finest terrain mesh is made the first time it is wanted, a few milliseconds' worth a frame; until
        // then the chunk shows in the middle mesh
        var wantN = inR && c.vTn;
        if (wantN && !c.tn && !c._tnTried && performance.now() - t0 < 6) { c.tn = B.lite ? groundFor(c) : landMesh(c, rg.steps[0]); c._tnTried = true; }
        if (wantN && !c.tn) wantN = false;
        setVis(c.tn, wantN);
        if (!B.lite) { if (wantN && d < FIRST && !c.first) { c.first = new T.Mesh(c.tn.geometry, depthOnly()); c.first.matrixAutoUpdate = false; c.first.renderOrder = -4; RP.R.scene.add(c.first); } setVis(c.first, wantN && d < FIRST); }
        var seen = !c.box || _fr.intersectsBox(c.box);
        c.mid = inR && !wantN && seen; c.far = !inR && seen; c.farT = c.vFar && seen;
        if (c.mid) mkey += i + ',';
      } else { c.far = c.vFar; c.farT = c.vFar; }
      if (c.farT) fkey += i + ',';
    }
    if (B.lite) { if (B.patches && B.patches.length) joinHills(); pickLow(px, pz, _fr); }
    else for (i = 0; i < B.cells.length; i++) {
      c = B.cells[i]; dx = px < c.x0 ? c.x0 - px : px > c.x1 ? px - c.x1 : 0; dz = pz < c.z0 ? c.z0 - pz : pz > c.z1 ? pz - c.z1 : 0; d = dx * dx + dz * dz;
      c.on = d < (c.on ? (rg.near + H) * (rg.near + H) : rg.near * rg.near); setVis(c.m, c.on); c.m.castShadow = d < 2500;   // (they throw shadows only where the sharp shadow map reaches)
    }
    RP.Open.stream(cam, _fr);
    for (i = 0; i < B.rings.length; i++) { c = B.rings[i]; c.far = _fr.intersectsBox(c.box); if (c.far) fkey += 'r' + i + ','; }
    if (mkey !== B._midKey) { B._midKey = mkey; refill(B.midLand, 'midLand', null, function (c) { return c.mid; }); }
    if (fkey !== B._farKey) {
      B._farKey = fkey;
      refill(B.farLand, 'farLand', B.rings, function (c) { return c.far; });
      refill(B.farTown, 'farTown', null, function (c) { return c.farT; });
    }
    // people past the draw distance are not drawn (the far plane used to do this); bystanders drop out sooner
    var G = RP.G, E = G && G.ents, far2 = RP.R.q.far * RP.R.q.far, civ2 = rg.civ * rg.civ;
    if (E) for (i = 0; i < E.length; i++) {
      var e = E[i], a = e.actor; if (!a || !a.root || e === G.player || e.ghost) continue;
      var ex = e.pos.x - px, ez = e.pos.z - pz, d2 = ex * ex + ez * ez, farE = d2 > far2 || (d2 > civ2 && e.team === 'civ' && e.alive);
      if (farE && a.root.visible) { a.root.visible = false; a._farHid = true; }
      else if (!farE && a._farHid) { a.root.visible = true; a._farHid = false; }
    }
    // the same for pickups and dropped weapons
    var IL = RP.Items && RP.Items.list;
    if (IL) for (i = 0; i < IL.length; i++) {
      var it = IL[i], g = it.g; if (!g) continue;
      var ix = g.position.x - px, iz = g.position.z - pz, farI = ix * ix + iz * iz > far2;
      if (farI && g.visible) { g.visible = false; it._farHid = true; }
      else if (!farI && it._farHid) { g.visible = true; it._farHid = false; }
    }
    // and parked cars and boats
    var VL = RP.Vehicles && RP.Vehicles.list;
    if (VL) for (i = 0; i < VL.length; i++) {
      var vh = VL[i], vg = vh.g; if (!vg || !vh.pos) continue;
      var vx = vh.pos.x - px, vz = vh.pos.z - pz, farV = vx * vx + vz * vz > far2;
      if (farV && vg.visible) { vg.visible = false; vh._farHid = true; }
      else if (!farV && vh._farHid) { vg.visible = true; vh._farHid = false; }
    }
  };
  // What throws shadows into the sun's map (sunmap.js), as meshes that share the scenery's corners and take their pieces ({ at, n, box }) square by
  // square: walls and all that is built (material walls), the land four metres apart, the ground beyond the map, and the hill over the tunnels (material land)
  B.casters = function (scene, walls, land) {
    if (!B.midLand) return null; if (B.lite && B.patches && B.patches.length) joinHills();
    var L = [], P = B.midLand.geometry.attributes.position, at = 0, to, pcs = [], hills = B.low.hills;
    function add(pos, ix, mat, l, fine) { var g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setIndex(ix); if (l.length) L.push({ m: joined(g, mat, 'sun', scene), L: l, fine: fine }); }
    function whole(m) { var g = m.geometry; g.computeBoundingBox(); add(g.attributes.position, g.index, land, [{ at: 0, n: g.index.count, box: g.boundingBox }]); }
    if (B.low.shell) { B.chunkList.forEach(function (c) { if (c.pc.shell) pcs = pcs.concat(c.pc.shell); }); add(B.low.shell.geometry.attributes.position, B.low.shell.geometry.index, walls, pcs); }
    else B.chunkList.forEach(function (c) { if (c.shell) add(c.shell.geometry.attributes.position, c.shell.geometry.index, walls, c.shell.userData.pc); });
    if (B.low.detail) add(B.low.detail.geometry.attributes.position, B.low.detail.geometry.index, walls, B.cells, true);
    else B.cells.forEach(function (c) { add(c.m.geometry.attributes.position, c.m.geometry.index, walls, c.m.userData.pc, true); });
    to = new Uint32Array(B.chunkList.reduce(function (n, c) { return n + (c.midLand ? c.midLand.length : 0); }, 0)); pcs = [];
    B.chunkList.forEach(function (c) { if (c.midLand) { pcs = pcs.concat(pieces(P.array, c.midLand, c.midLand.length, to, at, 0, 64)); at += c.midLand.length; } (c.extra || []).forEach(whole); });
    add(P, new T.BufferAttribute(to, 1), land, pcs);
    if (hills) add(hills.geometry.attributes.position, hills.geometry.index, land, B.hills); B.wings.forEach(whole);
    return L;
  };
  function refill(mesh, field, more, test) {
    if (!mesh) return;
    var ia = mesh.geometry.index, arr = ia.array, n = 0, add = function (c) { if (c[field] && test(c)) { arr.set(c[field], n); n += c[field].length; } };
    if (more) more.forEach(add); B.chunkList.forEach(add);
    ia.needsUpdate = true; mesh.geometry.setDrawRange(0, n);
  }
  // triangles a preset would draw if everything in range were on screen (for the notes; the real count is in R.stats)
  B.count = function () { var n = 0; B.meshes.forEach(function (m) { if (m.visible) n += m.geometry.index.count / 3; }); return n; };

  // ------------------------------------------------------------------ shared prop geometries (made once)
  B.geos = {};
  B.makeGeos = function () {
    var G = B.geos, lo = B.lite; if (G.cyl) return;
    G.cyl = new T.CylinderGeometry(0.5, 0.5, 1, lo ? 8 : 12, 1); G.cyl.translate(0, 0.5, 0);
    G.cyl8 = new T.CylinderGeometry(0.5, 0.5, 1, lo ? 6 : 8, 1); G.cyl8.translate(0, 0.5, 0);
    G.cyl6 = new T.CylinderGeometry(0.5, 0.5, 1, lo ? 5 : 6, 1); G.cyl6.translate(0, 0.5, 0);
    G.baluster = lo ? new T.CylinderGeometry(0.5, 0.5, 1, 4, 1, true).translate(0, 0.5, 0) : G.cyl6;
    G.limb = new T.CylinderGeometry(0.33, 0.5, 1, lo ? 4 : 7, 1, true); G.limb.translate(0, 0.5, 0);   // a tapering branch, open (its ends are inside other wood)
    G.beam = new T.BoxGeometry(1, 1, 1); G.beam.translate(0, 0.5, 0.5);   // a timber from its start along +z, its underside on the line
    G.cone = new T.ConeGeometry(0.5, 1, lo ? 7 : 10, 1); G.cone.translate(0, 0.5, 0);
    G.cone8 = new T.ConeGeometry(0.5, 1, 8, 1, true); G.cone8.translate(0, 0.5, 0);
    G.sphere = new T.SphereGeometry(0.5, lo ? 8 : 12, lo ? 5 : 8);
    G.hemi = new T.SphereGeometry(0.5, lo ? 12 : 16, lo ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2);
    G.hemi8 = new T.SphereGeometry(0.5, lo ? 6 : 8, lo ? 2 : 3, 0, Math.PI * 2, 0, Math.PI / 2);
    // barrel vault (half cylinder along local z, arching up from y = 0), 1 x 0.5 x 1, open at both ends; drawn with
    // { inside: true } it is the ceiling of a passage
    G.vault = new T.CylinderGeometry(0.5, 0.5, 1, 24, 1, true, -Math.PI / 2, Math.PI); G.vault.rotateX(-Math.PI / 2);
    G.roofVault = lo ? new T.CylinderGeometry(0.5, 0.5, 1, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2) : G.vault;
  };
  function mergeGeos(list) {
    var pos = [], nrm = [], uv = [], idx = [], base = 0;
    list.forEach(function (g) {
      var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (var i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U.getX(i), U.getY(i)); }
      var I = g.index; for (i = 0; i < I.count; i++) idx.push(base + I.getX(i));
      base += P.count;
    });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  B.mergeGeos = mergeGeos;
})();
