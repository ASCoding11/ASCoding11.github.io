/* Checks how moves really play, in numbers: node motionkit/tools/audit.js [move ...] [--set "gravity=80 wild=60"] [--body chibi] [--all]
 * slide  how far a planted foot drifts over the ground while it is down (cm)      goal under 1 for realistic, 3 for cartoon
 * sink   how far a foot or hand goes through the floor (cm)                       goal under 0.5
 * float  the lowest foot's height while the move says a foot is down (cm)         goal under 2
 * pop    the biggest jump in any joint's turning speed between two frames (rad/s) high numbers are visible snaps, unless a hit lands there
 * seam   the gap where a loop joins (degrees)                                      goal under 2
 * bend   frames where a knee or elbow bends the wrong way                          goal 0
 * over   how far a leg falls short of its target (cm)                              goal under 1.5 */
const MK = require('../node.js'), B = MK.B, M = MK.math;
function audit(id, sliders, body, opts) {
  const c = typeof id === 'string' ? MK.moves[id] : id, p = new MK.Player(body || MK.refBody), hz = 60, dt = 1 / hz; p.looping = false; p.play(c, sliders || {}, { blend: 0 });
  const T = p.duration, n = Math.max(8, Math.round((c.loop ? 2 : 1) * T * hz)), r = { id, T, slide: 0, sink: 0, float: 0, pop: 0, seam: 0, bend: 0, over: 0, nan: 0, popAt: 0, popJ: '' }, L = p.body.L;
  const path = [], anchor = { L: null, R: null }; let prev = null, pv = null, gx = 0, gz = 0;
  for (let i = 0; i <= n; i++) {
    p.t = i * dt; if (!c.loop && p.t > T) p.t = T; p._eval(dt, i === 0); const P = p.pose; MK.fk(P, p.body);
    for (const v of P.q) if (!Number.isFinite(v)) r.nan++;
    gx += P.travel[0] * (i ? dt : 0); gz += P.travel[2] * (i ? dt : 0);
    let low = 9, any = false;
    for (const S of ['L', 'R']) {
      const t = P.X[B['toe' + S]], a = P.X[B['foot' + S]], y = Math.min(t[1] - p.body.toe, a[1] - p.body.ankle * 0.98); low = Math.min(low, t[1] - p.body.toe, a[1] - p.body.ankle); if (!c.lies) r.sink = Math.max(r.sink, -y);
      const down = c.down(S, P.src), w = [t[0] + gx, t[2] + gz]; any = any || down;
      // shallow landings and roll-offs are not slides: only the middle of a contact counts
      const u = P.src / c.T, mid = c.contacts[S].some(I => { let x = c.loop ? ((u % 1) + 1) % 1 : u; const m = (I[1] - I[0]) * 0.12; return x >= I[0] + (I[0] < 0.001 ? 0 : m) && x <= I[1] - (I[1] > 0.999 ? 0 : m); });
      if (down && mid && !(P.air >= 0)) { if (!anchor[S]) anchor[S] = { x: w[0], z: w[1] }; else { const d = Math.hypot(w[0] - anchor[S].x, w[1] - anchor[S].z); if (d > r.slide) { r.slide = d; r.slideAt = P.src; } } r.over = Math.max(r.over, P['over' + S] || 0); } else anchor[S] = null;
    }
    if (any && !(P.air >= 0) && !c.lies) r.float = Math.max(r.float, low);
    for (let j of [B.shinL, B.shinR]) if (P.q[j * 4] * Math.sign(P.q[j * 4 + 3] || 1) < -0.03) r.bend++;
    const q = Array.from(P.q), v = []; if (prev) for (let j = 0; j < MK.NBODY; j++) { const a = q.slice(j * 4, j * 4 + 4), b = prev.slice(j * 4, j * 4 + 4), e = M.qlog([], M.qm([], M.qc([], b), a)); v.push(e.map(x => x / dt)); }
    if (pv && v.length) for (let j = 0; j < MK.NBODY; j++) { const d = Math.hypot(v[j][0] - pv[j][0], v[j][1] - pv[j][1], v[j][2] - pv[j][2]); if (d > r.pop) { r.pop = d; r.popAt = P.src; r.popJ = MK.BONES[j]; } }
    prev = q; pv = v.length ? v : null; path.push(q);
  }
  if (c.loop) { p.t = 0.0001; p._eval(0, true); const a = Array.from(p.pose.q); p.t = T - 0.0001; p._eval(0, true); const b = Array.from(p.pose.q); for (let j = 0; j < MK.NBODY; j++) { let d = 0; for (let k = 0; k < 4; k++) d += a[j * 4 + k] * b[j * 4 + k]; r.seam = Math.max(r.seam, 2 * Math.acos(Math.min(1, Math.abs(d))) / M.RAD); } }
  ['slide', 'sink', 'float', 'over'].forEach(k => r[k] *= 100); return r;
}
module.exports = audit;
if (require.main === module) {
  const a = process.argv.slice(2), g = f => { const i = a.indexOf(f); return i < 0 ? null : a.splice(i, 2)[1]; }, set = MK.recipe.read('x ' + (g('--set') || '')).sliders, sort = g('--sort'); const all = a.includes('--all'); const ids = a.filter(x => x[0] !== '-');
  let R = (ids.length ? ids : MK.order).map(id => audit(id, set)); if (sort) R.sort((x, y) => y[sort] - x[sort]);
  const bad = r => r.nan || r.slide > 3 || r.sink > 1 || r.float > 4 || r.pop > 40 || r.seam > 3 || r.bend || r.over > 3; if (!all && !ids.length) R = R.filter(bad);
  console.log('move'.padEnd(18), 'time slide sink float  pop  seam bend over'); R.forEach(r => console.log(r.id.padEnd(18), r.T.toFixed(2), r.slide.toFixed(1).padStart(5), r.sink.toFixed(1).padStart(4), r.float.toFixed(1).padStart(5), r.pop.toFixed(0).padStart(4), r.seam.toFixed(1).padStart(5), String(r.bend).padStart(4), r.over.toFixed(1).padStart(4), r.nan ? 'NaN!' : '', r.pop > 40 ? r.popJ + '@' + r.popAt.toFixed(2) : ''));
  console.log(R.length, 'of', ids.length || MK.order.length, 'listed');
}
