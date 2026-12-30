// No body draws a pixel that is not a number: the glow would make a burning white ball of it (a triangle without any width in its picture did that once, at
// the nape). Every body, near, middle and far, head and shoulders from eight sides and from above:  node tests/play.js tests/nan-check.js   (ONLY=nyf15,nym12)
await ev(async () => { await __RP__.start('new'); RP.Sharp.off(); });
const all = await ev(() => Object.keys(RP.Chars.BODIES).filter(n => RP.Chars.BODIES[n].own && RP.Chars.BODIES[n].ny || RP.Chars.BODIES[n].job)), names = process.env.ONLY ? process.env.ONLY.split(',') : all, bad = [];
for (let i = 0; i < names.length; i += 6) {
  const r = await ev(async names => {
    for (let k = 0; k < 600 && !names.every(n => RP.Chars.template(n)); k++) await new Promise(f => setTimeout(f, 60));
    const T = THREE, R = RP.R, W = 900, H = 300, S = window.__S || (window.__S = new T.Scene()), out = [], px = new Float32Array(W * H * 4), rt = window.__RT || (window.__RT = new T.WebGLRenderTarget(W, H, { type: T.FloatType }));
    if (!S.children.length) { const s = new T.DirectionalLight('#fff', 2); s.position.set(3, 5, 4); S.add(s, new T.HemisphereLight('#cde', '#876', 1)); S.environment = R.scene.environment; }
    const A = names.map((n, j) => { const a = RP.Chars.spawn('guest', { body: n, tint: 'none', plain: true }); a.root.position.set((j - (names.length - 1) / 2) * 0.62, 0, 0); S.add(a.root); a.drive({ speed: 0 }); for (let k = 0; k < 3; k++) a.update(1 / 60); return a; }), C = new T.PerspectiveCamera(22, W / H, 0.1, 60), rr = R.renderer || R.gl;
    for (const lod of [0, 1, 2]) for (const up of [0.1, 1.4]) for (let y = 0; y < 8; y++) {
      A.forEach(a => { a.lodLevel = lod; RP.Chars.show(a.meshes, lod); a.root.rotation.y = y * Math.PI / 4 + 0.2; }); C.position.set(0, 1.55 + up, 3.4); C.lookAt(0, 1.5, 0); S.updateMatrixWorld(true); C.updateMatrixWorld();
      const was = rr.getRenderTarget(); rr.setRenderTarget(rt); rr.clear(); rr.render(S, C); rr.readRenderTargetPixels(rt, 0, 0, W, H, px); rr.setRenderTarget(was);
      let n = 0; const c = {}; let lit = 0; for (let i = 0; i < px.length; i += 4) { const s = px[i] + px[i + 1] + px[i + 2]; if (s > 0) lit++; if (!isFinite(s) || s > 60) { const x = i / 4 % W, u = (x / W - 0.5) * 2 * Math.tan(11 * Math.PI / 180) * W / H * 3.4, j = Math.max(0, Math.min(names.length - 1, Math.round(u / 0.62 + (names.length - 1) / 2))); c[names[j]] = (c[names[j]] || 0) + 1; n++; } }
      if (n) out.push([lod, y, up, c]); if (!lit) out.push(['nothing drawn', lod, y]);
    }
    A.forEach(a => { a.root.removeFromParent(); if (a.dispose) a.dispose(); }); return out; }, names.slice(i, i + 6));
  if (r.length) { bad.push(...r); log(JSON.stringify(r.slice(0, 6))); }
}
// the far shapes (js/crowd.js): there is room for every one of them, and each of their points knows which way it faces
const far = await ev(async () => { await RP.Chars.loadLate(); RP._noDraw = true; for (let k = 0; k < 260; k++) { __RP__.step(4); await new Promise(f => setTimeout(f, 10)); } RP._noDraw = false;
  const m = RP.R.scene.getObjectByName('crowd'), N = m.geometry.attributes.normal, out = []; m._geometryInfo.forEach((q, id) => { let z = 0; for (let i = q.vertexStart; i < q.vertexStart + q.vertexCount; i++) if (!(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) z++; if (z) out.push((id >> 2) + ' shape ' + id % 4 + ': ' + z); });
  return { n: m._geometryInfo.length / 4, full: [m._nextVertexStart / N.count, m._nextIndexStart / m.geometry.index.count].map(v => Math.round(v * 100)), out }; });
log(far.n + ' bodies have far shapes, the buffer is full to', far.full.join(' and '), '%', far.out.join(', ')); ok('every point of the far shapes faces somewhere', far.n > 45 && !far.out.length); ok('room for every body', far.full.every(v => v <= 100));
log(bad.length + ' views of ' + names.length + ' bodies'); ok('every pixel of every body is a number', !bad.length);
