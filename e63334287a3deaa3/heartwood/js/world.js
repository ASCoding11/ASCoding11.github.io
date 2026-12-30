/*
 * Idle Woodshop Tycoon forest: the three.js scene. It draws what core.js says is there (trees, piles, people, pads) and plays the
 * little shows when something happens (core.ev events passed to handle()): a tree shaking and falling, logs hopping
 * onto a back, planks flying into the truck, confetti when a pad builds something. Nothing here changes the economy.
 *
 * W = HW.makeWorld(renderer, core)
 *   W.update(dt, t)        follow the state; call once a frame before W.render()
 *   W.handle(e)            an event from core.ev
 *   W.toScreen(x, y, z)    a point in the world on the page, for the HUD's labels ({ x, y, on })
 *   W.setQuality('low' | 'medium' | 'high'), W.resize(w, h), W.shake(amount), W.setGold(on), W.goal = core.goal()
 *   W.setLooks({ worker, pet, theme })   the shop's looks (looks.js): an outfit for M.person, a pet for M.pet, colours for the buildings
 */
(function () {
  'use strict';
  var HW = window.HW, M = HW.Models, D = HW.DATA, lin = M.lin;
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ease(k) { return k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k); }
  function back(k) { k = Math.max(0, Math.min(1, k)); var c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

  HW.makeWorld = function (renderer, core) {
    var S = function () { return core.S; };
    var scene = new THREE.Scene(); if (window.Tycoon) Tycoon.skipHidden(scene);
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
    // each area has its own ground: an 8 m tile painted once, soft light and dark patches with short blades of grass on them, and
    // clover here and there ('snow' and 'earth': dimples and small stones instead). Until 25 December 2026 it was a 2 m check, and a
    // new camp, with nothing built on it yet, was mostly that check
    var AREA_COL = { meadow: ['#86e05c', '#93e66a'], forest: ['#5fd36e', '#6cda7b'], hills: ['#f2c45a', '#f7cf6e'], redwoods: ['#49c98a', '#57d197'], frost: ['#bfe2f4', '#c9e8f8'], ember: ['#de9463', '#e39b69'] };
    var LAND = { frost: 'snow', ember: 'earth' };
    function groundMat(cols, w, d, seed, land) {
      var N = HW.lite ? 256 : 512, k = N / 512, cv = document.createElement('canvas'); cv.width = cv.height = N; var x = cv.getContext('2d'), r = rng(seed), i;
      x.scale(k, k); x.fillStyle = cols[0]; x.fillRect(0, 0, 512, 512);
      function wrap(px, py, R, draw) { for (var a = -512; a <= 512; a += 512) for (var b = -512; b <= 512; b += 512) if (px + a > -R && px + a < 512 + R && py + b > -R && py + b < 512 + R) { x.save(); x.translate(px + a, py + b); draw(); x.restore(); } }
      function patch(c, a) { var R = 60 + r() * 90; wrap(r() * 512, r() * 512, R, function () { var g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, c); g.addColorStop(0.55, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); }); }
      var lt = 'rgba(' + [1, 3, 5].map(function (j) { return parseInt(cols[1].substr(j, 2), 16); }).join() + ',1)';
      for (i = 0; i < 15; i++) patch(lt, 0.75);
      for (i = 0; i < 7; i++) patch('rgba(0,70,40,1)', land ? 0.035 : 0.055);
      x.lineCap = 'round';
      for (i = 0; i < (land ? 26 : 120); i++) (function (px, py, up) {
        if (land) { var q = 3 + r() * 5; wrap(px, py, 12, function () { x.fillStyle = up ? 'rgba(255,255,255,.3)' : land === 'snow' ? 'rgba(80,140,190,.13)' : 'rgba(110,50,20,.16)'; x.beginPath(); x.ellipse(0, 0, q, q * 0.6, 0, 0, 7); x.fill(); }); return; }
        var h = 7 + r() * 7, l = (r() - 0.5) * 5; wrap(px, py, 20, function () { x.strokeStyle = up ? 'rgba(255,255,210,.34)' : 'rgba(0,90,40,.17)'; x.lineWidth = 2.6; [-5, 0, 5].forEach(function (o) { x.beginPath(); x.moveTo(o * 0.6, 0); x.quadraticCurveTo(o * 0.8, -h * 0.6, o * 1.5 + l, -h * (o ? 0.8 : 1.1)); x.stroke(); }); });
      })(r() * 512, r() * 512, r() < 0.45);
      if (!land) for (i = 0; i < 9; i++) (function (px, py) { for (var j = 0; j < 5; j++) { var a = r() * 6.28, m = r() * 16; wrap(px + Math.cos(a) * m, py + Math.sin(a) * m, 6, function () { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(0, 0, 2.1, 0, 7); x.fill(); }); } })(r() * 512, r() * 512);
      var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 8, d / 8); t.anisotropy = 8;
      if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
      return new THREE.MeshToonMaterial({ map: t, gradientMap: M.grad });
    }
    var base = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), groundMat(['#76d257', '#7fd861'], 400, 400, 5)); base.rotation.x = -Math.PI / 2; base.position.y = -0.02; base.receiveShadow = true; scene.add(base);
    var areaFx = {};
    D.AREAS.forEach(function (a, ai) {
      var r = a.rect, w = r[1] - r[0], d = r[3] - r[2];
      var g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), groundMat(AREA_COL[a.id], w, d, 21 + ai, LAND[a.id])); g.rotation.x = -Math.PI / 2; g.position.set((r[0] + r[1]) / 2, 0, (r[2] + r[3]) / 2); g.receiveShadow = true; scene.add(g);
      // a shade over areas still to open
      var shade = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.basic('#ffffff', { transparent: true, opacity: 0.3, depthWrite: false })); shade.rotation.x = -Math.PI / 2; shade.position.set((r[0] + r[1]) / 2, 0.015, (r[2] + r[3]) / 2); scene.add(shade);
      areaFx[a.id] = { ground: g, shade: shade };
      // each ground lies a hair lower than the one before it and has a rim that fades out over its neighbours, or two open
      // areas meet along a ruler line once the fence between them is gone. Not on the south side: the stream runs there
      g.position.y = -0.003 * ai; g.name = 'ground-' + a.id;
      var rim = new THREE.Mesh(rimShape(r, 61 + ai), g.material.clone()); rim.material.transparent = rim.material.vertexColors = true; rim.material.depthWrite = false;
      rim.position.y = g.position.y; rim.renderOrder = -1 - ai; rim.receiveShadow = true; rim.name = 'rim-' + a.id; scene.add(rim); areaFx[a.id].rim = rim;
    });
    // the rim of one area: a band round its rect, 1.2 to 3.4 m wide, with round corners, its picture carried on from the ground's own
    function rimShape(r, seed) {
      var w = r[1] - r[0], d = r[3] - r[2], rnd = rng(seed), at = [], pos = [], uv = [], col = [], ix = [], i, j;
      [[r[1], r[3], 0, -1, d, 1, 0], [r[1], r[2], -1, 0, w, 0, -1], [r[0], r[2], 0, 1, d, -1, 0]].forEach(function (s, k) {
        for (i = 0; i <= s[4]; i++) at.push([s[0] + s[2] * i, s[1] + s[3] * i, s[5], s[6]]);
        if (k < 2) for (i = 1; i < 6; i++) { var a = (k + i / 6) * Math.PI / 2; at.push([s[0] + s[2] * s[4], s[1] + s[3] * s[4], Math.cos(a), -Math.sin(a)]); }
      });
      var p1 = rnd() * 6.28, p2 = rnd() * 6.28;
      at.forEach(function (q, n) {
        var wide = 2.3 + 0.7 * Math.sin(n * 0.62 + p1) + 0.4 * Math.sin(n * 1.47 + p2);
        [[0, 1], [0.35, 0.8], [0.7, 0.28], [1, 0]].forEach(function (e) {
          var px = q[0] + q[2] * wide * e[0], pz = q[1] + q[3] * wide * e[0];
          pos.push(px, 0, pz); uv.push((px - r[0]) / w, 1 - (pz - r[2]) / d); col.push(1, 1, 1, e[1]);
        });
        if (n) for (j = 0; j < 3; j++) { var c = n * 4 + j, b = c - 4; ix.push(b, b + 1, c, c, b + 1, c + 1); }
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      geo.setIndex(ix); geo.computeVertexNormals();
      return geo;
    }
    // fences: one on every border between two areas (and round the outside), shown until both sides of it are open,
    // so two closed neighbours share a single fence. Built from D.AREAS, so a new area gets its fences by itself.
    // The south edge has none: the stream runs there.
    var FENCES = [];
    function addFence(a, b, x1, z1, x2, z2) {
      var len = Math.hypot(x2 - x1, z2 - z1), f = M.fence(len); f.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2); f.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      scene.add(f); FENCES.push({ f: f, a: a, b: b });
    }
    (function () {
      var south = Math.max.apply(null, D.AREAS.map(function (a) { return a.rect[3]; }));
      D.AREAS.forEach(function (a, ai) {
        var r = a.rect;
        // each side: the line it lies on (x or z = c), its extent, and which rect side of a neighbour touches it
        [['z', r[2], r[0], r[1], 3], ['z', r[3], r[0], r[1], 2], ['x', r[0], r[2], r[3], 1], ['x', r[1], r[2], r[3], 0]].forEach(function (sd) {
          var onZ = sd[0] === 'z', c = sd[1], lo = sd[2], hi = sd[3], cuts = [lo, hi];
          var nb = D.AREAS.filter(function (o) { return o !== a && o.rect[sd[4]] === c; });
          nb.forEach(function (o) { var q = onZ ? [o.rect[0], o.rect[1]] : [o.rect[2], o.rect[3]]; q.forEach(function (v) { if (v > lo && v < hi) cuts.push(v); }); });
          cuts.sort(function (u, v) { return u - v; });
          for (var i = 0; i + 1 < cuts.length; i++) {
            var u = cuts[i], v = cuts[i + 1], mid = (u + v) / 2;
            if (v - u < 0.01) continue;
            var o = null;
            nb.forEach(function (n) { var q = onZ ? [n.rect[0], n.rect[1]] : [n.rect[2], n.rect[3]]; if (mid > q[0] && mid < q[1]) o = n; });
            if (o && D.AREAS.indexOf(o) < ai) continue;      // that border was built from the other side
            if (!o && onZ && c === south) continue;          // the stream
            if (!o && !a.pad) continue;                       // the meadow is never fenced in
            if (onZ) addFence(a.id, o && o.id, u, c, v, c); else addFence(a.id, o && o.id, c, u, c, v);
          }
        });
      });
    })();
    // the south edge: a stream with a little bridge, flowers beyond
    var stream = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.4), M.basic('#4fc3ff')); stream.rotation.x = -Math.PI / 2; stream.position.set(0, 0.01, 14.6); scene.add(stream);
    var bankA = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.5), M.basic('#e9d38f')); bankA.rotation.x = -Math.PI / 2; bankA.position.set(0, 0.012, 12.75); scene.add(bankA);
    var bankB = bankA.clone(); bankB.position.z = 16.45; scene.add(bankB);
    // the stream: little curved ripples here and there (straight dashes in two rows looked like a road)
    var streamTex = (function () {
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; var x = cv.getContext('2d'); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 5; x.lineCap = 'round';
      [[30, 26, 34], [118, 88, 46], [176, 40, 26], [246, 104, 32], [292, 22, 44], [350, 66, 30], [420, 100, 40], [452, 34, 28], [72, 58, 22]].forEach(function (r) {
        x.beginPath(); x.moveTo(r[0], r[1]); x.quadraticCurveTo(r[0] + r[2] * 0.25, r[1] - 9, r[0] + r[2] * 0.5, r[1]); x.quadraticCurveTo(r[0] + r[2] * 0.75, r[1] + 9, r[0] + r[2], r[1]); x.stroke();
      });
      var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 1); t.anisotropy = 4; return t;
    })();
    var ripple = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.4), new THREE.MeshBasicMaterial({ map: streamTex, transparent: true, depthWrite: false })); ripple.rotation.x = -Math.PI / 2; ripple.position.set(0, 0.02, 14.6); scene.add(ripple);
    // sandy paths between the places you walk most
    // (each has a darker rim under it, so its edge reads against the grass)
    // (round ends, and all of them in two shapes: rims and sand. They were a plane each, with square corners that stuck out of the round
    // zones, and twenty draw calls)
    var RIM = [], SAND = [], WAYS = [];
    function path(x1, z1, x2, z2, w) {
      WAYS.push([x1, z1, x2, z2, w / 2 + 0.25]);
      var a = Math.atan2(z2 - z1, x2 - x1);
      [[RIM, w / 2 + 0.15, 0.005], [SAND, w / 2, 0.008]].forEach(function (q) {
        var pts = []; [[x2, z2, a - Math.PI / 2], [x1, z1, a + Math.PI / 2]].forEach(function (e) { for (var i = 0; i <= 10; i++) pts.push([e[0] + Math.cos(e[2] + i * Math.PI / 10) * q[1], e[1] + Math.sin(e[2] + i * Math.PI / 10) * q[1]]); });
        for (var i = 1; i + 1 < pts.length; i++) [pts[0], pts[i + 1], pts[i]].forEach(function (v) { q[0].push(v[0], q[2], v[1]); });
      });
    }
    function onPath(x, z) { return WAYS.some(function (q) { var dx = q[2] - q[0], dz = q[3] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t) < q[4]; }); }
    function laid(P, mat) {
      var g = new THREE.BufferGeometry(), n = [], u = []; for (var i = 0; i < P.length; i += 3) { n.push(0, 1, 0); u.push(P[i] / 6, P[i + 2] / 6); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      var m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
    }
    // the loop: trees -> sawmill (in, then out) -> the counter -> the cash, and the customers' road up from the bridge
    path(-1.5, -3, 5.5, -3, 2.4); path(5.5, -3, 7.5, 2.6, 2.2); path(7.5, 2.6, 7.5, 7.2, 2.2); path(-4.6, 0.6, -1.5, -3, 1.6);
    path(D.SHOP.spawn[0], 12.6, D.SHOP.road[0], 2.6, 1.5); path(-1.1, 2.6, 5.4, 2.6, 1.2);
    path(7, -3, 24, 2, 1.8); path(-12, 2, -24, 2, 1.6); path(-1.5, -3, -1.5, -20, 1.8); path(-27, -20, 27, -20, 1.6);

    laid(RIM, M.mat('#dfbf6c')); laid(SAND, groundMat(['#f4d98f', '#f9e3a4'], 8, 8, 9, 'sand'));

    // scattered flowers, bushes, rocks (instanced; kept off the places you walk to)
    var keep = [];
    D.TREES.forEach(function (t) { keep.push([t.x, t.z, 1.6]); });
    D.PADS.forEach(function (p) { keep.push([p.x, p.z, 1.8]); });
    for (var sk in D.STATIONS) { var sd = D.STATIONS[sk]; keep.push([sd.in[0], sd.in[1], 2], [sd.out[0], sd.out[1], 2]); var bb = sd.body; keep.push([(bb[0] + bb[1]) / 2, (bb[2] + bb[3]) / 2, 3.4]); }
    keep.push([D.MARKET.sell[0], D.MARKET.sell[1], 2], [D.MARKET.cash[0], D.MARKET.cash[1], 2], [10.6, 4.9, 3.8], [D.LEGACY.stone[0], D.LEGACY.stone[1], 2], [D.LEGACY.zone[0], D.LEGACY.zone[1], 2], [D.PLAYER.start[0], D.PLAYER.start[1], 2], [D.SPOTS.stand[0], D.SPOTS.stand[1], 2], [D.SHOP.counter[0], D.SHOP.counter[1], 2], [D.SHOP.stockAt[0], D.SHOP.stockAt[1], 1.4], [D.SPOTS.bench[0] + 0.9, D.SPOTS.bench[1] + 0.6, 2.4]);
    [[-2.2, 11.5], [8, 11.5], [-9.25, -8.4]].forEach(function (q) { keep.push([q[0], q[1], 1.9]); });   // the names of the pad groups
    for (var shk in D.SHEDS) { var sb = D.SHEDS[shk]; keep.push([(sb[0] + sb[1]) / 2, (sb[2] + sb[3]) / 2, Math.max(sb[1] - sb[0], sb[3] - sb[2]) * 0.72]); }
    keep.push([D.HOUSE.at[0], D.HOUSE.at[1], 4], [D.HOUSE.at[0] - 4, D.HOUSE.at[1] + 2.5, 2.2], [D.HOUSE.at[0] + 5, D.HOUSE.at[1] - 0.6, 1.5], [D.HOUSE.drop[0], D.HOUSE.drop[1], 2], [D.HOUSE.land[0], D.HOUSE.land[2], 1.6], [D.HALL.door[0], D.HALL.door[1], 2], [35.2, 3.3, 1.8], [D.BOAT.drop[0], D.BOAT.drop[1], 2]);
    var WIDE = { band: 2.3, cake: 1.9, sheet: 1.6, seesaw: 1.8, sheep: 1.8, hens: 1.7, hop: 1.7, engine: 1.6 }; D.BOAT.gifts.forEach(function (q) { keep.push([q[2][0], q[2][1], WIDE[q[0]] || 1.4]); });
    D.FAR.plots.concat([D.FAR.run.at]).forEach(function (q) { keep.push([q[0], q[1], 2.4]); }); keep.push([D.FAR.run.x, 11.5, 1.6], [D.FAR.run.x, 18.4, 2]);   // over the river (bank.js)
    for (var sx = -4; sx < 10.5; sx += 1.3) keep.push([sx, 17.5, 1]);   // the shops' signs
    D.SHOP.slots.concat(D.SPOTS.shelf, D.SPOTS.dock, D.HOUSE.spots).forEach(function (q) { keep.push([q[0], q[1], 0.9]); });
    for (var rz = 4; rz < 13; rz += 1.5) keep.push([D.SHOP.road[0], rz, 1.1]);
    for (var px = -27; px <= 27; px += 1.4) keep.push([px, -20, 1.25]);   // the road through the far lands
    for (var pz = -19; pz <= -6; pz += 1.4) keep.push([-1.5, pz, 1.3]);
    function free(x, z) { for (var i = 0; i < keep.length; i++) { var k = keep[i]; if ((x - k[0]) * (x - k[0]) + (z - k[1]) * (z - k[1]) < k[2] * k[2]) return false; } return Math.abs(z - 14.6) > 2.3; }
    // (tint: other colours for a spot, so bushes are frosted on the ridge and scorched in the canyon)
    function inA(id, x, z) { var q = core.AREA[id].rect; return x > q[0] && x < q[1] && z > q[2] && z < q[3]; }
    function bushTint(x, z) { return inA('frost', x, z) ? ['#eaf7ff', '#d3ecfa', '#9fd6ef'] : inA('ember', x, z) ? ['#a8502c', '#c96a35', '#ffb13b'] : inA('hills', x, z) ? ['#ff9a4a', '#ffc24d', '#e8743c', '#7ee36a'] : null; }
    // (more: spots of their own, [x, z, colour], on top of the n thrown anywhere)
    function scatter(geo, mat, n, seed, colors, sMin, sMax, y, area, tint, more) {
      more = more || []; var r = rng(seed), m = new THREE.InstancedMesh(geo, mat, n + more.length), o = new THREE.Object3D(), c = new THREE.Color(), k = 0, tries = 0;
      while (k < n && tries < n * 30) {
        tries++;
        var x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]);
        if (!free(x, z) || onPath(x, z)) continue;
        var s = sMin + r() * (sMax - sMin);
        o.position.set(x, y * s, z); o.scale.setScalar(s); o.rotation.set(0, r() * 6.28, 0); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
        var cl = tint ? tint(x, z) || colors : colors;
        c.copy(lin(cl[Math.floor(r() * cl.length)])); m.setColorAt(k, c); k++;
      }
      more.forEach(function (q) { var s = sMin + r() * (sMax - sMin); o.position.set(q[0], y * s, q[1]); o.scale.setScalar(s); o.rotation.set(0, r() * 6.28, 0); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k++, c.copy(lin(q[2]))); });
      m.count = k; m.castShadow = false; m.receiveShadow = true; scene.add(m); return m;
    }
    var deco = [];
    var W0 = M.wild, vcol = HW.Craft.material('toon'), all = [-60, 60, -60, 40];
    // drifts: flowers grow in patches of two colours with longer grass among them, most of them where a new camp starts
    var BLOOMS = [], BLADES = [];
    (function () {
      var r = rng(51), PAIR = [['#ffffff', '#ffd23f'], ['#ff5d8f', '#ffd0de'], ['#b28dff', '#ffffff'], ['#ff9f1c', '#ffd23f'], ['#4fc3ff', '#ffffff']], mids = [], nth = 0;
      [['meadow', 15, ['#5fc94a', '#7edb58', '#4fb84a']], ['forest', 12, ['#43b85a', '#5fd070', '#37a552']], ['hills', 8, ['#e0a93a', '#c98f2c', '#f0c052']], ['redwoods', 7, ['#2f9e6c', '#3cb87e']], [[-26, 26, 17.2, 21], 9, ['#5fc94a', '#7edb58']]].forEach(function (q) {
        var A = q[0].join ? q[0] : core.AREA[q[0]].rect, left = q[1];
        for (var t = 0; t < 400 && left; t++) {
          var x = A[0] + 1 + r() * (A[1] - A[0] - 2), z = A[2] + 1 + r() * (A[3] - A[2] - 2);
          if (!free(x, z) || mids.some(function (m) { return Math.hypot(m[0] - x, m[1] - z) < 2.7; })) continue;
          mids.push([x, z]); left--; var two = PAIR[nth++ % PAIR.length], R = 0.7 + r() * 0.7;
          for (var i = 0; i < 17; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * R, fx = x + Math.cos(a) * d * 1.25, fz = z + Math.sin(a) * d; if (free(fx, fz) && !onPath(fx, fz)) (i < 9 ? BLOOMS : BLADES).push([fx, fz, i < 9 ? two[i % 3 ? 0 : 1] : q[2][i % q[2].length]]); }
        }
      });
    })();
    // flowers: the petals take the colour of the spot, the stems (a second mesh on the same spots) stay green
    var fl = W0.flower(); deco.push(scatter(fl[1], vcol, 200, 11, ['#ff5d8f', '#ffd23f', '#ffffff', '#b28dff', '#ff9f1c', '#4fc3ff'], 1.1, 1.9, 0, all, null, BLOOMS));
    var stems = new THREE.InstancedMesh(fl[0], vcol, deco[0].count); stems.instanceMatrix = deco[0].instanceMatrix; stems.count = deco[0].count; stems.receiveShadow = true; deco[0].add(stems);
    deco.push(scatter(W0.bush(), vcol, 90, 12, ['#3fcf5a', '#5be36f', '#2fb64c', '#7ee36a'], 0.6, 1.3, 0.45, all, bushTint));
    deco.push(scatter(W0.rock(5, 0.45), vcol, 50, 13, ['#c9d1e0', '#aab4c8', '#e0e6f0'], 0.5, 1.2, 0.3, all));
    // the far lands get their own scenery: ice shards on the ridge, dark rock and glowing crystals in the canyon
    deco.push(scatter(W0.shards(4, 1.1, 0.17, 3), HW.Craft.material('toon', '#0a2a3d'), 34, 14, ['#9fd6ef', '#c9ecfb', '#7cc4e6'], 0.7, 1.6, 0.36, core.AREA.frost.rect));
    deco.push(scatter(W0.rock(9, 0.55), vcol, 36, 15, ['#5a3a30', '#6b443a', '#472e27'], 0.6, 1.6, 0.3, core.AREA.ember.rect));
    deco.push(scatter(W0.shards(5, 0.72, 0.1, 7), HW.Craft.material('toon', '#7a2400'), 30, 16, ['#ffb13b', '#ff7a3d', '#ffd23f'], 0.6, 1.3, 0.24, core.AREA.ember.rect));
    // tufts of longer grass
    deco.push(scatter(W0.tuft(), vcol, 420, 17, ['#5fc94a', '#7edb58', '#4fb84a'], 0.8, 1.5, 0, all, function (x, z) { return inA('frost', x, z) ? ['#eaf7ff', '#b9dff2'] : inA('ember', x, z) ? ['#b5653a', '#8a4a2c'] : inA('hills', x, z) ? ['#e0a93a', '#c98f2c', '#f0c052'] : inA('redwoods', x, z) ? ['#2f9e6c', '#3cb87e'] : null; }, BLADES));
    // along the stream: reeds and stones on the banks, lily pads on the water, and the bridge customers come over
    (function () {
      var bx = D.SHOP.spawn[0], b = M.bridge(2.3, 4.5), r = rng(31); b.position.set(bx, 0, 14.6); scene.add(b);
      function along(geo, n, cols, at, sMin, sMax) {
        var m = new THREE.InstancedMesh(geo, vcol, n), o = new THREE.Object3D(), c = new THREE.Color(), k = 0;
        for (var i = 0; i < n * 3 && k < n; i++) { var x = -44 + r() * 88, q = at(r), s1 = sMin + r() * (sMax - sMin); if (Math.abs(x - bx) < 2 || Math.abs(x - D.BOAT.at[0]) < 2.5 || Math.abs(x - D.FAR.run.x) < 2.2) continue;   // (clear of the bridges and of the boat's landing)
          o.position.set(x, q[1] * s1, q[0]); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(s1); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.copy(lin(cols[Math.floor(r() * cols.length)]))); k++; }
        m.count = k; m.receiveShadow = true; scene.add(m); return m;
      }
      deco.push(along(W0.reeds(), 46, ['#ffffff', '#e2f0d2', '#fff3d0'], function (r) { return [r() < 0.4 ? 13.1 + r() * 0.3 : 16.0 + r() * 0.4, 0]; }, 0.8, 1.3));
      along(W0.rock(12, 0.4), 60, ['#c9d1e0', '#aab4c8', '#e0d3b0'], function (r) { return [r() < 0.5 ? 12.85 + r() * 0.35 : 16.1 + r() * 0.35, 0.14]; }, 0.4, 0.95);
      deco.push(along(W0.lily(), 30, ['#4fc46a', '#3fae5c', '#6cd67c'], function (r) { return [13.6 + r() * 1.9, 0.035]; }, 0.8, 1.3));
    })();
    (function () {
      var r = rng(77), coneG = W0.farFir(), ballG = W0.farRound(), trunkG = W0.farTrunk();
      var cones = [], balls = [];
      for (var i = 0; i < 900 && cones.length + balls.length < 420; i++) {
        var x = -70 + r() * 140, z = -70 + r() * 110;
        var inside = x > -42 && x < 42 && z > -40 && z < 12.5;
        if (inside || (z > 12 && z < 19 && Math.abs(x) < 70)) continue;
        var kindOf = r() < 0.55 ? cones : balls, one = [x, z, 0.8 + r() * 0.8, r()];
        if (z < 12.5 || (x < D.FAR.rect[0] - 4 || x > D.FAR.rect[1] + 4 || z > 30) && (x < -7 || x > 13 || z > 23)) kindOf.push(one);   // (none on the far bank or by the shops' signs, nor between them and you)
      }
      // (in blocks: five across, by behind, beside and in front of the camp, so only those in view are drawn)
      function blockOf(q) { return Math.min(4, Math.floor((q[0] + 70) / 28)) + (q[1] < -40 ? 0 : q[1] < 12.5 ? 5 : 10); }
      function inst(geo, whole, cols, y) {
        for (var blk = 0; blk < 15; blk++) (function () {
          var list = whole.filter(function (q) { return blockOf(q) === blk; }); if (!list.length) return;
          var m = new THREE.InstancedMesh(geo, vcol, list.length), o = new THREE.Object3D(), c = new THREE.Color();
          list.forEach(function (q, i) { o.position.set(q[0], y * q[2], q[1]); o.scale.setScalar(q[2]); o.rotation.set(0, q[3] * 6, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.copy(lin(cols[Math.floor(q[3] * cols.length)])); m.setColorAt(i, c); });
          m.castShadow = false; m.receiveShadow = false; scene.add(m);
        })();
      }
      inst(coneG, cones, ['#2fb64c', '#3fcf5a', '#27a046'], 2.9);
      inst(ballG, balls, ['#6cc22c', '#86d93a', '#ff7a45', '#ffb13b', '#ff5d8f'], 2.6);
      inst(trunkG, cones.concat(balls), ['#8b5530'], 0.7);
    })();

    // ---------------------------------------------------------------- buildings and zones
    // YOU, BEHIND SOMETHING TALL: a building or tree between you and the camera is drawn first (tall), then a flat blue copy
    // of you only where something drawn so far is in front of you (ghost), then everything else as usual. So the way from
    // the planks to the counter, under the stall's awning, never loses you.
    var GHOST = new THREE.MeshBasicMaterial({ color: 0x1657e0, depthFunc: THREE.GreaterDepth, depthWrite: false });
    function tall(g) { g.traverse(function (o) { if (o.isMesh && !o.material.transparent) o.renderOrder = -2; }); return g; }
    function ghost(p) {
      var ms = []; p.traverse(function (o) { if (o.isMesh && !o.material.transparent) ms.push(o); });
      ms.forEach(function (o) { var c = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, GHOST) : new THREE.Mesh(o.geometry, GHOST); if (o.isSkinnedMesh) { c.bind(o.skeleton, o.bindMatrix); c.boundingSphere = o.boundingSphere; } c.renderOrder = -1; o.add(c); }); return p;
    }
    var ST = {}, theme = null;
    function stationG(k) { var sd = D.STATIONS[k], g = k === 'saw' ? M.sawmill(sd, theme) : M.workshop(sd, theme); scene.add(tall(g)); return g; }
    function buildStation(k) {
      var sd = D.STATIONS[k], g = stationG(k);
      var zin = M.zone('down', '#3f8cff'), zout = M.zone('up', '#2ec46b');
      zin.position.set(sd.in[0], 0, sd.in[1]); zout.position.set(sd.out[0], 0, sd.out[1]); scene.add(zin); scene.add(zout);
      var pallet = M.pallet(1.5, 1.2, 0.16); pallet.position.set(sd.out[0], 0, sd.out[1] - 1.1); scene.add(pallet);
      ST[k] = { g: g, zin: zin, zout: zout, pallet: pallet, inItems: [], outItems: [], shown: false, pop: 1, run: 0, belt: 0 };
    }
    for (var k0 in D.STATIONS) buildStation(k0);
    // the later ladders' small buildings and the Great Lodge (data.js D.SHEDS), up once their pad is level 1
    var SHED = {}, lodgeN = 0;
    Object.keys(D.SHEDS).forEach(function (k) {
      if (k === 'lodge' || k === 'makers') return;
      var b = D.SHEDS[k], g = { nursery: M.greenhouse, kiln: M.kiln, carve: M.carving }[k](b[1] - b[0], b[3] - b[2]);
      g.position.set((b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2); g.visible = false; scene.add(tall(g)); SHED[k] = { g: g, pop: 1, smoke: 0 };
    });
    function drawSheds(dt, t) {
      for (var k in SHED) {
        var sd = SHED[k], on = core.padLv(k) > 0;
        if (on && !sd.g.visible) sd.pop = started ? 0 : 1;
        sd.g.visible = on; if (!on) continue;
        if (sd.pop < 1) { sd.pop = Math.min(1, sd.pop + dt * 1.8); sd.g.scale.set(1, Math.max(0.01, back(sd.pop)), 1); }
        if (k === 'kiln' && !lowQ && (sd.smoke -= dt) <= 0) { sd.smoke = 0.35; var tp = sd.g.userData.top; burst(sd.g.position.x + tp[0], tp[1], sd.g.position.z + tp[2], 1, ['#ffffff', '#dfe6ef'], { speed: 0.3, up: 1.1, life: 1.8, size: 0.24, g: -0.5 }); }
      }
      // the Great Lodge is built again with each new floor, dropping in on top of the last
      var n = core.padLv('lodge'), L = SHED.lodge;
      if (n !== lodgeN) {
        if (L) { scene.remove(L.g); M.drop(L.g); }
        var b = D.SHEDS.lodge, grew = n > lodgeN && started; lodgeN = n; delete SHED.lodge;
        if (n) { L = SHED.lodge = { g: tall(M.lodge(b[1] - b[0], b[3] - b[2], n)), pop: grew ? 0 : 1 }; L.g.position.set((b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2); scene.add(L.g); if (grew) { confetti(L.g.position.x, L.g.position.z + 2, lowQ ? 30 : 80); ring(L.g.position.x, L.g.position.z, '#ffd23f', 6, 0.8, 0); } }
      }
      if (SHED.lodge) SHED.lodge.g.userData.flag.rotation.y = Math.sin(t * 2.2) * 0.35;
      drawMakers(dt, t); drawBoat(dt, t); bank.update(dt, t);
      started = true;
    }
    var started = false;
    // the Makers' House: built again when it gets a floor or somebody moves in, with the ones who live there out in front of it
    var makersKey = '', folk = [], TRADES = {
      carver: { shirt: '#ff9f1c', stripe: '#b3660a', apron: '#8b5530', pants: '#2b2d42', hatKind: 'none', beard: '#8a8a8a', hair: '#8a8a8a', skin: '#efb88a', axe: false, noPack: true, style: 2 },
      fiddler: { shirt: '#ff5d8f', plaid: false, pants: '#3c6fd8', hat: '#ffd23f', hatKind: 'ranger', beard: '', skin: '#c98d62', axe: false, noPack: true, style: 2 },
      guard: { shirt: '#3c4b9b', plaid: false, pants: '#2b2d42', hat: '#2b2d42', hatKind: 'cap', beard: '#3b2a1a', skin: '#f2bb8c', axe: false, noPack: true, style: 2 },
      garden: { shirt: '#7edb58', stripe: '#2f8f5b', apron: '#2f8f5b', pants: '#6a4a2c', hat: '#ffe28a', hatKind: 'ranger', beard: '', skin: '#8d5a3b', axe: false, noPack: true, style: 1 },
      clerk: { shirt: '#9b7bff', plaid: false, pants: '#3c4b6b', hatKind: 'none', hairKind: 'short', beard: '', skin: '#f6c9a0', axe: false, noPack: true, clip: true, style: 2 } };
    var zDoor = M.zone('?', '#9b7bff'); zDoor.position.set(D.HALL.door[0], 0, D.HALL.door[1]); zDoor.visible = false; scene.add(zDoor);
    function drawMakers(dt, t) {
      var n = core.padLv('makers'), who = S().hall, key = n + '|' + who.join(), H = SHED.makers, b = D.SHEDS.makers, cx = (b[0] + b[1]) / 2;
      if (key !== makersKey) {
        if (H) { scene.remove(H.g); M.drop(H.g); } delete SHED.makers;
        folk.forEach(function (m) { if (m.userData.prop) M.drop(m.userData.prop); gone(m); }); folk = [];
        if (n) {
          var rooms = []; for (var i = 0; i < n; i++) rooms.push(who[i] || '');
          SHED.makers = { g: tall(M.makers(b[1] - b[0], b[3] - b[2], rooms)), pop: makersKey && started ? 0 : 1 }; SHED.makers.g.position.set(cx, 0, (b[2] + b[3]) / 2); scene.add(SHED.makers.g);
          who.forEach(function (id, j) { var m = M.person(TRADES[id]); m.position.set(cx - 1.75 + j * 1.05, 0, b[3] + 0.62 + (j % 2) * 0.2); m.rotation.y = 0.25 - j * 0.2; scene.add(m); folk.push(m);
            if (id !== 'clerk') { var pr = m.userData.prop = M.trade(id); pr.position.set(0.1, -0.62, 0.06); pr.rotation.set(1.25, 0, 0); pr.scale.setScalar(id === 'fiddler' ? 1.15 : 0.95); m.userData.armL.add(pr); } });   // (the clerk has a clipboard)
        }
        makersKey = key;
      }
      zDoor.visible = core.hall.wants(); if (zDoor.visible) zDoor.userData.fill.material.opacity = 0.4 + 0.2 * Math.sin(t * 4);
      if (nearP(cx, b[3]) < 26) folk.forEach(function (m, j) { M.animPerson(m, dt, 0, -1, false); if (m.userData.prop) m.userData.armL.rotation.x = -1.25; if (who[j] === 'fiddler') { m.userData.armR.rotation.set(-1.2, 0, -0.35 + Math.sin(t * 6) * 0.3); m.userData.head.rotation.z = 0.2; m.userData.body.rotation.z = Math.sin(t * 3) * 0.06; } });
    }
    // THE TREEHOUSE (house.js the rules, treehouse.js the pieces): the old maple, the pieces so far in one shape and the newest
    // on its own so it can drop in; what was brought for the next one in a heap, and what to do now: the hammer or the brush at the next spot, or the paints to choose from
    var HO = D.HOUSE, maple = tall(M.oldMaple(core.house.over() >= core.house.first)); maple.position.set(HO.at[0], 0, HO.at[1]); scene.add(maple);
    var hs = { n: -1, key: '', old: null, top: null, pop: 1, lamps: null, bloom: core.house.over() >= core.house.first }, zLogs = M.zone('down', '#ff9f1c'), zNail = M.padMesh(0.62, '🔨'), zBrush = M.padMesh(0.62, '🖌️'), pots = {}, potsKey = '';
    zLogs.position.set(HO.drop[0], 0, HO.drop[1]); scene.add(zLogs); scene.add(zNail); scene.add(zBrush);
    function drawHouse(dt, t) {
      var th = S().th, n = core.house.built(), key = n ? th.w.join() : '', now = core.house.now(), i;
      if (n !== hs.n || key !== hs.key) {
        ['old', 'top'].forEach(function (k) { if (hs[k]) { scene.remove(hs[k].g); M.drop(hs[k].g); hs[k] = null; } });
        var made = core.house.look(), last = n ? (n - 1) % core.house.first : -1, rest = made.map(function (w, j) { return j; }).filter(function (j) { return j !== last; });
        if (rest.length) hs.old = M.house(made, rest); if (n) hs.top = M.house(made, [last]);
        if (hs.lamps) { scene.remove(hs.lamps); M.drop(hs.lamps); hs.lamps = null; }
        if (core.house.over()) { hs.lamps = M.lanterns(th.w.slice(core.house.first)); hs.lamps.position.set(HO.at[0], 0, HO.at[1]); scene.add(tall(hs.lamps)); }
        var bloom = core.house.over() >= core.house.first;   // every piece made over: the tree blooms
        if (bloom !== hs.bloom) { hs.bloom = bloom; scene.remove(maple); M.drop(maple); maple = tall(M.oldMaple(bloom)); maple.position.set(HO.at[0], 0, HO.at[1]); scene.add(maple); }
        ['old', 'top'].forEach(function (k) { if (hs[k]) { hs[k].g.position.set(HO.at[0], 0, HO.at[1]); scene.add(tall(hs[k].g)); } });
        hs.pop = hs.n >= 0 && n === hs.n + 1 ? 0 : 1; hs.n = n; hs.key = key;
      }
      if (hs.old) hs.old.move(t); if (hs.top) hs.top.move(t);
      if (hs.top && hs.pop <= 1) { hs.pop += dt * 1.6; var k = Math.min(1, hs.pop), b = back(k); hs.top.g.scale.set(0.6 + 0.4 * b, b, 0.6 + 0.4 * b); if (k >= 1) hs.top.g.scale.setScalar(1); }
      var q = core.house.spot(), paint = !!now && now.job === 'paint'; zNail.visible = zBrush.visible = false;
      zLogs.visible = !!now && !!now.k;
      if (zLogs.visible) zLogs.userData.fill.material.opacity = 0.3 + (S().p.stack.some(function (x) { return x[0] === now.k && (now.job !== 'wood' || spOf(x[1]) === now.sp); }) ? 0.3 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
      if (q) { var zn = paint ? zBrush : zNail; zn.visible = true; zn.position.set(q[0], 0, q[1]); zn.scale.setScalar(1 + 0.12 * Math.sin(t * 6)); }
      // the pots of paint, while there is a color to choose
      var ps = core.house.pots(), pk = ps.map(function (p) { return p.sp; }).join();
      if (pk !== potsKey) { potsKey = pk; for (i in pots) { scene.remove(pots[i]); M.drop(pots[i]); } pots = {}; ps.forEach(function (p) { var g = pots[p.sp] = M.paintPot(D.SPECIES[p.sp].plank); g.position.set(p.x, 0, p.z); scene.add(g); }); }
      // the heap: never more than eighteen things, in the woods that were brought. Chairs stand in rows, logs and planks lie in layers
      if (now && now.k && now.got) {
        var list = []; D.WOODS.forEach(function (w) { for (var j = 0; j < Math.ceil(18 * (th.m[w] || 0) / Math.max(18, now.got)); j++) list.push(w); });
        for (i = 0; i < Math.min(18, list.length); i++) {
          var it = take(now.k, list[i]), per = now.k === 'furn' ? 3 : now.k === 'plank' ? 4 : 6, row = Math.floor(i / per), at = i % per;
          if (now.k === 'furn') it.position.set(HO.drop[0] + 1.7 + row * 0.55, 0, HO.drop[1] - 0.6 + at * 0.6); else it.position.set(HO.drop[0] + 1.9 + (row % 2 ? 0.12 : 0), 0.02 + row * (now.k === 'plank' ? 0.11 : 0.27), HO.drop[1] - 0.75 + at * (now.k === 'plank' ? 0.38 : 0.3));
          it.rotation.set(0, 0, 0);
        }
      }
    }
    function heap() { return new THREE.Vector3(HO.drop[0] + 1.9, 0.5, HO.drop[1]); }
    // THE RIVER BOAT AND ITS PRESENTS (boat.js the rules, gifts.js the shapes): the boat lies at the landing while there is
    // something to load or a present to hand over, and comes from and goes to the west, down the river. A present pops up
    // the first time its place is on the screen, and moves and makes its sound when you walk up to it.
    var BO = D.BOAT, jet = M.jetty(), ship = M.riverBoat(), parcel = M.present(), purse = M.chest(), mast = null, mastKey = '', zBoat = M.zone('down', '#ff9f1c'), giftG = {}, fresh = null;
    var sail = { x: -34, v: 0, snap: true, hit: 0 }, bounce = 0;
    jet.position.set(BO.drop[0], 0, 12.8); scene.add(jet); zBoat.position.set(BO.drop[0], 0, BO.drop[1]); scene.add(zBoat); scene.add(tall(ship.g)); ship.g.add(parcel.g); parcel.g.position.set(-1.35, 0.45, 0); ship.g.add(purse.g); purse.g.position.set(-1.35, 0.45, 0);
    function shipX() { return BO.at[0] + sail.x; }
    function hold(i, j) { return new THREE.Vector3(shipX() + (i ? 1.35 : -1.35), 0.9 + 0.1 * (j || 0), BO.at[1]); }
    function drawBoat(dt, t) {
      var s = S().boat, dock = !!s && (s.w.length > 0 || s.g > 0), i, j;
      if (sail.snap) { sail.snap = false; sail.x = dock ? 0 : -34; sail.v = 0; }
      if (dock) { sail.v = 0; sail.x += (0 - sail.x) * Math.min(1, dt * 1.1); if (sail.x > -0.01) sail.x = 0; } else if (sail.x > -34) { sail.v = Math.min(6.5, sail.v + dt * 1.6); sail.x = Math.max(-34, sail.x - sail.v * dt); }
      sail.hit = Math.max(0, sail.hit - dt * 0.6); ship.g.visible = sail.x > -34; parcel.g.visible = !!s && s.g > 0 && !core.boat.more(); purse.g.visible = !!s && s.g > 0 && core.boat.more();
      if (ship.g.visible) { ship.g.position.set(shipX(), -0.05 + Math.sin(t * 1.5) * 0.04, BO.at[1]); ship.g.rotation.set(Math.sin(t * 1.1) * 0.03, 0, Math.sin(t * 1.5 + 1) * 0.012 + sail.v * 0.004); ship.move(t, Math.max(sail.hit, sail.v > 0 ? 0.8 : 0)); if (parcel.g.visible) parcel.move(t, 0); if (purse.g.visible) purse.move(t, 0); }
      // the mast with the shops' flags, once it trades; all eight stay up until the next one comes
      var key = core.boat.more() ? [core.boat.loads() && core.boat.flags() || (core.boat.loads() ? 8 : 0), core.boat.rounds()].join() : '';
      if (key !== mastKey) { mastKey = key; if (mast) { scene.remove(mast.g); M.drop(mast.g); mast = null; } if (key) { mast = M.mast(+key.split(',')[0], +key.split(',')[1]); mast.g.position.set(BO.more.mast[0], 0, BO.more.mast[1]); scene.add(tall(mast.g)); } }
      if (mast) mast.move(t, 0);
      // what is on board, never more than nine of a kind: each kind on its own deck. (Off down the river it is under way with both decks full)
      var W2 = core.boat.wish(); zBoat.visible = core.boat.wants();
      if (zBoat.visible) zBoat.userData.fill.material.opacity = 0.3 + (s && s.g > 0 || S().p.stack.some(function (x) { return W2.some(function (w) { return w.got < w.of && x[0] === w.k && (!w.sp || spOf(x[1]) === w.sp); }); }) ? 0.3 * (0.5 + 0.5 * Math.sin(t * 6)) : 0);
      if (dock && s.w.length) sail.load = s.w.map(function (w) { return [w[0], w[1], Math.min(w[0] === 'furn' ? 4 : 9, Math.ceil((w[0] === 'furn' ? 4 : 9) * w[3] / w[2]))]; }); else if (s && s.g) sail.load = null;
      if (ship.g.visible && sail.load) sail.load.forEach(function (w, i) {
        for (j = 0; j < w[2]; j++) {
          var it = take(w[0], w[1] || 'oak'), q = hold(i), row = Math.floor(j / 3), at = j % 3;
          if (w[0] === 'furn') it.position.set(q.x - 0.3 + (j % 2) * 0.6, 0.42, q.z - 0.3 + (j >> 1) * 0.55); else it.position.set(q.x, 0.44 + row * (w[0] === 'plank' ? 0.12 : 0.27), q.z - 0.36 + at * 0.36);
          it.rotation.set(0, 0, 0);
        }
      });
      // the presents
      var n = Math.min(BO.gifts.length, core.boat.got()), up = 0;
      for (i = 0; i < n; i++) {
        var gd = BO.gifts[i], id = gd[0], x = gd[2][0], z = gd[2][1], G = giftG[id];
        if (!G) { G = giftG[id] = M.gift(id); G.hit = 0; G.pop = started ? 0 : 1; G.r = gd[3] || 1.7; G.g.position.set(x, 0, z); scene.add(tall(G.g)); G.g.visible = false; }
        var d = nearP(x, z), sc = W.toScreen(x, 0.5, z);
        if (G.pop < 1) { if (!(G.pop > 0) && !(d < 24 && sc.x > 20 && sc.x < camW - 20 && sc.y > 60 && sc.y < camH - 20)) continue; if (!G.pop) { celebrate(2, x, z); if (HW.Audio) HW.Audio.toy(id); G.hit = 1; } G.pop = Math.min(1, G.pop + dt * 1.6); G.g.scale.set(back(G.pop), back(G.pop), back(G.pop)); }
        G.g.visible = d < 44; if (!G.g.visible) continue;
        if (d < G.r && !G.near) { G.near = true; if (!G.hit) { G.hit = 1; if (HW.Audio) HW.Audio.toy(id); if (G.r < 2) burst(x, 0.9, z, lowQ ? 5 : 12, CONF, { speed: 2.2, up: 3.6, life: 0.7, size: 0.1 }); } if (fresh && fresh.id === id) fresh = W.fresh = null; } else if (d > G.r + 0.8) G.near = false;
        G.hit = Math.max(0, G.hit - dt / 1.4);
        // the jumping sheet throws you up for as long as you stay on it
        if (id === 'sheet' && d < 1.15 && !(S().p.ride > 0)) { bounce += dt * 3.4; up = Math.abs(Math.sin(bounce)) * 1.5; G.hit = Math.max(0, 1 - up / 0.5); }
        if (id === 'hop') G.g.position.y = 0.12 * G.hit * Math.abs(Math.sin(G.hit * 9));
        G.move(t, G.hit);
      }
      if (!up) bounce = 0; pv.up = up;
    }
    // THE FAR BANK and the shops' signs (bank.js), with the tools it borrows from here
    var bank = HW.makeBank(scene, core, { back: back, tall: tall, ground: groundMat, burst: burst, ring: ring, flash: flash, celebrate: celebrate, shake: function (a) { W.shake(a); }, lowQ: function () { return lowQ; }, started: function () { return started; },
      coins: function (x, z, k) { for (var i = 0; i < k; i++) fly('coin', new THREE.Vector3(x + (Math.random() - 0.5) * 2, 0.8, z + (Math.random() - 0.5)), function () { return backTop(-1); }, 0.5, null, { arc: 2.6, delay: 0.7 + i * 0.05 }); } });
    var market = tall(M.market(D.MARKET)); scene.add(market);
    var zSell = M.zone('serve', '#ff9f1c'); zSell.position.set(D.MARKET.sell[0], 0, D.MARKET.sell[1]); scene.add(zSell);
    var zCash = M.zone('$', '#2ec46b'); zCash.position.set(D.MARKET.cash[0], 0, D.MARKET.cash[1]); scene.add(zCash);
    var stone = M.stone(); stone.position.set(D.LEGACY.stone[0], 0, D.LEGACY.stone[1]); stone.scale.setScalar(0.82); scene.add(stone);
    var zStone = M.zone('star', '#9b7bff'); zStone.position.set(D.LEGACY.zone[0], 0, D.LEGACY.zone[1]); zStone.visible = false; scene.add(zStone);
    var zStonePop = 1;
    // (its star spot on the ground shows once Legacy means something: core.legacyOn)
    // the coffee stand and its two benches (shown once the Coffee stand pad is built)
    var coffee = new THREE.Group(); coffee.visible = false; scene.add(coffee);
    var cStand = M.coffeeStand(); cStand.position.set(D.SPOTS.stand[0], 0, D.SPOTS.stand[1]); cStand.rotation.y = Math.PI / 2; coffee.add(cStand);
    [0, 1].forEach(function (r) { var b = M.bench(); b.position.set(D.SPOTS.bench[0] + 0.93, 0, D.SPOTS.bench[1] + r * 1.3 - 0.05); coffee.add(b); });
    var coffeePop = 1;

    // ---------------------------------------------------------------- trees
    var TR = D.TREES.map(function (t, i) {
      var m = tall(M.tree(t.sp, i * 131 + 7)); m.position.set(t.x, 0, t.z); scene.add(m);
      var logs = [];
      // where its logs lie once it is down (take() draws them)
      for (var j = 0; j < D.SPECIES[t.sp].logs; j++) { var a = j * 2.1 + i; logs.push({ position: new THREE.Vector3(t.x + Math.cos(a) * (0.9 + 0.15 * (j % 2)), 0, t.z + Math.sin(a) * (0.9 + 0.15 * (j % 2))), rotation: new THREE.Euler(0, a + 1.2, 0) }); }
      return { m: m, logs: logs, st: -1, fall: 0, fallDir: 0, shake: 0, pop: 1, sap: 0, wa: 0, wv: 0, wdir: 0, squash: 0, dmg: 0 };
    });

    // ---------------------------------------------------------------- pads
    // pads that belong together (grp in data.js: your gear, the shop's upgrades, the crew's) stand on a light plaza with
    // its name painted on the ground, shown once one of its pads is there
    var GRP_NAME = { gear: 'YOUR GEAR', shop: 'SHOP', crew: 'CREW' }, GRP = {};
    function tr(en) { try { return window.BackRoomLang ? BackRoomLang.t(en) : en; } catch (e) { return en; } }
    function wordTex(txt) {
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; var x = cv.getContext('2d');
      x.font = '800 72px Fredoka, Nunito, sans-serif';
      var fit = Math.min(1, 490 / Math.max(1, x.measureText(txt).width)); if (fit < 1) x.font = '800 ' + Math.floor(72 * fit) + 'px Fredoka, Nunito, sans-serif';   // a long translation shrinks to fit
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.lineWidth = 16; x.strokeStyle = '#ffffff'; x.strokeText(txt, 256, 50); x.fillStyle = '#1f2a44'; x.fillText(txt, 256, 50);   // solid ink on a white edge, like every label (see-through ink read as grey on the grass)
      var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t;
    }
    // a plaza: a pale rounded slab with a white rim
    function plazaTex(w, d) {
      var k = 24, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(d * k); var x = cv.getContext('2d'), r = 0.55 * k, W2 = cv.width, H2 = cv.height, m = 3;
      x.beginPath(); x.moveTo(m + r, m); x.arcTo(W2 - m, m, W2 - m, H2 - m, r); x.arcTo(W2 - m, H2 - m, m, H2 - m, r); x.arcTo(m, H2 - m, m, m, r); x.arcTo(m, m, W2 - m, m, r); x.closePath();
      x.fillStyle = 'rgba(255,255,255,.42)'; x.fill(); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.95)'; x.stroke();
      var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t;
    }
    D.PADS.forEach(function (p) { if (!p.grp) return; var b = GRP[p.grp] || (GRP[p.grp] = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, pads: [] }); b.pads.push(p); b.x0 = Math.min(b.x0, p.x); b.x1 = Math.max(b.x1, p.x); b.z0 = Math.min(b.z0, p.z); b.z1 = Math.max(b.z1, p.z); });
    Object.keys(GRP).forEach(function (k) {
      // the word sits below the row, where the pads' own price labels can't cover it
      var b = GRP[k], w = b.x1 - b.x0 + 2 * D.PADR + 0.9, cx = (b.x0 + b.x1) / 2;
      var wz = b.z1 + D.PADR + 0.42, top = b.z0 - D.PADR - 0.45, bot = wz + 0.4;
      var d = bot - top, cz = (top + bot) / 2;
      var g = new THREE.Group();
      var plaza = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: plazaTex(w, d), transparent: true, depthWrite: false }));
      plaza.rotation.x = -Math.PI / 2; plaza.position.set(cx, 0.012, cz); plaza.renderOrder = -1; g.add(plaza);   // first: drawn after its pads and its name it lay over them like a haze
      var word = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.84), new THREE.MeshBasicMaterial({ map: wordTex(tr(GRP_NAME[k])), transparent: true, depthWrite: false }));
      word.rotation.x = -Math.PI / 2; word.position.set(cx, 0.03, wz); g.add(word);
      g.visible = false; scene.add(g); b.g = g; b.word = word; b.pop = 0;
    });
    document.addEventListener('backroom:lang', function () { Object.keys(GRP).forEach(function (k) { var m = GRP[k].word.material; if (m.map) m.map.dispose(); m.map = wordTex(tr(GRP_NAME[k])); m.needsUpdate = true; }); });
    var PD = {};
    // the picture painted on each pad, so you can tell them apart from across the camp: 👷 is somebody to hire
    var PICT = { trees: '🌲', pack: '🎒', axe: '🪓', boots: '🥾', till: '🔔', sign: '👋', price: '💲', ads: '📣', crew: '💪', bags: '📦', coffee: '☕', jack: '👷', carry: '👷', cashier: '👷', op: '👷', boss: '👷', fork: '👷',
      'spd saw': '🪚', 'spd shop': '🔨', build: '🔨', nursery: '🌱', kiln: '♨️', carve: '🪑', lodge: '🏠', hall: '🏡', forest: '🌳', hills: '🍁', redwoods: '🌲', frost: '❄️', ember: '🔥', bridge: '🌉', logrun: '🪵', cherry: '🌸', golden: '🌟', star: '⭐' };
    D.PADS.forEach(function (p) {
      var g = M.padMesh(D.PADR, PICT[p.kind + ' ' + p.st] || PICT[p.kind] || PICT[p.area || p.id]); g.position.set(p.x, 0, p.z); g.visible = false; scene.add(g);
      PD[p.id] = { g: g, vis: false, pop: 0, fill: 0, punch: 0, out: 0 };
    });

    // ---------------------------------------------------------------- people
    var LOOK = {
      player: { shirt: '#e8453c', stripe: '#3a1414', pants: '#3c6fd8', hat: '#ffb21f', cuff: '#ffffff' },
      jack: { shirt: '#36c46b', stripe: '#1f8a49', pants: '#6a4a2c', hat: '#ffd23f', hatKind: 'hard', beard: '#3b2a1a', skin: '#e0a679' },
      carry: { shirt: '#3f8cff', stripe: '#2a62c4', pants: '#2b2d42', hat: '#ff9f1c', hatKind: 'cap', beard: '', skin: '#f6c9a0', axe: false },
      cashier: { shirt: '#b28dff', plaid: false, apron: '#ffffff', pants: '#2b2d42', hat: '#ff5d8f', hatKind: 'cap', beard: '', skin: '#c98d62', axe: false },
      op: { shirt: '#ff9f1c', stripe: '#d9730a', apron: '#6b3e1f', pants: '#2b2d42', hat: '#ffd23f', hatKind: 'hard', beard: '', skin: '#f2bb8c', axe: false },
      fork: { shirt: '#ffd23f', stripe: '#d9a90a', pants: '#2b2d42', hat: '#3f8cff', hatKind: 'cap', beard: '#5a3a1e', skin: '#d79a6b', axe: false },
      boss: { shirt: '#ffffff', plaid: false, pants: '#3c4b6b', hat: '#e8453c', hatKind: 'hard', beard: '#8a8a8a', skin: '#efb88a', axe: false, clip: true }
    };
    var player = ghost(M.person(LOOK.player, true)); scene.add(player); // same size as helpers and customers
    var people = [];   // helpers, by index in core.H
    // someone leaves for good: off the scene, and their shape goes to the next one built like them (folk.js)
    function gone(m, driver) { scene.remove(m); M.refold(m); if (driver) M.refold(driver); }
    function helperMesh(i) {
      if (people[i]) return people[i];
      var h = core.H[i], m, driver = null;
      if (h.role === 'fork') {
        // a forklift with its driver sitting in it; the load rides on the forks
        m = M.forklift(); driver = M.person(LOOK.fork); m.userData.seat.add(driver); M.posePerson(driver, 'sit', 0);
      } else m = M.person(LOOK[h.role] || LOOK.carry);
      m.position.set(h.x, 0, h.z); scene.add(m);
      people[i] = { m: m, x: h.x, z: h.z, yaw: 0, pop: 0, stack: [], driver: driver, pose: '', zz: 0 };
      return people[i];
    }
    var pv = { x: S().p.x, z: S().p.z, yaw: 0, stack: [] };
    var gold = false, goldSpark = 0;
    // THE SHOP'S LOOKS (looks.js): what you wear, a pet at your heels, and the colours of the camp's buildings.
    var petG = null, petP = { x: 0, z: 0, yaw: 0, far: 0 };
    function setLooks(w) {
      w = w || {};
      scene.remove(player); M.refold(player); player = ghost(M.person(w.worker || LOOK.player, true)); scene.add(player); W.player = player; setGold(gold);
      if (petG) { scene.remove(petG); M.drop(petG); petG = null; }
      if (w.pet) { petG = M.pet(w.pet); petP.x = pv.x - 1.1; petP.z = pv.z + 0.7; petP.yaw = 0; scene.add(petG); }
      if (theme !== (w.theme || null)) {
        theme = w.theme || null;
        for (var k in ST) { var old = ST[k].g; ST[k].g = stationG(k); ST[k].g.visible = old.visible; scene.remove(old); M.drop(old); }
        scene.remove(market); M.drop(market); market = tall(M.market(D.MARKET, theme)); scene.add(market);
        scene.remove(counterG); M.drop(counterG); counterG = tall(M.counter(theme)); placeCounter();
      }
    }
    // it trots after you, a step behind and to the side, and sits down when you stop
    function stepPet(dt, t) {
      if (!petG) return;
      var dx = pv.x - Math.sin(pv.yaw) * 1.25 + Math.cos(pv.yaw) * 0.55 - petP.x, dz = pv.z - Math.cos(pv.yaw) * 1.25 - Math.sin(pv.yaw) * 0.55 - petP.z, d = Math.hypot(dx, dz);
      if (d > 14) { petP.x = pv.x; petP.z = pv.z + 1; d = 0; }
      if (d > 1.5) petP.go = true; else if (d < 0.35) petP.go = false;
      var v = petP.go ? Math.min(9, 2.2 + d * 3) : 0, st = Math.min(d, v * dt);
      if (d > 1e-3 && v) { petP.x += dx / d * st; petP.z += dz / d * st; var wy = Math.atan2(dx, dz), dy = ((wy - petP.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; petP.yaw += dy * Math.min(1, dt * 10); }
      petG.position.set(petP.x, 0, petP.z); petG.rotation.y = petP.yaw;
      M.animPet(petG, dt, v ? Math.min(1, v / 7) : 0, t);
    }
    function setGold(on) {
      gold = !!on;
      var bl = player.userData.blade; bl.userData.own = bl.userData.own || bl.material;
      bl.material = gold ? M.mat('#ffd23f', { emissive: '#7a5200' }) : bl.userData.own;
    }

    // ---------------------------------------------------------------- items: stacks and things in the air
    // Asked for afresh every frame: take(kind, wood) gives a place ({ position, rotation, scale }) to put one at, and drawItems()
    // draws all of a kind and wood together, however many there are, leaving out the ones out of sight. A wood is read from an
    // item's value
    var heaps = {}, spOf = core.spOf;
    function take(k, sp) {
      var key = k + '|' + (sp || 'pine'), h = heaps[key] || (heaps[key] = { of: M.item(k, sp || 'pine'), at: [], used: 0, m: null });
      if (h.used >= h.at.length) h.at.push({ position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: 1 });
      var it = h.at[h.used++]; it.scale = 1; return it;
    }
    function resetPool() { for (var k in heaps) heaps[k].used = 0; }
    var iM = new THREE.Matrix4(), iQ = new THREE.Quaternion(), iS = new THREE.Vector3(), sight = new THREE.Frustum(), ball = new THREE.Sphere();
    function drawItems() {
      camera.updateMatrixWorld(); sight.setFromProjectionMatrix(iM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (var k in heaps) {
        var h = heaps[k], n = 0, m = h.m;
        if (h.used > (m ? m.instanceMatrix.count : 0)) {
          if (m) { scene.remove(m); m.dispose(); }
          m = h.m = new THREE.InstancedMesh(h.of.geometry, h.of.material, Math.max(16, h.used * 2)); m.castShadow = h.of.castShadow; m.receiveShadow = h.of.receiveShadow; m.frustumCulled = false; scene.add(m);
        }
        for (var i = 0; i < h.used; i++) {
          var it = h.at[i]; ball.center.copy(it.position); ball.radius = 1 + it.position.y;   // (and its shadow)
          if (sight.intersectsSphere(ball)) m.setMatrixAt(n++, iM.compose(it.position, iQ.setFromEuler(it.rotation), iS.setScalar(it.scale)));
        }
        if (m) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; }
      }
    }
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
      return b.localToWorld(new THREE.Vector3(0, 0.35 + Math.min(h, stackH(who)), 0));
    }
    // how tall a stack is drawn on someone's back (the rest is still there: the count over your head says how much)
    function stackH(who) { return who < 0 ? 2.5 : core.H[who] && core.H[who].role === 'fork' ? 2.1 : 1.9; }
    function fly(k, from, toFn, dur, who, opt) {
      opt = opt || {};
      if (who != null && opt.into) { var hk = holderKey(who); inbound[hk] = (inbound[hk] || 0) + 1; }
      flights.push({ k: k, sp: opt.sp || 'pine', from: from.clone(), to: toFn, t: -(opt.delay || 0), dur: dur, who: who, into: !!opt.into, arc: opt.arc == null ? 1.6 : opt.arc, spin: (Math.random() - 0.5) * 8, end: opt.end });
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
    // a quick white flash where the axe lands
    var flashes = [], flashGeo = new THREE.IcosahedronGeometry(1, 0);
    function flash(x, y, z, s) {
      var f = null; for (var i = 0; i < flashes.length; i++) if (!flashes[i].visible) f = flashes[i];
      if (!f) { if (flashes.length >= 8) return; f = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); scene.add(f); flashes.push(f); }
      f.visible = true; f.position.set(x, y, z); f.userData.t = 0; f.userData.s = s;
    }
    function stepFlashes(dt) { flashes.forEach(function (f) { if (!f.visible) return; f.userData.t += dt; var k = f.userData.t / 0.14; if (k >= 1) { f.visible = false; return; } f.scale.setScalar(f.userData.s * (0.4 + k)); f.material.opacity = 1 - k; f.rotation.set(k * 2, k * 3, 0); }); }
    var lowQ = false;
    var CONF = ['#ff5d8f', '#ffd23f', '#3f8cff', '#2ec46b', '#ff9f1c', '#b28dff', '#ffffff'];
    function confetti(x, z, n) { burst(x, 1, z, n || 90, CONF, { speed: 5, up: 7, life: 2.2, size: 0.18, g: 6, flat: true, drag: 1.4 }); }

    // a ring that spreads over the ground and fades (a pad finishing, a sale, a helper arriving)
    var rings = [], ringGeo = new THREE.RingGeometry(0.8, 1, 40);
    function ring(x, z, col, size, dur, delay) {
      var r = null; for (var i = 0; i < rings.length; i++) if (!rings[i].visible && !rings[i].userData.wait) r = rings[i];
      if (!r) { if (rings.length >= 8) return; r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.visible = false; scene.add(r); rings.push(r); }
      r.material.color.copy(lin(col)); r.position.set(x, 0.07, z); r.userData = { t: 0, dur: dur || 0.5, s: size || 3, wait: delay || 1e-4 };
    }
    function stepRings(dt) {
      rings.forEach(function (r) {
        var u = r.userData;
        if (u.wait > 0) { u.wait -= dt; if (u.wait > 0) return; u.wait = 0; r.visible = true; }
        if (!r.visible) return;
        u.t += dt; var k = u.t / u.dur; if (k >= 1) { r.visible = false; return; }
        var e = 1 - Math.pow(1 - k, 3); r.scale.setScalar(0.3 + u.s * e); r.material.opacity = (1 - k) * (1 - k);
      });
    }
    // things that happen a moment later (the second and third pops of a big celebration)
    var later = [];
    function after(sec, fn) { later.push({ t: sec, fn: fn }); }
    function stepLater(dt) { for (var i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { var f = later[i].fn; later.splice(i, 1); f(); } } }
    // CELEBRATIONS, in three sizes so the big moments feel big: 1 an upgrade level or a sale (a ring and a few sparks),
    // 2 a new helper or building (confetti, a wide ring, a knock), 3 a new area, a new wood or a new camp (rings, three
    // rounds of confetti around the spot, a rumble). Low graphics gets about half the pieces.
    function celebrate(tier, x, z) {
      var q = lowQ ? 0.5 : 1;
      if (tier <= 1) { ring(x, z, '#ffe066', 2.4, 0.45); burst(x, 0.5, z, Math.round(14 * q), ['#ffd23f', '#ffffff', '#ffe9a0'], { speed: 3, up: 4, life: 0.6, size: 0.11 }); return; }
      if (tier === 2) { ring(x, z, '#ffffff', 4, 0.55); ring(x, z, '#ffd23f', 2.6, 0.45, 0.08); confetti(x, z, Math.round(90 * q)); W.shake(0.1); return; }
      ring(x, z, '#ffffff', 7, 0.7); ring(x, z, '#ffd23f', 5, 0.6, 0.12); ring(x, z, '#ff5d8f', 9, 0.9, 0.25);
      confetti(x, z, Math.round(120 * q)); W.shake(0.26);
      [0.25, 0.5, 0.8].forEach(function (d, i) { after(d, function () { var a = i * 2.1 + 0.6; confetti(x + Math.cos(a) * 3.2, z + Math.sin(a) * 2.4, Math.round(70 * q)); W.shake(0.05); }); });
    }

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
      deco[0].visible = q !== 'low'; lowQ = q === 'low';
      for (var id in areaFx) areaFx[id].rim.visible = q !== 'low';   // see-through ground over ground: weak machines skip it
      scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
    };
    W.setGold = setGold; W.setLooks = setLooks;
    var camW = 1, camH = 1, portrait = false, zoomK = 1;
    W.setZoom = function (k) { zoomK = Math.max(0.15, Math.min(2, +k || 1)); };   // dev tools and close-up pictures
    W.resize = function (w, h) { camW = w; camH = h; portrait = h > w * 1.05; camera.aspect = w / h; camera.fov = portrait ? 46 : 38; camera.updateProjectionMatrix(); };
    // SHAKE. Hits add "trauma" (0..1), which drains away; the camera moves by trauma squared along a few slow sines,
    // so a small knock is a nudge, a big one a rumble, and it is never a per-frame jitter.
    var trauma = 0;
    W.shake = function (a) { trauma = Math.min(1, trauma + a * 2.4); };
    W.toScreen = function (x, y, z) {
      V.set(x, y, z).project(camera);
      return { x: (V.x + 1) / 2 * camW, y: (1 - V.y) / 2 * camH, on: V.z < 1 && V.x > -1.2 && V.x < 1.2 && V.y > -1.2 && V.y < 1.3 };
    };
    W.player = player;
    W.headPos = function () { return backTop(-1).add(new THREE.Vector3(0, 0.5, 0)); };
    W.treeTop = function (i) { return 3.3 * TR[i].m.userData.size; };
    W.padPos = function (id) { var p = core.PAD[id]; return new THREE.Vector3(p.x, 0.2, p.z); };
    W.legacyOn = core.legacyOn; W.celebrate = celebrate; W.scene = scene;   // (the scene is for dev tools and tests only)

    // ---------------------------------------------------------------- events
    function treePos(i, y) { var t = D.TREES[i]; return new THREE.Vector3(t.x, y || 0, t.z); }
    function stationIn(k) { var u = ST[k].g.userData; return new THREE.Vector3(u.inPt[0], 0.8, u.inPt[1]); }
    function stationOut(k) { var u = ST[k].g.userData; return new THREE.Vector3(u.outPt[0], 0.4, u.outPt[1]); }
    function nearP(x, z) { return Math.hypot(x - pv.x, z - pv.z); }
    W.handle = function (e) {
      var A = HW.Audio, t, i;
      switch (e.e) {
        case 'hit':
          // the axe lands: the tree springs away from the hit, chips fly from the cut, leaves shake loose, a white flash
          t = D.TREES[e.tree]; var th = TR[e.tree], tu = th.m.userData, me = e.who < 0;
          var cx = me ? pv.x : core.H[e.who] ? core.H[e.who].x : t.x, cz = me ? pv.z : core.H[e.who] ? core.H[e.who].z : t.z;
          var dir = Math.atan2(t.x - cx, t.z - cz);   // from the chopper to the tree
          th.wdir = dir; th.wv += me ? 2.6 : 1.6; th.squash = 1;
          var sp0 = D.SPECIES[t.sp], hpN = S().trees[e.tree].hp; th.dmg = Math.min(1, 1 - Math.max(0, hpN) / sp0.hp);
          tu.notch.rotation.y = dir + Math.PI - th.m.rotation.y; tu.notchM[0].visible = tu.notchM[1].visible = true;
          tu.notchM[0].scale.y = 0.1 + 0.22 * th.dmg; tu.notchM[1].scale.x = tu.rad * (0.5 + 0.9 * th.dmg);
          var hx0 = t.x - Math.sin(dir) * tu.rad, hz0 = t.z - Math.cos(dir) * tu.rad, hy0 = tu.ny;
          var few = lowQ || !me;
          burst(hx0, hy0, hz0, few ? 4 : 10, ['#f5cf8e', '#d99a52', '#fff1cc', '#ffffff'], { speed: 3.4, up: 3.2, life: 0.6, size: 0.1 });
          if (!lowQ) burst(t.x, 2.2 * tu.size, t.z, me ? 6 : 2, [tu.color], { speed: 1.5, up: 1, life: 1.3, size: 0.14, g: 2.5, flat: true, drag: 1 });
          if (me || !lowQ) flash(hx0, hy0, hz0, me ? 0.55 : 0.35);
          if (me) W.shake(0.035);
          if (A) A.chop(me ? 0 : nearP(t.x, t.z) / 2);
          break;
        case 'fell':
          t = D.TREES[e.tree]; var tr = TR[e.tree];
          var hx = e.by < 0 ? pv.x : core.H[e.by] ? core.H[e.by].x : t.x, hz = e.by < 0 ? pv.z : core.H[e.by] ? core.H[e.by].z : t.z;
          if (e.gold) burst(t.x, 1.8 * tr.m.userData.size, t.z, lowQ ? 10 : 26, ['#fff3a0', '#ffd23f', '#ffb21f'], { speed: 2.6, up: 3.4, life: 1.1, size: 0.13, g: 3 });   // Golden Axe: this one's logs sell for double
          tr.fall = 0.0001; tr.fallDir = Math.atan2(t.x - hx, t.z - hz); tr.by = e.by; tr.wa = 0; tr.wv = 0; tr.landed = false; tr.popped = false;
          // the logs will lie along where the trunk falls
          tr.logs.forEach(function (l, j) { var d = 0.9 + j * 0.62 * tr.m.userData.size, side = (j % 2 ? 0.22 : -0.22); l.position.set(t.x + Math.sin(tr.fallDir) * d + Math.cos(tr.fallDir) * side, 0, t.z + Math.cos(tr.fallDir) * d - Math.sin(tr.fallDir) * side); l.rotation.y = tr.fallDir + Math.PI / 2 + (j % 2 ? 0.25 : -0.2); });
          if (A && e.by < 0) A.creak();
          break;
        case 'take':
          if (e.tree != null) {
            // a log hops from the stump onto the back
            var lg = TR[e.tree].logs, idx = S().trees[e.tree].left;
            var from = lg[idx] ? lg[idx].position.clone() : treePos(e.tree, 0.3);
            fly('log', from, (function (w) { return function () { return backTop(w); }; })(e.who), 0.32, e.who, { into: true, arc: 1.8, sp: D.TREES[e.tree].sp });
          } else {
            fly(e.k, stationOut(e.from).add(new THREE.Vector3(0, 0.5, 0)), (function (w) { return function () { return backTop(w); }; })(e.who), e.far ? 0.42 : 0.28, e.who, { into: true, arc: e.far ? 2.4 : 1.4, sp: e.sp });
          }
          if (e.who < 0) { pv.squash = 1; if (A) A.pop(S().p.stack.length); }
          break;
        case 'drop':
          fly(e.k, backTop(e.who), (function (k) { return function () { return stationIn(k); }; })(e.st), 0.26, null, { arc: 1.2, sp: e.sp });
          if (A && e.who < 0) A.drop();
          break;
        case 'sell':
          // wood flies over the counter into the customer's arms, one piece after another
          var cm = custMesh(e.c), from = e.from === 'stack' ? backTop(-1) : stockTop();
          if (cm) { cm.inbound++; fly(e.k, from, (function (c) { return function () { return custArms(c); }; })(cm), 0.34, null, { arc: 1.5, sp: e.sp, delay: (e.n || 0) * 0.07, end: (function (c) { return function () { c.inbound = Math.max(0, c.inbound - 1); }; })(cm) }); cm.got.push([e.k, D.SPECIES[e.sp || 'pine'].v]); }
          if (A && e.who === -1 && (e.n || 0) < 6) setTimeout(function () { A.drop(); }, (e.n || 0) * 70);
          break;
        case 'stock':
          fly(e.k, backTop(e.who), function () { return stockTop(); }, 0.42, null, { arc: 2.6, sp: e.sp });   // over the truck
          break;
        case 'served':
          var sm = custMesh(e.c);
          if (sm) {
            sm.leaving = true; sm.happy = 1; burst(sm.x, 2.2, sm.z, lowQ ? 5 : 10, ['#ffd23f', '#ff5d8f', '#ffffff'], { speed: 2, up: 3, life: 0.7, size: 0.1 });
            // their coins hop over the counter to the register (more for a bigger sale), and the till rings
            var nc = Math.max(1, Math.min(lowQ ? 3 : 6, 1 + Math.floor(Math.log10(1 + (e.v || 0)) * 0.9))), rt0 = market.userData.regTop;
            for (i = 0; i < nc; i++) fly('coin', new THREE.Vector3(sm.x + 0.3, 1.25, sm.z), function () { return new THREE.Vector3(rt0[0], rt0[1] + 0.15, rt0[2]); }, 0.42, null, { arc: 2.2, delay: 0.12 + i * 0.06, end: i === nc - 1 ? function () { regBump = 1; ring(rt0[0], rt0[2], '#7dffa6', 1.5, 0.35); } : null });
            if (A && nearP(sm.x, sm.z) < 16) A.till(e.by === -1 ? 0 : nearP(sm.x, sm.z) / 3);
          }
          break;
        case 'proc':
          var sp = D.STATIONS[e.st], u = ST[e.st].g.userData;
          if (e.st === 'saw') burst((sp.in[0] + sp.out[0]) / 2, 0.9, sp.in[1] - 1.25, 4, ['#ffe7b3', '#f5cf8e'], { speed: 2.5, up: 2, life: 0.5, size: 0.07 });
          else ST[e.st].hit = 1;
          ST[e.st].run = 1; void u;
          break;
        case 'unlock':
          // the pad pops, then the size of the party depends on what it was (see celebrate)
          var p = core.PAD[e.pad], big = p.kind === 'area' || p.kind === 'wood', small = (p.max || 1) > 1 && !core.HIRE[p.kind];
          if (PD[p.id]) PD[p.id].punch = 1;
          celebrate(big ? 3 : small ? 1 : 2, p.x, p.z);
          if (A) { if (big) A.fanfare(); else if (small) A.buy(); else A.tada(); }
          if (p.kind === 'build') ST[p.st].pop = 0;
          if (p.kind === 'area') {
            areaFx[p.area].opening = 0.0001;
            // the party runs along the new land too
            var ar = core.AREA[p.area].rect, acx = (ar[0] + ar[1]) / 2, acz = (ar[2] + ar[3]) / 2;
            [0.35, 0.6, 0.9].forEach(function (d, j) { after(d, function () { confetti(p.x + (acx - p.x) * (0.25 + j * 0.2), p.z + (acz - p.z) * (0.25 + j * 0.2), lowQ ? 30 : 60); }); });
          }
          break;
        case 'hire':
          var hm = helperMesh(e.h); hm.pop = 0.0001; ring(hm.x, hm.z, '#7dffa6', 2.6, 0.5, 0.1);
          break;
        case 'pay':
          // your cash runs into the pad as a stream of coins (a few a second)
          payT -= 1 / 30;
          if (payT <= 0) {
            payT = lowQ ? 0.14 : 0.07; var pp2 = core.PAD[e.pad], ox = (Math.sin(tAll * 37) * 0.5) * 0.9, oz = (Math.sin(tAll * 23 + 1) * 0.5) * 0.9;
            fly('coin', new THREE.Vector3(pv.x, 1.15, pv.z), function () { return new THREE.Vector3(pp2.x + ox, 0.12, pp2.z + oz); }, 0.24, null, { arc: 0.9 });
            if (A) A.tick(core.padFill(e.pad));
          }
          break;
        case 'wake':
          if (people[e.h]) { var wp = people[e.h]; wp.pop = 0.55; burst(wp.x, 1.6, wp.z, 22, ['#ffd23f', '#ffffff', '#3f8cff', '#ff5d8f'], { speed: 3.5, up: 4, life: 0.7, size: 0.12 }); }
          break;
        case 'slack':
          if (people[e.h]) { var sp2 = people[e.h]; burst(sp2.x, 1.5, sp2.z, 6, ['#ffffff', '#cfd8e3'], { speed: 0.8, up: 1.2, life: 0.9, size: 0.14, g: -0.6 }); }
          break;
        case 'grow':
          TR[e.tree].pop = 0;
          break;
        case 'plank':   // something for the treehouse, off your back onto the heap
          fly(e.k, backTop(-1), heap, 0.3, null, { arc: 1.3, sp: e.sp }); if (A) A.drop();
          break;
        case 'load':   // something for the river boat, off your back onto its deck
          fly(e.k, backTop(-1), (function (i) { return function () { return hold(i); }; })(e.i), 0.34, null, { arc: 1.6, sp: e.sp }); if (A) A.drop();
          break;
        case 'boatOff': case 'boatIn': case 'boatNew': case 'boatMore':
          sail.hit = 1; if (A) A.horn();
          break;
        case 'chest':
          celebrate(e.all ? 3 : 1, BO.drop[0], BO.drop[1] + 1); if (A) { if (e.all) A.fanfare(); else A.tada(); }
          break;
        case 'gift':
          celebrate(e.all ? 3 : 2, BO.drop[0], BO.drop[1] + 1); if (A) { if (e.all) A.fanfare(); else A.tada(); } fresh = W.fresh = { id: e.id, x: BO.gifts[e.n - 1][2][0], z: BO.gifts[e.n - 1][2][1] };
          break;
        case 'dip':   // a paint chosen: it splashes out of its pot
          burst(e.x, 0.9, e.z, lowQ ? 10 : 24, [D.SPECIES[e.sp].plank, D.SPECIES[e.sp].plank, '#ffffff'], { speed: 2.4, up: 4, life: 0.8, size: 0.14 }); ring(e.x, e.z, D.SPECIES[e.sp].plank, 2.4, 0.5); if (A) A.buy();
          break;
        case 'ghit': case 'giant': case 'seed': case 'run': case 'catch': case 'miss': case 'runEnd': bank.handle(e, pv); break;
        case 'tap':
          burst(e.x + (HO.at[0] - e.x) * 0.25, 1.1, e.z + (HO.at[1] - e.z) * 0.25, lowQ ? 3 : 7, e.c ? [D.SPECIES[e.c].plank, '#ffffff'] : ['#f5cf8e', '#fff1cc', '#ffd23f'], { speed: 2.2, up: 2.2, life: 0.4, size: e.c ? 0.12 : 0.08 });
          if (e.c) { if (A) A.drop(); } else { W.shake(0.03); if (A) A.knock(); }
          break;
        case 'hall': {   // somebody moves in
          var hb = D.SHEDS.makers, hcx = (hb[0] + hb[1]) / 2; celebrate(2, hcx, hb[3] + 1.2); if (A) A.tada();
          break;
        }
        case 'nail':
          ring(e.x, e.z, '#7dffa6', 1.8, 0.4); if (A) A.pop(e.n * 4);
          break;
        case 'house':
          celebrate(e.all ? 3 : 2, HO.at[0], HO.at[1] + 2); if (A) { if (e.all) A.fanfare(); else A.tada(); }
          break;
        case 'zip':
          if (A) A.whoosh(); if (A) after(0.5, A.whoosh);
          break;
        case 'zipEnd':
          burst(pv.x, 0.4, pv.z, lowQ ? 10 : 26, ['#ff7a45', '#ffb13b', '#ff5d8f', '#ffd23f'], { speed: 3, up: 3.4, life: 1.2, size: 0.17, g: 4, flat: true, drag: 1 }); W.shake(0.06); if (A) A.thud(3);
          break;
        case 'legacy':
          people.forEach(function (pp) { if (pp) gone(pp.m, pp.driver); }); people.length = 0;
          celebrate(3, S().p.x, S().p.z);
          break;
      }
    };
    var truckBounce = 0, regBump = 0, payT = 0;
    // ---------------------------------------------------------------- the counter and its customers
    var counterG = tall(M.counter());
    function placeCounter() { counterG.position.set(D.SHOP.counter[0], 0, D.SHOP.counter[1]); scene.add(counterG); }
    placeCounter();
    var stockP = M.pallet(1.35, 1.6, 0.12); stockP.position.set(D.SHOP.stockAt[0], 0, D.SHOP.stockAt[1]); scene.add(stockP);   // what carriers bring waits here
    var CUST_SHIRT = ['#ff5d8f', '#3f8cff', '#2ec46b', '#ff9f1c', '#b28dff', '#ffd23f', '#00c2c7', '#ff6b4a'];
    var CUST_PANTS = ['#2b2d42', '#3c6fd8', '#6a4a2c', '#8a8fa3', '#1f9e55'];
    var CUST_SKIN = ['#f6c9a0', '#e0a679', '#c98d62', '#8d5a3b', '#f2bb8c'];
    var CUST_HAIR = ['#2b1a10', '#4a2f1a', '#c98b4b', '#ffd23f', '#1f2a44', '#a82620'];
    var custs = {};   // id -> { m, x, z, yaw, got: [kinds], inbound, leaving, t }
    function custMesh(id) {
      if (custs[id]) return custs[id];
      var c = null; for (var i = 0; i < core.C.length; i++) if (core.C[i].id === id) c = core.C[i];
      if (!c) return null;
      var L = c.look, pick = function (a, k) { return a[Math.floor(L / k) % a.length]; };
      var hat = L % 3 === 0;
      var m = M.person({ shirt: pick(CUST_SHIRT, 1), plaid: false, pants: pick(CUST_PANTS, 7), skin: pick(CUST_SKIN, 31), hair: pick(CUST_HAIR, 101), hat: pick(CUST_SHIRT, 13), hatKind: hat ? 'cap' : 'none', bun: L % 5 === 1, style: Math.floor(L / 3) % 3, hairKind: ['short', 'curly', 'long', 'swept'][Math.floor(L / 11) % 4], beard: L % 7 === 2 ? '#4a2f1a' : '', axe: false, noPack: true });
      m.position.set(c.x, 0, c.z); scene.add(m);
      return (custs[id] = { m: m, x: c.x, z: c.z, yaw: Math.PI / 2, got: [], inbound: 0, leaving: false, t: 0, happy: 0, pop: 0 });
    }
    function custArms(cm) { cm.m.updateMatrixWorld(true); var h = 0; for (var i = 0; i < cm.got.length - cm.inbound; i++) h += M.ITEM[cm.got[i][0]].h; return cm.m.userData.back.localToWorld(new THREE.Vector3(0, 0.25 + h, 0)); }
    function stockTop() { var n = S().mk.stock.length; return new THREE.Vector3(D.SHOP.stockAt[0], 0.3 + Math.min(n, 24) / 4 * 0.12, D.SHOP.stockAt[1]); }
    function updateCustomers(dt, t) {
      var live = {};
      core.C.forEach(function (c) { var cm = custMesh(c.id); live[c.id] = 1; cm.tx = c.x; cm.tz = c.z; cm.walk = !c.ok; });
      for (var id in custs) {
        var cm = custs[id];
        if (!live[id] && !cm.leaving) cm.leaving = true;   // left some other way (a reload)
        if (cm.leaving) {
          // walk back to the road with what they bought, then go
          // back to the road first, then down it to the bridge
          cm.t += dt; if (cm.z < D.SHOP.road[1] - 0.2 && !cm.onRoad) { var out = D.SHOP.road[0] + D.SHOP.lanes[1], rdx = out - cm.x, rdz = D.SHOP.road[1] - cm.z; if (Math.hypot(rdx, rdz) < 0.3) cm.onRoad = true; }
          var to = cm.onRoad || cm.z >= D.SHOP.road[1] - 0.2 ? [D.SHOP.spawn[0] + D.SHOP.lanes[1], D.SHOP.spawn[1]] : [D.SHOP.road[0] + D.SHOP.lanes[1], D.SHOP.road[1]], dx = to[0] - cm.x, dz = to[1] - cm.z, d = Math.hypot(dx, dz);
          if (cm.t > 0.35 && d > 0.2) { var sp = Math.min(d, 2.8 * dt); cm.x += dx / d * sp; cm.z += dz / d * sp; cm.walk = true; cm.wantYaw = Math.atan2(dx, dz); } else cm.walk = cm.t <= 0.35 ? false : cm.walk;
          if ((d < 0.3 && cm.z > 10) || cm.t > 14) { gone(cm.m); delete custs[id]; continue; }
        } else {
          var ddx = cm.tx - cm.x, ddz = cm.tz - cm.z; cm.x = cm.tx; cm.z = cm.tz;
          cm.wantYaw = Math.hypot(ddx, ddz) > 1e-4 ? Math.atan2(ddx, ddz) : Math.PI / 2;   // in line they face the counter (+x)
        }
        var dy = ((cm.wantYaw - cm.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; cm.yaw += dy * Math.min(1, dt * 10);
        if (cm.pop < 1) { cm.pop = Math.min(1, cm.pop + dt * 3); }
        cm.happy = Math.max(0, cm.happy - dt * 1.5);
        cm.m.position.set(cm.x, Math.sin(cm.happy * Math.PI) * 0.35, cm.z); cm.m.rotation.y = cm.yaw; cm.m.scale.setScalar(back(cm.pop));
        M.animPerson(cm.m, dt, cm.walk ? 0.7 : 0, -1, cm.got.length > 0);
        if (!cm.walk && !cm.got.length) { var u = cm.m.userData; u.body.position.y = Math.abs(Math.sin(t * 2 + cm.x)) * 0.02; }
        cm.m.updateMatrixWorld(true);
        if (cm.got.length) stackLayout(cm.m, cm.got, cm.inbound, cm.walk ? 2 : 0, cm.yaw, 1.5, 1);
      }
    }
    W.customerPos = function (id) { var cm = custs[id]; return cm ? { x: cm.x, z: cm.z } : null; };

    // ---------------------------------------------------------------- following the state
    // A stack on a back: up to maxH tall, then a second column behind it (cols), and no more than that is drawn (the
    // newest things, on top). It leans back a little as its carrier moves, most at the top, never more than half a metre.
    function stackLayout(holder, list, nIn, sway, yaw, maxH, cols) {
      var b = holder.userData.back, n = list.length - (nIn || 0), i, room = (maxH = maxH || 1.9) * (cols || 1), first = n, tot = 0;
      for (i = n - 1; i >= 0; i--) { tot += M.ITEM[list[i][0]].h; if (tot > room + 1e-6) break; first = i; }
      var h = 0, col = 0, lean0 = Math.min(6, sway) * 0.085;
      for (i = first; i < n; i++) {
        var k = list[i][0], ih = M.ITEM[k].h, it = take(k, spOf(list[i][1] || 1));
        if (h + ih > maxH + 1e-6 && col < (cols || 1) - 1) { col++; h = 0; }
        var up = h / maxH;
        V.set(Math.sin(i * 1.7) * 0.03, 0.35 + h, -lean0 * up * up - col * 0.42);
        b.localToWorld(V); it.position.copy(V);
        it.rotation.set(0, yaw + (k === 'furn' ? Math.PI : Math.PI / 2) + Math.sin(i * 2.3) * 0.12, 0);
        h += ih;
      }
    }
    var tAll = 0;
    W.update = function (dt, t) {
      var A = HW.Audio;
      tAll = t; var s = S(), P = s.p;
      resetPool();
      // you
      var k = 1 - Math.exp(-dt * 30);
      pv.x += (P.x - pv.x) * k; pv.z += (P.z - pv.z) * k;
      var wantYaw = Math.atan2(P.fx, P.fz);
      if (P.chop >= 0) { var ct = D.TREES[P.chop]; wantYaw = Math.atan2(ct.x - P.x, ct.z - P.z); }
      else if (P.giant >= 0) { var gp = bank.plotAt(P.giant); wantYaw = Math.atan2(gp[0] - P.x, gp[1] - P.z); }
      else if (P.ham >= 0) wantYaw = Math.atan2(HO.at[0] - P.x, HO.at[1] - P.z);
      var dy = ((wantYaw - pv.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pv.yaw += dy * Math.min(1, dt * 14);
      player.position.set(pv.x, (P.y || 0) + (pv.up || 0), pv.z); player.rotation.y = pv.yaw;
      // a little squash each time something lands on your back
      pv.squash = (pv.squash || 0) * Math.exp(-dt * 14); player.scale.set(1 + 0.05 * pv.squash, 1 - 0.07 * pv.squash, 1 + 0.05 * pv.squash);
      var spd = Math.hypot(P.vx, P.vz), mv = Math.min(1, spd / 6);
      M.animPerson(player, dt, mv, P.chop >= 0 ? P.sw / core.swingTime() : P.giant >= 0 ? core.river.swing() : P.ham >= 0 ? P.ham : -1, s.p.stack.length > 0 || P.ride > 0);
      player.updateMatrixWorld(true);
      stackLayout(player, P.stack, inbound.p, mv * 6, pv.yaw, 2.5, 2);
      if (gold) { goldSpark -= dt; if (goldSpark <= 0) { goldSpark = 0.12; var bw = new THREE.Vector3(); player.userData.blade.getWorldPosition(bw); burst(bw.x, bw.y, bw.z, 1, ['#fff3a0', '#ffd23f'], { speed: 0.4, up: 0.6, life: 0.6, size: 0.06, g: -0.5 }); } }

      // helpers
      for (var hi = 0; hi < core.H.length; hi++) {
        var h = core.H[hi], pm = helperMesh(hi);
        var dx = h.x - pm.x, dz = h.z - pm.z, hsp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
        pm.x += dx * k; pm.z += dz * k;
        pm.lean = (pm.lean || 0) + ((h.moving ? 3 : 0) - (pm.lean || 0)) * Math.min(1, dt * 6);   // the load settles when they stop
        var hy = Math.atan2(h.fx, h.fz), d2 = ((hy - pm.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; pm.yaw += d2 * Math.min(1, dt * 10);
        pm.m.position.set(pm.x, 0, pm.z); pm.m.rotation.y = pm.yaw;
        if (pm.pop < 1) { pm.pop = Math.min(1, pm.pop + dt * 2.5); pm.m.scale.setScalar(back(pm.pop)); }
        var hs = core.helperStatus(h), pose = hs === 'nap' || hs === 'phone' || hs === 'lean' ? hs : hs === 'break' && h.bench ? 'sit' : hs === 'run' ? 'run' : '';
        if (pm.driver) {
          // the forklift: bob along, the light blinks while it works; its driver sits (or naps / scrolls)
          var fu = pm.m.userData; fu.phase += dt * 10 * (h.moving ? 1 : 0);
          fu.body.position.y = h.moving ? Math.abs(Math.sin(fu.phase)) * 0.04 : 0;
          fu.light.visible = !core.slacking(h) && Math.sin(t * 8) > 0;
          M.posePerson(pm.driver, hs === 'nap' || hs === 'phone' ? hs : 'sit', t + hi);
        } else {
          M.animPerson(pm.m, dt, pose ? 0 : Math.min(1, hsp / 4) * (h.moving ? 1 : 0.2), !pose && h.st === 'chop' && h.role === 'jack' ? (h.sw || 0) / 0.5 : -1, !pose && h.carry.length > 0);
          if (pose) M.posePerson(pm.m, pose, t + hi);
          else if (pm.pose) M.posePerson(pm.m, '', 0);
          // on the bench the seat is higher than the ground
          pm.m.position.y = pose === 'sit' ? 0.22 : 0;
        }
        pm.pose = pose;
        // Zzz puffs over a napping helper; a dash of speed lines on the ×2 burst after a wake
        if (hs === 'nap') { pm.zz -= dt; if (pm.zz <= 0) { pm.zz = 0.9; burst(pm.x + 0.2, pm.driver ? 2.6 : 1.9, pm.z, 1, ['#ffffff'], { speed: 0.25, up: 0.9, life: 1.2, size: 0.16, g: -0.4, flat: true }); } }
        if (h.burst > 0 && h.moving && Math.random() < dt * 14) burst(pm.x, 0.4, pm.z, 1, ['#ffd23f', '#ffffff'], { speed: 0.6, up: 0.8, life: 0.4, size: 0.09 });
        pm.m.updateMatrixWorld(true);
        stackLayout(pm.m, h.carry, inbound[String(hi)], pm.lean, pm.yaw, pm.driver ? 2.1 : 1.9, pm.driver ? 2 : 1);
      }

      // trees
      for (var ti = 0; ti < TR.length; ti++) {
        var tr = TR[ti], ts = s.trees[ti], def = D.TREES[ti], on = core.treeOn(ti), u = tr.m.userData;
        var areaLocked = !core.areaOpen(def.a);
        if (!on && !areaLocked) { tr.m.visible = false; continue; }
        tr.m.visible = true;
        if (areaLocked) { u.fell.visible = true; u.fell.rotation.set(0, 0, 0); u.stump.visible = u.stumpTop.visible = false; u.fell.scale.setScalar(1); continue; }
        var local = tr.fallDir - tr.m.rotation.y;
        if (ts.st === 0) {
          u.fell.visible = true; u.stump.visible = u.stumpTop.visible = false; tr.fall = 0;
          // hit wobble: a spring that leans the tree away from the axe, plus a quick squash
          tr.wv += (-70 * tr.wa - 8 * tr.wv) * dt; tr.wa += tr.wv * dt; tr.squash *= Math.exp(-dt * 12);
          var wl = tr.wdir - tr.m.rotation.y, wa = tr.wa * 0.22;
          u.fell.rotation.set(Math.cos(wl) * wa, 0, -Math.sin(wl) * wa);
          var sq = tr.squash;
          if (tr.pop < 1) { tr.pop = Math.min(1, tr.pop + dt * 2.6); u.fell.scale.setScalar(0.35 + 0.65 * back(tr.pop)); }
          else u.fell.scale.set(1 + 0.05 * sq, 1 - 0.08 * sq, 1 + 0.05 * sq);
          u.crown.rotation.z = Math.sin(t * 1.3 + ti) * 0.02 - Math.sin(wl) * tr.wa * 0.12; u.crown.rotation.x = Math.cos(wl) * tr.wa * 0.12;
          if (ts.hp >= D.SPECIES[def.sp].hp - 1e-9) { u.notchM[0].visible = u.notchM[1].visible = false; tr.dmg = 0; }
        } else {
          u.stump.visible = u.stumpTop.visible = true;
          if (tr.fall > 0 && tr.fall < 1.35) {
            // the fall: slow at first, faster and faster; a thump and one bounce; then it pops into logs
            var was = tr.fall;
            tr.fall = Math.min(1.35, tr.fall + dt * (tr.fall < 1 ? 1.9 : 1.6));
            var a = tr.fall < 1 ? Math.pow(tr.fall, 2.6) * Math.PI / 2 : Math.PI / 2 - Math.sin((tr.fall - 1) / 0.35 * Math.PI) * 0.16;
            u.fell.visible = true; u.fell.scale.setScalar(1);
            u.fell.rotation.set(Math.cos(local) * a, 0, -Math.sin(local) * a);
            if (was < 1 && tr.fall >= 1) {
              var reach = 1.4 * u.size, lx = def.x + Math.sin(tr.fallDir) * reach * 1.4, lz = def.z + Math.cos(tr.fallDir) * reach * 1.4;
              burst(lx, 0.2, lz, lowQ ? 10 : 26, ['#e9dcc0', '#d9c7a1', '#ffffff'], { speed: 3.5, up: 1.6, life: 0.9, size: 0.2, drag: 1.5 });
              if (!lowQ) burst(lx, 1.2, lz, 16, [u.color], { speed: 2.5, up: 2.5, life: 1.4, size: 0.16, g: 2.5, flat: true, drag: 1 });
              if (A) A.thud(D.SPECIES[def.sp].logs * 2, tr.by < 0 ? 0 : nearP(def.x, def.z) / 3);
              if (tr.by < 0 || nearP(def.x, def.z) < 8) W.shake(tr.by < 0 ? 0.22 : 0.07);
            }
            if (tr.fall >= 1.35) {
              u.fell.visible = false; tr.logPop = 0;
              var mid = 0.8 * u.size;
              burst(def.x + Math.sin(tr.fallDir) * mid * 1.6, 0.6, def.z + Math.cos(tr.fallDir) * mid * 1.6, lowQ ? 8 : 18, [u.color, '#ffffff', '#f5cf8e'], { speed: 3, up: 3, life: 0.7, size: 0.15 });
              if (A && tr.by < 0) A.pop(4);
            }
          } else if (ts.st === 2) {
            // a sapling springs up on the stump
            u.fell.visible = true; u.fell.rotation.set(0, 0, Math.sin(t * 3 + ti) * 0.05);
            var g = 1 - Math.max(0, ts.t) / D.SPECIES[def.sp].regrow, sg = Math.min(1, g * 6);
            u.fell.scale.setScalar((0.14 + 0.56 * g * g) * (sg < 1 ? back(sg) : 1));   // it grows most of the way before it pops up full
            u.stump.visible = u.stumpTop.visible = g < 0.3;
            u.notchM[0].visible = u.notchM[1].visible = false;
          } else u.fell.visible = false;
        }
        var nLogs = ts.st === 1 && tr.fall >= 1.35 ? ts.left : 0;
        if (ts.st === 1 && tr.fall === 0) nLogs = ts.left;   // fallen before this page drew it
        if (tr.logPop != null && tr.logPop < 1) tr.logPop = Math.min(1, tr.logPop + dt * 2.5);
        for (var li = 0; li < Math.min(nLogs, tr.logs.length); li++) {
          var lg0 = take('log', ts.g ? 'golden' : def.sp), lk = tr.logPop == null ? 1 : Math.max(0, Math.min(1, tr.logPop * 2.2 - li * 0.3));
          lg0.position.copy(tr.logs[li].position); lg0.rotation.copy(tr.logs[li].rotation); if (lk < 1) lg0.scale = Math.max(0.01, back(lk));
        }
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
          var qt = take(sd.from, spOf(ss.inq[qi])), slot = (qi + (t * 1.2 * stv.run) % 1) * 0.42;
          qt.position.set(sd.in[0] + 0.6 + Math.min(len * 0.42, slot), 0.58, sd.in[1] - 1.25); qt.rotation.set(0, Math.PI / 2, 0);
        }
        // the output pile on the pallet: 2 x 2 per layer
        var nOut = ss.out.length, hgt = M.ITEM[sd.to].h;
        for (var oi = 0; oi < nOut; oi++) {
          var ot = take(sd.to, spOf(ss.out[oi])), layer = Math.floor(oi / 4), c = oi % 4;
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
      drawSheds(dt, t); drawHouse(dt, t); stepPet(dt, t);
      // the truck bounces when it takes something; money stacks on the register
      truckBounce = Math.max(0, truckBounce - dt * 4);
      market.userData.truck.position.y = Math.sin(truckBounce * Math.PI) * 0.12;
      updateCustomers(dt, t);
      // the stock shelf next to the counter: what carriers brought, 2 x 2 a layer
      var stk = s.mk.stock, nS = Math.min(stk.length, 24);
      for (var si2 = 0; si2 < nS; si2++) {
        var k2 = stk[stk.length - nS + si2][0], sit = take(k2, spOf(stk[stk.length - nS + si2][1])), lay = Math.floor(si2 / 4), cc = si2 % 4;
        sit.position.set(D.SHOP.stockAt[0] - 0.3 + (cc % 2) * 0.6, 0.12 + lay * 0.2, D.SHOP.stockAt[1] - 0.35 + Math.floor(cc / 2) * 0.7); sit.rotation.set(0, 0, 0);
      }
      var nb = s.counter > 0 ? Math.min(14, 1 + Math.floor(Math.log10(1 + s.counter) * 2.2)) : 0, rt = market.userData.regTop;
      regBump = Math.max(0, regBump - dt * 5);
      market.userData.reg.scale.set(1 + 0.08 * regBump, 1 - 0.1 * regBump, 1 + 0.08 * regBump);
      for (var bi = 0; bi < nb; bi++) { var bl = billsPool(bi); bl.visible = true; bl.position.set(rt[0] - 0.2 + (bi % 2) * 0.4 - 0.2 + 0.2, rt[1] + Math.floor(bi / 2) * 0.1 + Math.sin(regBump * Math.PI) * 0.08, rt[2] - 0.25 + (Math.floor(bi / 2) % 2) * 0.5); bl.rotation.y = bi * 0.3; }
      for (bi = nb; bi < bills.length; bi++) bills[bi].visible = false;
      var cOn = core.padDone('coffee');
      if (cOn && !coffee.visible) coffeePop = 0;
      coffee.visible = cOn;
      if (cOn) { if (coffeePop < 1) { coffeePop = Math.min(1, coffeePop + dt * 1.8); coffee.scale.set(1, back(coffeePop), 1); } cStand.userData.mug.rotation.y += dt * 1.5; }
      var lgOn = core.legacyOn(), lgReady = core.legacyGain() >= 1;
      stone.userData.gem.rotation.y += dt * (lgReady ? 3.2 : 1.4); stone.userData.gem.position.y = 3.3 + Math.sin(t * 2) * 0.14;
      stone.userData.gem.scale.set(0.24, 0.36, 0.24).multiplyScalar(lgReady ? 1.15 + 0.12 * Math.sin(t * 5) : 1);
      stone.userData.sprout.rotation.z = Math.sin(t * 1.4) * 0.04;
      if (lgReady && !lowQ && Math.sin(t * 9) > 0.93) burst(D.LEGACY.stone[0], 2.6, D.LEGACY.stone[1], 1, ['#c9b6ff', '#ffe066', '#ffffff'], { speed: 0.7, up: 1.2, life: 0.9, size: 0.09, g: -0.3 });
      if (lgOn && !zStone.visible) zStonePop = 0;
      zStone.visible = lgOn;
      if (zStonePop < 1) { zStonePop = Math.min(1, zStonePop + dt * 2.5); zStone.scale.setScalar(Math.max(0.01, back(zStonePop))); }
      zStone.userData.fill.material.opacity = 0.25 + (lgReady ? 0.35 * (0.5 + 0.5 * Math.sin(t * 5)) : 0);

      // pads
      Object.keys(GRP).forEach(function (k) {
        var b = GRP[k], on = b.pads.some(function (p) { return core.padVisible(p); });
        if (on && !b.g.visible) b.pop = 0;
        b.g.visible = on; if (on && b.pop < 1) { b.pop = Math.min(1, b.pop + dt * 2); b.g.children.forEach(function (c) { c.material.opacity = b.pop; }); }
      });
      D.PADS.forEach(function (p) {
        var pd = PD[p.id], vis = core.padVisible(p);
        if (vis && !pd.vis) { pd.pop = 0; pd.out = 0; }
        if (!vis && pd.vis) pd.out = 1;   // just finished for good: it swells, flashes full and shrinks away
        pd.vis = vis;
        if (!vis) {
          if (pd.out > 0) { pd.out = Math.max(0, pd.out - dt * 4); var ok = 1 - pd.out; pd.g.visible = pd.out > 0; pd.g.scale.setScalar(ok < 0.35 ? 1 + 0.5 * ok : 1.175 * Math.max(0.01, 1 - (ok - 0.35) / 0.65)); pd.g.userData.fill.scale.z = 1; pd.g.userData.fill.visible = true; }
          else pd.g.visible = false;
          return;
        }
        pd.g.visible = true;
        if (pd.pop < 1) { pd.pop = Math.min(1, pd.pop + dt * 2.5); pd.g.scale.setScalar(back(pd.pop)); }
        else if (pd.punch > 0) { pd.punch = Math.max(0, pd.punch - dt * 3.5); pd.g.scale.setScalar(1 + 0.22 * Math.sin(pd.punch * Math.PI) * pd.punch); if (pd.punch > 0.6) pd.fill = 1; }
        else pd.g.scale.setScalar(1);
        var f = core.padFill(p.id); pd.fill += (f - pd.fill) * Math.min(1, dt * 12);
        pd.g.userData.fill.scale.z = Math.max(0.001, pd.fill); pd.g.userData.fill.visible = pd.fill > 0.002;
        var onIt = s.p.pad === p.id;
        pd.g.userData.dash.material.opacity = onIt ? 1 : 0.8 + 0.2 * Math.sin(t * 4);
        pd.g.userData.base.material.opacity = onIt ? 0.55 : 0.42;
      });
      // areas opening: the shade lifts, and the fences between it and open land drop away
      D.AREAS.forEach(function (a) {
        var fx = areaFx[a.id], open = core.areaOpen(a.id);
        if (fx.opening > 0 && fx.opening < 1) {
          fx.opening = Math.min(1, fx.opening + dt * 1.2);
          fx.shade.material.opacity = 0.3 * (1 - fx.opening);
        } else if (!(fx.opening > 0)) {
          fx.shade.visible = !open; fx.shade.material.opacity = 0.3;
        }
      });
      FENCES.forEach(function (fe) {
        if (!core.areaOpen(fe.a) || (fe.b && !core.areaOpen(fe.b))) { fe.f.visible = true; fe.f.position.y = 0; return; }
        var op = 0; [fe.a, fe.b].forEach(function (id) { var o = id && areaFx[id].opening; if (o > 0 && o < 1) op = Math.max(op, o); });
        fe.f.visible = op > 0; fe.f.position.y = -1.2 * ease(op);
      });
      // the workshop's pad sits where the workshop goes: don't draw both
      // things in the air
      for (var fi = flights.length - 1; fi >= 0; fi--) {
        var fl = flights[fi]; fl.t += dt;
        if (fl.t < 0) continue;
        var kk = Math.min(1, fl.t / fl.dur), to = fl.to(), it2 = take(fl.k, fl.sp);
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
      stepFlashes(dt); stepRings(dt); stepLater(dt);
      pMesh.count = n; pMesh.instanceMatrix.needsUpdate = true; if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;

      // the goal arrow
      var gl = W.goal, showA = gl && !gl.here && Math.hypot(gl.x - pv.x, gl.z - pv.z) > 2.2;
      arrow.visible = !!showA; bring.visible = !!(gl && !gl.here && gl.kind !== 'wait');
      if (showA) { arrow.position.set(pv.x, 0, pv.z); arrow.rotation.y = Math.atan2(gl.x - pv.x, gl.z - pv.z) + Math.PI; chev.position.z = -1.6 - Math.sin(t * 6) * 0.15; }
      if (bring.visible) { bring.position.set(gl.x, 0.05, gl.z); bring.scale.setScalar((gl.kind === 'tree' ? 1.1 : 1.3) * (1 + 0.1 * Math.sin(t * 6))); }

      // camera: above and behind you, a little further on a tall phone screen
      var zk = portrait ? 1 : Math.max(0.8, Math.min(1, camH / 600));   // a phone held sideways: come in closer
      var cy = (portrait ? 25 : 20.5) * zk * zoomK, cz = (portrait ? 19 : 17) * zk * zoomK;
      var tx = pv.x, tz = pv.z - (portrait ? 0.5 : 1);
      camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 6);
      camera.position.z += (tz + cz - camera.position.z) * Math.min(1, dt * 6);
      camera.position.y = cy;
      var lookX = camera.position.x, lookZ = camera.position.z - cz;
      if (trauma > 0) {
        trauma = Math.max(0, trauma - dt * 1.5);
        var sh = trauma * trauma * 0.75;
        camera.position.x += (Math.sin(t * 41) + Math.sin(t * 67 + 1.3)) * 0.5 * sh; camera.position.y += (Math.sin(t * 53 + 2.1) + Math.sin(t * 79 + 0.4)) * 0.5 * sh;
      }
      camera.lookAt(lookX, 0, lookZ);
      drawItems();
      // the sun's shadow box follows you
      sun.position.set(lookX + 14, 30, lookZ + 10); sun.target.position.set(lookX, 0, lookZ); sun.target.updateMatrixWorld();
      streamTex.offset.x += dt * 0.015;
    };
    var bills = [];
    function billsPool(i) { if (!bills[i]) { bills[i] = M.bills(); scene.add(bills[i]); } return bills[i]; }
    W.snap = function () {
      // jump the camera and everyone to where they are (after loading or a Legacy restart)
      pv.x = S().p.x; pv.z = S().p.z; flights.length = 0; inbound = {}; sail.snap = true;
      for (var id in PD) { PD[id].out = 0; PD[id].punch = 0; }
      for (var aid in areaFx) areaFx[aid].opening = 0;
      camera.position.set(pv.x, 19, pv.z + 15);
      people.forEach(function (pp, i) { if (pp && core.H[i]) { pp.x = core.H[i].x; pp.z = core.H[i].z; } });
    };
    W.render = function () { renderer.render(scene, camera); };
    W.resetPeople = function () { people.forEach(function (pp) { if (pp) gone(pp.m, pp.driver); }); people.length = 0; for (var id in custs) gone(custs[id].m); custs = {}; };
    void tAll;
    return W;
  };
})();
