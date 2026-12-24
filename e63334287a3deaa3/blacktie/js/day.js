/*
 * The assignment of the day (RP.Day): one mission or job and one way to do it, the same for everybody all day by the
 * player's own clock. Read off the calendar (PLAN), nothing is fetched or drawn by chance: another place every day, all ten
 * in ten days, and next time round another way to do it. Its card stands first on the missions page.
 *
 * It is done when a run of that mission, started that day, is finished with the thing asked for done in that same run,
 * whether or not the extra goal behind it was earned before. A job may ask for a silver medal instead (no goal id).
 * Kept in the save as one optional field, day: { last: 'YYYY-MM-DD', row: days in a row, n: days in all }; anything
 * else found there counts as nothing. It gives no look and no part of the goals and medals total.
 */
(function () {
  'use strict';
  var PLAN = [['villa', 'guests', 'hands', 'lose'], ['job-sprint', ''], ['piazza', 'close', 'pistol', 'nade'], ['job-high', 'dent', ''], ['chase', 'hush', 'heli', 'saloon'],
    ['job-launch', ''], ['tail', 'eye', 'sweep', 'stroll'], ['job-hold', 'bare', ''], ['door', 'book', 'safe', 'hush'], ['job-cases', 'quiet', '']];
  var ONE = 864e5, D = RP.Day = { plan: PLAN };
  function key(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  // the day on the player's own clock, as a time at midnight UTC: days count one apart whatever summer time does
  D.now = function () { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  D.of = function (t) {
    var i = Math.round(t / ONE), L = PLAN[i % PLAN.length], n = L.length - 1, g = L[1 + Math.floor(i / PLAN.length) % n];
    return { key: key(t), before: key(t - ONE), after: key(t + ONE), id: L[0], goal: g };
  };
  D.today = function () { return D.of(D.now()); };
  function whole(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function kept() { var s = RP.save.day; if (!s || typeof s !== 'object' || Array.isArray(s) || !/^\d{4}-\d\d-\d\d$/.test(s.last)) return { last: '', row: 0, n: 0 }; return { last: s.last, row: Math.max(1, whole(s.row)), n: Math.max(1, whole(s.n)) }; }
  // (tomorrow's done already: somebody has flown west since, and today's was before that)
  D.done = function (a) { var l = kept().last; return l === a.key || l === a.after; };
  // days in a row up to today, or up to yesterday while today's is still to do
  D.row = function (a) { var s = kept(); return D.done(a) || s.last === a.before ? s.row : 0; };
  D.text = function (a) { var g = a.goal && RP.Goals.list[a.id].filter(function (o) { return o.id === a.goal; })[0]; return g ? g.text : 'Win a silver medal or better.'; };
  function row(n) { return n > 1 ? RP.t('{n} days in a row', { n: n }) : ''; }
  var shown = null;   // (what the card last offered)
  D.stale = function () { return !!shown && shown.key !== D.today().key; };
  D.card = function () {
    var a = shown = D.today(), m = RP.missions.list[a.id], n = row(D.row(a)), done = D.done(a);
    return '<button class="mcard day" data-m="' + a.id + '"><span class="mnum">Assignment of the day</span><b>' + m.title + '</b><p>' + D.text(a) + '</p>' +
      '<span class="' + (done ? 'mdone' : 'mgoal') + '">' + RP.t(done ? 'Done today' : 'The same for everybody, until midnight') + (n ? ' · ' + n : '') + '</span></button>';
  };
  // a run counts for the day it began on: when it goes past midnight, is tried again from a checkpoint or taken up again after
  // it, and when the card pressed was yesterday's still. Not for a day longer ago than that
  D.start = function (m, was) {
    var a = D.today(), y = D.of(D.now() - ONE), k = was ? was.day : shown && shown.id === m.id ? shown.key : null; m.day = k === y.key && y.id === m.id ? y : a;
  };
  // is that extra goal what this run is asked for, and not done yet today
  D.wants = function (m, id) { var a = m && m.day; return !!a && a.id === m.id && a.goal === id && !D.done(a); };
  // at the end of a run: what it adds to the results, or nothing if this was not today's mission
  D.finished = function (won) {
    var m = RP.G.mission, a = m && m.day; if (!a || a.id !== m.id) return null;
    var d = m.def, md = d.job ? RP.Jobs.medal(d, d.score(m)) : '', ok = a.goal ? (won || d.more) && RP.Goals.did(a.goal, won) : (won || d.more) && (md === 'Silver' || md === 'Gold');
    if (ok && !D.done(a)) { var s = kept(); RP.save.day = { last: a.key, row: s.last === a.before ? s.row + 1 : 1, n: s.n + 1 }; RP.writeSave(); }
    var had = D.done(a); return { text: D.text(a), ok: ok || had, note: ok || had ? row(D.row(a)) : '' };
  };
})();
