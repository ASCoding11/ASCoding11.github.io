/*
 * The car wash on Allen Street (RP.Sets.get('carwash')): a drive-through on the mall in the middle of the street, for Borrowed Time (mission 1), where the Duchess goes in grey
 * and comes out green. In its own frame +z is downtown, the way the traffic beside it goes: in at z -9, out at z 9; the tunnel is x -1.9 to 1.9, 3.1 m high.
 * It turns for whoever drives in, any day: the brushes spin and it sprays while the player's car stands or rolls in it, and for 3.4 s on 'scene' 'wash' (js/story/m01.js).
 * S.run: seconds it still goes on. Places: in, bay, out.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S3 = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, FN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', BLUE = Y.rgb('#1f5fa8'), WHT = Y.rgb('#e9ebe8'), RED = Y.rgb('#b8322a'), YEL = Y.rgb('#e2b22c'), BLK = mk.BLACK, GAL = mk.GALV;
  function text(c, s, x, y, size, col, o) { o = o || {}; c.font = (o.w || 700) + ' ' + size + 'px ' + FN; c.fillStyle = col; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  Y.pic('washname', 640, 130, function (c, w, h) { c.fillStyle = '#17508f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2b22c'; c.fillRect(0, h - 16, w, 7); text(c, 'ALLEN ST. CAR WASH', w / 2, 56, 72, '#f6f4ea', { max: 610, w: 800 }); });
  Y.pic('washlist', 220, 300, function (c, w, h) { c.fillStyle = '#f3f0e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#17508f'; c.fillRect(0, 0, w, 54); text(c, 'TODAY', w / 2, 29, 36, '#f6f4ea'); [['A WASH', '$9'], ['WASH + WAX', '$14'], ['THE WORKS', '$20'], ['A NEW START', '$35']].forEach(function (r, i) { text(c, r[0], 14, 88 + i * 42, 25, '#22272c', { a: 'left', max: 138 }); text(c, r[1], w - 14, 88 + i * 42, 27, '#a3271d', { a: 'right', max: 46 }); }); text(c, 'NO QUESTIONS ASKED.', w / 2, 252, 21, '#17508f', { max: 200 }); text(c, 'Windows up, please.', w / 2, 278, 19, '#17508f', { w: 600 }); });
  Y.pic('washin', 150, 150, function (c, w) { c.fillStyle = '#e2b22c'; c.fillRect(0, 0, w, w); text(c, 'IN', w / 2, 46, 62, '#1a1a1a', { w: 800 }); c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(75, 138); c.lineTo(38, 104); c.lineTo(62, 104); c.lineTo(62, 82); c.lineTo(88, 82); c.lineTo(88, 104); c.lineTo(112, 104); c.closePath(); c.fill(); });
  Y.pic('washheight', 300, 60, function (c, w, h) { c.fillStyle = '#e2b22c'; c.fillRect(0, 0, w, h); text(c, "CLEARANCE  10' 0\"", w / 2, h / 2 + 2, 34, '#1a1a1a', { max: 280 }); });

  // four metres of the tunnel, from z -2 to 2: posts, a beam, a ribbed roof, splash walls with a band of clear plastic
  function strip(g, s, z0, z1, y0, y1, c, m) { box(g, s * 2.02, (y0 + y1) / 2, (z0 + z1) / 2, 0.05, y1 - y0, z1 - z0, c, m); }
  mk.def('washbay', [function (g) {
    [-1, 1].forEach(function (s) { box(g, s * 2.02, 1.6, -1.95, 0.12, 3.2, 0.12, BLUE, 'paint'); strip(g, s, -1.9, 1.95, 0.02, 1.15, WHT, 'gloss'); strip(g, s, -1.9, 1.95, 1.15, 1.27, BLUE, 'gloss'); strip(g, s, -1.9, 1.95, 2.55, 3.2, WHT, 'gloss'); bar(g, [s * 1.94, 1.9, -1.9], [s * 1.94, 1.9, 2.0], 0.02, 5, GAL, 'steel'); bar(g, [s * 1.92, 0.45, -1.9], [s * 1.92, 0.45, 2.0], 0.035, 6, YEL, 'paint'); });
    box(g, 0, 3.16, -1.95, 4.1, 0.14, 0.12, BLUE, 'paint'); for (var i = 0; i < 8; i++) box(g, 0, 3.24 + (i % 2) * 0.025, -1.75 + i * 0.5, 4.3, 0.03, 0.5, i % 2 ? WHT : BLUE, 'paint'); bar(g, [0, 3.05, -1.9], [0, 3.05, 2], 0.025, 5, GAL, 'steel');
    [-1.2, 1.2].forEach(function (x) { box(g, x, 3.17, 0, 0.1, 0.05, 1.3, WHT, 'lamp'); });
  }, function (g) { [-1, 1].forEach(function (s) { box(g, s * 2.02, 0.65, 0, 0.06, 1.25, 4, WHT, 'gloss'); box(g, s * 2.02, 2.88, 0, 0.06, 0.65, 4, WHT, 'gloss'); box(g, s * 2.02, 1.6, -1.95, 0.12, 3.2, 0.12, BLUE, 'paint'); }); box(g, 0, 3.25, 0, 4.3, 0.06, 4, BLUE, 'paint'); }], [45, 260], { rad: 3.4, cy: 1.7, cast: 1 });
  function brush(g, r, h, n, two) { var i, k; bar(g, [0, 0.02, 0], [0, h + 0.3, 0], 0.05, 7, GAL, 'steel'); for (k = 0; k < 5; k++) for (i = 0; i < n; i++) { var a = (i + (k % 2) * 0.5) * PI * 2 / n, s = Math.sin(a), c = Math.cos(a), y0 = 0.12 + k * h / 5, y1 = y0 + h / 5 - 0.02, w = r * 0.3, col = i % 2 ? RED : BLUE; S3.panel(g, [s * 0.05, y0, c * 0.05], [s * r + c * w, y0 - 0.06, c * r - s * w], [s * r + c * w, y1 - 0.06, c * r - s * w], [s * 0.05, y1, c * 0.05], col, 'dull'); if (two) S3.panel(g, [s * r + c * w, y0 - 0.06, c * r - s * w], [s * 0.05, y0, c * 0.05], [s * 0.05, y1, c * 0.05], [s * r + c * w, y1 - 0.06, c * r - s * w], sc(col, 0.7), 'dull'); } }
  mk.def('washbrush', [function (g) { brush(g, 0.46, 2.1, 22, true); }, function (g) { S3.lathe(g, 0, 0, [[0.4, 0.1], [0.42, 1.2], [0.4, 2.2], [0, 2.2]], 7, BLUE, 'dull'); }], [30, 130], { rad: 1.3, cy: 1.1, cast: 1 });
  // strips of cloth from a rail across the way in and the way out
  mk.def('washcurtain', [function (g) { bar(g, [-1.9, 2.98, 0], [1.9, 2.98, 0], 0.03, 6, GAL, 'steel'); for (var i = 0; i < 22; i++) { var x = -1.8 + i * 0.171, l = 1.15 + (i * 7 % 5) * 0.07, z = (i % 3 - 1) * 0.05, c = i % 2 ? BLUE : WHT; [1, -1].forEach(function (s) { S3.panel(g, [x - s * 0.07, l, z + 0.02], [x + s * 0.07, l, z + 0.02], [x + s * 0.07, 2.98, 0], [x - s * 0.07, 2.98, 0], c, 'dull'); }); } }, function (g) { box(g, 0, 2.1, 0, 3.7, 1.7, 0.03, sc(BLUE, 1.3), 'dull'); }], [30, 130], { rad: 2.1, cy: 2.1, cast: 1 });
  mk.def('washnozzle', [function (g) { bar(g, [-1.82, 0.05, 0], [-1.82, 2.95, 0], 0.03, 6, GAL, 'steel'); bar(g, [1.82, 0.05, 0], [1.82, 2.95, 0], 0.03, 6, GAL, 'steel'); bar(g, [-1.82, 2.95, 0], [1.82, 2.95, 0], 0.03, 6, GAL, 'steel'); for (var i = 0; i < 6; i++) { bar(g, [-1.82, 0.4 + i * 0.42, 0], [-1.7, 0.4 + i * 0.42, 0], 0.018, 5, YEL, 'paint'); bar(g, [1.82, 0.4 + i * 0.42, 0], [1.7, 0.4 + i * 0.42, 0], 0.018, 5, YEL, 'paint'); } }], [40], { rad: 2.3, cy: 1.5, cast: -1 });
  mk.def('washvac', [function (g) { S3.lathe(g, 0, 0, [[0.26, 0], [0.26, 1.0], [0.24, 1.1], [0.1, 1.2], [0, 1.2]], 12, BLUE, 'paint'); box(g, 0, 1.45, 0, 0.34, 0.5, 0.26, RED, 'paint'); box(g, 0, 1.5, 0.14, 0.2, 0.2, 0.02, WHT, 'dull'); S3.tube(g, [[0.24, 0.8, 0], [0.5, 0.5, 0.1], [0.45, 0.1, 0.35], [0.1, 0.06, 0.5], [-0.3, 0.08, 0.45], [-0.36, 0.7, 0.2], [-0.22, 1.05, 0.12]], 0.035, 6, BLK, 'dull'); }], [60], { rad: 1, cy: 0.8, cast: 0 }, { hx: 0.28, hz: 0.28, h: 1.7, mat: 'metal', cover: true });

  RP.Sets.define('carwash', {
    x: 1748.7, z: 4110, yaw: 0.155, y: 0.15, r: 26, area: [[-3, -20], [4.4, -20], [4.4, 20], [-3, 20]], kerb: true, flat: [[-8, -21], [3.9, -21], [3.9, 20], [-6, 20], [-6, 10], [-3.6, 8.6], [-3.6, -8.6], [-8, -12]], clear: [[-7.6, -23], [-2.6, -23], [-2.6, -21], [4.3, -21], [4.3, 21], [-2.6, 21], [-2.6, 23], [-7.6, 23]],
    spots: { 'in': [0, -14, 0], bay: [0, 0, 0], out: [0, 15, 0] },
    build: function (L, S) {
      var i; L.slab('patchy', 0.2, 0, 7.2, 40, 0, { c: '#a3a29c' }); L.slab('patchy', -4.9, -16.5, 3.2, 8, 0, { c: '#a3a29c' }); L.slab('patchy', 0, 0, 3.8, 17, 0, { c: '#6f7273', wear: 0.2, y: 0.01 }); L.line(0, -8, 0, 8, 0.34, { c: '#3a3d40', wear: 0.1, y: 0.02 });
      [[0, -10.5, 3], [0.2, 11, 3.4], [0.6, 14.4, 2.4], [-1.2, 17, 2]].forEach(function (p, k) { L.paint('oil', p[0], p[1], p[2], p[2] * 1.4, k, { p: 0.4 }); }); L.paint('tyres', -1.6, -15, 2.7, 10, 0.32, { p: 1.4, y: 0.016 }); L.paint('tyres', -1.5, 15, 2.7, 10, -0.3, { p: 1.4, y: 0.016 }); L.sign('arrow', 0, 0.02, -12.2, 0.9, 2.1, 0, { flat: true, wear: 0.35 });
      for (i = 0; i < 4; i++) L.add('washbay', 0, -6 + i * 4, 0); [-1, 1].forEach(function (s) { L.solid({ x: s * 2.02, z: 0, hx: 0.07, hz: 8, y1: 3.2, mat: 'metal', see: true }); }); L.solid({ x: 0, z: 0, hx: 2.15, hz: 8, y0: 3.14, y1: 3.3, mat: 'metal' });
      [-7.9, 7.95].forEach(function (z) { L.add('washcurtain', 0, z, 0); }); [-6.2, -5.4, 5.6].forEach(function (z) { L.add('washnozzle', 0, z, 0); });
      S.brushes = []; [[-1.5, -3.6], [1.5, -3.2], [-1.5, 0.4], [1.5, 0.8], [-1.5, 3.6], [1.5, 4]].forEach(function (p) { S.brushes.push(L.add('washbrush', p[0], p[1], p[1])); });
      // its name over both ends, and what it costs
      L.add('board', 0, -8.02, 0, { s: 4.6, sy: 1, y: 3.3, solid: false }); L.sign('washname', 0, 3.34, -8.16, 4.5, 0.92, PI); L.sign('washname', 0, 3.34, -7.88, 4.5, 0.92, 0); L.sign('washheight', 0, 3.06, -8.1, 1.5, 0.3, PI); L.sign('washname', 2.06, 0.18, 0, 4.4, 0.9, PI / 2); L.sign('washname', -2.06, 0.18, 0, 4.4, 0.9, -PI / 2);
      L.add('post', 2.75, -11, 0, { sy: 0.9 }); L.sign('washlist', 2.75, 0.85, -11.07, 0.95, 0, PI); L.add('post', -2.75, -9.6, 0, { sy: 0.85, solid: false }); L.sign('washin', -2.75, 1.2, -9.67, 0.7, 0, PI);
      L.add('booth', 3.05, -8.2, PI); L.add('washvac', 2.7, 10.4, -PI / 2); L.add('washvac', 2.7, 13.6, -PI / 2); [[2.6, 5.2, '#2f5d8a'], [3.15, 5.5, '#e2b22c'], [2.65, 5.9, '#2f5d8a']].forEach(function (p) { L.add('drum', p[0], p[1], 0, { tint: p[2] }); }); L.add('genset', 3.0, -2.4, PI / 2, { tint: '#c9ced0' });
      [[-2.7, -8.8], [2.4, 9], [-2.7, 9.2], [2.7, 16.6]].forEach(function (p) { L.add('coney', p[0], p[1], 0); }); L.lamp(0, -5, 0, 0, 3.0, 7, 0.7, true); L.lamp(0, 1, 0, 0, 3.0, 7, 0.7, true); L.lamp(0, 6.5, 0, 0, 3.0, 7, 0.7, true); L.lamp(0, -9, PI, 1.5, 3.7, 8, 0.6, true);
      S.run = 0; S.t = 0;
    },
    start: function (S) { S.run = 0; S.t = 0; },
    on: { scene: function (S, what) { if (what === 'wash' && S.L.on) S.run = Math.max(S.run, 3.4); } },
    step: function (S, dt) {
      var pl = RP.G.player, v = pl && pl.vehicle, q = v && RP.Sets.local(S, v.pos.x, v.pos.z), inn = q && Math.abs(q[0]) < 1.6 && Math.abs(q[1]) < 8.5; if (inn) S.run = Math.max(S.run, 0.6); if (S.run <= 0) return; S.run -= dt; S.t -= dt;
      var i, b = S.brushes, k = Math.min(1, S.run * 2); for (i = 0; i < b.length; i++) if (b[i] && b[i].w >= 0) b[i].a[b[i].w + 3] += (i % 2 ? -1 : 1) * 7 * k * dt; RP.Pool.dirty();
      if (S.t > 0) return; S.t = 0.11; var X = RP.FX, A = RP.Audio, c = Math.cos(S.yaw), s = Math.sin(S.yaw), at = v ? v.pos : null, l = v ? v.ty.len / 2 : 2, yaw = v ? v.yaw : S.yaw; if (!at || Math.hypot(at.x - S.x, at.z - S.z) > 12) return; if (v) { c = Math.cos(yaw); s = Math.sin(yaw); }
      for (i = -1; i < 2; i += 2) { var f = (Math.random() * 2 - 1) * l, x = at.x + s * f + c * i * 1.25, z = at.z + c * f - s * i * 1.25; X.dust(x, 0.7 + Math.random() * 1.6, z, -c * i, 0.1, s * i, '#f4f8fb', 5, 0.75, 1.3); X.splash(x, 1.7, z, 0.5); }
      if (A && A.mech && (S.beep = (S.beep || 0) - 0.11) <= 0) { S.beep = 0.7; A.mech('slide', { x: S.x, y: 1.5, z: S.z }, 0.35); }
    }
  });
})();
