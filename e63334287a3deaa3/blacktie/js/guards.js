/*
 * What goes on in the guards' heads (the second half of RP.AI: ai.js has their bodies, voices and the alert level).
 *
 *  - Senses. Each man looks six or seven times a second. How plainly he can see you (distance, the middle or the edge of his
 *    sight, how much of you shows, light, stance, speed, a raised gun) fills his awareness, g.aware 0..1: at .35 he stops
 *    and turns, at .7 he comes to look, at 1 he has seen you. Leaves and smoke hide you, and for the first seconds of a
 *    mission nobody sees further than 6 m (p.graceT, main.js). What he hears (steps, blows, shots, blasts) is duller through
 *    walls and floors and gives him a place, not where you are now. A comrade on the ground is found, checked and called in.
 *  - What they know. The squad shares one idea of where you are (AI.squad.pos and .t): fresh while any of them sees you,
 *    stale after that. They aim, advance and search by it, so breaking their sight and moving on works.
 *  - The alarm. While nobody knows about you, the man who spots you needs a moment to call it in (g.callT) and does not fire
 *    before he has: stop him in time and nobody ever hears of it. Once he has, he shouts and those near him join in.
 *  - Who does what. A few times a second the squad gives out parts: most fire from cover, one or two go round, one comes at
 *    you when you reload, are hurt or stay hidden, a marksman waits. Only two to four may fire at once (tokens).
 *  - Fair fire. The first rounds of a fight go past you; their aim settles while they can see you and is lost again when they
 *    can't. A hit spoils a man's next shot, and rounds close by keep his head down.
 *  - Bare hands. Come at them without a gun and those near you fight the same way, one at a time, each blow told before it lands.
 *
 * Every number is in AI.TUNE. States: idle, patrol, suspicious (g.sus: wonder, go, look, body), search, combat (g.act: run,
 * hide, out, back, open, push, advance), dead, ko. Movement is per step; looking and deciding are not.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, WP = RP.Weapons, AI = RP.AI, D2R = Math.PI / 180;
  var goTo = AI.goTo, moveBody = AI.moveBody, say = AI.say;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rng(r) { return rnd(r[0], r[1]); }
  function flat(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

  var TN = AI.TUNE = {
    think: 0.15, thinkFar: 0.5,          // s between looks; and for calm men a long way off
    see: { gain: 2.4, pow: 1.8, edge: 0.5, part: 0.6, night: 0.8, hotRange: 1.4, hotFov: 1.5, feel: 2.2, feelSneak: 1, gun: 1.4, wary: 1.5, fade: 0.14, wonder: 0.35, check: 0.7 },
    hear: { join: 27, wall: 0.55, floor: 0.6, step: 0.3, near: 8, err: 4 },
    body: { range: 14, night: 0.7, kneel: 1.9, sure: 16 },   // sure: a man seen going down this near is an alarm at once; further off somebody comes to look
    hunt: { easy: 7, normal: 5, hard: 3.2 },   // how long you can stay out of sight before one comes to look
    call: 1.7, shout: 30, shoutIn: [0.35, 0.8], radio: 90, radioIn: [1, 3.5], lose: 8, wary: 60,
    fire: {
      tokens: { easy: 2, normal: 3, hard: 3 }, close: 8, hold: 3.5, rest: [0.8, 1.5], dmg: 0.5,
      heat: 0.38, miss: 0.3, from: 0.5,   // how fast their aim settles on you once they fire (a second), below which every round goes past, and what part of his best a man starts from
      body: 0.62, still: 1.3, walk: 0.9, jog: 0.62, sprint: 0.4, roll: 0.25, down: 0.3, cover: 0.25, peek: 0.6, near: 4, pace: { easy: 1.25, normal: 1, hard: 0.85 }
    },
    // what each gun is good for: the distance he wants (from, best, to), rounds in a burst, the pause after one (dmg: its own share of the gun's damage, in place of fire.dmg)
    guns: {
      vespa: { d: [7, 13, 20], burst: [4, 6], pause: [0.7, 1.3] }, tern: { d: [9, 17, 28], burst: [3, 5], pause: [0.7, 1.3] }, gale: { d: [11, 20, 34], burst: [3, 4], pause: [0.7, 1.2], dmg: 0.42 },
      breaker: { d: [4, 7, 12], burst: [1, 1], pause: [0.95, 1.4], spread: 4.6 }, twinbore: { d: [4, 7, 11], burst: [1, 2], pause: [1.1, 1.6], spread: 5.5 }, mauler: { d: [13, 20, 32], burst: [8, 14], pause: [1, 1.7], dmg: 0.35 },
      corsa: { d: [6, 12, 20], burst: [2, 3], pause: [0.6, 1.1], gap: 0.24 }, bastion: { d: [6, 13, 24], burst: [1, 2], pause: [0.8, 1.3], gap: 0.6 }, longreach: { dmg: 0.38, d: [15, 45, 90], burst: [1, 1], pause: [3.2, 4.4] }
    },
    // bold: nobody has shot at them for a while: hidden this much of the time, out this much longer, and a burst more
    cover: { far: 24, flank: 30, keep: [9, 17], hide: [1, 2.4], out: [1.7, 2.9], near: 5, apart: 5, bold: { after: 2.5, hide: 0.4, out: 1.5, bursts: 1 } },
    run: 4.4, rush: 5.3, push: 2.9, step: 2.5,
    supp: { near: 1.2, add: 0.35, fall: 0.5, duck: 0.6 },
    nade: { range: [8, 26], camp: 5, wait: [16, 26], flee: 6, see: [0.5, 1.35] },
    hot: { near: 7.5, far: 11, see: [0.3, 0.9] },   // a car on fire: nobody stays within `near` metres of one, they get `far` away
    fist: {
      start: 3.4, end: 6, ring: 2.9, solo: 2.1, rest: { sentry: [0.7, 1.3], enforcer: [0.55, 1], elite: [0.4, 0.8] }, gap: [0.15, 0.45], pace: { easy: 1.35, normal: 1, hard: 0.8 },
      block: { sentry: 0.12, enforcer: 0.24, elite: 0.28, marksman: 0 }, wise: 0.18,   // (and so much more for each blow he has just taken)
      // wind: how long he draws it back first (s), which is the warning, and then for a blow that follows another; sp: the clip's
      // own pace; at: how near he steps for it; reach: how far off it still lands. Past `sure` of the way a light blow of yours
      // no longer stops his
      warn: { easy: 1.35, normal: 1, hard: 0.8 }, sure: 0.3,
      blows: {
        jab: { dmg: 7, knock: 0.8, wind: [0.4, 0.3], sp: 0.85, at: 0.8, reach: 1.15 }, cross: { dmg: 10, knock: 1, wind: [0.46, 0.3], sp: 0.85, at: 0.8, reach: 1.15 }, hook: { dmg: 13, knock: 1.4, wind: [0.5, 0.36], sp: 0.95, at: 0.78, reach: 1.1 },
        kick: { dmg: 14, knock: 1.6, wind: [0.44, 0.38], sp: 0.85, at: 1, reach: 1.4 }, gunWhip: { dmg: 16, knock: 1.4, wind: [0.5, 0.4], sp: 0.85, at: 0.86, reach: 1.3 }
      },
      combos: { bare: [['jab'], ['jab', 'cross'], ['cross'], ['hook'], ['jab', 'jab', 'cross'], ['jab', 'hook'], ['kick']], gun: [['gunWhip'], ['kick', 'gunWhip'], ['gunWhip', 'kick'], ['kick']] }
    }
  };
  var HEAT = { sentry: 0.8, enforcer: 1, shotgunner: 1, elite: 1.2, gunner: 0.9, marksman: 1 };
  // how good a shot he is from d metres: his best up close, half of it at the far end of what his gun is for, less beyond
  function atRange(gun, d) { var a = gun.d[1] * 0.6, b = gun.d[2]; return d <= a ? 1 : d <= b ? 1 - 0.5 * (d - a) / (b - a) : Math.max(0.16, 0.5 - 0.4 * (d - b) / b); }
  // kept down behind something you are nearly safe, whatever part of you shows; leaning out to shoot you are not
  function behind(p) { return p.state !== 'cover' ? 1 : p.cover && p.cover.peek > 0.3 ? TN.fire.peek : TN.fire.cover; }
  function gunOf(g) { return TN.guns[g.weapon] || TN.guns.tern; }
  // how many may shoot at you at once; a mission may ask for fewer (def.shooters), except on Hard
  function shooters() { var n = TN.fire.tokens[level()], m = RP.G.mission && RP.G.mission.def.shooters; return m && level() !== 'hard' ? Math.min(n, m) : n; }
  function level() { return RP.settings.difficulty === 'hard' || RP.settings.difficulty === 'easy' ? RP.settings.difficulty : 'normal'; }

  // ==================================================================================== what the squad knows
  var SQ = AI.squad = { pos: new T.Vector3(), t: -99, men: [], tick: 0, on: false, heat: 0, tok: 0, asked: -9, ax: 0, turn: null, brawl: 0, search: null, camp: new T.Vector3(), campT: 0, ways: [], shotT: -9, firedT: -9 };
  AI.forget = function () {
    SQ.t = -99; SQ.shotT = SQ.firedT = -9; SQ.men.length = 0; SQ.tick = 0; SQ.on = false; SQ.heat = 0; SQ.asked = -9; SQ.turn = null; SQ.turnGap = 0; SQ.brawl = 0; SQ.search = null; SQ.campT = 0; SQ.ways.length = 0; SQ.pushT = SQ.flankT = SQ.nadeT = 0;
    W.coverPts.forEach(function (c) { c.taken = null; c.bad = c.chk = 0; });
  };
  function know(pos, err) {
    var a = Math.random() * 6.283, r = err ? err * Math.sqrt(Math.random()) : 0;
    SQ.pos.set(pos.x + Math.cos(a) * r, pos.y, pos.z + Math.sin(a) * r); SQ.t = RP.G.time;
  }
  SQ.know = know;
  // (a guess never replaces what somebody can see)
  function guess(pos, err) { if (RP.G.time - SQ.t > 0.5) know(pos, err); }

  // ==================================================================================== sight
  var _hd = new T.Vector3(), _ch = new T.Vector3(), _v = new T.Vector3();
  // where the player's head and chest are (the drawn body's, moved to where the simulation has him)
  function parts(p) {
    p.actor.head(_hd); p.actor.chest(_ch); _hd.y += 0.06;
    if (!p.vehicle) { var r = p.actor.root.position; _hd.sub(r).add(p.pos); _ch.sub(r).add(p.pos); }
  }
  // smoke between two points
  function smoky(ax, ay, az, b) {
    var L = RP.FX.smokes; if (!L || !L.length) return false;
    for (var i = 0; i < L.length; i++) {
      var s = L[i], k = Math.min(1, s.t / 1.5) * (s.t > s.dur - 3 ? (s.dur - s.t) / 3 : 1); if (k < 0.3) continue;
      var dx = b.x - ax, dy = b.y - ay, dz = b.z - az, q = dx * dx + dy * dy + dz * dz, u = q > 1e-6 ? M.clamp(((s.p.x - ax) * dx + (s.p.y + 0.8 - ay) * dy + (s.p.z - az) * dz) / q, 0, 1) : 0;
      if (Math.hypot(ax + dx * u - s.p.x, (ay + dy * u - s.p.y - 0.8) * 0.8, az + dz * u - s.p.z) < s.r * 0.62 * k) return true;
    }
    return false;
  }
  AI.smoky = smoky;
  function eyeY(g) { return g.pos.y + (g.crouch ? 0.98 : 1.6); }
  // how plainly he can see the player at this moment: 0 not at all .. about 1 close by in the open. g.seesHead / g.seesChest: what shows
  function sight(g, p) {
    g.seesHead = g.seesChest = false;
    if (!p.alive) return 0;
    var S = TN.see, dx = p.pos.x - g.pos.x, dz = p.pos.z - g.pos.z, d = Math.hypot(dx, dz, p.pos.y - g.pos.y), hot = g.state === 'combat' || g.state === 'search';
    var range = g.ty.sight * (g.eyes || 1) * (RP.G.night ? S.night : 1) * (hot ? S.hotRange : 1);   // (eyes: on the lookout at a road block)
    if (d > range) return 0;
    var ang = Math.abs(M.wrap(Math.atan2(dx, dz) - g.yaw - (g.gaze || 0))) / D2R;
    if (ang > g.ty.fov * (hot ? S.hotFov : 1) / 2 && d > (p.stealth ? S.feelSneak : S.feel)) return 0;   // (close behind, only somebody sneaking goes unnoticed)
    parts(p); var ey = eyeY(g);
    if (smoky(g.pos.x, ey, g.pos.z, _ch)) return 0;
    g.seesHead = W.los(g.pos.x, ey, g.pos.z, _hd.x, _hd.y, _hd.z); g.seesChest = W.los(g.pos.x, ey, g.pos.z, _ch.x, _ch.y, _ch.z);
    if (!g.seesHead && !g.seesChest) return 0;
    // who has not seen you yet can't see through leaves; nor, right at the start of a mission, much further than his nose
    if (g.state !== 'combat' && (d > 6 && RP.G.time < (p.graceT || 0) || d > 2.5 && RP.B.leavesBetween(g.pos.x, ey, g.pos.z, _ch.x, _ch.y + 0.1, _ch.z) > 0.8)) return 0;
    var pace = p.vehicle ? 1.2 : p.speed > 5 ? 1.5 : p.speed > 2.5 ? 1.25 : p.speed > 0.5 ? (p.stealth ? 0.8 : 1) : p.stealth ? 0.5 : 0.8;
    return Math.pow(1 - d / range, S.pow) * (g.seesHead && g.seesChest ? 1 : S.part) * p.vis * (ang < 35 ? 1 : S.edge) * pace * (p.aiming || p.fireHeld ? S.gun : 1) * RP.diff().aware + 1e-4;
  }
  AI.sight = sight;
  function look(g, p, per) {
    var S = TN.see, k = sight(g, p);
    g.sees = k > 0;
    if (g.state === 'combat') { if (g.sees) { know(p.pos, 0); g.seenT = RP.G.time; g.lastSeen = SQ.pos; g.lastSeenT = RP.G.time; if (!(g.callT > 0)) RP.Alert.seen(p.pos); } return; }
    if (!g.sees) { g.aware = Math.max(g.state === 'search' ? 0.3 : 0, g.aware - S.fade * per); return; }
    g.aware = Math.min(1, g.aware + k * S.gain * per * (g.state !== 'idle' && g.state !== 'patrol' || g.wary > RP.G.time ? S.wary : 1));
    if (g.aware >= 1) spot(g, p); else if (g.state !== 'search') notice(g, p.pos, g.aware, true);
  }

  // ==================================================================================== hearing
  function hear(g, p) {
    var L = RP.Combat.noises, H = TN.hear;
    for (var i = 0; i < L.length; i++) {
      var no = L[i], h = no.heard || (no.heard = {}); if (no.src === g || h[g.uid]) continue; h[g.uid] = 1;
      var d = no.p.distanceTo(g.pos), r = no.r * RP.diff().aware; if (d >= r) continue;
      if (!W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, no.p.x, no.p.y + (no.kind === 'step' ? 0.4 : 0.1), no.p.z)) r *= H.wall;
      if (Math.abs(no.p.y - g.pos.y) > 2.5) r *= H.floor;
      if (d < r) heard(g, no, 1 - d / r, d, p);
    }
  }
  function heard(g, no, k, d, p) {
    var mine = no.src === p, loud = no.kind === 'explosion' || (no.kind === 'shot' && no.r > 40), H = TN.hear;
    if (g.state === 'combat') { if (mine && no.kind === 'shot') guess(no.p, 2 + d * 0.05); return; }
    if (loud) {
      // a fight: everyone in earshot joins it. They know roughly where the shot came from; a blast is only somewhere to look
      if (no.kind === 'explosion' && mine) { alarm(g, rnd(1, 2)); return searchFrom(g, no.p, 14); }
      if (mine) guess(no.p, H.err); else if (RP.G.time - SQ.t > 4) know(no.p, H.err);   // (one of ours is shooting: go to him)
      if (d > H.join && !g.ty.stay && !g.sees) return g.holds ? watch(g, no.p) : hurry(g, no.p);
      rouse(g, rnd(0.6, 1.2)); alarm(g, rnd(1.2, 2.2)); if (Math.random() < 0.5) say(g, 'shots');
    } else if (no.kind === 'shot') { g.aware = Math.max(g.aware, d < H.near ? 0.75 : 0.45); notice(g, no.p, g.aware); }
    else if (no.kind === 'step') { if (mine) { g.aware = Math.min(0.95, g.aware + k * H.step * (g.wary > RP.G.time ? 1.4 : 1)); notice(g, no.p, g.aware); } }
    else if (mine) { g.aware = Math.max(g.aware, 0.72); notice(g, no.p, g.aware); }   // a scuffle, a canister hissing: he goes to see
  }
  // a fight some way off: he looks up, runs to it, and is in it once he is near or sees you. (So the men of a place come as they can get
  // there, not all in one moment.)
  function hurry(g, at, line) {
    if (g.sus && g.sus.mode === 'run') { g.sus.x = at.x; g.sus.y = at.y; g.sus.z = at.z; return; }
    alarm(g, rnd(1.2, 2.2)); release(g); g.state = 'suspicious'; g.path = null; g.gaze = 0; g.stuckT = 0; g.aware = Math.max(g.aware, 0.5);
    g.sus = { mode: 'run', x: at.x, y: at.y, z: at.z, t: rnd(0.6, 1.5) }; RP.emit('suspicious', g); if (line || Math.random() < 0.5) say(g, line || 'shots');
  }
  // one who may not leave his charges (the party on the villa's terrace): gun up, he watches that way from where he is until the fight
  // comes near him
  function watch(g, at, line) {
    if (g.sus && g.sus.mode === 'watch') { g.sus.t = Math.max(g.sus.t, 9); return; }
    alarm(g, rnd(1.2, 2.2)); release(g); g.state = 'suspicious'; g.path = null; g.gaze = 0; g.stuckT = 0; g.wary = RP.G.time + 90;
    g.sus = { mode: 'watch', x: at.x, y: at.y, z: at.z, t: 14 }; RP.emit('suspicious', g); say(g, line || 'shots');
  }
  // the player's rounds going past, or landing by him (combat.js calls this for each): L, how far the round went
  AI.nearMiss = function (o, d, L) {
    var P = TN.supp, p = RP.G.player; SQ.firedT = RP.G.time;
    for (var i = 0; i < RP.G.guards.length; i++) {
      var g = RP.G.guards[i]; if (!g.alive || g.ghost || g.down) continue;
      var cx = g.pos.x - o.x, cy = g.pos.y + (g.crouch ? 0.7 : 1.2) - o.y, cz = g.pos.z - o.z, t = M.clamp(cx * d.x + cy * d.y + cz * d.z, 0, L), miss = Math.hypot(cx - d.x * t, cy - d.y * t, cz - d.z * t);
      if (g.state === 'combat') { if (miss < P.near) { g.supp = Math.min(1.2, g.supp + P.add); if (g.supp > P.duck && Math.random() < 0.2) say(g, 'pinned'); } }
      else if (miss < 1.5 || (t >= L - 0.01 && miss < 3)) { guess(p.pos, Math.min(8, t * 0.25)); rouse(g, rnd(0.45, 0.85)); alarm(g, TN.call); say(g, 'shots'); }
    }
  };

  // ==================================================================================== noticing, spotting, the alarm
  // something has caught his eye or ear: he stops and turns to it, or once he is surer, goes to see
  function notice(g, at, sure, saw) {
    var S = TN.see, go = sure >= S.check, s = g.sus; if (sure < S.wonder) return;
    if (g.state === 'idle' || g.state === 'patrol') {
      g.state = 'suspicious'; g.path = null; g.gaze = 0; g.sus = { mode: go ? 'go' : 'wonder', x: at.x, y: at.y, z: at.z, t: go ? 0.45 : rnd(1.6, 2.6) };
      say(g, go ? 'check' : saw ? 'see' : 'hear'); RP.emit('suspicious', g); return;
    }
    if (g.state !== 'suspicious' || !s || s.mode === 'body' || s.mode === 'run' || s.mode === 'watch') return;
    s.x = at.x; s.y = at.y; s.z = at.z;
    if (go && s.mode !== 'go') { s.mode = 'go'; s.t = 0.4; g.path = null; say(g, 'check'); } else if (s.mode === 'wonder') s.t = Math.max(s.t, 1.1);
  }
  function spot(g, p) {
    var again = g.state === 'search'; know(p.pos, 0);
    rouse(g, g.ty.react * RP.diff().react * rnd(0.75, 1.15) * (again ? 0.6 : 1)); say(g, again ? 'again' : 'spot');
    if (RP.Alert.enabled && RP.Alert.level === 0) { alarm(g, TN.call * RP.diff().react); g.react = Math.max(g.react, g.callT); RP.emit('guardSaw', g); }   // (he fires once he has called it in)
    else { g.shoutT = rng(TN.shoutIn); RP.Alert.spotted(g); }
  }
  // he will call it in after so many seconds, unless he is stopped
  function alarm(g, sec) { if (RP.Alert.level === 0 && RP.Alert.enabled && !(g.callT > 0)) { g.callT = g.callT0 = sec; } }
  // into the fight, after a moment to take it in
  function rouse(g, react) {
    if (g.state !== 'combat') { release(g); g.state = 'combat'; g.act = null; g.role = 'hold'; g.path = null; g.sus = null; g.gaze = 0; g.react = react; g.heat = 0; g.bursts = 0; g.crouch = 0; }
    g.aware = 1; g.lastSeen = SQ.pos; g.lastSeenT = RP.G.time;
  }
  function shout(g) {
    RP.G.guards.forEach(function (o) {
      if (o === g || !o.alive || o.down || o.state === 'combat' || Math.abs(o.pos.y - g.pos.y) > 9 || o.pos.distanceTo(g.pos) > TN.shout) return;
      if (o.holds && !o.sees && o.pos.distanceTo(SQ.pos) > TN.hear.join) return watch(o, SQ.pos);
      rouse(o, o.ty.react * RP.diff().react * 0.5 + rnd(0.3, 0.8)); alarm(o, TN.call + rnd(0.5, 1.2));
    });
  }
  // the alarm goes out over the radio: within a few seconds everyone in the place knows of it. (They used to go on standing there, a comrade
  // running off beside them, when a wall or two had kept the shots from their ears.)
  RP.on('alert', function (l) {
    var was = SQ.lvl || 0, at = RP.Alert.searchCentre || SQ.pos; SQ.lvl = l; if (!l || was) return;
    RP.G.guards.forEach(function (o) { if (o.alive && !o.down && flat(o.pos, at) < TN.radio) o.toldT = rng(TN.radioIn); });
  });
  function told(g) {
    if (!CALM[g.state] || (g.sus && !{ wonder: 1, go: 1, look: 1 }[g.sus.mode])) return;
    if (SQ.on && !g.ty.stay && !g.holds) hurry(g, SQ.pos, 'going'); else watch(g, RP.Alert.searchCentre || SQ.pos, 'post');
  }
  // missions, cars and reinforcements put a man straight into the fight with this
  AI.alertGuard = function (g, pos, direct) {
    if (!g || !g.alive) return;
    if (!SQ.on || RP.G.time - SQ.t > 3) guess(pos, 0);      // (men running in don't tell those already here where you are now)
    rouse(g, g.ty.react * RP.diff().react * (direct ? 0.5 : 1) + Math.random() * 0.3);
  };

  // ==================================================================================== calm, curious, searching
  function halt(g, dt, rate) { g.speed = M.approach(g.speed, 0, rate || 9, dt); if (g.speed > 0.05) W.move(g.pos, Math.sin(g.moveYaw) * g.speed * dt, Math.cos(g.moveYaw) * g.speed * dt, g.radius, 1.7); }
  function faceTo(g, pt, dt, rate) { g.yaw = M.approachAngle(g.yaw, Math.atan2(pt.x - g.pos.x, pt.z - g.pos.z), rate, dt); }
  // along the streets to a point; eyes: something to keep facing on the way (then he goes sideways or backwards to it)
  function walk(g, x, z, speed, dt, eyes) {
    var mv = goTo(g, x, z, dt);
    moveBody(g, mv.dx, mv.dz, speed * (g.limpT > 0 ? 0.6 : 1), dt, !eyes); if (eyes) faceTo(g, eyes, dt, 7);
    return mv.d;
  }
  // straight there, for a step or two
  function edge(g, x, z, speed, dt, eyes) {
    var dx = x - g.pos.x, dz = z - g.pos.z, d = Math.hypot(dx, dz);
    if (d > 0.04) moveBody(g, dx / d, dz / d, Math.min(speed, d / dt * 0.5, Math.max(0.7, d * 7)), dt, false); else g.speed = M.approach(g.speed, 0, 14, dt);
    if (eyes) faceTo(g, eyes, dt, 8); return d;
  }
  function settle(g) { g.running = false; g.state = g.patrol ? 'patrol' : 'idle'; g.sus = null; g.path = null; g.stuckT = 0; g.crouch = 0; g.aware = Math.min(g.aware, 0.2); }
  function calm(g, dt) {
    g.actor._up = 'holdRifle'; g.crouch = 0;
    // a look to one side or the other now and then, on the walk too
    g.gazeT = (g.gazeT == null ? rnd(1, 5) : g.gazeT) - dt;
    if (g.gazeT <= 0) { g.gazeT = g.gazeTo ? rnd(3, 7) : rnd(1.1, 2.2); g.gazeTo = g.gazeTo ? 0 : rnd(0.35, 0.65) * (Math.random() < 0.5 ? 1 : -1); }
    g.gaze = M.approach(g.gaze || 0, g.gazeTo || 0, 1.6, dt);
    if (g.patrol) {
      var wp = g.patrol[g.pi];
      if (g.wait > 0) { g.wait -= dt; halt(g, dt, 6); if (wp.yaw != null) g.yaw = M.approachAngle(g.yaw, wp.yaw, 2, dt); return; }
      var d = walk(g, wp.x, wp.z, TU.walk * 0.9, dt);
      if (d < 0.8 || g.stuckT > 3) { g.pi = (g.pi + 1) % g.patrol.length; g.wait = wp.wait == null ? 2 + Math.random() * 3 : wp.wait; g.path = null; g.stuckT = 0; }
      return;
    }
    d = flat(g.post, g.pos);
    if (d > 1 && g.stuckT > 3) { g.post.x = g.pos.x; g.post.z = g.pos.z; g.stuckT = 0; g.path = null; }   // can't get back to his post: this is his post now
    else if (d > 1) walk(g, g.post.x, g.post.z, TU.walk, dt);
    else { halt(g, dt, 6); g.wait -= dt; if (g.wait < 0) { g.wait = 4 + Math.random() * 5; g.lookYaw = g.post.yaw + (Math.random() - 0.5) * 1.6; } g.yaw = M.approachAngle(g.yaw, g.lookYaw == null ? g.post.yaw : g.lookYaw, 1.2, dt); }
  }
  // looking about where he stands
  function peer(g, s, dt) {
    halt(g, dt, 8); s.turnT = (s.turnT || 0) - dt;
    if (s.turnT <= 0) { s.base = s.base == null ? g.yaw : s.base; s.turnT = rnd(0.8, 1.4); s.to = s.base + rnd(-1.5, 1.5); }
    g.yaw = M.approachAngle(g.yaw, s.to, 2.2, dt);
  }
  function suspicious(g, dt) {
    var s = g.sus; if (!s) return settle(g);
    s.t -= dt; g.actor._up = s.mode === 'wonder' ? 'holdRifle' : 'aimIdle';
    if (s.mode === 'wonder') {
      halt(g, dt); faceTo(g, s, dt, 2.6);
      if (s.t <= 0) { if (g.aware > 0.3) s.t = 0.4; else { settle(g); g.wary = Math.max(g.wary || 0, RP.G.time + 15); if (Math.random() < 0.6) say(g, 'calm'); } }
    } else if (s.mode === 'go' || s.mode === 'body') {
      var body = s.mode === 'body';
      if (s.t > 0) { halt(g, dt); faceTo(g, s, dt, 4); return; }
      if (body) g.actor._up = 'holdRifle';
      var d = walk(g, s.x, s.z, body ? 3.2 : 1.45, dt), nearTo = body ? 1.35 : 1.6;
      if (d < nearTo || g.stuckT > 2 || (!body && d < 4.5 && W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, s.x, s.y + 0.9, s.z) && s.t < -2.5)) { s.mode = body ? 'kneel' : 'look'; s.t = body ? TN.body.kneel : rnd(3.2, 4.8); g.path = null; g.stuckT = 0; }
    } else if (s.mode === 'watch') {
      halt(g, dt); faceTo(g, s, dt, 3); if (s.t <= 0) settle(g);
    } else if (s.mode === 'run') {
      if (s.t > 0) { halt(g, dt); faceTo(g, s, dt, 4); return; }
      if (SQ.on && RP.G.time - SQ.t < 4) { s.x = SQ.pos.x; s.y = SQ.pos.y; s.z = SQ.pos.z; }     // (he hears from the others where you are by now)
      g.running = true; g.actor._up = 'sprintRifle'; walk(g, s.x, s.z, TN.run, dt);
      if (flat(g.pos, s) < TN.hear.join * 0.75 || g.stuckT > 2) { g.running = false; if (SQ.on) rouse(g, rnd(0.1, 0.4)); else searchFrom(g, s, 18); }
    } else if (s.mode === 'kneel') {
      // beside a man on the ground: a moment to see he is out, then he calls it in and the search starts from here
      halt(g, dt); faceTo(g, s, dt, 4); g.crouch = 1; g.actor._up = 'holdRifle';
      if (s.t <= 0) { g.crouch = 0; say(g, 'callin'); var at = { x: s.x, y: s.y, z: s.z }; if (RP.Alert.level === 0) { RP.Alert.searchCentre = new T.Vector3(s.x, s.y, s.z); RP.Alert.set(1, g); } RP.G.guards.forEach(function (o) { if (o.alive && !o.down && o.state !== 'combat' && o.pos.distanceTo(g.pos) < TN.shout) searchFrom(o, at, 18); }); }
    } else {
      peer(g, s, dt);
      if (s.t <= 0) { settle(g); g.wary = Math.max(g.wary || 0, RP.G.time + 25); if (Math.random() < 0.7) say(g, 'calm'); }
    }
  }
  // a comrade lying somewhere in view
  function bodies(g, per) {
    var B = TN.body;
    for (var i = 0; i < RP.G.guards.length; i++) {
      var b = RP.G.guards[i]; if (b.alive || b.found || b.ghost || b === g || !(b.state === 'dead' || b.state === 'ko') || RP.G.time - b.downAt < 1.6) continue;
      var d = b.pos.distanceTo(g.pos); if (d > B.range * (RP.G.night ? B.night : 1) || Math.abs(b.pos.y - g.pos.y) > 5) continue;
      var at = b.actor.pelvis(_v); if (Math.abs(M.wrap(Math.atan2(at.x - g.pos.x, at.z - g.pos.z) - g.yaw - (g.gaze || 0))) / D2R > g.ty.fov / 2 && d > 2) continue;
      if (!W.los(g.pos.x, g.pos.y + 1.6, g.pos.z, at.x, at.y + 0.18, at.z)) continue;
      g.bodyT = (g.bodyT || 0) + per; if (g.bodyT < 0.25 + d * 0.05) return;    // further off it takes longer to see what that is
      g.bodyT = 0; b.found = true;
      if (g.state === 'search') { say(g, 'down'); SQ.search && (SQ.search.x = at.x, SQ.search.z = at.z, SQ.search.y = b.pos.y); return; }
      g.state = 'suspicious'; g.path = null; g.gaze = 0; g.sus = { mode: 'body', x: at.x, y: b.pos.y, z: at.z, t: 0.5 }; g.aware = Math.max(g.aware, 0.5); say(g, 'body'); RP.emit('suspicious', g);
      return;
    }
  }
  // out looking: from the place they last had you, then behind whatever there is to hide behind round it
  function searchFrom(g, at, r) {
    release(g); if (!SQ.search || RP.G.time - SQ.search.t > 20 || flat(SQ.search, at) > 12) SQ.search = { x: at.x, y: at.y, z: at.z, r: r || 18, t: RP.G.time, first: null, sayT: RP.G.time + rnd(4, 7) };
    g.state = 'search'; g.running = false; g.act = null; g.sus = null; g.path = null; g.crouch = 0; g.gaze = 0; g.goalPt = null; g.stuckT = 0; g.aware = Math.min(0.6, Math.max(0.3, g.aware)); g.lookS = null;
  }
  var _pl = [];
  function searchPoint(g) {
    var S = SQ.search, now = RP.G.time, best = null, bs = -1e9, i;
    if (!S.first || !S.first.alive || S.first.state !== 'search') { S.first = g; return { x: S.x, z: S.z, y: S.y }; }
    var pts = W.coverNear(S.x, S.z, S.r + Math.min(14, (now - S.t) * 0.5), _pl), step = Math.max(1, Math.floor(pts.length / 60));
    for (i = Math.floor(Math.random() * step); i < pts.length; i += step) {
      var c = pts[i]; if (c.chk > now || Math.abs(c.y - S.y) > 5) continue;
      var s = -Math.hypot(c.x - g.pos.x, c.z - g.pos.z) * 0.12 - Math.hypot(c.x - S.x, c.z - S.z) * 0.05 + Math.random() * 1.6;
      for (var k = 0; k < SQ.seek.length; k++) { var o = SQ.seek[k]; if (o !== g && o.goalPt && Math.hypot(o.goalPt.x - c.x, o.goalPt.z - c.z) < 5) s -= 2; }
      if (s > bs) { bs = s; best = c; }
    }
    if (best) { best.chk = now + 30; return best; }
    for (i = 0; i < 8; i++) { var x = S.x + rnd(-S.r, S.r), z = S.z + rnd(-S.r, S.r); if (W.navOk(x, z)) return { x: x, z: z }; }
    return { x: g.pos.x, z: g.pos.z };
  }
  SQ.seek = [];
  function search(g, dt) {
    var S = SQ.search, now = RP.G.time; g.actor._up = 'aimIdle';
    if (!S || (RP.Alert.enabled && RP.Alert.level === 0 && now - S.t > 10) || now - S.t > 75) { settle(g); g.wary = now + TN.wary; g.aware = 0; if (Math.random() < 0.4) say(g, 'giveup'); return; }
    if (g.ty.stay && flat(g.pos, g.post) > 0.8 && g.stuckT < 1) { g.actor._up = 'holdRifle'; walk(g, g.post.x, g.post.z, g.came ? TN.run : 2.4, dt); return; }   // (to his own place first)
    if (g.ty.stay) { halt(g, dt); g.lookS = g.lookS || { base: Math.atan2(S.x - g.pos.x, S.z - g.pos.z) }; peer(g, g.lookS, dt); return; }
    if (g.lookS) { peer(g, g.lookS, dt); g.lookS.t -= dt; if (g.lookS.t <= 0) { g.lookS = null; g.goalPt = null; } return; }
    if (!g.goalPt) { g.goalPt = searchPoint(g); g.path = null; g.stuckT = 0; }
    var first = S.first === g, d = walk(g, g.goalPt.x, g.goalPt.z, first ? 2.4 : 2.1, dt);
    if (d < 1.1 || g.stuckT > 1.5) { g.lookS = { t: rnd(1.4, 2.8) }; g.path = null; }
    if (now > S.sayT) { S.sayT = now + rnd(6, 10); say(g, 'seek'); }
  }

  // ==================================================================================== parts in the fight
  function dropToken(g) { if (g.token) { g.token = false; g.tokRest = RP.G.time + rng(TN.fire.rest); } }
  function release(g) { if (g.spot) { if (g.spot.pt && g.spot.pt.taken === g) g.spot.pt.taken = null; g.spot = null; } g.cover = null; dropToken(g); if (SQ.turn === g) SQ.turn = null; }
  AI.release = release;
  function takeToken(g) {
    if (g.token) return true;
    var now = RP.G.time, max = shooters(); if (SQ.brawl) max = 1;
    if (SQ.tok < max && now >= (g.tokRest || 0) || g.close && !SQ.brawl) { g.token = true; g.tokT = now; SQ.tok++; return true; }
    SQ.asked = now; return false;
  }
  function freeToken(g) { return g.token || g.close || (SQ.tok < shooters() && RP.G.time >= (g.tokRest || 0)); }
  function squad(p, dt) {
    var now = RP.G.time, i, g, any = false, near = 1e9;
    // their aim settles on you from the first round on, while anybody sees you, and is lost when nobody has for a moment
    if (now - SQ.t > 0.8) SQ.heat = Math.max(0, SQ.heat - 1.2 * dt); else if (now - SQ.t < 0.5 && now - SQ.shotT < 1.5) SQ.heat = Math.min(1, SQ.heat + TN.fire.heat * (level() === 'easy' ? 0.7 : level() === 'hard' ? 1.5 : 1) * dt);
    SQ.tick -= dt; if (SQ.tick > 0) return; SQ.tick = 0.22;
    var men = SQ.men; men.length = 0; SQ.seek.length = 0;
    for (i = 0; i < RP.G.guards.length; i++) { g = RP.G.guards[i]; if (!g.alive || g.seat) continue; if (g.state === 'search') SQ.seek.push(g); if (g.state !== 'combat' || g.down) continue; men.push(g); if (g.sees) any = true; var d = flat(g.pos, p.pos); if (d < near) near = d; }
    if (!men.length) { SQ.on = false; SQ.brawl = 0; return; }
    if (!SQ.on) { SQ.on = true; SQ.pushT = now + rnd(9, 14); SQ.flankT = now + rnd(3, 6); SQ.nadeT = Math.max(SQ.nadeT || 0, now + rnd(9, 15)); SQ.camp.copy(p.pos); SQ.campT = now; }
    // how long you have stayed in one place
    if (p.vehicle || flat(p.pos, SQ.camp) > 3) { SQ.camp.copy(p.pos); SQ.campT = now; }
    var gone = now - SQ.t;
    if (gone > TN.lose) {   // nobody has seen you for a while: they stop shooting at shadows and go looking, all of them at once
      say(men[Math.floor(Math.random() * men.length)], 'lost'); men.slice().forEach(function (o) { searchFrom(o, SQ.pos, 18); }); SQ.on = false; SQ.brawl = 0; return;
    }
    var cx = 0, cz = 0; men.forEach(function (o) { cx += o.pos.x; cz += o.pos.z; }); SQ.ax = Math.atan2(cx / men.length - SQ.pos.x, cz / men.length - SQ.pos.z);
    if (SQ.brawl) { SQ.farT = near > TN.fist.end ? (SQ.farT || now) : 0; if ((SQ.farT && now - SQ.farT > 2) || (!bare(p) && near > 2.2) || p.vehicle || !p.alive) SQ.brawl = 0; else return; }
    if (p.vehicle && Math.abs(p.vehicle.v) > 6) return;   // (nobody runs after a car)
    var hard = level() === 'hard', pushers = 0, flankers = 0;
    men.forEach(function (o) { if (o.act === 'push') pushers++; if (o.role === 'flank') flankers++; });
    // one comes at you: now and then, sooner while you reload or are badly hurt, and to see when you have been out of sight a while
    var weak = any && (p.reload || p.hp < TU.maxHealth * 0.35), hunt = gone > TN.hunt[level()];
    if (pushers < (hard || hunt && men.length > 3 ? 2 : 1) && (now > SQ.pushT || hunt || (weak && now > SQ.pushT - (hard ? 9 : 5)))) {
      var best = null, bs = 0; men.forEach(function (o) {
        var dd = flat(o.pos, SQ.pos); if (o.ty.stay || o.type === 'gunner' || o.react > 0 || o.stagger > 0 || o.hp < o.maxHp * 0.4 || o.act === 'push' || o.role === 'flank' || dd < 6 || dd > 26 || (!hunt && o.ty.aggr < 0.3)) return;
        var s = o.ty.aggr * 1.4 + (26 - dd) * 0.04 + Math.random() * 0.4 + (o.type === 'shotgunner' ? 0.6 : 0); if (s > bs) { bs = s; best = o; }
      });
      if (best && (men.length > 1 || hunt || best.ty.aggr > 0.6)) { release(best); act(best, 'push'); best.pushT = hunt ? 9 : 7; best.path = null; SQ.pushT = now + rnd(12, 18) * TN.fire.pace[level()]; say(best, hunt ? 'hunt' : 'push'); }
    }
    if (men.length >= 3 && flankers < (men.length >= 5 ? 2 : 1) && now > SQ.flankT && any) {
      best = null; bs = 0; men.forEach(function (o) { var dd = flat(o.pos, SQ.pos); if (o.ty.stay || o.type === 'gunner' || o.react > 0 || o.act === 'push' || o.role === 'flank' || o.token || dd > 40 || o.hp < o.maxHp * 0.4) return; var s = o.ty.coord + Math.random() * 0.5; if (s > bs) { bs = s; best = o; } });
      SQ.flankT = now + rnd(9, 15);
      if (best) { best.role = 'flank'; best.roleT = now + 16; best.coverT = 0; if (best.act !== 'run') act(best, 'open'); say(best, 'flank'); }
    }
    if (now > SQ.nadeT && now - SQ.campT > TN.nade.camp && gone < 7 && !p.vehicle) lob(men);
  }

  // ------------------------------------------------------------------ cover
  // A place to fight from: hx, hz where he is hidden from you, px, pz where he fires from. Behind something low he ducks and
  // stands up; at the end of something high he keeps half a metre in from the corner and steps out past it
  var _cl = [], _top = [], picks = 0;
  function pickSpot(g) {
    var K = SQ.pos, D = gunOf(g).d, now = RP.G.time, flanker = g.role === 'flank', hurt = g.hurtT > now, i, k, fire = burning(g.pos.x, g.pos.y, g.pos.z, 40);   // (never behind a car that is about to go up)
    var pts = W.coverNear(g.pos.x, g.pos.z, flanker ? TN.cover.flank : TN.cover.far, _cl); _top.length = 0;
    for (i = 0; i < pts.length; i++) {
      var c = pts[i]; if (c.bad > now || (!c.low && !c.edge) || Math.abs(c.y - g.pos.y) > 6 || c.box.off || (fire && burning(c.x, c.y, c.z, TN.hot.near))) continue;
      if (c.taken && c.taken !== g && c.taken.alive && c.taken.spot && c.taken.spot.pt === c) continue;
      var vx = K.x - c.x, vz = K.z - c.z, d = Math.hypot(vx, vz); if (d < TN.cover.near) continue;
      var prot = (vx * c.dx + vz * c.dz) / d; if (prot < 0.5) continue;
      var s = prot * 1.2 - Math.hypot(c.x - g.pos.x, c.z - g.pos.z) * (flanker ? 0.12 : 0.2) - Math.abs(d - D[1]) * 0.09 - (d < D[0] ? (D[0] - d) * 0.45 : d > D[2] ? (d - D[2]) * 0.25 : 0) + (c.low ? 0.35 : 0) + Math.random() * 0.5;
      if (flanker) { var a = Math.abs(M.wrap(Math.atan2(-vx, -vz) - SQ.ax)); s += a > 0.85 && a < 2.4 ? 2.6 : a > 0.5 ? 1 : 0; }
      if (hurt) s += Math.min(14, d) * 0.14;
      if (_top.length === 7 && s <= _top[6].s) continue;
      var close = false; for (k = 0; k < SQ.men.length && !close; k++) { var o = SQ.men[k]; if (o === g || !o.spot) continue; var od = Math.hypot(o.spot.hx - c.x, o.spot.hz - c.z); if (od < 1.6) close = true; else if (od < TN.cover.apart) s -= 0.4 + (TN.cover.apart - od) * 0.32; }   // (a bunch of men behind one crate is one grenade's work)
      if (close) continue;
      for (k = _top.length; k > 0 && _top[k - 1].s < s; k--); _top.splice(k, 0, { s: s, c: c }); if (_top.length > 7) _top.length = 7;
    }
    // the best of them that hides him, gives him a shot and can be walked to without a long way round or running past you
    for (i = 0, k = 0; i < _top.length && k < 3; i++) {
      var sp = tryPoint(_top[i].c, K); if (!sp) continue; k++;
      var way = W.path(g.pos.x, g.pos.z, sp.hx, sp.hz, 3000, g.pos.y), len = 0, to = Math.hypot(sp.hx - g.pos.x, sp.hz - g.pos.z), past = false;
      if (way) for (var j = 1; j < way.length; j++) { len += flat(way[j], way[j - 1]); if (nearSeg(K, way[j - 1], way[j]) < 3.5) past = true; }
      if (!way || len > 8 + to * 1.9 || (past && flat(K, g.pos) > 5)) { _top[i].c.bad = now + (way ? 6 : 90); continue; }
      g.path = way; g.pathI = way.snapped ? 0 : 1; g.goal = { x: sp.hx, z: sp.hz }; g.repath = 2 + Math.random(); g.pathT = now; return sp;
    }
    return null;
  }
  function nearSeg(p, a, b) { var dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz, t = q > 1e-6 ? M.clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / q, 0, 1) : 0; return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); }
  function tryPoint(c, K) {
    if (c.low) {
      if (W.los(K.x, K.y + 1.5, K.z, c.x, c.y + 0.72, c.z) || !W.los(c.x, c.y + 1.5, c.z, K.x, K.y + 1.2, K.z)) return null;
      return { pt: c, low: true, hx: c.x, hz: c.z, px: c.x, pz: c.z, y: c.y, kx: K.x, kz: K.z };
    }
    var ux = -c.dz, uz = c.dx, s = (c.x - c.box.x) * ux + (c.z - c.box.z) * uz, sd = s >= 0 ? 1 : -1, into = Math.min(Math.abs(s), 0.45);
    var hx = c.x - ux * sd * into, hz = c.z - uz * sd * into, px = c.x + ux * sd * 0.45, pz = c.z + uz * sd * 0.45;
    if (W.los(K.x, K.y + 1.5, K.z, hx, c.y + 1.2, hz) || W.blocked(px, c.y + 0.1, pz, 0.3, 1.5)) return null;
    if (Math.abs(W.ground(px, pz, c.y + 0.5, 0.9).y - c.y) > 0.45 || !W.los(px, c.y + 1.5, pz, K.x, K.y + 1.2, K.z)) return null;
    return { pt: c, low: false, hx: hx, hz: hz, px: px, pz: pz, y: c.y, kx: K.x, kz: K.z };
  }
  // is he where they think you are? (With a wall between you he isn't: two of them used to stand at the foot of it for a minute, a step away)
  function there(g, r) { var K = SQ.pos; return flat(g.pos, K) < r && Math.abs(K.y - g.pos.y) < 1.6 && W.los(g.pos.x, g.pos.y + 1, g.pos.z, K.x, K.y + 1, K.z); }
  // a step away and no way through: over a wall, or a long way round
  function cutOff(g) {
    var K = SQ.pos, way = W.path(g.pos.x, g.pos.z, K.x, K.z, 1500, g.pos.y), len = 0; if (!way || !way.length) return true;
    for (var i = 1; i < way.length; i++) len += flat(way[i], way[i - 1]); return len > 8 || flat(way[way.length - 1], K) > 1.2;
  }
  function stakeOut(g) {
    var K = SQ.pos, best = null, bs = 1e9;
    for (var r = 5; r < 10; r += 2) for (var i = 0; i < 12; i++) {
      var a = (i + r * 0.1) / 12 * Math.PI * 2, x = K.x + Math.sin(a) * r, z = K.z + Math.cos(a) * r, at = W.navOk(x, z) && W.standAt(x, z); if (!at || Math.abs(at.y - g.pos.y) > 1.5) continue;
      var c = Math.hypot(x - g.pos.x, z - g.pos.z); if (c > bs || c > 14 || !W.los(x, at.y + 1.5, z, K.x, K.y + 1.7, K.z)) continue;
      if (SQ.men.some(function (o) { return o !== g && (o.act === 'stake' && o.stake && Math.hypot(o.stake.x - x, o.stake.z - z) < 2.5 || Math.hypot(o.pos.x - x, o.pos.z - z) < 1.2); })) continue;
      bs = c; best = { x: x, z: z, kx: K.x, kz: K.z };
    }
    return best;
  }
  function act(g, name) { g.act = name; g.actT = 0; g.stuckT = 0; }
  // what next: a place to fight from if there is one, else on toward you, or stand and fire
  function choose(g) {
    if (picks > 0) { if (!ACT[g.act] || g.act === 'run' && !g.spot) act(g, 'open'); g.coverT = 0; return; }   // (one man a step looks for cover)
    picks++; release(g);
    if (g.role === 'flank' && RP.G.time > g.roleT) g.role = 'hold';
    var s = pickSpot(g), d = flat(g.pos, SQ.pos);
    if (s) { g.spot = s; s.pt.taken = g; g.cover = s.pt; g.coverT = rng(TN.cover.keep); if (g.act !== 'run' && flat(g.pos, s.pt) > 5 && Math.random() < 0.25) say(g, 'cover'); act(g, 'run'); return; }
    if (g.role === 'flank') g.role = 'hold';
    if (!g.sees && d > 3) { if (g.act !== 'advance') act(g, 'advance'); g.coverT = rnd(1, 1.8); } else { if (g.act !== 'open') act(g, 'open'); g.coverT = rnd(1.2, 2.2); }
  }

  // ------------------------------------------------------------------ firing
  function friendInLine(g, x, z) {
    var dx = x - g.pos.x, dz = z - g.pos.z, L = Math.hypot(dx, dz); if (L < 0.1) return false; dx /= L; dz /= L;
    for (var i = 0; i < RP.G.guards.length; i++) {
      var o = RP.G.guards[i]; if (o === g || !o.alive) continue;
      var ox = o.pos.x - g.pos.x, oz = o.pos.z - g.pos.z, t = ox * dx + oz * dz; if (t < 0.4 || t > L + 0.3 || Math.abs(o.pos.y - g.pos.y) > 3) continue;
      if (Math.abs(ox * dz - oz * dx) < 0.5) return true;
    }
    return false;
  }
  var _mz = new T.Vector3(), _to = new T.Vector3();
  function muzzleOf(g) { return g.model && !g.slung ? g.model.userData.muzzle.getWorldPosition(_mz) : g.actor.chest(_mz); }
  // Where a round starts: at his eyes, so what he sees he can hit, at any distance and graphics setting; the flash and the
  // tracer come from the gun. (They all started at the muzzle, which on a man far off hung low: his rounds went into his own
  // cover or a railing.) Fired blind: just over the edge he holds the gun above.
  var _ez = new T.Vector3();
  function shotFrom(g, blind) {
    if (!blind) return _ez.set(g.pos.x, eyeY(g), g.pos.z);
    var b = g.spot && g.spot.pt && g.spot.pt.box, top = b && g.spot.low ? M.clamp(b.y1 - g.pos.y, 0, 1.5) + 0.12 : 0;
    return _ez.set(g.pos.x + Math.sin(g.yaw) * 0.4, g.pos.y + Math.max(1.24, top), g.pos.z + Math.cos(g.yaw) * 0.4);
  }
  // at: a place to keep under fire instead of the player
  function trigger(g, p, dP, at) {
    if (g.fireCd > 0 || g.mag <= 0 || g.reloadT > 0 || g.slung || !g.model) return;
    var x = at ? at.x : p.pos.x, z = at ? at.z : p.pos.z, gun = gunOf(g), d = g.def;
    if (Math.abs(M.wrap(Math.atan2(x - g.pos.x, z - g.pos.z) - g.yaw)) > 0.2) return;   // still turning to it
    if (g.burst <= 0) {
      if (friendInLine(g, x, z)) { g.fireCd = 0.2; g.blocked = (g.blocked || 0) + 0.2; return; }
      g.blocked = 0; g.burst = Math.round(rng(gun.burst));
    }
    shootOne(g, p, dP, at); g.burst--;
    if (g.burst <= 0 || g.mag <= 0) { g.burst = 0; g.bursts--; g.fireCd = rng(gun.pause) * TN.fire.pace[level()]; }
    else { var iv = gun.gap || 60 / d.rpm; g.fireCd = (g.fireCd < -iv ? 0 : g.fireCd) + iv; }   // on the clock, like the player's guns
  }
  function shootOne(g, p, dP, at) {
    var F = TN.fire, d = g.def, df = RP.diff(), gun = gunOf(g), mz = muzzleOf(g).clone(), range = d.range ? d.range[1] : 40, pk = 0;
    g.mag--; SQ.shotT = RP.G.time;
    if (at) _to.set(at.x + rnd(-0.4, 0.4), at.y + rnd(-0.25, 0.35), at.z + rnd(-0.4, 0.4));
    else {
      parts(p); _to.copy(g.seesChest || !g.seesHead ? _ch : _hd); var car = p.vehicle, pace = car ? Math.abs(car.v) * 0.8 : p.speed;
      var h = SQ.heat * HEAT[g.type] * (0.7 + 0.3 * g.settle);
      if (h >= F.miss) pk = g.ty.acc * df.acc * M.lerp(F.from, 1, M.clamp((h - F.miss) / (1 - F.miss), 0, 1)) * atRange(gun, dP) * (pace > 5 ? F.sprint * (car ? M.clamp(8 / pace, 0.3, 1) : 1) : pace > 2.5 ? F.jog : pace > 0.6 ? F.walk : F.still)
        * (p.state === 'roll' || p.state === 'dodge' ? F.roll : p.state === 'ragdoll' || p.state === 'getup' ? F.down : 1) * behind(p) * (g.act === 'push' ? 0.7 : 1) * (g.supp > TN.supp.duck ? 0.5 : 1);
      if (dP < F.near) pk = Math.max(pk, 0.5 * Math.min(1, df.acc * g.ty.acc / (AI.TYPES[g.type] || g.ty).acc));   // (right beside you even a poor shot hits; an easier man less often)
      if (Math.random() >= pk) {   // past him: beside, or over the head; never so far off that it doesn't count as a warning
        var sx = p.pos.z - g.pos.z, sz = g.pos.x - p.pos.x, sl = Math.hypot(sx, sz) || 1, off = (car ? rnd(1.3, 2.4) : rnd(0.5, 1.1)) * (Math.random() < 0.5 ? 1 : -1);   // (past the whole car, when he is in one)
        _to.x += sx / sl * off; _to.z += sz / sl * off; _to.y += rnd(-0.25, 0.55);
      } else if (car && Math.random() < F.body) { var ba = rnd(-0.4, 0.4) * car.ty.len; _to.set(car.pos.x + Math.sin(car.yaw) * ba, car.pos.y + rnd(0.35, 0.7), car.pos.z + Math.cos(car.yaw) * ba); }   // (most of them go into the car)
    }
    var eye = shotFrom(g).clone(), dir = _to.clone().sub(eye).normalize();
    RP.Combat.fire(g, eye, dir, d, { spread: gun.spread || 0.3, dmgMul: gun.dmg || F.dmg, muzzle: mz });
    RP.FX.muzzle(mz, dir, d.dmg > 50 || !!d.pellets); RP.Audio.shot(d.snd, mz.clone(), { by: g });
    g.actor.playUpper(d.oneHand ? 'firePistol' : 'fire', { fade: 0.03, speed: 1.3 });
    g.actor.empty = g.mag <= 0;
    if (d.pump) RP.after(0.35, function () { if (g.alive && g.model) { RP.Audio.mech('pump', g.pos); g.actor.playUpper('pump'); RP.FX.eject(g.model, dir, { k: 2.3, c: 1 }); } });
    else if (dP < 25 && d.rtype !== 'break' && !d.proj) RP.FX.eject(g.model, dir);
  }
  function reloading(g, dt, safe) {
    if (g.reloadT > 0) {
      var was = g.actor.reloadU, one = g.def.rtype === 'shell'; g.reloadT -= dt; var u = 1 - Math.max(0, g.reloadT) / g.reloadT0; g.actor.reloadU = one ? u * 4 % 1 : u;
      if (one ? g.actor.reloadU < was : !g.magIn && u > 0.62) { g.magIn = true; RP.Audio.mech(one ? 'shell' : 'magIn', g.pos); }
      if (g.reloadT <= 0) { g.mag = g.def.mag; g.actor.reloadU = -1; g.actor.empty = false; if (g.def.pump) { RP.Audio.mech('pump', g.pos); g.actor.playUpper('pump'); } }
      return true;
    }
    if (g.mag > 0 && !(safe && g.mag < g.def.mag * 0.35) || g.slung) return false;
    if (!safe && g.act !== 'open' && g.act !== 'push') return false;         // (he gets behind something first)
    g.reloadT = g.reloadT0 = Math.max(1.3, g.def.rtype === 'shell' ? 2.6 : g.def.reload * 1.15); g.magIn = false; g.burst = 0; dropToken(g); if (g.def.rtype !== 'shell') RP.Audio.mech('magOut', g.pos); if (Math.random() < 0.5) say(g, 'reload');
    return true;
  }

  // ------------------------------------------------------------------ what each part looks like, step by step
  var ACT = {
    // to his place, by the streets, gun low
    run: function (g, p, dt, dP) {
      var s = g.spot; if (!s) return choose(g);
      var far = Math.hypot(s.hx - g.pos.x, s.hz - g.pos.z) > 8; g.running = true; g.actor._up = far ? 'sprintRifle' : 'holdRifle';
      var d = walk(g, s.hx, s.hz, far ? TN.rush : TN.run, dt);
      if (d < 0.4 || (d < 1.2 && g.stuckT > 0.7)) { act(g, 'hide'); g.hideT = rnd(0.3, 0.9); }
      else if (g.stuckT > 1.5) { s.pt.bad = RP.G.time + 10; choose(g); }
      else if (g.sees && dP < 4.5 && g.actT > 0.4 && d > 2) { release(g); act(g, 'open'); g.coverT = rnd(1.2, 2); }                // ran into you
      else if (g.actT > 1.2 && Math.hypot(SQ.pos.x - s.kx, SQ.pos.z - s.kz) > 7) choose(g);
    },
    hide: function (g, p, dt, dP) {
      var s = g.spot, now = RP.G.time; if (!s) return choose(g);
      g.crouch = s.low ? 1 : 0; g.actor._up = 'holdRifle'; g.settle = 0;
      // he faces the way he will look out, past the corner if there is one
      _v.set(s.px + (SQ.pos.x - s.px) * 0.2, 0, s.pz + (SQ.pos.z - s.pz) * 0.2); edge(g, s.hx, s.hz, TN.step, dt, s.low ? SQ.pos : _v);
      var vx = SQ.pos.x - s.hx, vz = SQ.pos.z - s.hz, d = Math.hypot(vx, vz);
      if (g.exposed || (vx * s.pt.dx + vz * s.pt.dz) / (d || 1) < 0.2) { g.exposed = false; if (g.sees && dP < 7) { release(g); act(g, 'open'); g.coverT = rnd(0.8, 1.6); } else choose(g); return; }   // you got round it
      if (g.coverT <= 0 && g.reloadT <= 0) return choose(g);
      if (reloading(g, dt, true)) return;
      g.hideT -= dt * (g.supp > TN.supp.duck ? 0.35 : 1);
      if (g.hideT > 0) {
        // pinned down behind something low: the gun over the top without looking, now and then
        if (s.low && g.supp > 0.5 && !g.blindN && Math.random() < dt * 0.35 && freeToken(g) && now - SQ.t < 3) { takeToken(g); g.blindN = Math.round(rnd(3, 6)); g.blindT = 0.35; }
        if (g.blindN > 0) blindFire(g, p, dP, dt);
        return;
      }
      g.blindN = 0;
      if (freeToken(g) || now - SQ.t > 1.5) { var bold = now - SQ.firedT > TN.cover.bold.after; act(g, 'out'); g.outT = rng(TN.cover.out) * (bold ? TN.cover.bold.out : 1); g.bursts = (Math.random() < 0.5 ? 2 : 1) + (bold ? TN.cover.bold.bursts : 0); g.blank = 0; } else { SQ.asked = now; g.hideT = rnd(0.3, 0.7); }
    },
    out: function (g, p, dt, dP) {
      var s = g.spot, now = RP.G.time; if (!s) return choose(g);
      g.outT -= dt; var there;
      if (s.low) { edge(g, s.px, s.pz, TN.step, dt, g.sees ? p.pos : SQ.pos); there = g.actT > 0.32; } else there = edge(g, s.px, s.pz, TN.step, dt, g.sees ? p.pos : SQ.pos) < 0.14 || g.stuckT > 0.4;
      if (there) {
        if (g.sees) { g.blank = 0; if (takeToken(g)) trigger(g, p, dP); else if (g.actT > 1.1) g.outT = 0; }
        else {
          g.blank += dt;
          // nobody there: a burst where he was last, to keep him down
          if (g.blank > 0.25 && now - SQ.t < 3.5 && now - SQ.t > 0.3 && g.keepDown !== false && takeToken(g)) { _v.copy(SQ.pos); _v.y += 1.15; if (W.los(g.pos.x, g.pos.y + 1.5, g.pos.z, SQ.pos.x, SQ.pos.y + 1.5, SQ.pos.z)) trigger(g, p, dP, _v); }
        }
      }
      if (g.outT <= 0 || g.bursts <= 0 || g.mag <= 0 || g.supp > TN.supp.duck || g.blank > 1.3) { act(g, 'back'); g.burst = 0; }
      if (g.blocked > 0.6) { g.blocked = 0; s.pt.bad = now + 5; choose(g); }
    },
    back: function (g, p, dt) {
      var s = g.spot; if (!s) return choose(g);
      g.crouch = s.low ? 1 : 0; g.actor._up = s.low ? 'holdRifle' : 'aimIdle';
      if (edge(g, s.hx, s.hz, TN.step + 0.3, dt, SQ.pos) < 0.15 || g.actT > 0.9) { act(g, 'hide'); g.hideT = rng(TN.cover.hide) * (1.35 - g.ty.aggr * 0.5) * TN.fire.pace[level()] * (RP.G.time - SQ.firedT > TN.cover.bold.after ? TN.cover.bold.hide : 1); dropToken(g); if (g.blank > 1.2 && RP.G.time - SQ.t > 2) g.coverT = Math.min(g.coverT, 0.5); }
    },
    // nothing to hide behind: fire, step aside, fire
    open: function (g, p, dt, dP) {
      if (g.coverT <= 0) { choose(g); if (g.act !== 'open') return; }
      if (reloading(g, dt, false)) { side(g, p, dt, 1.6, -0.4); return; }
      if (!g.sees) { if (g.actT > 0.8 && !there(g, 2.5)) return act(g, 'advance'); halt(g, dt); faceTo(g, SQ.pos, dt, 6); return; }
      var firing = takeToken(g); if (firing) trigger(g, p, dP);
      if (firing && g.burst > 0) { halt(g, dt, 12); faceTo(g, p.pos, dt, 9); } else side(g, p, dt, 1.5, dP < gunOf(g).d[0] ? -0.7 : dP > gunOf(g).d[1] ? 0.6 : 0);
    },
    // toward where they last had you, gun low, until there is something to shoot at or to stand behind
    advance: function (g, p, dt, dP) {
      if (g.sees) { act(g, 'open'); g.coverT = Math.min(g.coverT, 0.25); return; }
      if (g.coverT <= 0) { choose(g); if (g.act !== 'advance') return; }
      var d = flat(g.pos, SQ.pos), far = d > 16; g.running = true; g.actor._up = far ? 'sprintRifle' : 'holdRifle';
      if (d < 3.5 && !there(g, 4) && !(g.stakeT > RP.G.time)) { g.stakeT = RP.G.time + 1.5; if (cutOff(g) && (g.stake = stakeOut(g))) { g.path = null; return act(g, 'stake'); } }
      if (d < 2.2 && there(g, 2.2)) { g.running = false; halt(g, dt); g.actor._up = 'aimIdle'; g.yaw += dt * 1.4; return; }
      walk(g, SQ.pos.x, SQ.pos.z, far ? TN.rush : 3.4, dt); if (g.stuckT > 2) { g.stuckT = 0; g.path = null; act(g, 'open'); g.coverT = 0.3; }
    },
    // a wall between you: he has backed off to where he will see a head come up over it, and waits there with the gun raised
    stake: function (g, p, dt) {
      var s = g.stake;
      if (g.sees || !s || g.actT > 9 || g.coverT < -12 || Math.hypot(SQ.pos.x - s.kx, SQ.pos.z - s.kz) > 2.5) { g.stake = null; g.stakeT = RP.G.time + 5; act(g, g.sees ? 'open' : 'advance'); g.coverT = rnd(0.6, 1.2); return; }
      g.actor._up = 'aimIdle'; if (reloading(g, dt, true)) return;
      if (Math.hypot(s.x - g.pos.x, s.z - g.pos.z) > 0.5 && g.stuckT < 1) walk(g, s.x, s.z, 2.4, dt, SQ.pos); else { halt(g, dt); faceTo(g, SQ.pos, dt, 6); }
    },
    // comes at you, firing as he walks
    push: function (g, p, dt, dP) {
      g.pushT -= dt; var K = g.sees ? p.pos : SQ.pos, d = flat(g.pos, K);
      if (g.pushT <= 0 || d < (g.type === 'shotgunner' ? 4 : 5.5) || g.hp < g.maxHp * 0.35 || g.stuckT > 1.2 || g.supp > 0.95) { if (!g.sees && d < 6) { g.blank = 0; act(g, 'advance'); g.coverT = 1.5; } else { act(g, 'open'); g.coverT = g.sees && dP < 9 ? rnd(0.8, 1.6) : 0; } return; }
      if (reloading(g, dt, false)) { g.pushT = 0; return; }
      walk(g, K.x, K.z, g.sees ? TN.push : 3.6, dt, g.sees || d < 8 ? K : null);
      if (g.sees && takeToken(g)) trigger(g, p, dP);
    }
  };
  // a step to one side, and nearer (+) or back (-)
  function side(g, p, dt, speed, ahead) {
    var K = g.sees ? p.pos : SQ.pos, dx = K.x - g.pos.x, dz = K.z - g.pos.z, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    g.strafeT -= dt;
    if (g.strafeT <= 0 || g.stuckT > 0.5) {
      g.strafeDir = g.stuckT > 0.5 ? -(g.strafeDir || 1) : Math.random() < 0.5 ? 1 : -1; g.strafeT = rnd(1, 2.4);
      if (!(g.stuckT > 0.5)) for (var i = 0, near = TN.cover.apart; i < SQ.men.length; i++) {   // away from whoever stands closest, so they spread out
        var o = SQ.men[i], ox = o.pos.x - g.pos.x, oz = o.pos.z - g.pos.z, od = Math.hypot(ox, oz); if (o !== g && od < near) { near = od; g.strafeDir = oz * dx - ox * dz > 0 ? -1 : 1; }
      }
      g.stuckT = 0;
    }
    var mx = -dz * g.strafeDir + dx * ahead, mz = dx * g.strafeDir + dz * ahead, L = Math.hypot(mx, mz) || 1; mx /= L; mz /= L;
    if (!W.navOk(g.pos.x + mx * 0.9, g.pos.z + mz * 0.9)) { g.strafeDir = -g.strafeDir; halt(g, dt); } else moveBody(g, mx, mz, speed, dt, false);   // (not off the edge of a quay or a terrace)
    faceTo(g, K, dt, 8);
  }
  function blindFire(g, p, dP, dt) {
    g.blindT -= dt; if (g.blindT > 0 || g.fireCd > 0 || g.mag <= 0) return;
    var mz = muzzleOf(g).clone(), d = g.def; _v.set(SQ.pos.x + rnd(-1.3, 1.3), SQ.pos.y + rnd(0.6, 2.2), SQ.pos.z + rnd(-1.3, 1.3)); var eye = shotFrom(g, true).clone(), dir = _v.sub(eye).normalize().clone();
    g.mag--; g.blindN--; g.fireCd = Math.max(60 / d.rpm, 0.09); if (g.blindN <= 0) { g.fireCd = 0.6; dropToken(g); }
    RP.Combat.fire(g, eye, dir, d, { spread: 2.5, dmgMul: TN.fire.dmg * 0.7, muzzle: mz }); RP.FX.muzzle(mz, dir, !!d.pellets); RP.Audio.shot(d.snd, mz.clone(), { by: g }); g.actor.playUpper('fire', { fade: 0.03, speed: 1.3 });
  }

  // the marksman keeps to his post: a glint and a rising note before each round
  function snipe(g, p, dt, dP) {
    var now = RP.G.time, S = g.snipe || (g.snipe = { t: rnd(1.2, 1.8) }); g.actor._up = 'aimIdle';
    if (flat(g.pos, g.post) > 0.6 && (g.came || !g.sees) && g.stuckT < 1) { walk(g, g.post.x, g.post.z, g.came ? TN.run : 2.4, dt); return; }
    g.came = false;
    halt(g, dt); faceTo(g, g.sees ? p.pos : SQ.pos, dt, 5);
    if (reloading(g, dt, !g.sees)) { S.t = 1.4; glint(g, 0); return; }
    if (g.supp > 0.7) { g.crouch = 1; S.t = Math.max(S.t, 1.2); glint(g, 0); return; }
    if (!g.sees || g.fireCd > 0) { S.t = Math.max(S.t, g.sees ? 0.85 : 1.1); glint(g, 0); return; }
    if (friendInLine(g, p.pos.x, p.pos.z)) { S.t = Math.max(S.t, 0.85); glint(g, 0); return; }
    S.t -= dt; if (S.t < 0.8 && S.t + dt >= 0.8) { RP.Audio.glint(g.pos); if (Math.random() < 0.4) say(g, 'line'); }
    glint(g, S.t < 0.8 ? 1 - S.t / 0.8 : 0);
    if (S.t > 0) return;
    // where you are when he fires, less sure the faster you go: stop and he has you, sprint or roll and he misses
    parts(p); _to.copy(g.seesChest ? _ch : _hd); var hit = 1.06 * g.ty.acc * RP.diff().acc * (p.vehicle ? 0.4 : p.speed > 5 ? 0.35 : p.speed > 2.5 ? 0.6 : p.speed > 0.6 ? 0.8 : 1) * (p.state === 'roll' || p.state === 'dodge' ? 0 : p.state === 'ragdoll' || p.state === 'getup' ? TN.fire.down : 1) * (p.state === 'cover' ? behind(p) * 1.2 : 1);
    if (Math.random() >= hit) { var sx = p.pos.z - g.pos.z, sz = g.pos.x - p.pos.x, sl = Math.hypot(sx, sz) || 1, o = rnd(0.45, 0.9) * (Math.random() < 0.5 ? 1 : -1); _to.x += sx / sl * o; _to.z += sz / sl * o; _to.y += rnd(-0.1, 0.4); }
    var mz = muzzleOf(g).clone(), eye = shotFrom(g).clone(), dir = _to.clone().sub(eye).normalize(); g.mag--; S.t = 0.85; g.fireCd = rng(gunOf(g).pause) * TN.fire.pace[level()]; glint(g, 0);
    RP.Combat.fire(g, eye, dir, g.def, { spread: 0.05, dmgMul: gunOf(g).dmg || TN.fire.dmg, muzzle: mz }); RP.FX.muzzle(mz, dir, true); RP.Audio.shot(g.def.snd, mz.clone(), { by: g }); g.actor.playUpper('fire', { fade: 0.03, speed: 1.2 }); g.actor.playUpper('boltCycle', { fade: 0.1, speed: 1 });
    RP.after(0.45, function () { if (g.alive) RP.Audio.mech('bolt', g.pos); });
  }
  var glintTex = null;
  function glint(g, k) {
    if (!g.glint) {
      if (!k || !g.model) return;
      if (!glintTex) {   // a scope catching the sun: a hard bright core, a glow, and a star of four thin rays
        var c = document.createElement('canvas'), n = 128, h = n / 2; c.width = c.height = n; var x = c.getContext('2d'), gr = x.createRadialGradient(h, h, 0, h, h, h);
        [[0, 1], [0.1, 1], [0.2, 0.5], [0.5, 0.13], [1, 0]].forEach(function (q) { gr.addColorStop(q[0], 'rgba(255,248,228,' + q[1] + ')'); }); x.fillStyle = gr; x.fillRect(0, 0, n, n);
        [[h, 2.4, 1], [2, h * 0.7, 0]].forEach(function (q) { var w = q[2] ? h : q[1], t = 2.2, g2 = q[2] ? x.createLinearGradient(h - w, 0, h + w, 0) : x.createLinearGradient(0, h - w, 0, h + w); g2.addColorStop(0, 'rgba(255,250,235,0)'); g2.addColorStop(0.5, 'rgba(255,250,235,1)'); g2.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = g2; if (q[2]) x.fillRect(h - w, h - t, 2 * w, 2 * t); else x.fillRect(h - t, h - w, 2 * t, 2 * w); });
        glintTex = new T.CanvasTexture(c); glintTex.colorSpace = T.SRGBColorSpace;
      }
      var s = g.glint = new T.Sprite(new T.SpriteMaterial({ map: glintTex, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); g.model.add(s); s.position.copy(g.model.userData.muzzle.position); s.position.y += 0.05; s.position.z -= 0.25;
    }
    g.glint.visible = k > 0; if (k > 0) { var d = g.pos.distanceTo(RP.R.camera.position), z = (0.25 + 0.75 * k) * Math.max(0.6, d * 0.085); g.glint.scale.set(z, z, 1); g.glint.material.opacity = 0.35 + 0.65 * k; }
  }

  // ------------------------------------------------------------------ grenades, theirs and yours
  var _g0 = new T.Vector3();
  // the throw that lands by the squad's idea of where you are, or null when something is in its way
  function arc(g) {
    var K = SQ.pos, f = _g0.set(g.pos.x + Math.sin(g.yaw) * 0.2, g.pos.y + 1.75, g.pos.z + Math.cos(g.yaw) * 0.2), dx = K.x - f.x, dz = K.z - f.z, L = Math.hypot(dx, dz), tf = Math.max(0.75, L / 12.5), n = 9, v = new T.Vector3(dx / tf, (K.y + 0.2 - f.y + 4.9 * tf * tf) / tf, dz / tf);
    var ax = f.x, ay = f.y, az = f.z;
    for (var i = 1; i <= n; i++) { var u = tf * i / n * (i === n ? 0.94 : 1), x = f.x + v.x * u, y = f.y + v.y * u - 4.9 * u * u, z = f.z + v.z * u; if (!W.los(ax, ay, az, x, y, z)) return null; ax = x; ay = y; az = z; }
    return { from: f.clone(), v: v };
  }
  function lob(men) {
    var now = RP.G.time, R = TN.nade.range; SQ.nadeT = now + 2.5;       // (nobody can now: ask again shortly)
    if (men.some(function (o) { return flat(o.pos, SQ.pos) < 5.5; })) return;
    for (var i = 0; i < men.length; i++) {
      var g = men[i], d = flat(g.pos, SQ.pos); if (!(g.grenades > 0) || g.react > 0 || g.stagger > 0 || g.throwT > 0 || g.reloadT > 0 || g.blow || d < R[0] || d > R[1] || (g.act !== 'hide' && g.act !== 'open')) continue;
      var a = arc(g); if (!a) continue;
      g.grenades--; g.throwT = 0.85; SQ.nadeT = now + rng(TN.nade.wait) * TN.fire.pace[level()]; SQ.campT = now; say(g, 'nade'); dropToken(g);
      g.actor.playUpper('throw', { speed: 1.2 }); g.actor.holdLeft('frag'); RP.Audio.mech('pin', g.pos);
      RP.after(0.47, function () { g.actor.holdLeft(null); if (g.alive && !g.down && !(g.stagger > 0)) RP.Combat.throwProj('frag', g, a.from, a.v, WP.DEFS.frag); });
      return;
    }
  }
  // a car on fire near here whose tank will not last (vehicles.js: v.fuse), or null
  function burning(x, y, z, r) {
    for (var i = 0, L = RP.Vehicles.list; i < L.length; i++) { var v = L[i]; if (v.fuse != null && !v.burnt && !v.gone && Math.abs(v.pos.y - y) < 3 && Math.hypot(v.pos.x - x, v.pos.z - z) < r) return v; }
    return null;
  }
  // He runs from (x, z): straight off if there is a way, else as near to that as there is one (on the coast road that is along
  // the road, and not at the wall). far: how many metres, sec: for how long at most
  function runFrom(g, x, z, far, sec) {
    var a0 = Math.atan2(g.pos.z - z, g.pos.x - x), i, j, a, tx, tz, way, len;
    for (i = 0; i < 11; i++) {
      a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4; tx = g.pos.x + Math.cos(a) * far; tz = g.pos.z + Math.sin(a) * far;
      if (!W.navOk(tx, tz) || !(way = W.path(g.pos.x, g.pos.z, tx, tz, 400, g.pos.y))) continue;
      for (len = 0, j = 1; j < way.length; j++) len += flat(way[j], way[j - 1]); if (len > far * 1.4 + 1) continue;
      release(g); g.fleeT = sec; g.fleeX = tx; g.fleeZ = tz; g.path = null; g.act = null; g.throwT = 0; g.blow = null; return true;
    }
    return false;
  }
  // a live grenade at his feet, a car about to go up, or one coming at him: he runs from it
  function danger(g, p) {
    var L = RP.Combat.projs, i, best = null;
    for (i = 0; i < L.length; i++) { var q = L[i]; if (q === g.fled || q.owner === g || (q.kind !== 'frag' && !(q.kind === 'sticky' && q.stuck)) || q.t < 0.45) continue; if (Math.hypot(q.p.x - g.pos.x, q.p.z - g.pos.z) < TN.nade.flee && Math.abs(q.p.y - g.pos.y) < 2.5 && (g.state === 'combat' || W.los(g.pos.x, g.pos.y + 1.5, g.pos.z, q.p.x, q.p.y + 0.1, q.p.z))) { best = q; break; } }
    // (it takes him a moment to see what has landed there)
    if (best && g.nadeQ !== best) { g.nadeQ = best; g.nadeSee = RP.G.time + rng(TN.nade.see); } if (best && RP.G.time < g.nadeSee) best = null;
    if (best) {
      g.fled = best; if (runFrom(g, best.p.x, best.p.z, 6.5, rnd(1.5, 2.1)) && Math.random() < 0.7) say(g, 'nadeIn');
      if (g.state !== 'combat' && best.owner === p) { guess(p.pos, 5); rouse(g, 0.3); alarm(g, TN.call); }
      return;
    }
    if (g.fleeT > 0) return; var v = burning(g.pos.x, g.pos.y, g.pos.z, TN.hot.near), now = RP.G.time, x, z;
    if (v && g.hotCar !== v) { g.hotCar = v; g.hotT = now + rng(TN.hot.see); }
    if (v && now > g.hotT) { g.hotT = now + 1.5; if (runFrom(g, v.pos.x, v.pos.z, Math.max(3, TN.hot.far - Math.hypot(v.pos.x - g.pos.x, v.pos.z - g.pos.z)), 3)) { if (Math.random() < 0.6) say(g, 'hot'); return; } }
    v = p.vehicle; if (!v || Math.abs(v.v) < 6) return;
    var fx = Math.sin(v.yaw) * Math.sign(v.v), fz = Math.cos(v.yaw) * Math.sign(v.v), dx = g.pos.x - v.pos.x, dz = g.pos.z - v.pos.z, t = dx * fx + dz * fz, off = dx * fz - dz * fx;
    if (t > 0 && t < Math.abs(v.v) * 1.1 + 3 && Math.abs(off) < 1.9 && Math.abs(g.pos.y - v.pos.y) < 2) { var sd = off >= 0 ? 1 : -1; for (i = 0; i < 2; i++, sd = -sd) { x = g.pos.x + fz * sd * 3; z = g.pos.z - fx * sd * 3; if (W.navOk(x, z)) { release(g); g.act = null; g.fleeT = 0.8; g.fleeX = x; g.fleeZ = z; g.path = null; break; } } }
  }

  // ==================================================================================== bare hands
  function bare(p) { return !p.vehicle && !!WP.DEFS[p.cur].melee; }
  function sling(g, on) {   // his gun on his back while he uses his fists
    if (!!g.slung === on || !g.model) return; g.slung = on;
    if (on) { g.actor.setBack(g.weapon); g.actor.hold(null); } else { g.actor.setBack(null); g.actor.hold(g.model); }
  }
  AI.sling = sling;
  function strike(g, name, left, next) {
    var B = TN.fist.blows[name], mv = RP.Chars.MOVES[name], wind = B.wind[next ? 1 : 0] * TN.fist.warn[level()];
    // t: -wind..0 while he draws it back (s), then along the clip; k: 0..1 how far it is to landing
    g.blow = { name: name, b: B, h: mv.hit[0], dur: mv.dur, sp: B.sp, t: -wind, wind: wind, k: 0, left: left || [], done: false };
    g.actor.move(name, { speed: B.sp, side: 1, wind: wind }); g.burst = 0; RP.Audio.mech('rustle', g.pos);
  }
  function blow(g, p, dt) {
    var b = g.blow, d = flat(g.pos, p.pos), eta = b.t < 0 ? -b.t + b.h / b.sp : (b.h - b.t) / b.sp; b.t = b.t < 0 ? Math.min(0, b.t + dt) : b.t + dt * b.sp;
    b.k = M.clamp(1 - eta / (b.wind + b.h / b.sp), 0, 1);
    if (eta > 0.16) faceTo(g, p.pos, dt, 8);        // he follows you until the blow is on its way; after that it goes where it was aimed, and a step aside beats it
    // (drawing back he only creeps nearer; the last step comes with the blow)
    if (eta > 0 && d > b.b.at) moveBody(g, Math.sin(g.yaw), Math.cos(g.yaw), Math.min(eta > 0.3 ? 1.2 : 4.2, (d - b.b.at) / Math.max(0.04, eta)), dt, false); else g.speed = M.approach(g.speed, 0, 14, dt);
    var s = g.actor.strikeAt || (g.actor.strikeAt = new T.Vector3()); if (b.name === 'jab' || b.name === 'cross') p.actor.head(s); else p.actor.chest(s);
    if (!b.swung && b.t >= 0) { b.swung = true; RP.Audio.mech('swing', g.pos); }
    if (!b.done && b.t >= b.h + 0.01) {
      b.done = true; p.countered = false;
      // stepped out of its way in time: he is past you and off his balance, and yours for a moment
      if (p.alive && p.state === 'dodge' && d < 3.4) { RP.Player.slipped(p, g); g.stagger = 0.45; g.openT = 0.95; b.left = []; }
      else if (p.alive && p.state !== 'roll' && p.state !== 'ragdoll' && p.state !== 'takedown' && d < b.b.reach + 0.35 && Math.abs(M.wrap(Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) - g.yaw)) < 0.85) {
        RP.Combat.melee(g, b.b.reach, 100, b.b.dmg * RP.diff().aggr, { knock: b.b.knock });
      }
    }
    if (b.t < b.dur * (b.left.length ? 0.72 : 1)) return;
    g.actor.strikeAt = null; g.blow = null; var next = b.left.shift();
    if (next && p.alive && d < 1.9 && p.state !== 'ragdoll') return strike(g, next, b.left, true);
    var R = TN.fist.rest[g.ty.kind] || TN.fist.rest.enforcer; g.meleeCd = rng(R) * TN.fist.pace[level()]; if (SQ.turn === g) { SQ.turn = null; SQ.turnGap = RP.G.time + rng(TN.fist.gap) * TN.fist.pace[level()]; }
  }
  function fists(g, p, dt, dP) {
    if (g.blow) { blow(g, p, dt); return true; }
    var F = TN.fist, now = RP.G.time, d = flat(g.pos, p.pos), even = Math.abs(g.pos.y - p.pos.y) < 1.1, up = p.alive && p.state !== 'ragdoll' && !p.vehicle;
    if (!SQ.brawl) {
      if (g.slung) sling(g, false);
      if (up && even && bare(p) && d < F.start && (g.sees || d < 2)) { SQ.brawl = now; SQ.turnGap = now + 0.35; SQ.farT = 0; say(g, 'brawl'); }
      else { if (up && even && g.sees && g.meleeCd <= 0 && d < (g.ty.stay ? 1.2 : 1.5)) { strike(g, 'gunWhip'); return true; } return false; }   // the butt of the gun for anybody that near
    }
    if (g.ty.stay || !even || d > (g.inFist ? 9 : 7)) { g.inFist = false; return false; }
    if (!g.inFist) { g.inFist = true; release(g); g.act = 'open'; g.coverT = 1; g.reloadT = 0; g.actor.reloadU = -1; }
    if (g.ty.kind === 'sentry') sling(g, true);
    g.actor._up = 'holdRifle';
    var mine = SQ.turn === g;
    if (mine && now > SQ.turnEnd) { SQ.turn = null; mine = false; SQ.turnGap = now + 0.2; g.meleeCd = 0.8; }
    if (!SQ.turn && up && now > SQ.turnGap && g.meleeCd <= 0) {   // his go, if nobody ready is nearer
      var first = true, i, o; for (i = 0; i < SQ.men.length; i++) { o = SQ.men[i]; if (o !== g && o.alive && o.inFist && !o.down && !(o.stagger > 0) && o.meleeCd <= 0 && flat(o.pos, p.pos) < d) { first = false; break; } }
      if (first) { SQ.turn = g; SQ.turnEnd = now + 3; mine = true; }
    }
    // a stall or a low wall between you: he comes round it, and if that is a long way he takes to his gun again
    if (up && !W.los(g.pos.x, g.pos.y + 0.55, g.pos.z, p.pos.x, p.pos.y + 0.55, p.pos.z)) {
      if (now > (g.roundT || 0)) { g.roundT = now + 1; var way = W.path(g.pos.x, g.pos.z, p.pos.x, p.pos.z, 900, g.pos.y), len = 0; for (var q = 1; way && q < way.length; q++) len += flat(way[q], way[q - 1]); g.round = !!way && len < 12; }
      if (!g.round) { if (mine) { SQ.turn = null; SQ.turnGap = now + 0.2; } g.meleeCd = 1.5; g.inFist = false; if (g.slung) sling(g, false); return false; }
      if (mine) SQ.turnEnd = now + 2;
      var to = goTo(g, p.pos.x, p.pos.z, dt); moveBody(g, to.dx, to.dz, 3, dt, false); faceTo(g, p.pos, dt, 8); return true;
    }
    if (mine) {
      if (d > 1.45) moveIn(g, p, d > 2.8 ? 3.4 : 2.4, dt); else { var C = F.combos[g.slung ? 'bare' : 'gun'], c = C[Math.floor(Math.random() * C.length)].slice(); strike(g, c.shift(), c); }
      return true;
    }
    ring(g, p, d, dt); return true;
  }
  function moveIn(g, p, speed, dt) { var dx = p.pos.x - g.pos.x, dz = p.pos.z - g.pos.z, L = Math.hypot(dx, dz) || 1; moveBody(g, dx / L, dz / L, speed, dt, false); faceTo(g, p.pos, dt, 9); }
  // waiting his turn: round you at a distance, spread out so that they stand on all sides
  function ring(g, p, d, dt) {
    var F = TN.fist, a = Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z), n = 0, push = 0;
    for (var i = 0; i < SQ.men.length; i++) { var o = SQ.men[i]; if (o === g || !o.inFist || !o.alive) continue; n++; var da = M.wrap(a - Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z)); if (Math.abs(da) < 1.3) push += (da >= 0 ? 1 : -1) * (1.3 - Math.abs(da)); }
    g.orbitT = (g.orbitT || 0) - dt; if (g.orbitT <= 0) { g.orbitT = rnd(1.4, 3.2); g.orbit = rnd(-0.35, 0.35); }
    var r = (n ? F.ring : F.solo) + (g.meleeCd > 0.6 ? 0.25 : 0), to = a + M.clamp(push * 0.8 + g.orbit, -0.9, 0.9) * 0.5, x = p.pos.x + Math.sin(to) * r, z = p.pos.z + Math.cos(to) * r, dx = x - g.pos.x, dz = z - g.pos.z, L = Math.hypot(dx, dz);
    if (L > 0.12 && W.navOk(g.pos.x + dx / L * 0.6, g.pos.z + dz / L * 0.6)) moveBody(g, dx / L, dz / L, Math.min(L > 1.6 ? 3 : 1.5, L * 2.6), dt, false); else halt(g, dt);
    faceTo(g, p.pos, dt, 8);
  }

  // ==================================================================================== hits
  var CALM = { idle: 1, patrol: 1, suspicious: 1 };
  AI.damage = function (g, amt, info) {
    info = info || {};
    if (g.seat) return RP.Pursuit.hurt(g, amt, info);
    if (!g.alive) { if (g.actor.rag && info.dir) RP.Rag.push(g.actor, info.dir.clone().multiplyScalar(info.force || 1), info.point); return; }
    if (g.ko) return;
    var from = info.from, p = RP.G.player, his = !!from && from.team === 'player', now = RP.G.time, blade = info.weapon && info.weapon.melee;
    // a suppressed round into somebody who has not noticed anything puts him down: the head, or the chest when he wears no armour
    if (info.bullet && his && info.weapon && info.weapon.suppressed && CALM[g.state] && (info.region === 'head' || (info.region === 'torso' && !(g.armour > 0)))) { g.hp = 0; g.quiet = true; return AI.kill(g, info); }
    if (info.melee && his && !g.down && !(p.counterT > 0 && p.countered) && meleeAway(g, p, info)) return;
    if (g.armour > 0 && info.region === 'torso') { var ab = Math.min(g.armour, amt * 0.5); g.armour -= ab; amt -= ab; }   // armour soaks half of a hit to the body
    g.hp -= amt;
    if (his) {
      if (g.state !== 'combat') { guess(from.pos, Math.min(6, flat(from.pos, g.pos) * 0.15)); rouse(g, rnd(0.3, 0.55)); alarm(g, TN.call); } else if (now - SQ.t > 1) guess(from.pos, 2);
      if (g.hp > 0) RP.Alert.level > 0 && RP.Alert.seen(from.pos);
    }
    if (info.dir) g.actor.flinch(-info.dir.x, -info.dir.z, Math.min(1.2, amt / 30));
    if (g.hp <= 0) return AI.kill(g, info);
    RP.Audio.hurt(g);
    // every hit spoils his next shot
    g.fireCd = Math.max(g.fireCd, 0.35); g.burst = 0; g.settle = 0; g.supp = Math.min(1.2, g.supp + 0.2);
    if (info.region === 'leg' && !g.ty.stay) g.limpT = 4;
    g.lately = (now - (g.latelyT || -9) < 1 ? g.lately : 0) + amt; g.latelyT = now;
    if (info.explosion || info.car || (info.melee && info.force > 2)) {
      g.blow = null; g.actor.strikeAt = null; release(g); g.actor._vel = new T.Vector3();
      RP.Rag.start(g.actor, info.dir ? info.dir.clone().multiplyScalar(info.force || 3).setY(info.explosion ? 3.5 : 1.2) : new T.Vector3(0, 1, 0), info.point); g.down = true; g.downT = 2 + Math.random() * 0.9; g.act = null; g.path = null; g.crouch = 0; RP.emit('guardFloored', g, info);
    } else if (info.melee) {
      var mv = his && p.melee ? p.melee.move : '', long = { jab: 0.3, cross: 0.38 }[mv] || 0.62;
      g.blows = lately(g) + 1; g.blowsT = now;
      if (g.blow && !g.blow.done && g.blow.k > TN.fist.sure && long < 0.5 && !(g.openT > 0)) return;       // his own is on its way: he takes this one and it comes all the same
      g.blow = null; g.actor.strikeAt = null; g.actor.endMove(/^(jab|cross|hook|kick|gunWhip|gunButt)$/); g.stagger = Math.max(g.stagger, long * (g.openT > 0 ? 1.4 : 1)); g.actor.playFull(long > 0.5 ? 'stagger' : mv === 'jab' ? 'hitHead' : 'hit', { fade: 0.05, speed: long > 0.5 ? 1.35 : 1.25 });
      if (info.dir) g.kb = { x: info.dir.x, z: info.dir.z, t: 0.16, v: 1.3 + (info.force || 1) * 1.1, hold: !!info.melee };   // (hold: he stays put for the frame the blow lands in, so that the held picture has the fist on him)
      // his go is over; while you are busy with him the next man steps in
      if (SQ.turn === g) SQ.turn = null;
      if (!SQ.turn) SQ.turnGap = SQ.men.some(function (o) { return o !== g && o.alive && o.inFist && !o.down && !(o.stagger > 0); }) ? Math.min(SQ.turnGap, now + 0.12) : now + 0.5;
      if (g.blows >= 3 && g.ty.kind !== 'sentry') { g.blows = 0; g.backT = 0.45; }      // the tougher ones get clear after three
    } else if (amt > 28 || g.lately > 45) { g.lately = 0; g.stagger = 0.5; g.actor.playFull('hit', { fade: 0.05 }); g.throwT = 0; }
    if (g.hp < g.maxHp * 0.38 && !g.hurtT && !g.ty.stay) { g.hurtT = now + 7; g.coverT = Math.min(g.coverT, 0.4); if (g.act === 'push') g.pushT = 0; if (!g.inFist) say(g, 'hurt'); }
  };
  function lately(g) { return RP.G.time - (g.blowsT || -9) < 2.5 ? g.blows || 0 : 0; }   // blows he has just taken, one after another
  // a blow he sees coming: blocked, or for the best of them slipped altogether
  function meleeAway(g, p, info) {
    if (g.stagger > 0 || g.blow || g.openT > 0 || g.state !== 'combat' || g.react > 0 || !p.melee || p.melee.move === 'uppercut' || p.melee.move === 'runPunch') return false;
    if (Math.abs(M.wrap(Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) - g.yaw)) > 1) return false;
    var r = Math.random(), hard = level() === 'hard' ? 1.25 : level() === 'easy' ? 0.5 : 1;
    if (g.ty.kind === 'elite' && r < 0.2 * hard) { g.stagger = 0; g.dodgeT = 0.42; info.stopped = 'dodge'; g.actor.move('dodge'); var s = Math.random() < 0.5 ? 1 : -1; g.kb = { x: Math.cos(g.yaw) * s, z: -Math.sin(g.yaw) * s, t: 0.34, v: 2.4 }; return true; }
    if (r > ((TN.fist.block[g.ty.kind] || 0) + TN.fist.wise * Math.min(3, lately(g))) * hard + (g.ty.kind === 'elite' ? 0.2 * hard : 0)) return false;
    g.blockT = 0.42; info.stopped = 'block'; g.hp -= Math.min(g.hp - 1, 3); g.actor.flinch(-info.dir.x, -info.dir.z, 0.35); g.meleeCd = 0.12; if (!SQ.turn || SQ.turn === g) { SQ.turn = g; SQ.turnEnd = RP.G.time + 1.6; }
    return true;
  }
  // those who see him go down, and those close by
  AI.fell = function (g, quiet) {
    var p = RP.G.player; if (!p) return;
    RP.G.guards.forEach(function (o) {
      if (o === g || !o.alive || o.down) return; var d = o.pos.distanceTo(g.pos); if (d > 34) return;
      if (!witness(o, g, d)) { if (!quiet && d < 22 && o.state === 'combat' && Math.random() < 0.3) say(o, 'down'); return; }
      // from further off a calm man isn't sure what he saw: he comes to look, and finds him
      if (d > TN.body.sure && CALM[o.state] && !(o.wary > RP.G.time)) { o.aware = Math.max(o.aware, 0.8); notice(o, g.pos, 0.8, true); return; }
      g.found = true; if (o.state !== 'combat') { guess(p.pos, Math.min(6, flat(p.pos, o.pos) * 0.2)); rouse(o, o.ty.react * RP.diff().react * 0.8 + rnd(0, 0.3)); alarm(o, TN.call); say(o, 'down'); } else if (Math.random() < 0.35) say(o, 'down');
    });
  };
  // a man being choked in front of somebody: he comes to see what is going on there
  AI.seized = function (g) {
    RP.G.guards.forEach(function (o) { if (o === g || !o.alive || o.down || !CALM[o.state]) return; var d = o.pos.distanceTo(g.pos); if (d < 22 && witness(o, g, d)) { o.aware = Math.max(o.aware, 0.8); notice(o, g.pos, 0.8); } });
  };
  function witness(o, g, d) {
    if (d < 3 && Math.abs(g.pos.y - o.pos.y) < 2) return true;
    return Math.abs(M.wrap(Math.atan2(g.pos.x - o.pos.x, g.pos.z - o.pos.z) - o.yaw)) / D2R < o.ty.fov / 2 && W.los(o.pos.x, o.pos.y + 1.6, o.pos.z, g.pos.x, g.pos.y + 1.2, g.pos.z);
  }

  // ==================================================================================== each step
  function combat(g, p, dt, dP) {
    g.actT += dt; g.coverT -= dt; g.running = false; g.crouch = 0; g.actor._up = 'aimIdle';
    g.settle = g.sees ? Math.min(1, g.settle + dt * 1.6) : Math.max(0, g.settle - dt * 2);
    if (!p.alive) { halt(g, dt); g.actor._up = 'holdRifle'; if (g.slung) sling(g, false); g.blow = null; g.actor.strikeAt = null; if (!SQ.over && g.react <= 0) { SQ.over = true; say(g, 'won'); } return; }
    if (g.react > 0) {
      g.react -= dt; halt(g, dt); faceTo(g, SQ.pos, dt, 5.5); if (g.react > 0) return;
      // over the surprise: whoever has you in view and may fire does so from where he stands, then looks for cover
      if (g.sees && !g.ty.stay && dP < gunOf(g).d[2] && freeToken(g)) { act(g, 'open'); g.coverT = rnd(1, 1.9); } else g.coverT = 0;
      return;
    }
    if (g.throwT > 0) { g.throwT -= dt; halt(g, dt); faceTo(g, SQ.pos, dt, 8); g.actor._up = 'holdRifle'; return; }
    if (g.lift) { moveBody(g, 0, 0, 0, dt, false); return; }   // (climbing out of a gap)
    if (g.backT > 0) { g.backT -= dt; moveBody(g, -Math.sin(g.yaw), -Math.cos(g.yaw), 2.6, dt, false); return; }
    if (fists(g, p, dt, dP)) return;
    if (g.ty.stay) return snipe(g, p, dt, dP);
    if (!ACT[g.act]) { choose(g); if (!ACT[g.act]) return; }
    ACT[g.act](g, p, dt, dP);
  }
  AI.step = function (dt) {
    var p = RP.G.player, L = RP.G.guards, now = RP.G.time, i, g; if (!p) return; picks = 0; if (p.alive) SQ.over = false;
    SQ.tok = 0; for (i = 0; i < L.length; i++) if (L[i].alive && L[i].token) SQ.tok++;
    squad(p, dt);
    for (i = 0; i < L.length; i++) {
      g = L[i]; if (!g.alive || g.seat) continue;   // (sitting in a car: pursuit.js)
      if (g.down) {   // knocked over: he lies until he has come to rest, then gets up
        g.lift = null; g.downT -= dt; if (g.actor.rag) g.pos.set(g.actor.rag.p.pelvis.x, g.pos.y, g.actor.rag.p.pelvis.z);
        if (g.downT > 0 || !RP.Rag.settled(g.actor)) continue;
        var r = RP.Rag.release(g.actor); g.pos.set(r.x, W.ground(r.x, r.z, g.pos.y + 1).y, r.z); g.yaw = r.yaw; g.actor.move('getUp'); g.down = false; g.stagger = 1; g.speed = 0; if (g.state !== 'combat') { guess(p.pos, 4); rouse(g, 0.3); alarm(g, TN.call); }
      }
      if (g.outT > 0) { g.outT -= dt; g.speed = 0; continue; }   // (still climbing out of a car)
      g.think -= dt; g.fireCd -= dt; g.meleeCd -= dt; g.stagger = Math.max(0, g.stagger - dt); g.dodgeT = Math.max(0, g.dodgeT - dt); g.blockT = Math.max(0, g.blockT - dt); g.openT = Math.max(0, g.openT - dt); g.limpT = Math.max(0, g.limpT - dt); g.supp = Math.max(0, g.supp - TN.supp.fall * dt);
      var dP = g.pos.distanceTo(p.pos); g.close = g.sees && dP < TN.fire.close;   // (right in front of you nobody waits for a turn)
      if (g.brain) { if (!(g.stagger > 0)) g.brain(g, dt); continue; }   // (one with orders of his own, tail.js: he watches, and never fights)
      if (g.think <= 0) {
        var per = dP > 70 && g.state !== 'combat' ? TN.thinkFar : TN.think; g.think += per; if (g.think < -per) g.think = 0;
        look(g, p, per); hear(g, p); danger(g, p);
        if (g.state !== 'combat' && dP < 90) bodies(g, per);
        if (g.act === 'hide') { parts(p); g.exposed = g.sees && W.los(_hd.x, _hd.y, _hd.z, g.pos.x, g.pos.y + (g.spot && g.spot.low ? 0.6 : 1.1), g.pos.z); }
      }
      if (g.shoutT > 0 && (g.shoutT -= dt) <= 0) shout(g);
      if (g.toldT > 0 && (g.toldT -= dt) <= 0) told(g);
      if (g.callT > 0) { if (RP.Alert.level > 0) { g.callT = 0; g.react = Math.min(g.react, 0.4); } else if (!(g.stagger > 0) && p.alive && (g.callT -= dt) <= 0) { g.callT = 0; say(g, 'callin'); RP.Alert.spotted(g); g.shoutT = 0.25; } }
      // too long with the right to fire while others wait for it
      if (g.token && (g.state !== 'combat' || (now - g.tokT > TN.fire.hold && now - SQ.asked < 0.5 && g.burst <= 0))) dropToken(g);
      if (g.kb && g.kb.hold) g.kb.hold = false;
      else if (g.kb) { W.move(g.pos, g.kb.x * g.kb.v * dt, g.kb.z * g.kb.v * dt, g.radius, 1.7); if ((g.kb.t -= dt) <= 0) g.kb = null; }
      if (g.stagger > 0 || g.dodgeT > 0) { g.speed = M.approach(g.speed, 0, 10, dt); continue; }
      if (g.fleeT > 0) { g.fleeT -= dt; g.running = true; g.crouch = 0; g.actor._up = 'sprintRifle'; if (walk(g, g.fleeX, g.fleeZ, TN.rush, dt) < 0.6) g.fleeT = 0; if (g.fleeT <= 0) { g.path = null; g.coverT = 0; } continue; }
      if (g.state === 'combat') combat(g, p, dt, dP);
      else if (g.state === 'suspicious') suspicious(g, dt);
      else if (g.state === 'search') search(g, dt);
      else calm(g, dt);
    }
  };

  // ==================================================================================== drawn, each frame
  var _fc = new T.Vector3(), _fp = new T.Vector3();
  AI.frameGuards = function (dt) {
    var p = RP.G.player;
    RP.G.guards.forEach(function (g) {
      if (g.seat) return RP.Pursuit.frame(g, dt);
      var a = g.actor; if (RP.Rag.atRest(a)) return;   // a body lying still stays as it was last posed
      if (a.way) { if (a.rag || !g.alive || g.down) RP.Aboard.stop(a); else if (RP.Aboard.moving(a, dt)) return; }
      a.root.position.copy(g.rpos || g.pos); a.root.rotation.y = g.ryaw != null ? g.ryaw : g.yaw;
      if (!g.alive || g.down) { if (a.rag || a.dead || g.ko) a.update(dt); return; }
      var hot = g.state === 'combat', fist = hot && g.slung, up = a._up || 'holdRifle', aim, low = g.crouch && g.speed < 0.3, blind = hot && g.blindN > 0 && g.act === 'hide';
      if (g.blockT > 0 && !fist) up = 'sprintRifle';                       // the gun held across to take a blow
      // a pistol is carried ready in one hand until there is trouble
      if (g.def.oneHand) up = /aim/i.test(up) ? 'aimPistol' : g.state === 'idle' || g.state === 'patrol' ? 'readyPistol' : 'holdPistol';
      a.setUpper(fist || g.brain ? null : up, 0.22);
      if (fist && !a.moveOf('guard')) a.move('guard', { stack: true, w: 1 }); else if (!fist && a.moveOf('guard')) a.endMove('guard');
      if (blind && !a.moveOf('blindFire')) a.move('blindFire', { stack: true }); else if (!blind && a.moveOf('blindFire')) a.endMove('blindFire');
      var faced = (hot && !g.running) || (g.state !== 'idle' && g.state !== 'patrol' && up === 'aimIdle'); aim = !fist && /^aim/.test(up);
      a.setIdle(low ? 'hide' : g.pose || null);
      a.drive({ speed: g.speed, dir: M.wrap(g.moveYaw - g.yaw), strafe: hot && !g.running ? 1 : 0, ready: faced ? 1 : 0, stealth: g.crouch || 0, sprint: g.running && g.speed > 4.9 ? 1 : 0, turnRate: 0 });
      if (hot && p) {
        a.chest(_fc); if (g.sees) p.actor.chest(_fp); else { _fp.copy(SQ.pos); _fp.y += 1.2; }
        var pitch = M.clamp(Math.atan2(_fp.y - _fc.y, Math.max(0.5, Math.hypot(_fp.x - _fc.x, _fp.z - _fc.z))), -0.9, 0.9);
        a.setAim(aim || fist ? pitch : 0, 0); a.weaponAim = aim ? 1 : 0; a.weaponPitch = pitch;
      } else { a.setAim(0, g.gaze || 0); a.weaponAim = 0; a.weaponPitch = 0; }
      a.update(dt);
    });
  };

  // ==================================================================================== coming in
  // More men never appear in view: each starts at a place near `spot` that you and the camera cannot see, no nearer than 14 m, with a
  // way to it, and runs in from there. (Nowhere like that: at the spot itself.)
  AI.arrive = function (type, spot, opts) {
    var p = RP.G.player, at = wayIn(spot, p);
    var g = AI.spawnGuard(type, at || spot, opts); g.came = !!at; if (opts && opts.post) { g.post.x = spot.x; g.post.z = spot.z; }   // (post: he goes to his place first, whatever he sees on the way)
    if (at && spot.yaw == null) g.yaw = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z);
    AI.alertGuard(g, p.pos, false); g.react = rnd(0.05, at ? 0.9 : 0.6) * RP.diff().react; return g;
  };
  function wayIn(spot, p) {
    var N = W.nav, cam = RP.R.camera.position, now = RP.G.time, y0 = spot.y != null ? spot.y : W.terrainH(spot.x, spot.z), list = [], c, y, i, k; if (!N) return null;
    SQ.ways = SQ.ways.filter(function (w) { return now - w.t < 6 && now >= w.t; });
    // never from behind you: they come from the side their place is on
    var far = Math.hypot(spot.x - p.pos.x, spot.z - p.pos.z), a0 = Math.atan2(spot.x - p.pos.x, spot.z - p.pos.z);
    var ey = p.pos.y + 1.6, seen = function (x, z, y) { return W.los(p.pos.x, ey, p.pos.z, x, y + 1.7, z) || W.los(p.pos.x, ey, p.pos.z, x, y + 0.8, z) || W.los(cam.x, cam.y, cam.z, x, y + 1.7, z) || W.los(cam.x, cam.y, cam.z, x, y + 0.8, z); };
    for (var r = 5; r <= 34; r += 4) for (k = 0; k < 12; k++) {
      var a = k * 0.5236 + r, x = spot.x + Math.cos(a) * r, z = spot.z + Math.sin(a) * r; c = W.navCell(x, z); if (c < 0 || !N.ok[c]) continue;
      y = N.h[c]; if (Math.abs(y - y0) > 5.5) continue;
      var d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d < 14 || (far > 8 && d < 40 && Math.abs(M.wrap(Math.atan2(x - p.pos.x, z - p.pos.z) - a0)) > 1.2)) continue;
      if (SQ.ways.some(function (w) { return Math.hypot(w.x - x, w.z - z) < 1.6; })) continue;
      list.push({ x: x, z: z, y: y, s: r + (d < 24 ? (24 - d) * 0.8 : 0) + Math.random() * 5 });
    }
    list.sort(function (a, b) { return a.s - b.s; });
    for (i = 0, k = 0; i < list.length && k < 4; i++) {
      var q = list[i]; if (seen(q.x, q.z, q.y)) continue; k++;
      var path = W.path(q.x, q.z, spot.x, spot.z, 2600, q.y), len = 0; if (!path) continue;
      for (var j = 1; j < path.length; j++) len += flat(path[j], path[j - 1]);
      if (len < 62) { SQ.ways.push({ x: q.x, z: q.z, t: now }); return { x: q.x, z: q.z, y: q.y, yaw: Math.atan2(spot.x - q.x, spot.z - q.z) }; }
    }
    return null;
  }
  AI.wayIn = wayIn;
})();
