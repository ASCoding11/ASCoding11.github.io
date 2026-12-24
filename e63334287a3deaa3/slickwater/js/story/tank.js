/*
 * Fenn's water tank (RP.Story.tank), on her roof at the corner of Bayard Street (js/sets/roofs.js, 'noodle'): dry since 1987, and the best reception in Chinatown. Slow Tail stands
 * it there for as long as it runs.
 *   K.tank.on(mm)     it stands      K.tank.at(name)   ladder (its foot, facing it) · fenn (beside it, once she is out) · pete (where the stairs come up)
 * Without a picture (the tests' stand-in for the world) there are only the places.
 */
(function () {
  'use strict';
  var K = RP.Story, Y = RP.Yard, A = K.tank = {}, HOME = { x: 1266.52, z: 4659.42, yaw: 0.1566, y: 0.15 }, F = 16.97, X = -6.5, Z = -3.9;
  var AT = { ladder: [X, Z - 2.05, 0], fenn: [X + 1.5, Z - 1.9, -2.2], pete: [-4.9, -8.3, -0.6] };
  if (Y && Y.make && Y.make.def) {
    var mk = Y.make, G3 = RP.Shape, bar = mk.bar, box = mk.box, OLD = Y.rgb('#6d5138'), HOOP = Y.rgb('#3a3f3e'), ROOF = Y.rgb('#4c4a45');
    var body = function (g) { G3.lathe(g, 0, 0, [[1.3, 0.95], [1.24, 3.35]], 18, OLD, 'wood'); G3.lathe(g, 0, 0, [[1.46, 3.33], [0.08, 4.1], [0, 4.12]], 18, ROOF, 'wood'); };
    mk.def('fenntank', [function (g) {
      body(g); [1.12, 1.45, 1.85, 2.35, 2.95].forEach(function (y) { var r = 1.315 - (y - 0.95) * 0.025; G3.lathe(g, 0, 0, [[r, y], [r + 0.012, y + 0.02], [r, y + 0.045]], 18, HOOP, 'steel'); });
      [-0.82, 0.82].forEach(function (x) { box(g, x, 0.84, 0, 0.16, 0.2, 2.5, HOOP, 'paint'); [-0.82, 0.82].forEach(function (z) { bar(g, [x, 0, z], [x, 0.8, z], 0.06, 6, HOOP); }); });
      [-0.24, 0.24].forEach(function (x) { bar(g, [x, 0, -1.55], [x, 3.75, -1.36], 0.022, 5, HOOP); }); for (var i = 0; i < 11; i++) bar(g, [-0.24, 0.3 + i * 0.31, -1.54 + i * 0.016], [0.24, 0.3 + i * 0.31, -1.54 + i * 0.016], 0.016, 4, HOOP);
      box(g, 0, 3.62, -0.86, 0.72, 0.06, 0.62, OLD, 'wood', 0); bar(g, [0.5, 3.4, 0.2], [0.62, 5.7, 0.24], 0.016, 5, mk.GALV); [4.7, 5.1, 5.45].forEach(function (y, i) { bar(g, [0.55 - 0.42 + i * 0.08, y, 0.22], [0.6 + 0.42 - i * 0.08, y, 0.22], 0.01, 4, mk.GALV); });   // (a hatch, and an aerial through the roof)
    }, body], [70, 260], { rad: 2.6, cy: 2.2, cast: 1 }, { hx: 1.15, hz: 1.15, h: 3.6, mat: 'wood', cover: true });
  }
  function base() { var r = RP.Sets && RP.Sets.spot && RP.Sets.spot('noodle', 'roof'); return r || null; }
  A.on = function (mm) { mm.lots = mm.lots || []; if (!Y || !Y.lot || mm.lots.some(function (l) { return l.id === 'tank'; })) return; try { var L = Y.lot('story tank', HOME); L.add('fenntank', X, Z, 0, { y: F }); L.done(); L.near(true); L.id = 'tank'; mm.lots.push(L); } catch (e) { console.error(e); } };
  A.at = function (n) { var r = base(), q = AT[n], c = Math.cos(HOME.yaw), s = Math.sin(HOME.yaw); if (!r) return K.spot('noodle.roof', { x: 1244, z: 4640 }, 12, 5.5); return { x: HOME.x + q[0] * c + q[1] * s, y: r.y, z: HOME.z - q[0] * s + q[1] * c, yaw: q[2] + HOME.yaw }; };
})();
