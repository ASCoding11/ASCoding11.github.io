/*
 * Full Paddock: cars on screen, the racing line on the road, the cameras, and the studio the garage uses.
 * FPView.Car(id, { detail, size, paint, no, ghost })  .set(car, a, world)  .pose(x, y, z, h, rx, rz)  .dispose()
 * Bodies and pictures are kept and shared between cars of the same kind; FPView.trim(keep) lets go of the rest.
 */
(function () {
  'use strict';
  const T = window.THREE, MK = window.MK, FP = window.FP, B = window.FPBody, SH = window.FPShapes, { clamp, lerp, smooth, wrap, G } = FP, PI = Math.PI;
  const store = new Map(); let wheelMat = null, shadeTex = null, beamTex = null;
  const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const wmat = () => wheelMat || (wheelMat = MK.mat({ env: 1 }));
  // the four wheels of a rival far down the road in one piece: about 600 triangles where the real ones take 3,300 to 6,700. Rim and dark behind it are mixed into one colour, as they are from there
  function farWheels(at, w) {
    const G = [], ri = w.r * w.size, c = MK.rgb(w.c), open = w.rim === 'steel' || w.rim === 'dish' || w.rim === 'aero' ? 0.85 : w.rim === 'wire' ? 0.3 : 0.4, tint = c.map((v) => v * open), dark = MK.rgb('#17181b');
    for (const [x, z, ww] of at) { const h = ww / 2, sg = x > 0 ? 1 : -1, add = (p, col, m) => { const g = MK.paint(MK.wheelTurn(p.map((q) => [q[0], sg * q[1] * h]), 12, { crease: 50 }), '#fff', m), C = g.attributes.color.array; for (let i = 0; i < C.length; i++) C[i] = col[i % 3]; G.push(MK.at(g, x, 0, z)); };
      add([[0.01, -0.8], [w.r * 0.93, -1], [w.r, -0.6], [w.r, 0.6], [w.r * 0.93, 1], [ri, 0.95]], dark, { r: 0.92 }); add([[ri, 0.95], [ri * 0.86, 0.9], [0.01, 0.8]], tint, { r: 0.4, m: 0.6 }); }
    return MK.join(G);
  }
  function kind(id, d, size, no, paint) {
    const race = !!FP.carOf(id).race, key = [id, d, size, race ? no : 0, race ? paint : ''].join('|'); let k = store.get(key); if (k) return k; const m = SH.make(id, d, size, race ? { no, paint } : {}), w = FP.wheelOf(id), maps = B.maps(m.pen, size > 600 ? 8 : 4), g = {};
    k = { geo: m.geo, maps, wheels: m.wheels.map(([x, z, ww]) => { const q = ww.toFixed(3); if (!g[q]) g[q] = MK.wheel({ r: w.r, w: ww, rim: w.rim, c: w.c, size: w.size, detail: d }); return { x, z, g: g[q] }; }), far: d ? null : farWheels(m.wheels, w), r: w.r, S: m.S, tris: m.tris, len: 0, key }; m.geo.computeBoundingBox(); const b = m.geo.boundingBox; k.len = b.max.z - b.min.z; k.wid = b.max.x - b.min.x; k.hi = b.max.y; k.front = b.max.z; k.back = b.min.z; store.set(key, k); return k;
  }
  function trim(keep) { for (const [key, k] of store) if (!keep || !keep.has(key)) { k.geo.dispose(); for (const w of k.wheels) w.g.dispose(); if (k.far) k.far.dispose(); for (const t of [k.maps.map, k.maps.surf]) t.dispose(); store.delete(key); } }
  const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); return t; };
  const shade = () => shadeTex || (shadeTex = pic(64, 128, (g) => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const a = Math.max(0, Math.abs(x - 31.5) / 32 - 0.58) / 0.42, b = Math.max(0, Math.abs(y - 63.5) / 64 - 0.74) / 0.26; im.data[(y * 64 + x) * 4 + 3] = 215 * Math.pow(clamp(1 - Math.hypot(a, b), 0, 1), 1.4); } g.putImageData(im, 0, 0); }));
  const beam = () => beamTex || (beamTex = pic(64, 128, (g) => { const im = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const u = 1 - y / 127, w = lerp(0.30, 0.95, u), q = Math.abs(x / 31.5 - 1) / w, l = smooth(1, 0.15, q) * smooth(0, 0.07, u) * Math.pow(1 - u, 1.5), i = (y * 64 + x) * 4; im.data[i] = 255 * l; im.data[i + 1] = 244 * l; im.data[i + 2] = 218 * l; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }));

  class Car {
    constructor(id, o) {
      o = Object.assign({ detail: 1, size: 1024, no: 28, shadow: true }, o); this.id = id; this.o = o; const c = FP.carOf(id), k = this.k = kind(id, o.detail, o.size, o.no, o.paint || c.paint), g = this.g = new T.Group(); g.rotation.order = 'YXZ'; this.s = o.spec || FP.spec(id); this.off = this.s.a - k.wheels.reduce((m, w) => Math.max(m, w.z), -9);
      this.mat = B.material(k.maps, { paint: o.paint || c.paint }); if (o.ghost) { this.mat.transparent = true; this.mat.opacity = 0.34; this.mat.depthWrite = true; } this.body = new T.Mesh(k.geo, this.mat); this.body.rotation.order = 'YXZ'; this.body.position.z = this.off; this.body.castShadow = !!o.shadow && !o.ghost; g.add(this.body); this.wm = o.ghost ? wmat().clone() : wmat(); if (o.ghost) { this.wm.transparent = true; this.wm.opacity = 0.34; }
      this.w = k.wheels.map((w) => { const p = new T.Group(), m = new T.Mesh(w.g, this.wm); m.castShadow = !!o.shadow && !o.ghost; p.position.set(w.x, k.r, w.z + this.off); p.add(m); g.add(p); return { p, m, front: w.z > 0, a: 0, left: w.x > 0 }; }); if (k.far && !o.ghost && !o.studio) { const m = this.far = new T.Mesh(k.far, this.wm); m.position.set(0, k.r, this.off); m.visible = false; g.add(m); }
      if (!o.ghost && !o.studio) { const m = this.blob = new T.Mesh(new T.PlaneGeometry(k.wid * 1.22, k.len * 1.14).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: shade(), color: '#000000', transparent: true, depthWrite: false, opacity: o.shadow ? 0.55 : 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.position.set(0, 0.035, this.off + (k.front + k.back) / 2); m.renderOrder = 4; g.add(m); }
      this.open = c.c === 'single'; this.front = k.front + this.off; this.len = k.len; this.hi = k.hi;
    }
    lights(on) { this.mat.userData.U.uHead.value = on ? 1 : 0; if (on && !this.beam && !this.o.ghost) { const m = this.beam = new T.Mesh(new T.PlaneGeometry(9, 26, 1, 1).rotateX(-PI / 2).rotateY(PI), new T.MeshBasicMaterial({ map: beam(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.position.set(0, 0.06, this.front + 13); m.renderOrder = 5; this.g.add(m); } if (this.beam) this.beam.visible = on; }
    // the simple wheels. 0: not in use, 1: it is far away, 2: only their shadow, for a single-seater close by (its wheels stand outside the body)
    plain(k) { const f = this.far; if (!f || this.fk === k) return; this.fk = k; f.visible = k > 0; f.castShadow = k === 2; f.material = k === 2 ? unseen : this.wm; for (const w of this.w) w.p.visible = k !== 1; }
    paint(p) { this.mat.userData.U.uPaint.value.setRGB(...MK.rgb(p)); }
    pose(x, y, z, h, rx, rz, pitch, roll) { this.g.position.set(x, y, z); this.g.rotation.set(rx || 0, h, rz || 0); this.body.rotation.set(pitch || 0, 0, roll || 0); this.body.position.y = -(pitch || 0) * 0.0; }
    // from a car in the race; a: how far between the last two steps. `p` is what the game remembered of the step before
    set(c, a, dt, t) {
      const p = c.pv || c, x = lerp(p.x, c.x, a), z = lerp(p.z, c.z, a), y = lerp(p.y, c.y, a), h = p.h + wrap(c.h - p.h) * a, i = c.idx < 0 ? 0 : c.idx, j = (i + 1) % t.n, u = c.uu || 0, g = lerp(t.g[i], t.g[j], u), hw = t.hw[i], bk = Math.abs(c.lat) < hw + 1.2 ? lerp(t.bk[i], t.bk[j], u) : 0, sh = Math.sin(h), ch = Math.cos(h), rel = sh * t.tx[i] + ch * t.tz[i], rls = sh * t.tz[i] - ch * t.tx[i], sf = rel * g + rls * bk, ss = -rls * g + rel * bk;
      const kx = -Math.atan(sf), kz = Math.atan(ss), f = c.fresh ? 1 : 1 - Math.exp(-dt * 14); c.fresh = 0; this.rx = lerp(this.rx == null ? kx : this.rx, kx, f); this.rz = lerp(this.rz == null ? kz : this.rz, kz, f); this.pose(x, y - 0.03, z, h, this.rx, this.rz, clamp(c.pitch, -0.05, 0.05), clamp(c.roll, -0.07, 0.07)); this.x = x; this.y = y; this.z = z; this.h = h;
      for (let q = 0; q < this.w.length; q++) { const w = this.w[q], o = w.front ? (w.left ? 0 : 1) : (w.left ? 2 : 3); w.a = (w.a + clamp(c.w[o], -90, 90) * dt) % (2 * PI); w.m.rotation.x = w.a; if (w.front) w.p.rotation.y = c.st; } this.mat.userData.U.uBrake.value = c.brk > 0.06 && c.gear >= 0 ? 1 : 0;
    }
    spin(v, st, dt) { for (const w of this.w) { w.a = (w.a + v / this.k.r * dt) % (2 * PI); w.m.rotation.x = w.a; if (w.front) w.p.rotation.y = st || 0; } }
    dispose() { if (this.g.parent) this.g.parent.remove(this.g); this.mat.dispose(); if (this.o.ghost) this.wm.dispose(); if (this.blob) { this.blob.geometry.dispose(); this.blob.material.dispose(); } if (this.beam) { this.beam.geometry.dispose(); this.beam.material.dispose(); } }
  }

  /* ---------- the racing line ----------
   * Arrows on the road ahead. Green: stay on it. Amber: ease off. Red: you are going too fast for what is coming, brake. */
  class Line {
    constructor(scene, t, N) { this.t = t; this.N = N || 46; const n = this.N, g = this.geo = new T.BufferGeometry(); this.P = new Float32Array(n * 18); this.C = new Float32Array(n * 24); const ix = []; for (let i = 0; i < n; i++) { const o = i * 6; ix.push(o, o + 1, o + 4, o, o + 4, o + 3, o + 1, o + 2, o + 5, o + 1, o + 5, o + 4); } g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(this.P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(this.C, 4).setUsage(T.DynamicDrawUsage)); this.mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); }
    // mode 1: the whole line; 2: only where to brake. prof from FP.profile
    update(c, prof, mode) {
      const t = this.t, st = Math.max(1, Math.round(4 / t.ds)), n = t.n, i0 = Math.ceil((c.idx + 6 / t.ds) / st) * st, P = this.P, C = this.C, v = Math.max(c.u, 0), pt = (i, la, o) => { const j = ((i % n) + n) % n; P[o] = t.px[j] + t.tz[j] * la; P[o + 1] = t.y(j, 0, la) + 0.045; P[o + 2] = t.pz[j] - t.tx[j] * la; };
      for (let q = 0; q < this.N; q++) { const i = i0 + q * st, j = i % n, la = t.ln[j], l2 = t.ln[(i + 1) % n], o = q * 18, w = 0.44, over = v - prof.brake[j] * 0.955, k = smooth(-1.5, 1.0, over), r = smooth(1.0, 4.5, over); pt(i, la + w, o); pt(i + 1, l2, o + 3); pt(i, la - w, o + 6); pt(i + 1, la + w, o + 9); pt(i + 2, l2, o + 12); pt(i + 1, la - w, o + 15); let a = 0.92 * smooth(this.N, this.N * 0.55, q) * smooth(-1, 3, q); if (mode === 2) a *= k; const cr = lerp(lerp(0.12, 1.0, k), 0.93, r), cg = lerp(lerp(0.78, 0.68, k), 0.10, r), cb = lerp(lerp(0.36, 0.06, k), 0.07, r); for (let e = 0; e < 6; e++) { const z = q * 24 + e * 4; C[z] = cr * cr; C[z + 1] = cg * cg; C[z + 2] = cb * cb; C[z + 3] = a; } }
      this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
    }
    dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); }
  }

  /* ---------- cameras ---------- */
  const CAMS = ['Chase', 'Far chase', 'Bonnet', 'Bumper']; const v3 = new T.Vector3();
  class Rig {
    constructor(cam) { this.cam = cam; this.reset(); }
    reset() { this.yaw = null; this.vy = null; this.kick = 0; this.fov = 62; this.lx = 0; }
    hit(v) { this.kick = Math.min(1, this.kick + v * 0.05); }
    // view: the car's View, c: its physics, kind 0..3, look: glance behind. Speed is felt here: the lens opens from the first few metres a second
    // (most of it by 160 km/h, a little more kept back for the quick cars) while the camera moves in, so the car stays the same size on the screen.
    // calm (reduced motion): one lens all the time and no shake
    follow(view, c, kind, dt, look, calm, tall) {
      const cam = this.cam, sp = Math.hypot(c.vx, c.vz), len = view.len, now = performance.now() / 1000; let fov; this.kick *= Math.exp(-dt * 6); const sh = calm ? 0 : this.kick * 0.09 + (c.off > 1 ? 0.012 * smooth(4, 20, sp) : 0) + 0.012 * smooth(30, 90, sp), wide = calm ? 0.4 : smooth(4, 45, sp), far = calm ? 0 : smooth(35, 95, sp), jx = Math.sin(now * 47) * sh, jy = Math.sin(now * 61 + 1) * sh;
      if (kind < 2) {
        const mv = sp > 4 ? Math.atan2(c.vx, c.vz) : view.h, want = view.h + clamp(wrap(mv - view.h), -0.6, 0.6) * smooth(4, 12, sp) * 0.6; if (this.yaw == null) this.yaw = want; this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-dt * (kind ? 5.5 : 7.5))); const yaw = this.yaw + (look ? PI : 0), back = (kind ? 4.6 : 2.95) + len * 0.62 + far * 0.5 - wide * 0.5 + clamp(c.ax * 0.018, -0.35, 0.35) + (tall ? 1.6 : 0), up = (kind ? 2.20 : 1.58) + view.hi * 0.42 + Math.max(0, view.hi - 1.5) * 0.8 + (tall ? 0.7 : 0);
        const gy = view.y; if (this.vy == null) this.vy = gy; this.vy = lerp(this.vy, gy, 1 - Math.exp(-dt * 16)); const slope = Math.sin(-(view.rx || 0)) * Math.cos(wrap(yaw - view.h)); cam.position.set(view.x - Math.sin(yaw) * back + jx, this.vy + up - slope * back * 0.9 + jy, view.z - Math.cos(yaw) * back); v3.set(view.x + Math.sin(yaw) * 7, this.vy + view.hi * 0.72 + slope * 7, view.z + Math.cos(yaw) * 7); cam.up.set(0, 1, 0); cam.lookAt(v3); fov = (tall ? 70 : 56) + wide * 10.5 + far * 5;
      } else {
        const g = view.g; g.updateMatrixWorld(); const f = kind === 2 ? view.front - 1.75 + (view.id === 'gp' || view.id === 'junior' || view.id === 'cigar' ? -0.35 : 0) : view.front + 0.06, y = kind === 2 ? view.hi * 0.80 + 0.10 : 0.52, d = look ? -1 : 1, z0 = look ? -view.len + view.front - 0.1 : f, pi = kind === 2 ? view.body.rotation.x * 0.7 : 0; cam.up.set(0, 1, 0).applyQuaternion(g.quaternion); cam.position.set(jx * 0.4, (look ? 1.0 : y) + jy * 0.5, z0).applyMatrix4(g.matrixWorld); v3.set(0, (look ? 0.9 : y) - 0.5 + (kind === 2 ? wide * 0.35 : 0) - pi * 12, z0 + 12 * d).applyMatrix4(g.matrixWorld); cam.lookAt(v3); fov = (tall ? 80 : 64) + wide * 7.5 + far * 4; this.yaw = null; this.vy = null;
      }
      this.fov = lerp(this.fov, fov, 1 - Math.exp(-dt * 5)); if (Math.abs(cam.fov - this.fov) > 0.02) { cam.fov = this.fov; cam.updateProjectionMatrix(); } const nr = kind < 2 ? 0.35 : 0.08; if (cam.near !== nr) { cam.near = nr; cam.updateProjectionMatrix(); }
    }
    // a slow turn round a car, for the grid before a race and for the results
    orbit(x, y, z, a, d, h, fov) { const cam = this.cam; cam.up.set(0, 1, 0); cam.position.set(x + Math.sin(a) * d, y + h, z + Math.cos(a) * d); cam.lookAt(x, y + 0.55, z); this.yaw = null; this.vy = null; if (cam.fov !== fov) { this.fov = cam.fov = fov; cam.updateProjectionMatrix(); } }
  }

  /* ---------- things a licence test puts on the road ----------
   * A band across the road at the finish, a red box to stop in, or cones with an arrow on the side to pass. */
  class Props {
    constructor(scene, t, d) {
      this.g = new T.Group(); this.t = t; this.cones = []; scene.add(this.g); const at = (s) => { const i = ((Math.floor(s / t.ds) % t.n) + t.n) % t.n; return i; };
      const band = (s0, s1, lat0, lat1, col, op) => { const pos = [], ix = [], n = Math.max(1, Math.round((s1 - s0) / 1)), k = Math.max(2, Math.ceil(Math.abs(lat1 - lat0) / 1.5)); for (let a = 0; a <= n; a++) for (let b = 0; b <= k; b++) { const s = lerp(s0, s1, a / n), i = at(s), u = (s / t.ds) - Math.floor(s / t.ds), j = (i + 1) % t.n, l = lerp(lat0, lat1, b / k); pos.push(lerp(t.px[i], t.px[j], u) + t.tz[i] * l, t.y(i, u, l) + 0.035, lerp(t.pz[i], t.pz[j], u) - t.tx[i] * l); } for (let a = 0; a < n; a++) for (let b = 0; b < k; b++) { const p = a * (k + 1) + b; ix.push(p, p + 1, p + k + 1, p + 1, p + k + 2, p + k + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color().setRGB(...MK.rgb(col)), transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 2; this.g.add(m); };
      const w = (s) => t.hw[at(s)];
      if (d.kind === 'stop') { const a = d.s1, b = d.s1 + d.len, W = w(a); band(a, b, -W, W, '#e8431f', 0.5); band(a, a + 0.5, -W, W, '#f3efe6', 0.95); band(b - 0.5, b, -W, W, '#f3efe6', 0.95); band(a, b, W - 0.4, W, '#f3efe6', 0.95); band(a, b, -W, -W + 0.4, '#f3efe6', 0.95); }
      else { const W = w(d.s1); for (let r = 0; r < 2; r++) for (let q = 0; q < 10; q++) band(d.s1 + r * 0.8, d.s1 + r * 0.8 + 0.8, -W + q * W / 5, -W + (q + 1) * W / 5, (q + r) & 1 ? '#f3efe6' : '#15171a', 0.95); }
      if (d.cones) {
        const cg = new T.CylinderGeometry(0.05, 0.19, 0.72, 12).translate(0, 0.38, 0), bg = new T.BoxGeometry(0.46, 0.05, 0.46).translate(0, 0.025, 0), rg = new T.CylinderGeometry(0.105, 0.14, 0.17, 12).translate(0, 0.44, 0), om = new T.MeshLambertMaterial({ color: new T.Color().setRGB(...MK.rgb('#e8501a')) }), wm = new T.MeshLambertMaterial({ color: '#f4f1ea' }); this.own = [cg, bg, rg, om, wm];
        for (const [s, k] of d.cones) { const i = at(s), c = new T.Group(); for (const [g, m] of [[cg, om], [bg, om], [rg, wm]]) { const e = new T.Mesh(g, m); e.castShadow = true; c.add(e); } c.position.set(t.px[i], t.y(i, 0, 0), t.pz[i]); this.g.add(c); this.cones.push({ g: c, s, v: null }); this.arrow(i, k); }
      }
    }
    arrow(i, k) { const t = this.t, s = i * t.ds, pos = [], P = (ds, l) => { const j = ((Math.round((s + ds) / t.ds) % t.n) + t.n) % t.n; pos.push(t.px[j] + t.tz[j] * l, t.y(j, 0, l) + 0.04, t.pz[j] - t.tx[j] * l); }; for (const o of [-13, -9, -5]) { P(o, k * 1.0); P(o + 2.2, k * 2.0); P(o + 1, k * 2.0); P(o + 1, k * 2.0); P(o - 0.2, k * 2.0); P(o, k * 1.0); P(o, k * 3.0); P(o + 1, k * 2.0); P(o + 2.2, k * 2.0); P(o, k * 3.0); P(o - 0.2, k * 2.0); P(o + 1, k * 2.0); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color().setRGB(...MK.rgb('#38c172')), side: T.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 2; this.g.add(m); }
    knock(n, vx, vz) { const c = this.cones[n]; if (c && !c.v) c.v = { x: vx * 0.9, z: vz * 0.9, y: 3.2, a: 0, y0: c.g.position.y }; }
    update(dt) { for (const c of this.cones) if (c.v) { const v = c.v, p = c.g.position; v.y -= 9.8 * dt; p.x += v.x * dt; p.z += v.z * dt; p.y += v.y * dt; if (p.y < v.y0 + 0.16) { p.y = v.y0 + 0.16; v.y = Math.abs(v.y) * 0.3; v.x *= 0.86; v.z *= 0.86; } v.a = Math.min(PI / 2, v.a + dt * 9); c.g.rotation.set(v.a, Math.atan2(v.x, v.z), 0, 'YXZ'); } }
    dispose() { if (this.g.parent) this.g.parent.remove(this.g); this.g.traverse((m) => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } }); }
  }

  /* ---------- trackside cameras for the replay ---------- one every so often, on the outside, at about head height or on a stand */
  class Trackside {
    constructor(cam, t) { this.cam = cam; this.t = t; this.k = -1; this.fov = 30; this.at = null; const n = Math.max(6, Math.round(t.L / 210)); this.spots = []; for (let i = 0; i < n; i++) { const j = Math.round((i + 0.5) / n * t.n) % t.n; let k = 0; for (let q = -20; q < 30; q += 5) k += t.k[(j + q + t.n) % t.n]; const side = k > 0 ? -1 : 1, wall = (side > 0 ? t.wl : t.wr)[j], l = side * (wall - 1.0); this.spots.push({ s: j * t.ds, x: t.px[j] + t.tz[j] * l, z: t.pz[j] - t.tx[j] * l, y: t.y(j, 0, side * t.hw[j]) + [1.7, 4.2, 2.4][i % 3] }); } }
    update(v, dist, dt) { const t = this.t, s = ((dist % t.L) + t.L) % t.L; let k = 0, b = 1e9; this.spots.forEach((q, i) => { let d = Math.abs(q.s - (s + 18)); d = Math.min(d, t.L - d); if (d < b) { b = d; k = i; } }); const q = this.spots[k], cam = this.cam, cut = k !== this.k; this.k = k; const d = Math.hypot(v.x - q.x, v.z - q.z), want = clamp(2 * Math.atan(3.4 / Math.max(6, d)) * 180 / PI, 9, 52); this.fov = cut ? want : lerp(this.fov, want, 1 - Math.exp(-dt * 5)); v3.set(v.x, v.y + 0.6, v.z); if (cut || !this.at) this.at = v3.clone(); else this.at.lerp(v3, 1 - Math.exp(-dt * 16)); cam.up.set(0, 1, 0); cam.position.set(q.x, q.y, q.z); cam.lookAt(this.at); if (Math.abs(cam.fov - this.fov) > 0.02 || cam.near !== 0.35) { cam.fov = this.fov; cam.near = 0.35; cam.updateProjectionMatrix(); } }
  }

  /* ---------- the studio ---------- a photographer's cove: pale curved wall, big soft lights overhead, one car */
  class Studio {
    constructor(r, tier) {
      const sc = this.scene = new T.Scene(), paper = '#9a958a'; sc.background = new T.Color().setRGB(...MK.rgb(paper)); this.tier = tier; this.a = 0.72; this.h = 0.95; this.d = 7.2; this.va = 0; this.car = null; this.auto = 1;
      const es = new T.Scene(), add = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); }; const room = new T.Mesh(new T.SphereGeometry(30, 16, 12), new T.MeshBasicMaterial({ color: new T.Color('#8f8a80').multiplyScalar(0.55), side: T.BackSide })); es.add(room); const fl = new T.Mesh(new T.CircleGeometry(28, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#7d776c').multiplyScalar(0.6) })); fl.position.y = -1; es.add(fl);
      add(9, 20, 0.5, 11, 0, '#ffffff', 5.2); add(3, 16, -13, 5, 2, '#eaf2ff', 3.2); add(3, 16, 13, 4, -3, '#fff1dc', 2.6); add(14, 2, 0, 4, 15, '#ffffff', 2.0); const pm = new T.PMREMGenerator(r); this.env = pm.fromScene(es, 0.02).texture; pm.dispose(); es.traverse((m) => { if (m.geometry) { m.geometry.dispose(); m.material.dispose(); } }); sc.environment = this.env;
      const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14 * PI / 2; pts.push([13 + Math.sin(u) * 6, 6 - Math.cos(u) * 6]); } pts.push([19, 26]); const g = new T.LatheGeometry([new T.Vector2(0, 0), ...pts.map((p) => new T.Vector2(p[0], p[1]))], 48); const wall = new T.Mesh(g, new T.MeshLambertMaterial({ color: new T.Color().setRGB(...MK.rgb('#7d786e')), side: T.DoubleSide })); wall.receiveShadow = tier > 0; sc.add(wall);
      const L = this.L = new T.DirectionalLight('#fff6ea', 1.5); L.position.set(3.5, 9, 3); if (tier) { L.castShadow = true; L.shadow.mapSize.set(tier > 1 ? 2048 : 1024, tier > 1 ? 2048 : 1024); Object.assign(L.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 2, far: 18 }); L.shadow.bias = -0.0008; L.shadow.radius = 5; } sc.add(L, new T.HemisphereLight('#ffffff', '#b8ae9c', 0.95));
      const b = this.blob = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: shade(), color: '#1c1712', transparent: true, depthWrite: false, opacity: 0.75 })); b.position.y = 0.012; sc.add(b);
    }
    show(id, paint, no) { const key = [id, no].join(); if (this.key === key && this.car) { if (!FP.carOf(id).race) return this.car.paint(paint); } if (this.car) { const k = this.car.k.key; this.car.dispose(); void k; } this.key = key; const c = this.car = new Car(id, { detail: this.tier ? 2 : 1, size: this.tier > 1 ? 2048 : 1024, paint, no, studio: true }); c.body.position.z -= 0; c.g.position.z = -(c.k.front + c.k.back) / 2 - c.off; this.scene.add(c.g); for (const w of c.w) if (w.front) w.p.rotation.y = 0.32; this.blob.scale.set(c.k.wid * 1.2, 1, c.k.len * 1.12); this.want = clamp(c.k.len * 1.5, 5.6, 8.2); { const b = new T.Box3().setFromObject(c.g); this.ring = [Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, b.max.y]; } trim(new Set([c.k.key])); }
    // room: the free part of the screen [left, top, right, bottom], in pixels. The car is sized and placed to stay inside it whichever way it is turned
    fit(cam, vw, vh, room) {
      if (!room || !this.ring) { if (cam.view && cam.view.enabled) cam.clearViewOffset(); return; } const [x0, y0, x1, y1] = room, w = Math.max(120, x1 - x0), t = Math.max(70, y1 - y0); let bx, by, k;
      const see = () => { cam.updateMatrixWorld(); let l = 1e9, r = -1e9, u = 1e9, d = -1e9; const p = new T.Vector3(); for (let i = 0; i < 32; i++) { const a = i / 16 * PI; p.set(Math.sin(a) * this.ring[0], i % 2 ? this.ring[1] * 0.94 : 0, Math.cos(a) * this.ring[0]).project(cam); const x = (p.x + 1) / 2 * vw, y = (1 - p.y) / 2 * vh; l = Math.min(l, x); r = Math.max(r, x); u = Math.min(u, y); d = Math.max(d, y); } bx = (l + r) / 2; by = (u + d) / 2; k = Math.max((r - l) / w, (d - u) / t, 0.5); };
      cam.clearViewOffset(); see(); const far = clamp(k, 1, 12.4 / cam.position.length()); if (far > 1) { cam.position.multiplyScalar(far); cam.lookAt(0, 0.52, 0); see(); }
      if (k > 1) { cam.fov = 2 * Math.atan(Math.tan(cam.fov * PI / 360) * k) * 180 / PI; cam.updateProjectionMatrix(); see(); } // no further back, the studio wall is there: open the lens instead
      cam.setViewOffset(vw, vh, bx - (x0 + x1) / 2, by - (y0 + y1) / 2, vw, vh);
    }
    drag(dx, dy) { this.a -= dx * 0.008; this.va = -dx * 0.25; this.h = clamp(this.h + dy * 0.01, 0.18, 3.6); this.auto = 0; this.idle = 0; }
    update(cam, dt, tall) { this.idle = (this.idle || 0) + dt; if (this.idle > 4) this.auto = Math.min(1, this.auto + dt * 0.4); this.va *= Math.exp(-dt * 3); this.a += (this.va + this.auto * 0.10) * dt; this.d = lerp(this.d, this.want || 7, 1 - Math.exp(-dt * 5)); const f = tall ? 38 : 30, d = Math.min(12.6, this.d * (tall ? 2.25 : 1.12)); cam.up.set(0, 1, 0); cam.position.set(Math.sin(this.a) * d, 0.35 + this.h, Math.cos(this.a) * d); cam.lookAt(0, 0.52, 0); if (cam.fov !== f || cam.near !== 0.35) { cam.fov = f; cam.near = 0.35; cam.updateProjectionMatrix(); } }
    drop() { if (this.car) { this.car.dispose(); this.car = null; this.key = ''; } }
  }
  window.FPView = { Car, Line, Rig, Studio, Props, Trackside, CAMS, trim, kind, used: (l) => new Set(l.map((c) => c.k.key)) };
})();
