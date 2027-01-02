/* WWII Frontline: Crossroads: computer soldiers that fill the sides (js/mp.js loads before this; Warzone only).

   The room's host turns them on ("Computer soldiers", on his node as `bt`); a match keeps how many a side in `round.bt`, and each side has
   that many less its players: one leaves when a player comes in and is back when he goes. They count like anybody: score, table, feed.
   ONE PAGE RUNS THEM: the judge's (mp.js: the oldest player in the match with the game in front of him). It thinks for them, says ten times a
   second where they are (`b` on its own node, one row a bot, `bc` its time), and says whom they hit and when one falls. Everybody, that page
   too, draws them from those rows as it draws players (mp.js take: entries in its `bots`, kept apart from the players), so they move, fire and fall by the same
   code. When the judge goes, the next one takes them on from the last rows it had.
   A bot is a fair match for a new player: it sees what a man there could see, in front of it, takes a moment before it fires, and misses more
   with distance and at someone moving or low. How hard each side fights, and why a player's own bots are the weaker ones: `level` and `mate` below. The numbers are in MO.TUNE.bots. Its name begins with "Bot": nobody should take it for a person. */
(function () {
  'use strict';
  const MO = window.MO, MP = MO && MO.mp; if (!MP || !MP.forBots) return;
  const X = MP.forBots, Net = MP.net, clamp = MO.clamp, r2 = (v) => Math.round(v * 100) / 100, R = Math.random;
  const TB = (MO.TUNE = MO.TUNE || {}).bots = {
    send: 100,                      // milliseconds between their rows
    walk: 3.2, run: 4.6,            // metres a second: with someone in sight or near, and otherwise
    see: 70, night: 30, near: 9,    // how far they see in front of them by day and in the dark (the hamlet: they saw as far there as by day, and shot people who couldn't see them), and how near they notice you behind them
    react: [0.55, 1.0],             // seconds from seeing somebody to the first round
    turn: 5.5,                      // how fast they come round to an aim (radians a second, at most)
    smg: { d: 22, gap: 0.13, burst: [3, 6], rest: [0.45, 1.0], hit: 0.62, fall: 42 },      // damage; seconds between rounds, rounds in a burst, between bursts; the chance to hit up close, and the distance at which it is about a third of that
    rifle: { d: 52, gap: 0.9, burst: [1, 2], rest: [0.8, 1.5], hit: 0.7, fall: 80 },
    /* WHILE ALL THE PEOPLE ARE ON ONE SIDE (with people on both, every bot fights as the numbers above say). `level`: easy, regular, hard (round.lv),
       how the other side fights. `mate`: the people's own bots, the same on every level: they move, shoot and fall like the rest but hit much less, so a
       match is won or lost by the people in it. `worth`: what such a bot counts for beside a person; the other side's aim comes down by as much as
       the people's side is short of people (lvOf), so four friends meet the full level and one with three bots beside him has as fair a fight. Close up (from `close[1]` metres,
       wholly at `close[0]`) that is given back against a person, not against his bots: a man a few steps away is always dangerous. */
    level: [{ hit: 0.55, duel: 0.94, hold: 1.05, react: 1.5, slow: 0.3, gaze: [6, 11, 1.2, 2.0], alone: true }, { hit: 0.6, duel: 0.95, hold: 0.97, react: 1.4, duck: [1.7, 2.3] }, { hit: 0.63, duel: 1.28, hold: 1.03, react: 1.3, pairs: true, back: 25, duck: [1.3, 1.9], cover: { hp: 55, r: 11, t: [4, 7.5] } }],
    /* what they DO on a level, so that it shows in Strongpoints and one against one too (aim alone didn't carry it). Easy: `slow` more seconds before the
       first round at somebody; every gaze[0..1] seconds of walking they stop and look round for gaze[2..3], unless they are on their way to take a strongpoint; `alone`, never two of them go for
       the same strongpoint while they hold one. Hard: `pairs`, they go for a place in twos; `back`, for this many seconds they come back for one they lost;
       `cover`, hurt below hp they get behind something within r metres for t seconds, and come out again. `duel`: their aim one against one, times this (nobody else is
       there to make the difference, so the levels lie further apart; two against two half of it); `hold`: the same for Strongpoints. `dark`: the same in
       Team Deathmatch at the hamlet on every level: the fights there are further apart, where the player hits less than they do.
       `duck`: the seconds before he runs from a grenade of the other side's (not set: he never does); how near he has to be, TB.nade below.
       `few`: small teams. Two and three a side with bots beside you, where the other side's aim came down too little (one man short is a bigger share of a small team),
       and one against one: times this, in Team Deathmatch and in Strongpoints. `crowd`: with `n` of his side on a person already, and nearer than he is, a man looks at that person as if
       `look` times as far off, so he takes somebody else in sight, and rests `rest` times as long between bursts if there is nobody; not from within `near` metres. */
    mate: { hit: 0.225, react: 1.6 }, worth: 0.195, few: { 1: [1, 0.65], 2: [0.82, 0.8], 3: [0.9, 0.93] }, crowd: { n: 2, near: 9, look: 1.8, rest: 2.5 }, dark: 0.93, close: [5, 12], away: 25, lonely: 30,
    nade: { see: 6.5, hear: 5, in: 6, out: 7 },      // metres from a live grenade: he sees it, hears it bounce, runs from it (`in`: as far as it hurts), and once running, clear only from `out`
    far: [35, 8],                   // from this many metres their aim falls off faster (to about a third every so many metres more), and they come closer instead of shooting it out
    regen: [6, 14]                  // seconds unhurt before health comes back, and how much a second
  };
  // (measured, someone standing still in the open: down in 3.5 s at 6 m, 6 s at 30 m, 10 s at 50 m with the Thompson; 4.5 to 6.5 s with the rifle)
  const NAMES = ['Reed', 'Walsh', 'Novak', 'Hayes', 'Doyle', 'Brandt', 'Quinn', 'Marsh'];      // 0 to 3 are side 0's, 4 to 7 side 1's
  const B = MP.bots = { list: [], on: () => { const r = X.round(); return !!(r && r.bt); }, name: (i) => 'Bot ' + NAMES[i] };
  const range = (a) => a[0] + R() * (a[1] - a[0]), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  let mans = [0, 0]; const EVEN = { hit: 1, react: 1 }, hard = { hit: 1, react: 1 };      // mans: the players on each side
  /* somebody who neither moves nor looks round for TB.away seconds is not playing. While nobody on the people's side is, the others are not made weaker for
     facing few people: a match nobody plays is lost, on every level */
  const act = new Map(); let play = [true, true];
  function awake(L) { play = [false, false]; for (const m of L) { if (m.bot) continue; const a = act.get(m.uid), d = a ? Math.hypot(m.x - a.x, m.z - a.z) : 0, h = m.h || 0; if (!a || a.r !== roundId) act.set(m.uid, { r: roundId, x: m.x, z: m.z, h: h, t: MO.time });
    else if (d > 0.7 || Math.abs(wrap(h - a.h)) > 0.05) { if (d < 8) a.t = MO.time; a.x = m.x; a.z = m.z; a.h = h; } if (MO.time - act.get(m.uid).t < TB.away) play[m.tm] = true; } }
  const lvOf = (b) => { const r = X.round(), n = mans[1 - b.tm]; if (!r || !mans[0] === !mans[1]) return EVEN; if (mans[b.tm]) return TB.mate;
    const L = TB.level[r.lv] || TB.level[1], S = Math.max(1, r.bt); hard.hit = L.hit * (play[1 - b.tm] ? (Math.min(n, S) + Math.max(0, S - n) * TB.worth) / S : 1); const D0 = S > 2 ? 1 : 1 + (L.duel - 1) / S, D = D0 * (MP.hold && MP.hold.on() ? L.hold : S > 2 && X.map === 'hamlet' ? TB.dark : 1); hard.hit *= D; if (play[1 - b.tm] && TB.few[S]) hard.hit *= 1 - (1 - TB.few[S][MP.hold && MP.hold.on() ? 1 : 0]) * (S > 1 ? Math.max(0, S - n) / (S - 1) : 1); hard.full = L.hit * D; hard.react = L.react; return hard; };
  B.ways = (b) => { const r = X.round(); return r && b.tm >= 0 && !mans[b.tm] && mans[1 - b.tm] ? TB.level[r.lv] || TB.level[1] : TB.level[1]; };      // (the other side's bots only; the people's own do as on Regular)
  let sentAt = 0, mineT = -1e9, roundId = '';

  /* everybody a bot could fight, where he is now: the players from the room, you, and the other bots */
  function men() {
    const L = [], P = MO.player; if (MP.state === 'match') L.push({ uid: Net.uid, tm: MP.me.tm, x: P.pos.x, y: P.pos.y, z: P.pos.z, h: P.yaw, up: P.alive && !X.safe(), low: P.crouchK > 0.5 || P.proneK > 0.5, sp: Math.hypot(P.vel.x, P.vel.z) });
    for (const [uid, o] of Net.others) { if (!X.inMatch(o) || !Net.live(o)) continue; const s = o.snaps[o.snaps.length - 1], q = o.snaps[o.snaps.length - 2]; if (!s) continue;
      L.push({ uid: uid, tm: o.tm, x: s.x, y: s.y, z: s.z, h: s.h, up: !!(o.f & 16), low: !!(o.f & 3), sp: q && s.t > q.t ? Math.hypot(s.x - q.x, s.z - q.z) / (s.t - q.t) * 1000 : 0 }); }
    for (const b of B.list) L.push({ uid: b.uid, tm: b.tm, x: b.x, y: b.y, z: b.z, up: b.up && b.safeT <= 0, low: b.low, sp: b.sp, bot: b });
    return L;
  }
  const make = (i, tm) => ({ i: i, uid: 'b' + i, tm: tm, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, up: false, low: false, sp: 0, gun: i % 4 === 1 ? 1 : 0, sn: 0, ex: 0, ey: 0, ez: 0, life: 0, k: 0, d: 0,
    nades: [], to: '', backT: R() * 1.5, safeT: 0, hurtT: 9, foe: '', seeT: 0, wait: 0, shots: 0, fireT: 0, lookT: R() * 0.4, path: null, pathT: 0, side: 1, sideT: 0, goal: -1, hideT: 0, hid: 0, gazeT: 3 + R() * 5, stuck: 0, seenX: 0, seenZ: 0, seenT: -99, aimT: 0 });

  /* who should be here: each side's bots, by their number. A judge who has just taken over begins from what the room last said of them. */
  function roster() {
    const r = X.round(), n = [0, 0]; n[MP.me.tm]++; for (const o of Net.others.values()) if (X.inMatch(o) && Net.here(o)) n[o.tm]++;
    for (let t = 0; t < 2; t++) for (let j = 0; j < 4; j++) { const i = t * 4 + j, want = j < r.bt - n[t], at = B.list.findIndex((b) => b.i === i);
      if (!want) { if (at >= 0) B.list.splice(at, 1); continue; } if (at >= 0) continue;
      const b = make(i, t), o = X.bots.get(b.uid), s = o && o.snaps[o.snaps.length - 1];
      if (s) { b.x = s.x; b.y = s.y; b.z = s.z; b.yaw = s.h; b.up = !!(o.f & 16); b.hp = o.hp || 100; b.life = o.life; b.sn = Math.max(0, o.sn); b.k = o.k; b.d = o.d; b.backT = b.up ? 0 : 3; } B.list.push(b); }
  }
  function comeIn(b, L) { const p = X.spawnAt(b.tm, L.filter((m) => m.up && m.tm !== b.tm)); b.x = p.x; b.z = p.z; b.y = 0; b.yaw = p.yaw; b.pitch = 0; b.hp = 100; b.up = true; b.life++; b.safeT = X.TV.protect; b.path = null; b.pathT = 0; b.foe = ''; b.seenT = -99; b.hurtT = 9; b.goal = -1; b.hideT = 0; b.hid = 0; b.nades.length = 0; b.to = ''; }
  const eye = (b) => b.y + (b.low ? 1.1 : 1.6);
  const clear = (b, m) => MO.phys.los(b.x, eye(b), b.z, m.x, m.y + (m.low ? 0.7 : 1.25), m.z);
  /* he would be one too many on a person: TB.crowd.n of his side are on him already and nearer (all the people on one side, and somebody there playing; not from a few steps away) */
  const crowd = B.crowd = (b, m, d) => { if (m.bot || mans[b.tm] || !play[1 - b.tm] || d < TB.crowd.near) return false; let n = 0; for (const q of B.list) if (q !== b && q.up && q.tm === b.tm && q.foe === m.uid && Math.hypot(q.x - m.x, q.z - m.z) < d) n++; return n >= TB.crowd.n; };
  /* the one it goes for: the nearest it can see in front of it, or right behind it; it keeps the one it has unless another is much nearer */
  function look(b, L) {
    let best = null, bd = 1e9; for (const m of L) { if (!m.up || m.tm === b.tm) continue; const dx = m.x - b.x, dz = m.z - b.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(-dx, -dz) - b.yaw));
      if (d > (X.map === 'hamlet' ? TB.night : TB.see) || (off > 1.25 && d > (m.sp > 4 ? TB.near * 1.6 : TB.near) && b.hurtT > 1.5)) continue; const w = (m.uid === b.foe ? d * 0.65 : d) * (crowd(b, m, d) ? TB.crowd.look : 1); if (w >= bd || !clear(b, m)) continue; best = m; bd = w; }
    if (best) { if (b.foe !== best.uid) { b.foe = best.uid; b.wait = range(TB.react) * lvOf(b).react + (B.ways(b).slow || 0); b.shots = 0; b.fireT = 0; } b.seenX = best.x; b.seenZ = best.z; b.seenT = MO.time; } else b.foe = '';
    return best;
  }
  /* where to go when nobody is in sight: where he last saw one, or towards the nearest of the others (not straight to him: a little to one side) */
  /* A PLAYER NOBODY HAS MET for TB.lonely seconds (no bot of the other side has had him in sight): the two of them nearest to him and not in a fight go and look for him,
     so a quiet corner does not stay quiet for ever. (In Strongpoints one goes: the others have places to hold.) */
  const met = new Map(); const lone = (b, L) => { if (!mans[1 - b.tm]) return null; for (const m of L) { if (m.bot || m.tm === b.tm || !m.up || MO.time - (met.has(m.uid) ? met.get(m.uid) : MO.time) < TB.lonely) continue;
    const d = Math.hypot(m.x - b.x, m.z - b.z); let nearer = 0; for (const q of B.list) if (q !== b && q.up && !q.foe && q.tm === b.tm && Math.hypot(m.x - q.x, m.z - q.z) < d) nearer++; if (nearer < (MP.hold && MP.hold.on() ? 1 : 2)) return m; } return null; };
  function meet(L) { for (const m of L) if (!m.bot && (!m.up || !met.has(m.uid) || met.get(m.uid) > MO.time || B.list.some((b) => b.foe === m.uid))) met.set(m.uid, MO.time); }
  let searched = false; function plan(b, L) {
    if (searched) return; searched = true; let x, z; const H = MP.hold && MP.hold.on() ? MP.hold : null, al = lone(b, L), g = H && !al && (MO.time - b.seenT > 6 || H.empty() || R() < 0.65) ? H.goal(b, B.list) : null; if (!g) b.goal = -1; if (g) { x = g.x; z = g.z; } else if (al) { x = al.x + (R() - 0.5) * 8; z = al.z + (R() - 0.5) * 8; } else if (MO.time - b.seenT < 6) { x = b.seenX; z = b.seenZ; b.seenT = -99; } else { let m = null, bd = 1e9; for (const q of L) if (q.up && q.tm !== b.tm) { const d = Math.hypot(q.x - b.x, q.z - b.z) * (0.8 + R() * 0.5); if (d < bd) { bd = d; m = q; } }
      const e = m || { x: 0, z: 0 }, w = Math.min(16, bd * 0.35 || 16); x = e.x + (R() - 0.5) * 2 * w; z = e.z + (R() - 0.5) * 2 * w; }
    b.path = MO.phys.path(b.x, b.z, clamp(x, -70, 70), clamp(z, -74, 74)) || null; b.pathT = g ? 3 + R() * 3 : 5 + R() * 3; b.stuck = 0;
  }
  /* hurt, on a level that uses cover: the nearest spot he can walk to that the man shooting at him can't see */
  function hide(b, m, C) {
    let best = null, bd = 1e9; for (let i = 0; i < 24; i++) { const a = i * 0.785 + (i >> 3) * 0.4, r = C.r * (1 + (i >> 3)) / 3, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, d = r + Math.max(0, 8 - Math.hypot(x - m.x, z - m.z)) * 2;
      if (d < bd && MO.phys.walkable(x, z) && !MO.phys.los(x, 1.5, z, m.x, m.y + 1.5, m.z)) { bd = d; best = { x: x, z: z }; } }
    if (!best) return false; const p = MO.phys.path(b.x, b.z, best.x, best.z); if (!p || !p.length || p.length > 14) return false; b.path = p; b.pathT = 9; b.hideT = range(C.t); b.hid = b.life; b.seenX = m.x; b.seenZ = m.z; b.foe = ''; b.low = false; return true;
  }
  /* A LIVE GRENADE of the other side's (Regular and Hard; on Easy nobody moves). He knows of one he has seen near him, in front, or heard bounce close by, never how long it has
     left. Once he knows, and has taken it in (`duck`), he runs from it until it goes off or he is clear, and does not shoot. Returns the ones he is running from, or null. */
  let live = false;      // is any grenade in the air or on the ground: with none, nothing below runs
  function duck(b, m, dt) {
    const N = TB.nade, wait = B.ways(b).duck, K = b.nades; for (let i = K.length - 1; i >= 0; i--) if (!K[i].n.on || K[i].n.no !== K[i].no) K.splice(i, 1);      // (they are used again: `no` says which throw it was)
    if (wait) for (const n of MO.actions.nades) { if (!n.on || K.some((k) => k.n === n) || X.teamOf(n.by || Net.uid) === b.tm) continue; const dx = n.p.x - b.x, dz = n.p.z - b.z, d = Math.hypot(dx, dz);
      if (!(n.bounces && d < N.hear) && !(d < N.see && Math.abs(wrap(Math.atan2(-dx, -dz) - b.yaw)) <= 1.25 && MO.phys.los(b.x, eye(b), b.z, n.p.x, n.p.y + 0.1, n.p.z))) continue;
      K.push({ n: n, no: n.no, t: range(wait), x: 1e9, z: 1e9 }); }      // (t: until he has taken this one in)
    const bare = (k) => { const p = k.n.p; return MO.phys.los(p.x, p.y + 0.3, p.z, b.x, b.y + 0.9, b.z); }, known = K.filter((k) => (k.t -= dt) <= 0), near = known.filter((k) => Math.hypot(k.n.p.x - b.x, k.n.p.z - b.z) < (b.to ? N.out : N.in) && (b.to || bare(k)));
    if (!near.length) { if (b.to) { b.to = ''; b.path = null; b.pathT = 0; } return null; }
    const there = b.to === 'spot' && (b.hideT > 0 || !(b.path && b.path.length)); if (there && !near.some(bare)) return m || b.hideT > 0 ? null : near;      // behind a wall from it: he waits there for the bang, fights, or takes cover from a man, but does not walk back out to it
    if (!b.to || there || known.some((k) => k.x === 1e9 || k.n.bounces && Math.hypot(k.n.p.x - k.x, k.n.p.z - k.z) > 1.5)) spot(b, known);      // (again for another one, or if it has rolled on)
    return near;
  }
  /* where to run: of 16 spots 5 to 8 m off with a short way there, the one furthest from every grenade he knows of (a wall between counts as further) and not past one */
  function spot(b, K) {
    const P = MO.phys, L = []; for (const k of K) { k.x = k.n.p.x; k.z = k.n.p.z; }
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 4 + (i >> 3) * 0.4, r = i < 8 ? 5.5 : 8, cx = Math.cos(a), cz = Math.sin(a), x = b.x + cx * r, z = b.z + cz * r; if (!P.walkable(x, z)) continue; let v = 1e9;
      for (const k of K) { const p = k.n.p, dx = p.x - b.x, dz = p.z - b.z, past = (cx * dx + cz * dz) / (Math.hypot(dx, dz) || 1) > 0.5; v = Math.min(v, Math.hypot(x - p.x, z - p.z) + (P.los(p.x, p.y + 0.3, p.z, x, b.y + 0.9, z) ? 0 : 6) - (past ? 4 : 0)); }
      if (v >= TB.nade.in) L.push({ x: x, z: z, v: v }); }
    L.sort((p, q) => q.v - p.v);
    for (let i = 0; i < L.length && i < 4; i++) { const way = P.path(b.x, b.z, L[i].x, L[i].z); let l = 0, x = b.x, z = b.z; for (const q of way || []) { l += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; } if (l > 0 && l < 11) { b.path = way; b.to = 'spot'; return; } }
    b.path = null; b.to = 'off';      // (no good spot: straight away from it)
  }
  function flee(b, near, dt) {
    b.foe = ''; b.hideT = 0; b.low = false; b.pitch = 0; const p = b.path && b.path[0]; let dx = 0, dz = 0;
    if (p) { dx = p.x - b.x; dz = p.z - b.z; } else if (b.to === 'spot') { b.low = true; return; } else for (const k of near) { const x = b.x - k.n.p.x, z = b.z - k.n.p.z, q = x * x + z * z || 1; dx += x / q; dz += z / q; }
    const d = Math.hypot(dx, dz); if (p && d < 0.5) { b.path.shift(); return; }
    turn(b, Math.atan2(-dx, -dz), dt, 1.5); if (!step(b, dx, dz, p ? Math.min(TB.run, d / dt) : TB.run, dt)) step(b, -dz, dx, TB.run, dt);
  }
  function step(b, dx, dz, v, dt) {      // one step, along a wall if it must
    const l = Math.hypot(dx, dz); if (l < 1e-4) return false; const W = MO.phys.walkable, m = v * dt / l, x = b.x + dx * m, z = b.z + dz * m;
    if (W(x, z) || !W(b.x, b.z)) { b.x = x; b.z = z; } else if (W(x, b.z)) b.x = x; else if (W(b.x, z)) b.z = z; else return false; return true;
  }
  function turn(b, yaw, dt, k) { const a = wrap(yaw - b.yaw), m = TB.turn * (k || 1) * dt; b.yaw = wrap(b.yaw + clamp(a, -m, m)); return Math.abs(a); }
  const sure = B.shot = (b, d, m) => { const G = b.gun ? TB.rifle : TB.smg, q = lvOf(b), up = m && !m.bot && q.full > q.hit ? clamp((TB.close[1] - d) / (TB.close[1] - TB.close[0]), 0, 1) : 0; return Math.min(0.95, G.hit * (q.hit + (up ? (q.full - q.hit) * up : 0))) * Math.exp(-d / G.fall) * (d > TB.far[0] ? Math.exp(-(d - TB.far[0]) / TB.far[1]) : 1); };      // his chance to hit a man standing still
  function shoot(b, m, d) {
    const G = b.gun ? TB.rifle : TB.smg; let p = sure(b, d, m); if (m.sp > 3) p *= 0.65; if (m.low) p *= 0.75; if (b.sp > 1.5) p *= 0.7;
    const hit = R() < p, y0 = eye(b) - 0.15, ty = m.y + (m.low ? 0.7 : 1.2), w = hit ? 0.12 : 0.35 + d * 0.022; let x = m.x + (R() - 0.5) * 2 * w, y = ty + (R() - 0.35) * 2 * w, z = m.z + (R() - 0.5) * 2 * w;
    if (!hit) { const k = 1 + 14 / Math.max(3, d); x = b.x + (x - b.x) * k; y = y0 + (y - y0) * k; z = b.z + (z - b.z) * k; if (Math.hypot(x - m.x, z - m.z) < 0.4) x += 0.6; }
    const l = Math.hypot(x - b.x, y - y0, z - b.z) || 1, H = {}; if (!hit && MO.phys.ray(b.x, y0, b.z, (x - b.x) / l, (y - y0) / l, (z - b.z) / l, l, H, true)) { x = H.x; y = H.y; z = H.z; }
    b.sn = (b.sn + 1) & 0xffff; b.ex = x; b.ey = y; b.ez = z; b.fresh = true;
    if (hit) X.hit(b, m, Math.round(G.d * (0.8 + R() * 0.4)));
  }
  function think(b, L, dt) {
    if (!b.up) { b.sp = 0; if ((b.backT -= dt) <= 0) comeIn(b, L); return; }
    b.safeT = Math.max(0, b.safeT - dt); b.hurtT += dt; if (b.hurtT > TB.regen[0]) b.hp = Math.min(100, b.hp + TB.regen[1] * dt); b.fireT -= dt; b.wait -= dt; b.pathT -= dt; b.sideT -= dt;
    const x0 = b.x, z0 = b.z; let m = b.foe ? L.find((q) => q.uid === b.foe && q.up) : null; if ((b.lookT -= dt) <= 0) { b.lookT = 0.25 + R() * 0.15; m = look(b, L); } else if (!m) b.foe = '';
    const Y = B.ways(b), run = live || b.nades.length ? duck(b, m, dt) : null; if (run) { m = null; b.foe = ''; b.hideT = 0; } if (m && Y.cover && b.hid !== b.life && b.hp < Y.cover.hp && b.hurtT < 1) hide(b, m, Y.cover);
    if (b.hideT > 0) { b.hideT -= dt; if (m && Math.hypot(m.x - b.x, m.z - b.z) < 7 || b.hideT <= 0 || m && !(b.path && b.path.length) && clear(b, m)) { b.hideT = 0; b.path = null; b.seenT = MO.time; } else { m = null; b.foe = ''; } }
    if (run) flee(b, run, dt);
    else if (m) { const dx = m.x - b.x, dz = m.z - b.z, d = Math.hypot(dx, dz) || 1, off = turn(b, Math.atan2(-dx, -dz), dt), G = b.gun ? TB.rifle : TB.smg; b.pitch = clamp(Math.atan2(m.y + 1.2 - eye(b), d), -1, 1);
      b.low = d > 24 && d < TB.far[0] && (b.i & 1) === 1 && b.hurtT > 1; if (b.sideT <= 0) { b.side = R() < 0.4 ? 0 : R() < 0.5 ? -1 : 1; b.sideT = 0.7 + R() * 1.1; }      // it fights on the move: to one side, closer with the Thompson when far
      const f = !b.gun && d > 22 || d > TB.far[0] ? 0.7 : d < 6 ? -0.6 : 0; const E = d > 16 && MP.hold && MP.hold.on() ? MP.hold.pull(b) : null; if (E) { b.low = false; if (!step(b, E.x + E.z * b.side * E.side, E.z - E.x * b.side * E.side, TB.walk * 0.85, dt)) b.side = b.side ? -b.side : 1; }      // (bound for a place that stands empty: he goes on towards it as he shoots)
      else if (!b.low && (b.side || f)) { if (!step(b, dx / d * f - dz / d * b.side * 0.8, dz / d * f + dx / d * b.side * 0.8, TB.walk * 0.7, dt)) b.side = -b.side; }
      if (b.wait <= 0 && off < 0.16) { if (b.shots <= 0) b.shots = Math.round(range(G.burst)); if (b.fireT <= 0) { if (clear(b, m)) shoot(b, m, d); b.fireT = G.gap; if (--b.shots <= 0) b.wait = range(G.rest) * (crowd(b, m, d) ? TB.crowd.rest : 1); } } if (b.fresh) b.safeT = 0; b.path = null; b.pathT = 0; }
    else if (b.hideT > 0 && !(b.path && b.path.length)) { b.low = true; turn(b, Math.atan2(-(b.seenX - b.x), -(b.seenZ - b.z)), dt, 0.6); }
    else if (Y.gaze && !(b.goal >= 0 && MP.hold.pts[b.goal].o !== b.tm) && (b.gazeT -= dt) <= 0 && b.hurtT > 2) { if (b.gazeT < -range([Y.gaze[2], Y.gaze[3]])) b.gazeT = range([Y.gaze[0], Y.gaze[1]]); turn(b, b.yaw + (b.i & 1 ? 0.6 : -0.6), dt, 0.25); }
    else { b.low = false; b.pitch *= 1 - Math.min(1, dt * 4); if (!b.path || !b.path.length || b.pathT <= 0) plan(b, L);
      if (b.path && b.path.length) { const p = b.path[0], dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < 0.5) b.path.shift(); else { const off = turn(b, Math.atan2(-dx, -dz), dt, 1.2), v = L.some((q) => q.up && q.tm !== b.tm && Math.hypot(q.x - b.x, q.z - b.z) < 20) ? TB.walk : TB.run; if (off < 1.2) step(b, dx, dz, Math.min(v, d / dt), dt); } }
      else turn(b, b.yaw + 0.5, dt, 0.2); }
    for (const q of B.list) if (q !== b && q.up) { const dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz); if (d < 0.9) step(b, dx + (R() - 0.5) * 0.01, dz + (R() - 0.5) * 0.01, 1.2, dt); }      // not in each other's boots
    b.y = Math.max(0, MO.phys.floor(b.x, b.y + 0.4, b.z, 0.25) || 0); if (b.y > 1) b.y = 0;
    b.sp = Math.hypot(b.x - x0, b.z - z0) / Math.max(dt, 1e-3); if (!m && b.path && b.path.length) { b.stuck = b.sp < 0.4 ? b.stuck + dt : 0; if (b.stuck > 1.2) { b.path = null; b.stuck = 0; } }
  }
  /* it is hurt (a player's round, a butt, a grenade, another bot's round); `by` the one who did it */
  B.hurt = (uid, dmg, by, how) => {
    const b = B.list.find((q) => q.uid === uid); if (!b || !b.up || b.safeT > 0 || !(dmg > 0)) return false; b.hp -= dmg; b.hurtT = 0;
    const m = men().find((q) => q.uid === by); if (m && !b.foe) { b.seenX = m.x; b.seenZ = m.z; b.seenT = MO.time; b.path = null; b.lookT = Math.min(b.lookT, 0.1); }
    if (b.hp > 0) return false; b.hp = 0; b.up = false; b.sp = 0; b.d++; b.backT = X.TV.respawn; b.path = null; b.foe = ''; publish(true); X.down(b, by, how); return true;
  };
  /* his row on this page's score table too, at once: the kill that wins the match is the last thing that happens in it, and no rows go out after that */
  B.scored = (uid) => { const b = B.list.find((q) => q.uid === uid); if (!b) return; b.k++; const o = X.bots.get(uid); if (o) o.k = b.k; };
  /* a grenade went off: it hurts the bots of the other side from its thrower, as hard as it does a player */
  B.boom = (by, x, y, z) => { if (!B.list.length || !Net.judge()) return; const t = X.teamOf(by); for (const b of B.list.slice()) { if (!b.up || b.tm === t) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < 6 && MO.phys.los(x, y + 0.3, z, b.x, b.y + 0.9, b.z)) B.hurt(b.uid, 95 * (1 - d / 6) * X.TV.blast, by, 'grenade'); } };
  /* the rows: number, side, kills, deaths, then what a player's own `s` holds */
  const row = (b) => [b.i, b.tm, b.k, b.d, r2(b.x), r2(b.y), r2(b.z), r2(b.yaw), r2(b.pitch), (b.low ? 1 : 0) | (b.foe ? 4 : 0) | (!b.foe && b.sp > 4 ? 8 : 0) | (b.up ? 16 : 0), Math.round(b.hp), b.gun, b.sn, r2(b.ex), r2(b.ey), r2(b.ez), b.life];
  function publish(force) { const now = performance.now(); if (!force && (Net.off || now - sentAt < TB.send)) return; sentAt = now; const L = B.list.map(row), t = Math.round(Net.now()); for (const b of B.list) b.fresh = false; Net.upd({ b: L.length ? L : null, bc: t }); X.take(L, t); }
  B.update = (dt) => {      // (B.hold: the tests stop their thinking with it)
    const r = X.round(); if (!B.on() || r.st !== 'play') { if (B.list.length) B.clear(); return; } if (r.id !== roundId) { B.list = []; roundId = r.id; }
    if (!Net.judge()) { if (B.list.length) { B.list = []; Net.upd({ b: null, bc: null }); } mineT = -1e9; return; } const now = performance.now(); if (now - mineT > 1000) { mineT = now; roster(); }
    dt = Math.min(dt, 0.3); searched = false; const L = men(); mans = [0, 0]; for (const m of L) if (!m.bot) mans[m.tm]++; awake(L); meet(L); live = MO.actions.nades.some((q) => q.on); const n = Math.max(1, Math.ceil(dt / 0.05)); if (!B.hold) for (const b of B.list) for (let i = 0; i < n; i++) think(b, L, dt / n); publish(false);
  };
  B.clear = () => { const had = B.list.length; B.list = []; roundId = ''; mineT = -1e9; if (had) Net.upd({ b: null, bc: null }); };
})();
