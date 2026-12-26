// Curb Club
const on = () => { const G = __cc.G; return !!G.s && !G.paused && !G.hold && !G.over && ['pause', 'end', 'levels', 'pick'].every(i => document.getElementById(i).hidden); };
const card = async t => { await t.needs(() => !document.querySelector('#ready').hidden, 5000, 'no card with the controls'); await t.run(400); if (t.touch) await t.press('#rdT'); else await t.key(' ', 50); };
const skater = async (t, btn = '#gPlay') => { await t.eval(() => { __cc.PROG.l = 1; }); await t.press(btn); await t.press('#duo [data-i="0"]'); };      // somebody who has had the lesson
const run = async (t, go = '#lvGo') => { await skater(t); await t.press(go); await card(t); await t.run(300); };
const flip = async t => { await t.key('j', 60); await t.needs(() => !__cc.G.s.combo && __cc.G.s.st === 'ground', 4000, 'the flip never came down'); };
const score = (t, n) => t.eval(n => { __cc.G.s.score = n; }, n);
const end = async t => { await t.eval(() => { __cc.G.left = .05; }); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the time is up and there are no results'); };
const battle = async (t, mode) => { await skater(t, '#gBattle'); await t.press(`#oM [data-v=${mode}]`); await t.press('#oN [data-v="1"]'); await t.press('#lvGo'); await card(t); await t.needs(() => __cc.G.count <= 0, 6000, 'the countdown never ended'); await t.run(200); };
// everybody ready, in one room, without computer skaters
const PLAY = () => __cc.G.mode === 'battle' && __cc.G.count <= 0;

export default {
  ready: () => window.__cc && !document.querySelector('#title').hidden,
  start: async t => { await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); await t.needs(() => __cc.G.mode === 'lesson', 3000, 'a new player does not get the lesson first'); await t.press('#bSkip'); await t.fits('the list of spots'); await t.press('#lvGo'); await card(t); },
  playing: on,
  now: () => [...__cc.G.s.p.map(v => v.toFixed(2)), __cc.G.left],
  play: async t => { await t.run(500); if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 45, y, 500); await t.press('#tF'); } else { await t.key('ArrowRight', 500); await t.key('j', 60); } await t.run(1200); },
  pause: t => (t.touch ? t.press('#bPause') : t.key('Escape')), paused: () => __cc.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#pGo'),
  back: async t => { if (await t.eval(() => __cc.G.paused)) await t.press('#pGo'); },
  more: t => t.run(700),
  restart: async t => { await (t.touch ? t.press('#bPause') : t.key('Escape')); await t.press('#pRe'); await card(t); }, fresh: () => __cc.G.left > 119 && __cc.G.s.score === 0,
  toSave: async t => { await score(t, 700); await end(t); await t.fits('the end of a run'); },
  saves: ['skate:prog', 'skate:look', 'skate:last'], saved: () => [__cc.PROG.b, __cc.PROG.g, __cc.PROG.l, JSON.parse(localStorage['skate:look']).crew],

  rules: {
    'a flip scores when it lands, and a fall gives nothing': async t => {
      await run(t); await flip(t); const a = await t.eval(() => __cc.G.s.score); t.check(a > 0, 'a landed flip scored ' + a); t.same(+(await t.text('#score')).replace(/\D/g, ''), a, 'the score on screen');
      await t.key('j', 60); await t.needs(() => __cc.G.s.st === 'air' && __cc.G.s.combo, 2000, 'no second flip'); t.need(await t.until(() => { const s = __cc.G.s; if (s.st === 'air') { s.spin = Math.PI / 2; s.om = 0; } return s.st === 'bail'; }, 3000), 'landing with the board across does not end in a fall'); await t.run(2500); t.same(await t.eval(() => [__cc.G.s.score, !!__cc.G.s.combo]), [a, false], 'the score and the combo after a fall');
    },
    'two minutes end the run, and the best score is kept': async t => {
      await run(t); t.check(await t.eval(() => __cc.G.left) > 119, 'a run is not two minutes long'); await score(t, 4321); await end(t); t.same([await t.text('#eS'), await t.text('#eI')], ['4,321', 'Your best score here!'], 'the end of the first run'); await t.press('#eAgain'); await card(t); await t.run(200); await score(t, 1000); await end(t); t.same([await t.text('#eS'), await t.text('#eI')], ['1,000', 'Your best here: 4,321'], 'the end of a worse run');
      await t.load(true); await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); t.check(/Best score: 4,321/.test(await t.text('#lvBest')), 'the best after opening the game again: ' + await t.text('#lvBest'));
    },
    'score goals count in a run, not in free skate, and open the next spot': async t => {
      await t.eval(() => { __cc.PROG.g.school = [5, 6]; }); await run(t, '#lvFree'); const v = await t.eval(() => __cc.G.L.goals.findIndex(g => g.k === 'score')); await score(t, 1e6); await flip(t); t.check(!await t.eval(v => __cc.PROG.g.school.includes(v), v), 'a score in free skate counts as a goal'); await t.key('Escape'); await t.press('#pQuit'); await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); t.check(await t.eval(() => document.querySelector('#lvList [data-id]:nth-child(2)').disabled), 'the second spot is open with two goals');
      await t.press('#lvGo'); await card(t); await t.run(300); await score(t, 1e6); await flip(t); t.check(await t.eval(v => __cc.PROG.g.school.includes(v), v), 'a million points in a run is not a score goal'); await t.load(true); await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); t.check(await t.eval(() => !document.querySelector('#lvList [data-id]:nth-child(2)').disabled), 'three goals did not open the second spot');
    },
    'a battle goes to the higher score': async t => {
      for (const [me, bot, title] of [[9000, 100, 'You win!'], [100, 9000, 'You came 2 of 2']]) { if (me === 9000) await battle(t, 'score'); else { await t.press('#eAgain'); await card(t); await t.needs(() => __cc.G.count <= 0, 6000, 'no second battle'); } await t.eval(([me, bot]) => { __cc.G.s.score = me; __cc.G.bots[0].s.score = bot; __cc.G.bots[0].s.combo = null; }, [me, bot]); await end(t); t.same(await t.text('#eT'), title, `the results with ${me} against about ${bot}`); }
    },
    'trick duel: a miss is a letter, and four letters lose': async t => {
      await battle(t, 'slam'); const set = o => t.eval(o => { const d = __cc.G.duel.d; Object.assign(d, o, { end: __clk.now + (o.end || 0) }); __cc.G.dk = ''; }, o), d = f => t.eval(f);
      await set({ ph: 'copy', w: 'b0', tr: ['Kickflip'], ok: { b0: 1 }, L: { me: 0, b0: 3 }, end: 200 }); await t.run(600); t.same(await d(() => __cc.G.duel.d.L), { me: 1, b0: 3 }, 'letters after you did not copy it'); t.same(await t.text('#lb .me span:last-child'), 'S', 'your letters on screen');
      await set({ ph: 'set', w: 'me', tr: [], ok: {}, r: 5, end: 15000 }); await t.key('j', 60); await t.needs(() => __cc.G.duel.d.ph === 'copy', 4000, 'a flip on your turn is not the trick to copy'); t.check(/flip/i.test(await d(() => __cc.G.duel.d.tr[0])), 'the trick to copy is ' + await d(() => __cc.G.duel.d.tr[0])); await d(() => { __cc.G.duel.d.ok = { me: 1 }; __cc.G.duel.d.end = __clk.now + 50; }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the fourth letter does not end the duel'); t.same(await t.text('#eT'), 'You win!', 'the results');
    },
    'tricks linked by a balance multiply, and the same one again is worth less': async t => {
      await run(t); await flip(t); const one = await t.eval(() => __cc.G.s.score); await t.key('j', 60); await t.page.keyboard.down('ArrowDown'); await t.needs(() => __cc.G.s.st === 'ground' && __cc.G.s.man, 3000, 'holding Down as you land is no balance'); await t.run(300); await t.page.keyboard.up('ArrowDown'); await t.key('j', 60); await t.run(100);
      const c = await t.eval(() => { const c = __cc.G.s.combo; return c && { n: c.mult, base: Math.round(c.base), same: c.list.filter(e => e.n === c.list[0].n).map(e => e.p) }; }); t.need(c, 'the combo ended before the second flip'); t.same([c.n, c.same.length], [3, 2], 'the multiplier with a flip, a balance and the flip again, and flips in the combo'); t.check(c.same[1] > 0 && c.same[1] < c.same[0], 'the flip is worth ' + c.same[0] + ', and in the same combo again ' + c.same[1]);
      await t.needs(() => !__cc.G.s.combo && __cc.G.s.st === 'ground', 5000, 'the second flip never came down'); const got = await t.eval(() => __cc.G.s.score) - one; t.check(Math.abs(got - c.base * 3) <= 3 && got > one * 3, `three linked tricks with ${c.base} points give ${got}, one flip alone ${one}`);
    },
    'the five letters are a goal and score, once in a run': async t => {
      await run(t); const at = i => t.eval(i => { const q = __cc.G.B.w.pick.filter(q => q.k === 'L')[i], s = __cc.G.s; s.place(q.x, q.y, q.z, 0); Object.assign(s, { p: [q.x, q.y - 0.8, q.z], st: 'air' }); }, i).then(() => t.run(100)), sum = () => t.eval(() => [__cc.G.s.score, document.querySelectorAll('#let .on').length, __cc.PROG.g.school.includes(__cc.G.L.goals.findIndex(g => g.k === 'letters'))]);
      for (const i of [0, 1, 2, 3, 3]) await at(i); t.same(await sum(), [0, 4, false], 'score, letters on screen and the goal with four letters'); await at(4); const [n, on, goal] = await sum(); t.check(n >= 1000, 'all five letters score ' + n); t.same([on, goal], [5, true], 'letters on screen and the goal with all five'); await t.key('r', 50); await card(t); await t.run(100); t.same(await sum(), [0, 0, true], 'the same when you start the run over');
      for (const i of [0, 1, 2, 3, 4]) await at(i); t.same((await sum())[0], n, 'the letters again in the next run'); await t.load(true); await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); t.same(await t.eval(() => [...document.querySelectorAll('#lvGoals li')].map((e, i) => (e.className === 'd' ? __cc.CC.LEVELS[0].goals[i].k : '')).filter(Boolean)), ['letters'], 'the goals ticked off when the game is opened again');
    },
    'a trick in the air when the time is up still counts, if you land it': async t => {
      const late = async () => { await t.key('j', 60); await t.needs(() => __cc.G.s.st === 'air' && __cc.G.s.combo, 2000, 'no flip'); await t.eval(() => { __cc.G.left = .02; }); await t.run(200); t.check(await t.eval(() => !__cc.G.over && __cc.G.s.st === 'air'), 'the run is over with you still in the air'); }, done = () => t.needs(() => !document.querySelector('#end').hidden, 6000, 'you are down, the time is up and there are no results');
      await run(t); await late(); await done(); const s = await t.text('#eS'); t.check(+s.replace(/\D/g, '') > 0, 'the end card says ' + s + ' after landing it'); await t.press('#eAgain'); await card(t); await t.run(300); await late(); t.need(await t.until(() => { const s = __cc.G.s; if (s.st === 'air') { s.spin = Math.PI / 2; s.om = 0; } return s.st === 'bail'; }, 3000), 'landing with the board across does not end in a fall'); await done(); t.same(await t.text('#eS'), '0', 'the end card after falling on it');
    },
    'three goals open the second spot, with a best of its own, and a new skater who stays': { spec: { flags: { 'skate:prog': JSON.stringify({ g: { school: [4, 5, 6] }, b: { school: 4000 }, c: {}, l: 1 }) } }, test: async t => {
      const best = async i => { await t.press(`#lvList [data-id]:nth-child(${i})`); return +/: ([\d,]+)/.exec(await t.text('#lvBest'))[1].replace(/,/g, ''); }, crew = () => t.eval(() => [...document.querySelectorAll('#crList [data-id]')].map(b => [b.disabled, b.classList.contains('on')])), need = await t.eval(() => __cc.CG.CREW.map(c => c.need)), k = need.findIndex(n => n > 0 && n <= 3); t.need(k > 0, 'nobody to earn with three goals');
      await t.press('#gCrew'); t.same((await crew()).map(c => c[0]), need.map(n => n > 3), 'the skaters who are still shut'); await t.press(`#crList [data-id]:nth-child(${k + 1})`); await t.press('#crew [data-back]'); await t.press('#gPlay'); await t.key('Enter'); await t.needs(() => !document.querySelector('#levels').hidden, 2000, 'the new skater is not carried on with'); t.same(await t.eval(() => [...document.querySelectorAll('#lvList [data-id]')].map(b => b.disabled).slice(0, 3)), [false, false, true], 'which of the first three spots are still shut');
      t.same(await best(2), 0, 'the best at the second spot before the first run there'); await t.press('#lvGo'); await card(t); await t.run(300); t.same(await t.eval(() => __cc.G.L.id === __cc.CC.LEVELS[1].id), true, 'the run is at the second spot'); await score(t, 2500); await end(t); await t.press('#eBack'); t.same([await best(2), await best(1)], [2500, 4000], 'the best at the second spot and at the first'); await t.load(true); await t.press('#gCrew'); t.same((await crew()).findIndex(c => c[1]), k, 'the skater chosen when the game is opened again');
      await t.press('#crew [data-back]'); await t.press('#gPlay'); await t.key('Enter'); t.same([await best(2), await best(1)], [2500, 4000], 'the two bests when the game is opened again');
    } },
    'a pause stops the clock of a trick duel': async t => {
      await battle(t, 'slam'); const d = () => t.eval(() => { const d = __cc.G.duel.d; return [d.L.me, d.ph, Math.round(d.end - __clk.now)]; }); await t.eval(() => { Object.assign(__cc.G.duel.d, { ph: 'copy', w: 'b0', tr: ['Kickflip'], ok: { b0: 1 }, L: { me: 0, b0: 0 }, end: __clk.now + 9000 }); }); await t.run(500); const [, , a] = await d();
      await t.key('Escape'); await t.run(20000); await t.press('#pGo'); await t.run(300); const [n, ph, b] = await d(); t.check(n === 0 && ph === 'copy' && b > a - 1500 && b < a, `${a} ms were left to copy a trick; after a break of 20 s you have ${n} letter, and ${ph === 'copy' ? b + ' ms' : 'the turn is over'}`);
    },
    'a damaged save still opens, and keeps the rest': async t => {
      const set = v => t.eval(v => localStorage.setItem('skate:prog', JSON.stringify(v)), v), is = () => t.eval(() => { const P = __cc.PROG; return [P.g.school, P.b, P.c, P.l]; }), list = async () => { await t.press('#gPlay'); await t.press('#duo [data-i="0"]'); };
      await set({ g: null, b: { school: 4321 }, c: { school: 900 }, l: 1 }); await t.load(true); t.same(await is(), [[], { school: 4321 }, { school: 900 }, 1], 'no goals in the save'); await list(); t.check(/Best score: 4,321/.test(await t.text('#lvBest')), 'the best score shown: ' + await t.text('#lvBest'));
      await set({ g: { school: [0, 'x', null, 2] }, b: null, c: [], l: 1 }); await t.load(true); t.same(await is(), [[0, 2], {}, {}, 1], 'bad goals, no best scores and a list of combos'); await list();
      await set({ g: { school: [0, 1, 2] }, b: { school: 'x' }, c: { school: 900 }, l: 1 }); await t.load(true); t.same(await is(), [[0, 1, 2], {}, { school: 900 }, 1], 'a word for a best score');
      await set({ g: { school: [0, 1, 2] }, b: { school: 4321 }, c: { school: 900 }, l: 1 }); await t.load(true); t.same(await is(), [[0, 1, 2], { school: 4321 }, { school: 900 }, 1], 'a good save');
    },
  },
  online: {
    join: async (t, room) => { await skater(t, '#gOnline'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#onGo'); await t.needs(() => !document.querySelector('#onLobby').hidden, 12000, 'could not get into the room'); },
    players: () => (__cc.NET.refs ? 1 + [...__cc.G.others.keys()].filter(k => __cc.NET.live(k)).length : 0),
    then: async (a, b, both) => {
      await a.press('#hF [data-v="0"]'); await a.press('#onStart'); a.need(await both(12000, async () => await a.eval(PLAY) && await b.eval(PLAY)), 'the host started and there is no battle in both windows'); await both(1500); const p = await a.eval(() => __cc.G.s.p), q = await b.eval(() => { const o = [...__cc.G.others.values()][0]; return [o.ps.p, o.n]; });
      const d = q[0] ? Math.hypot(p[0] - q[0][0], p[2] - q[0][2]) : 99; a.check(d < 4, `the other window sees you ${d.toFixed(1)} m from where you are`); await a.eval(() => { __cc.G.s.score = 5000; }); a.need(await both(3000, () => b.eval(() => /tester01\s*5,000/.test(document.querySelector('#lb').textContent))), 'your score never reached the other window'); for (const t of [a, b]) await t.eval(() => { __cc.G.left = .05; });
      a.need(await both(12000, async () => await a.seen('#end') && await b.seen('#end')), 'the battle does not end in both windows'); a.same([await a.text('#eT'), await b.text('#eT')], ['You win!', 'You came 2 of 2'], 'the results in the two windows');
    },
  },
  breaks: [
    { name: 'the duel clock runs behind the pause', file: 'main.js', find: 'q.d.end += Math.max(', put: 'q.d.end += 0 * Math.max(', test: 'a pause stops the clock of a trick duel' },
    { name: 'a duel turn never runs out', file: 'main.js', find: ' - (live ? dt * 1000 : 0)); q.at = t;', put: '); q.at = t;', test: 'a pause stops the clock of a trick duel' },
    { name: 'landed tricks score nothing', file: 'core.js', find: 'this.score += total;', put: 'this.score += total * 0;', test: 'a flip scores when it lands, and a fall gives nothing' },
    { name: 'any run is the best', file: 'main.js', find: 'best = s.score > old;', put: 'best = true;', test: 'two minutes end the run, and the best score is kept' },
    { name: 'the clock stands still', file: 'main.js', find: 'G.left -= DT;', put: '', test: 'two minutes end the run, and the best score is kept' },
    { name: 'score goals count in free skate', file: 'main.js', find: "(g.k === 'score' && G.mode !== 'run') || ", put: '', test: 'score goals count in a run, not in free skate, and open the next spot' },
    { name: 'the lower score wins', file: 'main.js', find: 'else l.sort((a, b) => b.score - a.score); const me =', put: 'else l.sort((a, b) => a.score - b.score); const me =', test: 'a battle goes to the higher score' },
    { name: 'misses are free', file: 'bots.js', find: '{ d.L[i]++; d.miss.push(i); }', put: 'd.miss.push(i);', test: 'trick duel: a miss is a letter, and four letters lose' },
    { name: 'a combo only adds up', file: 'core.js', find: 'const total = Math.round(c.base) * Math.max(1, c.mult);', put: 'const total = Math.round(c.base);', test: 'tricks linked by a balance multiply, and the same one again is worth less' },
    { name: 'repeating a trick costs nothing', file: 'core.js', find: 'p: Math.round(pts * k)', put: 'p: Math.round(pts)', test: 'tricks linked by a balance multiply, and the same one again is worth less' },
    { name: 'the letters are no goal', file: 'main.js', find: 'goal((g) => g.k === \'letters\');', put: '', test: 'the five letters are a goal and score, once in a run' },
    { name: 'the letters score nothing', file: 'main.js', find: 's.score += 5000;', put: '', test: 'the five letters are a goal and score, once in a run' },
    { name: 'the time is up in mid-air', file: 'main.js', find: 'if (G.left <= 0 && (!s.combo ||', put: 'if (G.left <= 0 && (true ||', test: 'a trick in the air when the time is up still counts, if you land it' },
    { name: 'a fall gives the points anyway', file: 'core.js', find: 'const c = this.combo; this.combo = null; this.emit(\'bail\'', put: 'const c = this.combo; if (c) this.score += Math.round(c.base); this.combo = null; this.emit(\'bail\'', test: 'a trick in the air when the time is up still counts, if you land it' },
    { name: 'one best for all spots', file: 'main.js', find: '{ PROG.b[id] = s.score;', put: '{ PROG.b[id] = PROG.b.school = s.score;', test: 'three goals open the second spot, with a best of its own, and a new skater who stays' },
    { name: 'the chosen skater is forgotten', file: 'main.js', find: 'LOOK[k] = b.dataset.id; store.set(\'look\', LOOK);', put: 'LOOK[k] = b.dataset.id;', test: 'three goals open the second spot, with a best of its own, and a new skater who stays' },
    { name: 'every skater is open from the start', file: 'main.js', find: '`<button data-id="${o.id}" ${!open(o) ? \'disabled\' : \'\'}', put: '`<button data-id="${o.id}"', test: 'three goals open the second spot, with a best of its own, and a new skater who stays' },
    { name: 'the pause does not stop you', file: 'main.js', find: 'if (!NET.room) G.paused = true;', put: '' },
    { name: 'progress is not saved', file: 'main.js', find: "saveProg = () => store.set('prog', PROG);", put: 'saveProg = () => {};' },
    { name: 'a save with no goals in it stops the game', file: 'main.js', find: "if (!PROG[k] || typeof PROG[k] !== 'object' || Array.isArray(PROG[k])) PROG[k] = {};", put: '', test: 'a damaged save still opens, and keeps the rest' },
    { name: 'a list in the save is kept', file: 'main.js', find: " || Array.isArray(PROG[k])", put: '', test: 'a damaged save still opens, and keeps the rest' },
    { name: 'bad goals in the save are kept', file: 'main.js', find: ".filter((i) => Number.isInteger(i))", put: '', test: 'a damaged save still opens, and keeps the rest' },
    { name: 'a bad best score in the save is kept', file: 'main.js', find: "if (!(Number.isFinite(PROG[k][id]) && PROG[k][id] > 0)) delete", put: 'if (false) delete', test: 'a damaged save still opens, and keeps the rest' },
    { name: 'good scores are wiped with the bad save', file: 'main.js', find: "if (!(Number.isFinite(PROG[k][id]) && PROG[k][id] > 0)) delete", put: 'delete', test: 'a damaged save still opens, and keeps the rest' },
    { name: 'scores stay in one window', file: 'main.js', find: "score: o.sc, best: o.cb", put: 'score: 0, best: 0', test: 'online' },
  ],
};
