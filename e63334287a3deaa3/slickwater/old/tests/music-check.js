/* Slickwater music check (js/music.js).  BASE=http://localhost:8816 node tests/music-check.js [notes sound mix moods live setting]   (all without a word)
   notes    ten minutes of every tune read as notes: in key, bass and chords agree, tunes sit on the chords, how much comes back
   sound    every tune and mood rendered through the real audio graph (SW.audio._attach, offline): loudness, peak, holes, balance.  SECS=130 for
            longer ones; WAV=folder saves each as a file to listen to
   mix      music under the engine, a siren, a crash; nothing clips with everything at full
   moods    the right tune for each state, changes on the beat or bar, no flapping, no clicks, the endings after the stingers
   live     ten minutes: sound nodes alive do not pile up; script time per step with music on and off; a real context
   setting  Music and Radio in Settings and the R key, saved; old and damaged saves load; at 0 nothing at all is done
   All of it is measured: nobody has listened. Exit 1 on a failure. */
const fs = require('fs'), path = require('path'), { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8816', PAGE = BASE + '/e63334287a3deaa3/slickwater/?test&manual&only=', SECS = +process.env.SECS || 40, WAV = process.env.WAV, want = process.argv.slice(2);
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

function lib() {                                                       // runs in the page
  const SW = window.SW, SR = 44100, aud = SW.systems.find((s) => s.name === 'audio'), mus = SW.systems.find((s) => s.name === 'music'), start = SW.city.start, X = start.x, Z = start.z, cam = SW.R.camera;
  const U = window.U = { SR: SR, V: (x, z) => ({ x: x, y: 0, z: z }) };
  U.car = (type, x, z, o) => Object.assign({ type: type, spec: { topSpeed: 40 }, pos: U.V(x, z), vel: U.V(0, 0), yaw: 0, speed: 0, ctrl: { throttle: 0, steer: 0, brake: 0, handbrake: false }, siren: false }, o || {});
  U.at = [X, Z];
  // a scene by name, as the game would have it
  U.set = (o) => {
    SW.heat = { level: o.heat || 0, state: o.seen ? 'pursuit' : o.heat ? 'search' : 'clear' }; SW.mission = { active: o.job ? { id: 'x' } : null };
    const v = U.veh = o.car ? U.car('sedan', X, Z + 7) : null; SW.player = { pos: U.V(X, Z), vel: U.V(0, 0), yaw: 0, mode: v ? 'car' : 'foot', vehicle: v }; cam.position.set(X, 3, Z - 7); cam.lookAt(X, 0, Z + 7); cam.updateMatrixWorld(true);
    if (o.radio) SW.settings.radio = o.radio; if (SW.state !== (o.state || 'play')) { const was = SW.state; SW.state = o.state || 'play'; SW.emit('state', SW.state, was); }
  };
  U.render = async (dur, solo, script, step) => {
    const STEP = step || 1 / 20, ctx = new OfflineAudioContext(2, Math.ceil(dur * SR), SR); SW.audio.debug.solo = solo; SW.audio._attach(ctx); aud.reset(); mus.reset(); SW.music.log = [];
    const tick = (t) => { if (script) script(t); aud.frame(STEP, 0); mus.frame(STEP); };
    for (let i = 1; i * STEP < dur - 0.01; i++) ctx.suspend(i * STEP).then(() => { tick(i * STEP); ctx.resume(); });
    tick(0); const b = await ctx.startRendering(); return { L: b.getChannelData(0), R: b.getChannelData(1), log: SW.music.log };
  };
  U.stats = (r, t0, t1) => {
    const a = Math.floor(t0 * SR), z = Math.min(r.L.length, Math.floor(t1 * SR)); let peak = 0, sum = 0, nan = 0, jump = 0, gap = 0, g = 0, clip = 0, bend = 0, lo = 0, mi = 0, hi = 0, l1 = 0, l2 = 0, m1 = 0, m2 = 0;
    const kl = 1 - Math.exp(-2 * Math.PI * 200 / SR), kh = 1 - Math.exp(-2 * Math.PI * 2500 / SR);
    for (let i = a; i < z; i++) {
      const l = r.L[i], q = r.R[i], p = Math.max(Math.abs(l), Math.abs(q)); if (l !== l || q !== q) { nan++; continue; } if (p > peak) peak = p; if (p >= 0.98) clip++; if (p > 0.8) bend++; sum += l * l + q * q; if (i > a) jump = Math.max(jump, Math.abs(l - r.L[i - 1]), Math.abs(q - r.R[i - 1]));
      if (p < 0.0006) { g++; if (g > gap) gap = g; } else g = 0;
      const m = (l + q) / 2; l1 += kl * (m - l1); l2 += kl * (l1 - l2); m1 += kh * (m - m1); m2 += kh * (m1 - m2); lo += l2 * l2; mi += (m2 - l2) * (m2 - l2); hi += (m - m2) * (m - m2);
    }
    const n = Math.max(1, z - a), all = lo + mi + hi || 1; return { db: +(10 * Math.log10(sum / (2 * n) + 1e-18)).toFixed(1), peak: +peak.toFixed(3), jump: +jump.toFixed(4), nan: nan, clip: clip, bend: bend, gap: +(gap / SR).toFixed(2), low: Math.round(100 * lo / all), mid: Math.round(100 * mi / all), high: Math.round(100 * hi / all) };
  };
  U.pcm = (r) => { const n = r.L.length, d = new Int16Array(n * 2); for (let i = 0; i < n; i++) { d[2 * i] = Math.max(-1, Math.min(1, r.L[i])) * 32767; d[2 * i + 1] = Math.max(-1, Math.min(1, r.R[i])) * 32767; } const u = new Uint8Array(d.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
}
const save = (name, b64) => { if (!WAV || !b64) return; const d = Buffer.from(b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.mkdirSync(WAV, { recursive: true }); fs.writeFileSync(path.join(WAV, name + '.wav'), Buffer.concat([h, d])); };

const SCENES = { menu: { state: 'title', radio: 'brine' }, walking: { radio: 'brine' }, brine: { car: 1, radio: 'brine' }, bilge: { car: 1, radio: 'bilge' }, ferry: { car: 1, radio: 'ferry' }, job: { car: 1, job: 1, radio: 'brine' }, 'chase-heat1': { car: 1, heat: 1, seen: 1, radio: 'brine' }, 'chase-heat2': { car: 1, heat: 2, seen: 1, radio: 'brine' }, 'chase-searching': { car: 1, heat: 1, radio: 'brine' } };

const PARTS = {
  async notes(p) {
    const r = await p.evaluate(() => {
      const M = SW.music, out = {};
      for (const id in M.SONGS) {
        const S = M.SONGS[id], secs = 16 * 8 * 60 / S.bpm / 4, N = Math.ceil(600 / secs), o = out[id] = { secs: +secs.toFixed(1), n: 0, off: [], bassBad: 0, bass1: 0, chordBad: 0, strong: 0, strongBad: 0, clash: 0, out: [], shift: 0 }, bars = [], tunes = [], names = [];
        for (let i = 0; i < N; i++) {
          const s = M.section(id, i), again = M.section(id, i); if (JSON.stringify(s) !== JSON.stringify(again)) o.shift++; names.push(s.name);
          s.bars.forEach((b, bi) => {
            const c = b.c.tones, key = [], tune = [], ch = {}, ld = [];
            b.ev.forEach((e) => {
              const pt = S.parts[e.part]; if (!pt || e.k < 0 || e.k > 15 || !(e.v > 0) || !(e.d > 0) || e.n !== e.n) { o.out.push([i, bi, e.part, e.k]); return; } key.push(e.k + e.part + e.n); if (pt.b) return; o.n++;
              const pc = e.n % 12, isC = c.indexOf(pc) >= 0; if (M.SCALE.indexOf(pc) < 0 && !isC) o.off.push([s.name, bi, e.part, e.n, b.c.name]);
              if (pt.l === 1) { if (e.k === 0) { o.bass1++; if (pc !== b.c.root) o.bassBad++; } else if (e.k < 14 && !isC) o.bassBad++; if (e.n < 34 || e.n > 62) o.out.push(['bass', e.n]); }
              else if (e.part === s.lead) { tune.push(e.k + ':' + e.n); ld.push(e); if (e.n < 64 || e.n > 91) o.out.push(['tune', e.n]); if (e.d >= 4) { o.strong++; if (!isC) { o.strongBad++; if (c.some((q) => (pc - q + 12) % 12 === 1)) o.clash++; } } }
              else if (!isC) o.chordBad++;
            });
            ld.sort((a, b2) => a.k - b2.k).forEach((e, j) => { if (j && ld[j - 1].k + ld[j - 1].d > e.k) o.out.push(['over', s.name, bi, e.k]); });
            bars.push(key.sort().join()); tunes.push(tune.sort().join());
          });
        }
        const seen = {}, first = (a) => { const q = {}; let same = 0; a.forEach((k) => { if (!k) return; if (q[k]) same++; q[k] = 1; }); return same; };
        let run = 0, best = 0; for (let lag = 8; lag < bars.length; lag++) { run = 0; for (let j = 0; j + lag < bars.length; j++) { if (bars[j] === bars[j + lag]) { if (++run > best) best = run; } else run = 0; } }
        let tr = 0; for (let lag = 8; lag < tunes.length; lag++) { run = 0; let any = 0; for (let j = 0; j + lag < tunes.length; j++) { if (tunes[j] === tunes[j + lag]) { run++; if (tunes[j]) any++; if (any > tr) tr = any; } else { run = 0; any = 0; } } }
        const withT = tunes.filter(Boolean).length; Object.assign(o, { bars: bars.length, sameBar: +(first(bars) / bars.length * 100).toFixed(1), longest: best, tuneBars: withT, tuneSame: +(first(tunes) / withT * 100).toFixed(1), tuneLongest: tr, rest: +(100 - withT / tunes.length * 100).toFixed(0), form: S.form.length * 8 });
      }
      return out;
    });
    for (const id in r) {
      const o = r[id]; ok(!o.off.length, id + ': all ' + o.n + ' notes in ten minutes are in the key or the chord ' + JSON.stringify(o.off.slice(0, 4))); ok(!o.bassBad && !o.chordBad, id + ': every bar\'s bass starts on the root (' + o.bass1 + ') and bass and chords play the chord'); ok(!o.out.length && !o.shift, id + ': every note is one the band can play, no tune treads on itself, and a section is always the same ' + JSON.stringify(o.out.slice(0, 4)));
      ok(o.clash === 0, id + ': of ' + o.strong + ' long tune notes ' + (o.strong - o.strongBad) + ' are in the chord and ' + o.clash + ' rub a semitone above it'); ok(o.sameBar < 25 && o.longest <= 8, id + ': ' + o.bars + ' bars, ' + o.sameBar + '% note for note like an earlier one, longest stretch repeated ' + o.longest + ' bars'); ok(o.tuneLongest <= 9 && o.rest >= 10, id + ': the tune alone: ' + o.tuneSame + '% of its bars come back, at most ' + o.tuneLongest + ' in a row; it rests in ' + o.rest + '% of bars; the plan is ' + o.form + ' bars long');
    }
  },
  async sound(p) {
    const res = {};
    for (const k in SCENES) {
      const r = await p.evaluate(async ([o, secs, wav]) => { U.set(o); const r = await U.render(secs, ['none'], null); return { s: U.stats(r, 1, secs), now: SW.music.now, mix: SW.music.mix, wav: wav ? U.pcm(r) : null }; }, [SCENES[k], SECS, !!WAV]);
      save(k, r.wav); const s = res[k] = r.s; ok(s.db > -46 && s.db < -26 && s.peak < 0.5 && !s.nan, k + ' (' + r.now + ', ' + r.mix + '): ' + JSON.stringify(s)); ok(s.gap < 1.2, k + ': no hole longer than ' + s.gap + ' s');
    }
    ok(res.walking.db < res.brine.db, 'walking is softer than driving'); ok(res['chase-searching'].db < res['chase-heat1'].db - 1.5 && res['chase-heat1'].db < res['chase-heat2'].db, 'a chase grows: searching, heat 1, heat 2');
    const e = await p.evaluate(async (wav) => { const out = {}; for (const k of ['done', 'lost']) { U.set({ car: 1, job: 1, radio: 'brine' }); let f = 0; const r = await U.render(6, null, (t) => { if (t >= 2 && !f) { f = 1; SW.player.mode = 'foot'; SW.player.vehicle = null; if (k === 'done') { SW.mission.active = null; SW.emit('mission:done', {}, {}); } else { SW.state = 'caught'; SW.emit('state', 'caught', 'play'); SW.mission.active = null; SW.emit('mission:fail', {}, ''); } } }); out[k] = { log: r.log, s: U.stats(r, 2, 6), sting: U.stats(r, 2.05, 3.2), end: U.stats(r, 3.35, 5.6), wav: wav ? U.pcm(r) : null }; } return out; }, !!WAV);
    for (const k in e) { save('ending-' + k, e[k].wav); const q = e[k], en = q.log.find((x) => x[1] === 'end'), st = q.log.find((x) => x[1] === 'stop'); ok(en && st && en[0] - st[0] > 1.1 && q.end.db > -45 && !q.s.clip, 'ending after "' + k + '": the band stops at ' + (st && st[0].toFixed(2)) + ' s, the stinger has ' + (en && (en[0] - st[0]).toFixed(2)) + ' s to itself (' + q.sting.db + ' dB), then the band signs off (' + q.end.db + ' dB)'); }
  },
  async mix(p) {
    const r = await p.evaluate(async (wav) => {
      const [X, Z] = U.at, out = {}, eng = (thr, sp) => () => { const v = U.veh; if (v) { v.ctrl.throttle = thr; v.speed = sp; v.vel.z = sp; } }, S = SW.settings, was = [S.vol, S.music];
      const both = async (name, o, script, pat) => { const m = {}; for (const w of ['fx', 'music', 'both']) { S.music = w === 'fx' ? 0 : was[1]; U.set(o); SW.vehicles = pat ? { list: [U.veh, U.car('cruiser', X + 9, Z + 9, { siren: true, speed: 12 })] } : undefined; const r = await U.render(9, w === 'music' ? ['none'] : null, script); m[w] = U.stats(r, 3, 9); if (wav) m.wav = Object.assign(m.wav || {}, { [w]: U.pcm(r) }); } S.music = was[1]; out[name] = m; };
      await both('idling', { car: 1, radio: 'brine' }, eng(0, 0)); await both('cruising', { car: 1, radio: 'brine' }, eng(0.6, 14)); await both('full throttle, heat 1', { car: 1, heat: 1, seen: 1 }, eng(1, 30)); await both('siren 12 m off, heat 2', { car: 1, heat: 2, seen: 1 }, eng(1, 25), 1);
      // everything at full: both sliders up, skidding coupe, two sirens, crashes, stingers
      S.vol = S.music = 1; for (const st of ['no music', 'chase', 'brine', 'bilge', 'ferry', 'job']) { S.music = st === 'no music' ? 0 : 1; U.set({ car: 1, heat: st === 'chase' ? 2 : 0, seen: st === 'chase', job: st === 'job', radio: ['bilge', 'ferry'].includes(st) ? st : 'brine' }); Object.assign(U.veh, { type: 'coupe', speed: 30, siren: false }); U.veh.ctrl.throttle = 1; U.veh.ctrl.handbrake = true; SW.vehicles = { list: [U.veh, U.car('cruiser', X + 3, Z + 5, { siren: true, speed: 10 }), U.car('cruiser', X - 3, Z + 9, { siren: true, speed: 10 })] };
        let n = 0; const r = await U.render(8, null, (t) => { if (t > 3 + n * 0.7) { n++; SW.audio.play('crash', { x: X + 1, z: Z + 2, vol: 1.1 }); SW.audio.play('horn'); SW.audio.play(n % 2 ? 'mission-done' : 'heat-up'); } }); out['FULL ' + st] = U.stats(r, 1, 8); }
      [S.vol, S.music] = was; SW.vehicles = undefined; return out;
    }, !!WAV);
    for (const k in r) { const q = r[k]; if (q.db !== undefined) { ok(!q.clip && q.peak < 0.98 && !q.nan && q.bend <= r['FULL no music'].bend + 900, k + ': skid, two sirens beside you, a full crash, a horn and a stinger every 0.7 s, both sliders at 100%: peak ' + q.peak + ', none at the ceiling, ' + q.bend + ' of 308,700 samples in the safety curve above 0.8'); continue; } for (const w in q.wav || {}) save('mix-' + k.replace(/\W+/g, '-') + '-' + w, q.wav[w]); const d = +(q.music.db - q.fx.db).toFixed(1); ok(d < (k === 'idling' ? 3 : -3), k + ': music ' + q.music.db + ' dB, the rest ' + q.fx.db + ' dB: ' + d + ' dB; together ' + q.both.db + ' dB, peak ' + q.both.peak); }
  },
  async moods(p) {
    const r = await p.evaluate(async (wav) => {
      const beat = 60 / SW.music.SONGS.chase.bpm, H = () => SW.heat; U.set({ radio: 'bilge' }); let flick = 0; const at = (t, a, b) => t >= a && t < b;
      const r = await U.render(76, ['none'], (t) => {
        const P = SW.player; P.mode = t >= 6 && !at(t, 9, 9.6) ? 'car' : 'foot'; SW.mission.active = at(t, 16, 60) ? { id: 'x' } : null;
        if (at(t, 26, 45)) { H().level = t < 33 ? 1 : 2; H().state = at(t, 28, 30) ? 'search' : at(t, 30, 38) ? ((flick++ >> 2) % 2 ? 'search' : 'pursuit') : t < 38 ? 'pursuit' : 'search'; } else if (H().level) { H().level = 0; H().state = 'clear'; SW.emit('heat:lost'); }
        if (at(t, 60, 60.05)) SW.mission.active = null;
      });
      const L = r.log, starts = {}, cuts = []; let g = null;
      L.forEach((e) => { if (e[1] === 'start') g = { id: e[2], t: e[0], n: e[4], step: 60 / SW.music.SONGS[e[2]].bpm / 4 }; else if (g && (e[1] === 'mix' || e[1] === 'stop')) cuts.push([e[1], e[2], e[3] || '', +(((e[0] - g.t) / g.step + g.n) % 16).toFixed(2), +e[0].toFixed(2)]); if (e[1] === 'stop') g = null; });
      // a click: the biggest step between two samples near a change against the biggest anywhere else
      const near = [], change = L.filter((e) => e[1] !== 'end').map((e) => e[0]); change.forEach((t) => { if (t > 1) near.push(U.stats(r, t - 0.02, t + 0.6).jump); }); let far = 0; for (let t = 1; t < 75; t += 0.5) if (!change.some((c) => Math.abs(c - t) < 1.2)) far = Math.max(far, U.stats(r, t, t + 0.5).jump);
      return { log: L.map((e) => [+e[0].toFixed(2)].concat(e.slice(1))), cuts: cuts, near: Math.max.apply(null, near), far: far, all: U.stats(r, 1, 75), wav: wav ? U.pcm(r) : null };
    }, !!WAV);
    save('moods-in-a-row', r.wav); const L = r.log, ids = L.filter((e) => e[1] === 'start').map((e) => e[2]), mixes = L.filter((e) => e[1] === 'mix').map((e) => e[3]); console.log('     ' + JSON.stringify(L));
    ok(ids.join() === 'bilge,job,chase,job,bilge', 'station, job, chase, back to the job, back to the station: ' + ids.join()); ok(mixes[0] === 'car' && mixes.filter((m) => m === 'car').length === 1 && !mixes.includes('foot'), 'the drums come in once in the car; half a second out of it changes nothing');
    ok(mixes.join() === 'car,chase2,search2', 'a patrol car losing and finding you eight times makes no difference; heat 2 is stronger, and it eases once they only search: ' + mixes.join()); ok(r.cuts.every((c) => Math.abs(c[3] - Math.round(c[3])) < 0.02 && Math.round(c[3]) % 4 === 0), 'every change is on a beat ' + JSON.stringify(r.cuts.map((c) => c[3])));
    const ch = L.find((e) => e[2] === 'chase'); ok(ch[0] - 26 < 1.1, 'a chase takes over ' + (ch[0] - 26).toFixed(2) + ' s after the first call'); ok(r.near <= r.far * 1.15, 'no click at a change: biggest step ' + r.near + ' there, ' + r.far + ' elsewhere'); ok(!r.all.nan && r.all.gap < 2.6, 'the longest rest is ' + r.all.gap + ' s, after the chase');
    const s = await p.evaluate(async () => {                                 // talk, map, pause, title, radio off, and R during a job
      const out = {}; U.set({ car: 1, radio: 'brine' }); SW.hud = { talking: () => false, mapOpen: () => false, screen: () => null }; const H = SW.hud; let r = await U.render(16, ['none'], (t) => { H.talking = () => t > 5 && t < 9; H.mapOpen = () => t > 12; }); out.duck = [U.stats(r, 1, 5).db, U.stats(r, 5.5, 9).db, U.stats(r, 10, 12).db, U.stats(r, 12.5, 16).db];
      let b0 = 0; const st = (s) => { if (SW.state !== s) { const w = SW.state; SW.state = s; SW.emit('state', s, w); } }; r = await U.render(9, ['none'], (t) => { if (t >= 3 && t < 5) { if (SW.state !== 'pause') b0 = SW.music.booked; st('pause'); out.held = SW.music.booked - b0; } else st('play'); }); out.pause = [U.stats(r, 1, 3).db, U.stats(r, 3.4, 5).db, U.stats(r, 5.5, 9).db];
      H.screen = () => 'garage'; r = await U.render(4, ['none'], () => st('pause')); out.garage = U.stats(r, 1, 4).db; out.wants = SW.music.wants(); H.screen = () => null; out.wants0 = SW.music.wants(); st('play');
      U.set({ car: 1, radio: 'off' }); r = await U.render(3, ['none']); out.off = U.stats(r, 0, 3).db; U.set({ car: 1, job: 1, radio: 'off' }); r = await U.render(3, ['none']); out.offJob = SW.music.now;
      U.set({ car: 1, job: 1, radio: 'brine' }); let f = 0; r = await U.render(8, ['none'], (t) => { if (t > 2 && !f) { f = 1; SW.music.next(); } }); out.own = r.log.filter((e) => e[1] === 'start').map((e) => e[2]); SW.emit('mission:start', {}); r = await U.render(2, ['none']); out.nextJob = SW.music.now; SW.hud = undefined; return out;
    });
    ok(s.duck[1] < s.duck[0] - 2 && s.duck[3] < s.duck[2] - 3, 'softer while someone talks and behind the map ' + JSON.stringify(s.duck)); ok(s.pause[1] < -80 && !s.held && s.pause[2] > -45, 'paused: silent and not a note booked, then on again ' + JSON.stringify(s.pause)); ok(s.garage > -45 && s.wants && !s.wants0, 'the garage has its tune in pause, the pause menu none'); ok(s.off < -150 && s.offJob === 'job', 'radio off: silence driving about, but a job still has its tune'); ok(s.own.join() === 'job,bilge' && s.nextJob === 'job', 'R during a job puts the station on for that job only ' + s.own);
  },
  async live(p) {
    const r = await p.evaluate(async () => {
      // every sounding node, counted by its own start and end; a new tune, strength or layer every 20 s
      const step = async (low) => { SW.low = low; U.set({ car: 1, radio: 'bilge' }); const seen = [], t0 = performance.now(); let made = 0; const old = OfflineAudioContext.prototype.createGain; OfflineAudioContext.prototype.createGain = function () { made++; return old.call(this); };
        const r = await U.render(600, ['none'], (t) => { const q = Math.floor(t / 20) % 6; SW.mission.active = q === 1 ? { id: 'x' } : null; SW.heat.level = q === 2 ? 1 : q === 3 ? 2 : 0; SW.heat.state = q === 2 || q === 3 ? 'pursuit' : 'clear'; SW.settings.radio = ['bilge', 'ferry', 'brine'][Math.floor(t / 120) % 3]; if (t % 5 < 0.05) seen.push(SW.music.live); }, 1 / 20); OfflineAudioContext.prototype.createGain = old; SW.low = false;
        const mx = (a, b) => Math.max.apply(null, seen.slice(a, b)); return { first: mx(0, 60), last: mx(60, 120), avg: +(seen.reduce((a, b) => a + b, 0) / seen.length).toFixed(1), booked: SW.music.booked, gains: made, ms: Math.round(performance.now() - t0), db: U.stats(r, 1, 600) }; };
      const high = await step(false), b0 = high.booked, low = await step(true); low.booked -= b0; return { high: high, low: low };
    });
    ok(r.high.last <= r.high.first * 1.3 + 4 && r.high.last < 140, 'ten minutes: at most ' + r.high.first + ' sounding nodes in the first half, ' + r.high.last + ' in the second (average ' + r.high.avg + ')'); ok(r.low.avg < r.high.avg * 0.95, 'Low: average ' + r.low.avg + ', at most ' + r.low.last + '; both rendered in ' + r.high.ms + ' and ' + r.low.ms + ' ms'); ok(!r.high.db.clip && r.high.db.gap < 2.6, 'ten minutes of changes: ' + JSON.stringify(r.high.db));
    // script time a game step, on a real clock, in the chase (the busiest tune)
    await p.goto(PAGE + 'audio,music'); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.evaluate(lib); const none = await p.evaluate(() => { __sw.start(); __sw.step(5); return !SW.audio.ctx && !SW.music.booked; }); ok(none, 'nothing before the first tap or key');
    await p.keyboard.press('KeyW'); await p.waitForTimeout(400); const c = await p.evaluate(async () => {
      const mus = SW.systems.find((s) => s.name === 'music'), run = async (vol) => { SW.settings.music = vol; U.set({ car: 1, heat: 2, seen: 1 }); const a = [], b0 = SW.music.booked; for (let i = 0; i < 420; i++) { const t = performance.now(); mus.frame(1 / 60); a.push(performance.now() - t); await new Promise((r) => setTimeout(r, 16)); } a.sort((x, y) => x - y); return { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3), p99: +a[Math.floor(a.length * 0.99)].toFixed(2), booked: SW.music.booked - b0, state: SW.audio.ctx.state }; };
      const on = await run(0.7), off = await run(0); let g = 0; SW.settings.music = 0.7; const id = ['brine', 'bilge', 'ferry', 'job', 'chase'], t = performance.now(); for (let i = 0; i < 100; i++) { SW.music.section(id[i % 5], i); g++; } return { on: on, off: off, section: +((performance.now() - t) / 100).toFixed(3) };
    });
    ok(c.on.booked > 50 && c.on.mean < 0.5 && c.off.mean < 0.02 && !c.off.booked, 'script time a frame: on ' + c.on.mean + ' ms (99th ' + c.on.p99 + '), off ' + c.off.mean + ' ms; eight bars worked out in ' + c.section + ' ms ' + JSON.stringify(c)); await p.evaluate(() => { SW.settings.music = 0.7; });
  },
  async setting(p, b) {
    const open = async (saved, q, o) => { const c = await b.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, o)), g = await c.newPage(); g.errs = []; g.on('pageerror', (e) => g.errs.push(String(e))); await g.addInitScript((s) => { try { localStorage.setItem('slickwater:preview', '1'); if (s && !localStorage.getItem('slickwater:save')) localStorage.setItem('slickwater:save', s); } catch (e) {} }, saved === undefined ? null : typeof saved === 'string' ? saved : JSON.stringify(saved)); await g.goto(PAGE + (q || 'player,audio,music,hud')); await g.waitForFunction('window.__ready', null, { timeout: 60000 }); await g.evaluate(() => { SW.R.draw = () => {}; __sw.step(1); }); return g; }, stored = (g) => g.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')).settings);
    let g = await open({ v: 1, settings: { quality: 'low', vol: 0.5, invertY: true }, cash: 321, missions: { 'borrowed-time': { done: true, best: 88 } } }); let s = await g.evaluate(() => Object.assign({ cash: SW.save.cash, best: SW.save.missions['borrowed-time'].best }, SW.settings)); ok(s.cash === 321 && s.best === 88 && s.vol === 0.5 && s.invertY === true && s.music === 0.7 && s.radio === 'brine', 'a save from before the music loads as it was, with Music at 70% and Radio Brine');
    await g.click('.scr-title [data-act=settings]'); const row = (k) => g.evaluate((k) => { const e = document.querySelector('.scr-settings [data-set=' + k + ']'); return e.value + ' ' + e.nextSibling.textContent; }, k); ok(await row('music') === '0.7 70%', 'Settings shows Music at ' + await row('music'));
    await g.$eval('input[data-set=music]', (e) => { e.value = 0.35; e.dispatchEvent(new Event('input', { bubbles: true })); }); await g.click('[data-set=radio] [data-v=ferry]'); s = await stored(g); ok(s.music === 0.35 && s.radio === 'ferry' && s.vol === 0.5, 'both are saved, and Volume is left alone'); await g.waitForTimeout(500); s = await g.evaluate(async () => { for (let i = 0; i < 10; i++) { __sw.step(2); await new Promise((r) => setTimeout(r, 30)); } return [SW.music.now, SW.music.booked]; }); ok(s[0] === 'ferry' && s[1] > 0, 'and heard at once on the title screen ' + s);
    await g.click('.scr-settings [data-act=back]'); await g.click('.scr-title [data-act=play]'); await g.evaluate(() => __sw.step(2)); await g.keyboard.press('KeyR'); await g.evaluate(() => __sw.step(3)); s = await g.evaluate(() => [SW.settings.radio, document.querySelector('.sw-toasts').textContent]); ok(s[0] === 'off' && /Radio off/.test(s[1]), 'R: the next station, and a word about it ' + s); await g.keyboard.press('KeyR'); await g.evaluate(() => __sw.step(3)); ok((await stored(g)).radio === 'brine', 'R again goes round, and is saved'); await g.keyboard.press('Control+KeyR').catch(() => {});
    await g.waitForFunction('window.__ready', null, { timeout: 60000 });
    // off means off
    const zero = async (st) => { const h = await open({ v: 1, settings: st }); await h.click('.scr-title [data-act=play]'); await h.waitForTimeout(300); const r = await h.evaluate(async () => { const A = SW.audio.ctx; let made = 0; ['createGain', 'createOscillator', 'createBufferSource', 'createBuffer'].forEach((k) => { const f = A[k]; A[k] = function () { made++; return f.apply(A, arguments); }; }); const m = SW.systems.find((s) => s.name === 'music'); for (let i = 0; i < 30; i++) { m.frame(0.05); await new Promise((r) => setTimeout(r, 20)); } SW.emit('mission:done', {}, {}); m.frame(0.05); return [A.state, SW.music.booked, SW.music.bus, SW.music.now]; }); await h.context().close(); return r; };
    for (const st of [{ music: 0 }, { vol: 0 }]) { const r = await zero(st); ok(r[0] === 'running' && !r[1] && !r[2] && !r[3], JSON.stringify(st) + ': not a note, not even a volume knob is made ' + JSON.stringify(r)); }
    for (const st of [{ music: 'loud', radio: 7 }, { music: 99, radio: 'nope' }, { music: null, radio: null }, { music: -3 }, { music: [1], radio: {} }]) { const h = await open({ v: 1, settings: st, cash: 5 }), r = await h.evaluate(() => [SW.settings.music, SW.settings.radio, SW.save.cash]); ok(r.join() === '0.7,brine,5' && !h.errs.length, 'damaged ' + JSON.stringify(st) + ' loads as ' + r); await h.context().close(); }
    { const h = await open('{"v":1,"settings":'), r = await h.evaluate(() => [SW.settings.music, SW.settings.radio]); ok(r.join() === '0.7,brine' && !h.errs.length, 'half a save loads'); await h.context().close(); }
    // both languages, on a computer and on phones: nothing over anything else
    for (const [w, hh, touch, lang] of [[1366, 768, 0, 'en'], [844, 390, 1, 'en'], [667, 375, 1, 'en'], [667, 375, 1, 'es'], [1366, 768, 0, 'es'], [390, 844, 0, 'es']]) {
      const h = await open({ v: 1, settings: {} }, 'player,audio,music,hud', { viewport: { width: w, height: hh }, hasTouch: !!touch, isMobile: !!touch }); await h.evaluate((l) => localStorage.setItem('lang:v1', l), lang); await h.reload(); await h.waitForFunction('window.__ready', null, { timeout: 60000 }); await h.evaluate(() => __sw.step(1)); await h.click('.scr-title [data-act=settings]'); await h.evaluate(() => document.querySelector('[data-set=radio]').scrollIntoView({ block: 'center' })); await h.waitForTimeout(350);
      const r = await h.evaluate(() => { const bad = [], P = document.querySelector('.scr-settings .panel').getBoundingClientRect(), q = (e) => e.getBoundingClientRect(); document.querySelectorAll('.scr-settings .set-row').forEach((row) => { const l = q(row.querySelector('.set-l')), c = q(row.lastElementChild); if (!l.width) return; if (l.right > c.left + 1 && l.bottom > c.top + 1 && c.bottom > l.top + 1) bad.push(row.textContent); if (c.right > P.right + 1 || l.left < P.left - 1) bad.push('out: ' + row.textContent); }); document.querySelectorAll('.scr-settings .seg-b .face').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) bad.push('cut: ' + e.textContent); }); const s = q(document.querySelector('[data-set=radio] .seg-b')); return { bad: bad, h: s.height, words: [...document.querySelectorAll('.scr-settings .set-l')].map((e) => e.textContent) }; });
      ok(!r.bad.length && r.h >= 44 && r.words.includes(lang === 'es' ? 'Música' : 'Music'), 'Settings at ' + w + 'x' + hh + ' in ' + lang + ': Music and Radio fit ' + JSON.stringify(r.bad)); if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await h.screenshot({ path: process.env.SHOTS + '/settings-' + w + '-' + lang + '.png' }); } await h.context().close();
    }
    ok(!g.errs.length, 'no errors ' + g.errs); await g.context().close();
  }
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const k of want.length ? want : Object.keys(PARTS)) {
    console.log('--- ' + k); const c = await b.newContext(), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e))); await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
    await p.goto(PAGE + 'audio,music'); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.evaluate(lib); await PARTS[k](p, b); const e = errs.concat(await p.evaluate(() => SW.errors)); ok(!e.length, 'no errors ' + JSON.stringify(e.slice(0, 3))); await c.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'PASS music-check'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
