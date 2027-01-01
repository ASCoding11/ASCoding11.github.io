/*
 * The wedding car's eleven tin cans (mission 3): each hangs on its own string, trails, hops and swings out in a bend, and drops off and rolls
 * to a stop when the mission has one less. Two draw calls, and only while a wedding car or a lost can is near.
 *   RP.Cans.left(v)   how many still hang on this car
 */
(function () {
  'use strict';
  const T = THREE, V = RP.Vehicles, W = RP.W, N = 11, R = 0.034, STAY = 60, NEAR = 70, K = RP.Cans = {};
  let mesh = null, lines = null, sets = [], clang = 0;
  const m4 = new T.Matrix4(), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), dir = new T.Vector3(), one = new T.Vector3(1, 1, 1), at = new T.Vector3();

  K.left = function (v) { const mm = RP.Story && RP.Story.now; if (mm && mm.cars && mm.cars.limo === v && mm.cans != null) v.tins = Math.max(0, Math.min(N, mm.cans)); return v.tins == null ? N : v.tins; };

  function make() {
    const g = new T.CylinderGeometry(R, R, 0.10, 12); g.rotateZ(Math.PI / 2); const most = N * 3;
    mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.75, roughness: 0.38 }), most); mesh.frustumCulled = false; mesh.count = 0; mesh.castShadow = true;
    const steel = new T.Color(0xc3c6c8), red = new T.Color(0xb3261e); for (let i = 0; i < most; i++) mesh.setColorAt(i, i % N % 3 ? steel : red);
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(most * 6), 3)); lines = new T.LineSegments(b, new T.LineBasicMaterial({ color: 0xd8d5cc })); lines.frustumCulled = false;
    RP.R.scene.add(mesh); RP.R.scene.add(lines);
  }
  function hook(v, c) { const a = v.ryaw == null ? v.yaw : v.ryaw, P = v.rpos || v.pos, z = v.ty.oz - v.ty.len / 2 + 0.04, s = Math.sin(a), k = Math.cos(a); return at.set(P.x + c.x * k + z * s, P.y + 0.33, P.z - c.x * s + z * k); }
  function hang(v) {
    const S = { v: v, L: [] }, a = v.yaw; for (let i = 0; i < N; i++) { const c = { x: (i - 5) * 0.069, l: 0.52 + (i * 7 % 5) * 0.16, r: RP.M.rng(31 + i), on: true, t: 0, roll: i, vx: 0, vy: 0, vz: 0, a: a + (i * 0.9 % 1 - 0.5) }; const h = hook(v, c), f = a + (i - 5) * 0.045; c.px = h.x - Math.sin(f) * (c.l - 0.1); c.pz = h.z - Math.cos(f) * (c.l - 0.1); c.py = h.y - 0.33 + R; S.L.push(c); }
    sets.push(S); return S;
  }
  function move(S, c, dt) {
    const g = W.ground(c.px, c.pz, c.py + 0.5).y + R; c.vy -= 9.8 * dt; c.px += c.vx * dt; c.py += c.vy * dt; c.pz += c.vz * dt; let v = Math.hypot(c.vx, c.vz);
    if (c.py <= g) { c.py = g; if (c.vy < -0.5 && v > 1) clang = 1; c.vy = c.vy < -0.4 ? -c.vy * 0.35 : 0; const k = Math.exp(-dt * (c.on ? 3 : 0.9)); c.vx *= k; c.vz *= k; if (v > 2.5 && c.r() < dt * 7) c.vy += 0.4 + c.r() * Math.min(2.2, v * 0.11); c.roll += v * dt / R * (c.on ? 0.25 : 1); }
    if (c.on) {   // the string: never longer than it is
      const h = hook(S.v, c), dx = c.px - h.x, dy = c.py - h.y, dz = c.pz - h.z, d = Math.hypot(dx, dy, dz); if (d > c.l) { const e = (d - c.l) / d, x = c.px, z = c.pz; c.px -= dx * e; c.py = Math.max(g, c.py - dy * e); c.pz -= dz * e; c.vx += (c.px - x) / dt * 0.9; c.vz += (c.pz - z) / dt * 0.9; const s = Math.hypot(c.vx, c.vz); if (s > 60) { c.vx *= 60 / s; c.vz *= 60 / s; } }
      if (d > 6) { c.px = h.x; c.pz = h.z; c.vx = c.vy = c.vz = 0; }
      if (d > 0.1) c.a = RP.M.dampAngle(c.a, Math.atan2(-dx, -dz), 9, dt);
    } else { c.t += dt; if (v > 0.2) c.a = RP.M.dampAngle(c.a, Math.atan2(c.vx, c.vz), 5, dt); }
  }
  function clear() { sets.length = 0; if (mesh) { mesh.count = 0; lines.geometry.setDrawRange(0, 0); mesh.visible = lines.visible = false; } }
  RP.sys.add('cans', { order: 35, clear: clear, frame: function (dt) {
    const cam = RP.R.camera.position; for (const v of V.list) if (v.type === 'weddingCar' && sets.length < 3 && !sets.some(S => S.v === v) && v.pos.distanceTo(cam) < NEAR) hang(v);
    if (!sets.length) { if (mesh && mesh.visible) clear(); return; } if (!mesh) make(); mesh.visible = lines.visible = true; clang = 0;
    dt = Math.min(dt, 0.1); const n = Math.max(1, Math.ceil(dt / 0.012)), P = lines.geometry.attributes.position; let k = 0, l = 0, loud = null;
    for (let j = sets.length - 1; j >= 0; j--) {
      const S = sets[j], gone = V.list.indexOf(S.v) < 0; let left = gone ? 0 : K.left(S.v); for (const c of S.L) { if (c.on && left-- <= 0) { c.on = false; c.vy += 0.8; c.vx += (c.r() - 0.5) * 1.6; c.vz += (c.r() - 0.5) * 1.6; } if (dt > 0) for (let i = 0; i < n; i++) move(S, c, dt / n); }
      if (gone || !S.L.some(c => c.on)) S.L = S.L.filter(c => c.t < STAY && Math.hypot(c.px - cam.x, c.pz - cam.z) < NEAR * 2); if (!S.L.length && gone || !gone && S.v.pos.distanceTo(cam) > NEAR * 2) { sets.splice(j, 1); continue; }
      for (const c of S.L) { q.setFromAxisAngle(dir.set(0, 1, 0), c.a); m4.compose(at.set(c.px, c.py, c.pz), q.multiply(new T.Quaternion().setFromAxisAngle(X, c.roll)), one); mesh.setMatrixAt(k++, m4); if (c.on) { const h = hook(S.v, c); P.setXYZ(l++, h.x, h.y, h.z); P.setXYZ(l++, c.px, c.py, c.pz); } } if (clang && !loud) loud = S;
    }
    mesh.count = k; mesh.instanceMatrix.needsUpdate = true; lines.geometry.setDrawRange(0, l); P.needsUpdate = true;
    K.t = (K.t || 0) - dt; if (loud && loud.L[0] && K.t <= 0 && RP.Audio) { K.t = 0.09; const c = loud.L[0]; RP.Audio.mech('brass', at.set(c.px, c.py, c.pz)); }
  } });
})();
