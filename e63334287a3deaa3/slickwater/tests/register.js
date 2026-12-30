// The city's own list of protected buildings against what stands in the game (Q=low node tests/play.js tests/register.js): how many of
// each district are made by hand, and with AREA the ones still to do, nearest the avenues' middle last. AREA=soho (a part of a district's name),
// AREA=own (landmarks of their own), BOX=x0,z0,x1,z1 (only there), ALL=1 (the made ones too), MANY=60 (how many lines). Data: tools/landmarks/register.json
const J = JSON.parse((await import('fs')).readFileSync('tools/landmarks/register.json', 'utf8')), W = J.words, env = process.env;
const cuts = await ev(() => { const o = []; RP.Landmarks.list.forEach(d => (d.cut || []).forEach(c => o.push([c[0], c[1], c[2] || 2, d.id]))); return o; }), cell = {};
cuts.forEach(c => { for (let a = Math.floor((c[0] - c[2]) / 64); a <= (c[0] + c[2]) / 64; a++) for (let b = Math.floor((c[1] - c[2]) / 64); b <= (c[1] + c[2]) / 64; b++) (cell[a + ' ' + b] = cell[a + ' ' + b] || []).push(c); });
const by = r => { const c = (cell[Math.floor(r[0] / 64) + ' ' + Math.floor(r[1] / 64)] || []).find(c => Math.hypot(c[0] - r[0], c[1] - r[1]) < c[2]); return c && c[3]; };
const box = env.BOX && env.BOX.split(',').map(Number), n = {}; let list = [], made = 0;
for (const r of J.rows) {
  if (box && !(r[0] > box[0] && r[0] < box[2] && r[1] > box[1] && r[1] < box[3])) continue;
  const d = r[2] ? W[r[2]] : 'landmarks of their own', id = by(r); (n[d] = n[d] || [0, 0])[0]++; if (id) { n[d][1]++; made++; }
  if (env.AREA && (env.AREA === 'own' ? !r[2] : d.toLowerCase().includes(env.AREA.toLowerCase())) && (!id || env.ALL)) list.push([r, id]);
}
Object.entries(n).sort((a, b) => b[1][0] - a[1][0]).forEach(([d, c]) => log(String(c[1]).padStart(5), 'of', String(c[0]).padStart(5), ' ', d));
log('all in all', made, 'of', J.rows.length);
if (env.AREA) { list.sort((a, b) => b[0][11] * b[0][10] - a[0][11] * a[0][10]); log(list.length, env.ALL ? 'buildings:' : 'still plain, the biggest first:'); list.slice(0, +(env.MANY || 60)).forEach(([r, id]) => log(`${r[0]},${r[1]} | ${r[3] || ''} | ${r[4]} | ${r[5]} | ${[6, 7, 8, 9].map(k => W[r[k]]).filter(Boolean).join(', ')} | ${r[10]} m, ${r[11]} m2${id ? ' | ' + id : ''}`)); }
