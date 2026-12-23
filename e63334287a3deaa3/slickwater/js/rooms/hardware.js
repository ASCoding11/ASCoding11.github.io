/*
 * Nuts & Volts and Pane Relief (RP.Rooms.all.hardware): a hardware shop and a window cleaners' in one old house on Third Avenue, with a stock room behind both.
 * Over the counter: a hammer, a pry bar, bricks. In the stock room, on a table that isn't there: what else a careful thief needs. The mission 'golden-gull' (js/story/m05.js)
 * borrows its rope off the window cleaners' wall: 'shop.quiet' is this room's point. What it's made of: tools/rooms/rooms/hardware.py.
 */
(function () {
  'use strict';
  var WP = RP.Weapons, G = RP.G, ids = [];
  // at: the room's point; ok(p): is there anything to buy? get(p)
  var GOODS = [
    { at: 'hammer', name: 'Claw Hammer', price: 30, ok: function (p) { return !p.inv.hammer; }, get: function (p) { RP.Player.give(p, 'hammer', 0); } },
    { at: 'crowbar', name: 'Pry Bar', price: 45, ok: function (p) { return !p.inv.crowbar; }, get: function (p) { RP.Player.give(p, 'crowbar', 0); } },
    { at: 'volt', name: 'Volt Stun Gun', price: 380, ok: function (p) { return !p.inv.volt || p.inv.volt.reserve < WP.DEFS.volt.reserve * 2; }, get: function (p) { RP.Player.give(p, 'volt'); } },
    { at: 'smoke', name: 'Smoke Canister', price: 90, ok: function (p) { return !p.inv.smoke || p.inv.smoke.reserve < 6; }, get: function (p) { RP.Player.give(p, 'smoke', 1); } },
    { at: 'mod', name: 'Suppressor', price: 260, ok: function (p) { var e = p.inv[p.cur]; return !!e && WP.canFit(p.cur, 'suppressor') && !(e.mods && e.mods.suppressor); }, get: function (p) { var e = p.inv[p.cur]; e.mods = Object.assign({}, e.mods); e.mods.suppressor = true; RP.Player.refit(p); RP.emit('inventory', p); } },
    { at: 'ammo', name: 'Ammunition', price: 60, ok: function (p) { var d = WP.DEFS[p.cur], e = p.inv[p.cur]; return !!e && !!d.mag && d.cat !== 'throw' && e.reserve < d.reserve * 2; }, get: function (p) { RP.Player.give(p, p.cur); } }
  ];
  function calm(r) { var s = RP.Rob && RP.Rob.state('hardware'); return !(s && s.alarm) && r.st === 'in' && !(RP.Alert && RP.Alert.level > 0 && RP.G.mission); }
  RP.Rooms.add({ id: 'hardware', at: { x: 1390.8, z: -2269.0, yaw: Math.PI }, as: { 'shop.quiet': 'rope' },
    rob: { clerk: { kind: 'guest', name: 'Hardware man' }, till: { cash: [110, 260] }, safe: { cash: [1000, 1900] }, bell: 7, staff: function (q) { return q.z > 7.9 && q.z < 9.2 && q.x > 2.2; } },
    use: function (r) {
      ids = GOODS.map(function (o) {
        var id = 'hardware.' + o.at; RP.Use.add({ id: id, at: r.points[o.at], r: 0.75, rank: 1, get label() { return RP.t(o.name) + ' · $' + o.price; }, when: function (p) { return calm(r) && o.ok(p); }, fn: function (p) {
          if (!RP.Cash.pay(o.price, 'tools')) { RP.emit('sub', RP.t('Hardware man: ') + RP.t('Then you need a job, not a tool.'), 2.5); return; } o.get(p); if (RP.Audio && RP.Audio.play) RP.Audio.play('coins', { pos: p.pos, gain: 0.6 });
        } }); return id;
      });
    },
    leave: function () { ids.forEach(RP.Use.del); ids = []; } });
})();
