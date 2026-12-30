/*
 * Bastion Security's vehicle yard on East 14th Street, across from the power station (RP.PLACES.bastionYard; RP.Sets.get('bastion')), for Shopping List (mission 6): the armored van stands under the canopy in the middle.
 * In its own frame z = 0 lies in the street's parking lane, the yard is x -36 to 2 and z 9 to 66, +x runs east along the street; the brick tower on legs stands over its corner x -36 to -29, z 9.5 to 17.5. Ways in, for people who plan:
 *   the barrier   x -18 to -10 in the front fence. It opens by itself for Bastion's own vans (kinds in OWN) and for a car a mission drives (v.driven); anybody else can hit it
 *                 at 4 m/s or more, and on foot there is a way round it past the booth
 *   the hole      in the back fence, x -29 to -26, with containers and parked vans for cover nearly all the way to the canopy
 *   the gap       between the east fence and the brick building, x 2, z 27 to 29.4
 * S.bar: 0 shut to 1 open · 'broke' { kind: 'gate', set: 'set bastion' } when it is rammed. Places: van, gate, out, start, hole, yard0 to yard5 (guards), beat0 to beat3 (a round to walk)
 */
(function () {
  'use strict';
  var Y = RP.Yard, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, HP = PI / 2, FN = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', NAVY = '#1d2c44', CREAM = '#efe9d8', AMBER = '#e0a12a', OWN = { armoured: 1, armouredVan: 1, bastionVan: 1, bastionTruck: 1 };
  function text(c, s, x, y, size, col, o) { o = o || {}; c.font = (o.w || 700) + ' ' + size + 'px ' + FN; c.fillStyle = col; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, o.max); }
  function plate(c, w, h, bg, e) { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = e; c.lineWidth = Math.max(3, h * 0.03); c.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); }
  Y.pic('bastionyard', 640, 150, function (c, w, h) { plate(c, w, h, NAVY, AMBER); text(c, 'BASTION SECURITY', w / 2, 50, 58, CREAM, { max: 590 }); text(c, 'ARMORED VEHICLES  ·  YARD 2', w / 2, 108, 36, AMBER, { max: 590 }); });
  Y.pic('bastionsix', 220, 170, function (c, w, h) { plate(c, w, h, '#f2efe6', NAVY); text(c, 'THIS YARD IS WATCHED', w / 2, 34, 24, NAVY, { max: 196 }); text(c, 'BY SIX GUARDS', w / 2, 64, 28, '#a3271d', { max: 196 }); text(c, 'Lunch: 12 to 1.', w / 2, 104, 22, '#222', { w: 600 }); text(c, 'Please come back after.', w / 2, 134, 20, '#222', { w: 600, max: 196 }); });
  Y.pic('bastionown', 220, 120, function (c, w, h) { plate(c, w, h, AMBER, '#1a1a1a'); text(c, 'BARRIER OPENS FOR', w / 2, 34, 22, '#1a1a1a', { max: 196 }); text(c, 'BASTION VANS', w / 2, 62, 27, '#1a1a1a', { max: 196 }); text(c, 'We trust the van.', w / 2, 94, 19, '#1a1a1a', { w: 600 }); });
  var STEEL = Y.rgb('#5a636b'), NV = Y.rgb(NAVY), AM = Y.rgb(AMBER), WH = Y.rgb('#e4e3dc'), RD = Y.rgb('#b0302a');
  // a canopy 7.2 m wide and 9 m deep, 3.9 m high
  mk.def('vanroof', [function (g) {
    [-3.4, 3.4].forEach(function (x) { [-4.1, 0, 4.1].forEach(function (z) { box(g, x, 1.9, z, 0.16, 3.8, 0.16, STEEL, 'paint'); box(g, x, 0.25, z, 0.34, 0.5, 0.34, AM, 'paint'); }); box(g, x, 3.86, 0, 0.14, 0.26, 9, STEEL, 'paint'); });
    [-4.1, -1.4, 1.4, 4.1].forEach(function (z) { box(g, 0, 3.9, z, 6.8, 0.2, 0.1, STEEL, 'paint'); }); for (var i = 0; i < 18; i++) box(g, -3.4 + i * 0.4, 4.06 + (i % 2) * 0.03, 0, 0.4, 0.03, 9.1, sc(WH, i % 2 ? 0.95 : 0.8), 'paint');
    [[0, -4.56, 7.3, 0.03], [0, 4.56, 7.3, 0.03]].forEach(function (p) { box(g, p[0], 4.0, p[1], p[2], 0.42, 0.04, NV, 'paint'); box(g, p[0], 3.84, p[1] * 1.004, p[2], 0.07, 0.04, AM, 'paint'); }); [-3.63, 3.63].forEach(function (x) { box(g, x, 4.0, 0, 0.04, 0.42, 9.1, NV, 'paint'); });
    [-2.4, 2.4].forEach(function (z) { box(g, 0, 3.76, z, 1.5, 0.06, 0.16, WH, 'lamp'); });
  }, function (g) { [-3.4, 3.4].forEach(function (x) { [-4.1, 4.1].forEach(function (z) { box(g, x, 1.9, z, 0.16, 3.8, 0.16, STEEL, 'paint'); }); }); box(g, 0, 4.0, 0, 7.3, 0.4, 9.1, NV, 'paint'); }], [60, 300], { rad: 6, cy: 2.4, cast: 1 });
  // the barrier: 8 m of red and white on rollers, a metre high (from x 0 to 8.1)
  mk.def('barrier', [function (g) { for (var i = 0; i < 9; i++) box(g, 0.45 + i * 0.9, 0.95, 0, 0.9, 0.16, 0.07, i % 2 ? WH : RD, 'gloss'); box(g, 4.05, 0.3, 0, 8.1, 0.1, 0.07, STEEL, 'paint'); for (i = 0; i < 17; i++) bar(g, [0.05 + i * 0.5, 0.3, 0], [0.05 + i * 0.5, 0.9, 0], 0.012, 4, STEEL); [0.4, 7.6].forEach(function (x) { mk.cyl ? mk.cyl(g, x, 0.13, 0, 0.12, 0.05, 10, mk.BLACK, 'dull') : box(g, x, 0.13, 0, 0.24, 0.24, 0.05, mk.BLACK, 'dull'); }); box(g, 4.05, 0.62, 0.05, 0.6, 0.4, 0.02, AM, 'gloss'); }], [120], { rad: 4.4, cy: 0.6, cast: 0 });

  RP.Sets.define('bastion', {
    x: 2597, z: 2462.5, yaw: 0, y: 0.15, r: 60, area: [[-37, 8], [2.4, 8], [2.4, 28], [34, 28], [34, 66], [2.4, 67], [-37, 67]], kerb: true, flat: [[-37, 7], [1.6, 7], [1.6, 67], [-37, 67]], clear: [[-37, 7], [-22, 7], [-23, -4], [-5, -4], [-6, 7], [2.4, 7], [2.4, 28], [34, 28], [34, 66], [2.4, 67], [-37, 67]],
    spots: { van: [-14, 38, PI], gate: [-14, 5, PI], out: [-14, 1, PI], start: [6, -9, -0.6], hole: [-27.5, 69, PI], yard0: [-8, 15.5, PI], yard1: [-27.5, 17.5, 1.9], yard2: [-19.5, 27, PI], yard3: [-9.2, 40, -HP], yard4: [-19, 45, 2.6], yard5: [-27.6, 38, HP], beat0: [-21, 22, 0], beat1: [-21, 48, 0], beat2: [-7, 48, 0], beat3: [-7, 24, 0] },
    build: function (L, S) {
      var i; L.slab('patchy', -17, 37.5, 38, 58, 0, { c: '#a29f97' }); L.slab('patchy', -14, 23, 7, 30, 0, { c: '#7d7d7a', wear: 0.35, y: 0.01 }); L.paint('cracks', -24, 36, 22, 44, 0, { p: 0.5 }); L.paint('cracks', -5, 52, 16, 26, 0.2, { p: 0.7 });
      [[-24, 20, 5, 6, 0.1], [-5, 30, 4, 6, 0], [-28, 56, 8, 4, 0.05], [-33, 54, 5, 5, 0]].forEach(function (p) { L.paint('patch', p[0], p[1], p[2], p[3], p[4], { c: '#7b7973', y: 0.013 }); }); [[-14, 20, 1.75, 24, 0], [-14.4, 4, 1.8, 14, 0.12], [-23, 45, 1.8, 20, 1.1], [-27, 30, 1.8, 26, 0.04]].forEach(function (p) { L.paint('tyres', p[0], p[1], p[2] + 1, p[3], p[4], { p: 1.4, y: 0.016 }); });
      for (i = 0; i < 11; i++) L.paint('oil', -32 + L.rnd() * 30, 20 + L.rnd() * 40, 1.2, 1.7, L.rnd() * 3, { p: 0.5 }); L.paint('dirt', -35, 38, 2.4, 56, 0, { c: '#6d6454' }); L.paint('dirt', -17, 65.2, 36, 2, 0, { c: '#6d6454' });
      // the fence: front with its opening, back with a hole nobody has reported
      var F1 = L.fence([[-36, 9], [2, 9]], { top: 'razor', gaps: [[16.2, 26.2]] }); L.fence([[2, 29.4], [2, 66]], { top: 'razor' }); L.fence([[2, 66], [-36, 66]], { top: 'razor', gaps: [[27.8, 31.6]] }); L.fence([[-36, 66], [-36, 9]], { top: 'razor' });
      L.add('bay', -25.4, 66.9, 0.5, { s: 0.9, sy: 0.16, solid: false }); L.add('crate', -22.2, 64.6, 0.3); L.add('pallets', -30.8, 64.6, 0.1);
      // the barrier, its booth, and the name over the way in
      [-18.7, -8.3].forEach(function (x) { L.add('mastpole', x, 8.7, 0); }); L.add('truss', -18.7, 8.7, 0); L.add('board', -13.6, 8.6, 0, { s: 7.6, sy: 1.8, y: 4.62, solid: false }); L.sign('bastionyard', -13.6, 4.64, 8.46, 7.5, 1.76, PI); L.sign('bastionyard', -13.6, 4.64, 8.74, 7.5, 1.76, 0);
      S.leaf = L.add('barrier', -18.1, 9.4, 0, { solid: false }); var w = L.at(-14.05, 9.4, 0); S.leaf.b = L.box({ x: w.x, z: w.z, hx: 4.05, hz: 0.06, y0: 0.05, y1: 1.18, yaw: w.yaw, mat: 'metal', see: true, thru: true, kind: 'gate' }, S.leaf, { how: 'gate', v: 4, drag: 0.1, kind: 'gate' }); S.leaf.onBreak = function () { S.off = true; };
      L.add('gatemotor', -19.0, 10.2, 0); L.line(-27, 9.4, -9.8, 9.4, 0.09, { c: '#6b5a4a', wear: 0.1 }); L.add('booth', -7.0, 12.8, HP); L.line(-18, 7.4, -10, 7.4, 0.4, { c: '#e6e2d5', wear: 0.35 }); L.paint('hatch', -14, 12, 8, 3, 0, { c: '#d9a92b', p: 1.2, wear: 0.45 });
      [['bastionsix', -23, 1.3], ['bastionown', -5.6, 1.2], ['poundwarn', -31, 1.1], ['poundwarn', -1.6, 1.1]].forEach(function (p) { L.sign(p[0], p[1], 1.0, 8.88, p[2], 0, PI); var a = L.at(p[1], 9); L.hang(F1.filter(function (q) { return Math.hypot(q.b.x - a.x, q.b.z - a.z) < q.len * 0.51; })[0]); });
      // the canopy: its van is the mission's own
      L.slab('patchy', -14, 38, 7, 9, 0, { c: '#8b8d8c', wear: 0.2, y: 0.014 }); L.add('vanroof', -14, 38, 0); [-3.4, 3.4].forEach(function (x) { [-4.1, 0, 4.1].forEach(function (z) { L.solid({ x: -14 + x, z: 38 + z, hx: 0.17, hz: 0.17, y1: 3.9, mat: 'metal' }); }); }); L.solid({ x: -14, z: 38, hx: 3.65, hz: 4.55, y0: 3.8, y1: 4.12, mat: 'metal' });
      [[-11.2, 41.9], [-16.8, 41.9]].forEach(function (p) { L.line(p[0], 34, p[0], 42.2, 0.1, { c: '#d9a92b', wear: 0.4 }); }); L.lamp(-14, 36, 0, 0, 3.7, 9, 0.9, true); L.lamp(-14, 40.5, 0, 0, 3.7, 8, 0.7, true);
      // Bastion's own cars along the west fence
      for (i = 0; i < 9; i++) { var z = 20 + i * 3.5; L.line(-34.8, z - 1.75, -29.4, z - 1.75, 0.1, { c: '#d8d3c2', wear: 0.5 }); if (i === 3 || i > 6) continue; L.car(i === 5 ? 'saloon' : i % 3 === 2 ? 'bastionTruck' : 'bastionVan', -32.1, z, HP + (L.rnd() - 0.5) * 0.07, i === 5 ? '#2b2d30' : i % 2 ? '#c9ccce' : '#e4e6e8'); }
      // what you hide behind: from the hole to the canopy, and from the shed's gap to it
      [[-31.5, 57.5, HP + 0.03, '#345b4a'], [-24.4, 50.6, 0.02, '#4c5c63'], [-24.6, 61.6, HP, '#7d3b2b'], [-6, 58.5, 0.1, '#32506b'], [-3.4, 47.5, 0, '#a7a59b'], [-24.9, 30.5, 0, '#6d2f27']].forEach(function (c) { L.add('can20', c[0], c[1], c[2], { tint: c[3] }); }); L.add('can20', -31.5, 57.5, HP + 0.06, { y: 2.6, tint: '#b0792c' });
      [[-20.6, 33.5, HP], [-20.8, 41.5, HP + 0.05], [-7.2, 33, HP], [-15.6, 48.2, 0.06], [-12, 48.4, -0.04], [-20.4, 20.5, HP]].forEach(function (p) { L.add('jersey', p[0], p[1], p[2]); }); L.add('skip', -4, 36.5, HP, { tint: '#44525e' }); L.add('pallets', -8.6, 52.6, 0.2); L.add('crate', -21.6, 54, 0.4); L.add('crate', -20.4, 54.6, 0.1); L.add('tyreheap', -34.2, 50.6, 0.5); [[-12.6, 60.4], [-13.4, 60.9], [-12.9, 61.5]].forEach(function (p, i) { L.add('tyres', p[0], p[1], i); });
      L.add('office', -24.6, 13.2, 0); L.add('genset', -32.8, 13, 0.05, { tint: '#c9b23c' }); L.add('loo', -33.6, 17, HP, { tint: '#3f7fae' }); [[-9.4, 43.6, '#2f5d8a'], [-9.0, 44.3, '#2f5d8a'], [-22.4, 36.5, '#9a3324']].forEach(function (p) { L.add('drum', p[0], p[1], 0, { tint: p[2] }); }); L.add('bench', -25.4, 15.7, 0);
      [[-18.9, 13.4], [-9.4, 15.6], [-18.2, 32.6], [-9.8, 32.6]].forEach(function (p) { L.add('coney', p[0], p[1], 0); });
      // light: the front is bright, the back corner isn't
      [[-23.4, 18.8, 0.5], [-5.4, 26.6, -1.2], [-22.8, 46.4, 2.4]].forEach(function (p) { L.add('mast', p[0], p[1], p[2], { wide: 19, power: 0.7 }); });
      // the other side of the east fence, behind the brick building: boxes nobody has called for, a way in from the avenue, weeds
      L.slab('patchy', 18.4, 47, 32, 38, 0, { c: '#a8a59b' }); L.paint('cracks', 18, 46, 26, 34, 0.1, { p: 0.7 }); L.paint('tyres', 27.5, 46, 2.8, 32, 0.03, { p: 1.3, y: 0.016 }); L.paint('dirt', 18, 65, 30, 2.4, 0, { c: '#6d6454' });
      var C = ['#345b4a', '#7d3b2b', '#4c5c63', '#b0792c', '#32506b', '#a7a59b', '#6d2f27']; [[12, 36], [12, 38.7], [12, 44.6], [12, 47.3], [12.2, 53.4], [12, 58.6], [12.3, 61.3], [20.6, 36.2], [20.4, 44.6], [20.5, 47.3], [20.5, 58.7]].forEach(function (p, i) { L.add('can20', p[0], p[1], (L.rnd() - 0.5) * 0.05, { tint: C[i % 7] }); if (i % 3 === 0) L.add('can20', p[0] + 0.1, p[1], (L.rnd() - 0.5) * 0.06, { y: 2.6, tint: C[(i + 3) % 7] }); });
      L.add('skip', 31.2, 39, HP, { tint: '#9a5a22' }); L.add('pallets', 5.4, 41, 0.2); L.add('crate', 6.2, 33.6, 0.5); L.add('tyreheap', 6.4, 50.4, 1); L.add('jersey', 24, 30.4, 0.04); L.add('jersey', 20.6, 30.6, -0.03); L.add('mast', 16.4, 51, -1.2, { wide: 17, power: 0.5 });
      S.bar = 0; S.off = false;
    },
    start: function (S) { S.off = false; S.bar = 0; S.wait = 0; },
    step: function (S, dt) {
      if (S.off) return; var l = RP.Vehicles.list, to = 0, i, blocked = false; for (i = 0; i < l.length; i++) { var v = l[i]; if (Math.abs(v.pos.x - S.x) + Math.abs(v.pos.z - S.z) > 60) continue; var p = RP.Sets.local(S, v.pos.x, v.pos.z); if (p[0] < -19 || p[0] > -9 || Math.abs(p[1] - 9.4) > 15) continue; if (OWN[v.ty.as] || OWN[v.type] || v.driven) to = 1; else if (Math.abs(p[1] - 9.4) < 3.2) blocked = true; }
      if (to < S.bar && blocked || to === S.bar) return; var d = Math.max(-dt / 2.2, Math.min(dt / 1.5, to - S.bar)); L0(S, d);
    }
  });
  function L0(S, d) { S.L.slide(S.leaf, -d * 8.0, 0); S.bar += d; if (Math.abs(S.bar) < 1e-6) S.bar = 0; if (S.bar > 1 - 1e-6) S.bar = 1; }
})();
