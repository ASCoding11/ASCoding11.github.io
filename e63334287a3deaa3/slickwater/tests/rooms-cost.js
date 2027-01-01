// What each room costs: draw calls and triangles from the worst of its places, looking four ways, with the room drawn and not drawn.   Q=low node tests/play.js tests/rooms-cost.js   (ONLY=jewel,bank). On Low the aim is 60 000 triangles; the jeweller and the hardware store may have 64 000
const ONLY = (process.env.ONLY || 'auction,jewel,bank,garage,seaport,hardware,deli,diner,brownstone,precinct,law,records,pier').split(','), LOW = process.env.Q === 'low';
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); const p = RP.G.player; if (p.vehicle) RP.Vehicles.exit(p); RP.Clock.set(13); });
for (const id of ONLY) {
  const a = await ev(async id => {
    const r = RP.Rooms.all[id], p = RP.G.player, I = RP.R.renderer.info; await RP.Game.go({ x: r.x - r.s * 3, y: 0.15, z: r.z - r.c * 3, yaw: r.yaw }); for (let i = 0; i < 900 && (r.st !== 'in' || i < 30); i++) { __RP__.step(i % 8 ? 0.03 : 1); await new Promise(f => setTimeout(f, 15)); } if (r.st !== 'in') return { st: r.st, why: r.why };
    let W = { calls: 0, tris: 0 }; let ns = Object.keys(r.points).filter(n => r.points[n].kind === 'stand'); if (!ns.length) ns = Object.keys(r.points); const pick = ns.filter((n, i) => i % Math.ceil(ns.length / 6) === 0), P = RP.R.camera.projectionMatrix;
    for (const n of pick) for (let q = 0; q < 4; q++) { const o = r.points[n]; p.pos.set(o.x, o.y, o.z); p.yaw = RP.Cam.yaw = r.yaw + q * Math.PI / 2; if (RP.Cam.reset) RP.Cam.reset(p); __RP__.sim(2); __RP__.step(0.03); __RP__.step(0.03);
      const M = r.meshes, F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(P, RP.R.camera.matrixWorldInverse)), S = new THREE.Sphere(); let c = 0, t = 0;
      if (r.root.visible) M.forEach(m => { let v = m.visible, g = m; while ((g = g.parent) && g !== RP.R.scene) v = v && g.visible; if (!v || !m.material.colorWrite) return; if (m.frustumCulled && !F.intersectsSphere(S.copy(m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere)).applyMatrix4(m.matrixWorld))) return; const k = m.geometry.drawRange.count, n = Math.min(m.geometry.index.count, k); if (!n) return; c++; t += n / 3; });
      if (c > W.calls) { W.calls = c; W.at = n + q; } W.tris = Math.max(W.tris, Math.round(t)); W.all = Math.max(W.all || 0, I.render.calls); }
    const o = r.points[pick[0]]; p.pos.set(o.x, o.y, o.z); p.yaw = RP.Cam.yaw = o.yaw; if (RP.Cam.reset) RP.Cam.reset(p); __RP__.sim(8); __RP__.step(1); return W; }, id);
  log(id + ' ' + JSON.stringify(a)); await shot('cost_' + (LOW ? 'low_' : '') + id); ok(id + ' within budget', a.calls <= 40 && a.tris <= (LOW ? 64000 : 151000));
}
