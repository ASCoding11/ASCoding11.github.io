#!/usr/bin/env node
/* Runs every recipe in recipes.js and packs the finished sounds for the game:
 *
 *   node make.js <folder with the cut recordings, from cut.py, or - for none> <out folder> [--wav folder] [--only pattern]
 *
 * Writes three MP3s and sfx.json. own.mp3 (stereo) has your own guns and how they ring on, hi.mp3 (mono) what is near,
 * lo.mp3 (mono, half the sample rate) loops and what comes from far off. In each, the sounds lie end to end; js/audio.js
 * plays them straight out of the decoded file. sfx.json says where each variant starts and how long it is, in seconds.
 * A click at 0.1 s marks the start: decoders put a different bit of silence in front of an MP3, and the game measures it by
 * finding the click. A loop has a little of its own end before it and of its own start after it, so its seam survives the MP3.
 * --wav also writes each sound as a WAV; --only does just the names that match, and then packs nothing. Prints how long and how
 * loud each one is (the loudest 50 ms and 400 ms, in dB, weighted like the ear). Needs ffmpeg. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), S = require('./recipes.js'), D = require('./dsp.js').D;
const arg = process.argv.slice(2), opt = (n) => { const i = arg.indexOf(n); return i < 0 ? null : arg.splice(i, 2)[1]; }, wavs = opt('--wav'), only = opt('--only'), [src, out] = arg;
if (!src || !out) { console.error('node make.js <cuts or -> <out folder> [--wav folder] [--only pattern]'); process.exit(1); }
const MARK = 0.1, GAP = 0.055, EDGE = 0.04, SETS = { own: { sr: 44100, ch: 2, q: 3 }, hi: { sr: 44100, ch: 1, q: 4 }, lo: { sr: 22050, ch: 1, q: 3 } };

function readWav(f) { const b = fs.readFileSync(f), at = b.indexOf('data') + 8, n = (b.length - at) >> 1, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = b.readInt16LE(at + i * 2) / 32767; return o; }
function writeWav(f, ch, sr) {
  const n = ch[0].length, c = ch.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[j][i])) * 32767), 44 + (i * c + j) * 2);
  fs.writeFileSync(f, b);
}

if (src !== '-') { const bank = {}; fs.readdirSync(src).filter((f) => f.endsWith('.wav')).forEach((f) => { bank[f.slice(0, -4)] = readWav(path.join(src, f)); }); S.setBank(bank); console.log(Object.keys(bank).length + ' recordings'); }
if (wavs) fs.mkdirSync(wavs, { recursive: true });
const table = { mark: MARK, own: {}, hi: {}, lo: {}, loops: [], notes: S.notes }, rolls = {}, at = {};
for (const id in SETS) { const s = SETS[id], n = Math.round(0.3 * s.sr), a = Array.from({ length: s.ch }, () => new Float32Array(n)); a.forEach((c) => { const k = Math.round(MARK * s.sr); c[k] = 0.98; c[k + 1] = -0.98; }); rolls[id] = [a]; at[id] = n; }
S.order.forEach((name) => {
  if (only && !new RegExp(only).test(name)) return;
  const d = S.defs[name], row = []; let id;
  for (let v = 0; v < d.vars; v++) {
    const r = S.render(name, v), n = r.ch[0].length; r.ch.forEach((c) => { for (let i = 0; i < n; i++) if (!isFinite(c[i])) throw new Error(name + ' ' + v + ': not a number'); });
    id = r.ch.length > 1 ? 'own' : r.sr < 44100 ? 'lo' : 'hi'; const s = SETS[id], e = r.loop ? Math.round(EDGE * r.sr) : 0, gap = Math.round(GAP * r.sr);
    row.push((n / r.sr).toFixed(2) + ' s ' + D.loud(r.ch[0], 0.05, r.sr).toFixed(1) + '/' + D.loud(r.ch[0], 0.4, r.sr).toFixed(1));
    if (wavs) writeWav(path.join(wavs, name + '_' + v + '.wav'), r.ch, r.sr);
    rolls[id].push(Array.from({ length: s.ch }, (_, j) => { const c = r.ch[j] || r.ch[0], o = new Float32Array(n + 2 * e + gap); if (e) { o.set(c.subarray(n - e), 0); o.set(c.subarray(0, e), e + n); } o.set(c, e); return o; }));
    (table[id][name] = table[id][name] || []).push(+((at[id] + e) / r.sr).toFixed(6), +(n / r.sr).toFixed(6)); at[id] += n + 2 * e + gap;
  }
  if (d.loop) table.loops.push(name);
  console.log(name.padEnd(14), id.padEnd(4), row.join(' | '));
});
if (!only) {
  fs.mkdirSync(out, { recursive: true });
  for (const id in SETS) {
    const s = SETS[id], n = at[id], b = new Float32Array(n * s.ch); let p = 0; rolls[id].forEach((r) => { const m = r[0].length; for (let j = 0; j < s.ch; j++) for (let i = 0; i < m; i++) b[(p + i) * s.ch + j] = r[j][i]; p += m; });
    const f = path.join(out, id + '.mp3'); cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(s.sr), '-ac', String(s.ch), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', String(s.q), f], { input: Buffer.from(b.buffer) });
    console.log(id + ': ' + (n / s.sr).toFixed(1) + ' s, ' + Math.round(fs.statSync(f).size / 1024) + ' KB, ' + (n * s.ch * 4 / 1048576).toFixed(1) + ' MB once decoded');
  }
  fs.writeFileSync(path.join(out, 'sfx.json'), JSON.stringify(table)); console.log('sfx.json: ' + Math.round(fs.statSync(path.join(out, 'sfx.json')).size / 1024) + ' KB, ' + S.order.length + ' sounds');
}
