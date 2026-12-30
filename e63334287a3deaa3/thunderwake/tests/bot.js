// A player made of a few rules, for playing a chapter through without anybody there. Load it into the page: {do: <this file's text>}.
//   Bot.on = 1 (it plays) · Bot.skip = 1 (runs through scenes) · Bot.log (what happened) · Bot.look = fn(dt, f): a chapter's own trick, returns true when it has taken over
window.Bot = (function () {
  var B = { on: 1, skip: 1, log: [], t: 0, dmg: 0, by: {} }, M = TW.M;
  function say(s) { B.log.push(TW.G.time.toFixed(1) + ' ' + s); }
  ['playerDown', 'pinned', 'slam', 'bolt', 'whirl', 'beltOn', 'clayStage', 'clayDone', 'hotStrike'].forEach(function (n) { var last = -9; TW.on(n, function (a) { if (TW.G.time - last < 4 && TW.G.time > last) return; last = TW.G.time; say(n + (typeof a === 'number' ? ' ' + a : '')); }); });
  TW.on('hurt', function (d, h) { B.dmg += d; var k = h && h.kind || '?'; B.by[k] = Math.round((B.by[k] || 0) + d); }); TW.on('ko', function (f) { say('ko ' + f.kind); });
  function goalAt() { var m = TW.Hud.marks; for (var k in m) { var p = typeof m[k].pos === 'function' ? m[k].pos() : m[k].pos; if (p) return { p: p, k: k }; } return null; }
  function walk(P, f, x, z, near) {
    var W = TW.W, d = Math.hypot(x - P.pos.x, z - P.pos.z); if (d < near) { B.pt = null; return true; } B.rp = (B.rp || 0) - 1 / 60; if (B.rp <= 0 || !B.pt) { B.rp = .8; var q = W.nav ? W.path(P.pos.x, P.pos.z, x, z, 20000, P.pos.y) : null; B.pt = q && q.length ? q.slice() : [{ x: x, z: z }]; }
    while (B.pt.length > 1 && Math.hypot(B.pt[0].x - P.pos.x, B.pt[0].z - P.pos.z) < 1) B.pt.shift(); var w = Math.atan2(B.pt[0].x - P.pos.x, B.pt[0].z - P.pos.z), r = M.wrap(w - TW.Cam.yaw); f.stick = [-Math.sin(r), Math.cos(r)]; if (d > 12) f.sprint = 1; if (!B.w0 || Math.hypot(B.w0.x - x, B.w0.z - z) > 2 || d < B.w0.d - 1) { B.w0 = { x: x, z: z, d: d }; B.wt = 0; } else if ((B.wt += 1 / 60) > 4) { B.wt = 0; B.hop = .5; f.jump = 1; } /* walking, and no nearer: something low is in the way */ if ((B.hop = (B.hop || 0) - 1 / 60) > 0) { r = M.wrap(Math.atan2(x - P.pos.x, z - P.pos.z) - TW.Cam.yaw); f.stick = [-Math.sin(r), Math.cos(r)]; } B.sk = (B.sk || 0) * .98 + (P.spd < .6 ? .02 : 0); if (B.sk > .6) { B.sk = 0; say('stuck at ' + P.pos.x.toFixed(1) + ',' + P.pos.y.toFixed(1) + ',' + P.pos.z.toFixed(1) + ' for ' + x.toFixed(1) + ',' + z.toFixed(1)); f.jump = 1; } return false;
  }
  function aimAt(p, dt, k) { var C = TW.Cam, e = C.pos, dx = p.x - e.x, dz = p.z - e.z, dy = p.y - e.y; C.yaw = M.dampAngle(C.yaw, Math.atan2(dx, dz), k || 10, dt); C.pitch = M.damp(C.pitch, M.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.6, .7), k || 10, dt); return Math.abs(M.wrap(Math.atan2(dx, dz) - C.yaw)); }
  window.__bot = function (dt) {
    var P = TW.G.player, G = TW.G, In = TW.In, f = {}, c, i; B.t += dt; In.fake = f; if (!P || !B.on) return; if (G.cine) { if (B.skip) f.jump = B.t % .5 < .2 ? 1 : 0; return; } if (P.dead) return; if (B.look && B.look(dt, f)) return; c = P.can; var h = P.flyer(), pulse = B.t % .3 < .15;
    if (G.level.still) return;
    if (TW.Kit.choice) { if (Math.random() < .03) TW.Kit.choice.pick(B.rude ? 1 : 0); return; }
    var job = TW.Kit.job && TW.Kit.job(), car = TW.Kit.carrying && TW.Kit.carrying(); if (job) { if (job.o.act === 'fire' && job.o.n > 50 && TW.G.foes.some(function (q) { return q.alive && !(q.netT > 0) && q.pos.distanceTo(P.pos) < 3.6; })) { f.dodge = 1; return; } if (Math.abs(job.t - job.every) < .05) f[job.o.act] = 1; return; }
    if (car) { if (!car.up && car.b > .9 && Math.hypot(P.pos.x - car.at.x, P.pos.z - car.at.z) < 3.8 || car.up && car.b < .2) { if (pulse) f.use = 1; } if (!car.up) return; }
    else if (TW.Hud.pressing) { if (TW.Hud.pressText === 'Answer') { } else if (TW.Hud.pressText === 'Catch it') { if (TW.Hud.pressK > .90) f.aim = 1; return; } else if (/^(Eat|Drink)$/.test(TW.Hud.pressText)) { if ((TW.Hud.marks.eye || {}).label === 'He is talking') f.fire = 1; return; } else if (TW.Hud.pressText === 'Hold on') { f.fire = 1; return; } else if (TW.Hud.pressText === 'Let go') { return; } else if (pulse) f[TW.Hud.pressing] = 1; }
    if (P.frozen) return; if (TW.Use.near && !TW.G.foes.some(function (q) { return q.alive && !(q.netT > 0) && q.pos.distanceTo(P.pos) < 6; })) { f.use = 1; return; }
    if (G.level.threat && G.level.threat() && c.dodge) { if (!B.dg) { B.dg = 1; if (Math.random() < .7) { f.dodge = 1; f.stick = [Math.random() < .5 ? 1 : -1, 0]; return; } } } else B.dg = 0;   // something thrown is on its way: aside, most times
    if (G.level.wants) { if (pulse) f[G.level.wants] = 1; return; }
    var ld = G.level.lead && G.level.lead(); if (ld) { if (B.hold > 0) { B.hold -= dt; if (ld.foe) aimAt(ld.foe.c, dt, 16); f.aim = B.hold > 0 ? 1 : 0; return; } if (!P.home()) { if (ld.stand) { aimAt(ld.foe.c, dt, 14); if (pulse && P.hammer.t > 1.6) f.aim = 1; return; } if (pulse && P.hammer.t > .9) f.aim = 1; } else if (ld.foe && (ld.stand || ld.foe.c.distanceTo(P.cpos) < 21)) { if (aimAt(ld.foe.c, dt, 14) < .05) { B.hold = .8; f.aim = 1; } return; } aimAt({ x: ld.x, y: P.cpos.y + .4, z: ld.z }, dt, 6); f.stick = [0, 1]; f.sprint = 1; return; }
    var rl = G.level.rally && G.level.rally() || G.level.maw && { need: G.level.maw(), home: 1 }; if (rl) { if (rl.light && pulse) f.bolt = 1; if (B.hold > 0) { B.hold -= dt; aimAt(rl.need, dt, 16); f.aim = B.hold > 0 ? 1 : 0; return; } if (rl.home && P.home()) { if (aimAt(rl.need, dt, 14) < .06) { B.hold = .6; f.aim = 1; } } else if (rl.home && pulse) f.aim = 1; if (B.t % 3 < .1) f.dodge = 1; return; }
    var best = null, bd = 1e9, n = 0; G.foes.forEach(function (q) { if (!q.alive || q.ghost || q.untouch || q.o && q.o.hush || q.hush) return; var d = q.near ? q.near(P.cpos) : q.c.distanceTo(P.cpos); if (d < 5) n++; if (d < bd) { bd = d; best = q; } });
    for (i = 0; i < TW.Combat.shots.length; i++) { var s = TW.Combat.shots[i]; if (s.mine === false && s.p.distanceTo(P.cpos) < 14 && c.whirl && P.home() && P.hammer && P.hammer.n > .1 && s.d.dot(P.cpos.clone().sub(s.p)) > 0) { f.whirl = 1; } }
    if (h && !P.home()) { B.out = (B.out || 0) + dt; if (h.o.keep && c.throw && (h.st === 'stuck' || h.st === 'pin' && bd < 4 || B.out > 1.1) && pulse) f.aim = 1; } else B.out = 0;
    if (h && !h.o.keep && !P.home() && h.st !== 'out' && h.p && h.p.distanceTo(P.pos) < 30) { walk(P, f, h.p.x, h.p.z, .5); if (best && bd < 2.6 && pulse) f.fire = 1; return; }
    if (c.belt && P.belt >= 1 && best) f.belt = 1;
    if (TW.Hud.marks.bk) { var bk = TW.Hud.marks.bk.pos, db = Math.hypot(bk.x - P.pos.x, bk.z - P.pos.z); aimAt({ x: bk.x, y: P.cpos.y + .4, z: bk.z }, dt, 8); if (db > 6.6) walk(P, f, bk.x, bk.z, 6); else if (db < 4.6) f.stick = [0, -1]; else if (B.t % 3 < .1) f.whirl = 1; return; }
    if (!c.whirl && TW.Kit.netReady && TW.Kit.netReady() && best && bd > 3.5 && bd < 8) { aimAt(best.c, dt, 12); f.whirl = 1; return; }
    if (best && bd < 60 && !P.rideArms) {
      var a = best.aim || best.c, off = aimAt(a, dt), reach = 2.6; B.cd = (B.cd || 0) - dt; if (f.whirl) { return; }
      if (B.hold > 0) { B.hold -= dt; f.aim = B.hold > 0 ? 1 : 0; return; }
      if (c.slam && P.home() && bd < 3.6 && (n > 1 || best.shield) && B.cd <= 0) { f.slam = 1; B.cd = 2.2; return; }
      if (c.bolt && P.hammer && P.hammer.n >= 1 && bd < 32 && off < .1 && B.cd <= 0 && (n > 1 || bd > 9)) { f.bolt = 1; B.cd = 1.6; return; }
      if (c.throw && P.home() && h && bd > 5 && bd < 34 && off < .06 && B.cd <= 0 && !best.shield) { B.hold = bd > 9 ? .75 : .05; f.aim = 1; B.cd = 2; return; }
      if (best.att && !best.att.done && bd < 4.5 && c.dodge && B.t % 1.7 < .2) { f.dodge = 1; f.stick = [.7, -.7]; return; }
      if (bd > reach) walk(P, f, best.c.x, best.c.z, reach); if (bd < reach + 1 && pulse) f.fire = 1; return;
    }
    if (P.rideArms && G.level.pilot) { var pi = G.level.pilot(); f.stick = [M.clamp((pi.X - pi.x) * .16, -1, 1), M.clamp((pi.y - pi.Y) * .2, -1, 1)]; if (pi.fast) f.sprint = 1; if (TW.Hud.pressing === 'whirl') { f.whirl = 1; return; } if (B.hold > 0) { B.hold -= dt; f.aim = B.hold > 0 ? 1 : 0; if (best) aimAt(best.aim || best.c, dt, 14); return; } B.cd = (B.cd || 0) - dt; if (best && bd < 70) { var of2 = aimAt(best.aim || best.c, dt, 12); if (P.hammer.n >= 1 && of2 < .1 && B.cd <= 0 && /mast|eagle/.test(best.kind)) { f.bolt = 1; B.cd = 1.4; } else if (P.home() && of2 < .08 && bd < 42 && B.cd <= 0) { B.hold = .4; f.aim = 1; B.cd = 1.2; } } return; }
    if (P.sneak && G.level.watchers) { // go while nobody would see the next step; wait, or back off, when somebody would
      var ws = G.level.watchers(), sees = function (x, z, more) { return ws.some(function (w) { if (w.gone || w.off) return false; var dx = x - w.pos.x, dz = z - w.pos.z, d = Math.hypot(dx, dz); return d < 2.4 || d < w.see + more && Math.abs(M.wrap(Math.atan2(dx, dz) - w.yaw)) < 1.2 && TW.W.los(w.pos.x, w.pos.y + 1.55 * w.big, w.pos.z, x, P.pos.y + .72, z); }); }, g2 = goalAt();
      if (g2) { aimAt({ x: g2.p.x, y: P.cpos.y, z: g2.p.z }, dt, 3); walk(P, f, g2.p.x, g2.p.z, 1); f.sprint = 0; var st = f.stick || [0, 0], y = TW.Cam.yaw, wx = Math.sin(y) * st[1] - Math.cos(y) * st[0], wz = Math.cos(y) * st[1] + Math.sin(y) * st[0]; f.stick = null; B.sk = 0; if (!sees(P.pos.x + wx * 1.2, P.pos.z + wz * 1.2, .6)) f.stick = st; else if (G.level.peek()[0] < .3) f.stick = st; else if (sees(P.pos.x, P.pos.z, .3)) { var bst = null, bv = 0; for (i = 0; i < 12; i++) { var an = i / 12 * 6.283, q = TW.W.los(P.pos.x, P.pos.y + .6, P.pos.z, P.pos.x + Math.sin(an) * 2.4, P.pos.y + .6, P.pos.z + Math.cos(an) * 2.4), sc = !q ? -9 : sees(P.pos.x + Math.sin(an) * 2, P.pos.z + Math.cos(an) * 2, .3) ? .5 : 2; ws.forEach(function (w) { sc += .05 * Math.min(9, Math.hypot(P.pos.x + Math.sin(an) * 2 - w.pos.x, P.pos.z + Math.cos(an) * 2 - w.pos.z)); }); if (sc > bv) { bv = sc; bst = an; } } if (bst != null) { var r2 = M.wrap(bst - y); f.stick = [-Math.sin(r2), Math.cos(r2)]; } } }
      return;
    }
    var fr = G.foes.filter(function (q) { return q.kind === 'ice' && q.alive && q.pos.distanceTo(P.pos) < 9; })[0]; if (fr) { }
    var m = goalAt(); if (m) { aimAt({ x: m.p.x, y: P.cpos.y + .4, z: m.p.z }, dt, 5); if (walk(P, f, m.p.x, m.p.z, 1.9) && pulse) f.fire = 1; }
    else if (c.throw && P.camMode === 'last' && B.t % 2 < .6) f.aim = 1;
  }; return B;
})(); 'bot ready';
