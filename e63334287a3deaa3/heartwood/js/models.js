/*
 * Idle Woodshop Tycoon models, all built from simple three.js shapes (no files): the lumberjacks, trees, logs, planks, chairs, the
 * sawmill, workshop, market truck, pads and the little things around the camp. Bright, toy-like colours with toon
 * shading (three flat steps of light), so everything reads clearly from the camera up above.
 * Written the r128 way (see /lib/three/README.md): colours go through lin() and the page draws in sRGB.
 */
(function () {
  'use strict';
  var HW = window.HW = window.HW || {};
  function lin(c) { return new THREE.Color(c).convertSRGBToLinear(); }

  // toon shading: three steps of light
  var grad = (function () {
    var d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();
  var MATS = {};
  function mat(c, opt) {
    var key = c + (opt ? JSON.stringify(opt) : '');
    if (MATS[key]) return MATS[key];
    var o = { color: lin(c), gradientMap: grad };
    if (opt) for (var k in opt) o[k] = opt[k];
    if (o.emissive) o.emissive = lin(o.emissive);
    return (MATS[key] = new THREE.MeshToonMaterial(o));
  }
  function basic(c, opt) { var o = { color: lin(c) }; if (opt) for (var k in opt) o[k] = opt[k]; return new THREE.MeshBasicMaterial(o); }
  function mesh(geo, m, x, y, z, shadow) {
    var me = new THREE.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0);
    if (shadow !== false) { me.castShadow = true; me.receiveShadow = true; }
    return me;
  }
  var G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sph: new THREE.SphereGeometry(1, 16, 12),
    sphLo: new THREE.IcosahedronGeometry(1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
    cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
    cone: new THREE.ConeGeometry(1, 1, 12),
    cone7: new THREE.ConeGeometry(1, 1, 7),
    cone4: new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4)   // a pyramid with its sides along x and z
  };
  // FEWER DRAW CALLS. fold(g) joins the still parts of a model: in each group inside g, the meshes that move together
  // (same shading and shadow settings) become one mesh, their colours written on its corners, so it looks the same and a
  // lumberjack is about 17 draw calls instead of 38. Left alone: anything named in g.userData (world.js animates or
  // swaps those), hidden parts, and parts with a texture of their own. Call it last, once userData is set.
  // key: models built over and over (customers): the same key means the same parts in the same order, and
  // refold(g), when one leaves, hands its geometry to the next one, so nothing piles up on the graphics card.
  var VC = {}, SPARE = {};
  function vcMat(m) {
    var e = m.emissive, k = m.type + (e ? [e.r, e.g, e.b].join() : '');
    if (!VC[k]) { VC[k] = m.isMeshToonMaterial ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }) : new THREE.MeshBasicMaterial({ vertexColors: true }); if (e) VC[k].emissive.copy(e); }
    return VC[k];
  }
  function fold(g, key) {
    var keep = [], used = [], spare = key && SPARE[key] && SPARE[key].pop(), nodes = [];
    for (var u in g.userData) [].concat(g.userData[u]).forEach(function (o) { if (o && o.isObject3D) keep.push(o); });
    g.traverse(function (o) { if (!o.isMesh) nodes.push(o); });
    nodes.forEach(function (node) {
      var sets = {};
      node.children.forEach(function (m) {
        var mt = m.material;
        if (!m.isMesh || !m.visible || m.children.length || keep.indexOf(m) >= 0) return;
        var plain = !mt.map && !mt.transparent && (mt.isMeshToonMaterial || mt.isMeshBasicMaterial);
        var k = (plain ? vcMat(mt).uuid : mt.uuid) + m.castShadow + m.receiveShadow;
        (sets[k] || (sets[k] = { plain: plain, list: [] })).list.push(m);
      });
      Object.keys(sets).forEach(function (k) {
        var set = sets[k], a = set.list; if (a.length < 2) return;
        var geo = spare ? spare[used.length] : join(a, set.plain), one = mesh(geo, set.plain ? vcMat(a[0].material) : a[0].material, 0, 0, 0, false);
        if (set.plain) paint(geo, a);
        one.castShadow = a[0].castShadow; one.receiveShadow = a[0].receiveShadow;
        a.forEach(function (m) { node.remove(m); }); node.add(one); used.push(geo);
      });
    });
    if (key) g.userData.fold = { key: key, geos: used };
    return g;
  }
  function refold(g) { var f = g.userData.fold; if (f) { (SPARE[f.key] || (SPARE[f.key] = [])).push(f.geos); g.userData.fold = null; } }
  function join(a, plain) {
    var n = 0, at = 0, idx = [], uv = null, v = new THREE.Vector3(), nm = new THREE.Matrix3();
    a.forEach(function (m) { n += m.geometry.attributes.position.count; });
    var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); if (!plain && a[0].material.map) uv = new Float32Array(n * 2);
    a.forEach(function (m) {
      var q = m.geometry, P = q.attributes.position, N = q.attributes.normal, i; m.updateMatrix(); nm.getNormalMatrix(m.matrix);
      for (i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrix).toArray(pos, (at + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, (at + i) * 3);
        if (uv) { uv[(at + i) * 2] = q.attributes.uv.getX(i); uv[(at + i) * 2 + 1] = q.attributes.uv.getY(i); }
      }
      if (q.index) for (i = 0; i < q.index.count; i++) idx.push(q.index.getX(i) + at); else for (i = 0; i < P.count; i++) idx.push(at + i);
      at += P.count;
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (plain) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return geo;
  }
  function paint(geo, a) {
    var c = geo.attributes.color, at = 0;
    a.forEach(function (m) { var k = m.material.color; for (var i = m.geometry.attributes.position.count; i > 0; i--, at++) c.setXYZ(at, k.r, k.g, k.b); });
    c.needsUpdate = true;
  }
  function rbox(w, h, d, c, x, y, z) { var m = mesh(G.box, mat(c), x, y, z); m.scale.set(w, h, d); return m; }

  // ---------------------------------------------------------------- people
  // a friendly, toy-like lumberjack: a big round head with clear eyes, rosy cheeks and a smile (or a tidy beard and
  // moustache), a flannel shirt, jeans and round boots. look: { shirt, stripe (the plaid's dark lines; plaid: false for a
  // plain shirt), pants, hat, cuff, skin, beard, hair, bun, apron, hatKind: 'beanie' | 'cap' | 'hard' | 'none', axe,
  // clip, pack, noPack }. The pivots (hips, shoulders, head, the back where a stack sits) are what world.js animates.
  var PLAID = {};
  function plaidMat(base, line) {
    var key = base + line;
    if (PLAID[key]) return PLAID[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = 32; var x = cv.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 32, 32);
    x.globalAlpha = 0.55; x.fillStyle = line; x.fillRect(0, 10, 32, 7); x.fillRect(10, 0, 7, 32);
    x.globalAlpha = 0.35; x.fillStyle = '#ffffff'; x.fillRect(0, 26, 32, 1.5); x.fillRect(26, 0, 1.5, 32);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.magFilter = THREE.NearestFilter;
    if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding;
    return (PLAID[key] = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }));
  }
  var GP = { smile: new THREE.TorusGeometry(1, 0.26, 6, 14, Math.PI).rotateZ(Math.PI) }, CAPS = {};
  // a capsule of radius r and straight length len (cached per size, so its round ends stay round)
  function capsule(m, r, len, x, y, z) {
    var k = r + ':' + len, geo = CAPS[k] || (CAPS[k] = THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(r, len, 4, 10) : new THREE.CylinderGeometry(r, r, len + 2 * r, 10));
    return mesh(geo, m, x, y, z);
  }
  function darker(c, k) { var col = new THREE.Color(c); col.multiplyScalar(k); return '#' + col.getHexString(); }
  function person(look) {
    look = look || {};
    var g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    var shirt = look.shirt || '#e8453c', pants = look.pants || '#3c6fd8', skin = look.skin || '#f6c9a0', beard = look.beard == null ? '#7a4524' : look.beard;
    var shirtM = look.plaid === false ? mat(shirt) : plaidMat(shirt, look.stripe || '#2b1a1a'), pantsM = mat(pants), skinM = mat(skin), bootM = mat('#6b4426');
    // legs (pivot at the hip): a rounded leg and a round boot
    function leg(x) {
      var p = new THREE.Group(); p.position.set(x, 0.62, 0);
      p.add(capsule(pantsM, 0.125, 0.3, 0, -0.27, 0));
      var b = mesh(G.sph, bootM, 0, -0.55, 0.05); b.scale.set(0.15, 0.11, 0.2); p.add(b);
      body.add(p); return p;
    }
    var legL = leg(-0.14), legR = leg(0.14);
    var hips = mesh(G.sph, pantsM, 0, 0.68, 0); hips.scale.set(0.3, 0.16, 0.24); body.add(hips);
    // torso: a smooth rounded shirt, a belt with a buckle
    var torso = mesh(G.sph, shirtM, 0, 1.0, 0); torso.scale.set(0.37, 0.4, 0.29); body.add(torso);
    var belt = mesh(G.cyl, mat('#4a2f1a'), 0, 0.74, 0); belt.scale.set(0.335, 0.07, 0.265); body.add(belt);
    var buckle = mesh(G.box, mat('#ffd23f'), 0, 0.74, 0.262, false); buckle.scale.set(0.09, 0.07, 0.02); body.add(buckle);
    if (look.apron) { var ap = mesh(G.box, mat(look.apron), 0, 0.93, 0.25); ap.scale.set(0.42, 0.48, 0.06); body.add(ap); }
    // head: big and round, so faces read from the camera up above
    var head = new THREE.Group(); head.position.set(0, 1.66, 0); body.add(head);
    var skull = mesh(G.sph, skinM, 0, 0, 0); skull.scale.set(0.36, 0.35, 0.34); head.add(skull);
    [-1, 1].forEach(function (sx) { var ear = mesh(G.sph, skinM, sx * 0.34, -0.02, 0); ear.scale.set(0.06, 0.08, 0.05); head.add(ear); });
    var white = basic('#ffffff'), dark = basic('#2a2230');
    [-0.125, 0.125].forEach(function (x) {
      var e = mesh(G.sph, white, x, 0.025, 0.3, false); e.scale.set(0.075, 0.085, 0.035); head.add(e);
      var pu = mesh(G.sph, dark, x, 0.015, 0.325, false); pu.scale.set(0.048, 0.058, 0.02); head.add(pu);
      var hl = mesh(G.sph, white, x + 0.018, 0.043, 0.342, false); hl.scale.setScalar(0.016); head.add(hl);
      var br = mesh(G.box, mat(look.hair || (beard || '#4a2f1a')), x, 0.115, 0.318, false); br.scale.set(0.09, 0.022, 0.02); br.rotation.z = x < 0 ? 0.12 : -0.12; head.add(br);
    });
    var nose = mesh(G.sph, mat(darker(skin, 0.9)), 0, -0.05, 0.335, false); nose.scale.set(0.06, 0.05, 0.05); head.add(nose);
    var blush = basic('#ff8f9e', { transparent: true, opacity: 0.55 });
    [-0.2, 0.2].forEach(function (x) { var ch = mesh(G.sph, blush, x, -0.08, 0.27, false); ch.scale.set(0.065, 0.04, 0.02); head.add(ch); });
    if (beard) {
      // a tidy beard along the jaw and a moustache: friendly, not a mask
      var bd = mesh(G.sph, mat(beard), 0, -0.22, 0.11); bd.scale.set(0.3, 0.17, 0.23); head.add(bd);
      [-1, 1].forEach(function (sx) { var mu = mesh(G.sph, mat(beard), sx * 0.06, -0.115, 0.315, false); mu.scale.set(0.075, 0.032, 0.035); mu.rotation.z = sx * -0.25; head.add(mu); });
    } else {
      var smile = mesh(GP.smile, dark, 0, -0.13, 0.322, false); smile.scale.set(0.065, 0.065, 0.05); head.add(smile);
    }
    var hatC = look.hat || '#e8453c';
    if (look.hatKind === 'cap') {
      var cap = mesh(G.sph, mat(hatC), 0, 0.16, -0.01); cap.scale.set(0.37, 0.25, 0.36); head.add(cap);
      var bill = mesh(G.cyl, mat(hatC), 0, 0.15, 0.27); bill.scale.set(0.22, 0.03, 0.18); head.add(bill);
    } else if (look.hatKind === 'hard') {
      var hh = mesh(G.sph, mat(hatC), 0, 0.17, 0); hh.scale.set(0.38, 0.27, 0.38); head.add(hh);
      var brim = mesh(G.cyl, mat(hatC), 0, 0.15, 0.02); brim.scale.set(0.44, 0.03, 0.44); head.add(brim);
    } else if (look.hatKind === 'none') {
      var hair = mesh(G.sph, mat(look.hair || '#4a2f1a'), 0, 0.12, -0.05); hair.scale.set(0.375, 0.29, 0.35); head.add(hair);
      if (look.bun) { var bun = mesh(G.sph, mat(look.hair || '#4a2f1a'), 0, 0.33, -0.2); bun.scale.setScalar(0.13); head.add(bun); }
    } else {
      var bn = mesh(G.sph, mat(hatC), 0, 0.2, -0.03); bn.scale.set(0.37, 0.25, 0.36); head.add(bn);
      var cuff = mesh(G.cyl, mat(look.cuff || '#ffffff'), 0, 0.175, -0.01); cuff.scale.set(0.365, 0.08, 0.35); head.add(cuff);
      var pom = mesh(G.sph, mat(look.cuff || '#ffffff'), 0, 0.46, -0.05); pom.scale.setScalar(0.09); head.add(pom);
    }
    // arms (pivot at the shoulder): rounded sleeves and round hands
    function arm(x) {
      var p = new THREE.Group(); p.position.set(x, 1.24, 0);
      p.add(capsule(shirtM, 0.1, 0.28, 0, -0.22, 0));
      var h = mesh(G.sph, skinM, 0, -0.48, 0); h.scale.setScalar(0.105); p.add(h);
      body.add(p); return p;
    }
    var armL = arm(-0.43), armR = arm(0.43);
    // the axe, held in the right hand
    var axe = new THREE.Group(); axe.position.set(0, -0.48, 0.05); axe.rotation.x = -1.4; armR.add(axe);
    var handle = mesh(G.cyl8, mat('#c98b4b'), 0, 0.32, 0); handle.scale.set(0.035, 0.75, 0.035); axe.add(handle);
    var blade = mesh(G.box, mat('#cfd8e3'), 0.1, 0.62, 0); blade.scale.set(0.24, 0.2, 0.05); axe.add(blade);
    var edge = mesh(G.box, mat('#e8453c'), -0.01, 0.62, 0, false); edge.scale.set(0.04, 0.21, 0.055); axe.add(edge);
    axe.visible = look.axe !== false;
    // a phone, for helpers caught scrolling instead of working (shown by the world when they slack)
    var phone = mesh(G.box, mat('#2b2d42'), 0, -0.6, 0.1, false); phone.scale.set(0.16, 0.24, 0.04); phone.rotation.x = 0.4; armL.add(phone);
    var screen = mesh(G.box, basic('#7fe3ff'), 0, -0.6, 0.125, false); screen.scale.set(0.12, 0.19, 0.01); screen.rotation.x = 0.4; armL.add(screen);
    phone.visible = screen.visible = false;
    // a clipboard for the foreman
    if (look.clip) { var clip = mesh(G.box, mat('#c98b4b'), 0, -0.53, 0.14); clip.scale.set(0.34, 0.42, 0.04); clip.rotation.x = 0.9; armL.add(clip); var pap = mesh(G.box, mat('#ffffff'), 0, -0.53, 0.165, false); pap.scale.set(0.28, 0.34, 0.01); pap.rotation.x = 0.9; armL.add(pap); }
    // the stack sits here: a small rounded backpack with straps over the shoulders
    var back = new THREE.Group(); back.position.set(0, 0.9, -0.38); body.add(back);
    var pack = mesh(G.sph, mat(look.pack || '#8a5a32'), 0, 0.08, 0.1); pack.scale.set(0.27, 0.27, 0.13); back.add(pack);
    var straps = [];
    [-0.17, 0.17].forEach(function (x) { var st = mesh(G.box, mat('#5b3a22'), x, 1.12, 0.03, false); st.scale.set(0.06, 0.5, 0.6); body.add(st); straps.push(st); });
    if (look.noPack) { pack.visible = false; straps.forEach(function (s2) { s2.visible = false; }); back.position.set(0, 0.55, 0.42); }   // customers carry what they buy in their arms
    g.userData = { body: body, legL: legL, legR: legR, armL: armL, armR: armR, head: head, axe: axe, blade: blade, back: back, phone: [phone, screen], phase: Math.random() * 6 };
    return fold(g, 'person' + [look.hatKind, look.plaid === false, !!look.apron, !!beard, !!look.bun, !!look.clip, !!look.noPack]);
  }
  // a pose on top of animPerson: 'nap' (sat down, head on one side), 'sit' (on a bench), 'phone' (scrolling),
  // 'lean' (on the axe), 'run' (working a machine: arms busy), '' (none). k: 0..1, a time for breathing and bobbing
  function posePerson(p, pose, k) {
    var u = p.userData, sit = pose === 'nap' || pose === 'sit';
    u.head.rotation.set(0, 0, 0);
    u.phone[0].visible = u.phone[1].visible = pose === 'phone';
    if (sit) {
      u.body.position.y = -0.36; u.legL.rotation.x = u.legR.rotation.x = -1.45; u.body.rotation.z = 0;
      u.armL.rotation.x = u.armR.rotation.x = -0.35;
      if (pose === 'nap') { u.head.rotation.z = 0.42; u.head.rotation.x = 0.25; u.body.scale.y = 1 + 0.03 * Math.sin(k * 2.2); }
    } else u.body.scale.y = 1;
    if (pose === 'phone') { u.armL.rotation.x = -1.25; u.armR.rotation.x = -0.9; u.head.rotation.x = 0.45; u.head.rotation.y = Math.sin(k * 0.7) * 0.08; }
    if (pose === 'lean') { u.body.rotation.z = 0.16; u.armR.rotation.x = -0.25; u.head.rotation.z = 0.2; u.head.rotation.x = 0.15; u.body.scale.y = 1 + 0.02 * Math.sin(k * 2); }
    if (pose === 'run') { u.armR.rotation.x = -1.0 + Math.sin(k * 9) * 0.35; u.armL.rotation.x = -1.0 - Math.sin(k * 9) * 0.35; }
  }
  // the counter customers queue at: a wooden stall with a striped roof and a sign. Faces -x (the line) at rotation 0
  function counter() {
    var g = new THREE.Group();
    g.add(rbox(0.9, 0.95, 2.6, '#c98b4b', 0, 0.48, 0));
    g.add(rbox(1.05, 0.1, 2.75, '#fff3d6', 0, 1.0, 0));
    g.add(rbox(0.06, 0.7, 2.5, '#ff9f1c', -0.47, 0.5, 0));
    [[0.4, -1.25], [0.4, 1.25]].forEach(function (q) { g.add(rbox(0.09, 1.5, 0.09, '#ffffff', q[0], 1.75, q[1])); });
    var roof = mesh(G.box, new THREE.MeshToonMaterial({ map: stripes('#ffffff', '#ff5d8f', 7), gradientMap: grad }), 0.1, 2.55, 0); roof.scale.set(1.5, 0.12, 2.9); roof.rotation.z = 0.28; g.add(roof);
    var sign = rbox(0.08, 0.55, 1.5, '#ffd23f', 0.42, 2.95, 0); g.add(sign);
    var signT = rbox(0.1, 0.3, 1.1, '#ff5d8f', 0.42, 2.95, 0); g.add(signT);
    return fold(g);
  }
  // a little yellow forklift; a seated driver goes in userData.seat, its load on the forks (userData.back)
  function forklift() {
    var g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    body.add(rbox(1.1, 0.55, 1.5, '#ffc21f', 0, 0.55, -0.15));
    body.add(rbox(1.12, 0.3, 0.5, '#2b2d42', 0, 0.55, -0.85));          // the counterweight
    var cage = mat('#2b2d42');
    [[-0.48, -0.55], [0.48, -0.55], [-0.48, 0.3], [0.48, 0.3]].forEach(function (q) { var m = mesh(G.box, cage, q[0], 1.45, q[1]); m.scale.set(0.07, 1.2, 0.07); body.add(m); });
    body.add(rbox(1.1, 0.08, 1.0, '#ff9f1c', 0, 2.05, -0.12));
    [[-0.56, 0.35], [0.56, 0.35], [-0.56, -0.6], [0.56, -0.6]].forEach(function (q) { var w = mesh(G.cyl, mat('#2b2d42'), q[0], 0.3, q[1]); w.scale.set(0.3, 0.2, 0.3); w.rotation.z = Math.PI / 2; body.add(w); });
    // the mast and forks at the front
    [-0.35, 0.35].forEach(function (x) { var m = mesh(G.box, mat('#5d6b82'), x, 1.1, 0.72); m.scale.set(0.1, 2.0, 0.1); body.add(m); });
    var back = new THREE.Group(); back.position.set(0, 0.05, 1.15); body.add(back);
    [-0.25, 0.25].forEach(function (x) { var f = mesh(G.box, mat('#5d6b82'), x, 0.05, 0); f.scale.set(0.1, 0.06, 0.9); back.add(f); });
    back.rotation.y = Math.PI;   // the stack's "back" faces forward on the forks
    var seat = new THREE.Group(); seat.position.set(0, 0.55, -0.2); body.add(seat);
    var light = mesh(G.sph, basic('#ff9f1c'), 0, 2.15, -0.3, false); light.scale.setScalar(0.09); body.add(light);
    g.userData = { body: body, back: back, seat: seat, light: light, phase: 0 };
    return fold(g);
  }
  // the coffee stand and its benches (helpers take their breaks here)
  function coffeeStand() {
    var g = new THREE.Group();
    g.add(rbox(1.6, 1.0, 1.0, '#8b5530', 0, 0.5, 0));
    g.add(rbox(1.7, 0.1, 1.1, '#ffffff', 0, 1.05, 0));
    var aw = mesh(G.box, new THREE.MeshToonMaterial({ map: stripes('#ffffff', '#2ec46b', 6), gradientMap: grad }), 0, 2.1, 0.1); aw.scale.set(1.9, 0.12, 1.3); aw.rotation.x = 0.25; g.add(aw);
    [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.45], [0.75, 0.45]].forEach(function (q) { g.add(rbox(0.08, 1.0, 0.08, '#ffffff', q[0], 1.55, q[1])); });
    // a big mug sign
    var mug = mesh(G.cyl, mat('#ff5d8f'), 0, 2.6, 0); mug.scale.set(0.32, 0.45, 0.32); g.add(mug);
    var top = mesh(G.cyl, mat('#6b3e1f'), 0, 2.83, 0, false); top.scale.set(0.28, 0.02, 0.28); g.add(top);
    var cup = mesh(G.cyl, mat('#ffffff'), 0.4, 1.2, 0.2); cup.scale.set(0.1, 0.18, 0.1); g.add(cup);
    g.userData = { mug: mug };
    return fold(g);
  }
  function bench() {
    var g = new THREE.Group();
    g.add(rbox(2.3, 0.1, 0.5, '#c98b4b', 0, 0.5, 0));
    g.add(rbox(2.3, 0.4, 0.08, '#c98b4b', 0, 0.8, -0.24));
    [-1.0, 1.0].forEach(function (x) { g.add(rbox(0.1, 0.5, 0.45, '#8b5530', x, 0.25, 0)); });
    return fold(g);
  }
  // walk / chop animation. moving: 0..1 of full speed; chop: 0..1 through a swing (-1 none); carry: arms forward
  function animPerson(p, dt, moving, chop, carry) {
    var u = p.userData; u.phase += dt * (6 + 8 * moving);
    var s = Math.sin(u.phase), a = 0.7 * moving;
    u.legL.rotation.x = s * a; u.legR.rotation.x = -s * a;
    u.body.position.y = Math.abs(Math.cos(u.phase)) * 0.12 * moving;
    u.body.rotation.z = Math.sin(u.phase) * 0.05 * moving;
    if (chop >= 0) {
      // a sideways swing, like chopping a trunk at waist height: both hands on the handle, arms out in front and angled
      // down, the axe flat and level. The hit lands at chop = 1, so: 0-0.18 follow-through past the trunk and back,
      // 0.18-0.8 the wind-up (shoulders turn and the axe swings round behind the axe-hand side), 0.8-1 the strike (fast,
      // easing in to the contact, the blade leading). Feet stay planted in a wide stance.
      var HIT = 0.42, BACK = 1.75, PAST = -0.25, tw, lift;
      if (chop < 0.18) { var f = chop / 0.18, e = Math.sin(f * Math.PI); tw = HIT + (PAST - HIT) * e; lift = 0; }
      else if (chop < 0.8) { var w = (chop - 0.18) / 0.62, ew = w * w * (3 - 2 * w); tw = HIT + (BACK - HIT) * ew; lift = 0.3 * ew; }
      else { var st = (chop - 0.8) / 0.2, es = st * st; tw = BACK + (HIT - BACK) * es; lift = 0.3 * (1 - es); }
      u.armR.rotation.set(-1.08 - lift, 0, -0.42); u.armL.rotation.set(-1.08 - lift, 0, 0.62);
      u.axe.rotation.set(0, 0, Math.PI);   // handle out along the arms, blade flat and leading the swing
      u.body.rotation.x = 0.16; u.body.rotation.y = tw; u.body.rotation.z = 0;
      u.head.rotation.y = -tw * 0.55; u.head.rotation.z = 0;   // eyes stay on the trunk while the shoulders turn
      u.legL.rotation.x = 0.32; u.legR.rotation.x = -0.32;
      u.body.position.y = -0.09; u.body.scale.y = 1;
      return;
    }
    u.axe.rotation.set(-1.4, 0, 0); u.armL.rotation.y = u.armR.rotation.y = 0;
    u.body.rotation.x = 0; u.body.rotation.y = 0;
    // standing still: breathing, a little arm sway and a slow look around, so nobody stands frozen
    var idle = Math.max(0, 1 - moving * 4), br = Math.sin(u.phase * 0.45);
    u.armL.rotation.z = 0.06 * idle * (1 + br * 0.5); u.armR.rotation.z = -0.06 * idle * (1 + br * 0.5);
    u.head.rotation.y = Math.sin(u.phase * 0.17) * 0.18 * idle; u.head.rotation.z = br * 0.03 * idle;
    u.body.scale.y = 1 + br * 0.018 * idle;
    if (carry) {
      u.armR.rotation.x = -0.5 + s * a * 0.2; u.armL.rotation.x = -0.5 - s * a * 0.2;
    } else {
      u.armR.rotation.x = -s * a * 0.8; u.armL.rotation.x = s * a * 0.8;
    }
  }

  // ---------------------------------------------------------------- trees
  var TREE_LOOK = {
    pine: { trunk: '#9a5b2e', crowns: ['#3fcf5a', '#5be36f', '#2fb64c'], h: 1 },
    oak: { trunk: '#8b5530', crowns: ['#86d93a', '#a6ec4c', '#6cc22c'], h: 1.15 },
    maple: { trunk: '#7d4a2b', crowns: ['#ff7a45', '#ff5d8f', '#ffb13b', '#ff8fb4'], h: 1.25 },
    redwood: { trunk: '#b8562e', crowns: ['#27b673', '#3ad08a', '#1f9e62'], h: 2.2 },
    cherry: { trunk: '#5e2b2b', crowns: ['#ff8fb4', '#ffb3c9', '#ff6fa0'], h: 1.15 },
    golden: { trunk: '#5a4210', crowns: ['#ffd23f', '#ffe066', '#ffbf1f'], h: 1.35 },
    // the far woods: a snow-tipped fir, a dark tree with a crown like embers, a slim tree with a glowing star in it
    frost: { trunk: '#7a8fb0', crowns: ['#3fb0d8', '#57c2e6', '#2f9cc6'], h: 1.45, glow: '#0a2a3d' },
    ember: { trunk: '#3a2622', crowns: ['#ff7a3d', '#ff5a36', '#ffb13b'], h: 1.4, glow: '#7a2200' },
    star: { trunk: '#3b2a6b', crowns: ['#b79bff', '#9b7bff', '#d2c1ff'], h: 1.7, glow: '#3b1f8a' }
  };
  function tree(sp, seed) {
    var L = TREE_LOOK[sp], g = new THREE.Group(), r = seed || 0;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var fell = new THREE.Group(); g.add(fell);   // rotates when it falls (pivot at the base)
    var crown = new THREE.Group(); fell.add(crown);
    var col = L.crowns[Math.floor(rnd() * L.crowns.length)];
    var trunkH, tr;
    if (sp === 'pine') {
      trunkH = 1.1; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.22, trunkH, 0.22); fell.add(tr);
      [[1.25, 1.5, 1.3], [1.0, 1.3, 2.1], [0.7, 1.1, 2.8]].forEach(function (c) { var m = mesh(G.cone7, mat(col), 0, c[2], 0); m.scale.set(c[0], c[1], c[0]); crown.add(m); });
    } else if (sp === 'frost') {
      trunkH = 1.5; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.26, trunkH, 0.26); fell.add(tr);
      [[1.45, 1.5, 1.7], [1.15, 1.4, 2.6], [0.85, 1.3, 3.4], [0.5, 1.0, 4.1]].forEach(function (c, i) {
        var m = mesh(G.cone7, mat(col, { emissive: L.glow }), 0, c[2], 0); m.scale.set(c[0], c[1], c[0]); crown.add(m);
        var sn = mesh(G.cone7, mat('#ffffff'), 0, c[2] + c[1] * 0.3, 0, false); sn.scale.set(c[0] * 0.52, c[1] * 0.45, c[0] * 0.52); crown.add(sn);   // a cap of snow on each tier
        void i;
      });
    } else if (sp === 'ember') {
      trunkH = 1.9; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.3, trunkH, 0.3); fell.add(tr);
      var eb = mesh(G.cone7, mat(L.trunk), 0, 0.35, 0); eb.scale.set(0.55, 0.7, 0.55); fell.add(eb);
      [[0, 2.7, 0, 1.2, 1.5], [0.6, 2.4, 0.3, 0.8, 1.1], [-0.6, 2.5, -0.25, 0.85, 1.15], [0, 3.6, 0, 0.75, 1.3]].forEach(function (b, i) {
        var m = mesh(G.sphLo, mat(L.crowns[(i + Math.floor(rnd() * 3)) % 3], { emissive: L.glow }), b[0], b[1], b[2]); m.scale.set(b[3], b[3] * b[4], b[3]); crown.add(m);
      });
    } else if (sp === 'star') {
      trunkH = 2.6; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.22, trunkH, 0.22); fell.add(tr);
      [[0, 3.0, 0, 1.1], [0.55, 2.6, 0.2, 0.7], [-0.55, 2.7, -0.2, 0.72]].forEach(function (b) { var m = mesh(G.sphLo, mat(col, { emissive: L.glow }), b[0], b[1], b[2]); m.scale.set(b[3], b[3] * 0.85, b[3]); crown.add(m); });
      var gemS = mesh(new THREE.OctahedronGeometry(1, 0), mat('#fff3a0', { emissive: '#8a6a00' }), 0, 4.35, 0, false); gemS.scale.set(0.34, 0.5, 0.34); crown.add(gemS);
    } else if (sp === 'redwood') {
      trunkH = 3.4; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.55, trunkH, 0.55); fell.add(tr);
      var tb = mesh(G.cone7, mat(L.trunk), 0, 0.4, 0); tb.scale.set(0.85, 0.8, 0.85); fell.add(tb);
      [[2.0, 3.9], [1.7, 5.0], [1.3, 6.0], [0.8, 6.8]].forEach(function (c) { var m = mesh(G.sphLo, mat(col), 0, c[1], 0); m.scale.set(c[0], c[0] * 0.75, c[0]); crown.add(m); });
    } else {
      trunkH = 1.3 * L.h; tr = mesh(G.cyl8, mat(L.trunk), 0, trunkH / 2, 0); tr.scale.set(0.26, trunkH, 0.26); fell.add(tr);
      var blobs = sp === 'maple' ? [[0, 2.5, 0, 1.25], [0.75, 2.2, 0.2, 0.85], [-0.7, 2.25, -0.2, 0.9], [0.1, 3.2, -0.1, 0.8]] : [[0, 2.2, 0, 1.15], [0.7, 1.95, 0.25, 0.8], [-0.65, 2.0, -0.2, 0.85], [0, 2.9, 0, 0.75]];
      blobs.forEach(function (b, i) { var m = mesh(G.sphLo, mat(i === 3 && sp === 'maple' ? L.crowns[(Math.floor(rnd() * 4))] : col), b[0], b[1] * L.h * 0.9, b[2]); m.scale.setScalar(b[3]); crown.add(m); });
    }
    var stR = sp === 'redwood' ? 0.6 : sp === 'ember' ? 0.36 : 0.28;
    var stump = mesh(G.cyl8, mat(L.trunk), 0, 0.15, 0); stump.scale.set(stR, 0.3, stR); g.add(stump);
    var top = mesh(G.cyl8, mat('#f3c98b'), 0, 0.31, 0, false); top.scale.set(stump.scale.x * 0.85, 0.02, stump.scale.z * 0.85); g.add(top);
    // the notch the axe cuts: a pale wedge on the side facing whoever chops, growing with each hit (world.js turns it)
    var rad = sp === 'redwood' ? 0.55 : sp === 'ember' ? 0.3 : sp === 'pine' || sp === 'star' ? 0.22 : 0.26, ny = sp === 'redwood' ? 0.95 : 0.55;
    var notch = new THREE.Group(); notch.position.y = ny; fell.add(notch);
    var nm = mesh(G.box, mat('#f3c98b'), 0, 0, rad * 0.88, false); nm.scale.set(rad * 1.3, 0.2, 0.12); nm.visible = false; notch.add(nm);
    var nd = mesh(G.box, mat('#6b3e1f'), 0, 0, rad * 0.8, false); nd.scale.set(rad * 0.9, 0.08, 0.1); nd.visible = false; notch.add(nd);
    g.rotation.y = rnd() * 6.28;
    g.userData = { fell: fell, crown: crown, stump: stump, stumpTop: top, size: sp === 'redwood' ? 2.2 : sp === 'pine' ? 1 : sp === 'frost' || sp === 'ember' ? 1.45 : sp === 'star' ? 1.6 : 1.2, color: col, notch: notch, notchM: [nm, nd], rad: rad, ny: ny, trunkH: trunkH };
    return fold(g);
  }

  // ---------------------------------------------------------------- items
  var ITEM = {
    log: { h: 0.32 },
    plank: { h: 0.12 },
    furn: { h: 0.5 },
    coin: { h: 0.06 }
  };
  var ITEM_GLOW = { golden: '#6b4a00', frost: '#0e3a52', ember: '#7a2200', star: '#3b1f8a' };
  // an item in the wood it's made of (sp: a key of HW.DATA.SPECIES; its bark and plank colours). Golden glints.
  var ITEMS = {};
  function item(kind, sp) { var k = kind + (sp || ''); return (ITEMS[k] || (ITEMS[k] = fold(newItem(kind, sp)))).clone(); }   // copies share one shape
  function newItem(kind, sp) {
    var g = new THREE.Group(), W = (HW.DATA && HW.DATA.SPECIES[sp || 'pine']) || { bark: '#a8652f', plank: '#f2c77e' };
    if (kind === 'coin') { var cn = coin(); cn.position.y = 0.03; g.add(cn); return g; }
    var glow = ITEM_GLOW[sp] ? { emissive: ITEM_GLOW[sp] } : null;
    var pc = new THREE.Color(W.plank).multiplyScalar(0.86).getStyle();
    if (kind === 'log') {
      var b = mesh(G.cyl8, mat(W.bark, glow), 0, 0.16, 0); b.scale.set(0.16, 0.86, 0.16); b.rotation.z = Math.PI / 2; g.add(b);
      [-0.43, 0.43].forEach(function (x) { var e = mesh(G.cyl8, mat(W.plank, glow), x, 0.16, 0, false); e.scale.set(0.135, 0.02, 0.135); e.rotation.z = Math.PI / 2; g.add(e); });
    } else if (kind === 'plank') {
      var p = mesh(G.box, mat(W.plank, glow), 0, 0.06, 0); p.scale.set(0.95, 0.1, 0.32); g.add(p);
      var s = mesh(G.box, mat(pc), 0, 0.112, 0, false); s.scale.set(0.9, 0.005, 0.04); g.add(s);
    } else {
      // a little chair: a red frame and a seat in its wood
      var c = mat('#ff5a5f'), w = mat(W.plank, glow);
      var seat = mesh(G.box, w, 0, 0.24, 0); seat.scale.set(0.42, 0.07, 0.4); g.add(seat);
      var bk = mesh(G.box, c, 0, 0.42, -0.18); bk.scale.set(0.42, 0.34, 0.06); g.add(bk);
      [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].forEach(function (q) { var l = mesh(G.box, c, q[0], 0.1, q[1]); l.scale.set(0.06, 0.22, 0.06); g.add(l); });
    }
    return g;
  }

  // ---------------------------------------------------------------- buildings
  function stripes(c1, c2, n) {
    var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; var x = cv.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, 64, 64); x.fillStyle = c2; for (var i = 0; i < n; i++) x.fillRect(0, i * 64 / n, 64, 32 / n);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; return t;
  }
  // a conveyor running from `a` to `b` (x/z, local), its belt texture scrolls
  function conveyor(len) {
    var g = new THREE.Group();
    var frame = rbox(len, 0.4, 1.1, '#5d6b82', 0, 0.35, 0); g.add(frame);
    var tex = stripes('#3b4252', '#4f586b', 4); tex.repeat.set(len, 1);
    var belt = mesh(G.box, new THREE.MeshToonMaterial({ map: tex, gradientMap: grad }), 0, 0.56, 0); belt.scale.set(len, 0.03, 0.9); g.add(belt);
    for (var i = 0; i < 4; i++) { var leg = rbox(0.12, 0.35, 0.12, '#3b4252', -len / 2 + 0.3 + i * (len - 0.6) / 3, 0.17, 0.4); g.add(leg); var leg2 = leg.clone(); leg2.position.z = -0.4; g.add(leg2); }
    g.userData.tex = tex;
    return g;
  }
  function sawmill(sd) {
    var g = new THREE.Group(), b = sd.body, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
    var shed = new THREE.Group(); shed.position.set(cx, 0, cz); g.add(shed);
    shed.add(rbox(w, 2.2, d, '#e8453c', 0, 1.1, 0));
    shed.add(rbox(w + 0.3, 0.25, d + 0.3, '#ffffff', 0, 2.25, 0));
    var roof = mesh(G.cone4, mat('#ffd23f'), 0, 2.95, 0); roof.scale.set((w / 2 + 0.3) * 1.414, 1.3, (d / 2 + 0.3) * 1.414); shed.add(roof);
    shed.add(rbox(1.4, 1.5, 0.1, '#7a2a22', 0, 0.75, d / 2 + 0.01));
    shed.add(rbox(0.12, 1.5, 0.12, '#ffffff', -0.7, 0.75, d / 2 + 0.05)); shed.add(rbox(0.12, 1.5, 0.12, '#ffffff', 0.7, 0.75, d / 2 + 0.05));
    // the conveyor between the in and out zones, in front of the shed
    var len = sd.out[0] - sd.in[0] - 1.2, conv = conveyor(len); conv.position.set((sd.in[0] + sd.out[0]) / 2, 0, sd.in[1] - 1.25); g.add(conv);
    // the big round saw in the middle
    var saw = new THREE.Group(); saw.position.set((sd.in[0] + sd.out[0]) / 2, 0.95, sd.in[1] - 1.25); g.add(saw);
    var disc = mesh(G.cyl, mat('#e9eef5', { emissive: '#222831' }), 0, 0, 0); disc.scale.set(0.7, 0.04, 0.7); disc.rotation.x = Math.PI / 2; saw.add(disc);
    for (var i = 0; i < 10; i++) { var t = mesh(G.cone7, mat('#c7cfdb'), 0, 0, 0); t.scale.set(0.08, 0.16, 0.03); var a = i / 10 * Math.PI * 2; t.position.set(Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0); t.rotation.z = a - Math.PI / 2; saw.add(t); }
    var hub = mesh(G.cyl, mat('#ff9f1c'), 0, 0, 0); hub.scale.set(0.18, 0.12, 0.18); hub.rotation.x = Math.PI / 2; saw.add(hub);
    var guard = rbox(0.5, 0.25, 1.1, '#ffd23f', (sd.in[0] + sd.out[0]) / 2, 1.75, sd.in[1] - 1.25); g.add(guard);
    g.userData = { saw: saw, belt: conv.userData.tex, inPt: [sd.in[0] + 0.3, sd.in[1] - 1.25], outPt: [sd.out[0] - 0.1, sd.out[1] - 1.1] };
    return fold(g);
  }
  function workshop(sd) {
    var g = new THREE.Group(), b = sd.body, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
    var hut = new THREE.Group(); hut.position.set(cx, 0, cz); g.add(hut);
    hut.add(rbox(w, 2.3, d, '#3f8cff', 0, 1.15, 0));
    var roof = mesh(G.cone4, mat('#ff7a45'), 0, 3.05, 0); roof.scale.set((w / 2 + 0.3) * 1.414, 1.4, (d / 2 + 0.3) * 1.414); hut.add(roof);
    hut.add(rbox(w + 0.3, 0.25, d + 0.3, '#ffffff', 0, 2.35, 0));
    hut.add(rbox(1.2, 1.4, 0.1, '#1f4fa8', 0, 0.7, d / 2 + 0.01));
    // a sign: a hammer
    var sign = new THREE.Group(); sign.position.set(0, 2.9, d / 2 + 0.3); hut.add(sign);
    sign.add(rbox(1.2, 0.8, 0.1, '#ffffff', 0, 0, 0));
    var hh = rbox(0.12, 0.55, 0.06, '#8b5530', 0, -0.05, 0.07); hh.rotation.z = 0.6; sign.add(hh);
    var hd = rbox(0.4, 0.16, 0.08, '#5d6b82', 0.13, 0.17, 0.08); hd.rotation.z = 0.6; sign.add(hd);
    var len = sd.out[0] - sd.in[0] - 1.2, conv = conveyor(len); conv.position.set((sd.in[0] + sd.out[0]) / 2, 0, sd.in[1] - 1.25); g.add(conv);
    // a hammer that bangs over the belt
    var arm = new THREE.Group(); arm.position.set((sd.in[0] + sd.out[0]) / 2, 2.0, sd.in[1] - 1.25); g.add(arm);
    arm.add(rbox(0.25, 1.3, 0.25, '#ffd23f', 0, 0.2, 0));
    var hammer = new THREE.Group(); arm.add(hammer);
    hammer.add(rbox(0.12, 0.9, 0.12, '#8b5530', 0, -0.6, 0));
    hammer.add(rbox(0.6, 0.3, 0.3, '#5d6b82', 0, -1.0, 0));
    g.userData = { hammer: hammer, belt: conv.userData.tex, inPt: [sd.in[0] + 0.3, sd.in[1] - 1.25], outPt: [sd.out[0] - 0.1, sd.out[1] - 1.1] };
    return fold(g);
  }
  function market(md) {
    var g = new THREE.Group(), b = md.body, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, w = b[1] - b[0], d = b[3] - b[2];
    var truck = new THREE.Group(); truck.position.set(cx, 0, cz); g.add(truck);
    // a food-truck style market: a yellow box truck facing the camera, its side open towards the camp
    truck.add(rbox(w * 0.85, 2.3, d * 0.72, '#ffd23f', 0.1, 1.6, -d * 0.12));
    truck.add(rbox(w * 0.85, 0.22, d * 0.74, '#ff9f1c', 0.1, 0.48, -d * 0.12));
    var cab = rbox(w * 0.8, 1.7, d * 0.24, '#ff5a5f', 0.1, 1.25, d * 0.36); truck.add(cab);
    truck.add(rbox(w * 0.7, 0.7, 0.05, '#bfe9ff', 0.1, 1.6, d * 0.48 + 0.01));
    [[-w * 0.35, d * 0.32], [w * 0.5, d * 0.32], [-w * 0.35, -d * 0.35], [w * 0.5, -d * 0.35]].forEach(function (q) { var wh = mesh(G.cyl, mat('#2b2d42'), q[0], 0.42, q[1]); wh.scale.set(0.42, 0.3, 0.42); wh.rotation.z = Math.PI / 2; truck.add(wh); });
    // striped awning over the counter (on the camp side, -x)
    var aw = mesh(G.box, new THREE.MeshToonMaterial({ map: stripes('#ffffff', '#ff5a5f', 6), gradientMap: grad }), -w / 2 - 0.35, 2.85, -d * 0.12); aw.scale.set(1.0, 0.12, d * 0.72); aw.rotation.z = -0.35; truck.add(aw);
    var counter = rbox(0.6, 0.9, d * 0.7, '#ffffff', -w / 2 - 0.1, 0.45, -d * 0.12); truck.add(counter);
    // the cash register where money piles up
    var reg = new THREE.Group(); reg.position.set(md.cash[0] + 1.1, 0, md.cash[1]); g.add(reg);
    reg.add(rbox(0.9, 0.9, 1.1, '#2ec4b6', 0, 0.45, 0));
    reg.add(rbox(0.95, 0.08, 1.15, '#ffffff', 0, 0.92, 0));
    g.userData = { truck: truck, bed: [cx + 0.1, 2.6, cz - d * 0.12], reg: reg, regTop: [md.cash[0] + 1.1, 0.98, md.cash[1]] };
    return fold(g);
  }

  // ---------------------------------------------------------------- ground marks: zones and pads
  function iconTex(kind, bg, fg) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d');
    x.clearRect(0, 0, 128, 128);
    x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fillStyle = bg; x.fill();
    x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke();
    x.fillStyle = fg; x.strokeStyle = fg; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round';
    if (kind === 'down') { x.beginPath(); x.moveTo(64, 30); x.lineTo(64, 86); x.moveTo(40, 64); x.lineTo(64, 90); x.lineTo(88, 64); x.stroke(); }
    else if (kind === 'up') { x.beginPath(); x.moveTo(64, 96); x.lineTo(64, 40); x.moveTo(40, 62); x.lineTo(64, 36); x.lineTo(88, 62); x.stroke(); }
    else if (kind === '$') { x.font = 'bold 76px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 64, 68); }
    else if (kind === 'star') { x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 40; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.closePath(); x.fill(); }
    var t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function zone(kind, bg) {
    var g = new THREE.Group();
    var ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.45, 40), basic('#ffffff', { transparent: true, opacity: 0.9 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
    var fill = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), basic(bg, { transparent: true, opacity: 0.35 })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.025; g.add(fill);
    var ic = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: iconTex(kind, bg, '#ffffff'), transparent: true })); ic.rotation.x = -Math.PI / 2; ic.position.y = 0.04; g.add(ic);
    g.userData = { ring: ring, fill: fill, icon: ic };
    return g;
  }
  var dashTex = null;
  function padMesh(r) {
    // a yellow pad (the words call them that): a yellow dashed frame on a faint yellow floor; paying in fills it solid
    if (!dashTex) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d');
      x.lineJoin = 'round'; x.strokeStyle = 'rgba(122,74,0,.55)'; x.lineWidth = 14; x.strokeRect(9, 9, 110, 110);
      x.strokeStyle = '#ffd23f'; x.lineWidth = 10; x.setLineDash([18, 12]); x.strokeRect(9, 9, 110, 110);
      dashTex = new THREE.CanvasTexture(cv); dashTex.anisotropy = 4;
      if ('colorSpace' in dashTex) dashTex.colorSpace = THREE.SRGBColorSpace; else dashTex.encoding = THREE.sRGBEncoding;
    }
    var g = new THREE.Group(), s = r * 2;
    var base = new THREE.Mesh(new THREE.PlaneGeometry(s, s), basic('#ffd23f', { transparent: true, opacity: 0.42, depthWrite: false })); base.rotation.x = -Math.PI / 2; base.position.y = 0.03; g.add(base);
    var fillPivot = new THREE.Group(); fillPivot.position.set(0, 0.035, r * 0.94); g.add(fillPivot);
    var fill = new THREE.Mesh(new THREE.PlaneGeometry(s * 0.94, s * 0.94), basic('#ffd23f', { transparent: true, opacity: 0.9, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.position.z = -r * 0.94; fillPivot.add(fill);
    var dash = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: dashTex, transparent: true, depthWrite: false })); dash.rotation.x = -Math.PI / 2; dash.position.y = 0.04; g.add(dash);
    fill.renderOrder = 1; dash.renderOrder = 2;   // drawn in this order, and none hides the next: the frame used to hide the paid-in part
    g.userData = { fill: fillPivot, dash: dash, base: base };
    return g;
  }

  // ---------------------------------------------------------------- bits and pieces
  // boxes: [[x, y, z, sx, sy, sz], ...] as ONE mesh (one draw call however many posts there are)
  function boxes(list, m) {
    var bp = G.box.attributes.position.array, bn = G.box.attributes.normal.array, bi = G.box.index.array, nv = bp.length / 3;
    var pos = new Float32Array(list.length * bp.length), nor = new Float32Array(list.length * bn.length), idx = [];
    list.forEach(function (q, k) {
      for (var v = 0; v < nv; v++) for (var c = 0; c < 3; c++) { pos[(k * nv + v) * 3 + c] = bp[v * 3 + c] * q[3 + c] + q[c]; nor[(k * nv + v) * 3 + c] = bn[v * 3 + c]; }
      for (var j = 0; j < bi.length; j++) idx.push(bi[j] + k * nv);
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    return mesh(geo, m, 0, 0, 0);
  }
  function fence(len) {
    var g = new THREE.Group(), n = Math.max(2, Math.round(len / 1.4)), list = [];
    for (var i = 0; i <= n; i++) list.push([-len / 2 + i * len / n, 0.45, 0, 0.16, 0.9, 0.16]);
    [0.32, 0.68].forEach(function (y) { list.push([0, y, 0, len, 0.1, 0.08]); });
    g.add(boxes(list, mat('#ffffff')));
    return g;
  }
  function coin() { var c = mesh(G.cyl, mat('#ffd23f', { emissive: '#5a3c00' }), 0, 0, 0); c.scale.set(0.22, 0.06, 0.22); return c; }
  function bills() { var g = new THREE.Group(); g.add(rbox(0.5, 0.1, 0.26, '#4cd964', 0, 0.05, 0)); g.add(rbox(0.12, 0.105, 0.27, '#ffffff', 0, 0.05, 0)); return g; }
  // the Legacy tree: a great old stump on a ring of stones, with a young golden tree growing out of it and a seed of
  // light turning above (world.js turns `gem`, sways `sprout`)
  function stone() {
    var g = new THREE.Group();
    var plinth = mesh(G.cyl, mat('#cfd6e4'), 0, 0.09, 0); plinth.scale.set(1.5, 0.18, 1.5); g.add(plinth);
    for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, rk = mesh(G.sphLo, mat(i % 2 ? '#aab4c8' : '#c9d1e0'), Math.cos(a) * 1.42, 0.16, Math.sin(a) * 1.42); rk.scale.set(0.3, 0.22, 0.26); rk.rotation.y = a; g.add(rk); }
    var st = mesh(G.cyl, mat('#8b5530'), 0, 0.6, 0); st.scale.set(0.95, 0.85, 0.95); g.add(st);
    [[0.9, 0.5], [-0.75, 0.75], [0.2, -1.0], [-0.6, -0.7]].forEach(function (q) { var rt = mesh(G.cone7, mat('#7a4826'), q[0] * 0.95, 0.28, q[1] * 0.95); rt.scale.set(0.34, 0.6, 0.34); g.add(rt); });
    var top = mesh(G.cyl, mat('#f3c98b'), 0, 1.035, 0, false); top.scale.set(0.86, 0.02, 0.86); g.add(top);
    [0.62, 0.36].forEach(function (r, j) { var ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.05, r, 28), basic(j ? '#b9773a' : '#d99a52')); ring.rotation.x = -Math.PI / 2; ring.position.y = 1.05 + j * 0.002; g.add(ring); });
    var heart = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), basic('#ff5d8f')); heart.rotation.x = -Math.PI / 2; heart.position.y = 1.056; g.add(heart);
    var sprout = new THREE.Group(); sprout.position.y = 1.04; g.add(sprout);
    var stem = mesh(G.cyl8, mat('#6b4a1a'), 0, 0.45, 0); stem.scale.set(0.07, 0.9, 0.07); sprout.add(stem);
    [[0, 1.15, 0, 0.5], [0.32, 0.92, 0.1, 0.32], [-0.3, 0.98, -0.1, 0.34]].forEach(function (b) { var lf = mesh(G.sphLo, mat('#ffd23f', { emissive: '#6b4a00' }), b[0], b[1], b[2]); lf.scale.set(b[3], b[3] * 0.85, b[3]); sprout.add(lf); });
    var gem = mesh(new THREE.OctahedronGeometry(1, 0), mat('#c9b6ff', { emissive: '#4a2fb0' }), 0, 3.3, 0, false); gem.scale.set(0.24, 0.36, 0.24); g.add(gem);
    g.userData = { gem: gem, sprout: sprout };
    return fold(g);
  }

  HW.Models = {
    lin: lin, mat: mat, basic: basic, mesh: mesh, G: G, grad: grad,
    fold: fold, refold: refold, person: person, animPerson: animPerson, posePerson: posePerson, counter: counter, forklift: forklift, coffeeStand: coffeeStand, bench: bench, tree: tree, TREE_LOOK: TREE_LOOK, item: item, ITEM: ITEM,
    sawmill: sawmill, workshop: workshop, market: market, zone: zone, padMesh: padMesh, iconTex: iconTex,
    fence: fence, coin: coin, bills: bills, stone: stone, rbox: rbox
  };
})();
