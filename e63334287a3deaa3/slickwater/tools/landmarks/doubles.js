// Every flat roof of everything built by hand, for doubles.py: OUT=<file> node tests/play.js tools/landmarks/doubles.js
await ev(async () => { await __RP__.start('new'); });
const fs = await import('fs'), n = await ev(() => RP.Landmarks.list.length), out = [];
for (let a = 0; a < n; a += 400) out.push(...await ev(a => { const L = RP.Landmarks, R = [];
  L.list.slice(a, a + 400).forEach(o => { const T = []; try { const k = new L.Kit(o, 0); [].concat(o.shell).forEach(f => { k.at(); k.flood = null; f.call(o, k); }); const P = k.P, X = k.X;
    for (let i = 0; i < X.length; i += 3) { const p = X[i] * 3, q = X[i + 1] * 3, r = X[i + 2] * 3, A = Math.abs((P[q] - P[p]) * (P[r + 2] - P[p + 2]) - (P[q + 2] - P[p + 2]) * (P[r] - P[p])) / 2, y = P[p + 1]; if (A < 3 || y < 3 || Math.abs(y - P[q + 1]) > 1.5 || Math.abs(y - P[r + 1]) > 1.5) continue; T.push([y, P[p], P[p + 2], P[q], P[q + 2], P[r], P[r + 2]].map(v => Math.round(v * 10) / 10)); }
  } catch (e) { console.error(o.id, e); } R.push([o.id, o.file || '', T]); }); return R; }, a));
const cuts = await ev(() => Object.values(RP.City.cuts).filter(c => !c.k).map(c => [c.x, c.z, c.r]));
fs.writeFileSync(process.env.OUT, JSON.stringify({ cuts, roofs: out })); log(out.length + ' landmarks, ' + cuts.length + ' cuts'); ok('roofs written', out.length > 10000);
