/*
 * How the streets are drawn (RP.Pool): every tree, bush, hydrant, lamp and railing, at every level of detail, in a handful of
 * draw calls. (Streets part: trees.js, props.js, fronts.js and park.js all use this; nothing here knows what it draws.)
 *
 * A model is a list of quads. They are cut into chunks of the same size and all their corners lie in one picture on the
 * graphics card; a thing in the street is then a few instances of "chunk number so-and-so, here, turned like this", and
 * everything of one pool is one draw. There are three pools:
 *   leaf   cut-out leaves and bark: soft light, light through the leaves, wind
 *   hard   metal, stone, plastic, painted things: physical light, reflections, signs, lit parts at night
 *   glass  panes, drawn last, blended
 *
 *   var g = new P.Geo(); ... g.v(corner), g.q(a, b, c, d) ...        build a level (see Geo)
 *   P.model('hydrant', { levels: [g0, g1, g2], lines: [8, 25, 70], rad, cy, cast })     lines: metres (at scale 1) at which one
 *                                            level gives way to the next, the last one where it disappears; a level is a Geo or
 *                                            a list of [pool, Geo]; cast: the level that throws its shadow (-1 none)
 *   var set = P.set(tile corner x, z); set.add(model, x, y, z, yaw, s, sy, tint, slot); P.put(key, set); P.drop(key)
 *   P.near(x, z, r, fn(set, i))              every thing round a place; its numbers are set.a[i * P.N + 0..]; after a change: P.dirty()
 *   P.frame(camera)                          once a frame: lists what is in view and which level it shows
 *
 * Two levels overlap for a stretch round each line and dissolve into each other, so nothing jumps. Far trees are pictures of
 * themselves (tools/streets/far.js, P.farPut): one quad each, from sixteen sides, lit by the sun like the real ones.
 */
(function () {
  'use strict';
  var T = THREE, P = RP.Pool = {}, TAU = Math.PI * 2, DIR = 'assets/streets/', VERSION = 7, OFF = typeof document === 'undefined';   // OFF: we are in the worker (grow.js), which has no page and no graphics card
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ------------------------------------------------------------------ pictures: one array, a layer each
  // 0 to 15 leaves (tools/streets/leaves.py), then the surfaces (surf.py), then what props.js prints itself (P.print)
  P.LAYER = { plane: 0, locust: 1, pear: 2, oak: 3, ginkgo: 4, cherry: 5, elm: 6, box: 7, ivy: 8, umbel: 9, grass: 10, straw: 11, fern: 12, yew: 13, herb: 14, blossom: 15,
    bplane: 16, bfurrow: 17, bsmooth: 18, bgrey: 19, paint: 20, film: 21, boards: 22, print: 23, ads: 24, ads2: 25, ads3: 26, ads4: 27, print2: 28, spare: 29, carts: 30, names: 31 };   // ads: eight posters over four layers, a thing's slot says which; names: P.word
  var NL = 31, SURF = 7, CELL = 96;
  P.SCAN = 40;   // layer 40 + n: surface n of RP.Scans (concrete, setts, dirt ...); hard pool only
  P.MEAN = [];   // the average colour of each surface, by which it is divided
  [[0.42, 0.4013, 0.2999], [0.3261, 0.2956, 0.2383], [0.42, 0.3373, 0.2774], [0.42, 0.3203, 0.2458], [0.42, 0.42, 0.42], [0.42, 0.42, 0.42], [0.42, 0.4038, 0.3837]].forEach(function (m, i) { P.MEAN[16 + i] = m; });
  P.uA = { value: null }; P.uB = { value: null }; P.sizeU = { value: 256 };   // (sizeU: how wide a layer is just now)
  function make(N, fmt, srgb) {
    var t = new T.DataArrayTexture(null, N, N, NL); t.format = fmt; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = Math.min(4, RP.R.aniso || 1); if (srgb) t.encoding = T.sRGBEncoding; t.unpackAlignment = 1; t.source.dataReady = false; t.needsUpdate = true; RP.R.renderer.initTexture(t); return t;
  }
  function withTex(t, fn) { var r = RP.R.renderer, gl = r.getContext(); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); fn(gl); r.state.unbindTexture(); }
  function put(t, layer, N, px, two) { withTex(t, function (gl) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, N, N, 1, two ? gl.RG : gl.RGBA, gl.UNSIGNED_BYTE, px); }); }
  function mips(t) { if (!t.isCompressedTexture) withTex(t, function (gl) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); }
  function canvas(n) { if (OFF) return new OffscreenCanvas(n, n); var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function picture(u) {
    u += '?v=' + VERSION; if (OFF) return fetch(P.base + DIR + u).then(function (q) { if (!q.ok) throw new Error(u); return q.blob(); }).then(function (b) { return createImageBitmap(b); });
    return RP.picture(DIR + u);
  }
  var cv, cx, PN;
  function size(low, first) { var n = low || first ? 256 : 512; P.low = low; if (cx && n === PN) return; PN = P.size = n; cv = canvas(PN); cx = cv.getContext('2d', { willReadFrequently: true }); }
  function cellOf(im, x, y, n) { cx.setTransform(1, 0, 0, -1, 0, PN); cx.clearRect(0, 0, PN, PN); cx.drawImage(im, x, y, n, n, 0, 0, PN, PN); return cx.getImageData(0, 0, PN, PN).data; }   // (upside down: v runs up)
  // The picture files, taken apart: out('A', layer, pixels) for colour, out('B', layer, pixels) for relief, and the far trees'
  // out('far', { w, h, c: [level, ...], n: [level, ...] }). Runs in the worker; in the page only where a worker can't
  // first: the small files, so that there is something to see at the title; the full ones come later (P.rest)
  P.pictures = function (low, out, first) {
    size(low, first); var N = PN, full = low; low = low || first; var F = low ? 256 : 512;   // F: a cell in the file
    return Promise.all([full && !first ? null : picture(low ? 'leaves.low.webp' : 'leaves.2048.webp').then(function (I) {
      var W = F * 4, i, k, px, rg, col;
      for (i = 0; i < 16; i++) {
        var x = i % 4 * F, y = Math.floor(i / 4) * F, cut = cellOf(I, x, y, F); px = new Uint8Array(N * N * 4);
        if (!low) { col = cellOf(I, x, y + W, F); rg = new Uint8Array(N * N * 2); for (k = 0; k < N * N; k++) { rg[k * 2] = col[k * 4]; rg[k * 2 + 1] = col[k * 4 + 1]; } out('B', i, rg); }
        col = cellOf(I, x, y + W * (low ? 1 : 2), F); for (k = 0; k < N * N; k++) { px[k * 4] = col[k * 4]; px[k * 4 + 1] = col[k * 4 + 1]; px[k * 4 + 2] = col[k * 4 + 2]; px[k * 4 + 3] = cut[k * 4]; } out('A', i, px);
      }
    }), full && !first ? null : picture(low ? 'surf.low.webp' : 'surf.512.webp').then(function (I) {
      for (var i = 0; i < SURF; i++) {
        out('A', 16 + i, new Uint8Array(cellOf(I, i * F, 0, F).buffer)); if (low) continue;
        var col = cellOf(I, i * F, F, F), rg = new Uint8Array(N * N * 2); for (var k = 0; k < N * N; k++) { rg[k * 2] = col[k * 4]; rg[k * 2 + 1] = col[k * 4 + 1]; } out('B', 16 + i, rg);
      }
    }), P.noFar ? null : picture(first ? 'far.low.webp' : 'far.webp').then(function (I) { out('far', 0, farPics(I, first ? CELL / 2 : CELL)); })]);
  };
  // far.webp: colour, direction and cut-out one above the other. Smaller pictures are made cell by cell, each with as much leaf left
  // as the full one has (a plain average would let a tree thin out, or fill in, with distance)
  function farPics(I, C) {
    var w = I.width, h = I.height / 3, c0 = canvas(w); c0.height = I.height; var x0 = c0.getContext('2d', { willReadFrequently: true }); x0.drawImage(I, 0, 0); var d = x0.getImageData(0, 0, w, h * 3).data, n = w * h, i, c = [new Uint8Array(n * 4)], nn = [new Uint8Array(d.buffer.slice(n * 4, n * 8))], m = n * 8;
    c[0].set(d.subarray(0, n * 4)); for (i = 0; i < n; i++) c[0][i * 4 + 3] = d[m + i * 4];
    var cell = C, W = w, H = h, cover = [], CUT = 102;
    for (var l = 0; C >= 3; l++, C /= 2, W /= 2, H /= 2) {
      if (l) { c.push(half(c[l - 1], W * 2, H * 2, true)); nn.push(half(nn[l - 1], W * 2, H * 2)); }
      for (var gy = 0, q = 0; gy < H; gy += C) for (var gx = 0; gx < W; gx += C, q++) {
        var a = c[l], hist = new Uint32Array(256), x, y; for (y = 0; y < C; y++) for (x = 0; x < C; x++) hist[a[((gy + y) * W + gx + x) * 4 + 3]]++;
        if (!l) { var s = 0; for (i = CUT; i < 256; i++) s += hist[i]; cover[q] = s / (C * C); continue; }
        var need = cover[q] * C * C, t = 255, sum = hist[255]; while (t > 1 && sum < need) sum += hist[--t]; var k = Math.min(3, CUT / t); if (Math.abs(k - 1) > 0.01) for (y = 0; y < C; y++) for (x = 0; x < C; x++) { i = ((gy + y) * W + gx + x) * 4 + 3; a[i] = Math.min(255, a[i] * k + 0.5); }
      }
    }
    return { w: w, h: h, cell: cell, c: c, n: nn };
  }
  function half(a, w, h, cut) {   // (colours weigh as much as there is leaf in them)
    var W = w / 2, H = h / 2, o = new Uint8Array(W * H * 4);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var s = [0, 0, 0], t = 0, al = 0, e = (y * W + x) * 4; for (var k = 0; k < 4; k++) { var i = ((y * 2 + (k >> 1)) * w + x * 2 + (k & 1)) * 4, v = cut ? a[i + 3] + 1 : 1; s[0] += a[i] * v; s[1] += a[i + 1] * v; s[2] += a[i + 2] * v; t += v; al += a[i + 3]; } o[e] = s[0] / t + 0.5; o[e + 1] = s[1] / t + 0.5; o[e + 2] = s[2] / t + 0.5; o[e + 3] = cut ? al / 4 + 0.5 : 255; }
    return o;
  }
  // The start: pictures and trees come from the worker, a piece at a time, while the page does other things
  P.load = function () {   // (small pictures first, 256 x 256 each and no relief, in arrays that P.rest replaces)
    var low = RP.R.qname === 'low'; size(low, true); P.uA.value = make(PN, T.RGBAFormat, true);
    if (!low) { P.uB.value = make(4, T.RGFormat, false); var rg = new Uint8Array(32).fill(128); for (var i = 0; i < NL; i++) put(P.uB.value, i, 4, rg, true); }
    function out(k, i, px) { if (k === 'far') P.farPx = px; else put(k === 'A' ? P.uA.value : P.uB.value, i, PN, px, k === 'B'); }
    RP.sys.later('street pictures', P.rest, 3);
    return fetchAll(low, true, out).then(function (g) { if (!low) mips(P.uB.value); return g; });
  };
  function fetchAll(low, first, out) {
    return new Promise(function (ok, no) {
      var w = null, grown = null; function here(e) { if (w) w.terminate(); w = null; console.warn('Streets: no worker (' + (e && e.message || e) + '), done in the page'); P.pictures(low, out, first).then(function () { ok(null); }, no); }
      try { if (P.noWorker) throw 'switched off'; w = new Worker('js/city/grow.js?v=' + VERSION); } catch (e) { here(e); return; }
      w.onerror = function (e) { if (w) here(e); };
      w.onmessage = function (e) { if (!w) return; var d = e.data; if (d.bad) return here(d.bad); if (d.models) grown = d.models; else if (d.done) { w.terminate(); w = null; if (first) P.helped = true; ok(grown); } else out(d.k, d.i, d.px); };
      w.postMessage({ q: RP.R.qname, noFar: !!P.noFar, first: first });
    });
  }
  // after the title: the full pictures, in arrays of their own, packed where the card can read it (squeeze.js: 20 MB there instead of 60). When every layer is in, they take
  // the first ones' places. A layer every other frame or so once the game runs
  P.rest = function () {
    var low = P.low, l = [], A = null, B = null, a, b, o = { repeat: true, aniso: Math.min(4, RP.R.aniso || 1) }, had = {};
    function far(px) { P.farPx = px; if (farMesh) farTex(); }
    if (low) return fetchAll(low, false, function (k, i, px) { far(px); }).then(function () { P.full = true; });
    size(low); busy = true; A = RP.Squeeze && RP.Squeeze.array(PN, PN, NL, 'a', o); if (A) B = RP.Squeeze.array(PN, PN, NL, 'n', o); a = A ? A.tex : make(PN, T.RGBAFormat, true); b = B ? B.tex : make(PN, T.RGFormat, false);
    return fetchAll(low, false, function (k, i, px) { if (k === 'far') return far(px); if (k === 'B') had[i] = 1; l.push([k, i, px]); }).then(function () {
      for (var i = 0; i < NL; i++) if (!had[i]) l.push(['B', i, null]); Object.keys(prints).forEach(function (n) { l.push(['A', P.LAYER[n], prints[n]]); });
      return new Promise(function (ok, no) {
        (function one() {
          var q = l.shift(), px, w; if (!q) { if (!A) { mips(a); mips(b); } var x = P.uA.value, y = P.uB.value; P.uA.value = a; P.uB.value = b; P.sizeU.value = PN; x.dispose(); y.dispose(); P.sheet = A; busy = false; P.full = true; for (var n in fresh) { P.print(n, prints[n]); } fresh = {}; P.printed(); return ok(); }
          px = q[2] || new Uint8Array(PN * PN * 2).fill(128); if (typeof px === 'function') px = print(px); if (A) w = (q[0] === 'A' ? A : B).lay(q[1], { px: px, w: PN, h: PN }); else { put(q[0] === 'A' ? a : b, q[1], PN, px, q[0] === 'B'); w = Promise.resolve(); }
          w.then(function () { if (P.ready) setTimeout(one, A ? 4 : 40); else one(); }, no);
        })();
      });
    });
  };
  // P.print('ads', function (ctx, n) { ... draw on an n by n canvas ... }); P.printed() once after the last one
  // (it may be drawn twice: small, and once more when the full pictures are in)
  var prints = {}, fresh = {}, busy = false;
  function print(fn) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, PN, PN); cx.save(); fn(cx, PN); cx.restore(); var d = cx.getImageData(0, 0, PN, PN).data, o = new Uint8Array(d.length), y; for (y = 0; y < PN; y++) o.set(d.subarray(y * PN * 4, (y + 1) * PN * 4), (PN - 1 - y) * PN * 4); return o; }
  P.print = function (name, fn) { prints[name] = fn; if (busy) { fresh[name] = 1; return; } var px = print(fn); if (P.sheet) P.sheet.lay(P.LAYER[name], { px: px, w: PN, h: PN }); else put(P.uA.value, P.LAYER[name], PN, px); };
  var late = []; P.later = function (fn) { late.push(fn); if (P.ready) lateNext(); };   // work that can wait: once everything is in, one piece every tenth of a second
  function lateNext() { if (late.length) setTimeout(function () { var f = late.shift(); if (f) f(); lateNext(); }, 100); }
  P.printed = function () { if (P.ready) mips(P.uA.value); };   // (before that, finish() does it once for everything)

  // ------------------------------------------------------------------ building models
  // What a corner is made of: MAT gives roughness, metalness, relief and glow (times the night, or always if negative)
  P.MAT = { leaf: [0.9, 0, 0.8, 0], flower: [0.9, 0, 0.6, 0], bark: [0.95, 0, 1.4, 0], paint: [0.42, 0, 0.8, 0], dull: [0.85, 0, 0.8, 0], steel: [0.38, 0.85, 0.5, 0], galv: [0.55, 0.7, 0.6, 0], chrome: [0.15, 1, 0.1, 0], plastic: [0.33, 0, 1, 0], stone: [0.92, 0, 1, 0],
    lamp: [0.4, 0, 0, 6], screen: [0.2, 0, 0, -0.9], glow: [0.4, 0, 0, 2], sign: [0.5, 0, 0, 0.0], wood: [0.85, 0, 1.2, 0], dark: [0.95, 0, 0, 0], glass: [0.06, 0, 0, 0], gloss: [0.2, 0, 0.2, 0],
    sigR: [0.3, 0, 0, 0], sigA: [0.3, 0, 0, 0], sigG: [0.3, 0, 0, 0], walk: [0.3, 0, 0, 0], hand: [0.3, 0, 0, 0], stair: [0.9, 0, 0, 0] };   // the lights: on or off by the thing's slot (100 × 1 main street or 2 cross street + the junction's own delay, as in roads.js); stair: a hole with steps going down
  P.MID = {}; Object.keys(P.MAT).forEach(function (k, i) { P.MID[k] = i; });
  // A level under construction. v: a corner (place, direction, colour (linear, up to 2), brightness, u, v, layer, material,
  // flutter 0 to 1, sway 0 to 0.25 m, sparse: thins out with distance as blossom does); q: a quad of four corners, t: a triangle
  function Geo() { this.d = []; this.k = 0; this.i = []; }
  P.Geo = Geo;
  Geo.prototype.v = function (x, y, z, nx, ny, nz, c, m, u, v, layer, mat, flut, sway) {
    this.d.push(x, y, z, nx, ny, nz, c[0] * m, c[1] * m, c[2] * m, u || 0, v || 0, layer || 0, P.MID[mat || 'paint'], flut || 0, sway || 0); return this.k++;
  };
  Geo.prototype.q = function (a, b, c, d) { this.i.push(a, b, c, d); };
  Geo.prototype.t = function (a, b, c) { this.i.push(a, b, c, c); };
  Geo.prototype.sway = function (fn) { for (var i = 0; i < this.k; i++) { var o = i * 15; this.d[o + 14] = fn(this.d[o], Math.max(0, this.d[o + 1]), this.d[o + 2]); } return this; };
  var S15 = 15, _bb = new Float32Array(1);
  function b8(v) { return clamp(Math.round(v * 255), 0, 255); }
  function pack(A, o, d, q) {   // one corner: eight numbers
    var l = Math.sqrt(d[q + 3] * d[q + 3] + d[q + 4] * d[q + 4] + d[q + 5] * d[q + 5]) || 1, e = function (v) { return clamp(Math.round((v / l * 0.5 + 0.5) * 254), 0, 254); };
    A[o] = d[q]; A[o + 1] = d[q + 1]; A[o + 2] = d[q + 2]; A[o + 3] = e(d[q + 3]) + e(d[q + 4]) * 256 + e(d[q + 5]) * 65536;
    A[o + 4] = d[q + 9]; A[o + 5] = d[q + 10]; A[o + 6] = b8(Math.sqrt(clamp(d[q + 6], 0, 2) / 2)) + b8(Math.sqrt(clamp(d[q + 7], 0, 2) / 2)) * 256 + b8(Math.sqrt(clamp(d[q + 8], 0, 2) / 2)) * 65536;
    A[o + 7] = d[q + 11] + d[q + 12] * 64 + clamp(Math.round(d[q + 14] / 0.25 * 127), 0, 127) * 2048 + clamp(Math.round(d[q + 13] * 63), 0, 63) * 262144;
  }

  // ------------------------------------------------------------------ the pools
  var ST = 12;   // numbers an instance: x y z yaw · scale, height scale, chunk, colour · in line, out line, lean or slot, which way it leans
  function Pool(name, nq) { this.name = name; this.nq = nq; this.src = []; this.chunks = 0; this.tex = { value: null }; this.out = []; }
  P.pack = function (g, nq) { var n = Math.ceil(g.i.length / 4 / nq), A = new Float32Array(n * nq * 32), o = 0, i; for (i = 0; i < g.i.length; i++, o += 8) pack(A, o, g.d, g.i[i] * S15); return { A: A, n: n, tris: g.i.length / 2 }; };
  Pool.prototype.add = function (g) { if (g.A) { this.src.push([this.chunks, g]); this.chunks += g.n; return { p: this, c0: this.chunks - g.n, n: g.n, tris: g.tris }; } var c0 = this.chunks, n = Math.ceil(g.i.length / 4 / this.nq); this.src.push([c0, g]); this.chunks += n; return { p: this, c0: c0, n: n, tris: g.i.length / 2 }; };
  Pool.prototype.upload = function () {
    var W = 2048, nv = this.chunks * this.nq * 4, H = Math.max(1, Math.ceil(nv * 2 / W)), A = new Float32Array(W * H * 4), nq = this.nq;
    this.src.forEach(function (s) { if (s[1].A) { A.set(s[1].A, s[0] * nq * 32); return; } var o = s[0] * nq * 4 * 8, I = s[1].i, d = s[1].d; for (var i = 0; i < I.length; i++, o += 8) pack(A, o, d, I[i] * S15); }); this.src = [];
    var t = this.tex.value; if (t) t.dispose(); t = this.tex.value = new T.DataTexture(A, W, H, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; RP.R.renderer.initTexture(t); t.image = { data: null, width: W, height: H }; this.verts = nv;
  };
  // a mesh that draws a list of this pool's chunks. list: { a: numbers, n }
  Pool.prototype.mesh = function (mat, depth) {
    var g = new T.InstancedBufferGeometry(), nq = this.nq, id = new Float32Array(nq * 12), ix = new Uint16Array(nq * 6), i; for (i = 0; i < nq * 4; i++) id[i * 3] = i;
    for (i = 0; i < nq; i++) { var o = i * 4; ix.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); }
    g.setAttribute('position', new T.BufferAttribute(id, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(nq * 12), 3, true));   // (without one three shades it flat)
    g.setIndex(new T.BufferAttribute(ix, 1)); g.instanceCount = 0;
    var m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.list = { a: new Float32Array(256 * ST), n: 0 }; m.pool = this; if (depth) m.customDepthMaterial = depth;
    return m;
  };
  function sent(m, ax, az) {
    var L = m.list, g = m.geometry, n = L.n; m.visible = n > 0; g.instanceCount = n; if (!n) return;
    if (!m.buf || m.buf.array.length !== L.a.length) {
      if (m.buf) g.dispose(); m.buf = new T.InstancedInterleavedBuffer(L.a, ST, 1); m.buf.setUsage(T.DynamicDrawUsage);
      g.setAttribute('iA', new T.InterleavedBufferAttribute(m.buf, 4, 0)); g.setAttribute('iB', new T.InterleavedBufferAttribute(m.buf, 4, 4)); g.setAttribute('iC', new T.InterleavedBufferAttribute(m.buf, 4, 8));
    }
    m.buf.clearUpdateRanges(); m.buf.addUpdateRange(0, n * ST); m.buf.needsUpdate = true; m.position.set(ax, 0, az); m.updateMatrix(); m.updateMatrixWorld(true);
  }
  function push(L, need) { if ((L.n + need) * ST > L.a.length) { var b = new Float32Array(Math.ceil((L.n + need) * 1.5) * ST); b.set(L.a.subarray(0, L.n * ST)); L.a = b; } }
  P.leaf = new Pool('leaf', 32); P.hard = new Pool('hard', 16); P.glass = new Pool('glass', 4);
  var POOLS = [P.leaf, P.hard, P.glass];

  // ------------------------------------------------------------------ the shaders
  P.eyeU = { value: new T.Vector3() }; P.focU = { value: new T.Vector4(0, 0, -3, 0) };
  // where a corner is, in metres from the mesh's own place; also vC (colour), vU (u, v, layer, material), vK (how far it has dissolved in and out)
  function VERT(nq) {
    return [
      'attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; uniform highp sampler2D uVT; uniform float uWind; uniform vec3 uEye;',
      'varying vec3 vC; varying vec4 vU; varying vec3 vK; vec3 gP, gNw;',
      'vec3 u24(float f){ return vec3(mod(f, 256.0), mod(floor(f / 256.0), 256.0), floor(f / 65536.0)); }',
      'vec3 lean(vec3 p, float a, float d){ vec2 ax = vec2(cos(d), -sin(d)); float c = cos(a), s = sin(a); vec2 q = vec2(sin(d), cos(d)); float f = dot(p.xz, q), g = dot(p.xz, ax); vec2 r = q * (f * c + p.y * s) + ax * g; return vec3(r.x, p.y * c - f * s, r.y); }',
      'void getPart(){',
      '  int i = (int(position.x + 0.5) + int(iB.z + 0.5) * ' + (nq * 4) + ') * 2; ivec2 at = ivec2(i & 2047, i >> 11); vec4 a = texelFetch(uVT, at, 0), b = texelFetch(uVT, at + ivec2(1, 0), 0);',
      '  vec3 n = u24(a.w) / 127.0 - 1.0, c = u24(b.z) / 255.0; float fx = b.w, ly = mod(fx, 64.0); fx = floor(fx / 64.0); float mt = mod(fx, 32.0); fx = floor(fx / 32.0); float sw = mod(fx, 128.0) / 127.0; fx = floor(fx / 128.0); float fl = fx / 63.0;',
      '  vec3 t = u24(iB.w) / 127.5; vC = c * c * 2.0 * t * t; vU = vec4(b.xy, ly, mt); float cy = cos(iA.w), sy = sin(iA.w);',
      '  vec3 p = a.xyz * vec3(iB.x, iB.y, iB.x); vec3 w0 = iA.xyz + vec3(modelMatrix[3].x, 0.0, modelMatrix[3].z); float ph = w0.x * 0.13 + w0.z * 0.17, gu = 0.65 + 0.35 * sin(uWind * 0.31 + w0.x * 0.021 + w0.z * 0.017);',
      '  gP = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy); gNw = vec3(n.x * cy + n.z * sy, n.y * iB.x / iB.y, n.z * cy - n.x * sy);',
      '  if (iC.z > 1000.0) { gP = lean(gP, iC.z - 2000.0, iC.w); gNw = lean(gNw, iC.z - 2000.0, iC.w); }',
      '  gP += vec3(0.86, 0.0, 0.5) * ((0.35 + sin(uWind * 0.9 + ph) + 0.45 * sin(uWind * 2.1 + ph * 1.7 + a.y * 0.2)) * sw * 0.25 * gu * iB.x);',
      '  vec3 q = a.xyz * 7.0 + ph; gP += fl * 0.035 * gu * vec3(sin(uWind * 3.1 + q.y + q.z), 0.6 * sin(uWind * 2.7 + q.x), sin(uWind * 3.4 + q.x + q.y));',
      '  gP += iA.xyz; float d = distance(w0, uEye); vK = vec3(iC.x <= 0.0 ? 1.0 : clamp((d - iC.x * 0.92) / (iC.x * 0.16), 0.0, 1.0), clamp((d - iC.y * 0.92) / (iC.y * 0.16), 0.0, 1.0), iC.z);',
      '}'].join('\n');
  }
  var HEAD = [
    'varying vec3 vC; varying vec4 vU; varying vec3 vK; uniform highp sampler2DArray uPA; uniform highp sampler2DArray uPB; uniform vec4 uMat[' + Object.keys(P.MAT).length + ']; uniform vec4 uFoc; uniform float uPN; uniform float uNightK; uniform float uSig; uniform sampler2D uSignT;',
    'float ign(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }',
    'void dissolve(){ float h = ign(); if (h >= vK.x || h < vK.y) discard; }',
    // benches, lamps and bins between the camera and the player thin out to a tenth, right before the camera they are gone (as people do: js/through.js). uFoc.w: the camera is behind the player
    'void inTheWay(vec3 p){ float d = length(p); if (uFoc.w < 0.5 || d > 7.0) return; float t = dot(p, uFoc.xyz) / max(dot(uFoc.xyz, uFoc.xyz), 1e-3), k = smoothstep(0.8, 1.8, d);',
    '  if (t < 0.84) k = min(k, mix(0.1, 1.0, smoothstep(0.3, 0.75, length(p - uFoc.xyz * clamp(t, 0.0, 1.0))))); if (k < 1.0 && ign() > k - 0.001) discard; }',
    'vec3 pBump(vec3 N, vec2 t, vec2 uv, vec3 P) {',
    '  vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 q1p = cross(q1, N), q0p = cross(N, q0);',
    '  vec3 A = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max(dot(A, A), dot(B, B)); float k = d == 0.0 ? 0.0 : inversesqrt(d);',
    '  return normalize(A * (t.x * k) + B * (t.y * k) + N * sqrt(max(0.15, 1.0 - dot(t, t)))); }'].join('\n');
  P.matU = { value: null }; P.sigU = { value: 0 };
  // which lamp is lit (roads.js, R.signal and R.walk, as a shader), and the stairs down to the subway: a flat opening through which
  // you see steps, tiled walls and the light of the station (u: metres from its middle, v: metres from the top step; the corner's colour holds half its width and a quarter of its length)
  var M0 = P.MID.sigR, MS = P.MID.stair, SIG = [
    'float sigOn(int m, float slot){ if (slot < 50.0 || slot > 1000.0) return 0.0; slot += 0.05; float c = floor(slot / 100.0), k = mod(uSig - (slot - c * 100.0), 90.0); bool one = c < 1.5;',
    '  if (c > 2.5) { one = c < 3.5; if (m == ' + M0 + ') return one ? step(65.0, k) : 1.0 - step(67.0, k) * step(k, 88.0); if (m == ' + (M0 + 1) + ') return one ? step(62.0, k) * step(k, 65.0) : step(85.0, k) * step(k, 88.0); if (m == ' + (M0 + 2) + ') return one ? step(k, 62.0) : step(67.0, k) * step(k, 85.0);',
    '    float w = one ? step(67.0, k) * step(k, 74.0) : step(k, 44.0), f = one ? step(74.0, k) * step(k, 85.0) : step(44.0, k) * step(k, 62.0); if (m == ' + (M0 + 3) + ') return w; return f > 0.5 ? step(0.5, fract(k)) : 1.0 - w; }',   // (a circle)
    '  if (m == ' + M0 + ') return one ? step(48.0, k) : 1.0 - step(50.0, k) * step(k, 88.0); if (m == ' + (M0 + 1) + ') return one ? step(45.0, k) * step(k, 48.0) : step(85.0, k) * step(k, 88.0); if (m == ' + (M0 + 2) + ') return one ? step(k, 45.0) : step(50.0, k) * step(k, 85.0);',
    '  float wk = one ? step(50.0, k) * step(k, 62.0) : step(k, 27.0), fl = one ? step(62.0, k) * step(k, 85.0) : step(27.0, k) * step(k, 45.0); if (m == ' + (M0 + 3) + ') return wk; return fl > 0.5 ? step(0.5, fract(k)) : 1.0 - wk; }',
    'vec3 stairs(vec2 uv, vec2 size, vec3 P, vec3 N, out vec3 glow){',
    '  vec3 q0 = dFdx(P), q1 = dFdy(P); vec2 s0 = dFdx(uv), s1 = dFdy(uv); float det = s0.x * s1.y - s0.y * s1.x; det = abs(det) < 1e-12 ? 1e-12 : det; vec3 U = (q0 * s1.y - q1 * s0.y) / det, V = (q1 * s0.x - q0 * s1.x) / det, E = normalize(P);',
    '  vec3 d = vec3(dot(E, U), dot(E, V), dot(E, N)), o = vec3(uv, 0.0); d.z = min(d.z, -0.01); float hw = size.x, best = 1e3, t; vec3 c = vec3(0.04), h;',
    '  t = ((d.x > 0.0 ? hw : -hw) - o.x) / d.x; if (t > 0.0) { h = o + d * t; best = t; vec2 g = vec2(h.y, h.z) / vec2(0.15, 0.075); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 f = abs(fract(g) - 0.5); float jt = smoothstep(0.40, 0.5, max(f.x, f.y)) * clamp(1.0 - t * 0.12, 0.0, 1.0); c = mix(vec3(0.33, 0.32, 0.285), vec3(0.13), jt * 0.7); if (abs(h.z + h.y * 0.62 + 0.25) < 0.05) c = vec3(0.03, 0.14, 0.09); }',
    '  for (int i = 0; i < 15; i++) { float v = float(i) * 0.28, z1 = -float(i + 1) * 0.175; t = (v - o.y) / d.y; if (d.y > 0.0 ? false : (t > 0.0 && t < best)) { h = o + d * t; if (h.z < z1 + 0.175 && h.z > z1) { best = t; c = vec3(0.13, 0.125, 0.115); } }',
    '    t = z1 / d.z; if (t > 0.0 && t < best) { h = o + d * t; if (h.y >= v && (h.y < v + 0.28 || i == 14)) { best = t; c = h.y < v + 0.045 ? vec3(0.42, 0.33, 0.05) : vec3(0.21, 0.205, 0.19); } } }',
    '  if (d.y > 0.0) { t = (size.y * 4.0 - o.y) / d.y; h = o + d * t; if (t < best && h.z > -0.34) { best = t; c = vec3(0.17, 0.165, 0.15); } }',
    '  h = o + d * best; float dk = exp(h.z * 1.15 - 0.1); if (h.y > 4.0) dk *= exp(-(h.y - 4.0) * 0.4); glow = c * vec3(1.0, 0.93, 0.78) * (0.05 + 0.30 * smoothstep(-0.6, -2.6, h.z)); return c * dk; }'].join('\n');
  // short texts, sixty-four at a time (street names, stops): P.word(slot 1 to 64, fn(ctx, 256, 64)) draws one
  P.uN = { value: null }; var ncv, ncx;
  P.word = function (slot, fn) {
    if (!P.uN.value) { var t = new T.DataTexture(new Uint8Array(1024 * 1024 * 4), 1024, 1024, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, RP.R.aniso || 1); t.needsUpdate = true; RP.R.renderer.initTexture(t); t.image = { data: null, width: 1024, height: 1024 }; P.uN.value = t; ncv = document.createElement('canvas'); ncv.width = 256; ncv.height = 64; ncx = ncv.getContext('2d', { willReadFrequently: true }); if (!fn) return; }
    if (!fn) { withTex2(function (gl) { gl.generateMipmap(gl.TEXTURE_2D); }); return; }
    ncx.setTransform(1, 0, 0, 1, 0, 0); ncx.clearRect(0, 0, 256, 64); ncx.save(); fn(ncx, 256, 64); ncx.restore(); var d = ncx.getImageData(0, 0, 256, 64).data, o = new Uint8Array(d.length), y; for (y = 0; y < 64; y++) o.set(d.subarray(y * 1024, (y + 1) * 1024), (63 - y) * 1024);
    slot--; withTex2(function (gl) { gl.texSubImage2D(gl.TEXTURE_2D, 0, slot % 4 * 256, (15 - Math.floor(slot / 4)) * 64, 256, 64, gl.RGBA, gl.UNSIGNED_BYTE, o); });
  };   // (P.word() without a function: done, make the smaller pictures)
  function withTex2(fn) { var r = RP.R.renderer, gl = r.getContext(); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(P.uN.value).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); fn(gl); r.state.unbindTexture(); }
  function uniforms(sh, pool) { sh.uniforms.uVT = pool.tex; sh.uniforms.uWind = RP.windU; sh.uniforms.uEye = P.eyeU; sh.uniforms.uPA = P.uA; sh.uniforms.uPB = P.uB; sh.uniforms.uMat = P.matU; sh.uniforms.uFoc = P.focU; sh.uniforms.uPN = P.sizeU; sh.uniforms.uNightK = RP.nightU; sh.uniforms.uSig = P.sigU; sh.uniforms.uSignT = P.uN; }
  function vert(src, pool) { return VERT(pool.nq) + '\n' + src.replace('#include <beginnormal_vertex>', 'getPart(); vec3 objectNormal = gNw;').replace('#include <begin_vertex>', 'vec3 transformed = gP;'); }
  // a leaf's picture: sharp, and filled in as it shrinks, so crowns do not go bare in the distance
  var LEAF = [
    'vec2 pX = dFdx(vU.xy), pY = dFdy(vU.xy); vec3 pUV = vec3(vU.xy, floor(vU.z + 0.5)); int pM = int(vU.w + 0.5); vec4 lf; float lA = 1.0;',
    'if (pM < 2) { pX *= 0.7; pY *= 0.7; lf = textureGrad(uPA, pUV, pX, pY); vec2 d = pX * uPN, e = pY * uPN; float mp = max(0.0, 0.5 * log2(max(dot(d, d), dot(e, e)))); lA = lf.a * (1.0 + (pM == 0 ? 0.85 : 0.04) * mp);',
    '  vec3 gn = cross(dFdx(vViewPosition), dFdy(vViewPosition)); if (pM == 0) lA *= smoothstep(0.08, 0.3, abs(dot(gn, vViewPosition)) / max(1e-12, length(gn) * length(vViewPosition))); }',   // (a card seen edge on would be a blade sticking out of the crown)
    'else lf = textureGrad(uPA, pUV, pX, pY);'].join('\n');
  function leafMaterial() {
    var low = P.low, m = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.4 }); if (RP.R.q.msaa) m.alphaToCoverage = true; m.name = 'streets-leaf';
    m.onBeforeCompile = function (sh) {
      uniforms(sh, P.leaf); sh.vertexShader = vert(sh.vertexShader, P.leaf);
      sh.fragmentShader = (low ? '' : '#define PLANT_N\n') + HEAD + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', ['dissolve();', LEAF, 'vec2 pT = vec2(0.0);',
          'if (pM < 2) { diffuseColor.a = lA; if (pM == 0) lf.rgb = mix(vec3(dot(lf.rgb, vec3(0.3, 0.6, 0.1))), lf.rgb, 0.60) * vec3(1.07, 1.04, 1.06); diffuseColor.rgb *= lf.rgb * (pM == 0 ? vC * vec3(0.27, 0.25, 0.25) + vec3(0.20, 0.19, 0.18) : vC);', '#ifdef PLANT_N', 'pT = (textureGrad(uPB, pUV, pX, pY).xy * 2.0 - 1.0) * 0.8;', '#endif', '}',
          'else { vec3 mean = pUV.z < 16.5 ? vec3(0.42, 0.40, 0.276) : pUV.z < 17.5 ? vec3(0.326, 0.296, 0.238) : pUV.z < 18.5 ? vec3(0.42, 0.337, 0.277) : vec3(0.42, 0.32, 0.246); diffuseColor.rgb *= vC * lf.rgb / mean;',
          '#ifdef PLANT_N', 'pT = (textureGrad(uPB, pUV, pX, pY).xy * 2.0 - 1.0) * 1.5; pT *= min(1.0, 0.9 / max(length(pT), 1e-3));', '#endif', '}',
          // whatever hangs right in front of the camera, or between it and the player, dissolves
          'if (pM < 2) { vec3 fp = -vViewPosition; float fd = length(fp), ft = dot(fp, uFoc.xyz) / max(dot(uFoc.xyz, uFoc.xyz), 1e-3), fk = smoothstep(0.6, 1.8, fd);',
          '  if (ft < 0.9) fk = min(fk, mix(1.0, smoothstep(0.35, 0.95, length(fp - uFoc.xyz * clamp(ft, 0.0, 1.0))), uFoc.w)); if (fk < 1.0 && ign() > fk - 0.001) discard; }',
          // (a trunk as wide as the player hid them whole: it thins out as a bench or a lamp post does)
          'else inTheWay(-vViewPosition);'].join('\n'))
        .replace('#include <normal_fragment_maps>', ['normal = normalize(vNormal);', '#ifdef PLANT_N', 'normal = pBump(normal, pT, vU.xy, -vViewPosition);', '#endif'].join('\n'))   // (a leaf is lit the same from both sides)
        // the sky shines through a leaf from its other side, greener than it came: without this a crown is black from below and in the shade of a street
        // (and the sun, passed on from leaf to leaf, reaches every leaf of a crown that stands in it, most when you look toward it)
        .replace('#include <lights_fragment_maps>', ['#include <lights_fragment_maps>', '#if defined( RE_IndirectDiffuse ) && defined( USE_FOG )', 'if (pM < 2) { vec3 lW = inverseTransformDirection(-geometryNormal, viewMatrix), lP = cameraPosition + vFogDir; float lS = citySun(lP, vec3(0.0)); irradiance += PI * mix(1.0, 0.68, lS * smoothstep(0.1, 1.0, uSunC.g)) * skyLight(lW) * citySky(lP, lW) * vec3(0.66, 0.78, 0.40) * (pM == 0 ? mix(11.0, 2.4, smoothstep(0.05, 0.75, vC.g)) : 1.0); if (pM == 0) irradiance += uSunC * lS * vec3(0.44, 0.49, 0.32) * mix(12.0, 0.18, smoothstep(0.05, 0.75, vC.g)) * (0.7 + 0.7 * pow(max(0.0, dot(normalize(vFogDir), uSunDir)), 2.0)); }', '#endif'].join('\n'))
        .replace('#include <lights_fragment_end>', ['#include <lights_fragment_end>', '#if NUM_DIR_LIGHTS > 0', 'if (pM < 2) {', '  vec3 sL = directLight.direction, sC = directLight.color, eV = normalize(vViewPosition);',
          '  if (pM == 0) { float thr = max(0.0, -dot(normal, sL)); reflectedLight.directDiffuse += sC * BRDF_Lambert(diffuseColor.rgb * vec3(1.10, 1.0, 0.74)) * ((0.42 * thr + 0.06) * (1.0 + 1.1 * pow(max(0.0, -dot(eV, sL)), 3.0))); }',
          low ? '' : '  reflectedLight.directDiffuse += sC * (0.022 * pow(max(0.0, dot(normal, normalize(sL + eV))), 22.0));', '}', '#endif'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'gb-street-leaf' + (low ? 'L' : ''); }; return m;
  }
  function depthMaterial(pool) {
    var d = new T.MeshDepthMaterial({ side: T.DoubleSide }); d.name = 'streets-depth';
    d.onBeforeCompile = function (sh) {
      uniforms(sh, pool); sh.vertexShader = VERT(pool.nq) + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'getPart(); vec3 transformed = gP;');
      sh.fragmentShader = 'varying vec4 vU; uniform highp sampler2DArray uPA;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (vU.w < 1.5 && texture(uPA, vec3(vU.xy, floor(vU.z + 0.5))).a < 0.34) discard;');
    };
    d.customProgramCacheKey = function () { return 'gb-street-depth' + pool.nq; }; return d;
  }
  // iron, steel, plastic, stone, print: physical light. A thing's own text (street names, stops) comes from its slot (vK.z)
  function hardMaterial(glass) {
    var low = P.low, m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: glass ? T.DoubleSide : T.FrontSide, transparent: !!glass, depthWrite: !glass }); m.name = glass ? 'streets-glass' : 'streets-hard'; m.defines = { STANDARD: '' }; var pool = glass ? P.glass : P.hard, S = RP.Scans;
    var means = 'vec3 pMean(float l){ int i = int(l + 0.5); ' + P.MEAN.map(function (v, i) { return 'if (i == ' + i + ') return vec3(' + v.map(function (x) { return x.toFixed(4); }).join(',') + ');'; }).join(' ') + ' return vec3(1.0); }\nvec3 sMean(int i){ ' + S.L.map(function (l, i) { return 'if (i == ' + i + ') return vec3(' + l.slice(2, 5).map(function (x) { return x.toFixed(4); }).join(',') + ');'; }).join(' ') + ' return vec3(1.0); }';
    m.onBeforeCompile = function (sh) {
      uniforms(sh, pool); sh.uniforms.uSA = S.uSA; sh.vertexShader = vert(sh.vertexShader, pool);
      sh.fragmentShader = (low ? '' : '#define RELIEF\n') + HEAD + '\nuniform highp sampler2DArray uSA; vec4 gM; vec2 gT; vec3 gE;\n' + means + '\n' + SIG + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', ['dissolve(); inTheWay(-vViewPosition); { float ly = floor(vU.z + 0.5); vec2 uv = vU.xy; gM = uMat[int(vU.w + 0.5)]; gT = vec2(0.0); gE = vec3(0.0); vec4 s;',
          'if (ly > 38.5) { s = texture(uSA, vec3(uv, ly - 40.0)); s.rgb /= sMean(int(ly - 39.5)); s.a = 1.0; }',
          'else if (ly > 30.5) { float w = floor(vK.z + 0.5) - 1.0; vec2 nu = (uv + vec2(mod(w, 4.0), 15.0 - floor(w / 4.0))) * vec2(0.25, 0.0625); s = texture(uSignT, nu); if (w < -0.5 || w > 63.5) s = vec4(0.012, 0.11, 0.06, 1.0); }',
          'else { if (ly > 23.5 && ly < 27.5 && vK.z < 8.5) { float w = floor(vK.z + 0.5); uv.x += 0.5 * mod(w, 2.0); ly += floor(w * 0.5); } s = texture(uPA, vec3(uv, ly)); s.rgb /= pMean(ly); float wear = ly == 20.0 ? (gM.y > 0.5 ? 0.12 : 0.4) : 1.0; if (ly == 20.0) s.rgb = mix(vec3(1.0), s.rgb, wear);', '#ifdef RELIEF', 'gT = (texture(uPB, vec3(uv, ly)).xy * 2.0 - 1.0) * gM.z * (ly == 20.0 ? wear * 0.6 : 1.0);', '#endif', '}',
          glass ? '' : 'if (ly > 22.5 && ly < 38.5) s.rgb = mix(vec3(1.0), s.rgb, s.a);',   // (prints: where nothing is drawn, the thing's own colour)
          'diffuseColor.rgb *= vC * s.rgb; gE = diffuseColor.rgb * (gM.w > 0.0 ? gM.w * uNightK : -gM.w); int mi = int(vU.w + 0.5); if (mi >= ' + M0 + ' && mi < ' + MS + ') { float on = sigOn(mi, vK.z); gE = diffuseColor.rgb * on * 2.2; diffuseColor.rgb *= mi > ' + (M0 + 2) + ' ? 0.012 : 0.10; } else if (mi == ' + MS + ') diffuseColor.rgb = stairs(vU.xy, vC.xy, -vViewPosition, normalize(vNormal), gE);' + (glass ? ' float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.0); diffuseColor.a = clamp(0.16 + 0.6 * fr, 0.0, 1.0);' : ''), '}'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM.y;')
        .replace('#include <normal_fragment_maps>', '#ifdef RELIEF\nif (gM.z > 0.0) { gT *= min(1.0, 0.9 / max(length(gT), 1e-3)); normal = pBump(normal, gT, vU.xy, -vViewPosition); }\n#endif')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;');
    };
    m.customProgramCacheKey = function () { return 'gb-street-' + (glass ? 'glass' : 'hard') + (low ? 'L' : ''); }; return m;
  }

  // ------------------------------------------------------------------ models
  var MODELS = P.models = []; P.id = {};
  P.model = function (name, o) {
    var m = { name: name, lv: o.levels.map(function (l) { return (Array.isArray(l) ? l : [[P.hard, l]]).map(function (e) { return e[0].add(e[1]); }); }), lines: o.lines.slice(), rad: o.rad || 1, cy: o.cy || 0, cast: o.cast == null ? Math.min(1, o.levels.length - 1) : o.cast, wide: o.wide == null ? -1 : o.wide, far: -1, H: o.H, w: o.w, r: o.r };
    if (m.cast >= m.lv.length || m.wide >= m.lv.length) { console.warn('model ' + name + ' has ' + m.lv.length + ' levels, its shadow asks for number ' + Math.max(m.cast, m.wide)); m.cast = Math.min(m.cast, m.lv.length - 1); m.wide = Math.min(m.wide, m.lv.length - 1); }   // (a level that isn't there stopped the whole street once)
    if (P.low && !/^sighead/.test(name)) { var nl = m.lines.length, most = m.rad * 110; if (m.lines[nl - 1] > most) m.lines[nl - 1] = Math.max(most, nl > 1 ? m.lines[nl - 2] * 1.2 : 0); }   // (on Low nothing is drawn that is under some ten pixels high; the lights stay)
    m.max = m.lines[m.lines.length - 1]; m.tris = m.lv.map(function (l) { return l.reduce(function (a, e) { return a + e.tris; }, 0); }); P.id[name] = MODELS.length; MODELS.push(m); return m;
  };
  P.ready = false;
  P.finish = function () {   // every model is in: on to the graphics card
    mips(P.uA.value); if (!P.uN.value) P.word(1); var U = Object.keys(P.MAT).map(function (k) { return new T.Vector4().fromArray(P.MAT[k]); }); P.matU.value = U; var R = RP.R;
    POOLS.forEach(function (p) {
      if (!p.chunks) return; p.upload(); if (!p.mat) p.mat = p === P.leaf ? leafMaterial() : hardMaterial(p === P.glass);
      if (p.main) return; p.main = p.mesh(p.mat); p.main.receiveShadow = R.q.shadow > 0; if (p === P.glass) p.main.renderOrder = 5; R.scene.add(p.main);
      if (R.q.shadow > 0 && p !== P.glass) { p.depth = depthMaterial(p); p.sh = p.mesh(p.mat, p.depth); p.sh.castShadow = true; p.sh.layers.set(2); R.scene.add(p.sh); if (R.q.wide && p === P.leaf) { p.wd = p.mesh(p.mat, p.depth); p.wd.castShadow = true; p.wd.layers.set(1); R.scene.add(p.wd); } }
    });
    P.ready = true; P.dirty(); lateNext();
  };

  // ------------------------------------------------------------------ what stands where
  // A set is the things of one tile (or any other lot), cut into cells of 32 m for quick looking up
  var CS = 32, N = P.N = 10, sets = P.sets = {}, anew = true;   // a thing: x y z yaw scale height tint model lean-or-slot way
  P.dirty = function () { anew = true; };
  P.tint = function (r, g, b) { var f = function (v) { return clamp(Math.round(Math.sqrt(Math.max(0, v)) * 127.5), 0, 255); }; return f(r) + f(g) * 256 + f(b) * 65536; };
  P.WHITE = P.tint(1, 1, 1);
  P.set = function () { return { l: [], n: 0, a: null, cells: [], add: function (m, x, y, z, yaw, s, sy, tint, slot, way) { if (typeof m === 'string') m = P.id[m]; if (m == null) return -1; s = s || 1; this.l.push(x, y, z, yaw || 0, s, sy || s, tint == null ? P.WHITE : tint, m, slot || 0, way || 0); return this.n++; } }; };
  P.put = function (key, s) {
    var by = {}, n = s.n, l = s.l, i, j, A = new Float32Array(n * N), o = 0; if (sets[key]) P.drop(key);
    for (i = 0; i < n; i++) { var k = Math.floor(l[i * N] / CS) * 10000 + Math.floor(l[i * N + 2] / CS); (by[k] = by[k] || []).push(i); }
    Object.keys(by).forEach(function (k) {
      var c = { b: o, e: 0, x: 0, z: 0, y0: 1e9, y1: -1e9, r: 0, max: 0, d: 0 }, q = by[k], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      q.forEach(function (i) { var w = o * N; for (j = 0; j < N; j++) A[w + j] = l[i * N + j]; var m = MODELS[A[w + 7]], r = m.rad * A[w + 4]; x0 = Math.min(x0, A[w] - r); x1 = Math.max(x1, A[w] + r); z0 = Math.min(z0, A[w + 2] - r); z1 = Math.max(z1, A[w + 2] + r); c.y0 = Math.min(c.y0, A[w + 1] - 0.5); c.y1 = Math.max(c.y1, A[w + 1] + (m.cy + m.rad) * A[w + 5]); c.max = Math.max(c.max, m.max * A[w + 4]); o++; });
      c.e = o; c.x = (x0 + x1) / 2; c.z = (z0 + z1) / 2; c.y = (c.y0 + c.y1) / 2; c.hx = (x1 - x0) / 2; c.hz = (z1 - z0) / 2; c.r = Math.sqrt(c.hx * c.hx + c.hz * c.hz + (c.y1 - c.y0) * (c.y1 - c.y0) / 4); s.cells.push(c);
    });
    s.a = A; s.l = null; s.key = key; sets[key] = s; anew = every = true; wideStale = true; return s;
  };
  P.drop = function (key) { if (sets[key]) { delete sets[key]; anew = every = true; } };
  // (every car that moves asks every step: a whole tile out of reach is passed over at once)
  function reach(s) {
    var q, i, C = s.cells, o = s.all = { C: C, n: C.length, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (i = 0; i < C.length; i++) { q = C[i]; o.x0 = Math.min(o.x0, q.x - q.hx - 0.01); o.x1 = Math.max(o.x1, q.x + q.hx + 0.01); o.z0 = Math.min(o.z0, q.z - q.hz - 0.01); o.z1 = Math.max(o.z1, q.z + q.hz + 0.01); } return o;
  }
  var every = true, list = [];   // (all sets in a row: going through an object by its names some hundred times a frame took longer than looking)
  P.near = function (x, z, r, fn) {
    if (every) { every = false; list = []; for (var k in sets) list.push(sets[k]); }
    for (var e = 0, all = list; e < all.length; e++) { var s = all[e], b = s.all; if (!b || b.C !== s.cells || b.n !== s.cells.length) b = reach(s); if (x + r < b.x0 || x - r > b.x1 || z + r < b.z0 || z - r > b.z1) continue; for (var c = 0; c < s.cells.length; c++) { var q = s.cells[c]; if (Math.abs(x - q.x) > q.hx + r || Math.abs(z - q.z) > q.hz + r) continue; for (var i = q.b; i < q.e; i++) { var dx = s.a[i * N] - x, dz = s.a[i * N + 2] - z; if (dx * dx + dz * dz <= r * r && fn(s, i, Math.sqrt(dx * dx + dz * dz)) === true) return; } } }
  };

  // ------------------------------------------------------------------ what is drawn
  var Sx = 1e9, Sy = 0, Sz = 0, _sf = new T.Vector3(), sfov = 0, sasp = 0, _sun = new T.Vector3(), _fw = new T.Vector3(), _pm = new T.Matrix4(), _fr = new T.Frustum(), _ax = new T.Vector3(), _ay = new T.Vector3(), _fo = new T.Vector3(), AX = 0, AZ = 0, _so = new T.Vector3(1e9, 0, 0);
  P.scale = 1;   // distances times this (a settings slider, or a slow computer)
  function emit(mesh, part, a, w, din, dout) {
    var L = mesh.list; push(L, part.n); var A = L.a, o = L.n * ST;
    for (var c = 0; c < part.n; c++, o += ST) {
      A[o] = a[w] - AX; A[o + 1] = a[w + 1]; A[o + 2] = a[w + 2] - AZ; A[o + 3] = a[w + 3]; A[o + 4] = a[w + 4]; A[o + 5] = a[w + 5]; A[o + 6] = part.c0 + c; A[o + 7] = a[w + 6]; A[o + 8] = din; A[o + 9] = dout; A[o + 10] = a[w + 8]; A[o + 11] = a[w + 9];
    }
    L.n += part.n;
  }
  P.stats = { things: 0, chunks: 0, ms: 0 };
  P.frame = function (cam) {
    if (!P.ready) return;
    var R = RP.R, G = RP.G, pl = G && G.player, f = P.focU.value; cam.updateMatrixWorld(); P.eyeU.value.setFromMatrixPosition(cam.matrixWorld); P.sigU.value = ((G && G.time) || RP.windU.value) % 90;
    if (pl && pl.pos) { _fo.set(pl.pos.x, pl.pos.y + 1.25, pl.pos.z).applyMatrix4(cam.matrixWorldInverse); f.set(_fo.x, _fo.y, _fo.z, _fo.z < -0.6 && _fo.z > -9 ? 1 : 0); } else f.w = 0;
    cam.getWorldDirection(_fw); var x = P.eyeU.value.x, y = P.eyeU.value.y, z = P.eyeU.value.z, dx = x - Sx, dy = y - Sy, dz = z - Sz;
    var st = R.sun.target.position; if (st.distanceToSquared(_so) > 4) anew = true; _so.copy(st);
    if (!anew && dx * dx + dy * dy + dz * dz < 1 && _fw.dot(_sf) > 0.9976 && Math.abs(cam.fov - sfov) < 3 && cam.aspect === sasp && _sun.equals(R.sunDir)) return;
    var t0 = performance.now(); anew = false; Sx = x; Sy = y; Sz = z; _sf.copy(_fw); sfov = cam.fov; sasp = cam.aspect; _sun.copy(R.sunDir); AX = Math.round(x / 64) * 64; AZ = Math.round(z / 64) * 64;
    // the view, five degrees wider all round: the lists stay good while the camera turns that far
    _pm.copy(cam.projectionMatrix); var e = _pm.elements, w5 = 0.0875; e[0] = 1 / ((1 / e[0] + w5) / Math.max(0.2, 1 - w5 / e[0])); e[5] = 1 / ((1 / e[5] + w5) / Math.max(0.2, 1 - w5 / e[5])); _fr.setFromProjectionMatrix(_pm.multiply(cam.matrixWorldInverse));
    var F = _fr.planes, part, k, i, j, c, s, a, q, p, shadow = R.q.shadow > 0, D = R.sunDir, o = R.sun.target.position, half = R.sun.shadow.camera.right, oa = 0, ob = 0, sc = P.scale; P.stats.things = 0;
    for (i = 0; i < 3; i++) { p = POOLS[i]; if (p.main) p.main.list.n = 0; if (p.sh) p.sh.list.n = 0; }
    if (shadow) { _ax.set(-D.z, 0, D.x).normalize(); _ay.crossVectors(D, _ax).normalize(); oa = o.dot(_ax); ob = o.dot(_ay); }
    for (k in sets) {
      s = sets[k]; a = s.a;
      for (c = 0; c < s.cells.length; c++) {
        q = s.cells[c]; var ex = Math.max(0, Math.abs(x - q.x) - q.hx), ez = Math.max(0, Math.abs(z - q.z) - q.hz), cd = Math.sqrt(ex * ex + ez * ez), see = cd < q.max * sc * 1.08;
        part = false; if (see) for (j = 0; j < 6; j++) { var fd = F[j].normal.x * q.x + F[j].normal.y * q.y + F[j].normal.z * q.z + F[j].constant; if (fd < -q.r) { see = false; break; } if (fd < q.r) part = true; }   // (part: only some of it is in the picture, so each thing is looked at)
        var cast = shadow && cd < half * 1.5 + 30 && Math.abs(q.x * _ax.x + q.z * _ax.z - oa) < half + q.r && Math.abs(q.x * _ay.x + q.y * _ay.y + q.z * _ay.z - ob) < half + q.r; if (!see && !cast) continue;
        for (i = q.b; i < q.e; i++) {
          var w = i * N, m = MODELS[a[w + 7]], sz = a[w + 4]; if (sz <= 0) continue; var px = a[w], py = a[w + 1] + m.cy * a[w + 5], pz = a[w + 2], rad = m.rad * sz;
          if (see) {
            var vx = px - x, vy = a[w + 1] - y, vz = pz - z, d = Math.sqrt(vx * vx + vy * vy + vz * vz), inn = true, ln = m.lines, S = sz * sc, nl = ln.length;
            if (d < ln[nl - 1] * S * 1.08) {
              if (part) for (j = 0; j < 4; j++) if (F[j].normal.x * px + F[j].normal.y * py + F[j].normal.z * pz + F[j].constant < -rad) { inn = false; break; }
              if (inn) { P.stats.things++; for (j = 0; j < nl; j++) { var lo = j ? ln[j - 1] * S : 0, hi = ln[j] * S; if (hi <= lo || d < lo * 0.92) continue; if (d > hi * 1.08) continue; var parts = m.lv[j]; for (var b = 0; b < parts.length; b++) emit(parts[b].p.main, parts[b], a, w, lo, hi); } }
            }
          }
          // (balconies and the like high up on a tower: its own shadow covers theirs; one block of Tenth Avenue has 2,276 of them)
          if (cast && m.cast >= 0 && (rad > 3 || py - y < 22) && Math.abs(px * _ax.x + pz * _ax.z - oa) < half + rad && Math.abs(px * _ay.x + py * _ay.y + pz * _ay.z - ob) < half + rad) { parts = m.lv[m.cast]; for (b = 0; b < parts.length; b++) if (parts[b].p.sh) emit(parts[b].p.sh, parts[b], a, w, 0, 1e6); }
        }
      }
    }
    P.stats.chunks = 0; for (i = 0; i < 3; i++) { p = POOLS[i]; if (p.main) { sent(p.main, AX, AZ); P.stats.chunks += p.main.list.n; } if (p.sh) sent(p.sh, AX, AZ); }
    if (wideStale && W && performance.now() - wideAt > 400) { P.wideSun.apply(P, W); R.wide.shadow.needsUpdate = true; }
    P.stats.ms = performance.now() - t0;
  };
  // the sun's wide shadow map moves (R.followSun): trees standing in it, as their simplest shape
  var W = null, wideStale = false, wideAt = 0;
  P.wideSun = function (ax, ay, a0, b0, X, Y) {
    W = [ax.clone(), ay.clone(), a0, b0, X, Y]; wideStale = false; wideAt = performance.now(); var p = P.leaf; if (!P.ready || !p.wd) return; var mesh = p.wd, k, c, i, s, a, ox = AX, oz = AZ; mesh.list.n = 0; var cx = ax.x * a0 + ay.x * b0, cz = ax.z * a0 + ay.z * b0; AX = Math.round(cx / 64) * 64; AZ = Math.round(cz / 64) * 64;
    for (k in sets) { s = sets[k]; a = s.a; for (c = 0; c < s.cells.length; c++) { var q = s.cells[c]; if (Math.abs(q.x * ax.x + q.z * ax.z - a0) > X + q.r || Math.abs(q.x * ay.x + q.y * ay.y + q.z * ay.z - b0) > Y + q.r) continue; for (i = q.b; i < q.e; i++) { var m = MODELS[a[i * N + 7]]; if (m.wide < 0 || a[i * N + 4] <= 0) continue; m.lv[m.wide].forEach(function (e) { if (e.p === p) emit(mesh, e, a, i * N, 0, 1e6); }); } } }
    sent(mesh, AX, AZ); AX = ox; AZ = oz;
  };

  // ------------------------------------------------------------------ far trees: pictures of themselves
  // Each kind is photographed from eight sides at eye level and eight from above (colour and which way it faces), and stands in
  // the distance as one quad that turns to you. The list only changes when tiles do. The pictures are a file (far.webp): when a
  // tree, a leaf or a bark changes, run tools/streets/far.js, which calls P.bake; the game itself never does.
  P.WOODS = 0.6;
  var farN = 0, farList = {}, farMesh = null, farStale = false, FS = 8; P.farU = { tFC: { value: null }, tFN: { value: null }, uLine: { value: 180 } };
  P.bake = function (names, level, X) {
    var r = RP.R.renderer, CL = CELL * X, W2 = CL * 16, H2 = CL * names.length, opt = { depthBuffer: true, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, A = new T.WebGLRenderTarget(W2, H2, opt), B = new T.WebGLRenderTarget(W2, H2, opt), sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200), old = r.getRenderTarget(), cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(), ac = r.autoClear;
    var u = {}, sh = { uniforms: u }; uniforms(sh, P.leaf); u.uMode = { value: 0 }; u.uWind = { value: 0 };
    var mat = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, toneMapped: false, vertexShader: VERT(P.leaf.nq) + '\nvarying vec3 vN, vViewPosition; void main(){ getPart(); vN = gNw; vec4 q = modelViewMatrix * vec4(gP, 1.0); vViewPosition = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader: HEAD + '\nvarying vec3 vN, vViewPosition; uniform float uMode; void main(){\n' + LEAF + '\nif (pM < 2 && lf.a < 0.35) discard; if (pM == 0) lf.rgb = mix(vec3(dot(lf.rgb, vec3(0.3, 0.6, 0.1))), lf.rgb, 0.60) * vec3(1.07, 1.04, 1.06); vec3 c = lf.rgb * (pM == 0 ? vC * vec3(0.27, 0.25, 0.25) + vec3(0.20, 0.19, 0.18) : vC); if (pM >= 2) c = vC * 1.0; gl_FragColor = uMode < 0.5 ? vec4(sqrt(clamp(c, 0.0, 1.0)), 1.0) : vec4(normalize(vN) * 0.5 + 0.5, 1.0); }' });
    var mesh = P.leaf.mesh(mat); sc.add(mesh); sc.matrixWorldAutoUpdate = true; r.autoClear = false; r.setClearColor(0, 0);
    P.eyeU.value.set(0, 0, 0);
    [A, B].forEach(function (rt, mode) {
      r.setRenderTarget(rt); rt.scissorTest = false; rt.viewport.set(0, 0, W2, H2); r.clear(); u.uMode.value = mode;
      names.forEach(function (nm, row) {
        var m = MODELS[P.id[nm]], R0 = m.rad * 1.04; mesh.list.n = 0; AX = AZ = 0; m.lv[level].forEach(function (e) { if (e.p === P.leaf) emit(mesh, e, [0, 0, 0, 0, 1, 1, P.WHITE, 0, 0, 0], 0, 0, 1e6); }); sent(mesh, 0, 0); cam.left = -R0; cam.right = R0; cam.top = R0; cam.bottom = -R0; cam.updateProjectionMatrix();
        for (var i = 0; i < 16; i++) { var az = i % 8 / 8 * TAU, el = i < 8 ? 0.06 : 0.85; cam.position.set(Math.sin(az) * Math.cos(el) * 60, m.cy + Math.sin(el) * 60, Math.cos(az) * Math.cos(el) * 60); cam.lookAt(0, m.cy, 0); cam.updateMatrixWorld(); rt.viewport.set(i * CL, row * CL, CL, CL); r.setRenderTarget(rt); r.render(sc, cam); }
      });
    });
    r.setRenderTarget(old); r.setClearColor(cc, ca); r.autoClear = ac; mesh.geometry.dispose(); mat.dispose();
    return [A, B].map(function (rt) { var px = new Uint8Array(W2 * H2 * 4); r.readRenderTargetPixels(rt, 0, 0, W2, H2, px); rt.dispose(); return px; });
  };
  P.farInit = function (names) {
    if (!P.farPx) return; names.forEach(function (n, i) { P.models[P.id[n]].far = i; }); farTex(); farMake();
  };
  function farTex() {
    var d = P.farPx, r = RP.R.renderer; P.farPx = null; P.farRows = d.h / d.cell;
    function tex(l) { var t = new T.DataTexture(l[0], d.w, d.h, T.RGBAFormat); t.mipmaps = l.map(function (a, i) { return { data: a, width: d.w >> i, height: d.h >> i }; }); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; r.initTexture(t); t.mipmaps = []; t.image = { data: null, width: d.w, height: d.h }; return t; }
    function there(c, n) { var a = P.farU.tFC.value, b = P.farU.tFN.value; P.farU.tFC.value = c; P.farU.tFN.value = n; if (a) { a.dispose(); b.dispose(); } }
    // (the full ones packed where the card can read it, 5 MB instead of 20; until then the small ones stay)
    var pack = d.cell === CELL && RP.Squeeze && RP.Squeeze.can(); if (!pack || !P.farU.tFC.value) there(tex(d.c), tex(d.n)); if (!pack) return;
    Promise.all([RP.Squeeze.sizes(d.c, d.w, d.h, 'd'), RP.Squeeze.sizes(d.n, d.w, d.h, 'd')]).then(function (t) { r.initTexture(t[0]); r.initTexture(t[1]); there(t[0], t[1]); }, function (e) { console.warn('far trees stay as they are: ' + (e.message || e)); });
  }
  function farMake() {
    var g = new T.InstancedBufferGeometry(), low = P.low; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
    var m = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: 0.4 }); m.name = 'streets-far'; if (RP.R.q.msaa) m.alphaToCoverage = true;
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, P.farU, { uEye: P.eyeU });
      s.vertexShader = 'attribute vec4 iA; attribute vec4 iB; uniform vec3 uEye; uniform float uLine; varying vec2 vQ; varying vec3 vT; varying vec2 vY; varying float vD;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', [
        // iA: middle of its foot, yaw · iB: scale, height scale, colour, row + 1 + radius / 64, below 0 for the trees of a wood, whose pictures begin at WOODS of the way
        'float row = floor(abs(iB.w) - 1.0), R0 = fract(abs(iB.w)) * 64.0; vec3 w0 = iA.xyz + vec3(modelMatrix[3].x, 0.0, modelMatrix[3].z), mid = w0 + vec3(0.0, uCy[int(row)] * iB.y, 0.0), v = uEye - mid; float d = length(uEye - w0), h = length(v.xz), el = atan(v.y, h), up = step(0.42, el); float az = atan(v.x, v.z) - iA.w, side = floor(az / 0.785398 + 0.5); side = mod(side, 8.0);',
        'vec3 f = v / max(length(v), 0.01), r = vec3(f.z, 0.0, -f.x); r /= max(length(r), 1e-3); vec3 u = cross(f, r); if (up < 0.5) { u = vec3(0.0, 1.0, 0.0); }',
        'float L = uLine * iB.x * (iB.w < 0.0 ? ' + P.WOODS.toFixed(3) + ' : 1.0); vD = clamp((d - L * 0.92) / (L * 0.16), 0.0, 1.0); vec3 transformed = d < L * 0.92 ? vec3(0.0, -1e4, 0.0) : iA.xyz + vec3(0.0, uCy[int(row)] * iB.y, 0.0) + (r * position.x * iB.x + u * position.y * iB.y) * R0;',
        'vQ = vec2((side + up * 8.0 + 0.5 + position.x * 0.49) / 16.0, (row + 0.5 + position.y * 0.49) / uRows); vec3 t = vec3(mod(iB.z, 256.0), mod(floor(iB.z / 256.0), 256.0), floor(iB.z / 65536.0)) / 127.5; vT = t * t; vY = vec2(cos(iA.w), sin(iA.w));'].join('\n'))
        .replace('#include <common>', '#include <common>\nuniform float uCy[16]; uniform float uRows;');
      s.uniforms.uCy = { value: P.farCy }; s.uniforms.uRows = { value: P.farRows };
      s.fragmentShader = 'varying vec2 vQ; varying vec3 vT; varying vec2 vY; varying float vD; uniform sampler2D tFC; uniform sampler2D tFN;\n' + s.fragmentShader
        .replace('#include <color_fragment>', 'if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vD) discard; vec4 fc = texture2D(tFC, vQ); diffuseColor.rgb *= fc.rgb * fc.rgb * vT; diffuseColor.a = fc.a;')
        .replace('#include <normal_fragment_maps>', 'vec3 fn = texture2D(tFN, vQ).xyz * 2.0 - 1.0; fn = vec3(fn.x * vY.x + fn.z * vY.y, fn.y, fn.z * vY.x - fn.x * vY.y); normal = normalize((viewMatrix * vec4(fn, 0.0)).xyz);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ vec3 sL = directLight.direction, eV = normalize(vViewPosition); float thr = max(0.0, -dot(normal, sL)); reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb * vec3(1.10, 1.0, 0.74)) * ((0.42 * thr + 0.06) * (1.0 + 1.1 * pow(max(0.0, -dot(eV, sL)), 3.0))); }\n#endif');
    };
    m.customProgramCacheKey = function () { return 'gb-street-far' + P.farRows; };
    P.farCy = new Float32Array(16); MODELS.forEach(function (q) { if (q.far >= 0) P.farCy[q.far] = q.cy; });
    farMesh = P.farMesh = new T.Mesh(g, m); farMesh.frustumCulled = false; farMesh.matrixAutoUpdate = false; farMesh.visible = false; RP.R.scene.add(farMesh);
  }
  // the far pictures of a set's trees (those whose model was photographed)
  P.farPut = function (key, s) { var o = [], i, a = s.a; for (i = 0; i < s.n; i++) { var w = i * N, m = MODELS[a[w + 7]]; if (m.far >= 0) o.push(a[w], a[w + 1], a[w + 2], a[w + 3], a[w + 4], a[w + 5], a[w + 6], (m.far + 1 + m.rad * 1.04 / 64) * (m.woods ? -1 : 1)); } farList[key] = new Float32Array(o); farStale = true; };
  P.farDrop = function (key) { if (farList[key]) { delete farList[key]; farStale = true; } };
  P.farFrame = function () {
    if (!farStale || !farMesh) return; farStale = false; var n = 0, k, i, a, o = 0; for (k in farList) n += farList[k].length / FS; var x0 = Math.round(P.eyeU.value.x / 256) * 256, z0 = Math.round(P.eyeU.value.z / 256) * 256, g = farMesh.geometry;
    if (!farMesh.buf || farMesh.buf.array.length < n * FS) { if (farMesh.buf) g.dispose(); farMesh.buf = new T.InstancedInterleavedBuffer(new Float32Array(Math.ceil(n * 1.3 + 500) * FS), FS, 1); farMesh.buf.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', new T.InterleavedBufferAttribute(farMesh.buf, 4, 0)); g.setAttribute('iB', new T.InterleavedBufferAttribute(farMesh.buf, 4, 4)); }
    var A = farMesh.buf.array; for (k in farList) { a = farList[k]; A.set(a, o); for (i = 0; i < a.length; i += FS) { A[o + i] -= x0; A[o + i + 2] -= z0; } o += a.length; }
    farMesh.position.set(x0, 0, z0); farMesh.updateMatrix(); farMesh.updateMatrixWorld(true); farMesh.buf.clearUpdateRanges(); farMesh.buf.addUpdateRange(0, o); farMesh.buf.needsUpdate = true; g.instanceCount = n; farMesh.visible = n > 0; P.farN = n;
  };
})();
