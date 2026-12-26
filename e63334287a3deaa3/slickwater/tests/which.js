// Which mesh draws the dot (px, py) of a view? What hangs in the air, what flickers, whose is it:
//   PORT=8971 AT="x,y,z,yaw,pitch" PX="200,250;80,120" W=960 H=600 NODE_PATH=$(npm root -g) node tests/which.js      (yaw as in tests/tour.json; it hides one mesh after the other)
const { chromium } = require('playwright'); const E = process.env, [x, y, z, yaw, pitch] = E.AT.split(',').map(Number), W = +(E.W || 960), H = +(E.H || 600);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`http://localhost:${E.PORT}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=${E.Q || 'medium'}&reach=420&h=14&x=${x}&y=${y}&z=${z}&yaw=${yaw}&pitch=${pitch}`); await p.waitForFunction('window.__ready', null, { timeout: 300000 });
  await p.waitForTimeout(3000);
  const r = await p.evaluate(async ([PX, W, H]) => {
    const R = RP.R, S = R.scene, C = R.camera, g = R.renderer || R.gl || R.r, w = 240, h = 150, t = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(4), list = [], out = [];
    const px = PX.map((q) => [Math.round(q[0] / W * w), h - 1 - Math.round(q[1] / H * h)]);
    const shot = () => { g.setRenderTarget(t); g.clear(); g.render(S, C); const o = px.map((q) => { g.readRenderTargetPixels(t, q[0], q[1], 1, 1, buf); return [buf[0], buf[1], buf[2]]; }); g.setRenderTarget(null); return o; };
    S.traverseVisible((o) => { if (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) list.push(o); });
    const base = shot(); out.push('meshes ' + list.length + ' base ' + JSON.stringify(base));
    for (const o of list) { o.visible = false; const a = shot(); o.visible = true; a.forEach((c, i) => { const d = Math.abs(c[0] - base[i][0]) + Math.abs(c[1] - base[i][1]) + Math.abs(c[2] - base[i][2]); if (d > 12) { let n = [], q = o; while (q && q !== S) { n.unshift(q.name || q.type); q = q.parent; } out.push('px ' + i + ' ' + n.join('/') + ' mat ' + (o.material && (o.material.name || o.material.type)) + ' now ' + c + ' attrs ' + Object.keys(o.geometry.attributes).join(',') + ' ud ' + Object.keys(o.userData || {}).join(',')); } }); }
    return out;
  }, [E.PX.split(';').map((s) => s.split(',').map(Number)), W, H]);
  console.log(r.join('\n')); await b.close();
})();
