// Golf Tour (fairwild)
import { OWNERS } from '../../functions/_captains.js';
const choose = async (t, seg, label) => t.press(`${seg} button:nth-child(${1 + await t.eval(([s, l]) => [...document.querySelector(s).children].findIndex(b => b.textContent.includes(l)), [seg, label])})`);
const aim = t => t.needs(() => __fw.GS.mode === 'aim', 15000, 'it is not our shot');
// past the look round the hole, to the first shot
const tee = async t => { await t.needs(() => /fly|aim/.test(__fw.GS.mode), 15000, 'no hole'); if (await t.eval(() => __fw.GS.mode === 'fly')) { if (t.touch) { const [x, y] = await t.mid('#view'); await t.tapAt(x, y); } else await t.key(' '); } await aim(t); };
const start = async (t, holes, { fmt, course, players, rounds } = {}) => { await t.press(rounds ? '#tTour' : '#tNew'); if (course) await choose(t, '#courseList', course); await choose(t, '#segHoles', holes); if (players) await choose(t, '#segPlayers', players); if (fmt) await choose(t, '#segFmt', fmt); if (rounds) await choose(t, '#segRounds', rounds); await t.press('#sGo'); await tee(t); };
// three holes (the first a par 3), on low graphics (a hole is built faster); or nine, and the first has a fairway
const quick = async (t, o) => { await t.eval(() => { __fw.SET.gfx = 'low'; }); await start(t, 'Quick 3', o); };
const nine = async t => { await t.eval(() => { __fw.SET.gfx = 'low'; }); await start(t, 'Front 9'); };
const press = t => t.touch ? t.press('#swingBtn') : t.key(' ');
// three presses, like a player: start, how hard, and as the mark comes back to the line
const swing = async (t, power) => { await press(t); await t.needs(p => __fw.GS.p >= p - 0.02, 5000, 'the swing does not go back', power); await press(t); await t.needs(() => __fw.GS.mode !== 'swing' || __fw.GS.m < 0.05, 5000, 'the swing does not come down'); await press(t); t.need(await t.until(() => __fw.GS.mode === 'flight', 500), 'the ball was not hit'); };
// it lies still, or the game asks where to drop
const rest = t => t.needs(() => __fw.GS.mode !== 'flight' || __fw.GS.paused, 40000, 'the ball never stops');
// so many strokes played, and the ball this near the hole (or anywhere)
const lie = (t, strokes, at) => t.eval(([n, at]) => { const { GS } = __fw; GS.strokes = n; GS.ball.x = at.x != null ? at.x : GS.pin.x - at.d * __fw.H.app.x; GS.ball.z = at.z != null ? at.z : GS.pin.z - at.d * __fw.H.app.z; __fw.prepareShot(); }, [strokes, at]);
const tap = async (t, strokes) => { await lie(t, strokes - 1, { d: 0.5 }); await swing(t, 0.2); await rest(t); };
// a spot on the fairway, so many metres from the hole or a little less
const fairway = async (t, d) => { const p = await t.eval(d => { const { H, GS } = __fw; for (let s = 40; s < H.len; s += 2) { const p = H.pointAt(s), left = Math.hypot(GS.pin.x - p.x, GS.pin.z - p.z); if (left < d && left > d - 50 && H.surf(p.x, p.z) === 2) return { x: p.x, z: p.z }; } return null; }, d); t.need(p, `no fairway ${d} m from the hole`); return p; };
// from the menu to the practice ground
const practice = async (t, what, level, wind) => { await choose(t, '#segPrac', what); await choose(t, '#segPracD', level); await choose(t, '#segPracW', wind); await t.press('#prGo'); await aim(t); };
const where = t => t.eval(() => { const { GS } = __fw; return { x: GS.ball.x, z: GS.ball.z, n: GS.strokes, left: Math.hypot(GS.pin.x - GS.ball.x, GS.pin.z - GS.ball.z) }; });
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
    'in Stableford a birdie is three points, and a double bogey ends the hole for none': async t => {
      const points = async () => (await t.text('#bnS')).match(/\d+/g).slice(0, 2).map(Number); await quick(t, { fmt: 'Stableford' }); await t.eval(() => { __fw.GS.round.holes.length = 2; }); const a = await G(t); await tap(t, a.par - 1); t.same(await points(), [3, 3], 'points for the hole and the round after a birdie'); await tee(t);
      const b = await G(t); await lie(t, b.par + 1, { d: 5 }); await swing(t, 0.2); await rest(t); const g = await G(t); t.same([g.mode, g.scores], ['done', [a.par - 1, b.par + 2]], 'the hole and the card after a putt for bogey that stops short'); t.same(await points(), [0, 3], 'points for the hole and the round'); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'no results after the last hole'); t.check(/^3 /.test(await t.text('#endT')), 'three points, and it says “' + await t.text('#endT') + '”');
    },
    'two on one computer: whoever is farther away plays, each on their own card, and the better one has the next tee': async t => {
      const L = () => t.eval(() => { const { GS } = __fw, l = GS.round.local; return { who: l.cur, n: GS.strokes, tee: GS.ball.x === 0 && GS.ball.z === 0, cards: l.ps.map(p => p.sc) }; }), turn = async (who, words) => { await t.needs(w => __fw.GS.mode === 'aim' && __fw.GS.round.local.cur === w, 8000, words, who); return L(); };
      await quick(t, { players: '2' }); t.same(await L(), { who: 0, n: 0, tee: true, cards: [[], []] }, 'the start'); await lie(t, 1, { d: 5 }); await swing(t, 0.2); await rest(t); t.same(await turn(1, 'the second player never got to tee off'), { who: 1, n: 0, tee: true, cards: [[], []] }, 'the turn of the second player');
      await lie(t, 1, { d: 9 }); await swing(t, 0.1); await rest(t); t.same((await turn(1, 'the second player is farther away, and it is not their shot')).n, 2, 'their strokes'); await tap(t, 3); const back = await turn(0, 'the second player is in, and the first never gets to finish'); t.same([back.n, back.tee, back.cards], [2, false, [[], [3]]], 'the strokes and the ball of the first player, and the cards');
      await tap(t, 4); const end = await L(); t.same([end.cards, end.who], [[[4], [3]], 1], 'the cards, and who tees off first on the next hole');
    },
    'an upgrade costs its price, makes the ball go farther, and is still there next time': { spec: { flags: { 'fairwild:career': JSON.stringify({ v: 1, xp: 60, earned: 60, lv: {} }) } }, test: async t => {
      const at = () => t.eval(() => ({ xp: __fw.CAR.xp, pow: __fw.CAR.lv.pow, far: __fw.effCarry(__fw.CLUBS[0], 1) })), b = '[data-up="pow"]'; await t.press('#tShop'); const was = await at(), price = +(await t.text(b)).match(/\d+/)[0]; await t.press(b); const now = await at(); t.same([now.xp, now.pow], [was.xp - price, was.pow + 1], `XP and level after buying Power for ${price}`); t.check(now.far > was.far * 1.005, `the driver carries ${now.far.toFixed(1)}, before it ${was.far.toFixed(1)}`);
      t.check(+(await t.text(b)).match(/\d+/)[0] > now.xp && await t.eval(b => document.querySelector(b).disabled, b), `with ${now.xp} XP left the next one can be bought: ${await t.text(b)}`); await t.load(true); t.same(await at(), now, 'XP, level and carry once the game is opened again');
    } },
    'until buying XP is switched on, only an owner sees the packs': async t => {
      const as = id => t.eval(id => __captains.as(id), id), packs = () => t.eval(() => document.querySelectorAll('#upPacks [data-pack]').length), shows = async (yes, who) => { t.same([await t.seen('#packBox'), await packs()], [yes, yes ? 3 : 0], `the XP packs, and how many, ${who}`); };
      await as(null); await t.press('#tShop'); await shows(false, 'signed out'); t.check(await t.seen('#upStats [data-up]'), 'the upgrades paid with earned XP are gone too');
      await as('somebody'); await shows(false, 'to a signed-in player'); t.need(await as(OWNERS[0]), 'the owner is not taken for one'); await shows(true, 'to an owner'); await as(null); await shows(false, 'after the owner signs out');
    },
    'a tournament goes on with its second round, and the lowest total wins it': async t => {
      // (two holes in one behind us, and the hole we stand on is the last one)
      const done = async () => { const { par } = await G(t); await tap(t, par); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'no results after the last hole'); return par; }, saved = k => t.eval(k => JSON.parse(localStorage['fairwild:' + k] || 'null'), k);
      await quick(t, { rounds: '2 rounds' }); await t.eval(() => { const r = __fw.GS.round; r.holes.reverse(); r.i = 2; r.scores = [1, 1]; }); const par = await done(), next = await saved('round'); t.need(next && next.tour, 'no second round to go on with'); t.same([next.i, next.scores, next.tour.rd, next.tour.me], [0, [], 1, [[1, 1, par]]], 'the round that is saved: hole, card, rounds played and their cards');
      await t.eval(n => { localStorage['fairwild:round'] = JSON.stringify({ ...n, i: 2, scores: [1, 1] }); }, next); await t.load(true); await t.press('#tResume'); await tee(t); await done(); const T = await t.eval(() => ({ win: __fw.GS.round.tour.win, prize: __fw.GS.endInfo.prize })); t.check(T.win === -1 && T.prize > 0, `we are far ahead of everyone, and the winner is number ${T.win}, the prize ${T.prize} XP`);
      const { played, wins, best } = await saved('tours'); t.same([played, wins, best], [1, 1, 1], 'tournaments played, won, and the best place'); t.same(await saved('round'), null, 'the round to go on with after the last one');
    },
    'a ball you cannot play is dropped for one stroke and never nearer the hole; playing it as it lies is free': async t => {
      const ask = async () => { await t.key('u'); return t.seen('#relief'); }, pick = async nth => { t.need(await ask(), 'nobody asks where to drop'); await t.press(`#rlList button:${nth}`); await aim(t); return where(t); }, off = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      await nine(t); t.check(!await ask(), 'a drop is offered before the first shot'); await lie(t, 1, await fairway(t, 260)); const from = await where(t); await swing(t, 0.4); await rest(t); await aim(t); t.check(!await t.seen('#relief'), 'a drop is offered for a ball on dry land'); const was = await where(t); t.check(was.n === 2 && off(was, from) > 20, `strokes ${was.n}, and the ball went ${off(was, from).toFixed(0)} m`);
      t.same(await pick('last-child'), was, 'the ball and the strokes after playing it as it lies');
      // (the hole is moved to the side where the first place the game looks at is nearer to it)
      const pin = await t.eval(() => { const { GS } = __fw, p = { ...GS.pin }; GS.pin.x = GS.ball.x + 60; GS.pin.z = GS.ball.z; return p; }), a = await where(t), b = await pick('first-child'); t.same(b.n, 3, 'strokes after a drop'); t.check(off(a, b) > 0.3 && off(a, b) < 3, `the ball was dropped ${off(a, b).toFixed(1)} m away`); t.check(b.left >= a.left - 0.01, `the ball was ${a.left.toFixed(2)} m from the hole, and was dropped ${b.left.toFixed(2)} m from it`);
      const c = await pick('nth-last-child(2)'); t.same([c.n, off(c, from) < 0.01], [4, true], 'strokes, and whether the ball is back where the last shot was played from'); await t.eval(p => { Object.assign(__fw.GS.pin, p); }, pin); await lie(t, 4, { d: 4 }); t.check(!await ask(), 'a drop is offered on the green');
    },
    'let the club go on the line and it flies straight; early and late go to either side, and a harder level forgives less': async t => {
      // three presses, the last one this many thousandths of a second after the line (or, below 0, before it), and how far right of the aim it ends
      const hit = async ms => { const n = await t.eval(() => __fw.GS.pr.n); await press(t); await t.needs(() => __fw.GS.p >= 0.95, 5000, 'the swing does not go back'); await press(t); await t.needs(ms => __fw.GS.ph === 'down' && -__fw.GS.m / __fw.downSpeed() * 1000 >= ms, 5000, 'the swing does not come down', ms); await press(t); await rest(t); await aim(t); return t.eval(n => { const l = __fw.GS.pr.list; return l.length === n + 1 ? Math.round(l[n].side * 10) / 10 : null; }, n); };
      await t.press('#tPrac'); await practice(t, 'range', 'Pro', 'None'); const on = await hit(0), early = await hit(-80), late = await hit(80); t.check(Math.abs(on) < 12, `on the line, and it ends ${on} m to the side`); t.check(early < -15 && late > 15, `early it ends ${early} m to the right, late ${late}`);
      const other = async level => { await t.press('#bMenu'); await t.press('#pAbandon'); await practice(t, 'range', level, 'None'); return Math.abs(await hit(-44)); }, easy = await other('Amateur'), hard = await other('Tour'); t.check(hard > easy * 1.2, `the same small mistake ends ${easy} m to the side on Amateur, ${hard} on Tour`);
    },
    'practice gives ball after ball from one place, N finds another, and none of it counts': async t => {
      const kept = () => t.eval(() => ['round', 'career'].map(k => localStorage['fairwild:' + k] || null)), ball = async () => { const { x, z } = await where(t); return [x, z, await t.eval(() => __fw.GS.pr.n)]; }, leave = async () => { await t.press('#bMenu'); await t.press('#pQuit'); await t.needs(() => !document.querySelector('#title').hidden, 2000, 'no menu after leaving'); };
      await quick(t); await tap(t, 3); await tee(t); await lie(t, 2, await fairway(t, 150)); const at = await G(t); await leave(); const had = await kept(); t.need(had[0] && had[1], 'the round and the points were not saved'); await t.press('#tPrac'); await practice(t, 'Approach', 'Pro', 'Light'); const [x, z, n] = await ball(); t.same(n, 0, 'balls hit at first');
      for (let i = 1; i < 3; i++) { await swing(t, 0.8); await rest(t); await aim(t); t.same(await ball(), [x, z, i], `the place, and the balls hit, after ball ${i}`); } await t.key('n'); const [x2, z2] = await ball(); t.check(Math.hypot(x2 - x, z2 - z) > 1, 'N, and the ball is where it was'); await swing(t, 0.8); await rest(t); await aim(t); t.same(await ball(), [x2, z2, 3], 'the place, and the balls hit, after one from the new place');
      await leave(); t.same(await kept(), had, 'the round and the points that are saved'); await t.load(true); await t.press('#tResume'); await tee(t); t.same(await G(t), at, 'the shot of the round that was left for it');
    },
    'the caddie lines up a shot and a putt, and doing as he says leaves the ball by the hole': async t => {
      const tip = () => t.needs(() => __fw.CAD.tip && !__fw.CAD.on, 8000, 'the caddie says nothing'), play = async () => { await tip(); t.check(await t.seen('#caddie'), 'what the caddie says is nowhere to be read'); const yaw = await t.eval(() => __fw.GS.yaw); await t.key('a', 700); const turned = await t.eval(y => Math.abs(__fw.GS.yaw - y), yaw); t.check(turned > 0.05, 'A does not turn us'); await t.key('v'); await swing(t, await t.eval(() => __fw.tipPower())); await rest(t); return t.eval(() => { const { GS } = __fw; return GS.mode === 'done' ? 0 : Math.hypot(GS.pin.x - GS.ball.x, GS.pin.z - GS.ball.z); }); };
      await nine(t); await lie(t, 1, await fairway(t, 150)); const far = (await where(t)).left, left = await play(); t.check(left < 10, `from ${far.toFixed(0)} m, as the caddie says, and it ends ${left.toFixed(1)} m from the hole`); await lie(t, 2, { d: 4 }); const putt = await play(); t.check(putt < 1, `a putt from 4 m, as the caddie says, and it ends ${putt.toFixed(1)} m from the hole`);
    },
    'an invite link shows the Join screen, and it stays when the first hole is ready': async t => {
      await t.eval(() => { location.hash = 'gt-4321'; }); await t.page.reload({ waitUntil: 'load' }); await t.needs(() => window.__fw && __fw.H, 30000, 'no hole behind the menu'); await t.run(300);
      t.same(await t.eval(() => [['title', 'online'].filter(id => !document.getElementById(id).hidden), document.querySelector('#room').value]), [['online'], '4321'], 'the screen, and the room filled in');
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
    { name: 'every hole gives a point too many', find: 'Math.max(0, 2 - (s - par))', put: 'Math.max(0, 3 - (s - par))', test: 'in Stableford a birdie is three points, and a double bogey ends the hole for none' },
    { name: 'nobody picks up in Stableford', find: "(GS.round.fmt === 'sf' ? 2 : 5)", put: '5', test: 'in Stableford a birdie is three points, and a double bogey ends the hole for none' },
    { name: 'the nearer one plays', find: 'if (d > bd + 0.01) { bd = d; best = i; }', put: 'if (d < bd || bd < 0) { bd = d; best = i; }', test: 'two on one computer: whoever is farther away plays, each on their own card, and the better one has the next tee' },
    { name: 'both write on one card', find: 'r.prev = p.prev || null; r.scores = p.sc;', put: 'r.prev = p.prev || null; L.ps[i].sc = r.scores;', test: 'two on one computer: whoever is farther away plays, each on their own card, and the better one has the next tee' },
    { name: 'the first player always tees off first', find: 'L.order = prevOrder.slice().sort(', put: 'prevOrder.slice().sort(', test: 'two on one computer: whoever is farther away plays, each on their own card, and the better one has the next tee' },
    { name: 'upgrades are free', find: 'if (!isCaptain()) CAR.xp -= cost;', put: '', test: 'an upgrade costs its price, makes the ball go farther, and is still there next time' },
    { name: 'upgrades are not saved', find: 'CAR.lv[id]++; saveCareer();', put: 'CAR.lv[id]++;', test: 'an upgrade costs its price, makes the ball go farther, and is still there next time' },
    { name: 'Power does nothing', find: "(1 + 0.015 * LV('pow')) * ", put: '', test: 'an upgrade costs its price, makes the ball go farther, and is still there next time' },
    { name: 'the next round is not saved', find: "if (!TEST || QS.get('save')) store.set('round', e.next); return; }", put: 'return; }', test: 'a tournament goes on with its second round, and the lowest total wins it' },
    { name: 'tournaments are not counted', find: "t.played++; if (me.p === 1) t.wins++;", put: '', test: 'a tournament goes on with its second round, and the lowest total wins it' },
    { name: 'a drop is free', find: 'GS.strokes += pen; GS.plugLie = false;', put: 'GS.plugLie = false;', test: 'a ball you cannot play is dropped for one stroke and never nearer the hole; playing it as it lies is free' },
    { name: 'you can drop nearer the hole', find: ' || Math.hypot(GS.pin.x - x, GS.pin.z - z) < dp ||', put: ' ||', test: 'a ball you cannot play is dropped for one stroke and never nearer the hole; playing it as it lies is free' },
    { name: 'playing it as it lies costs a stroke', find: "'No penalty', () => {}, true);", put: "'No penalty', () => { GS.strokes++; }, true);", test: 'a ball you cannot play is dropped for one stroke and never nearer the hole; playing it as it lies is free' },
    { name: 'when you hit the line does not matter', find: 'doStrike(-GS.m / downSpeed() * 1000);', put: 'doStrike(0);', test: 'let the club go on the line and it flies straight; early and late go to either side, and a harder level forgives less' },
    { name: 'early and late go the same way', find: 'doStrike(-GS.m / downSpeed() * 1000);', put: 'doStrike(Math.abs(GS.m) / downSpeed() * 1000);', test: 'let the club go on the line and it flies straight; early and late go to either side, and a harder level forgives less' },
    { name: 'every level forgives the same', find: 'let win = D.win * acc *', put: 'let win = 27 * acc *', test: 'let the club go on the line and it flies straight; early and late go to either side, and a harder level forgives less' },
    { name: 'practice takes the place of your round', find: 'if (GS.round && (GS.round.match || GS.round.prac)) return;', put: 'if (GS.round && GS.round.match) return;', test: 'practice gives ball after ball from one place, N finds another, and none of it counts' },
    { name: 'every practice ball is somewhere else', find: "function pracNext() { pracSpot(GS.round.prac === 'putt'); }", put: 'function pracNext() { pracSpot(true); }', test: 'practice gives ball after ball from one place, N finds another, and none of it counts' },
    { name: 'N does nothing', find: "else if (code === 'KeyN' && GS.round.prac) pracSpot(true);", put: '', test: 'practice gives ball after ball from one place, N finds another, and none of it counts' },
    { name: 'V does nothing', find: "else if (code === 'KeyV') caddieTake();", put: '', test: 'the caddie lines up a shot and a putt, and doing as he says leaves the ball by the hole' },
    { name: 'the caddie says too little', find: 'p: CAD.p, yaw: CAD.yaw, plays:', put: 'p: CAD.p * 0.7, yaw: CAD.yaw, plays:', test: 'the caddie lines up a shot and a putt, and doing as he says leaves the ball by the hole' },
    { name: 'the others never hear your score', find: "sc: r ? r.scores.join(',') : ''", put: "sc: ''", test: 'online' },
    { name: 'the pause does not stop the ball', find: "if (!GS.paused) {\n    if (m === 'fly')", put: "if (true) {\n    if (m === 'fly')" },
  ],
};
