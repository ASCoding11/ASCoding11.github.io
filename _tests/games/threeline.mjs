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
// a saved game at a save point, gone on with from the title
const from = async (t, ch, cp, more = {}) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ...more }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [TL.Menu.id, TL.Menu.cp]), [ch, cp], 'the chapter and the save point it goes on from'); };
const back = async t => { await t.needs(() => !TL.Menu.failing && TL.G.running && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); };
const kept = t => t.eval(() => { const s = JSON.parse(localStorage['threeline:save']); return [s.cpc, s.cp]; });
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };

export default {
  limit: 300,
  flags: { 'threeline:preview': '1' },
  ready: () => window.TL && TL.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  start: async t => { await t.press('.list .go'); await opens(t, 'Chapter 1'); await skip(t, () => !TL.G.cine, 8000, 'the first scene cannot be skipped'); },
  playing: plays,
  now: () => [TL.G.time.toFixed(1), TL.G.player.cpos.x.toFixed(1), TL.G.player.cpos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [TL.G.player.cpos.x, TL.G.player.cpos.z, TL.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 700); await t.drag(260, 420, 320, 420, 300); } else { await t.key('w', 700); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(1000); }
    const q = await t.eval(() => [TL.G.player.cpos.x, TL.G.player.cpos.z, TL.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5, 'he did not walk'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
    await (t.touch ? t.press('#touch [data-act=jump]') : t.key(' ', 100)); t.check(await t.until(() => TL.G.player.b.mode === 'air', 400), 'he did not jump'); await t.run(1200);
  },
  pause: paused, paused: () => TL.Menu.at === 'pause' && TL.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 500); } else await t.key('d', 500); },
  restart: async t => { await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); },
  fresh: () => TL.G.time < 1 && TL.Kit.i === 0 && TL.G.cine,
  toSave: async t => { await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); },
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
  },

  breaks: [
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 'TL.save.ch = Math.max(TL.save.ch, Math.min(5, id + 1));', put: '', test: 'the end of chapter 1 opens chapter 2' },
    { name: 'the time never runs out', file: 'js/kit.js', find: 'if (K.timer.t <= 0) { K.timer = null; if (o.lost)', put: 'if (0) { K.timer = null; if (o.lost)', test: 'the falling wall: too late, and you start again; tied back in time, on it goes' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'return N.play(N.id, N.cp || 0); };', put: 'return N.play(N.id, 0); };', test: 'the falling wall: too late, and you start again; tied back in time, on it goes' },
    { name: 'a line holds an arm’s length off the wall', file: 'js/lines.js', find: 'x: px + w.x * .04, y: y, z: pz + w.z * .04', put: 'x: px + w.x * 2, y: y, z: pz + w.z * 2', test: 'a line holds to a wall, never to thin air' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!G.paused) { TL.Cam.turn(In.look); acc += dt;', put: '{ TL.Cam.turn(In.look); acc += G.paused ? real : dt;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(TL.save));', put: '' },
  ],
};
