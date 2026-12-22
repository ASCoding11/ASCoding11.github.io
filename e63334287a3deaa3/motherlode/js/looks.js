/*
 * Idle Mine Tycoon's looks: outfits, minecart paint, colours for the mine and pets, tried on, bought and put on in the shop
 * panel. See ../../tycoon-looks.js, which fetches this file only for a player who may see them. Looks only: nothing here
 * changes what the mine earns. The ones with a price are the items of ../../shop/catalog/motherlode.js (same id and name); the
 * ones with `earn` are never sold. `draw` is what MLArt.look holds: art.js says what each part may have.
 */
(function () {
  'use strict';
  var A = window.MLArt, M = window.Motherlode; if (!A || !M || !window.TycoonLooks) return;
  var INK = A.INK, TAU = Math.PI * 2;
  function S() { return M.core.S; }
  // a filled, inked shape from a list of points
  function poly(c, pts, fill, lw) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); A.fs(c, fill, lw == null ? 2.5 : lw); }
  function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function gem(c, x, y, r, col) { poly(c, [[x, y - r], [x + r * 0.8, y], [x, y + r], [x - r * 0.8, y]], col, 2); dot(c, x - r * 0.2, y - r * 0.25, r * 0.22, '#fff'); }
  function stripes(c, x, y, w, h, step, col) { c.fillStyle = col; for (var k = -h; k < w; k += step) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + step * 0.5, y + h); c.lineTo(x + k + step * 0.5 + h, y); c.lineTo(x + k + h, y); c.closePath(); c.fill(); } }
  function cape(c, t, col, lining, len, walk) {
    var w = Math.sin(t * (walk ? 11 : 2.4)) * (walk ? 4 : 1.6), back = walk ? 11 : 5;
    c.beginPath(); c.moveTo(6, -40); c.lineTo(-10, -41); c.quadraticCurveTo(-20 - back * 0.5, -26, -19 - back + w, -len); c.quadraticCurveTo(-9, -len + 4 - w, 7, -len + 1); c.closePath(); A.fs(c, col, 3);
    c.strokeStyle = lining; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-17 - back + w, -len - 1.5); c.quadraticCurveTo(-8, -len + 1.5 - w, 5, -len - 1.5); c.stroke();
  }
  function moving(o) { return o.mode === 'walk' || o.mode === 'carry'; }
  function lamp(c, x, y) { A.circ(c, x, y, 4.2); A.fs(c, '#fffbe0', 2.5); c.fillStyle = 'rgba(255,250,200,.35)'; c.beginPath(); c.moveTo(x + 3, y - 3); c.lineTo(x + 21, y - 9); c.lineTo(x + 21, y + 9); c.lineTo(x + 3, y + 3); c.closePath(); c.fill(); }
  // the four legs, or two, of a pet that walks
  function legs(c, xs, y, len, col, t, walk) { xs.forEach(function (x, i) { var s = walk ? Math.sin(t * 13 + i * 2.2) * 4 : 0; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + len); c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); }); }
  function eye(c, x, y, r) { dot(c, x, y, r, INK); dot(c, x + r * 0.35, y - r * 0.4, r * 0.38, '#fff'); }
  function shadow(c, w) { c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(0, 0, w, 4, 0, 0, TAU); c.fill(); }

  var LOOKS = [
    // ---- outfits
    { id: 'ml-worker-cavern-explorer-set', slot: 'worker', name: 'Cavern Explorer Set', desc: 'A wide-brimmed hat, a red scarf and a backpack with a bedroll.', c: ['#a8743a', '#e8433a'],
      draw: { shirt: '#ead29a', pants: '#8a5a32', boots: '#4a2f1a', hat: '#a8743a', pick: '#f0c36a', hand: { shirt: '#b8d08a', hat: '#6f8a3f' },
        behind: function (c, o) { A.rr(c, -25, -41, 15, 25, 5); A.fs(c, '#6f8a3f', 3); A.rr(c, -26, -49, 17, 9, 4.5); A.fs(c, '#e8433a', 2.5); },
        over: function (c) { c.beginPath(); c.moveTo(-10, -40); c.quadraticCurveTo(1, -34, 12, -40); c.lineTo(10, -35); c.lineTo(3, -27); c.lineTo(-7, -35); c.closePath(); A.fs(c, '#e8433a', 2.5); },
        hatFn: function (c, hand) { var k = hand ? '#6f8a3f' : '#a8743a'; c.beginPath(); c.ellipse(1, -62, 25, 6, 0, 0, TAU); A.fs(c, k, 3); c.beginPath(); c.moveTo(-13, -63); c.quadraticCurveTo(-12, -82, -3, -79); c.quadraticCurveTo(1, -76, 6, -79); c.quadraticCurveTo(15, -81, 15, -63); c.closePath(); A.fs(c, k, 3); A.rr(c, -13, -68, 28, 5, 1); A.fs(c, '#4a2f1a', 2); } } },
    { id: 'ml-worker-starry-miner-cloak', slot: 'worker', name: 'Starry Miner Cloak', desc: 'A midnight cloak full of stars, and a moon on the helmet.', c: ['#2b2f8a', '#ffe28a'],
      draw: { shirt: '#5f6bf0', pants: '#23265c', boots: '#161838', hat: '#2b2f8a', pick: '#a9c4ff', hand: { shirt: '#8a6cf0', hat: '#5a43b0' },
        behind: function (c, o, t) { cape(c, t, '#2b2f8a', '#ffe28a', 9, moving(o)); [[-13, -30], [-17, -19], [-8, -15]].forEach(function (p, i) { A.star4(c, p[0], p[1], 2.4 + Math.sin(t * 4 + i * 2) * 1.1, '#ffe28a'); }); },
        over: function (c) { A.circ(c, 1, -37, 3.6); A.fs(c, '#ffe28a', 2); },
        hatFn: function (c, hand, t) { var k = hand ? '#5a43b0' : '#2b2f8a'; A.helmet(c, k, false); dot(c, 9, -69, 4.6, '#ffe28a'); dot(c, 11, -70.4, 3.8, k); A.star4(c, -4, -70, 3 + Math.sin(t * 5), '#fff'); } } },
    { id: 'ml-worker-golden-foreman-suit', slot: 'worker', name: 'Golden Foreman Suit', desc: 'A gold jacket, a silk tie, a red cape and a crowned helmet.', c: ['#ffc93c', '#c0392b'],
      draw: { shirt: '#ffc93c', pants: '#7a1f2b', boots: '#ffc93c', hat: '#ffd21f', pick: '#ffe27a', hand: { shirt: '#ffe08a', hat: '#ff8a1f' },
        behind: function (c, o, t) { cape(c, t, '#d8322f', '#ffe27a', 7, moving(o)); },
        over: function (c) { poly(c, [[-5, -39], [7, -39], [1, -27]], '#fff', 2); poly(c, [[-1, -38], [3, -38], [4, -30], [1, -26], [-2, -30]], '#d8322f', 1.5); },
        hatFn: function (c, hand, t) { A.helmet(c, hand ? '#ff8a1f' : '#ffd21f', false); poly(c, [[-13, -70], [-15, -84], [-7, -77], [1, -88], [9, -77], [17, -84], [15, -70]], '#ffe27a', 2.5); gem(c, 1, -76, 4.5, '#ff4f5e'); A.star4(c, -14, -86, 2.5 + Math.sin(t * 4) * 1.5, '#fff'); } } },
    { id: 'ml-worker-shift-boss', slot: 'worker', name: 'Shift Boss', desc: 'Bright safety vests and white helmets, for someone who cashed in and came back stronger.', c: ['#d6f03c', '#ffffff'],
      earn: { txt: 'Cash in the mine for Stars once.', done: function () { return S().stats.prest > 0; } },
      draw: { shirt: '#d6f03c', pants: '#33415c', boots: '#2a2f3d', hat: '#ffffff', pick: '#ff8a1f', hand: { shirt: '#ff9a3d', hat: '#8fe0ff' },
        over: function (c, o) { c.fillStyle = '#f4f7ff'; c.fillRect(-11.5, -29, 23, 4); c.fillStyle = '#ff8a1f'; c.fillRect(-11.5, -25, 23, 2.5); c.fillRect(-9, -38, 3, 9); c.fillRect(6, -38, 3, 9); },
        hatFn: function (c, hand) { A.helmet(c, hand ? '#8fe0ff' : '#ffffff', false); c.fillStyle = '#ff8a1f'; c.fillRect(-14, -67, 30, 3); lamp(c, 13, -69); } } },
    // ---- minecarts
    { id: 'ml-cart-red-stripe-cart', slot: 'cart', name: 'Red Stripe Cart', desc: 'White wagons with fat red racing stripes.', c: ['#ff3f4f', '#ffffff'],
      draw: { wagon: '#ffffff', rim: '#ff3f4f', boiler: '#ffffff', cab: '#ff3f4f', side: function (c, x, top, w, y) { stripes(c, x, top, w, y - top, 18, '#ff3f4f'); },
        engine: function (c, ex, y) { A.rr(c, ex + 22, y - 25, 20, 6, 3); A.fs(c, '#ff3f4f', 2); } } },
    { id: 'ml-cart-starry-night-cart', slot: 'cart', name: 'Starry Night Cart', desc: 'Midnight blue, with stars that twinkle as it rolls.', c: ['#23265c', '#ffe28a'],
      draw: { wagon: '#23265c', rim: '#6a7bff', boiler: '#3a45b8', cab: '#23265c',
        side: function (c, x, top, w, y, i, t) { c.fillStyle = 'rgba(138,108,240,.45)'; c.beginPath(); c.ellipse(x + w / 2, y - 14, w * 0.5, 7, -0.15, 0, TAU); c.fill(); for (var k = 0; k < 4; k++) A.star4(c, x + 10 + k * (w - 20) / 3, top + 9 + (k * 7 + i * 5) % 12, 2.6 + Math.sin(t * 4 + k * 1.9 + i) * 1.3, k % 2 ? '#fff' : '#ffe28a'); },
        engine: function (c, ex, y) { dot(c, ex + 32, y - 19, 6, '#ffe28a'); dot(c, ex + 34.5, y - 20.5, 5, '#3a45b8'); } } },
    { id: 'ml-cart-golden-treasure-cart', slot: 'cart', name: 'Golden Treasure Cart', desc: 'Solid gold wagons set with rubies, sapphires and emeralds.', c: ['#ffc93c', '#ff4f5e'],
      draw: { wagon: '#ffc93c', rim: '#fff0a8', boiler: '#ffb21f', cab: '#c0263a',
        side: function (c, x, top, w, y, i, t) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + 6, top + 5, w - 12, 3); var g = ['#ff4f5e', '#3f8bff', '#22c55e']; for (var k = 0; k < 3; k++) gem(c, x + w * (k + 1) / 4, y - 17, 5.4, g[(k + i) % 3]); var sx = (t * 40 + i * 30) % (w + 60) - 30; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x + sx, top); c.lineTo(x + sx + 8, top); c.lineTo(x + sx - 4, y); c.lineTo(x + sx - 12, y); c.closePath(); c.fill(); },
        engine: function (c, ex, y, t) { poly(c, [[ex + 1, y - 48], [ex + 3, y - 57], [ex + 8, y - 52], [ex + 12, y - 60], [ex + 16, y - 52], [ex + 21, y - 57], [ex + 23, y - 48]], '#ffe27a', 2); gem(c, ex + 32, y - 19, 5, '#8fe0ff'); } } },
    { id: 'ml-cart-old-timer-cart', slot: 'cart', name: 'Old-Timer Cart', desc: 'Planks, iron bands and a lantern that never goes out.', c: ['#b9743a', '#ffe28a'],
      earn: { txt: 'Open Frostfang Peak.', done: function () { return S().mines[2].open || S().stats.prest > 2; } },
      draw: { wagon: '#b9743a', rim: '#5a3a24', boiler: '#6b7280', cab: '#8a5230',
        side: function (c, x, top, w, y) { c.strokeStyle = 'rgba(74,42,20,.75)'; c.lineWidth = 2; for (var k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x, top + k * 7); c.lineTo(x + w, top + k * 7); c.stroke(); } c.fillStyle = '#4b5563'; [0.22, 0.78].forEach(function (f) { c.fillRect(x + w * f - 3, top, 6, y - top); dot(c, x + w * f, top + 8, 1.5, '#d9e4f2'); dot(c, x + w * f, y - 14, 1.5, '#d9e4f2'); }); },
        engine: function (c, ex, y, t) { var f = 0.35 + 0.12 * Math.sin(t * 9); dot(c, ex + 47, y - 26, 13, 'rgba(255,226,138,' + f.toFixed(2) + ')'); A.rr(c, ex + 43, y - 32, 9, 12, 2); A.fs(c, '#ffe28a', 2.5); } } },
    // ---- the mine: headframe, lift, warehouse and the beams in every shaft
    { id: 'ml-theme-candy-quarry', slot: 'theme', name: 'Candy Quarry', desc: 'Candy cane beams, a lollipop wheel and icing on the roof.', c: ['#ff8ac4', '#8ff0d0'],
      draw: { steel: '#ff8ac4', wheel: '#fff4fb', cage: '#ff8ac4', roof: '#ff8ac4', wall: '#fff4fb', door: '#8ff0d0', beam: '#ffffff',
        head: function (c, cx, top, t) { c.save(); c.translate(cx, top + 14); c.rotate(t * 0.6); c.strokeStyle = '#ff5fae'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (var a = 0; a < 13; a += 0.4) { var r = 1.6 * a, x = Math.cos(a) * r, y = Math.sin(a) * r; if (a) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); c.restore(); },
        house: function (c, x, y, w, h) { c.beginPath(); c.moveTo(x - 14, y - h + 4); c.lineTo(x + w / 2, y - h - 46); c.lineTo(x + w + 14, y - h + 4); var n = 7, s = (w + 28) / n; for (var i = 0; i < n; i++) { var ex = x + w + 14 - s * i; c.quadraticCurveTo(ex, y - h + (i % 2 ? 20 : 13), ex - s / 2, y - h + (i % 2 ? 20 : 13)); c.quadraticCurveTo(ex - s, y - h + (i % 2 ? 20 : 13), ex - s, y - h + 2); } c.closePath(); A.fs(c, '#ffb8dc', 3.5); ['#ffe14a', '#8ff0d0', '#b89bff', '#fff'].forEach(function (k, i) { dot(c, x + w * (0.2 + i * 0.2), y - h - 6 - (i % 2) * 12, 3.4, k); }); A.circ(c, x + w / 2, y - h - 46, 8); A.fs(c, '#ff4f5e', 3); },
        post: function (c, bx, y0) { c.save(); c.beginPath(); c.rect(bx + 1.5, y0 + 25.5, 9, 117); c.clip(); stripes(c, bx, y0 + 24, 12, 120, 22, '#ff5f7e'); c.fillStyle = '#ff5f7e'; for (var k = -1; k < 8; k++) { c.beginPath(); c.moveTo(bx, y0 + 40 + k * 18); c.lineTo(bx + 12, y0 + 30 + k * 18); c.lineTo(bx + 12, y0 + 38 + k * 18); c.lineTo(bx, y0 + 48 + k * 18); c.closePath(); c.fill(); } c.restore(); } } },
    { id: 'ml-theme-dragon-forge', slot: 'theme', name: 'Dragon Forge', desc: 'Black iron, molten cracks and a fire burning on the warehouse roof.', c: ['#3a2230', '#ff7a2f'],
      draw: { steel: '#4a3444', wheel: '#ff7a2f', cage: '#ff5a2f', roof: '#7a1f2b', wall: '#4a3444', door: '#ff8a2f', beam: '#4a3444',
        house: function (c, x, y, w, h, t) { c.strokeStyle = 'rgba(255,' + Math.round(130 + 40 * Math.sin(t * 2.5)) + ',47,.95)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 8, y - 8); c.lineTo(x + 16, y - 26); c.lineTo(x + 9, y - 40); c.lineTo(x + 17, y - 58); c.moveTo(x + w - 8, y - 14); c.lineTo(x + w - 18, y - 32); c.lineTo(x + w - 10, y - 50); c.stroke(); [-1, 1].forEach(function (d) { var hx = x + w / 2 + d * (w / 2 + 8); c.beginPath(); c.moveTo(hx, y - h + 4); c.quadraticCurveTo(hx + d * 16, y - h - 6, hx + d * 9, y - h - 28); c.quadraticCurveTo(hx + d * 2, y - h - 12, hx - d * 10, y - h - 6); c.closePath(); A.fs(c, '#f3dcb8', 3); });
          for (var k = 0; k < 3; k++) { var top = y - h - 40 + Math.abs(k - 1) * 9, fl = 26 + Math.sin(t * 9 + k * 2.1) * 6 - Math.abs(k - 1) * 8, fx = x + w / 2 + (k - 1) * 13; c.beginPath(); c.moveTo(fx - 9, top); c.quadraticCurveTo(fx - 10, top - fl * 0.6, fx + Math.sin(t * 7 + k) * 3, top - fl); c.quadraticCurveTo(fx + 10, top - fl * 0.6, fx + 9, top); c.closePath(); A.fs(c, '#ff5a2f', 2.5); dot(c, fx, top - 6, 4.6, '#ffe14a'); } },
        post: function (c, bx, y0, t) { c.strokeStyle = 'rgba(255,' + Math.round(120 + 40 * Math.sin(t * 2.5 + y0)) + ',47,.95)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx + 4, y0 + 66); c.lineTo(bx + 8, y0 + 82); c.lineTo(bx + 4, y0 + 96); c.lineTo(bx + 8, y0 + 114); c.lineTo(bx + 5, y0 + 134); c.stroke(); } } },
    { id: 'ml-theme-royal-works', slot: 'theme', name: 'Royal Works', desc: 'Purple and gold from the wheel to the deepest beam.', c: ['#6b3fd6', '#ffc93c'],
      earn: { txt: 'Build 3 floors of the Golden Headframe.', done: function () { return S().tower >= 3; } },
      draw: { steel: '#ffc93c', wheel: '#8b5cf6', cage: '#ffc93c', roof: '#6b3fd6', wall: '#fff6d6', door: '#8b5cf6', beam: '#8b5cf6',
        head: function (c, cx, top, t) { gem(c, cx, top + 14, 10, '#ff4f8b'); },
        house: function (c, x, y, w, h, t) { c.strokeStyle = '#ffc93c'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 8, y - h - 1); c.lineTo(x + w / 2, y - h - 40); c.lineTo(x + w + 8, y - h - 1); c.stroke(); poly(c, [[x + w / 2 - 16, y - h - 44], [x + w / 2 - 18, y - h - 62], [x + w / 2 - 8, y - h - 53], [x + w / 2, y - h - 68], [x + w / 2 + 8, y - h - 53], [x + w / 2 + 18, y - h - 62], [x + w / 2 + 16, y - h - 44]], '#ffc93c', 3); },
        post: function (c, bx, y0) { c.fillStyle = '#ffc93c'; c.fillRect(bx + 1.5, y0 + 72, 9, 5); c.fillRect(bx + 1.5, y0 + 126, 9, 5); gem(c, bx + 6, y0 + 100, 5, '#ffe27a'); } } },
    // ---- pets
    { id: 'ml-pet-cave-mole', slot: 'pet', name: 'Cave Mole', desc: 'Big paws, no eyesight and its own tiny hard hat.', c: ['#7a5a48', '#ff9ab0'],
      draw: function (c, t, walk) { shadow(c, 20); legs(c, [-9, 9], -8, 5, '#ff9ab0', t, walk); c.beginPath(); c.ellipse(0, -15, 20, 13 + Math.sin(t * 4) * 0.6, 0, 0, TAU); A.fs(c, '#7a5a48', 3); c.fillStyle = '#a88470'; c.beginPath(); c.ellipse(2, -9, 12, 5.5, 0, 0, TAU); c.fill(); A.circ(c, 20, -15, 4.5); A.fs(c, '#ff9ab0', 2.5); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(9, -18); c.lineTo(13, -18); c.stroke(); c.beginPath(); c.arc(5, -24, 9, Math.PI, 0); c.closePath(); A.fs(c, '#ffd21f', 2.5); A.rr(c, -6, -26, 22, 4, 2); A.fs(c, '#ffb21f', 2); dot(c, 13, -30, 2.6, '#fffbe0'); } },
    { id: 'ml-pet-crystal-fox', slot: 'pet', name: 'Crystal Fox', desc: 'Cut from one clear blue crystal, tail and all.', c: ['#6fd8ff', '#ffffff'],
      draw: function (c, t, walk) { shadow(c, 20); legs(c, [-10, -4, 7, 12], -11, 9, '#4fb4f0', t, walk); c.save(); c.translate(-14, -18); c.rotate(Math.sin(t * 5) * 0.16); poly(c, [[2, 5], [-12, 2], [-25, -12], [-17, -20], [-3, -9]], '#6fd8ff'); poly(c, [[-25, -12], [-17, -20], [-15, -11]], '#ffffff', 1.5); c.restore(); poly(c, [[-16, -14], [-11, -25], [10, -25], [15, -14], [9, -8], [-11, -8]], '#6fd8ff', 3); poly(c, [[-9, -23], [2, -23], [-3, -13]], '#c8f2ff', 0); poly(c, [[5, -24], [3, -35], [6, -46], [13, -37], [20, -45], [23, -33], [32, -26], [20, -20], [9, -19]], '#8fe6ff', 3); poly(c, [[32, -26], [20, -20], [18, -26]], '#ffffff', 1.5); eye(c, 18, -30, 2.4); A.star4(c, -6 + Math.sin(t) * 12, -27, 3 + Math.sin(t * 5) * 1.5, '#fff'); } },
    { id: 'ml-pet-gem-dragonling', slot: 'pet', name: 'Gem Dragonling', desc: 'It flies beside you, all emerald scales and ruby spikes.', c: ['#22c58a', '#ff4f8b'],
      draw: function (c, t, walk) {
        shadow(c, 16); var y = -34 + Math.sin(t * 3) * 5, f = Math.sin(t * 10);
        c.translate(0, y); c.lineCap = 'round';
        c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(-8, 4); c.quadraticCurveTo(-24, 12, -30, 0 + f * 2); c.stroke(); c.strokeStyle = '#22c58a'; c.lineWidth = 5; c.stroke(); gem(c, -31, -2 + f * 2, 6, '#ff4f8b');
        poly(c, [[-2, -8], [-20, -26 - f * 10], [-26, -10 - f * 8], [-17, -8 - f * 4], [-14, 0], [-6, 0]], '#8b5cf6', 3);
        c.beginPath(); c.ellipse(0, 2, 15, 12, 0, 0, TAU); A.fs(c, '#22c58a', 3); c.fillStyle = '#c8ffe4'; c.beginPath(); c.ellipse(4, 6, 8, 7, 0, 0, TAU); c.fill();
        [[-9, -9], [-1, -12]].forEach(function (p) { gem(c, p[0], p[1], 4.5, '#ff4f8b'); });
        A.circ(c, 16, -14, 11.5); A.fs(c, '#22c58a', 3); A.rr(c, 20, -14, 13, 9, 4); A.fs(c, '#4fe0a8', 2.5); poly(c, [[9, -23], [6, -34], [15, -25]], '#ffe27a', 2); poly(c, [[16, -25], [17, -36], [22, -23]], '#ffe27a', 2); eye(c, 18, -17, 3); dot(c, 30, -11, 1.2, INK);
        if (Math.sin(t * 0.9) > 0.86) { c.beginPath(); c.moveTo(34, -10); c.quadraticCurveTo(46, -17, 54, -9 + f * 2); c.quadraticCurveTo(45, -3, 34, -7); c.closePath(); A.fs(c, '#ff8a2f', 2); dot(c, 41, -9, 2.6, '#ffe14a'); } } },
    { id: 'ml-pet-tiny-bat', slot: 'pet', name: 'Tiny Bat', desc: 'It likes the dark at the bottom of a finished mine.', c: ['#7a5fd0', '#ffb8dc'],
      earn: { txt: 'Build every shaft of Sunny Hollow.', done: function () { return S().mines[0].shafts.length >= 10 || S().stats.prest > 0; } },
      draw: function (c, t) {
        shadow(c, 13); var y = -38 + Math.sin(t * 4) * 6, f = Math.sin(t * 16); c.translate(0, y);
        [-1, 1].forEach(function (d) { poly(c, [[d * 6, -4], [d * 18, -16 - f * 9], [d * 32, -8 - f * 12], [d * 27, 2 - f * 5], [d * 20, -1], [d * 15, 6], [d * 6, 5]], '#5a43b0', 3); });
        A.circ(c, 0, 0, 12); A.fs(c, '#7a5fd0', 3); poly(c, [[-10, -7], [-12, -21], [-2, -12]], '#7a5fd0', 2.5); poly(c, [[10, -7], [12, -21], [2, -12]], '#7a5fd0', 2.5); eye(c, -4, -2, 2.8); eye(c, 5, -2, 2.8); dot(c, 0.5, 2.4, 1.6, '#ffb8dc'); poly(c, [[-3, 5], [-1, 5], [-2, 9]], '#fff', 1); poly(c, [[2, 5], [4, 5], [3, 9]], '#fff', 1); } }
  ];
  TycoonLooks.register({
    game: 'motherlode', slots: [['worker', 'Outfits', 'shirt'], ['cart', 'Minecarts', 'car'], ['theme', 'Mine colours', 'house'], ['pet', 'Pets', 'paw']], looks: LOOKS,
    clear: ['#money,#topR>*,#goal,#ads>*,#dock>*,#panel,#modal', '#boosts>*'],   // what the "Trying on" bar keeps off (tycoon-looks.js place)
    apply: function (w) { ['worker', 'cart', 'theme', 'pet'].forEach(function (k) { A.look[k] = w[k] ? w[k].draw : null; }); }
  });
  if (window.BackRoomLang) BackRoomLang.add({
    'Outfits': 'Ropa', 'Minecarts': 'Vagonetas', 'Mine colours': 'Colores de la mina', 'Pets': 'Mascotas',
    'Cavern Explorer Set': 'Explorador de cavernas', 'A wide-brimmed hat, a red scarf and a backpack with a bedroll.': 'Un sombrero de ala ancha, un pañuelo rojo y una mochila con saco de dormir.',
    'Starry Miner Cloak': 'Capa minera estrellada', 'A midnight cloak full of stars, and a moon on the helmet.': 'Una capa de medianoche llena de estrellas y una luna en el casco.',
    'Golden Foreman Suit': 'Traje dorado de capataz', 'A gold jacket, a silk tie, a red cape and a crowned helmet.': 'Una chaqueta dorada, corbata de seda, capa roja y casco con corona.',
    'Shift Boss': 'Jefe de turno', 'Bright safety vests and white helmets, for someone who cashed in and came back stronger.': 'Chalecos reflectantes y cascos blancos, para quien canjeó la mina y volvió más fuerte.', 'Cash in the mine for Stars once.': 'Canjea la mina por Estrellas una vez.',
    'Red Stripe Cart': 'Vagoneta de rayas rojas', 'White wagons with fat red racing stripes.': 'Vagones blancos con rayas rojas de carreras.',
    'Starry Night Cart': 'Vagoneta noche estrellada', 'Midnight blue, with stars that twinkle as it rolls.': 'Azul medianoche, con estrellas que titilan mientras rueda.',
    'Golden Treasure Cart': 'Vagoneta del tesoro', 'Solid gold wagons set with rubies, sapphires and emeralds.': 'Vagones de oro macizo con rubíes, zafiros y esmeraldas.',
    'Old-Timer Cart': 'Vagoneta de antaño', 'Planks, iron bands and a lantern that never goes out.': 'Tablones, bandas de hierro y un farol que nunca se apaga.', 'Open Frostfang Peak.': 'Abre el Pico Colmillo Helado.',
    'Candy Quarry': 'Cantera de caramelo', 'Candy cane beams, a lollipop wheel and icing on the roof.': 'Vigas de bastón de caramelo, una rueda de piruleta y glaseado en el techo.',
    'Dragon Forge': 'Forja del dragón', 'Black iron, molten cracks and a fire burning on the warehouse roof.': 'Hierro negro, grietas de lava y un fuego en el techo del almacén.',
    'Royal Works': 'Mina real', 'Purple and gold from the wheel to the deepest beam.': 'Morado y dorado desde la rueda hasta la viga más profunda.', 'Build 3 floors of the Golden Headframe.': 'Construye 3 pisos de la Torre Dorada.',
    'Cave Mole': 'Topo de cueva', 'Big paws, no eyesight and its own tiny hard hat.': 'Patas grandes, vista nula y su propio casquito.',
    'Crystal Fox': 'Zorro de cristal', 'Cut from one clear blue crystal, tail and all.': 'Tallado en un solo cristal azul, cola incluida.',
    'Gem Dragonling': 'Dragoncito de gemas', 'It flies beside you, all emerald scales and ruby spikes.': 'Vuela a tu lado, con escamas de esmeralda y púas de rubí.',
    'Tiny Bat': 'Murciélago diminuto', 'It likes the dark at the bottom of a finished mine.': 'Le gusta la oscuridad del fondo de una mina terminada.', 'Build every shaft of Sunny Hollow.': 'Construye todos los pozos de Hondonada Soleada.'
  });
})();
