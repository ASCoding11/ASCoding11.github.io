/*
 * Streaming the city (RP.City): which 256 m tiles are in, and what they are made of. A worker (worker.js) fetches and
 * unpacks them; here they become meshes, walls to bump into and lists of props. Tiles come in nearest first, with those
 * ahead of you a little before those behind, two or three at a time so a frame never waits for one.
 *
 *   C.focus(p, vel)   every frame: where the player is and how fast they are going
 *   C.at(x, z)        the tile at a place, if it is in · C.height(x, z) how high the roof there is (0: open ground)
 *   C.on('tile', fn)  called with each tile as it comes in (props.js, collide.js); 'drop' as it goes
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, C = RP.City = { tiles: {}, count: 0, root: null };
  var DIR = 'assets/city/', TILE = 256, VERSION = 1, list = {}, asked = {}, nAsk = 0, W = null, subs = { tile: [], drop: [] }, ids = 0, wait = {};
  // how far whole tiles reach, and how far road paint is drawn (m), by quality
  var REACH = { low: [420, 90], medium: [900, 200], high: [1400, 320] };
  C.TILE = TILE;
  C.on = function (n, f) { subs[n].push(f); };
  C.key = function (x, z) { return Math.floor(x / TILE) + '_' + Math.floor(z / TILE); };
  C.at = function (x, z) { return C.tiles[Math.floor(x / TILE) + '_' + Math.floor(z / TILE)] || null; };
  C.height = function (x, z) { var t = C.at(x, z); if (!t) return 0; var i = Math.floor(x - t.x0), j = Math.floor(z - t.z0); return t.h[j * 256 + i] / 64; };

  C.init = function () {
    C.root = new T.Group(); C.root.name = 'city'; C.root.matrixAutoUpdate = false; R.scene.add(C.root); C.reach = REACH[R.qname] || REACH.medium;
    W = [0, 1].map(function () { var w = new Worker('js/city/worker.js?v=' + VERSION); w.onmessage = done; return w; });
    return fetch(DIR + 'tiles.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (l) { l.forEach(function (t) { list[t[0] + '_' + t[1]] = t; }); });
  };
  function ask(k) {
    var t = list[k], id = ++ids; asked[k] = id; wait[id] = k; nAsk++;
    W[id & 1].postMessage({ id: id, tx: t[0], tz: t[1], url: new URL(DIR + 't/' + k + '.bin?v=' + VERSION, document.baseURI).href, par: RP.Facade.PAR });
  }
  function done(ev) {
    var m = ev.data, k = wait[m.id]; delete wait[m.id]; nAsk--;
    if (asked[k] !== m.id) return; delete asked[k];
    if (m.error) { C.failed = (C.failed || 0) + 1; list[k].wait = performance.now() + 4000; console.warn('tile', k, m.error); return; }
    var q = list[k], t = { k: k, tx: q[0], tz: q[1], x0: q[0] * TILE, z0: q[1] * TILE, h: m.h, hf: m.hf, props: m.props, txt: m.txt, nb: m.nb, bI: m.bI, bC: m.bC, bH: m.bH, wallBuf: m.walls, meshes: [] };
    var cx = t.x0 + TILE / 2, cz = t.z0 + TILE / 2, top = 4, i; for (i = 0; i < m.bH.length; i++) if (m.bH[i] / 64 > top) top = m.bH[i] / 64;
    t.top = top; var tall = new T.Box3(new T.Vector3(-170, -3, -170), new T.Vector3(170, top + 3, 170)), flat = new T.Box3(new T.Vector3(-170, -3, -170), new T.Vector3(170, 1, 170));
    var g = t.group = new T.Group(); g.position.set(cx, 0, cz); g.updateMatrix(); g.matrixAutoUpdate = false; g.name = 'tile ' + k;
    var add = function (o) { g.add(o); t.meshes.push(o); return o; };
    if (m.walls.byteLength) t.walls = add(RP.Facade.mesh(m.walls, tall));
    if (m.roofs.n) t.roofs = add(RP.Ground.roofs(m.roofs, tall));
    if (m.ground.n) t.ground = add(RP.Ground.ground(m.ground, flat));
    if (m.marks.n) t.marks = add(RP.Ground.marks(m.marks, flat));
    C.root.add(g); g.updateMatrixWorld(true); C.tiles[k] = t; C.count++;
    subs.tile.forEach(function (f) { f(t); });
  }
  function drop(t) {
    subs.drop.forEach(function (f) { f(t); });
    C.root.remove(t.group); t.meshes.forEach(function (o) { var g = o.geometry; g.deleteAttribute('position'); g.index = o === t.walls ? null : g.index; g.dispose(); }); delete C.tiles[t.k]; C.count--;
  }
  function dist(k, x, z) { var t = list[k], dx = Math.max(t[0] * TILE - x, 0, x - (t[0] + 1) * TILE), dz = Math.max(t[1] * TILE - z, 0, z - (t[1] + 1) * TILE); return Math.hypot(dx, dz); }
  var last = 0;
  C.focus = function (p, v) {
    var x = p.x, z = p.z, r = C.reach[0], now = performance.now(), k, t;
    for (k in C.tiles) { t = C.tiles[k]; t.d = dist(k, x, z); if (t.marks) t.marks.visible = t.d < C.reach[1]; }
    if (now - last < 90) return; last = now;
    var ax = x + (v ? v.x * 3 : 0), az = z + (v ? v.z * 3 : 0), best = [], n = Math.ceil(r / TILE) + 1, cx = Math.floor(x / TILE), cz = Math.floor(z / TILE), i, j;
    for (k in C.tiles) if (C.tiles[k].d > r + TILE) { drop(C.tiles[k]); break; }
    for (j = cz - n; j <= cz + n; j++) for (i = cx - n; i <= cx + n; i++) {
      k = i + '_' + j; if (!list[k] || C.tiles[k] || asked[k] || (list[k].wait || 0) > now) continue;
      var d = dist(k, x, z); if (d < r) best.push([dist(k, ax, az) + d * 0.3, k, d]);
    }
    best.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 0; i < best.length && nAsk < (C.count < 9 ? 6 : 3); i++) ask(best[i][1]);
    C.missing = best.length + nAsk; C.nearMissing = best.filter(function (b) { return b[2] < 200; }).length;
    for (k in asked) if (dist(k, x, z) < 200) C.nearMissing++;
  };
  C.heights = function (tx, tz) { var t = C.tiles[tx + '_' + tz]; return t ? t.hf : null; };
})();
