/* Leaf Sweep: picking leaves up by hand, as you see it, one handful a click. Built after a recording of a person picking
   something up off the ground (`pickUp` in motionkit): the whole body does it. The head goes down and forward with the hand,
   the hand is on the ground only a moment, and both come up together. So:
   - you squat down over the leaves (`lean` moves the garden's camera to arm's length from them, looking down, with what you
     aim at in the middle) and rise again afterwards. While you keep clicking you stay down, as people do. The arm is as long
     as a real one, so from your own eyes the forearm comes up short from the bottom of the view, as in the recording.
   - the right hand comes down on the leaves from above with its fingers spread, rakes back towards you and closes on a
     clump, comes up with it (a few always slip off), goes INTO the mouth of the sack, opens there and comes out empty. The
     left hand keeps hold of the sack, which gives under the push and the load.
   Only the picture is here: which leaves are taken is game.js. leaves.js draws the taken leaves in as the hand closes
   (`target`) and says when each is in it; from there on it is one of the POOL below, drawn in front of the camera with the
   glove, in the same shape, colour and place, and held in the fingers until they open in the sack.
   - a click while the hand is on the ground adds another rake, and one while it is at the sack sends it straight back
     down. The leaves wait where they lie until the hand comes for them. */
(function () {
  'use strict';
  var WR = window.WR, KIT = WR.vmKit;
  function V3(x, y, z) { return new THREE.Vector3(x, y, z); }
  function Q(x, y, z) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t * t * (3 - 2 * t); }

  // the parts of a grab, and how long each takes (s). GATHER: the longest quick clicks can keep the hand on the ground. NEAR, DOWN: how near the eyes come to the leaves (m), and how steeply they look down on them
  var REST = 0, REACH = 1, RAKE = 2, CARRY = 3, SACK = 4, BACK = 5, LONG = [0, 0.38, 0.20, 0.36, 0.27, 0.36], GATHER = 0.85, NEAR = 1.0, DOWN = 1.08;
  // the most leaves drawn in the heap, and in all (the rest of a very big handful is not drawn: the heap hides it)
  var HOLD = WR.fine ? 52 : 24, POOL = HOLD * 2 + 24, PTS = 9, GRAV = -3.4;

  /* o: vm (its hands, rh, ra, sack and cam), look: what to call with how full the sack should look (0 to 1), mouth(out):
     the middle of the sack's mouth in the space of vm.hands. */
  WR.buildGrab = function (o) {
    var vm = o.vm, G = {}, t = 9, ph = REST, pt = 0, rate = 1, gathered = 0, again = false, held = 0, due = 0, loose = 0, thrown = 0, shown = -1, want = 0, waitT = 0, shut = 0, fromShut = 0, off = 0.04;
    var pos = V3(0.17, -0.19, -0.50), quat = new THREE.Quaternion(), from = V3(), fromQ = new THREE.Quaternion(), to = V3(), toQ = new THREE.Quaternion();
    var rest = V3(), at = V3(), over = V3(), mid = V3(), bag = V3(), elbow = V3(), wrist = V3(), v = V3(), mouth = V3(), FWD = V3(0, 0, 1), XX = V3(1, 0, 0), UP = V3(), AHEAD = V3(), eye = null, deep = 0.8, next = false, long = 0.27, side = 0, rakes = 0, bow = 0, bowV = 0, quick = 0, since = 9;
    /* how the hand is held. On the ground (turned with the view, so that it is the same hand however steeply you look):
       coming down with the fingers forward and down, and at the end of the rake with them under it. Then as the camera sees
       it: at rest, on its way up with the palm in, above the sack with the fingers towards its mouth, and pushed down in it. */
    var EU = new THREE.Euler(), qa = new THREE.Quaternion(), tilt = new THREE.Quaternion(), restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.78, 0.42, -0.2)), landQ = Q(-0.30, 0.16, 0.04), rakeQ = Q(-0.62, 0.20, 0.06), liftQ = Q(0.16, 0.36, -0.30), overQ = Q(0.06, 0.52, -0.34), inQ = Q(-0.52, 0.52, -0.16);
    var dip = 0, dipV = 0, lean = 0;                     // the sack: how far it has sunk under a load, and how far it comes up to meet the hand
    // for leaves.js. rake: how far the hand has closed on the ground (0 to 1, or -1 when it is not raking), pt: for how long, done: how long ago it last finished (-1: longer than matters), x y z: where its fingers are in the garden
    var target = G.target = { on: false, rake: -1, pt: 0, done: -1, x: 0, y: 0, z: 0 };

    // the soft shadow the hand throws on the leaves as it comes down on them
    var SG = new THREE.PlaneGeometry(1, 1, 12, 12), sp = SG.attributes.position, sc = new Float32Array(sp.count * 4); for (var si = 0; si < sp.count; si++) sc[si * 4 + 3] = Math.pow(Math.max(0, 1 - Math.hypot(sp.getX(si), sp.getY(si)) * 2), 1.4);
    SG.setAttribute('color', new THREE.BufferAttribute(sc, 4)); var shade = new THREE.Mesh(SG, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0 })); shade.renderOrder = -1; shade.visible = false; vm.hands.add(shade);

    /* the leaves in the hand and in the air: each a card of 3 by 3 points, folded along its middle and curled */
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
    function few() { return clamp(1.2 - due / 12, 0, 1); }   // 1 for a leaf or two: drawn a little bigger and brighter, or you would hardly see them
    /* where the n-th leaf is held, seen from the glove: a loose clump under the palm and between the fingers, wider than the
       hand, so that leaves stick out all round it. out: its place, dir: which way its blade points */
    function seat(n, out, dir) {
      var a = n * 2.39996, h = 0.30 - ((n * 7 % 16) + 0.5) / 16 * 1.25, r = Math.sqrt(1 - h * h), w = 0.024 + 0.0082 * Math.sqrt(n);
      dir.set(Math.cos(a) * r, h, Math.sin(a) * r); return out.set(dir.x * w * 1.25, -0.040 + dir.y * w * 0.95, -0.056 + dir.z * w * 1.05);
    }
    // a spot in the garden as a spot in front of the glove's own camera, as deep in as the glove reaches
    function near(x, y, z, out) { var th = Math.tan(vm.cam.fov * Math.PI / 360); out.set(x, y, z).project(eye); return out.set(out.x * th * vm.cam.aspect * deep, out.y * th * deep, -deep).sub(vm.hands.position); }

    // a leaf (look: { shape, r, g, b }) that lay at x, y, z is in the hand
    G.arrive = function (look, x, y, z) {
      waitT = 1.8; if (held >= HOLD) return; var n = held, l = make((0.036 + Math.random() * 0.016) * (1 + 0.3 * few()), look, 1.15 + 0.3 * few() + 0.4 * Math.min(1, n / 12)); if (!l) return;
      if (eye) near(x, y, z, l.p); else l.p.copy(pos); l.look = look;
      if (ph === REST || ph > CARRY) { toss(l); loose++; return; }   // (the hand is at the sack already: straight in after it)
      l.on = 1; l.o = seat(n, V3(), v); l.o.x += (Math.random() - 0.5) * 0.012; l.o.z += (Math.random() - 0.5) * 0.012; l.k = 26 + Math.random() * 34; l.late = Math.random() * 0.07;
      // the blade points outward, turned any way round its stem
      l.r = new THREE.Quaternion().setFromUnitVectors(FWD, dirn.copy(v).add(mid.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(FWD, Math.random() * 6.283)); held++;
    };
    var dirn = V3();
    // a leaf in the hand follows it a little late, each by its own amount, so the clump gives as it moves
    function ride(l, dt) { var k = 1 - Math.exp(-l.k * dt); v.copy(l.o).applyQuaternion(hq).add(hp); l.p.lerp(v, k); l.q.slerp(qa.multiplyQuaternions(hq, l.r), k); }
    // let leaf l fall: so that it comes down inside the mouth of the sack
    function toss(l) {
      o.mouth(mouth); var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.066 * mouth.r / 0.118, T = 0.12 + Math.random() * 0.12 + mouth.distanceTo(l.p) * 0.5;
      v.set(mouth.x - 0.034 + Math.cos(a) * r * 0.8, mouth.y - 0.045, mouth.z - 0.010 + Math.sin(a) * r); l.v.set((v.x - l.p.x) / T, (v.y - l.p.y) / T - GRAV * T / 2, (v.z - l.p.z) / T); l.on = 2; l.t = 0; l.life = T; l.sp = 5 + Math.random() * 9;
    }
    function drop(l) { if (!thrown) thrown = held; toss(l); loose++; held--; }
    function dropAll() { L.forEach(function (l) { if (l.on === 1) drop(l); }); held = 0; }
    // some never make it: they slip out of the hand as it comes up (copies, only for the look of it)
    function spill() {
      for (var n = Math.min(WR.fine ? 7 : 4, Math.round(held / 6)), k = 0; k < POOL && n > 0; k++) {
        var l = L[k]; if (l.on !== 1 || Math.random() < 0.6) continue; var c = make(l.s * 0.85, l.look, 1); if (!c) break; n--;
        c.p.copy(l.p); c.q.copy(l.q); c.v.set((Math.random() - 0.5) * 0.30, Math.random() * 0.16, -0.05 - Math.random() * 0.10); c.on = 4; c.life = 0.42 + Math.random() * 0.25; c.sp = 5 + Math.random() * 7; c.s0 = c.s;
      }
    }
    // the first of them is down in the sack: it takes the weight, crumbs jump, and the heap comes up to where it now is
    function landed() {
      if (thrown > 0) {
        var f = Math.min(1, thrown / 32); dipV -= 0.34 + 0.80 * f; if (WR.Audio && WR.Audio.drop) WR.Audio.drop(f); thrown = 0;
        for (var n = Math.round(1 + f * 7); n--;) { var c = make(0.006 + Math.random() * 0.007, { shape: (Math.random() * 4) | 0, r: 0.42, g: 0.20, b: 0.06 }, 0.7 + Math.random() * 0.6); if (!c) break; c.p.set(mouth.x + (Math.random() - 0.5) * 0.10, mouth.y + 0.004, mouth.z + (Math.random() - 0.5) * 0.10); c.v.set((Math.random() - 0.5) * 0.35, 0.45 + Math.random() * 0.4, (Math.random() - 0.5) * 0.35); c.on = 3; c.life = 0.30 + Math.random() * 0.14; c.sp = 14; }
      }
    }

    // where the elbow is, for a hand at pos: the forearm is FORE long and the upper arm UPPER, as on a real person next to this glove, and it bends towards pole
    var shoulder = V3(), pole = V3(0, 0, 0), toElbow = V3(), hq = new THREE.Quaternion(), hp = V3(), GRIP = V3(0, -0.040, -0.055), limit = 0.58, FORE = 0.29, UPPER = 0.30;
    function bendArm() {
      v.copy(shoulder).sub(pos); var d = v.length(), most = (FORE + UPPER) * 0.985; v.multiplyScalar(1 / d); if (d > most) { d = most; shoulder.copy(pos).addScaledVector(v, d); }   // (out of reach: the body goes along, the arm never stretches)
      var a = (FORE * FORE - UPPER * UPPER + d * d) / (2 * d); elbow.copy(pole).addScaledVector(v, -pole.dot(v)).normalize().multiplyScalar(Math.sqrt(Math.max(0, FORE * FORE - a * a))).addScaledVector(v, a).add(pos);
    }
    function go(part) {
      if (part === REACH) { long = ph === RAKE ? 0.13 : ph === REST ? LONG[REACH] : 0.24; next = false; side = [0, 1, -0.9, 0.5][rakes++ % 4]; } else long = LONG[part];
      ph = part; pt = 0; from.copy(pos); fromQ.copy(quat); fromShut = shut;
    }
    // a grab has started: it took so many leaves
    G.start = function (took) {
      quick = t < 0.55 ? 1 : 0; t = 0; waitT = 1.8;
      if (ph === REACH) { due += took; return; }
      if (ph === RAKE) { due += took; if (gathered < GATHER && due < HOLD * 1.6) again = true; else next = true; return; }
      if (ph === CARRY || ph === SACK) { next = true; rate = 1.7; return; }
      rate = 1; gathered = 0; again = false; due = took; rakes = 0; go(REACH);
    };
    // how full the sack is now. The heap follows once the leaves on their way have dropped in (now: at once)
    G.fill = function (f, now) { want = f; if (now || shown < 0 || f < shown) { if (now || shown < 0) shown = f; waitT = 0; o.look(shown); } };
    G.clear = function () { L.forEach(function (l, k) { if (l.on) hide(l, k); }); held = loose = thrown = due = 0; t = 9; ph = REST; again = next = false; target.on = false; shade.visible = false; geo.attributes.position.needsUpdate = true; mesh.visible = false; };

    /* squat down: moves the garden's camera from where you stand to over the leaves, NEAR from them and looking down on them at
       DOWN (or as steeply as you already look), with the circle always in the middle of what you see. free: how far ahead
       nothing is in the way. Every frame, whatever is in hand. */
    G.lean = function (dt, camera, ring, free) {
      var want = ph === REACH || ph === RAKE || next || (quick && ph !== REST && t < 0.55) ? 1 : ph === CARRY ? 0.72 : ph === SACK ? 0.5 : 0; if (!target.on) want = 0;
      for (var n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n--;) { bowV += ((want - bow) * 56 - bowV * 15) * h; bow += bowV * h; }
      if (bow < 0.001) { bow = Math.max(0, bow); return; }
      var x = camera.position.x - ring.x, z = camera.position.z - ring.z, flat = Math.max(0.01, Math.hypot(x, z)), high = camera.position.y - ring.y, a = Math.atan2(high, flat), b = Math.max(a, DOWN), f = Math.min(flat, Math.max(NEAR * Math.cos(b), flat - free)), k = flat + (f - flat) * bow, y = high + (Math.min(high, NEAR * Math.sin(b)) - high) * bow, off = camera.rotation.x + a;
      camera.position.set(ring.x + x / flat * k, ring.y + y, ring.z + z / flat * k); camera.rotation.x = off * (1 - Math.min(1, bow)) - Math.atan2(y, k);
    };

    /* every frame the hands are out. ring: where the circle is (a spot in the garden) and wideRing its radius, camera: the
       garden's camera, raise: 0 to 1 as the hands come up */
    G.step = function (dt, ring, wideRing, camera, raise) {
      var cam = vm.cam, th = Math.tan(cam.fov * Math.PI / 360), asp = cam.aspect, n = clamp((1.2 - asp) / 0.65, 0, 1), low = (raise - 1) * 0.3, u, m; t += dt; eye = camera;
      // on a tall, narrow screen the hands and the sack stand farther off and closer together, or they would be out of the picture
      rest.set(0.17 - 0.005 * n, -0.19 - 0.20 * n + low, -0.50 - 0.34 * n); bag.set(-0.28 + 0.155 * n, -0.40 - 0.12 * n + low, -0.56 - 0.36 * n);
      // the circle, as a spot in front of the hands' own camera; up and ahead in the garden, as that camera sees them; scale: how long a metre there is here
      camera.updateMatrixWorld(); v.copy(ring).project(camera); var seen = v.z < 1, far = camera.position.distanceTo(ring); deep = 0.60 + 0.09 * n; var scale = deep * th / (far * Math.tan(camera.fov * Math.PI / 360));
      at.set((seen ? clamp(v.x, -0.7, 0.7) : 0) * th * asp * deep, (seen ? clamp(v.y, -0.80, 0.35) : -0.8) * th * deep, -deep);
      tilt.setFromAxisAngle(XX, -camera.rotation.x); UP.set(0, 1, 0).applyQuaternion(tilt); AHEAD.set(0, 0, -1).applyQuaternion(tilt); tilt.setFromAxisAngle(XX, clamp(-camera.rotation.x, 0.25, 1.05));
      // on to the next part
      if (ph !== REST) {
        since += dt; pt += dt * (ph === CARRY || ph === SACK ? rate : 1); if (ph <= RAKE) gathered += dt;
        if (pt >= long) { var left = pt - long, was = ph; if (ph === SACK && held) dropAll();
          if (ph === BACK) ph = REST; else if (ph === RAKE && again) { again = false; go(REACH); } else if (ph === SACK && next) { rate = 1; gathered = 0; due = 1; go(REACH); } else go(ph + 1);
          if (was === RAKE) { since = left; if (ph === CARRY) spill(); } if (ph === BACK) { rate = 1; next = false; } pt = Math.min(left, long); }
      }
      u = ph === REST ? 0 : pt / long;
      // the sack: it comes up to meet the hand, and bobs on a spring when leaves land in it
      dipV += (-dip * 260 - dipV * 17) * dt; dip = clamp(dip + dipV * dt, -0.05, 0.03); var meet = ph === CARRY || ph === SACK ? 1 : 0; lean += (meet - lean) * Math.min(1, dt * 9);
      vm.sack.position.set(bag.x + lean * (0.095 - 0.065 * n), bag.y + dip + lean * 0.034, bag.z); vm.sack.rotation.set(lean * 0.07, 0, -lean * 0.13 + dip * 1.2); vm.sack.updateMatrix(); o.mouth(mouth);
      over.set(mouth.x + 0.050, mouth.y + 0.140, mouth.z + 0.060);
      // where the hand is and how it is held, shut: how far it is closed. full: what it holds already keeps it from opening all the way
      var full = Math.min(1, held / 10) * 0.42, open = 0, close = 0, reachW = Math.min(0.11, wideRing * scale * 0.35);
      if (ph === REACH) {
        // down on the leaves from above: the fingers are widest a little before they touch
        to.copy(at).addScaledVector(AHEAD, reachW * 0.5 - 0.05).addScaledVector(UP, 0.074); to.x += side * reachW * 0.6 + 0.022; toQ.multiplyQuaternions(tilt, landQ); m = ease(u); var high = long > 0.2 ? 0.085 : 0.05;
        pos.lerpVectors(from, to, m).addScaledVector(UP, Math.sin(Math.min(1, u * 1.12) * Math.PI) * high); quat.slerpQuaternions(fromQ, toQ, ease(clamp(u * 1.25, 0, 1)));
        m = ease(clamp(u / 0.7, 0, 1)); shut = fromShut + (full - fromShut) * m;
      } else if (ph === RAKE) {
        // pushed in, drawn back towards you, and closed
        m = ease(u); toQ.multiplyQuaternions(tilt, rakeQ); quat.slerpQuaternions(fromQ, toQ, m); to.copy(from).addScaledVector(AHEAD, -(reachW * 0.5 + 0.045)).addScaledVector(UP, 0.012); to.x += (at.x + 0.018 - to.x) * 0.7; pos.lerpVectors(from, to, m).addScaledVector(UP, -0.026 * Math.sin(Math.min(1, u * 1.3) * Math.PI));
        shut = fromShut + (0.74 - 0.16 * Math.min(1, due / 30) - fromShut) * ease(clamp((u - 0.18) / 0.82, 0, 1));
      } else if (ph === CARRY) {
        // up first, then across to the sack, the wrist turning the clump over to it
        m = ease(u); mid.copy(from).add(over).multiplyScalar(0.5); mid.y = Math.max(from.y, over.y) + 0.075; mid.z += 0.05; pos.copy(from).multiplyScalar((1 - m) * (1 - m)).addScaledVector(mid, 2 * m * (1 - m)).addScaledVector(over, m * m);
        quat.slerpQuaternions(fromQ, liftQ, ease(clamp(u / 0.5, 0, 1))); quat.slerp(overQ, ease(clamp((u - 0.35) / 0.65, 0, 1))); shut = fromShut;
      } else if (ph === SACK) {
        // into the mouth, open, a shake
        m = ease(clamp(u / 0.48, 0, 1)); open = ease(clamp((u - 0.36) / 0.30, 0, 1)); to.set(mouth.x + 0.026, mouth.y + 0.036, mouth.z + 0.040); pos.lerpVectors(from, to, m); pos.y += Math.sin(Math.max(0, u - 0.5) * 38) * 0.007 * (1 - u) * 2; quat.slerpQuaternions(fromQ, inQ, m);
        shut = fromShut * (1 - open); L.forEach(function (l) { if (l.on === 1 && u > 0.44 && pt > long * 0.44 + l.late) drop(l); });
      } else if (ph === BACK) {
        // straight up out of the sack, over its edge and home
        m = ease(u); mid.copy(from); mid.y += 0.16; mid.x += 0.10; pos.copy(from).multiplyScalar((1 - m) * (1 - m)).addScaledVector(mid, 2 * m * (1 - m)).addScaledVector(rest, m * m); quat.slerpQuaternions(fromQ, restQ, ease(clamp(u / 0.75, 0, 1))); shut = fromShut + (0.24 - fromShut) * m;
      } else { pos.copy(rest); quat.copy(restQ); shut = 0.24; }
      // the arm: the shoulder is off the picture, down on the right, and the elbow hangs out from it; over the sack it is lifted, so that the forearm comes down to the mouth
      shoulder.set(0.17 + 0.07 * n, -0.40 + 0.08 * n + low, 0.02 - 0.18 * n); limit += ((ph === SACK ? 0.80 : 0.55) - limit) * (1 - Math.exp(-dt * 12)); v.set(0.55, -0.80, 0.1); if (ph === CARRY || ph === SACK) { v.set(0.90, -0.30 + 0.30 * n, 0); shoulder.x += 0.01 + 0.09 * n; shoulder.y += 0.02 + 0.04 * n; } pole.lerp(v, pole.x ? 1 - Math.exp(-dt * 10) : 1);
      bendArm();
      // a wrist only turns so far: past that the hand comes round towards the line of the forearm, about what it holds
      v.set(0, 0, 1).applyQuaternion(quat); toElbow.copy(elbow).sub(pos).normalize(); m = v.angleTo(toElbow); if (m > limit) { mid.copy(GRIP).applyQuaternion(quat); qa.setFromUnitVectors(v, toElbow); hq.identity().slerp(qa, (m - limit) / m).multiply(quat); hp.copy(pos).add(mid).sub(mid.copy(GRIP).applyQuaternion(hq)); } else { hq.copy(quat); hp.copy(pos); }
      vm.rh.position.copy(hp); vm.rh.quaternion.copy(hq); vm.rh.close(shut);
      wrist.set(0, 0, 0.074).applyQuaternion(hq).add(hp); vm.ra.pose(wrist, v.set(0, 0, 1).applyQuaternion(hq), mid.set(1, 0, 0).applyQuaternion(hq), elbow, shoulder);
      // where the fingers are in the garden, for the leaves they draw in: over the ground by what they are off the middle of the circle here
      target.on = true; target.rake = ph === RAKE ? u : -1; target.pt = pt; target.done = ph !== REST && since < 0.6 ? since : -1; v.set(-0.004, -0.050, -0.060).applyQuaternion(hq).add(hp).sub(at); m = Math.max(0, v.dot(UP)); var ax = v.x / scale, az = v.dot(AHEAD) / scale, sy = Math.sin(camera.rotation.y), cy = Math.cos(camera.rotation.y);
      target.x = ring.x + cy * ax - sy * az; target.z = ring.z - sy * ax - cy * az; target.y = clamp(m / scale, 0.03, 1.2);
      // its shadow: under it, darker and smaller the nearer it is
      u = (ph === REACH || ph === RAKE ? 1 : ph === CARRY ? clamp(1 - pt / long * 3, 0, 1) : 0) * clamp(1 - m / 0.16, 0, 1); shade.visible = u > 0.01; if (shade.visible) { shade.material.opacity = 0.80 * u; shade.position.copy(at).addScaledVector(AHEAD, v.dot(AHEAD)).addScaledVector(UP, 0.004); shade.position.x += v.x; shade.quaternion.setFromUnitVectors(FWD, UP); m = 0.34 - 0.08 * u; shade.scale.set(m, m, 1); }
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
    quat.copy(restQ);
    G.info = function () { return { t: t, held: held, loose: loose, shown: shown, want: want, dip: dip, shut: shut, part: ph, bow: bow }; };   // for the test scripts
    return G;
  };
})();
