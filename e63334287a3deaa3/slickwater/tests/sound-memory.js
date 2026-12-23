// node tests/play.js tests/sound-memory.js    how much sound is unpacked at the worst moment, and how much came too late. In real time, on the real clock, about three minutes: six places, a drive with
// the radio on, a chase with a gunfight, a talk. Q=low|medium|high, TOUCH=1. The megabytes are counted twice: by js/audio.js itself, and here, from every AudioBuffer made and not yet collected.
await ev(() => {
  const F = window.__bufs = { live: new Map(), n: 0, made: 0 }, R = new FinalizationRegistry(k => F.live.delete(k)), B = BaseAudioContext.prototype, note = b => { const k = ++F.n, mb = b.length * b.numberOfChannels * 4 / 1e6; F.live.set(k, mb); F.made += mb; R.register(b, k); return b; }, d = B.decodeAudioData, c = B.createBuffer;
  B.createBuffer = function () { return note(c.apply(this, arguments)); }; B.decodeAudioData = function (a, ok, no) { return d.call(this, a).then(b => { note(b); if (ok) ok(b); return b; }, e => { if (no) no(e); else throw e; }); };
});
await ev(async () => { RP._noDraw = true; RP.Audio.init(); await __RP__.start('new'); RP.Audio.hold(false); RP.Run.quit(); RP.Talk.hush(); });
const cdp = await p.context().newCDPSession(p), top = { a: 0, b: 0 }; const rows = [];
const run = async (name, s, f, a) => {
  const r = await ev(async ([s, src, a]) => {
    const A = RP.Audio, P = RP.G.player, go = src && (0, eval)('(' + src + ')'), m0 = Object.assign({}, A.mem); if (go) await go(a); let t = performance.now(), end = t + s * 1000, w = 0; A.mem.top = 0;
    while (performance.now() < end) { await new Promise(q => setTimeout(q, 60)); const n = performance.now(), dt = Math.min(.25, (n - t) / 1000); t = n; if (window.__each) __each(dt); __RP__.step(Math.max(1, Math.round(dt * 20)), .05); const c = RP.R.camera.position; A.listen(RP.R.camera); RP.CitySound.tick(c.x, c.y, c.z, dt); RP.PlaceSound.tick(c.x, c.y, c.z, dt); RP.Motor.tick(c, dt); RP.Radio.step(dt, P.vehicle || P.car || null, P.pos); RP.Music.update(dt); }
    const k = {}; for (const q of ['late', 'slow', 'gaps', 'played', 'unpacked']) k[q] = A.mem[q] - m0[q]; return Object.assign({ top: +A.mem.top.toFixed(1), now: +A.unpacked().toFixed(1), clips: +A.mem.clips.toFixed(1), pieces: +A.mem.pieces.toFixed(1) }, k);
  }, [s, f ? String(f) : '', a]);
  await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(150); r.alive = await ev(() => +[...__bufs.live.values()].reduce((x, y) => x + y, 0).toFixed(1)); top.a = Math.max(top.a, r.top); top.b = Math.max(top.b, r.alive); rows.push(r); log(name.padEnd(28) + JSON.stringify(r));
};
await run('the first half minute', 25);
for (const [n, x, z, h] of [['Chinatown at noon', 1260, 4660, 12], ['Times Square, 8 pm', 20, -260, 20], ['the Battery', 860, 6540, 17], ['the East River by the drive', 2300, 3020, 9], ['the Village, midnight', -300, 3020, 0]]) await run(n, 12, async ([x, z, h]) => { RP.G.player.vehicle = null; await __RP__.go(x, z, 0); RP.Clock.h = h; }, [x, z, h]);
await run('driving, the radio on', 20, async () => { await __RP__.go(580, 1500, 0, { car: 'muscle' }); RP.Radio.tune('desk'); });
await run('a chase, shots, a crash', 25, async () => { let k = 0, u = 0; RP.emit('heat', 3); RP.Music.force = 2; window.__each = dt => { const q = RP.G.player.pos, A = RP.Audio; k += dt; if (k > .12) { k = 0; u++; if (u % 8 < 5) A.shot(['pistol', 'smg', 'rifle', 'shotgun'][(u >> 4) % 4], u % 3 ? { x: q.x + 20, y: 1.4, z: q.z + 9 } : null, { own: !(u % 3) }); A.impact(['stone', 'metal', 'glass', 'car', 'wood'][u % 5], { x: q.x + 5, y: 1, z: q.z }, 1 + (u % 40 === 0)); if (u % 30 === 0) A.patrol(['Control. Stay sharp, everybody.', 'No sign of them. Back to your beats.', 'Send the big ones. Now.'][(u / 30) % 3 | 0]); if (u % 25 === 0) A.say(['police.stop', 'crowd.fright', 'guard.spot'][(u / 25) % 3 | 0], { who: u, pos: { x: q.x + 4, y: 1.6, z: q.z } }); } }; });
await run('afterwards, on foot', 12, async () => { window.__each = null; RP.Music.force = 0; RP.G.player.vehicle = null; });
const sum = k => rows.reduce((s, r) => s + r[k], 0), cap = await ev(() => RP.Audio.cap()), pack = await ev(() => RP.Audio.packed());
log(`worst: ${top.a} MB counted by the game (its limit ${cap}), ${top.b} MB of buffers still held by the page's own code after a clean-up (what only a playing sound holds isn't in it); ${pack.toFixed(1)} MB of mp3 kept. ${sum('played')} sounds: ${sum('slow')} up to 150 ms late, ${sum('late')} left out as too late; ${sum('gaps')} gaps in what runs on; ${sum('unpacked')} clips unpacked`);
ok('at most 60 MB unpacked', top.a <= 60 && top.b <= 66); ok('hardly anything is left out', sum('late') <= sum('played') * .01); ok('no gaps', sum('gaps') <= 2);
