// Viewpoints along a street, for tests/shot.js: node tools/landmarks/walk.js "<street name>" [x0,z0,x1,z1 box] [metres apart, 80] [r = look the other way]   (with no street: the names in the box)
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', '..');
global.window = global; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; }, setItem() {} }; global.THREE = {}; global.performance = require('perf_hooks').performance;
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(path.join(dir, f.split('?')[0]))) });
const load = f => (0, eval)(fs.readFileSync(path.join(dir, 'js', f + '.js'), 'utf8')); load('core'); load('sys'); load('places'); load('city/roads');
(async () => {
  const R = RP.Roads, [name, box, gap, back] = process.argv.slice(2), b = (box || '300,4300,2000,6700').split(',').map(Number), step = +(gap || 80); await R.load(); const names = new Set(), out = [];
  for (const e of R.E) { const P = e.p || e.P || e.pts; let run = step; const nm = e.n != null && R.S ? R.S[e.n] : e.name; if (!P) throw new Error('fields: ' + Object.keys(e) + ' of ' + Object.keys(R));
    for (let i = 0; i + 3 < P.length; i += 2) { const x = P[i], z = P[i + 1], dx = P[i + 2] - x, dz = P[i + 3] - z, l = Math.hypot(dx, dz), inside = x > b[0] && x < b[2] && z > b[1] && z < b[3]; if (!inside) continue; const n = nm || R.name(x + dx / 2, z + dz / 2); names.add(n); if (!name || n.toLowerCase() !== name.toLowerCase()) continue;
      for (let t = 0; t < l; t += 5) { run += 5; if (run < step) continue; run = 0; let y = Math.atan2(dx, -dz) * 180 / Math.PI + (back ? 180 : 0); out.push(`${Math.round(x + dx * t / l)},2,${Math.round(z + dz * t / l)},${Math.round((y + 360) % 360)},8`); } } }
  console.log(name ? out.map((o, i) => name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4) + i + ':' + o).join(' ') : [...names].sort().join(' · '));
})();
