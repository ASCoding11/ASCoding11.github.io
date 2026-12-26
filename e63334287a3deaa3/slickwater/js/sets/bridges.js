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
  pic('shutwalk', 260, 200, '#8f1c1a', '#f0eee6', [['WALKWAY', 0.27, 42], ['CLOSED', 0.52, 48], ['Please turn around', 0.78, 24]]);

  // ------------------------------------------------------------------ one line across: every roadway, upper road and walk of the bridge has its own fence (RP.Bridges.AT: which there are), the first of them has the patrol
  function line(c, i) {
    var name = 'shut' + i, hw = c.hw, q = {}, B = RP.Bridges, st = (RP.Roads.decks.filter(function (d) { return RP.Roads.E[d.e] === c.e; })[0] || {}).style, A = B && B.AT && B.AT[st];
    RP.Roads.at(c.e, c.s + 10, 0, q); var slope = (q.y - c.y) / 10, ways = (A ? A.ways : [[0.3 - hw, hw - 0.3, 'low']]).map(function (w) { return { x: -(w[0] + w[1]) / 2, w: w[1] - w[0], y: w[2] === 'up' ? B.lift(st, c.s) : 0, walk: !!w[3] }; });   // (x: to the left of the way across, as everywhere in a set)
    var M = ways[0], N = ways[1] && !ways[1].walk && !ways[1].y ? ways[1] : M, W = ways.filter(function (w) { return w.walk; })[0];
    X.list.push(RP.Sets.define(name, {
      x: c.x, z: c.z, y: c.y, yaw: c.yaw, r: 34, area: [[-hw, -30], [hw, -30], [hw, 34], [-hw, 34]], slope: slope, main: M, next: N,
      spots: { view: [M.x, -26, 0], line: [M.x - 1.5, -14.5, 0], walk: W ? [W.x, -5, 0, W.y] : [M.x, -5, 0] },
      build: function (L) {
        var y0 = L.y, up = 0, at = function (z) { L.y = y0 + up + z * slope; };
        ways.forEach(function (w) {
          var n = Math.ceil(w.w / 2.4), k, z, x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, big = w.w > 9; up = w.y; at(0);
          // the fence from side to side, as high as a man cannot reach
          for (k = 0; k < n; k++) L.add('endbars', n > 1 ? x1 - k * (w.w - 2.4) / (n - 1) : x1, 0, PI, { s: n > 1 ? 1 : w.w / 2.4, solid: false }); L.add('endbars', x0 + 0.06, 0, PI, { s: 0.05, sy: 1, solid: false }); L.solid({ x: w.x, z: 0, hx: w.w / 2 + 0.2, hz: 0.12, y0: -0.6, y1: 3.7, mat: 'metal', see: true });
          if (w.walk) { L.sign('shutwalk', w.x, 2.05, -0.06, Math.min(1.5, w.w * 0.7), 0, PI); at(-2.3); (w.w > 3.4 ? [[-1, -2.2, PI + 0.1], [1, -2.4, PI - 0.08]] : [[0, -2.3, PI + 0.06]]).forEach(function (b) { L.add('barricade', w.x + b[0], b[1], b[2], { s: 0.8, brk: false }); L.sign('edgeclosed', w.x + b[0] + Math.sin(b[2]) * 0.03, 1.31, b[1] + Math.cos(b[2]) * 0.03, 1.5, 0, b[2], { wear: 0.1 }); }); return; }
          (big ? [-0.27, 0.27] : [0]).forEach(function (f) { L.sign('shutspan', w.x + f * w.w, 1.05, -0.06, 2.3, 0, PI); });
          // concrete across every lane, twice, the second row a little back; a board of lights behind it; barrels that lead in, cones
          [-10.5, -1.2].forEach(function (z, r) { at(z); n = Math.max(1, Math.floor((w.w - 0.3) / 3.02)); for (k = 0; k < n; k++) L.add('jersey', w.x + (k - (n - 1) / 2) * (w.w - 0.2) / n, z + (r ? 0 : (L.rnd() - 0.5) * 0.12), (r ? 0 : L.rnd() - 0.5) * 0.03, { s: 1 }); });
          at(-13.2); if (big) { L.add('vmsclosed', x1 - 2.1, -13.2, PI + 0.16); L.add('vmsback', x0 + 2.1, -13.2, PI - 0.16); } else L.add('vmsclosed', w.x, -13.2, PI + (w.x > 0 ? 0.12 : -0.12));
          for (k = 0; k < (big ? 6 : 4); k++) { z = -36 + k * (big ? 3.8 : 5); at(z); L.add('barrel', x1 - 0.7 - k * (big ? 0.32 : 0.2), z, k); if (big) L.add('barrel', x0 + 0.7 + k * 0.32, z, k * 2); } if (big) { at(-12); for (k = -1; k <= 1; k++) L.add('coney', w.x + k * 1.35, -12 + Math.abs(k) * 0.25, k); }
        });
        up = 0; at(0); L.add('endfan', hw - 0.1, 0, 0, { solid: false }); L.add('endfan', -hw + 0.1, 0, PI, { solid: false });
        L.solid({ x: 0, z: 0.5, hx: hw + 22, hz: 0.6, y0: -c.y - 4, y1: 110, mat: 'metal', see: true, thru: true });   // (the wall of air: no cable, no helicopter's rope and no jump leads past it)
        // the inspection on the far side of the fence: a truck, light, pipes and boards
        var h = M.w / 2, k, z; at(13); L.car('towtruck', M.x + (h > 4.6 ? h * 0.45 : 0), 14, PI + 0.06, '#d8d4c8'); L.car('pickup', N.x - (N === M ? h * 0.45 : 0), 11, 0.12, '#c9782a'); at(6); L.add('lighttower', M.x + h - 1.4, 5.4, 2.7); L.add('lighttower', N.x - N.w / 2 + 1.4, 6.2, -2.6); L.add('genset', N.x + 0.4, 5.2, 0.2, { tint: '#c9b23c' }); if (h > 4.6) L.add('pipes', M.x - h + 2.6, 6.0, 0.1); at(22); for (k = 0; k < 3; k++) L.add('barrel', M.x - 1.8 + k * 1.7, 22 + k * 0.3, k);
        at(5.6); L.lamp(M.x + h - 1.4, 5.6, PI, 9, 7, 24, 1.5); L.lamp(N.x - N.w / 2 + 1.4, 5.6, PI, 9, 7, 24, 1.5); at(-25); for (z = -20; z > -30; z -= 1) L.paint('oil', M.x + L.rnd() * 3 - 1.5, z, 0.5, 0.7, L.rnd() * 3, { p: 0.2 });
        L.y = y0;
      },
      start: function (o) { leave(o); }, step: function (o, dt) { crew(o, dt); }
    }));
    // ---- at the Manhattan end: said before you drive up. (Before the arch on Canal Street the boards stand on the plaza, one at each side of the middle road)
    var p = {}, arch = st === 'manhattan', s = arch ? 55 : 34, b = arch ? 8 : hw - 2.5; RP.Roads.at(c.e, s, 0, p); X.list.push(RP.Sets.define(name + 'up', {
      x: p.x, z: p.z, y: arch ? 0.15 : p.y, yaw: p.yaw, r: 20, area: [[-hw, -10], [hw, -10], [hw, 10], [-hw, 10]], spots: { view: [0, -24, 0] },
      build: function (L) { L.add('vmsahead', -b, 0, PI - 0.2); L.add('vmsahead', b, 0, PI + 0.2); if (!arch) for (var k = 0; k < 3; k++) { L.add('barrel', -hw + 1 + k * 1.3, -3.4 + k * 0.3, k); L.add('barrel', hw - 1 - k * 1.3, -3.4 + k * 0.3, k); } }
    }));
  }

  // ------------------------------------------------------------------ the patrol on it: two cars and two officers in the first roadway, or one of each in the first two where they are narrow
  function leave(o) { (o.men || []).forEach(function (m) { if (m && !m.gone) RP.Peds.remove(m); }); (o.cars || []).forEach(function (v) { if (!v.driver && RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); }); o.men = null; o.cars = null; }
  function posted(o) { var m = o.main, n = o.next, x = m.x; return m.w > 9 ? { cars: [[x + 2.7, -6.4, -PI / 2 - 0.05], [x - 2.7, -6.4, PI / 2 + 0.06]], men: [[x + 1.1, -8.3, PI - 0.3, 'patrol1'], [x - Math.min(5.4, m.w / 2 - 1), -8.4, PI + 0.4, 'patrolf']] } : { cars: [[x - 0.4, -6.6, PI + 0.32], [n.x + 0.2, -6.4, PI - 0.24]], men: [[x + 1.9, -9.2, PI - 0.3, 'patrol1'], [n.x - 1.7, -9.8, PI + 0.4, 'patrolf']] }; }
  function officer(o, a) { var p = RP.Sets.place(o, a); p.y = o.y + a[1] * o.slope; var m = RP.Peds && RP.Peds.add(p, { body: a[3], keep: true, mood: 'stand' }); if (m) { m.yaw = p.yaw; m.fy = p.y; } return m; }
  function crew(o) {
    var f = RP.G.player; if (!f || --o.tick > 0) return; o.tick = 20; var d = Math.hypot(f.pos.x - o.x, f.pos.z - o.z), P;
    if (o.cars) {
      if (d > 300) leave(o); else posted(o).men.forEach(function (a, i) { var m = o.men[i]; if (m && !m.gone && m.h && m.h.body !== a[3] && m.state === 'act') { RP.Peds.remove(m); o.men[i] = officer(o, a); } }); return;   // (whoever came before the uniform was loaded wears somebody's street clothes: send the next)
    }
    if (d > 260 || !RP.Vehicles.type('patrol')) return; P = posted(o);
    o.cars = []; o.men = []; P.cars.forEach(function (a) { var p = RP.Sets.place(o, a), v = RP.Vehicles.spawn('patrol', p.x, p.z, p.yaw, null, o.y + a[1] * o.slope + 0.3); if (!v) return; v.keep = true; v.locked = true; v.beacon = true; o.cars.push(v); });
    o.men = P.men.map(function (a) { return officer(o, a); });
  }
  RP.sys.add('shut', { order: 12.4, init: function () { X.list.length = 0; (RP.Roads.cuts || []).forEach(line); X.list.forEach(function (o) { o.tick = 0; }); } });   // (after the streets, before the sets are built)
})();
