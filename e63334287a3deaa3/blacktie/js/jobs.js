/*
 * Jobs (RP.Jobs): short pieces of work on the Amalfi map to play again for a better medal. Each is registered like a
 * mission (missions.js) with `job: true` and also has: kind (the line over its name), score(m) (seconds, to a tenth, or
 * a count when `more` is set), medals [gold, silver, bronze], lost (the results heading when it ends badly) and clear()
 * (takes its own scenery away) and ride ('car' or 'boat': what it can't be finished without; see watch). The best is kept in the save beside the missions': done[id] = { done, best }.
 */
(function () {
  'use strict';
  var T = THREE, W = RP.W, $ = function (id) { return document.getElementById(id); };
  var V = function (x, z, y) { return { x: x, z: z, y: y }; };
  var NAMES = ['Gold', 'Silver', 'Bronze'], own = [];
  function time(s) { s = Math.round(s * 10) / 10; var m = Math.floor(s / 60), r = (s - m * 60).toFixed(1); return m + ':' + (r < 10 ? '0' : '') + r; }
  function medal(d, v) { for (var i = 0; i < 3; i++) if (d.more ? v >= d.medals[i] : v <= d.medals[i]) return NAMES[i]; return ''; }
  function show(d, v) { return d.more ? RP.t(v === 1 ? '{n} wave' : '{n} waves', { n: v }) : time(v); }
  function target(d, i) { return d.more ? show(d, d.medals[i]) : time(d.medals[i]).slice(0, -2); }   // (whole seconds)
  // the medal still to be had: the best one the clock (or the count) has not passed
  function goal(d, v) {
    if (d.more) { for (var i = 2; i >= 0; i--) if (v < d.medals[i]) return RP.t('{medal} at {n}', { medal: RP.t(NAMES[i]), n: d.medals[i] }); return RP.t('Gold'); }
    for (i = 0; i < 3; i++) if (v <= d.medals[i]) return RP.t(NAMES[i]) + ' ' + target(d, i); return RP.t('Finish the job');
  }
  function line(d, rec) {
    var has = rec.best > 0 && rec.best < 1e9, md = has && medal(d, rec.best);
    var nx = has && md ? NAMES.indexOf(md) - 1 : 2;
    return (has ? '<span class="mdone">' + RP.t('Best {v}', { v: show(d, rec.best) }) + (md ? ' · ' + RP.t(md) : '') + '</span>' : '') +
      (md === 'Gold' ? '' : '<span class="mgoal">' + RP.t('Next medal: {v}', { v: RP.t(NAMES[nx]) + ' ' + target(d, nx) }) + '</span>');
  }
  RP.Jobs = { line: line, medal: medal, time: time };
  var clk = '';
  function clock(big, small) { var e = $('clock'), s = big + '|' + small; e.hidden = false; if (s === clk) return; clk = s; e.firstChild.nodeValue = big; e.lastChild.textContent = small; }
  function tick(m) { if (m.t0 == null) return; var t = RP.G.time - m.t0; clock(time(t), goal(m.def, t)); }
  function rate(m) {
    var d = m.def, v = d.score(m), md = medal(d, v), b = (RP.save.done[d.id] || {}).best;
    return [[d.more ? 'Waves held' : 'Time', d.more ? v : time(v)], ['Medal', md || '—'], ['Best', b > 0 ? show(d, b) : '—']];
  }
  function score(m) { return Math.max(0.1, Math.round((RP.G.time - m.t0) * 10) / 10); }
  function clear() { own.forEach(function (o) { RP.R.scene.remove(o); }); own = []; }
  function add(o) { RP.R.scene.add(o); own.push(o); return o; }
  function job(d) {
    if (d.ride) d.steps.forEach(function (s) { var was = s.check; s.check = function (m, dt) { var done = was(m, dt); if (!done) watch(m, dt); return done; }; });
    d.job = true; d.clear = clear; d.rate = d.rate || rate; d.score = d.score || score; d.reinforce = d.reinforce || false;
    RP.missions.register(d);
  }

  // What a job is done in (`ride`: 'car' or 'boat') must stay usable: once it is wrecked, under water or left behind, the
  // job can't be finished, so it ends there with the reason and Try again, instead of running on with a dead engine.
  var LEFT = 15;                                        // seconds on foot, once the clock runs, before the ride counts as left
  function pier() { return RP.Vehicles.list.filter(function (v) { return v.ty.water; }); }
  function watch(m, dt) {
    var P = RP.G.player, boat = m.def.ride === 'boat', v; if (!P.alive || RP.G.over) return;
    var inside = !!P.vehicle && !!P.vehicle.ty.water === boat; if (inside) m.mine = P.vehicle;
    v = m.mine; if (!v && boat) { var all = pier(); v = all.filter(function (b) { return !b.dead; })[0] || all[0]; }
    m.goneT = v && v.dead ? (m.goneT || 0) + dt : 0;      // (a moment to see what happened)
    if (m.goneT > 0.9) return RP.Run.fail(boat ? 'The launch is wrecked.' : v.flooded ? 'The car went into the water.' : 'The car is wrecked.');
    if (m.t0 == null || m.def.id === 'job-cases') return;
    var st = m.def.steps[m.step], foot = inside ? 0 : (m.foot || 0) + dt, n = Math.ceil(LEFT - foot); m.foot = foot;
    if (foot > LEFT) return RP.Run.fail(boat ? 'You left the launch behind.' : 'You left the car behind.');
    if (foot > 1.5 && n !== m.footN) { m.footN = n; RP.HUD.objective(st.text, RP.t(boat ? 'Get back in the launch: {n} s' : 'Get back in the car: {n} s', { n: n })); }
    if (!foot && m.footN) { m.footN = 0; RP.HUD.objective(st.text, st.sub); }
    if (foot > 1.5 && v) RP.G.objPos = (RP.G.objPos || new T.Vector3()).set(v.pos.x, v.pos.y + 1.4, v.pos.z);
  }

  // ------------------------------------------------------------------ gates: two posts across the way, the next one gold
  var MAT = null, GEO = null;
  function kit() {
    if (MAT) return; var L = function (c, e) { return new T.MeshLambertMaterial({ color: RP.col(c), emissive: e ? RP.col(e) : 0 }); };
    MAT = { next: L('#f5b52a', '#9a6408'), later: L('#e9e2cf'), dark: L('#1c2a3f'), hide: L('#6b3f22'), brass: L('#d8b25a') };
    GEO = { post: new T.CylinderGeometry(0.09, 0.12, 3.4, 8), flag: new T.BoxGeometry(1.5, 0.85, 0.06), base: new T.CylinderGeometry(0.34, 0.42, 0.34, 10), buoy: new T.CylinderGeometry(0.34, 0.85, 1.7, 10), ball: new T.SphereGeometry(0.36, 10, 8),
      box: new T.BoxGeometry(0.62, 0.44, 0.17), handle: new T.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), clasp: new T.BoxGeometry(0.06, 0.08, 0.2) };
  }
  function mesh(g, m, x, y, z, p) { var o = new T.Mesh(GEO[g], MAT[m]); o.position.set(x, y, z); o.castShadow = true; if (p) p.add(o); return o; }
  function gate(x, z, y, yaw, half, water) {
    kit(); var g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.userData.paint = [];
    [-half, half].forEach(function (s) {
      if (water) { g.userData.paint.push(mesh('buoy', 'later', s, 0.55, 0, g)); mesh('ball', 'dark', s, 1.6, 0, g); }
      else { mesh('base', 'dark', s, 0.17, 0, g); mesh('post', 'dark', s, 1.8, 0, g); g.userData.paint.push(mesh('flag', 'later', s - Math.sign(s) * 0.8, 2.95, 0, g)); }
    });
    return add(g);
  }
  function light(m) { m.gates.forEach(function (g, i) { g.o.visible = i >= m.gi && i < m.gi + 3; g.o.userData.paint.forEach(function (p) { p.material = i === m.gi ? MAT.next : MAT.later; }); }); }
  // one step for the whole run: through every gate in order
  function gates(m, dt, count) {
    var p = RP.G.player, g = m.gates[m.gi]; tick(m);
    if (Math.hypot(g.x - p.pos.x, g.z - p.pos.z) < g.r && Math.abs(g.y - p.pos.y) < 5) {
      m.gi++; if (m.gi >= m.gates.length) return true;
      RP.Audio.ui('ok'); light(m); g = m.gates[m.gi]; RP.HUD.objective(m.def.steps[m.step].text, RP.t(count, { n: m.gi, m: m.gates.length }));
    }
    RP.G.objPos = (RP.G.objPos || new T.Vector3()).set(g.x, g.y + 1.6, g.z);
    return false;
  }
  function begin(m) { m.t0 = RP.G.time; m.gi = 0; light(m); RP.Audio.ui('objective'); }
  // the road at x: where it is, how high and which way it runs (or the i-th point of the driving line)
  function road(x) {
    var L = RP.map.driveLine;
    for (var i = 1; i < L.length; i++) if (L[i - 1][0] <= x && L[i][0] > x) { var a = L[i - 1], b = L[i], k = (x - a[0]) / (b[0] - a[0]); return { x: x, z: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  }
  function roadGate(m, r) { m.gates.push({ x: r.x, z: r.z, y: r.y, r: 6.5, o: gate(r.x, r.z, r.y, r.yaw, 4, false) }); }
  // the car on the road, and the player a step from its door
  function car(m, x) {
    var r = road(x); r.x -= Math.cos(r.yaw) * 1.7; r.z += Math.sin(r.yaw) * 1.7;   // (in the right-hand lane)
    m.mine = RP.Vehicles.spawn('spider', r.x, r.z, r.yaw, '#1c2a3f', r.y); var p = RP.G.player, X = r.x + Math.cos(r.yaw) * 2.2 - Math.sin(r.yaw) * 0.6, Z = r.z - Math.sin(r.yaw) * 2.2 - Math.cos(r.yaw) * 0.6;
    p.pos.set(X, W.ground(X, Z, r.y + 1).y, Z); p.yaw = r.yaw; RP.Cam.reset(p);
  }
  var DRIVE = { keys: 'E by the door. W and S drive, A and D steer, Space is the handbrake. The clock starts when you get in.', pad: 'Y by the door. The left stick drives and steers, A is the handbrake. The clock starts when you get in.', touch: 'Tap Drive by the door. The left thumb steers; Go and Brake are on the right. The clock starts when you get in.' };

  job({
    id: 'job-sprint', kind: 'Road run', title: 'Harbour Sprint', where: 'Amalfi to the viaduct', ride: 'car', atmos: 'afternoon',
    blurb: 'An empty road, a Brezza Spider and nobody chasing you. Climb from the waterfront, through the first tunnel and past the belvedere, and stop the clock at the viaduct.',
    start: { x: 46, z: 21, y: 3.6, yaw: Math.PI / 2 }, alert: false, loadout: { corsa: 30, _start: 'corsa' }, medals: [34, 41, 55],
    setup: function (m) { m.gates = []; car(m, 50); [100, 170, 240, 310, 380, 450, 520, 590, 660, 730, 800, 862].forEach(function (x) { roadGate(m, road(x)); }); m.gi = 0; light(m); },
    steps: [
      { text: 'Get in the Spider', sub: DRIVE, at: V(50, 19.3, 4), check: function () { return !!RP.G.player.vehicle; } },
      { text: 'Drive through every gate', sub: 'The gold flags are next', enter: begin, check: function (m, dt) { return gates(m, dt, '{n} of {m} gates'); } }
    ]
  });

  job({
    id: 'job-high', kind: 'Road run', title: 'The High Road', where: 'Viaduct to the far piazzetta', ride: 'car', atmos: 'golden', traffic: true,
    blurb: 'Over the viaduct, through the second tunnel and down the hairpins into the next town, in the evening traffic.',
    start: { x: 880, z: 18, y: 32, yaw: Math.PI / 2 }, alert: false, loadout: { corsa: 30, _start: 'corsa' }, medals: [56, 68, 90],
    setup: function (m) {
      m.gates = []; car(m, 884); [950, 1020, 1090, 1160, 1230, 1310].forEach(function (x) { roadGate(m, road(x)); });
      // the street down into the town turns back on itself: every so many points of the line instead of by x
      var L = RP.map.driveLine, i0 = 0, d = 0; while (i0 < L.length && L[i0][0] <= 1376) i0++;
      for (var i = i0 + 1; i < L.length; i++) { d += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (d > 62 && i < L.length - 4 || i === L.length - 1) { d = 0; roadGate(m, { x: L[i][0], z: L[i][1], y: L[i][2], yaw: Math.atan2(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) }); } }
      m.gi = 0; light(m);
    },
    steps: [
      { text: 'Get in the Spider', sub: DRIVE, at: V(884, 16, 33), check: function () { return !!RP.G.player.vehicle; } },
      { text: 'Drive through every gate', sub: 'The gold flags are next', enter: begin, check: function (m, dt) { return gates(m, dt, '{n} of {m} gates'); } }
    ]
  });

  job({
    id: 'job-launch', kind: 'Boat run', title: 'Launch Circuit', where: 'Amalfi harbour and bay', ride: 'boat', atmos: 'afternoon', water: true,
    blurb: 'Take the launch from the pier, out round the buoys in the bay and back past the harbour mouth. The hull slides: turn early.',
    start: { x: 33.2, z: 43, y: 2.2, yaw: 0 }, alert: false, loadout: { corsa: 30, _start: 'corsa' }, medals: [60, 70, 95],
    setup: function (m) {
      m.gates = /* round the end of the breakwater and back to it (the first course led through its stones) */ [[-24, 110], [12, 138], [112, 132], [156, 158], [118, 204], [40, 180], [-36, 194], [-80, 148], [-30, 104]].map(function (g, i, A) {
        var a = A[i - 1] || [30, 60], b = A[i + 1] || g, yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return { x: g[0], z: g[1], y: W.water, r: 9, o: gate(g[0], g[1], W.water, yaw, 8, true) }; });
      m.gi = 0; light(m);
    },
    steps: [
      { text: 'Take the launch at the pier', sub: { keys: 'E beside it. The clock starts when you are aboard.', pad: 'Y beside it. The clock starts when you are aboard.', touch: 'Tap Drive beside it. The clock starts when you are aboard.' }, at: V(30.6, 52, 1.5), check: function () { var v = RP.G.player.vehicle; return !!(v && v.ty.water); } },
      { text: 'Steer between the buoys', sub: 'The gold pair is next', enter: begin, check: function (m, dt) { return gates(m, dt, '{n} of {m} pairs'); } }
    ]
  });

  // ------------------------------------------------------------------ hold the square: waves until you fall
  var IN = [[-9, -58], [-6, -52], [4, -54], [-2, -50], [8, -14], [-15, -16], [-10, -36], [6, -29]], KIT = [['ammo', -16, -10, 5], ['health', 9, -40, 5], ['armour', 12, -6, 5]];
  function wave(m) {
    var n = m.wave = m.held + 1, p = RP.G.player, far = IN.filter(function (s) { return Math.hypot(s[0] - p.pos.x, s[1] - p.pos.z) > 14; }), off = Math.floor(Math.random() * far.length);
    var mix = n < 3 ? ['sentry', 'sentry', 'enforcer'] : n < 5 ? ['enforcer', 'sentry', 'shotgunner'] : n < 8 ? ['enforcer', 'elite', 'shotgunner'] : ['elite', 'gunner', 'shotgunner', 'elite'];
    m.men = [];
    for (var i = 0; i < Math.min(8, 2 + n); i++) {
      var s = far[(off + i) % far.length], k = Math.floor(i / far.length) * 1.6;
      var g = RP.AI.spawnGuard(mix[i % mix.length], { x: s[0] + k, z: s[1] + k, yaw: 0 }); RP.AI.alertGuard(g, p.pos, false); g.react = 0.7 + Math.random() * 0.9; if (RP.Warm) RP.Warm(g); m.men.push(g);
    }
    RP.Alert.set(Math.min(4, 1 + Math.ceil(n / 2))); RP.HUD.objective('Hold the square', RP.t('Wave {n}: {m} of them', { n: n, m: m.men.length }));
  }
  job({
    id: 'job-hold', kind: 'Stand', title: 'Hold the Square', where: 'Piazza Duomo, Amalfi', atmos: 'golden', more: true, lost: 'Overrun',
    blurb: 'Halcyon wants the piazza back and will keep sending men until it has it. See how many waves you can hold. Armour, health and ammunition come between waves.',
    start: { x: -1, z: -24, y: 5, yaw: Math.PI }, alert: true, armour: 100, medals: [9, 6, 3],
    loadout: { corsa: 60, tern: 150, breaker: 30, frag: 3, smoke: 1, _start: 'tern' },
    setup: function (m) { m.held = 0; m.kit = []; m.men = null; m.rest = 6; },
    score: function (m) { return m.held; },
    steps: [{ text: 'Hold the square', sub: 'Find cover. They are on their way.', check: function (m, dt) {
      if (m.men && m.men.every(function (g) { return !g.alive; })) {
        m.men = null; m.held++; m.rest = 7; RP.Run.record(m.def, m.held); RP.Audio.ui('objective'); RP.HUD.objective('Hold the square', RP.t('Wave {n} held. Pick up what you need.', { n: m.held }));
        KIT.forEach(function (k, i) { if (i !== m.held % 3 && !(m.kit[i] && RP.Items.list.indexOf(m.kit[i]) >= 0)) m.kit[i] = RP.Run.pickup(k[0], k[1], k[2], k[3]); });
      }
      if (!m.men && (m.rest -= dt) <= 0) wave(m);
      clock(RP.t(m.held === 1 ? '{n} wave held' : '{n} waves held', { n: m.held }), m.men ? RP.t('{n} left · {goal}', { n: m.men.filter(function (g) { return g.alive; }).length, goal: goal(m.def, m.held) }) : RP.t('Next wave in {n}', { n: Math.ceil(m.rest) }));
      var p = RP.G.player, best = null, bd = 1e9; (m.men || []).forEach(function (g) { var d = g.alive ? g.pos.distanceTo(p.pos) : 1e9; if (d < bd) { bd = d; best = g; } });
      RP.G.objPos = best ? (RP.G.objPos || new T.Vector3()).set(best.pos.x, best.pos.y + 2.1, best.pos.z) : null;
      return false;
    } }]
  });

  // ------------------------------------------------------------------ three cases, in any order, and away by sea
  job({
    id: 'job-cases', kind: 'Recovery', title: 'Three Cases', where: 'Pier, upper street and villa road', ride: 'boat', atmos: 'afternoon', armour: 50, reinforce: true,
    blurb: 'Halcyon has split the money between three cases: one on the pier, one up the main street and one below the villa. Get all three in any order, quietly or not, then leave on the launch.',
    start: { x: -4, z: 16, y: 2.6, yaw: Math.PI }, alert: true, loadout: { corsa: 90, vespa: 192, breaker: 30, frag: 2, smoke: 3, _start: 'corsa' }, medals: [200, 260, 360],
    setup: function (m) {
      kit(); m.cases = [[34, 62, 2.2], [-9, -100, 13], [-150, -6, 16.5]].map(function (c) {
        var g = new T.Group(), y = W.ground(c[0], c[1], c[2] + 1).y; g.position.set(c[0], y + 0.24, c[1]); mesh('box', 'hide', 0, 0, 0, g); mesh('handle', 'dark', 0, 0.22, 0, g); mesh('clasp', 'brass', -0.17, 0.12, 0, g); mesh('clasp', 'brass', 0.17, 0.12, 0, g); add(g); return { x: c[0], y: y, z: c[1], o: g }; });
      [['sentry', 34, 42], ['enforcer', 34, 56], ['sentry', -9, -84], ['enforcer', -12, -106], ['sentry', -134, 11], ['enforcer', -146, -4]].forEach(function (g) { RP.AI.spawnGuard(g[0], { x: g[1], z: g[2], yaw: g[1] < -20 ? Math.PI / 2 : 0 }, {}); });
      RP.Run.pickup('mod:suppressor', -7, 19, 2.6); RP.Run.pickup('armour', 12, 20, 2.6); RP.Run.pickup('health', -16, -10, 5); RP.Run.pickup('ammo', 26, 27, 1.6);
      for (var i = 0; i < 6; i++) RP.AI.spawnCiv({ x: -13 + (i % 2) * 2.5, z: -32 + i * 4 }, { talk: i % 3 !== 0, wander: 4 });
    },
    steps: [
      { text: 'Find the three cases', sub: 'In any order. The marker leads to the nearest.', enter: function (m) { m.t0 = RP.G.time; m.got = 0; }, check: function (m) {
        var p = RP.G.player, best = null, bd = 1e9; tick(m);
        m.cases.forEach(function (c) { if (c.got) return; var d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z); if (d < 1.7 && Math.abs(c.y - p.pos.y) < 2 && p.alive && !p.vehicle) { c.got = true; c.o.visible = false; m.got++; RP.Audio.ui('ok'); RP.HUD.objective('Find the three cases', RP.t('{n} of 3', { n: m.got })); return; } if (d < bd) { bd = d; best = c; } });
        RP.G.objPos = best ? (RP.G.objPos || new T.Vector3()).set(best.x, best.y + 1, best.z) : null; return m.got === 3; } },
      { text: 'Leave on the launch', sub: 'It is at the pier', at: V(30.6, 52, 1.5), check: function (m) { tick(m); var v = RP.G.player.vehicle; return !!(v && v.ty.water); } }
    ]
  });
})();
