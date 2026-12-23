/*
 * The auction house on 72nd Street, outside (js/story/m05.js, The Golden Gull). Two sets in one frame: x = 0 is its door, z = 0 the front wall, +z out into the street, +x west.
 *   RP.Sets.get('auction')      the arrival: banners, carpet and ropes, the board with today's sale, cars that wait; and round the back, on 71st Street, the loading bay
 *                               Places: door, board, kerb, bay (outside its shutter), dock
 *   RP.Sets.get('auctionroof')  the roof, 53.5 m up: the skylight, the stairs' little house, air plant to hide behind, and a folding chair where somebody has been waiting
 *                               Places (with their height): roof, parapet, skylight, rope, stairs. 'door' 'auction.skylight' true slides its pane open, a new start shuts it
 * What happens inside is the Rooms' part.
 */
(function () {
  'use strict';
  var Y = RP.Yard, G3 = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2, SERIF = 'Georgia, "Times New Roman", serif', FN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';
  var BRASS = Y.rgb('#b8923f'), WINE = Y.rgb('#6d1220'), BLK = mk.BLACK, GAL = mk.GALV, IV = Y.rgb('#ece6d6'), LEAF = Y.rgb('#35562c'), GREY = Y.rgb('#8b9094');
  function text(c, s, x, y, size, col, o) { o = o || {}; c.font = (o.w || 700) + ' ' + size + 'px ' + (o.f || SERIF); c.fillStyle = col; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  function gull(c, x, y, k, col) { c.strokeStyle = col; c.lineWidth = 7 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 44 * k, y - 8 * k); c.quadraticCurveTo(x - 20 * k, y - 34 * k, x, y); c.quadraticCurveTo(x + 20 * k, y - 34 * k, x + 44 * k, y - 8 * k); c.stroke(); }
  Y.pic('aucname', 640, 90, function (c, w, h) { c.fillStyle = '#1b1614'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8923f'; c.lineWidth = 4; c.strokeRect(7, 7, w - 14, h - 14); text(c, 'YORK AVENUE AUCTIONS', w / 2, h / 2 + 3, 46, '#e3c98a', { max: 590 }); });
  Y.pic('aucflag', 128, 384, function (c, w, h) { c.fillStyle = '#6d1220'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9b769'; c.lineWidth = 4; c.strokeRect(9, 9, w - 18, h - 18); gull(c, w / 2, 86, 1, '#e7cd8d'); text(c, 'THE', w / 2, 140, 22, '#f1e6cc'); text(c, 'GOLDEN', w / 2, 172, 27, '#f1e6cc', { max: 100 }); text(c, 'GULL', w / 2, 206, 36, '#f1e6cc'); text(c, 'and', w / 2, 244, 20, '#e7cd8d', { w: 'italic 400' }); text(c, 'OTHER', w / 2, 274, 23, '#f1e6cc'); text(c, 'BIRDS', w / 2, 304, 27, '#f1e6cc'); text(c, 'Lot 47', w / 2, 348, 21, '#e7cd8d'); });
  Y.pic('aucboard', 220, 300, function (c, w, h) { c.fillStyle = '#16211c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8923f'; c.lineWidth = 9; c.strokeRect(5, 5, w - 10, h - 10); text(c, 'TODAY', w / 2, 38, 33, '#e7cd8d'); ['Lot 45   A chair', 'Lot 46   The other chair', 'Lot 47   A gilded gull', 'Lot 48   A stuffed bear'].forEach(function (s, i) { text(c, s, 24, 82 + i * 32, 19, '#f3ecdc', { a: 'left', w: 400, max: 176 }); }); text(c, 'Viewing is free.', w / 2, 226, 19, '#f3ecdc', { w: 'italic 400' }); text(c, 'Scratching your nose', w / 2, 250, 18, '#f3ecdc', { w: 'italic 400' }); text(c, 'is a bid.', w / 2, 272, 18, '#f3ecdc', { w: 'italic 400' }); });
  Y.pic('aucbay', 320, 80, function (c, w, h) { c.fillStyle = '#e2b22c'; c.fillRect(0, 0, w, h); text(c, 'LOADING BAY', w / 2, 27, 32, '#1a1a1a', { f: FN }); text(c, 'Works of art only. No pianos.', w / 2, 58, 19, '#1a1a1a', { f: FN, w: 600 }); });
  Y.pic('aucroof', 200, 130, function (c, w, h) { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a3271d'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); text(c, 'NO WAY IN', w / 2, 36, 29, '#a3271d', { f: FN }); text(c, 'by the skylight', w / 2, 68, 21, '#222', { f: FN, w: 600 }); text(c, '(again)', w / 2, 98, 20, '#222', { f: FN, w: 600 }); });

  function ball(g, x, y, z, r, c, m) { G3.lathe(g, x, z, [[0, y - r], [r * 0.7, y - r * 0.7], [r, y], [r * 0.7, y + r * 0.7], [0, y + r]], 9, c, m || 'dull'); }
  mk.def('aucpole', [function (g) { bar(g, [0, 8.25, 0], [0, 8.6, 1.35], 0.025, 6, BRASS); bar(g, [0, 4.85, 0], [0, 4.85, 1.3], 0.015, 5, BRASS); ball(g, 0, 8.63, 1.42, 0.06, BRASS, 'steel'); }], [60], { rad: 2.4, cy: 6.8, cast: -1 });
  mk.def('stanchion', [function (g) { G3.lathe(g, 0, 0, [[0.17, 0], [0.16, 0.03], [0.03, 0.06], [0.025, 0.92], [0.05, 0.94], [0.03, 1.0], [0, 1.02]], 10, BRASS, 'steel'); }], [45], { rad: 0.7, cy: 0.5, cast: 0 }, { hx: 0.08, hz: 0.08, h: 1, see: true, brk: { how: 'fly', v: 1.5, drag: 0.01, kind: 'chair' } });
  mk.def('velvet', [function (g) { var P = [], i; for (i = 0; i <= 8; i++) { var u = i / 8; P.push([0, 0.9 - 0.3 * (1 - (2 * u - 1) * (2 * u - 1)), u * 1.8]); } G3.tube(g, P, 0.024, 6, WINE, 'dull'); }], [45], { rad: 1.9, cy: 0.7, cast: -1 });
  mk.def('topiary', [function (g) { G3.lathe(g, 0, 0, [[0.24, 0], [0.32, 0.5], [0.34, 0.52], [0.28, 0.54], [0, 0.5]], 4, BLK, 'gloss'); bar(g, [0, 0.5, 0], [0, 1.1, 0], 0.03, 5, mk.WOOD); ball(g, 0, 1.25, 0, 0.36, LEAF); ball(g, 0, 1.78, 0, 0.23, LEAF); }], [80], { rad: 1.3, cy: 1, cast: 0 }, { hx: 0.28, hz: 0.28, h: 1.6, mat: 'stone', brk: { how: 'fall', v: 3, drag: 0.03, kind: 'crate' } });
  mk.def('aucshutter', [function (g) { box(g, 0, 2.15, 0.04, 4.6, 4.3, 0.06, sc(GREY, 0.45), 'dull'); for (var i = 0; i < 21; i++) box(g, 0, 0.12 + i * 0.19, 0.1, 4.2, 0.15, 0.03, sc(GREY, i % 2 ? 0.95 : 0.85), 'galv'); [-2.25, 2.25].forEach(function (x) { box(g, x, 2.1, 0.13, 0.16, 4.2, 0.1, BRASS, 'paint'); box(g, x, 0.55, 0.4, 0.22, 1.1, 0.22, Y.rgb('#e2b22c'), 'paint'); }); box(g, 0, 4.22, 0.2, 4.8, 0.36, 0.4, sc(GREY, 0.7), 'galv'); }], [120], { rad: 3.6, cy: 2.1, cast: 0 }, { hx: 2.4, hz: 0.12, h: 4.3 });
  mk.def('artcrate', [function (g) { box(g, 0, 0.17, 0, 1.3, 0.05, 0.75, mk.WOOD, 'wood'); [-0.5, 0.5].forEach(function (x) { [-0.28, 0.28].forEach(function (z) { box(g, x, 0.07, z, 0.12, 0.14, 0.05, BLK, 'dull'); }); }); box(g, 0, 0.95, 0, 1.15, 1.5, 0.3, sc(mk.WOOD, 1.15), 'wood'); [-0.52, 0.52].forEach(function (x) { box(g, x, 0.95, 0.165, 0.1, 1.5, 0.03, mk.WOOD, 'wood'); }); [0.26, 1.64].forEach(function (y) { box(g, 0, y, 0.165, 1.15, 0.1, 0.03, mk.WOOD, 'wood'); }); }], [80], { rad: 1.2, cy: 0.9, cast: 0 }, { hx: 0.62, hz: 0.34, h: 1.7, mat: 'wood', cover: true, brk: { how: 'fly', v: 4, drag: 0.08, kind: 'crate' } });

  // ---- the roof's things
  var WARM = Y.rgb('#ffe2a6'), LEAD = Y.rgb('#5e666a');
  function pane(g, a, b, c, d) { G3.panel(g, a, b, c, d, sc(WARM, 0.55), 'glow'); }
  // a glass roof in a kerb, 6.4 m by 3.6: lit from below; one pane (x 0.05 to 1.55, the side towards +z) is a leaf of its own
  mk.def('skylight', [function (g) {
    var X = 3.2, Z = 1.8, y0 = 0.62, y1 = 1.75, i, s; [[0, Z, 2 * X + 0.2, 0.2], [0, -Z, 2 * X + 0.2, 0.2], [X, 0, 0.2, 2 * Z], [-X, 0, 0.2, 2 * Z]].forEach(function (p) { box(g, p[0], y0 / 2, p[1], p[2], y0, p[3], LEAD, 'paint'); });
    [1, -1].forEach(function (s) { for (i = 0; i < 4; i++) { if (s > 0 && i === 2) continue; var a = -X + i * 1.6 + 0.05, b = a + 1.5; if (s > 0) pane(g, [a, y0, Z], [b, y0, Z], [b, y1, 0], [a, y1, 0]); else pane(g, [b, y0, -Z], [a, y0, -Z], [a, y1, 0], [b, y1, 0]); } for (i = 0; i < 5; i++) bar(g, [-X + i * 1.6, y0, s * Z], [-X + i * 1.6, y1, 0], 0.045, 4, LEAD); bar(g, [-X, (y0 + y1) / 2, s * Z / 2], [X, (y0 + y1) / 2, s * Z / 2], 0.025, 4, LEAD); });
    bar(g, [-X, y1, 0], [X, y1, 0], 0.07, 5, LEAD); [1, -1].forEach(function (s) { var q = [s * X, y0, Z], r = [s * X, y0, -Z], t = [s * X, y1, 0]; if (s > 0) G3.panel(g, q, r, t, t, sc(LEAD, 0.8), 'paint'); else G3.panel(g, r, q, t, t, sc(LEAD, 0.8), 'paint'); });
  }], [240], { rad: 3.9, cy: 0.9, cast: 0 });
  mk.def('skypane', [function (g) { pane(g, [0.05, 0.63, 1.83], [1.55, 0.63, 1.83], [1.55, 1.77, 0.03], [0.05, 1.77, 0.03]); [[0.05, 1.55]].forEach(function (p) { bar(g, [p[0], 0.64, 1.84], [p[1], 0.64, 1.84], 0.035, 4, BRASS); bar(g, [p[0], 1.78, 0.04], [p[1], 1.78, 0.04], 0.03, 4, BRASS); [p[0], p[1]].forEach(function (x) { bar(g, [x, 0.64, 1.84], [x, 1.78, 0.04], 0.03, 4, BRASS); }); }); box(g, 0.8, 0.78, 1.66, 0.22, 0.06, 0.06, BRASS, 'steel'); }], [140], { rad: 2.4, cy: 1.2, cast: -1 });
  mk.def('stairhouse', [function (g) { box(g, 0, 1.45, 0, 2.8, 2.9, 3.6, Y.rgb('#7d4a3c'), 'dull'); box(g, 0, 2.95, 0, 3.1, 0.12, 3.9, LEAD, 'paint'); box(g, 0, 1.08, 1.82, 1.0, 2.12, 0.05, Y.rgb('#3d5a4c'), 'paint'); [-0.55, 0.55].forEach(function (x) { box(g, x, 1.1, 1.83, 0.09, 2.2, 0.08, LEAD, 'paint'); }); box(g, 0, 2.2, 1.83, 1.2, 0.09, 0.08, LEAD, 'paint'); box(g, 0.36, 1.05, 1.87, 0.05, 0.18, 0.05, BRASS, 'steel'); }], [220], { rad: 2.8, cy: 1.5, cast: 0 }, { hx: 1.4, hz: 1.8, h: 3, mat: 'stone' });
  mk.def('airbox', [function (g) { box(g, 0, 0.13, 0, 2.3, 0.1, 1.4, LEAD, 'paint'); box(g, 0, 0.9, 0, 2.5, 1.45, 1.6, sc(GAL, 0.95), 'galv'); for (var i = 0; i < 9; i++) box(g, -1.27, 0.35 + i * 0.13, 0, 0.03, 0.06, 1.3, sc(GAL, 0.45), 'dull'); G3.lathe(g, 0.35, 0, [[0.55, 1.62], [0.55, 1.78], [0.5, 1.78], [0.48, 1.66], [0, 1.66]], 14, sc(GAL, 0.6), 'dull'); for (i = 0; i < 4; i++) box(g, 0.35, 1.72, 0, i % 2 ? 0.95 : 0.1, 0.02, i % 2 ? 0.1 : 0.95, BLK, 'dull'); }], [200], { rad: 1.7, cy: 1, cast: 0 }, { hx: 1.25, hz: 0.8, h: 1.65, cover: true });
  mk.def('duct', [function (g) { box(g, 0, 0.55, 0, 0.7, 0.6, 4, sc(GAL, 0.9), 'galv'); [-1.98, -0.66, 0.66, 1.98].forEach(function (z) { box(g, 0, 0.55, z, 0.76, 0.66, 0.05, GAL, 'galv'); }); [-1.4, 1.4].forEach(function (z) { box(g, 0, 0.12, z, 0.8, 0.24, 0.1, LEAD, 'paint'); }); }], [160], { rad: 2.2, cy: 0.5, cast: 0 }, { hx: 0.36, hz: 2, h: 0.86, cover: true });
  mk.def('foldchair', [function (g) { [-0.24, 0.24].forEach(function (x) { bar(g, [x, 0, 0.26], [x, 0.85, -0.26], 0.014, 4, GAL); bar(g, [x, 0, -0.26], [x, 0.45, 0.22], 0.014, 4, GAL); }); box(g, 0, 0.44, 0, 0.5, 0.03, 0.42, Y.rgb('#3a6b7c'), 'dull'); box(g, 0, 0.74, -0.2, 0.5, 0.22, 0.03, Y.rgb('#3a6b7c'), 'dull'); G3.lathe(g, 0.46, 0.05, [[0.045, 0], [0.045, 0.2], [0.03, 0.24], [0.03, 0.28], [0, 0.28]], 8, Y.rgb('#b8452e'), 'gloss'); }], [40], { rad: 0.7, cy: 0.5, cast: 0 }, { hx: 0.25, hz: 0.25, h: 0.5, see: true, brk: { how: 'fly', v: 1.5, drag: 0.01, kind: 'chair' } });

  var A = { x: 1900.1, z: -2157.75, yaw: PI };
  RP.Sets.define('auction', {
    x: A.x, z: A.z, yaw: A.yaw, y: 0.15, r: 60, area: [[-13, 0], [13, 0], [13, 9], [-13, 9]], clear: [[-13, 5], [13, 5], [13, 13], [-13, 13], [-13, 5.01], [-19.4, -63], [-19.4, -71], [-27.4, -71], [-27.4, -63], [-19.41, -63]],
    spots: { door: [0, 1.6, PI], board: [3.4, 3.2, PI], kerb: [0, 10.8, HP], bay: [-23.4, -68, 0], dock: [-23.4, -64.2, 0], roof: [8.4, -44.6, -0.4, 53.38], parapet: [12.6, -42.2, -2.2, 53.38], skylight: [-6.8, -23.2, PI, 53.38], rope: [-6.8, -22.7, PI, 53.38] },
    build: function (L, S) {
      var i, s; L.slab('stucco', 0, 4.6, 2.3, 9.0, 0, { c: '#5a0f1c', y: 0.014 }); L.sign('aucname', 0, 4.35, 0.3, 7.4, 1.04, 0); L.add('board', 0, 0.16, 0, { s: 7.5, sy: 1.08, y: 4.33, solid: false });
      [-17.5, -11, -5.6, 5.6, 11].forEach(function (x) { L.add('aucpole', x, 0.02, 0); L.sign('aucflag', x + 0.012, 4.95, 0.74, 1.06, 3.2, HP); L.sign('aucflag', x - 0.012, 4.95, 0.74, 1.06, 3.2, -HP); });
      for (s = -1; s < 2; s += 2) for (i = 0; i < 4; i++) { L.add('stanchion', s * 1.5, 3.2 + i * 1.8, 0); if (i < 3) L.add('velvet', s * 1.5, 3.2 + i * 1.8, 0); } [-2.6, 2.6, -8.4, 8.4].forEach(function (x) { L.add('topiary', x, 0.75, PI / 4); });
      L.add('post', 3.4, 2.02, 0, { sy: 0.62, solid: false }); L.sign('aucboard', 3.4, 0.55, 2.1, 1.0, 1.36, 0); L.sign('aucboard', 3.4, 0.55, 1.94, 1.0, 1.36, PI);
      L.car('saloon', -6.4, 10.75, HP + 0.01, '#121417'); L.car('wagon', -11.2, 10.8, HP - 0.01, '#16181c'); L.car('saloon', 6.6, 10.7, HP, '#1c1a20'); [[-2.9, 9.7], [3.1, 9.7]].forEach(function (p) { L.add('coney', p[0], p[1], 0); });
      L.lamp(0, 1.6, 0, 0, 3.4, 8, 1.0, true); [-5.6, 5.6].forEach(function (x) { L.lamp(x, 0.8, 0, 0.4, 4.6, 7, 0.6, true); }); L.lamp(0, 7.4, 0, 0, 3.6, 7, 0.4, true);
      // round the back: a shutter on 71st Street, what came this morning, and a kerb worn by vans
      var X = -23.4, Z = -62.36; L.add('aucshutter', X, Z, PI); L.sign('aucbay', X, 4.55, Z - 0.42, 3.6, 0.9, PI); L.slab('patchy', X, Z - 1.9, 5.2, 3.6, 0, { c: '#8a8883', y: 0.012 }); L.paint('hatch', X, Z - 2.1, 4.6, 2.6, 0, { c: '#d9a92b', p: 1.2, wear: 0.45 }); L.paint('oil', X + 0.6, Z - 3, 1.6, 2, 0.4, { p: 0.6 });
      [[-3.4, 0.1], [-4.7, -0.12], [3.3, 0.05]].forEach(function (p) { L.add('artcrate', X + p[0], Z - 0.6, PI + p[1]); }); L.add('pallets', X + 4.6, Z - 0.8, 0.2); [-2.9, 2.9].forEach(function (x) { L.add('walllamp', X + x, Z - 0.03, PI, { y: 3.9 }); L.add('coney', X + x * 0.9, Z - 3.4, 0); });
    }
  });
  RP.Sets.define('auctionroof', {
    x: A.x, z: A.z, yaw: A.yaw, y: 53.53, r: 45, area: [[0, 0], [0, 0.01], [0.01, 0]],
    spots: { roof: [8.4, -44.6, -0.4], parapet: [12.6, -42.2, -2.2], skylight: [-6.8, -23.2, PI], rope: [-6.8, -22.7, PI], stairs: [4, -47.4, 0] },
    build: function (L, S) {
      var i; L.add('skylight', -6, -25.75, 0); S.leaf = L.add('skypane', -6, -25.75, 0, { solid: false }); L.solid({ x: -6, z: -25.75, hx: 3.3, hz: 1.9, y1: 0.62, mat: 'metal', cover: true }); L.solid({ x: -6, z: -25.75, hx: 3.2, hz: 0.9, y0: 0.6, y1: 1.4, mat: 'glass', see: true });
      L.add('stairhouse', 4, -50, 0); L.add('walllamp', 4, -48.14, 0, { y: 2.45 }); L.sign('aucroof', 5.0, 1.25, -48.17, 0.72, 0, 0);
      [[1.2, -33, 0.0], [1.2, -36.4, 0.0], [-13.4, -20, HP], [-15.4, -34, 0.02], [8.6, -20.4, PI]].forEach(function (p) { L.add('airbox', p[0], p[1], p[2]); }); [[1.6, -29.6, 0], [-1.4, -38.3, HP], [-12.6, -38.2, HP], [-8.6, -38.3, HP], [6.6, -29, HP]].forEach(function (p) { L.add('duct', p[0], p[1], p[2]); });
      L.add('foldchair', 12.9, -40.6, 2.4); L.add('crate', 12.5, -39.2, 0.4, { s: 0.7 }); [[-9.6, -45], [-10.5, -45.4]].forEach(function (p, i) { L.add('drum', p[0], p[1], i, { tint: '#6d6f6a' }); });
      L.paint('patch', -6, -21.6, 6, 3, 0.02, { c: '#6a6c6d', y: 0.01 }); for (i = 0; i < 7; i++) L.paint('cracks', 9 - i * 3.6, -14 - (i * 7 % 5) * 7, 6, 6, i, { p: 0.4 });
      L.lamp(-6, -24.2, 0, 0, 0.9, 6, 0.55, true); L.lamp(-6, -27.4, 0, 0, 0.9, 6, 0.5, true); S.k = 0; S.to = 0;
    },
    start: function (S) { S.k = 0; S.to = 0; },
    on: { door: function (S, id, open) { if (id === 'auction.skylight') S.to = open ? 1 : 0; } },
    step: function (S, dt) { if (S.k === S.to) return; var k = S.k + Math.max(-dt, Math.min(dt, S.to - S.k)); S.L.slide(S.leaf, (S.k - k) * 1.55, 0); S.k = k; }
  });
})();
