/* Idle Garage Tycoon world: the town, the garage lot and everything the pads build, drawn from what core.S says.
   Units are metres; x runs east, z south, y up; the ground is flat (hills are scenery at the edges).
     Maple Street lot: x -72..72, z -48..38, with the main road along z = 48 (Town Sprint loop around the block).
     Ridge Circuit: an oval north of town (opened by the grandstand pad). Harbor Row: east past the gate at x = 128.
   world.sync(core) shows what's built (with a pop-up build animation), ghost previews of what's next, and the pads.
   world.collide(x, z, r) pushes a circle out of walls; world.isRoad(x, z) is the driving surface (grass is slower).
   THE LOOK: a bright toy town (candy houses, vivid grass, warm asphalt, bunting and balloons round the lot), neon
   pads with a beam and a bouncing price tag, and the effects the page fires: sparkle(), confetti-like puffs, gift
   boxes (L.GIFTS spots), a glowing trail to the next goal (trail()), coins piling up on the register. */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA, M = GH.models;
  var std = M.std, mesh = M.mesh, box = M.box, cyl = M.cyl;

  // ---------- the layout (shared with game.js and cars.js)
  var L = {
    SPAWN: { x: -16, z: -14 },
    BAYS: [0, 1, 2, 3, 4, 5].map(function (i) { return { x: -27 + i * 6.4, z: -31 }; }),
    REG: { x: 14, z: -24 }, REGPAD: { x: 14, z: -21 },   // the pad sits just off the cars' lane (z -18)
    HOMECAR: { x: 20.5, z: -13.2, yaw: Math.PI },   // clear of the exit lane (x 24) and the queue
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
    hypershow: [168, 18], tower: [212, -2], estate: [236, -36], marina: [196, 62],
    // helper pads (hiring a cashier, valet, detailer or foreman, and the break room)
    cashier: [9.5, -24.5], mech2: [-20, -14.5], valet: [0, -14], breakroom: [-46, -19], detailer: [38, -24], foreman: [-54, -14]
  };
  L.PADPOS = PADPOS;
  L.BREAK = { x: -47.6, z: -24.3 };   // the break-room bench (slacking helpers sit here once it is built)
  // where gift boxes drop (core.gift.spot indexes this): open ground on the lot, clear of buildings and car lanes
  L.GIFTS = [[-12, -13.5], [6, -13.5], [-34, 1], [-10, 28], [-22, 24], [52, 30], [-60, -12], [64, -20]].map(function (p) { return { x: p[0], z: p[1] }; });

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
      var tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8;
      if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); }
      return tx;
    }
    function noise(x, w, h, base, n, amt) {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * amt) + ')'; var s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s, s); }
    }
    // mown grass: two greens in wide stripes, a little speckle
    var grassTex = canvasTex(256, 256, function (x, w, h) { noise(x, w, h, '#4fc94a', 1400, 0.05); x.fillStyle = 'rgba(150,240,90,.22)'; x.fillRect(0, 0, w / 2, h); for (var i = 0; i < 30; i++) { x.fillStyle = 'rgba(30,140,60,.10)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 20, 0, 7); x.fill(); } }, [120, 120]);
    // the lot: warm peach paving in big tiles with terracotta joints
    var concTex = canvasTex(256, 256, function (x, w, h) { noise(x, w, h, '#f6c592', 1600, 0.05); x.fillStyle = '#fbd3a6'; x.fillRect(8, 8, w - 16, h - 16); x.strokeStyle = 'rgba(236,150,96,.55)'; x.lineWidth = 5; x.strokeRect(0, 0, w, h); }, [36, 22]);
    function roadTex(len, wide, dashed) {
      return canvasTex(128, 128, function (x, w, h) {
        noise(x, w, h, '#5a5270', 700, 0.06);
        x.fillStyle = '#ffffff'; x.fillRect(4, 0, 5, h); x.fillRect(w - 9, 0, 5, h);
        if (dashed) { x.fillStyle = '#ffd21f'; x.fillRect(w / 2 - 3, 8, 6, 48); x.fillRect(w / 2 - 3, 72, 6, 48); }
      }, [1, len / wide]);
    }

    // ---------- ground, sky, sea
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), M.toon({ map: grassTex }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
    LOTS.forEach(function (l) {
      var w = l[2] - l[0], d = l[3] - l[1], tx = concTex.clone(); tx.needsUpdate = true; tx.repeat.set(w / 8, d / 8);
      // polygon offset as well as the 2 cm lift: on GPUs with a coarse depth buffer the lot flickered to grass far off
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.toon({ map: tx, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.set((l[0] + l[2]) / 2, 0.02, (l[1] + l[3]) / 2); m.receiveShadow = true; root.add(m);
    });
    ROADS.forEach(function (r, i) {
      var w = r[2] - r[0], d = r[3] - r[1], along = w > d, len = Math.max(w, d), wide = Math.min(w, d);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(wide, len), M.toon({ map: roadTex(len, wide, i < 5), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      m.rotation.x = -Math.PI / 2; if (along) m.rotation.z = Math.PI / 2;
      m.position.set((r[0] + r[2]) / 2, 0.04 + i * 0.002, (r[1] + r[3]) / 2); m.receiveShadow = true; root.add(m);
    });
    // the Ridge oval
    (function () {
      var g = new THREE.RingGeometry(1 - 7 / 110, 1 + 7 / 110, 96, 1);
      var m = new THREE.Mesh(g, M.toon({ map: roadTex(10, 10, false) }));
      m.material.map.repeat.set(1, 1);
      m.rotation.x = -Math.PI / 2; m.scale.set(RX, RZ, 1); m.position.set(0, 0.05, RCZ); m.receiveShadow = true; root.add(m);
      // kerbs: red and white blocks round the inside edge
      var kerbA = std(0xff3d5e, 0.6), kerbB = std(0xffffff, 0.6);
      for (var i = 0; i < 120; i++) {
        var th = i / 120 * Math.PI * 2, kx = (RX - 7.5) * Math.sin(th), kz = RCZ + (RZ - 7.5) * Math.cos(th);
        var o = mesh(box(2.4, 0.18, 0.8), i % 2 ? kerbA : kerbB, kx, 0.09, kz, false); o.rotation.y = Math.atan2(RX * Math.cos(th), -RZ * Math.sin(th)) + Math.PI / 2; root.add(o);
      }
    })();
    // sea beyond Harbor Row, with a beach
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 300), new THREE.MeshStandardMaterial({ color: 0x18c8f0, emissive: 0x0a6a9a, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.95 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(330, 0.08, 230); root.add(sea); W.sea = sea;
    var sand = new THREE.Mesh(new THREE.PlaneGeometry(260, 22), std(0xffe0a0, 0.95)); sand.rotation.x = -Math.PI / 2; sand.position.set(220, 0.03, 71); sand.receiveShadow = true; root.add(sand);
    boxes.push({ x0: 140, z0: 80, x1: 700, z1: 600 });   // the water
    // edges of the world
    boxes.push({ x0: -700, z0: -700, x1: -280, z1: 700 }, { x0: 310, z0: -700, x1: 700, z1: 700 }, { x0: -700, z0: -700, x1: 700, z1: -310 }, { x0: -700, z0: 160, x1: 700, z1: 700 });

    // hills: big soft mounds round the edge of the map (scenery only)
    var hillM = std(0x5fd45a, 0.95), hill2 = std(0x3fbf6a, 0.95);
    [[-330, -200, 120, 40], [-200, -360, 140, 55], [60, -380, 170, 70], [300, -300, 150, 60], [-360, 60, 110, 35], [-250, 230, 140, 30], [0, 260, 180, 26], [-300, -40, 90, 28]].forEach(function (h, i) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillM : hill2);
      m.scale.set(h[2], h[3], h[2] * 0.8); m.position.set(h[0], -2, h[1]); m.receiveShadow = true; root.add(m);
    });
    // the cliff under the estate
    var cliff = mesh(new THREE.CylinderGeometry(26, 34, 10, 9), std(0xf0a86a, 0.95), 252, 5, -52); cliff.receiveShadow = true; root.add(cliff);
    boxes.push({ x0: 230, z0: -76, x1: 276, z1: -30, cliff: true });

    // ---------- town: houses, trees, lamps, fences
    var HOUSE_COLS = [0xff8fb0, 0x7fd8ff, 0xffd86b, 0x8fe87a, 0xc8a2ff, 0xffb070, 0x6fe8d0, 0xfff1d6], ROOF_COLS = [0xff3d5e, 0x3d6bff, 0xff8a1f, 0x9a4dff, 0x1fb88a];
    function house(x, z, rot, i) {
      var g = new THREE.Group(), w = 9 + (i % 3) * 2, d = 8, h = 4.2 + (i % 2) * 2.6;
      g.add(mesh(box(w, h, d), std(HOUSE_COLS[i % HOUSE_COLS.length], 0.85), 0, h / 2, 0));
      var roof = mesh(new THREE.CylinderGeometry(0.01, d * 0.72, w + 0.8, 4, 1), std(ROOF_COLS[i % ROOF_COLS.length], 0.8), 0, h + 1.5, 0);
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.55); g.add(roof);
      var win = std(0x8fe0ff, 0.2, 0, { emissive: 0x2a6a9a });
      for (var k = -1; k <= 1; k += 2) { g.add(mesh(box(1.4, 1.2, 0.08), win, k * w * 0.25, h * 0.55, d / 2 + 0.02, false)); }
      g.add(mesh(box(1.2, 2.1, 0.1), std(ROOF_COLS[(i + 2) % ROOF_COLS.length], 0.7), 0, 1.05, d / 2 + 0.03, false));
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
      var tm = new THREE.InstancedMesh(trunkG, std(0xa0623a, 0.9), spots.length);
      var round = spots.filter(function (s) { return !s[3]; }), pine = spots.filter(function (s) { return s[3]; });
      var pink = round.filter(function (s, i) { return i % 5 === 2; }); round = round.filter(function (s, i) { return i % 5 !== 2; });
      var cm = new THREE.InstancedMesh(crownG, std(0x3fcf5a, 0.85), round.length), pm = new THREE.InstancedMesh(pineG, std(0x22b070, 0.85), pine.length);
      var km = new THREE.InstancedMesh(crownG, std(0xff8fc8, 0.85), pink.length), ik = 0;
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      var ir = 0, ip = 0;
      spots.forEach(function (s, i) {
        q.setFromAxisAngle(up, s[0] * 13.1); sc.set(s[2], s[2], s[2]); ps.set(s[0], 0, s[1]); m4.compose(ps, q, sc);
        tm.setMatrixAt(i, m4); if (s[3]) pm.setMatrixAt(ip++, m4); else if (pink.indexOf(s) >= 0) km.setMatrixAt(ik++, m4); else cm.setMatrixAt(ir++, m4);
        circles.push({ x: s[0], z: s[1], r: 0.5 * s[2] });
      });
      [tm, cm, pm, km].forEach(function (m) { m.castShadow = true; m.receiveShadow = false; root.add(m); });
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
      var fm = std(0xffffff, 0.7), hm = std(0x2fc25a, 0.9);
      [[-72, -48, 72, -47.4]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 1.2, 0.3), fm, (f[0] + f[2]) / 2, 0.6, (f[1] + f[3]) / 2); root.add(o); boxes.push({ x0: f[0], z0: f[1], x1: f[2], z1: f[3] }); });
      [[-72, 38, 18, 39], [34, 38, 72, 39]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 0.9, 1.0), hm, (f[0] + f[2]) / 2, 0.45, (f[1] + f[3]) / 2); root.add(o); boxes.push({ x0: f[0], z0: f[1] - 0.2, x1: f[2], z1: f[3] + 0.2 }); });
    })();

    // the lot: a pale walkway round the edge, painted lanes, planters with trees and lamps
    (function () {
      var walk = std(0xffc99a, 0.9), lane = std(0xffffff, 0.7), yel = std(0xffd21f, 0.6), plant = std(0xff6a59, 0.85), soil = std(0x7a4a2a, 1);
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
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx }));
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
    var white = std(0xffffff, 0.6), cream = std(0xfff0cc, 0.8), red = std(0xff3d4e, 0.6), navy = std(0x2f5bff, 0.6), goldM = M.pbr(0xffc21f, 0.3, 0.8, { emissive: 0x7a5200 });
    var rust = std(0xf08a3e, 0.95), oldRoof = std(0xd2493a, 0.8), concrete = std(0xeee4d2, 0.9), steel = M.pbr(0xc8d2e0, 0.35, 0.7, { emissive: 0x1a2030 }), glassW = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x1a5a7a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false });
    var dark = M.dark;
    W.glassMat = glassW;

    /* STRUCT[id](g) builds a pad's building into group g (positioned at its anchor) and returns colliders in world
       coordinates. The anchor is A[id]; a pad without a building returns nothing. */
    var A = {
      tools: [-27, -36], lift: [-27, -31], wait: [-46, -6], parking: [0, 0], staff: [-46, -34], wash: [38, -35], resto: [-60, -32],
      show: [44, -6], custom: [58, -32], lot: [47, 19], lounge: [-52, 12], glass: [48, -3], gallery: [-54, 29], fountain: [4, 24],
      coast: [128, 48], track: [0, -124], parts: [-150, -10], hq: [-18, -72], hypershow: [195, 4], tower: [225, -15], estate: [252, -52], marina: [205, 92],
      breakroom: [-47, -25]
    };
    var STRUCT = {
      tools: function (g) { var tb = M.toolbox(); tb.position.set(-2, 0, 2); g.add(tb); var rack = mesh(box(3, 2.2, 0.15), std(0x2f6bff, 0.6), 1.2, 1.6, 0.4); g.add(rack); for (var i = 0; i < 5; i++) g.add(mesh(box(0.08, 0.6, 0.1), M.chrome, 0.2 + i * 0.5, 1.6, 0.55)); },
      lift: function (g) { [-1.7, 1.7].forEach(function (x) { g.add(mesh(box(0.35, 3.4, 0.35), std(0xf2c230, 0.5, 0.3), x, 1.7, 0)); g.add(mesh(box(0.25, 0.15, 3.2), steel, x * 0.82, 0.3, 0)); }); return []; },
      wait: function (g) {
        var b1 = M.bench(), b2 = M.bench(); b1.position.set(-1.5, 0, 0.5); b2.position.set(1.5, 0, 0.5); g.add(b1); g.add(b2);
        [-3.2, 3.2].forEach(function (x) { g.add(mesh(cyl(0.08, 0.08, 3, 6), steel, x, 1.5, -0.8)); g.add(mesh(cyl(0.08, 0.08, 3, 6), steel, x, 1.5, 1.8)); });
        var aw = mesh(box(7, 0.12, 3.2), std(0x1fc8ff, 0.6), 0, 3.05, 0.5); aw.rotation.x = 0.08; g.add(aw);
        var vm = mesh(box(1, 2, 0.8), std(0xe8455b, 0.4), 4.2, 1, -0.5); g.add(vm); g.add(mesh(box(0.7, 1.2, 0.05), std(0xbfe4f2, 0.1), 4.2, 1.2, -0.08, false));
        return [{ x0: -50.5, z0: -6.8, x1: -45.8, z1: -5.2 }];
      },
      parking: function (g) {
        var lm = std(0xffffff, 0.6);
        L.QUEUE.forEach(function (q) { [-1, 1].forEach(function (s) { var o = mesh(box(0.15, 0.02, 4.6), lm, q.x + s * 2.8, 0.035, q.z, false); g.add(o); }); g.add(mesh(box(1.6, 0.18, 0.3), concrete, q.x, 0.09, q.z - 2.4, false)); });
      },
      staff: function (g) {
        var cl = walls(g, A.staff[0], A.staff[1], 8, 8, 3.4, std(0x8fe87a, 0.8), null, { side: 's', w: 1.6 });
        roofPlane(g, 8.6, 8.6, 3.5, navy); var s = sign('STAFF', '#2f6bff', '#fff', 3, 0.7); s.position.set(0, 3.0, 4.05); g.add(s);
        return cl;
      },
      // the break room: a shaded bench, a coffee machine and a snack fridge. Slacking helpers come here instead of slacking on the job
      breakroom: function (g) {
        slab(g, 7, 4.6, 0.1, std(0xd08a4a, 0.7));
        var b = M.bench(); b.position.set(-0.6, 0, 0.6); g.add(b);
        g.add(mesh(cyl(0.07, 0.07, 3.2, 6), steel, 0.6, 1.6, 0.6)); var um = mesh(new THREE.ConeGeometry(2.4, 0.8, 8, 1, true), std(0xff5a1f, 0.7), 0.6, 3.3, 0.6); um.material.side = THREE.DoubleSide; g.add(um);
        var cm = mesh(box(0.9, 1.7, 0.7), std(0x2a2060, 0.4), -2.8, 0.85, -1.3); g.add(cm); g.add(mesh(box(0.5, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd21f }), -2.8, 1.3, -0.93, false));
        var fr = mesh(box(1, 1.9, 0.8), std(0x1fc8ff, 0.4), 2.9, 0.95, -1.3); g.add(fr); g.add(mesh(box(0.7, 1.2, 0.05), std(0xbfe4f2, 0.1), 2.9, 1.1, -0.88, false));
        var s = sign('BREAK ROOM', '#ff5a1f', '#fff', 3.2, 0.6); s.position.set(0, 2.4, -1.75); g.add(s);
        return [{ x0: -50.3, z0: -26.7, x1: -49.3, z1: -25.9 }, { x0: -44.6, z0: -26.7, x1: -43.6, z1: -25.9 }];
      },
      wash: function (g) {
        var cl = walls(g, A.wash[0], A.wash[1], 20, 8, 4.4, std(0x7fd8ff, 0.6), null, null);
        cl = cl.filter(function (c) { return c.z1 - c.z0 < 1; });   // only the long sides: cars drive through the ends
        g.children.slice().forEach(function (o) { if (o.geometry && o.geometry.parameters && o.geometry.parameters.depth > 1) g.remove(o); });
        roofPlane(g, 20.6, 8.6, 4.5, std(0x1f6bff, 0.5));
        W.brushes = [];
        [-4, 0, 4].forEach(function (x) { [-2.2, 2.2].forEach(function (z) { var b = mesh(cyl(0.55, 0.55, 3.4, 10), std(0xff5ad1, 0.9), x, 1.9, z); g.add(b); W.brushes.push(b); }); });
        var s = sign('SUDS & SHINE', '#ff5ad1', '#fff', 7, 1.2); s.position.set(0, 5.4, 4.35); g.add(s);
        var car = M.car('sprig', {}, { colour: '#e8455b', noBlob: true }); car.rotation.y = Math.PI / 2; g.add(car); W.washCar = car;
        return cl;
      },
      resto: function (g) {
        var cl = walls(g, A.resto[0], A.resto[1], 14, 12, 4.6, std(0xffb070, 0.85), 's');
        roofPlane(g, 14.6, 12.6, 4.7, std(0xd2493a, 0.8)); slab(g, 13.5, 11.5, 0.12, concrete);
        var s = sign('RESTORATION', '#d2493a', '#fff4e0', 6, 1); s.position.set(0, 4.0, 6.05); g.add(s);
        var tl = M.tires(3); tl.position.set(-5.5, 0, -4); g.add(tl); var cr = M.crate(); cr.position.set(5.4, 0, -4.4); g.add(cr);
        return cl;
      },
      show: function (g) {
        var cl = walls(g, A.show[0], A.show[1], 20, 12, 4.6, white, null, { side: 's', w: 5 });
        // the front wall is glass
        g.children.forEach(function (o) { if (Math.abs(o.position.z - 5.85) < 0.2) o.material = glassW; });
        slab(g, 19.6, 11.6, 0.12, std(0xf6f4ee, 0.25, 0.1)); roofPlane(g, 21, 13, 4.75, white);
        var s = sign('GEARHEAD MOTORS', '#ffffff', '#2f5bff', 9, 1.1); s.position.set(0, 5.6, 6.1); g.add(s);
        var desk = mesh(box(3, 1.1, 1), red, 0, 0.55, -3.5); g.add(desk);
        return cl;
      },
      custom: function (g) {
        var cl = walls(g, A.custom[0], A.custom[1], 14, 12, 5, std(0x7a4dff, 0.6), 's');
        roofPlane(g, 14.6, 12.6, 5.1, std(0x3a1f9a, 0.6)); slab(g, 13.5, 11.5, 0.12, std(0x2a2060, 0.4));
        var tt = mesh(cyl(3, 3, 0.25, 32), M.pbr(0xd8e2f0, 0.3, 0.8, { emissive: 0x202838 }), 0, 0.2, -1); g.add(tt); W.turntable = tt;
        var s = sign('STUDIO', '#3a1f9a', '#ff5ad1', 5, 1.1); s.position.set(0, 4.3, 6.05); g.add(s);
        var neon = mesh(box(12, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), 0, 4.9, 6.1, false); g.add(neon);
        return cl;
      },
      lot: function (g) {
        [-10, -3, 4, 11].forEach(function (x) { var r = mesh(box(6, 0.3, 5), std(0xf6f4ee, 0.5), x, 0.15, 0); r.receiveShadow = true; g.add(r); });
        [-13.5, -6.5, 0.5, 7.5, 14.5].forEach(function (x, i) { var f = M.flag([0xff3d5e, 0xffd21f, 0x1fc8ff, 0x2fd17a, 0x9a4dff][i]); f.position.set(x, 0, -3); g.add(f); W.flags = (W.flags || []).concat([f]); });
      },
      lounge: function (g) {
        var cl = walls(g, A.lounge[0], A.lounge[1], 12, 10, 3.8, std(0xffe08a, 0.7), null, { side: 'e', w: 2.4 });
        g.children.forEach(function (o) { if (Math.abs(o.position.x - 5.85) < 0.2) o.material = glassW; });
        roofPlane(g, 12.8, 10.8, 3.9, std(0x2f6bff, 0.6)); slab(g, 11.6, 9.6, 0.12, std(0xd08a4a, 0.6));
        [[-3, -2], [-3, 2], [1, -3]].forEach(function (p) { var s = mesh(box(2.6, 0.7, 1), std(0xff5ad1, 0.9), p[0], 0.45, p[1]); g.add(s); });
        g.add(mesh(box(1.2, 1.1, 3), std(0x2f6bff, 0.5), 4.2, 0.55, -2));
        var s = sign('LOUNGE', '#2f6bff', '#fff', 3.5, 0.8); s.position.set(6.05, 3.0, 0); s.rotation.y = Math.PI / 2; g.add(s);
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
        var cl = walls(g, A.gallery[0], A.gallery[1], 24, 14, 6, std(0x3a3fb8, 0.4), null, { side: 'e', w: 4 });
        g.children.forEach(function (o) { if (Math.abs(o.position.z - 6.85) < 0.2) o.material = glassW; });
        slab(g, 23.6, 13.6, 0.12, std(0x1f2460, 0.15)); roofPlane(g, 24.6, 14.6, 6.1, std(0x2a2f8a, 0.5));
        L.GAL.slice(0, 6).forEach(function (p) { var d = mesh(cyl(2.4, 2.6, 0.3, 24), std(0xf6f4ee, 0.3, 0.2), p.x - A.gallery[0], 0.15, p.z - A.gallery[1]); g.add(d); });
        var s = sign('COLLECTOR GALLERY', '#3a3fb8', '#ffd21f', 9, 1.1); s.position.set(0, 5.0, 7.1); g.add(s);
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
        var s = sign('HARBOR ROW', '#1fa8ff', '#fff', 10, 1.6); s.position.set(0, 7.2, -6.5); g.add(s);
        [-7, 7].forEach(function (z) { g.add(mesh(box(0.6, 8, 0.6), white, 0, 4, z - 0)); }); g.add(mesh(box(0.8, 0.8, 15), white, 0, 8, 0));
        s.position.set(0.45, 7.0, 0); s.rotation.y = Math.PI / 2; var s2 = s.clone(); s2.rotation.y = -Math.PI / 2; s2.position.x = -0.45; g.add(s2);
        var lot = new THREE.Mesh(new THREE.PlaneGeometry(85, 70), std(0xe9e3d4, 0.8)); lot.rotation.x = -Math.PI / 2; lot.position.set(74, 0.025, -43); lot.receiveShadow = true; g.add(lot);
        [[90, -60], [60, -10], [110, -5]].forEach(function (p) { var palm = M.tree(1.2, 2); palm.position.set(p[0], 0, p[1]); g.add(palm); });
      },
      track: function (g) {
        var stand = new THREE.Group(); g.add(stand);
        for (var i = 0; i < 6; i++) stand.add(mesh(box(36, 0.8, 1.6), std(i % 2 ? 0xff3d4e : 0xffffff, 0.7), 0, 0.4 + i * 0.8, -16 - i * 1.6));
        stand.add(mesh(box(38, 0.4, 11), std(0x2f5bff, 0.6), 0, 7, -20.5));
        var s = sign('RIDGE CIRCUIT', '#2f5bff', '#ffd21f', 14, 1.8); s.position.set(0, 8.4, -15); g.add(s);
        return [{ x0: -18, z0: -150, x1: 18, z1: -139 }];
      },
      parts: function (g) {
        var cl = walls(g, A.parts[0], A.parts[1], 34, 22, 9, std(0xffd86b, 0.6), null, null);
        roofPlane(g, 35, 23, 9.2, std(0x2f6bff, 0.5));
        g.add(mesh(cyl(1.2, 1.5, 18, 12), std(0xff8a1f, 0.6), 12, 9, -6)); g.add(mesh(cyl(1.25, 1.25, 1.2, 12), red, 12, 17.6, -6));
        var s = sign('GEARHEAD PARTS WORKS', '#2f6bff', '#fff', 16, 1.8); s.position.set(0, 7, 11.05); g.add(s);
        var dock = mesh(box(8, 1.2, 4), concrete, 20, 0.6, 4); g.add(dock);
        var truck = M.car('haulwell', { paint: 7 }, { noBlob: false }); truck.position.set(26, 0, 6); truck.rotation.y = Math.PI / 2; g.add(truck); W.truck = truck;
        return cl;
      },
      hq: function (g) {
        var m = new THREE.MeshStandardMaterial({ color: 0x8fc8e8, roughness: 0.1, metalness: 0.7 });
        var tw = mesh(box(16, 44, 16), m, 0, 22, 0); g.add(tw);
        for (var i = 1; i < 11; i++) g.add(mesh(box(16.2, 0.25, 16.2), white, 0, i * 4, 0, false));
        g.add(mesh(box(17, 2, 17), goldM, 0, 45, 0)); g.add(mesh(cyl(0.2, 0.2, 8, 6), steel, 0, 50, 0));
        var s = sign('GEARHEAD', '#2f5bff', '#ffd21f', 12, 2.2, '900'); s.position.set(0, 38, 8.15); g.add(s);
        return [{ x0: A.hq[0] - 8.2, z0: A.hq[1] - 8.2, x1: A.hq[0] + 8.2, z1: A.hq[1] + 8.2 }];
      },
      hypershow: function (g) {
        slab(g, 42, 22, 0.15, std(0x1f2460, 0.1));
        var arch = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 42, 32, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide }));
        arch.rotation.z = Math.PI / 2; arch.position.y = 0; arch.scale.set(1, 1, 0.75); g.add(arch);
        g.add(mesh(box(42, 0.4, 0.4), goldM, 0, 0.3, 11));
        var s = sign('HYPERCAR PAVILION', '#1f2460', '#ffd21f', 14, 1.6, '900'); s.position.set(0, 9.2, 0); s.rotation.x = -0.3; g.add(s);
        return [{ x0: 174, z0: -7.5, x1: 216, z1: -6.8 }];
      },
      tower: function (g) {
        var m = new THREE.MeshStandardMaterial({ color: 0xbfe4f2, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.4, depthWrite: false });
        g.add(mesh(cyl(7, 7, 38, 32, 1), m, 0, 19, 0, false));
        for (var i = 0; i < 7; i++) g.add(mesh(cyl(7.2, 7.2, 0.4, 32), white, 0, i * 5.5 + 2.6, 0));
        g.add(mesh(box(2.2, 40, 2.2), std(0x3a3fb8, 0.4), 0, 20, 0));
        g.add(mesh(cyl(7.6, 7.6, 1.2, 32), goldM, 0, 38.6, 0));
        return [{ x0: A.tower[0] - 6.5, z0: A.tower[1] - 6.5, x1: A.tower[0] + 6.5, z1: A.tower[1] + 6.5 }];
      },
      estate: function (g) {
        g.position.y = 10;
        g.add(mesh(box(20, 4, 12), white, 0, 2, 0)); g.add(mesh(box(14, 3.6, 10), std(0x2f6bff, 0.5), 3, 5.8, -1));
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
      var g = garage, wallM = big ? std(0xffffff, 0.7) : painted ? cream : rust, roofM = big ? navy : painted ? std(0xff3d4e, 0.7) : oldRoof, trim = big ? red : painted ? red : std(0x24b5a0, 0.9);
      var slots = big ? (annex ? 6 : 4) : 2, x0 = L.BAYS[0].x - 3.4, x1 = L.BAYS[slots - 1].x + 3.4, z0 = -39, z1 = -24.5, h = big ? 6.2 : 4.4;
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var wl = [[x0, z0, x1, z0 + 0.35], [x0, z0, x0 + 0.35, z1], [x1 - 0.35, z0, x1, z1]];
      wl.forEach(function (w) { var o = mesh(box(w[2] - w[0], h, w[3] - w[1]), wallM, (w[0] + w[2]) / 2, h / 2, (w[1] + w[3]) / 2); o.receiveShadow = true; g.add(o); dynBoxes.garage.push({ x0: w[0], z0: w[1], x1: w[2], z1: w[3] }); });
      // a front wall above the doors, posts between bays
      var fw = mesh(box(x1 - x0, h - 3.9, 0.35), wallM, cx, 3.9 + (h - 3.9) / 2, z1); g.add(fw);
      for (var i = 0; i <= slots; i++) { var px = L.BAYS[0].x - 3.2 + i * 6.4; g.add(mesh(box(0.5, 3.9, 0.5), trim, px, 1.95, z1)); dynBoxes.garage.push({ x0: px - 0.3, z0: z1 - 0.3, x1: px + 0.3, z1: z1 + 0.3 }); }
      var rf = mesh(box(x1 - x0 + 1, 0.4, z1 - z0 + 1.2), roofM, cx, h + 0.2, cz); g.add(rf);
      W.garageTop = { x0: x0, z0: z0, x1: x1, z1: z1, parts: [rf, fw] };
      if (!big && !painted) { rf.rotation.z = 0.02; for (var j = 0; j < 6; j++) g.add(mesh(box(0.9, 0.6, 0.05), std(j % 2 ? 0x1fb8a0 : 0xffd21f, 0.95), x0 + 1 + j * 2.1, 1 + (j % 3) * 0.9, z0 + 0.4, false)); }
      // floor and the bay doors: open for bays you have, shutters for the rest
      var fl = mesh(box(x1 - x0, 0.1, z1 - z0), concrete, cx, 0.05, cz, false); fl.receiveShadow = true; g.add(fl);
      for (i = 0; i < slots; i++) {
        var bx = L.BAYS[i].x;
        if (i >= n) { var sh = mesh(box(5.8, 3.8, 0.2), std(0xffc23d, 0.6), bx, 1.95, z1 - 0.1); g.add(sh); for (var s2 = 0; s2 < 8; s2++) g.add(mesh(box(5.8, 0.04, 0.05), std(0xff8a1f, 0.6), bx, 0.4 + s2 * 0.45, z1 + 0.01, false)); dynBoxes.garage.push({ x0: bx - 3, z0: z1 - 0.3, x1: bx + 3, z1: z1 + 0.1 }); }
        else { g.add(mesh(box(5.6, 0.02, 0.25), std(0xffd21f, 0.6), bx, 0.11, z1 - 0.6, false)); var lamp = mesh(box(3, 0.1, 0.4), M.lightMat, bx, h - 0.3, cz, false); g.add(lamp); }
      }
      // the sign
      if (painted || big) { var sg = sign(big ? 'GEARHEAD SERVICE CENTER' : 'GEARHEAD GARAGE', big ? '#2f5bff' : '#ff3d4e', '#fff', big ? 16 : 9, big ? 1.6 : 1.3); sg.position.set(cx, h - 0.9, z1 + 0.2); g.add(sg); W.garageTop.parts.push(sg); }
      else { var ol = sign('GARAGE', '#24b5a0', '#fff4e0', 5, 0.9); ol.position.set(cx - 1, 3.0, z1 + 0.2); ol.rotation.z = -0.12; g.add(ol); W.garageTop.parts.push(ol); }
      return true;
    }

    // ---------- the cash register kiosk (always there)
    (function () {
      var g = new THREE.Group(); g.position.set(L.REG.x, 0, L.REG.z); root.add(g);
      g.add(mesh(box(3, 1.1, 1.2), std(0x2f6bff, 0.5), 0, 0.55, 0)); g.add(mesh(box(0.8, 0.5, 0.6), std(0xffd21f, 0.4), 0, 1.35, 0));
      g.add(mesh(cyl(0.06, 0.06, 2.4, 6), steel, 1.2, 1.2, 0));
      var s = sign('$', '#ffc21f', '#fff', 0.9, 0.9, '900'); s.position.set(1.2, 2.6, 0.02); g.add(s); var s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.02; g.add(s2);
      boxes.push({ x0: L.REG.x - 1.6, z0: L.REG.z - 0.7, x1: L.REG.x + 1.6, z1: L.REG.z + 0.7 });
      var pad = mesh(cyl(1.4, 1.4, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.3 }), 0, 0.05, L.REGPAD.z - L.REG.z, false);
      g.add(pad); W.regPad = pad;
    })();
    // the Kettle's spot, a dealer's desk is in the showroom, the start arches
    (function () {
      var lm = std(0xffffff, 0.6);
      [-1, 1].forEach(function (s) { root.add(mesh(box(0.15, 0.02, 5.4), lm, L.HOMECAR.x + s * 1.6, 0.035, L.HOMECAR.z, false)); });
      var hs = sign('YOUR CAR', '#1fa8ff', '#fff', 2.2, 0.5); hs.rotation.x = -Math.PI / 2; hs.position.set(L.HOMECAR.x, 0.04, L.HOMECAR.z - 3.2); root.add(hs);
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
    arch('sprint', L.RACES.sprint.start, 13, 0xff3d5e, 'TOWN SPRINT');
    arch('ridge', L.RACES.ridge.start, 15, 0x2f5bff, 'RIDGE CIRCUIT');
    // the gate to Harbor Row: a barrier that lifts once the district is open
    (function () {
      var g = new THREE.Group(); g.position.set(L.GATE.x, 0, L.GATE.z); root.add(g);
      g.add(mesh(box(1, 1.4, 1), std(0x2f5bff, 0.5), 0, 0.7, -7.5));
      var arm = new THREE.Group(); arm.position.set(0, 1.2, -7.5); g.add(arm);
      var bar = mesh(box(0.25, 0.25, 15), std(0xff3d5e, 0.5), 0, 0, 7.5); arm.add(bar);
      for (var i = 0; i < 5; i++) arm.add(mesh(box(0.27, 0.27, 1.2), std(0xffffff, 0.5), 0, 0, 1.5 + i * 3, false));
      W.gateArm = arm;
      var fence = std(0xf3efe6, 0.7);
      [[-60, 40], [56, 158]].forEach(function (f) { root.add(mesh(box(0.4, 1.6, f[1] - f[0]), fence, L.GATE.x, 0.8, (f[0] + f[1]) / 2)); boxes.push({ x0: L.GATE.x - 0.3, z0: f[0], x1: L.GATE.x + 0.3, z1: f[1] }); });
      root.add(mesh(box(0.4, 1.6, 84), fence, L.GATE.x, 0.8, -102)); boxes.push({ x0: L.GATE.x - 0.3, z0: -144, x1: L.GATE.x + 0.3, z1: -60 });
      var s = sign('HARBOR ROW: OPENS WITH THE COAST PAD', '#2f5bff', '#ffd21f', 9, 0.8); s.position.set(-0.6, 2.4, -7.5); s.rotation.y = -Math.PI / 2; g.add(s); W.gateSign = s;
    })();
    dynBoxes.gate = [{ x0: L.GATE.x - 0.4, z0: 40, x1: L.GATE.x + 0.4, z1: 56 }];

    // ---------- pads: a neon disc, a ring that fills as you save up, a beam of light, a bouncing price tag and,
    // once you can afford it, a big arrow bobbing over it
    var padRing = new THREE.RingGeometry(1.15, 1.45, 40, 1, 0, Math.PI * 2);
    var beamTex = canvasTex(4, 64, function (x, w, h) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    var arrowG = (function () { var sh = new THREE.Shape(); sh.moveTo(-0.35, 0.7); sh.lineTo(0.35, 0.7); sh.lineTo(0.35, 0.1); sh.lineTo(0.75, 0.1); sh.lineTo(0, -0.7); sh.lineTo(-0.75, 0.1); sh.lineTo(-0.35, 0.1); sh.closePath(); var g = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 }); g.translate(0, 0, -0.125); return g; })();
    function makePad(p) {
      var pos = PADPOS[p.id] || [0, 30], g = new THREE.Group(); g.position.set(pos[0], 0, pos[1]); root.add(g);
      var base = new THREE.Mesh(cyl(1.5, 1.6, 0.16, 36), new THREE.MeshBasicMaterial({ color: 0x39ff88 }));
      base.position.y = 0.08; g.add(base);
      var inner = new THREE.Mesh(cyl(1.12, 1.12, 0.02, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
      inner.position.y = 0.17; g.add(inner);
      var fill = new THREE.Mesh(padRing, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
      fill.rotation.x = -Math.PI / 2; fill.position.y = 0.19; g.add(fill);
      var glow = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.4, 40), new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06; g.add(glow);
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.45, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x8fffc0, map: beamTex, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 4.6; g.add(beam);
      var arrow = new THREE.Mesh(arrowG, new THREE.MeshBasicMaterial({ color: 0x39ff88 })); arrow.position.y = 6.2; arrow.visible = false; g.add(arrow);
      var pad = { id: p.id, def: p, g: g, base: base, fill: fill, glow: glow, beam: beam, arrow: arrow, x: pos[0], z: pos[1], st: '', aff: -1, txt: '', bar: -1 };
      pad.label = M.label(512, 256, function (x, w, h) { drawPadLabel(x, w, h, pad); });
      pad.label.scale.set(4.6, 2.3, 1); pad.label.position.y = 3.6; g.add(pad.label);
      W.pads[p.id] = pad; return pad;
    }
    function drawPadLabel(x, w, h, pad) {
      var p = pad.def, locked = pad.st === 'locked', aff = pad.aff >= 1, T = window.BackRoomLang ? function (a, b) { return BackRoomLang.t(a, b); } : function (a, b) { return b ? a.replace('{n}', b.n) : a; };
      M.rr(x, 8, 8, w - 16, h - 24, 34);
      if (locked) x.fillStyle = '#5a4a8a';
      else if (aff) { var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5bff9a'); g.addColorStop(1, '#14c860'); x.fillStyle = g; }
      else x.fillStyle = '#ffffff';
      x.fill(); x.lineWidth = 8; x.strokeStyle = locked ? '#b89aff' : aff ? '#ffffff' : '#ff9f1c'; x.stroke();
      x.textAlign = 'center'; x.fillStyle = locked || aff ? '#ffffff' : '#2a2060';
      x.font = '800 48px Nunito, system-ui, sans-serif'; x.fillText(T(p.name), w / 2, 70, w - 50);
      x.font = '900 76px Nunito, system-ui, sans-serif'; x.fillStyle = locked ? '#ffd21f' : aff ? '#ffffff' : '#ff7a00';
      if (aff && !locked) { x.lineWidth = 8; x.strokeStyle = 'rgba(0,90,40,.35)'; x.strokeText(pad.txt, w / 2, 160, w - 50); }
      x.fillText(locked ? T('Reputation level {n}', { n: p.lvl }) : pad.txt, w / 2, 160, w - 50);
      if (!locked && !aff) {   // a savings bar: how much of the price you have
        M.rr(x, 60, 186, w - 120, 22, 11); x.fillStyle = '#ffe2c2'; x.fill();
        M.rr(x, 60, 186, Math.max(22, (w - 120) * Math.max(0, pad.bar)), 22, 11); var gb = x.createLinearGradient(60, 0, w - 60, 0); gb.addColorStop(0, '#ffb31f'); gb.addColorStop(1, '#ff5a1f'); x.fillStyle = gb; x.fill();
      }
      // a little tail pointing down at the pad
      x.beginPath(); x.moveTo(w / 2 - 22, h - 17); x.lineTo(w / 2 + 22, h - 17); x.lineTo(w / 2, h - 2); x.closePath(); x.fillStyle = locked ? '#5a4a8a' : aff ? '#14c860' : '#ffffff'; x.fill();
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
          if (s && !s.g.parent) { root.add(s.g); if (s.cl) dynBoxes[p.id] = s.cl; if (animate) { s.g.scale.set(0.001, 0.001, 0.001); W.anims.push({ g: s.g, t: 0, delay: typeof animate === 'number' ? animate : 0.35 }); W.lastBuilt = { id: p.id, g: s.g }; } changed = true; }
          if (W.ghosts[p.id]) { root.remove(W.ghosts[p.id]); delete W.ghosts[p.id]; }
        } else if ((st === 'open' || st === 'locked') && STRUCT[p.id] && !W.ghosts[p.id] && p.id !== 'parking' && p.id !== 'coast') {
          var s2 = buildStruct(p.id); var gh = ghostOf(s2.g); root.add(gh); W.ghosts[p.id] = gh;
        }
        // the pad itself
        if (st === 'open' || st === 'locked') {
          if (!pad) pad = makePad(p);
          pad.g.visible = true;
          var aff = Math.min(1, core.S.cash / core.padCost(p.id)), txt = GH.money(core.padCost(p.id)), bar = Math.round(aff * 20) / 20;
          if (pad.st !== st || (aff >= 1) !== (pad.aff >= 1) || txt !== pad.txt || bar !== pad.bar) { pad.st = st; pad.aff = aff; pad.txt = txt; pad.bar = bar; pad.label.userData.redraw(); }
          pad.aff = aff;
          var col = st === 'locked' ? 0x8a6aff : aff >= 1 ? 0x39ff88 : 0xffa31f;
          pad.base.material.color.setHex(col); pad.glow.material.color.setHex(col); pad.arrow.material.color.setHex(col);
          pad.fill.geometry = st === 'locked' ? padRing : ringPart(aff);
          pad.beam.material.color.setHex(st === 'locked' ? 0x8a6aff : aff >= 1 ? 0x6fffb0 : 0xffc870);
          pad.beam.visible = st === 'open'; pad.arrow.visible = st === 'open' && aff >= 1;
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

    // ---------- party dressing: bunting along the front of the lot, balloons by the driveway and the register
    (function () {
      var pos = [], col = [], C = [[1, 0.24, 0.37], [1, 0.82, 0.12], [0.12, 0.78, 1], [0.18, 0.86, 0.42], [0.6, 0.3, 1], [1, 0.48, 0.1]];
      var pole = std(0xffffff, 0.6), k = 0;
      function string(x0, z0, x1, z1, y) {
        var n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1));
        for (var i = 0; i < n; i++) {
          var a = i / n, b = (i + 0.8) / n, sag = function (t) { return y - Math.sin(t * Math.PI) * 0.9; };
          var ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a, bx = x0 + (x1 - x0) * b, bz = z0 + (z1 - z0) * b, m = (a + b) / 2;
          pos.push(ax, sag(a), az, bx, sag(b), bz, (ax + bx) / 2, sag(m) - 0.75, (az + bz) / 2);
          var c = C[k++ % C.length]; col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
        }
      }
      [[-72, 38.6, 18, 38.6], [34, 38.6, 72, 38.6], [-72, -48.6, 72, -48.6]].forEach(function (r) {
        for (var x = r[0]; x < r[2] - 1; x += 15) { var x2 = Math.min(r[2], x + 15); string(x, r[1], x2, r[3], 4.4); }
        for (x = r[0]; x <= r[2]; x += 15) { root.add(mesh(cyl(0.09, 0.09, 4.6, 6), pole, x, 2.3, r[1])); }
      });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      // balloons: bobbing on strings
      W.balloons = [];
      var bg = new THREE.SphereGeometry(0.55, 14, 10); bg.scale(1, 1.2, 1);
      var strM = new THREE.LineBasicMaterial({ color: 0xffffff });
      [[19, 40, 0], [20.5, 40.5, 1], [19.8, 41.2, 2], [33, 40, 3], [34.5, 40.6, 4], [33.6, 41.3, 5], [L.REG.x + 2, L.REG.z - 0.8, 1], [L.REG.x + 2.6, L.REG.z - 0.2, 3]].forEach(function (b, i) {
        var hgt = 3.4 + (i % 3) * 0.5, gb = new THREE.Group(); gb.position.set(b[0], 0, b[1]); root.add(gb);
        var cc = [0xff3d5e, 0xffd21f, 0x1fc8ff, 0x2fd17a, 0x9a4dff, 0xff7a1a][b[2]];
        var ball = new THREE.Mesh(bg, M.pbr(cc, 0.25, 0.1, { emissive: cc, emissiveIntensity: 0.3 })); ball.position.y = hgt; gb.add(ball);
        var lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, hgt - 0.6, 0)]); gb.add(new THREE.Line(lg, strM));
        W.balloons.push({ g: gb, ball: ball, h: hgt, ph: i * 1.7 });
      });
    })();

    // ---------- sparkles: little stars that burst out and fall (additive, pooled)
    var starTex = canvasTex(64, 64, function (x, w, h) {
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(32, 0); x.lineTo(36, 28); x.lineTo(64, 32); x.lineTo(36, 36); x.lineTo(32, 64); x.lineTo(28, 36); x.lineTo(0, 32); x.lineTo(28, 28); x.closePath(); x.fill();
    });
    var spark = [], SPARK = lo ? 50 : 110;
    for (var si = 0; si < SPARK; si++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.visible = false; root.add(sp); spark.push({ s: sp, t: 1, life: 1, vx: 0, vy: 0, vz: 0, g: 0, sz: 1 }); }
    var SPARK_COLS = [0xffd21f, 0xff5ad1, 0x5bff9a, 0x1fc8ff, 0xffffff, 0xff8a1f];
    W.sparkle = function (x, y, z, n, cols, power) {
      power = power || 1;
      for (var i = 0, k = 0; i < spark.length && k < n; i++) {
        var p = spark[i]; if (p.t < p.life) continue; k++;
        var a = Math.random() * Math.PI * 2, up = Math.random();
        p.t = 0; p.life = 0.55 + Math.random() * 0.6; p.s.visible = true; p.s.position.set(x, y, z);
        p.vx = Math.cos(a) * (1.5 + Math.random() * 3) * power; p.vz = Math.sin(a) * (1.5 + Math.random() * 3) * power; p.vy = (2 + up * 5) * power; p.g = 9;
        p.sz = 0.35 + Math.random() * 0.45; var cl = (cols || SPARK_COLS); p.s.material.color.setHex(cl[Math.floor(Math.random() * cl.length)]);
      }
    };
    // confetti: coloured flakes that flutter down (for new buildings and big moments)
    var flakeG = new THREE.PlaneGeometry(0.35, 0.22), flakes = [], FLAKES = lo ? 60 : 140;
    for (var fi = 0; fi < FLAKES; fi++) { var fm = new THREE.Mesh(flakeG, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); fm.visible = false; root.add(fm); flakes.push({ m: fm, t: 1, life: 1, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0 }); }
    W.confetti = function (x, y, z, n, spread) {
      for (var i = 0, k = 0; i < flakes.length && k < n; i++) {
        var f = flakes[i]; if (f.t < f.life) continue; k++;
        var a = Math.random() * Math.PI * 2, r = Math.random() * (spread || 4);
        f.t = 0; f.life = 2 + Math.random() * 1.5; f.m.visible = true; f.m.position.set(x + Math.cos(a) * r * 0.3, y, z + Math.sin(a) * r * 0.3);
        f.vx = Math.cos(a) * (2 + Math.random() * 5); f.vz = Math.sin(a) * (2 + Math.random() * 5); f.vy = 6 + Math.random() * 8; f.rx = (Math.random() - 0.5) * 12; f.rz = (Math.random() - 0.5) * 12;
        f.m.material.color.setHex(SPARK_COLS[Math.floor(Math.random() * SPARK_COLS.length)]);
      }
    };

    // ---------- gift boxes (core.gift says if one is on the lot and where)
    var giftG = new THREE.Group(); giftG.visible = false; root.add(giftG); W.giftG = giftG;
    (function () {
      var bx = new THREE.Group(); giftG.add(bx); giftG.userData.box = bx;
      var red = std(0xff3d5e, 0.6), rib = std(0xffd21f, 0.5);
      bx.add(mesh(box(1.1, 0.9, 1.1), red, 0, 0.45, 0)); bx.add(mesh(box(1.22, 0.22, 1.22), red, 0, 0.98, 0));
      bx.add(mesh(box(0.22, 0.95, 1.14), rib, 0, 0.47, 0)); bx.add(mesh(box(1.14, 0.95, 0.22), rib, 0, 0.47, 0)); bx.add(mesh(box(0.24, 0.24, 1.26), rib, 0, 0.98, 0)); bx.add(mesh(box(1.26, 0.24, 0.24), rib, 0, 0.98, 0));
      var bow = new THREE.TorusGeometry(0.22, 0.08, 8, 16); [-1, 1].forEach(function (k) { var o = mesh(bow, rib, k * 0.2, 1.24, 0); o.rotation.y = Math.PI / 2; o.rotation.x = k * 0.5; bx.add(o); });
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 10, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5ad1, map: beamTex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 5; giftG.add(beam);
      var ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.6, 32), new THREE.MeshBasicMaterial({ color: 0xff5ad1, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; giftG.add(ring); giftG.userData.ring = ring;
    })();
    W.showGift = function (spot) {
      if (spot == null) { giftG.visible = false; W.giftAt = null; return; }
      var p = L.GIFTS[spot % L.GIFTS.length]; giftG.position.set(p.x, 0, p.z); W.giftAt = p;
      if (!giftG.visible) { giftG.visible = true; giftG.userData.t = 0; W.sparkle(p.x, 1, p.z, 16); }
    };

    // ---------- the trail: glowing chevrons on the ground from the player to the next thing to do
    var chevG = (function () { var sh = new THREE.Shape(); sh.moveTo(-0.7, -0.35); sh.lineTo(0, 0.35); sh.lineTo(0.7, -0.35); sh.lineTo(0.7, 0.05); sh.lineTo(0, 0.75); sh.lineTo(-0.7, 0.05); sh.closePath(); var g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; })();
    var chevM = new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.9, depthWrite: false });
    var chevs = []; for (var ci = 0; ci < 9; ci++) { var cm = new THREE.Mesh(chevG, chevM.clone()); cm.visible = false; cm.renderOrder = 2; root.add(cm); chevs.push(cm); }
    W.trail = function (fx, fz, tx, tz, t) {
      var dx = tx - fx, dz = tz - fz, d = Math.hypot(dx, dz);
      if (!(d > 4)) { chevs.forEach(function (c) { c.visible = false; }); return; }
      var ux = dx / d, uz = dz / d, yaw = Math.atan2(ux, uz), off = (t * 3) % 2.2;
      chevs.forEach(function (c, i) {
        var at = 1.6 + i * 2.2 + off; if (at > d - 1.5) { c.visible = false; return; }
        c.visible = true; c.position.set(fx + ux * at, 0.09, fz + uz * at); c.rotation.y = yaw;
        c.material.opacity = Math.min(1, (at - 1.4) / 1.2) * Math.min(1, (d - 1.5 - at) / 2) * 0.95;
      });
    };

    // ---------- coins piling up on the register while it fills (and a price tag over it)
    var coinStacks = []; (function () {
      var cg = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14), cmM = M.pbr(0xffcc1a, 0.3, 0.6, { emissive: 0x8a5a00 });
      for (var i = 0; i < 14; i++) { var c = new THREE.Mesh(cg, cmM); var a = i * 2.4; c.position.set(L.REG.x - 0.9 + (i % 5) * 0.42, 1.13 + Math.floor(i / 5) * 0.05, L.REG.z - 0.2 + Math.sin(a) * 0.25); c.visible = false; root.add(c); coinStacks.push(c); }
    })();
    W.tillLabel = M.label(512, 160, function (x, w, h) {
      M.rr(x, 8, 8, w - 16, h - 16, 40); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffe14d'); g.addColorStop(1, '#ffb31f'); x.fillStyle = g; x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
      x.fillStyle = '#7a3a00'; x.textAlign = 'center'; x.font = '900 84px Nunito, system-ui, sans-serif'; x.fillText(W.tillText || '', w / 2, 112, w - 40);
    });
    W.tillLabel.scale.set(3, 0.94, 1); W.tillLabel.position.set(L.REG.x, 4.1, L.REG.z); W.tillLabel.visible = false; root.add(W.tillLabel);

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
      // new buildings spring up: they wait a moment (for the camera), then pop in with an elastic overshoot
      W.anims = W.anims.filter(function (a) {
        a.t += dt; var k = Math.max(0, Math.min(1, (a.t - (a.delay || 0)) / 1.1));
        var e = k <= 0 ? 0.001 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * Math.PI * 3.2);
        a.g.scale.set(Math.max(0.001, 0.4 + 0.6 * e), Math.max(0.001, e), Math.max(0.001, 0.4 + 0.6 * e));
        if (k > 0 && !a.burst) { a.burst = true; var b = new THREE.Box3().setFromObject(a.g), c = b.getCenter(new THREE.Vector3()), wdt = Math.min(14, Math.max(3, b.max.x - b.min.x)); W.puff(c.x, 0.5, c.z, 24, 0xffffff, wdt); W.confetti(c.x, 2, c.z, lo ? 50 : 110, wdt); W.sparkle(c.x, 2, c.z, 30, null, 1.6); }
        return k < 1;
      });
      spark.forEach(function (p) { if (p.t >= p.life) return; p.t += dt; var k = p.t / p.life; p.vy -= p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.setScalar(p.sz * (1 - k * 0.6)); p.s.material.opacity = 1 - k * k; if (k >= 1) p.s.visible = false; });
      flakes.forEach(function (f) { if (f.t >= f.life) return; f.t += dt; var k = f.t / f.life; f.vy = Math.max(-2.2, f.vy - 14 * dt); f.vx *= 1 - dt * 1.5; f.vz *= 1 - dt * 1.5; f.m.position.x += f.vx * dt + Math.sin(f.t * 6 + f.rx) * dt; f.m.position.y = Math.max(0.05, f.m.position.y + f.vy * dt); f.m.position.z += f.vz * dt; f.m.rotation.x += f.rx * dt; f.m.rotation.z += f.rz * dt; if (k >= 1) f.m.visible = false; });
      W.balloons.forEach(function (b) { b.g.position.y = Math.sin(t * 1.3 + b.ph) * 0.18; b.g.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.06; });
      if (giftG.visible) { var gt2 = giftG.userData.t = (giftG.userData.t || 0) + dt, pop = Math.min(1, gt2 / 0.35); giftG.userData.box.position.y = 0.25 + Math.abs(Math.sin(t * 3)) * 0.35; giftG.userData.box.rotation.y = t * 1.6; giftG.userData.box.scale.setScalar(pop * (1 + Math.sin(t * 6) * 0.04)); giftG.userData.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.12); }
      // the register: coins pile up, and a tag shows what is waiting
      var till = core.S.till, nCoins = till > 0 ? Math.min(coinStacks.length, 2 + Math.floor(Math.log(1 + till) * 1.6)) : 0;
      coinStacks.forEach(function (c, i) { c.visible = i < nCoins; });
      var tt = till > 0.5 ? GH.money(till) : '';
      if (tt !== W.tillText) { W.tillText = tt; W.tillLabel.visible = !!tt; if (tt) W.tillLabel.userData.redraw(); }
      if (W.tillLabel.visible) { W.tillLabel.position.y = 4.1 + Math.abs(Math.sin(t * 3.4)) * 0.3; var ps = 1 + Math.min(0.35, Math.log(1 + till) * 0.02); W.tillLabel.scale.set(3 * ps, 0.94 * ps, 1); }
      pool.forEach(function (p) { if (p.t >= p.life) return; p.t += dt; var k = p.t / p.life; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt; p.vy -= 3 * dt; p.m.scale.setScalar(0.6 + k * 1.4); p.m.material.opacity = 0.7 * (1 - k); if (k >= 1) p.m.visible = false; });
      for (var id in W.pads) {
        var pad = W.pads[id]; if (!pad.g.visible) continue;
        var hot = pad.aff >= 1 && pad.st === 'open';
        pad.label.position.y = 3.7 + Math.abs(Math.sin(t * (hot ? 4 : 2.2) + pad.x)) * (hot ? 0.45 : 0.18);
        pad.beam.material.opacity = (hot ? 0.55 : 0.3) + Math.sin(t * 3 + pad.z) * 0.1; pad.glow.material.opacity = 0.3 + Math.sin(t * 4 + pad.x) * 0.15;
        pad.glow.scale.setScalar(1 + (hot ? Math.sin(t * 5) * 0.12 : 0));
        if (pad.arrow.visible) { pad.arrow.position.y = 6.4 + Math.abs(Math.sin(t * 4)) * 0.6; pad.arrow.rotation.y = t * 2.4; }
      }
      if (W.brushes) W.brushes.forEach(function (b, i) { b.rotation.y += dt * 9 * (i % 2 ? 1 : -1); });
      if (W.washCar) { var k2 = ((core.S.washT || 0) % 8) / 8; W.washCar.position.x = -14 + k2 * 28; W.washCar.visible = core.has('wash'); }
      if (W.turntable) W.turntable.rotation.y += dt * 0.4;
      if (W.flags) W.flags.forEach(function (f, i) { f.userData.flag.rotation.y = Math.sin(t * 3 + i) * 0.25; });
      if (W.jet) { W.jet.scale.y = 1 + Math.sin(t * 5) * 0.08; }
      if (W.yacht) { W.yacht.position.y = Math.sin(t * 0.8) * 0.25; W.yacht.rotation.z = Math.sin(t * 0.6) * 0.03; }
      if (W.truck) { var tk = ((core.S.shipT || 0) / 40); W.truck.position.x = 26 + (tk < 0.15 ? (0.15 - tk) * 300 : 0); }
      if (W.gateArm) { var target = W.gateOpen ? -1.45 : 0; W.gateArm.rotation.x += (target - W.gateArm.rotation.x) * Math.min(1, dt * 3); }
      W.regPad.material.emissiveIntensity = core.S.till > 0 ? 0.7 + Math.sin(t * 6) * 0.4 : 0.15;
      W.sea.position.y = 0.08 + Math.sin(t * 0.7) * 0.04;
    };
    var tmpV = new THREE.Vector3();
    W.STRUCT = STRUCT;
    rebuildColliders();
    return W;
  };
  GH.WorldLayout = L;
})();
