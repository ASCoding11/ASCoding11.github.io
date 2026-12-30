/* Idle Garage Tycoon's lot: what stands on the open ground round the garage.
   It was one flat slab of paving, and a finished lot still showed more of that than of anything else. Now:
     LAWNS   mown grass with a stone kerb, wherever no car has to drive; the paving that is left between them is the way to walk
     GREEN   trees, hedges, flower beds, benches, picnic tables; and by the old garage what a garage throws out: tires, drums, pallets
     PLOTS   where a building will stand: bare earth with four stakes, a rope and a board with its name. It goes when the building comes.
     CREST   the company's badge painted on the forecourt: it grows with every company you found
   Nothing here is saved and nothing pays. Everything stands clear of pads, gift boxes, cars and the ways helpers walk (test.js checks it).
     var lot = GH.Lot(W, kit);   kit: what world.js hands over (scen, root, boxes, circles, canvasTex, grass, potted, lo)
     lot.sync(core)              puts up and takes away plots, called by W.sync */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA, M = GH.models;

  // [x0, z0, x1, z1]
  var LAWNS = [
    [-67.3, -43.3, -33, -25.6], [-12, -43.3, 9.2, -40.4], [11.4, -43.3, 23.4, -28.6], [26, -43.3, 67.3, -40.2], [53, -21.6, 67.3, -15.6],
    [-67.3, -9.4, -37.4, 4.6], [-67.3, 6.6, -43.4, 19.6], [-67.3, 21.6, -40.8, 33.4],
    [-35, 14.6, -12.6, 33.4], [-8.4, 14.6, 14.6, 33.4], [34.2, -14, 67.3, 8.8], [34.2, 11.2, 67.3, 33.4]
  ];
  // the buildings still to come: the ground they take, and which side of it people come from (their board stands there: 1 south, -1 north)
  var PLOTS = [
    ['expand', -17.2, -39, -4.9, -25.2, 1], ['bay6', -4.1, -39, 8.6, -25.2, 1], ['resto', -66.6, -37.6, -53.4, -26.4, 1], ['staff', -49.8, -37.8, -42.2, -30.2, 1], ['breakroom', -50.3, -27.2, -43.7, -22.9, 1],
    ['wait', -49.6, -7.6, -41.4, -3.8, 1], ['lounge', -57.8, 7.2, -46.2, 16.8, -1], ['gallery', -65.8, 22.2, -42.2, 33.8, -1], ['fountain', -2.4, 19.8, 10.4, 30.6, -1],
    ['wash', 28.2, -38.8, 47.8, -31.2, 1], ['custom', 51.2, -37.8, 64.8, -26.2, 1], ['show', 34.8, -11.8, 54, -0.4, 1], ['glass', 35, 1.4, 63.4, 8, 1, 'show'], ['lot', 35, 16, 60.4, 22, -1]
  ];
  // buildings with walls that stand on a lawn: they get a floor when they come, or grass would grow inside
  var FLOORS = { resto: [-67, -38, -53, -26], staff: [-50, -38, -42, -30], lounge: [-58, 7, -46, 17], gallery: [-66, 22, -42, 36], show: [34, -12, 54, 0], glass: [32, -14, 64, 8] };   // (their walls in world.js)
  var TREES = [[-63, -41, 1.1, 1], [-37.5, -41.2, 1.1, 0], [-39.4, -29, 0.85, 3], [20.6, -40.4, 1.15, 0], [14.2, -33.4, 0.9, 3], [58.4, -18.6, 0.95, 0], [-62.4, 1, 1.1, 3], [-55.2, -6.4, 0.9, 1], [-63.8, 9.4, 1, 0],
    [-32, 18.4, 1.2, 0], [-16.2, 30.4, 1.05, 3], [-26.8, 23.4, 1.1, 1], [-5.6, 17.4, 0.9, 3], [12.4, 17.2, 0.8, 0], [-5.6, 31, 0.85, 1], [41, 29.8, 1.15, 0], [57.4, 26.6, 1, 3], [64.4, 14, 0.9, 1]];
  var BEDS = [[-52.6, 1.8, 4.6, 1.6], [16.6, -41.4, 4.4, 1.6], [62.8, -20, 3, 1.5], [-14.6, 17, 1.8, 3.4], [-31.4, 25.6, 1.8, 4], [-20.6, 16.2, 5, 1.6], [47, 26, 5.4, 1.7], [60, 31.4, 5, 1.6], [2, -41.9, 6, 1.4]];
  var HEDGES = [[-66.9, -3.4, -66.1, 4.2], [-66.9, 11.4, -66.1, 15.6], [-34.6, 32.2, -32.4, 33], [-27.6, 32.2, -13, 33], [28.4, -42.8, 47, -42], [65.8, 16.6, 66.6, 27.6], [-8, 32.2, 7.6, 33]];
  var BENCHES = [[17.6, -31.6, 0], [-23.4, 16.2, 0], [-44.4, 2.6, Math.PI], [55, 31.6, Math.PI]], TABLES = [[-20.4, 20.6], [-26.4, 28.8], [44, 32]];
  // by the garage's west wall, and on the grass beside it: tires, drums, pallets, a crate
  var JUNK = { tires: [[-34.3, -31.4, 4], [-35.2, -32.2, 3], [-34.2, -40.6, 5]], drums: [[-34.1, -34.2, 0x2f6bff], [-35, -34.5, 0xff3d5e], [-34.5, -35.3, 0xffd21f]], pallets: [[-34.8, -38, 4]], crates: [[-36.4, -38.4, 0.9]] };
  // the company's badge, painted on the forecourt where you start: a gear with the company's number between two wings. The first company
  // has none; the second has wings of three short feathers, and each one after it adds a pair and makes the wings longer. At ten pairs the white ones turn gold,
  // one pair at a time, and after that ice blue.
  var CREST = [-34.1, -17.9, -22.3, -14], RANKS = ['#f4f1fb', '#ffc63a', '#86e4ff'], PAIRS = 10, FIRST = 3;
  function crest(cycle) {   // what is painted: the number, and the colour (0 white, 1 gold, 2 blue) of each pair of feathers, longest first
    var c = Math.max(0, Math.floor(cycle) || 0), s = c + FIRST - 1, full = Math.min(RANKS.length - 1, Math.floor((s - 1) / PAIRS)), top = Math.min(PAIRS, s - full * PAIRS), pairs = [];
    if (c) for (var i = 0; i < (full ? PAIRS : top); i++) pairs.push(i < top ? full : full - 1);
    return { n: c ? c + 1 : 0, pairs: pairs };
  }
  GH.LotPlan = { LAWNS: LAWNS, PLOTS: PLOTS, FLOORS: FLOORS, TREES: TREES, BEDS: BEDS, HEDGES: HEDGES, BENCHES: BENCHES, TABLES: TABLES, JUNK: JUNK, CREST: CREST, crest: crest };

  GH.Lot = function (W, kit) {
    var scen = kit.scen, root = kit.root, boxes = kit.boxes, circles = kit.circles, lo = kit.lo, mesh = M.mesh, box = M.box, cyl = M.cyl, std = M.std;
    var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function put(m, col, x, y, z, fine) { var o = mesh(m, typeof col === 'number' ? std(col, 0.85) : col, x, y, z, !fine); if (fine) o.userData.fine = true;   // (fine: too small to throw a shadow)
      scen.add(o); return o; }
    function rect(T, r, e, k) {   // a rectangle e bigger all round, with corners of radius k (y is -z, so that lying down it looks up)
      var x0 = r[0] - e, x1 = r[2] + e, y0 = -r[3] - e, y1 = -r[1] + e, s = new T();
      s.moveTo(x0 + k, y0); s.lineTo(x1 - k, y0); s.quadraticCurveTo(x1, y0, x1, y0 + k); s.lineTo(x1, y1 - k); s.quadraticCurveTo(x1, y1, x1 - k, y1); s.lineTo(x0 + k, y1); s.quadraticCurveTo(x0, y1, x0, y1 - k); s.lineTo(x0, y0 + k); s.quadraticCurveTo(x0, y0, x0 + k, y0);
      return s;
    }
    // flat sheets on the ground, all in one mesh. They lie between the paving and the shade under things, so they go by depth offset and not by height
    function sheets(rects, k, mat, y, order) {
      var m = new THREE.Mesh(new THREE.ShapeGeometry(rects.map(function (r) { return rect(THREE.Shape, r, 0, k); }), lo ? 2 : 5), mat);
      m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; m.renderOrder = order; return m;
    }
    function near(m, f) { m.polygonOffset = true; m.polygonOffsetFactor = -f; m.polygonOffsetUnits = -2 * f; return m; }

    // ---------- lawns. A shape's texture coordinates are its metres, so the picture (two mowing stripes) repeats every 7 m
    var tx = kit.grass.clone(); tx.needsUpdate = true; tx.repeat.set(1 / 7, 1 / 7);
    root.add(sheets(LAWNS, 1.6, near(M.toon({ map: tx }), 2), 0.03, -1));
    LAWNS.forEach(function (r) {
      var s = rect(THREE.Shape, r, 0.16, 1.7); s.holes.push(rect(THREE.Path, r, -0.08, 1.55));
      var o = put(new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false, curveSegments: lo ? 2 : 5 }), 0xfff0dc, 0, 0, 0, true); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;
    });

    // ---------- green
    TREES.forEach(function (t) { var o = kit.potted(t[2], t[3]); o.position.set(t[0], 0, t[1]); o.rotation.y = t[0]; scen.add(o); circles.push({ x: t[0], z: t[1], r: 0.35 }); });
    HEDGES.forEach(function (h) {
      var o = M.hedge(h[2] - h[0], h[3] - h[1], 0.7, lo ? 1.6 : 0.42); o.position.set((h[0] + h[2]) / 2, 0, (h[1] + h[3]) / 2); scen.add(o);
      boxes.push({ x0: h[0], z0: h[1], x1: h[2], z1: h[3], h: 0.7 });
    });
    var petal = new THREE.IcosahedronGeometry(0.17, 0), heart = new THREE.IcosahedronGeometry(0.08, 0), stem = new THREE.ConeGeometry(0.05, 0.4, 4), COL = [0xff5ad1, 0xffd21f, 0xff3d5e, 0xffffff, 0x9a4dff, 0xff8a1f];
    BEDS.forEach(function (b, n) {
      var s = rect(THREE.Shape, [b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2], 0, 0.5), soil = put(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 3 }), 0x8a5a36, 0, 0, 0, true); soil.rotation.x = -Math.PI / 2; soil.receiveShadow = true;
      var c1 = COL[n % 6], c2 = COL[(n + 1 + n % 3) % 6], many = Math.round(b[2] * b[3] * (lo ? 0.7 : 2));
      for (var i = 0; i < many; i++) {
        var x = b[0] + (((i + 0.5) / many) - 0.5) * (b[2] > b[3] ? b[2] - 0.6 : 0) + (b[2] > b[3] ? 0 : (rnd() - 0.5) * (b[2] - 0.6)), z = b[1] + (b[2] > b[3] ? (rnd() - 0.5) * (b[3] - 0.6) : (((i + 0.5) / many) - 0.5) * (b[3] - 0.6)), h = 0.36 + rnd() * 0.16;
        if (i % 5 === 2) { var bu = M.bush(0.9 + i * 7 % 5 * 0.06, i); bu.position.set(x, 0.08, z); scen.add(bu); continue; }
        put(stem, 0x2fa84e, x, h / 2 + 0.1, z, true); var f = put(petal, i % 2 ? c1 : c2, x, h + 0.1, z, true); f.scale.y = 0.6; f.rotation.y = i; if (!lo) put(heart, (i % 2 ? c1 : c2) === 0xffd21f ? 0xff8a1f : 0xffe27a, x, h + 0.19, z, true);
      }
    });
    BENCHES.forEach(function (b) { var o = M.bench(), t = Math.abs(Math.sin(b[2])) > 0.5; o.position.set(b[0], 0, b[1]); o.rotation.y = b[2]; scen.add(o); boxes.push({ x0: b[0] - (t ? 0.3 : 0.95), z0: b[1] - (t ? 0.95 : 0.3), x1: b[0] + (t ? 0.3 : 0.95), z1: b[1] + (t ? 0.95 : 0.3), h: 0.95 }); });
    TABLES.forEach(function (t) {
      put(box(2.2, 0.1, 0.95), 0xd98a4e, t[0], 0.76, t[1]); [-0.85, 0.85].forEach(function (z) { put(box(2.2, 0.08, 0.36), 0xc97a42, t[0], 0.45, t[1] + z); });
      [-0.75, 0.75].forEach(function (x) { put(box(0.1, 0.76, 0.1), 0x9a5c34, t[0] + x, 0.38, t[1], true); put(box(0.1, 0.08, 2), 0x9a5c34, t[0] + x, 0.38, t[1], true); });
      boxes.push({ x0: t[0] - 1.1, z0: t[1] - 1, x1: t[0] + 1.1, z1: t[1] + 1, h: 0.82 });
    });

    // ---------- what a garage throws out
    JUNK.tires.forEach(function (t) { var o = M.tires(t[2]); o.position.set(t[0], 0, t[1]); scen.add(o); circles.push({ x: t[0], z: t[1], r: 0.45 }); });
    JUNK.drums.forEach(function (d) { put(cyl(0.32, 0.32, 0.95, 12), d[2], d[0], 0.475, d[1]); [0.02, 0.32, 0.63, 0.93].forEach(function (y) { put(cyl(0.34, 0.34, 0.05, 12), 0xf2ecff, d[0], y + 0.02, d[1], true); }); circles.push({ x: d[0], z: d[1], r: 0.36 }); });
    JUNK.pallets.forEach(function (p) {
      for (var i = 0; i < p[2]; i++) { var a = (i % 2 ? 0.05 : -0.04), y = i * 0.17; [-0.45, 0, 0.45].forEach(function (z) { put(box(1.2, 0.09, 0.12), 0xa87242, p[0], y + 0.05, p[1] + z, true).rotation.y = a; }); [-0.48, -0.16, 0.16, 0.48].forEach(function (x) { put(box(0.2, 0.05, 1.1), 0xd9a066, p[0] + x, y + 0.13, p[1], true).rotation.y = a; }); }
      boxes.push({ x0: p[0] - 0.65, z0: p[1] - 0.6, x1: p[0] + 0.65, z1: p[1] + 0.6, h: 0.7 });
    });
    JUNK.crates.forEach(function (c) { var o = M.crate(); o.scale.setScalar(c[2]); o.position.set(c[0], c[2] / 2, c[1]); o.rotation.y = 0.3; scen.add(o); circles.push({ x: c[0], z: c[1], r: 0.6 }); });

    // ---------- plots: the earth, stakes, ropes and boards of all that is still to come are one shape, the names on the boards another
    var CELL = [512, 128], up = null, shown = '', names = {}, atlas = null;
    var earthM = near(M.toon({ color: 0xd8a26c }), 3), earth2 = near(M.toon({ color: 0xc98f5a }), 3.5), floorM = near(M.toon({ color: 0xd9d0e6 }), 3), floors = null, laid = '';
    function paintNames() {   // all the names on one picture, two across
      var T = window.BackRoomLang ? function (s) { return BackRoomLang.t(s); } : function (s) { return s; }, rows = Math.ceil(PLOTS.length / 2);
      return kit.canvasTex(CELL[0] * 2, CELL[1] * rows, function (x, w, h) {
        PLOTS.forEach(function (p, i) {
          var X = (i % 2) * CELL[0], Y = (i >> 1) * CELL[1], d = D.PADS.filter(function (q) { return q.id === p[0]; })[0], t = T(d.name), size = 68;
          names[p[0]] = [X / w, 1 - (Y + CELL[1]) / h, (X + CELL[0]) / w, 1 - Y / h];
          x.fillStyle = '#fff6e4'; x.fillRect(X, Y, CELL[0], CELL[1]); x.fillStyle = '#16204a'; x.textAlign = 'center'; x.textBaseline = 'middle';
          do { x.font = '900 ' + size + 'px Nunito, system-ui, sans-serif'; size -= 4; } while (size > 24 && x.measureText(t).width > CELL[0] - 44);
          x.fillText(t, X + CELL[0] / 2, Y + CELL[1] / 2 + 4);
        });
      });
    }
    function raise(list) {
      if (up) { root.remove(up); up.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); up = null; }
      if (!list.length) return;
      if (!atlas) atlas = new THREE.MeshBasicMaterial({ map: paintNames() });
      up = new THREE.Group(); var g = new THREE.Group(), pos = [], uv = [];
      function add(m, col, x, y, z, fine) { var o = mesh(m, std(col, 0.85), x, y, z, !fine); g.add(o); return o; }
      up.add(sheets(list.map(function (p) { return p.slice(1, 5); }), 0.7, earthM, 0.034, -0.9), sheets(list.map(function (p) { return [p[1] + 0.7, p[2] + 0.7, p[3] - 0.7, p[4] - 0.7]; }), 0.6, earth2, 0.036, -0.8));
      list.forEach(function (p) {
        var x0 = p[1] + 0.35, z0 = p[2] + 0.35, x1 = p[3] - 0.35, z1 = p[4] - 0.35, side = p[5], cx = (x0 + x1) / 2, bz = side > 0 ? z1 : z0;
        [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(function (c) { add(box(0.12, 0.8, 0.12), 0xb9783f, c[0], 0.4, c[1]); add(box(0.15, 0.16, 0.15), 0xff5a1f, c[0], 0.74, c[1], true); });
        [[cx, z0, x1 - x0, 0], [cx, z1, x1 - x0, 0], [x0, (z0 + z1) / 2, 0, z1 - z0], [x1, (z0 + z1) / 2, 0, z1 - z0]].forEach(function (r) { add(box(r[2] || 0.035, 0.035, r[3] || 0.035), 0xfff6e4, r[0], 0.6, r[1], true); });
        // the board: two posts, a frame, and the name on both faces
        [-1.05, 1.05].forEach(function (x) { add(box(0.12, 1.5, 0.12), 0xa0623a, cx + x, 0.75, bz); }); add(box(2.7, 0.76, 0.18), 0xa0623a, cx, 1.35, bz);
        [1, -1].forEach(function (f) {
          var n = names[p[0]], hx = 1.26 * f, z = bz + 0.096 * f, q = [[-hx, 1.035, n[0], n[1]], [hx, 1.035, n[2], n[1]], [hx, 1.665, n[2], n[3]], [-hx, 1.665, n[0], n[3]]]; [0, 1, 2, 0, 2, 3].forEach(function (i) { pos.push(cx + q[i][0], q[i][1], z); uv.push(q[i][2], q[i][3]); });
        });
      });
      var t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); t.computeVertexNormals();
      M.bake(g, true); up.add(g, new THREE.Mesh(t, atlas)); root.add(up);
    }
    function lay(list) {
      if (floors) { root.remove(floors); floors.geometry.dispose(); floors = null; }
      if (list.length) root.add(floors = sheets(list.map(function (id) { return FLOORS[id]; }), 0.05, floorM, 0.034, -0.9));
    }
    // ---------- the company's badge
    var badge = null, badgeN = 0;
    function paintCrest(c) {
      var m = c.pairs.length, long = 2.3 + (m - FIRST) * 2.2 / (PAIRS - FIRST), W_ = CREST[2] - CREST[0], H_ = CREST[3] - CREST[1], w = lo ? 768 : 1536, gear = RANKS[c.pairs[PAIRS - 1] || 0];
      return kit.canvasTex(w, Math.round(w * H_ / W_), function (x, w, h) {
        var k = w / W_; x.translate(w / 2, h / 2); x.scale(k, k); x.lineJoin = 'round';   // from here on in metres
        c.pairs.forEach(function (rank, i) { [1, -1].forEach(function (side) {   // the first pair is the longest and lies on top, each one after it is shorter and lower
          var len = long * (1 - i * 0.075); x.save(); x.scale(side, 1); x.translate(1.05, -0.5 + i * 0.11); x.rotate((-13 + i * 6.8) * Math.PI / 180);
          x.beginPath(); x.moveTo(0, -0.13); x.quadraticCurveTo(len * 0.55, -0.42, len, -0.34); x.quadraticCurveTo(len * 0.98, 0.1, len * 0.8, 0.13); x.quadraticCurveTo(len * 0.4, 0.17, 0, 0.13); x.closePath();
          x.fillStyle = RANKS[rank]; x.fill(); x.restore();
        }); });
        x.beginPath(); for (var t = 0; t < 40; t++) { var a = (t - 0.5) / 40 * Math.PI * 2, r = t % 4 < 2 ? 1.72 : 1.4; x.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } x.closePath();
        x.globalCompositeOperation = 'destination-out'; x.lineWidth = 0.3; x.stroke(); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = gear; x.fill();
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, 1.12, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
        var s = String(c.n); x.fillStyle = gear; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(0.01, 0.01); x.font = '900 ' + [0, 170, 140, 100][Math.min(3, s.length)] + 'px Nunito, system-ui, sans-serif'; x.fillText(s, 0, 8, 190); x.scale(100, 100);
        x.globalCompositeOperation = 'destination-out'; var q = 5; function rn() { q = q * 16807 % 2147483647; return q / 2147483647; }   // worn by tires
        for (var i = 0; i < 420; i++) { x.globalAlpha = 0.25 + rn() * 0.5; var d = 0.03 + rn() * 0.05; x.fillRect((rn() - 0.5) * W_, (rn() - 0.5) * H_, d * 1.6, d); }
      });
    }
    function showCrest(n) {
      badgeN = n; if (badge) { root.remove(badge); badge.geometry.dispose(); badge.material.map.dispose(); badge.material.dispose(); badge = null; }
      var c = crest(n); if (!c.n) return;
      badge = new THREE.Mesh(new THREE.PlaneGeometry(CREST[2] - CREST[0], CREST[3] - CREST[1]), near(M.toon({ map: paintCrest(c), transparent: true, depthWrite: false }), 2));
      badge.rotation.x = -Math.PI / 2; badge.position.set((CREST[0] + CREST[2]) / 2, 0.034, (CREST[1] + CREST[3]) / 2); badge.receiveShadow = true; badge.renderOrder = 1.2; root.add(badge);
    }
    return {
      floors: function () { return laid ? laid.split(' ') : []; },
      plots: function () { return shown ? shown.split(' ') : []; },
      badge: function () { return badge; },
      sync: function (core) {
        if (core.S.cycleN !== badgeN) showCrest(core.S.cycleN);
        var list = PLOTS.filter(function (p) { return !core.has(p[0]) && (!p[6] || core.has(p[6])) && !(p[0] === 'show' && core.has('glass')); }), key = list.map(function (p) { return p[0]; }).join(' ');
        var in_ = Object.keys(FLOORS).filter(function (id) { return core.has(id) && !(id === 'show' && core.has('glass')); }), fk = in_.join(' '); if (fk !== laid) { laid = fk; lay(in_); }
        if (key !== shown || (!up && key)) { shown = key; raise(list); }
      }
    };
  };
})();
