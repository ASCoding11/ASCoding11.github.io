/* WWII: Frontline: the squad. One or two paratroopers who go where you go and fight beside you, in the manner of a
   campaign shooter's allies: your own bullets and grenades pass them by, and they are not in your way (you can walk
   through them). The enemy can hurt them (December 2026; until then nothing could): in a fight some of his men pick one of
   ours they can see instead of you (enemy.js, "mark"), his grenades, mortar bombs and tank shells reach them, and a man
   who has taken all he can goes down and stays down (the soldiers' ragdoll; "Hale is down" on the HUD). A man left alone for a few
   seconds gets his strength back, and his name over his head turns amber when he is badly hurt. The numbers are in
   MO.TUNE.squad. A man who went down is back at the next restart from a checkpoint and in the next mission (the mission
   adds its squad again each time): the story's named men are wounded in a mission, never written out of the campaign. They hold their fire until the shooting has started,
   so they never give you away; after that each picks the most dangerous enemy he can see (a grenade going up, a machine
   gun, a man on you; one nobody else is on) and fires an aimed shot every second or two, missing more with distance (two of his hits bring down a rifleman). A live enemy
   grenade near him sends him running, and hurt or being hit he gets behind something near his place until he is better or you move on. A mission adds them (MO.squad.add) and keeps how many it has in its own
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
    hurt: 0.5,                                // below this share of his health he kneels to shoot, makes for cover, and his name tag turns amber
    scare: 6.5, hear: 2.2, react: [0.25, 0.35],      // an enemy grenade: how near it has to lie, how near he hears it behind him, seconds before he runs (at least, plus up to)
    hit: 1.5, better: 3, reach: 6, far: 12,          // cover: he looks for it this long after a hit and keeps it until this long unhit (and over `hurt`); metres from his place it may be (and you may move before he gives it up); metres from you at which he gives it up
    keep: 1.2, stick: 8, jump: 25, taken: 22         // targets: seconds he stays on one; how much he favours the one he is on; how much more dangerous another has to be to take him off it sooner; how much less he wants one that another of ours is on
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
  /* --- what he knows and does of his own accord. All of it from his eyes and ears: a man he has no line to is not there for him. */
  const sight = (f, e) => MO.phys.los(f.x, f.y + 1.5 - (f.cov ? f.crouch * 0.55 : 0), f.z, e.x, e.y + 1.2 - e.duck * 0.5, e.z);      // (in cover, from the height he is really at)
  const vis = (f) => { const out = []; for (const e of MO.enemies.list) { if (!e.alive) continue; const d = Math.hypot(e.x - f.x, e.z - f.z); if (d < 46 && sight(f, e)) out.push({ e: e, d: d }); } return out; };
  /* how much he wants to shoot at e, d metres off (less is more): near him, then what e is doing to you, then whether he has him to himself */
  const rank = (f, e, d) => { const p = MO.player.pos, pd = Math.hypot(e.x - p.x, e.z - p.z);
    let c = d - Math.max(0, 14 - pd) * 1.2;
    if (e.windT > 0) c -= 45;                       // his arm going up with a grenade
    if (e.mg) c -= 18;
    if (e.aim > 0.5 && Math.abs(MO.angDiff(e.h, Math.atan2(p.x - e.x, p.z - e.z))) < 0.25) c -= 10;      // his weapon on you
    for (const o of SQ.list) if (o !== f && o.alive && o.target === e) c += TS.taken;
    return c; };
  const pick = (f, seen) => { const cur = f.target; let best = null, bc = 1e9, cc = null;
    for (const v of seen) { const c = rank(f, v.e, v.d) - (v.e === cur ? TS.stick : 0); if (c < bc) { bc = c; best = v.e; } if (v.e === cur) cc = c; }
    if (cc !== null && MO.time < f.holdT && bc > cc - TS.jump) return;      // (he stays on his man for a moment)
    if (best !== cur) f.holdT = MO.time + TS.keep; f.target = best; };
  /* has he noticed this grenade: close enough to hear, or in front of him with a clear line */
  const noticed = (f, n, d) => d < TS.hear || ((n.p.x - f.x) * Math.sin(f.h) + (n.p.z - f.z) * Math.cos(f.h)) / d > -0.2 && MO.phys.los(f.x, f.y + 1.5 - f.crouch * 0.5, f.z, n.p.x, n.p.y + 0.12, n.p.z);
  /* a way out from a grenade (as the enemy's: nerve.js): out of its reach, better still with something solid between, not into you */
  const away = (f, n) => { const Ph = MO.phys, p = MO.player.pos, more = MO.actions.nades.filter((q) => q !== n && q.on && q.foe && q.bounces && Math.hypot(q.p.x - f.x, q.p.z - f.z) < TS.scare), d = Math.hypot(n.p.x - f.x, n.p.z - f.z), a0 = Math.atan2(f.x - n.p.x, f.z - n.p.z); let best = null, bc = 1e9;
    for (let k = 0; k < 11; k++) { const a = a0 + (k ? (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.32 : 0), r = Math.max(3.5, (8.2 - d) * (0.8 + 0.4 * Math.random())), x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
      if (!Ph.walkable(x, z) || !Ph.los(f.x, f.y + 0.9, f.z, x, f.y + 0.9, z)) continue; const hid = !Ph.los(n.p.x, n.p.y + 0.3, n.p.z, x, f.y + 1, z);
      const c = (hid ? 0 : Math.max(0, 8.2 - Math.hypot(x - n.p.x, z - n.p.z))) + r * 0.25 + Math.abs(a - a0) * 0.6 + (Math.hypot(x - p.x, z - p.z) < 3 ? 3 : 0) + more.reduce((v, q) => v + (Ph.los(q.p.x, q.p.y + 0.3, q.p.z, x, f.y + 1, z) ? Math.max(0, 8.2 - Math.hypot(x - q.p.x, z - q.p.z)) : 0), 0); if (c < bc) { bc = c; best = { x: x, z: z }; } }      // (more: any others lying there)
    return best; };
  /* cover: a spot within reach of his place (gx, gz) where, kneeling, none of the men he has seen can see him; the near
     one, not another's, not under your nose; and a short walk away */
  const cover = (f, gx, gz, foes) => { const Ph = MO.phys, P = MO.player, p = P.pos; let best = null, bc = 1e9;
    for (let k = 0; k < 56; k++) { const a = Math.random() * 6.283, r = 0.6 + Math.random() * TS.reach, x = (k & 1 ? gx : f.x) + Math.sin(a) * r, z = (k & 1 ? gz : f.z) + Math.cos(a) * r, dp = Math.hypot(x - p.x, z - p.z);
      if (Math.hypot(x - gx, z - gz) > TS.reach || dp < 1.3 || !Ph.walkable(x, z) || Ph.blocked(x, f.y, z, 0.3, 0.6)) continue;      // (blocked: the walking map is in squares, so the skin of a wall can count as ground)
      let c = Math.hypot(x - f.x, z - f.z) + 0.4 * Math.hypot(x - gx, z - gz) + (dp < 4 && Math.abs(MO.angDiff(P.yaw + Math.PI, Math.atan2(x - p.x, z - p.z))) < 0.5 ? 3 : 0);
      for (const o of SQ.list) if (o !== f && o.alive && Math.hypot(x - (o.cov ? o.cov.x : o.x), z - (o.cov ? o.cov.z : o.z)) < 1.3) c += 4;
      // (the lines of sight cost the most, so only a spot that would win is tried; he must be well behind it, not at its edge)
      if (c >= bc || foes.some((q) => { const l = Math.hypot(x - q.x, z - q.z) || 1, ux = -(z - q.z) / l * 0.3, uz = (x - q.x) / l * 0.3; return Ph.los(x, f.y + 0.62, z, q.x, q.y, q.z) || Ph.los(x + ux, f.y + 0.62, z + uz, q.x, q.y, q.z) || Ph.los(x - ux, f.y + 0.62, z - uz, q.x, q.y, q.z); })) continue;
      bc = c; best = { x: x, z: z }; }
    if (!best) return null; const way = Ph.path(f.x, f.z, best.x, best.z); if (!way) return null;
    let len = 0, ax = f.x, az = f.z; for (const w of way) { len += Math.hypot(w.x - ax, w.z - az); ax = w.x; az = w.z; } return len < TS.reach * 2 ? { x: best.x, z: best.z, px: p.x, pz: p.z, way: way } : null; };      // (px, pz: where you were, to tell when you have moved on)
  /* run: he starts a long way off and runs to you (for up to 40 s) instead of turning up at your side */
  SQ.add = (name, x, z, run, post) => { const f = MO.enemies.actor('f', x, z); f.name = name; f.slot = SQ.list.length % SLOT.length; f.shootT = 1 + Math.random(); f.scanT = 0; f.target = null; f.way = null; f.wi = 0; f.repathT = 0; f.runIn = run ? 40 : 0; f.post = post || null; f.cov = null; f.covT = 0; f.ret = false; f.flee = null; f.nadeNo = 0; f.holdT = 0; f.foes = []; f.foesT = -99;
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
      // --- an enemy grenade lying near him (yours never hurt him, so he pays them no mind). One at a time: he runs from the first until it has gone off, or two would keep starting him afresh
      if (!(f.flee && f.flee.n.on && f.flee.n.no === f.flee.no)) for (const n of MO.actions.nades) { if (!n.on || !n.foe || !n.bounces || f.nadeNo === n.no) continue; const d = Math.hypot(n.p.x - f.x, n.p.z - f.z); if (d > TS.scare || Math.abs(n.p.y - f.y) > 2.2 || !noticed(f, n, d)) continue;
        f.nadeNo = n.no; f.flee = { n: n, no: n.no, at: MO.time + TS.react[0] + Math.random() * TS.react[1], end: 0, way: null, wi: 0, went: false }; break; }
      let F = f.flee;
      if (F && !(F.n.on && F.n.no === F.no) && MO.time > F.end) { F = f.flee = null; f.way = null; f.repathT = 0; }
      if (F && MO.time < F.at) F = null;      // (he has not moved yet)
      // --- who to shoot at: the most dangerous enemy in view (rank, above), looked for a few times a second, once the fight is on
      f.scanT -= dt;
      if (f.scanT <= 0) { f.scanT = 0.3; const seen = hot ? vis(f) : [];
        if (seen.length) { f.foesT = MO.time; f.foes = seen.map((v) => ({ e: v.e, x: v.e.x, y: v.e.y + 1.4 - v.e.duck * 0.5, z: v.e.z })); }      // (where he saw them, which is all he has to hide from)
        if (hot) pick(f, seen); else f.target = null; }
      const t = !F && f.target && f.target.alive ? f.target : null;
      // --- where to go: his place behind you; a new route when it has moved; run to catch up; if left far behind, he turns up beside you
      f.runIn = dp < 14 ? 0 : Math.max(0, f.runIn - dt);
      if (!Q && dp > 44 && f.runIn <= 0) { const q = room ? [sx, sz] : SQ.near(f.slot); MO.phys.move(tmp, q[0], 0, q[1], 0.3, 1.7); f.x = tmp.x; f.z = tmp.z; f.way = null; }
      // --- hurt, or being hit: into cover near his place, until he is better or you move on (a man given a post holds it)
      { const low = f.hp < TS.hp * TS.hurt;
        if (f.cov && (Q || F || !low && f.hurtT > TS.better || dp > TS.far || Math.hypot(P.pos.x - f.cov.px, P.pos.z - f.cov.pz) > TS.reach || f.hurtT < dt * 1.5 && Math.hypot(f.x - f.cov.x, f.z - f.cov.z) < 0.5)) { f.cov = null; f.way = null; f.repathT = 0; f.ret = true; }      // (the last: hit where he thought he was hidden, so he looks again. ret: back to his place, even with a man to shoot at)
        if (!f.cov && !Q && !F && f.runIn <= 0 && dp < TS.far && (low || f.hurtT < TS.hit) && MO.time > f.covT && MO.time - f.foesT < 4) { f.covT = MO.time + 1;
          const foes = f.foes.filter((q) => q.e.alive), c = foes.length && cover(f, sx, sz, foes); if (c) { f.cov = c; f.ret = false; f.way = c.way; f.wi = 0; f.repathT = 1; } } }
      const C = f.cov;
      f.repathT -= dt; const dg = Math.hypot(gx - f.x, gz - f.z), stay = !C && !f.ret && t && (Q ? dg < 1.5 : dp < 10);
      if (dg <= stop + 0.6) f.ret = false;
      let tx = f.x, tz = f.z, sp = 0;
      if (F) { if (F.n.on && F.n.no === F.no) F.end = MO.time + 0.35;      // (down for a moment after the bang)
        f.way = null;
        if (!F.went) { F.went = true; const g = away(f, F.n); if (g) F.way = MO.phys.path(f.x, f.z, g.x, g.z); }
        if (F.way && F.wi < F.way.length && F.n.on) { const w = F.way[F.wi]; tx = w.x; tz = w.z; if (Math.hypot(tx - f.x, tz - f.z) < 0.45) F.wi++; sp = 5.6; } }
      else {
        const goal = C || { x: gx, z: gz }, gd = C ? Math.hypot(C.x - f.x, C.z - f.z) : dg;
        if (!stay && gd > (C ? 0.5 : stop + 0.6) && (f.repathT <= 0 || !f.way && !f.noWay)) { f.repathT = 0.7 + Math.random() * 0.4; f.way = MO.phys.path(f.x, f.z, goal.x, goal.z); f.wi = 0; f.noWay = !f.way; }      // (noWay: no way to it: he asks again in a moment, not in every picture)
        if (dp < 1.2) { const ax = dp > 0.05 ? f.x - P.pos.x : cy, az = dp > 0.05 ? f.z - P.pos.z : -sy; tx = f.x + ax; tz = f.z + az; sp = 2; }        // you are standing in him: he steps aside (to your right if he is right where you are)
        else if (!stay && f.way && f.wi < f.way.length && gd > (C ? 0.2 : stop)) { const w = f.way[f.wi]; tx = w.x; tz = w.z; if (Math.hypot(tx - f.x, tz - f.z) < (C && f.wi === f.way.length - 1 ? 0.15 : 0.45)) f.wi++; sp = C ? 5 : Q ? (dg > 9 ? 5.6 : 3.3) : dp > 9 ? 5.6 : P.speed > 4.5 ? 5 : 3.3; }
        else if (C && gd > 0.2 && gd < 1.2) { tx = C.x; tz = C.z; sp = 2; }      // (all the way: the spot is only 0.3 m in from the end of what hides him)
        else f.way = null; }
      let face = sp > 0.1 ? Math.atan2(tx - f.x, tz - f.z) : f.h, pitch = 0;
      if (t) { face = Math.atan2(t.x - f.x, t.z - f.z); pitch = Math.atan2((t.y + 1.2) - (f.y + 1.4), Math.max(1, Math.hypot(t.x - f.x, t.z - f.z))); }
      else if (F) { if (sp < 0.1) face = Math.atan2(f.x - F.n.p.x, f.z - F.n.p.z); }
      else if (sp < 0.1 && dg < 3) face = Q ? Q.face : P.yaw + Math.PI + (f.slot ? -0.5 : 0.5);      // at rest he looks the way you look (or out from his post)
      { const g = MO.flank && MO.flank.steer(f, dt, sp, tx, tz, F ? F.way : f.way, F ? F.wi : f.wi, !!t); if (g) { tx = g.x; tz = g.z; if (sp > 0 && !t) face = g.h; sp = g.sp; } }
      const down = !!(C || F) && sp < 0.1;      // (in cover, or where his run ended)
      const dry = !!MO.drill && MO.drill.tick(f);      // (his clip is empty: he reloads, on one knee when he stands still. drill.js)
      EN.drive(f, dt, tx, tz, t && !C ? sp * 0.6 : sp, face, !!t && !dry, down || dry && sp < 0.1 || (!!t && sp < 0.1 && (Q ? true : dp < 12)) || (hot && sp < 0.1 && f.hp < TS.hp * TS.hurt), pitch);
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
