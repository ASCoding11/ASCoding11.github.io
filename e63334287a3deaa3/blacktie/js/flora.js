/*
 * Plants (RP.Flora): every tree, shrub, climber, hedge, pot plant and tuft of grass on the map. (Until December 2026
 * they were smooth balls with leaves painted on.) Grown from the toolkit in Fairwild, this site's golf game.
 *
 *   pictures  assets/tex/leaves.*.webp, sixteen photographs of twigs in one atlas, made from CC0 photographs of single
 *             leaves by tools/flora/sprays.py; bark comes from the scans (scans.js)
 *   models    MODEL.<kind>(lod) builds a plant at four levels of detail: a trunk that forks into limbs (wood), and a
 *             crown of cushions made of cards cut out of the atlas (Crown). A card is lit as
 *             part of the whole crown and not as a flat piece of paper, darker the deeper it sits, and lets the sun through
 *   placing   F.plant(kind, x, y, z, yaw, scale, squash, tint) and F.patch(...) for pieces that lie on a wall, hedge or
 *             pergola; F.set(...) for the scanned rocks (rocks.js), which are drawn by the same machinery; then F.finish().
 *             Nothing here collides: K.tree in mapkit.js adds the trunks' boxes
 *   drawing   F.stream(camera), called each frame: one instanced draw a kind and level, listing only the plants in view.
 *             Shadows come from separate lists of the plants standing in the shadow map, so they stay when you turn away
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, F = RP.Flora = {}, TAU = Math.PI * 2;
  var DIR = 'assets/tex/', VERSION = 3;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function h3(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }

  // ------------------------------------------------------------------ the pictures
  var CELL = { lemon: 0, olive: 1, pine: 2, cypress: 3, lentisk: 4, ivy: 5, boug: 6, broad: 7, geranium: 8, umbel: 9, grass: 10, straw: 11, frond: 12, broom: 14, rosemary: 15 };
  function rect(c) { var i = CELL[c], x = i % 4 / 4, y = 1 - Math.floor(i / 4) / 4, e = 3 / 2048; return [x + e, y - 0.25 + e, x + (c === 'frond' ? 0.5 : 0.25) - e, y - e]; }
  var texA = null, texN = null, uA = { value: null }, uN = { value: null };
  F.load = function () {   // (again when the graphics card has been away: R.repaint)
    var low = RP.R.qname === 'low', N = low ? 1024 : 2048;
    return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('leaves')); }; im.src = DIR + (low ? 'leaves.low' : 'leaves.2048') + '.webp?v=' + VERSION; }).then(function (im) {
      var c = document.createElement('canvas'); c.width = c.height = N;
      var x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, -1, 0, N);   // upside down: v runs up the picture
      function square(i) { x.clearRect(0, 0, N, N); x.drawImage(im, 0, N * i, N, N, 0, 0, N, N); return x.getImageData(0, 0, N, N).data; }
      function made(px, fmt) {
        var t = new T.DataTexture(px, N, N, fmt); t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1;
        t.anisotropy = Math.min(4, RP.R.aniso || 1); t.needsUpdate = true; return t;
      }
      var i, n = N * N, cut = square(0), col, px = new Uint8Array(n * 4);
      if (!low) { var nr = square(1), rg = new Uint8Array(n * 2); for (i = 0; i < n; i++) { rg[i * 2] = nr[i * 4]; rg[i * 2 + 1] = nr[i * 4 + 1]; } texN = made(rg, T.RGFormat); RP.R.renderer.initTexture(texN); texN.image = { data: null, width: N, height: N }; }
      col = square(low ? 1 : 2);
      for (i = 0; i < n; i++) { px[i * 4] = col[i * 4]; px[i * 4 + 1] = col[i * 4 + 1]; px[i * 4 + 2] = col[i * 4 + 2]; px[i * 4 + 3] = cut[i * 4]; }
      texA = made(px, T.RGBAFormat); texA.encoding = T.sRGBEncoding; RP.R.renderer.initTexture(texA); texA.image = { data: null, width: N, height: N };
      c.width = c.height = 1; uA.value = texA; uN.value = texN;
    });
  };

  // ------------------------------------------------------------------ building models
  // A model under construction. Kinds of surface: 0 a leaf card, cut out · 1 a leafy mass (the same pictures, nothing
  // cut) · 2 bark · 3 palm trunk · 4 plain colour · 5 pine bark. Colours are linear; for 0 and 1 they multiply the picture.
  function Geo() { this.p = []; this.n = []; this.c = []; this.u = []; this.f = []; this.i = []; this.w = []; this.k = 0; this.sparse = false; }
  Geo.prototype.v = function (x, y, z, nx, ny, nz, c, m, u, v, kind, flut, gloss) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0] * m, c[1] * m, c[2] * m); this.u.push(u, v); this.f.push(flut || 0, kind, gloss || 0); this.w.push(this.sparse ? 1 : 0);
    return this.k++;
  };
  Geo.prototype.q = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  // pack it: normals in bytes, colours in bytes (square root, up to 2), aFx = flutter, sway, kind, gloss. fill: how much the
  // cut-out is filled in as the picture shrinks with distance, so crowns do not go bare (palm leaves should stay feathery, and blossom, `sparse`, separate)
  Geo.prototype.done = function (sway, fill) {
    var n = this.k, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), X = new Uint8Array(n * 4), p = this.p, i, j, g = new T.BufferGeometry();
    for (i = 0; i < n; i++) {
      var l = Math.sqrt(this.n[i * 3] * this.n[i * 3] + this.n[i * 3 + 1] * this.n[i * 3 + 1] + this.n[i * 3 + 2] * this.n[i * 3 + 2]) || 1;
      for (j = 0; j < 3; j++) { N[i * 4 + j] = Math.round(this.n[i * 3 + j] / l * 127); C[i * 4 + j] = Math.round(Math.sqrt(clamp(this.c[i * 3 + j], 0, 2) / 2) * 255); }
      C[i * 4 + 3] = (this.w[i] ? 0.04 : fill == null ? 0.4 : fill) * 255;
      var y = Math.max(0, p[i * 3 + 1]), s = sway ? sway(p[i * 3], y, p[i * 3 + 2]) : 0.0032 * y * Math.sqrt(y);
      X[i * 4] = clamp(this.f[i * 3], 0, 1) * 255; X[i * 4 + 1] = clamp(s / 0.25, 0, 1) * 255; X[i * 4 + 2] = this.f[i * 3 + 1]; X[i * 4 + 3] = clamp(this.f[i * 3 + 2], 0, 1) * 255;
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true));
    g.setAttribute('aCol', new T.BufferAttribute(C, 4, true)); g.setAttribute('aFx', new T.BufferAttribute(X, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    return g;
  };

  // Wood: a trunk or limb that follows a curve through pts and tapers from r0 to r1. o: c its colour, rad and tub how
  // finely it is built, tile metres of bark a repeat, flare how far the foot spreads into roots, knob lumpiness, pow
  // where along it the taper happens, kind the surface (2 bark, 3 palm, 5 pine)
  var _c = new T.Vector3(), _d = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3();
  function wood(g, pts, r0, r1, o) {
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
        g.v(_c.x + nx * r, _c.y + ny * r, _c.z + nz * r, nx, ny, nz, o.c, (0.9 + 0.2 * h3(j, k % rad, 7)) * (o.ground === false ? 1 : 0.6 + 0.4 * clamp(_c.y / 0.7, 0, 1)), k / rad * na, t * len / tile, o.kind || 2, 0, 0);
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
      var S = sets[key], n = Math.min(S.length, Math.max(lod > 2 ? 5 : 8, Math.round(S.length * keep))), gr = Math.sqrt(S.length / n) * [1, 0.95, 0.9, 0.84][lod], q = rect(S[0].cell), du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2, um = q[0] + du, vm = q[1] + dv;
      if (n < S.length) S = spread(S, n);
      S.forEach(function (c) {
        var nx = c.nx, ny = c.ny, nz = c.nz, ax, ay, az, bx, by, bz, l, a = c.a, s = c.s * gr, s2 = s * c.t, id = [], rows = fold ? 3 : 2, j, e, fl = c.fl;
        if (turn && F0.out(c.x, c.y, c.z, _o) > 1e-5) { nx = lerp(nx, _o[0], turn); ny = lerp(ny, _o[1], turn); nz = lerp(nz, _o[2], turn); l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; }
        if (c.up != null) { ny *= 0.35; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; bx = -nx * ny; by = 1 - ny * ny; bz = -nz * ny; l = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= l; by /= l; bz /= l; ax = by * nz - bz * ny; ay = bz * nx - bx * nz; az = bx * ny - by * nx; a = (a - 0.5) * c.up / TAU; }
        else { ax = ny * 0.37 - nz * 0.61; ay = nz * 0.7 - nx * 0.37; az = nx * 0.61 - ny * 0.7; l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l; bx = ny * az - nz * ay; by = nz * ax - nx * az; bz = nx * ay - ny * ax; }
        var ct = Math.cos(a * TAU), st = Math.sin(a * TAU), tx = ax * ct + bx * st, ty = ay * ct + by * st, tz = az * ct + bz * st; bx = bx * ct - ax * st; by = by * ct - ay * st; bz = bz * ct - az * st; ax = tx; ay = ty; az = tz;
        g.sparse = !!fl;
        for (j = 0; j < rows; j++) for (e = -1; e <= 1; e += 2) {
          var qy = fold ? j - 1 : j * 2 - 1, b = qy * cf * s2, d = -Math.abs(qy) * sf * s2, w = e * s, x = c.x + ax * w + bx * b + nx * d, y = c.y + ay * w + by * b + ny * d, z = c.z + az * w + bz * b + nz * d;
          var V = clamp(F0.sky(lerp(c.x, x, 0.7), lerp(c.y, y, 0.7), lerp(c.z, z, 0.7)) * 1.18, 0, 1), has = F0.out(x, y, z, _o) > 1e-5, ox = x - C[0], oy = y - C[1], oz = z - C[2]; l = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
          var hx = (has ? _o[0] * 0.55 : 0) + ox / l * 0.5 + nx * 0.2, hy = (has ? _o[1] * 0.55 : 0) + oy / l * 0.5 + ny * 0.2 + (fl ? 0.5 : 0.22), hz = (has ? _o[2] * 0.55 : 0) + oz / l * 0.5 + nz * 0.2, col = fl || lerp3(o.lo, o.hi, V);
          id.push(g.v(x, y, z, hx, hy, hz, fl ? col : [col[0] * (1 + c.h), col[1], col[2] * (1 - c.h)], c.m * (fl ? 0.55 + 0.45 * V : 0.4 + 0.6 * V), um + e * du * 0.985 * c.f, vm + qy * dv * 0.985, 0, Math.min(1, s), fl ? 0 : (o.gloss == null ? 0.5 : o.gloss) * (0.3 + 0.7 * V)));
        }
        g.q(id[0], id[1], id[3], id[2]); if (fold) g.q(id[2], id[3], id[5], id[4]); g.sparse = false;
      });
    });
  };
  // one card built straight away: its middle, its two edges a and b, its face n, half sizes, the light normal (sx, sy, sz)
  function card(g, px, py, pz, ax, ay, az, bx, by, bz, nx, ny, nz, s, s2, fold, cf, sf, sx, sy, sz, c, m, um, vm, du, dv, gloss) {
    var rows = fold ? 3 : 2, id = [], j, e;
    for (j = 0; j < rows; j++) for (e = -1; e <= 1; e += 2) {
      var qy = fold ? j - 1 : j * 2 - 1, b = qy * cf * s2, d = -Math.abs(qy) * sf * s2, a = e * s, ox = ax * a + bx * b + nx * d, oy = ay * a + by * b + ny * d, oz = az * a + bz * b + nz * d, k = 0.35 / Math.max(s, s2);
      id.push(g.v(px + ox, py + oy, pz + oz, sx + ox * k, sy + oy * k, sz + oz * k, c, m * (1 + 0.16 * oy / Math.max(s, s2)), um + e * du * 0.985, vm + qy * dv * 0.985, 0, s, gloss == null ? 0.5 : gloss));
    }
    g.q(id[0], id[1], id[3], id[2]); if (fold) g.q(id[2], id[3], id[5], id[4]);
  }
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
  // limbs from the trunk (tp(y): the point on it at height y; from, to: the span they leave) to the lumps
  function limbs(g, lod, R, lumps, tp, from, to, r0, o) {
    if (lod > 1) return;
    var n = lod ? Math.min(lumps.length, o.max || 4) : lumps.length;
    for (var i = 0; i < n; i++) {
      var L = lumps[i], lr = L[3], s = tp(lerp(from, to, n > 1 ? i / (n - 1) : 1)), e = [lerp(s[0], L[0], 0.86), L[1] - lr * (L[4] || 1) * 0.3, lerp(s[2], L[2], 0.86)];
      if (e[1] < s[1] + 0.2) s[1] = Math.max(from * 0.8, e[1] - 0.5);
      var m = [lerp(s[0], e[0], 0.45) + (R() - 0.5) * 0.25, lerp(s[1], e[1], o.bow == null ? 0.62 : o.bow), lerp(s[2], e[2], 0.45) + (R() - 0.5) * 0.25];
      wood(g, [s, m, e], r0 * (0.8 + R() * 0.3), r0 * 0.3, { rad: lod ? 4 : 6, tub: lod ? 2 : 4, c: o.c, tile: o.tile, pow: 0.8, knob: o.knob });
      if (lod === 0) for (var k = 0; k < (o.twigs == null ? 2 : o.twigs); k++) { var a = R() * TAU, b = (R() - 0.3) * 1.2, d = lr * 0.78, q = [L[0] + Math.cos(a) * Math.cos(b) * d, L[1] + Math.sin(b) * d * (L[4] || 1), L[2] + Math.sin(a) * Math.cos(b) * d]; wood(g, [lerp3(m, e, 0.5 + R() * 0.5), lerp3(e, q, 0.5), q], r0 * 0.28, r0 * 0.08, { rad: 4, tub: 2, c: o.c, tile: o.tile }); }
    }
  }
  // small round things: fruit, buds (det 0: 20 triangles)
  function ball(g, x, y, z, rx, ry, c, det, gloss) {
    var s = det < 0 ? new T.OctahedronGeometry(1, 0) : new T.IcosahedronGeometry(1, det || 0), P = s.attributes.position, map = {};
    for (var i = 0; i < P.count; i++) { var a = P.getX(i), b = P.getY(i), d = P.getZ(i), k = a.toFixed(2) + b.toFixed(2) + d.toFixed(2); if (map[k] == null) map[k] = g.v(x + a * rx, y + b * ry, z + d * rx, a, b, d, c, 0.8 + 0.25 * b, 0, 0, 4, 0, gloss == null ? 0.6 : gloss); g.i.push(map[k]); }
    s.dispose();
  }
  // A lemon hanging at (x, y, z), s its half width: longer than it is wide, a neck at the stalk and a long nipple at the tip.
  // Close to, it is turned out of a profile; further off eight faces will do. (uv -1: fruit dissolves near the camera, like leaves)
  var LEMON = [[1.12, 0.1], [0.96, 0.4], [0.6, 0.82], [0.06, 1], [-0.5, 0.86], [-0.94, 0.46], [-1.24, 0.2], [-1.46, 0.07]];   // up its axis, out from it
  function lemon(g, R, x, y, z, s, lod, c, shade, roof) {
    var t = 0.12 + R() * 0.35, ta = R() * TAU, k = 0.86 + R() * 0.28, n = lod ? 4 : 8, P = lod ? [[1.1, 0.02], [0.05, 1], [-1.3, 0.02]] : LEMON, A = new T.Vector3(Math.sin(t) * Math.cos(ta), Math.cos(t), Math.sin(t) * Math.sin(ta)), b = g.k, i, j, o, e;
    if (roof) A.set(A.x, -A.z, A.y);   // (on a pergola's roof up is +z)
    var U = new T.Vector3(A.y, -A.x, 0).normalize(), V = new T.Vector3().crossVectors(A, U);
    for (i = 0; i < P.length; i++) for (j = 0; j < n; j++) {
      var a = j / n * TAU, ca = Math.cos(a), sa = Math.sin(a), h = P[i][0] * s, r = P[i][1] * s, q0 = P[Math.max(0, i - 1)], q1 = P[Math.min(P.length - 1, i + 1)], dr = q1[1] - q0[1], dh = q0[0] - q1[0];
      var rx = U.x * ca + V.x * sa, ry = U.y * ca + V.y * sa, rz = U.z * ca + V.z * sa;
      g.v(x + A.x * h + rx * r, y + A.y * h + ry * r, z + A.z * h + rz * r, rx * dh + A.x * dr, ry * dh + A.y * dr, rz * dh + A.z * dr, c, k * shade * (0.82 + 0.18 * P[i][0]), -1, 0, 4, 0, 0.35);
    }
    for (i = 0; i < P.length - 1; i++) for (j = 0; j < n; j++) { o = b + i * n; e = (j + 1) % n; g.q(o + n + j, o + n + e, o + e, o + j); }
    if (!lod) for (j = 1; j < n - 1; j++) { g.i.push(b, b + j, b + j + 1); o = b + (P.length - 1) * n; g.i.push(o, o + j + 1, o + j); }
  }
  var RIPE = [0.62, 0.42, 0.03], UNRIPE = [0.34, 0.38, 0.05];
  // upright cards fanned out of one spot: grass, broom, young shoots. o: cell, n, w, h (half width, height), out how far
  // they lean, r how far from the middle they stand
  function fan(g, R, o) {
    var q = rect(o.cell), du = (q[2] - q[0]) / 2, um = (q[0] + q[2]) / 2, dv = q[3] - q[1];
    for (var i = 0; i < o.n; i++) {
      var a = (i + R() * 0.7) / o.n * TAU, ca = Math.cos(a), sa = Math.sin(a), ln = (o.out || 0) * (0.5 + R()), h = o.h * (0.75 + R() * 0.4), w = o.w * (0.8 + R() * 0.4), rr = (o.r || 0) * R(), px = ca * rr, pz = sa * rr, id = [], rows = o.bend ? 3 : 2, fu = R() < 0.5 ? 1 : -1, m = 0.85 + R() * 0.3;
      for (var j = 0; j < rows; j++) for (var e = -1; e <= 1; e += 2) {
        var t = j / (rows - 1), lx = ln * h * t * (o.bend ? 0.4 + 0.6 * t : 1), y = h * t * (1 - 0.25 * ln * t) + (o.y || 0);
        id.push(g.v(px + ca * lx - sa * w * e, y, pz + sa * lx + ca * w * e, ca * 0.5 * t, 1, sa * 0.5 * t, lerp3(o.lo, o.hi, t), m, um + e * du * fu, q[1] + dv * t, 0, w * t * 1.4, 0.2));
      }
      for (j = 0; j < rows - 1; j++) g.q(id[j * 2], id[j * 2 + 1], id[j * 2 + 3], id[j * 2 + 2]);
    }
  }
  // a leafy sheet a metre square facing +z, for walls, hedges and pergolas; o: cell, n, s, deep how far it stands out,
  // tilt, droop how far leaves hang, lo, hi
  function sheet(g, R, o) {
    var q = rect(o.cell), du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2, k = Math.ceil(Math.sqrt(o.n)), i;
    for (i = 0; i < o.n; i++) {
      var x = ((i % k + 0.5 + (R() - 0.5) * 0.9) / k - 0.5) * (o.w || 1), y = ((Math.floor(i / k) + 0.5 + (R() - 0.5) * 0.9) / Math.ceil(o.n / k) - 0.5) * (o.h || 1), dz = R(), z = dz * o.deep, tl = o.tilt == null ? 0.7 : o.tilt;
      var nx = (R() - 0.5) * tl, ny = (R() - 0.5) * tl + (o.droop || 0), nz = 1, l = Math.sqrt(nx * nx + ny * ny + 1); nx /= l; ny /= l; nz /= l;
      var bx = -nx * ny, by = 1 - ny * ny, bz = -nz * ny; l = Math.sqrt(bx * bx + by * by + bz * bz); bx /= l; by /= l; bz /= l;
      var ax = by * nz - bz * ny, ay = bz * nx - bx * nz, az = bx * ny - by * nx, a = (o.upr == null ? TAU : o.upr) * (R() - 0.5), ct = Math.cos(a), st = Math.sin(a), tx = ax * ct + bx * st, ty = ay * ct + by * st, tz = az * ct + bz * st; bx = bx * ct - ax * st; by = by * ct - ay * st; bz = bz * ct - az * st;
      var s = o.s * (0.8 + R() * 0.45), hue = (R() - 0.5) * 0.12, c = lerp3(o.lo, o.hi, dz); c = [c[0] * (1 + hue), c[1], c[2] * (1 - hue)];
      card(g, x, y, z, tx, ty, tz, bx, by, bz, nx, ny, nz, s, s, 0, 1, 0, x * 0.9 + nx * 0.5, y * 0.5 + 0.22 + ny * 0.4, 1, c, 0.88 + R() * 0.24, q[0] + du, q[1] + dv, (R() < 0.5 ? 1 : -1) * du, dv, o.gloss);
    }
  }

  // ------------------------------------------------------------------ the plants (metres, at scale 1)
  var MODEL = {}, seedOf = {};
  function rng(k) { return M.rng(seedOf[k] || (seedOf[k] = 101 + 37 * Object.keys(seedOf).length)); }
  var BARK = { pine: [0.165, 0.108, 0.074], pinelimb: [0.190, 0.108, 0.062], cypress: [0.150, 0.110, 0.080], lemon: [0.165, 0.130, 0.095], olive: [0.215, 0.190, 0.155], vine: [0.130, 0.095, 0.065] };

  // Umbrella pine, 11.6 m: a tall bare trunk, leaning a little, that opens high up into limbs like the ribs of an umbrella,
  // and on them a wide, shallow dome of cushions of needles
  MODEL.pine = function (lod) {
    var g = new Geo(), R = rng('pine'), N = 31, P = [], i, k, a, M0 = [];
    function tp(y) { var t = y / 9.4; return [0.62 * t * t - 0.2 * Math.sin(t * 4.4), y, 0.24 * Math.sin(t * 3.4)]; }
    var hx = tp(9.4)[0], hz = tp(9.4)[2], C = new Crown(R, { cell: 'pine', lo: [0.4, 0.45, 0.5], hi: [1.28, 1.26, 1.08], s: 0.4, c: [hx, 8.2, hz], gloss: 0.2, up: 0.15, thick: 1.15 });
    for (i = 0; i < N; i++) {
      var q = Math.sqrt((i + 0.6) / N), th = i * 2.39996 + (R() - 0.5) * 0.5, rr = 3.05 * q * (1 + 0.1 * Math.sin(th * 2 + 1) + 0.07 * Math.sin(th * 3) + (R() - 0.5) * 0.14);
      P.push([hx + Math.cos(th) * rr, 11.25 - 1.3 * Math.pow(q, 2.3) + (R() - 0.5) * 0.34, hz + Math.sin(th) * rr, lerp(0.98, 0.76, q) * (0.88 + R() * 0.26), 0.56]);
    }
    P.forEach(function (p) { C.ball(p[0], p[1], p[2], p[3], 0.56, 16, { d0: -0.25, tilt: 0.95, avoid: P, self: p, r0: 0.7 }); C.ball(p[0], p[1] - 0.12, p[2], p[3] * 0.7, 0.4, 3, { d0: -1, d1: 0, tilt: 1.2 }); });
    wood(g, [[0, -0.4, 0], tp(2.6), tp(5.2), tp(7.6), tp(9.4)], 0.25, 0.15, { rad: [11, 7, 5, 3][lod], tub: [13, 6, 3, 2][lod], flare: lod < 2 ? 0.4 : 0, knob: lod ? 0 : 0.09, c: BARK.pine, tile: 1.7, uk: 1.1, kind: 5 });
    if (lod < 2) {
      for (i = 0; i < 8; i++) {
        a = i * 2.39996 + 0.6; var y0 = lerp(6.9, 9.25, i / 7), b = tp(y0), r1 = 1.5 + R() * 0.6, e = [hx + Math.cos(a) * r1, 10.05 + R() * 0.3, hz + Math.sin(a) * r1], m = [lerp(b[0], e[0], 0.5), lerp(y0, e[1], 0.42), lerp(b[2], e[2], 0.5)];
        wood(g, [b, m, e], lerp(0.115, 0.085, i / 7), 0.05, { rad: lod ? 4 : 6, tub: lod ? 2 : 4, c: BARK.pinelimb, tile: 1.2, ground: false, kind: 5 }); M0.push([b, m, e]);
      }
      P.forEach(function (p, n) {   // each cushion hangs on the nearest rib
        var best = 0, bd = 1e9; M0.forEach(function (m, j) { var d = Math.hypot(m[2][0] - p[0], m[2][2] - p[2]); if (d < bd) { bd = d; best = j; } });
        if (lod && n % 2) return; var m = M0[best], f = lerp3(m[1], m[2], 0.35 + 0.6 * h3(n, 3, 1)), e = [p[0], p[1] - p[3] * 0.18, p[2]], c = [lerp(f[0], e[0], 0.55), lerp(f[1], e[1], 0.4), lerp(f[2], e[2], 0.55)];
        wood(g, [f, c, e], 0.042, 0.014, { rad: lod ? 3 : 4, tub: lod ? 1 : 3, c: BARK.pinelimb, tile: 1, ground: false, kind: 5 });
      });
    }
    C.build(g, lod);
    return g.done();
  };
  // Italian cypress, 11 m: a dense dark spindle of upright sprays, fullest a quarter of the way up
  function spindle(t) { return t < 0.22 ? lerp(0.62, 1, M.smooth(t / 0.22)) : Math.pow(Math.max(0, 1 - (t - 0.22) / 0.78), 0.72); }
  MODEL.cypress = function (lod) {
    var g = new Geo(), R = rng('cypress'), H = 11, W = 0.98, rows = [27, 14, 8, 4][lod], s = [0.40, 0.62, 0.9, 1.0][lod], sy = [0.5, 0.85, 1.35, 2.2][lod], i, j, rad = [9, 7, 5, 4][lod], tub = [9, 6, 4, 3][lod], q = rect('cypress'), um = (q[0] + q[2]) / 2, vm = (q[1] + q[3]) / 2, base;
    wood(g, [[0, -0.3, 0], [0.02, 0.5, 0], [0, 1.1, 0.02]], 0.17, 0.13, { rad: lod > 1 ? 4 : 7, tub: 2, flare: lod ? 0 : 0.5, c: BARK.cypress, tile: 1.2 });
    base = g.k;   // the heart: a closed spindle inside
    for (j = 0; j <= tub; j++) { var t = j / tub, r = (j === 0 ? 0.2 : spindle(t) * 0.7 * W + 0.02); for (i = 0; i <= rad; i++) { var a = i / rad * TAU, ca = Math.cos(a), sa = Math.sin(a); g.v(ca * r, 0.6 + t * (H - 0.9), sa * r, ca, 0.25, sa, lerp3([0.4, 0.42, 0.42], [0.8, 0.8, 0.75], t), 0.6, um + Math.cos(a * 2) * 0.09, vm + (t * 6 % 1 - 0.5) * 0.12, 1, 0, 0); } }
    for (j = 0; j < tub; j++) for (i = 0; i < rad; i++) { var b = base + j * (rad + 1) + i; g.q(b, b + rad + 1, b + rad + 2, b + 1); }
    var du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2, fold = lod === 0 ? 1 : 0;
    for (j = 0; j < rows; j++) {
      var t2 = (j + 0.2) / rows, rr = spindle(t2) * W + 0.06, n = Math.max(3, Math.round(TAU * rr / (s * [1.0, 1.05, 1.15, 1.5][lod]))), y0 = 0.55 + t2 * (H - 0.9);
      for (i = 0; i < n; i++) {
        var a2 = (i + (j % 2) * 0.5 + (R() - 0.5) * 0.5) / n * TAU, x = Math.cos(a2), z = Math.sin(a2), dep = 0.78 + R() * 0.3, y = y0 + (R() - 0.5) * H / rows * 0.8, ln = 0.10 + R() * 0.14, k = (0.8 + R() * 0.4) * Math.min(1, 0.55 + rr * 0.6);
        var tw = (R() - 0.5) * 0.9, fx = x * Math.cos(tw) - z * Math.sin(tw), fz = x * Math.sin(tw) + z * Math.cos(tw);   // face outward, turned a little
        var bl = Math.sqrt(1 + ln * ln), bx = x * ln / bl, by = 1 / bl, bz = z * ln / bl, c = lerp3([0.62, 0.64, 0.62], [1.3, 1.3, 1.15], t2 * 0.5 + (dep - 0.78) * 1.5);
        card(g, x * rr * dep, y, z * rr * dep, -fz, 0, fx, bx, by, bz, fx, 0, fz, s * k, sy * k, fold, Math.cos(0.3), Math.sin(0.3), x + (R() - 0.5) * 0.5, 0.28, z + (R() - 0.5) * 0.5, c, 0.86 + R() * 0.26, um, vm, du * (R() < 0.5 ? 1 : -1), dv, 0.15);
      }
    }
    return g.done(function (x, y) { return 0.0022 * y * Math.sqrt(y); });
  };
  // Canary palm, trunk 7.5 m: diamond leaf scars, a swelling of cut leaf bases, three tiers of arching fronds
  MODEL.palm = function (lod) {
    var g = new Geo(), R = rng('palm'), H = 7.5, i, q = rect('frond');
    wood(g, [[0, -0.3, 0], [0.05, H * 0.33, 0.03], [-0.04, H * 0.66, 0], [0, H, 0]], 0.29, 0.24, { rad: [14, 9, 6, 4][lod], tub: [14, 6, 3, 1][lod], flare: 0.35, fh: 0.5, c: [0.30, 0.25, 0.19], tile: 1.0, kind: 3, uk: 1 });
    if (lod < 3) wood(g, [[0, H - 0.75, 0], [0, H - 0.25, 0], [0, H + 0.3, 0]], 0.27, 0.5, { rad: [12, 8, 5][lod], tub: [4, 3, 2][lod], c: [0.26, 0.19, 0.11], tile: 0.8, kind: 3, pow: 0.7, ground: false });
    function frond(az, len, up, droop, wid, lo, hi, fold) {
      var ca = Math.cos(az), sa = Math.sin(az), seg = [7, 5, 3, 2][lod], id = [], j, curl = (R() - 0.5) * 0.7;
      for (j = 0; j <= seg; j++) {
        var t = j / seg, od = 0.22 + len * t * (1 - 0.12 * t * droop), oy = H + 0.12 + up * t - droop * t * t, side = curl * t * t, tx = len, ty = up - 2 * droop * t, l = Math.sqrt(tx * tx + ty * ty), nx = -ty / l, ny = tx / l;
        var px = ca * od - sa * side, pz = sa * od + ca * side, w = wid, dn = fold * w * (0.5 + 0.6 * t), c = lerp3(lo, hi, t), nn = [ca * nx, Math.abs(ny) * 0.8 + 0.35, sa * nx];
        for (var e = -1; e <= 1; e++) id.push(g.v(px - sa * w * e + (e ? ca * nx * -dn : 0), oy - (e ? dn * Math.max(0.35, ny) : 0), pz + ca * w * e + (e ? sa * nx * -dn : 0), nn[0] - sa * e * 0.55, nn[1], nn[2] + ca * e * 0.55, c, e ? 0.95 : 0.8, lerp(q[0], q[2], t), lerp(q[1], q[3], e * 0.5 + 0.5), 0, 0.15 + t * 0.7, 0.45));
      }
      for (j = 0; j < seg; j++) { var b = j * 3; g.q(id[b], id[b + 3], id[b + 4], id[b + 1]); g.q(id[b + 1], id[b + 4], id[b + 5], id[b + 2]); }
    }
    var tiers = [[13, 2.7, 2.9, 1.3, 0.5, [0.8, 0.95, 0.7], [1.2, 1.25, 0.9]], [21, 3.9, 1.9, 2.7, 0.66, [0.62, 0.72, 0.58], [1.08, 1.1, 0.82]], [20, 4.0, 0.45, 3.1, 0.66, [0.48, 0.52, 0.42], [0.88, 0.88, 0.6]]], k = [1, 0.8, 0.6, 0.42][lod];
    tiers.forEach(function (q2, ti) { var n = Math.round(q2[0] * k); for (var f = 0; f < n; f++) { var m = 0.85 + R() * 0.3; frond((f + ti * 0.33 + (R() - 0.5) * 0.5) / n * TAU, q2[1] * (0.88 + R() * 0.24), q2[2] * (0.85 + R() * 0.3), q2[3] * (0.85 + R() * 0.3), q2[4] * (1 + lod * 0.08), q2[5].map(function (v) { return v * m; }), q2[6].map(function (v) { return v * m; }), 0.62); } });
    if (lod < 2) {
      for (i = 0; i < 7; i++) frond(i / 7 * TAU + R() * 0.5, 1.5 + R() * 0.5, -1.5, 1.6 + R() * 0.6, 0.42, [2.6, 1.5, 0.95], [2.9, 1.7, 1.1], 0.5);   // dead leaves hanging under the crown
      for (i = 0; i < 4; i++) { var a = i * 1.7 + 0.5, ca = Math.cos(a), sa = Math.sin(a), e = [ca * 1.1, H - 0.55, sa * 1.1]; wood(g, [[ca * 0.2, H + 0.1, sa * 0.2], [ca * 0.8, H + 0.15, sa * 0.8], e], 0.03, 0.02, { rad: 4, tub: 3, c: [0.5, 0.24, 0.05], ground: false }); for (var b = 0; b < (lod ? 5 : 14); b++) ball(g, e[0] + (R() - 0.5) * 0.35, e[1] - 0.1 - R() * 0.5, e[2] + (R() - 0.5) * 0.35, 0.055, 0.07, [0.58, 0.25, 0.04], -1, 0.3); }   // dates
    }
    return g.done(function (x, y, z) { var r = Math.sqrt(x * x + z * z); return 0.0016 * y * Math.sqrt(y) + 0.02 * Math.max(0, r - 0.4); }, 0.12);
  };
  // Lemon, 3.2 m: a short trunk, a round dense crown that comes well down, fruit hanging at its skin
  MODEL.lemon = function (lod) {
    var g = new Geo(), R = rng('lemon'), i, L = [[0, 2.35, 0, 0.72, 0.95]], tp = function (y) { return [0.05 * Math.sin(y * 3), y, 0.04 * Math.sin(y * 2 + 1)]; };
    for (i = 0; i < 13; i++) { var a0 = i * 2.39996, dy = 0.95 - 1.5 * (i + 0.5) / 13, h = Math.sqrt(1 - dy * dy), q = 0.78 + R() * 0.12; L.push([Math.cos(a0) * h * q, 2.05 + dy * 0.86, Math.sin(a0) * h * q, 0.46 + R() * 0.12, 0.9]); }
    wood(g, [[0, -0.2, 0], tp(0.35), tp(0.7), tp(1.15)], 0.1, 0.075, { rad: [8, 6, 4, 3][lod], tub: [6, 3, 1, 1][lod], flare: lod ? 0 : 0.5, fh: 0.16, knob: lod ? 0 : 0.12, c: BARK.lemon, tile: 0.8 });
    limbs(g, lod, R, L.slice(0, 7), tp, 0.75, 1.15, 0.042, { c: BARK.lemon, tile: 0.7, twigs: 1 });
    bush(g, lod, R, L, { cell: 'lemon', lo: [0.42, 0.5, 0.46], hi: [1.12, 1.08, 0.86], c: [0, 1.7, 0], gloss: 0.8, s: 0.27, dens: 0.72, tilt: 1.0, thick: 1 });
    var nf = [30, 20, 9, 0][lod];
    for (i = 0; i < nf; i++) { var l = L[1 + i % 13], a = Math.atan2(l[2], l[0]) + (R() - 0.5) * 1.6, b = -0.75 + R() * 1.15, r = l[3] * (0.95 + R() * 0.12), s = (lod === 2 ? 0.055 : 0.034) * (0.85 + R() * 0.3); lemon(g, R, l[0] + Math.cos(a) * Math.cos(b) * r, l[1] + Math.sin(b) * r * 0.9 - 0.05, l[2] + Math.sin(a) * Math.cos(b) * r, s, lod, R() < 0.15 ? UNRIPE : RIPE, 0.95 + 0.15 * b); }
    return g.done();
  };
  // Olive, 4 m: an old trunk of stems grown round each other, limbs you can see, and thin grey-green sprays with sky between
  MODEL.olive = function (lod) {
    var g = new Geo(), R = rng('olive'), i, j, L = [], M0 = [], w = { c: BARK.olive, tile: 0.9 };
    var C = new Crown(R, { cell: 'olive', lo: [0.42, 0.46, 0.5], hi: [1.28, 1.24, 1.16], s: 0.27, c: [0, 2.0, 0], gloss: 0.35, up: 0.2, thick: 0.85 });
    if (lod < 2) for (i = 0; i < 3; i++) {
      var pts = []; for (j = 0; j < 5; j++) { var t = j / 4, a = i * TAU / 3 + t * 2.3, r = lerp(0.12, 0.075, t); pts.push([Math.cos(a) * r + 0.1 * Math.sin(t * 5), -0.25 + t * 1.75, Math.sin(a) * r + 0.08 * Math.sin(t * 4 + 1)]); }
      wood(g, pts, 0.15 - i * 0.012, 0.1, { rad: lod ? 5 : 8, tub: lod ? 4 : 10, flare: 0.75, fh: 0.24, knob: lod ? 0.1 : 0.34, c: BARK.olive, tile: 0.9 });
    } else wood(g, [[0, -0.25, 0], [0.09, 0.45, 0.04], [0.02, 1.0, 0.07], [0.05, 1.5, 0]], 0.24, 0.17, { rad: 5 - lod + 1, tub: 4 - lod, c: BARK.olive, tile: 0.9 });
    for (i = 0; i < 24; i++) {   // sprays over a wide, low crown, the lowest at its rim
      var dy2 = 1 - 1.45 * (i + 0.5) / 24, h2 = Math.sqrt(Math.max(0, 1 - dy2 * dy2)), a2 = i * 2.39996 + R() * 0.5, q = 0.74 + R() * 0.3; L.push([Math.cos(a2) * h2 * 1.55 * q, 2.62 + dy2 * 1.12 * (0.85 + R() * 0.2), Math.sin(a2) * h2 * 1.55 * q, 0.42 + R() * 0.16, 0.74]);
    }
    if (lod < 2) {
      for (i = 0; i < 5; i++) { var a3 = i * 2.39996 + 1, e = [Math.cos(a3) * 0.95, 2.35 + R() * 0.35, Math.sin(a3) * 0.95], b = [0.05 + Math.cos(a3) * 0.06, 1.3 + i * 0.05, Math.sin(a3) * 0.06], m = [e[0] * 0.55, 1.9 + R() * 0.15, e[2] * 0.55]; wood(g, [b, m, e], 0.085, 0.035, { rad: lod ? 4 : 6, tub: lod ? 2 : 5, c: BARK.olive, tile: 0.7, knob: 0.25, ground: false }); M0.push([b, m, e]); }
      L.forEach(function (p, n) { if (lod && n % 2) return; var best = 0, bd = 1e9; M0.forEach(function (m, k) { var d = Math.hypot(m[2][0] - p[0], m[2][1] - p[1], m[2][2] - p[2]); if (d < bd) { bd = d; best = k; } }); var m = M0[best], f = lerp3(m[1], m[2], 0.3 + 0.7 * h3(n, 5, 2)); wood(g, [f, [lerp(f[0], p[0], 0.5), lerp(f[1], p[1], 0.62), lerp(f[2], p[2], 0.5)], [p[0], p[1] - 0.05, p[2]]], 0.028, 0.009, { rad: lod ? 3 : 4, tub: lod ? 1 : 3, c: BARK.olive, tile: 0.6, ground: false }); });
    }
    L.forEach(function (p) { C.ball(p[0], p[1], p[2], p[3], 0.74, 13, { tilt: 1.1, r0: 0.45, avoid: L.length ? null : null }); });
    C.build(g, lod);
    return g.done();
  };
  // Agave, 1.6 m across: a rosette of thick, channelled, blue-grey blades
  MODEL.agave = function (lod) {
    var g = new Geo(), R = rng('agave'), n = [30, 20, 11, 7][lod], seg = [5, 3, 2, 1][lod];
    for (var i = 0; i < n; i++) {
      var t0 = i / n, az = i * 2.39996, el = lerp(1.35, 0.12, Math.pow(t0, 0.8)), len = lerp(0.62, 0.95, Math.min(1, t0 * 1.6)) * (0.9 + R() * 0.2), wid = 0.085 * (1 + lod * 0.22), ca = Math.cos(az), sa = Math.sin(az), id = [], j, c = [0.115 * (0.9 + R() * 0.2), 0.165, 0.135];
      for (j = 0; j <= seg; j++) {
        var t = j / seg, a = el + 0.25 * t - 0.5 * t * t * (1 - t0 * 0.3), od = 0.05 + len * t * Math.cos(a), y = 0.05 + len * t * Math.sin(a), w = wid * Math.pow(Math.sin(Math.PI * (0.18 + 0.8 * t)), 0.8) * (1 - 0.25 * t) + 0.003, nx = -Math.sin(a), ny = Math.cos(a);
        for (var e = -1; e <= 1; e++) id.push(g.v(ca * od - sa * w * e, y + (e ? w * 0.4 : 0), sa * od + ca * w * e, ca * nx + sa * e * 0.5, Math.max(0.15, ny), sa * nx - ca * e * 0.5, e ? [c[0] * 1.35, c[1] * 1.3, c[2] * 1.15] : c, 0.55 + 0.55 * t, 0, 0, 4, 0, 0.35));
      }
      for (j = 0; j < seg; j++) { var b = j * 3; g.q(id[b], id[b + 1], id[b + 4], id[b + 3]); g.q(id[b + 1], id[b + 2], id[b + 5], id[b + 4]); }
    }
    return g.done(function () { return 0; });
  };
  // Prickly pear, 1.5 m: flat oval pads growing out of each other's rims, red fruit along the edges
  MODEL.pricklypear = function (lod) {
    var g = new Geo(), R = rng('pricklypear'), pads = [];
    function pad(x, y, z, az, tilt, r, depth) {
      var s = lod > 1 ? new T.OctahedronGeometry(1, 0) : new T.IcosahedronGeometry(1, lod ? 0 : 1), P = s.attributes.position, map = {}, ca = Math.cos(az), sa = Math.sin(az), ct = Math.cos(tilt), st = Math.sin(tilt), c = lerp3([0.085, 0.145, 0.05], [0.16, 0.25, 0.085], clamp(depth / 3, 0, 1)), m = 0.85 + R() * 0.3;
      function W(a, b, d) { var bx = a * ct + b * st, by = b * ct - a * st; return [x + bx * ca - d * sa, y + by, z + bx * sa + d * ca]; }
      for (var i = 0; i < P.count; i++) { var a = P.getX(i), b = P.getY(i), d = P.getZ(i), k = a.toFixed(2) + b.toFixed(2) + d.toFixed(2); if (map[k] == null) { var w = W(a * r * (0.72 + 0.14 * b), (b + 0.92) * r, d * r * 0.17), n0 = W(a * 0.35, b * 0.35, d * 1.6), o = W(0, 0, 0); map[k] = g.v(w[0], w[1], w[2], n0[0] - o[0], n0[1] - o[1] + 0.1, n0[2] - o[2], c, m, 0, 0, 4, 0, 0.2); } g.i.push(map[k]); }
      s.dispose();
      if (depth < 3) { var kids = depth === 0 ? 3 : 1 + Math.floor(R() * 2.2); for (i = 0; i < kids; i++) { var q = (i - (kids - 1) / 2) * 0.75 + (R() - 0.5) * 0.4, e = W(Math.sin(q) * r * 0.75, r * 0.95 + Math.cos(q) * r * 0.9, 0); pads.push([e[0], e[1], e[2], az + (R() - 0.5) * 1.6, tilt * 0.5 + q * 0.6 + (R() - 0.5) * 0.3, r * (0.8 + R() * 0.15), depth + 1]); } }
      if (depth > 1 && lod < 2) for (i = 0; i < 3; i++) { q = (R() - 0.5) * 2; e = W(Math.sin(q) * r * 0.72, r * 0.95 + Math.cos(q) * r * 0.98, 0); ball(g, e[0], e[1], e[2], 0.028, 0.045, R() < 0.6 ? [0.42, 0.055, 0.04] : [0.55, 0.25, 0.03], -1, 0.3); }
    }
    for (var i = 0; i < 4; i++) pads.push([Math.cos(i * 1.9) * 0.3, -0.06, Math.sin(i * 1.9) * 0.3, i * 1.3, (R() - 0.5) * 0.7, 0.21, 0]);
    var cap = [40, 30, 14, 8][lod]; for (i = 0; i < pads.length && i < cap; i++) pad.apply(null, pads[i]);
    return g.done(function () { return 0; });
  };
  // shrubs of the macchia, about 2 m across: stems from one foot into a low, uneven crown of leaf
  function shrub(name, o) {
    MODEL[name] = function (lod) {
      var g = new Geo(), R = rng(name), h = o.h || 1, L = [[0.04, 0.6, 0, 0.44, 0.9]], i, k = Math.pow(h, 0.7);
      for (i = 0; i < 9; i++) { var a = i * 2.39996 + R() * 0.4, t = (i + 0.5) / 9, d = 0.34 + 0.34 * t + R() * 0.1, r = 0.34 + R() * 0.12; L.push([Math.cos(a) * d, lerp(0.72, 0.3, t) + R() * 0.1, Math.sin(a) * d, r, 0.9]); }
      L = L.map(function (l) { return [l[0], l[1] * h, l[2], l[3], l[4] * k]; });
      if (lod === 0) L.slice(0, 7).forEach(function (l) { wood(g, [[l[0] * 0.12, -0.1, l[2] * 0.12], [l[0] * 0.5, l[1] * 0.5, l[2] * 0.5], [l[0], l[1], l[2]]], 0.022, 0.008, { rad: 4, tub: 2, c: BARK.lemon, tile: 0.5 }); });
      bush(g, lod, R, L, { cell: o.cell, lo: o.lo || [0.42, 0.46, 0.44], hi: o.hi || [1.2, 1.16, 1.02], c: [0, 0.1, 0], s: o.s || 0.2, dens: o.dens || 0.72, floor: 0.05, gloss: o.gloss, fleck: o.fleck, up: o.up == null ? 0.15 : o.up, tilt: o.tilt == null ? 1.1 : o.tilt, tall: o.tall, thick: 0.9 });
      return g.done();
    };
  }
  shrub('lentisk', { cell: 'lentisk', gloss: 0.5 });
  shrub('arbutus', { cell: 'broad', h: 1.45, lo: [0.36, 0.42, 0.42], hi: [0.95, 0.96, 0.92], gloss: 0.7, s: 0.23 });
  shrub('rosemary', { cell: 'rosemary', h: 0.72, up: 0.3, gloss: 0.15, s: 0.18 });
  shrub('oleander', { cell: 'olive', h: 1.9, lo: [0.3, 0.44, 0.24], hi: [0.78, 1.02, 0.56], gloss: 0.5, up: 0.25, s: 0.24, fleck: [[1.0, 0.36, 0.56], 0.34, 0.17] });
  shrub('cistus', { cell: 'rosemary', h: 0.6, lo: [0.5, 0.52, 0.34], hi: [1.12, 1.16, 0.72], s: 0.18, fleck: [[0.98, 0.92, 0.92], 0.26, 0.12] });
  // Spanish broom, 1.7 m: a fan of green rods in yellow flower
  MODEL.broom = function (lod) {
    var g = new Geo(), R = rng('broom'), lo = [0.5, 0.62, 0.7], hi = [0.62, 0.7, 2.2];
    fan(g, R, { cell: 'broom', n: [9, 6, 4, 3][lod], w: 0.62, h: 1.5, out: 0.55, r: 0.12, lo: lo, hi: hi }); if (lod < 3) fan(g, R, { cell: 'broom', n: [7, 4, 2][lod], w: 0.55, h: 1.7, out: 0.16, r: 0.1, lo: lo, hi: hi });
    return g.done(function (x, y) { return 0.012 * y * y; });
  };
  // ground cover: tufts about 60 cm across
  function tuft(name, o) {
    MODEL[name] = function (lod) {
      var g = new Geo(), R = rng(name);
      fan(g, R, { cell: o.cell, n: [6, 4, 2, 2][lod], w: o.w, h: o.h, out: o.out == null ? 0.45 : o.out, r: 0.12, bend: lod === 0, lo: o.lo, hi: o.hi, y: -0.04 }); if (lod < 2) fan(g, R, { cell: o.cell, n: 3 - lod, w: o.w, h: o.h * 1.15, out: 0.08, r: 0.05, lo: o.lo, hi: o.hi, y: -0.04 });
      return g.done(function (x, y) { return 0.05 * y; });
    };
  }
  tuft('grass', { cell: 'grass', w: 0.3, h: 0.4, lo: [0.55, 0.58, 0.5], hi: [1.15, 1.15, 1.0] });
  tuft('straw', { cell: 'straw', w: 0.34, h: 0.55, lo: [0.55, 0.55, 0.5], hi: [1.1, 1.05, 1.0] });
  // low mounds of wild flowers (white: the plant's own colour comes with it)
  MODEL.flowers = function (lod) {
    var g = new Geo(), R = rng('flowers');
    bush(g, Math.max(1, lod), R, [[0, 0.13, 0, 0.27, 0.7], [0.24, 0.1, 0.12, 0.2, 0.7], [-0.2, 0.1, -0.16, 0.2, 0.7]], { cell: 'rosemary', lo: [0.42, 0.5, 0.3], hi: [0.95, 1.05, 0.58], c: [0, -0.1, 0], floor: 0.02, s: 0.1, dens: 0.8, fleck: [[1.2, 1.2, 1.2], 0.7, 0.065] });
    return g.done(function (x, y) { return 0.03 * y; });
  };

  // ------------------------------------------------------------------ garden plants
  function potted(name, cell, fl, o) {
    MODEL[name] = function (lod) {   // stands in a pot: its foot at y 0, about 0.9 m across
      var g = new Geo(), R = rng(name), L = [[0, 0.3, 0, 0.32, 0.85], [0.2, 0.22, 0.1, 0.25], [-0.18, 0.24, -0.1, 0.25], [0.03, 0.2, -0.2, 0.23], [-0.05, 0.2, 0.22, 0.23]];
      bush(g, lod, R, L, { cell: cell, lo: [0.42, 0.46, 0.42], hi: [1.15, 1.12, 1.0], c: [0, 0.05, 0], s: 0.105, dens: 0.8, gloss: 0.3, fleck: fl && [fl, 0.42, 0.075] });
      return g.done(function (x, y) { return 0.01 * y; });
    };
  }
  potted('gerRed', 'geranium', [0.72, 0.045, 0.035]); potted('gerPink', 'geranium', [0.95, 0.2, 0.36]);
  MODEL.potIvy = function (lod) {   // trailing ivy, spilling over the rim
    var g = new Geo(), R = rng('potIvy');
    bush(g, lod, R, [[0, 0.16, 0, 0.32, 0.75], [0.26, 0.02, 0.1, 0.2, 1.3], [-0.22, 0.0, 0.16, 0.2, 1.4], [0.02, -0.02, -0.27, 0.2, 1.3]], { cell: 'ivy', lo: [0.45, 0.48, 0.44], hi: [1.2, 1.18, 1.05], c: [0, 0, 0], s: 0.11, dens: 0.8, gloss: 0.7 });
    return g.done(function () { return 0; });
  };
  MODEL.postvine = function (lod) {   // a vine up a post: a metre high, stretched to the post's height
    var g = new Geo(), R = rng('postvine');
    var C = new Crown(R, { cell: 'broad', lo: [0.45, 0.48, 0.44], hi: [1.1, 1.08, 0.95], s: 0.1, tall: 0.5, c: [0, 0.5, 0], floor: 0.02, fold: 0 }); C.ball(0, 0.5, 0, 0.2, 2.8, 34, { r0: 0.6, r1: 1.1, tilt: 1 }); C.build(g, lod);
    return g.done(function () { return 0; });
  };
  MODEL.topiary = function (lod) {   // a clipped ball on a stem
    var g = new Geo(), R = rng('topiary');
    wood(g, [[0, -0.05, 0], [0.01, 0.35, 0.01], [0, 0.75, 0]], 0.03, 0.025, { rad: 5, tub: 2, c: BARK.lemon, tile: 0.4 });
    bush(g, lod, R, [[0, 1.0, 0, 0.4, 1]], { cell: 'lentisk', lo: [0.5, 0.54, 0.5], hi: [1.2, 1.18, 1.05], c: [0, 1.0, 0], s: 0.12, dens: 1.5, tilt: 0.5, gloss: 0.5 });
    bush(g, Math.max(1, lod), R, [[0, 0.03, 0, 0.24, 0.5]], { cell: 'ivy', lo: [0.5, 0.52, 0.45], hi: [1.05, 1.05, 0.95], c: [0, 0, 0], s: 0.1 });
    return g.done(function (x, y) { return 0.004 * y; });
  };

  // ------------------------------------------------------------------ patches: a metre of leaves on a wall, hedge or roof
  function patch(name, layers) {
    MODEL[name] = function (lod) { var g = new Geo(), R = rng(name); layers(g, R, lod); return g.done(function () { return 0; }); };
  }
  var PN = [16, 9, 4, 2], PS = [0.2, 0.27, 0.42, 0.6];
  patch('ivy', function (g, R, l) { sheet(g, R, { cell: 'ivy', n: Math.round(PN[l] * 1.2), s: PS[l] * 1.25, deep: 0.1, tilt: 0.4, upr: 1.3, lo: [0.7, 0.72, 0.7], hi: [1.18, 1.15, 1.06], gloss: 0.9 }); });
  patch('boug', function (g, R, l) { sheet(g, R, { cell: 'broad', n: Math.max(1, Math.round(PN[l] * 0.75)), s: PS[l] * 1.1, deep: 0.22, tilt: 0.9, lo: [0.45, 0.46, 0.45], hi: [1.1, 1.1, 1.0] }); sheet(g, R, { cell: 'boug', n: Math.max(1, Math.round(PN[l] * 0.7)), s: PS[l] * 0.92, deep: 0.36, tilt: 1.0, lo: [0.36, 0.7, 0.3], hi: [0.78, 1.5, 0.62], gloss: 0.1 }); });
  patch('hedge', function (g, R, l) { sheet(g, R, { cell: 'lentisk', n: Math.round(PN[l] * 1.5), s: PS[l] * 0.95, deep: 0.16, tilt: 0.8, lo: [0.55, 0.58, 0.55], hi: [1.35, 1.32, 1.2], gloss: 0.6 }); });
  // the roof of a pergola: vine leaves lying on it (+z is up), some hanging through; lemon has the fruit under it
  function roof(name, cell, fruit) {
    patch(name, function (g, R, l) {
      sheet(g, R, { cell: cell, n: PN[l], s: PS[l] * 1.12, deep: 0.26, tilt: 0.9, lo: [0.5, 0.52, 0.5], hi: [1.25, 1.22, 1.1], gloss: 0.7, w: 1.15, h: 1.15 });
      if (l < 2) for (var i = 0; i < (l ? 3 : 7); i++) { var a = R() * TAU, x = (R() - 0.5) * 0.9, y = (R() - 0.5) * 0.9, s = 0.2, q = rect(cell), du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2; card(g, x, y, -0.12, Math.cos(a), Math.sin(a), 0, 0, 0, 1, Math.sin(a), -Math.cos(a), 0, s, s, 0, 1, 0, Math.sin(a) * 0.4, -Math.cos(a) * 0.4, -0.5, [0.7, 0.72, 0.6], 1, q[0] + du, q[1] + dv, du, dv, 0.4); }
      if (fruit) for (i = 0; i < [5, 4, 3, 0][l]; i++) lemon(g, R, (R() - 0.5) * 0.95, (R() - 0.5) * 0.95, -0.12 - R() * 0.16, l === 2 ? 0.05 : 0.034, l, R() < 0.12 ? UNRIPE : RIPE, 0.72, true);
    });
  }
  roof('vine', 'broad', false); roof('lemonroof', 'lemon', true);

  // What each kind is: size class (below), rad and cy a sphere round it (metres at scale 1), shadow the level that casts its
  // shadow (-1 none)
  var KIND = {
    pine: ['tree', 5.8, 7.5, 1], cypress: ['tree', 5.8, 5.5, 1], palm: ['tree', 6.2, 6.0, 1], lemon: ['tree', 2.1, 1.8, 1], olive: ['tree', 2.6, 2.2, 1],
    agave: ['bush', 1.0, 0.4, 1], pricklypear: ['bush', 1.2, 0.7, 1], lentisk: ['bush', 1.3, 0.6, 2], arbutus: ['bush', 1.6, 0.8, 2], rosemary: ['bush', 1.2, 0.4, 2], oleander: ['bush', 1.9, 1.1, 2], cistus: ['bush', 1.2, 0.35, 2], broom: ['bush', 1.6, 0.8, 1],
    grass: ['ground', 0.6, 0.2, -1], straw: ['ground', 0.7, 0.3, -1], flowers: ['ground', 0.5, 0.15, -1],
    gerRed: ['pot', 0.6, 0.3, 1], gerPink: ['pot', 0.6, 0.3, 1], potIvy: ['pot', 0.6, 0.1, 1], topiary: ['pot', 0.9, 0.7, 1], postvine: ['pot', 0.6, 0.5, 1],
    ivy: ['patch', 0.95, 0, 2], boug: ['patch', 1.0, 0, 2], hedge: ['patch', 0.95, 0, -1], vine: ['patch', 1.0, 0, 1], lemonroof: ['patch', 1.0, 0, 1]
  };   // (rocks.js adds its own, with the land's material as a fifth entry)
  // metres at which a plant steps down a level, and at last out of sight (divided by its scale)
  var DIST = {
    low: { tree: [0, 26, 80, 420], bush: [0, 17, 17, 150], ground: [0, 12, 12, 30], pot: [0, 14, 14, 70], patch: [0, 13, 42, 200], face: [0, 20, 50, 260], stone: [0, 7, 22, 190] },
    medium: { tree: [24, 62, 170, 650], bush: [13, 34, 85, 270], ground: [8, 20, 42, 62], pot: [9, 22, 55, 130], patch: [12, 30, 80, 340], face: [11, 32, 95, 900], stone: [8, 24, 70, 480] },
    high: { tree: [38, 110, 270, 900], bush: [22, 58, 140, 400], ground: [13, 32, 68, 100], pot: [14, 36, 90, 190], patch: [20, 50, 130, 480], face: [20, 58, 165, 1500], stone: [13, 38, 110, 700] }
  };

  // ------------------------------------------------------------------ the material: one for every plant
  // Cheap diffuse shading (three's Lambert) with what leaves need on top: the pictures' own normals, a waxy glint, the sun
  // coming through from behind, coverage kept up as the pictures shrink, wind, and a dissolve for whatever hangs right in
  // front of the camera or between it and the player (uFoc: where the player is, seen from the camera); while you aim, also
  // for what hangs near by round the middle of the view (uAim): from behind a lemon tree's planter its crown was all you saw
  var WIND = [
    'attribute vec4 aFx; attribute vec4 aCol; uniform float uWind;',
    'vec3 plantWind(vec3 p, mat4 im) {',
    '  float ph = im[3].x * 0.13 + im[3].z * 0.17, gu = 0.65 + 0.35 * sin(uWind * 0.31 + im[3].x * 0.021 + im[3].z * 0.017);',
    '  vec3 d = vec3(0.86, 0.0, 0.5) * ((0.35 + sin(uWind * 0.9 + ph) + 0.45 * sin(uWind * 2.1 + ph * 1.7 + p.y * 0.2)) * aFx.y * 0.25 * gu);',
    '  vec3 q = p * 7.0 + ph; d += aFx.x * 0.035 * gu * vec3(sin(uWind * 3.1 + q.y + q.z), 0.6 * sin(uWind * 2.7 + q.x), sin(uWind * 3.4 + q.x + q.y));',
    '  return p + d;',
    '}'
  ].join('\n');
  var BODY = ['#include <begin_vertex>', '#ifdef USE_INSTANCING', ' transformed = plantWind(position, instanceMatrix);', '#endif', 'vPuv = uv; vFx = vec3(aFx.z * 255.0, aFx.w, aCol.a);'].join('\n');
  F.focU = { value: new T.Vector4(0, 0, -3, 0) }; F.aimU = { value: 0 };
  function material() {
    var low = RP.R.qname === 'low', S = RP.Scans;
    var m = F.mat = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.4 });
    if (RP.R.q.msaa) m.alphaToCoverage = true;
    var mb = S.L[S.id.bark], mp = S.L[S.id.palmbark], mn = S.L[S.id.pinebark], v3 = function (l) { return 'vec3(' + l.slice(2, 5).map(function (x) { return x.toFixed(4); }).join(', ') + ')'; };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.tLeaf = uA; sh.uniforms.tLeafN = uN; sh.uniforms.uSA = S.uSA; sh.uniforms.uSB = S.uSB; sh.uniforms.uFoc = F.focU; sh.uniforms.uAim = F.aimU;
      sh.vertexShader = WIND + '\nvarying vec3 vPcol; varying vec2 vPuv; varying vec3 vFx;\n' + sh.vertexShader.replace('#include <begin_vertex>', BODY + '\nvPcol = aCol.rgb * aCol.rgb * 2.0;');
      sh.fragmentShader = [
        'varying vec3 vPcol; varying vec2 vPuv; varying vec3 vFx; uniform sampler2D tLeaf; uniform vec4 uFoc; uniform float uAim;', low ? '' : '#define PLANT_N\nuniform sampler2D tLeafN;', S.glsl(),
        'vec3 pBump(vec3 N, vec2 t, vec2 uv, vec3 P) {',
        '  vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, N), q0p = cross(N, q0);',
        '  vec3 A = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max(dot(A, A), dot(B, B)); float k = d == 0.0 ? 0.0 : inversesqrt(d);',
        '  return normalize(A * (t.x * k) + B * (t.y * k) + N * sqrt(max(0.15, 1.0 - dot(t, t)))); }'
      ].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float pK = floor(vFx.x + 0.5); vec2 pT = vec2(0.0); vec2 pX = dFdx(vPuv), pY = dFdy(vPuv);',
          'if (pK < 1.5) {',
          '  if (pK < 0.5) { pX *= 0.7; pY *= 0.7; }',   // (a little sharper than its size asks for: leaves keep their sparkle)
          '  vec4 lf = textureGrad(tLeaf, vPuv, pX, pY);',
          '  if (pK < 0.5) { vec2 d = pX * ' + (low ? '1024.0' : '2048.0') + ', e = pY * ' + (low ? '1024.0' : '2048.0') + '; float mp = max(0.0, 0.5 * log2(max(dot(d, d), dot(e, e)))); diffuseColor.a = lf.a * (1.0 + vFx.z * mp);',
          // blossom: as the picture shrinks, single flowers become single dots instead of a white patch
          '    if (vFx.z < 0.1) { vec2 ce = floor(vPuv * ' + (low ? '1024.0' : '2048.0') + ' * exp2(-ceil(mp))); diffuseColor.a = step(mix(0.4, 0.1 + 0.8 * fract(52.9829189 * fract(dot(ce, vec2(0.06711056, 0.00583715)))), min(1.0, mp * 0.5)), lf.a); } }',
          // a card seen nearly edge on shows nothing: it would be a blade sticking out of the crown
          '  if (pK < 0.5 && vFx.z > 0.2) { vec3 gn = cross(dFdx(vViewPosition), dFdy(vViewPosition)); diffuseColor.a *= smoothstep(0.1, 0.34, abs(dot(gn, vViewPosition)) / max(1e-12, length(gn) * length(vViewPosition))); }',
          '  diffuseColor.rgb *= lf.rgb * vPcol' + (low ? ' * 0.8' : '') + ';',   // (on Low the leaves of a crown don't shade each other: no sharp shadows, no contact shading)
          '  #ifdef PLANT_N', '  pT = (textureGrad(tLeafN, vPuv, pX, pY).xy * 2.0 - 1.0) * 0.8;', '  #endif',
          '} else if (pK < 3.5 || pK > 4.5) {',
          '  vec3 bu = vec3(vPuv, pK < 2.5 ? SCAN_bark : pK < 3.5 ? SCAN_palmbark : SCAN_pinebark); vec4 bk = textureGrad(uSA, bu, pX, pY);',
          '  if (pK > 2.5 && pK < 3.5) bk.rgb = max(bk.rgb, ' + v3(mp) + ' * 0.5);',   // (one black crack in the palm bark's picture gave away how often it repeats up the trunk)
          '  diffuseColor.rgb *= vPcol * bk.rgb / (pK < 2.5 ? ' + v3(mb) + ' : pK < 3.5 ? ' + v3(mp) + ' : ' + v3(mn) + ');',
          '  #ifdef PLANT_N', '  pT = (textureGrad(uSB, bu, pX, pY).xy * 2.0 - 1.0) * (pK < 2.5 || pK > 4.5 ? 1.5 : 4.0); pT *= min(1.0, 0.9 / max(length(pT), 1e-3));', '  #endif',
          '} else diffuseColor.rgb *= vPcol;',
          // the dissolve near the camera and across the line to the player
          'if (pK < 1.5 || vPuv.x < -0.5) { vec3 fp = -vViewPosition; float fd = length(fp), ft = dot(fp, uFoc.xyz) / max(dot(uFoc.xyz, uFoc.xyz), 1e-3), fk = smoothstep(0.9, 2.4, fd);',
          '  if (ft < 0.9) fk = min(fk, mix(1.0, smoothstep(0.35, 0.95, length(fp - uFoc.xyz * clamp(ft, 0.0, 1.0))), uFoc.w));',
          '  if (uAim > 0.0) fk = min(fk, mix(1.0, max(smoothstep(0.08, 0.27, length(fp.xy) / max(0.1, -fp.z)), smoothstep(6.0, 11.0, fd)), uAim));',
          '  if (fk < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > fk - 0.001) discard; }'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', [
          'normal = normalize(vNormal);',   // a leaf is lit the same from both sides
          '#ifdef PLANT_N', 'if (pK < 3.5 || pK > 4.5) normal = pBump(normal, pT, vPuv, -vViewPosition);', '#endif'
        ].join('\n'))
        .replace('#include <lights_fragment_end>', [
          '#include <lights_fragment_end>',
          '#if NUM_DIR_LIGHTS > 0',
          'if (pK < 0.5 || pK > 3.5) {',
          '  vec3 sL = directLight.direction, sC = directLight.color, eV = normalize(vViewPosition);',
          '  if (pK < 0.5) { float thr = max(0.0, -dot(normal, sL)); reflectedLight.directDiffuse += sC * BRDF_Lambert(diffuseColor.rgb * vec3(1.15, 1.1, 0.7)) * ((0.42 * thr + 0.06) * (1.0 + 1.5 * pow(max(0.0, -dot(eV, sL)), 3.0))); }',
          low ? '' : '  reflectedLight.directDiffuse += sC * (vFx.y * 0.075 * pow(max(0.0, dot(normal, normalize(sL + eV))), 26.0));',
          '}',
          '#endif'
        ].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'plant7' + (low ? 'L' : ''); };
    var d = F.depth = new T.MeshDepthMaterial({ side: T.DoubleSide });
    d.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.tLeaf = uA;
      sh.vertexShader = WIND + '\nvarying vec2 vPuv; varying vec3 vFx;\n' + sh.vertexShader.replace('#include <begin_vertex>', BODY);
      sh.fragmentShader = 'varying vec2 vPuv; varying vec3 vFx; uniform sampler2D tLeaf;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (vFx.x < 1.5 && (vFx.x > 0.5 || texture2D(tLeaf, vPuv).a < 0.34)) discard;');
    };
    d.customProgramCacheKey = function () { return 'plantD1'; };
  }

  // ------------------------------------------------------------------ placing
  var Q = {};   // kind -> rows of [x, y, z, a, b, sy] and tints, until finish()
  function list(kind) { return Q[kind] || (Q[kind] = { r: [], c: [], m: /patch|face|stone/.test(KIND[kind][0]) ? [] : null, k: [] }); }
  // tint: [r, g, b] times the plant's own colours
  F.keepOff = null;   // (x, z): nothing is planted there for the time being (a place that gets its own plants later)
  F.plant = function (kind, x, y, z, yaw, s, sy, tint) {
    if (F.keepOff && F.keepOff(x, z)) return;
    var l = list(kind), h; s = s || 1; h = s * (sy || 1); l.r.push(x, y, z, Math.cos(yaw) * s, Math.sin(yaw) * s, h); l.k.push(s);
    if (tint) l.c.push(tint[0], tint[1], tint[2]); else l.c.push(1, 1, 1);
    var c = CROWN[kind]; if (c && c[1] * s > 0.7 && c[2] * h > 0.45) crown([x, y + c[0] * h, z, c[1] * s, c[2] * h, c[1] * s]);
  };
  // the leaves nobody sees through (build.js, B.leavesBetween), as measured on the plants above: how high their middle is,
  // how far they reach across and up; kept by 8 m squares
  var CROWN = { pine: [10.6, 3.9, 1.2], cypress: [5, 1, 4.9], lemon: [2.15, 1.3, 1.1], olive: [2.85, 1.8, 1.05], lentisk: [0.5, 1.05, 0.62], arbutus: [0.75, 1.08, 0.8], oleander: [1, 1.05, 0.95] };
  function crown(e) {
    var C = RP.B.crowns, i, j, k; for (i = Math.floor((e[0] - e[3]) / 8); i <= Math.floor((e[0] + e[3]) / 8); i++) for (j = Math.floor((e[2] - e[5]) / 8); j <= Math.floor((e[2] + e[5]) / 8); j++) { k = i + '|' + j; (C[k] = C[k] || []).push(e); }
  }
  // a patch: middle (x, y, z), facing (nx, ny, nz), w by h metres, d how far it stands out
  F.patch = function (kind, x, y, z, nx, ny, nz, w, h, d, tint) {
    var l = list(kind), ln = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, ax, az, r; nx /= ln; ny /= ln; nz /= ln;
    r = Math.sqrt(nx * nx + nz * nz); if (r > 0.01) { ax = nz / r; az = -nx / r; } else { ax = 1; az = 0; }
    var bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax;   // (n x a)
    l.r.push(x, y, z, 0, 0, 0); l.k.push(Math.max(Math.abs(w), Math.abs(h))); l.m.push(ax * w, 0, az * w, bx * h, by * h, bz * h, nx * d, ny * d, nz * d);
    if (tint) l.c.push(tint[0], tint[1], tint[2]); else l.c.push(1, 1, 1);
  };
  // a rock: its middle, its three axes as unit vectors, its scale, and how far it is stretched along each
  F.set = function (kind, x, y, z, ax, ay, az, s, tint) {
    var l = list(kind); l.r.push(x, y, z, 0, 0, 0); l.k.push(s); l.m.push(ax.x * s, ax.y * s, ax.z * s, ay.x * s, ay.y * s, ay.z * s, az.x * s, az.y * s, az.z * s);
    if (tint) l.c.push(tint[0], tint[1], tint[2]); else l.c.push(1, 1, 1);
  };
  F.count = function () { var o = {}; Object.keys(Q).forEach(function (k) { o[k] = Q[k].k.length; }); return o; };

  var CS = 32, cells = [], G = [], ready = false;
  F.finish = function () {
    var R = RP.R, dist = DIST[R.qname], map = {}, shadow = R.q.shadow > 0;
    material();
    F.G = G; G.length = 0; cells.length = 0;
    Object.keys(Q).forEach(function (kind) {
      var l = Q[kind], n = l.k.length, K = KIND[kind], order = new Uint32Array(n), key = new Int32Array(n), i, j;
      for (i = 0; i < n; i++) { order[i] = i; key[i] = (Math.floor(l.r[i * 6] / CS) + 400) * 1000 + Math.floor(l.r[i * 6 + 2] / CS) + 400; }
      order = Array.prototype.slice.call(order).sort(function (a, b) { return key[a] - key[b]; });
      var g = { kind: kind, n: n, r: new Float32Array(n * 6), c: new Float32Array(n * 3), k: new Float32Array(n), m: l.m ? new Float32Array(n * 9) : null, lod: new Int8Array(n).fill(-1), T: dist[K[0]], rad: K[1], cy: K[2], mesh: [], cnt: [0, 0, 0, 0], d: [0, 0, 0, 0], sh: null, scnt: 0, far: 0, back: K[0] === 'face' }, gi = G.length, last = -1, cell = null;
      for (i = 0; i < n; i++) {
        var o = order[i]; for (j = 0; j < 6; j++) g.r[i * 6 + j] = l.r[o * 6 + j]; for (j = 0; j < 3; j++) g.c[i * 3 + j] = l.c[o * 3 + j]; g.k[i] = l.k[o]; if (l.m) for (j = 0; j < 9; j++) g.m[i * 9 + j] = l.m[o * 9 + j];
        if (key[o] !== last) { last = key[o]; cell = map[last]; if (!cell) { cell = map[last] = { x0: Math.floor(l.r[o * 6] / CS) * CS, z0: Math.floor(l.r[o * 6 + 2] / CS) * CS, y0: 1e9, y1: -1e9, rg: [], d: 0 }; cells.push(cell); } cell.rg.push(gi, i, i); }
        cell.rg[cell.rg.length - 1] = i + 1; var y = g.r[i * 6 + 1]; cell.y0 = Math.min(cell.y0, y - 1); cell.y1 = Math.max(cell.y1, y + (g.cy + g.rad) * g.k[i]);
        g.far = Math.max(g.far, g.T[3] * g.k[i]);
      }
      G.push(g);
      for (j = 0; j < 4; j++) { if (g.T[j] === (j ? g.T[j - 1] : 0)) { g.mesh.push(null); continue; }   // (a level that is never used)
         g.mesh.push(instanced(MODEL[kind](j), false, K[4] && K[4]())); }
      if (shadow && K[3] >= 0) { g.sh = instanced(g.mesh[K[3]].geometry, true, K[4] && K[4]()); g.sh.castShadow = true; }
    });
    cells.forEach(function (c) { c.r = Math.sqrt(CS * CS / 2 + (c.y1 - c.y0) * (c.y1 - c.y0) / 4) + 2; c.cx = c.x0 + CS / 2; c.cy = (c.y0 + c.y1) / 2; c.cz = c.z0 + CS / 2; });
    Q = {}; ready = true; S.x = 1e9;
  };
  function nothing(r, s, c, g, m) { this._n = this.count; this.count = 0; }
  function again() { this.count = this._n; }
  function instanced(geo, shadowOnly, mat, scene) {
    var m = new T.InstancedMesh(geo, mat || F.mat, 32); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(32 * 3), 3); m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = !shadowOnly && RP.R.q.shadow > 0; m.count = 0; m.visible = false; m.userData.cap = 32; if (mat) m.renderOrder = -1; else m.customDepthMaterial = F.depth;   // (rocks hide much of what is behind them: drawn before the plants and the ground's colours, see sent)
    if (shadowOnly) { m.onBeforeRender = nothing; m.onAfterRender = again; }   // drawn into the shadow map only
    (scene || RP.R.scene).add(m); return m;
  }
  function room(m, n) {
    if (n <= m.userData.cap) return;
    var cap = Math.ceil(n * 1.4); m.dispose(); m.userData.cap = cap;
    m.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(cap * 16), 16); m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceColor.setUsage(T.DynamicDrawUsage);
  }
  function write(g, i, m, o) {
    var a = m.instanceMatrix.array, c = m.instanceColor.array, r = g.r, q = i * 6, k = o * 16;
    if (g.m) { var z = i * 9, w = g.m; a[k] = w[z]; a[k + 1] = w[z + 1]; a[k + 2] = w[z + 2]; a[k + 3] = 0; a[k + 4] = w[z + 3]; a[k + 5] = w[z + 4]; a[k + 6] = w[z + 5]; a[k + 7] = 0; a[k + 8] = w[z + 6]; a[k + 9] = w[z + 7]; a[k + 10] = w[z + 8]; a[k + 11] = 0; }
    else { var ca = r[q + 3], sa = r[q + 4]; a[k] = ca; a[k + 1] = 0; a[k + 2] = -sa; a[k + 3] = 0; a[k + 4] = 0; a[k + 5] = r[q + 5]; a[k + 6] = 0; a[k + 7] = 0; a[k + 8] = sa; a[k + 9] = 0; a[k + 10] = ca; a[k + 11] = 0; }
    a[k + 12] = r[q]; a[k + 13] = r[q + 1]; a[k + 14] = r[q + 2]; a[k + 15] = 1;
    c[o * 3] = g.c[i * 3]; c[o * 3 + 1] = g.c[i * 3 + 1]; c[o * 3 + 2] = g.c[i * 3 + 2];
  }
  function sent(m, n) {
    m.count = n; m.visible = n > 0; if (!n) return;
    m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true;
    m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------------ drawing
  var S = { x: 1e9, y: 0, z: 0, f: new T.Vector3(), fov: 0, asp: 0, sun: new T.Vector3() }, _fw = new T.Vector3(), _pm = new T.Matrix4(), _fr = new T.Frustum(), _ax = new T.Vector3(), _ay = new T.Vector3(), _fo = new T.Vector3();
  var pick = new Int32Array(4096), pn = 0;   // plant index, group and level, in pairs
  F.stream = function (cam) {
    if (!ready) return;
    var P = RP.G && RP.G.player, R = RP.R, f = F.focU.value;
    cam.updateMatrixWorld();
    F.aimU.value = P && P.pos && RP.G.mission ? P.aimW || 0 : 0;
    if (P && P.pos && RP.G.mission && !(RP.Cine && RP.Cine.far)) { _fo.set(P.pos.x, P.pos.y + 1.25, P.pos.z).applyMatrix4(cam.matrixWorldInverse); f.set(_fo.x, _fo.y, _fo.z, _fo.z < -0.6 && _fo.z > -9 ? 1 : 0); } else f.w = 0;
    cam.getWorldDirection(_fw);
    var cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, dx = cx - S.x, dy = cy - S.y, dz = cz - S.z;
    if (dx * dx + dy * dy + dz * dz < 1.44 && _fw.dot(S.f) > 0.9976 && Math.abs(cam.fov - S.fov) < 3 && cam.aspect === S.asp && S.sun.equals(R.sunDir)) return;
    S.x = cx; S.y = cy; S.z = cz; S.f.copy(_fw); S.fov = cam.fov; S.asp = cam.aspect; S.sun.copy(R.sunDir);
    // the view, 5 degrees wider all round: the lists stay good while the camera turns that far
    _pm.copy(cam.projectionMatrix); var e = _pm.elements, w5 = 0.0875;
    e[0] = 1 / ((1 / e[0] + w5) / (1 - w5 / e[0])); e[5] = 1 / ((1 / e[5] + w5) / Math.max(0.2, 1 - w5 / e[5]));
    _fr.setFromProjectionMatrix(_pm.multiply(cam.matrixWorldInverse));
    var pl = _fr.planes, i, j, q, c, g, near = [], shadow = R.q.shadow > 0, by1 = RP.B.lite ? 220 : 70, away = RP.B.lite ? 0.12 : 0.24;   // (nearer than that, each is tested against the view)
    for (i = 0; i < G.length; i++) { g = G[i]; g.cnt[0] = g.cnt[1] = g.cnt[2] = g.cnt[3] = 0; g.scnt = 0; }
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; var ex = Math.max(0, Math.abs(cx - c.cx) - CS / 2), ez = Math.max(0, Math.abs(cz - c.cz) - CS / 2), in6 = true; c.d = Math.sqrt(ex * ex + ez * ez);
      for (j = 0; j < 6; j++) { q = pl[j]; if (q.normal.x * c.cx + q.normal.y * c.cy + q.normal.z * c.cz + q.constant < -c.r) { in6 = false; break; } }
      if (in6) near.push(c);
    }
    near.sort(function (a, b) { return a.d - b.d; });   // nearest first, so what is behind them is skipped cheaply
    pn = 0;
    for (i = 0; i < near.length; i++) {
      c = near[i]; var one = c.d < by1;
      for (var h = 0; h < c.rg.length; h += 3) {
        var gi = c.rg[h], b = c.rg[h + 2]; g = G[gi]; if (c.d > g.far) continue;
        var r = g.r, t = g.T, lod = g.lod, kk = g.k;
        for (j = c.rg[h + 1]; j < b; j++) {
          var px = r[j * 6], py = r[j * 6 + 1] + g.cy * r[j * 6 + 5], pz = r[j * 6 + 2], s = kk[j]; dx = px - cx; dy = py - cy; dz = pz - cz;
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz) / s, L = lod[j];
          // a plant keeps its level until it is clearly past the line, so one on the line does not flicker
          if (L < 0) L = d < t[0] ? 0 : d < t[1] ? 1 : d < t[2] ? 2 : d < t[3] ? 3 : 4; else { while (L > 0 && d < t[L - 1] * 0.94) L--; while (L < 4 && d > t[L] * 1.06) L++; }
          lod[j] = L; if (L > 3) continue;
          if (g.back) { var w = g.m, z = j * 9; if (dx * w[z + 6] + dy * w[z + 7] + dz * w[z + 8] > away * d * s * s) continue; }   // set in a slope that faces away
          if (one) { var rad = g.rad * s, out = false; for (var u = 0; u < 4; u++) { q = pl[u]; if (q.normal.x * px + q.normal.y * py + q.normal.z * pz + q.constant < -rad) { out = true; break; } } if (out) continue; }
          if (pn + 2 > pick.length) { var np = new Int32Array(pick.length * 2); np.set(pick); pick = np; }
          pick[pn++] = j; pick[pn++] = gi * 4 + L; if (!g.cnt[L]++ || d * s < g.d[L]) g.d[L] = d * s;
        }
      }
    }
    for (i = 0; i < G.length; i++) { g = G[i]; for (j = 0; j < 4; j++) if (g.mesh[j]) { room(g.mesh[j], g.cnt[j]); sent(g.mesh[j], g.cnt[j]); if (g.mesh[j].renderOrder < 0) g.mesh[j].renderOrder = -1 - 1 / (1 + g.d[j]); g.cnt[j] = 0; } }   // (of the rocks, the kind with the nearest one first)
    for (i = 0; i < pn; i += 2) { g = G[pick[i + 1] >> 2]; j = pick[i + 1] & 3; write(g, pick[i], g.mesh[j], g.cnt[j]++); }
    F.drawn = pn / 2;
    if (!shadow) return;
    // shadows: whatever stands in the sun's shadow map (a square 34 m each way round the player, seen from the sun)
    var D = R.sunDir, o = R.sun.target.position, half = R.sun.shadow.camera.right; _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize();
    var oa = o.dot(_ax), ob = o.dot(_ay); pn = 0;
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; if (Math.abs(c.cx * _ax.x + c.cz * _ax.z - oa) > half + c.r || Math.abs(c.cx * _ay.x + c.cy * _ay.y + c.cz * _ay.z - ob) > half + c.r) continue;
      var al = (c.cx - o.x) * D.x + (c.cy - o.y) * D.y + (c.cz - o.z) * D.z; if (al > 110 || al < -60) continue;
      for (h = 0; h < c.rg.length; h += 3) {
        gi = c.rg[h]; g = G[gi]; if (!g.sh) continue; r = g.r;
        for (j = c.rg[h + 1]; j < c.rg[h + 2]; j++) {
          px = r[j * 6]; py = r[j * 6 + 1] + g.cy * r[j * 6 + 5]; pz = r[j * 6 + 2]; rad = half + g.rad * g.k[j];
          if (Math.abs(px * _ax.x + pz * _ax.z - oa) > rad || Math.abs(px * _ay.x + py * _ay.y + pz * _ay.z - ob) > rad) continue;
          if (pn + 2 > pick.length) { np = new Int32Array(pick.length * 2); np.set(pick); pick = np; }
          pick[pn++] = j; pick[pn++] = gi; g.scnt++;
        }
      }
    }
    for (i = 0; i < G.length; i++) { g = G[i]; if (g.sh) { room(g.sh, g.scnt); sent(g.sh, g.scnt); g.scnt = 0; } }
    for (i = 0; i < pn; i += 2) { g = G[pick[i + 1]]; write(g, pick[i], g.sh, g.scnt++); }
  };
  // What throws shadows into the sun's map (sunmap.js): trees, bushes and rocks in their coarsest shape, rocks in the material `solid`.
  // F.cast lists those whose shadow touches the square x0..x1, z0..z1 of it (K = kx, kz, m metres to a dot)
  F.casters = function (scene, solid) {
    G.forEach(function (g) {
      var K = KIND[g.kind], m = g.mesh.filter(Boolean).pop(); if (!m || !/tree|bush|face|stone/.test(K[0])) return;
      g.wd = instanced(m.geometry, false, K[4] ? solid : F.depth, scene);
    });
  };
  F.cast = function (x0, z0, x1, z1, kx, kz, m) {
    var i, h, j, c, g, r, y, e, sx = Math.sqrt(1 + kx * kx), sz = Math.sqrt(1 + kz * kz), least = Math.max(0.8, m * 1.3); pn = 0;
    for (i = 0; i < G.length; i++) G[i].scnt = 0;
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; if (c.x0 - 6 - Math.max(kx * c.y0, kx * c.y1) > x1 || c.x0 + CS + 6 - Math.min(kx * c.y0, kx * c.y1) < x0 || c.z0 - 6 - Math.max(kz * c.y0, kz * c.y1) > z1 || c.z0 + CS + 6 - Math.min(kz * c.y0, kz * c.y1) < z0) continue;
      for (h = 0; h < c.rg.length; h += 3) {
        g = G[c.rg[h]]; if (!g.wd) continue; r = g.r;
        for (j = c.rg[h + 1]; j < c.rg[h + 2]; j++) {
          e = g.rad * g.k[j]; if (e < least) continue;   // too small to throw a shadow it can show
          y = r[j * 6 + 1] + g.cy * r[j * 6 + 5]; if (r[j * 6] - kx * y - e * sx > x1 || r[j * 6] - kx * y + e * sx < x0 || r[j * 6 + 2] - kz * y - e * sz > z1 || r[j * 6 + 2] - kz * y + e * sz < z0) continue;
          if (pn + 2 > pick.length) { var np = new Int32Array(pick.length * 2); np.set(pick); pick = np; }
          pick[pn++] = j; pick[pn++] = c.rg[h]; g.scnt++;
        }
      }
    }
    for (i = 0; i < G.length; i++) { g = G[i]; if (g.wd) { room(g.wd, g.scnt); sent(g.wd, g.scnt); g.scnt = 0; } }
    for (i = 0; i < pn; i += 2) { g = G[pick[i + 1]]; write(g, pick[i], g.wd, g.scnt++); }
    return pn / 2;
  };
  F.MODEL = MODEL; F.KIND = KIND;
})();
