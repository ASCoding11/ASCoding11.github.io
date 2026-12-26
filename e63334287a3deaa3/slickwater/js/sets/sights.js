/*
 * The sightseeing boats at Pier 83, foot of West 42nd Street (RP.Sets 'sights'): a ticket house with a long queue's worth of belts and nobody in it, the fare
 * board, a map of the way round, tables under parasols, and two boats of three decks lying at the pier. Nobody sails today: they are scenery.
 * The set's frame is the world's: +x uptown's right hand (east), +z downtown.
 */
(function () {
  'use strict';
  var Y = RP.Yard, S = RP.Shape, mk = Y.make, B = RP.Boatyard, box = mk.box, bar = mk.bar, sc = mk.sc, PI = Math.PI, W = -2.05;
  var WH = Y.rgb('#e2e0d9'), CR = Y.rgb('#a8322a'), NV = Y.rgb('#1b2c44'), GL = [0.02, 0.026, 0.03], ST = Y.rgb('#6d7376'), SEAT = Y.rgb('#2f5f86');

  // the boat: 46 m, bow at +z, waterline y = 0; the gangplank on its -x side
  mk.def('sightboat', [0, 1, 2].map(function (d) { return function (g) {
    var A = B.hull(g, 46, 10.6, 1.95, 2.9, 2.2, d ? d > 1 ? 7 : 12 : 24, WH, sc(ST, 0.9)), i, s, z; [-1, 1].forEach(function (s) { box(g, s * 5.22, 1.5, -5, 0.06, 0.5, 30, CR, 'gloss'); box(g, s * 5.2, 0.95, -5, 0.06, 0.16, 30, NV, 'gloss'); });
    B.house(g, -20.5, 13.2, 4.7, 0.7, 1.9, 4.6, 1.6, WH, 0.34, 0.8, true); box(g, 0, 4.68, -4.4, 9.8, 0.14, 33.6, WH, 'paint');
    B.house(g, -16, 9.4, 4.3, 0.74, 4.75, 7.2, 1.4, WH, 0.3, 0.82, true); box(g, 0, 7.28, -4.2, 9.2, 0.14, 29.4, sc(ST, 1.1), 'dull');
    // the wheelhouse, its wings, the mast; a stack with the line's stripes
    B.house(g, 3.4, 8.4, 2.1, 0.8, 7.35, 9.7, 0.7, WH, 0.42, 0.86); box(g, 0, 9.78, 5.7, 5.0, 0.12, 5.6, CR, 'paint'); bar(g, [0, 9.8, 4.6], [0, 13.4, 4.1], 0.08, d ? 4 : 7, WH, 'paint'); box(g, 0, 11.8, 4.5, 2.2, 0.14, 0.18, WH, 'paint'); box(g, 0, 13.5, 4.1, 0.16, 0.16, 0.16, mk.LAMP, 'glow');
    box(g, 0, 8.7, -15.4, 2.2, 2.7, 2.6, WH, 'paint'); box(g, 0, 9.2, -15.4, 2.24, 0.5, 2.64, CR, 'paint'); box(g, 0, 10.1, -15.4, 1.9, 0.2, 2.3, mk.DARK, 'dull');
    // rails round the two open decks, rows of seats on the top one, an awning over half of them
    [[7.35, 4.5, -18.6, 9.8], [4.75, 4.8, -21, 11.6]].forEach(function (r, q) { [-1, 1].forEach(function (s) { [0.5, 1.05].forEach(function (y) { bar(g, [s * r[1], r[0] + y, r[2]], [s * r[1], r[0] + y, r[3]], d ? 0.035 : 0.022, d ? 3 : 5, WH, 'paint'); }); if (d < 2) { var n = d ? 8 : 18; for (i = 0; i <= n; i++) { z = r[2] + (r[3] - r[2]) * i / n; bar(g, [s * r[1], r[0], z], [s * r[1], r[0] + 1.05, z], 0.022, 3, WH, 'paint'); } } }); bar(g, [-r[1], r[0] + 1.05, r[2]], [r[1], r[0] + 1.05, r[2]], 0.025, 4, WH, 'paint'); });
    if (d < 2) for (i = 0; i < 10; i++) [-2.5, 2.5].forEach(function (x) { z = -12.2 + i * 1.45; box(g, x, 7.8, z, 3.4, 0.07, 0.42, SEAT, 'paint'); box(g, x, 8.1, z - 0.22, 3.4, 0.42, 0.06, SEAT, 'paint'); if (!d) [-1.4, 1.4].forEach(function (u) { box(g, x + u, 7.56, z, 0.06, 0.44, 0.36, ST, 'dull'); }); });
    box(g, 0, 10.05, -8.6, 9.0, 0.1, 8.4, CR, 'dull'); [-4.3, 4.3].forEach(function (x) { [-12.6, -8.6, -4.6].forEach(function (z) { bar(g, [x, 7.35, z], [x, 10, z], 0.04, d ? 3 : 6, WH, 'paint'); }); });
    // small lamps along the awning and the deck's edge, life rings, the plank to the pier
    if (d < 2) for (i = 0; i < 12; i++) [-1, 1].forEach(function (s) { box(g, s * 4.94, 4.58, -19.5 + i * 2.7, 0.08, 0.1, 0.16, mk.LAMP, 'glow'); }); if (!d) [-1, 1].forEach(function (s) { [-10, 2].forEach(function (z) { S.tube(g, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return [s * 4.42, 6.0 + Math.sin(k * PI / 4) * 0.34, z + Math.cos(k * PI / 4) * 0.34]; }), 0.07, 5, mk.ORANGE, 'paint'); }); });
    box(g, -6.1, 2.05, -3, 2.4, 0.08, 1.4, ST, 'dull'); [-0.68, 0.68].forEach(function (z) { bar(g, [-7.2, 3.05, -3 + z], [-5.0, 3.05, -3 + z], 0.025, 4, mk.GALV, 'galv'); bar(g, [-7.2, 2.1, -3 + z], [-7.2, 3.05, -3 + z], 0.025, 4, mk.GALV, 'galv'); }); void A;
  }; }), [36, 130, 640], { rad: 25, cy: 4.5, cast: 1 }, { hx: 5.1, hz: 21.5, h: 7.3, mat: 'metal' });
  // the ticket house: 15 m along z, five windows to +x under one long awning
  mk.def('sightbooths', [0, 1].map(function (d) { return function (g) {
    var i, z; box(g, 0, 0.1, 0, 3.4, 0.2, 15.6, mk.CONC, 'stone'); box(g, 0, 1.6, 0, 3.0, 2.9, 15.2, NV, 'paint'); box(g, 0.2, 3.12, 0, 4.0, 0.2, 16.0, WH, 'paint'); box(g, 1.62, 4.02, 0, 0.34, 1.5, 12.6, NV, 'paint'); for (i = 0; i < 3; i++) bar(g, [-1.0, 3.2, -5 + i * 5], [1.5, 4.5, -5 + i * 5], 0.04, 4, ST, 'paint');
    for (i = 0; i < 5; i++) { z = (i - 2) * 3; box(g, 1.52, 1.85, z, 0.04, 1.2, 1.9, i === 1 || i === 3 ? sc(mk.LAMP, 0.3) : GL, i === 1 || i === 3 ? 'glow' : 'gloss'); box(g, 1.68, 1.18, z, 0.42, 0.06, 2.1, WH, 'paint'); if (!d) { box(g, 1.56, 1.85, z, 0.05, 1.2, 0.05, WH, 'paint'); [-1, 1].forEach(function (s) { box(g, 1.56, 1.85, z + s * 0.97, 0.06, 1.3, 0.07, WH, 'paint'); }); box(g, 1.55, 0.7, z, 0.04, 0.7, 1.9, sc(CR, 0.9), 'paint'); } }
    // the awning: stripes, sloping down to the front
    var n = d ? 8 : 20; for (i = 0; i < n; i++) { var a = -7.6 + 15.2 * i / n, b = a + 15.2 / n, c = i % 2 ? WH : CR; S.panel(g, [1.5, 3.0, b], [1.5, 3.0, a], [3.3, 2.45, a], [3.3, 2.45, b], c, 'dull'); S.panel(g, [3.3, 2.44, a], [1.5, 2.99, a], [1.5, 2.99, b], [3.3, 2.44, b], sc(c, 0.6), 'dull'); S.panel(g, [3.3, 2.2, b], [3.3, 2.45, b], [3.3, 2.45, a], [3.3, 2.2, a], c, 'dull'); }
    box(g, -1.53, 1.15, 5.4, 0.05, 2.1, 0.95, WH, 'paint'); if (!d) box(g, 0, 3.6, -5.6, 1.1, 0.75, 1.2, sc(WH, 0.75), 'galv');
  }; }), [45, 360], { rad: 8.6, cy: 2, cast: 1 }, { hx: 1.6, hz: 7.7, h: 3.2, mat: 'wood', cover: true });
  // two metres of queue: a post, its belt to the next one
  mk.def('beltrun', [function (g) { S.lathe(g, 0, 0, [[0.17, 0], [0.16, 0.03], [0.03, 0.05], [0.03, 0.96], [0, 0.98]], 9, mk.DARK, 'paint'); box(g, 0, 0.9, 1, 0.012, 0.055, 1.98, CR, 'dull'); }, function (g) { box(g, 0, 0.48, 0, 0.06, 0.96, 0.06, mk.DARK, 'paint'); box(g, 0, 0.9, 1, 0.02, 0.06, 1.98, CR, 'dull'); }], [18, 90], { rad: 1.4, cy: 0.5 });

  var FN = '"Helvetica Neue", Arial, sans-serif'; function text(c, s, x, y, size, col, max, w, al) { c.font = (w || 700) + ' ' + size + 'px ' + FN; c.fillStyle = col; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max); }
  Y.pic('sightname', 512, 60, function (c, w, h) { c.fillStyle = '#1b2c44'; c.fillRect(0, 0, w, h); text(c, 'SKYLINE & BACK', 178, 31, 37, '#f0eee6', 330, 800); c.fillStyle = '#c23c30'; c.fillRect(352, 10, 4, h - 20); text(c, 'RIVER CRUISES', 434, 31, 19, '#f0eee6', 146); });
  Y.pic('sightfare', 210, 210, function (c, w, h) { c.fillStyle = '#efe9d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8322a'; c.fillRect(0, 0, w, 40); text(c, 'TODAY', w / 2, 21, 24, '#efe9d8', 190, 800); [['Halfway round', '$19'], ['All the way', '$31'], ['Seat by the rail', '$9'], ['Hat, if lost', '$14']].forEach(function (r, i) { text(c, r[0], 12, 66 + i * 28, 18, '#222', 130, 600, 'left'); text(c, r[1], w - 12, 66 + i * 28, 19, '#a8322a', 60, 800, 'right'); }); text(c, 'No boats until the', w / 2, 180, 14, '#444', 190, 600); text(c, 'captain feels better.', w / 2, 196, 14, '#444', 190, 600); });
  Y.pic('sightmap', 150, 230, function (c, w, h) {   // the island and the way round it
    c.fillStyle = '#9cc0d2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d3ba'; c.beginPath(); [[0, 0], [38, 0], [30, 90], [22, 150], [12, 230], [0, 230]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.fill(); c.beginPath(); [[150, 0], [118, 0], [112, 60], [122, 110], [118, 160], [104, 200], [112, 230], [150, 230]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.fill();
    c.fillStyle = '#efe9d8'; c.beginPath(); [[74, 22], [86, 30], [92, 70], [104, 110], [98, 150], [80, 192], [70, 198], [62, 186], [56, 120], [62, 60]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fill(); c.fillStyle = '#7ea069'; c.fillRect(73, 76, 9, 34);
    c.strokeStyle = '#a8322a'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); [[50, 120], [54, 60], [74, 12], [94, 28], [102, 70], [112, 112], [106, 154], [84, 202], [68, 208], [54, 190]].forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.stroke(); c.setLineDash([]); c.fillStyle = '#a8322a'; c.beginPath(); c.arc(53, 122, 6, 0, 7); c.fill(); text(c, 'YOU ARE HERE', 4, 136, 9, '#a8322a', 60, 800, 'left'); text(c, 'ROUND THE ISLAND', w / 2, 221, 12, '#1b2c44', 140, 800);
  });

  RP.Sets.define('sights', { x: -1417, z: 245, yaw: 0, y: 0.15, r: 90, area: [[-11, -24], [7, -24], [7, 27], [-11, 27]], clear: [[-11, -24], [7, -24], [7, 27], [-11, 27]], spots: { window: [-4.6, -8, -PI / 2] },
    build: function (L) {
      var i, k; L.add('sightbooths', -8, -8, 0); L.sign('sightname', -6.19, 3.3, -8, 12.2, 0, PI / 2); L.sign('sightname', -6.57, 3.3, -8, 12.2, 0, -PI / 2);
      // the queue: four belts, a gap at alternate ends
      for (i = 0; i < 4; i++) { var z0 = i % 2 ? -14.6 : -16; for (k = 0; k < 7; k++) L.add('beltrun', -3.4 + i * 1.5, z0 + k * 2, 0); L.add('stanchion', -3.4 + i * 1.5, z0 + 14, 0, { tint: '#333', solid: false }); L.solid({ x: -3.4 + i * 1.5, z: z0 + 7, hx: 0.06, hz: 7, y1: 0.95, mat: 'cloth', see: true, thru: true }); }
      L.add('signpost', -1.2, 2.4, PI / 2); L.sign('sightfare', -1.14, 1.5, 2.4, 1.5, 0, PI / 2); L.add('signpost', 3.6, -20.6, PI / 2); L.sign('sightmap', 3.66, 1.1, -20.6, 1.5, 0, PI / 2);
      // tables, a drinks stand, a bin or two
      [[-7, 7.5], [-3, 9], [-7.6, 12], [-2.4, 13.6], [-6.6, 17], [-2.6, 18.6]].forEach(function (p, i) { L.add('pzcafe', p[0], p[1], i * 1.3); L.add('parasol', p[0], p[1], i, { solid: false, y: 0.02 }); }); L.add('pzkiosk', -5, 24, PI / 2); L.add('coney', -5.6, 0.8, 0); L.add('coney', 1.8, -17.4, 0);
      L.add('sightboat', -46, -46.2, -PI / 2, { y: W }); L.add('sightboat', -62, -83.6, PI / 2, { y: W });
    } });
  RP.sys.add('sights', { order: 41, init: function () { RP.City.on('tile', function (t) {
    var l = [], o = RP.Sets.get('sights'), q; [[-5.2, -13], [-5.2, -3], [-5, 12], [-3.2, 22], [-46, -50], [-34, -50]].forEach(function (u) { var p = RP.Sets.place(o, u); if (Math.floor(p.x / 256) * 256 === t.x0 && Math.floor(p.z / 256) * 256 === t.z0) l.push(p.x, 3.0, p.z, 2); }); if (!l.length) return; o = t.stLamps || new Float32Array(0); q = new Float32Array(o.length + l.length); q.set(o); q.set(l, o.length); t.stLamps = q;
  }); } });
})();
