/* Measures sliding feet (used by player-check.js). Runs in the page: `await p.evaluate(feet, opts)`.
   A foot counts as down while its heel or toe is within 2 cm of the ground (or lower); drift is how far the lowest of the
   two travels over the ground in one such stretch, added up frame by frame at 60 Hz, so a wobble counts too. It reads the
   drawn sole, not people.js's own idea of where the feet are. Also: the straightest and the most bent knee, the fastest
   change of a knee, and the lowest any sole goes. */
module.exports = function feet() {
  const SW = window.SW, V = THREE.Vector3;
  // heel and toe of each foot: [joint, heel, toe], from the figure's skin
  const soles = (r) => {
    const g = r.mesh.geometry.attributes, S = r.mesh.skeleton;
    return ['ftL', 'ftR'].map((n) => {
      const b = S.bones.findIndex((q) => q.name === n), inv = S.boneInverses[b], h = new V(0, 0, 9), t = new V(0, 0, -9), q = new V();
      for (let i = 0; i < g.position.count; i++) { if (g.skinIndex.array[i * 4] !== b || g.skinWeight.array[i * 4] < 0.99) continue; q.fromBufferAttribute(g.position, i); if (q.y > 0.012) continue; q.applyMatrix4(inv); if (q.z < h.z) h.copy(q); if (q.z > t.z) t.copy(q); }
      h.x = t.x = (h.x + t.x) / 2; return [S.bones[b], h, t];
    });
  };
  const watch = (r, root) => {
    const S = soles(r), st = S.map(() => ({ on: false, d: 0, p: [new V(), new V()], q: [new V(), new V()] })), o = { steps: [], low: 9, kMin: 9, kMax: 0, kRate: 0, off: 0 }, kn = [r.B.knL, r.B.knR], was = [null, null];
    o.see = (count) => {
      root.updateWorldMatrix(true, true);
      S.forEach((s, i) => {
        const f = st[i]; let y = 9, at = 0; for (let k = 0; k < 2; k++) { f.q[k].copy(s[1 + k]).applyMatrix4(s[0].matrixWorld); const hy = f.q[k].y - SW.people.ground(f.q[k].x, f.q[k].z); if (hy < y) { y = hy; at = k; } }
        if (count) o.low = Math.min(o.low, y); const e = kn[i].rotation.x; if (count) { o.kMin = Math.min(o.kMin, e); o.kMax = Math.max(o.kMax, e); if (was[i] !== null) o.kRate = Math.max(o.kRate, Math.abs(e - was[i])); } was[i] = e;
        if (y < 0.02) { if (f.on) f.d += Math.hypot(f.q[at].x - f.p[at].x, f.q[at].z - f.p[at].z); else { f.on = true; f.d = 0; } }
        else if (f.on) { f.on = false; if (count) o.steps.push(f.d); }
        f.p[0].copy(f.q[0]); f.p[1].copy(f.q[1]);
      });
      return o;
    };
    o.sum = () => { const a = o.steps.slice().sort((x, y) => x - y), c = (x) => Math.round(x * 1000) / 10; return { steps: a.length, median: c(a[a.length >> 1] || 0), worst: c(a[a.length - 1] || 0), low: c(o.low), kneeMin: +o.kMin.toFixed(2), kneeMax: +o.kMax.toFixed(2), kneeRate: +o.kRate.toFixed(2) }; };
    return o;
  };
  window.__feet = watch;
};
