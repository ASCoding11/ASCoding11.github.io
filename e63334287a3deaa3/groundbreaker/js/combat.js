/*
 * Who hits what (GB.Combat): what the player is looking at, bodies going through the world at speed, blows and blasts, and what is thrown.
 *
 * Anything that can be hit is in GB.G.foes (or the player): { c: middle (Vector3, kept up to date), r: radius, half: half its height, alive, vel,
 * hurt(dmg, hit) }. hit = { kind, from, dir (unit), at, force (m/s it is sent off at), foe }.
 * Kinds: jab end hay ram chase clap slam car debris rise · theirs: palm reckon levy mark
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, W = GB.W, F = GB.FX, G = GB.G, V3 = T.Vector3, C = GB.Combat = { shots: [], hits: 0 };
  var NW = { noWater: true }, _d = new V3(), _v = new V3(), _w = new V3(), _o = new V3(), _r = { t: 0, foe: null };

  // the first of G.foes a ray meets before maxT (r: extra thickness)
  function rayFoes(o, d, maxT, extra, skip) {
    var best = maxT, out = null; for (var i = 0; i < G.foes.length; i++) {
      var f = G.foes[i]; if (!f.alive || f === skip || f.ghost) continue; _v.subVectors(f.c, o); var R0 = f.r + (extra || 0), hh = f.half || 0, b = _v.dot(d), q; if (b < -R0 || b - R0 > best) continue;
      var cy = M.clamp(o.y + d.y * Math.max(0, b), f.c.y - hh, f.c.y + hh); _w.set(f.c.x - o.x, cy - o.y, f.c.z - o.z); b = _w.dot(d); q = _w.lengthSq() - b * b; if (q > R0 * R0) continue; var t = b - Math.sqrt(R0 * R0 - q); if (t < 0) t = Math.max(0, b) < R0 ? 0 : -1; if (t >= 0 && t < best) { best = t; out = f; }
    }
    if (!out) return null; _r.t = best; _r.foe = out; return _r;
  }
  C.rayFoes = rayFoes;
  // where the view's middle points: the first solid thing or foe. Starts past the player so nothing behind their back counts
  C.aim = { p: new V3(), dir: new V3(0, 0, 1), foe: null, lock: null, t: 0 };
  C.sight = function (P, maxT) {
    var Cm = GB.Cam, o = _o.copy(Cm.pos), d = Cm.fwd, st = Math.max(.4, _v.subVectors(P.cpos, o).dot(d) + .5), A = C.aim; maxT = maxT || 500; o.addScaledVector(d, st); var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, NW), t = h ? h.t : maxT;
    var f = rayFoes(o, d, t, .4); A.foe = f ? f.foe : null; if (f) t = f.t; A.p.copy(o).addScaledVector(d, t); A.t = t; A.dir.copy(d); return A;
  };
  // who a blow is meant for: near, and near the middle of the view. far: how far to look (m)
  C.pick = function (P, far, wide, filter) {
    var best = null, bs = 1e9; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || filter && !filter(f)) continue; _v.subVectors(f.c, P.cpos); var d = _v.length() - f.r; if (d > far) continue; _v.normalize(); var a = Math.acos(M.clamp(_v.dot(GB.Cam.fwd), -1, 1)); if (a > (wide || 1.1) && d > 3) continue; var s = d / far + a * .9; if (s < bs) { bs = s; best = f; } } return best;
  };
  // somebody he is looking at who is further off, with nothing in between
  C.far = function (P, far, wide) { var f = C.pick(P, far, wide, function (e) { return e.kind !== 'stray' || e.hostile; }); if (!f) return null; _v.subVectors(f.c, P.cpos); var d = _v.length(); _v.divideScalar(d); return W.ray(P.cpos.x, P.cpos.y, P.cpos.z, _v.x, _v.y, _v.z, Math.max(.1, d - f.r - .3), NW) ? null : f; };
  C.hit = function (foe, dmg, h) { if (!foe.alive) return false; h.dir = h.dir || _d.set(0, 1, 0); if (foe.hurt(dmg, h) === false) return false; C.hits++; if (h.mine !== false) GB.emit('hit', foe, dmg, h); return true; };

  // ------------------------------------------------------------------ a body through the world: walls give way to it when it is fast enough
  // p: its middle (moved), v: its velocity (changed). o: { r, breakV, br: how wide a hole, cost: m/s a cell takes, bounce } -> { n: cells broken, into: how hard it met what did not break, x y z: that way out, box, sea }
  var tc = { n: 0 }, R0 = { n: 0, into: 0, x: 0, y: 1, z: 0, box: null, sea: false }, _bp = new V3();
  C.move = function (p, v, dt, o) {
    var sp = v.length(), L = sp * dt, n = Math.max(1, Math.ceil(L / .45)), h = dt / n, R = R0; R.n = 0; R.into = 0; R.box = null; R.sea = false;
    for (var i = 0; i < n; i++) {
      sp = v.length(); if (o.breakV && sp > (GB.City.inside && GB.City.inside(p) ? o.breakV * .4 : o.breakV)) { _bp.copy(p).addScaledVector(v, h + (o.r * .5 + .3) / sp); var k = GB.City.breach(_bp, o.br || 1.3, v); if (k) { R.n += k; v.multiplyScalar(Math.max(.45, 1 - k * (o.cost || 2.2) / sp)); } }
      p.addScaledVector(v, h); W.touch(p, o.r, tc); if (tc.n) { var into = -(v.x * tc.x + v.y * tc.y + v.z * tc.z); if (into > 0) { var b = 1 + (o.bounce || 0); v.x += tc.x * into * b; v.y += tc.y * into * b; v.z += tc.z * into * b; if (into > R.into) { R.into = into; R.x = tc.x; R.y = tc.y; R.z = tc.z; R.box = tc.box; } } }
    }
    if (GB.Water && GB.Water.on) { var s = GB.Water.height(p.x, p.z) + (o.float == null ? .6 : o.float); if (p.y < s) { var dn = -v.y; if (dn > 0) { v.y = dn > 20 ? dn * .25 : 0; v.x *= .985; v.z *= .985; } if (dn > R.into) { R.into = dn; R.x = 0; R.y = 1; R.z = 0; } R.sea = true; p.y = s; } }
    return R;
  };
  // it meets the ground or a wall hard: the crater, the dust, the noise. k: 0..1
  C.impact = function (p, nx, ny, nz, k, o) {
    var y = p.y, B = GB.Bits, i; o = o || {}; if (o.sea) { F.splash(p.x, p.y - .5, p.z, 1.5 + 4 * k); if (GB.Audio) GB.Audio.at('splash', p, { vol: .5 + k, k: 3 }); GB.Cam.quake(p, 4 + 10 * k); return; }
    if (ny > .6) { var fl = W.floor(p.x, p.y + .5, p.z), sand = fl.box ? fl.box.kind === 'sand' : GB.Water && GB.Water.on && p.z < GB.Water.z + 18; y = fl.y; if (!sand) B.crater(p.x, y, p.z, 1.4 + 4.6 * k); for (i = 0; i < 5 + 13 * k; i++) { var a = Math.random() * 6.283, s = M.rnd(3, 6 + 12 * k); B.chunk(p.x + Math.cos(a) * (1 + 2 * k), y + .4, p.z + Math.sin(a) * (1 + 2 * k), Math.cos(a) * s, M.rnd(4, 7 + 11 * k), Math.sin(a) * s, sand ? [.70, .55, .34] : i % 3 ? [.33, .32, .4] : GB.City.RAW[i % 3], sand ? M.rnd(.08, .22) : M.rnd(.25, .5 + .8 * k)); } F.ring(p.x, y + .25, p.z, 1, 6 + 18 * k, .45, [1, .95, .85], { look: 1, a: .7 }); for (i = 0; i < 8 + 8 * k; i++) { a = i / (8 + 8 * k) * 6.283; F.puff(p.x + Math.cos(a) * 1.5, y + .5, p.z + Math.sin(a) * 1.5, 1, { s0: 1, s1: 3 + 6 * k, speed: 1.5, vx: Math.cos(a) * (5 + 14 * k), vy: .6, vz: Math.sin(a) * (5 + 14 * k), col: sand ? [.90, .76, .52] : GB.City.DUST, a: .8, life: 1.1 + k }); } }
    else { F.puff(p.x, p.y, p.z, 5 + 7 * k, { s0: .8, s1: 4 + 4 * k, speed: 5, col: GB.City.DUST, a: .8 }); F.chips(p.x, p.y, p.z, nx, ny, nz, 10 + 14 * k, [.8, .7, .6], { speed: 9 }); }
    GB.Cam.quake(p, 5 + 16 * k); if (GB.Audio) GB.Audio.at(k > .5 ? 'crashL' : 'crash', p, { vol: .5 + .5 * k, k: 1 + 3 * k });
  };
  // a blow lands: what everyone sees and feels of it. k: 0 a jab .. 1 a haymaker
  C.smack = function (at, dir, k) {
    F.ring(at.x, at.y, at.z, .2, 1.8 + 6 * k, .16 + .16 * k, [1.6, 1.5, 1.3], { n: dir, a: .9 }); F.chips(at.x, at.y, at.z, dir.x, dir.y, dir.z, 6 + 14 * k, [1, .95, .8], { speed: 9 + 16 * k, size: .7 + k }); if (k > .5) { F.ring(at.x, at.y, at.z, .3, 13 * k, .34, [.95, .97, 1.05], { n: dir, a: .5, delay: .03 }); F.puff(at.x, at.y, at.z, 5, { s0: .5, s1: 3.5, speed: 6, col: [.95, .92, .88], a: .55, life: .5 }); }
    if (k > .3) F.burst(at, k); if (k > .84) F.ink(.05);
    // near the street the street feels it too: dust runs out over it, and what stands about is knocked away
    if (k > .5) { var g = W.floor(at.x, at.y + .3, at.z); if (at.y - g.y < 5 && !g.water) { F.ring(at.x, g.y + .2, at.z, 1, 5 + 16 * k, .4, [1, .96, .88], { look: 1, a: .6 }); GB.Bits.shove(_d.set(at.x, g.y, at.z), 4 + 7 * k, .35 + .3 * k); } }
    GB.hitstop(.035 + .085 * k); GB.Cam.shake(.14 + .5 * k); GB.Cam.punch(-1.5 - 3 * k); GB.haptic(k > .5 ? 'boom' : 'hit', .8 + k * .5); if (GB.Audio) { GB.Audio.at(k > .72 ? 'hitHay' : k > .3 ? 'hitL' : 'hitS', at, { k: 2 + 3 * k, rate: M.rnd(.94, 1.06) }); }
  };

  // ------------------------------------------------------------------ a blast: everyone in a ball, less with distance. o.cone: only ahead of o.dir (radians)
  C.blast = function (p, r, dmg, o) {
    o = o || {}; var n = 0, i;
    if (o.mine !== false) for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f === o.skip || f.ghost) continue; _v.subVectors(f.c, p); var d = Math.max(0, _v.length() - f.r); if (d > r) continue; if (o.cone && d > 2 && _v.angleTo(o.dir) > o.cone) continue; _v.y += r * .12; _v.normalize(); var k = 1 - .55 * d / r; C.hit(f, dmg * k, { kind: o.kind || 'blast', from: p.clone(), dir: _v.clone(), at: f.c.clone(), force: (o.force || 20) * k }); n++; }
    if (o.mine === false && G.player && !G.player.dead) { var P = G.player, pd = Math.max(0, _v.subVectors(P.cpos, p).length() - P.hitR); if (pd < r) { _v.y += 1; _v.normalize(); P.hurt(dmg * (1 - .6 * pd / r), { kind: o.kind || 'blast', from: p.clone(), dir: _v.clone(), at: P.cpos.clone(), force: (o.force || 20) * (1 - .4 * pd / r) }); } }
    GB.emit('blast', p, r, dmg, o); return n;
  };

  // ------------------------------------------------------------------ what they send across the air: chalk marks. o: { p, v, dmg, r, life, home, force, col }
  C.shoot = function (o) { o.t = 0; o.life = o.life || 4; o.r = o.r || .5; o.p = o.p.clone(); o.v = o.v.clone(); o.trail = F.trail({ col: o.col || [1.5, 1.45, 1.35], w: o.r * .8, life: .35, n: 12, look: 0, a: .9, gap: .02 }); C.shots.push(o); return o; };
  C.step = function (dt) {
    for (var i = C.shots.length - 1; i >= 0; i--) {
      var s = C.shots[i], P = G.player, L; s.t += dt; var dead = s.t > s.life; if (s.home && P && s.t < s.home) { L = s.v.length(); _v.subVectors(P.cpos, s.p).normalize(); _w.copy(s.v).divideScalar(L).lerp(_v, 1 - Math.exp(-(s.homeK || 2.2) * dt)).normalize(); s.v.copy(_w).multiplyScalar(L); }
      L = s.v.length(); _d.copy(s.v).divideScalar(L); var h = W.ray(s.p.x, s.p.y, s.p.z, _d.x, _d.y, _d.z, L * dt); if (h) { s.p.addScaledVector(_d, h.t); dead = true; F.puff(s.p.x, s.p.y, s.p.z, 3, { s0: .4, s1: 2.2, speed: 2, col: [.95, .93, .88], a: .8 }); if (h.box && h.box.bld && s.breaks) GB.City.hit(s.p, s.breaks, _d.clone(), { speed: 12 }); } else s.p.addScaledVector(s.v, dt);
      if (P && !P.dead && s.p.distanceTo(P.cpos) < s.r + P.hitR + .2) { P.hurt(s.dmg, { kind: 'mark', from: s.p.clone(), dir: _d.clone(), at: s.p.clone(), force: s.force || 6 }); F.puff(s.p.x, s.p.y, s.p.z, 4, { s0: .4, s1: 2, speed: 3, col: [.95, .93, .88], a: .9 }); dead = true; }
      s.trail.add(s.p.x, s.p.y, s.p.z, 1); if (dead) { s.trail.end(); C.shots.splice(i, 1); }
    }
  };
  C.clear = function () { C.shots.forEach(function (s) { s.trail.end(); }); C.shots.length = 0; C.aim.foe = C.aim.lock = null; };
})();
