/*
 * For offroad.py: the asphalt (as the City's tiles have it) and the lanes of the roads that run through some parks.
 *   node tools/parks/roadbeds.js out.json ungarden east0 ...        (from the game's folder)
 * Gives { id: { road: [triangles x0 z0 x1 z1 x2 z2, in metres], lanes: [[x, z, x, z ...] ...] } }, of highways, their ramps and South Street only: a plaza that has taken a piece of an
 * ordinary street stays a plaza.
 */
const fs = require('fs'), zlib = require('zlib'), out = process.argv[2], ids = process.argv.slice(3);
global.self = global.window = global; global.importScripts = () => {}; global.document = { addEventListener() {} }; global.location = { search: '' }; global.localStorage = { getItem() { return null; } }; global.THREE = {};
global.fetch = f => Promise.resolve({ json: () => JSON.parse(fs.readFileSync(f.split('?')[0])) });
(0, eval)(fs.readFileSync('js/city/worker.js', 'utf8').replace("'use strict';", '')); ['core', 'sys', 'places', 'city/roads'].forEach(f => (0, eval)(fs.readFileSync('js/' + f + '.js', 'utf8')));
RP.Roads.load().then(() => {
  const I = JSON.parse(fs.readFileSync('assets/parks/index.json')), R = {};
  for (const id of ids) {
    const b = I[id], o = R[id] = { road: [], lanes: [] };
    for (const e of RP.Roads.E) { if (!e.ok || !(e.kind === 'highway' || e.kind === 'ramp' || e.name === 'South St')) continue; for (const off of [...e.f, ...e.r]) { let L = []; for (let s = 0; s <= e.L; s += 2) { const q = RP.Roads.at(e, s, off, {}); if ((q.y || 0) < 1 && q.x > b[0] - 5 && q.x < b[2] + 5 && q.z > b[1] - 5 && q.z < b[3] + 5) L.push(+q.x.toFixed(2), +q.z.toFixed(2)); else { if (L.length > 2) o.lanes.push(L); L = []; } } if (L.length > 2) o.lanes.push(L); } }
    for (let tx = Math.floor(b[0] / 256); tx * 256 < b[2]; tx++) for (let tz = Math.floor(b[1] / 256); tz * 256 < b[3]; tz++) {
      const f = 'assets/city/t/' + tx + '_' + tz + '.bin'; if (!fs.existsSync(f)) continue; const z = zlib.gunzipSync(fs.readFileSync(f)), t = unpack(z.buffer.slice(z.byteOffset, z.byteOffset + z.length)); let rv = 0, ri = 0;
      for (let r = 0; r < t.n_gC; r++) { if (t.gK[r * 2] === 0) for (let j = 0; j < t.gC[r * 2 + 1]; j += 3) { const T = []; for (let k = 0; k < 3; k++) { const a = (rv + t.gI[ri + j + k]) * 2; T.push(t.gX[a] / 64 + tx * 256 + 128, t.gX[a + 1] / 64 + tz * 256 + 128); } o.road.push(T); } rv += t.gC[r * 2]; ri += t.gC[r * 2 + 1]; }
    }
  }
  fs.writeFileSync(out, JSON.stringify(R)); for (const id in R) console.log(id, 'lanes', R[id].lanes.length, 'road triangles', R[id].road.length);
});
