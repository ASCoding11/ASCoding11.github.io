/*
 * What every chapter's map needs (TW.Kit): the ground and walls put in place, fires that burn, things that break, waves of foes, gates in the story.
 *
 *   lv = yield/then Kit.load('ch2', prog)    k = Kit.use(L, lv)     k.spot('door') -> { x, y, z, yaw, v }     k.boxOf(kind) -> boxes
 *   Kit.wave([['jotun', x, z, {...}], ...], tag)    Kit.clear(tag) -> true when nobody of that tag is left     Kit.at(spot, r) -> true when the hero is there
 *   Kit.fires: every flame { x, y, z, size, on, blue }; Kit.fire(x, y, z, size, o) lights another
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, V3 = T.Vector3, K = TW.Kit = { fires: [] }, v0 = new V3(), v1 = new V3(), m0 = new T.Matrix4().makeScale(0, 0, 0), WOOD = [.30, .21, .13];
  function A(n, p, o) { if (TW.Audio) TW.Audio.at(n, p, o); }
  K.load = function (name, prog) { return TW.Mat.level(name, prog); };
  K.use = function (L, lv) {
    var d = lv.data; W.setTerrain(d.hf); W.surfaceMat = surf; if (d.light) TW.R.setVolume(d.light); L.root.add(lv.root); K.fires.length = 0; K.lv = lv; TW.Cam.roofs = d.extra && d.extra.roofs || null; lv.boxes = d.boxes.map(function (b) { return W.addBox(Object.assign({}, b)); });
    for (var n in d.insts) (function (n) { var p = d.protos[n], I = lv.inst[n]; if (!p || !p.hx) return; d.insts[n].forEach(function (i, k) { var s = i[4], b = W.addBox({ x: i[0], z: i[2], y0: i[1], y1: i[1] + p.h * s, hx: p.hx * s, hz: p.hz * s, yaw: i[3], mat: p.mat || (p.frail === 'iron' ? 'iron' : 'wood'), kind: n, frail: p.frail }); b.ix = k; if (p.frail) b.smash = function (P, kind, at, dir) { K.burst(b, at, dir, kind); I.set(k, m0); }; }); })(n);
    (d.fires || []).forEach(function (f) { K.fire(f[0], f[1], f[2], f[3], { blue: !!f[4], baked: true }); }); (lv.boxes || []).forEach(function (b) { if (b.frail && b.dyn) b.smash = function (P, kind, at, dir) { K.burst(b, at, dir, kind); var g = lv.dyn[b.dyn]; if (g) g.visible = false; if (W.nav) K.nav(); }; });
    if (TW.Cover) TW.Cover.lay(d); lv.spot = K.spot = function (n) { var s = d.spots[n]; if (!s) { console.warn('no spot ' + n); s = [0, 0, 0, 0]; } var y = Math.max(s[1] || 0, W.terrainH(s[0], s[2])); return { x: s[0], y: y, z: s[2], yaw: s[3], v: new V3(s[0], y, s[2]) }; }; return lv;
  };
  var SURF = ['grass', 'dirt', 'shingle', 'snow', 'rock']; function surf(x, z) { var h = W.hf; if (!h || !h.s) return 'dirt'; var i = M.clamp(Math.round((x - h.x0) / h.cell), 0, h.nx - 1), j = M.clamp(Math.round((z - h.z0) / h.cell), 0, h.nz - 1); if (TW.Water && TW.Water.on && h.h[j * h.nx + i] < TW.Water.level + .05) return 'water'; return SURF[h.s[j * h.nx + i]] || 'dirt'; }
  // wood to pieces, with a few staves that go on lying there
  K.burst = function (b, at, dir, kind) {
    if (b.off) return; b.off = true; var iron = b.frail === 'iron', x = b.x, y = (b.y0 + b.y1) / 2, z = b.z, s = Math.max(b.hx, b.hz), big = s > .7; dir = dir || v1.set(0, 1, 0); F.chips(x, y, z, dir.x, .6, dir.z, big ? 26 : 16, iron ? [.2, .2, .22] : WOOD, { speed: 7, size: 1.3 }); F.puff(x, y, z, 5, { s0: .3, s1: 1.7, speed: 2, a: .4, col: [.52, .46, .38] }); A(iron ? 'clank' : 'woodBreak', v0.set(x, y, z), { rate: M.rnd(.9, 1.12) }); TW.Cam.shake(.08);
    if (!iron) for (var i = 0; i < (big ? 5 : 3); i++) { var m = TW.Props.make('plank'); m.position.set(x + M.rnd(-b.hx, b.hx), y, z + M.rnd(-b.hz, b.hz)); m.scale.setScalar(M.rnd(.6, 1)); TW.R.scene.add(m); TW.Foes.toss(m, v1.set(dir.x * M.rnd(2, 6) + M.rnd(-2, 2), M.rnd(2, 5), dir.z * M.rnd(2, 6) + M.rnd(-2, 2)), M.rnd(5, 9), { r: .04 }); }
    TW.emit('smashed', b, kind); if (b.onSmash) b.onSmash(b); // what stood on it comes down
    W.near(x, z, s, []).forEach(function (q) { if (q !== b && q.smash && !q.off && Math.abs(q.y0 - b.y1) < .12) q.smash(null, 'fall', new V3(q.x, q.y0, q.z), new V3(0, -.3, 0)); });
  };

  TW.on('drawn', function () { if (K.lv && K.lv.steps && K.lv.steps.length) TW.Mat.steps(K.lv.steps, TW.R.camera.position); });
  // ------------------------------------------------------------------ a row of posts in a room full of people: nobody walks through one, but the camera would never
  // rest if it kept clear of them all. The one that hides him goes thin instead (o.see in mat.js). l: [x, z]..., y: their foot, r: their radius. The posts are cut out
  // of the building they are part of: a surface that can have holes costs more to draw, and the whole hall wearing it took half as long again
  var slim = null; K.slim = function (l, y, r) {
    var lv = K.lv, b3 = new T.Box3(), p3 = new V3(), R = (r + .14) * (r + .14); slim = { l: l, r: r, w: 0 }; l.forEach(function (p) { W.addBox({ x: p[0], z: p[1], y0: y, y1: y + 3.5, hx: r, hz: r, mat: 'wood', kind: 'post', slim: true }); });
    if (lv.cut) return; lv.cut = TW.Mat.world({ see: true });
    lv.still.concat(lv.fine).forEach(function (m) {
      var g = m.geometry, at = g.attributes.position, mine = l.filter(function (p) { if (!g.boundingBox) g.computeBoundingBox(); b3.copy(g.boundingBox).applyMatrix4(m.matrixWorld); return p[0] > b3.min.x && p[0] < b3.max.x && p[1] > b3.min.z && p[1] < b3.max.z; }), is, i; if (!mine.length || !g.index || m.material !== lv.world) return;
      is = new Uint8Array(at.count); for (i = 0; i < at.count; i++) { p3.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); is[i] = p3.y > y - .3 && mine.some(function (p) { var dx = p3.x - p[0], dz = p3.z - p[1]; return dx * dx + dz * dz < R; }) ? 1 : 0; }
      function part(ix, want) { var a = ix.array, o = []; for (var k = 0; k < a.length; k += 3) if ((is[a[k]] & is[a[k + 1]] & is[a[k + 2]]) === want) o.push(a[k], a[k + 1], a[k + 2]); return new T.BufferAttribute(new a.constructor(o), 1); }
      var s = lv.steps.filter(function (q) { return q.g === g; })[0], near = s ? s.near : g.index, posts = part(near, 1); if (!posts.count) return;
      near = part(near, 0); if (s) { s.near = near; s.far = part(s.far, 0); } g.setIndex(s && s.on ? s.far : near);
      var pg = new T.BufferGeometry(), c = new T.Mesh(pg, lv.cut); for (var n in g.attributes) pg.setAttribute(n, g.attributes[n]); pg.setIndex(posts); pg.boundingBox = g.boundingBox; pg.boundingSphere = g.boundingSphere; c.name = 'posts'; c.castShadow = m.castShadow; c.receiveShadow = true; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrix.copy(m.matrix); c.matrixWorld.copy(m.matrixWorld); m.parent.add(c);
    });
  };
  TW.on('drawn', function (dt) {
    var S = slim, P = G.player; if (!S || !P) return; var c = TW.R.camera.position, dx = P.pos.x - c.x, dz = P.pos.z - c.z, L2 = dx * dx + dz * dz, hid = false, i, p, u, x, z, k;
    if (L2 > .04 && L2 < 90 && !TW.Cam.cine && !G.cine) for (i = 0; i < S.l.length && !hid; i++) { p = S.l[i]; u = ((p[0] - c.x) * dx + (p[1] - c.z) * dz) / L2; if (u < 0 || u > .97) continue; x = c.x + dx * u - p[0]; z = c.z + dz * u - p[1]; k = S.r + .12 + .3 * u; hid = x * x + z * z < k * k; }
    S.w = hid ? Math.min(1, S.w + (dt || .016) * 9) : Math.max(0, S.w - (dt || .016) * 4); TW.Mat.u.uSeeP.value.set(P.pos.x, P.pos.y + 1, P.pos.z, S.w);
  });
  // ------------------------------------------------------------------ fire
  K.fire = function (x, y, z, size, o) { var f = Object.assign({ x: x, y: y, z: z, size: size, on: true, t: Math.random() * 9, e: 0, s: Math.random() * 99 }, o); f.p = new V3(x, y + .3 * size, z); if (!f.baked) f.hold = F.hold({ pos: f.p, k: 3.4 * size, col: f.blue ? [.4, .7, 1] : [1, .55, .22], r: 8 + 5 * size }); K.fires.push(f); return f; };
  K.douse = function (f, on) { f.on = !!on; if (f.hold) f.hold.k = on ? 3.4 * f.size : 0; if (!on) F.puff(f.x, f.y, f.z, 8, { s0: .3 * f.size, s1: 2 * f.size, speed: 1.2, a: .5, grav: -1.5 }); };
  var a = new V3(), b = new V3();
  TW.on('ribbons', function (dt) {
    var c = TW.R.camera.position, i, j; dt = dt || .016; if (!G.running) return; for (i = 0; i < K.fires.length; i++) {
      var f = K.fires[i]; if (!f.on) continue; var dx = f.x - c.x, dz = f.z - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d > 130) continue; f.t += dt; var s = f.size, n = d > 45 ? 2 : s > 1 ? 6 : 3, t = f.t; f.p.y = f.y + (.35 + .08 * Math.sin(t * 11)) * s;
      for (j = 0; j < n; j++) { var q = f.s + j * 2.4, h = s * (.62 + .42 * M.noise2(t * 3.4 + q, q)) * (j ? .8 : 1.1), w = s * (.22 + .10 * M.noise2(t * 5 + q, 3)), ox = (M.noise2(q, 7) - .5) * s * (s > 1 ? 1.5 : .3), oz = (M.noise2(q, 17) - .5) * s * (s > 1 ? 1.1 : .3), lx = (M.noise2(t * 2.6 + q, 1) - .5) * s * .7 + F.wind.x * .014 * s, lz = (M.noise2(t * 2.6 + q, 5) - .5) * s * .7 + F.wind.z * .014 * s; a.set(f.x + ox, f.y - .06 * s, f.z + oz); b.set(f.x + ox * .5 + lx, f.y + h, f.z + oz * .5 + lz); F.flame(a, b, w * 1.5, f.blue ? [.5, 1.5, 3] : [3.4, 1.05, .16], .55, 3); F.flame(a, b.lerp(a, .42), w * .8, f.blue ? [1.6, 3, 4] : [5.5, 2.9, .8], .7, 3); }
      F.glow(f.x, f.y + .3 * s, f.z, s * 1.7, f.blue ? [.05, .13, .24] : [.26, .10, .025], .05, 1); f.e -= dt; if (f.e < 0 && d < 50) { f.e = M.rnd(.1, .45) / s; F.p({ x: f.x + M.rnd(-.15, .15) * s, y: f.y + .4 * s, z: f.z + M.rnd(-.15, .15) * s, vx: M.rnd(-.3, .3), vy: M.rnd(1, 2.4), vz: M.rnd(-.3, .3), life: M.rnd(.6, 1.6), s0: .025, s1: .01, r: f.blue ? 1 : 5, g: f.blue ? 2.4 : 1.7, b: f.blue ? 4 : .4, grav: -1, drag: .6, tile: F.TILE.EMBER || 0, wind: 1 }); if (s > .9 && Math.random() < .6) F.puff(f.x, f.y + s * 1.1, f.z, 1, { s0: .3 * s, s1: 1.9 * s, speed: .6, a: .2, grav: -1.6, life: 2.2, col: [.16, .15, .15], wind: 1 }); }
    }
  });

  // ------------------------------------------------------------------ people coming, people going, places
  K.wave = function (list, tag) { return list.map(function (e) { var o = e[3] || {}, m = TW.Foes.man(e[0], e[1], o.y != null ? o.y : W.ground(e[1], e[2], W.terrainH(e[1], e[2]) + .9, .5).y, e[2], Object.assign({ tag: tag, yaw: G.player ? Math.atan2(G.player.pos.x - e[1], G.player.pos.z - e[2]) : 0 }, e[3])); return m; }); };
  K.clear = function (tag) { return function () { return !TW.Foes.alive(tag); }; };
  K.left = function (tag, n) { return function () { return TW.Foes.alive(tag) <= n; }; };
  K.at = function (s, r) { s = typeof s === 'string' ? K.spot(s) : s; return function () { var P = G.player; return P && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < (r || 3) && !P.dead; }; };
  K.dist = function (s) { return Math.hypot(G.player.pos.x - s.x, G.player.pos.z - s.z); };
  K.reset = function () { if (TW.Cam) TW.Cam.lid = TW.Cam.roofs = null; K.fires.length = 0; K.lv = K.doors = slim = null; if (TW.Cover) TW.Cover.clear(); };
})();
