/*
 * Parts for drawing looks in the games that draw on a flat canvas (Geometry Run, Halfsky, Glidepuck, Scribble Live, Tank Duel, Sumo Duel, Flip Rider, Lokop, Smash Dudes, Rimshot, Sandspike) and, through pagelooks.js, the puzzle games: used by a
 * game's locker.js (../lockerkit.js) and fetched only with it (gameshop.js data-looks). lookfx.js is the same for the three.js games.
 *
 *   Look2d.three()          what a lockerkit THREE() returns when there is no three.js: its WebGLRenderer draws nothing, but
 *                           keeps { ctx, w, h } (device pixels) for the stage to draw on, cleared before each picture by .clear()
 *   Look2d.parts(max)       things in the air, in the game's own units, y up:
 *      .add({ x,y, vx,vy, g, drag, life, s0,s1 (size at birth and end), c ('#rrggbb'), a, k (kind), r, spin, light (added to
 *             the picture), sway, twinkle })   .step(dt)   .draw(ctx, X, Y, U, all)  X and Y turn units into pixels, U pixels a unit
 *             (all: X isn't a place on the canvas, so leave nothing out for being off its sides)
 *      kinds: puff dot square ring bubble glint star tri petal feather line tile
 *   Look2d.path(length)     where something has been: .push(x, y), .pts [[x, y] newest first, evenly spaced], .clear()
 *   Look2d.band(ctx, P, a, b, stops, light)   a band along P (pixels, [x,y] from head to tail) between the offsets a(q) and
 *                           b(q) (pixels, to the left of the way it goes), coloured head to tail by stops [[q, css colour], ...]
 *   Look2d.sprites(limit)   pictures drawn once: get(key, w, h, draw) -> canvas; .clear()
 *   Look2d.rgba('#rrggbb', a), .mix(a, b, t) '#rrggbb', .hsl(h 0-1, s, l) '#rrggbb', .poly(ctx, [x,y, x,y, ...])
 *
 * Looks only: nothing here is read by a game's rules.
 */
(function () {
  'use strict';
  if (window.Look2d) return;
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function hex(r, g, b) { return '#' + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1); }
  function mix(a, b, t) { var p = rgb(a), q = rgb(b); return hex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); }
  function hsl(h, s, l) { h = ((h % 1) + 1) % 1; function f(n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); } return hex(f(0), f(8), f(4)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function poly(x, p) { x.beginPath(); x.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); }
  function starPath(x, r, n, inner, turn) { x.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (turn == null ? -Math.PI / 2 : turn) + i * Math.PI / n, q = i & 1 ? r * inner : r; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); }

  function sprites(limit) {
    var M = {}, n = 0;
    return { get: function (key, w, h, draw) { var c = M[key]; if (c) return c; if (n >= (limit || 240)) { M = {}; n = 0; } c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); draw(c.getContext('2d'), c.width, c.height); n++; return (M[key] = c); }, clear: function () { M = {}; n = 0; } };
  }
  var SPR = sprites(160);
  function soft(col) { return SPR.get('p' + col, 64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(0.45, rgba(col, 0.45)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); }
  function glint(col) { return SPR.get('g' + col, 96, 96, function (x) { var g = x.createRadialGradient(48, 48, 0, 48, 48, 26); g.addColorStop(0, rgba(col, 0.8)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.translate(48, 48); x.fillStyle = mix(col, '#ffffff', 0.6); starPath(x, 47, 4, 0.1); x.fill(); }); }
  function bubble(col) { return SPR.get('b' + col, 64, 64, function (x) { var g = x.createRadialGradient(32, 32, 14, 32, 32, 30); g.addColorStop(0, rgba(col, 0.04)); g.addColorStop(0.8, rgba(col, 0.28)); g.addColorStop(1, rgba(col, 0.6)); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.strokeStyle = rgba(mix(col, '#ffffff', 0.4), 0.95); x.lineWidth = 2.6; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.arc(32, 32, 21, 3.5, 4.4); x.stroke(); }); }

  function parts(max) {
    var L = [];
    return {
      add: function (p) { p.t = 0; if (p.r == null) p.r = Math.random() * 6.28; if (L.length >= max) L.shift(); L.push(p); return p; },
      clear: function () { L.length = 0; }, count: function () { return L.length; },
      step: function (dt) {
        var n = 0;
        for (var i = 0; i < L.length; i++) { var p = L[i]; p.t += dt; if (p.t >= p.life) continue; L[n++] = p; var d = p.drag ? Math.exp(-p.drag * dt) : 1; p.vx = (p.vx || 0) * d; p.vy = (p.vy || 0) * d - (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += (p.spin || 0) * dt; }
        L.length = n;
      },
      draw: function (x, X, Y, U, all) {
        x.save(); var mode = 'source-over';
        for (var i = 0; i < L.length; i++) {
          var p = L[i]; if (p.t < 0) continue; var q = p.t / p.life, e = 1 - (1 - q) * (1 - q), s = (p.s0 + ((p.s1 == null ? p.s0 : p.s1) - p.s0) * e) * U, a = (p.a == null ? 1 : p.a) * (1 - q * q) * (p.twinkle ? 0.5 + 0.5 * Math.sin(p.t * 40 + p.r * 5) : 1), m = p.light ? 'lighter' : 'source-over';
          var px = X(p.x + (p.sway ? Math.sin(p.t * 6 + p.r) * p.sway * q : 0)), py = Y(p.y); if ((!all && (px < -s || px > x.canvas.width + s)) || a <= 0.01) continue;
          if (m !== mode) x.globalCompositeOperation = mode = m; x.globalAlpha = Math.min(1, a);
          var k = p.k || 'dot', img = k === 'puff' ? soft(p.c) : k === 'glint' ? glint(p.c) : k === 'bubble' ? bubble(p.c) : null;
          if (img) { x.drawImage(img, px - s / 2, py - s / 2, s, s); continue; }
          x.fillStyle = p.c;
          if (k === 'dot') { x.beginPath(); x.arc(px, py, s / 2, 0, 7); x.fill(); continue; }
          if (k === 'ring') { x.strokeStyle = p.c; x.lineWidth = Math.max(1, (p.w || 0.1) * U * (1 - q)); x.beginPath(); x.arc(px, py, s / 2, 0, 7); x.stroke(); continue; }
          x.save(); x.translate(px, py); x.rotate(p.r);
          if (k === 'square') x.fillRect(-s / 2, -s / 2, s, s);
          else if (k === 'paper') { x.scale(1, Math.cos(p.t * 13 + p.r * 3)); x.fillRect(-s / 2, -s * 0.32, s, s * 0.64); }
          else if (k === 'tile') { x.fillRect(-s / 2, -s / 2, s, s); x.strokeStyle = p.e || '#ffffff'; x.lineWidth = s * 0.14; x.strokeRect(-s * 0.43, -s * 0.43, s * 0.86, s * 0.86); }
          else if (k === 'box') { x.strokeStyle = p.c; x.lineWidth = Math.max(1, (p.w || 0.1) * U * (1 - q)); x.strokeRect(-s / 2, -s / 2, s, s); }
          else if (k === 'star') { starPath(x, s / 2, 5, 0.46); x.fill(); }
          else if (k === 'tri') { poly(x, [-s * 0.5, s * 0.32, s * 0.5, s * 0.42, s * 0.04, -s * 0.5]); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; poly(x, [-s * 0.5, s * 0.32, s * 0.04, -s * 0.5, s * 0.05, s * 0.2]); x.fill(); }
          else if (k === 'feather') { x.rotate(Math.sin(p.t * 5 + p.r * 3) * 0.5 - p.r + (p.dir || 0)); x.beginPath(); x.moveTo(-s * 0.5, 0); x.quadraticCurveTo(-s * 0.1, -s * 0.26, s * 0.42, -s * 0.05); x.quadraticCurveTo(s * 0.05, s * 0.2, -s * 0.5, 0); x.fill(); x.strokeStyle = p.e || '#ffffff'; x.lineWidth = Math.max(0.7, s * 0.035); x.beginPath(); x.moveTo(-s * 0.62, s * 0.02); x.quadraticCurveTo(0, -s * 0.04, s * 0.38, -s * 0.045); x.stroke(); }
          else if (k === 'petal') { x.beginPath(); x.ellipse(0, 0, s * 0.5, s * 0.26, 0, 0, 7); x.fill(); }
          else if (k === 'line') { x.rotate(Math.atan2(-p.vy, p.vx) - p.r); x.fillRect(-s / 2, -s * 0.05, s, Math.max(1, s * 0.1)); }
          x.restore();
        }
        x.restore();
      }
    };
  }

  function path(length, gap) {
    var P = [], g = gap || length / 40;
    return { pts: P, clear: function () { P.length = 0; }, push: function (x, y) {
      if (P.length && Math.hypot(x - P[0][0], y - P[0][1]) > length) P.length = 0;
      if (P.length > 1 && Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) < g) { P[0][0] = x; P[0][1] = y; } else P.unshift([x, y]);
      while (P.length * g > length + g * 2) P.pop();
    } };
  }
  function band(x, P, a, b, stops, light) {
    var n = P.length; if (n < 3) return; var A = [], B = [];
    for (var i = 0; i < n; i++) { var p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, u = i / (n - 1), nx = dy / l, ny = -dx / l, oa = a(u), ob = b(u); A.push(P[i][0] + nx * oa, P[i][1] + ny * oa); B.push([P[i][0] + nx * ob, P[i][1] + ny * ob]); }
    var g = x.createLinearGradient(P[0][0], P[0][1], P[n - 1][0], P[n - 1][1]); stops.forEach(function (s) { g.addColorStop(clamp(s[0], 0, 1), s[1]); });
    x.globalCompositeOperation = light ? 'lighter' : 'source-over'; x.fillStyle = g; x.beginPath(); x.moveTo(A[0], A[1]); for (i = 1; i < n; i++) x.lineTo(A[i * 2], A[i * 2 + 1]); for (i = n - 1; i >= 0; i--) x.lineTo(B[i][0], B[i][1]); x.closePath(); x.fill(); x.globalCompositeOperation = 'source-over';
  }

  function Flat(o) { this.cv = o.canvas; this.ctx = o.canvas.getContext('2d'); this.pr = 1; this.w = this.h = 1; }
  Flat.prototype = {
    setPixelRatio: function (p) { this.pr = p; }, setClearColor: function () {}, dispose: function () {},
    setSize: function (w, h) { this.w = this.cv.width = Math.round(w * this.pr); this.h = this.cv.height = Math.round(h * this.pr); },
    clear: function () { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.globalAlpha = 1; this.ctx.globalCompositeOperation = 'source-over'; this.ctx.clearRect(0, 0, this.w, this.h); }
  };
  window.Look2d = { three: function () { return { WebGLRenderer: Flat }; }, parts: parts, path: path, band: band, sprites: sprites, rgba: rgba, mix: mix, hsl: hsl, clamp: clamp, poly: poly, star: starPath };
})();
