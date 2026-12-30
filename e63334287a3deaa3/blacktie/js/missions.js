/*
 * Missions (RP.missions): each is data plus a few functions, registered with RP.missions.register({...}):
 *   id, title, blurb, atmos, start (spot), out (the way out, for the full map), loadout {weaponId: reserve rounds}, armour, alert (true: alert level runs,
 *   false: locked), reinforce (false: nobody else comes; a list of groups: those and no more), shooters (how many may fire at you at once,
 *   below what the difficulty allows; not on Hard), spawns, setup(m) (place guards, guests, pickups), steps: [{ text, sub, at (objective
 *   position), check(m, dt) -> true when done, enter(m) }], checkpoints (step indexes to restart from), rate(m).
 * The mission runner (RP.Run) handles objectives, checkpoints, failure and the results screen.
 * Free roam is registered here too (free: true, safe: where you may get up after a fall, map spots or points): its one step counts the guards placed at the start.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W;
  var V = function (x, z, y) { return { x: x, z: z, y: y }; };
  function near(p, s, r) { return Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < r && (s.y == null || Math.abs(p.pos.y - s.y) < 4); }
  // the ledger on the study's desk: its own little mesh, so it can be gone once you have it (the fixer sits at -z: he could read its title)
  function ledger(m) {
    if (m.book) return; var s = RP.map.spots.ledger;
    m.book = RP.Items.book('ledger'); m.book.position.set(-177.74, s.y, 20.38); m.book.rotation.y = Math.PI + 0.22; RP.R.scene.add(m.book);
  }
  function guard(type, x, z, yaw, opts) { return RP.AI.spawnGuard(type, { x: x, z: z, y: opts && opts.y, yaw: yaw || 0 }, opts); }   // (opts.y: a roof or tower top rather than the street)
  function pickup(kind, x, z, y) { RP.Run.pickup(kind, x, z, y); }

  // ------------------------------------------------------------------ 1. Lemon Light: the villa party
  // something the radio says once in a run
  function tell(m, key, wait, text, dur) { if (!m.said || m.said[key]) return; m.said[key] = 1; RP.after(wait, function () { if (RP.G.mission === m && !RP.G.over && RP.Alert.level === 0) RP.emit('sub', text, dur); }); }
  // the man at the service gate. He does not turn round while somebody is sneaking up behind him (for so long, not for ever), and what
  // helps is said when it does: the suppressor by the suppressor, the takedown once you are close behind him
  function gateman(m, dt) {
    var g = m.gateman, p = RP.G.player, e = p.inv.corsa; if (!m.said || !g) return;
    if (Math.hypot(p.pos.x + 144.5, p.pos.z + 11.5) < 5 && RP.G.time > 7 && !(e && e.mods && e.mods.suppressor)) tell(m, 'supp', 0, 'Radio: There is a suppressor on the ground near you. With it on the pistol, only the closest guards hear a shot.', 5);
    if (!g.alive || g.state !== 'patrol') return; var dx = p.pos.x - g.pos.x, dz = p.pos.z - g.pos.z, d = Math.hypot(dx, dz), back = Math.abs(M.wrap(Math.atan2(dx, dz) - g.yaw)) > 1.5; g.gazeTo = 0;
    if (!back || !p.stealth || d > 22) return; if (d < 13) tell(m, 'behind', 0, 'Radio: Now, right up behind him. When the word Takedown comes up, press it.', 4);
    if (g.wait > 0 && g.wait < 1 && RP.settings.difficulty !== 'hard' && (m.kind = (m.kind || 0) + dt) < 14) g.wait = 1;
  }
  RP.on('guardSaw', function (g) { var m = RP.G.mission; if (m && m.id === 'villa' && g === m.gateman && !m.step && m.said && !m.said.why) { m.said.why = 1; m.why = g; RP.after(0.9, function () { if (RP.G.mission === m && !RP.G.over) RP.emit('sub', RP.G.player.stealth ? 'Radio: He was looking your way. Next time, wait until he turns his back.' : 'Radio: He saw you come up the steps. Next time stay low, and wait until he turns his back.', 5, true); }); } });
  RP.on('guardSaw', function (g) { var m = RP.G.mission; if (m && m.id === 'villa') m.unseen = false; RP.emit('callout', 'Seen! Stop the guard before the alarm goes out'); });
  RP.on('alert', function (l) { var m = RP.G.mission; if (l > 0 && m && m.id === 'villa') m.unseen = false; });
  RP.missions.register({
    id: 'villa', num: 1, title: 'Lemon Light', where: 'Villa Calcara, Amalfi · dusk',
    blurb: 'Halcyon\'s fixer is giving a party at Villa Calcara. Slip in past the lemon trees, take the ledger from the study and leave by the cliff steps.',
    tips: ['Tip: guards are much slower to notice you when you sneak, and quicker when you aim a gun.', 'Tip: the first guard to see you needs a moment to call it in. Stop him in time and nobody else will know.', 'Tip: guards can\'t see through leaves or smoke. Neither can you, so check the small map.', 'Tip: keep out of the lamplight. In the dark, guards take longer to notice you.'],
    atmos: 'dusk', night: true, start: { x: -146, z: -14, y: 16.5, yaw: -0.65 }, out: { x: -178, z: 84 }, alert: true, armour: 75, shooters: 2,
    reinforce: [['sentry', 'sentry'], ['sentry', 'enforcer']],
    loadout: { knife: 0, corsa: 45, vespa: 96, smoke: 2, frag: 1, _start: 'corsa', _throw: 'smoke' },
    spawns: [{ x: -128, z: 31 }, { x: -150, z: -10 }, { x: -92, z: 35 }, { x: -176, z: 2 }],
    setup: function (m) {
      if (RP.settings.difficulty !== 'hard') m.reinforce = m.reinforce.slice(0, 1);   // (the second group only comes on Hard)
      // main gate: these two mind the gate, whatever goes on inside, unless it comes to them
      guard('sentry', -134, 11, Math.PI / 2, { holds: true }); guard('sentry', -134, 15.5, Math.PI / 2, { holds: true });
      // garden patrols
      guard('sentry', -186, 10, 0, { patrol: [V(-186, 10), V(-160, 10), V(-155.5, 22), V(-186, 14)] });
      guard('sentry', -192, 30, 0, { patrol: [V(-189, 30), V(-188.5, 20), V(-178, 15.5)] });   // the garden's north-west corner is steep hillside (33 m at x -192, z 12), so this walk stays on the lawn
      // service gate on the north wall, up the steps from where you start: he looks down them for a while, then walks a little way along
      // the wall and stands with his back to them. The first guard anybody meets: see gateman()
      m.gateman = guard('sentry', -165, 3.5, Math.PI, { patrol: [{ x: -165, z: 3.5, yaw: -1.75, wait: 6 }, { x: -174, z: 3.4, yaw: Math.PI, wait: 17 }] }); m.gateman.pi = 1; m.gateman.wait = 7;
      // terrace: enforcers among the guests, one walking the balustrade. They stay with the party when there is trouble elsewhere
      guard('enforcer', -152, 46, -Math.PI / 2, { holds: true });
      guard('enforcer', -184, 58, 0, { holds: true, patrol: [V(-184, 58), V(-154, 60), V(-150, 48), V(-184, 46)] });
      // inside: an elite by the study door, a marksman on the roof terrace
      guard(RP.settings.difficulty === 'hard' ? 'elite' : 'sentry', -173, 29, Math.PI);
      guard('marksman', -160, 22, 2.4, { y: 24 + 7.5 });   // on the roof terrace's tiles
      // guests on the terrace, in little groups
      var groups = [[-178, 48], [-170, 54], [-160, 50], [-182, 58], [-166, 60]];
      var DRESS = ['partym1', 'partyf1', 'partym2', 'partyf2', 'partym1', 'partyf1', 'partyf2', 'partym2'];
      groups.forEach(function (g, i) { for (var k = 0; k < 3; k++) { var a = k / 3 * 6.28 + i; RP.AI.spawnCiv({ x: g[0] + Math.cos(a) * 0.9, z: g[1] + Math.sin(a) * 0.9, yaw: a + Math.PI }, { kind: 'party', body: DRESS[(i * 3 + k) % 8], talk: k !== 1, wander: 0 }); } });
      for (var i = 0; i < 4; i++) RP.AI.spawnCiv({ x: -186 + i * 7, z: 42 }, { kind: i % 2 ? 'party' : 'waiter', wander: 5 });
      pickup('armour', -150, -6, 16.5); pickup('health', -179, 4.6, 20); pickup('mod:suppressor', -144.5, -11.5, 16.5);
      m.unseen = true;
    },
    clear: function () { var b = RP.G.mission && RP.G.mission.book; if (b && b.parent) b.parent.remove(b); },
    steps: [
      { text: 'Get into Villa Calcara', sub: { keys: 'One man at the gate, up the steps. C to sneak; go when he turns his back.', pad: 'One man at the gate, up the steps. Click the right stick to sneak; go when he turns his back.', touch: 'One man at the gate, up the steps. Tap Sneak; go when he turns his back.' }, at: V(-171, 8, 20.4),
        enter: function (m) { if (m.step) return; m.said = {}; tell(m, 'gate', 1.2, 'Radio: One man at the service gate, at the top of the steps. Wait until he turns his back, then go up low and quiet.', 5.5); },
        check: function (m, dt) { gateman(m, dt); var p = RP.G.player; return p.pos.y > 19.5 && p.pos.x < -138 && p.pos.x > -196 && p.pos.z > 6.4 && p.pos.z < 64; } },
      { text: 'Find the ledger in the study', sub: 'The study is in the north-west corner of the house.', at: V(-178, 20.2, 24), checkpoint: true,
        enter: function (m) { if (m.step === 1 && m.said) tell(m, 'smoke', 2.5, 'Radio: More of them in the garden. They can\'t see through smoke: throw it, then cross.', 4.5); ledger(m); RP.Run.interactable('Take the ledger', RP.map.spots.ledger, 1.8, function () { m.hasLedger = true; m.book.visible = false; RP.Audio.ui('objective'); }); },
        check: function (m) { return m.hasLedger; } },
      { text: 'Get out by the cliff steps', sub: 'The steps go down from the west end of the terrace to the landing.', at: V(-178, 84, 3), checkpoint: true, enter: function (m) { RP.Run.interact = null; ledger(m); m.book.visible = false; },
        check: function (m) { var p = RP.G.player; return p.pos.z > 74 && Math.abs(p.pos.x + 178) < 5; } }
    ],
    rate: function (m) { return [['Ghost (never seen)', m.unseen], ['Guards down', RP.G.player.kills], ['Time', RP.Run.time()]]; }
  });

  // ------------------------------------------------------------------ 2. Piazza Duomo: the firefight
  RP.missions.register({
    id: 'piazza', num: 2, title: 'Saint\'s Square', where: 'Piazza Duomo, Amalfi · late afternoon',
    blurb: 'Your contact is trapped in the cathedral porch. Clear the square of Halcyon\'s men, from cover to cover, and get to them.',
    tips: ['Tip: shoot from cover, then duck back to reload. Your armour does not stop everything.', 'Tip: a grenade moves men who will not leave their cover.', 'Tip: first aid and armour lie at the edges of the square.'],
    atmos: 'late', start: { x: 0.5, z: 11, y: 2.6, yaw: Math.PI }, alert: true, reinforce: false, armour: 100,
    loadout: { corsa: 60, tern: 150, breaker: 30, frag: 3, smoke: 1, _start: 'tern' },
    setup: function (m) {
      // the café is full; everybody runs when it starts
      for (var i = 0; i < 9; i++) RP.AI.spawnCiv({ x: -13 + (i % 2) * 2.5, z: -32 + i * 3 }, { talk: true, wander: 0 });
      for (i = 0; i < 4; i++) RP.AI.spawnCiv({ x: -2 + i * 2, z: -10 }, { wander: 6 });
      m.wave = 0; m.waves = [
        [['sentry', -3, -27], ['sentry', 6, -29], ['enforcer', 2, -34], ['sentry', -10, -36], ['enforcer', 7, -33], ['sentry', -15, -26]],
        [['enforcer', -6, -52], ['shotgunner', -2, -50], ['enforcer', 4, -54], ['sentry', -9, -58], ['marksman', 27.5, -36, 13, 29.6, -15.6]],   // (the marksman: behind the north terrace's balustrade or between two of the porch's columns, whichever you are not beside)
        [['elite', 28, -14, 13], ['elite', 28, -26, 13], ['gunner', 31.2, -20, 13], ['elite', 20, -12, 9.5]]
      ];
      if (RP.settings.difficulty !== 'hard') { m.waves[1].splice(0, 1, ['sentry', -6, -52]); m.waves[2].splice(1, 3, ['enforcer', 20, -12, 9.5], ['gunner', 31.2, -20, 13], ['elite', 28, -26, 13]); }   // (a little less in the second and third fights, where nearly all falls were: and one of the elite at a time in the last)
      m.waves[0].late = 3; m.waves[1].late = m.waves[2].late = 2; m.waves[1].gap = RP.settings.difficulty === 'hard' ? 14 : 24; m.waves[2].gap = 22;   // (the fights build up: the second half of them comes `gap` s after the first, or once the first are nearly all down)
      // with you up at the porch already, they come for it across the square instead
      m.waves[2].alt = [['elite', 8, -12, 5], ['elite', 8, -30, 5], ['gunner', 1, -21, 5], ['elite', -4, -28, 5]]; m.waves[2].alt.late = 2; m.waves[2].alt.gap = 22;
      pickup('armour', -14, 12, 2.6); pickup('mod:grip', 3.2, 12.5, 2.6); pickup('mod:extmag', -2.4, 12.5, 2.6); pickup('ammo', -16, -10, 5); pickup('health', 9, -40, 5); pickup('ammo', 12, -6, 5);
    },
    steps: [
      // cover, done once by hand before anybody shoots; whoever walks on without it isn't held up, and somebody who has won here knows
      { text: 'Take cover beside the archway', sub: { keys: 'Go up to the wall and press Q. Hold the right mouse button to lean out and aim.', pad: 'Go up to the wall and press RB. Hold LT to lean out and aim.', touch: 'Go up to the wall and tap Cover. Hold Aim to lean out.' }, at: V(5, 8, 2.6),
        enter: function (m) { if (m.step) return; if (RP.save.done && RP.save.done.piazza && RP.save.done.piazza.done) return inside(m); RP.after(1.5, function () { if (RP.G.mission === m && !m.taught && !m.step) RP.emit('sub', 'Radio: They are waiting for you in there. Try the wall by the archway first: back to it, out to shoot, and in again.', 5.5); }); },
        check: function (m) { var p = RP.G.player; if (!m.taught && p.state === 'cover' && p.st > 0.4) { inside(m); RP.Audio.ui('objective'); RP.emit('sub', 'Radio: Like that. There are low walls on both sides as you come out. Get behind one before you shoot.', 5); } return p.pos.z < 1; } },
      { text: 'Clear the piazza', sub: 'Wave 1 of 3', at: null, checkpoint: true,
        enter: function (m) { spawnWave(m, 0); },
        check: function (m, dt) { return waveDone(m, 0, dt); } },
      { text: 'More of them from the main street', sub: 'Wave 2 of 3 · watch the cathedral porch', at: null, checkpoint: true,
        enter: function (m) { nextWave(m, 1); },
        check: function (m, dt) { return waveDone(m, 1, dt); } },
      { text: 'The elite squad holds the steps', sub: 'Wave 3 of 3', at: V(19, -20, 9), checkpoint: true,
        enter: function (m) { nextWave(m, 2); },
        check: function (m, dt) { return waveDone(m, 2, dt); } },
      { text: 'Reach your contact in the cathedral porch', at: V(30, -20, 13),
        enter: function (m) { m.contact = RP.AI.spawnCiv({ x: 31.2, z: -20, y: 13, yaw: -Math.PI / 2 }, { body: 'civm1', tint: '#8fa9bf', wander: 0 });   // (the same person as in the film, story.js)
          m.contact.scare = function () {}; },
        check: function (m, dt) {
          if (m.met == null) { if (!near(RP.G.player, { x: 30, z: -20, y: 13 }, 3.5)) return false; m.met = 3.2; m.contact.talk = true; RP.G.objPos = null; RP.emit('sub', 'Contact: You took your time. Come on, there is a way out through the crypt.', 3.2); }
          m.met -= dt; return m.met <= 0;
        } }
    ],
    rate: function (m) { var p = RP.G.player; return [['Accuracy', p.shots ? Math.round(p.hits / p.shots * 100) + '%' : '—'], ['Defeated', p.kills], ['Time', RP.Run.time()]]; }
  });
  function inside(m) { m.taught = true; RP.HUD.objective('Go through the Porta della Marina', 'Halcyon\'s men are waiting in the piazza.'); RP.G.objPos = (RP.G.objPos || new T.Vector3()).set(0.5, 5, -2); }
  function spawnWave(m, i) {
    var P = RP.G.player.pos, L = m.waves[i]; m.waveGuards = m.waveGuards || [];
    if (L.alt && L.some(function (w) { return Math.hypot(w[1] - P.x, w[2] - P.z) < 16 && Math.abs((w[3] || P.y) - P.y) < 5; })) L = L.alt;
    var n = L.length - (L.late || 0); m.waveGuards[i] = L.slice(0, n).map(comes); m.late = L.late ? { t: L.gap || 11, men: L.slice(n) } : null;
    m.def.shooters = i ? 2 : 0;   // (guards.js; not on Hard)
    RP.Alert.set(Math.max(RP.Alert.level, 2 + i));
  }
  // a breath between two fights: time to reload, heal and find a place before the next men come
  // (9 s off Hard: long enough for all of your health to come back, and with your armour shot away there is a vest near you to run for)
  var VESTS = [[-14.4, -10, 5], [9, -38.4, 5], [10.4, -6, 5]];
  function nextWave(m, i) {
    var again = m.from === i + 1, hard = RP.settings.difficulty === 'hard', P = RP.G.player; m.next = { i: i, t: again ? 2.5 : hard ? 5 : 9 }; if (again || hard || P.armour > 50) return;
    var v = VESTS.map(function (q) { return [q, Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z)]; }).sort(function (a, b) { return a[1] - b[1]; })[0][0]; pickup('armour', v[0], v[1], v[2]);
    RP.emit('sub', 'Radio: More of them on the way. There is a vest near you, the blue mark on your map.', 5);
  }
  // they run in from somewhere you can't see, the marksman to a post of his own (one of two: never the one beside you)
  function comes(w) {
    var P = RP.G.player.pos, far = w[4] == null ? 1 : Math.hypot(w[1] - P.x, w[2] - P.z) - Math.hypot(w[4] - P.x, w[5] - P.z), other = w[4] != null && (Math.abs(far) > 12 ? far < 0 : Math.random() < 0.5);
    var g = RP.AI.arrive(w[0], { x: other ? w[4] : w[1], z: other ? w[5] : w[2], y: w[3] }, { post: w[0] === 'marksman' });
    // off Hard they aim less well in the second and third fights, the marksman least: he shoots over every wall in the square
    if (RP.settings.difficulty !== 'hard' && RP.G.mission.step > 1) g.ty = Object.assign({}, g.ty, w[0] === 'marksman' ? { acc: 0.35, react: 1.6 } : { acc: g.ty.acc * (RP.G.mission.step > 2 ? 0.5 : 0.65) });
    if (RP.settings.difficulty !== 'hard' && w[0] === 'marksman') g.snipe = { t: M.lerp(2.2, 3, Math.random()) };   // (time to find a wall once he is at his post)
    return g;
  }
  // done when they are all down; how many are left stands under the objective, and the marker leads to the last two
  function waveDone(m, i, dt) {
    if (m.next) { if ((m.next.t -= dt || 0) <= 0) { var ni = m.next.i; m.next = null; spawnWave(m, ni); RP.AI.say(m.waveGuards[ni][0], 'push'); } return false; }
    var L = m.waveGuards && m.waveGuards[i]; if (!L) return false;
    var up = L.filter(function (g) { return g.alive; }), late = m.late; if (late && ((late.t -= dt || 0) <= 0 || up.length < 2)) { m.late = null; late.men.map(comes).forEach(function (g) { L.push(g); up.push(g); }); RP.AI.say(up[up.length - 1], 'push'); }
    var left = up.length + (m.late ? m.late.men.length : 0), k = i + ':' + left; if (!left) return true;
    if (m.left !== k) { m.left = k; if (left < m.waves[i].length) RP.HUD.objective(m.def.steps[m.step].text, RP.t('Wave {n} of 3 · {k} left', { n: i + 1, k: left })); }
    if (left <= 2) { var P = RP.G.player.pos, g = up.sort(function (a, b) { return a.pos.distanceTo(P) - b.pos.distanceTo(P); })[0]; RP.G.objPos = (RP.G.objPos || new T.Vector3()).set(g.pos.x, g.pos.y + 0.5, g.pos.z); }
    return false;
  }

  // ------------------------------------------------------------------ mission 3: the coast road
  RP.missions.stranded = stranded;   // (jobs.js too)
  function stranded(m, dt) {
    // on foot, or sitting in a wreck, with nothing to drive: after 8 s a car stands on the road, near enough to run to, out of sight if it can be
    var P = RP.G.player; m.foot = P.vehicle && !P.vehicle.dead || !P.alive ? 0 : (m.foot || 0) + dt;
    if (P.vehicle && P.vehicle.dead && !P.vehicle.told && m.foot > 1.5) { P.vehicle.told = true; RP.emit('sub', 'Radio: That car is finished. Get out and take another.', 4); }
    if (m.foot > 8) { m.foot = 5; if (!RP.Vehicles.list.some(function (v) { return !v.ty.water && !v.dead && !v.driver && !v.ai && Math.abs(v.pos.y - P.pos.y) < 9 && v.pos.distanceTo(P.pos) < 40; }) && spareCar(P)) RP.emit('sub', 'Radio: We have left you another car on the road. The marker shows where.', 4.5); }
    if (m.spare && (P.vehicle && !P.vehicle.dead || m.spare.dead)) { m.spare = null; var st = m.def.steps[m.step]; RP.G.objPos = st.at ? new T.Vector3(st.at.x, st.at.y || 0, st.at.z) : null; }
  }
  function pursuit(m, dt, want, level) {
    stranded(m, dt);
    RP.Pursuit.direct(dt, want);   // up to `want` of Halcyon's saloons on your tail; the alert stays up
    m.alT = (m.alT || 0) - dt; if (m.alT <= 0) { m.alT = 2; RP.Alert.floor = level; if (RP.Alert.level < level) RP.Alert.set(level); RP.Alert.seen(RP.G.player.pos); }
  }
  function spareCar(p) {
    var L = RP.map.driveLine, best = null, bs = 1e9;
    for (var i = 1; i < L.length; i++) for (var k = 0; k < 4; k++) {
      var a = L[i - 1], b = L[i], t = k / 4, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = a[2] + (b[2] - a[2]) * t, d = Math.hypot(x - p.pos.x, z - p.pos.z);
      if (d < 14 || d > 90 || RP.Vehicles.list.some(function (v) { return Math.hypot(v.pos.x - x, v.pos.z - z) < 7; })) continue;
      var s = Math.abs(d - 26) + Math.abs(y - p.pos.y) * 2 + (RP.Traffic.visible(x, y, z) ? 25 : 0); if (s < bs) { bs = s; best = [x, z, Math.atan2(b[0] - a[0], b[1] - a[1]), y]; }
    }
    if (!best) return false;
    RP.G.mission.spare = RP.Vehicles.spawn('spider', best[0], best[1], best[2], '#8f1d22', best[3]); RP.G.objPos = new T.Vector3(best[0], best[3], best[1]); if (RP.Locker) RP.Locker.cars(); return true;
  }
  function ensureCar(yaw) { var p = RP.G.player; if (!p.vehicle && !RP.Vehicles.near(p)) RP.Vehicles.spawn('spider', p.pos.x + 3, p.pos.z + 1, yaw || Math.PI / 2, '#8f1d22', p.pos.y); if (RP.Locker) RP.Locker.cars(); }
  RP.missions.register({
    id: 'chase', num: 3, title: 'Coast Road', where: 'Amalfi to the far town · early evening',
    blurb: 'Take the fast car along the coast road, with their saloons and a helicopter behind you, and escape by launch.',
    tips: ['Tip: ease off before the bends. A scrape along the wall costs less than a crash.', 'Tip: you can shoot from the car. Aim for the driver.', 'Tip: if the car is finished, keep moving. Another one will be left on the road.'],
    footTips: ['Tip: shoot from cover, then duck back to reload. Your armour does not stop everything.', 'Tip: if the car is finished, keep moving. Another one will be left on the road.'],
    atmos: 'golden', start: { x: 23, z: 18.4, y: 2.6, yaw: 1.7 }, out: { x: 1361.9, z: 40 }, alert: true, reinforce: false, armour: 100, traffic: true, quiet: 90,
    // Halcyon's two road blocks (js/roadblock.js): one past the belvedere, one at the top of the long climb
    blocks: [
      { s: 587, from: 306, cars: [[0, -1.95, 62], [14, -3.15, 176]], bar: [0.6, 2.0, 3.1], gas: [-2.5, -2.9], over: 0, men: [['enforcer', 1.9, -2.7], ['sentry', 2.6, -0.8], ['sentry', 16.8, -2.6]],
        say: [[215, 'Radio: Road block in place at the lemon terraces. They will not get past it.', 4], [118, 'Radio: Road block ahead! Go through the barrier on the sea side, or put a round in those gas bottles.', 5]] },
      { s: 1380, from: 1160, cars: [[0, -2.35, 38], [0, 1.62, -38]], gas: [-3.4, 2.7], over: 1, men: [['elite', 2.9, -2.6], ['enforcer', 3, 1.9], ['shotgunner', 4.4, -0.2]],
        say: [[190, 'Radio: Second road block, top of the climb. Stop them there!', 3.5], [105, 'Radio: Two cars nose to nose. Ram them where they meet, or blow the bottles.', 4.5]] }
    ],
    loadout: { corsa: 90, vespa: 192, frag: 2, _start: 'corsa' },
    setup: function (m) {
      pickup('mod:extmag', 22, 22, 2.6); pickup('health', 468, 39, 33.8); pickup('armour', 1455.4, -52.8, 20); pickup('health', 1453.4, -54.2, 20); pickup('health', 1392, -27, 7.6); pickup('ammo', 1420, 0, 3.4);
      // people on the waterfront, clear of the road you drive off along
      [[-6.2, 11.4, 1.2, 1], [-5.1, 11.9, -2.0, 1], [2.4, 20.6, 0.6, 1], [3.5, 21.2, -2.5, 1], [-20, 14, 0, 0]].forEach(function (q) { RP.AI.spawnCiv({ x: q[0], z: q[1], yaw: q[2] }, { wander: q[3] ? 0 : 5, talk: !!q[3] }); });
      // Halcyon's men in the far town, between the street's end and the launch: the walk past the church, its square, the promenade, the pier
      guard('sentry', 1408, -19, Math.PI / 2, { patrol: [V(1422, -19), V(1402, -19.5), V(1397, -31), V(1402, -19.5)] });
      guard('enforcer', 1391, -28.5, Math.PI / 2); guard('sentry', 1385.5, -23, Math.PI / 2);
      guard('enforcer', 1395, -4, Math.PI, { holds: true });
      guard('sentry', 1366, 18.4, Math.PI, { y: 1.7, holds: true }); guard(RP.settings.difficulty === 'hard' ? 'elite' : 'enforcer', 1366.4, 31.2, Math.PI, { y: 1.7, holds: true });
    },
    steps: [
      { text: 'Take the Brezza Spider', sub: { keys: 'Any car will do. E by the door. W and S drive, A and D steer, Space is the handbrake.', pad: 'Any car will do. Y by the door. The left stick drives and steers, A is the handbrake.', touch: 'Any car will do. Tap Drive by the door. The left thumb steers; Go and Brake are on the right.' }, at: V(30, 17.5, 2.9),
        check: function (m) { return !!RP.G.player.vehicle; } },
      { text: 'Take the coast road east', sub: 'Through the first tunnel to the belvedere', at: V(466, 36, 33.8), checkpoint: true,
        enter: function (m) { ensureCar(); },
        // (their helicopter is waiting where the first tunnel ends)
        check: function (m, dt) {
          var x = RP.G.player.pos.x; if (!m.air && x > 298 && RP.G.player.vehicle) { m.air = true; m.alT = 0; RP.Alert.floor = 4; RP.Alert.set(4, null, true); RP.Heli.meet(); }
          pursuit(m, dt, x > 190 ? 2 : 1, m.air ? 4 : 2); return x > 440;
        } },
      { text: 'Keep going: over the viaduct', sub: 'Swerve when the helicopter fires down the road', at: V(880, 16, 32), checkpoint: true,
        enter: function (m) { ensureCar(); },
        check: function (m, dt) { pursuit(m, dt, 2, 4); return RP.G.player.pos.x > 870; } },
      { text: 'Through the second tunnel and down into the town', sub: 'Follow the street down to the piazzetta', at: V(1458, -56, 20), checkpoint: true,
        enter: function (m) { ensureCar(); },
        check: function (m, dt) { pursuit(m, dt, RP.Pursuit.you().s > 1500 ? 1 : 2, 4); return near(RP.G.player, { x: 1458, z: -56 }, 16); } },   // (one car comes down into the town after you)
      { text: 'Get down to the pier', sub: 'The stair lane by the piazzetta leads to the church and the beach. The launch is at the gangway.', at: V(1361.9, 40, 1), checkpoint: true, boat: true,
        enter: function (m) { RP.Alert.floor = 0; RP.Alert.set(Math.max(RP.Alert.level, 3)); RP.emit('sub', 'Radio: On foot from here. They have men by the church, and two more on the pier.', 4.5); },
        check: function (m) { var p = RP.G.player; return !!(p.vehicle && p.vehicle.ty.water); } },
      { text: 'Head out to sea', sub: 'South, away from the coast', at: V(1360, 210, 0),
        check: function (m) { return RP.G.player.pos.z > 190; } }
    ],
    rate: function (m) { var p = RP.G.player; return [['Defeated', p.kills], ['Time', RP.Run.time()]]; }
  });

  // ------------------------------------------------------------------ free roam
  RP.missions.register({
    id: 'free', num: 0, title: 'Free Roam', where: 'Amalfi · afternoon', free: true,
    blurb: 'The whole town and every weapon. Take down all of Halcyon\'s guards, any way you like; a marker leads to the nearest.',
    atmos: 'afternoon', start: { x: -4, z: 16, y: 2.6, yaw: Math.PI }, alert: true, armour: 100, traffic: true,
    loadout: { knife: 0, bat: 0, crowbar: 0, hammer: 0, club: 0, machete: 0, corsa: 90, bastion: 36, vespa: 192, tern: 180, gale: 150, breaker: 42, twinbore: 30, longreach: 30, mauler: 200, thumper: 8, hornet: 4, frag: 4, sticky: 3, smoke: 3, _start: 'corsa' },
    safe: ['marina', 'mainStreet', { x: -150, z: -22, y: 16.5 }, { x: -62, z: 26, y: 4.8 }, { x: 26, z: -78, y: 14.1 }, { x: 58, z: -46, y: 13 }, { x: 210, z: 26, y: 21.4 }, 'belvedere', 'coveBridge', 'busStop', 'piazzetta', 'bowlBeach'],
    setup: function (m) {
      guard('sentry', 8, -30, -2.4); guard('sentry', -12, -8, 2.6, { patrol: [V(-12, -8), V(6, -8), V(6, -34), V(-12, -34)] });
      guard('sentry', 28.5, 27.2, Math.PI); guard('enforcer', 18, 30, 2.8, { patrol: [V(18, 30), V(34, 30), V(35, 70), V(18, 30)] });
      guard('sentry', -134, 11, Math.PI / 2); guard('sentry', -134, 15.5, Math.PI / 2); guard('enforcer', -168, 50, 0, { patrol: [V(-180, 50), V(-155, 52)] }); guard('elite', -170, 30, Math.PI);
      guard('enforcer', 97.2, 25.1, -1.6); guard('sentry', 93.6, 24.1, -0.9);   // (on the verge: traffic would wait behind a man in the lane)
      m.high = guard('marksman', 138.4, 52.4, -2.2, { y: W.terrainH(140, 54) + 13 });   // on the Saracen tower's top (he used to hang in the air beside it)
      guard('sentry', -9, -84, 0, { patrol: [V(-9, -84), V(-12, -118), V(-9, -84)] });
      for (var i = 0; i < 8; i++) RP.AI.spawnCiv({ x: -13 + (i % 2) * 2.5, z: -32 + i * 3 }, { talk: i % 3 !== 0, wander: 4 });
      for (i = 0; i < 8; i++) RP.AI.spawnCiv({ x: -30 + i * 7, z: 18 + (i % 2) * 4 }, { wander: 10 });
      for (i = 0; i < 5; i++) RP.AI.spawnCiv({ x: -6 - i * 1.5, z: -60 - i * 12 }, { wander: 8 });
      pickup('armour', 12, 20, 2.6); pickup('mod:suppressor', -7, 19, 2.6); pickup('mod:scope', -3, 19.5, 2.6); pickup('mod:grip', 1, 19.5, 2.6); pickup('mod:extmag', 5, 19, 2.6); pickup('health', -16, -10, 5); pickup('ammo', 26, 27, 1.6); pickup('health', -150, -6, 16.5); pickup('armour', 28, -20, 13); pickup('ammo', -9, -100, 13);
    },
    // the bounty: every guard placed at the start; the marker follows the nearest one still standing
    steps: [{ text: 'Clear Halcyon out of Amalfi', sub: 'The marker leads to the nearest of them', at: null,
      enter: function (m) { m.bounty = RP.G.guards.filter(function (g) { return g.no != null; }); m.bLeft = -1; m.bT = 0; },
      check: function (m, dt) {
        m.bT -= dt; if (m.bT > 0) return false; m.bT = 0.4;
        var p = RP.G.player; if (!m.off) { m.home = m.home || p.pos.clone(); if (p.pos.distanceTo(m.home) > 6 || p.shots || RP.Alert.level) m.off = true; else p.graceT = RP.G.time + 1; }   // (until you set off nobody sees you from afar)
        // from the foot of the tower its own edge hides the marksman: say so, once, after a few seconds there
        var hi = m.high; if (hi && hi.alive && !m.highT0) { var hd = Math.hypot(hi.pos.x - p.pos.x, hi.pos.z - p.pos.z); if (hd < 26 && hi.pos.y - p.pos.y > 6 && (m.highT = (m.highT || 0) + 0.4) > 4) { m.highT0 = 1; RP.emit('sub', 'Radio: He is right on top of the tower. Step back a good way and you will have a shot at him.', 5, true); } }
        var left = 0, nearest = null, nd = 1e9;
        m.bounty.forEach(function (g) { if (!g.alive) return; left++; var d = g.pos.distanceTo(p.pos); if (d < nd) { nd = d; nearest = g; } });
        if (left !== m.bLeft) { m.bLeft = left; RP.HUD.objective('Clear Halcyon out of Amalfi', RP.t('{n} of {m} guards down', { n: m.bounty.length - left, m: m.bounty.length })); }
        RP.G.objPos = nearest ? (RP.G.objPos || new T.Vector3()).set(nearest.pos.x, nearest.pos.y + 2.1, nearest.pos.z) : null;
        return left === 0;
      } }],
    rate: function (m) { var p = RP.G.player; return [['Guards down', m.bounty ? m.bounty.length : p.kills], ['Accuracy', p.shots ? Math.round(p.hits / p.shots * 100) + '%' : '—'], ['Time', RP.Run.time()]]; }
  });
})();
