/*
 * Idle Woodshop Tycoon's camp badges: something to go for on every day of the game, long after everything is built. Numbers and names: data.js
 * D.BADGE, D.BADGES. The card with all of them is in game.js.
 *
 * A BADGE counts one thing: most count what the player does by hand (`hear` listens to core.js's events, where the player is by / who -1), the
 * others read a number the save already has (FROM). It has levels without end: the first at the counts in `at`, then one every `step`.
 * A new level pays D.BADGE.sec seconds of income at once and is +D.BADGE.per on every sale for good, in every new camp too.
 *
 * WHEN. The levels are given out from the day the Autumn Hills first open (the counting begins with the first tree), so the first
 * quarter of an hour stays as it is. A save that has done a lot already gets all its levels in one go, and the pay of `most` of them. A
 * player who has just opened the hills gets the pay of one (`shut`): three or four are due at that moment, and twelve minutes of income in
 * one go bought everything the hills had for sale before there was a maple log.
 * Saved as S.bdg: c what was counted here, l the level of each badge.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var B = D.BADGES, G = D.BADGE;
  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }
  // how many it takes for level l (1 is the first)
  function need(b, l) { return l <= 0 ? 0 : l <= b.at.length ? b.at[l - 1] : b.at[b.at.length - 1] + b.step * (l - b.at.length); }

  function Badges(core) {
    var api = { need: need }, look = 0, shut = false, mine = null, was = {}, hot = {};   // hot: seconds since a badge's count last moved, up to a minute
    var FROM = {
      order: function (S) { return S.shops.reduce(function (a, n) { return a + (n || 0); }, 0); },
      house: function () { return core.house.built(); }, boat: function () { return core.boat.got(); },
      giant: function (S) { return S.far ? S.far.cut : 0; }, camp: function (S) { return S.prestiges; }, lodge: function () { return core.padLv('lodge'); }
    };
    function st() { return core.S.bdg || (core.S.bdg = { c: {}, l: {} }); }
    function more(id, n) { var c = st().c; c[id] = (c[id] || 0) + (n || 1); }
    api.open = function () { return !!core.S.th || core.S.prestiges > 0; };
    api.count = function (id) { return FROM[id] ? FROM[id](core.S) : st().c[id] || 0; };
    api.level = function (id) { return st().l[id] || 0; };
    api.total = function () { var l = st().l, n = 0; B.forEach(function (b) { n += l[b.id] || 0; }); return n; };
    api.mult = function () { return 1 + G.per * api.total(); };
    // all of them for the card: { b, lv, n so far, from the last level's count, to the next one's, k how far between the two (0 to 1) }
    api.list = function () {
      return B.map(function (b) { var l = api.level(b.id), n = api.count(b.id), a = need(b, l), z = need(b, l + 1); return { b: b, lv: l, n: n, from: a, to: z, k: Math.max(0, Math.min(1, (n - a) / (z - a))) }; });
    };
    // the one that is nearly there, for the goal box: only one you can do something about right now, and the one you are working on first (hot)
    api.near = function () {
      if (!api.open()) return null;
      return api.list().filter(function (x) { x.hot = hot[x.b.id] >= 0; return x.k >= G.near && !x.b.late; }).sort(function (a, b) { return b.hot - a.hot || b.k - a.k; })[0] || null;
    };
    api.hear = function (e) {
      var k = e.e;
      if (k === 'fell') { if (e.by === -1) more('chop'); }
      else if (k === 'drop') { if (e.who === -1 && e.st === 'saw') more('log'); }
      else if (k === 'served') { if (e.by === -1) more('serve'); }
      else if (k === 'wake') { if (e.by === 'you') more('wake'); }
      else if (k === 'catch') { if (e.k !== 'duck') more('catch', e.k === 'gold' ? 3 : 1); }
      else if (k === 'job') { if (e.done) more('job'); }
    };
    api.step = function (dt) {
      look -= dt; if (look > 0) return; look = 1; if (!api.open()) { shut = true; return; }
      var l = st().l, won = []; if (mine !== core.S.bdg) { mine = core.S.bdg; was = {}; hot = {}; if (api.total()) shut = false; }   // another save has been loaded
      B.forEach(function (b) {
        var n = api.count(b.id); if (was[b.id] !== undefined && n > was[b.id]) hot[b.id] = 0; else if (hot[b.id] >= 0 && ++hot[b.id] > 60) hot[b.id] = -1;
        was[b.id] = n; while (n >= need(b, (l[b.id] || 0) + 1)) { l[b.id] = (l[b.id] || 0) + 1; won.push(b.id); }
      });
      if (!won.length) return;
      var id = won[won.length - 1];
      core.ev.push({ e: 'badge', id: id, lv: l[id], n: won.length, cash: core.grant(core.cashFor(G.sec * (shut ? 1 : Math.min(G.most, won.length))), 'badge') }); shut = false;
    };
    return api;
  }
  // saved badges, every number checked; anything that makes no sense is left out, and no badges at all is null
  Badges.clean = function (o) {
    var s = { c: {}, l: {} }; if (!o || typeof o !== 'object') return null;
    B.forEach(function (b) { ['c', 'l'].forEach(function (k) { var v = whole(o[k] && o[k][b.id], k === 'c' ? 1e12 : 1e5); if (v) s[k][b.id] = v; }); });
    return s;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Badges;
  else root.HWBadges = Badges;
})(typeof window !== 'undefined' ? window : globalThis);
