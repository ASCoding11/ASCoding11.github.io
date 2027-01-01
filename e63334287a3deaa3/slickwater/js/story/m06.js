/*
 * 6. Shopping List (BIBLE.md): Walter's list for the job he never did. A taxi with Gus in it, the rubbish truck, the armored van. And milk, which nobody reminds you of twice.
 * And a minute: Ida, behind the clock of Grand Central, has kept the spare minute hand for him.
 * Two hide in the lock-up under the viaduct, the van in the garage; then nobody has to drive back.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk;
  K.more.clock = { ida: [-0.95, 0, 1.75, -0.5] };       // beside the works, where whoever comes up the ladder sees her
  var LOCKUP = { x: 2190, z: 4860 }, CREW = { x: 2080, z: 4330 }, SHOP = { x: 2140, z: 4770 }, YARD = 'bastionYard', YELLOW = '#e8b420', GREEN = '#4f7a4a', GREY = '#6f7680';
  // Bastion's yard by the power station (js/sets/bastion.js); while it isn't built there (tests/story-check.js): the street beside it
  function yard(k) { var o = RP.Sets && RP.Sets.spot('bastion', k); if (o && Math.hypot(o.x - K.at(YARD).x, o.z - K.at(YARD).z) < 300) return o; var c = K.curb(YARD), f = k === 'start' ? -34 : k === 'van' ? 0 : 6 + k.slice(4) * 3; return { x: c.x + Math.sin(c.yaw) * f, z: c.z + Math.cos(c.yaw) * f, yaw: c.yaw }; }
  function lock() { return K.curb(LOCKUP); }
  function route(i) { var R = [{ x: 2080, z: 4330 }, { x: 1990, z: 4390 }, { x: 2080, z: 4470 }]; return R[i % 3]; }
  function milk(mm) { if (mm.milk) return; K.use(mm, 'milk', K.spot('deli.counter', SHOP, 2, 5.5), 'Buy milk', 0, function () { mm.milk = true; T.set('milk'); RP.Cash.add(-2, 'milk'); K.bark('milk'); }); }
  function hurt(mm, v) { if (v) mm.worst = Math.min(mm.worst, v.hp == null ? 100 : v.hp / (v.maxHp || 100) * 100); }
  function hide(mm, id) { var v = mm.cars[id]; if (v) { K.halt(v); hurt(mm, v); if (K.in(v)) RP.Vehicles.exit(RP.G.player); RP.Vehicles.remove(v); delete mm.cars[id]; } }
  // An armored van is the only thing on wheels that people run after to give it money: a bank on the way takes it for its own. Stop and sign, or don't
  function bank(mm, dt) {
    var v = mm.cars.armour, c = mm.men.clerk, d; if (!K.in(v) || mm.bankOver && !mm.banked) return;
    if (mm.banked) { if (!mm.counted && K.heat() === 0 && (mm.bankT += dt) > 22 && !T.busy()) { mm.counted = true; K.say(mm, 'bankafter', { do: { counted: function () { K.wanted({ level: 1, car: { kind: 'van', color: GREY } }); } } }); } return; }
    if (!c) {
      mm.bankT = (mm.bankT || 0) + (K.heat() === 0 && K.speed() > 3 && mm.said.got ? dt : 0); if (mm.bankT < 50 || T.busy()) return; mm.bankT = 40; var p = K.ahead(K.curb('garage'), 330); if (!p) return;
      mm.bank = p; mm.bankT = 0; var s = Math.sin(p.yaw), k = Math.cos(p.yaw); c = K.person(mm, 'clerk', { x: p.x - k * 4.2, y: p.y, z: p.z + s * 4.2, yaw: p.yaw + Math.PI / 2 }); K.mark(mm, 'bank', p, 'A man with four bags'); K.say(mm, 'bank1'); return;
    }
    d = K.to(mm.bank); if (d < (mm.bankD || 1e9)) mm.bankD = d;
    if (!mm.bankAsk && d < 13 && K.speed() < 1.5 && !T.busy()) {
      mm.bankAsk = true; K.unmark(mm, 'bank'); K.lock(true); K.halt(v); K.face(c);
      K.say(mm, 'bank2', { do: { signed: function () { mm.banked = true; mm.bankT = 0; } }, then: function () { K.lock(false); v.ctl = null; mm.bankOver = true; } });
    } else if (!mm.bankAsk && d > mm.bankD + 70) { mm.bankOver = true; K.unmark(mm, 'bank'); K.say(mm, 'bankpast'); }
  }
  function loot(k, on) { var r = RP.Rooms && RP.Rooms.all.clock, q = r && r.parts && r.parts['loot.' + k]; if (q) q.show(on); }      // what lies about behind the clock (js/rooms/high.js)
  function stash(id, text, o) {
    return { id: 'hide-' + id, text: text, sub: o.sub, checkpoint: true, at: function () { var c = o.to(); return { x: c.x, z: c.z, r: 8 }; }, enter: o.enter,
      check: function (mm, dt) { var v = mm.cars[id]; if (o.on) o.on(mm, dt); if (!(K.in(v) && K.near(o.to(), 9) && K.speed() < 3 && K.calm())) return false; if (o.done && !o.done(mm)) return false; K.fade(function () { hide(mm, id); }); return true; },
      fail: function (mm) { return mm.cars[id] && mm.cars[id].dead ? o.lost : null; } };
  }

  K.mission({
    id: 'shopping-list', num: 6, title: 'Shopping List', kind: 'story', who: 'jonah', giver: 'nell', at: 'diner', needs: ['golden-gull'], pay: 1500, reward: function (mm) { return 1500 + (mm.banked ? 1800 : 0); },
    people: ['nell', 'nyf16', 'nyf17', 'nym21', 'odell', 'sentry'],
    blurb: 'Walter left a list. A taxi, something armored, a garbage truck, and milk. It is either a robbery or a very odd Tuesday.',
    setup: function (mm) { K.be('jonah'); mm.worst = 100; mm.force = false; },
    steps: [
      { id: 'taxi', text: 'Borrow the taxi outside', at: function () { var v = K.now.cars.taxi; return v ? { x: v.pos.x, z: v.pos.z, r: 4 } : null; },
        enter: function (mm) { K.person(mm, 'nell', K.spot('diner.counter', 'diner', 2, 4.5)); K.person(mm, 'mara', K.spot('diner.booth', 'diner', 0, 5)); var c = K.curb('diner'); K.car(mm, 'taxi', 'taxi', { x: c.x + Math.sin(c.yaw) * 14, z: c.z + Math.cos(c.yaw) * 14, yaw: c.yaw }, YELLOW); K.say(mm, 'open'); },
        check: function (mm) { return K.in(mm.cars.taxi); } },
      stash('taxi', "Hide it in Odell's lock-up", { sub: 'South Street, under the viaduct.', to: lock, lost: 'That was somebody\'s taxi. And somebody\'s passenger',
        enter: function (mm) {
          var v = K.car(mm, 'taxi', 'taxi', K.curb('diner'), YELLOW); if (mm.retry) K.sit(v); K.gone(mm, 'mara'); T.as.gus = v; v.car = v; T.hush(); K.say(mm, 'gus', { then: function () { mm.stage = mm.t; } }); mm.fare = true; milk(mm);
        },
        on: function (mm) { if (mm.stage && mm.t > mm.stage + 6 && mm.fare) K.once(mm, 'gus2', { do: { out: function () { mm.fare = false; delete T.as.gus; } } }); },
        done: function (mm) { if (!mm.fare) return true; if (T.busy(1) && !mm.said.gus2 && !mm.begun.gusend) T.hush(); K.halt(mm.cars.taxi); K.once(mm, 'gusend', { then: function () { mm.fare = false; } }); return !mm.fare; } }),

      { id: 'crew', text: 'Get the garbage truck', sub: 'It is on its route, by the library in Seward Park.', at: function () { var v = K.now.cars.truck; return v ? { x: v.pos.x, z: v.pos.z, r: 7 } : { x: CREW.x, z: CREW.z, r: 7 }; }, checkpoint: true,
        enter: function (mm) {
          mm.leg = 0; mm.met = mm.mine = false; K.patrol(false); if (!K.car0()) K.sit(K.car(mm, 'mine', 'hatch', lock(), '#3d6b8f')); milk(mm); var t = K.car(mm, 'truck', 'rubbishTruck', K.curb(CREW), GREEN); round(mm, t);
        },
        check: function (mm, dt) {
          if (!mm.met && K.speed() > 3) K.fill(mm, dt, mm.said.between ? 16 : 7, mm.said.between2 ? 'between3' : mm.said.between ? 'between2' : 'between'); var t = mm.cars.truck; if (!mm.met && t.driven && t.driven.dist < 9) { mm.leg++; round(mm, t); }
          if (!mm.met && t.driven && K.off(t) < 50 && mm.t > (mm.bins || 0)) { t.driven.o.pause = 8; mm.bins = mm.t + 13; }   // (the cans on this block: whoever comes near can catch up with it)
          if (!mm.met && K.off(t) < 11 && K.speed() < 4) {
            mm.met = true; K.halt(t); var c = { x: t.pos.x - Math.cos(t.yaw) * -2.6, z: t.pos.z + Math.sin(t.yaw) * -2.6 }; for (var i = 0; i < 3; i++) K.person(mm, i ? 'crew' + i : 'crew', { x: c.x + i * 1.2, z: c.z + i * 0.8 }, 'worker'); K.face(mm.men.crew);
            K.say(mm, 'crew', { do: { given: function () { mm.mine = true; K.patrol(true); }, taken: function () { mm.mine = true; mm.force = true; K.patrol(true); K.wanted({ level: 1, car: { kind: 'truck', color: GREEN } }); } } });
          }
          if (K.in(t) && !mm.mine && mm.met) { mm.mine = mm.force = true; T.hush(); T.save('crewrobbed'); K.patrol(true); K.wanted({ level: 1, car: { kind: 'truck', color: GREEN } }); }
          return mm.mine && K.in(t);
        },
        fail: function (mm) { return mm.cars.truck.dead ? 'The truck is garbage now' : null; } },
      stash('truck', 'Hide it in the lock-up', { to: lock, lost: 'The truck is garbage now',
        enter: function (mm) { var v = K.car(mm, 'truck', 'rubbishTruck', K.curb(CREW), GREEN); if (mm.retry) K.sit(v); ['crew', 'crew1', 'crew2'].forEach(function (n) { if (mm.force) return; K.gone(mm, n); }); milk(mm); },
        on: function (mm, dt) { if (K.heat() === 0 && K.speed() > 3) K.fill(mm, dt, 9, 'truckride'); } }),

      // "And a minute": up behind the clock of Grand Central, on foot from its door
      { id: 'clock', sights: false, text: 'Climb up to the clock of Grand Central', sub: 'The small door on 42nd Street, under the viaduct.', at: function () { return { x: 894, y: 0.15, z: 207.1, r: 2 }; }, checkpoint: true,
        enter: function (mm) {
          K.unuse(mm, 'milk'); T.hush(); mm.up = false; K.patrol(false); ['crew', 'crew1', 'crew2', 'nell'].forEach(function (n) { K.gone(mm, n); });
          K.room('clock', function () { K.be('jonah', { x: 897.5, y: 0.15, z: 203, yaw: -0.7 }); K.person(mm, 'ida', K.spot('clock.ida', 'clock', 3, 5)); K.say(mm, 'clock'); if (!RP.Rooms) K.use(mm, 'climb', { x: 894, z: 207.1 }, 'Pick the lock and climb to the clock', 1.8, function () { mm.up = true; }); });
        },
        check: function (mm) { return !K.going && (mm.up || RP.G.player.pos.y > 30); } },
      { id: 'loft', sights: false, text: 'Talk to the woman in the clock', at: null,
        enter: function (mm) { T.hush(); loot('hand', true); loot('milk', true); K.face(mm.men.ida); K.say(mm, 'ida'); },
        check: function (mm) { return mm.said.ida; } },
      { id: 'six', sights: false, text: 'Open the window in the six', at: function () { return K.spot('clock.pane', 'clock', 4, 5); },
        enter: function (mm) { mm.open = false; mm.look = false; if (!RP.Rooms) K.use(mm, 'six', K.spot('clock.pane', 'clock', 4, 5), 'Open the VI', 0, function () { mm.open = true; }); },
        check: function (mm) { if (!mm.open && !(RP.High && RP.High.open())) return false; var u = RP.Use.all['clock.look']; if (!mm.look && u) { if (!u.when(RP.G.player)) return false; mm.look = true; u.fn(); }   // (with your head out, over Park Avenue)
          K.once(mm, 'idaview'); return !!mm.said.idaview; } },
      { id: 'minute', sights: false, text: 'Take the minute hand', at: function () { return K.spot('clock.hand', 'clock', 6, 5); },
        enter: function (mm) {
          mm.minute = false; K.use(mm, 'minute', K.spot('clock.hand', 'clock', 6, 5), 'Take the minute', 1.2, function () { loot('hand', false); K.unuse(mm, 'idamilk'); RP.emit('take', 'brass'); K.say(mm, 'minute', { then: function () { mm.minute = true; T.save('minute'); } }); });
          if (!mm.milk) K.use(mm, 'idamilk', K.spot('clock.ida', 'clock', 3, 5), 'Ask for the milk', 0, function () { mm.milk = true; T.set('milk'); loot('milk', false); K.bark('idamilk'); });
        },
        check: function (mm) { return mm.minute; } },

      { id: 'yard', text: "Get Bastion's armored van", sub: 'East 14th Street, by the power station. Fenn has an idea. So does Jonah.', at: function () { var v = K.now.cars.armour; return v ? { x: v.pos.x, z: v.pos.z, r: 4 } : YARD; }, checkpoint: true,
        enter: function (mm) {
          K.unuse(mm, 'milk'); T.hush(); ['crew', 'crew1', 'crew2', 'nell', 'ida'].forEach(function (n) { K.gone(mm, n); }); K.patrol(true);
          K.fade(function () {
            K.be('mara', yard('start')); K.car(mm, 'armour', 'armouredVan', yard('van'), GREY); for (var i = 0; i < 6; i++) K.guard(mm, 'yard' + i, yard('yard' + i), { calm: true });
            K.say(mm, 'yard', { do: { ordered: function () { mm.ordered = true; for (var k in mm.men) mm.men[k].passive = true; K.drive(mm, mm.cars.armour, { to: function () { return RP.G.player; }, near: 9, speed: 6, wild: 0 }); }, loudly: function () { mm.force = true; for (var k in mm.men) if (RP.AI.alertGuard) RP.AI.alertGuard(mm.men[k], RP.G.player.pos, false); } } });
          });
        },
        check: function (mm) { for (var k in mm.men) if (/^yard/.test(k) && !mm.men[k].alive) mm.force = true; return K.in(mm.cars.armour); },
        fail: function (mm) { return mm.cars.armour && mm.cars.armour.dead ? 'Armored, but not enough' : null; } },
      stash('armour', "Take it to Odell's garage", { to: function () { return K.curb('garage'); }, lost: 'Armored, but not enough',
        enter: function (mm) { var v = K.car(mm, 'armour', 'armouredVan', yard('van'), GREY); if (mm.retry) { K.be('mara'); K.sit(v); } K.halt(v); T.hush(); K.say(mm, 'got'); if (!mm.ordered && !mm.retry) K.wanted({ level: 1, car: { kind: 'van', color: GREY } }); },
        on: function (mm, dt) { bank(mm, dt); if (K.heat() === 0 && K.speed() > 3 && !(mm.bank && !mm.bankOver)) K.fill(mm, dt, mm.said.home1 ? 32 : 16, mm.said.home3 ? 'home4' : mm.said.home2 ? 'home3' : mm.said.home1 ? 'home2' : 'home1'); } }),

      { id: 'end', text: '', film: ['odell', 'mara', 'nell'],
        enter: function (mm) { K.fade(function () { K.be('jonah', K.spot('garage.bench', 'garage', 0, 5)); ['mara', 'odell', 'nell'].forEach(function (n, i) { K.face(K.person(mm, n, K.spot('garage.' + n, 'garage', 1.5 + i, 6))); }); K.say(mm, 'end', { then: function () { mm.over = true; } }); }); },
        check: function (mm) { return mm.over; } }
    ],
    medals: [
      { id: 'milk', text: 'Milk', test: function (mm) { return !!mm.milk; } },
      { id: 'whole', text: 'Whole list: nothing worse than a scratch', test: function (mm) { return mm.worst >= 85; } },
      { id: 'gave', text: 'They gave it to me: no force used', test: function (mm) { return !mm.force; } }
    ]
  });
  function round(mm, t) { K.drive(mm, t, { to: K.curb(route(mm.leg + 1)), near: 7, speed: 4.5, wild: 0 }); }
})();
