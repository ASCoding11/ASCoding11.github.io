/* WWII: Frontline: how they come for you when you are out of their sight (25 December 2026; test: tests/flank.js). Until then every man ran to where he
   had last seen you, so five of them came round the same corner in single file within a second or two. Campaign only: Warzone does not load this
   file, and enemy.js works without it (they all run in, as before).
   Those within reach of the place share the work out, one role each until he sees you again:
     in      comes straight for it: one at a time
     round   goes the long way and comes at it from another side, if there is one: one of them, two in a big fight
     watch   stays where he is, or a few steps off where he can see the place, kneels and keeps his weapon on it. Every few seconds the next of
             them goes in, so it is never a siege.
   Men further off run up as they always did. An officer watches as long as there are others to send. Men sent for you by the mission and men on a stair are left alone.
   When none of them finds you they look for you round about for a while (FL.look), and then go back to their posts.
   And you can hear them come: MO.tread, at the foot of this file. */
(function () {
  'use strict';
  const MO = window.MO, FL = MO.flank = {};
  const N = FL.N = {
    lost: 0.9, reach: 28,              // seconds without a sight of you before he takes a role; how near the place he has to be (metres)
    turn: [3.2, 1.8],                  // seconds between one man going in and the next: at least, plus up to
    round: 5,                          // with this many men after you, two go round instead of one
    side: 1.2, off: [7, 13], detour: [1.8, 16], wide: 8,      // the way round: how far round the place from where the short way comes in it must come out (radians), how far from it (metres); no longer than this many times the straight way, plus this many metres; wide: how many metres further he will go to come out a radian further round
    back: 7,                           // nobody watches from nearer than this
    late: 8, over: 20,                           // seconds after which a man who went in no longer keeps the next one waiting; nor an officer, who goes last
    react: [0.45, 0.35]                // you step out in front of one who has his weapon on the place: seconds before his first shot, at least, plus up to (and that shot is as poor as any first one)
  };
  let next = 0, tried = 0, picked = 0; const looked = [];
  FL.reset = () => { next = tried = picked = 0; looked.length = 0; };
  const ready = (s) => s.alive && s.state === 'combat' && !s.hold && s.perch === undefined && !s.climb && s.downT < 0 && !s.runTo && !(s.onto > MO.time) && !((s.rushT || 0) > MO.time) && !(s.focus && s.focus.live);
  const count = (role) => { let n = 0; for (const s of MO.enemies.list) if (s.role === role && ready(s) && !(role === 'in' && MO.time - s.inAt > N.late)) n++; return n; };
  /* an officer sends the others in and stays back, as long as there are others (not one who went in long ago and got nowhere) */
  const goes = (s) => s.job !== 'officer' || !MO.enemies.list.some((q) => q !== s && ready(q) && q.job !== 'officer' && !(q.role === 'in' && MO.time - q.inAt > N.over));
  const enter = (s) => { s.role = 'in'; s.inAt = MO.time; s.way = null; s.post2 = null; s.path = null; };

  /* a way to the place that comes out on another side of it than the short way does, and never close by it before that; null if there is none worth
     walking. Tried first: places from which he will see you as he gets there. Three searches at most, a few milliseconds. */
  const leg = (p, sx, sz, x, z) => { let l = 0, near = 1e9; for (const q of p) { const dx = q.x - sx, dz = q.z - sz, d2 = dx * dx + dz * dz, t = d2 > 1e-6 ? MO.clamp(((x - sx) * dx + (z - sz) * dz) / d2, 0, 1) : 0; near = Math.min(near, Math.hypot(sx + dx * t - x, sz + dz * t - z)); l += Math.sqrt(d2); sx = q.x; sz = q.z; } return [l, near]; };
  function around(s, x, z) {
    const A = MO.phys.path(s.x, s.z, x, z); if (!A || !A.length) return null; let qx = x, qz = z, left = 5, k = A.length - 2;
    for (; left > 0; k--) { const g = k >= 0 ? A[k] : s, d = Math.hypot(g.x - qx, g.z - qz), f = d > left ? left / d : 1; qx += (g.x - qx) * f; qz += (g.z - qz) * f; left -= d; if (k < 0) break; }      // (5 m short of the place, on the short way)
    const a0 = Math.atan2(qx - x, qz - z), most = leg(A, s.x, s.z, x, z)[0] * N.detour[0] + N.detour[1], C = [];
    for (let n = 0; n < 24; n++) { const a = a0 + (n & 1 ? 1 : -1) * (N.side + Math.random() * (Math.PI - N.side)), r = N.off[0] + Math.random() * (N.off[1] - N.off[0]), gx = x + Math.sin(a) * r, gz = z + Math.cos(a) * r;
      if (MO.phys.walkable(gx, gz)) C.push({ x: gx, z: gz, c: Math.hypot(gx - s.x, gz - s.z) - N.wide * Math.abs(MO.angDiff(a0, a)) + (MO.phys.los(gx, s.y + 1.4, gz, x, s.y + 1.2, z) ? 0 : 40) }); }
    C.sort((a, b) => a.c - b.c); for (let n = 0; n < 3 && n * 2 < C.length; n++) { const g = C[n * 2], p = MO.phys.path(s.x, s.z, g.x, g.z); if (!p || !p.length) continue; const w = leg(p, s.x, s.z, x, z); if (w[0] < most && w[1] > Math.min(5, N.off[0] - 1)) return p; }
    return null;
  }
  /* where to watch from: here, if he can see the place and is not on top of it; else the nearest of a few spots that will do */
  function post(s, x, z) {
    const ok = (px, pz) => { const d = Math.hypot(px - x, pz - z); return d > N.back && d < N.reach && MO.phys.los(px, s.y + 1.1, pz, x, s.y + 1.1, z); };
    const free = (px, pz) => { for (const o of MO.enemies.list) if (o !== s && o.alive && Math.hypot((o.post2 ? o.post2.x : o.x) - px, (o.post2 ? o.post2.z : o.z) - pz) < 1.8) return false; return true; };
    if (ok(s.x, s.z) && free(s.x, s.z)) return { x: s.x, z: s.z }; let best = null, bc = 1e9;
    for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = 1.5 + Math.random() * 7.5, px = s.x + Math.sin(a) * r, pz = s.z + Math.cos(a) * r; if (r >= bc || !MO.phys.walkable(px, pz) || !ok(px, pz) || !free(px, pz)) continue; bc = r; best = { x: px, z: pz }; }
    return best || (Math.hypot(s.x - x, s.z - z) > N.back ? { x: s.x, z: s.z } : null);
  }

  /* he cannot see you and is about to run to s.seen, ld metres off. True: he has something else to do (o.face, o.aim, o.crouch) */
  FL.tick = (s, dt, ld, o) => {
    const t = MO.time, x = s.seen.x, z = s.seen.z;
    const press = MO.missions.current.press; if (press && press()) { if (s.role) FL.drop(s); return false; }      // (press: a place in the mission where nobody hangs back: Rail Yard's truck, which does not leave under fire)
    if (!ready(s) || s.noLosT < N.lost) return false;
    if (s.role && Math.hypot(s.roleX - x, s.roleZ - z) > 6) FL.drop(s);      // (you have been seen somewhere else since)
    if (!s.role) { if (ld > N.reach) return false; s.roleX = x; s.roleZ = z; let n = 0; for (const q of MO.enemies.list) if (ready(q) && !q.los && Math.hypot(q.x - x, q.z - z) < N.reach + 6) n++;
      if (!count('in') && t >= next && goes(s)) { enter(s); next = t + N.turn[0] + Math.random() * N.turn[1]; }
      else if (s.job !== 'officer' && n > 1 && t > tried && count('round') < (n >= N.round ? 2 : 1)) { tried = t + 0.5; s.way = around(s, x, z); s.role = s.way ? 'round' : 'watch'; if (s.way) { s.path = s.way; s.pi = 0; } }
      else s.role = 'watch';
      if (s.role === 'watch') { s.post2 = post(s, x, z); if (!s.post2) enter(s); else s.path = null; } }
    if (s.role === 'in') return false;
    if (s.role === 'round') { if (s.path === s.way && s.pi < s.way.length) { s.repath = 1; return true; }      // (there: from here he comes in like the others)
      enter(s); return false; }
    // --- watching: his turn comes when nobody is on his way in and the last went a while ago
    if (t >= next && !count('in') && goes(s)) { next = t + N.turn[0] + Math.random() * N.turn[1]; enter(s); return false; }
    const w = s.post2; o.face = Math.atan2(x - s.x, z - s.z); o.aim = true;
    if (Math.hypot(w.x - s.x, w.z - s.z) > 0.8 && !s.watchT) { if (!s.path) { s.goTo(w.x, w.z); if (!s.path) s.watchT = 1; } } else { s.watchT = 1; s.path = null; o.crouch = s.kind !== 's'; }
    return true;
  };
  /* saw: because he sees you again */
  FL.drop = (s, saw) => { if (saw && s.role === 'watch') { s.first = true; s.fireT = Math.max(s.fireT, N.react[0] + Math.random() * N.react[1]); } s.role = ''; s.way = null; s.post2 = null; s.watchT = 0; };

  /* you are gone: he came to the place and nobody has seen you for 14 s. Until 25 December 2026 they all stood there for 7 s and went back to their posts.
     Now each goes from one place nearby to the next for some twenty seconds, weapon up, further out as he goes: round the corners he cannot see past first,
     and never where one of them has just been. He knows no more than that: a noise or a glimpse of you takes him there. */
  const W = FL.W = { time: [14, 7], start: [0.8, 2.2], from: 4, to: 15, gap: 4.5, old: 25, pause: [1.4, 1.2], pace: 1.5 };      // seconds he looks, at least, plus up to; seconds before he sets off; how far from the place (metres); how far apart the places are; seconds after which one may be looked at again; seconds he stands at each; how fast he goes (times a walk with his weapon up)
  FL.lost = (s) => { const t = MO.time; s.seek = { x: s.seen.x, z: s.seen.z, t: s.seen.t, end: t + W.time[0] + Math.random() * W.time[1], g: null, wait: W.start[0] + Math.random() * W.start[1], h: s.h, n: 0 }; s.searchT = 1e3; };
  FL.found = (s) => { s.seek = null; s.quick = 1; };      // (or something else has come up)
  function where(s, K) {
    const t = MO.time; picked = t; while (looked.length && t - looked[0].t > W.old) looked.shift(); const C = [], far = W.from + 3 + (W.to - W.from - 3) * Math.min(1, K.n / 4);
    for (let n = 0; n < 16; n++) { const a = Math.random() * 6.283, r = W.from + Math.random() * (far - W.from), x = K.x + Math.sin(a) * r, z = K.z + Math.cos(a) * r, d = Math.hypot(x - s.x, z - s.z);
      if (d < 2.5 || !MO.phys.walkable(x, z) || looked.some((q) => Math.hypot(q.x - x, q.z - z) < W.gap)) continue; C.push({ x: x, z: z, c: d + (MO.phys.los(s.x, s.y + 1.5, s.z, x, s.y + 1, z) ? 9 : 0) }); }
    C.sort((a, b) => a.c - b.c); K.n++;
    const g = C[0], p = g && MO.phys.path(s.x, s.z, g.x, g.z); if (!p || !p.length || leg(p, s.x, s.z, g.x, g.z)[0] > Math.hypot(g.x - s.x, g.z - s.z) * 2 + 8) return null;      // (one search at a time: another place in a moment)
    looked.push({ x: g.x, z: g.z, t: t }); s.path = p; s.pi = 0; return g;
  }
  FL.look = (s, dt, o) => {
    const K = s.seek, t = MO.time; if (t > K.end || s.perch !== undefined || s.downT >= 0) { FL.found(s); s.searchT = 0; return false; }
    if (s.seen.t > K.t) { K.t = s.seen.t; K.end = Math.max(K.end, t + 8); if (!K.g || Math.hypot(K.g.x - s.seen.x, K.g.z - s.seen.z) > 2) { K.x = s.seen.x; K.z = s.seen.z; K.g = { x: K.x, z: K.z }; s.goTo(K.x, K.z); } }
    o.aim = true; if (K.g && s.path && s.pi < s.path.length) { const w = s.path[s.pi]; K.h = Math.atan2(w.x - s.x, w.z - s.z); s.quick = W.pace; o.face = K.h + Math.sin(t * 1.7 + s.ph) * 0.3; return true; }
    if (K.g) { K.g = null; K.wait = K.for = W.pause[0] + Math.random() * W.pause[1]; K.side = Math.random() < 0.5 ? 1 : -1; }      // (there: a look to one side and the other)
    s.quick = 1; s.path = null; K.wait -= dt; o.face = K.h + (K.for ? K.side * Math.sin((1 - K.wait / K.for) * 6.283) * 1.1 : 0);
    if (K.wait <= 0 && t !== picked) { K.g = where(s, K); if (!K.g) K.wait = 0.2; } return true;
  };

  /* the way he walks (yours and theirs): he slows before a sharp corner and looks into it, his course swings round instead of snapping to the next leg, he does not
     run until he faces about the way he is going, and he takes a step to stop. Until 25 December 2026 a man at a run turned on the spot at full speed (ten
     times in every hundred metres) and stopped dead, so the lean that enemy.js gives a man who speeds up, turns or stops never had anything to work on.
     s.md: his course. Returns where to send him, how fast and which way to look, or null: he stands. way, i: his route, and the point he is walking to. */
  const C = FL.C = { from: 0.55, to: 1.7, slow: 0.5, brake: 1.2, rate: 8, look: 0.55, face: 0.35 }, GO = { x: 0, z: 0, sp: 0, h: 0 };      // a corner: from this sharp he slows, by this sharp to that share of his speed, over so many metres; how fast his course turns (radians a second); how much of the next leg he looks to; his speed while he faces the other way
  FL.steer = (s, dt, sp, tx, tz, way, i, aim) => {
    const moving = s.speed > 0.35; if (!(sp > 0)) { if (!moving || s.md === undefined || s.downT >= 0) { s.md = undefined; return null; } GO.x = s.x + Math.sin(s.md); GO.z = s.z + Math.cos(s.md); GO.sp = 0; GO.h = s.md; return GO; }
    const wd = Math.hypot(tx - s.x, tz - s.z), want = Math.atan2(tx - s.x, tz - s.z), near = 1 - MO.sat((wd - 0.45) / C.brake); if (s.md === undefined || !moving) s.md = want;
    let turn = 0; if (way && near > 0) for (let j = i + 1; j < way.length; j++) { const w = way[j]; if (Math.hypot(w.x - tx, w.z - tz) > 0.6) { turn = MO.angDiff(want, Math.atan2(w.x - tx, w.z - tz)); break; } }
    const df = MO.angDiff(s.md, want); let k = 1 - (1 - C.slow) * near * MO.sat((Math.abs(turn) - C.from) / (C.to - C.from)); k = Math.min(k, MO.lerp(C.slow, 1, MO.sat((Math.cos(df) - 0.2) / 0.6)));
    if (!aim) k = Math.min(k, MO.lerp(C.face, 1, MO.sat((Math.cos(MO.angDiff(s.h, want)) + 0.2) / 0.8)));
    s.md += MO.clamp(df, -C.rate * dt * (wd < 0.9 ? 2 : 1), C.rate * dt * (wd < 0.9 ? 2 : 1)); const l = Math.max(1, wd);
    GO.x = s.x + Math.sin(s.md) * l; GO.z = s.z + Math.cos(s.md) * l; GO.sp = sp * (sp > 2 ? k : Math.max(k, 0.8)); GO.h = want + turn * C.look * near; return GO;
  };

  /* a foot of his comes down, at spd metres a second (feet(), enemy.js): theirs you hear to 24 m at a run, 14 at a walk, 7 bent low, a little louder when
     he is outside your view, since two speakers cannot say that something is behind you; the squad's softly, so the two are not mistaken for each other.
     Until 25 December 2026 nobody but you made a step in the campaign. In a crowd those near you go first (left: how many more may sound just now; spare: the share kept back for them). */
  const S = FL.S = { far: [24, 14, 7], vol: [2, 1.1, 0.6], ours: 0.35, behind: 1.35, most: 12, spare: 0.65 }; let left = S.most, at = 0;
  MO.tread = (s, spd) => {
    const A = MO.audio, P = MO.player, st = MO.mission && MO.mission.state; if (!A || st !== 'play') return; const k = s.crouch > 0.5 ? 2 : spd > 2.4 ? 0 : 1, dx = s.x - P.pos.x, dz = s.z - P.pos.z, d = Math.hypot(dx, dz), foe = MO.enemies.list.indexOf(s) >= 0;
    if (d > S.far[k] * (foe ? 1 : 0.5)) return; const t = MO.time; left = Math.min(S.most, left + Math.max(0, t - at) * S.most); at = t; if (left < (d < 9 && foe ? 1 : S.most * S.spare)) return; left--;
    const out = foe && (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) < d * 0.4;
    A.play('step_' + (s.y > 0.1 ? 'wood' : MO.ground.at(s.x, s.z).kind), { x: s.x, y: s.y + 0.1, z: s.z, vol: S.vol[k] * (foe ? (out ? S.behind : 1) : S.ours) });
  };
})();
