/* Leaf Sweep: what you see of yourself. Padded garden gloves on olive sleeves (hands.js): an open hand and the sack for
   gathering, a hand on the blower's handle, and two hands on the rake. The gloves, sack and blower are drawn in a small
   scene of their own on top of the garden (so they never poke through a wall); the rake, the two hands on it and their
   forearms are real objects in the garden, because the rake's head is out on the ground where the leaves are. Upgrades
   change these models: the sack swells, the rake head widens, the blower's pipe grows.
   Also here: the ring that shows the hands' reach, the wind streaks in the blower's stream, the finder's light
   beams and the bouncing marker over a bin. */
(function () {
  'use strict';
  var WR = window.WR, KIT = WR.vmKit, Builder = KIT.Builder, lin = WR.lin, PI = Math.PI;
  function V3(x, y, z) { return new THREE.Vector3(x, y, z); }

  /* An open sack of coarse cloth standing at the origin: its mouth, SACK.r across, is at SACK.y with the edge rolled
     over. Two faded stripes run round it, a patch is sewn on, and a cord hangs from the neck. */
  var SACK = { r: 0.118, y: 0.176 }, SPROF = [[0, -0.172], [0.070, -0.172], [0.125, -0.158], [0.155, -0.115], [0.166, -0.055], [0.163, 0.005], [0.148, 0.065], [0.126, 0.118], [0.112, 0.146], [0.118, 0.176]];
  function sackMesh() {
    var b = new Builder(), fine = WR.fine, n = fine ? 26 : 10, sg = fine ? 44 : 24, c1 = lin('#bb9a63'), c2 = lin('#8d5a3a'), c3 = lin('#a98650');
    function prof(t) { var q = t * (SPROF.length - 1), k = Math.min(SPROF.length - 2, Math.floor(q)), f = q - k, a = SPROF[k], d = SPROF[k + 1]; f = f * f * (3 - 2 * f) * 0.5 + f * 0.5; return [a[0] + (d[0] - a[0]) * f, a[1] + (d[1] - a[1]) * f]; }
    function wall(t, a) { var p = prof(t), g = Math.pow(Math.max(0, t - 0.45) / 0.55, 1.5), w = g * 0.0062 * Math.sin(a * 11 + 2.2 * Math.sin(a * 2 + 0.7)) + 0.0085 * Math.sin(a * 3 + 0.6 + t * 2) * Math.sin(t * PI) + 0.004 * Math.sin(a * 5 - t * 9) * Math.sin(t * PI), r = Math.max(0, p[0] + (p[0] > 0.01 ? w : 0)); return [Math.cos(a) * r, p[1] + 0.005 * Math.sin(a * 3 + 1) * t, Math.sin(a) * r, 0.86 + w * 22 - 0.25 * Math.max(0, 0.16 - t)]; }
    KIT.shell(b, wall, n, sg, function (t) { return (t > 0.40 && t < 0.455) || (t > 0.50 && t < 0.555) ? c2 : c1; }, [7, 3], true);
    // the inside of the neck, dark lower down, and the rolled edge
    KIT.shell(b, function (t, a) { var p = wall(1 - t * 0.42, a); var q = fine ? 0.965 : 0.925; return [p[0] * q, p[1], p[2] * q, 0.75 - t * 0.62]; }, fine ? 7 : 6, sg, c3, [7, 1.2], true);
    KIT.shell(b, function (t, a) { var p = wall(1, a), A = t * 6.2832, rr = 0.0105 + 0.0022 * Math.sin(a * 6 + 1) + 0.0012 * Math.sin(a * 13), R = Math.sqrt(p[0] * p[0] + p[2] * p[2]) + 0.002 + Math.cos(A) * rr; return [Math.cos(a) * R, p[1] - 0.001 + Math.sin(A) * rr, Math.sin(a) * R, 0.86 + 0.14 * Math.sin(A) + 0.10 * Math.sin(a * 13 + 1)]; }, fine ? 8 : 5, sg, '#c4a36c', [7, 0.6], true);
    // a cord round the neck, knotted at the front with its ends hanging
    var ring = [], k, a; for (k = 0; k <= 24; k++) { a = k / 24 * 6.2832; var w = wall(0.90, a); ring.push([w[0] * 1.035, w[1], w[2] * 1.035]); } b.as('cloth').pipe(ring, 0.0046, '#a98f5c', 6);
    var F = wall(0.90, 1.95), fx = F[0] * 1.06, fy = F[1], fz = F[2] * 1.06; b.ball(fx, fy, fz, 0.0105, 0.009, 0.009, '#a98f5c', 8).pipe([[fx, fy, fz], [fx - 0.012, fy - 0.030, fz + 0.012], [fx - 0.018, fy - 0.075, fz + 0.030]], 0.0040, '#a98f5c', 6).pipe([[fx, fy, fz], [fx + 0.014, fy - 0.026, fz + 0.014], [fx + 0.012, fy - 0.058, fz + 0.026]], 0.0040, '#9a8252', 6);
    // the patch, with its stitches
    var P = [], n2 = 5; for (k = 0; k <= n2; k++) { P.push([]); for (var j = 0; j <= n2; j++) { var q = wall(0.60 + j / n2 * 0.17, 0.74 + k / n2 * 0.42); P[k].push([q[0] * 1.014, q[1], q[2] * 1.014]); } }
    for (k = 0; k < n2; k++) for (j = 0; j < n2; j++) b.face(P[k][j], P[k + 1][j], P[k + 1][j + 1], P[k][j + 1], Math.cos(0.95), 0.1, Math.sin(0.95), '#7d8a6a');
    if (fine) for (k = 0; k < n2 * 2; k++) [0, n2].forEach(function (e) { var i = k >> 1, h = (k % 2) * 0.5 + 0.12, A = P[i][e], C = P[i + 1][e], D = P[e][i], E = P[e][i + 1]; function L(u, v, t) { return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t]; } [[A, C], [D, E]].forEach(function (S) { var p = L(S[0], S[1], h), q2 = L(S[0], S[1], h + 0.26); b.rod(p[0] * 1.01, p[1], p[2] * 1.01, q2[0] * 1.01, q2[1], q2[2] * 1.01, 0.0016, 0.0016, '#efe3c0', 4); }); });
    b.as(); return b.mesh();
  }
  // the leaves in its mouth, about 0.1 across and heaped at the origin: a group, so that it can grow
  var FALL = ['#c8822c', '#d9a23a', '#b8552a', '#c9692a', '#a8502c', '#dcb04a'];
  function leafPile(R, n) {
    var g = new THREE.Group(), b = new WR.Builder(), r = WR.rng(41), C = FALL.map(function (c) { return lin(c); }), c = new THREE.Color(), k, a, d, s; 
    b.as('render').ball(0, -0.016, 0, R * 0.92, R * 0.40, R * 0.92, '#5a3417', 10).as(); g.add(b.mesh(KIT.mat));
    // single leaves, the same as the ones on the ground, lying every way over the heap
    var P = [], N = [], U = [], Q = [], up = V3(), ax = V3(), ay = V3(), v = V3(), O = [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]];
    for (k = 0; k < n; k++) {
      a = k * 2.39996 + r() * 0.5; d = Math.sqrt((k + 0.5) / n); s = R * (0.34 + 0.12 * r()); c.copy(C[(r() * C.length) | 0]).multiplyScalar(0.72 + 0.5 * r()); var sh = (r() * 4) | 0, cx = Math.cos(a) * d * R * 0.86, cz = Math.sin(a) * d * R * 0.86, cy = Math.sqrt(1 - d * d * 0.92) * R * 0.44 + 0.004 + r() * 0.012;
      up.set(Math.cos(a) * d * 0.7 + (r() - 0.5) * 0.9, 1, Math.sin(a) * d * 0.7 + (r() - 0.5) * 0.9).normalize(); a = r() * 6.283; ax.set(Math.cos(a), 0, Math.sin(a)).addScaledVector(up, -Math.cos(a) * up.x - Math.sin(a) * up.z).normalize(); ay.crossVectors(ax, up);
      O.forEach(function (o) { v.set(cx, cy, cz).addScaledVector(ax, o[0] * s).addScaledVector(ay, o[1] * s); P.push(v.x, v.y, v.z); N.push(up.x, up.y, up.z); U.push((sh % 2) * 0.5 + (o[0] + 1) * 0.25, (sh >> 1) * 0.5 + (o[1] + 1) * 0.25); Q.push(c.r, c.g, c.b); });
    }
    var lg = new THREE.BufferGeometry(); [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', Q, 3]].forEach(function (q) { lg.setAttribute(q[0], new THREE.Float32BufferAttribute(q[1], q[2])); }); var lm = WR.leafMaterial(); lm.vertexColors = true; g.add(new THREE.Mesh(lg, lm)); return g;
  }

  WR.buildViewModels = function (scene, state) {
    var vm = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(58, 1, 0.02, 5) }, fine = WR.fine;
    vm.scene.add(new THREE.HemisphereLight(lin('#cfe0f2'), lin('#a08a66'), 0.8)); var d = new THREE.DirectionalLight(lin('#ffe6c0'), 1.25); d.position.set(-1.2, 1.6, 1.4); vm.scene.add(d);

    // an open hand, and the sack with the other hand on its edge
    var hands = vm.hands = new THREE.Group();
    var rh = vm.rh = KIT.grabber(1), ra = vm.ra = KIT.arm(1), lo = vm.lo = KIT.grabber(-1), la = vm.la = KIT.arm(1); hands.add(rh, ra, lo, la);   // (grab.js moves them)
    var sack = vm.sack = new THREE.Group(), bag = new THREE.Group(); bag.add(sackMesh()); sack.add(bag); sack.position.set(-.28, -.4, -.56); hands.add(sack);
    var fill = vm.sackFill = leafPile(0.106, 96); fill.position.set(0, SACK.y - 0.018, 0); bag.add(fill);
    var lh = vm.lh = KIT.fist(-1), lArm = vm.lArm = KIT.arm(1); var grip = vm.lhold = new THREE.Group(); grip.matrixAutoUpdate = false; grip.add(lh); sack.add(grip, lArm);   // (grip: moves the fist on its own, grab.js)
    vm.scene.add(hands);

    // the blower, with a hand on its handle. Its pipe is 1 m long along -z and gets stretched
    var blower = vm.blower = new THREE.Group(), bb = new Builder(), H = KIT.motor(bb, { shell: '#d8651f', trim: '#f0c04a' }); blower.add(vm.body = bb.mesh());
    var pb = new Builder(), pm = new THREE.Matrix4().makeRotationX(-PI / 2), pp = [[0.047, 0], [0.050, 0.004], [0.050, 0.075], [0.046, 0.085]]; for (var i = 0; i < 4; i++) { var z0 = 0.13 + i * 0.022; pp.push([0.0455, z0], [0.0485, z0 + 0.004], [0.0485, z0 + 0.012], [0.0452, z0 + 0.016]); } pp.push([0.044, 0.24], [0.036, 0.93], [0.039, 0.935], [0.039, 1]);
    pb.as('paint').turn(pp, 0, 0, 0, '#34363c', fine ? 24 : 12, pm); var pipe = vm.pipe = pb.mesh(); pipe.position.set(0, 0, -.085); blower.add(pipe);
    var tb = new Builder(); tb.as('paint').turn([[0.036, -0.030], [0.0425, -0.026], [0.0430, -0.012], [0.0475, 0.020], [0.0490, 0.026], [0.0445, 0.027], [0.0400, 0.000], [0.0360, -0.024]], 0, 0, 0, '#e6b83c', fine ? 24 : 12, pm).as(); var tip = vm.tip = tb.mesh(null, false); blower.add(tip);
    var bf = KIT.fist(1), bArm = KIT.arm(1); blower.add(bf); blower.add(bArm); KIT.hold(bf, 1, H.at, H.dir, V3(.10, -.20, .56), bArm, true);
    blower.position.set(.2, -.27, -.52); blower.rotation.set(-.1, .2, 0); vm.scene.add(blower);
    // a faint cone of moving air in the garden, and streaks that run along it
    var airG = new THREE.ConeGeometry(1, 1, 14, 1, true); airG.translate(0, -.5, 0); airG.rotateX(-Math.PI / 2);
    var air = vm.air = new THREE.Mesh(airG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, fog: false })); air.visible = false; scene.add(air);
    var sg = new THREE.PlaneGeometry(.03, 1); sg.rotateX(-Math.PI / 2); var streaks = [], tmpV = new THREE.Vector3();
    for (var i = 0; i < 14; i++) { var sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); sm.visible = false; scene.add(sm); streaks.push({ m: sm, t: Math.random(), a: 0, b: 0, v: 1 }); }
    vm.streaks = streaks;
    // called every frame: `on` = the blower is running; origin, direction, reach and half-angle of its cone
    vm.wind = function (dt, on, ox, oy, oz, dx, dy, dz, range, half) {
      for (var k = 0; k < streaks.length; k++) {
        var s = streaks[k]; if (!on) { s.m.visible = false; continue; }
        s.t += dt * s.v; if (s.t >= 1 || !s.m.visible) { s.t = s.m.visible ? 0 : Math.random() * .8; s.a = (Math.random() * 2 - 1) * half * .8; s.b = (Math.random() * 2 - 1) * half * .35; s.v = 1.6 + Math.random() * 1.4; s.m.visible = true; }
        var ca = Math.cos(s.a), sa = Math.sin(s.a), rx = dx * ca - dz * sa, rz = dx * sa + dz * ca, ry = dy + s.b, dist = 0.5 + s.t * (range - 0.8);
        s.m.position.set(ox + rx * dist, Math.max(.08, oy + ry * dist), oz + rz * dist); tmpV.set(ox + rx * (dist + 1), Math.max(.08, oy + ry * (dist + 1)), oz + rz * (dist + 1)); s.m.lookAt(tmpV);
        s.m.scale.set(1 + s.t * 2, 1, .5 + s.t * 1.1); s.m.material.opacity = Math.sin(Math.PI * s.t) * .3;
      }
    };

    // the rake (in the garden itself): head, handle, two hands on the handle and their forearms
    var rake = vm.rake = new THREE.Group(); rake.visible = false; scene.add(rake);
    var hb = new Builder(), hm = new THREE.Matrix4().makeRotationX(PI / 2); hb.as('timber').turn([[0, 0], [0.0165, 0.004], [0.0185, 0.012], [0.0180, 0.3], [0.0165, 1]], 0, 0, 0, '#bd8f55', fine ? 12 : 7, hm).as(); var handle = vm.handle = hb.mesh(KIT.out); scene.add(handle); handle.visible = false;
    vm.grip = [];
    [1, -1].forEach(function (side) { var f = KIT.fist(side, KIT.out), arm = KIT.arm(1, KIT.out); f.visible = arm.visible = false; scene.add(f); scene.add(arm); vm.grip.push({ fist: f, arm: arm, side: side }); });
    // the head: sprung steel tines on a bar, two bowed stays, and the socket the handle goes into (at HUB)
    var headMesh = null, HUB = V3(0, 0.262, 0.300);
    vm.setRakeWidth = function (w, gold) {
      if (headMesh) { rake.remove(headMesh); headMesh.geometry.dispose(); }
      var b = new Builder(), n = Math.round(w / .1), metal = gold ? '#d9a62e' : '#78838a', tine = gold ? '#eec257' : '#a3adb2', S = fine ? 1 : 0, k, L = gold ? 'paint' : 'metal'; b.as(L);
      b.bar(-w / 2 - .012, .118, .048, w / 2 + .012, .148, .062, metal, .003); if (S) b.bar(-w / 2 - .012, .140, .040, w / 2 + .012, .146, .056, metal, .002);
      for (k = 0; k <= n; k++) { var x = -w / 2 + k * w / n; if (S) b.rod(x - .009, .134, .049, x + .009, .134, .049, .0075, .0075, tine, 7).pipe([[x, .134, .047], [x, .150, .024], [x, .128, -.004], [x, .070, -.012], [x, .024, -.006], [x, .002, .014]], .0042, tine, 5); else b.rod(x, .134, .05, x, .11, -.01, .006, .006, tine, 4).rod(x, .11, -.01, x, 0, .01, .006, .005, tine, 4); }
      var e = Math.min(.62, w * .36); [-1, 1].forEach(function (s) { b.pipe([[s * .012, HUB.y - .012, HUB.z - .015], [s * e * .34, .238, .235], [s * e * .78, .188, .130], [s * e, .148, .056]], .0068, metal, 6); if (S) b.rod(s * e, .150, .056, s * e, .164, .056, .010, .008, tine, 6); });
      b.pipe([[0, HUB.y - .014, HUB.z - .02], [0, .212, .180], [0, .150, .058]], .0068, metal, 6);
      b.rod(0, HUB.y - .024, HUB.z - .032, 0, HUB.y + .060, HUB.z + .082, .0225, .0205, metal, fine ? 12 : 7); if (S) b.rod(0, HUB.y + .048, HUB.z + .066, 0, HUB.y + .056, HUB.z + .077, .0235, .0235, tine, 12).ball(.0215, HUB.y + .02, HUB.z + .028, .005, .005, .005, tine, 6);
      b.as(); headMesh = vm.head = b.mesh(KIT.out); rake.add(headMesh);
    };
    // place the handle between the hands' end (a) and the head (at b), and the hands and forearms along it
    var q1 = V3(), q2 = V3(), hub = V3(), dir = V3();
    vm.poseRake = function (a, b, eye, rx, rz, show) {
      handle.visible = rake.visible = show; vm.grip.forEach(function (G) { G.fist.visible = G.arm.visible = show; }); if (!show) return;
      hub.copy(HUB).applyEuler(rake.rotation).add(rake.position); dir.copy(hub).sub(a); var l = dir.length(); dir.multiplyScalar(1 / l);
      handle.position.copy(a).addScaledVector(dir, -0.16); handle.lookAt(hub); handle.scale.z = l + 0.16;
      vm.grip.forEach(function (G, n) {
        q1.copy(a).addScaledVector(dir, n ? Math.min(0.5, l * 0.7) : 0.04); q2.set(eye.x + rx * (n ? -0.30 : 0.36) - dir.x * 0.05, eye.y - (n ? 0.44 : 0.40), eye.z + rz * (n ? -0.30 : 0.36) - dir.z * 0.05);
        dir.negate(); KIT.hold(G.fist, G.side, q1, dir, q2, G.arm, true); dir.negate();
      });
    };
    // the ring that shows where the hands reach
    var ring = vm.ring = new THREE.Mesh(new THREE.RingGeometry(.955, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false, fog: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    // the grab circle keeps a rim about 3 cm wide and a faint fill, whatever its size, so even the smallest one shows
    var ringR = -1, disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .1, depthWrite: false, fog: false })); disc.position.z = -.002; ring.add(disc);
    ring.material.depthTest = false; disc.material.depthTest = false; ring.renderOrder = disc.renderOrder = 5;   // drawn over the leaves, which would hide it in a deep carpet
    vm.setRing = function (r) { if (Math.abs(r - ringR) < 1e-4) return; ringR = r; ring.geometry.dispose(); ring.geometry = new THREE.RingGeometry(Math.max(.02, r - .03), r, 48); disc.scale.setScalar(r - .03); };
    // finder beacons
    vm.beacons = []; var bg = new THREE.CylinderGeometry(.05, .05, 7, 6, 1, true); bg.translate(0, 3.5, 0); var bm = new THREE.MeshBasicMaterial({ color: lin('#ffe27a'), transparent: true, opacity: .5, depthWrite: false, fog: false });
    for (i = 0; i < 8; i++) { var be = new THREE.Mesh(bg, bm); be.visible = false; scene.add(be); vm.beacons.push(be); }
    // a bouncing arrow over the bin a new player should go to
    var mk = vm.marker = new THREE.Group(), mm = new THREE.MeshBasicMaterial({ color: lin('#ffd24a'), fog: false });
    var cone = new THREE.Mesh(new THREE.ConeGeometry(.22, .42, 14), mm); cone.rotation.x = Math.PI; mk.add(cone); var stem = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .34, 10), mm); stem.position.y = .36; mk.add(stem);
    mk.visible = false; scene.add(mk);

    // the sack as full as fill2 (0 to 1), with the left hand on its edge
    function lookFull(fill2) {
      var up2 = state.up, s = 1 + up2.sack * 0.11, sx = s * (0.82 + fill2 * .3), sy = s * (0.76 + fill2 * .36); bag.scale.set(sx, sy, sx); bag.position.y = 0.075 - 0.025 * sy;
      vm.sackFill.visible = fill2 > 0.02; vm.sackFill.scale.set(0.8 + fill2 * 0.2, 0.35 + fill2 * 1.1, 0.8 + fill2 * 0.2); vm.sackFill.position.y = SACK.y - 0.05 + fill2 * 0.045;
      // the left hand moves with the edge of the sack
      var gr = SACK.r * sx + 0.004, ga = 0.80; KIT.hold(lh, -1, q1.set(Math.cos(ga) * gr, bag.position.y + SACK.y * sy, Math.sin(ga) * gr), dir.set(Math.sin(ga), 0, -Math.cos(ga)), q2.set(0.07, -0.16, 0.52), lArm, true);
    }
    // picking leaves up (grab.js): the glove, the leaves in it, and how the sack takes them
    var grab = vm.grab = WR.buildGrab({ vm: vm, look: lookFull, mouth: function (out) { out.set(0, bag.position.y + SACK.y * bag.scale.y, 0).applyQuaternion(sack.quaternion).add(sack.position); out.r = SACK.r * bag.scale.x; return out; } });
    var headW = -1, headG = null;
    // now: the sack looks as full as it is at once, without waiting for leaves on their way into it
    vm.refresh = function (now) {
      var up2 = state.up; grab.fill(Math.min(1, state.bagFill / WR.sackCap(state)), now);
      var len = 0.42 + up2.nozzle * 0.11, pw = 1 + up2.nozzle * .08; pipe.scale.set(pw, pw, len); tip.scale.setScalar(pw); tip.position.set(0, 0, -.085 - len);
      var hw = WR.rakeWidth(state), hg = !!state.rewards.crown; if (hw !== headW || hg !== headG) { headW = hw; headG = hg; vm.setRakeWidth(hw, state.rewards.crown); }   // (a new head is only built when it changes: this runs after every grab)
    };
    vm.refresh(true);
    return vm;
  };
})();
