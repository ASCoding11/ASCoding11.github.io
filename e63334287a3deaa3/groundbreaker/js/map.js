/*
 * The one map all five chapters are played on (GB.Map): Verrano, a port. North is +z, the sea is at -z.
 *
 *   Map.build(level, { flyover, bridge, statue, cars, trees, broken: [[x, z, r]], skip: {'i,j': 1} })     Map.at(i, j) corner of a block      Map.street('x' | 'z', n) middle of a street
 *   old town along the sea (rows 0-2), brick to the west, glass in the middle and east, the rest in between. 800 x 640 m, 100 blocks
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, W = GB.W, V3 = T.Vector3, N = GB.Map = { x0: -400, z0: -320, nx: 10, nz: 10, sea: -384 }, at = GB.Bits.at, bx = function (w, h, d) { return new T.BoxGeometry(w, h, d); }, L = GB.Town.col;
  N.bounds = { x0: -1100, x1: 1100, z0: -1500, z1: 700 };
  N.at = function (i, j) { return { x: -400 + i * 80, z: -320 + j * 64 }; }; N.street = function (a, n) { return a === 'x' ? -408 + n * 80 : -328 + n * 64; };
  N.statue = new V3(32, 0, -104); N.depot = new V3(-288, 0, -168); N.terrace = new V3(-100, 22, -236); N.lantern = new V3(-48, 0, 88); N.fire = new V3(80, 0, -8);
  function kind(i, j) { if (i === 5 && j === 3) return 'plaza'; if (i === 1 && j === 2) return 'yard'; if (i === 3 && j === 7 || i === 7 && j === 1) return 'park'; if (i === 4 && j === 6) return 'lantern'; if (j < 3) return 'old'; if (i < 3) return 'brick'; if (i >= 5 && i <= 8 && j >= 4 && j <= 7) return 'tall'; return j > 7 ? (i < 6 ? 'brick' : 'mid') : 'mid'; }
  N.build = function (l, o) {
    o = o || {}; GB.City.reset(); GB.Bits.reset(); var R = M.rng(21), root = l.root, geos = [], blocks;
    function solid(x, y0, y1, z, hx, hz, c, more) { geos.push([bx(hx * 2, y1 - y0, hz * 2), at(x, (y0 + y1) / 2, z), c]); W.addBox(Object.assign({ x: x, z: z, hx: hx, hz: hz, y0: y0, y1: y1, mat: 'stone' }, more || {})); } N.solid = solid; N.deco = function (g, m, c) { geos.push([g, m, c]); };
    var lay = { x0: N.x0, z0: N.z0, nx: 10, nz: 10, seed: 21, cars: o.cars == null ? 2 : o.cars, trees: o.trees == null ? .42 : o.trees, sea: N.sea, size: 1900, kind: function (i, j) { var k = kind(i, j); if (o.skip && o.skip[i + ',' + j]) return 'none'; if (k === 'yard') return function () {}; if (k === 'lantern') return function (x, z, r) { lantern(x, z, r, o); }; return k; } };
    blocks = GB.Town.lay(lay); blocks.forEach(function (b) { if (typeof b.kind === 'function') b.g = 0; });
    // Gran's house: four floors in the old town, a flat roof with a table on it
    GB.City.list = GB.City.list.filter(function (b) { return !(b.x < N.terrace.x + 12 && b.x + b.w > N.terrace.x - 12 && b.z < N.terrace.z + 10 && b.z + b.d > N.terrace.z - 10); });
    N.house = GB.City.add({ x: -112, z: -256, nx: 5, nz: 5, ny: 6, y0: 0, style: 0, col: L('#fff0cf'), roof: L('#c96f4f'), props: [], tough: o.house ? 9 : 0 }); N.terrace.set(-102, 21.6, -246);
    // the terrace: a table, two chairs, the pot, washing on a line, geraniums
    (function (t) { var y = t.y, W2 = [.62, .36, .20]; solid(t.x, y + .70, y + .78, t.z, .9, .6, W2); [[-.8, -.5], [.8, -.5], [-.8, .5], [.8, .5]].forEach(function (q) { geos.push([bx(.07, .7, .07), at(t.x + q[0], y + .35, t.z + q[1]), W2]); }); [-1, 1].forEach(function (s) { geos.push([bx(.46, .06, .46), at(t.x + s * 1.35, y + .46, t.z), [.20, .42, .36]], [bx(.05, .5, .46), at(t.x + s * 1.57, y + .72, t.z), [.20, .42, .36]], [bx(.4, .44, .4), at(t.x + s * 1.35, y + .22, t.z), [.17, .34, .30]]); }); geos.push([new T.CylinderGeometry(.19, .16, .24, 12), at(t.x, y + .90, t.z + .1), [.80, .24, .16]], [new T.CylinderGeometry(.20, .20, .03, 12), at(t.x, y + 1.03, t.z + .1), [.90, .86, .76]]); [-1, 1].forEach(function (s) { geos.push([new T.CylinderGeometry(.13, .08, .07, 10), at(t.x + s * .55, y + .81, t.z - .1), [.96, .92, .82]]); });
      geos.push([bx(.08, 2.4, .08), at(t.x - 6, y + 1.2, t.z + 5), [.8, .78, .7]], [bx(.08, 2.4, .08), at(t.x + 6, y + 1.2, t.z + 5), [.8, .78, .7]], [bx(12, .03, .03), at(t.x, y + 2.3, t.z + 5), [.9, .88, .8]]); [[-4.4, 1.3, .5, '#e2492f'], [-2.7, 1.1, .8, '#fff0cf'], [-.8, 1.5, .6, '#2f7f8c'], [1.4, 1.2, .9, '#f2b134'], [3.4, 1.6, .5, '#fff0cf']].forEach(function (c) { geos.push([bx(c[1], .9 + c[2] * .5, .03), at(t.x + c[0], y + 2.28 - (.9 + c[2] * .5) / 2, t.z + 5), L(c[3])]); });
      for (var i = 0; i < 7; i++) { geos.push([bx(.34, .3, .34), at(t.x - 8.4 + i * 2.8, y + .15, t.z - 8.6), [.72, .34, .20]], [new T.IcosahedronGeometry(.3, 0), at(t.x - 8.4 + i * 2.8, y + .48, t.z - 8.6), i % 2 ? [.86, .20, .24] : [.26, .50, .24]]); } geos.push([bx(4, 2.8, 3.4), at(t.x + 7, y + 1.4, t.z + 7.4), [.97, .90, .76]], [bx(1.1, 2.1, .06), at(t.x + 7, y + 1.05, t.z + 5.68), [.18, .42, .40]]); W.addBox({ x: t.x + 7, z: t.z + 7.4, hx: 2, hz: 1.7, y0: y, y1: y + 2.8, mat: 'stone' }); })(N.terrace);
    // the yard of the bus depot, and the condemned block next door
    var d = N.at(1, 2); solid(d.x + 32, 0, 6.5, d.z + 43, 26, 5, [.86, .80, .66]); [-1, 0, 1].forEach(function (k) { geos.push([bx(11, 5, .3), at(d.x + 32 + k * 15, 2.5, d.z + 37.9), [.22, .30, .42]]); }); geos.push([bx(53, .8, 11), at(d.x + 32, 6.9, d.z + 43), [.86, .46, .28]]); if (!o.nobus) { GB.Bits.car(d.x + 10, d.z + 22, .1, L('#f2b134'), 3); GB.Bits.car(d.x + 18, d.z + 22, .1, L('#f2b134'), 3); }
    if (o.flyover) flyover(solid, geos); bridge(solid, geos, o.bridge || {});
    if (o.statue !== false) { solid(32, 0, 1.2, -104, 5, 5, [.80, .74, .64]); solid(32, 1.2, 5.4, -104, 2.2, 2.2, [.86, .80, .70]); geos.push([bx(5.2, .5, 5.2), at(32, 5.5, -104), [.74, .68, .58]]); }
    // a headland across the water with a lighthouse, and hills behind the town
    function hill(x, z, r, h, c) { var g = new T.ConeGeometry(r, h, 9, 3), p = g.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) < h / 2 - 1) { p.setX(i, p.getX(i) * (.84 + .3 * M.hash2(Math.round(p.getX(i)) + x, Math.round(p.getZ(i))))); p.setZ(i, p.getZ(i) * (.84 + .3 * M.hash2(Math.round(p.getZ(i)), Math.round(p.getX(i)) + z))); } g.computeVertexNormals(); geos.push([g.toNonIndexed ? g : g, at(x, h / 2 - 6, z), c]); }
    [[-1500, 1300, 620, 260], [-800, 1650, 760, 330], [100, 1800, 840, 300], [900, 1600, 700, 380], [1600, 1200, 640, 280], [-1800, 500, 600, 210], [1900, 300, 660, 240], [-1700, -300, 420, 130], [1750, -350, 440, 150]].forEach(function (h, i) { hill(h[0], h[1], h[2], h[3], i % 2 ? [.30, .52, .27] : [.38, .56, .26]); });
    solid(-88, -8, 8.4, -930, 90, 70, [.72, .58, .42]); hill(-150, -960, 90, 60, [.36, .54, .27]); solid(-60, 8.4, 40, -950, 4, 4, [.95, .92, .84]); geos.push([bx(9, 1.2, 9), at(-60, 40.4, -950), [.85, .28, .18]], [bx(5, 4.5, 5), at(-60, 43, -950), [.95, .82, .45]], [new T.ConeGeometry(4.4, 4, 6), at(-60, 47, -950), [.85, .28, .18]]);
    // the sea front: a low wall and awnings
    for (var i = 0; i < 24; i++) { var x = -390 + i * 34; if (Math.abs(x + 88) < 20) continue; if (i % 3 === 0) { geos.push([bx(6, .2, 5), at(x, 3, -352, .08), CAR(i)], [bx(.12, 3, .12), at(x - 2.6, 1.5, -354.2), [.9, .88, .8]], [bx(.12, 3, .12), at(x + 2.6, 1.5, -354.2), [.9, .88, .8]], [bx(5, 1, 1.4), at(x, .5, -350.4), [.72, .42, .26]]); } }
      (o.clear || []).forEach(function (q) { GB.Bits.cars.forEach(function (c) { if (Math.hypot(c.p.x - q[0], c.p.z - q[1]) < q[2]) { c.gone = true; if (c.box) c.box.gone = 1; c.p.y = -20; } }); });
    (o.before || function () {})(l, solid); N.g = GB.Town.ground(root, lay); N.g.geometry.dispose(); var gp = new T.PlaneGeometry(3800, 2600); gp.rotateX(-Math.PI / 2); N.g.geometry = gp; N.g.position.set(0, 0, N.sea + 1300); var gg = GB.Bits.geo(geos), me = new T.Mesh(gg, GB.Ink.vcol()); me.castShadow = me.receiveShadow = true; me.name = 'town'; root.add(me); quay(root);
    
     GB.City.build(root); GB.Bits.build(root); return N;
  };
  function CAR(i) { return GB.Town.CARS[i % 8]; }
  function quay(root) { var g = new T.PlaneGeometry(3800, 14, 1, 1); g.rotateX(-Math.PI / 2 + .19); var m = new T.Mesh(g, GB.Ink.plain('#e6c98c')); m.position.set(0, -1.33, N.sea - 6.8); m.receiveShadow = true; root.add(m); }
  // Lantern Street: one side has come down (chapter 2). Otherwise an ordinary block
  function lantern(x, z, r, o) { var H = GB.Town.house; H(x, z, 4, 4, 5, 'old', r); if (!o.lantern) { H(x + 16, z, 5, 4, 5, 'old', r); H(x + 36, z, 4, 4, 4, 'mid', r); } H(x + 52, z, 3, 4, 5, 'old', r); H(x, z + 28, 5, 5, 6, 'mid', r); H(x + 20, z + 32, 6, 4, 4, 'old', r); H(x + 44, z + 28, 5, 5, 5, 'mid', r); }
  // the flyover: a road on legs down the middle of the ninth street
  function flyover(solid, geos) { var x = N.street('x', 7), y = 14; N.fly = { x: x, y: y, z0: -190, z1: 150 }; for (var z = -190; z < 150; z += 20) { if (z === -10) { N.gap = z + 10; } solid(x, y - 1.6, y, z + 10, 6, 10, [.70, .68, .70]); geos.push([bx(11.4, .06, 20), at(x, y + .02, z + 10), [.25, .25, .33]], [bx(.2, .08, 9), at(x, y + .03, z + 10), [.86, .84, .76]]); [-1, 1].forEach(function (s) { if (z === -10 && s > 0) return; solid(x + s * 5.8, y, y + .95, z + 10, .22, 10, [.86, .82, .74]); }); if ((z + 190) % 40 === 0) { solid(x, 0, y - 1.6, z + 2, 1.5, 1.5, [.74, .72, .72]); geos.push([bx(10, 1.4, 3.4), at(x, y - 2.2, z + 2), [.70, .68, .70]]); } } }
  // the Alta bridge: from the end of the fifth street across to the headland
  function bridge(solid, geos, o) {
    var x = -88, y = 8.4, z0 = -384, z1 = -862; N.bridge = { x: x, y: y, z0: z0, z1: z1, w: 9 }; if (o.none) return; var RD = [.86, .34, .22], ST = [.72, .70, .72];
    W.addBox({ x: x, z: -358, hx: 8, hz: 28, y0: 0, y1: y, mat: 'stone', ramp: [y, 0] }); var g = bx(16, .5, 58), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var yy = p.getZ(i) > 0 ? .2 : y; p.setY(i, p.getY(i) > 0 ? yy : -.5); } g.computeVertexNormals(); geos.push([g, at(x, 0, -358), ST]);
    N.decks = []; for (var z = z0; z > z1; z -= 24) { solid(x, y - 1.4, y, z - 12, 8, 12.05, ST, { deck: 1 }); geos.push([bx(13, .06, 24), at(x, y + .02, z - 12), [.25, .25, .33]], [bx(.2, .08, 10), at(x, y + .03, z - 12), [.86, .84, .76]]); [-1, 1].forEach(function (s) { solid(x + s * 7.7, y, y + 1.1, z - 12, .2, 12, RD); }); }
    [-500, -746].forEach(function (z) { [-1, 1].forEach(function (s) { solid(x + s * 9.2, -8, 62, z, 1.3, 2, RD); }); [22, 40, 59].forEach(function (h) { solid(x, h, h + 3, z, 8, 1.3, RD); }); });
    var pts = [[-384, 9], [-500, 60], [-623, 17], [-746, 60], [-862, 9]]; [-1, 1].forEach(function (s) { for (var k = 0; k < 4; k++) { var a = pts[k], b = pts[k + 1], n = 6; for (var i = 0; i < n; i++) { var f = function (u) { var m = k === 1 ? u * (2 - u) : k === 2 ? u * u : k === 0 ? u : u; return a[1] + (b[1] - a[1]) * m; }, u0 = i / n, u1 = (i + 1) / n, za = a[0] + (b[0] - a[0]) * u0, zb = a[0] + (b[0] - a[0]) * u1, ya = f(u0), yb = f(u1), L2 = Math.hypot(zb - za, yb - ya); if (o.cut && k > 0 && k < 3) continue; geos.push([bx(.42, .42, L2 + .3), at(x + s * 9.2, (ya + yb) / 2, (za + zb) / 2, Math.atan2(yb - ya, za - zb), 0, 0), RD]); if (i) geos.push([bx(.12, ya - y, .12), at(x + s * 9.2, (ya + y) / 2, za), RD]); } } });
  }
})();
