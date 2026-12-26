// Patch Attack (a preview, open on this machine)
const D = { right: ['ArrowRight', 60, 0], down: ['ArrowDown', 0, 60], left: ['ArrowLeft', -60, 0], up: ['ArrowUp', 0, -60] };
const go = async (t, d, ms) => { if (!t.touch) return t.key(D[d][0], ms); await t.finger('touchStart', [[195, 420]]); await t.finger('touchMove', [[195 + D[d][1], 420 + D[d][2]]]); await t.run(ms); await t.finger('touchEnd'); }, path = async (t, ...a) => { for (const [d, ms] of a) await go(t, d, ms); };
// an arena with nobody in the way: you start in the middle, everyone else stands still at the edge (at: where the first one stands)
const alone = async (t, o = {}) => { await t.eval(o => {
  const { P, S } = __pa, me = P.bodyOf(S, 'me'); for (let k = 0; k < S.grid.length; k++) if (S.grid[k] !== 255) S.grid[k] = 0; P.recount(S); S.calm = 0;
  S.bodies.filter(b => b !== me).forEach((b, i) => { b.bot = b.auto = false; b.driven = true; P.spawn(S, b, !i && o.at ? { x: o.at[0], y: o.at[1] } : { x: Math.cos(i * 0.55) * 820, y: Math.sin(i * 0.55) * 820 }); });
  P.spawn(S, me, { x: 0, y: 0 }); if (o.big) P.disc(S, 0, 0, o.big, k => P.give(S, k, me.land)); if (o.rival) P.disc(S, 700, 0, o.rival, k => P.give(S, k, S.bodies.find(b => b !== me).land));
}, o); await t.run(34); await t.eval(() => { const { P, S } = __pa, me = P.bodyOf(S, 'me'); Object.assign(me, { x: 0, y: 0, h: 0, want: 0 }); __pa.aim.a = 0; }); };
const land = t => t.eval(() => { const { P, S } = __pa; return S.count[P.bodyOf(S, 'me').land] / S.total * 100; }), stats = t => t.eval(() => JSON.parse(localStorage['turf:stats']));
// out of your land and across your own ribbon
const SNIP = [['up', 500], ['right', 800], ['up', 330], ['left', 330], ['down', 600]];
const LOOP = [['right', 1200], ['down', 650], ['left', 1350], ['up', 900]];
// somebody else walks this line, a few steps a frame (left at the end of it)
const walk = async (t, id, ...l) => { for (let j = 0; j + 1 < l.length; j++) { const [[x0, y0], [x1, y1]] = [l[j], l[j + 1]], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20); for (let i = 0; i < n; i++) { await t.eval(([id, x, y, dx, dy]) => { const b = __pa.P.bodyOf(__pa.S, id); for (let k = 1; k <= 4; k++) b.q.push([x + dx * k / 4, y + dy * k / 4, Math.atan2(dy, dx)]); }, [id, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, (x1 - x0) / n, (y1 - y0) / n]); await t.run(17); } } };

export default {
  ready: () => window.__pa && __pa.state === 'menu' && !document.querySelector('#menu').hidden,
  start: t => t.press('#play'),
  playing: () => __pa.state === 'play' && document.querySelector('#pause').hidden && document.querySelector('#end').hidden, now: () => [__pa.S.t, __pa.me.x.toFixed(1), __pa.me.y.toFixed(1), document.querySelector('#hPct').textContent],
  play: t => path(t, ...LOOP),
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => path(t, ['right', 400]),
  restart: async t => { await (t.touch ? t.press('#pauseBtn') : t.key('Escape')); await t.press('#leave'); await t.press('#play'); }, fresh: () => __pa.run.t < 1 && __pa.run.claimed === 0 && document.querySelector('#hKo').textContent === '0',
  toSave: async t => { await t.press('#pauseBtn'); await t.press('#leave'); await t.page.fill('#name', 'Stitch'); await t.press('#lookBtn'); await t.press('#wCo button:nth-child(4)'); await t.press('#wDone'); await t.press('#play'); await alone(t); await path(t, ...LOOP); await path(t, ...SNIP); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'no end card after crossing your own ribbon'); },
  saves: ['turf:stats', 'turf:look', 'turf:name'], saved: () => [__pa.ST.rounds, __pa.ST.best, __pa.ST.cells, __pa.look.col, document.querySelector('#name').value],

  rules: {
    'a loop you bring home is yours': { sizes: ['computer', 'phone'], test: async t => {
      await t.press('#play'); await alone(t); await t.run(100); const had = await land(t); await path(t, ...LOOP.slice(0, 3)); t.same(await land(t), had, 'your land before the loop is closed'); await path(t, LOOP[3]); await t.run(300); const now = await land(t); t.check(now > had + 0.8 && now < had + 3, `a loop of about 280 by 130 took your land from ${had} to ${now} percent`);
      t.same(await t.text('#hPct'), now.toFixed(1) + '%', 'your land on screen'); t.check(await t.eval(() => { const { P, S } = __pa; return P.ownerAt(S, 150, 65) === P.bodyOf(S, 'me').land; }), 'the middle of the loop isn’t yours');
    } },
    'crossing your own ribbon ends the run and your land goes bare': async t => {
      await t.press('#play'); await alone(t); await path(t, ...LOOP); await t.needs(() => __pa.run.claimed > 0, 1500, 'the loop never closed'); const top = await land(t); await path(t, ...SNIP); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'no end card'); await t.fits('the end card'); t.same([await t.text('#eTitle'), await t.text('#eWhy'), await land(t)], ['Snipped at the top', 'You crossed your own ribbon.', 0], 'the end card (you had the most land) and your land');
      const s = await stats(t); t.same([s.rounds, s.best.toFixed(3)], [1, top.toFixed(3)], 'rounds and most land kept'); t.same(await t.text('#eNums b'), top.toFixed(1) + '%', 'most land on the card'); await t.press('#again'); await t.run(200); t.check(await t.eval(() => __pa.state === 'play' && __pa.me.alive && __pa.run.claimed === 0) && await land(t) > 0, 'Play again gives no new patch');
    },
    'cutting a rival’s ribbon snips them, and they can snip you': async t => {
      // the rival walks this line, a few steps a frame
      const ribbon = async (t, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20); for (let i = 0; i < n; i++) { await t.eval(([x, y, dx, dy]) => { const b = __pa.S.bodies.find(b => b.id !== 'me'); for (let j = 1; j <= 4; j++) b.q.push([x + dx * j / 4, y + dy * j / 4, Math.atan2(dy, dx)]); }, [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, (x1 - x0) / n, (y1 - y0) / n]); await t.run(17); } };
      await t.press('#play'); await alone(t, { at: [260, -200] }); await ribbon(t, 260, -200, 260, 120); await t.run(50); t.check(await t.eval(() => __pa.S.bodies.find(b => b.id !== 'me').out), 'the rival has no ribbon out'); await go(t, 'right', 2000); t.same(await t.eval(() => { const S = __pa.S, b = S.bodies.find(b => b.id !== 'me'); return [b.alive, S.count[b.land], __pa.me.alive]; }), [false, 0, true], 'the rival, their land, and you'); await t.run(200); t.same([await t.text('#hKo'), await t.eval(() => __pa.ST.kos)], ['1', 1], 'your snips');
      await alone(t, { at: [260, -200] }); await go(t, 'right', 1500); await ribbon(t, 260, -200, 180, -60); await ribbon(t, 180, -60, 180, 60); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'a rival crossed your ribbon and nothing happened'); t.same([await t.text('#eTitle'), (await stats(t)).kos], ['You\'re snipped!', 1], 'the end card, and snips kept'); t.check(/ snipped your ribbon\.$/.test(await t.text('#eWhy')), 'the card doesn’t say who did it');
    },
    'after three minutes the most land wins': async t => {
      const round = async o => { await alone(t, o); await t.run(100); await t.eval(() => { __pa.S.left = 0.5; }); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the round never ended'); return [await t.text('#eTitle'), (await stats(t)).wins]; };
      await t.press('#modes [data-m=match]'); await t.press('#play'); await t.run(1200); t.same([await t.text('#clock'), await t.eval(() => __pa.S.bodies.length)], ['2:59', 12], 'the clock and the players'); t.same(await round({ big: 200 }), ['You win!', 1], 'the end card and rounds won with the most land'); await t.press('#again'); t.same(await round({ big: 90, rival: 200 }), ['You came 2 of 12', 1], 'and with the second most');
    },
    'in Teams everyone sews for one side, a snip costs no land, you come back, and the side with more land wins': async t => {
      const round = async () => { await t.eval(() => { __pa.S.left = 0.5; }); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the round never ended'); return t.eval(() => [document.querySelector('#standings div').className === 'me', __pa.ST.tw, __pa.ST.wins]); }, share = l => t.eval(l => __pa.S.count[l] / __pa.S.total * 100, l), up = () => t.eval(() => [__pa.me.alive, document.querySelector('#back').hidden]);
      // everyone stands still on their base; you in the middle of yours
      const still = async () => { await t.eval(() => { const { P, S } = __pa, me = P.bodyOf(S, 'me'); S.calm = 0; S.bodies.forEach(b => { if (b !== me) { b.bot = b.auto = false; b.driven = true; } }); P.spawn(S, me, { ...S.bases[me.land] }); }); await t.run(34); return t.eval(() => { const { P, S } = __pa, me = P.bodyOf(S, 'me'), at = S.bases[me.land], of = l => S.bodies.find(b => b !== me && b.land === l); Object.assign(me, { x: at.x, y: at.y, h: 0, want: 0 }); __pa.aim.a = 0; return { me: me.land, x: at.x, mate: of(me.land), foe: of(3 - me.land), n: [1, 2].map(l => S.bodies.filter(b => b.land === l).length) }; }); };
      await t.press('#modes [data-m=team]'); await t.press('#shapes [data-s=ring]'); await t.press('#play'); const { me, x, mate, foe, n } = await still(); t.same([n, await t.eval(() => [__pa.S.mode, __pa.S.shape])], [[4, 4], ['team', 'ring']], 'the two sides, the mode and the arena');
      const base = await share(me); await path(t, ...LOOP); await t.run(100); const one = await share(me); t.check(one > base + 0.6, `your loop took your side from ${base} to ${one} percent`); await walk(t, mate.id, [mate.x, mate.y], [x, -60], [x, -260], [x - 160, -260], [x - 160, 0], [x, 0]); await t.run(200); const two = await share(me); t.check(two > one + 0.4, `the loop of one of yours took your side from ${one} to ${two} percent`); t.same(await t.text('#hPct'), two.toFixed(1) + '%', 'the land of your side on screen');
      await t.eval(x => { const { P, S } = __pa; Object.assign(P.bodyOf(S, 'me'), { x, y: 0, h: 0, want: 0 }); __pa.aim.a = 0; }, x); await go(t, 'right', 1900); const cross = x + 285; t.check(await t.eval(() => __pa.me.out && __pa.me.x) > cross + 20, 'you are not out on your ribbon'); await walk(t, mate.id, [cross, -60], [cross, 60]); await t.run(100); t.same(await up(), [true, true], 'you, after one of your own ran over your ribbon');
      await walk(t, foe.id, [cross + 15, -60], [cross + 15, 60]); await t.run(100); t.same(await up(), [false, false], 'you, after one of theirs ran over your ribbon'); t.same(await share(me), two, 'the land of your side after you were snipped'); await t.needs(() => __pa.me.alive, 5000, 'you never come back in Teams'); t.same([await up(), await t.eval(() => __pa.P.ownerAt(__pa.S, __pa.me.x, __pa.me.y))], [[true, true], me], 'back on your own land');
      t.same(await round(), [true, 1, 0], 'your side first, team matches won and rounds won'); t.same(await t.text('#eNums div:last-child b'), '1', 'times snipped on the card'); await t.press('#again'); await still(); await t.eval(l => { const { P, S } = __pa; P.disc(S, S.bases[l].x, 0, 200, k => P.give(S, k, l)); }, 3 - me); t.same(await round(), [false, 1, 0], 'and with less land than theirs');
      await t.press('#toMenu'); await t.load(true); await t.press('#play'); t.same(await t.eval(() => [__pa.S.mode, __pa.S.shape, __pa.ST.tw]), ['team', 'ring', 1], 'the mode, the arena and team matches won after opening the game again');
    },
    'just after a start nobody can cut your ribbon, later they can': async t => {
      await t.press('#play'); const calm = await t.eval(() => __pa.S.calm); t.check(calm >= 3, `a new player is safe for ${calm} seconds`); await alone(t, { at: [260, -200] }); await t.eval(c => { __pa.S.calm = c; }, calm); const id = await t.eval(() => __pa.S.bodies.find(b => b.id !== 'me').id), how = () => t.eval(() => [__pa.me.alive, __pa.me.out]);
      await path(t, ...SNIP); t.same(await how(), [true, true], 'you and your ribbon after crossing it yourself, just after the start'); await walk(t, id, [260, -200], [120, -300], [120, 0]); await t.run(100); t.same(await how(), [true, true], 'you and your ribbon after a rival crossed it, just after the start');
      await t.needs(() => { const S = __pa.S, b = __pa.P.bodyOf(S, 'me'); return S.t - b.born > S.calm * 60 + 6; }, 12000, 'the safe time never ends'); t.same(await how(), [true, true], 'you and your ribbon when the safe time is over'); await walk(t, id, [120, 0], [100, 0], [100, -300]); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the same rival crossed the same ribbon later on, and nothing happened');
    },
    'a loop through a rival’s patch takes the smaller part, a loop round it takes them out': async t => {
      const own = (...l) => t.eval(l => { const { P, S } = __pa, me = P.bodyOf(S, 'me').land; return l.map(([x, y]) => { const o = P.ownerAt(S, x, y); return o === me ? 'you' : o ? 'them' : 'nobody'; }); }, l);
      // a tall patch beside yours, with its owner at the top end: you go through it, up, over and back
      await t.press('#play'); await alone(t, { at: [250, -330] }); await t.eval(() => { const { P, S } = __pa, b = S.bodies.find(b => b.id !== 'me'); for (let y = -330; y <= 90; y += 8) P.disc(S, 250, y, 34, k => P.give(S, k, b.land)); }); t.same(await own([250, -250], [250, 70]), ['them', 'them'], 'their patch before'); const had = await land(t);
      await path(t, ['right', 2000], ['up', 900], ['left', 2000], ['down', 1100]); await t.needs(() => !__pa.me.out, 2000, 'the loop never closed'); t.same([await own([250, -250], [250, -80], [250, 70]), await t.eval(() => __pa.S.bodies.find(b => b.id !== 'me').alive), await t.text('#hKo')], [['them', 'you', 'you'], true, '0'], 'the far part, the part inside the loop, the part that was cut off, the rival and your snips'); t.check(await land(t) > had + 1.5, 'your land went from ' + had + ' to ' + await land(t));
      await alone(t, { at: [190, 0] }); await path(t, ['up', 600], ['right', 1900], ['down', 1200], ['left', 1900], ['up', 600]); await t.needs(() => !__pa.me.out, 2000, 'the loop never closed'); t.same([await own([190, 0]), await t.eval(() => { const S = __pa.S, b = S.bodies.find(b => b.id !== 'me'); return [b.alive, S.count[b.land], __pa.me.alive]; }), await t.text('#hKo')], [['you'], [false, 0, true], '1'], 'the middle of their patch, the rival, their land, you, and your snips');
    },
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = (v, l) => t.eval(([v, l]) => { localStorage.setItem('turf:stats', JSON.stringify(v)); localStorage.setItem('turf:level', JSON.stringify(l)); }, [v, l]), is = () => t.eval(() => { const { ST, setup } = __pa; return [ST.cells, ST.kos, ST.rounds, ST.wins, ST.best, ST.big, setup.level]; });
      await set({ cells: 9000, kos: 'x', rounds: 12, wins: null, best: 'x', big: { x: 1 } }, 'x'); await t.load(true); t.same(await is(), [9000, 0, 12, 0, 0, 0, 1], 'the bad parts'); t.same(await t.text('#pbMenu'), '–', 'your best on the menu'); await t.press('#play'); await alone(t);
      await set({ cells: 9000, kos: 31, rounds: 12, wins: 4, best: 22.5, big: 6 }, 2); await t.load(true); t.same(await is(), [9000, 31, 12, 4, 22.5, 6, 2], 'a good save'); t.same(await t.text('#pbMenu'), '23%', 'your best on the menu');
    },
    'a creature is shut until you earn it, and the one you wear stays on': async t => {
      const all = () => t.eval(() => [...document.querySelectorAll('#wCr button')].map(b => ({ n: b.textContent, shut: b.classList.contains('no'), on: b.getAttribute('aria-checked') === 'true' }))), worn = l => l.filter(c => c.on).map(c => c.n).join();
      await t.press('#lookBtn'); const a = await all(), first = a.findIndex(c => c.shut); t.check(first > 0, 'nothing has to be earned'); await t.press(`#wCr button:nth-child(${first + 1})`); t.same(worn(await all()), worn(a), 'what you wear after a press on one you have not earned'); t.check((await t.text('#wMsg')).includes('%'), 'it does not say how far you are: ' + await t.text('#wMsg')); await t.press('#wDone');
      // one loop of about 420 by 420, then over your own ribbon
      await t.press('#play'); await alone(t); await path(t, ['right', 2300], ['down', 2300], ['left', 2300], ['up', 2300]); await t.needs(() => __pa.run.claimed > 0, 1500, 'the big loop never closed'); await alone(t); await path(t, ...SNIP); await t.needs(() => !document.querySelector('#end').hidden, 4000, 'no end card'); const won = await t.text('#won'); t.same(await t.text('#eNums div:nth-child(3) b'), (await stats(t)).big.toFixed(1) + '%', 'the biggest loop on the card');
      await t.press('#toMenu'); await t.press('#lookBtn'); const b = await all(), got = b.filter((c, i) => !c.shut && a[i].shut).map(c => c.n); t.need(got.length, 'one big loop earned no creature'); t.check(won.includes(got[0]), `the end card does not name ${got[0]}: ${won}`); await t.press(`#wCr button:nth-child(${b.findIndex(c => c.n === got[0]) + 1})`); t.same(worn(await all()), got[0], 'what you wear after a press on the one you earned');
      await t.press('#wDone'); await t.load(true); await t.press('#lookBtn'); t.same([worn(await all()), (await all()).filter(c => !c.shut).length], [got[0], b.filter(c => !c.shut).length], 'what you wear, and how many are open, after opening the game again'); await t.press('#wDone'); await t.press('#play'); t.same(await t.eval(() => __pa.CRS[__pa.me.cr].n), got[0], 'who runs in the arena');
    },
  },
  online: {
    join: async (t, room, seat, both) => { await t.page.fill('#name', 'tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); t.need(await both(15000, () => t.eval(() => !!(__pa.Net.room && __pa.me && __pa.state === 'play'))), 'could not get into the room'); },
    players: () => __pa.Net.humans(),
    then: async (a, b, both) => {
      a.same(await b.eval(() => __pa.Net.rid), await a.eval(() => __pa.Net.rid), 'the round'); await a.key('ArrowRight', 200); await b.key('ArrowRight', 200); await both(2000);
      // each window shows the other player where they really are (one of the two runs the arena for both, so both ways count)
      for (const [t, other, who] of [[a, b, 'second'], [b, a, 'first']]) { const [id, x, y] = await other.eval(() => [__pa.Net.uid, __pa.me.x, __pa.me.y]), v = await t.eval(u => { const v = __pa.V.bodies.get(u); return v && v.alive ? [v.x, v.y] : null; }, id); a.need(v, `the ${who} player can’t be seen in the other window`); const off = Math.hypot(x - v[0], y - v[1]); a.check(off < 120, `the ${who} player is ${Math.round(off)} away from where the other window shows them`); }
    },
  },
  breaks: [
    { name: 'loops claim nothing', find: "if (!S.count[b.land]) continue;        // covered in this same tick, below", put: 'b.out = false; b.tr = []; continue;', test: 'a loop you bring home is yours' },
    { name: 'the stick does nothing', find: "if(d>9){aim.a=Math.atan2(dy,dx);aim.src='touch'}", put: '', test: 'a loop you bring home is yours', size: 'phone' },
    { name: 'your own ribbon is harmless', find: 'const self = a === b; if (!self && !enemies(a, b)) continue;', put: 'const self = a === b; if (self || !enemies(a, b)) continue;', test: 'crossing your own ribbon ends the run and your land goes bare' },
    { name: 'your best is not kept', find: 'if(!team&&run.peak>ST.best){ST.best=run.peak;saveST()}', put: '', test: 'crossing your own ribbon ends the run and your land goes bare' },
    { name: 'snips are not counted', find: 'if(byMe){run.kills++;ST.kos++;', put: 'if(byMe){', test: 'cutting a rival’s ribbon snips them, and they can snip you' },
    { name: 'wins are not counted', find: 'if(win){if(team)ST.tw++;else ST.wins++;', put: 'if(win){', test: 'after three minutes the most land wins' },
    { name: 'your own side can snip you', find: 'const enemies = (a, b) => a !== b && a.land !== b.land;', put: 'const enemies = (a, b) => a !== b;', test: 'in Teams everyone sews for one side, a snip costs no land, you come back, and the side with more land wins' },
    { name: 'a snip clears the land of the whole side', find: "if (S.mode !== 'team' && S.count[b.land]) {", put: 'if (S.count[b.land]) {', test: 'in Teams everyone sews for one side, a snip costs no land, you come back, and the side with more land wins' },
    { name: 'team matches are counted as rounds', find: 'if(team)ST.tw++;else ST.wins++;', put: 'ST.wins++;', test: 'in Teams everyone sews for one side, a snip costs no land, you come back, and the side with more land wins' },
    { name: 'no safe start', find: 'const safe = (S, b) => S.t - b.born < S.calm * 60;', put: 'const safe = () => false;', test: 'just after a start nobody can cut your ribbon, later they can' },
    { name: 'the safe start never ends', find: 'const safe = (S, b) => S.t - b.born < S.calm * 60;', put: 'const safe = (S, b) => S.calm > 0;', test: 'just after a start nobody can cut your ribbon, later they can' },
    { name: 'what a loop cuts off stays theirs', find: 'for (const v of [...hurt]) for (const k of tidy(S, v, land))', put: 'for (const v of []) for (const k of tidy(S, v, land))', test: 'a loop through a rival’s patch takes the smaller part, a loop round it takes them out' },
    { name: 'a rival without land plays on', find: "knock(S, v, b, 'cover');", put: ';', test: 'a loop through a rival’s patch takes the smaller part, a loop round it takes them out' },
    { name: 'every creature is open', find: 'const has=(k,i)=>allOpen||earned(k,i);', put: 'const has=(k,i)=>true;', test: 'a creature is shut until you earn it, and the one you wear stays on' },
    { name: 'your biggest loop is not kept', find: "cheer(LT('Your biggest loop yet!'),'big');ST.big=p}", put: "cheer(LT('Your biggest loop yet!'),'big')}", test: 'a creature is shut until you earn it, and the one you wear stays on' },
    { name: 'your path is never sent', find: 'p:this.packPath()}', put: "p:''}", test: 'online' },
    { name: 'the pause does not stop the arena', find: 'if(!paused){clock+=dt;', put: 'if(1){clock+=dt;' },
    { name: 'a bad number in the save is kept', find: "if(typeof ST[k]!=='number'||!(ST[k]>=0))ST[k]=0;", put: ';', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a good number is wiped with the bad', find: "if(typeof ST[k]!=='number'||!(ST[k]>=0))ST[k]=0;", put: 'ST[k]=0;', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad level in the save is kept', find: 'if(![0,1,2].includes(setup.level))setup.level=1;', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'your look is not saved', find: "store.set('look',look);$('wMsg')", put: "$('wMsg')" },
  ],
};
