// Groundbreaker: an admin-only preview. GB is the game, GB.G what is going on now, GB.save what is kept
const plays = () => GB.G.running && !GB.G.paused && !GB.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => GB.G.running && !GB.Menu.at && !document.querySelector('#load.on'), 12000, `${what} did not open`); await faded(t); await t.run(500); };
const keep = (t, o) => t.eval(o => { localStorage['groundbreaker:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, gone on with from the title
const from = async (t, ch, cp) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [GB.Menu.id, GB.G.level.part]), [ch, cp], 'the chapter and the save point it goes on from'); };
const paused = async t => { await (t.touch ? t.press('#touch .pz') : t.key('Escape')); await t.run(200); };

export default {
  limit: 300,
  flags: { 'groundbreaker:preview': '1' },
  ready: () => window.GB && GB.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  start: async t => { await t.press('.list .go'); await opens(t, 'Chapter 1'); await t.needs(() => !GB.G.player.frozen, 8000, 'the front page did not go'); },
  playing: plays,
  now: () => [GB.G.time.toFixed(1), GB.G.player.pos.x.toFixed(1), GB.G.player.pos.z.toFixed(1)],
  // a walk along the street, a jump and a look round
  play: async t => {
    const p = await t.eval(() => [GB.G.player.pos.x, GB.G.player.pos.z, GB.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 40, 1400); await t.drag(260, 420, 320, 420, 300); } else { await t.key('w', 1400); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(300); }
    const q = await t.eval(() => [GB.G.player.pos.x, GB.G.player.pos.z, GB.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2, 'she did not walk'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
    await (t.touch ? t.press('#touch [data-act=jump]') : t.key(' ', 100)); t.check(await t.until(() => !GB.G.player.grounded(), 400), 'she did not jump'); await t.run(1200);
  },
  pause: paused, paused: () => GB.Menu.at === 'pause' && GB.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 700); } else await t.key('d', 700); },
  restart: async t => { await paused(t); await t.press('.pane button:nth-of-type(2)'); await opens(t, 'the save point'); },
  fresh: () => GB.G.time < 1 && GB.G.level.part === 0 && Math.hypot(GB.G.player.pos.x - 40, GB.G.player.pos.z + 198) < 1,
  toSave: async t => { await paused(t); await t.press('.pane button:nth-of-type(3)'); await t.fits('the settings'); await t.eval(() => [...document.querySelectorAll('.pane .seg button')].find(b => b.textContent === 'Hard').click()); await t.press('.pane .back'); await t.press('.pane .go'); },
  saves: ['groundbreaker:save', 'groundbreaker:settings'], saved: () => [GB.save.ch, GB.save.cpc, GB.save.cp, GB.settings.difficulty],

  rules: {
    'the end of chapter 1 opens chapter 2': async t => {
      await from(t, 1, 5); await t.page.keyboard.down(' '); await t.needs(() => GB.Menu.at === 'end', 30000, 'the last scene of chapter 1 does not end it'); await t.page.keyboard.up(' '); await t.fits('the end of a chapter');
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['groundbreaker:save']); return [s.ch, s.cpc, s.cp, s.done[1].t > 0, s.done[2]]; }), [2, 2, 0, true, undefined], 'the furthest chapter, the next one, its save point and the time');
      await t.load(true); t.check(/Small Print/.test(await t.text('.list .go')), 'Continue does not lead to chapter 2'); await t.eval(() => [...document.querySelectorAll('.list button')].find(b => b.textContent === 'Chapters').click()); await t.run(200); t.same(await t.eval(() => [...document.querySelectorAll('.chs button')].map(b => !b.disabled)), [true, true, false, false, false], 'the chapters that are open');
    },
    'the man on the hook: missed, you start again; caught, the story goes on': async t => {
      await from(t, 1, 4); const near = () => t.eval(() => GB.G.player.place(100, 101, -30, 0)); await near(); await t.needs(() => GB.Stage.fallers.length, 6000, 'he does not fall'); await t.needs(() => GB.Menu.failing, 12000, 'he fell to the street and nothing came of it');
      await t.needs(() => !GB.Menu.failing && GB.G.running && GB.G.level.part != null && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); await t.run(500); t.same(await t.eval(() => [GB.G.level.part, Math.round(GB.G.player.pos.x), Math.round(GB.G.player.pos.z), JSON.parse(localStorage['groundbreaker:save']).cp]), [4, 70, 120, 4], 'the part, where she is and the save point');
      await near(); await t.needs(() => GB.Stage.fallers.length, 6000, 'he does not fall the second time'); await t.run(700); await t.eval(() => { const m = GB.Stage.fallers[0].p; GB.G.player.place(m.pos.x, m.pos.y, m.pos.z, 0); }); await t.needs(() => !!GB.G.player.carry, 2000, 'she was beside him and did not catch him');
      await t.eval(() => GB.G.player.place(114, 0.1, -8, 0)); await t.run(1500); await t.page.keyboard.down(' '); await t.needs(() => GB.G.level.part === 5, 20000, 'put down by the captain, and the story did not go on'); await t.page.keyboard.up(' '); t.same(await t.eval(() => JSON.parse(localStorage['groundbreaker:save']).cp), 5, 'the save point');
    },
    'four times down she gets up, the fifth time she starts again': async t => {
      await from(t, 1, 4); const down = async () => { await t.eval(() => { GB.G.player.place(70, 0.1, 100, 0); GB.G.player.safe = 0; GB.G.player.hurt(9999, { dir: new THREE.Vector3(1, 0, 0), force: 10 }); }); await t.needs(() => GB.G.player.mode === 'down', 4000, 'she is not down'); };
      for (let i = 1; i < 5; i++) { await down(); await t.run(1500); t.check(await t.eval(() => GB.G.player.mode === 'down'), 'she gets up by herself'); await t.page.keyboard.down('e'); await t.needs(() => GB.G.player.mode !== 'down', 5000, `holding E did not get her up, time ${i}`); await t.page.keyboard.up('e'); t.same(await t.eval(() => [GB.G.player.rises, GB.G.player.risesLeft]), [i, 4 - i], 'times up and times left'); t.check(await t.eval(() => GB.G.player.hp / GB.G.player.hpMax >= 0.7), 'too little health after getting up'); }
      await down(); await t.page.keyboard.down('e'); await t.needs(() => GB.Menu.failing, 4000, 'a fifth time down and she is not out'); await t.page.keyboard.up('e'); await t.needs(() => !GB.Menu.failing && GB.G.running && GB.G.level.part != null && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); await t.run(500); t.same(await t.eval(() => [GB.G.level.part, GB.G.player.risesLeft, GB.G.player.hp === GB.G.player.hpMax]), [4, 4, true], 'the part, the times she can get up and full health');
    },
  },

  breaks: [
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 'GB.save.ch = Math.max(GB.save.ch, Math.min(5, id + 1));', put: '', test: 'the end of chapter 1 opens chapter 2' },
    { name: 'nobody is caught', file: 'js/stage.js', find: 'if (pd < 3.2 && !P.carry)', put: 'if (pd < 0 && !P.carry)', test: 'the man on the hook: missed, you start again; caught, the story goes on' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'N.play(N.id, N.cp || 0); };', put: 'N.play(N.id, 0); };', test: 'the man on the hook: missed, you start again; caught, the story goes on' },
    { name: 'she can get up for ever', file: 'js/hero.js', find: 'P.rises++; P.risesLeft--;', put: 'P.rises++;', test: 'four times down she gets up, the fifth time she starts again' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!G.paused) { GB.Cam.turn(In.look); acc += dt;', put: '{ GB.Cam.turn(In.look); acc += G.paused ? real : dt;', test: 'shared' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(GB.save));', put: '', test: 'shared' },
    { name: 'the stick does nothing', file: 'js/input.js', find: 'mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0;', put: '', test: 'shared', size: 'phone' },
  ],
};
