// The people's movements, packed (tools/people/pack.js): node tests/pack-check.js, without a browser. The library that comes first is still the one Agent 00X has, to the last byte,
// and in all three every rotation is one and every clip has its frames.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), { unpack } = require('../tools/people/pack.js'); let bad = 0;
const ok = (n, v, why) => { if (!v) bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (v || !why ? '' : ': ' + why)); }, json = f => JSON.parse(fs.readFileSync(f)), B = path.join(D, '../blacktie/assets/anim');
for (const n of ['anim', 'roles', 'moves']) {
  const f = path.join(D, 'assets/people', n), j = json(f + '.json'), b = unpack(j, fs.readFileSync(f + '.pack')), wrong = [];
  if (n === 'anim') ok('anim is Agent 00X’s library', b.equals(fs.readFileSync(B + '.bin').subarray(0, b.length)) && JSON.stringify(j) === JSON.stringify(json(B + '.json')), 'pack it again: tools/people/pack.js');
  for (const k in j.clips) { const c = j.clips[k], R = c.c.length + c.a.length * c.n; if (c.c.length + c.a.length !== j.bones.length || c.off + R * 6 + c.n * 6 > b.length) { wrong.push(k); continue; }
    for (let i = 0; i < R; i++) { const o = c.off + i * 6, v = [0, 2, 4].map(q => ((b.readUInt16LE(o + q) & 32767) / 16383.5 - 1) * Math.SQRT1_2); if (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 1.001) { wrong.push(k + ' ' + i); break; } } }
  ok(n + ': ' + Object.keys(j.clips).length + ' clips, ' + (b.length / 1024).toFixed(0) + ' KB', !wrong.length, wrong.slice(0, 5).join());
}
process.exit(bad ? 1 : 0);
