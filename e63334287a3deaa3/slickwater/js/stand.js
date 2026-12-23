/*
 * Stand-ins, so the game can be played before every part has written its own. Each steps aside as soon as the real one is there: a file that
 * defines RP.map before this one loads, or registers a system of the same name (RP.sys.add('traffic' | 'crowd' | …)).
 *   RP.map      the small map's streets and ground, from RP.Roads and assets/city/map.png   (Screens)
 *   system 'traffic'   a few parked cars near you, to have something to drive     (Street life, Cars)
 *   system 'crowd'     a few people on the sidewalks                              (Street life)
 */
(function () {
  'use strict';
  var G = RP.G, M = RP.M;

  // ------------------------------------------------------------------ the small map: streets as shapes, grouped so only the near ones are drawn
  // 0 river 1 paved 2 street 3 park 4 lake 5 houses 6 taller 7 towers 8 pier 9 sports ground (tools/city/overview.js)
  var PAINT = ['#14304a', '#3a4252', '#5b6577', '#35573d', '#1f5674', '#4c566b', '#55607a', '#65719a', '#6d6150', '#5d5a45'], X0 = -1792, Z0 = -5376, PX = 4, W = 1664, H = 3136, CELL = 512;
  RP.sys.add('map0', {
    order: 89,
    load: function () {
      if (RP.map) return; var mm = { canvas: document.createElement('canvas'), x0: X0, z0: Z0, w: W * PX, h: H * PX, roads: [], squares: [], cells: {}, cell: 64 }; RP.map = { minimap: mm, spawns: [], rooms: [], vehicles: [] }; mm.canvas.width = mm.canvas.height = 4;
      return new Promise(function (ok, no) {
        var i = new Image(); i.onerror = function () { no(new Error('assets/city/map.png')); }; i.src = 'assets/city/map.png';
        i.onload = function () {
          var k = RP.touch ? 0.5 : 1, c = mm.canvas, x; c.width = W * k; c.height = H * k; x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(i, 0, 0, c.width, c.height);
          // the picture's own colours stand for numbers: paint them as the map wants them
          var KEY = ['14304a', '7f8490', 'aab0ba', '3f6b45', '2b5f7d', '4c566b', '5a6580', '6f7ca0', '8a7864', '7a6a52'], to = {}, D = x.getImageData(0, 0, c.width, c.height), U = new Uint32Array(D.data.buffer), hex = function (h) { h = parseInt(h, 16); return (0xff000000 | (h & 255) << 16 | h & 0xff00 | h >> 16) >>> 0; };
          KEY.forEach(function (h, j) { to[hex(h)] = hex(PAINT[j].slice(1)); }); for (var j = 0; j < U.length; j++) { var v = to[U[j]]; if (v) U[j] = v; } x.putImageData(D, 0, 0); ok();
        };
      });
    },
    init: function () {
      if (!RP.map || !RP.map.minimap || RP.map.minimap.roads.length) return; var by = {};
      RP.Roads.E.forEach(function (e) {
        if (e.kind === 'ramp' && e.w < 5) return; var w = Math.max(6, Math.round(e.w / 4) * 4), main = e.w > 15 || e.kind === 'deck' || e.kind === 'highway', P = e.P, key = Math.floor(P[0] / CELL) + ',' + Math.floor(P[1] / CELL) + ',' + w + (main ? 'm' : ''), r = by[key];
        if (!r) r = by[key] = { path: new Path2D(), w: w, main: main, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 };
        for (var i = 0; i < P.length; i += 2) { r.path[i ? 'lineTo' : 'moveTo'](P[i], P[i + 1]); r.x0 = Math.min(r.x0, P[i]); r.x1 = Math.max(r.x1, P[i]); r.z0 = Math.min(r.z0, P[i + 1]); r.z1 = Math.max(r.z1, P[i + 1]); }
      });
      RP.map.minimap.roads = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return (a.main ? 1 : 0) - (b.main ? 1 : 0) || a.w - b.w; });
    }
  });

  // ------------------------------------------------------------------ parked cars and people near you
  // the same street always has the same car in the same place (rnd from its number), until you drive it away
  function rnd(n) { n = Math.sin(n * 12.9898) * 43758.5453; return n - Math.floor(n); }
  var ME = 'stand', mine = [], t = 0, gone = {}, _p = {};
  function real(n) { var s = RP.sys.get(n); return s && s.by !== ME; }
  function parked() {
    var f = G.focus, V = RP.Vehicles, have = {}, types = Object.keys(V.TYPES).filter(function (k) { var y = V.TYPES[k]; return !y.water && !y.air && !y.rare; }), max = RP.touch ? 6 : 12;
    mine = mine.filter(function (v) {
      if (V.list.indexOf(v) < 0) return false; var d = Math.hypot(v.pos.x - f.x, v.pos.z - f.z); if (v.driver || v.dead || v.keep || v.used) { gone[v.slot] = 1; if (d < 200 || v.driver || v.keep) return true; }
      if (d > 150) { V.remove(v); return false; } have[v.slot] = 1; return true;
    });
    if (mine.length >= max) return; var L = RP.Roads.near(f.x, f.z, 95);
    for (var i = 0; i < L.length; i++) {
      var e = L[i].e; if (!e.park || e.kind !== 'street' || e.L < 34) continue;
      for (var s = 14; s < e.L - 14; s += 7) {
        var id = e.i * 100 + Math.floor(s / 7); if (have[id] || gone[id] || rnd(id) > 0.16) continue; var left = e.park === 1 || e.park === 3 && rnd(id + 0.5) < 0.5, pt = RP.Paint && RP.Paint.of(e), off = pt ? (left ? pt.pl : pt.pr) : left ? -(e.wl - 1.15) : e.wr - 1.15; RP.Roads.at(e, s, off, _p);
        if (Math.hypot(_p.x - f.x, _p.z - f.z) > 110 || !RP.Collide.ready(_p.x, _p.z)) continue; var v = V.spawn(types[Math.floor(rnd(id + 0.7) * types.length)], _p.x, _p.z, _p.yaw + (left && !e.f.length ? Math.PI : 0), null, _p.y); if (!v) continue;
        v.slot = id; v.keep = false; mine.push(v); return;                                  // (one at a time: building a car takes a while)
      }
    }
  }
  var people = [], pt = 0;
  function walkers() {
    var f = G.focus, max = RP.touch ? 4 : 9; people = people.filter(function (c) {
      if (G.civilians.indexOf(c) < 0) return false; if (Math.hypot(c.pos.x - f.x, c.pos.z - f.z) < 75) return true;
      ['civilians', 'ents'].forEach(function (k) { var i = G[k].indexOf(c); if (i >= 0) G[k].splice(i, 1); }); c.actor.dispose(); return false;
    });
    if (people.length >= max) return; var L = RP.Roads.near(f.x, f.z, 60), h = L[Math.floor(Math.random() * L.length)]; if (!h || h.e.kind !== 'street') return; var e = h.e, s = Math.random() * e.L, sd = Math.random() < 0.5 ? -(e.wl + 2.2) : e.wr + 2.2; RP.Roads.at(e, s, sd, _p);
    var d = Math.hypot(_p.x - f.x, _p.z - f.z); if (d > 60 || d < 14 && G.running && people.length > 2 || !RP.Collide.ready(_p.x, _p.z) || RP.W.blocked(_p.x, _p.y + 0.2, _p.z, 0.4, 1.5)) return;
    var c = RP.AI.spawnCiv({ x: _p.x, z: _p.z, y: RP.W.ground(_p.x, _p.z, _p.y + 1).y }, { wander: 26 }); if (c) people.push(c);
  }
  RP.Stand = {
    // called by main.js once every script is in: only then is it known who has written their own
    add: function () {
      if (!RP.sys.get('traffic')) RP.sys.add('traffic', { by: ME, order: 40, start: function () { t = 0; }, clear: function () { mine = []; gone = {}; }, step: function (dt) { if ((t -= dt) < 0) { t = 0.12; parked(); } } });
      if (!RP.sys.get('crowd')) RP.sys.add('crowd', { by: ME, order: 41, start: function () { pt = 0.5; }, clear: function () { people = []; }, step: function (dt) { if ((pt -= dt) < 0) { pt = 0.35; walkers(); } } });
    }
  };
})();
