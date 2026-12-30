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
// reaching a save point (what a chapter calls when he gets to one), what is in the save, and a chapter picked on the Chapters page
const point = (t, i) => t.eval(i => TW.Menu.checkpoint(i), i);
const places = t => t.eval(() => { const s = JSON.parse(localStorage['thunderwake:save']); return [s.cpc, s.cp, s.at]; });
const chapter = async (t, c) => { await tap(t, 'Chapters'); await t.press(`.chs button:nth-child(${c})`); };
const goes = async (t, id, cp, say) => { await opens(t, say); t.same(await t.eval(() => [TW.Menu.id, TW.Menu.cp]), [id, cp], say); };
const title = async t => { await t.load(true); await t.needs(() => TW.Menu.at === 'title', 9000, 'no title page'); };
const paused = async t => { await (t.touch ? t.press('#touch [data-act=pause]') : t.key('Escape')); await t.run(200); };
// what the same blow takes off him now, from full health; and a choice in the settings, from the pause
const blow = t => t.eval(() => { const P = TW.G.player; P.safe = 0; P.hp = P.hpMax; P.hurt(20, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: P.cpos.clone() }); const lost = P.hpMax - P.hp; P.hp = P.hpMax; return Math.round(lost * 10) / 10; });
const choose = async (t, what) => { await paused(t); await tap(t, 'Settings'); await tap(t, what); await tap(t, 'Back'); await t.press('.pane .go'); await t.run(200); };
// stands him beside something to find, looking at it, and presses E for as long as a chest takes; gives back the silver it brought
const open = async (t, id) => { const had = await t.eval(id => { const f = TW.Finds.here.find(f => f.id === id), P = TW.G.player; P.place(f.pos.x, null, f.pos.z - 1.3, 0); TW.Cam.snap(0, -0.1); return TW.save.silver; }, id); await t.run(300); await t.key('e', 800); await t.run(200); return await t.eval(() => TW.save.silver) - had; };
// a blow nobody gets up from; one after another of those who came for him tonight, felled as they come; and how a night ended
const down = t => t.eval(() => { const P = TW.G.player; P.god = false; P.safe = 0; P.hurt(9999, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: P.cpos.clone() }); });
const fell = async (t, n, done = () => false) => { for (let i = 0, k = 0; i < 300 && k < n && !await t.eval(done); i++) { k += await t.eval(() => { const f = TW.G.foes.find(f => f.alive && f.tag === 'h'); if (f) { f.untouch = false; f.hp = 1; f.shield = null; f.hurt(99, { kind: 'strike', dir: new THREE.Vector3(0, 0, 1), at: f.aim.clone(), from: f.pos.clone() }); } return f && !f.alive ? 1 : 0; }); await t.run(250); } };
const night = async (t, hour, n) => { await opens(t, 'the long night'); await t.eval(h => { TW.G.level.hour(h); TW.G.player.god = true; }, hour); await fell(t, n); await down(t); await t.needs(() => TW.Menu.at === 'end', 6000, 'he is down and the night goes on'); return t.eval(() => [...[...document.querySelectorAll('.end .row b')].slice(0, 2).map(b => +b.textContent), document.querySelector('.end small').textContent !== '', JSON.parse(localStorage['thunderwake:save']).best.hold]); };
const LENT = 'a rune lent after the third hour of the long night counts at once, and is gone when the night is', NIGHTS = 'a worse night leaves the best one alone, and one more felled in the same hour beats it', SLIP = 'a blow dodged at the last moment does no harm, slows time and feeds the hammer', SNEAK = 'whoever Thrym’s people see is walked back, behind their backs nobody is, and a hound with ox keeps quiet';
const REST = 'his health comes back once he has been left alone for a while, and not before', SLAM = 'the slam hits everyone near him, behind him too, and from higher up it reaches further', BELT = 'hitting fills the belt, only a full one works, and it heals him and makes him twice as strong for a while';
const HURT = 'Hard hurts more than Easy, and after a fall the same blow a little less', FOUND = 'a carved stone and a chest pay once, and stay found', CHAPTERS = 'chapters open one after the other, and keep their best time', THROW = 'the hammer comes back when called, through whoever is in its way, and each lightning costs a spark', TIME = 'the time of a chapter counts what was played before opening the game again';
const PLACE = 'another chapter, replayed or begun again, leaves the story’s place and every chapter’s own where they were', OLD = 'a save from before every chapter had its own place goes on as it did', ANEW = 'from the start loses nothing until the first save point, and the furthest one stays on offer', FINISH = 'a chapter finished takes its own place away and no other', UNKNOWN = 'a chapter whose time is not all known gives no time, and takes no best one away';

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
  toSave: async t => { await point(t, 1); await paused(t); await tap(t, 'Settings'); await t.fits('the settings'); await tap(t, 'Hard'); await tap(t, 'Back'); await t.press('.pane .go'); },
  saves: ['thunderwake:save', 'thunderwake:settings'], saved: () => [TW.save.ch, TW.save.cpc, TW.save.cp, TW.settings.difficulty],

  rules: {
    'the throw at the end of the world ends chapter 1 and opens chapter 2': async t => {
      await from(t, 1, 4, { ct: 100, at: { 1: 4 }, tm: { 1: 100 } }); await skip(t, () => TW.G.player.can.throw && !TW.G.cine, 15000, 'he never gets to throw'); await t.page.mouse.click(683, 384, { button: 'right' }); await skip(t, () => TW.Menu.at === 'end', 60000, 'the hammer is gone and the chapter does not end'); await t.fits('the end of a chapter');
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['thunderwake:save']); return [s.ch, s.cpc, s.cp, s.done[1].t > 100, s.done[2], s.at]; }), [2, 2, 0, true, undefined, {}], 'the furthest chapter, the next one, its save point and the time'); await t.load(true); t.check(/Low tide/.test(await t.text('.list .go')), 'Continue does not lead to chapter 2');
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
    [HURT]: async t => {
      await from(t, 1, 2); await t.run(500); const normal = await blow(t); await choose(t, 'Hard'); const hard = await blow(t); await choose(t, 'Easy'); const easy = await blow(t); t.check(easy > 0 && easy < normal && normal < hard, `the same blow takes ${easy} on Easy, ${normal} on Normal and ${hard} on Hard`);
      await t.eval(() => { TW.G.player.safe = 0; TW.G.player.hurt(9999, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: TW.G.player.cpos.clone() }); }); await t.needs(() => TW.Menu.failing, 4000, 'he is down and nothing comes of it'); await back(t); await t.run(300); const again = await blow(t); t.check(again > easy / 2 && again < easy, `after a fall the same blow takes ${again}, before it ${easy}`);
      await t.load(true); await t.press('.list .go'); await opens(t, 'Continue'); t.same([await t.eval(() => TW.settings.difficulty), await blow(t)], ['easy', easy], 'the difficulty and the same blow after opening the game again');
    },
    [FOUND]: async t => {
      await from(t, 1, 1, { done: { 1: { t: 100 } } }); await t.run(500); const n = async () => { await paused(t); await tap(t, 'Carved stones'); const r = [+(await t.text('.stones .now')).match(/\d+/)[0], await t.eval(() => document.querySelectorAll('.verses blockquote:not(.no)').length)]; await tap(t, 'Back'); await t.press('.pane .go'); return r; };
      t.same(await n(), [0, 0], 'stones found, and verses to read, at the start'); const stone = await open(t, 'c1a'); t.check(stone > 0, 'the first stone brought nothing'); t.same(await open(t, 'c1a'), 0, 'silver for reading it again'); const chest = await open(t, 'h1'); t.check(chest > 0, 'the chest brought nothing'); t.same(await open(t, 'h1'), 0, 'silver for opening the chest again'); t.same(await n(), [1, 1], 'stones found, and verses to read, after one');
      await t.load(true); t.same(await t.eval(() => [TW.save.silver, Object.keys(TW.save.finds).sort()]), [stone + chest, ['c1a', 'h1']], 'the silver and what is found, after opening the game again'); await t.press('.list .go'); await opens(t, 'Continue'); t.same([await open(t, 'c1a'), await open(t, 'h1')], [0, 0], 'silver for the same two then'); t.check(await open(t, 'c1b') > 0, 'another stone brings nothing then');
    },
    [CHAPTERS]: async t => {
      await keep(t, { v: 1, ch: 2, done: { 1: { t: 125 } }, cpc: 2, cp: 1 }); await t.load(true); await tap(t, 'Chapters'); await t.fits('the chapters'); const list = () => t.eval(() => [...document.querySelectorAll('.chs button')].map(b => [!b.disabled, (b.querySelector('u') || {}).textContent || ''])); t.same(await list(), [[true, '2:05'], [true, ''], [false, ''], [false, ''], [false, '']], 'which chapters are open, and their best times');
      await t.page.mouse.click(...await t.mid('.chs button:nth-child(3)')); await t.run(500); t.same(await t.eval(() => [TW.Menu.at, TW.save.cpc]), ['chapters', 2], 'the page, and the chapter in hand, after a click on a shut one'); await t.press('.chs button:nth-child(1)'); await opens(t, 'chapter 1'); t.same(await t.eval(() => [TW.Menu.id, TW.Menu.cp]), [1, 0], 'the chapter and the save point');
      // (the end itself is another test's; here it comes early)
      const ends = async () => { await t.eval(() => { TW.Menu.done([]); }); await t.run(200); return t.eval(() => [document.querySelector('.end .row b').textContent, JSON.parse(localStorage['thunderwake:save'])]); }; let [time, save] = await ends(); const best = save.done[1].t; t.check(best < 60, `a faster time was not kept: ${best} s`); t.same(time, `0:${String(Math.round(best)).padStart(2, '0')}`, 'the time at the end');
      await tap(t, 'Play it again'); await opens(t, 'chapter 1'); await t.run(6000); [time, save] = await ends(); t.same([save.done[1].t, save.ch], [best, 2], 'the best time, and the furthest chapter, after a slower one'); t.check(time !== `0:${String(Math.round(best)).padStart(2, '0')}`, 'the time at the end is not the one of this try'); await tap(t, 'Next chapter'); await t.fits('where to go on from'); await tap(t, 'From the start'); await goes(t, 2, 0, 'the chapter and the save point after “Next chapter” and “From the start”');
    },
    [THROW]: async t => {
      await tap(t, 'Practice yard'); await opens(t, 'the practice yard'); await t.needs(() => TW.Foes.alive('w') > 0, 15000, 'nobody came to practise on'); await t.page.mouse.move(683, 384); await t.run(100); const st = () => t.eval(() => TW.G.player.hammer.st), hp = () => t.eval(() => __f.hp), aim = () => t.page.mouse.click(683, 384, { button: 'right' });
      // one of them, who can take a lot and stands still, nine metres off
      await t.eval(() => { const P = TW.G.player, f = window.__f = TW.G.foes.find(f => f.alive && f.tag === 'w'); TW.G.foes.forEach(g => { g.stag = 1e6; }); f.hp = f.hpMax = 1e5; P.god = true; P.place(f.pos.x, null, f.pos.z - 9, 0); TW.Cam.snap(0, -0.2); }); await t.run(300); t.same(await st(), 'hand', 'the hammer before'); let was = await hp();
      await aim(); await t.needs(h => __f.hp < h, 2000, 'the hammer goes past the one he looks at', was); await t.needs(() => TW.G.player.hammer.st === 'stuck', 3000, 'the hammer never came down'); await t.run(3000); t.same(await st(), 'stuck', 'the hammer, when nobody calls it'); was = await hp();
      await aim(); await t.needs(() => TW.G.player.hammer.st === 'hand', 3000, 'the hammer does not come when he calls'); t.check(await hp() < was, 'the hammer came home and did nothing to the one in its way');
      await t.eval(() => { TW.G.player.hammer.n = 1; }); await t.run(300); was = await hp(); await t.key('f'); await t.needs(h => __f.hp < h, 1500, 'the lightning does not reach the one he looks at', was); await t.run(1000); was = await hp(); t.check(await t.eval(() => TW.G.player.hammer.n < 1), 'the lightning cost nothing'); await t.key('f'); await t.run(1500); t.same(await hp(), was, 'his health after lightning without a spark left');
    },
    [TIME]: async t => {
      const throws = () => skip(t, () => TW.G.player.can.throw && !TW.G.cine, 15000, 'he never gets to throw');
      await from(t, 1, 4, { ct: 500, at: { 1: 4 }, tm: { 1: 500 } }); await throws(); await t.run(20000); const before = await t.eval(() => TW.G.time);
      await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the save point'); const had = await t.eval(() => TW.Menu.time); t.check(had > 500 + before - 1, `500 s and ${Math.round(before)} s played, and after “Restart” the clock stands at ${Math.round(had)} s`);
      await throws(); await t.run(8000); const more = await t.eval(() => TW.G.time); await point(t, 4); await title(t); await t.press('.list .go'); await opens(t, 'Continue'); await throws();
      await t.page.mouse.click(683, 384, { button: 'right' }); await skip(t, () => TW.Menu.at === 'end', 60000, 'the chapter does not end'); const [after, kept] = await t.eval(() => [TW.G.time, JSON.parse(localStorage['thunderwake:save']).done[1].t]); t.check(kept > 500 + before + more + after - 2, `500, ${Math.round(before)} and ${Math.round(more)} s played, then ${Math.round(after)} s after opening the game again, and the time kept is ${Math.round(kept)} s`);
    },
    [PLACE]: async t => {
      await keep(t, { v: 1, ch: 3, done: { 1: { t: 100 }, 2: { t: 100 } }, cpc: 3, cp: 2 }); await title(t);
      await chapter(t, 1); await goes(t, 1, 0, 'an old chapter from the Chapters page'); await point(t, 1); t.same(await places(t), [3, 2, { 1: 1, 3: 2 }], 'the story’s place and every chapter’s, after a save point in an old chapter');
      await title(t); await t.press('.list .go'); await goes(t, 3, 2, 'Continue after an old chapter'); await title(t); await chapter(t, 1); await t.fits('where to go on from'); await tap(t, 'Carry on'); await goes(t, 1, 1, 'carrying on in the old chapter'); await point(t, 2); t.same(await places(t), [3, 2, { 1: 2, 3: 2 }], 'the same after a further one');
      await title(t); await tap(t, 'Start again'); await goes(t, 1, 0, 'Start again'); await title(t); t.same(await places(t), [3, 2, { 1: 2, 3: 2 }], 'the places after Start again, left before a save point'); await tap(t, 'Start again'); await opens(t, 'Start again'); await point(t, 1); t.same(await places(t), [1, 1, { 1: 2, 3: 2 }], 'the places after Start again and its first save point');
      await title(t); await t.press('.list .go'); await goes(t, 1, 1, 'Continue in the story begun again'); await title(t); await chapter(t, 3); await tap(t, 'Carry on'); await goes(t, 3, 2, 'chapter 3 from the Chapters page then');
    },
    [OLD]: async t => {
      await keep(t, { v: 1, ch: 3, done: { 1: { t: 100 }, 2: { t: 100 } }, cpc: 1, cp: 2 }); await title(t); await t.press('.list .go'); await goes(t, 3, 0, 'Continue, with an old chapter in hand in an old save');
      await title(t); await chapter(t, 1); await tap(t, 'Carry on'); await goes(t, 1, 2, 'the old chapter’s save point from an old save');
    },
    [ANEW]: async t => {
      await keep(t, { v: 1, ch: 2, done: {}, cpc: 1, cp: 3, ct: 300, at: { 1: 3 }, tm: { 1: 300 } }); await title(t);
      await chapter(t, 1); await tap(t, 'From the start'); await goes(t, 1, 0, 'from the start'); await t.run(3000); await paused(t); await tap(t, 'Restart from the last save point'); await opens(t, 'the start'); t.check(await t.eval(() => TW.Menu.time === 0), 'the clock does not start again with the chapter, before any save point'); t.same(await places(t), [1, 3, { 1: 3 }], 'the places before a save point is reached');
      await point(t, 1); t.same(await places(t), [1, 1, { 1: 1 }], 'the places at the first save point of the run from the start');
      await keep(t, { v: 1, ch: 1, done: {}, cpc: 1, cp: 1, ct: 50, at: { 1: 3 }, tm: { 1: 300 } }); await title(t); await chapter(t, 1); await tap(t, 'From your furthest save point'); await goes(t, 1, 3, 'from the furthest save point'); t.check(await t.eval(() => TW.Menu.time === 300), 'the clock does not stand where it did at that save point');
    },
    [FINISH]: async t => {
      await keep(t, { v: 1, ch: 3, done: { 1: { t: 100 } }, cpc: 3, cp: 2, ct: 90, at: { 2: 4, 3: 2 }, tm: { 2: 80, 3: 90 } }); await title(t); await chapter(t, 2); await tap(t, 'Carry on'); await goes(t, 2, 4, 'chapter 2, part of the way');
      // (the end itself is another test's; here it comes early)
      await t.eval(() => { TW.Menu.done([]); }); await t.run(200); t.same(await places(t), [3, 2, { 3: 2 }], 'the places after chapter 2 is finished'); await title(t); await chapter(t, 2); await goes(t, 2, 0, 'a finished chapter from the Chapters page');
    },
    [UNKNOWN]: async t => {
      await from(t, 1, 4, { done: { 1: { t: 100 } } }); await t.eval(() => { TW.Menu.done([]); }); await t.run(200); t.same(await t.eval(() => [[...document.querySelectorAll('.end .row')].map(r => r.textContent).filter(s => s.startsWith('Time')).length, JSON.parse(localStorage['thunderwake:save']).done[1]]), [0, { t: 100 }], 'the lines for the time at the end, and the best one kept');
    },
    [LENT]: async t => {
      // (all are cut but two that can be lent, and one of those is easy to see)
      const all = await t.eval(() => TW.Runes.LIST.flatMap(g => g[1].map(r => r[0]))), cut = Object.fromEntries(all.filter(id => !['back', 'back2', 'feet'].includes(id)).map(id => [id, 1])); await keep(t, { v: 1, ch: 1, done: {}, cpc: 1, cp: 0, runes: cut }); await t.load(true);
      const now = () => t.eval(() => [['back', 'feet'].filter(TW.Runes.has), TW.G.player.hpMax]), saved = () => t.eval(() => Object.keys(JSON.parse(localStorage['thunderwake:save']).runes).sort()); await tap(t, 'The long night'); await opens(t, 'the long night'); const [, hp] = await now(); await t.eval(() => { TW.G.level.hour(3); TW.G.player.god = true; });
      await fell(t, 99, () => !!TW.Kit.choice); await t.needs(() => !!TW.Kit.choice, 100, 'the third hour is over and nothing is lent'); t.same(await t.eval(() => TW.G.level.hour()), 3, 'the hour after which a rune is lent'); await t.seen('#choice'); const [left, right] = await t.eval(() => [TW.Kit.choice.a, TW.Kit.choice.b]), want = await t.eval(() => TW.Runes.by('back')[1]); t.check(left === want || right === want, `${left} and ${right} are offered, not ${want}`);
      await t.page.mouse.click(683, 384, { button: left === want ? 'left' : 'right' }); await t.run(800); t.same(await now(), [['back'], hp * 1.25], 'what he has of the two, and his health, after borrowing Broad back'); await down(t); await t.needs(() => TW.Menu.at === 'end', 6000, 'he is down and the night goes on'); t.same(await saved(), Object.keys(cut).sort(), 'the runes in the save after the night'); await t.press('.end .go'); await opens(t, 'the next night'); t.same(await now(), [[], hp], 'what he has of the two, and his health, the night after');
    },
    [NIGHTS]: async t => {
      await keep(t, { v: 1, ch: 1, done: {}, cpc: 1, cp: 0, best: { hold: { h: 2, k: 1 } } }); await t.load(true); await tap(t, 'The long night'); t.same(await night(t, 1, 3), [1, 3, false, { h: 2, k: 1 }], 'hour, felled, “best yet” and the best night kept, after an hour less with more felled');
      await t.press('.end .go'); t.same(await night(t, 2, 2), [2, 2, true, { h: 2, k: 2 }], 'the same after the same hour with one more felled'); await t.load(true); t.same((await t.eval(() => [...document.querySelectorAll('.list *')].map(e => e.textContent).find(s => /^\D*2\D+2\D*$/.test(s)))) !== undefined, true, 'whether the title shows the new best night');
    },
    [SLIP]: async t => {
      await tap(t, 'Practice yard'); await opens(t, 'the practice yard'); await t.needs(() => TW.Foes.alive('w') > 0, 15000, 'nobody came to practise on');
      const meet = async dodge => {
        await t.eval(() => { const P = TW.G.player, f = window.__f = window.__f || TW.G.foes.find(f => f.alive && f.tag === 'w' && !f.D.hurl); TW.G.foes.forEach(g => { if (g !== f) g.stag = 1e6; }); f.hp = f.hpMax = 1e5; f.att = null; f.wait = 0; P.place(f.pos.x, null, f.pos.z - 1.5, 0); TW.Cam.snap(0, -0.1); P.safe = 0; P.hp = P.hpMax; P.hammer.n = 1; P.belt = 0; });
        // (his arm goes up, hangs there, and comes down)
        await t.needs(() => __f.att && __f.att.said && __f.att.hold <= .05, 9000, 'he never strikes'); if (dodge) await t.page.keyboard.down('c'); let slow = 1; for (let i = 0; i < 15; i++) { await t.run(33); slow = Math.min(slow, await t.eval(() => TW.G.scale)); } if (dodge) await t.page.keyboard.up('c'); const r = await t.eval(() => { const P = TW.G.player; return [P.hpMax - P.hp, P.hammer.n - 1, P.belt]; }); await t.run(1500); return [...r, slow];
      };
      const hit = await meet(false), slip = await meet(true); t.check(hit[0] > 3, `standing still, the blow takes ${hit[0]}`); t.same(slip[0], 0, 'what the same blow takes when he dodges it'); t.check(slip[1] > hit[1] + .3 && slip[2] > hit[2], `the hammer gets ${slip[1].toFixed(2)} and the belt ${slip[2].toFixed(2)} from the dodge, ${hit[1].toFixed(2)} and ${hit[2].toFixed(2)} without`); t.check(slip[3] < .7, `time runs at ${slip[3].toFixed(2)} after the dodge`);
    },
    [SNEAK]: async t => {
      await from(t, 3, 2); await skip(t, () => !TW.G.cine && TW.G.player.sneak, 15000, 'he never gets to sneak'); const found = async ms => { let most = 0, ox; for (let i = 0; i < ms; i += 250) { await t.run(250); const [k, n] = await t.eval(() => TW.G.level.peek()); most = Math.max(most, k); ox = n; } return [most, ox]; }, stand = (x, z) => t.eval(([x, z]) => { TW.G.player.place(x, null, z, 0); TW.Cam.snap(0, -0.1); }, [x, z]);
      // one of them, who stands on his way and looks to one side; the others look at nothing
      await t.eval(() => { TW.G.level.watchers().forEach((m, i) => { m.off = i > 0; m.stop(); m.script = () => { m.stop(); m.aimYaw = 0; m.yaw = m.want = -Math.PI / 2; if (!i) { m.pos.x = 27; m.pos.z = 1; } return true; }; }); }); await stand(30.4, 1); t.same(await found(3000), [0, 3], 'how far he is found out, behind somebody’s back, and the ox he has'); await stand(23.6, 1); await t.needs(() => TW.G.player.frozen, 6000, 'he stands in plain view and nobody minds');
      await t.needs(() => !TW.G.player.frozen && !TW.G.cine, 9000, 'they never let go of him'); const [x, z, dead] = await t.eval(() => { const P = TW.G.player, k = TW.Kit.spot('kitchen'); return [P.pos.x - k.x, P.pos.z - k.z, P.dead || !!TW.Menu.failing]; }); t.check(x < 0 && x > -6 && Math.abs(z) < 1, `he was walked back to ${x.toFixed(1)}, ${z.toFixed(1)} from the kitchen door`); t.same(dead, false, 'whether being seen is the end of him');
      // four metres from a hound, and far from the other two
      await t.eval(() => { TW.G.level.watchers().forEach(m => { m.off = true; }); }); const by = await t.eval(() => { const [a, ...b] = ['d0', 'd1', 'd2'].map(TW.Kit.spot); for (let i = 0; i < 40; i++) { const x = a.x + 4 * Math.sin(i * .157), z = a.z + 4 * Math.cos(i * .157); if (TW.W.navOk(x, z) && b.every(b => Math.hypot(b.x - x, b.z - z) > 7)) return [x, z]; } }); t.check(by, 'there is nowhere to stand by the first hound'); await t.run(2500);
      await stand(...by); await t.needs(() => TW.G.level.peek()[0] > 0, 4000, 'the hound does not mind him'); await t.key('e', 60); await t.run(2500); t.same(await found(3000), [0, 2], 'how far he is found out, beside a hound with a leg of ox, and the ox he has left');
    },
    [REST]: async t => {
      await tap(t, 'Practice yard'); await opens(t, 'the practice yard'); await t.needs(() => TW.Foes.alive('w') > 0, 15000, 'nobody came to practise on'); await t.eval(() => { const f = window.__f = TW.G.foes.find(f => f.alive && f.tag === 'w'); setInterval(() => TW.G.foes.forEach(g => { g.stag = 1e6; g.att = null; }), 30); f.hp = f.hpMax = 1e6; }); const hp = () => t.eval(() => TW.G.player.hp), hurt = () => t.eval(() => { const P = TW.G.player; P.safe = 0; P.hurt(40, { kind: 'strike', dir: new THREE.Vector3(1, 0, 0), at: P.cpos.clone() }); return P.hp; }), full = await t.eval(() => { const P = TW.G.player; P.god = false; return P.hp = P.hpMax; });
      const one = await hurt(); t.need(one < full - 5, 'a blow took nothing'); await t.run(3000); t.same(await hp(), one, 'his health three seconds after a blow'); const two = await hurt(); await t.run(3000); t.same(await hp(), two, 'his health three seconds after the next one');
      await t.run(4000); const back = await hp(); t.check(back > two + 3, `seven seconds after the last blow his health went from ${two.toFixed(0)} to ${back.toFixed(0)}`); await t.run(16000); t.same(await hp(), full, 'his health a good while later');
    },
    [SLAM]: async t => {
      await tap(t, 'Practice yard'); await opens(t, 'the practice yard'); await t.needs(() => TW.Foes.alive('w') > 0, 15000, 'nobody came to practise on'); await t.eval(() => { const f = window.__f = TW.G.foes.find(f => f.alive && f.tag === 'w'); setInterval(() => TW.G.foes.forEach(g => { g.stag = 1e6; g.att = null; }), 30); f.hp = f.hpMax = 1e6; });
      // one of them this far from him, on this side of him; what the slam takes from him, begun on the ground or this high up
      const slam = async (far, side, up = 0) => { await t.eval(([far, side, up]) => { const P = TW.G.player, f = __f; P.god = true; P.place(f.pos.x - Math.sin(side) * far, up ? f.pos.y + up : null, f.pos.z - Math.cos(side) * far, 0); TW.Cam.snap(0, -0.2); }, [far, side, up]); await t.run(up ? 100 : 400); const was = await t.eval(() => __f.hp); await t.key('v'); await t.run(1300); const lost = was - await t.eval(() => __f.hp); await t.run(1200); return lost; };
      const ahead = await slam(2.2, 0), behind = await slam(2.2, Math.PI), off = await slam(14, 0), edge = await slam(6.6, Math.PI / 2), high = await slam(6.6, Math.PI / 2, 7); t.check(ahead > 20 && behind > 20, `the slam takes ${ahead.toFixed(0)} from who stands before him and ${behind.toFixed(0)} from who stands behind`); t.same([off, edge], [0, 0], 'what it takes from fourteen metres off, and from just out of reach'); t.check(high > 10, `begun high up it takes ${high.toFixed(0)} from just out of reach`);
    },
    [BELT]: async t => {
      await tap(t, 'Practice yard'); await opens(t, 'the practice yard'); await t.needs(() => TW.Foes.alive('w') > 0, 15000, 'nobody came to practise on'); await t.eval(() => { const f = window.__f = TW.G.foes.find(f => f.alive && f.tag === 'w'); setInterval(() => TW.G.foes.forEach(g => { g.stag = 1e6; g.att = null; }), 30); f.hp = f.hpMax = 1e6; });
      const st = () => t.eval(() => { const P = TW.G.player; return [P.belt, P.beltT > 0, P.hp]; }), bolt = async () => { const was = await t.eval(() => { const P = TW.G.player, f = __f; P.god = true; P.hammer.n = 2; P.place(f.pos.x, null, f.pos.z - 9, 0); TW.Cam.snap(0, -0.2); return f.hp; }); await t.run(300); await t.key('f'); await t.needs(h => __f.hp < h, 1500, 'the lightning does not reach the one he looks at', was); await t.run(600); return was - await t.eval(() => __f.hp); };
      await t.page.mouse.move(683, 384); await t.eval(() => { TW.G.player.belt = 0; }); const plain = await bolt(), [some] = await st(); t.check(some > 0 && some < .5, `one bolt fills ${some.toFixed(2)} of the belt`); await t.key('r'); await t.run(300); t.same((await st())[1], false, 'whether the belt works before it is full');
      await t.eval(() => { TW.G.player.belt = .99; }); await bolt(); t.same((await st())[0], 1, 'the belt once it is full'); await t.eval(() => { const P = TW.G.player; P.hp = 30; P.hurtT = 0; }); await t.key('r'); await t.run(300); const [, on, hp] = await st(); t.same([on, hp], [true, 70], 'whether the full belt works, and his health with it (30 before)');
      const strong = await bolt(); t.check(strong > plain * 1.6, `a bolt takes ${plain.toFixed(0)}, and ${strong.toFixed(0)} with the belt`); await t.run(9000); t.same((await st()).slice(0, 2), [0, false], 'the belt and whether it works, a while later'); const after = await bolt(); t.check(after < plain * 1.3, `a bolt takes ${after.toFixed(0)} when the belt has run out, ${plain.toFixed(0)} before`);
    },
  },

  breaks: [
    { name: 'the clock starts again at a save point', file: 'js/menu.js', find: 'N.whole = !cp || t > 0; N.time = t;', put: 'N.whole = !cp || t > 0; N.time = 0;', test: TIME },
    { name: 'a restart drops the time', file: 'js/menu.js', find: 'N.time = N.cp ? N.time + G.time : 0;', put: '', test: TIME },
    { name: 'any chapter takes the story’s place', file: 'js/menu.js', find: 'if (N.story) { s.cpc = id; s.cp = cp; s.ct = t; }', put: 'if (true) { s.cpc = id; s.cp = cp; s.ct = t; }', test: PLACE },
    { name: 'the story cannot be begun again', file: 'js/menu.js', find: "N.story = how === 'story' || ", put: 'N.story = ', test: PLACE },
    { name: 'Continue goes to the furthest chapter', file: 'js/menu.js', find: 'var c0 = N.CH[s.cpc] ? s.cpc : Math.min(5, s.ch);', put: 'var c0 = Math.min(5, s.ch);', test: PLACE },
    { name: 'an old save goes on somewhere else', file: 'js/core.js', find: 'TW.save.cpc = c0; TW.save.cp = 0;', put: '', test: OLD },
    { name: 'an old save forgets its save point', file: 'js/core.js', find: 'TW.save.at[TW.save.cpc] = TW.save.cp;', put: ';', test: OLD },
    { name: 'from the start keeps the old place', file: 'js/menu.js', find: "if (N.how === 'anew' || !(s.at[id] > cp))", put: 'if (!(s.at[id] > cp))', test: ANEW },
    { name: 'the furthest place is not offered', file: 'js/menu.js', find: 'if (far > at) b.appendChild(', put: 'if (false) b.appendChild(', test: ANEW },
    { name: 'a finished chapter keeps its place', file: 'js/menu.js', find: 'delete s.at[id]; delete s.tm[id];', put: '', test: FINISH },
    { name: 'an unknown time is a time', file: 'js/menu.js', find: 'if (N.whole) d.t = ', put: 'd.t = ', test: UNKNOWN },
    { name: 'no button for it in a scene', file: 'js/touch.js', find: "set('jump', true, 0, SKIP); return; }", put: 'return; }', size: 'phone' },
    { name: 'a finished chapter opens nothing', file: 'js/menu.js', find: 's.ch = Math.max(s.ch, Math.min(5, id + 1));', put: '', test: 'the throw at the end of the world ends chapter 1 and opens chapter 2' },
    { name: 'down starts the chapter over', file: 'js/menu.js', find: 'N.play(N.id, N.cp || 0, N.how, true);', put: 'N.play(N.id, 0, N.how, true);', test: 'down is back to the save point' },
    { name: 'a rune costs nothing', file: 'js/runes.js', find: 'TW.save.silver -= r[3];', put: '', test: 'silver buys a rune once, and only one you can pay for' },
    { name: 'nobody is counted', file: 'js/levels/hold.js', find: "f.tag === 'h') felled++;", put: "f.tag === 'h') felled += 0;", test: 'the long night: what you fell is counted, and the best night is kept' },
    { name: 'Hard is no harder', file: 'js/core.js', find: 'hard: { hurt: 1.5,', put: 'hard: { hurt: 1,', test: HURT },
    { name: 'a fall makes nothing easier', file: 'js/core.js', find: 'Math.pow(.87, TW.falls)', put: '1', test: HURT },
    { name: 'a stone pays every time', file: 'js/runes.js', find: 'if (first) { N.give(n,', put: 'if (true) { N.give(n,', test: FOUND },
    { name: 'what is found is not saved', file: 'js/runes.js', find: "TW.writeSave(); TW.emit('found', f);", put: "TW.emit('found', f);", test: FOUND },
    { name: 'every chapter is open', file: 'js/menu.js', find: 'e.disabled = !open;', put: '', test: CHAPTERS },
    { name: 'the last time is kept, not the best', file: 'js/menu.js', find: 'd.t = d.t ? Math.min(d.t, t) : t;', put: 'd.t = t;', test: CHAPTERS },
    { name: 'the hammer does not listen', file: 'js/hero.js', find: 'if (fl.o.keep && fl.call())', put: 'if (false)', test: THROW },
    { name: 'on its way back it hurts nobody', file: 'js/hammer.js', find: "TH.backDmg, 'back'); for (i = 0; i < (e.length || 0); i++) strike(e[i]);", put: "TH.backDmg, 'back');", test: THROW },
    { name: 'lightning is free', file: 'js/hero.js', find: 'if (!P.free) P.hammer.n = Math.max(0, P.hammer.n - 1);', put: '', test: THROW },
    { name: 'a lent rune stays', file: 'js/runes.js', find: 'N.giveBack = function () { N.lent = {}; apply(); };', put: 'N.giveBack = function () {};', test: LENT },
    { name: 'a lent rune is a gift', file: 'js/runes.js', find: 'N.lent[id] = 1; settle();', put: 'TW.save.runes[id] = 1; settle();', test: LENT },
    { name: 'a lent rune does nothing', file: 'js/runes.js', find: 'Object.assign({}, TW.save.runes, N.lent)', put: 'Object.assign({}, TW.save.runes)', test: LENT },
    { name: 'nothing is lent', file: 'js/levels/hold.js', find: 'else if (h % 3 === 0)', put: 'else if (h % 5 === 0)', test: LENT },
    { name: 'the last night is the best', file: 'js/levels/hold.js', find: 'up = !b || hour > b.h || hour === b.h && felled > b.k;', put: 'up = true;', test: NIGHTS },
    { name: 'only a later hour is better', file: 'js/levels/hold.js', find: ' || hour === b.h && felled > b.k;', put: ';', test: NIGHTS },
    { name: 'there is no dodging', file: 'js/hero.js', find: "if (hit('dodge') && ready.dodge", put: "if (false && ready.dodge", test: SLIP },
    { name: 'a dodge feeds nothing', file: 'js/hero.js', find: 'P.earn(P.can.bolt ? .5 : 0, 70);', put: '', test: SLIP },
    { name: 'a dodge slows nothing', file: 'js/hero.js', find: 'TW.slow(.3, .6); Cam.punch(-5);', put: 'Cam.punch(-5);', test: SLIP },
    { name: 'they have eyes in the back', file: 'js/levels/ch3.js', find: 'if (d < m.see && a < .85 &&', put: 'if (d < m.see &&', test: SNEAK },
    { name: 'seen and left where he is', file: 'js/levels/ch3.js', find: 'P.place(home.x, null, home.z, home.yaw);', put: '', test: SNEAK },
    { name: 'ox does not quiet a hound', file: 'js/levels/ch3.js', find: 'if (b.fed) return; var d', put: 'var d', test: SNEAK },
    { name: 'the ox never runs out', file: 'js/levels/ch3.js', find: 'legs--; b.fed = true;', put: 'b.fed = true;', test: SNEAK },
    { name: 'pause does not stop the game', file: 'js/main.js', find: 'still = G.paused || G.slide && G.slide.hold;', put: 'still = false;' },
    { name: 'the save is not written', file: 'js/core.js', find: 'localStorage.setItem(GKEY, JSON.stringify(TW.save));', put: '' },
    { name: 'health never comes back', file: 'js/hero.js', find: 'P.hurtT > TK.regenAfter', put: 'false', test: REST },
    { name: 'health comes back at once', file: 'js/hero.js', find: 'P.hurtT > TK.regenAfter', put: 'true', test: REST },
    { name: 'a new blow does not start the wait again', file: 'js/hero.js', find: 'P.hurtT = 0;', put: 'P.hurtT = P.hurtT || 0;', test: REST },
    { name: 'the slam only shakes the ground', file: 'js/hero.js', find: 'r, TH.slam * k,', put: 'r, 0,', test: SLAM },
    { name: 'the slam reaches the whole yard', file: 'js/hero.js', find: 'C.blast(v0.set(x, y + .5, z), r, TH.slam', put: 'C.blast(v0.set(x, y + .5, z), 60, TH.slam', test: SLAM },
    { name: 'a high slam reaches no further', file: 'js/hero.js', find: 'M.lerp(TH.slamR, TH.slamHigh, hi)', put: 'TH.slamR', test: SLAM },
    { name: 'the belt never fills', file: 'js/hero.js', find: 'P.belt + dmg * TB.fill', put: 'P.belt', test: BELT },
    { name: 'a belt that is not full works', file: 'js/hero.js', find: 'P.beltT <= 0 && P.belt >= 1) girdle();', put: 'P.beltT <= 0 && P.belt > 0) girdle();', test: BELT },
    { name: 'the belt gives no strength', file: 'js/hero.js', find: 'P.beltT > 0 ? TB.k : 1;', put: '1;', test: BELT },
    { name: 'the belt does not heal', file: 'js/hero.js', find: 'P.hp + 40)', put: 'P.hp)', test: BELT },
    { name: 'the belt never runs down', file: 'js/hero.js', find: 'P.beltT -= dt;', put: '', test: BELT },
  ],
};
