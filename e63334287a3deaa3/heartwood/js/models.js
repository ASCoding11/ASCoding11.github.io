/*
 * Idle Woodshop Tycoon models, the shared part: the toon colours, how people and pets move, and the marks on the ground (zones and
 * pads). The shapes themselves are made in code too (no files): craft.js is the shape maker, trees.js the woods, folk.js
 * the people, yard.js the buildings, the goods and the pets. Bright, toy-like colours with toon shading (three flat
 * steps of light), so everything reads clearly from the camera up above.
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
  HW.grad = grad;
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
  var G = { box: new THREE.BoxGeometry(1, 1, 1) };

  // ---------------------------------------------------------------- people move (folk.js makes them)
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

  // ---------------------------------------------------------------- pets move (yard.js makes them)
  // moving: 0..1. It trots; standing still it sits back on its haunches and looks about.
  function animPet(p, dt, moving, t) {
    var u = p.userData; u.ph += dt * (4 + 12 * moving); var s = Math.sin(u.ph), a = 0.75 * moving;
    u.legs.forEach(function (l, i) { l.rotation.x = (i === 0 || i === 3 ? s : -s) * a; });
    u.body.position.y = Math.abs(Math.cos(u.ph)) * 0.07 * moving;
    var sit = u.sit = (u.sit || 0) + ((moving < 0.08 ? 1 : 0) - (u.sit || 0)) * Math.min(1, dt * 5);
    u.body.rotation.x = -0.3 * sit; u.head.rotation.x = 0.28 * sit; u.head.rotation.y = Math.sin(t * 0.8) * 0.4 * sit;
    u.tail.rotation.y = Math.sin(t * (moving > 0.1 ? 9 : 3.4)) * 0.4;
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
    else if (kind === 'serve') {   // a shopping bag: this is where customers get what they came for ($ is the cash spot)
      x.beginPath(); x.moveTo(38, 52); x.lineTo(90, 52); x.lineTo(95, 98); x.lineTo(33, 98); x.closePath(); x.fill(); x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(50, 50); x.bezierCurveTo(50, 24, 78, 24, 78, 50); x.stroke();
    }
    else if (kind === 'star') { x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 40; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.closePath(); x.fill(); }
    else if (kind === '?') { x.font = 'bold 84px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 69); }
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
  var PICTS = {};
  function pictTex(e) {
    if (PICTS[e]) return PICTS[e];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d'); if (!(window.TycoonIcons && TycoonIcons.draw(x, e, 64, 64, 104))) { x.font = '92px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 64, 70); }   // (one the set does not have)
    var t = PICTS[e] = new THREE.CanvasTexture(cv); t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; return t;
  }
  // pict: a little picture of what it is (an emoji), painted in the middle
  function padMesh(r, pict) {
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
    if (pict) { var ic = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.15, r * 1.15), new THREE.MeshBasicMaterial({ map: pictTex(pict), transparent: true, opacity: 0.85, depthWrite: false })); ic.rotation.x = -Math.PI / 2; ic.position.y = 0.045; ic.renderOrder = 3; g.add(ic); }
    g.userData = { fill: fillPivot, dash: dash, base: base };
    return g;
  }

  // how tall each thing is in a stack (yard.js draws them)
  var ITEM = { log: { h: 0.32 }, plank: { h: 0.12 }, furn: { h: 0.5 }, coin: { h: 0.06 } };

  // trees.js, folk.js and yard.js add everything else: M.tree, M.person, M.sawmill and so on
  HW.Models = { lin: lin, mat: mat, basic: basic, mesh: mesh, G: G, grad: grad, ITEM: ITEM, animPerson: animPerson, posePerson: posePerson, animPet: animPet, zone: zone, padMesh: padMesh, iconTex: iconTex, pict: pictTex };
})();
