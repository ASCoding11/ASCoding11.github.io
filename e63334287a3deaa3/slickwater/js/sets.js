/*
 * Outdoor sets the missions need (RP.Sets): places on real open ground that are always there, dressed, solid, and that do something.
 *
 *   RP.Sets.define('pound', { x, z, yaw, y, r, build(L, S), start(S, how), step(S, dt), on: { event: function (S, a, b) {} }, spots: { van: [x, z, yaw] }, area: [[x, z] ...] })
 *        L: the lot (kit.js), in the set's own frame · S: the set itself, for whatever it wants to remember
 *        flat: [[x, z] ...]: ground made level at 0.15 (give it a surface with L.slab)
 *        kerb: true: what is road in it stays road, so that the ground ends at a kerb you can drive up
 *        clear: [[x, z] ...]: the city's own trees, posts and parked cars stay out of there
 *   RP.Sets.get('pound')            { name, x, z, L, near, spot(name), ... } or null
 *   RP.Sets.spot('pound', 'van')    { x, z, yaw } in the world, for a car or a person
 *   RP.Sets.has(x, z, margin)       the name of the set that stands there: yards.js, traffic and parked cars keep out
 *
 * Sets stand from the start (they are only drawn, and only solid, near you), and every game, retry and mission finds them as built.
 */
(function () {
  'use strict';
  var Y = RP.Yard, M = RP.M, S = RP.Sets = { all: {}, list: [] }, NEAR = 230, FAR = 300;
  S.define = function (name, o) { o.name = name; o.area = o.area || [[-o.r, -o.r], [o.r, -o.r], [o.r, o.r], [-o.r, o.r]]; S.all[name] = o; S.list.push(o); return o; };
  S.get = function (n) { return S.all[n] || null; };
  function place(o, p) { var c = Math.cos(o.yaw), s = Math.sin(o.yaw); return { x: o.x + p[0] * c + p[1] * s, z: o.z + p[1] * c - p[0] * s, yaw: M.wrap(o.yaw + (p[2] || 0)) }; }
  S.place = place;
  S.spot = function (n, k) { var o = S.all[n], p = o && o.spots && o.spots[k]; if (!p) return null; var up = p[3] || 0; p = place(o, p); if (o.y > 1 || up) p.y = (o.y == null ? 0.15 : o.y) + up; return p; };   // (y only where it isn't the street)
  function local(o, x, z) { var c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - o.x, dz = z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }
  S.local = local;
  S.has = function (x, z, m) {
    m = m || 0; for (var i = 0; i < S.list.length; i++) { var o = S.list[i]; if (Math.abs(x - o.x) > o.r * 1.5 + m || Math.abs(z - o.z) > o.r * 1.5 + m) continue; var p = local(o, x, z), a = o.area, n = a.length, inn = false, d = 1e9; for (var j = 0, k = n - 1; j < n; k = j++) { var ax = a[j][0], az = a[j][1], bx = a[k][0], bz = a[k][1]; if ((az > p[1]) !== (bz > p[1]) && p[0] < (bx - ax) * (p[1] - az) / (bz - az) + ax) inn = !inn; var ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((p[0] - ax) * ex + (p[1] - az) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(p[0] - ax - ex * t, p[1] - az - ez * t)); } if (inn || d < m) return o.name; }
    return null;
  };
  // the ground under a set is made level (o.flat: a corner list like area): the map's lot and parking classes differ by a kerb's height
  RP.City.on('tile', function (t) {
    S.list.forEach(function (o) {
      if (!o.flat || Math.abs(t.x0 + 128 - o.x) > 128 + o.r * 1.5 || Math.abs(t.z0 + 128 - o.z) > 128 + o.r * 1.5) return; var a = o.flat, n = a.length, x0 = Math.max(0, Math.floor((o.x - o.r * 1.5 - t.x0) * 2)), x1 = Math.min(512, Math.ceil((o.x + o.r * 1.5 - t.x0) * 2)), z0 = Math.max(0, Math.floor((o.z - o.r * 1.5 - t.z0) * 2)), z1 = Math.min(512, Math.ceil((o.z + o.r * 1.5 - t.z0) * 2));
      for (var j = z0; j < z1; j++) for (var i = x0; i < x1; i++) { var k = t.kinds[j * 512 + i]; if (k > 17 || o.kerb && k === 0) continue; var p = local(o, t.x0 + (i + 0.5) / 2, t.z0 + (j + 0.5) / 2), inn = false; for (var q = 0, w = n - 1; q < n; w = q++) if ((a[q][1] > p[1]) !== (a[w][1] > p[1]) && p[0] < (a[w][0] - a[q][0]) * (p[1] - a[q][1]) / (a[w][1] - a[q][1]) + a[q][0]) inn = !inn; if (inn) t.kinds[j * 512 + i] = 3; }
    });
  });
  // o.clear: [[x, z] ...]: no trees, posts, lamps or parked cars of the city's own in there (before anybody else sees the tile); o.roof: the same for tanks, chimneys and dishes on the roofs
  RP.City.on('tile', function (t) {
    S.list.forEach(function (o) {
      if (!(o.clear || o.roof) || Math.abs(t.x0 + 128 - o.x) > 128 + o.r * 1.5 || Math.abs(t.z0 + 128 - o.z) > 128 + o.r * 1.5 || !t.props) return;
      for (var k in t.props) { var B = t.props[k], m = [], i, j, a = +k > 16 ? o.roof : o.clear, n = a && a.length; if (!a) continue; for (i = 0; i < B.length; i += 6) { var p = local(o, B[i], B[i + 2]), inn = false; for (var q = 0, w = n - 1; q < n; w = q++) if ((a[q][1] > p[1]) !== (a[w][1] > p[1]) && p[0] < (a[w][0] - a[q][0]) * (p[1] - a[q][1]) / (a[w][1] - a[q][1]) + a[q][0]) inn = !inn; if (!inn) for (j = 0; j < 6; j++) m.push(B[i + j]); } if (m.length < B.length) t.props[k] = new Float32Array(m); }
    });
  });
  var at = 0;
  RP.sys.add('sets', {
    order: 12.5,   // (after the pools have their models)
    init: function () {
      S.list.forEach(function (o) {
        o.spot = function (k) { return S.spot(o.name, k); }; var L = o.L = Y.lot('set ' + o.name, { x: o.x, z: o.z, yaw: o.yaw, y: o.y == null ? 0.15 : o.y });
        try { o.build(L, o); } catch (e) { console.error('set ' + o.name, e); } L.done();
        for (var e in o.on || {}) (function (e) { RP.on(e, function (a, b, c) { o.on[e](o, a, b, c); }); })(e);
      });
    },
    start: function (how) { S.list.forEach(function (o) { o.L.reset(); if (o.start) o.start(o, how); }); at = 0; },
    clear: function () { S.list.forEach(function (o) { o.L.reset(); if (o.start) o.start(o, 'clear'); }); },
    step: function (dt) {
      var f = RP.G && RP.G.player; if (f && --at <= 0) { at = 15; for (var i = 0; i < S.list.length; i++) { var o = S.list[i], d = Math.hypot(f.pos.x - o.L.mx, f.pos.z - o.L.mz) - o.L.r; if (d < NEAR) o.L.near(true); else if (d > FAR) o.L.near(false); } }
      for (i = 0; i < S.list.length; i++) { o = S.list[i]; if (o.L.on && o.step) o.step(o, dt); }
    }
  });
})();
