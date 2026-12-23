/*
 * Wet Paint: the museum's pictures (WP.ART). The paintings are real ones, all of them in the public domain: js/works.js is the
 * list and art/<id>.webp the pictures (sources in CREDITS.md). Everything else that hangs on a wall (posters, signs, the
 * café's menu, wallpaper, window views, the labels beside the paintings) is drawn here, in code, by a small painter each.
 *
 *   WORKS[id] = { k: painter, o: options, s: seed, w, h: size on the wall in metres, frame: 'gold' | 'wood' | 'black' |
 *                 'white' | 'stone' | 'board' | 'bare' | 'none', q: drawn q times as finely,
 *                 and for a painting: title, es (the title in Spanish), by, yr, copy (true: easy enough to copy at the easel) }
 *   ART.draw(id, ctx, w, h)       paint it. A painting whose file has not arrived yet is a plain canvas until it has:
 *   ART.when(id, fn)              fn() as soon as its files are here (at once if they are); ART.loaded(id) says whether
 *   ART.title(id), ART.by(id)     the words for its label, in the player's language
 *
 * SHEETS. Each room has one canvas (a sheet) with everything that hangs in it, so a room is one texture and one draw:
 *   var sh = ART.sheet('grand')   sh.use(id) -> a place on it; sh.uv(place) -> its corners, once every use() is done
 *   sh.texture                    the texture; blank until sh.paint(n) has drawn its works (n at a time; no n: the rest)
 *   sh.white                      a plain white patch (corners 'white' in js/world.js), for the walls sharing the material
 * ART.density is how many pixels a metre of picture gets: 300 on a computer, less on a phone. ART.repaint() draws the
 * sheets that have words again: they follow the language, and the lettering waits for the web fonts.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI, TAU = PI * 2, MAP = WP.MAP, L = window.BackRoomLang;
  var PAD = 6;
  var TITLE = '"Baloo 2", "Trebuchet MS", sans-serif', SANS = 'Nunito, system-ui, sans-serif';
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
  function ell(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); g.fill(); }
  function poly(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }
  function line(g, pts, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke(); }
  function rrect(g, x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  function text(g, s, x, y, px, font, col, align, maxW) { g.font = (font === TITLE ? '700 ' : '600 ') + px + 'px ' + font; g.fillStyle = col; g.textAlign = align || 'center'; g.textBaseline = 'middle'; if (maxW) g.fillText(s, x, y, maxW); else g.fillText(s, x, y); }
  // brush marks: short strokes, lighter and darker, so flat colour reads as paint
  function cloud(g, x, y, s, col, r) { for (var i = 0; i < 5; i++) ell(g, x + (i - 2) * s * 0.42, y - (i % 2) * s * 0.16 - (i === 2 ? s * 0.12 : 0), s * (0.42 + r() * 0.16), s * (0.24 + r() * 0.08), col); }

  var PAINT = {};
  // ------------------------------------------------------------------ the paintings: files, fetched when a room or the list wants them
  var PICS = {}, LANG = { 'c. ': 'h. ', ' BC': ' a. C.' };
  function pic(id) {
    var p = PICS[id]; if (p) return p;
    p = PICS[id] = { img: new Image(), ok: false, bad: false, then: [] }; p.img.decoding = 'async';
    function done(ok) { p.ok = ok; p.bad = !ok; p.then.splice(0).forEach(function (f) { f(); }); }
    p.img.onload = function () { done(true); }; p.img.onerror = function () { done(false); }; p.img.src = 'art/' + id + '.webp'; return p;
  }
  function files(id) { var d = WORKS[id]; return d.k === 'photo' ? [id] : (d.o && d.o.pics) || []; }
  function loaded(id) { return files(id).every(function (f) { var p = pic(f); return p.ok || p.bad; }); }
  function when(id, fn) { var left = files(id).map(pic).filter(function (p) { return !p.ok && !p.bad; }), n = left.length; if (!n) { fn(); return; } left.forEach(function (p) { p.then.push(function () { if (!--n) fn(); }); }); }
  // a painting to fill w x h, its middle kept. One that would not load is three calm bands, so that the game can still be played
  function put(g, id, x, y, w, h) {
    var p = pic(id), k, i; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.imageSmoothingQuality = 'high';
    if (p.ok) { k = Math.max(w / p.img.naturalWidth, h / p.img.naturalHeight); g.drawImage(p.img, x + (w - p.img.naturalWidth * k) / 2, y + (h - p.img.naturalHeight * k) / 2, p.img.naturalWidth * k, p.img.naturalHeight * k); }
    else for (i = 0; i < 3; i++) { g.fillStyle = p.bad ? ['#8fb3c4', '#d9b45a', '#7d9166'][i] : '#cfc4b0'; g.fillRect(x, y + h * i / 3, w, h / 3 + 1); }
    g.restore();
  }
  PAINT.photo = function (g, w, h, r, o) { put(g, o.id, 0, 0, w, h); };
  // a copy somebody has not finished: the drawing all over, the colours as far as they got
  PAINT.sketch = function (g, w, h, r, o) {
    var i, y, x = w * 0.58; g.fillStyle = '#f1ece0'; g.fillRect(0, 0, w, h);
    g.save(); g.globalAlpha = 0.34; if ('filter' in g) g.filter = 'grayscale(1) contrast(1.7) brightness(1.25)'; put(g, o.pics[0], 0, 0, w, h); g.restore();
    g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(x, 0); for (i = 1; i <= 12; i++) { y = i / 12 * h; g.lineTo(x + (r() - 0.6) * w * 0.2, y - h / 30); g.lineTo(x + (r() - 0.6) * w * 0.2, y); } g.lineTo(0, h); g.closePath(); g.clip(); put(g, o.pics[0], 0, 0, w, h); g.restore();
  };
  PAINT.menu = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, i, k, x, y;
    g.fillStyle = C.board; g.fillRect(0, 0, w, h);
    for (i = 0; i < 6; i++) { g.fillStyle = 'rgba(236,232,220,.035)'; g.beginPath(); g.ellipse(r() * w, r() * h, (40 + r() * 60) * u, (16 + r() * 20) * u, r() * PI, 0, TAU); g.fill(); }
    text(g, 'CAF\u00c9', w * 0.36, h * 0.17, 46 * u, TITLE, C.chalk); line(g, [[w * 0.08, h * 0.3], [w * 0.64, h * 0.3]], C.chalk, 2 * u);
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
  // a poster: one of the museum's own paintings, and what is on
  PAINT.banner = function (g, w, h, r, o) {
    var m = w * 0.075, ph = h * 0.66; g.fillStyle = o.ground; g.fillRect(0, 0, w, h); put(g, o.pics[0], m, m, w - 2 * m, ph);
    text(g, tr(o.head), w / 2, m + ph + h * 0.105, w * 0.148, TITLE, o.ink || C.white, 'center', w * 0.86); text(g, tr(o.sub), w / 2, m + ph + h * 0.2, w * 0.074, SANS, o.ink || C.white, 'center', w * 0.86);
  };
  PAINT.plan = function (g, w, h, r, o) {
    var pad = w * 0.07, top = h * 0.16, sc = Math.min((w - 2 * pad) / 45.5, (h - top - pad) / 33.5), ox = (w - 45.5 * sc) / 2, oy = top, i, j, k, rm;
    var tint = { teal: '#bcd3cd', rose: '#ecd3cc', sky: '#cfdde4', ochre: '#eedcae', white: '#f1eee6', night: '#b5bbd0', sage: '#d3dcc6', butter: '#f3e7bf', forest: '#bfd0c0', stone: '#e3dccb', plaster: '#eee4d0', grey: '#d8d4ca' };
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h);
    text(g, 'BRINDLE', w / 2, h * 0.085, h * 0.075, TITLE, C.ink); g.fillStyle = C.ink; g.fillRect(w * 0.3, h * 0.13, w * 0.4, h * 0.005);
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
    text(g, 'BRINDLE', w / 2, h * 0.27, 50 * u, TITLE, '#4a3410', 'center', w * 0.8); g.fillStyle = '#4a3410'; g.fillRect(w * 0.3, h * 0.42, w * 0.4, 3 * u);
    for (i = 0; i < 4; i++) { var l = w * (0.3 + r() * 0.3); g.fillStyle = 'rgba(74,52,16,.7)'; g.fillRect(w / 2 - l / 2, h * (0.53 + i * 0.1), l, 6 * u); }
    [[16, 16], [w / u - 22, 16], [16, 234], [w / u - 22, 234]].forEach(function (p) { ell(g, p[0] * u + 3 * u, p[1] * u + 3 * u, 4 * u, 4 * u, '#6a4c18'); });
  };
  PAINT.name = function (g, w, h, r, o) {                 // the letters cut into the stone over the front door
    g.fillStyle = lg(g, 0, 0, 0, h, ['#e3dbc8', C.stone]); g.fillRect(0, 0, w, h);
    g.strokeStyle = C.stoneDark; g.lineWidth = h * 0.03; g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    text(g, 'BRINDLE MUSEUM', w / 2 + h * 0.012, h * 0.53, h * 0.44, TITLE, 'rgba(255,255,255,.6)', 'center', w * 0.88); text(g, 'BRINDLE MUSEUM', w / 2, h * 0.52, h * 0.44, TITLE, '#5d554a', 'center', w * 0.88);
  };
  // the shop's wall: four prints in one mount, or a tote bag
  PAINT.poster = function (g, w, h, r, o) {
    var m = Math.min(w, h) * 0.055, i, cw = (w - 3 * m) / 2, ch = (h - 3 * m) / 2; g.fillStyle = o.ground || C.white; g.fillRect(0, 0, w, h);
    if (o.kind === 'prints') { for (i = 0; i < 4; i++) put(g, o.pics[i], m + (i % 2) * (cw + m), m + (i >> 1) * (ch + m), cw, ch); return; }
    g.strokeStyle = C.paper; g.lineWidth = w * 0.035; g.beginPath(); g.moveTo(w * 0.36, h * 0.36); g.bezierCurveTo(w * 0.36, h * 0.1, w * 0.64, h * 0.1, w * 0.64, h * 0.36); g.stroke();
    rrect(g, w * 0.2, h * 0.34, w * 0.6, h * 0.54, w * 0.03, C.paper); put(g, o.pics[0], w * 0.29, h * 0.42, w * 0.42, h * 0.34); text(g, 'BRINDLE', w / 2, h * 0.82, w * 0.075, TITLE, C.ink, 'center', w * 0.4);
  };
  PAINT.sign = function (g, w, h, r, o) {
    var u = Math.min(w, h) / 256, cx = w / 2, cy = h / 2;
    g.fillStyle = o.ground || C.ink; g.fillRect(0, 0, w, h); g.strokeStyle = o.col || C.paper; g.fillStyle = o.col || C.paper; g.lineWidth = 12 * u; g.lineCap = 'round'; g.lineJoin = 'round';
    if (o.icon === 'coat') { g.beginPath(); g.moveTo(cx - 76 * u, cy + 50 * u); g.lineTo(cx, cy - 6 * u); g.lineTo(cx + 76 * u, cy + 50 * u); g.closePath(); g.stroke(); g.beginPath(); g.arc(cx, cy - 34 * u, 20 * u, PI * 0.5, PI * 1.9); g.stroke(); }
    else if (o.icon === 'gift') { g.strokeRect(cx - 60 * u, cy - 20 * u, 120 * u, 84 * u); g.strokeRect(cx - 72 * u, cy - 50 * u, 144 * u, 30 * u); g.beginPath(); g.moveTo(cx, cy - 50 * u); g.lineTo(cx, cy + 64 * u); g.stroke(); g.beginPath(); g.ellipse(cx - 24 * u, cy - 70 * u, 24 * u, 15 * u, 0.4, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(cx + 24 * u, cy - 70 * u, 24 * u, 15 * u, -0.4, 0, TAU); g.stroke(); }
    else if (o.icon === 'book') { g.beginPath(); g.moveTo(cx, cy - 48 * u); g.lineTo(cx, cy + 56 * u); g.moveTo(cx, cy - 48 * u); g.quadraticCurveTo(cx - 44 * u, cy - 70 * u, cx - 84 * u, cy - 50 * u); g.lineTo(cx - 84 * u, cy + 52 * u); g.quadraticCurveTo(cx - 44 * u, cy + 34 * u, cx, cy + 56 * u); g.quadraticCurveTo(cx + 44 * u, cy + 34 * u, cx + 84 * u, cy + 52 * u); g.lineTo(cx + 84 * u, cy - 50 * u); g.quadraticCurveTo(cx + 44 * u, cy - 70 * u, cx, cy - 48 * u); g.stroke(); }
    else if (o.icon === 'key') { g.beginPath(); g.arc(cx - 44 * u, cy, 30 * u, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(cx - 14 * u, cy); g.lineTo(cx + 80 * u, cy); g.moveTo(cx + 50 * u, cy); g.lineTo(cx + 50 * u, cy + 26 * u); g.moveTo(cx + 76 * u, cy); g.lineTo(cx + 76 * u, cy + 20 * u); g.stroke(); }
    else { text(g, 'i', cx, cy + 6 * u, 190 * u, TITLE, o.col || C.paper); }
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
  // the figure on it: a tulip, two leaves and a stem, s tall. One path, so nothing in it overlaps and shows darker
  function sprig(g, x, y, s, col) {
    g.fillStyle = col; g.beginPath();
    function at(a, b) { return [x + a * s, y + b * s]; } function go(a, b) { var p = at(a, b); g.moveTo(p[0], p[1]); } function to(a, b, c, d, e, f) { var p = at(a, b), q = at(c, d), k = at(e, f); g.bezierCurveTo(p[0], p[1], q[0], q[1], k[0], k[1]); }
    go(0, -0.5); to(0.1, -0.38, 0.1, -0.24, 0, -0.1); to(-0.1, -0.24, -0.1, -0.38, 0, -0.5);
    [-1, 1].forEach(function (k) {
      go(k * 0.21, -0.4); to(k * 0.27, -0.2, k * 0.17, -0.03, k * 0.015, -0.02); to(k * 0.1, -0.12, k * 0.15, -0.24, k * 0.21, -0.4);
      go(k * 0.02, 0.4); to(k * 0.04, 0.2, k * 0.16, 0.08, k * 0.34, 0.06); to(k * 0.32, 0.24, k * 0.2, 0.36, k * 0.02, 0.4);
    });
    go(-0.014, 0.02); g.lineTo(x + 0.014 * s, y + 0.02 * s); g.lineTo(x + 0.014 * s, y + 0.5 * s); g.lineTo(x - 0.014 * s, y + 0.5 * s); g.fill();
  }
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
      sprig(g, x, y, q * (o.net ? 0.62 : 0.86), dk);
      if (o.net) { g.strokeStyle = dk; g.lineWidth = q * 0.035; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(x, y - q); g.bezierCurveTo(x, y - q * 0.5, x + s * q / 2, y - q * 0.5, x + s * q / 2, y); g.stroke(); }); }      // the net: the top half of a pointed oval round each figure; the row below draws the rest
    }
  };
  PAINT.exit = function (g, w, h, r, o) {
    var u = h / 100, x = w * 0.2;
    g.fillStyle = '#3f7a5c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3 * u; g.strokeRect(5 * u, 5 * u, w - 10 * u, h - 10 * u);
    g.fillStyle = C.white; g.fillRect(x - 14 * u, 22 * u, 28 * u, 56 * u); poly(g, [[x + 22 * u, 38 * u], [x + 22 * u, 62 * u], [x + 40 * u, 50 * u]], C.white);
    text(g, tr('EXIT'), w * 0.68, h * 0.54, 40 * u, SANS, C.white, 'center', w * 0.5);
  };
  PAINT.clock = function (g, w, h, r, o) {
    var cx = w / 2, cy = h / 2, R = w * 0.5, i, a;
    g.fillStyle = C.brassDark; g.fillRect(0, 0, w, h); ell(g, cx, cy, R, R, C.brass); ell(g, cx, cy, R * 0.88, R * 0.88, C.paper);
    for (i = 0; i < 12; i++) { a = i / 12 * TAU; line(g, [[cx + Math.sin(a) * R * 0.68, cy - Math.cos(a) * R * 0.68], [cx + Math.sin(a) * R * 0.79, cy - Math.cos(a) * R * 0.79]], C.ink, R * (i % 3 ? 0.03 : 0.07)); }
    line(g, [[cx, cy], [cx - R * 0.36, cy - R * 0.24]], C.ink, R * 0.08); line(g, [[cx, cy], [cx + R * 0.16, cy - R * 0.62]], C.ink, R * 0.05); ell(g, cx, cy, R * 0.07, R * 0.07, C.brass);
  };
  function wrap(g, s, maxW) { var out = [], ln = ''; s.split(' ').forEach(function (word) { var t = ln ? ln + ' ' + word : word; if (g.measureText(t).width > maxW && ln) { out.push(ln); ln = word; } else ln = t; }); if (ln) out.push(ln); return out; }
  PAINT.panel = function (g, w, h, r, o) {                // the words by the door of a gallery: its name and a few lines about it
    var R = MAP.room[o.room], T2 = TEXTS[o.room], es = L && L.get && L.get() === 'es', px = h * 0.105, y, k, lines;
    g.fillStyle = C.paper; g.fillRect(0, 0, w, h); g.fillStyle = C.brass; g.fillRect(0, 0, w * 0.022, h);
    ell(g, w * 0.13, h * 0.13, h * 0.056, h * 0.056, C.ink); text(g, String(R.no), w * 0.13, h * 0.133, h * 0.07, SANS, C.paper);
    text(g, tr(R.name), w * 0.24, h * 0.134, h * 0.105, TITLE, C.ink, 'left', w * 0.7);
    g.fillStyle = 'rgba(35,29,36,.25)'; g.fillRect(w * 0.08, h * 0.235, w * 0.84, h * 0.004);
    do { g.font = px + 'px ' + SANS; lines = wrap(g, es ? T2[1] : T2[0], w * 0.84); px *= 0.95; } while (lines.length * px * 1.5 > h * 0.66 && px > 4);
    px /= 0.95; y = h * 0.3; for (k = 0; k < lines.length; k++) text(g, lines[k], w * 0.08, y + k * px * 1.46, px, SANS, '#4a4048', 'left', w * 0.86);
  };
  PAINT.way = function (g, w, h, r, o) {                  // a sign over a doorway: which room it leads to
    var R = MAP.room[o.room], staff = R.staff, dark = staff ? '#7c2a34' : C.ink, tag = R.no ? String(R.no) : '', px = h * 0.44, s = R.out ? tr('EXIT') : staff ? tr('Staff only') : tr(R.name), x0;
    g.fillStyle = dark; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(243,236,220,.55)'; g.lineWidth = h * 0.02; g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18);
    g.font = px + 'px ' + TITLE; var tw = Math.min(g.measureText(s).width, w * (tag ? 0.66 : 0.84)), dot = tag ? h * 0.62 : 0, gap = tag ? h * 0.16 : 0; x0 = (w - tw - dot - gap) / 2;
    if (tag) { ell(g, x0 + dot / 2, h / 2, dot / 2, dot / 2, C.brass); text(g, tag, x0 + dot / 2, h * 0.52, h * 0.4, SANS, C.paper); }
    text(g, s, x0 + dot + gap, h * 0.53, px, TITLE, C.paper, 'left', tw + 1);
  };
  PAINT.tag = function (g, w, h, r, o) {                  // the label under a painting: what it is called, who made it
    function fit(s, y, px, font, col) { do { g.font = (font === TITLE ? '700 ' : '600 ') + px + 'px ' + font; px *= 0.96; } while (g.measureText(s).width > w * 0.9 && px > 4); text(g, s, w / 2, y, px / 0.96, font, col, 'center'); }
    g.fillStyle = C.white; g.fillRect(0, 0, w, h); fit(title(o.id), h * 0.36, h * 0.38, TITLE, C.ink); fit(by(o.id), h * 0.73, h * 0.24, SANS, '#5b5158');
  };
  PAINT.gauge = function (g, w, h, r, o) {                // the little box that watches how damp a gallery is
    g.fillStyle = C.white; g.fillRect(0, 0, w, h); g.fillStyle = '#c9d6c4'; g.fillRect(w * 0.14, h * 0.18, w * 0.72, h * 0.4); text(g, (48 + Math.floor(r() * 6)) + '%', w / 2, h * 0.39, h * 0.28, SANS, C.ink); ell(g, w * 0.24, h * 0.78, w * 0.05, w * 0.05, '#5d9a6a');
  };

  // the lines on each gallery's wall text: [English, Spanish]
  var TEXTS = {
    grand: ['The big, famous ones. Look for The Starry Night, The Kiss and Sunflowers. Please stay behind the ropes.', 'Los grandes y famosos. Busca La noche estrellada, El beso y Los girasoles. No cruces los cordones.'],
    portrait: ['Five hundred years of faces, from the Mona Lisa to The Scream. Yes, their eyes follow you. So do ours.', 'Quinientos años de rostros, de La Gioconda a El grito. Sí, te siguen con la mirada. Nosotros también.'],
    land: ['Hills, skies and water, by painters who liked to work outdoors. The long one is a pond.', 'Colinas, cielos y agua, de pintores a los que les gustaba trabajar al aire libre. El cuadro largo es un estanque.'],
    court: ['Stone, bronze and daylight, with four very old pictures round the walls. Please do not climb the statue.', 'Piedra, bronce y luz natural, con cuatro obras muy antiguas en las paredes. No te subas a la estatua.'],
    antiq: ['Pots, coins, old maps and scenes from Egyptian tombs. The dog is more than three thousand years old. Good dog.', 'Vasijas, monedas, mapas antiguos y escenas de tumbas egipcias. El perro tiene más de tres mil años. Buen perro.'],
    modern: ['Circles, squares and a yellow cow. Everything here is finished. We checked.', 'Círculos, cuadrados y una vaca amarilla. Todo lo que hay aquí está terminado. Lo hemos comprobado.'],
    jewel: ['Gold, crowns and people who owned a lot of both. The Brindle Crown is the reason for the ropes.', 'Oro, coronas y gente que tenía mucho de las dos cosas. La corona Brindle es la razón de los cordones.']
  };

  // ------------------------------------------------------------------ the works
  var WORKS = {
    // posters, prints and signs
    menu: { k: 'menu', o: {}, s: 81, w: 1.6, h: 1.1, frame: 'board' },
    banner: { k: 'banner', o: { pics: ['starry'], ground: '#27408b', head: 'Masterpieces', sub: 'Eighty famous paintings' }, s: 83, w: 1.2, h: 1.7, frame: 'none' },
    banner2: { k: 'banner', o: { pics: ['pearl'], ground: '#e0a83a', ink: '#2a2230', head: 'Look closer', sub: 'Open every day' }, s: 87, w: 1.2, h: 1.7, frame: 'none' },
    cream: { k: 'banner', o: { pics: ['sunflowers'], ground: '#4f8f78', head: 'Take one home', sub: 'Posters and tubes' }, s: 88, w: 1.2, h: 1.7, frame: 'none' },
    plan: { k: 'plan', o: {}, s: 84, w: 1.9, h: 1.5, frame: 'white' },
    plaque: { k: 'plaque', o: {}, s: 85, w: 0.9, h: 0.6, frame: 'none' },
    name: { k: 'name', o: {}, s: 86, w: 3.6, h: 0.5, frame: 'none' },
    prints: { k: 'poster', o: { kind: 'prints', pics: ['wave', 'kiss', 'irises', 'circles'] }, s: 91, w: 1.3, h: 1.0, frame: 'white' },
    fern2: { k: 'poster', o: { kind: 'prints', pics: ['redfuji', 'mona', 'scream', 'bedroom'] }, s: 97, w: 1.3, h: 1.0, frame: 'white' },
    tote: { k: 'poster', o: { kind: 'tote', pics: ['mondrian'], ground: '#e2795a' }, s: 92, w: 1.0, h: 1.3, frame: 'white' },
    coats: { k: 'sign', o: { icon: 'coat', ground: '#4a5a78' }, s: 93, w: 0.6, h: 0.6, frame: 'none' },
    gift: { k: 'sign', o: { icon: 'gift', ground: '#c4873a' }, s: 94, w: 0.6, h: 0.6, frame: 'none' },
    books: { k: 'sign', o: { icon: 'book', ground: '#4f8060' }, s: 95, w: 0.6, h: 0.6, frame: 'none' },
    // the building's own: window views, glass, wallpaper and signs
    view: { k: 'view', o: { town: 1 }, s: 301, w: 1.4, h: 1.8, frame: 'none' },
    view2: { k: 'view', o: {}, s: 302, w: 1.4, h: 1.8, frame: 'none' },
    pane: { k: 'pane', o: {}, s: 303, w: 0.7, h: 0.9, frame: 'none' },
    skylight: { k: 'skylight', o: {}, s: 304, w: 1.0, h: 1.0, frame: 'none' },
    damask: { k: 'paper', o: { n: 4, a: 0.12 }, s: 305, w: 1, h: 1, frame: 'none', tile: 1 },
    ogee: { k: 'paper', o: { n: 2, a: 0.12, net: 1 }, s: 306, w: 1, h: 1, frame: 'none', tile: 1 },
    stripe: { k: 'paper', o: { kind: 'stripe', n: 5, a: 0.07 }, s: 307, w: 1, h: 1, frame: 'none', tile: 1 },
    diamond2: { k: 'paper', o: { kind: 'diamond', n: 6, a: 0.13 }, s: 308, w: 1, h: 1, frame: 'none', tile: 1 },
    walltile: { k: 'paper', o: { kind: 'tile', n: 5 }, s: 309, w: 1, h: 1, frame: 'none', tile: 1 },
    exit: { k: 'exit', o: {}, s: 310, w: 0.56, h: 0.22, frame: 'none', q: 1.6, words: 1 },
    clock: { k: 'clock', o: {}, s: 311, w: 0.6, h: 0.6, frame: 'none' },
    gauge: { k: 'gauge', o: {}, s: 312, w: 0.12, h: 0.16, frame: 'none', q: 1.6 },
    // behind the scenes
    cctv: { k: 'cctv', o: {}, s: 101, w: 2.6, h: 1.0, frame: 'black' },
    keys: { k: 'keys', o: {}, s: 102, w: 0.7, h: 0.9, frame: 'none' },
    half: { k: 'sketch', o: { pics: ['bedroom'] }, s: 103, w: 1.0, h: 0.8, frame: 'bare' },
    figure: { k: 'sketch', o: { pics: ['mona'] }, s: 104, w: 0.7, h: 1.0, frame: 'bare' },
    chart: { k: 'chart', o: {}, s: 105, w: 0.9, h: 0.7, frame: 'none' },
    notice: { k: 'notice', o: {}, s: 106, w: 1.3, h: 0.8, frame: 'wood' },
    rota: { k: 'notice', o: {}, s: 107, w: 1.2, h: 0.8, frame: 'wood' },
    safety: { k: 'safety', o: {}, s: 108, w: 0.7, h: 0.7, frame: 'none' },
    wet: { k: 'wet', o: {}, s: 109, w: 0.5, h: 0.5, frame: 'none' },
    fresh: { k: 'sketch', o: { pics: ['starry'] }, s: 111, w: 1.0, h: 0.8, frame: 'bare' },
    staffkey: { k: 'sign', o: { icon: 'key', ground: '#4a5058' }, s: 110, w: 0.4, h: 0.4, frame: 'none' }
  };

  Object.keys(WP.PAINTINGS).forEach(function (id) {
    var p = WP.PAINTINGS[id]; WORKS[id] = { k: 'photo', o: { id: id }, s: 1, title: p[0], es: p[1], by: p[2], yr: p[3], w: p[4], h: p[5], frame: p[6], copy: !!p[7] };
    WORKS['tag-' + id] = { k: 'tag', o: { id: id }, s: 1, w: Math.max(0.56, Math.min(0.84, p[4] * 0.62)), h: 0.18, frame: 'none', q: 1.8, words: 1 };
  });
  function es() { return L && L.get && L.get() === 'es'; }
  function title(id) { var d = WORKS[id]; return es() && d.es ? d.es : d.title; }
  function by(id) { var d = WORKS[id], y = d.yr; if (es()) Object.keys(LANG).forEach(function (k) { y = y.replace(k, LANG[k]); }); return tr(d.by) + ', ' + y; }

  Object.keys(TEXTS).forEach(function (id, i) { WORKS['panel-' + id] = { k: 'panel', o: { room: id }, s: 400 + i, w: 1.0, h: 0.8, frame: 'none', q: 1.6, words: 1 }; });
  MAP.ROOMS.forEach(function (R, i) { WORKS['way-' + R.id] = { k: 'way', o: { room: R.id }, s: 420 + i, w: 1.7, h: 0.3, frame: 'none', q: 1.5, words: 1 }; });
  ['menu', 'banner', 'banner2', 'cream', 'plan', 'wet', 'name'].forEach(function (id) { WORKS[id].words = 1; });

  // ------------------------------------------------------------------ the sheets
  var sheets = {}, LINEN = '#c9bda6', EDGE = { gold: C.gold, wood: C.wood, black: '#201c22', white: '#f2efe8', board: C.wood, stone: C.stone, none: null, bare: '#e9e2d2' };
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
    var c = this.canvas = document.createElement('canvas'); c.width = this.w; c.height = this.h; var g = c.getContext('2d'); g.fillStyle = LINEN; g.fillRect(0, 0, c.width, c.height);      // bare linen until it is painted
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 16, 16);                          // whiteAt(): every plain wall, ceiling and frame in the room takes its colour through this patch, so it must be white
    var t = this.texture = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return this;
  };
  Sheet.prototype.uv = function (u) { return { u0: (u.x + 0.5) / this.w, u1: (u.x + u.pw - 0.5) / this.w, v0: 1 - (u.y + u.ph - 0.5) / this.h, v1: 1 - (u.y + 0.5) / this.h }; };
  Sheet.prototype.whiteAt = function () { return [6 / this.w, 1 - 6 / this.h]; };
  // A picture with no frame has its own edge run on into the margin. It is drawn on a small canvas first and laid down from there: copying the sheet onto itself
  // makes the browser duplicate all of it, several times a picture, and that alone was half the time the museum took to open
  var spare = null;
  Sheet.prototype.draw = function (u) {
    var g = this.canvas.getContext('2d'), d = u.def, e = d.frame === 'none' ? null : EDGE[d.frame], x = u.x, y = u.y, w = u.pw, h = u.ph, c, s;
    if (e || d.tile) {
      g.save(); g.setTransform(1, 0, 0, 1, x, y); g.globalAlpha = 1;
      g.beginPath(); g.rect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); g.clip();
      if (e) { g.fillStyle = e; g.fillRect(-PAD, -PAD, w + 2 * PAD, h + 2 * PAD); g.beginPath(); g.rect(0, 0, w, h); g.clip(); }          // the frame's colour runs round the picture, so nothing foreign bleeds in when it is drawn small
      draw(u.id, g, w, h); g.restore(); return;
    }
    c = spare = spare || document.createElement('canvas'); c.width = w; c.height = h; s = c.getContext('2d'); s.fillStyle = LINEN; s.fillRect(0, 0, w, h); draw(u.id, s, w, h);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, x, y);
    [[0, -PAD, 0], [w - 1, w, 0], [0, -PAD, h - 1], [w - 1, w, h - 1]].forEach(function (q) { g.drawImage(c, q[0], q[2], 1, 1, x + q[1], y + (q[2] ? h : -PAD), PAD, PAD); });
    g.drawImage(c, 0, 0, w, 1, x, y - PAD, w, PAD); g.drawImage(c, 0, h - 1, w, 1, x, y + h, w, PAD); g.drawImage(c, 0, 0, 1, h, x - PAD, y, PAD, h); g.drawImage(c, w - 1, 0, 1, h, x + w, y, PAD, h); g.restore();
  };
  // blank(): show the sheet as it stands, white where nothing is painted yet: the walls look right and the pictures follow
  Sheet.prototype.blank = function () { if (this.blanked || !this.items.length) return; this.blanked = true; this.pack(); this.texture.needsUpdate = true; };
  // paint(n): draw up to n more works (all that are left without n); true once the sheet is finished
  Sheet.prototype.paint = function (n) {
    if (this.done >= this.items.length) return true;
    this.pack(); n = n || 1e9;
    while (n-- > 0 && this.done < this.items.length) {
      (function (sh, u) { sh.draw(u); if (!loaded(u.id)) { sh.late = (sh.late || 0) + 1; when(u.id, function () { sh.late--; sh.draw(u); sh.fresh(); }); } })(this, this.items[this.done++]);
    }
    if (this.done < this.items.length) return false;
    this.texture.needsUpdate = true; return true;
  };
  // a painting came in after the sheet was shown: send the sheet again once a few have, not for every one
  Sheet.prototype.fresh = function () { var sh = this; if (sh.soon) return; sh.soon = setTimeout(function () { sh.soon = 0; sh.texture.needsUpdate = true; }, sh.late ? 350 : 30); };
  function draw(id, g, w, h) { var d = WORKS[id]; PAINT[d.k](g, w, h, rng(d.s), d.o || {}); }
  function repaint() {
    Object.keys(sheets).forEach(function (k) {
      var sh = sheets[k], hit = false;                                             // what is not painted yet will be, with the right words
      sh.items.slice(0, sh.done).forEach(function (u) { if (u.def.words) { sh.draw(u); hit = true; } }); if (hit && sh.done >= sh.items.length) sh.texture.needsUpdate = true;
    });
  }
  // one work at a time while nothing else is going on; false when every sheet is finished
  function warm() { for (var k in sheets) if (sheets[k].w && sheets[k].done < sheets[k].items.length) { sheets[k].paint(1); return true; } return false; }

  var ART = WP.ART = { WORKS: WORKS, C: C, PAINT: PAINT, rng: rng, density: 300, sheets: sheets, repaint: repaint, warm: warm, draw: draw, when: when, loaded: loaded, title: title, by: by,
    busy: function () { return Object.keys(PICS).filter(function (k) { return !PICS[k].ok && !PICS[k].bad; }).length; },       // for tests: how many files are still on their way
   
    sheet: function (name) { return sheets[name] || (sheets[name] = new Sheet(name)); } };
})();
