/*
 * The whole city's ground as one picture, a metre a cell (for find.js): the class under every metre, read from the tiles just as the game
 * reads them (js/city/worker.js itself, run here).   require('./ground')() → { K, T: how tall in m, X0, Z0, W, H, at(x, z), props: [[kind, x, z, yaw, v1, v2]] }
 */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), G = path.join(__dirname, '../..');
module.exports = function (cache) {   // cache: a folder to keep the answer in (it takes a minute)
  if (cache && fs.existsSync(cache + '/ground.json')) { const g = JSON.parse(fs.readFileSync(cache + '/ground.json')); g.K = new Uint8Array(fs.readFileSync(cache + '/ground.bin')); g.T = new Uint8Array(fs.readFileSync(cache + '/tall.bin')); return done(g); }
  const ctx = { self: {}, console, TextDecoder, DataView, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, ArrayBuffer, Map, Math }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(G + '/js/city/worker.js', 'utf8').replace("'use strict';", ''), ctx);
  const X0 = -1792, Z0 = -5376, W = 6656, H = 12544, K = new Uint8Array(W * H).fill(255), T = new Uint8Array(W * H), props = [], OVER = {};
  { const b = fs.readFileSync(G + '/assets/city/over.bin'), q = b[0] === 31 ? zlib.gunzipSync(b) : b, V = new DataView(q.buffer, q.byteOffset, q.byteLength); for (let o = 0; o < q.length;) { const n = V.getUint32(o + 2, true); OVER[V.getInt8(o) + '_' + V.getInt8(o + 1)] = new Uint8Array(q.subarray(o + 6, o + 6 + n)).slice(); o += 6 + n; } }   // (roofs that reach over from the next tile)
  for (const f of fs.readdirSync(G + '/assets/city/t')) {
    const m = f.match(/^(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const tx = +m[1], tz = +m[2], b = zlib.gunzipSync(fs.readFileSync(G + '/assets/city/t/' + f)), t = ctx.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), pn = ctx.painted(t, {}), h = ctx.heights(t, { over: OVER[tx + '_' + tz] }), k = ctx.solid(ctx.kinds(t), h.h, null), ox = tx * 256 - X0, oz = tz * 256 - Z0;
    if (ox < 0 || oz < 0 || ox + 256 > W || oz + 256 > H) continue;
    for (let z = 0; z < 256; z++) for (let x = 0; x < 256; x++) { let c = k[(z * 2 + 1) * 512 + x * 2 + 1]; if (c < 18 && h.h[z * 256 + x] > 90) c = 254; K[(oz + z) * W + ox + x] = c; T[(oz + z) * W + ox + x] = Math.min(255, h.h[z * 256 + x] >> 6); }   // (a roof over it: a building, whatever the ground under it is called)
    const P = ctx.props(t, tx * 256 + 128, tz * 256 + 128); for (const q in P) for (let i = 0; i < P[q].length; i += 6) props.push([+q, P[q][i], P[q][i + 2], P[q][i + 3], P[q][i + 4], P[q][i + 5]]);
  }
  if (cache) { fs.writeFileSync(cache + '/ground.json', JSON.stringify({ X0, Z0, W, H, props })); fs.writeFileSync(cache + '/ground.bin', K); fs.writeFileSync(cache + '/tall.bin', T); }
  return done({ K, T, X0, Z0, W, H, props });
};
function done(g) { g.at = (x, z) => { const i = Math.floor(x - g.X0), j = Math.floor(z - g.Z0); return i < 0 || j < 0 || i >= g.W || j >= g.H ? 255 : g.K[j * g.W + i]; }; return g; }
