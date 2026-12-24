/*
 * Parcel trailers behind some of the delivery riders (RP.Parcels): a tall box on two wheels, as wide as a bed, that runs after the electric bike of js/couriers.js
 * on a hitch behind its rear wheel and cuts the corners the way a trailer does. Built here from boxes and rounds; all of them are one draw call.
 * Take the bike and the trailer stays where it is; it goes when nobody looks.
 *
 *   RP.Parcels.list       [{ v: the bike or null, x, z, y, yaw, col, roll, box: in RP.W while you are near }]
 *   RP.Parcels.on(v)      hang one behind this bike
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, G = RP.G, X = RP.Parcels = { list: [] }, L = X.list, MAX = 6, HITCH = 0.86, POLE = 1.28, HX = 0.42, HZ = 0.64, TOP = 1.72, mesh = null, tick = 0, seen = {};
  var COL = ['#e8e4da', '#2f6b4f', '#d8a33a', '#e8e4da', '#3a5f8f', '#b5482f'];   // (no real company's)

  // along z, its nose at +z, the axle at 0; the box is white and takes the colour of the instance, the rest keeps its own
  function geometry() {
    var P = [], N = [], C = [], I = [];
    function face(a, b, c, d, n, k) { var i = P.length / 3; [a, b, c, d].forEach(function (p) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(k[0], k[1], k[2]); }); I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    function box(x, y, z, hx, hy, hz, k) {
      var a = x - hx, b = x + hx, c = y - hy, d = y + hy, e = z - hz, f = z + hz;
      face([a, c, f], [b, c, f], [b, d, f], [a, d, f], [0, 0, 1], k); face([b, c, e], [a, c, e], [a, d, e], [b, d, e], [0, 0, -1], k); face([b, c, f], [b, c, e], [b, d, e], [b, d, f], [1, 0, 0], k); face([a, c, e], [a, c, f], [a, d, f], [a, d, e], [-1, 0, 0], k); face([a, d, f], [b, d, f], [b, d, e], [a, d, e], [0, 1, 0], k); face([a, c, e], [b, c, e], [b, c, f], [a, c, f], [0, -1, 0], k);
    }
    // a wheel across x: tyre and a closed disc, so nobody sees whether it turns
    function wheel(x, y, z, r, h, k, hub) {
      var n = 16, i, s = x > 0 ? 1 : -1, b; for (i = 0; i < n; i++) { var u = i / n * Math.PI * 2, v = (i + 1) / n * Math.PI * 2, a = [Math.cos(u), Math.sin(u)], c = [Math.cos(v), Math.sin(v)], m = [Math.cos((u + v) / 2), Math.sin((u + v) / 2)]; face([x + h, y + a[1] * r, z + a[0] * r], [x - h, y + a[1] * r, z + a[0] * r], [x - h, y + c[1] * r, z + c[0] * r], [x + h, y + c[1] * r, z + c[0] * r], [0, m[1], m[0]], k); }
      [[r, k, 0], [r * 0.74, hub, 0.004]].forEach(function (q) { [s, -s].forEach(function (g) { b = P.length / 3; for (i = 0; i < n; i++) { var w = i / n * Math.PI * 2 * -g; P.push(x + g * (h + q[2]), y + Math.sin(w) * q[0], z + Math.cos(w) * q[0]); N.push(g, 0, 0); C.push(q[1][0], q[1][1], q[1][2]); } for (i = 1; i < n - 1; i++) I.push(b, b + i, b + i + 1); }); });
    }
    var W = [1, 1, 1], S = [0.86, 0.86, 0.86], D = [0.035, 0.037, 0.04], A = [0.32, 0.33, 0.34], R = [0.42, 0.015, 0.01], Y = [0.7, 0.38, 0.03], m = (TOP + 0.36) / 2, h = (TOP - 0.36) / 2;
    box(0, m, 0, HX, h, HZ, W);
    [-1, 1].forEach(function (x) { [-1, 1].forEach(function (z) { box(x * HX, m, z * HZ, 0.018, h + 0.012, 0.018, A); }); box(x * HX, 0.37, 0, 0.016, 0.026, HZ, A); box(x * HX, TOP, 0, 0.016, 0.016, HZ, A);   // corner posts and rails
      box(x * (HX + 0.004), 0.93, 0, 0.004, 0.012, HZ - 0.03, S); box(x * (HX + 0.004), 1.37, 0, 0.004, 0.012, HZ - 0.03, S); wheel(x * (HX + 0.075), 0.25, 0, 0.25, 0.026, D, A); box(x * (HX + 0.06), 0.53, 0, 0.055, 0.008, 0.24, D); box(x * 0.3, 0.52, -HZ - 0.022, 0.05, 0.03, 0.008, R); box(x * (HX + 0.006), 0.47, 0.5, 0.006, 0.022, 0.045, Y); });
    [-1, 1].forEach(function (z) { box(0, 0.37, z * HZ, HX, 0.026, 0.016, A); box(0, TOP, z * HZ, HX, 0.016, 0.016, A); });
    box(0, m, -HZ - 0.004, 0.006, h - 0.04, 0.004, D); [-1, 1].forEach(function (x) { [0.62, 1.46].forEach(function (y) { box(x * (HX - 0.02), y, -HZ - 0.012, 0.03, 0.045, 0.01, A); }); }); box(0.05, 1.02, -HZ - 0.025, 0.012, 0.13, 0.014, A); box(0, 0.68, -HZ - 0.008, HX - 0.05, 0.035, 0.003, Y);   // two doors, hinges, the bar of the lock, a reflecting strip
    box(0, 0.3, 0, 0.36, 0.03, HZ - 0.02, D); box(0, 0.25, 0, HX + 0.07, 0.016, 0.016, D); box(0.05, 0.36, (HZ + POLE) / 2, 0.018, 0.018, (POLE - HZ) / 2 + 0.03, D);   // floor, axle, the pole to the bike
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
  }
  X.geometry = geometry;
  function build() {
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });   // (only the box itself takes the colour, not its wheels and reflectors)
    m.onBeforeCompile = function (o) { o.vertexShader = o.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n if (color.r < 0.8) vColor.rgb = color.rgb;'); }; m.customProgramCacheKey = function () { return 'gb-parcels'; };
    mesh = new T.InstancedMesh(geometry(), m, MAX); mesh.setColorAt(0, new T.Color(1, 1, 1)); mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = !!RP.R.q.shadow; mesh.name = 'parcels'; RP.R.scene.add(mesh);
  }

  // ------------------------------------------------------------------ who has one: by day about every third rider; the same one keeps it
  function many() { var h = RP.Clock ? RP.Clock.h : 12; return h < 7.5 || h > 20.5 ? 0 : RP.R.qname === 'low' ? 1 : RP.R.qname === 'high' ? 3 : 2; }
  X.on = function (v) {
    if (L.length >= MAX || L.some(function (o) { return o.v === v; })) return null; var s = Math.sin(v.yaw), c = Math.cos(v.yaw), o = { v: v, x: v.pos.x - s * (HITCH + POLE), y: v.pos.y, z: v.pos.z - c * (HITCH + POLE), yaw: v.yaw, roll: 0, col: RP.col(COL[v.uid % COL.length]).clone(), box: null, t: 0 }; L.push(o); return o;
  };
  function drop(i) { var o = L[i]; if (o.box) RP.W.drop(o.box); L.splice(i, 1); }
  function choose() {
    var C = RP.Couriers && RP.Couriers.list, n = 0, i; if (!C) return; for (i = 0; i < L.length; i++) if (L[i].v) n++; for (i = 0; i < C.length; i++) { var v = C[i].v; if (seen[v.uid]) continue; var d = Math.hypot(v.pos.x - G.focus.x, v.pos.z - G.focus.z), eye = d < 130 && RP.Traffic && RP.Traffic.sees(v.pos.x, 1.2, v.pos.z); if (eye) continue; seen[v.uid] = 1; if (n < many() && (v.uid % 3 === 0 || n === 0 && C.length > 1) && X.on(v)) n++; }
  }
  function step(dt) {
    if (++tick % 20 === 0) choose(); var F = G.focus, V = RP.Vehicles.list;
    for (var i = L.length - 1; i >= 0; i--) {
      var o = L[i], v = o.v, d = Math.hypot(o.x - F.x, o.z - F.z);
      if (v) {
        if (V.indexOf(v) < 0) { drop(i); continue; } if (v.driver || v.dead || !v.rail) { o.v = v = null; }   // (taken, or knocked over: it stands)
        else {
          var hx = v.pos.x - Math.sin(v.yaw) * HITCH, hz = v.pos.z - Math.cos(v.yaw) * HITCH, x = hx - o.x, z = hz - o.z, l = Math.hypot(x, z); if (l > 4 || l < 0.05) { x = Math.sin(v.yaw); z = Math.cos(v.yaw); l = 1; }
          var was = o.yaw; o.yaw = Math.atan2(x, z); o.x = hx - x / l * POLE; o.z = hz - z / l * POLE; o.y = M.damp(o.y, v.pos.y, 10, dt); o.roll = M.damp(o.roll, M.clamp(M.wrap(o.yaw - was) / Math.max(dt, 0.001) * (v.v || 0) * 0.012, -0.05, 0.05), 5, dt);
        }
      }
      if (!v) { o.roll = M.damp(o.roll, 0, 5, dt); o.t = RP.Traffic && RP.Traffic.sees(o.x, 1.2, o.z) && d < 150 ? 0 : o.t + dt; if (o.t > 8 && d > 40 || d > 260) { drop(i); continue; } }
      if (d < 60) { if (!o.box) o.box = RP.W.addBox({ x: o.x, z: o.z, y0: o.y + 0.05, y1: o.y + TOP, hx: HX + 0.06, hz: HZ, yaw: o.yaw, mat: 'metal', cover: true, dyn: true, kind: 'street' }); else if (v) RP.W.shift(o.box, o.x, o.z, o.yaw, o.y + 0.05, o.y + TOP); } else if (o.box) { RP.W.drop(o.box); o.box = null; }
    }
  }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
  function draw() {
    if (!mesh) return; var n = 0, cam = RP.R.camera.position; for (var i = 0; i < L.length; i++) {
      var o = L[i], v = o.v, x = o.x, z = o.z, y = o.y, a = o.yaw; if (Math.abs(x - cam.x) + Math.abs(z - cam.z) > 260) continue;
      if (v && v.rpos) { x += v.rpos.x - v.pos.x; y += v.rpos.y - v.pos.y; z += v.rpos.z - v.pos.z; }   // (between two steps it goes on with the bike)
      _q.setFromEuler(_e.set(0, a, o.roll, 'YXZ')); mesh.setMatrixAt(n, _m.compose(_p.set(x, y, z), _q, ONE)); mesh.setColorAt(n++, o.col);
    } mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  RP.sys.add('parcels', { order: 43.2, init: build, clear: function () { while (L.length) drop(0); seen = {}; }, step: step, frame: draw });
})();
