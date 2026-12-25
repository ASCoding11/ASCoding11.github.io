/* Leaf Sweep: picking leaves up by hand, as you see it. A click sends the glove down to the circle, it closes on the
   leaves there, carries them over the sack and lets go; they tumble in, the sack dips with their weight and the heap in
   its mouth rises. Only the picture is here: which leaves are taken, and when they count, is game.js and leaves.js.
   - leaves.js flies the taken leaves from the ground to `target` (the glove, as a spot out in the garden) and says when
     each arrives; from there on it is one of the POOL below, drawn in front of the camera with the gloves, in the same
     shape and colour. It hangs from the glove until the glove opens, then falls into the sack.
   - a click in the middle of all this throws what the glove holds into the sack and starts the next reach from wherever
     the glove is, so quick clicking looks like quick gathering and never waits for the picture. */
(function () {
  'use strict';
  var WR = window.WR, KIT = WR.vmKit;
  function V3(x, y, z) { return new THREE.Vector3(x, y, z); }
  function Q(x, y, z) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  // when each part of a grab ends, in seconds after the click: at the leaves, closed on them, over the sack, let go, back
  var REACH = 0.11, CLOSED = 0.24, OVER = 0.47, GONE = 0.62, BACK = 0.90;
  // the most leaves drawn in the glove, and in all (the rest of a very big handful is not drawn: the glove is full)
  var HOLD = WR.fine ? 46 : 24, POOL = HOLD * 2 + 14, PTS = 9, GRAV = -3.4;

  /* o: vm (its hands, rh, ra, sack and cam), look: what to call with how full the sack should look (0 to 1), mouth(out):
     the middle of the sack's mouth in the space of vm.hands. */
  WR.buildGrab = function (o) {
    var vm = o.vm, G = {}, t = 9, shut = 0, held = 0, loose = 0, thrown = 0, shown = -1, want = 0, waitT = 0, flick = 0;
    var from = V3(), fromQ = new THREE.Quaternion(), pos = V3(), quat = new THREE.Quaternion(), rest = V3(), at = V3(), over = V3(), mid = V3(), bag = V3(), elbow = V3(), wrist = V3(), v = V3(), w = V3(), mouth = V3(), FWD = V3(0, 0, 1);
    var restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.78, 0.42, -0.2)), atQ = Q(0.42, 0.30, 0.06), overQ = Q(-0.12, 0.86, 0.30);
    var dip = 0, dipV = 0, lean = 0;                     // the sack: how far it has sunk under a load, and how far it leans to meet the glove
    var target = G.target = { on: false, x: 0, y: 0, z: 0 };

    /* the leaves in the glove and in the air: each a card of 3 by 3 points, folded along its middle and curled */
    var P = new Float32Array(POOL * PTS * 3), N = new Float32Array(POOL * PTS * 3), C = new Float32Array(POOL * PTS * 3), U = new Float32Array(POOL * PTS * 2), I = [], L = [], k, i, j;
    for (k = 0; k < POOL; k++) { L.push({ on: 0, p: V3(), v: V3(), q: new THREE.Quaternion(), ax: V3(), s: 0, t: 0, life: 0 }); for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { var a = k * PTS + i * 3 + j; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
    var geo = new THREE.BufferGeometry(); geo.setIndex(I); [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]].forEach(function (q) { geo.setAttribute(q[0], new THREE.BufferAttribute(q[1], q[2]).setUsage(THREE.DynamicDrawUsage)); });
    var mat = WR.leafMaterial(); mat.vertexColors = true; var mesh = G.mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; vm.hands.add(mesh);
    function hide(l, k) { l.on = 0; for (var i = k * PTS * 3, e = i + PTS * 3; i < e; i++) P[i] = 0; }
    var up = V3(), right = V3(), fore = V3();
    function draw(l, k) {
      right.set(1, 0, 0).applyQuaternion(l.q); up.set(0, 1, 0).applyQuaternion(l.q); fore.set(0, 0, 1).applyQuaternion(l.q);
      for (var n = 0; n < PTS; n++) {
        var x = (n % 3) - 1, z = ((n / 3) | 0) - 1, y = (Math.abs(x) * 0.26 + z * z * 0.20 - 0.18) * l.s, b = (k * PTS + n) * 3;
        P[b] = l.p.x + (right.x * x + fore.x * z) * l.s + up.x * y; P[b + 1] = l.p.y + (right.y * x + fore.y * z) * l.s + up.y * y; P[b + 2] = l.p.z + (right.z * x + fore.z * z) * l.s + up.z * y;
        var nx = up.x - right.x * x * 0.3 - fore.x * z * 0.4, ny = up.y - right.y * x * 0.3 - fore.y * z * 0.4, nz = up.z - right.z * x * 0.3 - fore.z * z * 0.4, m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; N[b] = nx / m; N[b + 1] = ny / m; N[b + 2] = nz / m;
      }
    }
    function make(size, look, bright) {
      for (var k = 0; k < POOL && L[k].on; k++); if (k === POOL) return null;
      var l = L[k], u0 = (look.shape % 2) * 0.5, v0 = 1 - (look.shape >> 1) * 0.5; l.s = size; l.t = 0;
      for (var n = 0; n < PTS; n++) { var b = k * PTS + n; C[b * 3] = look.r * bright; C[b * 3 + 1] = look.g * bright; C[b * 3 + 2] = look.b * bright; U[b * 2] = u0 + (n % 3) * 0.25; U[b * 2 + 1] = v0 - ((n / 3) | 0) * 0.25; }
      geo.attributes.color.needsUpdate = geo.attributes.uv.needsUpdate = true;
      l.q.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); l.ax.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); return l;
    }
    // where the n-th leaf sits in the handful, from the middle of the hand: the bunch grows down and out from the palm
    function seat(n, out) { var a = n * 2.39996, f = Math.sqrt((n % 12 + 0.5) / 12), r = 0.016 + 0.0085 * Math.sqrt(n); return out.set(Math.cos(a) * f * r * 1.15, -0.036 - 0.010 * Math.sqrt(n) - (1 - f) * r * 0.7, -0.050 + Math.sin(a) * f * r); }

    // a leaf (look: { shape, r, g, b }) has reached the glove
    G.arrive = function (look) {
      waitT = 0.9; if (held >= HOLD) return; var n = held, l = make(0.030 + Math.random() * 0.011, look, 0.95 + 0.30 * Math.min(1, n / 9)); if (!l) return;
      if (t > OVER) { l.p.copy(v.set(0, -0.05, -0.05).applyQuaternion(quat).add(pos)); toss(l); loose++; return; }   // (a slow frame: the glove has opened already)
      l.on = 1; l.o = seat(n, V3(0, 0, 0)); l.o.x += (Math.random() - 0.5) * 0.008; l.r = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.set(l.o.x * 1.4, l.o.y + 0.030, (l.o.z + 0.050) * 1.4).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.random() * 6.283)); sit(l); held++;
    };
    function sit(l) { l.p.copy(l.o); l.p.multiplyScalar(1 - 0.10 * shut).applyQuaternion(quat).add(pos); l.q.multiplyQuaternions(quat, l.r); }
    // let leaf l fall: thrown so that it comes down inside the mouth of the sack
    function toss(l) {
      o.mouth(mouth); var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.062 * mouth.r / 0.118, T = 0.15 + Math.random() * 0.13 + mouth.distanceTo(l.p) * 0.16;
      v.set(mouth.x - 0.022 + Math.cos(a) * r, mouth.y - 0.045, mouth.z - 0.018 + Math.sin(a) * r); l.v.set((v.x - l.p.x) / T, (v.y - l.p.y) / T - GRAV * T / 2, (v.z - l.p.z) / T); l.on = 2; l.t = 0; l.life = T; l.sp = 6 + Math.random() * 9;
    }
    function open() { thrown = 0; L.forEach(function (l) { if (l.on === 1) { toss(l); thrown++; loose++; } }); held = 0; }
    // the first of them is down in the sack: it takes the weight, crumbs jump, and the heap comes up to where it now is
    function landed(l) {
      if (thrown > 0) {
        var f = Math.min(1, thrown / 26); dipV -= 0.32 + 0.75 * f; if (WR.Audio && WR.Audio.drop) WR.Audio.drop(f); thrown = 0;
        for (var n = Math.round(1 + f * 6); n--;) { var c = make(0.006 + Math.random() * 0.007, { shape: (Math.random() * 4) | 0, r: 0.42, g: 0.20, b: 0.06 }, 0.7 + Math.random() * 0.6); if (!c) break; c.p.set(mouth.x + (Math.random() - 0.5) * 0.10, mouth.y + 0.004, mouth.z + (Math.random() - 0.5) * 0.10); c.v.set((Math.random() - 0.5) * 0.35, 0.45 + Math.random() * 0.4, (Math.random() - 0.5) * 0.35); c.on = 3; c.life = 0.30 + Math.random() * 0.14; c.sp = 14; }
      }
    }

    /* a grab has started: the glove sets off from where it is, and throws anything it still holds */
    G.start = function () { flick = held ? 1 : 0; if (held) open(); from.copy(pos); fromQ.copy(quat); t = 0; waitT = 0.9; };
    // how full the sack is now. The heap follows once the leaves on their way have dropped in (now: at once)
    G.fill = function (f, now) { want = f; if (now || shown < 0 || f < shown) { if (now || shown < 0) shown = f; waitT = 0; o.look(shown); } };
    G.clear = function () { L.forEach(function (l, k) { if (l.on) hide(l, k); }); held = loose = thrown = 0; t = 9; target.on = false; geo.attributes.position.needsUpdate = true; mesh.visible = false; };

    /* every frame the hands are out. ring: where the circle is (a spot in the garden), camera: the garden's camera,
       raise: 0 to 1 as the hands come up */
    G.step = function (dt, ring, camera, raise) {
      var cam = vm.cam, th = Math.tan(cam.fov * Math.PI / 360), asp = cam.aspect, n = clamp((1.2 - asp) / 0.65, 0, 1), low = (raise - 1) * 0.3; t += dt;
      // on a tall, narrow screen the hands and the sack stand farther off and closer together, or they would be out of the picture
      rest.set(0.17 - 0.005 * n, -0.19 - 0.20 * n + low, -0.50 - 0.34 * n); bag.set(-0.28 + 0.155 * n, -0.40 - 0.12 * n + low, -0.56 - 0.36 * n); elbow.set(0.44 - 0.09 * n, -0.76 - 0.10 * n + low, -0.34 - 0.28 * n);
      // the circle, as a spot in front of the hands' own camera
      camera.updateMatrixWorld(); v.copy(ring).project(camera); var seen = v.z < 1, D = 0.80 + 0.16 * n, far = camera.position.distanceTo(ring); at.set((seen ? clamp(v.x, -0.7, 0.7) : 0) * th * asp * D + 0.020, (seen ? clamp(v.y, -0.80, 0.35) : -0.8) * th * D - 0.030, -D + 0.05);
      // the sack: it leans over to meet the glove, and bobs on a spring when leaves land in it
      dipV += (-dip * 260 - dipV * 17) * dt; dip = clamp(dip + dipV * dt, -0.05, 0.03); var meet = t < REACH || t > BACK ? 0 : t < GONE ? 1 : 0; lean += (meet - lean) * Math.min(1, dt * 11);
      vm.sack.position.set(bag.x + lean * 0.014, bag.y + dip + lean * 0.022, bag.z); vm.sack.rotation.set(lean * 0.07, 0, -lean * 0.13 + dip * 1.2); vm.sack.updateMatrix(); o.mouth(mouth);
      over.set(mouth.x + 0.022, mouth.y + 0.122, mouth.z - 0.020); mid.addVectors(at, over).multiplyScalar(0.5); mid.y = Math.max(at.y, over.y) + 0.035; mid.z += 0.10;
      var u;
      if (t < REACH + flick * 0.05) {   // (a quick click: a flick towards the sack first, which is what throws the leaves)
        u = t / (REACH + flick * 0.05); if (!flick) u = 1 - Math.pow(1 - u, 2.2); else u = ease(u); var arc = Math.sin(u * Math.PI); pos.lerpVectors(from, at, u); pos.y += arc * 0.02;
        if (flick) { v.copy(mouth).sub(at); pos.addScaledVector(v, arc * 0.42); pos.y += arc * 0.07; } quat.slerpQuaternions(fromQ, atQ, u); if (flick) quat.slerp(overQ, arc * 0.6); shut = Math.max(0, shut - dt * 12);
      }
      else if (t < CLOSED) { u = clamp((t - REACH - flick * 0.05) / (CLOSED - REACH - flick * 0.05), 0, 1); pos.copy(at); pos.y -= 0.018 * Math.sin(u * Math.PI); pos.z += 0.03 * u * u; quat.copy(atQ); shut = ease(u) * 0.80; }
      else if (t < OVER) { u = ease((t - CLOSED) / (OVER - CLOSED)); v.copy(at); v.z += 0.03; pos.copy(v).multiplyScalar((1 - u) * (1 - u)).addScaledVector(mid, 2 * u * (1 - u)).addScaledVector(over, u * u); quat.slerpQuaternions(atQ, overQ, u); shut = 0.80; }
      else if (t < GONE) { if (held) open(); u = (t - OVER) / (GONE - OVER); pos.copy(over); pos.y += 0.012 * Math.sin(u * 15) * (1 - u); quat.copy(overQ); shut = 0.80 * (1 - ease(Math.min(1, u * 1.7))); }
      else { u = ease(Math.min(1, (t - GONE) / (BACK - GONE))); pos.lerpVectors(over, rest, u); pos.y += Math.sin(u * Math.PI) * 0.018; quat.slerpQuaternions(overQ, restQ, u); shut = 0; }
      vm.rh.position.copy(pos); vm.rh.quaternion.copy(quat); vm.rh.close(shut);
      // the forearm, from the glove's cuff to the elbow
      wrist.set(0, -0.001, 0.094).applyQuaternion(quat).add(pos); v.copy(elbow).sub(wrist); u = v.length(); vm.ra.position.copy(wrist); vm.ra.quaternion.setFromUnitVectors(FWD, v.multiplyScalar(1 / u)); vm.ra.scale.set(0.84, 0.84, u);
      // where leaves on their way to the glove fly to: behind it on the screen, out in the garden
      target.on = true; v.set(0, -0.045, -0.055).applyQuaternion(quat).add(pos).add(vm.hands.position); v.set(v.x / (-v.z * th * asp), v.y / (-v.z * th), 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(t < CLOSED ? far * 0.90 : Math.max(0.7, far * 0.6)).add(camera.position); target.x = v.x; target.y = Math.max(0.06, v.y); target.z = v.z;
      // the leaves
      var any = false; loose = 0;
      for (var k = 0; k < POOL; k++) { var l = L[k]; if (!l.on) continue; any = true; l.t += dt;
        if (l.on === 1) sit(l);
        else { l.v.y += (l.on === 3 ? -4.5 : GRAV) * dt; l.p.addScaledVector(l.v, dt); w.copy(l.ax); fromAxis(l, dt); if (l.t >= l.life) { if (l.on === 2) landed(l); hide(l, k); continue; } if (l.on === 2) loose++; }
        draw(l, k); }
      if (any || mesh.visible) { geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; } mesh.visible = any;
      // the heap in the mouth: it waits for the leaves, then rises
      waitT -= dt; if (shown !== want && ((!held && !loose && t > CLOSED) || waitT <= 0)) { shown += (want - shown) * Math.min(1, dt * 13); if (Math.abs(want - shown) < 0.002) shown = want; o.look(shown); }
      return pos;
    };
    var qs = new THREE.Quaternion(); function fromAxis(l, dt) { qs.setFromAxisAngle(l.ax, l.sp * dt); l.q.premultiply(qs); }
    pos.set(0.17, -0.19, -0.50); quat.copy(restQ);
    G.info = function () { return { t: t, held: held, loose: loose, shown: shown, want: want, dip: dip, shut: shut }; };   // for the test scripts
    return G;
  };
})();
