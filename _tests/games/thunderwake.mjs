// Thunderwake: an admin-only preview. TW is the game, TW.G what is going on now, TW.save what is kept
const plays = () => TW.G.running && !TW.G.paused && !TW.Menu.at && getComputedStyle(document.querySelector('#load')).opacity === '0';
// (the loading screen fades by the real clock, which the test clock doesn't move)
const faded = async t => { for (let i = 0; i < 300 && !await t.eval(() => getComputedStyle(document.querySelector('#load')).opacity === '0'); i++) await new Promise(ok => setTimeout(ok, 20)); };
const opens = async (t, what) => { await t.needs(() => TW.G.running && !TW.Menu.at && !document.querySelector('#load.on'), 15000, `${what} did not open`); await faded(t); await t.run(500); };
// a button of a menu, by its first words
const tap = async (t, words) => { await t.needs(w => { document.querySelectorAll('[data-tap]').forEach(b => b.removeAttribute('data-tap')); const b = [...document.querySelectorAll('#screens button')].find(b => b.textContent.startsWith(w)); if (b) b.dataset.tap = 1; return !!b; }, 2000, `there is no “${words}” to press`, words); await t.press('[data-tap]'); };
// one press of jump skips a scene to a slide, the next one goes on from there
const skip = async (t, done, ms, say) => { await t.run(300); for (let n = 0; n < ms && !await t.eval(done); n += 750) { if (t.touch) await t.finger('touchStart', [await t.mid('#touch [data-act=jump]')]); else await t.page.keyboard.down(' '); await t.run(50); if (t.touch) await t.finger('touchEnd'); else await t.page.keyboard.up(' '); await t.until(done, 700); } await t.needs(done, 100, say); await t.run(100); };
const keep = (t, o) => t.eval(o => { localStorage['thunderwake:save'] = JSON.stringify(o); }, o);
// a saved game at a save point, gone on with from the title
const from = async (t, ch, cp, more = {}) => { await keep(t, { v: 1, ch, done: {}, cpc: ch, cp, ...more }); await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same(await t.eval(() => [TW.Menu.id, TW.Menu.cp]), [ch, cp], 'the chapter and the save point it goes on from'); };
const back = async t => { await t.needs(() => !TW.Menu.failing && TW.G.running && !document.querySelector('#load.on'), 9000, 'no way back to the save point'); await faded(t); };
const kept = t => t.eval(() => { const s = JSON.parse(localStorage['thunderwake:save']); return [s.cpc, s.cp]; });
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };

export default {
  limit: 300,
  flags: { 'thunderwake:preview': '1', 'thunderwake:settings': '{"quality":"low"}' },
  ready: () => window.TW && TW.Menu.at === 'title' && getComputedStyle(document.querySelector('#load')).opacity === '0',
  start: async t => {
    await t.press('.list .go'); await opens(t, 'Chapter 1'); const over = () => !TW.G.cine && !TW.G.player.frozen;
    await skip(t, over, 9000, 'the first scene cannot be skipped');
  },
  playing: plays,
  now: () => [TW.G.time.toFixed(1), TW.G.player.pos.x.toFixed(1), TW.G.player.pos.z.toFixed(1)],
  play: async t => {
    const p = await t.eval(() => [TW.G.player.pos.x, TW.G.player.pos.z, TW.Cam.yaw]);
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, 1000); await t.drag(260, 420, 320, 420, 300); await t.press('#touch [data-act=fire]'); } else { await t.key('w', 1000); await t.page.mouse.click(600, 380); await t.page.mouse.move(760, 380); await t.run(300); }
    const q = await t.eval(() => [TW.G.player.pos.x, TW.G.player.pos.z, TW.Cam.yaw]); t.check(Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5, 'he did not walk'); t.check(Math.abs(p[2] - q[2]) > 0.05, 'the view did not turn'); await t.run(600);
  },
  pause: paused, paused: () => TW.Menu.at === 'pause' && TW.G.paused, resume: t => t.press('.pane .go'),
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 30, y - 30, 600); } else await t.key('s', 600); },
  restart: async t => { await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); },
  fresh: () => TW.G.time < 2.5 && TW.Menu.cp === 0 && TW.G.cine,
  toSave: async t => { await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); },
  saves: ['thunderwake:save', 'thunderwake:settings'], saved: () => [TW.save.ch, TW.save.cpc, TW.save.cp, TW.settings.difficulty],

  rules: {
    'the throw at the end of the world ends chapter 1 and opens chapter 2': async t => {
      await from(t, 1, 4); await skip(t, () => TW.G.player.can.throw && !TW.G.cine, 15000, 'he never gets to throw'); await t.page.mouse.click(683, 384, { button: 'right' }); await skip(t, () => TW.Menu.at === 'end', 60000, 'the hammer is gone and the chapter does not end'); await t.fits('the end of a chapter');
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['thunderwake:save']); return [s.ch, s.cpc, s.cp, s.done[1].t > 0, s.done[2]]; }), [2, 2, 0, true, undefined], 'the furthest chapter, the next one, its save point and the time'); await t.load(true); t.check(/Low tide/.test(await t.text('.list .go')), 'Continue does not lead to chapter 2');
    },
    'down is back to the save point': async t => {
      await from(t, 1, 2); await t.run(500); const at = await t.eval(() => [Math.round(TW.G.player.pos.x), Math.round(TW.G.player.pos.z)]); await t.key('s', 1500); await t.eval(() => { TW.G.player.safe = 0; TW.G.player.hurt(9999, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: TW.G.player.cpos.clone() }); });
      t.check(await t.eval(() => TW.G.player.dead), 'he is still standing'); await t.needs(() => TW.Menu.failing, 4000, 'he is down and nothing comes of it'); await back(t); await t.run(300); t.same(await t.eval(() => [Math.round(TW.G.player.pos.x), Math.round(TW.G.player.pos.z), TW.G.player.dead, TW.G.player.hp === TW.G.player.hpMax]), [...at, false, true], 'where he is, whether he is down and full health'); t.same(await kept(t), [1, 2], 'the chapter and the save point');
    },
    'silver buys a rune once, and only one you can pay for': async t => {
      await keep(t, { v: 1, ch: 1, done: {}, cpc: 1, cp: 1, silver: 170 }); await t.load(true); const now = () => t.eval(() => [TW.save.silver, TW.save.runes, JSON.parse(localStorage['thunderwake:save']).silver, TW.TUNING.hero.hp]), hp = (await now())[3]; await tap(t, 'Runes'); await t.fits('the runes');
      await t.press('.rune[data-id=back]'); t.same(await now(), [90, { back: 1 }, 90, hp * 1.25], 'silver, runes, silver saved and health after Broad back for 80'); for (const id of ['back', 'back2', 'home']) { const [x, y] = await t.mid(`.rune[data-id=${id}]`); await t.page.mouse.click(x, y); await t.run(100); } t.same(await now(), [90, { back: 1 }, 90, hp * 1.25], 'the same after pressing one he has and two he cannot pay');
      await t.load(true); t.same(await now(), [90, { back: 1 }, 90, hp * 1.25], 'the same after opening the game again');
    },
    'the long night: what you fell is counted, and the best night is kept': async t => {
      await tap(t, 'The long night'); await opens(t, 'the long night'); await t.needs(() => TW.Foes.alive('h') > 0, 20000, 'nobody came'); await t.eval(() => { const f = window.__f = TW.G.foes.find(f => f.alive && f.tag === 'h'), P = TW.G.player; f.hp = 1; P.place(f.pos.x, null, f.pos.z - 1.6, 0); TW.Cam.snap(0, -0.1); }); await t.page.mouse.click(683, 384); await t.needs(() => !__f.alive, 3000, 'a blow at one with hardly any health did not fell it');
      await t.eval(() => { TW.G.player.safe = 0; TW.G.player.hurt(9999, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: TW.G.player.cpos.clone() }); }); await t.needs(() => TW.Menu.at === 'end', 6000, 'he is down and the night goes on'); await t.fits('the end of the night'); t.same(await t.eval(() => [...document.querySelectorAll('.pane .row')].slice(0, 2).map(r => r.textContent)), ['Hour1', 'Felled1'], 'the first lines of the result'); t.same(await t.eval(() => JSON.parse(localStorage['thunderwake:save']).best.hold), { h: 1, k: 1 }, 'the best night saved');
      await t.load(true); t.check(await t.eval(() => /Best: hour 1, 1 felled/.test(document.querySelector('.list').textContent)), 'the title does not show the best night');
    },
  },

  breaks: [
    { name: 'no button for it in a scene', file: 'js/touch.js', find: "set('jump', true, 0, SKIP); return; }", put: 'return; }', size: 'phone' },
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 'TW.save.ch = Math.max(TW.save.ch, Math.min(5, id + 1));', put: '', test: 'the throw at the end of the world ends chapter 1 and opens chapter 2' },
    { name: 'down starts the chapter over', file: 'js/menu.js', find: 'again = true; N.play(N.id, N.cp || 0); again = false;', put: 'again = true; N.play(N.id, 0); again = false;', test: 'down is back to the save point' },
    { name: 'a rune costs nothing', file: 'js/runes.js', find: 'TW.save.silver -= r[3];', put: '', test: 'silver buys a rune once, and only one you can pay for' },
    { name: 'nobody is counted', file: 'js/levels/hold.js', find: "f.tag === 'h') felled++;", put: "f.tag === 'h') felled += 0;", test: 'the long night: what you fell is counted, and the best night is kept' },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'still = G.paused || G.slide && G.slide.hold;', put: 'still = false;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(TW.save));', put: '' },
  ],
};
