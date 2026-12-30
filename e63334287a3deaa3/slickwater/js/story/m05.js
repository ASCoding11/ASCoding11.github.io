/*
 * 5. The Golden Gull (BIBLE.md), the first heist: photograph the place, plan in the van, one errand, then in by one of three ways and out by one.
 * Which way you chose, and what you photographed, stay in the save (part 'story', gull), so a retry from a checkpoint knows them.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, A = 'auction', VAN = '#e4e6e8';
  var PICS = [['lift', 'Service elevator', 0, 5], ['sky', 'Skylight', 6, 7], ['desk', "Guards' desk", -5, 5], ['list', 'Sale list', -9, 5], ['gull', 'Lot 47', 10, 6]];
  var ERRAND = { loud: { x: 1560, z: -1950 }, clever: { x: 1257, z: -1706 }, quiet: { x: 1420, z: -2300 } };
  var CLOCK = 90, SWAP = 48, QUICK = 28, WALK = 2.7, CREEP = 2.2, NERVE = 3, CLEAR = 900;       // s before Patrol; s for the swap, and if Hale smells it; m/s that looks like walking; that keeps the floor quiet; how much of Hale's nerve must go; m away
  var DAY = { loud: 13, clever: 15, quiet: 1 };
  function mem() { return RP.part('story', { flags: {} }).gull || (RP.part('story', { flags: {} }).gull = { plan: null, pics: {} }); }
  function sp(n, f, r) { return K.spot('auction.' + n, A, f, r); }
  // who has come to bid: [row from the front, chair from the left, who]. The chairs are the room's own (tools/rooms/rooms/auction.py)
  var BIDS = [[2, 2, 'nym18'], [0, 6, 'nyf15'], [1, 3, 'nyf07'], [0, 1, 'nym14'], [1, 7, 'nym16'], [2, 7, 'nyf14'], [0, 3, 'nyf13'], [1, 0, 'nym20'], [3, 1, 'nym10']], ROOMY = { low: 5, medium: 7, high: 9 };
  BIDS.forEach(function (b, i) { (K.more.auction || (K.more.auction = {}))['bid' + i] = [-5.7 + b[1] * 0.62, 0, 11.55 + b[0] * 1.25, Math.PI]; });
  K.more.auction.liftout = [5, 4.6, 8.4, Math.PI];   // out of the elevator, looking down the gallery
  function park() { return K.curb({ x: K.at(A).x - 70, z: K.at(A).z + 30 }); }
  function bay() { return K.curb({ x: K.at(A).x + 20, z: K.at(A).z + 45 }); }
  function van(mm, at) { var v = K.car(mm, 'van', 'bastionVan', at || park(), VAN); return v; }
  function hands(mm) { K.load(14); mm.have = true; }
  function crew(mm, n, o) { for (var i = 0; i < n; i++) K.guard(mm, 'g' + i, sp('guard' + i, -12 + i * 7, 5 + (i % 2) * 2), o); }
  function drop(mm) { for (var k in mm.men) K.gone(mm, k); }
  var DO = {
    bid: function (n) { K.now.price += +n; RP.emit('bid', K.now.price); }, nerve: function (n) { K.now.nerve += +n; }, eyes: function (n) { K.now.eyes += +n; }, bear: function () { K.now.bear = true; T.set('bear'); },
    plan: function (p) { K.now.plan = mem().plan = p; RP.writeSave(); }, plate: function (ok) { var mm = K.now; if (!+ok) mm.alarm = true; hands(mm); }
  };

  K.mission({
    id: 'golden-gull', num: 5, title: 'The Golden Gull', kind: 'heist', who: 'mara', giver: 'odell', at: A, needs: ['slow-tail'], pay: 9000,
    people: ['hale', 'marlow', 'nell', 'nyf07', 'nyf13', 'nyf14', 'nyf15', 'nym10', 'nym14', 'nym16', 'nym17', 'nym18', 'nym20', 'odell', 'sentry'],
    blurb: 'Lot 47: a brass seagull Odell lost at cards in 1998. Walter hid something in it first. Hale is selling it to himself.',
    wear: function (mm, step) { return mm.plan === 'clever' && (step === 'errand' ? mm.ready : !/scout|plan/.test(step)) ? { jonah: { outfit: 'suit', velvet: !!T.flag('velvet') } } : null; },
    setup: function (mm) { var m = mem(); mm.plan = m.plan; mm.price = 0; mm.nerve = 5; mm.eyes = 0; mm.creaks = 0; mm.clock = CLOCK; mm.pics = {}; K.be('mara'); },
    steps: [
      { id: 'scout', text: 'Photograph three things at the viewing', sub: 'What you photograph is what you can use.', at: function () { return sp('door', 0, 4.5); },
        enter: function (mm) {
          var m = mem(); mm.plan = m.plan = null; m.pics = {}; van(mm); K.say(mm, 'open'); K.person(mm, 'hale', sp('hale', 12, 6), 'hale');
          PICS.forEach(function (p) { var at = sp(p[0], p[2], p[3]); K.mark(mm, p[0], at, p[1], 'eye'); K.use(mm, p[0], at, 'Photograph', 0.5, function () { mm.pics[p[0]] = m.pics[p[0]] = 1; mm.n = (mm.n || 0) + 1; T.set(p[0]); K.unmark(mm, p[0]); RP.emit('photo', p[0]); if (p[0] === 'gull') K.face(mm.men.hale); K.say(mm, 'pic' + p[0], { then: function () { if (mm.n >= 3) K.once(mm, 'enough'); } }); }); });
          K.use(mm, 'van', function () { return mm.cars.van.pos; }, 'Get in and make a plan', 0, function () { mm.go = true; }, function () { return mm.n >= 3 && !(T.busy(1) && K.near(A, 30)); });
        },
        check: function (mm) { return mm.go; } },

      { id: 'plan', text: 'Choose how', at: null, checkpoint: true,
        enter: function (mm) {
          var m = mem(); mm.plan = null; var any = m.pics.lift || m.pics.sky || m.pics.list; ['lift', 'sky', 'list'].forEach(function (k) { if (m.pics[k] || !any) T.set(k); }); K.meter(null); PICS.forEach(function (p) { K.unuse(mm, p[0]); K.unmark(mm, p[0]); });
          K.gone(mm, 'hale'); K.sit(van(mm)); T.as.jonah = mm.cars.van; mm.cars.van.car = mm.cars.van; T.hush(); K.lock(true); K.say(mm, 'plan', { do: DO, then: function () { mm.set = true; } });
        },
        check: function (mm) { if (mm.set && !mm.plan) { mm.set = false; K.say(mm, 'choose', { do: DO, then: function () { mm.set = true; } }); } if (!mm.set) return false; K.lock(false); return true; } },

      { id: 'errand', text: 'Get what you need', sub: function (mm) { return { loud: 'A steel bar on the front of the van', clever: 'A suit nobody will question', quiet: 'A long rope' }[mm.plan || mem().plan || 'loud']; }, at: function () { var p = K.now.plan || 'loud', c = K.curb(ERRAND[p]); return { x: c.x, z: c.z, r: 9 }; }, checkpoint: true,
        enter: function (mm) {
          if (!mm.plan) mm.plan = mem().plan || 'loud'; var p = mm.plan; K.be(p === 'quiet' ? 'mara' : 'jonah'); K.sit(van(mm)); T.as[p === 'quiet' ? 'jonah' : 'mara'] = mm.cars.van;
          var s = K.spot('shop.' + p, ERRAND[p], 3, 4.5), name = { loud: 'weld', clever: 'suit', quiet: 'rope' }[p]; if (p === 'loud') K.person(mm, 'someone', K.spot('shop.weld', ERRAND[p], 4, 5.5)); if (p === 'clever') K.person(mm, 'seller', K.spot('shop.tailor', ERRAND[p], 4, 5.5));
          K.use(mm, 'errand', s, { loud: 'Have the bar welded on', clever: 'Try on a suit', quiet: 'Borrow the rope' }[p], p === 'quiet' ? 1.6 : 0, function () { K.say(mm, name, { do: DO, then: function () { mm.ready = true; if (p === 'loud') { mm.cars.van.bar = true; RP.emit('bar', mm.cars.van); } if (p === 'clever') RP.emit('dress', T.flag('velvet') ? 'velvet' : 'suit'); } }); });
        },
        check: function (mm) { return mm.ready; } },

      // ---------------------------------------------------------------- loud
      { id: 'ram', plan: 'loud', text: 'Drive in by the loading bay', sub: 'The shutter is thin. Do not brake.', at: function () { var b = bay(); return { x: b.x, z: b.z, r: 8 }; }, checkpoint: true,
        enter: function (mm) { K.be('jonah'); drop(mm); T.as.mara = van(mm); if (mm.retry) K.put(mm.cars.van, K.curb(ERRAND.loud)); K.sit(mm.cars.van); K.say(mm, 'ram'); },
        check: function (mm, dt) { if (mm.said.ram && K.speed() > 3) K.fill(mm, dt, 11, mm.said.ram1 ? 'ram2' : 'ram1'); if (!K.near(bay(), 9)) return false; RP.emit('broke', { kind: 'shutter', pos: bay(), by: mm.cars.van }); return true; },
        fail: function (mm) { return mm.cars.van.dead ? 'The van is done for' : null; } },
      { id: 'grab', plan: 'loud', text: 'Get the gull from the second floor', sub: 'Ninety seconds before City Patrol.', at: function () { return K.now.have ? sp('lift', 0, 5) : sp('case', 14, 6); }, checkpoint: true,
        enter: function (mm) {
          mm.clock = CLOCK; mm.have = mm.down = false; van(mm); if (mm.retry) K.put(mm.cars.van, bay()); K.halt(mm.cars.van); K.be('jonah', sp('bay', 1, 4.5)); crew(mm, 4); K.say(mm, 'inside');
          K.use(mm, 'case', sp('case', 14, 6), 'Take the gull', 1.2, function () { hands(mm); RP.emit('broke', { kind: 'glass', pos: sp('case', 14, 6), by: RP.G.player }); K.say(mm, 'gotloud'); });
          K.use(mm, 'lift', sp('lift', 0, 5), 'Take the elevator down', 0, function () { mm.down = true; }, function () { return mm.have; });
        },
        check: function (mm, dt) { tick(mm, dt); return mm.down; } },
      { id: 'stuck', plan: 'loud', text: 'Get the elevator moving', at: function () { return sp('lever', 1, 5); }, checkpoint: true,
        enter: function (mm) {
          if (mm.retry) { mm.clock = 35; van(mm); K.put(mm.cars.van, bay()); K.be('jonah', sp('lift', 0, 5)); } hands(mm); K.say(mm, 'stuck');
          K.use(mm, 'lever', sp('lever', 1, 5), 'Pull the red lever', 0.8, function () { RP.emit('drop', 'auction.lift'); K.say(mm, 'unstuck', { prio: 3, then: function () { mm.free = true; } }); }, function () { return mm.said.stuck; });
        },
        check: function (mm, dt) { tick(mm, dt); if (!mm.free) return false; K.be('jonah', sp('bay', 1, 4.5)); return true; } },

      // ---------------------------------------------------------------- clever
      { id: 'bid', plan: 'clever', text: 'Win the gull. Do not pay for it', sub: 'Hale wants it, and does not want to be seen wanting it.', at: null, checkpoint: true,
        enter: function (mm) {
          drop(mm); mm.price = 0; mm.nerve = 5; mm.eyes = 0; mm.bear = false; T.set('bear', false); K.be('jonah', sp('seat', 6, 6)); K.lock(true); if (RP.Clock) RP.Clock.set(DAY.clever); K.person(mm, 'hale', sp('hale', 9, 7), 'hale'); K.person(mm, 'auctioneer', sp('stage', 12, 6)); BIDS.slice(0, ROOMY[RP.settings.quality] || 7).forEach(function (b, i) { K.sitting(mm, 'bid' + i, sp('bid' + i, 5 + b[0] * 1.2, 6 + b[1] * 0.6), b[2]); }); var me = RP.G.player.actor; if (me && me.act) me.act('sit', { fade: 0 });
          var L = ['sale', 'bid1', 'bid2', 'nose', 'bid3'], i = 0; (function next() { if (K.now !== mm) return; var n = L[i++]; if (n === 'nose' && !mm.bear) n = L[i++]; if (n) return K.say(mm, n, { do: DO, then: next }); mm.win = mm.nerve <= 5 - NERVE && mm.eyes < 3; K.say(mm, mm.win ? 'won' : 'rumbled', { then: function () { mm.sold = true; } }); })();
        },
        check: function (mm) { K.meter(mm.sold ? null : "Hale's patience", mm.nerve / 5, mm.eyes > 1); if (!mm.sold) return false; K.lock(false); return true; } },
      { id: 'swap', plan: 'clever', text: 'Swap the gull in the elevator', at: function () { return sp('lift', 0, 5); }, checkpoint: true,
        enter: function (mm) {
          drop(mm); if (mm.retry) mm.win = true; mm.left = mm.win ? SWAP : QUICK; mm.most = mm.left; mm.alarm = false; mm.have = false; K.be('mara', sp('hall', -10, 5)); K.tip('Mara, by the service elevator');
          K.use(mm, 'swap', sp('lift', 0, 5), 'Swap the birds', 2.4, function () { hands(mm); K.say(mm, 'swap', { then: function () { mm.swapped = true; } }); });
        },
        check: function (mm, dt) { if (!mm.have) { mm.left -= dt; K.meter('Paperwork', Math.max(0, mm.left / mm.most), mm.left < 12); if (mm.left < 0) mm.alarm = true; } else K.meter(null); return mm.swapped; } },
      { id: 'walk', plan: 'clever', text: 'Walk out with it', sub: 'Walk.', at: function () { return K.now && K.now.cars.van ? { x: K.now.cars.van.pos.x, z: K.now.cars.van.pos.z, r: 5 } : park(); }, checkpoint: true,
        enter: function (mm) { drop(mm); if (K.tries()) mm.alarm = mm.told = false; van(mm); K.put(mm.cars.van, park()); K.be('mara', sp('liftout', 0, 5)); hands(mm); K.vest(); crew(mm, Math.max(1, 3 - K.tries()), { calm: true, passive: !mm.alarm }); K.say(mm, mm.alarm ? 'noticed' : K.tries() === 1 ? 'walktip' : 'walk'); },
        check: function (mm) {
          if (!mm.alarm && K.speed() > WALK && !K.car0()) for (var k in mm.men) if (Math.hypot(mm.men[k].pos.x - RP.G.player.pos.x, mm.men[k].pos.z - RP.G.player.pos.z) < 9) { mm.alarm = true; K.say(mm, 'noticed'); break; }
          if (mm.alarm && !mm.told) { mm.told = true; for (var j in mm.men) { mm.men[j].passive = false; if (RP.AI.alertGuard) RP.AI.alertGuard(mm.men[j], RP.G.player.pos, false); } } return K.off(mm.cars.van) < 5;
        } },

      // ---------------------------------------------------------------- quiet
      { id: 'roof', plan: 'quiet', text: 'Open the skylight', at: function () { return sp('skylight', 6, 7); }, checkpoint: true,
        enter: function (mm) {
          drop(mm); if (RP.Clock) RP.Clock.set(DAY.quiet); mm.creaks = 0; mm.alarm = false; K.be('mara', sp('roof', -6, 7)); K.put(van(mm), park()); K.face(K.person(mm, 'marlow', sp('parapet', -3, 7))); K.say(mm, 'roof');
          K.use(mm, 'latch', sp('skylight', 6, 7), 'Work the latch', 3, function () { mm.latch = true; RP.emit('door', 'auction.skylight', true); });
        },
        check: function (mm) { return mm.latch && mm.said.roof; } },
      { id: 'floor', plan: 'quiet', text: 'Take the gull without waking the floor', sub: 'Slow feet are quiet feet.', at: function () { return sp('case', 14, 6); }, checkpoint: true,
        enter: function (mm) {
          drop(mm); mm.have = false; mm.noise = 0; van(mm); K.be('mara', sp('landing', 5, 6)); crew(mm, 2, { torch: true }); K.say(mm, 'floor');
          K.use(mm, 'case', sp('case', 14, 6), 'Look under the gull', 0.6, function () { T.hush(); K.lock(true); K.say(mm, 'plate', { do: DO, then: function () { K.lock(false); } }); });
        },
        check: function (mm, dt) {
          mm.noise = Math.max(0, Math.min(1, (mm.noise || 0) + (K.speed() > CREEP ? 0.55 : -0.3) * dt)); K.meter('Floor', mm.noise, mm.noise > 0.6);
          if (mm.noise >= 1) { mm.noise = 0.3; mm.creaks++; K.bark('creak'); for (var k in mm.men) if (RP.AI.alertGuard) RP.AI.alertGuard(mm.men[k], RP.G.player.pos, true); if (mm.creaks >= 4) mm.alarm = true; }
          if (mm.have) K.meter(null); return mm.have && !T.busy(2);
        } },
      { id: 'up', plan: 'quiet', text: 'Back up the rope', at: function () { return sp('rope', 5, 6); }, checkpoint: true,
        enter: function (mm) { van(mm); if (mm.retry) K.be('mara', sp('case', 14, 6)); hands(mm); K.say(mm, mm.alarm ? 'alarm' : 'up'); K.use(mm, 'rope', sp('rope', 5, 6), 'Climb', 2.5, function () { mm.out = true; }); },
        check: function (mm) { return mm.out; } },

      // ---------------------------------------------------------------- out, whichever way
      { id: 'away', text: 'Get the gull away from here', at: null, checkpoint: true,
        enter: function (mm) {
          if (!mm.plan) mm.plan = mem().plan || 'loud'; drop(mm); K.load(0); K.meter(null); var v = van(mm); if (mm.retry) K.put(v, park()); K.be('jonah'); K.sit(v); T.as.mara = v; v.car = v; T.hush(); K.say(mm, 'away'); mm.gone = 0; mm.t0 = mm.t;
          if (mm.plan === 'loud') K.wanted({ level: 2, car: { kind: 'van', color: VAN } }); else if (mm.alarm) K.wanted({ level: 1, car: { kind: 'van', color: VAN } });
        },
        check: function (mm, dt) {
          if (mm.plan === 'clever' && !mm.alarm && !mm.late && mm.t > mm.t0 + 22) { mm.late = true; K.wanted({ level: 1, car: { kind: 'van', color: VAN } }); }          // (somebody has read the price on its foot)
          if (mm.said.away && mm.t > mm.t0 + 24) K.once(mm, 'chat5'); mm.gone = K.heat() === 0 && K.to(A) > CLEAR ? mm.gone + dt : 0; if (mm.gone > 1.5 && !T.busy(1)) K.once(mm, 'seen'); return !!mm.said.seen;
        },
        fail: function (mm) { return mm.cars.van.dead && !K.car0() ? 'The gull went down with the van' : null; } },

      { id: 'tram', text: 'Meet Odell at the tramway', sub: 'Second Avenue. Leave the van.', at: function () { return K.curb('roosevelt'); }, checkpoint: true,
        enter: function (mm) { var v = K.car0() || van(mm); if (mm.retry) { K.put(v, park()); K.be('jonah'); K.sit(v); } T.as.mara = v; v.car = v; K.say(mm, 'totram'); },
        check: function (mm, dt) { if (mm.said.totram) K.fill(mm, dt, mm.said.chat6 ? 22 : 7, mm.said.chat6 ? 'chat7' : 'chat6'); return K.near(K.curb('roosevelt'), 16) && K.speed() < 2 && !T.busy(1) && K.calm(); } },

      // over the river, 220 feet up, in the one place nobody can follow them to (js/story/tram.js)
      { id: 'end', sights: false, text: '',
        enter: function (mm) {
          if (mm.bear) T.set('bear'); K.tram.on(1640); K.fade(function () { if (K.now !== mm) return; if (RP.Clock) RP.Clock.set(19.4); var v = K.car0(); if (v) { K.halt(v); RP.Vehicles.exit(RP.G.player); } delete T.as.mara; K.be('jonah', K.tram.at('me')); ['mara', 'odell', 'nell'].forEach(function (n) { K.person(mm, n, K.tram.at(n)); }); mm.up = true; K.lock(true); K.tram.shot([-15, 6, -13], [2, 1, 0], 44); });
          K.say(mm, 'end', { do: {
            inside: function () { K.tram.shot([-2.7, 1.8, -1.25], [1.7, 1.25, -0.05], 50); }, odell: function () { K.tram.shot([-0.3, 1.62, 1.1], [1.35, 1.42, 0.5], 40); },
            mara: function () { K.tram.shot([1.0, 1.65, 0.65], [-0.6, 1.35, -0.85], 42); }, away: function () { K.tram.shot([24, 1, -15], [-3, 2, 0], 42); }
          }, then: function () { K.shot(null); K.lock(false); mm.told = true; T.save('key219'); if (mm.bear) T.save('bearhome'); K.fade(function () { if (K.now !== mm) return; K.tram.off(); ['mara', 'odell', 'nell'].forEach(function (n) { K.gone(mm, n); }); K.be('jonah', K.spot('', 'roosevelt', 2, 4.4)); mm.over = true; }); } });
        },
        check: function (mm) { return mm.over; } }
    ],
    reward: function (mm) { return mm.plan === 'loud' ? 6000 : mm.plan === 'quiet' && !mm.creaks && !mm.alarm ? 11000 : 9000; },
    medals: [
      { id: 'ninety', text: 'Ninety seconds: loud, and gone before City Patrol', test: function (mm) { return mm.plan === 'loud' && mm.clock > 0; } },
      { id: 'sold', text: 'Sold to nobody: clever, and Hale gives up', test: function (mm) { return mm.plan === 'clever' && !!mm.win && !mm.alarm; } },
      { id: 'tony', text: 'Is that you, Tony: quiet, and nobody asks', test: function (mm) { return mm.plan === 'quiet' && !mm.creaks && !mm.alarm; } }
    ]
  });
  function tick(mm, dt) { var was = mm.clock; mm.clock -= dt; K.meter('Patrol', Math.max(0, mm.clock / CLOCK), mm.clock < 25); if (was > 0 && mm.clock <= 0) K.wanted({ level: 1 }); }
})();
