/*
 * What stands on New York's sidewalks and roofs, built in code (RP.Furniture): one function for each thing, which returns its levels
 * of detail (0 near … 2 far). props.js says where they stand. Lengths in metres from research/craft.md; the front is +z, which for most
 * things faces the road. Colours are linear. All lettering, posters and brands are invented and drawn here (prints).
 */
(function () {
  'use strict';
  var P = RP.Pool, S = RP.Shape, F = RP.Furniture = {}, M = RP.M, TAU = Math.PI * 2, L = P.LAYER, Geo = P.Geo;
  var W = [1, 1, 1], GALV = [0.36, 0.37, 0.37], STEEL = [0.55, 0.56, 0.57], IRON = [0.02, 0.021, 0.022], GREEN = [0.018, 0.07, 0.045], RUBBER = [0.018, 0.018, 0.018], WARM = [1.0, 0.80, 0.55], BLUE = [0.012, 0.035, 0.12], ALU = [0.62, 0.63, 0.63];
  // a flat picture: its foot at x, y, z, w wide, h high, facing yaw. U: its place on a print sheet, in 512ths from the top left
  function U(x, y, w, h) { return [x / 512, 1 - (y + h) / 512, (x + w) / 512, 1 - y / 512]; }
  function flat(g, x, y, z, w, h, yaw, uv, layer, mat, col) { var c = Math.cos(yaw) * w / 2, s = -Math.sin(yaw) * w / 2; S.panel(g, [x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], col || W, mat || 'sign', layer == null ? L.print : layer, uv); }
  function two(g, x, y, z, w, h, yaw, uv, layer, mat, col, gap) { var k = gap || 0.004, a = Math.sin(yaw) * k, b = Math.cos(yaw) * k; flat(g, x + a, y, z + b, w, h, yaw, uv, layer, mat, col); flat(g, x - a, y, z - b, w, h, yaw + Math.PI, uv, layer, mat, col); }
  function box(g, x, y, z, w, h, d, c, mat, o, layer, rep) { S.box(g, x, y + h / 2, z, w / 2, h / 2, d / 2, c, mat, layer, rep, o); }   // (by its foot and whole sizes)
  function disc(g, x, y, z, r, n, c, mat, layer) { S.lathe(g, x, z, [[r, y], [0.0001, y]], n, c, mat, layer, 1); }
  function wheel(g, x, y, z, r, tr, n, c, mat, yaw) { var p = [], i, s = Math.sin(yaw || 0), k = Math.cos(yaw || 0); for (i = 0; i <= n; i++) { var a = i / n * TAU; p.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r, z - Math.cos(a) * r * s]); } S.tube(g, p, tr, 4, c, mat); }
  function lv(n, fn) { var o = []; for (var i = 0; i < n; i++) { var g = new Geo(), h = new Geo(); fn(g, i, h); o.push(h.k ? [[P.hard, g], [P.glass, h]] : [[P.hard, g]]); } return o; }
  F.geo = { U: U, flat: flat, two: two, box: box, wheel: wheel, lv: lv, chair: function () { return chair.apply(null, arguments); }, GALV: GALV, STEEL: STEEL, IRON: IRON, GREEN: GREEN };

  // ------------------------------------------------------------------ prints
  function text(c, s, x, y, px, col, o) { o = o || {}; c.fillStyle = col; c.font = (o.w || 'bold') + ' ' + px + 'px ' + (o.f || 'Arial, Helvetica, sans-serif'); c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function scaled(fn) { return function (c, n) { c.scale(n / 512, n / 512); fn(c); }; }
  function arrow(c, x, y, w, h, d) { c.beginPath(); var m = y + h / 2, a = d > 0 ? x : x + w, b = d > 0 ? x + w : x, k = d * w * 0.24; c.moveTo(a, y + h * 0.2); c.lineTo(b - k, y + h * 0.2); c.lineTo(b - k, y); c.lineTo(b, m); c.lineTo(b - k, y + h); c.lineTo(b - k, y + h * 0.8); c.lineTo(a, y + h * 0.8); c.closePath(); c.fill(); }
  function sheet(c) {
    var R = M.rng(31), i, j;
    // somebody walking (0, 0), a hand (64, 0)
    rect(c, 0, 0, 128, 64, '#050505'); c.strokeStyle = c.fillStyle = '#f4f6ff'; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(34, 12, 5.5, 0, TAU); c.fill(); c.lineWidth = 7; c.beginPath(); c.moveTo(33, 22); c.lineTo(31, 38); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(31, 38); c.lineTo(40, 46); c.lineTo(42, 58); c.moveTo(31, 38); c.lineTo(26, 48); c.lineTo(18, 57); c.moveTo(33, 22); c.lineTo(42, 30); c.lineTo(47, 34); c.moveTo(32, 23); c.lineTo(23, 29); c.lineTo(20, 38); c.stroke();
    c.strokeStyle = c.fillStyle = '#ff5a14'; c.beginPath(); c.moveTo(82, 34); c.lineTo(110, 32); c.lineTo(106, 52); c.lineTo(90, 58); c.closePath(); c.fill(); c.lineWidth = 6; [[86, 36, 84, 14], [93, 34, 92, 8], [100, 34, 100, 8], [107, 34, 108, 14], [84, 46, 74, 34]].forEach(function (q) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); });
    // a stop sign (128, 0), one way right and left (256, 0 and 48)
    rect(c, 128, 0, 128, 128, '#b01020'); c.strokeStyle = '#f2f2ee'; c.lineWidth = 5; c.beginPath(); for (i = 0; i <= 8; i++) { var a = (i + 0.5) / 8 * TAU; c[i ? 'lineTo' : 'moveTo'](192 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); } c.stroke(); text(c, 'STOP', 192, 66, 44, '#f2f2ee');
    [0, 48].forEach(function (y, k) { rect(c, 256, y, 128, 48, '#0a0a0a'); c.fillStyle = '#f2f2ee'; arrow(c, 262, y + 5, 116, 38, k ? -1 : 1); text(c, 'ONE WAY', 320 + (k ? 6 : -6), y + 25, 17, '#0a0a0a'); });
    // parking rules (384, 0) and (448, 0), 64 by 96
    [['#b3121f', 'NO', 'STANDING', '7AM-7PM', 'EXCEPT SUN'], ['#0c6b3a', '2 HOUR', 'PARKING', '9AM-7PM', 'MON-SAT']].forEach(function (q, k) { var x = 384 + k * 64; rect(c, x, 0, 64, 96, '#eceae2'); c.strokeStyle = q[0]; c.lineWidth = 2; c.strokeRect(x + 3, 3, 58, 90); text(c, q[1], x + 32, 19, k ? 14 : 22, q[0]); text(c, q[2], x + 32, 40, 10.5, q[0]); text(c, q[3], x + 32, 56, 10, q[0]); text(c, q[4], x + 32, 69, 8.5, q[0]); c.fillStyle = q[0]; arrow(c, x + 12, 77, 40, 10, k ? 1 : -1); });
    // mailbox: name and pick-up times (0, 64), 128 by 64
    rect(c, 0, 64, 128, 64, '#17305e'); text(c, 'CITY MAIL', 64, 80, 19, '#f0f0ea'); rect(c, 34, 93, 60, 31, '#eceae2'); for (i = 0; i < 5; i++) rect(c, 38, 97 + i * 5, 30 + R() * 20, 2, '#444');
    // the fronts of two newspapers in their boxes (0 and 128, 128), a wall of magazines (256, 128)
    ['THE DAILY FERRY', 'METRO LEDGER'].forEach(function (n, k) { var x = k * 128; rect(c, x, 128, 128, 128, '#dcd8cc'); text(c, n, x + 64, 142, 14, '#111', { f: 'Georgia, serif' }); rect(c, x + 6, 152, 116, 1.5, '#222'); text(c, k ? 'GEMS GONE' : 'WHO TOOK IT?', x + 64, 166, 17, '#111'); rect(c, x + 8, 178, 70, 48, k ? '#5a6a78' : '#75614c'); rect(c, x + 20, 196, 22, 30, '#2c2a2a'); rect(c, x + 50, 188, 16, 38, '#c8b08a'); for (i = 0; i < 10; i++) rect(c, x + 84, 180 + i * 4.6, 28 + R() * 8, 1.6, '#555'); for (i = 0; i < 5; i++) rect(c, x + 8, 231 + i * 4.6, 100 + R() * 10, 1.6, '#555'); });
    rect(c, 256, 128, 256, 128, '#141414'); for (j = 0; j < 4; j++) for (i = 0; i < 11; i++) { var h = R() * 360, x = 259 + i * 23, y = 130 + j * 32; rect(c, x, y, 21, 28, 'hsl(' + h + ',' + (25 + R() * 60) + '%,' + (25 + R() * 45) + '%)'); rect(c, x + 2, y + 2, 17, 5, R() < 0.5 ? '#f4f0e6' : '#181818'); c.fillStyle = 'hsl(' + (h + 150) + ',30%,' + (30 + R() * 40) + '%)'; c.beginPath(); c.arc(x + 10, y + 15, 4 + R() * 2, 0, TAU); c.fill(); rect(c, x + 5, y + 19, 11, 9, 'hsl(' + (h + 200) + ',40%,30%)'); }
    // signs: newsstand (0, 256), hot dogs (256, 256), rice and grill (0, 320), 256 by 64; meter (256, 320), 128 by 128; notice on a shed (384, 320)
    rect(c, 0, 256, 256, 64, '#1c2024'); text(c, 'NEWS  ·  CANDY  ·  SODA', 128, 289, 19, '#f2efe4');
    rect(c, 256, 256, 256, 64, '#c62a1c'); text(c, 'HOT DOGS', 330, 280, 26, '#ffe25a'); text(c, 'PRETZELS · COLD DRINKS', 384, 306, 15, '#fff'); text(c, '$4', 470, 280, 28, '#fff');
    rect(c, 0, 320, 256, 64, '#0f5a34'); text(c, 'RICE & GRILL', 128, 342, 30, '#ffe25a'); text(c, 'CHICKEN · LAMB · FALAFEL', 128, 370, 15, '#fff');
    rect(c, 256, 320, 128, 128, '#5a6064'); rect(c, 276, 332, 88, 40, '#0a2420'); text(c, 'PAY HERE', 320, 346, 15, '#9fe8c4'); text(c, '2:00 HR  $5.50', 320, 362, 10, '#9fe8c4'); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) rect(c, 282 + i * 18, 382 + j * 16, 13, 11, '#c9ccc8'); rect(c, 344, 384, 20, 6, '#101010'); rect(c, 344, 402, 20, 26, '#2a7a48');
    rect(c, 384, 320, 128, 128, '#e8e6dc'); text(c, 'WORK IN', 448, 344, 20, '#103c28'); text(c, 'PROGRESS', 448, 366, 20, '#103c28'); for (i = 0; i < 9; i++) rect(c, 394, 384 + i * 6, 70 + R() * 40, 2, '#667');
    // menu with small pictures of food (0, 384), 256 by 128
    rect(c, 0, 384, 256, 128, '#f2d24a'); for (i = 0; i < 5; i++) for (j = 0; j < 2; j++) { x = 4 + i * 50; y = 388 + j * 62; rect(c, x, y, 46, 56, '#fdfaf0'); c.fillStyle = ['#a8431c', '#c98a35', '#7a2f16', '#d8b060'][Math.floor(R() * 4)]; c.beginPath(); c.ellipse(x + 23, y + 20, 17, 11, 0, 0, TAU); c.fill(); c.fillStyle = '#6fa03a'; c.beginPath(); c.arc(x + 16, y + 17, 5, 0, TAU); c.arc(x + 31, y + 22, 4, 0, TAU); c.fill(); rect(c, x + 6, y + 37, 34, 4, '#333'); text(c, '$' + (5 + Math.floor(R() * 8)), x + 23, y + 48, 11, '#b01c18'); }
  }
  // eight posters, two to a layer, each 256 by 512
  var AD = [
    function (c) { var g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0b1c33'); g.addColorStop(0.6, '#c2703f'); g.addColorStop(1, '#f0c27a'); c.fillStyle = g; c.fillRect(0, 0, 256, 512); c.fillStyle = '#0a1220'; [[20, 230, 34], [60, 280, 40], [150, 250, 30], [190, 300, 46]].forEach(function (b) { c.fillRect(b[0], b[1], b[2], 512); }); rect(c, 112, 90, 26, 430, '#101a2c'); for (var i = 0; i < 40; i++) rect(c, 115, 100 + i * 10, 20, 3, i % 3 ? '#ffd98a' : '#5a5340'); text(c, 'HALE MERIDIAN', 128, 44, 24, '#fff', { f: 'Georgia, serif', w: 'normal' }); text(c, 'Look down on everyone.', 128, 486, 17, '#fff', { f: 'Georgia, serif', w: 'italic' }); },
    function (c) { rect(c, 0, 0, 256, 512, '#f3c317'); c.fillStyle = '#14130f'; c.beginPath(); c.arc(128, 300, 96, 0, TAU); c.fill(); c.fillStyle = '#f7f1e0'; c.beginPath(); c.arc(128, 300, 78, 0, TAU); c.fill(); c.strokeStyle = '#6a3414'; c.lineWidth = 9; c.beginPath(); c.arc(128, 300, 52, 0.3, 5); c.stroke(); text(c, 'PEARL', 128, 62, 58, '#14130f'); text(c, '& ASH', 128, 118, 58, '#14130f'); text(c, 'COFFEE THAT ARGUES BACK', 128, 450, 15, '#14130f'); },
    function (c) { var g = c.createRadialGradient(128, 230, 10, 128, 230, 300); g.addColorStop(0, '#ff5a7a'); g.addColorStop(0.5, '#8a1048'); g.addColorStop(1, '#1a0418'); c.fillStyle = g; c.fillRect(0, 0, 256, 512); c.fillStyle = '#120210'; c.beginPath(); c.arc(128, 190, 30, 0, TAU); c.fill(); c.beginPath(); c.moveTo(80, 400); c.quadraticCurveTo(96, 220, 128, 222); c.quadraticCurveTo(160, 220, 176, 400); c.fill(); c.lineWidth = 16; c.strokeStyle = '#120210'; c.beginPath(); c.moveTo(150, 240); c.lineTo(214, 150); c.moveTo(106, 240); c.lineTo(46, 170); c.stroke(); text(c, 'MIDNIGHT', 128, 52, 40, '#ffe9b0', { f: 'Georgia, serif' }); text(c, 'MATINEE', 128, 92, 40, '#ffe9b0', { f: 'Georgia, serif' }); text(c, 'THE MUSICAL', 128, 436, 24, '#fff'); text(c, 'ROSALIND THEATRE · W 45 ST', 128, 470, 13, '#ffd0dc'); },
    function (c) { rect(c, 0, 0, 256, 512, '#e9eef2'); c.fillStyle = '#17191c'; c.beginPath(); c.roundRect(68, 110, 120, 246, 18); c.fill(); var g = c.createLinearGradient(74, 116, 182, 350); g.addColorStop(0, '#36c7ff'); g.addColorStop(0.5, '#7a4bff'); g.addColorStop(1, '#ff7a4b'); c.fillStyle = g; c.beginPath(); c.roundRect(74, 116, 108, 234, 13); c.fill(); text(c, 'nova 9', 128, 62, 52, '#17191c', { w: '300' }); text(c, 'It already knows.', 128, 410, 22, '#17191c', { w: 'normal' }); text(c, 'COBALT', 128, 470, 18, '#7a4bff'); },
    function (c) { var g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#4fb3e6'); g.addColorStop(0.62, '#d9f0f6'); g.addColorStop(0.63, '#0f6f86'); g.addColorStop(1, '#0a3f55'); c.fillStyle = g; c.fillRect(0, 0, 256, 512); c.fillStyle = '#f4f4ef'; c.beginPath(); c.moveTo(30, 306); c.lineTo(226, 306); c.lineTo(208, 346); c.lineTo(50, 346); c.fill(); rect(c, 66, 272, 124, 34, '#f0a01c'); for (var i = 0; i < 7; i++) rect(c, 74 + i * 16, 280, 10, 12, '#14445a'); text(c, 'TAKE THE', 128, 70, 34, '#fff'); text(c, 'LONG WAY', 128, 110, 42, '#fff'); text(c, 'HARBOR FERRY · EVERY 20 MIN', 128, 440, 14, '#fff'); },
    function (c) { rect(c, 0, 0, 256, 512, '#101214'); c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.strokeRect(14, 14, 228, 484); c.fillStyle = '#dff3ff'; c.beginPath(); c.moveTo(128, 350); c.lineTo(52, 226); c.lineTo(84, 186); c.lineTo(172, 186); c.lineTo(204, 226); c.closePath(); c.fill(); c.strokeStyle = '#7fb4cc'; c.lineWidth = 2; c.beginPath(); c.moveTo(52, 226); c.lineTo(204, 226); c.moveTo(84, 186); c.lineTo(104, 226); c.lineTo(128, 350); c.lineTo(152, 226); c.lineTo(172, 186); c.moveTo(104, 226); c.lineTo(128, 186); c.lineTo(152, 226); c.stroke(); text(c, 'CASTELLAN', 128, 90, 30, '#c9a24a', { f: 'Georgia, serif' }); text(c, 'W 47 ST', 128, 126, 16, '#c9a24a', { f: 'Georgia, serif' }); text(c, 'Insured. Mostly.', 128, 430, 20, '#e8e4d8', { f: 'Georgia, serif', w: 'italic' }); },
    function (c) { rect(c, 0, 0, 256, 512, '#cf2f22'); c.fillStyle = '#fff6e0'; c.beginPath(); c.moveTo(128, 400); c.lineTo(48, 210); c.quadraticCurveTo(128, 160, 208, 210); c.fill(); c.fillStyle = '#e88a1c'; c.beginPath(); c.moveTo(128, 384); c.lineTo(58, 218); c.quadraticCurveTo(128, 178, 198, 218); c.fill(); c.fillStyle = '#a61a14'; [[110, 232], [148, 242], [126, 278], [138, 322]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 13, 0, TAU); c.fill(); }); text(c, 'BIG SAL', 128, 62, 54, '#fff6e0'); text(c, 'BY THE SLICE', 128, 112, 27, '#ffd45a'); text(c, 'OPEN LATER THAN YOU', 128, 450, 18, '#fff6e0'); },
    function (c) { rect(c, 0, 0, 256, 512, '#16323a'); c.fillStyle = '#e8d9b8'; c.beginPath(); c.arc(128, 220, 74, Math.PI, 0); c.lineTo(202, 330); c.lineTo(54, 330); c.fill(); rect(c, 92, 236, 72, 94, '#16323a'); c.fillStyle = '#e8d9b8'; c.beginPath(); c.arc(128, 276, 12, 0, TAU); c.fill(); rect(c, 123, 280, 10, 30, '#e8d9b8'); text(c, 'BASTION', 128, 70, 46, '#e8d9b8'); text(c, 'PRIVATE SECURITY', 128, 106, 18, '#e8d9b8'); text(c, 'We see you.', 128, 400, 28, '#fff', { w: 'normal' }); text(c, '(212) 555-0147', 128, 452, 18, '#e8d9b8'); }
  ];
  F.prints = function () {
    P.print('print', scaled(sheet)); P.print('spare', scaled(grating));
    // (the posters wait until the loading screen has nothing else to do: 12 ms each)
    ['ads', 'ads2', 'ads3', 'ads4'].forEach(function (n, i) { P.later(function () { P.print(n, scaled(function (c) { [0, 1].forEach(function (k) { c.save(); c.beginPath(); c.rect(k * 256, 0, 256, 512); c.clip(); c.translate(k * 256, 0); AD[i * 2 + k](c); c.restore(); }); }));  if (i === 3) P.printed(); }); });
  };
  // a green street name blade, or a stop's name with the routes that call there (its colours are the real lines')
  var LINE = { 1: '#d8292f', 2: '#d8292f', 3: '#d8292f', 4: '#00863a', 5: '#00863a', 6: '#00863a', 7: '#a8329a', A: '#0a3fa0', C: '#0a3fa0', E: '#0a3fa0', B: '#f26a21', D: '#f26a21', F: '#f26a21', M: '#f26a21', G: '#6cbe45', J: '#8c5a2a', Z: '#8c5a2a', L: '#9a9c9f', N: '#f7c81e', Q: '#f7c81e', R: '#f7c81e', W: '#f7c81e', S: '#70757a' };
  F.word = function (s) {
    return function (c, w, h) {
      if (s.indexOf('|') < 0) { rect(c, 0, 0, w, h, { '~': '#5a3418', '#': '#121416', '*': '#152a5c' }[s[0]] || '#0b6b3c'); s = s.replace(/^[~#*]/, ''); c.strokeStyle = '#eef2ec'; c.lineWidth = 2.5; c.strokeRect(3, 3, w - 6, h - 6); var m = /^(.*?) (St|Av|Pl|Blvd|Sq|Rd|Dr|Ln|Ter|Pkwy|Ct|Hwy|Alley)( [NSEW])?$/.exec(s); if (m) { c.font = 'bold 40px Arial, Helvetica, sans-serif'; var a = Math.min(c.measureText(m[1]).width, w - 62), t = a + 38, x = (w - t) / 2; text(c, m[1], x, h / 2 + 2, 40, '#f4f6f2', { a: 'left', max: w - 62 }); text(c, m[2] + (m[3] || ''), x + a + 5, h / 2 - 4, 22, '#f4f6f2', { a: 'left', max: 34 }); } else text(c, s, w / 2, h / 2 + 2, 38, '#f4f6f2', { max: w - 20 }); return; }
      if (s[0] === '%') {   // Chinatown: English over Chinese on a blade 1 m by 0.36 m
        var q = s.slice(1).split('|'); c.scale(1, 64 / 92); rect(c, 0, 0, w, 92, '#0b6b3c'); c.strokeStyle = '#eef2ec'; c.lineWidth = 2.5; c.strokeRect(3, 3, w - 6, 86); text(c, q[0], w / 2, 28, 36, '#f4f6f2', { max: w - 24 }); c.fillStyle = '#f4f6f2'; c.font = 'bold 38px "Noto Sans CJK TC", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q[1].split('').join('\u2009'), w / 2, 66, w - 24); return;
      }
      if (s[0] === '^') return board(c, s, w, h);
      if (s[0] === '=') {   // the plate at a bus stop: its lines, and the street it is at
        var a = s.slice(1).split('|'), l = a[0].split(' '), two = l.length > 4, i, n = two ? Math.ceil(l.length / 2) : l.length; rect(c, 0, 0, w, h, '#123a7c'); rect(c, 0, 39, w, 25, '#e9ebe8'); text(c, a[1], w / 2, 52, 22, '#15181c', { max: w - 12 });
        for (i = 0; i < l.length; i++) text(c, l[i].replace('+', '-SBS'), w * ((i % n) + 0.5) / n, two ? 10 + Math.floor(i / n) * 19 : 21, two ? 18 : 33, '#fff', { max: w / n - 8 }); return;
      }
      rect(c, 0, 0, w, h, '#0d0e10'); rect(c, 0, 5, w, 2, '#e8e8e4'); var q = s.split('|'), r = q[0].split(/[\s,-]+/).filter(Boolean).slice(0, 9); text(c, q[1], 8, 23, 21, '#f6f6f2', { a: 'left', max: w - 16 });
      r.forEach(function (k, i) { c.fillStyle = LINE[k[0]] || '#70757a'; c.beginPath(); c.arc(19 + i * 26, 48, 11.5, 0, TAU); c.fill(); text(c, k[0], 19 + i * 26, 49, 16, 'NQRW'.indexOf(k[0]) >= 0 ? '#111' : '#fff'); });
    };
  };

  // the sign at a stair to the subway: 256 by 128, in two halves (^0 the upper, ^1 the lower): the station, its lines, small ones for the rest of the complex; or the board on its rail (^2)
  function dots(c, r, x, y, R, gap) { r.forEach(function (k, i) { var X = x + R + i * gap; c.fillStyle = LINE[k] || '#70757a'; c.beginPath(); c.arc(X, y, R, 0, TAU); c.fill(); text(c, k, X, y + R * 0.08, R * 1.45, 'NQRW'.indexOf(k) >= 0 ? '#111' : '#fff'); }); }
  function board(c, s, w, h) {
    rect(c, 0, 0, w, h, '#0d0e10'); if (s[1] === '2') { text(c, 'Subway', 10, 35, 46, '#f6f6f2', { a: 'left', max: 170 }); return; }
    var q = s.slice(3).split('|'), r = q[0].split(' '), o = (q[2] || '').split(' ').filter(Boolean), two = r.length > 6, n = two ? Math.ceil(r.length / 2) : r.length, R = two ? 15 : Math.min(23, (w - 20) / n / 2 - 2), i;
    c.translate(0, s[1] === '1' ? -64 : 0); rect(c, 0, 4, w, 2, '#e8e8e4'); text(c, q[1].replace(/ St\b/g, ' Street').replace(/ Av\b/g, ' Avenue') + (q[1].length < 12 ? ' Station' : ''), 9, 24, 28, '#f6f6f2', { a: 'left', max: w - 18 });
    for (i = 0; i < (two ? 2 : 1); i++) dots(c, r.slice(i * n, (i + 1) * n), 9, two ? 58 + i * 33 : 66, R, R * 2 + 4); if (o.length) dots(c, o, 9, two ? 116 : 109, two ? 8 : 10, two ? 18 : 23);
  }

  // ------------------------------------------------------------------ the sidewalk
  var J = F.make = {};
  J.hydrant = function () {
    return lv(3, function (g, l) {
      var n = [12, 7, 4][l], K = [0.022, 0.022, 0.024], cap = ALU;
      S.lathe(g, 0, 0, [[0.19, 0], [0.19, 0.05], [0.125, 0.06], [0.115, 0.42], [0.125, 0.44], [0.125, 0.68], [0.15, 0.69], [0.15, 0.735]], n, K, 'paint');
      S.lathe(g, 0, 0, [[0.15, 0.735], [0.145, 0.76], [0.12, 0.83], [0.06, 0.88], [0.035, 0.885], [0.035, 0.935], [0.001, 0.94]], n, cap, 'galv', null, 1, { smooth: l < 2 }); if (l === 2) return;
      [-0.785, 0.785].forEach(function (a, i) { var s = Math.sin(a), c = Math.cos(a), r = i ? 0.055 : 0.075; S.tube(g, [[s * 0.09, 0.56, c * 0.09], [s * 0.2, 0.56, c * 0.2]], r * 0.85, l ? 5 : 8, K, 'paint'); S.tube(g, [[s * 0.195, 0.56, c * 0.195], [s * 0.245, 0.56, c * 0.245], [s * 0.2455, 0.56, c * 0.2455], [s * 0.275, 0.56, c * 0.275]], [r, r, 0.02, 0.02], l ? 5 : 8, cap, 'galv'); if (!l) { S.tube(g, [[s * 0.244, 0.56, c * 0.244], [s * 0.2445, 0.56, c * 0.2445]], [r, 0.0001], 8, cap, 'galv'); S.tube(g, [[s * 0.22, 0.5, c * 0.22], [s * 0.19, 0.40, c * 0.18], [s * 0.125, 0.46, c * 0.125]], 0.006, 3, STEEL, 'steel'); } });
      if (!l) for (var i = 0; i < 6; i++) { var a = i / 6 * TAU; box(g, Math.sin(a) * 0.137, 0.665, Math.cos(a) * 0.137, 0.022, 0.09, 0.022, STEEL, 'steel', { skip: 'b' }); }
    });
  };
  J.guardpipe = function () { return lv(2, function (g, l) { S.lathe(g, 0, 0, [[0.055, 0], [0.055, 0.84], [0.045, 0.875], [0.001, 0.885]], l ? 5 : 10, [0.36, 0.36, 0.35], 'galv'); if (!l) S.lathe(g, 0, 0, [[0.056, 0.66], [0.056, 0.74]], 10, [0.55, 0.4, 0.02], 'paint'); }); };
  // the arm of a cobra head lamp: from the top of an eight-sided post, 2.4 m out over the road
  function cobra(g, l, y) {
    if (l < 2) { S.tube(g, l ? [[0, y - 0.9, 0.04], [0, y - 0.12, 0.7], [0, y, 2.0]] : [[0, y - 0.95, 0.05], [0, y - 0.62, 0.28], [0, y - 0.3, 0.68], [0, y - 0.1, 1.2], [0, y, 1.95]], 0.034, l ? 4 : 6, GALV, 'galv'); if (!l) S.tube(g, [[0, y - 1.35, 0.05], [0, y - 0.32, 0.66]], 0.016, 4, GALV, 'galv'); } else S.tube(g, [[0, y - 0.7, 0], [0, y, 2.0]], 0.035, 3, GALV, 'galv');
    if (l === 2) { box(g, 0, y - 0.04, 2.2, 0.26, 0.1, 0.6, GALV, 'galv', { skip: 'b' }); S.panel(g, [-0.12, y - 0.045, 1.95], [0.12, y - 0.045, 1.95], [0.12, y - 0.045, 2.48], [-0.12, y - 0.045, 2.48], WARM, 'lamp', L.paint); return; }
    var sec = [[1.88, 0.05, 0.05], [2.02, 0.1, 0.065], [2.18, 0.155, 0.085], [2.42, 0.17, 0.08], [2.56, 0.12, 0.045]], i, k, id = [], a = l ? 4 : 8; sec.forEach(function (s, q) { id.push([]); for (i = 0; i <= a; i++) { var t = i / a * Math.PI, nx = Math.cos(t), ny = Math.sin(t); id[q].push(g.v(nx * s[1], y - 0.03 + ny * s[2] * 1.5, s[0], nx, ny + 0.2, q > 3 ? 0.6 : q < 1 ? -0.4 : 0, GALV, 1, i, q, L.paint, 'galv')); } }); for (k = 0; k < sec.length - 1; k++) for (i = 0; i < a; i++) g.q(id[k][i], id[k + 1][i], id[k + 1][i + 1], id[k][i + 1]);
    S.panel(g, [-0.13, y - 0.032, 1.9], [0.13, y - 0.032, 1.9], [0.13, y - 0.032, 2.56], [-0.13, y - 0.032, 2.56], GALV, 'galv', L.paint); S.panel(g, [-0.1, y - 0.036, 2.1], [0.1, y - 0.036, 2.1], [0.1, y - 0.036, 2.46], [-0.1, y - 0.036, 2.46], WARM, 'lamp', L.paint);
  }
  function post(g, l, h, r0, r1) { var n = l > 1 ? 4 : 8; S.lathe(g, 0, 0, l ? [[r0, 0], [r1, h]] : [[r0 * 1.9, 0], [r0 * 1.9, 0.02], [r0 * 1.55, 0.05], [r0 * 1.5, 0.42], [r0 * 1.12, 0.5], [r0, 0.52], [r1, h], [0.001, h + 0.03]], n, GALV, 'galv', null, 1, { flat: true, turn: TAU / 16 }); }
  J.lamp = function () { return lv(3, function (g, l) { post(g, l, 8.5, 0.105, 0.06); cobra(g, l, 9.1); if (!l) { box(g, 0, 0.95, 0.105, 0.11, 0.2, 0.012, [0.3, 0.31, 0.31], 'galv'); } }); };
  J.lampTop = function () { return lv(3, function (g, l) { S.lathe(g, 0, 0, [[0.075, 5.7], [0.055, 8.5], [0.001, 8.53]], l > 1 ? 4 : 8, GALV, 'galv', null, 1, { flat: true, turn: TAU / 16 }); cobra(g, l, 9.1); }); };
  // the Bishop's Crook: a fluted black post that curls over, with a leaf scroll and a hanging teardrop of light
  J.crook = function () {
    return lv(3, function (g, l) {
      var n = [12, 7, 4][l], K = IRON, i, p, a;
      S.lathe(g, 0, 0, l > 1 ? [[0.2, 0], [0.09, 1.1], [0.05, 6.4]] : [[0.24, 0], [0.24, 0.1], [0.2, 0.14], [0.21, 0.2], [0.15, 0.32], [0.13, 0.9], [0.165, 0.98], [0.165, 1.04], [0.1, 1.12], [0.085, 1.25], [0.062, 5.6], [0.085, 5.64], [0.085, 5.72], [0.05, 5.78], [0.045, 6.5]], n, K, 'paint');
      p = [[0, 6.4, 0], [0, 6.9, 0]]; for (i = 0; i <= (l ? 5 : 12); i++) { a = i / (l ? 5 : 12) * Math.PI * 1.12; p.push([0, 7.35 + Math.sin(a) * 0.65, 0.56 - Math.cos(a) * 0.56]); } S.tube(g, p, l > 1 ? 0.035 : 0.032, l ? 4 : 6, K, 'paint');
      if (!l) { var q = []; for (i = 0; i <= 14; i++) { a = i / 14 * 4.6; var r = 0.3 * (1 - i / 14 * 0.72); q.push([0, 7.2 + Math.sin(a) * r, 0.34 - Math.cos(a) * r]); } S.tube(g, q, 0.016, 4, K, 'paint'); S.tube(g, [[0, 6.6, 0.03], [0, 6.85, 0.2], [0, 7.0, 0.1]], 0.014, 4, K, 'paint'); }
      var x = p[p.length - 1], zz = x[2], y = x[1]; S.lathe(g, 0, zz, l > 1 ? [[0.2, y - 0.42], [0.05, y]] : [[0.21, y - 0.42], [0.2, y - 0.36], [0.12, y - 0.22], [0.07, y - 0.1], [0.035, y + 0.02]], n, K, 'paint'); S.lathe(g, 0, zz, l > 1 ? [[0.001, y - 0.72], [0.18, y - 0.42]] : [[0.001, y - 0.76], [0.07, y - 0.73], [0.135, y - 0.62], [0.17, y - 0.48], [0.185, y - 0.42]], n, WARM, 'lamp', null, 1, { smooth: true });
    });
  };
  // the city's green wire basket with a bag in it
  J.basket = function () {
    return lv(3, function (g, l) {
      var K = [0.02, 0.062, 0.04], i, a, n = [30, 14, 0][l], h = 0.86, r = 0.24, R = 0.3, b = [0.02, 0.02, 0.022];
      if (l === 2) { S.lathe(g, 0, 0, [[r, 0.02], [R, h]], 6, [0.03, 0.05, 0.038], 'dull'); disc(g, 0, 0.7, 0, 0.28, 6, b, 'dull'); return; }
      for (i = 0; i < n; i++) { a = i / n * TAU; var s = Math.sin(a), c = Math.cos(a); S.tube(g, [[s * r, 0.03, c * r], [s * R, h, c * R]], l ? 0.007 : 0.0045, 3, K, 'paint'); }
      [[0.03, r + 0.003, 0.012], [0.3, 0.262, 0.006], [0.57, 0.281, 0.006], [h, R, 0.014]].forEach(function (q, k) { if (l && k === 1) return; var p = []; for (i = 0; i <= (l ? 8 : 16); i++) { a = i / (l ? 8 : 16) * TAU; p.push([Math.sin(a) * q[1], q[0], Math.cos(a) * q[1]]); } S.tube(g, p, q[2], l ? 3 : 4, K, 'paint'); });
      S.lathe(g, 0, 0, [[0.2, 0.05], [0.245, 0.4], [0.268, 0.8], [0.3, 0.875], [0.325, 0.83], [0.318, 0.74]], l ? 8 : 14, b, 'gloss', L.film, 2, { smooth: true }); disc(g, 0, 0.62, 0, 0.26, l ? 8 : 14, [0.05, 0.045, 0.04], 'dull');
      if (!l) { box(g, 0.08, 0.61, 0.03, 0.1, 0.13, 0.1, [0.75, 0.72, 0.66], 'dull', { yaw: 0.5, skip: 'b' }); box(g, -0.09, 0.6, 0.06, 0.16, 0.05, 0.12, [0.32, 0.2, 0.1], 'dull', { yaw: 1.1, skip: 'b' }); S.lathe(g, -0.02, -0.1, [[0.035, 0.6], [0.045, 0.73], [0.048, 0.73], [0.048, 0.745], [0.001, 0.75]], 8, [0.8, 0.8, 0.78], 'plastic'); }
    });
  };
  J.mailbox = function () {
    return lv(3, function (g, l) {
      var w = 0.62, d = 0.62, h0 = 0.16, h1 = 0.98, i, n = [10, 5, 2][l], q = [], x = w / 2, prev; box(g, 0, h0, 0, w, h1 - h0, d, BLUE, 'gloss', { skip: 't' });
      for (i = 0; i <= n; i++) { var a = i / n * Math.PI; q.push([h1 + Math.sin(a) * 0.29, Math.cos(a) * d / 2, Math.sin(a), Math.cos(a)]); }
      for (i = 0; i < n; i++) { var A = q[i], B = q[i + 1], f = function (e, sx) { return g.v(sx * x, e[0], e[1], 0, e[2], e[3], BLUE, 1, sx, e[0], L.paint, 'gloss'); }; g.q(f(A, 1), f(B, 1), f(B, -1), f(A, -1)); [1, -1].forEach(function (s) { var v = function (yy, zz) { return g.v(s * x, yy, zz, s, 0, 0, BLUE, 1, zz, yy, L.paint, 'gloss'); }; var o = [v(h1, A[1]), v(h1, B[1]), v(B[0], B[1]), v(A[0], A[1])]; if (s > 0) g.q(o[0], o[1], o[2], o[3]); else g.q(o[3], o[2], o[1], o[0]); }); }
      if (l < 2) { [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { box(g, c[0] * (x - 0.04), 0, c[1] * (d / 2 - 0.04), 0.06, h0, 0.06, BLUE, 'paint', { skip: 'tb' }); }); flat(g, 0, 0.56, d / 2 + 0.004, 0.5, 0.25, 0, U(0, 64, 128, 64), L.print, 'gloss'); flat(g, 0, 0.56, -d / 2 - 0.004, 0.5, 0.25, Math.PI, U(0, 64, 128, 64), L.print, 'gloss'); }
      if (!l) { S.panel(g, [-0.26, 0.985, 0.312], [0.26, 0.985, 0.312], [0.26, 1.17, 0.252], [-0.26, 1.17, 0.252], [0.02, 0.05, 0.16], 'gloss', L.paint); S.tube(g, [[-0.19, 1.13, 0.27], [-0.19, 1.13, 0.325], [0.19, 1.13, 0.325], [0.19, 1.13, 0.27]], 0.01, 5, STEEL, 'steel'); box(g, 0, 0.2, d / 2 + 0.003, 0.5, 0.32, 0.006, [0.014, 0.04, 0.135], 'gloss'); }
    });
  };
  // black rubbish bags at the curb: k = 0 a few, 1 a heap, 2 with clear recycling and boxes
  function bag(g, R, x, y, z, r, c, l) {
    // a sack of soft things: flat where it lies, bulging unevenly, drawn up to a knot, with folds running to it
    var n = l ? 7 : 16, m = l ? 5 : 10, i, j, id = [], ph = R() * 9, sq = 0.5 + R() * 0.16, sx = 0.95 + R() * 0.3, bx = [R() * 6, R() * 6, R() * 6], tx = (R() - 0.5) * 0.5, tz = (R() - 0.5) * 0.4, H = r * sq * 2.05;
    for (j = 0; j <= m; j++) { var t = j / m, rr = t < 0.45 ? 0.80 + 0.24 * Math.sin(t / 0.45 * Math.PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.45) / 0.57, 1.75)), 0.72) * 1.04, up = t < 0.45 ? 0.05 : (t - 0.45) * 1.7;
      for (i = 0; i <= n; i++) { var a = i % n / n * TAU, fold = Math.max(0, t - 0.35), w = 1 + 0.16 * Math.sin(a * 2 + bx[0] + t * 2) + 0.13 * Math.sin(a * 3 + bx[1] - t * 4) + 0.05 * Math.sin(a * 5 + bx[2] + t * 7) + fold * 0.13 * (i % 2 ? 1 : -1), q = rr * r * w, px = Math.sin(a) * q * sx + tx * r * t, pz = Math.cos(a) * q / sx + tz * r * t; id.push(g.v(x + px, y + t * H * (1 + 0.06 * Math.sin(a * 2 + ph)), z + pz, Math.sin(a), up + (t < 0.2 ? -0.5 : 0), Math.cos(a), c, 1, i / n * 2.4, t * 1.3, L.film, 'gloss')); } }
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var b = j * (n + 1) + i; g.q(id[b], id[b + 1], id[b + n + 2], id[b + n + 1]); }
    if (!l) { S.lathe(g, x + tx * r, z + tz * r, [[r * 0.2, y + H * 0.96], [r * 0.07, y + H * 1.05], [r * 0.24, y + H * 1.2], [0.001, y + H * 1.14]], 6, c, 'gloss', L.film, 3, { flat: true }); }
  }
  J.bags = function (k) {
    return lv(3, function (g, l) {
      var R = M.rng(90 + k), B = [0.013, 0.013, 0.015], C = [0.13, 0.155, 0.18], L0 = [[[-0.45, 0, 0], [0.12, 0, 0.12], [0.55, 0, -0.12]], [[-0.85, 0, 0], [-0.3, 0, 0.16], [0.3, 0, -0.05], [0.85, 0, 0.1], [-0.5, 0.33, 0.02], [0.1, 0.35, 0.05], [0.62, 0.32, 0]], [[-0.7, 0, 0.05], [-0.1, 0, 0], [0.45, 0, 0.12], [-0.38, 0.32, 0]]][k];
      L0.forEach(function (q, i) { bag(g, R, q[0], q[1], q[2], 0.31 + R() * 0.07, k === 2 && i % 2 ? C : B, l); if (l === 2 && 0) return; });
      if (k === 2) { var K = [0.36, 0.23, 0.12]; box(g, 1.02, 0, -0.08, 0.5, 0.62, 0.08, K, 'dull', { yaw: 0.2 }); box(g, 1.05, 0, 0.06, 0.62, 0.45, 0.07, K, 'dull', { yaw: 0.05 }); if (!l) box(g, 1.02, 0, 0.17, 0.4, 0.34, 0.06, [0.42, 0.28, 0.15], 'dull', { yaw: -0.12 }); }
    });
  };
  J.bag1 = function () { return lv(3, function (g, l) { bag(g, M.rng(97), 0, 0, 0, 0.33, [0.013, 0.013, 0.015], l); }); };
  var NEWS = [[0.42, 0.03, 0.03], [0.02, 0.09, 0.32], [0.72, 0.42, 0.02], [0.5, 0.5, 0.48], [0.02, 0.22, 0.11], [0.03, 0.03, 0.035]];
  J.news = function (k) {
    return lv(3, function (g, l) {
      for (var i = 0; i < 2 + k; i++) { var x = (i - (1 + k) / 2) * 0.47, c = NEWS[(i * 2 + k * 3) % 6]; box(g, x, 0.38, 0, 0.42, 0.76, 0.38, c, 'paint', { skip: 'b' }); if (l === 2) { box(g, x, 0, 0, 0.12, 0.38, 0.12, c, 'paint'); continue; }
        box(g, x, 0.02, 0, 0.1, 0.36, 0.1, c, 'paint', { skip: 'tb' }); box(g, x, 0, 0, 0.36, 0.025, 0.34, c, 'paint', { skip: 'b' }); flat(g, x, 0.66, -0.193, 0.35, 0.4, Math.PI, U(i % 2 * 128, 128, 128, 128), L.print, 'gloss'); box(g, x, 0.43, -0.195, 0.35, 0.18, 0.012, c.map(function (v) { return v * 0.75; }), 'paint', { skip: 'f' }); if (!l) { S.tube(g, [[x - 0.1, 0.64, -0.195], [x - 0.1, 0.64, -0.235], [x + 0.1, 0.64, -0.235], [x + 0.1, 0.64, -0.195]], 0.008, 4, STEEL, 'steel'); box(g, x, 1.14, 0.02, 0.42, 0.06, 0.3, c, 'paint', { skip: 'b' }); } }
    });
  };
  J.meter = function () { return lv(2, function (g, l) { var c = [0.13, 0.145, 0.16]; box(g, 0, 0, 0, 0.3, 1.45, 0.24, c, 'paint', { skip: 'b' }); box(g, 0, 1.45, 0, 0.34, 0.1, 0.28, [0.02, 0.09, 0.3], 'paint', { skip: 'b' }); flat(g, 0, 0.92, -0.124, 0.27, 0.42, Math.PI, U(256, 320, 128, 128), L.print, 'gloss'); if (l) return; S.tube(g, [[0, 1.55, 0], [0, 1.78, 0]], 0.02, 6, GALV, 'galv'); S.box(g, 0, 1.8, 0, 0.2, 0.012, 0.15, [0.01, 0.015, 0.05], 'gloss'); box(g, 0, 0.3, -0.122, 0.24, 0.4, 0.006, c.map(function (v) { return v * 0.8; }), 'paint'); }); };
  J.rack = function () { return lv(2, function (g, l) { wheel(g, 0, 0.56, 0, 0.32, 0.026, l ? 9 : 20, GALV, 'galv', Math.PI / 2); S.tube(g, [[0, 0.56, -0.32], [0, 0.56, 0.32]], 0.022, l ? 3 : 6, GALV, 'galv'); S.lathe(g, 0, 0, [[0.09, 0], [0.09, 0.015], [0.04, 0.03], [0.035, 0.26]], l ? 4 : 8, GALV, 'galv'); }); };
  // a bicycle, along x. Its colour is the thing's tint
  J.bike = function () {
    return lv(3, function (g, l) {
      var r = 0.335, a = [-0.51, 0.35, 0], b = [0.51, 0.35, 0], n = [22, 10, 7][l], c = W, h = [0.36, 0.78, 0], s = [-0.17, 0.82, 0], k = [-0.05, 0.29, 0], t = l > 1 ? 3 : l ? 3 : 6;
      [a, b].forEach(function (w) { wheel(g, w[0], w[1], 0, r, 0.018, n, RUBBER, 'dull'); if (!l) { wheel(g, w[0], w[1], 0, r - 0.028, 0.009, n, STEEL, 'steel'); for (var i = 0; i < 14; i++) { var q = i / 14 * TAU; S.tube(g, [[w[0], w[1], i % 2 ? 0.025 : -0.025], [w[0] + Math.cos(q) * (r - 0.03), w[1] + Math.sin(q) * (r - 0.03), 0]], 0.0018, 3, STEEL, 'steel'); } S.tube(g, [[w[0], w[1], -0.05], [w[0], w[1], 0.05]], 0.02, 6, STEEL, 'steel'); } });
      [[k, h, 0.018], [s, h, 0.016], [k, s, 0.016], [a, k, 0.01], [a, s, 0.009], [h, b, 0.014]].forEach(function (e) { S.tube(g, [e[0], e[1]], l > 1 ? 0.018 : e[2], t, c, 'gloss'); }); S.tube(g, [s, [-0.2, 0.93, 0]], 0.013, t, STEEL, 'steel'); box(g, -0.21, 0.93, 0, 0.26, 0.045, 0.13, RUBBER, 'dull'); S.tube(g, [h, [0.33, 0.95, 0]], 0.013, t, STEEL, 'steel'); S.tube(g, [[0.38, 0.97, -0.27], [0.33, 0.95, -0.05], [0.33, 0.95, 0.05], [0.38, 0.97, 0.27]], 0.012, t, RUBBER, 'dull'); if (l) return;
      wheel(g, k[0], k[1], 0.05, 0.09, 0.006, 14, [0.1, 0.1, 0.1], 'steel'); S.tube(g, [[k[0], k[1] + 0.088, 0.05], [a[0], a[1] + 0.035, 0.05]], 0.005, 3, RUBBER, 'dull'); S.tube(g, [[k[0], k[1] - 0.088, 0.05], [a[0], a[1] - 0.035, 0.05]], 0.005, 3, RUBBER, 'dull'); S.tube(g, [k, [0.08, 0.18, 0.08]], 0.009, 4, STEEL, 'steel'); S.tube(g, [k, [-0.18, 0.4, -0.08]], 0.009, 4, STEEL, 'steel'); box(g, 0.09, 0.165, 0.12, 0.09, 0.02, 0.08, RUBBER, 'dull'); box(g, -0.19, 0.39, -0.12, 0.09, 0.02, 0.08, RUBBER, 'dull');
    });
  };
  // a bus stop: its post, a round blue sign with a bus (our own drawing), the plate with its lines (one of the words) and the case with the times. The bus goes towards +z
  J.busstop = function () {
    return lv(3, function (g, l) {
      var C = [0.09, 0.13, 0.115], BL = [0.012, 0.055, 0.24], n = [20, 12, 8][l], Y = 2.86, i; S.tube(g, [[0, 0, 0], [0, 3.05, 0]], 0.034, [8, 5, 3][l], C, 'paint'); if (l < 2) S.lathe(g, 0, 0, [[0.09, 0], [0.085, 0.03], [0.036, 0.07]], 8, C, 'paint');
      [-1, 1].forEach(function (s) {
        function disc(r, c, z) { var q = [], m; for (i = 0; i < n; i++) { var a = i / n * TAU * s; q.push([Math.cos(a) * r, Y + Math.sin(a) * r, s * z]); } for (m = 1; m + 2 < n; m += 2) S.panel(g, q[0], q[m], q[m + 1], q[m + 2], c, 'gloss', L.paint); }
        disc(0.31, [0.8, 0.8, 0.78], 0.042); disc(0.285, BL, 0.046); function p(x, y, w, h, c) { var z = s * 0.05, a = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]; if (s < 0) a.reverse(); S.panel(g, [a[0][0], a[0][1], z], [a[1][0], a[1][1], z], [a[2][0], a[2][1], z], [a[3][0], a[3][1], z], c, 'gloss', L.paint); }
        var R = [], m0 = l ? 3 : 5; for (i = 0; i <= m0; i++) { var a = -Math.PI + 0.72 + (Math.PI - 1.44) * i / m0; R.push([Math.cos(a) * 0.285 * s, Y + Math.sin(a) * 0.285, s * 0.048]); } for (i = 1; i < R.length - 1; i += 2) S.panel(g, R[0], R[i], R[i + 1], R[Math.min(i + 2, R.length - 1)], [0.5, 0.02, 0.025], 'gloss', L.paint);   // (the red foot that says nobody else may stop)
        p(0, Y - 0.12, 0.3, 0.27, [0.8, 0.8, 0.78]); if (l < 2) { [-0.105, 0.105].forEach(function (x) { p(x, Y - 0.17, 0.055, 0.05, [0.8, 0.8, 0.78]); }); }
      });
      if (l < 2) [-1, 1].forEach(function (s) { function p(x, y, w, h, c) { var z = s * 0.054, a = [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]; if (s < 0) a.reverse(); S.panel(g, [a[0][0], a[0][1], z], [a[1][0], a[1][1], z], [a[2][0], a[2][1], z], [a[3][0], a[3][1], z], c, 'gloss', L.paint); } p(0, Y - 0.03, 0.25, 0.12, BL); [-0.1, 0.1].forEach(function (x) { p(x, Y - 0.1, 0.045, 0.035, BL); }); });
      if (l < 2) S.tube(g, [[0, 2.4, 0], [0, 2.6, 0]], 0.05, 6, [0.5, 0.02, 0.02], 'paint');
      two(g, 0, 2.27, 0, 0.8, 0.24, 0, [0, 0, 1, 1], L.names, 'gloss', W, 0.05);
      box(g, 0, 1.22, 0, 0.2, 0.62, 0.09, C, 'paint'); if (l < 2) [-1, 1].forEach(function (s) { box(g, 0, 1.27, s * 0.047, 0.15, 0.52, 0.004, [0.62, 0.62, 0.58], 'gloss'); box(g, 0, 1.68, s * 0.05, 0.15, 0.07, 0.004, BL, 'gloss'); if (!l) for (i = 0; i < 9; i++) box(g, 0, 1.31 + i * 0.038, s * 0.0495, 0.125, 0.006, 0.002, [0.12, 0.12, 0.14], 'paint'); });
    });
  };
  // where one pays before an express bus comes: a steel post with a blue head and its slot, seen from +x
  J.busfare = function () {
    return lv(3, function (g, l) { var ST = [0.36, 0.37, 0.38], BL = [0.015, 0.09, 0.32]; box(g, 0, 0, 0, 0.3, 0.86, 0.46, ST, 'steel', { skip: 'b' }); box(g, 0.02, 0.86, 0, 0.4, 0.8, 0.56, BL, 'gloss'); box(g, 0.02, 1.66, 0, 0.42, 0.06, 0.58, ST, 'steel'); if (l > 1) return; box(g, 0.225, 1.22, 0.02, 0.012, 0.3, 0.36, [0.02, 0.022, 0.03], 'gloss'); box(g, 0.23, 1.26, 0.02, 0.008, 0.2, 0.28, [0.22, 0.4, 0.42], 'gloss'); box(g, 0.23, 1.0, 0.0, 0.02, 0.09, 0.32, ST, 'steel'); box(g, 0.235, 1.03, -0.02, 0.02, 0.02, 0.2, [0.02, 0.02, 0.02], 'dull'); [-1, 1].forEach(function (s) { box(g, 0.02, 1.1, s * 0.282, 0.26, 0.34, 0.006, [0.7, 0.72, 0.72], 'gloss'); }); box(g, 0.228, 1.56, 0, 0.01, 0.05, 0.44, [0.7, 0.72, 0.72], 'gloss'); });
  };
  // the old fire alarm box: a red iron column, a box with a door on two sides, a torch on top
  J.callbox = function () {
    return lv(3, function (g, l) {
      var n = [16, 10, 6][l], K = [0.29, 0.016, 0.017];
      S.lathe(g, 0, 0, l > 1 ? [[0.22, 0], [0.16, 0.25], [0.16, 0.95], [0.2, 1.1], [0.1, 1.2]] : [[0.23, 0], [0.23, 0.05], [0.2, 0.09], [0.17, 0.24], [0.165, 0.27], [0.155, 0.3], [0.155, 0.92], [0.17, 0.94], [0.175, 0.98], [0.21, 1.02], [0.21, 1.07], [0.17, 1.13], [0.1, 1.16], [0.1, 1.19], [0.17, 1.23]], n, K, 'gloss');
      box(g, 0, 1.22, 0, 0.36, 0.06, 0.36, K, 'gloss'); box(g, 0, 1.28, 0, 0.32, 0.4, 0.32, K, 'gloss'); box(g, 0, 1.68, 0, 0.42, 0.075, 0.42, K, 'gloss'); if (l > 1) { box(g, 0, 1.75, 0, 0.1, 0.4, 0.1, K, 'gloss'); return; }
      box(g, 0, 1.755, 0, 0.36, 0.03, 0.36, K, 'gloss'); [-1, 1].forEach(function (s) { box(g, 0, 1.3, s * 0.162, 0.25, 0.35, 0.012, [0.23, 0.013, 0.014], 'gloss'); if (!l) box(g, 0.1, 1.46, s * 0.17, 0.02, 0.05, 0.015, [0.2, 0.01, 0.01], 'steel'); });
      S.lathe(g, 0, 0, [[0.14, 1.78], [0.12, 1.81], [0.06, 1.83], [0.075, 1.86], [0.035, 1.89], [0.055, 2.02], [0.07, 2.04], [0.05, 2.06], [0.055, 2.1], [0.035, 2.15], [0.002, 2.2]], l ? 6 : 10, K, 'gloss');
      if (!l) for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; S.tube(g, [[Math.sin(a) * 0.155, 0.34, Math.cos(a) * 0.155], [Math.sin(a) * 0.155, 0.88, Math.cos(a) * 0.155]], 0.009, 4, K, 'gloss'); }
    });
  };
  // the green iron vent of a vault under the street: a square shaft that narrows upward, a pierced gable, a stub box on either side, a guard post
  J.gasvent = function () {
    return lv(3, function (g, l) {
      var K = [0.062, 0.118, 0.1], D = [0.012, 0.03, 0.025], R = [0.16, 0.07, 0.03], q = Math.SQRT1_2 * 2, i;
      S.lathe(g, 0, 0, [[0.165 * q, l ? 0 : 0.1], [0.145 * q, 2.12]], 4, K, 'paint', null, 1, { flat: true, turn: TAU / 8 });
      [-1, 1].forEach(function (w) {   // (the gable's ends and slopes)
        S.panel(g, [-0.145 * w, 2.12, 0.145 * w], [0.145 * w, 2.12, 0.145 * w], [0, 2.27, 0.145 * w], [0, 2.27, 0.145 * w], K, 'paint');
        S.panel(g, [0.175 * w, 2.09, 0.17 * w], [0.175 * w, 2.09, -0.17 * w], [0, 2.285, -0.17 * w], [0, 2.285, 0.17 * w], K, 'paint'); S.panel(g, [0.175 * w, 2.088, -0.17 * w], [0.175 * w, 2.088, 0.17 * w], [0, 2.283, 0.17 * w], [0, 2.283, -0.17 * w], D, 'paint');
        if (!l) for (i = -2; i <= 2; i++) box(g, i * 0.04, 2.145 + 0.018 * (2 - Math.abs(i)), 0.146 * w, 0.022, 0.03, 0.004, D, 'dull');
        if (l > 1) return; var a = 0.155 * w, b = 0.3 * w, z = 0.12, h0 = 0.55, h1 = 0.44, f = w > 0;   // (a stub box, its top sloping away from the shaft)
        S.panel(g, f ? [a, 0, z] : [b, 0, z], f ? [b, 0, z] : [a, 0, z], f ? [b, h1, z] : [a, h0, z], f ? [a, h0, z] : [b, h1, z], K, 'paint'); S.panel(g, f ? [b, 0, -z] : [a, 0, -z], f ? [a, 0, -z] : [b, 0, -z], f ? [a, h0, -z] : [b, h1, -z], f ? [b, h1, -z] : [a, h0, -z], K, 'paint');
        S.panel(g, [b, 0, z * w], [b, 0, -z * w], [b, h1, -z * w], [b, h1, z * w], K, 'paint'); S.panel(g, [b, h1, z * w], [b, h1, -z * w], [a, h0, -z * w], [a, h0, z * w], K, 'paint'); if (!l) box(g, 0.235 * w, 0, 0, 0.14, 0.07, 0.25, R, 'dull', { skip: 'b' });
      });
      if (!l) { box(g, 0, 0, 0, 0.35, 0.1, 0.35, K, 'paint', { skip: 'b' }); box(g, 0, 1.93, 0, 0.302, 0.02, 0.302, D, 'dull'); }
      if (l < 2) box(g, -0.62, 0, 0.12, 0.1, 1.05, 0.1, K, 'paint', { skip: 'b' });
    });
  };
  J.steelpost = function () { return lv(2, function (g, l) { S.lathe(g, 0, 0, [[0.155, 0], [0.155, 1.05], [0.145, 1.08], [0.001, 1.1]], l ? 8 : 18, [0.66, 0.66, 0.65], 'steel'); }); };
  // what the deliveries ride, along x like the bicycle: a heavy black electric one with mitts on its bars and a box behind (the box is the thing's tint) ...
  J.ebike = function (k) {
    return lv(3, function (g, l) {
      var a = [-0.56, 0.33, 0], b = [0.58, 0.33, 0], n = [20, 10, 6][l], t = l ? 3 : 6, B = [0.03, 0.031, 0.034], h = [0.40, 0.86, 0];
      [a, b].forEach(function (w) { wheel(g, w[0], w[1], 0, 0.285, 0.042, n, RUBBER, 'dull'); if (!l) for (var i = 0; i < 5; i++) { var q = i / 5 * TAU; S.tube(g, [[w[0], w[1], 0], [w[0] + Math.cos(q) * 0.25, w[1] + Math.sin(q) * 0.25, 0]], 0.012, 3, B, 'paint'); } S.lathe(g, w[0], 0, [[0.001, 0]], 3, B, 'paint'); });
      [[h, [0.02, 0.3, 0], 0.045], [[0.02, 0.3, 0], [-0.2, 0.78, 0], 0.024], [[-0.2, 0.7, 0], h, 0.024], [a, [0.02, 0.3, 0], 0.018], [a, [-0.2, 0.68, 0], 0.015], [[0.38, 0.92, 0], b, 0.024]].forEach(function (e) { S.tube(g, [e[0], e[1]], e[2], t, B, 'paint'); });
      box(g, -0.24, 0.8, 0, 0.34, 0.08, 0.22, RUBBER, 'dull'); S.tube(g, [[0.40, 0.86, 0], [0.34, 1.06, 0]], 0.016, t, B, 'paint'); S.tube(g, [[0.27, 1.1, -0.31], [0.34, 1.07, 0], [0.27, 1.1, 0.31]], 0.014, t, B, 'paint'); if (l < 2) [-0.25, 0.25].forEach(function (z) { box(g, 0.29, 1.0, z, 0.2, 0.17, 0.17, [0.02, 0.02, 0.022], 'dull'); }); box(g, -0.6, 0.68, 0, 0.42, 0.03, 0.18, B, 'paint'); if (l < 2) { box(g, 0.47, 0.88, 0, 0.05, 0.08, 0.1, [0.7, 0.7, 0.66], 'gloss'); box(g, -0.8, 0.62, 0, 0.03, 0.05, 0.12, [0.4, 0.01, 0.01], 'gloss'); wheel(g, 0.03, 0.3, 0.09, 0.08, 0.008, 8, STEEL, 'steel'); }
      if (k) { box(g, -0.62, 0.71, 0, 0.44, 0.42, 0.44, W, 'dull'); if (l < 2) { box(g, -0.62, 1.0, 0, 0.45, 0.015, 0.45, [0.55, 0.55, 0.55], 'dull'); box(g, -0.62, 1.13, 0, 0.3, 0.015, 0.05, RUBBER, 'dull'); } }
    });
  };
  // ... and a scooter you can step through, painted (its tint), some with a hard box
  J.moped = function (k) {
    return lv(3, function (g, l) {
      var n = [18, 10, 6][l], D = [0.03, 0.03, 0.032]; [-0.6, 0.62].forEach(function (x) { wheel(g, x, 0.23, 0, 0.17, 0.062, n, RUBBER, 'dull'); if (l < 2) wheel(g, x, 0.23, 0, 0.08, 0.05, 8, STEEL, 'steel'); });
      box(g, 0.0, 0.2, 0, 0.62, 0.1, 0.3, D, 'plastic'); S.ball(g, -0.47, 0.55, 0, 0.2, l ? 6 : 12, l ? 4 : 8, W, 'paint'); box(g, -0.44, 0.34, 0, 0.56, 0.36, 0.28, W, 'paint'); box(g, -0.42, 0.7, 0, 0.68, 0.1, 0.27, D, 'dull');
      S.panel(g, [0.32, 0.3, 0.2], [0.32, 0.3, -0.2], [0.47, 0.95, -0.17], [0.47, 0.95, 0.17], D, 'plastic', L.paint); S.panel(g, [0.38, 0.3, -0.2], [0.38, 0.3, 0.2], [0.53, 0.95, 0.17], [0.53, 0.95, -0.17], W, 'paint', L.paint); [-1, 1].forEach(function (q) { var A = [0.32, 0.3, q * 0.2], B = [0.38, 0.3, q * 0.2], C = [0.53, 0.95, q * 0.17], E = [0.47, 0.95, q * 0.17]; S.panel(g, q > 0 ? A : B, q > 0 ? B : A, q > 0 ? C : E, q > 0 ? E : C, W, 'paint', L.paint); });
      box(g, 0.62, 0.4, 0, 0.34, 0.06, 0.15, W, 'paint'); S.tube(g, [[0.62, 0.23, 0], [0.48, 0.95, 0]], 0.03, l ? 3 : 6, D, 'paint'); box(g, 0.47, 0.95, 0, 0.18, 0.15, 0.24, W, 'paint'); S.tube(g, [[0.36, 1.08, -0.33], [0.43, 1.05, 0], [0.36, 1.08, 0.33]], 0.018, l ? 3 : 6, RUBBER, 'dull');
      if (l < 2) { box(g, 0.565, 0.98, 0, 0.02, 0.09, 0.14, [0.8, 0.8, 0.76], 'gloss'); box(g, -0.73, 0.55, 0, 0.03, 0.07, 0.16, [0.4, 0.01, 0.01], 'gloss'); box(g, -0.8, 0.36, 0, 0.012, 0.13, 0.2, [0.7, 0.55, 0.2], 'paint'); [-0.36, 0.36].forEach(function (z) { S.tube(g, [[0.40, 1.08, z * 0.7], [0.42, 1.26, z]], 0.006, 3, D, 'paint'); box(g, 0.43, 1.24, z, 0.015, 0.08, 0.11, D, 'gloss'); }); S.tube(g, [[-0.15, 0.24, 0.13], [-0.12, 0.02, 0.24]], 0.012, 4, STEEL, 'steel'); }
      if (k) { box(g, -0.78, 0.78, 0, 0.44, 0.44, 0.46, [0.05, 0.05, 0.055], 'plastic'); box(g, -0.78, 1.0, 0, 0.45, 0.02, 0.47, [0.45, 0.45, 0.42], 'plastic'); }
    });
  };
  // a cargo bicycle for parcels: four wheels, a cab open at the sides and a tall box, about as wide as a bed. Along z, its nose at +z
  J.cargobike = function () {
    return lv(3, function (g, l) {
      var n = [18, 10, 6][l], D = [0.03, 0.032, 0.036], w = 1.1; [[-0.95, 0.48], [1.15, 0.44]].forEach(function (q) { [-1, 1].forEach(function (s) { wheel(g, s * q[1], 0.27, q[0], 0.22, 0.045, n, RUBBER, 'dull', Math.PI / 2); if (l < 2) { wheel(g, s * q[1], 0.27, q[0], 0.17, 0.014, n, STEEL, 'steel', Math.PI / 2); wheel(g, s * q[1], 0.27, q[0], 0.035, 0.035, 6, D, 'paint', Math.PI / 2); for (var i = 0; i < (l ? 5 : 10); i++) { var v = i / (l ? 5 : 10) * TAU; S.tube(g, [[s * q[1], 0.27, q[0]], [s * q[1], 0.27 + Math.sin(v) * 0.18, q[0] + Math.cos(v) * 0.18]], 0.008, 3, STEEL, 'steel'); } } }); }); box(g, 0, 0.36, 0, 0.8, 0.1, 2.9, D, 'paint');
      box(g, 0, 0.5, -0.6, w, 1.35, 1.75, W, 'paint'); if (l < 2) { box(g, 0, 0.48, -0.6, w + 0.03, 0.05, 1.78, ALU, 'galv'); box(g, 0, 1.83, -0.6, w + 0.03, 0.04, 1.78, ALU, 'galv'); [-0.53, 0.53].forEach(function (x) { box(g, x, 0.5, -1.47, 0.04, 1.35, 0.04, ALU, 'galv'); }); box(g, 0, 0.55, -1.482, 0.012, 1.25, 0.01, D, 'dull'); box(g, 0.1, 1.1, -1.49, 0.04, 0.24, 0.03, STEEL, 'steel'); [-0.4, 0.4].forEach(function (x) { box(g, x, 0.4, -1.49, 0.12, 0.07, 0.02, [0.5, 0.01, 0.01], 'gloss'); }); }
      box(g, 0, 0.8, 0.52, 0.32, 0.12, 0.32, RUBBER, 'dull'); S.tube(g, [[0, 0.45, 0.52], [0, 0.82, 0.52]], 0.03, l ? 3 : 6, D, 'paint'); box(g, 0, 0.42, 1.32, 0.86, 0.5, 0.2, W, 'paint'); [-0.4, 0.4].forEach(function (x) { S.tube(g, [[x, 0.9, 1.36], [x * 0.98, 1.72, 1.05], [x * 0.98, 1.84, 0.28]], 0.022, l ? 3 : 6, D, 'paint'); }); box(g, 0, 1.8, 0.65, 0.9, 0.04, 0.95, D, 'paint'); S.tube(g, [[-0.28, 1.08, 1.0], [0, 1.02, 1.1], [0.28, 1.08, 1.0]], 0.014, l ? 3 : 5, RUBBER, 'dull'); S.tube(g, [[0, 1.02, 1.1], [0, 0.5, 1.25]], 0.02, l ? 3 : 5, D, 'paint'); if (!l) [-0.3, 0.3].forEach(function (x) { box(g, x, 0.7, 1.425, 0.12, 0.08, 0.01, [0.8, 0.8, 0.76], 'gloss'); });
    });
  };
  // a builder's container at the curb, on planks, along z: k 0 heaped with rubble and old boards, 1 under a tied blue sheet. Its steel is the tint
  J.skip = function (k) {
    return lv(3, function (g, l) {
      var w = 1.05, L1 = 2.45, H = 1.35, y = 0.16, i, P0 = [0.33, 0.24, 0.14], R = M.rng(k + 5); if (l < 2) [-0.7, 0.7].forEach(function (x) { box(g, x, 0, 0, 0.28, 0.05, 5.2, P0, 'dull'); }); [-1, 1].forEach(function (s) { box(g, s * 0.5, 0.05, 0, 0.1, 0.12, 4.9, [0.05, 0.05, 0.05], 'paint'); });
      [-1, 1].forEach(function (s) { box(g, s * w, y, 0, 0.06, H, L1 * 2, W, 'paint'); box(g, 0, y, s * L1, w * 2, H, 0.06, W, 'paint'); box(g, s * (w + 0.03), y + H - 0.06, 0, 0.14, 0.1, L1 * 2 + 0.16, W, 'paint'); box(g, 0, y + H - 0.06, s * (L1 + 0.02), w * 2 + 0.2, 0.1, 0.12, W, 'paint'); if (l < 2) for (i = 0; i < 7; i++) box(g, s * (w + 0.06), y, -L1 + 0.35 + i * 0.7, 0.07, H - 0.05, 0.08, W, 'paint', { skip: 'b' }); if (l < 2) for (i = 0; i < 4; i++) box(g, s * (w + 0.1), y + 0.95, (i < 2 ? -1 : 1) * (L1 - 0.25 - (i & 1) * 0.3), 0.012, 0.13, 0.24, i & 1 ? [0.8, 0.78, 0.74] : [0.7, 0.04, 0.02], 'gloss'); }); box(g, 0, y, 0, w * 2, 0.05, L1 * 2, W, 'paint');
      if (k) { S.panel(g, [-w, y + H, L1], [w, y + H, L1], [w * 0.4, y + H + 0.28, L1 - 0.7], [-w * 0.4, y + H + 0.28, L1 - 0.7], [0.02, 0.09, 0.28], 'dull', L.paint); S.panel(g, [w, y + H, -L1], [-w, y + H, -L1], [-w * 0.4, y + H + 0.28, 0.7 - L1], [w * 0.4, y + H + 0.28, 0.7 - L1], [0.02, 0.09, 0.28], 'dull', L.paint); S.panel(g, [w, y + H, L1], [w, y + H, -L1], [w * 0.4, y + H + 0.28, 0.7 - L1], [w * 0.4, y + H + 0.28, L1 - 0.7], [0.025, 0.1, 0.32], 'dull', L.paint); S.panel(g, [-w, y + H, -L1], [-w, y + H, L1], [-w * 0.4, y + H + 0.28, L1 - 0.7], [-w * 0.4, y + H + 0.28, 0.7 - L1], [0.018, 0.08, 0.25], 'dull', L.paint); S.panel(g, [-w * 0.4, y + H + 0.28, L1 - 0.7], [w * 0.4, y + H + 0.28, L1 - 0.7], [w * 0.4, y + H + 0.28, 0.7 - L1], [-w * 0.4, y + H + 0.28, 0.7 - L1], [0.03, 0.12, 0.36], 'dull', L.paint); return; }
      box(g, 0, y + 0.05, 0, w * 2 - 0.1, H - 0.4, L1 * 2 - 0.1, [0.2, 0.17, 0.14], 'dull'); for (i = 0; i < (l > 1 ? 6 : l ? 14 : 34); i++) { var x = (R() - 0.5) * 1.5, z = (R() - 0.5) * 4.2, c = [[0.42, 0.4, 0.37], [0.3, 0.12, 0.07], [0.5, 0.36, 0.2], [0.6, 0.6, 0.57]][Math.floor(R() * 4)]; if (R() < 0.45) S.tube(g, [[x - 0.3, y + H - 0.4, z - 0.7], [x + R() * 0.5, y + H - 0.1 + R() * 0.5, z + 0.7 + R() * 0.4]], 0.045, 4, [0.45, 0.32, 0.17], 'dull'); else box(g, x, y + H - 0.38, z, 0.2 + R() * 0.4, 0.15 + R() * 0.35, 0.2 + R() * 0.5, c, 'dull', { yaw: R() * 3 }); }
    });
  };
  // the city's steel bench, and the old one of the parks: slats on cast feet. You sit facing +z
  J.bench = function () { return lv(2, function (g, l) { var c = [0.1, 0.105, 0.11], i, x; for (i = -1; i <= 1; i++) { x = i * 0.69; box(g, x, 0.42, 0.02, 0.62, 0.02, 0.4, c, 'steel'); S.panel(g, [x - 0.31, 0.5, -0.2], [x + 0.31, 0.5, -0.2], [x + 0.31, 0.82, -0.3], [x - 0.31, 0.82, -0.3], c, 'steel', L.paint); S.panel(g, [x + 0.31, 0.5, -0.215], [x - 0.31, 0.5, -0.215], [x - 0.31, 0.82, -0.315], [x + 0.31, 0.82, -0.315], c, 'steel', L.paint); } [-0.72, 0.72].forEach(function (q) { S.tube(g, [[q, 0, 0.18], [q, 0.41, 0.16], [q, 0.41, -0.2], [q, 0.83, -0.31]], 0.025, l ? 3 : 6, c, 'steel'); S.tube(g, [[q, 0, -0.26], [q, 0.41, -0.19]], 0.025, l ? 3 : 6, c, 'steel'); }); if (!l) [-1.04, -0.345, 0.345, 1.04].forEach(function (q) { S.tube(g, [[q, 0.42, 0.2], [q, 0.64, 0.19], [q, 0.64, -0.23]], 0.014, 5, c, 'steel'); }); S.tube(g, [[-1.04, 0.41, 0], [1.04, 0.41, 0]], 0.028, l ? 3 : 6, c, 'steel'); }); };
  J.parkbench = function () { return lv(2, function (g, l) { var w = [0.13, 0.115, 0.07], K = [0.25, 0.24, 0.22], i; for (i = 0; i < 5; i++) box(g, 0, 0.42 + 0.004 * i, 0.22 - i * 0.095, 2.3, 0.035, 0.075, w, 'wood', {}, L.boards, 1); for (i = 0; i < 4; i++) box(g, 0, 0.52 + i * 0.1, -0.235 - i * 0.03, 2.3, 0.075, 0.035, w, 'wood', {}, L.boards, 1); [-0.95, 0, 0.95].forEach(function (x) { S.tube(g, [[x, 0, 0.24], [x, 0.2, 0.2], [x, 0.4, 0.2], [x, 0.4, -0.2], [x, 0.94, -0.36]], 0.032, l ? 3 : 5, IRON, 'paint'); S.tube(g, [[x, 0, -0.34], [x, 0.4, -0.2]], 0.032, l ? 3 : 5, IRON, 'paint'); if (!l && x) wheel(g, x, 0.6, 0.03, 0.13, 0.014, 14, IRON, 'paint', Math.PI / 2); }); }); };
  J.planter = function (k) { return lv(2, function (g, l) { var c = [[0.25, 0.24, 0.22], [0.05, 0.055, 0.06], [0.24, 0.12, 0.07]][k]; if (k === 1) { box(g, 0, 0, 0, 1.1, 0.62, 0.5, c, 'paint', { skip: 'bt' }); S.box(g, 0, 0.52, 0, 0.53, 0.02, 0.23, [0.05, 0.036, 0.026], 'dark', P.SCAN + RP.Scans.id.dirt, 1); [[0, 0.24, 1.1, 0.03], [0, -0.24, 1.1, 0.03]].forEach(function (e) { box(g, e[0], 0.6, e[1], e[2], 0.03, e[3], c, 'paint'); }); } else { S.lathe(g, 0, 0, [[0.3, 0], [0.36, 0.05], [0.45, 0.5], [0.5, 0.53], [0.5, 0.6], [0.44, 0.6], [0.42, 0.5]], l ? 9 : 18, c, 'stone', P.SCAN + RP.Scans.id.concrete, 0.5, { smooth: false }); disc(g, 0, 0.52, 0, 0.43, l ? 9 : 14, [0.05, 0.036, 0.026], 'dark', P.SCAN + RP.Scans.id.dirt); } }); };
  // the wifi tower: a slim slab with a screen on either side
  J.link = function () { return lv(3, function (g, l) { var c = [0.05, 0.055, 0.06]; box(g, 0, 0, 0, 0.28, 2.9, 0.86, ALU, 'steel', { skip: 'b' }); [1, -1].forEach(function (s) { flat(g, s * 0.142, 0.62, 0, 0.82, 2.24, s * Math.PI / 2, [0, 0, 1, 1], L.paint, 'gloss', c); flat(g, s * 0.144, 1.12, 0, 0.7, 1.4, s * Math.PI / 2, [0, 0, 0.5, 1], L.ads, 'screen'); }); if (l) return; box(g, 0, 0.02, 0.36, 0.3, 0.5, 0.1, [0.02, 0.1, 0.3], 'gloss'); flat(g, 0, 1.0, -0.432, 0.2, 0.36, Math.PI, [0, 0, 1, 1], L.paint, 'gloss', c); flat(g, 0, 1.06, -0.434, 0.13, 0.2, Math.PI, [0, 0, 1, 1], L.paint, 'screen', [0.15, 0.4, 0.8]); }); };
  J.signpole = function (k) { return lv(2, function (g, l) { box(g, 0, 0, 0, 0.055, 2.9, 0.028, GALV, 'galv', { skip: 'b' }); two(g, 0, 2.25, 0.0, 0.31, 0.46, Math.PI / 2, U(384 + (k % 2) * 64, 0, 64, 96), L.print, 'paint', W, 0.03); if (k > 1) two(g, 0, 1.75, 0, 0.31, 0.46, Math.PI / 2, U(448 - (k % 2) * 64, 0, 64, 96), L.print, 'paint', W, 0.03); }); };
  J.stop = function () { return lv(2, function (g, l) { box(g, 0, 0, -0.02, 0.055, 2.95, 0.028, GALV, 'galv', { skip: 'b' }); var c = [], b = [], i, u = U(128, 0, 128, 128), mu = (u[0] + u[2]) / 2, mv = (u[1] + u[3]) / 2, k = (u[2] - u[0]) / 2 * 0.98; for (i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * TAU, x = Math.cos(a), y = Math.sin(a); c.push(g.v(x * 0.41, 2.5 + y * 0.41, 0.004, 0, 0, 1, W, 1, mu + x * k, mv + y * k, L.print, 'paint')); b.push(g.v(-x * 0.41, 2.5 + y * 0.41, 0, 0, 0, -1, GALV, 1, x, y, L.paint, 'galv')); } [c, b].forEach(function (q) { g.q(q[0], q[1], q[2], q[3]); g.q(q[0], q[3], q[4], q[7]); g.q(q[4], q[5], q[6], q[7]); }); }); };
  J.shelter = function (bare) {
    return lv(3, function (g, l, h) { if (bare) h = new Geo();   // (its panes gone)
      var c = [0.045, 0.05, 0.055], w = 4.3, d = 1.4, i; [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2 - 0.35], [w / 2, d / 2 - 0.35], [0, -d / 2]].forEach(function (q, k) { if (l > 1 && k === 4) return; box(g, q[0], 0, q[1], 0.09, 2.5, 0.09, c, 'steel', { skip: 'tb' }); });
      box(g, 0, 2.5, 0.05, w + 0.3, 0.12, d + 0.25, c, 'steel'); if (l > 1) { box(g, w / 2, 0.3, -0.15, 0.12, 1.95, 1.15, c, 'steel'); [1, -1].forEach(function (s) { flat(g, w / 2 + s * 0.065, 0.42, -0.15, 1.0, 1.72, s * Math.PI / 2, [0, 0, 0.5, 1], L.ads, 'screen', [0.8, 0.8, 0.8]); }); return; }
      for (i = 0; i < 3; i++) { var x0 = -w / 2 + 0.06 + i * (w / 3 - 0.02), x1 = x0 + w / 3 - 0.1; S.panel(h, [x0, 0.25, -d / 2], [x1, 0.25, -d / 2], [x1, 2.4, -d / 2], [x0, 2.4, -d / 2], [0.2, 0.26, 0.26], 'glass', L.paint); } S.panel(h, [-w / 2, 0.25, 0.3], [-w / 2, 0.25, -d / 2 + 0.05], [-w / 2, 2.4, -d / 2 + 0.05], [-w / 2, 2.4, 0.3], [0.2, 0.26, 0.26], 'glass', L.paint);
      box(g, 0, 0.18, -d / 2, w, 0.06, 0.05, c, 'steel'); box(g, 0, 2.4, -d / 2, w, 0.05, 0.05, c, 'steel'); box(g, w / 2, 0.3, -0.15, 0.14, 1.95, 1.18, c, 'steel'); [1, -1].forEach(function (s) { flat(g, w / 2 + s * 0.073, 0.42, -0.15, 1.02, 1.74, s * Math.PI / 2, [0, 0, 0.5, 1], L.ads, 'screen', [0.8, 0.8, 0.8]); });
      box(g, -0.4, 0.44, -d / 2 + 0.32, 2.3, 0.05, 0.34, [0.25, 0.16, 0.09], 'wood', {}, L.boards, 1); [-1.3, -0.4, 0.5].forEach(function (x) { box(g, x, 0, -d / 2 + 0.32, 0.05, 0.44, 0.26, c, 'steel', { skip: 'b' }); }); if (!l) { flat(g, -1.55, 1.05, -d / 2 + 0.03, 0.5, 0.7, 0, U(384, 320, 128, 128), L.print, 'gloss'); }
    });
  };
  // the modern steel and glass newsstand: open toward -z (the sidewalk is wide in front of it), 3.6 m along the curb
  J.newsstand = function () {
    return lv(3, function (g, l, h) {
      var c = [0.12, 0.125, 0.13], w = 3.6, d = 1.75, H = 2.5; box(g, 0, H, 0, w + 0.24, 0.2, d + 0.6, c, 'steel'); box(g, 0, 0, -d / 2 + 0.06, w, H, 0.1, c, 'steel', { skip: 'bt' }); [-1, 1].forEach(function (s) { box(g, s * w / 2, 0, 0, 0.08, H, d, c, 'steel', { skip: 'bt' }); flat(g, s * (w / 2 + 0.045), 0.45, 0, 1.0, 1.85, s * Math.PI / 2, [0, 0, 0.5, 1], L.ads, 'screen', [0.75, 0.75, 0.75]); });
      flat(g, 0, H + 0.015, d / 2 + 0.303, 3.0, 0.17, 0, U(0, 270, 256, 38), L.print, 'glow'); flat(g, 0, 0.35, -d / 2 + 0.004, 3.2, 1.9, Math.PI, U(256, 128, 256, 128), L.print, 'gloss', [0.35, 0.35, 0.35]); if (l > 1) { flat(g, 0, 0, d / 2, w, H, 0, U(256, 128, 256, 128), L.print, 'sign', [0.5, 0.5, 0.5]); return; }
      box(g, 0, 0, d / 2 - 0.3, w - 0.1, 0.92, 0.55, c, 'steel', { skip: 'b' }); flat(g, 0, 0.1, d / 2 - 0.022, w - 0.3, 0.78, 0, U(256, 128, 256, 64), L.print, 'gloss'); flat(g, 0, 0.95, -d / 2 + 0.13, w - 0.2, 1.5, 0, U(256, 128, 256, 128), L.print, 'glow', [0.7, 0.7, 0.7]);
      [-1, 1].forEach(function (s) { flat(g, s * (w / 2 - 0.05), 0.92, 0, d - 0.2, 1.5, -s * Math.PI / 2, U(256, 128, 256, 128), L.print, 'glow', [0.6, 0.6, 0.6]); box(g, s * 1.2, 0.92, d / 2 - 0.3, 0.9, 0.22, 0.5, [0.3, 0.2, 0.1], 'dull', {}, L.print, 0.4); }); S.box(g, 0, H - 0.03, 0, w / 2 - 0.1, 0.01, d / 2 - 0.1, [0.9, 0.88, 0.8], 'glow'); if (!l) for (var i = 0; i < 16; i++) { var x = -0.7 + i * 0.09; box(g, x, 0.92, d / 2 - 0.25 + (i % 3) * 0.07, 0.07, 0.16, 0.04, [[0.6, 0.05, 0.04], [0.7, 0.5, 0.03], [0.04, 0.2, 0.5], [0.05, 0.35, 0.1], [0.7, 0.7, 0.68]][i % 5], 'gloss', { yaw: i }); }
    });
  };
  // a stair down to the subway: -z is where it starts (you walk toward +z and down)
  // k: width 0 1.7 m, 1 2.3 m, 2 3 m · + 3 for a long one · + 6 with red lamps (only a way out). The steps go down from its open end at -z
  F.STAIR = function (k) { return { w: [0.8, 1.1, 1.45][k % 3], z0: k % 6 > 2 ? -2.8 : -2.15, z1: k % 6 > 2 ? 2.7 : 2.05 }; };
  // (after photographs of 14th Street at Seventh and Eighth Avenue: a rail of square posts on a black curb, "Subway" on its sides, nothing over the way in)
  var RAIL = [0.022, 0.105, 0.072];
  J.subway = function (k) {
    return lv(3, function (g, l) {
      var D = F.STAIR(k), w = D.w, z0 = D.z0, z1 = D.z1 + 0.08, K = RAIL, S1 = [0.035, 0.036, 0.038], y = 0.012, st = P.SCAN + RP.Scans.id.concrete;
      S.panel(g, [-w + 0.08, y, z1 - 0.08], [w - 0.08, y, z1 - 0.08], [w - 0.08, y, z0], [-w + 0.08, y, z0], [w - 0.08, (z1 - 0.08 - z0) / 4, 0], 'stair', L.paint, [w - 0.08, z1 - 0.08 - z0, 0.08 - w, 0]);
      [-1, 1].forEach(function (s) { box(g, s * w, 0, (z0 + z1) / 2, 0.18, 0.2, z1 - z0 + 0.18, S1, 'stone', { skip: 'b' }, st, 0.5); }); box(g, 0, 0, z1, w * 2 - 0.18, 0.2, 0.18, S1, 'stone', { skip: 'b' }, st, 0.5);
      // one side of the rail: posts, a top bar, a plate at the foot, bars between
      function rail(x0, a0, x1, a1, bays) {
        var dx = x1 - x0, da = a1 - a0, len = Math.hypot(dx, da), along = Math.abs(da) > Math.abs(dx), i, n; function bar(h, H, t) { box(g, (x0 + x1) / 2, h, (a0 + a1) / 2, along ? t : len, H, along ? len : t, K, 'paint'); }
        bar(1.1, 0.08, 0.1); bar(0.2, 0.17, 0.05); if (l < 2) bar(0.94, 0.03, 0.03); for (i = 0; i <= bays; i++) { var X = x0 + dx * i / bays, A = a0 + da * i / bays; box(g, X, 0.2, A, 0.12, 1.02, 0.12, K, 'paint', { skip: 'b' }); if (l < 2) box(g, X, 1.22, A, 0.07, 0.05, 0.07, K, 'paint', { skip: 'b' }); }
        n = Math.round(len / (l > 1 ? 0.55 : l ? 0.3 : 0.15)); for (i = 1; i < n; i++) S.tube(g, [[x0 + dx * i / n, 0.36, a0 + da * i / n], [x0 + dx * i / n, 1.1, a0 + da * i / n]], l > 1 ? 0.016 : 0.012, l ? 3 : 4, K, 'paint');
        if (!l) { n = Math.round(len / 0.17); for (i = 1; i < n; i++) S.lathe(g, x0 + dx * i / n, a0 + da * i / n, [[0.012, 1.18], [0.001, 1.205]], 4, K, 'paint'); }
      }
      var bays = z1 - z0 > 5 ? 4 : 3; rail(-w, z0, -w, z1, bays); rail(w, z0, w, z1, bays); rail(-w, z1, w, z1, 1);
      if (l < 2) { [-1, 1].forEach(function (s) { flat(g, s * (w + 0.062), 0.88, (z0 + z1) / 2, 0.8, 0.2, s * Math.PI / 2, [0, 0, 1, 1], L.names, 'gloss'); box(g, s * (w + 0.03), 0.87, (z0 + z1) / 2, 0.05, 0.22, 0.84, IRON, 'paint'); }); S.tube(g, [[w - 0.12, 0.1, z0 + 1.3], [w - 0.12, 0.92, z0 + 0.3], [w - 0.12, 0.92, z0], [w - 0.05, 0.86, z0]], 0.022, l ? 4 : 6, STEEL, 'steel'); }
    });
  };
  // its lamp: green over white, or red where you can only come out
  J.subglobe = function (red) { return lv(3, function (g, l) { var K = RAIL; S.lathe(g, 0, 0, l ? [[0.05, 1.2], [0.045, 2.5]] : [[0.075, 1.2], [0.075, 1.3], [0.05, 1.36], [0.045, 2.36], [0.075, 2.4], [0.055, 2.46], [0.1, 2.52]], l ? 5 : 10, K, 'paint'); S.ball(g, 0, 2.7, 0, 0.2, l > 1 ? 5 : l ? 8 : 14, l > 1 ? 3 : l ? 5 : 9, [0.75, 0.78, 0.72], 'glow'); S.lathe(g, 0, 0, [[0.214, 2.69], [0.207, 2.765], [0.18, 2.83], [0.13, 2.885], [0.07, 2.914], [0.001, 2.924]], l ? 6 : 14, red ? [0.5, 0.02, 0.015] : [0.02, 0.32, 0.11], 'glow', null, 1, { smooth: true }); }); };
  // what stands at the closed end: the station's sign (two halves, each its own words), and over it a poster, to be read from both sides
  J.subsign = function (k) { return lv(2, function (g) { two(g, 0, k ? 0.3 : 0.69, 0, 1.3, 0.39, 0, [0, 0, 1, 1], L.names, 'gloss', W, 0.035); if (!k) box(g, 0, 0.28, 0, 1.36, 0.82, 0.06, IRON, 'paint'); }); };
  J.subad = function () { return lv(3, function (g, l) { box(g, 0, 1.24, 0, 1.5, 0.96, 0.14, RAIL, 'paint'); two(g, 0, 1.31, 0, 1.24, 0.81, 0, [0, 1 - 188 / 512, 0.5, 1 - 20 / 512], L.ads, 'screen', [0.6, 0.6, 0.6], 0.074); if (l < 2) box(g, 0, 1.17, 0, 1.3, 0.08, 0.1, RAIL, 'paint'); }); };
  // the lift from the sidewalk: a cabin of steel and glass, its door at -z
  J.lift = function () {
    return lv(3, function (g, l, h) {
      var c = STEEL, w = 2.0, d = 2.3, i, G = [0.16, 0.2, 0.2]; box(g, 0, 0, 0, w + 0.14, 0.12, d + 0.14, [0.27, 0.26, 0.245], 'stone', { skip: 'b' }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { box(g, q[0] * (w / 2 - 0.05), 0.12, q[1] * (d / 2 - 0.05), 0.1, 2.75, 0.1, c, 'steel', { skip: 'tb' }); });
      box(g, 0, 2.87, -0.12, w + 0.3, 0.42, d + 0.5, c, 'steel'); box(g, 0, 0.12, -d / 2 + 0.06, w - 0.2, 2.3, 0.05, [0.32, 0.33, 0.34], 'steel'); box(g, 0, 2.42, -d / 2 + 0.05, w - 0.2, 0.45, 0.06, c, 'steel');
      two(g, 0, 2.89, -0.12, 1.5, 0.38, 0, [0, 0, 1, 1], L.names, 'gloss', W, d / 2 + 0.256); [-1, 1].forEach(function (s) { flat(g, s * (w / 2 + 0.156), 2.91, -0.12, 0.34, 0.34, s * Math.PI / 2, [0, 0, 1, 1], L.paint, 'glow', [0.02, 0.09, 0.4]); });
      if (l > 1) { box(g, 0, 0.12, 0, w - 0.12, 2.75, d - 0.12, [0.1, 0.12, 0.13], 'gloss', { skip: 'tb' }); return; }
      [-1, 1].forEach(function (s) { var x = s * w / 2 - s * 0.03; S.panel(h, s > 0 ? [x, 0.9, d / 2 - 0.1] : [x, 0.9, -d / 2 + 0.1], s > 0 ? [x, 0.9, -d / 2 + 0.1] : [x, 0.9, d / 2 - 0.1], s > 0 ? [x, 2.8, -d / 2 + 0.1] : [x, 2.8, d / 2 - 0.1], s > 0 ? [x, 2.8, d / 2 - 0.1] : [x, 2.8, -d / 2 + 0.1], G, 'glass', L.paint); box(g, x, 0.12, 0, 0.05, 0.75, d - 0.2, c, 'steel'); box(g, x, 1.82, 0, 0.05, 0.05, d - 0.2, c, 'steel'); });
      S.panel(h, [-w / 2 + 0.1, 0.9, d / 2 - 0.03], [w / 2 - 0.1, 0.9, d / 2 - 0.03], [w / 2 - 0.1, 2.8, d / 2 - 0.03], [-w / 2 + 0.1, 2.8, d / 2 - 0.03], G, 'glass', L.paint); box(g, 0, 0.12, d / 2 - 0.03, w - 0.2, 0.75, 0.05, c, 'steel'); box(g, 0, 0.14, 0, w - 0.2, 0.02, d - 0.2, [0.05, 0.05, 0.05], 'dull');
      if (!l) { box(g, 0, 0.14, -d / 2 + 0.03, 0.012, 2.26, 0.012, IRON, 'dull'); box(g, w / 2 - 0.05, 1.05, -d / 2 - 0.02, 0.09, 0.26, 0.04, [0.1, 0.1, 0.11], 'steel'); S.ball(g, w / 2 - 0.05, 1.2, -d / 2 - 0.045, 0.018, 6, 4, [0.95, 0.9, 0.7], 'glow'); [-0.62, 0.62].forEach(function (z) { flat(g, 0, 2.86, z, 1.4, 0.0, 0, [0, 0, 1, 1], L.paint, 'glow'); }); }
    });
  };
  // a way down inside a building: a steel portal on its wall, light and steps behind, the station's name over it. Its back is at z = 0
  J.subdoor = function () {
    return lv(3, function (g, l) {
      var c = [0.2, 0.205, 0.21], w = 2.6, H = 2.5; [-1, 1].forEach(function (s) { box(g, s * (w / 2 + 0.09), 0, 0.09, 0.18, H, 0.2, c, 'steel', { skip: 'b' }); }); box(g, 0, H, 0.12, w + 0.36, 0.62, 0.26, IRON, 'paint'); flat(g, 0, H + 0.03, 0.256, 2.2, 0.56, 0, [0, 0, 1, 1], L.names, 'gloss'); box(g, 0, H + 0.62, 0.14, w + 0.5, 0.05, 0.34, c, 'steel');
      flat(g, 0, 0, 0.03, w, H, 0, [0, 0, 1, 1], L.paint, 'dark', [0.05, 0.05, 0.048]); if (l > 1) { flat(g, 0, 1.1, 0.034, w - 0.3, 1.2, 0, [0, 0, 1, 1], L.paint, 'screen', [0.2, 0.19, 0.16]); return; }
      // what you see through it: white tiles either side, a lit ceiling, and the steps' edges sinking away
      [-1, 1].forEach(function (s) { var a = [s * w / 2, 0, 0.034], b = [s * (w / 2 - 0.45), 0.0, 0.034], t = [s * (w / 2 - 0.45), H - 0.55, 0.034], u = [s * w / 2, H, 0.034]; S.panel(g, s < 0 ? a : b, s < 0 ? b : a, s < 0 ? t : u, s < 0 ? u : t, [0.26, 0.26, 0.235], 'screen', L.paint); });
      S.panel(g, [-w / 2 + 0.45, H - 0.55, 0.036], [w / 2 - 0.45, H - 0.55, 0.036], [w / 2, H, 0.036], [-w / 2, H, 0.036], [0.5, 0.48, 0.41], 'screen', L.paint); for (var i = 0; i < 6; i++) flat(g, 0, 0.02 + i * 0.13 * (1 - i * 0.05), 0.038, w - 0.12 - i * 0.14, 0.045 - i * 0.004, 0, [0, 0, 1, 1], L.paint, 'screen', [0.42 - i * 0.05, 0.33 - i * 0.04, 0.06]);
      if (!l) [-0.45, 0.45].forEach(function (x) { S.tube(g, [[x * 2.3, 0.95, 0.06], [x * 1.7, 0.55, 0.05]], 0.022, 5, STEEL, 'steel'); });
    });
  };
  // Astor Place's cast iron kiosk, like those of 1904 (Library of Congress, det 4a12443): a hall under a dome of iron scales, open with a small
  // porch at -z, and a glazed roof that comes down behind it over the steps
  J.kiosk = function () {
    return lv(3, function (g, l, h) {
      var c = [0.035, 0.05, 0.042], w = 1.75, za = -3.6, zb = -0.3, zc = 2.6, zd = 4.1, H = 2.95, H2 = 1.75, i, s, G = [0.3, 0.33, 0.3]; S.panel(g, [-1.4, 0.02, 2.4], [1.4, 0.02, 2.4], [1.4, 0.02, -2.6], [-1.4, 0.02, -2.6], [1.4, 1.25, 0], 'stair', L.paint, [1.4, 5, -1.4, 0]);
      [-1, 1].forEach(function (s) { var X = s * w; box(g, X, 0, (za + zd) / 2, 0.24, 0.24, zd - za + 0.2, [0.27, 0.26, 0.245], 'stone', { skip: 'b' }); box(g, X, 0.24, (za + zd) / 2, 0.1, 0.72, zd - za, c, 'paint', { skip: 'b' });
        [za, zb].forEach(function (z) { box(g, X, 0.2, z, 0.2, H - 0.2, 0.2, c, 'paint', { skip: 'tb' }); }); [zc, zd].forEach(function (z) { box(g, X, 0.2, z, 0.16, H2 - 0.2, 0.16, c, 'paint', { skip: 'tb' }); });
        function pane(z1, a1, b1, z2, a2, b2) { var A = [X, a1, z1], B = [X, a2, z2], C = [X, b2, z2], D = [X, b1, z1]; S.panel(h, s < 0 ? A : B, s < 0 ? B : A, s < 0 ? C : D, s < 0 ? D : C, G, 'glass', L.paint); } pane(za, 0.96, H - 0.3, zb, 0.96, H - 0.3); pane(zb, 0.96, H - 0.55, zc, 0.96, H2); pane(zc, 0.96, H2, zd, 0.96, H2);
        S.tube(g, [[X, H - 0.5, zb], [X, H2 + 0.02, zc], [X, H2 + 0.02, zd]], 0.06, l ? 4 : 6, c, 'paint'); box(g, X, H - 0.32, (za + zb) / 2, 0.14, 0.32, zb - za, c, 'paint', { skip: 'b' });
        if (l < 2) for (i = 1; i < 9; i++) { var z = za + (zd - za) * i / 9, top = z < zb ? H - 0.3 : z < zc ? H - 0.55 + (H2 - H + 0.55) * (z - zb) / (zc - zb) : H2; box(g, X, 0.9, z, 0.07, top - 0.9, 0.05, c, 'paint', { skip: 'tb' }); box(g, X + s * 0.055, 0.36, z - 0.42, 0.02, 0.46, 0.6, [0.05, 0.068, 0.058], 'paint'); } });
      // the back, and its glass roof
      box(g, 0, 0.24, zd, w * 2, 0.72, 0.1, c, 'paint'); S.panel(h, [-w, 0.96, zd], [w, 0.96, zd], [w, H2, zd], [-w, H2, zd], G, 'glass', L.paint); [[zb, H - 0.45, zc, H2 + 0.08], [zc, H2 + 0.08, zd + 0.1, H2 + 0.02]].forEach(function (q) { S.panel(g, [-w - 0.1, q[3], q[2]], [w + 0.1, q[3], q[2]], [w + 0.1, q[1], q[0]], [-w - 0.1, q[1], q[0]], [0.12, 0.14, 0.13], 'gloss', L.paint); S.panel(g, [w, q[3] - 0.02, q[2]], [-w, q[3] - 0.02, q[2]], [-w, q[1] - 0.02, q[0]], [w, q[1] - 0.02, q[0]], [0.2, 0.23, 0.215], 'dull', L.paint); if (l < 2) for (i = -3; i < 4; i++) S.tube(g, [[i * w / 3.5, q[1] + 0.02, q[0]], [i * w / 3.5, q[3] + 0.02, q[2]]], 0.022, 3, c, 'paint'); });
      // the hall's front: name over the opening, the porch, two lamps
      box(g, 0, H - 0.72, za, w * 2, 0.72, 0.16, c, 'paint'); two(g, 0, H - 0.6, za, 1.9, 0.48, 0, [0, 0, 1, 1], L.names, 'gloss', W, 0.086); S.panel(g, [w * 0.9, H - 0.75, za - 1.1], [-w * 0.9, H - 0.75, za - 1.1], [-w * 0.55, H - 0.38, za], [w * 0.55, H - 0.38, za], c, 'paint', L.paint); box(g, 0, H - 0.82, za - 0.55, w * 1.8, 0.07, 1.12, c, 'paint'); [-1, 1].forEach(function (s) { S.tube(g, [[s * w * 0.88, H - 1.5, za], [s * w * 0.88, H - 1.05, za - 0.25], [s * w * 0.88, H - 0.84, za - 0.95]], 0.03, l ? 3 : 6, c, 'paint'); S.ball(g, s * w * 0.6, H - 0.95, za - 0.8, 0.1, l ? 6 : 10, l ? 4 : 7, [0.95, 0.88, 0.7], 'lamp'); });
      // cornice and dome: a round vault that closes to a crown at both ends
      box(g, 0, H, (za + zb) / 2, w * 2 + 0.55, 0.12, zb - za + 0.55, c, 'paint'); box(g, 0, H + 0.12, (za + zb) / 2, w * 2 + 0.34, 0.14, zb - za + 0.34, [0.05, 0.068, 0.058], 'paint'); var nu = [44, 24, 8][l], nv = [14, 8, 3][l], R = [], j; for (j = 0; j <= nv; j++) { var t = j / nv * Math.PI / 2, r = Math.cos(t), y = H + 0.26 + Math.sin(t) * 0.95; R.push([]); for (i = 0; i <= nu; i++) { var a = i / nu * TAU, e = 0.42, cx = Math.cos(a), sx = Math.sin(a), px = Math.sign(cx) * Math.pow(Math.abs(cx), e), pz = Math.sign(sx) * Math.pow(Math.abs(sx), e), kx = (w + 0.12) * (r * 0.96 + 0.04), kz = ((zb - za) / 2 + 0.12) * (r * 0.8 + 0.2); R[j].push(g.v(px * kx, y, (za + zb) / 2 + pz * kz, px * r / w, Math.sin(t) + 0.15, pz * r / w, l < 2 && (i + j) % 2 ? [0.075, 0.105, 0.09] : [0.022, 0.034, 0.028], 1, i, j, L.paint, 'dull')); } } for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) g.q(R[j][i + 1], R[j][i], R[j + 1][i], R[j + 1][i + 1]);
      if (l < 2) { S.tube(g, [[0, H + 1.21, za + 1.35], [0, H + 1.21, zb - 1.35]], 0.05, 5, c, 'paint'); S.lathe(g, 0, (za + zb) / 2, [[0.12, H + 1.2], [0.05, H + 1.3], [0.08, H + 1.4], [0.001, H + 1.56]], 8, c, 'paint'); }
    });
  };
  // an escalator under a vault of glass and steel, open at -z
  J.vault = function () {
    return lv(3, function (g, l, h) {
      var w = 1.8, z0 = -4, z1 = 4, H = 2.3, n = [8, 6, 4][l], ribs = l ? 5 : 9, i, j, c = STEEL; S.panel(g, [-1.4, 0.014, 1.6], [1.4, 0.014, 1.6], [1.4, 0.014, -2.6], [-1.4, 0.014, -2.6], [1.4, 1.05, 0], 'stair', L.paint, [1.4, 4.2, -1.4, 0]);
      function P0(u, z) { var a = Math.PI * u; return [-Math.cos(a) * w, 0.9 + Math.sin(a) * (H + 0.9 - (z - z0) / (z1 - z0) * 1.1 - 0.9) * 0.95 + (Math.sin(a) > 0.01 ? 0 : 0), z]; }
      [-1, 1].forEach(function (s) { box(g, s * w, 0, 0, 0.18, 0.9, z1 - z0, [0.3, 0.29, 0.27], 'stone', { skip: 'b' }); }); box(g, 0, 0, z1, w * 2, 0.9, 0.18, [0.3, 0.29, 0.27], 'stone', { skip: 'b' });
      for (i = 0; i < ribs; i++) { var z = z0 + (z1 - z0) * i / (ribs - 1), p = []; for (j = 0; j <= n; j++) p.push(P0(j / n, z)); S.tube(g, p, i ? 0.035 : 0.06, l ? 3 : 5, c, 'steel'); if (i && l < 2) for (j = 0; j < n; j++) { var zp = z0 + (z1 - z0) * (i - 1) / (ribs - 1); S.panel(h, P0(j / n, z), P0((j + 1) / n, z), P0((j + 1) / n, zp), P0(j / n, zp), [0.14, 0.18, 0.18], 'glass', L.paint); } }
      if (l > 1) for (j = 0; j < n; j++) S.panel(h, P0(j / n, z1), P0((j + 1) / n, z1), P0((j + 1) / n, z0), P0(j / n, z0), [0.14, 0.18, 0.18], 'glass', L.paint); [0.25, 0.5, 0.75].forEach(function (u) { S.tube(g, [P0(u, z0), P0(u, z1)], 0.03, l ? 3 : 5, c, 'steel'); }); box(g, 0, 2.35, z0, 2.1, 0.5, 0.08, IRON, 'paint'); two(g, 0, 2.38, z0, 1.75, 0.44, 0, [0, 0, 1, 1], L.names, 'gloss', W, 0.044);
    });
  };
  // the subway breathes through these: panels of steel grating let into the sidewalk, 1.2 by 1.5 m, one or four in a row (picture: 'spare')
  J.grate = function (n) { return lv(1, function (g) { for (var i = 0; i < n; i++) { var z = (i - n / 2) * 1.5; S.panel(g, [-0.6, 0, z + 1.5], [0.6, 0, z + 1.5], [0.6, 0, z], [-0.6, 0, z], W, 'dull', L.spare, [0, 0, 1, 1]); } }); };
  J.hatch = function () { return lv(1, function (g) { var y = 0, Y = [0.55, 0.36, 0.015]; S.panel(g, [-0.85, y, 1.1], [0.85, y, 1.1], [0.85, y, -1.1], [-0.85, y, -1.1], Y, 'paint', L.paint); [-1, 1].forEach(function (s) { S.panel(g, [s * 0.4 - 0.36, 0.003, 1.02], [s * 0.4 + 0.36, 0.003, 1.02], [s * 0.4 + 0.36, 0.003, -1.02], [s * 0.4 - 0.36, 0.003, -1.02], [0.2, 0.2, 0.2], 'galv', L.film); }); }); };
  function grating(c) {
    rect(c, 0, 0, 512, 512, '#77787a'); rect(c, 16, 14, 480, 484, '#17181a'); var i, R = M.rng(17); for (i = 0; i < 24; i++) { var x = 16 + i * 20; rect(c, x, 14, 8, 484, i % 6 ? '#808184' : '#8d8e90'); rect(c, x + 6, 14, 2, 484, '#5b5c5f'); } for (i = 0; i < 9; i++) rect(c, 16, 14 + i * 60, 480, 5, '#6d6e71'); rect(c, 0, 252, 512, 8, '#7d7e80');
    c.globalAlpha = 0.28; for (i = 0; i < 40; i++) { c.fillStyle = R() < 0.6 ? '#3a2f26' : '#a09a90'; c.beginPath(); c.ellipse(R() * 512, R() * 512, 6 + R() * 40, 4 + R() * 26, R() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1;   // (feet, gum, rust)
  }

  // ------------------------------------------------------------------ signals and street names
  // ------------------------------------------------------------------ Route 9A, the highway along the Hudson: everything of iron on it is one dark green
  var NINE = [0.013, 0.036, 0.029];
  // its lamp: a fluted post with a knob on top, a straight bar across, scrolls in the corners, a bell at each end (k 0), or one bell over the road and a small one low over the path (k 1)
  J.scroll = function (k) {
    return lv(3, function (g, l) {
      var n = [12, 7, 4][l], K = NINE, H = 8.15, i, a;
      S.lathe(g, 0, 0, l > 1 ? [[0.2, 0], [0.1, 1.1], [0.05, 9]] : [[0.27, 0], [0.27, 0.12], [0.22, 0.17], [0.24, 0.26], [0.16, 0.42], [0.14, 1.0], [0.18, 1.08], [0.18, 1.15], [0.11, 1.24], [0.1, 1.4], [0.075, 4.9], [0.105, 4.95], [0.105, 5.05], [0.07, 5.12], [0.06, H + 0.1], [0.085, H + 0.16], [0.05, H + 0.24], [0.045, H + 0.6], [0.075, H + 0.7], [0.03, H + 0.82], [0.001, H + 0.95]], n, K, 'paint');
      function arm(w, y, L0, z) {
        S.tube(g, [[0, y, 0], [0, y, w * (L0 + 0.12)]], l > 1 ? 0.045 : 0.04, l ? 4 : 6, K, 'paint');
        if (l < 2) { var p = []; for (i = 0; i <= (l ? 4 : 10); i++) { a = i / (l ? 4 : 10) * Math.PI / 2; p.push([0, y - 1.15 * z * (1 - Math.sin(a)) - 0.02, w * (0.06 + 1.35 * z * (1 - Math.cos(a)))]); } S.tube(g, p, 0.022, l ? 3 : 5, K, 'paint'); }
        if (!l) [[0.3, 0.32, 0.17], [0.62, 0.2, 0.12], [0.24, 0.72, 0.12]].forEach(function (c) { var q = []; for (i = 0; i <= 12; i++) { a = i / 12 * 7.6; var r = c[2] * z * (1 - i / 12 * 0.7); q.push([0, y - c[1] * z + Math.sin(a) * r, w * (c[0] * z + Math.cos(a) * r)]); } S.tube(g, q, 0.012, 3, K, 'paint'); });
        var Y = y - 0.02, Z = w * L0; S.lathe(g, 0, Z, l > 1 ? [[0.25 * z, Y - 0.78 * z], [0.06, Y]] : [[0.27 * z, Y - 0.78 * z], [0.255 * z, Y - 0.7 * z], [0.19 * z, Y - 0.56 * z], [0.155 * z, Y - 0.34 * z], [0.1 * z, Y - 0.2 * z], [0.05 * z, Y - 0.14 * z], [0.04 * z, Y]], n, K, 'paint');
        S.lathe(g, 0, Z, l > 1 ? [[0.001, Y - 1.05 * z], [0.22 * z, Y - 0.78 * z]] : [[0.001, Y - 1.1 * z], [0.1 * z, Y - 1.06 * z], [0.18 * z, Y - 0.95 * z], [0.225 * z, Y - 0.78 * z]], n, WARM, 'lamp', null, 1, { smooth: true });
      }
      arm(1, H, 2.3, 1); if (k) arm(-1, 5.0, 0.85, 0.62); else arm(-1, H, 2.3, 1);
    });
  };
  // 4.8 m of the low wall round its planted strips: rough grey stone under a broad cap
  J.stonewall = function () {
    return lv(3, function (g, l) {
      var c = [0.165, 0.145, 0.118], sc = P.SCAN + RP.Scans.id.ashlar, x; if (l > 1) { box(g, 0, -0.1, 0, 4.82, 0.56, 0.36, c, 'stone', { skip: 'b' }); return; }
      box(g, 0, -0.1, 0, 4.82, 0.45, 0.3, c, 'stone', { skip: 'tb' }, sc, 0.9); for (x = 0; x < 3; x++) box(g, (x - 1) * 1.605, 0.35, 0, 1.59, 0.11, 0.38, [0.21, 0.19, 0.16], 'stone', { skip: '' }, sc, 0.45);
    });
  };
  // the black iron bollards that stand in an arc round the noses of its strips: fluted, a little narrower at the top, two rings and a low dome
  J.walkslab = function () { return lv(1, function (g) { box(g, 0, 0.012, 0, 1.24, 0.024, 3.5, [0.44, 0.42, 0.38], 'paint', { skip: 'b' }); }); };   // (a piece of the walkway through a planted strip: 1.25 m of it)
  J.ballpost = function () { return lv(2, function (g, l) { var K = [0.012, 0.014, 0.016], i; S.lathe(g, 0, 0, l ? [[0.17, 0], [0.12, 0.16], [0.1, 0.8], [0.09, 0.96], [0.001, 1.0]] : [[0.18, 0], [0.18, 0.06], [0.155, 0.09], [0.15, 0.17], [0.125, 0.2], [0.112, 0.62], [0.125, 0.64], [0.125, 0.69], [0.106, 0.72], [0.103, 0.82], [0.112, 0.84], [0.112, 0.87], [0.1, 0.89], [0.098, 0.95], [0.07, 0.985], [0.001, 1.0]], l ? 6 : 14, K, 'paint', null, 1, { smooth: true }); if (!l) for (i = 0; i < 10; i++) { var a = i / 10 * TAU; box(g, Math.sin(a) * 0.117, 0.4, Math.cos(a) * 0.117, 0.024, 0.38, 0.024, K, 'paint', { skip: 'tb' }); } }); };
  J.sigpost = function (k, green) { return lv(3, function (g, l) { var a = k ? 3.7 : 5.6, h = 5.75, GALV = green ? NINE : F.geo.GALV; S.lathe(g, 0, 0, l ? [[0.12, 0], [0.085, h]] : [[0.22, 0], [0.22, 0.03], [0.17, 0.07], [0.165, 0.5], [0.125, 0.58], [0.085, h], [0.001, h + 0.04]], l > 1 ? 4 : 8, GALV, 'galv', null, 1, { flat: true, turn: TAU / 16 }); S.tube(g, l > 1 ? [[0, 5.2, 0], [0, 5.75, a]] : [[0, 5.05, 0.06], [0, 5.35, 0.7], [0, 5.62, 1.9], [0, 5.75, a]], l > 1 ? 0.045 : [0.06, 0.055, 0.05, 0.04], l ? 4 : 7, GALV, 'galv'); if (!l) { S.tube(g, [[0, h - 0.02, 0.05], [0, 5.72, a * 0.72]], 0.01, 4, GALV, 'galv'); box(g, 0, 1.1, -0.15, 0.3, 0.55, 0.14, [0.3, 0.31, 0.31], 'galv'); } }); };
  // the cast bollards of Houston Street's and Canal's islands: a wide bell on a pale foot, its top painted pale too
  J.bell = function () { return lv(3, function (g, l) { var K = [0.02, 0.021, 0.023], W1 = [0.42, 0.41, 0.385], n = [16, 8, 5][l]; S.lathe(g, 0, 0, l > 1 ? [[0.37, 0], [0.33, 0.1]] : [[0.4, 0], [0.4, 0.05], [0.385, 0.075], [0.345, 0.12]], n, W1, 'paint', null, 1, { smooth: true }); S.lathe(g, 0, 0, l > 1 ? [[0.33, 0.1], [0.19, 0.42]] : [[0.345, 0.12], [0.3, 0.17], [0.245, 0.27], [0.21, 0.37], [0.195, 0.43]], n, K, 'paint', null, 1, { smooth: true }); S.lathe(g, 0, 0, l > 1 ? [[0.19, 0.42], [0.001, 0.6]] : [[0.195, 0.43], [0.2, 0.445], [0.185, 0.5], [0.14, 0.555], [0.075, 0.59], [0.001, 0.6]], n, W1, 'paint', null, 1, { smooth: true }); }); };
  // the low concrete wall round Houston Street's beds, 2.4 m of it with a chamfered top (tinted: painted over in patches), and the paving at their ends
  J.lowwall = function () { return lv(3, function (g, l) { var c = [0.27, 0.255, 0.23]; if (l > 1) { box(g, 0, -0.05, 0, 2.5, 0.5, 0.26, c, 'stone', { skip: 'b' }); return; } box(g, 0, -0.05, 0, 2.5, 0.42, 0.26, c, 'stone', { skip: 'tb' }); box(g, 0, 0.37, 0, 2.5, 0.09, 0.32, [0.32, 0.305, 0.28], 'stone', { skip: '' }); }); };
  J.nosepave = function (k) { return lv(1, function (g) { var w = [1.2, 0.6, 0.3, 0.15][k], c = [0.3, 0.285, 0.26], u = 0.012; g.q(g.v(-w, u, 0.16, 0, 1, 0, c, 1, 0, 0, L.paint, 'stone'), g.v(w, u, 0.16, 0, 1, 0, c, 1, 1, 0, L.paint, 'stone'), g.v(w, u, -0.16, 0, 1, 0, c, 1, 1, 1, L.paint, 'stone'), g.v(-w, u, -0.16, 0, 1, 0, c, 1, 0, 1, L.paint, 'stone')); }); };   // (a row 0.3 m deep, in four lengths)
  // a street's name hung from the arm of a signal, on a short bar with two straps; and the taller blade of Chinatown, in two languages
  J.hangname = function () { return lv(2, function (g, l) { box(g, 0, -0.2, 0, 1.62, 0.41, 0.012, ALU, 'galv'); flat(g, 0, 0.005, 0.0085, 1.6, 0.4, 0, [0, 0, 1, 1], L.names, 'paint'); if (!l) { box(g, 0, 0.29, 0, 1.5, 0.035, 0.035, GALV, 'galv'); [-0.5, 0.5].forEach(function (x) { box(g, x, 0.18, 0.012, 0.045, 0.16, 0.03, GALV, 'galv'); }); } }); };
  J.blade2 = function () { return lv(2, function (g) { box(g, 0.56, 0, 0, 1.0, 0.36, 0.006, ALU, 'galv'); two(g, 0.56, 0, 0, 1.0, 0.36, 0, [0, 0, 1, 1], L.names, 'paint', W, 0.0055); }); };
  J.sigpostg = function (k) { return J.sigpost(k, 1); };
  J.shortpost = function (green) { return lv(2, function (g, l) { var GALV = green ? NINE : F.geo.GALV; S.lathe(g, 0, 0, l ? [[0.06, 0], [0.055, 3.2]] : [[0.16, 0], [0.16, 0.03], [0.1, 0.1], [0.095, 0.3], [0.06, 0.36], [0.055, 3.2], [0.001, 3.23]], l ? 5 : 8, GALV, 'galv'); }); };
  J.sighead = function (green) {
    return lv(3, function (g, l) {
      var Y = green ? [0.03, 0.105, 0.075] : [0.55, 0.36, 0.015], B = [0.014, 0.014, 0.014], i, n = [12, 7, 4][l]; box(g, 0, -0.54, 0, 0.35, 1.08, 0.2, Y, 'paint'); if (!l) { S.tube(g, [[0, 0.54, 0], [0, 0.62, 0]], 0.025, 5, GALV, 'galv'); S.tube(g, [[0, -0.54, 0], [0, -0.6, 0]], 0.025, 5, GALV, 'galv'); }
      for (i = 0; i < 3; i++) { var y = 0.36 - i * 0.36, z = 0.102, c = [[1, 0.05, 0.02], [1, 0.42, 0.01], [0.02, 0.95, 0.42]][i], m = ['sigR', 'sigA', 'sigG'][i], id = [], k, a; for (k = 0; k < n; k++) { a = k / n * TAU; id.push(g.v(Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, z + 0.004, 0, 0, 1, c, 1, 0, 0, L.paint, m)); } var mid = g.v(0, y, z + 0.02, 0, 0, 1, c, 1, 0, 0, L.paint, m); for (k = 0; k < n; k++) g.t(mid, id[k], id[(k + 1) % n]);
        if (l < 2) for (k = 0; k < (l ? 4 : 9); k++) { var N = l ? 4 : 9, a0 = -0.35 + k / N * (Math.PI + 0.7), a1 = -0.35 + (k + 1) / N * (Math.PI + 0.7), c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), r = 0.162, d = 0.2, v = function (co, si, zz, f, col) { return g.v(co * r, y + si * r, zz, co * f, si * f, 0, col, 1, 0, 0, L.paint, 'paint'); }; g.q(v(c0, s0, z, 1, Y), v(c0, s0, z + d, 1, Y), v(c1, s1, z + d, 1, Y), v(c1, s1, z, 1, Y)); g.q(v(c1, s1, z, -1, B), v(c1, s1, z + d, -1, B), v(c0, s0, z + d, -1, B), v(c0, s0, z, -1, B)); } }
    });
  };
  J.pedhead = function () { return lv(2, function (g, l) { box(g, 0, 0, 0, 0.42, 0.42, 0.16, [0.03, 0.03, 0.03], 'paint'); flat(g, -0.1, 0.03, 0.083, 0.19, 0.36, 0, U(68, 2, 56, 60), L.print, 'hand', [1.4, 1.4, 1.4]); flat(g, 0.1, 0.03, 0.083, 0.19, 0.36, 0, U(6, 2, 52, 60), L.print, 'walk', [1.4, 1.4, 1.4]); if (!l) box(g, 0, 0.4, 0.14, 0.42, 0.012, 0.12, [0.02, 0.02, 0.02], 'paint'); }); };
  J.blade = function () { return lv(2, function (g) { box(g, 0.52, 0, 0, 0.92, 0.23, 0.006, ALU, 'galv'); two(g, 0.52, 0, 0, 0.92, 0.23, 0, [0, 0, 1, 1], L.names, 'paint', W, 0.0055); }); };
  J.oneway = function (k) { return lv(2, function (g) { flat(g, 0, 0, 0.012, 0.92, 0.35, 0, U(256, k * 48, 128, 48), L.print, 'paint'); flat(g, 0, 0, 0.008, 0.92, 0.35, Math.PI, [0, 0, 1, 1], L.paint, 'galv', GALV); }); };

  // ------------------------------------------------------------------ carts, sheds, steam
  function parasol(g, x, z, l) { var n = 8, i; S.tube(g, [[x, 0.9, z], [x, 2.35, z]], 0.02, l ? 3 : 6, STEEL, 'steel'); for (i = 0; i < n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU, c = i % 2 ? [0.75, 0.72, 0.62] : [0.02, 0.12, 0.42], q = [[x, 2.45, z], [x + Math.sin(a) * 1.1, 2.08, z + Math.cos(a) * 1.1], [x + Math.sin(b) * 1.1, 2.08, z + Math.cos(b) * 1.1]], m = (a + b) / 2, e = function (p, s) { return g.v(p[0], p[1], p[2], Math.sin(m) * 0.32 * s, 0.94 * s, Math.cos(m) * 0.32 * s, c, s > 0 ? 1 : 0.45, 0, 0, L.film, 'dull'); }; g.t(e(q[0], 1), e(q[1], 1), e(q[2], 1)); g.t(e(q[0], -1), e(q[2], -1), e(q[1], -1)); } }
  J.cart = function (k) {
    return lv(3, function (g, l, h) {
      var c = [0.55, 0.56, 0.56]; if (!k) {
        box(g, 0, 0.28, 0, 1.9, 0.72, 0.85, c, 'steel'); flat(g, 0, 0.42, -0.43, 1.7, 0.44, Math.PI, U(256, 256, 256, 64)); flat(g, 0, 0.42, 0.43, 1.7, 0.44, 0, U(256, 256, 256, 64)); parasol(g, 0.2, 0, l); if (l > 1) return; box(g, -0.5, 1.0, 0, 0.6, 0.12, 0.6, c, 'steel'); box(g, 0.55, 1.0, 0.1, 0.5, 0.34, 0.4, c, 'steel'); [[-0.6, 0.45], [-0.6, -0.45], [0.6, 0.45], [0.6, -0.45]].forEach(function (q) { wheel(g, q[0], 0.2, q[1], 0.17, 0.035, l ? 8 : 16, RUBBER, 'dull'); }); if (!l) for (var i = 0; i < 9; i++) { S.lathe(g, -0.1 + i * 0.07, -0.3, [[0.026, 1.0], [0.026, 1.12], [0.012, 1.14], [0.012, 1.19], [0.001, 1.19]], 7, [[0.55, 0.03, 0.02], [0.65, 0.42, 0.02], [0.5, 0.5, 0.48]][i % 3], 'gloss'); }
        return;
      }
      box(g, 0, 0.35, 0, 3.0, 0.75, 1.55, c, 'steel'); box(g, 0, 2.05, 0, 3.05, 0.22, 1.65, c, 'steel'); box(g, 0, 1.1, 0.72, 3.0, 0.95, 0.08, c, 'steel'); [-1.45, 1.45].forEach(function (x) { box(g, x, 1.1, 0, 0.08, 0.95, 1.5, c, 'steel'); }); flat(g, 0, 0.42, -0.78, 2.6, 0.62, Math.PI, U(0, 384, 256, 128)); flat(g, 0, 2.29, -0.86, 2.9, 0.42, Math.PI, U(0, 320, 256, 64), L.print, 'glow'); flat(g, 0, 2.29, -0.85, 2.9, 0.42, 0, U(0, 320, 256, 64)); if (l > 1) { flat(g, 0, 1.1, -0.77, 2.8, 0.95, Math.PI, [0, 0, 1, 1], L.paint, 'glow', [0.16, 0.12, 0.08]); return; }
      box(g, 0, 1.08, -0.9, 2.9, 0.04, 0.35, c, 'steel'); S.box(g, 0, 2.03, 0, 1.4, 0.01, 0.6, [0.9, 0.82, 0.62], 'glow'); flat(g, 0, 1.12, 0.67, 2.7, 0.9, Math.PI, [0, 0, 1, 1], L.paint, 'glow', [0.2, 0.17, 0.13]); [[-1, 0.8], [1, 0.8], [-1, -0.8], [1, -0.8]].forEach(function (q) { wheel(g, q[0], 0.24, q[1], 0.19, 0.05, l ? 8 : 16, RUBBER, 'dull'); }); [[-0.9, 0.4], [-0.3, 0.4], [0.5, 0.35]].forEach(function (q) { box(g, q[0], 1.1, -0.35, 0.45, 0.16, 0.5, STEEL, 'steel'); }); S.panel(h, [1.3, 1.12, -0.74], [0.2, 1.12, -0.74], [0.2, 1.5, -0.74], [1.3, 1.5, -0.74], [0.3, 0.35, 0.35], 'glass', L.paint);
    });
  };
  // a plaza's folding tables and chairs: k 0 two chairs, 1 three under a parasol. The iron is red or green (the tint would dye the parasol too, so they are models)
  function chair(g, l, x, z, a, c) {
    var s = Math.sin(a), o = Math.cos(a); function p(u, y, v) { return [x + u * o + v * s, y, z - u * s + v * o]; } var i, r = 0.011;
    [-0.19, 0.19].forEach(function (u) { S.tube(g, [p(u, 0, 0.2), p(u, 0.45, -0.16), p(u, 0.84, -0.24)], r, l ? 3 : 5, c, 'paint'); S.tube(g, [p(u * 0.9, 0, -0.24), p(u * 0.9, 0.45, 0.17)], r, l ? 3 : 5, c, 'paint'); });
    for (i = 0; i < (l ? 1 : 5); i++) S.box(g, p(0, 0.455, -0.13 + (l ? 2 : i) * 0.075)[0], 0.455, p(0, 0.455, -0.13 + (l ? 2 : i) * 0.075)[2], 0.2, 0.007, l ? 0.18 : 0.029, c, 'paint', L.paint, 1, { yaw: a });
    for (i = 0; i < 2; i++) S.tube(g, [p(-0.19, 0.68 + i * 0.12, -0.205 - i * 0.02), p(0.19, 0.68 + i * 0.12, -0.205 - i * 0.02)], 0.022, l ? 3 : 4, c, 'paint');
  }
  J.bistro = function (k) {
    return lv(3, function (g, l) {
      var c = k % 2 ? [0.02, 0.10, 0.06] : [0.42, 0.018, 0.014], big = k > 1; S.lathe(g, 0, 0, [[0.001, 0.735], [0.33, 0.735], [0.33, 0.715], [0.02, 0.71]].reverse(), [18, 10, 6][l], c, 'paint', null, 1, { flat: true }); if (big) parasol(g, 0, 0, l);
      if (l > 1) { [[0, 0.62], [0.1, -0.6]].forEach(function (q) { box(g, q[0], 0.42, q[1], 0.38, 0.04, 0.36, c, 'paint'); box(g, q[0], 0.46, q[1] * 1.28, 0.38, 0.36, 0.03, c, 'paint'); }); return; }
      [0.8, 2.37, 3.94, 5.5].forEach(function (a) { S.tube(g, [[Math.sin(a) * 0.27, 0, Math.cos(a) * 0.27], [Math.sin(a + 3) * 0.2, 0.71, Math.cos(a + 3) * 0.2]], 0.011, l ? 3 : 5, c, 'paint'); });
      chair(g, l, 0.05, 0.62, Math.PI + 0.2, c); chair(g, l, -0.12, -0.6, -0.25, c); if (big) chair(g, l, 0.66, -0.1, -1.7, c);
    });
  };
  // a block of granite that keeps cars off a plaza, sawn on top and rough below
  J.granite = function () { return lv(2, function (g, l) { var c = [0.33, 0.32, 0.305]; S.box(g, 0, 0.24, 0, 0.6, 0.24, 0.3, c, 'stone', P.SCAN + RP.Scans.id.stone, 0.8, { skip: 'b' }); if (!l) box(g, 0, 0.48, 0, 1.14, 0.02, 0.54, [0.4, 0.39, 0.37], 'stone', { skip: 'b' }); }); };
  // the bicycle share (our own: Hopper): one dock with its rail, and the pay post at the end of the row. The wheel goes in at -z
  var HOP = [0.0, 0.16, 0.30];
  J.dock = function () { return lv(2, function (g, l) { box(g, 0, 0, 0, 0.8, 0.05, 0.42, [0.24, 0.25, 0.25], 'galv', { skip: 'b' }); box(g, 0, 0.05, 0.08, 0.2, 0.68, 0.13, [0.2, 0.21, 0.22], 'paint', { skip: 'b' }); if (l) return; box(g, 0, 0.73, 0.08, 0.22, 0.05, 0.16, HOP, 'paint'); box(g, 0, 0.42, 0.0, 0.08, 0.14, 0.06, [0.03, 0.03, 0.03], 'dull'); S.box(g, 0.05, 0.68, 0.01, 0.012, 0.012, 0.006, [0.05, 0.9, 0.25], 'glow'); }); };
  J.dockpost = function () { return lv(2, function (g, l) { box(g, 0, 0, 0, 0.9, 0.05, 0.5, [0.24, 0.25, 0.25], 'galv', { skip: 'b' }); box(g, 0, 0.05, 0, 0.42, 2.05, 0.26, HOP, 'paint', { skip: 'b' }); flat(g, 0, 0.95, -0.135, 0.3, 0.42, Math.PI, [0, 0, 1, 1], L.paint, 'glow', [0.18, 0.26, 0.3]); if (l) return; box(g, 0, 0.72, -0.15, 0.24, 0.16, 0.06, [0.03, 0.03, 0.035], 'dull'); box(g, 0, 2.1, 0, 0.7, 0.02, 0.45, [0.01, 0.015, 0.04], 'gloss'); }); };
  J.steamstack = function () { return lv(3, function (g, l) { var i, n = [18, 10, 6][l], p = [], c = []; for (i = 0; i <= 6; i++) p.push([0.23, 0.35 + i * 0.42]); for (i = 0; i < 6; i++) c.push(i % 2 ? [0.75, 0.74, 0.7] : [0.85, 0.16, 0.01]); S.lathe(g, 0, 0, p, n, [0.8, 0.2, 0.02], 'plastic', null, 1, { c: c }); S.lathe(g, 0, 0, [[0.215, 2.87], [0.2, 2.2]], n, [0.05, 0.03, 0.02], 'dull'); S.lathe(g, 0, 0, [[0.45, 0], [0.43, 0.12], [0.25, 0.36]], n, [0.8, 0.16, 0.01], 'plastic'); if (l < 2) [0, 2.1, 4.2].forEach(function (a) { S.tube(g, [[Math.sin(a) * 0.23, 1.5, Math.cos(a) * 0.23], [Math.sin(a) * 0.75, 0.02, Math.cos(a) * 0.75]], 0.012, 3, GALV, 'galv'); }); }); };
  J.cone = function () { return lv(2, function (g, l) { S.lathe(g, 0, 0, [[0.14, 0.03], [0.095, 0.27], [0.07, 0.4], [0.03, 0.7], [0.001, 0.705]], l ? 6 : 12, [0.85, 0.14, 0.01], 'plastic', null, 1, { c: [[0.85, 0.14, 0.01], [0.8, 0.8, 0.78], [0.85, 0.14, 0.01], [0.85, 0.14, 0.01]] }); box(g, 0, 0, 0, 0.36, 0.03, 0.36, [0.03, 0.03, 0.03], 'dull', { skip: 'b' }); }); };
  // three metres of sidewalk shed: green posts and beams over the walk, a parapet of painted boards. x along the wall, 0 at the wall, +z to the curb
  J.shed = function () {
    return lv(3, function (g, l) {
      var K = [0.02, 0.085, 0.05], w = 3.0, d = 2.5, H = 3.0; [0.25, d].forEach(function (z) { box(g, 0, 0, z, 0.1, H, 0.1, K, 'paint', { skip: 'tb' }); if (l < 2) box(g, 0, 0, z, 0.26, 0.03, 0.26, [0.2, 0.14, 0.08], 'dull', { skip: 'b' }); box(g, w / 2, H - 0.22, z, w, 0.22, 0.1, K, 'paint'); }); box(g, w / 2, H, d / 2 + 0.12, w, 0.09, d + 0.35, K, 'dull', {}, L.boards, 0.8);
      box(g, w / 2, H + 0.09, d + 0.22, w, 0.95, 0.03, K, 'dull', {}, L.boards, 0.8); if (l > 1) return; [0.6, 1.2, 1.8, 2.4].forEach(function (x) { box(g, x, H - 0.1, d / 2 + 0.12, 0.08, 0.1, d + 0.2, K, 'paint', { skip: 't' }); }); S.tube(g, [[0, 0.5, d], [w, 2.6, d]], 0.02, l ? 3 : 5, K, 'paint'); S.tube(g, [[0, 2.6, d], [w, 0.5, d]], 0.02, l ? 3 : 5, K, 'paint'); S.box(g, w / 2, H - 0.13, d / 2, 0.6, 0.03, 0.05, [0.95, 0.95, 0.85], 'glow'); if (!l) flat(g, 1.0, H + 0.24, d + 0.237, 0.7, 0.7, 0, U(384, 320, 128, 128));
    });
  };

  // where a shed ends: its boards turn the corner, and (0) the first two posts, which the piece above leaves to its neighbour
  J.shedend = function (bare) {
    return lv(3, function (g, l) {
      var K = [0.02, 0.085, 0.05], d = 2.5, H = 3.0; if (!bare) [0.25, d].forEach(function (z) { box(g, 0, 0, z, 0.1, H, 0.1, K, 'paint', { skip: 'tb' }); if (l < 2) box(g, 0, 0, z, 0.26, 0.03, 0.26, [0.2, 0.14, 0.08], 'dull', { skip: 'b' }); });
      box(g, 0, H + 0.09, d / 2 + 0.11, 0.03, 0.95, d + 0.22, K, 'dull', {}, L.boards, 0.8); if (l > 1) return; box(g, 0, H - 0.22, d / 2 + 0.12, 0.1, 0.22, d + 0.2, K, 'paint'); if (!bare) { S.tube(g, [[0, 0.5, 0.25], [0, 2.6, d]], 0.02, l ? 3 : 5, K, 'paint'); }
    });
  };

  // ------------------------------------------------------------------ roofs
  // the water tank: cedar staves held by hoops, a cone of a roof, on steel legs
  J.tank = function () {
    return lv(3, function (g, l) {
      var n = [28, 14, 8][l], K = [0.07, 0.06, 0.055], T = [0.24, 0.16, 0.105], r = 1.75, y0 = 2.6, h = 3.4, i; S.lathe(g, 0, 0, [[r, y0], [r * 0.97, y0 + h]], n, T, 'wood', L.boards, 0.5, { smooth: true, u: 12 }); S.lathe(g, 0, 0, [[r + 0.16, y0 + h - 0.05], [0.12, y0 + h + 1.05], [0.001, y0 + h + 1.1]], n, [0.13, 0.12, 0.115], 'dull', L.boards, 0.6); S.lathe(g, 0, 0, [[0.001, y0 - 0.02], [r + 0.05, y0 - 0.02], [r + 0.05, y0 + 0.02]], n, K, 'dull');
      if (l < 2) for (i = 0; i < (l ? 5 : 9); i++) { var y = y0 + 0.12 + Math.pow(i / (l ? 5 : 9), 1.25) * h, rr = r * (1 - 0.03 * (y - y0) / h) + 0.012; S.lathe(g, 0, 0, [[rr, y], [rr, y + 0.035]], n, [0.05, 0.035, 0.028], 'dull'); }
      var q = 1.15, c = [[-q, -q], [q, -q], [q, q], [-q, q]]; c.forEach(function (a, i) { var b = c[(i + 1) % 4]; box(g, a[0], 0, a[1], 0.14, y0 - 0.2, 0.14, K, 'dull', { skip: 'tb' }); box(g, (a[0] + b[0]) / 2, y0 - 0.26, (a[1] + b[1]) / 2, i % 2 ? 0.14 : 2 * q + 0.7, 0.2, i % 2 ? 2 * q + 0.7 : 0.14, K, 'dull'); if (l < 2) { S.tube(g, [[a[0], 0.2, a[1]], [b[0], y0 - 0.3, b[1]]], 0.022, 3, K, 'dull'); S.tube(g, [[b[0], 0.2, b[1]], [a[0], y0 - 0.3, a[1]]], 0.022, 3, K, 'dull'); } }); S.tube(g, [[0, 0, 0], [0, y0, 0]], 0.13, l ? 4 : 8, K, 'dull');
      if (!l) { [-0.2, 0.2].forEach(function (x) { S.tube(g, [[x, 0, r + 0.12], [x, y0 + h + 0.1, r + 0.12]], 0.018, 4, K, 'dull'); }); for (i = 0; i < 18; i++) S.tube(g, [[-0.2, 0.2 + i * 0.32, r + 0.12], [0.2, 0.2 + i * 0.32, r + 0.12]], 0.012, 3, K, 'dull'); }
    });
  };
  J.cool = function () { return lv(3, function (g, l) { var c = [0.42, 0.43, 0.42], i; box(g, 0, 0.05, 0, 1, 0.83, 1, c, 'galv', { skip: 'b' }); if (l < 2) { for (i = 0; i < (l ? 4 : 9); i++) { var y = 0.12 + i / (l ? 4 : 9) * 0.5; [0, Math.PI].forEach(function (a) { flat(g, 0, y, Math.cos(a) * 0.503, 0.9, l ? 0.05 : 0.028, a, [0, 0, 1, 1], L.paint, 'dull', [0.03, 0.03, 0.03]); }); } } S.lathe(g, 0, 0, [[0.4, 0.88], [0.4, 1.0], [0.37, 1.0], [0.36, 0.9], [0.001, 0.9]], [16, 9, 6][l], c, 'galv', null, 1, { c: [c, c, c, [0.03, 0.03, 0.03]] }); if (!l) for (i = 0; i < 4; i++) S.box(g, 0, 0.96, 0, 0.35, 0.006, 0.05, [0.1, 0.1, 0.1], 'dull', null, 1, { yaw: i / 4 * Math.PI }); }); };
  J.vent = function () { return lv(2, function (g, l) { var c = [0.4, 0.41, 0.41]; S.lathe(g, 0, 0, [[0.22, 0], [0.22, 0.55], [0.4, 0.62], [0.42, 0.75], [0.3, 0.9], [0.001, 0.95]], l ? 6 : 12, c, 'galv'); }); };
  J.pipe = function () { return lv(2, function (g, l) { S.tube(g, [[0, 0, 0], [0, 1.05, 0], [0.08, 1.2, 0], [0.24, 1.2, 0], [0.3, 1.05, 0]], 0.06, l ? 4 : 8, [0.12, 0.12, 0.12], 'dull'); }); };
  // The cabinet that runs the signals: a plain aluminum box on a concrete foot, two doors, vents, scraped stickers
  // a flexible post, screwed to the road where only paint keeps cars out: a folded white strip with two silver bands
  J.flex = function () { return lv(2, function (g, l) { box(g, 0, 0, 0, 0.2, 0.03, 0.2, [0.05, 0.05, 0.05], 'dull', { skip: 'b' }); box(g, 0, 0.03, 0, 0.085, 0.92, 0.035, [0.62, 0.61, 0.56], 'plastic', { skip: 'b' }); if (!l) [0.62, 0.8].forEach(function (y) { box(g, 0, y, 0, 0.09, 0.09, 0.04, [0.3, 0.3, 0.3], 'steel'); }); }); };
  J.cabinet = function () {
    return lv(3, function (g, l) {
      var c = [0.44, 0.45, 0.45], d = [0.3, 0.31, 0.31], i; box(g, 0, 0, 0, 0.9, 0.14, 0.56, [0.38, 0.37, 0.35], 'stone', { skip: 'b' }); box(g, 0, 0.14, 0, 0.78, 1.3, 0.46, c, 'galv', { skip: 'b' }); box(g, 0, 1.44, 0, 0.86, 0.05, 0.54, d, 'galv'); if (l > 1) return;
      box(g, 0, 0.2, 0.235, 0.7, 1.18, 0.02, [0.47, 0.48, 0.48], 'galv', { skip: 'b' }); box(g, 0.27, 0.72, 0.255, 0.035, 0.16, 0.035, [0.1, 0.1, 0.1], 'steel'); if (l) return;
      for (i = 0; i < 6; i++) { box(g, -0.05, 1.12 + i * 0.03, 0.248, 0.34, 0.012, 0.012, [0.08, 0.08, 0.08], 'dull'); box(g, 0, 0.3 + i * 0.03, -0.235, 0.4, 0.012, 0.012, [0.08, 0.08, 0.08], 'dull'); }
      [0.36, 0.78, 1.22].forEach(function (y) { box(g, -0.36, y, 0.245, 0.03, 0.09, 0.03, d, 'steel'); }); box(g, -0.12, 0.8, 0.246, 0.13, 0.09, 0.004, [0.62, 0.6, 0.55], 'dull'); box(g, 0.08, 0.93, 0.246, 0.08, 0.08, 0.004, [0.3, 0.06, 0.05], 'dull'); box(g, 0.02, 0.5, 0.246, 0.16, 0.07, 0.004, [0.52, 0.5, 0.46], 'dull');
    });
  };
  J.stack = function () { return lv(2, function (g, l) { var b = [0.2, 0.09, 0.055], sc = P.SCAN + RP.Scans.id.brick; box(g, 0, 0, 0, 0.95, 1.7, 0.6, b, 'stone', { skip: 'b' }, sc, 0.7); box(g, 0, 1.7, 0, 1.08, 0.12, 0.72, [0.26, 0.25, 0.23], 'stone'); [-0.25, 0.25].forEach(function (x) { S.lathe(g, x, 0, [[0.13, 1.82], [0.11, 2.2], [0.08, 2.2], [0.07, 1.9]], l ? 5 : 10, [0.32, 0.13, 0.07], 'stone'); }); }); };
  J.dish = function () { return lv(2, function (g, l) { S.tube(g, [[0, 0, 0], [0, 0.75, 0]], 0.025, l ? 3 : 6, GALV, 'galv'); var n = l ? 6 : 14, c = Math.cos(0.7), s = Math.sin(0.7), i, j, id = [], b = []; for (j = 0; j < 3; j++) for (i = 0; i <= n; i++) { var a = i / n * TAU, r = j * 0.21, d = r * r * 0.55, x = Math.cos(a) * r, y = Math.sin(a) * r * 1.1, f = function (z) { return [x, 0.95 + y * c + z * s, 0.05 - y * s + z * c]; }, p = f(d), q = f(d - 0.012); id.push(g.v(p[0], p[1], p[2], -x, s, c, [0.42, 0.42, 0.41], 1, x, y, L.paint, 'dull')); b.push(g.v(q[0], q[1], q[2], x, -s, -c, [0.36, 0.36, 0.36], 1, x, y, L.paint, 'dull')); } for (j = 0; j < 2; j++) for (i = 0; i < n; i++) { var k = j * (n + 1) + i; g.q(id[k], id[k + n + 1], id[k + n + 2], id[k + 1]); g.q(b[k + 1], b[k + n + 2], b[k + n + 1], b[k]); } if (!l) S.tube(g, [[0, 0.62, 0.1], [0, 0.92, 0.55], [0, 1.2, 0.42]], 0.013, 4, GALV, 'galv'); }); };
  J.hvac = function () { return lv(2, function (g, l) { var c = [0.2, 0.205, 0.2]; box(g, 0, 0.2, 0, 2.1, 1.1, 1.3, c, 'dull'); box(g, 0, 0, 0, 1.9, 0.2, 1.1, [0.05, 0.05, 0.05], 'dull', { skip: 'b' }); S.lathe(g, 0.5, 0, [[0.42, 1.3], [0.42, 1.4], [0.38, 1.4], [0.001, 1.32]], l ? 7 : 14, [0.06, 0.06, 0.06], 'dull'); if (!l) for (var i = 0; i < 8; i++) flat(g, -0.5, 0.32 + i * 0.11, 0.655, 0.9, 0.05, 0, [0, 0, 1, 1], L.paint, 'dull', [0.04, 0.04, 0.04]); }); };
})();
