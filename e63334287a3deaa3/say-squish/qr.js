/*
 * Say Squish!: a QR code for the room's link (window.SQQr), so friends in the same room can point a camera at one phone instead of typing. Bytes, error
 * correction level M, versions 1 to 9: up to 180 letters. grid(text) gives rows of true (dark) and false; draw(canvas, text) paints it.
 */
(function (G) {
  'use strict';
  // for each version: how many error-correction bytes a block has, then [blocks, data bytes in each] once or twice
  var V = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]]], ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
  var EXP = [], LOG = []; (function () { for (var i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function ecc(data, n) { var g = [1], i, j, r; for (i = 0; i < n; i++) { var h = g.concat(0); for (j = 0; j < g.length; j++) h[j + 1] ^= EXP[LOG[g[j]] + i]; g = h; } r = data.concat(new Array(n).fill(0)); for (i = 0; i < data.length; i++) if (r[i]) { var l = LOG[r[i]]; for (j = 0; j < g.length; j++) r[i + j] ^= EXP[LOG[g[j]] + l]; } return r.slice(data.length); }
  function bch(v, poly, n) { var d = v << n, top = Math.floor(Math.log2(poly)); while (d && Math.floor(Math.log2(d)) >= top) d ^= poly << (Math.floor(Math.log2(d)) - top); return v << n | d; }
  function grid(text) {
    var b = Array.from(new TextEncoder().encode(text)), v = 1, cap, i, j, k, x, y; for (; v < 10; v++) { cap = V[v].slice(1).reduce(function (a, q) { return a + q[0] * q[1]; }, 0); if (b.length + 2 <= cap) break; } if (v > 9) return null;
    var bits = []; function put(n, l) { while (l--) bits.push(n >> l & 1); } put(4, 4); put(b.length, 8); b.forEach(function (q) { put(q, 8); }); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0); var bytes = []; for (i = 0; i < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (i = 0; bytes.length < cap; i++) bytes.push(i % 2 ? 17 : 236);
    var D = [], E = [], at = 0, all = []; V[v].slice(1).forEach(function (q) { for (i = 0; i < q[0]; i++) { var s = bytes.slice(at, at += q[1]); D.push(s); E.push(ecc(s, V[v][0])); } });
    for (i = 0; i < 60; i++) D.forEach(function (s) { if (i < s.length) all.push(s[i]); }); for (i = 0; i < V[v][0]; i++) E.forEach(function (s) { all.push(s[i]); });
    var n = 17 + 4 * v, m = [], fix = []; for (y = 0; y < n; y++) { m.push(new Array(n).fill(false)); fix.push(new Array(n).fill(false)); }
    function set(x, y, d) { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = !!d; fix[y][x] = true; } }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (y = -4; y <= 4; y++) for (x = -4; x <= 4; x++) { k = Math.max(Math.abs(x), Math.abs(y)); set(c[0] + x, c[1] + y, k !== 2 && k !== 4); } });
    ALIGN[v].forEach(function (cy) { ALIGN[v].forEach(function (cx) { if (cx === 6 && cy === 6 || cx === 6 && cy === n - 7 || cy === 6 && cx === n - 7) return; for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }); });
    for (i = 8; i < n - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); } set(8, n - 8, true); if (v > 6) { k = bch(v, 7973, 12); for (i = 0; i < 18; i++) { set(n - 11 + i % 3, Math.floor(i / 3), k >> i & 1); set(Math.floor(i / 3), n - 11 + i % 3, k >> i & 1); } }
    function form(mask) { var f = bch(mask, 1335, 10) ^ 21522; for (i = 0; i < 15; i++) { var d = f >> i & 1; if (i < 6) set(8, i, d); else if (i < 8) set(8, i + 1, d); else if (i === 8) set(7, 8, d); else set(14 - i, 8, d); if (i < 8) set(n - 1 - i, 8, d); else set(8, n - 15 + i, d); } } form(0);
    var p = 0, up = true; for (x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (i = 0; i < n; i++) { y = up ? n - 1 - i : i; for (j = 0; j < 2; j++) if (!fix[y][x - j]) { m[y][x - j] = !!(p < all.length * 8 && all[p >> 3] >> (7 - (p & 7)) & 1); p++; } } up = !up; }
    var MASK = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; }, function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
    function flip(f) { for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (!fix[y][x] && !f(x, y)) m[y][x] = !m[y][x]; }
    function cost() { var c = 0, dark = 0, a, r, q; for (q = 0; q < 2; q++) for (y = 0; y < n; y++) { r = 0; a = null; var s = ''; for (x = 0; x < n; x++) { var d = q ? m[x][y] : m[y][x]; s += d ? 1 : 0; if (d === a) { r++; if (r === 5) c += 3; else if (r > 5) c++; } else { a = d; r = 1; } } for (x = 0; x + 11 <= n; x++) { var w = s.substr(x, 11); if (w === '10111010000' || w === '00001011101') c += 40; } } for (y = 0; y < n; y++) for (x = 0; x < n; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) c += 3; } return c + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; }
    var best = 0, low = Infinity; MASK.forEach(function (f, i) { form(i); flip(f); var c = cost(); flip(f); if (c < low) { low = c; best = i; } }); form(best); flip(MASK[best]); return m;
  }
  function draw(cv, text, dark, light) { var m = grid(text), k, c, n; if (!m) return false; n = m.length + 8; k = Math.max(3, Math.floor(420 / n)); cv.width = cv.height = n * k; c = cv.getContext('2d'); c.fillStyle = light || '#fff'; c.fillRect(0, 0, n * k, n * k); c.fillStyle = dark || '#000'; m.forEach(function (r, y) { r.forEach(function (d, x) { if (d) c.fillRect((x + 4) * k, (y + 4) * k, k, k); }); }); return true; }
  G.SQQr = { grid: grid, draw: draw }; if (typeof module === 'object' && module.exports) module.exports = G.SQQr;
})(typeof window === 'object' ? window : globalThis);
