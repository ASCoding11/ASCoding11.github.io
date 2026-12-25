/* WWII: Frontline: how they come for you when you are out of their sight (25 December 2026; test: tests/flank.js). Until then every man ran to where he
   had last seen you, so five of them came round the same corner in single file within a second or two. Campaign only: Warzone does not load this
   file, and enemy.js works without it (they all run in, as before).
   Those within reach of the place share the work out, one role each until he sees you again:
     in      comes straight for it: one at a time
     round   goes the long way and comes at it from another side, if there is one: one of them, two in a big fight
     watch   stays where he is, or a few steps off where he can see the place, kneels and keeps his weapon on it. Every few seconds the next of
             them goes in, so it is never a siege.
   Men further off run up as they always did. An officer watches as long as there are others to send. Men sent for you by the mission and men on a stair are left alone.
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
    late: 8,                           // seconds after which a man who went in no longer keeps the next one waiting
    react: [0.45, 0.35]                // you step out in front of one who has his weapon on the place: seconds before his first shot, at least, plus up to (and that shot is as poor as any first one)
  };
  let next = 0, tried = 0;
  FL.reset = () => { next = tried = 0; };
  const ready = (s) => s.alive && s.state === 'combat' && !s.hold && s.perch === undefined && !s.climb && s.downT < 0 && !s.runTo && !(s.onto > MO.time) && !((s.rushT || 0) > MO.time) && !(s.focus && s.focus.live);
  const count = (role) => { let n = 0; for (const s of MO.enemies.list) if (s.role === role && ready(s) && !(role === 'in' && MO.time - s.inAt > N.late)) n++; return n; };
  /* an officer sends the others in and stays back, as long as there are others */
  const goes = (s) => s.job !== 'officer' || !MO.enemies.list.some((q) => q !== s && ready(q) && q.job !== 'officer');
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
