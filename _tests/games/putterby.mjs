// Putt Putt: mini golf, nine or eighteen holes, a daily hole, pass and play and rooms
import { onlineTest } from '../lib/online.mjs';
// puts the ball on the floor at this spot, looking at (lx, lz)
const put = async (t, x, z, lx, lz) => { await t.eval(([x, z, lx, lz]) => { const g = __qg, b = g.ball; Object.assign(b, { x, z, y: 9, vx: 0, vy: 0, vz: 0, ground: true, mode: 'roll', rest: true, restT: 1 }); const f = g.floorAt(g.hole, b) || { top: g.surfAt(g.hole, x, z), p: g.hole.P.find(p => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) }; b.y = f.top + 0.1; b.piece = f.p; g.cam.yaw = g.cam.tyaw = g.cam.cy = Math.atan2(lx - x, lz - z); g.cam.userTurned = true; }, [x, z, lx, lz]); await t.run(900); };
// a real putt: press on the ball, drag back, let go. power: 0 to 1
const putt = async (t, power) => { const [x, y, m] = await t.eval(() => { const s = __qg.ballScreen(), r = document.querySelector('#view').getBoundingClientRect(); return [s.x, s.y, Math.min(r.width, r.height) * 0.38]; }); await t.drag(x, y, x, y + power * m, 150); };
const still = (t, ms = 12000) => t.needs(() => __qg.G.state !== 'roll', ms, 'the ball never came to rest');
const near = async t => { const [x, z, d] = await t.eval(() => { const c = __qg.hole.cup; return [c[0], c[1], __qg.G.from + __qg.G.holeIdx === 8 && __qg.G.mode !== 'daily' ? 'x' : 'z']; }); await (d === 'x' ? put(t, x - 0.7, z, x, z) : put(t, x, z - 0.7, x, z)); };
const sink = async t => { await near(t); await putt(t, 0.24); await t.needs(() => __qg.G.state === 'done' || __qg.G.state === 'over', 6000, 'a straight tap from 70 cm did not drop'); };
const lastHole = (t, card) => t.eval(card => { const g = __qg; g.G.card = card.concat(null); g.G.holeIdx = 8; g.loadHole(g.prepHole(g.COURSE[g.G.from + 8])); }, card);
const over = t => t.needs(() => !document.querySelector('#cardScreen').hidden, 7000, 'no card after the last hole');

const CARD = 'pass and play: the next player can putt after a look at the card', LEAVE = 'a full round is kept when you leave right after the last putt', ASK = 'on touch, Menu asks before it drops a round, but not once the last putt is in';
const LOOP = 'the loop needs a firm putt: a soft one rolls back out of it', FULL = 'all eighteen goes on after the ninth hole, and its best is kept apart', AIMS = 'the aim line says what the putt will do, and stays off once you turn it off', BACK = 'online, opening the page again in the middle of a hole brings back your card and your putts';
// pulls back from the ball and holds it there: what the words say after the power (or null), and where the mark for the hole is on the bar (0 to 1, or null). The caller lets go
const pull = async (t, power) => { const [x, y, m] = await t.eval(() => { const s = __qg.ballScreen(), r = document.querySelector('#view').getBoundingClientRect(); return [s.x, s.y, Math.min(r.width, r.height) * 0.38]; }); await t.page.mouse.move(x, y); await t.page.mouse.down(); await t.page.mouse.move(x, y + power * m, { steps: 5 }); await t.run(50); return t.eval(() => { const c = document.querySelector('#cupMark'); return [document.querySelector('#aimTxt').textContent.split(' · ')[2] || null, c.hidden ? null : parseFloat(c.style.left) / 100]; }); };
const hole = (t, i) => t.eval(i => { const g = __qg; g.G.holeIdx = i; g.loadHole(g.prepHole(g.COURSE[g.G.from + i])); }, i);
const ROOM = {
  join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 9000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => (__qg.Net.refs ? 1 + [...__qg.Net.others.keys()].filter(k => __qg.Net.live(k)).length : 0),
};

export default {
  ready: () => window.__qg && __qg.ready, start: t => t.press('#solo'),
  playing: () => __qg.G.mode === 'solo' && !document.querySelector('#hud').hidden && !__qg.G.cardOpen, now: () => [__qg.G.holeIdx, __qg.G.strokes, __qg.G.state, +__qg.ball.x.toFixed(2), +__qg.ball.z.toFixed(2)],
  play: async t => { await putt(t, 0.4); await still(t); await sink(t); await t.needs(() => __qg.G.holeIdx === 1 && __qg.G.state === 'aim', 6000, 'the next hole never came'); },
  pause: t => (t.touch ? t.press('#bCard') : t.key('Tab')), paused: () => __qg.G.cardOpen, resume: t => (t.touch ? t.press('#cardBtns button') : t.key('Tab')),
  more: async t => { await putt(t, 0.35); await still(t); if (!t.touch) { await t.page.keyboard.down('Space'); await t.run(500); await t.page.keyboard.up('Space'); await still(t); } },
  restart: async t => { await lastHole(t, [2, 3, 3, 3, 3, 3, 3, 3]); await sink(t); await over(t); await t.fits('results'); await t.press('#cardBtns button:nth-child(2)'); await t.run(400); },
  fresh: () => __qg.G.holeIdx === 0 && __qg.G.strokes === 0 && __qg.G.card.every(v => v === null),
  toSave: async t => { await t.press('#bMenu'); await t.page.fill('#name', 'Tester'); await t.press('#swatches button:nth-child(3)'); await t.press('#courseSeg [data-k="back"]'); },
  saves: ['putterby:best', 'putterby:holeBest', 'putterby:name', 'putterby:course'], saved: () => [document.querySelector('#name').value, document.querySelector('#courseSeg').innerText, document.querySelector('#swatches .on').dataset.c, document.querySelector('#solo').textContent],

  rules: {
    'every putt counts, and the hole goes on the card': async t => {
      await t.press('#solo'); await putt(t, 0.3); await still(t); await putt(t, 0.2); await still(t); t.same(await t.eval(() => [__qg.G.strokes, __qg.G.card[0]]), [2, null], 'putts so far, and the card'); await sink(t); t.same([await t.text('#bnBig'), await t.eval(() => __qg.G.card[0])], ['Bogey', 3], 'three putts on a par 2');
      await t.needs(() => __qg.G.holeIdx === 1 && __qg.G.state === 'aim', 6000, 'the next hole never came'); await sink(t); t.same([await t.text('#bnBig'), await t.eval(() => JSON.parse(localStorage['putterby:holeBest'] || '[]').slice(0, 3))], ['Hole in one!', [3, 1, 0]], 'one putt on the next, and the fewest putts kept for each hole');
      await t.needs(() => __qg.G.holeIdx === 2 && __qg.G.state === 'aim', 8000, 'the third hole never came'); await t.key('Tab'); t.same(await t.text('#cardNote'), 'After 2 holes: 4 (-1).', 'the card');
    },
    'water costs a stroke, and the sixth putt is the last': async t => {
      await t.press('#solo'); await t.eval(() => { const g = __qg; g.G.holeIdx = 3; g.loadHole(g.prepHole(g.COURSE[3])); }); await put(t, 0.6, 1.6, 0.6, 5); await putt(t, 0.35); await still(t);
      t.same([await t.text('#bnBig'), await t.eval(() => [__qg.G.strokes, __qg.G.state])], ['Splash!', [2, 'aim']], 'after a putt into the pond'); const z = await t.eval(() => __qg.ball.z); t.check(z > 2 && z < 3.1, 'the ball was not put back beside the pond, but at ' + z);
      await put(t, -0.8, -0.5, -0.8, 5); for (let i = 3; i <= 6; i++) { t.same(await t.eval(() => __qg.G.state), 'aim', `before putt ${i}`); await putt(t, 0.08); await still(t); } t.same([await t.text('#bnBig'), await t.text('#bnSmall'), await t.eval(() => __qg.G.card[3])], ['Picked up', 'Picked up after 6 shots: 7', 7], 'after six strokes');
    },
    'the lowest round stays the best': async t => {
      await t.press('#solo'); const round = async card => { await lastHole(t, card); await sink(t); await over(t); return [await t.text('#cardTitle'), await t.text('#cardNote')]; };
      t.same(await round([2, 3, 3, 3, 3, 3, 3, 3]), ['Round complete: 24 (3 under par)', 'Your first full card on the front nine. That’s the one to beat.'], 'the first round'); await t.press('#cardBtns button:nth-child(2)');
      t.same(await round([2, 3, 3, 3, 3, 3, 3, 6]), ['Round complete: 27 (even par)', 'Your best on the front nine: 24.'], 'a worse one'); await t.press('#cardBtns button:nth-child(2)'); t.same(await round([2, 2, 2, 3, 3, 3, 3, 3]), ['Round complete: 22 (5 under par)', 'Your best on the front nine yet: 2 better than before.'], 'a better one');
      await t.load(true); t.same(await t.text('#courseSeg .on'), 'Front ninePar 27 · best 22', 'the best after opening the game again');
    },
    'the daily hole counts once, with its streak': async t => {
      await t.eval(() => { localStorage['putterby:daily'] = '{"k":20261219,"first":3,"best":2,"n":4}'; }); await t.load(true); t.same(await t.text('#dailyLine'), 'A new daily hole is up. Keep your 4-day streak going.', 'the menu before'); await t.press('#dailyBtn'); await t.eval(() => { __qg.G.strokes = 2; });
      await sink(t); await over(t); const row = () => t.eval(() => [...document.querySelectorAll('#scTable tr:last-child td')].slice(2).map(d => d.textContent)); t.same(await row(), ['3', '3', '5 days'], 'today, best and streak after three putts'); await t.press('#cardBtns button'); await sink(t); await over(t); t.same(await row(), ['3', '1', '5 days'], 'the same after another try in one'); await t.load(true); t.same(await t.text('#dailyLine'), 'Today’s hole: 3 (best 1) · streak 5 days', 'the menu afterwards');
    },
    'pass and play: each finishes the hole, and the lowest total wins': async t => {
      await t.press('#localBtn'); await t.page.fill('#plRows input[data-i="0"]', 'Ann'); await t.page.fill('#plRows input[data-i="1"]', 'Ben'); await t.press('#localGo'); t.same(await t.text('#turnName'), 'Ann', 'who starts'); await t.press('#turnGo'); await putt(t, 0.1); await still(t); await sink(t);
      await t.needs(() => !document.querySelector('#turnScreen').hidden, 6000, 'it never handed over'); t.same(await t.text('#turnName'), 'Ben', 'who is next'); await t.eval(() => { const G = __qg.G; G.holeIdx = 8; for (const p of G.pl) p.card = [2, 3, 3, 3, 3, 3, 3, 3, null]; G.pl[0].card[8] = 2; }); await t.press('#turnGo'); await t.eval(() => { __qg.G.card = __qg.G.pl[1].card; }); await near(t); await putt(t, 0.24); await t.needs(() => !document.querySelector('#cardScreen').hidden, 9000, 'no card at the end');
      t.same([await t.text('#cardTitle'), await t.text('#cardNote')], ['Ben wins!', 'By 1 over Ann, with 24 (-3).'], 'the card at the end');
    },
    'the back nine keeps a best of its own': { spec: { flags: { 'putterby:best': '22' } }, test: async t => {
      await t.press('#solo'); await lastHole(t, [3, 3, 3, 3, 3, 3, 3, 3]); await sink(t); await over(t); await t.press('#cardBtns button:nth-child(1)'); t.same(await t.eval(() => [__qg.G.from, __qg.G.len, __qg.G.holeIdx, document.querySelector('#hInfo').textContent.slice(0, 7)]), [9, 9, 0, 'Hole 10'], 'where Play the back nine takes you');
      await lastHole(t, [3, 3, 4, 4, 3, 4, 3, 3]); await sink(t); await over(t); const [tot, par] = await t.eval(() => [__qg.G.card.reduce((a, b) => a + b, 0), __qg.COURSE.slice(9, 18).reduce((a, h) => a + h.par, 0)]); t.check((await t.text('#cardTitle')).startsWith(`Round complete: ${tot} (${tot - par} over par)`), 'the card after the back nine says: ' + await t.text('#cardTitle'));
      await t.load(true); const best = await t.eval(() => [...document.querySelectorAll('#courseSeg button')].map(b => +(/best (\d+)/.exec(b.textContent) || [])[1] || 0)); t.same(best, [22, tot, 0], 'the best on the front nine, the back nine and all eighteen, after opening the game again');
    } },
    'a putt that is too hard runs over the hole': async t => {
      await t.press('#solo'); await near(t); await putt(t, 0.36); await still(t); const [state, past, n] = await t.eval(() => [__qg.G.state, __qg.ball.z - __qg.hole.cup[1], __qg.G.strokes]); t.same([state, n], ['aim', 1], 'after a firm putt from 70 cm: your turn again, and putts'); t.check(past > 0.3, `the ball stopped ${past.toFixed(2)} m past the hole instead of well behind it`);
      const [x, z] = await t.eval(() => __qg.hole.cup); await put(t, x, z + 0.7, x, z); await putt(t, 0.24); await t.needs(() => __qg.G.state === 'done', 6000, 'the soft putt back did not drop'); t.same(await t.eval(() => __qg.G.card[0]), 2, 'the hole on the card');
    },
    'a daily hole finished after midnight counts for the day it began': { spec: { date: '2026-12-20T23:59:50-05:00', flags: { 'putterby:daily': '{"k":20261219,"first":3,"best":2,"n":4}' } }, test: async t => {
      await t.press('#dailyBtn'); await t.run(12000); t.same(await t.eval(() => new Date().getDate()), 21, 'the day it is by now'); await sink(t); await over(t); t.same(await t.eval(() => [...document.querySelectorAll('#scTable tr:last-child td')].slice(2).map(d => d.textContent)), ['1', '1', '5 days'], 'the score, the best and the streak'); await t.press('#cardBtns .cta'); t.same(await t.text('#dailyLine'), 'A new daily hole is up. Keep your 5-day streak going.', 'the menu, now that it is the next day');
    } },
    [CARD]: async t => {
      await t.press('#localBtn'); await t.press('#localGo'); await t.press('#turnGo'); await sink(t); await t.run(400); await t.key('Tab'); t.need(await t.seen('#cardScreen'), 'Tab did not open the card'); await t.needs(() => !document.querySelector('#turnScreen').hidden, 6000, 'it never handed over');
      await t.press('#turnGo'); await putt(t, 0.3); await t.run(300); t.same(await t.eval(() => __qg.G.strokes), 1, 'putts of the second player after putting once');
    },
    [ASK]: async t => {
      await t.press('#solo'); await t.eval(() => { document.body.classList.add('touch'); window.asked = []; window.confirm = q => { window.asked.push(q); return false; }; });
      const asked = () => t.eval(() => window.asked.splice(0).length), menu = () => t.eval(() => document.querySelector('#bMenu').click());
      await lastHole(t, [2, 3, 3, 3, 3, 3, 3, 3]); await menu(); t.same([await asked(), await t.eval(() => __qg.G.state)], [1, 'aim'], 'questions before the last putt, and where No leaves you');
      await sink(t); await menu(); t.same([await asked(), await t.eval(() => __qg.G.mode)], [0, 'menu'], 'questions after the last putt, and where Menu goes');
    },
    [LEAVE]: async t => { await t.press('#solo'); await lastHole(t, [2, 3, 3, 3, 3, 3, 3, 3]); await sink(t); await t.run(1000); t.same(await t.eval(() => __qg.G.card), [2, 3, 3, 3, 3, 3, 3, 3, 1], 'the card with all nine holes on it'); await t.press('#bMenu'); await t.load(true); t.same(await t.text('#courseSeg .on'), 'Front ninePar 27 · best 24', 'the best on the menu after'); },
    [LOOP]: async t => {
      // two metres in front of the first loop of the course: where a putt ends up, seen from the loop (below 0 is this side), and how high it went
      await t.press('#solo'); await hole(t, await t.eval(() => __qg.COURSE.findIndex(h => h.L))); const [x, z] = await t.eval(() => { const L = __qg.COURSE.find(h => h.L).L[0]; return [L.x, L.z]; });
      const go = async p => { await put(t, x, z - 2, x, z); await putt(t, p); let high = 0, in_ = false; for (let i = 0; i < 240; i++) { const [y, m, s] = await t.eval(() => [__qg.ball.y, __qg.ball.mode, __qg.G.state]); high = Math.max(high, y); in_ ||= m === 'loop'; if (s !== 'roll') break; await t.run(50); } return [await t.eval(z => __qg.ball.z - z, z), high, in_]; };
      const soft = await go(0.42), firm = await go(0.8); t.same([soft[2], firm[2]], [true, true], 'did the soft and the firm putt go into the loop'); t.check(soft[0] < 0 && soft[1] < 1, `the soft putt went ${soft[1].toFixed(1)} m up and came to rest ${soft[0].toFixed(1)} m past the loop, not back on this side`); t.check(firm[1] > 1.2 && firm[0] > 0.5, `the firm putt went ${firm[1].toFixed(1)} m up and came to rest ${firm[0].toFixed(1)} m past the loop`);
    },
    [FULL]: { spec: { flags: { 'putterby:best': '22', 'putterby:bestBack': '30' } }, test: async t => {
      await t.press('#courseSeg [data-k="full"]'); t.check(/18/.test(await t.text('#solo')), 'the button does not say eighteen holes: ' + await t.text('#solo')); await t.press('#solo'); await lastHole(t, [2, 3, 3, 3, 3, 3, 3, 3]); await sink(t); await t.needs(() => __qg.G.holeIdx === 9 && __qg.G.state === 'aim', 7000, 'the tenth hole never came after the ninth'); t.same([(await t.text('#hInfo')).slice(0, 7), await t.seen('#cardScreen')], ['Hole 10', false], 'the hole after the ninth, and the card');
      await t.eval(() => { __qg.G.card = Array(17).fill(3).concat(null); }); await hole(t, 17); await sink(t); await over(t); t.check((await t.text('#cardTitle')).startsWith('Round complete: 52 ('), 'the card after 51 and a hole in one says: ' + await t.text('#cardTitle'));
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#courseSeg button')].map(b => +(/best (\d+)/.exec(b.textContent) || [])[1] || 0)), [22, 30, 52], 'the best on the front nine, the back nine and all eighteen, after opening the game again'); t.same(await t.eval(() => document.querySelector('#courseSeg .on').dataset.k), 'full', 'the course picked');
    } },
    [AIMS]: async t => {
      // how far it says a tap will roll, and how far it rolls
      await t.press('#solo'); await put(t, 0, 0, 0, 5); const [says] = await pull(t, 0.2); await t.page.mouse.up(); await t.run(50); await still(t); const far = await t.eval(() => __qg.ball.z); t.check(/^rolls \d\.\d m$/.test(says) && Math.abs(parseFloat(says.slice(6)) - far) < 0.25, `the aim line said “${says}” and the ball rolled ${far.toFixed(1)} m`);
      // two and a half metres from the hole: a putt just past the mark on the bar drops
      const [x, z] = await t.eval(() => __qg.hole.cup), here = () => put(t, x, z - 2.5, x, z); await here(); const [, mark] = await pull(t, 0.1); await t.page.mouse.up(); await still(t); t.need(mark > 0.1 && mark < 0.6, 'the mark for the hole is at ' + mark); await here(); t.same((await pull(t, mark + 0.02))[0], 'cup pace', 'the words just past the mark'); await t.page.mouse.up(); await t.run(50); await t.needs(() => __qg.G.state === 'done', 7000, 'a putt just past the mark did not drop');
      await t.needs(() => __qg.G.holeIdx === 1 && __qg.G.state === 'aim', 7000, 'the next hole never came'); await t.key('l'); t.same(await pull(t, 0.2), [null, null], 'the words after the power and the mark, with the aim line off'); await t.page.mouse.up(); await t.load(true); const box = () => t.eval(() => document.querySelector('#menu [data-aim]').checked); t.same(await box(), false, 'the box for it on the menu, after opening the game again'); await t.press('#solo'); await t.run(300); t.same(await pull(t, 0.2), [null, null], 'the words and the mark then'); await t.page.mouse.up();
      await t.press('#bMenu'); await t.press('#menu [data-aim]'); await t.load(true); t.same(await box(), true, 'the box switched on again, after opening the game again');
    },
    [BACK]: { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const hole2 = () => __qg.G.holeIdx === 1 && __qg.G.state === 'aim'; await a.press('#startRound'); a.need(await both(4000, async () => await a.eval(() => __qg.G.state === 'aim') && await b.eval(() => __qg.G.state === 'aim')), 'the round did not start in both windows'); await putt(b, 0.1); await both(1500); await sink(b); await sink(a); a.need(await both(15000, async () => await a.eval(hole2) && await b.eval(hole2)), 'the second hole did not start in both windows');
      for (let i = 0; i < 2; i++) { await putt(b, 0.1); await both(2500); } const mine = () => b.eval(() => [__qg.G.holeIdx, __qg.G.strokes, __qg.G.card.slice(0, 2)]), was = await mine(); a.same(was, [1, 2, [2, null]], 'the hole, the putts on it and the card before');
      await b.load(true); await b.run(await a.eval(() => __clk.now) - await b.eval(() => __clk.now)); await b.page.fill('#room', 'testroom'); await b.press('#joinRoom'); a.need(await both(12000, () => b.eval(() => __qg.G.mode === 'online' && __qg.G.state === 'aim')), 'the player who opened the page again is not back on the hole: ' + await b.text('#netMsg')); a.same(await mine(), was, 'the same after opening the page again');
      await sink(b); await both(600); a.check(/^tester02✓ 3$/.test(await a.text('#players')), 'the other window does not show that the hole took three: ' + await a.text('#players')); a.same(await b.eval(() => __qg.G.card.slice(0, 2)), [2, 3], 'the card after it');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
    // both play the first hole, see each other's ball and score, and go on to the second together
    then: async (a, b, both) => {
      await a.press('#startRound'); a.need(await both(4000, async () => await a.eval(() => __qg.G.state === 'aim') && await b.eval(() => __qg.G.state === 'aim')), 'the round did not start in both windows');
      await putt(a, 0.3); await both(3500); const at = await a.eval(() => [__qg.ball.x, __qg.ball.z]), seen = await b.eval(u => { const m = __qg.ents.get(u).mesh; return m.visible ? [m.position.x, m.position.z] : null; }, a.uid); a.check(at[1] > 1 && seen && Math.hypot(seen[0] - at[0], seen[1] - at[1]) < 0.1, `the first player's ball is at ${at}, the other window shows it at ${seen}`);
      await sink(a); await both(600); a.check(/^tester01✓ 2$/.test(await b.text('#players')), 'the other window does not show that the hole took two: ' + await b.text('#players')); await sink(b); a.need(await both(6000, async () => !!await b.eval(() => __qg.G.cardOpen) && !!await a.eval(() => __qg.G.cardOpen)), 'no card after both finished the hole');
      const rows = t => t.eval(() => [...document.querySelectorAll('#scTable tr')].slice(2).map(r => r.cells[0].textContent.replace(/^● /, '').replace(' (you)', '') + ' ' + r.cells[1].textContent)); a.same([await rows(a), await rows(b)], [['tester02 1', 'tester01 2'], ['tester02 1', 'tester01 2']], 'the card in the two windows');
      a.need(await both(9000, async () => await a.eval(() => __qg.G.holeIdx === 1 && __qg.G.state === 'aim') && await b.eval(() => __qg.G.holeIdx === 1 && __qg.G.state === 'aim')), 'the second hole did not start in both windows');
    },
  },
  breaks: [
    { name: 'the ball rolls through the loop', find: 'Math.abs(lat)<=L.win&&va>0.3){', put: 'false){', test: LOOP },
    { name: 'any putt gets round the loop', find: 'b.lv+=(-GRAV*Math.sin(th)-Math.sign(b.lv)*0.05*GRAV)*dt;', put: '', test: LOOP },
    { name: 'all eighteen stops after nine', find: 'if(G.holeIdx<G.len-1){G.holeIdx++;', put: 'if(G.holeIdx<HOLES-1){G.holeIdx++;', test: FULL },
    { name: 'all eighteen writes over the front nine', find: "from:0,len:18,best:'best18'", put: "from:0,len:18,best:'best'", test: FULL },
    { name: 'the aim line is wrong about the distance', find: 'v=VMAX*p,H=aimHole', put: 'v=VMAX*p*0.8,H=aimHole', test: AIMS },
    { name: 'the aim line comes back', find: "store.set('aim',aimLine);", put: '', test: AIMS },
    { name: 'the aim line can’t be turned off', find: 'if(aimLine&&p>=0.04){', put: 'if(p>=0.04){', test: AIMS },
    { name: 'the card is gone after opening the page again', find: "sessionStorage.setItem('putterby:round',keptRound=s)", put: 'keptRound=s', test: BACK },
    { name: 'the hole starts again after opening the page again', find: 'else if(k&&k.ho===rs.ho&&k.s>0){', put: 'else if(false){', test: BACK },
    { name: 'putts are not counted', find: 'ball.lip=false;G.strokes++;', put: 'ball.lip=false;', test: 'every putt counts, and the hole goes on the card' },
    { name: 'the fewest putts are not kept', find: "store.set('holeBest',a);", put: '', test: 'every putt counts, and the hole goes on the card' },
    { name: 'water is free', find: 'function penalty(kind){\n  G.strokes++;', put: 'function penalty(kind){\n  ', test: 'water costs a stroke, and the sixth putt is the last' },
    { name: 'Menu still warns after the last putt', find: "&&!(G.state==='done'&&G.holeIdx>=G.len-1)", put: '', test: ASK },
    { name: 'Menu never warns', find: "!(G.state==='done'&&G.holeIdx>=G.len-1)", put: 'false', test: ASK },
    { name: 'the round is kept only when the card comes up', find: "if(G.mode==='solo'&&G.holeIdx>=G.len-1)keepSolo();", put: '', test: LEAVE },
    { name: 'any round is the best', find: 'G.newBest=!best||tot<best;', put: 'G.newBest=true;', test: 'the lowest round stays the best' },
    { name: 'a second try changes the day’s score', find: 'if(d.k!==k){first=true;', put: 'if(true){first=true;', test: 'the daily hole counts once, with its streak' },
    { name: 'the highest total wins', find: 'const low=Math.min(...rows.map(r=>r.s))', put: 'const low=Math.max(...rows.map(r=>r.s))', test: 'pass and play: each finishes the hole, and the lowest total wins' },
    { name: 'the back nine writes over the front nine', find: "from:9,len:9,best:'bestBack'", put: "from:9,len:9,best:'best'", test: 'the back nine keeps a best of its own' },
    { name: 'the back nine starts at the first hole', find: "back:{n:'Back nine',from:9,", put: "back:{n:'Back nine',from:0,", test: 'the back nine keeps a best of its own' },
    { name: 'the hole takes every ball', find: 'if(sp<1.9){', put: 'if(sp<19){', test: 'a putt that is too hard runs over the hole' },
    { name: 'midnight gives the score to the next day', find: 'const d=dailyState(),k=G.dkey;', put: 'const d=dailyState(),k=dayKey();', test: 'a daily hole finished after midnight counts for the day it began' },
    { name: 'the score is not sent', find: 'Net.upd({sc:cardStr(),hd:G.hd,s:st})', put: '', test: 'online' },
    { name: 'the ball can’t be putted', find: 'if(d.p>=0.04&&canAim())shoot(d.dx,d.dz,d.p)}\n  else', put: '}\n  else', size: 'phone' },
    { name: 'the course is not remembered', find: "store.set('course',b.getAttribute('data-k'));", put: '' },
  ],
};
