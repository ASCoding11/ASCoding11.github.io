/*
 * Wreckers on watch (SR.Guard): the brain for chapter 1. They walk their rounds, look about, listen, and see by lamplight:
 * how far off they notice Kit depends on how brightly Kit is lit, how low Kit is (crouched, half as far), and how fast Kit moves. From across a room
 * it takes a man a good two seconds to be sure, and another half to believe it: time to step back into the dark. Crouched in the dark Kit is as good as gone:
 * only somebody who all but treads on Kit, or who has just watched Kit go in there, sees anything. And nobody is taken by surprise: from the first "hm" to a hand
 * on the collar there is always a second and a half. Whoever runs is run after, to where they are going to be, and one good stride from behind is enough.
 *
 *   m = SR.Foes.man('lampman', x, y, z, { brain: SR.Guard.brain, route: [[x, z, wait, yaw], ...], sight: 1, sure: .85 (the least time, in seconds, from seeing nothing to being certain), sway: .7 (how far he looks to each side while he stands) })
 *   m.see 0..1 how sure he is · m.gm 'round' | 'hm' (heard or half saw something) | 'look' (searching) | 'chase' | 'post'
 *   events: 'hm'(m) 'spotted'(m) 'lost'(m) 'caught'(m)
 */
(function () {
  'use strict';
  var M = SR.M, G = SR.G, W = SR.W, V3 = THREE.Vector3, Gd = SR.Guard = { on: true, calm: false }, v = new V3();
  // how sure of it he gets in a second (0: cannot see Kit at all)
  Gd.sight = function (m, P) {
    if (P.dead || P.unseen || Gd.calm) return 0; var dx = P.pos.x - m.pos.x, dz = P.pos.z - m.pos.z, d = Math.hypot(dx, dz), dy = P.pos.y - m.pos.y; if (d > 24 || Math.abs(dy) > 5) return 0;
    var lk = m.yaw + (m.lookA || 0), a = Math.abs(M.wrap(Math.atan2(dx, dz) - lk)), half = d < 2.2 ? 1.9 : 1.02; if (a > half) return 0; var lit = P.lit; if (P.crouch && lit < .17 && d > (P.spd > .4 ? 1.05 : .75) && !(m.gm === 'chase' && d < 3.4)) return 0; var R = (2.6 + 15 * lit) * (P.crouch ? .5 : 1) * (P.spd > 3 ? 1.25 : P.spd < .2 ? .85 : 1) * (m.o.sight || 1) * (m.gm === 'look' ? 1.25 : m.gm === 'chase' ? 1.8 : 1); if (d > R) return 0;
    var hy = P.crouch ? .75 : 1.45; if (!W.los(m.pos.x, m.pos.y + 1.62, m.pos.z, P.pos.x, P.pos.y + hy, P.pos.z)) return 0; var near = 1 - d / R, up = (.24 + 2.7 * near * near) * (a > .7 ? .5 : 1); if (d > 1.8) up = Math.min(up, M.lerp(1.5, .42, M.sat((d - 2) / 4))); return Math.min(up * SR.diff().acc / SR.diff().react * SR.ease() * (d < 1.6 ? 3 : 1), 1 / ((m.o.sure || .85) * SR.diff().react));
  };
  function goto(m, x, z, sp, near) { return m.go(x, z, sp, near); }
  function set(m, g) { if (m.gm === g) return; if (m.gm === 'round' || m.gm === 'nap' || m.gm === 'look') m.hmAt = G.time; m.gm = g; m.gt = 0; }
  Gd.brain = function (m, dt) {
    var P = G.player, D = m.D; m.gt = (m.gt || 0) + dt; m.aimP = -.08; if (!m.gm) { m.gm = 'round'; m.ri = 0; m.see = 0; m.lookT = 0; }
    if (G.cine || !P || P.kind !== 'foot') { m.see = 0; m.lookA = M.damp(m.lookA || 0, 0, 4, dt); m.aimYaw = m.lookA; if (m.script) m.script(m, dt); return; }
    if (m.script && m.script(m, dt)) { m.see = Math.max(0, m.see - dt); return; }
    var s = Gd.sight(m, P); m.see = s > 0 ? Math.min(1, m.see + s * dt) : Math.max(0, m.see - dt * (m.gm === 'round' ? .42 : .22)); if (s > 0) { m.sx = P.pos.x; m.sz = P.pos.z; m.lastSee = G.time; }
    if (m.see >= 1 && m.gm !== 'chase') { set(m, 'chase'); m.armed = 1; SR.emit('spotted', m); others(m); }
    else if (m.see > .32 && m.gm === 'round') { set(m, 'hm'); m.stop(); m.turnTo(m.sx, m.sz); SR.emit('hm', m); }
    if (m.gm === 'round') { m.strafe = false; m.armed = 0; round(m, dt); }
    else if (m.gm === 'hm') { m.armed = 0; m.lookA = M.damp(m.lookA || 0, 0, 5, dt); if (m.gt < .9) { m.stop(); m.turnTo(m.sx, m.sz); m.strafe = true; } else { m.strafe = false; if (!m.path && !m.there) { m.there = goto(m, m.sx, m.sz, D.walk * 1.15, 1.0) ? 1 : 2; } if (!m.path && m.there) { m.there = 0; set(m, 'look'); m.lookN = 0; m.lookT = 1.1; m.stop(); } } }
    else if (m.gm === 'look') { look(m, dt, .62); if (!m.path && m.lookT <= 0) { if (m.lookN++ < 2) { var a = Math.random() * 6.28, r = M.rnd(2, 5); if (!goto(m, m.pos.x + Math.sin(a) * r, m.pos.z + Math.cos(a) * r, D.walk)) m.stop(); m.lookT = M.rnd(1.6, 2.6); } else { set(m, 'round'); SR.emit('lost', m, 'bored'); } } else if (!m.path) m.lookT -= dt; }
    else if (m.gm === 'chase') {
      m.strafe = false; m.lookA = 0; var d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z), seen = G.time - (m.lastSee || 0) < .35, lead = M.clamp(d / (D.run + 1.5), 0, .7), lx = P.pos.x + P.v.x * lead, lz = P.pos.z + P.v.z * lead;
      if (seen || m.gt < .8) { if (d < 1.2 || !W.los(P.pos.x, P.pos.y + .8, P.pos.z, lx, P.pos.y + .8, lz)) { lx = P.pos.x; lz = P.pos.z; } m.sx = lx; m.sz = lz; } m.cT = (m.cT || 0) - dt; if (m.gt < .5 && d > 2) { m.stop(); m.turnTo(m.sx, m.sz); m.cT = 0; } else if (m.cT <= 0) { m.cT = d < 4 ? .1 : .22; goto(m, m.sx, m.sz, D.run * (d < 2.4 ? 1.25 : 1), .25); }
      if (d < 1.6 && Math.abs(P.pos.y - m.pos.y) < 1.4 && !P.unseen && m.gt > .5 * SR.diff().react && G.time - (m.hmAt || 0) > 1.5 * SR.diff().react && W.los(m.pos.x, m.pos.y + 1.1, m.pos.z, P.pos.x, P.pos.y + .7, P.pos.z)) {   // (nobody is grabbed before they could have known)
        SR.emit('caught', m); m.stop(); return; } if (!seen && G.time - (m.lastSee || 0) > 1.2 && !m.path) { set(m, 'look'); m.lookN = 0; m.lookT = 1; m.see = .6; SR.emit('lost', m, 'hid'); }
    }
    m.aimYaw = m.lookA || 0;
  };
  function look(m, dt, w) { m.lookPh = (m.lookPh || Math.random() * 6) + dt * 1.25; m.lookA = M.damp(m.lookA || 0, Math.sin(m.lookPh) * w, 3, dt); }
  function round(m, dt) {
    var R = m.o.route; if (!R || !R.length) { m.want = m.face0; look(m, dt, m.o.sway || .75); return; } var p = R[m.ri % R.length]; if (m.lookT > 0) { m.lookT -= dt; if (p[3] != null) { m.want = p[3]; } look(m, dt, m.o.sway || .7); if (m.lookT <= 0) m.ri++; return; }
    m.lookA = M.damp(m.lookA || 0, Math.sin(m.t * .8) * .18, 3, dt); if (!m.path) { if (Math.hypot(m.pos.x - p[0], m.pos.z - p[1]) < .7) { m.stop(); m.lookT = p[2] || .01; if (!p[2]) m.ri++; } else if (!goto(m, p[0], p[1], m.o.pace || m.D.walk, .3)) m.ri++; }
  }
  function others(m) { G.foes.forEach(function (f) { if (f === m || !f.alive || !f.gm || f.gm === 'chase' || f.o.brain !== Gd.brain) return; if (Math.hypot(f.pos.x - m.pos.x, f.pos.z - m.pos.z) < 17) { f.sx = m.sx; f.sz = m.sz; f.see = Math.max(f.see, .5); f.there = 0; set(f, 'hm'); f.gt = .6; } }); }
  SR.on('noise', function (at, r, by) {
    if (!Gd.on || Gd.calm || !by || by.kind !== 'foot') return; G.foes.forEach(function (m) { if (!m.alive || m.o.brain !== Gd.brain || m.gm === 'chase' || m.rag) return; var d = Math.hypot(at.x - m.pos.x, at.z - m.pos.z); if (d > r) return; if (!W.los(m.pos.x, m.pos.y + 1.5, m.pos.z, at.x, at.y + .5, at.z)) d *= 1.7; if (d > r) return; var bolt = at !== by.pos;
      if (!bolt && m.gm === 'hm' && m.gt < 1.5) return; m.sx = at.x; m.sz = at.z; m.there = 0; if (!bolt) m.see = Math.max(m.see, .34); var was = m.gm; set(m, 'hm'); m.gt = bolt ? 0 : .2; m.stop(); if (was === 'round') SR.emit('hm', m); });
  });
  // The lamp on the head of the man nearest to you, as a real light with real shadows: it slides over the rock ahead of him, and when it finds Kit, so does
  // the shadow on the wall behind. One at a time; it goes out on one man before it comes on on the next. Call what this returns once a frame
  Gd.lamp = function (L) {
    if (SR.R.q.small) return function () {}; var T = THREE, l = SR.R.lampShadow(new T.SpotLight(SR.col(0xffdcaa), 0, 17, .36, .75, 1)), who = null, k = 0; L.root.add(l, l.target); l.shadow.needsUpdate = true; SR.FX.spot = l;
    return function (dt) {
      var P = G.player, best = null, bd = 24, i; if (P) for (i = 0; i < G.foes.length; i++) { var f = G.foes[i], c = f.cone, d = c && f.alive && c.k > .05 ? c.pos.distanceTo(P.cpos) - (f === who ? 2.5 : 0) : 99; if (d < bd) { bd = d; best = f; } }
      if (best === who && who) k = Math.min(1, k + dt * 5); else { k = who && who.cone ? Math.max(0, k - dt * 7) : 0; if (k <= 0) who = best; }
      c = who && who.cone; l.intensity = c ? 5.6 * k * c.k : 0; l.shadow.autoUpdate = l.intensity > 0; if (c) { l.position.copy(c.pos); l.target.position.copy(c.pos).addScaledVector(c.dir, 5); l.target.updateMatrixWorld(); }
    };
  };
  Gd.reset = function (m) { m.gm = 'round'; m.see = 0; m.there = 0; m.lookT = 0; m.stop(); };
})();
