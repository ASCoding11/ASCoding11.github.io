/* Idle Garage Tycoon world: the town, the garage lot and everything the pads build, drawn from what core.S says.
   Units are metres; x runs east, z south, y up; the ground is flat (hills are scenery at the edges).
     Maple Street lot: x -72..72, z -48..38, with the main road along z = 48 (Town Sprint loop around the block).
     Ridge Circuit: an oval north of town (opened by the grandstand pad). Harbor Row: east past the gate at x = 128.
   world.sync(core) shows what's built (with a pop-up build animation), ghost previews of what's next, and the pads.
   world.collide(x, z, r) pushes a circle out of walls; world.isRoad(x, z) is the driving surface (grass is slower).
     Every solid box has its height h (for the camera, W.camPlace; none = an edge of the map you can't see); low: a jump clears it.
   THE LOOK: a bright toy town (candy houses, vivid grass, warm asphalt, bunting and balloons round the lot), neon
   pads with a beam and a bouncing price tag, and the effects the page fires: sparkle(), confetti-like puffs, gift
   boxes (L.GIFTS spots), a glowing trail to the next goal (trail()), coins piling up on the register. */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA, M = GH.models;
  var std = M.std, mesh = M.mesh, box = M.box, cyl = M.cyl;

  // ---------- the layout (shared with game.js and cars.js)
  var L = {
    BODY: 0.45,   // how far round you your body reaches (walls stop you there; js/way.js and test.js use it too)
    SPAWN: { x: -29, z: -17.5 },   // a few steps from the first bay, the first pads either side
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
  L.GALLERY = { x: -54, z: 29, w: 24, d: 14 };   // the gallery's room: its middle and its size
  // the tower's cars sit on its floors, round the glass cylinder
  for (var t = 6; t < 12; t++) { var a = (t - 6) / 6 * Math.PI * 2; L.GAL[t] = { x: 225 + Math.cos(a) * 3.6, z: -15 + Math.sin(a) * 3.6, y: 3 + (t - 6) * 5.5, yaw: -a }; }

  // where each pad sits (the building it makes is drawn by STRUCT below)
  var PADPOS = {
    tools: [-31, -21], bay2: [-21, -21], mech1: [-14, -21], lift: [-34.5, -24], sign: [-8, -21], wait: [-40, -12], parking: [-2, 2],
    expand: [-8, -16], staff: [-40, -22], bay4: [-2, -20], wash: [24, -30], resto: [-52, -22],
    show: [30, -9], custom: [50, -22], lot: [31, 16], bay6: [6, -21], lounge: [-40, 12],
    glass: [28, 2], gallery: [-38, 28], fountain: [8, 18], coast: [118, 34],
    track: [8, -112], parts: [-104, -8], hq: [-10, -54],
    hypershow: [168, 18], tower: [212, -2], estate: [229, -34], marina: [196, 62],
    valley: [-168, 60], studio: [-198, 104], plant: [-164, 104], tunnel: [-198, 126], museum: [-164, 126], arena: [-198, 146], cup: [-201, 146], giga: [-167, 146],
    // helper pads (hiring a cashier, valet, detailer or foreman, and the break room)
    cashier: [9.5, -24.5], mech2: [-20, -14.5], valet: [0, -14], breakroom: [-46, -19], detailer: [38, -24], foreman: [-54, -14]
  };
  L.PADPOS = PADPOS;
  L.CLIFF = { x: 262, z: -52, r: 28, h: 10 };   // the rock the estate stands on, at the end of Harbor Row's road
  L.BACKGATE = [-26, -13];   // the way out through the fence behind the garage (x from, to): the headquarters and the track are that way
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
  var ROADS = [[-270, 42, 300, 54], [104, -96, 116, 54], [-116, -96, 116, -84], [-116, -96, -104, 54], [-6, -132, 6, -84], [20, 30, 32, 42], [150, -40, 162, 42], [150, -40, 237, -28], [-187, 54, -175, 156]];
  var LOTS = [[-72, -48, 72, 38], [160, -30, 245, 40], [-246, 90, -116, 156]];   // the garage lot, Harbor Row, Motor Valley

  GH.World = function (scene, quality) {
    var W = { L: L, scene: scene, pads: {}, structs: {}, ghosts: {}, anims: [], fx: [], time: 0, roofs: [] };
    var root = new THREE.Group(); scene.add(root);
    var scen = new THREE.Group(); root.add(scen);   // scenery that never changes: folded into a few meshes at the end (M.bake)
    var hi = quality === 'high', lo = quality === 'low';
    var boxes = [], circles = [], dynBoxes = {}, crowns = [], pots = [];   // crowns: the round tops of the trees (x, y, z, radius), which only the camera minds
    function potted(k, kind) { var t = M.tree(k, kind); t.userData.k = k; pots.push(t); return t; }   // a tree that belongs to a building or a planter: the camera minds it too, while it stands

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
    // the lot: warm peach paving stones, two metres long and laid like bricks, no two quite the same shade
    var concTex = canvasTex(1024, 1024, function (x, w, h) {
      noise(x, w, h, '#eeb98a', 1600, 0.04); var c = 256, r = 128, g = 5, n = 0;
      for (var j = 0; j < h / r; j++) for (var i = -1; i < w / c; i++) {
        var k = (n = (n * 37 + 11) % 97) / 97, X = i * c + (j % 2 ? c / 2 : 0); if (i < 0 && !(j % 2)) continue;
        if (j % 2 && i === w / c - 1) k = j * 23 % 97 / 97; if (i < 0) k = j * 23 % 97 / 97;   // (a stone cut by the edge goes on at the other side)
        x.fillStyle = 'rgb(' + Math.round(249 + k * 6) + ',' + Math.round(207 + k * 11) + ',' + Math.round(160 + k * 16) + ')'; M.rr(x, X + g, j * r + g, c - 2 * g, r - 2 * g, 12); x.fill();
        x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(X + g + 10, j * r + g + 3, c - 2 * g - 20, 4);
      }
    }, [36, 22]);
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
    /* Paint on the garage lot: one see-through sheet over the paving with the asphalt forecourt, the driveway, the parking court
       and every line, arrow and bay number on it. It is only as big as the painted part of the lot, and it is drawn as masks,
       not colours (see M.paint): red for white paint, green for yellow, both for dark stripes, blue for asphalt. */
    (function lotPaint() {
      var l = [-35.2, -24.8, 33.8, 38.6], LW = l[2] - l[0], LD = l[3] - l[1], CW = lo ? 1024 : 2048, CH = Math.round(CW * LD / LW), k = CW / LW;
      var WHITE = '#ff0000', YELLOW = '#00ff00', ADD = 'lighter', CUT = 'multiply';
      var tx = canvasTex(CW, CH, function (x) {
        function X(v) { return (v - l[0]) * k; } function Z(v) { return (v - l[1]) * k; }
        function put(how, col) { x.globalCompositeOperation = how; x.fillStyle = x.strokeStyle = col; }
        function area(x0, z0, x1, z1, r) { M.rr(x, X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k, (r || 1.2) * k); }
        function line(x0, z0, x1, z1, w, col, dash) { put(ADD, col); x.lineWidth = w * k; x.setLineDash(dash ? [dash * k, dash * k] : []); x.beginPath(); x.moveTo(X(x0), Z(z0)); x.lineTo(X(x1), Z(z1)); x.stroke(); x.setLineDash([]); }
        function arrow(ax, az, dir) { put(ADD, WHITE); x.save(); x.translate(X(ax), Z(az)); x.rotate(dir); x.beginPath(); x.moveTo(0, -1.5 * k); x.lineTo(1.0 * k, 0.1 * k); x.lineTo(0.35 * k, 0.1 * k); x.lineTo(0.35 * k, 1.5 * k); x.lineTo(-0.35 * k, 1.5 * k); x.lineTo(-0.35 * k, 0.1 * k); x.lineTo(-1.0 * k, 0.1 * k); x.closePath(); x.fill(); x.restore(); }
        function stain(ax, az, r) { var g = x.createRadialGradient(X(ax), Z(az), 0, X(ax), Z(az), r * k); g.addColorStop(0, 'rgb(255,255,188)'); g.addColorStop(0.55, 'rgb(255,255,206)'); g.addColorStop(1, '#ffffff'); put(CUT, g); x.fillRect(X(ax - r), Z(az - r), 2 * r * k, 2 * r * k); }
        x.fillStyle = '#000000'; x.fillRect(0, 0, CW, CH);
        // asphalt: the forecourt along the bay doors, the driveway to the road, the parking court, with a white edge round all three
        var A = [[-34.5, -24.3, 33, -13.4], [16, -14.5, 31.5, 44], [-30.4, -12.2, 17, 12.2]];
        A.forEach(function (a) { area(a[0] - 0.25, a[1] - 0.25, a[2] + 0.25, a[3] + 0.25, 1.6); put('source-over', '#ff00ff'); x.fill(); });
        A.forEach(function (a) { area(a[0], a[1], a[2], a[3], 1.4); put('source-over', '#0000ff'); x.fill(); });
        // oil where cars stand: a drop or two in most of the parking bays, more in front of the doors
        L.QUEUE.forEach(function (q, i) { if (i % 5 !== 3) stain(q.x + (i * 37 % 10 - 5) * 0.12, q.z + (i * 53 % 10 - 5) * 0.16, 0.55 + (i * 29 % 7) * 0.09); });
        L.BAYS.forEach(function (b, i) { stain(b.x + (i % 3 - 1) * 0.7, -17.2 - (i % 2) * 2.1, 0.7 + (i % 3) * 0.2); });
        // the lane past the bay doors and the driveway's two lanes
        line(-33, -18.6, 15, -18.6, 0.18, WHITE, 1.6);
        line(23.8, -12, 23.8, 37, 0.2, YELLOW, 1.8);
        line(16.4, 37.2, 31.1, 37.2, 0.45, WHITE);
        arrow(27.6, 26, 0); arrow(27.6, 6, 0); arrow(20, 14, Math.PI); arrow(20, 30, Math.PI); arrow(6, -16, -Math.PI / 2); arrow(-14, -16, -Math.PI / 2);
        // a hatched box and a number at each bay door
        x.textAlign = 'center'; x.textBaseline = 'middle';
        L.BAYS.forEach(function (b, n) {
          x.save(); area(b.x - 2.7, -24.2, b.x + 2.7, -21.2, 0.3); x.clip(); put(ADD, YELLOW); x.fillRect(X(b.x - 2.7), Z(-24.2), 5.4 * k, 3 * k);
          put(ADD, WHITE); x.lineWidth = 0.34 * k; for (var q = -6; q < 8; q++) { x.beginPath(); x.moveTo(X(b.x - 2.7 + q * 0.9), Z(-21.2)); x.lineTo(X(b.x - 2.7 + q * 0.9 + 3), Z(-24.2)); x.stroke(); }
          x.restore();
          put(ADD, WHITE); x.font = '900 ' + Math.round(1.7 * k) + 'px Nunito, system-ui, sans-serif'; x.fillText(String(n + 1), X(b.x), Z(-19.9));
        });
        // parking bays in two rows, nose to the kerb
        L.QUEUE.forEach(function (q, i) {
          var z0 = q.z - 2.5, z1 = q.z + 2.5, kz = q.z < 0 ? z0 : z1;
          line(q.x - 2.8, z0, q.x - 2.8, z1, 0.16, WHITE); if (i % 9 === 8) line(q.x + 2.8, z0, q.x + 2.8, z1, 0.16, WHITE);
          line(q.x - 2.8, kz, q.x + 2.8, kz, 0.16, WHITE);
        });
        line(-29, 0, 16, 0, 0.16, WHITE, 1.4);
      });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(LW, LD), M.paint(tx));
      m.rotation.x = -Math.PI / 2; m.position.set((l[0] + l[2]) / 2, 0.03, (l[1] + l[3]) / 2); m.receiveShadow = true; m.renderOrder = 1; root.add(m);
    })();
    ROADS.forEach(function (r, i) {
      if (i === 5) r = [15.75, 38.2, 31.75, 42.2];   // the driveway: drawn as wide as the lot's own asphalt, from the hedge to the main road (you may drive on all of it, see ROADS)
      var w = r[2] - r[0], d = r[3] - r[1], along = i !== 5 && w > d, len = along ? w : d, wide = along ? d : w;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(wide, len), M.road(wide, i < 5));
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
        var o = mesh(box(2.4, 0.18, 0.8), i % 2 ? kerbA : kerbB, kx, 0.09, kz, false); o.rotation.y = Math.atan2(RX * Math.cos(th), -RZ * Math.sin(th)) + Math.PI / 2; scen.add(o);
      }
    })();
    // sea beyond Harbor Row, with a beach
    var sea = new THREE.Mesh(new THREE.PlaneGeometry(560, 300), new THREE.MeshStandardMaterial({ color: 0x18c8f0, emissive: 0x0a6a9a, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.95 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(420, 0.08, 230); root.add(sea); W.sea = sea;
    var sand = new THREE.Mesh(new THREE.PlaneGeometry(260, 22), std(0xffe0a0, 0.95)); sand.rotation.x = -Math.PI / 2; sand.position.set(220, 0.03, 71); sand.receiveShadow = true; root.add(sand);
    boxes.push({ x0: 140, z0: 80, x1: 700, z1: 600 });   // the water
    // edges of the world
    boxes.push({ x0: -700, z0: -700, x1: -280, z1: 700 }, { x0: 310, z0: -700, x1: 700, z1: 700 }, { x0: -700, z0: -700, x1: 700, z1: -310 }, { x0: -700, z0: 160, x1: 700, z1: 700 });

    // hills: big soft mounds round the edge of the map. Scenery only, so every one starts past the edge you can reach: they used to
    // lie over the far side of the Ridge Circuit, and you drove through the inside of one (test.js checks it)
    var hillM = std(0x5fd45a, 0.95), hill2 = std(0x3fbf6a, 0.95);
    (W.hills = [[-412, -200, 120, 40], [-200, -434, 140, 55], [60, -458, 170, 70], [420, -410, 150, 60], [-402, 60, 110, 35], [-250, 300, 140, 30], [20, 316, 180, 26], [-382, -40, 90, 28]]).forEach(function (h, i) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? hillM : hill2);
      m.scale.set(h[2], h[3], h[2] * 0.8); m.position.set(h[0], -2, h[1]); m.receiveShadow = true; root.add(m);
    });
    // the cliff under the estate, where Harbor Row's road ends. What stops you is as round and as wide as the rock you see (a square
    // box did that, with the rock's foot sticking out past it, and the estate's pad was inside both)
    var CLIFF = L.CLIFF, cliff = mesh(new THREE.CylinderGeometry(24, CLIFF.r, CLIFF.h, 11), std(0xf0a86a, 0.95), CLIFF.x, CLIFF.h / 2, CLIFF.z); cliff.receiveShadow = true; root.add(cliff);
    root.add(mesh(new THREE.CylinderGeometry(24.1, 24.1, 0.5, 11), std(0x4fc94a, 0.95), CLIFF.x, CLIFF.h, CLIFF.z, false));   // grass on top
    [[-22, 22, 2.4], [-26, 14.5, 1.5], [9, 27.5, 2], [27, 10, 2.6]].forEach(function (q, i) { var o = mesh(new THREE.DodecahedronGeometry(q[2], 0), std(i % 2 ? 0xe39a5c : 0xf7bb80, 0.95), CLIFF.x + q[0], q[2] * 0.45, CLIFF.z + q[1]); o.rotation.set(i, i * 2, 0); scen.add(o); circles.push({ x: CLIFF.x + q[0], z: CLIFF.z + q[1], r: q[2] * 0.9 }); });
    circles.push({ x: CLIFF.x, z: CLIFF.z, r: CLIFF.r, h: CLIFF.h });

    // ---------- town: houses, trees, lamps, fences
    var HOUSE_COLS = [0xff8fb0, 0x7fd8ff, 0xffd86b, 0x8fe87a, 0xc8a2ff, 0xffb070, 0x6fe8d0, 0xfff1d6], ROOF_COLS = [0xff3d5e, 0x3d6bff, 0xff8a1f, 0x9a4dff, 0x1fb88a];
    /* A house: flat colour on a box looked like a box, so what a wall has in real life stands out from it or sits in it. A stone
       foot, white corner boards and eaves, windows set back in a frame with a sill, a door with a step and a small roof. The
       fine parts throw no shadow of their own (fine: M.bake keeps them apart), and on low quality the sides and back get plain ones. */
    var glassM = std(0x8fe0ff, 0.2, 0, { emissive: 0x2a6a9a }), stone = std(0xcfc6dc, 0.9), trimM = std(0xffffff, 0.8), step = std(0xe3dcea, 0.9);
    var doorsteps = [];   // for W.floors, which is made further down
    function house(x, z, rot, i) {
      var g = new THREE.Group(), w = 9 + (i % 3) * 2, d = 8, two = i % 2, h = 4.2 + two * 2.6, wall = std(HOUSE_COLS[i % HOUSE_COLS.length], 0.85), roofM = std(ROOF_COLS[i % ROOF_COLS.length], 0.8), doorM = std(ROOF_COLS[(i + 2) % ROOF_COLS.length], 0.7);
      function put(p, bw, bh, bd, m, bx, by, bz) { var o = mesh(box(bw, bh, bd), m, bx, by, bz, false); o.userData.fine = true; p.add(o); return o; }
      g.add(mesh(box(w, h, d), wall, 0, h / 2, 0));
      put(g, w + 0.24, 0.45, d + 0.24, stone, 0, 0.225, 0); put(g, w + 0.3, 0.26, d + 0.3, trimM, 0, h - 0.13, 0);
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { put(g, 0.3, h - 0.2, 0.3, trimM, sx * (w / 2 - 0.09), h / 2, sz * (d / 2 - 0.09)); }); });
      // a gable roof: a three-sided prism along the house, ridge up, flat faces (the old one was a pyramid on its side,
      // which read as a diamond stuck through the house from the road)
      var rr = (d / 2 + 0.5) / 0.866, rh = 2.3 + (i % 3) * 0.5, rsx = rh / (1.5 * rr);
      var rgeo = new THREE.CylinderGeometry(rr, rr, w + 0.9, 3, 1, false, Math.PI / 2).toNonIndexed(); rgeo.computeVertexNormals();
      var roof = mesh(rgeo, roofM, 0, h + 0.5 * rr * rsx - 0.02, 0);
      roof.rotation.z = Math.PI / 2; roof.scale.set(rsx, 1, 1); g.add(roof);
      // boards along the gable ends, a cap on the ridge, a chimney with a lid
      var sl = Math.hypot(d / 2 + 0.5, rh), sa = Math.atan2(rh, d / 2 + 0.5);
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { put(g, 0.16, 0.3, sl + 0.12, trimM, sx * (w / 2 + 0.47), h + rh / 2, sz * (d / 2 + 0.5) / 2).rotation.x = sz * sa; }); });
      put(g, w + 1.0, 0.2, 0.42, roofM, 0, h + rh - 0.02, 0);
      g.add(mesh(box(0.9, 1.6, 0.9), std(HOUSE_COLS[(i + 3) % HOUSE_COLS.length], 0.85), w * 0.28, h + rh * 0.55, -d * 0.18)); put(g, 1.12, 0.2, 1.12, stone, w * 0.28, h + rh * 0.55 + 0.85, -d * 0.18);
      // a window on the side of the house that ry faces, a along that wall and y up it; best: the front ones, with a cross, a sill and shutters
      function win(ry, off, a, y, best) {
        var p = new THREE.Group(), ww = 1.3, wh = 1.3; p.rotation.y = ry; p.position.set(Math.sin(ry) * off + Math.cos(ry) * a, y, Math.cos(ry) * off - Math.sin(ry) * a); g.add(p);
        if (!best) { put(p, ww + 0.36, wh + 0.36, 0.1, trimM, 0, 0, 0.05); put(p, ww, wh, 0.06, glassM, 0, 0, 0.09); return; }
        put(p, ww, wh, 0.04, glassM, 0, 0, 0.03);
        [-1, 1].forEach(function (q) { put(p, 0.2, wh + 0.4, 0.2, trimM, q * (ww / 2 + 0.1), 0, 0.1); put(p, 0.5, wh + 0.2, 0.1, doorM, q * (ww / 2 + 0.48), 0, 0.06); });
        put(p, ww, 0.2, 0.2, trimM, 0, wh / 2 + 0.1, 0.1); put(p, 0.1, wh, 0.08, trimM, 0, 0, 0.07); put(p, ww, 0.1, 0.08, trimM, 0, 0.08, 0.07); put(p, ww + 0.7, 0.18, 0.4, trimM, 0, -wh / 2 - 0.09, 0.2);
        if ((i + (a > 0 ? 1 : 0)) % 3 === 0 && y < 3) { put(p, ww + 0.3, 0.3, 0.36, std(0xa0623a, 0.9), 0, -wh / 2 - 0.02, 0.46); [-0.5, 0, 0.5].forEach(function (q, n) { put(p, 0.34, 0.3, 0.3, std([0xff5ad1, 0xffd21f, 0xff3d5e][n], 0.8), q, -wh / 2 + 0.26, 0.46); }); }
      }
      for (var f = 0; f <= two; f++) {
        var y = 2.15 + f * 2.75;
        for (var k = -1; k <= 1; k += 2) { win(0, d / 2, k * (w / 2 - 1.75), y, !lo); win(Math.PI, d / 2, k * w * 0.25, y); win(k * Math.PI / 2, w / 2, 0, y); }
        if (f) win(0, d / 2, 0, y, !lo);
      }
      var fz = d / 2;
      put(g, 1.66, 2.5, 0.14, trimM, 0, 1.25, fz + 0.07); put(g, 1.2, 2.2, 0.12, doorM, 0, 1.15, fz + 0.12); put(g, 0.7, 0.5, 0.06, glassM, 0, 1.75, fz + 0.18); put(g, 0.12, 0.12, 0.12, std(0xffd21f, 0.5), 0.42, 1.1, fz + 0.22);
      put(g, 2.2, 0.22, 1.2, step, 0, 0.11, fz + 0.6); g.add(mesh(box(2.3, 0.16, 1.2), roofM, 0, 2.72, fz + 0.6)); g.children[g.children.length - 1].rotation.x = 0.16;
      g.position.set(x, 0, z); g.rotation.y = rot; scen.add(g);
      var hw = (Math.abs(Math.sin(rot)) > 0.5 ? d : w) / 2 + 0.3, hd = (Math.abs(Math.sin(rot)) > 0.5 ? w : d) / 2 + 0.3;
      boxes.push({ x0: x - hw, z0: z - hd, x1: x + hw, z1: z + hd, h: h + rh });
      var turned = Math.abs(Math.sin(rot)) > 0.5; doorsteps.push({ g: { parent: scen, position: { x: x, z: z } }, x: Math.sin(rot) * (fz + 0.6), z: Math.cos(rot) * (fz + 0.6), w: turned ? 0.6 : 1.1, d: turned ? 1.1 : 0.6, y: 0.22 });
    }
    var hi2 = 0;
    for (var hx = -250; hx <= 120; hx += 19) { if (hx > -40 && hx < 60) continue; if (Math.abs(hx + 181) < 14) { hi2++; continue; } house(hx, 72 + (hi2 % 2) * 4, Math.PI, hi2++); }
    for (hx = -95; hx <= 95; hx += 22) { if (Math.abs(hx) < 12) continue; house(hx, -110, 0, hi2++); }
    for (var hz = -70; hz <= 30; hz += 20) { if (hz === -10) hi2++; else house(-135, hz, Math.PI / 2, hi2++); house(135 - 0, hz - 6, -Math.PI / 2, hi2++); }
    // trees (instanced: two meshes for hundreds of trees)
    var spots = [], BN = D.BARN.at;
    var RESERVE = [[-170, -30, -120, 10], [-30, -84, -4, -58], [128, -80, 280, 80], [-20, -152, 20, -124], [-196, 54, -160, 92]];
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
    spots = spots.filter(function (s) { return (Math.abs(s[0] - BN[0]) > 14 || Math.abs(s[1] - BN[1]) > 12) && !(s[0] > -31 && s[0] < -4 && s[1] > -62 && s[1] < -46); });   // the old barn's place and the way out behind the garage (taken out here, so no other tree moves)
    (function () {
      /* one shape for each kind of tree, its shades of green painted on: a round one is a big ball with smaller ones round it,
         dark underneath and light on top; a pine is three skirts. Blossom is the round one in pinks. */
      function crown(parts) { var g = new THREE.Group(); parts.forEach(function (p) { var geo = p[0] ? new THREE.ConeGeometry(p[4], p[0], 8) : new THREE.IcosahedronGeometry(p[4], 0), o = mesh(geo, std(p[5], 0.85), p[1], p[2], p[3]); o.rotation.y = p[2] * 5; g.add(o); }); M.bake(g); return g.children[0].geometry; }
      function round3(low, mid, top) { var p = [[0, 0, 3.3, 0, 1.55, mid], [0, 0.95, 2.75, 0.45, 0.95, low], [0, -0.85, 2.85, -0.55, 0.9, low], [0, 0.3, 4.35, -0.25, 0.95, top]]; return crown(lo ? p.slice(0, 2) : p); }
      var trunkG = new THREE.CylinderGeometry(0.2, 0.32, 2.4, 6); trunkG.translate(0, 1.2, 0);
      var crownG = round3(0x2eae52, 0x3fcf5a, 0x6fe066), pinkG = round3(0xf070b0, 0xff8fc8, 0xffb8dc), pineG = crown([[2.2, 0, 2.6, 0, 1.75, 0x189a62], [1.9, 0, 3.8, 0, 1.4, 0x22b070], [1.6, 0, 4.95, 0, 1.0, 0x3cc886]]), leafM = M.toon({ vertexColors: true });
      var tm = new THREE.InstancedMesh(trunkG, std(0xa0623a, 0.9), spots.length);
      var round = spots.filter(function (s) { return !s[3]; }), pine = spots.filter(function (s) { return s[3]; });
      var pink = round.filter(function (s, i) { return i % 5 === 2; }); round = round.filter(function (s, i) { return i % 5 !== 2; });
      // the ones you can walk up to (near the lots) wear the full clumped top of M.tree; the rest keep the plain one (80 triangles for 653; a pine 48 for 112)
      function closeBy(s) { return !lo && LOTS.some(function (l) { return s[0] > l[0] - NEAR && s[0] < l[2] + NEAR && s[1] > l[1] - NEAR && s[1] < l[3] + NEAR; }); }
      var NEAR = 24, tops = [];
      [[round, crownG, 0], [pine, pineG, 1], [pink, pinkG, 3]].forEach(function (k) {
        var near = k[0].filter(closeBy), far = k[0].filter(function (s) { return near.indexOf(s) < 0; });
        if (near.length) tops.push([near, new THREE.InstancedMesh(M.treeTop(k[2]), leafM, near.length)]);
        if (far.length) tops.push([far, new THREE.InstancedMesh(k[1], leafM, far.length)]);
      });
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      function stand(s) { q.setFromAxisAngle(up, s[0] * 13.1); sc.set(s[2], s[2], s[2]); ps.set(s[0], 0, s[1]); return m4.compose(ps, q, sc); }
      tops.forEach(function (t) { t[0].forEach(function (s, i) { t[1].setMatrixAt(i, stand(s)); }); });
      spots.forEach(function (s, i) {
        tm.setMatrixAt(i, stand(s));
        circles.push({ x: s[0], z: s[1], r: 0.5 * s[2] }); crowns.push([s[0], 3.6 * s[2], s[1], 1.9 * s[2] + 0.4]);
      });
      [tm].concat(tops.map(function (t) { return t[1]; })).forEach(function (m) { m.castShadow = true; m.receiveShadow = false; root.add(m); });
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
      pts = pts.filter(function (p) { return !isRoad(p[0], p[1]); });   // (one stood in the middle of the driveway, and cars hit it)
      pts.forEach(function (p) { var l = M.lamp(); l.position.set(p[0], 0, p[1]); l.rotation.y = p[2] + Math.PI / 2; scen.add(l); circles.push({ x: p[0], z: p[1], r: 0.25 }); });
    })();
    // a low fence round the back of the lot with a way through to the headquarters and the track (L.BACKGATE), and hedges at the
    // front with gaps for the driveway. Knee-high, so a jump takes you over (low)
    (function () {
      var fm = std(0xffffff, 0.7), hm = std(0x2fc25a, 0.9), G = L.BACKGATE;
      [[-72, -48, G[0], -47.4], [G[1], -48, 72, -47.4]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 0.85, 0.3), fm, (f[0] + f[2]) / 2, 0.425, (f[1] + f[3]) / 2); scen.add(o); boxes.push({ x0: f[0], z0: f[1], x1: f[2], z1: f[3], h: 0.85, low: true }); });
      G.forEach(function (x) { scen.add(mesh(box(0.7, 1.5, 0.7), std(0xff3d5e, 0.6), x, 0.75, -47.7)); scen.add(mesh(new THREE.SphereGeometry(0.42, 10, 8), std(0xffd21f, 0.6), x, 1.75, -47.7)); boxes.push({ x0: x - 0.35, z0: -48.05, x1: x + 0.35, z1: -47.35, h: 2 }); });
      var path = mesh(box(G[1] - G[0] - 0.8, 0.1, 8), std(0xffc99a, 0.9), (G[0] + G[1]) / 2, 0.03, -52, false); path.receiveShadow = true; scen.add(path);
      [[-72, 38, 15.6, 39], [31.9, 38, 72, 39]].forEach(function (f) { var o = mesh(box(f[2] - f[0], 0.75, 1.0), hm, (f[0] + f[2]) / 2, 0.375, (f[1] + f[3]) / 2); scen.add(o); boxes.push({ x0: f[0], z0: f[1] - 0.2, x1: f[2], z1: f[3] + 0.2, h: 0.75, low: true }); });
    })();

    // the lot: a pale walkway round the edge, painted lanes, planters with trees and lamps
    (function () {
      var walk = std(0xffc99a, 0.9), lane = std(0xffffff, 0.7), yel = std(0xffd21f, 0.6), plant = std(0xff6a59, 0.85), soil = std(0x7a4a2a, 1);
      [[-72, -48, 72, -44], [-72, 34, 15.7, 38], [31.8, 34, 72, 38], [-72, -48, -68, 38], [68, -48, 72, 38]].forEach(function (r) { var o = mesh(box(r[2] - r[0], 0.12, r[3] - r[1]), walk, (r[0] + r[2]) / 2, 0.06, (r[1] + r[3]) / 2, false); o.receiveShadow = true; scen.add(o); });
      void lane; void yel;   // lanes, bays and arrows are painted on the lot (lotPaint below)
      // planters
      [[-66, 18], [-30, 30], [10, 30], [64, 30], [-66, -6], [66, 8], [66, -40], [-66, -42]].forEach(function (p, i) {
        var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); scen.add(g);
        g.add(mesh(box(4, 0.6, 4), plant, 0, 0.3, 0)); g.add(mesh(box(3.6, 0.1, 3.6), soil, 0, 0.62, 0, false));
        var tr = potted(0.8, i % 2); tr.position.y = 0.6; g.add(tr);
        boxes.push({ x0: p[0] - 2, z0: p[1] - 2, x1: p[0] + 2, z1: p[1] + 2, h: 0.7 });
      });
      [[-50, 34.5], [-10, 34.5], [46, 34.5], [-69, 0], [69, -20]].forEach(function (p) { var l = M.lamp(); l.position.set(p[0], 0, p[1]); l.rotation.y = -Math.PI / 2; scen.add(l); circles.push({ x: p[0], z: p[1], r: 0.25 }); });
    })();

    // lawns, trees, flower beds, garage junk and the staked plots of what is still to come (js/lot.js)
    var lot = W.lot = GH.Lot(W, { scen: scen, root: root, boxes: boxes, circles: circles, canvasTex: canvasTex, grass: grassTex, potted: potted, lo: lo });

    // ---------- helpers for buildings
    function sign(text, bg, fg, w, h, font) {
      var tx = canvasTex(512, Math.round(512 * h / w), function (x, cw, ch) {
        x.fillStyle = bg; x.fillRect(0, 0, cw, ch);
        x.fillStyle = fg; x.font = (font || '800') + ' ' + Math.round(ch * 0.56) + 'px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(text, cw / 2, ch / 2 + 2, cw * 0.94);
      });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx }));
      return m;
    }
    // walls round a rectangle, with one side open (or a gap): returns the colliders. glass: the side you see through
    /* What makes a wall more than a coloured board: a stone foot, a band along the top, posts, and between the posts windows in
       frames (they go right through, so they are there from inside too). x, z the wall's middle in g, ww by dd its size, h its height;
       post the colour of posts, band and frames (a paler wall if left out); wins false for no windows. Trim throws no shadow (fine). */
    function dress(g, x, z, ww, dd, h, m, wins, post) {
      var along = ww > dd, len = Math.max(ww, dd), t = Math.min(ww, dd), n = Math.max(1, Math.round(len / 4.4)), step = (len - 0.4) / n, i;
      if (!post) { var c = m.color.clone(), pale = c.r + c.g + c.b > 2.7; post = std((pale ? c.multiply(new THREE.Color(0.86, 0.86, 0.95)) : c.lerp(new THREE.Color(1, 1, 1), 0.5)).getHex(), 0.8); }
      function put(l, bh, b, mt, at, y) { var o = mesh(along ? box(l, bh, b) : box(b, bh, l), mt, along ? x + at : x, y, along ? z : z + at, false); o.userData.fine = true; g.add(o); }
      if (len < 1.2) { put(len + 0.12, h, t + 0.12, post, 0, h / 2); return; }
      put(len + 0.2, 0.42, t + 0.24, stone, 0, 0.21); put(len + 0.16, 0.3, t + 0.2, post, 0, h - 0.15);
      for (i = 0; i <= n; i++) put(0.42, h, t + 0.14, post, -len / 2 + 0.2 + i * step, h / 2);
      if (!wins || step < 2.6) return;
      var wh = h > 7 ? 2.2 : h > 5.5 ? 1.5 : 1.1, y = h > 7 ? 3.6 : h * 0.56, wd = Math.min(2.6, step - 1.5);
      for (i = 0; i < n; i++) { var at = -len / 2 + 0.2 + (i + 0.5) * step; put(wd + 0.36, wh + 0.36, t + 0.12, post, at, y); put(wd, wh, t + 0.18, glassM, at, y); put(0.1, wh, t + 0.24, post, at, y); put(wd + 0.6, 0.16, t + 0.4, post, at, y - wh / 2 - 0.2); }
    }
    function walls(g, cx, cz, w, d, h, m, open, gap, glass) {
      var t = 0.3, out = [], hw = w / 2, hd = d / 2, side;
      function wall(x0, z0, x1, z1) {
        var ww = Math.max(t, x1 - x0), dd = Math.max(t, z1 - z0), gls = glass === side || m === glassW;
        var o = mesh(box(ww, h, dd), gls ? glassW : m, (x0 + x1) / 2 - cx, h / 2, (z0 + z1) / 2 - cz); o.receiveShadow = true; g.add(o); if (!gls) dress(g, (x0 + x1) / 2 - cx, (z0 + z1) / 2 - cz, ww, dd, h, m, true);
        out.push({ x0: x0, z0: z0, x1: x1, z1: z1, h: h, glass: gls });
      }
      var sides = { n: [cx - hw, cz - hd, cx + hw, cz - hd + t], s: [cx - hw, cz + hd - t, cx + hw, cz + hd], w: [cx - hw, cz - hd, cx - hw + t, cz + hd], e: [cx + hw - t, cz - hd, cx + hw, cz + hd] };
      for (var k in sides) {
        if (open && open.indexOf(k) >= 0) continue;   // (open: the sides without a wall, 's' or 'ew')
        var s = sides[k]; side = k;
        if (gap && gap.side === k) {   // a doorway in the middle
          if (k === 'n' || k === 's') { wall(s[0], s[1], cx + (gap.at || 0) - gap.w / 2, s[3]); wall(cx + (gap.at || 0) + gap.w / 2, s[1], s[2], s[3]); }
          else { wall(s[0], s[1], s[2], cz + (gap.at || 0) - gap.w / 2); wall(s[0], cz + (gap.at || 0) + gap.w / 2, s[2], s[3]); }
        } else wall(s[0], s[1], s[2], s[3]);
      }
      return out;
    }
    // a beam from the ceiling and a pool of light for each spot. One shape, spot after spot, so lighting the first n is a matter of drawing that much of it
    function lamps(spots) {
      var pos = [], col = [], N = 24, C = [1, 0.93, 0.68];
      function v(x, y, z, a) { pos.push(x, y, z); col.push(C[0], C[1], C[2], a); }
      spots.forEach(function (p) {
        for (var i = 0; i < N; i++) {
          var a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, ax = Math.cos(a), az = Math.sin(a), bx = Math.cos(b), bz = Math.sin(b), t = 0.35, r = 2.3;
          v(p[0] + ax * t, 5.85, p[1] + az * t, 0.42); v(p[0] + bx * r, 0.34, p[1] + bz * r, 0); v(p[0] + ax * r, 0.34, p[1] + az * r, 0);
          v(p[0] + ax * t, 5.85, p[1] + az * t, 0.42); v(p[0] + bx * t, 5.85, p[1] + bz * t, 0.42); v(p[0] + bx * r, 0.34, p[1] + bz * r, 0);
          v(p[0], 0.33, p[1], 0.75); v(p[0] + bx * r, 0.33, p[1] + bz * r, 0.1); v(p[0] + ax * r, 0.33, p[1] + az * r, 0.1);
        }
      });
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
      m.userData.keep = true; m.userData.each = N * 9; m.renderOrder = 2; return m;
    }
    W.galLight = function (n) { var m = W.galLamps; if (m && m.userData.n !== n) { m.userData.n = n; m.visible = n > 0; m.geometry.setDrawRange(0, n * m.userData.each); } };
    // a boat's hull: hw half its width, from -back to a point at +front, h tall, narrower at the waterline
    function hull(hw, back, front, h) {
      var out = [[-0.9, -back], [0.9, -back], [1, front * 0.35], [0.72, front * 0.7], [0, front], [-0.72, front * 0.7], [-1, front * 0.35]], n = out.length, pos = [];
      function p(i, top) { var q = out[i % n]; return [q[0] * hw * (top ? 1 : 0.72), top ? h : 0, q[1] * (top ? 1 : 0.9)]; }
      for (var i = 0; i < n; i++) { [p(i, 0), p(i, 1), p(i + 1, 1), p(i, 0), p(i + 1, 1), p(i + 1, 0)].forEach(function (v) { pos.push(v[0], v[1], v[2]); }); if (i > 1) [p(0, 1), p(i, 1), p(i - 1, 1)].forEach(function (v) { pos.push(v[0], v[1], v[2]); }); }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
    }
    // a floor whose top is y high. The ones you can walk on are listed: whoever stands there is that much higher (floorAt)
    W.floors = doorsteps;
    function slab(g, w, d, y, m, x, z) { var o = mesh(box(w, 0.25, d), m, x || 0, y - 0.125, z || 0); o.receiveShadow = y < 1; g.add(o); if (y < 1) floor(g, w, d, y, x, z); return o; }   // (an upper floor takes no shadow: its underside showed stripes)
    function floor(g, w, d, y, x, z) { W.floors.push({ g: g, x: x || 0, z: z || 0, w: w / 2, d: d / 2, y: y }); }
    W.floorAt = function (x, z) {
      for (var i = 0, y = 0; i < W.floors.length; i++) { var f = W.floors[i], p = f.g.position; if (f.g.parent && f.y > y && Math.abs(x - p.x - f.x) < f.w && Math.abs(z - p.z - f.z) < f.d) y = f.y; }
      return y;
    };
    // the height to draw o at (a person, a car): the floor under it, reached in a tenth of a second so a doorstep is a step and not a jump
    W.stand = function (o, x, z, dt) { var y = W.floorAt(x, z); return (o.floor = o.floor == null || dt == null ? y : o.floor + (y - o.floor) * Math.min(1, dt * 16)); };
    // a flat roof with a raised edge and, on the bigger ones, two vents: one shape, as it goes see-through when you are under it
    function roofPlane(g, w, d, y, m, x, z) {
      var o = mesh(box(w, 0.35, d), m, x || 0, y, z || 0), R = 0.3; g.add(o); W.roofs.push(o);
      [-1, 1].forEach(function (s) { o.add(mesh(box(w, 0.3, R), m, 0, 0.32, s * (d - R) / 2), mesh(box(R, 0.3, d - R * 2), m, s * (w - R) / 2, 0.32, 0)); });
      if (w > 11 && d > 9) [[0.24, -0.2], [0.24, 0.12]].forEach(function (p) { o.add(mesh(box(1.7, 0.8, 1.2), std(0xd8d2e6, 0.8), p[0] * w, 0.55, p[1] * d), mesh(box(1.3, 0.06, 0.8), dark, p[0] * w, 0.97, p[1] * d, false)); });
      M.bake(o); return o;
    }
    var white = std(0xffffff, 0.6), cream = std(0xfff0cc, 0.8), red = std(0xff3d4e, 0.6), navy = std(0x2f5bff, 0.6), goldM = M.pbr(0xffc21f, 0.3, 0.8, { emissive: 0x7a5200 });
    var rust = std(0xf08a3e, 0.95), oldRoof = std(0xd2493a, 0.8), concrete = std(0xeee4d2, 0.9), steel = M.pbr(0xc8d2e0, 0.35, 0.7, { emissive: 0x1a2030 }), glassW = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x1a5a7a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false });
    var dark = M.dark;
    W.glassMat = glassW;

    /* STRUCT[id](g) builds a pad's building into group g (positioned at its anchor) and returns colliders in world
       coordinates. The anchor is A[id]; a pad without a building returns nothing. */
    var A = {
      tools: [-27, -36], lift: [-27, -31], wait: [-46, -6], parking: [0, 0], staff: [-46, -34], wash: [38, -35], resto: [-60, -32],
      show: [44, -6], custom: [58, -32], lot: [47, 19], lounge: [-52, 12], glass: [48, -3], gallery: [-54, 29], fountain: [4, 24],
      coast: [128, 48], track: [0, -124], parts: [-150, -10], hq: [-18, -72], hypershow: [195, 4], tower: [225, -15], estate: [262, -52], marina: [205, 92],
      valley: [-181, 64], studio: [-218, 104], plant: [-144, 104], tunnel: [-218, 126], museum: [-144, 126], arena: [-218, 146], giga: [-143, 146],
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
        return [{ x0: -50.5, z0: -6.8, x1: -45.8, z1: -5.2, h: 1.1 }];
      },
      parking: function (g) {
        var lm = std(0xffffff, 0.6);
        void lm; L.QUEUE.forEach(function (q) { if (q.z > 0) g.add(mesh(box(1.6, 0.18, 0.3), concrete, q.x, 0.09, q.z + 2.1, false)); });   // (the front row drives out forwards, to the bays)
      },
      staff: function (g) {
        var cl = walls(g, A.staff[0], A.staff[1], 8, 8, 3.4, std(0x8fe87a, 0.8), null, { side: 's', w: 1.6 });
        roofPlane(g, 8.6, 8.6, 3.5, navy); var s = sign('STAFF', '#2f6bff', '#fff', 3, 0.7); s.position.set(0, 3.0, 4.05); g.add(s);
        return cl;
      },
      // the break room: a shaded bench, a coffee machine and a snack fridge. Slacking helpers come here instead of slacking on the job
      breakroom: function (g) {
        slab(g, 7, 4.6, 0.1, std(0xd08a4a, 0.7));
        var b = M.bench(); b.position.set(-0.6, 0.1, 0.6); g.add(b);
        g.add(mesh(cyl(0.07, 0.07, 3.2, 6), steel, 0.6, 1.6, 0.6)); var um = mesh(new THREE.ConeGeometry(2.4, 0.8, 8, 1, true), std(0xff5a1f, 0.7), 0.6, 3.3, 0.6); um.material.side = THREE.DoubleSide; g.add(um);
        var cm = mesh(box(0.9, 1.7, 0.7), std(0x2a2060, 0.4), -2.8, 0.85, -1.3); g.add(cm); g.add(mesh(box(0.5, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: 0xffd21f }), -2.8, 1.3, -0.93, false));
        var fr = mesh(box(1, 1.9, 0.8), std(0x1fc8ff, 0.4), 2.9, 0.95, -1.3); g.add(fr); g.add(mesh(box(0.7, 1.2, 0.05), std(0xbfe4f2, 0.1), 2.9, 1.1, -0.88, false));
        var s = sign('BREAK ROOM', '#ff5a1f', '#fff', 3.2, 0.6); s.position.set(0, 2.4, -1.75); g.add(s);
        return [{ x0: -50.3, z0: -26.7, x1: -49.3, z1: -25.9, h: 1.7 }, { x0: -44.6, z0: -26.7, x1: -43.6, z1: -25.9, h: 1.9 }];
      },
      wash: function (g) {
        var cl = walls(g, A.wash[0], A.wash[1], 20, 8, 4.4, std(0x7fd8ff, 0.6), 'ew');   // only the long sides: cars drive through the ends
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
        var cl = walls(g, A.show[0], A.show[1], 20, 12, 4.6, white, null, { side: 's', w: 5 }, 's');   // the front wall is glass
        slab(g, 19.6, 11.6, 0.12, std(0xf6f4ee, 0.25, 0.1)); roofPlane(g, 21, 13, 4.75, white);
        var s = sign('TYCOON MOTORS', '#ffffff', '#2f5bff', 9, 1.1); s.position.set(0, 5.6, 6.1); g.add(s);
        var desk = mesh(box(3, 1.1, 1), red, 0, 0.55, -3.5); g.add(desk);
        return cl.concat([{ x0: A.show[0] - 1.5, z0: A.show[1] - 4, x1: A.show[0] + 1.5, z1: A.show[1] - 3, h: 1.1 }]);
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
        var cl = walls(g, A.lounge[0], A.lounge[1], 12, 10, 3.8, std(0xffe08a, 0.7), null, { side: 'e', w: 2.4 }, 'e');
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
        var s = sign('TYCOON MOTORS', '#ffffff', '#b8901f', 14, 1.6, '900'); s.position.set(0, 7.6, 11.1); g.add(s);
        var desk = mesh(box(3.4, 1.1, 1), goldM, -4, 0.55, -6.5); g.add(desk);
        return cl.concat([{ x0: A.glass[0] - 5.7, z0: A.glass[1] - 7, x1: A.glass[0] - 2.3, z1: A.glass[1] - 6, h: 1.1 }]);
      },
      gallery: function (g) {
        var cl = walls(g, A.gallery[0], A.gallery[1], 24, 14, 6, std(0x3a3fb8, 0.4), null, { side: 'e', w: 4 }, 's');
        slab(g, 23.6, 13.6, 0.12, std(0x1f2460, 0.15)); roofPlane(g, 24.6, 14.6, 6.1, std(0x2a2f8a, 0.5));
        function trim(geo, m, x, y, z) { var o = mesh(geo, m, x, y, z, false); o.userData.fine = true; g.add(o); return o; }
        // a white stand with a gold edge for each car, on a dark foot
        var spots = L.GAL.slice(0, 6).map(function (p) { return [p.x - A.gallery[0], p.z - A.gallery[1]]; }), stand = std(0xf6f4ee, 0.3, 0.2), foot = std(0x14173f, 0.6);
        spots.forEach(function (p) {
          g.add(mesh(cyl(2.4, 2.4, 0.3, 28), stand, p[0], 0.15, p[1])); trim(cyl(2.52, 2.58, 0.2, 28), goldM, p[0], 0.13, p[1]); trim(cyl(2.8, 2.8, 0.03, 28), foot, p[0], 0.135, p[1]);
        });
        // the red carpet: in at the door and down the middle, between gold edges
        var carpet = std(0xe0263c, 0.9);
        trim(box(23.2, 0.04, 1.2), carpet, 0.2, 0.14, 0.25); [-0.4, 0.9].forEach(function (z) { trim(box(23.2, 0.05, 0.1), goldM, 0.2, 0.14, z); });
        trim(box(3, 0.1, 2.4), carpet, 13.6, 0.05, 0); [-1.25, 1.25].forEach(function (z) { trim(box(3, 0.11, 0.1), goldM, 13.6, 0.05, z); });
        // gold posts with a red rope each side of it, outside
        [-1.9, 1.9].forEach(function (z) {
          [12.6, 14.8].forEach(function (x) { trim(cyl(0.24, 0.28, 0.08, 12), goldM, x, 0.04, z); trim(cyl(0.06, 0.06, 1, 8), goldM, x, 0.54, z); trim(cyl(0.12, 0.12, 0.12, 10), goldM, x, 1.06, z); });
          [[13.05, -0.34], [13.7, 0], [14.35, 0.34]].forEach(function (q) { var r = trim(box(0.76, 0.09, 0.09), carpet, q[0], q[1] ? 0.82 : 0.71, z); r.rotation.z = q[1]; });
        });
        // the front: white posts, a gold band along the roof and one under the glass
        [-11.9, -4, 4, 11.9].forEach(function (x) { g.add(mesh(box(0.4, 6, 0.4), white, x, 3, 6.95)); });
        g.add(mesh(box(24.8, 0.35, 0.35), goldM, 0, 6.4, 7.3)); g.add(mesh(box(23.6, 0.3, 0.34), goldM, 0, 0.15, 7)); g.add(mesh(box(0.35, 0.35, 14.8), goldM, 12.3, 6.4, 0));
        // three paintings on the back wall, of cars of course
        [[-8, 0xff3d4e], [-1, 0x22c8f0], [6, 0xffc21f]].forEach(function (p) {
          trim(box(4.8, 2.7, 0.12), goldM, p[0], 3.5, -6.62); trim(box(4.4, 2.3, 0.14), cream, p[0], 3.5, -6.6);
          trim(box(3.2, 0.6, 0.14), std(p[1], 0.6), p[0], 3.25, -6.55); trim(box(1.7, 0.5, 0.14), std(p[1], 0.6), p[0] - 0.15, 3.78, -6.55); trim(box(1.35, 0.3, 0.15), navy, p[0] - 0.15, 3.76, -6.54);
          [-1, 1].forEach(function (k) { trim(cyl(0.36, 0.36, 0.16, 16), dark, p[0] + k, 2.95, -6.53).rotation.x = Math.PI / 2; });
        });
        var s = sign('COLLECTOR GALLERY', '#3a3fb8', '#ffd21f', 10.5, 1.3); s.position.set(0, 7.35, 7.2); g.add(s);   // (over the roof's edge: any lower and it fills the screen when the camera is outside looking in)
        W.galLamps = lamps(spots); g.add(W.galLamps); W.galLight(0);
        return cl;
      },
      fountain: function (g) {
        g.add(mesh(cyl(7, 7.4, 0.8, 32), std(0xe8e2d4, 0.6), 0, 0.4, 0));
        var water = mesh(cyl(6.4, 6.4, 0.1, 32), std(0x5fc3e8, 0.1, 0.2), 0, 0.8, 0, false); g.add(water);
        g.add(mesh(cyl(0.8, 1.2, 2.6, 12), std(0xe8e2d4, 0.6), 0, 1.6, 0));
        var jet = mesh(cyl(0.2, 0.6, 3, 10), new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6 }), 0, 4.2, 0, false); g.add(jet); W.jet = jet;
        for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; if (i !== 1) g.add(mesh(box(1.4, 0.5, 1.4), std(0xe0b8d8, 0.8), Math.cos(a) * 9.5, 0.25, Math.sin(a) * 9.5)); }   // (a planter stands where the second one would)
        return [{ x0: A.fountain[0] - 6.5, z0: A.fountain[1] - 6.5, x1: A.fountain[0] + 6.5, z1: A.fountain[1] + 6.5, h: 0.9 }];
      },
      coast: function (g) {
        var s = sign('HARBOR ROW', '#1fa8ff', '#fff', 10, 1.6); s.position.set(0, 7.2, -6.5); g.add(s);
        [-7, 7].forEach(function (z) { g.add(mesh(box(0.6, 8, 0.6), white, 0, 4, z - 0)); }); g.add(mesh(box(0.8, 0.8, 15), white, 0, 8, 0));
        s.position.set(0.45, 7.0, 0); s.rotation.y = Math.PI / 2; var s2 = s.clone(); s2.rotation.y = -Math.PI / 2; s2.position.x = -0.45; g.add(s2);
        var lot = new THREE.Mesh(new THREE.PlaneGeometry(85, 70), std(0xe9e3d4, 0.8)); lot.rotation.x = -Math.PI / 2; lot.position.set(74, 0.025, -43); lot.receiveShadow = true; g.add(lot);
        [[90, -60], [60, -10], [110, -5]].forEach(function (p) { var palm = potted(1.2, 2); palm.position.set(p[0], 0, p[1]); g.add(palm); });
      },
      track: function (g) {
        var stand = new THREE.Group(); g.add(stand);
        for (var i = 0; i < 6; i++) stand.add(mesh(box(36, 0.8, 1.6), std(i % 2 ? 0xff3d4e : 0xffffff, 0.7), 0, 0.4 + i * 0.8, -16 - i * 1.6));
        stand.add(mesh(box(38, 0.4, 11), std(0x2f5bff, 0.6), 0, 7, -20.5));
        var s = sign('RIDGE CIRCUIT', '#2f5bff', '#ffd21f', 14, 1.8); s.position.set(0, 8.4, -15); g.add(s);
        return [{ x0: -18, z0: -150, x1: 18, z1: -139, h: 7.2 }];
      },
      parts: function (g) {
        var cl = walls(g, A.parts[0], A.parts[1], 34, 22, 9, std(0xffd86b, 0.6), null, null);
        roofPlane(g, 35, 23, 9.2, std(0x2f6bff, 0.5));
        g.add(mesh(cyl(1.2, 1.5, 18, 12), std(0xff8a1f, 0.6), 12, 9, -6)); g.add(mesh(cyl(1.25, 1.25, 1.2, 12), red, 12, 17.6, -6));
        var s = sign('TYCOON PARTS WORKS', '#2f6bff', '#fff', 16, 1.8); s.position.set(0, 7, 11.05); g.add(s);
        var dock = mesh(box(8, 1.2, 4), concrete, 20, 0.6, 4); g.add(dock);
        var truck = M.car('haulwell', { paint: 7 }, { noBlob: false }); truck.position.set(26, 0, 6); truck.rotation.y = Math.PI / 2; g.add(truck); W.truck = truck;
        return cl;
      },
      hq: function (g) {
        // eleven floors of windows, some with the lights on
        var wm = M.toon({ map: canvasTex(256, 704, function (x, w, h) {
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
          for (var f = 0; f < 11; f++) for (var c = 0; c < 8; c++) {
            var lit = (f * 5 + c * 3 + ((f * c) % 4)) % 7 === 0, px = c * 32 + 3, py = f * 64 + 10, gr = x.createLinearGradient(0, py, 0, py + 46);
            gr.addColorStop(0, lit ? '#fff3b8' : '#7fd0ff'); gr.addColorStop(1, lit ? '#ffcf4a' : '#2f8fe8'); x.fillStyle = gr; x.fillRect(px, py, 26, 46);
            x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(px, py + 30); x.lineTo(px, py + 14); x.lineTo(px + 14, py); x.lineTo(px + 24, py); x.closePath(); x.fill();
          }
        }) });
        g.add(mesh(box(16, 44, 16), wm, 0, 22, 0)); [-8, 8].forEach(function (x) { [-8, 8].forEach(function (z) { g.add(mesh(box(0.7, 44, 0.7), navy, x, 22, z)); }); });
        g.add(mesh(box(17, 2, 17), goldM, 0, 45, 0)); g.add(mesh(box(9, 2.4, 9), navy, 0, 47, 0)); g.add(mesh(cyl(0.2, 0.2, 8, 6), steel, 0, 52, 0));
        [0, Math.PI].forEach(function (a) { var s = sign('TYCOON', '#2f5bff', '#ffd21f', 13, 3, '900'); s.position.set(0, 38, Math.cos(a) * 8.4); s.rotation.y = a; g.add(s); });
        // the lobby: glass all round, and on the side of the plaza doors under a canopy with the name over them
        var gl = M.pbr(0x9fe0ff, 0.12, 0.5, { emissive: 0x2a78a8 }), gd = M.pbr(0x3f9fe0, 0.1, 0.5, { emissive: 0x124a78 });
        g.add(mesh(box(19, 5.2, 19), white, 0, 2.6, 0)); g.add(mesh(box(19.6, 0.5, 19.6), goldM, 0, 5.4, 0)); g.add(mesh(box(19.3, 0.5, 19.3), navy, 0, 0.25, 0));
        g.add(mesh(box(19.2, 2.8, 15.5), gl, 0, 2.7, 0, false)); g.add(mesh(box(15.5, 2.8, 19.2), gl, 0, 2.7, 0, false));
        [-7.7, -5.1, -2.5, 2.5, 5.1, 7.7].forEach(function (k) { g.add(mesh(box(0.25, 3, 19.4), white, k, 2.7, 0, false)); g.add(mesh(box(19.4, 3, 0.25), white, 0, 2.7, k, false)); });
        g.add(mesh(box(4.4, 3.9, 0.3), goldM, 0, 1.95, 9.6)); [-0.95, 0.95].forEach(function (x) { g.add(mesh(box(1.75, 3.4, 0.3), gd, x, 1.75, 9.68, false)); g.add(mesh(box(0.1, 1.1, 0.12), goldM, x * 0.22, 1.6, 9.9, false)); });
        g.add(mesh(box(9, 0.4, 3.6), white, 0, 4.25, 11.2)); g.add(mesh(box(9.2, 0.2, 3.8), goldM, 0, 4.5, 11.2)); [-4, 4].forEach(function (x) { var rod = mesh(cyl(0.07, 0.07, 3.7, 6), goldM, x, 5.3, 11, false); rod.rotation.x = -1.05; g.add(rod); });
        var hs = sign('TYCOON HQ', '#2f5bff', '#ffffff', 7.6, 1.3, '900'); hs.position.set(0, 5.25, 13); g.add(hs); g.add(mesh(box(7.8, 1.5, 0.2), goldM, 0, 5.25, 12.88));
        g.add(mesh(box(8, 0.12, 4.4), concrete, 0, 0.06, 11.7, false)); g.add(mesh(box(2.6, 0.06, 7), red, 0, 0.13, 13, false)); floor(g, 8, 4.4, 0.12, 0, 11.7); floor(g, 2.6, 7, 0.16, 0, 13);
        [-6.6, 6.6].forEach(function (x) { g.add(mesh(box(2, 0.8, 2), navy, x, 0.4, 11.4)); var tr = potted(0.55, 0); tr.position.set(x, 0.75, 11.4); g.add(tr); });
        return [{ x0: A.hq[0] - 9.7, z0: A.hq[1] - 9.7, x1: A.hq[0] + 9.7, z1: A.hq[1] + 9.7, h: 46 }];
      },
      hypershow: function (g) {
        // a white shell that rises from the back and curves over the cars; the side facing the plaza is open
        slab(g, 42, 22, 0.145, std(0x1f2460, 0.1));
        var arch = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 42, 32, 1, true, 0.7, Math.PI - 0.7), M.toon({ color: 0xffffff, side: THREE.DoubleSide }));
        arch.rotation.z = Math.PI / 2; arch.scale.set(1, 1, 0.75); arch.receiveShadow = true; g.add(arch);
        g.add(mesh(box(42.4, 0.5, 0.5), goldM, 0, 7.1, 6.3)); g.add(mesh(box(42, 0.12, 0.4), goldM, 0, 0.16, 10.9));
        [-20.8, 20.8].forEach(function (x) { g.add(mesh(cyl(0.22, 0.22, 7.1, 10), goldM, x, 3.55, 6.3)); });
        g.add(mesh(box(38, 3.4, 0.2), std(0x3a3fb8, 0.5), 0, 2.4, -7.3)); g.add(mesh(box(38, 0.14, 0.14), M.lightMat, 0, 4.25, -7.2, false)); g.add(mesh(box(38, 0.12, 0.5), M.lightMat, 0, 9.6, 2.2, false));
        L.DISP.slice(10).forEach(function (p) { var x = p.x - A.hypershow[0]; g.add(mesh(cyl(3, 3.15, 0.14, 32), goldM, x, 0.17, 0, false)); g.add(mesh(cyl(2.85, 2.85, 0.16, 32), white, x, 0.18, 0, false)); });
        var s = sign('HYPERCAR PAVILION', '#1f2460', '#ffd21f', 17, 1.9, '900'); s.position.set(0, 8.3, 6.6); g.add(s);
        return [{ x0: 174, z0: -4.6, x1: 216, z1: -3, h: 8 }, { x0: 173.9, z0: 10, x1: 174.5, z1: 10.6, h: 7.1 }, { x0: 215.5, z0: 10, x1: 216.1, z1: 10.6, h: 7.1 }];
      },
      tower: function (g) {
        var m = new THREE.MeshStandardMaterial({ color: 0xbfe4f2, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.4, depthWrite: false });
        g.add(mesh(cyl(7, 7, 38, 32, 1), m, 0, 19, 0, false));
        for (var i = 0; i < 7; i++) g.add(mesh(cyl(7.2, 7.2, 0.4, 32), white, 0, i * 5.5 + 2.6, 0));
        g.add(mesh(box(2.2, 40, 2.2), std(0x3a3fb8, 0.4), 0, 20, 0));
        g.add(mesh(cyl(7.6, 7.6, 1.2, 32), goldM, 0, 38.6, 0));
        return [{ x0: A.tower[0] - 6.5, z0: A.tower[1] - 6.5, x1: A.tower[0] + 6.5, z1: A.tower[1] + 6.5, h: 39 }];
      },
      estate: function (g) {
        g.position.y = 10;
        g.add(mesh(box(20, 4, 12), white, 0, 2, 0)); g.add(mesh(box(14, 3.6, 10), std(0x2f6bff, 0.5), 3, 5.8, -1));
        g.add(mesh(box(20.4, 3.2, 0.1), glassW, 0, 2, 6.05, false)); g.add(mesh(box(12, 0.3, 6), std(0x5fc3e8, 0.1, 0.2), -4, 0.2, 10));
        var p = potted(1.1, 2); p.position.set(8, 0, 9); g.add(p);
        // the way up: a glass lift against the rock where the road ends (its pad is in front of the doors), and a bridge to the garden
        var lx = L.CLIFF.x - L.CLIFF.r + 3.4 - A.estate[0], lz = 18, lm = M.pbr(0x9fe0ff, 0.12, 0.5, { emissive: 0x2a78a8 });
        g.add(mesh(box(5.4, 14, 5.4), white, lx + 0.4, -3, lz)); g.add(mesh(box(5, 9.2, 4.2), lm, lx - 0.05, -0.8, lz, false)); g.add(mesh(box(6, 0.5, 6), goldM, lx + 0.4, 4.1, lz));
        g.add(mesh(box(0.3, 3.6, 3.6), goldM, lx - 2.35, -8.2, lz)); [-0.8, 0.8].forEach(function (z) { g.add(mesh(box(0.3, 3.2, 1.45), lm, lx - 2.45, -8.3, lz + z, false)); });
        g.add(mesh(box(10, 0.4, 3.4), white, lx + 7, 0.1, lz)); [-1.6, 1.6].forEach(function (z) { g.add(mesh(box(10, 0.9, 0.12), glassW, lx + 7, 0.75, lz + z, false)); });
        var s = sign('CLIFFSIDE ESTATE', '#2f6bff', '#fff', 5.2, 0.9, '900'); s.position.set(lx - 2.36, -5.6, lz); s.rotation.y = -Math.PI / 2; g.add(s);
        return [{ x0: A.estate[0] + lx - 2.4, z0: A.estate[1] + lz - 2.7, x1: A.estate[0] + lx + 3.1, z1: A.estate[1] + lz + 2.7, h: 14.3 }];
      },
      marina: function (g) {
        g.add(mesh(box(6, 0.5, 40), std(0xb07a45, 0.8), 0, 0.6, 0)); g.add(mesh(box(24, 0.5, 5), std(0xb07a45, 0.8), 0, 0.6, 14));
        var yacht = new THREE.Group(); g.add(yacht); yacht.position.set(10, 0, -2.5); W.yacht = yacht;
        yacht.add(mesh(hull(2.6, 9, 13, 2.3), white, 0, 0, 0)); yacht.add(mesh(hull(2.5, 8.9, 12.6, 0.5), navy, 0, 0.35, 0, false));   // the bow points out to sea
        yacht.add(mesh(box(4, 1.7, 10), white, 0, 3.15, -1.5)); yacht.add(mesh(box(4.1, 0.8, 9), M.pbr(0x2a5f9a, 0.1, 0.5, { emissive: 0x0c2240 }), 0, 3.3, -1.2, false));
        yacht.add(mesh(box(3.4, 1.3, 5), white, 0, 4.65, -2)); yacht.add(mesh(box(3.5, 0.6, 4.4), M.pbr(0x2a5f9a, 0.1, 0.5, { emissive: 0x0c2240 }), 0, 4.75, -1.8, false));
        yacht.add(mesh(box(3.8, 0.2, 6), goldM, 0, 5.4, -2.2)); yacht.add(mesh(cyl(0.07, 0.09, 2.2, 6), steel, 0, 6.5, -2.6, false)); yacht.add(mesh(box(1.5, 0.16, 0.3), white, 0, 7.1, -2.6, false));
        return [{ x0: 202, z0: 72, x1: 208, z1: 112, h: 0.9 }];
      }
    };
    W.A = A;

    /* Motor Valley (stage 7): six big works either side of an avenue, south of the main road. Each is a few large
       shapes (they are seen from far off), solid all the way through, with its name on the side facing the avenue.
       VOLH is how tall each one is, for the camera (W.camPlace). */
    var VOLH = { studio: 9, plant: 12, tunnel: 9, museum: 13, arena: 13, giga: 14 };
    function solid(id, w, d) { return [{ x0: A[id][0] - w / 2, z0: A[id][1] - d / 2, x1: A[id][0] + w / 2, z1: A[id][1] + d / 2, h: VOLH[id] }]; }
    function sideSign(g, text, bg, fg, w, h, east, hw, y) { var sg = sign(text, bg, fg, w, h, '900'); sg.position.set(east ? hw + 0.12 : -hw - 0.12, y, 0); sg.rotation.y = east ? Math.PI / 2 : -Math.PI / 2; g.add(sg); return sg; }
    STRUCT.valley = function (g) {   // an arch over the avenue where it leaves the main road
      [-8, 8].forEach(function (x) { g.add(mesh(box(1, 9, 1), white, x, 4.5, 0)); g.add(mesh(box(1.6, 0.6, 1.6), goldM, x, 9.2, 0, false)); });
      g.add(mesh(box(17.6, 1.6, 0.9), navy, 0, 8.6, 0));
      var sg = sign('MOTOR VALLEY', '#2f5bff', '#ffd21f', 13, 1.4, '900'); sg.position.set(0, 8.6, -0.5); sg.rotation.y = Math.PI; g.add(sg);
      var s2 = sign('MOTOR VALLEY', '#2f5bff', '#ffd21f', 13, 1.4, '900'); s2.position.set(0, 8.6, 0.5); g.add(s2);
      return [{ x0: A.valley[0] - 8.6, z0: A.valley[1] - 0.6, x1: A.valley[0] - 7.4, z1: A.valley[1] + 0.6, h: 9 }, { x0: A.valley[0] + 7.4, z0: A.valley[1] - 0.6, x1: A.valley[0] + 8.6, z1: A.valley[1] + 0.6, h: 9 }];
    };
    STRUCT.studio = function (g) {   // a white studio with a glass band and an orange fin
      g.add(mesh(box(22, 8, 14), white, 0, 4, 0)); g.add(mesh(box(22.2, 2.4, 14.2), glassW, 0, 4.4, 0, false));
      g.add(mesh(box(23, 0.5, 15), std(0xff7a1a, 0.6), 0, 8.25, 0)); g.add(mesh(box(1.2, 12, 6), std(0xff7a1a, 0.6), -8, 6, 0));
      sideSign(g, 'DESIGN STUDIO', '#ff7a1a', '#fff', 11, 1.4, true, 11, 6.9);
      return solid('studio', 22, 14);
    };
    STRUCT.plant = function (g) {   // a saw-tooth factory with two stacks
      g.add(mesh(box(30, 8, 18), std(0xf2c230, 0.7), 0, 4, 0));
      for (var i = 0; i < 5; i++) { var w = mesh(box(6, 2.6, 18), navy, -12 + i * 6, 9, 0); w.rotation.z = 0.32; g.add(w); }
      [[10, -5], [10, 4]].forEach(function (c) { g.add(mesh(cyl(1.1, 1.4, 16, 10), concrete, c[0], 8, c[1])); g.add(mesh(cyl(1.15, 1.15, 1, 10), red, c[0], 15.4, c[1], false)); });
      sideSign(g, 'ENGINE PLANT', '#2f5bff', '#fff', 12, 1.5, false, 15, 5.6);
      return solid('plant', 30, 18);
    };
    STRUCT.tunnel = function (g) {   // a long tube on legs, a fan ring at the far end, the control room by the avenue
      var tube = mesh(cyl(4, 4, 22, 20), std(0xd8e4f4, 0.4, 0.5), -4, 5, 0); tube.rotation.z = Math.PI / 2; g.add(tube);
      var bell = mesh(cyl(4, 5.6, 4, 20), std(0x1fc8ff, 0.5), -16.5, 5, 0); bell.rotation.z = Math.PI / 2; g.add(bell);
      var fan = new THREE.Group(); fan.position.set(-18.6, 5, 0); g.add(fan); W.fan = fan;
      for (var i = 0; i < 4; i++) { var bl = mesh(box(0.2, 1.1, 9.6), std(0xff3d5e, 0.5), 0, 0, 0, false); bl.rotation.x = i * Math.PI / 4; fan.add(bl); }
      [-12, -4, 4].forEach(function (x) { g.add(mesh(box(1.2, 1.2, 9), concrete, x, 0.6, 0)); });
      g.add(mesh(box(8, 7, 9), white, 10, 3.5, 0)); g.add(mesh(box(8.2, 1.6, 9.2), glassW, 10, 4.6, 0, false));
      sideSign(g, 'WIND TUNNEL', '#1fa8ff', '#fff', 8.4, 1.1, true, 14, 6.2);
      return [{ x0: A.tunnel[0] - 19, z0: A.tunnel[1] - 4.6, x1: A.tunnel[0] + 14, z1: A.tunnel[1] + 4.6, h: VOLH.tunnel }];
    };
    STRUCT.museum = function (g) {   // a drum with a gold dome and a ring of columns
      g.add(mesh(cyl(9, 9, 7, 28), cream, 0, 3.5, 0)); g.add(mesh(cyl(9.8, 9.8, 0.6, 28), white, 0, 7.2, 0));
      var dome = mesh(new THREE.SphereGeometry(8, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldM, 0, 7.4, 0); dome.scale.y = 0.7; g.add(dome);
      for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; g.add(mesh(cyl(0.45, 0.45, 7, 8), white, Math.sin(a) * 9.6, 3.5, Math.cos(a) * 9.6, false)); }
      sideSign(g, 'MOTOR MUSEUM', '#b8901f', '#fff', 10, 1.3, false, 9.9, 8.6);
      return solid('museum', 19, 19);
    };
    /* The Grand Arena, the last building and the goal of the game: a bowl of stands, open towards the avenue, so from its
       pad you look in through the gate at the seats, the crowd and the winner's steps. A roof ring on masts goes over the
       top, and the sign is part of the gate. The Grand Cups won (core.S.cups) stand on the steps, and the board says how many. */
    STRUCT.arena = function (g) {
      var GAP = 0.62, A0 = Math.PI / 2 + GAP, AL = Math.PI * 2 - GAP * 2, redM = M.toon({ color: 0xff3d5e, side: THREE.DoubleSide }), whiteM = M.toon({ color: 0xffffff, side: THREE.DoubleSide }), goldT = M.pbr(0xffc21f, 0.3, 0.8, { emissive: 0x9a6a00 });
      function wallRing(r, r2, h, m, y) { g.add(mesh(new THREE.CylinderGeometry(r2, r, h, 40, 1, true, A0, AL), m, 0, y, 0)); }
      function flatRing(r0, r1, m, y) { var o = mesh(new THREE.RingGeometry(r0, r1, 40, 1, GAP, AL), m, 0, y, 0); o.rotation.x = -Math.PI / 2; g.add(o); return o; }
      // the outside: a red wall with white pillars and dark archways, a gold rail on top
      wallRing(9.7, 10, 9.4, redM, 4.7); wallRing(10.12, 10.12, 0.7, whiteM, 9.4); wallRing(10.16, 10.16, 0.22, goldT, 9.85); wallRing(9.8, 9.8, 0.5, whiteM, 0.25);
      for (var i = 0; i <= 14; i++) {
        var a = A0 + AL * i / 14, sx = Math.sin(a), cz = Math.cos(a), pil = mesh(box(0.7, 9.4, 0.5), white, sx * 9.95, 4.7, cz * 9.95); pil.rotation.y = a; g.add(pil);
        if (i < 14) { var b = a + AL / 28, ar = mesh(box(2, 3, 0.3), navy, Math.sin(b) * 9.72, 1.9, Math.cos(b) * 9.72, false); ar.rotation.y = b; g.add(ar); var wn = mesh(box(2, 1.5, 0.3), goldT, Math.sin(b) * 9.9, 6.8, Math.cos(b) * 9.9, false); wn.rotation.y = b; g.add(wn); }
      }
      // the stands: five steps of seats in blocks of colour, people in most of them
      var seatC = [std(0x2f5bff, 0.6), std(0xffd21f, 0.6), std(0x2f5bff, 0.6), std(0xffffff, 0.6)], shirtC = [0xff5ad1, 0xff8a1f, 0x3ddc6a, 0x1fc8ff, 0xffffff, 0xff3d5e].map(function (c) { return std(c, 0.7); }), skinC = [0xffc99e, 0xc98a5e, 0x8d5a3b].map(function (c) { return std(c, 0.7); }), stepM = M.toon({ color: 0xcfd8ea, side: THREE.DoubleSide });
      for (var t = 0; t < 5; t++) {
        var r0 = 4.9 + t * 0.98, y = 1.3 + t * 1.55; wallRing(r0, r0, 1.55, stepM, y - 0.775); flatRing(r0, r0 + 1, stepM, y);
        var n = 16 + t * 3;
        for (var k = 0; k < n; k++) {
          var q = A0 + AL * (k + 0.5) / n, x = Math.sin(q) * (r0 + 0.5), z = Math.cos(q) * (r0 + 0.5);
          var st = mesh(box(0.72, 0.5, 0.4), seatC[Math.floor((k + 0.5) / n * 8) % 4], Math.sin(q) * (r0 + 0.68), y + 0.3, Math.cos(q) * (r0 + 0.68), false); st.rotation.y = q; g.add(st);
          if ((k * 7 + t * 5) % 4) { g.add(mesh(cyl(0.2, 0.24, 0.6, 6), shirtC[(k * 5 + t) % 6], x, y + 0.45, z, false)); g.add(mesh(sphLow, skinC[(k + t) % 3], x, y + 0.95, z, false)); }
        }
      }
      // the floor: a ring of track round the winner's steps, and a red carpet out through the gate
      g.add(mesh(cyl(4.9, 4.9, 0.2, 36), std(0x4a5168, 0.9), 0, 0.12, 0, false)); g.add(mesh(cyl(3, 3, 0.24, 30), std(0x3fcf5a, 0.9), 0, 0.12, 0, false));
      g.add(mesh(box(10.5, 0.06, 2.6), std(0xe0203f, 0.8), 7.2, 0.26, 0, false));
      g.add(mesh(box(2.2, 0.5, 4.8), white, -0.6, 0.5, 0)); g.add(mesh(box(1.5, 0.6, 3.4), goldT, -0.9, 1.05, 0)); g.add(mesh(box(1, 0.7, 1.5), white, -1.1, 1.7, 0));
      // the roof: a white ring over the back rows on masts, with the lights on its edge
      var roof = flatRing(6.9, 11.2, whiteM, 12.6); roof.scale.set(1, 1, 1); wallRing(11.2, 11.2, 0.5, redM, 12.6); wallRing(6.9, 6.9, 0.35, goldT, 12.5);
      for (i = 0; i <= 8; i++) { a = A0 + AL * i / 8; g.add(mesh(cyl(0.16, 0.2, 13.4, 6), steel, Math.sin(a) * 10.5, 6.7, Math.cos(a) * 10.5, false)); g.add(mesh(box(1.1, 0.5, 0.5), M.lightMat, Math.sin(a) * 7, 12.1, Math.cos(a) * 7, false)); }
      // the gate: two towers, a beam across them that carries the sign, a gold cup on top
      [-1, 1].forEach(function (s) {
        g.add(mesh(box(2.4, 13, 2.2), navy, 8.6, 6.5, s * 5.7)); g.add(mesh(box(2.7, 0.6, 2.5), goldT, 8.6, 13.2, s * 5.7)); g.add(mesh(box(2.5, 0.5, 2.3), goldT, 8.6, 0.25, s * 5.7));
        [3.4, 6.2].forEach(function (y) { g.add(mesh(box(0.2, 1.7, 1), M.lightMat, 9.75, y, s * 5.7, false)); });
        g.add(mesh(cyl(0.06, 0.06, 3.4, 5), steel, 8.6, 15.1, s * 5.7, false)); g.add(mesh(box(0.06, 0.9, 1.6), red, 8.6, 16.3, s * 5.7 + 0.8, false));
      });
      g.add(mesh(box(2, 3, 9.4), red, 8.6, 10.9, 0)); g.add(mesh(box(2.15, 0.3, 9.4), goldT, 8.6, 12.5, 0, false)); g.add(mesh(box(2.15, 0.3, 9.4), goldT, 8.6, 9.3, 0, false));
      var sg = sign('GRAND ARENA', '#ff3d5e', '#fff', 8.4, 1.8, '900'); sg.position.set(9.62, 10.9, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
      var top = trophy(2.3); top.position.set(8.6, 12.6, 0); g.add(top);
      // the board over the far seats, and room for the cups (setCups)
      W.cupBoard = sign('GRAND CUPS: 0', '#16204a', '#ffd21f', 6.4, 1.2, '900'); W.cupBoard.position.set(-8.6, 10.6, 0); W.cupBoard.rotation.y = Math.PI / 2; g.add(W.cupBoard); g.add(mesh(box(0.3, 1.5, 6.8), goldT, -8.8, 10.6, 0, false));
      W.cupG = new THREE.Group(); W.cupG.userData.own = true; g.add(W.cupG); W.cupN = -1;
      return solid('arena', 20, 20);
    };
    var sphLow = new THREE.SphereGeometry(0.2, 7, 5);
    // a gold cup with two handles, s high
    // (a gold one, or the n-th Grand Cup in its own colour, with gold handles and a gold band; the second twelve on a gold foot)
    function trophy(s, n) {
      var c = new THREE.Group(), gold = M.pbr(0xffc21f, 0.3, 0.8, { emissive: 0x9a6a00 }), k = n && D.CUPS[(n - 1) % D.CUPS.length].c, m = k ? M.pbr(k, 0.3, 0.55, { emissive: new THREE.Color(k).multiplyScalar(0.45).getHex() }) : gold;
      c.add(mesh(box(0.56, 0.16, 0.56), n > D.CUPS.length ? gold : dark, 0, 0.08, 0)); c.add(mesh(cyl(0.07, 0.17, 0.26, 10), m, 0, 0.28, 0)); c.add(mesh(cyl(0.32, 0.12, 0.5, 14), m, 0, 0.64, 0)); c.add(mesh(cyl(0.35, 0.35, 0.06, 14), gold, 0, 0.9, 0));
      [-1, 1].forEach(function (x) { var h = mesh(handleG, gold, 0, 0.68, x * 0.32); h.rotation.y = Math.PI / 2; c.add(h); });
      c.scale.setScalar(s); return c;
    }
    var handleG = new THREE.TorusGeometry(0.15, 0.035, 6, 12);
    // the Grand Cups won so far: the newest (up to seven) on the winner's steps, the count on the board
    W.setCups = function (n) {
      if (!W.cupG || W.cupN === n) return; W.cupN = n;
      while (W.cupG.children.length) { var o = W.cupG.children[0]; W.cupG.remove(o); if (o.isMesh) o.geometry.dispose(); }
      [[-1.1, 2.05, 0, 1.7], [-0.9, 1.35, 1.2, 1.35], [-0.9, 1.35, -1.2, 1.35], [-0.6, 0.75, 2, 1.1], [-0.6, 0.75, -2, 1.1], [0.2, 0.75, 1.1, 0.9], [0.2, 0.75, -1.1, 0.9]].slice(0, n).forEach(function (q, i) { var c = trophy(q[3], n - i); c.position.set(q[0], q[1], q[2]); W.cupG.add(c); });
      M.bake(W.cupG);
      var old = W.cupBoard, T = window.BackRoomLang ? BackRoomLang.t('GRAND CUPS: {n}', { n: n }) : 'GRAND CUPS: ' + n, nb = sign(T, '#16204a', '#ffd21f', 6.4, 1.2, '900');
      old.material.map.dispose(); old.material.dispose(); old.material = nb.material; nb.geometry.dispose();
    };
    STRUCT.giga = function (g) {   // the biggest shed on the map, striped, with three stacks
      g.add(mesh(box(42, 11, 16), white, 0, 5.5, 0)); g.add(mesh(box(42.2, 2, 16.2), red, 0, 8.6, 0, false)); g.add(mesh(box(42.2, 1, 16.2), navy, 0, 2.2, 0, false));
      g.add(mesh(box(43, 0.6, 17), steel, 0, 11.3, 0));
      [-12, 0, 12].forEach(function (x) { g.add(mesh(cyl(1.2, 1.5, 12, 10), concrete, x, 17, 3)); g.add(mesh(cyl(1.25, 1.25, 1, 10), red, x, 22.6, 3, false)); });
      sideSign(g, 'GIGAPLANT', '#ff3d4e', '#fff', 12, 1.8, false, 21, 5.6);
      return solid('giga', 42, 16);
    };

    // ---------- the garage: rebuilt when it changes (old -> painted -> expanded -> with the annex)
    var garage = new THREE.Group(); root.add(garage); var garageKey = '';
    /* THE SHOP'S COLOURS (looks.js): a set for the garage and the register, at every size of the garage. wall, roof, trim,
       sign and ink (its letters), and band: 'check' (a checkered strip along the roof), 'awning' (striped awnings over the
       bays), 'neon' (glowing tubes in trim and glow) or 'gold' (gold edges and a cup on the roof). Returns true if it changed. */
    var theme = null;
    W.setTheme = function (t) { if (t === theme) return false; theme = t; garageKey = ''; buildKiosk(); return true; };
    function dressGarage(g, x0, x1, z1, h, slots) {
      var parts = W.garageTop.parts, w = x1 - x0 + 1, cx = (x0 + x1) / 2;
      function add(o) { g.add(o); parts.push(o); return o; }
      if (theme.band === 'check') {
        var n = Math.round(w / 0.5) * 2, tx = canvasTex(n * 8, 16, function (x) { for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#15161f' : '#ffffff'; x.fillRect(i * 8, j * 8, 8, 8); } });
        tx.magFilter = THREE.NearestFilter; add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, 0.2), new THREE.MeshBasicMaterial({ map: tx }))).position.set(cx, h + 0.25, z1 + 0.62);
      } else if (theme.band === 'awning') {
        var ax = canvasTex(256, 32, function (x) { for (var i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff5fa8'; x.fillRect(i * 32, 0, 32, 32); } }), am = M.toon({ map: ax, side: THREE.DoubleSide });
        for (var i = 0; i < slots; i++) { var a = add(new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.12, 1.7), am)); a.position.set(L.BAYS[i].x, 4.05, z1 + 0.95); a.rotation.x = 0.42; a.castShadow = true; }
      } else if (theme.band === 'neon') {
        var c1 = new THREE.MeshBasicMaterial({ color: theme.trim }), c2 = new THREE.MeshBasicMaterial({ color: theme.glow });
        add(mesh(box(w + 0.1, 0.16, 0.16), c1, cx, h + 0.46, z1 + 0.62, false)); add(mesh(box(w + 0.1, 0.12, 0.12), c2, cx, h + 0.12, z1 + 0.68, false)); add(mesh(box(w - 1, 0.12, 0.1), c2, cx, 4, z1 + 0.24, false));
        for (i = 0; i <= slots; i++) { var tb = mesh(box(0.12, 3.6, 0.12), i % 2 ? c2 : c1, L.BAYS[0].x - 3.2 + i * 6.4, 1.95, z1 + 0.32, false); g.add(tb); }
      } else if (theme.band === 'gold') {
        add(mesh(box(w + 0.2, 0.5, 0.3), goldM, cx, h + 0.25, z1 + 0.6)); [-1, 1].forEach(function (s) { add(mesh(box(0.3, 0.5, 15.6), goldM, cx + s * (w / 2 + 0.05), h + 0.25, -31.75)); });
        var c = trophy(2.4); c.position.set(cx, h + 0.4, z1 - 3); c.traverse(function (o) { o.userData.keep = true; }); add(c);
      }
    }
    var shutterM = M.toon({ map: canvasTex(128, 128, function (x, w, h) {
      x.fillStyle = '#dfe6f2'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 9; i++) { x.fillStyle = '#b9c4d8'; x.fillRect(0, i * 14 + 11, w, 3); x.fillStyle = '#f4f7fc'; x.fillRect(0, i * 14, w, 2); }
      x.fillStyle = '#8a96ad'; x.fillRect(w / 2 - 12, h - 16, 24, 6);
    }) });
    function buildGarage(core) {
      var n = core.bays(), painted = core.has('sign'), big = core.has('expand'), annex = core.has('bay6');
      var key = n + '|' + painted + big + annex + (theme ? theme.wall + theme.band : ''); if (key === garageKey) return false;
      garageKey = key;
      while (garage.children.length) garage.remove(garage.children[0]);
      dynBoxes.garage = [];
      var g = garage, wallM = big ? std(0xffffff, 0.7) : painted ? cream : rust, roofM = big ? navy : painted ? std(0xff3d4e, 0.7) : oldRoof, trim = big ? red : painted ? red : std(0x24b5a0, 0.9);
      if (theme) { wallM = std(theme.wall, 0.7); roofM = std(theme.roof, 0.7); trim = theme.band === 'gold' ? goldM : std(theme.trim, 0.6); }
      var slots = big ? (annex ? 6 : 4) : 2, x0 = L.BAYS[0].x - 3.4, x1 = L.BAYS[slots - 1].x + 3.4, z0 = -39, z1 = -24.5, h = big ? 6.2 : 4.4;
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var wl = [[x0, z0, x1, z0 + 0.35], [x0, z0, x0 + 0.35, z1], [x1 - 0.35, z0, x1, z1]];
      wl.forEach(function (w) { var o = mesh(box(w[2] - w[0], h, w[3] - w[1]), wallM, (w[0] + w[2]) / 2, h / 2, (w[1] + w[3]) / 2); o.receiveShadow = true; g.add(o); dress(g, (w[0] + w[2]) / 2, (w[1] + w[3]) / 2, w[2] - w[0], w[3] - w[1], h, wallM, painted || big || w[2] - w[0] < 1, painted || big ? null : std(0xb5652c, 0.9)); dynBoxes.garage.push({ x0: w[0], z0: w[1], x1: w[2], z1: w[3], h: h }); });
      // a front wall above the doors, posts between bays
      var fw = mesh(box(x1 - x0, h - 3.9, 0.35), wallM, cx, 3.9 + (h - 3.9) / 2, z1); g.add(fw);
      for (var i = 0; i <= slots; i++) { var px = L.BAYS[0].x - 3.2 + i * 6.4; g.add(mesh(box(0.5, 3.9, 0.5), trim, px, 1.95, z1)); dynBoxes.garage.push({ x0: px - 0.3, z0: z1 - 0.3, x1: px + 0.3, z1: z1 + 0.3, h: 3.9 }); }
      var rf = mesh(box(x1 - x0 + 1, 0.4, z1 - z0 + 1.2), roofM, cx, h + 0.2, cz); g.add(rf);
      W.garageTop = { x0: x0, z0: z0, x1: x1, z1: z1, h: h + 0.4, parts: [rf, fw] };
      if (!big && !painted) { rf.rotation.z = 0.02; for (var j = 0; j < 6; j++) g.add(mesh(box(0.9, 0.6, 0.05), std(j % 2 ? 0x1fb8a0 : 0xffd21f, 0.95), x0 + 1 + j * 2.1, 1 + (j % 3) * 0.9, z0 + 0.4, false)); }
      // floor and the bay doors: open for bays you have, shutters for the rest
      var fl = mesh(box(x1 - x0, 0.1, z1 - z0), concrete, cx, 0.05, cz, false); fl.receiveShadow = true; g.add(fl);
      W.floors = W.floors.filter(function (f) { return f.g !== g; }); floor(g, x1 - x0, z1 - z0, 0.1, cx, cz); g.add(M.skirt([[x0, z0, x1, z1]]));
      for (i = 0; i < slots; i++) {
        var bx = L.BAYS[i].x;
        if (i >= n) { var sh = mesh(box(5.8, 3.8, 0.2), shutterM, bx, 1.95, z1 - 0.1); g.add(sh); dynBoxes.garage.push({ x0: bx - 3, z0: z1 - 0.3, x1: bx + 3, z1: z1 + 0.1, h: 3.9 }); }
        else { g.add(mesh(box(5.6, 0.02, 0.25), std(0xffd21f, 0.6), bx, 0.11, z1 - 0.6, false)); var lamp = mesh(box(3, 0.1, 0.4), M.lightMat, bx, h - 0.3, cz, false); g.add(lamp); }
      }
      // the sign
      if (painted || big) { var sg = sign(big ? 'TYCOON SERVICE CENTER' : 'TYCOON GARAGE', theme ? theme.sign : big ? '#2f5bff' : '#ff3d4e', theme ? theme.ink : '#fff', big ? 16 : 9, big ? 1.6 : 1.3); sg.position.set(cx, h - 0.9, z1 + 0.2); g.add(sg); W.garageTop.parts.push(sg); }
      else {   // the old hand-painted board stands on the roof edge, a little crooked, clear of the doors
        var ol = sign('GARAGE', theme ? theme.sign : '#24b5a0', theme ? theme.ink : '#fff4e0', 6.4, 1.25, '900'); ol.position.set(cx, h + 1.15, z1 + 0.3); ol.rotation.z = -0.04; g.add(ol); W.garageTop.parts.push(ol);
        [-2.6, 2.6].forEach(function (sx) { var po = mesh(box(0.14, 0.8, 0.14), std(0x7a5a3a, 0.9), cx + sx, h + 0.6, z1 + 0.22, false); g.add(po); W.garageTop.parts.push(po); });
      }
      if (theme) dressGarage(g, x0, x1, z1, h, slots);
      W.garageTop.parts.forEach(function (o) { o.userData.keep = true; }); M.bake(g, true); M.solid(g);
      return true;
    }

    // ---------- the cash register kiosk (always there)
    boxes.push({ x0: L.REG.x - 1.6, z0: L.REG.z - 0.7, x1: L.REG.x + 1.6, z1: L.REG.z + 0.7, h: 1.2 });
    var kiosk = null; buildKiosk();
    function buildKiosk() {
      if (kiosk) root.remove(kiosk);
      var g = kiosk = new THREE.Group(); g.position.set(L.REG.x, 0, L.REG.z); root.add(g);
      g.add(mesh(box(3, 1.1, 1.2), std(theme ? theme.roof : 0x2f6bff, 0.5), 0, 0.55, 0)); if (theme) g.add(mesh(box(3.2, 0.14, 1.4), theme.band === 'gold' ? goldM : std(theme.trim, 0.5), 0, 1.13, 0));
      g.add(mesh(box(0.8, 0.5, 0.6), std(0xffd21f, 0.4), 0, 1.35, 0));
      g.add(mesh(cyl(0.06, 0.06, 2.4, 6), steel, 1.2, 1.2, 0));
      var s = sign('$', '#ffc21f', '#fff', 0.9, 0.9, '900'); s.position.set(1.2, 2.6, 0.02); g.add(s); var s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.02; g.add(s2);
      var pad = mesh(cyl(1.4, 1.5, 0.2, 28), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.3 }), 0, 0.1, L.REGPAD.z - L.REG.z, false);   // (as thick as the pads: a thin one sank into the paint on the lot, which is drawn a little nearer than it is)
      pad.userData.keep = true; g.add(pad); W.regPad = pad; g.add(M.skirt([[-1.5, -0.6, 1.5, 0.6]], 0.6)); M.bake(g, true);
    }
    // the Kettle's spot, a dealer's desk is in the showroom, the start arches
    (function () {
      var lm = std(0xffffff, 0.6);
      [-1, 1].forEach(function (s) { scen.add(mesh(box(0.15, 0.02, 5.4), lm, L.HOMECAR.x + s * 1.6, 0.035, L.HOMECAR.z, false)); });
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
      M.bake(g); W.arches[id] = g; return g;
    }
    arch('sprint', L.RACES.sprint.start, 13, 0xff3d5e, 'TOWN SPRINT');
    arch('ridge', L.RACES.ridge.start, 15, 0x2f5bff, 'RIDGE CIRCUIT');
    // the Town Sprint's first corner: the main road goes on to Harbor Row's gate, the race goes left. Up only while you race it (W.turn)
    (function () {
      var g = new THREE.Group(); g.position.set(118.5, 0, 48); g.rotation.y = -Math.PI / 2; root.add(g); g.visible = false; var m = std(0xff3d5e, 0.5);
      [-7.4, 7.4].forEach(function (x) { g.add(mesh(box(0.5, 6.6, 0.5), m, x, 3.3, 0)); });
      var tx = canvasTex(768, 128, function (x) { x.fillStyle = '#ff3d5e'; x.fillRect(0, 0, 768, 128); x.fillStyle = '#fff'; for (var i = 0; i < 6; i++) { var a = 30 + i * 122; x.beginPath(); x.moveTo(a, 64); x.lineTo(a + 52, 12); x.lineTo(a + 88, 12); x.lineTo(a + 36, 64); x.lineTo(a + 88, 116); x.lineTo(a + 52, 116); x.closePath(); x.fill(); } });
      var s = new THREE.Mesh(new THREE.PlaneGeometry(15.3, 2.55), new THREE.MeshBasicMaterial({ map: tx })); s.position.set(0, 5.3, 0.3); g.add(s); g.add(mesh(box(15.3, 2.55, 0.4), m, 0, 5.3, 0));
      W.turn = function (on) { g.visible = !!on; };
    })();
    // the gate to Harbor Row: a barrier that lifts once the district is open
    (function () {
      var g = new THREE.Group(); g.position.set(L.GATE.x, 0, L.GATE.z); root.add(g);
      g.add(mesh(box(1, 1.4, 1), std(0x2f5bff, 0.5), 0, 0.7, -7.5));
      var arm = new THREE.Group(); arm.position.set(0, 1.2, -7.5); g.add(arm);
      var bar = mesh(box(0.25, 0.25, 15), std(0xff3d5e, 0.5), 0, 0, 7.5); arm.add(bar);
      for (var i = 0; i < 5; i++) arm.add(mesh(box(0.27, 0.27, 1.2), std(0xffffff, 0.5), 0, 0, 1.5 + i * 3, false));
      W.gateArm = arm; M.bake(arm);
      var fence = std(0xf3efe6, 0.7);
      [[-60, 40], [56, 158]].forEach(function (f) { scen.add(mesh(box(0.4, 1.6, f[1] - f[0]), fence, L.GATE.x, 0.8, (f[0] + f[1]) / 2)); boxes.push({ x0: L.GATE.x - 0.3, z0: f[0], x1: L.GATE.x + 0.3, z1: f[1], h: 1.6 }); });
      scen.add(mesh(box(0.4, 1.6, 84), fence, L.GATE.x, 0.8, -102)); boxes.push({ x0: L.GATE.x - 0.3, z0: -144, x1: L.GATE.x + 0.3, z1: -60, h: 1.6 });
      var s = sign('HARBOR ROW: OPENS WITH THE COAST PAD', '#2f5bff', '#ffd21f', 9, 0.8); s.position.set(-0.6, 2.4, -7.5); s.rotation.y = -Math.PI / 2; g.add(s); W.gateSign = s;
    })();
    dynBoxes.gate = [{ x0: L.GATE.x - 0.4, z0: 40, x1: L.GATE.x + 0.4, z1: 56, h: 1.4 }];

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
      pad.label.scale.set(5.4, 2.7, 1); pad.label.position.y = 3.9; g.add(pad.label);
      W.pads[p.id] = pad; return pad;
    }
    // The price card over a pad: a dark card with the name in white and the price big and bright, so it reads from
    // across the lot. Green all over when you can afford it; purple with the level it needs while locked.
    function drawPadLabel(x, w, h, pad) {
      var p = pad.def, locked = pad.st === 'locked', aff = pad.aff >= 1, T = window.BackRoomLang ? function (a, b) { return BackRoomLang.t(a, b); } : function (a, b) { return b ? a.replace('{n}', b.n) : a; };
      x.clearRect(0, 0, w, h);
      var top = locked ? '#6a52c8' : aff ? '#3ee486' : '#3a2f7a', bot = locked ? '#3f2f8a' : aff ? '#0fae52' : '#221a52';
      // tail first, then the card over it
      x.beginPath(); x.moveTo(w / 2 - 26, h - 26); x.lineTo(w / 2 + 26, h - 26); x.lineTo(w / 2, h - 2); x.closePath(); x.fillStyle = '#ffffff'; x.fill();
      M.rr(x, 6, 6, w - 12, h - 30, 38); x.fillStyle = '#ffffff'; x.fill();
      M.rr(x, 14, 14, w - 28, h - 46, 30); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fill();
      x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = '800 46px Nunito, system-ui, sans-serif'; x.fillStyle = aff ? '#ffffff' : '#e8e2ff'; x.fillText(T(p.name), w / 2, 72, w - 64);
      var txt = locked ? T('Reputation level {n}', { n: p.lvl }) : pad.txt;
      x.font = '900 ' + (locked ? 56 : 88) + 'px Nunito, system-ui, sans-serif';
      x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = aff ? 'rgba(0,80,36,.55)' : 'rgba(10,6,40,.6)'; x.strokeText(txt, w / 2, locked ? 150 : 162, w - 64);
      x.fillStyle = locked ? '#ffd86b' : aff ? '#ffffff' : '#ffd21f'; x.fillText(txt, w / 2, locked ? 150 : 162, w - 64);
      if (!locked && !aff) {   // a savings bar: how much of the price you have
        M.rr(x, 56, 184, w - 112, 20, 10); x.fillStyle = 'rgba(255,255,255,.22)'; x.fill();
        M.rr(x, 56, 184, Math.max(20, (w - 112) * Math.max(0, pad.bar)), 20, 10); var gb = x.createLinearGradient(56, 0, w - 56, 0); gb.addColorStop(0, '#ffd21f'); gb.addColorStop(1, '#ff8a1f'); x.fillStyle = gb; x.fill();
      }
    }

    // ---------- syncing to the business
    function ghostOf(g) {
      var gm = new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.18, depthWrite: false });
      // (clone() copies userData through JSON, and a sign's holds its canvas: put it aside, nothing needs it here)
      var ud = []; g.traverse(function (o) { ud.push([o, o.userData]); if (o.userData.blob) o.visible = false; o.userData = {}; });   // (no shade on the ground from a building that is not there)
      var c = g.clone(true); ud.forEach(function (x) { x[0].userData = x[1]; if (x[1].blob) x[0].visible = true; });
      c.traverse(function (o) { if (o.isMesh || o.isSprite) { o.material = gm; o.renderOrder = 0; o.castShadow = false; o.receiveShadow = false; } });
      return c;
    }
    // where a building's walls meet the ground, for the shade along them: one rectangle round all its long walls, or each post and block on its own
    function footOf(cl, a) {
      var tall = cl.filter(function (c) { return !c.glass && c.h > 0.8; }), thin = cl.filter(function (c) { return Math.min(c.x1 - c.x0, c.z1 - c.z0) < 0.5 && Math.max(c.x1 - c.x0, c.z1 - c.z0) > 3; });
      if (thin.length > 1) { tall = tall.filter(function (c) { return thin.indexOf(c) < 0; }); tall = [['x0', 'min'], ['z0', 'min'], ['x1', 'max'], ['z1', 'max']].reduce(function (r, k) { r[k[0]] = Math[k[1]].apply(Math, thin.map(function (c) { return c[k[0]]; })); return r; }, {}); tall = [tall]; }
      return tall.map(function (c) { return [c.x0 - a[0], c.z0 - a[1], c.x1 - a[0], c.z1 - a[1]]; });
    }
    function buildStruct(id) {
      if (!STRUCT[id] || W.structs[id]) return W.structs[id];
      var g = new THREE.Group(), a = A[id] || [0, 0]; g.position.set(a[0], 0, a[1]);
      var cl = STRUCT[id](g) || [];
      g.traverse(function (o) { if (o.isMesh && !o.material.transparent && !o.userData.fine) o.castShadow = true; });
      var foot = footOf(cl, a); if (foot.length) g.add(M.skirt(foot));
      // fold the building into a few shapes; roofs that lift off and parts that move stay on their own
      var own = [W.turntable, W.jet, W.truck, W.washCar, W.fan, W.yacht, W.galLamps].concat(W.brushes || [], W.flags || [], W.roofs, W.cupG || []).filter(function (o) { return o && o.parent === g; });
      own.forEach(function (o) { g.remove(o); }); M.bake(g, true); own.forEach(function (o) { g.add(o); if (o === W.fan || o === W.yacht) M.bake(o); }); M.solid(g);
      W.structs[id] = { g: g, cl: cl };
      return W.structs[id];
    }
    W.sync = function (core, animate) {
      var changed = buildGarage(core);
      lot.sync(core);
      D.PADS.concat(D.CUP).forEach(function (p) {
        var st = core.padState(p.id), pad = W.pads[p.id];
        // the building
        if (st === 'built') {
          var s = buildStruct(p.id);
          if (s && !s.g.parent) { root.add(s.g); if (s.cl) dynBoxes[p.id] = s.cl; if (animate) { s.g.scale.set(0.001, 0.001, 0.001); W.anims.push({ g: s.g, t: 0, delay: typeof animate === 'number' ? animate : 0.35 }); W.lastBuilt = { id: p.id, g: s.g }; } changed = true; }
          if (W.ghosts[p.id]) { root.remove(W.ghosts[p.id]); delete W.ghosts[p.id]; }
        } else if ((st === 'open' || st === 'locked') && STRUCT[p.id] && !W.ghosts[p.id] && p.id !== 'parking' && p.id !== 'coast' && p.id !== 'valley') {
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
          // the very first job comes first: until it is paid, the tool rack's board and beam stay down, or they stand in front of the car
          var hush = !core.S.stats.serve; pad.label.visible = !hush;
          pad.beam.visible = st === 'open' && !hush; pad.arrow.visible = st === 'open' && aff >= 1;
        } else if (pad) { pad.g.visible = false; }
      });
      if (core.has('arena')) W.setCups(core.S.cups);
      // the Harbor Row gate
      var open = core.has('coast'); W.gateOpen = open; W.gateSign.visible = !open;
      // the small showroom gives way to the glass one
      if (W.structs.show && W.structs.show.g.parent && core.has('glass')) { root.remove(W.structs.show.g); delete dynBoxes.show; changed = true; }
      if (changed) rebuildColliders();
    };
    var ringC = {};
    function ringPart(f) { var k = Math.round(f * 40); return ringC[k] || (ringC[k] = new THREE.RingGeometry(1.15, 1.45, 40, 1, Math.PI / 2, Math.max(0.001, k / 40 * Math.PI * 2))); }
    var allBoxes = boxes.slice(), camBoxes = [];
    W.stamp = 0;   // goes up when what stands in the way changes (js/way.js draws its map again)
    function rebuildColliders() {
      allBoxes = boxes.slice(); for (var k in dynBoxes) { if (k === 'gate' && W.gateOpen) continue; allBoxes = allBoxes.concat(dynBoxes[k]); }
      camBoxes = allBoxes.filter(function (b) { return b.h >= 1.4; }); W.stamp++;
    }
    W.rebuildColliders = rebuildColliders;
    W.solids = function () { return { boxes: allBoxes, circles: circles }; };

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
      if (x < -110 && z > 84) return 'Motor Valley';
      if (z < -116) return 'Ridge Circuit';
      if (x > -72 && x < 72 && z > -48 && z < 38) return 'Maple Street garage';
      return 'Maple Street';
    };
    // push a circle out of every wall; extra: other circles (cars) this frame; over: you are up in a jump, clear of the low fences
    W.collide = function (x, z, r, extra, over) {
      var hit = false, nx = 0, nz = 0, i, b;
      for (i = 0; i < allBoxes.length; i++) {
        b = allBoxes[i];
        if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r || (over && b.low)) continue;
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
      [[-72, 38.6, 15, 38.6], [32.5, 38.6, 72, 38.6], [-72, -48.6, 72, -48.6]].forEach(function (r) {
        for (var x = r[0]; x < r[2] - 1; x += 15) { var x2 = Math.min(r[2], x + 15); string(x, r[1], x2, r[3], 4.4); }
        for (x = r[0]; x < r[2] + 14; x += 15) { scen.add(mesh(cyl(0.09, 0.09, 4.6, 6), pole, Math.min(x, r[2]), 2.3, r[1])); }
      });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      root.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      // balloons: bobbing on strings
      W.balloons = [];
      var bg = new THREE.SphereGeometry(0.55, 14, 10); bg.scale(1, 1.2, 1);
      var strM = new THREE.LineBasicMaterial({ color: 0xffffff });
      [[13.2, 40, 0], [14.7, 40.5, 1], [14, 41.2, 2], [33, 40, 3], [34.5, 40.6, 4], [33.6, 41.3, 5], [L.REG.x + 2, L.REG.z - 0.8, 1], [L.REG.x + 2.6, L.REG.z - 0.2, 3]].forEach(function (b, i) {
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
    /* THE CAMERA. From the player's head (tx, ty, tz) it would like to stand at yaw, pitch and d metres off. W.camPlace says where it
       can: { pitch, d }, never inside or behind anything solid. It comes closer if there is NEAR to spare that way; if not (you stand
       with your back to a wall) it looks from higher up, over the top, as much as it takes and no more. A building you are outside of is solid all
       through; one you are in has its roof lifted off (W.update) and only its walls count. Glass, posts and knee-high things don't. */
    function inScene(o) { while (o) { if (o === root) return true; o = o.parent; } return false; }
    var NEAR = 4.2, PAD = 0.5;
    function camVols(tx, tz, reach) {
      var out = [], gt = W.garageTop, i, b;
      function add(x0, z0, x1, z1, h, round) { if (x0 - PAD < tx + reach && x1 + PAD > tx - reach && z0 - PAD < tz + reach && z1 + PAD > tz - reach) out.push([x0, z0, x1, z1, h, round]); }
      function block(x0, z0, x1, z1, h) { if (!(tx > x0 && tx < x1 && tz > z0 && tz < z1)) add(x0, z0, x1, z1, h); }
      if (gt) block(gt.x0, gt.z0, gt.x1, gt.z1 + 0.6, gt.h);
      W.roofs.forEach(function (o) { var bb = o.userData.bb; if (bb && inScene(o)) block(bb.min.x - 0.5, bb.min.z - 0.5, bb.max.x + 0.5, bb.max.z + 0.5, bb.max.y); });
      for (i = 0; i < camBoxes.length; i++) { b = camBoxes[i]; if (!b.glass && Math.max(b.x1 - b.x0, b.z1 - b.z0) >= 2) add(b.x0, b.z0, b.x1, b.z1, b.h); }
      for (i = 0; i < circles.length; i++) { b = circles[i]; if (b.h) add(b.x - b.r, b.z - b.r, b.x + b.r, b.z + b.r, b.h, b); }
      return out;
    }
    // how far along the line from o to o + d (0..1) before it goes into one of them
    function sight(vols, o, d) {
      var best = 1;
      for (var i = 0; i < vols.length; i++) {
        var v = vols[i], pad = PAD, t0, t1, miss, c = v[5];
        if (c) {   // a round one: a flat top and a ring
          var ox = o[0] - c.x, oz = o[2] - c.z, R = c.r + pad, qa = d[0] * d[0] + d[2] * d[2], qb = ox * d[0] + oz * d[2], qc = ox * ox + oz * oz - R * R, disc = qb * qb - qa * qc;
          if (qa < 1e-9 || disc < 0) continue; t0 = (-qb - Math.sqrt(disc)) / qa; t1 = (-qb + Math.sqrt(disc)) / qa;
          if (t1 < 0 || t0 > 1) continue; t0 = Math.max(0, t0); if (o[1] + d[1] * t0 > v[4] + pad) { if (d[1] >= 0 || o[1] + d[1] * Math.min(1, t1) > v[4] + pad) continue; t0 = (v[4] + pad - o[1]) / d[1]; }
          if (t0 === 0 && qb > 0) continue;   // looking away from it
          if (t0 < best) best = t0; continue;
        }
        pad = Math.max(0.02, Math.min(PAD, Math.hypot(Math.max(v[0] - o[0], 0, o[0] - v[2]), Math.max(v[1] - o[2], 0, o[2] - v[3])) - 0.4));   // your back is to it: little by little only the wall itself counts
        t0 = 0; t1 = 1; miss = false;
        for (var a = 0; a < 3 && !miss; a++) {
          var lo3 = a === 0 ? v[0] - pad : a === 1 ? -1 : v[1] - pad, hi3 = a === 0 ? v[2] + pad : a === 1 ? v[4] + PAD : v[3] + pad;
          if (Math.abs(d[a]) < 1e-6) { if (o[a] < lo3 || o[a] > hi3) miss = true; continue; }
          var u0 = (lo3 - o[a]) / d[a], u1 = (hi3 - o[a]) / d[a]; if (u0 > u1) { var sw = u0; u0 = u1; u1 = sw; }
          t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) miss = true;
        }
        if (!miss) { if (pad < PAD) t0 = Math.max(0, t0 - 0.3 * (1 - pad / PAD) / Math.hypot(d[0], d[1], d[2])); if (t0 < best) best = t0; }
      }
      return best;
    }
    var camFree = null;
    W.camFree = function (p) { return camFree(p); };   // how far off it could stand at another pitch, from the same place
    W.camPlace = function (tx, ty, tz, yaw, pitch, d) {
      var vols = camVols(tx, tz, d + 1), o = [tx, ty, tz], want = Math.min(d, NEAR), out = { pitch: pitch, d: d }, best = -1;
      function free(p) { var c = Math.cos(p) * d; return vols.length ? sight(vols, o, [Math.sin(yaw) * c, Math.sin(p) * d, Math.cos(yaw) * c]) * d : d; }
      camFree = free;
      function take(p) { var f = free(p); if (f > best) { best = f; out.pitch = p; out.d = f; } return f >= want - 1e-6; }
      if (!take(pitch)) for (var p = pitch, was = pitch; p < TOP;) {
        was = p; p = Math.min(TOP, p + 0.09);
        if (take(p)) { for (var k = 0; k < 4; k++) { var m = (was + p) / 2; if (free(m) >= want - 1e-6) p = m; else was = m; } out.pitch = p; out.d = free(p); break; }
      }
      // and not in the leaves of a tree: just in front of them (you show through a tree in outline)
      // nor so close behind one that leaves fill the picture
      var ux = Math.sin(yaw) * Math.cos(out.pitch), uy = Math.sin(out.pitch), uz = Math.cos(yaw) * Math.cos(out.pitch), hit = [];
      function crown(q) {
        var cx = q[0] - tx, cy = q[1] - ty, cz = q[2] - tz, m = cx * ux + cy * uy + cz * uz, k = q[3] * q[3] - (cx * cx + cy * cy + cz * cz - m * m);
        if (k > 0) { k = Math.sqrt(k); hit.push([m - k, m + k]); }
      }
      W.leaves().forEach(function (q) { if (Math.abs(q[0] - tx) + Math.abs(q[2] - tz) < d * 1.5 + 6) crown(q); });
      hit.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (h) { if (h[0] > 2.2 && out.d > h[0] && out.d < h[1] + LEAF) out.d = h[0]; });
      return out;
    };
    var potV = new THREE.Vector3(), LEAF = 1.6, leafN = -1, leafL = [];
    W.leaves = function () {   // every tree's round top; looked up again when a building with trees comes or goes, and once more when it has sprung up
      var on = pots.filter(inScene); if (on.length === leafN) return leafL;
      leafN = on.length; leafL = crowns.concat(on.map(function (t) { var k = t.userData.k; t.getWorldPosition(potV); return [potV.x, potV.y + 3.2 * k, potV.z, 1.8 * k + 0.3]; }));
      return leafL;
    };
    var TOP = 1.5;   // almost straight down
    /* Where a car you call (Cars menu, Drive) stands: the nearest spot to x, z, on a road or the lot if there is one, that is clear from
       bumper to bumper, not inside a building, has room ahead to drive off and room behind for the camera to look over the car. { x, z, yaw } or null.
       extra: other circles in the way (the cars and people of this moment). */
    function indoors(x, z) {   // tall walls close by on three sides or all four
      var side = [0, 0, 0, 0];
      allBoxes.forEach(function (b) { if (!(b.h >= 3)) return; if (z > b.z0 && z < b.z1) { if (b.x0 >= x && b.x0 < x + 26) side[0] = 1; if (b.x1 <= x && b.x1 > x - 26) side[1] = 1; } if (x > b.x0 && x < b.x1) { if (b.z0 >= z && b.z0 < z + 26) side[2] = 1; if (b.z1 <= z && b.z1 > z - 26) side[3] = 1; } });
      return side[0] + side[1] + side[2] + side[3] > 2;
    }
    W.indoors = indoors;
    W.carSpot = function (x, z, len, wid, extra) {
      var best = null, bs = 1e9, r0 = wid / 2 + 0.25, d = 8 + len * 0.4;
      for (var r = 3; r < 90 && r < bs; r += 3) for (var a = 0, n = Math.max(12, Math.round(r * 1.5)); a < n; a++) {
        var px = x + Math.sin(a / n * Math.PI * 2) * r, pz = z + Math.cos(a / n * Math.PI * 2) * r, road = isRoad(px, pz), s0 = r + (road ? 0 : onLot(px, pz) ? 8 : 30);
        if (s0 >= bs || (!W.gateOpen && (px > L.GATE.x - 6) !== (x > L.GATE.x)) || W.collide(px, pz, r0, extra).hit || indoors(px, pz)) continue;
        for (var k = 0; k < 8; k++) {
          var yaw = k * Math.PI / 4, fx = Math.sin(yaw), fz = Math.cos(yaw), ok = true;
          for (var m = -len / 2; ok && m <= len / 2 + 7; m += 1) ok = !W.collide(px + fx * m, pz + fz * m, r0, extra).hit;
          if (!ok) continue;
          var q = W.camPlace(px, 1.7, pz, yaw + Math.PI, 0.3, d); if (q.d < d - 0.5 || q.pitch > 0.31) continue;
          var s = s0 + (road && !isRoad(px + fx * 14, pz + fz * 14) ? 4 : 0); if (s < bs) { bs = s; best = { x: px, z: pz, yaw: yaw }; }
        }
      }
      return best;
    };
    // is this place inside something solid?
    W.camIn = function (tx, tz, x, y, z) {
      return camVols(tx, tz, 60).some(function (v) { var c = v[5]; return y < v[4] && (c ? Math.hypot(x - c.x, z - c.z) < c.r : x > v[0] && x < v[2] && z > v[1] && z < v[3]); });
    };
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
    // pts: where you are, then every corner of the way (js/way.js), the last one the place itself. wide: for a car, bigger and further apart
    W.trail = function (pts, t, wide) {
      var len = 0, i, k = wide ? 2.4 : 1, step = 2.2 * k;
      for (i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      if (!(len > 4)) { chevs.forEach(function (c) { c.visible = false; }); return; }
      var off = (t * 3 * k) % step, leg = 1, past = 0;
      chevs.forEach(function (c, n) {
        var at = 1.6 * k * k + n * step + off; if (at > len - 1.5) { c.visible = false; return; }
        var a, b, d; for (;;) { a = pts[leg - 1]; b = pts[leg]; d = Math.hypot(b.x - a.x, b.z - a.z); if (at <= past + d || leg >= pts.length - 1) break; past += d; leg++; }
        var f = (at - past) / (d || 1); c.visible = true; c.position.set(a.x + (b.x - a.x) * f, 0.09, a.z + (b.z - a.z) * f); c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); c.scale.setScalar(k);
        c.material.opacity = Math.min(1, (at / k / k - 1.4) / 1.2 + (wide ? 0.4 : 0)) * Math.min(1, (len - 1.5 - at) / 2) * 0.95;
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
        if (!o.parent || !o.parent.visible || !inScene(o)) return;   // (a building not on the lot yet has no place to measure)
        var bb = o.userData.bb; if (!bb || o.userData.bbV !== o.parent.uuid + o.parent.scale.y) { if (o.parent.scale.y < 0.999) return; o.updateWorldMatrix(true, false); bb = o.userData.bb = new THREE.Box3().setFromObject(o); o.userData.bbV = o.parent.uuid + o.parent.scale.y; }
        o.visible = !((fx > bb.min.x - 0.5 && fx < bb.max.x + 0.5 && fz > bb.min.z - 0.5 && fz < bb.max.z + 0.5) || (cx > bb.min.x && cx < bb.max.x && cz > bb.min.z && cz < bb.max.z));
      });
      // price labels fade out when the camera is right on top of them
      for (var lid in W.pads) { var lb = W.pads[lid].label; if (!camPos || !lb.parent || !lb.parent.visible) continue; var wp = lb.getWorldPosition(tmpV), dd = wp.distanceTo(camPos); lb.material.opacity = Math.max(0, Math.min(1, (dd - 5) / 3.5)); }
      // new buildings spring up: they wait a moment (for the camera), then pop in with an elastic overshoot
      W.anims = W.anims.filter(function (a) {
        a.t += dt; var k = Math.max(0, Math.min(1, (a.t - (a.delay || 0)) / 1.1));
        var e = k <= 0 ? 0.001 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * Math.cos(k * Math.PI * 3.2);
        a.g.scale.set(Math.max(0.001, 0.4 + 0.6 * e), Math.max(0.001, e), Math.max(0.001, 0.4 + 0.6 * e));
        if (k > 0 && !a.burst) { a.burst = true; var b = new THREE.Box3().setFromObject(a.g), c = b.getCenter(new THREE.Vector3()), wdt = Math.min(14, Math.max(3, b.max.x - b.min.x)); W.puff(c.x, 0.5, c.z, 24, 0xffffff, wdt); W.confetti(c.x, 2, c.z, lo ? 50 : 110, wdt); W.sparkle(c.x, 2, c.z, 30, null, 1.6); }
        if (k >= 1) leafN = -1;   // its trees stand where they stay now (W.leaves)
        return k < 1;
      });
      spark.forEach(function (p) { if (p.t >= p.life) return; p.t += dt; var k = p.t / p.life; p.vy -= p.g * dt; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.setScalar(p.sz * (1 - k * 0.6)); p.s.material.opacity = 1 - k * k; if (k >= 1) p.s.visible = false; });
      flakes.forEach(function (f) { if (f.t >= f.life) return; f.t += dt; var k = f.t / f.life; f.vy = Math.max(-2.2, f.vy - 14 * dt); f.vx *= 1 - dt * 1.5; f.vz *= 1 - dt * 1.5; f.m.position.x += f.vx * dt + Math.sin(f.t * 6 + f.rx) * dt; f.m.position.y = Math.max(0.05, f.m.position.y + f.vy * dt); f.m.position.z += f.vz * dt; f.m.rotation.x += f.rx * dt; f.m.rotation.z += f.rz * dt; if (k >= 1) f.m.visible = false; });
      W.balloons.forEach(function (b) { b.g.position.y = Math.sin(t * 1.3 + b.ph) * 0.18; b.g.rotation.z = Math.sin(t * 0.9 + b.ph) * 0.06; b.g.visible = !camPos || Math.hypot(b.g.position.x - camPos.x, b.g.position.z - camPos.z) > 3.2; });   // (gone while the camera is right at it: one filled the whole view)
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
        pad.label.position.y = 3.95 + Math.abs(Math.sin(t * (hot ? 4 : 2.2) + pad.x)) * (hot ? 0.4 : 0.14);
        var bd = camPos ? Math.hypot(camPos.x - pad.x, camPos.z - pad.z) : 99, bf = Math.max(0, Math.min(1, (bd - 3) / 5));   // no white-out when the camera stands in a beam
        pad.beam.material.opacity = ((hot ? 0.55 : 0.3) + Math.sin(t * 3 + pad.z) * 0.1) * bf; pad.glow.material.opacity = 0.3 + Math.sin(t * 4 + pad.x) * 0.15;
        pad.glow.scale.setScalar(1 + (hot ? Math.sin(t * 5) * 0.12 : 0));
        if (pad.arrow.visible) { pad.arrow.position.y = 6.4 + Math.abs(Math.sin(t * 4)) * 0.6; pad.arrow.rotation.y = t * 2.4; }
      }
      if (W.brushes) W.brushes.forEach(function (b, i) { b.rotation.y += dt * 9 * (i % 2 ? 1 : -1); });
      if (W.washCar) { var k2 = ((core.S.washT || 0) % 8) / 8; W.washCar.position.x = -14 + k2 * 28; W.washCar.visible = core.has('wash'); }
      if (W.turntable) W.turntable.rotation.y += dt * 0.4;
      if (W.fan) W.fan.rotation.x += dt * 5;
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
    /* The old barn (js/barn.js) by the west road, its doors to the lot. It is there from the start with the doors nailed shut; W.setBarn(open, crates)
       takes the boards off and stacks the crates that wait beside them. W.barnDoor is where you stand to go in. */
    (function () {
      var g = new THREE.Group(), bx = BN[0], bz = BN[1], redB = std(0xc8402f, 0.9), darkB = std(0x9c2f24, 0.9), roofB = std(0x6b7686, 0.8), trimB = std(0xfff4e0, 0.7), wood = std(0xb97a3e, 0.9), i, s, put = function (o) { g.add(o); return o; };
      g.position.set(bx, 0, bz); scen.add(g);
      put(mesh(box(11, 4.2, 12), redB, 0, 2.1, 0)); for (i = -5; i <= 5; i++) { put(mesh(box(0.1, 4.2, 0.12), darkB, 5.52, 2.1, i * 1.1, false)); if (i % 2) [-1, 1].forEach(function (q) { put(mesh(box(0.12, 4.2, 0.1), darkB, i, 2.1, q * 6.02, false)); }); }
      // a roof in two slopes on each side, and the gable ends under it
      var prof = [[-6.5, 4.0], [-4.6, 6.6], [0, 8.3], [4.6, 6.6], [6.5, 4.0]], sh = new THREE.Shape(); prof.forEach(function (p, k) { sh[k ? 'lineTo' : 'moveTo'](p[0] * 0.95, p[1] - 0.1); });
      var gable = new THREE.ExtrudeGeometry(sh, { depth: 11, bevelEnabled: false }); gable.rotateY(Math.PI / 2); gable.translate(-5.5, 0, 0); put(new THREE.Mesh(gable, redB)).castShadow = true;
      for (i = 0; i < 4; i++) { var a = prof[i], b = prof[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), o = put(mesh(box(12.4, 0.24, len + 0.14), roofB, 0, (a[1] + b[1]) / 2, -(a[0] + b[0]) / 2)); o.rotation.x = Math.atan2(b[1] - a[1], b[0] - a[0]); }
      // the doors: a white frame, two white crosses, a loft window
      put(mesh(box(0.14, 4.0, 5.6), darkB, 5.58, 2.0, 0, false)); [[4.0, 0.3, 0, 5.9, 0], [0.15, 0.3, 0, 5.9, 0]].forEach(function (r) { put(mesh(box(0.2, r[1], r[3]), trimB, 5.66, r[0], 0, false)); });
      [-2.85, 0, 2.85].forEach(function (z) { put(mesh(box(0.2, 4.0, 0.28), trimB, 5.66, 2.0, z, false)); });
      [-1.42, 1.42].forEach(function (z) { [-1, 1].forEach(function (q) { var c = put(mesh(box(0.16, 4.35, 0.22), trimB, 5.66, 2.05, z, false)); c.rotation.x = q * 0.62; }); });
      put(mesh(box(0.16, 1.5, 1.5), std(0x3a2418, 0.9), 5.56, 5.9, 0, false)); [[5.1, 0], [6.7, 0]].forEach(function (r) { put(mesh(box(0.2, 0.18, 1.8), trimB, 5.6, r[0], 0, false)); }); [-0.85, 0.85].forEach(function (z) { put(mesh(box(0.2, 1.75, 0.18), trimB, 5.6, 5.9, z, false)); });
      // odds and ends in the grass: hay, an old tyre pile
      [[4.2, -7.4], [2.6, -7.2]].forEach(function (p) { put(mesh(box(1.4, 0.9, 1.0), std(0xe8bf4f, 0.95), p[0], 0.45, p[1])); }); put(mesh(box(1.4, 0.9, 1.0), std(0xd8a636, 0.95), 3.4, 1.35, -7.3));
      var pile = M.tires(); pile.position.set(4.6, 0, 7.6); put(pile);
      boxes.push({ x0: bx - 5.7, z0: bz - 6.2, x1: bx + 5.7, z1: bz + 6.2, h: 8.4 }, { x0: bx + 1.8, z0: bz - 8, x1: bx + 5, z1: bz - 6.6, h: 1.8 });
      W.barnDoor = { x: bx + 8.4, z: bz }; root.add(M.blob(17, 17)); root.children[root.children.length - 1].position.set(bx, 0.03, bz);
      var shut = new THREE.Group(), boards = [[1.3, 0.22], [2.4, -0.16], [3.1, 0.1]]; boards.forEach(function (q) { var o = mesh(box(0.12, 0.36, 6.6), wood, 5.84, q[0], 0); o.rotation.x = q[1]; shut.add(o); }); shut.position.set(bx, 0, bz); M.bake(shut); root.add(shut);
      var cr = []; for (i = 0; i < 6; i++) { var c = M.crate(); s = i < 3 ? i : i < 5 ? i - 3 + 0.5 : 1; c.position.set(bx + 7.0, i < 3 ? 0 : i < 5 ? 1 : 2, bz + 4.4 + s * 1.15); c.rotation.y = (i * 0.7) % 0.4 - 0.2; c.visible = false; root.add(c); cr.push(c); }
      dynBoxes.barn = [];
      W.setBarn = function (open, n) {
        shut.visible = !open; cr.forEach(function (c, i) { var on = i < n; if (on && !c.visible && W.barnN != null) W.sparkle(c.position.x, c.position.y + 0.8, c.position.z, 12); c.visible = on; });
        if (!!n !== !!W.barnN) { dynBoxes.barn = n ? [{ x0: bx + 6.4, z0: bz + 3.8, x1: bx + 7.6, z1: bz + 7.3, h: 2 }] : []; rebuildColliders(); } W.barnN = n;
      };
    })();
    scen.add(M.skirt(boxes.filter(function (b) { return b.h > 1.6 && b.x1 - b.x0 < 40; }).map(function (b) { return [b.x0 + 0.3, b.z0 + 0.3, b.x1 - 0.3, b.z1 - 0.3]; }), 1.3));   // the houses, the barn, the stands
    M.bake(scen, true);
    rebuildColliders();
    return W;
  };
  GH.WorldLayout = L;
})();
