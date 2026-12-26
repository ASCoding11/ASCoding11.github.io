/*
 * Streaming the city (RP.City): which 256 m tiles are in, and what they are made of. A worker (worker.js) fetches and
 * unpacks them; here they become meshes, walls to bump into and lists of props. Tiles come in nearest first, with those
 * ahead of you a little before those behind, two or three at a time so a frame never waits for one.
 *
 *   C.focus(p, vel)   every frame: where the player is and how fast they are going
 *   C.at(x, z)        the tile at a place, if it is in · C.height(x, z) how high the roof there is (0: open ground)
 *   C.floor(x, z)     how high the ground is that people walk on there · C.kind(x, z) what it is (GROUND below; 254: under a
 *                     building, 255: water)
 *   C.building(x, z)  { k: the tile it belongs to, t: that tile if it is in, b: its number in it, style, top } of the building that stands there, or null
 *   C.on('tile', fn)  called with each tile as it comes in; 'drop' as it goes. 'near' when the player has come close enough (230 m) for
 *                     its walls to be put in (collide.js), which is the time to add boxes for its lamps and trees; 'far' when they go again
 *                     (far off the 'tile' listeners get a frame or more each, in their order, and one tile after the other: t.told once all have had it. One with much to do gives
 *                     back a function with the rest of it, or C.parts([fn, fn ...]))
 *   C.SEA             how high the rivers and the harbour stand
 *   C.cut(id, x, z, r)  the buildings whose middle is within r metres are left out from now on (a hand-made one stands there).
 *                     Before the tile comes in if you can: a tile that is already in is fetched again. C.uncut(id)
 *   C.cutAt(id, x, z)   the same for the one building that stands at a place (its tile must be in)
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, C = RP.City = { tiles: {}, count: 0, root: null };
  var DIR = 'assets/city/', TILE = 256, VERSION = 10, WORK = 24, LOOKS = 12, list = {}, asked = {}, nAsk = 0, W = null, subs = { tile: [], drop: [], near: [], far: [] }, ids = 0, wait = {}, OVER = {}, SEEN = C.seen = {}, GROWN = {}, WOOD = 1;   // (SEEN: materials put right after the tiles were made, tools/city/seenbin.py; GROWN: the real trees, tools/city/treesbin.py)
  // how far whole tiles reach, and how far road paint is drawn (m), by quality
  var REACH = { low: [420, 90], medium: [900, 200], high: [1400, 320] };
  C.TILE = TILE;
  C.on = function (n, f) { subs[n].push(f); };
  function oops(n, e) { if (RP.sys.errors.length < 60) RP.sys.errors.push('city.' + n + ': ' + (e && e.stack || e)); console.error('[city.' + n + ']', e); return null; }
  function call(n, i, t) { try { return subs[n][i](t); } catch (e) { return oops(n, e); } }
  C.tell = function (n, t) { for (var i = 0; i < subs[n].length; i++) call(n, i, t); };
  // the same a bit at a time ('tile' and 'near'): a function that tells one listener, and says true once all know. A listener with much to do may give back a function with the rest
  // of it: called until it gives nothing back. C.parts([fn, fn ...]) makes one of a list, C.steps(iterator) one of a function*
  C.teller = function (n, t) { var i = 0, more = null; return function () { if (more) { try { more = more(); } catch (e) { more = oops(n, e); } } else if (i < subs[n].length) more = call(n, i++, t); if (typeof more !== 'function') more = null; return !more && i >= subs[n].length; }; };
  C.parts = function (l) { var i = 0; return function go() { l[i++](); return i < l.length ? go : null; }; };
  C.steps = function (g) { return function go() { return g.next().done ? null : go; }; };
  C.listed = function (x, z) { return !!list[C.key(x, z)]; };   // (a tile that isn't is open water)
  C.key = function (x, z) { return Math.floor(x / TILE) + '_' + Math.floor(z / TILE); };
  // (asked thousands of times a frame, so the tiles are also kept in a flat list, 64 by 64 round the middle of the map)
  var FLAT = new Array(4096).fill(null);
  function slot(tx, tz) { return tx < -24 || tx > 39 || tz < -32 || tz > 31 ? -1 : (tz + 32) * 64 + tx + 24; }
  C.at = function (x, z) { var i = slot(Math.floor(x / TILE), Math.floor(z / TILE)); return i < 0 ? null : FLAT[i]; };
  C.GROUND = ['road', 'sidewalk', 'curb', 'lot', 'grass', 'path', 'plaza', 'parking', 'median', 'pier', 'court', 'dirt', 'turf', 'playground', 'pool', 'lake', 'track', 'boardwalk'];
  var FLOOR = [0, .15, .15, .15, .15, .15, .15, .02, .15, .15, .15, .15, .15, .15, -.4, -.85, .15, .15];   // (GY in worker.js, but lakes and pools are waded: their surface is drawn at -0.35 and 0.05)
  C.kind = function (x, z) { var t = C.at(x, z); if (!t) return 255; return t.kinds[Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2)]; };
  C.flat = function (x, z) { var t = C.at(x, z); return !!(t && t.low && t.low[Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2)]); };   // an island (kind 8) that is only paint, level with the road (flat.js)
  C.floor = function (x, z) { var t = C.at(x, z); if (!t) return C.listed(x, z) ? 0 : C.BED; var i = Math.floor((z - t.z0) * 2) * 512 + Math.floor((x - t.x0) * 2), k = t.kinds[i]; return k === 8 && t.low && t.low[i] ? 0 : k < 18 ? FLOOR[k] : k === 254 ? 0.15 : C.BED; };
  C.BED = -6;       // the bottom of the rivers and the harbour
  C.SEA = -1.9;     // their surface
  C.building = function (x, z) {
    var t = C.at(x, z); if (!t) return null; var n = t.own[Math.floor(z - t.z0) * 256 + Math.floor(x - t.x0)]; if (!n) return null;
    if (n < 32768) return { t: t, k: t.k, b: n - 1, style: t.bI[(n - 1) * 8], top: t.bH[(n - 1) * 2 + 1] / 64 };
    var f = (n - 32768) * 3, k = (t.tx + t.from[f]) + '_' + (t.tz + t.from[f + 1]), u = C.tiles[k] || null, b = t.from[f + 2]; return { t: u, k: k, b: b, style: u ? u.bI[b * 8] : 0, top: u ? u.bH[b * 2 + 1] / 64 : C.height(x, z) };
  };
  // (twenty thousand of them, nearly all for a house made by hand (local). Nobody may go through them all while the game runs: they are also kept by tile, and C.plain()
  // gives the few the skyline has to know. C.cutN counts up with every change; whoever writes into C.cuts itself does so before the game is loaded)
  var cuts = C.cuts = {}, sorted = null; C.cutN = 0;
  function sort() {
    if (sorted) return sorted; sorted = { by: {}, wide: [], plain: [] };
    for (var id in cuts) { var c = cuts[id], k = c.k || C.key(c.x, c.z); if (!c.local) sorted.plain.push(c); if (!c.k && c.r > TILE / 2) sorted.wide.push(c); else (sorted.by[k] = sorted.by[k] || []).push(c); }
    return sorted;
  }
  C.plain = function () { return sort().plain; };
  C.cut = function (id, x, z, r, gone) { cuts[id] = { x: x, z: z, r: r, gone: gone }; sorted = null; C.cutN++; again(cuts[id]); };   // (gone: nothing stands there now, so it shades nobody)
  C.cutAt = function (id, x, z) { var o = C.building(x, z); if (!o) return false; cuts[id] = { k: o.k, b: o.b }; sorted = null; C.cutN++; again(cuts[id]); return true; };
  C.uncut = function (id) { var c = cuts[id]; if (!c) return; delete cuts[id]; sorted = null; C.cutN++; again(c); };
  function again(c) { for (var k in C.tiles) if (touches(k, c)) ask(k); }
  // does a cut change this tile: its own buildings, or a neighbour's that reaches into it (over.bin)
  function touches(k, c) {
    var t = list[k], ox = t[0] * TILE + TILE / 2, oz = t[1] * TILE + TILE / 2, O = OVER[k]; if (c.k ? c.k === k : Math.abs(c.x - ox) < TILE / 2 + c.r && Math.abs(c.z - oz) < TILE / 2 + c.r) return true; if (!O) return false;
    for (var V = new DataView(O.buffer, O.byteOffset, O.byteLength), n = V.getUint16(0, true), o = 2; n > 0; n--) {
      if (c.k ? V.getUint16(o + 2, true) === c.b && (t[0] + V.getInt8(o)) + '_' + (t[1] + V.getInt8(o + 1)) === c.k : Math.hypot(c.x - ox - V.getInt16(o + 4, true) / 8, c.z - oz - V.getInt16(o + 6, true) / 8) < c.r) return true;
      o += 12 + V.getUint16(o + 10, true) * 3;
    }
    return false;
  }
  function cutsOf(t) {
    var l = [], ox = t[0] * TILE + TILE / 2, oz = t[1] * TILE + TILE / 2, S = sort(), L = S.wide, i, j, n; for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) if (S.by[(t[0] + i) + '_' + (t[1] + j)]) L = L.concat(S.by[(t[0] + i) + '_' + (t[1] + j)]);
    for (n = 0; n < L.length; n++) { var c = L[n]; if (c.k) { var q = list[c.k]; if (Math.abs(q[0] - t[0]) < 2 && Math.abs(q[1] - t[1]) < 2) l.push({ x: q[0] - t[0], z: q[1] - t[1], b: c.b }); } else if (Math.abs(c.x - ox) < TILE * 1.5 + c.r && Math.abs(c.z - oz) < TILE * 1.5 + c.r) l.push({ x: c.x - ox, z: c.z - oz, r: c.r, b: null, gone: c.gone }); }
    return l;
  }
  C.height = function (x, z) { var t = C.at(x, z); if (!t) return 0; var i = Math.floor(x - t.x0), j = Math.floor(z - t.z0); return t.h[j * 256 + i] / 64; };

  C.init = function () {
    C.root = new T.Group(); C.root.name = 'city'; C.root.matrixAutoUpdate = false; R.scene.add(C.root); C.reach = REACH[R.qname] || REACH.medium;
    W = [0, 1].map(function () { var w = new Worker('js/city/worker.js?v=' + WORK); w.onmessage = done; w.onerror = function () { if (window.LoadScreen) LoadScreen.fail('Part of the game did not arrive. Check your connection, then try again.'); }; return w; });
    return Promise.all([fetch(DIR + 'tiles.json?v=' + VERSION).then(function (r) { return r.json(); }), new Promise(function (ok) { wait[0] = ok; W[0].postMessage({ id: 0, file: new URL(DIR + 'over.bin?v=' + VERSION, document.baseURI).href }); }),
      new Promise(function (ok) { wait[++ids] = function (m) { delete wait[m.id]; ok(m.buf); }; W[1].postMessage({ id: ids, file: new URL(DIR + 'seen.bin?v=' + LOOKS, document.baseURI).href }); }),
      new Promise(function (ok) { wait[++ids] = function (m) { delete wait[m.id]; ok(m.buf); }; W[1].postMessage({ id: ids, file: new URL(DIR + 'trees.bin?v=' + WOOD, document.baseURI).href }); })]).then(function (q) {
      q[0].forEach(function (t) { list[t[0] + '_' + t[1]] = t; }); parts(q[1], OVER); parts(q[2], SEEN); parts(q[3], GROWN);
    });
  };
  function parts(b, to) { if (!b) return; for (var V = new DataView(b), o = 0; o < b.byteLength;) { var n = V.getUint32(o + 2, true); to[V.getInt8(o) + '_' + V.getInt8(o + 1)] = new Uint8Array(b, o + 6, n).slice(); o += 6 + n; } }
  function ask(k) {
    var t = list[k], id = ++ids; asked[k] = id; wait[id] = k; nAsk++;
    W[id & 1].postMessage({ id: id, tx: t[0], tz: t[1], url: new URL(DIR + 't/' + k + '.bin?v=' + VERSION, document.baseURI).href, par: RP.Facade.PAR, cut: cutsOf(t), over: OVER[k], seen: SEEN[k], trees: GROWN[k], flat: RP.Flat && RP.Flat[k] });
  }
  // the real trees of a box, those a park draws itself (js/city/parks.js) or the streets' own: fn(kind 0 to 6, x, z, height, how wide from the middle). false: nobody has looked there
  C.trees = function (x0, z0, x1, z1, park, fn) {
    var any = false, i, j, o; for (j = Math.floor(z0 / TILE); j * TILE < z1; j++) for (i = Math.floor(x0 / TILE); i * TILE < x1; i++) {
      var b = GROWN[i + '_' + j], V; if (!b) continue; any = true; V = new DataView(b.buffer, b.byteOffset, b.byteLength);
      for (o = 0; o + 4 < b.length; o += 5) { if (!!(b[o + 4] & 64) !== !!park) continue; var v = V.getUint32(o, true), x = i * TILE + (v & 2047) / 8, z = j * TILE + (v >>> 11 & 2047) / 8; if (x >= x0 && x < x1 && z >= z0 && z < z1) fn(v >>> 22 & 7, x, z, 1.5 + (v >>> 25) / 4, 0.8 + (b[o + 4] & 63) / 8); }
    } return any;
  };
  // another job for the second worker (the skyline, far.js): f gets every answer
  C.work = function (msg, f) { msg.id = ++ids; msg.par = RP.Facade.PAR; wait[ids] = f; W[1].postMessage(msg); };
  function done(ev) {
    var m = ev.data, k = wait[m.id]; if (m.id && typeof k === 'function') { if (m.end || m.error) delete wait[m.id]; k(m); return; } delete wait[m.id]; if (!m.id) { k(m.buf); return; } nAsk--;
    if (asked[k] !== m.id) return; delete asked[k];
    if (m.error) { C.failed = (C.failed || 0) + 1; list[k].wait = performance.now() + 4000; console.warn('tile', k, m.error); return; }
    if (C.tiles[k]) drop(C.tiles[k]);   // (fetched again, for a cut)
    var q = list[k], t = { k: k, tx: q[0], tz: q[1], x0: q[0] * TILE, z0: q[1] * TILE, h: m.h, hf: m.hf, own: m.own, from: m.from, kinds: m.kinds, props: m.props, txt: m.txt, nb: m.nb, bI: m.bI, bC: m.bC, bH: m.bH, tops: m.tops, real: m.real, low: m.low, lowEnd: m.lowEnd, painted: m.painted, wallBuf: m.walls, meshes: [], told: false };
    var cx = t.x0 + TILE / 2, cz = t.z0 + TILE / 2, top = 4, i; for (i = 0; i < m.bH.length; i++) if (m.bH[i] / 64 > top) top = m.bH[i] / 64;
    t.top = top; var tall = new T.Box3(new T.Vector3(-170, -3, -170), new T.Vector3(170, top + 3, 170)), flat = new T.Box3(new T.Vector3(-170, -3, -170), new T.Vector3(170, 1, 170));
    var g = t.group = new T.Group(); g.position.set(cx, 0, cz); g.updateMatrix(); g.matrixAutoUpdate = false; g.name = 'tile ' + k;
    var add = function (o) { g.add(o); t.meshes.push(o); return o; };
    if (m.walls.byteLength) t.walls = add(RP.Facade.mesh(m.walls, tall));
    if (m.roofs.n) t.roofs = add(RP.Ground.roofs(m.roofs, tall));
    if (m.ground.n) t.ground = add(RP.Ground.ground(m.ground, flat));
    if (m.marks.n) t.marks = add(RP.Ground.marks(m.marks, flat));
    C.root.add(g); g.updateMatrixWorld(true); C.tiles[k] = t; FLAT[slot(t.tx, t.tz)] = t; C.count++; if (RP.Far && RP.Far.tile) RP.Far.tile(t);
    // trees, street furniture, yards, paint and the rest of them take 30 to 100 ms for a tile: far off one or two of them a frame, so driving doesn't stutter; near you, behind a dark
    // picture and while loading all at once. What is told counts as missing until then, and nothing of it is 'near' before (collide.js waits for t.told)
    var f = RP.G.focus; t.d = f ? dist(k, f.x, f.z) : 0; news.push({ t: t, tell: C.teller('tile', t) }); if (!f || !RP.G.running || RP.G.loading || RP.Landmarks && RP.Landmarks.now || C.count < 9 || t.d < 150) while (news.length) one();
  }
  var news = [];
  function one() {
    var q = news[0]; if (q.tell()) { q.t.told = true; news.splice(news.indexOf(q), 1); if (RP.Night && RP.Night.stale) RP.Night.stale(); }
  }
  function tellOn(ms) { for (var end = performance.now() + ms; news.length; ) { one(); if (performance.now() > end) return; } }
  function drop(t) {
    while (news.some(function (q) { return q.t === t; })) one();
    C.tell('drop', t);
    C.root.remove(t.group); t.meshes.forEach(function (o) { var g = o.geometry; g.deleteAttribute('position'); g.index = o === t.walls ? null : g.index; g.dispose(); }); delete C.tiles[t.k]; FLAT[slot(t.tx, t.tz)] = null; C.count--;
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
    C.missing = best.length + nAsk + news.length; C.nearMissing = best.filter(function (b) { return b[2] < 200; }).length + news.filter(function (q) { return q.t.d < 200; }).length;
    for (k in asked) if (dist(k, x, z) < 200) C.nearMissing++;
  };
  // how much of the city right round the focus is there, 0 to 1 (for the loading screen)
  C.share = function () { var n = 0, k; if (C.nearMissing == null) return 0; for (k in C.tiles) if (C.tiles[k].d < 200) n++; return n / Math.max(1, n + C.nearMissing); };
  C.heights = function (tx, tz) { var t = C.tiles[tx + '_' + tz]; return t ? t.hf : null; };

  // the city is built round RP.G.focus: the player, or the camera of a test page { x, y, z, vx, vz }
  var _v = { x: 0, z: 0 };
  RP.sys.add('city', {
    order: 10, load: C.init,
    frame: function (dt) { var f = RP.G.focus; if (!f) return; _v.x = f.vx || 0; _v.z = f.vz || 0; if (news.length) RP.sys.bit('tiles', function () { tellOn(RP.G.loading ? 40 : 2); }); C.focus(f, _v); RP.CityLight.update(f, C.heights, dt); }
  });
})();
