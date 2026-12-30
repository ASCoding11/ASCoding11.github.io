/*
 * Wet Paint: what the guard knows about the computer's thieves (WP.casebook), for a round played alone as the guard.
 *
 * Every visitor is an exact double of one of three (js/cast.js, an owner's rule), so a clue is never about what somebody wears beyond that.
 * There is one file for each thief, with up to three clues in it:
 *   look    which of the three they are. About nineteen people fit
 *   where   the room they are in, or on the way to. Given while at most two visitors of that look are there or going there, so at most three fit
 *           (or once 'glance' is known, which nobody else does at all)
 *   deed    what they do: 'glance' looks over their shoulder, 'back' is back at a picture they drew, 'tube' carries one out, 'prints' leaves wet footprints.
 *           While a deed stands, no visitor of that look does it, so whoever fits all three is the thief
 * On levels with k.level.shy (how many of them at a time, 0 to 1) some visitors look over their shoulder for a while too (shy()), as often as a thief: without a clue it proves nothing. Before
 * that clue about a look can be given, its doubles have to have kept still for STILL seconds, so nobody who was just seen at it fits.
 * The visitors are kept apart by where they choose to go next (rule(), asked by js/crowd.js). Nobody is ever moved or changed.
 * A clue is checked at every step: once it no longer holds it is crossed out (gone), and dropped a little later. It is never left false.
 *
 * WHO TELLS: a visitor who had the thief in sight (a speech bubble; what they say is worked out when you get there, so it is true then), or on the
 * levels with a radio the control room. offer() sees to it that there is always something to go on: a new source after k.level.gap seconds with nothing
 * to act on, or k.level.more seconds after the last clue. warn() is asked by js/rogues.js before a swap: no picture is taken without a sign first.
 *
 *   var b = WP.casebook(k)       k: { job, crowd, list: the thieves, pos, line, level, prints, spots, ask(p, file, what), radio(text, file), alarm(w) }
 *   b.step(dt)
 *   b.tell(file)                 the next clue, now known to the player: 'look', 'where' or 'deed'; '' if there is nothing new to say
 *   b.fits(p, file)              how many of its standing clues fit this person; -1 if one of them does not
 *   b.sure(p)                    do three clues about one thief all fit this person?
 *   b.glancers                   do visitors look over their shoulder too on this level?
 *   b.files                      [{ t, look, where: { room, from, at, gone }, deed: { what, work, room, at, gone }, news }]
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, MAP = WP.MAP, SAW = 40, SHOWN = 7, PEEK = 1.3, STILL = 6;

  WP.casebook = function (k) {
    var job = k.job, crowd = k.crowd, soon = false /* told what they do but not where: the room follows shortly */, idle = 0, since = 0, tick = 0, warned = -99, files = k.list.map(function (t) { return { t: t, look: false, where: null, deed: null, news: 0 }; });
    function thief(p) { return k.list.some(function (t) { return t.p === p && !t.caught; }); }
    function doubles(id) { return crowd.people.filter(function (p) { return p.id === id && !p.guard && !p.gone && !p.jailed && !thief(p); }); }
    function room(p) { var R = MAP.at(p.x, p.z); return R ? R.id : ''; }
    // the room a thief is in, or making for
    function place(t) { var q = t.at === 'going' && t.to ? MAP.at(t.to.x, t.to.z) : null; return (q || MAP.at(t.p.x, t.p.z) || { id: '' }).id; }
    function holds(q) { return q && !q.gone; }
    // are they in that room, or is any walk they have planned going there or through it?
    function through(w, id) { return crowd.through({ pts: w }, id); }
    function due(p, id) { return room(p) === id || (!p.ctl && (p.place.room === id || p.legs.some(function (g) { return g.place.room === id || (g.path && g.t1 > crowd.time() && through(g.path, id)); }))); }
    function few(t, id) { return doubles(t.p.id).filter(function (p) { return due(p, id); }).length < 3; }
    function at(p, work) { return p.place && p.place.work === work && !p.ctl; }
    // something that only this one of all who look like them is doing now
    function doing(f) {
      var t = f.t, id = place(t), same = doubles(t.p.id); if (k.prints.on(t.p) && !(holds(f.deed) && !holds(f.where))) return { what: 'prints', room: id }; if (!f.where || f.where.gone) return { what: 'glance', room: '' };
      if (t.at === 'there' && t.plan === 'swap' && t.w && t.w.by === t && !same.some(function (p) { return at(p, t.w.id); })) return { what: 'back', work: t.w.id, room: id };
      if (t.carry && id && !same.some(function (p) { return p.tube && due(p, id); })) return { what: 'tube', room: id };
      return { what: 'glance', room: '' };
    }
    // (and as soon as there is nothing to go on: the next clue is due before long and must not have to wait for them)
    function glances(f) { return !f.t.caught && f.look && ((holds(f.deed) && f.deed.what === 'glance') || (idle > k.level.gap - STILL - PEEK && !holds(f.deed)) || (upto(f) === 'deed' && doing(f).what === 'glance')); }
    function shy(dt) {
      var hush = {}; if (!k.level.shy) return; files.forEach(function (f) { if (glances(f)) hush[f.t.p.id] = true; });
      crowd.people.forEach(function (p) {
        if (p.guard) return; if (p.ctl) { if (p.peek && !k.list.some(function (t) { return t.p === p; })) p.peek = 0; return; } var s = p.shy || (p.shy = { on: Math.random() < k.level.shy, t: Math.random() * 20, k: 1, over: 1 }); s.t -= dt; if (s.t < 0) { s.on = Math.random() < k.level.shy; s.t = 12 + Math.random() * 14; } if (!s.on || hush[p.id] || p.gone || p.flee || p.jailed) { p.peek = 0; s.k = 1; return; }
        s.k -= dt; if (s.k < -PEEK) { s.k = (0.6 + Math.random() * 0.8) * (k.level.nerves || 4); s.over = Math.random() < 0.5 ? 1 : -1; } p.peek = s.k < 0 ? s.over * 1.35 * Math.sin(Math.min(1, -s.k / PEEK) * Math.PI) : 0; if (p.peek) p.peeked = job.time;
      });
    }
    function next(f) {
      var n = upto(f); if (n === 'deed' && k.level.shy && doing(f).what === 'glance' && doubles(f.t.p.id).some(function (p) { return p.peeked !== undefined && job.time - p.peeked < STILL; })) return ''; return n;
    }
    function upto(f) {
      var t = f.t, id = place(t), d; if (t.caught) return ''; if (!f.look) return 'look'; if (!holds(f.where) && id && (few(t, id) || (holds(f.deed) && f.deed.what === 'glance'))) return 'where';
      if (!holds(f.deed) || (!holds(f.where) && f.deed.what !== 'glance')) return 'deed'; if (f.deed.what === 'glance' && holds(f.where) && few(t, id)) { d = doing(f); if (d.what !== 'glance') return 'deed'; } return '';
    }
    function tell(f) {
      var n = next(f), t = f.t; if (!n) return ''; since = 0; f.news = job.time;
      if (n === 'look') f.look = true; else if (n === 'where') f.where = { room: place(t), from: t.from && t.from !== place(t) ? t.from : '', at: job.time, gone: 0 }; else { f.deed = doing(f); f.deed.at = job.time; f.deed.gone = 0; if (!holds(f.where)) soon = true; } return n;
    }
    // does it still hold?
    function check(f) {
      var t = f.t, w = f.where, d = f.deed, here = room(t.p), now = job.time; if (f.id !== t.p.id) { if (f.id) { f.look = false; f.where = f.deed = null; } f.id = t.p.id; }
      if (here && here !== t.here) { if (t.here) t.from = t.here; t.here = here; }
      if (holds(w) && (t.caught || (place(t) !== w.room && here !== w.room))) { w.gone = now || 0.01; if (k.level.renew && !t.caught) f.renew = 1.5; }
      if (holds(d) && (t.caught || (d.what === 'prints' ? !k.prints.on(t.p) : d.what === 'tube' ? !t.carry || doubles(t.p.id).some(function (p) { return p.tube && room(p) === d.room; }) : d.what === 'back' ? !(t.at === 'there' && t.w && t.w.id === d.work) : false))) d.gone = now || 0.01;
      if (w && w.gone && now - w.gone > SHOWN) f.where = null; if (d && d.gone && now - d.gone > SHOWN) f.deed = null;
    }
    function fits(p, f) {
      var n = 0, w = f.where, d = f.deed; if (p.guard || p.jailed || p.gone) return -1; if (f.look) { if (p.id !== f.t.p.id) return -1; n++; }
      if (holds(w)) { if (room(p) !== w.room) return -1; n++; }
      if (holds(d)) { if (d.what === 'glance' ? !thief(p) : d.what === 'prints' ? !k.prints.on(p) : d.what === 'tube' ? !p.tube : !(at(p, d.work) || (p === f.t.p))) return -1; n++; } return n;
    }
    // where may this visitor go next? No third one of a thief's look into any room, and nobody of that look to do what a standing clue names
    function rule(p) {
      var mine = files.filter(function (f) { return !f.t.caught && f.t.p.id === p.id; }), n = {}; if (!mine.length) return null; crowd.people.forEach(function (q) { if (q !== p && q.id === p.id && !q.guard && !q.gone && !q.ctl) { var in_ = {}; in_[room(q)] = in_[q.place.room] = true; q.legs.forEach(function (g) { in_[g.place.room] = true; }); for (var r in in_) n[r] = (n[r] || 0) + 1; } });
      var ok = function (q) { return (n[q.room] || 0) < (busy[q.room] ? 1 : 2) && !mine.some(function (f) { var d = f.deed; return holds(d) && ((d.work && q.work === d.work) || (d.what === 'tube' && p.tube && q.room === d.room)); }); };
      ok.way = function (w) { return !mine.some(function (f) { return holds(f.where) && through(w.pts, f.where.room); }); }; return ok;
    }
    function acting() { return !!(job.tip && job.tip.till > job.time) || job.clues.length > 0 || k.spots().length > 0 || files.some(function (f) { return !f.t.caught && holds(f.where); }); }
    // a new source for the file that is furthest along: a visitor who saw them, the nearer to the player the better, or the control room
    function offer(radio) {
      var open = files.filter(next).sort(function (a, b) { return (b.look + !!holds(b.where)) - (a.look + !!holds(a.where)) || a.news - b.news; }), i, f, best, bd;
      for (i = 0; i < open.length; i++) {
        f = open[i]; best = null; bd = 1e9; crowd.people.forEach(function (p) { var s = p.saw, d; if (!s || s.t !== f.t || job.time - s.at > SAW || p.guard || p.gone || p.ctl || p.flee || p.jailed) return; d = (p.x - k.pos.x) * (p.x - k.pos.x) + (p.z - k.pos.z) * (p.z - k.pos.z) + (p.walk ? 60 : 0); if (d < bd) { bd = d; best = p; } });
        if (best && k.ask(best, f, next(f))) { since = idle = 0; return true; }
        if (radio && (k.level.renew || idle > k.level.gap + 2)) { i = tell(f); k.radio(i, f); idle = i === 'look' ? k.level.gap - 2 : 0; return true; }          // (a look alone is nowhere to go: the next one follows)
      } return false;
    }
    function step(dt) {
      files.forEach(check); shy(dt); tick -= dt; since += dt; idle = acting() ? 0 : idle + dt; if (soon && !acting()) { soon = false; idle = Math.max(idle, k.level.gap - 1); }
      if (tick <= 0) { tick = 0.4; files.forEach(function (f) { var t = f.t; if (t.caught || t.plan === 'flee') return; crowd.people.forEach(function (p) { var dx = p.x - t.p.x, dz = p.z - t.p.z; if (!p.guard && !p.ctl && !p.gone && dx * dx + dz * dz < 81 && k.line(p.x, p.z, t.p.x, t.p.z)) p.saw = { t: t, at: job.time }; }); }); }
      files.forEach(function (f) { if (f.renew > 0 && (f.renew -= dt) <= 0) { f.renew = 0; if (next(f) === 'where') k.radio(tell(f), f); } });
      if (idle > k.level.gap) offer(true); else if (since > k.level.more && !job.clues.length) { if (!offer(false)) since -= 2; }
    }
    var busy = {}; job.wanted.forEach(function (w) { busy[w.p.room] = true; });      // the rooms of the three pictures: one fewer there, since that is where the clues will be about
    crowd.rule = rule;
    return {
      files: files, glancers: !!k.level.shy, step: step, tell: tell, next: next, fits: fits, offer: offer, few: few, idle: function () { return idle; },
      sure: function (p) { return files.some(function (f) { return !f.t.caught && f.look && holds(f.where) && holds(f.deed) && fits(p, f) === 3; }); },
      // before a swap: has there been a sign in the last ten seconds? If not, the picture's own alarm says that somebody stands too close
      warn: function (w, q) { if (job.time - warned < 10) return; warned = job.time; k.alarm(w, q); },
      known: function (t) { var f = files[t.i]; return f.look + !!holds(f.where) + !!holds(f.deed); },
      // the file with the most clues that hold (of two alike, the one with the newest), and how many
      best: function () { var b = null; files.forEach(function (f) { var n = f.t.caught ? 0 : f.look + !!holds(f.where) + !!holds(f.deed); if (n && (!b || n > b.n || (n === b.n && f.news > b.f.news))) b = { f: f, n: n }; }); return b; },
      free: function () { crowd.rule = null; crowd.people.forEach(function (p) { p.saw = p.shy = null; p.peek = 0; p.peeked = undefined; }); }
    };
  };
})();
