/*
 * Wet Paint: could that have happened? (WP.fair.) In an online round every screen keeps a record of where each player has been
 * and for how long they have been at what, and holds what they say they did against it. Nothing here touches the line or the
 * screen: js/online.js feeds it and decides what to do with the answer.
 *
 *   fair.make(guard, home, t, late, from)   a record for one player. home: where they stand when the countdown begins (from); t: when the round starts; late: you came in later
 *                                      (at t), so the first place heard is where they are
 *   fair.report(rec, now, { t, x, z, pose, at }, jail, freed)
 *                                      one report of theirs: true if they can have got there, false if not (then nothing changes, and the next
 *                                      one is measured from the last place that was possible, so somebody honest is never stuck)
 *   fair.judge(e, c)                   one entry of the log: true, false, or null when this screen did not see enough to say.
 *                                      false only on clear evidence. c: what js/online.js knows (see facts there)
 *
 * All times are in ms on the clock everybody shares, all places in metres.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, MAP = WP.MAP;
  var FAST = { t: 3.85, g: 4.07 }, EXTRA = 1.1, SPARE = 1.5,      // top speeds, a tenth more for a clock that is a little off, and metres in hand
    AHEAD = 1500, KEEP = 30000, GAP = 2000,                       // a report may be this far ahead of the clock; how long places are kept; a silence longer than this is a gap
    POSE = { sketch: 1, kneel: 2, reach: 3 }, FAR = 60;
  var F = WP.fair = { FAST: FAST, SPARE: SPARE, GAP: GAP };

  function gap(ax, az, bx, bz) { return Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz)); }

  // ---- the building. Furniture is left out of it: only walls count
  function open(i, j) { if (i < 0 || j < 0 || i >= MAP.W || j >= MAP.D) return false; var c = j * MAP.W + i; return MAP.kind[c] >= 2; }
  function floor(x, z) { return open(MAP.ci(x), MAP.cj(z)) || [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(function (o) { return open(MAP.ci(x + o[0]), MAP.cj(z + o[1])); }); }
  function clear(ax, az, bx, bz) {
    var n = Math.ceil(gap(ax, az, bx, bz) / 0.1), i; for (i = 1; i < n; i++) if (!open(MAP.ci(ax + (bx - ax) * i / n), MAP.cj(az + (bz - az) * i / n))) return false; return true;
  }
  // how far it is on foot, in metres, or Infinity when it is more than `most`. Distances in twentieths of a metre: 5 straight on, 7 across
  var best = null, mark = null, turn = 0;
  function walk(ax, az, bx, bz, most) {
    var W = MAP.W, lim = Math.min(most, FAR) * 20, from = MAP.cj(az) * W + MAP.ci(ax), to = MAP.cj(bz) * W + MAP.ci(bx), q = [], d, c, l, i, j, a, b, k, n; if (from === to) return 0;
    if (!best || best.length !== W * MAP.D) { best = new Uint16Array(W * MAP.D); mark = new Uint32Array(W * MAP.D); } turn++; best[from] = 0; mark[from] = turn; q[0] = [from];
    for (d = 0; d <= lim; d++) {
      l = q[d]; if (!l) continue; q[d] = null;
      for (k = 0; k < l.length; k++) {
        c = l[k]; if (best[c] !== d) continue; if (c === to) return d / 20; i = c % W; j = (c - i) / W;
        for (b = -1; b <= 1; b++) for (a = -1; a <= 1; a++) {
          if (!a && !b || !(open(i + a, j + b) || c + b * W + a === to) || (a && b && !open(i + a, j) && !open(i, j + b))) continue;
          n = d + (a && b ? 7 : 5); a = +a; if (mark[c + b * W + a] === turn && best[c + b * W + a] <= n) continue; mark[c + b * W + a] = turn; best[c + b * W + a] = n; (q[n] = q[n] || []).push(c + b * W + a);
        }
      }
    }
    return Infinity;
  }
  F.clear = clear; F.walk = walk; F.floor = floor;

  // ---- where they are
  F.make = function (guard, home, t, late, from) {
    return { guard: guard, v: (guard ? FAST.g : FAST.t) * EXTRA, home: home, start: late ? 0 : from || t, x: late ? null : home[0], z: late ? null : home[1], t: late ? t : from || t, t0: late ? 0 : t, left: SPARE, pose: 0, at: -1, trail: [], all: [t], work: {}, unheard: late ? 8000 : 0, used: {}, jt: 0, ft: 0, from: null, came: 0, quiet: null, looked: 0, bad: 0, why: '' };
  };
  function inside(c, x, z, m) { return x > c[0] - m && x < c[2] + m && z > c[1] - m && z < c[3] + m; }
  F.report = function (r, now, p, jail, freed) {
    var dt = (p.t - r.t) / 1000, hush, d, room, jump = false, cell = WP.CELL;
    function no(why) { r.bad++; r.why = why; return false; }
    if (r.came && now - r.came > GAP) r.quiet = [r.came, now]; r.came = now;      // (by this clock: when nothing came at all)
    if (p.t > now + AHEAD) return no('clock');
    hush = p.t - r.all[r.all.length - 1]; if (hush > 0) { r.all.push(p.t); while (r.all[0] < p.t - KEEP) r.all.shift(); }      // (a report that is turned down is still not a silence)
    if (p.t < r.start) return gap(r.home[0], r.home[1], p.x, p.z) < SPARE || no('early');
    if (r.trail.length && dt <= 0) return false; if (!floor(p.x, p.z)) return no('solid');
    if (r.x === null) jump = true;
    else {
      d = gap(r.x, r.z, p.x, p.z); room = Math.min(r.left, SPARE) + r.v * Math.max(0, dt);
      // the jumps there are: into the cell once caught, out of it again, back to where you were when a catch is taken back, and to your start when your page loads again
      if (jail && r.jt !== jail.t && inside(cell, p.x, p.z, 0)) { jump = true; r.jt = jail.t; r.from = [r.x, r.z]; }
      else if (jail && (r.jt === jail.t || p.t - jail.t > 6000) && !inside(cell, p.x, p.z, 0.3)) return no('cell');
      else if (!jail && r.jt && freed > r.jt && r.ft !== freed && WP.fair.places.some(function (q) { return gap(q.x, q.z, p.x, p.z) < 1.5; }) && d > room) { jump = true; r.ft = freed; r.jt = 0; }
      else if (!jail && r.jt && !(freed > r.jt) && r.from && gap(r.from[0], r.from[1], p.x, p.z) < 4 && d > room) { jump = true; r.jt = 0; }
      else if (!jail && dt > 2.5 && d > room && gap(r.home[0], r.home[1], p.x, p.z) < 2) jump = true;
      else if (d > room) return no('fast');
      else if (!clear(r.x, r.z, p.x, p.z)) { if (now - r.looked < 400) return no('wall'); if (walk(r.x, r.z, p.x, p.z, room * 1.1 + 1.5) === Infinity) { r.looked = now; return no('wall'); } }
      if (!jump && dt * 1000 <= GAP && d < 1 && r.pose && p.t > r.t0) r.work[r.pose + ':' + r.at] = (r.work[r.pose + ':' + r.at] || 0) + Math.min(dt * 1000, p.t - r.t0);
    }
    if (hush > GAP) r.unheard += hush;
    r.left = jump ? SPARE : room - d; r.x = p.x; r.z = p.z; r.t = p.t; r.pose = p.pose; r.at = p.at; r.trail.push({ t: p.t, x: p.x, z: p.z, j: jump }); while (r.trail[0].t < p.t - KEEP) r.trail.shift(); return true;
  };
  function around(r, t) { var i = r.trail.length - 1; while (i >= 0 && r.trail[i].t > t) i--; return [r.trail[i] || null, r.trail[i + 1] || null]; }
  // where they were at t, or null if nobody knows
  function place(r, t) {
    var l = around(r, t), a = l[0], b = l[1], k; if (!a) return b && b.t - t < 300 ? b : null; if (!b || b.j) return t - a.t < GAP ? a : null; if (b.t - a.t > GAP) return null;
    k = (t - a.t) / (b.t - a.t); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
  }
  // was there a silence in the `span` before t?
  function silent(r, t, span) {
    var l = r.all, i; if (l[0] > t - span || t - l[l.length - 1] > GAP) return true; for (i = 1; i < l.length; i++) if (l[i] - l[i - 1] > GAP && l[i] > t - span && l[i - 1] < t) return true; return false;
  }
  // could they have walked from where they were last seen to within `reach` of a place by t?
  function walked(r, x, z, t, reach) { var a = around(r, t)[0]; return !a || walk(a.x, a.z, x, z, reach + 0.4 + r.v * (t - a.t) / 1000) < Infinity; }
  // were they within `reach` of a place at t? false: they cannot have been, or what came of them meanwhile was turned down
  function near(r, x, z, t, reach, loose) {
    var l = around(r, t), a = l[0], b = l[1]; if (!a && !b) return null;
    if (a && gap(a.x, a.z, x, z) > reach + 0.4 + r.v * (t - a.t) / 1000) return false; if (b && !b.j && gap(b.x, b.z, x, z) > reach + 0.4 + r.v * (b.t - t) / 1000) return false;
    return a && (b ? b.t : t) - a.t <= GAP ? true : loose || !a || (silent(r, t, t - a.t) && walked(r, x, z, t, reach)) ? null : false;
  }
  // was there a time in the `span` before t when nobody knew where they were?
  function dark(r, t, span) {
    var l = r.trail, i; if (!l.length || l[0].t > t - span || t - l[l.length - 1].t > GAP) return true; for (i = 1; i < l.length; i++) if (l[i].t - l[i - 1].t > GAP && l[i].t > t - span && l[i - 1].t < t) return true; return false;
  }
  function worked(r, pose, i) { return r.work[POSE[pose] + ':' + i] || 0; }

  // ---- what they say they did
  F.judge = function (e, c) {
    var r = c.recs[e.u], guard = c.r.sides[e.u] === 'g', w = c.wanted[e.i], n, b = 0, i, j, p, q;
    // did they put in the time? What was done while nothing was heard of them is not known, but the same silence covers only one thing
    function enough(ms, need, k) {
      var late = e.t - r.all[r.all.length - 1]; if (ms >= need) return true; k += e.i; if (r.used[k] || r.unheard + (late > GAP ? late : 0) >= need - ms) { if (!r.used[k]) { r.used[k] = true; r.unheard -= need - ms; } return null; } return false;
    }
    function both(a, b) { return a === false || b === false ? false : a && b ? true : null; }
    if (!r) return false; if (e.k === 'bk') return true;
    if (e.k === 'gn') { if (!e.p || e.p === e.u) return true; if (!c.r.sides[e.p]) return false; n = c.ago(e.p); b = c.last(e.p) ? 55000 : 10000; return n < b - 4000 ? false : n > b ? true : null; }
    if (e.t < c.r.t0) return false;
    // something that is only said much later than it happened: only from somebody whose line was down meanwhile
    if (c.at - e.t > 3500 && !(r.quiet && c.at - r.quiet[1] < 5000 && r.quiet[0] < e.t + GAP)) return false;
    switch (e.k) {
      case 'sk': case 'sw': case 'nt':
        if (!w || !w.p || (e.k === 'nt') !== guard) return false; n = near(r, w.p.x, w.p.z, e.t, e.k === 'nt' ? 7 : 3.2); if (n === false || e.k === 'nt') return n;
        if (e.k === 'sk') return both(n, enough(worked(r, 'sketch', e.i), 1000, 'sk'));
        for (i in c.recs) if (!c.recs[i].guard) b += worked(c.recs[i], 'reach', e.i); return both(n, enough(b, 1500, 'sw'));      // (they can share the work of one frame)
      case 'pt':
        if (!w || guard) return false; n = enough(worked(r, 'kneel', e.i), 2000, 'pt'); if (n === false) return n; i = c.holds(e); return both(n, i === null ? null : i !== false && +e.h <= i + 15);
      case 'ou':
        if (guard) return false; n = false; c.exits.forEach(function (o) { var k = near(r, o.x, o.z, e.t, 2.6); if (k || k === null && !n) n = k; }); return n;
      case 'fr':
        b = c.st.jail[e.u]; if (guard || c.looks.indexOf(e.l) < 0) return false; if (!b) return null; if (e.t - b.t < 8500) return false; return near(r, (WP.CELL[0] + WP.CELL[2]) / 2, (WP.CELL[1] + WP.CELL[3]) / 2, e.t, 4);
      case 'tp':
        if (guard || e.t < c.r.t0 + 20000 || e.t - c.st.tip < 40000) return false; for (i = -600; i <= 600; i += 200) { p = place(r, e.t + i); if (p) { q = MAP.at(p.x, p.z); if (q && q.id === e.r) return true; } } return silent(r, e.t, 1000) ? null : false;
      case 'ar':
        if (!guard || c.again(e)) return false;
        if (!e.p) { q = c.visitor(e.v, e.t); if (!q) return false; p = place(r, e.t); if (!p) return c.deaf(e.t) ? null : false; return gap(p.x, p.z, +e.x, +e.z) < 2 && gap(p.x, p.z, q.x, q.z) < 7; }
        b = c.recs[e.p]; if (!b || b.guard) return false;
        // what the guard saw was a little behind, so anywhere the thief has just been will do. Of somebody whose line is down it is the last place heard
        function by(p, q) { return p && q && gap(p.x, p.z, q.x, q.z) < 3 && clear(p.x, p.z, q.x, q.z); }
        for (i = -500; i <= 300; i += 100) { p = place(r, e.t + i); if (!p) continue; if (by(p, around(b, e.t)[0])) return true; for (j = -1800; j <= 300; j += 100) if (by(p, place(b, e.t + j))) return true; }
        if (dark(b, e.t, 2500)) { p = place(r, e.t); return p && (near(b, p.x, p.z, e.t, 3.4, true) === false || !walked(b, p.x, p.z, e.t, 3.4)) ? false : null; } if (!silent(r, e.t, 1500) || !c.deaf(e.t)) return false;      // (nobody can be caught by a guard who was not seen: pages whose line is down arrest nobody)
        for (j = -1800; j <= 300; j += 300) { q = place(b, e.t + j); if (q && near(r, q.x, q.z, e.t, 3.4) !== false && walked(r, q.x, q.z, e.t, 3.4)) return null; } return false;
    }
    return false;
  };
})();
