/*
 * The whole city as one picture for the maps (assets/city/map.png): 4 m a pixel, 1,664 x 3,136, north up, its corner at x -1792, z -5376.
 * Each pixel is what most of its 16 square metres are: a number, not a colour, so the maps can paint it as they like (the PNG's own
 * palette is only there to look at it): 0 river and harbour, 1 paved ground, 2 street, 3 park, 4 lake or pool, 5 houses, 6 taller, 7 towers
 * (over 25 and 90 m), 8 pier or boardwalk, 9 sports ground. Run it whenever the tiles change:
 *   node tools/city/overview.js
 */
const fs = require('fs'), zlib = require('zlib'), path = require('path'), R = path.join(__dirname, '../..'), dir = path.join(R, 'assets/city/t');
global.self = global; global.importScripts = () => {}; global.onmessage = null; (0, eval)(fs.readFileSync(path.join(R, 'js/city/worker.js'), 'utf8').replace("'use strict';", ''));
const X0 = -7, Z0 = -21, NX = 26, NZ = 49, S = 64, W = NX * S, H = NZ * S, pic = Buffer.alloc(W * H);
// ground class (js/city/ground.js) to what the map shows
const OF = [2, 1, 1, 1, 3, 1, 1, 2, 1, 8, 9, 3, 3, 9, 4, 4, 9, 8, 1];
for (const f of fs.readdirSync(dir)) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(dir, f))), t = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), [tx, tz] = f.replace('.bin', '').split('_').map(Number), K = kinds(t), h = heights(t, {}).h; solid(K, h);
  const ox = (tx - X0) * S, oz = (tz - Z0) * S, n = new Uint8Array(10);
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    n.fill(0); let top = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {                                      // (kinds: half a metre a cell; heights: a metre)
      const k = K[(z * 8 + j) * 512 + x * 8 + i], y = h[(z * 4 + (j >> 1)) * 256 + x * 4 + (i >> 1)]; if (y || k === 254) { n[5]++; top = Math.max(top, y / 64); } else n[k === 255 ? 0 : OF[k] == null ? 1 : OF[k]]++;
    }
    let best = 0; for (let i = 1; i < 10; i++) if (n[i] > n[best]) best = i; if (best === 5) best = top > 90 ? 7 : top > 25 ? 6 : 5; pic[(oz + z) * W + ox + x] = best;
  }
}
const PAL = ['14304a', '7f8490', 'aab0ba', '3f6b45', '2b5f7d', '4c566b', '5a6580', '6f7ca0', '8a7864', '7a6a52'], crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(type, 4); d.copy(b, 8); let c = 0xffffffff; for (let i = 4; i < 8 + d.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + d.length); return b; };
const hd = Buffer.alloc(13); hd.writeUInt32BE(W, 0); hd.writeUInt32BE(H, 4); hd[8] = 4; hd[9] = 3;
const raw = Buffer.alloc((W / 2 + 1) * H); for (let z = 0; z < H; z++) for (let x = 0; x < W; x += 2) raw[z * (W / 2 + 1) + 1 + x / 2] = pic[z * W + x] << 4 | pic[z * W + x + 1];
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('PLTE', Buffer.from(PAL.join(''), 'hex')), chunk('IDAT', zlib.deflateSync(raw, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync(path.join(R, 'assets/city/map.png'), png); console.log(W + ' x ' + H, (png.length / 1024).toFixed(0) + ' kB');
