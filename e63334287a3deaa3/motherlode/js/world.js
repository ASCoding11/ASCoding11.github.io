/*
 * Motherlode 3D: the cross-section of the mine, drawn with three.js (the site's r187 build, written the r128 way).
 *
 *   var world = MLWorld.create(canvas, { touch, quality })
 *   world.setMine(r, core)      build mine r (surface, rock, open tunnels); call again when shafts open or levels
 *                               cross a look change (world.sync does this by itself)
 *   world.frame(dt, core)       move everything to match the economy (miners, lift, piles, workers) and draw
 *   world.pick(x, y)            what is under a screen point: { kind: 'shaft'|'dig'|'lift'|'yard'|'smelt'|'rack', i }
 *   world.project(x, y, z)      screen position of a world point, for the HTML labels
 *   world.cam                   the camera target (x, y, dist, yaw) that game.js moves; limits() clamps it
 *   world.excavate(i)           the digging animation for a shaft that just opened
 *   world.burst(kind, x, y, z)  particles (dust, sparks, coins)
 *
 * Layout (world units): the cut face is the plane z = 0, everything else is behind it. The surface is y = 0. Shaft i's
 * tunnel floor is at floorY(i) = -SP * (i + 1) and it is TH high. The lift runs in a column at x LX0..LX1, tunnels
 * go from LX1 to TX1 with the ore face at the far right; each shaft's bin stands next to the lift.
 * Draw calls are kept low: all rock is one mesh, all buildings one, all supports one, every body part of every
 * miner one InstancedMesh, lamp glows one Points.
 */
(function () {
  'use strict';
  var SP = 6, TH = 3.4, LX0 = -13, LX1 = -9, LC = -11, TX1 = 16, FACE = 13.4, BINX = -7.2, ZB = -4, XW = 70;
  var PILEX = -4, DOORX = 9.5, ZPATH = -1.8;
  function floorY(i) { return -SP * (i + 1); }
  function era(i) { return i < 5 ? 0 : i < 10 ? 1 : 2; }
  var MAXF = 170;

  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); return t;
  }
  function rand(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function col(hex) { return new THREE.Color(hex); }
  function mix(a, b, t) { return col(a).lerp(col(b), t); }

  // ---------------------------------------------------------------- geometry merging (vertex-coloured boxes)
  function Merger() { this.p = []; this.n = []; this.u = []; this.c = []; this.ix = []; this.v = 0; }
  var FACES = [
    { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
    { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }
  ];
  // box from (x0,y0,z0) to (x1,y1,z1); c: colour (THREE.Color) or function(faceIndex) -> colour; uvs in world units / us
  Merger.prototype.box = function (x0, y0, z0, x1, y1, z1, c, us, skip) {
    us = us || 6;
    for (var f = 0; f < 6; f++) {
      if (skip && skip.indexOf(f) >= 0) continue;
      var F = FACES[f], cc = typeof c === 'function' ? c(f) : c;
      for (var k = 0; k < 4; k++) {
        var q = F.v[k], x = q[0] ? x1 : x0, y = q[1] ? y1 : y0, z = q[2] ? z1 : z0;
        this.p.push(x, y, z); this.n.push(F.n[0], F.n[1], F.n[2]); this.c.push(cc.r, cc.g, cc.b);
        var u = F.n[0] ? z : x, w = F.n[1] ? z : y;
        this.u.push(u / us, w / us);
      }
      var b = this.v; this.ix.push(b, b + 1, b + 2, b, b + 2, b + 3); this.v += 4;
    }
  };
  // any three.js geometry, moved by matrix m, one colour
  Merger.prototype.geo = function (g, m, c) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(m);
    var p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (var i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.c.push(c.r, c.g, c.b);
      this.u.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); this.ix.push(this.v + i);
    }
    this.v += p.count;
  };
  Merger.prototype.build = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.ix);
    g.computeBoundingSphere();
    return g;
  };
  var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), E = new THREE.Euler();
  function mat(x, y, z, rx, ry, rz, sx, sy, sz) {
    E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); V.set(x, y, z);
    return new THREE.Matrix4().compose(V, Q, new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
  }

  // a little gabled building: walls, roof, door and windows, merged
  function house(mg, x, z, w, d, h, wall, roof, door, opts) {
    opts = opts || {};
    var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    mg.box(x0, 0, z0, x1, h, z1, wall, 3);
    var rh = opts.flat ? 0.4 : d * 0.32, cr = col(roof);
    if (opts.flat) mg.box(x0 - 0.3, h, z0 - 0.3, x1 + 0.3, h + rh, z1 + 0.3, cr, 3);
    else {
      var len = Math.sqrt(rh * rh + (d / 2) * (d / 2)), ang = Math.atan2(rh, d / 2);
      var slab = new THREE.BoxGeometry(w + 0.6, 0.25, len + 0.4);
      mg.geo(slab, mat(x, h + rh / 2, z - d / 4, ang, 0, 0), cr);
      mg.geo(slab, mat(x, h + rh / 2, z + d / 4, -ang, 0, 0), cr);
      for (var gy = 0; gy < 4; gy++) {   // stepped gable ends under the roof
        var gw = (d / 2) * (1 - (gy + 0.5) / 4);
        mg.box(x0, h + gy * rh / 4, z - gw, x0 + 0.1, h + (gy + 1) * rh / 4, z + gw, col(wall), 3);
        mg.box(x1 - 0.1, h + gy * rh / 4, z - gw, x1, h + (gy + 1) * rh / 4, z + gw, col(wall), 3);
      }
    }
    if (door) mg.box(x - door / 2, 0, z1, x + door / 2, Math.min(h - 0.6, door * 0.9 + 0.6), z1 + 0.08, col(0x3a2c22), 3);
    var win = col(opts.lit ? 0xffd889 : 0x2b3a48), nw = Math.max(1, Math.floor(w / 3.2));
    for (var i = 0; i < nw; i++) {
      var wx = x0 + (i + 0.5) * w / nw; if (door && Math.abs(wx - x) < door / 2 + 0.6) continue;
      mg.box(wx - 0.5, h * 0.45, z1, wx + 0.5, h * 0.45 + 0.9, z1 + 0.06, win, 3);
    }
  }

  // ---------------------------------------------------------------- the world
  function create(canvas, opts) {
    opts = opts || {};
    var W = { SP: SP, TH: TH, floorY: floorY, LC: LC, LX0: LX0, LX1: LX1, TX1: TX1, FACE: FACE, BINX: BINX, PILEX: PILEX, DOORX: DOORX };
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !opts.touch, powerPreference: 'high-performance' });
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);
    W.renderer = renderer; W.scene = scene; W.camera = camera;

    var hemi = new THREE.HemisphereLight(0xdfeeff, 0x5b4636, 0.55); scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff1d6, 0.85); sun.position.set(-30, 60, 45); scene.add(sun); scene.add(sun.target);
    sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 30; sc.bottom = -20; sc.near = 10; sc.far = 160; sun.shadow.bias = -0.0006;
    var fill = new THREE.DirectionalLight(0xffe2c0, 0.32); fill.position.set(8, -2, 30); scene.add(fill);

    // textures
    var rockTex = canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h);
      var r = rand(11);
      for (var i = 0; i < 2600; i++) { var v = 110 + r() * 60 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.25 + r() * 0.4) + ')'; var s = 1 + r() * 5; g.fillRect(r() * w, r() * h, s, s); }
      for (var j = 0; j < 40; j++) { var cx = r() * w, cy = r() * h, rr = 6 + r() * 18, v2 = 150 + r() * 50 | 0; g.fillStyle = 'rgba(' + v2 + ',' + v2 + ',' + v2 + ',.35)'; g.beginPath(); g.ellipse(cx, cy, rr, rr * (0.5 + r() * 0.4), r() * 3, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,60,60,.35)'; g.stroke(); }
      g.strokeStyle = 'rgba(55,55,55,.5)'; g.lineWidth = 1;
      for (var k = 0; k < 14; k++) { g.beginPath(); var x = r() * w, y = r() * h; g.moveTo(x, y); for (var s2 = 0; s2 < 5; s2++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 24; g.lineTo(x, y); } g.stroke(); }
    });
    rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.encoding = THREE.sRGBEncoding;
    var glowTex = canvasTex(64, 64, function (g) { var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    var dotTex = canvasTex(32, 32, function (g) { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); });

    var M = {
      rock: new THREE.MeshStandardMaterial({ map: rockTex, vertexColors: true, roughness: 0.95, metalness: 0 }),
      flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }),
      mount: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.55 }),
      lamp: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      body: new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 }),
      shiny: new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.6 }),
      ore: new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.25 }),
      vein: new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.85, emissive: 0x1a1408 }),
      crystal: new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1, emissive: 0x222222, flatShading: true }),
      gold: new THREE.MeshStandardMaterial({ color: 0xf1c24a, emissive: 0x6a4a08, roughness: 0.25, metalness: 0.9 }),
      glow: new THREE.PointsMaterial({ map: glowTex, size: 5.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }),
      spark: new THREE.PointsMaterial({ map: glowTex, size: 0.6, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      dust: new THREE.PointsMaterial({ map: dotTex, size: 0.35, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, alphaTest: 0.05 })
    };

    var envG = new THREE.Group(), mineG = new THREE.Group(), dynG = new THREE.Group();
    scene.add(envG); scene.add(mineG); scene.add(dynG);
    function clear(g) {
      for (var i = g.children.length - 1; i >= 0; i--) { var o = g.children[i]; g.remove(o); if (o.geometry) o.geometry.dispose(); }
    }

    var quality = opts.quality || 'medium', cur = { r: -1 }, look = null;
    W.cam = { x: 0, y: -2, dist: 40, yaw: 0, tx: 0, ty: -2, tdist: 40, tyaw: 0, minY: -10, maxY: 6 };

    // ---------------------------------------------------------------- surface (rebuilt when the region changes)
    var sheave = null, sheaveGroup = null, trucks = [], clouds = [], chimneys = [];
    function buildEnv(r, R) {
      clear(envG); trucks = []; clouds = []; chimneys = [];
      look = R.look;
      var sky = canvasTex(4, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#' + col(look.sky[0]).getHexString()); gr.addColorStop(0.75, '#' + col(look.sky[1]).getHexString()); gr.addColorStop(1, '#' + col(look.fog).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      sky.encoding = THREE.sRGBEncoding;
      if (scene.background && scene.background.dispose) scene.background.dispose();
      scene.background = sky;
      scene.fog = new THREE.Fog(look.fog, 140, 520);
      hemi.color.set(R.id === 'canyon' ? 0xfff0d8 : R.id === 'frost' ? 0xe6f2ff : 0xdfeeff);
      var rnd = rand(r * 977 + 5);

      // ground behind the cut, mountains and hills
      var gm = new Merger();
      gm.box(-260, -1, -300, 260, 0, -6, col(look.grass), 6, [3]);
      gm.box(-26, 0.01, -9.5, 30, 0.06, -6.2, mix(look.grass, 0x8a7a62, 0.55), 6);           // yard gravel
      gm.box(-40, 0.01, -15, 120, 0.07, -11.8, col(0x55555a), 6);                               // road
      for (var q = -36; q < 120; q += 5) gm.box(q, 0.07, -13.5, q + 2.4, 0.08, -13.3, col(0xe9e2c8), 6);
      var ground = new THREE.Mesh(gm.build(), M.flat); ground.receiveShadow = true; envG.add(ground);

      var mm = new Merger();
      for (var k = 0; k < 11; k++) {
        var mx = -230 + k * 46 + (rnd() - 0.5) * 20, mz = -150 - rnd() * 90, mh = 40 + rnd() * 55, mr = 38 + rnd() * 30;
        var cone = new THREE.ConeGeometry(mr, mh, 7, 3);
        mm.geo(cone, mat(mx, mh / 2 - 2, mz, 0, rnd() * 3, 0), mix(look.peak, look.hill, rnd() * 0.3));
        var cap = new THREE.ConeGeometry(mr * 0.36, mh * 0.36, 7, 1);
        mm.geo(cap, mat(mx, mh - mh * 0.18 - 1.6, mz, 0, rnd() * 3, 0), col(look.snow));
      }
      for (var h = 0; h < 9; h++) {
        var hx = -200 + h * 50 + rnd() * 20, hz = -70 - rnd() * 50, hs = 20 + rnd() * 20;
        var sph = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
        mm.geo(sph, mat(hx, -0.5, hz, 0, 0, 0, hs * 1.6, hs * 0.45, hs), mix(look.hill, look.grass, 0.3 + rnd() * 0.3));
      }
      envG.add(new THREE.Mesh(mm.build(), M.mount));

      // trees (or shrubs / snowy pines)
      var nT = quality === 'low' ? 26 : 60, trunk = new THREE.CylinderGeometry(0.18, 0.25, 1.4, 5), crown = new THREE.ConeGeometry(1.3, 3.4, 6);
      var tm = new Merger(), tcol = R.id === 'canyon' ? 0x6f8a3a : R.id === 'frost' ? 0x3f6a5a : 0x2f6a3a;
      for (var t = 0; t < nT; t++) {
        var tx = -110 + rnd() * 220, tz = -18 - rnd() * 70;
        if (tz > -26 && tx > -30 && tx < 34) continue;
        var s = 0.7 + rnd() * 0.8;
        if (R.id === 'canyon' && rnd() < 0.6) { s *= 0.5; }
        tm.geo(trunk, mat(tx, 0.7 * s, tz, 0, 0, 0, s), col(0x5a3d26));
        tm.geo(crown, mat(tx, (1.4 + 1.5) * s, tz, 0, rnd() * 3, 0, s), mix(tcol, R.id === 'frost' ? 0xffffff : 0x1a3a20, R.id === 'frost' ? 0.35 : rnd() * 0.3));
      }
      var trees = new THREE.Mesh(tm.build(), M.flat); trees.castShadow = quality === 'high'; envG.add(trees);

      // buildings: winding house, offices, warehouse
      var bm = new Merger(), wallC = R.id === 'canyon' ? 0xd9a874 : R.id === 'frost' ? 0x9fb3c6 : 0xb8865a;
      var roofC = R.id === 'canyon' ? 0x8a3c24 : R.id === 'frost' ? 0x3c4c66 : 0x6b3a2a;
      house(bm, -21, -8, 7, 6, 4.2, col(wallC), roofC, 1.6, {});                     // winding house
      house(bm, -31, -9, 6, 5, 3.4, mix(wallC, 0xffffff, 0.25), roofC, 1.2, { lit: true });   // office
      house(bm, 14.5, -10, 11, 8, 5.6, col(0x8c8f93), 0x4d5560, 4.2, { flat: false }); // warehouse
      bm.box(8.8, 0, -6.4, 20.2, 0.6, -5.6, col(0x6d6a66), 3);                         // loading dock
      bm.box(-18.5, 0.6, -5.4, -11, 0.9, -5.0, col(0x444444), 3);                       // cable tray
      var bld = new THREE.Mesh(bm.build(), M.flat); bld.castShadow = quality === 'high'; bld.receiveShadow = true; envG.add(bld);

      // trucks parked and moving
      for (var tk = 0; tk < 2; tk++) {
        var tg = truck(R); tg.position.set(24 + tk * 9, 0, -13.4); Object.assign(tg.userData, { x: 24 + tk * 9, v: 0, t: rnd() * 10, load: 0 });
        envG.add(tg); trucks.push(tg);
      }
      // clouds
      if (quality !== 'low') for (var cl = 0; cl < 7; cl++) {
        var cg = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
        for (var b = 0; b < 4; b++) { var sp = new THREE.Mesh(new THREE.IcosahedronGeometry(3 + rnd() * 3, 1), cm); sp.position.set(b * 4 - 6, rnd() * 1.5, rnd() * 2); sp.scale.y = 0.55; cg.add(sp); }
        cg.position.set(-150 + rnd() * 300, 38 + rnd() * 26, -90 - rnd() * 80); cg.userData.v = 0.6 + rnd() * 0.8;
        envG.add(cg); clouds.push(cg);
      }
      sun.castShadow = quality === 'high'; renderer.shadowMap.enabled = quality === 'high';
    }
    function truck(R) {
      var g = new THREE.Group(), tm = new Merger(), body = R.id === 'canyon' ? 0xd8462b : R.id === 'frost' ? 0x2b6cc4 : 0xe8a923;
      tm.box(-2.6, 0.6, -1.1, 0.6, 2.4, 1.1, col(0x5a5f66), 3);       // bed
      tm.box(0.8, 0.6, -1.1, 2.8, 2.8, 1.1, col(body), 3);            // cab
      tm.box(1.6, 1.8, 1.1, 2.7, 2.6, 1.14, col(0x2b3a48), 3);        // window
      var wheel = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10);
      [-1.8, 0, 2].forEach(function (x) { tm.geo(wheel, mat(x, 0.5, 1.05, Math.PI / 2, 0, 0), col(0x222222)); tm.geo(wheel, mat(x, 0.5, -1.05, Math.PI / 2, 0, 0), col(0x222222)); });
      var m = new THREE.Mesh(tm.build(), M.flat); m.castShadow = quality === 'high'; g.add(m);
      var load = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 2), M.ore); load.position.set(-1, 2.5, 0); load.visible = false; g.add(load); g.userData.loadMesh = load;
      return g;
    }

    // ---------------------------------------------------------------- the mine (rebuilt when shafts open)
    var mineState = { open: -1, n: 0, lift: -1, yard: -1, tiers: '', twist: null };
    var cage = null, cageCargo = null, cageGold = null, cable = null, pile = null, barsMesh = null, rackMesh = null, rackOre = null, smeltGlow = null;
    var fills = null, fullLamps = null, deposits = [], glowPts = null, hits = [];
    var covers = {};   // excavation covers per shaft
    function rockColor(i, n, f) {
      var t = Math.min(1, (i + 1) / Math.max(4, n)), a = t < 0.5 ? mix(look.rock[0], look.rock[1], t * 2) : mix(look.rock[1], look.rock[2], (t - 0.5) * 2);
      var band = (i % 2) ? 0.94 : 1.04; a.multiplyScalar(band);
      if (f === 4) a.multiplyScalar(1.08);           // the cut face a touch brighter
      return a;
    }
    function buildMine(r, core) {
      Object.keys(covers).forEach(function (k) { mineG.remove(covers[k].mesh); });   // keep running excavations
      clear(mineG); hits = []; deposits = [];
      var R = core.D.REGIONS[r], Mn = core.S.mines[r], n = R.ores.length, open = Mn.shafts.length;
      var excav = Object.keys(covers).map(Number);
      var rm = new Merger(), gr = col(look.grass), dirt = mix(look.rock[0], 0x6b4a2c, 0.4);
      var grassTop = function (base) { return function (f) { return f === 2 ? gr : f === 4 ? base.clone().multiplyScalar(1.08) : base; }; };
      var deepest = open - 1, bottom = floorY(n - 1) - 34;
      // band above tunnel i (and the topsoil above tunnel 0)
      for (var i = 0; i < n; i++) {
        var top = i === 0 ? 0 : floorY(i - 1), bot = floorY(i) + TH;
        var c = rockColor(i, n, 0), cf = function (base, i0) { return function (f) { return f === 2 && i0 === 0 ? gr : f === 4 ? base.clone().multiplyScalar(1.06) : base; }; }(c, i);
        if (i <= deepest) { rm.box(-XW, bot, -8, LX0, top, 0, cf); rm.box(LX1, bot, -8, XW, top, 0, cf); if (i > 0) rm.box(LX0, bot, -8, LX1, top, ZB, rockColor(i, n, 0).multiplyScalar(0.45)); }
        else rm.box(-XW, bot, -8, XW, top, 0, cf);
        if (i === 0) rm.box(-XW, -0.9, -8, XW, 0, 0, grassTop(dirt), 6, [3]);   // a darker topsoil strip under the grass
        // tunnel row
        var y0 = floorY(i), y1 = y0 + TH, cr = rockColor(i, n, 0).multiplyScalar(0.92), back = rockColor(i, n, 0).multiplyScalar(0.62);
        var crf = function (base) { return function (f) { return f === 4 ? base.clone().multiplyScalar(1.06) : base; }; }(cr);
        if (i <= deepest) {
          rm.box(-XW, y0, -8, LX0, y1, 0, crf); rm.box(TX1, y0, -8, XW, y1, 0, crf);
          rm.box(LX0, y0, -8, TX1, y1, ZB, back);                                  // back wall of tunnel and lift
        } else rm.box(-XW, y0, -8, XW, y1, 0, crf);
      }
      rm.box(-XW, bottom, -8, XW, floorY(n - 1), 0, function (f) { return f === 4 ? rockColor(n, n, 0).multiplyScalar(0.9) : rockColor(n, n, 0).multiplyScalar(0.8); });
      // lift column above the top tunnel: back wall up to the surface
      if (open > 0) rm.box(LX0, floorY(0) + TH, -8, LX1, 0, ZB, rockColor(0, n, 0).multiplyScalar(0.45));
      var rock = new THREE.Mesh(rm.build(), M.rock); rock.receiveShadow = quality === 'high'; mineG.add(rock);

      // tunnels: floors, rails, supports, lamps, bins, deposits
      var sm = new Merger(), mt = new Merger(), lm = new Merger(), glowP = [], glowC = [];
      var woodC = col(0x7a5230), steelC = col(0x6f7a85), techC = col(0x3a4658);
      for (var s = 0; s < open; s++) {
        var y = floorY(s), e = era(s), sup = e === 0 ? woodC : e === 1 ? steelC : techC, L = Mn.shafts[s].L;
        sm.box(LX1, y, -3.8, TX1, y + 0.1, -0.1, e === 0 ? col(0x6a4b30) : e === 1 ? col(0x55585c) : col(0x2f3542), 3);   // floor boards / plates
        mt.box(LX1, y + 0.1, -2.75, FACE, y + 0.2, -2.6, col(0x9a9fa6), 3); mt.box(LX1, y + 0.1, -1.6, FACE, y + 0.2, -1.45, col(0x9a9fa6), 3);
        for (var bx = -5; bx < FACE; bx += 4.6) {
          var pw = e === 0 ? 0.32 : 0.24;
          sm.box(bx - pw / 2, y + 0.1, -3.9, bx + pw / 2, y + TH, -3.5, sup, 3);
          sm.box(bx - pw / 2, y + 0.1, -0.45, bx + pw / 2, y + TH, -0.15, sup, 3);
          sm.box(bx - pw / 2 - 0.05, y + TH - 0.35, -3.9, bx + pw / 2 + 0.05, y + TH, -0.15, sup, 3);
          var lc = e === 0 ? col(0xffc46a) : e === 1 ? col(0xfff2d8) : col(0x8ef0ff);
          if (e === 2) lm.box(bx - 0.06, y + 0.4, -0.13, bx + 0.06, y + TH - 0.5, -0.1, col(0x58d8ff), 3);
          lm.box(bx - 0.18, y + TH - 0.62, -2.2, bx + 0.18, y + TH - 0.35, -1.8, lc, 3);
          glowP.push(bx, y + TH - 0.75, -1.4); glowC.push(lc.r * 0.42, lc.g * 0.36, lc.b * 0.3);
        }
        // bin next to the lift: bigger at levels 50 and 200
        var bs = L >= 200 ? 1.35 : L >= 50 ? 1.18 : 1, bw = 2.0 * bs, bh = 1.5 * bs;
        var binC = e === 0 ? col(0x6b4a2e) : col(0x59606a);
        mt.box(BINX - bw / 2, y + 0.1, -3.2, BINX + bw / 2, y + 0.25, -0.8, binC, 3);
        mt.box(BINX - bw / 2, y + 0.1, -3.2, BINX - bw / 2 + 0.12, y + bh, -0.8, binC, 3);
        mt.box(BINX + bw / 2 - 0.12, y + 0.1, -3.2, BINX + bw / 2, y + bh, -0.8, binC, 3);
        mt.box(BINX - bw / 2, y + 0.1, -0.92, BINX + bw / 2, y + bh * 0.55, -0.8, binC.clone().multiplyScalar(1.15), 3);
        // a mine cart on the rails, a spill of ore at the face, and (steel era on) a pipe along the ceiling
        var cx = 3.2 + (s % 3) * 2.4, cartC = e === 0 ? col(0x6d5a44) : col(0x7d858e);
        mt.box(cx - 0.9, y + 0.45, -2.9, cx + 0.9, y + 1.2, -1.3, cartC, 3);
        mt.box(cx - 1.0, y + 1.1, -3.0, cx + 1.0, y + 1.22, -1.2, cartC.clone().multiplyScalar(0.8), 3);
        [-0.55, 0.55].forEach(function (dx) { mt.geo(new THREE.CylinderGeometry(0.24, 0.24, 1.9, 10), mat(cx + dx, y + 0.42, -2.1, Math.PI / 2, 0, 0), col(0x333333)); });
        if (e > 0) mt.geo(new THREE.CylinderGeometry(0.09, 0.09, TX1 - LX1, 6), mat((LX1 + TX1) / 2, y + TH - 0.2, -3.75, 0, 0, Math.PI / 2), e === 2 ? col(0x58d8ff) : col(0xb8462c));
        // landing between the lift and the tunnel
        mt.box(LX1 - 0.3, y, -3.6, LX1 + 0.6, y + 0.12, -0.4, col(0x77706a), 3);
        hits.push({ kind: 'shaft', i: s, x0: LX1, x1: TX1, y0: y, y1: y + TH });
      }
      // lift guide rails, from the headframe top to the deepest landing
      if (open > 0) {
        var ry = floorY(deepest);
        mt.box(LX0 + 0.15, ry, -3.7, LX0 + 0.4, 10, -3.45, col(0x8a8f96), 3); mt.box(LX1 - 0.4, ry, -3.7, LX1 - 0.15, 10, -3.45, col(0x8a8f96), 3);
        mt.box(LX0 + 0.15, ry, -0.55, LX0 + 0.4, 10, -0.3, col(0x8a8f96), 3); mt.box(LX1 - 0.4, ry, -0.55, LX1 - 0.15, 10, -0.3, col(0x8a8f96), 3);
      }
      // headframe: wood, then steel (lift 50), then a modern tower (lift 200)
      var lt = Mn.lift.L >= 200 ? 2 : Mn.lift.L >= 50 ? 1 : 0, hc = lt === 0 ? col(0x7a5230) : lt === 1 ? col(0xa8382c) : col(0xd8dde2);
      [[-2.1, -3.7], [2.1, -3.7], [-2.1, -0.3], [2.1, -0.3]].forEach(function (p) { sm.box(LC + p[0] - 0.22, 0, p[1] - 0.22, LC + p[0] + 0.22, 10, p[1] + 0.22, hc, 3); });
      for (var hy = 2.2; hy < 10; hy += 2.6) {
        sm.box(LC - 2.3, hy, -3.9, LC + 2.3, hy + 0.25, -3.5, hc, 3); sm.box(LC - 2.3, hy, -0.5, LC + 2.3, hy + 0.25, -0.1, hc, 3);
        var brace = new THREE.BoxGeometry(0.18, 4.4, 0.18);
        if (hy + 2.6 < 10.2) { sm.geo(brace, mat(LC, hy + 1.3, -0.3, 0, 0, 1.0), hc); sm.geo(brace, mat(LC, hy + 1.3, -3.7, 0, 0, -1.0), hc); }
      }
      sm.box(LC - 2.6, 10, -4, LC + 2.6, 10.4, 0, hc.clone().multiplyScalar(0.8), 3);
      if (lt === 2) sm.box(LC - 2.4, 10.4, -3.8, LC + 2.4, 12.4, -0.2, col(0x9aa4ad), 3);   // machine house on top
      // collar of the shaft at the surface
      sm.box(LC - 2.6, 0, -4.1, LC - 2, 0.7, 0.1, col(0x7c7c80), 3); sm.box(LC + 2, 0, -4.1, LC + 2.6, 0.7, 0.1, col(0x7c7c80), 3);
      // chute from the shaft top to the pile, and the warehouse path
      var chute = new THREE.BoxGeometry(5.2, 0.15, 1.6); mt.geo(chute, mat(-7, 1.6, -2, 0, 0, -0.32), col(0x7d756c));
      mineG.add(new THREE.Mesh(sm.build(), M.flat)); mineG.add(new THREE.Mesh(mt.build(), M.metal)); mineG.add(new THREE.Mesh(lm.build(), M.lamp));
      // lamp glows
      if (glowP.length) {
        var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowP, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(glowC, 3));
        glowPts = new THREE.Points(gg, M.glow); mineG.add(glowPts);
      }
      // ore deposits (all shafts, open or not: the closed ones are hidden in the rock until dug)
      buildDeposits(r, core, open);
      // the sheave wheel
      sheaveGroup = new THREE.Group(); sheaveGroup.position.set(LC, lt === 2 ? 13 : 11.3, -2);
      var wheel = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 6, 20), M.shiny); wheel.material = M.shiny; sheaveGroup.add(wheel);
      for (var sk = 0; sk < 3; sk++) { var spk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.1), M.shiny); spk.rotation.z = sk * Math.PI / 3; sheaveGroup.add(spk); }
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.3, lt === 2 ? 2.6 : 1.2, 0.3), M.shiny); post.position.y = lt === 2 ? -1.3 : -0.6; sheaveGroup.add(post);
      mineG.add(sheaveGroup); sheave = wheel.parent;
      // cable from the sheave to the winding house (static) and down to the cage (moved each frame)
      var wire = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6, metalness: 0.6 });
      var hy2 = sheaveGroup.position.y, dx = -18 - (LC - 1.3), dy = 3.8 - hy2, len = Math.sqrt(dx * dx + dy * dy);
      var w2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.07), wire); w2.position.set((LC - 1.3 - 18) / 2, (hy2 + 3.8) / 2, -2); w2.rotation.z = Math.atan2(dy, dx); mineG.add(w2);
      cable = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), wire); mineG.add(cable);
      // cage
      buildCage(Mn.lift.L);
      // bins' ore fill and "full" lamps
      fills = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.ore, 15); fills.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mineG.add(fills);
      fullLamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b2e, toneMapped: false }), 15); mineG.add(fullLamps);
      for (var f = 0; f < 15; f++) { fills.setMatrixAt(f, mat(0, -9999, 0)); fullLamps.setMatrixAt(f, mat(0, -9999, 0)); }
      // surface pile (cone), bars, smelter or thaw racks
      pile = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2, 10, 1, false), M.ore); pile.position.set(PILEX, 0, -2.4); pile.castShadow = quality === 'high'; mineG.add(pile);
      var twist = R.twist, xm = new Merger();
      if (twist === 'smelter') {
        house(xm, 3.2, -5.4, 4.6, 3.6, 3.4, col(0x8a6a52), 0x5a3a2a, 1.4, {});
        xm.box(4.4, 3.4, -6.4, 5.4, 8.5, -5.4, col(0x6a5a52), 3);                          // chimney
        xm.box(1.6, 0.4, -3.5, 4.8, 1.2, -3.3, col(0xff7a2a), 3);                          // furnace mouth
        smeltGlow = new THREE.PointLight(0xff7a2a, 0.8, 9); smeltGlow.position.set(3.2, 1.6, -2.5); mineG.add(smeltGlow);
        chimneys.push(new THREE.Vector3(4.9, 8.6, -5.9));
        barsMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.28, 0.36), M.gold, 48); barsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mineG.add(barsMesh);
        hits.push({ kind: 'smelt', x0: 0.5, x1: 6, y0: 0, y1: 8 });
      } else if (twist === 'thaw') {
        for (var rk = 0; rk < 3; rk++) {
          var rx = -1.2 + rk * 2.1;
          xm.box(rx - 0.9, 0, -3.6, rx - 0.75, 2.6, -0.8, col(0x5d6670), 3); xm.box(rx + 0.75, 0, -3.6, rx + 0.9, 2.6, -0.8, col(0x5d6670), 3);
          [0.7, 1.5, 2.3].forEach(function (yy) { xm.box(rx - 0.9, yy, -3.6, rx + 0.9, yy + 0.1, -0.8, col(0x7a838c), 3); });
          xm.box(rx - 0.8, 0.15, -3.5, rx + 0.8, 0.35, -0.9, col(0xff6a2a), 3);         // heater bar
        }
        pile.position.x = 6;
        smeltGlow = new THREE.PointLight(0xff6a2a, 0.7, 8); smeltGlow.position.set(1, 1.2, -0.5); mineG.add(smeltGlow);
        rackOre = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.5, 2.3), M.ore, 9); rackOre.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mineG.add(rackOre);
        hits.push({ kind: 'rack', x0: -2.3, x1: 3.2, y0: 0, y1: 3 });
      }
      if (xm.v) { var xmesh = new THREE.Mesh(xm.build(), M.flat); xmesh.castShadow = quality === 'high'; mineG.add(xmesh); }
      // warehouse extensions by level: a second bay (25), a silo (100)
      var wm = new Merger();
      if (Mn.yard.L >= 25) house(wm, 25, -10, 7, 7, 4.6, col(0x9a9da2), 0x4d5560, 3, {});
      if (Mn.yard.L >= 100) { var silo = new THREE.CylinderGeometry(2, 2, 9, 12); wm.geo(silo, mat(31, 4.5, -10), col(0xc8ccd2)); wm.geo(new THREE.ConeGeometry(2.1, 1.4, 12), mat(31, 9.7, -10), col(0x8a9096)); }
      if (wm.v) { var wmesh = new THREE.Mesh(wm.build(), M.flat); wmesh.castShadow = quality === 'high'; mineG.add(wmesh); }
      hits.push({ kind: 'lift', x0: LX0 - 1.5, x1: LX1 + 0.2, y0: floorY(Math.max(0, deepest)), y1: 13.5 });
      hits.push({ kind: 'yard', x0: twist === 'thaw' ? 3.5 : PILEX - 3, x1: 21, y0: 0, y1: 8 });
      var nx = open < n ? open : -1;
      if (nx >= 0) hits.push({ kind: 'dig', i: nx, x0: LX1, x1: TX1, y0: floorY(nx), y1: floorY(nx) + TH });
      // excavation covers that are still running
      excav.forEach(function (i) { if (covers[i]) mineG.add(covers[i].mesh); });
      mineState.open = open; mineState.n = n;
    }
    function buildCage(L) {
      var tier = L >= 100 ? 2 : L >= 25 ? 1 : 0, w = 2.8 + tier * 0.3, h = 2.5 + tier * 0.25;
      cage = new THREE.Group(); var cm = new Merger(), fc = tier === 2 ? col(0x6f7d8c) : tier === 1 ? col(0x8a6f3a) : col(0x7a5a38);
      cm.box(-w / 2, 0, -1.4, w / 2, 0.18, 1.4, fc, 3); cm.box(-w / 2, h, -1.4, w / 2, h + 0.16, 1.4, fc, 3);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { cm.box(p[0] * w / 2 - 0.09, 0, p[1] * 1.3 - 0.09, p[0] * w / 2 + 0.09, h, p[1] * 1.3 + 0.09, fc, 3); });
      cm.box(-w / 2, h * 0.5, 1.25, w / 2, h * 0.5 + 0.1, 1.35, fc, 3);
      cage.add(new THREE.Mesh(cm.build(), M.metal));
      cageCargo = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 1, 2.2), M.ore); cageCargo.position.y = 0.18; cage.add(cageCargo);
      // gold trim (the lift perk): a crown and gold edges, only visible when it's on
      var gm = new Merger(), gc = col(0xffffff);
      gm.box(-w / 2 - 0.08, h + 0.16, -1.48, w / 2 + 0.08, h + 0.3, 1.48, gc, 3);
      gm.box(-w / 2 - 0.08, -0.06, -1.48, w / 2 + 0.08, 0.06, 1.48, gc, 3);
      [[-1, 1], [1, 1]].forEach(function (p) { gm.box(p[0] * w / 2 - 0.12, 0, p[1] * 1.35 - 0.05, p[0] * w / 2 + 0.12, h, p[1] * 1.35 + 0.1, gc, 3); });
      for (var k = -2; k <= 2; k++) gm.geo(new THREE.ConeGeometry(0.12, 0.45, 4), mat(k * w / 5, h + 0.5, 1.3), gc);
      cageGold = new THREE.Mesh(gm.build(), M.gold); cageGold.visible = false; cage.add(cageGold);
      cage.position.set(LC, 0, -2); cage.userData.tier = tier; cage.userData.h = h;
      mineG.add(cage);
    }
    var depMeshes = null;
    function buildDeposits(r, core, open) {
      var R = core.D.REGIONS[r], n = R.ores.length, rnd = rand(r * 31 + 3);
      var lump = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 0), M.ore, n * 28);
      var vein = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.14, 0.22), M.vein, n * 28);
      var crys = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 1.15, 5), M.crystal, n * 28);
      var counts = [0, 0, 0], gp = [], gc = [];
      for (var i = 0; i < Math.min(n, open + 1); i++) {
        var ore = core.D.ORES[R.ores[i]], y = floorY(i), c = col(ore.color), list = ore.kind === 'lump' ? lump : ore.kind === 'vein' ? vein : crys, k = ore.kind === 'lump' ? 0 : ore.kind === 'vein' ? 1 : 2;
        for (var j = 0; j < 16; j++) {
          var px = FACE + 0.4 + rnd() * 2.2, py = y + 0.3 + rnd() * (TH - 0.6), pz = -3.6 + rnd() * 3.2, s = 0.7 + rnd() * 0.7;
          if (j < 5) { px = FACE - 0.4 + rnd() * 1.2; py = y + 0.25 + rnd() * 0.4; }   // a few on the floor at the face
          var m = ore.kind === 'vein' ? mat(px - 0.2, py, pz, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 1.4, s) : ore.kind === 'crystal' ? mat(px, py, pz, (rnd() - 0.5) * 1.3, rnd() * 3, (rnd() - 0.5) * 1.3 + 0.4, s) : mat(px, py, pz, rnd() * 3, rnd() * 3, 0, s);
          list.setMatrixAt(counts[k], m); list.setColorAt(counts[k], c.clone().multiplyScalar(0.8 + rnd() * 0.4)); counts[k]++;
        }
        for (var w = 0; w < 12; w++) {   // flecks of the ore in the tunnel walls
          var fx = -5 + rnd() * (FACE - 4), fy = y + 0.6 + rnd() * (TH - 1), fm = ore.kind === 'vein' ? mat(fx, fy, -3.95, 0, 0, (rnd() - 0.5) * 1.2, 0.5 + rnd() * 0.5, 0.8, 0.3) : mat(fx, fy, -3.95, rnd() * 3, rnd() * 3, 0, 0.35 + rnd() * 0.3);
          list.setMatrixAt(counts[k], fm); list.setColorAt(counts[k], c.clone().multiplyScalar(0.75 + rnd() * 0.3)); counts[k]++;
        }
        if (ore.glow > 0.05) { gp.push(FACE + 1.2, y + TH / 2, -1.2); gc.push(c.r * ore.glow * 0.8, c.g * ore.glow * 0.8, c.b * ore.glow * 0.8); }
        // the rock face itself, tinted by the ore
        deposits.push({ i: i, c: c });
      }
      [lump, vein, crys].forEach(function (im, k) { im.count = counts[k]; if (im.instanceColor) im.instanceColor.needsUpdate = true; mineG.add(im); });
      if (gp.length) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); var pts = new THREE.Points(g, M.glow.clone()); pts.material.size = 7; mineG.add(pts); }
      depMeshes = [lump, vein, crys];
    }

    // ---------------------------------------------------------------- people (instanced body parts)
    var parts = {};
    (function () {
      function im(name, geo, mtl, n) { var m = new THREE.InstancedMesh(geo, mtl, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; dynG.add(m); parts[name] = m; m.count = 0; m.setColorAt(0, col(0xffffff)); }
      im('leg', new THREE.BoxGeometry(0.22, 0.8, 0.26), M.body, MAXF * 2);
      im('torso', new THREE.BoxGeometry(0.56, 0.64, 0.34), M.body, MAXF);
      im('head', new THREE.SphereGeometry(0.2, 10, 8), M.body, MAXF);
      im('hat', new THREE.SphereGeometry(0.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.body, MAXF);
      im('arm', new THREE.BoxGeometry(0.16, 0.6, 0.18), M.body, MAXF * 2);
      var pk = new Merger(); pk.box(-0.035, -0.85, -0.035, 0.035, 0, 0.035, col(0x8a6a44)); pk.geo(new THREE.ConeGeometry(0.06, 0.75, 4), mat(0, -0.85, 0, Math.PI / 2, 0, 0), col(0xb8bcc2));
      im('pick', pk.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.4 }), MAXF);
      var dr = new Merger(); dr.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), mat(0, -0.25, 0), col(0xffffff)); dr.geo(new THREE.ConeGeometry(0.1, 0.5, 8), mat(0, -0.75, 0, Math.PI, 0, 0), col(0xd0d4da));
      im('drill', dr.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.5 }), MAXF);
      im('chunk', new THREE.DodecahedronGeometry(0.22, 0), M.ore, MAXF);
    })();
    var MR = new THREE.Matrix4(), ML = new THREE.Matrix4(), MW = new THREE.Matrix4(), cTmp = new THREE.Color();
    var cnt = {};
    function resetParts() { for (var k in parts) cnt[k] = 0; }
    function put(name, root, jx, jy, jz, ax, ox, oy, oz, c, sc) {
      var m = parts[name], k = cnt[name]; if (k >= m.instanceMatrix.count) return;
      var cs = Math.cos(ax), sn = Math.sin(ax);
      ML.makeRotationX(ax);
      if (sc) ML.scale(V.set(sc, sc, sc));
      ML.setPosition(jx + ox, jy + oy * cs - oz * sn, jz + oy * sn + oz * cs);
      MW.multiplyMatrices(root, ML);
      m.setMatrixAt(k, MW); if (c) m.setColorAt(k, c);
      cnt[name] = k + 1;
    }
    var PAL = {
      skin: [col(0xe8b58c), col(0xc68a5e), col(0x8d5a3b), col(0xf1c7a0)],
      shirt: [col(0x2f6db5), col(0xd06a2a), col(0x3f8a4a), col(0x6a4aa0), col(0xb5402f)],
      pants: col(0x3a4250), helmet: col(0xf2c230), mgrShirt: col(0xf4f1ea), mgrTie: col(0x203a6a), mgrHat: col(0x2a2a2a),
      robot: col(0xb9c2cc), robotHead: col(0x5fd0ff), white: col(0xffffff), ore: col(0x888888)
    };
    // a figure: { x, y, z, face (1 right, -1 left), walk (phase or -1), swing (0..1 tool swing or -1), carry (Color or null),
    //   tool ('pick'|'drill'|null), toolScale, kind ('miner'|'worker'|'mgr'|'robot'), seed }
    function drawFigure(f) {
      var yaw = f.face > 0 ? Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45, s = f.scale || 1;
      var bob = f.walk >= 0 ? Math.abs(Math.sin(f.walk * Math.PI * 2)) * 0.06 : 0;
      E.set(0, yaw, 0); Q.setFromEuler(E); MR.compose(V.set(f.x, f.y + bob, f.z), Q, new THREE.Vector3(s, s, s));
      var robot = f.kind === 'robot', mg = f.kind === 'mgr', sd = f.seed || 0;
      var skin = robot ? PAL.robot : PAL.skin[sd % 4], shirt = robot ? PAL.robot : mg ? PAL.mgrShirt : f.kind === 'worker' ? col(0xe07b28) : PAL.shirt[sd % 5];
      var pants = robot ? PAL.robot : mg ? PAL.mgrTie : PAL.pants;
      var lw = f.walk >= 0 ? Math.sin(f.walk * Math.PI * 2) * 0.65 : 0;
      put('leg', MR, -0.13, 0.8, 0, lw, 0, -0.4, 0, pants); put('leg', MR, 0.13, 0.8, 0, -lw, 0, -0.4, 0, pants);
      put('torso', MR, 0, 1.12, 0, 0, 0, 0, 0, shirt);
      put('head', MR, 0, 1.62, 0, 0, 0, 0, 0, robot ? PAL.robotHead : skin);
      put('hat', MR, 0, 1.7, 0, 0, 0, 0, 0, robot ? PAL.robot : mg ? PAL.mgrHat : f.kind === 'worker' ? col(0xf4f4f4) : PAL.helmet);
      var la, ra;
      if (f.carry) { la = ra = -1.05; }
      else if (f.swing >= 0) { var sw = f.tool === 'drill' ? -1.45 + Math.sin(f.swing * 40) * 0.04 : -2.7 + Math.pow(Math.sin(f.swing * Math.PI), 2) * 1.9; ra = sw; la = f.tool === 'drill' ? -1.4 : sw * 0.7; }
      else if (f.walk >= 0) { la = lw * 0.8; ra = -lw * 0.8; }
      else { la = -0.1; ra = mg ? -0.5 : 0.1; }
      put('arm', MR, -0.37, 1.38, 0, la, 0, -0.28, 0, shirt); put('arm', MR, 0.37, 1.38, 0, ra, 0, -0.28, 0, shirt);
      if (f.tool && !f.carry) {
        // the tool hangs from the right hand: arm transform, then down the arm
        var cs = Math.cos(ra), sn = Math.sin(ra);
        var hx = 0.37, hy = 1.38 + (-0.56) * cs, hz = (-0.56) * sn;
        put(f.tool, MR, hx, hy, hz, ra + (f.tool === 'pick' ? 0.25 : 0), 0, 0, 0, f.tool === 'drill' ? (f.toolCol || col(0xf2c230)) : null, f.toolScale || 1);
      }
      if (f.carry) put('chunk', MR, 0, 1.0, 0.36, 0.4, 0, 0, 0, f.carry, f.carryScale || 1);
    }
    function flushParts() {
      for (var k in parts) { var m = parts[k]; m.count = cnt[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    }

    // ---------------------------------------------------------------- particles
    var PN = 700, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pAdd = new Uint8Array(PN), pBase = new Float32Array(PN * 3);
    var sparkGeo = new THREE.BufferGeometry(), dustGeo = new THREE.BufferGeometry();
    var sPos = new Float32Array(PN * 3), sCol = new Float32Array(PN * 3), dPos = new Float32Array(PN * 3), dCol = new Float32Array(PN * 3);
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3)); dustGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    var sparks = new THREE.Points(sparkGeo, M.spark), dust = new THREE.Points(dustGeo, M.dust); sparks.frustumCulled = dust.frustumCulled = false;
    dynG.add(sparks); dynG.add(dust);
    var pNext = 0;
    function emit(x, y, z, vx, vy, vz, life, c, add) {
      var i = pNext; pNext = (pNext + 1) % PN;
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
      pLife[i] = life; pMax[i] = life; pAdd[i] = add ? 1 : 0; pBase[i * 3] = c.r; pBase[i * 3 + 1] = c.g; pBase[i * 3 + 2] = c.b;
    }
    W.burst = function (kind, x, y, z, c, n) {
      var r = Math.random, many = quality === 'low' ? 0.5 : 1;
      n = Math.round((n || 10) * many);
      for (var k = 0; k < n; k++) {
        if (kind === 'spark') emit(x, y, z, (r() - 0.5) * 3, r() * 3, (r() - 0.2) * 2, 0.4 + r() * 0.3, c || col(0xffd27a), true);
        else if (kind === 'dust') emit(x + (r() - 0.5), y + r() * 0.6, z + (r() - 0.5), (r() - 0.5) * 1.6, 0.3 + r() * 0.9, (r() - 0.5) * 0.8, 0.8 + r() * 0.9, c || mix(look.rock[0], 0xbba58a, 0.5), false);
        else if (kind === 'coin') emit(x + (r() - 0.5) * 0.6, y, z, (r() - 0.5) * 2, 3 + r() * 2, 0.5, 0.8, col(0xffd34a), true);
        else if (kind === 'smoke') emit(x + (r() - 0.5) * 0.4, y, z, 0.2 + r() * 0.3, 1 + r() * 0.6, (r() - 0.5) * 0.3, 2.5 + r(), col(0x8a8580), false);
        else if (kind === 'rare') emit(x, y, z, (r() - 0.5) * 4, 1 + r() * 4, (r() - 0.5) * 2, 1 + r() * 0.6, c || col(0xaef0ff), true);
      }
    };
    function stepParticles(dt) {
      for (var i = 0; i < PN; i++) {
        var o = i * 3;
        if (pLife[i] > 0) {
          pLife[i] -= dt;
          var g = pAdd[i] ? -6 : 0.4;
          pVel[o + 1] += g * dt * (pAdd[i] ? 1 : 0.2);
          pPos[o] += pVel[o] * dt; pPos[o + 1] += pVel[o + 1] * dt; pPos[o + 2] += pVel[o + 2] * dt;
          var a = Math.max(0, pLife[i] / pMax[i]);
          if (pAdd[i]) { sPos[o] = pPos[o]; sPos[o + 1] = pPos[o + 1]; sPos[o + 2] = pPos[o + 2]; sCol[o] = pBase[o] * a; sCol[o + 1] = pBase[o + 1] * a; sCol[o + 2] = pBase[o + 2] * a; dPos[o + 1] = -9999; }
          else { dPos[o] = pPos[o]; dPos[o + 1] = pPos[o + 1]; dPos[o + 2] = pPos[o + 2]; dCol[o] = pBase[o]; dCol[o + 1] = pBase[o + 1]; dCol[o + 2] = pBase[o + 2]; sPos[o + 1] = -9999; if (a < 0.15) dPos[o + 1] = -9999; }
        } else { sPos[o + 1] = -9999; dPos[o + 1] = -9999; }
      }
      sparkGeo.attributes.position.needsUpdate = true; sparkGeo.attributes.color.needsUpdate = true;
      dustGeo.attributes.position.needsUpdate = true; dustGeo.attributes.color.needsUpdate = true;
    }

    // ---------------------------------------------------------------- excavation
    W.excavate = function (i) {
      var y = floorY(i), mesh = new THREE.Mesh(new THREE.BoxGeometry(1, TH, 8.05), M.rock.clone());
      mesh.material.vertexColors = false; mesh.material.color = rockColor(i, mineState.n || 10, 4).multiplyScalar(0.95);
      covers[i] = { mesh: mesh, t: 0, dur: 2.6, y: y };
      mineG.add(mesh); placeCover(covers[i]);
    };
    function placeCover(cv) {
      var p = Math.min(1, cv.t / cv.dur), x0 = LX0 + (TX1 - LX0) * p * p * (3 - 2 * p), w = Math.max(0.001, TX1 - x0);
      cv.mesh.scale.x = w; cv.mesh.position.set(x0 + w / 2, cv.y + TH / 2, -3.98);
      cv.edge = x0;
    }

    // ---------------------------------------------------------------- camera
    function fitDist() {   // distance that shows the lift and the whole tunnel across the screen
      var a = camera.aspect, half = Math.tan(camera.fov * Math.PI / 360);
      var wantW = a < 0.8 ? 31 : 44, wantH = 22;
      return Math.max(wantW / 2 / (half * a), wantH / 2 / half);
    }
    W.fitDist = fitDist;
    W.limits = function (deepest) {
      var c = W.cam;
      c.minY = floorY(deepest + 1) + 1;   // one locked shaft below the deepest open one
      c.maxY = 7;
      c.tdist = Math.max(14, Math.min(fitDist() * 1.9, c.tdist));
      c.ty = Math.max(c.minY, Math.min(c.maxY, c.ty));
      c.tx = Math.max(-12, Math.min(14, c.tx));
      c.tyaw = Math.max(-0.28, Math.min(0.28, c.tyaw));
    };
    function placeCamera(dt) {
      var c = W.cam, k = 1 - Math.exp(-dt * 9);
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.dist += (c.tdist - c.dist) * k; c.yaw += (c.tyaw - c.yaw) * k;
      var lift = c.y > -2 ? 0.07 : 0.03;
      camera.position.set(c.x + Math.sin(c.yaw) * c.dist, c.y + c.dist * lift, Math.cos(c.yaw) * c.dist);
      camera.lookAt(c.x, c.y, -2);
    }

    // ---------------------------------------------------------------- sync with the economy each frame
    var time = 0, lastPhase = {}, lastSellT = -9;
    W.resize = function (w, h) {
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      var dpr = window.devicePixelRatio || 1;
      renderer.setPixelRatio(Math.min(dpr, quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2));
    };
    W.setQuality = function (q, core) { quality = q; W.resize(canvas.clientWidth || 1, canvas.clientHeight || 1); if (cur.r >= 0 && core) { var r = cur.r; cur.r = -1; W.setMine(r, core); } };
    W.setMine = function (r, core) {
      var R = core.D.REGIONS[r];
      if (cur.r !== r) { buildEnv(r, R); covers = {}; }
      cur.r = r;
      buildMine(r, core);
      mineState.sig = sig(r, core);
    };
    function sig(r, core) {   // what needs a rebuild when it changes
      var Mn = core.S.mines[r];
      return Mn.shafts.length + '|' + Mn.shafts.map(function (s) { return s.L >= 200 ? 2 : s.L >= 50 ? 1 : 0; }).join('') + '|' + (Mn.lift.L >= 200 ? 2 : Mn.lift.L >= 100 ? 1.5 : Mn.lift.L >= 50 ? 1 : Mn.lift.L >= 25 ? 0.5 : 0) + '|' + (Mn.yard.L >= 100 ? 2 : Mn.yard.L >= 25 ? 1 : 0) + '|' + quality;
    }
    W.sync = function (core) { var r = core.S.cur; if (r !== cur.r || sig(r, core) !== mineState.sig) W.setMine(r, core); };

    var oreCol = [];
    function oreColor(core, r, i) { var id = core.D.REGIONS[r].ores[i]; return col(core.D.ORES[id].color); }
    function mixColor(core, r, arr) {   // the colour of a mixed pile: weighted by tonnes
      var R = 0, G = 0, B = 0, t = 0;
      for (var i = 0; i < arr.length; i++) if (arr[i] > 0) { var c = oreColor(core, r, i); R += c.r * arr[i]; G += c.g * arr[i]; B += c.b * arr[i]; t += arr[i]; }
      return t > 0 ? cTmp.setRGB(R / t, G / t, B / t) : cTmp.setRGB(0.4, 0.4, 0.4);
    }
    function gearAt(L, D) { var g = D.SHAFT_GEAR[0]; D.SHAFT_GEAR.forEach(function (x) { if (L >= x.at) g = x; }); return g.id; }

    W.frame = function (dt, core) {
      time += dt;
      var r = cur.r, S = core.S, Mn = S.mines[r], D = core.D, R = D.REGIONS[r];
      placeCamera(dt);
      // excavation covers
      for (var ci in covers) {
        var cv = covers[ci]; cv.t += dt; placeCover(cv);
        if (Math.random() < 0.7) W.burst('dust', cv.edge, cv.y + Math.random() * TH, -1.5, null, 2);
        if (cv.t >= cv.dur) { mineG.remove(cv.mesh); cv.mesh.geometry.dispose(); delete covers[ci]; }
      }
      resetParts();
      var cyc = core.shaftCycle(), rates = core.rates(r);
      // shafts and miners
      for (var i = 0; i < Mn.shafts.length; i++) {
        var sh = Mn.shafts[i], y = floorY(i), oc = oreColor(core, r, i), nM = rates.miners[i], gear = gearAt(sh.L, D);
        var tool = gear === 'pick' || gear === 'steel' ? 'pick' : 'drill', tsc = gear === 'heavy' ? 1.35 : gear === 'machine' || gear === 'robot' ? 1.6 : 1;
        var toolCol = gear === 'robot' ? col(0x9adfff) : gear === 'machine' ? col(0xff8a2a) : col(0xf2c230);
        var robot = gear === 'robot', cap = rates.shafts[i].cap, fillF = cap > 0 ? Math.min(1, sh.bin / cap) : 0;
        if (covers[i]) continue;
        for (var j = 0; j < nM; j++) {
          var zz = -1.0 - (j % 3) * 0.9, spot = FACE - 1.0 - j * 1.0, home = BINX + 1.6 + (j % 4) * 0.6, f = { y: y + 0.1, z: zz, seed: i * 7 + j, kind: robot ? 'robot' : 'miner', tool: tool, toolScale: tsc, toolCol: toolCol, walk: -1, swing: -1, carry: null, face: 1 };
          if (sh.ph === 'work') {
            var p = Math.max(0, Math.min(1, (sh.t / cyc) * 1.06 - j * 0.02));
            if (p < 0.28) { var q = p / 0.28; f.x = home + (spot - home) * q; f.walk = (q * (spot - home) / 1.6) % 1; f.face = 1; }
            else if (p < 0.72) { f.x = spot; f.swing = ((p - 0.28) / 0.44 * 5 + j * 0.3) % 1; f.face = 1; }
            else { var q2 = (p - 0.72) / 0.28; f.x = spot + (home - spot) * q2; f.walk = (q2 * (spot - home) / 1.6) % 1; f.face = -1; f.carry = oc; f.carryScale = 0.9 + Math.min(1.4, sh.L / 100); }
            if (f.swing >= 0) {
              var sw = Math.floor(f.swing * 1000) / 1000, key = i * 10 + j;
              if (tool === 'pick' && sw > 0.5 && (lastPhase[key] || 0) <= 0.5) { W.burst('spark', spot + 0.8, y + 1.1, zz, oc.clone().lerp(col(0xffe2a0), 0.5), 3); if (W.onHit && j === 0) W.onHit(i); }
              if (tool === 'drill' && Math.random() < dt * 6) W.burst('dust', spot + 1, y + 0.9, zz, null, 1);
              lastPhase[key] = sw;
            }
          } else {
            f.x = home + j * 0.15; f.face = sh.ph === 'full' ? 1 : (j % 2 ? -1 : 1);
            if (sh.ph === 'full') f.carry = oc;
          }
          drawFigure(f);
        }
        // manager beside the bin
        if (Mn.mgrs['s' + i]) drawFigure({ x: BINX - 0.2, y: y + 0.1, z: -0.7, face: 1, walk: -1, swing: -1, kind: 'mgr', seed: i + 3, scale: 0.95 });
        // bin fill and lamp
        var bs = sh.L >= 200 ? 1.35 : sh.L >= 50 ? 1.18 : 1, bw = 2.0 * bs - 0.3, bh = (1.5 * bs - 0.3) * Math.max(0.02, fillF);
        fills.setMatrixAt(i, fillF > 0.001 ? mat(BINX, y + 0.25 + bh / 2, -2, 0, 0, 0, bw, bh, 2.1) : mat(0, -9999, 0)); fills.setColorAt(i, oc);
        fullLamps.setMatrixAt(i, sh.ph === 'full' && (time * 3 % 1) < 0.6 ? mat(BINX, y + 1.5 * bs + 0.3, -0.9) : mat(0, -9999, 0));
      }
      if (fills) { fills.instanceMatrix.needsUpdate = true; if (fills.instanceColor) fills.instanceColor.needsUpdate = true; fullLamps.instanceMatrix.needsUpdate = true; }

      // lift
      var L = Mn.lift, cy = -L.pos * SP / D.SHAFT_M;
      if (cage) {
        cage.position.y = cy;
        var load = 0; for (var k = 0; k < L.cargo.length; k++) load += L.cargo[k];
        var lf = rates.liftCap > 0 ? Math.min(1, load / rates.liftCap) : 0;
        cageCargo.visible = lf > 0.01; cageCargo.scale.y = Math.max(0.05, lf * (cage.userData.h - 0.6)); cageCargo.position.y = 0.18 + cageCargo.scale.y / 2;
        if (lf > 0.01) cageCargo.material = cargoMat(mixColor(core, r, L.cargo));
        cageGold.visible = !!core.perks.lift;
        var topY = sheaveGroup.position.y - 1.35, len = Math.max(0.1, topY - (cy + cage.userData.h + 0.16));
        cable.scale.y = len; cable.position.set(LC + 1.35, cy + cage.userData.h + 0.16 + len / 2, -2);
        var mv = (L.ph === 'down' ? 1 : L.ph === 'up' ? -1 : 0) * core.liftSpeed(r) * SP / D.SHAFT_M;
        sheaveGroup.rotation.z -= mv * dt / 1.35;
        if (Mn.mgrs.lift) drawFigure({ x: LC - 3.4, y: 0, z: -0.8, face: 1, walk: -1, swing: -1, kind: 'mgr', seed: 11, scale: 0.95 });
      }

      // surface pile, bars, racks
      var store = 0; for (var s2 = 0; s2 < Mn.surf.length; s2++) store += Mn.surf[s2];
      var pf = rates.storeCap > 0 ? Math.min(1, store / rates.storeCap) : 0;
      pile.visible = pf > 0.003; pile.scale.set(0.35 + pf * 0.9, 0.15 + pf * 1.2, 0.35 + pf * 0.9); pile.position.y = pile.scale.y; if (pile.visible) pile.material = cargoMat(mixColor(core, r, Mn.surf));
      if (barsMesh) {
        var bt = 0; for (var b2 = 0; b2 < Mn.bars.length; b2++) bt += Mn.bars[b2];
        var nb = Math.min(48, Math.ceil(48 * Math.min(1, bt / Math.max(1e-9, rates.storeCap)) * 2));
        for (var b3 = 0; b3 < 48; b3++) barsMesh.setMatrixAt(b3, b3 < nb ? mat(5.6 + (b3 % 4) * 0.78, 0.14 + Math.floor(b3 / 12) * 0.3, -3.2 + Math.floor(b3 / 4) % 3 * 0.42, 0, (Math.floor(b3 / 12) % 2) * 0.1, 0) : mat(0, -9999, 0));
        barsMesh.instanceMatrix.needsUpdate = true;
        if (Math.random() < dt * 3) W.burst('smoke', chimneys[0].x, chimneys[0].y, chimneys[0].z, null, 1);
        smeltGlow.intensity = 0.6 + Math.sin(time * 7) * 0.12 + Math.sin(time * 13) * 0.08;
      }
      if (rackOre) {
        for (var rb = 0; rb < 9; rb++) {
          var batch = Mn.racks[rb];
          if (batch) { var tt = 0; for (var z = 0; z < batch.a.length; z++) tt += batch.a[z]; var fr = Math.min(1, tt / Math.max(1e-9, rates.rackCap / 3)); rackOre.setMatrixAt(rb, mat(-1.2 + (rb % 3) * 2.1, [0.8, 1.6, 2.4][Math.floor(rb / 3)] + 0.1 + 0.2 * fr, -2.2, 0, 0, 0, 1, Math.max(0.15, fr), 1)); var thaw = Math.max(0, Math.min(1, batch.t / D.RACK.thaw)); rackOre.setColorAt(rb, mixColor(core, r, batch.a).clone().lerp(col(0xe8f6ff), thaw * 0.75)); }
          else rackOre.setMatrixAt(rb, mat(0, -9999, 0));
        }
        rackOre.instanceMatrix.needsUpdate = true; if (rackOre.instanceColor) rackOre.instanceColor.needsUpdate = true;
        smeltGlow.intensity = 0.5 + Math.sin(time * 5) * 0.1;
      }

      // warehouse workers
      var Y = Mn.yard, trip = core.yardTrip(), nW = rates.workers, pickX = R.twist === 'thaw' ? 6 : PILEX + 1.6, door = DOORX;
      for (var w = 0; w < nW; w++) {
        var fz = ZPATH - (w % 3) * 0.6, f2 = { y: 0, z: fz, seed: 40 + w, kind: 'worker', walk: -1, swing: -1, carry: null, face: -1 };
        var off = w * 0.35;
        if (Y.ph === 'go' || Y.ph === 'back') {
          var u = Y.t / trip;
          if (u < 0.5) { var q3 = u / 0.5; f2.x = door - off + (pickX + off - door + off) * q3; f2.face = -1; f2.walk = (q3 * 3) % 1; }
          else { var q4 = (u - 0.5) / 0.5; f2.x = pickX + off + (door - off - pickX - off) * q4; f2.face = 1; f2.walk = (q4 * 3) % 1; f2.carry = R.twist === 'smelter' ? col(0xf1c24a) : mixColor(core, r, Mn.surf).clone(); f2.carryScale = 1.2; }
        } else { f2.x = door - 0.8 - w * 0.75; f2.face = -1; }
        drawFigure(f2);
      }
      if (Mn.mgrs.yard) drawFigure({ x: door + 1.6, y: 0.6, z: -5.2, face: -1, walk: -1, swing: -1, kind: 'mgr', seed: 21, scale: 0.95 });
      flushParts();

      // trucks: one leaves after each sale, comes back from the other side
      trucks.forEach(function (tk, n) {
        var u = tk.userData; u.t += dt;
        if (u.v === 0 && W._sold && n === (W._soldN || 0) % trucks.length) { u.v = 9; u.load = 1; W._sold = false; W._soldN = (W._soldN || 0) + 1; }
        if (u.v) { tk.position.x += u.v * dt; if (tk.position.x > 140) { tk.position.x = -60; u.load = 0; } if (u.load === 0 && tk.position.x > u.x - 2 && tk.position.x < u.x + 1) { tk.position.x = u.x; u.v = 0; } }
        tk.userData.loadMesh.visible = u.load > 0;
      });
      clouds.forEach(function (c) { c.position.x += c.userData.v * dt; if (c.position.x > 170) c.position.x = -170; });

      stepParticles(dt);
      renderer.render(scene, camera);
    };
    var cargoMats = {};
    function cargoMat(c) {
      var key = c.getHexString(); if (cargoMats[key]) return cargoMats[key];
      var keys = Object.keys(cargoMats); if (keys.length > 60) { cargoMats[keys[0]].dispose(); delete cargoMats[keys[0]]; }
      return (cargoMats[key] = new THREE.MeshStandardMaterial({ color: c.clone(), roughness: 0.8, metalness: 0.1 }));
    }
    W.sold = function () { W._sold = true; };

    // ---------------------------------------------------------------- screen <-> world
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 2), hitP = new THREE.Vector3();
    W.pick = function (sx, sy) {
      var rect = canvas.getBoundingClientRect();
      ndc.set((sx - rect.left) / rect.width * 2 - 1, -((sy - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(plane, hitP)) return null;
      for (var i = 0; i < hits.length; i++) { var h = hits[i]; if (hitP.x >= h.x0 && hitP.x <= h.x1 && hitP.y >= h.y0 && hitP.y <= h.y1) return { kind: h.kind, i: h.i, x: hitP.x, y: hitP.y }; }
      return { kind: 'none', x: hitP.x, y: hitP.y };
    };
    var PV = new THREE.Vector3();
    W.project = function (x, y, z, out) {
      PV.set(x, y, z).project(camera);
      out = out || {}; out.x = (PV.x + 1) / 2 * canvas.clientWidth; out.y = (1 - PV.y) / 2 * canvas.clientHeight; out.vis = PV.z < 1 && PV.z > -1;
      return out;
    };
    W.worldPerPixel = function () { return 2 * Math.tan(camera.fov * Math.PI / 360) * W.cam.dist / Math.max(1, canvas.clientHeight); };
    W.depthFrac = function () { return Math.max(0, Math.min(1, -W.cam.y / 30)); };
    W.quality = function () { return quality; };
    W._dbg = function () { return { cageY: cage && cage.position.y, cageVis: cage && cage.visible, parent: cage && !!cage.parent, kids: mineG.children.length }; };
    return W;
  }

  window.MLWorld = { create: create, floorY: floorY, SP: SP, TH: TH };
})();
