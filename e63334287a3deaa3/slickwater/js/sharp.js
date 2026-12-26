/*
 * js/sharp.js: how many dots the picture is drawn with, chosen by the game while you play.
 *
 * Low draws 0.85 dots to a point, which on a phone's dense screen is a soft picture, and most phones can do far better. So the game starts where it was last time (or in the
 * middle), looks at the clock, and goes up a step while the pictures keep coming on time, down when they don't. It judges by the middle one of a second's pictures, so a single
 * long one (a street being built) counts for nothing. It tries things out instead of guessing:
 *  - a step up that costs pictures is taken back, and tried again after half a minute, then after one, two, four, eight;
 *  - if far fewer dots bring nothing (the phone saves power and shows 30 a second, or the drawing isn't what takes the time), all of them come back, and it leaves the size alone for as long.
 * (The other 3D games use ../autores.js. It goes back up only when pictures come faster than every 15 ms, which a 60 Hz screen never does.)
 *
 *   RP.Sharp.init(renderer, { from, least, most, key })   by render.js       RP.Sharp.frame(now, on)   by main.js, before each picture; on: the player is playing
 *   RP.Sharp.pr   dots to a point now      .low()  as coarse as it goes, or going coarser doesn't help      .off()  stays at the size of the quality setting (tests)
 *   RP.Sharp.make(o)   the thing itself, without a browser (tests/sharp-check.js)
 */
(function () {
  'use strict';
  var RP = window.RP = window.RP || {}, STEP = 1.15, SLOW = 22, REST = 30000, LONGEST = 480000;   // (ms between two pictures)

  // o: { from, least, most, set(v), keep(v) }
  function make(o) {
    // floor: what a picture takes at the least (a 60 Hz screen's 16.7 ms, or what was left when drawing far fewer dots brought nothing) · bar: the step that was too much, till barT · rest: no going down till then
    var L = [], v, i, X = { on: true }, list = [], t = 0, floor = 16.7, good = 0, slow = 0, trial = null, rest = 0, restFor = REST, bar = 1e9, barT = 0, barFor = REST;
    for (v = o.least; v < o.most * 0.999; v *= STEP) L.push(v); L.push(o.most);
    for (i = 0; i < L.length - 1 && L[i + 1] <= o.from * 1.001; i++); X.levels = L;
    function go(n) { n = Math.max(0, Math.min(L.length - 1, n)); list.length = 0; t = 0; good = slow = 0; if (n === i) return; i = n; o.set(L[i]); }
    function middle() { var s = list.slice().sort(function (a, b) { return a - b; }); return s[s.length >> 1]; }
    function done() { trial = null; o.keep(L[i]); }
    // now: ms, dt: ms since the picture before
    X.frame = function (now, dt) {
      if (!X.on || !(dt > 0)) return; if (dt > 1500) { list.length = 0; t = 0; return; } list.push(dt); t += dt; if (t < 1000 || list.length < 8) return;
      var m = middle(), span = t, ok; list.length = 0; t = 0; if (m < floor * 0.9 && floor > 16.7) { floor = Math.max(16.7, m); X.idle = false; rest = 0; restFor = REST; } ok = m <= floor * 1.12;
      if (trial) {
        if (trial.n++ < 1) return;      // (a second to settle)
        if (trial.up) {
          if (!ok) { bar = i; barT = now + barFor; barFor = Math.min(LONGEST, barFor * 2); go(i - 1); done(); return; }
          if (trial.n > 2) { if (i >= bar) { bar = 1e9; barFor = REST; } done(); } return;
        }
        var fewer = L[i] / L[trial.top]; if (ok || m <= SLOW) { done(); return; }
        if (m > trial.m * 0.93 && (i === 0 || fewer * fewer < 0.42)) { floor = m; X.idle = true; rest = now + restFor; restFor = Math.min(LONGEST, restFor * 2); go(trial.top); done(); return; }
        if (i === 0) { done(); return; } trial.n = 0; go(i - 1); return;
      }
      if (ok) { slow = 0; good += span; if (good >= 5000 && i < L.length - 1 && (i + 1 < bar || now > barT)) { go(i + 1); trial = { up: true, n: 0 }; } return; }
      good = 0; if (m <= SLOW) { slow = 0; return; } slow += span; if (slow < 1500 || now < rest || i === 0) return;
      bar = Math.min(bar, i); if (barT < now + REST) barT = now + REST; trial = { m: m, n: 0, top: i }; go(i - (m > 50 ? 3 : m > 33 ? 2 : 1));
    };
    X.skip = function () { list.length = 0; t = 0; };   // (what comes next says nothing about drawing)
    X.low = function () { return i === 0 || !!X.idle; }; Object.defineProperty(X, 'pr', { get: function () { return L[i]; } });
    X.first = L[i]; return X;
  }

  var X = null, was = 0, stay = 0, plain = 1, set = null, Sh = RP.Sharp = { make: make, get pr() { return X && X.on ? X.pr : plain; } };
  Sh.init = function (r, o) {
    var dense = window.devicePixelRatio || 1, KEY = 'slickwater:sharp:' + o.key, from = o.from, s; plain = Math.min(dense, o.plain); set = function (v) { r.setPixelRatio(v); };
    try { s = parseFloat(localStorage.getItem(KEY)); if (s > 0) from = Math.max(s, o.least * 1.3); } catch (e) {}
    if (o.off || dense < 0.5) { X = null; set(plain); return; }
    X = make({ from: Math.min(dense, from), least: Math.min(dense, o.least), most: Math.min(dense, o.most), set: set, keep: function (v) { try { localStorage.setItem(KEY, v.toFixed(3)); } catch (e) {} } }); set(X.first);
  };
  // before the picture is drawn: a change of size empties the canvas
  Sh.frame = function (now, on) { var dt = now - was; was = now; if (!X) return; if (!on || document.hidden) { stay = now + 1500; X.skip(); return; } if (now < stay) return; X.frame(now, dt); };
  Sh.low = function () { return !!X && X.low(); };
  Sh.off = function () { if (X) X.on = false; X = null; if (set) set(plain); };
})();
