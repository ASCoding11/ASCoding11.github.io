// What Low has to draw (README, Draw-call budget: about 115 calls and 285k triangles). From the repo root:
// NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/draw-check.js [part]
// One part a mission: stands at its start, its goals and beside its guards, looks round in twelve directions through the game's own camera and
// counts. Cars and people come and go, so the limits leave them some room. crowns: every plant and rock in the picture is drawn exactly once;
// whole: nothing in the picture is left out, and drawing first what hides the most (build.js) changes nothing in it; parked: every parked car and
// boat in the picture is drawn, however fast the view turns or zooms.
// Every run looks at the same picture: who is on the street, their clothes, the cars and where they are come from Math.random, so it runs from a
// fixed seed here (SEED=2 node ... for another); the late people are waited for; and the game's clock for "enough work for this frame"
// stands still, so ground that a slow machine puts off to the next frame is there too.
const { ok, page, run } = require('./lib'), CALLS = 150, TRIS = 310000, OVER = 0.12;
const SEED = +process.env.SEED || 1;
const same = async b => {
  const p = await page(b); await p.waitForFunction('window.__late', null, { timeout: 180000 });
  await p.evaluate(seed => { Math.random = RP.M.rng(seed); window.realNow = performance.now.bind(performance); performance.now = () => 0; }, SEED); return p;
};
const look = id => async b => {
  const p = await same(b), r = await p.evaluate(id => {
    const t = __RP__, G = RP.G, out = [], pts = [], S = RP.R.stats; t.start(id); RP._noDraw = true; t.step(40); RP.AI.step = () => {}; RP.Alert.step = () => {}; const P = G.player; P.hp = 1e9;
    pts.push([P.pos.x, P.pos.y, P.pos.z]); RP.missions.list[id].steps.forEach(s => { if (s.at) pts.push([s.at.x, s.at.y || RP.W.terrainH(s.at.x, s.at.z), s.at.z]); }); G.guards.forEach(g => pts.push([g.pos.x + 1.5, g.pos.y, g.pos.z]));
    for (const q of pts) for (let a = 0; a < 12; a++) { const put = () => { P.pos.set(q[0], q[1], q[2]); RP.Cam.yaw = a * Math.PI / 6; RP.Cam.pitch = 0; }; put(); RP._noDraw = true; t.step(3); put(); RP._noDraw = false; const t0 = realNow(); t.step(1); RP.R.renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4)); out.push([S.calls, S.tris, realNow() - t0, q.map(Math.round).join() + ' at ' + a * 30]); }
    const top = k => out.reduce((m, o) => o[k] > m[k] ? o : m), med = k => out.map(o => o[k]).sort((a, b) => a - b)[out.length >> 1]; return { n: out.length, calls: top(0), tris: top(1), over: out.filter(o => o[0] > 115 || o[1] > 285000).length, ms: med(2), mid: med(1) };
  }, id);
  console.log(id + ': ' + r.n + ' views, most calls ' + r.calls[0] + ', most triangles ' + r.tris[1] + ' (middle ' + r.mid + '), over the budget ' + r.over + ', middle frame ' + r.ms.toFixed(1) + ' ms here');
  ok(r.calls[0] <= CALLS, id + ': draw calls', r.calls); ok(r.tris[1] <= TRIS, id + ': triangles', r.tris); ok(r.over <= r.n * OVER, id + ': few views over the budget', r.over);
};
run({
  villa: look('villa'), piazza: look('piazza'), chase: look('chase'), tail: look('tail'), door: look('door'), free: look('free'),
  // every plant and scanned rock in the picture is drawn, once, and the near ones in their finer shapes (flora.js)
  async crowns(b) {
    const p = await same(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, cam = RP.R.camera, F = RP.Flora, bad = [], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), s = new THREE.Sphere(); let seen = 0, near = 0; t.start('free'); RP._noDraw = true; RP.AI.step = () => {};
      for (const [x, z] of [[-146, -4], [0, 16], [640, -16], [644, -30], [630, -60], [1458, -56], [700, -10], [-133, 18], [880, 16]]) for (const a of [0, 2.1, 4.2]) {
        G.player.pos.set(x, RP.W.ground(x, z, 200).y, z); RP.Cam.yaw = a; RP.Cam.pitch = 0; t.step(4); F.stream(cam); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        for (const g of F.G) {
          const at = new Map();   // (two may share a spot, each turned its own way)
          g.mesh.forEach((m, l) => { if (m) for (let i = 0; i < m.count; i++) { const q = i * 16, A = m.instanceMatrix.array, k = [A[q + 12], A[q + 13], A[q + 14], A[q]].join(); if (at.has(k)) bad.push([g.kind, 'twice', k]); at.set(k, l); } });
          for (let i = 0; i < g.n; i++) {
            const o = i * 6, k = g.k[i]; s.center.set(g.r[o], g.r[o + 1] + g.cy * g.r[o + 5], g.r[o + 2]); s.radius = g.rad * k * 0.9; const d = s.center.distanceTo(cam.position) / k; if (d > g.T[3] * 0.93 || !fr.intersectsSphere(s)) continue;
            if (g.back) { const w = i * 9, v = s.center.clone().sub(cam.position); if (v.x * g.m[w + 6] + v.y * g.m[w + 7] + v.z * g.m[w + 8] > 0) continue; }   // (a rock on a slope that faces away may be left out)
            const l = at.get([g.r[o], g.r[o + 1], g.r[o + 2], g.m ? g.m[i * 9] : g.r[o + 3]].join()); seen++; if (l === undefined) bad.push([g.kind, 'missing', x, z, a, d]); else if (d < g.T[1] * 0.9) { near++; if (l > 1) bad.push([g.kind, 'coarse', d, l]); }
          }
        }
      }
      return { n: bad.length, bad: bad.slice(0, 5), seen, near };
    }); ok(!r.n, 'every plant and rock in the picture is there once, the near ones in full', r.bad); ok(r.seen > 5000 && r.near > 100, 'there were enough of them to look at', r); console.log(r.seen + ' plants and rocks looked at, ' + r.near + ' of them near');
  },
  // Low draws its scenery in pieces, only those in the picture (B.low in build.js): the same view with nothing left out must look the same
  async whole(b) {
    const p = await same(b), r = await p.evaluate(() => {
      const t = __RP__, P0 = RP.map.driveLine, cam = RP.R.camera, FP = THREE.Frustum.prototype, cut = FP.intersectsBox, rnd = RP.M.rng(11), gl = RP.R.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, bad = [], other = []; t.start('free'); RP._noDraw = true; t.step(20); RP.AI.step = () => {}; const P = RP.G.player; P.hp = 1e9;
      const draw = () => { RP.B.stream(cam); RP.R.draw(0); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      const differ = (a, c) => { let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - c[k]) + Math.abs(a[k + 1] - c[k + 1]) + Math.abs(a[k + 2] - c[k + 2]) > 12) n++; return n; };
      const first = []; RP.R.scene.traverse(o => { if (o.renderOrder < -1 || o === RP.Sky.dome) first.push(o); });
      for (let i = 0; i < 30; i++) {
        let x, z; if (i % 3 === 2) [x, z] = P0[Math.floor(rnd() * P0.length)]; else for (let k = 0; k < 60; k++) { x = i % 3 ? -200 + rnd() * 380 : 1260 + rnd() * 380; z = -160 + rnd() * 240; if (RP.W.navOk(x, z)) break; }
        P.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1, 1).y, z); RP.Cam.reset(P); RP.Cam.yaw = rnd() * 6.283; RP.Cam.pitch = (rnd() - 0.45) * 0.5; t.step(3); for (let k = 0; k < 8; k++) RP.B.stream(cam);
        const a = draw(); FP.intersectsBox = () => true; const c = draw(); FP.intersectsBox = cut; let n = differ(a, c);
        if (n) bad.push([Math.round(x), Math.round(z), n]); if (i % 3) continue;
        const was = first.map(o => [o.renderOrder, o.material]); first.forEach(o => { if (!o.material.colorWrite) o.material = Object.assign(o.material.clone(), { depthTest: true, depthWrite: false }); o.renderOrder = o === RP.Sky.dome ? -10 : o.isInstancedMesh ? -1 : 0; });   // (no depth laid down beforehand, the walls among all the rest, the sky first)
        const e = draw(); first.forEach((o, k) => { o.renderOrder = was[k][0]; o.material = was[k][1]; }); n = differ(a, e); if (n > w * h * 0.0004) other.push([Math.round(x), Math.round(z), n]);   // (far away two surfaces can lie so close that the order decides: a few dots)
      }
      return { bad, other, first: first.length };
    }); ok(!r.bad.length, 'nothing in the picture is left out', r.bad); ok(!r.other.length && r.first > 4, 'and drawing first what hides the most looks the same as drawing it in any order', [r.first, r.other]);
  },
  // the parked cars' and boats' far shapes are listed again when the view has turned or zoomed a little (Cars.stream): none may be missing from the picture
  async parked(b) {
    const p = await same(b), r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, cam = RP.R.camera, L = RP.Cars.parked(), rnd = RP.M.rng(7), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), s = new THREE.Sphere(), bad = []; let seen = 0, drawn = 0, made = 0; t.start('free'); RP._noDraw = true; t.step(20); RP.AI.step = () => {}; const P = G.player; P.hp = 1e9;
      for (let k = 0; k < 48; k++) {
        const o = L[Math.floor(rnd() * L.length)], a = rnd() * 6.283, d = 12 + rnd() * 70, v = [0.004, 0.03, 0.25, 1.4][k % 4] * (rnd() < 0.5 ? -1 : 1), x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; P.pos.set(x, RP.W.ground(x, z, RP.W.terrainH(x, z) + 1, 1).y, z); RP.Cam.reset(P); RP.Cam.yaw = rnd() * 6.283; RP.Cam.pitch = (rnd() - 0.5) * 0.4; let last = '';
        for (let i = 0; i < 24; i++) {
          RP.Cam.yaw += v; t.press('aim', k % 3 === 0 && i > 8 && i < 16); t.step(1); cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
          L.forEach(c => { if (c.lvl !== 1) return; s.center.set(c.x, c.y + 0.6, c.z); s.radius = 1.6 * c.s; if (!fr.intersectsSphere(s)) return; seen++; if (!(c.i >= 0)) bad.push([c.type, Math.round(c.x), Math.round(c.z), k, i]); });
          const on = L.map(c => c.i >= 0 ? 1 : 0).join(''); if (on !== last) made++; last = on; drawn += on.split('1').length - 1;
        }
      }
      return { n: bad.length, bad: bad.slice(0, 5), seen, drawn, made, all: L.length };
    }); console.log(r.all + ' parked, ' + r.seen + ' times in the picture, ' + r.drawn + ' drawn, lists made ' + r.made); ok(!r.n, 'every parked car and boat in the picture is drawn, however fast the view turns', r.bad); ok(r.seen > 1500, 'there were enough of them to look at', r.seen); ok(r.drawn < r.all * 48 * 24 * 0.5, 'and those out of the picture mostly are not', r.drawn);
  }
});
