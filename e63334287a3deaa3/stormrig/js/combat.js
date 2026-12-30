/*
 * Who hits what (SR.Combat): the aim, soft lock, every shot in the air, blasts, and the damage they do.
 *
 * Anything that can be hit is in SR.G.foes (or the player): { c: middle (Vector3, kept up to date), r: radius, alive, hurt(dmg, hit) }
 * and, for machines made of parts, trace(o, d, maxT) -> { t, part } or null. hit = { kind, from, dir (unit), at, force, part, foe }.
 * Kinds: bolt heavy sprat beam punch slam dive arc rivet ram boil hook · bullet flame blow blast (theirs).
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, W = SR.W, F = SR.FX, G = SR.G, V3 = T.Vector3, C = SR.Combat = { shots: [], missiles: [], hits: 0 };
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
  // the first solid thing before len. Ironwork is open (the storm masts: boxes with .lattice): a shot goes through it to somebody close behind it, and rings on it otherwise
  var THRU = { noWater: true, skip: function (b) { return b.lattice; } }, _q = new V3();
  function solid(o, d, len, extra) { var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, len, NW); if (h && h.box && h.box.lattice && rayFoes(_q.set(h.x, h.y, h.z), d, 18, extra)) h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, len, THRU); return h; }
  // where the view's middle points: the first solid thing or foe. Starts past the player so nothing behind their back counts
  C.aim = { p: new V3(), dir: new V3(0, 0, 1), foe: null, t: 0 };
  C.sight = function (P, maxT) {
    var Cm = SR.Cam, o = _o.copy(Cm.pos), d = Cm.fwd, st = Math.max(.4, _v.subVectors(P.cpos, o).dot(d) + .5), A = C.aim; maxT = maxT || 900; o.addScaledVector(d, st); var h = solid(o, d, maxT, .15), t = h ? h.t : maxT; if (SR.Water && SR.Water.on && d.y < 0) { var tw = (o.y - SR.Water.level) / -d.y; if (tw > 0 && tw < t) t = tw; }
    var f = rayFoes(o, d, t, .15); A.foe = f ? f.foe : null; A.part = f ? f.part : null; if (f) t = f.t; A.p.copy(o).addScaledVector(d, t); A.t = t; A.dir.copy(d);
    if (f && f.foe.pick && !(A.part && A.part.weak) && SR.In.assist()) { var q = A.foe.pick(o, d, SR.In.dev === 'kbm' ? .010 : .045); if (q) { A.part = q; A.p.copy(q.c); } }      // near enough to the place that counts is on it
    // a little help: the nearest foe to the middle of the view within a few degrees takes the shot
    A.lock = A.foe ? null : C.near(SR.In.dev === 'kbm' ? .035 : .085); return A;
  };
  // the foe nearest to the middle of the view, no more than so many radians off it (nobody when the player has turned aim help off)
  C.near = function (cone) {
    if (!SR.In.assist()) return null; var Cm = SR.Cam, d = Cm.fwd, P = G.player, bd = cone, out = null; _o.copy(Cm.pos).addScaledVector(d, Math.max(.4, _v.subVectors(P.cpos, Cm.pos).dot(d) + .5));
    for (var i = 0; i < G.foes.length; i++) { var e = G.foes[i], q = e.aim || e.c; if (!e.alive || e.ghost || e.far === false) continue; _v.subVectors(q, _o); var L = _v.length(); if (L > 420 || L < 1) continue; var a = Math.acos(M.clamp(_v.dot(d) / L, -1, 1)) - (e.r * .6) / L; if (a < bd && W.los(_o.x, _o.y, _o.z, q.x, q.y, q.z)) { bd = a; out = e; } } return out;
  };
  // where to send a shot of this speed from a point so it meets the aim (leading a locked foe that moves)
  C.lead = function (from, speed, out) { var A = C.aim, e = A.foe || A.lock; if (!e) return out.copy(A.p); out.copy(A.foe ? A.p : e.aim || e.c); if (e.vel) { var t = from.distanceTo(out) / speed; out.addScaledVector(e.vel, Math.min(t, 2)); } return out; };

  C.hit = function (foe, dmg, h) { if (!foe.alive) return false; h.dir = h.dir || _d.set(0, 1, 0); foe.hurt(dmg, h); C.hits++; if (h.mine !== false) SR.emit('hit', foe, dmg, h); return true; };

  // ------------------------------------------------------------------ bolts: fast light that crosses the air
  // o: { p, d, speed, dmg, kind, r (thickness), life, col, w, len, blast, from, mine }
  C.shoot = function (o) {
    o.p = o.p.clone(); o.d = o.d.clone(); o.t = 0; o.life = o.life || 2.2; o.r = o.r || .16; o.o = o.p.clone(); C.shots.push(o); if (C.shots.length > 120) C.shots.shift().gone = true; if (o.mine !== false && LINE[o.kind]) { if (lines.length > 23) lines.shift(); lines.push({ s: o, k: LINE[o.kind], b: o.p.clone(), end: 0 }); } return o;
  };
  // their rockets can be shot out of the air (a bolt that passes close will do), and a dash shakes them off
  function swat(o, d, len, r) { var best = -1, bm = null; for (var i = 0; i < C.missiles.length; i++) { var m = C.missiles[i]; if (m.mine || m.shot || m.t < .25) continue; _v.subVectors(m.p, o); var b = _v.dot(d); if (b < 0 || b > len + r) continue; if (_v.lengthSq() - b * b < r * r && (best < 0 || b < best)) { best = b; bm = m; } } if (bm) bm.shot = true; return best; }
  C.shake = function (P) { var n = 0; C.missiles.forEach(function (m) { if (!m.mine && m.foe === P && m.p.distanceTo(P.cpos) < 120) { m.foe = m.to = null; n++; } }); return n; };
  function stepShots(dt) {
    for (var i = C.shots.length - 1; i >= 0; i--) {
      var s = C.shots[i], len = s.speed * dt; s.t += dt; var dead = s.t > s.life;
      if (s.home && s.home.alive) { _v.subVectors(s.home.aim || s.home.c, s.p); if (_v.dot(s.d) > 0) { _v.normalize(); s.d.lerp(_v, 1 - Math.exp(-(s.homeK || 5) * dt)).normalize(); } }
      if (s.grav) { s.vy = (s.vy || 0) - s.grav * dt; _v.copy(s.d).multiplyScalar(s.speed); _v.y -= s.grav * dt; s.speed = _v.length(); s.d.copy(_v).divideScalar(s.speed); }
      var h = s.mine === false ? W.ray(s.p.x, s.p.y, s.p.z, s.d.x, s.d.y, s.d.z, len, NW) : solid(s.p, s.d, len, s.r), t = h ? h.t : len, wet = false, foe = null, n = null; if (h) n = _w.set(h.nx, h.ny, h.nz).clone(); if (SR.Water && SR.Water.on && s.d.y < 0) { var tw = (s.p.y - SR.Water.height(s.p.x, s.p.z)) / -s.d.y; if (tw >= 0 && tw < t) { t = tw; wet = true; n = new V3(0, 1, 0); } }
      if (s.mine === false) { var P = G.player; if (P && !P.dead && P.hittable !== false) { _v.subVectors(P.cpos, s.p); var b = _v.dot(s.d), q = _v.lengthSq() - b * b; if (b > 0 && b < t + P.hitR && q < P.hitR * P.hitR) { t = Math.max(0, b - P.hitR * .6); foe = P; } } }
      else { var f = rayFoes(s.p, s.d, t, s.r); if (f) { t = f.t; foe = f.foe; s.part = f.part; } if (C.missiles.length && (s.kind === 'bolt' || s.kind === 'heavy')) { var sw = swat(s.p, s.d, t, s.heavy ? 4 : 2.3); if (sw >= 0) { s.gone = true; C.shots.splice(i, 1); continue; } } }
      s.p.addScaledVector(s.d, t);
      if (foe) { land(s, foe, null, null, wet); dead = true; } else if (h && !wet || wet) { land(s, null, n, h, wet); dead = true; }
      else if (dead && s.fuse) land(s, null, null, null, false);   // a fused shell bursts where it was timed to
      if (dead) { s.gone = true; C.shots.splice(i, 1); }
    }
  }
  function land(s, foe, n, h, wet) {
    var at = s.p, nn = n || _w.copy(s.d).negate(), mine = s.mine !== false; if (s.onHit) s.onHit(s, foe, at, n);
    if (foe) { var hit = { kind: s.kind, from: s.o, dir: s.d.clone(), at: at.clone(), force: s.force || 3, part: s.part, mine: mine }; if (mine) C.hit(foe, s.dmg, hit); else foe.hurt(s.dmg, hit); }
    if (h && h.box && h.box.hit) h.box.hit(s.dmg, s.kind, at, s.d);
    if (s.blast) C.blast(at, s.blast, s.dmg, { kind: s.kind, mine: mine, skip: foe, spark: true });
    if (s.kind === 'slag') { F.slag(at, 1.15); if (wet) F.splash(at.x, at.y, at.z, 2.2); if (SR.Audio) SR.Audio.at('boomS', at, { rate: SR.M.rnd(.7, .9), vol: .7 }); return; }
    if (s.kind === 'flare' || s.kind === 'shell') { F.boom(at, (s.blast || 1.5) * .8, { noMark: !n || wet }); return; }
    if (wet) { F.splash(at.x, at.y, at.z, s.heavy ? 1.3 : .5); if (SR.Audio) SR.Audio.at('splashS', at, { vol: .5 }); return; }
    if (s.kind === 'bolt' || s.kind === 'heavy') { var k = s.heavy ? 1.9 : 1, gl = foe && hit.glance; strike(s, at, nn, gl ? .45 : k); if (!foe && n) F.mark(at.x, at.y, at.z, n.x, n.y, n.z, .55 * k, .4, 9); if (SR.Audio && !gl) SR.Audio.at(s.heavy ? 'heavyHit' : foe ? 'zapFoe' : 'zapWall', at); if (!foe && n && s.heavy) F.chips(at.x, at.y, at.z, n.x, n.y, n.z, 9, [.2, .18, .16]); }
    else { F.sparks(at.x, at.y, at.z, nn.x, nn.y, nn.z, 5, { speed: 6 }); if (!foe && n) { F.puff(at.x, at.y, at.z, 1, { s0: .08, s1: .6, a: .4, life: .6 }); } if (SR.Audio && Math.random() < .6) SR.Audio.at(foe ? 'clank' : 'ricochet', at, { vol: .5 }); }
  }

  // Light on what it met. Far off it is drawn larger than it is, or a hit on something the size of a house, ninety metres away, is a pixel; within arm's reach smaller, or it is all there is to see
  function strike(s, at, nn, k) {
    var z = M.clamp(at.distanceTo(SR.R.camera.position) / 24, .55, 3.2), x = at.x + nn.x * .1, y = at.y + nn.y * .1, w = at.z + nn.z * .1, q = Math.sqrt(z); F.arcs(x, y, w, k * Math.max(1, z * .9), s.heavy ? 5 : 2); F.sparks(x, y, w, nn.x, nn.y, nn.z, s.heavy ? 24 : 7, { col: [2.4, 4.6, 9], speed: 8 * k * q, size: Math.max(1, z) * (s.heavy ? 1.3 : 1) }); F.light(at, 14 * k * k, s.heavy ? .24 : .16, [.5, .75, 1], 9 * k * q);
    if (!s.heavy) { F.p({ x: x, y: y, z: w, life: .07, s0: .55 * Math.max(.8, z), s1: .9 * Math.max(.8, z), r: 2.2, g: 4.2, b: 9, tile: F.TILE.FLASH }); return; }
    // a charged one bursts: a star, a front thrown outward, hot chips, and it goes on crackling where it struck
    var full = s.blast ? 1 : .6; F.p({ x: x, y: y, z: w, life: .12, s0: 1.9 * z * full, s1: 3.3 * z * full, r: 3, g: 5.6, b: 12, tile: F.TILE.FLASH }); F.glow(x, y, w, 2.6 * z * full, [1.6, 3.2, 7.5], .2, 1.7); F.ring(x, y, w, .3, 3.3 * z * full, .36, [.8, 1.6, 3.6], { face: true, a: .9 }); F.sparks(x, y, w, nn.x, nn.y, nn.z, 12, { speed: 13 * q, size: Math.max(1, z) * 1.2, life: 1.3 }); F.puff(x, y, w, 3, { s0: .5 * z, s1: 2.1 * z, a: .42, life: .9 });
    for (var i = 1; i < 4; i++) SR.after(.07 * i + .02 * i * i, function () { F.arcs(x + M.rnd(-1, 1) * z, y + M.rnd(-1, 1) * z, w + M.rnd(-1, 1) * z, .9 * z, 2); }); if (SR.Cam) SR.Cam.shake(.10 + .12 / z);
  }

  // ------------------------------------------------------------------ a blast: everyone in a ball, less with distance
  C.blast = function (p, r, dmg, o) {
    o = o || {}; var n = 0, i;
    if (o.mine !== false) for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f === o.skip || f.ghost) continue; var d = f.near ? f.near(p) : Math.max(0, _v.subVectors(f.c, p).length() - f.r); if (d > r) continue; if (o.los && !W.los(p.x, p.y + .5, p.z, f.c.x, f.c.y, f.c.z)) continue; _v.subVectors(f.c, p); _v.y += r * .25; _v.normalize(); C.hit(f, dmg * (1 - .6 * d / r), { kind: o.kind || 'blast', from: p.clone(), dir: _v.clone(), at: f.c.clone(), force: (o.force || 9) * (1 - .5 * d / r), blast: true }); n++; }
    if (o.mine === false && G.player && G.player !== o.skip && !G.player.dead) { var P = G.player, pd = Math.max(0, _v.subVectors(P.cpos, p).length() - P.hitR); if (pd < r && W.los(p.x, p.y + .4, p.z, P.cpos.x, P.cpos.y, P.cpos.z)) { _v.normalize(); P.hurt(dmg * (1 - .7 * pd / r), { kind: 'blast', from: p.clone(), dir: _v.clone(), at: P.cpos.clone(), force: 10 }); } }
    SR.emit('blast', p, r, dmg, o); return n;
  };

  // ------------------------------------------------------------------ missiles: sprats (ours) and rockets (theirs)
  // o: { p, v, foe or to, dmg, r, mine, turn, speed, col }
  C.launch = function (o) {
    var m = Object.assign({ t: 0, turn: 7, speed: 95, dmg: 34, r: 3.4, life: 6, mine: true, wob: Math.random() * 9, delay: .16 }, o); m.p = o.p.clone(); m.at = o.p.clone(); m.v = o.v.clone(); m.trail = F.trail(m.mine ? { col: [.85, .84, .82], w: .13, life: .95, n: 26, look: 2, a: .62, gap: .036, near: 4 } : { col: [.40, .385, .38], w: .62, life: 1.9, n: 34, look: 2, a: .9, gap: .055, near: 14 }); m.glow = F.halo({ pos: m.at, s: m.mine ? .34 : 2.4, far: m.mine ? .035 : .02, col: m.mine ? [4.4, 2.4, .8] : [6, 1.2, .3], k: 1 }); C.missiles.push(m); return m;
  };
  // our sprats find their way round rock: they look ahead some twenty times a second, and run along the face of whatever is there
  function dodge(m, dt) {
    m.sk = Math.max(0, (m.sk || 0) - dt * 4.5); m.lk = (m.lk == null ? Math.random() * .05 : m.lk) - dt; if (m.lk > 0) return; m.lk = .045; var sv = m.v.length() || 1, ah = Math.min(38, 8 + sv * .28), tw = m.foe && m.foe.alive !== false ? m.foe.aim || m.foe.c : m.to; _d.copy(m.v).divideScalar(sv);
    if (tw) { _v.subVectors(tw, m.p); var L = _v.length() || 1; ah = Math.min(ah, L - 2.5); _v.divideScalar(L); } else _v.copy(_d); if (ah < 1) return; var h = W.ray(m.p.x, m.p.y, m.p.z, _d.x, _d.y, _d.z, ah, NW); if (!h) return;
    var n = _v.x * h.nx + _v.y * h.ny + _v.z * h.nz, s = m.sl || (m.sl = new V3()); s.set(_v.x - h.nx * n, _v.y - h.ny * n, _v.z - h.nz * n); if (s.lengthSq() < .3) { var q = Math.sin(m.wob * 7) > 0 ? .5 : -.5; s.x += -h.nz * q; s.z += h.nx * q; s.y += .8; } s.normalize(); s.x += h.nx * .55; s.y += h.ny * .55 + .12; s.z += h.nz * .55; s.normalize(); m.sk = 1; m.sn = 1 - h.t / ah;
  }
  // a sprat with no powder in it, for when there are people standing next to the one it is meant for: it only knocks him down
  function dart(m, foe) { _d.copy(m.v).normalize(); F.glow(m.p.x, m.p.y, m.p.z, 1.5, [2.4, 4.2, 8], .12); F.arcs(m.p.x, m.p.y, m.p.z, .9, 5); F.sparks(m.p.x, m.p.y, m.p.z, -_d.x, .5, -_d.z, 9, { speed: 6 }); F.light(m.p, 14, .16, [.55, .78, 1], 9); if (SR.Audio) SR.Audio.at('zapFoe', m.p); if (foe && foe.alive) C.hit(foe, m.dmg, { kind: 'sprat', from: m.p.clone(), dir: _d.clone(), at: m.p.clone(), force: 8 }); }
  function stepMissiles(dt) {
    for (var i = C.missiles.length - 1; i >= 0; i--) {
      var m = C.missiles[i]; m.t += dt; var boom = m.t > m.life || m.shot, foe = null; if (m.shot) { m.trail.end(); F.drop(m.glow); C.missiles.splice(i, 1); F.boom(m.p, m.r * .8, { noMark: true }); if (SR.Audio) SR.Audio.at('boomS', m.p, { vol: .8 }); SR.emit('rocketShot', m.p); continue; }
      if (m.mine) { dodge(m, dt); if (m.sk > 0) { var sv = m.v.length(); _w.copy(m.v).divideScalar(sv || 1).lerp(m.sl, 1 - Math.exp(-(9 + 30 * m.sn) * m.sk * dt)).normalize(); m.v.copy(_w).multiplyScalar(sv); } }
      if (m.t > m.delay) {
        var tg = m.foe && m.foe.alive !== false && !m.foe.dead ? m.foe.aim || m.foe.c || m.foe.cpos : m.to; if (m.foe && !m.mine) tg = m.foe.cpos;
        if (tg) { _v.subVectors(tg, m.p); var L = _v.length(); if (m.foe && m.foe.vel && m.mine) _v.addScaledVector(m.foe.vel, Math.min(1, L / m.speed) * .8); _v.normalize(); if (!m.to2) m.to2 = tg.clone(); else m.to2.copy(tg); _w.copy(m.v).normalize(); var tk = m.turn * (1 + m.t * 1.6) * (1 - .85 * (m.sk || 0)); _w.lerp(_v, 1 - Math.exp(-tk * dt)).normalize(); var sp = m.v.length(); sp = M.damp(sp, m.speed, 3.5, dt); m.v.copy(_w).multiplyScalar(sp); if (L < sp * dt + (m.mine ? .8 : 1.1) + (m.foe && m.foe.r ? m.foe.r * .5 : 0)) { boom = true; foe = m.foe; } } else { _w.copy(m.v).normalize(); m.v.copy(_w).multiplyScalar(M.damp(m.v.length(), m.speed, 3.5, dt)); }
        // they weave like a shoal
        m.wob += dt * 9; _w.copy(m.v).normalize(); _o.set(-_w.z, 0, _w.x); m.v.addScaledVector(_o, Math.cos(m.wob) * 34 * dt * (m.mine ? 1 : .25)); m.v.y += Math.sin(m.wob * 1.3) * 26 * dt * (m.mine ? 1 : .2);
      } else m.v.y += (m.mine ? 9 : 2) * dt;
      var len = m.v.length() * dt; _d.copy(m.v).normalize(); var h = W.ray(m.p.x, m.p.y, m.p.z, _d.x, _d.y, _d.z, len + .2); if (h && m.t > .06) { m.p.addScaledVector(_d, h.t); boom = true; } else { if (m.mine) { var f = rayFoes(m.p, _d, len, .3); if (f) { m.p.addScaledVector(_d, f.t); boom = true; foe = f.foe; } } if (!foe) m.p.addScaledVector(_d, len); } if (SR.Water && SR.Water.on && m.p.y < SR.Water.height(m.p.x, m.p.z)) boom = true;
      if (boom) { m.trail.end(); F.drop(m.glow); C.missiles.splice(i, 1); if (m.dart) { dart(m, foe); continue; } F.boom(m.p, m.r * (m.mine ? .95 : .72), { noMark: false }); C.blast(m.p, m.r, m.dmg, { kind: m.mine ? 'sprat' : 'rocket', mine: m.mine, force: 8 }); }
    }
  }
  // the Big Light and anything like it: what a thick ray meets, all of it (it goes through people, not through stone)
  C.pierce = function (o, d, len, r, cb) { if (C.missiles.length) for (var z = 0; z < 4 && swat(o, d, len, 3.5 + r) >= 0; z++); var h = solid(o, d, len, r), t = h ? h.t : len, wet = false; if (SR.Water && SR.Water.on && d.y < 0) { var tw = (o.y - SR.Water.level) / -d.y; if (tw > 0 && tw < t) { t = tw; wet = true; h = null; } } for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost) continue; var ft = -1, part = null; if (f.trace) { var q = f.trace(o, d, t, r); if (q) { ft = q.t; part = q.part; if (f.stops && q.t + r * 1.3 < t) { t = q.t + r * 1.3; h = null; wet = false; } } } else { _v.subVectors(f.c, o); var b = _v.dot(d); if (b > 0 && b < t + f.r && _v.lengthSq() - b * b < (f.r + r) * (f.r + r)) ft = b; } if (ft >= 0) cb(f, ft, part); } return { t: t, wall: h, wet: wet }; };

  C.step = function (dt) { stepShots(dt); stepMissiles(dt); };
  // From behind, where the player stands, a bolt is a dot that goes away. What shows where it goes is the line of light it leaves in the air, from the fist to where it is; every point
  // of it fades from the moment the bolt was there, so it is as long at any frame rate, and it is still there when the bolt has struck
  var LINE = { bolt: { w: .075, life: .12, a: .6, col: [1.2, 2.6, 6.5], s: .46, far: .013 }, heavy: { w: .10, life: .40, a: 1, col: [1.9, 3.9, 9.5], s: .62, far: .022 } }, lines = [], _ln = new Float32Array(24), _mz = new V3(), NEAR = [0, .02, .06, .14, .28, .5, .75, 1], IN = [0, .3, .7, 1, 1, 1, 1, 1];   // (more of its points lie near the fist, where they are far apart on the screen)
  var WN = 30, wn = new Float32Array(WN * 3), wb = new V3(), wc = new V3(); function wound(o, s, L0, L, since, life) {
    var a0 = Math.max(L0, L - 46), d = s.d; if (L - a0 < 1) return; wb.set(0, 1, 0); if (Math.abs(d.y) > .9) wb.set(1, 0, 0); wb.cross(d).normalize(); wc.crossVectors(d, wb); if (!s.sp) s.sp = Math.random() * 6.28;
    for (var h = 0; h < 2; h++) { for (var i = 0; i < WN; i++) { var z = a0 + (L - a0) * i / (WN - 1), age = since + (L - z) / s.speed, a = z * .85 + s.sp + h * Math.PI, q = .07 + 1.15 * age, c = Math.cos(a) * q, w = Math.sin(a) * q; wn[i * 3] = o.x + d.x * z + wb.x * c + wc.x * w; wn[i * 3 + 1] = o.y + d.y * z + wb.y * c + wc.y * w; wn[i * 3 + 2] = o.z + d.z * z + wb.z * c + wc.z * w; } F.strip(wn, WN, .035, [.9, 2.2, 5.2], function (i) { var u = i / (WN - 1), age = since + (L - a0) * (1 - u) / s.speed; return .8 * Math.max(0, 1 - age / (life * .85)) * Math.min(1, u * 6, (1 - u) * 8); }, 0); }
  }
  function drawLines(back) {
    var now = F.time.value, eye = SR.R.camera.position; for (var i = lines.length - 1; i >= 0; i--) {
      var l = lines[i], s = l.s, k = l.k, o = s.muz ? _mz.copy(s.muz.ref).add(s.muz.off) : s.o; if (!l.end) { l.b.copy(s.p); if (s.gone) l.end = now; else { l.b.addScaledVector(s.d, -Math.min(back * s.speed, s.p.distanceTo(o))); var D = l.b.distanceTo(eye); F.glow(l.b.x, l.b.y, l.b.z, Math.max(k.s, D * k.far), k.col, .035, 1); } }
      var since = l.end ? now - l.end : 0, b = l.b, L = b.distanceTo(o), L0 = Math.max(0, L - s.speed * (k.life - since)); if (since >= k.life || since < 0) { lines.splice(i, 1); continue; } if (L - L0 < .4) continue;
      for (var j = 0; j < 8; j++) { var u = (L0 + (L - L0) * NEAR[j]) / L; _ln[j * 3] = o.x + (b.x - o.x) * u; _ln[j * 3 + 1] = o.y + (b.y - o.y) * u; _ln[j * 3 + 2] = o.z + (b.z - o.z) * u; }
      F.strip(_ln, 8, function (j) { var x = _ln[j * 3] - eye.x, y = _ln[j * 3 + 1] - eye.y, z = _ln[j * 3 + 2] - eye.z; return Math.max(k.w, Math.sqrt(x * x + y * y + z * z) * .0042 * (s.heavy ? 1.7 : 1)) * (j ? 1 : .3); }, k.col, function (j) { var age = since + (L - L0) * (1 - NEAR[j]) / s.speed, q = Math.max(0, 1 - age / k.life); return k.a * q * Math.sqrt(q) * IN[j]; }, 0); if (s.heavy) wound(o, s, L0, L, since, k.life);
    }
  }
  // drawn every frame, as far on as the picture is between two steps: a bolt is a hot dart with a glow riding it
  var tail = new V3(), nose = new V3(), DARTS = { bolt: { w: .16, len: 5, col: [1.5, 3.1, 8] }, heavy: { w: .24, len: 7, col: [2.2, 4.2, 10] }, rivet: { w: .035, len: 2.4, col: [8, 3.4, .9] }, bullet: { w: .03, len: 4.5, col: [7, 4.2, 1.5] }, shell: { w: .10, len: 7, col: [9, 3.6, 1] }, flare: { w: .17, len: 2.4, col: [9, 2.4, .7] }, slag: { w: .42, len: 8, col: [7, 2.4, .45] }, spit: { w: .15, len: 2.6, col: [8, 3.4, .7] } };
  SR.on('ribbons', function () { var i, back = (1 - G.al) * SR.STEP; for (i = 0; i < C.missiles.length; i++) { var m = C.missiles[i]; m.at.copy(m.p); if (m.t > 0) m.at.addScaledVector(m.v, -back); if (m.mine) { m.trail.add(m.at.x, m.at.y, m.at.z, M.sat((m.t - .03) * 7)); var mv = m.v.length() || 1; _o.copy(m.at).addScaledVector(m.v, -Math.min(1.5, .35 + mv * .013) / mv); F.flame(m.at, _o, .085, [7, 3.4, .9], .9, 0); } else m.trail.add(m.at.x, m.at.y, m.at.z, 1); } drawLines(back); for (i = 0; i < C.shots.length; i++) { var s = C.shots[i], k = DARTS[s.kind] || DARTS.bullet, b = s.speed * back, L = Math.min(k.len, (s.muz ? _mz.copy(s.muz.ref).add(s.muz.off) : s.o).distanceTo(s.p) - b); if (L < .2) continue; nose.copy(s.p).addScaledVector(s.d, -b); tail.copy(nose).addScaledVector(s.d, -L); if (s.kind === 'slag') { var nr = SR.M.smooth((nose.distanceTo(SR.R.camera.position) - 2) / 9); F.flame(nose, tail, k.w * (.3 + .7 * nr), k.col, nr); if (nr > .05) F.glow(nose.x, nose.y, nose.z, 1.7 * nr, [8, 3.2, .8], .035, nr); continue; }   // (one that goes past the lens would fill half the picture)
          F.tracer(nose, tail, k.w, k.col, s.kind === 'bolt' || s.kind === 'heavy' ? 3 : 0); } });
  C.clear = function () { C.shots.length = lines.length = 0; C.missiles.forEach(function (m) { m.trail.end(); F.drop(m.glow); }); C.missiles.length = 0; C.aim.foe = C.aim.lock = null; };
})();
