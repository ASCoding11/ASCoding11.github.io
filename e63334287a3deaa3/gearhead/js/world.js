/* Gearhead world: the town, the garage lot and everything the pads build, drawn from what core.S says.
   Units are metres; x runs east, z south, y up; the ground is flat (hills are scenery at the edges).
     Maple Street lot: x -72..72, z -48..38, with the main road along z = 48 (Town Sprint loop around the block).
     Ridge Circuit: an oval north of town (opened by the grandstand pad). Harbor Row: east past the gate at x = 128.
   world.sync(core) shows what's built (with a pop-up build animation), ghost previews of what's next, and the pads.
   world.collide(x, z, r) pushes a circle out of walls; world.isRoad(x, z) is the driving surface (grass is slower). */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA, M = GH.models;
  var std = M.std, mesh = M.mesh, box = M.box, cyl = M.cyl;

  // ---------- the layout (shared with game.js and cars.js)
  var L = {
    SPAWN: { x: -16, z: -14 },
    BAYS: [0, 1, 2, 3, 4, 5].map(function (i) { return { x: -27 + i * 6.4, z: -31 }; }),
    REG: { x: 14, z: -21 }, REGPAD: { x: 14, z: -18 },
    HOMECAR: { x: 22, z: -14, yaw: Math.PI },
    QUEUE: [], DISP: [], GAL: [],
    RESTO: { x: -60, z: -32 }, STUDIO: { x: 58, z: -33 }, DESK: { x: 44, z: -9.5 }, WASH: { x0: 26, x1: 50, z: -35 },
    ENTRY: [{ x: 160, z: 45 }, { x: 26, z: 45 }, { x: 26, z: -2 }],
    EXIT: [{ x: 20, z: -19 }, { x: 20, z: -2 }, { x: 20, z: 51 }, { x: -270, z: 51 }],
    GATE: { x: 128, z: 48 }
  };
  for (var r = 0; r < 2; r++) for (var k = 0; k < 9; k++) L.QUEUE.push({ x: -26 + k * 5.6, z: r ? 8 : -8 });
  L.DISP = [[39, -5.5], [49, -5.5], [37, 19], [44, 19], [51, 19], [58, 19], [59, -5.5], [39, 3.5], [49, 3.5], [59, 3.5], [180, 4], [190, 4], [200, 4], [210, 4]].map(function (p) { return { x: p[0], z: p[1] }; });
  L.GAL = [[-62, 26], [-55, 26], [-48, 26], [-62, 32.5], [-55, 32.5], [-48, 32.5], [224, -24], [226, -24], [228, -24], [224, -24], [226, -24], [228, -24]].map(function (p, i) { return { x: p[0], z: p[1], y: i >= 6 ? 6 + (i - 6) * 5 : 0 }; });
  // the tower's cars sit on its floors, round the glass cylinder
  for (var t = 6; t < 12; t++) { var a = (t - 6) / 6 * Math.PI * 2; L.GAL[t] = { x: 225 + Math.cos(a) * 3.6, z: -15 + Math.sin(a) * 3.6, y: 3 + (t - 6) * 5.5, yaw: -a }; }

  // where each pad sits (the building it makes is drawn by STRUCT below)
  var PADPOS = {
    tools: [-31, -21], bay2: [-21, -21], mech1: [-14, -21], lift: [-34.5, -24], sign: [-8, -21], wait: [-40, -12], parking: [-2, 2],
    expand: [-8, -16], staff: [-40, -22], bay4: [-2, -20], wash: [24, -30], resto: [-52, -22],
    show: [30, -9], custom: [50, -22], lot: [31, 16], bay6: [6, -21], lounge: [-40, 12],
    glass: [28, 2], gallery: [-38, 28], fountain: [8, 18], coast: [118, 34],
    track: [8, -112], parts: [-104, -8], hq: [-10, -54],
    hypershow: [168, 18], tower: [212, -2], estate: [236, -36], marina: [196, 62]
  };
  L.PADPOS = PADPOS;

  // ---------- races: checkpoints are gates you drive through, in order (the last one is the finish)
  var RX = 150, RZ = 70, RCZ = -200;
  L.RACES = {
    sprint: { start: { x: 40, z: 48, yaw: Math.PI / 2 }, cps: [[110, 10], [60, -90], [-60, -90], [-110, -20], [-60, 48], [40, 48]].map(function (p) { return { x: p[0], z: p[1] }; }), w: 13 },
    ridge: { start: { x: 0, z: RCZ + RZ, yaw: Math.PI / 2 }, cps: [], w: 14 }
  };
  for (var c = 1; c <= 6; c++) { var th = c / 6 * Math.PI * 2; L.RACES.ridge.cps.push({ x: RX * Math.sin(th), z: RCZ + RZ * Math.cos(th) }); }
  L.RIDGE = { rx: RX, rz: RZ, cz: RCZ };

  // roads: rectangles plus the Ridge oval (driving on them is full speed; grass is slower for road cars)
  var ROADS = [[-270, 42, 300, 54], [104, -96, 116, 54], [-116, -96, 116, -84], [-116, -96, -104, 54], [-6, -132, 6, -84], [20, 30, 32, 42], [150, -40, 162, 42], [150, -40, 240, -28]];
  var LOTS = [[-72, -48, 72, 38], [160, -30, 245, 40]];

  GH.World = function (scene, quality) {
    var W = { L: L, scene: scene, pads: {}, structs: {}, ghosts: {}, anims: [], fx: [], time: 0, roofs: [] };
    var root = new THREE.Group(); scene.add(root);
    var hi = quality === 'high', lo = quality === 'low';
    var boxes = [], circles = [], dynBoxes = {};

    // ---------- canvas textures
    function canvasTex(w, h, draw, rep) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
      var tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8;
      if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); }
      return tx;
    }
    function noise(x, w, h, base, n, amt) {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * amt) + ')'; var s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s, s); }
    }
    var grassTex = canvasTex(256, 256, function (x, w, h) { noise(x, w, h, '#78b65a', 2600, 0.08); for (var i = 0; i < 40; i++) { x.fillStyle = 'rgba(60,120,50,.12)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 24, 0, 7); x.fill(); } }, [140, 140]);
    var concTex = canvasTex(256, 256, function (x, w, h) { noise(x, w, h, '#6f747c', 2600, 0.08); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); }, [36, 22]);
    function roadTex(len, wide, dashed) {
      return canvasTex(128, 128, function (x, w, h) {
        noise(x, w, h, '#4a4e57', 900, 0.07);
        x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(4, 0, 4, h); x.fillRect(w - 8, 0, 4, h);
        if (dashed) { x.fillStyle = '#f2c230'; x.fillRect(w / 2 - 2, 8, 4, 48); x.fillRect(w / 2 - 2, 72, 4, 48); }
      }, [1, len / wide]);
    }

    // ---------- ground, sky, sea
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
    LOTS.forEach(function (l) {
      var w = l[2] - l[0], d = l[3] - l[1], tx = concTex.clone(); tx.needsUpdate = true; tx.repeat.set(w / 8, d / 8);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85 }));
      m.rotation.x = -Math.PI / 2; m.position.set((l[0] + l[2]) / 2, 0.02, (l[1] + l[3]) / 2); m.receiveShadow = true; root.add(m);
    });
    ROADS.forEach(function (r, i) {
      var w = r[2] - r[0], d = r[3] - r[1], along = w > d, len = Math.max(w, d), wide = Math.min(w, d);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(wide, len), new THREE.MeshStandardMaterial({ map: roadTex(len, wide, i < 5), roughness: 0.9 }));
      m.rotation.x = -Math.PI / 2; if (along) m.rotation.z = Math.PI / 2;
      m.position.set((r[0] + r[2]) / 2, 0.04 + i * 0.002, (r[1] + r[3]) / 2); m.receiveShadow = true; root.add(m);
    });
    // the Ridge oval
    (function () {
      var g = new THREE.RingGeometry(1 - 7 / 110, 1 + 7 / 110, 96, 1);
      var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: roadTex(10, 10, false), roughness: 0.9 }));
      m.material.map.repeat.set(1, 1);
      m.rotation.x = -Math.PI / 2; m.scale.set(RX, RZ, 1); m.position.set(0, 0.05, RCZ); m.receiveShadow = true; root.add(m);
      // kerbs: red and white blocks round the inside edge
      var kerbA = std(0xe8455b, 0.6), kerbB = std(0xf3efe6, 0.6);
      for (var i = 0; i < 120; i++) {
        var th = i / 120 * Math.PI * 2, kx = (RX - 7.5) * Math.sin(th), kz = RCZ + (RZ - 7.5) * Math.cos(th);
        var o = mesh(box(2.4, 0.18, 0.8), i % 2 ? kerbA : kerbB, kx, 0.09, kz, false); o.rotation.y = Math.atan2(RX * Math.cos(th), -RZ * Math.sin(th)) + Math.PI / 2; root.add(o);
      }
    })();
    // sea beyond Harbor Row, with a beach
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 300), new THREE.MeshStandardMaterial({ color: 0x3aa0c8, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.92 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(330, 0.08, 230); root.add(sea); W.sea = sea;
    var sand = new THREE.Mesh(new THREE.PlaneGeometry(260, 22), std(0xe9d7a6, 0.95)); sand.rotation.x = -Math.PI / 2; sand.position.set(220, 0.03, 71); sand.receiveShadow = true; root.add(sand);
    boxes.push({ x0: 140, z0: 80, x1: 700, z1: 600 });   // the water
    // edges of the world
    boxes.push({ x0: -700, z0: -700, x1: -280, z1: 700 }, { x0: 310, z0: -700, x1: 700, z1: 700 }, { x0: -700, z0: -700, x1: 700, z1: -310 }, { x0: -700, z0: 160, x1: 700, z1: 700 });

    // hills: big soft mounds round the edge of the map (scenery only)
    var hillM = std(0x6aa84a, 0.95), hill2 = std(0x5c9a48, 0.95);
    [[-330, -200, 120, 40], [-200, -360, 140, 55], [60, -380, 170, 70], [300, -300, 150, 60], [-360, 60, 110, 35], [-250, 230, 140, 30], [0, 260, 180, 26], [-300, -40, 90, 28]].forEach(function (h, i) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillM : hill2);
      m.scale.set(h[2], h[3], h[2] * 0.8); m.position.set(h[0], -2, h[1]); m.receiveShadow = true; root.add(m);
    });
    // the cliff under the estate
    var cliff = mesh(new THREE.CylinderGeometry(26, 34, 10, 9), std(0xa9967a, 0.95), 252, 5, -52); cliff.receiveShadow = true; root.add(cliff);
    boxes.push({ x0: 230, z0: -76, x1: 276, z1: -30, cliff: true });

    // ---------- town: houses, trees, lamps, fences
    var HOUSE_COLS = [0xf3e3c3, 0xd7e6f0, 0xf2d0c4, 0xe4efd6, 0xf6eed8, 0xdcd3ef], ROOF_COLS = [0x8a4a3a, 0x3f4f66, 0x6a4f3a, 0x5a3a4a];
    function house(x, z, rot, i) {
      var g = new THREE.Group(), w = 9 + (i % 3) * 2, d = 8, h = 4.2 + (i % 2) * 2.6;
      g.add(mesh(box(w, h, d), std(HOUSE_COLS[i % HOUSE_COLS.length], 0.85), 0, h / 2, 0));
      var roof = mesh(new THREE.CylinderGeometry(0.01, d * 0.72, w + 0.8, 4, 1), std(ROOF_COLS[i % ROOF_COLS.length], 0.8), 0, h + 1.5, 0);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.55); g.add(roof);
      var win = std(0x9fc6dd, 0.2, 0.4);
      for (var k = -1; k <= 1; k += 2) { g.add(mesh(box(1.4, 1.2, 0.08), win, k * w * 0.25, h * 0.55, d / 2 + 0.02, false)); }
      g.add(mesh(box(1.2, 2.1, 0.1), std(0x7a5233, 0.7), 0, 1.05, d / 2 + 0.03, false));
      g.position.set(x, 0, z); g.rotation.y = rot; root.add(g);
      var hw = (Math.abs(Math.sin(rot)) > 0.5 ? d : w) / 2 + 0.3, hd = (Math.abs(Math.sin(rot)) > 0.5 ? w : d) / 2 + 0.3;
      boxes.push({ x0: x - hw, z0: z - hd, x1: x + hw, z1: z + hd });
    }
    var hi2 = 0;
    for (var hx = -250; hx <= 120; hx += 19) { if (hx > -40 && hx < 60) continue; house(hx, 72 + (hi2 % 2) * 4, Math.PI, hi2++); }
    for (hx = -95; hx <= 95; hx += 22) { if (Math.abs(hx) < 12) continue; house(hx, -110, 0, hi2++); }
    for (var hz = -70; hz <= 30; hz += 20) { house(-135, hz, Math.PI / 2, hi2++); house(135 - 0, hz - 6, -Math.PI / 2, hi2++); }
    // trees (instanced: two meshes for hundreds of trees)
    var spots = [];
    var RESERVE = [[-170, -30, -120, 10], [-30, -84, -4, -58], [128, -80, 280, 80], [-20, -152, 20, -124]];
    function freeSpot(x, z) {
      if (isRoad(x, z) || onLot(x, z)) return false;
      for (var j = 0; j < RESERVE.length; j++) { var q = RESERVE[j]; if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) return false; }
      for (var i = 0; i < boxes.length; i++) { var b = boxes[i]; if (x > b.x0 - 4 && x < b.x1 + 4 && z > b.z0 - 4 && z < b.z1 + 4) return false; }
      if (Math.abs(x - 4) < 12 && z > -134 && z < -84) return false;
      return true;
    }
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var nTrees = lo ? 160 : hi ? 420 : 280, tries = 0;
    while (spots.length < nTrees && tries++ < 6000) { var x = -270 + rnd() * 560, z = -300 + rnd() * 450; if (x > 140 && z > 60) continue; if (freeSpot(x, z)) spots.push([x, z, 0.8 + rnd() * 0.7, rnd() < 0.35 ? 1 : 0]); }
    (function () {
      var trunkG = new THREE.CylinderGeometry(0.2, 0.3, 2.4, 6); trunkG.translate(0, 1.2, 0);
      var crownG = new THREE.IcosahedronGeometry(1.7, 0); crownG.translate(0, 3.4, 0);
      var pineG = new THREE.ConeGeometry(1.7, 4.2, 7); pineG.translate(0, 3.8, 0);
      var tm = new THREE.InstancedMesh(trunkG, std(0x7a5233, 0.9), spots.length);
      var round = spots.filter(function (s) { return !s[3]; }), pine = spots.filter(function (s) { return s[3]; });
      var cm = new THREE.InstancedMesh(crownG, std(0x4f9a4a, 0.85), round.length), pm = new THREE.InstancedMesh(pineG, std(0x3f7f50, 0.85), pine.length);
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      var ir = 0, ip = 0;
      spots.forEach(function (s, i) {
        q.setFromAxisAngle(up, s[0] * 13.1); sc.set(s[2], s[2], s[2]); ps.set(s[0], 0, s[1]); m4.compose(ps, q, sc);
        tm.setMatrixAt(i, m4); if (s[3]) pm.setMatrixAt(ip++, m4); else cm.setMatrixAt(ir++, m4);
        circles.push({ x: s[0], z: s[1], r: 0.5 * s[2] });
      });
      [tm, cm, pm].forEach(function (m) { m.castShadow = true; m.receiveShadow = false; root.add(m); });
      // blob shadows under the trees
      var bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
      var bm = new THREE.InstancedMesh(bg, M.blob(1, 1).material, spots.length);
      spots.forEach(function (s, i) { sc.set(5 * s[2], 1, 5 * s[2]); ps.set(s[0], 0.035, s[1]); m4.compose(ps, new THREE.Quaternion(), sc); bm.setMatrixAt(i, m4); });
      root.add(bm);
    })();
    // lamps along the main road and round the lot
    (function () {
      var pts = [];
      for (var x = -260; x <= 290; x += 26) { pts.push([x, 40, 0]); pts.push([x + 13, 56, Math.PI]); }
      for (var z = -80; z <= 30; z += 26) { pts.push([102, z, -Math.PI / 2]); pts.push([-102, z, Math.PI / 2]); }
      pts.forEach(function (p) { var l = M.lamp(); l.position.set(p[0], 0, p[1]); l.rotation.y = p[2] + Math.PI / 2; root.add(l); circles.push({ x: p[0], z: p[1], r: 0.25 }); });
    })();
    // a low fence round the back of the lot, and hedges at the front with gaps for the driveway
    (function () {
      var fm = std(0xf3efe6, 0.7), hm = std(0x4f8a4a, 0.9);
      [[-72, -48, 72, -47.4]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 1.2, 0.3), fm, (f[0] + f[2]) / 2, 0.6, (f[1] + f[3]) / 2); root.add(o); boxes.push({ x0: f[0], z0: f[1], x1: f[2], z1: f[3] }); });
      [[-72, 38, 18, 39], [34, 38, 72, 39]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 0.9, 1.0), hm, (f[0] + f[2]) / 2, 0.45, (f[1] + f[3]) / 2); root.add(o); boxes.push({ x0: f[0], z0: f[1] - 0.2, x1: f[2], z1: f[3] + 0.2 }); });
    })();

    // the lot: a pale walkway round the edge, painted lanes, planters with trees and lamps
    (function () {
      var walk = std(0xd8d2c4, 0.9), lane = std(0xf2f2ee, 0.7), yel = std(0xf2c230, 0.6), plant = std(0xb9b2a2, 0.85), soil = std(0x5c4a36, 1);
      [[-72, -48, 72, -44], [-72, 34, 18, 38], [34, 34, 72, 38], [-72, -48, -68, 38], [68, -48, 72, 38]].forEach(function (r) { var o = mesh(box(r[2] - r[0], 0.12, r[3] - r[1]), walk, (r[0] + r[2]) / 2, 0.06, (r[1] + r[3]) / 2, false); o.receiveShadow = true; root.add(o); });
      // the customer lane: in by the driveway, round the front of the garage
      [[28, 34, 28, -18], [24, 34, 24, -18]].forEach(function (l) { for (var z = l[3]; z < l[1]; z += 4) root.add(mesh(box(0.2, 0.02, 2), yel, l[0] + 2, 0.035, z, false)); });
      for (var x = -34; x < 28; x += 4) root.add(mesh(box(2, 0.02, 0.2), lane, x, 0.035, -18, false));
      // arrows painted on the driveway
      [[30, 28], [30, 12]].forEach(function (a) { var o = mesh(new THREE.ConeGeometry(0.9, 1.8, 3), lane, a[0], 0.04, a[1], false); o.rotation.x = -Math.PI / 2; o.rotation.z = Math.PI; o.scale.y = 0.02; root.add(o); });
      // planters
      [[-66, 30], [-30, 30], [10, 30], [64, 30], [-66, -6], [66, 8], [66, -40], [-66, -42]].forEach(function (p, i) {
        var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); root.add(g);
        g.add(mesh(box(4, 0.6, 4), plant, 0, 0.3, 0)); g.add(mesh(box(3.6, 0.1, 3.6), soil, 0, 0.62, 0, false));
        var tr = M.tree(0.8, i % 2); tr.position.y = 0.6; g.add(tr);
        boxes.push({ x0: p[0] - 2, z0: p[1] - 2, x1: p[0] + 2, z1: p[1] + 2 });
      });
      [[-50, 34.5], [-10, 34.5], [46, 34.5], [-69, 0], [69, -20]].forEach(function (p) { var l = M.lamp(); l.position.set(p[0], 0, p[1]); l.rotation.y = -Math.PI / 2; root.add(l); circles.push({ x: p[0], z: p[1], r: 0.25 }); });
    })();

    // ---------- helpers for buildings
    function sign(text, bg, fg, w, h, font) {
      var tx = canvasTex(512, Math.round(512 * h / w), function (x, cw, ch) {
        x.fillStyle = bg; x.fillRect(0, 0, cw, ch);
        x.fillStyle = fg; x.font = (font || '800') + ' ' + Math.round(ch * 0.56) + 'px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(text, cw / 2, ch / 2 + 2);
      });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.25 }));
      return m;
    }
    // walls round a rectangle, with one side open (or a gap): returns the colliders
    function walls(g, cx, cz, w, d, h, m, open, gap, thick) {
      var t = thick || 0.3, out = [], hw = w / 2, hd = d / 2;
      function wall(x0, z0, x1, z1) {
        var ww = Math.max(t, x1 - x0), dd = Math.max(t, z1 - z0);
        var o = mesh(box(ww, h, dd), m, (x0 + x1) / 2 - cx, h / 2, (z0 + z1) / 2 - cz); o.receiveShadow = true; g.add(o);
        out.push({ x0: x0, z0: z0, x1: x1, z1: z1 });
      }
      var sides = { n: [cx - hw, cz - hd, cx + hw, cz - hd + t], s: [cx - hw, cz + hd - t, cx + hw, cz + hd], w: [cx - hw, cz - hd, cx - hw + t, cz + hd], e: [cx + hw - t, cz - hd, cx + hw, cz + hd] };
      for (var k in sides) {
        if (k === open) continue;
        var s = sides[k];
        if (gap && gap.side === k) {   // a doorway in the middle
          if (k === 'n' || k === 's') { wall(s[0], s[1], cx + (gap.at || 0) - gap.w / 2, s[3]); wall(cx + (gap.at || 0) + gap.w / 2, s[1], s[2], s[3]); }
          else { wall(s[0], s[1], s[2], cz + (gap.at || 0) - gap.w / 2); wall(s[0], cz + (gap.at || 0) + gap.w / 2, s[2], s[3]); }
        } else wall(s[0], s[1], s[2], s[3]);
      }
      return out;
    }
    function slab(g, w, d, y, m, x, z) { var o = mesh(box(w, 0.25, d), m, x || 0, y, z || 0); o.receiveShadow = true; g.add(o); return o; }
    function roofPlane(g, w, d, y, m, x, z) { var o = mesh(box(w, 0.35, d), m, x || 0, y, z || 0); g.add(o); W.roofs.push(o); return o; }
    var white = std(0xf6f4ee, 0.6), cream = std(0xf0e6cf, 0.8), red = std(0xd94a3b, 0.6), navy = std(0x1d2b44, 0.6), goldM = std(0xd8b04a, 0.3, 0.8);
    var rust = std(0xa8754a, 0.95), oldRoof = std(0x7d8a8c, 0.8, 0.3), concrete = std(0xcfc9bc, 0.9), steel = std(0x9aa3ad, 0.4, 0.7), glassW = new THREE.MeshStandardMaterial({ color: 0xbfe4f2, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.35, depthWrite: false });
    var dark = M.dark;
    W.glassMat = glassW;

    /* STRUCT[id](g) builds a pad's building into group g (positioned at its anchor) and returns colliders in world
       coordinates. The anchor is A[id]; a pad without a building returns nothing. */
    var A = {
      tools: [-27, -36], lift: [-27, -31], wait: [-46, -6], parking: [0, 0], staff: [-46, -34], wash: [38, -35], resto: [-60, -32],
      show: [44, -6], custom: [58, -32], lot: [47, 19], lounge: [-52, 12], glass: [48, -3], gallery: [-54, 29], fountain: [4, 24],
      coast: [128, 48], track: [0, -124], parts: [-150, -10], hq: [-18, -72], hypershow: [195, 4], tower: [225, -15], estate: [252, -52], marina: [205, 92]
    };
    var STRUCT = {
      tools: function (g) { var tb = M.toolbox(); tb.position.set(-2, 0, 2); g.add(tb); var rack = mesh(box(3, 2.2, 0.15), std(0x5a6470, 0.6, 0.4), 1.2, 1.6, 0.4); g.add(rack); for (var i = 0; i < 5; i++) g.add(mesh(box(0.08, 0.6, 0.1), M.chrome, 0.2 + i * 0.5, 1.6, 0.55)); },
      lift: function (g) { [-1.7, 1.7].forEach(function (x) { g.add(mesh(box(0.35, 3.4, 0.35), std(0xf2c230, 0.5, 0.3), x, 1.7, 0)); g.add(mesh(box(0.25, 0.15, 3.2), steel, x * 0.82, 0.3, 0)); }); return []; },
      wait: function (g) {
        var b1 = M.bench(), b2 = M.bench(); b1.position.set(-1.5, 0, 0.5); b2.position.set(1.5, 0, 0.5); g.add(b1); g.add(b2);
        [-3.2, 3.2].forEach(function (x) { g.add(mesh(cyl(0.08, 0.08, 3, 6), steel, x, 1.5, -0.8)); g.add(mesh(cyl(0.08, 0.08, 3, 6), steel, x, 1.5, 1.8)); });
        var aw = mesh(box(7, 0.12, 3.2), std(0x29a3d0, 0.6), 0, 3.05, 0.5); aw.rotation.x = 0.08; g.add(aw);
        var vm = mesh(box(1, 2, 0.8), std(0xe8455b, 0.4), 4.2, 1, -0.5); g.add(vm); g.add(mesh(box(0.7, 1.2, 0.05), std(0xbfe4f2, 0.1), 4.2, 1.2, -0.08, false));
        return [{ x0: -50.5, z0: -6.8, x1: -45.8, z1: -5.2 }];
      },
      parking: function (g) {
        var lm = std(0xffffff, 0.6);
        L.QUEUE.forEach(function (q) { [-1, 1].forEach(function (s) { var o = mesh(box(0.15, 0.02, 4.6), lm, q.x + s * 2.8, 0.035, q.z, false); g.add(o); }); g.add(mesh(box(1.6, 0.18, 0.3), concrete, q.x, 0.09, q.z - 2.4, false)); });
      },
      staff: function (g) {
        var cl = walls(g, A.staff[0], A.staff[1], 8, 8, 3.4, std(0xe4efd6, 0.8), null, { side: 's', w: 1.6 });
        roofPlane(g, 8.6, 8.6, 3.5, navy); var s = sign('STAFF', '#1d2b44', '#fff', 3, 0.7); s.position.set(0, 3.0, 4.05); g.add(s);
        return cl;
      },
      wash: function (g) {
        var cl = walls(g, A.wash[0], A.wash[1], 20, 8, 4.4, std(0xd7e6f0, 0.6), null, null);
        cl = cl.filter(function (c) { return c.z1 - c.z0 < 1; });   // only the long sides: cars drive through the ends
        g.children.slice().forEach(function (o) { if (o.geometry && o.geometry.parameters && o.geometry.parameters.depth > 1) g.remove(o); });
        roofPlane(g, 20.6, 8.6, 4.5, std(0x29a3d0, 0.5));
        W.brushes = [];
        [-4, 0, 4].forEach(function (x) { [-2.2, 2.2].forEach(function (z) { var b = mesh(cyl(0.55, 0.55, 3.4, 10), std(0x3d5ee8, 0.9), x, 1.9, z); g.add(b); W.brushes.push(b); }); });
        var s = sign('SUDS & SHINE', '#29a3d0', '#fff', 7, 1.2); s.position.set(0, 5.4, 4.35); g.add(s);
        var car = M.car('sprig', {}, { colour: '#e8455b', noBlob: true }); car.rotation.y = Math.PI / 2; g.add(car); W.washCar = car;
        return cl;
      },
      resto: function (g) {
        var cl = walls(g, A.resto[0], A.resto[1], 14, 12, 4.6, std(0xf0d9b5, 0.85), 's');
        roofPlane(g, 14.6, 12.6, 4.7, std(0x6a4f3a, 0.8)); slab(g, 13.5, 11.5, 0.12, concrete);
        var s = sign('RESTORATION', '#6a4f3a', '#f6eed8', 6, 1); s.position.set(0, 4.0, 6.05); g.add(s);
        var tl = M.tires(3); tl.position.set(-5.5, 0, -4); g.add(tl); var cr = M.crate(); cr.position.set(5.4, 0, -4.4); g.add(cr);
        return cl;
      },
      show: function (g) {
        var cl = walls(g, A.show[0], A.show[1], 20, 12, 4.6, white, null, { side: 's', w: 5 });
        // the front wall is glass
        g.children.forEach(function (o) { if (Math.abs(o.position.z - 5.85) < 0.2) o.material = glassW; });
        slab(g, 19.6, 11.6, 0.12, std(0xf6f4ee, 0.25, 0.1)); roofPlane(g, 21, 13, 4.75, white);
        var s = sign('GEARHEAD MOTORS', '#ffffff', '#1d2b44', 9, 1.1); s.position.set(0, 5.6, 6.1); g.add(s);
        var desk = mesh(box(3, 1.1, 1), navy, 0, 0.55, -3.5); g.add(desk);
        return cl;
      },
      custom: function (g) {
        var cl = walls(g, A.custom[0], A.custom[1], 14, 12, 5, std(0x2b2f3a, 0.6), 's');
        roofPlane(g, 14.6, 12.6, 5.1, std(0x1c1f24, 0.6)); slab(g, 13.5, 11.5, 0.12, std(0x3a4048, 0.4, 0.3));
        var tt = mesh(cyl(3, 3, 0.25, 32), std(0x9aa3ad, 0.3, 0.8), 0, 0.2, -1); g.add(tt); W.turntable = tt;
        var s = sign('STUDIO', '#2b2f3a', '#ff4fd8', 5, 1.1); s.position.set(0, 4.3, 6.05); g.add(s);
        var neon = mesh(box(12, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), 0, 4.9, 6.1, false); g.add(neon);
        return cl;
      },
      lot: function (g) {
        [-10, -3, 4, 11].forEach(function (x) { var r = mesh(box(6, 0.3, 5), std(0xf6f4ee, 0.5), x, 0.15, 0); r.receiveShadow = true; g.add(r); });
        [-13.5, -6.5, 0.5, 7.5, 14.5].forEach(function (x, i) { var f = M.flag([0xe8455b, 0xf2c230, 0x29a3d0, 0x4fb06a, 0x9a5ae8][i]); f.position.set(x, 0, -3); g.add(f); W.flags = (W.flags || []).concat([f]); });
      },
      lounge: function (g) {
        var cl = walls(g, A.lounge[0], A.lounge[1], 12, 10, 3.8, std(0xf6eed8, 0.7), null, { side: 'e', w: 2.4 });
        g.children.forEach(function (o) { if (Math.abs(o.position.x - 5.85) < 0.2) o.material = glassW; });
        roofPlane(g, 12.8, 10.8, 3.9, std(0x3f4f66, 0.6)); slab(g, 11.6, 9.6, 0.12, std(0xb07a45, 0.6));
        [[-3, -2], [-3, 2], [1, -3]].forEach(function (p) { var s = mesh(box(2.6, 0.7, 1), std(0x29a3d0, 0.9), p[0], 0.45, p[1]); g.add(s); });
        g.add(mesh(box(1.2, 1.1, 3), std(0x2b2f3a, 0.5), 4.2, 0.55, -2));
        var s = sign('LOUNGE', '#3f4f66', '#fff', 3.5, 0.8); s.position.set(6.05, 3.0, 0); s.rotation.y = Math.PI / 2; g.add(s);
        return cl;
      },
      glass: function (g) {
        var cl = walls(g, A.glass[0], A.glass[1], 32, 22, 9, glassW, null, { side: 's', w: 7 });
        slab(g, 31.6, 21.6, 0.12, std(0xf6f4ee, 0.2, 0.15));
        // a mezzanine floor at the back, white frame, gold trim
        slab(g, 31, 6, 4.5, white, 0, -7.5); g.add(mesh(box(31, 1, 0.08), glassW, 0, 5.1, -4.5, false));
        roofPlane(g, 33, 23, 9.2, white); g.add(mesh(box(33.2, 0.35, 0.35), goldM, 0, 9.45, 11.4)); g.add(mesh(box(0.4, 9, 0.4), white, -16, 4.5, 11)); g.add(mesh(box(0.4, 9, 0.4), white, 16, 4.5, 11));
        var s = sign('GEARHEAD MOTORS', '#ffffff', '#b8901f', 14, 1.6, '900'); s.position.set(0, 7.6, 11.1); g.add(s);
        var desk = mesh(box(3.4, 1.1, 1), goldM, -4, 0.55, -6.5); g.add(desk);
        return cl;
      },
      gallery: function (g) {
        var cl = walls(g, A.gallery[0], A.gallery[1], 24, 14, 6, std(0x2b2f3a, 0.4), null, { side: 'e', w: 4 });
        g.children.forEach(function (o) { if (Math.abs(o.position.z - 6.85) < 0.2) o.material = glassW; });
        slab(g, 23.6, 13.6, 0.12, std(0x111318, 0.15, 0.4)); roofPlane(g, 24.6, 14.6, 6.1, std(0x2b2f3a, 0.5));
        L.GAL.slice(0, 6).forEach(function (p) { var d = mesh(cyl(2.4, 2.6, 0.3, 24), std(0xf6f4ee, 0.3, 0.2), p.x - A.gallery[0], 0.15, p.z - A.gallery[1]); g.add(d); });
        var s = sign('COLLECTOR GALLERY', '#2b2f3a', '#d8b04a', 9, 1.1); s.position.set(0, 5.0, 7.1); g.add(s);
        return cl;
      },
      fountain: function (g) {
        g.add(mesh(cyl(7, 7.4, 0.8, 32), std(0xe8e2d4, 0.6), 0, 0.4, 0));
        var water = mesh(cyl(6.4, 6.4, 0.1, 32), std(0x5fc3e8, 0.1, 0.2), 0, 0.8, 0, false); g.add(water);
        g.add(mesh(cyl(0.8, 1.2, 2.6, 12), std(0xe8e2d4, 0.6), 0, 1.6, 0));
        var jet = mesh(cyl(0.2, 0.6, 3, 10), new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6 }), 0, 4.2, 0, false); g.add(jet); W.jet = jet;
        for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2, p = mesh(box(1.4, 0.5, 1.4), std(0xe0b8d8, 0.8), Math.cos(a) * 9.5, 0.25, Math.sin(a) * 9.5); g.add(p); }
        return [{ x0: A.fountain[0] - 6.5, z0: A.fountain[1] - 6.5, x1: A.fountain[0] + 6.5, z1: A.fountain[1] + 6.5 }];
      },
      coast: function (g) {
        var s = sign('HARBOR ROW', '#29a3d0', '#fff', 10, 1.6); s.position.set(0, 7.2, -6.5); g.add(s);
        [-7, 7].forEach(function (z) { g.add(mesh(box(0.6, 8, 0.6), white, 0, 4, z - 0)); }); g.add(mesh(box(0.8, 0.8, 15), white, 0, 8, 0));
        s.position.set(0.45, 7.0, 0); s.rotation.y = Math.PI / 2; var s2 = s.clone(); s2.rotation.y = -Math.PI / 2; s2.position.x = -0.45; g.add(s2);
        var lot = new THREE.Mesh(new THREE.PlaneGeometry(85, 70), std(0xe9e3d4, 0.8)); lot.rotation.x = -Math.PI / 2; lot.position.set(74, 0.025, -43); lot.receiveShadow = true; g.add(lot);
        [[90, -60], [60, -10], [110, -5]].forEach(function (p) { var palm = M.tree(1.2, 2); palm.position.set(p[0], 0, p[1]); g.add(palm); });
      },
      track: function (g) {
        var stand = new THREE.Group(); g.add(stand);
        for (var i = 0; i < 6; i++) stand.add(mesh(box(36, 0.8, 1.6), std(i % 2 ? 0xd94a3b : 0xf6f4ee, 0.7), 0, 0.4 + i * 0.8, -16 - i * 1.6));
        stand.add(mesh(box(38, 0.4, 11), std(0x1d2b44, 0.6), 0, 7, -20.5));
        var s = sign('RIDGE CIRCUIT', '#1d2b44', '#f2c230', 14, 1.8); s.position.set(0, 8.4, -15); g.add(s);
        return [{ x0: -18, z0: -150, x1: 18, z1: -139 }];
      },
      parts: function (g) {
        var cl = walls(g, A.parts[0], A.parts[1], 34, 22, 9, std(0xd7dde4, 0.6), null, null);
        roofPlane(g, 35, 23, 9.2, std(0x5a6470, 0.5, 0.4));
        g.add(mesh(cyl(1.2, 1.5, 18, 12), std(0x8d939b, 0.6), 12, 9, -6)); g.add(mesh(cyl(1.25, 1.25, 1.2, 12), red, 12, 17.6, -6));
        var s = sign('GEARHEAD PARTS WORKS', '#5a6470', '#fff', 16, 1.8); s.position.set(0, 7, 11.05); g.add(s);
        var dock = mesh(box(8, 1.2, 4), concrete, 20, 0.6, 4); g.add(dock);
        var truck = M.car('haulwell', { paint: 7 }, { noBlob: false }); truck.position.set(26, 0, 6); truck.rotation.y = Math.PI / 2; g.add(truck); W.truck = truck;
        return cl;
      },
      hq: function (g) {
        var m = new THREE.MeshStandardMaterial({ color: 0x8fc8e8, roughness: 0.1, metalness: 0.7 });
        var tw = mesh(box(16, 44, 16), m, 0, 22, 0); g.add(tw);
        for (var i = 1; i < 11; i++) g.add(mesh(box(16.2, 0.25, 16.2), white, 0, i * 4, 0, false));
        g.add(mesh(box(17, 2, 17), goldM, 0, 45, 0)); g.add(mesh(cyl(0.2, 0.2, 8, 6), steel, 0, 50, 0));
        var s = sign('GEARHEAD', '#1d2b44', '#d8b04a', 12, 2.2, '900'); s.position.set(0, 38, 8.15); g.add(s);
        return [{ x0: A.hq[0] - 8.2, z0: A.hq[1] - 8.2, x1: A.hq[0] + 8.2, z1: A.hq[1] + 8.2 }];
      },
      hypershow: function (g) {
        slab(g, 42, 22, 0.15, std(0x111318, 0.1, 0.5));
        var arch = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 42, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide }));
        arch.rotation.z = Math.PI / 2; arch.position.y = 0; arch.scale.set(1, 1, 0.75); g.add(arch);
        g.add(mesh(box(42, 0.4, 0.4), goldM, 0, 0.3, 11));
        var s = sign('HYPERCAR PAVILION', '#111318', '#d8b04a', 14, 1.6, '900'); s.position.set(0, 9.2, 0); s.rotation.x = -0.3; g.add(s);
        return [{ x0: 174, z0: -7.5, x1: 216, z1: -6.8 }];
      },
      tower: function (g) {
        var m = new THREE.MeshStandardMaterial({ color: 0xbfe4f2, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.4, depthWrite: false });
        g.add(mesh(cyl(7, 7, 38, 32, 1), m, 0, 19, 0, false));
        for (var i = 0; i < 7; i++) g.add(mesh(cyl(7.2, 7.2, 0.4, 32), white, 0, i * 5.5 + 2.6, 0));
        g.add(mesh(box(2.2, 40, 2.2), std(0x2b2f3a, 0.4, 0.6), 0, 20, 0));
        g.add(mesh(cyl(7.6, 7.6, 1.2, 32), goldM, 0, 38.6, 0));
        return [{ x0: A.tower[0] - 6.5, z0: A.tower[1] - 6.5, x1: A.tower[0] + 6.5, z1: A.tower[1] + 6.5 }];
      },
      estate: function (g) {
        g.position.y = 10;
        g.add(mesh(box(20, 4, 12), white, 0, 2, 0)); g.add(mesh(box(14, 3.6, 10), std(0x2b2f3a, 0.5), 3, 5.8, -1));
        g.add(mesh(box(20.4, 3.2, 0.1), glassW, 0, 2, 6.05, false)); g.add(mesh(box(12, 0.3, 6), std(0x5fc3e8, 0.1, 0.2), -4, 0.2, 10));
        var p = M.tree(1.1, 2); p.position.set(8, 0, 9); g.add(p);
      },
      marina: function (g) {
        g.add(mesh(box(6, 0.5, 40), std(0xb07a45, 0.8), 0, 0.6, 0)); g.add(mesh(box(24, 0.5, 5), std(0xb07a45, 0.8), 0, 0.6, 14));
        var yacht = new THREE.Group(); g.add(yacht); yacht.position.set(10, 0, 2); W.yacht = yacht;
        yacht.add(mesh(box(5, 2.2, 18), white, 0, 1.2, 0)); yacht.add(mesh(box(4, 2, 10), navy, 0, 3.2, -1)); yacht.add(mesh(box(3.6, 1.4, 5), glassW, 0, 4.9, -1, false));
        yacht.add(mesh(new THREE.ConeGeometry(2.5, 5, 4), white, 0, 1.2, 10.5)).rotation.x = Math.PI / 2;
        return [{ x0: 202, z0: 72, x1: 208, z1: 112 }];
      }
    };
    W.A = A;

    // ---------- the garage: rebuilt when it changes (old -> painted -> expanded -> with the annex)
    var garage = new THREE.Group(); root.add(garage); var garageKey = '';
    function buildGarage(core) {
      var n = core.bays(), painted = core.has('sign'), big = core.has('expand'), annex = core.has('bay6');
      var key = n + '|' + painted + big + annex; if (key === garageKey) return false;
      garageKey = key;
      while (garage.children.length) garage.remove(garage.children[0]);
      dynBoxes.garage = [];
      var g = garage, wallM = big ? std(0xf6f4ee, 0.7) : painted ? cream : rust, roofM = big ? navy : painted ? std(0x8a4a3a, 0.7) : oldRoof, trim = big ? red : painted ? red : std(0x6a5a48, 0.9);
      var slots = big ? (annex ? 6 : 4) : 2, x0 = L.BAYS[0].x - 3.4, x1 = L.BAYS[slots - 1].x + 3.4, z0 = -39, z1 = -24.5, h = big ? 6.2 : 4.4;
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var wl = [[x0, z0, x1, z0 + 0.35], [x0, z0, x0 + 0.35, z1], [x1 - 0.35, z0, x1, z1]];
      wl.forEach(function (w) { var o = mesh(box(w[2] - w[0], h, w[3] - w[1]), wallM, (w[0] + w[2]) / 2, h / 2, (w[1] + w[3]) / 2); o.receiveShadow = true; g.add(o); dynBoxes.garage.push({ x0: w[0], z0: w[1], x1: w[2], z1: w[3] }); });
      // a front wall above the doors, posts between bays
      var fw = mesh(box(x1 - x0, h - 3.9, 0.35), wallM, cx, 3.9 + (h - 3.9) / 2, z1); g.add(fw);
      for (var i = 0; i <= slots; i++) { var px = L.BAYS[0].x - 3.2 + i * 6.4; g.add(mesh(box(0.5, 3.9, 0.5), trim, px, 1.95, z1)); dynBoxes.garage.push({ x0: px - 0.3, z0: z1 - 0.3, x1: px + 0.3, z1: z1 + 0.3 }); }
      var rf = mesh(box(x1 - x0 + 1, 0.4, z1 - z0 + 1.2), roofM, cx, h + 0.2, cz); g.add(rf);
      W.garageTop = { x0: x0, z0: z0, x1: x1, z1: z1, parts: [rf, fw] };
      if (!big && !painted) { rf.rotation.z = 0.02; for (var j = 0; j < 6; j++) g.add(mesh(box(0.9, 0.6, 0.05), std(0x8a5a3a, 0.95), x0 + 1 + j * 2.1, 1 + (j % 3) * 0.9, z0 + 0.4, false)); }
      // floor and the bay doors: open for bays you have, shutters for the rest
      var fl = mesh(box(x1 - x0, 0.1, z1 - z0), concrete, cx, 0.05, cz, false); fl.receiveShadow = true; g.add(fl);
      for (i = 0; i < slots; i++) {
        var bx = L.BAYS[i].x;
        if (i >= n) { var sh = mesh(box(5.8, 3.8, 0.2), std(0x9aa3ad, 0.6, 0.5), bx, 1.95, z1 - 0.1); g.add(sh); for (var s2 = 0; s2 < 8; s2++) g.add(mesh(box(5.8, 0.04, 0.05), std(0x6a7480, 0.6), bx, 0.4 + s2 * 0.45, z1 + 0.01, false)); dynBoxes.garage.push({ x0: bx - 3, z0: z1 - 0.3, x1: bx + 3, z1: z1 + 0.1 }); }
        else { g.add(mesh(box(5.6, 0.02, 0.25), std(0xf2c230, 0.6), bx, 0.11, z1 - 0.6, false)); var lamp = mesh(box(3, 0.1, 0.4), M.lightMat, bx, h - 0.3, cz, false); g.add(lamp); }
      }
      // the sign
      if (painted || big) { var sg = sign(big ? 'GEARHEAD SERVICE CENTER' : 'GEARHEAD GARAGE', big ? '#1d2b44' : '#d94a3b', '#fff', big ? 16 : 9, big ? 1.6 : 1.3); sg.position.set(cx, h - 0.9, z1 + 0.2); g.add(sg); W.garageTop.parts.push(sg); }
      else { var ol = sign('GARAGE', '#8a7a62', '#5a4a38', 5, 0.9); ol.position.set(cx - 1, 3.0, z1 + 0.2); ol.rotation.z = -0.12; g.add(ol); W.garageTop.parts.push(ol); }
      return true;
    }

    // ---------- the cash register kiosk (always there)
    (function () {
      var g = new THREE.Group(); g.position.set(L.REG.x, 0, L.REG.z); root.add(g);
      g.add(mesh(box(3, 1.1, 1.2), std(0x2b2f3a, 0.5), 0, 0.55, 0)); g.add(mesh(box(0.8, 0.5, 0.6), std(0x3a4048, 0.4, 0.5), 0, 1.35, 0));
      g.add(mesh(cyl(0.06, 0.06, 2.4, 6), steel, 1.2, 1.2, 0));
      var s = sign('$', '#d8b04a', '#fff', 0.9, 0.9, '900'); s.position.set(1.2, 2.6, 0.02); g.add(s); var s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.02; g.add(s2);
      boxes.push({ x0: L.REG.x - 1.6, z0: L.REG.z - 0.7, x1: L.REG.x + 1.6, z1: L.REG.z + 0.7 });
      var pad = mesh(cyl(1.4, 1.4, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0xd8b04a, emissive: 0x6a4a00, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.5 }), 0, 0.05, L.REGPAD.z - L.REG.z, false);
      g.add(pad); W.regPad = pad;
    })();
    // the Kettle's spot, a dealer's desk is in the showroom, the start arches
    (function () {
      var lm = std(0xffffff, 0.6);
      [-1, 1].forEach(function (s) { root.add(mesh(box(0.15, 0.02, 5.4), lm, L.HOMECAR.x + s * 1.6, 0.035, L.HOMECAR.z, false)); });
      var hs = sign('YOUR CAR', '#29a3d0', '#fff', 2.2, 0.5); hs.rotation.x = -Math.PI / 2; hs.position.set(L.HOMECAR.x, 0.04, L.HOMECAR.z - 3.2); root.add(hs);
    })();
    W.arches = {};
    function arch(id, p, w, col, text) {
      var g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; root.add(g);
      var m = std(col, 0.5);
      [-1, 1].forEach(function (s) { g.add(mesh(box(0.8, 6, 0.8), m, s * w / 2, 3, 0)); circles.push({ x: p.x + Math.cos(p.yaw) * s * w / 2, z: p.z - Math.sin(p.yaw) * s * w / 2, r: 0.6 }); });
      g.add(mesh(box(w + 0.8, 1.2, 0.8), m, 0, 6.2, 0));
      var s = sign(text, '#111318', '#fff', w * 0.8, 0.9); s.position.set(0, 6.2, 0.45); g.add(s); var s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.45; g.add(s2);
      // checkered start line
      var cv = canvasTex(64, 8, function (x) { for (var i = 0; i < 16; i++) for (var j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 4, j * 4, 4, 4); } });
      var line = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.4), new THREE.MeshStandardMaterial({ map: cv })); line.rotation.x = -Math.PI / 2; line.position.y = 0.06; g.add(line);
      W.arches[id] = g; return g;
    }
    arch('sprint', L.RACES.sprint.start, 13, 0xe8455b, 'TOWN SPRINT');
    arch('ridge', L.RACES.ridge.start, 15, 0x1d2b44, 'RIDGE CIRCUIT');
    // the gate to Harbor Row: a barrier that lifts once the district is open
    (function () {
      var g = new THREE.Group(); g.position.set(L.GATE.x, 0, L.GATE.z); root.add(g);
      g.add(mesh(box(1, 1.4, 1), std(0x2b2f3a, 0.5), 0, 0.7, -7.5));
      var arm = new THREE.Group(); arm.position.set(0, 1.2, -7.5); g.add(arm);
      var bar = mesh(box(0.25, 0.25, 15), std(0xe8455b, 0.5), 0, 0, 7.5); arm.add(bar);
      for (var i = 0; i < 5; i++) arm.add(mesh(box(0.27, 0.27, 1.2), std(0xffffff, 0.5), 0, 0, 1.5 + i * 3, false));
      W.gateArm = arm;
      var fence = std(0xf3efe6, 0.7);
      [[-60, 40], [56, 158]].forEach(function (f) { root.add(mesh(box(0.4, 1.6, f[1] - f[0]), fence, L.GATE.x, 0.8, (f[0] + f[1]) / 2)); boxes.push({ x0: L.GATE.x - 0.3, z0: f[0], x1: L.GATE.x + 0.3, z1: f[1] }); });
      root.add(mesh(box(0.4, 1.6, 84), fence, L.GATE.x, 0.8, -102)); boxes.push({ x0: L.GATE.x - 0.3, z0: -144, x1: L.GATE.x + 0.3, z1: -60 });
      var s = sign('HARBOR ROW: OPENS WITH THE COAST PAD', '#2b2f3a', '#f2c230', 9, 0.8); s.position.set(-0.6, 2.4, -7.5); s.rotation.y = -Math.PI / 2; g.add(s); W.gateSign = s;
    })();
    dynBoxes.gate = [{ x0: L.GATE.x - 0.4, z0: 40, x1: L.GATE.x + 0.4, z1: 56 }];

    // ---------- pads
    var padRing = new THREE.RingGeometry(1.15, 1.45, 40, 1, 0, Math.PI * 2);
    function makePad(p) {
      var pos = PADPOS[p.id] || [0, 30], g = new THREE.Group(); g.position.set(pos[0], 0, pos[1]); root.add(g);
      var base = new THREE.Mesh(cyl(1.5, 1.6, 0.16, 36), new THREE.MeshStandardMaterial({ color: 0x4fb06a, roughness: 0.4, emissive: 0x1a5a2a, emissiveIntensity: 0.5 }));
      base.position.y = 0.08; base.receiveShadow = true; g.add(base);
      var fill = new THREE.Mesh(padRing, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
      fill.rotation.x = -Math.PI / 2; fill.position.y = 0.18; g.add(fill);
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ff0a0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
      beam.position.y = 3.6; g.add(beam);
      var pad = { id: p.id, def: p, g: g, base: base, fill: fill, beam: beam, x: pos[0], z: pos[1], st: '', aff: -1, txt: '' };
      pad.label = M.label(512, 220, function (x, w, h) { drawPadLabel(x, w, h, pad); });
      pad.label.scale.set(4.4, 1.9, 1); pad.label.position.y = 3.4; g.add(pad.label);
      W.pads[p.id] = pad; return pad;
    }
    function drawPadLabel(x, w, h, pad) {
      var p = pad.def, locked = pad.st === 'locked', aff = pad.aff;
      M.rr(x, 8, 8, w - 16, h - 16, 26); x.fillStyle = locked ? 'rgba(43,47,58,.88)' : 'rgba(255,255,255,.94)'; x.fill();
      x.lineWidth = 6; x.strokeStyle = locked ? '#9aa3ad' : aff >= 1 ? '#4fb06a' : '#f0a020'; x.stroke();
      x.textAlign = 'center'; x.fillStyle = locked ? '#fff' : '#1d2b44';
      x.font = '800 50px Nunito, system-ui, sans-serif'; x.fillText(window.BackRoomLang ? BackRoomLang.t(p.name) : p.name, w / 2, 76, w - 40);
      x.font = '900 64px Nunito, system-ui, sans-serif'; x.fillStyle = locked ? '#f2c230' : aff >= 1 ? '#2f8a4a' : '#b8701a';
      x.fillText(locked ? (window.BackRoomLang ? BackRoomLang.t('Reputation level {n}', { n: p.lvl }) : 'Reputation level ' + p.lvl) : pad.txt, w / 2, 160, w - 40);
    }

    // ---------- syncing to the business
    function ghostOf(g) {
      var gm = new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.18, depthWrite: false });
      var c = g.clone(true);
      c.traverse(function (o) { if (o.isMesh || o.isSprite) { o.material = gm; o.castShadow = false; o.receiveShadow = false; } });
      return c;
    }
    function buildStruct(id) {
      if (!STRUCT[id] || W.structs[id]) return W.structs[id];
      var g = new THREE.Group(), a = A[id] || [0, 0]; g.position.set(a[0], 0, a[1]);
      var cl = STRUCT[id](g) || [];
      g.traverse(function (o) { if (o.isMesh && !o.material.transparent) { o.castShadow = true; } });
      W.structs[id] = { g: g, cl: cl };
      return W.structs[id];
    }
    W.sync = function (core, animate) {
      var changed = buildGarage(core);
      D.PADS.forEach(function (p) {
        var st = core.padState(p.id), pad = W.pads[p.id];
        // the building
        if (st === 'built') {
          var s = buildStruct(p.id);
          if (s && !s.g.parent) { root.add(s.g); if (s.cl) dynBoxes[p.id] = s.cl; if (animate) W.anims.push({ g: s.g, t: 0 }); changed = true; }
          if (W.ghosts[p.id]) { root.remove(W.ghosts[p.id]); delete W.ghosts[p.id]; }
        } else if ((st === 'open' || st === 'locked') && STRUCT[p.id] && !W.ghosts[p.id] && p.id !== 'parking' && p.id !== 'coast') {
          var s2 = buildStruct(p.id); var gh = ghostOf(s2.g); root.add(gh); W.ghosts[p.id] = gh;
        }
        // the pad itself
        if (st === 'open' || st === 'locked') {
          if (!pad) pad = makePad(p);
          pad.g.visible = true;
          var aff = Math.min(1, core.S.cash / core.padCost(p.id)), txt = GH.money(core.padCost(p.id));
          if (pad.st !== st || (aff >= 1) !== (pad.aff >= 1) || txt !== pad.txt) { pad.st = st; pad.aff = aff; pad.txt = txt; pad.label.userData.redraw(); }
          pad.aff = aff;
          var col = st === 'locked' ? 0x6a7480 : aff >= 1 ? 0x4fb06a : 0xf0a020;
          pad.base.material.color.setHex(col); pad.base.material.emissive.setHex(st === 'locked' ? 0x101418 : aff >= 1 ? 0x1a6a2a : 0x6a3a00);
          pad.fill.geometry = st === 'locked' ? padRing : ringPart(aff);
          pad.beam.material.color.setHex(aff >= 1 && st === 'open' ? 0x8ff0a0 : 0xffc870);
          pad.beam.visible = st === 'open';
        } else if (pad) { pad.g.visible = false; }
      });
      // the Harbor Row gate
      var open = core.has('coast'); W.gateOpen = open; W.gateSign.visible = !open;
      // the small showroom gives way to the glass one
      if (W.structs.show && W.structs.show.g.parent && core.has('glass')) { root.remove(W.structs.show.g); delete dynBoxes.show; changed = true; }
      if (changed) rebuildColliders();
    };
    var ringC = {};
    function ringPart(f) { var k = Math.round(f * 40); return ringC[k] || (ringC[k] = new THREE.RingGeometry(1.15, 1.45, 40, 1, Math.PI / 2, Math.max(0.001, k / 40 * Math.PI * 2))); }
    var allBoxes = boxes.slice();
    function rebuildColliders() { allBoxes = boxes.slice(); for (var k in dynBoxes) { if (k === 'gate' && W.gateOpen) continue; allBoxes = allBoxes.concat(dynBoxes[k]); } }
    W.rebuildColliders = rebuildColliders;

    // ---------- queries
    W.isRoad = isRoad;
    function isRoad(x, z) {
      for (var i = 0; i < ROADS.length; i++) { var r = ROADS[i]; if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true; }
      var n = Math.sqrt((x / RX) * (x / RX) + ((z - RCZ) / RZ) * ((z - RCZ) / RZ)), avg = (RX + RZ) / 2;
      return Math.abs(n - 1) * avg < 8;
    }
    W.onLot = onLot;
    function onLot(x, z) { for (var i = 0; i < LOTS.length; i++) { var l = LOTS[i]; if (x >= l[0] && x <= l[2] && z >= l[1] && z <= l[3]) return true; } return false; }
    W.district = function (x, z) {
      if (x > L.GATE.x) return 'Harbor Row';
      if (z < -116) return 'Ridge Circuit';
      if (x > -72 && x < 72 && z > -48 && z < 38) return 'Maple Street garage';
      return 'Maple Street';
    };
    // push a circle out of every wall; extra: other circles (cars) this frame
    W.collide = function (x, z, r, extra) {
      var hit = false, nx = 0, nz = 0, i, b;
      for (i = 0; i < allBoxes.length; i++) {
        b = allBoxes[i];
        if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
        var cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
        if (d2 > 1e-8) { if (d2 < r * r) { var d = Math.sqrt(d2), p = r - d; x += dx / d * p; z += dz / d * p; nx += dx / d; nz += dz / d; hit = true; } }
        else { // inside: out along the shortest way
          var l = x - b.x0, rr = b.x1 - x, u = z - b.z0, dd = b.z1 - z, m = Math.min(l, rr, u, dd);
          if (m === l) { x = b.x0 - r; nx -= 1; } else if (m === rr) { x = b.x1 + r; nx += 1; } else if (m === u) { z = b.z0 - r; nz -= 1; } else { z = b.z1 + r; nz += 1; }
          hit = true;
        }
      }
      var cs = extra ? circles.concat(extra) : circles;
      for (i = 0; i < cs.length; i++) {
        var c = cs[i], ex = x - c.x, ez = z - c.z, rs = r + c.r;
        if (ex > rs || ex < -rs || ez > rs || ez < -rs) continue;
        var e2 = ex * ex + ez * ez;
        if (e2 < rs * rs && e2 > 1e-8) { var e = Math.sqrt(e2), q = rs - e; x += ex / e * q; z += ez / e * q; nx += ex / e; nz += ez / e; hit = true; }
      }
      var nl = Math.sqrt(nx * nx + nz * nz) || 1;
      return { x: x, z: z, hit: hit, nx: nx / nl, nz: nz / nl };
    };

    // ---------- animation
    var dustG = new THREE.SphereGeometry(0.5, 6, 4), dustM = new THREE.MeshBasicMaterial({ color: 0xe8dcc4, transparent: true, opacity: 0.7, depthWrite: false });
    var pool = []; for (var pi = 0; pi < 60; pi++) { var dp = new THREE.Mesh(dustG, dustM.clone()); dp.visible = false; root.add(dp); pool.push({ m: dp, t: 1, life: 1, vx: 0, vy: 0, vz: 0 }); }
    W.puff = function (x, y, z, n, col, spread) {
      for (var i = 0, k = 0; i < pool.length && k < n; i++) {
        var p = pool[i]; if (p.t < p.life) continue; k++;
        p.t = 0; p.life = 0.6 + Math.random() * 0.6; p.m.visible = true; p.m.position.set(x + (Math.random() - 0.5) * (spread || 3), y, z + (Math.random() - 0.5) * (spread || 3));
        p.vx = (Math.random() - 0.5) * 4; p.vy = 1 + Math.random() * 3; p.vz = (Math.random() - 0.5) * 4; p.m.material.color.setHex(col || 0xe8dcc4);
      }
    };
    W.update = function (dt, core, camPos) {
      W.time += dt; var t = W.time;
      // roofs over the player go see-through, so the camera can look inside (garage, studio, desk...)
      var fx = W.focus ? W.focus.x : 1e9, fz = W.focus ? W.focus.z : 1e9, gt = W.garageTop;
      var cx = camPos ? camPos.x : 1e9, cz = camPos ? camPos.z : 1e9;
      if (gt) { var inG = (fx > gt.x0 && fx < gt.x1 && fz > gt.z0 && fz < gt.z1 + 0.6) || (cx > gt.x0 && cx < gt.x1 && cz > gt.z0 && cz < gt.z1); gt.parts.forEach(function (o) { o.visible = !inG; }); }
      W.roofs.forEach(function (o) {
        if (!o.parent || !o.parent.visible) return;
        var bb = o.userData.bb; if (!bb || o.userData.bbV !== o.parent.uuid + o.parent.scale.y) { if (o.parent.scale.y < 0.999) return; bb = o.userData.bb = new THREE.Box3().setFromObject(o); o.userData.bbV = o.parent.uuid + o.parent.scale.y; }
        o.visible = !((fx > bb.min.x - 0.5 && fx < bb.max.x + 0.5 && fz > bb.min.z - 0.5 && fz < bb.max.z + 0.5) || (cx > bb.min.x && cx < bb.max.x && cz > bb.min.z && cz < bb.max.z));
      });
      // price labels fade out when the camera is right on top of them
      for (var lid in W.pads) { var lb = W.pads[lid].label; if (!camPos || !lb.parent || !lb.parent.visible) continue; var wp = lb.getWorldPosition(tmpV), dd = wp.distanceTo(camPos); lb.material.opacity = Math.max(0, Math.min(1, (dd - 6) / 6)); }
      W.anims = W.anims.filter(function (a) {
        a.t += dt; var k = Math.min(1, a.t / 0.9), e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
        a.g.scale.set(1, Math.max(0.01, e), 1);
        if (a.t < 0.05) { var b = new THREE.Box3().setFromObject(a.g), c = b.getCenter(new THREE.Vector3()); W.puff(c.x, 0.5, c.z, 24, 0xe8dcc4, Math.min(14, b.max.x - b.min.x)); }
        return k < 1;
      });
      pool.forEach(function (p) { if (p.t >= p.life) return; p.t += dt; var k = p.t / p.life; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.vy -= 3 * dt; p.m.scale.setScalar(0.6 + k * 1.4); p.m.material.opacity = 0.7 * (1 - k); if (k >= 1) p.m.visible = false; });
      for (var id in W.pads) {
        var pad = W.pads[id]; if (!pad.g.visible) continue;
        pad.label.position.y = 3.4 + Math.sin(t * 2 + pad.x) * 0.12; pad.beam.material.opacity = 0.1 + Math.sin(t * 3) * 0.04;
      }
      if (W.brushes) W.brushes.forEach(function (b, i) { b.rotation.y += dt * 9 * (i % 2 ? 1 : -1); });
      if (W.washCar) { var k2 = ((core.S.washT || 0) % 8) / 8; W.washCar.position.x = -14 + k2 * 28; W.washCar.visible = core.has('wash'); }
      if (W.turntable) W.turntable.rotation.y += dt * 0.4;
      if (W.flags) W.flags.forEach(function (f, i) { f.userData.flag.rotation.y = Math.sin(t * 3 + i) * 0.25; });
      if (W.jet) { W.jet.scale.y = 1 + Math.sin(t * 5) * 0.08; }
      if (W.yacht) { W.yacht.position.y = Math.sin(t * 0.8) * 0.25; W.yacht.rotation.z = Math.sin(t * 0.6) * 0.03; }
      if (W.truck) { var tk = ((core.S.shipT || 0) / 40); W.truck.position.x = 26 + (tk < 0.15 ? (0.15 - tk) * 300 : 0); }
      if (W.gateArm) { var target = W.gateOpen ? -1.45 : 0; W.gateArm.rotation.x += (target - W.gateArm.rotation.x) * Math.min(1, dt * 3); }
      W.regPad.material.emissiveIntensity = core.S.till > 0 ? 0.5 + Math.sin(t * 5) * 0.3 : 0.15;
      W.sea.position.y = 0.08 + Math.sin(t * 0.7) * 0.04;
    };
    var tmpV = new THREE.Vector3();
    W.STRUCT = STRUCT;
    rebuildColliders();
    return W;
  };
  GH.WorldLayout = L;
})();
