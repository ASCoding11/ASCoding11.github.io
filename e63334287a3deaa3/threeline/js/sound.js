/*
 * What is heard without anybody asking for it: each city's own noise, the wind of going fast, the line taking weight, rain, and what the three say while
 * they work (TL.barks: the x_ lines in js/script.js). TL.soundFrame(dt) once a frame.
 */
(function () {
  'use strict'; var M = TL.M, G = TL.G, L = null, on = {}, BED = { brick: 'bedBrick', neon: 'bedNeon', glass: 'bedGlass', seam: 'bedSeam', fold: 'bedSeam', grey: 'bedBrick' }, bed = null, g0 = 1;
  TL.soundFrame = function (dt) {
    var A = TL.Audio, P = G.player; if (!A || !A.ready) return; if (G.level !== L) { L = G.level; on = {}; bed = null; } if (!L || !P) return;
    if (!on.wind) { on.wind = A.loop('wind'); on.strain = A.loop('strain'); on.rain = A.loop('rain'); }
    var n = BED[TL.R.atmosName] || BED[L.sound] || 'bedBrick', p = G.paused; if (n !== bed) { if (on.bed) on.bed.stop(); on.bed = A.loop(n, { bus: 'amb' }); bed = n; }
    var b = P.b, v = b ? b.v.length() : 0, air = b && b.mode !== 'ground', k = M.sat((v - 7) / 38), up = M.sat((P.c.y - 6) / 60); on.bed.set(p ? 0 : .75 - .4 * up); on.wind.set(p || G.cine ? .05 : (air ? .10 + .95 * k * k : .5 * k * k) + .1 * up, .75 + .75 * k);
    var sw = b && b.mode === 'swing', acc = sw ? M.sat((v - 8) / 26) : 0; on.strain.set(p ? 0 : sw ? .12 + .5 * acc : 0, { marlow: .78, dez: 1.12, pip: 1.3 }[P.who] * (.9 + .25 * acc)); on.rain.set(p ? 0 : TL.R.atmos ? .42 * M.sat(TL.R.atmos.rain || 0) * (1 - .3 * up) : 0);
  };

  // ---------------------------------------------------------------- said in passing: seldom, never over a scene or another line, never the same one twice running
  var last = -30, was = '', kos = 0; function bark(who, l, o) { o = o || {}; if (TL.talking || G.cine || G.time - last < (o.gap || 14) || Math.random() > (o.p || 1)) return; var P = G.player; if (!TL.Team.get(who)) return; l = l.filter(function (x) { return x !== was; }); var id = l[Math.floor(Math.random() * l.length)]; if (!TL.LINES[id]) return; was = id; last = G.time; TL.say(id, { soft: 1 }); }
  TL.on('begin', function () { last = -6; kos = 0; });
  var W = { marlow: ['x_m2', 'x_m5', 'x_m6'], dez: ['x_d1', 'x_d2', 'x_d5'], pip: ['x_p1', 'x_p2', 'x_p3', 'x_p5'] }, H = { marlow: ['x_m4', 'x_m3'], dez: ['x_d4'], pip: ['x_p4'] };
  TL.on('ko', function () { if (++kos % 3) return; var l = TL.Team.list, P = G.player; if (!P) return; var o = l.length > 1 && Math.random() < .5 ? l[Math.floor(Math.random() * l.length)] : P; bark(o.who, W[o.who] || []); });
  TL.on('hurt', function (d) { var P = G.player; if (P && d > 9) bark(P.who, H[P.who] || [], { p: .5, gap: 22 }); });
  TL.on('perfect', function () { var P = G.player; if (P && P.who === 'dez') bark('dez', ['x_d2', 'x_d3'], { p: .35 }); });
  TL.on('trick', function () { var P = G.player; if (P && P.who === 'dez') bark('dez', ['x_d3', 'x_d6'], { p: .3, gap: 30 }); });
  TL.on('swap', function (h) { bark(h.who, { marlow: ['x_m1', 'x_m6'], dez: ['x_d6', 'x_d1'], pip: ['x_p5', 'x_p3'] }[h.who], { p: .4, gap: 25 }); });
  TL.on('together', function () { var P = G.player; TL.say({ marlow: 'x_mt', dez: 'x_dt', pip: 'x_pt' }[P.who], { now: !G.cine && !TL.talking, soft: TL.talking }); });
})();
