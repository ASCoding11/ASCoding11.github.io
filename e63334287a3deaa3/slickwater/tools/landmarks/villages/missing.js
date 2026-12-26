// the protected buildings between 14th and Canal that nobody makes yet, but for what blocks.py itself makes: Q=low OUT=<file.json> node tests/play.js tools/landmarks/villages/missing.js
const fs = await import('fs'), J = JSON.parse(fs.readFileSync('tools/landmarks/register.json', 'utf8')), W = J.words;
const cuts = await ev(() => { const o = [], V = RP.Villages, mine = {}; [V.BLOFTS, V.BLOCKS].forEach(l => (l || []).forEach(g => g.forEach(r => { mine[r[1] + ',' + r[2]] = 1; })));
  RP.Landmarks.list.forEach(d => (d.cut || []).forEach(c => { if (!(/^(lofts|vblock)\d/.test(d.id) && mine[c[0] + ',' + c[1]])) o.push([c[0], c[1], c[2] || 2]); })); return o; });
const R = J.rows.filter(r => r[0] > -800 && r[0] < 2800 && r[1] > 2470 && r[1] < 4480 && !cuts.some(c => Math.hypot(c[0] - r[0], c[1] - r[1]) < c[2])).map(r => r.map((v, i) => (i === 2 || i > 5 && i < 10) && typeof v === 'number' ? W[v] : v));
fs.writeFileSync(process.env.OUT, JSON.stringify(R)); log(R.length, 'still to make');
