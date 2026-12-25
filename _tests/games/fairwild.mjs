// Golf Tour (fairwild)
const choose = async (t, seg, label) => t.press(`${seg} button:nth-child(${1 + await t.eval(([s, l]) => [...document.querySelector(s).children].findIndex(b => b.textContent.includes(l)), [seg, label])})`);
const aim = t => t.needs(() => __fw.GS.mode === 'aim', 15000, 'it is not our shot');
// past the look round the hole, to the first shot
const tee = async t => { await t.needs(() => /fly|aim/.test(__fw.GS.mode), 15000, 'no hole'); if (await t.eval(() => __fw.GS.mode === 'fly')) { if (t.touch) { const [x, y] = await t.mid('#view'); await t.tapAt(x, y); } else await t.key(' '); } await aim(t); };
const start = async (t, holes, { fmt, course } = {}) => { await t.press('#tNew'); if (course) await choose(t, '#courseList', course); await choose(t, '#segHoles', holes); if (fmt) await choose(t, '#segFmt', fmt); await t.press('#sGo'); await tee(t); };
// three holes, on low graphics (a hole is built faster)
const quick = async (t, o) => { await t.eval(() => { __fw.SET.gfx = 'low'; }); await start(t, 'Quick 3', o); };
const press = t => t.touch ? t.press('#swingBtn') : t.key(' ');
// three presses, like a player: start, how hard, and as the mark comes back to the line
const swing = async (t, power) => { await press(t); await t.needs(p => __fw.GS.p >= p - 0.02, 5000, 'the swing does not go back', power); await press(t); await t.needs(() => __fw.GS.mode !== 'swing' || __fw.GS.m < 0.05, 5000, 'the swing does not come down'); await press(t); t.need(await t.until(() => __fw.GS.mode === 'flight', 500), 'the ball was not hit'); };
// it lies still, or the game asks where to drop
const rest = t => t.needs(() => __fw.GS.mode !== 'flight' || __fw.GS.paused, 40000, 'the ball never stops');
// so many strokes played, and the ball this near the hole (or anywhere)
const lie = (t, strokes, at) => t.eval(([n, at]) => { const { GS } = __fw; GS.strokes = n; GS.ball.x = at.x != null ? at.x : GS.pin.x - at.d * __fw.H.app.x; GS.ball.z = at.z != null ? at.z : GS.pin.z - at.d * __fw.H.app.z; __fw.prepareShot(); }, [strokes, at]);
const tap = async (t, strokes) => { await lie(t, strokes - 1, { d: 0.5 }); await swing(t, 0.2); await rest(t); };
const G = t => t.eval(() => { const { GS } = __fw, r = GS.round; return { n: GS.strokes, x: Math.round(GS.ball.x), z: Math.round(GS.ball.z), mode: GS.mode, scores: r && [...r.scores], hole: __fw.H.num, par: __fw.H.par, i: r && r.i }; });

export default {
  limit: 300, // (each hole is modelled, planted and painted before the first shot)
  // the game saves nothing for a page a machine drives, unless it is asked to
  query: '?save=1', ready: () => window.__fw && __fw.GS.mode === 'title' && !document.querySelector('#title').hidden,
  start: t => start(t, '18'), playing: () => /aim|swing|flight/.test(__fw.GS.mode), now: () => { const g = __fw.GS; return [g.mode, g.strokes, g.playT, g.p]; },
  play: async t => { if (t.touch) await t.press('#aL'); else { await t.key('a', 300); await t.key('e'); await t.key('q'); } await swing(t, 0.9); await t.run(500); },
  pause: t => t.press('#bMenu'), paused: () => __fw.GS.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#pResume'),
  more: async t => { await rest(t); await t.run(500); },
  restart: async t => { await t.press('#bMenu'); await t.press('#pAbandon'); await start(t, '18'); }, fresh: () => { const g = __fw.GS; return g.strokes === 0 && g.round.i === 0 && !g.round.scores.length && g.ball.x === 0; },
  saves: ['fairwild:round', 'fairwild:settings'], saved: () => [localStorage['fairwild:round'], localStorage['fairwild:settings'], !document.querySelector('#tResume').hidden],
  toSave: async t => { await swing(t, 0.8); await rest(t); if (await t.seen('#relief')) await t.press('#rlList .pri'); await t.press('#bMenu'); await t.press('#pQuit'); await t.needs(() => !document.querySelector('#title').hidden, 2000, 'no menu after leaving'); },

  rules: {
    'a putt that drops ends the hole, and the card says what it was': async t => {
      await quick(t); const { par } = await G(t); await tap(t, par - 1); t.same([await t.text('#bnT'), (await G(t)).scores], ['Birdie', [par - 1]], 'the words and the card after a putt for birdie'); await tee(t); const g = await G(t); t.same([g.i, g.n], [1, 0], 'the next hole and its strokes');
      await lie(t, 2, { d: 5 }); await swing(t, 0.2); await rest(t); t.same([(await G(t)).mode, (await G(t)).n], ['aim', 3], 'after a putt that stops short'); t.check((await t.text('#hTotal')).endsWith('-1'), 'one under, and it says “' + await t.text('#hTotal') + '”');
    },
    'in the water or out of bounds costs a stroke': async t => {
      await quick(t, { course: 'Pinecrown' }); await lie(t, 1, { x: 0, z: 0 }); await t.eval(() => { __fw.GS.yaw += Math.PI / 2; }); await swing(t, 1); await rest(t); let g = await G(t); t.same([g.n, g.x, g.z], [3, 0, 0], 'strokes and place after a ball out of bounds');
      const w = await t.eval(() => { const { H, GS } = __fw, b = H.box, W = (x, z) => H.surf(x, z) === 8 && !H.isOB(x, z); for (let x = b.x0; x < b.x1; x += 3) for (let z = b.z0; z < b.z1; z += 3) if (W(x, z) && W(x + 6, z) && W(x - 6, z) && W(x, z + 6) && W(x, z - 6)) for (let a = 0; a < 6.3; a += 0.4) { const X = x + 40 * Math.cos(a), Z = z + 40 * Math.sin(a); if ([2, 3].includes(H.surf(X, Z)) && !H.isOB(X, Z)) return { x: X, z: Z, yaw: Math.atan2(x - X, z - Z) }; } return null; });
      t.need(w, 'no water on this hole'); await lie(t, 1, w); const p = await t.eval(yaw => { const { GS, CLUBS } = __fw; GS.club = CLUBS.length - 2; GS.yaw = yaw; GS.wind.x = GS.wind.z = GS.gust = 0; return 40 / __fw.effCarry(CLUBS[GS.club], GS.lie); }, w.yaw);
      await swing(t, p); await rest(t); t.check(await t.seen('#relief'), 'in the water, and nobody asks where to drop'); await t.press('#rlList .pri'); await aim(t); g = await G(t); t.same(g.n, 3, 'strokes after a ball in the water'); t.check(await t.eval(() => __fw.H.surf(__fw.GS.ball.x, __fw.GS.ball.z) !== 8), 'the ball was dropped in the water');
    },
    'a round goes on from the same shot': async t => { await quick(t); await swing(t, 0.8); await rest(t); if (await t.seen('#relief')) await t.press('#rlList .pri'); await aim(t); const g = await G(t); t.check(g.x || g.z, 'the ball is still on the tee'); await t.load(true); await t.press('#tResume'); await tee(t); t.same(await G(t), g, 'the shot after coming back'); },
    'the last hole ends the round, and its points are kept': async t => {
      await quick(t); await t.eval(() => { const r = __fw.GS.round; r.i = 2; r.scores = r.holes.slice(0, 2).map(h => __fw.COURSES.find(c => c.id === r.course).holes[h - 1][0]); __fw.startHole(false); }); const { par } = await G(t); await tap(t, par + 1);
      await t.needs(() => !document.querySelector('#end').hidden, 6000, 'no results after the last hole'); t.check((await t.text('#endT')).startsWith('+1 · '), 'par, par and a bogey, and it says “' + await t.text('#endT') + '”'); const xp = await t.eval(() => __fw.CAR.xp); t.check(xp > 0, 'no points for a round'); await t.load(true); t.check((await t.text('#xpInfo')).startsWith(xp + ' XP'), `${xp} points, and the next day ${await t.text('#xpInfo')}`); t.check(!await t.seen('#tResume'), 'a finished round can be gone on with');
    },
    'match play is won hole by hole': async t => {
      await quick(t, { fmt: 'Match' }); const won = async words => { const { par } = await G(t); await t.eval(p => { Object.assign(__fw.GS.round.opp, { h: p, st: [...Array(p).keys()].map(i => i < p - 1 ? [90 / (i + 1), 'on the fairway'] : [0, 'in']) }); }, par); await tap(t, par - 1); t.same(await t.text('#bnT'), words, 'the words after one stroke fewer'); };
      await won('Hole won'); await tee(t); await won('Hole won'); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'two up with one to play, and the match goes on'); t.same(await t.text('#endT'), 'You win 2 & 1', 'the result');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#tOnline'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#onGo'); await t.needs(() => !document.querySelector('#onLobby').hidden, 20000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + __fw.Net.others.size,
    then: async (a, b, both) => {
      await a.press('#onStart'); const on = () => !!(__fw.GS.round && __fw.GS.round.match) && /fly|aim/.test(__fw.GS.mode); a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the host started, but both are not in the match'); const hole = t => t.eval(() => [__fw.H.num, __fw.GS.round.course, __fw.GS.wind.s, __fw.GS.pin.x]); a.same(await hole(b), await hole(a), 'the hole, the wind and the pin for the guest');
      await tee(b); const { par } = await G(b); await tap(b, par - 1); const row = () => a.eval(n => { const e = [...document.querySelectorAll('#lb .lr')].find(r => r.textContent.includes(n)); return e && e.textContent; }, b.uid.slice(0, 8)); await both(6000, async () => /-1/.test(await row())); a.check(/-1\s*Thru 1/.test(await row()), 'the guest made a birdie, and the host reads “' + await row() + '”');
    },
  },
  breaks: [
    { name: 'the ball never drops', find: "if (sp2 < max || (off < 0.45 && sp2 < 2.4)) { result = 'holed';", put: "if (false) { result = 'holed';", test: 'a putt that drops ends the hole, and the card says what it was' },
    { name: 'water is free', find: 'GS.strokes++;\n    if (d) {', put: 'if (d) {', test: 'in the water or out of bounds costs a stroke' },
    { name: 'the ball goes back to the tee', find: 'ball: GS.strokes ? { x: GS.ball.x, z: GS.ball.z } : null', put: 'ball: null', test: 'a round goes on from the same shot' },
    { name: 'the points are not saved', find: 'CAR.earned += n; saveCareer();', put: 'CAR.earned += n;', test: 'the last hole ends the round, and its points are kept' },
    { name: 'the higher score wins the hole', find: 'const w = Math.sign(o.h - GS.strokes); r.mr.push(w);', put: 'const w = Math.sign(GS.strokes - o.h); r.mr.push(w);', test: 'match play is won hole by hole' },
    { name: 'the others never hear your score', find: "sc: r ? r.scores.join(',') : ''", put: "sc: ''", test: 'online' },
    { name: 'the pause does not stop the ball', find: "if (!GS.paused) {\n    if (m === 'fly')", put: "if (true) {\n    if (m === 'fly')" },
  ],
};
