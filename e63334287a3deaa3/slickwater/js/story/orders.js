/*
 * Car orders (BIBLE.md 7). Odell writes what somebody is looking for. Get into a car of that kind, any one, anywhere, and the way to his garage shows.
 *   RP.Story.orders  { now: the order, car: the one you're bringing, next(): the next order now }
 *
 * An order: { id, kind, wish 'whole'|'fast'|null, pay }. Whole: every dent costs. Fast: the clock starts when you get in; late still pays, without the
 * bonus. Nothing is ever failed: leave the car, wreck it, lose it, and the order just waits for another. Not while a mission runs, not with City
 * Patrol behind you, and not while there's no garage (between missions 14 and 16).
 * Save, in the story's part: orders { i: how far down the list, n: brought }.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, X = K.orders = { now: null, car: null }, wait = 40, left = 0, most = 1, out = 0, busy = false, told = false;
  var L = [
    ['hatch', 'hatch', null, 320, 'Somebody wants a hatchback. Any hatchback. She’s lost hers and she hasn’t told her husband.'],
    ['kids', 'minivan', 'whole', 480, 'A minivan, and not a mark on it. Four kids. They’ve all got opinions.'],
    ['fifty', 'sports', 'fast', 760, 'Something sporty. He turns fifty today. He’d like it before he does.'],
    ['mud', 'pickup', null, 420, 'A pickup. He says it has to look like it’s worked. Don’t wash it.'],
    ['dog', 'suv', 'whole', 560, 'A big one, an SUV, with the dog still in it. No. WITHOUT. Sorry. Without the dog.'],
    ['trumpet', 'muscle', 'fast', 720, 'The loudest car you can find. His neighbor’s learning the trumpet. There’s a recital tonight.'],
    ['dull', 'saloon', null, 380, 'The dullest sedan in New York. It’s for a private detective. He’s very excited.'],
    ['prom', 'blackcar', 'whole', 700, 'A long black one. Six kids, one prom. They’ve saved up. I told them half.'],
    ['band', 'van', 'fast', 520, 'A van, for a band. They’re on in ten minutes. They’re not good, but they’re on.'],
    ['moving', 'boxtruck', 'whole', 640, 'A box truck, and go steady. She’s moving in with somebody. She’s changed her mind twice.'],
    ['middle', 'crossover', null, 400, '“Like a car, but more so.” That’s all he wrote. I think he means a crossover.']
  ];
  function S() { var s = RP.part('story', { flags: {} }); return s.orders || (s.orders = { i: 0, n: 0 }); }
  function open() { return RP.Run.done('borrowed-time') && (!RP.Run.done('closing-time') || RP.Run.done('the-quiet-room')); }
  function chased() { return RP.Alert && RP.Alert.level > 0 || RP.Police && RP.Police.level > 0; }
  function free() { return !RP.Run.cur && !G.over && !G.loading && G.player && G.player.alive !== false && !(K.errands && K.errands.now); }
  function kind(v) { return v && (v.ty && v.ty.kind || v.type); }
  function home() { return K.curb('garage'); }
  X.next = function () { var s = S(), q = L[s.i % L.length]; X.now = { id: q[0], kind: q[1], wish: q[2], pay: q[3], text: q[4] }; if (RP.Phone) RP.Phone.text('odell', q[4]); return X.now; };
  function begin(v) {
    var j = X.now, g = home(), p = G.player.pos, r = RP.Roads.route(p.x, p.z, g.x, g.z), m = r ? r.L : Math.hypot(p.x - g.x, p.z - g.z); X.car = v; told = false; out = 0; left = most = 40 + m / 10;
    RP.Marks.add({ id: 'order', x: g.x, z: g.z, y: g.y, r: 14, icon: 'goal', name: "Odell's garage", goal: true, edge: true });
    RP.HUD.objective('Bring it to Odell', j.wish === 'whole' ? 'Not a mark on it. Every dent comes off the price.' : j.wish === 'fast' ? 'He is waiting. There is a bonus for quick.' : 'Somebody is looking for exactly this.'); if (!T.busy()) T.play('orders/' + j.id);
  }
  function drop() { if (!X.car) return; X.car = null; RP.Marks.del('order'); K.meter(null); RP.HUD.objective('', ''); }
  function paid(v) {
    var j = X.now, s = S(), hp = Math.max(0, Math.min(1, (v.hp == null ? 100 : v.hp) / (v.maxHp || 100))), bonus = j.wish === 'fast' && left > 0 ? Math.round(j.pay * 0.4 / 10) * 10 : 0, pay = Math.round(j.pay * (j.wish === 'whole' ? 0.35 + 0.65 * hp * hp : 0.75 + 0.25 * hp) / 10) * 10, good = j.wish === 'fast' ? bonus > 0 : j.wish === 'whole' ? hp > 0.85 : true;
    busy = true; X.last = { id: j.id, pay: pay, bonus: bonus, good: good }; K.halt(v);
    K.fade(function () {
      busy = false; if (G.player.car === v || G.player.vehicle === v) RP.Vehicles.exit(G.player); if (RP.Vehicles.list.indexOf(v) >= 0) RP.Vehicles.remove(v); drop(); X.now = null; wait = 100; s.i++; s.n++;
      RP.Cash.add(pay + bonus, 'Car for Odell'); if (bonus) RP.emit('toast', RP.t('${n}, and ${t} of that is for being quick', { n: pay + bonus, t: bonus })); T.play('orders/' + (good ? j.id + '-z' : j.wish === 'fast' ? 'late' : 'dented')); if (RP.emit) RP.emit('order', X.last);
    });
  }
  function step(dt) {
    if (busy) return; if (!free() || !open()) { drop(); return; }
    if (!X.now) { if (chased()) return; wait -= dt; if (wait <= 0 && !T.busy()) X.next(); return; }
    var v = K.car0(), c = X.car, d;
    if (!c) { if (v && !v.dead && kind(v) === X.now.kind && !v.keep) begin(v); return; }
    if (c.dead) { drop(); return; } if (v !== c) { out += dt; if (out > 25 || K.off(c) > 90 || v && kind(v) === X.now.kind) drop(); return; } out = 0;
    if (X.now.wish === 'fast') { left -= dt; K.meter(left > 0 ? 'Time' : null, Math.max(0, left / most), left < 15); } else if (X.now.wish === 'whole') K.meter('In one piece', Math.max(0, (c.hp == null ? 100 : c.hp) / (c.maxHp || 100)), (c.hp || 100) < 60);
    d = K.to(home()); if (d < 14 && K.speed() < 1.5) { if (chased()) { if (!told) { told = true; T.play('orders/behind'); } return; } paid(c); } else if (d > 60) told = false;
  }
  RP.sys.add('orders', { order: 84, clear: function () { X.now = X.car = null; wait = 40; busy = false; RP.Marks.del('order'); }, step: step });
})();
