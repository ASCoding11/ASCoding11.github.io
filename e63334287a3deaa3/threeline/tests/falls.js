// node tests/falls.js [men]: a beaten man comes to rest properly, and a blend between two poses never swaps sides. About 45 s.
// Needs a server on 8000 from the repo's root (or PORT=).
const { chromium } = require('playwright');
const N = +process.argv[2] || 24;
let bad = 0;
const ok = (value, min, max, words, unit) => { const good = value >= min && value <= max; if (!good) bad++; console.log((good ? 'ok   ' : 'BAD  ') + words + ': ' + (Number.isInteger(value) ? value : value.toFixed(2)) + (unit || '')); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 480, height: 270 } });
  p.on('pageerror', e => { bad++; console.log('BAD  page error: ' + e.message.slice(0, 200)); });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8000}/e63334287a3deaa3/threeline/?test&q=low&ch=brawl&boss=crake`);
  await p.waitForFunction('window.TL&&TL.G&&TL.G.running&&TL.G.player', null, { timeout: 90000 });

  // men thrown from all round at one of the roof's stone vents, six at a time
  const r = await p.evaluate(N => {
    const G = TL.G, P = G.player, V = THREE.Vector3, dt = 1 / 60, tick = k => { for (let i = 0; i < k; i++) { TL.In.fake = {}; TL.In.update(dt); TL.Main.tick(dt); } };
    P.god = true; for (let i = 0; !G.level.boss && i < 200; i++) tick(1);
    const m = G.level.boss, y0 = m.pos.y; m.brain = () => {}; m.pos.set(18, y0, 34); m.pp.copy(m.pos); P.place(20, y0, 34, 0);
    const box = TL.W.boxes.filter(q => q.x > 20 && q.x < 32 && q.z > 18 && q.z < 34 && Math.abs(q.y0 - y0) < .2 && q.y1 - y0 > 1.2 && q.y1 - y0 < 1.7 && q.hx > 1 && q.hz > 1)[0];
    if (!box) return null;
    const top = box.y1 - y0, o = { men: 0, hung: 0, none: 0, rise: 0 };
    for (let g = 0; g < N; g += 6) {
      const men = [];
      for (let n = g; n < g + 6; n++) {
        const a = n * 2.399, R = 1.9 + Math.max(box.hx, box.hz), v = [5, 8, 11][n % 3], up = [1.5, 3, 4.5][(n / 3 | 0) % 3];
        const f = TL.Foes.man('hand', 'clip', box.x + Math.sin(a) * R, y0, box.z + Math.cos(a) * R, { yaw: a + (n % 2 ? Math.PI : 0), hush: 1, hp: 9999, floor: y0 }); f.brain = () => {};
        men.push({ f, v: new V(-Math.sin(a) * v, up, -Math.cos(a) * v), last: {} });
      }
      tick(1); men.forEach(q => { q.f.alive = false; q.f.throwBy(q.v, null); });
      for (let t = 0; t < 200; t++) { tick(1); men.forEach(q => { const J = q.f.a.rag && q.f.a.rag.p; for (const k in J || {}) { if (k in q.last) o.rise = Math.max(o.rise, J[k].y - q.last[k]); q.last[k] = J[k].y; } }); }
      men.forEach(q => {
        o.men++; const J = q.f.a.rag && q.f.a.rag.p; if (!J) { o.none++; return; }
        const hip = J.pelvis.y - y0, off = Math.max(Math.abs(J.pelvis.x - box.x) - box.hx, Math.abs(J.pelvis.z - box.z) - box.hz);
        if (hip > .5 && (hip < top - .15 || off > .05)) o.hung++;
        q.f.gone = true; if (q.f.a.root.parent) q.f.a.root.parent.remove(q.f.a.root);
      });
    }
    return o;
  }, N);
  if (!r) { bad++; console.log('BAD  no stone vent on the roof to throw them at'); } else {
    ok(r.none, 0, 0, `of ${r.men} men thrown at a stone vent, still without a body`);
    ok(r.hung, 0, 0, `of ${r.men} men thrown at a stone vent, left hanging from its edge by the head or an arm`);
    ok(r.rise, 0, .35, 'the most any joint jumps up in one step', ' m');
  }

  // a joint turns from one pose into another while the two swing past half a turn apart, as an arm does in a big swing
  const s = await p.evaluate(() => {
    const A = TL.Anim, P = A.pose(), T = A.pose(), was = {}, q = new THREE.Quaternion(), l = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
    let most = 0; for (let j = 0; j < P.q.length; j += 4) P.q[j + 3] = T.q[j + 3] = 1;
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j < P.q.length; j += 4) { P.q[j] = P.q[j + 1] = P.q[j + 2] = 0; P.q[j + 3] = 1; }
      q.setFromAxisAngle(X, (150 + i * 3) * Math.PI / 180); T.q.set([q.x, q.y, q.z, q.w], 0);
      A.mix(P, T, i / 20, null, was); q.set(P.q[0], P.q[1], P.q[2], P.q[3]); if (i) most = Math.max(most, q.angleTo(l) * 180 / Math.PI); l.copy(q);
    }
    return most;
  });
  ok(s, 0, 30, 'the most a joint turns in one frame of a blend that passes half a turn', ' degrees');
  await b.close(); console.log(bad ? 'BAD: ' + bad : 'all ok'); process.exitCode = bad ? 1 : 0;
})();
