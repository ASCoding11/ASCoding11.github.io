/*
 * Dogs on a lead (RP.Dogs). Some of the people on the sidewalk (js/peds.js) have one: it goes a step ahead beside them, stops when they stop,
 * looks about, and runs when they run. All dogs are one draw call and one more for the leads. A dog is made here from a few tubes: its legs
 * are moved on the graphics card, each paw standing still on the ground for as long as it carries weight, in the order a dog walks
 * (hind left, front left, hind right, front right) and in pairs across when it trots.
 *
 *   RP.Dogs.pack(m, 5)   a dog walker: that many at once
 *   RP.Dogs.list      { m: whose, pos, yaw, speed, breed }        RP.Dogs.give(m, breed)  this person has a dog        RP.Dogs.take(d)
 */
(function () {
  'use strict';
  var T = THREE, G = RP.G, M = RP.M, X = RP.Dogs = { list: [] }, L = X.list, MAX = 20, MANY = { low: 2, medium: 5, high: 8 }, mesh = null, lead = null, gait = null;
  //            size, how long and how deep the body is, coat, ears hang (1) or stand (0)
  var BREEDS = [[1, 1, 1, '#b98d55'], [1, 1, 1.02, '#17161a'], [1.06, 1.05, 0.98, '#6a5138'], [0.56, 1.02, 1.05, '#d9d4c8'], [0.5, 1.3, 1.1, '#6b3d22'], [0.72, 0.94, 1.08, '#8f8d8a'], [0.62, 1, 1.1, '#2a2724'], [0.86, 0.98, 0.98, '#c9b28c']];

  // ------------------------------------------------------------------ one dog, 0.58 m at the shoulder, looking along +z
  // aL: which leg (0 none, 1 hind left, 2 front left, 3 hind right, 4 front right, 5 head, 6 tail), how far down it, how far it is from its root
  function geometry() {
    var P = [], N = [], C = [], A = [], I = [];
    // a tube through rings [x, y, z, half width, half height], shaded by `c`
    function tube(R, n, leg, c, way) {
      var b = P.length / 3, i, j; R.forEach(function (r, k) {
        var a = R[Math.max(0, k - 1)], d = R[Math.min(R.length - 1, k + 1)], v = new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]).normalize(), s = new T.Vector3(1, 0, 0), u = new T.Vector3().crossVectors(v, s).normalize(); if (way) { u.set(0, 0, 1); }
        for (i = 0; i < n; i++) { var t = i / n * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); P.push(r[0] + s.x * x * r[3] + u.x * y * r[4], r[1] + s.y * x * r[3] + u.y * y * r[4], r[2] + s.z * x * r[3] + u.z * y * r[4]); N.push(s.x * x + u.x * y, s.y * x + u.y * y, s.z * x + u.z * y); var q = (r[5] == null ? 1 : r[5]) * c; C.push(q, q, q); A.push(leg, k / (R.length - 1)); }
      });
      for (j = 0; j < R.length - 1; j++) for (i = 0; i < n; i++) { var p = b + j * n + i, q = b + j * n + (i + 1) % n; I.push(p, q, p + n, q, q + n, p + n); }
      [0, R.length - 1].forEach(function (k) { for (i = 1; i < n - 1; i++) k ? I.push(b + k * n, b + k * n + i, b + k * n + i + 1) : I.push(b, b + i + 1, b + i); });
    }
    tube([[0, 0.47, -0.37, 0.03, 0.05], [0, 0.485, -0.33, 0.085, 0.095], [0, 0.49, -0.22, 0.105, 0.115], [0, 0.485, -0.06, 0.1, 0.105, 0.96], [0, 0.465, 0.1, 0.112, 0.135, 0.96], [0, 0.465, 0.22, 0.115, 0.15], [0, 0.5, 0.31, 0.085, 0.12], [0, 0.53, 0.36, 0.05, 0.07]], 12, 0, 1);
    tube([[0, 0.5, 0.25, 0.08, 0.1], [0, 0.6, 0.35, 0.066, 0.082], [0, 0.68, 0.42, 0.058, 0.07]], 10, 5, 1);                                                                            // neck
    tube([[0, 0.7, 0.36, 0.035, 0.04], [0, 0.715, 0.4, 0.066, 0.068], [0, 0.715, 0.46, 0.066, 0.064], [0, 0.695, 0.51, 0.043, 0.045], [0, 0.683, 0.58, 0.034, 0.036, 0.9], [0, 0.683, 0.615, 0.027, 0.027, 0.5], [0, 0.69, 0.627, 0.012, 0.012, 0.12]], 10, 5, 1);     // head
    [-1, 1].forEach(function (s) { tube([[s * 0.055, 0.765, 0.4, 0.012, 0.034, 0.8], [s * 0.078, 0.74, 0.405, 0.012, 0.04, 0.78], [s * 0.09, 0.68, 0.415, 0.009, 0.034, 0.7], [s * 0.088, 0.645, 0.42, 0.004, 0.012, 0.66]], 6, 5, 1, true); tube([[s * 0.043, 0.73, 0.492, 0.009, 0.009, 0.06], [s * 0.05, 0.73, 0.5, 0.008, 0.008, 0.06]], 5, 5, 1); });
    tube([[0, 0.52, -0.33, 0.03, 0.03], [0, 0.55, -0.42, 0.027, 0.027], [0, 0.6, -0.52, 0.022, 0.024], [0, 0.665, -0.6, 0.009, 0.01]], 7, 6, 1);
    [-1, 1].forEach(function (s, k) {
      tube([[s * 0.065, 0.5, -0.24, 0.05, 0.095], [s * 0.078, 0.38, -0.22, 0.045, 0.075], [s * 0.078, 0.28, -0.25, 0.028, 0.042], [s * 0.078, 0.19, -0.305, 0.02, 0.027], [s * 0.078, 0.08, -0.285, 0.018, 0.02], [s * 0.078, 0.03, -0.265, 0.026, 0.034, 0.9], [s * 0.078, 0.0, -0.255, 0.026, 0.04, 0.8]], 8, k ? 1 : 3, 1, true);
      tube([[s * 0.075, 0.46, 0.21, 0.042, 0.07], [s * 0.08, 0.34, 0.2, 0.032, 0.045], [s * 0.08, 0.25, 0.185, 0.023, 0.029], [s * 0.08, 0.14, 0.195, 0.02, 0.023], [s * 0.08, 0.05, 0.195, 0.019, 0.021], [s * 0.08, 0.025, 0.21, 0.026, 0.034, 0.9], [s * 0.08, 0.0, 0.215, 0.026, 0.038, 0.8]], 8, k ? 2 : 4, 1, true);
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aL', new T.Float32BufferAttribute(A, 2)); g.setIndex(I); return g;
  }
  // g: where in the step, how far a paw reaches (m, at the dog's own size), how much it trots, where it looks
  var PARS = 'attribute vec2 aL; attribute vec4 aG; vec3 paw(float leg) { float o = leg < 1.5 ? 0.0 : leg < 2.5 ? mix(0.25, 0.5, aG.z) : leg < 3.5 ? 0.5 : mix(0.75, 0.0, aG.z), d = mix(0.62, 0.46, aG.z), u = fract(aG.x + o); if (u < d) return vec3(0.0, 0.0, aG.y * (0.5 - u / d)); float v = (u - d) / (1.0 - d); return vec3(0.0, sin(v * 3.14159) * (0.05 + 0.03 * aG.z) * min(1.0, aG.y * 5.0), aG.y * (smoothstep(0.0, 1.0, v) - 0.5)); }\n',
    BODY = '#include <begin_vertex>\n if (aL.x > 0.5 && aL.x < 4.5) { vec3 f = paw(aL.x); float t = clamp((0.46 - position.y) / 0.46, 0.0, 1.0); transformed.z += f.z * t; transformed.y += f.y * t * t; transformed.z += (aL.x == 1.0 || aL.x == 3.0 ? -1.0 : 1.0) * f.y * 1.1 * sin(t * 3.14159); }' +
      ' else if (aL.x > 4.5 && aL.x < 5.5) { float t = clamp((position.z - 0.25) / 0.16, 0.0, 1.0), c = cos(aG.w * t), s = sin(aG.w * t); vec2 q = vec2(position.x, position.z - 0.28); transformed.xz = vec2(c * q.x + s * q.y, c * q.y - s * q.x + 0.28); }';
  // the coat: darker along the back, paler under the belly, on the chest and the paws, in short strokes of hair that lie along the body
  var COAT = '#include <color_fragment>\n { float b = smoothstep(0.62, 0.36, vDog.y) * step(0.3, vDog.y) * (1.0 - smoothstep(0.06, 0.11, abs(vDog.x))), p = smoothstep(0.1, 0.03, vDog.y); vec2 q = vec2(vDog.z * 55.0 + vDog.y * 30.0, atan(vDog.x, vDog.y - 0.45) * 42.0); vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f);\n' +
    '#define HD(v) fract(sin(dot(v, vec2(12.99, 78.23))) * 43758.5)\n float h = mix(mix(HD(i), HD(i + vec2(1.0, 0.0)), f.x), mix(HD(i + vec2(0.0, 1.0)), HD(i + 1.0), f.x), f.y); diffuseColor.rgb *= (0.72 + 0.5 * h) * mix(0.82, 1.0, smoothstep(0.62, 0.5, vDog.y)); diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(0.8), diffuseColor.rgb * 1.7 + 0.03), max(b, p) * 0.6); }';
  function patch(m, key) { m.onBeforeCompile = function (s) { s.vertexShader = 'varying vec3 vDog;\n' + PARS + s.vertexShader.replace('#include <begin_vertex>', 'vDog = position;\n' + BODY); s.fragmentShader = 'varying vec3 vDog;\n' + s.fragmentShader.replace('#include <color_fragment>', COAT); }; m.customProgramCacheKey = function () { return key; }; return m; }
  function build() {
    var g = geometry(), low = !RP.R.q.shadow; gait = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); gait.setUsage(T.DynamicDrawUsage); g.setAttribute('aG', gait);
    mesh = new T.InstancedMesh(g, patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), 'gb-dog'), MAX); mesh.setColorAt(0, new T.Color(1, 1, 1)); mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'dogs';
    if (!low) { mesh.castShadow = true; mesh.customDepthMaterial = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'gb-dog-shade'); }
    lead = new T.InstancedMesh(new T.CylinderGeometry(0.006, 0.006, 1, 4, 1, true), new T.MeshStandardMaterial({ color: RP.col('#4a1c1c'), roughness: 0.8 }), MAX * 3); lead.name = 'leads'; lead.count = 0; lead.frustumCulled = false; mesh.visible = lead.visible = false; RP.R.scene.add(mesh); RP.R.scene.add(lead);
  }

  // ------------------------------------------------------------------ whose
  X.give = function (m, breed) {
    if (L.length >= MAX || m.dog) return null; var b = BREEDS[breed == null ? Math.floor(Math.random() * BREEDS.length) : breed], side = m.h && m.h.carry === 'coffee' ? 1 : -1;      // (the free hand holds the lead; +1 is the person's left)
    var d = { m: m, b: b, side: side, pos: new T.Vector3(), yaw: m.yaw, speed: m.speed || 0, ph: Math.random(), reach: 0, trot: 0, look: 0, want: 0, t: 0, col: RP.col(b[3]).clone().multiplyScalar(0.9 + Math.random() * 0.2) }; spot(d); d.pos.copy(_s); m.dog = d; L.push(d); return d;
  };
  // somebody who walks other people's dogs: four or five of all sizes on their own leads, fanned out ahead, the little ones nearest
  var FAN = [[0.55, 0.62, 4], [-0.42, 0.66, 3], [0.2, 1.28, 7], [0.85, 1.5, 0], [-0.35, 1.72, 5]];
  X.pack = function (m, n) {
    if (m.dog || L.length + n > MAX) return false; for (var i = 0; i < n; i++) { m.dog = null; var d = X.give(m, (FAN[i][2] + (i > 1 ? Math.floor(Math.random() * 2) : 0)) % BREEDS.length); if (!d) break; d.at = FAN[i]; if (i) d.side = L[L.length - 2].side; spot(d); d.pos.copy(_s); } m.pack = n; return true;
  };
  X.take = function (d) { var i = L.indexOf(d); if (i >= 0) L.splice(i, 1); if (d.m.dog === d) d.m.dog = null; if (d.m.pack && !L.some(function (o) { return o.m === d.m; })) d.m.pack = 0; };
  var _s = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion(), _k = new T.Vector3(), _h = new T.Vector3(), _c = new T.Vector3(), _d = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function spot(d) { var m = d.m, s = Math.sin(m.yaw), c = Math.cos(m.yaw), f = 0.55 + 0.25 * d.b[0], x = d.side * 0.5; if (d.at) { x = d.at[0] * d.side; f = d.at[1]; } _s.set(m.pos.x + c * x + s * f, m.y, m.pos.z - s * x + c * f); }
  // (a few of the others push a stroller: js/motion.js has it, here it is only decided who)
  function prams(L) { var n = 0; L.forEach(function (m) { if (m.h && m.h.carry === 'stroller') n++; }); return n; }
  // by day somebody who walks other people's dogs is always about where people live and by the parks; the next one a minute and a half after the last has gone
  var packT = 0;
  function walker(P, h) {
    if (h < 8 || h > 18.5 || RP.R.qname === 'low' || RP.touch || RP.Weather && RP.Weather.rain > 0.1 || G.time < packT && packT < G.time + 91 || P.list.some(function (o) { return o.pack; })) return; var F = G.focus, k = RP.Traffic ? RP.Traffic.district(F.x, F.z) : ''; if (k === 'finance' || k === 'midtown' && F.x > -450 && F.x < 700 && F.z < 1100) return;
    for (var i = 0; i < 30; i++) { var m = P.list[Math.floor(Math.random() * P.list.length)]; if (!m || m.dog || m.state !== 'go' || m.keep || m.mate || m.lead || m.waits || m.scene || !m.h || m.h.carry || m.near > 75 || m.seen && fresh <= 0) continue; m.noDog = true; m.top = Math.min(m.top, 1.2); if (X.pack(m, 4 + (Math.random() < 0.5 ? 1 : 0))) packT = G.time + 90; return; }
  }
  function whose() {
    var P = RP.Peds; if (!P || !P.list.length) return; var h = RP.Clock ? RP.Clock.h : 12, n = MANY[RP.R.qname] || 4; if (h < 6 || h > 23) n *= 0.3; if (RP.Weather && RP.Weather.rain > 0.1) n *= 0.4; n = Math.round(n * Math.min(1, P.density)); walker(P, h);
    for (var i = 0; i < P.list.length && L.length < n; i++) { var m = P.list[i]; if (m.noDog || m.state !== 'go' || m.keep || m.mate || m.lead || m.waits || m.scene || !m.h || fresh <= 0 && m.seen && m.near < 60) continue; m.noDog = true; var r = Math.random(); if (r < 0.03 && h > 7 && h < 19 && RP.R.qname !== 'low' && !m.h.carry && !P.list.some(function (o) { return o.pack; })) { m.top = Math.min(m.top, 1.2); X.pack(m, 4 + (Math.random() < 0.5 ? 1 : 0)); } else if (r < 0.12) { m.top = Math.min(m.top, 1.35); X.give(m); } else if (r < 0.15 && prams(P.list) < 4) { m.top = Math.min(m.top, 1.25); m.h.carry = 'stroller'; } }
  }

  // ------------------------------------------------------------------ on the move
  var fresh = 0, wait = 0;
  function step(dt) {
    fresh -= dt; if ((wait -= dt) < 0) { wait = 0.5; whose(); }
    for (var i = L.length - 1; i >= 0; i--) {
      var d = L[i], m = d.m; if (m.gone) { X.take(d); continue; } spot(d); var dx = _s.x - d.pos.x, dz = _s.z - d.pos.z, w = Math.hypot(dx, dz), v, z = d.b[0]; if (w > 6) { d.pos.copy(_s); d.yaw = m.yaw; continue; }
      // it catches up or waits, and only turns while it walks: a dog does not slide sideways
      v = w < 0.22 && m.speed < 0.2 ? 0 : M.clamp(m.speed + (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) * 1.6, 0, m.speed + 1.4); if (m.speed < 0.2 && w >= 0.22) v = Math.min(1, w * 1.6); d.speed = M.approach(d.speed, v, 4, dt); if (d.speed < 0.03) d.speed = 0;
      if (d.speed > 0.05) { var to = w > 0.15 ? Math.atan2(dx + Math.sin(m.yaw) * m.speed * 0.8, dz + Math.cos(m.yaw) * m.speed * 0.8) : m.yaw, a = M.wrap(to - d.yaw); d.yaw = M.wrap(d.yaw + M.clamp(a, -4 * dt, 4 * dt)); d.pos.x += Math.sin(d.yaw) * d.speed * dt; d.pos.z += Math.cos(d.yaw) * d.speed * dt; }
      d.pos.y = M.approach(d.pos.y, RP.City && RP.City.floor ? Math.max(0, RP.City.floor(d.pos.x, d.pos.z)) : m.y, 1.5, dt);
      // the step: the ground covered while a paw stands is how far it reaches back, so it stays where it is
      d.trot = M.damp(d.trot, d.speed / Math.sqrt(z) > 1.75 ? 1 : 0, 6, dt); var stand = M.lerp(0.62, 0.46, d.trot), r = M.clamp(0.16 + d.speed / z * 0.13, 0.12, 0.42); d.reach = M.damp(d.reach, d.speed > 0.05 ? r : 0, 9, dt); if (d.speed > 0.05) d.ph = (d.ph + d.speed * dt * stand / (Math.max(0.08, d.reach) * z)) % 1;
      if ((d.t -= dt) < 0) { d.t = 1.2 + Math.random() * 3.5; d.want = Math.random() < 0.4 ? 0 : (Math.random() - 0.5) * (d.speed > 0.3 ? 0.9 : 1.9); } d.look = M.damp(d.look, d.want, 5, dt);
    }
  }
  function draw() {
    if (!mesh) return; var n = 0, k = 0, i, cam = RP.R.camera.position, A = gait.array;
    for (i = 0; i < L.length; i++) {
      var d = L[i], z = d.b[0], m = d.m, a = m.actor; if (Math.abs(d.pos.x - cam.x) + Math.abs(d.pos.z - cam.z) > 120) continue;
      _q.setFromAxisAngle(UP, d.yaw); _m.compose(d.pos, _q, _k.set(z * d.b[2], z, z * d.b[1])); mesh.setMatrixAt(n, _m); mesh.setColorAt(n, d.col); A[n * 4] = d.ph; A[n * 4 + 1] = d.reach / d.b[1]; A[n * 4 + 2] = d.trot; A[n * 4 + 3] = d.look; n++;
      // the lead, from the hand to the collar in three pieces that hang
      if (a && a.root.visible && a.bones['hand_' + (d.side > 0 ? 'l' : 'r')]) { a.bones['middle_01_' + (d.side > 0 ? 'l' : 'r')].getWorldPosition(_h); } else _h.set(m.pos.x + Math.cos(m.yaw) * d.side * 0.24 + Math.sin(m.yaw) * 0.08, m.y + 0.86, m.pos.z - Math.sin(m.yaw) * d.side * 0.24 + Math.cos(m.yaw) * 0.08);
      _c.set(0, 0.62, 0.36).applyMatrix4(_m); var len = _h.distanceTo(_c), sag = Math.max(0.02, Math.min(0.3, (1.5 - len) * 0.35)), was = _h; for (var j = 1; j < 4; j++) { var t = j / 3, e = _d.lerpVectors(_h, _c, t); e.y -= sag * 4 * t * (1 - t); var p = j === 1 ? was : pt[j - 2]; pt[j - 1].copy(e); rod(k++, p, pt[j - 1]); }
    }
    mesh.count = n; mesh.visible = n > 0; lead.count = k; lead.visible = k > 0; if (n) { mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = gait.needsUpdate = lead.instanceMatrix.needsUpdate = true; }
  }
  var pt = [new T.Vector3(), new T.Vector3(), new T.Vector3()], _v = new T.Vector3(), _o = new T.Vector3(), _r = new T.Matrix4(), _u = new T.Quaternion(), _z = new T.Vector3();
  function rod(i, a, b) { _v.subVectors(b, a); var l = _v.length() || 0.001; _o.addVectors(a, b).multiplyScalar(0.5); _u.setFromUnitVectors(UP, _v.divideScalar(l)); lead.setMatrixAt(i, _r.compose(_o, _u, _z.set(1, l, 1))); }
  RP.sys.add('dogs', { order: 43, init: build, start: function () { fresh = 3; wait = 0; }, clear: function () { while (L.length) X.take(L[0]); }, step: step, frame: draw });
})();
