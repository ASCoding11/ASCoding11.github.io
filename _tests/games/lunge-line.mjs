// Lokop (lunge-line)
// (the arena is one of four by chance, and not every spot is dry land in all of them: two at one keyboard always get the same one here)
const start = async (t, how, arena = how === '#mLocal' && 1) => { if (arena) await t.press(`#arenaSeg [data-v="${arena}"]`); await t.press(how); await t.needs(() => __ll.G.running && __ll.G.S && __ll.G.S.t > 5, 6000, 'the duel did not start'); };
// nobody plays for the other side any more (without a bot it would take our keys: it gets the second player's), and both stand still
const calm = async t => { await t.eval(() => { __ll.G.bots = [null, null]; __ll.G.ctrl[1] = 'p2'; }); await t.run(300); await t.needs(() => __ll.G.S.p.every(p => p.s === __ll.C.ST.IDLE), 4000, 'they never stood still'); };
// two fencers this far apart in the middle stage, swords at these heights (0 low, 1 middle, 2 high); against the bot, it stands still
const face = async (t, gap, h0, h1) => { await calm(t); await t.eval(([gap, h0, h1]) => { const { G } = __ll, [a, b] = G.S.p, m = (G.w.st[G.S.room].x0 + G.w.st[G.S.room].x1) / 2; a.x = m - gap / 2; b.x = m + gap / 2; a.vx = b.vx = 0; a.f = 1; b.f = -1; a.h = h0; b.h = h1; }, [gap, h0, h1]); };
// the last stage on the right, a step from the pit where player 1 wins; who has the run: 0, 1 or nobody (-1)
const atPit = async (t, adv) => { await calm(t); await t.eval(adv => { const { G } = __ll, S = G.S, [a, b] = S.p, x = G.w.goal[0].x0; G.bots = [null, null]; S.room = S.N - 1; S.adv = adv; a.x = x - 40; a.f = 1; b.x = x - 300; b.f = 1; a.vx = b.vx = 0; S.cam = G.w.st[S.room].x1 - 320; S.cv = S.la = 0; }, adv); };
const p = (t, i) => t.eval(i => { const { G } = __ll, a = G.S.p[i]; return { x: a.x, dead: a.s === __ll.C.ST.DEAD, kills: a.kills, deaths: a.deaths, adv: G.S.adv, win: G.S.win, room: G.S.room }; }, i);
const over = t => t.needs(() => !document.querySelector('#over').hidden, 8000, 'no results after the drop into the pit');
// player i (0 runs right, 1 runs left) has the run and drops into the pit where they win
const winAs = async (t, i) => { await t.eval(i => { const { G } = __ll, S = G.S, g = G.w.goal[i], d = i ? -1 : 1, x = i ? g.x1 : g.x0; S.room = i ? 0 : S.N - 1; S.adv = i; S.p[i].x = x - 40 * d; S.p[1 - i].x = x - 300 * d; for (const p of S.p) { p.f = d; p.vx = 0; } S.cam = i ? G.w.st[0].x0 + 320 : G.w.st[S.room].x1 - 320; S.cv = S.la = 0; }, i); await t.key(i ? 'ArrowLeft' : 'd', 700); await over(t); };

export default {
  ready: () => window.__ll,
  start: t => start(t, '#mBot'),
  playing: () => __ll.G.running && !__ll.G.paused && !__ll.G.ended && document.querySelector('#pause').hidden,
  now: () => [__ll.G.S.t, ...__ll.G.S.p.map(p => Math.round(p.x))],
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('[data-b=R]'); await t.drag(x, y, x, y + 3, 700); for (const b of ['J', 'A', 'U', 'D', 'A']) { await t.press(`[data-b=${b}]`); await t.run(250); } } else { await t.key('d', 700); for (const k of ['f', 'g', 'w', 's', 'g']) { await t.key(k); await t.run(250); } }
  },
  pause: t => t.press('#pauseBtn'), paused: () => __ll.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await atPit(t, 0); if (t.touch) { const [x, y] = await t.mid('[data-b=R]'); await t.drag(x, y, x, y + 3, 700); } else await t.key('d', 700); await over(t); await t.fits('the results'); await t.press('#again'); await t.run(300); },
  fresh: () => __ll.G.S.t < 60 && __ll.G.S.adv === -1 && __ll.G.S.p.every(p => p.kills === 0 && p.deaths === 0),
  saves: ['lungeline:bot', 'lungeline:name'], saved: () => ['wins', 'kills', 'streak', 'name'].map(k => localStorage['lungeline:' + k]),

  rules: {
    'one touch wins the duel and the run, and it counts': async t => {
      await start(t, '#mBot'); await face(t, 62, 1, 2); await t.key('g'); await t.run(900); const [a, b] = [await p(t, 0), await p(t, 1)];
      t.same([a.kills, b.deaths, a.adv], [1, 1, 0], 'touches, deaths and who has the run after one thrust under a high sword');
      await t.needs(() => __ll.G.S.p[1].s !== __ll.C.ST.DEAD, 3000, 'the one who was touched never came back'); const [c, d] = [await p(t, 0), await p(t, 1)]; t.check(d.x > c.x + 150, `they came back at ${Math.round(d.x - c.x)} from the runner, not well in front`);
      await atPit(t, 0); await t.key('d', 700); await over(t); await t.load(true); t.same([await t.text('#sKills'), await t.text('#sStreak')], ['1', '1'], 'touches and best streak on the menu after opening the game again');
    },
    'a sword held at the same height stops a thrust': async t => {
      await start(t, '#mLocal'); await face(t, 62, 1, 1); await t.key('g'); await t.run(700); t.same([(await p(t, 0)).kills, (await p(t, 1)).deaths, (await p(t, 0)).adv], [0, 0, -1], 'touches, deaths and who has the run after a thrust into a sword at the same height');
      await face(t, 62, 0, 1); await t.key('g'); await t.run(700); t.same((await p(t, 0)).kills, 1, 'touches after a thrust below it');
    },
    'only the one with the run gets into the next stage': async t => {
      await start(t, '#mLocal'); const edge = (adv) => t.eval(adv => { const { G } = __ll, S = G.S, x = G.w.st[S.room].x1; S.adv = adv; S.p[0].x = x - 40; S.p[1].x = x - 300; S.p[0].vx = 0; S.cam = x - 320; }, adv);
      const r = (await p(t, 0)).room; await edge(-1); await t.key('d', 700); t.same((await p(t, 0)).room, r, 'the stage after running at its end without the run'); await edge(0); await t.key('d', 700); t.same((await p(t, 0)).room, r + 1, 'the stage after running at its end with the run');
    },
    'the pit at the end wins with the run, and only then': async t => {
      await start(t, '#mLocal'); await atPit(t, 1); await t.key('d', 500); await t.run(600); const a = await p(t, 0); t.same([a.win, a.deaths], [-1, 1], 'winner and deaths after dropping into the pit when the other one has the run');
      await t.needs(() => __ll.G.S.p[0].s !== __ll.C.ST.DEAD, 3000, 'the one who fell never came back'); await atPit(t, 0); await t.key('d', 700); await over(t); t.same(await t.text('#oTitle'), 'Tide wins', 'the results');
    },
    'in a tournament the winner of each match goes on, until one is left': async t => {
      const list = () => t.eval(() => [...document.querySelectorAll('#entries .entry')].map(e => [e.children[0].value, e.children[1].value])), boxes = () => t.eval(() => [...document.querySelectorAll('#bracket .rnd')].map(r => [...r.querySelectorAll('.bm')].map(b => [...b.children].map(d => d.textContent)))), won = () => t.eval(() => [...document.querySelectorAll('#bracket .w')].map(d => d.textContent));
      await t.press('#mTour'); await t.press('#entries .entry:last-child .x'); for (const [i, n] of ['Ann', 'Bob', 'Cat'].entries()) { await t.page.fill(`#entries .entry:nth-child(${i + 1}) input`, n); await t.page.selectOption(`#entries .entry:nth-child(${i + 1}) select`, 'human'); }
      const who = await list(); await t.press('#tourGo'); const [first] = await boxes(), [[, one], bye] = first; t.same(first.flat().slice(0, 3).sort(), ['Ann', 'Bob', 'Cat'], 'the names in the first round'); t.same(await won(), [bye[0]], 'who is through before a duel: the one nobody plays');
      const duel = async i => { await t.press('#brkPlay'); await t.needs(() => __ll.G.running && __ll.G.S.t > 5, 6000, 'the next match did not start'); await winAs(t, i); await t.press('#again'); await t.needs(() => !document.querySelector('#bracket').closest('[hidden]'), 3000, 'the bracket did not come back after the match'); };
      await duel(1); t.same((await boxes())[1], [[one, bye[0]]], `the final, after ${one} won on the left`); await duel(0); t.check((await t.text('#brkTitle')).includes(one), 'the champion: ' + await t.text('#brkTitle')); t.check(!await t.seen('#brkPlay'), 'there is another match after the final');
      await t.load(true); await t.press('#mTour'); t.same(await list(), who, 'the players after opening the game again');
    },
    'a sword crossed by another falls, can be picked up, and thrown it touches from afar': async t => {
      const st = () => t.eval(() => [__ll.G.S.p.map(p => p.arm), __ll.G.S.sw.length]); await start(t, '#mLocal'); await face(t, 62, 0, 1); await t.key('w'); await t.run(600); t.same(await st(), [[1, 0], 1], 'who has a sword, and swords on the ground, after moving a blade up through the other');
      await calm(t); await t.eval(() => { const S = __ll.G.S; S.p[1].x = S.sw[0].x; S.p[0].x = S.sw[0].x - 260; S.p[0].h = 2; }); await t.key('ArrowDown', 200); await t.run(200); t.same(await st(), [[1, 1], 0], 'who has a sword, and swords on the ground, after crouching over it');
      await calm(t); await t.eval(() => { const [a, b] = __ll.G.S.p; a.f = 1; b.f = -1; a.h = 2; b.h = 1; }); await t.key('w'); await t.run(150); await t.key('g'); await t.run(1000); t.same([(await p(t, 0)).kills, (await p(t, 0)).adv, (await st())[0][0]], [1, 0, 0], 'touches, who has the run and the sword in hand after a throw from 260 away');
    },
    'a sliding kick knocks down for the finish, but not into a low sword': async t => {
      const kick = async h => { await face(t, 70, 1, h); await t.page.keyboard.down('s'); await t.run(60); await t.key('g'); await t.run(500); await t.page.keyboard.up('s'); }; await start(t, '#mLocal');
      await kick(1); t.same(await t.eval(() => [__ll.G.S.p[1].s === __ll.C.ST.KD, __ll.G.S.p[1].arm, __ll.G.S.p[1].deaths]), [true, 0, 0], 'on the ground, sword in hand and deaths of the one who was kicked'); await t.eval(() => { const [a, b] = __ll.G.S.p; b.x = a.x + 34; }); await t.key('g'); await t.run(200); t.same((await p(t, 0)).kills, 1, 'touches after a thrust at someone who is still on the ground');
      await t.needs(() => __ll.G.S.p[1].s !== __ll.C.ST.DEAD, 3000, 'the one who was finished never came back'); await kick(0); t.same([(await p(t, 0)).deaths, (await p(t, 1)).kills, (await p(t, 0)).adv], [1, 1, 1], 'deaths of the kicker, touches of the other and who has the run after a kick into a low sword');
    },
    'the length, arena and rules you pick are kept and played': async t => {
      await t.press('#lenSeg [data-v="5"]'); await t.press('#arenaSeg [data-v="2"]'); await t.eval(() => { const d = document.querySelector('#oThr').closest('details'); if (d) d.open = true; }); await t.press('label:has(#oThr)'); await t.load(true); await start(t, '#mLocal', 0);
      t.same(await t.eval(() => [__ll.G.S.N, __ll.G.S.room, __ll.G.S.cfg.arena]), [5, 2, 2], 'stages, the stage you start in and the arena'); await face(t, 300, 2, 1); await t.key('w'); await t.run(150); await t.key('g'); await t.run(800); t.same([(await p(t, 0)).kills, await t.eval(() => __ll.G.S.p[0].arm)], [0, 1], 'touches and the sword in hand after trying to throw with throwing off');
    },
    'the duel goes on after you close How to play with Escape': async t => {
      await start(t, '#mBot'); await t.press('#helpBtn'); t.check(await t.seen('#help'), 'the ? button shows no help'); await t.key('Escape'); await t.run(300); t.check(!await t.seen('#help'), 'Escape does not close the help'); const at = () => t.eval(() => __ll.G.S.t), a = await at(); await t.run(1000);
      t.check(await at() > a + 30 || await t.seen('#pause'), 'the duel stands still after closing the help with Escape, and nothing says it is paused');
      await t.press('#helpBtn'); await t.key('p'); await t.run(300); const b = await at(); await t.run(1000); t.check(await at() > b + 30, 'the duel stands still after closing the help with P');
      await t.key('p'); t.check(await t.seen('#pause'), 'P does not pause'); await t.press('#helpBtn'); await t.key('Escape'); await t.run(300); const c = await at(); await t.run(600);
      t.check(await t.seen('#pause') && await at() === c, 'closing the help over the pause screen loses the pause screen or starts the duel');
      await t.key('p'); await t.run(1000); t.check(!await t.seen('#pause') && await at() > c + 30, 'P does not go on after the help was open over the pause screen');
    },
    'a parry at the last moment opens the attacker for your answer, a sword held there all along does not': async t => {
      // one thrusts at middle height into a low sword that comes up in the same moment, or one that was there before; then the other steps in at the same height
      const answer = async h => { await face(t, 62, 1, h); const keys = h ? ['g'] : ['g', 'ArrowUp']; for (const k of keys) await t.page.keyboard.down(k); await t.run(50); for (const k of keys) await t.page.keyboard.up(k); await t.run(120); const off = await t.eval(() => __ll.G.S.p[0].s === __ll.C.ST.STAG); await t.page.keyboard.down('ArrowLeft'); await t.run(90); await t.key('l', 50); await t.page.keyboard.up('ArrowLeft'); await t.run(300); return [off, (await p(t, 1)).kills, (await p(t, 0)).kills]; };
      await start(t, '#mLocal'); t.same(await answer(1), [false, 0, 0], 'is the attacker off balance, touches of the other and of the attacker, against a sword held at that height'); t.same(await answer(0), [true, 1, 0], 'the same when the sword comes up as the thrust arrives');
    },
    'a defender who is left behind comes back ahead of the runner, and no touch is counted': async t => {
      const apart = async gap => { await calm(t); await t.eval(gap => { const { G } = __ll, S = G.S, [a, b] = S.p, x = G.w.st[S.room].x0 + 420; S.adv = 0; a.x = x; b.x = x - gap; a.f = b.f = 1; a.vx = b.vx = 0; S.la = 150; S.cam = x + 150; S.cv = 0; }, gap); }, where = () => t.eval(() => { const { G, C } = __ll, [a, b] = G.S.p; return b.s === C.ST.DEAD ? 'gone' : b.x < a.x ? 'behind' : b.x > a.x + 120 ? 'ahead' : 'beside'; });
      await start(t, '#mLocal'); await apart(120); await t.run(2000); t.same(await where(), 'behind', 'the defender two seconds later, a little behind but still in the picture'); await apart(320); await t.run(500); t.same(await where(), 'behind', 'half a second out of the picture'); await t.run(500); t.same(await where(), 'gone', 'a second out of the picture'); await t.run(1000); t.same(await where(), 'ahead', 'a second after that');
      const [a, b] = [await p(t, 0), await p(t, 1)]; t.same([a.kills, b.deaths, a.adv], [0, 0, 0], 'touches, deaths and who has the run');
    },
    'a touch against you ends your streak, and the results and the menu show the best one': { spec: { flags: { 'lungeline:kills': '4', 'lungeline:streak': '1' } }, test: async t => {
      const touch = async k => { await calm(t); await t.needs(() => __ll.G.S.p.every(p => !p.inv && p.s === __ll.C.ST.IDLE), 4000, 'they never stood still'); await face(t, 62, ...(k === 'g' ? [1, 2] : [2, 1])); await t.key(k); await t.run(300); }, menu = async () => [await t.text('#sKills'), await t.text('#sStreak')];
      await start(t, '#mBot'); await t.eval(() => { __ll.G.ctrl[0] = 'p1'; }); for (const k of ['g', 'g', 'l', 'g']) await touch(k); await calm(t); await winAs(t, 0); t.same(await t.eval(() => [...document.querySelectorAll('#oList li span')].map(e => e.textContent.match(/\d+/g).map(Number))), [[3, 2], [1, 1]], 'touches and best streak in the results: yours, and the bot’s');
      await t.press('#oMenu'); t.same(await menu(), ['7', '2'], 'touches and best streak on the menu, which had 4 and 1'); await start(t, '#mBot'); await touch('g'); await calm(t); await winAs(t, 0); await t.load(true); t.same(await menu(), ['8', '2'], 'the same after a duel with one touch, when the game is opened again');
    } },
    'practice counts nothing, puts you back in the middle after a fall, and keeps its dummy': { spec: { flags: { 'lungeline:kills': '4', 'lungeline:streak': '2' } }, test: async t => {
      const go = async () => { await t.press('#mPrac'); await t.needs(() => __ll.G.mode === 'practice' && __ll.G.S.t > 5, 6000, 'practice did not start'); }, done = () => t.eval(() => [...document.querySelectorAll('#pracList .done')].map(e => e.dataset.m)), dummy = () => t.eval(() => [__ll.G.S.p[1].s !== __ll.C.ST.DEAD, document.querySelector('#dumSeg [aria-pressed=true]').dataset.v]);
      await t.press('#arenaSeg [data-v="1"]'); await go(); t.same([await done(), await dummy()], [[], [false, '0']], 'moves ticked off, and the dummy, at first'); await t.press('#dumSeg [data-v="1"]'); await t.run(700); t.same(await dummy(), [true, '1'], 'the dummy once you switch it on');
      await t.eval(() => { Object.assign(__ll.G.prac, { hT: 2, hAt: 1e9 }); }); await t.needs(() => !__ll.G.S.p[1].inv && __ll.G.S.p[1].h === 2, 4000, 'the dummy never held its sword high'); await face(t, 62, 1, 2); await t.key('g'); await t.run(300); t.same([(await p(t, 0)).kills, await done()], [1, ['stab']], 'touches and moves ticked off after a stab at the dummy'); await t.run(2200); t.same(await dummy(), [true, '1'], 'the dummy two and a half seconds later');
      await atPit(t, 0); await t.key('d', 700); await t.run(1500); const a = await p(t, 0); t.same([a.win, a.dead, a.room], [-1, false, 1], 'winner, are you down, and your stage after dropping into the pit'); await t.press('#leave'); t.same([await t.text('#sKills'), await t.text('#sStreak')], ['4', '2'], 'touches and best streak on the menu'); await t.load(true); await go(); await t.run(700); t.same(await dummy(), [true, '1'], 'the dummy when you practise another day');
    } },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden && __ll.Net.refs, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__ll.Net.others.keys()].filter(k => __ll.Net.live(k)).length,
    then: async (a, b, both) => {
      await a.press('#ready'); await b.press('#ready'); const on = () => __ll.G.mode === 'online' && __ll.G.S && __ll.G.S.t > 30; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'both are ready, but the duel did not start');
      const at = t => t.eval(() => __ll.G.S.p.map(p => Math.round(p.x))), x0 = await at(a); await a.page.keyboard.down('d'); await both(500); await a.page.keyboard.up('d'); await both(1500); const [p, q] = [await at(a), await at(b)];
      a.check(p[0] > x0[0] + 40, `the first player ran right: from ${x0[0]} to ${p[0]}`); a.same(q, p, 'where both fencers stand, in the second window');
    },
  },
  breaks: [
    { name: 'touches are not saved', find: "store.set('kills', (+store.get('kills', 0) || 0) + 1);", put: '', test: 'one touch wins the duel and the run, and it counts' },
    { name: 'a touched fencer never comes back', find: 'function respawns(S, w, T) {', put: 'function respawns(S, w, T) { return;', test: 'one touch wins the duel and the run, and it counts' },
    { name: 'blades go through each other', find: 'return p.y - BAND[Math.min(2, b)];', put: 'return p.y - BAND[Math.min(2, b)] - 9 * p.i;', test: 'a sword held at the same height stops a thrust' },
    { name: 'nobody is let into the next stage', find: "const a = S.adv;\n  if (a < 0) return;", put: 'return;', test: 'only the one with the run gets into the next stage' },
    { name: 'the pit wins for anybody', find: 'alive(p) && S.adv === p.i && p.y > BASE + 18', put: 'alive(p) && p.y > BASE + 18', test: 'the pit at the end wins with the run, and only then' },
    { name: 'the winner of a match does not go on', find: 'm.w = w === 0 ? m.a : m.b; tourAdvance(); }', put: 'm.w = m.a; tourAdvance(); }', test: 'in a tournament the winner of each match goes on, until one is left' },
    { name: 'the players of a tournament are not kept', find: "store.set('tour', list);", put: '', test: 'in a tournament the winner of each match goes on, until one is left' },
    { name: 'crossing a blade does nothing', find: 'hit[1 - k] = 1;', put: '', test: 'a sword crossed by another falls, can be picked up, and thrown it touches from afar' },
    { name: 'a thrown sword falls short', find: 'vx: p.f * T.throwV, vy: 0', put: 'vx: p.f, vy: 0', test: 'a sword crossed by another falls, can be picked up, and thrown it touches from afar' },
    { name: 'a low sword does not stop a kick', find: 'if (a.s === ST.SWEEP && bladeOut(b) && b.h === 0', put: 'if (false', test: 'a sliding kick knocks down for the finish, but not into a low sword' },
    { name: 'a finish does nothing', find: 'if (a.s === ST.FIN && a.t === T.finAt', put: 'if (false', test: 'a sliding kick knocks down for the finish, but not into a low sword' },
    { name: 'the length you pick is not played', find: "const n = store.get('len', 3);", put: 'const n = 3;', test: 'the length, arena and rules you pick are kept and played' },
    { name: 'you can always throw', find: 'p.h === 2 && S.cfg.thr', put: 'p.h === 2', test: 'the length, arena and rules you pick are kept and played' },
    { name: 'the pause does not stop the duel', find: 'else if (!G.paused && !G.ended) {', put: 'else if (!G.ended) {' },
    { name: 'the players never hear each other', find: 'function onRemote(o) {', put: 'function onRemote(o) { return;', test: 'online' },
    { name: 'a parry is only a block', find: "b.hT <= T.parryWin ? 'parry' : 'block'", put: "'block'", test: 'a parry at the last moment opens the attacker for your answer, a sword held there all along does not' },
    { name: 'every block is a parry', find: "b.hT <= T.parryWin ? 'parry' : 'block'", put: "'parry'", test: 'a parry at the last moment opens the attacker for your answer, a sword held there all along does not' },
    { name: 'nobody is left behind', find: 'if (++p.lb <= T.lost) continue;', put: 'continue;', test: 'a defender who is left behind comes back ahead of the runner, and no touch is counted' },
    { name: 'leaving someone behind is a touch', find: "ev(S, 'lost', {a: p.i,", put: "S.p[1 - p.i].kills++; ev(S, 'lost', {a: p.i,", test: 'a defender who is left behind comes back ahead of the runner, and no touch is counted' },
    { name: 'a touch does not end a streak', find: 'p.cr = 0; p.deaths++; p.stk = 0;', put: 'p.cr = 0; p.deaths++;', test: 'a touch against you ends your streak, and the results and the menu show the best one' },
    { name: 'the last streak replaces the best', find: "if (G.best > (+store.get('streak', 0) || 0)) store.set(", put: 'store.set(', test: 'a touch against you ends your streak, and the results and the menu show the best one' },
    { name: 'practice counts touches', find: 'me: 0, statSeat: -1, cdAt', put: 'me: 0, statSeat: 0, cdAt', test: 'practice counts nothing, puts you back in the middle after a fall, and keeps its dummy' },
    { name: 'the dummy is forgotten', find: "P.dummy = v; store.set('dummy', v);", put: 'P.dummy = v;', test: 'practice counts nothing, puts you back in the middle after a fall, and keeps its dummy' },
    { name: 'a fall in practice leaves you by the pit', find: "if (p.i === 0 && p.dh === 'fall') {", put: 'if (false) {', test: 'practice counts nothing, puts you back in the middle after a fall, and keeps its dummy' },
  ],
};
