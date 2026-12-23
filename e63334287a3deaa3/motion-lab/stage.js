/* Motion Lab: the stage. The studio floor, light and camera, the figure on it, and everything drawn over it: bones, the drawing-paper
   ghosts, motion arcs with their spacing dots, foot marks, the target pad, props, dust and shake. */
(function () {
  'use strict';
  var T = window.THREE, MK = window.MotionKit, MF = window.MotionFigure, B = MK.B, m = MK.math, C = MF.color, L = window.Lab = window.Lab || {};
  var BLUE = 0x2f7fd6, RED = 0xdf4630, PAPER = 0xdfe3e9;
  L.PEOPLE = MF.PEOPLE;

  var R, S, cam, stage = L.stage = { figs: {}, shake: 0, orbit: { yaw: 0.72, pitch: 0.13, dist: 4.1, x: 0, y: 0.92, z: 0 }, goal: null, slide: [0, 0] }, O = stage.orbit;
  function radial(stops) { var c = document.createElement('canvas'), x, g; c.width = c.height = 128; x = c.getContext('2d'); g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
  stage.start = function (canvas) {
    R = stage.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    S = stage.scene = new T.Scene(); stage.sky = new T.Mesh(new T.SphereGeometry(60, 24, 12), new T.MeshBasicMaterial({ color: C(PAPER), side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); stage.sky.renderOrder = -10; S.add(stage.sky); S.fog = new T.Fog(new T.Color(PAPER), 9, 32); /* fog is mixed in after the colours are converted, so it wants the plain colour */ cam = stage.camera = new T.PerspectiveCamera(34, 1, 0.05, 120);
    S.add(new T.HemisphereLight(0xffffff, 0x9a958a, 0.62)); var k = stage.key = new T.DirectionalLight(0xfff1dd, 1.02); k.castShadow = true; var low = matchMedia('(pointer:coarse)').matches; k.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 3; var c = k.shadow.camera; c.near = 1; c.far = 22; S.add(k, k.target); stage.light(3.2); var rim = new T.DirectionalLight(0xbcd4ff, 0.42); rim.position.set(-4, 3, -5); S.add(rim);
    floor(); overlays(); size(); addEventListener('resize', size); if (window.ResizeObserver) new ResizeObserver(size).observe(canvas.parentElement); orbit(canvas);
  };
  stage.light = function (r) { var c = stage.key.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); };
  function size() { var p = R.domElement.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h * 0.9 ? 42 : 34; cam.updateProjectionMatrix(); stage.w = w; stage.h = h; }
  stage.size = size;

  // ---------------------------------------------------------------- the floor: a metre grid that rolls under a walking figure
  function floor() {
    var c = document.createElement('canvas'), x, i; c.width = c.height = 512; x = c.getContext('2d'); x.fillStyle = '#c9cfd8'; x.fillRect(0, 0, 512, 512); x.strokeStyle = 'rgba(70,98,134,.13)'; x.lineWidth = 1.5; for (i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke(); } x.strokeStyle = 'rgba(47,110,190,.42)'; x.lineWidth = 3; x.strokeRect(0, 0, 512, 512); x.fillStyle = 'rgba(47,110,190,.5)'; [[0, 0], [512, 0], [0, 512], [512, 512]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.fill(); });
    var t = stage.grid = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(80, 80); t.anisotropy = 8; var f = stage.floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ map: t, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; S.add(f);
  }
  stage.roll = function (dx, dz) { stage.slide[0] += dx; stage.slide[1] += dz; var g = stage.grid.offset; g.x = stage.slide[0] % 1; g.y = -stage.slide[1] % 1; };

  // ---------------------------------------------------------------- camera: drag to turn, wheel or pinch to move in, right drag or two fingers to pan
  var P = {}, last = null; stage.moved = false; stage.free = true;
  function orbit(el) {
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) { P[e.pointerId] = [e.clientX, e.clientY, e.button]; stage.moved = false; stage.goal = null; try { el.setPointerCapture(e.pointerId); } catch (x) {} last = null; });
    el.addEventListener('pointermove', function (e) {
      var p = P[e.pointerId]; if (!p) return; var dx = e.clientX - p[0], dy = e.clientY - p[1], ids = Object.keys(P); if (Math.abs(dx) + Math.abs(dy) > 3) stage.moved = true; p[0] = e.clientX; p[1] = e.clientY;
      if (ids.length > 1) { var a = P[ids[0]], b = P[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (last) { O.dist = m.clamp(O.dist * last / d, 0.8, 26); pan(dx * 0.5, dy * 0.5); } last = d; return; }
      if (p[2] === 2 || p[2] === 1 || e.shiftKey) pan(dx, dy); else { O.yaw -= dx * 0.0062; O.pitch = m.clamp(O.pitch + dy * 0.005, -0.12, 1.5); }
    });
    var end = function (e) { delete P[e.pointerId]; last = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', function (e) { e.preventDefault(); stage.goal = null; O.dist = m.clamp(O.dist * Math.exp(e.deltaY * 0.0011), 0.8, 26); }, { passive: false });
  }
  function pan(dx, dy) { var k = O.dist * 0.0011; O.x -= Math.cos(O.yaw) * dx * k; O.z += Math.sin(O.yaw) * dx * k; O.y = m.clamp(O.y + dy * k, 0.05, 4); }
  stage.view = function (n) { var h = stage.tall || 1.8, d = h * 2.3; stage.goal = Object.assign({ x: 0, z: 0, y: h * 0.51, dist: d, pitch: 0.06 }, { side: { yaw: Math.PI / 2 }, front: { yaw: 0 }, back: { yaw: Math.PI }, three: { yaw: 0.72, pitch: 0.13 }, top: { yaw: 0.001, pitch: 1.45 }, face: { yaw: 0.3, y: h * 0.9, dist: h * 0.75, pitch: 0.02 }, feet: { yaw: 1.2, y: 0.18, dist: h * 0.95, pitch: 0.08 } }[n]); if (stage.h < 420 && /side|front|back|three/.test(n)) { stage.goal.dist *= 1.16; stage.goal.y += h * 0.09; } while (stage.goal.yaw - O.yaw > Math.PI) O.yaw += 2 * Math.PI; while (O.yaw - stage.goal.yaw > Math.PI) O.yaw -= 2 * Math.PI; };
  stage.kick = function (a) { stage.shake = Math.min(1.2, Math.max(stage.shake, a)); };
  stage.look = function (dt, x, y, z) {
    if (stage.goal) { var k = 1 - Math.pow(0.5, dt / 0.09), d = 0; for (var n in stage.goal) { O[n] += (stage.goal[n] - O[n]) * k; d += Math.abs(stage.goal[n] - O[n]); } if (d < 0.004) stage.goal = null; }
    var s = stage.shake; stage.shake *= Math.pow(0.5, dt / 0.07); var t = performance.now() / 1000, sx = s * 0.05 * Math.sin(t * 71), sy = s * 0.05 * Math.sin(t * 93 + 1), cx = O.x + (x || 0), cy = O.y + (y || 0), cz = O.z + (z || 0), cp = Math.cos(O.pitch);
    cam.position.set(cx + Math.sin(O.yaw) * cp * O.dist + sx, Math.max(0.06, cy + Math.sin(O.pitch) * O.dist + sy), cz + Math.cos(O.yaw) * cp * O.dist); cam.lookAt(cx + sx, cy + sy, cz); stage.key.position.set(cx + 3.4, 7, cz + 5); stage.key.target.position.set(cx, 0.6, cz); stage.floor.position.set(Math.round(cx), 0, Math.round(cz)); stage.sky.position.copy(cam.position);
  };
  stage.screen = function (v) { v = v.clone().project(cam); return [(v.x + 1) / 2 * stage.w, (1 - v.y) / 2 * stage.h, v.z]; };

  // ---------------------------------------------------------------- figures
  stage.figure = MF.body;

  // ---------------------------------------------------------------- what is drawn over the figure
  var PAIR = []; for (var j = 1; j < MK.NBODY; j++) PAIR.push([MK.PARENTS[j], j]);
  var UP = new T.Vector3(0, 1, 0), va = new T.Vector3(), vb = new T.Vector3(), vm = new T.Vector3(), vq = new T.Quaternion(), vs = new T.Vector3(), M4 = new T.Matrix4(), NONE = new T.Matrix4().makeScale(0, 0, 0);
  function sticks(n, color, op, top) { var g = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6, 1), new T.MeshBasicMaterial({ color: C(color), transparent: true, opacity: op, depthTest: !top, depthWrite: false, toneMapped: false }), n); g.frustumCulled = false; g.renderOrder = top ? 20 : 3; g.visible = false; S.add(g); return g; }
  function dots(n, color, op, top) { var g = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: C(color), transparent: true, opacity: op, depthTest: !top, depthWrite: false, toneMapped: false }), n); g.frustumCulled = false; g.renderOrder = top ? 21 : 4; g.visible = false; S.add(g); return g; }
  function rod(g, i, a, b, r) { vm.addVectors(a, b).multiplyScalar(0.5); vs.subVectors(b, a); var l = vs.length() || 1e-5; vq.setFromUnitVectors(UP, vs.multiplyScalar(1 / l)); g.setMatrixAt(i, M4.compose(vm, vq, vs.set(r, l, r))); }
  function ball(g, i, p, r) { g.setMatrixAt(i, M4.compose(p, vq.identity(), vs.set(r, r, r))); }
  var over = stage.over = {};
  function overlays() {
    over.bone = sticks(PAIR.length, BLUE, 0.92, true); over.joint = dots(MK.NBODY, RED, 1, true); over.ghostA = sticks(PAIR.length * 6, BLUE, 0.3); over.ghostB = sticks(PAIR.length * 6, RED, 0.24); over.headA = dots(6, BLUE, 0.22); over.headB = dots(6, RED, 0.18);
    over.arcs = []; [BLUE, RED, 0x1f9d74, 0xc07a12, 0x7a4fc9, 0x1d2430].forEach(function (c) { over.arcs.push({ dot: dots(130, c, 0.95), line: sticks(260, c, 0.4), color: c }); });
    over.pads = ['L', 'R'].map(function () { var p = new T.Mesh(new T.RingGeometry(0.075, 0.1, 28), new T.MeshBasicMaterial({ color: C(RED), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); p.rotation.x = -Math.PI / 2; p.position.y = 0.004; p.renderOrder = 2; S.add(p); return p; });
    var c = document.createElement('canvas'), x, i; c.width = c.height = 256; x = c.getContext('2d'); ['#f3f5f7', '#df4630', '#f3f5f7', '#df4630', '#f3f5f7'].forEach(function (k, n) { x.fillStyle = k; x.beginPath(); x.arc(128, 128, 128 - n * 26, 0, 7); x.fill(); }); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.center.set(0.5, 0.5);
    var side = new T.MeshStandardMaterial({ color: C(0x2a2f3a), roughness: 0.7 }), face = new T.MeshStandardMaterial({ map: t, roughness: 0.75 }), g = new T.CylinderGeometry(0.17, 0.17, 0.09, 36); g.rotateX(Math.PI / 2); over.pad = new T.Mesh(g, [side, face, face]); over.pad.castShadow = true; over.pad.visible = false; S.add(over.pad); stage.padV = 0; stage.padX = 0;
    over.ball = new T.Mesh(new T.SphereGeometry(0.055, 20, 14), new T.MeshStandardMaterial({ color: C(0xf2f2ee), roughness: 0.55 })); over.ball.castShadow = true; over.ball.visible = false; S.add(over.ball); stage.ballV = null;
    var puff = radial([[0, 'rgba(255,255,255,.9)'], [0.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]); over.dust = []; for (i = 0; i < 36; i++) { var q = new T.Sprite(new T.SpriteMaterial({ map: puff, color: C(0xaab2bf), transparent: true, opacity: 0, depthWrite: false })); q.visible = false; S.add(q); over.dust.push({ s: q, t: 9 }); } stage.dustI = 0;
    over.star = new T.Sprite(new T.SpriteMaterial({ map: star(), transparent: true, opacity: 0, depthWrite: false, depthTest: false })); over.star.renderOrder = 30; S.add(over.star); stage.starT = 9;
  }
  function star() { var c = document.createElement('canvas'), x, i; c.width = c.height = 128; x = c.getContext('2d'); x.translate(64, 64); x.fillStyle = '#fff'; x.strokeStyle = '#df4630'; x.lineWidth = 5; x.beginPath(); for (i = 0; i < 18; i++) { var r = i % 2 ? 26 : i % 4 ? 46 : 60, a = i / 18 * Math.PI * 2; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; }
  stage.dust = function (x, y, z, f) { var n = Math.round(m.clamp(f * 7, 2, 14)), i; for (i = 0; i < n; i++) { var d = over.dust[stage.dustI++ % over.dust.length], a = i / n * 6.28 + Math.random(), v = (0.35 + Math.random() * 0.5) * Math.sqrt(f); d.t = 0; d.life = 0.35 + Math.random() * 0.3; d.v = [Math.cos(a) * v, 0.18 + Math.random() * 0.25, Math.sin(a) * v]; d.p = [x + Math.cos(a) * 0.06, y + 0.03, z + Math.sin(a) * 0.06]; d.r = 0.05 + 0.07 * Math.min(1.6, f); d.s.visible = true; } };
  stage.flash = function (x, y, z, size) { over.star.position.set(x, y, z); over.star.scale.setScalar(size || 0.4); stage.starT = 0; over.star.material.rotation = Math.random() * 3; };
  stage.tick = function (dt) { over.dust.forEach(function (d) { if (d.t > (d.life || 0)) { d.s.visible = false; return; } d.t += dt; var u = d.t / d.life; d.v[0] *= 1 - 3 * dt; d.v[2] *= 1 - 3 * dt; for (var i = 0; i < 3; i++) d.p[i] += d.v[i] * dt; d.s.position.set(d.p[0], d.p[1], d.p[2]); d.s.scale.setScalar(d.r * (1 + u * 2.2)); d.s.material.opacity = 0.5 * (1 - u) * Math.min(1, u * 8); }); stage.starT += dt; var a = 1 - stage.starT / 0.13; over.star.visible = a > 0; over.star.material.opacity = Math.max(0, a); };

  stage.bones = function (fig, on, pick) { over.bone.visible = over.joint.visible = on; if (!on) return; var X = fig.X; fig.group.updateMatrixWorld(true); var W = fig.group.matrixWorld, r = 0.007 * fig.body.L + 0.003; for (var i = 0; i < PAIR.length; i++) { fig.place(MK.BONES[PAIR[i][0]], va).applyMatrix4(W); fig.place(MK.BONES[PAIR[i][1]], vb).applyMatrix4(W); rod(over.bone, i, va, vb, r); } for (i = 0; i < MK.NBODY; i++) { fig.place(MK.BONES[i], va).applyMatrix4(W); ball(over.joint, i, va, r * (pick === MK.BONES[i] ? 4 : 2.1)); } over.bone.instanceMatrix.needsUpdate = over.joint.instanceMatrix.needsUpdate = true; };
  // the joint nearest a point on the screen
  stage.pick = function (fig, x, y) { var best = null, bd = 26, W = fig.group.matrixWorld; for (var i = 0; i < MK.NBODY; i++) { fig.place(MK.BONES[i], va).applyMatrix4(W); var s = stage.screen(va), d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = MK.BONES[i]; } } return best; };
  // poses before (blue) and after (red) this one, as a line drawing
  stage.ghosts = function (bake, t, on, fig) {
    var list = [over.ghostA, over.ghostB], heads = [over.headA, over.headB]; list.concat(heads).forEach(function (g) { g.visible = !!on; }); if (!on || !bake) return; var gap = bake.loop ? bake.T / 8 : Math.max(0.07, Math.min(0.16, bake.T / 14)), k = 0, side, i;
    for (side = 0; side < 2; side++) { var g = list[side], h = heads[side]; for (k = 0; k < 6; k++) { var tt = t + (side ? 1 : -1) * gap * (k + 1), show = k < (bake.loop ? 3 : 5) && (bake.loop || (tt >= 0 && tt <= bake.T)), f = bake.frame(tt), dx = bake.loop ? bake.vx * (tt - t) : 0, dz = bake.loop ? bake.vz * (tt - t) : 0; for (i = 0; i < PAIR.length; i++) { if (!show) { g.setMatrixAt(k * PAIR.length + i, NONE); continue; } bake.at(va, f, PAIR[i][0]); bake.at(vb, f, PAIR[i][1]); va.x += dx; va.z += dz; vb.x += dx; vb.z += dz; rod(g, k * PAIR.length + i, va, vb, 0.0085 * (1 - k * 0.1)); } if (show) { bake.at(va, f, B.head); va.y += fig.headR * 0.9; va.x += dx; va.z += dz; ball(h, k, va, fig.headR * 0.82); } else h.setMatrixAt(k, NONE); } g.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true; }
  };
  // the path of a joint through the move; one dot every 1/24 of a second, so bunched dots mean slow and spread dots mean fast
  stage.arcs = function (bake, joints, on) {
    over.arcs.forEach(function (a, n) { var jn = joints[n], show = !!(on && bake && jn !== undefined); a.dot.visible = a.line.visible = show; if (!show) return; var N = Math.min(130, Math.floor(bake.T * 24) + 1), i, q = Math.min(260, bake.n - 1); for (i = 0; i < 130; i++) if (i < N) { bake.at(va, bake.frame(i / 24), jn); ball(a.dot, i, va, 0.0105); } else a.dot.setMatrixAt(i, NONE); for (i = 0; i < 260; i++) if (i < q) { bake.at(va, i / q * (bake.n - 1), jn); bake.at(vb, (i + 1) / q * (bake.n - 1), jn); rod(a.line, i, va, vb, 0.0035); } else a.line.setMatrixAt(i, NONE); a.dot.instanceMatrix.needsUpdate = a.line.instanceMatrix.needsUpdate = true; });
  };
  stage.feet = function (fig, pose, on, dt) { ['L', 'R'].forEach(function (s, i) { var p = over.pads[i], want = on && pose['down' + s] && !(pose.air >= 0) ? 0.75 : 0; p.material.opacity += (want - p.material.opacity) * Math.min(1, dt * 22); p.visible = p.material.opacity > 0.02; if (want) { fig.place('foot' + s, va); fig.place('toe' + s, vb); p.position.x = (va.x + vb.x) / 2 + fig.group.position.x; p.position.z = (va.z + vb.z) / 2 + fig.group.position.z; p.scale.setScalar(fig.body.L * 1.25); } }); };

  // ---------------------------------------------------------------- things to hold
  function lathe(p, c, rough) { var g = new T.LatheGeometry(p.map(function (q) { return new T.Vector2(q[0], q[1]); }), 14); g.rotateX(Math.PI / 2); return new T.Mesh(g, new T.MeshStandardMaterial({ color: C(c), roughness: rough, metalness: rough < 0.4 ? 0.7 : 0 })); }
  function block(w, h, d, x, y, z, c, r) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: C(c), roughness: r, metalness: r < 0.4 ? 0.75 : 0 })); b.position.set(x, y, z); return b; }
  var PROP = {
    bat: function (g) { g.add(lathe([[0, -0.14], [0.022, -0.14], [0.013, -0.11], [0.013, 0.15], [0.033, 0.55], [0.034, 0.7], [0, 0.72]], 0xc99255, 0.55)); },
    club: function (g) { g.add(lathe([[0, -0.12], [0.013, -0.12], [0.011, 0.12], [0.005, 0.13], [0.005, 0.86], [0, 0.86]], 0x3a4150, 0.35)); g.add(block(0.09, 0.03, 0.05, 0.035, 0, 0.86, 0xb9c0c9, 0.3)); },
    axe: function (g) { g.add(lathe([[0, -0.22], [0.018, -0.22], [0.016, 0.6], [0, 0.6]], 0x9c6b3e, 0.7)); g.add(block(0.022, 0.17, 0.11, 0, -0.06, 0.54, 0x9aa3ad, 0.35)); },
    sword: function (g) { g.add(lathe([[0, -0.13], [0.02, -0.13], [0.014, -0.1], [0.014, 0.06], [0, 0.06]], 0x3b2b25, 0.7)); g.add(block(0.03, 0.19, 0.025, 0, 0, 0.07, 0xc7a14a, 0.35)); var s = new T.Shape(); s.moveTo(-0.024, 0); s.lineTo(-0.018, 0.78); s.lineTo(0, 0.86); s.lineTo(0.018, 0.78); s.lineTo(0.024, 0); var b = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), new T.MeshStandardMaterial({ color: C(0xd5dbe2), roughness: 0.28, metalness: 0.8 })); b.rotation.x = Math.PI / 2; b.rotation.z = Math.PI / 2; b.position.set(0.003, 0, 0.08); b.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'XYZ'); g.add(b); },
    bow: function (g) { var p = [], i; for (i = -10; i <= 10; i++) p.push(new T.Vector3(0, -0.16 * (i * i) / 100, i * 0.065)); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 30, 0.011, 7), new T.MeshStandardMaterial({ color: C(0x7a4a2a), roughness: 0.6 }))); }
  };
  L.HOLD = { batSwing: 'bat', golf: 'club', chop: 'axe', sword1: 'sword', swordHeavy: 'sword', swordCombo: 'sword', bow: 'bow' };
  stage.hold = function (fig, kind) { if (fig.held) { fig.held.parent && fig.held.parent.remove(fig.held); fig.items = fig.items.filter(function (i) { return i.obj !== fig.held; }); fig.held = null; } if (!kind) return; var g = new T.Group(), left = kind === 'bow', sg = left ? 1 : -1; PROP[kind](g); g.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); fig.attach(g, left ? 'handL' : 'handR', new T.Matrix4().makeTranslation(sg * 0.085 * fig.body.L, -0.028 * fig.body.L, 0.01).multiply(new T.Matrix4().makeScale(fig.body.L, fig.body.L, fig.body.L))); fig.held = g; };

  stage.render = function () { R.render(S, cam); };
})();
