// what the ground is, every half a metre, as the game itself reads it: node kinds.js <folder> -> kinds.bin (512 x 512 bytes a tile) and kinds.json (which tile where). For paint.py.
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), G = path.join(__dirname, '..', '..'), out = process.argv[2];
const box = { self: {}, TextDecoder, DataView, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, ArrayBuffer, Math, JSON, console }; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(G, 'js/city/worker.js'), 'utf8') + '\nself.read = function (b) { return kinds(unpack(b)); };', box);
const dir = path.join(G, 'assets/city/t'), at = {}, f = fs.openSync(path.join(out, 'kinds.bin'), 'w'); let n = 0;
for (const name of fs.readdirSync(dir).sort()) { if (!name.endsWith('.bin')) continue; const b = zlib.gunzipSync(fs.readFileSync(path.join(dir, name))), k = box.self.read(new Uint8Array(b).buffer); fs.writeSync(f, Buffer.from(k.buffer, k.byteOffset, k.byteLength)); at[name.replace('.bin', '')] = n++; }
fs.closeSync(f); fs.writeFileSync(path.join(out, 'kinds.json'), JSON.stringify(at)); console.log(n, 'tiles');
