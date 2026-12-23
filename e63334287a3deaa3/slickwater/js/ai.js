/*
 * The villain's guards, the alert level, and the civilians (RP.AI, RP.Alert).
 *
 * Guards: unaware -> suspicious -> alerted. Awareness builds from what they see (distance, light, the player's stance
 * and cover, field of view, smoke) and hear (shots, fights, footsteps, explosions), times the difficulty. Alerted
 * guards call it in on the radio, pick cover that protects them from the player (enforcers and elites also flank),
 * peek and fire in bursts, reload behind cover, push in or retreat by health and aggression, swing a rifle butt up
 * close, and (elites) throw grenades at a player who stays in cover. Only a few may shoot at once ("attack tokens"),
 * and hits are rolled from distance, the player's speed and cover, so fights are fair. Types differ in accuracy,
 * reaction time, aggression, health and coordination: sentry < enforcer < elite; marksmen hold long sight lines.
 *
 * Alert level (replaces a police "wanted" level): 0..5 tiers. Seen fighting -> 1; kills and time in combat raise it;
 * each tier brings more and tougher guards in from out of sight, with radio chatter. Break line of sight and stay
 * out of the search circle long enough and it drops a tier at a time.
 *
 * Civilians can't be hurt: gunfire or explosions near them, or a gun pointed at them, make them run and cower.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, WP = RP.Weapons;
  var AI = RP.AI = { _uid: 0 };
  var D2R = Math.PI / 180;
  var TYPES = {
    sentry:   { kind: 'sentry', hp: 100, armour: 0, acc: 0.42, react: 0.9, aggr: 0.35, coord: 0.2, weapon: 'vespa', sight: 34, fov: 110, name: 'Sentry' },
    enforcer: { kind: 'enforcer', hp: 120, armour: 40, acc: 0.55, react: 0.65, aggr: 0.7, coord: 0.6, weapon: 'tern', sight: 40, fov: 120, name: 'Enforcer' },
    shotgunner: { kind: 'enforcer', hp: 130, armour: 40, acc: 0.6, react: 0.6, aggr: 0.9, coord: 0.5, weapon: 'breaker', sight: 30, fov: 120, name: 'Enforcer' },
    elite:    { kind: 'elite', hp: 150, armour: 70, acc: 0.68, react: 0.45, aggr: 0.8, coord: 0.9, weapon: 'gale', sight: 46, fov: 130, name: 'Elite', grenades: 2 },
    gunner:   { kind: 'elite', hp: 170, armour: 80, acc: 0.5, react: 0.55, aggr: 0.6, coord: 0.7, weapon: 'gale', sight: 46, fov: 120, name: 'Elite' },
    marksman: { kind: 'marksman', hp: 90, armour: 0, acc: 0.8, react: 0.8, aggr: 0.2, coord: 0.4, weapon: 'longreach', sight: 90, fov: 80, name: 'Marksman', stay: true }
  };
  AI.TYPES = TYPES;
  var LINES = {
    spot: ['Intruder! By the {p}!', 'Contact, contact!', 'I see someone, weapon out!', 'Hey! Stop right there!'],
    see: ['Who is that over there?', 'You there! Stay where you are.', 'Somebody by the {p}...'],
    hear: ['Did you hear that?', 'Something by the {p}...', 'Going to take a look.'],
    lost: ['Lost visual.', 'Where did they go?', 'Spread out, find them.'],
    calm: ['Must have been nothing.', 'All quiet. Back to it.'],
    down: ['Man down!', 'We lost one!'],
    reload: ['Reloading!', 'Changing mag!'],
    nade: ['Grenade out!', 'Flush them!'],
    flank: ['Moving round the side.', 'Flanking left!', 'I will go wide.'],
    cover: ['Get to cover!', 'They are behind the {c}!']
  };
  var RADIO = ['Control to all teams: intruder on the grounds.', 'All units, the {p}. Converge.', 'Bringing in the response team. Hold them there.', 'Send the elite squad. Now.', 'Every team we have, move. Do not let them reach the harbour.'];
  var RADIO_DOWN = ['Control: we have lost them. Search the area.', 'Control: sweep the area, stay sharp.', 'Control: all clear, back to posts.'];
  AI.line = function (key, g) {
    var l = LINES[key]; if (!l) return '';
    var s = l[Math.floor(Math.random() * l.length)];
    return RP.t(s, { p: RP.t(placeName(g ? g.pos : RP.G.player.pos)), c: RP.t('wall') });
  };
  function placeName(p) {
    var S = RP.map && RP.map.spots || {}, best = 'town', bd = 1e9;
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
  AI.spawnGuard = function (type, spot, opts) {
    opts = opts || {};
    spot = { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw };
    var ty = TYPES[type] || TYPES.sentry, df = RP.diff();
    var a = RP.Chars.spawn(ty.kind);
    RP.R.scene.add(a.root);
    var y = spot.y != null ? spot.y : W.ground(spot.x, spot.z, W.terrainH(spot.x, spot.z) + 1.4).y   /* street level, not a roof above it */;
    clearSpot(spot, y); if (spot.y != null) y = spot.y;
    var g = {
      actor: a, team: 'guard', type: type, ty: ty, alive: true, radius: TU.radius, pos: new T.Vector3(spot.x, y, spot.z), yaw: spot.yaw || 0,
      hp: ty.hp * df.hp, maxHp: ty.hp * df.hp, armour: ty.armour, weapon: opts.weapon || ty.weapon, mag: 0, aware: 0, state: opts.patrol ? 'patrol' : 'idle',
      post: { x: spot.x, z: spot.z, yaw: spot.yaw || 0 }, patrol: opts.patrol || null, pi: 0, wait: Math.random() * 3,
      path: null, pathI: 0, repath: 0, speed: 0, moveYaw: 0, think: Math.random() * 0.3, lastSeen: null, lastSeenT: -99, seeT: 0,
      cover: null, coverT: 0, peek: 0, burst: 0, fireCd: 0, reloadT: 0, meleeCd: 0, grenades: ty.grenades || 0, nadeT: 10 + Math.random() * 6,
      stagger: 0, down: false, ko: false, investigate: null, searchT: 0, flank: Math.random() < ty.coord * 0.6, sees: false, token: false, react: 0, barkT: 0, strafeT: 0
    };
    var d = WP.DEFS[g.weapon]; g.mag = d.mag; g.def = d; g.uid = ++AI._uid;
    var m = WP.model(g.weapon); a.hold(m); g.model = m;
    g.takeDamage = function (amt, info) { damage(g, amt, info); };
    // two darts and a few seconds on the ground; a flash in the eyes
    g.zap = function (sec, info) { if (!g.alive || g.ko) return; g.takeDamage(info.weapon.dmg, info); if (!g.alive) return; g.callT = 0; if (!g.down) { g.actor._vel = new T.Vector3(); RP.Rag.start(g.actor, new T.Vector3(info.dir.x * 0.4, 0.2, info.dir.z * 0.4), info.point); } g.down = true; g.downT = g.zapT = sec; g.cover = null; g.path = null; };
    g.dazzle = function (sec) { if (!g.alive || g.down) return; g.blindT = Math.max(g.blindT || 0, sec); g.token = false; g.sees = false; g.path = null; };
    a.root.position.copy(g.pos); a.root.rotation.y = g.yaw;
    RP.G.guards.push(g); RP.G.ents.push(g);
    return g;
  };
  AI.spawnCiv = function (spot, opts) {
    opts = opts || {};
    var a = opts.actor || RP.Chars.spawn(opts.kind || 'guest', opts);   // (a traffic driver getting out keeps their own actor)
    if (!a.root.parent) RP.R.scene.add(a.root);
    spot = { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw };
    var y = spot.y != null ? spot.y : W.ground(spot.x, spot.z, W.terrainH(spot.x, spot.z) + 1.4).y   /* street level, not a roof above it */;
    clearSpot(spot, y); if (spot.y != null) y = spot.y;
    var c = { actor: a, team: 'civ', alive: true, radius: TU.radius, pos: new T.Vector3(spot.x, y, spot.z), yaw: spot.yaw == null ? Math.random() * 6.28 : spot.yaw, state: 'idle',
      home: { x: spot.x, z: spot.z }, wander: opts.wander == null ? 6 : opts.wander, wait: Math.random() * 6, path: null, pathI: 0, speed: 0, fear: 0, think: Math.random(), talk: opts.talk };
    c.takeDamage = function (amt, info) { c.scare(info && info.point || c.pos, 4); };
    c.scare = function (from, k) { if (c.fear < 3 || k > c.fear) { c.fear = Math.max(c.fear, k); c.from = from.clone ? from.clone() : new T.Vector3(from.x, from.y, from.z); c.state = 'flee'; c.path = null; } };
    a.root.position.copy(c.pos); a.root.rotation.y = c.yaw;
    if (c.talk) a.setIdle('chat', 0);
    RP.G.civilians.push(c); RP.G.ents.push(c);
    return c;
  };

  // ------------------------------------------------------------------ damage and reactions
  function damage(g, amt, info) {
    if (!g.alive) { if (g.actor.rag && info && info.dir) RP.Rag.push(g.actor, info.dir.clone().multiplyScalar(info.force || 1), info.point); return; }
    if (g.ko) return;
    // a suppressed round into somebody who has not noticed anything puts him down: head, or chest when he wears no armour
    var quiet = info && info.bullet && info.weapon && info.weapon.suppressed && info.from && info.from.team === 'player' && (g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious');
    if (quiet && (info.region === 'head' || info.region === 'torso' && !(g.armour > 0))) { g.hp = 0; g.quiet = true; kill(g, info); return; }
    // armour soaks torso hits
    if (g.armour > 0 && info && info.region === 'torso') { var ab = Math.min(g.armour, amt * 0.5); g.armour -= ab; amt -= ab; }
    // elites sometimes slip a melee attack
    if (info && info.melee && g.type === 'elite' && Math.random() < 0.25 && !g.stagger && RP.G.player.counterT <= 0) { g.dodgeT = 0.4; g.actor.move('dodge'); return; }
    g.hp -= amt;
    var from = info && info.from;
    if (from && from.team === 'player') { alertGuard(g, from.pos, true); if (g.aware < 1) g.aware = 1; }
    if (info && info.dir) g.actor.flinch(-info.dir.x, -info.dir.z, Math.min(1.2, amt / 30));
    if (g.hp <= 0) { kill(g, info); return; }
    if (info && (info.explosion || (info.melee && info.force > 2) || info.car)) {
      g.actor._vel = new T.Vector3();
      RP.Rag.start(g.actor, info.dir.clone().multiplyScalar(info.force || 3).setY(info.explosion ? 3.5 : 1.2), info.point);
      g.down = true; g.downT = 2.2 + Math.random(); g.cover = null; g.path = null;
    } else if (amt > 28 || (info && info.melee && info.force > 1) || (info && info.region === 'leg' && amt > 18)) {
      g.stagger = info && info.melee ? 0.7 : 0.55; g.actor.playFull(info && info.melee ? 'stagger' : 'hit', { fade: 0.05, speed: info && info.melee ? 1.5 : 1 });
      g.burst = 0;
    }
    if (g.hp < g.maxHp * 0.3 && g.ty.aggr < 0.5 && Math.random() < 0.6) { g.retreat = true; g.cover = null; }
  }
  function kill(g, info) {
    var lowCover = !!g.crouch;
    g.alive = false; g.state = 'dead'; g.cover && (g.cover.taken = null); g.cover = null;
    var imp = info && info.dir ? info.dir.clone().multiplyScalar(info.force || 1.5) : new T.Vector3();
    if (info && info.region === 'head') imp.multiplyScalar(1.3);
    // falls by a death clip chosen from the hit and the room around him (chars.js AP.die); one already knocked down
    // by a blast or a car stays down where the ragdoll left him
    if (g.actor.rag) g.actor.rag.alive = false;
    else g.actor.die({ dir: info && info.dir, speed: g.speed, cover: lowCover, blast: !!(info && (info.explosion || info.car)), shove: info && (info.explosion || info.car) ? Math.min(2.2, (info.force || 3) * 0.35) : 0 });
    g.speed = 0;
    dropGun(g, imp.clone().multiplyScalar(0.6).add(new T.Vector3((Math.random() - 0.5) * 1.5, 1.5, (Math.random() - 0.5) * 1.5)));
    RP.emit('guardDown', g, info);
    if (info && info.from && info.from.team === 'player') { RP.G.player.kills++; RP.Alert.event('kill', g); }
    // nearby guards react; to a quiet kill, only those facing it with a clear view, or right beside it
    RP.G.guards.forEach(function (o) { if (o !== g && o.alive && o.pos.distanceTo(g.pos) < 22 && (!g.quiet || witness(o, g))) { alertGuard(o, RP.G.player.pos, false); if (Math.random() < 0.3) say(o, 'down'); } });
  }
  function witness(o, g) {
    var dx = g.pos.x - o.pos.x, dz = g.pos.z - o.pos.z;
    if (Math.hypot(dx, dz) < 3 && Math.abs(g.pos.y - o.pos.y) < 2) return true;
    return Math.abs(M.wrap(Math.atan2(dx, dz) - o.yaw)) / D2R < o.ty.fov / 2 && W.los(o.pos.x, o.pos.y + 1.65, o.pos.z, g.pos.x, g.pos.y + 1.2, g.pos.z);
  }
  // his weapon falls where he does, to be picked up
  function dropGun(g, v) {
    if (!g.model) return;
    var hp = g.actor.bones.hand_r ? g.actor.bones.hand_r.getWorldPosition(new T.Vector3()) : g.pos.clone().setY(g.pos.y + 1);
    g.actor.hold(null); g.model = null;
    RP.Items.dropWeapon(g.weapon, hp, v, { mag: g.mag || 0, reserve: Math.ceil(g.def.mag * (0.5 + Math.random())) }, g.yaw);
  }
  AI.takenDown = function (g, p) {
    g.ko = true; g.alive = false; g.state = 'ko'; g.cover = null; g.path = null;
    g.yaw = p.yaw; g.actor.root.rotation.y = g.yaw;
    g.actor.setUpper(null, 0.1);
    g.actor.playFull('takedownVictim', { fade: 0.1, hold: true });
    RP.emit('guardDown', g, { takedown: true });
    RP.after(0.1, function () { dropGun(g, new T.Vector3(Math.cos(g.yaw) * -0.7, 0.4, Math.sin(g.yaw) * 0.7)); if (!g.actor.rag) g.actor.die({ clip: 'takedownVictim' }); });   // the clip ends lying down: fit it to the ground and keep it
  };

  // ------------------------------------------------------------------ speaking (subtitle + sound)
  function say(g, key) {
    if (RP.G.time - (g.barkT || -9) < 3) return;
    g.barkT = RP.G.time;
    RP.Audio.bark(g.pos, key === 'spot' || key === 'nade');
    if (g.pos.distanceTo(RP.G.player.pos) < 35) RP.emit('sub', g.ty.name + ': ' + AI.line(key, g), 2.2);
  }
  AI.say = say;

  // ------------------------------------------------------------------ perception
  var _e = new T.Vector3(), _t = new T.Vector3();
  function canSee(g, p) {
    if (!p.alive) return 0;
    var eye = _e.set(g.pos.x, g.pos.y + 1.65, g.pos.z), d = eye.distanceTo(_t.set(p.pos.x, p.pos.y + 1.2, p.pos.z));
    var range = g.ty.sight * (RP.G.night ? 0.7 : 1) * (g.state === 'combat' ? 1.4 : 1);
    if (d > range) return 0;
    var to = _t.clone().sub(eye); to.y = 0; to.normalize();
    var ang = Math.acos(M.clamp(to.dot(new T.Vector3(Math.sin(g.yaw), 0, Math.cos(g.yaw))), -1, 1)) / D2R;
    var fov = g.ty.fov * (g.state === 'combat' || g.state === 'search' ? 1.6 : 1);
    if (ang > fov / 2 && (d > 2.2 || p.stealth)) return 0;   // (close behind, only somebody sneaking goes unnoticed)
    if (RP.FX.inSmoke(eye) || RP.FX.inSmoke(p.pos) ) return 0;
    // two points on the body: head and chest
    var head = W.los(eye.x, eye.y, eye.z, p.pos.x, p.pos.y + 1.6, p.pos.z), chest = head || W.los(eye.x, eye.y, eye.z, p.pos.x, p.pos.y + (p.stealth ? 0.8 : 1.15), p.pos.z);
    if (!head && !chest) return 0;
    // who has not noticed you yet can't see through leaves; nor, right at the start of a mission, much further than his nose
    if (g.state !== 'combat' && (RP.G.time < (p.graceT || 0) && d > 6 || d > 2.5 && RP.B.leavesBetween && RP.B.leavesBetween(eye.x, eye.y, eye.z, p.pos.x, p.pos.y + 1.3, p.pos.z) > 0.8)) return 0;
    var k = (1 - d / range) * (head && chest ? 1 : 0.6) * p.vis * (ang < 35 ? 1.3 : 0.8) * RP.diff().aware;
    if (p.aiming || p.fireHeld) k *= 1.5;
    if (d < 4) k *= 2.2;
    return k;
  }
  function alertGuard(g, pos, direct) {
    if (!g.alive) return;
    g.lastSeen = pos.clone(); g.lastSeenT = RP.G.time;
    if (g.state !== 'combat') { g.react = g.ty.react * RP.diff().react * (direct ? 0.5 : 1) + Math.random() * 0.3; g.state = 'combat'; g.cover = null; g.path = null; }
    g.aware = 1;
  }
  AI.alertGuard = alertGuard;

  // ------------------------------------------------------------------ movement along a path
  var _goal = { x: 0, z: 0 }, _want = new T.Vector3();
  function goTo(g, x, z, dt) {
    if (!g.path || g.repath <= 0 || !g.goal || Math.hypot(g.goal.x - x, g.goal.z - z) > 1.5) {
      g.goal = { x: x, z: z }; g.path = W.path(g.pos.x, g.pos.z, x, z, 6000, g.pos.y); g.pathI = g.path && g.path.snapped ? 0 : 1; g.repath = 2 + Math.random();
      if (!g.path) { g.path = [{ x: g.pos.x, z: g.pos.z }, { x: x, z: z }]; }
    }
    g.repath -= dt;
    // the path ends at the middle of the goal's 1 m cell: the last leg goes to the goal itself (a guard used to stop
    // at the cell's middle, half a metre short of his cover spot, and run on the spot there for good)
    var tgt = g.pathI >= g.path.length - 1 ? (_goal.x = x, _goal.z = z, _goal) : g.path[g.pathI];
    var dx = tgt.x - g.pos.x, dz = tgt.z - g.pos.z, d = Math.hypot(dx, dz);
    if ((d < 0.6 || (d < 1.6 && g.stuckT > 0.5)) && g.pathI < g.path.length - 1) { g.pathI++; return goTo(g, x, z, 0); }   // (someone standing on a waypoint can't be walked onto: go on to the next one)
    return { dx: d > 1e-3 ? dx / d : 0, dz: d > 1e-3 ? dz / d : 0, d: Math.hypot(x - g.pos.x, z - g.pos.z) };
  }
  function moveBody(e, dx, dz, speed, dt, faceMove) {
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
    var gr = W.ground(e.pos.x, e.pos.z, e.pos.y + 0.5, 0.5);
    e.pos.y = M.damp(e.pos.y, gr.y, 18, dt);
    if (faceMove && e.speed > 0.2) e.yaw = M.approachAngle(e.yaw, Math.atan2(dx, dz), 7, dt);
    e.moveYaw = Math.atan2(dx, dz);
  }

  // ------------------------------------------------------------------ cover choice
  var _cl = [];
  function pickCover(g, p) {
    var pts = W.coverNear(g.pos.x, g.pos.z, 22, _cl), best = null, bs = -1e9;
    var toP = p.pos.clone().sub(g.pos); var dP = toP.length();
    var range = g.def.range ? g.def.range[1] * 0.7 : 30;
    for (var i = 0; i < pts.length; i++) {
      var c = pts[i]; if ((c.taken && c.taken !== g) || c === g.badCover) continue;
      if (Math.abs(c.y - g.pos.y) > 6) continue;
      var pc = new T.Vector3(p.pos.x - c.x, 0, p.pos.z - c.z), dpc = pc.length(); pc.divideScalar(dpc || 1);
      var protect = pc.x * c.dx + pc.z * c.dz;   // 1: the cover faces the player
      if (protect < 0.45) continue;
      var dSelf = Math.hypot(c.x - g.pos.x, c.z - g.pos.z);
      var s = protect * 4 - dSelf * 0.18;
      if (dpc > range) s -= (dpc - range) * 0.3;
      if (dpc < 6) s -= (6 - dpc) * 1.2;
      if (g.retreat) s += dpc * 0.15;
      else s -= Math.abs(dpc - range * 0.6) * 0.05 * g.ty.aggr;
      if (g.flank) { var side = new T.Vector3(c.x - p.pos.x, 0, c.z - p.pos.z).normalize(), pf = new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); s += (1 - Math.abs(side.dot(pf))) * 2.5 * g.ty.coord; }
      if (c.edge) s += 0.6; if (c.low) s += 0.3;
      if (s > bs) { bs = s; best = c; }
    }
    return best;
  }

  // ------------------------------------------------------------------ the guard brain (fixed step)
  var tokens = 0;
  AI.step = function (dt) {
    var p = RP.G.player, df = RP.diff();
    tokens = 0;
    RP.G.guards.forEach(function (g) { if (g.alive && g.token) tokens++; });
    var maxTok = RP.settings.difficulty === 'hard' ? 4 : RP.settings.difficulty === 'easy' ? 2 : 3;
    for (var i = 0; i < RP.G.guards.length; i++) {
      var g = RP.G.guards[i];
      if (!g.alive) continue;
      if (g.zapT > 0) { g.zapT -= dt; g._tw = (g._tw || 0) - dt; if (g._tw <= 0 && g.actor.rag && g.zapT > 1.5) { g._tw = 0.09; RP.Rag.push(g.actor, _m.set(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(0.9)); } }
      if (g.down) { g.downT -= dt; if (g.downT <= 0 && RP.Rag.settled(g.actor)) { var r = RP.Rag.release(g.actor); g.pos.set(r.x, W.ground(r.x, r.z, g.pos.y + 1).y, r.z); g.yaw = r.yaw; g.actor.move('getUp'); g.down = false; g.stagger = 1.0; } else { if (g.actor.rag) g.pos.set(g.actor.rag.p.pelvis.x, g.pos.y, g.actor.rag.p.pelvis.z); continue; } }
      var dP = g.pos.distanceTo(p.pos);
      if (g.blindT > 0) {   // cannot see: stumbles about with a hand up
        g.blindT -= dt; g.sees = false; g.speed = M.approach(g.speed, 0.7, 4, dt); g.yaw += Math.sin(RP.G.time * 2.3 + i * 2) * 1.6 * dt; if (!g._bz || RP.G.time > g._bz) { g._bz = RP.G.time + 1.1; g.actor.playFull('stagger', { fade: 0.15, speed: 0.8 }); }
        moveBody(g, Math.sin(g.yaw + 2.6), Math.cos(g.yaw + 2.6), 0.6, dt, false); continue;
      }
      // far and calm: think rarely
      g.think -= dt;
      var thinkNow = g.think <= 0;
      if (thinkNow) g.think = g.state === 'combat' ? 0.12 : dP > 80 ? 0.6 : 0.22;
      g.fireCd -= dt; g.meleeCd -= dt; g.nadeT -= dt; g.stagger = Math.max(0, g.stagger - dt); g.dodgeT = Math.max(0, (g.dodgeT || 0) - dt);
      // ---- perception
      if (thinkNow) {
        var k = canSee(g, p), period = g.state === 'combat' ? 0.12 : dP > 80 ? 0.6 : 0.22;
        g.sees = k > 0;
        if (k > 0) {
          g.aware = Math.min(1.2, g.aware + k * period * (g.state === 'suspicious' ? 2.6 : 1.6) / Math.max(0.3, df.react));
          if (g.aware >= 1 || g.state === 'combat') {
            var fresh = g.state !== 'combat'; alertGuard(g, p.pos, false);
            // the first to see you has to call it in before anybody else knows (and before he fires): stopped in that moment, nobody ever hears of it
            if (fresh) { say(g, 'spot'); if (RP.Alert.enabled && RP.Alert.level === 0) { g.callT = 1.7 * df.react; g.react = Math.max(g.react, g.callT); RP.emit('guardSaw', g); } else RP.Alert.spotted(g); }
            RP.Alert.seen(p.pos);
          } else if (g.aware > 0.35 && g.state !== 'suspicious') { g.state = 'suspicious'; g.investigate = p.pos.clone(); g.searchT = 6; say(g, 'see'); RP.emit('suspicious', g); }
          else if (g.state === 'suspicious') g.investigate = p.pos.clone();
        } else if (g.state !== 'combat') g.aware = Math.max(0, g.aware - period * 0.12);
        // hearing
        for (var n = 0; n < RP.Combat.noises.length; n++) {
          var no = RP.Combat.noises[n]; if (no.src === g || (no.heard && no.heard[g.uid])) continue;
          no.heard = no.heard || {}; no.heard[g.uid] = 1;
          var dn = no.p.distanceTo(g.pos);
          if (dn < no.r * df.aware) {
            if (no.kind === 'shot' || no.kind === 'explosion') { if (g.state !== 'combat') { alertGuard(g, no.src && no.src.team === 'player' ? no.p : g.pos, false); say(g, 'spot'); RP.Alert.spotted(g); } }
            else if (g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious') {
              g.aware = Math.min(0.95, g.aware + 0.3); g.state = 'suspicious'; g.investigate = no.p.clone(); g.searchT = 7;
              if (Math.random() < 0.5) say(g, 'hear');
            }
          }
        }
      }
      if (g.callT > 0 && g.stagger <= 0) { g.callT -= dt; if (g.callT <= 0) RP.Alert.spotted(g); }
      if (g.stagger > 0 || g.dodgeT > 0) { g.speed = M.approach(g.speed, 0, 10, dt); continue; }
      // ---- behaviour
      if (g.state === 'idle' || g.state === 'patrol') calm(g, dt);
      else if (g.state === 'suspicious') suspicious(g, dt);
      else if (g.state === 'combat') combat(g, p, dt, dP, maxTok);
      else if (g.state === 'search') search(g, dt);
    }
  };
  function calm(g, dt) {
    g.actor._up = 'holdRifle';
    if (g.patrol) {
      var wp = g.patrol[g.pi];
      if (g.wait > 0) { g.wait -= dt; g.speed = M.approach(g.speed, 0, 6, dt); if (wp.yaw != null) g.yaw = M.approachAngle(g.yaw, wp.yaw, 2, dt); return; }
      var mv = goTo(g, wp.x, wp.z, dt);
      if (mv.d < 0.8 || g.stuckT > 3) { g.pi = (g.pi + 1) % g.patrol.length; g.wait = wp.wait == null ? 2 + Math.random() * 3 : wp.wait; g.path = null; g.stuckT = 0; return; }
      moveBody(g, mv.dx, mv.dz, TU.walk * 0.9, dt, true);
    } else {
      var d = Math.hypot(g.post.x - g.pos.x, g.post.z - g.pos.z);
      if (d > 1 && g.stuckT > 3) { g.post.x = g.pos.x; g.post.z = g.pos.z; g.stuckT = 0; g.path = null; }   // can't get back to his post: this is his post now
      else if (d > 1) { var m2 = goTo(g, g.post.x, g.post.z, dt); moveBody(g, m2.dx, m2.dz, TU.walk, dt, true); }
      else { g.speed = M.approach(g.speed, 0, 6, dt); g.wait -= dt; if (g.wait < 0) { g.wait = 4 + Math.random() * 5; g.lookYaw = g.post.yaw + (Math.random() - 0.5) * 1.6; } g.yaw = M.approachAngle(g.yaw, g.lookYaw == null ? g.post.yaw : g.lookYaw, 1.2, dt); }
    }
  }
  function suspicious(g, dt) {
    g.actor._up = 'aimIdle';
    if (g.stuckT > 2) { g.investigate = { x: g.pos.x, y: g.pos.y, z: g.pos.z }; g.stuckT = 0; g.path = null; }   // can't get there: look from here
    var t = g.investigate;
    var mv = goTo(g, t.x, t.z, dt);
    if (mv.d > 1.5) moveBody(g, mv.dx, mv.dz, TU.walk, dt, true);
    else { g.speed = M.approach(g.speed, 0, 6, dt); g.searchT -= dt; g.yaw += Math.sin(RP.G.time * 0.9 + g.post.x) * dt * 1.2; }
    if (g.searchT <= 0 || (mv.d < 1.5 && g.searchT < 3 && g.aware < 0.2)) { g.state = g.patrol ? 'patrol' : 'idle'; g.aware = 0; g.path = null; if (Math.random() < 0.5) say(g, 'calm'); }
    g.searchT -= dt * 0.3;
  }
  function search(g, dt) {
    g.actor._up = 'aimIdle';
    if (!g.searchPt || g.searchPtT <= 0 || g.stuckT > 1.5) {
      // a spot somewhere in the search circle that can be walked to (not inside a house or out over the cliff)
      var c = RP.Alert.searchCentre || g.lastSeen || g.pos, r = RP.Alert.searchR || 15, sx, sz;
      for (var k = 0; k < 8; k++) { sx = c.x + (Math.random() - 0.5) * r * 1.4; sz = c.z + (Math.random() - 0.5) * r * 1.4; if (W.navOk(sx, sz)) break; }
      g.searchPt = { x: sx, z: sz }; g.searchPtT = 6 + Math.random() * 5; g.stuckT = 0; g.path = null;
    }
    g.searchPtT -= dt;
    var mv = goTo(g, g.searchPt.x, g.searchPt.z, dt);
    if (mv.d > 1.2) moveBody(g, mv.dx, mv.dz, TU.walk * 1.3, dt, true); else { g.speed = 0; g.searchPtT -= dt * 2; g.yaw += dt * 0.8; }
    if (RP.Alert.level === 0) { g.state = g.patrol ? 'patrol' : 'idle'; g.aware = 0; g.path = null; }
  }
  function combat(g, p, dt, dP, maxTok) {
    var d = g.def;
    if (g.react > 0) { g.react -= dt; g.speed = M.approach(g.speed, 0, 8, dt); faceTo(g, g.lastSeen || p.pos, dt, 6); g.actor._up = 'aimIdle'; return; }
    var seen = g.sees, lastT = RP.G.time - g.lastSeenT;
    if (seen) { g.lastSeen = p.pos.clone(); g.lastSeenT = RP.G.time; }
    if (!p.alive) { g.state = 'search'; return; }
    // lost them for a while: search
    if (!seen && lastT > 9) { g.state = 'search'; g.cover = null; if (Math.random() < 0.5) say(g, 'lost'); return; }
    // reload
    if (g.mag <= 0) {
      if (g.reloadT <= 0) { g.reloadT = d.reload * 1.3; g.reloadT0 = g.reloadT; if (Math.random() < 0.4) say(g, 'reload'); RP.Audio.mech('magOut', g.pos); }
      g.reloadT -= dt; g.actor.reloadU = g.reloadT > 0 && g.reloadT0 ? 1 - g.reloadT / g.reloadT0 : -1;
      if (g.reloadT <= 0) { g.mag = d.mag; RP.Audio.mech('magIn', g.pos); }
    }
    // melee up close
    if (dP < 1.7 && g.meleeCd <= 0 && p.alive) {
      // played so the butt lands as the blow does (the strike connects 0.22 s into the move)
      g.meleeCd = 1.6; g.windup = 0.38; g.actor.move('gunWhip', { speed: 0.22 / 0.38 });
    }
    if (g.windup > 0) {
      g.windup -= dt; faceTo(g, p.pos, dt, 10);
      if (g.windup <= 0) {
        if (g.pos.distanceTo(p.pos) < 1.8) { g.yaw = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z); RP.Combat.melee(g, 1.8, 90, 16 * RP.diff().aggr, { knock: 1.4 }); }
      }
      g.speed = M.approach(g.speed, 0, 8, dt); return;
    }
    // grenade at a player who has been in cover a while
    if (g.grenades > 0 && g.nadeT <= 0 && seen && dP > 8 && dP < 26 && p.state === 'cover' && p.st > 4) {
      g.grenades--; g.nadeT = 14; say(g, 'nade');
      var tgt = p.pos.clone(), from = g.pos.clone(); from.y += 1.6;
      var dx = tgt.x - from.x, dz = tgt.z - from.z, L = Math.hypot(dx, dz), tf = L / 13;
      var v = new T.Vector3(dx / tf, (tgt.y - from.y + 0.5 * 9.8 * tf * tf) / tf, dz / tf);
      g.actor.playUpper('throw', { speed: 1.5 });
      RP.after(0.4, function () { if (g.alive) RP.Combat.throwProj('frag', g, from, v, WP.DEFS.frag); });
    }
    // cover: choose (or re-choose when flanked / every few seconds)
    g.coverT -= dt;
    if (!g.cover || g.coverT <= 0 || coverBroken(g, p)) {
      if (g.cover) g.cover.taken = null;
      g.cover = g.ty.stay && g.post ? null : pickCover(g, p);
      if (g.cover) { g.cover.taken = g; if (g.flank && Math.random() < 0.3) say(g, 'flank'); }
      g.coverT = 6 + Math.random() * 6; g.atCover = false; g.path = null;
    }
    var shooting = false; g.running = false;
    if (g.cover && !g.atCover) {
      var mv = goTo(g, g.cover.x, g.cover.z, dt);
      // run there, looking where they are going; firing on the way (at a lower rate) only while that is roughly at the
      // player. Nobody runs sideways at full tilt with a rifle up
      var onWay = seen && (mv.dx * (p.pos.x - g.pos.x) + mv.dz * (p.pos.z - g.pos.z)) > 0.75 * dP;
      moveBody(g, mv.dx, mv.dz, (onWay ? 3.0 : 3.9) * (g.retreat ? 1.2 : 1), dt, !onWay);
      if (onWay) faceTo(g, p.pos, dt, 8);
      g.running = !onWay && g.speed > 2.6;
      if (mv.d < 0.5 || (mv.d < 1.5 && g.stuckT > 1)) { g.atCover = true; g.peekT = 0.6 + Math.random(); g.peek = 0; }   // (near enough, and something is in the way: take cover here)
      else if (g.stuckT > 2) { g.badCover = g.cover; g.cover.taken = null; g.cover = null; g.stuckT = 0; }   // can't get there: choose another spot
      shooting = onWay && Math.random() < 0.5;
    } else if (g.cover && g.atCover) {
      g.speed = M.approach(g.speed, 0, 10, dt);
      // hide <-> peek cycle
      g.peekT -= dt;
      if (g.peekT <= 0) { g.peek = g.peek ? 0 : 1; g.peekT = g.peek ? 1.2 + Math.random() * 1.4 * g.ty.aggr : 0.8 + Math.random() * 1.6 * (1 - g.ty.aggr); if (g.peek) g.burst = 0; }
      if (g.mag <= 0) g.peek = 0;
      faceTo(g, g.lastSeen || p.pos, dt, 8);
      shooting = g.peek && seen;
      // push in sometimes
      if (g.ty.aggr > 0.6 && Math.random() < dt * 0.05 * g.ty.aggr) { g.coverT = 0; }
    } else {
      // no cover: strafe and shoot, or close in
      g.strafeT -= dt;
      if (g.strafeT <= 0) { g.strafeDir = Math.random() < 0.5 ? 1 : -1; g.strafeT = 1 + Math.random() * 2; }
      var to = p.pos.clone().sub(g.pos); to.y = 0; var dd = to.length(); to.normalize();
      if (g.stuckT > 0.6) { g.strafeDir = -(g.strafeDir || 1); g.stuckT = 0; }
      var side = new T.Vector3(-to.z, 0, to.x).multiplyScalar(g.strafeDir), want = side, closing = false;
      if (dd > (d.range ? d.range[1] * 0.5 : 20)) { var mc = goTo(g, p.pos.x, p.pos.z, dt); want = _want.set(mc.dx, 0, mc.dz); closing = true; }   // close in along a path (straight at the player ran into the first wall between)
      var turned = closing && !seen;   // (coming round a corner: he looks where he is going until he sees them)
      if (!g.ty.stay) moveBody(g, want.x, want.z, closing ? 3.0 : dd > 12 ? 2.1 : 1.5, dt, turned); else g.speed = 0;
      if (!turned) faceTo(g, p.pos, dt, 8);
      g.running = turned; shooting = seen;
    }
    // attack tokens: only a few shoot at once
    if (shooting && !g.token && (tokens < maxTok || dP < 8)) {   // (right in front of you nobody waits for a turn)
      g.token = true; tokens++; }
    if (!shooting && g.token && Math.random() < dt * 0.8) { g.token = false; tokens--; }
    g.actor._up = g.running || (g.cover && g.atCover && !g.peek) ? 'holdRifle' : 'aimIdle';
    g.crouch = g.cover && g.atCover && g.cover.low && !g.peek ? 1 : 0;
    if (shooting && g.token && g.mag > 0 && g.reloadT <= 0 && g.fireCd <= 0) guardFire(g, p, dP);
  }
  function coverBroken(g, p) {
    if (!g.cover || !g.atCover) return false;
    var c = g.cover, pc = new T.Vector3(p.pos.x - c.x, 0, p.pos.z - c.z).normalize();
    return pc.x * c.dx + pc.z * c.dz < 0.2;   // the player got round it
  }
  function faceTo(g, pt, dt, rate) { g.yaw = M.approachAngle(g.yaw, Math.atan2(pt.x - g.pos.x, pt.z - g.pos.z), rate, dt); }
  var _m = new T.Vector3();
  function guardFire(g, p, dP) {
    var d = g.def, df = RP.diff();
    g.mag--; g.burst++;
    var rate = 60 / d.rpm;
    // bursts: auto weapons fire 3-6 rounds then pause
    if (d.auto && g.burst >= 3 + Math.floor(Math.random() * 4)) { g.burst = 0; g.fireCd = 0.5 + Math.random() * 0.9; }
    else if (d.auto) g.fireCd = (g.fireCd < -rate ? 0 : g.fireCd) + rate;   // on the clock, like the player's guns
    else g.fireCd = Math.max(rate, 0.45 + Math.random() * 0.5);
    var mz = g.model ? g.model.userData.muzzle.getWorldPosition(_m) : g.actor.chest(_m);
    // hit chance: accuracy x distance x player speed x cover x warm-up
    var range = d.range ? d.range[1] : 40;
    var pk = 0.75 * g.ty.acc * df.acc * M.clamp(1.15 - dP / (range * 1.2), 0.15, 1) * (p.speed > 4 ? 0.55 : p.speed > 1.8 ? 0.75 : 1) * (p.state === 'cover' ? 0.55 : 1) * (p.state === 'roll' ? 0.3 : 1) * Math.min(1, (RP.G.time - g.lastSeenT < 0.1 ? 0.5 : 0.5) + g.burst * 0.12);
    var tgt = p.actor.chest(new T.Vector3());
    if (Math.random() > pk) {
      // a near miss: somewhere round the player
      var off = new T.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.4, (Math.random() - 0.5) * 2).normalize().multiplyScalar(0.5 + Math.random() * 1.2);
      tgt.add(off);
    }
    var dir = tgt.sub(mz).normalize();
    RP.Combat.fire(g, mz.clone(), dir, d, { spread: 0.4, dmgMul: 0.5 });
    RP.GunModels.shot(g.model); RP.FX.muzzle(mz, dir, d.dmg > 50 || d.pellets ? 'big' : d.shell === 1 ? 'long' : 'small');
    RP.Audio.shot(d.snd, mz.clone(), { gain: 0.9 });
    g.actor.playUpper(d.oneHand ? 'firePistol' : 'fire', { fade: 0.03, speed: 1.3 });
    if (!d.pellets && dP < 25) RP.FX.shell(g.model ? g.model.userData.eject.getWorldPosition(_m) : mz, _t.set(-dir.z, 0, dir.x), d.shell || 0);
  }

  // ------------------------------------------------------------------ civilians
  AI.stepCivs = function (dt) {
    var p = RP.G.player;
    RP.G.civilians.forEach(function (c) {
      c.think -= dt;
      if (c.think <= 0) {
        c.think = 0.3;
        // a gun pointed at them, or shots / explosions close by
        if (p.alive && (p.aiming || p.fireHeld) && !RP.Weapons.DEFS[p.cur].melee && c.pos.distanceTo(p.pos) < 14) {
          var aim = RP.Cam.aimRay(), to = c.pos.clone().add(new T.Vector3(0, 1.2, 0)).sub(aim.o).normalize();
          if (to.dot(aim.dir) > 0.96) c.scare(p.pos, 3);
        }
        RP.Combat.noises.forEach(function (n) { if ((n.kind === 'shot' || n.kind === 'explosion') && n.p.distanceTo(c.pos) < n.r * 0.7) c.scare(n.p, n.kind === 'explosion' ? 5 : 3); });
      }
      if (c.state === 'flee') {
        if (c.talk) { c.actor.stopFull(0.2); c.talk = false; }
        if (!c.path) {
          // away from the danger if the streets go that way, else as near that way as they allow (a way straight off
          // the terrace's edge or into a house is no way: they ran on the spot against it); cornered, they cower
          var away = c.pos.clone().sub(c.from), a0 = Math.atan2(away.z, away.x), L = 25 + Math.random() * 15;
          for (var k = 0; k < 7 && !c.path; k++) {
            var fa = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55, fx = c.pos.x + Math.cos(fa) * L, fz = c.pos.z + Math.sin(fa) * L;
            if (W.navOk(fx, fz)) c.path = W.path(c.pos.x, c.pos.z, fx, fz, 4000, c.pos.y);
          }
          if (!c.path) { c.state = 'cower'; c.cowerT = 6 + Math.random() * 4; c.speed = 0; return; }
          c.pathI = c.path.snapped ? 0 : 1; c.fleeT = 10;
        }
        c.fleeT -= dt;
        var wp = c.path[Math.min(c.pathI, c.path.length - 1)], dx = wp.x - c.pos.x, dz = wp.z - c.pos.z, dd = Math.hypot(dx, dz);
        if ((dd < 0.7 || (dd < 1.6 && c.stuckT > 0.5)) && c.pathI < c.path.length - 1) c.pathI++;
        if (c.stuckT > 1.5) { var ra = Math.random() * 6.28; c.path = null; c.stuckT = 0; c.from = c.pos.clone().add(new T.Vector3(Math.cos(ra), 0, Math.sin(ra))); }   // blocked: run another way
        else if ((dd < 0.7 && c.pathI >= c.path.length - 1) || c.fleeT <= 0) { c.state = 'cower'; c.cowerT = 8 + Math.random() * 6; c.speed = 0; }
        else moveBody(c, dd ? dx / dd : 0, dd ? dz / dd : 0, 4.6, dt, true);
      } else if (c.state === 'cower') {
        c.speed = M.approach(c.speed, 0, 8, dt); c.cowerT -= dt;
        if (c.cowerT <= 0 && RP.Alert.level === 0) { c.state = 'idle'; c.fear = 0; c.path = null; }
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
          if (ed < 0.5) { if (c.pathI < c.path.length - 1) c.pathI++; else c.path = null; }
          moveBody(c, ed ? ex / ed : 0, ed ? ez / ed : 0, c.pace || TU.walk * 0.85, dt, true);   // (pace: somebody keeping up with the player, js/story/kit.js)
        } else c.speed = M.approach(c.speed, 0, 6, dt);
      }
    });
  };

  // ------------------------------------------------------------------ animation (per rendered frame)
  var _cc = new T.Vector3();
  var GSW = { empty: false, reload: -1 };
  AI.frame = function (dt) {
    RP.G.guards.forEach(function (g) {
      var a = g.actor;
      if (RP.Rag.atRest(a)) return;   // a body lying still stays as it was last posed
      a.root.position.copy(g.rpos || g.pos); a.root.rotation.y = g.ryaw != null ? g.ryaw : g.yaw;
      if (!g.alive || g.down) { if (a.rag || a.dead || g.ko) a.update(dt); return; }
      var rel = M.wrap(g.moveYaw - g.yaw);
      // a pistol stays down at the side until there is trouble (on post or on patrol the arms hang and swing)
      var up = g.actor._up || 'holdRifle'; if (g.def.oneHand) up = /aim/i.test(up) ? 'aimPistol' : g.state === 'idle' || g.state === 'patrol' ? null : 'holdPistol';
      a.setUpper(up, 0.25);
      var up2 = g.state === 'combat' && !g.running, low = g.crouch && g.speed < 0.3;
      a.setIdle(low ? 'hide' : null);
      a.drive({ speed: g.speed, dir: rel, strafe: up2 ? 1 : 0, ready: up2 ? 1 : 0, stealth: g.crouch || 0, sprint: 0, turnRate: 0 });
      if (g.state === 'combat' && g.lastSeen) {
        var e = g.actor.chest(new T.Vector3()), t = RP.G.player.actor.chest(new T.Vector3()), dy = t.y - e.y, dh = Math.hypot(t.x - e.x, t.z - e.z);
        a.setAim(Math.atan2(dy, dh), 0); a.weaponAim = g.actor._up === 'aimIdle' || g.actor._up === 'aimPistol' ? 1 : 0; a.weaponPitch = Math.atan2(dy, dh);
      } else { a.setAim(0, 0); a.weaponAim = 0; a.weaponPitch = 0; }
      a.update(dt); if (g.model && g.model.userData.w && a.lodLevel === 0) { GSW.empty = g.mag === 0; RP.GunModels.work(g.model, dt, GSW); }
    });
    RP.G.civilians.forEach(function (c) {
      var a = c.actor; a.root.position.copy(c.rpos || c.pos); a.root.rotation.y = c.ryaw != null ? c.ryaw : c.yaw;
      a.root.visible = RP.R.camera.position.distanceTo(_cc.set(a.root.position.x, a.root.position.y + 1.5, a.root.position.z)) > 1.1;   // (a head right in front of the camera filled the screen)
      a.setIdle(c.state === 'cower' ? 'cower' : c.talk && c.state === 'idle' ? 'chat' : null);
      a.drive({ speed: c.speed, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: c.speed > 4 ? 1 : 0 });
      a.update(dt);
    });
  };

  // ==================================================================================== alert level
  var AL = RP.Alert = { level: 0, prog: 0, seenT: -99, searchCentre: null, searchR: 0, coolT: 0, reinf: [], spawned: 0, enabled: true };
  AL.reset = function (enabled) { AL.level = AL.floor = 0;   // (floor: a chase keeps the alert up, and nobody on the radio says it is over)
    AL.prog = 0; AL.seenT = -99; AL.searchCentre = null; AL.searchR = 0; AL.spawned = 0; AL.enabled = enabled !== false; AL.reinfT = 0; RP.Audio.alarm(false); RP.emit('alert', 0); };
  AL.spotted = function (g) { if (!AL.enabled) return; if (AL.level === 0) set(1, g); AL.seen(RP.G.player.pos); };
  AL.seen = function (pos) { AL.seenT = RP.G.time; AL.searchCentre = pos.clone(); };
  AL.event = function (kind) { if (!AL.enabled || AL.level === 0) return;   // (nobody knows yet: a kill nobody noticed raises nothing)
    AL.prog += kind === 'kill' ? 1 : 0.25; check(); };
  function set(l, g) {
    l = M.clamp(l, 0, 5); if (l === AL.level) return;
    var up = l > AL.level; AL.level = l;
    if (up) {
      RP.Audio.radio(); RP.emit('sub', 'Radio: ' + RP.t(RADIO[Math.min(RADIO.length - 1, l - 1)], { p: RP.t(placeName(RP.G.player.pos)) }), 3);
      RP.Audio.ui('alert');
      if (l >= 3) RP.Audio.alarm(true);
      AL.reinfT = 3 + Math.random() * 3;
    } else {
      RP.Audio.radio(); RP.emit('sub', 'Radio: ' + RADIO_DOWN[Math.min(RADIO_DOWN.length - 1, Math.max(0, 2 - l))], 3);
      if (l < 3) RP.Audio.alarm(false);
    }
    RP.emit('alert', l);
  }
  AL.set = set;
  var NEED = [0, 2, 5, 9, 14];   // progress (kills, plus a little per few seconds of fighting) to reach tiers 2..5
  function check() { for (var l = 4; l >= 1; l--) if (AL.prog >= NEED[l] && AL.level < l + 1) { set(l + 1); break; } }
  AL.step = function (dt) {
    if (!AL.enabled || AL.level === 0) return;
    var p = RP.G.player, since = RP.G.time - AL.seenT;
    if (since < 1) AL.prog += dt * 0.06;
    check();
    AL.searchR = 18 + AL.level * 10;
    // cool down: out of sight, and out of the search circle
    var outside = !AL.searchCentre || p.pos.distanceTo(AL.searchCentre) > AL.searchR;
    var anySees = RP.G.guards.some(function (g) { return g.alive && g.sees; });
    if (anySees) AL.coolT = 0;
    else AL.coolT += dt * (outside ? 1.6 : 0.6);
    RP.G.guards.forEach(function (g) { if (g.alive && g.state === 'combat' && RP.G.time - g.lastSeenT > 9) g.state = 'search'; });
    if (AL.coolT > TU.alertCool[AL.level] && AL.level > AL.floor) { AL.coolT = 0; AL.prog = Math.min(AL.prog, NEED[Math.max(0, AL.level - 2)] || 0); set(AL.level - 1); }
    // reinforcements by tier
    AL.reinfT -= dt;
    if (AL.reinfT <= 0 && RP.G.mission && RP.G.mission.reinforce !== false) {
      AL.reinfT = 14 - AL.level;
      var alive = RP.G.guards.filter(function (g) { return g.alive; }).length;
      var cap = [0, 6, 8, 11, 13, 15][AL.level];
      if (alive < cap) reinforce(AL.level);
    }
  };
  function reinforce(level) {
    var p = RP.G.player, spots = (RP.G.mission && RP.G.mission.spawns) || RP.map.spawns || [];
    // a spawn point out of the player's sight, 35-80 m away
    var cands = spots.filter(function (s) { var d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); return d > 30 && d < 90 && !W.los(p.pos.x, p.pos.y + 1.6, p.pos.z, s.x, (s.y || W.terrainH(s.x, s.z)) + 1.6, s.z); });
    if (!cands.length) return;
    var s = cands[Math.floor(Math.random() * cands.length)];
    var team = level <= 1 ? ['sentry', 'sentry'] : level === 2 ? ['sentry', 'enforcer'] : level === 3 ? ['enforcer', 'shotgunner', 'enforcer'] : level === 4 ? ['elite', 'enforcer', 'elite'] : ['elite', 'gunner', 'elite', 'elite'];
    team.forEach(function (t, i) {
      var g = AI.spawnGuard(t, { x: s.x + (i % 2) * 1.5, z: s.z + Math.floor(i / 2) * 1.5, y: s.y, yaw: Math.atan2(p.pos.x - s.x, p.pos.z - s.z) });
      alertGuard(g, AL.searchCentre || p.pos, false); g.react = 0.5;
      if (RP.Warm) RP.Warm(g);
    });
    AL.spawned += team.length;
    RP.emit('sub', 'Radio: ' + ['Team in position.', 'Response team arriving.', 'Second squad on site.', 'Elite squad deployed.'][Math.min(3, level - 1)], 2.5);
  }
})();
