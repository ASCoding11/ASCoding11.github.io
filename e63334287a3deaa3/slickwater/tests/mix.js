// node tests/play.js tests/mix.js: how loud whole scenes of the real game are, in LUFS, at the settings a new player has. Wanted: ordinary play -20 to -34, a fight louder
// than the street by 6 or more, the radio over the engine, and nothing that reaches full scale. (Loudness: K-weighted 0.4 s blocks, the quiet ones left out, as ffmpeg's ebur128.)
await ev(async () => { RP.Audio.init(); await __RP__.start('new'); RP.Audio.hold(false); await RP.Audio.load(['voices', 'score', 'stings', 'cars', 'avenue', 'street', 'crowd', 'calm', 'town', 'river']); await RP.PlaceSound.fetch(); RP.emit('speech', false); });
await p.waitForTimeout(9000);
const scene = (name, sec, f) => ev(async ([name, sec, src]) => {
  const A = RP.Audio, c = A.ctx, a = c.createBiquadFilter(), b = c.createBiquadFilter(), ch = c.createChannelSplitter(2), an = [0, 1].map(() => { const x = c.createAnalyser(); x.fftSize = 16384; return x; }), raw = c.createAnalyser(); raw.fftSize = 16384;
  a.type = 'highshelf'; a.frequency.value = 1650; a.gain.value = 4; b.type = 'highpass'; b.frequency.value = 38; b.Q.value = 0; A.end.connect(a); a.connect(b); b.connect(ch); ch.connect(an[0], 0); ch.connect(an[1], 1); A.end.connect(raw);
  const go = (0, eval)('(' + src + ')')(), L = [], d = new Float32Array(16384), P = RP.G.player; let pk = 0, last = performance.now(), t0 = last; await new Promise(r => setTimeout(r, 400));
  while (performance.now() - t0 < sec * 1000) { await new Promise(r => setTimeout(r, 300)); const n = performance.now(), dt = (n - last) / 1000; last = n; if (go) go((n - t0) / 1000); RP.Radio.step(dt, P.vehicle || P.car || null, P.pos); RP.Music.update(dt); { const q = RP.R.camera.position; A.listen(RP.R.camera); RP.CitySound.tick(q.x, q.y, q.z, dt); RP.PlaceSound.tick(q.x, q.y, q.z, dt); RP.Motor.tick(q, dt); } let s = 0; an.forEach(x => { x.getFloatTimeDomainData(d); let q = 0; d.forEach(v => { q += v * v; }); s += q / d.length; }); L.push(s); raw.getFloatTimeDomainData(d); d.forEach(v => { pk = Math.max(pk, Math.abs(v)); }); }
  A.end.disconnect(a); A.end.disconnect(raw); const loud = L.filter(v => v > 1e-7), m = loud.reduce((x, y) => x + y, 0) / loud.length, g = loud.filter(v => v > m / 10); return [name, +(-0.691 + 10 * Math.log10(g.reduce((x, y) => x + y, 0) / g.length)).toFixed(1), +(20 * Math.log10(pk + 1e-9)).toFixed(1)];
}, [name, sec, String(f)]);
const R = {}, S = async (n, s, f) => { await ev(() => { RP.emit('speech', false); }); await p.waitForTimeout(700); const r = await scene(n, s, f); R[n] = r[1]; log(r[0].padEnd(34) + ' ' + r[1] + ' LUFS, peak ' + r[2]); ok(n + ' stays under full scale', r[2] < -0.2); };
await ev(() => { const P = RP.G.player; RP.Radio.tune('off'); window.__veh = P.vehicle; P.vehicle = null; });      // (the story starts at the wheel with the radio on; these are on foot)
await S('standing in the street', 7, () => { RP.Music.start(); RP.Music.force = 0; });      // (without music)
await S('a job on foot', 6, () => { RP.emit('mission', 'x', 'start'); RP.Music.force = 0; });
await S('somebody speaks 4 m away', 5, () => { const q = RP.G.player.pos; let n = 0; return t => { if (t > n * 1.6) { n++; RP.Audio.say(['police.stop', 'crowd.bump', 'police.on'][n % 3], { who: n, pos: { x: q.x + 4, y: q.y + 1.6, z: q.z } }); } }; });
await S('hunted on foot', 6, () => { RP.Music.force = 1; });
await S('a gunfight with the chase music', 7, () => { RP.Music.force = 2; const q = RP.G.player.pos; let i = 0; return t => { i++; if (i % 6 < 4) { RP.Audio.shot('pistol', null, { own: true }); RP.Audio.impact('stone', { x: q.x + 12, y: 1, z: q.z }); } else RP.Audio.shot('smg', { x: q.x + 18, y: 1.4, z: q.z + 5 }); }; });
await ev(() => { RP.Music.force = 0; RP.emit('mission', 'x', 'quit'); RP.G.player.vehicle = window.__veh; RP.Radio.tune('off'); }); await p.waitForTimeout(1500);
await S('sitting in a car, radio off', 5, () => {});
const tune = async (id, n) => { await ev(async ([id, n]) => { const P = RP.G.player; RP.Radio.tune(id); for (let i = 0; i < (n || 16); i++) { RP.Radio.step(0.25, P.vehicle || null, P.pos); await new Promise(r => setTimeout(r, 250)); } }, [id, n]); };      // (a station takes a moment to come in)
await tune('base', 120); await S('sitting in a car, radio on', 14, () => {});
await tune('desk'); await S('the news in a car', 6, () => {});
ok('ordinary play is between -20 and -34', ['standing in the street', 'a job on foot', 'hunted on foot', 'sitting in a car, radio on', 'the news in a car'].every(k => R[k] < -20 && R[k] > -34));
ok('a fight stands out by 6 or more', R['a gunfight with the chase music'] - R['standing in the street'] >= 6); ok('the radio is over the engine', R['sitting in a car, radio on'] - R['sitting in a car, radio off'] > 3);
