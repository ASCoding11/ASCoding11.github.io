/*
 * Idle Woodshop Tycoon's river boat: the shops down the river send it with a wish, the player loads it by hand, and it comes
 * back with a present for the camp (numbers, the shops' wishes and the presents: data.js D.BOAT; how they look: gifts.js).
 *
 * A WISH is one or two kinds of goods (D.BOAT.wish, one line for each shop of D.ORDER.who, so no two in a row are alike):
 *   wood   logs of one wood, picked from those you can cut now      plank  planks, any wood      furn  chairs, any wood
 * Full, the boat goes off down the river for D.BOAT.trip seconds (time away counts too) and is back with the present and the
 * next wish. A present stands in the camp for good, in every new camp too, and is +D.BOAT.per on every sale.
 *
 * NOTHING IS DUE. The boat waits at the landing as long as it takes, days too: no day limit, no streak, no countdown. It
 * comes for the first time on the day after the Autumn Hills first opened.
 * AFTER THE LAST PRESENT, from the next day on, it trades (D.BOAT.more): the same wishes, now for a chest of cash, and the shop's flag goes up
 * the mast at the landing. All eight flags are a little more on every sale for good; then the next eight.
 * HOW MUCH. About D.BOAT.sec seconds of felling for a wood, armfuls of planks, some chairs, at the player's own axe, stack
 * and boots; fixed when the wish is made. In a new camp it waits until the hills are open again, and a wish that is too big
 * by then shrinks, and what is on board shrinks with it (so it is never suddenly full).
 * Helpers never touch it. Saved as S.boat: n presents so far, d the day it was first heard of, w the wish ([kind, wood, how
 * many, on board] each), t seconds until it is back, g 1 while a present is on board, r the camp the wish was made in,
 * on 1 once it has come for the first time, m 1 once it trades. n counts on past the presents.
 */
(function (root) {
  'use strict';
  var D = root.HW && root.HW.DATA || (typeof require === 'function' ? require('./data.js') : null);
  var B = D.BOAT, ALL = B.gifts.length, X = B.more, SHOPS = D.ORDER.who.length;
  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }

  function Boat(core, Daily) {
    var api = { all: ALL }, look = 0, no = false, hold = 0;
    function st() { return core.S.boat; }
    function dist(q) { var P = core.S.p; return Math.hypot(P.x - q[0], P.z - q[1]); }
    api.open = function () { return core.areaOpen('hills') && core.stOpen('shop'); };
    api.got = function () { var s = st(); return s ? s.n : 0; };
    api.mult = function () { return 1 + B.per * Math.min(ALL, api.got()) + X.per * api.rounds(); };
    api.more = function () { var s = st(); return !!s && s.m > 0; };   // it trades for cash now
    api.loads = function () { return Math.max(0, api.got() - ALL); };
    api.rounds = function () { return Math.floor(api.loads() / SHOPS); };   // how often all the flags were up
    api.flags = function () { return api.loads() % SHOPS; };
    // at the landing: loading, or with a present to hand over
    api.here = function () { var s = st(); return !!s && api.open() && (s.g > 0 || s.w.length > 0); };
    api.gift = function () { var s = st(); return api.here() && s.g ? B.gifts[s.n] || ['chest', 'Chest'] : null; };
    api.who = function () { return D.ORDER.who[api.got() % D.ORDER.who.length]; };
    // what it still takes: [{ k, sp (the one wood asked for, '' = any), of, got }], [] when there is no wish to fill
    api.wish = function () { var s = st(); return api.here() && !s.g ? s.w.map(function (p) { return { k: p[0], sp: p[1], of: p[2], got: p[3] }; }) : []; };
    api.wants = function () { return api.here(); };
    // seconds until it is back, 0 when it is here or not coming
    api.away = function () { var s = st(); return s && !s.w.length && !s.g && (s.n < ALL || s.m) ? Math.max(0, s.t) : 0; };
    api.done = function () { return api.got() >= ALL; };

    function size(k, sp, one) {
      var cap = core.stackCap(), r = one ? B.one : 1;
      function round5(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(v / 5) * 5)); }
      // (never more than what its trees give when they are all felled three times: some woods have only two or three)
      var stand = 0; if (k === 'log') D.TREES.forEach(function (t, i) { if (t.sp === sp && core.treeOn(i)) stand += D.SPECIES[sp].logs * 3; });
      return k === 'log' ? Math.min(stand || 5, round5(B.sec * core.house.pace([sp], B.drop), 5, B.max)) : k === 'plank' ? round5(cap * B.planks * r, 10, B.max) : Math.max(4, Math.min(B.chairs[1] * r, Math.round(cap * B.chairs[0] * r)));
    }
    // the woods a wish can ask for: those you can cut quickly, dearest last
    function wood(n, not) { var l = core.house.woods().filter(function (w) { return w !== not; }); if (!l.length) l = core.house.woods(); return l[(n * 5 + (not ? 2 : 0)) % l.length]; }
    function make(s) {
      var kinds = B.wish[s.n % B.wish.length], last = ''; s.r = core.S.prestiges;
      s.w = kinds.map(function (k) { var sp = k === 'wood' ? last = wood(s.n, last) : ''; k = k === 'wood' ? 'log' : k; return [k, sp, size(k, sp, kinds.length === 1), 0]; });
      core.ev.push({ e: 'boatWish', n: s.n });
    }
    // another camp, with a smaller axe: a wish made before gets no bigger, and keeps its share on board
    function fit(s) {
      s.r = core.S.prestiges; var on = core.house.woods();
      s.w.forEach(function (p, i) {
        if (p[0] === 'log' && on.indexOf(p[1]) < 0) p[1] = wood(s.n, i ? s.w[0][1] : '');
        var of = Math.min(p[2], size(p[0], p[1], s.w.length === 1)); if (p[3] < p[2]) p[3] = Math.min(of - 1, Math.floor(p[3] * of / p[2])); else p[3] = of; p[2] = of;
      });
    }
    // which thing in these arms it takes (-1: none); once a visit it says what it is here for when nothing fits
    api.pick = function (stack) {
      var s = st(), i, j; if (!api.here() || s.g) return -1;
      for (i = stack.length - 1; i >= 0; i--) for (j = 0; j < s.w.length; j++) if (fits(s.w[j], stack[i])) return i;
      if (stack.length && !no) core.ev.push({ e: 'boatNo', wish: api.wish() });
      no = true; return -1;
    };
    function fits(p, it) { return p[3] < p[2] && it[0] === p[0] && (!p[1] || core.spOf(it[1]) === p[1]); }
    api.take = function (it) {
      var s = st(), p = s.w.filter(function (q) { return fits(q, it); })[0]; if (!p) return;
      p[3]++; no = true; core.ev.push({ e: 'load', k: it[0], sp: core.spOf(it[1]), n: p[3], of: p[2], i: s.w.indexOf(p) });
      if (s.w.every(function (q) { return q[3] >= q[2]; })) { s.w = []; s.t = B.trip; core.ev.push({ e: 'boatOff', who: api.who() }); }
    };
    // is this kind of thing on the wish list (core.js kept: the carriers leave that pile to you)
    api.asks = function (k) { return api.wish().some(function (p) { return p.k === k && p.got < p.of; }); };
    api.pass = function (secs) { var s = st(); if (s && s.t > 0) s.t = Math.max(0, s.t - secs); };   // time away
    api.step = function (dt) {
      var s = st();
      if (s && s.t > 0) s.t = Math.max(0, s.t - dt);
      look -= dt; if (look <= 0) {
        look = 1; if (!api.open()) return;
        var day = Daily.day(core.jobs.now());
        if (!s) { s = core.S.boat = { n: 0, d: core.S.th && core.S.th.o > D.HOUSE.first ? day - 1 : day, w: [], t: 0, g: 0, r: core.S.prestiges, on: 0, m: 0 }; }
        if (s.n >= ALL && !s.m) { if (day > s.d) { s.m = 1; make(s); core.ev.push({ e: 'boatMore' }); } return; }
        if (!s.on) { if (day > s.d) { s.on = 1; make(s); core.ev.push({ e: 'boatNew' }); } return; }
        if (s.w.length && s.r !== core.S.prestiges) fit(s);
        if (!s.w.length && !s.g && s.t <= 0) { s.g = 1; core.ev.push({ e: 'boatIn', who: api.who() }); }
      }
      if (no && dist(B.drop) > D.ZONE + 0.6) no = false;
      if (s && s.g && api.open() && dist(B.drop) <= D.ZONE) { if ((hold += dt) >= 0.3) {
        hold = 0; var g = B.gifts[s.n], who = api.who(); s.g = 0; s.n++;
        if (g) core.ev.push({ e: 'gift', id: g[0], name: g[1], n: s.n, who: who, all: s.n >= ALL });
        else core.ev.push({ e: 'chest', who: who, n: s.n - ALL, flags: api.flags() || SHOPS, of: SHOPS, all: !api.flags(), cash: core.grant(core.cashFor(X.sec), 'chest') });
        if (s.n === ALL) s.d = Math.max(s.d, Daily.day(core.jobs.now())); else make(s);   // (the trading starts on another day)
      } } else hold = 0;
    };
    return api;
  }
  // a saved boat, every field checked; anything that makes no sense reads as not here yet
  Boat.clean = function (o) {
    if (!o || typeof o !== 'object' || !whole(o.d, 1e7)) return null;
    var s = { n: whole(o.n, 1e6), d: whole(o.d, 1e7), w: [], t: Math.min(B.trip, Math.max(0, +o.t || 0)), g: o.g === 1 ? 1 : 0, r: whole(o.r, 1e9), on: o.on || o.n ? 1 : 0, m: o.m === 1 && whole(o.n, 1e6) >= ALL ? 1 : 0 }; if (!s.m) s.n = Math.min(ALL, s.n);
    if (Array.isArray(o.w)) o.w.slice(0, 2).forEach(function (p) {
      if (!Array.isArray(p) || !D.KINDS[p[0]] || !whole(p[2], B.max)) return; var of = whole(p[2], B.max); s.w.push([p[0], p[0] === 'log' ? (D.SPECIES[p[1]] ? p[1] : 'pine') : '', of, whole(p[3], of)]);
    });
    if (s.n >= ALL && !s.m) { s.w = []; s.g = s.t = 0; } else if (s.w.length) { s.g = s.t = 0; if (s.w.every(function (p) { return p[3] >= p[2]; })) s.w[0][3]--; } else if (s.g) s.t = 0;
    return s;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Boat;
  else root.HWBoat = Boat;
})(typeof window !== 'undefined' ? window : globalThis);
