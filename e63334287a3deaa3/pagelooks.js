/*
 * Looks for the games that are a page rather than a canvas (the word, number and trivia games): used by a game's locker.js
 * (lockerkit.js) and fetched only with it, after look2d.js (gameshop.js data-looks). It paints the backdrop behind the page, sets the
 * page's own colours for a theme, plays win effects over the page, and draws the Locker's preview, so a game's locker.js only
 * says what its looks are and what a little picture of its board is.
 *
 *   PageLooks.create({ game, store, slots, desc, es,       as in lockerkit.js
 *     themes  [null, theme, ...]   by number: { g: ground colour, ink, p: panel, p2: pop-ups, p3: cards, acc, accInk, sun, light: 1 for a
 *             light page, bg(p): paint the backdrop, live(p, t): what moves on it, css: more CSS for this theme }. p is a pen, below.
 *     themeCss(theme)   the game's own extra CSS for any theme;   lightCss   for the light ones only
 *     sheet(theme, v)   all of a theme's CSS instead of the shared sheet, for a game with its own colour names (Sudoku, Trivium)
 *     wins    [null, effect, ...]  by number: a function (e) that returns { dur, tick(t, dt), under(x, t), over(x, t), at (seconds in, for its picture) }
 *     winAt() the part of the page a win effect is centred on: { left, top, width, height }
 *     css     { slot: function (no) -> CSS }  for looks that are only CSS;   also(worn)  anything else to do when what is worn changes
 *     mock(x, box, v, looks, t)   a small picture of the game's board in box { x, y, w, h } with the page colours v, for the preview
 *     mockWin(box)   where in that picture a win effect is centred, when it isn't the whole of it: { left, top, width, height } in and out
 *     draw    { slot: function (x, w, h, no, t, looks, thumb) }   a preview of its own for a slot
 *     button(open), theme (lockerkit.js) })  -> { kit, win(), rest() }   win() plays the worn effect, once, if there is one; rest() ends it
 *
 * Looks only. Colours a player reads the game by (right, nearly, wrong; hot and cold) are the game's own and stay as they are, or
 * stay as easy to tell apart. Nothing here calls Math.random; the backdrop is painted once for each size of window, the moving part is
 * a small canvas at 20 pictures a second, and neither moves for a player who asked for less motion.
 */
(function () {
  'use strict';
  var D = window.Look2d; if (window.PageLooks || !D) return;
  var rgba = D.rgba, mix = D.mix, hsl = D.hsl, clamp = D.clamp, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max;
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FD = "Fredoka,Nunito,system-ui,sans-serif", RAIN = ['#ff5d6c', '#ff9f40', '#ffd23f', '#3fcf7f', '#3fa9ff', '#a06bff'], GOLD = ['#fff0ac', '#ffd552', '#e2a21b', '#ffe58f', '#b97a10'];
  function rng(s) { s = (s | 0) || 1; return function () { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; }
  function ease(u) { u = clamp(u, 0, 1); return 1 - (1 - u) * (1 - u) * (1 - u); }
  function back(u) { u = clamp(u, 0, 1) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; }
  function win(u, a, b) { return clamp(u / a, 0, 1) * clamp((1 - u) / b, 0, 1); }
  function rr(x, a, b, w, h, r) { r = max(0, min(r, w / 2, h / 2)); x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

  // ---------------------------------------------------------------- the pen: paints on a w x h canvas; places are 0-1 across and down, sizes in k (a hundredth of the shorter side, never tiny)
  function Pen(x, w, h, seed) {
    var k = max(3.4, min(w, h) / 100), R = rng(seed), p = { x: x, w: w, h: h, k: k, R: R };
    p.seed = function (n) { p.R = R = rng(n); return p; };
    p.sky = function (cols, turn) { var g = turn ? x.createLinearGradient(0, 0, w * cos(turn), h * sin(turn)) : x.createLinearGradient(0, 0, 0, h); cols.forEach(function (c, i) { g.addColorStop(i / max(1, cols.length - 1), c); }); x.fillStyle = g; x.fillRect(0, 0, w, h); return p; };
    p.glow = function (a, b, r, c, al) { a *= w; b *= h; r *= k; var g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, rgba(c, al)); g.addColorStop(0.5, rgba(c, al * 0.38)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); return p; };
    p.disc = function (a, b, r, c) { x.fillStyle = c; x.beginPath(); x.arc(a * w, b * h, r * k, 0, TAU); x.fill(); return p; };
    p.grain = function (n, c, al) { n = Math.round(n * w * h / 250000); x.lineWidth = 1; for (var i = 0; i < n; i++) { x.strokeStyle = rgba(c, al * (0.4 + R())); var a = R() * w, b = R() * h, l = 2 + R() * 7, t = R() * 6.3; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(t) * l, b + sin(t) * l, a + cos(t + 0.8) * l * 1.5, b + sin(t + 0.8) * l * 1.5); x.stroke(); } return p; };
    p.specks = function (n, c, al, r) { n = Math.round(n * w * h / 250000); for (var i = 0; i < n; i++) { x.fillStyle = rgba(c, al * (0.3 + 0.7 * R())); x.fillRect(R() * w, R() * h, (r || 1.4) * (0.5 + R()), (r || 1.4) * (0.5 + R())); } return p; };
    p.grid = function (s, c, al, big, al2) { s *= k; for (var q = 0; q < 2; q++) for (var i = 0, v = 0; v < (q ? h : w) + s; v = ++i * s) { var m = big && i % big === 0; x.fillStyle = rgba(c, m ? al2 : al); if (q) x.fillRect(0, Math.round(v), w, m ? 1.6 : 1); else x.fillRect(Math.round(v), 0, m ? 1.6 : 1, h); } return p; };
    p.rules = function (s, c, al, top) { s *= k; for (var v = (top || 0) * k; v < h; v += s) { x.fillStyle = rgba(c, al); x.fillRect(0, Math.round(v), w, 1.3); } return p; };
    p.dots = function (s, r, c, al) { s *= k; x.fillStyle = rgba(c, al); for (var a = s / 2, j = 0; a < w + s; a += s) for (var b = s / 2; b < h + s; b += s) { x.beginPath(); x.arc(a, b, r * k, 0, TAU); x.fill(); } return p; };
    p.land = function (y, amp, c, f, c2) { var o = R() * 9, o2 = R() * 9, i, g; x.beginPath(); x.moveTo(0, h); for (i = 0; i <= 60; i++) { var u = i / 60; x.lineTo(u * w, (y + amp * (sin(u * f * TAU + o) * 0.6 + sin(u * f * 2.3 * TAU + o2) * 0.4)) * h); } x.lineTo(w, h); x.closePath(); if (c2) { g = x.createLinearGradient(0, (y - amp) * h, 0, h); g.addColorStop(0, c); g.addColorStop(1, c2); x.fillStyle = g; } else x.fillStyle = c; x.fill(); return p; };
    p.dune = function (y, amp, lit, dark, f) { var o = R() * 9, pts = [], i, g; for (i = 0; i <= 80; i++) { var u = i / 80 * f + o, s = u - Math.floor(u); pts.push([i / 80 * w, (y - amp * (s < 0.62 ? ease(s / 0.62) : 1 - Math.pow((s - 0.62) / 0.38, 1.3))) * h]); } x.beginPath(); x.moveTo(0, h); pts.forEach(function (q) { x.lineTo(q[0], q[1]); }); x.lineTo(w, h); x.closePath(); g = x.createLinearGradient(0, (y - amp) * h, 0, (y + amp * 2) * h); g.addColorStop(0, lit); g.addColorStop(1, dark); x.fillStyle = g; x.fill(); return p; };
    p.pines = function (y, n, s, c, al) { x.fillStyle = al ? rgba(c, al) : c; for (var i = 0; i < n; i++) { var a = (i + R()) / n * w, z = s * k * (0.65 + 0.7 * R()), b = (y + (R() - 0.5) * 0.02) * h; x.beginPath(); x.moveTo(a, b - z); for (var j = 1; j < 5; j++) { x.lineTo(a + z * 0.075 * j, b - z + z * 0.21 * j); x.lineTo(a + z * 0.042 * j, b - z + z * 0.21 * j); } x.lineTo(a + z * 0.03, b + z * 0.12); x.lineTo(a - z * 0.03, b + z * 0.12); for (j = 4; j > 0; j--) { x.lineTo(a - z * 0.042 * j, b - z + z * 0.21 * j); x.lineTo(a - z * 0.075 * j, b - z + z * 0.21 * j); } x.closePath(); x.fill(); } return p; };
    p.cloud = function (a, b, s, c, al) { a *= w; b *= h; s *= k; for (var i = 0; i < 9; i++) { var u = i / 8 - 0.5, r = s * (0.3 + 0.32 * (1 - 4 * u * u) + R() * 0.08), g = x.createRadialGradient(a + u * s * 2.2, b - r * 0.25, 0, a + u * s * 2.2, b - r * 0.25, r); g.addColorStop(0, rgba(c, al)); g.addColorStop(0.6, rgba(c, al * 0.55)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(a + u * s * 2.2, b - r * 0.25, r, 0, TAU); x.fill(); } return p; };
    p.stars = function (n, c, low, t) { for (var i = 0; i < n; i++) { var a = R() * w, b = R() * h * (low || 1), s = 0.5 + 1.6 * R() * R(), f = R() * 6.3, v = 0.5 + R() * 1.4, al = t == null ? 0.35 + 0.65 * R() : 0.5 + 0.5 * sin(t * v + f); x.globalAlpha = al; x.fillStyle = Array.isArray(c) ? c[i % c.length] : c; x.beginPath(); x.arc(a, b, s, 0, TAU); x.fill(); } x.globalAlpha = 1; return p; };
    p.glints = function (n, c, s, t, low) { for (var i = 0; i < n; i++) { var a = R() * w, b = R() * h * (low || 1), z = s * k * (0.5 + 0.7 * R()), f = R() * 6.3, v = 0.5 + R() * 1.1, al = t == null ? 0.8 : max(0, sin(t * v + f)); if (al < 0.03) continue; x.globalAlpha = al; x.fillStyle = Array.isArray(c) ? c[i % c.length] : c; x.save(); x.translate(a, b); x.scale(0.6 + 0.4 * al, 0.6 + 0.4 * al); D.star(x, z, 4, 0.12); x.fill(); x.restore(); } x.globalAlpha = 1; return p; };
    p.aurora = function (cols, y, tall, al, t) { t = t || 0; x.save(); for (var j = 0; j < cols.length; j++) { var n = Math.ceil(w / (k * 1.3)), o = j * 2.1; for (var i = 0; i < n; i++) { var u = i / n, b = (y + j * 0.055 + 0.055 * sin(u * 5.2 + o + t * 0.22) + 0.03 * sin(u * 11 + o * 2 - t * 0.31)) * h, l = tall * h * (0.62 + 0.38 * sin(u * 23 + o * 3 + t * 0.5)), q = al * (0.45 + 0.55 * sin(u * 7 + o + t * 0.27) * sin(u * 17 - t * 0.4 + o)); if (q <= 0.01) continue; var g = x.createLinearGradient(0, b - l, 0, b + l * 0.14); g.addColorStop(0, rgba(cols[j], 0)); g.addColorStop(0.8, rgba(cols[j], q)); g.addColorStop(1, rgba(cols[j], 0)); x.fillStyle = g; x.fillRect(u * w, b - l, w / n + 1, l * 1.14); } } x.restore(); return p; };
    p.planks = function (c, n, across) { var L = across ? h : w, M = across ? w : h, s = L / n; for (var i = 0; i < n; i++) { var col = mix(c, R() < 0.5 ? '#000000' : '#ffffff', R() * 0.1); x.save(); if (across) { x.translate(0, i * s); } else { x.translate(i * s + s, 0); x.rotate(PI / 2); } x.beginPath(); x.rect(0, 0, M, s + 1); x.clip(); x.fillStyle = col; x.fillRect(0, 0, M, s + 1); for (var j = 0; j < 9; j++) { var y = R() * s, a = R() * 4; x.strokeStyle = rgba(mix(c, '#000000', 0.55), 0.1 + R() * 0.14); x.lineWidth = 0.6 + R() * 1.3; x.beginPath(); for (var q = 0; q <= 24; q++) x.lineTo(q / 24 * M, y + sin(q * 0.4 + a) * s * 0.05 + sin(q * 0.13 + a * 2) * s * 0.08); x.stroke(); } if (R() < 0.55) { var kx = R() * M, ky = s * (0.3 + R() * 0.4); for (j = 5; j > 0; j--) { x.strokeStyle = rgba(mix(c, '#000000', 0.6), 0.2); x.lineWidth = 1; x.beginPath(); x.ellipse(kx, ky, j * s * 0.09, j * s * 0.035, 0, 0, TAU); x.stroke(); } } x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, s - 1.6, M, 1.6); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 0, M, 1.2); x.restore(); } return p; };
    p.weave = function (s, c, al) { s *= k; for (var a = 0, i = 0; a < w; a += s, i++) { x.fillStyle = rgba(c, al * (i & 1 ? 1 : 0.4)); x.fillRect(a, 0, s * 0.5, h); } for (a = 0, i = 0; a < h; a += s, i++) { x.fillStyle = rgba(c, al * (i & 1 ? 0.4 : 1)); x.fillRect(0, a, w, s * 0.5); } return p; };
    p.shelf = function (y, tall, cols, wood) { var b = y * h, t = tall * h, a = 0; while (a < w) { var s = t * (0.1 + R() * 0.13), q = t * (0.62 + R() * 0.3), c = cols[Math.floor(R() * cols.length)], lean = R() < 0.07; if (R() < 0.05) { a += s * 1.6; continue; } x.save(); x.translate(a, b); if (lean) x.rotate(-0.12); var g = x.createLinearGradient(0, 0, s, 0); g.addColorStop(0, mix(c, '#000000', 0.3)); g.addColorStop(0.35, mix(c, '#ffffff', 0.1)); g.addColorStop(1, mix(c, '#000000', 0.4)); x.fillStyle = g; x.fillRect(0, -q, s - 1, q); x.fillStyle = 'rgba(255,225,160,.35)'; x.fillRect(0, -q * 0.86, s - 1, max(1, q * 0.02)); x.fillRect(0, -q * 0.16, s - 1, max(1, q * 0.02)); if (R() < 0.5) x.fillRect(s * 0.25, -q * 0.66, s * 0.45, q * 0.16); x.restore(); a += s + (lean ? s * 0.5 : 0); } x.fillStyle = wood; x.fillRect(0, b, w, max(3, t * 0.07)); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, b + max(3, t * 0.07), w, max(3, t * 0.05)); return p; };
    p.gear = function (a, b, r, n, c, turn, al) { x.save(); x.translate(a * w, b * h); x.rotate(turn || 0); x.globalAlpha = al || 1; r *= k; x.beginPath(); for (var i = 0; i < n; i++) { var q = i / n * TAU, d = TAU / n; [[0.86, 0], [0.86, 0.28], [1, 0.36], [1, 0.66], [0.86, 0.74]].forEach(function (e) { x.lineTo(cos(q + d * e[1]) * r * e[0], sin(q + d * e[1]) * r * e[0]); }); } x.closePath(); x.moveTo(r * 0.62, 0); x.arc(0, 0, r * 0.62, 0, TAU, true); x.fillStyle = c; x.fill(); x.lineWidth = r * 0.1; x.strokeStyle = c; for (i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(i / 5 * TAU) * r * 0.66, sin(i / 5 * TAU) * r * 0.66); x.stroke(); } x.beginPath(); x.arc(0, 0, r * 0.16, 0, TAU); x.fill(); x.restore(); return p; };
    p.dial = function (a, b, r, c, al, hand) { x.save(); x.translate(a * w, b * h); r *= k; x.strokeStyle = rgba(c, al); x.fillStyle = rgba(c, al * 0.12); x.lineWidth = max(1.5, r * 0.035); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.stroke(); x.lineWidth = max(1, r * 0.012); x.beginPath(); x.arc(0, 0, r * 0.93, 0, TAU); x.stroke(); for (var i = 0; i < 60; i++) { var q = i / 60 * TAU, l = i % 5 ? 0.05 : 0.12; x.lineWidth = i % 5 ? max(0.8, r * 0.008) : max(1.2, r * 0.02); x.beginPath(); x.moveTo(cos(q) * r * 0.9, sin(q) * r * 0.9); x.lineTo(cos(q) * r * (0.9 - l), sin(q) * r * (0.9 - l)); x.stroke(); } if (hand != null) { x.rotate(hand); x.fillStyle = rgba(c, min(1, al * 1.4)); D.poly(x, [r * 0.76, 0, 0, r * 0.045, -r * 0.18, 0, 0, -r * 0.045]); x.fill(); x.beginPath(); x.arc(0, 0, r * 0.07, 0, TAU); x.fill(); } x.restore(); return p; };
    p.planet = function (a, b, r, c, ring, c2) { a *= w; b *= h; r *= k; function rg(f, t) { x.save(); x.translate(a, b); x.rotate(-0.35); [[2.1, 0.5], [1.75, 0.28]].forEach(function (q, i) { x.beginPath(); x.ellipse(0, 0, r * q[0], r * q[1], 0, f, t); x.strokeStyle = rgba(ring, i ? 0.5 : 0.85); x.lineWidth = r * (i ? 0.1 : 0.14); x.stroke(); }); x.restore(); } if (ring) rg(PI, TAU); var g = x.createRadialGradient(a - r * 0.4, b - r * 0.45, r * 0.1, a, b, r * 1.05); g.addColorStop(0, mix(c, '#ffffff', 0.45)); g.addColorStop(0.5, c); g.addColorStop(1, c2 || mix(c, '#000010', 0.6)); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); if (ring) rg(0, PI); return p; };
    p.puffs = function (list) { list.forEach(function (q) { p.glow(q[0], q[1], q[2], q[3], q[4]); }); return p; };
    p.bokeh = function (n, cols, a, b, al, t) { for (var i = 0; i < n; i++) { var u = R(), v = R(), r = (a + (b - a) * R()) * k, c = cols[i % cols.length], f = R() * 6.3; if (t != null) { v = ((v - t * (0.006 + 0.01 * R())) % 1 + 1) % 1; u += 0.012 * sin(t * 0.5 + f); } x.fillStyle = rgba(c, al * (0.4 + 0.6 * R())); x.beginPath(); x.arc(u * w, v * h, r, 0, TAU); x.fill(); } return p; };
    p.leaf = function (a, b, s, turn, c, al) { x.save(); x.translate(a * w, b * h); x.rotate(turn); s *= k; x.fillStyle = al ? rgba(c, al) : c; x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(-s * 0.1, -s * 0.62, s, 0); x.quadraticCurveTo(-s * 0.1, s * 0.62, -s, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = max(0.8, s * 0.05); x.beginPath(); x.moveTo(-s * 0.8, 0); x.lineTo(s * 0.7, 0); x.stroke(); x.restore(); return p; };
    p.sprig = function (a, b, s, turn, c, al) { x.save(); x.translate(a * w, b * h); x.rotate(turn); s *= k; x.strokeStyle = rgba(c, al); x.lineWidth = max(1.2, s * 0.035); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 0.5, -s * 0.1, s, s * 0.06); x.stroke(); x.fillStyle = rgba(c, al); for (var i = 1; i < 8; i++) for (var j = -1; j < 2; j += 2) { var u = i / 8; x.save(); x.translate(s * u, -s * 0.1 * sin(u * PI)); x.rotate(j * (0.9 - u * 0.3)); x.beginPath(); x.ellipse(s * 0.13 * (1.2 - u * 0.5), 0, s * 0.13 * (1.2 - u * 0.5), s * 0.045, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); return p; };
    p.flower = function (a, b, s, c, mid, n) { a *= w; b *= h; s *= k; for (var i = 0; i < (n || 6); i++) { x.save(); x.translate(a, b); x.rotate(i / (n || 6) * TAU); x.fillStyle = c; x.beginPath(); x.ellipse(s * 0.55, 0, s * 0.45, s * 0.26, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = mid; x.beginPath(); x.arc(a, b, s * 0.28, 0, TAU); x.fill(); return p; };
    p.grass = function (y, n, s, c) { x.strokeStyle = c; x.lineCap = 'round'; for (var i = 0; i < n; i++) { var a = R() * w, b = y * h + R() * k * 3, l = s * k * (0.5 + R()), d = (R() - 0.5) * l * 0.7; x.lineWidth = max(1, k * 0.22); x.beginPath(); x.moveTo(a, b + k); x.quadraticCurveTo(a, b - l * 0.6, a + d, b - l); x.stroke(); } return p; };
    p.word = function (s, a, b, size, c, al, turn, font) { x.save(); x.translate(a * w, b * h); x.rotate(turn || 0); x.fillStyle = rgba(c, al); x.font = (font || '700 {s}px ' + FD).replace('{s}', (size * k).toFixed(1)); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore(); return p; };
    p.shape = function (name, a, b, s, turn, c, c2, al) { x.save(); x.globalAlpha = al == null ? 1 : al; x.translate(a * w, b * h); x.rotate(turn || 0); SH[name](x, s * k, c, c2); x.restore(); return p; };
    p.edge = function (c, al) { var g = x.createRadialGradient(w / 2, h / 2, min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, al)); x.fillStyle = g; x.fillRect(0, 0, w, h); return p; };
    p.calm = function (c, al, a, b) { var g = x.createLinearGradient(0, 0, w, 0); a = a == null ? 0.18 : a; b = b == null ? 0.32 : b; if (w < 700) { x.fillStyle = rgba(c, al); x.fillRect(0, 0, w, h); return p; } g.addColorStop(0, rgba(c, 0)); g.addColorStop(a, rgba(c, al * 0.35)); g.addColorStop(b, rgba(c, al)); g.addColorStop(1 - b, rgba(c, al)); g.addColorStop(1 - a, rgba(c, al * 0.35)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); return p; };   // a quiet middle, where the words are
    return p;
  }

  // ---------------------------------------------------------------- shapes, about s across, in the middle of 0, 0
  function gold(x, s) { var g = x.createLinearGradient(-s / 2, -s / 2, s / 3, s / 2); g.addColorStop(0, '#fff3b4'); g.addColorStop(0.45, '#ffcf45'); g.addColorStop(1, '#b8770e'); return g; }
  function tone(x, s, c) { return c === 'gold' ? gold(x, s) : c; }
  function rim(x, s, c) { x.strokeStyle = c === 'gold' ? '#7a4a06' : mix(c, '#000000', 0.5); x.lineWidth = max(0.8, s * 0.045); x.lineJoin = 'round'; x.stroke(); }
  function pathOf(x, s, d) { var q = PATHS[d] || (PATHS[d] = new Path2D(d)); x.save(); x.scale(s / 100, s / 100); return q; }
  var PATHS = {};
  function solid(x, s, d, c, line) { var t = tone(x, 100, c), q = pathOf(x, s, d); x.fillStyle = t; x.fill(q); if (line !== 0) { x.strokeStyle = c === 'gold' ? '#7a4a06' : mix(c, '#000000', 0.5); x.lineWidth = line || 5; x.lineJoin = 'round'; x.stroke(q); } x.restore(); }
  function ink(x, s, d, c, w) { var q = pathOf(x, s, d); x.strokeStyle = c === 'gold' ? '#ffcf45' : c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(q); x.restore(); }
  var SH = {
    star: function (x, s, c) { x.fillStyle = tone(x, s, c); D.star(x, s / 2, 5, 0.48); x.fill(); rim(x, s, c); },
    glint: function (x, s, c) { x.fillStyle = c === 'gold' ? '#ffe48a' : c; D.star(x, s / 2, 4, 0.14); x.fill(); },
    dot: function (x, s, c) { x.fillStyle = tone(x, s, c); x.beginPath(); x.arc(0, 0, s / 2, 0, TAU); x.fill(); },
    coin: function (x, s, c) { x.fillStyle = tone(x, s, c); x.beginPath(); x.arc(0, 0, s / 2, 0, TAU); x.fill(); rim(x, s, c); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = s * 0.05; x.beginPath(); x.arc(0, 0, s * 0.36, 0, TAU); x.stroke(); },
    paper: function (x, s, c) { x.fillStyle = c; x.fillRect(-s / 2, -s * 0.28, s, s * 0.56); },
    streamer: function (x, s, c) { x.strokeStyle = c; x.lineWidth = s * 0.13; x.lineCap = 'round'; x.beginPath(); for (var i = 0; i <= 16; i++) x.lineTo(sin(i * 0.85) * s * 0.16, (i / 16 - 0.5) * s * 1.5); x.stroke(); },
    crown: function (x, s, c) { solid(x, s, 'M-44 -22 L-24 2 L0 -36 L24 2 L44 -22 L36 32 L-36 32 Z', c); solid(x, s, 'M-36 22 L36 22 L36 32 L-36 32 Z', c, 3); [[-44, -24], [0, -38], [44, -24]].forEach(function (q) { x.fillStyle = '#ff5d7e'; x.beginPath(); x.arc(q[0] * s / 100, q[1] * s / 100, s * 0.06, 0, TAU); x.fill(); }); },
    trophy: function (x, s, c) { ink(x, s, 'M-26 -32 C-52 -34 -48 2 -18 2 M26 -32 C52 -34 48 2 18 2', c === 'gold' ? '#e2a21b' : c, 7); solid(x, s, 'M-28 -42 L28 -42 C28 -8 18 10 5 14 L6 28 L18 34 L18 44 L-18 44 L-18 34 L-6 28 L-5 14 C-18 10 -28 -8 -28 -42 Z', c); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(-s * 0.18, -s * 0.36, s * 0.07, s * 0.28); },
    check: function (x, s, c) { ink(x, s, 'M-34 4 L-10 28 L36 -26', c === 'gold' ? '#7a4a06' : mix(c, '#000000', 0.55), 24); ink(x, s, 'M-34 4 L-10 28 L36 -26', c, 15); },
    pin: function (x, s, c) { solid(x, s, 'M0 48 C-10 24 -32 8 -32 -16 A32 32 0 1 1 32 -16 C32 8 10 24 0 48 Z', c); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, -s * 0.16, s * 0.12, 0, TAU); x.fill(); },
    flag: function (x, s, c) { ink(x, s, 'M-22 48 L-22 -44', '#e8edf5', 7); solid(x, s, 'M-18 -44 C0 -54 12 -34 36 -44 L36 -4 C12 6 0 -14 -18 -4 Z', c); },
    balloon: function (x, s, c) { ink(x, s, 'M0 30 C10 44 -10 56 2 74', mix(c, '#ffffff', 0.4), 3); solid(x, s, 'M0 30 C-26 16 -32 -4 -30 -18 C-27 -40 -12 -48 0 -48 C12 -48 27 -40 30 -18 C32 -4 26 16 0 30 Z', c, 3); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-s * 0.12, -s * 0.24, s * 0.05, s * 0.11, 0.4, 0, TAU); x.fill(); },
    plane: function (x, s, c) { solid(x, s, 'M48 -20 L-46 -6 L-12 10 Z', c, 3); solid(x, s, 'M48 -20 L-12 10 L-14 38 Z', mix(c, '#000000', 0.22), 3); solid(x, s, 'M48 -20 L-14 38 L4 18 Z', mix(c, '#000000', 0.08), 3); },
    lantern: function (x, s, c) { var g = x.createRadialGradient(0, s * 0.1, 0, 0, 0, s * 0.95); g.addColorStop(0, rgba(c, 0.5)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * 0.95, 0, TAU); x.fill(); g = x.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, mix(c, '#ff4a2a', 0.45)); g.addColorStop(0.75, mix(c, '#ffffff', 0.35)); g.addColorStop(1, '#fff6d0'); x.fillStyle = g; x.beginPath(); x.moveTo(-s * 0.2, s * 0.38); x.bezierCurveTo(-s * 0.42, s * 0.1, -s * 0.4, -s * 0.44, 0, -s * 0.44); x.bezierCurveTo(s * 0.4, -s * 0.44, s * 0.42, s * 0.1, s * 0.2, s * 0.38); x.closePath(); x.fill(); x.strokeStyle = 'rgba(120,40,10,.5)'; x.lineWidth = s * 0.03; x.stroke(); x.strokeStyle = 'rgba(120,40,10,.6)'; x.lineWidth = s * 0.05; x.beginPath(); x.moveTo(-s * 0.2, s * 0.39); x.lineTo(s * 0.2, s * 0.39); x.stroke(); },
    pencil: function (x, s, c) { x.save(); x.rotate(-0.8); solid(x, s, 'M-40 -9 L24 -9 L24 9 L-40 9 Z', c, 3); solid(x, s, 'M24 -9 L46 0 L24 9 Z', '#f6d7a4', 3); solid(x, s, 'M38 -3.4 L46 0 L38 3.4 Z', '#2b2b33', 1); solid(x, s, 'M-50 -9 L-40 -9 L-40 9 L-50 9 Z', '#ff8fa8', 3); x.restore(); },
    shaving: function (x, s, c) { x.strokeStyle = '#f3d3a0'; x.lineWidth = s * 0.2; x.beginPath(); x.arc(0, 0, s * 0.32, 0.3, 4.6); x.stroke(); x.strokeStyle = c; x.lineWidth = s * 0.07; x.beginPath(); x.arc(0, 0, s * 0.43, 0.3, 4.6); x.stroke(); },
    note: function (x, s, c) { ink(x, s, 'M-14 28 L-14 -36 L30 -44 L30 18', c, 8); x.fillStyle = tone(x, s, c); [[-24, 30], [20, 20]].forEach(function (q) { x.beginPath(); x.ellipse(q[0] * s / 100, q[1] * s / 100, s * 0.14, s * 0.1, -0.3, 0, TAU); x.fill(); }); },
    bell: function (x, s, c) { solid(x, s, 'M0 -44 C6 -44 8 -40 8 -36 C26 -30 28 -10 29 6 C30 18 36 22 38 28 L-38 28 C-36 22 -30 18 -29 6 C-28 -10 -26 -30 -8 -36 C-8 -40 -6 -44 0 -44 Z', c); x.fillStyle = tone(x, s, c); x.beginPath(); x.arc(0, s * 0.36, s * 0.09, 0, TAU); x.fill(); rim(x, s, c); },
    heart: function (x, s, c) { solid(x, s, 'M0 40 C-60 0 -44 -42 -18 -38 C-6 -36 0 -26 0 -20 C0 -26 6 -36 18 -38 C44 -42 60 0 0 40 Z', c, 4); },
    petal: function (x, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(0, s / 2); x.bezierCurveTo(-s * 0.5, s * 0.1, -s * 0.3, -s * 0.5, 0, -s / 2); x.bezierCurveTo(s * 0.3, -s * 0.5, s * 0.5, s * 0.1, 0, s / 2); x.fill(); },
    ruler: function (x, s, c) { x.fillStyle = tone(x, s, c); rr(x, -s / 2, -s * 0.13, s, s * 0.26, s * 0.03); x.fill(); rim(x, s * 0.7, c); x.strokeStyle = c === 'gold' ? '#6b3f04' : mix(c, '#000000', 0.65); x.lineWidth = max(0.7, s * 0.018); for (var i = 1; i < 12; i++) { x.beginPath(); x.moveTo(-s / 2 + s * i / 12, -s * 0.13); x.lineTo(-s / 2 + s * i / 12, -s * 0.13 + s * (i % 3 ? 0.07 : 0.13)); x.stroke(); } },
    person: function (x, s, c, c2) { x.fillStyle = c; x.beginPath(); x.moveTo(-s * 0.28, s * 0.5); x.bezierCurveTo(-s * 0.3, -s * 0.02, s * 0.3, -s * 0.02, s * 0.28, s * 0.5); x.fill(); x.lineWidth = s * 0.11; x.lineCap = 'round'; x.strokeStyle = c; x.beginPath(); x.moveTo(-s * 0.18, s * 0.14); x.lineTo(-s * 0.34, -s * 0.3); x.moveTo(s * 0.18, s * 0.14); x.lineTo(s * 0.34, -s * 0.3); x.stroke(); x.fillStyle = c2 || '#ffd9b0'; x.beginPath(); x.arc(0, -s * 0.14, s * 0.17, 0, TAU); x.fill(); },
    book: function (x, s, c) { solid(x, s, 'M-46 -26 C-30 -36 -12 -34 0 -24 C12 -34 30 -36 46 -26 L46 28 C30 18 12 20 0 30 C-12 20 -30 18 -46 28 Z', c, 4); solid(x, s, 'M-38 -20 C-26 -27 -11 -26 -2 -18 L-2 20 C-12 13 -26 12 -38 18 Z', '#fffaf0', 2); solid(x, s, 'M38 -20 C26 -27 11 -26 2 -18 L2 20 C12 13 26 12 38 18 Z', '#fffaf0', 2); },
    leaf: function (x, s, c) { x.fillStyle = c; x.beginPath(); x.moveTo(-s / 2, 0); x.quadraticCurveTo(0, -s * 0.4, s / 2, 0); x.quadraticCurveTo(0, s * 0.4, -s / 2, 0); x.fill(); }
  };
  // a letter, digit or word: plain, on a tile, or gold
  function glyph(ch, style) {
    return function (x, s, c) {
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      if (style === 'tile') { x.fillStyle = tone(x, s, c); rr(x, -s / 2, -s / 2, s, s, s * 0.16); x.fill(); rim(x, s * 0.8, c); x.fillStyle = c === 'gold' ? '#4a2c00' : '#ffffff'; x.font = '700 ' + s * 0.66 + 'px ' + FD; x.fillText(ch, 0, s * 0.05); return; }
      x.font = '700 ' + s * 0.98 + 'px ' + FD; x.strokeStyle = c === 'gold' ? '#6b3f04' : mix(c, '#000000', 0.55); x.lineWidth = s * 0.1; x.strokeText(ch, 0, s * 0.05); x.fillStyle = tone(x, s, c); x.fillText(ch, 0, s * 0.05);
    };
  }

  // ---------------------------------------------------------------- win effects. e: { w, h, k, x, y, bw, bh (the board's middle and size), R, light, add, burst, rain, fountain, rise, ring, pick, ... }
  var SPR = D.sprites(420);
  function Show(make, w, h, box, light, seed) {
    var A = [], S = 0, V, done = false, e = { w: w, h: h, k: max(2.6, min(w, h) / 100), x: box.left + box.width / 2, y: box.top + box.height / 2, bw: box.width, bh: box.height, L: box.left, T: box.top, light: light, R: rng(seed || 7), RAIN: RAIN, GOLD: GOLD, t: 0 };
    var P = D.parts(700); e.P = P;
    e.pick = function (a) { return a[Math.floor(e.R() * a.length)]; };
    // one thing in the air: { f (a shape's name, or a function (x, s, c)), key, c, s (size in k), s1, x, y (pixels), vx, vy (k a second), g, drag, r, spin, flip, sway, life, t (minus: waits), a, to: [x, y], pop }
    e.add = function (q) { q.t = q.t || 0; q.s = q.s || 4; q.r = q.r || 0; q.a = q.a == null ? 1 : q.a; q.life = q.life || 2; q.ph = e.R() * 6.3; q.c = q.c || '#ffffff'; q.x0 = q.x; q.y0 = q.y; A.push(q); return q; };
    function many(n, f) { for (var i = 0; i < n; i++) e.add(f(i, i / n)); } e.many = many;
    e.burst = function (n, sp, f) { many(n, function (i) { var a = i / n * TAU + e.R() * 0.5, v = sp * (0.45 + 0.75 * e.R()), q = f(i); return Object.assign({ x: e.x, y: e.y, vx: cos(a) * v, vy: sin(a) * v, drag: 2.2, spin: (e.R() - 0.5) * 8, life: 1.2 + e.R() * 0.9 }, q); }); };
    e.rain = function (n, over, f) { many(n, function (i) { var q = f(i); return Object.assign({ x: e.R() * w, y: -8 * e.k, vy: 38 + e.R() * 26, g: 8, sway: 2 + e.R() * 3, spin: (e.R() - 0.5) * 4, t: -e.R() * over, life: 4 }, q); }); };
    e.fountain = function (n, over, up, f) { many(n, function (i, u) { var q = f(i); return Object.assign({ x: e.x + (e.R() - 0.5) * 3 * e.k, y: h * 1.02, vx: (e.R() - 0.5) * up * 0.8, vy: -up * (0.75 + 0.45 * e.R()), g: 92, spin: (e.R() - 0.5) * 7, t: -u * over, life: 3 }, q); }); };
    e.rise = function (n, over, f) { many(n, function (i, u) { var q = f(i); return Object.assign({ x: e.R() * w, y: h + 8 * e.k, vy: -(22 + e.R() * 16), sway: 2 + 2 * e.R(), t: -u * over, life: 5 }, q); }); };
    e.edge = function (u) { var q = ((u % 1) + 1) % 1 * 2 * (e.bw + e.bh); return q < e.bw ? [e.L + q, e.T] : q < e.bw + e.bh ? [e.L + e.bw, e.T + q - e.bw] : q < 2 * e.bw + e.bh ? [e.L + e.bw - (q - e.bw - e.bh), e.T + e.bh] : [e.L, e.T + e.bh - (q - 2 * e.bw - e.bh)]; };   // a place along the board's edge, 0-1 round it
    e.ring = function (x, a, b, r, c, al, lw) { if (al <= 0 || r <= 0) return; x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = lw * e.k; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); x.globalAlpha = 1; };
    e.glow = function (x, a, b, r, c, al) { if (al <= 0) return; var g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, rgba(c, al)); g.addColorStop(0.5, rgba(c, al * 0.4)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
    e.put = function (x, f, a, b, s, c, r, al) { x.save(); x.globalAlpha = al == null ? 1 : clamp(al, 0, 1); x.translate(a, b); if (r) x.rotate(r); (typeof f === 'string' ? SH[f] : f)(x, s * e.k, c); x.restore(); };
    V = make(e) || {}; V.dur = V.dur || 3; e.dur = V.dur;
    return {
      V: V, done: function () { return done; },
      step: function (dt) {
        S += dt; e.t = S; if (V.tick) V.tick(S, dt); P.step(dt); var n = 0, k = e.k;
        for (var i = 0; i < A.length; i++) { var q = A[i]; q.t += dt; if (q.t < 0) { A[n++] = q; continue; } if (q.t > q.life) continue; var d = q.drag ? Math.exp(-q.drag * dt) : 1; q.vx = (q.vx || 0) * d; q.vy = (q.vy || 0) * d + (q.g || 0) * dt; if (q.to) { var u = ease(q.t / (q.go || 0.9)); q.x = q.x0 + (q.to[0] - q.x0) * u; q.y = q.y0 + (q.to[1] - q.y0) * u; } else { q.x += q.vx * dt * k; q.y += q.vy * dt * k; } q.r += (q.spin || 0) * dt; A[n++] = q; }
        A.length = n; if (S > V.dur) done = true;
      },
      draw: function (x) {
        var k = e.k, all = clamp((V.dur - S) / 0.5, 0, 1); x.save(); x.globalAlpha = 1; if (V.under) V.under(x, S);
        P.draw(x, function (a) { return a; }, function (b) { return b; }, 1, true);
        for (var i = 0; i < A.length; i++) {
          var q = A[i]; if (q.t < 0 || q.y > h + 12 * k || q.y < -16 * k) continue; var u = q.t / q.life, a = q.a * min(1, q.t / 0.12) * clamp((1 - u) / 0.3, 0, 1) * all, s = (q.s + ((q.s1 == null ? q.s : q.s1) - q.s) * u) * (q.pop ? back(q.t / 0.32) : 1) * k; if (a <= 0.01 || s < 0.6) continue;
          var key = (q.key || q.f) + '|' + q.c, img = SPR.get(key, 128, 128, function (g) { g.translate(64, 60); (typeof q.f === 'string' ? SH[q.f] : q.f)(g, 66, q.c); });
          x.save(); x.globalAlpha = a; x.translate(q.x + (q.sway ? sin(q.t * 2.6 + q.ph) * q.sway * k : 0), q.y); x.rotate(q.r + (q.rock ? sin(q.t * 3 + q.ph) * q.rock : 0)); if (q.flip) x.scale(cos(q.t * q.flip + q.ph), 1); s *= 128 / 66; x.drawImage(img, -s / 2, -s * 60 / 128, s, s); x.restore();
        }
        if (V.over) { x.globalAlpha = 1; V.over(x, S); } x.restore();
      }
    };
  }

  // ---------------------------------------------------------------- a page's colours from a theme
  function num(c) { var n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(c) { return num(c).reduce(function (s, v, i) { v /= 255; return s + (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)) * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function vars(t) {
    var L = t.light, v = { ink: t.ink || (L ? '#1d2433' : '#f1f7ff'), g: t.g, p: t.p || (L ? '#ffffff' : mix(t.g, '#ffffff', 0.05)), acc: t.acc, light: !!L };
    v.p2 = t.p2 || v.p; v.p3 = t.p3 || (L ? v.p : mix(v.p, '#ffffff', 0.04)); v.accInk = t.accInk || (lum(t.acc) > 0.3 ? '#141414' : '#ffffff'); v.sun = t.sun || (L ? '#7c5000' : '#ffdc85'); v.line = rgba(v.ink, L ? 0.2 : 0.17); v.ink2 = rgba(v.ink, L ? 0.82 : 0.82); v.ink3 = rgba(v.ink, L ? 0.68 : 0.62);
    v.green = L ? '#12733a' : '#5ef08f'; v.red = L ? '#bb1f45' : '#ff6b86'; v.coral = L ? '#b0421b' : '#ff8a6b'; v.violet = L ? '#6440c2' : '#c0a0ff'; return v;
  }
  function sheet(t, more, light) {
    var v = vars(t), H = 'html[data-plk]', a = t.acc, hi = mix(a, '#ffffff', 0.22);
    return H + '{background:' + t.g + '!important;color-scheme:' + (v.light ? 'light' : 'dark') + ';--ink:' + v.ink + '!important;--ink-2:' + v.ink2 + '!important;--ink-3:' + v.ink3 + '!important;--aqua:' + a + '!important;--aqua-ink:' + v.accInk + '!important;--sun:' + v.sun + '!important;--green:' + v.green + '!important;--red:' + v.red + '!important;--coral:' + v.coral + '!important;--violet:' + v.violet + '!important;--night:' + t.g + '!important;--panel:' + rgba(v.p, v.light ? 0.86 : 0.8) + '!important;--panel-2:' + v.p2 + '!important;--panel-3:' + v.p3 + '!important;--line:' + v.line + '!important}' +
      H + ' body{background:transparent!important}' + H + ' #panel{background:none}' + H + ' #top{background:linear-gradient(180deg,' + rgba(t.g, 0.95) + ',' + rgba(t.g, 0.72) + ')!important}' + H + ' #game{background:none!important}' +
      H + ' .cta:not(.coral){background:linear-gradient(180deg,' + (v.accInk === '#ffffff' ? a : hi) + ',' + (v.accInk === '#ffffff' ? mix(a, '#000000', 0.12) : a) + ')!important;color:' + v.accInk + '!important;box-shadow:0 4px 0 ' + mix(a, '#000000', 0.42) + '!important}' +
      H + ' .seg{background:' + rgba(v.p, 0.82) + '}' + H + ' .mode .info:not(:empty){background:' + rgba(v.p, 0.72) + ';box-shadow:0 0 0 5px ' + rgba(v.p, 0.72) + ';border-radius:5px;color:' + v.ink2 + '}' +   // (words straight on the picture get a quiet patch behind them, the same size as before)
      (v.light ? H + ' :is(.ghost,.g){background:' + rgba(v.p, 0.6) + '}' + H + ' input:not([type=range]):not([type=checkbox]){background:#ffffff!important}' + H + ' .kb button{background:' + mix(v.p, v.ink, 0.13) + '}' + H + ' .kb button.go{background:' + a + '}' + H + ' #toast{background:' + v.ink + ';color:#fff}' + H + ' .cta.coral{color:#2a0c02}' + H + ' button:disabled{opacity:.66!important}' + (light || '')
        : H + ' .ghost{background:' + mix(v.p, '#ffffff', 0.07) + '}' + H + ' .g{background:' + rgba(v.p, 0.8) + '}' + H + ' input:not([type=range]):not([type=checkbox]){background:' + mix(v.p, '#000000', 0.22) + '}' + H + ' .kb button{background:' + mix(v.p, '#ffffff', 0.13) + '}' + H + ' .kb button.go{background:' + a + '}') + (more ? more(t, v) : '') + (t.css || '');
  }

  // the words every one of these games uses
  var ES = { 'Themes': 'Temas', 'Badges': 'Insignias', 'Win effects': 'Efectos de victoria', 'The night page': 'La página de noche', 'Dark blue, as it comes.': 'Azul oscuro, como viene.', 'No effect': 'Sin efecto', 'Locker': 'Vestuario' };

  // ---------------------------------------------------------------- one game's looks
  function create(cfg) {
    var worn = {}, style = document.createElement('style'), back1 = null, back2 = null, mv = 0, cur = null, seen = '', started = 0, live = 0, ALL = [cfg.themes, cfg.wins];
    style.id = 'plkCss';
    function canvas(id, z) { var c = document.createElement('canvas'); c.id = id; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;height:100dvh;pointer-events:none;z-index:' + z; document.body.insertBefore(c, document.body.firstChild); return c; }
    function paint() {   // the backdrop, once for each size of window
      if (!cur) return; var w = innerWidth, h = innerHeight, q = min(1.6, window.devicePixelRatio || 1), key = worn.theme + ':' + w + 'x' + h + '@' + q; if (key === seen) return; seen = key;
      back1.width = Math.round(w * q); back1.height = Math.round(h * q); var x = back1.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0); cur.bg(Pen(x, w, h, 11 + worn.theme * 7)); if (back2) { back2.width = Math.ceil(w * 0.7); back2.height = Math.ceil(h * 0.7); still(); }
    }
    function still() { var x = back2.getContext('2d'), w = innerWidth, h = innerHeight; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, back2.width, back2.height); x.setTransform(back2.width / w, 0, 0, back2.height / h, 0, 0); cur.live(Pen(x, w, h, 5 + worn.theme * 13), CALM ? 6 : live); }
    function tick() { if (!cur || !cur.live) { mv = 0; return; } if (!document.hidden) { live += 0.05; still(); } mv = setTimeout(function () { requestAnimationFrame(tick); }, 50); }
    function dress(w) {
      worn = Object.assign({}, w); var H = document.documentElement, t = cfg.themes && cfg.themes[w.theme] || null, css = '', s;
      if (t !== cur) {
        cur = t; clearTimeout(mv); mv = 0; seen = ''; [back1, back2].forEach(function (c) { if (c) c.remove(); }); back1 = back2 = null;
        if (t) { back1 = canvas('plkBack', -2); if (t.live) back2 = canvas('plkLive', -1); paint(); if (t.live && !CALM) tick(); }
      }
      if (t) css += cfg.sheet ? cfg.sheet(t, vars(t)) : sheet(t, cfg.themeCss, cfg.lightCss);
      for (s in cfg.css || {}) if (w[s]) css += cfg.css[s](w[s], t ? vars(t) : null);
      if (css) { H.setAttribute('data-plk', w.theme || 0); style.textContent = css; if (!style.parentNode) document.head.appendChild(style); } else { H.removeAttribute('data-plk'); style.remove(); }
      if (cfg.also) cfg.also(worn);
    }
    window.addEventListener('resize', function () { if (cur) requestAnimationFrame(paint); });

    // the worn win effect, over the page. (Only a player who asked for less motion: one still picture of it, faded in and out.)
    var over = null, run = 0;
    // whoever presses a button has moved on (another round, a menu): the effect fades out at once, so it is never in the way of the next thing. rest() does the same for a game that moves on by itself
    function rest() { var c = over; if (!c || c.plkOut) return; c.plkOut = 1; c.style.transition = 'opacity .25s'; c.style.opacity = 0; setTimeout(function () { if (over === c) run++; }, 260); }
    document.addEventListener('click', function (ev) { if (over && ev.target.closest && ev.target.closest('button,a[href],[role=button],summary')) rest(); }, true);
    function play(no) {
      no = no || worn.win; var make = cfg.wins && cfg.wins[no]; if (!make) return false; var w = innerWidth, h = innerHeight, q = min(1.5, window.devicePixelRatio || 1), b = cfg.winAt && cfg.winAt(); if (!b || !b.width) b = { left: w * 0.3, top: h * 0.3, width: w * 0.4, height: h * 0.3 };
      var bt = clamp(b.top, 0, h * 0.8), bb = clamp(b.top + b.height, bt + 40, h); b = { left: b.left, top: bt, width: b.width, height: bb - bt };   // (only the part of it that can be seen)
      if (over) over.remove(); over = document.createElement('canvas'); over.id = 'plkWin'; over.setAttribute('aria-hidden', 'true'); over.style.cssText = 'position:fixed;left:0;top:0;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:2147480000'; over.width = Math.round(w * q); over.height = Math.round(h * q); document.body.appendChild(over);
      var x = over.getContext('2d'), S = Show(make, w, h, b, !!(cur && cur.light), 7 + started++), me = ++run, last = 0, c = over, t0 = 0;
      function draw() { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(q, 0, 0, q, 0, 0); S.draw(x); }
      function end() { c.remove(); if (over === c) over = null; }
      if (CALM) { var at = S.V.at || S.V.dur * 0.35; for (var i = 0; i < at * 30; i++) S.step(1 / 30); draw(); c.style.opacity = 0; c.style.transition = 'opacity .5s'; requestAnimationFrame(function () { if (!c.plkOut) c.style.opacity = 0.9; }); setTimeout(function () { c.style.opacity = 0; setTimeout(end, 600); }, 1500); return true; }
      (function frame(now) { if (me !== run) return end(); now = now || performance.now(); if (!last) { last = t0 = now; } var dt = min(0.05, (now - last) / 1000); last = now; for (var n = Math.ceil(dt / 0.02), i = 0; i < n; i++) S.step(dt / n); draw(); if (S.done() || now - t0 > (S.V.dur + 3) * 1000) return end(); requestAnimationFrame(frame); })();
      return true;
    }

    // ---- the Locker's preview: the backdrop, a small picture of the game's board, and the effect playing over it
    var PIC = {}, on = {}, slot = '', showT0 = 0, S = null, Sk = '', Sl = 0;
    function pic(no, w, h) { var k = no + ':' + w + 'x' + h; if (!PIC[k]) { var c = document.createElement('canvas'); c.width = w; c.height = h; cfg.themes[no].bg(Pen(c.getContext('2d'), w, h, 11 + no * 7)); var ks = Object.keys(PIC); if (ks.length > 40) PIC = {}; PIC[k] = c; } return PIC[k]; }
    function scene(x, w, h, looks, t, small, bare) {   // (bare: only the backdrop)
      var th = cfg.themes && cfg.themes[looks.theme], v = th ? vars(th) : cfg.plain || vars({ g: '#04111f', p: '#0a1a33', p2: '#08162e', p3: '#0d1f3e', acc: '#4fe3c1', accInk: '#042a22' });
      if (th) { x.drawImage(pic(looks.theme, w, h), 0, 0); if (th.live) { x.save(); th.live(Pen(x, w, h, 5 + looks.theme * 13), t); x.restore(); } } else { var g = x.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 1.1); g.addColorStop(0, v.gTop || '#0e2d58'); g.addColorStop(1, v.g); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      var a = cfg.mockAspect || 1.25, bw = min(w * (small ? 0.84 : 0.72), h * (small ? 0.8 : 0.78) * a), bh = bw / a, box = { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh }; if (cfg.mock && !bare) { x.save(); cfg.mock(x, box, v, looks, t, small); x.restore(); } return { v: v, box: { left: box.x, top: box.y, width: bw, height: bh }, light: v.light };
    }
    var stage = {
      setup: function (r) { r.setClearColor(0, 0); }, free: function () { PIC = {}; S = null; },
      show: function (looks, s) { on = looks; slot = s; showT0 = performance.now() / 1000; Sk = ''; }, thumbYaw: 0,
      draw: function (r, s, yaw, aspect, thumb) {
        r.clear(); var x = r.ctx, w = r.w, h = r.h, t = thumb ? 2.2 : performance.now() / 1000 - showT0; s = s || slot; x.save();
        if (cfg.draw && cfg.draw[s]) { cfg.draw[s](x, w, h, on[s] || 0, thumb ? 2.2 : t, on, thumb, scene); x.restore(); return; }
        var q = scene(x, w, h, on, CALM && !thumb ? 6 : t, thumb);
        if (cfg.mockWin) q.box = cfg.mockWin(q.box);
        if (s === 'win' && on.win && cfg.wins[on.win]) {
          if (thumb || CALM) { var Z = Show(cfg.wins[on.win], w, h, q.box, q.light, 7), at = Z.V.at || Z.V.dur * 0.35; for (var i = 0; i < at * 30; i++) Z.step(1 / 30); Z.draw(x); }
          else { var key = on.win + ':' + w + 'x' + h + ':' + (on.theme || 0); if (key !== Sk || !S || (S.done() && t - Sl > 0.05 && t > S.until)) { S = Show(cfg.wins[on.win], w, h, q.box, q.light, 7 + (started++ % 9)); S.until = t + S.V.dur + 0.7; Sk = key; Sl = t; } var dt = clamp(t - Sl, 0, 0.1); Sl = t; for (var n = Math.ceil(dt / 0.02), j = 0; j < n; j++) S.step(dt / n); if (!S.done()) S.draw(x); }
        }
        x.restore();
      }
    };
    var kit = window.BackRoomLockerKit.create({ wrap: cfg.wrap,
      game: cfg.game, store: cfg.store || cfg.game + ':locker', THREE: D.three, stage: stage, slots: cfg.slots, desc: cfg.desc, es: Object.assign({}, ES, cfg.es), changed: dress, button: cfg.button || topButton,
      theme: Object.assign({ title: "Fredoka,Nunito,sans-serif", font: "Nunito,system-ui,sans-serif", bg: 'rgba(2,8,18,.78)', panel: '#0a1a33', tile: 'rgba(255,255,255,.07)', ink: '#f1f7ff', dim: 'rgba(241,247,255,.72)', line: 'rgba(241,247,255,.16)', acc: '#4fe3c1', 'acc-ink': '#042a22', r: '16px', stage: '#04111f' }, cfg.theme)
    });
    return { kit: kit, win: function (no) { try { return kit.worn().win || no ? play(no) : false; } catch (e) { return false; } }, show: Show, dress: dress, rest: rest };
  }

  // for a mock(): draw in a picture of its own, W across, with the page's colours: .card .bar .text .btn .top
  function ui(x, v, box, W) {
    var s = box.w / W; x.translate(box.x, box.y); x.scale(s, s); var u = { W: W, H: box.h / s,
      card: function (a, b, w, h, r, c, l, lw) { rr(x, a, b, w, h, r == null ? 6 : r); if (c !== null) { x.fillStyle = c || v.p3; x.fill(); } if (l !== null) { x.strokeStyle = l || v.line; x.lineWidth = lw || 0.8; x.stroke(); } return u; },
      bar: function (a, b, w, h, c, al) { x.globalAlpha = al == null ? 1 : al; x.fillStyle = c; rr(x, a, b, w, h, h / 2); x.fill(); x.globalAlpha = 1; return u; },
      text: function (t, a, b, z, c, al, font) { x.fillStyle = c || v.ink; x.font = (font || '700 {s}px ' + FD).replace('{s}', z); x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(t, a, b); return u; },
      btn: function (a, b, w, h, t) { x.fillStyle = mix(v.acc, '#000000', 0.42); rr(x, a, b + 1.6, w, h, h * 0.36); x.fill(); var g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, mix(v.acc, '#ffffff', 0.22)); g.addColorStop(1, v.acc); x.fillStyle = g; rr(x, a, b, w, h, h * 0.36); x.fill(); return u.text(t, a + w / 2, b + h * 0.54, h * 0.56, v.accInk, 'center'); }
    }; return u;
  }
  // a badge about s across: { shape: 'disc' 'shield' 'seal' 'hex', c, c2 (rim), in (the middle), ribbon, icon (x, s) }
  function medal(x, s, o) {
    var r = s * (o.ribbon ? 0.34 : 0.44), y = o.ribbon ? -s * 0.1 : 0, i, g; x.save(); x.lineJoin = 'round';
    if (o.ribbon) [-1, 1].forEach(function (d) { x.fillStyle = d < 0 ? o.ribbon : mix(o.ribbon, '#000000', 0.16); D.poly(x, [d * s * 0.03, y + r * 0.6, d * s * 0.27, y + r * 0.6, d * s * 0.33, s * 0.48, d * s * 0.2, s * 0.4, d * s * 0.1, s * 0.48]); x.fill(); });
    x.translate(0, y); g = x.createLinearGradient(-r, -r, r, r); if (o.c2 === 'gold') { g.addColorStop(0, '#fff3b4'); g.addColorStop(0.5, '#ffcf45'); g.addColorStop(1, '#a9680a'); } else { g.addColorStop(0, mix(o.c2, '#ffffff', 0.45)); g.addColorStop(0.5, o.c2); g.addColorStop(1, mix(o.c2, '#000000', 0.35)); }
    function shape(q) { if (o.shape === 'shield') { x.beginPath(); x.moveTo(-q * 0.86, -q * 0.8); x.quadraticCurveTo(-q * 0.3, -q * 0.78, 0, -q); x.quadraticCurveTo(q * 0.3, -q * 0.78, q * 0.86, -q * 0.8); x.bezierCurveTo(q * 0.9, q * 0.2, q * 0.5, q * 0.8, 0, q * 1.04); x.bezierCurveTo(-q * 0.5, q * 0.8, -q * 0.9, q * 0.2, -q * 0.86, -q * 0.8); x.closePath(); } else if (o.shape === 'seal') D.star(x, q * 1.06, 14, 0.88); else if (o.shape === 'hex') D.star(x, q * 1.05, 3, 1); else { x.beginPath(); x.arc(0, 0, q, 0, TAU); } }
    x.fillStyle = 'rgba(0,0,0,.28)'; x.save(); x.translate(0, r * 0.1); shape(r); x.fill(); x.restore(); shape(r); x.fillStyle = g; x.fill(); shape(r * 0.82); g = x.createRadialGradient(-r * 0.3, -r * 0.4, 0, 0, 0, r); g.addColorStop(0, mix(o.c, '#ffffff', 0.3)); g.addColorStop(1, mix(o.c, '#000000', 0.12)); x.fillStyle = g; x.fill();
    if (o.icon) o.icon(x, r * 1.1); x.save(); shape(r); x.clip(); x.fillStyle = 'rgba(255,255,255,.2)'; x.rotate(-0.6); x.fillRect(-r * 0.62, -r * 1.4, r * 0.28, r * 2.8); x.restore(); x.restore();
  }
  // a picture as CSS: url(...) of a w x h canvas drawn by f(x, w, h)
  function url(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return 'url(' + c.toDataURL() + ')'; }

  // the Locker's button among the round icon buttons of a top bar, before the Shop's
  function topButton(open) {
    var b = document.createElement('button'), s = document.querySelector('#top #gameShopBtn') || document.getElementById('statsBtn'), T = window.BackRoomLang ? BackRoomLang.t : String; b.type = 'button'; b.id = 'lockerBtn'; b.className = 'pill ico'; b.title = T('Locker'); b.setAttribute('aria-label', T('Locker'));
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 4 3 7.5 5 12l2.5-1.2V20h9v-9.2L19 12l2-4.5L15.500 4a3.600 3.600 0 0 1-7 0Z"/></svg>'; b.addEventListener('click', open);
    if (s) s.parentNode.insertBefore(b, s); else (document.getElementById('top') || document.body).appendChild(b);
    var c = document.createElement('style'), N = '#top:has(#lockerBtn)', B = N + ':has(#gameShopBtn) #back'; c.textContent = '@media (max-width:430px){' + N + '{gap:5px}' + N + ' .pill.ico{width:34px!important;min-width:34px!important;height:34px}' + N + ' h1{font-size:19px}' + N + ' h1 span{display:none}' + B + '{font-size:0;padding:8px 12px}' + B + '::before{content:"‹";font-size:15px}}@media (max-width:380px){' + N + '{gap:4px}' + N + ' .pill.ico{width:33px!important;min-width:33px!important}}'; document.head.appendChild(c);   // room for the name on a phone
    return b;
  }

  window.PageLooks = { create: create, ui: ui, medal: medal, url: url, Pen: Pen, shapes: SH, glyph: glyph, vars: vars, rr: rr, ease: ease, back: back, span: win, rng: rng, solid: solid, ink: ink, gold: gold, RAIN: RAIN, GOLD: GOLD, topButton: topButton, FD: FD };
})();
