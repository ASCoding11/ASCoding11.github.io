/*
 * Traffic cones behind a truck or van that stands double-parked (js/traffic.js, pullover with its hazards on): one at its rear corner, two more
 * behind it towards the next lane, as drivers in New York put them. One draw call, only while there are any.
 * Nobody is seen putting them down, so they come only where the camera isn't looking or from 55 m on, and go only when out of sight again: a truck that
 * drives off while you watch leaves them behind. Whoever drives into one knocks it over; they stop nobody.
 *   RP.Cones.list   the sets: { c: the truck in the traffic, L: [{ x, y, z, tip: how far over }] }
 */
(function () {
  'use strict';
  const T = THREE, V = RP.Vehicles, W = RP.W, MOST = 45, X = RP.Cones = { list: [] }, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  let mesh = null, tick = 0;

  function make() {
    const P = [], N = [], C = [], OR = new T.Color('#e8551a'), WH = new T.Color('#ecebe6'), BK = new T.Color('#141516'), n = 14, R = [[0.13, 0.03], [0.098, 0.27], [0.078, 0.42], [0.066, 0.5], [0.052, 0.61], [0.028, 0.71]], col = [OR, WH, OR, WH, OR];
    const quad = (a, b, c, d, k, n1, n2) => { [a, b, c, a, c, d].forEach((p, i) => { P.push(...p); N.push(...(i === 0 || i === 3 || i === 5 ? n1 : n2)); C.push(k.r, k.g, k.b); }); };
    for (let j = 0; j < R.length; j++) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = R[j], r = R[j + 1] || [0.0, 0.712], s = [Math.sin(a), Math.cos(a)], t = [Math.sin(b), Math.cos(b)], up = R[j + 1] ? 0.15 : 1;
      quad([s[0] * p[0], p[1], s[1] * p[0]], [t[0] * p[0], p[1], t[1] * p[0]], [t[0] * r[0], r[1], t[1] * r[0]], [s[0] * r[0], r[1], s[1] * r[0]], col[j] || OR, [s[0], up, s[1]], [t[0], up, t[1]]);
    }
    const h = 0.18, t = 0.03; quad([-h, t, h], [h, t, h], [h, t, -h], [-h, t, -h], BK, [0, 1, 0], [0, 1, 0]); quad([-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h], BK, [0, -1, 0], [0, -1, 0]);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(d => { const u = [d[1], -d[0]], f = (a, y) => [d[0] * h + u[0] * h * a, y, d[1] * h + u[1] * h * a]; quad(f(-1, 0), f(1, 0), f(1, t), f(-1, t), BK, [d[0], 0, d[1]], [d[0], 0, d[1]]); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), MOST); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; RP.R.scene.add(mesh);
  }
  const seen = (x, y, z, d) => d < 55 && RP.Traffic.sees(x, y + 0.4, z);
  function put(c) {   // o: metres to the left of its middle, b: metres behind its bumper
    const v = c.v, s = Math.sin(v.yaw), k = Math.cos(v.yaw), hl = v.ty.len / 2 - (v.ty.oz || 0), hw = v.ty.wid / 2, r = RP.M.rng(1 + Math.abs(Math.round(v.pos.x * 7 + v.pos.z * 13)));
    const L = [[hw + 0.15, 0.5], [hw - 0.25, 2.1], [hw - 0.95, 3.7]].map(a => { const o = a[0] + (r() - 0.5) * 0.25, b = -(hl + a[1] + (r() - 0.5) * 0.5), x = v.pos.x + o * k + b * s, z = v.pos.z - o * s + b * k; return { x: x, y: W.ground(x, z, v.pos.y + 1).y, z: z, yaw: r() * 6, tip: 0, vx: 0, vz: 0, vy: 0, w: 0 }; });
    const cam = RP.R.camera.position; if (L.some(p => seen(p.x, p.y, p.z, Math.hypot(p.x - cam.x, p.z - cam.z)))) return; X.list.push({ c: c, L: L });
  }
  function knock(p, v, dt) {
    const dx = p.x - v.pos.x, dz = p.z - v.pos.z, s = Math.sin(v.yaw), k = Math.cos(v.yaw), f = dx * s + dz * k - (v.ty.oz || 0), l = dx * k - dz * s, sp = Math.hypot(v.vx, v.vz); if (Math.abs(f) > v.ty.len / 2 + 0.14 || Math.abs(l) > v.ty.wid / 2 + 0.14 || Math.abs(p.y - v.pos.y) > 2 || sp < 0.3) return;
    p.vx = v.vx * 1.05 + k * Math.sign(l) * sp * 0.25; p.vz = v.vz * 1.05 - s * Math.sign(l) * sp * 0.25; if (!p.tip && sp > 1) { p.vy = Math.min(3, sp * 0.18); if (RP.Audio && RP.Audio.impact) RP.Audio.impact('cloth', at.set(p.x, p.y, p.z), 0.8); } if (sp > 1) p.w = Math.min(9, 2 + sp * 0.5);
  }
  RP.sys.add('cones', { order: 35.1, clear: function () { X.list.length = 0; if (mesh) { mesh.count = 0; mesh.visible = false; } }, frame: function (dt) {
    const cam = RP.R.camera.position; if (--tick < 0 && RP.Traffic && RP.Traffic.cars) {
      tick = 20; for (const c of RP.Traffic.cars) if (c.van && c.task && c.task.on && c.task.warn && c.task.t > 8 && !c.v.dead && X.list.length < MOST / 3 && Math.hypot(c.x - cam.x, c.z - cam.z) < 140 && !X.list.some(S => S.c === c)) put(c);
      for (let i = X.list.length - 1; i >= 0; i--) { const S = X.list[i], there = S.c.task && S.c.task.on && RP.Traffic.cars.indexOf(S.c) >= 0; S.L = S.L.filter(p => { const d = Math.hypot(p.x - cam.x, p.z - cam.z); return d < 170 && (there || seen(p.x, p.y, p.z, d)); }); if (!S.L.length) X.list.splice(i, 1); }
    }
    if (!X.list.length) { if (mesh && mesh.visible) mesh.visible = false; return; } if (!mesh) make(); mesh.visible = true; dt = Math.min(dt, 0.05); let n = 0;
    for (const S of X.list) for (const p of S.L) {
      if (dt > 0) {
        for (const v of V.list) if (v !== S.c.v && Math.abs(v.pos.x - p.x) < 8 && Math.abs(v.pos.z - p.z) < 8) knock(p, v, dt);
        const sp = Math.hypot(p.vx, p.vz); if (sp > 0.02 || p.vy) { p.x += p.vx * dt; p.z += p.vz * dt; const g = W.ground(p.x, p.z, p.y + 0.6).y; p.y += p.vy * dt; p.vy -= 9.8 * dt; if (p.y <= g) { p.y = g; p.vy = p.vy < -1.2 ? -p.vy * 0.3 : 0; const k = Math.max(0, 1 - 5 * dt / Math.max(0.3, sp)); p.vx *= k; p.vz *= k; } if (sp > 0.5) p.yaw = RP.M.dampAngle(p.yaw, Math.atan2(p.vx, p.vz), 6, dt); }
        else if (p.tip && tick % 5 === 0 && W.ground(p.x, p.z, p.y + 0.3).y < p.y - 0.05) p.vy = -0.01;   // (it lay on a car that has driven off)
        if (p.w) { p.tip = Math.min(1.44, p.tip + p.w * dt); if (p.tip >= 1.44) p.w = 0; }
      }
      // (it lies on the edge of its foot and its point)
      e.set(p.tip, p.yaw, 0); m4.compose(at.set(p.x, p.y + Math.sin(p.tip) * 0.18, p.z), q.setFromEuler(e), one); mesh.setMatrixAt(n++, m4);
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
  } });
})();
