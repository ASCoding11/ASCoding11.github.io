/*
 * The coast beyond the map (RP.Far): what people see from the villa's terrace, the harbour, the roads and the boats but
 * never get to (W.move keeps everybody inside the map's bounds, so nothing here is solid). Each part is only as fine as it
 * is ever seen:
 *
 *   the wings   the next 384 m past either end: cliffs, a bay, a cape and stacks standing in the sea, ground every 4 m
 *               (8 on Low), with the map's own scanned rock on the walls (rocks.js), macchia and trees
 *   the isles   three islets out at sea off the second town
 *   the north   the 384 m behind the map: the valleys bend and close, spurs come down into them (8 m; 16 on Low)
 *   the ring    everything behind that, out to the mountains: B.setLand draws it on a coarse grid from Far.height
 *
 *   Far.plan({ bounds, base(x, z), coast(x) })   the heights. base and coast are the map's own formulas, carried on from
 *                                                its edge. Call it when the map's ground is finished, before B.setLand
 *   Far.dress(reef)                              draws the wings and the isles, with rock and green (after setLand)
 *   Far.depths(hf)                               the map's heights and the wings' in one grid, for the sea's depth
 *   Far.x0, Far.x1, Far.z0                       how far the wings and the north reach
 */
(function () {
  'use strict';
  var M = RP.M, W = RP.W, Far = RP.Far = {}, REACH = 384, b, base, coast, wings = [], isles = null, back = null;
  // stacks in the sea: x, z, radius, height. The western ones stand just beside the setting sun, seen from the terrace
  var STACKS = [[-548, 214, 21, 50], [-586, 186, 15, 33], [-520, 204, 7, 9], [-566, 236, 6, 7], [1806, 176, 17, 38], [1838, 158, 11, 21], [1784, 190, 6, 8]];
  var ISLES = [[1250, 900, 84, 52], [1418, 972, 58, 33], [1096, 1004, 44, 24]];

  function G(x, c, w) { var t = (x - c) / w; return Math.exp(-t * t); }
  function crest(x, z, soft) { var n = 2 * M.noise2(x, z) - 1; return 1 - Math.sqrt(n * n + (soft || 0.0004)); }   // 0 to 1, with sharp tops (rounder ones for a coarse grid): spurs and ridges
  // the shoreline far out, z at x: headland behind headland
  function shore(x) { return 48 + 58 * G(x, -760, 240) + 80 * G(x, 2300, 320) + 74 * (crest(x * 0.0049, 3.1) - 0.55); }
  // how much further out than the map's own formula the wings' shore runs: nothing at the map's edge, a bay, a cape, and at
  // the far end what the ring's shore does
  function out(x) {
    var e = Math.max(b.x0 - x, x - b.x1, 0); if (!e) return 0;
    var s = x < b.x0 ? -20 * G(e, 88, 44) + 40 * G(e, 206, 42) : -18 * G(e, 100, 48) + 46 * G(e, 224, 46);
    return M.smooth(e / 50) * s + (shore(x) - coast(x)) * M.smooth((e - 250) / 134);
  }
  // limestone beds: ledges with near-vertical faces between them, always by the sea, in patches higher up
  function beds(h, x, z, d, size) {
    var amt = Math.max(1 - M.smooth((d - 44) / 34), M.smooth((M.noise2(x * 0.011, z * 0.011 + 5) - 0.42) / 0.2)) * M.smooth((h - 3) / 5); if (amt < 0.01) return h;
    var band = (5 + 6 * M.noise2(x * 0.004 + 9, z * 0.004)) * (size || 1), wob = M.noise2(x * 0.013, z * 0.013) * 1.6, f = h / band + wob, i = Math.floor(f);
    return M.lerp(h, (i + M.smooth((f - i - 0.42) / 0.16) - wob) * band, amt * 0.66);
  }
  // a slope down to the sea at d metres from the shore: a cliff, then the mountain's side with spurs and gullies
  function slope(x, z, d) {
    if (d < 0) return Math.max(-30, -0.6 + d * 0.32) + (M.fbm(x * 0.03, z * 0.03, 3) - 0.5) * 1.5;
    var h = 0.5 + Math.min(d * 1.9, 20 + 14 * M.noise2(x * 0.011, 1.7) + d * (0.4 + 0.24 * M.noise2(x * 0.006, 4.2))) + (M.fbm(x * 0.03, z * 0.03, 4) - 0.5) * 9;
    h += (crest(x * 0.0125, z * 0.003 + 2) - 0.5) * 34 * M.smooth((d - 26) / 90);
    return beds(h, x, z, d);
  }
  function stack(x, z) {
    var h = -40;
    STACKS.forEach(function (s) {
      var dx = x - s[0], dz = z - s[1], d = Math.sqrt(dx * dx + dz * dz); if (d > s[2] * 1.7) return;
      var a = Math.atan2(dz, dx), R = s[2] * (0.84 + 0.5 * M.noise2(Math.cos(a) * 1.4 + s[0], Math.sin(a) * 1.4 + s[1])), t = (R - d) / (R * 0.52);
      h = Math.max(h, M.lerp(-14, s[3] * (0.66 + 0.6 * M.noise2(x * 0.09 + 3, z * 0.09)), M.smooth(t)));
    });
    return h;
  }
  function wing(x, z) {
    var e = Math.max(b.x0 - x, x - b.x1, 0), xc = M.clamp(x, b.x0, b.x1), o = out(x), k = M.smooth((e - 4) / 80), d, h;
    d = coast(x) + o - z + k * (16 * (M.noise2(x * 0.024, 3.3) - 0.5) + 7 * (M.noise2(x * 0.07, z * 0.02) - 0.5));
    h = k < 1 ? M.lerp(base(x, z - o), slope(x, z, d), k) : slope(x, z, d);
    if (z > 90) h = Math.max(h, stack(x, z));
    return e < 10 ? M.lerp(W.terrainH(xc, z), h, M.smooth(e / 10)) : h;
  }
  // Behind the map its edge would run straight back like a gutter. So the edge's profile is averaged over more and more of
  // its length the further back it goes, the valleys bend, the ground rises, and spurs reach down from either side
  var rim = [], sum = [], PAD = 480;   // the heights along the edge, every 4 m, and their running sum
  function edge() {
    rim.length = 0; sum.length = 0; var t = 0;
    for (var x = Far.x0 - PAD; x <= Far.x1 + PAD; x += 4) { var xc = M.clamp(x, Far.x0, Far.x1), h = xc < b.x0 || xc > b.x1 ? wing(xc, b.z0) : W.terrainH(xc, b.z0); sum.push(t); rim.push(h); t += h; }
  }
  function run(x) { var i = M.clamp((x - Far.x0 + PAD) / 4 + 0.5, 0, rim.length - 1.001), k = Math.floor(i); return sum[k] + rim[k] * (i - k); }
  function mean(x, s) { return (run(x + s) - run(x - s)) * 2 / s; }   // over s metres either way
  function north(x, z) {
    var n = b.z0 - z, k = M.smooth((n - 4) / 90), s = 2 + n * 0.46, xs = x + k * (170 * (M.noise2(z * 0.0052, 11.3) - 0.5) + 36 * (M.noise2(x * 0.013, z * 0.013) - 0.5));
    var h = (mean(xs - s * 0.6, s) + mean(xs + s * 0.6, s)) / 2 + n * (0.3 + 0.2 * M.noise2(x * 0.0035, z * 0.0035 + 7));
    h += k * ((crest(x * 0.0034 + 2, z * 0.0112 + 0.6) - 0.55) * 58 + (crest(x * 0.0105 + 5, z * 0.0072) - 0.55) * 36 + (M.fbm(x * 0.028, z * 0.028, 3) - 0.5) * 14);
    return M.lerp(h, beds(h, x, z, 99, 2), k);
  }
  function isle(x, z) {
    var h = -30;
    ISLES.forEach(function (s) {
      var dx = x - s[0], dz = z - s[1], d = Math.sqrt(dx * dx + dz * dz); if (d > s[2] * 1.6) return;
      var a = Math.atan2(dz, dx), R = s[2] * (0.6 + 0.8 * M.noise2(Math.cos(a) * 1.7 + s[0], Math.sin(a) * 1.7 + s[1])), t = 1 - d / R;
      h = Math.max(h, t < 0 ? t * 40 : s[3] * Math.pow(t, 0.62) * (0.7 + 0.6 * M.noise2(x * 0.03, z * 0.03)) + 5 * M.smooth(t * 9));
    });
    return h;
  }
  // the ring: the wings' coast carried on, and inland the ground at the edge rising to limestone mountains
  Far.height = function (x, z) {
    var xc = M.clamp(x, Far.x0, Far.x1), zc = M.clamp(z, Far.z0, b.z1), e = Math.max(Far.x0 - x, x - Far.x1, 0), n = Math.max(Far.z0 - z, 0);
    var h = zc < b.z0 ? north(xc, zc) : xc < b.x0 || xc > b.x1 ? wing(xc, zc) : W.terrainH(xc, zc);
    if (e) h = M.lerp(h, slope(x, zc, shore(x) - zc) + (crest(x * 0.0049, 8.3, 0.03) - 0.4) * 60 * M.smooth((shore(x) - zc - 30) / 160), M.smooth(e / 110));
    if (n) h += n * (0.16 + 0.12 * M.noise2(x * 0.002, 7)) + (M.fbm(x * 0.004, z * 0.004, 2) - 0.5) * 90 * M.smooth(n / 260) + (crest(x * 0.0021 + 4, z * 0.0019, 0.05) * 300 - 90 + (crest(x * 0.0056, z * 0.0036 + 6, 0.08) - 0.4) * 90) * M.smooth(n / 640);
    return h;
  };

  function grid(x0, z0, x1, z1, c, fn) {
    var hf = { x0: x0, z0: z0, cell: c, nx: Math.round((x1 - x0) / c) + 1, nz: Math.round((z1 - z0) / c) + 1 }; hf.h = new Float32Array(hf.nx * hf.nz);
    for (var j = 0; j < hf.nz; j++) for (var i = 0; i < hf.nx; i++) hf.h[j * hf.nx + i] = fn(x0 + i * c, z0 + j * c);
    return hf;
  }
  Far.plan = function (o) {
    b = o.bounds; base = o.base; coast = o.coast; Far.x0 = b.x0 - REACH; Far.x1 = b.x1 + REACH;
    Far.z0 = b.z0 - REACH;
    var low = RP.R.qname === 'low', c = low ? 8 : 4; edge();
    wings = [grid(Far.x0, b.z0, b.x0, b.z1, c, wing), grid(b.x1, b.z0, Far.x1, b.z1, c, wing)];
    isles = grid(1008, 800, 1504, 1072, low ? 16 : 8, isle);
    back = grid(Far.x0, Far.z0, Far.x1, b.z0, low ? 16 : 8, north);
  };
  Far.depths = function (hf) {
    return grid(Far.x0, b.z0, Far.x1, b.z1, hf.cell, function (x, z) {
      if (x >= b.x0 && x <= b.x1) return hf.h[Math.round((z - hf.z0) / hf.cell) * hf.nx + Math.round((x - hf.x0) / hf.cell)];
      W.hf = wings[x < b.x0 ? 0 : 1]; var h = W.terrainH(x, z); W.hf = hf; return h;
    });
  };

  // ------------------------------------------------------------------ what stands on them
  Far.dress = function (reef) {
    var hf = W.hf, low = RP.R.qname === 'low', no = function () { return false; };
    // [ground, where rock and green stand on it: x0, z0, x1, z1, how close together the green]
    [[wings[0], Far.x0 + 24, -150, b.x0, b.z1, 5.2], [wings[1], b.x1, -150, Far.x1 - 24, b.z1, 5.2], [isles, 1008, 800, 1504, 1072, 11],
      [back, -256, -500, 340, b.z0, 6.4], [back, 1230, -440, 1700, b.z0, 6.4]].forEach(function (a, k) {
      var g = a[0], gb = { x0: a[1], z0: a[2], x1: a[3], z1: a[4] }, sea = k < 2; W.hf = g;
      if (g !== back) RP.B.addPatch(g, Far.colour); else if (k === 3) for (var i = 0, n = g.nx - 1; i < 4; i++) RP.B.addPatch(g, Far.colour, n / 4 * i, n / 4 * (i + 1));
      RP.Rocks.clothe({ bounds: gb, seed: 5300 + k, far: true, road: no, built: no, walk: no, wild: function () { return sea; },
        skip: function (x, z, h) { return g === isles && h > 30; }, green: function () { return 0; }, onStone: function (x, z, s, top) { if (reef && sea) reef.push(x, z, s, top); } });
      green(gb, M.rng(5200 + k), low ? a[5] * 1.4 : a[5]);
    });
    W.hf = hf;
  };
  // the far hills' green: oak woods dark in the hollows, thin dry grass on the brows
  Far.colour = function (x, z, h, sl, c) {
    var w = M.smooth((M.noise2(x * 0.0061 + 3, z * 0.0061) * 0.6 + M.noise2(x * 0.021, z * 0.021 + 9) * 0.4 - 0.36) / 0.26), s = h < 2 && sl < 0.3 ? M.smooth(2 - h) : 0;
    c[0] = M.lerp(1.16, 0.7, w); c[1] = M.lerp(1.08, 0.8, w); c[2] = M.lerp(0.94, 0.72, w); c[3] = h < 0.3 ? 0 : M.lerp(0.6, 0.93, w) * (1 - s);
  };
  function green(g, r, step) {
    var FL = RP.Flora, n = new THREE.Vector3(), x, z;
    for (z = g.z0 + 4; z < g.z1 - 4; z += step) for (x = g.x0 + 4; x < g.x1 - 4; x += step) {
      var px = x + (r() - 0.5) * step, pz = z + (r() - 0.5) * step, a = r(), q = r(), h = W.terrainH(px, pz); if (h < 2.5) continue;
      W.terrainN(px, pz, n); if (n.y < 0.4) continue;
      var drift = M.noise2(px * 0.031 + 5, pz * 0.031) * 0.7 + M.noise2(px * 0.11, pz * 0.11 + 8) * 0.3, t = 0.9 + r() * 0.2, tint = [t, t, t];
      if (a > 0.95 * M.smooth((drift - 0.24) / 0.34) * (n.y > 0.75 ? 1 : 0.7)) continue;
      if (q < 0.045 && n.y > 0.7) { var s = 0.95 + r() * 0.35; FL.plant('pine', px, h - 0.3, pz, r() * 6.28, s, 0.95 + r() * 0.3, tint); }
      else if (q < 0.085 && n.y > 0.6) { s = 0.85 + r() * 0.35; FL.plant('cypress', px, h - 0.3, pz, r() * 6.28, s, (0.9 + r() * 0.4) / s, tint); }
      else if (q < 0.17 && n.y > 0.7) FL.plant('olive', px, h - 0.2, pz, r() * 6.28, 0.9 + r() * 0.35, 1, tint);
      else RP.Kit.shrub(px, pz, h, r, 1.05 + drift * 0.8);
    }
  }
})();
