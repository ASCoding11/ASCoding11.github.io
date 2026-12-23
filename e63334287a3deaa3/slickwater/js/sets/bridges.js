/*
 * Where the four bridges are shut (RP.Bridges is somebody else's; this is RP.Shut): City Patrol's line in the middle of the East River.
 * This is the end of the game, so nothing here gives way: behind the fence stands a wall of air that goes from the water to over the towers.
 *   'shut0' to 'shut3'     the lines, at RP.Roads.cuts: +z is the way across, and the fence stands on the cut itself
 *   'shut0up' to 'shut3up' the board at the Manhattan end that tells you before you drive up
 * Two patrol cars nose to nose with two officers, as real ones: they are put there when you come within 260 m and taken away when you leave.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, PI = Math.PI, X = RP.Shut = { list: [] };
  var AMBER = [1.0, 0.50, 0.05], OR = Y.rgb('#e0671c'), GALV = mk.GALV, BLACK = mk.BLACK, DARK = mk.DARK;

  // ------------------------------------------------------------------ light boards: letters of 5 by 7 lamps
  var ABC = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', G: '01110100011000010111100011000101111', I: '01110001000010000100001000010001110', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', H: '10001100011000111111100011000110001' };
  function letters(g, rows, cy, z, p, fine) {
    rows.forEach(function (t, r) {
      var w = t.length * 6 - 1, x0 = -w / 2 * p, y0 = cy + (rows.length * 9 - 2) / 2 * p - r * 9 * p; for (var c = 0; c < t.length; c++) { var m = ABC[t[c]]; if (!m) continue; for (var y = 0; y < 7; y++) for (var x = 0; x < 5; x++) {
        if (m[y * 5 + x] !== '1') continue; var n = 1; if (!fine) while (x + n < 5 && m[y * 5 + x + n] === '1') n++; var u = x0 + (c * 6 + x + n / 2) * p, v = y0 - (y + 0.5) * p, h = fine ? p * 0.36 : p * 0.42, q = fine ? h : n * p / 2 - p * 0.08; S.panel(g, [u - q, v - h, z], [u + q, v - h, z], [u + q, v + h, z], [u - q, v + h, z], AMBER, 'screen'); if (!fine) x += n - 1; } }
    });
  }
  function board(rows) {
    return [0, 1, 2].map(function (l) { return function (g) {
      box(g, 0, 2.62, 0, 3.3, 1.75, 0.16, BLACK, 'dull'); if (l < 2) { box(g, 0, 3.52, 0.02, 3.36, 0.06, 0.24, OR); box(g, 0, 1.72, 0.02, 3.36, 0.06, 0.24, OR); [-1, 1].forEach(function (s) { box(g, s * 1.66, 2.62, 0.02, 0.05, 1.8, 0.24, OR); }); }
      letters(g, rows, 2.62, 0.085, rows.reduce(function (a, t) { return Math.max(a, t.length); }, 0) > 8 ? 0.049 : 0.068, l === 0);
      box(g, 0, 1.2, -0.1, 0.16, 1.2, 0.16, OR); box(g, 0, 0.62, -0.1, 1.5, 0.16, 2.1, OR); box(g, 0, 0.92, -0.55, 1.0, 0.5, 0.8, OR); box(g, 0, 3.62, -0.2, 1.7, 0.05, 0.9, [0.02, 0.03, 0.07], 'gloss');   // the mast, the trailer, its batteries, the solar panel
      if (l < 2) { box(g, 0, 0.55, 1.35, 0.08, 0.08, 1.1, OR); [-0.84, 0.84].forEach(function (x) { bar(g, [x - 0.1, 0.33, -0.1], [x + 0.1, 0.33, -0.1], 0.33, l ? 8 : 16, mk.RUBBER, 'dull'); [0.8, -1.0].forEach(function (z) { bar(g, [x * 0.8, 0.02, z], [x * 0.8, 0.6, z], 0.03, 4, GALV, 'galv'); }); }); }
    }; });
  }
  var BOX = { hx: 1.0, hz: 1.05, h: 1.2, mat: 'metal', cover: true, under: true };
  mk.def('vmsclosed', board(['BRIDGE', 'CLOSED']), [20, 70, 420], { rad: 2.6, cy: 2, cast: 1 }, BOX);
  mk.def('vmsback', board(['TURN', 'BACK']), [20, 70, 420], { rad: 2.6, cy: 2, cast: 1 }, BOX);
  mk.def('vmstunnel', board(['TUNNEL', 'CLOSED']), [20, 70, 420], { rad: 2.6, cy: 2, cast: 1 }, BOX);
  mk.def('vmsahead', board(['BRIDGE', 'CLOSED', 'TURN BACK']), [20, 70, 420], { rad: 2.6, cy: 2, cast: 1 }, BOX);

  // the fence that ends it: 3.6 m of steel bars in 2.4 m panels, points bent towards you
  function bars(n, r) { return function (g) { var W = 2.4, i; box(g, 0, 1.8, 0, 0.12, 3.6, 0.12, DARK, 'paint'); [0.25, 1.9, 3.0].forEach(function (y) { box(g, W / 2, y, 0, W, 0.07, 0.06, DARK, 'paint'); }); for (i = 1; i < n; i++) { var x = i * W / n; box(g, x, 1.65, 0, r, 3.1, r, DARK, 'paint'); if (n > 6) bar(g, [x, 3.2, 0], [x, 3.75, 0.34], r * 0.5, 3, DARK, 'paint'); } box(g, 0, 0.05, 0, 0.34, 0.1, 0.34, mk.GALV, 'galv'); }; }
  mk.def('endbars', [bars(16, 0.035), bars(12, 0.045), bars(6, 0.07)], [24, 70, 420], { rad: 2.6, cy: 1.8, cast: 1 });
  // and what keeps you from swinging round its end over the water: a fan of spikes on the parapet
  function fan(n, r) { return function (g) { for (var i = 0; i <= n; i++) { var a = -1.35 + 2.7 * i / n; bar(g, [0, 1.1, 0], [Math.cos(a) * 2.3, 1.1 + Math.sin(a) * 2.6, 0], r, 3, DARK, 'paint'); } [1.0, 1.75].forEach(function (q) { var P = []; for (var j = 0; j <= 8; j++) { var a = -1.35 + 2.7 * j / 8; P.push([Math.cos(a) * q, 1.1 + Math.sin(a) * q * 1.13, 0]); } S.tube(g, P, r, 3, DARK, 'paint'); }); }; }
  mk.def('endfan', [fan(18, 0.022), fan(12, 0.035)], [40, 420], { rad: 2.8, cy: 1.1, cast: 0 });

  function pic(n, w, h, bg, ink, lines) { Y.pic(n, w, h, function (c) { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; lines.forEach(function (l) { c.font = '900 ' + l[2] + 'px Arial, sans-serif'; c.fillText(l[0], w / 2, l[1] * h, w - 44); }); }); }
  pic('shutspan', 420, 260, '#8f1c1a', '#f0eee6', [['BRIDGE CLOSED', 0.22, 58], ['SPAN INSPECTION', 0.47, 40], ['No cars, bikes or walkers', 0.68, 27], ['past this fence · City Patrol', 0.82, 27]]);
  pic('shutwalk', 260, 200, '#8f1c1a', '#f0eee6', [['WALKWAY', 0.27, 42], ['CLOSED', 0.52, 48], ['Please turn round', 0.78, 24]]);

  // ------------------------------------------------------------------ one line across
  function line(c, i) {
    var name = 'shut' + i, slope = 0, hw = c.hw, walk = i === 0 ? 5.2 : 0, q = {};
    RP.Roads.at(c.e, c.s + 10, 0, q); slope = (q.y - c.y) / 10;
    X.list.push(RP.Sets.define(name, {
      x: c.x, z: c.z, y: c.y, yaw: c.yaw, r: 34, area: [[-hw, -30], [hw, -30], [hw, 34], [-hw, 34]],
      spots: { view: [walk ? 5 : 0, -26, 0], line: [4.5, -14.5, 0], walk: [0, -5, 0, walk] },
      build: function (L) {
        var y0 = L.y, at = function (z) { L.y = y0 + z * slope; }, w = 2 * hw - 0.6, n, k, x, z;
        // the fence, right across and out over both parapets
        at(0); n = Math.ceil(w / 2.4); for (k = 0; k < n; k++) L.add('endbars', w / 2 - k * w / n, 0, PI, { s: 1, solid: false }); L.add('endbars', -w / 2 + 0.06, 0, PI, { s: 0.05, sy: 1, solid: false });
        L.add('endfan', hw - 0.1, 0, 0, { solid: false }); L.add('endfan', -hw + 0.1, 0, PI, { solid: false });
        L.solid({ x: 0, z: 0, hx: hw, hz: 0.12, y0: -2, y1: 3.7, mat: 'metal', see: true });
        L.solid({ x: 0, z: 0.5, hx: hw + 22, hz: 0.6, y0: -c.y - 4, y1: 110, mat: 'metal', see: true, thru: true });   // (the wall of air: no cable, no helicopter's rope and no jump leads past it)
        L.sign('shutspan', hw * 0.62, 1.05, -0.06, 2.3, 0, PI); L.sign('shutspan', -hw * 0.62, 1.05, -0.06, 2.3, 0, PI); if (hw > 15) L.sign('shutspan', 0, 1.05, -0.06, 2.3, 0, PI);
        // concrete across every lane, twice, the second row a little back
        [-10.5, -1.2].forEach(function (z, r) { at(z); n = Math.floor((2 * hw - 0.7) / 3.02); for (k = 0; k < n; k++) L.add('jersey', (k - (n - 1) / 2) * (2 * hw - 0.7) / n, z + (r ? 0 : (L.rnd() - 0.5) * 0.12), (r ? 0 : L.rnd() - 0.5) * 0.03, { s: 1 }); });
        at(-13.2); L.add('vmsclosed', hw - 2.6, -13.2, PI + 0.16); L.add('vmsback', -hw + 2.6, -13.2, PI - 0.16);
        // barrels lead in from both sides, cones in the middle
        for (k = 0; k < 6; k++) { z = -36 + k * 3.8; at(z); x = hw - 1.0 - k * 0.32; L.add('barrel', x, z, k); L.add('barrel', -x, z, k * 2); } at(-12); for (k = -2; k <= 2; k++) L.add('coney', k * 1.35, -12 + Math.abs(k) * 0.25, k);
        // the inspection on the far side of the fence: a truck, light, pipes and boards
        at(13); L.car('towtruck', hw * 0.42, 14, PI + 0.06, '#d8d4c8'); L.car('pickup', -hw * 0.45, 11, 0.12, '#c9782a'); at(6); L.add('lighttower', hw - 2.6, 5.4, 2.7); L.add('lighttower', -hw + 2.6, 6.2, -2.6); L.add('genset', hw - 5.6, 6.4, 0.2, { tint: '#c9b23c' }); L.add('pipes', -hw + 6.4, 6.0, 0.1); for (k = 0; k < 4; k++) L.add('barrel', -4 + k * 2.6, 22, k);
        [-1, 1].forEach(function (m) { L.lamp(m * (hw - 2.6), 5.6, PI, 9, 7, 24, 1.5); }); at(-8); for (k = -1; k < 2; k += 2) for (z = -20; z > -30; z -= 1) L.paint('oil', k * hw * 0.5 + L.rnd() * 3 - 1.5, z, 0.5, 0.7, L.rnd() * 3, { p: 0.2 });
        // over the traffic, on the Brooklyn Bridge's boards: a fence of its own
        if (walk) { L.y = y0 + walk; L.add('endbars', 2.3, 0, PI, { s: 0.96, solid: false }); L.add('endbars', 0, 0, PI, { s: 0.96, solid: false }); L.add('endfan', 2.25, 0, 0, { solid: false }); L.add('endfan', -2.25, 0, PI, { solid: false }); L.solid({ x: 0, z: 0, hx: 2.4, hz: 0.12, y0: -0.4, y1: 3.7, mat: 'metal', see: true }); L.sign('shutwalk', 0, 2.05, -0.06, 1.5, 0, PI); at(-2); L.y += walk; [[-0.95, -2.2, PI + 0.1], [1.05, -2.4, PI - 0.08]].forEach(function (b) { L.add('barricade', b[0], b[1], b[2], { s: 0.8, brk: false }); L.sign('edgeclosed', b[0] + Math.sin(b[2]) * 0.03, 1.31, b[1] + Math.cos(b[2]) * 0.03, 1.5, 0, b[2], { wear: 0.1 }); }); }
        L.y = y0;
      },
      start: function (o) { leave(o); }, step: function (o, dt) { crew(o, dt); }
    }));
    // ---- at the Manhattan end: said before you drive up
    var p = {}, s = 34; RP.Roads.at(c.e, s, 0, p); X.list.push(RP.Sets.define(name + 'up', {
      x: p.x, z: p.z, y: p.y, yaw: p.yaw, r: 20, area: [[-hw, -10], [hw, -10], [hw, 10], [-hw, 10]], spots: { view: [0, -24, 0] },
      build: function (L) { L.add('vmsahead', -hw + 2.5, 0, PI - 0.2); L.add('vmsahead', hw - 2.5, 0, PI + 0.2); for (var k = 0; k < 3; k++) { L.add('barrel', -hw + 1 + k * 1.3, -3.4 + k * 0.3, k); L.add('barrel', hw - 1 - k * 1.3, -3.4 + k * 0.3, k); } }
    }));
  }

  // ------------------------------------------------------------------ the patrol on it
  function leave(o) { (o.men || []).forEach(function (m) { if (m && !m.gone) RP.Peds.remove(m); }); (o.cars || []).forEach(function (v) { if (!v.driver && RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); }); o.men = null; o.cars = null; }
  var MEN = [[1.1, -8.3, PI - 0.3, 'patrol1'], [-5.9, -8.0, PI + 0.4, 'patrolf']];
  function officer(o, a) { var p = RP.Sets.place(o, a); p.y = o.y; var m = RP.Peds && RP.Peds.add(p, { body: a[3], keep: true, mood: 'stand' }); if (m) { m.yaw = p.yaw; m.fy = o.y; } return m; }
  function crew(o) {
    var f = RP.G.player; if (!f || --o.tick > 0) return; o.tick = 20; var d = Math.hypot(f.pos.x - o.x, f.pos.z - o.z); if (o.cars) { if (d > 300) leave(o); else MEN.forEach(function (a, i) { var m = o.men[i]; if (m && !m.gone && m.h && m.h.body !== a[3] && m.state === 'act') { RP.Peds.remove(m); o.men[i] = officer(o, a); } }); return; }   // (whoever came before the uniform was loaded wears somebody's street clothes: send the next) if (d > 260 || !RP.Vehicles.type('patrol')) return;
    o.cars = []; o.men = []; [[2.85, -PI / 2 - 0.05], [-2.85, PI / 2 + 0.06]].forEach(function (a) { var p = RP.Sets.place(o, [a[0], -6.4, a[1]]), v = RP.Vehicles.spawn('patrol', p.x, p.z, p.yaw, null, o.y + 0.3); if (!v) return; v.keep = true; v.locked = true; v.beacon = true; o.cars.push(v); });
    o.men = MEN.map(function (a) { return officer(o, a); });
  }
  RP.sys.add('shut', { order: 12.4, init: function () { X.list.length = 0; (RP.Roads.cuts || []).forEach(line); X.list.forEach(function (o) { o.tick = 0; }); } });   // (after the streets, before the sets are built)
})();
