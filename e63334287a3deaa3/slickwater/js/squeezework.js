/*
 * The helper of squeeze.js: takes a picture as it lies in its file (webp, png, jpg) and packs it the way graphics cards read it straight from
 * their memory, with all its smaller sizes. A colour becomes BC7 (a quarter of the room: one line of colour through every 4 x 4 pixels, 16 steps
 * on it, ends of 8 bits), a direction BC5 (two numbers with 8 steps each; half the room). Off the page's own thread: a third of a second for 1536 x 1024.
 *
 *   in   { id, buf, type } a file, or { id, px, w, h } four bytes a pixel, or { id, bmp } a bitmap (it is closed), and
 *        kind: 'c' colour | 'a' colour with a cut-out | 'd' four numbers that are no colour | 'n' direction (two) | 'r' one number | 'p' plain (an ImageBitmap comes back)
 *        phone: packed the way a phone's card reads it (ASTC, EAC) instead of a computer's (BC7, BC5, BC4)
 *        div: 2 for half its size, size: [w, h] for that size, cut: [x, y, w, h] a piece of it, flip: upside down, small: 256 for a small copy too, levels: only so many sizes
 *   out  { id, w, h, data, mips: [[w, h, from, length] ...] } or { id, w, h, bmp }, with small (RGBA bytes); { id, bad } when it can't
 */
(function () {
'use strict';
var LIN = new Uint16Array(256), SRG = new Uint8Array(65536), i;   // (light is averaged, not its numbers)
for (i = 0; i < 256; i++) { var c = i / 255; LIN[i] = Math.round((c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)) * 65535); }
for (i = 0; i < 65536; i++) { var v = i / 65535; SRG[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); }

// half as wide and high
function half(p, w, h, light) {
  var W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), q = new Uint8Array(W * H * 4), x, y, k, o = 0, dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0;
  for (y = 0; y < H; y++) for (x = 0; x < W; x++, o += 4) { var a = (y * 2 * w + x * 2) * 4, b = a + dx, c = a + dy, d = b + dy; for (k = 0; k < 3; k++) q[o + k] = light ? SRG[(LIN[p[a + k]] + LIN[p[b + k]] + LIN[p[c + k]] + LIN[p[d + k]] + 2) >> 2] : (p[a + k] + p[b + k] + p[c + k] + p[d + k] + 2) >> 2; q[o + 3] = (p[a + 3] + p[b + 3] + p[c + 3] + p[d + 3] + 2) >> 2; }
  return q;
}
var STEP = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64].map(function (n) { return n / 64; });
var R = new Float32Array(16), G = new Float32Array(16), B = new Float32Array(16), N = new Uint8Array(16), NEAR = new Uint8Array(1025); for (i = 0; i <= 1024; i++) { var best = 0; for (var j = 1; j < 16; j++) if (Math.abs(STEP[j] - i / 1024) < Math.abs(STEP[best] - i / 1024)) best = j; NEAR[i] = best; }

// BC7, its mode 6 (opaque)
function bc7(p, w, h, out, o) {
  var bw = (w + 3) >> 2, bh = (h + 3) >> 2, bx, by, x, y, k, q, n, t, f;
  for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++, o += 4) {
    var mr = 0, mg = 0, mb = 0; k = 0;
    for (y = 0; y < 4; y++) { n = Math.min(h - 1, by * 4 + y) * w; for (x = 0; x < 4; x++, k++) { q = (n + Math.min(w - 1, bx * 4 + x)) * 4; mr += R[k] = p[q]; mg += G[k] = p[q + 1]; mb += B[k] = p[q + 2]; } }
    mr /= 16; mg /= 16; mb /= 16; var rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0;
    for (k = 0; k < 16; k++) { var r = R[k] - mr, g = G[k] - mg, b = B[k] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; }
    // the way the colours lie: the longest axis of their cloud
    var vx = rr, vy = rg, vz = rb; if (gg > rr && gg >= bb) { vx = rg; vy = gg; vz = gb; } else if (bb > rr) { vx = rb; vy = gb; vz = bb; }
    for (n = 0; n < 4; n++) { var ax = rr * vx + rg * vy + rb * vz, ay = rg * vx + gg * vy + gb * vz, az = rb * vx + gb * vy + bb * vz; f = Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az)); if (f < 1e-6) break; vx = ax / f; vy = ay / f; vz = az / f; }
    f = vx * vx + vy * vy + vz * vz; var lo = 0, hi = 0; if (f > 1e-9) { lo = 1e9; hi = -1e9; for (k = 0; k < 16; k++) { t = ((R[k] - mr) * vx + (G[k] - mg) * vy + (B[k] - mb) * vz) / f; if (t < lo) lo = t; if (t > hi) hi = t; } }
    var r0 = mr + vx * lo, g0 = mg + vy * lo, b0 = mb + vz * lo, r1 = mr + vx * hi, g1 = mg + vy * hi, b1 = mb + vz * hi, R0, G0, B0, R1, G1, B1;
    for (n = 0; ; n++) {
      R0 = end(r0); G0 = end(g0); B0 = end(b0); R1 = end(r1); G1 = end(g1); B1 = end(b1);
      var er = R1 * 2 + 1 - (r = R0 * 2 + 1), eg = G1 * 2 + 1 - (g = G0 * 2 + 1), eb = B1 * 2 + 1 - (b = B0 * 2 + 1), l = er * er + eg * eg + eb * eb; if (!l) { N.fill(0); break; }
      var aa = 0, ab = 0, cc = 0, xr = 0, xg = 0, xb = 0, yr = 0, yg = 0, yb = 0; l = 1024 / l;
      for (k = 0; k < 16; k++) { t = ((R[k] - r) * er + (G[k] - g) * eg + (B[k] - b) * eb) * l; q = N[k] = NEAR[t < 0 ? 0 : t > 1024 ? 1024 : t + 0.5 | 0]; if (n) continue; q = STEP[q]; t = 1 - q; aa += t * t; ab += t * q; cc += q * q; xr += t * R[k]; xg += t * G[k]; xb += t * B[k]; yr += q * R[k]; yg += q * G[k]; yb += q * B[k]; }
      if (n) break; f = aa * cc - ab * ab; if (f < 1e-4) break; f = 1 / f;   // (the ends that fit these steps best, once)
      r0 = (xr * cc - yr * ab) * f; g0 = (xg * cc - yg * ab) * f; b0 = (xb * cc - yb * ab) * f; r1 = (yr * aa - xr * ab) * f; g1 = (yg * aa - xg * ab) * f; b1 = (yb * aa - xb * ab) * f;
    }
    if (N[0] > 7) { t = R0; R0 = R1; R1 = t; t = G0; G0 = G1; G1 = t; t = B0; B0 = B1; B1 = t; for (k = 0; k < 16; k++) N[k] = 15 - N[k]; }   // (the first one's highest bit isn't written)
    out[o] = 64 | R0 << 7 | R1 << 14 | G0 << 21 | G1 << 28; out[o + 1] = G1 >> 4 | B0 << 3 | B1 << 10 | 127 << 17 | 127 << 24 | 1 << 31;
    out[o + 2] = 1 | N[0] << 1 | N[1] << 4 | N[2] << 8 | N[3] << 12 | N[4] << 16 | N[5] << 20 | N[6] << 24 | N[7] << 28; out[o + 3] = N[8] | N[9] << 4 | N[10] << 8 | N[11] << 12 | N[12] << 16 | N[13] << 20 | N[14] << 24 | N[15] << 28;
  }
  return o;
}
function end(v) { v = Math.round((v - 1) / 2); return v < 0 ? 0 : v > 127 ? 127 : v; }

// BC7 with a cut-out, or four numbers that have little to do with each other: mode 6 again, now with one line through all four, or mode 5, in which
// one of the four goes by itself (four steps each), whichever comes nearer. X: the 16 pixels; a line: its ends in L (0-3, 4-7), its steps in N
var X = new Float32Array(64), C4 = new Float64Array(16), V4 = new Float64Array(4), L4 = new Float64Array(8), E4 = new Int32Array(8), S5 = [0, 21 / 64, 43 / 64, 1], N5 = new Uint8Array(16), A5 = new Uint8Array(16), F5 = new Int32Array(8), RES = new Float64Array(4);
function line4(skip) {   // the longest axis of the cloud, without the number `skip`: L4
  var c, k, d, n, f = 0, b = 0, m0 = 0, m1 = 0, m2 = 0, m3 = 0; for (k = 0; k < 64; k += 4) { m0 += X[k]; m1 += X[k + 1]; m2 += X[k + 2]; m3 += X[k + 3]; } m0 /= 16; m1 /= 16; m2 /= 16; m3 /= 16; if (skip === 0) m0 = 0; else if (skip === 1) m1 = 0; else if (skip === 2) m2 = 0; else if (skip === 3) m3 = 0;
  var s0 = skip === 0 ? 0 : 1, s1 = skip === 1 ? 0 : 1, s2 = skip === 2 ? 0 : 1, s3 = skip === 3 ? 0 : 1, a = 0, e = 0, g = 0, h = 0, i = 0, j = 0, l = 0, o = 0, q = 0, r = 0, x, y, z, w;
  for (k = 0; k < 64; k += 4) { x = (X[k] - m0) * s0; y = (X[k + 1] - m1) * s1; z = (X[k + 2] - m2) * s2; w = (X[k + 3] - m3) * s3; a += x * x; e += x * y; g += x * z; h += x * w; i += y * y; j += y * z; l += y * w; o += z * z; q += z * w; r += w * w; }
  var v0, v1, v2, v3; if (a >= i && a >= o && a >= r) { v0 = a; v1 = e; v2 = g; v3 = h; } else if (i >= o && i >= r) { v0 = e; v1 = i; v2 = j; v3 = l; } else if (o >= r) { v0 = g; v1 = j; v2 = o; v3 = q; } else { v0 = h; v1 = l; v2 = q; v3 = r; }
  for (n = 0; n < 5; n++) { x = a * v0 + e * v1 + g * v2 + h * v3; y = e * v0 + i * v1 + j * v2 + l * v3; z = g * v0 + j * v1 + o * v2 + q * v3; w = h * v0 + l * v1 + q * v2 + r * v3; f = Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)); if (f < 1e-6) break; v0 = x / f; v1 = y / f; v2 = z / f; v3 = w / f; }
  f = v0 * v0 + v1 * v1 + v2 * v2 + v3 * v3; var lo = 0, hi = 0; if (f > 1e-9) { lo = 1e9; hi = -1e9; for (k = 0; k < 64; k += 4) { d = ((X[k] - m0) * s0 * v0 + (X[k + 1] - m1) * s1 * v1 + (X[k + 2] - m2) * s2 * v2 + (X[k + 3] - m3) * s3 * v3) / f; if (d < lo) lo = d; if (d > hi) hi = d; } }
  L4[0] = m0 + v0 * lo; L4[1] = m1 + v1 * lo; L4[2] = m2 + v2 * lo; L4[3] = m3 + v3 * lo; L4[4] = m0 + v0 * hi; L4[5] = m1 + v1 * hi; L4[6] = m2 + v2 * hi; L4[7] = m3 + v3 * hi; void b; void c;
}
// steps along the line whose ends are in E (as the card reads them), into `to`; what is left over for each number in RES; then the ends that fit those steps best, in L4
function steps4(E, W, to, skip) {
  var d0 = E[4] - E[0], d1 = E[5] - E[1], d2 = E[6] - E[2], d3 = E[7] - E[3], l, k, i, t, q, s, u, aa = 0, ab = 0, bb = 0, n = W.length - 1, e = 0, f; if (skip === 0) d0 = 0; else if (skip === 1) d1 = 0; else if (skip === 2) d2 = 0; else if (skip === 3) d3 = 0;
  l = d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3; l = l ? 1 / l : 0; RES[0] = RES[1] = RES[2] = RES[3] = 0; var p0 = 0, p1 = 0, p2 = 0, p3 = 0, q0 = 0, q1 = 0, q2 = 0, q3 = 0;
  for (k = 0, i = 0; k < 64; k += 4, i++) {
    t = ((X[k] - E[0]) * d0 + (X[k + 1] - E[1]) * d1 + (X[k + 2] - E[2]) * d2 + (X[k + 3] - E[3]) * d3) * l; q = Math.round(t * n); q = q < 0 ? 0 : q > n ? n : q; if (q < n && Math.abs(W[q + 1] - t) < Math.abs(W[q] - t)) q++; else if (q && Math.abs(W[q - 1] - t) < Math.abs(W[q] - t)) q--; to[i] = q; s = W[q]; u = 1 - s;
    if (skip !== 0) { f = X[k] - E[0] - d0 * s; RES[0] += f * f; } if (skip !== 1) { f = X[k + 1] - E[1] - d1 * s; RES[1] += f * f; } if (skip !== 2) { f = X[k + 2] - E[2] - d2 * s; RES[2] += f * f; } if (skip !== 3) { f = X[k + 3] - E[3] - d3 * s; RES[3] += f * f; }
    aa += u * u; ab += s * u; bb += s * s; p0 += u * X[k]; p1 += u * X[k + 1]; p2 += u * X[k + 2]; p3 += u * X[k + 3]; q0 += s * X[k]; q1 += s * X[k + 1]; q2 += s * X[k + 2]; q3 += s * X[k + 3];
  }
  e = RES[0] + RES[1] + RES[2] + RES[3]; f = aa * bb - ab * ab; if (f < 1e-4) return e; f = 1 / f;
  L4[0] = (p0 * bb - q0 * ab) * f; L4[1] = (p1 * bb - q1 * ab) * f; L4[2] = (p2 * bb - q2 * ab) * f; L4[3] = (p3 * bb - q3 * ab) * f; L4[4] = (q0 * aa - p0 * ab) * f; L4[5] = (q1 * aa - p1 * ab) * f; L4[6] = (q2 * aa - p2 * ab) * f; L4[7] = (q3 * aa - p3 * ab) * f; return e;
}
function ends6(E) {   // 7 bits each and one more that all four of an end share
  for (var g = 0; g < 8; g += 4) { var be = 1e18, bp = 0, p, c, v, y, e; for (p = 0; p < 2; p++) { e = 0; for (c = 0; c < 4; c++) { v = L4[g + c]; v = v < 0 ? 0 : v > 255 ? 255 : v; y = Math.round((v - p) / 2); y = (y < 0 ? 0 : y > 127 ? 127 : y) * 2 + p; e += (y - v) * (y - v); if (c === 3 && (v < 0.5 && y || v > 254.5 && y < 255)) e += 50; } if (e < be) { be = e; bp = p; } } for (c = 0; c < 4; c++) { v = Math.round((L4[g + c] - bp) / 2); E[g + c] = (v < 0 ? 0 : v > 127 ? 127 : v) * 2 + bp; } }
}
function ends5(E) { for (var c = 0; c < 8; c++) { var v = Math.round(L4[c] * 127 / 255); v = v < 0 ? 0 : v > 127 ? 127 : v; E[c] = v << 1 | v >> 6; } }
var OUT, AT; function bits(v, n) { var w = AT >> 5, s = AT & 31; OUT[w] |= v << s; if (s + n > 32) OUT[w + 1] |= v >>> 32 - s; AT += n; }
var TMP = new Uint8Array(16), Q = new Int32Array(8);
function bc7a(p, w, h, out, o) {
  var bw = (w + 3) >> 2, bh = (h + 3) >> 2, bx, by, x, y, k, q, n, c, e, f, t; OUT = out;
  for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++, o += 4) {
    k = 0; for (y = 0; y < 4; y++) { n = Math.min(h - 1, by * 4 + y) * w; for (x = 0; x < 4; x++) { q = (n + Math.min(w - 1, bx * 4 + x)) * 4; X[k++] = p[q]; X[k++] = p[q + 1]; X[k++] = p[q + 2]; X[k++] = p[q + 3]; } }
    line4(-1); ends6(E4); e = steps4(E4, STEP, N, -1); if (e > 8) { ends6(Q); f = steps4(Q, STEP, TMP, -1); if (f < e) { e = f; E4.set(Q); N.set(TMP); } else f = steps4(E4, STEP, TMP, -1); }
    var rot = -1, a0 = 0, a1 = 0;
    if (e > 40) {   // the number that this line serves worst by itself, and the cut-out
      var w1 = 0; for (c = 1; c < 4; c++) if (RES[c] > RES[w1]) w1 = c;
      for (t = 0; t < (w1 === 3 ? 1 : 2); t++) {
        c = t ? 3 : w1; var lo = 255, hi = 0, r = 0, g; for (k = c; k < 64; k += 4) { if (X[k] < lo) lo = X[k]; if (X[k] > hi) hi = X[k]; } g = hi > lo ? 3 / (hi - lo) : 0; for (k = 0; k < 16; k++) { q = Math.round((X[k * 4 + c] - lo) * g); f = X[k * 4 + c] - lo - (hi - lo) * S5[q]; r += f * f; }
        if (r >= e) continue; line4(c); ends5(Q); f = steps4(Q, S5, TMP, c); if (f + r > 8) { var G0 = f; ends5(F5); f = steps4(F5, S5, N5, c); if (f < G0) { Q.set(F5); TMP.set(N5); } else f = G0; }
        if (f + r < e) { e = f + r; rot = c; E4.set(Q); N.set(TMP); a0 = lo; a1 = hi; for (k = 0; k < 16; k++) A5[k] = Math.round((X[k * 4 + c] - lo) * g); }
      }
    }
    AT = o * 32; out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
    if (rot < 0) {
      if (N[0] > 7) { for (c = 0; c < 4; c++) { t = E4[c]; E4[c] = E4[c + 4]; E4[c + 4] = t; } for (k = 0; k < 16; k++) N[k] = 15 - N[k]; }
      bits(64, 7); for (c = 0; c < 4; c++) { bits(E4[c] >> 1, 7); bits(E4[c + 4] >> 1, 7); } bits(E4[0] & 1, 1); bits(E4[4] & 1, 1); bits(N[0], 3); for (k = 1; k < 16; k++) bits(N[k], 4);
    } else {
      if (N[0] > 1) { for (c = 0; c < 4; c++) { t = E4[c]; E4[c] = E4[c + 4]; E4[c + 4] = t; } for (k = 0; k < 16; k++) N[k] = 3 - N[k]; }
      if (A5[0] > 1) { t = a0; a0 = a1; a1 = t; for (k = 0; k < 16; k++) A5[k] = 3 - A5[k]; }
      bits(32, 6); bits(rot === 3 ? 0 : rot + 1, 2); for (c = 0; c < 3; c++) { q = c === rot ? 3 : c; bits(E4[q] >> 1, 7); bits(E4[q + 4] >> 1, 7); } bits(a0, 8); bits(a1, 8);   // (the one by itself stands where the cut-out does, and the cut-out in its place)
      bits(N[0], 1); for (k = 1; k < 16; k++) bits(N[k], 2); bits(A5[0], 1); for (k = 1; k < 16; k++) bits(A5[k], 2);
    }
  }
  return o;
}

// BC5: the first two numbers of every pixel; BC4 only the first
function bc4(p, w, h, out, o) { return bc5(p, w, h, out, o, 1); }
function bc5(p, w, h, out, o, one) {
  var bw = (w + 3) >> 2, bh = (h + 3) >> 2, bx, by, x, y, k, q, n, c;
  for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) for (c = 0; c < (one || 2); c++, o += 2) {
    var lo = 255, hi = 0; k = 0; for (y = 0; y < 4; y++) { n = Math.min(h - 1, by * 4 + y) * w; for (x = 0; x < 4; x++) { q = N[k++] = p[(n + Math.min(w - 1, bx * 4 + x)) * 4 + c]; if (q < lo) lo = q; if (q > hi) hi = q; } }
    var a = 0, b = 0, f = hi > lo ? 7 / (hi - lo) : 0; if (f) for (k = 0; k < 16; k++) { q = (N[k] - lo) * f + 0.5 | 0; q = q === 7 ? 0 : q === 0 ? 1 : 8 - q; if (k < 8) a |= q << k * 3; else b |= q << (k - 8) * 3; }
    out[o] = hi | lo << 8 | (a & 65535) << 16; out[o + 1] = a >>> 16 | b << 8;
  }
  return o;
}
// ---- the kinds a phone's card reads: ASTC in blocks of 4 x 4 for colours, EAC for one and two numbers. As much room as the ones above, and made the same way: a line through the colours of a block, steps along it.
// An ASTC block says itself how it is laid out. Three ways are used here: opaque (ends of 8 bits, 8 steps), with a cut-out (ends of 192 levels, 8 steps),
// and one number by itself (ends of 48 levels, 4 steps for the three, 4 for the one).
var S8 = [0, 9, 18, 27, 37, 46, 55, 64].map(function (n) { return n / 64; }), TRIT = new Uint8Array(243);   // TRIT: the eight bits that stand for five numbers of three
(function () {
  for (var T = 255; T >= 0; T--) {
    var C, t0, t1, t2, t3, t4; if ((T >> 2 & 7) === 7) { C = (T >> 5 & 7) << 2 | T & 3; t4 = t3 = 2; } else { C = T & 31; if ((T >> 5 & 3) === 3) { t4 = 2; t3 = T >> 7; } else { t4 = T >> 7; t3 = T >> 5 & 3; } }
    if ((C & 3) === 3) { t2 = 2; t1 = C >> 4; t0 = (C >> 3 & 1) << 1 | (C >> 2 & 1) & ~(C >> 3 & 1); } else if ((C >> 2 & 3) === 3) { t2 = 2; t1 = 2; t0 = C & 3; } else { t2 = C >> 4; t1 = C >> 2 & 3; t0 = (C >> 1 & 1) << 1 | (C & 1) & ~(C >> 1 & 1); }
    TRIT[t0 + 3 * t1 + 9 * t2 + 27 * t3 + 81 * t4] = T;
  }
})();
// what the card makes of each level of an end (n plain bits and one number of three), and the level nearest to each value from 0 to 255
function levels(n) {
  var L = { n: n, of: new Uint8Array(3 << n), at: new Uint8Array(256) }, v, i, b, B, C = n === 6 ? 5 : 22;
  for (v = 0; v < 3 << n; v++) { var m = v & (1 << n) - 1, D = v >> n, A = m & 1 ? 511 : 0; b = m >> 1; B = n === 6 ? b << 4 | b >> 4 : b << 6 | b; var t = D * C + B ^ A; L.of[v] = A & 128 | t >> 2; }
  for (i = 0; i < 256; i++) { b = 0; for (v = 1; v < 3 << n; v++) if (Math.abs(L.of[v] - i) < Math.abs(L.of[b] - i)) b = v; L.at[i] = b; } return L;
}
var L192 = levels(6), L48 = levels(4), LV = new Int32Array(8);
function byte(v) { v = Math.round(v); return v < 0 ? 0 : v > 255 ? 255 : v; }
function endsA(E, L) { for (var c = 0; c < 8; c++) E[c] = L ? L.of[L.at[byte(L4[c])]] : byte(L4[c]); }
// eight ends as five and three numbers of three with their plain bits between
function trits(L) { var n = L.n, m = (1 << n) - 1, i, T; for (i = 0; i < 8; i++) LV[i] = L.at[Q[(i & 1) * 4 + (i >> 1)]]; for (i = 0; i < 8; i += 5) { T = TRIT[(LV[i] >> n) + 3 * (LV[i + 1] >> n) + 9 * (LV[i + 2] >> n) + (i ? 0 : 27 * (LV[3] >> n) + 81 * (LV[4] >> n))]; bits(LV[i] & m, n); bits(T & 3, 2); bits(LV[i + 1] & m, n); bits(T >> 2 & 3, 2); bits(LV[i + 2] & m, n); bits(T >> 4 & 1, 1); if (!i) { bits(LV[3] & m, n); bits(T >> 5 & 3, 2); bits(LV[4] & m, n); bits(T >> 7, 1); } } }
// the steps are written from the block's other end, backwards
function back(o, i, v, n) { for (var b = 0; b < n; b++, i++) if (v >> b & 1) { var k = 127 - i; OUT[o + (k >> 5)] |= 1 << (k & 31); } }
function flip4(E, W, n) { var c, t; for (c = 0; c < 4; c++) { t = E[c]; E[c] = E[c + 4]; E[c + 4] = t; } for (c = 0; c < 16; c++) W[c] = n - W[c]; }
function astc(p, w, h, out, o) { return astca(p, w, h, out, o, true); }
function astca(p, w, h, out, o, solid) {
  var bw = (w + 3) >> 2, bh = (h + 3) >> 2, bx, by, x, y, k, q, n, c, e, f, t, L = solid ? null : L192, skip = solid ? 3 : -1; OUT = out;
  for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++, o += 4) {
    k = 0; for (y = 0; y < 4; y++) { n = Math.min(h - 1, by * 4 + y) * w; for (x = 0; x < 4; x++) { q = (n + Math.min(w - 1, bx * 4 + x)) * 4; X[k++] = p[q]; X[k++] = p[q + 1]; X[k++] = p[q + 2]; X[k++] = p[q + 3]; } }
    line4(skip); endsA(E4, L); e = steps4(E4, S8, N, skip); if (e > 8) { endsA(Q, L); f = steps4(Q, S8, TMP, skip); if (f < e) { e = f; E4.set(Q); N.set(TMP); } else steps4(E4, S8, TMP, skip); }
    var rot = -1;
    if (!solid && e > 60) {   // the number that this line serves worst by itself, and the cut-out
      var w1 = 0; for (c = 1; c < 4; c++) if (RES[c] > RES[w1]) w1 = c;
      for (t = 0; t < (w1 === 3 ? 1 : 2); t++) {
        c = t ? 3 : w1; var lo = 255, hi = 0, r = 0, g; for (k = c; k < 64; k += 4) { if (X[k] < lo) lo = X[k]; if (X[k] > hi) hi = X[k]; } lo = L48.of[L48.at[lo]]; hi = L48.of[L48.at[hi]]; g = hi > lo ? 3 / (hi - lo) : 0;
        for (k = 0; k < 16; k++) { q = Math.round((X[k * 4 + c] - lo) * g); q = q < 0 ? 0 : q > 3 ? 3 : q; f = X[k * 4 + c] - lo - (hi - lo) * S5[q]; r += f * f; N5[k] = q; }
        if (r >= e) continue; line4(c); endsA(Q, L48); f = steps4(Q, S5, TMP, c); if (f + r > 8) { endsA(F5, L48); var s = new Uint8Array(16); y = steps4(F5, S5, s, c); if (y < f) { f = y; Q.set(F5); TMP.set(s); } }
        if (f + r < e) { e = f + r; rot = c; E4.set(Q); N.set(TMP); E4[c] = lo; E4[c + 4] = hi; A5.set(N5); }
      }
    }
    AT = o * 32; out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; if (solid) E4[3] = E4[7] = 255;
    if (E4[4] + E4[5] + E4[6] < E4[0] + E4[1] + E4[2]) { flip4(E4, N, rot < 0 ? 7 : 3); if (rot >= 0) for (k = 0; k < 16; k++) A5[k] = 3 - A5[k]; }   // (the brighter end second, or the card reads them another way)
    if (rot < 0) {
      bits(83, 11); bits(0, 2); bits(solid ? 8 : 12, 4); if (solid) for (c = 0; c < 3; c++) { bits(E4[c], 8); bits(E4[c + 4], 8); } else { Q.set(E4); trits(L192); }
      for (k = 0; k < 16; k++) back(o, k * 3, N[k], 3);
    } else { bits(1090, 11); bits(0, 2); bits(12, 4); Q.set(E4); trits(L48); AT = o * 32 + 62; bits(rot, 2); for (k = 0; k < 16; k++) { back(o, k * 4, N[k], 2); back(o, k * 4 + 2, A5[k], 2); } }
  }
  return o;
}
// EAC: a middle, a stretch and one of 16 sets of eight steps for each number
var EAC = [[-3, -6, -9, -15, 2, 5, 8, 14], [-3, -7, -10, -13, 2, 6, 9, 12], [-2, -5, -8, -13, 1, 4, 7, 12], [-2, -4, -6, -13, 1, 3, 5, 12], [-3, -6, -8, -12, 2, 5, 7, 11], [-3, -7, -9, -11, 2, 6, 8, 10], [-4, -7, -8, -11, 3, 6, 7, 10], [-3, -5, -8, -11, 2, 4, 7, 10],
  [-2, -6, -8, -10, 1, 5, 7, 9], [-2, -5, -8, -10, 1, 4, 7, 9], [-2, -4, -8, -10, 1, 3, 7, 9], [-2, -5, -7, -10, 1, 4, 6, 9], [-3, -4, -7, -10, 2, 3, 6, 9], [-1, -2, -3, -10, 0, 1, 2, 9], [-4, -6, -8, -9, 3, 5, 7, 8], [-3, -5, -7, -9, 2, 4, 6, 8]], ORD = [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15],
  STEPOF = EAC.map(function (M) { var o = new Uint8Array(65), i, q; for (i = 0; i < 65; i++) for (q = 1; q < 8; q++) if (Math.abs(M[q] - (i / 2 - 16)) < Math.abs(M[o[i]] - (i / 2 - 16))) o[i] = q; return o; });   // (which step is nearest, for every half from -16 to 16)
function eac1(p, w, h, out, o) { return eac2(p, w, h, out, o, 1); }
function eac2(p, w, h, out, o, one) {
  var bw = (w + 3) >> 2, bh = (h + 3) >> 2, bx, by, x, y, k, q, n, c, t, m, V = new Float32Array(16), I = new Uint8Array(16), J = new Uint8Array(16), u8 = new Uint8Array(out.buffer), at = o * 4;
  for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) for (c = 0; c < (one || 2); c++, at += 8) {
    var lo = 1e9, hi = -1; k = 0; for (y = 0; y < 4; y++) { n = Math.min(h - 1, by * 4 + y) * w; for (x = 0; x < 4; x++) { q = V[k++] = p[(n + Math.min(w - 1, bx * 4 + x)) * 4 + c] * 2047 / 255; if (q < lo) lo = q; if (q > hi) hi = q; } }
    var be = 1e18, bb = 0, bm = 0, bt = 13;
    for (t = 0; t < 16 && be > 200; t++) {
      var M = EAC[t], m0 = (hi - lo) / 8 / (M[7] - M[3]), one1 = Math.max(1, Math.round(m0)); if (hi - lo < 4 && t !== 13) continue;
      for (m = one1; m <= one1 + 1 && m < 16; m++) {
        var b = Math.round(((lo + hi) / 2 - 4 - (M[7] + M[3]) * 4 * m) / 8), e = 0; b = b < 0 ? 0 : b > 255 ? 255 : b; if (hi - lo < 4) b = Math.max(0, Math.min(255, Math.round((lo - 4) / 8)));
        var zero = b * 8 + 4, per = m * 8, O = STEPOF[t], u, z; for (k = 0; k < 16 && e < be; k++) { u = ((V[k] - zero) / per + 16) * 2 + 0.5 | 0; q = J[k] = O[u < 0 ? 0 : u > 64 ? 64 : u]; z = zero + M[q] * per; z = (z < 0 ? 0 : z > 2047 ? 2047 : z) - V[k]; e += z * z; }
        if (e < be) { be = e; bb = b; bm = m; bt = t; I.set(J); }
      }
    }
    u8[at] = bb; u8[at + 1] = bm << 4 | bt; var a = 0, z2 = 0; for (k = 0; k < 8; k++) a = a << 3 | I[ORD[k]]; for (; k < 16; k++) z2 = z2 << 3 | I[ORD[k]]; u8[at + 2] = a >> 16; u8[at + 3] = a >> 8; u8[at + 4] = a; u8[at + 5] = z2 >> 16; u8[at + 6] = z2 >> 8; u8[at + 7] = z2;
  }
  return at / 4;
}

var HOW = { c: bc7, a: bc7a, d: bc7a, n: bc5, r: bc4 }, PHONE = { c: astc, a: astca, d: astca, n: eac2, r: eac1 };
function pack(p, w, h, kind, levels, phone) {
  var L = [], n = 0, x = w, y = h, B = kind === 'r' ? 8 : 16; for (;;) { var s = ((x + 3) >> 2) * ((y + 3) >> 2) * B; L.push([x, y, n, s]); n += s; if (x === 1 && y === 1 || L.length === levels) break; x = Math.max(1, x >> 1); y = Math.max(1, y >> 1); }
  var out = new Int32Array(n / 4); L.forEach(function (m, i) { if (i) p = half(p, L[i - 1][0], L[i - 1][1], kind === 'c' || kind === 'a'); (phone ? PHONE : HOW)[kind](p, m[0], m[1], out, m[2] / 4); }); return { data: new Uint8Array(out.buffer), mips: L };
}

if (typeof module !== 'undefined') { module.exports = pack; return; }   // (a test in node)
function four(a) { var n = a.length / 2, o = new Uint8Array(n * 4), i; for (i = 0; i < n; i++) { o[i * 4] = a[i * 2]; o[i * 4 + 1] = a[i * 2 + 1]; } return o; }   // (two numbers a pixel)
// the numbers of a bitmap. Where the fourth one counts a 2D canvas won't do (it multiplies the others by it and rounds): a graphics card reads them as they are
var gl = null, no3 = false;
function pixels(m, exact) {
  var w = m.width, h = m.height, x, px;
  if (exact && !no3) try {
    if (!gl) { gl = new OffscreenCanvas(4, 4).getContext('webgl2', { antialias: false, depth: false, alpha: true }); gl.bindTexture(3553, gl.createTexture()); gl.texParameteri(3553, 10241, 9728); gl.bindFramebuffer(36160, gl.createFramebuffer()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, 0); gl.tex = gl.getParameter(32873); }
    gl.texImage2D(3553, 0, 32856, 6408, 5121, m); gl.framebufferTexture2D(36160, 36064, 3553, gl.tex, 0); px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, 6408, 5121, px); if (!gl.getError() && !gl.isContextLost()) return px; no3 = true;
  } catch (e) { no3 = true; }
  x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); return x.getImageData(0, 0, w, h).data;
}
self.onmessage = function (e) {
  var d = e.data, how = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, t0 = performance.now(), blob = d.buf && new Blob([d.buf], { type: d.type });
  if (d.px) { if (d.px.length === d.w * d.h * 2) d.px = four(d.px); var z = pack(d.px, d.w, d.h, d.kind, d.levels, d.phone); postMessage({ id: d.id, w: d.w, h: d.h, data: z.data, mips: z.mips, ms: performance.now() - t0 }, [z.data.buffer]); return; }
  if (d.flip) how.imageOrientation = 'flipY'; if (d.size) { how.resizeWidth = d.size[0]; how.resizeHeight = d.size[1]; how.resizeQuality = 'high'; }
  Promise.resolve(d.bmp || (d.cut ? createImageBitmap(blob, d.cut[0], d.cut[1], d.cut[2], d.cut[3], how) : createImageBitmap(blob, how))).then(function (m) { if (!(d.div > 1)) return m; how.resizeWidth = m.width / d.div; how.resizeHeight = m.height / d.div; how.resizeQuality = 'medium'; return createImageBitmap(m, how).then(function (s) { m.close(); return s; }); }).then(function (m) {
    var w = m.width, h = m.height, r = { id: d.id, w: w, h: h }, give = [], x;
    if (d.small) { x = new OffscreenCanvas(d.small, d.small).getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, d.small, d.small); r.small = new Uint8Array(x.getImageData(0, 0, d.small, d.small).data.buffer); give.push(r.small.buffer); }
    if (d.kind === 'p') { r.bmp = m; give.push(m); } else { var q = pack(pixels(m, d.kind === 'a' || d.kind === 'd'), w, h, d.kind, d.levels, d.phone); m.close(); r.data = q.data; r.mips = q.mips; give.push(q.data.buffer); }
    r.ms = performance.now() - t0; postMessage(r, give);
  }).catch(function (x) { postMessage({ id: d.id, bad: String(x && x.message || x) }); });
};
})();
