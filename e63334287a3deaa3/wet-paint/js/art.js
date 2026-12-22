/*
 * Wet Paint: the museum's pictures (WP.ART). Every painting, poster, board, sign and window view in the museum is drawn
 * here, in code, onto canvases: no image files, and nothing copied from a real painting. Each kind of picture is a
 * small painter function (a landscape, a seascape, a still life, a portrait of one of the museum's round people, an
 * abstract, a pot-painters' frieze, a mosaic, a map...) that a work's entry steers with a few options and a seed, so
 * the same painter gives many different pictures.
 *
 *   WORKS[id] = { k: painter, o: options, s: seed, w, h: size on the wall in metres, frame: 'gold' | 'wood' | 'black' |
 *                 'white' | 'board' | 'none', title, es (the title in Spanish), by, yr, q: drawn q times as finely }
 *
 * SHEETS. Each room has one canvas (a sheet) with everything that hangs in it, so a room is one texture and one draw:
 *   var sh = ART.sheet('grand')   sh.use(id) -> a place on it; sh.uv(place) -> its corners, once every use() is done
 *   sh.texture                    the texture; blank until sh.paint(n) has drawn its works (n at a time; no n: the rest)
 *   sh.white                      a plain white patch (corners 'white' in js/world.js), for the walls sharing the material
 * ART.density is how many pixels a metre of picture gets: 300 on a computer, less on a phone. ART.repaint() draws the
 * sheets that have words again: they follow the language, and the lettering waits for the web fonts.
 *
 * A work with a title gets a label in the game when you stand in front of it; titles and painters' names are made up.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, TAU = PI * 2, MAP = WP.MAP, L = window.BackRoomLang;
  var PAD = 6;
  var SERIF = '"DM Serif Display", Georgia, "Times New Roman", serif', SANS = '"DM Sans", system-ui, sans-serif';
  function tr(s) { return L && L.t ? L.t(s) : s; }

  // the paint box: every colour a painter may use, by name
  var C = {
    ink: '#231d24', paper: '#f3ecdc', canvas: '#efe7d6', gold: '#c39a45', goldDark: '#8e6c26', goldLight: '#e6c877', wood: '#5b3f2c', white: '#f6f3ea',
    plum: '#6b3f7a', orange: '#e08a3a', pear: '#b9c25a', apple: '#c8553f', lemon: '#e9c94e', grape: '#4d3a66', leaf: '#5d8a5a', stem: '#4c7049',
    petalA: '#e9c46a', petalB: '#e7a0a8', petalC: '#f2efe6', petalD: '#d97b4f', vase: '#4f7f9a', cloth: '#b9a27a', wall: '#3b2f2a', wall2: '#5a4636',
    terra: '#c06a3e', terraLight: '#dc9463', black: '#2a1f24', plaster: '#d9cdb8', parchment: '#e6d3a6', parchDark: '#b99a62', sepia: '#6a4a2c',
    chalk: '#ece8dc', board: '#26302c', cork: '#b98d5e', brass: '#b8892f', brassLight: '#e0c070', brassDark: '#7d5a1c', stone: '#d6cdb9', stoneDark: '#8d8474',
    teal: '#3f8a84', mustard: '#dba93a', coral: '#e2735a', cobalt: '#3d5a98', blush: '#eeb9a8', sage: '#9fb08a', night: '#232a4a', cream: '#f4ecd8',
    screen: '#1c2a2c', screenLit: '#5f8f86', warn: '#e9c342', rec: '#8e2f3a'
  };
  var SKIES = {
    day:    { sky: ['#8fc0e0', '#dcebe6'], sun: '#fff6d8', far: '#9db7c4', hills: ['#8fb07a', '#6f9a62', '#4f7d52'], dark: '#35553c', cloud: '#f6f3ea', water: ['#9cc8dc', '#5f9dbd'] },
    dusk:   { sky: ['#40466e', '#b9647a', '#f0a05e', '#f6cf8a'], sun: '#ffe9b0', far: '#6a5a80', hills: ['#5d5a7a', '#474a66', '#2f3550'], dark: '#1f2338', cloud: '#f8d3ae', water: ['#f0b070', '#5a5a86'] },
    night:  { sky: ['#141a36', '#2c3a66'], sun: '#f3f0dc', far: '#26315a', hills: ['#22305a', '#1a2648', '#121b36'], dark: '#0c1226', cloud: '#34416e', water: ['#2c3a66', '#141a36'] },
    autumn: { sky: ['#c9d8d6', '#f2e6c8'], sun: '#fff3cf', far: '#b6a48a', hills: ['#d0a04e', '#b9762f', '#8f5426'], dark: '#5a3620', cloud: '#fbf5e6', water: ['#d9e0d2', '#9fb0a4'] },
    rain:   { sky: ['#66757f', '#aab6b8'], sun: null, far: '#8796a0', hills: ['#7d927c', '#5f7866', '#48604f'], dark: '#2f4238', cloud: '#525f6a', water: ['#9aa8aa', '#66757f'] }
  };

  function rng(seed) { var a = (Math.imul(seed | 0, 2654435761) >>> 0) || 1; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function lg(g, x0, y0, x1, y1, cols) { var gr = g.createLinearGradient(x0, y0, x1, y1); cols.forEach(function (c, i) { gr.addColorStop(cols.length < 2 ? 0 : i / (cols.length - 1), c); }); return gr; }
  function rgr(g, x, y, r0, r1, cols) { var gr = g.createRadialGradient(x, y, r0, x, y, r1); cols.forEach(function (c, i) { gr.addColorStop(i / (cols.length - 1), c); }); return gr; }
  function ell(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); g.fill(); }
  function poly(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }
  function line(g, pts, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
  function rrect(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  function text(g, s, x, y, px, font, col, align, maxW) { g.font = px + 'px ' + font; g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; if (maxW) g.fillText(s, x, y, maxW); else g.fillText(s, x, y); }
  function ridge(r, w, y0, amp) { var p1 = r() * TAU, p2 = r() * TAU, f1 = 1 + r() * 1.5, f2 = 2.5 + r() * 2; return function (x) { return y0 + Math.sin(x / w * f1 * PI + p1) * amp + Math.sin(x / w * f2 * PI + p2) * amp * 0.35; }; }
  function fillRidge(g, f, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w + 4; x += 4) g.lineTo(x, f(x)); g.lineTo(w, h); g.closePath(); g.fill(); }
  // brush marks: short strokes, lighter and darker, so flat colour reads as paint
  function daub(g, w, h, r, n, a) {
    var u = Math.min(w, h) / 256, i, x, y, l, an; g.save(); g.lineCap = 'round';
    for (i = 0; i < n; i++) {
      x = r() * w; y = r() * h; l = (6 + r() * 16) * u; an = (r() - 0.5) * 0.9;
      g.strokeStyle = r() < 0.5 ? 'rgba(255,248,230,' + a + ')' : 'rgba(30,20,34,' + a + ')'; g.lineWidth = (1.5 + r() * 3) * u;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke();
    }
    g.restore();
  }
  function cloud(g, x, y, s, col, r) { for (var i = 0; i < 5; i++) ell(g, x + (i - 2) * s * 0.42, y - (i % 2) * s * 0.16 - (i === 2 ? s * 0.12 : 0), s * (0.42 + r() * 0.16), s * (0.24 + r() * 0.08), col); }
  function tree(g, x, y, s, kind, col, trunk) {
    if (kind === 'cypress') { g.fillStyle = trunk; g.fillRect(x - s * 0.04, y - s * 0.2, s * 0.08, s * 0.2); ell(g, x, y - s * 0.72, s * 0.17, s * 0.56, col); return; }
    if (kind === 'pine') { g.fillStyle = trunk; g.fillRect(x - s * 0.04, y - s * 0.2, s * 0.08, s * 0.2); for (var i = 0; i < 3; i++) poly(g, [[x - s * (0.3 - i * 0.07), y - s * (0.15 + i * 0.25)], [x + s * (0.3 - i * 0.07), y - s * (0.15 + i * 0.25)], [x, y - s * (0.55 + i * 0.25)]], col); return; }
    g.fillStyle = trunk; g.fillRect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4);
    ell(g, x, y - s * 0.62, s * 0.34, s * 0.3, col); ell(g, x - s * 0.22, y - s * 0.48, s * 0.22, s * 0.2, col); ell(g, x + s * 0.22, y - s * 0.5, s * 0.24, s * 0.21, col);
  }

  var PAINT = {};
  PAINT.land = function (g, w, h, r, o) {
    var S = SKIES[o.time || 'day'], u = Math.min(w, h) / 256, hz = h * (o.horizon || 0.52), i, x, y, f, n;
    g.fillStyle = lg(g, 0, 0, 0, hz + 10 * u, S.sky); g.fillRect(0, 0, w, h);
    if (o.time === 'night') for (i = 0; i < 40; i++) ell(g, r() * w, r() * hz, (0.6 + r() * 0.9) * u, (0.6 + r() * 0.9) * u, 'rgba(255,250,225,' + (0.4 + r() * 0.5) + ')');
    if (S.sun) {
      x = w * (0.2 + r() * 0.6); y = hz * (o.time === 'dusk' ? 0.84 : 0.28 + r() * 0.22);
      if (o.time === 'night') { ell(g, x, y, 15 * u, 15 * u, S.sun); ell(g, x + 6 * u, y - 4 * u, 13 * u, 13 * u, S.sky[0]); }
      else { g.globalAlpha = 0.3; ell(g, x, y, 36 * u, 36 * u, S.sun); g.globalAlpha = 1; ell(g, x, y, 18 * u, 18 * u, S.sun); }
    }
    n = o.time === 'rain' ? 8 : 3; for (i = 0; i < n; i++) cloud(g, r() * w, hz * (0.1 + r() * (o.time === 'rain' ? 0.6 : o.mount ? 0.16 : 0.4)), (24 + r() * 30) * u, S.cloud, r);
    if (o.mount) {
      var pts = [[0, hz + 20 * u]]; n = 7; for (i = 0; i <= n; i++) pts.push([w * i / n, hz - (i % 2 ? 46 + r() * 50 : 8 + r() * 22) * u]); pts.push([w, hz + 20 * u]); poly(g, pts, S.far);
      for (i = 1; i <= n; i += 2) { x = pts[i + 1][0]; y = pts[i + 1][1]; poly(g, [[x, y], [x - 12 * u, y + 20 * u], [x - 3 * u, y + 15 * u], [x + 4 * u, y + 22 * u], [x + 12 * u, y + 19 * u]], 'rgba(255,255,255,.75)'); }
    }
    f = ridge(r, w, hz - 8 * u, 12 * u); fillRidge(g, f, w, h, S.far);
    if (o.lake) {
      y = hz + 8 * u; g.fillStyle = lg(g, 0, y, 0, y + 54 * u, S.water); g.fillRect(0, y, w, 56 * u);
      for (i = 0; i < 26; i++) { x = r() * w; var yy = y + 4 * u + r() * 48 * u; line(g, [[x, yy], [x + (8 + r() * 26) * u, yy]], 'rgba(255,255,255,.28)', 1.4 * u); }
    }
    f = ridge(r, w, hz + (o.lake ? 62 : 16) * u, 10 * u); fillRidge(g, f, w, h, S.hills[0]);
    if (o.village) for (i = 0; i < 7; i++) {
      x = w * (0.16 + i * 0.1 + r() * 0.04); y = f(x) + 3 * u; var hw = (9 + r() * 7) * u, hh = (10 + r() * 9) * u;
      g.fillStyle = S.dark; g.fillRect(x - hw / 2, y - hh, hw, hh); poly(g, [[x - hw / 2 - 2 * u, y - hh], [x + hw / 2 + 2 * u, y - hh], [x, y - hh - 8 * u]], S.dark);
      if (i === 4) { g.fillStyle = '#ffd97a'; g.fillRect(x - 2 * u, y - hh * 0.7, 4 * u, 5 * u); }
    }
    if (o.trees) for (i = 0; i < 6; i++) { x = w * (0.08 + r() * 0.84); tree(g, x, f(x) + 4 * u, (26 + r() * 16) * u, o.trees, i % 2 ? S.hills[1] : S.dark, S.dark); }
    var f2 = ridge(r, w, hz + (o.lake ? 84 : 46) * u, 9 * u); fillRidge(g, f2, w, h, S.hills[1]);
    if (o.field) { g.save(); g.beginPath(); g.moveTo(0, h); for (x = 0; x <= w + 4; x += 4) g.lineTo(x, f2(x)); g.lineTo(w, h); g.clip(); for (i = -8; i < 26; i++) line(g, [[w * 0.5 + (i - 9) * 6 * u, hz + 30 * u], [w * 0.5 + (i - 9) * 44 * u, h + 10 * u]], 'rgba(255,240,190,.22)', 3 * u); g.restore(); }
    if (o.road) { g.fillStyle = 'rgba(240,225,190,.8)'; g.beginPath(); g.moveTo(w * 0.42, h); g.bezierCurveTo(w * 0.46, h * 0.86, w * 0.7, h * 0.8, w * 0.6, f2(w * 0.6) + 6 * u); g.lineTo(w * 0.62, f2(w * 0.6) + 6 * u); g.bezierCurveTo(w * 0.78, h * 0.8, w * 0.62, h * 0.88, w * 0.66, h); g.closePath(); g.fill(); }
    if (o.hay) for (i = 0; i < 5; i++) { x = w * (0.12 + i * 0.19 + r() * 0.05); y = f2(x) + (18 + r() * 30) * u; var s = (14 + (y - hz) / h * 40) * u; g.fillStyle = '#d9b254'; g.beginPath(); g.ellipse(x, y, s, s * 1.1, 0, PI, TAU); g.fill(); ell(g, x + s * 0.3, y + 1.5 * u, s * 1.2, s * 0.14, 'rgba(40,30,20,.25)'); }
    if (o.cypress) for (i = 0; i < 9; i++) { var k = i / 8; x = w * (0.47 + (i % 2 ? 1 : -1) * (0.035 + k * 0.2) + 0.08 * (1 - k)); y = h * (0.66 + k * 0.3); tree(g, x, y, (30 + k * 70) * u, 'cypress', S.dark, S.dark); }
    var f3 = ridge(r, w, h - 26 * u, 7 * u); fillRidge(g, f3, w, h, S.hills[2]);
    for (i = 0; i < 14; i++) { x = r() * w; y = f3(x) + r() * 20 * u; line(g, [[x, y], [x - 2 * u, y - 7 * u]], S.dark, 1.6 * u); line(g, [[x + 3 * u, y], [x + 5 * u, y - 6 * u]], S.dark, 1.6 * u); }
    if (o.time === 'rain') for (i = 0; i < 70; i++) { x = r() * w * 1.2; y = r() * h; line(g, [[x, y], [x - 7 * u, y + 20 * u]], 'rgba(235,240,240,.28)', 1.2 * u); }
    daub(g, w, h, r, 70, 0.06);
  };
  PAINT.sea = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, hz = h * 0.48, i, j, x, y, st = o.storm;
    g.fillStyle = lg(g, 0, 0, 0, hz, st ? ['#333c4a', '#6c7880', '#b3b2a3'] : ['#7fb6d9', '#cfe6e8', '#f3ead2']); g.fillRect(0, 0, w, hz);
    if (!st) { g.globalAlpha = 0.35; ell(g, w * 0.72, hz * 0.4, 32 * u, 32 * u, '#fff6d8'); g.globalAlpha = 1; ell(g, w * 0.72, hz * 0.4, 16 * u, 16 * u, '#fff6d8'); }
    for (i = 0; i < (st ? 8 : 3); i++) cloud(g, r() * w, hz * (0.12 + r() * 0.55), (26 + r() * 34) * u, st ? '#4a5560' : '#f6f3ea', r);
    g.fillStyle = lg(g, 0, hz, 0, h, st ? ['#4a6672', '#1f303b'] : ['#5fa3c6', '#2b678e']); g.fillRect(0, hz, w, h - hz);
    if (!st) {                              // a headland and its lighthouse
      poly(g, [[w, hz + 2 * u], [w * 0.74, hz + 2 * u], [w * 0.8, hz - 12 * u], [w * 0.9, hz - 20 * u], [w, hz - 16 * u]], '#6f8a6a');
      x = w * 0.88; poly(g, [[x - 5 * u, hz - 18 * u], [x + 5 * u, hz - 18 * u], [x + 3.5 * u, hz - 50 * u], [x - 3.5 * u, hz - 50 * u]], '#f4efe2');
      g.fillStyle = '#c8553f'; g.fillRect(x - 4.4 * u, hz - 36 * u, 8.8 * u, 6 * u); g.fillStyle = C.ink; g.fillRect(x - 4.5 * u, hz - 56 * u, 9 * u, 6 * u); ell(g, x, hz - 53 * u, 2.4 * u, 2.4 * u, '#ffe9a0');
    }
    for (j = 0; j < (st ? 5 : 9); j++) {
      y = hz + (st ? 14 + j * 24 : 8 + j * 14) * u;
      if (st) {
        var f = ridge(r, w, y, (7 + j * 3) * u); fillRidge(g, f, w, h, j % 2 ? '#2c424e' : '#3a5562');
        g.strokeStyle = 'rgba(240,244,240,.7)'; g.lineWidth = 2.2 * u; g.beginPath(); for (x = 0; x <= w; x += 4) { if (x) g.lineTo(x, f(x)); else g.moveTo(x, f(x)); } g.stroke();
      } else for (i = 0; i < 9; i++) { x = r() * w; var l = (8 + r() * 18 + j * 2) * u; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(x, y + r() * 8 * u, l, PI * 1.15, PI * 1.85); g.stroke(); }
      if (j === (st ? 1 : 3)) {             // the boat rides between two rows of waves
        var bx = w * (0.3 + r() * 0.25), by = y + (st ? 2 : 4) * u, s = (st ? 1.25 : 1) * u;
        g.save(); g.translate(bx, by); g.rotate(st ? -0.16 : 0.02);
        ell(g, 0, 12 * s, 34 * s, 4 * s, 'rgba(20,30,40,.25)');
        poly(g, [[-30 * s, -4 * s], [30 * s, -4 * s], [21 * s, 10 * s], [-22 * s, 10 * s]], '#5a3a2a'); g.fillStyle = '#7a5238'; g.fillRect(-30 * s, -6 * s, 60 * s, 3 * s);
        g.fillStyle = '#3a2a22'; g.fillRect(-1.2 * s, -62 * s, 2.4 * s, 58 * s);
        poly(g, [[3 * s, -58 * s], [3 * s, -10 * s], [30 * s, -10 * s]], st ? '#d6cfbc' : '#f4ecd8'); poly(g, [[-3 * s, -50 * s], [-3 * s, -10 * s], [-24 * s, -10 * s]], st ? '#c4bda8' : '#e9dfc6');
        poly(g, [[-1 * s, -62 * s], [-13 * s, -58 * s], [-1 * s, -55 * s]], '#d9a23a');
        g.restore();
      }
    }
    if (!st) for (i = 0; i < 4; i++) { x = w * (0.1 + r() * 0.5); y = hz * (0.25 + r() * 0.4); line(g, [[x - 6 * u, y - 3 * u], [x, y], [x + 6 * u, y - 3 * u]], 'rgba(40,40,50,.6)', 1.4 * u); }
    if (st) for (i = 0; i < 80; i++) { x = r() * w * 1.2; y = r() * h; line(g, [[x, y], [x - 9 * u, y + 22 * u]], 'rgba(235,240,240,.22)', 1.2 * u); }
    daub(g, w, h, r, 70, 0.06);
  };
  PAINT.still = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, ty = h * 0.66, cx = w / 2, i, x, y, a;
    g.fillStyle = lg(g, 0, 0, 0, ty, o.bg || [C.wall, C.wall2]); g.fillRect(0, 0, w, h);
    g.fillStyle = rgr(g, cx - 20 * u, ty - 60 * u, 10 * u, 170 * u, ['rgba(255,225,170,.2)', 'rgba(255,225,170,0)']); g.fillRect(0, 0, w, h);
    g.fillStyle = lg(g, 0, ty, 0, h, [o.cloth || C.cloth, '#8f7a58']); g.fillRect(0, ty, w, h - ty); g.fillStyle = 'rgba(255,245,220,.35)'; g.fillRect(0, ty, w, 2.5 * u);
    if (o.kind === 'fruit') {
      var cols = [C.plum, C.plum, C.orange, C.pear, C.plum, C.lemon, C.plum, C.apple, C.plum], by = ty - 22 * u;
      ell(g, cx, ty + 8 * u, 78 * u, 9 * u, 'rgba(30,20,20,.3)');
      for (i = 0; i < 8; i++) { a = PI * (1.08 + i * 0.105); x = cx + Math.cos(a) * 44 * u * (i % 2 ? 1 : 0.62); y = by - 16 * u + Math.sin(a) * 26 * u * (i % 2 ? 1 : 0.5); ell(g, x, y, 16 * u, 15 * u, cols[i]); ell(g, x - 5 * u, y - 5 * u, 4 * u, 3 * u, 'rgba(255,255,255,.35)'); }
      g.fillStyle = '#d9d2c2'; g.beginPath(); g.ellipse(cx, by - 8 * u, 64 * u, 40 * u, 0, 0, PI); g.fill();
      g.fillStyle = 'rgba(40,30,40,.16)'; g.beginPath(); g.ellipse(cx + 12 * u, by - 8 * u, 52 * u, 36 * u, 0, 0, PI * 0.5); g.lineTo(cx + 12 * u, by - 8 * u); g.fill();
      g.strokeStyle = '#f4efe4'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(cx, by - 8 * u, 64 * u, 7 * u, 0, 0, PI); g.stroke();
      g.fillStyle = '#c9c0ae'; g.fillRect(cx - 16 * u, by + 30 * u, 32 * u, 6 * u);
      ell(g, cx + 88 * u, ty + 16 * u, 16 * u, 4 * u, 'rgba(30,20,20,.3)'); ell(g, cx + 86 * u, ty + 4 * u, 14 * u, 13 * u, C.plum); ell(g, cx + 82 * u, ty, 4 * u, 3 * u, 'rgba(255,255,255,.35)');
    } else if (o.kind === 'flowers') {
      var pet = [C.petalA, C.petalB, C.petalC, C.petalD], vy = ty + 6 * u;
      ell(g, cx + 6 * u, vy + 4 * u, 44 * u, 7 * u, 'rgba(30,20,20,.3)');
      for (i = 0; i < 7; i++) {
        var droop = i === 1 || i === 5, ex = cx + (i - 3) * 22 * u + (r() - 0.5) * 10 * u, ey = droop ? vy - 70 * u : vy - (118 + r() * 46) * u;
        g.strokeStyle = C.stem; g.lineWidth = 2.6 * u; g.beginPath(); g.moveTo(cx + (i - 3) * 3 * u, vy - 58 * u); g.quadraticCurveTo(cx + (i - 3) * 14 * u, vy - (droop ? 128 : 100) * u, ex, ey); g.stroke();
        var pc = pet[i % 4], pn = 6, pr = (11 + r() * 5) * u;
        for (a = 0; a < pn; a++) ell(g, ex + Math.cos(a / pn * TAU) * pr * 0.7, ey + Math.sin(a / pn * TAU) * pr * 0.7, pr * 0.56, pr * 0.36, pc, a / pn * TAU);
        ell(g, ex, ey, pr * 0.34, pr * 0.34, '#8a5a2a');
      }
      for (i = 0; i < 5; i++) ell(g, cx + (r() - 0.3) * 120 * u, ty + (8 + r() * 26) * u, 6 * u, 3 * u, pet[i % 4], r() * PI);
      g.fillStyle = C.vase; g.beginPath(); g.moveTo(cx - 12 * u, vy - 62 * u); g.bezierCurveTo(cx - 44 * u, vy - 40 * u, cx - 36 * u, vy, cx - 18 * u, vy); g.lineTo(cx + 18 * u, vy); g.bezierCurveTo(cx + 36 * u, vy, cx + 44 * u, vy - 40 * u, cx + 12 * u, vy - 62 * u); g.closePath(); g.fill();
      ell(g, cx - 14 * u, vy - 34 * u, 5 * u, 14 * u, 'rgba(255,255,255,.3)', 0.2); ell(g, cx, vy - 62 * u, 13 * u, 3.4 * u, '#3a6078');
    } else {                               // a late breakfast: cup, slice of cake, spoon
      ell(g, cx - 34 * u, ty + 18 * u, 62 * u, 10 * u, 'rgba(30,20,20,.25)'); ell(g, cx - 36 * u, ty + 12 * u, 58 * u, 9 * u, '#efe9dc');
      poly(g, [[cx - 78 * u, ty + 6 * u], [cx - 4 * u, ty + 6 * u], [cx - 4 * u, ty - 40 * u]], '#e9c98a'); poly(g, [[cx - 78 * u, ty + 6 * u], [cx - 4 * u, ty - 40 * u], [cx - 4 * u, ty - 48 * u], [cx - 80 * u, ty - 2 * u]], '#f6efe2');
      line(g, [[cx - 62 * u, ty - 4 * u], [cx - 4 * u, ty - 18 * u]], '#c8553f', 3 * u); ell(g, cx - 12 * u, ty - 52 * u, 6 * u, 6 * u, '#c8553f');
      x = cx + 62 * u; ell(g, x, ty + 16 * u, 40 * u, 7 * u, 'rgba(30,20,20,.25)'); ell(g, x, ty + 10 * u, 38 * u, 7 * u, '#efe9dc');
      g.strokeStyle = '#e4dccb'; g.lineWidth = 5 * u; g.beginPath(); g.arc(x + 24 * u, ty - 12 * u, 11 * u, -PI / 2, PI / 2); g.stroke();
      g.fillStyle = '#f4efe4'; g.fillRect(x - 24 * u, ty - 30 * u, 48 * u, 34 * u); ell(g, x, ty + 4 * u, 24 * u, 6 * u, '#f4efe4'); ell(g, x, ty - 30 * u, 24 * u, 6 * u, '#fbf8f0'); ell(g, x, ty - 30 * u, 20 * u, 4.4 * u, '#6a4630');
      for (i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(x + (i - 1) * 10 * u, ty - 40 * u); g.bezierCurveTo(x + (i - 1) * 10 * u - 8 * u, ty - 58 * u, x + (i - 1) * 10 * u + 8 * u, ty - 70 * u, x + (i - 1) * 10 * u, ty - 88 * u); g.stroke(); }
    }
    daub(g, w, h, r, 60, 0.05);
  };
  // a sitter from the museum's own people: a big round body, a smaller round head sunk into it, no neck
  PAINT.portrait = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, cx = w / 2, R = w * 0.46, by = h + R * 0.22, hr = R * 0.5, hy = by - R - hr * 0.42, i, a, ex = hr * 0.34, ink = C.ink;
    g.fillStyle = lg(g, 0, 0, w, h, o.bg || ['#2e2a33', '#4a3d38']); g.fillRect(0, 0, w, h);
    g.fillStyle = rgr(g, cx, hy, hr * 0.5, hr * 3, ['rgba(255,230,190,.22)', 'rgba(255,230,190,0)']); g.fillRect(0, 0, w, h);
    if (o.drape) { g.fillStyle = o.drape; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.36, 0); g.quadraticCurveTo(w * 0.2, h * 0.2, w * 0.06, h * 0.5); g.lineTo(0, h * 0.56); g.closePath(); g.fill(); line(g, [[w * 0.3, 0], [w * 0.1, h * 0.3]], 'rgba(0,0,0,.18)', 4 * u); }
    ell(g, cx, by, R, R * 0.98, o.coat);
    g.save(); g.beginPath(); g.ellipse(cx, by, R, R * 0.98, 0, 0, TAU); g.clip(); ell(g, cx + R * 0.5, by + R * 0.2, R * 0.9, R, 'rgba(20,10,30,.2)'); g.restore();
    if (o.extra === 'sash') { g.save(); g.beginPath(); g.ellipse(cx, by, R, R * 0.98, 0, 0, TAU); g.clip(); line(g, [[cx - R * 0.8, by - R * 0.8], [cx + R * 0.6, by + R * 0.4]], o.trim || C.gold, hr * 0.34); g.restore(); }
    for (i = 0; i < 3; i++) ell(g, cx, hy + hr * (1.5 + i * 0.42), hr * 0.07, hr * 0.07, o.trim || C.gold);
    if (o.collar === 'ruff') for (i = 0; i < 9; i++) ell(g, cx + (i - 4) * hr * 0.25, hy + hr * (0.92 - Math.abs(i - 4) * 0.035), hr * 0.17, hr * 0.2, i % 2 ? '#e4ddd0' : '#f6f2e8');
    else if (o.collar === 'lapel') { poly(g, [[cx - hr * 0.7, hy + hr * 0.8], [cx, hy + hr * 1.5], [cx + hr * 0.7, hy + hr * 0.8], [cx, hy + hr * 1.05]], '#f2ede2'); }
    else if (o.collar === 'high') { ell(g, cx, hy + hr * 0.92, hr * 0.82, hr * 0.22, o.trim || C.gold); }
    ell(g, cx, hy, hr, hr * 0.97, o.skin);
    g.save(); g.beginPath(); g.ellipse(cx, hy, hr, hr * 0.97, 0, 0, TAU); g.clip(); ell(g, cx + hr * 0.62, hy + hr * 0.2, hr * 0.8, hr, 'rgba(60,20,40,.16)'); g.restore();
    var puff = o.mouth === 'held' ? 1.7 : 1;
    ell(g, cx - hr * 0.56, hy + hr * 0.3, hr * 0.2 * puff, hr * 0.15 * puff, 'rgba(214,106,98,.4)'); ell(g, cx + hr * 0.56, hy + hr * 0.3, hr * 0.2 * puff, hr * 0.15 * puff, 'rgba(214,106,98,.4)');
    ell(g, cx - ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink); ell(g, cx + ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink);
    ell(g, cx - ex - hr * 0.025, hy - hr * 0.05, hr * 0.028, hr * 0.028, '#fff'); ell(g, cx + ex - hr * 0.025, hy - hr * 0.05, hr * 0.028, hr * 0.028, '#fff');
    a = o.brow === 'up' ? -0.28 : o.brow === 'down' ? 0.3 : 0;
    line(g, [[cx - ex - hr * 0.14, hy - hr * (0.24 - a * 0.3)], [cx - ex + hr * 0.14, hy - hr * (0.24 + a * 0.3)]], ink, hr * 0.05); line(g, [[cx + ex - hr * 0.14, hy - hr * (0.24 + a * 0.3)], [cx + ex + hr * 0.14, hy - hr * (0.24 - a * 0.3)]], ink, hr * 0.05);
    ell(g, cx, hy + hr * 0.16, hr * 0.1, hr * 0.075, 'rgba(90,40,40,.3)');
    g.strokeStyle = ink; g.lineWidth = hr * 0.05; g.lineCap = 'round'; g.beginPath();
    if (o.mouth === 'smile') g.arc(cx, hy + hr * 0.3, hr * 0.22, PI * 0.15, PI * 0.85);
    else if (o.mouth === 'frown') g.arc(cx, hy + hr * 0.62, hr * 0.2, PI * 1.2, PI * 1.8);
    else if (o.mouth === 'held') { g.moveTo(cx - hr * 0.07, hy + hr * 0.44); g.lineTo(cx + hr * 0.07, hy + hr * 0.44); }
    else if (o.mouth === 'queasy') { g.moveTo(cx - hr * 0.2, hy + hr * 0.46); g.quadraticCurveTo(cx - hr * 0.1, hy + hr * 0.38, cx, hy + hr * 0.46); g.quadraticCurveTo(cx + hr * 0.1, hy + hr * 0.54, cx + hr * 0.2, hy + hr * 0.46); }
    else { g.moveTo(cx - hr * 0.16, hy + hr * 0.44); g.lineTo(cx + hr * 0.16, hy + hr * 0.44); }
    g.stroke();
    if (o.extra === 'moustache') { g.strokeStyle = o.hairCol || ink; g.lineWidth = hr * 0.09; g.beginPath(); g.moveTo(cx, hy + hr * 0.3); g.quadraticCurveTo(cx - hr * 0.25, hy + hr * 0.42, cx - hr * 0.44, hy + hr * 0.24); g.moveTo(cx, hy + hr * 0.3); g.quadraticCurveTo(cx + hr * 0.25, hy + hr * 0.42, cx + hr * 0.44, hy + hr * 0.24); g.stroke(); }
    var hc = o.hairCol || '#3a2a22';
    if (o.hair) { g.save(); g.beginPath(); g.rect(0, 0, w, hy - hr * (o.hair === 'wig' ? -0.1 : 0.34)); g.clip(); ell(g, cx, hy, hr * 1.04, hr * 1.02, hc); g.restore(); }
    if (o.hair === 'bun') ell(g, cx, hy - hr * 1.1, hr * 0.34, hr * 0.3, hc);
    if (o.hair === 'side') { ell(g, cx - hr * 0.98, hy + hr * 0.05, hr * 0.26, hr * 0.44, hc); ell(g, cx + hr * 0.98, hy + hr * 0.05, hr * 0.26, hr * 0.44, hc); }
    if (o.hair === 'wig') { ell(g, cx, hy, hr * 0.8, hr * 0.78, o.skin); for (i = 0; i < 4; i++) { ell(g, cx - hr * 1.02, hy - hr * 0.3 + i * hr * 0.34, hr * 0.24, hr * 0.2, hc); ell(g, cx + hr * 1.02, hy - hr * 0.3 + i * hr * 0.34, hr * 0.24, hr * 0.2, hc); }
      ell(g, cx - ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink); ell(g, cx + ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink); line(g, [[cx - hr * 0.14, hy + hr * 0.44], [cx + hr * 0.14, hy + hr * 0.44]], ink, hr * 0.05); ell(g, cx, hy + hr * 0.16, hr * 0.1, hr * 0.075, 'rgba(90,40,40,.3)'); }
    if (o.hat === 'top') { g.fillStyle = '#1e1a20'; g.fillRect(cx - hr * 0.56, hy - hr * 1.86, hr * 1.12, hr * 1.1); ell(g, cx, hy - hr * 0.78, hr * 0.98, hr * 0.16, '#1e1a20'); g.fillStyle = o.trim || C.gold; g.fillRect(cx - hr * 0.56, hy - hr * 1.02, hr * 1.12, hr * 0.14); }
    if (o.hat === 'bicorne') { g.fillStyle = '#1f2440'; g.beginPath(); g.moveTo(cx - hr * 1.5, hy - hr * 0.62); g.quadraticCurveTo(cx, hy - hr * 2.3, cx + hr * 1.5, hy - hr * 0.62); g.quadraticCurveTo(cx, hy - hr * 1.02, cx - hr * 1.5, hy - hr * 0.62); g.fill(); ell(g, cx, hy - hr * 1.2, hr * 0.13, hr * 0.13, o.trim || C.gold); }
    if (o.hat === 'crown') { poly(g, [[cx - hr * 0.6, hy - hr * 0.74], [cx - hr * 0.7, hy - hr * 1.4], [cx - hr * 0.35, hy - hr * 1.08], [cx, hy - hr * 1.56], [cx + hr * 0.35, hy - hr * 1.08], [cx + hr * 0.7, hy - hr * 1.4], [cx + hr * 0.6, hy - hr * 0.74]], C.goldLight); ell(g, cx, hy - hr * 0.9, hr * 0.1, hr * 0.1, '#4f7f9a'); ell(g, cx - hr * 0.36, hy - hr * 0.86, hr * 0.07, hr * 0.07, C.coral); ell(g, cx + hr * 0.36, hy - hr * 0.86, hr * 0.07, hr * 0.07, C.coral); }
    if (o.hat === 'bonnet') { g.fillStyle = '#efe8da'; g.beginPath(); g.ellipse(cx, hy - hr * 0.2, hr * 1.16, hr * 1.1, 0, PI, TAU); g.fill(); ell(g, cx, hy, hr * 0.84, hr * 0.8, o.skin); ell(g, cx - ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink); ell(g, cx + ex, hy - hr * 0.02, hr * 0.085, hr * 0.095, ink); ell(g, cx, hy + hr * 0.16, hr * 0.1, hr * 0.075, 'rgba(90,40,40,.3)'); g.strokeStyle = ink; g.lineWidth = hr * 0.05; g.beginPath(); g.arc(cx, hy + hr * 0.3, hr * 0.2, PI * 0.15, PI * 0.85); g.stroke(); ell(g, cx - hr * 0.5, hy + hr * 0.3, hr * 0.17, hr * 0.13, 'rgba(214,106,98,.4)'); ell(g, cx + hr * 0.5, hy + hr * 0.3, hr * 0.17, hr * 0.13, 'rgba(214,106,98,.4)'); }
    if (o.hat === 'beret') ell(g, cx + hr * 0.14, hy - hr * 0.86, hr * 0.92, hr * 0.34, o.trim || C.coral, -0.14);
    if (o.extra === 'monocle') { g.strokeStyle = C.goldLight; g.lineWidth = hr * 0.045; g.beginPath(); g.arc(cx + ex, hy - hr * 0.02, hr * 0.2, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(cx + ex + hr * 0.14, hy + hr * 0.14); g.quadraticCurveTo(cx + hr * 0.9, hy + hr * 0.8, cx + hr * 0.5, hy + hr * 1.3); g.stroke(); }
    if (o.extra === 'medals') for (i = 0; i < 3; i++) { g.fillStyle = [C.cobalt, C.coral, C.teal][i]; g.fillRect(cx - R * 0.62 + i * hr * 0.3, hy + hr * 1.5, hr * 0.18, hr * 0.26); ell(g, cx - R * 0.62 + i * hr * 0.3 + hr * 0.09, hy + hr * 1.86, hr * 0.13, hr * 0.13, C.goldLight); }
    if (o.extra === 'pearls') for (i = 0; i < 9; i++) { a = PI * (0.12 + i * 0.095); ell(g, cx + Math.cos(a) * hr * 0.9, hy + hr * 0.7 + Math.sin(a) * hr * 0.6, hr * 0.075, hr * 0.075, '#f6f2e8'); }
    if (o.extra === 'cutlery') { line(g, [[cx - R * 0.7, h], [cx - R * 0.7, h - hr * 1.1]], '#d9d6cc', hr * 0.07); for (i = -1; i <= 1; i++) line(g, [[cx - R * 0.7 + i * hr * 0.1, h - hr * 1.1], [cx - R * 0.7 + i * hr * 0.1, h - hr * 1.45]], '#d9d6cc', hr * 0.05); line(g, [[cx + R * 0.7, h], [cx + R * 0.7, h - hr * 1.1]], '#d9d6cc', hr * 0.07); ell(g, cx + R * 0.7, h - hr * 1.3, hr * 0.09, hr * 0.26, '#d9d6cc'); }
    if (o.extra === 'book') { g.save(); g.translate(cx, h - hr * 0.5); g.rotate(-0.08); g.fillStyle = '#7a3f3a'; g.fillRect(-hr * 0.9, -hr * 0.5, hr * 1.8, hr); g.fillStyle = '#efe6d2'; g.fillRect(-hr * 0.82, -hr * 0.44, hr * 1.64, hr * 0.84); g.fillStyle = 'rgba(40,30,30,.3)'; g.fillRect(-hr * 0.02, -hr * 0.44, hr * 0.04, hr * 0.84); for (i = 0; i < 4; i++) { g.fillRect(-hr * 0.7, -hr * 0.3 + i * hr * 0.17, hr * 0.56, hr * 0.03); g.fillRect(hr * 0.14, -hr * 0.3 + i * hr * 0.17, hr * 0.56, hr * 0.03); } g.restore(); }
    if (o.oval) {
      g.fillStyle = lg(g, 0, 0, w, h, [C.goldLight, C.gold, C.goldDark]); g.beginPath(); g.rect(0, 0, w, h); g.ellipse(cx, h / 2, w * 0.47, h * 0.475, 0, 0, TAU); g.fill('evenodd');
      g.strokeStyle = C.goldDark; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(cx, h / 2, w * 0.47, h * 0.475, 0, 0, TAU); g.stroke();
    }
    daub(g, w, h, r, 40, 0.045);
  };
  PAINT.abstract = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, j, x, y, set = o.cols || [C.teal, C.mustard, C.coral, C.cobalt, C.blush];
    g.fillStyle = o.ground || C.cream; g.fillRect(0, 0, w, h);
    if (o.kind === 'arcs') {
      x = w * 0.42; y = h * 0.6;
      for (i = 6; i >= 1; i--) ell(g, x, y, i * 26 * u, i * 26 * u, set[i % set.length]);
      ell(g, w * 0.8, h * 0.2, 22 * u, 22 * u, C.ink); g.fillStyle = C.ink; g.fillRect(w * 0.06, h * 0.86, w * 0.4, 5 * u);
    } else if (o.kind === 'stripes') {
      for (i = 0; i < 9; i++) { g.save(); g.translate(w / 2, h * (0.08 + i * 0.105)); g.rotate((r() - 0.5) * 0.09); g.fillStyle = set[i % set.length]; g.fillRect(-w * 0.44, -8 * u, w * 0.88, (10 + r() * 8) * u); g.restore(); }
    } else if (o.kind === 'blocks') {
      for (i = 0; i < 7; i++) { g.save(); g.translate(w * (0.16 + r() * 0.68), h * (0.16 + r() * 0.68)); g.rotate((r() - 0.5) * 0.5); rrect(g, -(22 + r() * 30) * u, -(16 + r() * 26) * u, (50 + r() * 60) * u, (36 + r() * 50) * u, 6 * u, set[i % set.length]); g.restore(); }
      ell(g, w * 0.7, h * 0.3, 15 * u, 15 * u, C.ink);
    } else if (o.kind === 'dots') {
      var nx = 13, ny = 7, sx = w / (nx + 1), sy = h / (ny + 1), odd = Math.floor(r() * 91);
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) ell(g, sx * (i + 1), sy * (j + 1), Math.min(sx, sy) * 0.3, Math.min(sx, sy) * 0.3, j * nx + i === odd ? C.coral : C.cobalt);
    } else if (o.kind === 'blobs') {
      for (i = 0; i < 3; i++) {
        x = w * (0.28 + i * 0.22); y = h * (0.42 + (i % 2) * 0.16); var rr = h * (0.3 + r() * 0.08), n = 9, p = [];
        for (j = 0; j < n; j++) { var a = j / n * TAU, q = rr * (0.74 + r() * 0.4); p.push([x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q]); }
        g.globalAlpha = 0.9; g.fillStyle = set[i % set.length]; g.beginPath(); g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2);
        for (j = 0; j < n; j++) { var q1 = p[j], q2 = p[(j + 1) % n]; g.quadraticCurveTo(q1[0], q1[1], (q1[0] + q2[0]) / 2, (q1[1] + q2[1]) / 2); }
        g.fill(); g.globalAlpha = 1;
      }
      line(g, [[w * 0.12, h * 0.84], [w * 0.5, h * 0.78], [w * 0.88, h * 0.86]], C.ink, 3 * u);
    } else if (o.kind === 'quarters') {    // a grid of quarter circles, turned any way
      var n4 = 4, cw = w / n4, ch = h / n4;
      for (j = 0; j < n4; j++) for (i = 0; i < n4; i++) {
        g.fillStyle = (i + j) % 2 ? C.paper || '#f4eedd' : '#e6dcc6'; g.fillRect(i * cw, j * ch, cw + 1, ch + 1); var t4 = Math.floor(r() * 4), qx4 = (i + (t4 & 1)) * cw, qy4 = (j + (t4 >> 1)) * ch;
        g.save(); g.beginPath(); g.rect(i * cw, j * ch, cw, ch); g.clip(); ell(g, qx4, qy4, cw * 0.94, ch * 0.94, set[Math.floor(r() * set.length)]); if (r() > 0.4) ell(g, qx4, qy4, cw * 0.45, ch * 0.45, r() > 0.5 ? C.ink : '#f4eedd'); g.restore();
      }
    } else if (o.kind === 'dashes') {      // hundreds of short strokes that lean where an unseen hill would be
      for (j = 0; j < 17; j++) for (i = 0; i < 24; i++) { x = (i + 0.5 + (j % 2) * 0.4) / 24.4 * w; y = (j + 0.5) / 17 * h; var lean = Math.sin(i * 0.36) * 0.8 + Math.cos(j * 0.42 + 1) * 0.7, dl = Math.min(w / 24, h / 17) * 0.36; line(g, [[x - Math.cos(lean) * dl, y - Math.sin(lean) * dl], [x + Math.cos(lean) * dl, y + Math.sin(lean) * dl]], i === 17 && j === 5 ? C.coral : j > 11 ? C.teal : '#e9dfc8', 5 * u); }
    } else if (o.kind === 'bars') {        // upright stripes of every width
      x = 0; i = 0; while (x < w) { var bw = (5 + r() * r() * 46) * u; g.fillStyle = i === 13 ? C.coral : i % 2 ? '#efe9dc' : r() < 0.22 ? C.mustard : C.ink; g.fillRect(x, 0, bw + 1, h); x += bw; i++; }
      g.fillStyle = '#efe9dc'; g.fillRect(0, h * 0.93, w, h * 0.07);
    } else if (o.kind === 'gem') {
      g.fillStyle = lg(g, 0, 0, w, h, ['#1d2140', '#34264a']); g.fillRect(0, 0, w, h);
      var cx = w / 2, cy = h * 0.52, R = Math.min(w, h) * 0.36, top = [], f = ['#bfe6ee', '#8fd0e0', '#e9f7fa', '#6fb6cc', '#a8dce8', '#d6f0f4', '#7fc4d6', '#c9ecf2'];
      for (i = 0; i < 8; i++) top.push([cx + Math.cos(i / 8 * TAU + PI / 8) * R, cy - R * 0.2 + Math.sin(i / 8 * TAU + PI / 8) * R * 0.42]);
      for (i = 0; i < 8; i++) { poly(g, [top[i], top[(i + 1) % 8], [cx, cy + R * 1.05]], f[(i + 3) % 8]); poly(g, [top[i], top[(i + 1) % 8], [cx, cy - R * 0.2]], f[i]); }
      for (i = 0; i < 6; i++) { x = cx + (r() - 0.5) * R * 2.6; y = cy + (r() - 0.5) * R * 2.4; line(g, [[x - 5 * u, y], [x + 5 * u, y]], 'rgba(255,255,255,.8)', 1.4 * u); line(g, [[x, y - 5 * u], [x, y + 5 * u]], 'rgba(255,255,255,.8)', 1.4 * u); }
    } else {                               // 'blank': a white canvas somebody has touched
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
      x = w * 0.62; y = h * 0.3; ell(g, x, y, 15 * u, 9 * u, C.teal, -0.3); line(g, [[x + 3 * u, y + 4 * u], [x + 4 * u, y + 110 * u]], C.teal, 4 * u); ell(g, x + 4 * u, y + 112 * u, 4 * u, 6 * u, C.teal);
      line(g, [[x - 8 * u, y + 4 * u], [x - 8 * u, y + 44 * u]], C.teal, 3 * u);
    }
    daub(g, w, h, r, 30, 0.035);
  };
  // pot-painters' frieze: the museum's round people in a row, dark on fired clay
  PAINT.frieze = function (g, w, h, r, o) {
    var bh = h * 0.13, i, k, n = Math.max(3, Math.round(w / (h * 0.5))), sp = w / n, fy = h * 0.6, s = h * 0.16, x;
    g.fillStyle = lg(g, 0, 0, 0, h, [C.terraLight, C.terra]); g.fillRect(0, 0, w, h); daub(g, w, h, r, 60, 0.07);
    for (k = 0; k < 2; k++) { var y0 = k ? h - bh : 0; g.fillStyle = C.black; g.fillRect(0, y0, w, bh); for (i = 0; i < w / (bh * 0.9) + 1; i++) poly(g, [[i * bh * 0.9, y0 + bh * 0.82], [i * bh * 0.9 + bh * 0.45, y0 + bh * 0.18], [i * bh * 0.9 + bh * 0.9, y0 + bh * 0.82]], C.terra); }
    for (i = 0; i < n; i++) {
      x = sp * (i + 0.5);
      g.fillStyle = C.black; g.fillRect(x - s * 0.5, fy + s * 0.7, s * 0.26, s * 0.62); g.fillRect(x + s * 0.12, fy + s * 0.7, s * 0.26, s * 0.62); g.fillRect(x - s * 0.5, fy + s * 1.22, s * 0.5, s * 0.14); g.fillRect(x + s * 0.12, fy + s * 1.22, s * 0.5, s * 0.14);
      ell(g, x, fy, s * 0.95, s, C.black); ell(g, x + s * 0.1, fy - s * 1.2, s * 0.52, s * 0.5, C.black);
      ell(g, x + s * 0.3, fy - s * 1.26, s * 0.07, s * 0.07, C.terraLight); line(g, [[x - s * 0.8, fy + s * 0.1], [x + s * 0.8, fy + s * 0.1]], C.terra, s * 0.07);
      line(g, [[x + s * 0.5, fy - s * 0.4], [x + s * 1.2, fy - s * 0.8]], C.black, s * 0.2);
      if (i % 3 === 0) { ell(g, x + s * 1.3, fy - s * 0.98, s * 0.5, s * 0.1, C.black); ell(g, x + s * 1.3, fy - s * 1.14, s * 0.2, s * 0.14, C.black); }
      else if (i % 3 === 1) { g.fillStyle = C.black; g.beginPath(); g.ellipse(x + s * 1.28, fy - s * 1.05, s * 0.24, s * 0.34, 0, 0, TAU); g.fill(); g.fillRect(x + s * 1.2, fy - s * 1.56, s * 0.16, s * 0.24); }
      else for (k = 0; k < 6; k++) ell(g, x + s * (1.2 + (k % 3) * 0.14 - (k > 2 ? -0.07 : 0)), fy - s * (0.96 - (k > 2 ? 0.16 : 0)), s * 0.09, s * 0.09, C.black);
    }
    for (i = 0; i < 4; i++) { var px = r() * w, py = r() * h, pts = [[px, py]]; for (k = 0; k < 5; k++) { px += (r() - 0.3) * h * 0.14; py += (r() - 0.5) * h * 0.2; pts.push([px, py]); } line(g, pts, 'rgba(236,200,160,.75)', h * 0.008); }
    if (o.fragment) { poly(g, [[0, 0], [w * 0.2, 0], [w * 0.12, h * 0.3], [0, h * 0.5]], C.plaster); poly(g, [[w, h], [w * 0.7, h], [w * 0.8, h * 0.66], [w, h * 0.4]], C.plaster); poly(g, [[w, 0], [w * 0.86, 0], [w, h * 0.16]], C.plaster); }
  };
  PAINT.mosaic = function (g, w, h, r, o) {
    var n = 26, s = w / n, i, j, x, y, c, d, t;
    g.fillStyle = '#a89c86'; g.fillRect(0, 0, w, h);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      x = (i + 0.5) / n - 0.5; y = (j + 0.5) / n - 0.5;
      if (i < 2 || j < 2 || i >= n - 2 || j >= n - 2) c = (i + j) % 2 ? '#2f4a5a' : '#e9dfc6';
      else {
        c = Math.sin(y * 40 + Math.sin(x * 14) * 1.6) > 0.72 ? '#7fb0c0' : '#bcd6d2';
        d = Math.pow((x + 0.04) / 0.27, 2) + Math.pow(y / 0.15, 2);
        if (d < 1) c = Math.cos((x + 0.04) * 50) > 0.3 ? '#e08a3a' : '#f0b060';
        t = x - 0.2; if (t > 0 && t < 0.17 && Math.abs(y) < t * 1.15) c = '#d9742c';
        if (Math.pow(x + 0.2, 2) + Math.pow(y + 0.03, 2) < 0.0009) c = C.ink;
        if (d < 1 && Math.abs(y - 0.02 - x * 0.1) < 0.012 && x > -0.12 && x < 0.1) c = '#c9662a';
        if (Math.pow(x + 0.3, 2) + Math.pow(y + 0.24, 2) < 0.0016 || Math.pow(x + 0.36, 2) + Math.pow(y + 0.33, 2) < 0.0009) c = '#f4f1e6';
      }
      g.fillStyle = c; g.globalAlpha = 0.82 + r() * 0.18; g.fillRect(i * s + s * 0.07, j * s + s * 0.07, s * 0.86, s * 0.86);
    }
    g.globalAlpha = 1;
  };
  PAINT.map = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, a, q, p = [], cx = w * 0.46, cy = h * 0.5, n = 22, x, y;
    g.fillStyle = rgr(g, w / 2, h / 2, h * 0.2, w * 0.7, [C.parchment, C.parchDark]); g.fillRect(0, 0, w, h);
    for (i = 0; i < 9; i++) { y = h * (0.12 + r() * 0.8); x = r() * w; g.strokeStyle = 'rgba(80,110,130,.35)'; g.lineWidth = 1.3 * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8 * u, y - 5 * u, x + 16 * u, y); g.quadraticCurveTo(x + 24 * u, y + 5 * u, x + 32 * u, y); g.stroke(); }
    for (i = 0; i < n; i++) { a = i / n * TAU; q = 0.62 + r() * 0.5; p.push([cx + Math.cos(a) * w * 0.3 * q, cy + Math.sin(a) * h * 0.32 * q]); }
    g.fillStyle = '#d9c086'; g.strokeStyle = C.sepia; g.lineWidth = 2.2 * u; g.beginPath(); p.forEach(function (v, k) { if (k) g.lineTo(v[0], v[1]); else g.moveTo(v[0], v[1]); }); g.closePath(); g.fill(); g.stroke();
    for (i = 0; i < 6; i++) { x = cx + (r() - 0.5) * w * 0.26; y = cy + (r() - 0.5) * h * 0.26; line(g, [[x - 7 * u, y + 6 * u], [x, y - 6 * u], [x + 7 * u, y + 6 * u]], C.sepia, 1.8 * u); }
    g.setLineDash([7 * u, 6 * u]); g.strokeStyle = '#8a3a2a'; g.lineWidth = 2.4 * u; g.beginPath(); g.moveTo(w * 0.1, h * 0.82); g.bezierCurveTo(w * 0.3, h * 0.9, w * 0.3, h * 0.5, cx, cy + h * 0.06); g.bezierCurveTo(cx + w * 0.1, cy - h * 0.1, cx + w * 0.02, cy - h * 0.2, cx + w * 0.12, cy - h * 0.16); g.stroke(); g.setLineDash([]);
    x = cx + w * 0.12; y = cy - h * 0.16; line(g, [[x - 6 * u, y - 6 * u], [x + 6 * u, y + 6 * u]], '#8a3a2a', 3 * u); line(g, [[x - 6 * u, y + 6 * u], [x + 6 * u, y - 6 * u]], '#8a3a2a', 3 * u);
    x = w * 0.86; y = h * 0.22; for (i = 0; i < 4; i++) { a = i * PI / 2; poly(g, [[x + Math.cos(a) * 22 * u, y + Math.sin(a) * 22 * u], [x + Math.cos(a + 1.2) * 5 * u, y + Math.sin(a + 1.2) * 5 * u], [x + Math.cos(a - 1.2) * 5 * u, y + Math.sin(a - 1.2) * 5 * u]], i % 2 ? C.sepia : '#8a3a2a'); }
    x = w * 0.8; y = h * 0.78; for (i = 0; i < 3; i++) { g.strokeStyle = C.sepia; g.lineWidth = 3 * u; g.beginPath(); g.arc(x + i * 15 * u, y, 7 * u, PI, TAU); g.stroke(); }
    ell(g, x - 12 * u, y - 5 * u, 5 * u, 4 * u, C.sepia);
    g.strokeStyle = C.sepia; g.lineWidth = 2 * u; g.strokeRect(6 * u, 6 * u, w - 12 * u, h - 12 * u); g.lineWidth = 1 * u; g.strokeRect(10 * u, 10 * u, w - 20 * u, h - 20 * u);
    g.fillStyle = 'rgba(255,250,230,.16)'; g.fillRect(w * 0.33, 0, 2 * u, h); g.fillRect(w * 0.66, 0, 2 * u, h); g.fillRect(0, h * 0.5, w, 2 * u);
  };
  PAINT.tapestry = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, b = 20 * u, i, x, y, cx = w / 2, leaf = [C.goldLight, '#d98a4a', '#e9dfc6'];
    g.fillStyle = '#3b5648'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a3340'; g.fillRect(0, 0, w, b); g.fillRect(0, h - b, w, b); g.fillRect(0, 0, b, h); g.fillRect(w - b, 0, b, h);
    for (i = 0; i < w / (b * 1.2); i++) { x = b * 0.9 + i * b * 1.2; poly(g, [[x, b * 0.15], [x + b * 0.4, b * 0.5], [x, b * 0.85], [x - b * 0.4, b * 0.5]], C.goldLight); poly(g, [[x, h - b * 0.85], [x + b * 0.4, h - b * 0.5], [x, h - b * 0.15], [x - b * 0.4, h - b * 0.5]], C.goldLight); }
    for (i = 0; i < h / (b * 1.2); i++) { y = b * 0.9 + i * b * 1.2; ell(g, b * 0.5, y, b * 0.2, b * 0.2, C.goldLight); ell(g, w - b * 0.5, y, b * 0.2, b * 0.2, C.goldLight); }
    g.fillStyle = '#6b4a30'; g.fillRect(cx - 7 * u, h * 0.42, 14 * u, h * 0.42);
    for (i = 0; i < 11; i++) { var a = i / 11 * TAU; ell(g, cx + Math.cos(a) * h * 0.2 * (i % 2 ? 1 : 0.55), h * 0.36 + Math.sin(a) * h * 0.17 * (i % 2 ? 1 : 0.55), 15 * u, 15 * u, leaf[i % 3]); }
    [[-1, 0.3], [1, 0.36]].forEach(function (s) { x = cx + s[0] * w * 0.3; y = h * 0.68; ell(g, x, y, 22 * u, 15 * u, '#e9dfc6'); ell(g, x + s[0] * -17 * u, y - 13 * u, 9 * u, 9 * u, '#e9dfc6'); poly(g, [[x + s[0] * -25 * u, y - 15 * u], [x + s[0] * -36 * u, y - 12 * u], [x + s[0] * -25 * u, y - 9 * u]], '#d98a4a'); ell(g, x + s[0] * -19 * u, y - 15 * u, 1.8 * u, 1.8 * u, C.ink); line(g, [[x, y + 14 * u], [x, y + 26 * u]], '#d98a4a', 2.4 * u); poly(g, [[x + s[0] * 18 * u, y - 4 * u], [x + s[0] * 38 * u, y - 14 * u], [x + s[0] * 36 * u, y + 6 * u]], '#e9dfc6'); });
    for (i = 0; i < 16; i++) { x = b + r() * (w - 2 * b); y = h * 0.8 + r() * (h * 0.2 - b); ell(g, x, y, 4 * u, 4 * u, leaf[i % 3]); }
    g.fillStyle = 'rgba(0,0,0,.09)'; for (x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(255,255,255,.05)'; for (y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  };
  PAINT.menu = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, k, x, y;
    g.fillStyle = C.board; g.fillRect(0, 0, w, h);
    for (i = 0; i < 6; i++) { g.fillStyle = 'rgba(236,232,220,.035)'; g.beginPath(); g.ellipse(r() * w, r() * h, (40 + r() * 60) * u, (16 + r() * 20) * u, r() * PI, 0, TAU); g.fill(); }
    text(g, 'CAF\u00c9', w * 0.36, h * 0.17, 46 * u, SERIF, C.chalk); line(g, [[w * 0.08, h * 0.3], [w * 0.64, h * 0.3]], C.chalk, 2 * u);
    for (i = 0; i < 5; i++) {
      y = h * (0.42 + i * 0.115); var pts = [], l = w * (0.2 + r() * 0.16);
      for (k = 0; k <= 12; k++) pts.push([w * 0.08 + l * k / 12, y + (k % 2 ? -3 : 3) * u * (0.4 + r())]);
      line(g, pts, C.chalk, 2.2 * u);
      for (x = w * 0.1 + l; x < w * 0.5; x += 7 * u) ell(g, x, y + 2 * u, 1.1 * u, 1.1 * u, 'rgba(236,232,220,.7)');
      text(g, (2 + i % 3) + '.' + (i % 2 ? '50' : '00'), w * 0.58, y, 17 * u, SANS, C.chalk);
    }
    x = w * 0.82; y = h * 0.66; g.strokeStyle = C.chalk; g.lineWidth = 3 * u; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - 24 * u, y - 16 * u); g.lineTo(x - 18 * u, y + 20 * u); g.lineTo(x + 18 * u, y + 20 * u); g.lineTo(x + 24 * u, y - 16 * u); g.closePath(); g.stroke();
    g.beginPath(); g.arc(x + 26 * u, y, 10 * u, -PI / 2, PI / 2); g.stroke(); line(g, [[x - 34 * u, y + 27 * u], [x + 34 * u, y + 27 * u]], C.chalk, 3 * u);
    for (i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 12 * u, y - 24 * u); g.bezierCurveTo(x + i * 12 * u - 8 * u, y - 40 * u, x + i * 12 * u + 8 * u, y - 52 * u, x + i * 12 * u, y - 68 * u); g.stroke(); }
  };
  PAINT.banner = function (g, w, h, r, o) {
    var u = w / 256, i, x;
    g.fillStyle = o.ground || C.paper; g.fillRect(0, 0, w, h);
    g.strokeStyle = o.col || C.teal; g.lineWidth = 52 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.22, h * 0.2); g.bezierCurveTo(w * 0.7, h * 0.1, w * 0.3, h * 0.36, w * 0.78, h * 0.3); g.stroke();
    for (i = 0; i < 4; i++) { x = w * (0.3 + i * 0.14); line(g, [[x, h * 0.3], [x, h * (0.4 + r() * 0.12)]], o.col || C.teal, (7 + r() * 5) * u); }
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(w * 0.24, h * 0.17); g.bezierCurveTo(w * 0.62, h * 0.09, w * 0.36, h * 0.3, w * 0.7, h * 0.27); g.stroke();
    text(g, tr('WET PAINT'), w / 2, h * 0.64, (tr('WET PAINT').length > 10 ? 27 : 36) * u, SERIF, C.ink, 'center', w * 0.86);
    g.fillStyle = C.ink; g.fillRect(w * 0.3, h * 0.71, w * 0.4, 2 * u);
    text(g, tr('NEW WORKS'), w / 2, h * 0.765, 15 * u, SANS, C.ink, 'center', w * 0.8);
    ell(g, w / 2, h * 0.9, 17 * u, 17 * u, C.ink); text(g, 'B', w / 2, h * 0.903, 22 * u, SERIF, C.paper);
  };
  PAINT.plan = function (g, w, h, r, o) {
    var pad = w * 0.07, top = h * 0.16, sc = Math.min((w - 2 * pad) / 45.5, (h - top - pad) / 33.5), ox = (w - 45.5 * sc) / 2, oy = top, i, j, k, rm;
    var tint = { teal: '#bcd3cd', rose: '#ecd3cc', sky: '#cfdde4', ochre: '#eedcae', white: '#f1eee6', night: '#b5bbd0', sage: '#d3dcc6', butter: '#f3e7bf', forest: '#bfd0c0', stone: '#e3dccb', plaster: '#eee4d0', grey: '#d8d4ca' };
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    text(g, 'BRINDLE', w / 2, h * 0.085, h * 0.075, SERIF, C.ink); g.fillStyle = C.ink; g.fillRect(w * 0.3, h * 0.13, w * 0.4, h * 0.005);
    MAP.ROOMS.forEach(function (R) { if (R.out) return; g.fillStyle = tint[R.wall] || '#e6ddcc'; g.fillRect(ox + R.r[0] * sc, oy + R.r[1] * sc, (R.r[2] - R.r[0]) * sc, (R.r[3] - R.r[1]) * sc); });
    g.fillStyle = C.ink;
    for (j = 0; j < MAP.D; j++) for (i = 0; i < MAP.W; i++) { k = MAP.kind[j * MAP.W + i]; if (k === 1) g.fillRect(ox + (MAP.x0 + i * MAP.CELL) * sc - 0.3, oy + (MAP.z0 + j * MAP.CELL) * sc - 0.3, MAP.CELL * sc + 0.6, MAP.CELL * sc + 0.6); }
    MAP.ROOMS.forEach(function (R) { if (!R.no) return; ell(g, ox + R.cx * sc, oy + R.cz * sc, h * 0.026, h * 0.026, C.paper); text(g, String(R.no), ox + R.cx * sc, oy + R.cz * sc + h * 0.002, h * 0.034, SANS, C.ink); });
    rm = MAP.room.hall; ell(g, ox + rm.cx * sc, oy + (rm.r[3] - 1.4) * sc, h * 0.018, h * 0.018, C.brass);
  };
  PAINT.plaque = function (g, w, h, r, o) {
    var u = h / 256, i;
    g.fillStyle = lg(g, 0, 0, w, h, [C.brassLight, C.brass, C.brassDark]); g.fillRect(0, 0, w, h);
    g.strokeStyle = C.brassDark; g.lineWidth = 4 * u; g.strokeRect(12 * u, 12 * u, w - 24 * u, h - 24 * u);
    text(g, 'BRINDLE', w / 2, h * 0.27, 50 * u, SERIF, '#4a3410', 'center', w * 0.8); g.fillStyle = '#4a3410'; g.fillRect(w * 0.3, h * 0.42, w * 0.4, 3 * u);
    for (i = 0; i < 4; i++) { var l = w * (0.3 + r() * 0.3); g.fillStyle = 'rgba(74,52,16,.7)'; g.fillRect(w / 2 - l / 2, h * (0.53 + i * 0.1), l, 6 * u); }
    [[16, 16], [w / u - 22, 16], [16, 234], [w / u - 22, 234]].forEach(function (p) { ell(g, p[0] * u + 3 * u, p[1] * u + 3 * u, 4 * u, 4 * u, '#6a4c18'); });
  };
  PAINT.name = function (g, w, h, r, o) {                 // the letters cut into the stone over the front door
    g.fillStyle = lg(g, 0, 0, 0, h, ['#e3dbc8', C.stone]); g.fillRect(0, 0, w, h);
    g.strokeStyle = C.stoneDark; g.lineWidth = h * 0.03; g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    text(g, 'BRINDLE MUSEUM', w / 2 + h * 0.012, h * 0.53, h * 0.44, SERIF, 'rgba(255,255,255,.6)', 'center', w * 0.88); text(g, 'BRINDLE MUSEUM', w / 2, h * 0.52, h * 0.44, SERIF, '#5d554a', 'center', w * 0.88);
  };
  PAINT.poster = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, m = 14 * u, i, kinds = [['land', { time: 'dusk', lake: 1 }], ['abstract', { kind: 'arcs' }], ['sea', {}], ['still', { kind: 'flowers' }]];
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    if (o.kind === 'prints') {
      var cw = (w - 3 * m) / 2, ch = (h - 3 * m) / 2;
      for (i = 0; i < 4; i++) { g.save(); g.translate(m + (i % 2) * (cw + m), m + (i >> 1) * (ch + m)); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); PAINT[kinds[i][0]](g, cw, ch, rng(o.s0 + i * 7), kinds[i][1]); g.restore(); }
    } else {                               // a tote bag with one brush stroke on it
      g.fillStyle = o.ground || C.mustard; g.fillRect(0, 0, w, h);
      g.strokeStyle = C.paper; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(w * 0.36, h * 0.36); g.bezierCurveTo(w * 0.36, h * 0.1, w * 0.64, h * 0.1, w * 0.64, h * 0.36); g.stroke();
      rrect(g, w * 0.22, h * 0.34, w * 0.56, h * 0.52, 6 * u, C.paper);
      g.strokeStyle = C.teal; g.lineWidth = 22 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.34, h * 0.52); g.quadraticCurveTo(w * 0.5, h * 0.44, w * 0.66, h * 0.56); g.stroke(); line(g, [[w * 0.56, h * 0.56], [w * 0.56, h * 0.72]], C.teal, 6 * u);
    }
  };
  PAINT.sign = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, cx = w / 2, cy = h / 2;
    g.fillStyle = o.ground || C.ink; g.fillRect(0, 0, w, h); g.strokeStyle = o.col || C.paper; g.fillStyle = o.col || C.paper; g.lineWidth = 12 * u; g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.icon === 'coat') { g.beginPath(); g.moveTo(cx - 76 * u, cy + 50 * u); g.lineTo(cx, cy - 6 * u); g.lineTo(cx + 76 * u, cy + 50 * u); g.closePath(); g.stroke(); g.beginPath(); g.arc(cx, cy - 34 * u, 20 * u, PI * 0.5, PI * 1.9); g.stroke(); }
    else if (o.icon === 'gift') { g.strokeRect(cx - 60 * u, cy - 20 * u, 120 * u, 84 * u); g.strokeRect(cx - 72 * u, cy - 50 * u, 144 * u, 30 * u); g.beginPath(); g.moveTo(cx, cy - 50 * u); g.lineTo(cx, cy + 64 * u); g.stroke(); g.beginPath(); g.ellipse(cx - 24 * u, cy - 70 * u, 24 * u, 15 * u, 0.4, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(cx + 24 * u, cy - 70 * u, 24 * u, 15 * u, -0.4, 0, TAU); g.stroke(); }
    else if (o.icon === 'book') { g.beginPath(); g.moveTo(cx, cy - 48 * u); g.lineTo(cx, cy + 56 * u); g.moveTo(cx, cy - 48 * u); g.quadraticCurveTo(cx - 44 * u, cy - 70 * u, cx - 84 * u, cy - 50 * u); g.lineTo(cx - 84 * u, cy + 52 * u); g.quadraticCurveTo(cx - 44 * u, cy + 34 * u, cx, cy + 56 * u); g.quadraticCurveTo(cx + 44 * u, cy + 34 * u, cx + 84 * u, cy + 52 * u); g.lineTo(cx + 84 * u, cy - 50 * u); g.quadraticCurveTo(cx + 44 * u, cy - 70 * u, cx, cy - 48 * u); g.stroke(); }
    else if (o.icon === 'key') { g.beginPath(); g.arc(cx - 44 * u, cy, 30 * u, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(cx - 14 * u, cy); g.lineTo(cx + 80 * u, cy); g.moveTo(cx + 50 * u, cy); g.lineTo(cx + 50 * u, cy + 26 * u); g.moveTo(cx + 76 * u, cy); g.lineTo(cx + 76 * u, cy + 20 * u); g.stroke(); }
    else { text(g, 'i', cx, cy + 6 * u, 190 * u, SERIF, o.col || C.paper); }
  };
  PAINT.cctv = function (g, w, h, r, o) {
    var nx = 4, ny = 2, m = h * 0.05, cw = (w - m * (nx + 1)) / nx, ch = (h - m * (ny + 1)) / ny, i, j, k, x, y;
    g.fillStyle = '#15191c'; g.fillRect(0, 0, w, h);
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      x = m + i * (cw + m); y = m + j * (ch + m); k = j * nx + i;
      g.fillStyle = k === 5 ? '#39474a' : C.screen; g.fillRect(x, y, cw, ch);
      if (k === 5) { for (var q = 0; q < 260; q++) { g.fillStyle = 'rgba(220,230,230,' + (0.1 + r() * 0.4) + ')'; g.fillRect(x + r() * cw, y + r() * ch, 2 + r() * 3, 1.4); } }
      else {
        g.fillStyle = '#2f4a48'; poly(g, [[x + cw * 0.1, y + ch * 0.9], [x + cw * 0.3, y + ch * 0.3], [x + cw * 0.7, y + ch * 0.3], [x + cw * 0.9, y + ch * 0.9]], '#2f4a48');
        g.fillStyle = C.screenLit; g.fillRect(x + cw * (0.34 + (k % 3) * 0.08), y + ch * 0.14, cw * 0.14, ch * 0.16); if (k % 2) g.fillRect(x + cw * 0.6, y + ch * 0.12, cw * 0.1, ch * 0.18);
        if (k !== 2 && k !== 7) { var fx = x + cw * (0.3 + r() * 0.4), fy = y + ch * (0.55 + r() * 0.2); ell(g, fx, fy, cw * 0.06, cw * 0.065, '#a9d6cc'); ell(g, fx, fy - cw * 0.075, cw * 0.036, cw * 0.036, '#a9d6cc'); }
      }
      g.fillStyle = 'rgba(0,0,0,.2)'; for (q = 0; q < ch; q += 4) g.fillRect(x, y + q, cw, 1.4);
      ell(g, x + cw - ch * 0.1, y + ch * 0.1, ch * 0.035, ch * 0.035, C.rec);
    }
  };
  PAINT.sketch = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, f, x;
    g.fillStyle = '#f1ece0'; g.fillRect(0, 0, w, h);
    if (o.kind === 'figure') {
      g.strokeStyle = 'rgba(60,50,60,.6)'; g.lineWidth = 1.6 * u; g.beginPath(); g.ellipse(w / 2, h * 0.7, w * 0.3, w * 0.3, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(w / 2, h * 0.34, w * 0.17, w * 0.17, 0, 0, TAU); g.stroke();
      line(g, [[w / 2, h * 0.08], [w / 2, h * 0.96]], 'rgba(60,50,60,.25)', 1 * u); line(g, [[w * 0.14, h * 0.34], [w * 0.86, h * 0.34]], 'rgba(60,50,60,.25)', 1 * u);
      g.save(); g.beginPath(); g.ellipse(w / 2, h * 0.7, w * 0.3, w * 0.3, 0, 0, TAU); g.clip(); g.fillStyle = C.cobalt; g.fillRect(0, h * 0.4, w * 0.56, h); g.restore(); daub(g, w * 0.56, h, r, 14, 0.07);
    } else {
      g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.5, h * 0.5); g.lineTo(w * 0.58, h); g.lineTo(0, h); g.closePath(); g.clip(); PAINT.land(g, w, h, rng(o.s0 || 5), { time: 'day', trees: 'round', field: 1 }); g.restore();
      for (i = 0; i < 3; i++) { f = ridge(r, w, h * (0.5 + i * 0.14), 10 * u); g.strokeStyle = 'rgba(60,50,60,.5)'; g.lineWidth = 1.5 * u; g.beginPath(); for (x = w * 0.52; x <= w; x += 4) { if (x > w * 0.52) g.lineTo(x, f(x)); else g.moveTo(x, f(x)); } g.stroke(); }
      g.strokeStyle = 'rgba(60,50,60,.5)'; g.beginPath(); g.arc(w * 0.8, h * 0.22, 16 * u, 0, TAU); g.stroke();
    }
  };
  PAINT.chart = function (g, w, h, r, o) {
    var cols = [C.apple, C.orange, C.lemon, C.pear, C.leaf, C.teal, C.vase, C.cobalt, C.plum, C.grape, C.blush, C.terra, C.sepia, C.ink, C.white, C.gold, C.coral, C.sage, C.night, C.mustard], nx = 5, ny = 4, m = w * 0.05, cw = (w - m * (nx + 1)) / nx, ch = (h - m * (ny + 1)) / ny, i;
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    for (i = 0; i < 20; i++) { g.fillStyle = cols[i]; g.fillRect(m + (i % nx) * (cw + m), m + Math.floor(i / nx) * (ch + m), cw, ch * 0.76); g.fillStyle = 'rgba(35,29,36,.5)'; g.fillRect(m + (i % nx) * (cw + m), m + Math.floor(i / nx) * (ch + m) + ch * 0.86, cw * (0.4 + r() * 0.5), ch * 0.08); }
  };
  PAINT.notice = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, k, cols = ['#f6f3ea', '#f4e7a8', '#f6f3ea', '#cfe0e4', '#f1cfc6', '#f6f3ea', '#dbe6c8'];
    g.fillStyle = C.cork; g.fillRect(0, 0, w, h); for (i = 0; i < 300; i++) ell(g, r() * w, r() * h, 1.4 * u, 1.4 * u, r() < 0.5 ? 'rgba(90,60,30,.25)' : 'rgba(255,235,200,.2)');
    for (i = 0; i < 7; i++) {
      var pw = (44 + r() * 30) * u, ph = (50 + r() * 26) * u;
      g.save(); g.translate(w * (0.14 + (i % 4) * 0.24 + r() * 0.04), h * (0.28 + (i >> 2) * 0.44 + r() * 0.06)); g.rotate((r() - 0.5) * 0.2);
      g.fillStyle = 'rgba(40,25,10,.25)'; g.fillRect(-pw / 2 + 2 * u, -ph / 2 + 3 * u, pw, ph); g.fillStyle = cols[i]; g.fillRect(-pw / 2, -ph / 2, pw, ph);
      if (i === 2) { g.strokeStyle = 'rgba(35,29,36,.5)'; g.lineWidth = 1 * u; for (k = 1; k < 5; k++) { g.beginPath(); g.moveTo(-pw / 2 + k * pw / 5, -ph / 2 + 6 * u); g.lineTo(-pw / 2 + k * pw / 5, ph / 2 - 4 * u); g.stroke(); g.beginPath(); g.moveTo(-pw / 2 + 4 * u, -ph / 2 + k * ph / 5); g.lineTo(pw / 2 - 4 * u, -ph / 2 + k * ph / 5); g.stroke(); } }
      else for (k = 0; k < 5; k++) { g.fillStyle = 'rgba(35,29,36,' + (k ? 0.4 : 0.8) + ')'; g.fillRect(-pw / 2 + 6 * u, -ph / 2 + (12 + k * 9) * u, (pw - 12 * u) * (k ? 0.5 + r() * 0.5 : 0.7), (k ? 2 : 4) * u); }
      ell(g, 0, -ph / 2 + 5 * u, 3.2 * u, 3.2 * u, [C.teal, C.mustard, C.cobalt][i % 3]); g.restore();
    }
  };
  PAINT.safety = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, b = 22 * u, cx = w / 2, cy = h * 0.54;
    g.fillStyle = C.warn; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.rect(b, b, w - 2 * b, h - 2 * b); g.clip('evenodd'); g.fillStyle = C.ink; for (i = -h; i < w + h; i += 34 * u) poly(g, [[i, 0], [i + 17 * u, 0], [i + 17 * u - h, h], [i - h, h]], C.ink); g.restore();
    poly(g, [[cx, cy - 70 * u], [cx + 72 * u, cy + 56 * u], [cx - 72 * u, cy + 56 * u]], C.ink); poly(g, [[cx, cy - 44 * u], [cx + 50 * u, cy + 44 * u], [cx - 50 * u, cy + 44 * u]], C.warn);
    g.fillStyle = C.ink; g.fillRect(cx - 5 * u, cy - 18 * u, 10 * u, 36 * u); ell(g, cx, cy + 32 * u, 6 * u, 6 * u, C.ink);
  };
  PAINT.keys = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, j, x, y;
    g.fillStyle = '#3a3f44'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2e33'; g.fillRect(10 * u, 10 * u, w - 20 * u, h - 20 * u);
    for (j = 0; j < 4; j++) for (i = 0; i < 5; i++) { x = w * (0.16 + i * 0.17); y = h * (0.16 + j * 0.21); ell(g, x, y, 3 * u, 3 * u, '#9aa0a6'); if ((i * 3 + j * 5) % 7 === 3) continue; g.strokeStyle = C.brassLight; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y + 9 * u, 6 * u, 0, TAU); g.stroke(); line(g, [[x, y + 15 * u], [x, y + 34 * u], [x + 5 * u, y + 34 * u]], C.brassLight, 3 * u); }
  };
  PAINT.wet = function (g, w, h, r, o) {                  // the sign the game is named after
    var u = h / 256, parts = tr('WET PAINT').split(' ');
    g.fillStyle = C.warn; g.fillRect(0, 0, w, h); g.strokeStyle = C.ink; g.lineWidth = 8 * u; g.strokeRect(12 * u, 12 * u, w - 24 * u, h - 24 * u);
    g.font = '700 ' + (58 * u) + 'px ' + SANS; g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(parts[0], w / 2, h * 0.37, w * 0.78); g.fillText(parts.slice(1).join(' '), w / 2, h * 0.65, w * 0.78);
  };

  // ---- things that are part of the building
  PAINT.view = function (g, w, h, r, o) {                 // what a window looks out on: sky, clouds and the tops of the trees
    var u = Math.min(w, h) / 256, i, x, dusk = o.time === 'dusk';
    g.fillStyle = lg(g, 0, 0, 0, h, dusk ? ['#e9a77e', '#f8dcae'] : ['#a9d3ea', '#e4f1ee']); g.fillRect(0, 0, w, h);
    for (i = 0; i < 3; i++) cloud(g, r() * w, h * (0.14 + r() * 0.3), (34 + r() * 26) * u, 'rgba(255,255,255,.75)', r);
    if (o.town) for (x = -10 * u; x < w;) { i = (34 + r() * 40) * u; var tall = h * (0.24 + r() * 0.16); g.fillStyle = ['#d8a58c', '#cdb9a0', '#b9c2c6', '#d9c79c'][Math.floor(r() * 4)]; g.fillRect(x, h - tall, i, tall); g.fillStyle = 'rgba(70,60,70,.35)'; g.fillRect(x + i * 0.2, h - tall * 0.75, i * 0.2, tall * 0.22); g.fillRect(x + i * 0.6, h - tall * 0.75, i * 0.2, tall * 0.22); x += i; }
    for (x = -20 * u; x < w + 20 * u; x += 26 * u) ell(g, x, h * (0.94 + r() * 0.06), (24 + r() * 14) * u, (26 + r() * 22) * u, ['#7fa873', '#6b975f', '#8fb583'][Math.floor(r() * 3)]);
    poly(g, [[w * 0.12, 0], [w * 0.34, 0], [w * 0.1, h], [-w * 0.12, h]], 'rgba(255,255,255,.16)'); poly(g, [[w * 0.42, 0], [w * 0.5, 0], [w * 0.26, h], [w * 0.18, h]], 'rgba(255,255,255,.12)');
  };
  PAINT.pane = function (g, w, h, r, o) {                 // the same window from outside: dark glass, a bit of sky in it
    g.fillStyle = lg(g, 0, 0, w * 0.3, h, ['#7f9aa8', '#53687a', '#465565']); g.fillRect(0, 0, w, h);
    poly(g, [[w * 0.2, 0], [w * 0.5, 0], [w * 0.1, h], [-w * 0.2, h]], 'rgba(255,255,255,.18)'); poly(g, [[w * 0.62, 0], [w * 0.7, 0], [w * 0.3, h], [w * 0.22, h]], 'rgba(255,255,255,.12)');
  };
  PAINT.skylight = function (g, w, h, r, o) {
    g.fillStyle = lg(g, 0, 0, w, h, ['#cfe7f2', '#eef7f6', '#d8ecf3']); g.fillRect(0, 0, w, h);
    for (var i = 0; i < 4; i++) cloud(g, r() * w, r() * h, w * (0.12 + r() * 0.1), 'rgba(255,255,255,.7)', r);
  };
  // wallpaper: a metre square that repeats, white with a faint figure in it; the wall's own colour is laid over it.
  // Drawn past its edges on purpose, so its margin carries the pattern on.
  PAINT.paper = function (g, w, h, r, o) {
    var i, j, x, y, dk = 'rgba(60,40,50,' + (o.a || 0.09) + ')', lt = 'rgba(255,255,255,.5)', n = o.n || 4, q = w / n;
    g.fillStyle = '#f4f2ee'; g.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD);
    if (o.kind === 'stripe') { for (i = -1; i <= n; i++) { g.fillStyle = dk; g.fillRect((i + 0.25) * q, -PAD, q * 0.5, h + 2 * PAD); g.fillStyle = lt; g.fillRect((i + 0.2) * q, -PAD, q * 0.03, h + 2 * PAD); g.fillRect((i + 0.77) * q, -PAD, q * 0.03, h + 2 * PAD); } return; }
    if (o.kind === 'tile') {
      for (j = -1; j <= n; j++) for (i = -1; i <= n; i++) { g.fillStyle = (i * 7 + j * 13) % 5 === 0 ? 'rgba(60,40,50,.05)' : 'rgba(255,255,255,.4)'; g.fillRect(i * q, j * q, q, q); }
      g.fillStyle = 'rgba(60,50,50,.2)'; for (i = 0; i <= n; i++) { g.fillRect(i * q - w * 0.004, -PAD, w * 0.008, h + 2 * PAD); g.fillRect(-PAD, i * q - w * 0.004, w + 2 * PAD, w * 0.008); } return;
    }
    for (j = -1; j <= n; j++) for (i = -1; i <= n; i++) {
      x = (i + (j & 1 ? 0.5 : 0)) * q; y = j * q;
      if (o.kind === 'diamond') { poly(g, [[x, y - q * 0.16], [x + q * 0.16, y], [x, y + q * 0.16], [x - q * 0.16, y]], dk); ell(g, x, y, q * 0.04, q * 0.04, lt); continue; }
      ell(g, x, y + q * 0.1, q * 0.2, q * 0.19, dk); ell(g, x, y - q * 0.14, q * 0.12, q * 0.11, dk);                 // the museum's figure: a big circle, a small one, and two leaves
      ell(g, x - q * 0.3, y + q * 0.02, q * 0.05, q * 0.15, dk, 0.5); ell(g, x + q * 0.3, y + q * 0.02, q * 0.05, q * 0.15, dk, -0.5); ell(g, x, y - q * 0.34, q * 0.025, q * 0.06, dk);
    }
  };
  PAINT.exit = function (g, w, h, r, o) {
    var u = h / 100, x = w * 0.2;
    g.fillStyle = '#3f7a5c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3 * u; g.strokeRect(5 * u, 5 * u, w - 10 * u, h - 10 * u);
    g.fillStyle = C.white; g.fillRect(x - 14 * u, 22 * u, 28 * u, 56 * u); poly(g, [[x + 22 * u, 38 * u], [x + 22 * u, 62 * u], [x + 40 * u, 50 * u]], C.white);
    text(g, tr('EXIT'), w * 0.68, h * 0.54, 40 * u, '700 ' + SANS, C.white, 'center', w * 0.5);
  };
  PAINT.clock = function (g, w, h, r, o) {
    var cx = w / 2, cy = h / 2, R = w * 0.5, i, a;
    g.fillStyle = C.brassDark; g.fillRect(0, 0, w, h); ell(g, cx, cy, R, R, C.brass); ell(g, cx, cy, R * 0.88, R * 0.88, C.paper);
    for (i = 0; i < 12; i++) { a = i / 12 * TAU; line(g, [[cx + Math.sin(a) * R * 0.68, cy - Math.cos(a) * R * 0.68], [cx + Math.sin(a) * R * 0.79, cy - Math.cos(a) * R * 0.79]], C.ink, R * (i % 3 ? 0.03 : 0.07)); }
    line(g, [[cx, cy], [cx - R * 0.36, cy - R * 0.24]], C.ink, R * 0.08); line(g, [[cx, cy], [cx + R * 0.16, cy - R * 0.62]], C.ink, R * 0.05); ell(g, cx, cy, R * 0.07, R * 0.07, C.brass);
  };
  function wrap(g, s, maxW) { var out = [], ln = ''; s.split(' ').forEach(function (word) { var t = ln ? ln + ' ' + word : word; if (g.measureText(t).width > maxW && ln) { out.push(ln); ln = word; } else ln = t; }); if (ln) out.push(ln); return out; }
  PAINT.panel = function (g, w, h, r, o) {                // the words by the door of a gallery: its name and a few lines about it
    var R = MAP.room[o.room], T2 = TEXTS[o.room], es = L && L.get && L.get() === 'es', px = h * 0.052, y, k, lines;
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h); g.fillStyle = C.brass; g.fillRect(0, 0, w * 0.022, h);
    ell(g, w * 0.13, h * 0.13, h * 0.056, h * 0.056, C.ink); text(g, String(R.no), w * 0.13, h * 0.133, h * 0.07, SANS, C.paper);
    text(g, tr(R.name), w * 0.24, h * 0.134, h * 0.105, SERIF, C.ink, 'left', w * 0.7);
    g.fillStyle = 'rgba(35,29,36,.25)'; g.fillRect(w * 0.08, h * 0.235, w * 0.84, h * 0.004);
    do { g.font = px + 'px ' + SANS; lines = wrap(g, es ? T2[1] : T2[0], w * 0.84); px *= 0.95; } while (lines.length * px * 1.5 > h * 0.66 && px > 4);
    px /= 0.95; y = h * 0.3; for (k = 0; k < lines.length; k++) text(g, lines[k], w * 0.08, y + k * px * 1.46, px, SANS, '#4a4048', 'left', w * 0.86);
  };
  PAINT.way = function (g, w, h, r, o) {                  // a sign over a doorway: which room it leads to
    var R = MAP.room[o.room], staff = R.staff, dark = staff ? '#7c2a34' : C.ink, tag = R.no ? String(R.no) : '', px = h * 0.44, s = R.out ? tr('EXIT') : staff ? tr('Staff only') : tr(R.name), x0;
    g.fillStyle = dark; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(243,236,220,.55)'; g.lineWidth = h * 0.02; g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18);
    g.font = px + 'px ' + SERIF; var tw = Math.min(g.measureText(s).width, w * (tag ? 0.66 : 0.84)), dot = tag ? h * 0.62 : 0, gap = tag ? h * 0.16 : 0; x0 = (w - tw - dot - gap) / 2;
    if (tag) { ell(g, x0 + dot / 2, h / 2, dot / 2, dot / 2, C.brass); text(g, tag, x0 + dot / 2, h * 0.52, h * 0.4, SANS, C.paper); }
    text(g, s, x0 + dot + gap, h * 0.53, px, SERIF, C.paper, 'left', tw + 1);
  };
  PAINT.gauge = function (g, w, h, r, o) {                // the little box that watches how damp a gallery is
    g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = '#c9d6c4'; g.fillRect(w * 0.14, h * 0.18, w * 0.72, h * 0.4); text(g, (48 + Math.floor(r() * 6)) + '%', w / 2, h * 0.39, h * 0.28, '700 ' + SANS, C.ink); ell(g, w * 0.24, h * 0.78, w * 0.05, w * 0.05, '#5d9a6a');
  };

  // the lines on each gallery's wall text: [English, Spanish]
  var TEXTS = {
    grand: ['The best of the collection, or at least the biggest. Most of these were bought in one afternoon in 1887 by a founder who had been told there would be snacks. Please stay behind the ropes.', 'Lo mejor de la colecci\u00f3n, o al menos lo m\u00e1s grande. Casi todo se compr\u00f3 en una sola tarde de 1887, por un fundador al que le hab\u00edan prometido bocadillos. No cruces los cordones.'],
    portrait: ['Two hundred years of people sitting still. Look at the hands, the hats and the eyebrows: painters were paid extra for all three. Several sitters asked to be made taller. None were.', 'Doscientos a\u00f1os de gente sentada sin moverse. Mira las manos, los sombreros y las cejas: a los pintores les pagaban m\u00e1s por las tres cosas. Varios pidieron salir m\u00e1s altos. No lo consiguieron.'],
    land: ['Hills, weather, and the occasional cow just out of frame. Odalys Verran painted the same field for thirty years and said she had nearly got it right.', 'Colinas, mal tiempo y alguna vaca que qued\u00f3 fuera del cuadro. Odalys Verran pint\u00f3 el mismo campo durante treinta a\u00f1os y dijo que casi le hab\u00eda salido bien.'],
    court: ['Stone, bronze and daylight. The founder stands in the middle, holding the brush he never used. Please do not climb him.', 'Piedra, bronce y luz natural. En el centro est\u00e1 el fundador, con el pincel que nunca us\u00f3. No te subas a \u00e9l.'],
    antiq: ['Pots, coins and a mosaic with six hundred pieces, of which we have five hundred and ninety-eight. If you find a small blue square, tell a member of staff.', 'Vasijas, monedas y un mosaico de seiscientas piezas, de las que tenemos quinientas noventa y ocho. Si encuentras un cuadradito azul, avisa al personal.'],
    modern: ['Everything here is finished. We checked.', 'Todo lo que hay aqu\u00ed est\u00e1 terminado. Lo hemos comprobado.'],
    jewel: ['The Brindle Crown has been stolen four times and returned four times, twice by the same person. It is the reason for the ropes.', 'La corona Brindle ha sido robada cuatro veces y devuelta cuatro veces, dos de ellas por la misma persona. Por eso hay cordones.']
  };

  // ------------------------------------------------------------------ the works
  var WORKS = {
    // Grand Gallery
    reservoir: { k: 'land', o: { time: 'dusk', lake: 1, mount: 1 }, s: 11, w: 2.6, h: 1.5, frame: 'gold', title: 'Evening at the Reservoir', es: 'Atardecer en el embalse', by: 'Odalys Verran', yr: 1871 },
    plums: { k: 'still', o: { kind: 'fruit' }, s: 12, w: 1.3, h: 1.0, frame: 'gold', title: 'Seven Plums, One Missing', es: 'Siete ciruelas, falta una', by: 'T. Hollin', yr: 1904 },
    ferry: { k: 'sea', o: { storm: 1 }, s: 13, w: 2.0, h: 1.3, frame: 'gold', title: 'The Ferry Was Late', es: 'El ferry lleg\u00f3 tarde', by: 'Ansel Brack', yr: 1888 },
    hay: { k: 'land', o: { time: 'day', hay: 1, field: 1 }, s: 14, w: 1.6, h: 1.1, frame: 'gold', title: 'Hay, Mostly', es: 'Heno, sobre todo', by: 'Odalys Verran', yr: 1866 },
    flowers: { k: 'still', o: { kind: 'flowers', bg: ['#2c3a3a', '#4a5a52'] }, s: 15, w: 1.1, h: 1.4, frame: 'gold', title: 'Flowers Nobody Watered', es: 'Flores que nadie reg\u00f3', by: 'Mirelle Sant', yr: 1912 },
    window: { k: 'land', o: { time: 'night', village: 1, trees: 'pine' }, s: 16, w: 1.8, h: 1.2, frame: 'gold', title: 'The Last Lit Window', es: 'La \u00faltima ventana encendida', by: 'P. Almarez', yr: 1893 },
    lowtide: { k: 'sea', o: {}, s: 17, w: 2.4, h: 1.4, frame: 'gold', title: 'Low Tide, High Hopes', es: 'Marea baja, esperanzas altas', by: 'Ansel Brack', yr: 1879 },
    orchard: { k: 'land', o: { time: 'autumn', trees: 'round', road: 1 }, s: 18, w: 2.4, h: 1.4, frame: 'gold', title: 'The Orchard in October', es: 'El huerto en octubre', by: 'Mirelle Sant', yr: 1908 },
    // Portrait Gallery
    duchess: { k: 'portrait', o: { coat: '#7a3550', skin: '#eac6a8', hair: 'bun', hairCol: '#5a3a2a', collar: 'ruff', extra: 'pearls', mouth: 'smile', drape: '#3f5a56' }, s: 21, w: 1.0, h: 1.3, frame: 'gold', title: 'The Duchess of Somewhere', es: 'La duquesa de alg\u00fan lugar', by: 'J. Quillfeather', yr: 1784 },
    breath: { k: 'portrait', o: { coat: '#2f4a5a', skin: '#c9a6c0', hair: 'side', hairCol: '#2a2228', collar: 'lapel', mouth: 'held', brow: 'up', oval: 1, bg: ['#3a3f38', '#55503f'] }, s: 22, w: 1.1, h: 1.4, frame: 'gold', title: 'Man Holding His Breath', es: 'Hombre conteniendo la respiraci\u00f3n', by: 'J. Quillfeather', yr: 1791 },
    admiral: { k: 'portrait', o: { coat: '#263560', skin: '#bcd0a0', hat: 'bicorne', collar: 'high', extra: 'medals', mouth: 'queasy', brow: 'up', bg: ['#4a5a66', '#2c3844'] }, s: 23, w: 1.1, h: 1.4, frame: 'gold', title: 'The Admiral, Seasick', es: 'El almirante, mareado', by: 'School of Vane', yr: 1802 },
    aunt: { k: 'portrait', o: { coat: '#4f6a4a', skin: '#e0b896', hat: 'bonnet', collar: 'ruff', mouth: 'smile' }, s: 24, w: 1.0, h: 1.3, frame: 'wood', title: 'Aunt Peregrine', es: 'La t\u00eda Peregrina', by: 'Unknown hand', yr: 1820 },
    hungry: { k: 'portrait', o: { coat: '#5a4a6a', skin: '#a8724f', hat: 'beret', trim: '#d9a23a', collar: 'lapel', extra: 'cutlery', mouth: 'line', brow: 'down', oval: 1, bg: ['#4a3a30', '#2e2622'] }, s: 25, w: 1.1, h: 1.4, frame: 'gold', title: 'Self-Portrait, Hungry', es: 'Autorretrato con hambre', by: 'Lin Ashby', yr: 1899 },
    twins: { k: 'portrait', o: { coat: '#8a5a2a', skin: '#f0d0b0', hair: 'cap', hairCol: '#c98a3a', collar: 'lapel', mouth: 'smile', dx: 30 }, s: 26, w: 0.8, h: 1.0, frame: 'wood', title: 'The Twins (One Shown)', es: 'Los gemelos (se muestra uno)', by: 'Unknown hand', yr: 1836 },
    // Landscape Room
    rumour: { k: 'land', o: { time: 'day', mount: 1, trees: 'pine' }, s: 31, w: 0.9, h: 0.7, frame: 'wood', title: 'Three Hills and a Rumour', es: 'Tres colinas y un rumor', by: 'P. Almarez', yr: 1885 },
    rain: { k: 'land', o: { time: 'rain', lake: 1, trees: 'round' }, s: 32, w: 1.7, h: 1.1, frame: 'wood', title: 'Rain, Eventually', es: 'Lluvia, tarde o temprano', by: 'Odalys Verran', yr: 1874 },
    longfield: { k: 'land', o: { time: 'day', field: 1, hay: 1, horizon: 0.4 }, s: 33, w: 1.7, h: 1.1, frame: 'wood', title: 'The Long Field', es: 'El campo largo', by: 'Odalys Verran', yr: 1869 },
    cypress: { k: 'land', o: { time: 'dusk', cypress: 1, horizon: 0.5 }, s: 34, w: 1.2, h: 1.5, frame: 'wood', title: 'Cypress Road', es: 'Camino de cipreses', by: 'Mirelle Sant', yr: 1910 },
    // Modern Wing
    circle: { k: 'abstract', o: { kind: 'arcs' }, s: 41, w: 1.4, h: 1.4, frame: 'black', title: 'Loud Circle No. 4', es: 'C\u00edrculo ruidoso n.\u00ba 4', by: 'Ada Fenn', yr: 1964 },
    parallel: { k: 'abstract', o: { kind: 'stripes', ground: '#f1ece0' }, s: 42, w: 1.0, h: 1.5, frame: 'white', title: 'Almost Parallel', es: 'Casi paralelas', by: 'R. Solano', yr: 1971 },
    tuesday: { k: 'abstract', o: { kind: 'blocks' }, s: 43, w: 1.6, h: 1.2, frame: 'black', title: 'Tuesday, Rearranged', es: 'Martes, reordenado', by: 'Ada Fenn', yr: 1968 },
    dots: { k: 'abstract', o: { kind: 'dots', ground: '#f1ece0' }, s: 44, w: 1.3, h: 1.0, frame: 'white', title: 'Ninety-One Dots (Count Them)', es: 'Noventa y un puntos (cu\u00e9ntalos)', by: 'Tobias Reel', yr: 1975 },
    argument: { k: 'abstract', o: { kind: 'blobs', ground: '#e9dfc6', cols: [C.cobalt, C.coral, C.mustard] }, s: 45, w: 2.6, h: 1.3, frame: 'black', title: 'A Quiet Argument', es: 'Una discusi\u00f3n tranquila', by: 'R. Solano', yr: 1982 },
    untitled: { k: 'abstract', o: { kind: 'blank' }, s: 46, w: 0.8, h: 1.0, frame: 'white', title: 'Untitled (Wet)', es: 'Sin t\u00edtulo (fresco)', by: 'Tobias Reel', yr: 1990 },
    // Sculpture Court
    procession: { k: 'frieze', o: {}, s: 51, w: 3.2, h: 1.2, frame: 'stone', title: 'Procession of the Well-Fed', es: 'Procesi\u00f3n de los bien comidos', by: 'Workshop of the Round Potter', yr: 0 },
    hunt: { k: 'tapestry', o: {}, s: 52, w: 2.2, h: 1.5, frame: 'wood', title: 'Two Geese and a Tree', es: 'Dos gansos y un \u00e1rbol', by: 'The Lowmill weavers', yr: 1602 },
    // Antiquities
    fish: { k: 'mosaic', o: {}, s: 61, w: 1.5, h: 1.5, frame: 'stone', title: 'Fish, in Six Hundred Pieces', es: 'Pez en seiscientas piezas', by: 'Floor of a bath house', yr: 0 },
    oldmap: { k: 'map', o: {}, s: 62, w: 2.0, h: 1.3, frame: 'wood', title: 'Map of a Place That Moved', es: 'Mapa de un lugar que se mud\u00f3', by: 'Surveyor unknown', yr: 1540 },
    feet: { k: 'frieze', o: { fragment: 1 }, s: 63, w: 1.8, h: 0.9, frame: 'stone', title: 'Fragment: A Queue', es: 'Fragmento: una fila', by: 'Workshop of the Round Potter', yr: 0 },
    // Jewel Room
    lady: { k: 'portrait', o: { coat: '#2f3a6a', skin: '#e6c0a0', hat: 'crown', collar: 'high', extra: 'pearls', mouth: 'smile', brow: 'down', drape: '#6a2f4a', bg: ['#2a2238', '#40305a'] }, s: 71, w: 1.2, h: 1.5, frame: 'gold', title: 'The Lady Who Owned It All', es: 'La dama due\u00f1a de todo', by: 'School of Vane', yr: 1811 },
    diamond: { k: 'abstract', o: { kind: 'gem' }, s: 72, w: 1.2, h: 1.2, frame: 'gold', title: 'Study of a Very Large Diamond', es: 'Estudio de un diamante muy grande', by: 'Lin Ashby', yr: 1902 },
    // Caf\u00e9, hall, shop, reading room
    menu: { k: 'menu', o: {}, s: 81, w: 1.6, h: 1.1, frame: 'board' },
    breakfast: { k: 'still', o: { kind: 'breakfast', bg: ['#4a5a52', '#6a7a66'], cloth: '#e0d6c0' }, s: 82, w: 1.2, h: 0.9, frame: 'wood', title: 'Still Life with Second Breakfast', es: 'Naturaleza muerta con segundo desayuno', by: 'T. Hollin', yr: 1907 },
    banner: { k: 'banner', o: {}, s: 83, w: 1.2, h: 1.7, frame: 'none' },
    banner2: { k: 'banner', o: { col: C.mustard, ground: '#f6f0e2' }, s: 87, w: 1.2, h: 1.7, frame: 'none' },
    plan: { k: 'plan', o: {}, s: 84, w: 1.9, h: 1.5, frame: 'black' },
    plaque: { k: 'plaque', o: {}, s: 85, w: 0.9, h: 0.6, frame: 'none' },
    name: { k: 'name', o: {}, s: 86, w: 3.6, h: 0.5, frame: 'none' },
    prints: { k: 'poster', o: { kind: 'prints', s0: 91 }, s: 91, w: 1.3, h: 1.0, frame: 'white' },
    tote: { k: 'poster', o: { kind: 'tote' }, s: 92, w: 1.0, h: 1.3, frame: 'white' },
    coats: { k: 'sign', o: { icon: 'coat', ground: C.ink }, s: 93, w: 0.6, h: 0.6, frame: 'none' },
    gift: { k: 'sign', o: { icon: 'gift', ground: '#8a6a2a' }, s: 94, w: 0.6, h: 0.6, frame: 'none' },
    books: { k: 'sign', o: { icon: 'book', ground: '#3f5a48' }, s: 95, w: 0.6, h: 0.6, frame: 'none' },
    founder: { k: 'portrait', o: { coat: '#3a3a3a', skin: '#d9b08a', hat: 'top', collar: 'lapel', extra: 'book', mouth: 'line', bg: ['#3f4a3a', '#2a3028'] }, s: 96, w: 0.8, h: 1.0, frame: 'wood', title: 'The Founder, Reading', es: 'El fundador, leyendo', by: 'J. Quillfeather', yr: 1887 },
    // Grand Gallery, the other three walls
    regatta: { k: 'sea', o: {}, s: 201, w: 2.6, h: 1.5, frame: 'gold', title: 'The Regatta, Moments Before', es: 'La regata, momentos antes', by: 'Ansel Brack', yr: 1882 },
    harvest: { k: 'land', o: { time: 'autumn', field: 1, hay: 1, village: 1 }, s: 202, w: 2.4, h: 1.4, frame: 'gold', title: 'Harvest, With Complaints', es: 'La cosecha, con quejas', by: 'Mirelle Sant', yr: 1906 },
    supper: { k: 'still', o: { kind: 'fruit', bg: ['#2a2430', '#4a3a44'], cloth: '#d9cdb4' }, s: 203, w: 1.5, h: 1.1, frame: 'gold', title: 'Supper for One, Again', es: 'Cena para uno, otra vez', by: 'T. Hollin', yr: 1911 },
    moonrise: { k: 'land', o: { time: 'night', lake: 1, mount: 1, trees: 'pine' }, s: 204, w: 2.0, h: 1.3, frame: 'gold', title: 'Moonrise Over the Wrong Lake', es: 'La luna sale sobre el lago equivocado', by: 'P. Almarez', yr: 1890 },
    peonies: { k: 'still', o: { kind: 'flowers', bg: ['#4a3040', '#6a4a56'] }, s: 205, w: 1.1, h: 1.4, frame: 'gold', title: 'Peonies, Probably', es: 'Peon\u00edas, probablemente', by: 'Mirelle Sant', yr: 1914 },
    squall: { k: 'sea', o: { storm: 1 }, s: 206, w: 1.8, h: 1.2, frame: 'gold', title: 'Squall at Half Past Four', es: 'Chubasco a las cuatro y media', by: 'Ansel Brack', yr: 1891 },
    causeway: { k: 'land', o: { time: 'dusk', road: 1, village: 1, lake: 1 }, s: 207, w: 1.8, h: 1.2, frame: 'gold', title: 'The Causeway Home', es: 'El camino de vuelta', by: 'Odalys Verran', yr: 1878 },
    nettles: { k: 'still', o: { kind: 'flowers', bg: ['#38452f', '#5a6a48'] }, s: 208, w: 1.0, h: 1.3, frame: 'gold', title: 'Nettles in a Good Vase', es: 'Ortigas en un buen jarr\u00f3n', by: 'T. Hollin', yr: 1909 },
    snowless: { k: 'land', o: { time: 'rain', mount: 1, village: 1 }, s: 209, w: 1.6, h: 1.1, frame: 'gold', title: 'Winter, Without the Snow', es: 'Invierno, sin la nieve', by: 'P. Almarez', yr: 1887 },
    buoy: { k: 'sea', o: {}, s: 210, w: 1.3, h: 1.0, frame: 'gold', title: 'Portrait of a Buoy', es: 'Retrato de una boya', by: 'Ansel Brack', yr: 1895 },
    committee: { k: 'land', o: { time: 'dusk', cypress: 1, lake: 1, horizon: 0.5 }, s: 211, w: 2.4, h: 1.4, frame: 'gold', title: 'Chosen by Committee', es: 'Elegido por comit\u00e9', by: 'P. Almarez', yr: 1898 },
    dunes: { k: 'sea', o: {}, s: 212, w: 1.7, h: 1.2, frame: 'gold', title: 'The Sea, Taking Its Time', es: 'El mar, sin prisa', by: 'Ansel Brack', yr: 1884 },
    hay2: { k: 'land', o: { time: 'day', hay: 1, field: 1 }, s: 14, w: 1.6, h: 1.1, frame: 'bare', title: 'Hay, Mostly (Copy)', es: 'Heno, sobre todo (copia)', by: 'Nobody will say', yr: 0 },
    // Portrait Gallery, the other three walls
    judge: { k: 'portrait', o: { coat: '#2a2630', skin: '#e2bfa4', hair: 'wig', hairCol: '#e6e0d4', collar: 'ruff', mouth: 'frown', brow: 'down', bg: ['#4a3432', '#2c2224'] }, s: 221, w: 1.1, h: 1.4, frame: 'gold', title: 'The Judge, Before Lunch', es: 'El juez, antes de comer', by: 'School of Vane', yr: 1779 },
    poet: { k: 'portrait', o: { coat: '#4a3a5a', skin: '#d9ae88', hair: 'side', hairCol: '#4a2f22', collar: 'lapel', extra: 'book', mouth: 'line', brow: 'up', drape: '#5a3a30' }, s: 222, w: 0.9, h: 1.2, frame: 'wood', title: 'A Poet Between Rhymes', es: 'Una poeta entre rimas', by: 'Lin Ashby', yr: 1887 },
    baker: { k: 'portrait', o: { coat: '#c9b48a', skin: '#8a5a3c', hat: 'beret', trim: '#efe8da', collar: 'lapel', extra: 'cutlery', mouth: 'smile', bg: ['#6a4a36', '#3f2c24'] }, s: 223, w: 0.9, h: 1.2, frame: 'wood', title: 'The Baker Who Paid in Bread', es: 'La panadera que pag\u00f3 con pan', by: 'Unknown hand', yr: 1844 },
    colonel: { k: 'portrait', o: { coat: '#4a5a3a', skin: '#e9c4a2', hat: 'bicorne', collar: 'high', extra: 'sash', mouth: 'line', brow: 'down', bg: ['#5a6a5a', '#2f3a34'] }, s: 224, w: 1.1, h: 1.4, frame: 'gold', title: 'Colonel Asquith Did Not Fall Off', es: 'El coronel Asquith no se cay\u00f3', by: 'School of Vane', yr: 1809 },
    heiress: { k: 'portrait', o: { coat: '#3a6a6a', skin: '#f0cfb4', hair: 'bun', hairCol: '#a8602e', collar: 'ruff', extra: 'pearls', mouth: 'smile', brow: 'up', oval: 1, drape: '#6a3a4a' }, s: 225, w: 1.0, h: 1.3, frame: 'gold', title: 'The Heiress, Unsurprised', es: 'La heredera, nada sorprendida', by: 'J. Quillfeather', yr: 1796 },
    botanist: { k: 'portrait', o: { coat: '#3f5a3a', skin: '#b98a62', hat: 'top', collar: 'lapel', extra: 'monocle', mouth: 'smile', bg: ['#5a6a48', '#343f2c'] }, s: 226, w: 1.0, h: 1.3, frame: 'wood', title: 'A Botanist Meets a New Leaf', es: 'Un bot\u00e1nico ante una hoja nueva', by: 'Lin Ashby', yr: 1901 },
    twin2: { k: 'portrait', o: { coat: '#8a5a2a', skin: '#f0d0b0', hair: 'cap', hairCol: '#c98a3a', collar: 'lapel', mouth: 'frown', dx: 30 }, s: 227, w: 0.8, h: 1.0, frame: 'wood', title: 'The Other Twin', es: 'El otro gemelo', by: 'Unknown hand', yr: 1837 },
    magnate: { k: 'portrait', o: { coat: '#2c2c34', skin: '#e4b894', hair: 'side', hairCol: '#8a8480', collar: 'lapel', extra: 'moustache', mouth: 'line', brow: 'down', bg: ['#4f3f2c', '#2e251c'] }, s: 228, w: 1.1, h: 1.4, frame: 'gold', title: 'He Owned Eleven Bridges', es: 'Era due\u00f1o de once puentes', by: 'J. Quillfeather', yr: 1868 },
    nana: { k: 'portrait', o: { coat: '#6a4a5a', skin: '#cfa07a', hat: 'bonnet', collar: 'high', trim: '#d8c9b0', mouth: 'held', brow: 'up' }, s: 229, w: 0.8, h: 1.0, frame: 'wood', title: 'Nana, Told Not to Laugh', es: 'Nana, aguantando la risa', by: 'Unknown hand', yr: 1851 },
    regent: { k: 'portrait', o: { coat: '#5a2f52', skin: '#dcb090', hat: 'crown', collar: 'high', extra: 'medals', mouth: 'queasy', brow: 'up', bg: ['#3a3050', '#241c34'], drape: '#8a6a2a' }, s: 230, w: 1.2, h: 1.5, frame: 'gold', title: 'The Regent on a Boat', es: 'El regente en un barco', by: 'School of Vane', yr: 1788 },
    // Landscape Room, the other three walls
    panorama: { k: 'land', o: { time: 'day', mount: 1, lake: 1, village: 1, horizon: 0.5 }, s: 241, w: 5.2, h: 1.7, frame: 'wood', title: 'The Whole Valley, Less One House', es: 'El valle entero, menos una casa', by: 'Odalys Verran', yr: 1880 },
    gate: { k: 'land', o: { time: 'autumn', road: 1, trees: 'round' }, s: 242, w: 1.3, h: 1.0, frame: 'wood', title: 'The Gate Is Open', es: 'La verja est\u00e1 abierta', by: 'Mirelle Sant', yr: 1903 },
    pines: { k: 'land', o: { time: 'dusk', trees: 'pine', mount: 1 }, s: 243, w: 1.1, h: 0.85, frame: 'wood', title: 'Pines, Minding Their Business', es: 'Pinos a lo suyo', by: 'P. Almarez', yr: 1889 },
    ditch: { k: 'land', o: { time: 'rain', field: 1, road: 1 }, s: 244, w: 1.5, h: 1.0, frame: 'wood', title: 'A Handsome Ditch', es: 'Una zanja bien bonita', by: 'Odalys Verran', yr: 1872 },
    stars: { k: 'land', o: { time: 'night', mount: 1, trees: 'pine', horizon: 0.66 }, s: 245, w: 1.2, h: 1.5, frame: 'wood', title: 'More Stars Than Needed', es: 'M\u00e1s estrellas de las necesarias', by: 'P. Almarez', yr: 1896 },
    cove: { k: 'sea', o: {}, s: 246, w: 1.6, h: 1.1, frame: 'wood', title: 'The Cove, From Memory', es: 'La cala, de memoria', by: 'Ansel Brack', yr: 1899 },
    hayday: { k: 'land', o: { time: 'day', hay: 1, village: 1 }, s: 247, w: 1.4, h: 1.0, frame: 'wood', title: 'Two Haystacks and a Long Lunch', es: 'Dos pajares y un almuerzo largo', by: 'Mirelle Sant', yr: 1905 },
    // Modern Wing, the other three walls
    six: { k: 'abstract', o: { kind: 'quarters' }, s: 251, w: 1.5, h: 1.5, frame: 'black', title: 'Loud Circle No. 6', es: 'C\u00edrculo ruidoso n.\u00ba 6', by: 'Ada Fenn', yr: 1966 },
    static: { k: 'abstract', o: { kind: 'dashes', ground: '#2a2c3a' }, s: 252, w: 1.5, h: 1.2, frame: 'black', title: 'Static, Politely', es: 'Interferencia, con educaci\u00f3n', by: 'Tobias Reel', yr: 1978 },
    barcode: { k: 'abstract', o: { kind: 'bars' }, s: 253, w: 2.2, h: 1.3, frame: 'white', title: 'Forty Stripes, One Sorry', es: 'Cuarenta rayas, una arrepentida', by: 'R. Solano', yr: 1973 },
    floorplan: { k: 'abstract', o: { kind: 'blocks' }, s: 254, w: 1.2, h: 1.5, frame: 'black', title: 'Plan for a House With No Doors', es: 'Plano de una casa sin puertas', by: 'Ada Fenn', yr: 1970 },
    puddle: { k: 'abstract', o: { kind: 'blobs', ground: '#f1ece0', cols: [C.teal, C.mustard, C.blush] }, s: 255, w: 1.8, h: 1.2, frame: 'white', title: 'Puddles I Have Known', es: 'Charcos que he conocido', by: 'R. Solano', yr: 1985 },
    gemsong: { k: 'abstract', o: { kind: 'blocks', ground: '#dfe6df' }, s: 256, w: 1.1, h: 1.1, frame: 'black', title: 'Square, Trying', es: 'Cuadrado, haciendo lo que puede', by: 'Tobias Reel', yr: 1988 },
    nothing: { k: 'abstract', o: { kind: 'blank' }, s: 257, w: 1.4, h: 1.0, frame: 'white', title: 'Untitled (Dry)', es: 'Sin t\u00edtulo (seco)', by: 'Tobias Reel', yr: 1991 },
    // Sculpture Court, Antiquities, Jewel Room, Caf\u00e9, shop, reading room and hall
    geese: { k: 'tapestry', o: {}, s: 261, w: 2.4, h: 1.6, frame: 'wood', title: 'Two More Geese', es: 'Otros dos gansos', by: 'The Lowmill weavers', yr: 1604 },
    banquet: { k: 'frieze', o: {}, s: 262, w: 2.8, h: 1.0, frame: 'stone', title: 'Banquet, Third Course', es: 'Banquete, tercer plato', by: 'Workshop of the Round Potter', yr: 0 },
    tiles: { k: 'mosaic', o: {}, s: 263, w: 1.3, h: 1.3, frame: 'stone', title: 'Another Fish', es: 'Otro pez', by: 'Floor of a bath house', yr: 0 },
    oldmap2: { k: 'map', o: {}, s: 264, w: 1.6, h: 1.1, frame: 'wood', title: 'The Same Place, Later', es: 'El mismo lugar, m\u00e1s tarde', by: 'Surveyor unknown', yr: 1561 },
    runners: { k: 'frieze', o: { fragment: 1 }, s: 265, w: 1.6, h: 0.8, frame: 'stone', title: 'Fragment: A Different Queue', es: 'Fragmento: otra fila', by: 'Workshop of the Round Potter', yr: 0 },
    guardian: { k: 'portrait', o: { coat: '#3a3a4a', skin: '#c99a74', hat: 'top', collar: 'lapel', extra: 'monocle', mouth: 'line', brow: 'down', bg: ['#2a2a40', '#1c1c2c'] }, s: 266, w: 1.0, h: 1.3, frame: 'gold', title: 'The First Night Watchman', es: 'El primer vigilante nocturno', by: 'School of Vane', yr: 1814 },
    ring: { k: 'abstract', o: { kind: 'gem' }, s: 267, w: 1.0, h: 1.0, frame: 'gold', title: 'Study of a Slightly Smaller Diamond', es: 'Estudio de un diamante algo m\u00e1s peque\u00f1o', by: 'Lin Ashby', yr: 1903 },
    teapot: { k: 'still', o: { kind: 'breakfast', bg: ['#5a4a44', '#7a6458'], cloth: '#cfd6cc' }, s: 268, w: 1.2, h: 0.9, frame: 'wood', title: 'The Good Teapot', es: 'La tetera buena', by: 'T. Hollin', yr: 1908 },
    pears: { k: 'still', o: { kind: 'fruit', bg: ['#3f4a3a', '#5f6a50'], cloth: '#efe6d0' }, s: 269, w: 1.1, h: 0.8, frame: 'wood', title: 'Pears in Order of Trust', es: 'Peras por orden de confianza', by: 'T. Hollin', yr: 1913 },
    scholar: { k: 'portrait', o: { coat: '#5a3a2e', skin: '#ecc8aa', hair: 'wig', hairCol: '#d9d2c4', collar: 'high', extra: 'book', mouth: 'smile', bg: ['#33443a', '#222e28'] }, s: 270, w: 0.9, h: 1.2, frame: 'wood', title: 'A Scholar, Page Nine', es: 'Un erudito, p\u00e1gina nueve', by: 'J. Quillfeather', yr: 1799 },
    opening: { k: 'land', o: { time: 'day', village: 1, road: 1 }, s: 271, w: 2.0, h: 1.3, frame: 'gold', title: 'Opening Day, 1887 (The Queue)', es: 'D\u00eda de la inauguraci\u00f3n, 1887 (la fila)', by: 'Odalys Verran', yr: 1887 },
    fern2: { k: 'poster', o: { kind: 'prints', s0: 97 }, s: 97, w: 1.3, h: 1.0, frame: 'white' },
    cream: { k: 'banner', o: { col: C.coral, ground: '#f6f0e2' }, s: 88, w: 1.2, h: 1.7, frame: 'none' },
    // the building's own: window views, glass, wallpaper and signs
    view: { k: 'view', o: { town: 1 }, s: 301, w: 1.4, h: 1.8, frame: 'none' },
    view2: { k: 'view', o: {}, s: 302, w: 1.4, h: 1.8, frame: 'none' },
    pane: { k: 'pane', o: {}, s: 303, w: 0.7, h: 0.9, frame: 'none' },
    skylight: { k: 'skylight', o: {}, s: 304, w: 1.0, h: 1.0, frame: 'none' },
    damask: { k: 'paper', o: { n: 4 }, s: 305, w: 1, h: 1, frame: 'none', tile: 1 },
    ogee: { k: 'paper', o: { n: 2, a: 0.1 }, s: 306, w: 1, h: 1, frame: 'none', tile: 1 },
    stripe: { k: 'paper', o: { kind: 'stripe', n: 5, a: 0.07 }, s: 307, w: 1, h: 1, frame: 'none', tile: 1 },
    diamond2: { k: 'paper', o: { kind: 'diamond', n: 6, a: 0.13 }, s: 308, w: 1, h: 1, frame: 'none', tile: 1 },
    walltile: { k: 'paper', o: { kind: 'tile', n: 5 }, s: 309, w: 1, h: 1, frame: 'none', tile: 1 },
    exit: { k: 'exit', o: {}, s: 310, w: 0.56, h: 0.22, frame: 'none', q: 1.6, words: 1 },
    clock: { k: 'clock', o: {}, s: 311, w: 0.6, h: 0.6, frame: 'none' },
    gauge: { k: 'gauge', o: {}, s: 312, w: 0.12, h: 0.16, frame: 'none', q: 1.6 },
    // behind the scenes
    cctv: { k: 'cctv', o: {}, s: 101, w: 2.6, h: 1.0, frame: 'black' },
    keys: { k: 'keys', o: {}, s: 102, w: 0.7, h: 0.9, frame: 'none' },
    half: { k: 'sketch', o: { kind: 'half', s0: 7 }, s: 103, w: 1.0, h: 0.8, frame: 'bare' },
    figure: { k: 'sketch', o: { kind: 'figure' }, s: 104, w: 0.8, h: 1.0, frame: 'bare' },
    chart: { k: 'chart', o: {}, s: 105, w: 0.9, h: 0.7, frame: 'none' },
    notice: { k: 'notice', o: {}, s: 106, w: 1.3, h: 0.8, frame: 'wood' },
    rota: { k: 'notice', o: {}, s: 107, w: 1.2, h: 0.8, frame: 'wood' },
    safety: { k: 'safety', o: {}, s: 108, w: 0.7, h: 0.7, frame: 'none' },
    wet: { k: 'wet', o: {}, s: 109, w: 0.5, h: 0.5, frame: 'none' },
    fresh: { k: 'abstract', o: { kind: 'blobs', ground: '#f1ece0', cols: [C.teal, C.coral, C.mustard] }, s: 111, w: 1.0, h: 0.8, frame: 'bare' },
    staffkey: { k: 'sign', o: { icon: 'key', ground: '#4a5058' }, s: 110, w: 0.4, h: 0.4, frame: 'none' }
  };

  Object.keys(TEXTS).forEach(function (id, i) { WORKS['panel-' + id] = { k: 'panel', o: { room: id }, s: 400 + i, w: 1.0, h: 0.8, frame: 'none', q: 1.6, words: 1 }; });
  MAP.ROOMS.forEach(function (R, i) { WORKS['way-' + R.id] = { k: 'way', o: { room: R.id }, s: 420 + i, w: 1.7, h: 0.3, frame: 'none', q: 1.5, words: 1 }; });
  ['menu', 'banner', 'banner2', 'cream', 'plan', 'wet', 'name'].forEach(function (id) { WORKS[id].words = 1; });

  // ------------------------------------------------------------------ the sheets
  var sheets = {}, EDGE = { gold: C.gold, wood: C.wood, black: '#201c22', white: '#f2efe8', board: C.wood, stone: C.stone, none: null, bare: '#e9e2d2' };
  function Sheet(name) { this.name = name; this.items = []; this.by = {}; this.done = 0; this.w = 0; this.h = 0; this.texture = null; this.canvas = null; }
  Sheet.prototype.use = function (id) {
    var u = this.by[id]; if (u) return u;
    var d = WORKS[id]; if (!d) throw new Error('art: no work called ' + id); if (this.w) throw new Error('art: ' + id + ' asked for after ' + this.name + ' was laid out');
    var ppm = ART.density * (d.q || 1), k = Math.min(1, 1500 / (Math.max(d.w, d.h) * ppm));
    u = { id: id, def: d, x: 0, y: 0, pw: Math.max(8, Math.round(d.w * ppm * k)), ph: Math.max(8, Math.round(d.h * ppm * k)) };
    this.items.push(u); this.by[id] = u; return u;
  };
  // lay everything out: tallest first, in rows, on the narrowest sheet that comes out no taller than it is wide (nearly)
  Sheet.prototype.pack = function () {
    if (this.w) return this;
    var list = this.items.slice().sort(function (a, b) { return b.ph - a.ph; }), w = 256, h, P2 = 2 * PAD;
    function lay(W) {
      var x = 16 + P2, y = 0, row = 0, k, u;                                  // the first 16 px stay plain white
      for (k = 0; k < list.length; k++) { u = list[k]; if (u.pw + P2 > W) return Infinity; if (x + u.pw + P2 > W) { x = 0; y += row; row = 0; } u.x = x + PAD; u.y = y + PAD; x += u.pw + P2; row = Math.max(row, u.ph + P2); }
      return y + Math.max(row, 16);
    }
    while ((h = lay(w)) > w * 1.25 && w < 2048) w *= 2;
    this.w = w; this.h = Math.ceil(h / 4) * 4;
    var c = this.canvas = document.createElement('canvas'); c.width = this.w; c.height = this.h; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    var t = this.texture = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return this;
  };
  Sheet.prototype.uv = function (u) { return { u0: (u.x + 0.5) / this.w, u1: (u.x + u.pw - 0.5) / this.w, v0: 1 - (u.y + u.ph - 0.5) / this.h, v1: 1 - (u.y + 0.5) / this.h }; };
  Sheet.prototype.whiteAt = function () { return [6 / this.w, 1 - 6 / this.h]; };
  Sheet.prototype.draw = function (u) {
    var g = this.canvas.getContext('2d'), d = u.def, e = d.frame === 'none' ? null : EDGE[d.frame];
    g.save(); g.setTransform(1, 0, 0, 1, u.x, u.y); g.globalAlpha = 1;
    g.beginPath(); g.rect(-PAD, -PAD, u.pw + 2 * PAD, u.ph + 2 * PAD); g.clip();
    if (e) { g.fillStyle = e; g.fillRect(-PAD, -PAD, u.pw + 2 * PAD, u.ph + 2 * PAD); }          // the frame's colour runs round the picture, so nothing foreign bleeds in when it is drawn small
    if (e) { g.beginPath(); g.rect(0, 0, u.pw, u.ph); g.clip(); }
    PAINT[d.k](g, u.pw, u.ph, rng(d.s), d.o || {});
    g.restore();
    if (!e && !d.tile) {                                                       // no frame: the picture's own edge runs on into the margin
      var c = this.canvas, x = u.x, y = u.y, w = u.pw, h = u.ph; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      g.drawImage(c, x, y, w, 1, x, y - PAD, w, PAD); g.drawImage(c, x, y + h - 1, w, 1, x, y + h, w, PAD);
      g.drawImage(c, x, y - PAD, 1, h + 2 * PAD, x - PAD, y - PAD, PAD, h + 2 * PAD); g.drawImage(c, x + w - 1, y - PAD, 1, h + 2 * PAD, x + w, y - PAD, PAD, h + 2 * PAD); g.restore();
    }
  };
  // blank(): show the sheet as it stands, white where nothing is painted yet: the walls look right and the pictures follow
  Sheet.prototype.blank = function () { if (this.blanked || !this.items.length) return; this.blanked = true; this.pack(); this.texture.needsUpdate = true; };
  // paint(n): draw up to n more works (all that are left without n); true once the sheet is finished
  Sheet.prototype.paint = function (n) {
    if (this.done >= this.items.length) return true;
    this.pack(); n = n || 1e9;
    while (n-- > 0 && this.done < this.items.length) this.draw(this.items[this.done++]);
    if (this.done < this.items.length) return false;
    this.texture.needsUpdate = true; return true;
  };
  function repaint() {
    Object.keys(sheets).forEach(function (k) {
      var sh = sheets[k], hit = false;                                             // what is not painted yet will be, with the right words
      sh.items.slice(0, sh.done).forEach(function (u) { if (u.def.words) { sh.draw(u); hit = true; } }); if (hit && sh.done >= sh.items.length) sh.texture.needsUpdate = true;
    });
  }
  // one work at a time while nothing else is going on; false when every sheet is finished
  function warm() { for (var k in sheets) if (sheets[k].w && sheets[k].done < sheets[k].items.length) { sheets[k].paint(1); return true; } return false; }

  var ART = WP.ART = { WORKS: WORKS, C: C, PAINT: PAINT, rng: rng, density: 300, sheets: sheets, repaint: repaint, warm: warm,
    sheet: function (name) { return sheets[name] || (sheets[name] = new Sheet(name)); } };
})();
