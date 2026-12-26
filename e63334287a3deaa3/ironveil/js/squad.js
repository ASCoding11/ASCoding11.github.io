/* WWII: Frontline: the squad. One or two paratroopers who go where you go and fight beside you, in the manner of a
   campaign shooter's allies: your own bullets and grenades pass them by, and they are not in your way (you can walk
   through them). The enemy can hurt them (December 2026; until then nothing could): in a fight some of his men pick one of
   ours they can see instead of you (enemy.js, "mark"), his grenades, mortar bombs and tank shells reach them, and a man
   who has taken all he can goes down and stays down (the soldiers' ragdoll; "Hale is down" on the HUD). A man left alone for a few
   seconds gets his strength back, and his name over his head turns amber when he is badly hurt. The numbers are in
   MO.TUNE.squad. A man who went down is back at the next restart from a checkpoint and in the next mission (the mission
   adds its squad again each time): the story's named men are wounded in a mission, never written out of the campaign. They hold their fire until the shooting has started,
   so they never give you away; after that each picks the nearest enemy he can see and fires an aimed shot every
   second or two, missing more with distance (two of his hits bring down a rifleman). A mission adds them (MO.squad.add) and keeps how many it has in its own
   saved state, so they are back after a checkpoint. They use the soldiers' rig in its friendly look ('f').
   A man can be given a post instead ({x, z, face}: SQ.add's last argument, or f.post later): he goes there and holds it,
   facing that way, kneeling to shoot, and does not follow you (mission 7's defenders at the barricade and the farm). */
(function () {
  'use strict';
  const MO = window.MO, SQ = MO.squad = { list: [] };
  const TS = (MO.TUNE = MO.TUNE || {}).squad = {
    hp: 100,                                  // a squad man's health
    dmg: { r: 12, s: 5, mg: 5 },              // what one hit takes from it: a rifle, a submachine-gun round, a machine-gun round (before the Difficulty setting)
    regenWait: 5, regen: 10,                  // seconds unhurt before it comes back, and how much a second
    blast: 0.75,                              // the share of a blast's damage to you that one of ours takes at the same distance
    lean: 15,                                 // seconds without a shot or a grenade of yours after which they hit less, in a mission that says so (its `lean`, a share of the usual: The Crossroads' first attack, which they used to beat alone)
    hurt: 0.5                                 // below this share of his health he kneels to shoot and his name tag turns amber
  };
  const SLOT = [[-1.9, 2.8], [2.1, 3.6], [0.2, 5], [-3.8, 4.8], [4, 5.4]], hit = {}, tmp = { x: 0, z: 0 };      // where each stands: metres to your right, metres behind you
  const lean = () => (MO.missions.current.lean ? MO.missions.current.lean() : 1);
  let yours = 0, shots = 0; MO.on('nade', () => { yours = MO.time; });      // when you last fired or threw
  SQ.clear = () => { SQ.list.forEach((f) => f.remove()); SQ.list.length = 0; SQ.lost = 0; yours = MO.time; };
  SQ.lost = 0;      // how many have gone down since the mission (or the checkpoint) started
  /* one of ours is hit: dmg off his health, from x, z (the gun or the blast). He jolts the way the round went, bleeds as a
     soldier does (wounds.js; nothing with Blood off), and at nothing left he falls: the same ragdoll the enemy uses. */
  SQ.hurt = (f, dmg, x, z, kind) => {
    if (!f.alive || !(dmg > 0) || MO.mission.state !== 'play') return;
    let dx = f.x - x, dz = f.z - z; const l = Math.hypot(dx, dz) || 1, F = MO.TUNE.enemy.fall, zone = kind === 'blast' ? 'blast' : 'chest'; dx /= l; dz /= l;
    const w = { x: f.x - dx * 0.2, y: f.y + 1.15 - f.crouch * 0.3, z: f.z - dz * 0.2, dy: 0, kind: kind || 'shot', zone: zone, f: kind === 'blast' ? F.blast[0] + F.blast[1] * 0.5 : F.base + 60 * F.perDmg };
    f.hp -= dmg; f.hurtT = 0;
    if (MO.wounds) MO.wounds.struck(f, Math.max(dmg, 20), false, dx, dz, w, zone);
    if (f.hp > 0) { f.react(zone, dx, dz, Math.max(dmg, 26), w); f.flinch = 0.6; f.shootT = Math.max(f.shootT, 0.6); return; }
    f.hp = 0; f.alive = false; f.state = 'dead'; f.deadT = 0; f.target = null; f.fo.live = false; SQ.lost++;
    f.kill = { x: w.x, y: w.y, z: w.z, dx: dx, dy: 0, dz: dz, f: w.f, kind: w.kind, head: false, vx: f.vx || 0, vz: f.vz || 0, zone: zone, gun: '', burst: 1 };
    MO.audio && MO.audio.play('enemy_down', { x: f.x, y: 1, z: f.z, vol: 0.9, pitch: 0.9 }); MO.emit('msg', MO.T('{name} is down', { name: f.name })); MO.emit('squadDown', f);
  };
  /* a blast at x, y, z that would take `dmg` from you right at it and nothing at r metres: what it does to the squad (an
     enemy's grenade, a mortar bomb, a tank shell; never your own grenades). It needs a clear line, as it does to you. */
  SQ.blast = (x, y, z, r, dmg) => { for (const f of SQ.list) { if (!f.alive) continue; const d = Math.hypot(f.x - x, f.z - z);
    if (d < r && MO.phys.los(x, y + 0.3, z, f.x, f.y + 1, f.z)) SQ.hurt(f, dmg * (1 - d / r) * TS.blast * (MO.hurtK || 1), x, z, 'blast'); } };
  /* a free place near you for squad man k, with nothing between you and him: behind you, then behind to either side,
     then beside you, then ahead. (A man put where you stand has nowhere to step aside to and stays in your view.) */
  SQ.near = (k) => { const P = MO.player, p = P.pos, Ph = MO.phys, PI = Math.PI;
    for (const d of [1.6 + (k || 0) * 1.1, 1.3, 2.6]) for (const a of [PI, PI - 0.8, PI + 0.8, PI / 2, -PI / 2, 0]) {
      const x = p.x - Math.sin(P.yaw + a) * d, z = p.z - Math.cos(P.yaw + a) * d;
      if (Ph.walkable(x, z) && !Ph.blocked(x, p.y, z, 0.3, 1.7) && Ph.los(p.x, p.y + 1.2, p.z, x, p.y + 1.2, z)) return [x, z]; }
    return [p.x + Math.cos(P.yaw) * 0.7, p.z - Math.sin(P.yaw) * 0.7]; };
  /* run: he starts a long way off and runs to you (for up to 40 s) instead of turning up at your side */
  SQ.add = (name, x, z, run, post) => { const f = MO.enemies.actor('f', x, z); f.name = name; f.slot = SQ.list.length % SLOT.length; f.shootT = 1 + Math.random(); f.scanT = 0; f.target = null; f.way = null; f.wi = 0; f.repathT = 0; f.runIn = run ? 40 : 0; f.post = post || null;
    /* his health, and what the enemy aims at (a `focus` as enemy.js's shootAt reads one: where he is, where to aim, and what a hit does) */
    f.hp = TS.hp; f.hurtT = 99; f.fo = { x: x, y: f.y, z: z, ay: f.y + 1.2, live: true, hit: (by, w) => SQ.hurt(f, (TS.dmg[w] || TS.dmg.r) * (MO.hurtK || 1), by.x, by.z) };
    SQ.list.push(f); return f; };
  SQ.update = (dt) => {
    const P = MO.player, EN = MO.enemies, hot = (EN.inCombat || 0) > 0, sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    if (P.shots !== shots) { if (P.shots > shots) yours = MO.time; shots = P.shots; }
    for (const f of SQ.list) {
      EN.bandSize(f);
      if (!f.alive) { f.deadT += dt; f.pose(dt, 0, 0); if (!f.pooled && f.rag && (f.rag.asleep || f.rag.t > 3)) { f.pooled = true; MO.wounds && MO.wounds.settle(f); } continue; }      // down: he lies where he fell
      { const ox = f._ox === undefined ? f.x : f._ox, oz = f._oz === undefined ? f.z : f._oz; if (dt > 1e-4) { f.vx = (f.x - ox) / dt; f.vz = (f.z - oz) / dt; } f._ox = f.x; f._oz = f.z; }      // how he is moving, for the fall if he goes down now
      f.hurtT += dt; if (f.hurtT > TS.regenWait && f.hp < TS.hp) f.hp = Math.min(TS.hp, f.hp + TS.regen * dt);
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
      if (!stay && dg > stop + 0.6 && (f.repathT <= 0 || !f.way && !f.noWay)) { f.repathT = 0.7 + Math.random() * 0.4; f.way = MO.phys.path(f.x, f.z, gx, gz); f.wi = 0; f.noWay = !f.way; }      // (noWay: no way to it: he asks again in a moment, not in every picture)
      let tx = f.x, tz = f.z, sp = 0;
      if (dp < 1.2) { const ax = dp > 0.05 ? f.x - P.pos.x : cy, az = dp > 0.05 ? f.z - P.pos.z : -sy; tx = f.x + ax; tz = f.z + az; sp = 2; }        // you are standing in him: he steps aside (to your right if he is right where you are)
      else if (!stay && f.way && f.wi < f.way.length && dg > stop) { const w = f.way[f.wi]; tx = w.x; tz = w.z; if (Math.hypot(tx - f.x, tz - f.z) < 0.45) f.wi++; sp = Q ? (dg > 9 ? 5.6 : 3.3) : dp > 9 ? 5.6 : P.speed > 4.5 ? 5 : 3.3; }
      else f.way = null;
      let face = sp > 0.1 ? Math.atan2(tx - f.x, tz - f.z) : f.h, pitch = 0;
      if (t) { face = Math.atan2(t.x - f.x, t.z - f.z); pitch = Math.atan2((t.y + 1.2) - (f.y + 1.4), Math.max(1, Math.hypot(t.x - f.x, t.z - f.z))); }
      else if (sp < 0.1 && dg < 3) face = Q ? Q.face : P.yaw + Math.PI + (f.slot ? -0.5 : 0.5);      // at rest he looks the way you look (or out from his post)
      { const g = MO.flank && MO.flank.steer(f, dt, sp, tx, tz, f.way, f.wi, !!t); if (g) { tx = g.x; tz = g.z; if (sp > 0 && !t) face = g.h; sp = g.sp; } }
      const dry = !!MO.drill && MO.drill.tick(f);      // (his clip is empty: he reloads, on one knee when he stands still. drill.js)
      EN.drive(f, dt, tx, tz, t ? sp * 0.6 : sp, face, !!t && !dry, dry && sp < 0.1 || (!!t && sp < 0.1 && (Q ? true : dp < 12)) || (hot && sp < 0.1 && f.hp < TS.hp * TS.hurt), pitch);
      { const R = f.rx; let n = Math.min(8, Math.ceil(dt / 0.008)); const h = dt / n; while (n-- > 0) for (let i = 0; i < 11; i++) { R[12 + i] += (-EN.RK[i] * R[i] - EN.RC[i] * R[12 + i]) * h; R[i] += R[12 + i] * h; } }      // a hit's jolt settles (the same springs as the enemy's: enemy.js)
      f.fo.x = f.x; f.fo.y = f.y; f.fo.z = f.z; f.fo.ay = f.y + 1.2 - f.crouch * 0.4;
      // --- an aimed shot every second or two
      if (t && !dry && f.aim > 0.8) { f.shootT -= dt;
        if (f.shootT <= 0) { f.shootT = 1.3 + Math.random() * 1.2; const d = Math.hypot(t.x - f.x, t.z - f.z), A = MO.audio;
          const mx = f.x + Math.sin(f.h) * 0.7, my = f.y + 1.42 - f.crouch * 0.45, mz = f.z + Math.cos(f.h) * 0.7, good = Math.random() < MO.clamp(0.62 - d * 0.011, 0.16, 0.55) * (MO.time - yours > TS.lean ? lean() : 1);
          let hx = t.hx === undefined ? t.x : t.cx, hy = t.y + 1.15 - t.crouch * 0.3 - t.duck * 0.3, hz = t.hz === undefined ? t.z : t.cz;
          if (!good) { hx += (Math.random() - 0.5) * 2.4; hy += Math.random() * 1.2; hz += (Math.random() - 0.5) * 2.4; }
          let dx = hx - mx, dy = hy - my, dz = hz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
          const q = EN.muzzle(f); if (good) { MO.fx.tracer(q.x, q.y, q.z, hx, hy, hz, true); MO.fx.impact(hx, hy, hz, -dx, 0.2, -dz, 'flesh'); t.hit(40, false, dx, dz, false, { x: hx, y: hy, z: hz, dy: dy, f: MO.TUNE.enemy.fall.base + 40 * MO.TUNE.enemy.fall.perDmg }); }
          else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 120, hit, true) ? hit.t : 120; MO.fx.tracer(q.x, q.y, q.z, mx + dx * far, my + dy * far, mz + dz * far, true);
            if (far < 120) MO.fx.impact(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, hit.box ? hit.box.tag : MO.ground.at(hit.x, hit.z).kind); }
          A && A.play('shot', { x: mx, y: my, z: mz, vol: 0.85, pitch: 0.8 }); EN.flash(f, dx, dy, dz, 0.9, 3); f.flinch = 0.35; if (MO.drill) MO.drill.fired(f); } }
      else f.shootT = Math.max(f.shootT, 0.5);
    }
  };
})();
