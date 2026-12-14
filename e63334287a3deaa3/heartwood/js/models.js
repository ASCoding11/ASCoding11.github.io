/*
 * Heartwood: the low-poly models, all made in code (no files to load). Each model is a few shapes merged into one
 * mesh with vertex colours (Builder), so the whole camp is a few hundred draw calls at most. world.js places them.
 *   HW.M.tree(species, rare)  -> { g: Group (base at 0), crown: Object3D that sways, h: height, r: trunk radius }
 *   HW.M.stump(species), HW.M.log(), HW.M.plank(), HW.M.crate()  geometries for the instanced piles
 *   HW.M.worker(shirt), HW.M.axe(), HW.M.saw(), HW.M.harvester(), HW.M.vehicle(stage), HW.M.building(id, stage)
 */
(function () {
  'use strict';
  var HW = window.HW = window.HW || {};
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- merged, vertex-coloured geometry
  function Builder() { this.p = []; this.n = []; this.c = []; }
  Builder.prototype.add = function (geo, color, x, y, z, rx, ry, rz, jitter, seed) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    var m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)); m.setPosition(x || 0, y || 0, z || 0);
    g.applyMatrix4(m);
    var P = g.attributes.position.array, N = g.attributes.normal.array, col = lin(color), j = jitter || 0, r = rng(seed || (x * 97 + z * 13 + y * 7) * 1000 | 0);
    for (var i = 0; i < P.length; i += 9) {
      var k = 1 + (r() - 0.5) * 2 * j;
      for (var v = 0; v < 9; v += 3) { this.p.push(P[i + v], P[i + v + 1], P[i + v + 2]); this.n.push(N[i + v], N[i + v + 1], N[i + v + 2]); this.c.push(col.r * k, col.g * k, col.b * k); }
    }
    g.dispose(); if (g !== geo) geo.dispose();
    return this;
  };
  Builder.prototype.box = function (x, y, z, w, h, d, color, ry, rx, rz, j) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz, j); };
  Builder.prototype.cyl = function (x, y, z, rt, rb, h, color, seg, rx, ry, rz, j) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg || 8), color, x, y, z, rx, ry, rz, j); };
  Builder.prototype.cone = function (x, y, z, r, h, color, seg, j) { return this.add(new THREE.ConeGeometry(r, h, seg || 8), color, x, y, z, 0, 0, 0, j); };
  // a lumpy ball (a clump of leaves, a rock): an icosahedron with each corner pushed in or out a little
  Builder.prototype.blob = function (x, y, z, r, color, sy, seed, detail, j) {
    var g = new THREE.IcosahedronGeometry(r, detail == null ? 1 : detail), P = g.attributes.position.array, rr = rng((seed || 1) * 977 + 5), cache = {};
    for (var i = 0; i < P.length; i += 3) {
      var key = P[i].toFixed(2) + ',' + P[i + 1].toFixed(2) + ',' + P[i + 2].toFixed(2), k = cache[key] || (cache[key] = 0.8 + rr() * 0.4);
      P[i] *= k; P[i + 1] *= k * (sy || 1); P[i + 2] *= k;
    }
    g.computeVertexNormals();
    return this.add(g, color, x, y, z, 0, 0, 0, j == null ? 0.1 : j, seed);
  };
  Builder.prototype.geo = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  };
  Builder.prototype.mesh = function (mat) { var m = new THREE.Mesh(this.geo(), mat || MAT.std); m.castShadow = true; m.receiveShadow = true; return m; };

  var MAT = {
    std: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    smooth: new THREE.MeshLambertMaterial({ vertexColors: true }),
    gold: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: lin('#7a5410') }),
    ancient: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: lin('#1d4a44') }),
    glass: new THREE.MeshLambertMaterial({ color: lin('#cfe9ef'), transparent: true, opacity: 0.45 }),
    water: new THREE.MeshLambertMaterial({ color: lin('#4f9ec0'), transparent: true, opacity: 0.85 })
  };
  HW.lin = lin; HW.rng = rng; HW.Builder = Builder; HW.MAT = MAT;

  // ---------------------------------------------------------------- trees
  // the look of each species: trunk colour and size, and how the crown is built
  var LOOK = {
    pine:      { bark: '#6b4a2f', h: 6.2, r: 0.26, leaf: ['#2f6b3f', '#3a7d47', '#285c37'], kind: 'cone' },
    birch:     { bark: '#e9e4d6', h: 6.0, r: 0.2, leaf: ['#9cc65a', '#b5d36a', '#86b54c'], kind: 'birch' },
    oak:       { bark: '#5c4128', h: 5.4, r: 0.42, leaf: ['#4f8a3a', '#5f9a44', '#447a33'], kind: 'round' },
    maple:     { bark: '#5a3c26', h: 5.8, r: 0.34, leaf: ['#d9602a', '#e88a2e', '#c4452b'], kind: 'round' },
    cedar:     { bark: '#7d4a32', h: 7.6, r: 0.32, leaf: ['#3f6f5e', '#4d8070', '#335f50'], kind: 'column' },
    walnut:    { bark: '#3f2c1f', h: 6.0, r: 0.45, leaf: ['#6f8f2e', '#83a03a', '#5f7f28'], kind: 'wide' },
    redwood:   { bark: '#8e4630', h: 14, r: 0.95, leaf: ['#2d5e3c', '#376c45', '#254f33'], kind: 'giant' },
    ironbark:  { bark: '#4b4a48', h: 12, r: 0.8, leaf: ['#6e8a6a', '#7f9b79', '#5f7a5c'], kind: 'sparse' },
    elderwood: { bark: '#5b4a3a', h: 13, r: 1.15, leaf: ['#4fa38f', '#6cc2a6', '#3f8c7b'], kind: 'elder' }
  };
  HW.LOOK = LOOK;
  var treeCache = {};
  function treeGeos(sp, variant) {
    var key = sp + ':' + variant;
    if (treeCache[key]) return treeCache[key];
    var L = LOOK[sp], r = rng(variant * 131 + sp.length * 17 + sp.charCodeAt(1)), tb = new Builder(), cb = new Builder();
    var h = L.h * (0.9 + r() * 0.2), rr = L.r, crownY = 0;
    // trunk, with a root flare
    if (L.kind === 'birch') {
      tb.cyl(0, h * 0.45, 0, rr * 0.75, rr, h * 0.9, L.bark, 7, 0, 0, 0, 0.04);
      for (var k = 0; k < 7; k++) { var a = r() * 6.28, y = 0.5 + r() * h * 0.75; tb.box(Math.cos(a) * rr * 0.85, y, Math.sin(a) * rr * 0.85, 0.12, 0.05, 0.12, '#2b2620', -a); }
    } else if (L.kind === 'elder') {
      for (var t = 0; t < 3; t++) { var ta = t * 2.1 + r(); tb.cyl(Math.cos(ta) * rr * 0.35, h * 0.3, Math.sin(ta) * rr * 0.35, rr * 0.45, rr * 0.75, h * 0.62, L.bark, 7, Math.sin(ta) * 0.12, 0, -Math.cos(ta) * 0.12, 0.06); }
      tb.cyl(0, h * 0.62, 0, rr * 0.5, rr * 0.8, h * 0.3, L.bark, 7, 0, 0, 0, 0.06);
    } else {
      tb.cyl(0, h * 0.4, 0, rr * 0.7, rr, h * 0.8, L.bark, 7, 0, 0, 0, 0.05);
    }
    tb.cyl(0, 0.18, 0, rr * 1.05, rr * 1.45, 0.36, L.bark, 7, 0, 0, 0, 0.05);
    var leaf = L.leaf;
    if (L.kind === 'cone') {
      crownY = h * 0.25;
      for (var i = 0; i < 4; i++) { var cr = (1.9 - i * 0.38) * (0.95 + r() * 0.1), ch = 2.1 - i * 0.2; cb.cone(0, i * 1.15 + ch / 2, 0, cr, ch, leaf[i % 3], 8, 0.08); }
    } else if (L.kind === 'column') {
      crownY = h * 0.18;
      for (var i2 = 0; i2 < 5; i2++) cb.cone(0, i2 * 1.25 + 1.2, 0, 1.45 - i2 * 0.2, 2.6, leaf[i2 % 3], 7, 0.08);
    } else if (L.kind === 'birch') {
      crownY = h * 0.5;
      for (var b2 = 0; b2 < 5; b2++) { var ba = b2 * 1.3 + r(); cb.blob(Math.cos(ba) * 0.7, 1 + r() * 2.2, Math.sin(ba) * 0.7, 1.0 + r() * 0.3, leaf[b2 % 3], 1.15, variant * 7 + b2); }
    } else if (L.kind === 'round' || L.kind === 'wide') {
      crownY = h * 0.55;
      var spread = L.kind === 'wide' ? 1.9 : 1.35, n = L.kind === 'wide' ? 7 : 6;
      cb.blob(0, 1.4, 0, spread * 1.1, leaf[0], 0.8, variant * 11);
      for (var b = 0; b < n; b++) { var a2 = b / n * 6.28 + r() * 0.5; cb.blob(Math.cos(a2) * spread, 0.9 + r() * 1.1, Math.sin(a2) * spread, 0.95 + r() * 0.45, leaf[(b + 1) % 3], 0.85, variant * 13 + b); }
      // a few branches showing under the leaves
      for (var br = 0; br < 3; br++) { var a3 = br * 2.1 + r(); tb.cyl(Math.cos(a3) * 0.6, h * 0.62, Math.sin(a3) * 0.6, 0.08, 0.14, 1.6, L.bark, 5, Math.sin(a3) * 0.9, 0, -Math.cos(a3) * 0.9); }
    } else if (L.kind === 'giant') {
      crownY = h * 0.62;
      for (var g = 0; g < 4; g++) cb.cone(0, g * 1.5 + 1.2, 0, 3.0 - g * 0.55, 2.8, leaf[g % 3], 9, 0.08);
    } else if (L.kind === 'sparse') {
      crownY = h * 0.6;
      for (var s2 = 0; s2 < 6; s2++) { var a4 = s2 * 1.05 + r(); cb.blob(Math.cos(a4) * 1.9, 1 + r() * 2.4, Math.sin(a4) * 1.9, 1.0 + r() * 0.5, leaf[s2 % 3], 0.6, variant * 17 + s2); }
      for (var br2 = 0; br2 < 4; br2++) { var a5 = br2 * 1.6 + r(); tb.cyl(Math.cos(a5) * 1, h * 0.7, Math.sin(a5) * 1, 0.1, 0.2, 2.4, L.bark, 5, Math.sin(a5) * 1.0, 0, -Math.cos(a5) * 1.0); }
    } else if (L.kind === 'elder') {
      crownY = h * 0.7;
      cb.blob(0, 1.6, 0, 3.4, leaf[0], 0.7, variant * 19);
      for (var e = 0; e < 7; e++) { var a6 = e / 7 * 6.28 + r() * 0.4; cb.blob(Math.cos(a6) * 3, 0.8 + r() * 1.6, Math.sin(a6) * 3, 1.5 + r() * 0.6, leaf[(e + 1) % 3], 0.75, variant * 23 + e); }
    }
    return (treeCache[key] = { trunk: tb.geo(), crown: cb.geo(), h: h, r: rr, crownY: crownY });
  }
  // a whole tree, base at y = 0. The crown is its own mesh so it can sway in the wind.
  HW.M = {};
  HW.M.tree = function (sp, variant, rare) {
    var t = treeGeos(sp, variant % 3), g = new THREE.Group();
    var trunk = new THREE.Mesh(t.trunk, rare === 'golden' ? MAT.gold : rare === 'ancient' ? MAT.ancient : MAT.std);
    var crown = new THREE.Mesh(t.crown, rare === 'golden' ? MAT.gold : rare === 'ancient' ? MAT.ancient : MAT.std);
    trunk.castShadow = crown.castShadow = true; trunk.receiveShadow = crown.receiveShadow = true;
    crown.position.y = t.crownY;
    g.add(trunk); g.add(crown);
    if (rare === 'ancient') g.scale.setScalar(1.25);
    return { g: g, crown: crown, trunk: trunk, h: t.h, r: t.r };
  };
  var stumpCache = {};
  HW.M.stumpGeo = function (sp) {
    if (stumpCache[sp]) return stumpCache[sp];
    var L = LOOK[sp], b = new Builder();
    b.cyl(0, 0.25, 0, L.r * 0.92, L.r * 1.4, 0.5, L.bark, 8, 0, 0, 0, 0.05);
    b.cyl(0, 0.505, 0, L.r * 0.86, L.r * 0.86, 0.02, '#e7c995', 8);
    b.cyl(0, 0.515, 0, L.r * 0.5, L.r * 0.5, 0.02, '#cfa66c', 8);
    return (stumpCache[sp] = b.geo());
  };
  // one log lying along x, 1.6 long: bark round, pale cut ends (instanced and tinted per species)
  HW.M.logGeo = function () {
    var b = new Builder();
    b.cyl(0, 0, 0, 0.2, 0.2, 1.6, '#ffffff', 8, 0, 0, Math.PI / 2, 0.06);
    b.cyl(0.805, 0, 0, 0.17, 0.17, 0.02, '#f2dcb0', 8, 0, 0, Math.PI / 2);
    b.cyl(-0.805, 0, 0, 0.17, 0.17, 0.02, '#f2dcb0', 8, 0, 0, Math.PI / 2);
    return b.geo();
  };
  HW.M.plankGeo = function () { var b = new Builder(); b.box(0, 0, 0, 1.5, 0.08, 0.3, '#ffffff', 0, 0, 0, 0.05); return b.geo(); };
  HW.M.crateGeo = function () {
    var b = new Builder();
    b.box(0, 0.3, 0, 0.6, 0.6, 0.6, '#ffffff');
    for (var i = 0; i < 2; i++) { b.box(0, 0.12 + i * 0.36, 0.305, 0.62, 0.08, 0.02, '#d9c49c'); b.box(0, 0.12 + i * 0.36, -0.305, 0.62, 0.08, 0.02, '#d9c49c'); }
    return b.geo();
  };
  // bark tints for the instanced logs, planks and goods
  HW.TINT = { pine: '#9a6a43', birch: '#e8e1cf', oak: '#7a5636', maple: '#8a5a3a', cedar: '#a05d3f', walnut: '#5a3f2b', redwood: '#a5533a', ironbark: '#6a6866', elderwood: '#6f5d4a' };
  HW.WOOD = { pine: '#f0d29a', birch: '#f5e6c4', oak: '#d6a971', maple: '#e9c79a', cedar: '#d98e64', walnut: '#8a5d3d', redwood: '#c4664a', ironbark: '#9d8a72', elderwood: '#b5d1b8' };

  // ---------------------------------------------------------------- people
  // a worker in a hard hat. Parts are separate so they can walk and swing: { g, legL, legR, armL, armR, hand (holds the tool), load }
  HW.M.worker = function (shirt, hat, skin) {
    var g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    var b = new Builder();
    b.box(0, 1.05, 0, 0.5, 0.62, 0.3, shirt, 0, 0, 0, 0.05);           // torso
    b.box(0, 1.03, 0.155, 0.12, 0.6, 0.01, '#5b3b2a');                  // braces
    b.box(0, 0.73, 0, 0.5, 0.12, 0.31, '#3b4a63');                     // belt line
    b.add(new THREE.SphereGeometry(0.19, 10, 8), skin || '#e8b98f', 0, 1.6, 0);
    b.add(new THREE.SphereGeometry(0.21, 10, 6, 0, 6.29, 0, 1.6), hat || '#f2b731', 0, 1.66, 0);
    b.cyl(0, 1.66, 0, 0.28, 0.28, 0.03, hat || '#f2b731', 12);
    b.box(0, 1.56, 0.18, 0.05, 0.05, 0.03, '#3a2b20');
    var torso = new THREE.Mesh(b.geo(), MAT.std); torso.castShadow = true; body.add(torso);
    function limb(w, h, color, color2) {
      var p = new THREE.Group(), lb = new Builder();
      lb.box(0, -h / 2, 0, w, h, w, color); if (color2) lb.box(0, -h + 0.06, 0.03, w + 0.02, 0.12, w + 0.08, color2);
      var m = new THREE.Mesh(lb.geo(), MAT.std); m.castShadow = true; p.add(m); return p;
    }
    var legL = limb(0.2, 0.72, '#3b4a63', '#3a2a1e'), legR = limb(0.2, 0.72, '#3b4a63', '#3a2a1e');
    legL.position.set(-0.13, 0.72, 0); legR.position.set(0.13, 0.72, 0); body.add(legL); body.add(legR);
    var armL = limb(0.16, 0.6, shirt, skin || '#e8b98f'), armR = limb(0.16, 0.6, shirt, skin || '#e8b98f');
    armL.position.set(-0.34, 1.32, 0); armR.position.set(0.34, 1.32, 0); body.add(armL); body.add(armR);
    var hand = new THREE.Group(); hand.position.set(0, -0.58, 0.02); armR.add(hand);
    var load = new THREE.Group(); load.position.set(0, 1.72, -0.05); body.add(load);   // logs carried on the shoulder
    return { g: g, body: body, legL: legL, legR: legR, armL: armL, armR: armR, hand: hand, load: load };
  };
  HW.M.axe = function (gold) {
    var b = new Builder();
    b.cyl(0, -0.35, 0, 0.035, 0.04, 0.85, '#8a6440', 6);
    b.box(0, -0.72, 0.12, 0.05, 0.2, 0.26, gold ? '#f2c94c' : '#9aa3ab');
    b.box(0, -0.72, 0.26, 0.04, 0.26, 0.04, gold ? '#ffe27a' : '#d8dde2');
    var m = new THREE.Mesh(b.geo(), gold ? MAT.gold : MAT.std); m.castShadow = true;
    m.rotation.x = Math.PI;   // the head points forward when the arm is raised
    return m;
  };
  // the chainsaw: its chain is a ring of teeth that runs round the bar (chain.rotation is animated)
  HW.M.saw = function (gold) {
    var g = new THREE.Group(), b = new Builder();
    b.box(0, 0, 0, 0.22, 0.22, 0.38, gold ? '#f2c94c' : '#e2672c');
    b.box(0, 0.14, -0.05, 0.05, 0.08, 0.3, '#2b2b2b');
    b.box(0, -0.02, 0.45, 0.04, 0.09, 0.6, '#b8bec4');
    var m = new THREE.Mesh(b.geo(), gold ? MAT.gold : MAT.std); m.castShadow = true; g.add(m);
    var cb = new Builder();
    for (var i = 0; i < 14; i++) { var u = i / 14; var z = u < 0.5 ? 0.18 + u * 2 * 0.56 : 0.74 - (u - 0.5) * 2 * 0.56, y = u < 0.5 ? 0.055 : -0.095; cb.box(0, y, z, 0.05, 0.02, 0.04, '#3d3d3d'); }
    var chain = new THREE.Mesh(cb.geo(), MAT.std); g.add(chain);
    g.userData.chain = chain;
    g.position.set(0, -0.1, 0.12); g.rotation.x = -Math.PI / 2;
    return g;
  };
  // a forestry harvester (the top tools): cab on tracks with a boom and a felling head
  HW.M.harvester = function (gold) {
    var g = new THREE.Group(), b = new Builder(), y = gold ? '#f2c94c' : '#e6b52e';
    b.box(0, 0.45, 0, 1.7, 0.5, 2.6, '#3a3a3a'); b.box(-0.75, 0.42, 0, 0.3, 0.7, 2.8, '#2a2a2a'); b.box(0.75, 0.42, 0, 0.3, 0.7, 2.8, '#2a2a2a');
    b.box(0, 1.0, -0.2, 1.6, 0.6, 2.0, y); b.box(0, 1.65, 0.35, 1.2, 0.8, 1.0, y); b.box(0, 1.7, 0.86, 1.0, 0.55, 0.04, '#9fd0e0');
    b.box(0, 2.1, 0.35, 1.25, 0.08, 1.05, '#2e2e2e');
    var body = new THREE.Mesh(b.geo(), gold ? MAT.gold : MAT.std); body.castShadow = true; g.add(body);
    var boom = new THREE.Group(); boom.position.set(0.4, 1.4, 0.6); g.add(boom);
    var bb = new Builder(); bb.box(0, 0, 1.2, 0.22, 0.22, 2.4, '#3a3a3a'); bb.box(0, 0, 2.5, 0.5, 0.7, 0.4, y); bb.cyl(0, -0.1, 2.75, 0.28, 0.28, 0.06, '#bfc5ca', 14, Math.PI / 2);
    var bm = new THREE.Mesh(bb.geo(), MAT.std); bm.castShadow = true; boom.add(bm);
    boom.rotation.x = 0.15;
    g.userData.boom = boom;
    return g;
  };

  // ---------------------------------------------------------------- vehicles (haulage stages)
  // each has a bed: logs are stacked on it as instances (world.js), up to `slots` logs drawn
  function wheels(b, xs, zs, r, w) { xs.forEach(function (x) { zs.forEach(function (z) { b.cyl(x, r, z, r, r, w, '#2a2a2a', 10, 0, 0, Math.PI / 2); b.cyl(x * 1.02, r, z, r * 0.5, r * 0.5, w + 0.02, '#9a9a9a', 8, 0, 0, Math.PI / 2); }); }); }
  HW.M.vehicle = function (stage, colour) {
    var b = new Builder(), bed = { x: 0, y: 0.6, z: 0, w: 1, l: 1.6, slots: 2 }, c = colour || '#c44f35', pusher = false;
    if (stage === 0) {        // wheelbarrow: pushed by a worker
      b.cyl(0, 0.22, 0.55, 0.22, 0.22, 0.1, '#2a2a2a', 10, 0, 0, Math.PI / 2);
      b.box(0, 0.5, 0, 0.7, 0.3, 0.9, '#5c8a3a'); b.box(-0.25, 0.4, -0.65, 0.05, 0.05, 0.9, '#8a6440', 0, 0.3); b.box(0.25, 0.4, -0.65, 0.05, 0.05, 0.9, '#8a6440', 0, 0.3);
      b.box(-0.25, 0.2, -0.25, 0.05, 0.4, 0.05, '#8a6440'); b.box(0.25, 0.2, -0.25, 0.05, 0.4, 0.05, '#8a6440');
      bed = { x: 0, y: 0.7, z: 0, w: 0.6, l: 0.8, slots: 2 }; pusher = true;
    } else if (stage === 1) { // handcart
      b.box(0, 0.7, 0, 1.2, 0.15, 1.8, '#8a6440'); b.box(-0.6, 0.9, 0, 0.06, 0.4, 1.8, '#7a5636'); b.box(0.6, 0.9, 0, 0.06, 0.4, 1.8, '#7a5636');
      b.box(0, 0.75, -1.3, 0.06, 0.06, 1.0, '#7a5636'); b.box(0, 0.75, -1.8, 0.7, 0.06, 0.06, '#7a5636');
      wheels(b, [-0.68, 0.68], [0.1], 0.45, 0.1);
      bed = { x: 0, y: 0.95, z: 0, w: 1.0, l: 1.6, slots: 4 }; pusher = true;
    } else if (stage === 2) { // pickup
      b.box(0, 0.75, 0.2, 1.8, 0.6, 4.0, c, 0, 0, 0, 0.03); b.box(0, 1.35, 1.1, 1.7, 0.65, 1.4, c); b.box(0, 1.38, 1.81, 1.5, 0.45, 0.04, '#bfe0ec');
      b.box(-0.88, 1.38, 1.1, 0.04, 0.4, 1.1, '#bfe0ec'); b.box(0.88, 1.38, 1.1, 0.04, 0.4, 1.1, '#bfe0ec');
      b.box(0, 0.6, 2.25, 1.75, 0.25, 0.1, '#d0d0d0'); b.box(0, 1.1, -1.8, 1.8, 0.4, 0.06, c);
      wheels(b, [-0.9, 0.9], [-1.1, 1.3], 0.38, 0.3);
      bed = { x: 0, y: 1.15, z: -0.6, w: 1.5, l: 2.2, slots: 6 };
    } else if (stage === 3) { // logging truck with bunks
      b.box(0, 1.0, 2.3, 2.1, 1.0, 1.8, c); b.box(0, 1.9, 2.0, 2.0, 0.9, 1.4, c); b.box(0, 1.95, 2.71, 1.8, 0.6, 0.04, '#bfe0ec');
      b.box(0, 0.75, -0.6, 1.2, 0.3, 4.6, '#333'); b.box(0, 0.7, 3.25, 2.0, 0.3, 0.15, '#d0d0d0');
      for (var k = 0; k < 3; k++) { b.box(-1.05, 1.5, -2.4 + k * 1.7, 0.1, 1.2, 0.12, '#444'); b.box(1.05, 1.5, -2.4 + k * 1.7, 0.1, 1.2, 0.12, '#444'); b.box(0, 0.98, -2.4 + k * 1.7, 2.2, 0.16, 0.2, '#444'); }
      b.cyl(0.85, 2.4, 1.4, 0.08, 0.08, 1.2, '#777', 6);
      wheels(b, [-0.95, 0.95], [2.4, -1.3, -2.5], 0.48, 0.4);
      bed = { x: 0, y: 1.25, z: -0.8, w: 1.9, l: 4.6, slots: 14 };
    } else {                  // big rig with a trailer
      b.box(0, 1.2, 3.6, 2.3, 1.2, 2.0, c); b.box(0, 2.3, 3.3, 2.2, 1.1, 1.6, c); b.box(0, 2.35, 4.11, 2.0, 0.7, 0.04, '#bfe0ec'); b.box(0, 3.0, 3.0, 2.0, 0.3, 1.0, c);
      b.box(0, 0.8, -1.0, 1.2, 0.3, 7.2, '#333');
      for (var k2 = 0; k2 < 4; k2++) { b.box(-1.15, 1.7, -4.2 + k2 * 2.2, 0.12, 1.5, 0.14, '#444'); b.box(1.15, 1.7, -4.2 + k2 * 2.2, 0.12, 1.5, 0.14, '#444'); b.box(0, 1.0, -4.2 + k2 * 2.2, 2.4, 0.18, 0.22, '#444'); }
      b.cyl(1.0, 3.0, 2.6, 0.1, 0.1, 1.6, '#888', 6); b.cyl(-1.0, 3.0, 2.6, 0.1, 0.1, 1.6, '#888', 6);
      wheels(b, [-1.0, 1.0], [3.7, 1.6, -3.2, -4.6], 0.52, 0.45);
      bed = { x: 0, y: 1.35, z: -1.0, w: 2.1, l: 7.0, slots: 24 };
    }
    var m = new THREE.Mesh(b.geo(), MAT.std); m.castShadow = true; m.receiveShadow = true;
    var g = new THREE.Group(); g.add(m);
    return { g: g, bed: bed, pusher: pusher };
  };
  // a customer's truck that drives away from the yard with what was sold
  HW.M.buyerTruck = function (colour) {
    var b = new Builder();
    b.box(0, 1.0, 1.6, 2.0, 1.1, 1.4, colour); b.box(0, 1.75, 1.5, 1.9, 0.7, 1.1, colour); b.box(0, 1.8, 2.06, 1.7, 0.5, 0.04, '#bfe0ec');
    b.box(0, 1.4, -0.9, 2.1, 1.8, 3.4, '#efe6d2'); b.box(0, 2.31, -0.9, 2.12, 0.04, 3.42, colour);
    wheels(b, [-0.95, 0.95], [1.6, -1.6], 0.42, 0.35);
    var m = new THREE.Mesh(b.geo(), MAT.std); m.castShadow = true; return m;
  };

  // ---------------------------------------------------------------- buildings
  function roof(b, x, y, z, w, d, h, color, ry) {
    // a pitched roof along z
    var shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.25, 0); shape.lineTo(0, h); shape.lineTo(w / 2 + 0.25, 0); shape.lineTo(-w / 2 - 0.25, 0);
    var g = new THREE.ExtrudeGeometry(shape, { depth: d + 0.5, bevelEnabled: false }); g.translate(0, 0, -(d + 0.5) / 2);
    b.add(g, color, x, y, z, 0, ry || 0, 0, 0.04);
  }
  function planksWall(b, x, y, z, w, h, d, color) { b.box(x, y, z, w, h, d, color, 0, 0, 0, 0.06); }
  HW.M.roof = roof;
  // a building for a department stage or a one-off build. Returns { g, parts } (parts: things world.js animates)
  HW.M.building = function (id, stage, banner) {
    var b = new Builder(), g = new THREE.Group(), parts = {};
    var roofC = banner ? '#2f6b4a' : '#8d3b2a', trim = banner ? '#e0b53a' : '#efe2c4';
    if (id === 'cabin') {
      planksWall(b, 0, 1.2, 0, 4, 2.4, 3.2, '#8b5e3c');
      for (var i = 0; i < 6; i++) b.box(0, 0.2 + i * 0.4, 1.61, 4.02, 0.06, 0.02, '#6d4529');
      roof(b, 0, 2.4, 0, 4, 3.2, 1.5, roofC, Math.PI / 2);
      b.box(0, 0.9, 1.62, 0.8, 1.6, 0.05, '#5a3a24'); b.box(1.2, 1.4, 1.62, 0.7, 0.6, 0.05, '#f6e7b0');
      b.box(1.4, 3.3, -0.6, 0.4, 1.4, 0.4, '#8a8580');
      parts.smoke = { x: 1.4, y: 4.1, z: -0.6 };
    } else if (id === 'sales') {
      if (stage <= 0) {       // roadside stand: a counter under an awning
        b.box(0, 0.5, 0, 2.6, 1.0, 1.0, '#a8754a', 0, 0, 0, 0.05); b.box(0, 1.03, 0, 2.7, 0.06, 1.1, '#7a5636');
        b.box(-1.2, 1.4, -0.4, 0.1, 2.8, 0.1, '#7a5636'); b.box(1.2, 1.4, -0.4, 0.1, 2.8, 0.1, '#7a5636');
        for (var s = 0; s < 6; s++) b.box(-1.15 + s * 0.46, 2.75, 0.2, 0.46, 0.08, 1.5, s % 2 ? '#f3ead6' : '#c44f35', 0, 0.25);
        b.box(0, 2.0, -0.42, 1.8, 0.5, 0.06, '#efe2c4');
      } else if (stage === 1) {
        planksWall(b, 0, 1.5, 0, 6, 3, 4, '#c79a62'); roof(b, 0, 3, 0, 6, 4, 1.6, roofC, Math.PI / 2);
        b.box(0, 1.1, 2.02, 2.2, 2.2, 0.05, '#5a3a24'); b.box(0, 3.4, 2.1, 3.4, 0.7, 0.08, trim);
      } else if (stage === 2) {
        b.box(0, 1.9, 0, 8, 3.8, 5, '#b9b1a3', 0, 0, 0, 0.04); roof(b, 0, 3.8, 0, 8, 5, 1.3, '#6f7a80', Math.PI / 2);
        b.box(-1.8, 1.4, 2.52, 2.6, 2.8, 0.05, '#7d6a55'); b.box(1.8, 1.4, 2.52, 2.6, 2.8, 0.05, '#7d6a55'); b.box(0, 4.3, 2.6, 4, 0.7, 0.1, trim);
      } else {
        b.box(0, 2.5, 0, 10, 5, 6, '#a7afb6', 0, 0, 0, 0.04); b.box(0, 5.1, 0, 10.2, 0.3, 6.2, '#5e666c');
        for (var d = 0; d < 3; d++) b.box(-3.2 + d * 3.2, 1.7, 3.02, 2.4, 3.4, 0.05, '#596066');
        b.box(0, 5.8, 3.1, 5.5, 0.9, 0.12, trim);
        b.box(6, 3.5, -1.5, 0.45, 7, 0.45, '#c44f35'); b.box(6, 6.8, 0.2, 0.35, 0.35, 3.6, '#c44f35');   // crane
      }
    } else if (id === 'sawmill') {
      // an open shed on posts, a conveyor in and a spinning blade; bigger stages get a second line
      var W = stage >= 2 ? 9 : stage >= 1 ? 7.5 : 6;
      b.box(0, 0.15, 0, W, 0.3, 5, '#9b8466');
      [[-W / 2 + 0.2, -2.3], [W / 2 - 0.2, -2.3], [-W / 2 + 0.2, 0], [W / 2 - 0.2, 0]].forEach(function (p) { b.box(p[0], p[1] < -1 ? 2.3 : 1.7, p[1], 0.3, p[1] < -1 ? 4.6 : 3.4, 0.3, '#6d4a2f'); });
      b.box(0, 4.0, -1.15, W + 0.6, 0.18, 3.4, stage >= 2 ? '#6f7a80' : roofC, 0, -0.32);
      b.box(0, 2.3, -2.45, W - 0.4, 4.4, 0.12, '#8b5e3c', 0, 0, 0, 0.06);
      b.box(0, 0.75, 0.6, W - 0.6, 0.12, 1.0, '#4a4440');   // conveyor
      b.box(0, 0.45, 0.6, W - 0.6, 0.5, 0.9, '#6a5a48');
      for (var rl = 0; rl < W - 1; rl += 0.8) b.box(-W / 2 + 0.6 + rl, 0.82, 0.6, 0.08, 0.04, 1.02, '#8a8f94');
      b.box(0.4, 1.3, -0.25, 1.0, 1.6, 0.6, '#c9772f');      // saw housing
      if (stage >= 1) { b.box(0, 0.75, 1.8, W - 0.6, 0.12, 0.8, '#4a4440'); b.box(0, 0.45, 1.8, W - 0.6, 0.5, 0.7, '#6a5a48'); }
      parts.blade = { x: 0.4, y: 1.05, z: 0.6, r: 0.7 };
      parts.belt = { x0: -W / 2 + 0.4, x1: W / 2 - 0.4, y: 0.88, z: 0.6 };
      parts.dust = { x: 0.6, y: 1.0, z: 0.9 };
    } else if (id === 'factory') {
      var big = stage >= 1;
      planksWall(b, 0, big ? 2.1 : 1.6, 0, big ? 7.5 : 6, big ? 4.2 : 3.2, big ? 5 : 4.4, big ? '#b4553e' : '#a56b45');
      roof(b, 0, big ? 4.2 : 3.2, 0, big ? 7.5 : 6, big ? 5 : 4.4, 1.5, big ? '#4e4e4e' : roofC, Math.PI / 2);
      b.box(big ? 3 : 2, big ? 5.4 : 4.2, -1, 0.6, 3, 0.6, '#8a8580');
      b.box(0, 1.2, (big ? 2.5 : 2.2) + 0.02, 2.4, 2.4, 0.05, '#5a3a24');
      for (var w = 0; w < (big ? 3 : 2); w++) b.box(-2.6 + w * 2.6 + (big ? 0 : 0.0), big ? 3 : 2.2, (big ? 2.5 : 2.2) + 0.03, 1.0, 0.8, 0.04, '#f6e7b0');
      parts.smoke = { x: big ? 3 : 2, y: big ? 7 : 5.8, z: -1 };
    } else if (id === 'shed') {
      planksWall(b, 0, 1, 0, 2.6, 2, 2, '#9b6b43'); roof(b, 0, 2, 0, 2.6, 2, 0.9, roofC, Math.PI / 2);
      b.box(0, 0.8, 1.02, 1, 1.6, 0.04, '#5a3a24');
      b.box(1.35, 1.2, 0.3, 0.04, 1.2, 0.1, '#8a6440'); b.box(1.36, 1.6, 0.3, 0.06, 0.25, 0.3, '#aab2b9');
    } else if (id === 'yard') {
      // a fenced storage yard with racks (doubles every pile)
      for (var f = 0; f < 9; f++) { b.box(-4 + f, 0.5, -3, 0.12, 1, 0.12, '#7a5636'); b.box(-4 + f, 0.5, 3, 0.12, 1, 0.12, '#7a5636'); }
      for (var f2 = 0; f2 < 7; f2++) { b.box(-4, 0.5, -3 + f2, 0.12, 1, 0.12, '#7a5636'); b.box(4, 0.5, -3 + f2, 0.12, 1, 0.12, '#7a5636'); }
      b.box(0, 0.8, -3, 8, 0.08, 0.06, '#8a6440'); b.box(0, 0.8, 3, 8, 0.08, 0.06, '#8a6440'); b.box(-4, 0.8, 0, 0.06, 0.08, 6, '#8a6440'); b.box(4, 0.8, 0, 0.06, 0.08, 6, '#8a6440');
      b.box(0, 0.03, 0, 7.8, 0.06, 5.8, '#a58b62');
      for (var rk = 0; rk < 3; rk++) { b.box(-2.5 + rk * 2.5, 0.9, -1.5, 0.15, 1.8, 0.15, '#5c4128'); b.box(-2.5 + rk * 2.5, 0.9, 1.5, 0.15, 1.8, 0.15, '#5c4128'); }
    } else if (id === 'bunk') {
      planksWall(b, 0, 1.3, 0, 6, 2.6, 3.4, '#8f6a48'); roof(b, 0, 2.6, 0, 6, 3.4, 1.4, roofC, Math.PI / 2);
      for (var wi = 0; wi < 3; wi++) b.box(-2 + wi * 2, 1.5, 1.72, 0.8, 0.7, 0.04, '#f6e7b0');
      b.box(0, 0.25, 2.3, 6, 0.1, 1.2, '#7a5636'); b.box(-2.9, 1.2, 2.85, 0.1, 2.2, 0.1, '#7a5636'); b.box(2.9, 1.2, 2.85, 0.1, 2.2, 0.1, '#7a5636');
      parts.smoke = { x: 2, y: 3.8, z: -1 }; b.box(2, 3.2, -1, 0.4, 1.2, 0.4, '#8a8580');
    } else if (id === 'green') {
      b.box(0, 0.2, 0, 6, 0.4, 3.6, '#a8a29a');
      for (var gx = 0; gx < 4; gx++) for (var gz = 0; gz < 2; gz++) b.cone(-2.2 + gx * 1.45, 0.75, -0.8 + gz * 1.6, 0.4, 0.8, '#5f9a44', 6);
      parts.glass = true;
    } else if (id === 'gravel') {
      // nothing standing: the road itself changes (world.js); a little sign
      b.box(0, 0.9, 0, 0.1, 1.8, 0.1, '#7a5636'); b.box(0, 1.6, 0, 1.2, 0.5, 0.06, '#efe2c4');
    } else if (id === 'road') {
      b.box(0, 0.9, 0, 0.1, 1.8, 0.1, '#7a5636'); b.box(0, 1.6, 0, 1.2, 0.5, 0.06, '#f2b731');
    } else if (id === 'office') {
      b.box(0, 2.1, 0, 7, 4.2, 4.5, '#efe6d2', 0, 0, 0, 0.03); roof(b, 0, 4.2, 0, 7, 4.5, 1.6, roofC, Math.PI / 2);
      for (var o = 0; o < 4; o++) { b.box(-2.6 + o * 1.75, 1.2, 2.27, 0.9, 1.1, 0.04, '#9fc8d6'); b.box(-2.6 + o * 1.75, 3.1, 2.27, 0.9, 1.1, 0.04, '#9fc8d6'); }
      b.box(0, 0.9, 2.28, 1.2, 1.8, 0.05, '#5a3a24'); b.box(0, 4.2, 2.35, 3, 0.6, 0.1, trim);
      b.box(4.2, 2.5, 1.5, 0.08, 5, 0.08, '#ddd'); parts.flag = { x: 4.2, y: 4.6, z: 1.5 };
    } else if (id === 'rail') {
      for (var t = 0; t < 26; t++) b.box(-26 + t * 2, 0.1, 0, 0.4, 0.15, 3, '#6d4a2f');
      b.box(0, 0.25, -0.75, 52, 0.12, 0.12, '#888'); b.box(0, 0.25, 0.75, 52, 0.12, 0.12, '#888');
      b.box(10, 1.2, 0, 8, 2, 2.6, '#3f6b52'); b.box(14.5, 1.8, 0, 2, 3, 2.4, '#3f6b52'); b.cyl(15, 3.4, 0, 0.3, 0.3, 0.8, '#333', 8);
      for (var cn = 0; cn < 2; cn++) b.box(-2 - cn * 9, 1.0, 0, 8, 1.4, 2.6, '#8b5e3c');
      parts.train = true;
    } else if (id === 'flume') {
      for (var fl = 0; fl < 9; fl++) { b.box(0, 0.9, -8 + fl * 2, 0.15, 1.8, 0.15, '#7a5636'); }
      b.box(0, 1.85, 0, 1.0, 0.1, 18, '#8a6440'); b.box(-0.5, 2.1, 0, 0.08, 0.5, 18, '#8a6440'); b.box(0.5, 2.1, 0, 0.08, 0.5, 18, '#8a6440');
      parts.water = true;
    } else if (id === 'forestry') {
      // the nursery: raised beds of seedlings, bigger with the stage
      var rows = stage >= 2 ? 4 : stage >= 1 ? 3 : 2;
      for (var r2 = 0; r2 < rows; r2++) {
        b.box(0, 0.15, -1.6 + r2 * 1.1, 4.2, 0.3, 0.8, '#6d4a2f'); b.box(0, 0.31, -1.6 + r2 * 1.1, 4.0, 0.04, 0.6, '#4a3626');
        for (var sd = 0; sd < 6; sd++) b.cone(-1.7 + sd * 0.68, 0.55, -1.6 + r2 * 1.1, 0.16, 0.45, '#5f9a44', 5);
      }
      b.box(2.6, 0.35, 1.5, 0.5, 0.7, 0.5, '#4f7f9a');   // watering can
    } else if (id === 'harvest') {
      // the crew's tent and tool rack by the forest pile
      roof(b, 0, 0, 0, 3, 2.4, 2, '#c9b48a', 0); b.box(0, 0.02, 0, 3.2, 0.04, 2.8, '#7a6648');
      b.box(2.2, 0.7, 0, 0.08, 1.4, 1.6, '#7a5636');
    }
    if (b.p.length) { var m = new THREE.Mesh(b.geo(), MAT.std); m.castShadow = true; m.receiveShadow = true; g.add(m); }
    if (id === 'green') { var gl = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 6, 12, 1, true, 0, Math.PI), MAT.glass); gl.rotation.z = Math.PI / 2; gl.rotation.y = 0; gl.position.y = 0.4; gl.scale.set(1, 1, 1); g.add(gl); }
    if (parts.blade) {
      var bl = new THREE.Mesh(new THREE.CylinderGeometry(parts.blade.r, parts.blade.r, 0.04, 18), new THREE.MeshLambertMaterial({ color: lin('#c8ced3') }));
      bl.rotation.x = Math.PI / 2; bl.position.set(parts.blade.x, parts.blade.y, parts.blade.z);
      var teeth = new Builder(); for (var tt = 0; tt < 12; tt++) { var ta2 = tt / 12 * 6.283; teeth.box(Math.cos(ta2) * parts.blade.r, 0, Math.sin(ta2) * parts.blade.r, 0.1, 0.05, 0.1, '#8a9096', -ta2); }
      var tm = new THREE.Mesh(teeth.geo(), MAT.std); bl.add(tm);
      g.add(bl); parts.bladeMesh = bl;
    }
    if (parts.flag) { var fg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7, 4, 1), new THREE.MeshLambertMaterial({ color: lin(banner ? '#2f6b4a' : '#c44f35'), side: THREE.DoubleSide })); fg.position.set(parts.flag.x + 0.6, parts.flag.y, parts.flag.z); g.add(fg); parts.flagMesh = fg; }
    if (parts.water) { var wt = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 18), MAT.water); wt.position.y = 1.95; g.add(wt); }
    return { g: g, parts: parts };
  };

  // ---------------------------------------------------------------- scenery
  HW.M.rock = function (seed, color) { var b = new Builder(); b.blob(0, 0, 0, 1, color || '#9a968c', 0.6, seed, 0, 0.12); return b.geo(); };
  HW.M.flowerGeo = function () { var b = new Builder(); b.cyl(0, 0.15, 0, 0.015, 0.02, 0.3, '#4f8a3a', 4); b.add(new THREE.IcosahedronGeometry(0.08, 0), '#ffffff', 0, 0.32, 0); return b.geo(); };
  HW.M.grassGeo = function () { var b = new Builder(); for (var i = 0; i < 4; i++) b.cone(Math.cos(i * 1.6) * 0.08, 0.18, Math.sin(i * 1.6) * 0.08, 0.05, 0.4, '#ffffff', 3); return b.geo(); };
  HW.M.fernGeo = function () { var b = new Builder(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; b.box(Math.cos(a) * 0.35, 0.18, Math.sin(a) * 0.35, 0.18, 0.03, 0.75, '#ffffff', -a + Math.PI / 2, -0.5); } return b.geo(); };
  HW.M.bird = function () {
    var b = new Builder();
    b.box(0, 0, 0, 0.12, 0.1, 0.35, '#3b3530');
    var g = new THREE.Group(), body = new THREE.Mesh(b.geo(), MAT.std); g.add(body);
    var wl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.18), MAT.std.clone()); wl.material.vertexColors = false; wl.material.color = lin('#4a423a');
    var wr = wl.clone(); wl.geometry = wl.geometry.clone(); wl.geometry.translate(-0.23, 0, 0); wr.geometry = wr.geometry.clone(); wr.geometry.translate(0.23, 0, 0);
    g.add(wl); g.add(wr); g.userData.wings = [wl, wr];
    return g;
  };
})();
