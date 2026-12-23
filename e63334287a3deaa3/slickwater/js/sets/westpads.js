/*
 * The heliport on the Hudson near West 30th Street (RP.Sets 'westpads'): a strip of tarmac between the bicycle path and the river, five pads in a row and one
 * on the stub of a pier, a low terminal, a fuel store, a fence with its gate open. Two helicopters stand there to be flown (RP.Helis.AT, js/helis.js).
 * In its frame +z runs downtown along the water, the river is on the side of -x. Its marks lie over the park's own paving, so they are a little higher than elsewhere.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, WH = Y.rgb('#dcdbd5'), BL = Y.rgb('#23415c'), GL = [0.02, 0.026, 0.03], ST = Y.rgb('#6d7376'), YAW = 0.095;
  // the terminal: 17 m along z, 5.2 deep, its glass front and canopy to +x
  mk.def('padhouse', [0, 1].map(function (d) { return function (g) {
    var i, n = 9; box(g, 0, 0.12, 0, 5.4, 0.24, 17.2, mk.CONC, 'stone'); box(g, 0, 1.75, 0, 5.0, 3.1, 16.8, WH, 'paint'); box(g, 0.5, 3.42, 0, 7.0, 0.3, 17.8, BL, 'paint'); box(g, 0.5, 3.6, 0, 6.6, 0.08, 17.4, sc(ST, 0.8), 'dull');
    box(g, 2.52, 1.72, 0, 0.05, 2.5, 15.6, GL, 'gloss'); box(g, -2.52, 2.0, 0, 0.05, 1.5, 15.6, GL, 'gloss'); [-1, 1].forEach(function (s) { box(g, 0.6, 2.0, s * 8.42, 2.6, 1.5, 0.05, GL, 'gloss'); });
    if (!d) { for (i = 0; i <= n; i++) { var z = -7.8 + 15.6 * i / n; box(g, 2.57, 1.72, z, 0.08, 2.5, 0.09, mk.GALV, 'galv'); box(g, -2.57, 2.0, z, 0.08, 1.5, 0.09, mk.GALV, 'galv'); } [0.48, 2.96].forEach(function (y) { box(g, 2.57, y, 0, 0.09, 0.09, 15.7, mk.GALV, 'galv'); }); box(g, 2.6, 2.45, 0, 0.09, 0.09, 3.4, mk.GALV, 'galv'); [-0.12, 0.12].forEach(function (z) { bar(g, [2.68, 0.95, z], [2.68, 1.5, z], 0.02, 5, mk.GALV, 'galv'); }); }
    [-2.8, 3.8].forEach(function (x) { box(g, x, 4.0, 0, 0.4, 1.2, 9.5, BL, 'paint'); });   // (the boards' backs)
    [-8, -2.8, 2.8, 8].forEach(function (z) { bar(g, [3.8, 0, z], [3.8, 3.3, z], 0.06, d ? 4 : 8, mk.GALV, 'galv'); });
    // on the roof: two air boxes, a mast with a wind vane and a red lamp
    [-4.5, 3.6].forEach(function (z) { box(g, -0.6, 4.1, z, 1.7, 1.0, 1.5, sc(WH, 0.8), 'galv'); if (!d) S.lathe(g, -0.6, z, [[0.5, 4.6], [0.5, 4.72], [0, 4.72]], 12, mk.DARK, 'dull'); }); bar(g, [-1.4, 3.6, 7.2], [-1.4, 8.4, 7.2], [0.07, 0.04], d ? 4 : 7, WH, 'paint'); box(g, -1.4, 8.5, 7.2, 0.18, 0.2, 0.18, [1, 0.1, 0.06], 'glow'); if (!d) { bar(g, [-2.1, 7.7, 7.2], [-0.7, 7.7, 7.2], 0.025, 4, WH, 'paint'); box(g, -0.7, 7.85, 7.2, 0.3, 0.26, 0.03, mk.ORANGE, 'paint'); }
  }; }), [55, 420], { rad: 9.5, cy: 2.2, cast: 1 }, { hx: 2.6, hz: 8.5, h: 3.6, mat: 'stone', cover: true });
  Y.pic('westpads', 480, 60, function (c, w, h) { c.fillStyle = '#23415c'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0a12a'; c.fillRect(0, h - 7, w, 7); c.fillStyle = '#efe9d8'; c.font = '700 37px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WEST SIDE HELIPORT', w / 2, 29, 456); });
  var PADS = [[-1.6, -31], [-1.6, -17], [-1.6, -3], [-1.6, 11], [-1.6, 25], [-16.6, 9.6]], FLY = { 1: '#2c4a63', 4: '#c9c4b4' };
  RP.Sets.define('westpads', { x: -1423, z: 1232, yaw: YAW, r: 62, y: 0.15, area: [[-9, -55], [10.5, -55], [10.5, 55], [-9, 55], [-9, 18], [-24, 18], [-24, 1], [-9, 1]], clear: [[-9, -55], [10.5, -55], [10.5, 55], [-9, 55], [-9, 18], [-24, 18], [-24, 1], [-9, 1]],
    spots: { pad: [-1.6, 11, PI / 2], gate: [12, 42, -PI / 2] },
    build: function (L) {
      var i; L.slab('patchy', 0.4, 0, 18, 109, 0, { c: '#75777a', y: 0.03 }); L.slab('patchy', -16.2, 9.6, 15, 16, 0, { c: '#75777a', y: 0.03 });
      PADS.forEach(function (p, i) { L.slab('patchy', p[0], p[1], 13, 13, 0, { c: '#4c5053', y: 0.04 }); L.paint('pic', p[0], p[1], 12.4, 12.4, PI / 2, { p: FLY[i] ? Y.picId.helisq : Y.picId.helih, y: 0.05, wear: 0.35 }); [[-6.6, -6.6], [6.6, -6.6], [-6.6, 6.6], [6.6, 6.6], [0, -6.6], [6.6, 0]].forEach(function (q) { L.add('padlight', p[0] + q[0], p[1] + q[1], 0, { solid: false }); }); L.paint('oil', p[0] + 1.2, p[1] + 1, 2.6, 2.6, i, { y: 0.052 }); });
      L.paint('line', 6.4, -3, 0.16, 72, 0, { c: '#d9a21b', y: 0.045 }); L.paint('hatch', 6, 35, 6, 3, 0, { c: '#d9a21b', wear: 0.4, y: 0.045 }); for (i = 0; i < 6; i++) L.paint('cracks', 5.6 - (i % 3) * 2, -48 + i * 17, 5, 5, i, { p: 0.4, y: 0.045 });
      L.add('padhouse', 1.5, 44, 0); L.sign('westpads', 5.53, 3.42, 44, 9.4, 0, PI / 2); L.sign('westpads', -1.53, 3.42, 44, 9.4, 0, -PI / 2);
      L.add('fuelstore', 3.4, -48, PI / 2); L.fence([[0.4, -43.4], [0.4, -53], [7.2, -53], [7.2, -43.4]], { h: 2.2 }); L.add('windsock', 8, -40, 0.7);
      L.fence([[-8.3, -54.6], [9.6, -54.6], [9.6, 37.5]], { h: 2.4, brk: false }); L.fence([[9.6, 50.5], [9.6, 54.6], [-8.3, 54.6]], { h: 2.4, brk: false });
      L.add('signpost', 9.0, 36.2, PI / 2); L.sign('helirule', 9.06, 1.9, 36.2, 1.5, 0, PI / 2); [38.4, 40].forEach(function (z) { L.add('ybench', 5.9, z + 0.6, PI / 2); }); [[8.4, 31], [8.4, 33.5], [-0.8, -42.4], [8.2, -42.4]].forEach(function (p) { L.add('coney', p[0], p[1], 0); }); L.add('lighttower', 8.3, -24, -PI / 2); L.add('lighttower', 8.3, 18, -PI / 2);
    } });
  if (RP.Helis && RP.Helis.AT) for (var k in FLY) { var w = RP.Sets.place(RP.Sets.get('westpads'), PADS[k]); RP.Helis.AT.push([w.x, w.z, YAW + PI, FLY[k], 0.19]); }
  // light over its door and along the fence at night
  RP.sys.add('westpads', { order: 41, init: function () { RP.City.on('tile', function (t) {
    var l = [], o = RP.Sets.get('westpads'), q; [[4.6, 40], [4.6, 48], [8.3, -24], [8.3, 18]].forEach(function (u) { var p = RP.Sets.place(o, u); if (Math.floor(p.x / 256) * 256 === t.x0 && Math.floor(p.z / 256) * 256 === t.z0) l.push(p.x, 3.2, p.z, 2); }); if (!l.length) return; o = t.stLamps || new Float32Array(0); q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q;
  }); } });
})();
