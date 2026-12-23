#!/usr/bin/env node
/* Runs the game's sound recipes (js/sfx.js) outside a browser, to look at and measure them:
 *   node render.js <folder with sfx.mp3 and sfx.json, or - for none> <out folder or -> [name pattern]
 * Writes each sound as a WAV and prints its length, the loudest 50 ms and 400 ms (dB, weighted like the ear) times its level in
 * the mix (vol), and how long it took to make. Needs ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
globalThis.window = globalThis; const js = path.join(__dirname, '../../js/'); require(js + 'dsp.js'); require(js + 'sfx.js');
const RP = globalThis.RP, S = RP.Sfx, D = RP.DSP.D, [src, out, pat] = process.argv.slice(2);
if (src !== '-') {
  const raw = cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(src, 'sfx.mp3'), '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], { maxBuffer: 1 << 28 });
  S.setBank(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), JSON.parse(fs.readFileSync(path.join(src, 'sfx.json'), 'utf8')));
  console.log('decoder delay', (S.shift() * 1000).toFixed(2), 'ms');
}
function wav(f, ch, sr) {
  const n = ch[0].length, c = ch.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[j][i])) * 32767), 44 + (i * c + j) * 2);
  fs.writeFileSync(f, b);
}
if (out !== '-') fs.mkdirSync(out, { recursive: true });
let total = 0, bytes = 0; const re = pat ? new RegExp(pat) : null;
S.order.forEach((name) => {
  if (re && !re.test(name)) return; const d = S.defs[name], row = [];
  for (let v = 0; v < d.vars; v++) {
    const t = process.hrtime.bigint(), r = S.render(name, v), ms = Number(process.hrtime.bigint() - t) / 1e6; total += ms; r.ch.forEach((c) => { bytes += c.length * 4; });
    let bad = 0; r.ch.forEach((c) => { for (let i = 0; i < c.length; i++) if (!isFinite(c[i])) bad++; });
    const g = 20 * Math.log10(d.vol); row.push((r.ch[0].length / r.sr).toFixed(2) + 's ' + (D.loud(r.ch[0], 0.05, r.sr) + g).toFixed(1) + '/' + (D.loud(r.ch[0], 0.4, r.sr) + g).toFixed(1) + ' ' + ms.toFixed(0) + 'ms' + (bad ? ' NaN!' : ''));
    if (out !== '-') wav(path.join(out, name + '_' + v + '.wav'), r.ch, r.sr);
  }
  console.log(name.padEnd(15), row.join(' | '));
});
console.log('all:', (total / 1000).toFixed(1), 's to make,', (bytes / 1048576).toFixed(1), 'MB');
