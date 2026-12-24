/*
 * Wet Paint: the round of the day (WP.daily): one level, one twist, three pictures and one wish for each side, the same for everybody that day. js/heist.js plays it.
 *
 *   WP.daily.today()            'yyyy-mm-dd', by the player's own clock
 *   WP.daily.plan(levels, wishes)   { day, level (never the first), twist, seed, wish: { thief, guard }, roll() } for today; roll() gives the same numbers in the same order to everybody
 *   WP.daily.rec(side)          today's best time for that side (0: not won yet, or won without a time), and WP.daily.done(side): won today?
 *   WP.daily.won(side, time)    note a win; time 0 is a win without one
 *   (rec, done and won take the day last: a round belongs to the day it was begun, also when it ends after midnight)
 *   WP.daily.streak()           days in a row with a win on either side, up to today, or up to yesterday while today's is still to do
 *   WP.daily.only               tests: another day
 * Stored: localStorage 'wetpaint:daily': { 'yyyy-mm-dd': { thief: seconds, guard: seconds } }, the last KEEP days. Changing the lists it draws from (levels, WP.twist.ALL, wishes,
 * the pictures) changes what every day holds.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, KEY = 'wetpaint:daily', KEEP = 400, D;
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function name(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function before(day) { var p = day.split('-'); return name(new Date(+p[0], p[1] - 1, p[2] - 1, 12)); }
  function rolls(day) { var h = 2166136261, i; for (i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619); return function () { h = (h + 0x6d2b79f5) | 0; var t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function read() { var q = null, r = {}; try { q = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (q && typeof q === 'object') Object.keys(q).forEach(function (k) { var v = q[k], o = {}; if (!/^\d{4}-\d\d-\d\d$/.test(k) || !v) return; ['thief', 'guard'].forEach(function (s) { if (typeof v[s] === 'number' && v[s] >= 0 && isFinite(v[s])) o[s] = v[s]; }); if (o.thief !== undefined || o.guard !== undefined) r[k] = o; }); return r; }

  D = WP.daily = {
    only: '',
    today: function () { return D.only || name(new Date()); },
    plan: function (levels, wishes) {
      var day = D.today(), r = rolls(day), of = function (n) { return Math.floor(r() * n); }, p = { day: day, level: 1 + of(levels - 1), twist: WP.twist.ALL[of(WP.twist.ALL.length)].id, seed: of(1e6), wish: { thief: wishes.thief[of(wishes.thief.length)], guard: wishes.guard[of(wishes.guard.length)] } };
      p.roll = function () { return rolls(day + ' pictures'); }; return p;
    },
    rec: function (side, day) { var d = read()[day || D.today()]; return d && d[side] || 0; },
    done: function (side, day) { var d = read()[day || D.today()]; return !!d && d[side] !== undefined; },
    won: function (side, time, day) {
      var all = read(), k = day || D.today(), d = all[k] || (all[k] = {}), t = Math.round(time * 10) / 10; if (!d[side] || (t && t < d[side])) d[side] = t;
      Object.keys(all).sort().slice(0, -KEEP).forEach(function (q) { delete all[q]; }); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    },
    streak: function () { var all = read(), k = D.today(), n = 0; if (!all[k]) k = before(k); while (all[k]) { n++; k = before(k); } return n; }
  };
})();
