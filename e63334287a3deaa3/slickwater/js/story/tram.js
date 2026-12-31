/*
 * A ride in the tram to Roosevelt Island (RP.Story.tram), for a scene in mid-air. The city's own cabins (js/transit.js) are solid shells with dark
 * glass; this takes one of them, hides it and hangs an open one with a floor in its place, which follows it along the cable and carries whoever
 * is in it. You can walk about in it and look out; you can't fall out.
 *
 *   A.on(x)      the first cabin sets off at x (1402 Manhattan, 1582 the first tower, 1900 the second, 2260 the third, 2337 the island), going east
 *   A.at(name)   a spot in it: me mara odell nell (null: the middle)      A.x  how far it is      A.off()  away, and the city has its cabin back
 *   A.shot(from, to, fov)   the story's camera, riding along: both are [east, up, south] from the middle of the floor; A.shot() gives the view back
 *
 * Without a picture (the tests' stand-in for the world) only the spots are there.
 */
(function () {
  'use strict';
  var K = RP.Story, A = K.tram = { x: 0, riding: false }, L = 6.4, WD = 3.4, DOWN = 0.5, cab = null, g = null, geo = null, mat = null, boxes = [], was = { x: 0, y: 0, z: 0 };
  var SPOT = { me: [-1.9, 0.5, 1.4], mara: [-0.5, -0.8, 0.6], odell: [1.3, 0.55, -1.6], nell: [1.9, -0.7, -1.2] };
  function real() { return !!(RP.R && RP.R.scene && RP.W && RP.W.addBox && typeof THREE !== 'undefined' && RP.Transit && RP.Transit.cabins.length); }
  function pos() { return cab ? { x: cab.x, y: cab.y - DOWN, z: cab.z } : { x: 1500, y: 40, z: -1200 }; }
  A.at = function (n) { var p = pos(), s = SPOT[n] || [0, 0, 1.57]; return { x: p.x + s[0], y: p.y, z: p.z + s[1], yaw: s[2] }; };

  function off(q) { return function () { var p = pos(); return { x: p.x + q[0], y: p.y + q[1], z: p.z + q[2] }; }; }
  A.shot = function (from, to, fov) { if (from) K.shot(off(from), off(to), fov); else K.shot(null); };

  // everything of the cabin as one mesh: boxes [x, y, z, size x, y, z, colour], y from the floor up
  function build() {
    var B = [], RED = '#b5241f', DARK = '#2b2e33', PALE = '#d8d5cc', i, hx = L / 2, hz = WD / 2; function b(x, y, z, sx, sy, sz, c) { B.push([x, y, z, sx, sy, sz, c]); }
    b(0, -0.14, 0, L, 0.14, WD, '#54585c'); b(0, -0.3, 0, L * 0.94, 0.16, WD * 0.88, DARK); b(0, 2.34, 0, L, 0.1, WD, PALE); b(0, 2.44, 0, L * 0.96, 0.26, WD * 0.9, RED);
    [-1, 1].forEach(function (s) {
      b(0, 0, s * hz, L, 0.86, 0.07, RED); b(0, 0.86, s * hz, L, 0.05, 0.11, DARK); b(0, 2.1, s * hz, L, 0.26, 0.07, RED); b(s * hx, 0, 0, 0.07, 0.86, WD, RED); b(s * hx, 0.86, 0, 0.11, 0.05, WD, DARK); b(s * hx, 2.1, 0, 0.07, 0.26, WD, RED);
      for (i = 0; i <= 4; i++) b(-hx + i * L / 4, 0.86, s * hz, 0.08, 1.3, 0.08, DARK); b(s * hx, 0.86, 0, 0.08, 1.3, 0.08, DARK); b(0, 2.02, s * 0.75, L * 0.86, 0.035, 0.035, '#c9ccc8'); for (i = -2; i <= 2; i++) b(i * 1.3, 2.02, s * 0.75, 0.03, 0.34, 0.03, '#c9ccc8');
      b(s * (hx - 0.3), 0.42, 0, 0.42, 0.06, WD * 0.74, '#8d9296'); b(s * (hx - 0.3), 0, 0, 0.3, 0.42, WD * 0.6, DARK); b(s * 0.9, 2.7, 0, 0.14, 4.6, 0.14, DARK); b(0, 2.3, s * 0.55, L * 0.7, 0.035, 0.16, '#fff3d8');
    }); b(0, 7.1, 0, 3, 0.3, 0.5, DARK); [-1, 1].forEach(function (s) { b(0, 7.3, s * 2.2, 6.2, 0.3, 0.3, DARK); b(s * 1.3, 7.1, 0, 0.34, 0.3, 4.6, DARK); });
    var P = [], N = [], C = [], col = new THREE.Color(); B.forEach(function (q) { var u = new THREE.BoxGeometry(q[3], q[4], q[5]), p = u.attributes.position, n = u.attributes.normal, ix = u.index, k; col.set(q[6]).multiplyScalar(0.55); for (k = 0; k < ix.count; k++) { var v = ix.getX(k); P.push(p.getX(v) + q[0], p.getY(v) + q[1] + q[4] / 2, p.getZ(v) + q[2]); N.push(n.getX(v), n.getY(v), n.getZ(v)); C.push(col.r, col.g, col.b); } u.dispose(); });
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 }); g = new THREE.Mesh(geo, mat); g.name = 'story-tram'; g.castShadow = g.receiveShadow = true; g.frustumCulled = false; RP.R.scene.add(g);
  }
  // what is felt: the floor, and four walls as high as the ceiling
  var SOLID = [[0, 0, L / 2, WD / 2, -0.8, 0], [0, WD / 2, L / 2, 0.1, 0, 2.4], [0, -WD / 2, L / 2, 0.1, 0, 2.4], [L / 2, 0, 0.1, WD / 2, 0, 2.4], [-L / 2, 0, 0.1, WD / 2, 0, 2.4]];
  function shift(p) { boxes.forEach(function (b, i) { var q = SOLID[i]; RP.W.shift(b, p.x + q[0], p.z + q[1], 0, p.y + q[4], p.y + q[5]); }); }
  function riders() { var o = [RP.G.player], mm = K.now, k; if (mm) for (k in mm.men) o.push(mm.men[k]); return o; }
  function move() {
    var p = pos(), dx = p.x - was.x, dy = p.y - was.y, dz = p.z - was.z; if (cab.box) cab.box.nocol = cab.box.see = true; shift(p); g.position.set(p.x, p.y, p.z);
    riders().forEach(function (e) { if (!e || !e.pos || e.car || e.vehicle) return; if (Math.abs(e.pos.x - was.x) > L / 2 + 0.6 || Math.abs(e.pos.z - was.z) > WD / 2 + 0.6 || Math.abs(e.pos.y - was.y) > 2.5) return; e.pos.x += dx; e.pos.z += dz; e.pos.y = p.y; if (e.vel && e.vel.y < 0) e.vel.y = 0; if (dy < 0) e.air = 0; });
    was = p; A.x = p.x;
  }
  A.on = function (x) {
    A.off(); A.x = x; A.riding = true; if (!real()) return; cab = RP.Transit.cabins[0]; cab.x = x; cab.dir = 1; cab.wait = 0; cab.v = 6; cab.was = 6; RP.Transit.settle && RP.Transit.settle(cab); build(); was = pos();
    boxes = SOLID.map(function (q) { return RP.W.addBox({ x: was.x + q[0], z: was.z + q[1], y0: was.y + q[4], y1: was.y + q[5], hx: q[2], hz: q[3], yaw: 0, mat: 'metal', see: true, dyn: true, kind: 'room' }); }); shift(was);
  };
  A.off = function () { A.riding = false; if (boxes.length) { RP.W.drop(boxes); boxes = []; } if (g) { RP.R.scene.remove(g); geo.dispose(); mat.dispose(); g = null; } if (cab) { if (cab.box) cab.box.nocol = cab.box.see = false; if (cab.mesh) cab.mesh.visible = true; } cab = null; };
  RP.sys.add('storyTram', { order: 89, clear: A.off, step: function () { if (cab) move(); }, frame: function () { if (cab && cab.mesh) cab.mesh.visible = false; } });
})();
