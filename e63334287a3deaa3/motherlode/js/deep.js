/*
 * Idle Mine Tycoon: what is buried in the rock beside the mine. On a computer the mine is a narrow column in a wide screen, and the
 * rest was one tile over and over. Drawn in code like everything in art.js: thick dark outlines, round shapes, the mine's own colours.
 *
 * MLDeep.draw(g, o)  the layers of rock, the finds and the depth marks. o: { m, id, pal, left, right, top, bot, x0, x1 (the mine's
 *                    own column, kept free), row (a shaft's height), k (screen pixels per unit), t, calm (nothing moves), low (the
 *                    low graphics setting), ore(i) (the ore of row i), trees (where roots hang), rows (shafts built),
 *                    hit(x, y, w, h, fn), tap(x, y) (an animal was clicked) }
 * MLDeep.at(id, cx, cy)  what is in a place of the grid ('' = nothing). The same mine always has the same finds.
 *
 * A find that stands still is drawn once to its own small canvas and copied from there; only animals, pools and lights move.
 */
(function () {
  'use strict';
  var A = window.MLArt, INK = A.INK, PI2 = Math.PI * 2;
  var CW = 196;                                            // the finds stand on a loose grid, this wide and one shaft high
  // what lies where, by mine. The order matters: neighbours are 3 and 5 places apart in the list, so the same thing is never side by side.
  var KINDS = {
    sunny: ['skull', 'geode', 'mole', 'shell', 'pool', 'bone', 'worm', 'chest', 'stones', 'fish', 'geode'],
    ruby: ['geode', 'bone', 'mole', 'stones', 'skull', 'geode', 'chest', 'shell', 'eyes', 'fish', 'geode'],
    frost: ['ice', 'fish', 'pool', 'geode', 'ice', 'eyes', 'skull', 'chest', 'ice', 'shell', 'stones'],
    cinder: ['lava', 'bone', 'geode', 'eyes', 'stones', 'lava', 'skull', 'chest', 'geode', 'lava', 'fish'],
    comet: ['meteor', 'shroom', 'geode', 'eyes', 'meteor', 'stones', 'shroom', 'chest', 'geode', 'pool', 'meteor'],
    prism: ['geode', 'shroom', 'pool', 'ice', 'eyes', 'geode', 'shell', 'shroom', 'chest', 'ice', 'geode']
  };
  function hash(id, x, y) { var h = id.length * 131 + id.charCodeAt(0) * 17; h = Math.imul(h ^ x * 374761393, 668265263); h = Math.imul(h ^ h >>> 13 ^ y * 1274126177, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function at(id, cx, cy) {
    var l = KINDS[id] || KINDS.sunny; if (cy < 0 || hash(id, cx, cy) > 0.66) return '';
    var k = l[(((cx * 3 + cy * 5 + id.length) % l.length) + l.length) % l.length];
    return cy === 0 && k === 'pool' ? 'stones' : k;
  }

  // ---------------------------------------------------------------- shapes
  function ink(c, fill, lw) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
  // a hollow with a soft uneven edge, like something dug out of the rock
  function blob(c, w, h, R) {
    var n = 9, p = []; for (var i = 0; i < n; i++) { var a = i / n * PI2, r = 0.84 + R() * 0.24; p.push([Math.cos(a) * w * r, Math.sin(a) * h * r]); }
    c.beginPath(); for (i = 0; i < n; i++) { var q = p[i], s = p[(i + 1) % n], mx = (q[0] + s[0]) / 2, my = (q[1] + s[1]) / 2; if (!i) { var z = p[n - 1]; c.moveTo((z[0] + q[0]) / 2, (z[1] + q[1]) / 2); } c.quadraticCurveTo(q[0], q[1], mx, my); }
    c.closePath();
  }
  function hollow(c, pal, w, h, R) {
    blob(c, w, h, R); var g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, A.shade(pal.tunnel, -0.15)); g.addColorStop(1, pal.tunnel2); ink(c, g, 4);
  }
  function shard(c, x, y, a, s, col, hi) {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-7 * s, 4); c.lineTo(-7 * s, -18 * s); c.lineTo(0, -30 * s); c.lineTo(7 * s, -18 * s); c.lineTo(7 * s, 4); c.closePath(); ink(c, col, 3);
    c.beginPath(); c.moveTo(-7 * s, -18 * s); c.lineTo(0, -30 * s); c.lineTo(-1, -16 * s); c.lineTo(-1, 3); c.lineTo(-7 * s, 3); c.closePath(); ink(c, hi); c.restore();
  }
  function stone(c, x, y, r, col, R) {
    c.save(); c.translate(x, y); blob(c, r * 1.15, r * 0.86, R); ink(c, col, 3.5);
    c.beginPath(); c.ellipse(-r * 0.3, -r * 0.36, r * 0.42, r * 0.2, -0.35, 0, PI2); ink(c, A.shade(col, 0.28)); c.restore();
  }
  function BONE(pal) { return A.mix(A.shade(pal.rock[0], 0.62), '#fff3d6', 0.5); }

  // the finds that stand still, each drawn round (0, 0) and at most about 150 by 110
  var STILL = {
    stones: function (c, pal, R) { var b = pal.rock; stone(c, -30, 12, 26, b[2], R); stone(c, 26, 16, 20, b[3], R); stone(c, 2, -14, 24, b[1], R); stone(c, 48, -8, 9, b[2], R); },
    shell: function (c, pal) {                              // an ammonite
      var b = BONE(pal); c.rotate(-0.3); c.beginPath(); c.arc(0, 0, 36, 0, PI2); ink(c, b, 4);
      c.strokeStyle = A.shade(pal.rock[2], -0.1); c.lineWidth = 3; for (var i = 0; i < 17; i++) { var a = i / 17 * PI2; c.beginPath(); c.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); c.lineTo(Math.cos(a + 0.12) * 33, Math.sin(a + 0.12) * 33); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); for (var t = 0; t <= 1; t += 0.02) { var r = 34 * Math.pow(1 - t, 0.9) + 1, u = t * PI2 * 2.4; c.lineTo(Math.cos(u) * r, Math.sin(u) * r); } c.stroke();
    },
    bone: function (c, pal, R) {
      var b = BONE(pal);
      [[0, 4, -0.35, 1], [-34, 28, 0.7, 0.55], [42, -22, 1.1, 0.5]].forEach(function (k) {
        c.save(); c.translate(k[0], k[1]); c.rotate(k[2]); c.scale(k[3], k[3]);
        c.beginPath(); c.moveTo(-34, -7); c.lineTo(34, -7); c.arc(44, -9, 11, Math.PI * 0.9, Math.PI * 2.4); c.arc(44, 9, 11, -Math.PI * 0.4, Math.PI * 1.1); c.lineTo(-34, 7); c.arc(-44, 9, 11, -0.1, Math.PI * 1.4); c.arc(-44, -9, 11, Math.PI * 0.6, Math.PI * 2.1); c.closePath(); ink(c, b, 4 / Math.sqrt(k[3]));
        c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-28, -4, 50, 3); c.restore();
      });
    },
    skull: function (c, pal) {                              // some old lizard, in profile
      var b = BONE(pal), d = A.shade(pal.tunnel, 0.05);
      c.beginPath(); c.moveTo(-52, -8); c.quadraticCurveTo(-46, -36, -10, -36); c.quadraticCurveTo(12, -34, 26, -20); c.quadraticCurveTo(54, -18, 58, 0); c.lineTo(54, 8); c.lineTo(-22, 10); c.quadraticCurveTo(-46, 12, -52, -8); c.closePath(); ink(c, b, 4);
      c.beginPath(); c.moveTo(-34, 16); c.lineTo(48, 14); c.quadraticCurveTo(52, 24, 38, 28); c.lineTo(-18, 32); c.quadraticCurveTo(-38, 32, -34, 16); c.closePath(); ink(c, b, 4);
      c.beginPath(); for (var i = 0; i < 6; i++) { var x = 48 - i * 11; c.moveTo(x - 4, 8.5); c.lineTo(x, 17); c.lineTo(x + 4, 8); } ink(c, '#fff', 2);
      c.beginPath(); c.ellipse(-12, -16, 11, 10, 0, 0, PI2); ink(c, d, 3); c.beginPath(); c.ellipse(42, -7, 5, 4, 0.4, 0, PI2); ink(c, d); c.beginPath(); c.ellipse(-36, -10, 5, 9, 0.2, 0, PI2); ink(c, d);
    },
    fish: function (c, pal) {                               // a fish fossil on its slab
      var b = BONE(pal); c.beginPath(); c.moveTo(-68, -22); c.quadraticCurveTo(-30, -38, 40, -30); c.quadraticCurveTo(72, -26, 68, 6); c.quadraticCurveTo(62, 34, 8, 32); c.quadraticCurveTo(-60, 36, -68, -22); c.closePath(); ink(c, A.shade(pal.rock[2], -0.05), 4);
      c.strokeStyle = b; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-4, -8, 26, -2); c.stroke();
      c.lineWidth = 3; for (var i = 0; i < 7; i++) { var x = -26 + i * 7.5, h = 16 - Math.abs(i - 4) * 2.4; c.beginPath(); c.moveTo(x, -3); c.lineTo(x - 5, -3 - h); c.moveTo(x, -3); c.lineTo(x - 5, -3 + h); c.stroke(); }
      c.beginPath(); c.moveTo(26, -14); c.quadraticCurveTo(50, -10, 52, 0); c.quadraticCurveTo(46, 10, 26, 10); c.closePath(); ink(c, b); c.beginPath(); c.arc(38, -3, 3.4, 0, PI2); ink(c, INK);
      c.beginPath(); c.moveTo(-38, 0); c.lineTo(-56, -14); c.lineTo(-51, 0); c.lineTo(-56, 14); c.closePath(); ink(c, b);
    },
    chest: function (c, pal) {                              // half sunk in the rock
      c.rotate(-0.16); c.beginPath(); c.moveTo(-40, -14); c.lineTo(-36, -40); c.quadraticCurveTo(-34, -50, -24, -50); c.lineTo(24, -50); c.quadraticCurveTo(34, -50, 36, -40); c.lineTo(40, -14); c.closePath(); ink(c, '#b46c36', 4);   // the lid, open towards the back
      c.beginPath(); c.moveTo(-31, -16); c.lineTo(-29, -38); c.lineTo(29, -38); c.lineTo(31, -16); c.closePath(); ink(c, '#4a2614');
      [[-20, -22, '#ffd21f'], [2, -26, '#ffe77a'], [20, -21, '#ffd21f'], [-6, -19, '#ffb21f']].forEach(function (k) { c.beginPath(); c.arc(k[0], k[1], 9, 0, PI2); ink(c, k[2], 3); });
      A.rr(c, -38, -16, 76, 40, 6); ink(c, '#9a5a2c', 4); c.fillStyle = '#7d4522'; c.fillRect(-34, 4, 68, 3);
      [-26, 26].forEach(function (x) { c.beginPath(); c.rect(x - 4, -16, 8, 40); ink(c, '#ffc53a', 2.5); }); A.rr(c, -8, -12, 16, 16, 4); ink(c, '#ffe14a', 3); c.beginPath(); c.arc(0, -5, 2.6, 0, PI2); ink(c, INK);
    },
    geode: function (c, pal, R, ore) {                      // a hollow with a cluster of what this depth is mined for growing in it
      hollow(c, pal, 58, 40, R); c.save(); blob(c, 56, 38, A.rnd(5)); c.clip();
[[-42, 16, -0.85, 0.9], [44, 14, 0.85, 0.85], [-27, 27, -0.42, 1.2], [30, 27, 0.45, 1.1], [-9, 33, -0.12, 1.75], [14, 33, 0.2, 1.4], [2, 38, 0.02, 1]].forEach(function (q, i) { shard(c, q[0], q[1], q[2], q[3] * (0.92 + R() * 0.2), i % 2 ? ore.col : A.shade(ore.col, -0.2), A.mix(ore.col, ore.hi, 0.6)); });
      c.restore();
    },
    ice: function (c, pal, R) { [[-34, 18, -0.55, 1], [30, 20, 0.5, 1.05], [-14, 22, -0.18, 1.5], [12, 24, 0.16, 1.25], [46, 24, 0.9, 0.7]].forEach(function (k, i) { shard(c, k[0], k[1], k[2], k[3], i % 2 ? '#a9e6ff' : '#7fd0ff', '#eafaff'); }); },
    meteor: function (c, pal, R) {
      stone(c, 0, 0, 36, '#8b7fb0', R); [[-10, 6, 9], [14, -6, 7], [8, 16, 5], [-20, -12, 4]].forEach(function (k) { c.beginPath(); c.arc(k[0], k[1], k[2], 0, PI2); ink(c, '#6a5f90', 2.5); });
      c.strokeStyle = '#ffd86a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -24); c.lineTo(4, -14); c.lineTo(-1, -4); c.moveTo(4, -14); c.lineTo(13, -18); c.stroke();
    },
    pool: function (c, pal, R) { hollow(c, pal, 62, 38, R); }, lava: function (c, pal, R) { hollow(c, pal, 60, 38, R); },
    shroom: function (c, pal, R) {
      hollow(c, pal, 58, 40, R); [[-24, 26, 0.8, '#7dffcf'], [22, 27, 0.9, '#8fd0ff'], [-2, 28, 1.25, '#ff9ae0']].forEach(function (k) {
        c.save(); c.translate(k[0], k[1]); c.scale(k[2], k[2]); A.rr(c, -4, -20, 8, 20, 4); ink(c, '#fff3e0', 2.5); c.beginPath(); c.moveTo(-15, -17); c.quadraticCurveTo(-13, -36, 0, -36); c.quadraticCurveTo(13, -36, 15, -17); c.closePath(); ink(c, k[3], 3);
        c.fillStyle = 'rgba(255,255,255,.75)'; [[-6, -26, 2.6], [4, -29, 2], [7, -21, 1.8]].forEach(function (d) { c.beginPath(); c.arc(d[0], d[1], d[2], 0, PI2); c.fill(); }); c.restore();
      });
    },
    eyes: function (c, pal, R) { hollow(c, pal, 50, 32, R); }, mole: function (c, pal, R) { hollow(c, pal, 56, 40, R); },
    worm: function (c, pal, R) { c.beginPath(); c.moveTo(-72, 18); c.quadraticCurveTo(-30, -26, 4, 4); c.quadraticCurveTo(30, 30, 70, -10); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 30; c.stroke(); c.strokeStyle = A.shade(pal.tunnel, -0.05); c.lineWidth = 23; c.stroke(); }
  };
  var SINK = { stones: 0.25, shell: 0.3, bone: 0.26, skull: 0.24, fish: 0.3, chest: 0.12, geode: 0.12, ice: 0.12, meteor: 0.16 };   // how much of the rock's colour lies over a find, so the mine stays the brightest thing on screen

  var made = {}, madeN = 0, KW = 176, KH = 136;
  function sprite(kind, id, pal, seed, k, ore) {
    k = Math.max(0.5, Math.min(2.5, Math.ceil(k * 4) / 4)); var key = kind + id + seed + '|' + k + (kind === 'geode' ? ore.col : '');
    if (made[key]) return made[key];
    if (madeN > 90) { made = {}; madeN = 0; }
    var cv = document.createElement('canvas'); cv.width = Math.round(KW * k); cv.height = Math.round(KH * k);
    var c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, cv.width / 2, cv.height / 2); c.save(); STILL[kind](c, pal, A.rnd(seed * 7919 + 101), ore); c.restore();
    if (SINK[kind]) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = SINK[kind]; c.fillStyle = pal.rock[1]; c.fillRect(-KW, -KH, KW * 2, KH * 2); }
    madeN++; return (made[key] = cv);
  }

  // ---------------------------------------------------------------- what moves
  var hid = {};                                             // finds that were just clicked: key -> when an animal is back, or a still find has stopped shaking
  var DUST = { pool: ['#4fc3ff', '#dff6ff'], lava: ['#ff7a1f', '#ffe14a'], ice: ['#cfefff', '#8fd3f5'], shroom: ['#96ffdc', '#e9fff7'], bone: ['#f3e7cf'], skull: ['#f3e7cf'], fish: ['#f3e7cf'], shell: ['#f3e7cf'] };   // what flies off a clicked find; the rest give dust
  var SHAKE = 0.5, WET = { pool: 1, lava: 1 };              // (seconds; and what splashes instead of shaking)
  function shake(left) { return left > 0 && left < SHAKE ? Math.sin(left * 48) * 0.13 * left / SHAKE : 0; }
  function blink(t, s) { var u = (t + s * 7) % 4.2; return u < 0.14 ? 0.1 : 1; }
  function eye(c, x, y, r, open, look, col) { c.beginPath(); c.ellipse(x, y, r, Math.max(1.4, r * open), 0, 0, PI2); ink(c, col || '#fff', 2.5); if (open > 0.5) { c.beginPath(); c.arc(x + look * r * 0.4, y, r * 0.48, 0, PI2); ink(c, INK); } }
  var LIVE = {
    eyes: function (c, o, s, up, id) {
      var b = blink(o.t, s) * up, look = Math.sin(o.t * 0.7 + s * 9), col = id === 'cinder' ? '#ffb35a' : id === 'comet' ? '#b7ffd8' : '#fff';
      if (up > 0.05) { eye(c, -13, 0, 9, b, look, col); eye(c, 13, 0, 9, b, look, col); if (id === 'comet') eye(c, 0, -16, 7, b, look, col); }
    },
    mole: function (c, o, s, up) {
      c.save(); c.beginPath(); c.rect(-50, -60, 100, 86); c.clip(); c.translate(0, 26 + (1 - up) * 62 + Math.sin(o.t * 2 + s * 6) * 1.5);
      c.beginPath(); c.moveTo(-25, 14); c.quadraticCurveTo(-28, -36, 0, -38); c.quadraticCurveTo(28, -36, 25, 14); c.closePath(); ink(c, '#6b5a78', 3.5);
      c.beginPath(); c.ellipse(0, -8, 13, 10, 0, 0, PI2); ink(c, '#e9c9b0'); c.beginPath(); c.ellipse(0, -14, 6, 4.6, 0, 0, PI2); ink(c, '#ff7f9e', 2.5);
      c.beginPath(); c.arc(-10, -23, 3, 0, PI2); c.arc(10, -23, 3, 0, PI2); ink(c, INK); c.beginPath(); c.arc(0, -8, 4, 0.2, Math.PI - 0.2); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.moveTo(-23, -29); c.quadraticCurveTo(-20, -50, 0, -50); c.quadraticCurveTo(20, -50, 23, -29); c.closePath(); ink(c, '#ffcf33', 3.5); c.beginPath(); c.arc(0, -38, 5.5, 0, PI2); ink(c, '#fffbe0', 2.5);
      [-22, 22].forEach(function (x) { c.beginPath(); c.ellipse(x, 2, 9, 7, 0, 0, PI2); ink(c, '#f2b7a4', 3); }); c.restore();
    },
    worm: function (c, o, s, up) {
      if (up < 0.05) return; var w = Math.sin(o.t * 2.4 + s * 5) * 4;
      c.lineCap = 'round'; c.beginPath(); c.moveTo(-46, 1); c.quadraticCurveTo(-24, -14 + w * 0.4, 0, 2); c.strokeStyle = INK; c.lineWidth = 19; c.stroke(); c.strokeStyle = '#ff9db4'; c.lineWidth = 13; c.stroke();
      c.strokeStyle = 'rgba(200,70,110,.5)'; c.lineWidth = 2; [-34, -24, -13].forEach(function (x) { c.beginPath(); c.moveTo(x, -11); c.lineTo(x + 2, 1); c.stroke(); });
      eye(c, -2, -3, 4.4, blink(o.t, s), 0.4); eye(c, 7, -1, 4.4, blink(o.t, s), 0.4);
    },
    pool: function (c, o, s, up, id) { liquid(c, o, s, id === 'comet' ? '#7dffcf' : id === 'prism' ? '#5fe9e0' : '#4fc3ff', '#dff6ff'); if (!o.calm) { var u = (o.t * 0.5 + s) % 1; c.beginPath(); c.arc(8, -24 + u * u * 34, 2.6 * (1 - u * 0.3), 0, PI2); ink(c, '#dff6ff'); } },
    lava: function (c, o, s) { liquid(c, o, s, '#ff7a1f', '#ffe14a'); glow(c, 0, 8, 58, '255,130,40', 0.32 + 0.08 * Math.sin(o.t * 2 + s * 6)); if (!o.calm) { var u = (o.t * 0.6 + s) % 1; c.beginPath(); c.arc(-16 + s * 30, 14 - u * 12, 5 * Math.sin(u * Math.PI), 0, PI2); ink(c, '#ffd21f'); } },
    shroom: function (c, o, s) { glow(c, 0, 4, 52, '150,255,220', 0.26 + 0.1 * Math.sin(o.t * 1.3 + s * 8)); }
  };
  function glow(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function liquid(c, o, s, col, hi) {
    c.beginPath(); c.moveTo(-46, 10); for (var x = -46; x <= 46; x += 11.5) c.lineTo(x, 9 + Math.sin(o.t * 2 + x * 0.09 + s * 6) * 1.6); c.quadraticCurveTo(38, 28, 0, 29); c.quadraticCurveTo(-38, 28, -46, 10); c.closePath(); ink(c, col, 3);
    c.beginPath(); c.moveTo(-26, 15); c.lineTo(-6, 15); c.moveTo(12, 20); c.lineTo(22, 20); c.strokeStyle = hi; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
  }

  // ---------------------------------------------------------------- the whole of it
  // Layers: wide wavy bands, a little lighter and darker in turn, and everything darker the deeper it is.
  function layers(g, o) {
    var H = o.row * 1.35, a = Math.max(0, Math.floor(o.top / H) - 1), b = Math.ceil(o.bot / H);
    for (var i = a; i <= b; i++) {
      var y = i * H + 74, wave = function (yy, p) { for (var x = o.left; x <= o.right + 44; x += 44) g.lineTo(x, yy + Math.sin(x * 0.007 + p) * 20 + Math.sin(x * 0.019 + p * 2.3) * 8); };
      g.beginPath(); g.moveTo(o.left, y); wave(y, i * 1.7); g.lineTo(o.right + 44, y + H * 0.52); for (var x = o.right + 44; x >= o.left; x -= 44) g.lineTo(x, y + H * 0.52 + Math.sin(x * 0.006 + i * 2.9) * 18); g.closePath();
      g.fillStyle = i % 2 ? 'rgba(255,240,210,.10)' : 'rgba(30,10,50,.13)'; g.fill();
    }
    var d = g.createLinearGradient(0, 0, 0, o.row * 11); d.addColorStop(0, 'rgba(26,8,44,0)'); d.addColorStop(1, 'rgba(26,8,44,.42)'); g.fillStyle = d; g.fillRect(o.left, Math.max(0, o.top), o.right - o.left, Math.max(0, o.bot - Math.max(0, o.top)));
  }
  function roots(g, o, x, s) {
    g.save(); g.translate(x, 2); g.lineCap = 'round';
    [[-30, 44, 5], [-10, 70, 6], [14, 58, 6], [36, 36, 5], [2, 34, 4]].forEach(function (r, i) {
      [[INK, 5], [A.mix(o.pal.dirt, '#5a3418', 0.55), 0]].forEach(function (p) { g.strokeStyle = p[0]; g.lineWidth = r[2] * s + p[1]; g.beginPath(); g.moveTo(r[0] * 0.2, 0); g.quadraticCurveTo(r[0] * 0.3 + (i % 2 ? 9 : -9), r[1] * 0.5, r[0], r[1] * s); g.stroke(); });
    });
    g.restore();
  }
  function draw(g, o) {
    layers(g, o);
    var wide = Math.max(o.x0 - o.left, o.right - o.x1) * o.k; if (wide < 70) return;                    // a phone held upright: the mine fills the screen
    if (o.trees && o.top < 90) o.trees.forEach(function (x) { if ((x < o.x0 - 50 || x > o.x1 + 50) && x > o.left - 60 && x < o.right + 60) roots(g, o, x, 0.9); });
    var y0 = Math.max(0, Math.floor(o.top / o.row) - 1), y1 = Math.ceil(o.bot / o.row), c0 = Math.floor(o.left / CW) - 1, c1 = Math.ceil(o.right / CW);
    for (var cy = y0; cy <= y1; cy++) for (var cx = c0; cx <= c1; cx++) {
      var kind = at(o.id, cx, cy); if (!kind) continue;
      var h1 = hash(o.id, cx + 91, cy + 7), h2 = hash(o.id, cx + 13, cy + 57), x = (cx + 0.5) * CW + (h1 - 0.5) * 46, y = (cy + 0.5) * o.row + (h2 - 0.5) * 40 + (cy ? 0 : 26);
      if (x > o.x0 - 150 && x < o.x1 + 86) continue;                                                      // the mine's own place
      var s = 0.82 + h1 * 0.22, live = LIVE[kind], animal = kind === 'mole' || kind === 'eyes' || kind === 'worm', flip = h2 > 0.5 && kind !== 'chest' ? -1 : 1;
      var key = o.id + cx + ',' + cy, back = o.calm ? 0 : hid[key] || 0;
      g.save(); g.translate(x, y); g.scale(s * flip, s); if (!animal && !live) g.rotate((h2 - 0.5) * 0.5); if (back && !animal && !WET[kind]) g.rotate(shake(back - o.t));
      g.drawImage(sprite(kind, o.id, o.pal, Math.floor(h1 * 3), o.k * s, o.ore(cy)), -KW / 2, -KH / 2, KW, KH);
      var up = !back ? 1 : o.t < back - 0.25 ? Math.max(0, 1 - (o.t - (back - 3)) / 0.12) : Math.min(1, (o.t - (back - 0.25)) / 0.25); if (back && o.t > back + 0.1) delete hid[key];
      if (live) live(g, o, h1, up, o.id);
      g.restore();
      if (o.hit) (function (key, x, y, kind, wait, ore) { o.hit(x - 46, y - 38, 92, 76, function () { if (hid[key]) return; hid[key] = o.t + wait; o.tap(x, y, kind, DUST[kind] || (kind === 'geode' ? [ore.col, '#ffffff'] : null)); }); })(key, x, y, kind, animal ? 3 : SHAKE, o.ore(cy));
    }
    // how deep each shaft is, on the lift's side
    if ((o.x0 - o.left) * o.k > 130) for (var i = Math.max(0, y0); i <= Math.min(y1, o.rows - 1); i++) {
      var ry = i * o.row + 86; g.globalAlpha = 0.8; A.text(g, (i + 1) * 40 + ' m', o.x0 - 30, ry, 16, '#fff', 'right'); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(o.x0 - 22, ry); g.lineTo(o.x0 - 8, ry); g.stroke();
    }
  }
  window.MLDeep = { draw: draw, at: at, KINDS: KINDS };
})();
