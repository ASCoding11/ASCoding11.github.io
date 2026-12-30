/*
 * Plants (RP.Flora): the street trees of New York, the bushes, flowers, ferns and grass, and where the trees stand. (Streets part.)
 *
 *   models   F.tree(kind) grows a tree at four levels of detail: a trunk that forks into limbs, and on their ends clouds of leaf
 *            cards, each lit as part of the whole crown, darker the deeper it sits (Crown, from Agent 00X's plants). Six kinds
 *            as in the tiles (v1: 0 London plane, 1 honey locust, 2 callery pear, 3 pin oak, 4 ginkgo, 5 cherry), each grown and
 *            young, and the American elm of the parks. Leaves: tools/streets/leaves.py; barks: tools/streets/surf.py
 *   placing  every tile that comes in: its trees from the City's census (t.props[0]), their size from the real trunk (v2), a
 *            pit of earth between them and the curb, some with an iron guard and flowers. RP.Park adds the parks' own (park.js)
 *   drawing  RP.Pool (pool.js): one draw for all of them near, one for all of them far
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, F = RP.Flora = {}, P = RP.Pool, LY = P.LAYER, Geo = P.Geo, TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function h3(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }

  // ------------------------------------------------------------------ building plants
  // Wood: a trunk or limb that follows a curve through pts and tapers from r0 to r1. o: c its colour, rad and tub how
  // finely it is built, tile metres of bark a repeat, flare how far the foot spreads into roots, knob lumpiness, pow
  // where along it the taper happens, layer the bark
  var _c = new T.Vector3(), _d = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3();
  function wood(g, pts, r0, r1, o) {   // (o.fork: above it the bark stands in the shade of the crown)
    var cv = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), rad = o.rad || 5, tub = o.tub || 2, tile = o.tile || 1.4, len = cv.getLength();
    var na = Math.max(1, Math.round(TAU * (r0 + r1) * 0.5 / tile * (o.uk || 1.6))), base = g.k, roots = [], i, j, k;
    if (o.flare) for (k = 0; k < 5; k++) roots.push([(k + h3(k, pts[1][1], 3.1) * 0.6) * TAU / 5, 0.55 + 0.45 * h3(k, 7.7, pts[1][1])]);
    for (j = 0; j <= tub; j++) {
      var t = j / tub; cv.getPoint(t, _c); cv.getTangent(t, _d);
      if (j === 0) { _a.set(0.31, 0.1, 0.95); } _a.addScaledVector(_d, -_a.dot(_d)).normalize(); _b.crossVectors(_d, _a);
      for (k = 0; k <= rad; k++) {
        var th = k % rad / rad * TAU, ca = Math.cos(th), sa = Math.sin(th), nx = _a.x * ca + _b.x * sa, ny = _a.y * ca + _b.y * sa, nz = _a.z * ca + _b.z * sa, r = lerp(r0, r1, Math.pow(t, o.pow || 1));
        if (o.flare) { var f = Math.exp(-Math.max(0, _c.y + 0.1) / (o.fh || 0.34)), L = 0, wa = Math.atan2(nz, nx); for (i = 0; i < 5; i++) { var q = wa - roots[i][0]; q -= TAU * Math.round(q / TAU); L = Math.max(L, roots[i][1] * Math.exp(-q * q / 0.16)); } r *= 1 + f * (0.22 + o.flare * L); }
        if (o.knob) r *= 1 + o.knob * (h3(j * 1.7, k % rad * 2.3, 5.1) - 0.5);
        g.v(_c.x + nx * r, _c.y + ny * r, _c.z + nz * r, nx, ny, nz, o.c, (0.9 + 0.2 * h3(j, k % rad, 7)) * (o.ground === false ? 1 : 0.6 + 0.4 * clamp(_c.y / 0.7, 0, 1)) * (o.fork ? 1 - 0.62 * clamp((_c.y - o.fork * 0.6) / (o.fork * 0.5), 0, 1) : 1), k / rad * na, t * len / tile, o.layer || LY.bfurrow, 'bark', 0);
      }
    }
    for (j = 0; j < tub; j++) for (k = 0; k < rad; k++) { var a = base + j * (rad + 1) + k; g.q(a, a + 1, a + rad + 2, a + rad + 1); }
  }
  // A crown: leaf cards, gathered in a list before anything is built. So each can be shaded by the leaves round it (how much
  // of the sky reaches it through them) and lit as part of the whole, and a plant further off is the same plant with fewer,
  // larger cards. o: cell the picture, lo and hi its colour (times the picture) where no sky and where the whole sky reaches
  // it, c the crown's middle, s half a card's width, gloss, thick how much the leaves shade each other, up how far
  // cards lean to the light, keep the share of cards kept at each level
  function Crown(R, o) { this.R = R; this.o = o; this.l = []; }
  Crown.prototype.card = function (x, y, z, nx, ny, nz, q) {
    var R = this.R, o = this.o, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, k = 0.82 + R() * 0.36, a = R(), f = R() < 0.5 ? 1 : -1, h = R(), m = R(); q = q || o;
    this.l.push({ x: x, y: y, z: z, nx: nx / l, ny: ny / l, nz: nz / l, s: (q.s || o.s) * k, t: (q.tall || o.tall || 1), a: a, f: f, h: (h - 0.5) * 0.1, m: 0.9 + m * 0.2, cell: q.cell || o.cell, fl: q.flower || null, up: o.upr });
  };
  // n cards over a ball: radius r, sy its squash. q: d0 and d1 how far down and up it is covered (-1 its foot, 1 its top), r0 and
  // r1 how deep the cards sit, tilt how far they turn from facing out, avoid other balls (nothing where it would be buried)
  Crown.prototype.ball = function (x, y, z, r, sy, n, q) {
    var R = this.R, o = this.o, d0 = q.d0 == null ? -1 : q.d0, d1 = q.d1 == null ? 1 : q.d1, r0 = q.r0 == null ? 0.74 : q.r0, r1 = q.r1 == null ? 1 : q.r1, tilt = q.tilt == null ? 0.8 : q.tilt, spin = R() * TAU, k, j;
    for (k = 0; k < n; k++) {
      var dy = d0 + (d1 - d0) * (k + 0.5) / n + (R() - 0.5) * 0.2, h = Math.sqrt(Math.max(0, 1 - dy * dy)), a = spin + k * 2.39996 + (R() - 0.5) * 0.5, dx = Math.cos(a) * h, dz = Math.sin(a) * h, rr = r * (r0 + R() * (r1 - r0));
      var px = x + dx * rr, py = y + dy * rr * sy, pz = z + dz * rr, bur = false, t1 = R() - 0.5, t2 = R() - 0.5, t3 = R() - 0.5;
      if (o.floor != null && py < o.floor) py = o.floor + (o.floor - py) * 0.3;
      if (q.avoid) for (j = 0; j < q.avoid.length; j++) { var v = q.avoid[j]; if (v === q.self) continue; var ex = (px - v[0]) / v[3], ey = (py - v[1]) / (v[3] * (v[4] || 1)), ez = (pz - v[2]) / v[3]; if (ex * ex + ey * ey + ez * ez < 0.42) { bur = true; break; } }
      if (!bur) this.card(px, py, pz, dx + t1 * tilt, dy / Math.max(0.5, sy) + t2 * tilt + (o.up || 0), dz + t3 * tilt, q);
    }
  };
  // Leaf per cubic metre on a grid, and from it, at any point: how much of the sky is seen from there, and which way is out
  function field(l, thick) {
    var a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], i, j, k, q;
    l.forEach(function (c) { var p = [c.x, c.y, c.z]; for (i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]); } });
    var h = Math.max(0.05, Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 26), n = [0, 1, 2].map(function (i) { return Math.ceil((b[i] - a[i]) / h) + 5; }), D = new Float32Array(n[0] * n[1] * n[2]), B = new Float32Array(D.length);
    function at(x, y, z) { var i = Math.floor((x - a[0]) / h) + 2, j = Math.floor((y - a[1]) / h) + 2, k = Math.floor((z - a[2]) / h) + 2; return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (k * n[1] + j) * n[0] + i; }
    l.forEach(function (c) { if (c.fl) return; var A = 0.5 * 2.2 * c.s * c.s * c.t / (h * h * h) / 7 * thick, r = c.s * 0.55; [[0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].forEach(function (d) { q = at(c.x + d[0], c.y + d[1], c.z + d[2]); if (q >= 0) D[q] += A; }); });
    for (k = 1; k < n[2] - 1; k++) for (j = 1; j < n[1] - 1; j++) for (i = 1; i < n[0] - 1; i++) { q = (k * n[1] + j) * n[0] + i; var sx = n[0], sz = n[0] * n[1]; B[q] = D[q] * 0.28 + (D[q - 1] + D[q + 1] + D[q - sx] + D[q + sx] + D[q - sz] + D[q + sz]) * 0.12; }
    function den(x, y, z) { var q = at(x, y, z); return q < 0 ? 0 : B[q]; }
    var DIR = [[0, 1, 0, 0.28]], e = 0.7071; for (i = 0; i < 4; i++) { var w = i * TAU / 4 + 0.4; DIR.push([Math.cos(w) * e, e, Math.sin(w) * e, 0.13], [Math.cos(w + 0.8), 0.05, Math.sin(w + 0.8), 0.05]); }
    return {
      sky: function (x, y, z) { var v = 0; for (var d = 0; d < DIR.length; d++) { var u = DIR[d], t = 0; for (var s = 1; s < 26; s++) { var q = at(x + u[0] * h * s, y + u[1] * h * s, z + u[2] * h * s); if (q < 0) break; t += B[q]; if (t * h > 5) break; } v += u[3] * Math.exp(-t * h); } return v; },
      out: function (x, y, z, o) { var r = h * 1.6; o[0] = den(x - r, y, z) - den(x + r, y, z); o[1] = den(x, y - r, z) - den(x, y + r, z); o[2] = den(x, y, z - r) - den(x, y, z + r); var m = Math.sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2]); if (m > 1e-5) { o[0] /= m; o[1] /= m; o[2] /= m; } return m; }
    };
  }
  // n of the cards, spread as evenly as they go: each next one is the furthest from all those chosen
  function spread(l, n) {
    var d = new Float32Array(l.length).fill(1e9), out = [], c = l[0], i, b;
    while (out.length < n) { out.push(c); b = -1; for (i = 0; i < l.length; i++) { var q = l[i], e = (q.x - c.x) * (q.x - c.x) + (q.y - c.y) * (q.y - c.y) + (q.z - c.z) * (q.z - c.z); if (e < d[i]) d[i] = e; if (b < 0 || d[i] > d[b]) b = i; } c = l[b]; }
    return out;
  }
  var KEEP = [1, 0.42, 0.17, 0.075], _o = [0, 0, 0];
  Crown.prototype.build = function (g, lod) {
    var o = this.o, F0 = field(this.l, o.thick || 1), sets = {}, C = o.c || [0, 0, 0], fold = lod === 0 ? (o.fold == null ? 0.35 : o.fold) : 0, cf = Math.cos(fold), sf = Math.sin(fold), keep = (o.keep || KEEP)[lod], turn = [0, 0.15, 0.35, 0.5][lod];
    this.l.forEach(function (c) { var k = c.cell + (c.fl ? 1 : 0); (sets[k] = sets[k] || []).push(c); });
    Object.keys(sets).forEach(function (key) {
      var S = sets[key], n = Math.min(S.length, Math.max(lod > 2 ? 5 : 8, Math.round(S.length * keep))), gr = Math.sqrt(S.length / n) * [1, 0.95, 0.9, 0.84][lod], ly = LY[S[0].cell], TL = o.fine ? [1, 2, 2, 3][lod] : 1;   // (larger cards carry the picture several times over, so leaves stay the size of leaves)
     
      if (n < S.length) S = spread(S, n);
      S.forEach(function (c) {
        var nx = c.nx, ny = c.ny, nz = c.nz, ax, ay, az, bx, by, bz, l, a = c.a, s = c.s * gr, s2 = s * c.t, id = [], rows = fold ? 3 : 2, j, e, fl = c.fl;
        if (turn && F0.out(c.x, c.y, c.z, _o) > 1e-5) { nx = lerp(nx, _o[0], turn); ny = lerp(ny, _o[1], turn); nz = lerp(nz, _o[2], turn); l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
        if (c.up != null) { ny *= 0.35; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; bx = -nx * ny; by = 1 - ny * ny; bz = -nz * ny; l = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= l; by /= l; bz /= l; ax = by * nz - bz * ny; ay = bz * nx - bx * nz; az = bx * ny - by * nx; a = (a - 0.5) * c.up / TAU; }
        else { ax = ny * 0.37 - nz * 0.61; ay = nz * 0.7 - nx * 0.37; az = nx * 0.61 - ny * 0.7; l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l; bx = ny * az - nz * ay; by = nz * ax - nx * az; bz = nx * ay - ny * ax; }
        var ct = Math.cos(a * TAU), st = Math.sin(a * TAU), tx = ax * ct + bx * st, ty = ay * ct + by * st, tz = az * ct + bz * st; bx = bx * ct - ax * st; by = by * ct - ay * st; bz = bz * ct - az * st; ax = tx; ay = ty; az = tz;
        for (j = 0; j < rows; j++) for (e = -1; e <= 1; e += 2) {
          var qy = fold ? j - 1 : j * 2 - 1, b = qy * cf * s2, d = -Math.abs(qy) * sf * s2, w = e * s, x = c.x + ax * w + bx * b + nx * d, y = c.y + ay * w + by * b + ny * d, z = c.z + az * w + bz * b + nz * d;
          var V = clamp(F0.sky(lerp(c.x, x, 0.7), lerp(c.y, y, 0.7), lerp(c.z, z, 0.7)) * 1.18, 0, 1), has = F0.out(x, y, z, _o) > 1e-5, ox = x - C[0], oy = y - C[1], oz = z - C[2]; l = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
          var hx = (has ? _o[0] * 0.55 : 0) + ox / l * 0.5 + nx * 0.2, hy = (has ? _o[1] * 0.55 : 0) + oy / l * 0.5 + ny * 0.2 + (fl ? 0.5 : 0.22), hz = (has ? _o[2] * 0.55 : 0) + oz / l * 0.5 + nz * 0.2, col = fl || lerp3(o.lo, o.hi, V);
          id.push(g.v(x, y, z, hx, hy, hz, fl ? col : [col[0] * (1 + c.h), col[1], col[2] * (1 - c.h)], c.m * (fl ? 0.55 + 0.45 * V : 0.4 + 0.6 * V), (0.5 + e * 0.496 * c.f) * TL, (0.5 + qy * 0.496) * TL, ly, fl ? 'flower' : 'leaf', Math.min(1, s)));
        }
        g.q(id[0], id[1], id[3], id[2]); if (fold) g.q(id[2], id[3], id[5], id[4]);
      });
    });
  };
  // A bush: a crown over lumps [x, y, z, r, squash]. o: as Crown, and dens the number of cards, tilt, fleck: [colour, share,
  // size] for blossom
  function bush(g, lod, R, lumps, o) {
    var C = new Crown(R, o);
    lumps.forEach(function (L) {
      var r = L[3], sy = L[4] || 1, n = Math.max(5, Math.round((o.dens || 1) * 5.2 * r * r * (0.5 + 0.5 * sy) / (o.s * o.s * (o.tall || 1))));
      C.ball(L[0], L[1], L[2], r, sy, n, { avoid: lumps, self: L, tilt: o.tilt }); C.ball(L[0], L[1], L[2], r * 0.55, sy, Math.ceil(n * 0.22), { tilt: 1.6 });
      if (o.fleck) C.ball(L[0], L[1], L[2], r, sy, Math.max(2, Math.round(n * o.fleck[1])), { avoid: lumps, self: L, tilt: 0.5, r0: 0.98, r1: 1.1, d0: -0.3, cell: 'umbel', s: o.fleck[2], flower: o.fleck[0] });
    });
    C.build(g, lod); return C;
  }

  // ------------------------------------------------------------------ trees
  // What makes a kind: H its height (m), fork where the crown begins, r the trunk's radius, w how wide the crown is (radius) and env
  // its outline (0 its foot to 1 its top, times w), n how many clouds of leaves and how large (cr), limbs: how many and how steep
  // (rise: 0 level, 1 upright), lead: the trunk runs on up through the crown (or it forks), dens cards a cloud, s half a card
  var KIND = F.KIND = {
    plane: { H: 17, fork: 4.6, r: 0.33, w: 6.0, n: 46, cr: 1.75, limbs: 8, rise: 0.62, lead: 0.55, cell: 'plane', bark: 'bplane', bt: 0.75, bc: [0.185, 0.165, 0.112], s: 0.62, dens: 1.0, wild: 0.34, env: function (t) { return Math.sin(Math.pow(t * 0.94 + 0.05, 0.72) * Math.PI) * 1.02 + 0.06; }, lo: [0.42, 0.46, 0.42], hi: [1.35, 1.30, 1.15] },
    locust: { H: 13.5, fork: 3.4, r: 0.21, w: 5.2, n: 36, cr: 1.5, limbs: 7, rise: 0.75, lead: 0.4, cell: 'locust', bark: 'bfurrow', bc: [0.17, 0.145, 0.115], s: 0.62, dens: 0.72, flat: 0.55, wild: 0.4, env: function (t) { return 0.35 + 0.72 * Math.pow(t, 0.7) * (t > 0.75 ? 1 - Math.pow((t - 0.75) / 0.25, 2) * 0.55 : 1); }, lo: [0.6, 0.62, 0.5], hi: [1.35, 1.28, 1.1] },
    pear: { H: 11, fork: 2.5, r: 0.17, w: 3.1, n: 34, cr: 1.12, limbs: 9, rise: 0.82, lead: 0.7, cell: 'pear', bark: 'bgrey', bc: [0.17, 0.15, 0.13], s: 0.48, dens: 1.1, wild: 0.16, env: function (t) { return Math.pow(Math.sin(Math.pow(t * 0.96 + 0.04, 0.6) * Math.PI), 0.8); }, lo: [0.42, 0.46, 0.42], hi: [1.5, 1.42, 1.25] },
    oak: { H: 16, fork: 3.4, r: 0.27, w: 4.9, n: 44, cr: 1.45, limbs: 12, rise: 0.12, lead: 0.92, cell: 'oak', bark: 'bgrey', bc: [0.15, 0.135, 0.12], s: 0.55, dens: 1.0, wild: 0.24, env: function (t) { return t < 0.16 ? 0.7 + t * 1.9 : Math.pow(1 - (t - 0.16) / 0.88, 0.75) + 0.04; }, lo: [0.42, 0.46, 0.42], hi: [1.45, 1.38, 1.2] },
    ginkgo: { H: 14, fork: 3.2, r: 0.2, w: 3.3, n: 52, cr: 0.92, limbs: 11, rise: 0.6, lead: 0.95, cell: 'ginkgo', bark: 'bfurrow', bc: [0.21, 0.185, 0.15], s: 0.42, dens: 1.05, wild: 0.42, env: function (t) { return t < 0.3 ? 0.65 + t * 1.15 : 1 - Math.pow((t - 0.3) / 0.72, 1.5) * 0.92; }, lo: [0.5, 0.52, 0.45], hi: [1.35, 1.28, 1.12] },
    cherry: { H: 7, fork: 1.9, r: 0.15, w: 3.6, n: 28, cr: 1.08, limbs: 6, rise: 0.55, lead: 0.3, cell: 'cherry', bark: 'bsmooth', bc: [0.16, 0.115, 0.095], s: 0.46, dens: 0.95, wild: 0.22, env: function (t) { return Math.pow(Math.sin(Math.pow(t * 0.92 + 0.06, 0.8) * Math.PI), 0.7); }, lo: [0.42, 0.46, 0.42], hi: [1.45, 1.38, 1.2] },
    elm: { H: 21, fork: 5.4, r: 0.4, w: 8.2, n: 56, cr: 2.0, limbs: 7, rise: 0.85, lead: 0.3, cell: 'elm', bark: 'bfurrow', bc: [0.17, 0.15, 0.125], s: 0.7, dens: 0.95, wild: 0.24, env: function (t) { return t < 0.6 ? 0.3 + Math.pow(t / 0.6, 0.8) * 0.72 : 1.02 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.44, 2))); }, lo: [0.42, 0.46, 0.42], hi: [1.4, 1.34, 1.15] }
  };
  // the same kind twenty years younger: thinner, less wide, fewer limbs
  function young(k) { var o = Object.assign({}, k); o.H = k.H * 0.55; o.fork = Math.min(2.4, k.fork * 0.72); o.r = k.r * 0.4; o.w = k.w * 0.45; o.n = Math.round(k.n * 0.42); o.cr = k.cr * 0.62; o.limbs = Math.max(4, Math.round(k.limbs * 0.6)); o.s = k.s * 0.8; o.rise = lerp(k.rise, 1, 0.35); o.dens = k.dens * 0.95; return o; }
  function grow(name, K, lod) {
    var g = new Geo(), R = M.rng(1000 + name.length * 77 + name.charCodeAt(0) * 13 + name.charCodeAt(1)), Hc = K.H - K.fork, i, j, L = [], top = K.fork + Hc * K.lead, lx = (R() - 0.5) * 0.7, lz = (R() - 0.5) * 0.7, ly = LY[K.bark], hue = 0;
    function tp(y) { var t = y / K.H; return [lx * t * t * K.H * 0.09 + Math.sin(t * 5 + lx * 9) * 0.02 * K.H * t, y, lz * t * t * K.H * 0.09 + Math.sin(t * 4.3 + lz * 9) * 0.02 * K.H * t]; }
    // the clouds of leaves: over the crown's outline, evenly but not neatly, a few inside
    for (i = 0; i < K.n; i++) {
      var inn = i % 5 === 4, t = (i + 0.5 + (R() - 0.5) * 0.8) / K.n, a = i * 2.39996 + (R() - 0.5) * 0.7, wd = K.wild, e = K.env(t) * K.w, bump = 1 + wd * 0.55 * Math.sin(a * 2 + t * 7 + 1) + wd * (R() - 0.5), cr = K.cr * (0.62 + 0.42 * R()), rr = Math.max(0, (e - cr * 0.55)) * (inn ? 0.45 : 1) * bump, o = tp(K.fork + Hc * t);
      var y = K.fork + cr * 0.35 + (Hc - cr * 0.95) * t + (R() - 0.5) * 0.5; if (name.indexOf('oak') === 0 && t < 0.2) y -= rr * 0.12; L.push([o[0] + Math.cos(a) * rr, y, o[2] + Math.sin(a) * rr, cr, K.flat || 0.74]);
    }
    var C = new Crown(R, { cell: K.cell, lo: K.lo, hi: K.hi, s: K.s * 0.8, c: [tp(K.fork + Hc * 0.45)[0], K.fork + Hc * 0.36, tp(K.fork + Hc * 0.45)[2]], fine: true, up: 0.12, thick: 0.8, fold: 0, keep: [1, 0.3, 0.115, 0.042] });
    L.forEach(function (l) { var n = Math.round(K.dens * 4.3 * l[3] * l[3] / (K.s * K.s * 0.64)); C.ball(l[0], l[1], l[2], l[3], l[4], n, { avoid: L, self: l, tilt: 0.95, r0: 0.55, r1: 1.08 }); });
    // wood
    if (lod < 3 || K.H > 0) wood(g, [[0, -0.25, 0], tp(K.fork * 0.5), tp(K.fork), tp((K.fork + top) / 2), tp(top)], K.r, K.r * (K.lead > 0.6 ? 0.14 : 0.42), { rad: [12, 8, 5, 3][lod], tub: [12, 7, 4, 2][lod], flare: lod < 2 ? 0.32 : 0, fh: 0.28 + K.r * 0.5, knob: lod ? 0 : 0.07, fork: K.fork, c: K.bc, tile: K.bt || 1.3, layer: ly, uk: 1.2, pow: K.lead > 0.6 ? 0.95 : 1.2 });
    if (lod < 3) {
      var G = [], nl = lod === 2 ? Math.min(5, K.limbs) : K.limbs, own = L.map(function () { return -1; });
      for (i = 0; i < nl; i++) {   // each limb reaches for the clouds round it
        a = i * 2.39996 + 0.7; t = (i + 0.4) / nl; var b0 = tp(lerp(K.fork, top, K.lead > 0.6 ? t * 0.86 : t * 0.5)), yt = lerp(b0[1], K.H, 0.25 + 0.42 * K.rise), tt = clamp((yt - K.fork) / Hc, 0, 1), re = K.env(tt) * K.w * 0.62, o2 = tp(yt), e2 = [o2[0] + Math.cos(a) * re, yt, o2[2] + Math.sin(a) * re];
        if (K.rise < 0.2) e2[1] = b0[1] + re * (t - 0.32) * 0.9;   // (a pin oak's lowest limbs hang, its highest reach up)
        var m = [lerp(b0[0], e2[0], 0.45) + (R() - 0.5) * 0.4, lerp(b0[1], e2[1], K.rise > 0.5 ? 0.4 : 0.58), lerp(b0[2], e2[2], 0.45) + (R() - 0.5) * 0.4], r1 = K.r * (K.lead > 0.6 ? 0.36 - 0.16 * t : 0.52 - 0.16 * t);
        wood(g, [b0, m, e2], r1, r1 * 0.4, { rad: [7, 5, 3][lod], tub: [6, 3, 2][lod], fork: K.fork, c: K.bc, tile: 1.2, layer: ly, ground: false, knob: lod ? 0 : 0.08 }); G.push([b0, m, e2, r1]);
      }
      if (lod < 2) L.forEach(function (l, n) {   // and a branch goes from the nearest limb to each cloud, with twigs into it
        if (lod && n % 2) return; var best = 0, bd = 1e9, bt = 0.5, f, d; G.forEach(function (q, j) { for (var u = 0.3; u <= 1.01; u += 0.175) { var p = u < 0.5 ? lerp3(q[0], q[1], u * 2) : lerp3(q[1], q[2], u * 2 - 1), dd = Math.hypot(p[0] - l[0], (p[1] - l[1]) * 1.2 + 0.4, p[2] - l[2]); if (dd < bd) { bd = dd; best = j; bt = u; } } });
        var q = G[best]; f = bt < 0.5 ? lerp3(q[0], q[1], bt * 2) : lerp3(q[1], q[2], bt * 2 - 1); d = [l[0], l[1] + l[3] * 0.2, l[2]]; var mm = [lerp(f[0], d[0], 0.5) + (R() - 0.5) * 0.3, lerp(f[1], d[1], 0.42), lerp(f[2], d[2], 0.5) + (R() - 0.5) * 0.3], rb = Math.min(q[3] * 0.4, 0.028 + bd * 0.012);
        wood(g, [f, mm, d], rb, rb * 0.3, { rad: lod ? 3 : 4, tub: lod ? 2 : 4, fork: K.fork, c: K.bc, tile: 1, layer: ly, ground: false });
        if (!lod) for (var k = 0; k < 3; k++) { var a3 = R() * TAU, b3 = (R() - 0.35) * 1.2, d3 = l[3] * 0.85; wood(g, [lerp3(mm, d, 0.4 + R() * 0.6), [l[0] + Math.cos(a3) * Math.cos(b3) * d3, l[1] + Math.sin(b3) * d3 * l[4], l[2] + Math.sin(a3) * Math.cos(b3) * d3]], rb * 0.4, 0.006, { rad: 3, tub: 1, fork: K.fork, c: K.bc, tile: 1, layer: ly, ground: false }); }
      });
    }
    C.build(g, lod); return g.sway(function (x, y, z) { return 0.0022 * y * Math.sqrt(y) + 0.006 * Math.hypot(x, z); });
  }
  // metres at which a tree gives way to its next level; the last is where the far picture takes over
  var LINES = { low: [0, 15, 42, 105], medium: [14, 38, 85, 175], high: [30, 75, 160, 300] };
  F.kinds = ['plane', 'locust', 'pear', 'oak', 'ginkgo', 'cherry'];
  function trees() {
    var ln = LINES[RP.R.qname], names = [], jobs = [];
    F.kinds.concat(['elm']).forEach(function (k) { [[k, KIND[k]], [k + '1', young(KIND[k])]].forEach(function (e) { if (e[0] === 'elm1') return; names.push(e[0]); jobs.push(function () {
      var K = e[1], c = 0.5 * K.H, s = Math.pow(K.H / 14, 0.7), lv = [0, 1, 2, 3].map(function (l) { return [[P.leaf, ln[l] ? grow(e[0], K, l) : new Geo()]]; });
      P.model(e[0], { levels: lv, lines: ln.map(function (v, i) { return i === 3 ? v : v * s; }), rad: Math.max(K.H * 0.55, K.w * 1.12), cy: c, cast: RP.R.qname === 'high' ? 1 : 2, wide: 3, H: K.H, w: K.w, r: K.r });
    }); }); });
    F.treeNames = names; return jobs;
  }

  // ------------------------------------------------------------------ small plants
  // Upright cards fanned out of one spot: grass, ferns, broad leaves. o: cell, n, w, h (half width, height), out how far they lean
  F.fan = function (g, R, o) {
    for (var i = 0; i < o.n; i++) {
      var a = (i + R() * 0.7) / o.n * TAU * (o.half ? 0.5 : 1), ca = Math.cos(a), sa = Math.sin(a), ln = (o.out || 0) * (0.5 + R()), h = o.h * (0.75 + R() * 0.4), w = o.w * (0.8 + R() * 0.4), rr = (o.r || 0) * R(), px = (o.x || 0) + ca * rr, pz = (o.z || 0) + sa * rr, id = [], fu = R() < 0.5 ? 1 : -1, m = 0.85 + R() * 0.3;
      for (var j = 0; j < 2; j++) for (var e = -1; e <= 1; e += 2) id.push(g.v(px + ca * ln * h * j - sa * w * e, h * j * (1 - 0.25 * ln) + (o.y || 0), pz + sa * ln * h * j + ca * w * e, ca * 0.4 * j, 1, sa * 0.4 * j, j ? o.hi : o.lo, m, 0.5 + e * 0.49 * fu, 0.01 + j * 0.98, LY[o.cell], 'leaf', j * 0.8, j * h * (o.sway || 0.05)));
      g.q(id[0], id[1], id[3], id[2]);
    }
  };
  F.small = {};
  function small() {
    var q = RP.R.qname, k = q === 'high' ? 1.5 : q === 'low' ? 0.6 : 1, D = function (a) { return a.map(function (v) { return v * k; }); }, green = { lo: [0.42, 0.46, 0.42], hi: [1.35, 1.3, 1.15] };
    // flowers in a tree pit or planter, a metre long: begonias, ageratum, low leaves (white flowers: the thing's colour paints them)
    function bed(col) { return [0, 1].map(function (l) { var g = new Geo(), R = M.rng(70 + col.length); bush(g, l ? 2 : 0, R, [[-0.36, 0.08, 0, 0.2, 0.7], [0, 0.1, 0.05, 0.23, 0.7], [0.36, 0.08, -0.03, 0.2, 0.7]], { cell: 'elm', lo: green.lo, hi: green.hi, c: [0, 0, 0], s: 0.12, dens: 0.8, floor: 0.01, fleck: [col, 1.1, 0.13] }); return [[P.leaf, g]]; }); }
    P.model('bedPink', { levels: bed([0.9, 0.22, 0.36]), lines: D([9, 34]), rad: 0.7, cy: 0.2, cast: 1 }); P.model('bedWhite', { levels: bed([0.95, 0.93, 0.88]), lines: D([9, 34]), rad: 0.7, cy: 0.2, cast: 1 }); P.model('bedYellow', { levels: bed([0.95, 0.62, 0.06]), lines: D([9, 34]), rad: 0.7, cy: 0.2, cast: 1 }); P.model('bedRed', { levels: bed([0.78, 0.05, 0.04]), lines: D([9, 34]), rad: 0.7, cy: 0.2, cast: 1 });
    // bushes: a clipped evergreen, a loose one; ivy lying on the earth
    P.model('box', { levels: [0, 1, 2].map(function (l) { var g = new Geo(), R = M.rng(81); bush(g, l, R, [[0, 0.42, 0, 0.45, 0.95]], { cell: 'box', lo: [0.5, 0.54, 0.5], hi: [1.5, 1.45, 1.3], c: [0, 0.2, 0], s: 0.17, dens: 1.1, floor: 0.02, tilt: 0.6 }); return [[P.leaf, g]]; }), lines: D([9, 28, 80]), rad: 0.7, cy: 0.4, cast: 2, wide: -1 });
    P.model('bush', { levels: [0, 1, 2].map(function (l) { var g = new Geo(), R = M.rng(82); bush(g, l, R, [[0, 0.75, 0, 0.72, 0.95], [0.6, 0.5, 0.25, 0.55, 0.9], [-0.5, 0.55, -0.35, 0.6, 0.9], [-0.2, 0.45, 0.6, 0.5, 0.9]], { cell: 'cherry', lo: green.lo, hi: green.hi, c: [0, 0.3, 0], s: 0.3, dens: 1, floor: 0.03 }); return [[P.leaf, g]]; }), lines: D([12, 38, 130]), rad: 1.3, cy: 0.7, cast: 2, wide: 2 });
    P.model('ivybed', { levels: [0, 1].map(function (l) { var g = new Geo(), R = M.rng(83); bush(g, l ? 2 : 0, R, [[-0.3, 0.02, 0, 0.3, 0.45], [0.3, 0.02, 0, 0.3, 0.45]], { cell: 'ivy', lo: green.lo, hi: [1.4, 1.35, 1.2], c: [0, -0.3, 0], s: 0.15, dens: 0.9, floor: 0.01 }); return [[P.leaf, g]]; }), lines: D([9, 32]), rad: 0.7, cy: 0.1, cast: -1 });
    P.model('tuft', { levels: [0, 1].map(function (l) { var g = new Geo(); F.fan(g, M.rng(84), { cell: 'grass', n: l ? 2 : 4, w: 0.2, h: 0.32, out: 0.4, r: 0.1, lo: [0.5, 0.52, 0.45], hi: [1.2, 1.2, 1.0] }); return [[P.leaf, g]]; }), lines: D([10, 26]), rad: 0.4, cy: 0.15, cast: -1 });
  }

  // ------------------------------------------------------------------ where they stand
  // a hash of a place: the same tree is the same every time its tile comes in
  function hh(x, z, k) { return h3(Math.round(x * 8) * 0.013, Math.round(z * 8) * 0.017, k); }
  // which way the road lies from a place on the sidewalk: its yaw (toward the road) and how far, or null
  F.curb = function (x, z) {
    var C = RP.City, best = null, bd = 9, i, d; for (i = 0; i < 16; i++) { var a = i * TAU / 16, s = Math.sin(a), c = Math.cos(a); for (d = 0.5; d < bd && d <= 3; d += 0.5) { var k = C.kind(x + s * d, z + c * d); if (k === 0 || k === 2) { bd = d; best = a; break; } } } if (best == null) return null;
    // (the middle of the arc that reaches the road at about that distance is square to it)
    var sx = 0, sz = 0; for (i = 0; i < 48; i++) { a = i * TAU / 48; s = Math.sin(a); c = Math.cos(a); k = C.kind(x + s * (bd + 0.8), z + c * (bd + 0.8)); if (k === 0 || k === 2) { sx += s; sz += c; } } a = sx || sz ? Math.atan2(sx, sz) : best; for (d = 0; d < 4; d += 0.12) { k = C.kind(x + Math.sin(a) * d, z + Math.cos(a) * d); if (k === 0 || k === 2) break; } return { yaw: a, d: d };
  };
  // a street tree's height from its trunk's width (m): thick quickly, then taller slowly
  F.height = function (kind, dbh) { var K = KIND[F.kinds[kind]]; return K.H * clamp(0.36 + 0.64 * Math.pow(dbh / (K.r * 1.9), 0.75), 0.34, 1.28); };
  // trees whose place has become a wall since they were counted (js/city/notrees.js, written by tools/streets/intrees.js)
  // F.NOT['x,z'] = 1: no tree there, by the whole metre. It reads and writes like a plain list of words, but keeps a bit a place, in squares of 64 m: there are ninety thousand of them, five megabytes as words
  var sq = new Map();
  function bit(x, z, on) {
    var k = (x >> 6) * 4096 + (z >> 6), a = sq.get(k), i = (x & 63) << 1 | (z & 63) >> 5, b = 1 << (z & 31); if (on == null) return !!a && (a[i] & b) !== 0;
    if (!a) { if (!on) return false; sq.set(k, a = new Uint32Array(128)); } if (on) a[i] |= b; else a[i] &= ~b; return !!on;
  }
  function place(k, on) { var i = typeof k === 'string' ? k.indexOf(',') : -1; return i < 0 ? undefined : bit(+k.slice(0, i), +k.slice(i + 1), on); }
  F.NOT = new Proxy({}, { get: function (t, k) { return place(k); }, has: function (t, k) { return !!place(k); }, set: function (t, k, v) { place(k, !!v); return true; }, deleteProperty: function (t, k) { place(k, false); return true; } });
  F.no = function (x, z) { if (bit(Math.round(x), Math.round(z))) return true; return !!(RP.Props && RP.Props.lane && RP.Props.lane(x, z)); };   // (nor in a lane)
  // wide: how far its leaves reach from the middle, where that is known (the real trees: tools/city/treesbin.py)
  F.addTree = function (set, kind, x, y, z, yaw, H, dark, wood, wide, sure) {   // sure: whoever asks knows that nothing is in its way
    if (!sure && F.no(x, z)) return; var K = KIND[kind], big = H > K.H * 0.72, m = big || kind === 'elm' ? kind : kind + '1', Hm = P.models[P.id[m]].H, s = H / Hm, v = hh(x, z, 1) - 0.5, w = hh(x, z, 2) - 0.5, l = (1 + w * 0.28) * (dark || 1), sw = wide ? clamp(wide / ((K.w + K.cr * 0.35) * (m === kind ? 1 : 0.5)), s * 0.62, s * 1.6) : s * (1 + (hh(x, z, 3) - 0.5) * 0.12); return set.add(m + (wood || ''), x, y, z, yaw, sw, s, P.tint(l * (1 + v * 0.22), l, l * (1 - v * 0.2)));
  };
  // a tree in the way of something you use, a step aside: by its place in whole metres
  var NUDGE = { '24,3420': [1.5, -2], '24,3419': [1.5, -2] };   // (the fire ladder of the houses on Bleecker Street, landmarks' rows516)
  function tile(t) {
    var S = P.set(), A = t.props[0] || [], i = 0, C = RP.City;
    return function go() { for (var n = 0; n < 40 && i < A.length; n++, i += 6) tree(i); if (i < A.length) return go; done(); return null; };   // (forty at a time: js/city/city.js)
    function tree(i) {
      var x = A[i], z = A[i + 2], v1 = A[i + 4], q8 = Math.floor(v1 / 8) - 1, k = q8 < 0 ? Math.min(5, v1) : v1 % 8, dbh = clamp(A[i + 5] / 5 * 0.0254, 0.07, 1.1), g = C.kind(x, z), H = q8 < 0 ? F.height(k, dbh) : 1.5 + (q8 & 127) / 4, wide = q8 < 0 ? 0 : 0.8 + (q8 >> 7) / 8, r = hh(x, z, 9), paved = g < 4 || g === 6, c = paved ? F.curb(x, z) : null;
      if (c && c.d < 1.05) { x -= Math.sin(c.yaw) * (1.05 - c.d); z -= Math.cos(c.yaw) * (1.05 - c.d); }   // (the census is a little rough: a tree stands a metre behind the curb)
      var mv = NUDGE[Math.round(x) + ',' + Math.round(z)]; if (mv) { x += mv[0]; z += mv[1]; }
      if (F.no(x, z)) return; F.addTree(S, F.kinds[k] || 'elm', x, paved ? 0.15 : Math.max(0.1, C.floor(x, z) - (RP.Overpass ? RP.Overpass.at(x, z) : 0)), z, A[i + 3], H, 1, '', wide); if (!paved || q8 >= 0 && !c) return;
      var yaw = c ? c.yaw : A[i + 3], y = 0.15, L = r > 0.75 ? 1.5 : 1.12, dx = Math.sin(yaw), dz = Math.cos(yaw); S.add(r > 0.9 ? 'pitBig' : 'pit', x, y, z, yaw, 1);
      var q = hh(x, z, 5); if (q < 0.42) S.add(q < 0.3 ? 'guard' : 'guardHoop', x, y, z, yaw, 1);
      if (q < 0.36) { var f = hh(x, z, 6), nm = f < 0.2 ? 'bedPink' : f < 0.36 ? 'bedWhite' : f < 0.48 ? 'bedYellow' : f < 0.58 ? 'bedRed' : f < 0.8 ? 'ivybed' : 'tuft'; [[-0.42, 0.55], [-0.42, -0.55], [0.42, 0.55], [0.42, -0.55]].forEach(function (o, n) { if (nm === 'tuft' || hh(x, z, 20 + n) < 0.85) S.add(nm, x + o[0] * dx + o[1] * dz * 1.0, y + 0.02, z + o[0] * dz - o[1] * dx, yaw + Math.PI / 2 * (nm === 'tuft' ? n * 1.3 : 1) + Math.PI / 2, 0.95); }); }
      else if (hh(x, z, 7) < 0.4) for (var n = 0; n < 4; n++) S.add('tuft', x + (hh(x, z, 30 + n) - 0.5) * 1.1, y + 0.01, z + (hh(x, z, 40 + n) - 0.5) * 1.1, n * 2.1, 0.45 + 0.4 * hh(x, z, 50 + n));
    }
    function done() { if (RP.Park) RP.Park.trees(t, S); P.put('tree ' + t.k, S); P.farPut(t.k, S); if (RP.Medians) RP.Medians.put(t); }
  }
  // the pit: earth a little below the paving in a rim of steel or stone, and its guard: low iron hoops, or rails with pickets
  function pits() {
    var q = RP.R.qname, k = q === 'high' ? 1.4 : q === 'low' ? 0.7 : 1; 
    function pit(w, d) { var g = new Geo(), n = 4, i, j, id = [], R = M.rng(5); for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) { var u = i / n * 2 - 1, v = j / n * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)), h = Math.hypot(u, v); id.push(g.v(u * w, 0.012 + (e < 1 ? 0.05 * Math.exp(-h * h * 3) + R() * 0.012 : 0), v * d, u * -0.1 + (R() - 0.5) * 0.3, 1, (R() - 0.5) * 0.3, [0.085, 0.062, 0.043], e < 1 ? 0.85 + R() * 0.3 : 0.75, u * w / 1.4, v * d / 1.4, P.SCAN + RP.Scans.id.dirt, 'dark')); } for (j = 0; j < n; j++) for (i = 0; i < n; i++) { var b = j * (n + 1) + i; g.q(id[b], id[b + n + 1], id[b + n + 2], id[b + 1]); }
      RP.Shape.box(g, 0, 0.012, d + 0.04, w + 0.08, 0.012, 0.04, [0.2, 0.19, 0.18], 'stone', P.SCAN + RP.Scans.id.setts, 1); RP.Shape.box(g, 0, 0.012, -d - 0.04, w + 0.08, 0.012, 0.04, [0.2, 0.19, 0.18], 'stone', P.SCAN + RP.Scans.id.setts, 1); RP.Shape.box(g, w + 0.04, 0.012, 0, 0.04, 0.012, d, [0.2, 0.19, 0.18], 'stone', P.SCAN + RP.Scans.id.setts, 1); RP.Shape.box(g, -w - 0.04, 0.012, 0, 0.04, 0.012, d, [0.2, 0.19, 0.18], 'stone', P.SCAN + RP.Scans.id.setts, 1); return g; }
    P.model('pit', { levels: [pit(1.05, 0.68)], lines: [60 * k], rad: 1.3, cast: -1 }); P.model('pitBig', { levels: [pit(1.5, 0.75)], lines: [60 * k], rad: 1.8, cast: -1 });
    var iron = [0.022, 0.024, 0.024];
    function guard(hoop, l) {
      var g = new Geo(), W = 1.04, D = 0.66, h = 0.46, S = RP.Shape, i, n; [[-W, -D, W, -D], [-W, -D, -W, D], [W, -D, W, D]].forEach(function (e) {   // (open to the curb: +z)
        var L = Math.hypot(e[2] - e[0], e[3] - e[1]), ux = (e[2] - e[0]) / L, uz = (e[3] - e[1]) / L;
        if (hoop) { n = Math.round(L / 0.34); for (i = 0; i < n; i++) { var a = [e[0] + ux * L * i / n, e[1] + uz * L * i / n], c = [e[0] + ux * L * (i + 1.25) / n, e[1] + uz * L * (i + 1.25) / n], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2; S.tube(g, l ? [[a[0], 0, a[1]], [mx, h, mz], [c[0], 0, c[1]]] : [[a[0], 0, a[1]], [a[0], h * 0.62, a[1]], [lerp(a[0], c[0], 0.16), h * 0.88, lerp(a[1], c[1], 0.16)], [mx, h, mz], [lerp(a[0], c[0], 0.84), h * 0.88, lerp(a[1], c[1], 0.84)], [c[0], h * 0.62, c[1]], [c[0], 0, c[1]]], 0.011, l ? 3 : 5, iron, 'paint'); } }
        else { S.tube(g, [[e[0], h, e[1]], [e[2], h, e[3]]], 0.014, 4, iron, 'paint'); S.tube(g, [[e[0], 0.09, e[1]], [e[2], 0.09, e[3]]], 0.01, 4, iron, 'paint'); n = Math.round(L / 0.115); if (!l) for (i = 1; i < n; i++) S.tube(g, [[e[0] + ux * L * i / n, 0.09, e[1] + uz * L * i / n], [e[0] + ux * L * i / n, h, e[1] + uz * L * i / n]], 0.006, 3, iron, 'paint'); [[e[0], e[1]], [e[2], e[3]]].forEach(function (c) { S.tube(g, [[c[0], -0.05, c[1]], [c[0], h + 0.05, c[1]]], 0.019, 4, iron, 'paint'); S.ball(g, c[0], h + 0.07, c[1], 0.03, 4, 3, iron, 'paint'); }); }
      }); return g;
    }
    P.model('guard', { levels: [guard(false, 0), guard(false, 1)], lines: [16 * k, 48 * k], rad: 1.3, cy: 0.25, cast: 0 }); P.model('guardHoop', { levels: [guard(true, 0), guard(true, 1)], lines: [16 * k, 48 * k], rad: 1.3, cy: 0.25, cast: 1 });
  }

  // (plants: what the worker does, grow.js, and the page only if there is none. grown: what came from it)
  F.plants = function () { return trees().concat([small]); };
  F.jobs = function (grown) { var l = F.plants(); return (grown ? [function () { grown.forEach(function (m) { m.o.levels = m.o.levels.map(function (a) { return a.map(function (g) { return [P.leaf, g]; }); }); P.model(m.name, m.o); }); }] : l).concat([pits]); };
  F.wideSun = P.wideSun;   // (render.js calls it when the sun's wide shadow map moves)
  F.grow = grow; F.Crown = Crown; F.wood = wood; F.bush = bush; F.hash = hh;
  F.init = function () { P.farU.uLine.value = LINES[RP.R.qname][3]; RP.City.on('tile', tile); RP.City.on('drop', function (t) { P.drop('tree ' + t.k); P.drop('mid ' + t.k); P.farDrop(t.k); }); };
})();
