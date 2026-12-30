/* The cars' looks: node e63334287a3deaa3/boostball/tests/cars.js  (GAME=<folder> tests another copy of the site)
   All fifteen bodies, built and drawn by the game itself, then measured: nothing here compares pictures by eye. Looks
   only; how a car drives and what the ball hits is in the other tests, and the one hit box is the same for every body. */
'use strict';
const { start, check, done } = require('./lib.js');
const list = (o) => Object.keys(o).map((k) => k + ' ' + o[k]).join(', ');
// triangles of each body (with its four wheels) as they were before these fixes, to keep the cost the same
const TRIS = [11640, 11640, 11604, 9968, 11236, 11504, 9400, 11232, 9556, 11464, 9488, 9300, 10372, 11184, 10052];
const GUARDS = [3, 8, 13, 14];   // the bodies with mudguards over their tyres
const LAMPS2 = [3, 5, 8, 9, 10, 11, 13, 14];   // the bodies with two tail lamps instead of a bar

(async () => {
  const S = await start();
  let errs = [];
  const p = await S.open({ query: '?garage=1', store: { gfx: 'high', teams: 'bo' } });
  await p.waitForFunction(() => __bb.KIT);
  await p.evaluate(() => {
    if (window.AutoRes) AutoRes.hold(true);
    const B = __bb, T = B.THREE; B.manual(true); B.startLocal('free'); B.advance(.3); B.render();
    // a body's meshes, the wheels apart; flame and glows are never "the body"
    window.partsOf = (m) => { const out = { body: [], wheels: [[], [], [], []], sprites: [] }; m.g.updateMatrixWorld(true);
      m.g.traverse((o) => { if (o.isSprite) return out.sprites.push(o); if (!o.isMesh || o === m.flame) return; let w = -1; for (let q = o; q; q = q.parent) { const i = m.wheels.findIndex((x) => x.g === q); if (i >= 0) w = i; } (w < 0 ? out.body : out.wheels[w]).push(o); }); return out; };
    window.kind = (o) => { const m = o.material, c = m.color.getHex(); return m.vertexColors ? 'trim' : ({ 0x2f8cff: 'paint', 0x0b1222: 'glass', 0xfff3c4: 'lamp', 0xff3048: 'tail', 0x3ee6ff: 'accent' })[c] || 'other'; };
    window.tris = (o) => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    // draws a model alone, every part in a flat colour of its own choosing, and gives back the pixels
    const R = B.renderer; window.flat = (m, cam, W, colour) => { const sc = new T.Scene(), keep = []; sc.background = new T.Color(0); const par = m.g.parent; sc.add(m.g);
      m.g.traverse((o) => { if (o.isSprite || o === m.flame) { keep.push([o, null, o.visible]); o.visible = false; } else if (o.isMesh) { keep.push([o, o.material]); o.material = new T.MeshBasicMaterial({ color: colour(o), side: o.material.side }); } });
      const rt = new T.WebGLRenderTarget(W, W), q = new Uint8Array(W * W * 4); R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, W, W, q); R.setRenderTarget(null); rt.dispose();
      for (const [o, mat, v] of keep) { if (mat) { o.material.dispose(); o.material = mat; } else o.visible = v; } if (par) par.add(m.g); else sc.remove(m.g); return q; };
  });
  const names = await p.evaluate(() => __bb.BODIES.map((b) => b.name)), per = (a, f) => Object.fromEntries(a.map((v, i) => [names[i], v]).filter((e) => !f || f(e[1])));

  console.log('wheels');
  {
    // each wheel looked at square on from outside, straight, nothing steered: how much of its middle you see through
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, W = 160, m = B.buildCarModel(0, 0, 6), P = partsOf(m), wh = new Set(P.wheels.flat()); return m.wheels.map((w) => { const c = new T.Vector3().setFromMatrixPosition(w.g.matrixWorld), r = .25 * w.sz, cam = new T.OrthographicCamera(-r, r, r, -r, .01, 6); cam.position.copy(c); cam.position.x += Math.sign(c.x) * 2; cam.lookAt(c); cam.updateMatrixWorld(true);
      const q = flat(m, cam, W, (o) => wh.has(o) ? 0x00ff00 : 0xff0000); let n = 0, k = 0; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - W / 2, y - W / 2) < W / 2) { n++; if (q[(y * W + x) * 4 + 1] < 128) k++; } return +(k / n * 100).toFixed(1); }); });
    check(Math.max(...r) < 2, 'no wheel can be seen through, on the left or the right of the car', 'seen through, %: front left ' + r[0] + ', front right ' + r[1] + ', rear left ' + r[2] + ', rear right ' + r[3]);
  }
  {
    const r = await p.evaluate(() => { const B = __bb; const ground = []; for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 6); let w = 0; for (const x of m.wheels) w = Math.max(w, Math.abs(x.g.position.y - .36 * x.sz + .62)); ground.push(+w.toFixed(4)); } return ground; });
    check(Math.max(...r) < .005, 'every tyre stands exactly on the ground', Math.max(...r));
  }
  // the lock is read from a car really being steered, then each front wheel is looked at square on
  const lock = await p.evaluate(() => { const B = __bb; B.testInput = (i) => { i.steer = 1; }; B.advance(1.2); const v = B.me.steerVis; B.testInput = null; return v; });
  check(lock < -.25, 'steering right turns the front wheels right', lock.toFixed(2) + ' rad');
  {
    const r = await p.evaluate((lock) => { const B = __bb, T = B.THREE, W = 128, out = [];
      for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 6), P = partsOf(m), wh = new Set(P.wheels.flat()); let worst = 0;
        for (const s of [-1, 0, 1]) for (const sq of [0, -.08]) { const d = sq * (m.give || 1); m.inner.position.y = d; for (const w of m.wheels) { w.g.position.y = w.y0 - d; w.g.rotation.y = w.front ? s * lock : 0; }
          for (let i = 0; i < 2; i++) { const w = m.wheels[i], sx = Math.sign(w.g.position.x); m.g.updateMatrixWorld(true); const c = new T.Vector3().setFromMatrixPosition(w.g.matrixWorld), r = .25 * w.sz, cam = new T.OrthographicCamera(-r, r, r, -r, .01, 6);
            cam.position.copy(c).addScaledVector(new T.Vector3(sx, 0, 0).applyQuaternion(w.g.quaternion), 2); cam.lookAt(c); cam.updateMatrixWorld(true);
            const q = flat(m, cam, W, (o) => wh.has(o) ? 0x00ff00 : 0xff0000); let n = 0, k = 0;
            for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - W / 2, y - W / 2) < W / 2) { n++; if (q[(y * W + x) * 4] > 128) k++; }
            worst = Math.max(worst, k / n * 100); } }
        out.push(+worst.toFixed(1)); } return out; }, Math.abs(lock));
    check(Math.max(...r) < 8, 'the body does not show through the front wheels, at full lock and on a bump', 'worst % of a wheel: ' + list(per(r)));
  }
  {
    // the real landing path: the suspension is pushed to its stop, one frame is run, and a line is drawn from the middle of each wheel out through its tyre
    const r = await p.evaluate((ids) => { const B = __bb, T = B.THREE, out = {}, ray = new T.Raycaster(), me = B.me, body = me.body;
      for (const b of ids) { me.body = b; me.kit = null; B.placeCar(me, 0, 0, 0); B.advance(.1); me.sq = -.16; me.sqV = 0; B.advance(1 / 60); const m = me.mesh, P = partsOf(m); let gap = 9;
        for (const w of m.wheels) { const c = new T.Vector3().setFromMatrixPosition(w.g.matrixWorld), out2 = Math.sign(w.g.position.x);
          for (const dx of [0, .05]) for (let a = -50; a <= 50; a += 10) { const t = a * Math.PI / 180, d = new T.Vector3(0, Math.cos(t), Math.sin(t)).applyQuaternion(m.g.quaternion); ray.set(c.clone().add(new T.Vector3(out2 * dx, 0, 0).applyQuaternion(m.g.quaternion)), d); ray.far = .8; const h = ray.intersectObjects(P.body, false)[0]; if (h) gap = Math.min(gap, h.distance - .36 * w.sz); } }
        out[B.BODIES[b].name] = +gap.toFixed(3); }
      me.body = body; B.advance(.05); return out; }, GUARDS);
    check(Object.values(r).every((v) => v > -.001), 'on the hardest landing no tyre comes through its mudguard', 'room left: ' + list(r));
  }
  {
    const r = await p.evaluate((ids) => { const B = __bb, out = {};
      for (const b of ids) { const m = B.buildCarModel(0, b, 6); let open = 0;
        for (const o of partsOf(m).body) if ((b === 8 || b === 13 ? 'paint' : 'trim') === kind(o)) { const P = o.geometry.attributes.position, I = o.geometry.index, E = new Map(), k = (i) => P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3);
          for (let i = 0; i < I.count; i += 3) { const v = [k(I.getX(i)), k(I.getX(i + 1)), k(I.getX(i + 2))]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; for (let j = 0; j < 3; j++) { const a = v[j], c = v[(j + 1) % 3], e = a < c ? a + '|' + c : c + '|' + a; E.set(e, (E.get(e) || 0) + 1); } }
          for (const [e, n] of E) if (n === 1) { const x = +e.split(',')[0]; if (Math.abs(x) > .7) open++; } }
        out[B.BODIES[b].name] = open; } return out; }, GUARDS);
    check(Object.values(r).every((v) => v === 0), 'the mudguards are closed at both ends (no hole to look into)', 'open edges: ' + list(r));
  }
  {
    const r = await p.evaluate(() => { const B = __bb, m = B.buildCarModel(0, 12, 6); let n = 0; const V = new B.THREE.Vector3();
      for (const o of partsOf(m).body) if (kind(o) === 'paint') { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); for (const w of m.wheels) if (!w.front && Math.abs(V.x - w.g.position.x) < .15 * w.g.scale.x && Math.hypot(V.y - w.g.position.y, V.z - w.g.position.z) < .36 * w.sz) n++; } } return n; });
    check(r === 0, "Needle's side pods stop short of its rear tyres", r + ' points of the body inside a tyre');
  }
  {
    const r = await p.evaluate(() => { const B = __bb, KIT = B.KIT, out = []; for (let w = 1; w <= 5; w++) { const m = B.buildCarModel(0, 0, 6, [0, 0, 0, 0, 0, w]); let far = 0; const P = partsOf(m).wheels[0]; if (P.length > 2) { const A = P[2].geometry.attributes.position; for (let i = 0; i < A.count; i++) far = Math.max(far, Math.hypot(A.getY(i), A.getZ(i))); } out.push(+far.toFixed(3)); } return out; });
    check(Math.max(...r) <= .27, "the kit's wheel spokes end at the rim (.26), not over the tyre (.36)", r);
  }

  console.log('paint, joints and size');
  {
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, W = 200, V = { top: [.01, 5, 0], high: [0, 4, -4], chase: [0, 1.7, -5.2], back: [0, .25, -4.6], front: [0, .25, 4.6], side: [4.6, .3, 0], f34: [2.6, 1.5, 3.4], b34: [-2.6, 1.5, -3.4] }, C = { paint: 0xff0000, accent: 0x00ff00 }, out = [];
      for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 6); let w = { r: 99 };
        for (const v in V) { const cam = new T.PerspectiveCamera(30, 1, .1, 50); cam.position.set(...V[v]); cam.lookAt(0, .1, 0); cam.updateMatrixWorld(true); const q = flat(m, cam, W, (o) => { let wh = false; for (let k = o; k; k = k.parent) if (m.wheels.some((x) => x.g === k)) wh = true; return wh ? 0x0000ff : C[kind(o)] || 0x000080; }); let a = 0, c = 0; for (let i = 0; i < q.length; i += 4) { if (q[i] > 128) a++; if (q[i + 1] > 128) c++; } const r = a / Math.max(1, c); if (r < w.r) w = { r, v }; }
        out.push(Math.min(99, w.r).toFixed(1) + ' (' + (w.v || '') + ')'); } return out; });
    check(r.every((v) => parseFloat(v) >= 1.4), "the team's paint outweighs the player's accent colour from every side", 'paint for each bit of accent, worst view: ' + list(per(r)));
  }
  {
    // the match camera's depth against a camera with depth to spare: a part that wins in one and loses in the other flickers
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, R = B.renderer, W = 420, out = [];
      for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 6), sc = new T.Scene(), ids = {}, kill = [], P = partsOf(m), wh = new Set(P.wheels.flat()); let id = 1; sc.background = new T.Color(0); sc.add(m.g); m.flame.visible = false; for (const s of P.sprites) s.visible = false;
        for (const o of P.body.concat(...P.wheels)) { const g = o.geometry.toNonIndexed(), n = g.attributes.position.count, c = new Float32Array(n * 3), src = g.attributes.color; for (let i = 0; i < n; i++) { const k = (wh.has(o) ? 'wheel' : kind(o)) + (src ? Math.round(src.getX(i) * 255) + ',' + Math.round(src.getY(i) * 255) : ''); if (!ids[k]) ids[k] = id++; c[i * 3] = ids[k] * 12 / 255; } g.setAttribute('color', new T.BufferAttribute(c, 3)); o.geometry = g; o.material = new T.MeshBasicMaterial({ vertexColors: true, side: o.material.side }); kill.push(g, o.material); }
        const rt = new T.WebGLRenderTarget(W, W), cam = new T.PerspectiveCamera(1, 1, .25, 1600), n = {};
        for (const d of [6, 14, 30]) for (const el of [-50, -20, 2, 12, 25, 45, 80]) for (let az = 7; az < 367; az += 30) { const e = el * Math.PI / 180, a = az * Math.PI / 180; cam.fov = 2 * Math.atan(1.75 / d) * 180 / Math.PI; cam.position.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); cam.lookAt(0, .1, 0);
          const shot = (near, far) => { cam.near = near; cam.far = far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.setRenderTarget(rt); R.clear(); R.render(sc, cam); const q = new Uint8Array(W * W * 4); R.readRenderTargetPixels(rt, 0, 0, W, W, q); return q; };
          const A = shot(.25, 1600), C = shot(d - 2.4, d + 2.4); for (let i = 0; i < A.length; i += 4) if (A[i] !== C[i] && A[i] && C[i]) { const k = Math.min(A[i], C[i]) + '/' + Math.max(A[i], C[i]); n[k] = (n[k] || 0) + 1; } }
        R.setRenderTarget(null); rt.dispose(); kill.forEach((k) => k.dispose()); out.push(Math.max(0, ...Object.values(n))); } return out; });
    check(Math.max(...r) <= 205, 'no two parts fight for the same place (flicker), over 252 views of each body', 'pixels, worst pair: ' + list(per(r)));
  }
  {
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, ray = new T.Raycaster(), out = {};
      for (const [b, x, z] of [[4, .42, -1.04], [9, .4, -1.06]]) { const m = B.buildCarModel(0, b, 6), P = partsOf(m).body; let bump = 0; const at = (x, z) => { ray.set(new T.Vector3(x, 3, z), new T.Vector3(0, -1, 0)); return ray.intersectObjects(P, false)[0].point.y; };
        for (let dz = -.1; dz <= .1; dz += .02) bump = Math.max(bump, at(x, z + dz) - at(x - .15, z + dz)); out[B.BODIES[b].name] = +bump.toFixed(3); } return out; });
    check(Object.values(r).every((v) => v < .003), "the wing's posts stay under the wing", 'stick out by: ' + list(r));
  }
  {
    const r = await p.evaluate(() => { const B = __bb, out = { tris: [], draws: [], top: [] };
      for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 6), P = partsOf(m); let t = tris(m.flame), top = -9; for (const o of P.body.concat(...P.wheels)) t += tris(o); for (const o of P.body) { const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i++) top = Math.max(top, A.getY(i)); } out.tris.push(t); out.draws.push(P.body.length + P.wheels.flat().length + P.sprites.length + 1); out.top.push(+top.toFixed(2)); } return out; });
    check(r.tris.every((t, i) => Math.abs(t / TRIS[i] - 1) < .05), 'each body costs what it did (triangles within 5%)', list(per(r.tris)));
    check(Math.max(...r.draws) <= 15, 'and as few pieces to draw', list(per(r.draws)));
    check(Math.max(...r.top) <= .86, 'no body stands much taller than the one hit box (the tallest were .88 to .94 above the middle of the car)', list(per(r.top)));
  }

  console.log('lights and boost');
  {
    // the tail light's glow seen from behind and from three quarters, against the same glow drawn over everything
    const r = await p.evaluate((two) => { const B = __bb, T = B.THREE, R = B.renderer, W = 220, cut = [], lamp = {};
      for (let b = 0; b < 15; b++) { const m = B.buildCarModel(0, b, 0), P = partsOf(m), sc = new T.Scene(); sc.background = new T.Color(0); sc.add(m.g); m.flame.visible = false; const t = P.sprites[2]; for (const s of P.sprites) s.visible = s === t; const rt = new T.WebGLRenderTarget(W, W);
        const shot = (cam) => { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); const q = new Uint8Array(W * W * 4); R.readRenderTargetPixels(rt, 0, 0, W, W, q); return q; };
        for (const o of P.body.concat(...P.wheels)) o.material = new T.MeshBasicMaterial({ color: 0 });
        let w = 1; for (const c of [[0, 1.2, -5], [2.6, 1.5, -3.4], [-2.6, 1.5, -3.4]]) { const cam = new T.PerspectiveCamera(32, 1, .25, 1600); cam.position.set(...c); cam.lookAt(0, .05, -1); cam.updateMatrixWorld(true); const sum = (q) => { let s = 0; for (let i = 0; i < q.length; i += 4) s += q[i]; return s; }; const a = shot(cam); t.material.depthTest = false; const f = shot(cam); t.material.depthTest = true; w = Math.min(w, sum(a) / sum(f));
          if (!c[0] && two.includes(b)) { const g = B.BODY_SHAPES[b].glow, v = new T.Vector3({ 3: .64, 5: .56, 8: .3, 9: .5, 10: .66, 11: .64, 13: .4, 14: .6 }[b], g[3], g[4]).project(cam), v0 = new T.Vector3(0, g[3], g[4]).project(cam); const at = (v) => f[(Math.round((v.y + 1) / 2 * W) * W + Math.round((v.x + 1) / 2 * W)) * 4]; lamp[B.BODIES[b].name] = +(at(v) / at(v0)).toFixed(2); } }
        R.setRenderTarget(null); rt.dispose(); cut.push(+w.toFixed(2)); } return { cut, lamp }; }, LAMPS2);
    check(Math.min(...r.cut) > .85, 'the tail glow is not cut off by the body it sits on', 'share of it seen: ' + list(per(r.cut)));
    check(Object.values(r.lamp).every((v) => v > .12), 'with two tail lamps, each one glows', 'glow at a lamp against the middle: ' + list(r.lamp));
  }
  {
    // a real car boosting: where the flame starts against the back of the body (its nozzle), and where the trail comes from
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, me = B.me, ray = new T.Raycaster(), flame = [], trail = [], body = me.body; const pts = B.scene.children.find((o) => o.isPoints && o.geometry.attributes.alpha && o.geometry.attributes.alpha.count === 2600), A = pts.geometry.attributes;
      for (let b = 0; b < 15; b++) { me.body = b; B.placeCar(me, 0, -30, 0); B.advance(.3); B.testInput = (i) => { i.boost = true; }; me.boost = 100; let dz = 0, n = 0, tr = 0;
        for (let i = 0; i < 12; i++) { B.advance(1 / 60); const m = me.mesh, P = partsOf(m); if (!m.flame.visible) continue; const inv = m.g.matrixWorld.clone().invert(), bx = new T.Box3().setFromObject(m.flame).applyMatrix4(inv), c = new T.Vector3((bx.min.x + bx.max.x) / 2, (bx.min.y + bx.max.y) / 2, -4).applyMatrix4(m.g.matrixWorld); ray.set(c, new T.Vector3(0, 0, 1).applyQuaternion(m.g.quaternion)); ray.far = 8; const h = ray.intersectObjects(P.body, false)[0]; dz += Math.abs(bx.max.z - (h ? h.point.clone().applyMatrix4(inv).z : 9)); n++;
          let s = new T.Vector3(), k = 0, a = 0; for (const v of A.alpha.array) a = Math.max(a, Math.abs(v)); for (let j = 0; j < 2600; j++) if (Math.abs(A.alpha.array[j]) > .93 * a) { s.add(new T.Vector3(A.position.array[j * 3], A.position.array[j * 3 + 1], A.position.array[j * 3 + 2]).applyMatrix4(inv)); k++; } if (k) { s.divideScalar(k); tr = Math.max(tr, Math.abs(s.y - (bx.min.y + bx.max.y) / 2)); } }
        flame.push(n ? +(dz / n).toFixed(3) : 9); trail.push(+tr.toFixed(2)); B.testInput = null; }
      me.body = body; B.advance(.1); return { flame, trail }; });
    check(Math.max(...r.flame) < .05, 'the boost flame starts at the back of the car, at a nozzle', 'off by: ' + list(per(r.flame)));
    check(Math.max(...r.trail) < .2, 'and the trail leaves from the same height', 'off by: ' + list(per(r.trail)));
  }
  {
    const r = await p.evaluate(() => { const g = __bb.garage, plat = g.sc.children.find((o) => o.isMesh && o.geometry.type === 'CylinderGeometry'); __bb.manual(false); return new Promise((ok) => setTimeout(() => { __bb.manual(true); ok(+((g.model ? g.model.g.position.y : .3) - .62 - (plat.position.y + plat.geometry.parameters.height / 2)).toFixed(3)); }, 300)); });
    check(Math.abs(r) < .01, "in the garage the tyres stand on the stand's top", r + ' above it');
  }

  console.log('other cars and marks on the ground');
  {
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE; const c = B.makeCar({ id: 'other', name: '', team: 1, body: 0, accent: 2, remote: true }); B.cars.push(c); const out = [];
      for (const [sp, tw] of [[20, 1.2], [20, -1.2], [-12, 1.2], [20, 0], [1, 1.2]]) { c.steerVis = 0; for (let i = 0; i < 40; i++) { c.pos.set(30, .62, 0); c.q.identity(); c.tq && c.tq.copy(c.q); c.vel.set(0, 0, sp); c.tvel && c.tvel.copy(c.vel); c.tpos && c.tpos.copy(c.pos); c.netGround = true; c.tw = tw; c.active = true; c.demo = 0; B.advance(1 / 60); } out.push(+c.steerVis.toFixed(2)); }
      const m = c.mesh; if (m) B.scene.remove(m.g), B.scene.remove(m.shadow); B.cars.splice(B.cars.indexOf(c), 1); return out; });
    check(r[0] > .1 && r[1] < -.1, "another player's front wheels turn the way that car is turning", 'left ' + r[0] + ', right ' + r[1] + ' rad');
    check(r[2] < -.1 && r[3] === 0 && r[4] === 0, 'the other way in reverse, and straight when it goes straight or stands', r.slice(2));
  }
  {
    const r = await p.evaluate(() => { const B = __bb, T = B.THREE, me = B.me, out = {}, body = me.body; for (const b of [0, 8, 12, 13]) { me.body = b; B.placeCar(me, 0, 0, 0); me.vel.set(9, 0, 16); B.testInput = (i) => { i.thr = 1; i.slide = true; i.steer = 1; }; let d = 9; for (let i = 0; i < 40 && d === 9; i++) { me.skid = null; B.advance(1 / 60); if (me.skid && me.skid[0]) { /* a frame is two steps of physics and the mark may be from the first */ for (const k of [0, 1]) { let e = 0; for (let w = 0; w < 2; w++) { const g = me.mesh.wheels[2 + w].g, q = me.skid[w].clone().addScaledVector(me.vel, k / 120).sub(me.pos).applyQuaternion(me.q.clone().invert()); e = Math.max(e, Math.hypot(q.x - g.position.x, q.z - g.position.z)); } d = Math.min(d, e); } } } out[B.BODIES[b].name] = +d.toFixed(3); } B.testInput = null; me.body = body; B.advance(.1); return out; });
    check(Object.values(r).every((v) => v < .03), 'skid marks and smoke start under the drawn rear wheels', 'off by: ' + list(r));
  }
  errs = errs.concat(p.errs); await p.context().close();

  // the boost's colour as it is on the screen, over the bright pitch: the pixels a boosting car changes, against both teams
  const hue = (c) => { const m = Math.max(...c), n = Math.min(...c), d = m - n; if (d < 1) return { h: 0, s: 0 }; const h = m === c[0] ? (c[1] - c[2]) / d : m === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d; return { h: ((h * 60) + 360) % 360, s: d / m }; };
  const apart = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  for (const [gfx, schemes] of [['high', ['bo', 'gp', 'rt', 'yv', 'pc']], ['fast', ['bo', 'rt']]]) for (const teams of schemes) {
    const q = await S.open({ store: { gfx, teams, ballcam: '0' } });
    const r = await q.evaluate(() => { const B = __bb, T = B.THREE; if (window.AutoRes) AutoRes.hold(true); B.manual(true); B.startLocal('free'); B.advance(.3); B.ballHidden = true; const out = [], pts = B.scene.children.find((o) => o.isPoints && o.geometry.attributes.alpha && o.geometry.attributes.alpha.count === 2600);
      for (const t of [0, 1]) { const me = B.me; me.team = t; B.placeCar(me, 0, -50, 0); me.vel.set(0, 0, 20); me.boost = 100; B.testInput = (i) => { i.thr = 1; i.boost = true; }; for (let i = 0; i < 30; i++) { me.boost = 100; B.advance(1 / 60); }
        const m = me.mesh, el = B.renderer.domElement, grab = () => { B.render(); const c = document.createElement('canvas'); c.width = 480; c.height = 270; const g = c.getContext('2d'); g.drawImage(el, 0, 0, 480, 270); return g.getImageData(0, 0, 480, 270).data; };
        const a = grab(), v = [pts.visible, m.flame.visible, m.boostGlow && m.boostGlow.visible]; pts.visible = false; m.flame.visible = false; if (m.boostGlow) m.boostGlow.visible = false; const b = grab(); pts.visible = v[0]; m.flame.visible = v[1]; if (m.boostGlow) m.boostGlow.visible = v[2];
        const s = [0, 0, 0]; let n = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (d > 110) { n++; for (let k = 0; k < 3; k++) s[k] += a[i + k]; } }
        out.push({ n, c: s.map((x) => Math.round(x / Math.max(1, n))), name: B.TEAM[t].name, col: [B.TEAM[t].col >> 16, B.TEAM[t].col >> 8 & 255, B.TEAM[t].col & 255] }); } B.testInput = null; return out; });
    const ok = r.every((o, i) => { const h = hue(o.c), own = hue(o.col), other = hue(r[1 - i].col); return o.n > 60 && apart(h.h, own.h) < 32 && apart(h.h, own.h) < apart(h.h, other.h) && h.s > .3; });
    check(ok, (gfx === 'high' ? 'Pretty' : 'Fast') + ": each team's boost is in its own colour", r.map((o, i) => { const h = hue(o.c); return o.name + ' seen as rgb ' + o.c.join(' ') + ', ' + Math.round(apart(h.h, hue(o.col).h)) + ' degrees off, strength ' + h.s.toFixed(2); }).join('; '));
    errs = errs.concat(q.errs); await q.context().close();
  }
  check(!errs.length, 'no errors on the page', errs.slice(0, 3));
  await S.stop(); done();
})();
