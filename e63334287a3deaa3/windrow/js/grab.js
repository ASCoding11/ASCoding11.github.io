/* Leaf Sweep: picking leaves up by hand, as you see it. A click sends both gloves down to either side of the circle; they
   sweep its leaves together into a heap, cup it, lift it (a few always fall off), swing it over and pour it into the
   sack, which dips with the weight while the heap in its mouth rises. The left glove then takes hold of the sack again.
   Only the picture is here: which leaves are taken, and when they count, is game.js and leaves.js.
   - leaves.js slides the taken leaves along the ground between the gloves (`target`: where the gloves are, as a spot in the
     garden and how far apart) and says when each has arrived; from there on it is one of the POOL below, drawn in front of
     the camera with the gloves, in the same shape, colour and place. It rides on the heap until the heap is poured.
   - a click while the gloves are still gathering adds to the heap with another sweep, a click while they carry it hurries
     them up, and a click later on drops what is left into the sack and goes straight back down. So quick clicking looks
     like quick gathering and never waits for the picture. */
(function () {
  'use strict';
  var WR = window.WR, KIT = WR.vmKit;
  function V3(x, y, z) { return new THREE.Vector3(x, y, z); }
  function Q(x, y, z) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  // the parts of a grab, and how long each takes (s). GATHER: the longest quick clicks can keep the gloves on the ground
  var REST = 0, REACH = 1, SWEEP = 2, CARRY = 3, POUR = 4, BACK = 5, LONG = [0, 0.12, 0.24, 0.30, 0.29, 0.32], GATHER = 0.85;
  // the most leaves drawn in the heap, and in all (the rest of a very big handful is not drawn: the heap hides it)
  var HOLD = WR.fine ? 80 : 30, POOL = HOLD * 2 + 24, PTS = 9, GRAV = -3.4;

  /* o: vm (its hands, rh, ra, lo, la, lh in lhold, lArm, sack and cam), look: what to call with how full the sack should look (0 to
     1), mouth(out): the middle of the sack's mouth in the space of vm.hands. */
  WR.buildGrab = function (o) {
    var vm = o.vm, G = {}, t = 9, ph = REST, pt = 0, rate = 1, gathered = 0, held = 0, due = 0, loose = 0, thrown = 0, shown = -1, want = 0, waitT = 0, work = 0, shut = 0;
    function glove(side, mesh, arm) { return { side: side, m: mesh, a: arm, p: V3(0, -0.5, -0.5), q: new THREE.Quaternion(), fp: V3(), fq: new THREE.Quaternion(), tp: V3(), tq: new THREE.Quaternion(), fs: 0, shut: 0, elbow: V3() }; }
    var R = glove(1, vm.rh, vm.ra), F = glove(-1, vm.lo, vm.la), BOTH = [R, F];
    var heap = V3(), roll = new THREE.Quaternion(), gap = 0.1, wide = 0.12, rest = V3(), at = V3(), over = V3(), mid = V3(), bag = V3(), wrist = V3(), v = V3(), w = V3(), mouth = V3(), FWD = V3(0, 0, 1), eye = null, deep = 0.8;
    function tip(a, b) { roll.setFromEuler(EU.set(0, a, b, 'YXZ')); }   // the heap turned (towards the sack) and tipped (over its edge)
    var EU = new THREE.Euler(), restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.78, 0.42, -0.2)), qa = new THREE.Quaternion(), ma = new THREE.Matrix4(), mb = new THREE.Matrix4(), ONE = V3(1, 1, 1);
    // how the right glove is held (the left one is its mirror image): edge down with the palm in to sweep, then under the heap
    function both(q) { return [q, new THREE.Quaternion(q.x, -q.y, -q.z, q.w)]; }
    var sweepQ = both(Q(-0.42, 0.34, -1.20)), cupQ = both(Q(-0.10, 0.42, -2.05));
    var dip = 0, dipV = 0, lean = 0;                     // the sack: how far it has sunk under a load, and how far it comes up to meet the gloves (below 0: out of their way)
    var target = G.target = { on: false, lift: false, x: 0, y: 0, z: 0, rx: 1, rz: 0, s: 1 };

    /* the leaves on the heap and in the air: each a card of 3 by 3 points, folded along its middle and curled */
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
    // how wide a heap of n leaves is, and where the n-th leaf lies on it: a mound, from the middle out and up
    function broad(n) { return 0.030 + 0.0125 * Math.sqrt(n); }
    function few() { return clamp(1.2 - due / 12, 0, 1); }   // a small handful (1: a leaf or two) lies higher, over the fingers, or the gloves would hide it
    function seat(n, out) { var a = n * 2.39996, f = Math.sqrt((n * 7 % 16 + 0.5) / 16), r = broad(n); return out.set(Math.cos(a) * f * r * 1.05, -0.020 + (1 - f * f) * r * 0.85 + 0.030 * few(), Math.sin(a) * f * r * 0.9 - 0.012); }
    // a spot in the garden as a spot in front of the gloves' own camera, as deep in as the gloves reach
    function near(x, y, z, out) { var th = Math.tan(vm.cam.fov * Math.PI / 360); out.set(x, y, z).project(eye); return out.set(out.x * th * vm.cam.aspect * deep, out.y * th * deep, -deep).sub(vm.hands.position); }

    // a leaf (look: { shape, r, g, b }) that lay at x, y, z has been swept up
    G.arrive = function (look, x, y, z) {
      waitT = 1.6; if (held >= HOLD) return; var n = held, l = make((0.038 + Math.random() * 0.016) * (1 + 0.5 * few()), look, 1.15 + 0.45 * Math.min(1, n / 12)); if (!l) return;
      if (eye) near(x, y, z, l.p); else l.p.copy(heap); l.look = look;
      if (ph === REST || ph > CARRY) { toss(l); loose++; return; }   // (the heap has been poured already: straight in after it)
      l.on = 1; l.o = seat(n, V3(0, 0, 0)); l.o.x += (Math.random() - 0.5) * 0.012; l.o.z += (Math.random() - 0.5) * 0.012; l.k = 20 + Math.random() * 34; l.late = clamp(0.5 + l.o.x / broad(n) * 0.5, 0, 1) * 0.12 + Math.random() * 0.05;
      l.r = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), v.set(l.o.x * 1.5 + (Math.random() - 0.5) * 0.04, 0.05, l.o.z * 1.5 + (Math.random() - 0.5) * 0.04).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.random() * 6.283)); held++;
    };
    // a leaf on the heap follows it a little late, each by its own amount, so the heap stirs as it moves
    function ride(l, dt) { var k = 1 - Math.exp(-l.k * dt); v.copy(l.o).applyQuaternion(roll).add(heap); l.p.lerp(v, k); l.q.slerp(qa.multiplyQuaternions(roll, l.r), k); }
    // let leaf l fall: so that it comes down inside the mouth of the sack
    function toss(l) {
      o.mouth(mouth); var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.066 * mouth.r / 0.118, T = 0.19 + Math.random() * 0.13 + mouth.distanceTo(l.p) * 0.16;
      v.set(mouth.x - 0.012 + Math.cos(a) * r, mouth.y - 0.045, mouth.z - 0.010 + Math.sin(a) * r); l.v.set((v.x - l.p.x) / T, (v.y - l.p.y) / T - GRAV * T / 2, (v.z - l.p.z) / T); l.on = 2; l.t = 0; l.life = T; l.sp = 5 + Math.random() * 9;
    }
    function drop(l) { if (!thrown) thrown = held; toss(l); loose++; held--; }
    function dropAll() { L.forEach(function (l) { if (l.on === 1) drop(l); }); held = 0; }
    // some never make it: they slip off the heap as it comes up (copies, only for the look of it)
    function spill() {
      for (var n = Math.min(WR.fine ? 7 : 4, Math.round(held / 6)), k = 0; k < POOL && n > 0; k++) {
        var l = L[k]; if (l.on !== 1 || Math.random() < 0.6) continue; var c = make(l.s * 0.85, l.look, 1); if (!c) break; n--;
        c.p.copy(l.p); c.q.copy(l.q); c.v.set((Math.random() - 0.5) * 0.30, 0.10 + Math.random() * 0.45, 0.05 + Math.random() * 0.12); c.on = 4; c.life = 0.42 + Math.random() * 0.25; c.sp = 5 + Math.random() * 7; c.s0 = c.s;
      }
    }
    // the first of them is down in the sack: it takes the weight, crumbs jump, and the heap comes up to where it now is
    function landed() {
      if (thrown > 0) {
        var f = Math.min(1, thrown / 32); dipV -= 0.34 + 0.80 * f; if (WR.Audio && WR.Audio.drop) WR.Audio.drop(f); thrown = 0;
        for (var n = Math.round(1 + f * 7); n--;) { var c = make(0.006 + Math.random() * 0.007, { shape: (Math.random() * 4) | 0, r: 0.42, g: 0.20, b: 0.06 }, 0.7 + Math.random() * 0.6); if (!c) break; c.p.set(mouth.x + (Math.random() - 0.5) * 0.10, mouth.y + 0.004, mouth.z + (Math.random() - 0.5) * 0.10); c.v.set((Math.random() - 0.5) * 0.35, 0.45 + Math.random() * 0.4, (Math.random() - 0.5) * 0.35); c.on = 3; c.life = 0.30 + Math.random() * 0.14; c.sp = 14; }
      }
    }

    function go(to) { ph = to; pt = 0; BOTH.forEach(function (h) { h.fp.copy(h.p); h.fq.copy(h.q); h.fs = h.shut; }); }
    // a grab has started: it took so many leaves
    G.start = function (took) {
      t = 0; waitT = 1.6;
      if (ph === CARRY) { rate = 1.7; due = held + took; return; }
      if (ph === REACH || ph === SWEEP) { due += took; if (ph === SWEEP && gathered < GATHER && due < HOLD * 1.6) go(REACH); return; }
      if (ph === REST) rim(F); if (held) dropAll(); rate = 1; gathered = 0; due = took; go(REACH);
    };
    // how full the sack is now. The heap follows once the leaves on their way have dropped in (now: at once)
    G.fill = function (f, now) { want = f; if (now || shown < 0 || f < shown) { if (now || shown < 0) shown = f; waitT = 0; o.look(shown); } };
    G.clear = function () { L.forEach(function (l, k) { if (l.on) hide(l, k); }); held = loose = thrown = due = 0; t = 9; ph = REST; work = 0; target.on = false; geo.attributes.position.needsUpdate = true; mesh.visible = false; };

    // the left glove on the edge of the sack, where the fist (lh) that holds it is drawn between grabs
    function rim(h) { h.tp.copy(vm.lh.position).applyQuaternion(vm.sack.quaternion).add(vm.sack.position); h.tq.multiplyQuaternions(vm.sack.quaternion, vm.lh.quaternion); if (ph === REST) { h.p.copy(h.tp); h.q.copy(h.tq); h.shut = 0.8; } }
    // a glove at its side of the heap; qs: how both are held, and how far towards qs2
    function beside(h, g, qs, qs2, m) { var i = h.side > 0 ? 0 : 1; h.tp.set(h.side * g, -0.020 - (0.022 + 0.026 * few()) * m, 0.035).applyQuaternion(roll).add(heap); qa.copy(qs[i]); if (m > 0) qa.slerp(qs2[i], m); h.tq.multiplyQuaternions(roll, qa); }

    /* every frame the hands are out. ring: where the circle is (a spot in the garden) and wideRing its radius, camera: the
       garden's camera, raise: 0 to 1 as the hands come up */
    G.step = function (dt, ring, wideRing, camera, raise) {
      var cam = vm.cam, th = Math.tan(cam.fov * Math.PI / 360), asp = cam.aspect, n = clamp((1.2 - asp) / 0.65, 0, 1), low = (raise - 1) * 0.3, u, m; t += dt; eye = camera; deep = 0.80 + 0.16 * n;
      // on a tall, narrow screen the hands and the sack stand farther off and closer together, or they would be out of the picture
      rest.set(0.17 - 0.005 * n, -0.19 - 0.20 * n + low, -0.50 - 0.34 * n); bag.set(-0.28 + 0.155 * n, -0.40 - 0.12 * n + low, -0.56 - 0.36 * n);
      // the circle, as a spot in front of the hands' own camera, and how far apart the gloves start there
      camera.updateMatrixWorld(); v.copy(ring).project(camera); var seen = v.z < 1, far = camera.position.distanceTo(ring), scale = deep * th / (far * Math.tan(camera.fov * Math.PI / 360));
      at.set((seen ? clamp(v.x, -0.7, 0.7) : 0) * th * asp * deep, (seen ? clamp(v.y, -0.80, 0.35) : -0.8) * th * deep + 0.012, -deep); wide = clamp(wideRing * scale + 0.03, 0.105, Math.min(0.34, th * asp * deep * 0.80));
      // on to the next part
      if (ph !== REST) { pt += dt * (ph >= CARRY ? rate : 1); if (ph <= SWEEP) gathered += dt; if (pt >= LONG[ph]) { var left = pt - LONG[ph]; if (ph === POUR && held) dropAll(); if (ph === BACK) { ph = REST; } else { go(ph + 1); if (ph === CARRY) spill(); if (ph === BACK) rate = 1; } pt = Math.min(left, LONG[ph]); } }
      u = ph === REST ? 0 : pt / LONG[ph];
      // the sack: it sinks out of the way, comes up to meet the heap, and bobs on a spring when leaves land in it
      dipV += (-dip * 260 - dipV * 17) * dt; dip = clamp(dip + dipV * dt, -0.05, 0.03); var meet = ph === REACH || ph === SWEEP ? -0.7 : ph === CARRY || ph === POUR ? 1 : 0; lean += (meet - lean) * Math.min(1, dt * 11);
      vm.sack.position.set(bag.x + lean * (0.045 - 0.030 * n), bag.y + dip + lean * 0.035, bag.z); vm.sack.rotation.set(lean * 0.07, 0, -lean * 0.13 + dip * 1.2); vm.sack.updateMatrix(); o.mouth(mouth);
      over.set(mouth.x + 0.125, mouth.y + 0.125, mouth.z - 0.050);
      // where the heap is, how it is tipped, and how far apart the gloves are
      var full = broad(Math.min(HOLD, Math.max(held, due))) * 0.66 + 0.034; roll.set(0, 0, 0, 1); shut = 0.12;
      if (ph === REACH) { heap.copy(at); gap = wide; u = 1 - Math.pow(1 - u, 2); beside(R, gap, sweepQ, cupQ, 0); beside(F, gap, sweepQ, cupQ, 0); }
      else if (ph === SWEEP) { heap.copy(at); m = ease(clamp(u * 1.12, 0, 1)); gap = wide + (full - wide) * m; m = ease(clamp((u - 0.62) / 0.38, 0, 1)); shut = 0.12 + 0.20 * m; beside(R, gap, sweepQ, cupQ, m); beside(F, gap, sweepQ, cupQ, m); }
      else if (ph === CARRY) { m = ease(u); mid.addVectors(at, over).multiplyScalar(0.5); mid.y = Math.max(at.y, over.y) + 0.07; mid.z += 0.10; heap.copy(at).multiplyScalar((1 - m) * (1 - m)).addScaledVector(mid, 2 * m * (1 - m)).addScaledVector(over, m * m); tip(0.75 * m, 0.25 * m * m); gap = full; shut = 0.32; beside(R, gap, sweepQ, cupQ, 1); beside(F, gap, sweepQ, cupQ, 1); }
      else if (ph === POUR) { m = ease(clamp(u * 1.8, 0, 1)); heap.copy(over); heap.x -= 0.02 * m; heap.y += 0.03 * m + 0.008 * Math.sin(u * 26) * (1 - u); tip(0.75 + 0.15 * m, 0.25 + 0.60 * m); gap = full; shut = 0.32 * (1 - m); beside(R, gap, sweepQ, cupQ, 1); beside(F, gap, sweepQ, cupQ, 1); L.forEach(function (l) { if (l.on === 1 && pt > l.late) drop(l); }); }
      else { u = ease(u); R.tp.copy(rest); R.tq.copy(restQ); rim(F); shut = 0; }
      BOTH.forEach(function (h) {
        var s = h === F && (ph === BACK || ph === REST) ? 0.8 : shut;
        if (ph === REACH || ph === BACK) { h.p.lerpVectors(h.fp, h.tp, u); h.p.y += Math.sin(u * Math.PI) * (ph === REACH ? 0.030 : 0.035); h.q.slerpQuaternions(h.fq, h.tq, u); h.shut = h.fs + (s - h.fs) * u; } else { h.p.copy(h.tp); h.q.copy(h.tq); h.shut = s; }
        h.m.position.copy(h.p); h.m.quaternion.copy(h.q); h.m.close(h.shut);
      });
      // the forearms, from each glove's cuff to its elbow. Between grabs the left one is the fist on the sack
      work += ((ph === REST || ph === BACK ? 0 : 1) - work) * Math.min(1, dt * 14); R.elbow.set(0.44 - 0.09 * n, -0.76 - 0.10 * n + low, -0.34 - 0.28 * n);
      F.elbow.set(-0.21, -0.56 - 0.10 * n + low, -0.04).lerp(v.set(0.08, -0.80 - 0.10 * n + low, -0.30 - 0.28 * n), work);
      BOTH.forEach(function (h) { wrist.set(0, -0.001, 0.094 + (h === F && ph === BACK ? 0.018 * u : 0)).applyQuaternion(h.q).add(h.p); v.copy(h.elbow).sub(wrist); var l = v.length(); h.a.position.copy(wrist); h.a.quaternion.setFromUnitVectors(FWD, v.multiplyScalar(1 / l)); h.a.scale.set(0.84, 0.84, l); });
      // (on its way back the left glove closes, and from half way it is that fist, which ends up just where it is held)
      var fist = ph === REST || (ph === BACK && u > 0.5); vm.la.visible = !(vm.lArm.visible = ph === REST); vm.lo.visible = !(vm.lh.visible = fist); vm.lhold.matrix.identity();
      if (fist && ph === BACK) { vm.lh.updateMatrix(); v.set(0, 0, -0.052 * (1 - u)).applyQuaternion(F.q).add(F.p); vm.lhold.matrix.copy(vm.sack.matrix).invert().multiply(ma.compose(v, F.q, ONE)).multiply(mb.copy(vm.lh.matrix).invert()); }
      vm.lhold.matrixWorldNeedsUpdate = true;
      // where the taken leaves go: in between the gloves along the ground, or up after them once they have lifted off
      target.on = true; target.lift = ph === REST || ph > SWEEP; v.set(1, 0, 0).applyQuaternion(camera.quaternion); m = Math.hypot(v.x, v.z) || 1; target.rx = v.x / m; target.rz = v.z / m; target.s = Math.max(0.05, (gap - 0.03) / scale); target.x = ring.x; target.y = ring.y; target.z = ring.z;
      if (target.lift) { v.copy(ph === REST || ph === BACK ? mouth : heap).add(vm.hands.position); v.set(v.x / (-v.z * th * asp), v.y / (-v.z * th), 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(Math.max(0.7, far * 0.6)).add(camera.position); target.x = v.x; target.y = Math.max(0.06, v.y); target.z = v.z; }
      // the leaves
      var any = false; loose = 0;
      for (var k = 0; k < POOL; k++) { var l = L[k]; if (!l.on) continue; any = true; l.t += dt;
        if (l.on === 1) ride(l, dt);
        else { l.v.y += (l.on === 2 ? GRAV : l.on === 3 ? -4.5 : -2.6) * dt; l.p.addScaledVector(l.v, dt); fromAxis(l, dt); if (l.t >= l.life) { if (l.on === 2) landed(); hide(l, k); continue; } if (l.on === 2) loose++; else if (l.on === 4) l.s = l.s0 * Math.min(1, (l.life - l.t) * 7); }
        draw(l, k); }
      if (any || mesh.visible) { geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; } mesh.visible = any;
      // the heap in the mouth: it waits for the leaves, then rises
      waitT -= dt; if (shown !== want && ((!held && !loose && (ph === REST || ph > CARRY)) || waitT <= 0)) { shown += (want - shown) * Math.min(1, dt * 13); if (Math.abs(want - shown) < 0.002) shown = want; o.look(shown); }
    };
    var qs = new THREE.Quaternion(); function fromAxis(l, dt) { qs.setFromAxisAngle(l.ax, l.sp * dt); l.q.premultiply(qs); }
    R.p.set(0.17, -0.19, -0.50); R.q.copy(restQ);
    G.info = function () { return { t: t, held: held, loose: loose, shown: shown, want: want, dip: dip, shut: shut, part: ph }; };   // for the test scripts
    return G;
  };
})();
