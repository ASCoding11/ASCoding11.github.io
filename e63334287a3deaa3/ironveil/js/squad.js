/* Midnight Ops: the squad. One or two paratroopers who go where you go and fight beside you, in the manner of a
   campaign shooter's allies: they can't be hurt, the enemy aims at you and not at them, your own bullets pass them
   by, and they are not in your way (you can walk through them). They hold their fire until the shooting has started,
   so they never give you away; after that each picks the nearest enemy he can see and fires an aimed shot every
   second or two, missing more with distance (two of his hits bring down a rifleman). A mission adds them (MO.squad.add) and keeps how many it has in its own
   saved state, so they are back after a checkpoint. They use the soldiers' rig in its friendly look ('f').
   A man can be given a post instead ({x, z, face}: SQ.add's last argument, or f.post later): he goes there and holds it,
   facing that way, kneeling to shoot, and does not follow you (mission 7's defenders at the barricade and the farm). */
(function () {
  'use strict';
  const MO = window.MO, SQ = MO.squad = { list: [] };
  const SLOT = [[-1.9, 2.8], [2.1, 3.6], [0.2, 5], [-3.8, 4.8], [4, 5.4]], hit = {}, tmp = { x: 0, z: 0 };      // where each stands: metres to your right, metres behind you
  SQ.clear = () => { SQ.list.forEach((f) => f.remove()); SQ.list.length = 0; };
  /* a free place near you for squad man k, with nothing between you and him: behind you, then behind to either side,
     then beside you, then ahead. (A man put where you stand has nowhere to step aside to and stays in your view.) */
  SQ.near = (k) => { const P = MO.player, p = P.pos, Ph = MO.phys, PI = Math.PI;
    for (const d of [1.6 + (k || 0) * 1.1, 1.3, 2.6]) for (const a of [PI, PI - 0.8, PI + 0.8, PI / 2, -PI / 2, 0]) {
      const x = p.x - Math.sin(P.yaw + a) * d, z = p.z - Math.cos(P.yaw + a) * d;
      if (Ph.walkable(x, z) && !Ph.blocked(x, p.y, z, 0.3, 1.7) && Ph.los(p.x, p.y + 1.2, p.z, x, p.y + 1.2, z)) return [x, z]; }
    return [p.x + Math.cos(P.yaw) * 0.7, p.z - Math.sin(P.yaw) * 0.7]; };
  /* run: he starts a long way off and runs to you (for up to 40 s) instead of turning up at your side */
  SQ.add = (name, x, z, run, post) => { const f = MO.enemies.actor('f', x, z); f.name = name; f.slot = SQ.list.length % SLOT.length; f.shootT = 1 + Math.random(); f.scanT = 0; f.target = null; f.way = null; f.wi = 0; f.repathT = 0; f.runIn = run ? 40 : 0; f.post = post || null; SQ.list.push(f); return f; };
  SQ.update = (dt) => {
    const P = MO.player, EN = MO.enemies, hot = (EN.inCombat || 0) > 0, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    for (const f of SQ.list) {
      const o = SLOT[f.slot], sx = P.pos.x + cy * o[0] + sy * o[1], sz = P.pos.z - sy * o[0] + cy * o[1], dp = Math.hypot(P.pos.x - f.x, P.pos.z - f.z);
      // his place is beside and behind you; where there is no room for that (a trench, a doorway) he follows in file and stops short of you
      const room = MO.phys.walkable(sx, sz), Q = f.post, gx = Q ? Q.x : room ? sx : P.pos.x, gz = Q ? Q.z : room ? sz : P.pos.z, stop = Q ? 0.5 : room ? 1.2 : 2.4 + f.slot * 1.8;
      // --- who to shoot at: the nearest enemy in view, looked for a few times a second, once the fight is on
      f.scanT -= dt;
      if (f.scanT <= 0) { f.scanT = 0.3; f.target = null; let bd = 46;
        if (hot) for (const e of EN.list) { if (!e.alive) continue; const d = Math.hypot(e.x - f.x, e.z - f.z); if (d < bd && MO.phys.los(f.x, f.y + 1.5, f.z, e.x, e.y + 1.2 - e.duck * 0.5, e.z)) { bd = d; f.target = e; } } }
      const t = f.target && f.target.alive ? f.target : null;
      // --- where to go: his place behind you; a new route when it has moved; run to catch up; if left far behind, he turns up beside you
      f.runIn = dp < 14 ? 0 : Math.max(0, f.runIn - dt);
      if (!Q && dp > 44 && f.runIn <= 0) { const q = room ? [sx, sz] : SQ.near(f.slot); MO.phys.move(tmp, q[0], 0, q[1], 0.3, 1.7); f.x = tmp.x; f.z = tmp.z; f.way = null; }
      f.repathT -= dt; const dg = Math.hypot(gx - f.x, gz - f.z), stay = t && (Q ? dg < 1.5 : dp < 10);
      if (!stay && dg > stop + 0.6 && (f.repathT <= 0 || !f.way)) { f.repathT = 0.7 + Math.random() * 0.4; f.way = MO.phys.path(f.x, f.z, gx, gz); f.wi = 0; }
      let tx = f.x, tz = f.z, sp = 0;
      if (dp < 1.2) { const ax = dp > 0.05 ? f.x - P.pos.x : cy, az = dp > 0.05 ? f.z - P.pos.z : -sy; tx = f.x + ax; tz = f.z + az; sp = 2; }        // you are standing in him: he steps aside (to your right if he is right where you are)
      else if (!stay && f.way && f.wi < f.way.length && dg > stop) { const w = f.way[f.wi]; tx = w.x; tz = w.z; if (Math.hypot(tx - f.x, tz - f.z) < 0.45) f.wi++; sp = Q ? (dg > 9 ? 5.6 : 3.3) : dp > 9 ? 5.6 : P.speed > 4.5 ? 5 : 3.3; }
      else f.way = null;
      let face = sp > 0.1 ? Math.atan2(tx - f.x, tz - f.z) : f.h, pitch = 0;
      if (t) { face = Math.atan2(t.x - f.x, t.z - f.z); pitch = Math.atan2((t.y + 1.2) - (f.y + 1.4), Math.max(1, Math.hypot(t.x - f.x, t.z - f.z))); }
      else if (sp < 0.1 && dg < 3) face = Q ? Q.face : P.yaw + Math.PI + (f.slot ? -0.5 : 0.5);      // at rest he looks the way you look (or out from his post)
      EN.drive(f, dt, tx, tz, t ? sp * 0.6 : sp, face, !!t, !!t && sp < 0.1 && (Q ? true : dp < 12), pitch);
      // --- an aimed shot every second or two
      if (t && f.aim > 0.8) { f.shootT -= dt;
        if (f.shootT <= 0) { f.shootT = 1.3 + Math.random() * 1.2; const d = Math.hypot(t.x - f.x, t.z - f.z), A = MO.audio;
          const mx = f.x + Math.sin(f.h) * 0.7, my = f.y + 1.42 - f.crouch * 0.45, mz = f.z + Math.cos(f.h) * 0.7, good = Math.random() < MO.clamp(0.62 - d * 0.011, 0.16, 0.55);
          let hx = t.hx === undefined ? t.x : t.cx, hy = t.y + 1.15 - t.crouch * 0.3 - t.duck * 0.3, hz = t.hz === undefined ? t.z : t.cz;
          if (!good) { hx += (Math.random() - 0.5) * 2.4; hy += Math.random() * 1.2; hz += (Math.random() - 0.5) * 2.4; }
          let dx = hx - mx, dy = hy - my, dz = hz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
          if (good) { MO.fx.tracer(mx, my, mz, hx, hy, hz, true); MO.fx.impact(hx, hy, hz, -dx, 0.2, -dz, 'flesh'); t.hit(40, false, dx, dz, false, { x: hx, y: hy, z: hz, dy: dy, f: MO.TUNE.enemy.fall.base + 40 * MO.TUNE.enemy.fall.perDmg }); }
          else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 120, hit, true) ? hit.t : 120; MO.fx.tracer(mx, my, mz, mx + dx * far, my + dy * far, mz + dz * far, true);
            if (far < 120) MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind); }
          A && A.play('shot', { x: mx, y: my, z: mz, vol: 0.85, pitch: 0.8 }); MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07); f.flinch = 0.35; } }
      else f.shootT = Math.max(f.shootT, 0.5);
    }
  };
})();
