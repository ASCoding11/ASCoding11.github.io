/*
 * Heartwood: the 3D forest camp. It only READS the economy (core.S) and draws it: every tree, lumberjack, vehicle,
 * pile and machine on screen is a piece of the state, so what you see is what is happening.
 *   var W = HW.makeWorld(renderer, core)   W.scene, W.camera, W.setRegion(rid), W.update(dt, time), W.pick(ndcX, ndcY)
 *   W.onFell(event), W.burst(kind, x, y, z, n), W.player (the player's figure, moved by game.js)
 * Layout (metres; y up; the camp faces the camera at +z): the forest is north (z < -10), the forest pile at PILE, the
 * road runs south past the sawmill to the yard (DEPOT) and on off the map, where the buyers' trucks go.
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.M, lin = HW.lin, Builder = HW.Builder, MAT = HW.MAT;

  // where things stand (shared with game.js)
  var L = HW.LAYOUT = {
    cabin: { x: 8, z: -5.5, ry: -0.35 },
    start: { x: 3.4, z: -5 },
    tent: { x: -7.5, z: -5, ry: 0.4 },
    nursery: { x: -14, z: 1, ry: 0 },
    millYard: { x: 1.2, z: 9.6 },          // logs waiting for the saw
    sawmill: { x: -4.5, z: 10, ry: 0 },    // conveyor along x: in at +x, planks out at -x
    planksOut: { x: -10, z: 10 },
    factory: { x: -13.5, z: 18, ry: 0.15 },
    bin: { x: -8, z: 17 },
    depot: { x: 9, z: 14.5 },
    sales: { x: 17, z: 17, ry: -0.45 },
    stand: { x: 13.4, z: 15.4 },
    drop: { x: 5, z: 9.5 },
    builds: { shed: { x: 15, z: -9, ry: -0.6 }, yard: { x: 0, z: -7, ry: 0 }, road: { x: 6.2, z: 2.5, ry: -0.3 }, bunk: { x: 17, z: -1.5, ry: -1.3 },
      green: { x: -21, z: 5, ry: 0.3 }, gravel: { x: 6.2, z: 4.4, ry: -0.3 }, office: { x: 22, z: 3, ry: -1.3 }, rail: { x: 0, z: 26, ry: 0 }, flume: { x: -1.6, z: -2, ry: 0 } },
    road: [[0.5, -4.6], [3.2, -0.5], [3.6, 5.5], [5, 9.5], [12, 11.6], [22, 9.5], [40, 8], [70, 7]]
  };
  var REG = {
    valley: { ground: ['#7fae57', '#8fbb60', '#6f9e4c'], dirt: '#b99363', sky: ['#7fb6e6', '#cfe6f0', '#f4ead2'], fog: '#d9e6e0', fogN: 70, fogF: 230, hill: '#6f9a55', far: '#8aa6b8', snow: true,
      flowers: ['#f4d34b', '#f08aa0', '#ffffff', '#b98be0'], sun: '#ffe9c2', amb: 0.62, hills: 0.25 },
    amber: { ground: ['#a8a052', '#b9a85a', '#98904a'], dirt: '#b98a58', sky: ['#9cb7d6', '#f0dcc0', '#f6d6a8'], fog: '#ecd9bb', fogN: 60, fogF: 210, hill: '#b38a4a', far: '#b08f74', snow: false,
      flowers: ['#d9602a', '#e88a2e', '#f2c14b', '#b8452b'], sun: '#ffd9a0', amb: 0.58, hills: 1.4 },
    giant: { ground: ['#56744a', '#61804f', '#4b6841'], dirt: '#8d7454', sky: ['#a7bcc4', '#d6e0dc', '#e6e8de'], fog: '#c3d1cb', fogN: 35, fogF: 160, hill: '#4d6a48', far: '#7d918c', snow: true,
      flowers: ['#d6e9a8', '#ffffff', '#c8b6e6'], sun: '#f4eed6', amb: 0.68, hills: 0.6 }
  };

  HW.makeWorld = function (renderer, core) {
    var D = core.D, W = {}, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.5, 600);
    W.scene = scene; W.camera = camera; W.L = L;
    var time = 0, rid = null, R = null, look = REG.valley, quality = 'medium';

    // ---------------------------------------------------------------- light
    var hemi = new THREE.HemisphereLight(lin('#dbe9f5'), lin('#6f6a4e'), 0.62); scene.add(hemi);
    var sun = new THREE.DirectionalLight(lin('#ffe9c2'), 1.05); sun.position.set(-30, 50, 25); scene.add(sun); scene.add(sun.target);
    sun.shadow.camera.left = -40; sun.shadow.camera.right = 40; sun.shadow.camera.top = 40; sun.shadow.camera.bottom = -40; sun.shadow.camera.near = 5; sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    W.sun = sun;
    scene.fog = new THREE.Fog(lin('#d9e6e0'), 70, 230);

    // ---------------------------------------------------------------- terrain: flat where the camp is, hills and mountains around
    var regionRoot = new THREE.Group(); scene.add(regionRoot);
    function smooth(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
    function noise(x, z) { return Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * 0.5 + Math.sin(z * 0.13 + x * 0.05) * 0.35 + Math.sin((x + z) * 0.31) * 0.15; }
    function campDist(x, z) { var dx = Math.max(0, Math.abs(x - 0) - 34), dz = Math.max(0, z - 27, -44 - z); return Math.hypot(dx, dz); }
    function height(x, z) {
      var d = campDist(x, z), out = smooth(0, 40, d) * (8 + 10 * noise(x * 0.6, z * 0.6)) + smooth(30, 90, d) * 26;
      var inside = look.hills * noise(x, z) * (1 - smooth(0, 6, d)) * smooth(10, 26, Math.hypot(x - 2, z - 8));
      // the road and the camp are always level
      return Math.max(-0.5, out + inside);
    }
    W.height = function (x, z) { return height(x, z); };
    function streamX(z) { return -40 + Math.sin(z * 0.06) * 4; }

    var terrain, sky, decor = [], water;
    function buildTerrain() {
      var size = 300, seg = quality === 'low' ? 90 : 140, g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
      var P = g.attributes.position.array, col = new Float32Array(P.length), c = new THREE.Color(), gc = look.ground.map(lin), dirt = lin(look.dirt), hillC = lin(look.hill);
      for (var i = 0; i < P.length; i += 3) {
        var x = P[i], z = P[i + 2], h = height(x, z), sx = streamX(z);
        // the stream bed
        var sd = Math.abs(x - sx); if (sd < 4) h -= (1 - sd / 4) * 1.4;
        P[i + 1] = h;
        var n = noise(x * 2.3, z * 2.3) * 0.5 + 0.5;
        c.copy(gc[0]).lerp(gc[n > 0.6 ? 1 : 2], Math.abs(n - 0.5) * 1.4);
        c.lerp(hillC, smooth(4, 20, h) * 0.8);
        if (h > 22 && look.snow) c.lerp(lin('#f2f4f6'), smooth(22, 30, h));
        // packed dirt round the camp's working spots
        var dd = Math.min(Math.hypot(x - 0, z + 7) / 7, Math.hypot(x - 10, z - 15) / 8, Math.hypot(x + 4, z - 10) / 8, Math.hypot(x - 1, z - 10) / 5, Math.hypot(x + 11, z - 18) / 7);
        if (dd < 1) c.lerp(dirt, (1 - dd) * 0.75);
        col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
      terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
      terrain.receiveShadow = true; regionRoot.add(terrain);
      // water: the stream
      var wg = new THREE.PlaneGeometry(6, 300, 1, 60); wg.rotateX(-Math.PI / 2);
      var WP = wg.attributes.position.array; for (var j = 0; j < WP.length; j += 3) { WP[j] += streamX(WP[j + 2]); WP[j + 1] = height(streamX(WP[j + 2]), WP[j + 2]) - 0.75; }
      water = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ color: lin('#5aa9c9'), transparent: true, opacity: 0.88 }));
      regionRoot.add(water);
      // the road
      buildRoad();
      // far mountains
      var mb = new Builder(), rr = HW.rng(rid.length * 31 + 7);
      for (var k = 0; k < 26; k++) {
        var a = k / 26 * 6.283 + rr() * 0.2, dist = 150 + rr() * 40, hh = 40 + rr() * 45, rad = 30 + rr() * 22;
        var mx = Math.cos(a) * dist, mz = Math.sin(a) * dist - 20;
        mb.add(new THREE.ConeGeometry(rad, hh, 7), look.far, mx, hh / 2 - 6, mz, 0, rr() * 3, 0, 0.08, k);
        if (look.snow && hh > 55) mb.add(new THREE.ConeGeometry(rad * 0.32, hh * 0.32, 7), '#eef2f5', mx, hh - 6 - hh * 0.16 + 0.4, mz, 0, rr() * 3, 0, 0.03, k);
      }
      var mtn = new THREE.Mesh(mb.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); regionRoot.add(mtn);
      // sky dome
      var sg = new THREE.SphereGeometry(420, 24, 12), sc = [], s0 = lin(look.sky[0]), s1 = lin(look.sky[1]), s2 = lin(look.sky[2]), SP = sg.attributes.position.array;
      for (var q = 0; q < SP.length; q += 3) { var yy = SP[q + 1] / 420, cc = yy > 0.15 ? s1.clone().lerp(s0, smooth(0.15, 0.8, yy)) : s2.clone().lerp(s1, smooth(-0.1, 0.15, yy)); sc.push(cc.r, cc.g, cc.b); }
      sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
      sky = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1;
      regionRoot.add(sky);
      scene.fog.color.copy(lin(look.fog)); scene.fog.near = look.fogN; scene.fog.far = look.fogF;
      sun.color.copy(lin(look.sun)); hemi.intensity = look.amb;
    }
    var road;
    // the road as a smooth curve through L.road, sampled every metre: { x, z, d (distance along), nx, nz (its left side) }
    var ROAD = (function () {
      var curve = new THREE.CatmullRomCurve3(L.road.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }), false, 'centripetal');
      var n = Math.ceil(curve.getLength()), pts = curve.getSpacedPoints(n), out = [], d = 0;
      for (var i = 0; i < pts.length; i++) {
        if (i) d += pts[i].distanceTo(pts[i - 1]);
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
        out.push({ x: pts[i].x, z: pts[i].z, d: d, nx: -tz / l, nz: tx / l });
      }
      return out;
    })();
    function buildRoad() {
      if (road) { regionRoot.remove(road); road.geometry.dispose(); }
      var P = [], C = [], gravel = R && R.builds.gravel, w = R && R.builds.road ? 2.6 : 1.8;
      var col = lin(gravel ? '#a7a29a' : R && R.builds.road ? '#a98458' : '#b99363'), edge = lin(gravel ? '#8b867e' : '#9a7a52');
      // a smooth ribbon along the road's curve: a darker edge, the track, a darker edge
      for (var i = 0; i < ROAD.length - 1; i++) {
        var a = ROAD[i], b = ROAD[i + 1];
        var y0 = height(a.x, a.z) + 0.04, y1 = height(b.x, b.z) + 0.04;
        [[-w, -w * 0.7, edge], [-w * 0.7, w * 0.7, col], [w * 0.7, w, edge]].forEach(function (band) {
          var l0 = band[0], l1 = band[1], c = band[2];
          P.push(a.x + a.nx * l0, y0, a.z + a.nz * l0, b.x + b.nx * l0, y1, b.z + b.nz * l0, a.x + a.nx * l1, y0, a.z + a.nz * l1);
          P.push(a.x + a.nx * l1, y0, a.z + a.nz * l1, b.x + b.nx * l0, y1, b.z + b.nz * l0, b.x + b.nx * l1, y1, b.z + b.nz * l1);
          for (var k = 0; k < 6; k++) C.push(c.r, c.g, c.b);
        });
      }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      road = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); road.receiveShadow = true;
      regionRoot.add(road);
    }

    // scattered rocks, flowers, grass and bushes (instanced: one draw call each)
    function scatter(geo, n, place, colorFn, scaleFn, mat) {
      var m = new THREE.InstancedMesh(geo, mat || MAT.std, n), d = new THREE.Object3D(), c = new THREE.Color(), k = 0, rr = HW.rng(n * 7 + geo.attributes.position.count);
      for (var i = 0; i < n * 4 && k < n; i++) {
        var p = place(rr); if (!p) continue;
        d.position.set(p.x, height(p.x, p.z) + (p.y || 0), p.z); d.rotation.set(0, rr() * 6.28, 0); var s = scaleFn(rr); d.scale.set(s, s * (p.sy || 1), s); d.updateMatrix();
        m.setMatrixAt(k, d.matrix); c.copy(lin(colorFn(rr))); m.setColorAt(k, c); k++;
      }
      m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.receiveShadow = true; regionRoot.add(m); decor.push(m); return m;
    }
    function clearOf(x, z) {
      // keep paths, buildings and tree spots clear
      if (Math.abs(x - streamX(z)) < 4.5) return false;
      var sp = core.spotsOf(rid); for (var i = 0; i < sp.length; i++) { var dx = sp[i].x - x, dz = sp[i].z - z; if (dx * dx + dz * dz < 4) return false; }
      for (var j = 0; j < ROAD.length; j += 2) { var dx2 = ROAD[j].x - x, dz2 = ROAD[j].z - z; if (dx2 * dx2 + dz2 * dz2 < 10) return false; }
      var keep = [[0, -7, 6], [9, 15, 6], [17, 17, 7], [-4.5, 10, 8], [-13.5, 18, 6], [8, -5.5, 4.5], [-14, 1, 5], [15, -9, 3], [17, -1.5, 5], [-21, 5, 5], [22, 3, 5], [-7.5, -5, 3], [3.4, -5, 3], [-8, 17, 3]];
      for (var k = 0; k < keep.length; k++) if (Math.hypot(x - keep[k][0], z - keep[k][1]) < keep[k][2]) return false;
      return true;
    }
    function segDist(x, z, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
    W.segDist = segDist;
    function buildDecor() {
      var many = quality === 'high' ? 1.6 : quality === 'low' ? 0.5 : 1;
      function inCamp(rr) { var x = -48 + rr() * 96, z = -60 + rr() * 100; return clearOf(x, z) ? { x: x, z: z } : null; }
      var rockGeo = M.rock(rid.length + 3), fl = look.flowers;
      scatter(rockGeo, Math.round(40 * many), function (rr) { var p = inCamp(rr); if (p) p.y = -0.15; return p; }, function (rr) { return rid === 'giant' ? (rr() < 0.5 ? '#7b8b6a' : '#8e9286') : rr() < 0.5 ? '#9c978c' : '#8b877d'; }, function (rr) { return 0.4 + rr() * rr() * 1.6; });
      scatter(M.flowerGeo(), Math.round(220 * many), inCamp, function (rr) { return fl[Math.floor(rr() * fl.length)]; }, function (rr) { return 0.8 + rr() * 0.8; });
      scatter(M.grassGeo(), Math.round(320 * many), inCamp, function (rr) { var g = look.ground; return rr() < 0.5 ? g[0] : g[2]; }, function (rr) { return 0.8 + rr() * 1.2; });
      if (rid === 'giant') scatter(M.fernGeo(), Math.round(160 * many), inCamp, function (rr) { return rr() < 0.5 ? '#4f8a4a' : '#5f9a52'; }, function (rr) { return 1 + rr() * 1.4; });
      // a ring of background forest beyond the camp (not cuttable: scenery)
      var bgTrees = [], sp = D.REGIONS.filter(function (r) { return r.id === rid; })[0].species, rr2 = HW.rng(91 + rid.length);
      for (var i = 0; i < Math.round(110 * many); i++) {
        var a = rr2() * 6.283, d = 46 + rr2() * 40, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d - 12;
        if (Math.abs(x - streamX(z)) < 5 || (z > 14 && Math.abs(x) < 50 && z < 40)) continue;
        bgTrees.push([x, z, sp[Math.floor(rr2() * sp.length)], Math.floor(rr2() * 3), 0.8 + rr2() * 0.5]);
      }
      // grouped by species: one merged mesh per species
      var bySp = {};
      bgTrees.forEach(function (t) { (bySp[t[2]] = bySp[t[2]] || []).push(t); });
      Object.keys(bySp).forEach(function (s) {
        var list = bySp[s], proto = M.tree(s, 0, ''), tg = proto.trunk.geometry, cg = proto.crown.geometry;
        var mt = new THREE.InstancedMesh(tg, MAT.std, list.length), mc = new THREE.InstancedMesh(cg, MAT.std, list.length), o = new THREE.Object3D();
        list.forEach(function (t, k) {
          o.position.set(t[0], height(t[0], t[1]) - 0.2, t[1]); o.rotation.set(0, t[3] * 2, 0); o.scale.setScalar(t[4]); o.updateMatrix(); mt.setMatrixAt(k, o.matrix);
          o.position.y += proto.crown.position.y * t[4]; o.updateMatrix(); mc.setMatrixAt(k, o.matrix);
        });
        mt.castShadow = mc.castShadow = quality === 'high'; regionRoot.add(mt); regionRoot.add(mc); decor.push(mt, mc);
      });
    }

    // ---------------------------------------------------------------- particles (one instanced mesh: chips, leaves, dust, smoke, sawdust)
    var PMAX = 500, pGeo = new THREE.IcosahedronGeometry(1, 0), pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshLambertMaterial({ flatShading: true }), PMAX);
    pMesh.frustumCulled = false; pMesh.count = 0; scene.add(pMesh);
    var parts = [], pObj = new THREE.Object3D(), pCol = new THREE.Color();
    for (var pi = 0; pi < PMAX; pi++) pMesh.setColorAt(pi, pCol.setRGB(1, 1, 1));
    var KIND = {
      chip: { c: ['#f0d29a', '#d9b27a', '#8a6440'], s: [0.06, 0.12], life: [0.6, 1.1], v: [3, 5], up: 4, g: 14, drag: 0.5 },
      leaf: { c: ['#4f8a3a', '#6aa84f', '#8fbb60'], s: [0.08, 0.15], life: [1.5, 2.6], v: [1, 3], up: 2, g: 2.5, drag: 2.2 },
      dust: { c: ['#a8916a', '#9a8460', '#b5a07a'], s: [0.14, 0.26], life: [0.5, 0.9], fade: 0.4, v: [1.5, 3.2], up: 0.7, g: -0.3, drag: 2.6, grow: 1.4 },
      smoke: { c: ['#b9b6b0', '#a9a6a0', '#c6c3bd'], s: [0.1, 0.16], life: [2.2, 3], v: [0.1, 0.3], up: 1.1, g: -0.3, drag: 0.6, grow: 1.6 },
      saw: { c: ['#f2dcb0', '#e8cf9e'], s: [0.03, 0.06], life: [0.4, 0.8], v: [1.5, 3], up: 2, g: 9, drag: 0.8 },
      spark: { c: ['#ffe27a', '#f2c94c', '#fff3b0'], s: [0.05, 0.1], life: [0.6, 1.2], v: [1, 3], up: 3, g: 3, drag: 1.2 },
      coin: { c: ['#f2c94c', '#ffe27a'], s: [0.1, 0.14], life: [0.8, 1.1], v: [0.5, 1.5], up: 5, g: 10, drag: 0.3 }
    };
    W.burst = function (kind, x, y, z, n, tint, dir) {
      var k = KIND[kind]; if (!k) return;
      if (quality === 'low') n = Math.ceil(n / 2);
      for (var i = 0; i < n && parts.length < PMAX; i++) {
        var a = Math.random() * 6.283, sp = k.v[0] + Math.random() * (k.v[1] - k.v[0]);
        var vx = Math.cos(a) * sp, vz = Math.sin(a) * sp;
        if (dir) { vx = vx * 0.4 + dir.x * sp; vz = vz * 0.4 + dir.z * sp; }
        parts.push({ x: x, y: y, z: z, vx: vx, vy: k.up * (0.5 + Math.random()), vz: vz, t: 0, life: k.life[0] + Math.random() * (k.life[1] - k.life[0]),
          s: k.s[0] + Math.random() * (k.s[1] - k.s[0]), k: k, c: lin(tint && Math.random() < 0.6 ? tint : k.c[Math.floor(Math.random() * k.c.length)]), r: Math.random() * 6 });
      }
    };
    function stepParticles(dt) {
      var n = 0;
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.t += dt;
        if (p.t >= p.life) { parts.splice(i, 1); continue; }
        var k = p.k, dr = Math.exp(-k.drag * dt);
        p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - k.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 4;
        var gy = height(p.x, p.z) + 0.03; if (p.y < gy) { p.y = gy; p.vy = 0; p.vx *= 0.6; p.vz *= 0.6; }
      }
      for (var j = 0; j < parts.length; j++) {
        var q = parts[j], f = q.t / q.life, fd = q.k.fade || 0.75, s = q.s * (q.k.grow ? 1 + q.k.grow * f : 1) * (f > fd ? (1 - f) / (1 - fd) : 1);
        pObj.position.set(q.x, q.y, q.z); pObj.rotation.set(q.r, q.r * 0.7, 0); pObj.scale.setScalar(Math.max(0.001, s)); pObj.updateMatrix();
        pMesh.setMatrixAt(n, pObj.matrix); pMesh.setColorAt(n, q.c); n++;
      }
      pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
    }

    // ---------------------------------------------------------------- instanced piles of logs, planks and goods
    var logGeo = M.logGeo(), plankGeo = M.plankGeo(), crateGeo = M.crateGeo();
    function pile(geo, max, at, layout) {
      var m = new THREE.InstancedMesh(geo, MAT.std, max); m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false;
      for (var i = 0; i < max; i++) m.setColorAt(i, new THREE.Color(1, 1, 1));
      scene.add(m);
      return { m: m, max: max, at: at, layout: layout, shown: -1, key: '' };
    }
    var o3 = new THREE.Object3D(), tintMat = {};
    function woodMat(sp, cut) { var k = sp + (cut ? 'c' : ''); return tintMat[k] || (tintMat[k] = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: lin((cut ? HW.WOOD : HW.TINT)[sp] || '#9a6a43') })); }
    W.woodMat = woodMat;
    function setPile(P, inv, cap, kind) {
      var tot = 0, keys = []; for (var k in inv) { tot += inv[k]; keys.push(k); }
      var n = tot <= 0 ? 0 : Math.max(1, Math.min(P.max, Math.round(P.max * Math.min(1, tot / Math.max(cap, 1e-9)))));
      var key = n + ':' + keys.join(',');
      if (key === P.key) return n;
      P.key = key;
      // species in proportion, the most first
      var sp = keys.sort(function (a, b) { return inv[b] - inv[a]; }), acc = 0, si = 0, lim = sp.length ? inv[sp[0]] / tot * n : 0;
      var col = new THREE.Color(), base = P.at, gy = height(base.x, base.z);
      for (var i = 0; i < n; i++) {
        while (i >= lim && si < sp.length - 1) { si++; lim += inv[sp[si]] / tot * n; }
        var s = sp[si];
        if (kind === 'logs') {
          // a pyramid of 6 + 5 + 4 + 3 + 2 + 1 logs side by side, then the next pyramid behind it
          var j = i % 21, layer = Math.floor(i / 21), w = 6, row = 0; while (j >= w) { j -= w; w--; row++; }
          var lx = (j - (w - 1) / 2) * 0.42, ly = 0.2 + row * 0.36, lz = (layer % 2 ? 1 : -1) * Math.ceil(layer / 2) * 1.7, ry = base.ry || 0, cr = Math.cos(ry), sr = Math.sin(ry);
          o3.position.set(base.x + lx * cr + lz * sr, gy + ly, base.z - lx * sr + lz * cr); o3.rotation.set(0, ry + Math.PI / 2, 0); o3.scale.set(1, 1, 1);
          col.copy(lin(HW.TINT[s] || '#9a6a43'));
        } else if (kind === 'planks') {
          var stack = Math.floor(i / 12), h = i % 12;
          o3.position.set(base.x + (stack % 3) * 1.7 - 1.7, gy + 0.06 + h * 0.09, base.z + Math.floor(stack / 3) * 0.6); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1);
          col.copy(lin(HW.WOOD[s] || '#f0d29a'));
        } else {
          var cs = i % 4, cl = Math.floor(i / 4);
          o3.position.set(base.x + (cs % 2) * 0.66 - 0.33 + (cl % 3) * 1.5 - 1.5, gy + Math.floor(cs / 2) * 0.6, base.z + Math.floor(cl / 3) * 0.7); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1);
          col.copy(lin(HW.WOOD[s] || '#f0d29a')).multiplyScalar(0.9);
        }
        o3.updateMatrix(); P.m.setMatrixAt(i, o3.matrix); P.m.setColorAt(i, col);
      }
      P.m.count = n; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true;
      return n;
    }
    var piles = {
      forest: pile(logGeo, 84, { x: 0, z: -7.4, ry: 0 }),
      millYard: pile(logGeo, 35, { x: L.millYard.x, z: L.millYard.z, ry: Math.PI / 2 }),
      depotLogs: pile(logGeo, 56, { x: 6.4, z: 14.6, ry: 0 }),
      depotPlanks: pile(plankGeo, 72, { x: 10.6, z: 13.6 }),
      depotGoods: pile(crateGeo, 36, { x: 9.4, z: 17.2 }),
      bin: pile(plankGeo, 48, { x: L.bin.x, z: L.bin.z }),
      ground: pile(logGeo, 120, { x: 0, z: 0 })
    };
    // a red "full" sign over a pile at its cap
    var fullSigns = {};
    function fullSign(key, x, z, on) {
      var s = fullSigns[key];
      if (!s) {
        var b = new Builder(); b.box(0, 1.2, 0, 0.08, 2.4, 0.08, '#6d4a2f'); b.box(0, 2.4, 0, 1.3, 0.6, 0.06, '#c4452b'); b.box(0, 2.4, 0.035, 1.0, 0.14, 0.01, '#ffffff');
        s = fullSigns[key] = b.mesh(); scene.add(s);
      }
      on = !!on; s.visible = on; if (on) { s.position.set(x, height(x, z), z); s.rotation.y = Math.sin(time * 2) * 0.1; }
    }

    // ---------------------------------------------------------------- the forest: one entry per tree spot
    var trees = [], treeRoot = new THREE.Group(); scene.add(treeRoot);
    var stumpMeshes = {}, falling = [], notchGeo = new THREE.BoxGeometry(1, 0.32, 0.5), notchMat = new THREE.MeshLambertMaterial({ color: lin('#e6c08a') });
    var pickGeo = new THREE.CylinderGeometry(1, 1, 1, 6), pickMat = new THREE.MeshBasicMaterial({ visible: false });
    function makeTrees() {
      trees.forEach(function (e) { treeRoot.remove(e.root); });
      trees = [];
      core.spotsOf(rid).forEach(function (s, i) {
        var root = new THREE.Group(); root.position.set(s.x, height(s.x, s.z) - 0.05, s.z); treeRoot.add(root);
        var proxy = new THREE.Mesh(pickGeo, pickMat); proxy.userData.pick = { type: 'tree', i: i }; root.add(proxy);
        trees.push({ i: i, spot: s, root: root, proxy: proxy, obj: null, key: '', stump: null, stumpSp: '', flip: 0, shake: 0, notch: null, sway: Math.random() * 6 });
      });
    }
    function treeKey(t, i) { return t.s + '|' + t.rare + '|' + (i % 3); }
    function syncTree(e, t, visible) {
      e.root.visible = visible; if (!visible) return;
      var k = treeKey(t, e.i);
      if (k !== e.key) {
        if (e.obj) e.root.remove(e.obj.g);
        e.obj = M.tree(t.s, e.i, t.rare); e.obj.g.rotation.y = e.spot.rot; e.root.add(e.obj.g); e.key = k;
        e.notch = new THREE.Mesh(notchGeo, notchMat); e.notch.visible = false; e.obj.g.add(e.notch);
        e.maxHp = D.SPECIES[t.s].hp;
      }
      // growing: a sapling that rises; a stump of the last tree sinks away while it is young
      var g = t.g, s = g >= 1 ? 1 : 0.12 + 0.88 * (g * g * (3 - 2 * g));
      e.obj.g.scale.setScalar(s * (t.rare === 'ancient' ? 1.25 : 1));
      var off = e.flip ? 0.9 : 0; e.obj.g.position.set(off, 0, off * 0.5);
      if (e.stump) { var sv = g < 0.6; e.stump.visible = sv; if (sv) e.stump.position.y = -smooth(0.3, 0.6, g) * 0.6; }
      // the notch the axe cuts, deeper as the tree is hurt
      var dmg = g >= 1 ? 1 - Math.max(0, t.hp) / e.maxHp : 0;
      e.notch.visible = dmg > 0.02;
      if (e.notch.visible) { var r = e.obj.r; e.notch.position.set(0, 0.7, r * 0.6); e.notch.scale.set(r * 1.4, 1, r * (0.3 + dmg * 1.4)); }
      e.proxy.scale.set(Math.max(0.6, e.obj.r * 1.6), e.obj.h * s, Math.max(0.6, e.obj.r * 1.6)); e.proxy.position.set(off, e.obj.h * s / 2, off * 0.5);
      // sway (more for tall trees), and a shake when it's hit
      e.shake = Math.max(0, e.shake - 0.016 * 3);
      var w = Math.sin(time * 1.3 + e.sway) * 0.025 + Math.sin(time * 2.7 + e.sway * 2) * 0.01;
      e.obj.crown.rotation.set(w, 0, w * 0.7);
      e.obj.g.rotation.z = e.shake ? Math.sin(time * 60) * 0.03 * e.shake : 0;
    }
    W.hitTree = function (i, from) {
      var e = trees[i]; if (!e || !e.obj) return;
      e.shake = 1;
      var top = e.root.position, d = from ? { x: top.x - from.x, z: top.z - from.z } : { x: 0, z: 1 }, l = Math.hypot(d.x, d.z) || 1;
      W.burst('chip', top.x - d.x / l * e.obj.r, top.y + 0.8, top.z - d.z / l * e.obj.r, 6, HW.WOOD[core.S.regions[rid].trees[i].s], { x: -d.x / l, z: -d.z / l });
      if (Math.random() < 0.4) W.burst('leaf', top.x, top.y + e.obj.h * 0.7, top.z, 2, HW.LOOK[core.S.regions[rid].trees[i].s].leaf[0]);
    };
    // a tree was felled: its model falls (away from whoever cut it), lies a moment, then becomes logs
    W.onFell = function (ev, fromPos) {
      if (ev.rid !== rid) return;
      var e = trees[ev.i]; if (!e || !e.obj) return;
      var obj = e.obj, wp = new THREE.Vector3(); obj.g.getWorldPosition(wp);
      e.root.remove(obj.g); obj.g.position.copy(wp); obj.g.rotation.set(0, obj.g.rotation.y, 0); scene.add(obj.g);
      if (e.notch) e.notch.visible = false;
      var dir = fromPos ? Math.atan2(wp.x - fromPos.x, wp.z - fromPos.z) : Math.random() * 6.28;
      var pivot = new THREE.Group(); pivot.position.copy(wp); pivot.rotation.y = dir; scene.add(pivot);
      obj.g.position.set(0, 0, 0); obj.g.rotation.y -= dir; pivot.add(obj.g); scene.remove(obj.g);
      falling.push({ pivot: pivot, obj: obj, a: 0.04, w: 0, t: 0, h: obj.h, landed: false, sp: ev.s, dir: dir, who: ev.who, x: wp.x, z: wp.z });
      // the stump stays, the next sapling grows beside it
      if (e.stump) e.root.remove(e.stump);
      e.stump = new THREE.Mesh(M.stumpGeo(ev.s), MAT.std); e.stump.castShadow = true; e.stump.position.set(e.flip ? 0.9 : 0, 0, e.flip ? 0.45 : 0); e.root.add(e.stump);
      e.flip = 1 - e.flip; e.key = ''; e.obj = null;
      if (W.onCreak) W.onCreak(ev);
    };
    function stepFalling(dt) {
      for (var i = falling.length - 1; i >= 0; i--) {
        var f = falling[i]; f.t += dt;
        if (!f.landed) {
          // a falling pole: angular acceleration grows with the lean (the tree speeds up as it goes)
          var alpha = (3 * 9.8 / (2 * Math.max(4, f.h))) * Math.sin(f.a) + 0.15;
          f.w += alpha * dt; f.a += f.w * dt;
          if (f.a >= Math.PI / 2 - 0.05) {
            f.a = Math.PI / 2 - 0.05; f.landed = true; f.t = 0;
            var cx = f.x + Math.sin(f.dir) * f.h * 0.75, cz = f.z + Math.cos(f.dir) * f.h * 0.75, gy = height(cx, cz);
            W.burst('dust', cx, gy + 0.3, cz, 8); W.burst('leaf', cx, gy + 1, cz, 16, HW.LOOK[f.sp].leaf[0]);
            if (W.onThud) W.onThud(f.h, cx, cz);
          }
          f.pivot.rotation.x = f.a;
        } else {
          // a small bounce, then it settles and turns into logs
          f.pivot.rotation.x = Math.PI / 2 - 0.05 + Math.max(0, Math.sin(f.t * 9) * 0.06 * Math.exp(-f.t * 5)) - 0.02 * Math.min(1, f.t * 4);
          if (f.t > 1.1) {
            var s = Math.max(0, 1 - (f.t - 1.1) / 0.35); f.obj.g.scale.set(s, 1, s);
            if (f.t > 1.45) { W.burst('dust', f.x + Math.sin(f.dir) * f.h * 0.4, height(f.x, f.z) + 0.3, f.z + Math.cos(f.dir) * f.h * 0.4, 4); scene.remove(f.pivot); falling.splice(i, 1); }
          }
        }
      }
    }
    function smooth(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

    // ---------------------------------------------------------------- people
    var SHIRTS = ['#c44f35', '#3f6b9a', '#4f8a3a', '#b9772f', '#7a4f9a', '#2f7a72', '#9a3f5a', '#5d6b2f', '#8a5a2f', '#3a5a8a', '#a8453a'];
    var crew = [];
    function toolMesh(kind, gold) { return kind === 'axe' ? M.axe(gold) : M.saw(gold); }
    function makeWorker(i) {
      var w = M.worker(SHIRTS[i % SHIRTS.length], i % 4 === 3 ? '#e4e4e4' : '#f2b731');
      w.tool = null; w.toolKind = ''; w.carry = null; scene.add(w.g);
      var proxy = new THREE.Mesh(pickGeo, pickMat); proxy.scale.set(0.6, 2, 0.6); proxy.position.y = 1; proxy.userData.pick = { type: 'worker', i: i }; w.g.add(proxy);
      return w;
    }
    function setTool(w, kind, gold) {
      var key = kind + (gold ? 'g' : '');
      if (w.toolKind === key) return;
      if (w.tool) w.hand.remove(w.tool);
      w.tool = kind ? toolMesh(kind, gold) : null; if (w.tool) w.hand.add(w.tool); w.toolKind = key;
    }
    function carryLogs(w, n, sp) {
      var key = n + sp; if (w.carryKey === key) return; w.carryKey = key;
      while (w.load.children.length) w.load.remove(w.load.children[0]);
      for (var i = 0; i < n; i++) { var m = new THREE.Mesh(logGeo, woodMat(sp || 'pine')); m.scale.set(0.7, 0.8, 0.8); m.position.set(0, i * 0.22, i % 2 ? 0.1 : -0.1); m.rotation.y = Math.PI / 2 + 0.2; m.castShadow = true; w.load.add(m); }
    }
    // pose: 'walk' (phase), 'chop' (phase 0..1 of a swing), 'saw', 'stand', 'carry'
    function pose(w, kind, ph, carrying) {
      var sw = Math.sin(ph * 6.283);
      w.legL.rotation.x = kind === 'walk' ? sw * 0.6 : 0; w.legR.rotation.x = kind === 'walk' ? -sw * 0.6 : 0;
      w.body.position.y = kind === 'walk' ? Math.abs(Math.cos(ph * 6.283)) * 0.06 : 0;
      if (carrying) { w.armL.rotation.set(-2.6, 0, 0.2); w.armR.rotation.set(-2.6, 0, -0.2); }
      else if (kind === 'chop') {
        // raise slowly, strike fast
        var a = ph < 0.7 ? -2.6 * (ph / 0.7) : -2.6 + 3.4 * ((ph - 0.7) / 0.3);
        w.armR.rotation.set(Math.min(0.8, a), 0, 0); w.armL.rotation.set(Math.min(0.8, a) * 0.9, 0, 0.35);
      } else if (kind === 'saw') { w.armR.rotation.set(-1.1 + Math.sin(ph * 40) * 0.04, 0, 0); w.armL.rotation.set(-1.0, 0, 0.3); }
      else { w.armL.rotation.set(kind === 'walk' ? -sw * 0.5 : 0, 0, 0.05); w.armR.rotation.set(kind === 'walk' ? sw * 0.5 : 0, 0, -0.05); }
    }
    W.pose = pose; W.setTool = setTool; W.carryLogs = carryLogs;
    function placeOn(obj, x, z, face) { obj.position.set(x, height(x, z), z); if (face != null) obj.rotation.y = face; }
    W.placeOn = placeOn;
    function face(ax, az, bx, bz) { return Math.atan2(bx - ax, bz - az); }
    function syncCrew(dt) {
      var list = R.crew, sp = core.spotsOf(rid), kind = core.tool().kind === 'axe' ? 'axe' : 'saw', gold = core.perks.tool;
      while (crew.length < list.length) crew.push(makeWorker(crew.length));
      crew.forEach(function (w, i) {
        var s = list[i]; w.g.visible = !!s; if (!s) return;
        setTool(w, s.st === 'chop' || s.st === 'walk' || s.st === 'idle' ? kind : '', false);
        var home = { x: PILE.x + (i % 4) * 0.9 - 1.4, z: PILE.z + 1.6 + Math.floor(i / 4) * 0.8 }, t = s.ti >= 0 ? sp[s.ti] : null, at;
        var stand = t ? standPoint(t, home) : null;
        if (s.st === 'walk' && t) { var f = Math.min(1, s.t / Math.max(0.01, s.dur)); placeOn(w.g, home.x + (stand.x - home.x) * f, home.z + (stand.z - home.z) * f, face(home.x, home.z, stand.x, stand.z)); pose(w, 'walk', time * 1.6 + i * 0.3); carryLogs(w, 0); }
        else if (s.st === 'chop' && t) {
          placeOn(w.g, stand.x, stand.z, face(stand.x, stand.z, t.x, t.z));
          var ph = (time * (kind === 'axe' ? 1.4 : 1) + i * 0.37) % 1;
          pose(w, kind === 'axe' ? 'chop' : 'saw', kind === 'axe' ? ph : time);
          if (kind === 'axe' && w.lastPh < 0.97 && ph >= 0.97) { W.hitTree(s.ti, stand); if (W.onCrewHit) W.onCrewHit(stand.x, stand.z); }
          if (kind === 'saw') { if (w.tool && w.tool.userData.chain) w.tool.userData.chain.position.z = (time * 3) % 0.05; if (Math.random() < 0.5) W.burst('saw', t.x, height(t.x, t.z) + 0.7, t.z, 1); if (Math.random() < 0.05) trees[s.ti] && (trees[s.ti].shake = 0.5); }
          w.lastPh = ph; carryLogs(w, 0);
        } else if ((s.st === 'back') && t) {
          var f2 = Math.min(1, s.t / Math.max(0.01, s.dur)); placeOn(w.g, stand.x + (home.x - stand.x) * f2, stand.z + (home.z - stand.z) * f2, face(stand.x, stand.z, home.x, home.z));
          var n = s.carry ? Math.min(3, Math.ceil(core.sum(s.carry) / 2)) : 0; pose(w, 'walk', time * 1.6 + i * 0.3, n > 0); carryLogs(w, n, s.carry ? Object.keys(s.carry)[0] : '');
        } else { placeOn(w.g, home.x, home.z, Math.PI); pose(w, s.st === 'stack' ? 'stand' : 'stand', 0, s.st === 'stack' && s.carry); carryLogs(w, s.st === 'stack' && s.carry ? 2 : 0, s.carry ? Object.keys(s.carry)[0] : ''); }
      });
    }
    // where a worker stands to cut a tree: a step short of it, on the side facing the camp
    function standPoint(t, from) { var dx = from.x - t.x, dz = from.z - t.z, l = Math.hypot(dx, dz) || 1, r = rid === 'giant' ? 2.1 : 1.15; return { x: t.x + dx / l * r, z: t.z + dz / l * r }; }
    W.standPoint = standPoint;
    var PILE = core.PILE;

    // ---------------------------------------------------------------- vehicles on the road
    var vehicles = [], roadTot = ROAD[ROAD.length - 1].d;
    // a point at distance d along the road (from the forest pile)
    function along(d) {
      d = Math.max(0, Math.min(roadTot, d));
      var lo = 0, hi = ROAD.length - 1; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (ROAD[mid].d <= d) lo = mid; else hi = mid; }
      var a = ROAD[lo], b = ROAD[hi], f = (d - a.d) / Math.max(1e-6, b.d - a.d);
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, ry: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    var dropD = (function () { var best = 0, bd = Infinity; ROAD.forEach(function (p) { var dd = Math.hypot(p.x - L.drop.x, p.z - L.drop.z); if (dd < bd) { bd = dd; best = p.d; } }); return best; })();
    function vStage() { var lv = R.lv.transport, st = D.STAGES.transport, k = 0; for (var i = 0; i < st.length; i++) if (lv >= st[i][0]) k = i; return Math.min(4, k); }
    var VCOL = ['#c44f35', '#3f6b9a', '#4f8a3a', '#d9a02a'];
    function syncVehicles() {
      var stage = vStage(), list = R.veh;
      while (vehicles.length < list.length) vehicles.push({ stage: -1 });
      vehicles.forEach(function (v, i) {
        var s = list[i];
        if (v.stage !== stage) {
          if (v.g) scene.remove(v.g);
          var made = M.vehicle(stage, VCOL[i % 4]); v.g = made.g; v.bed = made.bed; v.stage = stage;
          v.logs = new THREE.InstancedMesh(logGeo, MAT.std, made.bed.slots); v.logs.castShadow = true; v.logs.count = 0; v.g.add(v.logs);
          for (var ci = 0; ci < made.bed.slots; ci++) v.logs.setColorAt(ci, lin('#9a6a43'));
          if (made.pusher) { v.pusher = M.worker(SHIRTS[(i + 5) % SHIRTS.length]); v.pusher.g.position.set(0, 0, stage === 0 ? -1.2 : -2.3); v.g.add(v.pusher.g); } else v.pusher = null;
          var proxy = new THREE.Mesh(pickGeo, pickMat); proxy.scale.set(1.6, 2.4, 1.6); proxy.position.y = 1.2; proxy.userData.pick = { type: 'veh', i: i }; v.g.add(proxy);
          scene.add(v.g); v.shown = -1;
          if (stage > 0 && v.built !== undefined) W.burst('dust', v.g.position.x, 0.5, v.g.position.z, 10);
          v.built = true;
        }
        v.g.visible = !!s; if (!s) return;
        var d, back = false, lane = (i % 2 ? 0.55 : -0.55);
        // a vehicle's own length apart, so trucks waiting at the pile or the drop don't sit inside each other
        var gap = [1.6, 2.6, 4.8, 7, 9.5, 11][Math.min(5, stage)] || 2, near0 = 0.4 + i * gap, far = Math.max(near0 + 2, dropD - i * gap * 0.6);
        if (s.st === 'load') d = near0;
        else if (s.st === 'go') d = near0 + (far - near0) * smooth(0, 1, s.t / Math.max(0.01, s.dur));
        else if (s.st === 'drop') d = far;
        else { d = far - (far - near0) * smooth(0, 1, s.t / Math.max(0.01, s.dur)); back = true; }
        var p = along(d), ry = p.ry + (back ? Math.PI : 0);
        placeOn(v.g, p.x + Math.cos(p.ry) * lane, p.z - Math.sin(p.ry) * lane, ry);
        if (v.pusher) pose(v.pusher, s.st === 'go' || s.st === 'ret' ? 'walk' : 'stand', time * 1.6, false), v.pusher.armL.rotation.x = v.pusher.armR.rotation.x = -0.9;
        // the bed fills as it is loaded
        var load = core.sum(s.load || {}), n = Math.min(v.bed.slots, Math.ceil(v.bed.slots * load / Math.max(1e-9, core.vehCap(R))));
        if (s.st === 'load' && n === 0 && core.sum(R.pile) > 0) n = Math.min(v.bed.slots, Math.floor(s.t * 2));
        if (n !== v.shown) {
          v.shown = n; var b = v.bed, per = Math.max(1, Math.round(b.w / 0.42)), sp = Object.keys(s.load || {})[0] || 'pine', col = lin(HW.TINT[sp] || '#9a6a43');
          var long = b.l / 1.6 > 1.5;
          for (var k = 0; k < n; k++) {
            var row = Math.floor(k / per), x = ((k % per) - (per - 1) / 2) * 0.42;
            o3.position.set(b.x + x, b.y + row * 0.38, b.z); o3.rotation.set(0, Math.PI / 2, 0); o3.scale.set(long ? b.l / 1.6 : Math.min(1, b.l / 1.6), 1, 1); o3.updateMatrix();
            v.logs.setMatrixAt(k, o3.matrix); v.logs.setColorAt(k, col);
          }
          v.logs.count = n; v.logs.instanceMatrix.needsUpdate = true; if (v.logs.instanceColor) v.logs.instanceColor.needsUpdate = true;
        }
      });
    }
    // buyers' trucks leave the yard with what was sold
    var buyers = [], buyT = 0, BUYC = ['#3f6b9a', '#4f8a3a', '#7a4f9a', '#c44f35', '#2f7a72'];
    function stepBuyers(dt, rate) {
      buyT += dt * Math.min(0.5, rate * 0.08);
      if (buyT >= 1 && buyers.length < 4) { buyT = 0; var m = M.buyerTruck(BUYC[Math.floor(Math.random() * BUYC.length)]); scene.add(m); buyers.push({ m: m, d: dropD + 6 }); }
      for (var i = buyers.length - 1; i >= 0; i--) {
        var b = buyers[i]; b.d += dt * 7; var p = along(b.d); placeOn(b.m, p.x - Math.cos(p.ry) * 0.6, p.z + Math.sin(p.ry) * 0.6, p.ry);
        if (b.d > roadTot - 1) { scene.remove(b.m); buyers.splice(i, 1); }
      }
    }

    // ---------------------------------------------------------------- buildings (department stages and one-off builds)
    var blds = {}, plots = {};
    function stageOf(d) { var st = D.STAGES[d], lv = R.lv[d], k = -1; if (!st) return lv > 0 ? 0 : -1; for (var i = 0; i < st.length; i++) if (lv >= st[i][0]) k = i; return k; }
    function salesStage() { var k = stageOf('sales'); return k <= 0 ? 0 : k === 1 ? 1 : k === 2 ? 2 : 3; }
    function place(id, stage, at, pick) {
      var cur = blds[id], banner = !!(core.S.lup && core.S.lup.banner);
      if (cur && cur.stage === stage && cur.banner === banner) return cur;
      var fresh = !cur || cur.stage < 0;
      if (cur) scene.remove(cur.g);
      if (stage < 0) { blds[id] = { stage: -1, g: new THREE.Group() }; return blds[id]; }
      var made = M.building(id, stage, banner); made.g.position.set(at.x, height(at.x, at.z), at.z); made.g.rotation.y = at.ry || 0;
      made.g.traverse(function (o) { o.userData.pick = pick; });
      scene.add(made.g);
      blds[id] = { stage: stage, g: made.g, parts: made.parts, banner: banner, grow: cur && !buildingInit ? 0 : 1, at: at };
      if (cur && !buildingInit) { W.burst('dust', at.x, height(at.x, at.z) + 0.5, at.z, 18); if (W.onBuilt) W.onBuilt(id); }
      return blds[id];
    }
    var buildingInit = true;
    // a plot sign where a department hasn't been started yet (click it to open the panel)
    function plot(id, at, on, label) {
      var p = plots[id];
      if (!p) {
        var b = new Builder(); b.box(0, 0.7, 0, 0.1, 1.4, 0.1, '#6d4a2f'); b.box(0, 1.35, 0, 1.4, 0.7, 0.06, '#efe2c4'); b.box(0, 1.35, 0.04, 1.1, 0.08, 0.01, '#8d3b2a');
        for (var k = 0; k < 4; k++) b.box(-1.5 + k, 0.25, 1.4, 0.08, 0.5, 0.08, '#c4552d');
        p = plots[id] = b.mesh(); p.userData.pick = { type: 'dept', d: id }; scene.add(p);
      }
      on = !!on; p.visible = on; if (on) { p.position.set(at.x, height(at.x, at.z), at.z + 1.5); p.rotation.y = 0; }
    }
    function syncBuildings() {
      var deptAt = { sales: L.sales, sawmill: L.sawmill, factory: L.factory, forestry: L.nursery, harvest: L.tent };
      place('cabin', 0, L.cabin, { type: 'cabin' });
      place('sales', salesStage(), L.sales, { type: 'dept', d: 'sales' });
      ['sawmill', 'factory', 'forestry', 'harvest'].forEach(function (d) {
        var st = stageOf(d), s = d === 'harvest' ? (R.lv.harvest ? 0 : -1) : st < 0 ? -1 : Math.min(2, st);
        place(d, s, deptAt[d], { type: 'dept', d: d });
        plot(d, deptAt[d], s < 0 && !core.locked(rid, d) && d !== 'harvest', d);
      });
      core.builds(rid).forEach(function (bd) {
        var at = L.builds[bd.id]; if (!at) return;
        place('b_' + bd.id, R.builds[bd.id] ? 0 : -1, at, { type: 'build', b: bd.id });
        // the building function is keyed by its id
      });
      buildingInit = false;
    }
    // building: id 'b_x' draws building x
    var origBuilding = M.building;
    M.building = function (id, stage, banner) { return origBuilding(id.indexOf('b_') === 0 ? id.slice(2) : id, stage, banner); };
    function stepBuildings(dt) {
      for (var id in blds) {
        var b = blds[id]; if (b.stage < 0 || !b.g) continue;
        if (b.grow < 1) {
          b.grow = Math.min(1, b.grow + dt / 1.6);
          var e = 1 - Math.pow(1 - b.grow, 3); b.g.scale.set(1, Math.max(0.02, e), 1);
          if (Math.random() < 0.3) W.burst('dust', b.at.x + (Math.random() - 0.5) * 4, height(b.at.x, b.at.z) + 0.2, b.at.z + (Math.random() - 0.5) * 4, 1);
        }
      }
    }

    // ---------------------------------------------------------------- machines at work
    var beltLogs = [], flyers = [];
    function stepMachines(dt) {
      var mill = blds.sawmill, working = R.lv.sawmill && core.actual(rid, 'sawmill') > 0.01;
      if (mill && mill.parts && mill.parts.bladeMesh) {
        mill.spin = (mill.spin || 0) + dt * (working ? 18 : Math.max(0, (mill.spinV || 0) - dt * 6));
        mill.spinV = working ? 18 : Math.max(0, (mill.spinV || 0) - dt * 6);
        mill.parts.bladeMesh.rotation.y = mill.spin;
        if (working && Math.random() < 0.6) { var p = new THREE.Vector3(mill.parts.dust.x, mill.parts.dust.y, mill.parts.dust.z); mill.g.localToWorld(p); W.burst('saw', p.x, p.y, p.z, 2); }
        // logs ride the belt in, planks ride out
        var belt = mill.parts.belt;
        if (beltLogs.length === 0) for (var i = 0; i < 4; i++) { var bm = new THREE.Mesh(logGeo, woodMat('pine')); bm.castShadow = true; mill.g.add(bm); beltLogs.push({ m: bm, f: i * 0.25 }); }
        beltLogs.forEach(function (b, k) {
          if (b.m.parent !== mill.g) mill.g.add(b.m);
          if (working) b.f = (b.f + dt * 0.22) % 1;
          var x = belt.x1 + (belt.x0 - belt.x1) * b.f; b.m.position.set(x, belt.y + 0.15, belt.z); b.m.rotation.set(0, 0, 0);
          var log = x > mill.parts.blade.x, sp = Object.keys(R.yard)[0] || 'pine'; b.m.geometry = log ? logGeo : plankGeo; b.m.material = woodMat(sp, !log); b.m.scale.set(log ? 0.6 : 0.8, 1, 1);
          b.m.visible = working;
        });
      }
      ['cabin', 'factory', 'b_bunk'].forEach(function (id) {
        var b = blds[id]; if (!b || !b.parts || !b.parts.smoke || b.grow < 1) return;
        var on = id !== 'factory' || (R.lv.factory && core.actual(rid, 'factory') > 0.01);
        if (on && Math.random() < dt * (id === 'factory' ? 4 : 1.2)) { var p = new THREE.Vector3(b.parts.smoke.x, b.parts.smoke.y, b.parts.smoke.z); b.g.localToWorld(p); W.burst('smoke', p.x, p.y, p.z, 1); }
      });
      var off = blds.b_office; if (off && off.parts && off.parts.flagMesh) off.parts.flagMesh.rotation.y = Math.sin(time * 3) * 0.25;
      // logs flying to the yard (the auto-collect perk)
      for (var j = flyers.length - 1; j >= 0; j--) {
        var f = flyers[j]; f.t += dt / f.dur; var t = Math.min(1, f.t);
        f.m.position.set(f.a.x + (f.b.x - f.a.x) * t, f.a.y + (f.b.y - f.a.y) * t + Math.sin(t * Math.PI) * f.arc, f.a.z + (f.b.z - f.a.z) * t);
        f.m.rotation.set(t * 8, t * 3, 0);
        if (t >= 1) { scene.remove(f.m); flyers.splice(j, 1); W.burst('spark', f.b.x, f.b.y + 0.4, f.b.z, 4); }
      }
    }
    W.flyLogs = function (from, n, sp) {
      var to = R.lv.sawmill ? L.millYard : L.depot;
      for (var i = 0; i < Math.min(5, n); i++) {
        var m = new THREE.Mesh(logGeo, MAT.gold); m.scale.setScalar(0.7); scene.add(m);
        flyers.push({ m: m, a: { x: from.x, y: height(from.x, from.z) + 0.6, z: from.z }, b: { x: to.x + (Math.random() - 0.5) * 2, y: height(to.x, to.z) + 0.6, z: to.z + (Math.random() - 0.5) * 2 }, t: -i * 0.12, dur: 1.3, arc: 6 + i });
      }
    };

    // ---------------------------------------------------------------- birds
    var birds = [];
    function makeBirds() {
      birds.forEach(function (b) { scene.remove(b.g); }); birds = [];
      for (var f = 0; f < 2; f++) for (var i = 0; i < 5; i++) { var g = M.bird(); scene.add(g); birds.push({ g: g, f: f, i: i, ph: Math.random() * 6 }); }
    }
    function stepBirds() {
      birds.forEach(function (b) {
        var a = time * (0.12 + b.f * 0.04) + b.f * 3, cx = b.f ? -10 : 12, cz = b.f ? -20 : 0, r = 34 + b.f * 10;
        var off = (b.i - 2) * 1.6, x = cx + Math.cos(a) * r + Math.cos(a + 1.6) * off * 0.5 - Math.abs(b.i - 2) * Math.cos(a) * 1.2, z = cz + Math.sin(a) * r + Math.sin(a + 1.6) * off * 0.5 - Math.abs(b.i - 2) * Math.sin(a) * 1.2;
        b.g.position.set(x, 22 + b.f * 4 + Math.sin(time + b.i) * 0.6, z); b.g.rotation.y = -a;
        var fl = Math.sin(time * 9 + b.ph) * 0.6; b.g.userData.wings[0].rotation.z = fl; b.g.userData.wings[1].rotation.z = -fl;
      });
    }

    // ---------------------------------------------------------------- the player (moved and posed by game.js)
    W.player = M.worker('#b23a2a', '#2f6b4a', '#e8b98f'); scene.add(W.player.g);
    var pproxy = new THREE.Mesh(pickGeo, pickMat); pproxy.scale.set(0.6, 2, 0.6); pproxy.position.y = 1; pproxy.userData.pick = { type: 'player' }; W.player.g.add(pproxy);
    W.rig = null;
    // a ring marker under the selected thing, and a bouncing arrow over the next thing to do
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 28), new THREE.MeshBasicMaterial({ color: lin('#f2c94c'), transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    var arrowB = new Builder(); arrowB.cone(0, 0, 0, 0.75, 1.3, '#ffd23a', 4); arrowB.cyl(0, 1.2, 0, 0.26, 0.26, 1.2, '#ffd23a', 6);
    var arrow = new THREE.Mesh(arrowB.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); arrow.rotation.x = Math.PI; arrow.visible = false; scene.add(arrow);
    W.mark = function (x, z, r) { ring.visible = x != null; if (x != null) { ring.position.set(x, height(x, z) + 0.06, z); ring.scale.setScalar(r || 1); } };
    W.pointAt = function (x, z, h) { arrow.visible = x != null; if (x != null) { arrow.userData.x = x; arrow.userData.z = z; arrow.userData.h = h || 3; } };

    // ---------------------------------------------------------------- region
    W.setRegion = function (id) {
      rid = id; R = core.S.regions[id]; look = REG[id] || REG.valley;
      while (regionRoot.children.length) { var c = regionRoot.children.pop(); if (c.geometry) c.geometry.dispose(); }
      decor = []; road = null;
      buildTerrain(); buildDecor(); makeTrees();
      for (var b in blds) if (blds[b].g) scene.remove(blds[b].g); blds = {}; buildingInit = true;
      for (var p in plots) plots[p].visible = false;
      crew.forEach(function (w) { scene.remove(w.g); }); crew = [];
      vehicles.forEach(function (v) { if (v.g) scene.remove(v.g); }); vehicles = [];
      beltLogs.forEach(function (b) { if (b.m.parent) b.m.parent.remove(b.m); }); beltLogs = [];
      falling.forEach(function (f) { scene.remove(f.pivot); }); falling = [];
      buyers.forEach(function (b) { scene.remove(b.m); }); buyers = [];
      for (var k in piles) piles[k].key = '';
      if (!birds.length) makeBirds();
      roadKey = '';
      syncBuildings();
    };
    W.region = function () { return rid; };
    var roadKey = '';
    W.setQuality = function (q) {
      quality = q;
      sun.castShadow = q !== 'low';
      var size = q === 'high' ? 2048 : 1024;
      if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      if (rid) W.setRegion(rid);
    };

    // ---------------------------------------------------------------- per frame
    W.update = function (dt, focus) {
      time += dt;
      R = core.S.regions[rid];
      var S = core.S, n = core.spotCount(rid), caps = core.caps(R);
      for (var i = 0; i < trees.length; i++) syncTree(trees[i], R.trees[i], i < n);
      stepFalling(dt);
      syncCrew(dt); syncVehicles(); syncBuildings(); stepBuildings(dt); stepMachines(dt);
      var rk = (R.builds.road ? 1 : 0) + (R.builds.gravel ? 2 : 0); if (rk + '' !== roadKey) { roadKey = rk + ''; buildRoad(); }
      // piles
      fullSign('forest', 3.6, -7.4, setPile(piles.forest, R.pile, caps.pile, 'logs') && core.sum(R.pile) >= caps.pile * 0.98);
      setPile(piles.millYard, R.yard, Math.max(8, Math.min(caps.yard, core.millRate(R) * 20 + 4)), 'logs');
      fullSign('depot', 4.2, 13.2, core.units(R.depot) >= caps.depot * 0.98);
      setPile(piles.depotLogs, R.depot.logs, caps.depot, 'logs');
      setPile(piles.depotPlanks, R.depot.planks, caps.depot * 2, 'planks');
      setPile(piles.depotGoods, R.depot.goods, caps.depot / 2, 'goods');
      setPile(piles.bin, R.bin, Math.max(16, Math.min(caps.bin, core.factRate(R) * 20 + 8)), 'planks');
      // logs on the ground where you felled trees
      var gk = R.ground.map(function (g) { return g.i + ':' + core.sum(g.logs).toFixed(1); }).join(','), P = piles.ground;
      if (gk !== P.key) {
        P.key = gk; var k = 0, sp = core.spotsOf(rid);
        R.ground.forEach(function (g) {
          var s = sp[g.i], cnt = Math.min(6, Math.ceil(core.sum(g.logs) / 1.0)), spc = Object.keys(g.logs)[0], col = lin(HW.TINT[spc] || '#9a6a43'), dir = (g.i * 2.3) % 6.28;
          for (var j = 0; j < cnt && k < P.max; j++) {
            var row = j < 3 ? 0 : j < 5 ? 1 : 2, x = (row === 0 ? j - 1 : row === 1 ? j - 3.5 : 0) * 0.42;
            o3.position.set(s.x + 1.6 + Math.cos(dir) * x, height(s.x, s.z) + 0.2 + row * 0.36, s.z + 1.2 + Math.sin(dir) * x); o3.rotation.set(0, -dir, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
            P.m.setMatrixAt(k, o3.matrix); P.m.setColorAt(k, col); k++;
          }
        });
        P.m.count = k; P.m.instanceMatrix.needsUpdate = true; if (P.m.instanceColor) P.m.instanceColor.needsUpdate = true;
      }
      stepBuyers(dt, core.actual(rid, 'sales'));
      stepParticles(dt); stepBirds();
      if (arrow.visible) { var ax = arrow.userData.x, az = arrow.userData.z; arrow.position.set(ax, height(ax, az) + arrow.userData.h + Math.abs(Math.sin(time * 3)) * 0.6, az); arrow.rotation.y = time * 2; }
      if (ring.visible) ring.material.opacity = 0.6 + Math.sin(time * 5) * 0.3;
      water.material.opacity = 0.84 + Math.sin(time) * 0.03;
      // the shadow box follows what you look at
      if (focus) { sun.target.position.set(focus.x, 0, focus.z); sun.position.set(focus.x - 30, 50, focus.z + 25); }
    };
    W.groundLogsAt = function (gi) { var g = R.ground[gi], s = core.spotsOf(rid)[g.i]; return { x: s.x + 1.6, z: s.z + 1.2 }; };

    // ---------------------------------------------------------------- picking
    var ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
    W.pick = function (nx, ny) {
      v2.set(nx, ny); ray.setFromCamera(v2, camera);
      var objs = [];
      trees.forEach(function (e) { if (e.root.visible) objs.push(e.proxy); });
      crew.forEach(function (w) { if (w.g.visible) objs.push(w.g); });
      vehicles.forEach(function (v) { if (v.g && v.g.visible) objs.push(v.g); });
      for (var b in blds) if (blds[b].g && blds[b].stage >= 0) objs.push(blds[b].g);
      for (var p in plots) if (plots[p].visible) objs.push(plots[p]);
      objs.push(piles.forest.m, piles.depotLogs.m, piles.depotPlanks.m, piles.depotGoods.m, piles.millYard.m);
      var hits = ray.intersectObjects(objs, true);
      for (var i = 0; i < hits.length; i++) {
        var o = hits[i].object; while (o && !o.userData.pick && o.parent) o = o.parent;
        if (o && o.userData.pick) return Object.assign({ point: hits[i].point }, o.userData.pick);
        if (hits[i].object === piles.forest.m) return { type: 'pile', point: hits[i].point };
        if (hits[i].object === piles.millYard.m) return { type: 'dept', d: 'sawmill', point: hits[i].point };
        if (hits[i].object === piles.depotLogs.m || hits[i].object === piles.depotPlanks.m || hits[i].object === piles.depotGoods.m) return { type: 'dept', d: 'sales', point: hits[i].point };
      }
      // logs on the ground: nearest pile within 2 m of where the ray meets the ground
      var gh = ray.intersectObject(terrain, false)[0];
      if (gh) {
        var best = -1, bd = 2.6;
        R.ground.forEach(function (g, gi) { var at = W.groundLogsAt(gi), d = Math.hypot(at.x - gh.point.x, at.z - gh.point.z); if (d < bd) { bd = d; best = gi; } });
        if (best >= 0) return { type: 'logs', gi: best, point: gh.point };
        return { type: 'ground', point: gh.point };
      }
      return null;
    };
    W.toScreen = function (x, y, z, w, h) { var v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, on: v.z < 1 }; };
    W.treePos = function (i) { var e = trees[i]; if (!e) return null; var v = new THREE.Vector3(); (e.obj ? e.obj.g : e.root).getWorldPosition(v); return { x: v.x, z: v.z, h: e.obj ? e.obj.h : 3, r: e.obj ? e.obj.r : 0.3 }; };
    W.crewPos = function (i) { var w = crew[i]; return w ? { x: w.g.position.x, z: w.g.position.z } : null; };
    W.vehPos = function (i) { var v = vehicles[i]; return v && v.g ? { x: v.g.position.x, z: v.g.position.z } : null; };
    W.debug = function () { return { full: Object.keys(fullSigns).map(function (k) { var s = fullSigns[k]; return k + ':' + s.visible + '@' + s.position.x.toFixed(1) + ',' + s.position.z.toFixed(1); }), plots: Object.keys(plots).map(function (k) { return k + ':' + plots[k].visible + '@' + plots[k].position.x.toFixed(1) + ',' + plots[k].position.z.toFixed(1); }) }; };
    W.counts = function () { return { parts: parts.length, falling: falling.length, crew: crew.length, veh: vehicles.length, trees: trees.length }; };
    return W;
  };
})();
