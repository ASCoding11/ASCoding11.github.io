// What a view is made of: triangles and draw calls by mesh, seen and in the shadow passes (AT="812,2446,180;36,-1773,0" node tests/play.js tests/weigh.js)
// each place: x, z, and the way one looks in degrees (0 downtown, 90 east, 180 uptown)
await ev(async () => { await __RP__.start('new'); __RP__.sim(30); if (RP.Run.cur) RP.Run.quit(); });
for (const s of (process.env.AT || '812,2446,180;36,-1773,0').split(';')) {
  const [x, z, d] = s.split(',').map(Number), r = await ev(async ([x, z, yaw]) => {
    await __RP__.go(x, z, yaw); // (the city comes in piece by piece: wait until the count has stood still, or it weighs half a view)
    const R = RP.R.renderer; let last = 0, still = 0, t0 = performance.now(); while (still < 6 && performance.now() - t0 < 150000) { __RP__.sim(6); await new Promise(f => setTimeout(f, 700)); const c = R.info.render.triangles; still = !RP.Parks.busy && !(RP.City.missing) && Math.abs(c - last) < last * 0.02 ? still + 1 : 0; last = c; }
    // (what stands wholly behind the houses is known after a second of looking round, js/city/hidden.js; here hardly a picture is drawn, so it is asked by hand)
    const H = RP.Hidden; if (H) { let same = 0, g = -1; for (let i = 0; i < 6000 && same < 40; i++) { const c = RP.R.camera.matrixWorld.elements; H.frame(c[12], c[13], c[14], 1 / 30); same = H.valid && H.gen === g ? same + 1 : 0; g = H.gen; if (i % 200 === 199) await new Promise(f => setTimeout(f, 0)); } __RP__.step(20); __RP__.step(1); }
    const took = [still >= 6, Math.round((performance.now() - t0) / 1000)], old = R.renderBufferDirect, T = {}; let on = true;
    R.renderBufferDirect = function (cam, scene, g, m, o, group) {
      const q = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0, dr = g.drawRange; let n = Math.min(q, dr.count === Infinity ? q : dr.count); if (group) n = Math.min(n, group.count); n /= 3;
      if (g.isInstancedBufferGeometry) n *= g.instanceCount === Infinity ? 1 : g.instanceCount; else if (o.isInstancedMesh) n *= o.count; if (o.isBatchedMesh) { n = 0; for (let i = 0; i < o._multiDrawCount; i++) n += o._multiDrawCounts[i] / 3; }
      if (on) { const k = (o.name || m.name || o.type).replace(/[\d_, -]+$/, ''), a = T[k] = T[k] || [0, 0, 0, 0], w = cam.isOrthographicCamera ? 2 : 0; a[w] += n; a[w + 1]++; } return old.apply(this, arguments);
    };
    const f = R.info.render.frame; for (let i = 0; i < 400 && R.info.render.frame < f + 1; i++) await new Promise(f => setTimeout(f, 20)); for (const k in T) delete T[k];
    const a = R.info.autoReset; R.info.autoReset = false; R.info.reset(); R.shadowMap.needsUpdate = true; R.render(RP.R.scene, RP.R.camera); on = false; const I = [R.info.render.triangles, R.info.render.calls]; R.info.autoReset = a; R.renderBufferDirect = old; return { I, T, took };
  }, [x, z, d * Math.PI / 180]);
  const L = Object.entries(r.T).sort((a, b) => b[1][0] + b[1][2] - a[1][0] - a[1][2]), k = v => Math.round(v / 1000) + 'k', t = L.reduce((q, e) => q.map((v, i) => v + e[1][i]), [0, 0, 0, 0]);
  log('\n== ' + s, r.took[0] ? 'settled after' : 'NOT SETTLED after', r.took[1] + ' s |', 'drawn', k(r.I[0]), 'calls', r.I[1], '| seen', k(t[0]), t[1], '| shadows', k(t[2]), t[3]); L.slice(0, 22).forEach(e => log('  ' + e[0].padEnd(24), 'seen', k(e[1][0]).padStart(5), String(e[1][1]).padStart(4), '  shadows', k(e[1][2]).padStart(5), String(e[1][3]).padStart(4)));
}
