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
// it stays far off and in its first seconds, when it leaves you alone
const away = t => t.eval(() => { const { EN, P, G } = __bre; G.t = 1; Object.assign(EN, { x: P.x < 44 ? 86 : 2, z: P.z < 44 ? 86 : 2, state: 'wander', path: [], pi: 0, sees: false }); });
const TIRED = 'running wears you out, and only a rest lets you run again', GENTLE = 'Gentler scare keeps its face out of yours, and the settings are still there the next time', WALLS = 'a wall stops you, and a doorway or an open side lets you through', DARK = 'in the dark the flashlight keeps you calm, but it sees you from further away';
const HEARD = 'it hears you pick up a tape wherever it is, and every tape makes it faster', LOW = 'crouching you are slower, but it has to come nearer to see you', MAPS = 'on every map you can walk to all the tapes and out, and it starts far from you', LAST = 'the results have your time, your tapes and the metres you walked, and the clock stands still in the pause';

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
    [TIRED]: async t => {
      const speed = () => t.eval(() => __bre.P.speed), tired = () => t.eval(() => document.querySelector('#bSta').classList.contains('low')), hold = async (ms, run) => { if (run) await t.page.keyboard.down('Shift'); await t.page.keyboard.down('w'); await t.run(ms); const v = await speed(); await t.page.keyboard.up('w'); if (run) await t.page.keyboard.up('Shift'); return v; };
      await t.press('#play'); await t.run(200); await away(t); const walk = await hold(700); await t.run(1000); await away(t); const run = await hold(5000, true); t.check(run > walk * 1.5, `running for five seconds you go ${run.toFixed(1)}, walking ${walk.toFixed(1)}`); t.same(await tired(), false, 'whether the bar is red after five seconds');
      await t.eval(() => { __bre.P.sta = 0.1; }); await away(t); const out = await hold(1200, true); t.check(Math.abs(out - walk) < 0.2, `out of breath you go ${out.toFixed(1)}, walking ${walk.toFixed(1)}`); t.same(await tired(), true, 'whether the bar is red when you are out of breath');
      await t.run(700); await away(t); const soon = await hold(400, true); t.check(soon < walk + 0.2, `after less than a second of rest you go ${soon.toFixed(1)} again`); await t.run(2000); await away(t); const rested = await hold(700, true); t.check(rested > walk * 1.5, `after a rest you go ${rested.toFixed(1)}`);
    },
    [GENTLE]: async t => {
      // how near its face comes to yours when it has you, by its head and the camera (which first falls in from above)
      const face = async () => { await t.press('#play'); await t.run(1200); await t.eval(() => { const { G, EN, P } = __bre; G.t = 60; EN.x = P.x + 0.5; EN.z = P.z; }); await t.needs(() => __bre.G.state === 'caught', 500, 'it did not catch you'); let near = 9; for (let i = 0; i < 12; i++) { await t.run(100); near = Math.min(near, await t.eval(() => { const { head, cam } = __bre; return head.getWorldPosition(head.position.clone()).distanceTo(cam.position); })); } await t.needs(() => !document.querySelector('#over').hidden, 3000, 'no results after it caught you'); await t.press('#toMenu'); return near; };
      const set = () => t.eval(() => [document.querySelector('#gentle').checked, document.querySelector('#gfx').value, +document.querySelector('#sens').value]), kept = () => t.eval(() => { const o = JSON.parse(localStorage['bre:settings'] || '{}'); return [o.gentle, o.gfx, o.sens]; }), was = await set(), wild = await face(); await t.press('.set summary');
      await t.press('#gentle'); t.same(await kept(), await set(), 'the settings kept after Gentler scare'); await t.page.selectOption('#gfx', 'low'); t.same(await kept(), await set(), 'the settings kept after the graphics'); await t.page.focus('#sens'); await t.keys(['ArrowRight', 'ArrowRight', 'ArrowRight']); t.same(await kept(), await set(), 'the settings kept after the sensitivity');
      const mine = await set(); t.same([was[0], mine[0], mine[1], mine[2] > was[2]], [false, true, 'low', true], 'Gentler scare before and after, the graphics, and whether the sensitivity went up'); const calm = await face(); t.check(wild < 0.6 && calm > wild + 0.3, `its face came to ${wild.toFixed(2)} m from yours, and with Gentler scare to ${calm.toFixed(2)} m`); await t.load(true); t.same(await set(), mine, 'the settings, the game opened again');
    },
    [WALLS]: async t => {
      // walks for a second and a half from the middle of a cell that has this on this side (1 a wall, 2 a doorway, 0 nothing): how many metres you got
      const go = async (side, run) => { const at = await t.eval(side => { const { N, C, P, Ew, Sw } = __bre, E = Ew(), S = Sw(); for (let i = N + 1; i < N * (N - 1); i++) { const x = i % N, z = Math.floor(i / N); if (!x || x === N - 1) continue; const l = [[E[i], -Math.PI / 2], [E[i - 1], Math.PI / 2], [S[i], Math.PI], [S[i - N], 0]].find(s => s[0] === side); if (!l) continue; P.x = (x + 0.5) * C; P.z = (z + 0.5) * C; P.yaw = l[1]; P.pitch = 0; P.speed = 0; return [P.x, P.z]; } return null; }, side); t.need(at, 'no cell with side ' + side); await away(t); if (run) await t.page.keyboard.down('Shift'); await t.key('w', 1500); if (run) await t.page.keyboard.up('Shift'); return t.eval(([x, z]) => Math.hypot(__bre.P.x - x, __bre.P.z - z), at); };
      await t.press('#play'); await t.run(200); for (const run of [false, true]) { const wall = await go(1, run); t.check(wall > 1.2 && wall < 1.9, `${run ? 'running' : 'walking'} at a wall 2 m away you went ${wall.toFixed(1)} m`); } for (const [side, what] of [[2, 'a doorway'], [0, 'an open side']]) { const on = await go(side); t.check(on > 3, `walking at ${what} 2 m away you went ${on.toFixed(1)} m`); }
    },
    [DARK]: async t => {
      // the middle of a cell with every light round it dead, and it (looking your way) this many cells down a straight way with nothing between
      const dark = (near, far) => t.eval(([near, far]) => { const { N, C, P, EN, PAN, los } = __bre, L = PAN(), at = i => [(i % N + 0.5) * C, (Math.floor(i / N) + 0.5) * C]; for (let i = N + 1; i < N * (N - 1); i++) { const x = i % N; if (!x || x === N - 1 || [-1, 0, 1].some(a => [-N, 0, N].some(b => L[i + a + b] !== 1))) continue; const [px, pz] = at(i); for (const d of [1, -1, N, -N]) for (let n = near; n <= far; n++) { const j = i + d * n; if (j < 0 || j >= N * N || (Math.abs(d) === 1 && Math.floor(j / N) !== Math.floor(i / N))) break; const [ex, ez] = at(j); if (!los(ex, ez, px, pz)) break; Object.assign(P, { x: px, z: pz, san: 100, light: false, speed: 0 }); __bre.setTorch(); Object.assign(EN, { x: ex, z: ez, rx: ex, rz: ez, yaw: Math.atan2(-(px - ex), -(pz - ez)), state: 'wander', tx: px, tz: pz, path: [], pi: 0, repath: 0, seeT: 0, sees: false }); return n * C; } } return 0; }, [near, far]);
      const fall = async () => { await away(t); const was = await t.eval(() => __bre.P.san); await t.run(2000); return was - await t.eval(() => __bre.P.san); }, state = () => t.eval(() => __bre.EN.state);
      await t.press('#play'); await t.run(200); let m = 0; for (let seed = 1; seed < 30 && !m; seed++) { await t.eval(s => __bre.newRun(s), seed); m = await dark(3, 5); } t.need(m > 8 && m < 21, 'no dark place with a straight way to it'); await t.run(50); const black = await fall(); await t.key('f', 50); const lit = await fall(); t.check(lit > 0 && black > lit * 2, `two seconds in the dark cost ${black.toFixed(2)} of your sanity, with the flashlight on ${lit.toFixed(2)}`);
      await dark(3, 5); await t.eval(() => { __bre.G.t = 20; }); await t.run(300); t.same(await state(), 'wander', `what it does when it looks your way in the dark from ${m} m`); await t.key('f', 50); await t.run(200); t.same(await state(), 'chase', 'what it does when you switch the flashlight on');
    },
    [HEARD]: async t => {
      // you at this tape and it 30 to 60 m away behind walls. Where it goes when you pick it up, and how many metres it does in a second
      const go = async i => { await t.eval(i => { const { P, G, tapes } = __bre, p = tapes[i].position; G.t = 20; G.tapes = i; P.x = p.x + (p.x < 44 ? 3 : -3); P.z = p.z; tapes.forEach((q, k) => { q.userData.taken = k < i; }); }, i); t.need(await place(t, 30, 60, false), 'no cell far off and out of sight'); await t.run(50); const before = await t.eval(() => __bre.EN.state); await tape(t, i); const to = await t.eval(() => [__bre.EN.state, Math.hypot(__bre.EN.tx - __bre.P.x, __bre.EN.tz - __bre.P.z) < 1]); let m = 0, at = null; for (let n = 0; n < 21; n++) { const p = await t.eval(() => [__bre.EN.x, __bre.EN.z]); if (at) m += Math.hypot(p[0] - at[0], p[1] - at[1]); at = p; await t.run(50); } return { before, to, m, after: await t.eval(() => __bre.EN.state) }; };
      await t.press('#play'); await t.run(200); await t.eval(() => __bre.newRun(1007)); await t.run(50); const one = await go(0), five = await go(4); for (const [r, what] of [[one, 'the first tape'], [five, 'the fifth']]) t.same([r.before, r.to, r.after], ['wander', ['investigate', true], 'investigate'], `what it does before you pick up ${what}, whether it comes to where you are after that, and a second later`);
      t.check(one.m > 1.5 && five.m > one.m * 1.15, `a second after the first tape it had come ${one.m.toFixed(2)} m, after the fifth ${five.m.toFixed(2)} m`);
    },
    [LOW]: async t => {
      // it at the end of a straight, lit way this many cells long, looking at you
      const face = n => t.eval(n => { const { N, C, P, EN, G, PAN, los } = __bre, L = PAN(), at = i => [(i % N + 0.5) * C, (Math.floor(i / N) + 0.5) * C]; for (let i = N + 1; i < N * (N - 1); i++) { const x = i % N; if (!x || x === N - 1 || [0, 1, -1, N, -N].some(a => L[i + a])) continue; for (const d of [1, -1, N, -N]) { const j = i + d * n; if (j < 0 || j >= N * N || Math.abs(d) === 1 && Math.floor(j / N) !== Math.floor(i / N)) continue; const [px, pz] = at(i), [ex, ez] = at(j); if (!los(ex, ez, px, pz)) continue; G.t = 20; Object.assign(P, { x: px, z: pz, speed: 0, light: false }); Object.assign(EN, { x: ex, z: ez, rx: ex, rz: ez, yaw: Math.atan2(-(px - ex), -(pz - ez)), state: 'wander', tx: ex, tz: ez, path: [], pi: 0, repath: 5, seeT: 0, sees: false, stare: 0 }); return n * C; } } return 0; }, n), does = async n => { t.need(await face(n), `no straight lit way of ${n} cells`); await t.run(100); return t.eval(() => __bre.EN.state); };
      const pace = async () => { await away(t); await t.page.keyboard.down('w'); await t.run(600); const v = await t.eval(() => __bre.P.speed); await t.page.keyboard.up('w'); await t.run(300); return v; };
      await t.press('#play'); await t.run(200); await t.eval(() => __bre.newRun(1007)); await t.run(50); const up = await does(4), walk = await pace(); await t.key('c', 50); const low = await does(4), creep = await pace(), near = await does(3); await t.key('c', 50); const again = await does(4);
      t.same([up, low, near, again], ['chase', 'wander', 'chase', 'chase'], 'what it does when it looks at you in the light: standing 16 m away, crouching there, crouching 12 m away, and standing up again at 16 m'); t.check(creep > 0.5 && creep < walk * 0.75, `crouching you go ${creep.toFixed(1)}, walking ${walk.toFixed(1)}`);
    },
    [MAPS]: async t => {
      await t.press('#play'); await t.run(200);
      // you on foot from the start to every tape in turn and then out, W held, cell after cell by the shortest way (it leaves you alone in the first seconds, so the clock is held there). What went wrong, and how far off it started
      const walk = seed => t.eval(seed => { const { newRun, N, C, P, EN, G, K, Ew, Sw, step, tapes, setState } = __bre; newRun(seed); setState('play'); const E = Ew(), S = Sw(), cell = o => Math.floor(o.z / C) * N + Math.floor(o.x / C), open = (i, d) => { const x = i % N; return d === 1 ? x < N - 1 && E[i] !== 1 : d === -1 ? x > 0 && E[i - 1] !== 1 : d === N ? i + N < N * N && S[i] !== 1 : i >= N && S[i - N] !== 1; };
        const path = (a, b) => { const from = { [a]: a }, q = [a]; for (const c of q) { if (c === b) break; for (const d of [1, -1, N, -N]) if (open(c, d) && from[c + d] === undefined) { from[c + d] = c; q.push(c + d); } } if (from[b] === undefined) return null; const l = [b]; while (l[0] !== a) l.unshift(from[l[0]]); return l; };
        const far = path(cell(P), cell(EN)), go = (x, z) => { for (let n = 0; n < 400; n++) { if (Math.hypot(x - P.x, z - P.z) < 0.4 || G.state !== 'play') return true; P.yaw = Math.atan2(-(x - P.x), -(z - P.z)); G.t = 1; step(1 / 60); } return false; }, to = (o, what) => { const l = path(cell(P), cell(o)); if (!l) return 'no way to ' + what; for (const c of l) if (!go((c % N + 0.5) * C, (Math.floor(c / N) + 0.5) * C)) return 'stuck on the way to ' + what; go(o.x, o.z); return ''; };
        K.KeyW = true; let bad = ''; for (let i = 0; i < tapes.length && !bad; i++) bad = to(tapes[i].position, 'tape ' + (i + 1)) || (tapes[i].userData.taken ? '' : `tape ${i + 1} can’t be picked up`); if (!bad) bad = to(__bre.EXIT, 'the exit') || (G.state === 'won' ? '' : 'at the exit with all the tapes and not out'); K.KeyW = false; return { bad, off: far ? far.length - 1 : 0 }; }, seed);
      for (const seed of [11, 22, 33, 44, 55]) { const r = await walk(seed); t.same(r.bad, '', `map ${seed}, on foot to all the tapes and out`); t.check(r.off >= 10, `on map ${seed} it starts ${r.off} cells away from you`); }
    },
    [LAST]: async t => {
      const card = async () => ({ time: await t.text('#sTime'), tapes: await t.text('#sTapes'), metres: parseInt(await t.text('#sDist')), words: await t.text('#overL') }), secs = s => { const [m, n] = s.split(':'); return m * 60 + +n; }, clock = async () => secs(await t.text('#clock'));
      const lose = async () => { await t.eval(() => { __bre.G.t += 60; }); await t.run(100); await t.eval(() => { const { EN, P } = __bre; EN.x = P.x + 0.5; EN.z = P.z; }); await t.needs(over, 5000, 'it stood next to you and there are no results'); };
      // back and forth, and how far that was
      const steps = async n => { let m = 0; for (let i = 0; i < n; i++) { const at = () => t.eval(() => [__bre.P.x, __bre.P.z]), a = await at(); await t.key(i % 2 ? 's' : 'w', 900); await t.run(400); const b = await at(); m += Math.hypot(a[0] - b[0], a[1] - b[1]); } return m; };
      await t.press('#play'); await t.run(200); await t.eval(() => __bre.newRun(1007)); await t.run(50); await away(t); const c = await clock(), m = await steps(6); const d = await clock(); t.check(d - c >= 7 && d - c <= 9, `the clock went from ${c} to ${d} s in eight seconds`); await t.key('p', 50); await t.run(5000); t.same(await clock(), d, 'the clock after five seconds of pause'); await t.press('#resume'); await tape(t, 0); await tape(t, 1); await away(t); await t.run(1000); await lose(); const a = await card(), all = await t.eval(() => __bre.tapes.length);
      t.check(m > 10 && Math.abs(a.metres - m) <= 1, `you walked ${m.toFixed(1)} m and the results say ${a.metres}`); t.same([a.tapes, Math.abs(secs(a.time) - await clock()) <= 1], ['2/' + all, true], 'the tapes on the results, and whether their time is the one on the clock');
      await t.press('#again'); await t.run(300); await away(t); for (let i = 0; i < all; i++) await tape(t, i); await away(t); await t.run(1000); await lose(); const b = await card(); t.same([b.tapes, b.metres, secs(b.time) < 70], [all + '/' + all, 0, true], 'the next run, caught with all the tapes and without a step: tapes, metres, and whether the time is of this run'); t.check(b.words && b.words !== a.words, `caught with two tapes and with all of them, the words are the same: ${b.words}`);
    },
  },
  breaks: [
    { name: 'you can run for ever', find: 'P.sta + (run ? -dt / 6 :', put: 'P.sta + (run ? 0 :', test: TIRED },
    { name: 'a moment’s rest is enough', find: 'if (P.tired && P.sta > 0.35) P.tired = false;', put: 'if (P.tired && P.sta > 0.05) P.tired = false;', test: TIRED },
    { name: 'Gentler scare changes nothing', find: 'const soft = SET.gentle || RM;', put: 'const soft = RM;', test: GENTLE },
    { name: 'Gentler scare is forgotten', find: 'SET.gentle = e.target.checked; saveSet();', put: 'SET.gentle = e.target.checked;', test: GENTLE },
    { name: 'the graphics are forgotten', find: 'SET.gfx = e.target.value; saveSet();', put: 'SET.gfx = e.target.value;', test: GENTLE },
    { name: 'the settings are kept but not used', find: "Object.assign(SET, JSON.parse(localStorage.getItem('bre:settings') || '{}'));", put: '', test: GENTLE },
    { name: 'the sensitivity is forgotten', find: 'SET.sens = +e.target.value; saveSet();', put: 'SET.sens = +e.target.value;', test: GENTLE },
    { name: 'you walk through walls', find: 'pushOut(P, 0.33);', put: '', test: WALLS },
    { name: 'the doorways are walled up', find: 'if (type === 1) seg(', put: 'if (type) seg(', test: WALLS },
    { name: 'the dark does nothing to you', find: 'if (lit < 0.35 && !P.light) drain += 0.8;', put: '', test: DARK },
    { name: 'it does not mind the flashlight', find: 'if (P.light && P.bat > 0) range = Math.max(range, 25);', put: '', test: DARK },
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a run is Spanish, and EN brings the English back' },
    { name: 'the exit opens with four tapes', find: 'if (G.tapes === TAPES) {', put: 'if (G.tapes === TAPES - 1) {', test: 'the exit opens with the fifth tape, and only a faster escape is a new best' },
    { name: 'any escape is a new best', find: 'if (!prev || G.t < prev) {', put: 'if (true) {', test: 'the exit opens with the fifth tape, and only a faster escape is a new best' },
    { name: 'it cannot see', find: 'function entSees() {', put: 'function entSees() { return false;', test: 'it chases you when it sees you, and catches you' },
    { name: 'it never catches you', find: 'if (d < 0.95 && !grace) caught();', put: '', test: 'it chases you when it sees you, and catches you' },
    { name: 'creeping is as loud as running', find: 'const kind = run ? 2 : crouch ? 0 : 1;', put: 'const kind = 2;', test: 'it hears you run, and not creep' },
    { name: 'water does nothing', find: 'P.san = Math.min(100, P.san + 40);', put: '', test: 'almond water calms you, and the flashlight runs down' },
    { name: 'every difficulty is Easy', find: 'G.diff = DIFFS[SET.diff] || DIFFS[1];', put: 'G.diff = DIFFS[0];', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'the first run keeps the difficulty of before', find: 'G.diff = DIFFS[SET.diff] || DIFFS[1];', put: '', test: 'the difficulty you choose on the menu is the one you play' },
    { name: 'one best for all difficulties', find: 'BEST[SET.diff] = Math.round(G.t);', put: 'BEST[0] = BEST[1] = BEST[2] = Math.round(G.t);', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'the difficulty is forgotten', find: 'SET.diff = +b.dataset.diff; saveSet();', put: 'SET.diff = +b.dataset.diff;', test: 'Nightmare comes for you sooner than Easy, and each has a best of its own' },
    { name: 'Listen points to any tape', find: 'if (d < bd) { bd = d; b = t; }', put: 'b = t;', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'listening makes no sound', find: 'SFX.listen(); noise(9);', put: 'SFX.listen();', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'you can listen as often as you like', find: 'G.listenCd = 14;', put: '', test: 'Listen points to the nearest tape and then to the exit, and it can hear you listen' },
    { name: 'it never gives up', find: 'if (EN.lost > 3.2) {', put: 'if (EN.lost > 3200) {', test: 'when it has lost sight of you it goes where it saw you last, and gives up' },
    { name: 'it always knows where you are', find: "EN.tx = EN.state === 'hunt' ? P.x : EN.lastX; EN.tz = EN.state === 'hunt' ? P.z : EN.lastZ;", put: 'EN.tx = P.x; EN.tz = P.z;', test: 'when it has lost sight of you it goes where it saw you last, and gives up' },
    { name: 'the pause button does nothing', find: "if (e.code === 'KeyP') pauseGame();", put: '' },
    { name: 'the best is not kept', find: 'function saveBest() { try {', put: 'function saveBest() { return; try {' },
    { name: 'picking up a tape makes no noise', find: "if (EN.state !== 'chase' && G.t > G.diff.grace * 0.5) { EN.state = 'investigate'; EN.tx = P.x; EN.tz = P.z; EN.repath = 0; }", put: '', test: HEARD },
    { name: 'the tapes don’t make it faster', find: 'G.diff.k * (1 + 0.05 * G.tapes + (G.unlocked ? 0.06 : 0))', put: 'G.diff.k', test: HEARD },
    { name: 'crouching hides nothing', find: 'if (P.crouch) range *= 0.7;', put: '', test: LOW },
    { name: 'crouched it never sees you', find: 'if (P.crouch) range *= 0.7;', put: 'if (P.crouch) return false;', test: LOW },
    { name: 'you creep as fast as you walk', find: 'const maxSp = crouch ? 1.6 :', put: 'const maxSp = crouch ? 3.0 :', test: LOW },
    { name: 'the doorways are too narrow for you', find: 'pushOut(P, 0.33);', put: 'pushOut(P, 1.2);', test: MAPS },
    { name: 'the way out is out of reach', find: 'if (dExit < 1.25) {', put: 'if (dExit < 0.3) {', test: MAPS },
    { name: 'it starts next to you', find: 'if (dist[i] >= 12 && s > eb)', put: 'if (dist[i] === 3 && s > eb)', test: MAPS },
    { name: 'the metres are not counted', find: 'G.walked += moved;', put: '', test: LAST },
    { name: 'the clock runs on in the pause', find: "G.state = 'pause'; show('pause');", put: "G.state = 'pause'; show('pause'); setInterval(() => { if (G.state === 'pause') $('clock').textContent = fmt(G.t += 1); }, 1000);", test: LAST },
    { name: 'the results always have all the tapes', find: "$('sTapes').textContent = G.tapes +", put: "$('sTapes').textContent = TAPES +", test: LAST },
    { name: 'the next run begins with the tapes of the last', find: 'G.t = 0; G.tapes = 0;', put: 'G.t = 0;', test: LAST },
  ],
};
