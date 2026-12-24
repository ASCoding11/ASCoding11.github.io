// The list tools/rooms/sites.js needs, out of the running game: node tests/play.js tools/rooms/cuts.js (writes cuts.json where CUTS says, else in the system's folder for such files).
// Which houses of the city's own a hand-made one stands in for; `out`: that one comes from a list and steps aside when a room stands in its outline (once() in js/city/landmarks.js)
await ev(async () => { await __RP__.start('new'); __RP__.sim(20); });
const c = await ev(() => { const soft = {}; RP.Landmarks.list.forEach(o => (o.rows || []).forEach((r, n) => { if (r[3] && r[3].length > 5 && typeof r[3][0] === 'number' && !r.wing) soft['lm-' + o.id + n] = r[3]; })); const C = RP.City.cuts; return JSON.stringify(Object.keys(C).map(k => soft[k] ? { x: C[k].x, z: C[k].z, r: C[k].r, out: soft[k] } : C[k])); });
const to = process.env.CUTS || (await import('os')).tmpdir() + '/cuts.json'; (await import('fs')).writeFileSync(to, c); log(to, c.length, (c.match(/"out"/g) || []).length + ' would step aside');
