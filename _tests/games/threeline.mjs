// Threeline: an admin-only preview. TL is the game, TL.G what is going on now, TL.save what is kept
const plays = () => TL.G.running && !TL.G.paused && !TL.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => TL.G.running && !TL.Menu.at && !document.querySelector('#load.on'), 15000, `${what} did not open`); await faded(t); await t.run(500); };
// a button of a menu, by its first words
const tap = async (t, words) => { await t.needs(w => { document.querySelectorAll('[data-tap]').forEach(b => b.removeAttribute('data-tap')); const b = [...document.querySelectorAll('#screens button')].find(b => b.textContent.startsWith(w)); if (b) b.dataset.tap = 1; return !!b; }, 2000, `there is no “${words}” to press`, words); await t.press('[data-tap]'); };
// one press of jump skips a scene to a slide, the next one goes on from there
const skip = async (t, done, ms, say) => { await t.run(300); for (let n = 0; n < ms && !await t.eval(done); n += 750) { if (t.touch) await t.finger('touchStart', [await t.mid('#touch [data-act=jump]')]); else await t.page.keyboard.down(' '); await t.run(50); if (t.touch) await t.finger('touchEnd'); else await t.page.keyboard.up(' '); await t.until(done, 700); } await t.needs(done, 100, say); await t.run(100); };
const keep = (t, o) => t.eval(o => { localStorage['threeline:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, five seconds in, gone on with from the title
const from = async (t, ch, cp, more = {}) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ct: 5, at: { [ch]: cp }, tm: { [ch]: 5 }, ...more }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [TL.Menu.id, TL.Menu.cp]), [ch, cp], 'the chapter and the save point it goes on from'); };
const back = async t => { await t.needs(() => !TL.Menu.failing && TL.G.running && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); };
const kept = t => t.eval(() => { const s = JSON.parse(localStorage['threeline:save']); return [s.cpc, s.cp]; });
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };
// down in the street with one clipper, three metres off; and what the hero's next blow takes from him
const foe = async t => { await t.eval(() => TL.G.player.place(3, 0.14, -100, 0)); await t.run(300); await t.eval(() => { const p = TL.G.player, s = Math.sin(p.yaw), c = Math.cos(p.yaw); window.__f = TL.Foes.man('hand', 'clip', p.pos.x + s * 3, p.pos.y, p.pos.z + c * 3, { yaw: p.yaw + Math.PI, hp: 5000 }); if (!window.__got) { window.__got = []; TL.on('landed', (f, d) => __got.push(d)); } }); };
const blow = async t => { await t.eval(() => { __got.length = 0; }); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.needs(() => __got.length, 1500, 'the blow did not land'); return t.eval(() => __got[0]); };
const own = t => t.eval(() => [TL.G.player.hp, TL.G.player.th]);

export default {
  limit: 300,
  flags: { 'threeline:preview': '1' },
  ready: () => window.TL && TL.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  start: async t => { await t.press('.list .go'); await opens(t, 'Chapter 1'); await skip(t, () => !TL.G.cine, 8000, 'the first scene cannot be skipped'); },
  playing: plays,
  now: () => [TL.G.time.toFixed(1), TL.G.player.cpos.x.toFixed(1), TL.G.player.cpos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [TL.G.player.cpos.x, TL.G.player.cpos.z, TL.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 700); await t.drag(260, 420, 320, 420, 300); } else { await t.key('s', 700); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(1000); }
    const q = await t.eval(() => [TL.G.player.cpos.x, TL.G.player.cpos.z, TL.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5, 'he did not walk'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
    await (t.touch ? t.press('#touch [data-act=jump]') : t.key(' ', 100)); t.check(await t.until(() => TL.G.player.b.mode === 'air', 400), 'he did not jump'); await t.run(1200);
  },
  pause: paused, paused: () => TL.Menu.at === 'pause' && TL.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 500); } else await t.key('d', 500); },
  restart: async t => { await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); },
  fresh: () => TL.G.time < 1 && TL.Kit.i === 0 && TL.G.cine,
  toSave: async t => { await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); await t.eval(() => TL.Menu.checkpoint(1)); },   // (nothing is written before the first save point)
  saves: ['threeline:save', 'threeline:settings'], saved: () => [TL.save.ch, TL.save.cpc, TL.save.cp, TL.settings.difficulty],

  rules: {
    'the end of chapter 1 opens chapter 2': async t => {
      await from(t, 1, 7); await skip(t, () => TL.Menu.at === 'end', 30000, 'the last scene of chapter 1 does not end it'); await t.fits('the end of a chapter');
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['threeline:save']); return [s.ch, s.cpc, s.cp, s.done[1].t > 0, s.done[2]]; }), [2, 2, 0, true, undefined], 'the furthest chapter, the next one, its save point and the time');
      await t.load(true); t.check(/No Stopping/.test(await t.text('.list .go')), 'Continue does not lead to chapter 2'); await tap(t, 'Chapters'); t.same(await t.eval(() => [...document.querySelectorAll('.chs button')].map(b => !b.disabled)), [true, true, false, false, false], 'the chapters that are open');
    },
    'the falling wall: too late, and you start again; tied back in time, on it goes': async t => {
      const roof = async () => { await t.eval(() => { const h = TL.G.level.house; TL.G.player.place(h.x, 19.05, h.hz, 0); }); await t.needs(() => TL.Kit.timer, 3000, 'on the roof, and nothing starts'); };
      await from(t, 1, 2); await roof(); t.check(await t.eval(() => TL.Kit.timer.t > 55), 'the time is not a minute'); await t.eval(() => { TL.Kit.timer.t = 0.5; }); await t.needs(() => TL.Menu.failing, 2000, 'the time ran out and nothing came of it'); await back(t); t.same(await t.eval(() => [TL.Kit.i, TL.G.player.hp === TL.G.player.hpMax]), [2, true], 'the part of the story and full health');
      await roof(); for (let i = 0; i < 3; i++) { await t.eval(i => { const p = TL.G.level.posts[i]; TL.G.player.place(p.x + 0.3, 19.05, p.z + 0.6, Math.PI); }, i); await t.run(200); await t.key('f', 2000); await t.run(200); t.same(await t.eval(() => TL.Kit.spots.length), 2 - i, 'posts left to tie'); }
      await t.needs(() => TL.Kit.i === 3, 30000, 'three posts tied and the story did not go on'); t.same(await kept(t), [1, 3], 'the chapter and the save point');
    },
    'a line holds to a wall, never to thin air': async t => {
      await from(t, 1, 3); const swing = async y => { await t.eval(y => { TL.G.player.place(6, y, -39, 0); TL.G.player.b.push(0, 0, 12); TL.Cam.yaw = 0; TL.Cam.pitch = 0; }, y); await t.page.keyboard.down('w'); await t.page.keyboard.down('Shift'); const on = await t.until(() => TL.G.player.b.mode === 'swing', 900); await t.page.keyboard.up('Shift'); await t.page.keyboard.up('w'); return on; };
      // where it holds has to be on the side of something that stands there
      const wall = () => { const g = TL.G.player.b.grip, near = TL.W.near(g.x, g.z, 3, []), q = {}; for (let i = 0; i < TL.W.nearN; i++) { const b = near[i]; TL.W.toLocal(b, g.x, g.z, q); const out = Math.max(Math.abs(q.x) - b.hx, Math.abs(q.z) - b.hz); if (!b.off && Math.abs(out) < 0.1 && g.y > b.y0 && g.y < b.y1) return true; } return g.toArray().map(v => v.toFixed(1)); };
      t.check(await swing(30), 'between the houses the line found nothing'); t.same(await t.eval(wall), true, 'the line holds to a wall at'); t.check(!await swing(600), 'high over the city, the line held to the sky');
    },
    'a blow dodged in the last moment does not hurt, and the next one counts double': async t => {
      await from(t, 1, 2); await t.page.mouse.move(640, 380); await foe(t); await t.eval(() => { __f.wait = 99; }); const once = await blow(t); await t.run(1500); const [full] = await own(t);
      await t.eval(() => { __f.wait = 0; }); await t.needs(h => TL.G.player.hp < h, 6000, 'he stands still and is never hit', full); await t.run(1500);
      await t.eval(() => { __f.wait = 0; }); await t.needs(() => TL.Foes.danger(TL.G.player) > 0.6, 6000, 'no second blow is on its way'); const [hp] = await own(t); await t.key('x'); await t.run(700); t.check((await own(t))[0] >= hp, 'he dodged in time and was hit'); await t.eval(() => { __f.wait = 99; });
      const twice = await blow(t); t.check(twice > once * 1.8 && twice < once * 2.2, `a blow takes ${once}, the one after a dodge in the last moment ${twice}`); await t.run(1500); const after = await blow(t); t.check(Math.abs(after - once) < 1, `the one after that takes ${after}, not ${once}`);
    },
    'a thread mends: not without one, and not without a scratch': async t => {
      await from(t, 1, 2); const [full, th] = await own(t); t.check(th >= 1, 'no thread to begin with'); await t.key('z'); await t.run(300); t.same(await own(t), [full, th], 'the health and the threads after mending with nothing wrong');
      await t.eval(() => { TL.G.player.hp = 20; }); await t.key('z'); await t.run(200); const a = await own(t); t.check(a[0] > 40 && a[0] < full, `mended from 20 to ${a[0]} of ${full}`); t.same(a[1], th - 1, 'the threads left');
      await t.eval(() => { TL.G.player.hp = 20; TL.G.player.th = 0; }); await t.key('z'); await t.run(200); const b = await own(t); t.check(b[0] < 25 && b[1] === 0, `without a thread, mended to ${b[0]}`);
    },
    'free swing: the hero and the city you pick, and the story is left where it was': async t => {
      await keep(t, { v: 1, ch: 3, done: {}, cpc: 2, cp: 1 }); await t.load(true); await tap(t, 'Free swing'); await tap(t, 'Pip'); await tap(t, 'Glass'); await tap(t, 'Go'); await opens(t, 'Free swing'); t.same(await t.eval(() => [TL.G.player.who, TL.G.level.city.cells.every(c => c.st === 'glass')]), ['pip', true], 'the hero, and the city all glass');
      await t.key('w', 700); await paused(t); await tap(t, 'Quit to title'); await t.needs(() => TL.Menu.at === 'title' && !document.querySelector('#load.on'), 9000, 'no way back to the title'); await faded(t); t.same(await kept(t), [2, 1], 'the chapter and the save point'); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [TL.Menu.id, TL.Menu.cp, TL.G.player.who]), [2, 1, 'dez'], 'the chapter, the save point and the hero Continue leads to');
    },
    'chapter 4: 1, 2 and 3 change the hero, and all three together only with full lines': async t => {
      await from(t, 4, 2); for (const [k, who] of [['1', 'marlow'], ['2', 'dez'], ['3', 'pip']]) { await t.run(600); await t.key(k); await t.run(100); t.same(await t.eval(() => [TL.G.player.who, TL.Team.list.length]), [who, 3], `the hero after ${k}, and how many there are`); }
      await t.needs(() => TL.G.foes.filter(f => f.alive && f.c.distanceTo(TL.G.player.c) < 15).length > 1, 9000, 'nobody comes to fight'); await t.eval(() => { window.__all = 0; TL.on('together', () => __all++); TL.Team.k = 0.5; }); await t.key('g'); await t.run(200); t.same(await t.eval(() => __all), 0, 'thrown with the lines half full'); const hurt = () => __near.reduce((n, f) => n + Math.max(0, f.hp), 0);
      await t.eval(() => { TL.Team.k = 1; window.__near = TL.G.foes.filter(f => f.alive && f.c.distanceTo(TL.G.player.c) < 15); }); const a = await t.eval(hurt); await t.key('g'); await t.run(300); t.same(await t.eval(() => [__all, TL.Team.k < 0.5]), [1, true], 'thrown with full lines, and the lines empty after it'); await t.run(2500); const b = await t.eval(hurt); t.check(b < a / 2, `all three together left ${Math.round(b)} of ${Math.round(a)}`);
    },
    'an older chapter played again leaves Continue where the story was': async t => {
      await keep(t, { v: 1, ch: 3, done: { 1: { t: 600 }, 2: { t: 700 } }, cpc: 3, cp: 2 }); await t.load(true); const kept3 = () => t.eval(() => { const s = JSON.parse(localStorage['threeline:save']); return [s.ch, s.cpc, s.cp]; });
      await t.eval(() => [...document.querySelectorAll('.list button')].find(b => b.textContent === 'Chapters').click()); await t.press('.chs button:nth-of-type(1)'); await opens(t, 'Chapter 1'); t.same(await t.eval(() => TL.Menu.id), 1, 'the chapter that opens'); t.same(await kept3(), [3, 3, 2], 'the story’s place once the older chapter is open');
      await t.eval(() => TL.Menu.checkpoint(1)); t.same(await kept3(), [3, 3, 2], 'the story’s place after a save point in the older chapter'); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [TL.Menu.id, TL.Menu.cp]), [3, 2], 'the chapter and the save point Continue leads to');
    },
    'the time of a chapter counts what was played before a reload': async t => {
      await from(t, 1, 4); await t.run(20000); await t.eval(() => TL.Menu.checkpoint(7)); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); await skip(t, () => TL.Menu.at === 'end', 30000, 'the last scene of chapter 1 does not end it');
      const s = await t.eval(() => JSON.parse(localStorage['threeline:save']).done[1].t); t.check(s > 25, `5 s saved and more than 20 s played, and the time kept is ${Math.round(s)} s`);
    },
    'Easy or Hard: how much a blow takes from you, how much it takes to put a man down, and the choice stays': async t => {
      await from(t, 1, 2); await t.page.mouse.move(640, 380); const got = {}; for (const lv of ['Easy', 'Hard']) {
        await paused(t); await tap(t, 'Settings'); await tap(t, lv); await tap(t, 'Back'); await t.press('.pane .go'); await foe(t); const man = await t.eval(() => { TL.G.player.hp = TL.G.player.hpMax; __f.wait = 0; return __f.hp; }); await t.needs(() => TL.G.player.hp < TL.G.player.hpMax, 8000, `on ${lv} he stands still and is never hit`); got[lv] = [await t.eval(() => TL.G.player.hpMax - TL.G.player.hp), man]; await t.eval(() => { __f.hurt(99999, { kind: 'blow', dir: new THREE.Vector3(0, 0, 1), by: TL.G.player }); }); await t.run(1500);
      }
      t.check(got.Hard[0] > got.Easy[0] * 1.5, `one blow took ${got.Easy[0].toFixed(1)} on Easy and ${got.Hard[0].toFixed(1)} on Hard`); t.check(got.Hard[1] > got.Easy[1] * 1.2, `the same man has ${got.Easy[1]} health on Easy and ${got.Hard[1]} on Hard`);
      await t.load(true); await tap(t, 'Settings'); t.same(await t.eval(() => ['easy', 'normal', 'hard'].map(c => !!document.querySelector('.pane .seg .' + c + '.on'))), [false, false, true], 'Easy, Normal or Hard in the settings once the game is opened again');
    },
    'knocked out in a fight, you begin again at the last save point with full health': async t => {
      await from(t, 1, 3); await t.needs(() => TL.Foes.alive('w') > 1, 9000, 'the fight on the roof never began'); await t.run(500); await t.eval(() => { TL.G.foes.filter(f => f.alive)[0].hurt(99999, { kind: 'blow', dir: new THREE.Vector3(0, 0, 1), by: TL.G.player }); TL.G.player.hp = 1; }); await t.needs(() => TL.G.player.dead, 20000, 'he stands still with next to no health and is never knocked out');
      await t.needs(() => TL.Menu.failing, 3000, 'he was knocked out and nothing came of it'); await back(t); t.same(await t.eval(() => [TL.Kit.i, TL.G.player.dead, TL.G.player.hp === TL.G.player.hpMax]), [3, false, true], 'the part of the story, knocked out or not, and full health'); await t.needs(() => TL.Hud.goalText && TL.Foes.alive('w') > 1, 9000, 'the fight did not begin again'); t.same((await t.text('#goal span')).split(' ')[0], '0', 'men put down as the fight begins again'); t.same(await kept(t), [1, 3], 'the chapter and the save point');
    },
    'a fight on a roof: off the edge, a line brings you back up, and only the last man down ends it': async t => {
      await from(t, 1, 3); await t.needs(() => TL.Kit.fighting && TL.Foes.alive('w') > 1, 9000, 'the fight on the roof never began'); const down = async () => (await t.text('#goal span')).split('/').map(Number), one = () => t.eval(() => { TL.G.player.hp = TL.G.player.hpMax; TL.G.foes.find(f => f.alive && f.tag === 'w').hurt(99999, { kind: 'blow', dir: new THREE.Vector3(0, 0, 1), by: TL.G.player }); });
      await one(); await t.run(1000); t.same((await down())[0], 1, 'men put down after the first one'); await t.eval(() => { const r = TL.Kit.ring; TL.G.player.place(r.x1 + 8, 0.2, (r.z0 + r.z1) / 2, 0); TL.G.player.hp = 60; }); const up = await t.until(() => { const r = TL.Kit.ring, p = TL.G.player; return !r || (p.pos.y > r.y - 1 && p.pos.x < r.x1 + 1); }, 25000); t.need(up, 'down in the street for 25 seconds, and no line brought him back up');
      const [n, of] = await down(); t.same([await t.eval(() => TL.Kit.fighting), n], [true, 1], 'still a fight, and the men put down, back on the roof'); t.check(of > 4, `only ${of} men in the fight`); for (let i = n; i < of - 1; i++) { await t.needs(() => TL.Foes.alive('w'), 4000, `nobody came after ${i} of ${of}`); await one(); await t.run(1500); }
      t.same([await down(), await t.eval(() => TL.Foes.alive('w'))], [[of - 1, of], 1], 'men put down, and how many still stand, before the last'); await t.eval(() => { TL.G.player.hp = TL.G.player.hpMax; }); await t.run(3000); t.same(await t.eval(() => [TL.Kit.i, TL.Kit.fighting]), [3, true], 'the part of the story, and still a fight, while the last one stands'); await one(); await t.needs(() => TL.Kit.i === 4, 9000, 'everybody is down and the story did not go on'); t.same(await kept(t), [1, 4], 'the chapter and the save point');
    },
    'only a faster time through a chapter is a new best, and the end shows the time you took': async t => {
      const go = async best => { await from(t, 1, 7, { done: { 1: { t: best } } }); await skip(t, () => TL.Menu.at === 'end', 30000, 'the last scene of chapter 1 does not end it'); const [m, s] = (await t.text('.end .row b')).split(':').map(Number); return [m * 60 + s, await t.eval(() => JSON.parse(localStorage['threeline:save']).done[1].t)]; };
      const [took, best] = await go(9999); t.check(best >= 5 && best < 120, `the best was 9999 s, five seconds and one scene were enough this time, and the best is ${Math.round(best)} s`); t.check(Math.abs(took - best) < 1.1, `the end of the chapter says ${took} s, and ${best.toFixed(1)} s was kept`); t.same((await go(3))[1], 3, 'the best after a slower time than 3 seconds');
    },
  },

  breaks: [
    { name: 'an older chapter takes the story’s place', file: 'js/menu.js', find: 'if (N.story) { s.cpc = id; s.cp = cp; s.ct = t; }', put: '{ s.cpc = id; s.cp = cp; s.ct = t; }', test: 'an older chapter played again leaves Continue where the story was' },
    { name: 'the time before a reload is lost', file: 'js/menu.js', find: 'N.whole = !cp || t > 0; N.time = t;', put: 'N.whole = true; N.time = 0;', test: 'the time of a chapter counts what was played before a reload' },
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 's.ch = Math.max(s.ch, Math.min(5, id + 1));', put: '', test: 'the end of chapter 1 opens chapter 2' },
    { name: 'the time never runs out', file: 'js/kit.js', find: 'if (K.timer.t <= 0) { K.timer = null; if (o.lost)', put: 'if (0) { K.timer = null; if (o.lost)', test: 'the falling wall: too late, and you start again; tied back in time, on it goes' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'return N.play(N.id, N.cp || 0, N.how, true); };', put: 'return N.play(N.id, 0, N.how, true); };', test: 'the falling wall: too late, and you start again; tied back in time, on it goes' },
    { name: 'a line holds an arm’s length off the wall', file: 'js/lines.js', find: 'x: px + w.x * .04, y: y, z: pz + w.z * .04', put: 'x: px + w.x * 2, y: y, z: pz + w.z * 2', test: 'a line holds to a wall, never to thin air' },
    { name: 'a dodge in time gives nothing', file: 'js/fight.js', find: 'if (H.edge > 0 && !o.noEdge) { dmg *= 2;', put: 'if (H.edge > 0 && !o.noEdge) {', test: 'a blow dodged in the last moment does not hurt, and the next one counts double' },
    { name: 'every blow after a dodge counts double', file: 'js/fight.js', find: "if (kind === 'strike') kind = 'finish'; H.edge = 0; }", put: "if (kind === 'strike') kind = 'finish'; H.edge = 99; }", test: 'a blow dodged in the last moment does not hurt, and the next one counts double' },
    { name: 'mending costs nothing', file: 'js/fight.js', find: 'H.th -= 1; H.hp = Math.min(H.hpMax, H.hp + 35);', put: 'H.hp = Math.min(H.hpMax, H.hp + 35);', test: 'a thread mends: not without one, and not without a scratch' },
    { name: 'a thread is spent on nothing', file: 'js/fight.js', find: 'if (H.th < 1 || H.hp >= H.hpMax || H.dead)', put: 'if (H.th < 1 || H.dead)', test: 'a thread mends: not without one, and not without a scratch' },
    { name: 'free swing always with Dez', file: 'js/menu.js', find: 'TL.freeRun = { who: who, st: st };', put: "TL.freeRun = { who: 'dez', st: st };", test: 'free swing: the hero and the city you pick, and the story is left where it was' },
    { name: 'free swing loses the save point', file: 'js/menu.js', find: 'if (!on) begun(id, cp || 0, how);', put: 'if (!on) begun(id, cp || 0, how); if (!num) { TL.save.cpc = TL.save.cp = 0; TL.writeSave(); }', test: 'free swing: the hero and the city you pick, and the story is left where it was' },
    { name: 'the keys change no hero', file: 'js/mates.js', find: "if (In.pressed(k)) Tm.swap(['marlow', 'dez', 'pip'][i]);", put: '', test: 'chapter 4: 1, 2 and 3 change the hero, and all three together only with full lines' },
    { name: 'all three together whenever you like', file: 'js/mates.js', find: "if (Tm.k < 1 && !force) { TL.emit('notYet'); return; }", put: '', test: 'chapter 4: 1, 2 and 3 change the hero, and all three together only with full lines' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!G.paused) { TL.Cam.turn(In.look); acc += dt;', put: '{ TL.Cam.turn(In.look); acc += G.paused ? real : dt;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(TL.save));', put: '' },
    { name: 'a blow takes the same whatever you pick', file: 'js/fight.js', find: 'd *= TL.diff().hurt; H.hp -= d;', put: 'H.hp -= d;', test: 'Easy or Hard: how much a blow takes from you, how much it takes to put a man down, and the choice stays' },
    { name: 'the settings are not kept', file: 'js/menu.js', find: 'function done(k) { TL.saveSettings();', put: 'function done(k) {', test: 'Easy or Hard: how much a blow takes from you, how much it takes to put a man down, and the choice stays' },
    { name: 'knocked out, and that is that', file: 'js/kit.js', find: "TL.on('down', function (H) { if (H !== G.player) return;", put: "TL.on('down', function (H) { return;", test: 'knocked out in a fight, you begin again at the last save point with full health' },
    { name: 'off the roof you stay there', file: 'js/kit.js', find: 'if (!haul && (offT > 16 ||', put: 'if (false && (offT > 16 ||', test: 'a fight on a roof: off the edge, a line brings you back up, and only the last man down ends it' },
    { name: 'the fight ends with a man still up', file: 'js/kit.js', find: 'var tail = i < waves.length - 1 ? 1 : 0;', put: 'var tail = 1;', test: 'a fight on a roof: off the edge, a line brings you back up, and only the last man down ends it' },
    { name: 'any time is a new best', file: 'js/menu.js', find: 'd.t = d.t ? Math.min(d.t, t) : t;', put: 'd.t = t;', test: 'only a faster time through a chapter is a new best, and the end shows the time you took' },
    { name: 'the first best stays for good', file: 'js/menu.js', find: 'd.t = d.t ? Math.min(d.t, t) : t;', put: 'd.t = d.t || t;', test: 'only a faster time through a chapter is a new best, and the end shows the time you took' },
  ],
};
