/*
 * Idle Mine Tycoon's gold veins: something quick and worth it to do with your own hands in a mine that runs itself (numbers: data.js D.VEIN;
 * how it looks: drawVein in game.js).
 *
 * Every few minutes of play a shaft of the mine on view hits a vein of gold. Taps on it crack it open: an ordinary tap takes 1 off, a tap on
 * the bright spot D.VEIN.spot, and the spot jumps after each of those. It pays along the way (D.VEIN.bits pieces) and most of it at the end,
 * together D.VEIN.sec seconds of what the mines earn by themselves, without boosts (core.cashFor(s, true), the same as a watched ad), so it
 * is worth as much on day 12 as on day 1.
 *
 * It waits for you: no countdown, nothing is lost by leaving it, and the next one only starts coming once this one is open. Nobody else
 * cracks it: no manager, helper or time away. It starts with the second mine, or for good after the first cash-in.
 *
 * The page says where (show), because only it knows which shafts are on the screen, and moves it along when the player goes to another mine.
 * Nothing about it is saved.
 */
(function (root) {
  'use strict';
  var D = root.MLData || (typeof require === 'function' ? require('./data.js') : null), G = D.VEIN, SPOTS = 4;

  function Vein(core, emit) {
    var wait = G.first, id = 0, me = { now: null };
    function S() { return core.S; }
    function there(v) { var M = S().mines[v.m]; return M && M.open && M.shafts[v.i]; }
    me.open = function () { return S().stars > 0 || S().stats.prest > 0 || S().mines[1].open; };
    me.tick = function (dt) {
      if (me.now && !there(me.now)) { me.now = null; wait = G.first; }   // cashed in: that shaft is gone
      if (!me.now && wait > 0 && me.open()) wait -= dt;
    };
    me.due = function () { return !me.now && wait <= 0 && me.open(); };
    me.skip = function () { wait = 0; };   // for the dev menu and the tests
    // a new one in shaft i of mine m, or the one there is moves there as it is
    me.show = function (m, i) {
      if (!there({ m: m, i: i }) || !(me.now || me.due())) return null;
      if (me.now) { me.now.m = m; me.now.i = i; return me.now; }
      me.now = { m: m, i: i, hp: G.hp, max: G.hp, spot: (id * 7 + i) % SPOTS, id: ++id };
      emit({ k: 'veinNew', m: m, i: i }); return me.now;
    };
    // One tap, which is also an ordinary tap on the shaft. on: it hit the bright spot. Gives what the vein paid for it.
    me.hit = function (on) {
      var v = me.now; if (!v || !there(v)) return 0;
      if (S().mines[v.m].shafts[v.i].slk > 0) { core.tapShaft(v.m, v.i); return 0; }   // they were asleep: that tap woke them
      core.tapShaft(v.m, v.i);
      var part = function (hp) { return Math.min(G.bits, Math.floor((v.max - hp) / v.max * (G.bits + 1))); }, was = part(v.hp), pay = 0;
      v.hp = Math.max(0, v.hp - (on ? G.spot : 1)); if (on) v.spot = (v.spot + 1 + (Math.floor(v.hp / G.spot) + v.id) % (SPOTS - 1)) % SPOTS;
      pay = core.earnVein(v.m, G.sec * G.bit * (part(v.hp) - was) + (v.hp ? 0 : G.sec * (1 - G.bit * G.bits)));
      var e = { k: v.hp ? 'veinHit' : 'vein', m: v.m, i: v.i, on: !!on, cash: pay, left: v.hp / v.max };
      if (!v.hp) { me.now = null; wait = G.every; }
      emit(e); return pay;
    };
    return me;
  }
  Vein.SPOTS = SPOTS;

  if (typeof module !== 'undefined' && module.exports) module.exports = Vein;
  else root.MLVein = Vein;
})(typeof window !== 'undefined' ? window : globalThis);
