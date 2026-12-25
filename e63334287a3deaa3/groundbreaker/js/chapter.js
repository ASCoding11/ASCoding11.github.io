/*
 * A chapter (GB.chapter): a map, and parts played one after another. Each part begins at a save point.
 *   GB.Levels[1] = GB.chapter({ people, atmos, map: {...}, sea, build(l), parts: [{ at: [x, y, z, yaw], can: 'leap fly', skill, atmos, music, run: function* (P, l) {...} }] })
 */
(function () {
  'use strict';
  var G = GB.G, S = GB.Stage;
  GB.chapter = function (d) {
    return function () {
      var L = { people: d.people, atmos: d.atmos || 'day', bounds: GB.Map.bounds, water: d.sea === false ? null : { z: GB.Map.sea }, def: d };
      L.assets = function () { if (GB.Audio && GB.Audio.ok) GB.Audio.bank('vo' + d.n); };
      L.build = function (l) { GB.Map.build(l, d.map || {}); if (d.build) d.build(l); };
      L.begin = function (l) {
        var cp = Math.min(L.opts.cp || 0, d.parts.length - 1), P = G.player = GB.Hero({ skill: 1 }), p = d.parts[cp]; P.place(p.at[0], p.at[1], p.at[2], p.at[3] || 0); GB.Cam.snap(p.at[3] || 0, p.at[4] || 0); prep(p, P, l); P.tear = d.tear || 0; GB.R.setAtmos(p.atmos || L.atmos);
        if (GB.Audio) GB.Audio.space('sea'); S.hear('playerOut', function () { GB.Menu.fail(); });
        GB.run(function* () { for (var i = cp; i < d.parts.length; i++) { p = d.parts[i]; if (i > cp) prep(p, P, l); S.save(i); L.part = i; if (p.music !== undefined && GB.Audio) GB.Audio.music(p.music); if (GB.Audio) GB.Audio.heat(p.heat || 0); yield* p.run(P, l); GB.Hud.goal(null); GB.Hud.tip(null); } S.close(); G.noPause = true; if (GB.Audio) GB.Audio.music('home'); GB.Hud.bars(false); GB.Menu.done(d.rows ? d.rows(P, l) : null); }, 'story');
      };
      function prep(p, P, l) { S.cans(p.can || ''); if (p.skill != null) P.skill = p.skill; if (p.tear != null) P.tear = p.tear; if (p.plain) P.plain = 1; if (p.atmos) GB.R.setAtmos(p.atmos); }
      L.step = function (dt) { if (d.step) d.step(L, dt); }; L.draw = function (dt, real) { if (d.draw) d.draw(L, dt, real); }; L.end = function () { if (d.end) d.end(L); }; return L;
    };
  };
  // things that must not all be lifted. list: [{ at: V3, size: [w, h, d], yaw, tilt, loaded }]. A loaded one groans as he takes the weight: let go
  S.slabs = function* (list, o) {
    var T = THREE, B = GB.Bits, root = G.level.root, left = 0, over = null, P = G.player; list.forEach(function (s, i) { var g = new T.BoxGeometry(s.size[0], s.size[1], s.size[2]); s.m = new T.Mesh(g, GB.Ink.plain(s.col || (i % 2 ? '#c9b9a4' : '#b3a6a8'))); s.m.castShadow = s.m.receiveShadow = true; s.m.position.copy(s.at); s.m.rotation.set(s.tilt || .2, s.yaw || 0, (i % 3 - 1) * .12, 'YXZ'); root.add(s.m); if (!s.loaded) left++; var warned = 0; s.u = GB.Use.add({ pos: s.at, r: 2.8, h: 4, hold: 1.5, once: false, label: 'Lift', when: function () { return !s.up && !over; }, each: function (k) { P.pose = 'hoist'; s.k = k; s.m.position.y = s.at.y + k * (s.loaded ? .10 : .3); if (s.loaded && k > .22 && !warned) { warned = 1; GB.Audio.play('groan'); GB.Audio.play('creak'); GB.Cam.shake(.35); GB.FX.puff(s.at.x, s.at.y + 1, s.at.z, 5, { s0: .4, s1: 2.6, col: GB.City.DUST, a: .8 }); GB.Hud.toast('Let go! It is holding something up', 1); } if (k < .1) warned = 0; }, act: function () { P.pose = null; if (s.loaded) { over = 'down'; return; } s.up = true; left--; GB.Audio.play('lift'); GB.run(function* () { var t = 0, a = s.at.clone(), d = new T.Vector3().subVectors(a, o.mid).setY(0).normalize().multiplyScalar(7); yield function (dt) { t += dt / 1.1; var k = Math.min(1, t); s.m.position.set(a.x + d.x * k, a.y + Math.sin(k * Math.PI) * 3.4 - k * (a.y - .3), a.z + d.z * k); s.m.rotation.x += dt * .8; return t >= 1; }; GB.Audio.play('slam', { vol: .5 }); GB.Cam.shake(.25); GB.FX.puff(a.x + d.x, .5, a.z + d.z, 6, { s0: .5, s1: 3.4, col: GB.City.DUST, a: .8, speed: 3 }); }); if (o.each) o.each(left); } }); s.u.loaded = s.loaded; });
    var idle = 0; yield function (dt) { if (!GB.Use.k) { if (P.pose === 'hoist') P.pose = null; list.forEach(function (s) { if (!s.up) s.m.position.y = s.at.y; }); } G.level.bot = { go: (list.filter(function (s) { return !s.up && !s.loaded; })[0] || {}).at }; return over || left <= 0; }; G.level.bot = null; list.forEach(function (s) { GB.Use.remove(s.u); }); P.pose = null; return over;
  };
  // from here to there while the picture is dark
  S.jump = function* (o) { var f = GB.fade(1, o.out || .45), P = G.player; yield f; GB.hush(); if (o.at) { P.carry = null; P.pose = null; P.place(o.at[0], o.at[1], o.at[2], o.at[3] || 0); GB.Cam.snap(o.at[3] || 0, o.at[4] || 0); GB.Cam.cine = null; } if (o.atmos) GB.R.setAtmos(o.atmos); if (o.go) o.go(); yield o.wait || .2; f = GB.fade(0, o.in || .5); if (!o.quick) yield f; };
  // a fight in rounds: [[kind, x, y, z], ...] each. Between rounds a breath, and a little strength back
  S.fight = function* (rounds, o) { o = o || {}; var A = GB.Audio; if (A) A.heat(1); for (var i = 0; i < rounds.length; i++) { var r = S.foes(rounds[i]); r.l.forEach(function (f) { if (f.kind !== 'stray') f.set('come'); }); if (o.boss) GB.Hud.boss(r.l[0], o.boss); if (o.round) o.round(i, r); GB.Hud.goal(o.goal || 'Stop them', rounds[i].length > 1 ? { n: 0, of: r.l.length } : null); var last = r.l.length; yield function (dt) { var n = r.left(); if (n !== last) { last = n; if (r.l.length > 1) GB.Hud.goal(o.goal || 'Stop them', { n: r.l.length - n, of: r.l.length }); } if (o.each) o.each(i, r, dt); return n === 0; }; G.player.hp = Math.min(G.player.hpMax, G.player.hp + G.player.hpMax * .35); yield 1.1; } if (A) A.heat(0); GB.Hud.goal(null); };
  // the shaders of the things below, made while the chapter loads
  GB.R.early.push(function () { return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xfff4dc })); }, function () { return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), GB.Ink.wrap(new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(document.createElement('canvas')) }), { key: 'sign' })); });
  // rings to fly through
  S.rings = function* (pts, o) { var T = THREE, g = new T.TorusGeometry(o.r || 9, .32, 5, 28), m = new T.MeshBasicMaterial({ color: 0xfff4dc }), l = pts.map(function (p, i) { var r = new T.Mesh(g, m); r.position.copy(p); var a = i ? pts[i - 1] : G.player.pos; r.lookAt(p.x * 2 - a.x, p.y, p.z * 2 - a.z); r.visible = false; G.level.root.add(r); return r; }); for (var i = 0; i < pts.length; i++) { if (o.at) o.at(i); GB.Hud.goal(o.goal, { n: i, of: pts.length }); GB.Hud.mark('goal', pts[i], { r: 4, up: 0 }); l[i].visible = true; if (l[i + 1]) l[i + 1].visible = true; yield function () { return G.player.cpos.distanceTo(pts[i]) < (o.r || 9) + 2; }; l[i].visible = false; GB.Audio.play('goal'); GB.FX.ring(pts[i].x, pts[i].y, pts[i].z, 6, 26, .5, [1.3, 1.1, .7], { face: 1 }); } GB.Hud.unmark('goal'); l.forEach(function (r) { G.level.root.remove(r); }); g.dispose(); m.dispose(); };
  // writing on a big board
  S.sign = function (w, h, draw, x, y, z, yaw) { var T = THREE, c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); draw(c.getContext('2d'), c.width, c.height); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; var m = new T.Mesh(new T.PlaneGeometry(w, h), GB.Ink.wrap(new T.MeshLambertMaterial({ map: t }), { key: 'sign' })); m.position.set(x, y, z); m.rotation.y = yaw || 0; G.level.root.add(m); return m; };
  // the bodies of the buildings near a point, tallest first
  S.roofs = function (x, z, r) { return GB.City.list.filter(function (b) { return Math.hypot(b.x + b.w / 2 - x, b.z + b.d / 2 - z) < r; }).sort(function (a, b) { return b.ny - a.ny; }); }; S.top = function (b) { return new THREE.Vector3(b.x + b.w / 2, b.y0 + b.h, b.z + b.d / 2); };
})();
