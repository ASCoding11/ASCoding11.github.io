// Slipstream
const monza = t => t.eval(() => { __ss.prefs.track = __ss.TRACKS.findIndex(q => q.id === 'it-1922'); });
const race = async (t, alone) => { await monza(t); await t.press(alone ? '#solo' : '#practice'); await t.press('#ready'); await t.needs(() => __ss.state === 'race', 5000, 'the race never began'); await t.run(400); };
// a bot drives your car to the flag, without drawing the way there
const finish = t => t.eval(() => { __ss.auto = true; __ss.paused = true; for (let i = 0; i < 60 * 900 && !__ss.race.ended; i++) { __ss.clock += 1000 / 60; __ss.stepRace(1 / 60); } __ss.paused = false; });
// every car on the last lap, yours `lead` metres in front of the first bot and that one `gap` in front of the rest, all at speed on the way to the line
const lastLap = (t, lead = 40, gap = 14, left = 150) => t.eval(([lead, gap, left]) => {
  const S = __ss, R = S.race, L = S.track.L, now = S.clock; R.go = now - 200000; let n = 0;
  for (const c of [R.me, ...R.cars.filter(c => c !== R.me)]) { const P = R.laps * L - left - (n ? lead + (n > 1 ? gap + n * 12 : 0) : 0), lat = n % 2 ? -3 : 3, a = S.posAt(P, lat); Object.assign(c, { x: a.x, z: a.z, h: a.h, idx: a.i, P, s: P % L, lat, k: R.laps - 1, v: 70, lastCross: 110, best: 90 + n, ex: null, dirty: false, lastB: Math.floor(P / 20) + 20 }); n++; }
}, [lead, gap, left]);
const gas = (t, ms) => (t.touch ? t.run(ms) : t.key('ArrowUp', ms));     // on a phone the car pulls away by itself
const drive = async (t, btn = '#practice') => { await t.press(btn); await t.press('#ready'); await t.needs(() => __ss.state === 'race' && __ss.clock > __ss.race.go, 9000, 'the lights never went out'); };
const over = async t => { await t.needs(() => !document.querySelector('#results').hidden, 20000, 'no results after the last lap'); await t.run(300); };
const mine = t => t.eval(() => { const r = document.querySelector('#resTable tr.me'); return [...r.children].map(x => x.textContent.trim()); });
export default {
  limit: 240,
  ready: () => window.__ss && __ss.race && __ss.world,
  start: t => race(t),
  playing: () => __ss.state === 'race' && document.querySelector('#pause').hidden,
  now: () => [Math.round(__ss.clock), __ss.race.me && __ss.race.me.x.toFixed(1)],
  play: async t => { await t.until(() => __ss.race.cars.some(c => c.v > 5), 12000); if (t.touch) { const [x, y] = await t.mid('#tsteer'); await t.drag(x, y, x + 30, y, 500); await t.press('#tb'); } else { await t.key('w', 1500); await t.key('a', 200); await t.key('s', 200); } },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(500),
  restart: async t => { await finish(t); await t.needs(() => __ss.state === 'results', 8000, 'no results after the flag'); await t.fits('results'); await t.press('#again'); await t.eval(() => { __ss.auto = false; }); },
  fresh: () => __ss.state === 'race' && __ss.race.me.k < 1 && !__ss.race.me.fin,
  saves: ['ss:name'], saved: () => [localStorage['ss:name'], localStorage['ss:aid'] || '', localStorage['ss:trackId'] || ''], parked: ['#wkSkip'],

  rules: {
    'braking when the button turns red gets you round, with slow thumbs': { size: 'phone', test: async t => {
      for (const id of ['it-1922', 'lakeside']) {
        await t.eval(id => { __ss.prefs.track = __ss.TRACKS.findIndex(q => q.id === id); __ss.prefs.laps = 3; __ss.practiceLobby(true); }, id); await t.run(300); await t.press('#ready'); await t.needs(() => __ss.state === 'race' && __ss.race && __ss.race.me, 9000, 'the race never started'); await t.run(300);
        // sees everything a quarter of a second late, steers toward the road ahead, brakes only when the button is red
        const r = await t.eval(() => { __ss.paused = true; const S = __ss, c = S.race.me, T = S.track, q = []; let off = 0, red = 0; for (let i = 0; i < 60 * 400 && !c.fin; i++) { const j = (Math.max(0, c.idx) + Math.round((10 + Math.max(0, c.v) * 0.38) / T.ds)) % T.N, lat = T.RL[j] * 0.8, a = Math.atan2(T.Z[j] + T.NZ[j] * lat - c.z, T.X[j] + T.NX[j] * lat - c.x) - c.h, now = S.cue() === 2; red += now; q.push([Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 5)), now]); const k = q.length > 15 ? q.shift() : [0, false]; S.tch.on = true; S.tch.st = k[0]; S.tch.b = k[1]; S.clock += 1000 / 60; S.stepRace(1 / 60); if (c.offTrack) off += 1 / 60; } S.tch.on = S.tch.b = false; S.paused = false; return { fin: !!c.fin, off, pen: c.pen || 0, red }; });
        t.check(r.fin && r.red > 60, `${id}: never finished, or the button never turned red (${JSON.stringify(r)})`); t.check(r.off < 2 && !r.pen, `${id}: ${r.off.toFixed(1)} s off the track and ${r.pen} s of penalties in three laps`); await t.needs(() => __ss.state === 'results', 8000, 'no results');
      }
    } },
    'an upright phone sees round every corner, and the whole of your car': { size: 'phone', test: async t => {
      await t.page.setViewportSize({ width: 390, height: 844 }); await race(t, true); await t.eval(() => { __ss.auto = true; }); let gone = 0, cut = 0, n = 0;
      for (let i = 0; i < 180; i++) { await t.run(500); const r = await t.eval(() => { const S = __ss, c = S.race.me, T = S.track, V = S.camera.position.constructor; if (c.k < 0 || c.fin) return null; const at = (x, y, z) => { const v = new V(x, y, z).project(S.camera); return v.z < 1 ? Math.abs(v.x) : 9; }, road = s => { const j = (c.idx + Math.round((8 + c.v * s) / T.ds)) % T.N; return at(T.X[j], 0, T.Z[j]) > 1; }, ch = Math.cos(c.h), sh = Math.sin(c.h); return [[0.4, 0.7, 1, 1.3].some(road), [1, -1].some(b => at(c.x - 2.4 * ch - b * sh, 0.4, c.z - 2.4 * sh + b * ch) > 1)]; }); if (!r) continue; n++; gone += r[0]; cut += r[1]; }
      t.check(n > 100 && gone <= n * 0.08, `the road just ahead was out of the picture ${gone} times out of ${n}`); t.check(!cut, `your car was cut off by the edge ${cut} times out of ${n}`);
    } },
    'notes stay off your car': { sizes: ['phone', 'sideways'], test: async t => {
      await race(t); await t.run(300);
      const over = () => t.eval(() => { const S = __ss, c = S.race.me, V = S.camera.position.constructor, ch = Math.cos(c.h), sh = Math.sin(c.h), P = []; for (const a of [-2.6, 2.6]) for (const b of [-0.95, 0.95]) for (const y of [0, 1.1]) { const v = new V(c.x + a * ch - b * sh, y, c.z + a * sh + b * ch).project(S.camera); P.push([(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]); } const X = P.map(p => p[0]), Y = P.map(p => p[1]), box = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; return [...document.querySelectorAll('#toasts div,#hint')].filter(e => e.textContent && +getComputedStyle(e).opacity > 0.1).filter(e => { const r = e.getBoundingClientRect(); return r.width && Math.min(r.right, box[2]) - Math.max(r.left, box[0]) > 2 && Math.min(r.bottom, box[3]) - Math.max(r.top, box[1]) > 2; }).map(e => e.textContent); });
      t.check(await t.eval(() => document.querySelector('#toasts').childElementCount > 0 && document.querySelector('#hint').textContent.length > 5), 'no notes at the start'); t.same((await over()).filter(s => t.size === 'phone' || !/BRAKE/.test(s)), [], 'on top of your car');
      const hud = () => t.eval(() => { const l = [...document.querySelectorAll('#tower,#lapbox,#ghud,#mini,#dash,#hud .hbtn,#touch .tbtn,#hint,#toasts div')].filter(e => { const r = e.getBoundingClientRect(); return r.width && +getComputedStyle(e).opacity > 0.1 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); }), out = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) out.push((a.id || a.textContent) + ' on ' + (b.id || b.textContent)); })); return out; });
      for (const [w, h] of t.size === 'phone' ? [[390, 664], [390, 844], [360, 640], [320, 568], [430, 932]] : [[750, 342], [667, 375], [568, 320], [844, 390]]) { await t.page.setViewportSize({ width: w, height: h }); await t.run(120); t.same(await hud(), [], `${w} x ${h}: on top of each other`); }
    } },
    'the notes fit in a Grand Prix too': { sizes: ['phone', 'sideways'], test: async t => {
      await monza(t); await t.press('#gpBtn'); await t.needs(() => __ss.GP && [...document.querySelectorAll('button.cta')].some(b => b.offsetParent), 9000, 'the weekend never opened'); await t.eval(() => [...document.querySelectorAll('button.cta')].filter(b => b.offsetParent)[0].click()); await t.needs(() => __ss.state === 'race', 9000, 'qualifying never began'); await t.run(3000);
      for (const [w, h] of t.size === 'phone' ? [[390, 844], [390, 664], [360, 640]] : [[750, 342], [844, 390], [667, 375]]) { await t.page.setViewportSize({ width: w, height: h }); await t.run(60);
        t.same(await t.eval(() => { const l = [...document.querySelectorAll('#tower,#lapbox,#mini,#dash,#wkP,#wkF,#hud .hbtn,#touch .tbtn,#hint,#toasts div')].filter(e => { const r = e.getBoundingClientRect(); return r.width && +getComputedStyle(e).opacity > 0.1 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); }), out = l.filter(e => e.id === 'hint' && e.getBoundingClientRect().height > 75).map(() => 'the hint is too tall'); l.forEach((a, i) => l.slice(i + 1).forEach(b => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) out.push((a.id || a.textContent) + ' on ' + (b.id || b.textContent)); })); return out; }), [], `${w} x ${h}: on top of each other`); }
    } },
    'the racing line is on for a first visit on a phone, and only then': { size: 'phone', test: async t => {
      t.same(await t.eval(() => __ss.aid.line), 1, 'the racing line on a first visit'); await t.press('#menu [data-aid=line]'); await t.load(true); t.same(await t.eval(() => __ss.aid.line), 0, 'the racing line after switching it off');
      await t.eval(() => { localStorage.clear(); localStorage.setItem('ss:name', '"Sam"'); }); await t.load(true); t.same(await t.eval(() => [__ss.aid.line, document.querySelector('#name').value]), [0, 'Sam'], 'somebody who has played before');
    } },
    'your own row is in view in the results, wherever you finish': { sizes: ['phone', 'computer'], test: async t => {
      await race(t); await t.eval(() => { const g = __ss.race; g.me.vcap = 0.8; }); await finish(t); await t.needs(() => __ss.state === 'results', 8000, 'no results');
      const r = await t.eval(() => { const w = document.querySelector('.resWrap').getBoundingClientRect(), y = document.querySelector('#resTable tr.me').getBoundingClientRect(); return [y.top >= w.top - 1 && y.bottom <= w.bottom + 1, document.querySelector('#resTitle').textContent, document.querySelector('#resTable tr.me .d').textContent]; }); t.check(r[0], 'your row is scrolled out of sight: ' + r[1]); t.same(r[2], 'You', 'your name with no name typed');
    } },
    'computers keep the view they had, with no brake light and no line': async t => {
      await race(t, true); t.same(await t.eval(() => __ss.aid.line), 0, 'the racing line'); await t.eval(() => { __ss.auto = true; }); await t.run(9000);
      const r = await t.eval(() => { const c = __ss.race.me, p = __ss.camera.position; return [Math.hypot(p.x - c.x, p.z - c.z), p.y, document.querySelector('#tb').className]; }); t.check(r[0] > 7.3 && r[0] < 8.7 && Math.abs(r[1] - 2.45) < 0.1, `the camera is ${r[0].toFixed(2)} m behind and ${r[1].toFixed(2)} m up`); t.same(r[2], 'tbtn', 'the brake button');
    },
    'first over the line after the last lap wins': async t => {
      await drive(t); await lastLap(t, 40, 14, 220); await t.run(500); t.same(await t.text('#posN'), '1', 'the place on screen in the lead'); await gas(t, 2500); await over(t);
      t.same(await t.text('#resTitle'), 'You won!', 'the results'); const m = await mine(t); t.same([m[0], m[5]], ['1', ''], 'your line in the results'); t.same(await t.eval(() => document.querySelectorAll('#resTable tbody tr').length), 22, 'cars in the results');
    },
    'cutting a corner costs 2.5 s, and with it the race': async t => {
      await drive(t); await t.eval(() => { const S = __ss, c = S.race.me, a = S.posAt(1780, 0), b = S.posAt(1870, 0); Object.assign(c, { x: a.x, z: a.z, h: Math.atan2(b.z - a.z, b.x - a.x), v: 40, idx: a.i, P: 1780, s: 1780, lat: 0, k: 0, ex: null }); }); await t.run(3500);
      t.same(await t.eval(() => __ss.race.me.pen), 2.5, 'seconds added for a straight line through the chicane');
      await lastLap(t, 60, 500); await gas(t, 2500); const fin = await t.eval(() => __ss.race.me.fin); t.need(fin > 200, 'the last lap did not end'); await over(t);
      t.same(await t.text('#resTitle'), 'You finished P2', 'the results, a second in front of one car'); const m = await mine(t); t.same(m[5], '+2.5s', 'the penalty in the results');
      t.same(await t.eval(() => { const o = __ss.order(), w = o[0].fin, g = parseFloat(document.querySelector('#resTable tr.me td:nth-child(5)').textContent); return Math.abs(__ss.race.me.fin + 2.5 - w - g) < 0.002; }), true, 'the gap in the results is with the 2.5 s');
    },
    'the best lap is kept as a ghost to race next time': async t => {
      const lap = async (v, ms) => { await t.eval(v => { const S = __ss, c = S.race.me, L = S.track.L, a = S.posAt(L - 560, 0); Object.assign(c, { x: a.x, z: a.z, h: a.h, idx: a.i, P: L - 560, s: L - 560, lat: 0, k: 0, v, ex: null, dirty: false, lastCross: (S.clock - S.race.go) / 1000 }); S.ghost.rec = S.ghost.pv = null; S.auto = true; }, v); await t.run(ms); };   // (a bot at your wheel)
      await drive(t, '#solo'); t.same(await t.eval(() => __ss.race.cars.length), 1, 'cars when driving alone'); await lap(50, 8500); const id = 'ss:ghost:' + await t.eval(() => __ss.TRACKS[__ss.race.track].id), kept = () => t.eval(id => (JSON.parse(localStorage[id] || '{}').t || 0), id), one = await kept(); t.need(one > 5 && one < 9, `a lap of about 7 s was kept as ${one}`);
      await lap(20, 10500); t.same(await kept(), one, 'the ghost after a slower lap'); await lap(70, 8000); const two = await kept(); t.check(two < one, `the ghost after a faster lap is ${two}, it was ${one}`);
      await t.load(true); await drive(t, '#solo'); await t.run(300); t.same(await t.text('#ghT'), '0:0' + two.toFixed(3), 'the ghost to beat after opening the game again');
    },
    'the number of laps is kept': async t => {
      await t.press('#practice'); await t.press('#lbLaps [data-v="3"]'); await t.run(200); await t.load(true); t.same(await t.eval(() => [__ss.prefs.laps, document.querySelector('#lapsSeg [aria-checked=true]').textContent]), [3, '3'], 'the laps after opening the game again');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ss.state === 'lobby' && __ss.mode === 'online' && !document.querySelector('#lobby').hidden, 12000, 'could not get into the room'); },
    players: () => __ss.Net.liveHumans().length,
    then: async (a, b, both) => {
      await a.press('#ready'); await b.press('#ready'); a.need(await both(20000, async () => await a.eval(() => __ss.state === 'race' && __ss.Net.now() > __ss.race.go) && await b.eval(() => __ss.state === 'race' && __ss.Net.now() > __ss.race.go)), 'both are ready and the race never starts');
      const from = await a.eval(() => __ss.race.me.P);
      await a.page.keyboard.down('ArrowUp'); await both(3500); const p = await a.eval(() => { const c = __ss.race.me; return [c.x, c.z, c.P]; }), q = await b.eval(() => { const c = __ss.race.cars.find(c => c.owner && c.ctrl === 'remote' && !c.bot); return c && [c.x, c.z, c.P, c.name]; }); await a.page.keyboard.up('ArrowUp');
      a.need(q, 'the other window has no car for you'); a.same(q[3], 'tester01', 'the name on your car in the other window'); a.check(p[2] > from + 5, 'the gas did not move you'); const d = Math.hypot(p[0] - q[0], p[1] - q[1]); a.check(d < 12, `the other window sees your car ${d.toFixed(0)} m from where it is`);
    },
  },
  breaks: [
    { name: 'the brake light never turns red', find: 'if(c.v>at(.2)*(brakeCue===2?.99:1.03))q=2;else ', put: '', test: 'braking when the button turns red gets you round, with slow thumbs', size: 'phone' },
    { name: 'the old narrow view', find: "const tallView=()=>touchUI&&!QUIZ_ON?", put: 'const tallView=()=>false?', test: 'an upright phone sees round every corner, and the whole of your car', size: 'phone' },
    { name: 'notes in the middle again', find: "toggle('own',!QUIZ_ON)", put: "toggle('own',false)", test: 'notes stay off your car', size: 'phone' },
    { name: 'the line comes on for everybody', find: "if(!old){aid.line=1;", put: "if(1){aid.line=1;", test: 'the racing line is on for a first visit on a phone, and only then', size: 'phone' },
    { name: 'the results stay at the top', find: 'w.scrollTop=!QUIZ_ON&&y?', put: 'w.scrollTop=false?', test: 'your own row is in view in the results, wherever you finish', size: 'phone' },
    { name: 'the phone view on computers', find: "const tallView=()=>touchUI&&!QUIZ_ON?clamp((1-camera.aspect)/.5,0,1):0", put: 'const tallView=()=>1', test: 'computers keep the view they had, with no brake light and no line' },
    { name: 'the pause does not freeze the race', find: "paused=mode!=='online';keys.clear();", put: 'keys.clear();' },
    { name: 'cars in a room do not move for the others', find: "if(c&&c.ctrl==='remote'&&!c.bot&&c.owner===uid", put: "if(false", test: 'online' },
    { name: 'the last lap never ends', find: 'c.fin=t;c.finK=k;', put: '', test: 'first over the line after the last lap wins' },
    { name: 'cuts are free', find: 'c.pen=(c.pen||0)+CUT_PEN;', put: '', test: 'cutting a corner costs 2.5 s, and with it the race' },
    { name: 'penalties are not in the order', find: '||raceTime(a)-raceTime(b)', put: '||a.fin-b.fin', test: 'cutting a corner costs 2.5 s, and with it the race' },
    { name: 'the ghost is not saved', find: 'localStorage.setItem(key,s);return true;', put: 'return true;', test: 'the best lap is kept as a ghost to race next time' },
    { name: 'any lap replaces the ghost', find: 'if(old&&lt>=old-1e-4){', put: 'if(false){', test: 'the best lap is kept as a ghost to race next time' },
    { name: 'the number of laps is not kept', find: 'prefs[key]=v;store.set(key,v);renderLobby();return}', put: 'prefs[key]=v;renderLobby();return}', test: 'the number of laps is kept' },
  ],
};
