/*
 * Tycoon daily jobs: three small jobs a day for the tycoon games, done with the player's own hands. This file holds what is
 * the same in every game: picking by the date, counting, the prizes, the saved field, the line by the goal and the card.
 * A game brings a list of its jobs and calls it at moments its code already has. There is no game's name in here.
 *
 * THE RULES
 *   Three jobs a day, picked by the player's own (local) date from the game's list: the same date gives everybody the same
 *   three. A job that can't be done yet is passed over for the next one in that day's order, and the three come from different
 *   groups (chopping, carrying, ...) where they can. They begin after WAIT seconds of play, so never over a tutorial.
 *   How much a job asks for is fixed when the day is picked. If the player starts over (a cash-in, a new camp) it can shrink to
 *   what they have now, never grow, and a job that can no longer be done is swapped for the next one. What was done so far
 *   shrinks with it (half done stays half done), so a start-over never finishes a job by itself.
 *   PRIZES. Each job: one BOOST-second x2 boost, kept until the player starts it. At most KEEP are kept; with the shelf full
 *   the prize starts at once, so it is never lost. All three: SHARE of what the next cash-in would give, at least 1.
 *   No streak and no countdown, and a missed day takes nothing away. Turning the clock forward gets prizes early; a day can't
 *   be done twice (the last DAYS days that were picked are remembered). A new day waits while a job is being worked on.
 *
 * THE SAVED FIELD, one per game, `jobs` in the game's own save:
 *   { d: the day picked (days since 1970, local), p: [days already used], j: [{ i: job, n: done so far, g: goal, a: what it is
 *   about, d: 1 when done, s: { key: count } for "different" jobs }], all: 1 once the big prize is given, b: boosts kept, t: play,
 *   r: which start-over the goals were set in }
 *   clean(raw) makes anything safe: missing or broken reads as null, which is "new today". It never touches the rest of a save.
 *
 * A GAME USES IT like this (each game's js/jobs.js; core.js makes it, so node can test it):
 *   core.jobs = TycoonJobs.make({ core, list, state: () => the object that holds `jobs`, played: () => seconds of play a save
 *     without the field already has, run: () => a number that changes when the player starts over, sec: how long this game's
 *     boost lasts (left out: BOOST), share: its share of the next cash-in (left out: SHARE), boost: seconds => start a x2 boost,
 *     gain: () => what cashing in now would give, gift: n => add that currency, coin: n => its words ('+3 Stars'), emit: e => tell the page
 *     { done, title, on: x2 started by itself, all: the big prize or 0 }, and { first: true } on somebody's very first day })
 *   core.jobs.tick(dt)      in the game's step, only while somebody plays (never for away pay)
 *   core.jobs.did(on, e)    something happened: every job of today with that `on` counts it, if its `hit` says so
 *   A job: { id, g: group, on, t: 'Do {n} things', how: a line of help,
 *     ok(core)      can it be done now (left out: always)       n(core, a)   how many (or a number)
 *     keep(core, a) can it still be done later in the day (left out: the same as ok)
 *     a(core, day)  what it is about, saved (a wood, a car)      v(core, job) more words for t and how, already translated
 *     hit(e, job, core)  how much this counts (left out: 1; 0 or false: not this one; under 0: the count starts again)
 *   and at most one of   key(e, job) + per   only different ones count, each after `per` hits
 *                        gap                 only in a row: each within `gap` seconds of the last, else it starts again
 *                        most                the best single hit counts }
 * THE PAGE: TycoonJobs.line(button, core.jobs) keeps the one line by the goal up to date, core.jobs.card() is the card's inside and
 * TycoonJobs.wire(box, core.jobs, redraw) makes its button work. Colours: the --tj-* properties below, set by each game.
 */
(function (root) {
  'use strict';
  var J = { WAIT: 1200, BOOST: 600, KEEP: 3, SHARE: 0.03, PICK: 3, DAYS: 14, BUSY: 300 };

  function L(s, v) { try { return root.BackRoomLang ? root.BackRoomLang.t(s, v) : fill(s, v); } catch (e) { return fill(s, v); } }
  function fill(s, v) { return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s; }
  function mins(s, n) { return n === 1 ? L(s.replace('{n} minutes', '1 minute')) : L(s, { n: n }); }
  function int(v, lo, hi) { return typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------------------------------------------------------------- the date
  J.now = function () { return Date.now(); };   // (tests hold it still)
  // the local calendar day as a number that goes up by 1 a day
  J.day = function (ms) { var d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  function hash(a, b) { var h = 2166136261, i; for (i = 0; i < 4; i++) { h = Math.imul(h ^ ((a >>> (i * 8)) & 255), 16777619); } for (i = 0; i < 4; i++) { h = Math.imul(h ^ ((b >>> (i * 8)) & 255), 16777619); } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return h >>> 0; }
  J.hash = hash;
  // Every job in the day's order: a job of one group, then of the next, and round again, so the first three are of three groups.
  // Each group goes through its jobs one a day, shuffled anew once it has had them all, so yesterday's job stays away while
  // there are others of its kind to do.
  J.order = function (day, list) {
    var groups = [], by = {}, out = [], k, i;
    list.forEach(function (d) { if (!by[d.g]) { by[d.g] = []; groups.push(d.g); } by[d.g].push(d); });
    function shuffle(a, seed) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var k = hash(seed, i) % (i + 1), t = a[i]; a[i] = a[k]; a[k] = t; } return a; }
    groups = shuffle(groups, day);
    groups.forEach(function (g, gi) {
      var n = by[g].length, at = day % n, round = (day - at) / n, seed = list.indexOf(by[g][0]) * 7919, a = shuffle(by[g], round + seed), was = shuffle(by[g], round - 1 + seed);
      if (n > 1 && a[0] === was[n - 1]) { a[0] = a[1]; a[1] = was[n - 1]; }   // not the last one of the round before
      by[g] = a.slice(at).concat(a.slice(0, at));
    });
    for (k = 0; out.length < list.length; k++) for (i = 0; i < groups.length; i++) if (by[groups[i]][k]) out.push(by[groups[i]][k]);
    return out;
  };

  // ---------------------------------------------------------------- the saved field
  J.clean = function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o) || !(o.t >= 0) || !Array.isArray(o.j)) return null;
    var out = { d: int(o.d, 0, 1e7), p: [], j: [], all: o.all ? 1 : 0, b: int(o.b, 0, J.KEEP), t: Math.min(1e9, o.t), r: int(o.r, 0, 1e9) }, seen = {};
    if (Array.isArray(o.p)) out.p = o.p.filter(function (x) { return typeof x === 'number' && x > 0 && x < 1e7 && x === Math.floor(x); }).slice(-J.DAYS);
    o.j.slice(0, J.PICK).forEach(function (x) {
      if (!x || typeof x !== 'object' || typeof x.i !== 'string' || seen[x.i] || !(x.g >= 1 && x.g <= 1e6)) return;
      seen[x.i] = 1;
      var y = { i: x.i.slice(0, 24), n: Math.min(x.g, typeof x.n === 'number' && x.n > 0 ? x.n : 0), g: x.g, a: typeof x.a === 'string' ? x.a.slice(0, 24) : typeof x.a === 'number' && isFinite(x.a) ? x.a : 0 }, k, c = 0;
      if (x.d) { y.d = 1; y.n = y.g; }
      if (x.s && typeof x.s === 'object') { y.s = {}; for (k in x.s) if (c++ < 60 && x.s[k] > 0 && isFinite(x.s[k])) y.s[String(k).slice(0, 24)] = Math.min(1e6, x.s[k]); }
      out.j.push(y);
    });
    if (!out.j.length || !out.d) { out.d = 0; out.j = []; out.all = 0; }
    return out;
  };

  // ---------------------------------------------------------------- one game's jobs
  J.make = function (cfg) {
    var core = cfg.core, list = cfg.list, by = {}, api = { list: list, now: function () { return J.now(); } };
    var look = 0, last = {}, touched = null, shown = {};   // seconds to the next look; when each "in a row" job last counted; when any job did; the one the line shows, and when it last counted
    var sec = cfg.sec || J.BOOST; api.share = cfg.share || J.SHARE; api.mins = Math.round(sec / 60);   // how long this game's prize boost lasts
    list.forEach(function (d) { by[d.id] = d; });

    function st() {
      var S = cfg.state();
      if (!S.jobs) S.jobs = { d: 0, p: [], j: [], all: 0, b: 0, t: Math.max(0, +cfg.played() || 0), r: run() };
      return S.jobs;
    }
    function run() { return Math.floor(+cfg.run() || 0); }
    function can(d, j) { var f = j && d.keep || d.ok; return !f || !!f(core, j && j.a); }
    function size(d, a) { return Math.max(1, Math.round(typeof d.n === 'function' ? d.n(core, a) : d.n)); }
    // the first `n` jobs of the day's order that can be done and are not in `have`: from new groups first, then any
    function pick(day, n, have) {
      var used = {}, grp = {}, out = [], o = J.order(day, list);
      have.forEach(function (j) { used[j.i] = 1; if (by[j.i]) grp[by[j.i].g] = 1; });
      for (var pass = 0; pass < 2; pass++) o.forEach(function (d) {
        if (out.length >= n || used[d.id] || (!pass && grp[d.g]) || !can(d)) return;
        used[d.id] = 1; grp[d.g] = 1;
        var a = d.a ? d.a(core, day) : 0; out.push({ i: d.id, n: 0, g: size(d, a), a: a });
      });
      return out;
    }
    // a day is new once: not one already used, and later than the last one (or the last one was a clock days ahead)
    function isNew(s, day) { return s.p.indexOf(day) < 0 && day !== s.d && (day > s.d || day < s.d - 2); }
    api.look = function () {
      var s = st(); if (s.t < J.WAIT) return;
      var day = J.day(api.now());
      if (isNew(s, day) && !(s.j.length && touched != null && s.t - touched < J.BUSY)) {
        var first = !s.p.length;
        s.d = day; s.p.push(day); if (s.p.length > J.DAYS) s.p.shift(); s.j = pick(day, J.PICK, []); s.all = 0; s.r = run(); last = {}; touched = null;
        if (first && s.j.length && cfg.emit) cfg.emit({ first: true });
      }
      if (!s.d) return;
      s.j = s.j.filter(function (j) { return j.d || (by[j.i] && can(by[j.i], j)); });
      if (s.j.length < J.PICK && !s.all) s.j = s.j.concat(pick(s.d, J.PICK - s.j.length, s.j));
      var over = run() !== s.r; s.r = run();
      s.j.forEach(function (j) {
        if (j.d) return;
        var d = by[j.i], was = j.g; if (over && j.n < was) {
          j.g = Math.min(was, d.key ? Math.max(size(d, j.a), j.n + 1) : size(d, j.a));   // (different ones can't be halved: at least one more to do)
          if (!d.key && j.g < was) j.n = Math.min(j.g - 1, Math.floor(j.n * j.g / was));
        }
        if (d.gap && j.n && j.n < j.g && !(s.t - last[j.i] <= d.gap)) j.n = 0;   // the row is broken
        if (j.n >= j.g) finish(s, j);
      });
    };
    api.tick = function (dt) {
      var s = st(); s.t += dt; look -= dt;
      if (look <= 0) { look = 1; api.look(); }
      if (cfg.tick) cfg.tick(dt);
    };
    function finish(s, j) {
      j.d = 1; j.n = j.g; delete j.s;
      var on = s.b >= J.KEEP, all = 0;
      if (on) cfg.boost(sec); else s.b++;
      if (!s.all && s.j.length >= J.PICK && s.j.every(function (x) { return x.d; })) { s.all = 1; all = api.prize(); cfg.gift(all); }
      if (cfg.emit) cfg.emit({ done: j.i, title: api.title(j), on: on, all: all });
    }
    api.did = function (on, e) {
      var s = cfg.state().jobs; if (!s || !s.d) return;
      s.j.slice().forEach(function (j) {
        var d = by[j.i]; if (j.d || !d || d.on !== on) return;
        var h = d.hit ? +d.hit(e, j, core) : 1; if (h < 0) j.n = 0; if (!(h > 0)) return;
        if (d.key) { var k = String(d.key(e, j, core)), n = 0; j.s = j.s || {}; j.s[k] = (j.s[k] || 0) + h; for (k in j.s) if (j.s[k] >= (d.per || 1)) n++; j.n = n; }
        else if (d.gap) { j.n = s.t - last[j.i] <= d.gap ? j.n + h : h; last[j.i] = s.t; }
        else if (d.most) j.n = Math.max(j.n, h);
        else j.n += h;
        touched = s.t; if (shown.i !== j.i && !(s.t - shown.t < 5)) shown.i = j.i; if (shown.i === j.i) shown.t = s.t;   // two jobs at once: the line does not flicker
        if (j.n >= j.g) finish(s, j);
      });
    };
    // for tests and dev tools: today is these jobs, just picked
    api.only = function (ids) {
      var s = st(), day = J.day(api.now()); s.t = Math.max(s.t, J.WAIT); s.d = day; if (s.p.indexOf(day) < 0) s.p.push(day); s.all = 0; s.r = run(); last = {}; touched = null;
      s.j = ids.map(function (id) { var d = by[id], a = d.a ? d.a(core, day) : 0; return { i: id, n: 0, g: size(d, a), a: a }; });
      return s.j;
    };
    // today's jobs, and the first one still to do with this `on` (what the page needs for its own hooks)
    api.today = function () { var s = cfg.state().jobs; return s && s.d && s.t >= J.WAIT ? s.j : []; };
    api.wants = function (on) { return api.today().filter(function (j) { return !j.d && by[j.i] && by[j.i].on === on; })[0] || null; };
    api.def = function (id) { return by[id]; };
    api.ready = function () { return api.today().length > 0; };
    api.kept = function () { var s = cfg.state().jobs; return s ? s.b : 0; };
    api.keptTx = function () { var b = api.kept(); return L(b === 1 ? '1 boost ready to start' : '{n} boosts ready to start', { n: b }); };
    api.coin = cfg.coin;
    api.allDone = function () { var t = api.today(); return t.length > 0 && t.every(function (j) { return j.d; }); };
    api.prize = function () { return Math.max(1, Math.round(api.share * (+cfg.gain() || 0))); };
    api.use = function () { var s = cfg.state().jobs; if (!s || !(s.b > 0)) return false; s.b--; cfg.boost(sec); return true; };

    // ---- words
    function words(j) { var d = by[j.i], v = { n: j.g, p: d.per || 1, s: d.gap || 0 }, m = d.v ? d.v(core, j) : null; for (var k in m) v[k] = m[k]; return v; }
    api.title = function (j) { return L(by[j.i].t, words(j)); };
    api.how = function (j) { return L(by[j.i].how, words(j)); };
    api.count = function (j) { return Math.floor(j.n) + '/' + j.g; };
    // what the line by the goal says: the job worked on last or the first one left, then the boosts kept, then nothing
    api.line = function () {
      var left = api.today().filter(function (j) { return !j.d && by[j.i]; }), j = left.filter(function (x) { return x.i === shown.i; })[0] || left.filter(function (x) { return x.n > 0; })[0] || left[0];
      if (j) return { i: j.i, text: api.title(j), n: api.count(j), p: j.n / j.g };
      var b = api.ready() ? api.kept() : 0;
      return b ? { text: api.keptTx(), n: 'x2', p: 1, boost: true } : null;
    };
    api.card = function () {
      var kept = api.kept(), h = '<div class="tj-all"><p class="tj-p">' + esc(L('Three small jobs a day, the same three for everyone. Do them or skip them: nothing is lost.')) + '</p>';
      api.today().forEach(function (j) {
        if (!by[j.i]) return;
        h += '<div class="tj-j' + (j.d ? ' tj-done' : '') + '"><i class="tj-c" aria-hidden="true">' + (j.d ? '✓' : '') + '</i><div class="tj-g"><b>' + esc(api.title(j)) + '</b>' +
          (j.d ? '' : '<span>' + esc(api.how(j)) + '</span>') + '<div class="tj-b"><i style="width:' + Math.round(100 * j.n / j.g) + '%"></i></div></div><em>' + (j.d ? esc(L('Finished')) : api.count(j)) + '</em></div>';
      });
      h += '<div class="tj-w"><div><b>' + esc(L('Each job')) + '</b><span>' + esc(mins('a x2 boost for {n} minutes', api.mins)) + '</span></div><div class="' + (api.allDone() ? 'tj-got' : '') + '"><b>' + esc(L('All three')) + '</b><span>' + (api.allDone() ? '✓ ' + esc(L('Finished')) : esc(cfg.coin(api.prize()))) + '</span></div></div>';
      var dots = ''; for (var i = 0; i < J.KEEP; i++) dots += '<i class="' + (i < kept ? 'tj-on' : '') + '">x2</i>';
      h += '<div class="tj-k"><div class="tj-d" role="img" aria-label="' + esc(L('Boosts kept: {n} of {m}', { n: kept, m: J.KEEP })) + '">' + dots + '</div><button type="button" class="tj-go" data-tj="use"' + (kept ? '' : ' disabled') + '>' + esc(mins('Start x2 for {n} minutes', api.mins)) + '</button></div>';
      h += '<p class="tj-p tj-s">' + esc(kept >= J.KEEP ? L('Your shelf is full: the next one you win starts right away.') : L('Boosts you win wait here until you start them. Room for {m}.', { m: J.KEEP })) + (api.allDone() ? ' ' + esc(L('Three new jobs tomorrow.')) : '') + '</p></div>';
      return h;
    };
    return api;
  };

  // ---------------------------------------------------------------- the page
  var CSS = '.tj-line{display:flex;align-items:center;gap:7px;border:0;cursor:pointer;text-align:left;font:800 13px/1.15 var(--tj-font,inherit);color:var(--tj-ink,#1d2b44);background:var(--tj-bg,#fff);border-radius:12px;padding:5px 9px;min-height:32px;max-width:100%;box-sizing:border-box}' +
    '.tj-line[hidden]{display:none!important}.tj-line svg{width:17px;height:17px;flex:none}.tj-line span{flex:1;min-width:0;overflow-wrap:anywhere}' +
    '.tj-line b{flex:none;font-weight:900;color:var(--tj-hi,#17a84f);white-space:nowrap}.tj-line.tj-ready b{color:#fff;background:var(--tj-hi,#17a84f);border-radius:8px;padding:2px 7px}' +
    '.tj-p{margin:0 0 10px;font-size:14px;line-height:1.35;color:var(--tj-dim,#5a6780)}.tj-s{margin:8px 0 0;font-size:12.5px}' +
    '.tj-j{display:flex;align-items:flex-start;gap:10px;background:var(--tj-row,#f3f5f9);border-radius:14px;padding:10px 12px;margin-bottom:7px;color:var(--tj-ink,#1d2b44)}' +
    '.tj-c{flex:none;width:24px;height:24px;border-radius:8px;border:2.5px solid var(--tj-line,#c9d2e0);box-sizing:border-box;font:900 15px/19px system-ui,sans-serif;text-align:center;color:#fff}' +
    '.tj-g{flex:1;min-width:0}.tj-g b{display:block;font-size:15px;line-height:1.25}.tj-g span{display:block;font-size:12.5px;line-height:1.35;color:var(--tj-dim,#5a6780);margin-top:2px}' +
    '.tj-b{height:7px;border-radius:9px;background:var(--tj-line,#dfe5ef);margin-top:7px;overflow:hidden}.tj-b i{display:block;height:100%;border-radius:9px;background:var(--tj-hi,#17a84f)}' +
    '.tj-j em{flex:none;font-style:normal;font-weight:900;font-size:14px;white-space:nowrap}' +
    '.tj-done .tj-c{background:var(--tj-hi,#17a84f);border-color:var(--tj-hi,#17a84f)}.tj-done em{color:var(--tj-hi,#17a84f)}' +
    '.tj-w{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:9px}.tj-w>div{border:2px dashed var(--tj-line,#dfe5ef);border-radius:14px;padding:8px 10px;color:var(--tj-ink,#1d2b44);text-align:center}.tj-w b{display:block;font-size:12.5px;color:var(--tj-dim,#5a6780)}.tj-w span{font-weight:900;font-size:14px;line-height:1.25}.tj-w .tj-got span{color:var(--tj-hi,#17a84f)}' +
    '.tj-k{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.tj-d{display:flex;gap:5px}.tj-d i{width:38px;height:38px;border-radius:11px;border:2.5px dashed var(--tj-line,#c9d2e0);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:900 14px/1 system-ui,sans-serif;color:var(--tj-line,#c9d2e0)}' +
    '.tj-d .tj-on{border:0;color:#fff;background:linear-gradient(#ffb31f,#ff7a1a)}' +
    '.tj-go{flex:1;min-width:170px;min-height:44px;border:0;border-radius:13px;cursor:pointer;font:900 15px/1.2 var(--tj-font,inherit);color:#fff;background:linear-gradient(#ffa51f,#f0650f);padding:9px 14px}.tj-go[disabled]{background:var(--tj-line,#c9d2e0);color:var(--tj-dim,#5a6780);cursor:default}' +
    '.tj-all{display:flex;flex-direction:column}' +
    '@media (max-height:500px){.tj-k{order:-1;padding:0 0 9px}.tj-w>div{padding:4px 10px}.tj-j{padding:7px 12px}}' +
    '.tj-line:focus-visible,.tj-go:focus-visible{outline:3px solid var(--tj-hi,#17a84f);outline-offset:2px}';
  var ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="3" fill="#fff" stroke="#6b4a2a" stroke-width="2"/><rect x="8.5" y="2" width="7" height="4.5" rx="1.6" fill="#ffb31f" stroke="#6b4a2a" stroke-width="1.6"/><path d="M8 13l3 3 5.5-6" fill="none" stroke="#17a84f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var styled = false;
  function style() { if (styled || !root.document) return; styled = true; var s = root.document.createElement('style'); s.textContent = CSS; root.document.head.appendChild(s); }
  // keeps the button (class tj-line) by the goal up to date; call it as often as the rest of the HUD. hide: say nothing now
  J.line = function (el, jobs, hide) {
    style();
    var x = hide ? null : jobs.line(), key = x ? x.text + '|' + x.n : '';
    if (el._tj === key) return; el._tj = key; el.hidden = !x; if (!x) return;
    el.classList.toggle('tj-ready', !!x.boost);
    el.innerHTML = ICO + '<span>' + esc(x.text) + '</span><b>' + esc(x.n) + '</b>';
    el.setAttribute('aria-label', L("Today's jobs") + ': ' + x.text + ' ' + x.n);
  };
  J.wire = function (box, jobs, redraw) {
    style();
    var b = box.querySelector('[data-tj="use"]'); if (b) b.addEventListener('click', function () { if (jobs.use()) redraw(); });
  };
  J.style = style;

  // the words every game shares; a game's own jobs have theirs in its es.js
  J.ES = {
    "Today's jobs": 'Tareas de hoy',
    'Three small jobs a day, the same three for everyone. Do them or skip them: nothing is lost.': 'Tres tareas pequeñas al día, las mismas para todos. Hazlas o sáltatelas: no se pierde nada.',
    'Three small jobs a day, each with a prize. Tap the line by the goal to see them.': 'Tres tareas pequeñas al día, cada una con premio. Toca la línea junto a la meta para verlas.',
    'Each job': 'Cada tarea', 'All three': 'Las tres', 'Finished': 'Hecho',
    'a x2 boost for {n} minutes': 'un potenciador x2 de {n} minutos', 'a x2 boost for 1 minute': 'un potenciador x2 de 1 minuto',
    'Start x2 for {n} minutes': 'Activar x2 durante {n} minutos', 'Start x2 for 1 minute': 'Activar x2 durante 1 minuto',
    'Boosts kept: {n} of {m}': 'Potenciadores guardados: {n} de {m}',
    '1 boost ready to start': '1 potenciador listo para usar', '{n} boosts ready to start': '{n} potenciadores listos para usar',
    'Boosts you win wait here until you start them. Room for {m}.': 'Los potenciadores que ganas esperan aquí hasta que los actives. Caben {m}.',
    'Your shelf is full: the next one you win starts right away.': 'Ya no caben más: el próximo que ganes empieza al momento.',
    'Three new jobs tomorrow.': 'Mañana, tres tareas nuevas.',
    'Job done: you won a x2 boost for {n} minutes': 'Tarea hecha: ganas un potenciador x2 de {n} minutos',
    'Job done, and your shelf was full: x2 is on for {n} minutes': 'Tarea hecha, y ya no cabían más: x2 activado durante {n} minutos',
    'Job done: you won a x2 boost for 1 minute': 'Tarea hecha: ganas un potenciador x2 de 1 minuto',
    'Job done, and your shelf was full: x2 is on for 1 minute': 'Tarea hecha, y ya no cabían más: x2 activado durante 1 minuto',
    'All three jobs done: {c}': 'Las tres tareas hechas: {c}'
  };
  // what to say (the page's toasts) on the very first day, and when a job is finished: the prize, then the big prize
  J.says = function (e, jobs) {
    if (e.first) return [L('Three small jobs a day, each with a prize. Tap the line by the goal to see them.')];
    var a = [mins(e.on ? 'Job done, and your shelf was full: x2 is on for {n} minutes' : 'Job done: you won a x2 boost for {n} minutes', jobs.mins)];
    if (e.all) a.push(L('All three jobs done: {c}', { c: jobs.coin(e.all) }));
    return a;
  };
  if (root.BackRoomLang && root.BackRoomLang.add) root.BackRoomLang.add(J.ES);

  if (typeof module !== 'undefined' && module.exports) module.exports = J;
  else root.TycoonJobs = J;
})(typeof window !== 'undefined' ? window : globalThis);
