// Groundbreaker: an admin-only preview. GB is the game, GB.G what is going on now, GB.save what is kept
const plays = () => GB.G.running && !GB.G.paused && !GB.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => GB.G.running && !GB.Menu.at && !document.querySelector('#load.on'), 12000, `${what} did not open`); await faded(t); await t.run(500); };
const keep = (t, o) => t.eval(o => { localStorage['groundbreaker:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, five seconds in, gone on with from the title
const from = async (t, ch, cp) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ct: 5, at: { [ch]: cp }, tm: { [ch]: 5 } }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [GB.Menu.id, GB.G.level.part]), [ch, cp], 'the chapter and the save point it goes on from'); };
const paused = async t => { await (t.touch ? t.press('#touch .pz') : t.key('Escape')); await t.run(200); };
// through a scene: Space again and again, however many presses it takes
const skip = async (t, done, ms, say, arg) => { for (let n = 0; n < ms && !await t.eval(done, arg); n += 750) { await t.page.keyboard.down(' '); await t.run(50); await t.page.keyboard.up(' '); await t.until(done, 700, arg); } await t.needs(done, 100, say, arg); await t.run(100); };
const place = (t, x, y, z) => t.eval(q => GB.G.player.place(q[0], q[1], q[2], 0), [x, y, z]);
const page = (t, words) => t.eval(w => [...document.querySelectorAll('#menu button, .pane button, .list button')].find(b => b.textContent.startsWith(w)).click(), words);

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
  toSave: async t => { await paused(t); await t.press('.pane button:nth-of-type(3)'); await t.fits('the settings'); await t.eval(() => [...document.querySelectorAll('.pane .seg button')].find(b => b.textContent === 'Hard').click()); await t.press('.pane .back'); await t.press('.pane .go'); await t.eval(() => GB.Menu.checkpoint(1)); },   // (nothing is written before the first save point)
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
    'chapter 2: a clap near the fire puts it out, and three people go to the ambulance': async t => {
      await from(t, 2, 1); await t.needs(() => GB.Stage.fires.length > 1, 6000, 'nothing burns'); await t.run(1000); const burn = () => t.eval(() => GB.Stage.fires.filter(f => f.on).length), all = await burn(); await place(t, 45, 0.1, -8); await t.run(400); await t.key('q'); await t.run(900); t.same(await burn(), all, 'fires left after a clap from 45 m away');
      await place(t, 107, 0.1, -8); await t.run(5000); await t.key('q'); await t.run(900); t.same(await burn(), 0, 'fires left after a clap among them');
      for (let i = 1; i < 4; i++) {
        await t.needs(() => GB.Use.list.some(u => u.label === 'Pick up' && u.when()), 6000, `nobody to pick up, time ${i}`); await t.eval(() => { const c = GB.Use.list.find(u => u.label === 'Pick up' && u.when()).pos(); GB.G.player.place(c.x + 1, c.y - 0.8, c.z, 0); }); await t.run(300); await t.key('e'); await t.needs(() => !!GB.G.player.carry, 1500, `E beside person ${i} did not pick them up`);
        await place(t, 66, 0.1, -8); await t.needs(() => !GB.G.player.carry, 3000, `person ${i} was not put down at the ambulance`); if (i < 3) { await t.run(1500); t.check(await t.eval(() => !GB.G.cine && GB.G.level.part === 1), `the captain is content with ${i}`); }
      }
      await skip(t, () => GB.G.level.part === 2, 30000, 'all three are safe, and the story did not go on'); t.same(await t.eval(() => { const s = JSON.parse(localStorage['groundbreaker:save']); return [s.cpc, s.cp]; }), [2, 2], 'the save point');
    },
    'Easy forgives more than Normal, Hard less': async t => {
      await from(t, 1, 4); const blow = async () => { await place(t, 70, 0.1, 100); await t.run(200); return t.eval(() => { const p = GB.G.player; p.hp = p.hpMax; p.safe = 0; p.hurt(10, { dir: new THREE.Vector3(1, 0, 0), force: 5 }); return [p.hpMax - p.hp, p.risesLeft]; }); };
      const got = { Normal: await blow() }; for (const d of ['Hard', 'Easy']) { await t.run(1500); await paused(t); await page(t, 'Settings'); await page(t, d); await page(t, 'Back'); await page(t, 'Restart'); await opens(t, 'the save point'); got[d] = await blow(); }
      t.check(got.Easy[0] < got.Normal[0] && got.Normal[0] < got.Hard[0], `the same blow took ${got.Easy[0]} on Easy, ${got.Normal[0]} on Normal and ${got.Hard[0]} on Hard`); t.check(got.Easy[1] > got.Normal[1] && got.Normal[1] > got.Hard[1], `the times she can get up are ${got.Easy[1]} on Easy, ${got.Normal[1]} on Normal and ${got.Hard[1]} on Hard`);
    },
    'an old chapter played again closes nothing, and only a better time counts': async t => {
      await keep(t, { v: 1, ch: 4, done: { 1: { t: 9999 }, 2: { t: 500 }, 3: { t: 500 } }, cpc: 4, cp: 0 }); await t.load(true); const again = async () => { await t.eval(() => { GB.save.at[1] = 5; GB.save.tm[1] = 20; GB.Menu.play(1, 5); }); await opens(t, 'Chapter 1'); await skip(t, () => GB.Menu.at === 'end', 40000, 'the last scene of chapter 1 does not end it'); return t.eval(() => { const s = JSON.parse(localStorage['groundbreaker:save']); return [s.ch, s.done[1].t, s.done[2].t]; }); };
      const a = await again(); t.check(a[1] > 0 && a[1] < 600, `a faster run, and the time kept is ${a[1]}`); t.same([a[0], a[2]], [4, 500], 'the furthest chapter and the time of chapter 2'); await t.eval(() => { GB.save.done[1].t = 1; }); t.same(await again(), [4, 1, 500], 'the furthest chapter and the times after a slower run');
      await t.load(true); await page(t, 'Chapters'); await t.run(200); t.same(await t.eval(() => [...document.querySelectorAll('.chs button')].map(b => !b.disabled)), [true, true, true, true, false], 'the chapters that are open');
    },
    'an older chapter played again leaves Continue where the story was': async t => {
      await keep(t, { v: 1, ch: 3, done: { 1: { t: 600 }, 2: { t: 700 } }, cpc: 3, cp: 2 }); await t.load(true); const kept3 = () => t.eval(() => { const s = JSON.parse(localStorage['groundbreaker:save']); return [s.ch, s.cpc, s.cp]; });
      await t.eval(() => [...document.querySelectorAll('.list button')].find(b => b.textContent === 'Chapters').click()); await t.press('.chs button:nth-of-type(1)'); await opens(t, 'Chapter 1'); t.same(await t.eval(() => GB.Menu.id), 1, 'the chapter that opens'); t.same(await kept3(), [3, 3, 2], 'the story’s place once the older chapter is open');
      await t.eval(() => GB.Menu.checkpoint(1)); t.same(await kept3(), [3, 3, 2], 'the story’s place after a save point in the older chapter'); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [GB.Menu.id, GB.Menu.cp]), [3, 2], 'the chapter and the save point Continue leads to');
    },
    'the time of a chapter counts what was played before a reload': async t => {
      await from(t, 1, 4); await t.run(20000); await place(t, 100, 101, -30); await t.needs(() => GB.Stage.fallers.length, 6000, 'he does not fall'); await t.run(700); await t.eval(() => { const m = GB.Stage.fallers[0].p; GB.G.player.place(m.pos.x, m.pos.y, m.pos.z, 0); }); await t.needs(() => !!GB.G.player.carry, 2000, 'she did not catch him'); await place(t, 114, 0.1, -8); await t.run(1500); await skip(t, () => GB.G.level.part === 5, 20000, 'the story did not go on');
      await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); await skip(t, () => GB.Menu.at === 'end', 40000, 'the last scene of chapter 1 does not end it'); const s = await t.eval(() => JSON.parse(localStorage['groundbreaker:save']).done[1].t); t.check(s > 25, `5 s saved and more than 20 s played, and the time kept is ${Math.round(s)} s`);
    },
  },

  breaks: [
    { name: 'an older chapter takes the story’s place', file: 'js/menu.js', find: 'if (N.story) { s.cpc = id; s.cp = cp; s.ct = t; }', put: '{ s.cpc = id; s.cp = cp; s.ct = t; }', test: 'an older chapter played again leaves Continue where the story was' },
    { name: 'the time before a reload is lost', file: 'js/menu.js', find: 'N.whole = !cp || t > 0; N.time = t;', put: 'N.whole = true; N.time = 0;', test: 'the time of a chapter counts what was played before a reload' },
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 's.ch = Math.max(s.ch, Math.min(5, id + 1));', put: '', test: 'the end of chapter 1 opens chapter 2' },
    { name: 'nobody is caught', file: 'js/stage.js', find: 'if (pd < 3.2 && !P.carry)', put: 'if (pd < 0 && !P.carry)', test: 'the man on the hook: missed, you start again; caught, the story goes on' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'N.play(N.id, N.cp || 0, N.how, true); };', put: 'N.play(N.id, 0, N.how, true); };', test: 'the man on the hook: missed, you start again; caught, the story goes on' },
    { name: 'she can get up for ever', file: 'js/hero.js', find: 'P.rises++; P.risesLeft--;', put: 'P.rises++;', test: 'four times down she gets up, the fifth time she starts again' },
    { name: 'a clap puts every fire out, however far', file: 'js/stage.js', find: 'if (f.on && f.p.distanceTo(G.player.cpos) < 25)', put: 'if (f.on)', test: 'chapter 2: a clap near the fire puts it out, and three people go to the ambulance' },
    { name: 'one person saved is enough', file: 'js/stage.js', find: 'if (h.n >= n) h.done = true;', put: 'h.done = true;', test: 'chapter 2: a clap near the fire puts it out, and three people go to the ambulance' },
    { name: 'the difficulty changes no blow', file: 'js/hero.js', find: 'dmg *= GB.diff().hurt; P.hp -= dmg;', put: 'P.hp -= dmg;', test: 'Easy forgives more than Normal, Hard less' },
    { name: 'as many times up on every difficulty', file: 'js/stage.js', find: "P.risesLeft = GB.settings.difficulty === 'easy' ? 99 : GB.settings.difficulty === 'hard' ? 2 : 4;", put: 'P.risesLeft = 4;', test: 'Easy forgives more than Normal, Hard less' },
    { name: 'an old chapter closes the later ones', file: 'js/menu.js', find: 's.ch = Math.max(s.ch, Math.min(5, id + 1));', put: 's.ch = Math.min(5, id + 1);', test: 'an old chapter played again closes nothing, and only a better time counts' },
    { name: 'the last time is kept, not the best', file: 'js/menu.js', find: 'd.t = d.t ? Math.min(d.t, t) : t;', put: 'd.t = t;', test: 'an old chapter played again closes nothing, and only a better time counts' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!still) { GB.Cam.turn(In.look); acc += dt;', put: '{ GB.Cam.turn(In.look); acc += G.paused ? real : dt;', test: 'shared' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(GB.save));', put: '', test: 'shared' },
    { name: 'the stick does nothing', file: 'js/input.js', find: 'mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0;', put: '', test: 'shared', size: 'phone' },
  ],
};
