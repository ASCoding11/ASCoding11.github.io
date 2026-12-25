// Patchwork Tower
const G = (t, f, a) => t.eval(f, a), KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', fix: ' ' }, PAD = { left: 'l', right: 'r', up: 'u', down: 'd' };
const tap = async (t, k) => { await (!t.touch ? t.key(KEY[k], 40) : k === 'fix' ? t.press('#fix') : t.tapAt(...await t.mid(`#pad .${PAD[k]}`))); await t.run(330); };
const begin = async t => { await (t.touch ? t.press('#c') : t.key('Enter')); await t.needs(() => __pt.g.state === 'play', 1500, 'the floor never started'); };
// only these windows broken ([row, column, fixes]), and nothing falling unless a test asks
const quiet = (t, broken = [[0, 0, 1]]) => G(t, broken => { const g = __pt.g; g.win.forEach(r => r.fill(0)); broken.forEach(([r, c, n]) => { g.win[r][c] = n; }); g.winDirty = true; g.garg.mode = 'wait'; g.garg.t = 99; g.cocoaT = g.batT = 99; g.bricks = []; g.bats = []; }, broken);
const kick = t => G(t, () => { const g = __pt.g, p = g.p; p.inv = 0; p.c = p.fc = 2; p.r = p.fr = 0; g.garg.tc = 2; g.garg.x = __pt.cx(2); g.garg.mode = 'stomp'; g.garg.t = 0.1; }), has = t => G(t, () => [__pt.g.score, __pt.g.lives]);
const die = async t => { await quiet(t); await G(t, () => { __pt.g.lives = 1; }); await kick(t); await t.needs(() => __pt.g.state === 'over', 4000, 'the game never ended'); await t.run(900); };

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
  },
  breaks: [
    { name: 'dark windows take one fix', find: 'now=p.fixAll?0:was-1', put: 'now=0', test: 'a cracked window takes one fix, a dark one two, and planters and shutters block the way' },
    { name: 'the pad does nothing', find: 'pad.addEventListener(\'pointerdown\',e=>{e.preventDefault();if(padId!==null)return;', put: "pad.addEventListener('pointerdown',e=>{return;", test: 'a cracked window takes one fix, a dark one two, and planters and shutters block the way', size: 'phone' },
    { name: 'the time left pays nothing', find: 'g.bonus=Math.floor(g.timeLeft)*10+500;', put: 'g.bonus=500;', test: 'the last window ends the floor, pays for the time left and opens the next' },
    { name: 'bricks are harmless', find: 'if(Math.abs(b.x-p.x)<9&&Math.abs(b.y-(p.y-11))<12)hurt(g);', put: '', test: 'a brick costs one of three lives, and the last one ends the game' },
    { name: 'the best is not kept', find: "store.set('patchwork-best',String(best))", put: '0', test: 'a brick costs one of three lives, and the last one ends the game' },
    { name: 'cocoa does nothing', find: 'p.inv=6;p.gold=4;', put: '', test: 'cocoa keeps you safe and mends a dark window in one go' },
    { name: 'the pause does not stop the floor', find: 'paused=v;$(\'bPause\')', put: "paused=v&&0;$('bPause')" },
  ],
};
