/*
 * Guards and robbers, the alarm, and bystanders put in by hand (RP.AI, RP.Alert).
 *
 * RP.AI.spawnGuard(type, {x, y, z, yaw}, o): Bastion Security: 'sentry' (a pistol, not paid enough for this), 'enforcer' (the response
 * team: goes round, throws flash cans), 'elite' (the heavy: armour, a shotgun, walks at you; his reload is your turn), 'marksman'.
 * Robbers: 'crook' (nervous, runs) and 'bruiser' (big, comes straight at you, bat or machine pistol).
 *   o: { patrol: [{x, z, yaw, wait}], weapon: id, fists: true, kind: body, name, passive (does nothing until hurt or told), asleep, calm (slow to
 *   notice), brave (never gives up) }.  Change g.passive while they stand there: true calms them down, false makes them look again.
 *
 * How a fight goes. Somebody sees or hears you -> calls out (and calls it in: stopped in that moment, nobody ever hears of it). Everybody on
 * that side acts on where you were LAST SEEN, not on where you are. They get behind what is really there (W.coverNear: cars, corners, stoops),
 * step out or stand up to fire a burst, and go back. One at a time goes round while another keeps you busy, and they say so. Only a few fire at
 * once; their first rounds always miss, then they find you, and lose you again when you break the line. Nobody fires from outside your
 * picture without shouting first. Rounds close by keep them down. As their friends fall they fall back, give up, or run.
 * State: idle | patrol | suspicious | combat | search; g.out: 'yield' (hands up) or 'run' (g.ko is true for both: they no longer count).
 *
 * RP.Alert.level 0..5: how much noise there has been. RP.Alert.backup = n: that many more guards may still come (missions set it).
 * Bystanders (spawnCiv) can't be hurt: they run and cower.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING, WP = RP.Weapons;
  var AI = RP.AI = { _uid: 0 };
  var D2R = Math.PI / 180;
  // nerve: how likely he stays when things go badly · walk: comes on without cover · can: what he throws
  var TYPES = {
    sentry:   { kind: 'sentry', side: 'bastion', hp: 95, armour: 0, acc: 0.4, react: 0.9, aggr: 0.35, coord: 0.2, nerve: 0.5, weapon: 'corsa', sight: 34, fov: 110, name: 'Guard' },
    enforcer: { kind: 'enforcer', side: 'bastion', hp: 115, armour: 40, acc: 0.55, react: 0.6, aggr: 0.7, coord: 0.85, nerve: 0.8, weapon: 'tern', sight: 42, fov: 120, name: 'Response', can: 'flash', cans: 1 },
    elite:    { kind: 'elite', side: 'bastion', hp: 170, armour: 120, acc: 0.6, react: 0.75, aggr: 1, coord: 0.3, nerve: 0.95, weapon: 'breaker', sight: 40, fov: 110, name: 'Heavy', walk: true },
    marksman: { kind: 'marksman', side: 'bastion', hp: 90, armour: 0, acc: 0.8, react: 1, aggr: 0.2, coord: 0.4, nerve: 0.7, weapon: 'longreach', sight: 90, fov: 80, name: 'Marksman', stay: true },
    crook:    { kind: 'robber', side: 'crooks', hp: 80, armour: 0, acc: 0.36, react: 0.7, aggr: 0.5, coord: 0.25, nerve: 0.4, weapon: 'corsa', sight: 32, fov: 120, name: 'Robber' },
    bruiser:  { kind: 'robber', side: 'crooks', hp: 135, armour: 0, acc: 0.42, react: 0.6, aggr: 1, coord: 0.2, nerve: 0.65, weapon: 'wren', sight: 32, fov: 120, name: 'Big Robber', walk: true }
  };
  TYPES.shotgunner = Object.assign({}, TYPES.enforcer, { weapon: 'breaker', aggr: 0.9 }); TYPES.gunner = Object.assign({}, TYPES.enforcer, { weapon: 'gale' });
  AI.TYPES = TYPES;
  // What they shout. '<key>.crooks' is the robbers' own; {p}: the street you are on. Spanish in js/es/action.js
  var LINES = {
    spot: ['Hey! Hands where I can see them!', 'Stop! Bastion Security!', 'You! Stop right there!', 'That\'s them! On {p}!'],
    'spot.crooks': ['Who\'s this? Get rid of them!', 'Wrong street, friend!', 'Somebody\'s here! Do something!'],
    see: ['Hello? Is somebody there?', 'I saw that. What was that?', 'Is that person meant to be here?'], 'see.crooks': ['Who\'s that?', 'We\'ve got company. Maybe.'],
    hear: ['Did you hear that?', 'What was that noise?', 'I\'ll take a look. I always take the look.'], 'hear.crooks': ['Shh. You hear that?', 'What was that?'],
    lost: ['Where did they go?', 'I had them a second ago.', 'Spread out. Check behind the cars.'], 'lost.crooks': ['Are they gone?', 'I can\'t see them. I don\'t like it.'],
    calm: ['Nothing. Pigeons.', 'All quiet. As I said.', 'Nobody. Back to my sandwich.'], 'calm.crooks': ['Nobody there. Relax.', 'You\'re seeing things.'],
    down: ['Man down!', 'They got one of us!', 'He\'s down! He\'s down!'], 'down.crooks': ['They dropped him!', 'This was meant to be easy!'],
    body: ['There\'s one of ours on the floor!', 'Hey. Hey! Wake up! ... We have a problem!'], 'body.crooks': ['Why\'s he lying down?', 'Somebody got to him!'],
    reload: ['Reloading!', 'I\'m out, cover me!', 'Changing mags!'],
    coverme: ['I\'ve got you!', 'Go, go!', 'Covering!'],
    nade: ['Flash out! Close your eyes!', 'Throwing a flash!'],
    theirs: ['Look out! Move!', 'Get back, get back!'],
    flank: ['I\'m going round the side!', 'Keep them busy, I\'m going round!', 'I\'ll get behind them!'], 'flank.crooks': ['I\'ll go round!', 'Keep them looking at you!'],
    car: ['Behind the car!', 'They\'re using the car!'], corner: ['They\'re round the corner!', 'By the corner, watch it!'],
    up: ['They\'re on the fire escape!', 'I\'m going up after them!', 'Up there! Why is it always up?'], 'up.crooks': ['They\'re going up! After them!', 'Hey! Come down from there!'],
    toofar: ['No. I\'m not jumping that.', 'They went over the roofs!', 'Forget it. I don\'t do heights.'],
    pinned: ['I can\'t move!', 'I\'m stuck here!', 'Too close, too close!'],
    behind: ['Behind you!', 'Drop it! Behind you!', 'Hey! Turn around!'], 'behind.crooks': ['Surprise!', 'Behind you, genius!'],
    back: ['Fall back! Fall back!', 'Get back to the next corner!'], 'back.crooks': ['Back up, back up!'],
    push: ['Coming to you!', 'Here I come. Take your time.'], 'push.crooks': ['I\'m right here!', 'Come on then!'],
    quit: ['All right! All right! I give up!', 'Don\'t shoot! I only do weekends!', 'Okay! It\'s not my money!'], 'quit.crooks': ['Okay! You win! Take it!', 'Don\'t shoot! It was his idea!'],
    run: ['No. No, I\'m going home.', 'They don\'t pay me for this!'], 'run.crooks': ['I\'m out of here!', 'Forget it! Run!'],
    arm: ['My hand!', 'Argh, my gun!'],
    hurt: ['I\'m hit!', 'That hurt!']
  };
  // two at their posts, with nothing to do
  var CHAT = [
    ['Did they fix the coffee machine?', 'They took the coffee machine.'], ['If I say ten-four, what do you say?', 'I say please stop.'], ['My feet hurt.', 'You\'ve been here nine minutes.'],
    ['What are we guarding, anyway?', 'A door. It\'s a good door.'], ['Is that my jacket?', 'It says Bastion on it. They all do.'], ['You ever catch anybody?', 'I caught a cold once.'],
    ['Lunch is at one.', 'You had lunch at eleven.'], ['The new radio works.', 'Then why are you shouting?']
  ];
  var CHAT2 = [['Is this the right place?', 'It says so on the bag.'], ['You said ten minutes.', 'It\'s been two.'], ['Did you bring the bags?', 'I thought you had the bags.']];
  AI.LINES = LINES; AI.CHAT = CHAT.concat(CHAT2);
  var RADIO = ['Control to all units. Somebody\'s on {p} who shouldn\'t be.', 'All units, {p}. That means everybody.', 'Response team, get your boots on.', 'Send the big ones. Now.', 'Everyone we have. And wake up the weekend shift.'];
  var RADIO_DOWN = ['Control. We lost them. Have a look round.', 'Control. Stay sharp, everybody.', 'Control. All clear. Fill in your forms.'];
  function own(k, g) { return g && g.ty.side === 'crooks' && LINES[k + '.crooks'] || LINES[k]; }
  AI.line = function (key, g) {
    var l = own(key, g); if (!l) return '';
    return RP.t(l[Math.floor(Math.random() * l.length)], { p: placeName(RP.G.player.pos) });
  };
  function placeName(p) { return RP.Roads && RP.Roads.name && RP.Roads.name(p.x, p.z) || RP.t('this street'); }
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
  // A place worked out on a map can lie inside a house (a mission spreads its men along a straight line from one street to the next): walls
  // all round, no way out, a red dot that never comes. Once the walking map there is in, he is put at the nearest spot under the open
  // sky that the street can be reached from. Rooms people can walk into are left alone, and so is anybody up on a roof or a floor
  function seat(g) {
    var N = W.nav; if (!N || g.seatV === N.v || g.down || g.out) return;
    var x = g.pos.x, z = g.pos.z, R = N.nx * N.cell, i, r, k; if (x < N.x0 + 6 || z < N.z0 + 6 || x > N.x0 + R - 6 || z > N.z0 + R - 6) return;
    g.seatV = N.v; if (Math.abs(g.pos.y - N.y) > 1.2 || g.state === 'combat' && W.navOk(x, z)) return;
    if (!W.blocked(x, g.pos.y + 0.1, z, 0.2, 1.5) && (W.navOk(x, z) || !(W.roofAt && W.roofAt(x, z) > 0.5))) return;   // (in a wall or a parked car; roofAt only while the walls themselves aren't in yet)
    var L = RP.Rooms && RP.Rooms.list || []; for (i = 0; i < L.length; i++) if (L[i].st === 'coming' && Math.hypot(L[i].x - x, L[i].z - z) < 40) { g.seatV = -1; return; } else if (L[i].st === 'in' && L[i].has(x, z, g.pos.y + 0.5)) return;
    var c = RP.Roads && RP.Roads.snap && RP.Roads.snap(x, z, undefined, null, g.pos.y), tries = 0, tight, D;
    // first open ground with room round it and between the men, then whatever there is
    for (tight = 0; tight < 2; tight++) for (r = 1, tries = 0, D = tight ? 1.4 : 3; r < 40 && tries < 4; r += r < 12 ? 1 : 2.5) for (k = 0; k < 16 && tries < 4; k++) {
      var a = k * Math.PI / 8 + r, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (!W.navOk(nx, nz) || !tight && !(W.navOk(nx + 2, nz) && W.navOk(nx - 2, nz) && W.navOk(nx, nz + 2) && W.navOk(nx, nz - 2))) continue;
      for (i = 0; i < RP.G.guards.length; i++) { var o = RP.G.guards[i]; if (o !== g && Math.abs(o.pos.x - nx) < D && Math.abs(o.pos.z - nz) < D) break; } if (i < RP.G.guards.length) continue;
      var y = W.ground(nx, nz, g.pos.y + 1.2).y; if (Math.abs(y - g.pos.y) > 1 || W.blocked(nx, y + 0.1, nz, TU.radius, 1.5)) continue;
      tries++; if (c && !W.path(nx, nz, c.x, c.z, 5000, y)) continue;   // (a yard with walls round it is no better)
      g.pos.set(nx, y, nz); g.post.x = nx; g.post.z = nz; g.path = null; g.cover = null; g.actor.root.position.copy(g.pos); AI.seated = (AI.seated || 0) + 1; return;
    }
  }
  AI.spawnGuard = function (type, spot, opts) {
    opts = opts || {};
    spot = { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw };
    var ty = TYPES[type] || TYPES.sentry, df = RP.diff(), K = RP.Chars.KINDS;
    var a = RP.Chars.spawn(opts.kind || (K[ty.kind] ? ty.kind : 'guest'), opts.body ? { body: opts.body } : undefined);   // (body: one of the people on the street, with kind 'guest')
    RP.R.scene.add(a.root);
    var y = spot.y != null ? spot.y : W.ground(spot.x, spot.z, W.terrainH(spot.x, spot.z) + 1.4).y   /* street level, not a roof above it */;
    clearSpot(spot, y); if (spot.y != null) y = spot.y;
    var g = {
      actor: a, team: 'guard', type: type, ty: ty, alive: true, radius: TU.radius, pos: new T.Vector3(spot.x, y, spot.z), yaw: spot.yaw || 0,
      hp: ty.hp * df.hp, maxHp: ty.hp * df.hp, armour: ty.armour, weapon: opts.fists ? 'fists' : opts.weapon || ty.weapon, mag: 0, aware: 0, state: opts.patrol ? 'patrol' : 'idle',
      post: { x: spot.x, z: spot.z, yaw: spot.yaw || 0 }, patrol: opts.patrol || null, pi: 0, wait: Math.random() * 3,
      path: null, pathI: 0, repath: 0, speed: 0, moveYaw: 0, think: Math.random() * 0.3, lastSeen: null, lastSeenT: -99, seeT: 0,
      cover: null, coverT: 0, peek: 0, burst: 0, fireCd: 0, meleeCd: 0, cans: ty.cans || 0, passive: !!opts.passive, asleep: !!opts.asleep, calm: !!opts.calm, brave: !!opts.brave, name: opts.name, sup: 0, expo: 0, rounds: 0, reloadT: 0,
      stagger: 0, down: false, ko: false, investigate: null, searchT: 0, flank: false, sees: false, token: false, react: 0, barkT: 0, strafeT: 0
    };
    var d = WP.DEFS[g.weapon]; g.mag = d.mag || 0; g.def = d; g.uid = ++AI._uid;
    var m = d.unarmed ? null : WP.model(g.weapon); if (m) a.hold(m); g.model = m; if (ty.kind === 'robber' && a.setMask) a.setMask(true);
    g.suppress = function (k, who) { if (g.alive && !g.ko && !(who && who.ty && who.ty.side === ty.side)) g.sup = Math.min(160, g.sup + 25 + 15 * k); };   // a round went past his head
    g.takeDamage = function (amt, info) { damage(g, amt, info); };
    // two darts and a few seconds on the ground; a flash in the eyes
    g.zap = function (sec, info) { if (!g.alive || g.ko) return; g.takeDamage(info.weapon.dmg, info); if (!g.alive) return; g.callT = 0; if (!g.down) { g.actor._vel = new T.Vector3(); RP.Rag.start(g.actor, new T.Vector3(info.dir.x * 0.4, 0.2, info.dir.z * 0.4), info.point); } if (g.fol) RP.Escape.let(g); g.down = true; g.zapped = true; g.downT = g.zapT = sec; drop(g); g.path = null; };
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
  var ZERO3 = new T.Vector3();
  function damage(g, amt, info) {
    if (!g.alive) { if (g.actor.rag && info && info.dir) RP.Rag.push(g.actor, info.dir.clone().multiplyScalar(info.force || 1), info.point); return; }
    if (g.ko && !g.out) return;
    var from = info && info.from, mine = from && from.team === 'player', dir = info && info.dir, region = info && info.region, melee = info && info.melee;
    if (from && from !== g && from.team === 'guard' && from.ty.side === g.ty.side) return;   // (never each other)
    var calm = g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious';
    g.passive = false; g.asleep = false;
    // a silenced round into somebody who has not noticed anything puts him down: head, or chest when he wears no armour
    if (calm && !g.out && mine && info.bullet && info.weapon && info.weapon.suppressed && (region === 'head' || region === 'torso' && !(g.armour > 0))) { g.hp = 0; g.quiet = true; kill(g, info); return; }
    if (g.armour > 0 && region === 'torso' && !melee) { var ab = Math.min(g.armour, amt * 0.5); g.armour -= ab; amt -= ab; }   // what the vest takes
    if (melee && g.type === 'elite' && Math.random() < 0.3 && !g.stagger && RP.G.player.counterT <= 0) { g.dodgeT = 0.4; g.actor.move('dodge'); return; }
    g.hp -= amt; g.sup = Math.min(160, (g.sup || 0) + 100); g.hurtT = RP.G.time;
    if (mine && !g.out) { alertGuard(g, from.pos, true); share(g); }
    if (dir) g.actor.flinch(-dir.x, -dir.z, Math.min(1.2, amt / 30), info.part || region, info.point);
    if (g.hp <= 0) { kill(g, info); return; }
    // what it does to him depends on where it lands and from which side
    var fwd = dir ? dir.x * Math.sin(g.yaw) + dir.z * Math.cos(g.yaw) : 0, near = info && info.weapon && info.weapon.pellets && from && from.pos.distanceTo(g.pos) < 5;
    if (info && (info.explosion || info.car || melee && info.force > 2 || near && region !== 'arm' && g.armour <= 0)) {
      g.actor._vel = new T.Vector3(); RP.Rag.start(g.actor, dir.clone().multiplyScalar(info.force || 3).setY(info.explosion ? 3.5 : 1.2), info.point);
      if (g.fol) RP.Escape.let(g); g.down = true; g.downT = 2.2 + Math.random(); drop(g); g.path = null;
    } else if (region === 'leg' && amt > 8) {                          // off his feet for a moment, then limping
      g.stagger = 0.7; g.limpT = 5; g.actor.move('stumble', { speed: 1.1 }); g.burst = 0;
    } else if (region === 'arm' && !melee && g.model && !g.out) {      // spoils his aim; a heavy round there costs him the gun
      g.armT = 1.4; if (amt > 24 || amt > 11 && Math.random() < 0.25) { say(g, 'arm', true); disarm(g, dir); nerve(g, 0.5); }
    } else if (fwd > 0.5 && (amt > 14 || melee)) { g.stagger = 0.6; g.actor.move('stumble', { speed: 1.2 }); g.burst = 0; }   // from behind: thrown forward
    else if (amt > 22 || melee && info.force > 1 || region === 'head') { g.stagger = melee ? 0.7 : 0.45; g.actor.playFull(region === 'head' ? 'hitHead' : melee ? 'stagger' : 'hitChest', { fade: 0.05, speed: melee ? 1.5 : 1.2 }); g.burst = 0; }
    if (g.hp < g.maxHp * 0.35 && !g.shaken) { g.shaken = true; if (!nerve(g, 1.2)) say(g, 'hurt'); }
  }
  function drop(g) { if (g.cover && g.cover.taken === g) g.cover.taken = null; g.cover = null; g.atCover = false; g.token = false; }   // (gives up his cover and his turn)
  function disarm(g, dir) {
    if (!g.model) return; dropGun(g, new T.Vector3((dir ? dir.x : 0) * 1.5 + Math.random() - 0.5, 2, (dir ? dir.z : 0) * 1.5 + Math.random() - 0.5));
    g.weapon = 'fists'; g.def = WP.DEFS.fists; g.mag = 0; g.reloadT = 0; g.actor.reloadU = -1; drop(g);
  }
  AI.disarm = disarm;
  // does he stay? k: how bad it is (1 as brave as he ever is, less is worse). True when he has had enough
  // (while others still stand beside him nobody gives up in the first ten seconds, nor straight after somebody else did: one man down used to bring
  // the hands of the other three up within four seconds, and that was the fight)
  function nerve(g, k) { var s = SQ[g.ty.side], now = RP.G.time; if (s && s.men.length > 1 && (now - s.t0 < 10 || now - s.quitT < 5)) return false; if (g.brave || g.fol && g.fol.on || g.out || g.down || !g.alive || Math.random() < g.ty.nerve * k + (g.ty.nerve > 0.9 ? 0.2 : 0)) return false; if (s) s.quitT = now; quit(g); return true; }
  AI.nerve = nerve;
  function quit(g, how) {
    var p = RP.G.player; if (g.out || !g.alive || g.ko) return;
    how = how || (g.pos.distanceTo(p.pos) < 13 && g.sees ? 'yield' : 'run');
    say(g, how === 'yield' ? 'quit' : 'run', true); drop(g); if (g.model) dropGun(g, new T.Vector3(Math.sin(g.yaw) * 1.2, 1, Math.cos(g.yaw) * 1.2)); g.weapon = 'fists'; g.def = WP.DEFS.fists;
    g.out = how; g.outT = 0; g.ko = true; g.windup = 0; g.path = null; g.goal = null; g.crouch = 0; g.running = false; g.actor.reloadU = -1; g.callT = 0; g.state = 'out'; RP.emit('guardOut', g, how);
  }
  AI.quit = quit;
  function kill(g, info) {
    var low = !!g.crouch, was = g.out, dir = info && info.dir; var high = g.fol && g.fol.on; if (g.fol) RP.Escape.let(g); g.alive = false; g.state = 'dead'; drop(g);
    var imp = dir ? dir.clone().multiplyScalar(info.force || 1.5) : new T.Vector3();
    if (info && info.region === 'head') imp.multiplyScalar(1.3);
    if (high && !g.actor.rag) { g.actor._vel = new T.Vector3(); RP.Rag.start(g.actor, new T.Vector3(imp.x * 0.5, 0.4, imp.z * 0.5), info && info.point); }   // off a ladder or the stairs he falls, whatever hit him
    if (g.actor.rag) g.actor.rag.alive = false;
    else g.actor.die({ dir: dir, speed: g.speed, cover: low, blast: !!(info && (info.explosion || info.car)), shove: info && (info.explosion || info.car) ? Math.min(2.2, (info.force || 3) * 0.35) : 0 });
    g.speed = 0; g.deadT = RP.G.time; dropGun(g, imp.clone().multiplyScalar(0.6).add(new T.Vector3((Math.random() - 0.5) * 1.5, 1.5, (Math.random() - 0.5) * 1.5)));
    RP.emit('guardDown', g, info);
    if (info && info.from && info.from.team === 'player') { RP.G.player.kills++; if (g.ty.side === 'bastion') RP.Alert.event('kill', g); }
    if (was) return;
    // the others take it badly: to a quiet one, only those facing it with a clear view, or right beside it
    var told = false, side = g.ty.side, sq = SQ[side], left = 0;
    RP.G.guards.forEach(function (o) {
      if (o === g || !o.alive || o.ko || o.ty.side !== side || o.passive || o.pos.distanceTo(g.pos) > 26 || g.quiet && !witness(o, g)) return;
      left++; if (o.state !== 'combat') alertGuard(o, RP.G.player.pos, false); o.sup = (o.sup || 0) + 50; if (!told && Math.random() < 0.6) { told = true; RP.after(0.35, function () { if (o.alive && !o.ko) say(o, 'down', true); }); }
    });
    if (sq && left) { var k = (sq.men.length - 1) / Math.max(1, sq.n0); if (k <= 0.5) RP.G.guards.forEach(function (o) { if (o !== g && o.alive && !o.ko && o.ty.side === side && o.state === 'combat' && o.pos.distanceTo(g.pos) < 40) RP.after(0.5 + Math.random() * 1.5, function () { if (o.alive && o.state === 'combat' && !nerve(o, left === 1 ? 0.95 : 1.4) && left > 1 && !sq.back) { sq.back = RP.G.time; say(o, 'back', true); SQm(sq, function (q) { q.coverT = 0; q.retreat = true; }); } }); }); }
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
    RP.Items.dropWeapon(g.weapon, hp, v, { mag: g.mag || 0, reserve: Math.ceil((g.def.mag || 0) * (0.5 + Math.random())) }, g.yaw);
  }
  AI.takenDown = function (g, p) {
    if (g.fol) RP.Escape.let(g);
    drop(g); g.out = null; g.ko = true; g.alive = false; g.state = 'ko'; g.path = null; g.deadT = RP.G.time;
    g.yaw = p.yaw; g.actor.root.rotation.y = g.yaw;
    g.actor.setUpper(null, 0.1);
    g.actor.playFull('takedownVictim', { fade: 0.1, hold: true });
    RP.emit('guardDown', g, { takedown: true });
    RP.after(0.1, function () { dropGun(g, new T.Vector3(Math.cos(g.yaw) * -0.7, 0.4, Math.sin(g.yaw) * 0.7)); if (!g.actor.rag) g.actor.die({ clip: 'takedownVictim' }); });   // the clip ends lying down: fit it to the ground and keep it
  };

  // ------------------------------------------------------------------ speaking (subtitle + sound)
  // force: whatever was said a moment ago. reply: the key of what the nearest friend answers
  function say(g, key, force, reply) {
    var now = RP.G.time; if (!force && (now - (g.barkT || -9) < 3 || now - lastSaid < 0.8)) return false;
    if (g.asleep) return false; tell(g, AI.line(key, g), key === 'spot' || key === 'nade' || key === 'behind' || key === 'down');
    if (reply) { var m = mate(g, 24); if (m) RP.after(1, function () { if (m.alive && !m.ko) say(m, reply, true); }); }
    return true;
  }
  var lastSaid = -9;
  function tell(g, text, urgent) { g.barkT = lastSaid = RP.G.time; RP.Audio.bark(g.pos, urgent); if (g.pos.distanceTo(RP.G.player.pos) < 38) RP.emit('sub', RP.t(g.name || g.ty.name) + ': ' + text, 2.2); }
  function mate(g, r) { var b = null, bd = r; RP.G.guards.forEach(function (o) { if (o === g || !o.alive || o.ko || o.down || o.ty.side !== g.ty.side) return; var d = o.pos.distanceTo(g.pos); if (d < bd) { bd = d; b = o; } }); return b; }
  AI.say = say;

  // ------------------------------------------------------------------ sight
  var _e = new T.Vector3(), _t = new T.Vector3();
  function canSee(g, p) {
    if (!p.alive || g.asleep || g.passive) return 0;
    var eye = _e.set(g.pos.x, g.pos.y + (g.crouch ? 1.05 : 1.65), g.pos.z), d = eye.distanceTo(_t.set(p.pos.x, p.pos.y + 1.2, p.pos.z)), hot = g.state === 'combat' || g.state === 'search';
    if (d > g.ty.sight * (RP.G.night ? 0.7 : 1) * (hot ? 1.4 : 1)) return 0;
    var range = g.ty.sight * (RP.G.night ? 0.7 : 1) * (hot ? 1.4 : 1), ang = Math.abs(M.wrap(Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) - g.yaw)) / D2R, fov = g.ty.fov * (hot ? 1.6 : 1);
    if (ang > fov / 2 && (d > 2.2 || p.stealth)) return 0;   // (close behind, only somebody sneaking goes unnoticed)
    if (RP.FX.inSmoke(eye) || RP.FX.inSmoke(p.pos)) return 0;
    var head = W.los(eye.x, eye.y, eye.z, p.pos.x, p.pos.y + 1.6, p.pos.z), chest = head || W.los(eye.x, eye.y, eye.z, p.pos.x, p.pos.y + (p.stealth ? 0.8 : 1.15), p.pos.z);
    if (!head && !chest) return 0;
    if (g.state !== 'combat' && RP.G.time < (p.graceT || 0) && d > 6) return 0;   // (right at the start of a mission, not much further than his nose)
    var k = (1 - d / range) * (head && chest ? 1 : 0.6) * p.vis * (ang < 35 ? 1.3 : 0.8) * RP.diff().aware * (g.calm ? 0.4 : 1);
    if (p.aiming || p.fireHeld) k *= 1.5;
    if (d < 4) k *= 2.2;
    return k;
  }
  function alertGuard(g, pos, direct) {
    if (!g.alive || g.ko || g.passive && !direct) return; g.passive = false; g.asleep = false;
    (g.lastSeen || (g.lastSeen = new T.Vector3())).copy(pos); g.lastSeenT = RP.G.time;
    if (g.state !== 'combat') { g.react = g.ty.react * RP.diff().react * (direct ? 0.5 : 1) + Math.random() * 0.3; g.state = 'combat'; drop(g); g.path = null; g.expo = 0; g.rounds = 0; g.retreat = false; }
    g.aware = 1;
  }
  AI.alertGuard = alertGuard;
  // he tells the others on his side who are near enough to hear a shout; they need a moment
  function share(g) {
    var at = g.lastSeen || RP.G.player.pos; RP.G.guards.forEach(function (o) {
      if (o === g || !o.alive || o.ko || o.passive || o.ty.side !== g.ty.side || o.state === 'combat' || o._told || o.pos.distanceTo(g.pos) > 32) return;
      o._told = true; RP.after(0.5 + Math.random() * 0.8, function () { o._told = false; if (o.alive && !o.ko && !o.passive && o.state !== 'combat' && g.alive) alertGuard(o, at, false); });
    });
  }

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
    if ((d < (g.path.fine ? 0.3 : 0.6) || (d < 1.6 && g.stuckT > 0.5)) && g.pathI < g.path.length - 1) { g.pathI++; return goTo(g, x, z, 0); }   // (someone standing on a waypoint can't be walked onto: go on to the next one)
    return { dx: d > 1e-3 ? dx / d : 0, dz: d > 1e-3 ? dz / d : 0, d: Math.hypot(x - g.pos.x, z - g.pos.z) };
  }
  function moveBody(e, dx, dz, speed, dt, faceMove) {
    e.want = speed; e.speed = M.approach(e.speed, speed, speed > e.speed ? 7 : 10, dt);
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
  // ------------------------------------------------------------------ cover: which spot, and where to look out from it
  var _cl = [], _top = [];
  // where he steps to fire: over low cover he stands up on the spot, at a corner he steps out past the end
  function peekAt(c) {
    if (c.fix || c.pk && c.pkv === W.nav.v) return c.pk; c.pkv = W.nav.v; if (c.low) return (c.pk = { x: c.x, z: c.z, y: c.y }); if (!c.edge) return (c.pk = null);
    var tx = -c.dz, tz = c.dx, s = (c.x - c.box.x) * tx + (c.z - c.box.z) * tz >= 0 ? 1 : -1, k, x, z; c.pk = null;
    for (k = 1.05; k > 0.6 && !c.pk; k -= 0.35) { x = c.x + tx * s * k; z = c.z + tz * s * k; if (W.navOk(x, z) && !W.blocked(x, c.y + 0.1, z, TU.radius, 1.5)) c.pk = { x: x, z: z, y: c.y }; if (!c.room) break; }   // (in a room a shorter step will do)
    return c.pk;
  }
  // somebody else has the spot right beside it (the wall next to a door and the shelf along that wall): two don't fit
  function elbow(g, c) { var L = RP.G.guards, i, o; for (i = 0; i < L.length; i++) { o = L[i].cover; if (o && L[i] !== g && o !== c && L[i].alive && !L[i].ko && Math.abs(o.x - c.x) < 0.8 && Math.abs(o.z - c.z) < 0.8 && Math.abs(o.y - c.y) < 1.5) return true; } return false; }
  var TOP = 30;   // so many of the nearest are looked at closely
  function pickCover(g, kp) {
    var pts = W.coverNear(g.pos.x, g.pos.z, g.retreat ? 30 : 22, _cl), range = g.def.range ? Math.min(28, g.def.range[1] * 0.7) : 20, i, k, n = 0, y = RP.G.player.yaw, fx = Math.sin(y), fz = Math.cos(y), me = Math.hypot(kp.x - g.pos.x, kp.z - g.pos.z), rm = RP.Rooms && RP.Rooms.of(g.pos.x, g.pos.z, g.pos.y + 0.5), rid = rm ? rm.id : null, area = rm ? RP.Inside.area(rm, g.pos.x, g.pos.z, g.pos.y) : 0;
    for (i = 0; i < pts.length; i++) {
      var c = pts[i], near = rid || c.room ? 2.4 : 3.5, nice = rid || c.room ? 4.5 : 7; if (rid && !g.retreat ? c.room !== rid : c.room && c.room !== rid) continue;     // (indoors: he doesn't leave the room to look for something to hide behind)
      if (c.taken && c.taken !== g && c.taken.alive && !c.taken.ko || c === g.badCover || area && c.reg && c.reg !== area && c.room === rid && Math.abs(c.y - g.pos.y) < 0.5 || Math.abs(c.y - g.pos.y) > 4) continue;
      var px = kp.x - c.x, pz = kp.z - c.z, dpc = Math.hypot(px, pz) || 1, protect = (px * c.dx + pz * c.dz) / dpc; if (protect < 0.4 || dpc < near || !peekAt(c)) continue;
      var dSelf = Math.hypot(c.x - g.pos.x, c.z - g.pos.z), s = protect * 3 - dSelf * 0.2;
      if (dpc > range) s -= (dpc - range) * 0.25; if (dpc < nice) s -= (nice - dpc) * 0.9;
      if (((c.x - g.pos.x) * (kp.x - g.pos.x) + (c.z - g.pos.z) * (kp.z - g.pos.z)) > me * me * 0.8 && dSelf > me * 0.8) s -= 6;   // (never past you)
      if (g.retreat) s += dpc * 0.22; else s -= Math.abs(dpc - range * 0.55) * 0.06 * g.ty.aggr;
      if (g.flank) s += (1 - Math.abs((c.x - kp.x) * fx + (c.z - kp.z) * fz) / dpc) * 5;                       // to your side, out of what you are looking at
      if (g.press) s -= Math.max(0, dpc - me + 2) * 0.8;                                                        // (breaking out: closer, not off down the street)
      if (g.crowd) s -= g.crowd(c);
      for (k = n++; k > 0 && _top[k - 1].s < s; k--) { if (k < TOP) { _top[k] = _top[k] || {}; _top[k].s = _top[k - 1].s; _top[k].c = _top[k - 1].c; } }
      if (k < TOP) { _top[k] = _top[k] || {}; _top[k].s = s; _top[k].c = c; } n = Math.min(n, TOP);
    }
    // half of them at most may sit it out where he can't fire (all four of a squad used to, round the corner from you, and never fired a round)
    var sq = !g.mate && SQ[g.ty.side], idle = 0; if (sq) for (i = 0; i < sq.men.length; i++) if (sq.men[i] !== g && sq.men[i].cover && sq.men[i].noShot) idle++; var sit = g.mate || sq && idle < Math.floor(sq.men.length / 2);
    // of the best of them: hidden while he is down, and above all a clear shot when he looks out (else he stands there looking at the back of a van)
    var best = null, bs = -1e9, blind = false, no; for (i = 0; i < n; i++) {
      no = false; c = _top[i].c; if (elbow(g, c)) continue; var q = c.pk, sc = _top[i].s; if (W.los(c.x, c.y + (c.low ? 0.8 : 1.4), c.z, kp.x, kp.y + 1.4, kp.z)) sc -= 4; if (!W.los(q.x, q.y + 1.5, q.z, kp.x, kp.y + 1.2, kp.z)) { sc -= g.retreat ? 3 : sit ? 5 : 9; no = true; }   // (somebody alone never does)
      if (sc > bs) { bs = sc; best = c; blind = no; }
    }
    g.noShot = blind; return bs > -8 ? best : null;
  }

  // ------------------------------------------------------------------ squads: everybody on one side who is in the fight
  var SQ = {}, tokens = 0, hitNext = 0, lastShot = -99, sqT = 0, bodyI = 0, chatT = 8, still = { x: 0, z: 0, t: 0 };
  AI.squads = SQ;
  function SQm(s, f) { for (var i = 0; i < s.men.length; i++) if (s.men[i].alive && !s.men[i].ko) f(s.men[i]); }
  function squads() {
    var k, L = RP.G.guards, i; for (k in SQ) { SQ[k].men.length = 0; SQ[k].best = null; }
    for (i = 0; i < L.length; i++) { var g = L[i]; if (!g.alive || g.ko || g.state !== 'combat') continue; var s = SQ[g.ty.side] || (SQ[g.ty.side] = { men: [], n0: 0, flanker: null, canT: 0, back: 0, best: null, t0: RP.G.time, quitT: -99 }); s.men.push(g); if (!s.best || g.lastSeenT > s.best.lastSeenT) s.best = g; }
    for (k in SQ) { s = SQ[k]; if (!s.men.length) { s.n0 = 0; s.back = 0; s.flanker = null; continue; } if (!s.n0) s.t0 = RP.G.time; s.n0 = Math.max(s.n0, s.men.length); var f = s.flanker; if (f && (!f.alive || f.ko || f.state !== 'combat' || f.atCover || RP.G.time - f.flankT > 14)) { f.flank = false; s.flanker = null; s.flankNext = RP.G.time + 6 + Math.random() * 6; }
      // the freshest sighting is everybody's
      if (s.best && s.best.lastSeen) SQm(s, function (g) { if (g !== s.best && s.best.lastSeenT > g.lastSeenT + 0.4) { g.lastSeen.copy(s.best.lastSeen); g.lastSeenT = s.best.lastSeenT; } });
      // one of them goes round while somebody else is in cover with a clear view of you
      if (!s.flanker && !s.back && s.men.length > 1 && RP.G.time > (s.flankNext || 0)) { var held = s.men.some(function (g) { return g.atCover && g.sees; }), who = null; if (held) SQm(s, function (g) { if (!who && !g.fol && !g.ty.stay && !g.ty.walk && !g.def.melee && !g.token && !(g.sup > 40) && Math.random() < g.ty.coord * 0.5) who = g; }); if (who) { s.flanker = who; who.flank = true; who.flankT = RP.G.time; who.badCover = who.cover; drop(who); who.coverT = 0; say(who, 'flank', true, 'coverme'); } } }
  }

  // ------------------------------------------------------------------ the brain (fixed step)
  AI.step = function (dt) {
    var p = RP.G.player, df = RP.diff(), L = RP.G.guards, i, g, now = RP.G.time; tokens = 0;
    if (!L.length) return;
    for (i = 0; i < L.length; i++) if (L[i].alive && L[i].token) tokens++;
    if ((sqT -= dt) <= 0) { sqT = 0.25; squads(); if (Math.hypot(p.pos.x - still.x, p.pos.z - still.z) > 3) { still.x = p.pos.x; still.z = p.pos.z; still.t = now; } tidy(p); chatter(p); for (i = 0; i < L.length; i++) if (L[i].alive && !L[i].mate) seat(L[i]); }
    var maxTok = RP.settings.difficulty === 'hard' ? 4 : RP.settings.difficulty === 'easy' ? 2 : 3;
    for (i = L.length - 1; i >= 0; i--) {
      g = L[i]; if (!g || !g.alive) continue;
      if (g.zapT > 0) { g.zapT -= dt; g._tw = (g._tw || 0) - dt; if (g._tw <= 0 && g.actor.rag && g.zapT > 1.5) { g._tw = 0.09; RP.Rag.push(g.actor, _m.set(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).multiplyScalar(0.9)); } }
      if (g.down) {
        g.downT -= dt; if (g.downT <= 0 && RP.Rag.settled(g.actor)) { var r = RP.Rag.release(g.actor); g.pos.set(r.x, W.ground(r.x, r.z, g.pos.y + 1).y, r.z); g.yaw = r.yaw; g.actor.move('getUp'); g.down = false; g.stagger = 1.0; if (g.state === 'combat' && !g.zapped) nerve(g, 1.1); g.zapped = false; }
        else if (g.actor.rag) { var pv = g.actor.pelvis(_m); g.pos.x = pv.x; g.pos.z = pv.z; } continue;
      }
      if (g.out) { outside(g, p, dt); continue; }
      if (g.fol && g.fol.on) { g.fleeT = 0; if (g.blindT > 0) { g.blindT -= dt; g.sees = false; g.speed = 0; continue; } }   // (up on a fire escape: he holds on)
      var dP = g.pos.distanceTo(p.pos);
      if (g.passive || g.asleep) { if (g.state === 'combat' || g.state === 'search' || g.state === 'suspicious') { g.state = g.patrol ? 'patrol' : 'idle'; drop(g); g.aware = 0; g.sees = false; } if (g.asleep) { g.speed = 0; ears(g, p, 0.25); continue; } calm(g, dt); continue; }
      if (g.blindT > 0) {   // cannot see: stumbles about with a hand up
        g.blindT -= dt; g.sees = false; g.crouch = 0; g.speed = M.approach(g.speed, 0.7, 4, dt); g.yaw += Math.sin(now * 2.3 + i * 2) * 1.6 * dt; if (!g._bz || now > g._bz) { g._bz = now + 1.1; g.actor.playFull('stagger', { fade: 0.15, speed: 0.8 }); }
        moveBody(g, Math.sin(g.yaw + 2.6), Math.cos(g.yaw + 2.6), 0.6, dt, false); continue;
      }
      g.think -= dt; var thinkNow = g.think <= 0, period = g.state === 'combat' ? 0.12 : dP > 80 ? 0.6 : 0.22; if (thinkNow) g.think = period;   // far and calm: think rarely
      g.fireCd -= dt; g.meleeCd -= dt; g.stagger = Math.max(0, g.stagger - dt); g.dodgeT = Math.max(0, (g.dodgeT || 0) - dt); g.armT = Math.max(0, (g.armT || 0) - dt); g.limpT = Math.max(0, (g.limpT || 0) - dt); g.sup = Math.max(0, (g.sup || 0) - 30 * dt); g.duckT = Math.max(0, (g.duckT || 0) - dt);
      if (thinkNow) look(g, p, period, df, dP);
      g.expo = M.clamp((g.expo || 0) + (g.sees ? dt : g.atCover && !g.peek ? 0 : -dt * 1.5), 0, 4);
      if (g.callT > 0 && g.stagger <= 0) { g.callT -= dt; if (g.callT <= 0) { RP.Alert.spotted(g); share(g); } }
      if (g.stagger > 0 || g.dodgeT > 0) { g.speed = M.approach(g.speed, 0, 10, dt); continue; }
      if (g.fleeT > 0) { g.fleeT -= dt; moveBody(g, g.fleeX, g.fleeZ, 5, dt, true); g.running = true; g.crouch = 0; g.token = false; continue; }   // away from something thrown
      if (g.fol) RP.Escape.follow(g, p, dt, dP, maxTok, df);
      else if (g.state === 'idle' || g.state === 'patrol') calm(g, dt);
      else if (g.state === 'suspicious') suspicious(g, dt);
      else if (g.state === 'combat') { if (g.def.melee) brawl(g, p, dt, dP); else combat(g, p, dt, dP, maxTok, df); }
      else if (g.state === 'search') search(g, dt);
    }
  };
  function look(g, p, period, df, dP) {
    var k = canSee(g, p), now = RP.G.time; g.sees = k > 0;
    if (k > 0) {
      g.aware = Math.min(1.2, g.aware + k * period * (g.state === 'suspicious' ? 2.6 : 1.6) / Math.max(0.3, df.react));
      if (g.aware >= 1 || g.state === 'combat') {
        var fresh = g.state !== 'combat' && g.state !== 'search'; alertGuard(g, p.pos, false);
        // the first to see you has to call it in before anybody else knows (and before he fires)
        if (fresh) { say(g, 'spot', true); if (g.ty.side === 'bastion' && RP.Alert.enabled && RP.Alert.level === 0) { g.callT = 1.7 * df.react; g.react = Math.max(g.react, g.callT); RP.emit('guardSaw', g); } else { RP.Alert.spotted(g); g.react = Math.max(g.react, 0.9); share(g); } }
        RP.Alert.seen(p.pos);
      } else if (g.aware > 0.35 && g.state !== 'suspicious') { g.state = 'suspicious'; g.investigate = p.pos.clone(); g.searchT = 6; say(g, 'see'); RP.emit('suspicious', g); }
      else if (g.state === 'suspicious') g.investigate.copy ? g.investigate.copy(p.pos) : g.investigate = p.pos.clone();
    } else if (g.state !== 'combat') g.aware = Math.max(0, g.aware - period * 0.12);
    ears(g, p, 1);
    // something thrown lands at his feet
    if (g.state === 'combat') for (var i = 0; i < RP.Combat.projs.length; i++) { var q = RP.Combat.projs[i]; if (q.kind !== 'frag' && q.kind !== 'flash' || q.t < 0.35 || g.fleeT > 0 || g.pos.distanceTo(q.p) > 5 || q._fled === g) continue; q._fled = g; if (Math.random() > 0.45 + g.ty.coord * 0.5) continue; var fx = g.pos.x - q.p.x, fz = g.pos.z - q.p.z, fl = Math.hypot(fx, fz) || 1; g.fleeX = fx / fl; g.fleeZ = fz / fl; g.fleeT = 1.1; drop(g); say(g, 'theirs', true); break; }
    // one of theirs lying there
    if (g.state !== 'combat' && RP.G.guards.length) { var o = RP.G.guards[bodyI++ % RP.G.guards.length]; if (!o.alive && !o.found && o.ty.side === g.ty.side && o.pos.distanceTo(g.pos) < 16 && now - (o.deadT || 0) > 1 && witness(g, o)) { o.found = true; say(g, 'body', true); g.state = 'suspicious'; g.aware = 0.9; g.investigate = o.pos.clone(); g.searchT = 9; g.callT = 2; } }
  }
  function ears(g, p, k) {
    for (var n = 0; n < RP.Combat.noises.length; n++) {
      var no = RP.Combat.noises[n]; if (no.src === g || no.heard && no.heard[g.uid]) continue; (no.heard = no.heard || {})[g.uid] = 1;
      if (no.src && no.src.team === 'guard' && no.src.ty.side !== g.ty.side) continue;
      if (no.p.distanceTo(g.pos) > no.r * RP.diff().aware * k) continue; g.asleep = false;
      if (no.kind === 'lure' && no.who !== g) { if (g.state !== 'combat') g.aware = Math.max(g.aware, 0.2); continue; }
      if (no.kind === 'shot' || no.kind === 'explosion') { if (g.state !== 'combat') { alertGuard(g, no.src && no.src.team === 'player' ? no.p : g.lastSeen || no.p, false); if (say(g, no.src === p ? 'spot' : 'hear')) RP.Alert.spotted(g); } }
      else if (g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious') { g.aware = Math.min(0.95, g.aware + 0.3); g.state = 'suspicious'; g.investigate = no.p.clone(); g.searchT = 7; if (Math.random() < 0.6) say(g, 'hear'); }
    }
  }
  // hands up, or running for it
  function outside(g, p, dt) {
    g.outT += dt; g.stagger = 0; var d = g.pos.distanceTo(p.pos);
    if (g.out === 'yield') { g.speed = M.approach(g.speed, 0, 10, dt); if (g.outT < 1) faceTo(g, p.pos, dt, 6); if (g.outT > 6 && d > 22 && !g.tied) g.out = 'run'; return; }
    if (g.tied) return;
    if (!g.path || g.stuckT > 1.2 || g.pathI >= g.path.length) {
      var a0 = Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z) + (g.stuckT > 1.2 ? (Math.random() - 0.5) * 3 : 0); g.path = null; g.stuckT = 0;
      for (var k = 0; k < 7 && !g.path; k++) { var a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = g.pos.x + Math.sin(a) * 34, z = g.pos.z + Math.cos(a) * 34; if (W.navOk(x, z)) g.path = W.path(g.pos.x, g.pos.z, x, z, 4000, g.pos.y); }
      if (!g.path) { g.out = 'yield'; g.outT = 0; return; } g.pathI = g.path.snapped ? 0 : 1;
    }
    var w = g.path[Math.min(g.pathI, g.path.length - 1)], dx = w.x - g.pos.x, dz = w.z - g.pos.z, dd = Math.hypot(dx, dz); if (dd < 0.8) g.pathI++; else moveBody(g, dx / dd, dz / dd, 5.4 * (g.limpT > 0 ? 0.6 : 1), dt, true); g.running = true;
    if (d > 45 && (d > 90 || !inView(g.pos))) gone(g);
  }
  function inView(q) { var c = RP.R.camera, e = c.matrixWorld.elements, x = q.x - c.position.x, y = q.y + 1 - c.position.y, z = q.z - c.position.z, L = Math.sqrt(x * x + y * y + z * z) || 1; return -(x * e[8] + y * e[9] + z * e[10]) / L > Math.cos((c.fov * 0.5 * Math.max(1, c.aspect) + 6) * D2R); }
  AI.inView = inView;
  function gone(g) { g.alive = false; ['guards', 'ents'].forEach(function (k) { var i = RP.G[k].indexOf(g); if (i >= 0) RP.G[k].splice(i, 1); }); if (g.model) g.actor.hold(null); g.actor.dispose(); }
  function tidy(p) { var L = RP.G.guards; for (var i = L.length - 1; i >= 0; i--) if (!L[i].alive && RP.G.time - (L[i].deadT || RP.G.time) > 40 && L[i].pos.distanceTo(p.pos) > 60 && !inView(L[i].pos)) gone(L[i]); }
  function chatter(p) {
    if ((chatT -= 0.25) > 0) return; chatT = 9 + Math.random() * 10; if (RP.Talk && RP.Talk.busy && RP.Talk.busy()) return;
    var a = null; RP.G.guards.forEach(function (g) { if (!a && g.alive && !g.ko && !g.asleep && (g.state === 'idle' || g.state === 'patrol') && g.pos.distanceTo(p.pos) < 22) { var m = mate(g, 9); if (m && (m.state === 'idle' || m.state === 'patrol')) a = [g, m]; } });
    if (!a) return; var S = a[0].ty.side === 'crooks' ? CHAT2 : CHAT, c = S[AI._chat = ((AI._chat || 0) + 1 + Math.floor(Math.random() * (S.length - 1))) % S.length]; tell(a[0], RP.t(c[0])); RP.after(2.3, function () { if (a[1].alive && !a[1].ko && a[0].alive && a[1].state !== 'combat') tell(a[1], RP.t(c[1])); });
  }
  function calm(g, dt) {
    g.actor._up = 'holdRifle'; g.crouch = 0; g.running = false;
    if (g.patrol) {
      var wp = g.patrol[g.pi];
      if (g.wait > 0) { g.wait -= dt; g.speed = M.approach(g.speed, 0, 6, dt); if (wp.yaw != null) g.yaw = M.approachAngle(g.yaw, wp.yaw, 2, dt); return; }
      var mv = goTo(g, wp.x, wp.z, dt);
      if (mv.d < 0.8 || g.stuckT > 3) { g.pi = (g.pi + 1) % g.patrol.length; g.wait = wp.wait == null ? 2 + Math.random() * 3 : wp.wait; g.path = null; g.stuckT = 0; return; }
      moveBody(g, mv.dx, mv.dz, TU.walk * 0.9, dt, true);
    } else {
      if (!isFinite(g.post.yaw)) g.post.yaw = isFinite(g.yaw) ? g.yaw : 0;   // (a post given as a place only: he turned to nowhere, his gun fell to nowhere, and the sound of that took the game down)
      var d = Math.hypot(g.post.x - g.pos.x, g.post.z - g.pos.z);
      if (d > 1 && g.stuckT > 3) { g.post.x = g.pos.x; g.post.z = g.pos.z; g.stuckT = 0; g.path = null; }   // can't get back to his post: this is his post now
      else if (d > 1) { var m2 = goTo(g, g.post.x, g.post.z, dt); moveBody(g, m2.dx, m2.dz, TU.walk, dt, true); }
      else { g.speed = M.approach(g.speed, 0, 6, dt); g.wait -= dt; if (g.wait < 0) { g.wait = 4 + Math.random() * 5; g.lookYaw = g.post.yaw + (Math.random() - 0.5) * 1.6; } g.yaw = M.approachAngle(g.yaw, g.lookYaw == null ? g.post.yaw : g.lookYaw, 1.2, dt); }
    }
  }
  function suspicious(g, dt) {
    g.actor._up = 'holdRifle'; g.crouch = 0;
    if (g.stuckT > 2) { g.investigate = new T.Vector3().copy(g.pos); g.stuckT = 0; g.path = null; }   // can't get there: look from here
    var t = g.investigate, mv = goTo(g, t.x, t.z, dt);
    if (mv.d > 1.5) moveBody(g, mv.dx, mv.dz, TU.walk, dt, true);
    else { g.speed = M.approach(g.speed, 0, 6, dt); g.searchT -= dt; g.yaw += Math.sin(RP.G.time * 0.9 + g.post.x) * dt * 1.2; }
    if (g.searchT <= 0 || mv.d < 1.5 && g.searchT < 3 && g.aware < 0.2) { g.state = g.patrol ? 'patrol' : 'idle'; g.aware = 0; g.path = null; if (Math.random() < 0.7) say(g, 'calm'); }
    g.searchT -= dt * 0.3;
  }
  // the others of his side who look for you too, and fn of each: stops at the first that says yes
  function mates(g, fn) { return RP.G.guards.some(function (o) { return o !== g && o.alive && !o.ko && o.state === 'search' && o.ty.side === g.ty.side && fn(o); }); }
  function near2(a, b) { return !!a && Math.hypot(a.x - b.x, a.z - b.z) < 2.5; }
  // is one of them already looking there?
  function lookedFor(g, x, z, r) { return mates(g, function (o) { return o.searchPt && Math.hypot(o.searchPt.x - x, o.searchPt.z - z) < r; }); }
  // is one of them, about to choose too, nearer to where you were last seen? Then he goes there
  function nearer(g, c) { var d = Math.hypot(g.pos.x - c.x, g.pos.z - c.z); return mates(g, function (o) { return !o.lookedAt && !o.searchPt && near2(o.lastSeen, c) && Math.hypot(o.pos.x - c.x, o.pos.z - c.z) < d; }); }
  // you are gone: the nearest goes where you were last seen (if he never gets there, another does), the others behind the cars and corners round there, each to a place of his own
  function search(g, dt) {
    g.actor._up = 'aimIdle'; g.crouch = 0;
    if (!g.searchPt || g.searchPtT <= 0 || g.stuckT > 1.5) {
      var c = g.lastSeen || g.pos, pt = null, L, k; g.first = !g.lookedAt && !lookedFor(g, c.x, c.z, 2.5) && !nearer(g, c); if (g.first) { g.lookedAt = true; pt = { x: c.x, z: c.z }; }
      if (!pt) { L = W.coverNear(c.x, c.z, 12 + 4 * Math.min(4, g.looks = (g.looks || 0) + 1), _cl).filter(function (q) { return !lookedFor(g, q.x, q.z, 3.5); }); if (L.length) { k = L[Math.floor(Math.random() * L.length)]; var k2 = L[Math.floor(Math.random() * L.length)]; if (Math.hypot(k2.x - g.pos.x, k2.z - g.pos.z) < Math.hypot(k.x - g.pos.x, k.z - g.pos.z)) k = k2; pt = { x: k.x, z: k.z }; } }
      for (k = 0; !pt || k < 6 && lookedFor(g, pt.x, pt.z, 3.5); k++) pt = { x: g.pos.x + (Math.random() - 0.5) * 12, z: g.pos.z + (Math.random() - 0.5) * 12 };
      g.searchPt = pt; g.searchPtT = 4 + Math.random() * 3 + Math.hypot(pt.x - g.pos.x, pt.z - g.pos.z) * 0.9; g.stuckT = 0; g.path = null; g.searchAll = (g.searchAll || 0) + 1;
    }
    g.searchPtT -= dt; var mv = goTo(g, g.searchPt.x, g.searchPt.z, dt);
    if (mv.d > 1.2) moveBody(g, mv.dx, mv.dz, TU.walk * 1.35, dt, true); else { if (g.first) { g.first = false; mates(g, function (o) { if (near2(o.lastSeen, g.searchPt)) o.lookedAt = true; }); } g.speed = M.approach(g.speed, 0, 8, dt); g.searchPtT -= dt * 2.5; g.yaw += dt * 0.9; }
    if (RP.Alert.level === 0 && g.searchAll > 3) { g.state = g.patrol ? 'patrol' : 'idle'; g.aware = 0; g.path = null; g.lookedAt = false; g.searchAll = g.looks = 0; g.searchPt = null; say(g, 'calm'); }
  }
  var OW = { x: 0, z: 0 };
  function combat(g, p, dt, dP, maxTok, df) {
    var d = g.def, now = RP.G.time, seen = g.sees, sq = SQ[g.ty.side], kp = g.lastSeen; g.running = false; g.token = g.token && seen;
    if (!p.alive) { g.state = 'search'; drop(g); return; }
    if (g.react > 0) { g.react -= dt; g.speed = M.approach(g.speed, 0, 8, dt); faceTo(g, kp, dt, 6); g.actor._up = 'aimIdle'; g.crouch = 0; return; }
    if (seen) { kp.copy(p.pos); g.lastSeenT = now; }
    if (now - g.lastSeenT > 8) { g.state = 'search'; g.lookedAt = false; g.searchPt = null; g.looks = g.searchAll = 0; drop(g); say(g, 'lost'); return; }
    // reload, out of sight if he can
    if (g.mag <= 0) {
      if (g.reloadT <= 0) { g.reloadT = g.reloadT0 = (d.rtype === 'shell' ? 2.6 : d.reload) * 1.3; say(g, 'reload', g.ty.walk, 'coverme'); RP.Audio.mech('magOut', g.pos); }
      g.reloadT -= dt; g.actor.reloadU = g.reloadT > 0 ? 1 - g.reloadT / g.reloadT0 : -1; if (g.reloadT <= 0) { g.mag = d.mag; RP.Audio.mech('magIn', g.pos); }
    }
    if (dP < 1.6 && g.meleeCd <= 0 && !(g.windup > 0)) { g.meleeCd = 1.6; g.windup = 0.38; g.actor.move('gunWhip', { speed: 0.22 / 0.38 }); g.blow = 16; g.low = false; }   // too close to shoot
    if (strike(g, p, dt)) return;
    if (g.sup >= 40 && !g.ty.walk) { if (g.duckT <= 0 && g.atCover && Math.random() < 0.3) say(g, 'pinned'); g.duckT = Math.max(g.duckT, 1.6 + Math.random()); }
    // held down behind the same thing for five seconds: he makes a run for it (or whoever keeps firing at a wall wins nothing and loses nothing, for ever). The last of them comes round your side
    g.pinT = g.atCover && g.duckT > 0 ? (g.pinT || 0) + dt : Math.max(0, (g.pinT || 0) - dt * 0.4);
    if (g.pinT > 5 && !g.ty.stay && !g.fol && !g.retreat && g.mag > 0) { g.pinT = 0; g.sup = 0; g.duckT = 0; g.badCover = g.cover; g.coverT = 0; g.press = true; if (sq && sq.men.length < 2) { g.flank = true; say(g, 'push', true); } else say(g, 'pinned', true, 'coverme'); }
    // a flash can, when you have sat in one place for some seconds
    if (g.cans > 0 && sq && now > sq.canT && now - still.t > 5 && now - g.lastSeenT < 3 && dP > 7 && dP < 22 && g.duckT <= 0 && RP.settings.difficulty !== 'easy') { g.cans--; sq.canT = now + 16; toss(g, g.ty.can, kp); }
    // a heavy walks at you
    if (g.ty.walk) {
      if (!g.pushT || now > g.pushT) { g.pushT = now + 9 + Math.random() * 5; say(g, 'push'); }
      var want = dP > (d.pellets ? 5.5 : 8) || !seen, spd = g.reloadT > 0 ? 0 : g.ty.side === 'crooks' ? 2.6 : 1.7; if (g.limpT > 0) spd *= 0.6;
      if (want && spd) { var mw = goTo(g, kp.x, kp.z, dt); if (mw.d > 1.2) moveBody(g, mw.dx, mw.dz, seen ? spd : spd * 1.5, dt, !seen); else g.speed = M.approach(g.speed, 0, 8, dt); } else g.speed = M.approach(g.speed, 0, 8, dt);
      if (seen) faceTo(g, p.pos, dt, 5); g.crouch = 0; g.actor._up = 'aimIdle'; turn(g, p, seen && dP < (d.pellets ? 16 : 26), maxTok, dt, dP, df); return;
    }
    // cover: choose, or choose again when you got round it
    g.coverT -= dt;
    if (!g.cover || g.coverT <= 0 || g.atCover && broken(g, kp)) {
      var old = g.cover; drop(g); g.cover = g.ty.stay ? null : pickCover(g, kp); g.press = false; if (g.cover) g.cover.taken = g; g.coverT = 7 + Math.random() * 7; g.atCover = !!old && old === g.cover; if (!g.atCover) { g.path = null; if (g.cover && seen && Math.random() < 0.12) shoutWhere(g, p); }
    }
    var fire = false, c = g.cover; g.crouch = 0;
    if (c && !g.atCover) {
      var mv = goTo(g, c.x, c.z, dt), onWay = seen && !g.flank && mv.dx * (p.pos.x - g.pos.x) + mv.dz * (p.pos.z - g.pos.z) > 0.75 * dP;
      moveBody(g, mv.dx, mv.dz, (onWay ? 3 : 4.6) * (g.limpT > 0 ? 0.55 : 1), dt, !onWay); if (onWay) faceTo(g, p.pos, dt, 8);
      g.running = !onWay && g.speed > 2.6; if (mv.d < 0.45 || mv.d < 1.4 && g.stuckT > 0.8) { g.atCover = true; g.retreat = false; if (sq && sq.men.length < 2) g.flank = false; g.peek = 0; g.peekT = 0.3 + Math.random() * 0.8; } else if (g.stuckT > 1.5) { g.badCover = c; drop(g); g.stuckT = 0; }
      fire = onWay;
    } else if (c) {
      g.peekT -= dt; if (g.duckT > 0 || g.mag <= 0) { g.peek = 0; g.peekT = Math.max(g.peekT, 0.3); }
      if (g.peekT <= 0) { g.peek = g.peek ? 0 : 1; g.burst = 0; g.peekT = g.peek ? 1.6 + Math.random() * 1.6 * g.ty.aggr : 0.9 + Math.random() * 1.7 * (1.2 - g.ty.aggr); if (g.peek) g.pn = (g.pn || 0) + 1; }
      // out past the corner, or back
      var to = g.peek ? peekAt(c) || c : c; OW.x = to.x - g.pos.x; OW.z = to.z - g.pos.z; var od = Math.hypot(OW.x, OW.z);
      if (od > 0.12) moveBody(g, OW.x / od, OW.z / od, Math.min(2.6, od * 6), dt, false); else g.speed = M.approach(g.speed, 0, 14, dt);
      faceTo(g, kp, dt, 9); g.crouch = c.low && !g.peek ? 1 : 0; fire = g.peek && seen && od < 0.5;
      if (g.peek && !seen && g.peekT < 0.4) { g.blindN = (g.blindN || 0) + 1; if (g.blindN > 1) { g.blindN = 0; g.coverT = 0; g.badCover = c; } } else if (seen) g.blindN = 0;     // nothing to see from here
    } else {
      // no cover to be had: keep moving, or close in
      g.strafeT -= dt; if (g.strafeT <= 0 || g.stuckT > 0.6) { g.strafeDir = g.stuckT > 0.6 ? -(g.strafeDir || 1) : Math.random() < 0.5 ? 1 : -1; g.strafeT = 1 + Math.random() * 2; g.stuckT = 0; }
      if (g.ty.stay) { g.speed = 0; faceTo(g, kp, dt, 6); fire = seen; }
      else if (!seen || dP > (d.range ? d.range[1] * 0.5 : 20)) { var mc = goTo(g, kp.x, kp.z, dt); if (mc.d > 1.5) moveBody(g, mc.dx, mc.dz, 3.2, dt, !seen); else g.speed = 0; if (seen) faceTo(g, p.pos, dt, 8); g.running = !seen && g.speed > 2.6; fire = seen; }
      else { var sx = (p.pos.x - g.pos.x) / dP, sz = (p.pos.z - g.pos.z) / dP, bk = dP < 6 ? 0.8 : 0; moveBody(g, -sz * g.strafeDir - sx * bk, sx * g.strafeDir - sz * bk, 1.7, dt, false); faceTo(g, p.pos, dt, 8); fire = true; }
    }
    g.actor._up = g.running || c && g.atCover && !g.peek ? 'holdRifle' : 'aimIdle';
    turn(g, p, fire, maxTok, dt, dP, df);
  }
  function shoutWhere(g, p) { var L = W.near(p.pos.x, p.pos.z, 1.4, _nb), n = W.nearN, i, b; for (i = 0; i < n; i++) { b = L[i]; if (b.kind === 'car') return say(g, 'car'); if (b.cover === 'ends') return say(g, 'corner'); } }
  var _nb = []; _nb._raw = true;
  // his turn to fire? Only a few at once; from outside your picture nobody does without a word first
  function turn(g, p, fire, maxTok, dt, dP, df) {
    var now = RP.G.time; if (fire && !g.token && (tokens < maxTok || dP < 6)) { g.token = true; tokens++; } if (!fire && g.token && Math.random() < dt * 2) { g.token = false; tokens--; }
    if (!fire || !g.token || g.mag <= 0 || g.reloadT > 0 || g.fireCd > 0 || g.armT > 0) return;
    if (!inView(g.pos)) { if (now - (g.backAt || -99) > 7) { g.backAt = now; say(g, 'behind', true); } if (now - g.backAt < 1.1) return; }
    else if (g.backAt) g.backAt = Math.max(g.backAt, now - 1.2);
    // not through a friend
    for (var i = 0; i < RP.G.ents.length; i++) { var o = RP.G.ents[i]; if (o === g || o === p || !o.alive || o.down) continue; var ox = o.pos.x - g.pos.x, oz = o.pos.z - g.pos.z, sx = (p.pos.x - g.pos.x) / dP, sz = (p.pos.z - g.pos.z) / dP, t = ox * sx + oz * sz; if (t > 0.3 && t < dP && Math.abs(ox * sz - oz * sx) < 0.55) { g.fireCd = 0.25; g.coverT -= 0.4; return; } }
    guardFire(g, p, dP, df);
  }
  function broken(g, kp) { var c = g.cover, x = kp.x - c.x, z = kp.z - c.z, L = Math.hypot(x, z) || 1; return (x * c.dx + z * c.dz) / L < 0.15 || L < (c.room ? 2 : 3); }
  function toss(g, id, at) {
    say(g, 'nade', true); var from = g.pos.clone(); from.y += 1.6; var dx = at.x - from.x, dz = at.z - from.z, tf = Math.hypot(dx, dz) / 12, v = new T.Vector3(dx / tf, (at.y - from.y + 0.5 * 9.8 * tf * tf) / tf, dz / tf);
    g.actor.playUpper('throw', { speed: 1.5 }); RP.after(0.5, function () { if (g.alive && !g.ko && !g.down) RP.Combat.throwProj(id, g, from, v, WP.DEFS[id]); });
  }
  // a blow on its way: he is committed, and you have this long to see it coming
  function strike(g, p, dt) {
    if (!(g.windup > 0)) return false; g.windup -= dt; faceTo(g, p.pos, dt, 7); g.speed = M.approach(g.speed, 0, 8, dt);
    if (g.windup <= 0 && g.pos.distanceTo(p.pos) < (g.def.melee && g.def.reach || 1.2) + 0.7) RP.Combat.melee(g, (g.def.melee && g.def.reach || 1.2) + 0.5, 90, g.blow * RP.diff().aggr, { knock: g.def.knock || 1.2, part: g.low ? 'torso' : 'head' });
    return true;
  }
  // with fists or a bat: two come at you, the rest stand round and wait for their turn
  function brawl(g, p, dt, dP) {
    var kp = g.lastSeen, now = RP.G.time, n = 0; g.crouch = 0; g.running = false; g.actor._up = null;
    if (!p.alive) { g.state = 'search'; return; } if (g.react > 0) { g.react -= dt; g.speed = M.approach(g.speed, 0, 8, dt); faceTo(g, kp, dt, 6); return; }
    if (g.sees) { kp.copy(p.pos); g.lastSeenT = now; } else if (now - g.lastSeenT > 8) { g.state = 'search'; g.lookedAt = false; g.searchPt = null; say(g, 'lost'); return; }
    if (strike(g, p, dt)) return;
    var L = RP.G.guards; for (var i = 0; i < L.length; i++) if (L[i] !== g && L[i].alive && L[i].hot && !L[i].down && !L[i].ko) n++;
    g.hot = dP < 7 && (g.hot || n < 2); if (g.hot && n >= 2 && g.meleeCd > 0.8) g.hot = false;
    var reach = (g.def.reach || 1.1), stop = g.hot ? reach * 0.85 : 3;
    if (dP > stop + 0.15 || !g.sees) { var mv = goTo(g, kp.x, kp.z, dt); moveBody(g, mv.dx, mv.dz, (dP > 6 ? 5 : g.hot ? 2.8 : 1.4) * (g.limpT > 0 ? 0.55 : 1), dt, dP > 6); g.running = dP > 6; if (dP <= 6) faceTo(g, p.pos, dt, 9); }
    else {
      faceTo(g, p.pos, dt, 9);
      if (g.hot && g.meleeCd <= 0 && !p.down) { var mvn = g.def.unarmed || !g.def.move ? ['jab', 'cross', 'hook', 'kick'][Math.floor(Math.random() * 4)] : g.def.move, def = RP.Chars.MOVES[mvn], hit = def && def.hit ? def.hit[0] : 0.25; g.windup = g.def.unarmed ? 0.42 : 0.6; g.blow = g.def.unarmed ? 10 : g.def.dmg * 0.45; g.meleeCd = 1.3 + Math.random() * 0.9; g.low = mvn === 'hook' || mvn === 'kick'; g.actor.move(mvn, { speed: hit / g.windup }); }
      else { var s = (g.uid % 2 ? 1 : -1), sx = (p.pos.x - g.pos.x) / dP, sz = (p.pos.z - g.pos.z) / dP, bk = dP < stop - 0.5 ? 0.9 : 0; moveBody(g, -sz * s - sx * bk, sx * s - sz * bk, g.hot ? 0.5 : 1, dt, false); }
    }
  }
  AI.goTo = goTo; AI.moveBody = moveBody; AI.pickCover = pickCover; AI.peekAt = peekAt; AI.broken = broken; AI.drop = drop; AI.turn = turn; AI.strike = strike; AI.faceTo = faceTo;   // (the partner uses them too: switch.js)
  function faceTo(g, pt, dt, rate) { g.yaw = M.approachAngle(g.yaw, Math.atan2(pt.x - g.pos.x, pt.z - g.pos.z), rate, dt); }
  var _m = new T.Vector3(), _d = new T.Vector3(), _o = new T.Vector3(), GF = { spread: 0.25, dmgMul: 0.62 };
  // Whether a round hits is decided here, not by chance in the barrel. The first three always go past you; then the longer he has had
  // you in sight the better he gets. Only one hit at a time gets through (hitNext), later still when you are in cover, low or can't see him
  function guardFire(g, p, dP, df) {
    var d = g.def, now = RP.G.time, rate = 60 / d.rpm; g.mag--; g.burst++; g.rounds = (g.rounds || 0) + 1;
    if (d.auto && g.burst >= 3 + Math.floor(Math.random() * 3)) { g.burst = 0; g.fireCd = 0.6 + Math.random() * 0.9; } else if (d.auto) g.fireCd = (g.fireCd < -rate ? 0 : g.fireCd) + rate; else g.fireCd = Math.max(rate, d.pump || 0, 0.45 + Math.random() * 0.6);
    var mz = g.model ? g.model.userData.muzzle.getWorldPosition(_o) : g.actor.chest(_o), far = d.range ? d.range[1] : 40, n = SQ[g.ty.side] ? SQ[g.ty.side].men.length : 1, hid = p.stealth || p.state === 'cover' || !inView(g.pos);
    var pk = g.ty.acc * df.acc * M.clamp(1.15 - dP / (far * 1.2), 0.15, 1) * (p.speed > 4 ? 0.55 : p.speed > 1.8 ? 0.8 : 1) * (p.state === 'cover' ? 0.55 : p.state === 'roll' ? 0.25 : 1) * (g.speed > 1 ? 0.6 : 1) * (g.sup > 25 ? 0.4 : 1) * 1.6 * M.clamp((g.expo - 0.2) / 1.5, 0, 1) - Math.max(0, n - 2) * 0.075;
    if (pk < 0.05) pk = 0.05; if (g.rounds <= (d.auto ? 3 : d.bolt || d.pellets ? 1 : 2) || now < hitNext) pk = 0;
    if (now - lastShot > 6) hitNext = Math.max(hitNext, now + 1.1); lastShot = now; if (now < hitNext) pk = 0;     // (the first second of any shooting is a warning, whoever fires)
    var tgt = p.actor.chest(_m), hit = Math.random() < pk; _d.subVectors(tgt, mz).normalize();
    if (hit) hitNext = now + 0.5 * (dP < 5 ? 0.5 : 1) * (hid ? 2 : 1) * (p.speed > 4 && _d.x * p.vel.x + _d.z * p.vel.z < -2 ? 0.5 : 1) / Math.max(0.5, df.acc);
    else { var a = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.75 + (d.pellets ? 0.7 : 0)), rx = _d.z, rz = -_d.x, rl = Math.hypot(rx, rz) || 1; tgt.x += rx / rl * a; tgt.z += rz / rl * a; tgt.y += Math.random() * 1.1 - 0.55; _d.subVectors(tgt, mz).normalize(); }   // always to one side (straight down from the chest are the legs), past you, near enough to hear
    GF.spread = d.pellets ? 1.4 : 0.2; RP.Combat.fire(g, mz.clone(), _d.clone(), d, GF);
    RP.GunModels.shot(g.model); RP.FX.muzzle(mz, _d, d.dmg > 50 || d.pellets ? 'big' : d.shell === 1 ? 'long' : 'small'); RP.Audio.shot(d.snd, mz.clone(), { gain: 0.9 });
    g.actor.playUpper(d.oneHand ? 'firePistol' : 'fire', { fade: 0.03, speed: 1.3 });
    if (!d.pellets && dP < 25) RP.FX.shell(g.model ? g.model.userData.eject.getWorldPosition(_m) : mz, _t.set(-_d.z, 0, _d.x), d.shell || 0);
    AI.fired = (AI.fired || 0) + 1; if (hit) AI.hits = (AI.hits || 0) + 1;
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
          for (var k = 0; k < 12 && !c.path; k++) {      // (from the eighth try on a short way: round the next corner is better than nothing)
            var k7 = k % 7, l = k < 7 ? L : 9, fa = a0 + (k7 % 2 ? 1 : -1) * Math.ceil(k7 / 2) * 0.55, fx = c.pos.x + Math.cos(fa) * l, fz = c.pos.z + Math.sin(fa) * l;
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
      if (g.lad) { a.setUpper(null, 0.2); a.setIdle(null); a.drive({ speed: 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0 }); a.setAim(0.25, 0); a.weaponAim = 0; a.update(dt); RP.Escape.pose(g, a); return; }   // hands and feet on the rungs
      var rel = M.wrap(g.moveYaw - g.yaw);
      // a pistol stays down at the side until there is trouble (on post or on patrol the arms hang and swing)
      if (g.actor._up === undefined) g.actor._up = 'holdRifle'; var up = g.actor._up, cool = g.state === 'idle' || g.state === 'patrol' || g.state === 'suspicious'; if (g.out || g.bare) up = null; else if (g.def.melee) up = g.state === 'combat' && !g.running ? 'guard' : null; else if (g.def.oneHand) up = /aim/i.test(up) ? 'aimPistol' : cool ? null : 'holdPistol';
      a.setUpper(up, 0.25);
      var up2 = g.state === 'combat' && !g.running, low = g.crouch && g.speed < 0.3;
      a.setIdle(g.out === 'yield' ? (RP.Anim.clips.handsUp ? 'handsUp' : 'cower') : low ? 'hide' : g.asleep && RP.Anim.clips.sleep ? 'sleep' : null);
      a.drive({ speed: g.speed, dir: rel, strafe: up2 ? 1 : 0, ready: up2 ? 1 : 0, stealth: g.crouch || 0, sprint: g.out === 'run' ? 1 : 0, turnRate: 0, goal: g.want || 0 });
      if (g.fol && g.fol.on && up !== 'aimIdle' && up !== 'aimPistol') { a.setAim(0.08, 0); a.weaponAim = 0; a.weaponPitch = 0; }   // (on the stairs he looks where he goes, not up at you)
      else if (g.state === 'combat' && g.lastSeen) {
        var e = g.actor.chest(_m), t = RP.G.player.actor.chest(_d), dy = t.y - e.y, dh = Math.hypot(t.x - e.x, t.z - e.z);
        a.setAim(Math.atan2(dy, dh), 0); a.weaponAim = g.actor._up === 'aimIdle' && !g.def.melee ? 1 : 0; a.weaponPitch = Math.atan2(dy, dh);
      } else { a.setAim(0, 0); a.weaponAim = 0; a.weaponPitch = 0; }
      a.update(dt); if (g.model && g.model.userData.w && a.lodLevel === 0) { GSW.empty = g.mag === 0; RP.GunModels.work(g.model, dt, GSW); }
    });
    RP.G.civilians.forEach(function (c) {
      var a = c.actor; a.root.position.copy(c.rpos || c.pos); a.root.rotation.y = c.ryaw != null ? c.ryaw : c.yaw;
      a.root.visible = RP.R.camera.position.distanceTo(_cc.set(a.root.position.x, a.root.position.y + 1.5, a.root.position.z)) > 1.1;   // (a head right in front of the camera filled the screen)
      a.setIdle(c.state === 'cower' ? 'cower' : c.talk && c.state === 'idle' ? 'chat' : null);
      a.drive({ speed: c.speed, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: c.speed > 4 ? 1 : 0, goal: c.want || 0 });
      a.update(dt);
    });
  };

  // ==================================================================================== alert level
  var AL = RP.Alert = { level: 0, prog: 0, seenT: -99, searchCentre: null, searchR: 0, coolT: 0, reinf: [], spawned: 0, backup: 0, enabled: true };
  AL.reset = function (enabled) { AL.level = AL.floor = 0;   // (floor: a chase keeps the alert up, and nobody on the radio says it is over)
    AL.prog = 0; AL.seenT = -99; AL.searchCentre = null; AL.searchR = 0; AL.spawned = 0; AL.backup = 0; hitNext = 0; lastShot = -99; for (var k in SQ) delete SQ[k]; AL.enabled = enabled !== false; AL.reinfT = 0; RP.Audio.alarm(false); RP.emit('alert', 0); };
  AL.spotted = function (g) { if (!AL.enabled || g && g.ty && g.ty.side === 'crooks') return; if (AL.level === 0) set(1, g); AL.seen(RP.G.player.pos); };
  AL.seen = function (pos) { AL.seenT = RP.G.time; AL.searchCentre = pos.clone(); };
  AL.event = function (kind) { if (!AL.enabled || AL.level === 0) return;   // (nobody knows yet: a kill nobody noticed raises nothing)
    AL.prog += kind === 'kill' ? 1 : 0.25; check(); };
  function set(l, g) {
    l = M.clamp(l, 0, 5); if (l === AL.level) return;
    var up = l > AL.level; AL.level = l;
    if (up) {
      RP.Audio.patrol(RADIO[Math.min(RADIO.length - 1, l - 1)], { p: placeName(RP.G.player.pos) }, { name: RP.t('Radio') + ': ' });
      RP.Audio.ui('alert');
      if (l >= 3) RP.Audio.alarm(true);
      AL.reinfT = 3 + Math.random() * 3;
    } else {
      RP.Audio.patrol(RADIO_DOWN[Math.min(RADIO_DOWN.length - 1, Math.max(0, 2 - l))], null, { name: RP.t('Radio') + ': ' });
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
    if (AL.reinfT <= 0 && AL.backup > 0) {
      AL.reinfT = 14 - AL.level;
      var alive = RP.G.guards.filter(function (g) { return g.alive; }).length;
      var cap = [0, 6, 8, 11, 13, 15][AL.level];
      if (alive < cap) reinforce(AL.level);
    }
  };
  // more of them come on foot, from somewhere you can't see
  function reinforce(level) {
    var p = RP.G.player, s = null, team = level <= 1 ? ['sentry', 'sentry'] : level === 2 ? ['enforcer', 'sentry'] : level === 3 ? ['enforcer', 'enforcer'] : ['elite', 'enforcer', 'enforcer'];
    for (var k = 0; k < 24 && !s; k++) { var a = Math.random() * 6.283, r = 38 + Math.random() * 26, x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r; if (!W.navOk(x, z)) continue; var y = W.nav.h[W.navCell(x, z)]; if (Math.abs(y - p.pos.y) > 4 || W.los(p.pos.x, p.pos.y + 1.6, p.pos.z, x, y + 1.6, z) || !W.path(x, z, p.pos.x, p.pos.z, 8000, y)) continue; s = { x: x, y: y, z: z }; }
    if (!s) { AL.reinfT = 2; return; }
    team = team.slice(0, AL.backup); AL.backup -= team.length;
    team.forEach(function (t, i) { var g = AI.spawnGuard(t, { x: s.x + (i % 2) * 1.5, z: s.z + Math.floor(i / 2) * 1.5, y: s.y, yaw: Math.atan2(p.pos.x - s.x, p.pos.z - s.z) }); alertGuard(g, AL.searchCentre || p.pos, false); g.react = 0.5; if (RP.Warm) RP.Warm(g); RP.emit('guardCame', g); });
    AL.spawned += team.length; RP.emit('sub', RP.t('Radio') + ': ' + RP.t(level < 3 ? 'Two more on their way.' : 'Response team is on your street.'), 2.5);
  }
})();
