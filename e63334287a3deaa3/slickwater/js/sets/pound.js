/*
 * The car pound on Pier 36 (RP.Sets.get('pound')): Bastion Security's yard of towed cars, on the open ground east of the pier's shed.
 * Missions 1 (you steal the Duchess back out of it) and 4 (the van in its yard).
 *
 * In its own frame the shed's wall is x = 0, the river z = 55, the street in front z = -36. North fence z = -16, east fence x = 62.
 *   gate    slides along the north fence, opening x 14 to 22. S.gate: 0 shut to 1 open. S.shut() · S.open() · S.set(0 to 1)
 *           starts open; 'scene' 'engine' shuts it (11 s), 'door' 'yard' true opens it. Hit it faster than 5 m/s and it comes off
 *   fence   chain link, 3 m bays: any bay gives way above 4.5 m/s, its neighbours lean, 'broke' { kind: 'fence' } is sent once a bay
 *   booth   beside the gate; a car above 9 m/s takes it along ('broke' { kind: 'booth' })
 *   'broke' { kind: 'fence' | 'gate' | 'booth' | 'tyres' | 'drum' | ..., pos, by (whoever drove), mat, set: 'set pound' }
 * Places: car, gate, out (on the street in front), pete, truck, booth, office, van, yard0 to yard5, chase0, chase1
 */
(function () {
  'use strict';
  var Y = RP.Yard, PI = Math.PI, FN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', NAVY = '#1d2c44', CREAM = '#efe9d8', AMBER = '#e0a12a';
  function text(c, s, x, y, size, col, o) { o = o || {}; c.font = (o.w || 700) + ' ' + size + 'px ' + FN; c.fillStyle = col; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  function plate(c, w, h, bg, edge) { c.fillStyle = bg; c.fillRect(0, 0, w, h); if (edge) { c.strokeStyle = edge; c.lineWidth = Math.max(3, h * 0.03); c.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); } }
  function shield(c, x, y, r, a, b) { c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y - r); c.lineTo(x + r, y + r * 0.2); c.quadraticCurveTo(x + r * 0.8, y + r * 0.9, x, y + r * 1.25); c.quadraticCurveTo(x - r * 0.8, y + r * 0.9, x - r, y + r * 0.2); c.closePath(); c.fillStyle = a; c.fill(); c.fillStyle = b; c.fillRect(x - r * 0.6, y - r * 0.35, r * 1.2, r * 0.9); for (var i = 0; i < 3; i++) c.fillRect(x - r * 0.6 + i * r * 0.45, y - r * 0.65, r * 0.3, r * 0.4); c.fillStyle = a; c.fillRect(x - r * 0.16, y + r * 0.05, r * 0.32, r * 0.5); }
  Y.pic('pound', 640, 160, function (c, w, h) { plate(c, w, h, NAVY, AMBER); shield(c, 76, 74, 38, AMBER, NAVY); text(c, 'BASTION SECURITY', 384, 50, 52, CREAM, { max: 470 }); text(c, 'VEHICLE POUND  ·  PIER 36', 384, 110, 38, AMBER, { max: 470 }); });
  Y.pic('poundrules', 256, 320, function (c, w, h) { plate(c, w, h, CREAM, NAVY); c.fillStyle = NAVY; c.fillRect(0, 0, w, 58); text(c, 'TO COLLECT A CAR', w / 2, 31, 28, CREAM); ['1. Fill in Form 88-C.', '2. Form 88-C is kept', '    in your car.', '3. To reach your car,', '    show Form 88-C.', '4. Have a nice day.'].forEach(function (s, i) { text(c, s, 20, 92 + i * 34, 24, '#222', { a: 'left', w: 600 }); }); text(c, 'CASH ONLY · NO CASH ON SITE', w / 2, 300, 17, '#a3271d'); });
  Y.pic('poundstop', 160, 160, function (c) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = (i + 0.5) * PI / 4; c.lineTo(80 + Math.cos(a) * 78, 80 + Math.sin(a) * 78); } c.closePath(); c.fillStyle = '#f4f0ea'; c.fill(); c.beginPath(); for (i = 0; i < 8; i++) { a = (i + 0.5) * PI / 4; c.lineTo(80 + Math.cos(a) * 70, 80 + Math.sin(a) * 70); } c.closePath(); c.fillStyle = '#b3211c'; c.fill(); text(c, 'STOP', 80, 82, 54, '#f4f0ea'); });
  Y.pic('poundwarn', 200, 150, function (c, w, h) { plate(c, w, h, '#f2efe6', '#a3271d'); text(c, 'NO TRESPASSING', w / 2, 34, 25, '#a3271d'); text(c, 'This fence is', w / 2, 72, 22, '#222', { w: 600 }); text(c, 'fully inspected', w / 2, 97, 22, '#222', { w: 600 }); text(c, 'BASTION SECURITY', w / 2, 128, 17, NAVY); });
  Y.pic('poundclear', 220, 100, function (c, w, h) { plate(c, w, h, AMBER, '#1a1a1a'); text(c, 'KEEP GATE CLEAR', w / 2, 36, 26, '#1a1a1a'); text(c, 'DAY AND NIGHT', w / 2, 70, 24, '#1a1a1a'); });
  Y.pic('poundexit', 200, 80, function (c, w, h) { plate(c, w, h, '#2b6a45'); text(c, 'EXIT', 74, 43, 50, '#f4f0ea'); c.fillStyle = '#f4f0ea'; c.beginPath(); c.moveTo(150, 14); c.lineTo(178, 42); c.lineTo(160, 42); c.lineTo(160, 66); c.lineTo(140, 66); c.lineTo(140, 42); c.lineTo(122, 42); c.closePath(); c.fill(); });
  'ABCDE'.split('').forEach(function (l) { Y.pic('row' + l, 80, 80, function (c, w, h) { plate(c, w, h, NAVY); text(c, l, w / 2, h / 2 + 3, 64, CREAM); }); });
  Y.pic('towed', 96, 64, function (c, w, h) { plate(c, w, h, '#ef7a1a'); text(c, 'TOWED', w / 2, 22, 28, '#141414'); text(c, 'do not cheer up', w / 2, 48, 13, '#141414', { w: 600 }); });
  Y.pic('roller', 256, 244, function (c, w, h) { c.fillStyle = '#d6d6d2'; c.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 9) { c.fillStyle = 'rgba(0,0,0,0.30)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, y + 2, w, 2); } var g = c.createLinearGradient(0, h, 0, h - 90); g.addColorStop(0, 'rgba(40,32,24,0.65)'); g.addColorStop(1, 'rgba(40,32,24,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#4a4a48'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h); c.fillRect(0, 0, w, 7); c.fillStyle = '#2a2a2a'; c.fillRect(w / 2 - 14, h - 24, 28, 5); for (y = 0; y < 14; y++) { c.fillStyle = 'rgba(96,52,24,' + (0.10 + (y * 7 % 5) * 0.05) + ')'; c.fillRect((y * 53) % 240 + 8, (y * 37) % 200, 3 + y % 4, 14 + (y * 11) % 40); } });
  Y.pic('pier', 640, 150, function (c, w, h) { text(c, 'PIER 36', w / 2, h / 2 + 6, 168, '#ffffff', { max: 630, w: 800 }); });
  Y.pic('arrow', 96, 224, function (c) { c.fillStyle = '#ece8dc'; c.beginPath(); c.moveTo(48, 0); c.lineTo(92, 96); c.lineTo(62, 96); c.lineTo(62, 224); c.lineTo(34, 224); c.lineTo(34, 96); c.lineTo(4, 96); c.closePath(); c.fill(); });

  var CARS = ['#8d9094', '#2b2d30', '#b9bcbe', '#e4e3de', '#7a1f1c', '#23344f', '#4a4f45', '#6d6250', '#a8a497', '#1f4a45', '#c9c6bd', '#39424b', '#94683a'], KINDS = ['saloon', 'saloon', 'saloon', 'wagon', 'wagon', 'wagon', 'van', 'pickup'];
  function lines(L, x, z0, n, p, len) { for (var i = 0; i <= n; i++) L.line(x - len / 2, z0 + i * p, x + len / 2, z0 + i * p, 0.1, { c: '#d8d3c2', wear: 0.52 }); }
  // a row of towed cars, side by side; face: +1 they look along +x. free: places left empty, own: something else stands there
  function row(L, letter, x, z0, n, face, free, own) {
    lines(L, x, z0, n, 2.75, 5.0); L.sign('row' + letter, x + face * 3.0, 0.014, z0 - 0.9, 0.9, 0.9, face * PI / 2, { flat: true, wear: 0.35 });
    for (var i = 0; i < n; i++) {
      var z = z0 + (i + 0.5) * 2.75, o = own && own[i]; if (free.indexOf(i) >= 0) { L.paint('oil', x + L.rnd() - 0.5, z, 1.4, 1.8, 0, { p: 0.7 }); continue; }
      var k = o ? o[0] : L.pick(KINDS), t = o && o[1] || L.pick(CARS), yaw = face * PI / 2 + (L.rnd() - 0.5) * 0.09, dx = (L.rnd() - 0.5) * 0.35; if (o && o[2]) yaw += PI; if (k === 'cart') { L.add('cart', x, z, 0.3); continue; }
      L.car(k, x + dx, z, yaw, t); if (L.rnd() < 0.35) L.paint('oil', x + dx + face * 1.3, z, 1.1, 1.5, yaw, { p: 0.5 });
      if (L.rnd() < 0.16 && k !== 'boat') L.add('coney', x + face * 3.0, z + 0.7, 0);
    }
  }

  RP.Sets.define('pound', {
    x: 2667.4, z: 4600.2, yaw: 0.6323, y: 0.15, r: 72, area: [[-1, -34], [64, -30], [64, 55.5], [-1, 55.5]], flat: [[0, -16.3], [62.3, -16.3], [62.3, 53.8], [0, 53.8]], clear: [[0, -16], [12, -16], [12, -30], [24, -30], [24, -16], [62.3, -16], [62.3, 53.8], [0, 53.8]],
    spots: { car: [18, 20, PI], gate: [18, -16, PI], out: [18, -30, PI], pete: [14.8, 15.5, 0.6], truck: [19.6, 4, PI], booth: [11.4, -13.4, 0], office: [6.2, 46, 0], van: [24, 43, -PI / 2], yard0: [16, 38, 0.4], yard1: [31, 37.5, -0.6], yard2: [33, 47, -1.6], yard3: [18, 49, 2.4], yard4: [40, 42, -1.6], yard5: [12, 41, 1.2], chase0: [18, -42, 0], chase1: [34, -44, 0], pier: [40, 51, 0] },
    build: function (L, S) {
      var i, j;
      // ---- the ground: what years of cars, forklifts and salt have done to it
      L.slab('patchy', 31.15, 18.75, 62.3, 70.1, 0, { c: '#a09d95' }); L.slab('patchy', 18, -25.3, 13, 18, 0, { c: '#a6a298', wear: 0.5 }); L.paint('cracks', 18, 10, 30, 40, 0, { p: 0.55 }); L.paint('cracks', 46, 20, 30, 50, 0.1, { p: 0.5 }); L.paint('cracks', 24, 44, 40, 20, 0, { p: 0.8 });
      [[20, -6, 5, 7, 0.02], [36, 12, 6.5, 4, 0.05], [15, 30, 3, 9, 0], [48, 40, 9, 6, 0.06], [30, 47, 4, 3, 0], [18.6, 11, 1.4, 5, 0.3]].forEach(function (p) { L.paint('patch', p[0], p[1], p[2], p[3], p[4], { c: '#7b7973', y: 0.008 }); });
      [[17, 6, 1.7, 26, 0.03], [19.4, 0, 1.7, 22, -0.06], [36.5, 14, 1.6, 30, 0.04], [26, 39, 1.7, 22, 1.4], [21, -22, 1.8, 14, 0.3], [40, 45, 1.8, 16, 1.7]].forEach(function (p) { L.paint('tyres', p[0], p[1], p[2] + 1, p[3], p[4], { p: 1.6, y: 0.010 }); }); for (i = 0; i < 16; i++) L.paint('oil', 14 + L.rnd() * 40, -10 + L.rnd() * 58, 0.6 + L.rnd() * 1.8, 0.6 + L.rnd() * 1.8, L.rnd() * 6, { p: L.rnd() });
      L.paint('dirt', 1.1, 22, 2.6, 46, 0, { c: '#6d6454' }); L.paint('dirt', 60.9, 18, 2.2, 66, 0, { c: '#6d6454' }); L.paint('dirt', 40, -15.2, 40, 1.8, 0, { c: '#6d6454' }); L.paint('dirt', 30, 53.6, 60, 2.4, 0, { c: '#5f594d' });

      // ---- the fence, and the gate in it
      S.fence = L.fence([[0.2, -16], [62, -16]], { top: 'barb', gaps: [[13.8, 22]] }).concat(L.fence([[62, -16], [62, 53.4]], { top: 'barb' }), L.fence([[0.2, 0], [0.2, -16]], { top: 'barb' }), L.fence([[62, 53.4], [0.2, 53.4]], { top: 'barb' }), L.fence([[0.2, 53.4], [0.2, 46.1]], { top: 'barb' }));
      var G = S.leaf = L.add('slidegate', 13.95, -15.72, 0, { solid: false }); G.net.push(L.net('link', 13.95, 0.18, -15.72, 0, 8.2, 2.1), L.net('barb', 13.95, 2.3, -15.72, 0, 8.2, 0.34, { tint: '#b9bdc0' }), L.net('razor', 13.95, 2.42, -15.72, 0, 8.2, 0.52, { tint: '#b9bdc0' }));
      var w = L.at(18.05, -15.72, 0); G.b = L.box({ x: w.x, z: w.z, hx: 4.1, hz: 0.06, y0: 0.05, y1: 2.6, yaw: w.yaw, mat: 'metal', see: true, thru: true, kind: 'gate' }, G, { how: 'gate', v: 5, drag: 0.16, kind: 'gate' }); G.onBreak = function () { S.off = true; };
      L.add('gatepost', 13.8, -15.95, 0); L.add('gatepost', 22.05, -15.95, 0); L.add('gatepost', 22.05, -15.45, PI); L.add('gatemotor', 23.0, -15.05, 0); L.line(13.8, -15.72, 33, -15.72, 0.09, { c: '#6b5a4a', wear: 0.1 });
      // over the gate: two tall posts, a beam and the name
      [12.9, 23.1].forEach(function (x) { L.add('mastpole', x, -16.3, 0); }); L.add('truss', 12.9, -16.3, 0); L.add('board', 18, -16.42, 0, { s: 7.6, sy: 1.9, y: 4.62, solid: false }); L.sign('pound', 18, 4.64, -16.56, 7.5, 1.87, PI); L.sign('pound', 18, 4.64, -16.28, 7.5, 1.87, 0);
      [['poundclear', 28.4, 1.5], ['poundwarn', 40.6, 1.1], ['poundwarn', 5.1, 1.1], ['poundwarn', 53, 1.1]].forEach(function (p) { L.sign(p[0], p[1], 1.02, -16.12, p[2], 0, PI); var w = L.at(p[1], -16); L.hang(S.fence.filter(function (q) { return Math.hypot(q.b.x - w.x, q.b.z - w.z) < q.len * 0.51; })[0]); });
      L.line(14.2, -13.4, 21.6, -13.4, 0.4, { c: '#e6e2d5', wear: 0.35 }); L.sign('arrow', 20.2, 0.014, -9.5, 0.8, 1.9, PI, { flat: true, wear: 0.45 }); L.sign('arrow', 16, 0.014, -20.5, 0.8, 1.9, 0, { flat: true, wear: 0.4 }); L.paint('hatch', 18, -18.6, 8.2, 3.6, 0, { c: '#d9a92b', p: 1.2, wear: 0.42 });

      // ---- the booth and its traps
      S.booth = L.add('booth', 11.0, -13.2, PI / 2); L.sign('poundrules', 11.0, 0.55, -14.22, 0.72, 0, PI); L.sign('poundstop', 12.86, 1.55, -15.0, 0.62, 0, PI * 0.5); L.add('post', 12.9, -15.0, 0, { sy: 0.88, solid: false }); [[12.6, -11.4], [12.6, -14.6]].forEach(function (p) { L.add('coney', p[0], p[1], 0); }); L.add('bags', 9.3, -14.6, 0.4); L.add('drum', 9.2, -12.6, 0, { tint: '#7f7a70' });
      [[12.2, -17.6], [23.6, -17.6]].forEach(function (p) { L.add('jersey', p[0] + (p[0] > 18 ? 1.2 : -1.2), p[1], 0.03); }); L.add('barrel', 14.1, -18, 0); L.add('barrel', 21.9, -18, 0);

      // ---- the rows. A and B stand along the way out, C and D back to back, E on the far fence
      row(L, 'A', 10.8, -8, 14, 1, [3], { 5: ['cabsuv', '#f2a600'], 9: ['cab', '#f2a600'], 12: ['cart'] });
      row(L, 'B', 25.3, -10, 15, -1, [5, 11], { 0: ['van', '#e7e4da'], 8: ['icecream', '#f3eee2'], 13: ['cab', '#f2a600'] });
      row(L, 'C', 30.7, -10, 15, 1, [2, 9], { 6: ['wagon', '#a01d1a'], 12: ['pickup', '#3e4d3c'] });
      row(L, 'D', 44.2, -10, 15, -1, [7], { 3: ['boat', '#eceae2'], 10: ['cab', '#f2a600'] });
      for (i = 0; i < 5; i++) { L.car(L.pick(KINDS), 5.0 + (L.rnd() - 0.5) * 0.3, -9.5 + i * 2.75 + (i > 2 ? 1 : 0), PI / 2 + (L.rnd() - 0.5) * 0.08, L.pick(CARS)); }

      // ---- along the shed: what nobody has come back for
      L.add('tyreheap', 3.0, 10.4, 0.3); [[1.2, 9.6], [1.9, 9.0], [1.1, 16.6], [4.6, 10.2]].forEach(function (p, i) { L.add(i % 2 ? 'tyres' : 'tyres3', p[0], p[1], i); }); L.add('can20', 2.0, 18.6, PI / 2, { tint: '#8c3b2a' }); L.add('can20', 2.05, 24.95, PI / 2 + 0.02, { tint: '#3f6173' }); L.add('can20', 2.1, 21.6, PI / 2 + 0.03, { tint: '#b98a3a', y: 2.6 }); L.car('coupe', 5.3, 28.2, PI, '#7b776c'); L.add('pallets', 2.2, 29.4, 0.2); L.add('pallets', 2.1, 30.8, -0.1); L.add('pallet', 3.6, 30.6, 0.7); L.add('dumpster', 1.7, 33.2, PI / 2, { tint: '#2f5a46' }); L.add('bags', 2.2, 35, 1);
      L.add('drum', 1.0, 36.1, 0, { tint: '#2f5d8a' }); L.add('drum', 1.65, 36.3, 0, { tint: '#2f5d8a' }); L.add('drum', 1.2, 36.8, 0, { tint: '#9a3324' });

      // the shed's side: roller doors (the middle one is real: js/rooms/pier.js), the pier's old name, lamps, pipes, and dirt up to the knee
      [5.2, 13.2, 40].forEach(function (z, k) { if (k !== 1) L.sign('roller', 0.10, 0.02, z, 4.4, 4.2, PI / 2, { c: '#8f9a92' }); L.add('beam', 0.12, z + 2.3, PI / 2, { s: 4.6, y: 4.25, solid: false }); });
      L.sign('pier', 0.10, 5.9, 23, 17, 0, PI / 2, { c: '#e6e0cf', wear: 0.42 }); for (i = 0; i < 6; i++) L.paint('under', 0.5, 4 + i * 8, 1.6, 8.6, 0, { y: 0.02 });
      [9.2, 17.4, 31.5, 44.6].forEach(function (z) { L.add('wallpipe', 0.16, z, 0); }); [5.2, 13.2, 23, 40].forEach(function (z) { L.add('walllamp', 0.1, z, PI / 2, { y: 5.1 }); });
      // ---- the open end: office, tow lorry, stacked containers on the river side
      L.add('office', 5.9, 42.2, PI / 2); L.car('towtruck', 13.5, 48.6, PI / 2 + 0.1, '#e4e3dd'); L.add('genset', 3.0, 48.9, 0.1, { tint: '#c9b23c' }); L.add('loo', 2.0, 51.6, PI / 2, { tint: '#3f7fae' }); L.sign('poundexit', 22.6, 2.0, 33.6, 1.5, 0, 0); L.add('post', 21.9, 33.5, 0, { solid: false }); L.add('post', 23.3, 33.5, 0, { solid: false });
      [[56.8, -11, 0.0, '#6d2f27'], [56.8, -8.4, 0.02, '#a7a59b'], [56.6, 0.4, 0, '#345b4a'], [56.9, 3.1, -0.02, '#32506b'], [56.8, 5.7, 0, '#7d3b2b'], [56.6, 21, 0.01, '#b0792c'], [56.8, 23.6, -0.01, '#4c5c63']].forEach(function (c) { L.add('can20', c[0], c[1], PI + c[2], { tint: c[3] }); }); [[56.9, -9.7, 0.03, '#36566e'], [56.7, 1.7, 0.02, '#8f8a7c'], [56.8, 4.4, -0.03, '#93372a'], [56.7, 22.3, 0, '#2f5a46']].forEach(function (c) { L.add('can20', c[0], c[1], PI + c[2], { tint: c[3], y: 2.59 }); }); L.add('can40', 54.5, 50.4, 0.02, { tint: '#456a80' }); L.add('can40', 52.2, 47.6, -0.02, { tint: '#8a3a2b' }); L.add('can20', 55.6, 49.2, 0.0, { tint: '#b9b5a8', y: 2.59 });
      for (i = 0; i < 4; i++) L.car(L.pick(KINDS), 56.6, 9.4 + i * 2.75, -PI / 2 + (L.rnd() - 0.5) * 0.1, L.pick(CARS)); for (i = 0; i < 4; i++) L.car(L.pick(KINDS), 56.7, 28.4 + i * 2.75, -PI / 2 + (L.rnd() - 0.5) * 0.1, L.pick(CARS));
      L.add('skip', 40.5, 50.6, 0.03, { tint: '#9a5a22' }); [[34.6, 51.4, 0.05], [31.4, 51.5, -0.02], [28.2, 51.4, 0.04]].forEach(function (p) { L.add('jersey', p[0], p[1], p[2]); }); [[21, 51.2], [22, 51.6], [22.9, 51.1]].forEach(function (p, i) { L.add('tyres', p[0], p[1], i); }); L.add('crate', 25.6, 51.3, 0.2); L.add('crate', 25.4, 51.2, 0.1, { y: 0.98, s: 0.8 }); L.add('block', 36.6, 48.2, 0.7); L.add('block', 37.6, 44.8, 1.5); L.add('block', 20.0, 44.6, 0.1); L.add('pallets', 46.8, 44.4, 0.4);
      // light
      [[22.0, 34.8, PI], [36.9, 35.0, PI * 0.9], [61.2, 12, -PI / 2], [61.2, 40, -PI / 2], [1.0, 1.0, PI / 2], [8.2, 52.4, PI]].forEach(function (p) { L.add('mast', p[0], p[1], p[2], { wide: 21, power: 0.6 }); });
      S.set = function (k) { if (S.off) { S.gate = k; return; } var d = (k - S.gate) * 8.25; if (d) { L.slide(S.leaf, d, 0); S.gate = k; } }; S.gate = 0; S.to = 1; S.speed = 0.09; S.shut = function (secs) { S.to = 0; S.speed = 1 / (secs || 11); }; S.open = function (secs) { S.to = 1; S.speed = 1 / (secs || 5); };
    },
    start: function (S) { S.off = false; S.gate = 0; S.to = 1; S.set(1); S.beep = 0; },
    on: { scene: function (S, what) { if (what === 'engine') S.shut(); }, door: function (S, id, open) { if (id === 'yard') { if (open) S.open(); else S.shut(5); } } },
    step: function (S, dt) {
      if (S.off || S.to === S.gate) return; var d = Math.sign(S.to - S.gate) * S.speed * dt, k = Math.max(0, Math.min(1, S.gate + d)); if (Math.abs(S.to - k) < 1e-4) k = S.to;
      if (d < 0) { var nose = 13.95 + k * 8.25, l = RP.Vehicles && RP.Vehicles.list || [], i; for (i = 0; i < l.length; i++) { var p = RP.Sets.local(S, l[i].pos.x, l[i].pos.z); if (Math.abs(p[1] + 15.72) < l[i].ty.len / 2 + 0.2 && p[0] > 12.5 && p[0] - l[i].ty.wid / 2 < nose && nose - p[0] < l[i].ty.wid / 2 + 0.6 && Math.abs(l[i].v) < 5) return; } }   // (it stops for whoever stands in it)
      S.set(k); S.beep -= dt; if (S.beep < 0) { S.beep = 0.9; var A = RP.Audio; if (A && A.mech) { var w = RP.Sets.place(S, [18, -15.7]); A.mech('slide', { x: w.x, y: 1, z: w.z }, 0.5); } }
    }
  });
})();
