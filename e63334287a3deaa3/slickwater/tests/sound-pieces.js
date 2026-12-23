// node tests/play.js tests/sound-pieces.js: a street, a siren and the score are heard in pieces of four seconds (js/audio.js, A.stream): is that, sample for sample, the recording itself, with no
// gap or click where two pieces meet or where a loop goes round?
await ev(async () => { RP._noDraw = true; RP.Audio.init(); await __RP__.start('new'); RP.Audio.hold(false); });
const r = await ev(async () => {
  const A = RP.Audio, c = new AudioContext({ sampleRate: 32000 }); RP.live = false; A.use(c); A.hold(false); await A.load(['street', 'far', 'score', 'jazzdoor']); const url = URL.createObjectURL(new Blob(['registerProcessor("rec",class extends AudioWorkletProcessor{process(i){this.port.postMessage(i[0][0]?i[0][0].slice():null);return true}})'], { type: 'text/javascript' })); await c.audioWorklet.addModule(url); const out = {};
  for (const [name, o, secs] of [['street', { from: 0.12, loop: true }, 11], ['street', { from: 22, loop: true }, 9], ['jazzdoor', { from: 15, loop: true }, 10], ['siren.near', { from: 0 }, 14], ['score.bed', { from: 7, loop: true }, 6]]) {
    const n = new AudioWorkletNode(c, 'rec'), got = [], g = c.createGain(), clip = A.clips[name][0]; n.port.onmessage = e => { if (e.data) got.push(e.data); }; g.connect(n); n.connect(c.destination); const gaps = A.mem.gaps, S = A.stream(clip, g, Object.assign({ at: c.currentTime + 0.3 }, o)); await new Promise(q => setTimeout(q, secs * 1000)); S.stop(); g.disconnect();
    const y = new Float32Array(got.length * 128); got.forEach((b, i) => y.set(b, i * 128)); let a = 0; while (a < y.length && y[a] === 0) a++; const raw = await (await fetch(A.base + ({ 'siren.near': 'far', 'score.bed': 'score' }[name] || name) + '.mp3')).arrayBuffer(), W = await new OfflineAudioContext(1, 1, 32000).decodeAudioData(raw);
    // (the recorder mixes nothing: channel 0 against channel 0)
    const w = W.getChannelData(0), late = RP.Unpack.late * 32000 / clip.p.hz, L = clip.loop, N = Math.floor((secs - 1.5) * 32000); let best = null; for (let s = -40; s <= 40; s++) { let e = 0, p = 0; for (let i = 0; i < 4000; i++) { const t = (clip.t + o.from) * 32000 + late + i + s, v = w[Math.round(t)]; e += (y[a + i] - v) ** 2; p += v * v; } if (!best || e / p < best[1]) best = [s, e / p]; }
    let e = 0, p = 0, worst = 0, at = 0, be = 0; for (let i = 0; i < N; i++) { let t = o.from + i / 32000; if (o.loop) while (t >= 0.12 + L) t -= L; const v = w[Math.round((clip.t + t) * 32000 + late + best[0])], d = Math.abs(y[a + i] - v); e += d * d; p += v * v; if (d > worst) { worst = d; at = i / 32000; } }
    out[name + ' from ' + o.from] = { shift: best[0], db: +(10 * Math.log10(e / p)).toFixed(1), worst: +worst.toFixed(4), at: +at.toFixed(2), rms: +Math.sqrt(p / N).toFixed(4), gaps: A.mem.gaps - gaps };
  } return out;
});
for (const k in r) { log(k + ' ' + JSON.stringify(r[k])); ok(k + ': as recorded', r[k].db < -25 && !r[k].gaps); }
