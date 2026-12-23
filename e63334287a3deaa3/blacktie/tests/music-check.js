// The music (js/music.js). From the repo root: NODE_PATH=$(npm root -g) node e63334287a3deaa3/blacktie/tests/music-check.js [sound|mood|setting]
// sound: every layer rendered on its own clock: nothing clips, each mood is fuller than the last, and no layer is silent. WAV=folder saves a minute of it to listen to.
// mood: silent before the first press and on the title, then calm, tense and fight as the guards change, still when paused. setting: the slider, and off means off.
const { ok, page, run } = require('./lib'), fs = require('fs');
const play = p => p.evaluate(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); __RP__.start('villa'); });
const wait = ms => new Promise(r => setTimeout(r, ms));
run({
  async sound(b) {
    const p = await page(b), r = await p.evaluate(async wav => {
      const M = RP.Music, SR = 22050, MIX = { calm: [1, 0, 0], tense: [0.55, 1, 0], fight: [0.4, 0.75, 1], onlyTense: [0, 1, 0], onlyFight: [0, 0, 1] }, out = {};
      for (const k in MIX) {
        const c = new OfflineAudioContext(1, SR * 42, SR), B = M.Band(c, c.destination); B.layers.forEach((g, i) => { g.gain.value = MIX[k][i]; });
        for (let n = 0; n * M.EIGHTH < 41; n++) B.step(n, n * M.EIGHTH + 0.01, MIX[k].map(v => v > 0));
        const d = (await c.startRendering()).getChannelData(0); let s = 0, top = 0, gap = 0, g = 0; for (let i = 0; i < SR * 40; i++) { const v = Math.abs(d[i]); s += v * v; if (v > top) top = v; if (v < 0.0004) { g++; if (g > gap) gap = g; } else g = 0; }
        out[k] = { rms: Math.sqrt(s / (SR * 40)), top, gap: gap / SR }; if (wav && MIX[k][0]) out[k].pcm = Array.from(d.subarray(0, SR * 21), v => Math.max(-32767, Math.min(32767, Math.round(v * 32767 * 1.2))));
      }
      return out;
    }, !!process.env.WAV);
    if (process.env.WAV) { const pcm = Int16Array.from([].concat(r.calm.pcm, r.tense.pcm, r.fight.pcm)), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length * 2, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(22050, 24); h.writeUInt32LE(44100, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length * 2, 40); fs.writeFileSync(process.env.WAV + '/00x-music.wav', Buffer.concat([h, Buffer.from(pcm.buffer)])); }
    for (const k in r) { delete r[k].pcm; ok(r[k].rms > 0.01 && r[k].gap < 1, k + ' can be heard, with no hole in it', r[k]); ok(r[k].top < 0.98, k + ' does not clip', r[k]); }
    ok(r.calm.rms < r.tense.rms && r.tense.rms < r.fight.rms, 'each mood is fuller than the one before', r); console.log(JSON.stringify(r));
  },
  async mood(b) {
    const p = await page(b); ok(await p.evaluate(() => !RP.Audio.ok && !RP.Audio.ctx), 'nothing can sound before the first press');
    await p.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await wait(400);
    ok(await p.evaluate(() => RP.Audio.ctx.state === 'suspended' && !RP.Music.booked), 'a press on the title starts no sound', await p.evaluate(() => RP.Audio.ctx.state));
    await play(p); await wait(300); const go = n => p.evaluate(async n => { RP._noDraw = true; for (let i = 0; i < n; i++) { __RP__.step(1, 1 / 30); if (i % 6 === 5) await new Promise(r => setTimeout(r, 40)); } return { mood: RP.Music.name, booked: RP.Music.booked, state: RP.Audio.ctx.state, t: RP.Audio.ctx.currentTime, alert: RP.Alert.level }; }, n);
    let s = await go(30); ok(s.state === 'running' && s.mood === 'calm' && s.booked > 0, 'sneaking: calm', s);
    // the guards by hand, so nothing depends on where they happen to walk
    const guards = (st, sees, seen) => p.evaluate(([st, sees, seen]) => { const G = RP.G; RP.AI.step = () => {}; RP.Alert.step = () => {}; G.player.hp = 1e6; G.guards.forEach((g, i) => { g.state = i ? 'idle' : st; g.sees = !i && sees; if (!i) g.pos.set(G.player.pos.x + 20, G.player.pos.y, G.player.pos.z); }); RP.Alert.level = seen == null ? 0 : 1; if (seen != null) RP.Alert.seenT = G.time - seen; }, [st, sees, seen]);
    await guards('suspicious', false); s = await go(3); ok(s.mood === 'tense', 'a guard gets suspicious: tense at once', s);
    await guards('combat', true, 0); s = await go(3); ok(s.mood === 'fight', 'seen: the full band at once', s);
    await guards('search', false, 20); s = await go(150); ok(s.mood === 'fight', 'out of sight: it does not drop straight away', s); s = await go(120); ok(s.mood === 'tense', 'then only the search is left', s);
    await guards('idle', false); s = await go(210); ok(s.mood === 'calm', 'and calm again once they give up', s);
    await p.evaluate(() => RP.emit('wantPause')); await wait(400); const a = await go(20); await wait(300); const z = await go(20); ok(a.state === 'suspended' && z.t === a.t && z.booked === a.booked, 'paused: not a note, and the clock stands still', [a, z]);
    await p.evaluate(() => document.getElementById('pResume').click()); await wait(300); s = await go(30); ok(s.state === 'running' && s.booked > z.booked, 'and on again after', s);
    await guards('combat', true, 0); await go(3); await p.evaluate(() => __RP__.start('villa')); ok(await p.evaluate(() => RP.Music.name === 'calm'), 'starting over starts calm');
    await p.evaluate(() => { RP.emit('wantPause'); document.getElementById('pQuit').click(); document.getElementById('pYes').click(); }); await wait(400); ok(await p.evaluate(() => RP.Audio.ctx.state === 'suspended'), 'the title is silent');
  },
  async setting(b) {
    const p = await page(b, { init: () => localStorage.setItem('blacktie:settings', JSON.stringify({ music: 0, volume: 0.8 })) }); await play(p); await p.evaluate(() => __RP__.step(60, 1 / 30));
    ok(await p.evaluate(() => RP.Music.booked === 0), 'off means off: not one note is booked');
    const set = v => p.evaluate(v => { const e = document.getElementById('sM'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); return JSON.parse(localStorage.getItem('blacktie:settings')).music; }, v);
    await p.evaluate(() => { RP.emit('wantPause'); document.getElementById('pSettings').click(); }); ok(await p.evaluate(() => document.getElementById('sM').value === '0' && !!document.getElementById('sM').offsetParent), 'the slider shows the saved value');
    ok(await set(0.6) === 0.6, 'and saves a new one'); await p.evaluate(() => { document.getElementById('setBack').click(); document.getElementById('pResume').click(); }); await wait(300); await p.evaluate(() => __RP__.step(20, 1 / 30)); const n = await p.evaluate(() => RP.Music.booked); ok(n > 0, 'turned up, it plays', n);
    await p.evaluate(() => { RP.emit('wantPause'); document.getElementById('pSettings').click(); }); await set(0); await p.evaluate(() => { document.getElementById('setBack').click(); document.getElementById('pResume').click(); }); await p.evaluate(() => __RP__.step(60, 1 / 30)); ok(await p.evaluate(n => RP.Music.booked === n, n), 'turned off in the middle, it stops');
  }
});
