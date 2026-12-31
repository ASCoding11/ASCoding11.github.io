/*
 * The subway at street level (RP.Subway): every way down where it really is, and of its real kind, the ventilation grates in the
 * sidewalks and the emergency hatches. Where: assets/streets/subway.json (tools/streets/subway.py, from the State's and the City's
 * records); what they look like: furniture.js (subway, lift, subdoor, kiosk, vault, grate, hatch). props.js calls it for each tile.
 *
 *   RP.Subway.tile(t)             before anything else of a tile is placed: puts its entrances in t.props[7] (x, y, z, yaw, text, kind), so
 *                                 whoever asks what stands there gets the real ones, and t.txt gets their names
 *   RP.Subway.put(t, add, word)   stands them there
 *   RP.Subway.solid(name)         [half width, half length, height, middle] of one you bump into, or null
 */
(function () {
  'use strict';
  var P = RP.Pool, U = RP.Subway = { data: null }, by = null, TILE = 256;
  U.load = function () { return fetch('assets/streets/subway.json?v=3').then(function (r) { if (!r.ok) throw new Error('subway.json ' + r.status); return r.json(); }).then(function (d) { U.data = d; }, function (e) { console.warn('Subway: ' + e.message + ', the map\'s own entrances stay'); }); };
  function sort() {
    by = {}; var d = U.data; function lot(x, z) { var k = Math.floor(x / 20 / TILE) + '_' + Math.floor(z / 20 / TILE); return by[k] || (by[k] = { e: [], g: [], h: [] }); }
    for (var i = 0; i < d.e.length; i += 7) lot(d.e[i], d.e[i + 1]).e.push(i); ['g', 'h'].forEach(function (n) { for (i = 0; i < d[n].length; i += 5) lot(d[n][i], d[n][i + 1])[n].push(i); });
  }
  function lotOf(t) { if (!U.data) return null; if (!by) sort(); return by[t.x0 / TILE + '_' + t.z0 / TILE] || { e: [], g: [], h: [] }; }
  // a tile's own ground and heights only: the one next door may not be there yet
  function own(t, x, z) { return x >= t.x0 && z >= t.z0 && x < t.x0 + TILE && z < t.z0 + TILE; }
  function high(t, x, z) { return own(t, x, z) ? RP.City.height(x, z) : -1; }
  // the nearest wall that looks onto the street: [x, z, yaw out of it] or null
  function wall(t, x, z) {
    var best = null, bd = 13, a, d, was = high(t, x, z) > 0; for (a = 0; a < 16; a++) { var s = Math.sin(a * Math.PI / 8), c = Math.cos(a * Math.PI / 8); for (d = 0.5; d < bd; d += 0.5) { var h = high(t, x + s * d, z + c * d); if (h < 0) break; if (h > 0 !== was) { bd = d; best = [x + s * d, z + c * d]; break; } } }
    if (!best) return null; var nx = 0, nz = 0, n = 0; for (a = 0; a < 32; a++) { s = Math.sin(a * Math.PI / 16); c = Math.cos(a * Math.PI / 16); if (high(t, best[0] + s * 1.2, best[1] + c * 1.2) === 0) { nx += s; nz += c; n++; } } if (n < 9 || n > 23) return null;   // (a corner, or a post)
    var y = Math.atan2(nx, nz); s = Math.sin(y); c = Math.cos(y); for (d = -1.5; d < 1.5 && high(t, best[0] + s * d, best[1] + c * d) > 0; d += 0.1); var X = best[0] + s * d, Z = best[1] + c * d;
    // the whole door on one straight wall, with room to walk up to it
    for (a = -1.4; a <= 1.4; a += 0.7) if (!(high(t, X + c * a - s * 0.6, Z - s * a - c * 0.6) > 2.9) || high(t, X + c * a + s * 0.7, Z - s * a + c * 0.7) !== 0) return null; return [X, Z, y];
  }
  var HOUSES = [[-843, -2150, 13], [-863, -2202, 19], [758, 6411, 11]];   // (they have doors of their own: landmarks/stations.js)
  U.tile = function (t) {
    var L = lotOf(t); if (!L) return; var d = U.data, A = []; if (!t.txt) t.txt = [];
    L.e.forEach(function (i) {
      var x = d.e[i] / 20, z = d.e[i + 1] / 20, yaw = d.e[i + 2] * Math.PI / 180, l = d.e[i + 3] / 10, w = d.e[i + 4] / 10, k = d.e[i + 5] & 7, only = d.e[i + 5] & 8, h = high(t, x, z), g, q;
      if (k === 2 && HOUSES.some(function (q) { return Math.hypot(x - q[0], z - q[1]) < q[2]; })) return;
      if (k === 2 || h > 0 || k === 0 && high(t, x + Math.sin(yaw) * 1.5, z + Math.cos(yaw) * 1.5) > 0) { q = wall(t, x, z); if (!q) return; x = q[0]; z = q[1]; yaw = q[2]; k = 2; for (var j = 0; j < A.length; j += 6) if (A[j + 5] === 20 && Math.hypot(A[j] - x, A[j + 2] - z) < 4) return; }
      g = RP.City.kind(x, z); if (g === 255) return; if (k !== 2 && (g === 0 || g === 2)) return;   // (the survey and the map disagree: better none than one in the road)
      if (k === 1) { q = RP.Flora.curb(x, z); if (q) yaw = q.yaw; }   // a lift's back is to the road
      var m = k === 0 ? (w < 2.05 ? 0 : w < 2.6 ? 1 : 2) + (l > 5.2 ? 3 : 0) : 0; if (k === 0 && only) m = 6 + Math.min(1, m % 3); var id = t.txt.indexOf(d.t[d.e[i + 6]]); if (id < 0) id = t.txt.push(d.t[d.e[i + 6]]) - 1;
      A.push(x, 0.15, z, yaw, id, k * 10 + m);
    });
    t.props[7] = new Float32Array(A);
  };
  var NAME = ['subway', 'lift', 'subdoor', 'kiosk', 'vault'];
  U.name = function (v) { var k = Math.floor(v / 10); return NAME[k] + (k ? '' : v % 10); };
  U.put = function (t, add, word) {
    var A = t.props[7], L = lotOf(t), d = U.data, i; if (A) for (i = 0; i < A.length; i += 6) one(L ? U.name(A[i + 5]) : 'subway0', A[i], A[i + 1], A[i + 2], A[i + 3], t.txt[A[i + 4]] || '|Subway'); if (!L) return;
    // a stair and what stands on its rail: the sign at the closed end, a poster over two in three of them, the lamps on the side where people walk by
    function one(m, x, y, z, yaw, txt) {
      var k = m.indexOf('subway') ? -1 : +m[6]; if (add(m, x, y, z, yaw, 1, 1, null, 0, word(k < 0 ? txt : '^2|')) === -1 || k < 0) return;
      var D = RP.Furniture.STAIR(k), s = Math.sin(yaw), c = Math.cos(yaw), e = D.z1 + 0.08, hash = RP.Flora.hash, side = open(1) >= open(-1) ? 1 : -1;
      function open(q) { var n = 0, d; for (d = 0.7; d < 3; d += 0.5) [D.z0, 0, D.z1].forEach(function (a) { var X = x + c * q * (D.w + d) + s * a, Z = z - s * q * (D.w + d) + c * a, g = RP.City.kind(X, Z); if (high(t, X, Z) === 0 && (g === 1 || g === 6)) n++; }); return n; }
      [D.z0, e].forEach(function (a) { add('subglobe' + (k > 5 ? 1 : 0), x + c * side * D.w + s * a, y, z - s * side * D.w + c * a, yaw, 1, 1); }); if (k > 5) return;
      x += s * e; z += c * e; add('subsign0', x, y, z, yaw, 1, 1, null, 0, word('^0|' + txt)); add('subsign1', x, y, z, yaw, 1, 1, null, 0, word('^1|' + txt)); if (hash(x, z, 3) < 0.66) add('subad', x, y, z, yaw, 1, 1, null, Math.floor(hash(z, x, 5) * 8));
    }
    function flat(a, i, fn) { var x = a[i] / 20, z = a[i + 1] / 20, l = a[i + 3] / 10, w = a[i + 4] / 10, yaw = a[i + 2] * Math.PI / 180, s = Math.sin(yaw), c = Math.cos(yaw), k = RP.City.kind(x, z), k1, k2, e = Math.min(l / 2, 4); if (high(t, x, z) !== 0) return; k1 = RP.City.kind(x + s * e, z + c * e); k2 = RP.City.kind(x - s * e, z - c * e); if (k === 255 || (k === 0) !== (k1 === 0) || (k === 0) !== (k2 === 0) || k > 9) return; fn(x, k === 0 ? 0.012 : 0.162, z, yaw, l, w, s, c); }
    L.g.forEach(function (i) { flat(d.g, i, function (x, y, z, yaw, l, w, s, c) {
      var f = Math.max(0.6, Math.min(1.35, w / 1.2)), rows = Math.max(1, Math.round(w / (1.2 * f))), n = Math.max(1, Math.round(l / (1.5 * f))), r, k; for (r = 0; r < rows; r++) for (k = 0; k < n;) { var m = n - k >= 4 ? 4 : 1, o = (k + m / 2 - n / 2) * 1.5 * f, q = (r - (rows - 1) / 2) * 1.2 * f; add('grate' + m, x + s * o + c * q, y, z + c * o - s * q, yaw, f); k += m; }
    }); });
    L.h.forEach(function (i) { flat(d.h, i, function (x, y, z, yaw, l, w) { add('hatch', x, y, z, yaw, Math.max(0.7, Math.min(1.3, l / 2.2))); }); });
  };
  U.solid = function (n) { if (n.indexOf('subway') === 0) { var D = RP.Furniture.STAIR(+n.slice(6)); return [D.w + 0.08, (D.z1 - D.z0) / 2, 1.2, (D.z0 + D.z1) / 2]; } return { lift: [1.07, 1.22, 3.2, 0], kiosk: [1.9, 3.95, 2.9, 0.25], vault: [1.9, 4.1, 2.6, 0], subdoor: [1.5, 0.16, 3.1, 0.12] }[n] || null; };
  U.worded = /^(subway\d|subsign\d|lift|subdoor|kiosk|vault|busstop|hangname|blade2)$/;
  U.named = /^(subway\d|lift|subdoor|kiosk|vault)$/;
})();
