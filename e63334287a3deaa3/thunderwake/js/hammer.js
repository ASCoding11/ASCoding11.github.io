/*
 * The hammer (TW.Hammer), and anything else that is thrown and has a will of its own or none (the borrowed axe).
 *
 *   var h = TW.Hammer({ name: 'hammer', keep: true })      keep: it comes when it is called. Without, it lies where it lands
 *   h.st   hand · out · stuck · pin · shake · back · whirl · away (the story has it)
 *   h.own(P)   whose hand it goes to: { actor, hand(out), caught(speed) }     h.toss(from, dir, { full, k })   h.call()
 *   h.n    the lightning in it, 0..3
 *
 * It is one point with a spin. Out, it goes where the view goes, as far as a heavy thing can turn; back, it takes a curve that
 * always ends in the hand, and nothing in between stays standing. TW.Storm calls the lightning.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, W = TW.W, F = TW.FX, C = TW.Combat, Cam = TW.Cam, V3 = T.Vector3, Q4 = T.Quaternion, TH = TW.TUNING.hammer, BAL = .26, UP = new V3(0, 1, 0), NW = { noWater: true };
  var v0 = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), q0 = new Q4(), q1 = new Q4(), m4 = new T.Matrix4(), bx = new V3(), by = new V3(), bz = new V3();
  function A(n, p, o) { if (TW.Audio) { if (p) TW.Audio.at(n, p, o); else TW.Audio.play(n, o); } }
  function look(z, up, out) { bz.copy(z).normalize(); bx.crossVectors(up, bz); if (bx.lengthSq() < 1e-6) bx.set(1, 0, 0); bx.normalize(); by.crossVectors(bz, bx); return out.setFromRotationMatrix(m4.makeBasis(bx, by, bz)); }

  TW.Hammer = function (o) {
    o = Object.assign({ name: 'hammer', keep: true, speed: TH.speed, range: TH.range, dmg: TH.dmg, grav: 0, bend: TH.bend }, o); var mesh = TW.Props.make(o.name); mesh.userData.single = true;
    var h = { o: o, mesh: mesh, st: 'hand', p: new V3(), pp: new V3(), d: new V3(0, 0, 1), q: new Q4(), n: 0, t: 0, L: 0, foe: null, box: null, full: false, a: 0, hum: null, P: null, k: 1, glow: 0 }, hit = [], p0 = new V3(), cp = new V3(), hand = new V3(), nrm = new V3(), T0 = 1, sp = 0, trail = null, trail2 = null, axis = new V3(1, 0, 0), free = 0, thru = null, thruAt = .5, homeQ = new Q4(), aimWas = new V3();
    h.own = function (P) { h.P = P; h.st = 'hand'; P.actor.hold(mesh); };
    function loosen() { var a = h.P && h.P.actor; mesh.getWorldPosition(v0); mesh.getWorldQuaternion(q0); if (a && a.held === mesh) a.hold(null); if (mesh.parent) mesh.parent.remove(mesh); TW.R.scene.add(mesh); mesh.position.copy(v0); mesh.quaternion.copy(q0); mesh.scale.setScalar(1); h.q.copy(q0); h.p.copy(v0).addScaledVector(v1.set(0, 0, BAL).applyQuaternion(q0), 1); h.pp.copy(h.p); }
    function streak(on) { if (trail) trail.end(); if (trail2) trail2.end(); trail = trail2 = null; if (!on) return; trail = F.trail({ col: [.62, .72, .86], w: .15, life: .22, n: 30, look: 0, a: .5, gap: .008 }); if (h.n >= 1 && o.keep) trail2 = F.trail({ col: [1.1, 2.0, 4.6], w: .34, life: .34, n: 34, look: 3, a: .9, gap: .01 }); }
    h.toss = function (from, dir, x) { h.sk = 0; h.next = null;
      x = x || {}; loosen(); h.p.copy(from); h.pp.copy(from); h.d.copy(dir).normalize(); h.st = 'out'; h.t = 0; h.L = 0; h.full = !!x.full; h.k = x.k || 1; h.foe = null; h.box = null; hit.length = 0; h.a = 0; sp = o.speed * (x.full ? 1.12 : 1); h.vy = 0; free = 0; h.straight = !!x.straight; streak(true); aimWas.copy(C.aim.p);
      if (TW.Audio && o.keep) { h.hum = TW.Audio.loop('hum'); h.hum.set(.8, 1); } A('throw'); F.ring(from.x, from.y, from.z, .15, 1.5, .18, [.9, 1, 1.15], { n: h.d.clone(), a: .5 }); return h;
    };
    // everything it goes through between two points, once each way
    function sweep(a, b, r, dmg, kind) {
      v0.subVectors(b, a); var L = v0.length(), n = 0, i; if (L < 1e-4) return 0; v0.divideScalar(L); v3.copy(v0);
      for (i = 0; i < hit.length; i++) { hit[i]._g = hit[i].ghost; hit[i].ghost = true; }
      var f, list = []; while (n++ < 5 && (f = C.rayFoes(a, v3, L, r))) { list.push([f.foe, f.t, f.part]); f.foe._g = f.foe.ghost; f.foe.ghost = true; hit.push(f.foe); }
      for (i = 0; i < hit.length; i++) hit[i].ghost = hit[i]._g;
      return list.map(function (e) { return { foe: e[0], t: e[1], part: e[2], at: a.clone().addScaledVector(v3, e[1]), dir: v3.clone(), dmg: dmg, kind: kind }; });
    }
    function strike(e) {
      var heavy = h.full && h.st === 'out', dm = e.dmg * h.k * (heavy ? 1.35 : 1), solid = e.foe.solid; C.hit(e.foe, dm, { kind: e.kind, from: h.p.clone(), dir: e.dir, at: e.at, force: heavy ? 16 : 11, part: e.part, full: heavy }); if (e.foe.blocked) { e.foe.blocked = false; solid = true; } var k = heavy ? 1.4 : 1;
      F.sparks(e.at.x, e.at.y, e.at.z, -e.dir.x, .5, -e.dir.z, 12 * k, { col: [3, 5, 9], speed: 9 }); F.ring(e.at.x, e.at.y, e.at.z, .15, 1.9 * k, .18, [1.5, 2.1, 3], { n: e.dir, a: .8 }); F.puff(e.at.x, e.at.y, e.at.z, 3, { s0: .2, s1: 1.2, speed: 2.4, a: .35, col: [.75, .8, .85] }); F.light(e.at, 14, .12, [.6, .8, 1], 8); A('hamHit', e.at, { rate: M.rnd(.93, 1.07) }); Cam.shake(.14 * k); TW.hitstop(.045); TW.haptic('hammer'); if (h.P && h.P.earn) h.P.earn(dm * .0005, dm); if (!solid && h.st === 'out' && o.keep && h.P && h.P.isHero && TW.Runes && TW.Runes.has('skip') && h.sk < 2) onward(e.foe, e.at); return solid;
    }
    // on to the next one (a rune): the nearest it can see from there
    function onward(f0, at) { var best = null, bs = 15; TW.G.foes.forEach(function (f) { if (!f.alive || f.ghost || f.untouch || f === f0 || f.near || hit.indexOf(f) >= 0) return; var d = f.c.distanceTo(at); if (d < bs && W.los(at.x, at.y, at.z, f.c.x, f.c.y, f.c.z)) { bs = d; best = f; } }); if (!best) return; h.sk++; h.next = best; h.d.subVectors(best.aim || best.c, at).normalize(); h.L = Math.min(h.L, Math.max(0, o.range - bs - 8)); free = 0; F.arcs(at.x, at.y, at.z, .9, 3); }
    function smashBox(b, at, d, kind) { if (b.smash) { b.smash(h.P, kind, at.clone(), d); return b.off || b.frail; } if (b.hit) b.hit(TH.dmg * h.k, kind, at.clone(), d); return false; }
    function stick(at, n, box) {
      h.st = 'stuck'; h.t = 0; h.box = box || null; nrm.copy(n); v1.copy(n).negate(); if (Math.abs(n.y) < .7) v1.addScaledVector(UP, -.35); else v1.addScaledVector(h.d, .55); look(v1.normalize(), Math.abs(n.y) > .7 ? h.d : UP, h.q); h.p.copy(at).addScaledVector(n, .05); h.pp.copy(h.p); streak(false); quiet();
      F.chips(at.x, at.y, at.z, n.x, n.y + .2, n.z, 12, box && /wood/.test(box.mat) ? [.30, .21, .13] : [.24, .23, .22], { speed: 6 }); F.puff(at.x, at.y, at.z, 4, { s0: .15, s1: 1.1, speed: 1.6, a: .4 }); F.sparks(at.x, at.y, at.z, n.x, n.y, n.z, 9); F.mark(at.x, at.y, at.z, n.x, n.y, n.z, .8, -.3, 30); Cam.shake(.16); A(box && /wood/.test(box.mat) ? 'hamWood' : 'hamStone', at); TW.emit('noise', at, 26, h.P); TW.emit('hammerStuck', h, box);
    }
    function quiet() { if (h.hum) { h.hum.stop(); h.hum = null; } }
    h.release = function () { var f = h.foe; h.foe = null; if (f && f.unpin) f.unpin(); };
    h.call = function () {
      if (!o.keep || h.st === 'hand' || h.st === 'back' || h.st === 'shake' || h.st === 'whirl' || h.st === 'away') return false; h.was = h.st; h.st = 'shake'; h.t = 0; A('call'); return true;
    };
    // on the way home it goes through whoever is nearest to its road: that is what "call it back through them" promises
    function pickThru(D) {
      thru = null; if (D < 3 || !h.P.isHero) return; var bs = Math.min(5.5, 1.2 + D * .22), dx = hand.x - p0.x, dz = hand.z - p0.z, L2 = dx * dx + dz * dz; if (L2 < 4) return;
      TW.G.foes.forEach(function (f) { if (!f.alive || f.ghost || f.near || f.untouch) return; var s = ((f.c.x - p0.x) * dx + (f.c.z - p0.z) * dz) / L2; if (s < .10 || s > .94 || Math.abs(f.c.y - (p0.y + (hand.y - p0.y) * s)) > 4) return; var off = Math.abs((f.c.x - p0.x) * dz - (f.c.z - p0.z) * dx) / Math.sqrt(L2); if (off < bs) { bs = off; thru = f; thruAt = M.clamp(s, .2, .86); } });
    }
    function bendThru(w) { if (!thru) return; if (!thru.alive || w > thruAt - .04) { thru = null; return; } var s = thruAt, k = 1 / (2 * s * (1 - s)); cp.copy(thru.c).addScaledVector(p0, -(1 - s) * (1 - s)).addScaledVector(hand, -s * s).multiplyScalar(k); }
    function fly() { // home
      if (h.box && h.box.pulled) h.box.pulled(h); if (h.was === 'pin' && h.foe) { var f = h.foe; h.release(); v1.subVectors(h.P.cpos, h.p).setY(1).normalize(); C.hit(f, TH.backDmg * h.k, { kind: 'back', from: h.p.clone(), dir: v1.clone(), at: h.p.clone(), force: 9 }); }
      if (h.was === 'stuck') { F.chips(h.p.x, h.p.y, h.p.z, nrm.x, nrm.y, nrm.z, 8, [.24, .22, .2], { speed: 5 }); F.puff(h.p.x, h.p.y, h.p.z, 3, { s1: 1 }); A('pull', h.p); }
      h.st = 'back'; h.t = 0; h.foe = h.box = null; hit.length = 0; p0.copy(h.p); h.P.hand(hand); var D = p0.distanceTo(hand); T0 = M.clamp(.16 + D / 52, .22, TH.home); v0.subVectors(hand, p0); v1.crossVectors(v0, UP).normalize(); var sd = v1.dot(Cam.right) >= 0 ? 1 : -1; cp.copy(p0).lerp(hand, .45).addScaledVector(v1, sd * Math.min(7, D * .20)); cp.y += .5 + D * .05; if (h.was !== 'stuck' && h.was !== 'pin') cp.addScaledVector(h.d, Math.min(6, D * .3)); pickThru(D); streak(true); if (!h.hum && TW.Audio) h.hum = TW.Audio.loop('hum');
    }
    h.step = function (dt) {
      h.pp.copy(h.p); h.t += dt; var i, e, l;
      if (h.st === 'hand' || h.st === 'whirl' || h.st === 'away') return;
      if (h.st === 'out') {
        // it goes where you look, as far as something that heavy can turn
        var A_ = C.aim, tg = null; if (!h.straight && h.P && h.P.isHero) { tg = A_.foe ? A_.p : A_.lock ? (A_.lock.aim || A_.lock.c) : A_.p; if (h.sk) tg = h.next && h.next.alive ? h.next.aim || h.next.c : null; else if (A_.foe && hit.indexOf(A_.foe) >= 0 || A_.lock && hit.indexOf(A_.lock) >= 0) tg = null; } else if (h.home && h.home.alive !== false) tg = h.home.cpos || h.home.aim || h.home.c;
        free -= dt; if (tg && free <= 0) { v0.subVectors(tg, h.p); l = v0.length(); if (l < 1.6) { free = .35; } else { v0.divideScalar(l); var dot = M.clamp(v0.dot(h.d), -1, 1), an = Math.acos(dot), mx = o.bend * (h.k > 1 ? 2 : 1) * (1 + h.t * 1.2) * dt; if (an > 1e-3) { if (an <= mx) h.d.copy(v0); else { v1.crossVectors(h.d, v0); if (v1.lengthSq() < 1e-8) v1.copy(UP); h.d.applyAxisAngle(v1.normalize(), mx); } } } }
        if (o.grav) { h.vy -= o.grav * dt; h.d.y += h.vy * dt / sp * 1.0; h.d.normalize(); }
        var len = sp * dt, r = W.ray(h.p.x, h.p.y, h.p.z, h.d.x, h.d.y, h.d.z, len + .12, NW), t = r ? Math.max(0, r.t - .02) : len, wet = false; if (r) r = { t: r.t, n: new V3(r.nx, r.ny, r.nz), box: r.box }; if (TW.Water && TW.Water.on && h.d.y < 0) { var tw = (h.p.y - TW.Water.height(h.p.x, h.p.z)) / -h.d.y; if (tw >= 0 && tw < t) { t = tw; wet = true; r = null; } }
        v2.copy(h.p).addScaledVector(h.d, t); e = sweep(h.p, v2, .30, o.dmg, o.kind || 'hammer');
        for (i = 0; i < (e.length || 0); i++) { var f = e[i].foe, st = strike(e[i]); if (h.st !== 'out') return; if (f.block && f.block === h.t0) { /* a shield took it */ } if (st || f.alive && h.full && f.pin && f.pin(h)) { h.p.copy(e[i].at); if (st) { if (o.keep) { h.was = 'out'; h.st = 'shake'; h.t = -.05; streak(false); } else drop(); return; } h.st = 'pin'; h.t = 0; h.foe = f; streak(false); quiet(); look(v0.copy(h.d), UP, h.q); A('pin', h.p); TW.hitstop(.08); Cam.shake(.3); return; } sp *= .96; if (!o.keep) { h.p.copy(e[i].at); drop(); return; } }
        h.L += t; h.p.copy(v2); if (wet) { F.splash(h.p.x, h.p.y, h.p.z, 1.6); A('splashM', h.p); if (o.keep) { h.was = 'out'; h.st = 'shake'; h.t = -.12; streak(false); } else { h.st = 'sunk'; quiet(); } TW.emit('hammerSea', h); return; }
        if (r) { if (r.box && smashBox(r.box, h.p, h.d, o.kind || 'hammer')) { sp *= .93; TW.hitstop(.03); return; } stick(h.p, r.n, r.box); return; }
        if (h.hum) h.hum.set(M.clamp(1.1 - h.p.distanceTo(TW.R.camera.position) / 60, .15, .9), .95 + .1 * Math.sin(h.t * 30));
        if (h.L > o.range && o.keep) { h.was = 'out'; h.st = 'shake'; h.t = TH.shake; } if (h.t > 4 && !o.keep) h.st = 'sunk'; return;
      }
      if (h.st === 'fall') { h.vy -= 20 * dt; h.p.addScaledVector(h.d, sp * dt); h.p.y += h.vy * dt; W.floor(h.p.x, h.p.y + .5, h.p.z, fl); if (h.p.y < fl.y + .1) { h.p.y = fl.y; if (fl.water) { F.splash(h.p.x, fl.y, h.p.z, 1); h.st = 'sunk'; } else stick(h.p, UP, null); } return; }
      if (h.st === 'stuck') { if (o.keep && !h.dry && TW.G.level && TW.G.level.sky !== false && (!h.P || !h.P.inside)) { var b4 = Math.floor(h.n); h.n = Math.min(TH.charges, h.n + TH.perSky * dt); if (Math.floor(h.n) > b4) { TW.Storm.sip(h.p); TW.emit('charge', h.n); } } return; }
      if (h.st === 'pin') { if (!h.foe || !h.foe.alive || h.foe.gone || !(h.foe.pinT > 0)) { if (h.foe) h.release(); drop(); return; } v0.copy(h.foe.pinAt ? h.foe.pinAt(v1) : h.foe.c); h.p.copy(v0); return; }
      if (h.st === 'shake') { if (h.t >= TH.shake) fly(); return; }
      if (h.st === 'back') {
        h.P.hand(hand); var u = Math.min(1, h.t / T0), w = Math.pow(u, 1.55), iw = 1 - w; bendThru(w); v2.set(0, 0, 0).addScaledVector(p0, iw * iw).addScaledVector(cp, 2 * iw * w).addScaledVector(hand, w * w); e = sweep(h.p, v2, .5, TH.backDmg, 'back'); for (i = 0; i < (e.length || 0); i++) strike(e[i]);
        v0.subVectors(v2, h.p); l = v0.length(); if (l > .02) { v0.divideScalar(l); var rr = W.ray(h.p.x, h.p.y, h.p.z, v0.x, v0.y, v0.z, l, NW); if (rr && rr.box && rr.box.smash && !rr.box.off && u < .9) rr.box.smash(h.P, 'back', new V3(rr.x, rr.y, rr.z), v0.clone()); h.d.copy(v0); }
        h.p.copy(v2); if (h.hum) h.hum.set(M.clamp(1.2 - (1 - w) * p0.distanceTo(hand) / 50, .2, 1), .9 + .7 * w); if (u >= 1) { quiet(); streak(false); h.st = 'hand'; h.P.actor.hold(mesh); h.P.caught(p0.distanceTo(hand)); } return;
      }
    };
    var fl = {};
    function drop() { streak(false); quiet(); h.st = 'fall'; h.vy = 2.5; sp = 1.5; h.d.multiplyScalar(-1).setY(0).normalize(); }
    h.drop = drop; h.quiet = quiet;
    // put somewhere by the story: standing on its head, or lying
    h.lay = function (x, y, z, n) { loosen(); h.p.set(x, y, z); h.pp.copy(h.p); nrm.copy(n || UP); look(v1.copy(nrm).negate().addScaledVector(v2.set(.2, 0, .1), 1).normalize(), UP, h.q); h.st = 'stuck'; h.t = 9; h.box = null; streak(false); };
    h.away = function () { quiet(); streak(false); if (h.P && h.P.actor.held === mesh) h.P.actor.hold(null); if (mesh.parent) mesh.parent.remove(mesh); h.st = 'away'; };
    h.draw = function (al, dt) {
      if (o.keep && (!h.P || h.P.isHero)) { h.glow = M.damp(h.glow, .03 + .055 * Math.floor(h.n) + .02 * h.n + (h.st === 'back' ? .22 : 0) + (h.hot || 0), 9, dt); TW.Props.glow.value = h.glow * (1 + .12 * Math.sin(G.time * 31)); }
      if (h.st === 'hand' || h.st === 'away' || h.st === 'whirl') return; if (h.st === 'sunk') { mesh.visible = false; return; } mesh.visible = true; v2.lerpVectors(h.pp, h.p, al);
      if (h.st === 'out' || h.st === 'back' || h.st === 'fall') {
        h.a += dt * (h.st === 'fall' ? 7 : 27); axis.crossVectors(UP, h.d); if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0); axis.normalize(); look(h.d, UP, q0); q1.setFromAxisAngle(axis, h.a); mesh.quaternion.copy(q1).multiply(q0);
        if (h.st === 'back') { var u = M.sat((h.t / T0 - .74) / .26); if (u > 0) { look(v0.copy(h.d).negate(), UP, homeQ); mesh.quaternion.slerp(homeQ, M.smooth(u)); } }
      } else { mesh.quaternion.copy(h.q); if (h.st === 'shake') { v2.x += M.rnd(-.03, .03); v2.y += M.rnd(-.03, .03); mesh.quaternion.multiply(q0.setFromAxisAngle(UP, M.rnd(-.12, .12))); } else if (h.st === 'stuck' && h.t < .3) mesh.quaternion.multiply(q0.setFromAxisAngle(v0.set(1, 0, 0), Math.sin(h.t * 70) * .12 * Math.exp(-h.t * 14))); if (h.n >= 1 && Math.random() < dt * 2.2 * h.n) F.arcs(v2.x, v2.y, v2.z, .5, 1); }
      v3.set(0, 0, 1).applyQuaternion(mesh.quaternion); if (trail) { trail.add(v2.x + v3.x * .08, v2.y + v3.y * .08, v2.z + v3.z * .08, 1); if (trail2) trail2.add(v2.x, v2.y, v2.z, 1); } mesh.position.copy(v2).addScaledVector(v3, -BAL); if (h.st !== 'stuck' && h.st !== 'pin') F.halo && F.glow(v2.x, v2.y, v2.z, .5 + .25 * h.n, [.10 + .12 * h.n, .2 + .24 * h.n, .4 + .5 * h.n], .04, 1);
    };
    h.dispose = function () { quiet(); streak(false); if (mesh.parent) mesh.parent.remove(mesh); };
    return h;
  };

  // ================================================================== lightning
  // TW.Storm.strike(at, { foe, dmg, k, jumps }): down out of the sky, then on through whatever it likes: iron first, water, the pinned, the next one.
  // Things that carry it are in TW.Storm.iron: { p (Vector3), r?, links: [others joined to it], zap(k, from) }
  var S = TW.Storm = { iron: [], pools: [] };
  function sky(p, k) {
    var top = v1.set(p.x + M.rnd(-9, 9), p.y + 58, p.z + M.rnd(-9, 9)), r = W.ray(p.x, p.y + 1.2, p.z, 0, 1, 0, 40, NW), roof = r && S.roofed; if (roof) top.set(p.x + M.rnd(-1, 1), p.y + 1.2 + r.t, p.z + M.rnd(-1, 1));
    F.bolt(top, p, { w: .62 * k, life: .22, col: [1.5, 2.4, 4.8], jag: roof ? .1 : .085, fork: 5, flick: .04, k: 1.3 }); F.bolt(top, p, { w: .18 * k, life: .30, col: [5, 6, 8], jag: .06, fork: 1, flick: .06, k: 1 });
    // bright where it lands, not the whole picture: a strike used to turn the screen white for a quarter of a second, worst in a hall, where the walls throw it back
    var hall = roof || TW.R.atmos && TW.R.atmos.inside;
    TW.R.strike(v2.subVectors(p, TW.R.camera.position).setY(30).normalize(), (hall ? .2 : .6) * k); if (TW.settings.flashes && TW.R.flash.x < .1) TW.R.flash.add(v3.set(.03, .042, .07).multiplyScalar(k)); F.light(v3.set(p.x, p.y + (hall ? 2.6 : 4), p.z), (hall ? 26 : 60) * k, .28, [.55, .75, 1], hall ? 20 : 30); F.glow(p.x, p.y, p.z, 5 * k, [2, 3, 5.5], .12); F.ring(p.x, p.y + .08, p.z, .3, 4.2 * k, .3, [1.4, 2.2, 4], { a: .8 }); F.sparks(p.x, p.y, p.z, 0, .8, 0, 30, { col: [2.6, 4.6, 9], speed: 13, spread: 1 }); F.arcs(p.x, p.y + .3, p.z, 1.5, 6);
  }
  S.sip = function (p) { F.bolt(v1.set(p.x + M.rnd(-3, 3), p.y + 30, p.z + M.rnd(-3, 3)), p, { w: .10, life: .14, jag: .1, fork: 1, k: .8 }); F.arcs(p.x, p.y, p.z, .8, 3); F.light(p, 14, .14, [.5, .75, 1], 9); A('sip', p); };
  function spark(a, b, k) { F.bolt(a, b, { w: .24 * k, life: .26, col: [1.3, 2.3, 5], jag: .15, fork: 2, flick: .04 }); F.bolt(a, b, { w: .07 * k, life: .3, col: [5, 6, 8], jag: .10, fork: 0 }); F.arcs(b.x, b.y, b.z, 1.1, 3); F.light(b, 26 * k, .2, [.5, .75, 1], 12); A('zap', b, { rate: M.rnd(.9, 1.15) }); }
  S.pool = function (p) { for (var i = 0; i < S.pools.length; i++) { var q = S.pools[i]; if (p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1 && p.y < q.y + 1.3) return q; } if (TW.Water && TW.Water.on && p.y - .95 < TW.Water.level + .12) return TW.Water; return null; };
  S.strike = function (at, o) {
    o = o || {}; var dmg = o.dmg || TH.bolt, k = o.k || 1, used = [], from = at.clone(); sky(from, k); A('bolt', from); Cam.quake(from, 7); TW.haptic('boom', .9); TW.emit('bolt', from, o); TW.emit('noise', from, 70, G.player);
    if (!S.pool(from)) { var g = W.ground(from.x, from.z, from.y + .3, .5); if (from.y - g.y < 2.6) F.mark(from.x, g.y, from.z, 0, 1, 0, 1.9, .25, 40); }
    function zap(n, d, dir) { used.push(n); if (n.hurt) { C.hit(n, d, { kind: 'bolt', from: from.clone(), dir: dir, at: n.c.clone(), force: 9 }); if (G.player && G.player.earn) G.player.earn(0, d); } else if (n.zap) n.zap(k, from); }
    var cur = o.foe || null; if (!cur) { var bd = 2.6; G.foes.forEach(function (f) { if (!f.alive || f.ghost) return; var d = (f.near ? f.near(from) : f.c.distanceTo(from) - f.r); if (d < bd) { bd = d; cur = f; } }); S.iron.forEach(function (n) { var d = n.p.distanceTo(from) - (n.r || 0); if (d < bd + (cur ? -1 : .5)) { bd = d; cur = n; } }); } if (cur) zap(cur, dmg, new V3(0, .3, 0).add(v0.subVectors(cur.c || cur.p, G.player ? G.player.cpos : from).setY(0).normalize()).normalize()); C.blast(from, 1.8, dmg * .5, { kind: 'bolt', skip: cur && cur.hurt ? cur : null, force: 7 });
    // everyone standing in the same water gets it at once
    var pl = S.pool(from); if (pl) { F.ring(from.x, from.y - .6, from.z, .5, 11, .5, [1.2, 2.2, 4.4], { a: .7 }); G.foes.forEach(function (f) { if (f.alive && !f.ghost && used.indexOf(f) < 0 && S.pool(f.c) === pl && f.c.distanceTo(from) < 13) { spark(from, f.c, .7); zap(f, dmg * TH.jump, v0.subVectors(f.c, from).setY(.4).normalize().clone()); } }); }
    var d = dmg, n = 0, max = (o.jumps == null ? TH.jumps : o.jumps), node = cur, pos = cur ? (cur.c || cur.p).clone() : from.clone(); if (!max) return;
    TW.run(function* () {
      while (n < max) {
        yield .055; var best = null, bs = 1e9, i, c, e; if (node && node.links) for (i = 0; i < node.links.length; i++) if (used.indexOf(node.links[i]) < 0) { best = node.links[i]; bs = 0; break; }
        if (!best) for (i = 0; i < S.iron.length; i++) { c = S.iron[i]; if (used.indexOf(c) >= 0 || c.off) continue; e = c.p.distanceTo(pos); if (e < TH.jumpLen && e * .8 < bs) { bs = e * .8; best = c; } }
        for (i = 0; i < G.foes.length; i++) { c = G.foes[i]; if (!c.alive || c.ghost || used.indexOf(c) >= 0) continue; e = c.c.distanceTo(pos) - (c.pinT > 0 ? 4 : 0) - (node && !node.hurt ? 2 : 0); if (e < TH.jumpLen && e < bs) { bs = e; best = c; } }
        if (!best) return; var to = best.c || best.p; spark(pos, to, best.hurt ? 1 : .8); v0.subVectors(to, pos).setY(0).normalize().setY(.35).normalize(); if (best.hurt) { d *= TH.jump; n++; } else if (!(node && node.links && node.links.indexOf(best) >= 0)) n++; pos.copy(to); zap(best, d, v0.clone()); node = best;
      }
    }, 'storm');
  };
  S.clear = function () { S.iron = []; S.pools = []; S.roofed = false; };
})();
