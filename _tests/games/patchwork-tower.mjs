// Patchwork Tower
const G = (t, f, a) => t.eval(f, a), KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', fix: ' ' }, PAD = { left: 'l', right: 'r', up: 'u', down: 'd' };
const tap = async (t, k) => { await (!t.touch ? t.key(KEY[k], 40) : k === 'fix' ? t.press('#fix') : t.tapAt(...await t.mid(`#pad .${PAD[k]}`))); await t.run(330); };
const begin = async t => { await (t.touch ? t.press('#c') : t.key('Enter')); await t.needs(() => __pt.g.state === 'play', 1500, 'the floor never started'); };
// only these windows broken ([row, column, fixes]), and nothing falling unless a test asks
const quiet = (t, broken = [[0, 0, 1]]) => G(t, broken => { const g = __pt.g; g.win.forEach(r => r.fill(0)); broken.forEach(([r, c, n]) => { g.win[r][c] = n; }); g.winDirty = true; g.garg.mode = 'wait'; g.garg.t = 99; g.cocoaT = g.batT = 99; g.bricks = []; g.bats = []; }, broken);
const kick = t => G(t, () => { const g = __pt.g, p = g.p; p.inv = 0; p.c = p.fc = 2; p.r = p.fr = 0; g.garg.tc = 2; g.garg.x = __pt.cx(2); g.garg.mode = 'stomp'; g.garg.t = 0.1; }), has = t => G(t, () => [__pt.g.score, __pt.g.lives]);
const die = async t => { await quiet(t); await G(t, () => { __pt.g.lives = 1; }); await kick(t); await t.needs(() => __pt.g.state === 'over', 4000, 'the game never ended'); await t.run(900); };
// a floor ended with one fix, the next one there; how many windows are broken, how much is in the way, and how far a brick falls in 300 ms
const next = async t => { const [n, r, c] = await G(t, () => { const g = __pt.g; return [g.level, g.p.r, g.p.c]; }); await quiet(t, [[r, c, 1]]); await G(t, () => { __pt.g.p.inv = 99; }); await tap(t, 'fix'); await t.needs(n => __pt.g.state === 'play' && __pt.g.level === n + 1, 5000, `floor ${n + 1} never came`, n); };
const floor = async t => { const [broken, blocked] = await G(t, () => { const g = __pt.g, n = l => l.flat().filter(Boolean).length; g.p.inv = 99; g.bricks = []; g.garg.tc = 0; g.garg.mode = 'stomp'; g.garg.t = 0.01; return [n(g.win), n(g.blockV) + n(g.blockH)]; }), y = () => G(t, () => __pt.g.bricks[0].y); await t.run(100); const from = await y(); await t.run(300); return { broken, blocked, fall: await y() - from }; };
// the gargoyle's next kick as a player sees it: the columns with a red arrow under the roof while it winds up, and the ones where bricks then fall
const kicks = async t => {
  await G(t, () => { const g = __pt.g; g.bricks = []; g.garg.mode = 'wait'; g.garg.t = 0.05; window.__red = {}; }); await t.needs(() => __pt.g.garg.mode === 'stomp', 6000, 'the gargoyle never wound up');
  await t.needs(() => { const c = document.querySelector('#c'), k = c.width / 240; for (let i = 0; i < 5; i++) { const [r, g, b] = c.getContext('2d').getImageData(__pt.cx(i) * k, 67.5 * k, 1, 1).data; if (r > 240 && g < 110 && b < 90) __red[i] = 1; } return __pt.g.garg.mode === 'wait'; }, 2000, 'the gargoyle never kicked');
  await t.run(250); return G(t, () => { __pt.g.garg.t = 99; return [Object.keys(__red).map(Number), __pt.g.bricks.map(b => Math.round((b.x - __pt.cx(0)) / 40)).sort()]; });
};
const walk = async (t, c) => { for (let i = 0; i < 5; i++) { const at = await G(t, () => __pt.g.p.c); if (at === c) return; await tap(t, at < c ? 'right' : 'left'); } };
const HARDER = 'every floor is harder than the last, and no window is ever walled in', ARROW = 'a red arrow shows where a brick will fall, and one step aside is enough', BATS = 'from the second floor bats cross a row: an arrow first, and only that row is in danger', KEYS = 'a press during a fix is not lost, and a held arrow goes on to the edge';
const COCOA = 'cocoa comes by itself, goes away if nobody takes it, and wears off', TIME = 'when the minute is over the floor goes on and still pays for finishing it', TOP = 'the gargoyle rests shorter on higher floors, and from floor 12 on nothing gets faster', LOOK = 'a look from the wardrobe is still on after opening the game again', LEAVE = 'a new best is kept when you leave before the game ends', TAB = 'a better score from another tab is not written over';
// a brick just over Rivet; the lives after it
const brick = async t => { await G(t, () => { const g = __pt.g; g.bricks.push({ x: g.p.x, y: g.p.y - 30, oy: g.p.y - 30, v: 76 }); }); await t.run(500); return (await has(t))[1]; };
// how fast everything is on this floor, come to from the one before: the gargoyle's walk, its rest after a kick, a brick and a bat
const speeds = async (t, n) => {
  if (n > 1) { await G(t, n => { __pt.g.level = n - 1; }, n); await next(t); } await quiet(t); await G(t, () => { const g = __pt.g; g.p.inv = 99; g.garg.x = __pt.cx(0); g.garg.tc = 4; g.garg.mode = 'walk'; }); const x = () => G(t, () => __pt.g.garg.x), a = await x(); await t.run(300); const walk = await x() - a;
  await G(t, () => { const g = __pt.g; g.batT = 0.01; g.garg.mode = 'stomp'; g.garg.t = 0.01; }); await t.run(50); const [rest, y, b] = await G(t, () => { const g = __pt.g; return [g.garg.mode === 'wait' && g.garg.t, g.bricks[0].y, g.bats[0] ? g.bats[0].v : 0]; }); await t.run(200); return { walk, rest, fall: await G(t, () => __pt.g.bricks[0].y) - y, bat: b };
};

export default {
  ready: () => window.__pt && __pt.g.state === 'title',
  start: begin,
  playing: () => /play|clear/.test(__pt.g.state) && !__pt.paused, now: () => { const g = __pt.g; return [g.tick.toFixed(2), g.p.x.toFixed(1), g.p.y.toFixed(1), g.garg.x.toFixed(1), g.score]; },
  play: async t => { for (const k of ['fix', 'left', 'fix', 'up', 'fix', 'right', 'fix', 'fix']) await tap(t, k); },
  pause: t => (t.touch ? t.press('#bPause') : t.key('p')), paused: () => __pt.paused, resume: t => (t.touch ? t.press('#bPause') : t.key('p')),
  more: async t => { await tap(t, 'down'); await tap(t, 'left'); },
  // there is no restart button: the last life ends the game, and a press starts the next one
  restart: async t => { await die(t); await begin(t); }, fresh: () => { const g = __pt.g; return g.score === 0 && g.lives === 3 && g.level === 1; },
  toSave: async t => { await quiet(t, [[3, 2, 1], [0, 0, 1]]); await tap(t, 'fix'); await (t.touch ? t.press('#bMute') : t.key('m')); await die(t); },
  saves: ['patchwork-best', 'patchwork-mute'], saved: () => [__pt.best, localStorage['patchwork-mute'], document.querySelector('#bMute').textContent],

  rules: {
    'a cracked window takes one fix, a dark one two, and planters and shutters block the way': { sizes: ['computer', 'phone'], test: async t => {
      await begin(t); await quiet(t, [[3, 2, 1], [3, 1, 2], [0, 0, 1]]); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.win[3][2], __pt.g.score]), [0, 100], 'the cracked window and points after one fix'); await tap(t, 'fix'); t.same(await G(t, () => __pt.g.score), 100, 'points after fixing it again'); await tap(t, 'left'); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.p.c, __pt.g.win[3][1], __pt.g.score]), [1, 1, 200], 'the column, the dark window and points after one fix'); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.win[3][1], __pt.g.score]), [0, 300], 'after two');
      const at = () => G(t, () => [__pt.g.p.r, __pt.g.p.c]); await G(t, () => { const g = __pt.g; g.blockH[3][0] = true; g.blockV[2][1] = true; g.winDirty = true; }); await tap(t, 'left'); await tap(t, 'up'); t.same(await at(), [3, 1], 'where Rivet is after trying a shutter and a planter'); await tap(t, 'right'); await tap(t, 'up'); t.same(await at(), [2, 2], 'and after going round');
    } },
    'the last window ends the floor, pays for the time left and opens the next': async t => {
      await begin(t); await quiet(t, [[3, 2, 1]]); await G(t, () => { __pt.g.timeLeft = 30.9; }); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.state, __pt.g.score]), ['clear', 900], 'the floor, and points: 100, 500 and 10 for each of 30 seconds'); t.same(await t.eval(() => localStorage['patchwork-best']), '900', 'the best kept'); await t.needs(() => __pt.g.state === 'play', 4000, 'the next floor never came'); t.same(await G(t, () => [__pt.g.level, __pt.g.lives, __pt.g.win.flat().filter(Boolean).length, Math.ceil(__pt.g.timeLeft)]), [2, 3, 11, 60], 'the floor, lives, broken windows and seconds');
    },
    'a brick costs one of three lives, and the last one ends the game': async t => {
      await begin(t); await quiet(t, [[3, 2, 1], [0, 0, 1]]); await tap(t, 'fix'); await kick(t); await t.needs(() => __pt.g.lives === 2, 3000, 'the brick did nothing'); await t.run(1200); t.same(await G(t, () => [__pt.g.p.r, __pt.g.p.c, __pt.g.state]), [3, 2, 'play'], 'where Rivet starts again'); await G(t, () => { const g = __pt.g; g.bricks.push({ x: g.p.x, y: g.p.y - 30, oy: g.p.y - 30, v: 76 }); }); await t.run(600); t.same(await has(t), [100, 2], 'points and lives after a brick while Rivet still blinks');
      await die(t); t.same(await G(t, () => [__pt.g.lives, __pt.best]), [0, 100], 'lives and the best'); await begin(t); t.same(await has(t), [0, 3], 'points and lives in the next game'); await t.load(true); t.same(await G(t, () => __pt.best), 100, 'the best after opening the game again');
    },
    'cocoa keeps you safe and mends a dark window in one go': async t => {
      await begin(t); await quiet(t, [[3, 1, 2], [0, 0, 1]]); await G(t, () => { __pt.g.cocoa = { r: 3, c: 1, t: 7 }; __pt.g.p.inv = 0; }); await tap(t, 'left'); t.same(await has(t), [300, 3], 'points and lives after the cocoa'); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.win[3][1], __pt.g.score]), [0, 500], 'the dark window and points after one fix'); await G(t, () => { const g = __pt.g; g.bricks.push({ x: g.p.x, y: g.p.y - 30, oy: g.p.y - 30, v: 76 }); }); await t.run(600); t.same((await has(t))[1], 3, 'lives after a brick with cocoa');
    },
    [HARDER]: async t => {
      await begin(t); let was = await floor(t); t.same(was.blocked, 0, 'planters and shutters on the first floor'); for (let n = 2; n < 9; n++) { await next(t); const now = await floor(t); t.check(now.broken > was.broken || now.broken === 20, `floor ${n} has ${now.broken} broken windows, the one before ${was.broken}`); t.same(now.blocked, Math.min(4, n - 1), `planters and shutters on floor ${n}`); t.check(now.fall > was.fall + 1, `bricks fall no faster on floor ${n} than before`); was = now; } t.same(was.broken, 20, 'broken windows on floor 8');
      // a few hundred more towers: from the first window you can walk to every other one
      t.same(await G(t, () => { const bad = []; for (let seed = 1; seed <= 400; seed++) { const g = __pt.create(seed); g.level = 6; g.state = 'clear'; g.msgT = 0; __pt.step(g, __pt.STEP); const seen = { '0,0': 1 }, todo = [[0, 0]]; while (todo.length) { const [r, c] = todo.pop(); for (const [y, x, shut] of [[r + 1, c, g.blockV[r][c]], [r - 1, c, r && g.blockV[r - 1][c]], [r, c + 1, g.blockH[r][c]], [r, c - 1, c && g.blockH[r][c - 1]]]) if (y >= 0 && y < 4 && x >= 0 && x < 5 && !shut && !seen[y + ',' + x]) { seen[y + ',' + x] = 1; todo.push([y, x]); } } if (Object.keys(seen).length < 20 || g.level !== 7) bad.push(seed); } return bad; }), [], 'towers with a window nobody can get to');
    },
    [ARROW]: async t => {
      await begin(t); await quiet(t); await t.run(1600); let [red, fell] = await kicks(t); t.same([red.length, fell], [1, red], 'one arrow on the first floor, and the column where the brick falls'); await walk(t, red[0]); await t.needs(() => __pt.g.lives === 2, 3000, 'the brick did nothing to Rivet in the column with the arrow'); await t.run(3200);
      [red, fell] = await kicks(t); await walk(t, red[0]); await walk(t, red[0] + (red[0] < 4 ? 1 : -1)); await t.needs(() => !__pt.g.bricks.length, 4000, 'the brick never came down'); t.same((await has(t))[1], 2, 'lives after stepping one column aside');
      for (let i = 0; i < 2; i++) await next(t); await quiet(t); let two = 0; for (let i = 0; i < 25 && two < 2; i++) { await G(t, () => { __pt.g.p.inv = 99; }); [red, fell] = await kicks(t); t.same(fell, red, `floor 3, kick ${i + 1}: the columns where bricks fall, against the arrows`); if (red.length === 2) { two++; t.same(red[1] - red[0], 1, 'how far apart the two are'); } } t.check(two, 'never a second brick on floor 3');
    },
    [BATS]: async t => {
      const come = () => G(t, () => { __pt.g.batT = 0.01; }), bat = () => G(t, () => { const b = __pt.g.bats[0]; return b && { r: b.r, x: b.x }; }); await begin(t); await quiet(t); await come(); await t.run(3000); t.same(await G(t, () => __pt.g.bats.length), 0, 'bats on the first floor');
      const clear = async () => { await quiet(t); await G(t, () => { const g = __pt.g; g.blockV.forEach(r => r.fill(false)); g.blockH.forEach(r => r.fill(false)); }); }, row = async r => { for (let i = 0; i < 4; i++) { const at = await G(t, () => __pt.g.p.r); if (at === r) return; await tap(t, at < r ? 'down' : 'up'); } };
      await next(t); for (const hit of [false, true]) { await clear(); await come(); await t.run(700); const b = await bat(); t.need(b, 'no bat on the second floor'); await G(t, () => { __pt.g.batT = 99; }); t.check(b.x < 0 || b.x > 240, 'the bat is there before its arrow has been'); await row(hit ? b.r : b.r ? b.r - 1 : 1); await G(t, () => { __pt.g.p.inv = 0; }); await t.needs(() => __pt.g.lives < 3 || !__pt.g.bats.length, 8000, 'the bat never crossed'); t.same((await has(t))[1], hit ? 2 : 3, hit ? 'lives after a bat in Rivet’s row' : 'lives after a bat in the row beside'); }
    },
    [KEYS]: async t => {
      const at = () => G(t, () => [__pt.g.p.r, __pt.g.p.c]); await begin(t); await quiet(t, [[3, 2, 1], [3, 3, 1], [0, 0, 1]]); await G(t, () => { const g = __pt.g; g.blockV.forEach(r => r.fill(false)); g.blockH.forEach(r => r.fill(false)); });
      await t.key('Space', 34); await t.key('ArrowRight', 34); t.same([await at(), await G(t, () => __pt.g.score)], [[3, 2], 0], 'where Rivet is, and points, while he still mends'); await t.run(500); t.same([await at(), await G(t, () => __pt.g.score)], [[3, 3], 100], 'where he is, and points, after that');
      await t.key('ArrowLeft', 1600); t.same(await at(), [3, 0], 'where a held arrow takes him'); await t.run(300); await t.key('ArrowUp', 150); await t.run(600); t.same(await at(), [2, 0], 'and a short press');
    },
    [COCOA]: async t => {
      await begin(t); await quiet(t, [[3, 2, 2], [0, 0, 1]]); await G(t, () => { __pt.g.cocoaT = 0.05; }); await t.run(200); const at = await G(t, () => __pt.g.cocoa && [__pt.g.cocoa.r, __pt.g.cocoa.c]); t.need(at, 'no cocoa came'); t.check(at.join() !== '3,2', 'the cocoa came where Rivet stands'); await t.run(5000); t.check(await G(t, () => !!__pt.g.cocoa), 'the cocoa was gone after five seconds'); await t.needs(() => !__pt.g.cocoa, 4000, 'the cocoa never went away'); t.same(await has(t), [0, 3], 'points and lives without taking it');
      await G(t, () => { const g = __pt.g; g.cocoaT = 99; g.p.inv = 0; g.cocoa = { r: 3, c: 2, t: 7 }; }); await t.run(4300); const [from] = await has(t); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.win[3][2], __pt.g.score]), [1, from + 100], 'the dark window and points after one fix, more than four seconds after the cocoa'); t.same(await brick(t), 3, 'lives after a brick five seconds after the cocoa'); await t.run(1200); t.same(await brick(t), 2, 'lives after a brick more than six seconds after it');
    },
    [TIME]: async t => {
      await begin(t); await quiet(t, [[3, 2, 1], [3, 1, 1]]); await G(t, () => { __pt.g.timeLeft = 0.3; }); await t.run(3000); t.same(await G(t, () => [__pt.g.state, __pt.g.lives, __pt.g.score]), ['play', 3, 0], 'the floor, lives and points when the minute has been over for some seconds'); await tap(t, 'fix'); await tap(t, 'left'); await tap(t, 'fix'); t.same(await G(t, () => [__pt.g.state, __pt.g.score]), ['clear', 700], 'the floor, and points: two windows and 500'); await t.needs(() => __pt.g.state === 'play' && __pt.g.level === 2, 4000, 'the next floor never came');
    },
    [TOP]: async t => {
      await begin(t); const s = {}; for (const n of [1, 4, 8, 11, 12, 20]) s[n] = await speeds(t, n); t.check(s[1].rest > s[4].rest + .1 && s[4].rest > s[8].rest + .1, `the rest between kicks on floors 1, 4 and 8: ${[1, 4, 8].map(n => s[n].rest.toFixed(2)).join(', ')} seconds`);
      for (const k of ['walk', 'fall', 'bat']) { t.check(s[12][k] > s[11][k] + .5, `${k}: no faster on floor 12 (${s[12][k].toFixed(1)}) than on 11 (${s[11][k].toFixed(1)})`); t.check(Math.abs(s[20][k] - s[12][k]) < .5, `${k}: ${s[12][k].toFixed(1)} on floor 12 and ${s[20][k].toFixed(1)} on floor 20`); } t.check(Math.abs(s[20].rest - s[12].rest) < .02, `the rest between kicks is ${s[12].rest.toFixed(2)} seconds on floor 12 and ${s[20].rest.toFixed(2)} on floor 20`);
    },
    [LOOK]: { spec: { query: '?wardrobe=1' }, test: async t => {
      const open = async () => { await t.press('#bWr'); await t.press('#ptWrTabs button:nth-child(2)'); return t.text('#ptWrName'); }, none = await open(); await t.press('#ptWrGrid .it:nth-child(3)'); const hat = await t.text('#ptWrName'); t.check(hat && hat !== none, `the hat chosen is called “${hat}”, no hat “${none}”`); await t.press('#ptWrDone');
      await t.load(true); t.same(await open(), hat, 'the hat after opening the game again'); t.same(await t.eval(() => document.querySelector('#ptWrGrid .it[aria-pressed=true] span').textContent), hat, 'the hat marked in the list'); await t.press('#ptWrDone'); await begin(t);
    } },
    [LEAVE]: async t => {
      const kept = () => t.eval(() => localStorage['patchwork-best']), fix = async n => { await begin(t); await quiet(t, [[3, 2, 2], [3, 1, 2], [0, 0, 1]]); await tap(t, 'fix'); if (n > 1) await tap(t, 'fix'); t.need((await has(t))[0] === n * 100, `points after ${n} on the windows`); };
      await fix(1); await t.key('p'); t.need(await G(t, () => __pt.paused), 'it did not pause'); await t.load(true); t.same(await G(t, () => __pt.best), 100, 'the best after leaving in the pause with 100 points');
      await fix(2); await t.eval(() => __clk.away(true)); t.same(await kept(), '200', 'the best kept while the page is put away'); await t.eval(() => __clk.away(false)); await t.key('p'); await t.run(200); t.same([await G(t, () => [__pt.g.state, __pt.paused]), await has(t)], [['play', false], [200, 3]], 'the game, its pause, points and lives after coming back');
      await die(t); t.same(await kept(), '200', 'the best after that game ended'); await t.load(true); await fix(1); await t.load(true); t.same(await G(t, () => __pt.best), 200, 'the best after leaving with less');
    },
    [TAB]: async t => { await begin(t); await quiet(t, [[3, 2, 1], [0, 0, 1]]); await tap(t, 'fix'); await t.eval(() => { localStorage['patchwork-best'] = '9000'; }); await t.load(true); t.same(await G(t, () => __pt.best), 9000, 'the best, with 9000 saved in another tab and 100 here'); },
  },
  breaks: [
    { name: 'dark windows take one fix', find: 'now=p.fixAll?0:was-1', put: 'now=0', test: 'a cracked window takes one fix, a dark one two, and planters and shutters block the way' },
    { name: 'the pad does nothing', find: 'pad.addEventListener(\'pointerdown\',e=>{e.preventDefault();if(padId!==null)return;', put: "pad.addEventListener('pointerdown',e=>{return;", test: 'a cracked window takes one fix, a dark one two, and planters and shutters block the way', size: 'phone' },
    { name: 'the time left pays nothing', find: 'g.bonus=Math.floor(g.timeLeft)*10+500;', put: 'g.bonus=500;', test: 'the last window ends the floor, pays for the time left and opens the next' },
    { name: 'bricks are harmless', find: 'if(Math.abs(b.x-p.x)<9&&Math.abs(b.y-(p.y-11))<12)hurt(g);', put: '', test: 'a brick costs one of three lives, and the last one ends the game' },
    { name: 'the best is not kept', find: "store.set('patchwork-best',String(best))", put: '0', test: 'a brick costs one of three lives, and the last one ends the game' },
    { name: 'closing the page loses the best', find: "addEventListener('pagehide',keepBest);", put: '', test: LEAVE },
    { name: 'putting the page away loses the best', find: 'setPaused(true);keepBest()}', put: 'setPaused(true)}', test: LEAVE },
    { name: 'leaving with less takes the best away', find: 'if(G.score>best){', put: 'if(true){', test: LEAVE },
    { name: 'the best of another tab is written over', find: "best=Math.max(best,+store.get('patchwork-best',0)||0);", put: '', test: TAB },
    { name: 'cocoa does nothing', find: 'p.inv=6;p.gold=4;', put: '', test: 'cocoa keeps you safe and mends a dark window in one go' },
    { name: 'every floor is as broken as the first', find: 'Math.min(ROWS*COLS,7+L*2)', put: '9', test: HARDER },
    { name: 'a window can be walled in', find: '}while(!reachable(g)&&++tries<200);\n  if(!reachable(g))', put: '}while(false);\n  if(false)', test: HARDER },
    { name: 'the second brick comes without an arrow', find: 'for(const c of [ga.tc,ga.extra])', put: 'for(const c of [ga.tc])', test: ARROW },
    { name: 'a brick is as wide as two columns', find: 'if(Math.abs(b.x-p.x)<9&&Math.abs(b.y', put: 'if(Math.abs(b.x-p.x)<49&&Math.abs(b.y', test: ARROW },
    { name: 'a bat hits every row', find: '&&Math.abs(fy(b.r)-p.y)<8)', put: ')', test: BATS },
    { name: 'bats come without an arrow', find: 'v:38+L*5,w:BAT_WARN', put: 'v:38+L*5,w:0', test: BATS },
    { name: 'a press during a fix is lost', find: 'p.buf=k;p.bufT=BUF;return}', put: 'return}', test: KEYS },
    { name: 'a held arrow hops once', find: 'if(k&&g.held[k]>=REPEAT&&p.rest<=0)', put: "if(k==='fix'&&g.held[k]>=REPEAT&&p.rest<=0)", test: KEYS },
    { name: 'cocoa never comes', find: 'g.cocoa={r:r,c:c,t:7}', put: 'g.cocoaT=9', test: COCOA },
    { name: 'cocoa waits for ever', find: 'else if(g.cocoa.t<=0){g.cocoa=null;', put: 'else if(false){', test: COCOA },
    { name: 'one-tap repairs never wear off', find: 'if(p.gold>0)p.gold-=dt;', put: '', test: COCOA },
    { name: 'cocoa keeps Rivet safe for good', find: 'if(p.inv>0)p.inv-=dt;', put: '', test: COCOA },
    { name: 'the minute over ends the game', find: 'g.timeLeft=Math.max(0,g.timeLeft-dt);', put: "g.timeLeft=Math.max(0,g.timeLeft-dt);if(!g.timeLeft){g.state='over';g.ev.push('over');return}", test: TIME },
    { name: 'a late floor takes points away', find: 'g.timeLeft=Math.max(0,g.timeLeft-dt);', put: 'g.timeLeft-=dt;', test: TIME },
    { name: 'high floors get ever faster', find: 'L=Math.min(g.level,TOP_LEVEL)', put: 'L=g.level', test: TOP },
    { name: 'the gargoyle rests as long on every floor', find: 'Math.max(0.35,1.5-L*0.13)', put: '1.3', test: TOP },
    { name: 'a look is not saved', file: 'wardrobe.js', find: "store.set('patchwork-look', JSON.stringify(worn))", put: '0', test: LOOK },
    { name: 'the pause does not stop the floor', find: 'paused=v;$(\'bPause\')', put: "paused=v&&0;$('bPause')" },
  ],
};
