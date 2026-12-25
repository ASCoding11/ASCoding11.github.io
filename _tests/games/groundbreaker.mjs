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
// failed: the dark, and the last save point again
const again = async (t, part) => { await t.needs(() => !GB.Menu.failing && GB.G.running && GB.G.level.part != null && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); await t.run(300); t.same(await t.eval(() => [GB.G.level.part, JSON.parse(localStorage['groundbreaker:save']).cp]), [part, part], 'the part she starts again and the save point'); };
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
    'chapter 3: a minute late at the bridge you race again, in time the story goes on': async t => {
      await from(t, 3, 1); const left = () => t.eval(() => { const m = document.querySelector('#timer').textContent.match(/(\d+):(\d+)/); return m ? m[1] * 60 + +m[2] : null; }), full = await left(); t.check(full > 20, `the clock of the race shows ${full} s`); await t.run(10000); const then = await left(); t.check(Math.abs(full - then - 10) < 2, `ten seconds of the race took ${full - then} s off the clock`); t.check(await t.eval(() => !GB.Menu.failing), 'too late already');
      await t.needs(() => GB.Menu.failing, (then + 2) * 1000, 'the time ran out and nothing came of it'); await again(t, 1); t.check(await left() > full - 3, `the clock of the second try starts at ${await left()} s, that of the first at ${full} s`);
      await t.run(3000); await place(t, -88, 8.5, -600); await t.needs(() => GB.G.level.part === 2, 6000, 'on the bridge in time, and the story did not go on'); t.same(await t.eval(() => { const s = JSON.parse(localStorage['groundbreaker:save']); return [s.cpc, s.cp, document.querySelector('#timer').hidden]; }), [3, 2, true], 'the chapter, the save point and whether the clock is gone');
    },
    'chapter 3: punches beat the collector and then its four clerks': async t => {
      const foes = kind => t.eval(k => GB.G.foes.filter(f => f.alive && f.kind === k).map(f => f.hp), kind); await from(t, 3, 2); await skip(t, () => !GB.G.cine && GB.G.foes.some(f => f.alive && f.kind === 'collector' && !f.hold), 20000, 'the collector does not come'); await t.eval(() => GB.In.lock()); await t.run(300);
      // beside it, facing it, one click; weak: it has one point of strength left
      const punch = async (kind, weak) => { await t.eval(([k, w]) => { const f = GB.G.foes.find(q => q.alive && q.kind === k), p = GB.G.player; if (!f) return; if (w) f.hp = 1; p.hp = p.hpMax; p.place(f.pos.x, f.pos.y, f.pos.z + 2.2, Math.PI); GB.Cam.yaw = Math.PI; GB.Cam.pitch = 0; p.safe = 1; }, [kind, weak]); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(500); };
      const a = (await foes('collector'))[0]; await punch('collector'); const b = (await foes('collector'))[0]; t.check(b < a && b > a / 2, `the collector had ${a} points of strength, after one punch ${b}`); t.same((await foes('clerk')).length, 0, 'clerks before the collector is beaten'); for (let i = 0; i < 4 && (await foes('collector')).length; i++) { await punch('collector', true); await t.until(() => !GB.G.foes.some(f => f.alive && f.kind === 'collector'), 2000); } t.same((await foes('collector')).length, 0, 'collectors after the last of its strength was punched away');
      await t.needs(() => GB.G.foes.filter(f => f.alive && f.kind === 'clerk').length === 4, 4000, 'four clerks did not come');
      for (let n = 3; n >= 0; n--) { for (let i = 0; i < 5 && (await foes('clerk')).length > n; i++) { await punch('clerk', true); await t.until(k => GB.G.foes.filter(f => f.alive && f.kind === 'clerk').length <= k, 2000, n); } t.same((await foes('clerk')).length, n, 'clerks left'); if (n === 1) { await t.eval(() => { GB.G.player.safe = 4; }); await t.run(3000); } if (n) t.same(await t.eval(() => GB.G.level.part), 2, `the part with ${n} clerks left`); }
      await t.needs(() => GB.G.level.part === 3, 6000, 'all beaten, and the story did not go on'); t.same(await t.eval(() => JSON.parse(localStorage['groundbreaker:save']).cp), 3, 'the save point');
    },
    'chapter 2: somebody is only where it taps, and a slab that groans must stay down': async t => {
      const spots = label => t.eval(l => GB.Use.list.filter(u => u.on && u.label === l).length, label), hold = async (label, pick, ms) => { await t.eval(([l, p]) => { const g = GB.G.level.bot.go, far = u => Math.hypot(u.pos.x - g.x, u.pos.z - g.z), all = GB.Use.list.filter(u => u.label === l && (!u.when || u.when())), u = p === 'loaded' ? all.find(q => q.loaded) : all.sort((a, b) => p === 'far' ? far(b) - far(a) : far(a) - far(b))[0]; GB.G.player.place(u.pos.x, GB.W.floor(u.pos.x, u.pos.y + 1, u.pos.z).y, u.pos.z, 0); }, [label, pick]); await t.run(200); await t.key('e', ms); await t.run(300); };
      const arrive = () => skip(t, () => !GB.G.cine && GB.Use.list.filter(u => u.label === 'Listen here').length === 5, 20000, 'five places to listen at do not come'); await from(t, 2, 2); await arrive(); await hold('Listen here', 'far', 1300); t.same(await spots('Listen here'), 5, 'places to listen at after listening at the wrong one'); await hold('Listen here', 'near', 500); t.same(await spots('Listen here'), 5, 'places to listen at after half a second at the right one');
      const five = async () => { await hold('Listen here', 'near', 1300); await t.needs(() => GB.Use.list.filter(u => u.label === 'Lift').length === 5, 4000, 'listened where it taps, and there is nothing to lift'); }; await five(); await hold('Lift', 'loaded', 700); t.check(await t.eval(() => !GB.Menu.failing), 'a slab that groans was let go in time, and all came down'); await hold('Lift', 'loaded', 1800); await t.needs(() => GB.Menu.failing, 1000, 'a slab that holds up the rest was lifted and nothing came of it'); await again(t, 2);
      await arrive(); await five(); const free = () => t.eval(() => GB.Use.list.filter(u => u.label === 'Lift' && u.when()).length); for (const n of [4, 3]) { await hold('Lift', 'near', 1700); t.same(await free(), n, 'slabs still down'); t.check(await t.eval(() => !GB.G.cine), `she is out with ${n - 2} loose slabs on her`); } await hold('Lift', 'near', 1700); t.check(await t.until(() => GB.G.cine, 2000), 'three loose slabs lifted, and she is not out'); t.check(await t.eval(() => !GB.Menu.failing), 'three loose slabs lifted, and all came down');
    },
    'chapter 5: the bridge comes down if you let go, and stays up if you hold it and brace': async t => {
      const under = async () => { await place(t, -88, 5.1, -394); await t.needs(() => !!GB.Hud.strain(), 6000, 'nothing to hold up'); }, k = () => t.eval(() => GB.Hud.strain().k); await from(t, 5, 2); await under(); await t.page.keyboard.down('e'); await t.run(1500); t.check(await k() > 0.95, `held for a second and a half, and ${Math.round(await k() * 100)}% of the strength is left`); await t.page.keyboard.up('e'); await t.run(1000); t.check(await k() < 0.85 && await k() > 0.3, `a second without holding, and ${Math.round(await k() * 100)}% of the strength is left`); await t.needs(() => GB.Menu.failing, 6000, 'nobody held the bridge and it stayed up'); await again(t, 2);
      await under(); await t.page.keyboard.down('e'); await t.needs(() => GB.Hud.strain().ring >= 0, 5000, 'the bridge does not lurch'); await t.needs(() => GB.Hud.strain().ring < 0, 2000, 'the lurch does not end'); const low = await k(); t.check(low < 0.85 && low > 0.5, `a lurch without bracing left ${Math.round(low * 100)}% of the strength`);
      let n = 0; for (; n < 9; n++) { await t.until(() => !GB.Hud.strain() || GB.Hud.strain().ring > 0 && GB.Hud.strain().ring < 0.36, 5000); if (!await t.eval(() => !!GB.Hud.strain())) break; const was = await k(); await t.key(' ', 60); if (!await t.eval(() => !!GB.Hud.strain())) break; t.check(await k() > was, 'braced in time, and strength was lost'); } await t.page.keyboard.up('e'); t.check(n > 0, 'no second lurch'); t.check(await t.eval(() => !GB.Menu.failing), 'held and braced, and it came down'); const off = await t.text('#goal'); t.check(+(off.match(/(\d+)\D+600/) || [])[1] > 50, 'people off the bridge: ' + off);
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
    { name: 'too late at the bridge is in time', file: 'js/levels/c3.js', find: 'var ok = t.t > 0;', put: 'var ok = true;', test: 'chapter 3: a minute late at the bridge you race again, in time the story goes on' },
    { name: 'the clock of the race stands still', file: 'js/hud.js', find: 'if (!G.paused && !tm.hold) tm.t = Math.max(0, tm.t - real * G.scale);', put: '', test: 'chapter 3: a minute late at the bridge you race again, in time the story goes on' },
    { name: 'a punch takes no strength', file: 'js/hero.js', find: 'C.hit(f, dmg * P.str, { kind: a.kind,', put: 'C.hit(f, 0, { kind: a.kind,', test: 'chapter 3: punches beat the collector and then its four clerks' },
    { name: 'a fight ends with one still standing', file: 'js/chapter.js', find: 'if (o.each) o.each(i, r, dt); return n === 0;', put: 'if (o.each) o.each(i, r, dt); return n < 2;', test: 'chapter 3: punches beat the collector and then its four clerks' },
    { name: 'every place to listen at is the right one', file: 'js/levels/c2.js', find: 'if (s === real) found = true;', put: 'if (s) found = true;', test: 'chapter 2: somebody is only where it taps, and a slab that groans must stay down' },
    { name: 'a loaded slab can be lifted', file: 'js/chapter.js', find: "if (s.loaded) { over = 'down'; return; }", put: '', test: 'chapter 2: somebody is only where it taps, and a slab that groans must stay down' },
    { name: 'one loose slab is enough', file: 'js/chapter.js', find: 'return over || left <= 0; };', put: 'return over || left <= 2; };', test: 'chapter 2: somebody is only where it taps, and a slab that groans must stay down' },
    { name: 'the bridge holds itself up', file: 'js/stage.js', find: 'k = M.clamp(k + (dn ? .05 : -.30) * dt, 0, 1);', put: 'k = M.clamp(k + .05 * dt, 0, 1);', test: 'chapter 5: the bridge comes down if you let go, and stays up if you hold it and brace' },
    { name: 'a lurch costs nothing', file: 'js/stage.js', find: 'k -= .27 * GB.diff().hurt;', put: '', test: 'chapter 5: the bridge comes down if you let go, and stays up if you hold it and brace' },
    { name: 'bracing does not help', file: 'js/stage.js', find: 'if (ring < .42) {', put: 'if (ring < -9) {', test: 'chapter 5: the bridge comes down if you let go, and stays up if you hold it and brace' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!still) { GB.Cam.turn(In.look); acc += dt;', put: '{ GB.Cam.turn(In.look); acc += G.paused ? real : dt;', test: 'shared' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(GB.save));', put: '', test: 'shared' },
    { name: 'the stick does nothing', file: 'js/input.js', find: 'mx = l2 ? dx / l2 * m : 0; my = l2 ? -dy / l2 * m : 0;', put: '', test: 'shared', size: 'phone' },
  ],
};
