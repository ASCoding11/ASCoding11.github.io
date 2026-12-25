// Stormrig: an admin-only preview. SR is the game, SR.G what is going on now, SR.save what is kept
const plays = () => SR.G.running && !SR.G.paused && !SR.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => SR.G.running && !SR.Menu.at && !document.querySelector('#load.on'), 15000, `${what} did not open`); await faded(t); await t.run(500); };
// a button of a menu, by its first words
const tap = async (t, words) => { await t.needs(w => { document.querySelectorAll('[data-tap]').forEach(b => b.removeAttribute('data-tap')); const b = [...document.querySelectorAll('#screens button')].find(b => b.textContent.startsWith(w)); if (b) b.dataset.tap = 1; return !!b; }, 2000, `there is no “${words}” to press`, words); await t.press('[data-tap]'); };
// a scene goes by with one press, and so does the page that says what it was about: a new press now and then for as long as there is one
const talks = () => !!SR.sliding || !!(SR.scene && SR.scene.open);
const skip = async (t, done, ms, say) => { for (const end = ms; ; ) { await t.run(300); ms -= 300; if (await t.eval(done)) return t.run(100); if (ms <= 0) return t.needs(done, 1, say + ` (${end} ms)`); if (!await t.eval(talks)) continue; if (t.touch) { await t.finger('touchStart', [await t.eval(() => !!SR.sliding) ? [200, 200] : await t.mid('#touch [data-act=jump]')]); await t.run(50); await t.finger('touchEnd'); } else await t.key(' ', 50); } };
const keep = (t, o) => t.eval(o => { localStorage['stormrig:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, gone on with from the title
const from = async (t, ch, cp, more = {}) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ...more }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [SR.Menu.id, SR.Menu.cp]), [ch, cp], 'the chapter and the save point it goes on from'); };
const back = async t => { await t.needs(() => !SR.Menu.failing && SR.G.running && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); };
const kept = t => t.eval(() => { const s = JSON.parse(localStorage['stormrig:save']); return [s.cpc, s.cp]; });
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };

export default {
  limit: 300,
  flags: { 'stormrig:preview': '1', 'stormrig:settings': '{"quality":"low"}' },
  ready: () => window.SR && SR.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  // a new game begins with a flight
  start: async t => { await t.press('.list .go'); await opens(t, 'Chapter 1'); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 9000, 'the first scene cannot be skipped'); },
  playing: plays,
  now: () => [SR.G.time.toFixed(1), SR.G.player.pos.x.toFixed(1), SR.G.player.pos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [SR.G.player.pos.x, SR.G.player.pos.z, SR.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 1000); await t.drag(260, 420, 320, 420, 300); } else { await t.key('w', 1000); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(300); }
    const q = await t.eval(() => [SR.G.player.pos.x, SR.G.player.pos.z, SR.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 5, 'the rig did not fly'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn');
  },
  pause: paused, paused: () => SR.Menu.at === 'pause' && SR.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 600); } else await t.key('d', 600); },
  restart: async t => { await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); },
  fresh: () => SR.G.time < 2.5 && SR.Menu.cp === 0 && SR.Menu.id === 1,
  toSave: async t => { await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); },
  saves: ['stormrig:save', 'stormrig:settings'], saved: () => [SR.save.ch, SR.save.cpc, SR.save.cp, SR.settings.difficulty],

  rules: {
    'the gate: too slow and you start again, in time and chapter 2 opens': async t => {
      const bench = () => skip(t, () => SR.G.level.siege && !SR.G.cine && SR.Use.list.some(u => u.on), 12000, 'the men at the gate do not come'), job = async (label, x, z, kind) => { await t.eval(([x, z]) => { SR.G.player.place(x, null, z, 0); }, [x, z]); await t.eval(() => { const u = SR.Use.list.find(u => u.on), P = SR.G.player; SR.Cam.snap(Math.atan2(u.pos.x - P.pos.x, u.pos.z - P.pos.z), -0.1); }); await t.run(150); t.same(await t.eval(() => SR.Use.near && SR.Use.near.label), label, 'what E would do here'); await t.key('e', 700); };
      await from(t, 1, 3); await bench(); await t.eval(() => { SR.G.level.siege.t = 0.4; }); await t.needs(() => SR.Menu.failing, 2000, 'the gate is up and nothing comes of it'); await back(t); t.same(await kept(t), [1, 3], 'the chapter and the save point after it');
      await bench(); await job('Bolt the helmet', -12.02, 2.6); await t.needs(() => SR.Build.cur, 2000, 'the bolts do not start'); await t.eval(() => { window.__hold = () => { const g = SR.Build.cur; return !!g && !g.win && (g.kind === 'bolts' ? g.wait <= 0 && g.k < (g.lo + g.hi) / 2 : g.k + g.v * 0.35 < (g.lo + g.hi) / 2); }; });
      const work = async () => { let on = false; for (let i = 0; i < 1500 && await t.eval(() => SR.Build.cur && !SR.Build.cur.win); i++) { const want = await t.eval(() => __hold()); if (want !== on) { on = want; await (on ? t.page.mouse.down() : t.page.mouse.up()); } await t.run(34); } if (on) await t.page.mouse.up(); await t.needs(() => !SR.Build.cur, 5000, 'the job does not end'); };
      await work(); await t.needs(() => SR.Use.list.some(u => u.on && u.label === 'Climb in'), 4000, 'the helmet is on and nothing follows'); await job('Climb in', -13, 6.6); await skip(t, () => SR.Build.cur && SR.Build.cur.kind === 'boil', 9000, 'the fire is not to be lit'); await work();
      await skip(t, () => SR.Menu.id === 2 && SR.G.running && !document.querySelector('#load.on'), 20000, 'steam is up and chapter 2 does not begin'); t.same(await t.eval(() => { const s = JSON.parse(localStorage['stormrig:save']); return [s.ch, s.cpc, s.cp, !!s.done[1], 't' in (s.done[1] || {})]; }), [2, 2, 0, true, false], 'the furthest chapter, the one in hand, its save point, chapter 1 done, and a time for it (only when it is played whole)');
    },
    'caught by a guard: back to the bench, and nothing built is lost': async t => {
      await from(t, 1, 1); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 12000, 'the scene cannot be skipped'); t.check(await t.eval(() => { const m = SR.G.foes.find(m => m.alive && !m.o.still) || SR.G.foes[0]; if (!m) return false; SR.G.player.place(m.pos.x + Math.sin(m.yaw) * 0.9, null, m.pos.z + Math.cos(m.yaw) * 0.9, 0); return true; }), 'there are no guards');
      await t.needs(() => SR.G.cine, 6000, 'face to face with a guard, and Kit is not caught'); await t.needs(() => !SR.G.cine && !SR.G.player.frozen, 5000, 'caught, and it goes no further'); t.same(await t.eval(() => [Math.round(SR.G.player.pos.x), Math.round(SR.G.player.pos.z), SR.Menu.failing || false]), [-11, 3, false], 'where Kit is'); t.same(await kept(t), [1, 1], 'the chapter and the save point');
    },
    'the rig goes down and gets back up, for one charge': async t => {
      await from(t, 3, 4); await skip(t, () => !SR.G.cine && !SR.G.player.frozen, 15000, 'the scene cannot be skipped'); await t.needs(() => SR.Hud.goalText, 9000, 'the storm does not come'); await t.eval(() => { const P = SR.G.player; P.charge = 2; P.safe = 0; P.god = false; P.hurt(9999, { kind: 'debris', dir: new THREE.Vector3(1, 0, 0), from: P.cpos.clone() }); }); t.check(await t.eval(() => SR.G.player.dead), 'the rig is still flying');
      await t.needs(() => !SR.G.player.dead && !SR.G.player.frozen, 9000, 'the rig does not get up again'); t.same(await t.eval(() => [Math.round(SR.G.player.charge), SR.G.player.hp > 0, SR.Menu.failing || false, SR.Menu.cp]), [1, true, false, 4], 'charges, health, whether it is a new try and the save point');
    },
  },

  breaks: [
    { name: 'the gate never gives', file: 'js/levels/mine.js', find: 'if (s.t <= 0) broken();', put: '', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'failing starts the chapter over', file: 'js/menu.js', find: 'N.tried = 1; N.play(N.id, N.cp || 0, N.fresh);', put: 'N.tried = 1; N.play(N.id, 0, N.fresh);', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'half a chapter counts as a time', file: 'js/menu.js', find: 'if (N.whole) d.t =', put: 'd.t =', test: 'the gate: too slow and you start again, in time and chapter 2 opens' },
    { name: 'a guard who catches you does nothing', file: 'js/guard.js', find: "SR.emit('caught', m); m.stop();", put: 'm.stop();', test: 'caught by a guard: back to the bench, and nothing built is lost' },
    { name: 'going down costs nothing', file: 'js/levels/coast.js', find: 'P.charge = Math.max(0, P.charge - 1); return false;', put: 'return false;', test: 'the rig goes down and gets back up, for one charge' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'if (!G.paused && !page) { SR.Cam.turn(In.look, real); acc += dt;', put: '{ SR.Cam.turn(In.look, real); acc += G.paused ? real : dt;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(SR.save));', put: '' },
  ],
};
