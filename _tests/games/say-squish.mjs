// Say Squish!: a photo every few seconds, points for how much of your face is in it. A round with people who stand still (no bots) makes every photo the same
const ready = async t => { await t.press('#ready'); await t.needs(() => __sq.M.ph === 'play' && __sq.S.ph === 'go', 4000, 'the round did not start'); };
const round = async (t, plan, n = 3) => { await t.eval(([plan, n]) => __sq.begin({ seed: 7, seats: ['You', 'Mop', 'Fig', 'Gus'].slice(0, n).map((name, look) => ({ name, look })), plan }), [plan, n]); await t.run(100); await ready(t); };
// everybody somewhere just before the flash, then the photo
const flash = async (t, place) => { await t.eval(() => { while (__sq.S.ph !== 'go' || __sq.S.t > 0.4) SQShow.step(__sq.M, [], true); }); await t.eval(`(${place})(__sq.S, (i, x, z, flat = 0) => Object.assign(__sq.S.ps[i], { x, z, y: 0, vx: 0, vz: 0, air: false, smile: 1, held: 0, flat }))`); await t.needs(() => __sq.S.ph === 'show', 1500, 'no photo was taken'); await t.run(1700); return t.eval(() => ({ me: document.querySelector('.pt').firstChild.textContent, rows: __sq.M.pics.at(-1).rows, chips: [...document.querySelectorAll('#chips .chip span')].map(s => +s.textContent) })); };
// hurry on: the rules are stepped with a bot in your seat
const hurry = (t, ph) => t.eval(ph => { const M = __sq.M; M.seats[0].bot = true; for (let i = 0; M.ph !== ph && i < 30000; i++) SQShow.step(M, [], true); M.seats[0].bot = false; }, ph);
const quit = async t => { if (await t.seen('#menuBtn')) { await t.press('#menuBtn'); await t.press('#leave'); } }, ticks = t => t.eval(() => document.querySelectorAll('#endAims li.on').length);
const job = async (t, sum) => { await t.press('#ready'); await t.run(300); await t.eval(() => { const M = __sq.M; M.seats[0].bot = true; while (M.S.shot < M.S.shots - 1 || M.S.t > 0.3) SQShow.step(M, [], true); M.seats[0].bot = false; }); await t.eval(sum => { __sq.S.ps[0].sum = sum; if (sum < 0) __sq.M.pics.forEach(p => { p.rows[0].see = 0; }); }, sum); await t.needs(() => __sq.page === 'end', 9000, 'the job never ended'); };
const enter = async t => { if (!await t.seen('#codeRow')) await t.press('#goCode'); await t.page.fill('#code', 'mop-123'); await t.press('#codeRow button'); await t.needs(() => __sq.page !== 'menu', 8000, 'could not get into the room: ' + await t.text('#msg')); };

export default {
  ready: () => window.__sq && __sq.page === 'menu',
  start: async t => { await t.press('#goSolo'); await t.run(400); await t.press('#quick'); await t.run(300); await t.fits('the card before a round'); await ready(t); }, playing: () => __sq.M?.ph === 'play' && __sq.page === '', now: () => [__sq.S.ph, __sq.S.shot, __sq.S.t.toFixed(1), __sq.S.ps.map(p => [p.x.toFixed(1), p.z.toFixed(1)])],
  play: async t => {
    const at = () => t.eval(() => { const p = __sq.S.ps[0]; return [p.x, p.st.hops]; }), a = await at(), d = a[0] > 0 ? -1 : 1; if (t.touch) { await t.drag(150, 600, 150 + 50 * d, 600, 500); await t.press('#hop'); } else { await t.key(d < 0 ? 'ArrowLeft' : 'ArrowRight', 500); await t.key(' '); }
    await t.run(200); const b = await at(); t.check((b[0] - a[0]) * d > 0.3, `half a second ${d < 0 ? 'left' : 'right'} moved it from ${a[0].toFixed(2)} to ${b[0].toFixed(2)}`); t.same(b[1], a[1] + 1, 'hops'); await t.needs(() => __sq.S.ph === 'show', 9000, 'no photo was taken'); await t.run(800); await t.fits('a photo');
  },
  pause: t => (t.touch ? t.press('#menuBtn') : t.key('Escape')), paused: () => __sq.page === 'pause', resume: t => t.press('#resume'),
  more: t => t.run(1500),
  restart: async t => { await hurry(t, 'end'); await t.needs(() => __sq.page === 'end', 2000, 'no last page'); await t.run(600); await t.fits('the last page'); await t.press('#again'); await ready(t); }, fresh: () => __sq.M.at === 0 && __sq.S.shot === 0 && __sq.S.ps.every(p => p.sum === 0) && !__sq.M.pics.length,
  toSave: async t => { await quit(t); await t.press('#lookR'); await t.page.fill('#name', 'Sam'); await t.press('#goSolo'); await t.press('#jobs li:first-child button'); await job(t, 9999); await t.press('#endMenu'); await t.press('#soloBack'); },
  saves: ['saysquish:name', 'saysquish:look', 'saysquish:solo'], saved: () => [document.querySelector('#name').value, document.querySelector('#name').placeholder, __sq.V.looks[2]],

  rules: {
    'you score for how much of your face is in the photo, double under the star and double in the last round': async t => {
      await round(t, [{ kind: 'class', tw: '', shots: 3 }, { kind: 'class', tw: '', dbl: true, shots: 1 }]); const worth = r => Math.round(100 * r.see * (0.5 + 0.5 * r.smile));
      const a = await flash(t, '(S, at) => { at(1, S.star.x, S.star.z); at(0, S.star.x, S.star.z + 1.1, 1); at(2, -9, 3); }'); t.check(a.rows[1].star && a.rows[1].see > 0.6, 'Mop should be under the star: ' + JSON.stringify(a.rows)); t.same([a.me, a.chips], ['0', [0, 2 * worth(a.rows[1]), 0]], 'your points squashed flat behind Mop, and everybody\'s');
      const b = await flash(t, '(S, at) => { at(0, S.star.x, S.star.z + 0.8); at(1, -9, 4); at(2, -9, 3); }'), p = worth(b.rows[0]); t.check(!b.rows[0].star && p > 40, 'you should be in the photo and not under the star: ' + JSON.stringify(b.rows[0])); t.same([b.me, b.chips[0]], ['+' + p, p], 'your points with nobody in front');
      const c = await flash(t, '(S, at) => { at(0, S.star.x, S.star.z); at(1, -9, 4); at(2, -9, 3); }'), q = 2 * worth(c.rows[0]); t.check(q > 120, 'you should be under the star: ' + JSON.stringify(c.rows[0])); t.same([c.me, c.chips[0]], ['+' + q, p + q], 'your points under the star'); await hurry(t, 'marks'); await t.run(300); await t.press('#marks'); await t.run(300); t.same(await t.text('#inK'), 'Round 2 of 2. Double points!', 'the card'); await ready(t);
      const d = await flash(t, '(S, at) => { at(0, S.star.x, S.star.z); at(1, -9, 4); at(2, -9, 3); }'), r = 4 * worth(d.rows[0]); t.same([d.me, d.chips[0]], ['+' + r, p + q + r], 'your points under the star in the last round'); await t.needs(() => __sq.page === 'end', 6000, 'the show did not end'); t.same(await t.text('#endT'), 'You win!', 'the words at the end');
    },
    'in Not Me! hiding pays, and being seen does not': async t => { await round(t, [{ kind: 'hide', tw: '', shots: 2 }], 2); const a = await flash(t, '(S, at) => { S.props = []; at(1, 0.4, 0.5); at(0, 0.4, 1.6, 1); }'); t.same([a.me, a.chips], ['+100', [100, 0]], 'you flat behind somebody'); const b = await flash(t, '(S, at) => { S.props = []; at(0, 0.4, 0.5); at(1, 0.4, 1.6, 1); }'); t.same([b.me, b.chips], ['0', [100, 100]], 'you in front'); },
    'landing on somebody squashes them, hopping into them knocks them over': async t => {
      await round(t, [{ kind: 'class', tw: '', shots: 6 }], 2); const put = z => t.eval(z => { const [a, b] = __sq.S.ps; for (const p of [a, b]) Object.assign(p, { y: 0, vx: 0, vz: 0, cd: 0, safe: 0, off: 0, down: 0, flat: 0, air: false }); a.x = -z / 2; b.x = z / 2; a.z = b.z = 1; __sq.S.t = 5; }, z);
      const hop = async () => { if (t.touch) { const [x, y] = await t.mid('#hop'); await t.finger('touchStart', [[120, 600]]); await t.finger('touchMove', [[170, 600]]); await t.finger('touchStart', [[170, 600], [x, y]]); await t.run(650); await t.finger('touchEnd'); } else { await t.page.keyboard.down('ArrowRight'); await t.key(' '); await t.run(600); await t.page.keyboard.up('ArrowRight'); } return t.eval(() => { const [a, b] = __sq.S.ps; return [b.st.flats, b.st.falls, a.st.got]; }); };
      await put(2.75); t.same(await hop(), [1, 0, 1], 'times squashed, times knocked over and your hits after a long hop'); await t.run(1500); await put(1.15); t.same(await hop(), [1, 1, 2], 'the same after a hop from close by');
    },
    'a job is ticked and saved, and opens the next one': async t => {
      await t.press('#goSolo'); const open = () => t.eval(() => document.querySelectorAll('#jobs button:not(:disabled)').length); const first = await open(); t.check(first > 0 && await t.eval(() => !!document.querySelector('#jobs button:disabled')), 'some jobs should be open at the start, and some not yet'); await t.press('#jobs li:first-child button'); await t.run(300); await job(t, -9999); t.same([await t.text('#endT'), await ticks(t)], ['Try that again', 0], 'coming last'); await t.press('#endMenu'); t.same(await open(), first, 'jobs open after coming last');
      await t.press('#jobs li:first-child button'); await t.run(300); await job(t, 9999); t.same([await t.text('#endT'), await t.eval(() => [0, 2].every(i => document.querySelectorAll('#endAims li')[i].classList.contains('on')))], ['You win!', true], 'coming first'); const n = await ticks(t); await t.press('#endMenu'); await t.press('#soloBack'); await t.load(true); await t.press('#goSolo'); t.same([await open(), (await t.text('#tot')).split(' ')[0]], [first + 1, String(n)], 'jobs open and ticks after opening the game again');
    },
  },
  online: {
    size2: 'phone', players: () => (__sq.net.room ? __sq.net.people().length : 0),
    join: async (t, room, seat) => { await t.page.fill('#name', seat ? 'Ben' : 'Ana'); await enter(t); },
    then: async (a, b, both) => {
      const all = async (ms, f, text) => a.need(await both(ms, async () => await a.eval(f) && await b.eval(f)), text), sums = t => t.eval(() => [...document.querySelectorAll('#chips .chip span')].map(s => +s.textContent)), run = t => t.eval(() => __sq.net.host);
      a.same([await run(a), await run(b)], [true, false], 'who runs the show'); await b.fits('the room'); await a.press('#optR button:nth-child(1)'); await a.press('#optF button:nth-child(1)'); await both(600); await a.press('#start'); await all(3000, () => __sq.page === 'intro', 'the card did not come to both'); await a.eval(() => { __sq.M.plan[0] = { kind: 'class', tw: '', dbl: false }; }); await a.press('#ready'); await both(700); a.check(await a.eval(() => __sq.M.ph === 'intro'), 'it does not wait for the other one'); await b.press('#ready'); await all(6000, () => __sq.S?.ph === 'go', 'the round did not start in both');
      const x = t => t.eval(() => __sq.S.ps[1].x), x0 = await x(a), d = x0 > 0 ? -1 : 1; await b.finger('touchStart', [[200, 600]]); await b.finger('touchMove', [[200 + 50 * d, 600]]); await both(600); await b.finger('touchEnd'); await both(500); const xa = await x(a), xb = await x(b); a.check((xa - x0) * d > 0.5 && Math.abs(xa - xb) < 0.25, `Ben went from ${x0.toFixed(2)} to ${xb.toFixed(2)}, and the other window has them at ${xa.toFixed(2)}`);
      a.need(await both(9000, () => a.eval(() => __sq.S.t < 0.3)), 'the clock does not run'); await a.eval(() => { const S = __sq.S; Object.assign(S.ps[0], { x: S.star.x, z: S.star.z, vx: 0, vz: 0, smile: 1 }); });
      await all(12000, () => __sq.M.pics.length === 1 && !document.querySelector('#card').hidden, 'the photo did not come to both'); await both(1700); a.same(await sums(b), await sums(a), 'the points in the second window'); a.check((await sums(a))[0] > 100, 'Ana was under the star, and has ' + (await sums(a))[0]);
      await a.press('#menuBtn'); await a.press('#leave'); a.need(await both(9000, () => b.eval(() => __sq.net.host && __sq.M?.ph === 'play' && __sq.M.pics.length > 1)), 'the one who ran the show left, and it did not go on'); await enter(a); a.need(await both(8000, () => a.eval(() => __sq.M?.pics.length > 0 && __sq.me === 0)), 'coming back did not give the same seat back');
    },
  },
  breaks: [
    { name: 'the star counts for nothing', file: 'core.js', find: 'pts = Math.round(100 * q) * (st ? 2 : 1);', put: 'pts = Math.round(100 * q);', test: 'you score for how much of your face is in the photo, double under the star and double in the last round' },
    { name: 'the last round is not double', file: 'core.js', find: 'pts *= S.dbl;', put: '', test: 'you score for how much of your face is in the photo, double under the star and double in the last round' },
    { name: 'Not Me! pays everybody', file: 'core.js', find: 'pts = p.off || v > 0.8 ? 0 :', put: 'pts = p.off ? 0 : v > 0.8 ? 50 :', test: 'in Not Me! hiding pays, and being seen does not' },
    { name: 'landing on somebody does nothing', file: 'core.js', find: 'if (up.vy < 0 && up.y < 1 && !again', put: 'if (false && !again', test: 'landing on somebody squashes them, hopping into them knocks them over' },
    { name: 'the ticks are not saved', file: 'game.js', find: "store.set('solo', s.join('.'));", put: '', test: 'a job is ticked and saved, and opens the next one' },
    { name: 'friends never get the photo', file: 'net.js', find: "N.out.p = N.last = M.id % 1e6 + '!' + Sh.packPic(M.pics[M.pics.length - 1]);", put: '', test: 'online' },
    { name: 'nobody takes over when the runner leaves', file: 'net.js', find: 'if (!N.ref) return; var t = N.now(), live =', put: 'if (!N.ref || Game.M && !N.host) return; var t = N.now(), live =', test: 'online' },
    { name: 'the pause does not stop it', file: 'game.js', find: "if (mode === 'solo' && M && page !== 'pause') {", put: "if (mode === 'solo' && M) {" },
    { name: 'HOP does nothing', file: 'game.js', find: "$('hop').addEventListener('pointerdown', function (e) { e.preventDefault(); Snd.on(); hopNow();", put: "$('hop').addEventListener('pointerdown', function (e) { e.preventDefault(); Snd.on();", size: 'phone' },
  ],
};
