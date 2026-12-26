/*
 * What the other lists left ordinary west of Eighth Avenue, 34th to 59th Street (lines: midwest-rest.js): garages with their roll-up doors, a depot with its vans on the roof, shops of one
 * and two floors, single lofts and studios, a school; and the convention centre's newer north hall, 38th to 40th, with the farm on its roof.
 * Outline, heights and walls are measured (tools/landmarks/westrest.py). What stands on the roofs of the north hall, the depot and the hall with the vault is read off the State's aerial
 * photo of 2024, piece by piece. Doors, windows and signs are our guess from the kind and the year; the shops are those of the City's register (E.shopRow in mideast.js).
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, E = L.E, S = L.style, PI = Math.PI, P0 = { plain: true }, HAVE = {}, FACE = { s: 0, n: PI, e: PI / 2, w: -PI / 2 };
  var LOTS = ['PARK, PRAY, PAY', 'TWO HOURS OR A KIDNEY', 'SQUEEZE IN PARKING', 'LAST SPOT GARAGE', 'EARLY BIRD, LATE FEE'], WORKS = ['HEAVY LIFTING CO.', 'WE HAUL IT', 'STAGE LEFT SCENERY', 'COOL AIR SUPPLY', 'THE PROP HOUSE', 'DENTS OUT, DINGS IN', 'NO JOB TOO ODD'];
  function hash(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function R(a, b, c, d) { return L.wound([a, b, c, b, c, d, a, d]); }
  S('wrRoll', { kind: 2, bay: 0, fh: 0.24, h: 0.05, mw: 0, wall: '#8b8e8d', sp: '#5d605f', tex: 'stucco', metal: 0.3, e: 0 }); S('wrYel', { kind: 0, tex: 'stucco', wall: '#c9a12a', rough: 0.6 }); S('wrSign', { kind: 0, tex: 'stucco', wall: '#1f3a5a', rough: 0.5 }); S('wrDark', { kind: 0, tex: 'stucco', wall: '#33363a', rough: 0.5 });
  S('wrStone', { kind: 0, tex: 'stone', wall: '#b7b0a2', jw: 1.2, jh: 0.5 }); S('wrGreen', { kind: 0, tex: 'stucco', wall: '#a9b5a0', rough: 0.55, metal: 0.2 }); S('wrSoil', { kind: 0, tex: 'stucco', wall: '#6b5a44', rough: 1 }); S('wrLeaf', { kind: 0, tex: 'stucco', wall: '#5d7440', rough: 1 }); S('wrLeaf2', { kind: 0, tex: 'stucco', wall: '#4c6a33', rough: 1 }); S('wrPave', { kind: 0, tex: 'stone', wall: '#c9c4b8', jw: 1.2, jh: 1.2 }); S('wrWhite', { kind: 0, tex: 'stucco', wall: '#d5d6d2', rough: 0.5 });
  S('wrSolar', { kind: 1, bay: 1.7, fh: 1.05, w: 1.64, h: 1, sill: 0.02, n: 1, tex: 'stucco', wall: '#8f979d', mu: '#8f979d', gl: '#1c2a44', bl: 0, lit: 9, e: 0 }); S('wrHouse', { kind: 1, bay: 1.4, fh: 1.4, w: 1.32, h: 1.32, sill: 0.04, n: 1, tex: 'stucco', wall: '#c4cccd', mu: '#c4cccd', gl: '#a8bcc0', bl: 0, lit: 2, e: 0 });
  S('wrHall', { kind: 1, bay: 3.05, fh: 3.9, w: 2.95, h: 3.6, sill: 0.15, n: 1, dep: 0.05, px: 1, py: 1, tex: 'stucco', wall: '#8b979d', mu: '#77848b', sp: '#8b979d', gl: '#8fa3ae', f0: 0.3, metal: 0.2, bl: 0, lit: 1.4, e: 0 });
  // the walls: material and what is behind them. o: wide sashes of a loft or studio, r: single windows, g: low bands high up in a garage, c: a school's rows, u: none but a few
  function style(c, k) {
    var n = 'wr' + c[5] + k, t = /brick|stone|stucco/.exec(c[7]), old = c[4] && c[4] < 1945, o = { kind: 1, tex: t ? t[0] : 'stucco', wall: c[8], sp: c[9], mu: old ? '#3a3f3c' : '#565a5c', dep: 0.18, fr: 0.05, bl: 0.35, e: 0.6 }; if (old) n += 'O'; if (HAVE[n]) return n; HAVE[n] = 1;
    if (c[6]) Object.assign(o, { tex: 'stucco', bay: 1.5, fh: 3.6, w: 1.42, h: 3, sill: 0.3, dep: 0.06, mu: c[8], metal: 0.15, rough: 0.45, f0: 0.11, e: 0 });
    else Object.assign(o, k === 'r' ? { bay: 2.6, fh: 3.2, w: 1.1, h: 1.7, sill: 0.8, px: 1, py: 2 } : k === 'g' ? { bay: 4.6, fh: 3.9, w: 3.3, h: 1.5, sill: 1.4, n: 3, mw: 0.08, px: old ? 2 : 1, py: 2, bl: 0 } : k === 'c' ? { bay: 5.6, fh: 4.2, w: 4.7, h: 1.7, sill: 1.2, n: 4, mw: 0.12, px: 1, py: 1 } : k === 'u' ? { bay: 8, fh: 5.5, w: 1.2, h: 1.6, sill: 2.6, bl: 0 } : { bay: 4.4, fh: 3.9, w: 3.5, h: 2.3, sill: 0.85, n: 3, mw: 0.1, px: old ? 3 : 1, py: old ? 4 : 2, bl: 0.2 });
    S(n, o); S(n + 'P', { kind: 0 }, n); return n;
  }
  function pane(k, x0, x1, y0, y1, z, s) { k.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], s, P0); }
  // ---- roofs
  function farm(k, near) {
    var y = 23.5, i, j, x;
    if (!near) {   // the terrace's scalloped canopies, the pavilion with its three sheds, the glasshouse, the beds and the orchard as flat ground
      k.cap(R(-1355, 459, -1305, 485), y + 0.35, 'wrLeaf'); k.cap(R(-1356.5, 422, -1296, 457), y + 0.08, 'wrPave'); k.cap(R(-1236, 415.5, -1212, 458), y + 0.3, 'wrSoil'); k.cap(R(-1210.7, 415.5, -1187, 458), y + 0.3, 'wrSoil'); k.cap(R(-1168, 416, -1158, 447), y + 0.3, 'wrLeaf'); k.cap(R(-1340, 416, -1300, 420.5), y + 0.4, 'wrLeaf');
      for (i = 0; i < 3; i++) { var a = 427 + i * 9.2, b = a + 9.2, X0 = -1290, X1 = -1238.5; k.quad([X0, y + 7, b], [X1, y + 7, b], [X1, y + 5, a], [X0, y + 5, a], 'wrWhite', P0); k.quad([X0, y + 5, b], [X1, y + 5, b], [X1, y + 7, b], [X0, y + 7, b], 'wrHouse', P0); [[X0, -1], [X1, 1]].forEach(function (q) { k.poly(q[1] > 0 ? [[q[0], y, b], [q[0], y, a], [q[0], y + 5, a], [q[0], y + 7, b]] : [[q[0], y, a], [q[0], y, b], [q[0], y + 7, b], [q[0], y + 5, a]], 'wrHouse', { n: [q[1], 0, 0] }); }); }
      k.quad([-1238.5, y, 427], [-1290, y, 427], [-1290, y + 5, 427], [-1238.5, y + 5, 427], 'wrHouse', P0); k.solid(-1264, 441, 25.7, 13.8, y, y + 6);
      k.box(-1177, 436.5, 13.4, 31, y, y + 3, 'wrHouse', { top: 'wrHouse' }); k.quad([-1183.7, y + 3, 452], [-1177, y + 5.6, 452], [-1177, y + 5.6, 421], [-1183.7, y + 3, 421], 'wrHouse', P0); k.quad([-1177, y + 5.6, 452], [-1170.3, y + 3, 452], [-1170.3, y + 3, 421], [-1177, y + 5.6, 421], 'wrHouse', P0); k.solid(-1177, 436.5, 6.7, 15.5, y, y + 4);
      return;
    }
    for (i = 0; i < 2; i++) for (j = 0; j < 17; j++) { x = i ? -1210.2 : -1235.5; if ((j * 7 + i * 3) % 5 === 4) continue; k.box(x + 11.6, 417 + j * 2.45, 22.6, 1.1 + (j * 5 + i) % 3 * 0.25, y + 0.3, y + 0.55 + (j * 3 + i) % 4 * 0.14, j % 3 ? 'wrLeaf' : 'wrLeaf2', P0); }
    for (j = 0; j < 5; j++) k.box(-1167 + j * 2, 431.5, 1, 30, y + 0.3, y + 0.8 + j % 2 * 0.3, 'wrLeaf', P0);
    [424.5, 453.5].forEach(function (z) { for (i = 0; i < 9; i++) { x = -1353 + i * 6.6; var P = [], q; for (q = 0; q < 8; q++) P.push(x + Math.cos(q * PI / 4) * 3.7, z + Math.sin(q * PI / 4) * 3.2); P = L.wound(P); k.prism(P, y + 3.4, y + 3.7, 'wrWhite', { fl: 1 }); k.cap(P, y + 3.7, 'wrWhite'); k.tube([[x, y, z], [x, y + 3.4, z]], 0.12, 6, 'wrWhite'); } });
    for (i = 0; i < 26; i++) { x = -1352.5 + i % 7 * 7.4 + (i / 7 | 0) % 2 * 3; var z = 462 + (i / 7 | 0) * 6.2, d = Math.hypot(x + 1322, z - 468); if (d < 9 || x > -1306) continue; k.lathe(x, z, [[0.1, y + 0.3], [0.1, y + 1.5], [1.5, y + 2.1], [1.9, y + 3.1], [1.1, y + 4.2], [0, y + 4.6]], 7, 'wrLeaf2'); }
  }
  function vans(k, T) {   // where the vans stood in the photo of 2024
    var y = 17.9; [[-1226.5, [-203, -196, -190, -186, -181.5, -178.5, -175.5]], [-1211, [-222, -219, -216, -209, -205, -201.5, -198, -194.5, -191, -183.5, -180.5]], [-1204, [-216, -210, -202, -196, -186, -182, -179]], [-1191.5, [-212, -209, -190, -184]]].forEach(function (c) { c[1].forEach(function (z) { if (!T.some(function (t) { return t[1] > 17 && t[1] < 18.8 && [-4, 4].every(function (d) { return V.inside(t[2], c[0] + d, z + d * 0.4); }); }) || T.some(function (t) { return t[1] > 18.8 && [-3.6, 0, 3.6].some(function (d) { return V.inside(t[2], c[0] + d, z - 1.3) || V.inside(t[2], c[0] + d, z + 1.3); }); })) return; k.box(c[0] + 0.7, z, 4.6, 2.1, y + 0.45, y + 2.7, 'wrWhite', P0); k.box(c[0] - 2.4, z, 1.7, 1.95, y + 0.45, y + 1.75, 'wrWhite', P0); k.box(c[0], z, 6.2, 1.9, y + 0.1, y + 0.45, 'wrDark', P0); pane2(k, c[0] - 3.27, z, y); }); });
    function pane2(k, x, z, y) { k.quad([x, y + 1.2, z - 0.85], [x, y + 1.2, z + 0.85], [x + 0.03, y + 1.7, z + 0.85], [x + 0.03, y + 1.7, z - 0.85], 'winBig', P0); }
  }
  V.WREST.forEach(function (c, ci) {
    var id = 'wrest' + ci, h = hash(c[0] + ci), T = c[11], kr = c[13].split(' '), kind = kr[0], on = kr[1], top = Math.max.apply(null, T.map(function (t) { return t[1]; })), base = T[0][1], w = kind === 'm' ? 'wrHall' : style(c, kind === 's' ? 'o' : kind), F = c[12], g = Math.min(kind === 'g' ? 5.2 : 4.6, base < 7 ? base - 0.7 : base), one = base - g < 2.4, old = c[4] && c[4] < 1945 && !c[6];
    // shops: the whole front of a shop building; on the avenues also under flats and studios
    var X = F.filter(function (f) { return f[3] > 3.6 && (kind === 's' || /[ro]/.test(kind) && /[ew]/.test(f[0])); }), O = F.filter(function (f) { return X.indexOf(f) < 0; });
    if (X.length) E.shopRow(id, X.map(function (f, i) { var lob = !one && f[3] > 11 && !i && !O.length; return [f[0], f[1], f[2], f[3], lob ? f[3] * 0.16 + 1 : -1, lob ? 2.6 : 0]; }), E.nearest(['#4a4d4e', '#5f3329', '#2c2d2e', '#c9bfa9', '#63675a'][h % 5]), { g: g });
    L.add(id, {
      local: true, x: c[1], z: c[2], near: on ? 190 : 95, high: 30, cut: [ci === 18 ? [-857, 215.2, 5] : [c[1], c[2], 0.8]],   // (18 is bent round a yard and its middle lies in the open: aimed at from the house's edge)
      outline: T[0][2],
      shell: function (k) {
        T.forEach(function (t, i) {
          var P = t[2], y0 = t[0], y1 = t[1], A = Math.abs(L.area(P)), bump = i && (A < 70 || y1 - y0 < 2.6); V.hard(k, P, y0, y1);
          if (!y0) { k.prism(P, 0, g, kind === 'm' ? 'wrDark' : w + 'P', { fl: 1 }); y0 = g; }
          if (y1 - y0 > 0.2) k.prism(P, y0, y1, bump || !i && one ? kind === 'm' ? 'wrDark' : w + 'P' : w, { fl: Math.max(1, Math.round((y1 - y0) / (kind === 'r' ? 3.2 : kind === 'c' ? 4.2 : 3.9))) });
          k.cap(P, y1, on === 'solar' || on === 'farm' ? 'wrPave' : 'gravel'); if (!bump) k.parapet(P, y1, on === 'trucks' ? 1.3 : 0.7, kind === 'm' ? 'wrDark' : w + 'P', 0.25);
          if (on === 'barrel' && i === 2) { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, j; for (j = 0; j < P.length; j += 2) { x0 = Math.min(x0, P[j]); x1 = Math.max(x1, P[j]); z0 = Math.min(z0, P[j + 1]); z1 = Math.max(z1, P[j + 1]); } x1 = Math.min(x1, -399); var a = function (q) { return [z0 + (z1 - z0) * q / 8, y1 + 0.1 + Math.sin(PI * q / 8) * 4.2]; }, G = [], H = []; for (j = 0; j < 8; j++) { var u = a(j), v = a(j + 1); k.quad([x0, v[1], v[0]], [x1, v[1], v[0]], [x1, u[1], u[0]], [x0, u[1], u[0]], 'wrGreen', P0); } for (j = 0; j < 9; j++) { u = a(j); G.push([x1, u[1], u[0]]); H.push([x0, u[1], u[0]]); } k.poly(G.reverse(), 'wrGreen', { n: [1, 0, 0] }); k.poly(H, 'wrGreen', { n: [-1, 0, 0] }); }
        });
        if (on === 'farm') farm(k, false);
        if (on === 'solar') [[-1074, -374, 22, 14], [-1067, -337.5, 34, 11]].forEach(function (q) { for (var i = 0; i < 4; i++) { var z = q[1] - q[3] / 2 + (i + 0.5) * q[3] / 4, d = q[3] / 8 - 0.25; k.quad([q[0] - q[2] / 2 + 5, 16, z + d], [q[0] + q[2] / 2 + 5, 16, z + d], [q[0] + q[2] / 2 + 5, 17, z - d], [q[0] - q[2] / 2 + 5, 17, z - d], 'wrSolar'); } });
        if (old && kind !== 'u') F.forEach(function (f) { k.at(f[1], f[2], FACE[f[0]], 0); V.run(k, -f[3] / 2, f[3] / 2, base - 0.55, [[0, 0], [0.3, 0.2], [0.35, 0.6], [0, 0.75]], 'wrStone'); }); k.at();
      },
      detail: function (k) {
        if (on === 'farm') farm(k, true); if (on === 'trucks') vans(k, T); if (X.length) E.shopDraw(k, id, w + 'P', c[6]);
        F.forEach(function (f, fi) {
          var l = f[3], n, i, x, bw, s, nm; k.at(f[1], f[2], FACE[f[0]], 0); if (kind !== 'm' && !one) V.slab(k, -l / 2, l / 2, g, g + 0.28, 0.16, old ? 'wrStone' : w + 'P', { under: true }); if (O.indexOf(f) < 0) return;
          if (kind === 'g' || kind === 'u' && l > 20) {
            n = Math.max(1, Math.round(l / (kind === 'u' ? 11 : 6.4))); bw = l / n; var d = Math.min(4.6, bw - 1.2), top1 = Math.min(g - 0.7, 4.3), at = h % n;
            for (i = 0; i < n; i++) { x = -l / 2 + (i + 0.5) * bw; if (n > 2 && i === (at + 1) % n) { pane(k, x - 0.55, x + 0.55, 0.05, 2.2, 0.08, 'vDoor'); pane(k, x + 1, x + Math.min(bw / 2 - 0.4, 2.4), 1.2, 2.4, 0.08, 'winBig'); continue; } pane(k, x - d / 2, x + d / 2, 0.03, top1, 0.05, (h + i * 5) % 7 === 0 ? 'wrDark' : 'wrRoll'); V.slab(k, x - d / 2 - 0.2, x + d / 2 + 0.2, top1, top1 + 0.45, 0.3, 'wrDark', { under: true }); [-1, 1].forEach(function (q) { V.slab(k, x + q * (d / 2 + 0.1) - 0.1, x + q * (d / 2 + 0.1) + 0.1, 0, top1, 0.14, 'wrDark', { top: false }); k.lathe(x + q * (d / 2 + 0.15), 0.4, [[0.1, 0], [0.1, 0.95], [0, 1.02]], 6, 'wrYel'); }); }
            if (!fi || l > 25) { nm = /^G/.test(c[3]) ? LOTS[h % LOTS.length] : on ? 'DEPOT 48' : WORKS[(h >>> 3) % WORKS.length]; if (kind === 'g') { s = Math.min(0.55, l * 0.6 / V.width(nm, 1)); x = V.width(nm, s) / 2 + 0.5; var sy = Math.min(g + 0.4, base - 1.1); V.slab(k, -x, x, sy, sy + 1, 0.14, 'wrSign', { under: true }); V.text(k, nm, 0, sy + 0.5 - s / 2, s, 0.16, 'vWhite', { w: 1.2 }); } }
          } else if (kind === 'u') { pane(k, -0.9, 0.9, 0.05, 2.4, 0.08, 'vDoor'); for (i = 0; i < 3; i++) pane(k, 1.6 + i * 2.2, 3.4 + i * 2.2 > l / 2 ? l / 2 - 0.3 : 3.4 + i * 2.2, 1.6, 3.4, 0.08, 'wrRoll'); }
          else if (kind === 'm') {
            n = Math.round(l / 9.2); bw = l / n; for (i = 0; i < n; i++) { x = -l / 2 + (i + 0.5) * bw; if (i % 3 === 1) { pane(k, x - 3.4, x + 3.4, 0.05, 3.6, 0.1, 'winBig'); V.slab(k, x - 3.8, x + 3.8, 3.7, 3.95, 1.8, 'wrWhite', { under: true }); } else pane(k, x - 3.2, x + 3.2, 0.03, g - 0.4, 0.06, 'wrRoll'); V.slab(k, x - bw / 2 - 0.2, x - bw / 2 + 0.2, 0, g, 0.3, 'wrWhite', { top: false }); } V.slab(k, -l / 2, l / 2, g - 0.1, g + 0.4, 0.4, 'wrWhite', { under: true });
          } else {   // a street door with a small roof, windows beside it
            x = l > 9 ? (h % 2 ? 1 : -1) * l * 0.2 : 0; n = kind === 'c' ? 1.7 : 0.75; V.slab(k, x - n - 0.35, x + n + 0.35, 0, 3.2, 0.16, 'wrStone'); pane(k, x - n, x + n, 0.05, 2.7, 0.2, kind === 'r' ? 'vDoor' : 'winBig'); if (l > 6) V.slab(k, x - n - 0.6, x + n + 0.6, 3.2, 3.42, 1.5, 'wrDark', { under: true });
            bw = kind === 'r' ? 2.6 : 4.4; for (i = -l / 2 + bw / 2 + 0.3; i < l / 2 - bw / 2 + 0.2; i += bw) if (Math.abs(i - x) > n + bw / 2) { pane(k, i - bw * 0.34, i + bw * 0.34, 1.05, Math.min(3, g - 0.5), 0.06, 'winBig'); V.slab(k, i - bw * 0.38, i + bw * 0.38, 0.85, 1.05, 0.16, 'wrStone'); if (bw > 3) V.slab(k, i - 0.05, i + 0.05, 1.05, Math.min(3, g - 0.5), 0.1, 'wrDark', { top: false }); }
            V.text(k, c[0].split(' ')[0], x, 2.82, 0.26, 0.19, 'vBlack', { w: 1.2 });
          }
        }); k.at();
      }
    });
  });
})();
