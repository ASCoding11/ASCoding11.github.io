/*
 * The lift houses, penthouses and set-back floors on the roofs of the big hand-made buildings of Chelsea, the Flatiron and SoHo that their own models lack: places and heights from the laser
 * scan of 2017 (chelsearoofs.js). Each is built as part of its landmark, plain, in the colour among a few that is nearest to the wall that building has most of.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, V = RP.Villages, C = { a: '#b9b1a0', b: '#a28f70', c: '#8a7a66', d: '#7d4f40', e: '#5f3f35', f: '#8f918f', g: '#55585a', h: '#cfccc4' };
  Object.keys(C).forEach(function (n) {
    var brick = /[bcde]/.test(n); S('croof' + n + 'P', { kind: 0, tex: brick ? 'brick' : 'stucco', wall: C[n], rough: 0.95 });
    S('croof' + n, { kind: 1, bay: 4.2, fh: 3.6, w: 1.5, h: 1.8, sill: 0.9, n: 1, dep: 0.15, px: 1, py: 2, tex: brick ? 'brick' : 'stucco', wall: C[n], mu: '#3a3d3e', bl: 0.3, e: 0.4 });
  });
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function near(h) { var a = rgb(h), best = 'c', d = 1e9; Object.keys(C).forEach(function (n) { var b = rgb(C[n]), q = 0; for (var i = 0; i < 3; i++) q += (a[i] - b[i]) * (a[i] - b[i]); if (q < d) { d = q; best = n; } }); return best; }
  Object.keys(V.ROOFS).forEach(function (id) {
    var o = L.by[id]; if (!o) return; var f = o.shell; o.shell = function (k) {
      var by = {}, w = k.wall, r; k.wall = function (x0, z0, x1, z1, y0, y1, s) { var c = this.own[s].wall; if (c) by[c] = (by[c] || 0) + Math.hypot(x1 - x0, z1 - z0) * (y1 - y0); return w.apply(this, arguments); };
      try { r = f(k); } finally { delete k.wall; if (k.wall !== w) k.wall = w; }
      var c = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; })[0], n = 'croof' + (/^#\w{6}$/.test(c) ? near(c) : 'c'), fl = k.flood; k.flood = null; k.at();
      V.ROOFS[id].forEach(function (p) { var P = L.wound(p[1]), h = p[0] - p[2], A = Math.abs(L.area(P)); if (!o.hard) V.hard(k, P, p[2] - 0.2, p[0]); k.prism(P, p[2] - 0.2, p[0], A > 90 && h > 3 ? n : n + 'P', { fl: Math.max(1, Math.round(h / 3.6)) }); k.cap(P, p[0], 'gravel'); });
      k.flood = fl; return r;
    };
  });
})();
