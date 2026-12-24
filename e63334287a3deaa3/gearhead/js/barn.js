/*
 * Idle Garage Tycoon's old barn: wrecks you bring back with your own hands, one job at a time, till each is a car you drive
 * away in (numbers, cars and jobs: data.js D.BARN and D.WRECKS; how the cars look: wrecks.js; working on them: barnview.js).
 *
 * A JOB. Clear the junk off, scrape the rust, knock out dents, put an engine together, spray, sew the seat, fit the wheels.
 * Each takes one crate of parts and is made of small bits (a dent, a bolt, a side of the car); every bit you finish is kept.
 * You pick the colors. The last job of a car adds it to your collection: it counts there like any other and can't be sold.
 *
 * WHEN. The barn opens with the Restoration bay (D.BARN.need), early on the second day, and stays open for good; a save that is past
 * that, or has founded a company before, finds it open at its next visit. A crate of parts comes every few hours
 * (D.BARN.every), played or not, and waits: nothing runs out, there is no streak, and a day away is a day's crates to come back
 * to. A clock put back and forth brings nothing twice. Helpers never touch it, and nothing here is done while the player is away.
 *
 * Saved in the garage's save as one optional field, barn: { t: when the last crate came, got: how many ever, n: jobs done,
 * m: the bits done of the job under way (one binary digit each), paint, seat: the colors picked for the car on the stand }.
 */
(function (root) {
  'use strict';
  var D = (root.GH && root.GH.DATA) || (typeof require !== 'undefined' ? require('./data.js') : null);
  var B = D.BARN, JOBS = [], HOUR = 3600000;
  D.WRECKS.forEach(function (w, i) { w.jobs.forEach(function (j, k) { JOBS.push({ car: w.id, nth: i, job: k, of: w.jobs.length, kind: j[0], bits: j[1] }); }); });
  var ALL = JOBS.length;
  function whole(v, max) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0; }

  // win(id, looks) puts the finished car in the collection, pays its prize and returns it
  function Barn(core, win) {
    var api = { all: ALL, jobs: JOBS, paid: 0 };   // paid: the prize of the car finished last
    function st() { return core.S.barn; }
    function gap(got) { for (var i = 0; i < B.every.length; i++) if (got < B.every[i][0]) return B.every[i][1] * HOUR; return B.every[B.every.length - 1][1] * HOUR; }
    // how far the last crate's time can lie ahead of a clock turned back, if the barn opened on the right day
    function ahead(got) { var h = 0; for (var i = B.first; i <= got; i++) h += gap(i); return h; }
    api.open = function () { return !!st(); };
    api.done = function () { return st() ? st().n : 0; };
    api.mult = function () { return 1 + B.per * api.done(); };
    api.crates = function () { var s = st(); return s ? Math.min(s.got, ALL) - s.n : 0; };                      // waiting to be used
    api.next = function () { var s = st(); return s && s.got < ALL ? Math.max(0, (s.t + gap(s.got) - core.now()) / 1000) : -1; };   // seconds until the next one
    // the job on the stand: { car, nth, job, of, kind, bits, m, ready (a crate is there for it) }, or null when every car is done
    api.now = function () { var s = st(), j = s && JOBS[s.n]; return j ? Object.assign({ m: s.m, ready: s.n < s.got }, j) : null; };
    api.isDone = function (i) { var s = st(); return !!s && Math.floor(s.m / Math.pow(2, i)) % 2 === 1; };
    api.look = function () { var s = st(); return { paint: s ? s.paint : -1, seat: s ? s.seat : 0 }; };
    api.pick = function (what, v) {
      var s = st(), max = what === 'paint' ? D.PAINTS.length : what === 'seat' ? B.seats.length : 0; v = Math.floor(v);
      if (!s || !(v >= (what === 'paint' ? -1 : 0) && v < max)) return false; s[what] = v; return true;
    };
    // one bit of the job is done
    api.bit = function (i) {
      var s = st(), j = api.now(); if (!j || !j.ready || !(i >= 0 && i < j.bits) || api.isDone(i)) return false;
      s.m += Math.pow(2, i);
      if (s.m < Math.pow(2, j.bits) - 1) return true;
      s.m = 0; s.n++;
      if (j.job === j.of - 1) { api.paid = win(j.car, { paint: s.paint, seat: s.seat }); s.paint = -1; s.seat = 0; }
      core.ev.push({ t: 'barn', kind: j.kind, car: j.car, whole: j.job === j.of - 1, cash: j.job === j.of - 1 ? api.paid : 0, n: s.n, all: s.n >= ALL, left: api.crates() });
      return true;
    };
    // the barn opens, and crates come in
    api.step = function () {
      var s = st(), t = core.now(), n = 0;
      if (!s) { if (core.has(B.need) || core.S.cycleN > 0 || core.S.stats.restore > 0) { core.S.barn = { t: t, got: B.first, n: 0, m: 0, paint: -1, seat: 0 }; core.ev.push({ t: 'barnOpen' }); } return; }
      if (s.t > t + ahead(s.got)) s.t = t;   // the barn opened while the clock was far ahead, and it has been put right: count from now
      while (s.got < ALL && t - s.t >= gap(s.got)) { s.t += gap(s.got); s.got++; n++; }
      if (n) core.ev.push({ t: 'crate', n: n, left: api.crates() });
    };
    return api;
  }
  // a saved barn, every field checked; anything that makes no sense reads as not opened yet
  Barn.clean = function (o) {
    if (!o || typeof o !== 'object' || !whole(o.t, 1e14)) return null;
    var s = { t: whole(o.t, 1e14), got: whole(o.got, ALL), n: whole(o.n, ALL), m: 0, paint: -1, seat: whole(o.seat, B.seats.length - 1) };
    s.got = Math.max(s.got, s.n, 1);
    if (typeof o.paint === 'number' && o.paint >= 0 && o.paint < D.PAINTS.length) s.paint = Math.floor(o.paint);
    if (s.n < s.got && JOBS[s.n]) s.m = whole(o.m, Math.pow(2, JOBS[s.n].bits) - 2);
    return s;
  };
  Barn.jobs = JOBS;

  if (typeof module !== 'undefined' && module.exports) module.exports = Barn;
  else root.GHBarn = Barn;
})(typeof window !== 'undefined' ? window : globalThis);
