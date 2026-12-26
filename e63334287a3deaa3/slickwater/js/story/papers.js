/*
 * Nobody Home (BIBLE.md 7): four envelopes to bring round after the last mission, to people who are somewhere else. Each at a place no mission uses, each with a verb of its own and a turn:
 *   paper-bees    the High Line: carry a beehive down the old railway without upsetting it, until the queen has ideas · paper-taxi   the UN: be the voice of an interpreter who lost hers
 *   paper-bus     Columbus Circle to Madison Square Garden in a tour bus, with somebody on the top deck who knows better · paper-ferry   the 5:30 boat from Whitehall, with a man who stops for everybody
 * Lines: lines/papers.js; {?her} there is Mara. All four open together when the story is over; Nell writes about them once.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G;
  Object.assign(K.BODY, { bea: 'nyf10', ines: 'nyf12', vell: 'nym24', osk: 'nym13', dot: 'nyf05', amos: 'nym16' });
  var GATE = { x: 1666.8, z: 187.8 };                                            // the UN's visitors' gate, on First Avenue
  function at(p, f) { var c = K.curb(p); return { x: c.x + Math.sin(c.yaw) * f, y: c.y, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }
  function on(p, f, r) { return K.spot('', p, f, r == null ? 4.4 : r); }
  function aboard(who, v) { if (T.as[who] === v) return; if (K.now.men[who]) K.gone(K.now, who); T.as[who] = v; v.car = v; }
  function paper(o) {
    K.mission(Object.assign({ num: 0, kind: 'side', giver: 'nell', needs: ['the-quiet-room'], pay: 900 }, o));
  }
  function first(mm) { T.set('her', K.who() === 'mara'); }
  // the person at the start: walk up, a word
  function word(who, p, label, find, more) {
    return { id: 'word', text: find, at: function () { var m = K.now.men[who]; return m ? m.pos : on(p, 6); },
      enter: function (mm) { first(mm); K.face(K.person(mm, who, on(p, 6))); if (more) more(mm); K.say(mm, 'open');
        K.use(mm, 'word', function () { return mm.men[who] && mm.men[who].pos; }, label, 0, function () { K.face(mm.men[who]); K.say(mm, 'word', { do: DO, then: function () { mm.met = true; } }); }, function () { return !!mm.said.open && !G.player.vehicle; }); },
      check: function (mm) { return !!mm.met; } };
  }
  // the next of these scenes, after so many quiet seconds
  function chatter(mm, dt, list, first, then) { var i = 0; while (i < list.length && mm.said[list[i]]) i++; if (i < list.length) K.fill(mm, dt, i ? then : first, list[i]); }
  function over(mm) { mm.over = true; }
  var DO = { nice: function () { K.now.nice = (K.now.nice || 0) + 1; }, mic: function () { K.now.mic = true; } };

  // ------------------------------------------------------------------ 1: ten thousand tenants
  var Z0 = 2006, Z1 = 2229, STILL = 8, LINE = null;                            // the High Line's walk from 20th Street to the window over Tenth Avenue
  function line() {
    if (LINE) return LINE; var A = RP.Parks && RP.Parks.lineWalk ? RP.Parks.lineWalk().filter(function (q) { return q[1] > Z0 && q[1] < Z1; }) : [[-875.8, 2006, 8.95], [-875.5, 2052, 8.95], [-872, 2085, 8.95], [-871, 2145, 8.95], [-866, 2176, 8.95], [-857, 2193, 8.95], [-842, 2212, 8.95], [-829, 2228, 8.95]];
    return LINE = A;
  }
  function deck(i) { var A = line(); i = Math.max(0, Math.min(A.length - 2, i < 0 ? A.length - 2 : i)); var a = A[i], b = A[i + 1]; return { x: a[0], y: a[2] + 0.05, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  function share() { var A = line(), p = G.player.pos; return Math.max(0, Math.min(1, (p.z - A[0][1]) / (A[A.length - 1][1] - A[0][1]))); }
  function end1() { var A = line(), e = A[A.length - 1]; return { x: e[0], y: e[2] + 0.05, z: e[1] }; }
  function real() { return typeof THREE !== 'undefined' && THREE.Points && RP.R && RP.R.scene; }
  var N = 260;
  function swarm(mm) {
    if (mm.bees || !real()) return; var g = new THREE.BufferGeometry(), P = new Float32Array(N * 3), m; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x2a1c08, size: 0.032, sizeAttenuation: true })); m.frustumCulled = false; RP.R.scene.add(m); mm.bees = { m: m, P: P };
  }
  // the cloud round c, r wide: each bee on a way of its own
  function buzz(mm, c, r) { var b = mm.bees, i, t = mm.t; if (!b) return; for (i = 0; i < N; i++) { var a = t * (1.7 + i % 7 * 0.35) * (i % 2 ? 1 : -1) + i * 2.4, q = r * (0.35 + 0.65 * Math.abs(Math.sin(i * 12.9 + t * 0.6))); b.P[i * 3] = c.x + Math.sin(a) * q; b.P[i * 3 + 1] = c.y + Math.sin(a * 1.7 + i) * r * 0.55; b.P[i * 3 + 2] = c.z + Math.cos(a * 1.13) * q; } b.m.geometry.attributes.position.needsUpdate = true; }
  function hive(mm, yes) {                                                       // the box in your arms
    if (!real()) return; if (!yes) { if (mm.box) { RP.R.scene.remove(mm.box); mm.box = null; } return; }
    if (!mm.box) { var g = mm.box = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#e9e2cf', roughness: 0.8 }), d = new THREE.MeshStandardMaterial({ color: '#9a7a4a', roughness: 0.9 }); [[0, 0.44, 0.24, 0.36, w], [0.145, 0.48, 0.05, 0.4, d], [-0.135, 0.47, 0.03, 0.39, d]].forEach(function (q) { var m = new THREE.Mesh(new THREE.BoxGeometry(q[1], q[2], q[3]), q[4]); m.position.y = q[0]; m.castShadow = true; g.add(m); }); RP.R.scene.add(g); }
    var p = G.player, y = p.yaw || 0; mm.box.position.set(p.pos.x + Math.sin(y) * 0.42, p.pos.y + 1.12, p.pos.z + Math.cos(y) * 0.42); mm.box.rotation.y = y;
  }
  function tidy(mm) { if (mm.bees) { RP.R.scene.remove(mm.bees.m); mm.bees = null; } hive(mm, false); K.load(0); K.meter(null); }
  function up(i) { K.be(K.who(), deck(i)); if (RP.Cam) RP.Cam.yaw = deck(i).yaw; }
  paper({ id: 'paper-bees', people: ['nyf10'], title: 'Ten Thousand Tenants', at: 'highLine', blurb: 'An envelope came back from a roof on West 22nd Street. The owner is under the High Line, with a box that hums.',
    steps: [
      word('bea', 'highLine', 'Ask about the box', 'Find Bea under the High Line'),
      { id: 'carry', text: 'Carry the hive along the High Line', sub: 'Steady. If they get loud, stop until they are quiet.', at: end1, checkpoint: true,
        enter: function (mm) { K.unuse(mm, 'word'); mm.mad = 0; K.fade(function () { K.gone(mm, 'bea'); up(0); hive(mm, true); K.load(9); }); },
        check: function (mm, dt) {
          var v = K.speed(); hive(mm, true); mm.mad = Math.max(0, Math.min(1, mm.mad + (v > 1.8 ? (v - 1.5) * 0.045 : -0.14) * dt)); K.meter('The hum', mm.mad, mm.mad > 0.6); if (mm.mad > 0.7) K.bark('mad');
          if (!mm.said.walk1 || share() < 0.4) K.fill(mm, dt, mm.said.walk1 ? 9 : 4, mm.said.walk1 ? 'walk2' : 'walk1'); return share() > 0.55 && !T.busy(1);
        }, fail: function (mm) { return mm.mad >= 1 ? 'Ten thousand of them, and one of you' : null; } },
      { id: 'still', sights: false, text: 'Stand still', sub: 'Completely.', at: null, checkpoint: true,
        enter: function (mm) { if (mm.retry) up(Math.round(line().length * 0.53)); K.load(0); K.meter(null); swarm(mm); mm.calm = 0; mm.grace = 3; K.say(mm, 'out'); },
        check: function (mm, dt) {
          var p = G.player.pos, v = K.speed(); hive(mm, true); buzz(mm, { x: p.x, y: p.y + 1.5, z: p.z }, 0.75); mm.grace -= dt; if (mm.grace > 0) return false;
          if (v > 0.35) { if (mm.calm > 0.6 && !T.busy(1)) K.bark('moved'); mm.moves = (mm.moves || 0) + (mm.calm > 0.6 ? 1 : 0); mm.calm = 0; } else mm.calm += dt; K.meter('Being a tree', Math.min(1, mm.calm / STILL)); return mm.calm >= STILL && !!mm.said.out;
        } },
      { id: 'follow', sights: false, text: 'Follow the bees', at: function () { return K.now.fly || end1(); }, checkpoint: true,
        enter: function (mm) { if (mm.retry) up(Math.round(line().length * 0.53)); K.meter(null); swarm(mm); hive(mm, true); mm.f = mm.f || share(); mm.fly = null; K.say(mm, 'off'); },
        check: function (mm, dt) {
          var A = line(), p = G.player.pos, d; hive(mm, true); if (share() > mm.f - 0.14) mm.f = Math.min(1, mm.f + dt * 0.034); var q = mm.f * (A.length - 1), i = Math.min(A.length - 2, Math.floor(q)), k = q - i; mm.fly = { x: A[i][0] + (A[i + 1][0] - A[i][0]) * k, y: A[i][2] + 2 + Math.sin(mm.t * 1.3) * 0.4, z: A[i][1] + (A[i + 1][1] - A[i][1]) * k };
          buzz(mm, mm.fly, 1.1); d = Math.hypot(p.x - end1().x, p.z - end1().z); return mm.f >= 1 && d < 6 && !!mm.said.off && !T.busy(1);
        } },
      { id: 'end', sights: false, text: '', at: null, checkpoint: true,
        enter: function (mm) { if (mm.retry) up(-6); swarm(mm); hive(mm, false); K.lock(true); var c = G.player.pos, i = deck(Math.round(line().length * 0.94)); K.face(K.person(mm, 'bea', { x: i.x, y: i.y, z: i.z, yaw: i.yaw })); mm.seat = { x: end1().x + 1.2, y: end1().y + 0.9, z: end1().z + 1.2 }; K.shot({ x: i.x + Math.sin(i.yaw) * 2.6 + 0.7, y: i.y + 1.6, z: i.z + Math.cos(i.yaw) * 2.6 }, { x: i.x, y: i.y + 1.35, z: i.z }, 40, 0.04); K.say(mm, 'end', { then: function () { over(mm); } }); },
        check: function (mm) { buzz(mm, mm.seat, 0.55); if (!mm.over) return false; K.shot(null); K.lock(false); return true; } }
    ],
    medals: [{ id: 'tree', text: 'A tree: never moved', test: function (mm) { return !mm.moves; } }], clear: tidy });

  // ------------------------------------------------------------------ 2: two gentlemen, one taxi
  function cab(mm) { return K.car(mm, 'cab', 'taxi', at(GATE, 0), '#e8b420'); }
  function both(mm) { var v = cab(mm); ['vell', 'osk'].forEach(function (w) { T.as[w] = v; }); v.car = v; return v; }
  paper({ id: 'paper-taxi', people: ['nyf12', 'nym24', 'nym13'], title: 'Two Gentlemen, One Taxi', at: GATE, blurb: 'Two ambassadors have been sitting in one taxi outside the United Nations since Monday. Their interpreter has lost her voice.',
    steps: [
      word('ines', GATE, 'Lend her your voice', 'Find Ines at the UN gate', function (mm) { both(mm); }),
      { id: 'round', sights: false, text: 'Say it nicer', at: null, checkpoint: true,
        enter: function (mm) { K.unuse(mm, 'word'); both(mm); K.face(K.person(mm, 'ines', on(GATE, 6))); mm.nice = 0; K.say(mm, 'round', { do: DO, then: function () { mm.peace = true; } }); }, check: function (mm) { return !!mm.peace; } },
      { id: 'ride', text: 'Drive them both to Rockefeller Center', sub: 'Gently. They have been sitting there since Monday.', at: function () { var v = K.now.cars.cab; return K.in(v) ? K.curb('rockefeller') : v ? v.pos : null; }, checkpoint: true,
        enter: function (mm) { var v = both(mm); if (mm.retry) { K.put(v, at(GATE, 0)); K.sit(v); } mm.ease = 1; mm.jv = null; for (var i = 1; i < 6; i++) mm.said['ride' + i] = false; mm.begun = {}; },
        check: function (mm, dt) {
          var v = mm.cars.cab, l; if (!K.in(v)) return false; aboard('ines', v); l = K.jolt(mm, dt); if (l) { mm.ease = Math.max(0, mm.ease - l); K.bark('rough'); } K.meter('Peace', mm.ease, mm.ease < 0.4);
          chatter(mm, dt, ['ride1', 'ride4', 'ride2', 'ride5', 'ride3'], 5, 22); return K.near(K.curb('rockefeller'), 16) && K.speed() < 1.5 && !!mm.said.ride2 && !T.busy(1);
        }, fail: function (mm) { var v = mm.cars.cab; return v && v.dead ? 'Both governments have asked about the taxi' : mm.ease <= 0 ? 'They got out. On different sides' : null; } },
      { id: 'end', sights: false, text: '', at: null, enter: function (mm) { K.meter(null); ['vell', 'osk', 'ines'].forEach(function (w) { delete T.as[w]; }); K.lock(true); K.halt(mm.cars.cab); K.face(K.person(mm, 'ines', on('rockefeller', 1, 3.4))); K.look(mm.men.ines); K.say(mm, 'end', { then: function () { over(mm); } }); }, check: function (mm) { if (!mm.over) return false; K.shot(null); K.lock(false); return true; } }
    ],
    medals: [{ id: 'nice', text: 'Lost in translation: said it nicer both times', test: function (mm) { return mm.nice > 1; } }], clear: function () { ['vell', 'osk', 'ines'].forEach(function (w) { delete T.as[w]; }); } });

  // ------------------------------------------------------------------ 3: on your left
  function bus(mm) { var v = K.car(mm, 'bus', 'topdeck', at('columbusCircle', 0), '#c8402f'); if (v) { v.party = true; v.ride = 1; } return v; }     // (party: they stay in while you drive; ride: which busload, js/cars.js)
  function leg(id, p, text, sub, from, go, talks, need) {
    return { id: id, sights: false, text: text, sub: sub, at: function () { var v = K.now.cars.bus; return K.in(v) ? K.curb(p) : v ? v.pos : null; }, checkpoint: true,
      enter: function (mm) { K.unuse(mm, 'word'); var v = bus(mm); v.tough = 0.95; if (mm.retry) { K.put(v, K.curb(from)); K.sit(v); talks.forEach(function (s) { mm.said[s] = false; if (mm.begun) mm.begun[s] = false; }); } mm.cones = 1; mm.jv = null; K.patrol(false); },
      check: function (mm, dt) {
        var v = mm.cars.bus, l; if (!K.in(v)) return false; aboard('dot', v); l = K.jolt(mm, dt); if (l) { mm.cones = Math.max(0, mm.cones - l); mm.spilt = (mm.spilt || 0) + 1; if (!T.busy(1)) K.bark('rough'); } K.meter('Ice creams', mm.cones, mm.cones < 0.4);
        chatter(mm, dt, talks, 3, 17); return K.near(K.curb(p), 20) && K.speed() < 1.5 && !!mm.said[need] && !T.busy(1);
      }, fail: function (mm) { var v = mm.cars.bus; return v && v.dead ? 'Fourteen people are walking home, with leaflets' : mm.cones <= 0 ? 'All the ice cream is on the street, and so are the people' : null; } };
  }
  paper({ id: 'paper-bus', people: ['nyf05', 'nym15'], title: 'On Your Left', at: 'columbusCircle', blurb: 'Dot’s driver got his apartment back, and is asleep in it. She has a bus full of people with ice cream.',
    steps: [
      word('dot', 'columbusCircle', 'Give her the envelope', 'Find Dot at Columbus Circle', function (mm) { bus(mm); }),
      leg('tour', 'timesSquare', 'Drive the tour to Times Square', 'It is a house on wheels. No knocks, no hard braking.', 'columbusCircle', null, ['tour1', 'tour4', 'tour2'], 'tour2'),
      { id: 'stop', sights: false, text: '', at: null, checkpoint: true, enter: function (mm) { if (mm.retry) { K.put(bus(mm), K.curb('timesSquare')); K.sit(bus(mm)); } aboard('dot', bus(mm)); K.lock(true); mm.asked = false; K.say(mm, 'stop', { do: DO, then: function () { mm.asked = true; } }); }, check: function (mm) { if (!mm.asked) return false; K.lock(false); return true; } },
      leg('tour2', 'garden', 'On to Madison Square Garden', 'With a new guide.', 'timesSquare', null, ['tour5', 'tour6', 'tour3'], 'tour3'),
      { id: 'end', sights: false, text: '', at: null, enter: function (mm) { K.meter(null); delete T.as.dot; K.lock(true); K.halt(mm.cars.bus); K.face(K.person(mm, 'dot', on('garden', 2, 3.6))); K.meet(mm, 'stroud', on('garden', 3.1, 4.1), 3); K.look(mm.men.dot, 3); K.say(mm, 'end', { then: function () { over(mm); } }); }, check: function (mm) { if (!mm.over) return false; K.shot(null); K.lock(false); return true; } }
    ],
    medals: [{ id: 'cones', text: 'Fourteen cones: not one spilt', test: function (mm) { return !mm.spilt; } }], clear: function () { delete T.as.dot; K.patrol(true); } });

  // ------------------------------------------------------------------ 4: the five-thirty
  var BOAT = { x: 985, z: 6590 }, STOPS = [{ x: 760, z: 6120, who: 'nyf02' }, { x: 860, z: 6370, who: 'nym05' }], TIME = 150;
  function stopAt(i) { return K.curb(STOPS[i]); }
  function helped(mm) { return (mm.help || []).filter(Boolean).length; }
  paper({ id: 'paper-ferry', people: ['nym16', 'nyf02', 'nym05'], title: 'The Five-Thirty', at: 'woolworth', blurb: 'Amos has run for the same boat every evening for thirty-one years, and has never caught it. Tonight he has you.',
    steps: [
      word('amos', 'woolworth', 'Offer him a ride', 'Find Amos at the Woolworth Building', function (mm) { if (RP.Clock && RP.Clock.set) RP.Clock.set(17.3); if (!K.car0() && !mm.cars.ride) K.car(mm, 'ride', 'saloon', at('woolworth', -7), '#5b6470'); }),
      { id: 'ride', sights: false, text: 'Get Amos to the 5:30 boat', sub: 'If he asks you to stop, that is up to you.', at: function () { var r = K.now.cars.ride; return K.car0() || !r || r.dead ? K.curb(BOAT) : r.pos; }, checkpoint: true,
        enter: function (mm) {
          K.unuse(mm, 'word'); if (mm.retry || !K.car0() && !mm.cars.ride) { var v = K.car(mm, 'ride', 'saloon', at('woolworth', -7), '#5b6470'); K.put(v, at('woolworth', -7)); K.sit(v); if (RP.Clock && RP.Clock.set) RP.Clock.set(17.3); }
          mm.left = TIME; mm.help = [0, 0]; mm.state = [0, 0]; mm.low = [1e9, 1e9]; mm.begun = {}; mm.said = { open: true, word: true }; K.patrol(false);
          STOPS.forEach(function (s, i) { var c = stopAt(i); K.person(mm, 'needs' + i, { x: c.x - Math.cos(c.yaw) * 4, y: c.y, z: c.z + Math.sin(c.yaw) * 4, yaw: c.yaw + 1.5 }, s.who); });
        },
        check: function (mm, dt) {
          var v = K.car0(), i, d; if (!v) return false; aboard('amos', v); mm.left -= dt; K.meter('Until 5:30', Math.max(0, mm.left / TIME), mm.left < 35); chatter(mm, dt, ['ride1', 'ride2'], 4, 9);
          for (i = 0; i < 2; i++) {
            d = K.to(stopAt(i)); if (mm.state[i] === 0 && d < 120) { mm.state[i] = 1; K.once(mm, 'see' + (i + 1)); K.mark(mm, 'stop' + i, stopAt(i), 'Somebody Amos knows', 'dot'); }
            if (mm.state[i] === 1) { mm.low[i] = Math.min(mm.low[i], d); if (d < 16 && K.speed() < 1.2) { mm.state[i] = 2; mm.help[i] = 1; K.unmark(mm, 'stop' + i); T.hush(); K.lock(true); K.say(mm, 'help' + (i + 1), { then: function () { K.lock(false); } }); } else if (d > mm.low[i] + 45) { mm.state[i] = 3; K.unmark(mm, 'stop' + i); K.once(mm, 'pass' + (i + 1)); } }
          }
          if (mm.left < 50 && !T.busy()) K.once(mm, 'hurry'); return K.near(K.curb(BOAT), 20) && K.speed() < 1.5 && !T.busy(1);
        }, fail: function (mm) { var v = K.car0(); return v && v.dead ? 'Amos is walking. He says it is a nice evening' : mm.left < 0 && !helped(mm) ? 'The boat left. Amos says there is always a boat' : null; } },
      { id: 'end', sights: false, text: '', at: null, enter: function (mm) { K.meter(null); delete T.as.amos; T.set('both', helped(mm) > 0); K.lock(true); if (K.car0()) K.halt(K.car0()); K.face(K.person(mm, 'amos', on(BOAT, 3, 3.6))); (function (m) { if (!m) return; m.yaw = Math.PI; /* (looking downtown, with the ferry house behind him) */ if (RP.Parked && RP.Parked.clearAt) RP.Parked.clearAt(m.pos.x, m.pos.z, 9); K.shot({ x: m.pos.x - 1.1, y: m.pos.y + 1.6, z: m.pos.z - 3 }, { x: m.pos.x + 0.5, y: m.pos.y + 1.6, z: m.pos.z }, 46, 0.05); })(mm.men.amos); K.say(mm, 'end', { then: function () { over(mm); } }); }, check: function (mm) { if (!mm.over) return false; K.shot(null); K.lock(false); return true; } }
    ],
    medals: [{ id: 'door', text: 'Held the door: stopped for both', test: function (mm) { return helped(mm) > 1; } }], clear: function () { delete T.as.amos; K.patrol(true); } });

  // Nell writes about them once, when the story is over and it's quiet
  RP.on('mission', function (id, st) { if (id === 'the-quiet-room' && st === 'done' && RP.after) RP.after(150, function () { if (RP.Phone) RP.Phone.text('nell', 'Four of the envelopes came back. Nobody home. I know where they all are instead. They’re on your map, hon.'); }); });
})();
