// The fronts of every building of the villages' kit, for blank.py: [name, outline, [[a, b], ...]] (how to run it: blank.py)
const o = await ev(() => {
  const V = RP.Villages, R = [], two = (P, i) => { const s = V.side(P, i); return [s[0], s[1]]; };
  // buildings of their own and single houses: what they hand to V.body when their shell is made
  const was = V.body, k = new Proxy(function () {}, { get: (t, n) => n === 'm' ? [0, 0, 1, 0, 0] : n === 'X' || n === 'P' ? [] : n === 'length' ? 0 : typeof n === 'symbol' ? undefined : () => k });
  (RP.Landmarks.list || []).forEach(function (l) { const id = l.id; if (!l.shell || l.rows) return; let done = false; V.body = function (_, P, H, q) { if (done || !q || !q.fronts || !q.fronts.length) return; done = true; const W = RP.Landmarks.wound(P); R.push([id, W, q.fronts.filter(i => i >= 0).map(i => two(W, i))]); throw 0; }; try { l.shell(k); } catch (e) { } });
  V.body = was;
  const list = (G, n, f) => (G || []).forEach(g => g.forEach(r => { if (Array.isArray(r[3]) && Array.isArray(f(r))) R.push([n + ':' + r[0], r[3], f(r).map(i => two(r[3], i))]); }));
  list(V.ROWS, 'row', r => Array.isArray(r[12]) ? r[12].filter((q, i) => !i || i % 2) : null);
  ['BLOCKS', 'BLOFTS', 'CHLOFTS'].forEach(n => list(V[n], n, r => r[8]));
  return JSON.stringify(R);
});
console.log('@@' + o);
