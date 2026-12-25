/*
 * The villain's guards, the alert level, and the civilians (RP.AI, RP.Alert).
 *
 * This file has the people: the guards' types, how they arrive, move, speak, fall and are drawn, the civilians, and the
 * alert level. What a guard sees, hears, knows and decides, and how he takes a hit, is in guards.js, which loads after it.
 *
 * Alert level (replaces a police "wanted" level): 0..5 tiers. Called in -> 1; kills and time in combat raise it;
 * each tier brings more and tougher guards in from out of sight, with radio chatter. Break line of sight and stay
 * out of the search circle long enough and it drops a tier at a time.
 *
 * Civilians can't be hurt: gunfire or explosions near them, or a gun pointed at them, make them run and cower.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, WP = RP.Weapons;
  var AI = RP.AI = { _uid: 0 };
  var TYPES = {
    sentry:   { kind: 'sentry', hp: 80, armour: 0, acc: 0.42, react: 0.9, aggr: 0.35, coord: 0.2, weapon: 'vespa', sight: 34, fov: 110, name: 'Sentry' },
    enforcer: { kind: 'enforcer', hp: 100, armour: 30, acc: 0.55, react: 0.65, aggr: 0.7, coord: 0.6, weapon: 'tern', sight: 40, fov: 120, name: 'Enforcer', grenades: 1 },
    shotgunner: { kind: 'enforcer', hp: 110, armour: 30, acc: 0.6, react: 0.6, aggr: 0.9, coord: 0.5, weapon: 'breaker', sight: 30, fov: 120, name: 'Enforcer', grenades: 1 },
    elite:    { kind: 'elite', hp: 120, armour: 50, acc: 0.68, react: 0.45, aggr: 0.8, coord: 0.9, weapon: 'gale', sight: 46, fov: 130, name: 'Elite', grenades: 2 },
    gunner:   { kind: 'elite', hp: 140, armour: 60, acc: 0.5, react: 0.55, aggr: 0.6, coord: 0.7, weapon: 'mauler', sight: 46, fov: 120, name: 'Elite', grenades: 1 },
    marksman: { kind: 'marksman', hp: 80, armour: 0, acc: 0.8, react: 0.8, aggr: 0.2, coord: 0.4, weapon: 'longreach', sight: 90, fov: 80, name: 'Marksman', stay: true }
  };
  AI.TYPES = TYPES;
  // what they call out: every decision that matters to you is said aloud. (A new line needs its Spanish in es.js.)
  var LINES = {
    spot: ['Intruder! By the {p}!', 'Contact, contact!', 'Hey! Stop right there!', 'Over there! By the {p}!'],
    again: ['There they are!', 'Found them! By the {p}!', 'Got eyes on them again!'],
    see: ['Who is that over there?', 'You there! Stay where you are.', 'Somebody by the {p}...'],
    hear: ['Did you hear that?', 'Something by the {p}...', 'Who\'s there?'],
    shots: ['Shots fired!', 'Somebody\'s shooting at us!', 'Where did that come from?'],
    going: ['Copy, on my way!', 'Hold on, I\'m coming!'],
    post: ['Copy. Watching this side.', 'Understood. Nobody gets past me.'],
    check: ['Going to take a look.', 'I\'ll check it out.', 'Hold on. Something moved.'],
    calm: ['Must have been nothing.', 'All quiet. Back to it.', 'Just the wind.'],
    lost: ['Lost visual.', 'Where did they go?', 'Spread out, find them.'],
    seek: ['Nothing here. Moving on.', 'Clear. Next one.', 'Come out. We know you\'re here.', 'Check behind everything.'],
    giveup: ['They\'re long gone.', 'Nobody here. Eyes open, everyone.'],
    body: ['Someone\'s down over there!', 'Hey, are you all right?', 'What happened to them?'],
    callin: ['Control, we have an intruder!', 'Control, we need people here!'],
    down: ['Man down!', 'We lost one!'],
    reload: ['Reloading!', 'Changing mag!', 'I\'m empty, cover me!'],
    nade: ['Grenade out!', 'Flush them!', 'Frag going over!'],
    nadeIn: ['Grenade! Move!', 'Get away from it!'],
    hot: ['It\'s going to blow! Get clear!', 'Away from the car, now!'],
    cover: ['Get to cover!', 'Stay behind something!'],
    flank: ['Moving round the side.', 'I\'ll go wide.', 'Keep them busy, I\'m going round.'],
    push: ['Moving up!', 'Pushing in!', 'Cover me, I\'m going in!'],
    hunt: ['They\'re hiding. Go in and get them.', 'Moving in. Watch the corners.'],
    pinned: ['I\'m pinned!', 'Keeping my head down!', 'They\'ve got my range!'],
    hurt: ['I\'m hit!', 'I\'m hurt, falling back!'],
    brawl: ['Fists? Fine by me.', 'Come on, then!', 'No gun? Bad idea.'],
    line: ['Lining up the shot.', 'I\'ve got them in my sights.'],
    won: ['They\'re down. It\'s over.', 'Got them. Call it in.'],
    // from one of their cars (pursuit.js)
    side: ['Bring us alongside!', 'Closer! Get me closer!', 'Hold it steady!'],
    ram: ['Into the wall with them!', 'Hang on to something!', 'Push them off the road!'],
    front: ['Get in front of them!', 'Cut them off!'],
    out: ['They\'ve stopped. Everybody out!', 'Out, out, out!'],
    hit: ['We\'re sliding!', 'Hold on!', 'I can\'t hold it!']
  };
  var RADIO = ['Control to all teams: intruder on the grounds.', 'All units, the {p}. Converge.', 'Bringing in the response team. Hold them there.', 'Send the elite squad. Now.', 'Every team we have, move. Do not let them reach the harbour.'];
  var RADIO_DOWN = ['Control: we have lost them. Search the area.', 'Control: sweep the area, stay sharp.', 'Control: all clear, back to posts.'];
  AI.line = function (key, g) {
    var l = LINES[key]; if (!l) return '';
    var s = l[Math.floor(Math.random() * l.length)];
    return RP.t(s, { p: RP.t(placeName(g ? g.pos : RP.G.player.pos)) });
  };
  function placeName(p) {
    var S = RP.map && RP.map.spots, best = 'town', bd = 1e9;
    var names = { piazza: 'piazza', steps: 'cathedral steps', marina: 'waterfront', harbour: 'harbour', villaTerrace: 'villa terrace', villaGate: 'villa gate', lemons: 'lemon terraces', mainStreet: 'main street', tower: 'watchtower', villaStudy: 'villa',
      tunnel1: 'first tunnel', belvedere: 'belvedere', terraces: 'lemon farm', coveBridge: 'viaduct', cove: 'cove', busStop: 'bus stop', tunnel2: 'second tunnel', bowlTop: 'top road', piazzetta: 'piazzetta', churchSquare: 'church square', bowlBeach: 'beach' };
    for (var k in names) { var s = S[k]; if (!s) continue; var d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; best = names[k]; } }
    return best;
  }
  AI.place = placeName;

  // ------------------------------------------------------------------ spawn
  // a spawn spot that a crate, a wall or a lamp post stands on is nudged to the nearest clear ground at the same height,
  // so nobody starts the mission wedged inside the scenery (and stuck there, or popping out of it on the first step)
  function clearSpot(spot, y) {
    if (!W.blocked(spot.x, y + 0.1, spot.z, TU.radius, 1.5)) return;
    for (var r = 0.35; r < 3; r += 0.35) for (var k = 0; k < 12; k++) {
      var a = k * Math.PI / 6, nx = spot.x + Math.cos(a) * r, nz = spot.z + Math.sin(a) * r, gy = W.ground(nx, nz, y + 0.5, 0.9).y;
      if (Math.abs(gy - y) < 0.45 && !W.blocked(nx, gy + 0.1, nz, TU.radius, 1.5)) { spot.x = nx; spot.z = nz; spot.y = gy; return; }
    }
  }
  // the height to stand at: street level, or the deck of a pier with only the sea bed under it (a guard posted there used to start under water)
  function street(x, z) { var h = W.terrainH(x, z); return W.ground(x, z, h < W.water ? W.water + 2.5 : h + 1.4).y; }
  AI.spawnGuard = function (type, spot, opts) {
    opts = opts || {};
    spot = { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw };
    var ty = TYPES[type] || TYPES.sentry, df = RP.diff();
    var a = RP.Chars.spawn(ty.kind);
    RP.R.scene.add(a.root);
    var y = spot.y != null ? spot.y : street(spot.x, spot.z)   /* street level, not a roof above it */;
    clearSpot(spot, y); if (spot.y != null) y = spot.y;
    var g = {
      actor: a, team: 'guard', type: type, ty: ty, alive: true, radius: TU.radius, pos: new T.Vector3(spot.x, y, spot.z), yaw: spot.yaw || 0, headMult: 4.6,
      hp: ty.hp * df.hp, maxHp: ty.hp * df.hp, armour: ty.armour, weapon: opts.weapon || ty.weapon, mag: 0, grenades: ty.grenades || 0,
      // where he is and what he is about: guards.js looks after all of this
      state: opts.patrol ? 'patrol' : 'idle', post: { x: spot.x, z: spot.z, yaw: spot.yaw || 0 }, patrol: opts.patrol || null, pi: 0, wait: Math.random() * 3,
      path: null, pathI: 0, pathT: 0, repath: 0, speed: 0, moveYaw: 0, stuckT: 0, gaze: 0, aware: 0, sees: false, holds: !!opts.holds, think: Math.random() * 0.3, lastSeen: null, lastSeenT: -99, wary: 0,
      act: null, actT: 0, role: 'hold', spot: null, coverT: 0, react: 0, crouch: 0, running: false, settle: 0, supp: 0, token: false, burst: 0, bursts: 0, fireCd: 0, reloadT: 0, strafeT: 0,
      meleeCd: 0, stagger: 0, dodgeT: 0, blockT: 0, openT: 0, limpT: 0, down: false, ko: false, found: false, barkT: -9
    };
    var d = WP.DEFS[g.weapon]; g.mag = d.mag; g.def = d; g.uid = ++AI._uid;
    var m = WP.model(g.weapon); a.hold(m); g.model = m;
    g.takeDamage = function (amt, info) { AI.damage(g, amt, info); };
    a.root.position.copy(g.pos); a.root.rotation.y = g.yaw;
    RP.G.guards.push(g); RP.G.ents.push(g);
    return g;
  };
  AI.spawnCiv = function (spot, opts) {
    opts = opts || {};
    var a = opts.actor || RP.Chars.spawn(opts.kind || 'guest', opts);   // (a traffic driver getting out keeps their own actor)
    if (!a.root.parent) RP.R.scene.add(a.root);
    spot = { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw };
    var y = spot.y != null ? spot.y : street(spot.x, spot.z)   /* street level, not a roof above it */;
    clearSpot(spot, y); if (spot.y != null) y = spot.y;
    var c = { actor: a, team: 'civ', alive: true, radius: TU.radius, pos: new T.Vector3(spot.x, y, spot.z), yaw: spot.yaw == null ? Math.random() * 6.28 : spot.yaw, state: 'idle',
      home: { x: spot.x, z: spot.z }, wander: opts.wander == null ? 6 : opts.wander, wait: Math.random() * 6, path: null, pathI: 0, speed: 0, fear: 0, think: Math.random(), talk: opts.talk };
    c.takeDamage = function (amt, info) { c.scare(info && info.point || c.pos, 4); };
    // (k: 2 a fist fight, 3 shots or a gun pointed at them, 4 a car, 5 a blast; for shots they duck before they run)
    c.scare = function (from, k) {
      if (k <= c.fear && (c.fear >= 3 || c.path)) return;   // (already on the way)
      var first = c.state === 'idle' && (k === 3 || k === 5); c.fear = Math.max(c.fear, k); c.car = k === 4; c.from = from.clone ? from.clone() : new T.Vector3(from.x, from.y, from.z); c.path = null;
      c.state = first ? 'duck' : 'flee'; if (first) c.duckT = M.lerp(CV.duck[0], CV.duck[1], Math.random()) * (c.pos.distanceTo(c.from) < 14 ? 1 : 0.4);
    };
    a.root.position.copy(c.pos); a.root.rotation.y = c.yaw;
    if (c.talk) a.setIdle('chat', 0);
    RP.G.civilians.push(c); RP.G.ents.push(c);
    return c;
  };

  // ------------------------------------------------------------------ going down
  AI.kill = function (g, info) {
    info = info || {};
    var low = !!g.crouch, blast = !!(info.explosion || info.car);
    AI.release(g); g.alive = false; g.state = 'dead'; g.act = null; g.blow = null; g.callT = 0; g.actor.strikeAt = null; if (g.glint) g.glint.visible = false;
    var imp = info.dir ? info.dir.clone().multiplyScalar(info.force || 1.5) : new T.Vector3();
    if (info.region === 'head') imp.multiplyScalar(1.3);
    // falls by a death clip chosen from the hit and the room around him (chars.js AP.die); one already knocked down
    // by a blast or a car stays down where the ragdoll left him
    if (g.actor.rag) g.actor.rag.alive = false;
    else g.actor.die({ dir: info.dir, speed: g.speed, cover: low, blast: blast, shove: blast ? Math.min(2.2, (info.force || 3) * 0.35) : 0 });
    g.speed = 0; g.downAt = RP.G.time;
    dropGun(g, imp.clone().multiplyScalar(0.6).add(new T.Vector3((Math.random() - 0.5) * 1.5, 1.5, (Math.random() - 0.5) * 1.5)));
    RP.emit('guardDown', g, info);
    if (info.from && info.from.team === 'player') { RP.G.player.kills++; RP.Alert.event('kill', g); }
    AI.fell(g, g.quiet);
  };
  // his weapon falls where he does, to be picked up
  function dropGun(g, v) {
    if (!g.model) return;
    var hp = g.actor.bones.hand_r ? g.actor.bones.hand_r.getWorldPosition(new T.Vector3()) : g.pos.clone().setY(g.pos.y + 1);
    if (g.slung) { g.slung = false; g.actor.setBack(null); }
    g.actor.hold(null); g.model = null;
    RP.Items.dropWeapon(g.weapon, hp, v, { mag: g.mag || 0, reserve: Math.ceil(g.def.mag * (0.5 + Math.random())) }, g.yaw);
  }
  AI.takenDown = function (g, p) {
    AI.release(g); AI.sling(g, false); g.ko = true; g.alive = false; g.state = 'ko'; g.act = null; g.path = null; g.callT = 0; g.downAt = RP.G.time;
    g.yaw = p.yaw; g.actor.root.rotation.y = g.yaw;
    g.actor.setUpper(null, 0.1);
    g.actor.playFull('takedownVictim', { fade: 0.1, hold: true });
    RP.emit('guardDown', g, { takedown: true }); AI.seized(g);
    RP.after(0.1, function () { dropGun(g, new T.Vector3(Math.cos(g.yaw) * -0.7, 0.4, Math.sin(g.yaw) * 0.7)); if (!g.actor.rag) g.actor.die({ clip: 'takedownVictim' }); });   // the clip ends lying down: fit it to the ground and keep it
  };

  // ------------------------------------------------------------------ speaking (subtitle + sound)
  // one voice at a time as far as it can be: the calls you can act on are always heard, the rest only when it is quiet
  var MAIN = { spot: 1, again: 1, body: 1, callin: 1, nade: 1, nadeIn: 1, hot: 1, lost: 1, flank: 1, push: 1, hunt: 1, brawl: 1, won: 1, side: 1, ram: 1, front: 1, out: 1 }, lastT = -9, lastLine = '';
  function say(g, key) {
    var now = RP.G.time, main = MAIN[key]; if (lastT > now) lastT = -9;   // (a new run starts the clock again)
    if (now - g.barkT < (main ? 1.2 : 3) || (!main && now - lastT < 2.4)) return;
    g.barkT = lastT = now;
    RP.Audio.bark(g, key);
    if (g.pos.distanceTo(RP.G.player.pos) > 40) return;
    var at = (key === 'spot' || key === 'again') && RP.G.player ? { pos: RP.G.player.pos } : g, line = AI.line(key, at); if (line === lastLine) line = AI.line(key, at);
    lastLine = line; RP.emit('sub', g.ty.name + ': ' + line, 2.2);
  }
  AI.say = say;

  // ------------------------------------------------------------------ movement along a path
  var _goal = { x: 0, z: 0 };
  // walkable ground straight ahead that lies a high step up (never the top of a wall, a car or a crate), or null
  function ledge(g, dx, dz) {
    for (var d = 0.45; d < 1.2; d += 0.3) {
      var x = g.pos.x + dx * d, z = g.pos.z + dz * d, y = W.ground(x, z, g.pos.y + 1.3, 0.01).y, c = W.navCell(x, z);
      if (y - g.pos.y > 0.36 && c >= 0 && W.nav.ok[c] && Math.abs(W.nav.h[c] - y) < 0.4 && !W.blocked(x, y + 0.05, z, g.radius, 1.5) && W.los(g.pos.x, y + 0.7, g.pos.z, x, y + 0.7, z)) return { x: x, y: y, z: z };
    }
    return null;
  }
  function goTo(g, x, z, dt) {
    var off = g.goal ? Math.hypot(g.goal.x - x, g.goal.z - z) : 0;
    if (!g.path || g.repath <= 0 || !g.goal || (off > 1.5 && RP.G.time - g.pathT > 0.5)) {   // (a goal that moves: a new way at most twice a second)
      var way = W.path(g.pos.x, g.pos.z, x, z, 6000, g.pos.y); g.repath = 2 + Math.random(); g.pathT = RP.G.time;
      if (way || !g.path || !g.goal || off > 1.5) { g.path = way || [{ x: g.pos.x, z: g.pos.z }, { x: x, z: z }]; g.pathI = way && way.snapped ? 0 : 1; }   // (none found this time: on along the one there is)
      g.goal = { x: x, z: z };
    }
    g.repath -= dt;
    // the path ends at the middle of the goal's 1 m cell: the last leg goes to the goal itself (a guard used to stop
    // at the cell's middle, half a metre short of his cover spot, and run on the spot there for good)
    var tgt = g.pathI >= g.path.length - 1 ? (_goal.x = x, _goal.z = z, _goal) : g.path[g.pathI];
    var dx = tgt.x - g.pos.x, dz = tgt.z - g.pos.z, d = Math.hypot(dx, dz);
    if (g.pathI < g.path.length - 1 && W.passed(g.pos, g.path, g.pathI, g.stuckT > 0.5 ? 1.6 : 0.6)) { g.pathI++; return goTo(g, x, z, 0); }   // (someone standing on a waypoint can't be walked onto: go on to the next one)
    // stuck below the way they are on (in the gap beside a flight of steps, at the foot of a kerb): up onto it, by the hands if need be
    if (g.stuckT > 0.9 && d > 1e-3 && !g.lift) {
      var on = tgt.y != null && d < 2.6 && tgt.y - g.pos.y > 0.3 && tgt.y - g.pos.y < 2.1 && W.los(g.pos.x, tgt.y + 0.7, g.pos.z, tgt.x, tgt.y + 0.7, tgt.z) ? tgt : ledge(g, dx / d, dz / d);
      if (on) {
        var up = on.y - g.pos.y; g.lift = { t: 0, dur: 0.45 + up * 0.35, x: g.pos.x, y: g.pos.y, z: g.pos.z, tx: on.x, ty: on.y, tz: on.z };
        if (g.actor && g.actor.move) g.actor.move(up > 1 ? 'climb' : 'mantle', { speed: (up > 1 ? 0.95 : 0.6) / g.lift.dur });
      }
    }
    return { dx: d > 1e-3 ? dx / d : 0, dz: d > 1e-3 ? dz / d : 0, d: Math.hypot(x - g.pos.x, z - g.pos.z) };
  }
  function moveBody(e, dx, dz, speed, dt, faceMove) {
    var up = e.lift; if (up) {
      up.t = Math.min(1, up.t + dt / up.dur); var ku = M.smooth(M.clamp(up.t / 0.65, 0, 1)), kx = M.smooth(M.clamp((up.t - 0.35) / 0.65, 0, 1));
      e.pos.set(M.lerp(up.x, up.tx, kx), M.lerp(up.y, up.ty, ku), M.lerp(up.z, up.tz, kx)); e.yaw = M.approachAngle(e.yaw, Math.atan2(up.tx - up.x, up.tz - up.z), 9, dt); e.speed = 0; e.stuckT = 0;
      if (up.t >= 1) { e.lift = null; e._stk = null; } return;
    }
    e.speed = M.approach(e.speed, speed, speed > e.speed ? 7 : 10, dt);
    // separation from others nearby, firm once they touch; and someone standing in the way is walked round (passing
    // them on the side they are not on, so two people meeting head-on step the same way and pass) instead of into
    var sx = 0, sz = 0, side = 0;
    RP.G.ents.forEach(function (o) {
      if (o === e || !o.alive || o.heli || o.team === 'player' && e.team !== 'civ') return;
      var ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, d2 = ox * ox + oz * oz;
      if (d2 > 6.25 || d2 < 1e-4 || Math.abs(e.pos.y - o.pos.y) > 1.5) return;
      var d = Math.sqrt(d2), nx = ox / d, nz = oz / d;
      if (d < 0.95) { var k = (0.95 - d) * (d < 0.64 ? 4 : 1); sx += nx * k; sz += nz * k; }
      var ahead = -(nx * dx + nz * dz), lat = (nz * dx - nx * dz) * d;   // (lat: how far to the side of our way they stand)
      if (ahead > 0 && Math.abs(lat) < 0.9 && e.speed > 0.3) side += (lat >= 0 ? -1 : 1) * M.clamp((2.5 - d) / 1.3, 0, 1) * (1 - Math.abs(lat) / 0.9);
    });
    var mx = dx * e.speed + sx * 2, mz = dz * e.speed + sz * 2;
    if (side) { var sk = M.clamp(side, -1, 1) * e.speed * 0.9; mx += dz * sk; mz -= dx * sk; }
    var px = e.pos.x, pz = e.pos.z;
    W.move(e.pos, mx * dt, mz * dt, e.radius, 1.7);
    // nobody walks off a quay into the sea, whatever the way they were given (one already in it can walk out)
    if (W.ground(e.pos.x, e.pos.z, e.pos.y + 0.5, 0.5).y < W.water - 0.3 && W.ground(px, pz, e.pos.y + 0.5, 0.5).y >= W.water - 0.3) { e.pos.x = px; e.pos.z = pz; }
    // stuck: walking but hardly getting anywhere the way they mean to go (a waypoint they cannot reach, a parked car
    // or a tree in the way). Callers drop the walk after a few seconds rather than walk on the spot for good
    // Also counted over half-second windows: barely moved at all, which the step-by-step measure misses when someone
    // jostles to and fro in a corner or against another walker (a guard ran on the spot by the villa for 80 s).
    // A caller that has dealt with it sets stuckT to 0, which starts both counts again.
    var got = (e.pos.x - px) * dx + (e.pos.z - pz) * dz, k = e._stk || (e._stk = { x: px, z: pz, t: 0, n: 0, s: 0, last: e.stuckT });
    if (e.stuckT !== k.last) { k.s = 0; k.n = 0; }
    k.s = e.speed > 0.5 && got < e.speed * dt * 0.2 ? k.s + dt : 0;
    k.t += dt;
    if (k.t >= 0.5) { k.n = e.speed > 0.5 && Math.hypot(e.pos.x - k.x, e.pos.z - k.z) < e.speed * k.t * 0.15 ? k.n + k.t : 0; k.x = e.pos.x; k.z = e.pos.z; k.t = 0; }
    e.stuckT = k.last = Math.max(k.s, k.n);
    var gr = W.tread(e.pos.x, e.pos.z, e.pos.y, 0.5, 0.5);
    e.pos.y = M.damp(e.pos.y, gr.y, 18, dt);
    if (faceMove && e.speed > 0.2) e.yaw = M.approachAngle(e.yaw, Math.atan2(dx, dz), 7, dt);
    e.moveYaw = Math.atan2(dx, dz);
  }

  AI.goTo = goTo; AI.moveBody = moveBody;

  // ------------------------------------------------------------------ civilians
  // Shots: they duck where they stand, then run; not simply away from the noise (in a fight across a square that is into the
  // other side's arms) but to a place that nobody shooting can see, by a way that leads past none of them. There they go down
  // and stay down, and run on if the fight comes after them.
  var CV = AI.CIV = { duck: [0.3, 0.8], ring: [9, 46], car: [5, 14], clear: 20, past: 5.5, close: 9, again: 4, run: 4.7 }, _hot = [], _hotT = -9, _soughtT = -1, _cv = [];
  // everybody who is shooting, or was a moment ago (those close together count as one)
  function hot() {
    var now = RP.G.time, p = RP.G.player; if (now >= _hotT && now - _hotT < 0.2) return _hot; _hotT = now; _hot = [];
    function add(q) { if (_hot.length < 12 && !_hot.some(function (h) { return Math.hypot(h.x - q.x, h.z - q.z) < 3; })) _hot.push({ x: q.x, y: q.y, z: q.z }); }
    if (p.alive && RP.Alert.level > 0) add(p.pos);
    RP.G.guards.forEach(function (g) { if (g.alive && !g.ghost && g.state === 'combat') add(g.pos); });
    RP.Combat.noises.forEach(function (n) { if (n.kind === 'shot' || n.kind === 'explosion') add(n.p); });
    return _hot;
  }
  function onRoad(x, z, y) { var L = RP.map.driveLine, i, a, b, k, dx, dz; if (L) for (i = 1; i < L.length; i++) { a = L[i - 1]; b = L[i]; if (Math.abs(a[0] - x) > 40) continue; dx = b[0] - a[0]; dz = b[1] - a[1]; k = M.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.abs(M.lerp(a[2], b[2], k) - y) < 3 && Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z) < 3.6) return true; } return false; }
  // the way to somewhere safe, or null (cornered)
  function refuge(c) {
    var N = W.nav, H = hot().slice(), p = c.pos, L = [], R = c.car ? CV.car : CV.ring, a0 = Math.random() * 6.283, i, j, k, tries = 0; if (!N) return null; if (c.from) H.push(c.from);
    H = H.filter(function (h) { return Math.hypot(h.x - p.x, h.z - p.z) < 75; });
    var others = RP.G.civilians.concat(RP.G.guards);
    for (i = 0; i < 30; i++) {
      var r = M.lerp(R[0], R[1], Math.sqrt((i + 0.5) / 30)), a = a0 + i * 2.39996, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, n = W.navCell(x, z), y, s, dm = 1e9; if (n < 0 || !N.ok[n]) continue;
      y = N.h[n]; if (Math.abs(y - p.y) > 9) continue; s = r * 0.7 + Math.abs(y - p.y) * 0.8 + Math.random() * 6;
      for (j = 0; j < H.length; j++) {
        var h = H[j], d = Math.hypot(h.x - x, h.z - z), e = Math.hypot(h.x - p.x, h.z - p.z); dm = Math.min(dm, d);
        if (e > 0.5 && d < r + e && ((h.x - p.x) * (x - p.x) + (h.z - p.z) * (z - p.z)) / (e * r) > 0.75) s += 16;   // (that way lies trouble)
      }
      if (!c.car && dm < CV.clear) s += (CV.clear - dm) * 2.5; if (onRoad(x, z, y)) s += 30;
      if (others.some(function (o) { var g = o.hole || o.pos; return o !== c && Math.hypot(g.x - x, g.z - z) < 1.6; })) continue;
      L.push({ x: x, z: z, y: y, s: s });
    }
    L.sort(function (u, v) { return u.s - v.s; });
    function hides(q) { return !H.some(function (h) { return W.los(h.x, h.y + 1.5, h.z, q.x, q.y + 0.75, q.z); }); }
    function way(q) {
      var w = W.path(p.x, p.z, q.x, q.z, 3000, p.y); tries++; if (!w) return null;
      for (var j = 0; j < H.length; j++) { var h = H[j], e = Math.hypot(h.x - p.x, h.z - p.z) - 1.5; for (k = 1; k < w.length; k++) { var u = M.clamp(((h.x - w[k - 1].x) * (w[k].x - w[k - 1].x) + (h.z - w[k - 1].z) * (w[k].z - w[k - 1].z)) / (Math.pow(w[k].x - w[k - 1].x, 2) + Math.pow(w[k].z - w[k - 1].z, 2) || 1), 0, 1), f = Math.hypot(M.lerp(w[k - 1].x, w[k].x, u) - h.x, M.lerp(w[k - 1].z, w[k].z, u) - h.z); if (f < CV.past && f < e) return null; } }
      c.hole = { x: q.x, z: q.z }; return w;
    }
    for (i = 0, k = 0; i < L.length && i < 14 && tries < 3; i++) if (c.car || hides(L[i])) { var w = way(L[i]); if (w) return w; }
    if (c.car) return null;
    // nothing like that: behind the nearest solid thing
    var pts = W.coverNear(p.x, p.z, 14, _cv), best = null, bs = 1e9;
    for (i = 0; i < pts.length; i++) { var q = pts[i], ds = Math.hypot(q.x - p.x, q.z - p.z); if (q.taken || ds >= bs || others.some(function (o) { var g = o.hole || o.pos; return o !== c && Math.hypot(g.x - q.x, g.z - q.z) < 1.4; }) || !hides(q)) continue; bs = ds; best = q; }
    return best && way(best);
  }
  // a car coming straight at them, fast, a second away: they jump aside
  function hop(c) {
    var L = RP.Vehicles.list, i, v, sp, fx, fz, dx, dz, t, off;
    for (i = 0; i < L.length; i++) {
      v = L[i]; sp = Math.abs(v.v); if (sp < 5 || v.traffic || v.ty.water || v.fly) continue;
      fx = Math.sin(v.yaw) * Math.sign(v.v); fz = Math.cos(v.yaw) * Math.sign(v.v); dx = c.pos.x - v.pos.x; dz = c.pos.z - v.pos.z; t = dx * fx + dz * fz; off = dx * fz - dz * fx;
      if (t < 1 || t > sp * 0.75 + 3 || Math.abs(off) > v.ty.wid / 2 + 0.55 || Math.abs(c.pos.y - v.pos.y) > 2.5) continue;
      var sd = off >= 0 ? 1 : -1; if (!W.navOk(c.pos.x + fz * sd * 2.4, c.pos.z - fx * sd * 2.4) && W.navOk(c.pos.x - fz * sd * 2.4, c.pos.z + fx * sd * 2.4)) sd = -sd;
      if (c.talk) { c.actor.stopFull(0.1); c.talk = false; }
      c.hopT = 0.42; c.hopX = fz * sd * 5.6; c.hopZ = -fx * sd * 5.6; c.speed = 0; c.fear = 0; c.scare(v.pos, 4);
      c.actor.st.dir = M.wrap(Math.atan2(c.hopX, c.hopZ) - c.yaw); c.actor.move('dodge'); return true;   // (the clip for that side)
    }
    return false;
  }
  AI.stepCivs = function (dt) {
    var p = RP.G.player;
    RP.G.civilians.slice().forEach(function (c) {
      if (c.brain) return c.brain(c, dt);   // (somebody in the story, tail.js)
      if (c.outT > 0) { c.outT -= dt; return; }   // (still climbing out of a car)
      var look = (c.think -= dt) <= 0;
      if (c.hopT > 0) {   // (jumping out of a car's way)
        c.hopT -= dt; W.move(c.pos, c.hopX * dt, c.hopZ * dt, c.radius, 1.7); c.pos.y = M.damp(c.pos.y, W.tread(c.pos.x, c.pos.z, c.pos.y, 0.5, 0.5).y, 18, dt); return;
      }
      if ((c.eyeT = (c.eyeT || 0) - dt) <= 0) { c.eyeT = 0.09; if (hop(c)) return; }
      if (look) {
        c.think = 0.3;
        // a gun pointed at them, or shots / explosions close by
        if (p.alive && (p.aiming || p.fireHeld) && !RP.Weapons.DEFS[p.cur].melee && c.pos.distanceTo(p.pos) < 14) {
          var aim = RP.Cam.aimRay(), to = c.pos.clone().add(new T.Vector3(0, 1.2, 0)).sub(aim.o).normalize();
          if (to.dot(aim.dir) > 0.96) c.scare(p.pos, 3);
        }
        if (AI.squad.brawl && p.alive && c.pos.distanceTo(p.pos) < 9) c.scare(p.pos, 2);   // (a fight: they get clear of it)
        RP.Combat.noises.forEach(function (n) { if ((n.kind === 'shot' || n.kind === 'explosion') && n.p.distanceTo(c.pos) < n.r * 0.7) c.scare(n.p, n.kind === 'explosion' ? 5 : 3); });
      }
      if (c.state === 'duck') {
        if (c.talk) { c.actor.stopFull(0.15); c.talk = false; }
        c.speed = M.approach(c.speed, 0, 8, dt); c.path = null; if ((c.duckT -= dt) <= 0) c.state = 'flee';
      } else if (c.state === 'flee') {
        if (c.talk) { c.actor.stopFull(0.2); c.talk = false; }
        if (!c.path) {
          if (_soughtT === RP.G.time) return; _soughtT = RP.G.time;   // (one of them a step looks for a way: a whole square at once was a hitch)
          c.path = refuge(c);
          if (!c.path) { c.state = 'cower'; c.cowerT = 6 + Math.random() * 4; c.downT = 0; c.speed = 0; c.hole = null; return; }
          c.pathI = c.path.snapped ? 0 : 1; c.fleeT = 20;
        }
        c.fleeT -= dt;
        var wp = c.path[Math.min(c.pathI, c.path.length - 1)], dx = wp.x - c.pos.x, dz = wp.z - c.pos.z, dd = Math.hypot(dx, dz);
        if (c.pathI < c.path.length - 1 && W.passed(c.pos, c.path, c.pathI, c.stuckT > 0.5 ? 1.6 : 0.7)) c.pathI++;
        if (c.stuckT > 1.5) { var ra = Math.random() * 6.28; c.path = null; c.stuckT = 0; c.from = c.pos.clone().add(new T.Vector3(Math.cos(ra), 0, Math.sin(ra))); }   // blocked: run another way
        else if ((dd < 0.7 && c.pathI >= c.path.length - 1) || c.fleeT <= 0) {
          if (c.car) { c.state = 'idle'; c.fear = 0; c.path = null; c.hole = null; c.wait = 3 + Math.random() * 4; }   // (out of the car's way: that will do)
          else { c.state = 'cower'; c.cowerT = 8 + Math.random() * 6; c.downT = 0; c.speed = 0; }
        } else moveBody(c, dd ? dx / dd : 0, dd ? dz / dd : 0, CV.run, dt, true);
      } else if (c.state === 'cower') {
        c.speed = M.approach(c.speed, 0, 8, dt); c.cowerT -= dt; c.downT += dt;
        if (look && c.downT > CV.again && hot().some(function (h) { return Math.hypot(h.x - c.pos.x, h.z - c.pos.z) < CV.close && Math.abs(h.y - c.pos.y) < 4; })) { c.state = 'flee'; c.path = null; c.from = null; }   // (the fight is here now)
        else if (c.cowerT <= 0 && RP.Alert.level === 0 && !hot().length) { c.state = 'idle'; c.fear = 0; c.path = null; c.hole = null; c.wait = 1 + Math.random() * 4; }
      } else {
        // idle: stand and chat, now and then stroll a few metres
        if (c.talk) { c.speed = 0; return; }
        c.wait -= dt;
        if (c.wait <= 0 && !c.path && c.wander > 0) {
          var a = Math.random() * 6.28, r = Math.random() * c.wander;
          var tx = c.home.x + Math.cos(a) * r, tz = c.home.z + Math.sin(a) * r;
          if (W.navOk(tx, tz)) { c.path = W.path(c.pos.x, c.pos.z, tx, tz, 1500, c.pos.y); c.pathI = c.path && c.path.snapped ? 0 : 1; }
          c.wait = 5 + Math.random() * 8;
        }
        if (c.path && c.stuckT > 2.5) { c.path = null; c.stuckT = 0; c.wait = 1 + Math.random() * 3; }   // can't get there: stop and choose again
        if (c.path) {
          var w2 = c.path[Math.min(c.pathI, c.path.length - 1)], ex = w2.x - c.pos.x, ez = w2.z - c.pos.z, ed = Math.hypot(ex, ez);
          if (c.pathI < c.path.length - 1 ? W.passed(c.pos, c.path, c.pathI, 0.5) : ed < 0.5) { if (c.pathI < c.path.length - 1) c.pathI++; else c.path = null; }
          moveBody(c, ed ? ex / ed : 0, ed ? ez / ed : 0, TU.walk * 0.85, dt, true);
        } else c.speed = M.approach(c.speed, 0, 6, dt);
      }
    });
  };

  // ------------------------------------------------------------------ animation (per rendered frame)
  var _cc = new T.Vector3();
  AI.frame = function (dt) {
    AI.frameGuards(dt);
    RP.G.civilians.forEach(function (c) {
      var a = c.actor; if (a.way && RP.Aboard.moving(a, dt)) return; a.root.position.copy(c.rpos || c.pos); a.root.rotation.y = c.ryaw != null ? c.ryaw : c.yaw;
      a.root.visible = !c.away && RP.R.camera.position.distanceTo(_cc.set(a.root.position.x, a.root.position.y + 1.5, a.root.position.z)) > (RP.R.q.shadow ? 0.9 : 1.6);   // (right in front of the camera they filled the screen; above Low they dissolve before that, chars.js)
      a.setIdle(c.state === 'cower' || c.state === 'duck' ? 'cower' : c.pose || (c.talk && c.state === 'idle' ? 'chat' : null));   // (pose: a film's, js/cine.js)
      a.drive({ speed: c.speed, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: c.speed > 4 ? 1 : 0 });
      a.update(dt);
    });
  };

  // ==================================================================================== alert level
  var AL = RP.Alert = { level: 0, prog: 0, seenT: -99, searchCentre: null, searchR: 0, coolT: 0, reinf: [], spawned: 0, enabled: true };
  AL.reset = function (enabled) { AL.level = AL.floor = 0;   // (floor: a chase keeps the alert up, and nobody on the radio says it is over)
    AL.prog = 0; AL.seenT = -99; AL.searchCentre = null; AL.searchR = 0; AL.spawned = AL.groups = 0; AL.enabled = enabled !== false; AL.reinfT = 0; RP.Audio.alarm(false); RP.emit('alert', 0); };
  AL.spotted = function (g) { if (!AL.enabled) return; AL.seen(RP.G.player.pos); if (AL.level === 0) set(1, g); };
  AL.seen = function (pos) { AL.seenT = RP.G.time; AL.searchCentre = pos.clone(); };
  AL.event = function (kind) { if (!AL.enabled || AL.level === 0) return;   // (nobody knows yet: a kill nobody noticed raises nothing)
    AL.prog += kind === 'kill' ? 1 : 0.25; check(); };
  function set(l, g, own) {   // own: a mission that says it with a radio line of its own
    l = M.clamp(l, 0, 5); if (l === AL.level) return;
    var up = l > AL.level; AL.level = l;
    if (up) {
      RP.Audio.radio(); if (!own) RP.emit('sub', 'Radio: ' + RP.t(RADIO[Math.min(RADIO.length - 1, l - 1)], { p: RP.t(placeName(RP.G.player.pos)) }), 3);
      RP.Audio.ui('alert');
      if (l >= 3) RP.Audio.alarm(true);
      if (!groups()) AL.reinfT = (RP.G.mission.def.free ? 9 : 3) + Math.random() * 4; else if (l === 1 || !AL.groups && AL.reinfT <= 0) AL.reinfT = 20 + Math.random() * 8;   // (named groups are on the road for a while)
    } else {
      RP.Audio.radio(); RP.emit('sub', 'Radio: ' + RADIO_DOWN[Math.min(RADIO_DOWN.length - 1, Math.max(0, 2 - l))], 3);
      if (l < 3) RP.Audio.alarm(false);
    }
    RP.emit('alert', l);
  }
  AL.set = set;
  // a mission can name the groups that may come (reinforce: [['sentry', 'sentry'], …]), and those are all there are
  function groups() { var r = RP.G.mission && RP.G.mission.reinforce; return Array.isArray(r) ? r : null; }
  function most() { var r = groups(); return r ? r.length : RP.G.mission.reinforce === false ? 0 : 99; }
  // progress (kills, plus a little per few seconds of fighting) to reach tiers 2..5; free roam climbs more slowly
  function need(l) { return (RP.G.mission && RP.G.mission.def.free ? [0, 3, 7, 12, 18] : [0, 2, 5, 9, 14])[l]; }
  function check() { for (var l = 4; l >= 1; l--) if (AL.prog >= need(l) && AL.level < l + 1) { set(l + 1); break; } }
  // is anybody after you: men on foot, a car with its crew still in it, the helicopter?
  AI.hunted = function () {
    if (AI.squad && AI.squad.on) return true;
    var p = RP.G.player, h = RP.Heli && RP.Heli.h; if (h && h.state !== 'out' && h.state !== 'down') return true;
    return !!p && RP.Vehicles.list.some(function (v) { return v.ai && !v.dead && !v.ai.out && v.pos.distanceTo(p.pos) < 140; });
  };
  AL.step = function (dt) {
    if (!AL.enabled || AL.level === 0) return;
    var p = RP.G.player, since = RP.G.time - AL.seenT;
    if (since < 1) AL.prog += dt * 0.06;
    check();
    AL.searchR = 18 + AL.level * 10;
    // cool down: out of sight, and out of the search circle
    var outside = !AL.searchCentre || p.pos.distanceTo(AL.searchCentre) > AL.searchR;
    // (the clock starts when they stop shooting at shadows and go looking: a hunt takes its time, wherever you got to)
    var hot = (AI.squad && AI.squad.on) || RP.G.guards.some(function (g) { return g.alive && g.sees; });
    if (hot) AL.coolT = 0;
    else AL.coolT += dt * (!outside ? 0.6 : AL.level > 1 ? 1.6 : 1);
    if (AL.coolT > TU.alertCool[AL.level] && AL.level > AL.floor) { AL.coolT = 0; AL.prog = Math.min(AL.prog, need(Math.max(0, AL.level - 2)) || 0); set(AL.level - 1); }
    // reinforcements by tier
    AL.reinfT -= dt; var free = RP.G.mission && RP.G.mission.def.free;
    if (AL.reinfT <= 0 && RP.G.mission && AL.groups < most()) {
      AL.reinfT = groups() ? 32 : (free ? 24 : 14) - AL.level;
      // (free roam has men all over the map: those a street away and not in this fight don't count, or nobody would ever come)
      var men = RP.G.guards.filter(function (g) { return g.alive; }), cap = (free ? [0, 3, 4, 5, 7, 9] : [0, 6, 8, 11, 13, 15])[AL.level];
      var here = free ? men.filter(function (g) { return g.state === 'combat' || g.state === 'search' || g.pos.distanceTo(p.pos) < 50; }) : men;
      if (here.length < cap && men.length < 22) reinforce(AL.level);
    }
  };
  // n walkable spots round a place that neither you nor the camera can see, a way from each to the place itself
  function corner(s, n) {
    var N = W.nav, p = RP.G.player.pos, cam = RP.R.camera.position, out = [], y0 = s.y != null ? s.y : street(s.x, s.z);
    function seen(x, y, z) { return [1.7, 0.8].some(function (h) { return W.los(p.x, p.y + 1.6, p.z, x, y + h, z) || W.los(cam.x, cam.y, cam.z, x, y + h, z); }); }
    for (var r = 0; r <= 10.5 && out.length < n; r += 1.5) for (var k = 0; k < (r ? 9 : 1) && out.length < n; k++) {
      var a = k * 0.698 + r, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, c = W.navCell(x, z); if (c < 0 || !N.ok[c] || Math.abs(N.h[c] - y0) > 2.5) continue;
      if (out.some(function (o) { return Math.hypot(o.x - x, o.z - z) < 1.4; }) || W.blocked(x, N.h[c] + 0.1, z, TU.radius, 1.5) || seen(x, N.h[c], z) || r > 2 && !W.path(x, z, s.x, s.z, 500, N.h[c])) continue;
      out.push({ x: x, z: z, y: N.h[c] });
    }
    return out.length < n ? null : out;
  }
  function reinforce(level) {
    var p = RP.G.player, spots = (RP.G.mission && RP.G.mission.spawns) || RP.map.spawns || [];
    // a place 30-90 m away with room for them all round a corner: nobody is seen to appear
    var team = groups() ? groups()[AL.groups] : level <= 1 ? ['sentry', 'sentry'] : level === 2 ? ['sentry', 'enforcer'] : level === 3 ? ['enforcer', 'shotgunner', 'enforcer'] : level === 4 ? ['elite', 'enforcer', 'elite'] : ['elite', 'gunner', 'elite', 'elite'];
    var cands = spots.filter(function (s) { var d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); return d > 30 && d < 90; }), at = null;
    while (cands.length && !at) at = corner(cands.splice(Math.floor(Math.random() * cands.length), 1)[0], team.length);
    if (!at) { AL.reinfT = 3; return; }
    team.forEach(function (t, i) {
      var g = AI.spawnGuard(t, { x: at[i].x, z: at[i].z, y: at[i].y, yaw: Math.atan2(p.pos.x - at[i].x, p.pos.z - at[i].z) });
      g.group = AL.groups; AI.alertGuard(g, AL.searchCentre || p.pos, false); g.react = 0.5 * RP.diff().react;
      if (RP.Warm) RP.Warm(g);
    });
    AL.spawned += team.length; AL.groups++;
    RP.emit('sub', 'Radio: ' + ['Team in position.', 'Response team arriving.', 'Second squad on site.', 'Elite squad deployed.'][Math.min(3, level - 1)], 2.5);
  }
})();
