/*
 * Grand Burglary's city, off the main thread: fetches a 256 m tile (assets/city/t/x_z.bin, written by
 * tools/city/export.py), unpacks it and hands back buffers ready for the graphics card, a height picture of the roofs
 * and the walls to bump into. city.js is the other end. Nothing here touches the page.
 *
 * A tile file: gzip( u32 length + JSON {a: [[name, rows, columns, bits (negative: signed), 1: differences]], txt} +
 * the arrays, column after column, all low bytes first and then all high bytes ). Lengths are in 1/64 m from the
 * middle of the tile. +X is crosstown east, +Z downtown (south), as everywhere in the game.
 */
'use strict';
importScripts('../again.js');
var Q = 1 / 64;

function gunzip(res) {
  if (typeof DecompressionStream === 'function') return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  importScripts('inflate.js');   // browsers from before 2023
  return res.arrayBuffer().then(function (b) { return self.inflateGzip(new Uint8Array(b)).buffer; });
}
function unpack(buf) {
  var dv = new DataView(buf), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, src = new Uint8Array(buf), out = { txt: head.txt || [] };
  head.a.forEach(function (d) {
    var rows = d[1], cols = d[2], w = Math.abs(d[3]) >> 3, m = rows * cols, delta = d[4], c, i, k;
    var A = d[3] === 8 ? new Uint8Array(m) : d[3] === -8 ? new Int8Array(m) : d[3] === 16 ? new Uint16Array(m) : d[3] === -16 ? new Int16Array(m) : d[3] === 32 ? new Uint32Array(m) : new Int32Array(m);
    for (c = 0; c < cols; c++) {
      var acc = 0;
      for (i = 0; i < rows; i++) {
        var v = 0, at = o + c * rows + i;
        for (k = 0; k < w; k++) v |= src[at + k * m] << (8 * k);
        if (delta) { acc = (acc + v) | 0; v = acc; }
        A[i * cols + c] = v;
      }
    }
    o += m * w; out[d[0]] = A; out['n_' + d[0]] = rows;
  });
  return out;
}

// half floats, for the height picture
var HB = new ArrayBuffer(4), HF = new Float32Array(HB), HU = new Uint32Array(HB);
function half(v) {
  if (v <= 0) return 0;
  HF[0] = v; var x = HU[0], e = ((x >> 23) & 255) - 112; if (e <= 0) return 0; if (e > 30) return 0x7bff;
  return (e << 10) | ((x >> 13) & 1023);
}

// ------------------------------------------------------------------ building walls: one instance a wall, 32 bytes
//   0 i16x4  x0 z0 x1 z1        16 u8x4  style tint seed building-flags      24 u16x2  metres along its straight run, the run's length
//   8 u16x4  y0 y1 main height, top height   20 u8x4  floor code, ground-floor code, floors, wall flags   28 u8x4  parapet (dm), run ends, number, wall seed
// A run is a line of walls that carry straight on (a facade cut up by its neighbours' heights): windows are spaced over
// the whole run, so they line up.
// (a building that a hand-made one stands in for, D.cut, keeps its place in the list but gets no walls and no roof. A cut is one
// building, { x, z: its tile from this one, b: its number }, or every building whose middle (bX, its footprint's) is in a circle, { x, z, r }, from this tile's middle)
function gone(D, dx, dz, b, x, z) { for (var i = 0; i < D.cut.length; i++) { var c = D.cut[i]; if (c.b == null ? Math.hypot(c.x - x, c.z - z) < c.r : c.b === b && c.x === dx && c.z === dz) return c.gone ? 2 : 1; } return 0; }   // (2: nothing stands there now, it shades nobody)
function skipped(t, D) {
  var S = null, b; if (!D.cut || !D.cut.length) return null;
  for (b = 0; b < t.n_bI; b++) { var g = gone(D, 0, 0, b, t.bX[b * 2] * Q, t.bX[b * 2 + 1] * Q); if (g) (S = S || {})[b] = g; }
  return S;
}
// the roofs of what a hand-made one stands in for, so that it gets the same: eight numbers each: x, z of its middle, height, m2, what it is covered with, its colour (landmarks.js)
function tops(t, D, ox, oz) {
  var A = [], b, k, i, j, r = 0, rv = 0, ri = 0; if (!D.skip) return new Float32Array(0);
  for (b = 0; b < t.n_bI; b++) for (k = 0; k < t.bC[b * 2 + 1]; k++, r++) {
    var n = t.rC[r * 2], m = t.rC[r * 2 + 1], a = 0, x = 0, z = 0;
    if (D.skip[b]) {
      for (i = 0; i < m; i += 3) { var p = (rv + t.rI[ri + i]) * 2, q = (rv + t.rI[ri + i + 1]) * 2, s = (rv + t.rI[ri + i + 2]) * 2, w = Math.abs((t.rX[q] - t.rX[p]) * (t.rX[s + 1] - t.rX[p + 1]) - (t.rX[q + 1] - t.rX[p + 1]) * (t.rX[s] - t.rX[p])) / 2; a += w; x += w * (t.rX[p] + t.rX[q] + t.rX[s]) / 3; z += w * (t.rX[p + 1] + t.rX[q + 1] + t.rX[s + 1]) / 3; }
      if (a * Q * Q > 6) A.push(ox + x / a * Q, oz + z / a * Q, t.rY[r] * Q, a * Q * Q, t.rK[r * 4], t.rK[r * 4 + 1], t.rK[r * 4 + 2], t.rK[r * 4 + 3]);
    }
    rv += n; ri += m;
  }
  return new Float32Array(A);
}
// what was put right after the tiles were made (assets/city/seen.bin): S = 5 bytes a building: its number, material, form, seed (which trim, how dark); nr: where a number stands in t.bI
function repaint(t, S, nr) { if (S) for (var i = 0; i < S.length; i += 5) { var b = S[i] | S[i + 1] << 8, k; if (nr) b = nr[b]; if (b == null || b >= t.n_bI) continue; k = b * 8; t.bI[k + 1] = S[i + 2]; t.bI[k] = S[i + 3]; t.bI[k + 2] = S[i + 4]; } }
function walls(t, D) {
  var N = t.n_wX, buf = new ArrayBuffer(N * 32), I = new Int16Array(buf), U = new Uint16Array(buf), B = new Uint8Array(buf), at = 0, ry = 0, b, i, j, k;
  for (b = 0; b < t.n_bI; b++) {
    var nw = t.bC[b * 2], nr = t.bC[b * 2 + 1], s = b * 8, style = t.bI[s], roofs = t.rY.subarray(ry, ry + nr); ry += nr;
    var run = new Float32Array(nw), len = new Float32Array(nw), first = 0, off = 0, ux = 0, uz = 0, px = 0, pz = 0, pl = 0;
    for (i = 0; i <= nw; i++) {
      var o = (at + i) * 4, x0, z0, dx, dz, L = 0, joined = false;
      if (i < nw) {
        x0 = t.wX[o]; z0 = t.wX[o + 1]; dx = t.wX[o + 2] - x0; dz = t.wX[o + 3] - z0; L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        var turn = dx * ux + dz * uz; joined = i > first && Math.abs(x0 - px) < 5 && Math.abs(z0 - pz) < 5 && (turn > 0.9995 || (turn > 0.92 && Math.min(L, pl) < 420));   // (a curved front is many short walls)
      }
      if (!joined) { for (j = first; j < i; j++) len[j] = off; first = i; off = 0; }
      if (i < nw) { run[i] = off; off += L; px = t.wX[o + 2]; pz = t.wX[o + 3]; ux = dx; uz = dz; pl = L; }
    }
    // the first and last walls of a loop may be one line too; leave those (a seam at a corner of a courtyard, never seen)
    for (i = 0; i < nw; i++) {
      var w = at + i, q = w * 16, e = w * 32, y1 = t.wY[w * 2 + 1], par = 0;
      for (k = 0; k < 4; k++) I[q + k] = t.wX[w * 4 + k];
      U[q + 4] = t.wY[w * 2]; U[q + 5] = y1; U[q + 6] = t.bH[b * 2]; U[q + 7] = t.bH[b * 2 + 1];
      for (k = 0; k < nr; k++) if (Math.abs(roofs[k] - y1) < 20) { par = 1; break; }
      B[e + 16] = style; B[e + 17] = t.bI[s + 1]; B[e + 18] = t.bI[s + 2]; B[e + 19] = t.bI[s + 3];
      B[e + 20] = t.bI[s + 4]; B[e + 21] = t.bI[s + 5]; B[e + 22] = t.bI[s + 6]; B[e + 23] = t.wF[w];
      U[q + 12] = Math.min(65535, run[i] * (D.far ? 2 : 1)); U[q + 13] = Math.min(65535, len[i] * (D.far ? 2 : 1));
      B[e + 28] = par ? D.par[style] : 0; B[e + 29] = (run[i] < 1 ? 1 : 0) | (run[i] + Math.hypot(t.wX[w * 4 + 2] - t.wX[w * 4], t.wX[w * 4 + 3] - t.wX[w * 4 + 1]) > len[i] - 2 ? 2 : 0) | (D.far ? 4 : 0);   // (4: a far square, whose places are in 1/32 m)
      B[e + 30] = b & 255; B[e + 31] = (w * 73 + 41) & 255;
    }
    if (D.skip && D.skip[b]) for (i = 0; i < nw; i++) B.fill(0, (at + i) * 32, (at + i) * 32 + 32);   // a wall of no size
    at += nw;
  }
  return buf;
}

// ------------------------------------------------------------------ roofs, undersides: 12 bytes a corner: i16x4 x y z (code), u8x4 colour (the root of twice the albedo), then 1 it
// looks up + 2 its places are in 1/32 m + 4 * its kind: 0 felt, 1 white or silver paint, 2 tiles or a deck, 3 gravel, 4 planted
function roofs(t, D) {
  var nv = 0, ni = 0, i, j, b;
  for (i = 0; i < t.n_rC; i++) { nv += t.rC[i * 2]; ni += t.rC[i * 2 + 1]; }
  for (i = 0; i < t.n_sC; i++) { nv += t.sC[i * 2]; ni += t.sC[i * 2 + 1]; }
  var buf = new ArrayBuffer(nv * 12), I = new Int16Array(buf), B = new Uint8Array(buf), X = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, x = 0, rv = 0, ri = 0, r = 0, gone = [];   // gone: roofs of buildings taken out, as triangles
  for (b = 0; b < t.n_bI; b++) for (var k = 0; k < t.bC[b * 2 + 1]; k++, r++) {
    var n = t.rC[r * 2], m = t.rC[r * 2 + 1], y = Math.min(32767, t.rY[r] >> 1);   // heights here in 1/32 m
    var a0 = t.rI[ri], a1 = t.rI[ri + 1], a2 = t.rI[ri + 2], cr = area(t.rX, rv, a0, a1, a2);
    if (D.skip && D.skip[b]) { if (t.n_sC) for (j = 0; j < m; j += 3) gone.push(rv + t.rI[ri + j], rv + t.rI[ri + j + 1], rv + t.rI[ri + j + 2]); m = 0; }   // (its corners stay, unused)
    for (j = 0; j < m; j += 3) { X[x++] = v + t.rI[ri + j]; X[x++] = v + t.rI[ri + j + (cr < 0 ? 1 : 2)]; X[x++] = v + t.rI[ri + j + (cr < 0 ? 2 : 1)]; }
    m = t.rC[r * 2 + 1];
    for (j = 0; j < n; j++, v++) { I[v * 6] = t.rX[(rv + j) * 2]; I[v * 6 + 1] = y; I[v * 6 + 2] = t.rX[(rv + j) * 2 + 1]; B[v * 12 + 8] = t.rK[r * 4 + 1]; B[v * 12 + 9] = t.rK[r * 4 + 2]; B[v * 12 + 10] = t.rK[r * 4 + 3]; B[v * 12 + 11] = (D.far ? 3 : 1) + 4 * t.rK[r * 4]; }
    rv += n; ri += m;
  }
  rv = ri = 0;
  for (i = 0; i < t.n_sC; i++) {
    n = t.sC[i * 2]; m = t.sC[i * 2 + 1]; y = t.sY[i] >> 1; cr = area(t.sX, rv, t.sI[ri], t.sI[ri + 1], t.sI[ri + 2]);
    if (!under(t, rv, ri, m, gone)) for (j = 0; j < m; j += 3) { X[x++] = v + t.sI[ri + j]; X[x++] = v + t.sI[ri + j + (cr < 0 ? 2 : 1)]; X[x++] = v + t.sI[ri + j + (cr < 0 ? 1 : 2)]; }
    for (j = 0; j < n; j++, v++) { I[v * 6] = t.sX[(rv + j) * 2]; I[v * 6 + 1] = y; I[v * 6 + 2] = t.sX[(rv + j) * 2 + 1]; B[v * 12 + 8] = 177; B[v * 12 + 9] = 175; B[v * 12 + 10] = 171; B[v * 12 + 11] = 0; }
    rv += n; ri += m;
  }
  return { v: buf, i: x < X.length ? X.slice(0, x) : X, n: nv };
}
// is this underside one of a building taken out? (the middle of its largest triangle lies under one of that building's roofs)
function under(t, o, ri, m, gone) {
  if (!gone.length) return false; var S = t.sX, R = t.rX, j, k, a, best = -1, x = 0, z = 0;
  for (j = 0; j < m; j += 3) { var p = o + t.sI[ri + j], q = o + t.sI[ri + j + 1], s = o + t.sI[ri + j + 2]; a = Math.abs(area(S, 0, p, q, s)); if (a > best) { best = a; x = (S[p * 2] + S[q * 2] + S[s * 2]) / 3; z = (S[p * 2 + 1] + S[q * 2 + 1] + S[s * 2 + 1]) / 3; } }
  for (j = 0; j < gone.length; j += 3) { var pos = 0, neg = 0; for (k = 0; k < 3; k++) { var g = gone[j + k] * 2, h = gone[j + (k + 1) % 3] * 2, d = (R[h] - R[g]) * (z - R[g + 1]) - (R[h + 1] - R[g + 1]) * (x - R[g]); if (d > 0) pos++; else if (d < 0) neg++; } if (!pos || !neg) return true; }
  return false;
}
function area(X, o, a, b, c) { var ax = X[(o + a) * 2], az = X[(o + a) * 2 + 1]; return (X[(o + b) * 2] - ax) * (X[(o + c) * 2 + 1] - az) - (X[(o + b) * 2 + 1] - az) * (X[(o + c) * 2] - ax); }

// ------------------------------------------------------------------ the ground: 12 bytes a corner: i16x4 x y z class*256+turn, i8x4 normal
// classes: 0 road 1 sidewalk 2 curb 3 lot 4 grass 5 path 6 plaza 7 parking 8 median 9 pier 10 court 11 dirt 12 turf 13 playground 14 pool 15 lake 16 track 17 boardwalk
var GY = [0, .15, .15, .15, .15, .15, .15, .02, .15, .15, .15, .15, .15, .15, .05, -.35, .15, .15];
// The tiles have an upright strip wherever the City's data has a curb or a sea wall, but not where a raised lot meets a parking lot, nor in
// a few other places: there you would look through a crack into the river. This finds them (K: what the ground is, kinds below): the outer
// edges of raised ground with something lower beside them and no strip on them yet. Gives [x0, z0, x1, z1, 0 curb 1 sea wall 2 lake] each
function seams(t, K) {
  var out = [], S = new Uint8Array(262144), D = Q * 2, i, j, r, rv = 0, ri = 0, a, c, x, z, n;
  for (i = 0; i < t.n_cX; i++) { if (t.gone && t.gone[i]) continue;   // where strips are, half a metre a cell, a cell wider all round
    var x0 = t.cX[i * 4] * D + 256, z0 = t.cX[i * 4 + 1] * D + 256, dx = t.cX[i * 4 + 2] * D + 256 - x0, dz = t.cX[i * 4 + 3] * D + 256 - z0; n = Math.ceil(Math.hypot(dx, dz) / 0.7) + 1;
    for (j = 0; j <= n; j++) { x = Math.floor(x0 + dx * j / n); z = Math.floor(z0 + dz * j / n); for (a = Math.max(0, x - 1); a <= x + 1 && a < 512; a++) for (c = Math.max(0, z - 1); c <= z + 1 && c < 512; c++) S[c * 512 + a] = 1; }
  }
  for (r = 0; r < t.n_gC; r++) {
    var m = t.gC[r * 2 + 1], y = t.flat[r] ? 0 : GY[t.gK[r * 2]], E; n = t.gC[r * 2];
    if (y >= 0.1) {
      E = new Map(); for (j = 0; j < m; j++) { a = t.gI[ri + j]; c = t.gI[ri + (j % 3 === 2 ? j - 2 : j + 1)]; var key = a < c ? a * 65536 + c : c * 65536 + a; E.set(key, (E.get(key) || 0) + 1); }
      for (j = 0; j < m; j++) {
        a = t.gI[ri + j]; c = t.gI[ri + (j % 3 === 2 ? j - 2 : j + 1)]; if (E.get(a < c ? a * 65536 + c : c * 65536 + a) !== 1) continue;   // (an edge of two triangles lies inside)
        var o = t.gI[ri + (j % 3 === 0 ? j + 2 : j - 1)], ax = t.gX[(rv + a) * 2], az = t.gX[(rv + a) * 2 + 1], bx = t.gX[(rv + c) * 2], bz = t.gX[(rv + c) * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 3) continue;
        if ((t.gX[(rv + o) * 2] - ax) * (bz - az) - (t.gX[(rv + o) * 2 + 1] - az) * (bx - ax) > 0) { x = ax; ax = bx; bx = x; z = az; az = bz; bz = z; }   // so that (dz, -dx) points away from the ground it belongs to
        var ux = (bz - az) / L * 0.9, uz = -(bx - ax) / L * 0.9, N = Math.max(1, Math.round(L * Q)), from = -1, was = -2, fresh = onNew(t, ax, az, bx, bz);
        for (var q = 0; q <= N; q++) {
          var now = -1; if (q < N) { var f = (q + 0.5) / N, px = (ax + (bx - ax) * f) * D + 256, pz = (az + (bz - az) * f) * D + 256, ix = Math.floor(px + ux), iz = Math.floor(pz + uz);
            if (ix >= 0 && iz >= 0 && ix < 512 && iz < 512 && (fresh || t.low && t.low[iz * 512 + ix] || !S[Math.min(511, Math.max(0, Math.floor(pz))) * 512 + Math.min(511, Math.max(0, Math.floor(px)))])) { var k = K[iz * 512 + ix]; if (k === 255) now = 1; else if (k !== 254 && (t.low && t.low[iz * 512 + ix] ? 0 : GY[k]) < y - 0.05) now = k === 15 ? 2 : 0; } }
          if (now !== was || q === N) { if (from >= 0 && was >= 0) out.push(Math.round(ax + (bx - ax) * from / N), Math.round(az + (bz - az) * from / N), Math.round(ax + (bx - ax) * q / N), Math.round(az + (bz - az) * q / N), was); from = q; was = now; }
        }
      }
    }
    rv += n; ri += m;
  }
  return out;
}
// where a strip of new road (STRIP) has run over a curb: what has road on both sides now goes, a metre at a time
function overrun(t, K) {
  var X = [], C = [], G = [], i, q; function road(x, z) { var a = Math.floor(x / 32 + 256), b = Math.floor(z / 32 + 256); return a >= 0 && b >= 0 && a < 512 && b < 512 ? K[b * 512 + a] === 0 : inNew(t, x, z); }   // (a curb can reach over the tile's border)
  for (i = 0; i < t.n_cX; i++) {
    var ax = t.cX[i * 4], az = t.cX[i * 4 + 1], bx = t.cX[i * 4 + 2], bz = t.cX[i * 4 + 3], g = t.gone ? t.gone[i] : 0, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 64)), px = L ? (bz - az) / L : 0, pz = L ? -(bx - ax) / L : 0, from = 0, at = [];
    if (g || t.cK[i] !== 0 || !L) { X.push(ax, az, bx, bz); C.push(t.cK[i]); G.push(g); continue; }
    for (q = 0; q < n; q++) { var x = ax + (bx - ax) * (q + 0.5) / n, z = az + (bz - az) * (q + 0.5) / n; at.push([24, -24].every(function (o) { return road(x + px * o, z + pz * o); }) && inNew(t, x, z)); }
    // (it ends where the new road begins, not at the last whole metre: else one looks through the crack into the river)
    var till = function (f, d) { for (var s = 0; s <= 14; s++) { var u = f + d * s * 4 / L; if (u < 0 || u > 1) return f; if (inNew(t, ax + (bx - ax) * u, az + (bz - az) * u)) return u; } return f; };
    for (q = 1; q <= n; q++) if (q === n || at[q] !== at[q - 1]) { if (!at[q - 1]) { var f0 = from ? till(from / n, -1) : 0, f1 = q < n ? till(q / n, 1) : 1; X.push(Math.round(ax + (bx - ax) * f0), Math.round(az + (bz - az) * f0), Math.round(ax + (bx - ax) * f1), Math.round(az + (bz - az) * f1)); C.push(0); G.push(0); } from = q; }
  }
  t.cX = new t.cX.constructor(X); t.cK = new t.cK.constructor(C); t.gone = new Uint8Array(G); t.n_cX = C.length;
}
function inNew(t, x, z) { return t.newRoad.some(function (q) { for (var h = 0; h < 4; h++) { var a = q[h], b = q[(h + 1) % 4]; if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < -40) return false; } return true; }); }
// does an edge of the ground lie on the border of such a strip? There is no curb there yet, however near the old one stands
function onNew(t, ax, az, bx, bz) {
  return !!t.newRoad && t.newRoad.some(function (q) { for (var h = 0; h < 4; h++) { var a = q[h], b = q[(h + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, u = (ax - a[0]) * dx + (az - a[1]) * dz, v = (bx - a[0]) * dx + (bz - a[1]) * dz; if (Math.abs((ax - a[0]) * dz - (az - a[1]) * dx) < 2 * l && Math.abs((bx - a[0]) * dz - (bz - a[1]) * dx) < 2 * l && Math.min(u, v) > -4 * l && Math.max(u, v) < l * l + 4 * l) return true; } return false; });
}
function ground(t, K) {
  var nv = 0, ni = 0, i, j; for (i = 0; i < t.n_gC; i++) { nv += t.gC[i * 2]; ni += t.gC[i * 2 + 1]; }
  if (K) { if (t.stripped) overrun(t, K); t.gone = new Uint8Array(t.n_cX); for (i = 0; i < t.n_cX; i++) if (t.cK[i] === 0 && (t.rim.length && rimmed(t, K, t.cX[i * 4], t.cX[i * 4 + 1], t.cX[i * 4 + 2], t.cX[i * 4 + 3]) || loose(t, K, t.cX[i * 4], t.cX[i * 4 + 1], t.cX[i * 4 + 2], t.cX[i * 4 + 3]) && !edging(t, i))) t.gone[i] = 1; }
  var nc = t.n_cX, more = K ? seams(t, K) : []; nc += more.length / 5; nv += nc * 4; ni += nc * 6;
  var buf = new ArrayBuffer(nv * 12), I = new Int16Array(buf), U = new Uint16Array(buf), N = new Int8Array(buf), X = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), v = 0, x = 0, rv = 0, ri = 0;
  for (i = 0; i < t.n_gC; i++) {
    var n = t.gC[i * 2], m = t.gC[i * 2 + 1], k = t.flat[i] ? t.flat[i] > 1 ? 19 : 0 : t.gK[i * 2], code = k * 256 + t.gK[i * 2 + 1], y = k === 19 ? 0 : Math.round(GY[k] * 64), cr = area(t.gX, rv, t.gI[ri], t.gI[ri + 1], t.gI[ri + 2]);
    for (j = 0; j < m; j += 3) { X[x++] = v + t.gI[ri + j]; X[x++] = v + t.gI[ri + j + (cr < 0 ? 1 : 2)]; X[x++] = v + t.gI[ri + j + (cr < 0 ? 2 : 1)]; }
    for (j = 0; j < n; j++, v++) { I[v * 6] = t.gX[(rv + j) * 2]; I[v * 6 + 1] = y; I[v * 6 + 2] = t.gX[(rv + j) * 2 + 1]; U[v * 6 + 3] = code; N[v * 12 + 9] = 127; }
    rv += n; ri += m;
  }
  // curb faces, sea walls, the lip of a lake: upright strips
  for (i = 0; i < nc; i++) {
    var e = (i - t.n_cX) * 5, own = e < 0, c = own ? t.cK[i] : more[e + 4], x0 = own ? t.cX[i * 4] : more[e], z0 = own ? t.cX[i * 4 + 1] : more[e + 1], x1 = own ? t.cX[i * 4 + 2] : more[e + 2], z1 = own ? t.cX[i * 4 + 3] : more[e + 3], L = Math.hypot(x1 - x0, z1 - z0) || 1; if (own && t.gone && t.gone[i]) x1 = x0, z1 = z0; var nx = Math.round((z1 - z0) / L * 127), nz = Math.round(-(x1 - x0) / L * 127);
    var lo = c === 0 ? 0 : c === 1 ? -192 : -23, hi = 10, q = [x0, lo, z0, x1, lo, z1, x1, hi, z1, x0, hi, z0];
    for (j = 0; j < 4; j++) { var g = v + j; I[g * 6] = q[j * 3]; I[g * 6 + 1] = q[j * 3 + 1]; I[g * 6 + 2] = q[j * 3 + 2]; U[g * 6 + 3] = (c === 0 ? 2 : 18) * 256 + (Math.round((Math.atan2(z1 - z0, x1 - x0) + 6.2832) * 40) % 250); N[g * 12 + 8] = nx; N[g * 12 + 10] = nz; }
    X[x++] = v; X[x++] = v + 1; X[x++] = v + 2; X[x++] = v; X[x++] = v + 2; X[x++] = v + 3; v += 4;
  }
  return { v: buf, i: X, n: nv };
}

// ------------------------------------------------------------------ paint on the road: 16 bytes a corner: i16x4 x z along across (1/64 m), u8x4 kind width phase -, i16x2 length -
function marks(t) {
  var n = t.n_mX, buf = new ArrayBuffer(n * 64), I = new Int16Array(buf), B = new Uint8Array(buf), X = new Uint16Array(n * 6), i, j;
  for (i = 0; i < n; i++) {
    var x0 = t.mX[i * 4], z0 = t.mX[i * 4 + 1], x1 = t.mX[i * 4 + 2], z1 = t.mX[i * 4 + 3], w = t.mK[i * 3 + 1] * 2 / 2, L = Math.hypot(x1 - x0, z1 - z0) || 1, px = -(z1 - z0) / L * w, pz = (x1 - x0) / L * w;
    for (j = 0; j < 4; j++) {
      var o = (i * 4 + j) * 8, b = (i * 4 + j) * 16, e = j === 1 || j === 2, s = j < 2 ? -1 : 1;
      I[o] = Math.round((e ? x1 : x0) + px * s); I[o + 1] = Math.round((e ? z1 : z0) + pz * s); I[o + 2] = e ? Math.min(32767, L) : 0; I[o + 3] = s * w;
      B[b + 8] = t.mK[i * 3]; B[b + 9] = t.mK[i * 3 + 1]; B[b + 10] = t.mK[i * 3 + 2]; B[b + 11] = (i * 37) & 255; I[o + 6] = Math.min(32767, L);
    }
    var v = i * 4, q = i * 6; X[q] = v; X[q + 1] = v + 1; X[q + 2] = v + 2; X[q + 3] = v; X[q + 4] = v + 2; X[q + 5] = v + 3;
  }
  return { v: buf, i: X, n: n * 4 };
}

// ------------------------------------------------------------------ the height picture: 256 x 256, a metre a step, in half floats and in 1/64 m
// (D.over: the roofs of the neighbours' buildings that reach into this tile, tools/city/over.js. cut: where a left-out building stood.
// own: whose roof it is, the building's number + 1; from 32768 on it is a neighbour's: from[(own - 32768) * 3] is its tile, from this one, and its number)
// The light's half floats keep the left-out buildings too: a hand-made one stands there, about as high, and it must shade its street
function heights(t, D) {
  var L = null, H = new Uint16Array(65536), own = new Uint16Array(65536), from = [], cut = null, rv = 0, ri = 0, r = 0, h, e, j, x, z;
  for (h = 0; h < t.n_bI; h++) for (e = 0; e < t.bC[h * 2 + 1]; e++, r++) {
    var n = t.rC[r * 2], m = t.rC[r * 2 + 1], y = t.rY[r], out = D.skip && D.skip[h]; if (out && !cut) cut = new Uint8Array(65536);
    for (j = 0; j < m; j += 3) {
      var a = (rv + t.rI[ri + j]) * 2, b = (rv + t.rI[ri + j + 1]) * 2, c = (rv + t.rI[ri + j + 2]) * 2;
      var ax = t.rX[a] * Q + 127.5, az = t.rX[a + 1] * Q + 127.5, bx = t.rX[b] * Q + 127.5, bz = t.rX[b + 1] * Q + 127.5, cx = t.rX[c] * Q + 127.5, cz = t.rX[c + 1] * Q + 127.5;
      var z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz))), z1 = Math.min(255, Math.floor(Math.max(az, bz, cz)));
      for (z = z0; z <= z1; z++) {
        var lo = 1e9, hi = -1e9, p, q, y0, y1;
        for (var s = 0; s < 3; s++) {
          p = s === 0 ? ax : s === 1 ? bx : cx; y0 = s === 0 ? az : s === 1 ? bz : cz; q = s === 0 ? bx : s === 1 ? cx : ax; y1 = s === 0 ? bz : s === 1 ? cz : az;
          if ((y0 <= z && y1 >= z) || (y1 <= z && y0 >= z)) { if (Math.abs(y1 - y0) < 1e-6) { lo = Math.min(lo, p, q); hi = Math.max(hi, p, q); } else { var w = p + (q - p) * (z - y0) / (y1 - y0); lo = Math.min(lo, w); hi = Math.max(hi, w); } }
        }
        for (x = Math.max(0, Math.ceil(lo)), hi = Math.min(255, hi); x <= hi; x++) { if (out) { cut[z * 256 + x] = 1; if (out === 2) continue; L = L || new Uint16Array(65536); if (L[z * 256 + x] < y) L[z * 256 + x] = y; } else if (H[z * 256 + x] < y) { H[z * 256 + x] = y; own[z * 256 + x] = h + 1; } }
      }
    }
    rv += n; ri += m;
  }
  if (D.over) {
    var O = D.over, V = new DataView(O.buffer, O.byteOffset, O.byteLength), o = 2;
    for (r = V.getUint16(0, true); r > 0; r--) {
      out = D.cut && D.cut.length && gone(D, V.getInt8(o), V.getInt8(o + 1), V.getUint16(o + 2, true), V.getInt16(o + 4, true) / 8, V.getInt16(o + 6, true) / 8); y = V.getUint16(o + 8, true); n = V.getUint16(o + 10, true); o += 12;
      if (out && !cut) cut = new Uint8Array(65536); h = 32768 + from.length / 3; from.push(V.getInt8(o - 12), V.getInt8(o - 11), V.getUint16(o - 10, true));
      for (; n > 0; n--, o += 3) for (j = O[o] * 256 + O[o + 1], x = j + O[o + 2]; j <= x; j++) { if (out) { cut[j] = 1; if (out === 2) continue; L = L || new Uint16Array(65536); if (L[j] < y) L[j] = y; } else if (H[j] < y) { H[j] = y; own[j] = h; } }
    }
  }
  var F = new Uint16Array(65536); for (j = 0; j < 65536; j++) { y = L && L[j] > H[j] ? L[j] : H[j]; if (y) F[j] = half(y * Q); }
  return { h: H, f: F, cut: cut, own: own, from: from };
}

// ------------------------------------------------------------------ houses over a road
// The City's model says how high a house hangs over the road that runs through it (its undersides), but some of its walls came down to the ground all the
// same, right across the lanes. Such a wall begins where the underside behind it does. DECK: the outline of a hand-made deck that carries houses (landmarks/fdr.js): its underside,
// then z, x from, x to, uptown first
var DECK = [[5.4, [-1088, 1931, 1950], [-1046, 1934.4, 1949], [-1004, 1932, 1946], [-940, 1928, 1945], [-892, 1928.5, 1945], [-874, 1929.4, 1946.4], [-852, 1928.4, 1946.4], [-828, 1924.4, 1942], [-804, 1917.8, 1938], [-780, 1909.8, 1933.2], [-756, 1902.2, 1925], [-730, 1896, 1917.5]]];
function carried(x, z) {
  for (var d = 0; d < DECK.length; d++) for (var i = 1; i + 1 < DECK[d].length; i++) { var a = DECK[d][i], b = DECK[d][i + 1], t = (z - a[0]) / (b[0] - a[0]); if (t >= 0 && t <= 1) return x > a[1] + (b[1] - a[1]) * t && x < a[2] + (b[2] - a[2]) * t ? DECK[d][0] : 0; }
  return 0;
}
// GATE: houses, bridges and plazas over a road where the rule above isn't enough: [x, z of a circle, its radius, underside, 1: a wall counts too when there is road on one side of it only, 2: always, how much wider than the road the gap is on each side]. The walls that begin in it are opened only where the road runs through
// them (`part`: piece by piece, cut after `walls` has made them) and the rest stays on the ground, as piers between the lanes. A house the City's model gives no underside gets one: its roof's own outline
var GATE = [
  [1834, -206, 26, 5.2], [1822, 222, 45, 5.2], [1822, 175, 45, 5.2], [1975, -1437, 45, 5.2], [2012, -1536, 40, 5.2, 0, 8], [2036, -1686, 40, 5, 1], [2053, -1738, 14, 5.2], [2068, -1857, 26, 5.2], [2065, -2017, 4.5, 5.2, 2], [2068, -2016, 45, 5.2, 1], [2038, -2084, 16, 4.6, 0, 6.5],   // the FDR Drive, from the United Nations to 71st Street
  [2184, -3022, 45, 5.2], [1960, 1430, 20, 5.2], [1964, 1540, 12, 5.2, 2], [2549, 2470, 30, 5.2], [2527, 2459, 30, 5.2],   // Gracie Square, Waterside, the power station's bridges
  [-1415, -2745, 75, 3.3], [668, 5920, 30, 4.7], [194, 4840, 30, 4.8], [140, 4861, 60, 5.2, 0, 4.2], [-742, -1607, 30, 3.3]];   // the boat basin's circle, the footbridge to Trinity Church, Independence Plaza, 65th Street
function gates(t, x0, z0) { return GATE.map(function (g) { return [g[0] - x0 - 128, g[1] - z0 - 128, g[2], g[3], g[4], g[5] || 1.2]; }).filter(function (g) { return Math.abs(g[0]) < 128 + g[2] && Math.abs(g[1]) < 128 + g[2]; }); }
function gateAt(G, x, z) { for (var i = 0; i < G.length; i++) if ((x - G[i][0]) * (x - G[i][0]) + (z - G[i][1]) * (z - G[i][1]) < G[i][2] * G[i][2]) return G[i]; return null; }
// (a triangle of three corners of X, 1/64 m, and a place in metres)
function inTri(X, u, x, z) { var s = 0, e; for (e = 0; e < 3; e++) { var a = u[e] * 2, b = u[(e + 1) % 3] * 2; s += (X[b] - X[a]) * (z * 64 - X[a + 1]) - (X[b + 1] - X[a + 1]) * (x * 64 - X[a]) >= 0 ? 1 : -1; } return Math.abs(s) === 3; }
function gated(t, K, G) {
  var C = [], Y = [], X = [], I = [], b, k, j, i, r = 0, rv = 0, ri = 0, w = 0, more = function (A, B) { var o = new A.constructor(A.length + B.length); o.set(A); o.set(B, A.length); return o; };
  function road(x, z) { var u = Math.floor((x + 128) * 2), v = Math.floor((z + 128) * 2); return u >= 0 && v >= 0 && u < 512 && v < 512 && K[v * 512 + u] === 0; }
  var S = []; for (i = 0; i < t.n_sC; i++) { for (j = 0; j < t.sC[i * 2 + 1]; j += 3) S.push([rv + t.sI[ri + j], rv + t.sI[ri + j + 1], rv + t.sI[ri + j + 2], t.sY[i]]); rv += t.sC[i * 2]; ri += t.sC[i * 2 + 1]; }
  function over(x, z) { for (var q = 0; q < S.length; q++) if (inTri(t.sX, S[q], x, z)) return S[q][3]; return 0; }
  t.part = []; rv = ri = 0;
  for (b = 0; b < t.n_bI; b++) {
    var P = [], bare = 0;
    for (j = 0; j < t.bC[b * 2]; j++, w++) {
      if (t.wY[w * 2] > 64) continue; var a = t.wX[w * 4] / 64, c = t.wX[w * 4 + 1] / 64, dx = t.wX[w * 4 + 2] / 64 - a, dz = t.wX[w * 4 + 3] / 64 - c, l = Math.hypot(dx, dz), top = t.wY[w * 2 + 1] / 64; if (l < 0.3) continue;
      var n = Math.ceil(l * 4), nx = dz / l * 0.8, nz = -dx / l * 0.8, from = -1, y = 0, wide = 1.2; for (i = 0; i <= n; i++) {
        var x = a + dx * (i + 0.5) / n, z = c + dz * (i + 0.5) / n, g = i < n && gateAt(G, x, z), r1 = g && road(x + nx, z + nz), r2 = g && road(x - nx, z - nz); if (g && !(g[4] === 2 || (g[4] ? r1 || r2 : r1 && r2))) g = null;
        if (g) { if (from < 0) { from = i; y = 0; wide = g[5]; } var u = over(x + nx, z + nz) || over(x - nx, z - nz); if (u) y = Math.max(y, u / 64); else if (!y) { y = -g[3]; } }
        else if (from >= 0) { if (y < 0) { y = -y; bare = Math.max(bare, y); } y = Math.max(1, Math.min(y, top - 0.6)); P.push([w, from * l / n - wide, i * l / n + wide, y, l]); from = -1; }
      }
    }
    P.forEach(function (p) { p[1] = p[1] < 0.6 ? 0 : p[1]; p[2] = p[2] > p[4] - 0.6 ? p[4] : p[2]; t.part.push(p); });
    for (k = 0; k < t.bC[b * 2 + 1]; k++, r++) {   // the underside of a house that has none
      var nv = t.rC[r * 2], ni = t.rC[r * 2 + 1]; if (bare) { C.push(nv, ni); Y.push(Math.round(Math.min(bare, t.rY[r] / 64 - 0.6) * 64)); for (i = 0; i < nv * 2; i++) X.push(t.rX[rv * 2 + i]); for (i = 0; i < ni; i++) I.push(t.rI[ri + i]); } rv += nv; ri += ni; }
  }
  if (C.length) { t.sC = more(t.sC, C); t.sY = more(t.sY, Y); t.sX = more(t.sX, X); t.sI = more(t.sI, I); t.n_sC += Y.length; }
}
// the walls' buffer with those pieces cut out of it. What is left of a wall keeps its place in the list, all other pieces go to the end, as rooms.js does it
function cut(t, buf) {
  if (!t.part || !t.part.length) return buf; var by = {}, extra = [], out, at; t.part.forEach(function (p) { (by[p[0]] = by[p[0]] || []).push(p); });
  Object.keys(by).forEach(function (w) {
    var src = buf.slice(w * 32, w * 32 + 32), L = [], s = 0, I0 = new Int16Array(src); if (!new Uint8Array(src).some(Boolean)) return;   // (a house a hand-made one stands in for)
    by[w].forEach(function (p) { if (p[1] - s > 0.3) L.push([s, p[1], 0]); L.push([Math.max(s, p[1]), p[2], p[3]]); s = p[2]; }); var l = by[w][0][4]; if (l - s > 0.3) L.push([s, l, 0]);
    L.map(function (q) { var c = src.slice(0), I = new Int16Array(c), U = new Uint16Array(c), B = new Uint8Array(c), e = B[29]; if (q[0] > 0) { I[0] = Math.round(I0[0] + (I0[2] - I0[0]) * q[0] / l); I[1] = Math.round(I0[1] + (I0[3] - I0[1]) * q[0] / l); U[6] = Math.min(65535, U[6] + Math.round(q[0] * 64)); e &= ~1; }
      if (q[1] < l) { I[2] = Math.round(I0[0] + (I0[2] - I0[0]) * q[1] / l); I[3] = Math.round(I0[1] + (I0[3] - I0[1]) * q[1] / l); e &= ~2; } B[29] = e; if (q[2]) U[4] = Math.round(q[2] * 64); return B; }).forEach(function (B, i) { if (i) extra.push(B); else new Uint8Array(buf, w * 32, 32).set(B); });
  });
  if (!extra.length) return buf; at = buf.byteLength; out = new Uint8Array(at + extra.length * 32); out.set(new Uint8Array(buf)); extra.forEach(function (B) { out.set(B, at); at += 32; }); return out.buffer;
}
function lift(t, K, x0, z0) {
  var U = [], rv = 0, ri = 0, i, j, b, w = 0, D = x0 > 1700 && x0 < 1960 && z0 > -1360 && z0 < -500;
  for (i = 0; i < t.n_sC; i++) { for (j = 0; j < t.sC[i * 2 + 1]; j += 3) U.push([rv + t.sI[ri + j], rv + t.sI[ri + j + 1], rv + t.sI[ri + j + 2], t.sY[i]]); rv += t.sC[i * 2]; ri += t.sC[i * 2 + 1]; }
  if (!U.length && !D) return 0; var n = 0;
  function road(x, z) { var X = Math.floor((x + 128) * 2), Z = Math.floor((z + 128) * 2); return X >= 0 && Z >= 0 && X < 512 && Z < 512 && K[Z * 512 + X] === 0; }
  function over(x, z) {
    x *= 64; z *= 64; for (var i = 0; i < U.length; i++) { var u = U[i], s = 0, e; for (e = 0; e < 3; e++) { var a = u[e] * 2, b = u[(e + 1) % 3] * 2, c = (t.sX[b] - t.sX[a]) * (z - t.sX[a + 1]) - (t.sX[b + 1] - t.sX[a + 1]) * (x - t.sX[a]); s += c >= 0 ? 1 : -1; } if (Math.abs(s) === 3) return u[3]; }
    return 0;
  }
  for (b = 0; b < t.n_bI; b++) for (j = 0; j < t.bC[b * 2]; j++, w++) {
    if (t.wY[w * 2] > 64) continue; var a = t.wX[w * 4] / 64, c = t.wX[w * 4 + 1] / 64, dx = t.wX[w * 4 + 2] / 64 - a, dz = t.wX[w * 4 + 3] / 64 - c, l = Math.hypot(dx, dz); if (l < 0.4) continue;
    var q = Math.max(2, Math.ceil(l * 2)), nx = dz / l, nz = -dx / l, r = 0, y = 0; for (i = 0; i < q; i++) { var x = a + dx * (i + 0.5) / q, z = c + dz * (i + 0.5) / q; if (road(x + nx * 0.8, z + nz * 0.8) && road(x - nx * 0.8, z - nz * 0.8)) { r++; y = y || over(x + nx * 0.8, z + nz * 0.8) || over(x - nx * 0.8, z - nz * 0.8); } }
    if (r < q * 0.5) y = 0; else if (!y && D) y = 1;
    if (D && (y === 1 || !y)) { r = 0; for (i = 0; i < q; i++) if (carried(x0 + 128 + a + dx * (i + 0.5) / q, z0 + 128 + c + dz * (i + 0.5) / q)) r++; y = r >= q * 0.5 ? DECK[0][0] * 64 : 0; }
    if (y && y < t.wY[w * 2 + 1]) { t.wY[w * 2] = y; n++; }
  }
  return n;
}

// ------------------------------------------------------------------ what the ground is: 512 x 512, half a metre a step, the class at each (254: under a building, 255: water)
// ground the City's map has wrong: the piece that holds a point becomes another kind [x, z, was, is]
var RELAY = [[-845, -2137.5, 4, 1], [2878, 3353, 8, 0], [1876, -3820, 8, 0], [1190, 5290, 8, 0], [2786, 3150, 8, 0], [1868, -3819, 8, 0], [2976, 3691, 8, 0], [2012, -1536, 8, 0], [2073, -2085, 8, 0], [2802, 3186, 8, 0], [2889, 3351, 8, 0], [2786, 3119, 8, 0], [2998, 3792, 8, 0]];   // the island round 72nd Street's subway house: paved, no lawn; and islands right across the lanes of the FDR Drive and its ramps (found by where lanes run over them): road
function relay(t, m) {
  var ox = m.tx * 256 + 128, oz = m.tz * 256 + 128; RELAY.forEach(function (f) {
    var x = (f[0] - ox) * 64, z = (f[1] - oz) * 64, r, j, rv = 0, ri = 0; if (Math.abs(x) > 8192 || Math.abs(z) > 8192) return;
    for (r = 0; r < t.n_gC; r++) { var n = t.gC[r * 2], c = t.gC[r * 2 + 1]; if (t.gK[r * 2] === f[2]) for (j = 0; j < c; j += 3) {
      var a = (rv + t.gI[ri + j]) * 2, b = (rv + t.gI[ri + j + 1]) * 2, d = (rv + t.gI[ri + j + 2]) * 2, s = function (p, q) { return (t.gX[q] - t.gX[p]) * (z - t.gX[p + 1]) - (t.gX[q + 1] - t.gX[p + 1]) * (x - t.gX[p]) >= 0; }, u = s(a, b); if (u === s(b, d) && u === s(d, a)) { t.gK[r * 2] = f[3]; break; } }
      rv += n; ri += c; }
  });
}
// a roadway the City's map doesn't show, as something lies over it: the drive's southbound side by Carl Schurz Park is under the park's promenade, and here its lanes ran over the lawn.
// The ground along the line becomes road [half its width (below nought: islands become road too), x, z, x, z ...]. Curbs come by themselves (seams)
// First Avenue before the United Nations, 42nd to 47th: the map has the lid of the tunnel under it as lots and lawns; measured on aerial photos
// Second Avenue between 36th and 37th: lots, islands and curbs of the tunnel's road, which runs below it
var STRIP = [[-10.5, 1421.4, 645, 1421.4, 669.6], [9.8, 1649.9, -118, 1650.2, -87, 1650.2, 128], [10.2, 1650.2, 127, 1651.4, 140, 1651.6, 188], [4.2, 1657.4, 187, 1658.6, 199],
  [-6.7, 351, 4299.3, 356.5, 4302.6, 361.5, 4307, 368.5, 4314.6, 374, 4323.3, 377.6, 4329.8, 380.2, 4336, 383.3, 4350, 384, 4361, 383, 4369, 380.6, 4378, 375.8, 4387.7, 369, 4396.7, 358, 4406],   // the road out of the Holland Tunnel, all of it a lot on the City's map
  [5, 2221.7, -3281, 2222, -3289.8, 2222.5, -3301.8, 2222.9, -3313.8, 2222.8, -3337.8, 2222.4, -3361.8, 2221.1, -3385.7, 2219, -3409.6, 2216.6, -3433.5, 2213.1, -3457.3, 2209.1, -3480.9, 2206.8, -3492.7, 2203.9, -3506.5, 2197.4, -3519.7, 2191.5, -3530.2, 2185.7, -3540.7],
  [5.3, 2193.3, -3526.6, 2189.2, -3534, 2185.1, -3541.3, 2181, -3548.6, 2176.9, -3556, 2172.8, -3563.3, 2168.6, -3570.5, 2163.9, -3577.4, 2159.1, -3584.4, 2153.8, -3590.8, 2148.2, -3597],   // where it leaves the park: a tongue of lawn lay across two lanes
  [3.4, 1822.1, 1014.2, 1819.5, 1005.6, 1816.9, 997, 1814.3, 988.4, 1811.7, 979.8, 1809.1, 971.2, 1806.5, 962.6, 1803.9, 954, 1801.5, 945.3, 1799.2, 936.7, 1797.5, 927.8, 1795.9, 919, 1794.3, 910.1, 1792.8, 901.3, 1791.2, 892.4, 1789.7, 883.6, 1788.2, 874.7],   // the service road down to 34th Street, all of it a plaza on the City's map
  // where the raised FDR Drive (tools/city/fdr.py) lies on the ground at its ends, as wide as the deck and its parapets
  [-6.1, 1214.3, 6435.8, 1219.2, 6429.2, 1224, 6422.6, 1228.5, 6415.7, 1232.9, 6408.8, 1237.2, 6401.8, 1241.3, 6394.7, 1245.3, 6387.6, 1249.2, 6380.3, 1252.9, 6373, 1256.6, 6365.7], [-6.1, 2752.9, 4472.9, 2759.7, 4468.3, 2766.4, 4463.6, 2773.2, 4458.9, 2779.9, 4454.2, 2786.6, 4449.6, 2793.4, 4444.9, 2800.1, 4440.2, 2806.8, 4435.5, 2813.6, 4430.8, 2820.3, 4426.1], [-6.1, 2834.4, 4403.6, 2827.6, 4408.2, 2820.7, 4412.7, 2813.9, 4417.3, 2807, 4421.9, 2800.2, 4426.5, 2793.4, 4431.2, 2786.6, 4435.8, 2779.8, 4440.4, 2773, 4445, 2766.2, 4449.7, 2759.4, 4454.3, 2752.6, 4459, 2745.8, 4463.6], [-6.1, 1254.2, 6347.3, 1251.3, 6354.8, 1248.3, 6362.2, 1245.4, 6369.7, 1242.5, 6377.1, 1239.6, 6384.6], [-6.1, 1811.5, 320.9, 1810.8, 328.9, 1810.2, 336.8, 1809.6, 344.8, 1809, 352.8, 1808.4, 360.8, 1807.8, 368.8, 1807.2, 376.7, 1806.5, 384.7, 1805.9, 392.7, 1805.1, 400.6, 1804.4, 408.6, 1803.5, 416.6, 1802.6, 424.5, 1801.7, 432.5, 1800.6, 440.4, 1799.6, 448.3, 1798.4, 456.2, 1797.2, 464.1, 1795.9, 472, 1794.7, 479.9, 1793.4, 487.8, 1792, 495.7, 1790.7, 503.6, 1789.3, 511.5, 1788, 519.4, 1786.6, 527.3, 1785.4, 535.2, 1784.1, 543.1, 1782.9, 551, 1781.8, 558.9, 1780.8, 566.8, 1779.8, 574.8, 1778.9, 582.7], [-6.1, 1918.7, 1335.5, 1919.5, 1343.4, 1920.2, 1351.4, 1920.7, 1359.4, 1921.1, 1367.4, 1921.4, 1375.4, 1921.6, 1383.4, 1921.8, 1391.4, 1922, 1399.4, 1922.1, 1407.4, 1922.4, 1415.4, 1922.7, 1423.4], [-6.1, 1933.4, 1556.6, 1933.3, 1548.6, 1933.3, 1540.5, 1933.4, 1532.5, 1933.4, 1524.4, 1933.5, 1516.4, 1933.6, 1508.4, 1933.7, 1500.3, 1933.8, 1492.3, 1933.9, 1484.3, 1934, 1476.2, 1934.1, 1468.2, 1934.2, 1460.2, 1934.2, 1452.1, 1934.2, 1444.1, 1934.3, 1436, 1934.2, 1428, 1934.1, 1420, 1934, 1411.9, 1933.8, 1403.9, 1933.5, 1395.9, 1933.2, 1387.8, 1932.8, 1379.8, 1932.3, 1371.8, 1931.8, 1363.8, 1931.2, 1355.7, 1930.5, 1347.7, 1929.7, 1339.7, 1928.9, 1331.7, 1927.9, 1323.8, 1926.8, 1315.8, 1925.7, 1307.8, 1924.4, 1299.9, 1923.1, 1292, 1921.6, 1284.1, 1920, 1276.2, 1918.4, 1268.3, 1916.6, 1260.5, 1914.7, 1252.7, 1912.8, 1244.9, 1910.7, 1237.1, 1908.6, 1229.3, 1906.4, 1221.6, 1904.1, 1213.9, 1901.7, 1206.3, 1899.3, 1198.6, 1896.7, 1191, 1894.2, 1183.3, 1891.6, 1175.7, 1888.9, 1168.2, 1886.2, 1160.6, 1883.5, 1153, 1880.7, 1145.5, 1878, 1137.9], [-6.1, 1790.7, 578.6, 1791.6, 570.7, 1792.6, 562.7, 1793.7, 554.8, 1794.9, 546.9, 1796.2, 539, 1797.6, 531.1, 1799.1, 523.2, 1800.6, 515.4, 1802.2, 507.6, 1803.8, 499.7, 1805.5, 491.9, 1807.2, 484.1], [-6.1, 2630.2, 2319.5, 2626.6, 2312.5, 2622.9, 2305.5, 2619.2, 2298.5, 2615.4, 2291.6, 2611.6, 2284.7, 2607.6, 2277.9, 2603.4, 2271.2, 2599.2, 2264.5, 2594.8, 2258, 2590.2, 2251.6, 2585.4, 2245.3, 2580.5, 2239.1, 2575.4, 2233.1, 2570.1, 2227.3, 2564.6, 2221.6, 2559, 2216, 2553.1, 2210.7, 2547.1, 2205.6, 2541, 2200.7, 2534.6, 2196, 2528.2, 2191.4, 2521.6, 2187.1, 2514.8, 2183, 2508, 2179.1, 2501, 2175.4, 2493.9, 2171.9, 2486.8, 2168.6, 2479.5, 2165.5], [-6.1, 1935.4, 1587, 1934.1, 1576.1], [-6.1, 1923, 1576.1, 1924, 1587.1], [-6.1, 2469.7, 2174.3, 2477.1, 2177.4, 2484.5, 2180.6, 2491.7, 2184, 2498.9, 2187.7, 2506, 2191.5, 2512.9, 2195.6, 2519.7, 2199.9, 2526.3, 2204.4, 2532.8, 2209.1, 2539.2, 2214.1, 2545.3, 2219.3, 2551.2, 2224.7, 2557, 2230.3, 2562.5, 2236.1, 2567.8, 2242.1, 2573, 2248.3, 2577.9, 2254.7, 2582.6, 2261.2, 2587.2, 2267.8, 2591.5, 2274.6, 2595.8, 2281.4, 2599.9, 2288.3, 2603.9, 2295.2, 2607.9, 2302.2, 2611.8, 2309.3, 2615.7, 2316.3, 2619.6, 2323.3],
  [5, 1685, 232.3, 1671, 232.1, 1663.5, 232], [1.7, 1826.1, 250.6, 1825.9, 256, 1825.6, 261.4],   // where Exit 9's ramp comes down to First Avenue (tools/city/fdrramps.py): a lot, and the avenue's sidewalk ran across its mouth
  // the first metres of its exits and entrances, straight from the map's lines: half as wide as their lanes and 1.9 m
  [-9.1, 1197.2, 6420.1, 1202.7, 6414.6, 1208.3, 6409, 1213.9, 6403.5, 1219.5, 6398, 1225.1, 6392.4, 1230.7, 6386.9, 1236.3, 6381.3], [-3.6, 2834.5, 4404.5, 2827.4, 4405.4, 2820.3, 4406.3, 2813.2, 4407.2], [-4.8, 1810.5, 320.5, 1807, 328.8, 1803.6, 337.1, 1801.3, 346, 1800.3, 355, 1799.2, 363.9, 1798.2, 372.9, 1797.2, 381.8, 1796.2, 390.8, 1795.2, 399.7, 1794.2, 408.6, 1793.2, 417.6], [-3.2, 1923, 1423.7, 1920.5, 1415.2, 1918.1, 1406.7, 1915.7, 1398.2, 1913.3, 1389.7, 1912.6, 1381, 1912.5, 1372.1, 1912.3, 1363.3, 1911.7, 1354.5, 1910.9, 1345.6, 1910.1, 1336.8, 1908.9, 1328.1, 1907.5, 1319.3, 1906.1, 1310.6, 1904.4, 1301.9, 1902.3, 1293.3, 1900.3, 1284.7, 1898, 1276.1, 1895.3, 1267.7, 1892.7, 1259.2, 1889.7, 1250.9, 1886.3, 1242.7, 1882.9, 1234.6, 1879.5, 1226.4, 1876.1, 1218.2, 1872.7, 1210.1, 1869, 1202], [-3.3, 1932.1, 1556.1, 1935.2, 1547.9, 1938.3, 1539.7, 1939.2, 1531.5, 1939.6, 1522.8, 1940.1, 1514, 1940.5, 1505.3, 1941, 1496.5, 1941.4, 1487.8, 1941.9, 1479, 1942.3, 1470.3, 1942.8, 1461.5, 1943.2, 1452.8, 1943.7, 1444], [-3.4, 1808, 483.8, 1807.3, 492.5, 1806.6, 501.3, 1805.9, 510.1, 1805.2, 518.8, 1804.5, 527.6, 1803.7, 536.4, 1803, 545.2, 1802.3, 553.9, 1801.5, 562.7, 1800.7, 571.5], [-3.6, 2630.3, 2319.5, 2628.4, 2311.3, 2626.6, 2303.1, 2624.8, 2295, 2621.9, 2287.1, 2618.6, 2279.4, 2614.9, 2271.9, 2611.1, 2264.5, 2607.3, 2257], [-1.9, 2619.3, 2324.6, 2614.4, 2317.3, 2609.5, 2310, 2604.6, 2302.6, 2599.8, 2295.3, 2594.9, 2288, 2590, 2280.7, 2585.5, 2273, 2581.2, 2265.5, 2575.4, 2258.9, 2569.7, 2252.2, 2563.9, 2245.6, 2558.1, 2238.9, 2551.8, 2233.1, 2545, 2227.4, 2538.3, 2221.7, 2531.6, 2216, 2524.9, 2210.6, 2517.3, 2206, 2509.8, 2201.5, 2502.2, 2197, 2494.3, 2193.5, 2486.1, 2190.2, 2478, 2187, 2469.8, 2183.7, 2461.6, 2180.5, 2453.4, 2177.2], [-1.9, 1213.6, 6435, 1218.8, 6430.8, 1224, 6426.6, 1229.2, 6422.5],
  // the rest of the drive's lanes that lay on pavement, lawn, islands or a car park (tests/cars-ground.js LINES=1)
  [-3.3, 1790.7, -4366.4, 1784.6, -4360.6, 1778.6, -4354.8, 1774.6, -4349.5, 1770.3, -4342.3, 1766.1, -4335, 1761.9, -4327.8, 1757.7, -4320.6, 1753.5, -4313.3], [-1.5, 2813.5, 4405.1, 2819.1, 4400.9, 2824.6, 4396.7, 2830.2, 4392.5], [-4.5, 2804.3, 3139.3, 2800.6, 3131.1, 2795.4, 3125.3, 2789.5, 3118.4, 2783.6, 3111.6], [-1.5, 1201.2, 6411.3, 1198, 6414.5, 1194.8, 6417.7], [-6.2, 2963.2, 3620.7, 2960.5, 3612.6, 2957.9, 3604.5, 2955.2, 3596.4, 2952.5, 3588.3, 2949.8, 3580.2, 2947.4, 3572.2, 2945.2, 3564, 2943, 3555.7, 2940.7, 3547.5, 2938.5, 3539.2, 2936.3, 3531, 2934.1, 3522.8, 2931.9, 3514.5, 2929.7, 3506.3, 2927.5, 3498, 2925.2, 3489.8, 2923, 3481.6], [-1.5, 1240.1, 6413.7, 1243.7, 6410.8, 1247.2, 6408], [-1.5, 2459.5, 2142.7, 2452.1, 2140.2, 2444.4, 2138.1, 2436.9, 2136.2, 2429.3, 2134.3, 2421.9, 2132.3], [-4.9, 2970.9, 3654.6, 2971.2, 3663.2, 2971.6, 3671.8, 2971.9, 3680.3, 2972.3, 3688.9, 2972.6, 3697.5, 2973, 3706.1, 2973.6, 3714.4, 2974.3, 3723, 2975.1, 3731.5, 2975.8, 3740.1, 2976.5, 3748.6, 2977.3, 3757.2, 2978.3, 3765.3, 2979.7, 3773.8, 2980.8, 3782.6, 2981.8, 3791.1], [-3.2, 2101.6, -2325.1, 2099.1, -2317.4, 2096.6, -2309.8, 2095.7, -2303.1, 2094.8, -2295.1, 2093.9, -2287.1, 2093, -2279.2, 2092.1, -2271.2, 2091.2, -2263.2, 2090.3, -2255.2], [-3, 1899.1, -3831.7, 1892.7, -3831.3, 1884.8, -3829.3], [-3, 1935.3, -3812.8, 1928.8, -3816.6, 1922.2, -3820.4, 1915.6, -3824.2, 1909, -3828, 1902.4, -3831.9], [-1.5, 1830.4, -3923.2, 1825.7, -3930.9, 1820.9, -3938.5], [-3, 1958.5, 1548.3, 1958.7, 1539.3, 1958.9, 1530.3, 1959.1, 1521.3, 1959.1, 1512.3, 1959, 1503.3, 1958.9, 1494.3, 1959.1, 1485.3, 1959.3, 1476.3, 1959.5, 1467.3, 1959.7, 1458.3, 1959.9, 1449.3, 1960.1, 1440.3, 1960.3, 1431.3, 1960.4, 1422.4, 1959.7, 1413.4, 1958.9, 1404.4, 1958.1, 1395.5, 1957.3, 1386.5, 1956.5, 1377.5], [-3, 1784.6, 789.1, 1784.2, 780.6, 1783.8, 772.2, 1783.4, 763.7, 1783, 755.2], [-1.5, 1773.7, 729.2, 1771.5, 722, 1769.2, 714.9], [-1.5, 2003.8, -1501.7, 2006.1, -1510.3, 2008.3, -1518.9, 2010.5, -1527.4, 2012.7, -1536, 2014.9, -1544.6, 2017.1, -1553.2, 2019.2, -1561.8, 2021.3, -1570.4, 2023, -1578.9, 2024.8, -1587.6, 2026.5, -1596.3, 2028.3, -1605, 2030, -1613.6, 2031.8, -1622.3, 2033.5, -1631, 2035.3, -1639.7, 2037, -1648.4, 2038.8, -1657.1, 2040.5, -1665.8, 2042.3, -1674.5, 2044, -1683.2, 2045.7, -1691.9, 2047.5, -1700.5, 2049.2, -1709.2, 2051, -1717.9, 2052.6, -1726.3, 2053.7, -1735.1, 2054.8, -1743.9, 2055.9, -1752.7, 2057.1, -1761.5, 2058.2, -1770.3, 2059.3, -1779.1, 2060.4, -1787.9, 2061.2, -1796.5, 2061.9, -1805.3, 2062.5, -1814.1, 2063.2, -1823, 2063.8, -1831.8, 2064.4, -1840.7, 2065.1, -1849.5, 2066, -1858.5, 2067, -1867.3, 2067.9, -1876, 2068.8, -1884.9, 2069.6, -1893.7, 2070.4, -1902.5, 2071.2, -1911.3, 2072.1, -1920.2, 2072.9, -1929, 2073.7, -1937.8, 2074.5, -1946.6, 2075.3, -1955.5, 2076.1, -1964.3, 2077, -1973.1, 2077.8, -1982, 2078.6, -1990.8, 2079.4, -1999.6, 2080.2, -2008.4, 2081, -2017.2], [-1.5, 2788, 3159.7, 2786, 3155.1, 2784, 3150.5], [-3, 1788.9, 874.6, 1788.5, 866.2, 1788.1, 857.7, 1787.6, 849.3, 1787.2, 840.9, 1786.8, 832.4, 1786.3, 824, 1785.9, 815.6, 1785.5, 807.1, 1785, 798.7], [-1.5, 2124.9, -2674.8, 2125.9, -2683.2, 2126.8, -2691.5, 2127.8, -2699.9, 2128.8, -2708.2, 2129.7, -2716.6], [-1.5, 1977.8, -1475.3, 1975.4, -1470.6, 1973.1, -1465.9], [-4.8, 2064.6, -1879.7, 2063, -1888.1, 2062.1, -1895.4, 2062.7, -1904, 2063.3, -1912.6, 2063.9, -1921.2, 2064.5, -1929.8, 2065, -1938.4, 2065.6, -1947, 2066.2, -1955.6, 2066.8, -1964.2, 2067.3, -1972.8, 2067.9, -1981.4, 2068.5, -1990, 2069.1, -1998.6, 2069.6, -2007.2], [-2.9, 2066.3, -2007.4, 2066.9, -2016.2, 2067.5, -2025, 2068.1, -2033.8, 2068.7, -2042.6, 2069.4, -2051.4, 2070, -2060.1, 2070.6, -2068.9, 2071.2, -2077.7, 2071.9, -2086.5], [-5, 1867.2, -638.9, 1874.7, -643.6, 1880.6, -651.8, 1883.1, -658.7], [-1.5, 1857.7, 1045.1, 1854.3, 1037, 1849.2, 1030.9, 1844.2, 1024.8, 1839.1, 1018.7, 1831.1, 1014.4, 1823.7, 1011.6], [-4.8, 1853.3, -392.7, 1855.8, -400.9, 1858.2, -409.1, 1860.7, -417.3, 1863.1, -425.5, 1865.6, -433.7, 1868.1, -441.9, 1870.5, -450.1], [-1.5, 1798.7, 926.4, 1797.3, 918.5, 1795.9, 910.6, 1794.5, 902.7, 1793.1, 894.9, 1791.8, 887, 1790.4, 879.1], [-4.5, 1795.1, 864.2, 1798.8, 856.2, 1801.9, 848.2, 1801.4, 839.4, 1800.9, 830.6, 1800.4, 821.9, 1799.9, 813.1, 1799.4, 804.3, 1796.7, 796.5, 1790.6, 790.3], [-1.5, 2978.9, 3622.3, 2977.1, 3613.7, 2975.3, 3605.2, 2973.5, 3596.7, 2971.8, 3588.1, 2970, 3579.6, 2968.3, 3570.9, 2966.3, 3562.4, 2964.2, 3553.9, 2962.2, 3545.4, 2960.2, 3536.9, 2958.2, 3528.4, 2956.2, 3519.9, 2954.2, 3511.5, 2952.2, 3503, 2950.2, 3494.5, 2948.2, 3486, 2946.2, 3477.5, 2943.3, 3468.5], [-2.8, 2773.1, 3113.2, 2776.1, 3121, 2779, 3128.7, 2781.9, 3136.4, 2784.9, 3144.2, 2787.8, 3151.9, 2790.8, 3159.6, 2793.7, 3167.3, 2796.7, 3175.1, 2799.6, 3182.8, 2802.6, 3190.5, 2805.5, 3198.3], [-1.5, 2133.9, -2655.9, 2134.8, -2664.2, 2135.7, -2672.6, 2136.6, -2680.9, 2137.5, -2689.2, 2138.4, -2697.6, 2139.4, -2705.8, 2140.3, -2714.1, 2141.3, -2722.5], [-3.2, 2980.7, 4296.4, 2986.1, 4289.3, 2991, 4281.6, 2995.6, 4273.9, 3000.1, 4266.2, 3004.8, 4258.2, 3008.3, 4250, 3011.8, 4241.7, 3015.4, 4233.3, 3018, 4224.8, 3020.6, 4216.2, 3023.2, 4207.5, 3025.2, 4198.8, 3027.2, 4190, 3029, 4181.1, 3030.3, 4172.3, 3031.6, 4163.4, 3032.6, 4154.4, 3033.2, 4145.4, 3033.9, 4136.5, 3034.1, 4127.4, 3034.2, 4118.4, 3034, 4109.5, 3033.5, 4100.4, 3032.4, 4091.5, 3031.3, 4082.6, 3030.3, 4073.7, 3029.2, 4064.8, 3028.2, 4055.9, 3027.1, 4047, 3026.1, 4038.1, 3025, 4029.2, 3024, 4020.3, 3022.9, 4011.4, 3021.7, 4002.5, 3020.5, 3993.6, 3019.3, 3984.7, 3018.1, 3975.8, 3016.9, 3967, 3015.6, 3958.1, 3014.4, 3949.2, 3013.2, 3940.3, 3012, 3931.4, 3010.8, 3922.6, 3009.5, 3913.7, 3008.3, 3904.8, 3007.1, 3895.9, 3005.9, 3887.1, 3004.7, 3878.2, 3007.6, 3870.9],
  [-1.5, 2807, 3138.1, 2803.9, 3131.2, 2799.6, 3125.6], [-1.5, 1201.2, 6411.3, 1198, 6414.5, 1194.8, 6417.7], [-1.5, 2313.9, 2097.9, 2309.6, 2102.3, 2305.6, 2106.8], [-1.5, 2309.4, 2115.9, 2308.9, 2121.8, 2308.4, 2127.8], [-1.5, 1993.4, -1459.6, 1995.5, -1467.5], [-1.5, 2984.5, 3853.1, 2985.4, 3860], [-1.5, 3003.6, 4019.9, 3000, 4015.2, 2996.1, 4010.6], [-1.5, 2163.6, -3587.9, 2166.7, -3582.8, 2169.9, -3577.7], [-1.5, 1832.3, -318.2, 1828.7, -322.9, 1823.9, -327.2], [-1.5, 1799.9, 277.7, 1799.6, 271.8, 1798.3, 265.9], [-1.5, 2990.4, 3802.9, 2989.3, 3796.4], [-1.5, 2218.6, -3277.9, 2218.8, -3284.9], [-1.5, 1988.5, -3764, 1983.2, -3768.7],
  // >>> the FDR Drive on the ground: written by tools/city/drive.py
  [-11.3,2820.8,4419.4,2834.9,4410.0,2848.1,4401.0,2862.2,4391.4,2875.4,4382.4,2894.5,4369.6,2901.9,4364.4,2907.6,4360.3,2912.4,4356.7,2915.6,4354.2,2927.1,4344.5,2930.9,4341.2,2934.6,4337.8,2938.3,4334.4,2941.9,4330.8,2946.1,4326.5,2950.2,4322.0,2958.2,4313.1,2961.4,4309.3,2967.8,4301.5,2969.6,4299.1,2975.5,4290.9,2982.1,4280.8,2988.4,4270.6,2993.0,4262.8,2995.9,4257.6,3001.6,4245.9,3005.7,4236.8,3007.6,4232.2,3009.9,4226.6,3012.0,4221.0,3013.6,4216.3,3014.9,4212.5,3018.3,4201.0,3020.3,4194.2,3021.5,4189.4,3023.2,4182.6,3024.4,4176.7,3025.4,4171.8,3026.2,4166.9,3027.2,4160.0,3027.8,4155.0,3028.6,4147.1,3029.2,4140.1,3029.6,4135.2,3029.9,4129.2,3030.1,4122.2,3030.1,4116.1,3029.9,4105.1,3029.6,4100.0,3029.0,4092.0,3027.3,4078.2,3025.6,4066.3,3023.6,4050.4,3022.7,4043.5,3020.9,4029.6,3019.4,4017.7,3017.8,4005.8,3016.2,3993.9,3015.4,3986.9,3013.1,3970.1,3011.0,3954.2,3008.9,3938.4,3007.0,3923.5,3005.9,3916.6,3003.2,3895.8,3002.3,3889.9,3001.2,3881.0,2999.6,3869.1,2998.4,3859.1,2998.0,3858.2,2996.5,3844.3,2996.2,3843.3,2993.8,3824.4,2991.4,3805.6,2988.8,3786.8,2986.3,3769.0,2984.9,3759.1,2982.9,3743.2,2981.0,3728.3,2978.9,3712.4,2976.9,3697.6,2975.2,3684.7,2973.6,3672.8,2970.9,3653.0,2969.3,3640.1,2968.0,3629.2,2967.4,3625.2,2966.2,3618.3,2965.3,3612.4,2962.6,3595.6,2961.0,3586.7,2959.6,3578.8,2958.0,3571.0,2958.0,3570.0,2954.8,3555.3,2953.4,3548.4,2949.6,3531.9,2946.4,3519.3,2943.5,3507.6,2940.8,3498.0,2938.9,3491.2,2935.9,3480.6,2934.2,3474.8,2928.8,3457.6,2924.1,3443.4,2918.9,3428.2,2913.4,3413.2,2905.8,3393.6,2903.5,3388.1,2902.3,3385.3,2899.9,3380.9,2899.1,3379.1,2891.1,3359.6,2888.6,3353.1,2886.5,3346.4,2885.0,3342.6,2883.7,3339.9,2880.9,3334.6,2879.6,3331.9,2870.3,3310.9,2861.0,3289.8,2855.9,3277.9,2851.1,3266.9,2848.3,3260.5,2841.2,3243.9,2836.8,3233.9,2832.1,3222.8,2827.2,3211.8,2822.4,3200.8,2819.5,3194.5,2812.7,3178.9,2809.8,3172.5,2804.9,3161.6,2798.1,3146.0,2795.3,3139.5,2792.1,3132.2,2791.5,3131.4,2781.7,3109.5,2773.6,3091.2,2766.1,3073.8,2759.4,3057.0,2757.6,3052.4,2755.6,3046.7,2751.7,3035.4,2749.3,3027.8,2747.3,3021.1,2745.1,3013.4,2743.2,3005.6,2741.6,2998.8,2739.3,2988.1,2737.2,2977.3,2735.8,2968.4,2734.7,2960.5,2733.9,2953.5,2733.1,2945.5,2731.8,2928.6,2730.8,2912.6,2729.8,2896.6,2729.5,2889.6,2728.6,2875.7,2727.8,2861.7,2727.4,2854.7,2726.4,2837.7,2725.5,2821.8,2724.5,2804.8,2723.6,2789.8,2722.9,2776.8,2722.3,2764.8,2721.4,2753.9,2720.5,2738.9,2719.7,2724.9,2718.5,2708.0,2717.7,2693.0,2717.0,2678.0,2715.8,2659.0,2714.6,2642.1,2713.5,2626.1,2712.4,2613.2,2711.3,2601.2,2710.2,2591.3,2708.8,2579.3,2708.2,2574.4,2705.8,2556.5,2705.3,2553.6,2705.1,2552.6,2704.1,2544.6,2702.3,2532.8,2700.1,2521.0,2698.8,2515.1,2696.3,2504.4,2693.8,2494.7,2690.9,2484.1,2689.4,2479.4,2686.0,2468.9,2683.3,2461.3,2679.7,2452.0,2677.0,2445.6,2668.9,2426.2,2660.8,2406.8,2658.0,2400.4,2652.2,2386.6,2646.4,2372.7,2643.7,2366.3,2635.1,2346.0,2626.5,2325.8],
  [-5.7,1934.2,1572.0,1934.0,1564.0,1933.7,1557.0],
  [-5.7,1922.7,1572.3,1922.5,1563.3,1922.4,1553.2,1922.4,1540.2,1922.5,1527.2,1922.4,1504.1,1922.4,1487.1,1922.4,1470.1,1922.5,1453.1,1922.5,1436.1,1922.5,1424.2],
  [-5.7,1805.8,483.7,1808.6,469.0,1811.1,455.2,1814.5,435.5,1816.3,423.6,1818.9,403.8,1820.2,392.9,1820.9,384.9,1822.6,362.0,1824.0,340.1,1825.1,327.6,1825.5,321.7,1826.9,301.7,1828.3,277.8,1829.3,262.8,1830.1,249.7,1830.5,240.6,1830.9,218.6,1831.4,205.8,1832.2,187.8,1832.9,171.8,1833.7,155.9,1834.5,139.9,1835.2,123.9,1836.0,107.9,1836.8,90.9,1837.5,75.9,1838.4,54.9,1839.3,34.0,1840.5,12.0,1841.5,-10.0,1842.6,-33.0,1843.6,-54.9,1844.7,-73.9,1845.8,-91.8,1846.6,-103.7,1847.6,-116.6,1848.8,-129.6,1850.2,-143.5,1852.4,-164.3,1854.5,-183.1,1857.4,-206.9,1858.3,-212.8,1860.2,-224.7,1861.0,-230.7,1863.3,-253.5,1864.4,-263.3,1866.8,-283.1,1869.0,-300.9,1871.4,-319.8,1873.5,-336.7,1875.9,-357.6,1878.2,-377.4,1879.7,-391.4,1880.9,-405.4,1882.5,-424.4,1883.3,-435.4,1883.9,-446.5,1884.5,-457.6,1885.1,-474.7,1885.6,-489.7,1886.0,-502.8,1886.4,-516.8,1886.9,-529.8,1887.6,-542.7,1888.5,-556.6,1890.1,-575.5,1891.6,-593.4,1893.1,-611.3,1894.6,-629.3,1896.1,-647.2,1897.3,-659.0,1898.3,-667.8,1899.5,-675.6,1901.0,-684.3,1903.3,-696.9],
  [-5.7,1841.3,-249.7,1842.2,-257.8,1843.1,-264.8,1845.6,-281.7,1847.9,-297.6,1849.4,-308.5,1851.1,-322.3,1852.9,-336.2,1855.0,-354.0,1857.0,-370.9,1859.0,-386.8,1861.6,-405.5,1863.9,-422.4,1867.1,-445.0,1869.0,-459.8,1870.6,-475.6,1872.1,-491.6,1873.5,-507.5,1874.7,-523.4,1876.0,-541.4,1877.2,-558.5,1878.8,-577.4,1880.3,-595.4,1881.8,-614.3,1883.2,-631.2,1884.6,-647.2,1885.9,-661.2,1887.1,-671.3,1888.7,-681.4,1891.8,-698.3,1892.9,-703.3,1894.1,-708.3],
  [-1.6,1861.6,-366.3,1863.7,-384.2,1865.5,-397.1,1867.3,-409.9,1869.0,-420.8,1870.1,-429.7,1873.1,-449.5,1874.1,-457.4,1874.7,-462.4,1875.6,-472.3,1876.2,-479.3,1878.2,-503.2,1879.7,-522.1,1881.2,-540.1,1882.1,-552.1,1883.9,-573.0,1885.8,-596.9,1886.5,-603.9,1887.5,-617.8,1888.6,-631.8,1889.1,-639.8,1891.3,-662.7,1892.5,-670.6,1893.8,-679.5,1895.1,-686.4,1897.6,-698.1,1899.8,-706.8],
  [-1.6,1929.0,1588.1,1928.4,1565.1,1928.3,1559.1,1928.3,1540.1,1928.4,1523.1,1928.3,1502.1,1928.4,1493.1,1928.3,1478.1,1928.3,1457.1,1928.3,1437.1,1928.2,1424.1],
  [-2.3,2978.7,3806.3,2976.1,3787.6,2973.9,3770.8,2972.4,3760.9,2970.3,3744.0,2968.4,3729.1,2966.4,3714.3,2964.5,3699.4,2962.8,3686.5,2961.2,3674.6,2958.4,3654.5,2955.6,3631.7,2955.0,3627.9,2953.7,3620.3,2952.9,3614.5,2950.2,3597.8,2947.8,3584.2,2945.6,3573.7,2945.7,3572.7,2945.5,3571.7,2942.5,3558.2,2941.1,3551.4,2937.3,3534.8,2934.1,3522.2,2931.2,3510.6,2927.2,3496.1,2923.6,3483.2,2921.1,3475.0],
  [-2.3,1916.7,1572.4,1916.5,1565.4,1916.4,1555.3,1916.5,1539.2,1916.5,1523.2,1916.4,1502.0,1916.5,1493.0,1916.4,1478.0,1916.4,1457.1,1916.4,1437.1,1916.3,1423.3],
  [-2.3,1857.3,-412.0,1858.8,-426.0,1860.1,-438.8,1861.6,-455.4],
  [-2.7,2972.3,3751.8,2973.7,3764.8,2975.1,3778.7,2976.4,3791.7],
  [-2.7,2947.6,3584.2,2944.7,3571.6,2941.8,3559.0,2938.5,3545.4,2935.6,3532.8,2933.4,3524.1,2931.5,3516.4,2929.3,3508.7,2926.9,3501.1,2925.0,3495.4,2920.3,3482.3],
  [-2.7,3018.9,4100.5,3017.4,4089.6,3016.0,4079.8,3013.4,4064.0,3012.5,4059.1,3011.7,4055.2,3009.5,4046.5,3008.1,4041.7,3006.9,4037.9,3005.2,4033.2,3003.8,4029.4,3001.8,4024.8,2998.3,4017.7,2993.7,4007.7],
  [-2.7,2776.9,3121.5,2781.0,3132.8,2785.6,3147.2],
  [-2.7,2785.6,3147.2,2790.5,3162.4,2791.9,3166.2,2793.6,3170.9,2800.8,3188.6,2805.8,3200.7,2810.8,3212.7,2816.4,3226.7,2821.5,3239.8],
  [-2.7,2827.2,3179.4,2821.1,3166.9,2816.5,3158.1,2811.2,3148.6,2803.8,3135.7,2798.1,3125.2],
  [-2.7,1916.1,1507.1,1916.1,1518.1,1916.1,1529.2,1915.9,1546.3,1915.6,1557.4,1914.9,1576.5],
  [-2.7,1862.9,1194.5,1869.3,1208.1,1874.8,1219.9,1878.9,1229.0,1884.4,1241.9,1888.9,1253.1,1891.0,1258.7,1893.4,1265.3,1895.6,1272.0,1897.4,1277.7,1899.2,1283.4,1900.8,1289.2,1902.3,1295.0,1903.7,1300.9,1905.7,1309.7,1907.4,1319.5,1909.0,1330.4,1910.6,1343.4,1911.5,1353.3,1912.7,1370.3,1913.7,1382.3,1914.6,1394.3,1915.7,1410.3,1916.6,1424.3],
  [-2.7,1936.8,1557.0,1937.5,1551.0,1937.9,1548.0,1939.5,1540.2,1940.1,1536.2,1940.6,1532.2,1941.1,1527.2,1941.3,1523.2,1941.5,1515.2,1941.7,1501.2,1941.9,1494.1,1942.3,1487.1,1943.3,1473.1,1944.2,1458.1,1945.1,1444.1],
  [-2.7,1850.2,-393.6,1853.8,-406.0,1857.7,-418.3,1860.6,-428.8,1861.8,-433.6,1862.6,-437.5,1864.9,-451.2],
  [-2.7,1843.3,-334.6,1844.8,-345.6,1845.7,-352.6,1846.9,-363.6,1848.0,-373.6,1849.2,-384.6,1850.2,-393.6],
  [-2.7,1864.9,-644.0,1870.0,-647.1,1871.6,-648.3,1872.4,-648.9,1873.7,-650.4,1874.9,-652.0,1876.0,-653.6,1877.4,-656.3,1878.2,-658.1,1878.8,-659.9,1879.6,-662.8,1880.8,-667.7,1881.5,-671.5,1883.0,-681.4],
  [-2.7,1883.0,-681.4,1886.0,-696.0,1888.8,-709.7],
  [-4.1,1903.1,-697.0,1904.7,-703.8,1905.8,-707.6,1909.9,-721.0,1914.0,-734.4,1917.1,-745.0,1919.8,-754.6,1924.1,-770.0,1927.9,-784.5,1931.5,-799.1,1933.5,-807.8,1935.0,-814.7,1936.0,-819.6,1937.1,-825.5,1938.0,-831.4,1938.9,-837.3,1939.8,-845.3,1940.4,-852.3,1940.7,-861.3,1940.9,-872.3,1940.8,-879.3,1940.5,-893.2,1940.2,-905.2,1940.1,-916.2,1940.1,-923.2,1940.5,-938.2,1940.5,-944.2,1940.3,-952.2,1939.6,-969.2],
  [-4.1,1893.6,-708.4,1895.8,-717.2,1896.9,-721.0,1897.9,-723.8,1901.0,-732.3,1903.0,-739.0,1905.5,-747.6,1910.1,-765.0,1913.0,-775.6,1916.3,-787.2,1922.1,-806.3,1924.0,-813.0,1926.0,-820.8,1927.4,-826.6,1928.6,-832.5,1929.8,-839.4,1930.8,-847.3,1931.5,-854.3,1932.1,-862.3,1932.5,-873.2,1932.7,-880.2,1932.7,-894.2,1932.9,-913.2,1933.3,-928.2,1933.6,-943.2,1933.6,-952.2,1933.4,-969.2],
  [-1.6,2830.7,4412.7,2841.1,4405.8,2850.6,4399.3],
  [-1.6,2850.6,4399.3,2863.0,4390.9,2875.4,4382.4,2888.2,4373.7,2900.2,4365.6,2909.2,4359.2,2914.7,4354.9,2928.5,4343.3,2939.5,4333.1,2950.3,4322.0,2961.5,4309.2,2969.7,4299.1,2978.8,4285.9,2984.1,4277.5,2989.9,4268.1,2996.3,4256.8,3004.5,4239.6,3007.2,4233.2,3010.2,4225.8,3014.5,4213.5,3020.2,4194.4,3023.1,4182.7,3025.3,4172.0,3026.9,4162.1,3028.5,4148.2,3029.5,4136.2,3030.0,4126.2,3030.1,4114.2,3029.9,4105.2,3029.6,4100.2,3029.0,4091.8,3027.3,4078.4,3025.7,4066.5,3022.7,4043.7,3021.1,4030.8,3019.6,4018.9,3017.5,4003.5,3016.2,3994.1,3013.2,3970.8,3011.1,3954.9,3009.0,3939.1,3007.0,3923.7,3005.9,3916.3,3003.2,3895.9,3002.2,3889.0,3001.3,3881.1,2999.6,3869.2,2998.3,3858.1],
  [-1.6,2998.0,3858.2,2996.4,3843.3],
  [-1.6,2996.2,3843.3,2993.7,3823.9,2991.2,3804.6,2988.5,3784.8,2986.3,3768.9,2984.9,3759.0,2982.5,3740.2,2980.1,3721.4,2976.9,3697.6,2975.3,3685.2,2973.6,3672.8,2972.1,3661.9,2970.2,3648.0,2967.5,3626.2,2964.8,3609.4,2962.6,3595.6,2960.1,3581.8,2957.8,3570.0],
  [-1.6,2958.0,3570.0,2953.4,3548.5,2949.6,3531.9,2945.6,3516.4,2943.5,3507.6,2937.0,3484.5,2932.1,3468.2,2928.7,3457.3,2924.1,3443.5,2918.9,3428.4,2913.4,3413.3,2905.8,3393.8,2903.6,3388.2,2902.4,3385.5,2899.0,3378.8,2891.2,3359.8,2888.7,3353.3,2886.4,3346.1,2885.1,3342.9,2883.6,3339.7,2879.5,3331.7,2870.6,3311.6,2861.1,3290.1,2856.0,3278.2,2851.3,3267.1,2848.2,3260.3,2841.3,3244.2,2836.7,3233.7,2832.0,3222.6,2822.6,3201.1,2819.5,3194.3,2812.9,3179.1,2804.8,3161.4,2798.2,3146.3,2791.7,3131.3],
  [-1.6,2791.5,3131.4,2784.5,3115.9,2778.1,3101.3,2770.0,3082.9,2766.1,3073.7,2757.6,3052.4,2753.3,3040.1,2748.1,3023.9,2745.4,3014.3,2742.9,3004.6,2740.9,2995.8,2738.1,2982.1,2735.6,2967.3,2733.7,2951.5,2731.7,2927.5,2730.8,2912.1,2729.8,2896.6,2729.5,2889.6,2728.6,2875.6,2727.8,2861.7,2726.5,2838.2,2725.5,2822.2,2724.6,2805.7,2723.6,2789.8,2723.0,2777.3,2722.3,2764.8,2721.4,2753.8,2720.5,2739.4,2719.7,2724.9,2718.5,2707.9,2717.7,2693.0,2717.0,2678.0,2715.8,2659.0,2714.7,2642.6,2713.5,2626.1,2711.8,2607.2,2709.5,2585.3,2708.2,2574.4,2705.2,2552.6],
  [-1.6,2705.1,2552.6,2703.2,2538.7,2701.0,2525.9,2700.1,2521.0,2697.5,2509.3,2694.8,2498.6,2690.9,2484.1,2685.0,2466.0,2682.3,2458.5,2679.7,2452.0,2674.7,2440.0,2669.6,2428.1,2660.8,2406.8,2652.2,2386.6,2646.4,2372.7,2643.7,2366.3,2635.1,2346.0,2626.9,2326.7],
  [-1.0,2823.3,4400.9,2841.8,4387.0,2856.2,4377.1,2870.2,4367.4,2883.8,4358.1,2894.1,4351.0,2903.6,4344.5,2917.3,4333.6,2925.4,4326.7,2929.4,4322.9,2934.0,4318.3,2948.6,4302.5,2961.8,4288.9,2963.9,4286.6,2966.9,4282.5,2974.7,4270.8,2983.1,4256.0,2991.3,4239.3,2995.2,4230.6,3000.6,4217.1,3005.1,4204.3,3009.4,4189.4,3012.8,4175.3,3014.7,4165.9,3017.0,4150.5,3018.0,4142.1,3018.8,4132.0,3019.4,4118.0,3019.2,4112.4,3018.5,4107.3,3016.0,4096.6,3014.5,4088.8,3011.7,4069.0,3010.0,4059.2,3008.2,4047.2],
  [-1.0,2998.4,3992.3,2995.3,3968.5,2993.4,3954.6,2991.5,3940.7,2989.6,3926.9,2988.8,3919.9,2986.3,3901.1,2985.4,3893.6,2983.2,3876.8,2981.3,3861.4,2979.6,3846.5,2978.4,3836.1,2977.0,3821.2,2975.7,3806.7,2974.0,3790.3,2971.3,3766.4,2971.2,3764.0,2971.8,3763.0,2971.7,3761.4,2968.0,3738.6,2967.0,3730.2,2964.7,3713.3,2963.7,3706.4,2962.0,3693.0,2960.2,3680.1,2958.4,3666.8,2956.7,3653.9,2955.8,3647.4,2952.4,3625.7,2950.1,3612.8,2946.3,3593.2,2944.6,3583.9,2940.5,3563.8,2938.6,3554.0,2934.4,3533.5],
  [-1.6,3004.9,3992.4,3002.6,3975.6,3000.4,3959.7,2998.1,3942.9,2995.9,3925.0,2994.1,3911.1,2991.2,3889.8,2989.0,3872.5,2986.1,3850.6,2983.3,3829.8,2979.9,3806.1],
  [-1.6,2984.3,3850.8,2982.3,3831.9,2981.2,3820.9,2979.5,3806.2],
  [-1.0,2943.0,3547.8,2939.1,3531.3,2935.2,3515.7,2932.1,3504.2,2930.0,3497.5,2926.0,3483.4,2925.8,3482.2,2926.0,3482.1,2926.1,3480.4,2920.6,3465.2,2914.6,3446.7,2910.1,3433.5,2902.9,3414.2,2900.2,3406.2,2895.1,3393.1,2891.1,3383.6,2890.1,3380.6],
  [-1.0,2870.1,3334.9,2863.9,3320.8,2857.6,3306.6,2851.4,3292.9,2843.4,3274.6,2840.7,3268.2,2833.4,3251.7,2826.1,3235.2,2822.5,3227.0,2816.5,3213.2,2810.4,3199.5,2806.7,3191.4],
  [-1.0,2783.5,3142.0,2780.5,3133.0,2778.1,3126.4,2775.3,3119.9,2767.1,3101.7,2759.8,3085.2,2755.5,3075.1,2748.8,3057.9,2743.3,3042.9,2738.1,3026.7,2733.8,3010.9,2730.3,2995.8,2728.8,2988.0,2727.4,2980.1,2726.3,2971.7,2725.1,2964.8,2723.8,2955.4,2722.1,2936.1,2720.7,2913.1,2719.8,2900.1,2718.6,2879.7,2717.4,2859.7,2717.1,2852.2,2715.7,2829.3,2714.7,2812.3,2714.2,2805.3,2713.4,2789.3,2712.7,2774.3,2711.4,2755.4,2710.3,2734.9,2709.5,2721.9,2708.8,2707.9,2708.1,2700.9,2707.6,2697.9,2706.4,2692.0,2704.7,2684.7,2704.0,2680.8,2703.1,2673.9,2702.4,2666.1],
  [-1.0,2706.1,2663.8,2705.1,2656.8,2702.1,2641.1,2701.3,2636.2,2700.2,2624.3,2699.5,2614.1],
  [-1.0,2702.3,2610.9,2700.1,2590.0,2697.5,2567.6,2695.7,2554.7,2693.9,2542.3,2691.5,2528.0,2689.2,2516.2,2688.1,2512.2,2685.7,2506.0],
  [-1.0,2683.6,2493.7,2681.5,2485.9,2678.0,2474.9,2671.3,2456.5,2664.3,2439.9,2660.5,2430.7,2651.5,2409.5,2642.8,2388.8,2638.7,2379.1,2636.6,2374.5,2630.7,2362.9,2624.7,2351.4,2621.6,2345.1,2616.5,2336.4,2614.1,2332.0],
  [-1.0,2838.1,4423.8,2842.7,4420.2,2854.7,4409.6,2861.9,4404.0,2870.5,4397.9,2880.8,4390.9,2891.2,4383.8,2905.2,4374.2,2915.9,4366.9,2925.5,4359.8,2934.8,4352.3,2945.3,4343.1,2953.9,4334.8,2958.1,4330.5,2967.7,4319.7,2974.8,4311.3,2980.4,4304.3,2988.2,4293.4,2992.1,4287.6,2997.8,4278.8,3003.0,4269.7,3007.3,4261.9,3012.1,4252.0,3014.9,4246.1,3019.4,4235.6,3024.9,4220.7,3032.1,4197.9,3036.4,4176.3,3039.0,4158.6,3040.0,4147.2,3040.8,4134.7,3041.0,4128.3,3041.0,4122.8,3040.6,4108.8,3040.3,4103.9,3039.4,4093.4,3038.5,4086.5,3037.2,4075.1,3034.0,4051.3,3031.5,4033.5,3029.0,4012.7,3027.1,4000.3,3025.3,3985.4,3023.4,3971.0,3021.5,3957.2,3020.5,3948.7,3018.2,3932.9,3016.9,3922.5,3013.8,3898.7,3012.7,3891.2,3010.9,3876.3,3009.0,3862.5,3006.1,3841.2,3003.8,3822.8,3001.5,3805.5,2999.5,3790.6,2998.1,3781.2,2997.5,3776.2,2994.6,3754.9,2993.6,3746.5,2992.3,3737.6,2989.8,3718.3,2988.5,3708.9,2987.7,3701.9,2985.3,3684.6,2982.7,3664.2,2981.1,3651.8,2978.4,3632.0,2975.8,3612.7,2974.4,3602.3,2972.4,3587.4,2970.6,3573.5,2967.6,3551.2,2964.3,3527.5,2962.2,3511.1,2959.8,3495.3,2957.7,3484.6,2955.2,3473.9,2952.3,3463.4],
  [-1.0,2854.8,3230.3,2846.9,3213.1,2842.9,3205.0,2833.6,3189.6,2830.2,3183.0,2822.7,3167.7,2819.7,3161.4,2813.4,3148.9,2808.6,3140.1,2802.4,3129.9,2799.5,3124.5,2798.2,3121.8,2789.4,3101.6,2782.7,3086.6,2775.9,3071.0,2772.0,3061.7,2768.1,3051.4,2763.8,3039.7,2760.0,3028.3,2756.9,3018.2,2755.1,3011.4,2752.4,3001.2,2749.9,2990.0,2747.0,2973.7,2745.1,2961.3,2743.5,2947.9,2742.4,2934.9,2741.2,2914.9,2740.4,2899.9,2739.9,2892.9,2738.8,2875.0,2737.6,2855.5,2736.6,2840.0,2735.6,2822.6,2734.6,2805.6,2733.5,2785.1,2733.1,2778.1,2731.8,2757.2,2731.2,2750.2,2730.0,2730.8,2728.8,2709.3,2727.6,2688.3,2727.1,2680.8,2726.1,2662.9,2725.1,2645.4,2724.1,2631.4,2723.4,2622.5,2721.5,2601.6,2720.5,2591.6,2719.3,2582.2,2717.1,2564.9,2715.0,2548.4],
  [-1.0,2714.8,2548.4,2711.1,2525.7,2709.1,2516.0,2707.0,2506.7,2702.4,2488.9,2699.0,2477.4,2694.8,2464.6,2692.7,2459.0,2687.1,2445.1,2679.7,2427.6,2672.4,2410.1,2665.0,2392.6,2657.6,2375.1,2655.2,2369.1,2647.1,2349.7,2643.9,2341.2,2639.6,2328.9,2637.2,2322.3],
  [-1.6,2944.2,3480.4,2940.9,3470.9,2935.7,3453.7,2931.1,3439.9,2927.1,3428.6,2925.2,3422.9,2919.5,3407.4,2914.0,3392.4,2906.6,3374.1],
  [-1.0,2947.1,3474.0,2941.7,3457.2,2936.2,3442.2,2930.7,3426.3,2927.4,3417.7,2920.7,3400.9,2914.3,3385.7,2910.3,3377.1],
  [-1.0,2888.2,3327.1,2881.0,3310.6,2877.3,3302.4,2871.1,3287.6,2866.9,3278.6,2861.7,3266.6,2853.4,3247.3,2845.3,3229.0,2837.9,3211.5,2835.9,3206.9],
  [-1.6,1928.9,1585.1,1928.4,1565.1,1928.3,1553.1,1928.4,1538.1,1928.4,1523.1,1928.2,1500.1,1928.4,1493.1,1928.3,1478.1,1928.3,1465.1,1928.3,1447.6,1928.3,1430.1,1928.2,1422.1,1928.3,1409.1,1928.2,1396.6,1928.2,1384.1,1927.9,1373.1,1927.0,1358.2,1925.6,1343.2,1923.4,1326.4,1920.6,1310.6,1918.6,1300.8,1913.1,1278.5,1909.9,1268.0,1907.4,1259.3,1902.8,1245.0],
  [-1.0,1914.5,1572.5,1915.1,1556.0,1915.2,1537.2],
  [-1.0,1915.1,1520.2,1915.1,1506.2,1915.3,1485.2,1915.2,1476.7,1915.2,1459.2,1915.2,1444.2,1915.3,1430.2,1915.2,1412.2,1914.8,1404.5],
  [-1.0,1939.4,1571.9,1939.2,1563.8,1939.3,1558.8,1940.3,1549.7,1942.2,1536.9,1942.7,1531.0,1942.9,1525.0,1942.9,1511.2],
  [-1.0,1916.0,1351.9,1914.3,1336.5,1913.1,1328.6],
  [-1.0,1920.0,1250.4,1918.4,1244.6,1916.8,1237.3,1911.5,1217.0,1909.1,1210.5,1903.9,1198.1,1902.1,1193.3,1898.7,1181.8,1892.2,1160.8,1886.2,1142.8,1883.5,1135.0],
  [-1.0,1951.3,1418.4,1950.4,1398.3,1950.2,1394.3,1950.2,1376.8,1949.9,1359.3,1949.4,1349.4,1948.0,1335.5,1945.6,1320.2,1945.4,1317.7,1944.8,1316.9,1942.4,1306.6,1939.0,1292.6,1936.2,1282.5,1932.3,1267.4,1928.6,1253.3],
  [-1.0,1829.1,332.9,1830.0,317.9,1830.6,306.9,1832.3,291.0,1833.5,275.1,1834.2,264.1,1836.1,241.7,1837.4,222.6],
  [-1.0,1843.1,31.1,1844.0,12.2,1845.0,-6.8,1845.8,-24.8,1846.5,-41.8,1847.1,-53.7,1848.4,-76.7,1849.3,-91.7,1850.3,-105.7,1852.0,-125.6,1853.8,-144.0,1855.7,-161.4,1858.1,-183.3,1861.0,-206.2,1862.0,-213.5],
  [-1.0,1866.6,-227.2,1869.1,-248.0,1870.5,-260.4,1872.9,-280.3,1873.6,-287.3,1876.5,-311.1,1879.2,-333.9,1881.2,-350.8,1883.1,-367.7,1884.0,-375.1,1885.1,-385.5,1886.9,-408.5,1887.3,-416.0,1888.5,-430.9,1889.7,-445.9,1890.7,-461.3,1891.0,-485.3,1890.6,-509.3,1890.8,-521.5],
  [-1.0,1890.8,-521.5,1891.0,-528.5,1891.5,-537.5,1892.8,-556.0,1893.6,-564.0,1894.6,-577.9,1895.5,-587.9,1897.1,-607.8,1897.6,-616.3,1899.2,-637.8,1901.2,-660.7,1902.6,-671.1,1904.2,-681.5,1907.2,-695.8,1909.1,-703.5],
  [-1.6,1845.9,-229.2,1847.4,-245.1,1849.3,-262.0,1851.2,-277.9,1852.0,-285.8,1853.6,-297.7,1855.6,-315.6,1857.1,-328.5,1858.8,-342.9,1860.5,-356.8,1862.1,-370.7,1863.7,-384.1,1865.6,-397.5,1867.3,-409.9,1869.0,-420.8,1870.1,-429.7,1871.3,-437.6,1874.1,-457.4,1874.7,-462.4,1876.2,-479.3,1877.6,-496.2,1878.2,-503.2,1879.3,-517.2,1881.2,-540.1,1882.1,-552.1,1883.9,-573.0,1885.8,-596.9,1886.5,-603.9,1887.7,-619.8,1888.6,-631.8,1889.1,-639.8,1891.3,-662.7,1893.8,-679.5,1895.3,-687.3,1897.6,-698.1,1900.4,-708.7,1906.6,-730.9],
  [-1.0,1836.1,-230.1,1837.8,-250.5,1839.4,-264.4,1841.6,-283.3,1842.3,-290.2,1845.7,-313.9,1845.9,-315.3,1845.6,-316.3,1845.8,-319.1,1847.0,-330.0,1848.7,-343.9,1851.2,-364.5],
  // <<<
];
// the low ends of the raised FDR Drive (-6.1) bring their own paint: what the City has on the street under them goes, a line that runs in is cut off at the edge
function bare(t, quads) {
  var X = [], K = [], i, n = t.n_mX; t.lowEnd = (t.lowEnd || []).concat(quads); for (i = 0; i < n; i++) {
    var ax = t.mX[i * 4], az = t.mX[i * 4 + 1], bx = t.mX[i * 4 + 2], bz = t.mX[i * 4 + 3], l = Math.hypot(bx - ax, bz - az), left = [[0, 1]];
    quads.forEach(function (q) {
      var a = 0, b = 1; for (var h = 0; h < 4 && a < b; h++) { var P = q[h], Q = q[(h + 1) % 4], u = (Q[0] - P[0]) * (az - P[1]) - (Q[1] - P[1]) * (ax - P[0]), v = (Q[0] - P[0]) * (bz - P[1]) - (Q[1] - P[1]) * (bx - P[0]); if (u < 0 && v < 0) b = -1; else if (u < 0) a = Math.max(a, u / (u - v)); else if (v < 0) b = Math.min(b, u / (u - v)); }
      if (a < b) left = [].concat.apply([], left.map(function (r) { return [[r[0], Math.min(r[1], a)], [Math.max(r[0], b), r[1]]].filter(function (o) { return o[1] - o[0] > 1e-6; }); }));
    });
    left.forEach(function (r) { if (r[1] - r[0] < 0.999 && (r[1] - r[0]) * l < 40) return; X.push(ax + (bx - ax) * r[0], az + (bz - az) * r[0], ax + (bx - ax) * r[1], az + (bz - az) * r[1]); K.push(t.mK[i * 3], t.mK[i * 3 + 1], t.mK[i * 3 + 2]); });
  }
  t.mX = Int16Array.from(X, Math.round); t.mK = Uint8Array.from(K); t.n_mX = K.length / 3;
}
function strip(t, x0, z0) {
  STRIP.forEach(function (L) {
    var w = Math.abs(L[0]), n = (L.length - 1) / 2, E = [], i, j, k, r; for (i = 0; i < n; i++) {   // both edges, mitred by the direction from the point before to the one after
      var p = Math.max(0, i - 1) * 2 + 1, q = Math.min(n - 1, i + 1) * 2 + 1, dx = L[q] - L[p], dz = L[q + 1] - L[p + 1], l = Math.hypot(dx, dz) / w; E.push([(L[i * 2 + 1] - x0 - 128 - dz / l) * 64, (L[i * 2 + 2] - z0 - 128 + dx / l) * 64, (L[i * 2 + 1] - x0 - 128 + dz / l) * 64, (L[i * 2 + 2] - z0 - 128 - dx / l) * 64]);
    }
    if (!E.some(function (e) { return Math.abs(e[0]) < 9500 && Math.abs(e[1]) < 9500; })) return;
    var C = [], KK = [], X = [], I = [], RX = [], RI = [], rv = 0, ri = 0;
    // half: the part of a many-cornered shape on one side of a line
    function part(P, a, b, inside) { var O = [], m = P.length, u, v; for (var h = 0; h < m; h++) { var A = P[h], B = P[(h + 1) % m]; u = (b[0] - a[0]) * (A[1] - a[1]) - (b[1] - a[1]) * (A[0] - a[0]); v = (b[0] - a[0]) * (B[1] - a[1]) - (b[1] - a[1]) * (B[0] - a[0]); if (!inside) u = -u, v = -v; if (u >= 0) O.push(A); if (u > 0 && v < 0 || u < 0 && v > 0) { var f = u / (u - v); O.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); } } return O.length > 2 ? O : null; }
    function put(P, V, J) { var M = V.known || (V.known = new Map()), h, o = P.map(function (c) { var x = Math.round(c[0]), z = Math.round(c[1]), k = x * 65536 + z, v = M.get(k); if (v == null) { M.set(k, v = V.length / 2); V.push(x, z); } return v; }); for (h = 2; h < o.length; h++) if (o[0] !== o[h - 1] && o[h] !== o[h - 1] && o[0] !== o[h]) J.push(o[0], o[h - 1], o[h]); }
    var quads = []; for (i = 0; i < n - 1; i++) quads.push([[E[i][0], E[i][1]], [E[i + 1][0], E[i + 1][1]], [E[i + 1][2], E[i + 1][3]], [E[i][2], E[i][3]]]);
    quads = quads.filter(function (q) { return [0, 1].every(function (h) { return q.some(function (c) { return c[h] < 8400; }) && q.some(function (c) { return c[h] > -8400; }); }); });   // (only what reaches into this tile)
    quads.forEach(function (q) { var s = 0; for (var h = 0; h < 4; h++) { var a = q[h], b = q[(h + 1) % 4]; s += a[0] * b[1] - b[0] * a[1]; } if (s < 0) q.reverse(); });
    t.newRoad = (t.newRoad || []).concat(quads); if (L[0] === -6.1) bare(t, quads);
    for (r = 0; r < t.n_gC; r++) {
      var nv = t.gC[r * 2], ni = t.gC[r * 2 + 1], kd = t.gK[r * 2], V = [], J = [], any = false;
      for (j = 0; kd !== 0 && (kd !== 8 || L[0] < 0) && j < ni; j += 3) {
        var T = [0, 1, 2].map(function (h) { var a = (rv + t.gI[ri + j + h]) * 2; return [t.gX[a], t.gX[a + 1]]; }), F = [T], cut = false;
        quads.forEach(function (q) {
          var G = []; F.forEach(function (P) {
            var z1 = 1e9, z2 = -1e9, y1 = 1e9, y2 = -1e9; P.forEach(function (c) { z1 = Math.min(z1, c[1]); z2 = Math.max(z2, c[1]); y1 = Math.min(y1, c[0]); y2 = Math.max(y2, c[0]); });
            if (q.every(function (c) { return c[1] <= z1; }) || q.every(function (c) { return c[1] >= z2; }) || q.every(function (c) { return c[0] <= y1; }) || q.every(function (c) { return c[0] >= y2; })) { G.push(P); return; }
            var In = P, Out = []; for (var h = 0; h < 4 && In; h++) { var o = part(In, q[h], q[(h + 1) % 4], false); In = part(In, q[h], q[(h + 1) % 4], true); if (o) Out.push(o); }
            if (!In) { G.push(P); return; } cut = true; put(In, RX, RI); Out.forEach(function (o) { G.push(o); });
          }); F = G;
        });
        if (cut) any = true; F.forEach(function (P) { put(P, V, J); });
      }
      if (any) { if (V.length) { C.push(V.length / 2, J.length); KK.push(kd, t.gK[r * 2 + 1]); X.push(V); I.push(J); } }
      else { C.push(nv, ni); KK.push(kd, t.gK[r * 2 + 1]); X.push(t.gX.subarray(rv * 2, (rv + nv) * 2)); I.push(t.gI.subarray(ri, ri + ni)); }
      rv += nv; ri += ni;
    }
    if (!RI.length) return; C.push(RX.length / 2, RI.length); KK.push(0, 0); X.push(RX); I.push(RI); t.stripped = true;
    function all(A, Type) { var m = 0, o; A.forEach(function (a) { m += a.length; }); o = new Type(m); m = 0; A.forEach(function (a) { o.set(a, m); m += a.length; }); return o; }
    t.gC = new t.gC.constructor(C.length); t.gC.set(C); t.gK = new t.gK.constructor(KK); t.gX = all(X, t.gX.constructor); t.gI = all(I, t.gI.constructor); t.n_gC = C.length / 2;
  });
}
// islands that are only paint (flat.js, [x, z, degrees, how] each): the ground there lies level with the road and has no curb. What the ground
// is stays 'island' for everybody who asks (nobody parks there), only t.low has a 1 for each such half metre. Gives their paint as lines [x0, z0, x1, z1, width, kind]
function painted(t, m) {
  var F = m.flat, out = [], i, j, r, rv = 0, ri = 0, D = 64; t.flat = {}; t.rim = []; if (!F) return null; var tan = [], near;
  for (r = 0; r < t.n_gC; r++) {
    var n = t.gC[r * 2], c = t.gC[r * 2 + 1], hit = -1; if (t.gK[r * 2] === 8) for (i = 0; i < F.length && hit < 0; i += 4) { var x = (F[i] / 10 - 128) * D, z = (F[i + 1] / 10 - 128) * D; for (j = 0; j < c; j += 3) {
      var a = (rv + t.gI[ri + j]) * 2, b = (rv + t.gI[ri + j + 1]) * 2, d = (rv + t.gI[ri + j + 2]) * 2, s = function (p, q) { return (t.gX[q] - t.gX[p]) * (z - t.gX[p + 1]) - (t.gX[q + 1] - t.gX[p + 1]) * (x - t.gX[p]) >= 0; }, u = s(a, b); if (u === s(b, d) && u === s(d, a)) { hit = i; break; } } }
    if (hit >= 0) { var had = out.length; t.flat[r] = F[hit + 3] === 4 ? 2 : 1; lines(rv, ri, c, F[hit + 2] * Math.PI / 180, F[hit + 3]); if (t.lowEnd && covered(rv, ri, c)) out.length = had; }
    rv += n; ri += c;
  }
  // (an island that reaches under a low end of the FDR Drive: its stripes would show through the deck's road)
  function covered(rv, ri, c) { for (var j = 0; j < c; j += 3) { var x = 0, z = 0, h; for (h = 0; h < 3; h++) { x += t.gX[(rv + t.gI[ri + j + h]) * 2] / 3; z += t.gX[(rv + t.gI[ri + j + h]) * 2 + 1] / 3; } if (t.lowEnd.some(function (q) { for (var i = 0; i < 4; i++) { var P = q[i], Q = q[(i + 1) % 4]; if ((Q[0] - P[0]) * (z - P[1]) - (Q[1] - P[1]) * (x - P[0]) < 0) return false; } return true; })) return true; } return false; }
  if (tan.length) near = finder(tan); if (t.rim.length) curbs();
  // the band of curb round it goes too. A curb is a piece of ground of its own and may run on round a real island: what lies along the paint and
  // not along anything raised becomes road, long triangles cut up for it
  function curbs() {
    var paint = finder(t.rim), M = new Uint8Array(4900), U = [], NC = [], NK = [], NX = [], NI = [], first = t.n_gC, rim = [], k, q, v; rv = ri = 0;
    // (M: squares of 4 m with paint in or next to them, so that all the rest is passed over quickly)
    for (i = 0; i < t.rim.length; i += 4) { var N0 = Math.ceil(Math.hypot(t.rim[i + 2] - t.rim[i], t.rim[i + 3] - t.rim[i + 1]) / 2) || 1; for (j = 0; j <= N0; j++) { k = Math.floor((t.rim[i] + (t.rim[i + 2] - t.rim[i]) * j / N0 + 140) / 4); q = Math.floor((t.rim[i + 1] + (t.rim[i + 3] - t.rim[i + 1]) * j / N0 + 140) / 4); for (var g0 = -1; g0 < 2; g0++) for (var h0 = -1; h0 < 2; h0++) M[(q + g0) * 70 + k + h0] = 1; } }
    function far(x, z) { return !M[Math.floor((z + 140) / 4) * 70 + Math.floor((x + 140) / 4)]; }
    for (r = 0; r < first; r++) {
      n = t.gC[r * 2]; c = t.gC[r * 2 + 1]; k = t.gK[r * 2]; if (k && k !== 2 && k !== 7 && !t.flat[r]) for (j = 0; j < c; j++) {
        var a = (rv + t.gI[ri + j]) * 2, b = (rv + t.gI[ri + (j % 3 === 2 ? j - 2 : j + 1)]) * 2, x0 = t.gX[a] / D, z0 = t.gX[a + 1] / D, x1 = t.gX[b] / D, z1 = t.gX[b + 1] / D, L = Math.hypot(x1 - x0, z1 - z0), N = Math.ceil(L / 1.5), on = false;
        for (i = 0; i <= N && !on; i++) { var ex = x0 + (x1 - x0) * i / (N || 1), ez = z0 + (z1 - z0) * i / (N || 1); on = !far(ex, ez) && paint(ex, ez, 1.2); } if (on) U.push(x0, z0, x1, z1); }
      rv += n; ri += c;
    }
    var raised = finder(U);
    // 1 paint, 0 curb: one answer for a triangle, or its pieces put into the two lists
    function sort(T, lists) {
      var e = [0, 1, 2].map(function (h) { var w = (h + 1) % 3 * 2; return Math.hypot(T[h * 2] - T[w], T[h * 2 + 1] - T[w + 1]); }), h = e[0] > e[1] ? e[0] > e[2] ? 0 : 2 : e[1] > e[2] ? 1 : 2, x = (T[0] + T[2] + T[4]) / 3, z = (T[1] + T[3] + T[5]) / 3;
      if (e[h] < 1) return paint(x, z, 0.36) && !raised(x, z, 0.3) ? 1 : 0;
      var g = (h + 1) % 3, o = (h + 2) % 3, mx = Math.round((T[h * 2] + T[g * 2]) * 32) / 64, mz = Math.round((T[h * 2 + 1] + T[g * 2 + 1]) * 32) / 64, A = [T[h * 2], T[h * 2 + 1], mx, mz, T[o * 2], T[o * 2 + 1]], B = [mx, mz, T[g * 2], T[g * 2 + 1], T[o * 2], T[o * 2 + 1]], ra = sort(A, lists), rb = sort(B, lists);
      if (ra === rb && ra >= 0) return ra; if (ra >= 0) lists[ra].push(A); if (rb >= 0) lists[rb].push(B); return -1;
    }
    function add(L, kind, turn, flat) {   // a new piece of ground from triangles
      var at = new Map(), X = [], I = [], E = new Map(); L.forEach(function (T) { for (var h = 0; h < 6; h += 2) { var x = Math.round(T[h] * D), z = Math.round(T[h + 1] * D), key = x * 65536 + z, w = at.get(key); if (w === undefined) { at.set(key, w = X.length / 2); X.push(x, z); } I.push(w); } });
      if (flat) { t.flat[first + NC.length / 2] = tan.length && near(X[0] / D, X[1] / D, 0.6) ? 2 : 1; edges(I, function (w) { return [X[w * 2] / D, X[w * 2 + 1] / D]; }); } NC.push(X.length / 2, I.length); NK.push(kind, turn); X.forEach(function (w) { NX.push(w); }); I.forEach(function (w) { NI.push(w); });
    }
    function edges(I, p) { var E = new Map(), i; for (i = 0; i < I.length; i++) { v = I[i]; q = I[i % 3 === 2 ? i - 2 : i + 1]; k = v < q ? v * 65536 + q : q * 65536 + v; E.set(k, (E.get(k) || 0) + 1); } E.forEach(function (w, k) { if (w > 1) return; var a = p(Math.floor(k / 65536)), b = p(k % 65536); rim.push(a[0], a[1], b[0], b[1]); }); }
    rv = ri = 0; for (r = 0; r < first; r++) {
      n = t.gC[r * 2]; c = t.gC[r * 2 + 1]; if (t.gK[r * 2] === 2) { var S = [[], []], some = false;
        for (j = 0; j < c; j += 3) {
          var T = []; for (i = 0; i < 3; i++) { v = (rv + t.gI[ri + j + i]) * 2; T.push(t.gX[v] / D, t.gX[v + 1] / D); }
          var hot = false; for (i = 0; i < 6 && !hot; i += 2) { var w = (i + 2) % 6, m2 = Math.ceil(Math.hypot(T[w] - T[i], T[w + 1] - T[i + 1])) || 1; for (k = 0; k < m2 && !hot; k++) { ex = T[i] + (T[w] - T[i]) * k / m2; ez = T[i + 1] + (T[w + 1] - T[i + 1]) * k / m2; hot = !far(ex, ez) && paint(ex, ez, 0.5); } }
          q = hot ? sort(T, S) : 0; if (q >= 0) S[q].push(T); if (q) some = true; }
        if (some && S[0].length) {   // what is left of the curb and hangs on nothing raised, only scraps at the tip of the paint (under 2 square metres): paint too
          var ar = 0, own = true; S[0].forEach(function (T) { ar += Math.abs((T[2] - T[0]) * (T[5] - T[1]) - (T[4] - T[0]) * (T[3] - T[1])) / 2; own = own && !raised(T[0], T[1], 0.3) && !raised(T[2], T[3], 0.3) && !raised(T[4], T[5], 0.3); }); if (own && ar < 2) { S[1] = S[1].concat(S[0]); S[0] = []; } }
        if (some) { var turn = t.gK[r * 2 + 1]; if (S[1].length) add(S[1], 8, turn, true); if (S[0].length) add(S[0], 2, turn, false); t.gK[r * 2] = 0; for (j = 0; j < c; j++) t.gI[ri + j] = 0; } }
      rv += n; ri += c;
    }
    t.rim = t.rim.concat(rim); if (!NC.length) return; function more(A, B) { var o = new A.constructor(A.length + B.length); o.set(A); o.set(B, A.length); return o; }
    t.gC = more(t.gC, NC); t.gK = more(t.gK, NK); t.gX = more(t.gX.subarray(0, rv * 2), NX); t.gI = more(t.gI.subarray(0, ri), NI); t.n_gC += NC.length / 2;
  }
  // the outline, and stripes across it that go on where the next tile does
  function lines(rv, ri, c, ang, how) {
    var E = new Map(), R = [], j, k, len = 0, ar = 0, ox = m.tx * 256 + 128, oz = m.tz * 256 + 128; for (j = 0; j < c; j++) { var a = t.gI[ri + j], b = t.gI[ri + (j % 3 === 2 ? j - 2 : j + 1)]; k = a < b ? a * 65536 + b : b * 65536 + a; E.set(k, (E.get(k) || 0) + 1); }
    for (j = 0; j < c; j++) {
      a = t.gI[ri + j]; b = t.gI[ri + (j % 3 === 2 ? j - 2 : j + 1)]; if (E.get(a < b ? a * 65536 + b : b * 65536 + a) !== 1) continue; var o = t.gI[ri + (j % 3 === 0 ? j + 2 : j - 1)], x0 = t.gX[(rv + a) * 2] / D, z0 = t.gX[(rv + a) * 2 + 1] / D, x1 = t.gX[(rv + b) * 2] / D, z1 = t.gX[(rv + b) * 2 + 1] / D, L = Math.hypot(x1 - x0, z1 - z0); t.rim.push(x0, z0, x1, z1); if (how === 4) tan.push(x0, z0, x1, z1); if (L < 0.02) continue;
      var nx = -(z1 - z0) / L, nz = (x1 - x0) / L; if ((t.gX[(rv + o) * 2] / D - x0) * nx + (t.gX[(rv + o) * 2 + 1] / D - z0) * nz < 0) { nx = -nx; nz = -nz; } R.push([x0, z0, x1, z1, nx, nz, L]); len += L; }
    for (j = 0; j < c; j += 3) ar += Math.abs(area(t.gX, rv, t.gI[ri + j], t.gI[ri + j + 1], t.gI[ri + j + 2])) / D / D / 2; var wide = 2 * ar / (len || 1); if (!how || wide < 0.12) return;
    var kind = how === 2 ? 36 : 0, w = how === 3 ? 0.12 : 0.15; R.forEach(function (e) { if (e[6] < 0.25 || Math.abs(e[0]) > 127.9 && Math.abs(e[2]) > 127.9 && e[0] * e[2] > 0 || Math.abs(e[1]) > 127.9 && Math.abs(e[3]) > 127.9 && e[1] * e[3] > 0) return; var q = -0.1;   // (the band of curb was taken off the City's outline)
      out.push(e[0] + e[4] * q + ox, e[1] + e[5] * q + oz, e[2] + e[4] * q + ox, e[3] + e[5] * q + oz, w, kind); });
    if (wide < 0.45 || how === 4) return; var p = how === 3 ? 2.4 : Math.min(5, 2.6 + wide * 0.5), sw = how === 3 ? 0.2 : 0.3, ux = Math.cos(ang), uz = Math.sin(ang), lo = 1e9, hi = -1e9, off = -uz * ox + ux * oz; R.forEach(function (e) { for (var i = 0; i < 4; i += 2) { var v = -uz * e[i] + ux * e[i + 1] + off; lo = Math.min(lo, v); hi = Math.max(hi, v); } });
    for (var v = Math.ceil(lo / p) * p; v < hi; v += p) {
      var H = []; R.forEach(function (e) { var a = -uz * e[0] + ux * e[1] + off - v, b = -uz * e[2] + ux * e[3] + off - v; if (a < 0 === b < 0) return; var f = a / (a - b); H.push(ux * (e[0] + (e[2] - e[0]) * f) + uz * (e[1] + (e[3] - e[1]) * f)); }); H.sort(function (a, b) { return a - b; });
      for (j = 0; j + 1 < H.length; j += 2) if (H[j + 1] - H[j] > 0.4) { var g = v - off; out.push(ux * (H[j] - 0.1) - uz * g + ox, uz * (H[j] - 0.1) + ux * g + oz, ux * (H[j + 1] + 0.1) - uz * g + ox, uz * (H[j + 1] + 0.1) + ux * g + oz, sw, kind); }
    }
  }
  return t.rim.length ? new Float32Array(out) : null;
}
// The City's lists of lamps, hydrants, racks ... were set against the nearest curb when the tiles were made, and an island of paint had one: those
// things go to the sidewalk they stand on in life, as far from the road as their kind stands (AWAY, metres) and facing it (benches and newsstands
// turn their back to it). Where there is no room, none; and nobody is parked on the paint. The same for what stands out in the road because the
// curb was moved after the list was made (adrift: road all round it)
var AWAY = [1.4, 0.8, 0.85, 0, 0.95, 1.95, 1.7, 0, 0.85, 1.1, 0.85, 0.85, 1.05, 1.3, 0.85, 0.85, 0.85];
function ashore(t, K, P, x0, z0) {
  var all = [], k, i, h; for (k in P) if (+k < 17 && +k !== 3) for (i = 0; i < P[k].length; i += 6) if (!off(k, P[k][i], P[k][i + 2], P[k][i + 1])) all.push(P[k][i], P[k][i + 2], +k ? 1 : 1.7);
  function on(x, z) { return t.low && t.low[Math.floor((z - z0) * 2) * 512 + Math.floor((x - x0) * 2)]; }
  function bare(x, z) { return what(x, z) === 0 || on(x, z); }   // (paint is road)
  function off(k, x, z, y) { return on(x, z) || +k !== 3 && y < 1 && bare(x, z) && bare(x + 0.8, z) && bare(x - 0.8, z) && bare(x, z + 0.8) && bare(x, z - 0.8); }
  function what(x, z) { var X = Math.floor((x - x0) * 2), Z = Math.floor((z - z0) * 2); return X < 0 || Z < 0 || X > 511 || Z > 511 ? 255 : K[Z * 512 + X]; }
  for (k in P) {
    var A = P[k], out = [], some = false; if (+k > 16 || +k === 7) continue;
    for (i = 0; i < A.length; i += 6) {
      if (!off(k, A[i], A[i + 2], A[i + 1])) { for (h = 0; h < 6; h++) out.push(A[i + h]); continue; } some = true; if (+k === 3) continue;
      var X = Math.floor((A[i] - x0) * 2), Z = Math.floor((A[i + 2] - z0) * 2), best = 785, bx = 0, bz = 0, r, a, b, d;
      for (r = 1; r < 29 && r * r < best; r++) for (a = -r; a <= r; a++) for (b = -r; b <= r; b += Math.abs(a) === r ? 1 : 2 * r) { var gx = X + a, gz = Z + b; if (gx < 0 || gz < 0 || gx > 511 || gz > 511) continue; var g = K[gz * 512 + gx]; if (g !== 1 && g !== 6 || (d = a * a + b * b) >= best) continue; best = d; bx = a; bz = b; }
      if (best === 785) continue; d = Math.sqrt(best); var nx = -bx / d, nz = -bz / d, in_ = AWAY[k] - 0.2, px = x0 + (X + bx + 0.5) / 2 - nx * in_, pz = z0 + (Z + bz + 0.5) / 2 - nz * in_;
      for (r = 0; r < 17; r++) { var s = (r & 1 ? 1 : -1) * Math.ceil(r / 2) * 0.9, x = px - nz * s, z = pz + nx * s, w = what(x, z), e = what(x + nx * (in_ + 1), z + nz * (in_ + 1)), full = w !== 1 && w !== 6 || e !== 0 && e !== 8 && e !== 2; for (h = 0; h < all.length && !full; h += 3) full = Math.abs(all[h] - x) < all[h + 2] && Math.abs(all[h + 1] - z) < all[h + 2]; if (full) continue;
        all.push(x, z, 1); out.push(x, 0.15, z, Math.atan2(nx, nz) + (+k === 5 || +k === 13 ? Math.PI : 0), A[i + 4], A[i + 5]); break; }
    }
    if (some) P[k] = new Float32Array(out);
  }
}
// does an upright strip stand round such an island, with nothing raised on its other side?
function rimmed(t, K, x0, z0, x1, z1) {
  var mx = (x0 + x1) / 128, mz = (z0 + z1) / 128, L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / L, nz = -(x1 - x0) / L, s, k, c; if (!(t.near = t.near || finder(t.rim))(mx, mz, 0.3)) return false;
  for (s = -0.6; s < 0.7; s += 0.3) { c = Math.floor((mz + nz * s + 128) * 2) * 512 + Math.floor((mx + nx * s + 128) * 2); k = K[c]; if (k !== undefined && !t.low[c] && k < 20 && GY[k] > 0.1) return false; } return true;
}
// a curb the City's list still has though the ground there is road on both sides, along two thirds of it at least (seams() puts back what a real edge needs)
function loose(t, K, x0, z0, x1, z1) {
  var L = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / L, nz = -(x1 - x0) / L, u, s, q, X, Z, c, up, n; for (s = -1; s < 2; s += 2) { for (n = 0, u = 0.15; u < 0.9; u += 0.35) { for (up = 0, q = 0.55; q < 1; q += 0.35) {
    X = Math.floor(((x0 + (x1 - x0) * u) / 64 + nx * s * q + 128) * 2); Z = Math.floor(((z0 + (z1 - z0) * u) / 64 + nz * s * q + 128) * 2); if (X < 0 || Z < 0 || X > 511 || Z > 511) return false; c = Z * 512 + X; if (K[c] !== 0 && !(t.low && t.low[c])) up = 1; } n += up; } if (n > 1) return false; } return true;
}
// does a curb go from corner to corner of a raised patch? Then it stays, however thin the patch is (under half a metre none of K's cells knows it)
function edging(t, i) {
  if (!t.edgy) { var V = t.edgy = new Set(), rv = 0; for (var r = 0; r < t.n_gC; r++) { var n = t.gC[r * 2]; if (!t.flat[r] && GY[t.gK[r * 2]] >= 0.1) for (var j = 0; j < n; j++) for (var a = -1; a < 2; a++) for (var c = -1; c < 2; c++) V.add((t.gX[(rv + j) * 2] + a) * 100000 + t.gX[(rv + j) * 2 + 1] + c); rv += n; } }
  return t.edgy.has(t.cX[i * 4] * 100000 + t.cX[i * 4 + 1]) && t.edgy.has(t.cX[i * 4 + 2] * 100000 + t.cX[i * 4 + 3]);
}
// is a point within d (up to 4) metres of one of the lines R [x0, z0, x1, z1 ...]? By squares of 4 m, so that asking is quick
function finder(R) {
  var cell = new Map(), i, j, e, l; for (i = 0; i < R.length; i += 4) { var n = Math.ceil(Math.hypot(R[i + 2] - R[i], R[i + 3] - R[i + 1]) * 2) || 1; for (j = 0; j <= n; j++) { e = Math.floor((R[i] + (R[i + 2] - R[i]) * j / n) / 4) * 1000 + Math.floor((R[i + 1] + (R[i + 3] - R[i + 1]) * j / n) / 4); l = cell.get(e); if (!l) cell.set(e, l = []); if (l[l.length - 1] !== i) l.push(i); } }
  return function (x, z, d) {
    var a, b, l, s, X = Math.floor((x + d) / 4), Z = Math.floor((z + d) / 4); for (a = Math.floor((x - d) / 4); a <= X; a++) for (b = Math.floor((z - d) / 4); b <= Z; b++) if ((l = cell.get(a * 1000 + b))) for (s = 0; s < l.length; s++) { var o = l[s], dx = R[o + 2] - R[o], dz = R[o + 3] - R[o + 1], u = Math.max(0, Math.min(1, ((x - R[o]) * dx + (z - R[o + 1]) * dz) / (dx * dx + dz * dz || 1))), ex = R[o] + dx * u - x, ez = R[o + 1] + dz * u - z; if (ex * ex + ez * ez < d * d) return true; }
    return false; };
}
function kinds(t) {
  var K = new Uint8Array(262144).fill(255), rv = 0, ri = 0, r, j, x, z, S = Q * 2, low = t.low = t.rim.length ? new Uint8Array(262144) : null;
  for (r = 0; r < t.n_gC; r++) {
    var n = t.gC[r * 2], m = t.gC[r * 2 + 1], k = t.gK[r * 2];
    for (j = 0; j < m; j += 3) {
      var a = (rv + t.gI[ri + j]) * 2, b = (rv + t.gI[ri + j + 1]) * 2, c = (rv + t.gI[ri + j + 2]) * 2;
      var ax = t.gX[a] * S + 255.5, az = t.gX[a + 1] * S + 255.5, bx = t.gX[b] * S + 255.5, bz = t.gX[b + 1] * S + 255.5, cx = t.gX[c] * S + 255.5, cz = t.gX[c + 1] * S + 255.5;
      var z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz))), z1 = Math.min(511, Math.floor(Math.max(az, bz, cz)));
      for (z = z0; z <= z1; z++) {
        var lo = 1e9, hi = -1e9, e, p, q, y0, y1;
        for (e = 0; e < 3; e++) {
          p = e === 0 ? ax : e === 1 ? bx : cx; y0 = e === 0 ? az : e === 1 ? bz : cz; q = e === 0 ? bx : e === 1 ? cx : ax; y1 = e === 0 ? bz : e === 1 ? cz : az;
          if ((y0 <= z && y1 >= z) || (y1 <= z && y0 >= z)) { if (Math.abs(y1 - y0) < 1e-6) { lo = Math.min(lo, p, q); hi = Math.max(hi, p, q); } else { var w = p + (q - p) * (z - y0) / (y1 - y0); lo = Math.min(lo, w); hi = Math.max(hi, w); } }
        }
        x = Math.max(0, Math.ceil(lo - 0.01)); hi = Math.min(511, hi + 0.01); if (x <= hi) { K.fill(k, z * 512 + x, z * 512 + Math.floor(hi) + 1); if (low && t.flat[r]) low.fill(1, z * 512 + x, z * 512 + Math.floor(hi) + 1); }
      }
    }
    rv += n; ri += m;
  }
  if (low) for (r = 0; r < 262144; r++) if (low[r] && K[r] !== 8) low[r] = 0;
  return K;
}

// Where no ground is drawn there is a building or water. What no roof covers and is at least 2.5 m wide is water; narrower, it is a crack
// between a wall and the sidewalk, which counts as part of the building.
function solid(K, h, cut) {
  var N = 512, n = N * N, A = new Uint8Array(n), B = new Uint8Array(n), i, x, z, run, v;
  for (z = 0; z < N; z++) for (x = 0; x < N; x++) { i = z * N + x; if (K[i] !== 255) continue; v = (z >> 1) * 256 + (x >> 1); if (cut && cut[v]) K[i] = 3; else if (h[v]) K[i] = 254; else A[i] = 1; }
  // shrink by 2 cells and grow back by 2 cells, along and then across (beyond the edge of the tile counts as more of the same)
  function pass(from, to, step, line, want) {   // to = want wherever a cell of `want` is within 2 along the line
    for (var l = 0; l < N; l++) { var o = l * line, last = -9; for (var k = 0; k < N + 2; k++) { if (k < N && from[o + k * step] === want) last = k; var c = k - 2; if (c >= 0) to[o + c * step] = k - last <= 4 ? want : 1 - want; } }
  }
  pass(A, B, 1, N, 0); pass(B, A, N, 1, 0); pass(A, B, 1, N, 1); pass(B, A, N, 1, 1);
  for (i = 0; i < n; i++) if (K[i] === 255 && !A[i]) K[i] = 254;
  return K;
}

// ------------------------------------------------------------------ props, sorted by kind: {kind: Float32Array of x y z yaw v1 v2}
function props(t, ox, oz) {
  var out = {}, i = 0, n = t.n_pK;
  while (i < n) {
    var k = t.pK[i], e = i; while (e < n && t.pK[e] === k) e++;
    var A = new Float32Array((e - i) * 6);
    for (var j = i, o = 0; j < e; j++, o += 6) { A[o] = ox + t.pX[j * 3] * Q; A[o + 1] = t.pX[j * 3 + 1] / 32; A[o + 2] = oz + t.pX[j * 3 + 2] * Q; A[o + 3] = t.pA[j * 3] / 40.7; A[o + 4] = t.pA[j * 3 + 1]; A[o + 5] = t.pA[j * 3 + 2]; }
    out[k] = A; i = e;
  }
  return out;
}

// the real trees of a tile (tools/city/treesbin.py, 5 bytes each) in place of the City's count of 2015: kind and trunk as there, and in the
// kind's higher places how tall and how wide (trees.js). Those inside a park are the park's own to draw (City.trees)
function grown(b, ox, oz) {
  var V = new DataView(b.buffer, b.byteOffset, b.byteLength), A = [], i, v, r, h; for (i = 0; i + 4 < b.length; i += 5) { r = b[i + 4]; if (r & 64) continue; v = V.getUint32(i, true); h = v >>> 25; A.push(ox - 128 + (v & 2047) / 8, 0.15, oz - 128 + (v >>> 11 & 2047) / 8, (v * 0.37) % 6.283, (v >>> 22 & 7) + 8 * (1 + h + 128 * (r & 63)), 4 + h * 0.4); }
  return new Float32Array(A);
}

// the skyline (tools/city/far.py, far.js): every square of it, one after the other, so that tiles asked for meanwhile don't wait
function far(m) {
  fetch(m.far).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(function (all) {
    var V = new DataView(all), o = 0;
    function next() {
      if (o >= all.byteLength) { self.postMessage({ id: m.id, end: 1 }); return; }
      var x = V.getInt8(o), z = V.getInt8(o + 1), n = V.getUint32(o + 4, true), part = all.slice(o + 8, o + 8 + n); o += 8 + n;
      return gunzip(new Response(part)).then(function (buf) {
        var t = unpack(buf), nr = [], q; for (q = 0; q < t.n_bI; q++) (nr[t.bK[q] >> 12] = nr[t.bK[q] >> 12] || {})[t.bK[q] & 4095] = q;
        for (q = 0; q < 16; q++) if (nr[q] && m.seen) repaint(t, m.seen[(x * 4 + (q & 3)) + '_' + (z * 4 + (q >> 2))], nr[q]);
        var W = walls(t, m), R = roofs(t, m), rn = new Uint32Array(t.n_bI), b, k, r = 0; for (b = 0; b < t.n_bI; b++) for (k = 0; k < t.bC[b * 2 + 1]; k++, r++) rn[b] += t.rC[r * 2 + 1];
        self.postMessage({ id: m.id, x: x, z: z, walls: W, roofs: R, nb: t.n_bI, bC: t.bC, rn: rn, bH: t.bH, bK: t.bK, bX: t.bX }, [W, R.v, R.i.buffer, rn.buffer]);
        return new Promise(function (ok) { setTimeout(ok, 15); });
      }).then(next);
    }
    return next();
  }).catch(function (e) { self.postMessage({ id: m.id, error: String(e && e.message || e) }); });
}
self.onmessage = function (ev) {
  var m = ev.data; if (m.far) { far(m); return; }
  if (m.file) { fetch(m.file).then(function (r) { if (!r.ok) throw 0; return gunzip(r); }).then(function (b) { self.postMessage({ id: m.id, buf: b }, [b]); }, function () { self.postMessage({ id: m.id, buf: null }); }); return; }
  fetch(m.url).then(function (r) { if (!r.ok) throw new Error(r.status + ' ' + m.url); return gunzip(r); }).then(function (buf) {
    var t = unpack(buf), ox = m.tx * 256 + 128, oz = m.tz * 256 + 128, W, R, G, M, P = props(t, ox, oz), H, K; relay(t, m); strip(t, m.tx * 256, m.tz * 256); M = marks(t); var pnt = painted(t, m); repaint(t, m.seen); if (m.trees) P[0] = grown(m.trees, ox, oz);
    m.skip = skipped(t, m); K = kinds(t); if (!m.far) { lift(t, K, m.tx * 256, m.tz * 256); var GT = gates(t, m.tx * 256, m.tz * 256); if (GT.length) gated(t, K, GT); } W = cut(t, walls(t, m)); R = roofs(t, m); H = heights(t, m); K = solid(K, H.h, H.cut); G = ground(t, K);
    ashore(t, K, P, ox - 128, oz - 128);
    var bld = new Uint8Array(t.bI), msg = { id: m.id, real: !!m.trees, tops: tops(t, m, ox, oz), walls: W, roofs: R, ground: G, marks: M, h: H.h, hf: H.f, own: H.own, from: H.from, kinds: K, low: t.low || null, lowEnd: t.lowEnd ? t.lowEnd.map(function (q) { return q.map(function (c) { return [c[0] / 64 + ox, c[1] / 64 + oz]; }); }) : null, painted: pnt, props: P, txt: t.txt, nb: t.n_bI, bI: bld, bC: t.bC, bH: t.bH };
    var tr = [W, R.v, R.i.buffer, G.v, G.i.buffer, M.v, M.i.buffer, H.h.buffer, H.f.buffer, H.own.buffer, K.buffer, bld.buffer, t.bC.buffer, t.bH.buffer]; for (var k in P) tr.push(P[k].buffer); if (t.low) tr.push(t.low.buffer); if (pnt) tr.push(pnt.buffer);
    self.postMessage(msg, tr);
  }).catch(function (e) { self.postMessage({ id: m.id, error: String(e && e.message || e) }); });
};
