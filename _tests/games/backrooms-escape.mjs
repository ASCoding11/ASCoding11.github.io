// Backrooms Escape
const walk = async (t, ms) => { if (t.touch) { const [x, y] = await t.eval(() => { const r = document.querySelector('#stickZone').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await t.drag(x, y, x, y - 48, ms); } else await t.key('w', ms); };
const tape = async (t, i) => { await t.eval(i => { const p = __bre.tapes[i].position; __bre.P.x = p.x; __bre.P.z = p.z; }, i); await t.run(100); };
const door = async t => { await t.eval(() => { const e = __bre.EXIT; __bre.P.x = e.x; __bre.P.z = e.z; }); await t.run(100); };
// all five tapes and out, at this time on the clock (the first seconds, while it leaves you alone, last 15 s on Normal)
const escape = async (t, sec) => { for (let i = 0; i < 5; i++) await tape(t, i); await t.eval(sec => { __bre.G.t = sec; __bre.EN.sees = false; const c = [0, 21, 21 * 22, 22 * 22 - 1].map(c => [(c % 22 + 0.5) * 4, (Math.floor(c / 22) + 0.5) * 4]).sort((a, b) => Math.hypot(b[0] - __bre.EXIT.x, b[1] - __bre.EXIT.z) - Math.hypot(a[0] - __bre.EXIT.x, a[1] - __bre.EXIT.z))[0]; __bre.EN.x = c[0]; __bre.EN.z = c[1]; }, sec); await door(t); };
const over = () => !document.querySelector('#over').hidden;
// put it this many cells away on a cell that has (or hasn't) a clear line to you, looking at you (or the other way). If there is none, you move too
const place = (t, near, far, see) => t.eval(([near, far, see]) => { const { P, EN, los, C, N } = __bre, at = i => [(i % N + 0.5) * C, (Math.floor(i / N) + 0.5) * C]; for (let k = 0; k < N * N * N * N; k++) { const i = k % (N * N); if (k && !i) [P.x, P.z] = at(k / N / N); const [x, z] = at(i), d = Math.hypot(x - P.x, z - P.z); if (d < near || d > far || los(x, z, P.x, P.z) !== see) continue; Object.assign(EN, { x, z, rx: x, rz: z, yaw: Math.atan2(-(P.x - x), -(P.z - z)) + (see ? 0 : Math.PI), state: 'wander', tx: x, tz: z, path: [], pi: 0, repath: 5, seeT: 0, sees: false }); return d; } return 0; }, [near, far, see]);
// from the menu into a run on this difficulty, on a map made after choosing it
const on = async (t, d) => { await t.press(`[data-diff="${d}"]`); await t.press('#play'); await t.run(200); await t.key('p', 50); await t.press('#restart'); await t.run(200); };
const leave = async t => { await t.key('p', 50); await t.press('#quit'); };

export default {
  ready: () => window.__bre && __bre.ROOMS,
  start: t => t.press('#play'),
  playing: () => __bre.G.state === 'play',
  now: () => [__bre.G.t.toFixed(1), __bre.P.x.toFixed(2), __bre.P.z.toFixed(2)],
  play: async t => { await walk(t, 900); if (t.touch) await t.press('#tLight'); else await t.key('f', 50); await t.run(200); t.check(await t.eval(() => __bre.P.light), 'the flashlight did not come on'); await walk(t, 400); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('p', 50)), paused: () => __bre.G.state === 'pause', resume: t => t.press('#resume'),
  more: t => walk(t, 500),
  restart: async t => { await escape(t, 60); await t.needs(over, 1000, 'no results after the way out'); await t.fits('the results'); await t.press('#again'); },
  fresh: () => __bre.G.t < 2 && __bre.G.tapes === 0 && !__bre.G.unlocked && __bre.P.san > 95,
  saves: ['bre:best'], saved: () => localStorage['bre:best'],

  rules: {
    'in Spanish every word you meet in a run is Spanish, and EN brings the English back': async t => {
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true); t.same([await t.text('#playT'), await t.text('#bestL')], ['Entrar', 'Todavía no escapaste en Normal.'], 'the start card');
      await t.press('#play'); await t.run(200); for (let i = 0; i < 5; i++) { await tape(t, i); const w = [await t.text('#objT'), await t.text('#noteK'), await t.text('#noteP')]; t.check(w[0] === (i < 4 ? `Cintas ${i + 1} / 5` : 'Busca la salida') && w[1] === `Cinta ${i + 1} de 5` && /[áéíóú]/.test(w[2]) && !/ the /.test(w[2]), `tape ${i + 1}: ${w.join(' | ')}`); }
      await escape(t, 200); t.same([await t.text('#overH'), await t.text('#overBest')], ['Saliste', 'Tu primer escape en Normal.'], 'the results');
      await t.eval(() => BackRoomLang.set('en')); await t.run(50); t.same([await t.text('#overH'), await t.text('#overBest')], ['You got out', 'Your first escape on Normal.'], 'the results after choosing EN');
    },
    'the exit opens with the fifth tape, and only a faster escape is a new best': async t => {
      await t.press('#play'); await t.run(200); await door(t); t.same(await t.eval(() => __bre.G.state), 'play', 'at the exit without the tapes'); for (let i = 0; i < 4; i++) await tape(t, i); t.same(await t.text('#objT'), 'Tapes 4 / 5', 'the words after four tapes'); await door(t); t.same(await t.eval(() => __bre.G.state), 'play', 'at the exit with four tapes');
      await escape(t, 200); t.same(await t.eval(() => __bre.G.state), 'won', 'at the exit with all five'); t.same([await t.text('#overH'), await t.text('#sTapes'), await t.text('#sTime')], ['You got out', '5/5', '3:20'], 'the results');
      await t.press('#again'); await t.run(200); await escape(t, 300); t.same(await t.text('#overBest'), 'Best on Normal: 3:20', 'the best after a slower escape'); await t.press('#again'); await t.run(200); await escape(t, 150); t.same(await t.text('#overBest'), 'New best on Normal! (was 3:20)', 'the words after a faster one');
      await t.load(true); t.same(await t.text('#bestL'), 'Your best escape on Normal: 2:30', 'the best on the menu');
    },
    'it chases you when it sees you, and catches you': async t => {
      await t.press('#play'); await t.run(200); await t.eval(() => { __bre.G.t = 20; }); t.need(await place(t, 6, 14, true), 'no cell with a clear line to the start'); await t.needs(() => __bre.EN.state === 'chase', 1000, 'it looked straight at you and did not chase'); await t.needs(() => document.querySelector('#over') && !document.querySelector('#over').hidden, 9000, 'you stood still and it never caught you');
      t.same(await t.text('#overH'), 'It found you', 'the title'); t.same(await t.eval(() => localStorage['bre:best'] || ''), '', 'the best after being caught');
    },
    'it hears you run, and not creep': async t => {
      const go = async (creep, k) => { await t.eval(() => { __bre.G.t = 20; __bre.P.sta = 1; }); t.need(await place(t, 3.5, 8, false), 'no cell close by out of sight'); if (creep) await t.key('c', 50); else await t.page.keyboard.down('Shift'); await t.key(k, 700); if (creep) await t.key('c', 50); else await t.page.keyboard.up('Shift'); await t.run(50); return t.eval(() => __bre.EN.state); };
      // (always the same maze: in some, creeping 700 ms from the start brings you into its view)
      await t.press('#play'); await t.run(200); await t.eval(() => __bre.newRun(1007)); await t.run(50); t.same(await go(true, 'w'), 'wander', 'what it does after you crept past'); t.same(await go(true, 's'), 'wander', 'what it does after you crept back'); t.same(await go(false, 'w'), 'investigate', 'what it does after you ran');
    },
    'almond water calms you, and the flashlight runs down': async t => {
      await t.press('#play'); await t.eval(() => { const P = __bre.P, w = __bre.waters[0].position; P.san = 30; P.x = w.x; P.z = w.z; }); await t.run(100); const s = await t.eval(() => __bre.P.san); t.check(s > 69 && s <= 70, `sanity went from 30 to ${s} with one water`); await t.key('f', 50); await t.run(5000); const b = await t.eval(() => __bre.P.bat); t.check(b > 95 && b < 96.5, `after five seconds of light the battery is at ${b}`);
      await t.eval(() => { __bre.P.bat = 1; }); await t.run(1500); t.same(await t.eval(() => [__bre.P.light, __bre.P.bat < 1]), [false, true], 'the light with an empty battery');
    },
    'Nightmare comes for you sooner than Easy, and each has a best of its own': async t => {
      const seen = async () => { await t.eval(() => { __bre.G.t = 12; }); t.need(await place(t, 6, 14, true), 'no cell with a clear line to you'); await t.run(500); return t.eval(() => __bre.EN.state === 'chase'); }, best = () => t.eval(() => (/\d+:\d\d/.exec(document.querySelector('#bestL').textContent) || ['none'])[0]);
      await on(t, 0); t.same(await seen(), false, 'on Easy, whether it comes for you when you stand in front of it 12 seconds in'); await leave(t); await on(t, 2); await escape(t, 200); await t.press('#again'); await t.run(200); t.same(await seen(), true, 'the same on Nightmare'); await leave(t);
      t.same(await best(), '3:20', 'the best on Nightmare'); await t.press('[data-diff="0"]'); t.same(await best(), 'none', 'the best on Easy'); await t.press('[data-diff="2"]'); await t.load(true); t.same([await t.eval(() => document.querySelector('[data-diff][aria-pressed=true]').dataset.diff), await best()], ['2', '3:20'], 'the difficulty and its best after opening the game again');
    },
    'Listen points to the nearest tape and then to the exit, and it can hear you listen': async t => {
      // what the arrow and the number say, against where things are
      const says = () => t.eval(() => { const { P, G, EXIT, tapes } = __bre, l = G.unlocked ? [EXIT] : tapes.filter(q => !q.userData.taken).map(q => q.position), q = l.reduce((a, b) => (Math.hypot(b.x - P.x, b.z - P.z) < Math.hypot(a.x - P.x, a.z - P.z) ? b : a)), d = Math.hypot(q.x - P.x, q.z - P.z), a = +/-?[\d.]+(e-?\d+)?/.exec(document.querySelector('#listen svg').style.transform)[0] - P.yaw; return { shown: !document.querySelector('#listen').hidden, off: Math.abs(+/\d+/.exec(document.querySelector('#listenT').textContent)[0] - d) < 1, aim: ((q.x - P.x) * Math.sin(a) - (q.z - P.z) * Math.cos(a)) / d > 0.99 }; }), right = { shown: true, off: true, aim: true };
      await t.press('#play'); await t.run(200); await t.eval(() => { __bre.G.t = 20; }); t.need(await place(t, 3.5, 7, false), 'no cell close by out of sight'); await t.key('q', 50); t.same(await says(), right, 'Listen with all the tapes still there'); t.same(await t.eval(() => __bre.EN.state), 'investigate', 'what it does when you listen close to it');
      // (back to the first seconds, when it leaves you alone)
      await t.eval(() => { const { EN, P, G } = __bre; G.t = 1; Object.assign(EN, { x: P.x < 44 ? 86 : 2, z: P.z < 44 ? 86 : 2, state: 'wander', path: [], pi: 0, sees: false }); }); await t.run(3300); t.same(await t.eval(() => document.querySelector('#listen').hidden), true, 'whether the arrow has gone after three seconds'); await t.key('q', 50); t.same(await t.eval(() => document.querySelector('#listen').hidden), true, 'whether it stays away when you listen again at once');
      for (let i = 0; i < 5; i++) await tape(t, i); await t.eval(() => { __bre.G.listenCd = 0; }); await t.key('q', 50); t.same(await says(), right, 'Listen with all five tapes');
    },
    'when it has lost sight of you it goes where it saw you last, and gives up': async t => {
      await t.press('#play'); await t.run(200); await t.eval(() => { __bre.G.t = 20; }); t.need(await place(t, 8, 14, true), 'no cell with a clear line to you'); await t.needs(() => __bre.EN.state === 'chase', 1000, 'it looked straight at you and did not chase'); await t.run(50); t.check(await t.seen('#chase'), 'nothing on the screen says that it sees you');
      const was = await t.eval(() => { const { P, EN, N, C, los } = __bre, was = [P.x, P.z]; let far = 0; EN.sees = false; EN.seeT = 0; for (let i = 0; i < N * N; i++) { const x = (i % N + 0.5) * C, z = (Math.floor(i / N) + 0.5) * C, d = Math.hypot(x - EN.x, z - EN.z); if (d > far && !los(EN.x, EN.z, x, z)) { far = d; P.x = x; P.z = z; } } return was; }); await t.run(2500);
      t.same(await t.eval(([x, z]) => [__bre.EN.state, Math.hypot(__bre.EN.tx - x, __bre.EN.tz - z) < 1, document.querySelector('#chase').hidden], was), ['chase', true, true], 'two and a half seconds after you got away: what it does, whether it goes where it saw you last, and whether the warning is gone'); await t.needs(() => __bre.EN.state === 'search', 1500, 'it never gives up the chase'); t.same(await t.eval(() => __bre.G.state), 'play', 'the run');
    },
    'the difficulty you choose on the menu is the one you play': async t => {
      const name = await t.eval(() => document.querySelector('[data-diff="2"]').firstChild.textContent.trim()); await t.press('[data-diff="2"]'); await t.press('#play'); await t.run(200); await escape(t, 200); const end = await t.text('#overBest'); t.check(end.includes(name), `you chose ${name} and got out, and the results say: ${end}`);
    },
  },
  breaks: [
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a run is Spanish, and EN brings the English back' },
    { name: 'the exit opens with four tapes', find: 'if (G.tapes === TAPES) {', put: 'if (G.tapes === TAPES - 1) {', test: 'the exit opens with the fifth tape, and only a faster escape is a new best' },
    { name: 'any escape is a new best', find: 'if (!prev || G.t < prev) {', put: 'if (true) {', test: 'the exit opens with the fifth tape, and only a faster escape is a new best' },
    { name: 'it cannot see', find: 'function entSees() {', put: 'function entSees() { return false;', test: 'it chases you when it sees you, and catches you' },
    { name: 'it never catches you', find: 'if (d < 0.95 && !grace) caught();', put: '', test: 'it chases you when it sees you, and catches you' },
    { name: 'creeping is as loud as running', find: 'const kind = run ? 2 : crouch ? 0 : 1;', put: 'const kind = 2;', test: 'it hears you run, and not creep' },
    { name: 'water does nothing', find: 'P.san = Math.min(100, P.san + 40);', put: '', test: 'almond water calms you, and the flashlight runs down' },
    { name: 'every difficulty is Easy', find: 'G.diff = DIFFS[SET.diff] || DIFFS[1];', put: 'G.diff = DIFFS[0];', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'one best for all difficulties', find: 'BEST[SET.diff] = Math.round(G.t);', put: 'BEST[0] = BEST[1] = BEST[2] = Math.round(G.t);', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'the difficulty is forgotten', find: 'SET.diff = +b.dataset.diff; saveSet();', put: 'SET.diff = +b.dataset.diff;', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'Listen points to any tape', find: 'if (d < bd) { bd = d; b = t; }', put: 'b = t;', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'listening makes no sound', find: 'SFX.listen(); noise(9);', put: 'SFX.listen();', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'you can listen as often as you like', find: 'G.listenCd = 14;', put: '', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'it never gives up', find: 'if (EN.lost > 3.2) {', put: 'if (EN.lost > 3200) {', test: 'when it has lost sight of you it goes where it saw you last, and gives up' },
    { name: 'it always knows where you are', find: "EN.tx = EN.state === 'hunt' ? P.x : EN.lastX; EN.tz = EN.state === 'hunt' ? P.z : EN.lastZ;", put: 'EN.tx = P.x; EN.tz = P.z;', test: 'when it has lost sight of you it goes where it saw you last, and gives up' },
    { name: 'the pause button does nothing', find: "if (e.code === 'KeyP') pauseGame();", put: '' },
    { name: 'the best is not kept', find: 'function saveBest() { try {', put: 'function saveBest() { return; try {' },
  ],
  known: [{ test: 'the difficulty you choose on the menu is the one you play', has: 'and the results say:', bug: 'the first run from the menu is played on the difficulty the map behind the menu was made for, and its time is saved for the one you chose' }],
};
