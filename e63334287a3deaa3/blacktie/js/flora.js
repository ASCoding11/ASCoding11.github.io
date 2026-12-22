/*
 * Plants (RP.Flora): every tree, shrub, climber, hedge, pot plant and tuft of grass on the map. (Until December 2026
 * they were smooth balls with leaves painted on.) Grown from the toolkit in Fairwild, this site's golf game.
 *
 *   pictures  assets/tex/leaves.*.webp, sixteen photographs of twigs in one atlas, made from CC0 photographs of single
 *             leaves by tools/flora/sprays.py; bark comes from the scans (scans.js)
 *   models    MODEL.<kind>(lod) builds a plant at four levels of detail: a trunk that forks into limbs (wood), and a
 *             crown of lumps, each a dark leafy heart wrapped in cards cut out of the atlas (crown). A card is lit as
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
  var DIR = 'assets/tex/', VERSION = 1;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function h3(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }

  // ------------------------------------------------------------------ the pictures
  var CELL = { lemon: 0, olive: 1, pine: 2, cypress: 3, lentisk: 4, ivy: 5, boug: 6, broad: 7, geranium: 8, umbel: 9, grass: 10, straw: 11, frond: 12, broom: 14, rosemary: 15 };
  function rect(c) { var i = CELL[c], x = i % 4 / 4, y = 1 - Math.floor(i / 4) / 4, e = 3 / 2048; return [x + e, y - 0.25 + e, x + (c === 'frond' ? 0.5 : 0.25) - e, y - e]; }
  var texA = null, texN = null;
  F.load = function () {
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
      c.width = c.height = 1;
    });
  };

  // ------------------------------------------------------------------ building models
  // A model under construction. Kinds of surface: 0 a leaf card, cut out · 1 a leafy mass (the same pictures, nothing
  // cut) · 2 bark · 3 palm trunk · 4 plain colour. Colours are linear; for 0 and 1 they multiply the picture.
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
  // where along it the taper happens, kind the surface (2 bark, 3 palm)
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
  // the dark heart of a crown: a lump of the same foliage with nothing cut out. det 1 near, 0 further off, -1 the plainest
  function heart(g, r, det, x, y, z, sy, o, shade) {
    var s = det < 0 ? new T.OctahedronGeometry(r, 0) : new T.IcosahedronGeometry(r, det), P = s.attributes.position, map = {}, R = rect(o.cell), um = (R[0] + R[2]) / 2, vm = (R[1] + R[3]) / 2, i, ids = [];
    var ky = o.y0 == null ? 0 : o.y0, kh = (o.y1 == null ? 1 : o.y1) - ky;
    for (i = 0; i < P.count; i++) {
      var a = P.getX(i) / r, b = P.getY(i) / r, c = P.getZ(i) / r, key = Math.round(a * 50) + '|' + Math.round(b * 50) + '|' + Math.round(c * 50), id = map[key];
      if (id == null) {
        var f = det < 1 ? 1 : 0.88 + 0.24 * h3(a * 3 + x, b * 3 + y, c * 3 + z), px = a * f * r + x, py = b * f * r * sy + y, pz = c * f * r + z;
        if (o.floor != null) py = Math.max(py, o.floor);
        var wx = px - o.c[0], wy = py - o.c[1], wz = pz - o.c[2], wl = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1, t = clamp((py - ky) / kh, 0, 1);
        id = map[key] = g.v(px, py, pz, a * 0.45 + wx / wl * 0.55, b * 0.45 + wy / wl * 0.55 + 0.14, c * 0.45 + wz / wl * 0.55, lerp3(o.lo, o.hi, t * 0.6), shade * (0.62 + 0.38 * clamp(b * 0.6 + 0.6, 0, 1)), um + (a + c * 0.5) * 0.07, vm + (b + c * 0.35) * 0.07, 1, 0, 0);
      }
      ids.push(id);
    }
    for (i = 0; i < ids.length; i++) g.i.push(ids[i]);
    s.dispose();
  }
  // Leaf cards scattered over a ball. o: R random, n how many, x y z rx ry rz the ball, s half a card's width (sy: half its
  // height), cell, lo and hi (colour at the crown's foot and top, y0..y1), c the crown's centre, up lean towards the
  // top, flat how far cards lie level, r0..r1 how deep in the ball they sit, tilt how far they turn from facing out,
  // floor none below this height, avoid other lumps (none where it would be buried in one), flower a petal colour,
  // fold bend each card along its middle by this angle, so it is never a thin line from the side, own how far a lump is
  // lit by itself rather than as part of the crown, upr keep the picture upright, wavering this much
  function cards(g, o) {
    var R = o.R, n = o.n, cr = o.c || [o.x, o.y, o.z], q = rect(o.cell), flat = o.flat || 0, tilt = o.tilt == null ? 1.5 : o.tilt, r0 = o.r0 == null ? 0.78 : o.r0, r1 = o.r1 == null ? 1.02 : o.r1;
    var spin = R() * TAU, cf = Math.cos(o.fold || 0), sf = Math.sin(o.fold || 0), du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2, um = q[0] + du, vm = q[1] + dv, k, j;
    for (k = 0; k < n; k++) {
      // spread evenly round the ball (a sunflower spiral), so no bald patch shows the heart
      var dy = 1 - 2 * (k + 0.5) / n, rad = Math.sqrt(Math.max(0, 1 - dy * dy)), ph = k * 2.39996 + spin, dx = Math.cos(ph) * rad + (R() - 0.5) * 0.3, dz = Math.sin(ph) * rad + (R() - 0.5) * 0.3;
      dy += (o.up || 0) + (R() - 0.5) * 0.3; var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
      var rr = r0 + R() * (r1 - r0), px = o.x + dx * o.rx * rr, py = o.y + dy * o.ry * rr, pz = o.z + dz * o.rz * rr, ra = R(), rb = R(), rc = R(), rd = R(), re = R(), rf = R(), rs = R(), fu = R() < 0.5 ? 1 : -1, bur = false;
      if (o.floor != null && py < o.floor) continue;
      if (o.avoid) for (j = 0; j < o.avoid.length; j++) { var av = o.avoid[j]; if (av === o.self) continue; var ex = (px - av[0]) / av[3], ey = (py - av[1]) / (av[3] * (av[4] || 1)), ez = (pz - av[2]) / av[3]; if (ex * ex + ey * ey + ez * ez < 0.36) { bur = true; break; } }
      if (bur) continue;
      var nx = dx * (1 - flat) + (ra - 0.5) * tilt, ny = dy * (1 - flat) + flat + (rb - 0.5) * tilt, nz = dz * (1 - flat) + (rc - 0.5) * tilt, ax, ay, az, bx, by, bz, ct, st;
      if (o.upr != null) ny *= 0.35;
      l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      if (o.upr != null) { bx = -nx * ny; by = 1 - ny * ny; bz = -nz * ny; l = Math.sqrt(bx * bx + by * by + bz * bz) || 1; bx /= l; by /= l; bz /= l; ax = by * nz - bz * ny; ay = bz * nx - bx * nz; az = bx * ny - by * nx; rd = (rd - 0.5) * o.upr / TAU; }
      else { ax = ny * 0.37 - nz * 0.61; ay = nz * 0.7 - nx * 0.37; az = nx * 0.61 - ny * 0.7; l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l; bx = ny * az - nz * ay; by = nz * ax - nx * az; bz = nx * ay - ny * ax; }
      ct = Math.cos(rd * TAU); st = Math.sin(rd * TAU); var tx = ax * ct + bx * st, ty = ay * ct + by * st, tz = az * ct + bz * st; bx = bx * ct - ax * st; by = by * ct - ay * st; bz = bz * ct - az * st; ax = tx; ay = ty; az = tz;
      var own = o.own || 0, sz = 0.78 + rs * 0.5, s = o.s * sz, s2 = (o.sy || o.s) * sz, t = lerp(clamp((py - o.y0) / (o.y1 - o.y0), 0, 1), clamp(dy * 0.6 + 0.5, 0, 1), own), dep = 0.55 + 0.45 * clamp((rr - 0.45) / 0.5, 0, 1), hue = o.flower ? 0 : (rf - 0.5) * 0.14;
      var c = o.flower || lerp3(o.lo, o.hi, t * t * (3 - 2 * t)), m = o.flower ? 0.88 + re * 0.22 : (0.86 + re * 0.28) * dep;
      c = [c[0] * (1 + hue), c[1], c[2] * (1 - hue)];
      var sx = px - cr[0], sy = py - cr[1], szz = pz - cr[2]; l = Math.sqrt(sx * sx + sy * sy + szz * szz) || 1; var wc = 0.7 - 0.45 * own;
      sx = sx / l * wc + dx * (1 - wc); sy = sy / l * wc + dy * (1 - wc) + (o.flower ? 0.5 : 0.2); szz = szz / l * wc + dz * (1 - wc);
      card(g, px, py, pz, ax, ay, az, bx, by, bz, nx, ny, nz, s, s2, o.fold ? 1 : 0, cf, sf, sx, sy, szz, c, m, um, vm, du * fu, dv, o.gloss);
    }
  }
  // one card: its middle, its two edges a and b, its face n, half sizes, the light normal (sx, sy, sz)
  function card(g, px, py, pz, ax, ay, az, bx, by, bz, nx, ny, nz, s, s2, fold, cf, sf, sx, sy, sz, c, m, um, vm, du, dv, gloss) {
    var rows = fold ? 3 : 2, id = [], j, e;
    for (j = 0; j < rows; j++) for (e = -1; e <= 1; e += 2) {
      var qy = fold ? j - 1 : j * 2 - 1, b = qy * cf * s2, d = -Math.abs(qy) * sf * s2, a = e * s, ox = ax * a + bx * b + nx * d, oy = ay * a + by * b + ny * d, oz = az * a + bz * b + nz * d, k = 0.35 / Math.max(s, s2);
      id.push(g.v(px + ox, py + oy, pz + oz, sx + ox * k, sy + oy * k, sz + oz * k, c, m * (1 + 0.16 * oy / Math.max(s, s2)), um + e * du * 0.985, vm + qy * dv * 0.985, 0, s, gloss == null ? 0.5 : gloss));
    }
    g.q(id[0], id[1], id[3], id[2]); if (fold) g.q(id[2], id[3], id[5], id[4]);
  }
  // A crown: lumps [x, y, z, r, squash], each a heart wrapped in cards. lod 0 is the plant beside you (small cards, many),
  // 3 the far distance (a few big cards round a big heart). o: what cards() takes, and size, dens: card size and number,
  // hs: the heart's share, fleck: [colour, share, cell, size] for blossom
  function crown(g, lod, R, lumps, o) {
    var K = [0.4, 0.58, 0.66, 0.72][lod] * (o.size || 1), hs = [0.62, 0.6, 0.64, 0.72][lod] * (o.hs || 1);
    lumps.forEach(function (L) {
      var x = L[0], y = L[1], z = L[2], r = L[3], sy = L[4] || 1, s = r * K;
      if (o.hs !== 0) heart(g, r * hs, lod === 0 ? 1 : lod === 3 ? -1 : 0, x, y, z, sy, o, [0.42, 0.48, 0.62, 0.75][lod]);
      var n = Math.max(lod > 1 ? 4 : 8, Math.round((o.dens || 1) * [7, 6.2, 5.8, 5.6][lod] * r * r / (s * s) * (0.55 + 0.45 * sy)));
      var q = { R: R, n: n, x: x, y: y, z: z, rx: r, ry: r * sy, rz: r, s: s, sy: o.tall ? s * o.tall : 0, cell: o.cell, lo: o.lo, hi: o.hi, y0: o.y0, y1: o.y1, c: o.c, up: o.up, flat: o.flat, tilt: (o.tilt == null ? 1.5 : o.tilt) * [1, 0.9, 0.62, 0.5][lod], own: o.own, floor: o.floor, avoid: lod < 2 ? lumps : null, self: L, fold: lod ? 0 : 0.45, upr: o.upr, gloss: o.gloss };
      cards(g, q);
      if (o.fleck) { q.n = Math.max(2, Math.round(n * o.fleck[1])); q.cell = o.fleck[2]; q.s = o.fleck[4] || s * (o.fleck[3] || 0.8); q.sy = 0; q.flower = o.fleck[0]; q.r0 = 0.96; q.r1 = 1.1; q.tilt = 0.45; q.gloss = 0; g.sparse = true; cards(g, q); g.sparse = false; }
    });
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
  var BARK = { pine: [0.185, 0.122, 0.088], cypress: [0.150, 0.110, 0.080], lemon: [0.165, 0.130, 0.095], olive: [0.215, 0.190, 0.155], vine: [0.130, 0.095, 0.065] };

  // Umbrella pine, 11.5 m: a tall bare trunk that forks high into limbs carrying a wide, shallow, many-lobed dome
  MODEL.pine = function (lod) {
    var g = new Geo(), R = rng('pine'), i, L = [], a, tp = function (y) { return [0.12 * Math.sin(y * 0.55), y, 0.1 * Math.sin(y * 0.4 + 1)]; };
    wood(g, [[0, -0.4, 0], tp(2.8), tp(5.6), tp(8.4), tp(9.6)], 0.33, 0.17, { rad: [11, 7, 5, 3][lod], tub: [12, 5, 3, 1][lod], flare: lod < 2 ? 0.45 : 0, knob: lod ? 0 : 0.1, c: BARK.pine, tile: 1.5 });
    if (lod < 2) {
      L.push([0, 11.35, 0, 1.45, 0.5]);
      for (i = 0; i < 5; i++) { a = i / 5 * TAU + 0.3; L.push([Math.cos(a) * 1.75, 11.0 + R() * 0.25, Math.sin(a) * 1.75, 1.25 + R() * 0.2, 0.5]); }
      for (i = 0; i < 9; i++) { a = i / 9 * TAU + R() * 0.3; var rr = 3.0 + R() * 0.55; L.push([Math.cos(a) * rr, 10.25 + R() * 0.35, Math.sin(a) * rr, 1.0 + R() * 0.25, 0.48]); }
    } else if (lod === 2) { L.push([0, 11.1, 0, 2.2, 0.4]); for (i = 0; i < 6; i++) { a = i / 6 * TAU; L.push([Math.cos(a) * 2.5, 10.45 + R() * 0.3, Math.sin(a) * 2.5, 1.6, 0.42]); } }
    else { L.push([0.2, 11.0, 0, 2.3, 0.4]); for (i = 0; i < 4; i++) { a = i / 4 * TAU + 0.4; L.push([Math.cos(a) * 2.2, 10.5, Math.sin(a) * 2.2, 1.9, 0.4]); } }
    limbs(g, lod, R, L, tp, 7.2, 9.5, 0.13, { c: BARK.pine, tile: 1.2, bow: 0.35, twigs: 2, max: 7 });
    crown(g, lod, R, L, { cell: 'pine', lo: [0.5, 0.52, 0.5], hi: [1.45, 1.4, 1.2], y0: 9.8, y1: 12.0, c: [0, 7.4, 0], up: 0.12, tilt: 1.2, floor: 9.72, own: 0.25, size: 1.08, dens: 0.95, gloss: 0.2 });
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
    var tiers = [[11, 2.7, 2.9, 1.3, 0.46, [0.85, 1.05, 0.7], [1.3, 1.4, 0.9]], [18, 3.9, 1.9, 2.7, 0.6, [0.7, 0.8, 0.6], [1.2, 1.25, 0.85]], [17, 4.0, 0.45, 3.1, 0.6, [0.6, 0.62, 0.45], [1.0, 0.98, 0.6]]], k = [1, 0.8, 0.6, 0.42][lod];
    tiers.forEach(function (q2, ti) { var n = Math.round(q2[0] * k); for (var f = 0; f < n; f++) { var m = 0.85 + R() * 0.3; frond((f + ti * 0.33 + (R() - 0.5) * 0.5) / n * TAU, q2[1] * (0.88 + R() * 0.24), q2[2] * (0.85 + R() * 0.3), q2[3] * (0.85 + R() * 0.3), q2[4] * (1 + lod * 0.08), q2[5].map(function (v) { return v * m; }), q2[6].map(function (v) { return v * m; }), 0.62); } });
    if (lod < 2) {
      for (i = 0; i < 7; i++) frond(i / 7 * TAU + R() * 0.5, 1.5 + R() * 0.5, -1.5, 1.6 + R() * 0.6, 0.42, [2.6, 1.5, 0.95], [2.9, 1.7, 1.1], 0.5);   // dead leaves hanging under the crown
      for (i = 0; i < 4; i++) { var a = i * 1.7 + 0.5, ca = Math.cos(a), sa = Math.sin(a), e = [ca * 1.1, H - 0.55, sa * 1.1]; wood(g, [[ca * 0.2, H + 0.1, sa * 0.2], [ca * 0.8, H + 0.15, sa * 0.8], e], 0.03, 0.02, { rad: 4, tub: 3, c: [0.5, 0.24, 0.05], ground: false }); for (var b = 0; b < (lod ? 5 : 14); b++) ball(g, e[0] + (R() - 0.5) * 0.35, e[1] - 0.1 - R() * 0.5, e[2] + (R() - 0.5) * 0.35, 0.055, 0.07, [0.58, 0.25, 0.04], -1, 0.3); }   // dates
    }
    return g.done(function (x, y, z) { var r = Math.sqrt(x * x + z * z); return 0.0016 * y * Math.sqrt(y) + 0.02 * Math.max(0, r - 0.4); }, 0.12);
  };
  // Lemon, 3.2 m: a short trunk, a round dense crown, fruit hanging at its skin
  MODEL.lemon = function (lod) {
    var g = new Geo(), R = rng('lemon'), i, tp = function (y) { return [0.04 * Math.sin(y * 3), y, 0.03 * Math.sin(y * 2 + 1)]; };
    var L = lod < 2 ? [[0, 2.35, 0, 0.86, 0.92], [0.66, 2.0, 0.22, 0.68], [-0.58, 2.08, -0.38, 0.7], [0.12, 1.92, -0.7, 0.64], [-0.24, 1.86, 0.68, 0.68], [0.16, 2.8, 0.1, 0.6]] : lod === 2 ? [[0, 2.1, 0, 1.15, 0.88], [0.15, 2.65, 0, 0.75]] : [[0, 2.2, 0, 1.28, 0.9]];
    wood(g, [[0, -0.2, 0], tp(0.35), tp(0.7), tp(1.1)], 0.11, 0.08, { rad: [8, 6, 4, 3][lod], tub: [6, 3, 1, 1][lod], flare: lod ? 0 : 0.5, fh: 0.16, knob: lod ? 0 : 0.12, c: BARK.lemon, tile: 0.8 });
    limbs(g, lod, R, L, tp, 0.8, 1.1, 0.05, { c: BARK.lemon, tile: 0.7 });
    crown(g, lod, R, L, { cell: 'lemon', lo: [0.55, 0.58, 0.55], hi: [1.35, 1.3, 1.15], y0: 1.1, y1: 3.1, c: [0, 1.95, 0], gloss: 0.9, size: 1.05 });
    var nf = [30, 20, 9, 0][lod];
    for (i = 0; i < nf; i++) { var l = L[i % L.length], a = R() * TAU, b = -0.75 + R() * 1.15, r = l[3] * (0.9 + R() * 0.12), s = (lod === 2 ? 0.062 : 0.038) * (0.85 + R() * 0.3); ball(g, l[0] + Math.cos(a) * Math.cos(b) * r, l[1] + Math.sin(b) * r * (l[4] || 1) - 0.05, l[2] + Math.sin(a) * Math.cos(b) * r, s, s * 1.32, R() < 0.15 ? [0.42, 0.46, 0.05] : [0.78, 0.50, 0.025], lod ? -1 : 0, 0.7); }
    return g.done();
  };
  // Olive, 3.9 m: a gnarled grey trunk, limbs you can see between separate silvery clouds of leaf
  MODEL.olive = function (lod) {
    var g = new Geo(), R = rng('olive'), pts = [[0, -0.25, 0], [0.12, 0.45, 0.05], [-0.05, 0.95, 0.12], [0.1, 1.5, 0.05]], tp = function (y) { var t = clamp(y / 1.5, 0, 1) * 2, i = Math.min(1, Math.floor(t)); return lerp3(pts[i + 1], pts[Math.min(3, i + 2)], t - i); };
    var L = lod < 2 ? [[0.05, 2.95, 0, 0.84, 0.8], [1.0, 2.5, 0.28, 0.74, 0.74], [-0.95, 2.62, -0.32, 0.78, 0.74], [0.22, 2.45, -1.0, 0.7, 0.74], [-0.16, 2.4, 1.0, 0.72, 0.74], [0.45, 3.4, 0.35, 0.6, 0.8], [-0.55, 3.28, 0.45, 0.56, 0.8]] : lod === 2 ? [[0, 2.75, 0, 1.2, 0.72], [0.75, 2.55, 0.3, 0.85, 0.7], [-0.7, 2.7, -0.4, 0.85, 0.7]] : [[0, 2.7, 0, 1.45, 0.72]];
    wood(g, pts, 0.25, 0.17, { rad: [11, 7, 5, 3][lod], tub: [11, 5, 2, 1][lod], flare: lod < 2 ? 0.7 : 0, fh: 0.3, knob: lod ? 0.12 : 0.36, c: BARK.olive, tile: 0.9 });
    limbs(g, lod, R, L, tp, 1.1, 1.5, 0.085, { c: BARK.olive, tile: 0.7, knob: 0.2, max: 5 });
    crown(g, lod, R, L, { cell: 'olive', lo: [0.55, 0.58, 0.6], hi: [1.35, 1.32, 1.3], y0: 1.8, y1: 3.9, c: [0, 2.4, 0], hs: 0.86, dens: 0.92, gloss: 0.4, own: 0.35 });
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
  // shrubs of the macchia, about 2 m across: a few lumps of leaf on the ground
  function shrub(name, o) {
    MODEL[name] = function (lod) {
      var g = new Geo(), R = rng(name), h = o.h || 1, L = [[0, 0.62, 0, 0.62, 0.9], [0.56, 0.42, 0.2, 0.5, 0.85], [-0.5, 0.46, -0.26, 0.52, 0.85], [0.1, 0.4, -0.56, 0.47, 0.85], [-0.16, 0.42, 0.56, 0.47, 0.85], [0.3, 0.86, -0.1, 0.38, 0.9]], Q = lod < 2 ? L : lod === 2 ? [[0, 0.5, 0, 0.8, 0.75], [0.3, 0.7, 0.2, 0.5, 0.8]] : [[0, 0.5, 0, 0.92, 0.72]], i;
      Q = Q.map(function (l) { return [l[0], l[1] * h, l[2], l[3], (l[4] || 1) * Math.pow(h, 0.7)]; });
      if (lod === 0) for (i = 0; i < 7; i++) { var a = R() * TAU, d = 0.35 + R() * 0.35; wood(g, [[Math.cos(a) * 0.08, -0.1, Math.sin(a) * 0.08], [Math.cos(a) * d * 0.5, 0.3 * h, Math.sin(a) * d * 0.5], [Math.cos(a) * d, 0.65 * h, Math.sin(a) * d]], 0.022, 0.008, { rad: 4, tub: 2, c: BARK.lemon, tile: 0.5 }); }
      crown(g, lod, R, Q, { cell: o.cell, lo: o.lo || [0.5, 0.52, 0.5], hi: o.hi || [1.35, 1.32, 1.2], y0: 0, y1: 1.2 * h, c: [0, 0.15, 0], size: o.size || 1.15, dens: o.dens || 1, floor: 0.03, gloss: o.gloss, fleck: o.fleck ? [o.fleck[0], o.fleck[1], 'umbel', 0.6, lod < 2 ? o.fleck[2] : 0] : null, up: o.up, own: 0.3, tall: o.tall, upr: o.upr });
      return g.done();
    };
  }
  shrub('lentisk', { cell: 'lentisk', gloss: 0.6 });
  shrub('arbutus', { cell: 'broad', h: 1.45, lo: [0.42, 0.46, 0.48], hi: [1.05, 1.08, 1.1], gloss: 0.8 });
  shrub('rosemary', { cell: 'rosemary', h: 0.72, up: 0.25, gloss: 0.15 });
  shrub('oleander', { cell: 'olive', h: 1.9, lo: [0.34, 0.5, 0.26], hi: [0.85, 1.15, 0.6], gloss: 0.6, up: 0.15, fleck: [[1.15, 0.38, 0.62], 0.5, 0.21] });
  shrub('cistus', { cell: 'rosemary', h: 0.6, lo: [0.6, 0.62, 0.4], hi: [1.25, 1.3, 0.8], fleck: [[1.05, 0.98, 0.98], 0.34, 0.15] });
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
    crown(g, Math.max(1, lod), R, lod < 2 ? [[0, 0.13, 0, 0.27, 0.7], [0.24, 0.1, 0.12, 0.2, 0.7], [-0.2, 0.1, -0.16, 0.2, 0.7]] : [[0, 0.12, 0, 0.34, 0.6]], { cell: 'rosemary', lo: [0.5, 0.6, 0.35], hi: [1.0, 1.15, 0.6], y0: 0, y1: 0.35, c: [0, -0.1, 0], floor: 0.02, size: 1.2, hs: lod > 1 ? 1 : 0.7, fleck: [[1.3, 1.3, 1.3], 0.9, 'umbel', 0.6, lod < 2 ? 0.075 : 0.14] });
    return g.done(function (x, y) { return 0.03 * y; });
  };

  // ------------------------------------------------------------------ garden plants
  function potted(name, cell, fl, o) {
    MODEL[name] = function (lod) {   // stands in a pot: its foot at y 0, about 0.9 m across
      var g = new Geo(), R = rng(name), L = lod < 2 ? [[0, 0.3, 0, 0.32, 0.85], [0.2, 0.22, 0.1, 0.25], [-0.18, 0.24, -0.1, 0.25], [0.03, 0.2, -0.2, 0.23], [-0.05, 0.2, 0.22, 0.23]] : [[0, 0.26, 0, 0.42, 0.8]];
      crown(g, lod, R, L, { cell: cell, lo: [0.5, 0.52, 0.5], hi: [1.25, 1.25, 1.15], y0: 0, y1: 0.65, c: [0, 0.05, 0], size: 1.12, gloss: 0.3, fleck: fl && [fl, lod < 2 ? 0.5 : 0.35, 'umbel', 0.6, lod < 2 ? 0.095 : 0.17] });
      return g.done(function (x, y) { return 0.01 * y; });
    };
  }
  potted('gerRed', 'geranium', [0.72, 0.045, 0.035]); potted('gerPink', 'geranium', [0.95, 0.2, 0.36]);
  MODEL.potIvy = function (lod) {   // trailing ivy, spilling over the rim
    var g = new Geo(), R = rng('potIvy');
    crown(g, lod, R, lod < 2 ? [[0, 0.16, 0, 0.32, 0.75], [0.26, 0.02, 0.1, 0.2, 1.3], [-0.22, 0.0, 0.16, 0.2, 1.4], [0.02, -0.02, -0.27, 0.2, 1.3]] : [[0, 0.1, 0, 0.42, 0.85]], { cell: 'ivy', lo: [0.55, 0.55, 0.5], hi: [1.3, 1.3, 1.15], y0: -0.3, y1: 0.45, c: [0, 0, 0], size: 1.15, gloss: 0.8 });
    return g.done(function () { return 0; });
  };
  MODEL.postvine = function (lod) {   // a vine up a post: a metre high, stretched to the post's height
    var g = new Geo(), R = rng('postvine');
    cards(g, { R: R, n: [34, 16, 8, 4][lod], x: 0, y: 0.5, z: 0, rx: 0.2, ry: 0.56, rz: 0.2, s: [0.11, 0.15, 0.2, 0.26][lod], sy: [0.05, 0.065, 0.09, 0.12][lod], cell: 'broad', lo: [0.5, 0.52, 0.48], hi: [1.15, 1.15, 1.0], y0: 0, y1: 1, c: [0, 0.5, 0], r0: 0.6, r1: 1.1, tilt: 1, own: 1, floor: 0.02 });
    return g.done(function () { return 0; });
  };
  MODEL.topiary = function (lod) {   // a clipped ball on a stem
    var g = new Geo(), R = rng('topiary');
    wood(g, [[0, -0.05, 0], [0.01, 0.35, 0.01], [0, 0.75, 0]], 0.03, 0.025, { rad: 5, tub: 2, c: BARK.lemon, tile: 0.4 });
    crown(g, lod, R, [[0, 1.0, 0, 0.4, 1]], { cell: 'lentisk', lo: [0.5, 0.54, 0.5], hi: [1.3, 1.3, 1.15], y0: 0.6, y1: 1.4, c: [0, 1.0, 0], size: 0.95, dens: 1.35, gloss: 0.6 });
    crown(g, Math.max(1, lod), R, [[0, 0.03, 0, 0.24, 0.5]], { cell: 'ivy', lo: [0.6, 0.6, 0.5], hi: [1.1, 1.1, 1.0], y0: 0, y1: 0.2, c: [0, 0, 0] });
    return g.done(function (x, y) { return 0.004 * y; });
  };

  // ------------------------------------------------------------------ patches: a metre of leaves on a wall, hedge or roof
  function patch(name, layers) {
    MODEL[name] = function (lod) { var g = new Geo(), R = rng(name); layers(g, R, lod); return g.done(function () { return 0; }); };
  }
  var PN = [16, 9, 4, 2], PS = [0.2, 0.27, 0.42, 0.6];
  patch('ivy', function (g, R, l) { sheet(g, R, { cell: 'ivy', n: PN[l], s: PS[l], deep: 0.16, tilt: 0.6, upr: 1.2, lo: [0.5, 0.52, 0.5], hi: [1.3, 1.28, 1.15], gloss: 0.9 }); });
  patch('boug', function (g, R, l) { sheet(g, R, { cell: 'broad', n: Math.max(1, Math.round(PN[l] * 0.75)), s: PS[l] * 1.1, deep: 0.22, tilt: 0.9, lo: [0.45, 0.46, 0.45], hi: [1.1, 1.1, 1.0] }); sheet(g, R, { cell: 'boug', n: Math.max(1, Math.round(PN[l] * 0.7)), s: PS[l] * 0.92, deep: 0.36, tilt: 1.0, lo: [0.36, 0.7, 0.3], hi: [0.78, 1.5, 0.62], gloss: 0.1 }); });
  patch('hedge', function (g, R, l) { sheet(g, R, { cell: 'lentisk', n: Math.round(PN[l] * 1.5), s: PS[l] * 0.95, deep: 0.16, tilt: 0.8, lo: [0.55, 0.58, 0.55], hi: [1.35, 1.32, 1.2], gloss: 0.6 }); });
  // the roof of a pergola: vine leaves lying on it (+z is up), some hanging through; lemon has the fruit under it
  function roof(name, cell, fruit) {
    patch(name, function (g, R, l) {
      sheet(g, R, { cell: cell, n: PN[l], s: PS[l] * 1.12, deep: 0.26, tilt: 0.9, lo: [0.5, 0.52, 0.5], hi: [1.25, 1.22, 1.1], gloss: 0.7, w: 1.15, h: 1.15 });
      if (l < 2) for (var i = 0; i < (l ? 3 : 7); i++) { var a = R() * TAU, x = (R() - 0.5) * 0.9, y = (R() - 0.5) * 0.9, s = 0.2, q = rect(cell), du = (q[2] - q[0]) / 2, dv = (q[3] - q[1]) / 2; card(g, x, y, -0.12, Math.cos(a), Math.sin(a), 0, 0, 0, 1, Math.sin(a), -Math.cos(a), 0, s, s, 0, 1, 0, Math.sin(a) * 0.4, -Math.cos(a) * 0.4, -0.5, [0.7, 0.72, 0.6], 1, q[0] + du, q[1] + dv, du, dv, 0.4); }
      if (fruit) for (i = 0; i < [5, 4, 3, 0][l]; i++) { var s2 = l === 2 ? 0.055 : 0.038; ball(g, (R() - 0.5) * 0.95, (R() - 0.5) * 0.95, -0.12 - R() * 0.16, s2, s2, [0.78, 0.50, 0.025], l ? -1 : 0, 0.7); }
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
    low: { tree: [0, 26, 80, 420], bush: [0, 13, 42, 150], ground: [0, 9, 20, 30], pot: [0, 9, 30, 70], patch: [0, 13, 42, 200], face: [0, 12, 55, 800], stone: [0, 6, 24, 220] },
    medium: { tree: [24, 62, 170, 650], bush: [13, 34, 85, 270], ground: [8, 20, 42, 62], pot: [9, 22, 55, 130], patch: [12, 30, 80, 340], face: [15, 44, 130, 1300], stone: [8, 24, 70, 480] },
    high: { tree: [38, 110, 270, 900], bush: [22, 58, 140, 400], ground: [13, 32, 68, 100], pot: [14, 36, 90, 190], patch: [20, 50, 130, 480], face: [26, 76, 210, 1900], stone: [13, 38, 110, 700] }
  };

  // ------------------------------------------------------------------ the material: one for every plant
  // Cheap diffuse shading (three's Lambert) with what leaves need on top: the pictures' own normals, a waxy glint, the sun
  // coming through from behind, coverage kept up as the pictures shrink, wind, and a dissolve for whatever hangs right in
  // front of the camera or between it and the player (uFoc: where the player is, seen from the camera)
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
  F.focU = { value: new T.Vector4(0, 0, -3, 0) };
  function material() {
    var low = RP.R.qname === 'low', S = RP.Scans, uA = { value: texA }, uN = { value: texN };
    var m = F.mat = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.4 });
    if (RP.R.q.msaa) m.alphaToCoverage = true;
    var mb = S.L[S.id.bark], mp = S.L[S.id.palmbark], v3 = function (l) { return 'vec3(' + l.slice(2, 5).map(function (x) { return x.toFixed(4); }).join(', ') + ')'; };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uWind = RP.windU; sh.uniforms.tLeaf = uA; sh.uniforms.tLeafN = uN; sh.uniforms.uSA = S.uSA; sh.uniforms.uSB = S.uSB; sh.uniforms.uFoc = F.focU;
      sh.vertexShader = WIND + '\nvarying vec3 vPcol; varying vec2 vPuv; varying vec3 vFx;\n' + sh.vertexShader.replace('#include <begin_vertex>', BODY + '\nvPcol = aCol.rgb * aCol.rgb * 2.0;');
      sh.fragmentShader = [
        'varying vec3 vPcol; varying vec2 vPuv; varying vec3 vFx; uniform sampler2D tLeaf; uniform vec4 uFoc;', low ? '' : '#define PLANT_N\nuniform sampler2D tLeafN;', S.glsl(),
        'vec3 pBump(vec3 N, vec2 t, vec2 uv, vec3 P) {',
        '  vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, N), q0p = cross(N, q0);',
        '  vec3 A = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max(dot(A, A), dot(B, B)); float k = d == 0.0 ? 0.0 : inversesqrt(d);',
        '  return normalize(A * (t.x * k) + B * (t.y * k) + N * sqrt(max(0.15, 1.0 - dot(t, t)))); }'
      ].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'float pK = floor(vFx.x + 0.5); vec2 pT = vec2(0.0); vec2 pX = dFdx(vPuv), pY = dFdy(vPuv);',
          'if (pK < 1.5) {',
          '  vec4 lf = textureGrad(tLeaf, vPuv, pX, pY);',
          '  if (pK < 0.5) { vec2 d = pX * ' + (low ? '1024.0' : '2048.0') + ', e = pY * ' + (low ? '1024.0' : '2048.0') + '; float mp = max(0.0, 0.5 * log2(max(dot(d, d), dot(e, e)))); diffuseColor.a = lf.a * (1.0 + vFx.z * mp);',
          // blossom: as the picture shrinks, single flowers become single dots instead of a white patch
          '    if (vFx.z < 0.1) { vec2 ce = floor(vPuv * ' + (low ? '1024.0' : '2048.0') + ' * exp2(-ceil(mp))); diffuseColor.a = step(mix(0.4, 0.1 + 0.8 * fract(52.9829189 * fract(dot(ce, vec2(0.06711056, 0.00583715)))), min(1.0, mp * 0.5)), lf.a); } }',
          '  diffuseColor.rgb *= lf.rgb * vPcol;',
          '  #ifdef PLANT_N', '  pT = (textureGrad(tLeafN, vPuv, pX, pY).xy * 2.0 - 1.0) * 0.8;', '  #endif',
          '} else if (pK < 3.5) {',
          '  vec3 bu = vec3(vPuv, pK < 2.5 ? SCAN_bark : SCAN_palmbark); vec4 bk = textureGrad(uSA, bu, pX, pY);',
          '  diffuseColor.rgb *= vPcol * bk.rgb / (pK < 2.5 ? ' + v3(mb) + ' : ' + v3(mp) + ');',
          '  #ifdef PLANT_N', '  pT = (textureGrad(uSB, bu, pX, pY).xy * 2.0 - 1.0) * (pK < 2.5 ? 1.5 : 4.0); pT *= min(1.0, 0.9 / max(length(pT), 1e-3));', '  #endif',
          '} else diffuseColor.rgb *= vPcol;',
          // the dissolve near the camera and across the line to the player
          'if (pK < 1.5) { vec3 fp = -vViewPosition; float fd = length(fp), ft = dot(fp, uFoc.xyz) / max(dot(uFoc.xyz, uFoc.xyz), 1e-3), fk = smoothstep(0.9, 2.4, fd);',
          '  if (ft < 0.9) fk = min(fk, mix(1.0, smoothstep(0.35, 0.95, length(fp - uFoc.xyz * clamp(ft, 0.0, 1.0))), uFoc.w));',
          '  if (fk < 1.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > fk - 0.001) discard; }'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', [
          'normal = normalize(vNormal);',   // a leaf is lit the same from both sides
          '#ifdef PLANT_N', 'if (pK < 3.5) normal = pBump(normal, pT, vPuv, -vViewPosition);', '#endif'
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
    m.customProgramCacheKey = function () { return 'plant2' + (low ? 'L' : ''); };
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
  F.plant = function (kind, x, y, z, yaw, s, sy, tint) {
    var l = list(kind); s = s || 1; l.r.push(x, y, z, Math.cos(yaw) * s, Math.sin(yaw) * s, s * (sy || 1)); l.k.push(s);
    if (tint) l.c.push(tint[0], tint[1], tint[2]); else l.c.push(1, 1, 1);
  };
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
      var g = { kind: kind, n: n, r: new Float32Array(n * 6), c: new Float32Array(n * 3), k: new Float32Array(n), m: l.m ? new Float32Array(n * 9) : null, lod: new Int8Array(n).fill(-1), T: dist[K[0]], rad: K[1], cy: K[2], mesh: [], cnt: [0, 0, 0, 0], sh: null, scnt: 0, far: 0 }, gi = G.length, last = -1, cell = null;
      for (i = 0; i < n; i++) {
        var o = order[i]; for (j = 0; j < 6; j++) g.r[i * 6 + j] = l.r[o * 6 + j]; for (j = 0; j < 3; j++) g.c[i * 3 + j] = l.c[o * 3 + j]; g.k[i] = l.k[o]; if (l.m) for (j = 0; j < 9; j++) g.m[i * 9 + j] = l.m[o * 9 + j];
        if (key[o] !== last) { last = key[o]; cell = map[last]; if (!cell) { cell = map[last] = { x0: Math.floor(l.r[o * 6] / CS) * CS, z0: Math.floor(l.r[o * 6 + 2] / CS) * CS, y0: 1e9, y1: -1e9, rg: [], d: 0 }; cells.push(cell); } cell.rg.push(gi, i, i); }
        cell.rg[cell.rg.length - 1] = i + 1; var y = g.r[i * 6 + 1]; cell.y0 = Math.min(cell.y0, y - 1); cell.y1 = Math.max(cell.y1, y + (g.cy + g.rad) * g.k[i]);
        g.far = Math.max(g.far, g.T[3] * g.k[i]);
      }
      G.push(g);
      for (j = 0; j < 4; j++) { if (j === 0 && g.T[0] === 0) { g.mesh.push(null); continue; } g.mesh.push(instanced(MODEL[kind](j), false, K[4] && K[4]())); }
      if (shadow && K[3] >= 0) { g.sh = instanced(g.mesh[K[3]].geometry, true, K[4] && K[4]()); g.sh.castShadow = true; }
      if (R.q.wide && /tree|bush|face|stone/.test(K[0])) { g.wd = instanced(g.mesh[3].geometry, true, K[4] && K[4]()); g.wd.castShadow = true; g.wd.layers.set(1); }   // the sun's wide map
    });
    cells.forEach(function (c) { c.r = Math.sqrt(CS * CS / 2 + (c.y1 - c.y0) * (c.y1 - c.y0) / 4) + 2; c.cx = c.x0 + CS / 2; c.cy = (c.y0 + c.y1) / 2; c.cz = c.z0 + CS / 2; });
    Q = {}; ready = true; S.x = 1e9;
  };
  function nothing(r, s, c, g, m) { this._n = this.count; this.count = 0; }
  function again() { this.count = this._n; }
  function instanced(geo, shadowOnly, mat) {
    var m = new T.InstancedMesh(geo, mat || F.mat, 32); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(32 * 3), 3); m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = !shadowOnly && (RP.R.q.shadow > 0 || !!RP.R.q.wide); m.count = 0; m.visible = false; m.userData.cap = 32; if (mat) m.renderOrder = -1; else m.customDepthMaterial = F.depth;   // (rocks hide much of the ground behind them: drawn first)
    if (shadowOnly) { m.onBeforeRender = nothing; m.onAfterRender = again; }   // drawn into the shadow map only
    RP.R.scene.add(m); return m;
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
    if (P && P.pos && RP.G.mission) { _fo.set(P.pos.x, P.pos.y + 1.25, P.pos.z).applyMatrix4(cam.matrixWorldInverse); f.set(_fo.x, _fo.y, _fo.z, _fo.z < -0.6 && _fo.z > -9 ? 1 : 0); } else f.w = 0;
    cam.getWorldDirection(_fw);
    var cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, dx = cx - S.x, dy = cy - S.y, dz = cz - S.z;
    if (dx * dx + dy * dy + dz * dz < 1.44 && _fw.dot(S.f) > 0.9976 && Math.abs(cam.fov - S.fov) < 3 && cam.aspect === S.asp && S.sun.equals(R.sunDir)) return;
    S.x = cx; S.y = cy; S.z = cz; S.f.copy(_fw); S.fov = cam.fov; S.asp = cam.aspect; S.sun.copy(R.sunDir);
    // the view, 5 degrees wider all round: the lists stay good while the camera turns that far
    _pm.copy(cam.projectionMatrix); var e = _pm.elements, w5 = 0.0875;
    e[0] = 1 / ((1 / e[0] + w5) / (1 - w5 / e[0])); e[5] = 1 / ((1 / e[5] + w5) / Math.max(0.2, 1 - w5 / e[5]));
    _fr.setFromProjectionMatrix(_pm.multiply(cam.matrixWorldInverse));
    var pl = _fr.planes, i, j, q, c, g, near = [], shadow = R.q.shadow > 0;
    for (i = 0; i < G.length; i++) { g = G[i]; g.cnt[0] = g.cnt[1] = g.cnt[2] = g.cnt[3] = 0; g.scnt = 0; }
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; var ex = Math.max(0, Math.abs(cx - c.cx) - CS / 2), ez = Math.max(0, Math.abs(cz - c.cz) - CS / 2), in6 = true; c.d = Math.sqrt(ex * ex + ez * ez);
      for (j = 0; j < 6; j++) { q = pl[j]; if (q.normal.x * c.cx + q.normal.y * c.cy + q.normal.z * c.cz + q.constant < -c.r) { in6 = false; break; } }
      if (in6) near.push(c);
    }
    near.sort(function (a, b) { return a.d - b.d; });   // nearest first, so what is behind them is skipped cheaply
    pn = 0;
    for (i = 0; i < near.length; i++) {
      c = near[i]; var one = c.d < 70;
      for (var h = 0; h < c.rg.length; h += 3) {
        var gi = c.rg[h], b = c.rg[h + 2]; g = G[gi]; if (c.d > g.far) continue;
        var r = g.r, t = g.T, lod = g.lod, kk = g.k;
        for (j = c.rg[h + 1]; j < b; j++) {
          var px = r[j * 6], py = r[j * 6 + 1] + g.cy * r[j * 6 + 5], pz = r[j * 6 + 2], s = kk[j]; dx = px - cx; dy = py - cy; dz = pz - cz;
          var d = Math.sqrt(dx * dx + dy * dy + dz * dz) / s, L = lod[j];
          // a plant keeps its level until it is clearly past the line, so one on the line does not flicker
          if (L < 0) L = d < t[0] ? 0 : d < t[1] ? 1 : d < t[2] ? 2 : d < t[3] ? 3 : 4; else { while (L > 0 && d < t[L - 1] * 0.94) L--; while (L < 4 && d > t[L] * 1.06) L++; }
          lod[j] = L; if (L > 3) continue;
          if (one) { var rad = g.rad * s, out = false; for (var u = 0; u < 4; u++) { q = pl[u]; if (q.normal.x * px + q.normal.y * py + q.normal.z * pz + q.constant < -rad) { out = true; break; } } if (out) continue; }
          if (pn + 2 > pick.length) { var np = new Int32Array(pick.length * 2); np.set(pick); pick = np; }
          pick[pn++] = j; pick[pn++] = gi * 4 + L; g.cnt[L]++;
        }
      }
    }
    for (i = 0; i < G.length; i++) { g = G[i]; for (j = 0; j < 4; j++) if (g.mesh[j]) { room(g.mesh[j], g.cnt[j]); sent(g.mesh[j], g.cnt[j]); g.cnt[j] = 0; } }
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
  // the sun's wide shadow map moves (R.followSun): list what stands in it. ax, ay: its axes, a, b its middle along them, X, Y half its sides
  F.wideSun = function (ax, ay, a, b, X, Y) {
    if (!ready) return;
    var i, h, j, c, g, r, n = 0; pn = 0;
    for (i = 0; i < G.length; i++) G[i].scnt = 0;
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; if (Math.abs(c.cx * ax.x + c.cz * ax.z - a) > X + c.r || Math.abs(c.cx * ay.x + c.cy * ay.y + c.cz * ay.z - b) > Y + c.r) continue;
      for (h = 0; h < c.rg.length; h += 3) {
        g = G[c.rg[h]]; if (!g.wd) continue; r = g.r;
        for (j = c.rg[h + 1]; j < c.rg[h + 2]; j++) {
          if (g.rad * g.k[j] < 0.8) continue;   // too small to throw a shadow it can show
          if (pn + 2 > pick.length) { var np = new Int32Array(pick.length * 2); np.set(pick); pick = np; }
          pick[pn++] = j; pick[pn++] = c.rg[h]; g.scnt++;
        }
      }
    }
    for (i = 0; i < G.length; i++) { g = G[i]; if (g.wd) { room(g.wd, g.scnt); sent(g.wd, g.scnt); g.scnt = 0; } }
    for (i = 0; i < pn; i += 2) { g = G[pick[i + 1]]; write(g, pick[i], g.wd, g.scnt++); }
    F.wideN = pn / 2;
  };
  F.MODEL = MODEL; F.KIND = KIND;
})();
