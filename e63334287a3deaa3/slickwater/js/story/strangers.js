/*
 * Five strangers, each only possible where they stand: they aren't on the map until you come by, and nobody sends you (RP.Strangers).
 *   stranger-pages   the Flatiron, whose wind is famous: a novel to catch, a page at a time, between the gusts
 *   stranger-corner  the Village, where West 4th crosses West 12th: a man who believes in numbers, on foot
 *   stranger-space   West 78th Street: a parking space, a sweeper coming, and Alma
 *   stranger-crown   Times Square: two Statues of Liberty and one crown
 *   stranger-kneel   Bow Bridge: one picture, when he kneels. Not when he ties his shoe
 * Each is a small K.mission with needs: ['stranger'], which nothing ever fulfils, so js/missions.js never offers it by itself: this file does, when you're
 * near. Lines: lines/strangers.js ({?her} is Mara). Next one: a stranger({...}) and its scenes.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, LIST = [], near = null, tick = 0, NEAR = 85, FAR = 130;
  function done(id) { return !!RP.Run && !!RP.Run.done && RP.Run.done(id); }
  function hit(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function on(p, f, r) { return K.spot('', p, f, r == null ? 4.4 : r); }
  function ground(x, z) { var W = RP.W; return W && W.ground ? W.ground(x, z, (W.terrainH ? W.terrainH(x, z) : 0) + 1.4).y : 0; }

  // o: id, title, who, after (a mission that must be behind you), spot() where they stand, call ('Talk to …'), pay, blurb, steps, medals, clear
  function stranger(o) {
    LIST.push(o); var first = o.steps[0].enter;
    o.steps[0].enter = function (mm) { T.set('her', K.who() === 'mara'); if (near && near.o === o) { mm.men[o.who] = near.e; T.as[o.who] = near.e; near.e = null; away(); } K.person(mm, o.who, o.spot()); K.face(mm.men[o.who]); if (first) first(mm); };
    K.mission({ id: o.id, num: 0, title: o.title, kind: 'side', giver: o.who, at: function () { return o.spot(); }, needs: ['stranger'], people: o.people, pay: o.pay, blurb: o.blurb, steps: o.steps, medals: o.medals || [], setup: o.setup, clear: o.clear });
  }
  function away() { if (!near) return; RP.Use.del('stranger'); RP.Marks.del('stranger'); if (near.e) { var mm = { men: { x: near.e } }; K.gone(mm, 'x'); } near = null; }
  RP.Strangers = { list: LIST, slot: function (mm) { return slot(mm.at); }, get near() { return near && near.o.id; } };
  RP.sys.add('strangers', { order: 84,
    clear: function () { away(); tick = 0; },
    step: function (dt) {
      if ((tick -= dt) > 0) return; tick = 0.5; var p = G.player; if (!p || G.over || G.loading) return;
      if (G.mission || RP.Run && RP.Run.cur) { if (near && near.e) away(); return; }
      if (near) { if (hit(near.at, p.pos) > FAR) away(); return; }
      if (RP.Alert && RP.Alert.level > 0) return;
      for (var i = 0; i < LIST.length; i++) {
        var o = LIST[i], at; if (done(o.id) || o.after && !done(o.after)) continue; at = o.spot(); if (hit(at, p.pos) > NEAR) continue;
        if (RP.Run.cast) RP.Run.cast(o.id); near = { o: o, at: at, e: RP.AI.spawnCiv({ x: at.x, y: at.y, z: at.z, yaw: at.yaw || 0 }, { kind: 'guest', body: K.BODY[o.who], wander: 0 }) }; if (near.e && near.e.scare) near.e.scare = function () {};
        RP.Marks.add({ id: 'stranger', x: at.x, z: at.z, icon: 'side', name: o.title });
        (function (o) { RP.Use.add({ id: 'stranger', at: { x: at.x, z: at.z }, r: 3, rank: 1, label: o.call, when: function (p) { return !RP.Run.cur && !p.vehicle; }, fn: function () { RP.Run.start(o.id); } }); })(o); return;
      }
    } });

  // ------------------------------------------------------------------ 1: three hundred pages, less a few
  var PLAZA = { x: 605, z: 1725 }, PAGES = 8, GUST = 6.5, FLY = 1.1, paper = null;
  function open(x, z) { return !(RP.City && RP.City.kind && RP.City.kind(x, z) === 0) && !(RP.W && RP.W.navOk && !RP.W.navOk(x, z)) && !(RP.City && RP.City.height && RP.City.height(x, z) > 1); }
  // somewhere dry and flat to lie down, 4 to 9 m from (x, z) and not too far from the corner
  function lie(x, z, turn) { for (var i = 0; i < 24; i++) { var a = turn + i * 2.4, r = 4 + (i * 1.7) % 5, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (Math.hypot(X - PLAZA.x, Z - PLAZA.z) < 16 && open(X, Z)) return { x: X, z: Z, y: ground(X, Z) }; } return { x: x, z: z, y: ground(x, z) }; }
  function sheet() {
    if (typeof THREE === 'undefined' || !THREE.PlaneGeometry || !RP.R || !RP.R.scene) return null; if (!paper) paper = [new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshLambertMaterial({ color: 0xf4f1e6, side: THREE.DoubleSide })];
    var m = new THREE.Mesh(paper[0], paper[1]); m.castShadow = true; RP.R.scene.add(m); return m;
  }
  function flutter(mm, dt) {
    mm.gust -= dt; if (mm.gust < 0) { mm.gust = GUST; mm.gusts++; RP.emit('wind', 1); mm.pages.forEach(function (g, i) { if (g.got) return; g.from = { x: g.x, y: g.y, z: g.z }; g.to = lie(g.x, g.z, mm.gusts * 1.9 + i * 0.8); g.f = 0; }); }
    mm.pages.forEach(function (g, i) {
      if (g.got) return; if (g.to) { g.f = Math.min(1, g.f + dt / FLY); var f = g.f * g.f * (3 - 2 * g.f); g.x = g.from.x + (g.to.x - g.from.x) * f; g.z = g.from.z + (g.to.z - g.from.z) * f; g.y = g.from.y + (g.to.y - g.from.y) * f + Math.sin(f * Math.PI) * 1.5; if (g.f === 1) g.to = null; }
      if (g.m) { g.m.position.set(g.x, g.y + 0.04, g.z); if (g.to) g.m.rotation.set(-1.57 + Math.sin(g.f * 11 + i) * 0.9, g.f * 5 + i, Math.cos(g.f * 9) * 0.6); else g.m.rotation.set(-1.57 + (mm.gust < 0.7 ? Math.sin(mm.t * 40 + i) * 0.12 : 0.03), 0, i * 1.3); }
    });
  }
  stranger({ id: 'stranger-pages', title: 'Three Hundred Pages', who: 'bernard', people: ['nym12'], after: 'lunch-rush', pay: 150, call: 'Ask him what he lost', spot: function () { return { x: PLAZA.x, y: ground(PLAZA.x, PLAZA.z), z: PLAZA.z, yaw: 0 }; },
    blurb: 'The corner under the Flatiron has been famous for its wind for over a hundred years. A man has just opened a folder there.',
    steps: [
      { id: 'catch', text: 'Catch the pages', sub: 'They lie down between gusts.', at: null,
        enter: function (mm) {
          mm.n = 0; mm.gust = 3; mm.gusts = 0; mm.pages = []; for (var i = 0; i < PAGES; i++) { var q = lie(PLAZA.x + Math.sin(i * 0.785) * 9, PLAZA.z + Math.cos(i * 0.785) * 9, i); mm.pages.push({ x: q.x, y: q.y, z: q.z, m: sheet() }); }
          K.say(mm, 'open'); mm.pages.forEach(function (g, i) {
            K.mark(mm, 'page' + i, function () { return g; }, 'A page', 'dot');
            K.use(mm, 'page' + i, function () { return g; }, 'Pick up the page', 0, function () { g.got = true; if (g.m) { RP.R.scene.remove(g.m); g.m = null; } K.unmark(mm, 'page' + i); mm.n++; K.meter('Pages', mm.n / PAGES); mm.read = (mm.read || []).concat('p' + mm.n); }, function () { return !G.player.vehicle && !g.to; });
          });
        },
        check: function (mm, dt) { flutter(mm, dt); if (mm.said.open && mm.read && mm.read.length && !T.busy(1)) K.say(mm, mm.read.shift()); return mm.n >= PAGES && !mm.read.length && !T.busy(1); } },
      { id: 'end', text: 'Bring them to Bernard', at: function () { var m = K.now.men.bernard; return m ? m.pos : PLAZA; },
        enter: function (mm) { K.meter(null); }, check: function (mm) { if (!mm.told && K.to(mm.men.bernard ? mm.men.bernard.pos : PLAZA) < 3.2) { mm.told = true; K.face(mm.men.bernard); K.say(mm, 'end', { then: function () { mm.over = true; } }); } return !!mm.over; } }
    ],
    medals: [{ id: 'calm', text: 'Between gusts: all eight in a minute', test: function (mm) { return mm.t < 95; } }],
    clear: function (mm) { (mm && mm.pages || []).forEach(function (g) { if (g.m && RP.R.scene.remove) RP.R.scene.remove(g.m); }); } });

  // ------------------------------------------------------------------ 2: West Fourth and West Twelfth
  var TENTH = { x: -12.7, z: 3008.7 }, TWELFTH = { x: -256.1, z: 2725.7 };
  function side(p, a, r) { return { x: p.x + Math.sin(a) * r, y: ground(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r), z: p.z + Math.cos(a) * r, yaw: a }; }
  // the corner itself, on the sidewalk: the first dry place round the crossing
  function corner(p) { if (!p.at) { for (var r = 8; r < 16 && !p.at; r += 1.5) for (var i = 0; i < 8; i++) { var q = side(p, 0.6 + i * 0.785, r); if (open(q.x, q.z)) { p.at = q; break; } } } return p.at || side(p, 0.6, 9); }
  stranger({ id: 'stranger-corner', title: 'Fourth and Twelfth', who: 'milton', people: ['nym03'], after: 'borrowed-time', pay: 120, call: 'Ask him if he is lost', spot: function () { return corner(TENTH); },
    blurb: 'North of here the streets are numbers and behave like it. In the Village, West 4th crosses West 10th, West 11th and West 12th, and nobody has ever apologized.',
    steps: [
      { id: 'walk', text: 'Walk him to West 4th and West 12th', sub: 'Stay close. He has lost faith in the city.', at: function () { return K.now.said.open ? corner(TWELFTH) : null; },
        enter: function (mm) { mm.lag = 0; K.say(mm, 'open'); },
        check: function (mm, dt) {
          var m = mm.men.milton; if (!mm.said.open || !m) return false; K.along(mm, 'milton', dt, 2.2); var d = K.to(m.pos); mm.lag = d > 22 ? mm.lag + dt : 0; if (d > 11) K.bark('lag');
          K.fill(mm, dt, mm.said.walk1 ? 11 : 4, mm.said.walk2 ? 'walk3' : mm.said.walk1 ? 'walk2' : 'walk1'); return K.near(corner(TWELFTH), 5) && d < 7 && !G.player.vehicle && !T.busy(1);
        },
        fail: function (mm) { return mm.lag > 9 ? 'Milton asked somebody else. They told him about Waverly Place' : null; } },
      { id: 'end', text: '', film: ['milton'], at: null, enter: function (mm) { K.face(mm.men.milton); K.say(mm, 'end', { then: function () { mm.over = true; } }); }, check: function (mm) { return !!mm.over; } }
    ] });

  // ------------------------------------------------------------------ 3: good until Tuesday
  var BLOCK = { x: -690, z: -2662 }, GAP = 2.8, SWEEP = 90, RED = '#8c3b32';
  function slot(f) { var c = K.curb(BLOCK); return { x: c.x + Math.sin(c.yaw) * f, y: c.y, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }
  function lane(f, r) { var c = slot(f); return { x: c.x + Math.cos(c.yaw) * r, y: c.y, z: c.z - Math.sin(c.yaw) * r, yaw: c.yaw }; }
  function long(v) { return v.ty && v.ty.len || 4.4; }
  function cars(mm) {
    var a = K.car(mm, 'back', 'saloon', slot(0), '#4a5058'), L = long(a), h = K.car(mm, 'hers', 'hatch', lane(-L - 5, 2.6), RED); mm.at = L / 2 + GAP / 2 + long(h) / 2; K.put(a, slot(0)); K.halt(a); K.put(h, lane(-L - 5, 2.6)); K.halt(h);
    var b = K.car(mm, 'front', 'city', slot(L + GAP + long(h)), '#7b7f73'); K.put(b, slot(L / 2 + GAP + long(h) + long(b) / 2)); K.halt(b);
  }
  stranger({ id: 'stranger-space', title: 'Good Until Tuesday', who: 'alma', people: ['nyf10'], after: 'wedding-cake', pay: 200, call: 'Say hello', spot: function () { return on(slot(-11), 0, 4); },
    blurb: 'On West 78th Street a parking space is worth more than the car. Alma has one in sight, a car in the wrong place, and ninety seconds.',
    steps: [
      { id: 'word', text: 'Get in Alma’s car', at: function () { var v = K.now.cars.hers; return !K.now.at ? null : K.now.said.open && v ? v.pos : slot(K.now.at); },
        enter: function (mm) {
          cars(mm); K.say(mm, 'open');
        },
        check: function (mm) { return !!mm.said.open && K.in(mm.cars.hers); } },
      { id: 'park', text: 'Park it before the sweeper comes', sub: 'Between the two, close to the curb, and straight.', at: function () { var s = slot(K.now.at); return { x: s.x, z: s.z, r: 3 }; }, checkpoint: true,
        enter: function (mm) {
          if (!mm.cars.hers) cars(mm); var v = mm.cars.hers; K.gone(mm, 'alma'); if (mm.retry) { K.put(v, lane(-long(mm.cars.back) - 5, 2.6)); K.sit(v); } T.as.alma = v; v.car = v; mm.left = SWEEP; mm.ok = 0; mm.taps = 0; K.say(mm, 'in');
        },
        check: function (mm, dt) {
          var v = mm.cars.hers, s = slot(mm.at), dx = v.pos.x - s.x, dz = v.pos.z - s.z, a = Math.sin(s.yaw), c = Math.cos(s.yaw), f = dx * a + dz * c, r = Math.abs(dx * c - dz * a), w = Math.abs(Math.sin(v.yaw - s.yaw)), l = K.jolt(mm, dt);
          mm.left -= dt; K.meter('Until the sweeper', Math.max(0, mm.left / SWEEP), mm.left < 25); if (mm.left < 25) K.once(mm, 'late'); if (l) { mm.taps++; K.bark('tap'); } if (mm.left < SWEEP - 26) K.once(mm, 'talk1');
          var still = K.speed() < 0.3, inside = Math.abs(f) < GAP / 2 + 0.35 && r < 0.7; if (still && inside && w > 0.17 && !T.busy()) K.bark('crooked'); mm.ok = still && inside && w < 0.17 && K.in(v) ? mm.ok + dt : 0; return mm.ok > 0.8;
        },
        fail: function (mm) { return mm.left < 0 ? 'The sweeper has been. So has somebody from New Jersey' : mm.cars.hers && mm.cars.hers.dead ? 'Alma still has the space. She no longer has the car' : null; } },
      { id: 'end', text: '', film: ['alma'], at: null, enter: function (mm) { K.meter(null); K.halt(mm.cars.hers); K.lock(true); T.hush(); delete T.as.alma; K.face(K.person(mm, 'alma', on(slot(mm.at + 1), 0, 2.6))); K.say(mm, 'end', { then: function () { mm.over = true; } }); }, check: function (mm) { if (!mm.over) return false; K.lock(false); return true; } }
    ],
    medals: [{ id: 'clean', text: 'Not even a hello: touched nobody', test: function (mm) { return !mm.taps; } }],
    clear: function () { delete T.as.alma; } });

  // ------------------------------------------------------------------ 4: one crown
  var STEPS = { x: 7, z: -112 }, RUN = { x: 60, z: 640 }, PACE = 4.9, HEAD = 26;
  stranger({ id: 'stranger-crown', title: 'Lady Liberty', who: 'lou', people: ['nym01', 'nym25'], after: 'lunch-rush', pay: 150, call: 'Ask what is going on', spot: function () { return on(STEPS, 0, 4.6); },
    blurb: 'There are two Statues of Liberty in Times Square, and one crown between them.',
    steps: [
      { id: 'run', text: 'Catch the other Statue of Liberty', at: function () { var m = K.now.men.stan; return m ? m.pos : null; },
        enter: function (mm) { mm.way = K.way(STEPS, RUN); mm.s = HEAD; mm.hop = 0; mm.lost = 0; mm.puff = 0; K.say(mm, 'open'); K.person(mm, 'stan', mm.way(mm.s)); },
        check: function (mm, dt) {
          var m = mm.men.stan; if (!m) return false; var d = K.to(m.pos), g = mm.way(mm.s); mm.puff += dt; var tired = mm.puff % 13 > 9.5;   // he has to stop for breath: that's when you gain on him
          if (hit(m.pos, g) < 3) mm.s += 6; K.go(mm, m, g, tired ? 2.2 : PACE, dt); mm.lost = d > 90 ? mm.lost + dt : 0; if (d > 55) K.bark('far'); if (mm.said.open) K.fill(mm, dt, mm.said.run1 ? 8 : 3, mm.said.run1 ? 'run2' : 'run1');
          return d < 2.1 && !G.player.vehicle && !!mm.said.open;
        },
        fail: function (mm) { return mm.lost > 10 ? 'Liberty got away' : null; } },
      { id: 'caught', text: '', film: ['stan', 'lou'], at: null, enter: function (mm) { T.hush(); K.lock(true); K.face(mm.men.stan); mm.men.stan.path = null; mm.men.stan.wait = 60; T.set('split', false); K.say(mm, 'caught', { do: { lou: function () { T.set('split', false); }, split: function () { T.set('split', true); mm.split = true; } }, then: function () { mm.has = true; } }); },
        check: function (mm) { if (!mm.has) return false; K.lock(false); return true; } },
      { id: 'end', text: '', film: ['stan', 'lou'], at: null,                                        // (Lou has run after you the whole way)
        enter: function (mm) { K.lock(true); var p = G.player.pos, m = mm.men.stan, a = m ? Math.atan2(p.x - m.pos.x, p.z - m.pos.z) : 0; K.fade(function () { if (K.now !== mm) return; K.gone(mm, 'lou'); var q = { x: p.x + Math.sin(a) * 2.4, z: p.z + Math.cos(a) * 2.4 }; q.y = ground(q.x, q.z); K.face(K.person(mm, 'lou', q)); K.face(G.player, q); K.say(mm, 'end', { then: function () { mm.over = true; } }); }); },
        check: function (mm) { if (!mm.over) return false; K.lock(false); return true; } }
    ],
    medals: [{ id: 'split', text: 'Give me your tired: nobody lost a job', test: function (mm) { return !!mm.split; } }] });

  // ------------------------------------------------------------------ 5: four seconds
  var BOW = { x: 60, z: -2311 }, SHOTS = 3;
  function deck(f, r) { var d = RP.PLACES.bowBridge.door, a = Math.atan2(BOW.x - d[0], BOW.z - d[1]), x = d[0] + Math.sin(a) * f + Math.cos(a) * r, z = d[1] + Math.cos(a) * f - Math.sin(a) * r, W = RP.W; return { x: x, y: W && W.ground ? W.ground(x, z, 6).y : 0, z: z, yaw: a }; }
  // down on one knee: the crouch of js/chars.js, for somebody who only ever stands and walks
  function knees(mm, e) { var a = e && e.actor, d = a && a.drive; if (d) a.drive = function (s) { s.stealth = mm.down ? 1 : 0; return d.call(this, s); }; }
  stranger({ id: 'stranger-kneel', title: 'Four Seconds', who: 'theo', people: ['nym07', 'nyf17'], after: 'slow-tail', pay: 150, call: 'Ask if he is all right', spot: function () { return deck(-6, 3.4); },
    blurb: 'Theo would like one picture on Bow Bridge. His knee is good for four seconds.',
    steps: [
      { id: 'wait', text: 'Take one picture when he kneels', sub: 'Not when he ties his shoe.', at: function () { return K.now.said.open ? deck(-5, 4.6) : null; },
        enter: function (mm) { mm.left = SHOTS; mm.good = mm.real = mm.down = false; T.set('good', false); K.say(mm, 'open'); },
        check: function (mm, dt) {
          if (!mm.said.open || G.player.vehicle) return false; var me = K.near(deck(-5, 4.6), 3.6);
          if (!mm.off && me) {
            mm.off = true; var t = mm.men.theo, a = deck(7, -0.9), b = deck(7, 0.9); K.fade(function () { if (K.now !== mm) return; K.gone(mm, 'theo'); t = K.person(mm, 'theo', a); var r = K.person(mm, 'ruth', b); K.face(t, r.pos); K.face(r, t.pos); knees(mm, t); mm.pair = true; });
          }
          if (mm.pair && !mm.begun2) {
            mm.begun2 = true; var snap = function () { K.use(mm, 'snap', function () { return G.player.pos; }, 'Take the picture', 0, function () {
              mm.left--; RP.emit('photo', 'theo'); if (mm.real) { mm.good = true; T.set('good'); } else if (!mm.past) K.tip(mm.down ? 'A very good picture of a shoe' : 'A very good picture of a tree'); if (mm.left > 0 && !mm.good) snap(); }); };
            snap(); K.say(mm, 'bridge', { do: { kneel: function () { mm.down = true; }, up: function () { mm.down = false; }, real: function () { mm.down = mm.real = true; }, past: function () { mm.real = false; mm.past = true; } }, then: function () { mm.down = false; mm.ended = true; } });
          }
          if (mm.pair && !mm.ended && K.near(deck(4, 0), 5)) K.bark('seen'); return !!mm.ended;
        } },
      { id: 'end', text: 'Show them', at: function () { var m = K.now.men.theo; return m ? m.pos : BOW; }, enter: function (mm) { K.unuse(mm, 'snap'); }, check: function (mm) { var m = mm.men.theo; if (!mm.told && m && K.to(m.pos) < 3.4) { mm.told = true; K.face(m); K.face(mm.men.ruth); K.say(mm, 'end', { then: function () { mm.over = true; } }); } return !!mm.over; } }
    ],
    medals: [{ id: 'first', text: 'One picture: got it with the first', test: function (mm) { return mm.good && mm.left === SHOTS - 1; } }] });
})();
