/*
 * Road blocks (RP.RoadBlock): Halcyon's men across the coast road, waiting for you.
 *
 * A mission lists its blocks in `blocks`. Each is a place along the road (s: metres along RP.Pursuit's road line) and what stands
 * there, every thing at [a, n]: metres further along the road, metres to the right of its middle (towards the sea).
 *   cars: [[a, n, turn], ...]   black saloons, parked and empty, yours to take (turn: degrees from the way the road goes)
 *   bar:  [a, n, width]         a striped wooden barrier over the gap that is left: any car goes through it
 *   gas:  [a, n]                a pallet of gas bottles. Shot at, it hisses for a moment and goes up, and the car named by
 *                               `over` (its number in cars) is thrown over the wall
 *   men:  [[type, a, n], ...]   they stand behind the cars, which are cover for them like any wall
 *   say:  [[metres before it, line], ...]   what comes over the radio as you get near
 * A block is set up while you are out of its sight (`from`: how far along the road you have to be) and is cleared away when you are
 * well past it. No traffic drives up to it meanwhile (RP.Traffic.shut), and the helicopter leaves its gun runs for later.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, V = RP.Vehicles, RB = RP.RoadBlock = { list: [] };
  var TN = RB.TUNE = {
    eyes: 2.3, see: 112,                // how much further than other guards they see, being on the lookout; from how near they know you
    gas: { hp: 26, fuse: 0.42, r: 7.5, dmg: 170, out: 8.6, up: 6.6 },   // out, up: how the car beside it goes over the wall (m/s)
    bar: { cost: 0.95, hurt: 2.5 },     // what going through the barrier takes: of your speed, of the car's health
    past: 165, shut: 125                // metres past it before it is cleared away; no traffic within that of it
  };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ==================================================================================== what it is made of
  // boxes and turned things of many colours, joined into one shape
  function Pile() { this.p = []; this.n = []; this.c = []; this.u = []; }
  Pile.prototype.put = function (geo, hex, x, y, z, rx, ry, rz) {
    var g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(1, 1, 1)));
    var c = RP.col(hex), i, a = g.attributes; for (i = 0; i < a.position.array.length; i++) { this.p.push(a.position.array[i]); this.n.push(a.normal.array[i]); }
    for (i = 0; i < a.position.count; i++) { this.c.push(c.r, c.g, c.b); this.u.push(a.uv.array[i * 2], a.uv.array[i * 2 + 1]); } return this;
  };
  Pile.prototype.box = function (hex, w, h, d, x, y, z, rx, ry, rz) { return this.put(new T.BoxGeometry(w, h, d), hex, x, y, z, rx, ry, rz); };
  Pile.prototype.done = function () {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); return g;
  };
  // red and white stripes, the paint knocked off here and there
  function stripes() {
    var c = document.createElement('canvas'), x, i, r = M.rng(41); c.width = 512; c.height = 64; x = c.getContext('2d'); x.fillStyle = '#ddd6c6'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#a5241b';
    for (i = -1; i < 8; i += 2) { x.beginPath(); x.moveTo(i * 73, 64); x.lineTo(i * 73 + 73, 64); x.lineTo(i * 73 + 137, 0); x.lineTo(i * 73 + 64, 0); x.fill(); }
    for (i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(92,70,46,' + (0.25 + r() * 0.6) + ')' : 'rgba(60,50,40,0.12)'; x.fillRect(r() * 512, r() < 0.5 ? r() * 7 : r() * 64, 1 + r() * 16, 0.6 + r() * 2.2); }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  var KIT = null;   // made once, kept for good
  function kit() {
    if (KIT) return KIT; var wood = '#7d6245', dark = '#5e4934', i, k, P = new Pile();
    // a trestle: two pairs of legs, a rail along the top, a lantern on one end of it
    [-1, 1].forEach(function (s) { P.box(s > 0 ? wood : dark, 0.055, 1.06, 0.075, s * 0.17, 0.5, 0.19, -0.34).box(s > 0 ? dark : wood, 0.055, 1.06, 0.075, s * 0.17, 0.5, -0.19, 0.34); });
    P.box(wood, 0.46, 0.07, 0.09, 0, 0.99, 0).box(dark, 0.42, 0.05, 0.03, 0, 0.32, 0.27).box(dark, 0.42, 0.05, 0.03, 0, 0.32, -0.27);
    var trestle = P.done(), lamp = new Pile().put(new T.CylinderGeometry(0.055, 0.06, 0.13, 10), '#d8321f', 0, 1.1, 0).put(new T.CylinderGeometry(0.03, 0.062, 0.05, 10), '#2b2c2e', 0, 1.19, 0).put(new T.CylinderGeometry(0.066, 0.066, 0.025, 10), '#2b2c2e', 0, 1.035, 0).done();
    // a gas bottle: a turned body with a foot ring, the collar round its valve
    var prof = [[0.0, 0.03], [0.12, 0.03], [0.125, 0], [0.135, 0], [0.135, 0.05], [0.152, 0.09], [0.155, 0.14], [0.155, 0.60], [0.145, 0.67], [0.105, 0.735], [0.045, 0.765], [0.03, 0.765]].map(function (q) { return new T.Vector2(q[0], q[1]); });
    function bottle(P, hex, x, z, turn) {
      P.put(new T.LatheGeometry(prof, 14), hex, x, 0, z).put(new T.CylinderGeometry(0.0157, 0.0157, 0.075, 6), '#b08a3e', x, 0.80, z).put(new T.CylinderGeometry(0.034, 0.034, 0.02, 8), '#3a3c3f', x, 0.845, z).put(new T.CylinderGeometry(0.157, 0.157, 0.05, 14, 1, true), '#d9d4c8', x, 0.46, z);
      return P.put(new T.CylinderGeometry(0.094, 0.104, 0.13, 14, 1, true, 0, 4.9), hex, x, 0.795, z, 0, turn).put(new T.TorusGeometry(0.095, 0.008, 5, 16, 4.9), hex, x, 0.86, z, -Math.PI / 2, 0, turn - 1.57);   // the collar, open towards the valve
    }
    var L = new Pile(), one = bottle(new Pile(), '#b8531f', 0, 0, 0).done(); one.translate(0, -0.4, 0);
    for (i = 0; i < 3; i++) L.box(dark, 1.2, 0.08, 0.09, 0, 0.04, (i - 1) * 0.36); for (i = 0; i < 7; i++) L.box(i % 3 ? wood : '#8c7256', 0.13, 0.022, 0.86, -0.53 + i * 0.177, 0.092, 0);
    var stand = new Pile(); for (i = 0; i < 3; i++) for (k = 0; k < 2; k++) bottle(stand, (i + k * 2) % 3 === 1 ? '#8f969a' : '#b8531f', (i - 1) * 0.37, (k - 0.5) * 0.38, i * 2.1 + k); var sg = stand.done(); sg.translate(0, 0.104, 0);
    var plank = new T.BoxGeometry(1, 0.2, 0.03), half = [0, 1].map(function (h) { var g = plank.clone(), uv = g.attributes.uv; for (i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (h ? 0.5 : 0)); return g; });
    var tex = stripes();
    return (KIT = {
      trestle: trestle, lamp: lamp, pallet: L.done(), bottles: sg, one: one, half: half,
      wood: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 }), tin: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, side: T.DoubleSide }), paint: new T.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0 }),
      glow: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, emissive: RP.col('#ff2a10'), emissiveIntensity: 0.5 })
    });
  }
  function mesh(geo, mat, g, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }

  // ==================================================================================== setting it up
  var _p = {}, _v = new T.Vector3();
  function spot(b, a, n) { var q = RP.Pursuit.road().at(b.def.s + a, n, _p); return { x: q.x, z: q.z, h: q.h, y: W.ground(q.x, q.z, q.y + 0.4, 0.4).y }; }
  function build(b) {
    var d = b.def, K = kit(), S = RP.R.scene, q, g, w; b.state = 1; b.t = 0;
    RP.Traffic.shut = [d.s - TN.shut, d.s + TN.shut]; RP.Traffic.empty();
    b.cars = d.cars.map(function (c) { q = spot(b, c[0], c[1]); var v = V.spawn('berlina', q.x, q.z, q.h + c[2] * Math.PI / 180, '#0f1114', q.y); v.ai = { team: 'guard', out: true, post: true, role: 'post' }; RP.Cars.lamps(v.g, true); keep(b, v); return v; });
    if (d.bar) {
      q = spot(b, d.bar[0], d.bar[1]); w = d.bar[2]; g = b.bar = new T.Group(); g.position.set(q.x, q.y, q.z); g.rotation.y = q.h; S.add(g); g.userData.w = w;
      [-1, 1].forEach(function (s, i) {
        mesh(K.trestle, K.wood, g, s * (w / 2 - 0.34), 0, 0); mesh(K.lamp, K.glow, g, s * (w / 2 - 0.34), 0, 0);
        [0.86, 0.5].forEach(function (y) { mesh(K.half[i], K.paint, g, s * w / 4, y, -0.2 - (y < 0.7 ? 0.09 : 0)).scale.x = w / 2 - 0.004; });
      });
    }
    if (d.gas) {
      q = spot(b, d.gas[0], d.gas[1]); g = new T.Group(); g.position.set(q.x, q.y, q.z); g.rotation.y = q.h + 0.12; S.add(g); mesh(K.pallet, K.wood, g); mesh(K.bottles, K.tin, g);
      b.gas = { g: g, at: g.position, hp: TN.gas.hp, t: 0, by: null };
      b.gas.box = W.addBox({ x: q.x, z: q.z, y0: q.y, y1: q.y + 0.95, hx: 0.56, hz: 0.38, yaw: q.h + 0.12, mat: 'metal', kind: 'gas', dyn: true, onHit: function (hit, dir, def, who, k) { var s = b.gas; if (!s) return; s.hp -= (def && def.dmg || 10) * (k || 1); if (s.hp <= 0) light(b, who, TN.gas.fuse); } });
    }
    b.men = (d.men || []).map(function (m) {
      q = spot(b, m[1], m[2]); var g = RP.AI.spawnGuard(m[0], { x: q.x, z: q.z, y: q.y, yaw: q.h + Math.PI }, { holds: true, weapon: m[3] }); g.eyes = TN.eyes; return g;
    });
  }
  // the places behind a parked car where a man can stand and shoot over it; new ones when the car has been pushed somewhere else
  function keep(b, v) { W.coverDrop(v.box); v._kept = { x: v.pos.x, z: v.pos.z }; W.coverFor(v.box); }
  function drop(v) { if (v._kept) { W.coverDrop(v.box); v._kept = null; } }

  // ==================================================================================== what becomes of it
  // the barrier in pieces: vx, vz, what went through it (m/s)
  function smash(b, vx, vz) {
    var g = b.bar; if (!g) return; b.bar = null; var sp = Math.hypot(vx, vz), at = _v.set(g.position.x, g.position.y + 0.8, g.position.z).clone(); g.updateMatrixWorld(true);
    g.children.slice().forEach(function (o, i) { if (o.geometry === KIT.lamp && RP.R.qname === 'low') return; var k = rnd(0.45, 1.02); RP.Items.debris(o, new T.Vector3(vx * k + rnd(-1, 1) * (1 + sp * 0.1), rnd(1.2, 2.6) + sp * rnd(0.08, 0.2), vz * k + rnd(-1, 1) * (1 + sp * 0.1))); });
    RP.R.scene.remove(g); var l = sp || 1; for (var i = -1; i < 2; i++) { var x = at.x + Math.cos(g.rotation.y) * i * 0.9, z = at.z - Math.sin(g.rotation.y) * i * 0.9; RP.FX.chunks(x, at.y - 0.1, z, vx / l * 2, 0.8, vz / l * 2, i ? '#c9bfa9' : '#a5241b', 9); RP.FX.dust(x, at.y - 0.4, z, vx / l, 0.4, vz / l, '#b9ab92', 3, 0.3, 2); }
    RP.Audio.impact('wood', at, 1.5); if (sp > 4) RP.Audio.crash(at, 1.15);
  }
  function light(b, who, t) { var s = b.gas; if (!s) return; if (who) s.by = who; if (!s.t) { s.t = t; RP.Audio.puff(s.at); } else s.t = Math.min(s.t, t); }
  function boom(b) {
    var s = b.gas, G = TN.gas, me = RP.G.player, v = b.cars[b.def.over || 0], q = b.def, at = s.at.clone(), h = s.g.rotation.y, i; b.gas = null; RP.R.scene.remove(s.g); W.dropBox(s.box); at.y += 0.5;
    var ox = -Math.cos(h), oz = Math.sin(h);   // (towards the sea)
    var gone = v && !v.gone && !v.fly && v !== me.vehicle && Math.hypot(v.pos.x - at.x, v.pos.z - at.z) < G.r; if (gone) v.box.off = true;   // (the car goes with it: it shelters nobody)
    RP.Combat.explode(at, G.r, G.dmg, s.by, v); RP.FX.burnAt(at.x, at.y - 0.5, at.z, 9);
    for (i = 0; i < 3; i++) { var m = new T.Mesh(KIT.one, KIT.tin); m.castShadow = true; m.position.copy(at); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); RP.Items.debris(m, new T.Vector3(ox * rnd(-3, 6) + rnd(-3, 3), rnd(5, 10), oz * rnd(-3, 6) + rnd(-3, 3))); }
    if (gone) { drop(v); v.by = s.by; V.fling(v, ox * G.out + Math.sin(h) * 2.4, G.up, oz * G.out + Math.cos(h) * 2.4); }
    if (b.bar && Math.hypot(b.bar.position.x - at.x, b.bar.position.z - at.z) < G.r) smash(b, ox * 7 + Math.sin(h) * 3, oz * 7 + Math.cos(h) * 3);
  }
  // another blast near the bottles sets them off (C.explode)
  RB.blast = function (pos, radius, who) { RB.list.forEach(function (b) { if (b.gas && Math.hypot(b.gas.at.x - pos.x, b.gas.at.z - pos.z) < radius * 0.75 && Math.abs(b.gas.at.y - pos.y) < 4) light(b, who, 0.1); if (b.bar && Math.hypot(b.bar.position.x - pos.x, b.bar.position.z - pos.z) < radius * 0.7) { var dx = b.bar.position.x - pos.x, dz = b.bar.position.z - pos.z, l = Math.hypot(dx, dz) || 1; smash(b, dx / l * 6, dz / l * 6); } }); };

  // metres to the next one standing in your way (Infinity: none)
  RB.ahead = function () { var u = RP.Pursuit.you(), best = Infinity; RB.list.forEach(function (b) { var d = (b.def.s - u.s) * u.dir; if (b.state === 1 && d > 0 && d < best) best = d; }); return best; };

  // ==================================================================================== step by step
  RB.start = function (defs) { RB.clear(); RB.list = (defs || []).map(function (d) { return { def: d, state: 0, said: 0, cars: [], men: [], bar: null, gas: null }; }); };
  RB.clear = function () { RB.list.forEach(function (b) { if (b.bar) RP.R.scene.remove(b.bar); if (b.gas) { RP.R.scene.remove(b.gas.g); W.dropBox(b.gas.box); } b.cars.forEach(drop); }); RB.list = []; if (RP.Traffic) RP.Traffic.shut = null; };
  RB.update = function (dt) {
    if (!RB.list.length || !RP.Pursuit.road()) return; var p = RP.G.player, u = RP.Pursuit.you(); if (!p) return;
    RB.list.forEach(function (b) {
      var d = b.def; if (b.state === 2) return;
      if (b.state === 0) { if (u.s > d.s - 60) b.state = 2; else if (u.s > d.from && u.off < 30) build(b); return; }
      b.t += dt; (d.say || []).forEach(function (q, i) { if (!(b.said & 1 << i) && u.s > d.s - q[0] && u.s < d.s - 25) { b.said |= 1 << i; RP.emit('sub', q[1], q[2] || 4); } });
      // they have been told who is coming
      if (!b.up && p.alive && Math.abs(d.s - u.s) < TN.see && u.off < 14) { b.up = true; b.men.forEach(function (g) { if (g.alive && g.state !== 'combat') { RP.AI.alertGuard(g, p.pos, true); g.react = rnd(0.1, 0.9); } }); }
      b.cars.forEach(function (v) { if (v._kept && (v.fly || v.gone || v.driver)) drop(v); else if (!v.fly && !v.gone && !v.driver && Math.abs(v.v) < 0.2 && (!v._kept || Math.hypot(v._kept.x - v.pos.x, v._kept.z - v.pos.z) > 0.4)) keep(b, v); });
      if (b.bar) through(b, p);
      if (b.gas) {
        if (b.gas.t > 0) { b.gas.t -= dt; var y = b.gas.at.y + 0.9; RP.FX.jet(b.gas.at.x, y, b.gas.at.z); if (b.gas.t <= 0) boom(b); }
        else V.list.forEach(function (v) { if (b.gas && Math.abs(v.v) > 5 && !v.gone && touches(v, b.gas.at.x, b.gas.at.z, 0.45, b.gas.at.y)) light(b, v.driver || null, 0.08); });
      }
      // well past it: it goes, once nobody sees it any more. (Cars and men are tidied away like those of a chase)
      if (u.s > d.s + TN.past || u.s < d.from - 90) {
        b.state = 2; if (b.bar) { RP.R.scene.remove(b.bar); b.bar = null; } if (b.gas) { RP.R.scene.remove(b.gas.g); W.dropBox(b.gas.box); b.gas = null; } b.cars.forEach(function (v) { drop(v); v.ai.post = false; }); b.men.forEach(function (g) { g.fromCar = true; }); RP.Traffic.shut = null;
      }
    });
  };
  function touches(v, x, z, r, y) { var dx = x - v.pos.x, dz = z - v.pos.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw); return Math.abs(dx * c - dz * s) < v.ty.wid / 2 + r && Math.abs(dx * s + dz * c) < v.ty.len / 2 + r && Math.abs(y - v.pos.y) < 2; }
  function through(b, p) {
    var g = b.bar, w = g.userData.w / 2, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), i, v, dx, dz, n;
    for (i = 0; i < V.list.length && b.bar; i++) {
      v = V.list[i]; if (v.gone || v.fly || v.ty.water || Math.abs(v.v) + Math.abs(v.kx) + Math.abs(v.kz) < 1) continue; if (Math.hypot(v.pos.x - g.position.x, v.pos.z - g.position.z) > 6 || Math.abs(v.pos.y - g.position.y) > 2.5) continue;
      for (n = -2; n <= 2; n++) if (touches(v, g.position.x + c * w * n / 2, g.position.z - s * w * n / 2, 0.12, g.position.y)) break; if (n > 2) continue;
      var h = v.yaw - v.slip, mine = v === p.vehicle; smash(b, Math.sin(h) * v.v + v.kx, Math.cos(h) * v.v + v.kz); v.v *= TN.bar.cost; V.harm(v, TN.bar.hurt, null); if (mine) { RP.Cam.shake(0.45); RP.haptic('boom', 0.4); }
    }
    if (b.bar && !p.vehicle && p.alive) { dx = p.pos.x - g.position.x; dz = p.pos.z - g.position.z; if (Math.abs(dx * c - dz * s) < w + 0.25 && Math.abs(dx * s + dz * c) < 0.55 && Math.abs(p.pos.y - g.position.y) < 1.5) smash(b, Math.sin(p.yaw) * 1.8, Math.cos(p.yaw) * 1.8); }
  }
})();
