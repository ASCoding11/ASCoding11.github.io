/*
 * What every chapter starts from (TL.chapter): a city, its street life, the sky, and a few ways of saying where. Street corners are numbered: J(i, j, y)
 * is over the crossing of street line i (x = i * 98) and j (z = j * 78); every third line is an avenue.
 */
(function () {
  'use strict'; TL.Levels = TL.Levels || {};
  var T = THREE, M = TL.M, G = TL.G, W = TL.W, F = TL.FX, K = TL.Kit, E = TL.Foes, V3 = T.Vector3, CX = TL.City.CX, CZ = TL.City.CZ, q = new V3();
  TL.chapter = function (o) {
    return { hero: o.hero, people: o.people, atmos: o.atmos, failLine: o.failLine,
      build: function (L) { L.city = TL.City.build(Object.assign({ seed: 5, nx: 9, nz: 9 }, o.city)); L.root.add(L.city.root); TL.Street.build(L, Object.assign({ style: o.street }, o.traffic)); if (o.build) return o.build(L); },
      begin: function (L) { if (TL.Audio && o.music) TL.Audio.music(o.music); K.play(L, o.stages(L)); },
      step: function (dt) { TL.Machines.step(dt); if (o.step) o.step(this, dt); },
      draw: function (dt, real) { var c = TL.R.camera.position; TL.City.frame(c); TL.Street.frame(dt); F.rain = o.rain == null ? TL.R.atmos.rain : o.rain; TL.Geo.u.uTime.value = G.time; vents(this, dt, c); if (o.draw) o.draw(this, dt, real); if (skyT > 0) sky(this, dt); } };
  };
  function vents(L, dt, c) { L.vt = (L.vt || 0) - dt; if (L.vt > 0) return; L.vt = .16; var l = L.city.vents, n = 0; for (var k = 0; k < l.length && n < 2; k++) { var v = l[(L.vi = ((L.vi || 0) + 1) % l.length)]; if (Math.hypot(v.x - c.x, v.z - c.z) < 90) { n++; F.puff(v.x, v.y, v.z, 1, { s0: .7, s1: 3.4, speed: 1.1, a: v.k === 'smoke' ? .22 : .3 }); } } }

  // ------------------------------------------------------------------ where
  K.J = function (i, j, y) { return { x: i * CX, y: y == null ? 22 : y, z: j * CZ }; };
  // hoops down the streets: from crossing (i, j), a step per letter (N +z, S -z, E +x, W -x), high and low by turns
  K.route = function (i, j, path, o) { o = o || {}; var out = [], y0 = o.y || 23, a = o.wave == null ? 6 : o.wave, n = 0, rise = o.rise || 0; path.split('').forEach(function (c) { var di = c === 'E' ? 1 : c === 'W' ? -1 : 0, dj = c === 'N' ? 1 : c === 'S' ? -1 : 0; [.5, 1].forEach(function (u) { if (u === .5 && o.sparse) return; out.push({ x: (i + di * u) * CX, z: (j + dj * u) * CZ, y: y0 + (u === .5 ? -a : a * .4) + rise * n++ }); }); i += di; j += dj; }); return out; };
  K.cell = function (i, j) { var c = TL.City.cellAt((i + .5) * CX, (j + .5) * CZ); return { x0: c.x0 + 1.5, x1: c.x1 - 1.5, z0: c.z0 + 1.5, z1: c.z1 - 1.5, x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, y: .14 }; };
  K.roofIn = function (i, j, lo, hi, min) { return K.roof((i + .5) * CX, (j + .5) * CZ, lo, hi, min); };
  K.up = function (p, h) { return { x: p.x, y: p.y + (h == null ? 1.2 : h), z: p.z, yaw: p.yaw }; };

  // ------------------------------------------------------------------ people
  // somebody to talk to at p, and the player stood in front of them
  K.meet = function (names, p, o) { o = o || {}; var y = o.yaw || 0, P = G.player, s = Math.sin(y), c = Math.cos(y); names = [].concat(names); var l = names.map(function (n, i) { if (TL.Team.get(n) && TL.Team.get(n) !== P) return null; var k = (i - (names.length - 1) / 2) * 1.15, m = E.cast[n] && !E.cast[n].gone ? E.cast[n] : E.friend(n, p.x, p.y, p.z, { yaw: y }); m.pos.set(p.x + c * k, p.y, p.z - s * k); m.pp.copy(m.pos); m.yaw = m.want = y; return m; }); if (!o.stay) P.place(p.x + s * (o.d || 1.9), p.y, p.z + c * (o.d || 1.9), y + Math.PI); return l; };
  // the three of them: round a point facing in, or in a row facing somebody
  K.trio = function (p, o) { o = o || {}; var y = o.yaw || 0, s = Math.sin(y), c = Math.cos(y), at = o.row ? { marlow: [-1.25, 0], dez: [0, .1], pip: [1.2, 0] } : { marlow: [-1.15, -.35], dez: [1.15, -.35], pip: [0, 1.15] }; ['marlow', 'dez', 'pip'].forEach(function (n) { var H = TL.Team.get(n), a = at[n]; if (!H) return; H.stopAct && H.stopAct(); var x = p.x + c * a[0] + s * a[1], z = p.z - s * a[0] + c * a[1]; H.place(x, W.ground(x, z, p.y + .4, .5).y, z, o.row ? y : Math.atan2(p.x - x, p.z - z)); H.b.v.set(0, 0, 0); }); };
  // the story says who is played now
  K.lead = function (who, lock) { var t = TL.Team; t.can = true; t.cool = 0; if (G.player.who !== who) t.swap(who); t.can = !lock; return G.player; };
  K.leave = function (n) { [].concat(n).forEach(function (k) { var m = E.cast[k]; if (m) { m.gone = true; m.dispose && m.dispose(); delete E.cast[k]; } }); };
  // people standing about below, looking up: the ones who need the help
  K.crowd = function (names, p, r) { return names.map(function (n, i) { var a = i / names.length * 6.283 + .4, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; return E.friend(n, x, W.ground(x, z, p.y + 1, .5).y, z, { yaw: a + Math.PI, say: 'crowd' + n }); }); };
  K.say = function (id, o) { return TL.say(id, o); };
  // the end of the chapter's fight with a big one: wait, with his lines on the way
  K.boss = function* (m, name, o) { o = o || {}; TL.Hud.boss(m, name); if (TL.Audio) TL.Audio.heat(1); K.goal(o.text || 'Put them down'); var r = 0, end = false, a = TL.on('bossRound', function (f) { if (f !== m) return; r++; if (o.round) o.round(r); }), b = TL.on('bossDown', function (f) { if (f === m) end = true; }); K.ring = o.area || m.o && m.o.area || null; yield function () { return end; }; K.ring = null; a(); b(); TL.Hud.boss(null); K.goal(null); if (TL.Audio) TL.Audio.heat(0); TL.slow(.25, 1.4); yield 1.6; G.foes.forEach(function (f) { if (f !== m && f.alive) f.hurt(999, { kind: 'finish', dir: new V3(0, .4, 0), at: f.c, by: G.player }); }); };

  // ------------------------------------------------------------------ things to build
  // a solid block with a face from one of the cities, into the level
  K.block = function (L, st, col, x, y0, z, hx, y1, hz, o) { o = o || {}; var g = TL.Geo(); g.use(st, col, Object.assign({ seed: .37 }, o)).box(x, y0, z, hx, y1, hz, 0, { no: '', top: o.top || ['roof', '#4b4742'] }); var m = g.mesh(); m.receiveShadow = true; L.root.add(m); if (!o.ghost) W.addBox({ x: x, z: z, y0: y0, y1: y1, hx: hx, hz: hz, yaw: 0, mat: st === 'glass' ? 'glass' : st === 'metal' ? 'metal' : 'stone' }); return m; };
  K.mesh = function (L, f) { var g = TL.Geo(); f(g); var m = g.mesh(); m.castShadow = m.receiveShadow = true; L.root.add(m); return m; };

  // ------------------------------------------------------------------ the sky comes open: a bright tear, and the other city behind it
  var skyT = 0, skyP = new V3(); K.tear = function (p) { skyT = .001; skyP.set(p.x, p.y, p.z); TL.City.showOver(true); if (TL.R.flash && TL.settings.flashes) TL.R.flash.set(.8, .75, 1); TL.Cam.shake(.7); if (TL.Audio) TL.Audio.play('tear', { vol: 1 }); TL.haptic('boom'); };
  function sky(L, dt) { if (!skyT) return; if (G.level !== L) { skyT = 0; return; } skyT += dt; var R = 78 * M.smooth(Math.min(1, skyT / 2.6)), n = 26, i; for (i = 0; i < n; i++) { var a = i / n * 6.283, b = (i + 1) / n * 6.283, r0 = R * (1 + .16 * Math.sin(a * 5 + 1) + .05 * Math.sin(a * 13 + skyT)), r1 = R * (1 + .16 * Math.sin(b * 5 + 1) + .05 * Math.sin(b * 13 + skyT)); F.line({ x: skyP.x + Math.sin(a) * r0, y: skyP.y, z: skyP.z + Math.cos(a) * r0 }, { x: skyP.x + Math.sin(b) * r1, y: skyP.y, z: skyP.z + Math.cos(b) * r1 }, 1.1, [2.6, 2.1, 3.4], .9); F.line({ x: skyP.x + Math.sin(a) * r0, y: skyP.y, z: skyP.z + Math.cos(a) * r0 }, { x: skyP.x + Math.sin(b) * r1, y: skyP.y, z: skyP.z + Math.cos(b) * r1 }, 6, [.5, .35, .8], .5); }
    // what falls, falls the wrong way
    var c = TL.R.camera.position; for (i = 0; i < 5; i++) F.p({ x: c.x + M.rnd(-14, 14), y: c.y - 7, z: c.z + M.rnd(-14, 14), vy: M.rnd(16, 24), life: 1.1, s0: .05, s1: .05, r: 1.1, g: 1.2, b: 1.7, a: .8, tile: F.TILE.GLOW }); }
  K.skyClear = function () { skyT = 0; }; var kc = K.clear; K.clear = function () { kc(); skyT = 0; };
  // an upward wind round a tower: only the kite feels it
  K.updraft = function (p, r, top, all) { return K.every(function (dt) { var P = G.player, b = P.b, d = Math.hypot(b.c.x - p.x, b.c.z - p.z); if (d < r && b.c.y < top) { if (all && !b.kite && b.mode === 'air' && !b.diving) b.v.y = Math.min(11, b.v.y + (b.v.y < 0 ? 62 : 44) * dt); if (b.kite) { b.v.y = Math.min(15, b.v.y + 46 * dt); b.v.x += (p.x - b.c.x) / (d || 1) * (d > r * .7 ? 9 : 0) * dt; b.v.z += (p.z - b.c.z) / (d || 1) * (d > r * .7 ? 9 : 0) * dt; } } if (Math.random() < dt * 26) { var a = Math.random() * 6.283, y = M.clamp(TL.R.camera.position.y + M.rnd(-20, 14), 1, top); F.p({ x: p.x + Math.sin(a) * r * .85, y: y, z: p.z + Math.cos(a) * r * .85, vy: 13, life: 1.6, s0: .12, s1: .05, r: 1.6, g: 1.7, b: 1.9, a: .7, tile: F.TILE.GLOW }); } }); };
})();
