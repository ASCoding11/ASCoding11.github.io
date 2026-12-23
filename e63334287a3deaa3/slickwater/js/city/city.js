/*
 * Streaming the city (RP.City): which 256 m tiles are in, and what they are made of. A worker (worker.js) fetches and
 * unpacks them; here they become meshes, walls to bump into and lists of props. Tiles come in nearest first, with those
 * ahead of you a little before those behind, two or three at a time so a frame never waits for one.
 *
 *   C.focus(p, vel)   every frame: where the player is and how fast they are going
 *   C.at(x, z)        the tile at a place, if it is in · C.height(x, z) how high the roof there is (0: open ground)
 *   C.floor(x, z)     how high the ground is that people walk on there · C.kind(x, z) what it is (GROUND below; 255: water, or
 *                     under a building)
 *   C.building(x, z)  { t: its tile, b: its number in it, style, top } of the building that stands there, or null
 *   C.on('tile', fn)  called with each tile as it comes in (props.js, collide.js); 'drop' as it goes
 *   C.cut(id, x, z, r)  the buildings whose middle is within r metres are left out from now on (a hand-made one stands there).
 *                     Before the tile comes in if you can: a tile that is already in is fetched again. C.uncut(id)
 *   C.cutAt(id, x, z)   the same for the one building that stands at a place (its tile must be in)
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
  C.GROUND = ['road', 'sidewalk', 'curb', 'lot', 'grass', 'path', 'plaza', 'parking', 'median', 'pier', 'court', 'dirt', 'turf', 'playground', 'pool', 'lake', 'track', 'boardwalk'];
  var FLOOR = [0, .15, .15, .15, .15, .15, .15, .02, .15, .15, .15, .15, .15, .15, .05, -.35, .15, .15];   // (GY in worker.js)
  C.kind = function (x, z) { var t = C.at(x, z); if (!t) return 255; return t.kinds[Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2)]; };
  C.floor = function (x, z) { var t = C.at(x, z); if (!t) return 0; var i = Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2), k = t.kinds[i]; if (k < 18) return FLOOR[k]; return t.h[Math.floor(z - t.z0) * 256 + Math.floor(x - t.x0)] ? 0.15 : -2.5; };
  C.building = function (x, z) {
    var t = C.at(x, z), n, i, j, r, b, at, I, inn; if (!t) return null;
    for (n = 0; n < 9; n++) {   // (a building belongs to the tile its middle is in: it may reach out of that one into this)
      var u = n ? C.tiles[(t.tx + n % 3 - 1) + '_' + (t.tz + Math.floor(n / 3) - 1)] : t; if (n === 4) u = C.tiles[(t.tx - 1) + '_' + (t.tz - 1)]; if (!u || !u.wallBuf.byteLength) continue;
      I = new Int16Array(u.wallBuf); var px = (x - u.x0 - TILE / 2) * 64, pz = (z - u.z0 - TILE / 2) * 64;
      for (b = 0, at = 0; b < u.nb; b++) { for (r = u.bC[b * 2], inn = false, i = at; i < at + r; i++) { j = i * 16; if ((I[j + 1] > pz) !== (I[j + 3] > pz) && px < (I[j + 2] - I[j]) * (pz - I[j + 1]) / (I[j + 3] - I[j + 1]) + I[j]) inn = !inn; } at += r; if (inn) return { t: u, b: b, style: u.bI[b * 8], top: u.bH[b * 2 + 1] / 64 }; }
    }
    return null;
  };
  var cuts = {};
  C.cut = function (id, x, z, r) { cuts[id] = { x: x, z: z, r: r }; again(x, z, r); };
  C.cutAt = function (id, x, z) { var o = C.building(x, z); if (!o) return false; cuts[id] = { k: o.t.k, b: o.b, x: x, z: z, r: 0 }; again(o.t.x0 + 128, o.t.z0 + 128, 0); return true; };
  C.uncut = function (id) { var c = cuts[id]; if (!c) return; delete cuts[id]; if (c.k) { if (C.tiles[c.k]) ask(c.k); } else again(c.x, c.z, c.r); };
  function again(x, z, r) { for (var k in C.tiles) { var t = C.tiles[k]; if (x + r > t.x0 && x - r < t.x0 + TILE && z + r > t.z0 && z - r < t.z0 + TILE) ask(k); } }
  function cutsOf(t) { var l = [], ox = t[0] * TILE + TILE / 2, oz = t[1] * TILE + TILE / 2; for (var id in cuts) { var c = cuts[id]; if (c.k ? c.k === t[0] + '_' + t[1] : Math.abs(c.x - ox) < TILE / 2 + c.r && Math.abs(c.z - oz) < TILE / 2 + c.r) l.push({ x: c.x - ox, z: c.z - oz, r: c.r, b: c.k ? c.b : null }); } return l; }
  C.height = function (x, z) { var t = C.at(x, z); if (!t) return 0; var i = Math.floor(x - t.x0), j = Math.floor(z - t.z0); return t.h[j * 256 + i] / 64; };

  C.init = function () {
    C.root = new T.Group(); C.root.name = 'city'; C.root.matrixAutoUpdate = false; R.scene.add(C.root); C.reach = REACH[R.qname] || REACH.medium;
    W = [0, 1].map(function () { var w = new Worker('js/city/worker.js?v=' + VERSION); w.onmessage = done; return w; });
    return fetch(DIR + 'tiles.json?v=' + VERSION).then(function (r) { return r.json(); }).then(function (l) { l.forEach(function (t) { list[t[0] + '_' + t[1]] = t; }); });
  };
  function ask(k) {
    var t = list[k], id = ++ids; asked[k] = id; wait[id] = k; nAsk++;
    W[id & 1].postMessage({ id: id, tx: t[0], tz: t[1], url: new URL(DIR + 't/' + k + '.bin?v=' + VERSION, document.baseURI).href, par: RP.Facade.PAR, cut: cutsOf(t) });
  }
  function done(ev) {
    var m = ev.data, k = wait[m.id]; delete wait[m.id]; nAsk--;
    if (asked[k] !== m.id) return; delete asked[k];
    if (m.error) { C.failed = (C.failed || 0) + 1; list[k].wait = performance.now() + 4000; console.warn('tile', k, m.error); return; }
    if (C.tiles[k]) drop(C.tiles[k]);   // (fetched again, for a cut)
    var q = list[k], t = { k: k, tx: q[0], tz: q[1], x0: q[0] * TILE, z0: q[1] * TILE, h: m.h, hf: m.hf, kinds: m.kinds, props: m.props, txt: m.txt, nb: m.nb, bI: m.bI, bC: m.bC, bH: m.bH, wallBuf: m.walls, meshes: [] };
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

  // the city is built round RP.G.focus: the player, or the camera of a test page { x, y, z, vx, vz }
  var _v = { x: 0, z: 0 };
  RP.sys.add('city', {
    order: 10, load: C.init,
    frame: function (dt) { var f = RP.G.focus; if (!f) return; _v.x = f.vx || 0; _v.z = f.vz || 0; C.focus(f, _v); RP.CityLight.update(f, C.heights, dt); }
  });
})();
