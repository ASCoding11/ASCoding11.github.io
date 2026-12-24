/*
 * Who hits what (TW.Combat): the aim, soft lock, every shot in the air, blasts, and the damage they do.
 *
 * Anything that can be hit is in TW.G.foes (or the player): { c: middle (Vector3, kept up to date), r: radius, alive, hurt(dmg, hit) }
 * and, for machines made of parts, trace(o, d, maxT) -> { t, part } or null. hit = { kind, from, dir (unit), at, force, part, foe }.
 * Kinds: strike heavy punch shove oar hammer back slam whirl bolt axe net (ours) · blow spear ice stone arrow (theirs).
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, R = TW.R, W = TW.W, F = TW.FX, G = TW.G, V3 = T.Vector3, C = TW.Combat = { shots: [], hits: 0 };
  var NW = { noWater: true }, _d = new V3(), _v = new V3(), _w = new V3(), _o = new V3(), _r = { t: 0, foe: null, part: null, n: new V3() };

  // the first of G.foes a ray meets before maxT (r: extra thickness)
  function rayFoes(o, d, maxT, extra, skip) {
    var best = maxT, out = null; for (var i = 0; i < G.foes.length; i++) {
      var f = G.foes[i]; if (!f.alive || f === skip || f.ghost) continue; _v.subVectors(f.c, o); var R0 = (f.bound || f.r) + (extra || 0), b = _v.dot(d), q = _v.lengthSq() - b * b; if (b < -R0 || q > R0 * R0 || b - R0 > best) continue;
      if (f.trace) { var h = f.trace(o, d, best, extra || 0); if (h && h.t < best) { best = h.t; out = f; _r.part = h.part; } }
      else { // a person: an upright capsule round the middle
        var hh = f.half || 0, cy = M.clamp(o.y + d.y * Math.max(0, b), f.c.y - hh, f.c.y + hh); _w.set(f.c.x - o.x, cy - o.y, f.c.z - o.z); b = _w.dot(d); q = _w.lengthSq() - b * b; if (q > R0 * R0) continue; var t = b - Math.sqrt(R0 * R0 - q); if (t < 0) t = Math.max(0, b) < R0 ? 0 : -1; if (t >= 0 && t < best) { best = t; out = f; _r.part = null; }
      }
    }
    if (!out) return null; _r.t = best; _r.foe = out; return _r;
  }
  C.rayFoes = rayFoes;
  // where the view's middle points: the first solid thing or foe. Starts past the player so nothing behind their back counts
  C.aim = { p: new V3(), dir: new V3(0, 0, 1), foe: null, t: 0 };
  C.sight = function (P, maxT) {
    var Cm = TW.Cam, o = _o.copy(Cm.pos), d = Cm.fwd, st = Math.max(.4, _v.subVectors(P.cpos, o).dot(d) + .5), A = C.aim; maxT = maxT || 900; o.addScaledVector(d, st); var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, NW), t = h ? h.t : maxT; if (TW.Water && TW.Water.on && d.y < 0) { var tw = (o.y - TW.Water.level) / -d.y; if (tw > 0 && tw < t) t = tw; }
    var f = rayFoes(o, d, t, .15); A.foe = f ? f.foe : null; A.part = f ? f.part : null; if (f) t = f.t; A.p.copy(o).addScaledVector(d, t); A.t = t; A.dir.copy(d);
    // a little help: the nearest foe to the middle of the view within a few degrees takes the shot
    A.lock = null; if (!A.foe) { var cone = TW.In.dev === 'kbm' ? (TW.In.assist() ? .035 : 0) : .085, bd = cone; if (cone) for (var i = 0; i < G.foes.length; i++) { var e = G.foes[i]; if (!e.alive || e.ghost || e.far === false) continue; _v.subVectors(e.aim || e.c, o); var L = _v.length(); if (L > 420 || L < 1) continue; var a = Math.acos(M.clamp(_v.dot(d) / L, -1, 1)) - (e.r * .6) / L; if (a < bd && !W.los(o.x, o.y, o.z, (e.aim || e.c).x, (e.aim || e.c).y, (e.aim || e.c).z) === false) { bd = a; A.lock = e; } } }
    return A;
  };
  // where to send a shot of this speed from a point so it meets the aim (leading a locked foe that moves)
  C.lead = function (from, speed, out) { var A = C.aim, e = A.foe || A.lock; if (!e) return out.copy(A.p); out.copy(A.foe ? A.p : e.aim || e.c); if (e.vel) { var t = from.distanceTo(out) / speed; out.addScaledVector(e.vel, Math.min(t, 2)); } return out; };

  C.hit = function (foe, dmg, h) { if (!foe.alive) return false; h.dir = h.dir || _d.set(0, 1, 0); foe.hurt(dmg, h); C.hits++; if (h.mine !== false) TW.emit('hit', foe, dmg, h); return true; };

  // ------------------------------------------------------------------ bolts: fast light that crosses the air
  // o: { p, d, speed, dmg, kind, r (thickness), life, col, w, len, blast, from, mine }
  C.shoot = function (o) {
    o.p = o.p.clone(); o.d = o.d.clone(); o.t = 0; o.life = o.life || 2.2; o.r = o.r || .16; o.o = o.p.clone(); C.shots.push(o); if (C.shots.length > 120) C.shots.shift(); return o;
  };
  function stepShots(dt) {
    for (var i = C.shots.length - 1; i >= 0; i--) {
      var s = C.shots[i], len = s.speed * dt; s.t += dt; var dead = s.t > s.life;
      if (s.home && s.home.alive) { _v.subVectors(s.home.aim || s.home.c, s.p); if (_v.dot(s.d) > 0) { _v.normalize(); s.d.lerp(_v, 1 - Math.exp(-(s.homeK || 5) * dt)).normalize(); } }
      if (s.grav) { s.vy = (s.vy || 0) - s.grav * dt; _v.copy(s.d).multiplyScalar(s.speed); _v.y -= s.grav * dt; s.speed = _v.length(); s.d.copy(_v).divideScalar(s.speed); }
      var h = W.ray(s.p.x, s.p.y, s.p.z, s.d.x, s.d.y, s.d.z, len, NW), t = h ? h.t : len, wet = false, foe = null, n = null; if (h) n = _w.set(h.nx, h.ny, h.nz).clone(); if (TW.Water && TW.Water.on && s.d.y < 0) { var tw = (s.p.y - TW.Water.height(s.p.x, s.p.z)) / -s.d.y; if (tw >= 0 && tw < t) { t = tw; wet = true; n = new V3(0, 1, 0); } }
      if (s.mine === false) { var P = G.player; if (P && !P.dead && P.hittable !== false) { _v.subVectors(P.cpos, s.p); var b = _v.dot(s.d), q = _v.lengthSq() - b * b; if (b > 0 && b < t + P.hitR && q < P.hitR * P.hitR) { t = Math.max(0, b - P.hitR * .6); foe = P; } } }
      else { var f = rayFoes(s.p, s.d, t, s.r); if (f) { t = f.t; foe = f.foe; s.part = f.part; } }
      s.p.addScaledVector(s.d, t);
      if (foe) { land(s, foe, null, null, wet); dead = true; } else if (h && !wet || wet) { land(s, null, n, h, wet); dead = true; }
      else if (dead && s.fuse) land(s, null, null, null, false);   // a fused shell bursts where it was timed to
      if (dead) { shed(s); C.shots.splice(i, 1); }
    }
  }
  function land(s, foe, n, h, wet) {
    var at = s.p, nn = n || _w.copy(s.d).negate(), mine = s.mine !== false; if (s.onHit) s.onHit(s, foe, at, n);
    if (foe) { var hit = { kind: s.kind, from: s.o, dir: s.d.clone(), at: at.clone(), force: s.force || 3, part: s.part, mine: mine }; if (mine) C.hit(foe, s.dmg, hit); else foe.hurt(s.dmg, hit); }
    if (h && h.box && h.box.hit) h.box.hit(s.dmg, s.kind, at, s.d);
    if (s.blast) C.blast(at, s.blast, s.dmg, { kind: s.kind, mine: mine, skip: foe, spark: true });
    if (wet) { F.splash(at.x, at.y, at.z, .7); if (TW.Audio) TW.Audio.at('splashS', at, { vol: .5 }); return; }
    if (s.kind === 'ice' || s.kind === 'stone') { var ice = s.kind === 'ice'; F.chips(at.x, at.y, at.z, nn.x, nn.y + .3, nn.z, 14, ice ? [.55, .72, .84] : [.25, .24, .22], { speed: 6 }); F.puff(at.x, at.y, at.z, 4, { s0: .2, s1: 1.5, a: .4, col: ice ? [.8, .88, .95] : [.4, .38, .35] }); if (TW.Audio) TW.Audio.at(ice ? 'iceBreak' : 'hamStone', at); return; }
    F.sparks(at.x, at.y, at.z, nn.x, nn.y, nn.z, 3, { speed: 4 }); if (TW.Audio) TW.Audio.at(foe ? 'thud' : 'hamWood', at, { vol: .5 });
    if (!foe && s.m) { s.m.position.copy(at).addScaledVector(s.d, -.75); s.m.quaternion.setFromUnitVectors(FW, s.d); C.stay(s.m); s.m = null; F.puff(at.x, at.y, at.z, 1, { s0: .08, s1: .6, a: .4, life: .6 }); }
  }

  // ------------------------------------------------------------------ a blast: everyone in a ball, less with distance
  C.blast = function (p, r, dmg, o) {
    o = o || {}; var n = 0, i;
    if (o.mine !== false) for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f === o.skip || f.ghost) continue; var d = f.near ? f.near(p) : Math.max(0, _v.subVectors(f.c, p).length() - f.r); if (d > r) continue; if (o.los && !W.los(p.x, p.y + .5, p.z, f.c.x, f.c.y, f.c.z)) continue; _v.subVectors(f.c, p); _v.y += r * .25; _v.normalize(); C.hit(f, dmg * (1 - .6 * d / r), { kind: o.kind || 'blast', from: p.clone(), dir: _v.clone(), at: f.c.clone(), force: (o.force || 9) * (1 - .5 * d / r), blast: true }); n++; }
    if (o.mine === false && G.player && G.player !== o.skip && !G.player.dead) { var P = G.player, pd = Math.max(0, _v.subVectors(P.cpos, p).length() - P.hitR); if (pd < r && W.los(p.x, p.y + .4, p.z, P.cpos.x, P.cpos.y, P.cpos.z)) { _v.normalize(); P.hurt(dmg * (1 - .7 * pd / r), { kind: 'blast', from: p.clone(), dir: _v.clone(), at: P.cpos.clone(), force: 10 }); } }
    TW.emit('blast', p, r, dmg, o); return n;
  };

  // what a thick ray meets, all of it (it goes through people, not through stone)
  C.pierce = function (o, d, len, r, cb) { var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, len, NW), t = h ? h.t : len, wet = false; if (TW.Water && TW.Water.on && d.y < 0) { var tw = (o.y - TW.Water.level) / -d.y; if (tw > 0 && tw < t) { t = tw; wet = true; h = null; } } for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var ft = -1, part = null; if (f.trace) { var q = f.trace(o, d, t, r); if (q) { ft = q.t; part = q.part; if (f.stops) t = q.t; } } else { _v.subVectors(f.c, o); var b = _v.dot(d); if (b > 0 && b < t + f.r && _v.lengthSq() - b * b < (f.r + r) * (f.r + r)) ft = b; } if (ft >= 0) cb(f, ft, part); } return { t: t, wall: h, wet: wet }; };

  C.step = function (dt) { stepShots(dt); };
  // a thrown thing is drawn as itself (s.prop), with a streak behind it; one that meets wood or earth stays there a while
  var tail = new V3(), DARTS = { spear: { w: .05, len: 3.2, col: [.42, .44, .46] }, ice: { w: .16, len: 2.4, col: [.5, .66, .8] }, stone: { w: .16, len: 2, col: [.24, .23, .22] }, arrow: { w: .025, len: 2.6, col: [.5, .48, .42] } }, stuck = [], FW = new V3(0, 0, 1), sq = new T.Quaternion();
  function shed(s) { if (s.m && s.m.parent) s.m.parent.remove(s.m); s.m = null; }
  C.stay = function (m, t) { stuck.push({ m: m, t: t || 12 }); if (stuck.length > 24) { var e = stuck.shift(); if (e.m.parent) e.m.parent.remove(e.m); } };
  TW.on('ribbons', function (dt) {
    for (var i = 0; i < C.shots.length; i++) { var s = C.shots[i], k = DARTS[s.kind] || DARTS.stone, L = Math.min(k.len, s.o.distanceTo(s.p)); if (s.prop && !s.m) { s.m = TW.Props.make(s.prop); s.m.scale.setScalar(s.size || 1); R.scene.add(s.m); } if (s.m) { s.m.position.copy(s.p); s.m.quaternion.setFromUnitVectors(FW, s.d); if (s.kind !== 'spear' && s.kind !== 'arrow') s.m.quaternion.premultiply(sq.setFromAxisAngle(tail.set(-s.d.z, 0, s.d.x).normalize(), -s.t * 9)); else s.m.position.addScaledVector(s.d, -.6); } if (L < .2) continue; tail.copy(s.p).addScaledVector(s.d, -L); F.line(tail, s.p, k.w, k.col, .5, 2); }
    for (i = stuck.length - 1; i >= 0; i--) { stuck[i].t -= dt || .016; if (stuck[i].t < 0) { if (stuck[i].m.parent) stuck[i].m.parent.remove(stuck[i].m); stuck.splice(i, 1); } }
  });
  C.clear = function () { C.shots.forEach(shed); C.shots.length = 0; stuck.forEach(function (e) { if (e.m.parent) e.m.parent.remove(e.m); }); stuck.length = 0; C.aim.foe = C.aim.lock = null; };
})();
