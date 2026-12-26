// A room is only drawn while it is in the picture, and always then: from inside, from its street and from round it, the picture with the culling on must be the picture
// with it off, and rooms behind you cost nothing (Q=low W=480 H=270 node tests/play.js tests/rooms-seen.js; ONLY=diner,bank)
await ev(async () => { await __RP__.start('new'); __RP__.step(3); if (RP.Run.cur) RP.Run.quit(); });
const ids = (process.env.ONLY || 'diner,bank,jewel,gallery,museum,subway').split(',');
for (const id of ids) {
  const r = await ev(async id => {
    const R = RP.R, r = RP.Rooms.all[id], gl = R.renderer.getContext(); if (id === 'subway') { await __RP__.go(172, 866, 3.14); const w = RP.Subway.way(RP.G.player.pos, 60); if (!w) return { none: 'no way down' }; await RP.Subway.down(w); }
    else { for (let i = 0; i < 400 && !r.set; i++) { __RP__.sim(6); await new Promise(f => setTimeout(f, 20)); } const a = r.at(0, 0, -7); await __RP__.go(a.x, a.z, r.yaw); }
    for (let i = 0; i < 900 && r.st !== 'in'; i++) { __RP__.sim(6); await new Promise(f => setTimeout(f, 30)); } if (r.st !== 'in') return { none: r.st + ' ' + (r.why || '') };
    __RP__.sim(30); RP.G.paused = true; const base = r.meshes.filter(m => m.parent === r.root && m.geometry.boundingSphere && m.geometry.attributes.aP), n = { views: 0, off: 0, drawn: 0, saved: 0, flat: 0, bad: [] }, c = R.camera, C = r.sphere.center, mid = r.at(C.x, 0, C.z);
    const shoot = on => { RP.Rooms.cull = on; base.forEach(m => { m.frustumCulled = on; }); R.renderer.info.autoReset = false; R.renderer.info.reset(); R.renderer.setRenderTarget(null); R.renderer.render(R.scene, c); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); const t = R.renderer.info.render.triangles; R.renderer.info.autoReset = true; return { b, t }; };
    const z0 = r.bbox.min.z, eye = r.at(r.fronts[0].x, 0, Math.max(z0, 0) + 1.2), out = r.at(r.fronts[0].x, 0, z0 - 6), far = r.at(9, 0, z0 - 25);   // (some have their origin at the door, some in the middle)
    for (const [who, q] of [['inside', eye], ['its street', out], ['down the street', far]]) for (let k = 0; k < 8; k++) {
      const y = r.fl + 1.6, a = k * Math.PI / 4 + 0.2; c.position.set(q.x, y, q.z); c.up.set(0, 1, 0); c.lookAt(q.x + Math.sin(a), y + (k % 2 ? 0.15 : -0.1), q.z + Math.cos(a)); c.updateMatrixWorld(true); const A = shoot(false), B = shoot(true); let d = 0; for (let i = 0; i < A.b.length; i += 4) if (Math.abs(A.b[i] - B.b[i]) > 3 || Math.abs(A.b[i + 1] - B.b[i + 1]) > 3) d++;
      const seen = new Set(); for (let i = 0; i < A.b.length; i += 404) seen.add(A.b[i] >> 3 << 10 | A.b[i + 1] >> 3 << 5 | A.b[i + 2] >> 3); if (seen.size < 8) n.flat++;   // (two empty pictures are alike as well)
      n.views++; if (B.t < A.t) { n.off++; n.saved = Math.max(n.saved, A.t - B.t); } if (d > 2) n.bad.push(who + ' ' + k * 45 + '°: ' + d + ' pixels');
    }
    RP.Rooms.cull = true; base.forEach(m => { m.frustumCulled = true; }); RP.G.paused = false; return n;
  }, id);
  if (r.none) { ok(id + ': stands (' + r.none + ')', false); continue; } log(id, JSON.stringify(r)); ok(id + ': the same picture with and without', !r.bad.length); ok(id + ': there is something in the pictures', r.flat < 4); ok(id + ': left out when you look away', r.off > 0);
}
ok('no errors', (await ev(() => RP.sys.errors.length)) === 0);
