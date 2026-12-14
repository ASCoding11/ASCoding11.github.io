/*
 * Heartwood forest: the three.js scene. It draws what core.js says is there (trees, piles, people, pads) and plays the
 * little shows when something happens (core.ev events passed to handle()): a tree shaking and falling, logs hopping
 * onto a back, planks flying into the truck, confetti when a pad builds something. Nothing here changes the economy.
 *
 * W = HW.makeWorld(renderer, core)
 *   W.update(dt, t)        follow the state; call once a frame before W.render()
 *   W.handle(e)            an event from core.ev
 *   W.toScreen(x, y, z)    a point in the world on the page, for the HUD's labels ({ x, y, on })
 *   W.setQuality('low' | 'medium' | 'high'), W.resize(w, h), W.shake(amount), W.setGold(on), W.goal = core.goal()
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, D = HW.DATA, lin = M.lin;
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function back(k) { k = Math.max(0, Math.min(1, k)); var c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

  HW.makeWorld = function (renderer, core) {
    var S = function () { return core.S; };
    var scene = new THREE.Scene();
    var SKY = '#8fdcff';
    scene.background = lin(SKY);
    scene.fog = new THREE.Fog(lin('#bfeaff'), 46, 95);
    var camera = new THREE.PerspectiveCamera(38, 1, 0.5, 220);

    // ---------------------------------------------------------------- light
    var hemi = new THREE.HemisphereLight(lin('#d6f1ff'), lin('#7fd36a'), 0.62); scene.add(hemi);
    var sun = new THREE.DirectionalLight(lin('#fff4dc'), 0.78);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    var sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 90;
    scene.add(sun); scene.add(sun.target);
    var amb = new THREE.AmbientLight(lin('#ffffff'), 0.12); scene.add(amb);

    // ---------------------------------------------------------------- ground
    var AREA_COL = { meadow: '#86e05c', forest: '#5fd36e', hills: '#f2c45a', redwoods: '#49c98a' };
    var base = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), M.mat('#76d257')); base.rotation.x = -Math.PI / 2; base.position.y = -0.02; base.receiveShadow = true; scene.add(base);
    var areaFx = {};
    D.AREAS.forEach(function (a) {
      var r = a.rect, w = r[1] - r[0], d = r[3] - r[2];
      var g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.mat(AREA_COL[a.id])); g.rotation.x = -Math.PI / 2; g.position.set((r[0] + r[1]) / 2, 0, (r[2] + r[3]) / 2); g.receiveShadow = true; scene.add(g);
      // a shade over areas still to open
      var shade = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.basic('#ffffff', { transparent: true, opacity: 0.3, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.set((r[0] + r[1]) / 2, 0.015, (r[2] + r[3]) / 2); scene.add(shade);
      areaFx[a.id] = { ground: g, shade: shade, fences: [] };
    });
    // fences between the meadow and the closed areas
    function addFence(aid, x1, z1, x2, z2) {
      var len = Math.hypot(x2 - x1, z2 - z1), f = M.fence(len); f.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); f.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      scene.add(f); areaFx[aid].fences.push(f);
    }
    addFence('forest', 12, -10, 12, 12); addFence('forest', 12, -12, 34, -12); addFence('forest', 34, -12, 34, 12);
    addFence('hills', -12, -10, -12, 12); addFence('hills', -34, -12, -12, -12); addFence('hills', -34, -12, -34, 12);
    addFence('redwoods', -12, -10, 12, -10); addFence('redwoods', -16, -38, 16, -38); addFence('redwoods', -16, -38, -16, -10); addFence('redwoods', 16, -38, 16, -10);
    // the south edge: a stream with a little bridge, flowers beyond
    var stream = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.4), M.basic('#4fc3ff')); stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.01, 14.6); scene.add(stream);
    var bankA = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.5), M.basic('#e9d38f')); bankA.rotation.x = -Math.PI / 2; bankA.position.set(0, 0.012, 12.75); scene.add(bankA);
    var bankB = bankA.clone(); bankB.position.z = 16.45; scene.add(bankB);
    var streamTex = (function () { var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; var x = cv.getContext('2d'); x.fillStyle = 'rgba(255,255,255,0)'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; for (var i = 0; i < 4; i++) { x.beginPath(); x.moveTo(i * 16, 20 + (i % 2) * 22); x.lineTo(i * 16 + 10, 20 + (i % 2) * 22); x.stroke(); } var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 1); return t; })();
    var ripple = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.4), new THREE.MeshBasicMaterial({ map: streamTex, transparent: true, depthWrite: false })); ripple.rotation.x = -Math.PI / 2; ripple.position.set(0, 0.02, 14.6); scene.add(ripple);
    // sandy paths between the places you walk most
    var pathM = M.mat('#f6dc96');
    function path(x1, z1, x2, z2, w) {
      var len = Math.hypot(x2 - x1, z2 - z1), p = new THREE.Mesh(new THREE.PlaneGeometry(len + w, w), pathM);
      p.rotation.x = -Math.PI / 2; p.rotation.z = Math.atan2(z2 - z1, x2 - x1) * -1; p.position.set((x1 + x2) / 2, 0.008, (z1 + z2) / 2); p.receiveShadow = true; scene.add(p);
    }
    path(-1.5, -3, 5.5, -3, 2.4); path(5.5, -3, 7.5, 2.6, 2.2); path(7.5, 2.6, 7.5, 7.2, 2.2); path(0, 5.5, 7.5, 7.2, 1.6); path(-3.5, 1, -1.5, -3, 1.6); path(0, 10, 0, 5.5, 1.4);
    path(7, -3, 24, 2, 1.8); path(-12, 2, -24, 2, 1.6); path(-1.5, -6, -1.5, -24, 1.8);

    // scattered flowers, bushes, rocks (instanced; kept off the places you walk to)
    var keep = [];
    D.TREES.forEach(function (t) { keep.push([t.x, t.z, 1.6]); });
    D.PADS.forEach(function (p) { keep.push([p.x, p.z, 1.8]); });
    for (var sk in D.STATIONS) { var sd = D.STATIONS[sk]; keep.push([sd.in[0], sd.in[1], 2], [sd.out[0], sd.out[1], 2]); var bb = sd.body; keep.push([(bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2, 3.4]); }
    keep.push([D.MARKET.sell[0], D.MARKET.sell[1], 2], [D.MARKET.cash[0], D.MARKET.cash[1], 2], [10.6, 4.9, 3.8], [D.LEGACY.stone[0], D.LEGACY.stone[1], 2], [D.LEGACY.zone[0], D.LEGACY.zone[1], 2], [D.PLAYER.start[0], D.PLAYER.start[1], 2]);
    function free(x, z) { for (var i = 0; i < keep.length; i++) { var k = keep[i]; if ((x - k[0]) * (x - k[0]) + (z - k[1]) * (z - k[1]) < k[2] * k[2]) return false; } return Math.abs(z - 14.6) > 2.3; }
    function scatter(geo, mat, n, seed, colors, sMin, sMax, y, area) {
      var r = rng(seed), m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color(), k = 0, tries = 0;
      while (k < n && tries < n * 30) {
        tries++;
        var x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]);
        if (!free(x, z)) continue;
        var s = sMin + r() * (sMax - sMin);
        o.position.set(x, y * s, z); o.scale.setScalar(s); o.rotation.set(0, r() * 6.28, 0); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
        c.copy(lin(colors[Math.floor(r() * colors.length)])); m.setColorAt(k, c); k++;
      }
      m.count = k; m.castShadow = false; m.receiveShadow = true; scene.add(m); return m;
    }
    var deco = [];
    deco.push(scatter(new THREE.IcosahedronGeometry(0.16, 0), M.mat('#ffffff'), 360, 11, ['#ff5d8f', '#ffd23f', '#ffffff', '#b28dff', '#ff9f1c', '#4fc3ff'], 0.7, 1.3, 0.6, [-60, 60, -60, 40]));
    deco.push(scatter(new THREE.IcosahedronGeometry(0.6, 1), M.mat('#ffffff'), 90, 12, ['#3fcf5a', '#5be36f', '#2fb64c', '#7ee36a'], 0.6, 1.3, 0.45, [-60, 60, -60, 40]));
    deco.push(scatter(new THREE.DodecahedronGeometry(0.45, 0), M.mat('#ffffff'), 50, 13, ['#c9d1e0', '#aab4c8', '#e0e6f0'], 0.5, 1.2, 0.3, [-60, 60, -60, 40]));
    // a thick wood all around the edge of the map
    (function () {
      var r = rng(77), coneG = new THREE.ConeGeometry(1.4, 3.6, 7), ballG = new THREE.IcosahedronGeometry(1.5, 1), trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1.4, 6);
      var cones = [], balls = [];
      for (var i = 0; i < 900 && cones.length + balls.length < 420; i++) {
        var x = -70 + r() * 140, z = -70 + r() * 110;
        var inside = (x > -36 && x < 36 && z > -40 && z < 12.5);
        if (inside || (z > 12 && z < 19 && Math.abs(x) < 70)) continue;
        (r() < 0.55 ? cones : balls).push([x, z, 0.8 + r() * 0.8, r()]);
      }
      function inst(geo, list, cols, y) {
        var m = new THREE.InstancedMesh(geo, M.mat('#ffffff'), list.length), o = new THREE.Object3D(), c = new THREE.Color();
        list.forEach(function (q, i) { o.position.set(q[0], y * q[2], q[1]); o.scale.setScalar(q[2]); o.rotation.set(0, q[3] * 6, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.copy(lin(cols[Math.floor(q[3] * cols.length)])); m.setColorAt(i, c); });
        m.castShadow = false; m.receiveShadow = false; scene.add(m);
      }
      inst(coneG, cones, ['#2fb64c', '#3fcf5a', '#27a046'], 2.9);
      inst(ballG, balls, ['#6cc22c', '#86d93a', '#ff7a45', '#ffb13b', '#ff5d8f'], 2.6);
      inst(trunkG, cones.concat(balls), ['#8b5530'], 0.7);
    })();

    // ---------------------------------------------------------------- buildings and zones
    var ST = {};
    function buildStation(k) {
      var sd = D.STATIONS[k], g = k === 'saw' ? M.sawmill(sd) : M.workshop(sd);
      scene.add(g);
      var zin = M.zone('down', '#3f8cff'), zout = M.zone('up', '#2ec46b');
      zin.position.set(sd.in[0], 0, sd.in[1]); zout.position.set(sd.out[0], 0, sd.out[1]); scene.add(zin); scene.add(zout);
      var pallet = M.rbox(1.5, 0.16, 1.2, '#c98b4b', sd.out[0], 0.08, sd.out[1] - 1.1); scene.add(pallet);
      ST[k] = { g: g, zin: zin, zout: zout, pallet: pallet, inItems: [], outItems: [], shown: false, pop: 1, run: 0, belt: 0 };
    }
    for (var k0 in D.STATIONS) buildStation(k0);
    var market = M.market(D.MARKET); scene.add(market);
    var zSell = M.zone('$', '#ff9f1c'); zSell.position.set(D.MARKET.sell[0], 0, D.MARKET.sell[1]); scene.add(zSell);
    var zCash = M.zone('$', '#2ec46b'); zCash.position.set(D.MARKET.cash[0], 0, D.MARKET.cash[1]); scene.add(zCash);
    var stone = M.stone(); stone.position.set(D.LEGACY.stone[0], 0, D.LEGACY.stone[1]); scene.add(stone);
    var zStone = M.zone('star', '#9b7bff'); zStone.position.set(D.LEGACY.zone[0], 0, D.LEGACY.zone[1]); scene.add(zStone);

    // ---------------------------------------------------------------- trees
    var TR = D.TREES.map(function (t, i) {
      var m = M.tree(t.sp, i * 131 + 7); m.position.set(t.x, 0, t.z); scene.add(m);
      var logs = [];
      for (var j = 0; j < D.SPECIES[t.sp].logs; j++) { var l = M.item('log'); var a = j * 2.1 + i; l.position.set(t.x + Math.cos(a) * (0.9 + 0.15 * (j % 2)), 0, t.z + Math.sin(a) * (0.9 + 0.15 * (j % 2))); l.rotation.y = a + 1.2; l.visible = false; scene.add(l); logs.push(l); }
      return { m: m, logs: logs, st: -1, fall: 0, fallDir: 0, shake: 0, pop: 1, sap: 0 };
    });

    // ---------------------------------------------------------------- pads
    var PD = {};
    D.PADS.forEach(function (p) {
      var g = M.padMesh(D.PADR); g.position.set(p.x, 0, p.z); g.visible = false; scene.add(g);
      PD[p.id] = { g: g, vis: false, pop: 0, fill: 0 };
    });

    // ---------------------------------------------------------------- people
    var LOOK = {
      player: { shirt: '#e8453c', stripe: '#a82620', pants: '#3c6fd8', hat: '#ffb21f', cuff: '#ffffff' },
      jack: { shirt: '#36c46b', stripe: '#1f8a49', pants: '#6a4a2c', hat: '#ffd23f', hatKind: 'hard', beard: '#3b2a1a', skin: '#e0a679' },
      carry: { shirt: '#3f8cff', stripe: '#2a62c4', pants: '#2b2d42', hat: '#ff9f1c', hatKind: 'cap', beard: '', skin: '#f6c9a0', axe: false },
      cashier: { shirt: '#b28dff', plaid: false, apron: '#ffffff', pants: '#2b2d42', hat: '#ff5d8f', hatKind: 'cap', beard: '', skin: '#c98d62', axe: false }
    };
    var player = M.person(LOOK.player); player.scale.setScalar(1.25); scene.add(player);
    var people = [];   // helpers, by index in core.H
    function helperMesh(i) {
      if (people[i]) return people[i];
      var h = core.H[i], m = M.person(LOOK[h.role]); m.position.set(h.x, 0, h.z); scene.add(m);
      people[i] = { m: m, x: h.x, z: h.z, yaw: 0, pop: 0, stack: [] };
      return people[i];
    }
    var pv = { x: S().p.x, z: S().p.z, yaw: 0, stack: [] };
    var gold = false, goldSpark = 0;
    function setGold(on) {
      gold = !!on;
      player.userData.blade.material = M.mat(gold ? '#ffd23f' : '#cfd8e3', gold ? { emissive: '#7a5200' } : null);
    }

    // ---------------------------------------------------------------- items: stacks and things in the air
    var pool = { log: [], plank: [], furn: [] }, used = { log: 0, plank: 0, furn: 0 };
    function take(k) {
      var arr = pool[k];
      if (used[k] >= arr.length) { var m = M.item(k); scene.add(m); arr.push(m); }
      var it = arr[used[k]++]; it.visible = true; return it;
    }
    function resetPool() { for (var k in pool) used[k] = 0; }
    function hidePool() { for (var k in pool) for (var i = used[k]; i < pool[k].length; i++) pool[k][i].visible = false; }
    var flights = [];  // { k, from: Vector3, to: fn() -> Vector3, t, dur, holder, arc, spin, onEnd }
    var inbound = {};  // items still flying to a holder ('p' or helper index): not drawn on its stack yet
    function holderKey(who) { return who < 0 ? 'p' : String(who); }
    var V = new THREE.Vector3();
    function backTop(who, extra) {
      var g = who < 0 ? player : people[who] ? people[who].m : null;
      if (!g) return new THREE.Vector3();
      var st = who < 0 ? S().p.stack : core.H[who] ? core.H[who].carry : [];
      var h = 0; for (var i = 0; i < st.length - (extra || 0) && i < st.length; i++) h += M.ITEM[st[i][0]].h;
      var b = g.userData.back; b.updateMatrixWorld(true);
      return b.localToWorld(new THREE.Vector3(0, 0.35 + h, 0));
    }
    function fly(k, from, toFn, dur, who, opt) {
      opt = opt || {};
      if (who != null && opt.into) { var hk = holderKey(who); inbound[hk] = (inbound[hk] || 0) + 1; }
      flights.push({ k: k, from: from.clone(), to: toFn, t: -(opt.delay || 0), dur: dur, who: who, into: !!opt.into, arc: opt.arc == null ? 1.6 : opt.arc, spin: (Math.random() - 0.5) * 8, end: opt.end });
    }

    // ---------------------------------------------------------------- particles (chips, leaves, sawdust, confetti, sparkles)
    var PMAX = 700, pGeo = new THREE.BoxGeometry(1, 1, 1), pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), PMAX);
    pMesh.frustumCulled = false; pMesh.count = 0; scene.add(pMesh);
    pMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PMAX * 3), 3);
    var parts = [], tmpO = new THREE.Object3D(), tmpC = new THREE.Color();
    function burst(x, y, z, n, cols, o) {
      o = o || {};
      for (var i = 0; i < n && parts.length < PMAX; i++) {
        var a = Math.random() * 6.283, sp = (o.speed || 3) * (0.4 + Math.random() * 0.8);
        parts.push({ x: x, y: y, z: z, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: (o.up || 3) * (0.5 + Math.random()), life: (o.life || 0.9) * (0.6 + Math.random() * 0.6), t: 0,
          s: (o.size || 0.12) * (0.6 + Math.random() * 0.8), c: lin(cols[Math.floor(Math.random() * cols.length)]), g: o.g == null ? 9 : o.g, flat: !!o.flat, rx: Math.random() * 6, ry: Math.random() * 6, drag: o.drag || 0 });
      }
    }
    var CONF = ['#ff5d8f', '#ffd23f', '#3f8cff', '#2ec46b', '#ff9f1c', '#b28dff', '#ffffff'];
    function confetti(x, z, n) { burst(x, 1, z, n || 90, CONF, { speed: 5, up: 7, life: 2.2, size: 0.18, g: 6, flat: true, drag: 1.4 }); }

    // ---------------------------------------------------------------- the goal marker
    var arrow = new THREE.Group(); scene.add(arrow);
    var chev = new THREE.Mesh(new THREE.ShapeGeometry((function () { var s = new THREE.Shape(); s.moveTo(0, 0.75); s.lineTo(0.55, 0); s.lineTo(0.28, 0); s.lineTo(0, 0.38); s.lineTo(-0.28, 0); s.lineTo(-0.55, 0); s.lineTo(0, 0.75); return s; })()), M.basic('#ffffff', { transparent: true, opacity: 0.95, depthWrite: false }));
    chev.rotation.x = -Math.PI / 2; chev.position.set(0, 0.06, -1.6); arrow.add(chev);
    var bring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 32), M.basic('#ffd23f', { transparent: true, opacity: 0.8, depthWrite: false })); bring.rotation.x = -Math.PI / 2; bring.position.y = 0.05; scene.add(bring);

    // ---------------------------------------------------------------- quality
    var W = { scene: scene, camera: camera, goal: null, gold: false };
    W.setQuality = function (q) {
      var sh = q !== 'low';
      renderer.shadowMap.enabled = sh; sun.castShadow = sh;
      sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      deco[0].visible = q !== 'low';
      scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
    };
    W.setGold = setGold;
    var camW = 1, camH = 1, portrait = false;
    W.resize = function (w, h) { camW = w; camH = h; portrait = h > w * 1.05; camera.aspect = w / h; camera.fov = portrait ? 46 : 38; camera.updateProjectionMatrix(); };
    var shakeA = 0;
    W.shake = function (a) { shakeA = Math.min(0.6, shakeA + a); };
    W.toScreen = function (x, y, z) {
      V.set(x, y, z).project(camera);
      return { x: (V.x + 1) / 2 * camW, y: (1 - V.y) / 2 * camH, on: V.z < 1 && V.x > -1.2 && V.x < 1.2 && V.y > -1.2 && V.y < 1.3 };
    };
    W.player = player;
    W.headPos = function () { return backTop(-1).add(new THREE.Vector3(0, 0.5, 0)); };
    W.treeTop = function (i) { return 3.3 * TR[i].m.userData.size; };
    W.padPos = function (id) { var p = core.PAD[id]; return new THREE.Vector3(p.x, 0.2, p.z); };

    // ---------------------------------------------------------------- events
    function treePos(i, y) { var t = D.TREES[i]; return new THREE.Vector3(t.x, y || 0, t.z); }
    function stationIn(k) { var u = ST[k].g.userData; return new THREE.Vector3(u.inPt[0], 0.8, u.inPt[1]); }
    function stationOut(k) { var u = ST[k].g.userData; return new THREE.Vector3(u.outPt[0], 0.4, u.outPt[1]); }
    function nearP(x, z) { return Math.hypot(x - pv.x, z - pv.z); }
    W.handle = function (e) {
      var A = HW.Audio, t, i;
      switch (e.e) {
        case 'hit':
          t = D.TREES[e.tree]; TR[e.tree].shake = 1;
          burst(t.x, 1.0, t.z, e.who < 0 ? 7 : 3, ['#f5cf8e', '#d99a52', '#fff1cc'], { speed: 3, up: 3, life: 0.6, size: 0.1 });
          burst(t.x, 2.2 * TR[e.tree].m.userData.size, t.z, e.who < 0 ? 5 : 2, [TR[e.tree].m.userData.color], { speed: 1.5, up: 1, life: 1.2, size: 0.14, g: 2.5, flat: true, drag: 1 });
          if (A) A.chop(e.who < 0 ? 0 : nearP(t.x, t.z) / 2);
          break;
        case 'fell':
          t = D.TREES[e.tree]; var tr = TR[e.tree];
          var hx = e.by < 0 ? pv.x : core.H[e.by] ? core.H[e.by].x : t.x, hz = e.by < 0 ? pv.z : core.H[e.by] ? core.H[e.by].z : t.z;
          tr.fall = 0.0001; tr.fallDir = Math.atan2(t.x - hx, t.z - hz);
          setTimeout(function () {
            burst(t.x + Math.sin(tr.fallDir) * 2, 0.3, t.z + Math.cos(tr.fallDir) * 2, 26, [tr.m.userData.color, '#ffffff', '#f5cf8e'], { speed: 4, up: 3, life: 0.9, size: 0.16 });
            if (A) A.thud(D.SPECIES[t.sp].logs * 2, e.by < 0 ? 0 : nearP(t.x, t.z) / 3);
            if (e.by < 0 || nearP(t.x, t.z) < 8) W.shake(e.by < 0 ? 0.25 : 0.08);
          }, 430);
          if (A && e.by < 0) A.creak();
          break;
        case 'take':
          if (e.tree != null) {
            // a log hops from the stump onto the back
            var lg = TR[e.tree].logs, idx = S().trees[e.tree].left;
            var from = lg[idx] ? lg[idx].position.clone() : treePos(e.tree, 0.3);
            fly('log', from, (function (w) { return function () { return backTop(w); }; })(e.who), 0.32, e.who, { into: true, arc: 1.8 });
          } else {
            fly(e.k, stationOut(e.from).add(new THREE.Vector3(0, 0.5, 0)), (function (w) { return function () { return backTop(w); }; })(e.who), e.far ? 0.42 : 0.28, e.who, { into: true, arc: e.far ? 2.4 : 1.4 });
          }
          if (A && e.who < 0) A.pop(S().p.stack.length);
          break;
        case 'drop':
          fly(e.k, backTop(e.who), (function (k) { return function () { return stationIn(k); }; })(e.st), 0.26, null, { arc: 1.2 });
          if (A && e.who < 0) A.drop();
          break;
        case 'sell':
          var bed = market.userData.bed;
          fly(e.k, backTop(e.who), function () { return new THREE.Vector3(bed[0], bed[1], bed[2]); }, 0.36, null, { arc: 1.8, end: function () { truckBounce = 1; } });
          if (A && e.who < 0) A.drop();
          break;
        case 'proc':
          var sp = D.STATIONS[e.st], u = ST[e.st].g.userData;
          if (e.st === 'saw') burst((sp.in[0] + sp.out[0]) / 2, 0.9, sp.in[1] - 1.25, 4, ['#ffe7b3', '#f5cf8e'], { speed: 2.5, up: 2, life: 0.5, size: 0.07 });
          else ST[e.st].hit = 1;
          ST[e.st].run = 1; void u;
          break;
        case 'unlock':
          var p = core.PAD[e.pad];
          confetti(p.x, p.z, 110); W.shake(0.12);
          if (A) A.tada();
          if (p.kind === 'build') ST[p.st].pop = 0;
          if (p.kind === 'area') areaFx[p.area].opening = 0.0001;
          break;
        case 'hire':
          var hm = helperMesh(e.h); hm.pop = 0.0001; confetti(hm.x, hm.z, 40);
          break;
        case 'grow':
          TR[e.tree].pop = 0;
          break;
        case 'legacy':
          for (i = 0; i < 5; i++) confetti(pv.x + (Math.random() - 0.5) * 8, pv.z + (Math.random() - 0.5) * 6, 60);
          people.forEach(function (pp) { if (pp) scene.remove(pp.m); }); people.length = 0;
          break;
      }
    };
    var truckBounce = 0;

    // ---------------------------------------------------------------- following the state
    function stackLayout(holder, list, nIn, sway, yaw) {
      var b = holder.userData.back, h = 0, n = list.length - (nIn || 0);
      for (var i = 0; i < n; i++) {
        var k = list[i][0], it = take(k), lean = sway * i * i * 0.004;
        V.set(Math.sin(i * 1.7) * 0.03, 0.35 + h, -lean);
        b.localToWorld(V); it.position.copy(V);
        it.rotation.set(0, yaw + (k === 'furn' ? Math.PI : Math.PI / 2) + Math.sin(i * 2.3) * 0.12, 0);
        h += M.ITEM[k].h;
      }
    }
    var tAll = 0;
    W.update = function (dt, t) {
      tAll = t; var s = S(), P = s.p;
      resetPool();
      // you
      var k = 1 - Math.exp(-dt * 30);
      pv.x += (P.x - pv.x) * k; pv.z += (P.z - pv.z) * k;
      var wantYaw = Math.atan2(P.fx, P.fz);
      if (P.chop >= 0) { var ct = D.TREES[P.chop]; wantYaw = Math.atan2(ct.x - P.x, ct.z - P.z); }
      var dy = ((wantYaw - pv.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pv.yaw += dy * Math.min(1, dt * 14);
      player.position.set(pv.x, 0, pv.z); player.rotation.y = pv.yaw;
      var spd = Math.hypot(P.vx, P.vz), mv = Math.min(1, spd / 6);
      M.animPerson(player, dt, mv, P.chop >= 0 ? P.sw / core.swingTime() : -1, s.p.stack.length > 0);
      player.updateMatrixWorld(true);
      stackLayout(player, P.stack, inbound.p, mv * 6, pv.yaw);
      if (gold) { goldSpark -= dt; if (goldSpark <= 0) { goldSpark = 0.12; var bw = new THREE.Vector3(); player.userData.blade.getWorldPosition(bw); burst(bw.x, bw.y, bw.z, 1, ['#fff3a0', '#ffd23f'], { speed: 0.4, up: 0.6, life: 0.6, size: 0.06, g: -0.5 }); } }

      // helpers
      for (var hi = 0; hi < core.H.length; hi++) {
        var h = core.H[hi], pm = helperMesh(hi);
        var dx = h.x - pm.x, dz = h.z - pm.z, hsp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
        pm.x += dx * k; pm.z += dz * k;
        var hy = Math.atan2(h.fx, h.fz), d2 = ((hy - pm.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pm.yaw += d2 * Math.min(1, dt * 10);
        pm.m.position.set(pm.x, 0, pm.z); pm.m.rotation.y = pm.yaw;
        if (pm.pop < 1) { pm.pop = Math.min(1, pm.pop + dt * 2.5); pm.m.scale.setScalar(back(pm.pop)); }
        M.animPerson(pm.m, dt, Math.min(1, hsp / 4) * (h.moving ? 1 : 0.2), h.st === 'chop' ? (h.sw || 0) / 0.5 : -1, h.carry.length > 0);
        pm.m.updateMatrixWorld(true);
        stackLayout(pm.m, h.carry, inbound[String(hi)], h.moving ? 3 : 0, pm.yaw);
      }

      // trees
      for (var ti = 0; ti < TR.length; ti++) {
        var tr = TR[ti], ts = s.trees[ti], def = D.TREES[ti], on = core.treeOn(ti), u = tr.m.userData;
        var areaLocked = !core.areaOpen(def.a);
        if (!on && !areaLocked) { tr.m.visible = false; tr.logs.forEach(function (l) { l.visible = false; }); continue; }
        tr.m.visible = true;
        if (areaLocked) { u.fell.visible = true; u.fell.rotation.set(0, 0, 0); u.stump.visible = u.stumpTop.visible = false; u.fell.scale.setScalar(1); tr.logs.forEach(function (l) { l.visible = false; }); continue; }
        if (ts.st === 0) {
          u.fell.visible = true; u.stump.visible = u.stumpTop.visible = false; tr.fall = 0;
          u.fell.rotation.set(0, 0, 0);
          if (tr.pop < 1) { tr.pop = Math.min(1, tr.pop + dt * 2.6); u.fell.scale.setScalar(0.35 + 0.65 * back(tr.pop)); } else u.fell.scale.setScalar(1);
          if (tr.shake > 0) { tr.shake = Math.max(0, tr.shake - dt * 3.5); u.crown.rotation.z = Math.sin(t * 40) * 0.07 * tr.shake; u.crown.rotation.x = Math.cos(t * 33) * 0.05 * tr.shake; } else { u.crown.rotation.z = Math.sin(t * 1.3 + ti) * 0.02; u.crown.rotation.x = 0; }
        } else {
          u.stump.visible = u.stumpTop.visible = true;
          if (tr.fall > 0 && tr.fall < 1) {
            tr.fall = Math.min(1, tr.fall + dt * 2.1);
            var a = Math.pow(tr.fall, 2.2) * Math.PI / 2;
            u.fell.visible = true; u.fell.scale.setScalar(1);
            // tip over away from whoever chopped it (rotate about the base, in world terms)
            var local = tr.fallDir - tr.m.rotation.y;
            u.fell.rotation.set(Math.cos(local) * a, 0, -Math.sin(local) * a);
            if (tr.fall >= 1) { u.fell.visible = false; burst(def.x, 0.5, def.z, 10, [u.color, '#ffffff'], { speed: 2.5, up: 2.5, life: 0.7, size: 0.15 }); }
          } else if (ts.st === 2) {
            // a sapling grows on the stump
            u.fell.visible = true; u.fell.rotation.set(0, 0, 0);
            var g = 1 - Math.max(0, ts.t) / D.SPECIES[def.sp].regrow;
            u.fell.scale.setScalar(0.12 + 0.3 * g);
            u.stump.visible = u.stumpTop.visible = g < 0.3;
          } else u.fell.visible = false;
        }
        var nLogs = ts.st === 1 && tr.fall >= 1 ? ts.left : 0;
        if (ts.st === 1 && tr.fall === 0) nLogs = ts.left;   // fallen before this page drew it
        for (var li = 0; li < tr.logs.length; li++) tr.logs[li].visible = li < nLogs;
      }

      // stations
      for (var sk in ST) {
        var stv = ST[sk], open = core.stOpen(sk), sd = D.STATIONS[sk], ss = s.sts[sk], su = stv.g.userData;
        var vis = open;
        stv.g.visible = stv.zin.visible = stv.zout.visible = stv.pallet.visible = vis;
        if (!vis) continue;
        if (stv.pop < 1) { stv.pop = Math.min(1, stv.pop + dt * 1.8); var sc2 = back(stv.pop); stv.g.scale.set(1, sc2, 1); }
        var running = ss.inq.length > 0 && ss.out.length < core.stOutCap(sk);
        stv.run = running ? 1 : Math.max(0, stv.run - dt * 2);
        su.belt.offset.x -= dt * 1.2 * stv.run;
        if (su.saw) su.saw.rotation.z -= dt * 22 * stv.run;
        if (su.hammer) { stv.hit = Math.max(0, (stv.hit || 0) - dt * 4); su.hammer.rotation.z = -0.9 + 0.9 * (1 - stv.hit) * (running ? 1 : 0.3) * (0.5 + 0.5 * Math.sin(t * 12)); }
        // logs / planks waiting on the belt
        var nIn = Math.min(ss.inq.length, 7), len = sd.out[0] - sd.in[0] - 1.2;
        for (var qi = 0; qi < nIn; qi++) {
          var qt = take(sd.from), slot = (qi + (t * 1.2 * stv.run) % 1) * 0.42;
          qt.position.set(sd.in[0] + 0.6 + Math.min(len * 0.42, slot), 0.58, sd.in[1] - 1.25); qt.rotation.set(0, Math.PI / 2, 0);
        }
        // the output pile on the pallet: 2 x 2 per layer
        var nOut = ss.out.length, hgt = M.ITEM[sd.to].h;
        for (var oi = 0; oi < nOut; oi++) {
          var ot = take(sd.to), layer = Math.floor(oi / 4), c = oi % 4;
          ot.position.set(sd.out[0] - 0.35 + (c % 2) * 0.7 - 0.35 + 0.35, 0.16 + layer * hgt, sd.out[1] - 1.1 - 0.25 + Math.floor(c / 2) * 0.5);
          if (sd.to === 'plank') { ot.position.x = sd.out[0] + (c % 2 ? 0.0 : 0.0); ot.position.z = sd.out[1] - 1.1 - 0.36 + c * 0.24; ot.rotation.set(0, 0, 0); }
          else { ot.position.x = sd.out[0] - 0.3 + (c % 2) * 0.6; ot.rotation.set(0, Math.PI, 0); }
        }
        // zones glow when you have something for them
        var want = W.goal && !W.goal.here && W.goal.st === sk;
        stv.zin.userData.fill.material.opacity = 0.3 + (want && W.goal.kind === 'in' ? 0.35 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
        stv.zout.userData.fill.material.opacity = 0.3 + (want && W.goal.kind === 'out' ? 0.35 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
      }
      zSell.userData.fill.material.opacity = 0.3 + (W.goal && W.goal.kind === 'sell' ? 0.35 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
      zCash.userData.fill.material.opacity = 0.3 + (s.counter > 0 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
      // the truck bounces when it takes something; money stacks on the register
      truckBounce = Math.max(0, truckBounce - dt * 4);
      market.userData.truck.position.y = Math.sin(truckBounce * Math.PI) * 0.12;
      var nb = s.counter > 0 ? Math.min(14, 1 + Math.floor(Math.log10(1 + s.counter) * 2.2)) : 0, rt = market.userData.regTop;
      for (var bi = 0; bi < nb; bi++) { var bl = billsPool(bi); bl.visible = true; bl.position.set(rt[0] - 0.2 + (bi % 2) * 0.4 - 0.2 + 0.2, rt[1] + Math.floor(bi / 2) * 0.1, rt[2] - 0.25 + (Math.floor(bi / 2) % 2) * 0.5); bl.rotation.y = bi * 0.3; }
      for (bi = nb; bi < bills.length; bi++) bills[bi].visible = false;
      stone.userData.gem.rotation.y += dt * 2; stone.userData.gem.position.y = 2.15 + Math.sin(t * 2) * 0.12;
      zStone.userData.fill.material.opacity = 0.25 + (core.legacyGain() >= 1 ? 0.35 * (0.5 + 0.5 * Math.sin(t * 5)) : 0);

      // pads
      D.PADS.forEach(function (p) {
        var pd = PD[p.id], vis = core.padVisible(p);
        if (vis && !pd.vis) { pd.pop = 0; }
        pd.vis = vis; pd.g.visible = vis;
        if (!vis) return;
        if (pd.pop < 1) { pd.pop = Math.min(1, pd.pop + dt * 2.5); pd.g.scale.setScalar(back(pd.pop)); }
        var f = core.padFill(p.id); pd.fill += (f - pd.fill) * Math.min(1, dt * 12);
        pd.g.userData.fill.scale.z = Math.max(0.001, pd.fill); pd.g.userData.fill.visible = pd.fill > 0.002;
        var onIt = s.p.pad === p.id;
        pd.g.userData.dash.material.opacity = onIt ? 1 : 0.8 + 0.2 * Math.sin(t * 4);
        pd.g.userData.base.material.opacity = onIt ? 0.45 : 0.28;
      });
      // areas opening: fences drop away, the shade lifts
      D.AREAS.forEach(function (a) {
        var fx = areaFx[a.id], open = core.areaOpen(a.id);
        if (fx.opening > 0 && fx.opening < 1) {
          fx.opening = Math.min(1, fx.opening + dt * 1.2);
          fx.fences.forEach(function (f) { f.position.y = -1.2 * ease(fx.opening); });
          fx.shade.material.opacity = 0.3 * (1 - fx.opening);
          if (fx.opening >= 1) fx.fences.forEach(function (f) { f.visible = false; });
        } else if (!(fx.opening > 0)) {
          fx.fences.forEach(function (f) { f.visible = !open; f.position.y = 0; });
          fx.shade.visible = !open; fx.shade.material.opacity = 0.3;
        }
      });
      // the workshop's pad sits where the workshop goes: don't draw both
      // things in the air
      for (var fi = flights.length - 1; fi >= 0; fi--) {
        var fl = flights[fi]; fl.t += dt;
        if (fl.t < 0) continue;
        var kk = Math.min(1, fl.t / fl.dur), to = fl.to(), it2 = take(fl.k);
        it2.position.lerpVectors(fl.from, to, kk); it2.position.y += Math.sin(kk * Math.PI) * fl.arc;
        it2.rotation.set(fl.spin * kk, fl.spin * kk * 0.5 + Math.PI / 2, 0);
        if (kk >= 1) {
          flights.splice(fi, 1);
          if (fl.into) { var hk = holderKey(fl.who); inbound[hk] = Math.max(0, (inbound[hk] || 1) - 1); }
          if (fl.end) fl.end();
        }
      }
      // helpers that left (a Legacy restart) leave no inbound counts behind
      if (!flights.length) inbound = {};
      hidePool();

      // particles
      var n = 0;
      for (var pi = parts.length - 1; pi >= 0; pi--) {
        var q = parts[pi]; q.t += dt;
        if (q.t >= q.life) { parts.splice(pi, 1); continue; }
        if (q.drag) { var dr = Math.exp(-q.drag * dt); q.vx *= dr; q.vz *= dr; }
        q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; }
      }
      for (pi = 0; pi < parts.length; pi++) {
        q = parts[pi]; var sz = q.s * (1 - Math.pow(q.t / q.life, 3));
        tmpO.position.set(q.x, q.y, q.z); tmpO.rotation.set(q.rx + q.t * 6, q.ry + q.t * 4, 0); tmpO.scale.set(sz, q.flat ? sz * 0.15 : sz, sz); tmpO.updateMatrix();
        pMesh.setMatrixAt(n, tmpO.matrix); tmpC.copy(q.c); pMesh.setColorAt(n, tmpC); n++;
      }
      pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;

      // the goal arrow
      var gl = W.goal, showA = gl && !gl.here && Math.hypot(gl.x - pv.x, gl.z - pv.z) > 2.2;
      arrow.visible = !!showA; bring.visible = !!(gl && !gl.here && gl.kind !== 'wait');
      if (showA) { arrow.position.set(pv.x, 0, pv.z); arrow.rotation.y = Math.atan2(gl.x - pv.x, gl.z - pv.z) + Math.PI; chev.position.z = -1.6 - Math.sin(t * 6) * 0.15; }
      if (bring.visible) { bring.position.set(gl.x, 0.05, gl.z); bring.scale.setScalar((gl.kind === 'tree' ? 1.1 : 1.3) * (1 + 0.1 * Math.sin(t * 6))); }

      // camera: above and behind you, a little further on a tall phone screen
      var zk = portrait ? 1 : Math.max(0.8, Math.min(1, camH / 600));   // a phone held sideways: come in closer
      var cy = (portrait ? 25 : 20.5) * zk, cz = (portrait ? 19 : 17) * zk;
      var tx = pv.x, tz = pv.z - (portrait ? 0.5 : 1);
      camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 6);
      camera.position.z += (tz + cz - camera.position.z) * Math.min(1, dt * 6);
      camera.position.y = cy;
      if (shakeA > 0) { shakeA = Math.max(0, shakeA - dt * 1.6); camera.position.x += (Math.random() - 0.5) * shakeA; camera.position.y += (Math.random() - 0.5) * shakeA; }
      camera.lookAt(camera.position.x, 0, camera.position.z - cz);
      // the sun's shadow box follows you
      sun.position.set(camera.position.x + 14, 30, camera.position.z - cz + 10); sun.target.position.set(camera.position.x, 0, camera.position.z - cz); sun.target.updateMatrixWorld();
      streamTex.offset.x += dt * 0.05;
    };
    var bills = [];
    function billsPool(i) { if (!bills[i]) { bills[i] = M.bills(); scene.add(bills[i]); } return bills[i]; }
    W.snap = function () {
      // jump the camera and everyone to where they are (after loading or a Legacy restart)
      pv.x = S().p.x; pv.z = S().p.z; flights.length = 0; inbound = {};
      camera.position.set(pv.x, 19, pv.z + 15);
      people.forEach(function (pp, i) { if (pp && core.H[i]) { pp.x = core.H[i].x; pp.z = core.H[i].z; } });
    };
    W.render = function () { renderer.render(scene, camera); };
    W.resetPeople = function () { people.forEach(function (pp) { if (pp) scene.remove(pp.m); }); people.length = 0; };
    void tAll;
    return W;
  };
})();
