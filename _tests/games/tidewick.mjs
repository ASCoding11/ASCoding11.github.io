// Tidewick
const hold = async (t, act, ms) => { if (!t.touch) return t.key({ left: 'ArrowLeft', right: 'ArrowRight', jump: 'x', run: 'z' }[act], ms); const [x, y] = await t.mid(act === 'jump' || act === 'run' ? `.ab.${act}` : `#pad [data-act=${act}]`); await t.finger('touchStart', [[x, y]]); await t.run(ms); await t.finger('touchEnd'); };
const G = (t, f, a) => t.eval(f, a), begin = async t => { await (t.touch ? t.press('#screen') : t.key('Enter')); await t.needs(() => __tw.game.mode === 'play', 4000, 'the stage never started'); };
// stands Pip on this row of the map; with nobody else around unless they are asked for
const stand = (t, tx, row = 13, dx = 2) => G(t, ([tx, row, dx]) => { const g = __tw.game, p = g.player; p.place(tx * 16 + dx, row * 16, p.power); p.vx = p.vy = 0; p.onGround = true; g.cam.x = Math.max(0, tx * 16 - 100); }, [tx, row, dx]);
const quiet = t => G(t, () => { __tw.game.scene.enemies = []; }), foe = (t, dx) => G(t, dx => { const g = __tw.game, p = g.player, e = __tw.spare; e.dead = false; e.state = 'walk'; e.active = true; e.x = p.x + dx; e.y = 13 * 16 - e.h; e.vx = dx > 0 ? -0.5 : 0.5; g.scene.enemies = [e]; }, dx), keep = t => G(t, () => { __tw.spare = __tw.game.scene.enemies.find(e => e.kind === 'bilge'); });
const has = t => G(t, () => { const g = __tw.game; return [g.score, g.buttons, g.lives]; });

export default {
  ready: () => window.__tw && __tw.game.mode === 'title',
  start: begin,
  playing: () => __tw.game.mode === 'play' && !__tw.game.paused, now: () => { const g = __tw.game; return [g.frame, g.player.x.toFixed(2), g.player.y.toFixed(2), g.time]; },
  play: async t => { await hold(t, 'right', 900); await hold(t, 'jump', 300); await t.run(500); await hold(t, 'left', 400); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => __tw.game.paused, resume: t => (t.touch ? t.press('#tPause') : t.key('Escape')),
  more: t => hold(t, 'right', 300),
  // there is no restart button: the last life ends the game, and the title card starts the next one
  restart: async t => { await G(t, () => { __tw.game.lives = 1; }); await stand(t, 73, 15); await t.needs(() => __tw.game.mode === 'gameover', 6000, 'the game never ended'); await t.run(1200); await (t.touch ? t.press('#screen') : t.key('Enter')); if (await G(t, () => __tw.game.mode === 'gameover')) await t.needs(() => __tw.game.mode === 'title', 6000, 'the title never came back'); await begin(t); },
  fresh: () => { const g = __tw.game; return g.score === 0 && g.lives === 3 && g.stage === 0 && g.player.x < 60; },
  toSave: async t => { await quiet(t); await stand(t, 18); await hold(t, 'jump', 400); await t.run(600); await G(t, () => { __tw.game.lives = 1; }); await stand(t, 73, 15); await t.needs(() => __tw.game.mode === 'gameover', 6000, 'the game never ended'); await (t.touch ? t.press('#tMute') : t.key('m')); },
  saves: ['tidewick:hi', 'tidewick:mute'], saved: () => [__tw.game.hi, localStorage['tidewick:mute'], __tw.audio.muted],

  rules: {
    'a crate gives a button once, and stomps in a row pay more': { sizes: ['computer', 'phone'], test: async t => {
      if (t.touch) t.check(await t.eval(() => [...document.querySelectorAll('#pad, .ab, .tt')].every(e => { const b = e.getBoundingClientRect(); return b.width > 30 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; })), 'a touch button is outside the screen');
      await begin(t); await keep(t); await quiet(t); await stand(t, 18); await hold(t, 'jump', 400); await t.run(500); t.same(await has(t), [200, 1, 3], 'points, buttons and lives after hitting a crate'); await hold(t, 'jump', 400); await t.run(500); t.same(await has(t), [200, 1, 3], 'after hitting it again');
      await stand(t, 22); await G(t, () => { const g = __tw.game, p = g.player, e = __tw.spare, f = { ...e }; p.y -= 60; p.onGround = false; p.vy = 0; Object.assign(e, { x: p.x, y: 13 * 16 - e.h, vx: 0.01, active: true }); Object.assign(f, { x: p.x + 2, y: 13 * 16 - 34, vx: 0.01, active: true }); g.scene.enemies = [f, e]; }); await t.run(1300); t.same(await G(t, () => [__tw.game.score, __tw.game.lives, __tw.game.mode]), [500, 3, 'play'], 'points after two stomps without landing (100 and 200)');
    } },
    'water, a touch and the clock each cost a life, and the best score is kept': async t => {
      await begin(t); await keep(t); await quiet(t); await stand(t, 18); await hold(t, 'jump', 400); await t.run(500); await stand(t, 72); await hold(t, 'right', 900); await t.needs(() => __tw.game.mode === 'intro', 5000, 'the water cost nothing'); t.same(await has(t), [200, 1, 2], 'points, buttons and lives after the water'); await t.needs(() => __tw.game.mode === 'play', 4000, 'the stage never started again'); t.same(await G(t, () => __tw.game.player.x < 60), true, 'whether Pip starts at the beginning');
      await foe(t, 40); await t.needs(() => __tw.game.mode === 'intro', 6000, 'the puddle walked through Pip'); t.same((await has(t))[2], 1, 'lives after a touch'); await t.needs(() => __tw.game.mode === 'play', 4000, 'the stage never started again'); await quiet(t); await G(t, () => { __tw.game.time = 1; }); await t.needs(() => __tw.game.mode === 'gameover', 5000, 'the clock ran out and nothing happened'); t.same(await t.eval(() => localStorage['tidewick:hi']), '200', 'the best score kept'); await t.load(true); t.same(await G(t, () => __tw.game.hi), 200, 'the best score after opening the game again');
    },
    'bread makes Pip big, and then a touch only makes him small': async t => {
      await begin(t); await keep(t); await quiet(t); await stand(t, 28); await hold(t, 'jump', 400); await t.needs(() => __tw.game.scene.items.length && __tw.game.scene.items[0].rising <= 0, 2000, 'nothing came out of the crate'); t.same(await G(t, () => __tw.game.scene.items[0].kind), 'loaf', 'what came out'); await G(t, () => { const g = __tw.game, it = g.scene.items[0]; it.x = g.player.x + 10; it.y = 13 * 16 - it.h; }); await t.run(1400); t.same(await G(t, () => [__tw.game.player.power, __tw.game.score]), [1, 1000], 'Pip’s size and points after the bread');
      await foe(t, 40); await t.needs(() => __tw.game.player.power === 0, 4000, 'the touch did nothing'); await t.run(300); t.same([(await has(t))[2], await G(t, () => __tw.game.mode)], [3, 'play'], 'lives and the game after the touch'); await t.run(700); await foe(t, 20); await t.run(500); t.same((await has(t))[2], 3, 'lives after a second touch while Pip still blinks'); t.same(await G(t, () => __tw.game.mode), 'play', 'the game then');
    },
    'the mast ends the first stage and the winch the second': async t => {
      await begin(t); await quiet(t); await stand(t, 187); await G(t, () => { __tw.game.time = 30; }); await t.page.keyboard.down('ArrowRight'); await t.run(250); await t.key('x', 350); await t.until(() => __tw.game.mode === 'clear', 1500); await t.page.keyboard.up('ArrowRight'); await t.needs(() => __tw.game.mode === 'clear', 100, 'Pip ran past the mast'); const pts = await G(t, () => __tw.game.mastPts), left = await G(t, () => __tw.game.time); await t.needs(() => __tw.game.stage === 1 && __tw.game.mode === 'play', 25000, 'the second stage never came'); t.same((await has(t))[0], pts + left * 50, 'points: the mast and 50 for each second left');
      const before = (await has(t))[0]; await quiet(t); await stand(t, 91, 12); await G(t, () => { __tw.game.time = 10; }); await hold(t, 'right', 200); await t.needs(() => __tw.game.mode === 'clear', 1500, 'the winch does nothing'); const s = await G(t, () => __tw.game.time); await t.needs(() => __tw.game.mode === 'ending', 25000, 'the ending never came'); const all = before + 5000 + s * 50; t.same([(await has(t))[0], await t.eval(() => localStorage['tidewick:hi'])], [all, String(all)], 'points at the end (5000 for the Tollkeeper), and the best kept');
    },
  },
  breaks: [
    { name: 'a crate never runs out', file: 'js/game.js', find: "case 'L': bump(); used();", put: "case 'L': bump();", test: 'a crate gives a button once, and stomps in a row pay more' },
    { name: 'the jump button does nothing', find: '<button class="ab jump" type="button" data-act="jump">', put: '<button class="ab jump" type="button">', test: 'a crate gives a button once, and stomps in a row pay more', size: 'phone' },
    { name: 'water is harmless', file: 'js/game.js', find: 'if (E.touchesWater(this.map, p) || p.y > this.map.h * TILE)', put: 'if (p.y > this.map.h * TILE + 1e6)', test: 'water, a touch and the clock each cost a life, and the best score is kept' },
    { name: 'the best score is not kept', file: 'js/game.js', find: "this.store.set('hi', String(this.hi));", put: '', test: 'water, a touch and the clock each cost a life, and the best score is kept' },
    { name: 'a touch always costs a life', file: 'js/game.js', find: "if (p.power > SMALL) { this.startFreeze('shrink', SMALL); this.invuln = C.HURT_INVULN; }\n    else this.die(true);", put: 'this.die(true);', test: 'bread makes Pip big, and then a touch only makes him small' },
    { name: 'the time left pays nothing', file: 'js/game.js', find: 'this.score = Math.min(999999, this.score + C.TIME_POINTS);', put: '', test: 'the mast ends the first stage and the winch the second' },
    { name: 'the pause does not stop the clock', file: 'js/game.js', find: 'if (this.paused) return;', put: '' },
    { name: 'a file is missing', file: 'js/game.js', find: "from './camera.js'", put: "from './camra.js'" },
  ],
};
