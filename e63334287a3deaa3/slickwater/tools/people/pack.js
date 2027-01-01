// The numbers of an animation library at two fifths of their size, without losing any: <from>.json + <from>.bin -> <to>.json + <to>.pack (js/anim.js, `unpack`, says how it is laid out).
//   node tools/people/pack.js ../blacktie/assets/anim assets/people/anim      Agent 00X's library, again whenever that one changes (then bump ANIM_VERSION in js/chars.js)
//   node tools/people/pack.js /tmp/moves/moves assets/people/moves            after moves.py          (kit.js packs the roles by itself)
// Nothing is written unless js/anim.js makes the very same bytes of it again. tests/pack-check.js looks whether the packed library is still the one Agent 00X has.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const RP = {}; new Function('window', 'RP', fs.readFileSync(path.join(__dirname, '../../js/anim.js'), 'utf8'))({ RP }, RP); const A = RP.Anim;
exports.unpack = (j, b) => { const r = zlib.gunzipSync(b); return Buffer.from(A.unpack(j, r.buffer.slice(r.byteOffset, r.byteOffset + r.length))); };
exports.pack = (j, bin) => {
  const n = bin.length >> 1, a = Uint16Array.from({ length: n }, (_, i) => bin.readUInt16LE(i * 2)), T = [];
  const track = (o, step, N) => { for (let f = 0, p = 0, q = 0; f < N; f++) { const v = a[o + f * step], d = (v - (f > 1 ? 2 * p - q : p)) << 16 >> 16; T.push((d << 1 ^ d >> 31) & 65535); q = p; p = v; } };
  for (const k in j.clips) { const c = j.clips[k], w = c.a.length * 3; let o = c.off / 2; for (let i = 0; i < c.c.length * 3; i++) track(o++, 1, 1); for (let i = 0; i < w; i++) track(o + i, w, c.n); o += w * c.n; for (let i = 0; i < 3; i++) track(o + i, 3, c.n); }
  while (T.length < n) T.push(0);   // (a pair of empty bytes at the end of the .bin)
  if (T.length !== n) throw new Error('the clips do not fill the file: ' + T.length + ' of ' + n);
  const z = zlib.gzipSync(Buffer.concat([Buffer.from(T.map(x => x & 255)), Buffer.from(T.map(x => x >> 8))]), { level: 9, memLevel: 9 }), back = exports.unpack(j, z); if (!back.equals(bin.subarray(0, n * 2))) throw new Error('does not come back the same'); return z;
};
if (require.main === module) {
  const [from, to] = process.argv.slice(2), t = fs.readFileSync(from + '.json', 'utf8'), b = fs.readFileSync(from + '.bin'), z = exports.pack(JSON.parse(t), b);
  fs.writeFileSync(to + '.pack', z); if (path.resolve(from) !== path.resolve(to)) fs.writeFileSync(to + '.json', t); console.log(to + '.pack', b.length, '->', z.length);
}
