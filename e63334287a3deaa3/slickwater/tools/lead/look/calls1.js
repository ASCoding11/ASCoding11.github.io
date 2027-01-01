// what one place costs on Low, by name of the mesh (run through tests/play.js): AT="x,z,yaw;..." 
const AT = (process.env.AT || '1330,4600,0').split(';').map(s => s.split(',').map(Number));
await ev(async () => { await __RP__.start('new'); return 1; });
for (const a of AT) {
  await ev(async a => { await __RP__.go(a[0], a[1], a[2]); return 1; }, a); await ev(async () => { for (let i = 0; i < 10; i++) { __RP__.sim(30); await new Promise(r => setTimeout(r, 900)); } return 1; });
  const r = await ev(async () => {
    const R = RP.R, cam = R.camera, m = {}; let old = R.renderer.renderBufferDirect.bind(R.renderer), sum = 0, calls = 0;
    R.renderer.renderBufferDirect = function (c, s, g, mat, o, gr) { const t0 = R.renderer.info.render.triangles, c0 = R.renderer.info.render.calls; old(c, s, g, mat, o, gr); const d = R.renderer.info.render.triangles - t0, dc = R.renderer.info.render.calls - c0; let p = o, n = o.name || ''; while (!n && p.parent) { p = p.parent; n = p.name || ''; } if (o.name === 'landmarks first') n = 'FIRST ' + (o.parent.name || 'detail') + '~' + Math.round(o.parent.geometry.boundingBox.distanceToPoint(cam.position)) + 'm'; if (o.type === 'Mesh' && !o.name) n = 'Mesh ' + (o.parent && o.parent.name || '') + ' ' + (o.material.name || o.material.type) + (o.isInstancedMesh ? ' x' + o.count : ''); n = (n || o.type).replace(/[-\d_]+/g, '#') + (c !== cam ? ' (other camera)' : ''); (m[n] = m[n] || [0, 0]); m[n][0] += d; m[n][1] += dc; sum += d; calls += dc; };
    __RP__.step(1); R.renderer.renderBufferDirect = old;
    return { sum: Math.round(sum / 1000), calls, by: Object.entries(m).filter(e => e[1][0]).sort((x, y) => y[1][1] - x[1][1]).slice(0, 26).map(e => e[0] + ' ' + Math.round(e[1][0] / 1000) + 'k/' + e[1][1]).join(' | ') };
  });
  log(a.join(','), r.sum + 'k', r.calls + ' calls', '|', r.by);
}
ok(true, 'done');
