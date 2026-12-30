/*
 * Houses put right beside their photographs (tools/photos/byaddress.py; credits/landmarks.md): three of the Garment District by hand, and the fronts on slanted Broadway that a tool had left bare.
 *
 *   vent39     the Lincoln Tunnel's ventilation building at Eleventh Avenue and 39th Street: orange brick, tall slots with green louvres, a parapet of brick ribs
 *   barbour36  330 West 36th Street: dark brick, white terracotta between the pairs of windows, a cream foot with a Tudor door (the hotel's name is ours)
 *   york488    488 Seventh Avenue: the white stone foot of an old hotel
 *   greenwich  the Greenwich Savings Bank: free columns on both avenues, half columns on 36th Street
 *   arch36     312 West 36th Street: mixed brick and stone, one great arch, slits for windows, arcades above
 *
 * tools/landmarks/chelsea-plain.py leaves out every side of a house that isn't square with the streets; on Broadway that is the front. SLANT names those sides [house, which way it looks]: they get windows,
 * piers and cornices like the other fronts. Their length is 0, so that nothing that only fits a straight front (doors, shops' goods) is put there.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, PI = Math.PI, P0 = { plain: true }, U = { plain: true, under: true }, D = RP.EastData || {}, V = RP.Villages;
  'gdBn1460w gdBn1450w gdBn1440w gdBn1412w gdBn1384w gdBn1372bw gdBn1372cw gdBn1350w cwBn1240w cwBn1218w cwAv11n201w ewBroadway932w gdBn1431e gdBn1385e gdBn1359e gdBn1333e cwBn1271e cwBn1241e cwBn1227e cwAv6n856e'.split(' ').forEach(function (q) {
    var id = q.slice(0, -1), f = q.slice(-1), d = D[id]; if (d && !d.s.some(function (s) { return s[0] === f; })) d.s.push([f, d.c[0], d.c[1], 0, -1, 0, 0]);
  });

  // tools/shops/floors.py put shops along the old savings bank's front on Broadway: that front of the City's list stays bare
  var SF = RP.Shopfront, near = SF.near; SF.near = function (a, b) { return Math.hypot((a[0] + b[0]) / 2 - 203.75, (a[1] + b[1]) / 2 - 691.2) < 6 ? null : near(a, b); };

  // the generated house at this place goes, its shops and doors too
  function gone(x, z) { L.list = L.list.filter(function (o) { var h = (o.cut || []).length === 1 && Math.hypot(o.cut[0][0] - x, o.cut[0][1] - z) < 1; if (h) { o.taken = true; delete L.by[o.id]; if (V.GRAND) V.GRAND = V.GRAND.filter(function (g) { return g.id !== o.id; }); } return !h; }); }
  function rect(a, b, c, d) { return [a, b, c, b, c, d, a, d]; }

  // ------------------------------------------------------------------ the ventilation building
  S('vtB', { kind: 0, tex: 'brickbuff', wall: '#957052', rough: 0.9 }); S('vtL', { kind: 2, bay: 0, fh: 0.42, h: 0.12, mw: 0, wall: '#5d7068', sp: '#2a322f', tex: 'stucco', grit: 0.7, e: 0, rough: 0.6 }); S('vtG', { kind: 0, tex: 'stone', wall: '#55524e', jw: 1.6, jh: 0.8, rough: 0.5 }); S('vtC', { kind: 0, tex: 'stucco', wall: '#66625c', rough: 0.7 });
  gone(-1136.8, 500.1);
  L.add('vent39', {
    x: -1134.5, z: 497, near: 170, high: 26, local: true, cut: [[-1136.8, 500.1, 1]],
    shell: function (k) {
      var A = rect(-1154.8, 489.4, -1114.4, 504.5), slot = function (u, w, y0, y1) { return [u - w / 2, y0, u + w / 2, y0, u + w / 2, y1, u - w / 2, y1]; };
      k.prism(rect(-1154.3, 489.9, -1114.9, 504), 0, 25.6, 'vtL', P0); k.cap(A, 27.2, 'gravel');
      // each side: the brick skin with its slots, the louvres stand behind it
      [[-1114.4, 489.4, -1154.8, 489.4, 1], [-1154.8, 504.5, -1114.4, 504.5, 1], [-1114.4, 504.5, -1114.4, 489.4, 0], [-1154.8, 489.4, -1154.8, 504.5, 0]].forEach(function (f) {
        var l = Math.hypot(f[2] - f[0], f[3] - f[1]), m = l / 2, H = f[4] ? [slot(m - 14.6, 1.6, 4, 23), slot(m - 12.2, 1.6, 4, 23), slot(m - 9.8, 1.6, 4, 23), slot(m + 9.8, 1.6, 4, 23), slot(m + 12.2, 1.6, 4, 23), slot(m + 14.6, 1.6, 4, 23)].concat([-4.4, -2.2, 0, 2.2, 4.4].map(function (u) { return slot(m + u, 1.5, 12, 22); })) : [slot(m - 3.3, 1.5, 4, 23), slot(m, 1.6, 4, 23), slot(m + 3.3, 1.5, 4, 23)];
        k.at(); k.face(f[0], f[1], f[2], f[3], 0, [0, 0, l, 0, l, 27.2, 0, 27.2], H, 'vtB', { deep: -0.45 });
      });
      k.prism(rect(-1142.4, 499.7, -1135.5, 504), 27.2, 30.9, 'vtB', { plain: true, top: 'gravel' }); k.cornice(A, 0, [[0, 0], [0.12, 0], [0.12, 1.4], [0, 1.5]], 'vtG'); k.cornice(A, 24.1, [[0, 0], [0.14, 0.05], [0.14, 0.4], [0, 0.45]], 'vtC');
      k.solid(-1134.6, 496.95, 20.2, 7.55, 0, 27.2); k.solid(-1138.95, 501.85, 3.45, 2.15, 27.2, 30.9);
    },
    detail: function (k) {
      // ribs along the parapet, lamps and a steel door on the avenue
      [[-1134.6, 489.4, PI, 40.4], [-1134.6, 504.5, 0, 40.4], [-1114.4, 496.95, PI / 2, 15.1], [-1154.8, 496.95, -PI / 2, 15.1]].forEach(function (f) { k.at(f[0], f[1], f[2]); var n = Math.round(f[3] / 1.26), i; for (i = 0; i <= n; i++) k.box(-f[3] / 2 + 0.2 + i * (f[3] - 0.4) / n, 0.12, 0.42, 0.34, 24.6, i % 2 ? 27.5 : 27.9, 'vtB', P0); });
      k.at(-1114.4, 496.95, PI / 2); k.box(5, 0.2, 2.8, 0.3, 0, 3, 'vtC', P0); k.quad([3.9, 0.05, 0.37], [6.1, 0.05, 0.37], [6.1, 2.6, 0.37], [3.9, 2.6, 0.37], 'vtG', P0); [-5.4, 5.4].forEach(function (u) { k.box(u, 0.3, 0.3, 0.5, 4.2, 4.9, 'vtC', U); });
      k.letters('TUNNEL VENTILATION', -1.5, 2, 0.16, 0.4, 'vtG');
    }
  });

  // ------------------------------------------------------------------ 330 West 36th Street
  S('bbB', { kind: 0, tex: 'brick', wall: '#5e403a', rough: 0.9 }); S('bbW', { kind: 1, bay: 1.35, fh: 3.05, w: 1.05, h: 1.75, sill: 0.75, n: 1, px: 1, py: 2, fr: 0.05, dep: 0.2, tex: 'brick', wall: '#5e403a', mu: '#c4c2ba', bl: 0.5, lit: 0.9, e: 0 }); S('bbR', { bay: 3.4, w: 1, e: 1 }, 'bbW'); S('bbT', { kind: 0, tex: 'stucco', wall: '#aea698', rough: 0.6, grit: 0.7 }); S('bbC', { kind: 0, tex: 'stucco', wall: '#c8bb98', rough: 0.65, grit: 0.6 }); S('bbG', { kind: 1, bay: 1.6, fh: 2.3, w: 1.58, h: 2.28, sill: 0.01, n: 1, px: 2, py: 2, fr: 0.04, dep: 0.04, wall: '#c8bb98', mu: '#c8bb98', tex: 'stucco', bl: 0.3, lit: 0.9, e: 0 }); S('bbM', { kind: 0, tex: 'stucco', wall: '#6f2f2f', rough: 0.6 });
  gone(-400.3, 737.5);
  L.add('barbour36', {
    x: -399.3, z: 738, near: 130, high: 22, local: true, cut: [[-400.3, 737.5, 1]],
    shell: function (k) {
      var F = [-392.9, 724, -392.9, 752, -405.8, 752, -405.8, 742.5, -399.3, 742.5, -399.3, 733.5, -405.8, 733.4, -405.8, 724];
      k.prism(F, 0, 23.2, 'bbR', { fl: 7 }); k.cap(F, 23.2, 'gravel'); k.prism(rect(-398.1, 735.3, -392.9, 741.3), 23.2, 26.4, 'bbB', { plain: true, top: 'gravel' });
      // its front: a wall before the wall, so that the windows come in pairs
      k.at(-399.35, 724, PI); k.wall(6.45, 0.12, -6.45, 0.12, 0, 4.6, 'bbC', P0); k.wall(6.45, 0.12, -6.45, 0.12, 4.6, 25.2, 'bbB', P0); [-4.1, 0, 4.1].forEach(function (u) { k.wall(u + 1.35, 0.2, u - 1.35, 0.2, 4.9, 23.2, 'bbW', { n: 2, fl: 6 }); });
      k.box(0, 0.1, 13.1, 0.5, 22.6, 23.1, 'bbT', P0); k.box(0, 0.1, 13, 0.35, 7.9, 8.3, 'bbT', P0); k.poly([[-1.9, 25.2, 0.12], [1.9, 25.2, 0.12], [0, 27.2, 0.12]], 'bbT'); k.poly([[1.9, 25.2, -0.2], [-1.9, 25.2, -0.2], [0, 27.2, -0.2]], 'bbT');
      k.solid(-399.35, 728.7, 6.45, 4.7, 0, 23.2); k.solid(-396.1, 738, 3.2, 4.6, 0, 23.2); k.solid(-399.35, 747.25, 6.45, 4.75, 0, 23.2); k.solid(-395.5, 738.3, 2.6, 3, 23.2, 26.4);
    },
    detail: function (k) {
      k.at(-399.35, 724, PI); var u, f, y;
      // white terracotta round and between the pairs, from the third floor up; battlements at the top
      [-4.1, 0, 4.1].forEach(function (c) { [-1.5, 1.5].forEach(function (d) { k.box(c + d, 0.24, 0.3, 0.2, 8.3, 20.2, 'bbT', P0); }); for (f = 1; f < 5; f++) { y = 4.9 + f * 3.05; [-0.68, 0.68].forEach(function (d) { k.box(c + d, 0.26, 1.05, 0.12, y + 2.66, y + 3.66, 'bbT', P0); }); [-0.9, -0.3, 0.3, 0.9].forEach(function (d) { k.box(c + d, 0.35, 0.12, 0.08, y + 2.75, y + 3.5, 'bbT', P0); }); } k.box(c, 0.24, 3, 0.18, 7.5, 7.8, 'bbM', P0); });
      for (u = -6; u <= 6.1; u += 1.2) if (Math.abs(u) > 2) k.box(u, 0.05, 0.7, 0.4, 25.2, 25.9, 'bbT', P0); [-6.2, -2.05, 2.05, 6.2].forEach(function (c) { k.box(c, 0.2, 0.42, 0.3, 23.1, 26.2, 'bbT', P0); });
      // the foot: windows in threes under a dark red ledge, a pointed door over five steps, the sign
      k.box(0, 0.2, 13, 0.5, 4.45, 4.75, 'bbM', P0); k.box(0, 0.16, 13, 0.3, 0, 0.75, 'bbM', P0); [-4.6, -2.6, 2.6, 4.6].forEach(function (c) { k.quad([c - 0.8, 1.4, 0.16], [c + 0.8, 1.4, 0.16], [c + 0.8, 3.7, 0.16], [c - 0.8, 3.7, 0.16], 'bbG', { uv: [[0, 0], [1.6, 0], [1.6, 2.3], [0, 2.3]] }); k.box(c, 0.2, 1.8, 0.2, 1.2, 1.4, 'bbC', P0); k.box(c, 0.22, 0.12, 0.16, 1.4, 3.7, 'bbC', P0); k.box(c, 0.22, 1.7, 0.16, 2.9, 3.02, 'bbC', P0); });
      k.face(-1.35, 0.14, 1.35, 0.14, 0, [0, 0, 2.7, 0, 2.7, 4.3, 0, 4.3], [k.arch(1.35, 0.75, 1.5, 1.9, 8, 0.7)], 'bbT', { off: 0.35, deep: -0.3, noFoot: true, fill: 'door' }); for (f = 0; f < 4; f++) k.box(0, 0.75 + (3 - f) * 0.3, 1.9, 0.62, 0, 0.75 - (3 - f) * 0.18, 'bbC', P0);
      k.box(0, 0.45, 5.2, 0.2, 4.85, 5.6, 'bbC', U); k.letters('HOTEL HARBOUR', 0, 5.04, 0.57, 0.36, 'bbM');
    }
  });

  // ------------------------------------------------------------------ 312 West 36th Street
  S('raB', { kind: 0, tex: 'brickmix', wall: '#8a7766', rough: 0.9 }); S('raR', { kind: 1, bay: 3.6, fh: 4, w: 1.2, h: 2, sill: 0.9, n: 1, px: 2, py: 2, fr: 0.05, dep: 0.2, tex: 'brickmix', wall: '#8a7766', mu: '#4d4a45', bl: 0.4, lit: 0.8, e: 1 }); S('raS', { kind: 0, tex: 'stone', wall: '#a2937c', jh: 0.6, jw: 1.1, rough: 0.85 }); S('raM', { kind: 0, tex: 'stone', wall: '#7d5449', jh: 0.45, jw: 0.9, rough: 0.85 }); S('raG', { kind: 1, bay: 1.7, fh: 2.6, w: 1.62, h: 2.52, sill: 0.04, n: 1, px: 1, py: 1, fr: 0.05, dep: 0.05, wall: '#3f4744', mu: '#3f4744', tex: 'stucco', bl: 0, lit: 2, e: 0, gl: '#8fa8a2' });
  gone(-335.9, 744.2);
  L.add('arch36', {
    x: -336.2, z: 737, near: 140, high: 26, local: true, cut: [[-335.9, 744.2, 1]],
    shell: function (k) {
      var A = [-344.5, 724.3, -327.9, 724.3, -327.9, 747.9, -331.4, 748, -331.4, 750.6, -344.4, 750.6], H = [k.arch(8.25, 0.3, 4.4, 7.4, 12)], q = [[8.25 - 1.95, 1.2], [8.25, 1.2], [8.25 + 1.95, 1.2]];
      k.prism(A, 0, 27.4, 'raR', { fl: 6 }); k.cap(A, 27.4, 'gravel'); k.at(-336.2, 724, PI);
      q.forEach(function (c) { H.push([c[0] - 0.6, 14, c[0] + 0.6, 14, c[0] + 0.6, 17, c[0] - 0.6, 17], k.arch(c[0], 17.5, 1.3, 2.2, 8), k.arch(c[0], 21.9, 1.3, 1, 8)); }); [1.9, 14.6].forEach(function (u) { [6.2, 10, 15, 19.4, 23].forEach(function (y) { H.push([u - 0.28, y, u + 0.28, y, u + 0.28, y + 1.7, u - 0.28, y + 1.7]); }); });
      k.face(-8.25, 0.32, 8.25, 0.32, 0, [0, 0, 16.5, 0, 16.5, 27.4, 0, 27.4], H, 'raB', { deep: -0.32, noFoot: true, fill: 'raG' });
      k.box(0, 0.3, 16.6, 0.7, 12.4, 13.2, 'raS', P0); k.box(0, 0.4, 16.8, 1, 26.5, 27.6, 'raS', P0); k.box(0, 0.3, 16.5, 0.5, 0, 1.1, 'raM', P0);
      k.solid(-336.2, 737.3, 8.3, 13.3, 0, 27.4);
    },
    detail: function (k) {
      k.at(-336.2, 724, PI); var i, u, a;
      // the great arch's stones, one deep ring and another inside it; columns and sills of the arcades
      [[2.75, 0.5], [2.35, 0.34]].forEach(function (r) { [-1, 1].forEach(function (s) { k.box(s * r[0], 0.36 + r[1] / 2, 0.5, r[1], 1.1, 7.7, 'raS', P0); }); for (i = 0; i < 12; i++) { a = PI * i / 12; var b = PI * (i + 1) / 12, p = function (t, R, z) { return [Math.cos(t) * R, 7.7 + Math.sin(t) * R, z]; }, z = 0.36 + r[1]; k.quad(p(b, r[0] - 0.25, z), p(a, r[0] - 0.25, z), p(a, r[0] + 0.25, z), p(b, r[0] + 0.25, z), 'raS', P0); } });
      for (i = -1; i < 3; i++) { u = -0.975 + i * 1.95; [[13.9, 17.2], [17.4, 19.8], [21.8, 23]].forEach(function (y) { k.box(u, 0.42, 0.42, 0.3, y[0], y[1], 'raS', P0); k.box(u, 0.46, 0.6, 0.42, y[1], y[1] + 0.25, 'raS', P0); }); }
      [[13.6, 0.4], [21.3, 0.45]].forEach(function (y) { k.box(0, 0.45, 6.8, 0.5, y[0], y[0] + y[1], 'raS', P0); }); for (u = -7.8; u < 8; u += 0.98) k.box(u, 0.62, 0.42, 0.5, 25.9, 26.5, 'raS', U);
      // a small door on either side in dark red stone
      [-5.7, 5.7].forEach(function (c) { k.face(c - 1.35, 0.34, c + 1.35, 0.34, 0, [0, 0, 2.7, 0, 2.7, 4.7, 0, 4.7], [k.arch(1.35, 0.15, 1.5, 2.5, 8)], 'raM', { off: 0.4, deep: -0.36, noFoot: true, fill: 'door' }); k.box(c, 0.62, 3, 0.6, 4.6, 5, 'raM', P0); });
    }
  });

  // ------------------------------------------------------------------ 488 Seventh Avenue, an old hotel: the house and its shops are a row of midwest-blocks.js; here its white stone foot and its trim
  S('ykS', { kind: 1, bay: 3, fh: 3.5, w: 1.5, h: 2.3, sill: 0.6, n: 1, px: 2, py: 2, fr: 0.05, dep: 0.24, tex: 'stone', wall: '#b9b3a4', mu: '#2c2e2d', bl: 0.4, lit: 0.9, jh: 0.44, jw: 9, e: 0.3 }); S('ykP', { kind: 0 }, 'ykS');
  L.add('york488', {
    x: -29, z: 690.5, near: 170, high: 14, local: true, cut: [],
    shell: function (k) { k.at(); k.wall(-16.72, 675.3, -16.72, 705.75, 4.1, 11.1, 'ykS', { fl: 2 }); k.wall(-16.72, 705.75, -41.4, 705.75, 4.1, 11.1, 'ykS', { fl: 2 }); k.wall(-17.1, 675.3, -16.72, 675.3, 4.1, 11.1, 'ykP', P0); k.wall(-41.4, 705.75, -41.4, 705.4, 4.1, 11.1, 'ykP', P0); },
    detail: function (k) {
      [[-16.72, 690.5, PI / 2, 30.5], [-29.05, 705.75, 0, 24.7]].forEach(function (f, a) {
        k.at(f[0], f[1], f[2]); var h = f[3] / 2, n = Math.round(f[3] / 3), i, u; k.box(0, 0.15, f[3] + 0.6, 0.7, 11, 11.5, 'ykP', P0); k.box(0, 0.05, f[3] + 0.4, 0.6, 7.5, 7.8, 'ykP', U);
        for (i = 0; i <= n; i++) { u = -h + i * f[3] / n; k.box(u, 0.1, 0.5, 0.4, 7.8, 11, 'ykP', P0); } k.box(0, -0.1, f[3], 0.4, 31.4, 31.8, 'ykP', P0);
        // stone at the corners above, every other course; in the middle of the avenue side a balcony on brackets with a pediment
        [-h + 0.5, h - 0.5].forEach(function (c) { for (var y = 11.7; y < 41; y += 1.4) k.box(c, -0.16, 0.95, 0.36, y, y + 0.7, 'ykP', P0); });
        if (a) return; k.box(0, 0.7, 9.4, 1.4, 11.3, 11.6, 'ykP', U); k.balustrade(-4.6, 4.6, 1.25, 11.6, 0.95, 'ykP'); [-3.6, -1.2, 1.2, 3.6].forEach(function (c) { k.box(c, 0.5, 0.35, 0.9, 10.2, 11.3, 'ykP', U); }); k.poly([[-1.7, 14.9, 0.1], [1.7, 14.9, 0.1], [0, 16, 0.1]], 'ykP'); k.box(0, 0.05, 3.6, 0.5, 14.6, 14.9, 'ykP', U);
      });
    }
  });

  // ------------------------------------------------------------------ the Greenwich Savings Bank, Broadway to Sixth Avenue on 36th Street (1924, LP-1766): on both avenues eight free columns before a wall set
  // back with three tall arched windows, along the street twelve half columns on blind stone, small windows at their feet, a closed foot with barred ones, an attic with the name
  S('gsS', { kind: 0, tex: 'stone', wall: '#a59c8c', jw: 2.1, jh: 0.72, rough: 0.85, grit: 0.7 }); S('gsP', { jw: 9, jh: 9 }, 'gsS'); S('gsC', { kind: 0, tex: 'stucco', wall: '#a9a090', rough: 0.8, grit: 0.7 }); S('gsF', { kind: 6, jw: 0, jh: 0 }, 'gsC'); S('gsG', { kind: 0, tex: 'stone', wall: '#8b7468', jw: 2.4, jh: 1.5, rough: 0.6 }); S('gsB', { kind: 0, tex: 'stucco', wall: '#4a3a28', rough: 0.5 });
  S('gsA', { kind: 1, bay: 2.3, fh: 2.4, w: 2.24, h: 2.36, sill: 0.02, n: 1, px: 3, py: 3, fr: 0.05, dep: 0.04, tex: 'stucco', wall: '#3a342b', mu: '#3a342b', bl: 0, lit: 1.3, e: 0 }); S('gsW', { kind: 1, bay: 1.1, fh: 1.9, w: 1.08, h: 1.88, sill: 0.01, n: 1, px: 2, py: 2, fr: 0.06, dep: 0.04, tex: 'stucco', wall: '#4d5a4e', mu: '#4d5a4e', bl: 0.3, lit: 0.9, e: 0 });
  var GF = [[203.75, 691.2, -1.194, 23.66], [256.8, 690.2, PI / 2, 24]];   // the two avenue fronts: middle, yaw, width
  L.add('greenwich', {
    x: 228.2, z: 690.3, near: 190, high: 30, local: true, cut: [[235.9, 685.1, 6]],
    shell: function (k) {
      var P = [199.4, 680.2, 208.1, 702.2, 209.8, 701.9, 211.4, 705.2, 255.1, 704.8, 255.1, 702.2, 256.9, 702.2, 256.7, 678.2, 254.9, 678.1, 254.9, 675.5, 205.5, 675.4, 205.5, 678.7], U = [202.2, 679.1, 210.6, 700.4, 211.9, 703.9, 254, 703.9, 254, 675.5, 205.5, 675.4, 205.5, 677.8], R = [201.6, 680.3, 209.9, 701.4, 212.2, 703.9, 254.2, 703.9, 254.2, 676, 206, 676, 206, 679.2], i;
      k.prism(P, 0, 7.2, 'gsS', { top: 'gsC' }); k.prism(U, 7.2, 20.2, 'gsS'); k.prism(P, 20.2, 23.2, 'gsP', P0); k.cap(P, 20.2, 'gsC', { down: true }); k.cap(P, 23.2, 'gsC'); k.prism(R, 23.2, 27.4, 'gsP', { plain: true, top: 'gravel' });
      k.cornice(P, 0, [[0, 0], [0.16, 0], [0.16, 1.3], [0, 1.42]], 'gsG'); k.cornice(P, 6.8, [[0, 0], [0.3, 0.12], [0.3, 0.36], [0, 0.42]], 'gsC'); k.cornice(P, 22.3, [[0, 0], [0.35, 0.2], [0.95, 0.55], [0.95, 0.85], [0, 1.1]], 'gsC'); k.cornice(R, 26.9, [[0, 0], [0.22, 0.1], [0.22, 0.4], [0, 0.5]], 'gsC');
      k.prism([221.4, 682.9, 221.5, 705.1 - 2, 244.1, 704.9 - 2, 243.9, 683.2, 252.9, 682.6, 252.9, 678.5, 249.7, 678.4, 249.7, 675.7, 241, 675.6, 243.4, 677.7], 27.4, 31, 'gsP', { plain: true, top: 'gravel' }); k.box(246.5, 680.4, 6.3, 5.4, 27.4, 36.8, 'gsP', { plain: true, top: 'gravel' });
      GF.forEach(function (f) {
        k.at(f[0], f[1], f[2]); var w = f[3] - 1.7, H = [], a = f[3] / 2; for (i = 1; i < 7; i += 2) H.push(k.arch(a - w / 2 + w / 7 * (i + 0.5), 2.2, 2.3, 6.6, 10)); k.face(-a, -1.86, a, -1.86, 7.2, [0, 0, f[3], 0, f[3], 13, 0, 13], H, 'gsS', { deep: 0.35, fill: 'gsA' });
        for (i = 0; i < 8; i++) k.lathe(-w / 2 + i * w / 7, -0.95, [[0.8, 7.5], [0.8, 11], [0.68, 18.8]], 10, 'gsF');
        k.box(0, -1.3, f[3] - 0.8, 1.5, 23.2, 27.8, 'gsP', { plain: true, top: 'gsC' });
      });
      k.at(233, 704, 0); [[-19.6, 4.4], [20, 4.2]].forEach(function (q) { k.box(q[0], 0.35, q[1], 0.95, 7.2, 20.2, 'gsS'); }); for (i = 0; i < 12; i++) k.lathe(-16 + i * 32.6 / 11, 0.12, [[0.72, 7.5], [0.72, 11], [0.62, 18.8]], 8, 'gsF'); k.at();
      k.solid(229.8, 690.2, 25, 14.5, 0, 27.4); k.solid(206.6, 691.4, 3.5, 10.6, 0, 27.4, -1.194 + PI / 2); k.solid(255.7, 690.2, 1.1, 12, 0, 27.4); k.solid(232.7, 693, 11.2, 9.8, 27.4, 31);
    },
    detail: function (k) {
      var i, u; function col(x, z, r, n) { k.lathe(x, z, [[r * 1.28, 7.22], [r * 1.28, 7.4], [r * 1.08, 7.5], [r * 1.16, 7.65], [r, 7.75]], n, 'gsC'); k.lathe(x, z, [[r * 0.86, 18.7], [r * 1.05, 18.85], [r * 0.9, 19], [r * 1.22, 19.45], [r * 0.98, 19.5], [r * 1.4, 19.95]], n, 'gsC'); k.box(x, z, r * 2.5, r * 2.5, 19.95, 20.2, 'gsC', U); }
      function bars(x, z, y) { k.quad([x - 0.55, y, z], [x + 0.55, y, z], [x + 0.55, y + 1.9, z], [x - 0.55, y + 1.9, z], 'gsW'); }
      GF.forEach(function (f) {
        k.at(f[0], f[1], f[2]); var w = f[3] - 1.7; for (i = 0; i < 8; i++) col(-w / 2 + i * w / 7, -0.95, 0.8, 10);
        for (i = 0; i < 7; i++) { u = -w / 2 + w / 7 * (i + 0.5); if (i % 2) k.quad([u - 0.55, 7.35, -1.8], [u + 0.55, 7.35, -1.8], [u + 0.55, 8.9, -1.8], [u - 0.55, 8.9, -1.8], 'gsW'); if (i !== 3) bars(u, 0.05, 2.6); }
        // the door in its carved frame, the name on the attic, little blocks under the cornice, a flag
        k.face(-2.4, 0, 2.4, 0, 0, [0, 0, 4.8, 0, 4.8, 6.4, 0, 6.4], [[1.1, 0.05, 3.7, 0.05, 3.7, 4.5, 1.1, 4.5]], 'gsC', { off: 0.36, deep: -0.05, noFoot: true, fill: 'gsB' }); k.quad([-0.95, 0.1, 0.09], [0.95, 0.1, 0.09], [0.95, 3.2, 0.09], [-0.95, 3.2, 0.09], 'door'); k.box(0, 0.5, 5, 0.7, 5.9, 6.4, 'gsC', U); k.box(0, 0.9, 3.4, 1.4, 0, 0.18, 'gsG', P0);
        k.letters('GREENWICH SAVINGS BANK', 0, 24.8, -0.5, 1.15, 'gsB'); for (u = -f[3] / 2 + 0.4; u < f[3] / 2; u += 0.8) k.box(u, 0.28, 0.32, 0.5, 21.95, 22.3, 'gsC', U); k.flagpole(0, 7.6, 0.2, 6, 0.7);
      });
      k.at(233, 704, 0); for (i = 0; i < 12; i++) { u = -16 + i * 32.6 / 11; col(u, 0.12, 0.72, 8); if (i < 11) { k.quad([u + 0.95, 7.4, 0.06], [u + 2.05, 7.4, 0.06], [u + 2.05, 9.2, 0.06], [u + 0.95, 9.2, 0.06], 'gsW'); bars(u + 1.5, 1.05, 2.6); } } [-19.6, 20].forEach(function (c) { bars(c, 1.05, 2.6); k.quad([c - 0.55, 7.4, 0.86], [c + 0.55, 7.4, 0.86], [c + 0.55, 9.2, 0.86], [c - 0.55, 9.2, 0.86], 'gsW'); k.box(c, 0.45, 4.6, 0.95, 19.2, 20.1, 'gsC', P0); }); for (u = -21; u < 22; u += 0.8) k.box(u, 1.2, 0.32, 0.5, 21.95, 22.3, 'gsC', U); k.at();
    }
  });
})();
