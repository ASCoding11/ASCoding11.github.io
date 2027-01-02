// Starving Trials
const begin = async t => { await t.run(300); await t.press('#howGo'); };      // (the page with the controls ignores a click in its first quarter of a second)
const go = async t => { await t.press('#btnSolo'); await begin(t); await t.needs(() => HK.Match.phase === 'play', 10000, 'the match never began'); };
// the match without its dangers: bots and animals stand where they are, you are on flat open ground, and only `keep` bots are left
const calm = (t, keep = 11) => t.eval(keep => {
  const { Match: M, AI, World: W } = HK; AI.botStep = AI.animalStep = () => {}; const flat = (x, z) => W.h(x, z) > 1 && !W.nearestTree(x, z, 5) && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => Math.abs(W.h(x + a, z + b) - W.h(x, z)) < 0.25 && Math.abs(W.support(x + a, z + b, 99) - W.h(x + a, z + b)) < 0.05);
  let at = null; for (let r = 40; r < 200 && !at; r += 6) for (let k = 0; k < 24 && !at; k++) { const x = Math.cos(k * Math.PI / 12) * r, z = Math.sin(k * Math.PI / 12) * r; if (flat(x, z)) at = [x, z]; }
  M.animals.forEach(a => a.pos.set(-250, W.h(-250, 0), 0)); M.chars.filter(c => c.isBot).forEach((c, i) => { if (i >= keep) c.hurt(999, { kind: 'fall', w: 'the fall' }, true); }); window.__at = at; if (at) { M.me.pos.set(at[0], W.h(...at), at[1]); M.me.vel.set(0, 0, 0); } return !!at;
}, keep);
// one bot held a step and a half in front of you (or so many metres), its face to you (move the mouse first: that turns you)
const foe = (t, far = 1.5) => t.eval(far => { const M = HK.Match, b = window.__b = M.chars.find(c => c.isBot && c.alive), d = HK.Game.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), x = __at[0] + d.x * far, z = __at[1] + d.z * far; window.__pin = setInterval(() => { if (!b.alive) return; b.pos.set(x, HK.World.h(x, z), z); b.vel.set(0, 0, 0); b.inp.yaw = b.yaw = Math.atan2(-d.x, -d.z); }, 16); }, far);
// the mouse moved until the middle of the screen is on the chest of that bot
const aim = async t => { let x = 683, y = 384; for (let i = 0; i < 5; i++) { const [dx, dy] = await t.eval(() => { const c = HK.Game.camera, d = c.getWorldDirection(new THREE.Vector3()), to = __b.J.chest.clone().sub(c.position).normalize(), k = 0.0023 * HK.settings.sens; return [-HK.angDiff(Math.atan2(to.x, to.z), Math.atan2(d.x, d.z)) / k, (Math.asin(d.y) - Math.asin(to.y)) / k]; }); await t.page.mouse.move(x += dx, y += dy); await t.run(200); } };
const me = (t, k) => t.eval(k => HK.Match.me[k], k);

export default {
  limit: 300,
  ready: () => window.HK && HK.Match && HK.Match.phase === 'menu' && !document.querySelector('#menu').hidden && !LoadScreen.up,
  start: go,
  playing: () => HK.Match.phase === 'play' && HK.Match.me.alive && !HK.Game.paused && ['pause', 'end', 'howto'].every(id => document.getElementById(id).hidden),
  now: () => { const M = HK.Match; return [M.time(), M.me.pos.x, M.me.pos.z, M.chars.find(c => c.isBot).pos.x].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 10, y - 45, 900); await t.drag(...await t.mid('#tAtk'), ...await t.mid('#tAtk'), 120); await t.drag(260, 300, 330, 300, 400); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(200); await t.page.mouse.move(850, 384); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.key(' ', 100); await t.key('d', 500); }
  },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => HK.Game.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#btnResume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => HK.Match.me.hurt(999, { kind: 'fall', w: 'the fall' }, true)); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); await t.fits('the end screen'); await t.run(300); await t.press('#btnAgain'); await begin(t); },
  fresh: () => HK.Match.aliveCount() === 12 && HK.Match.me.hp === 100 && HK.Match.time() < 1,
  toSave: async t => { await (t.touch ? t.press('#tMenu') : t.key('Escape')); await t.press('#btnQuit'); await t.page.fill('#name', 'Wren'); await t.eval(() => { document.querySelector('#name').blur(); const s = document.querySelector('#sDiff'); s.value = 'hard'; s.dispatchEvent(new Event('change', { bubbles: true })); }); },
  saves: ['hemlock:settings', 'hemlock:record'], saved: () => [document.querySelector('#name').value, document.querySelector('#sDiff').value, document.querySelector('#rec').textContent],

  rules: {
    'rooms are closed: the menu has no code box, and an old invite link says so and joins nothing': async t => {
      t.same(await t.eval(() => [window.HK_ONLINE, document.querySelector('#onlineBox').offsetParent === null, document.querySelector('#btnSolo').textContent]), [false, true, 'Play against bots'], 'the switch, the hidden box and the button');
      await t.page.evaluate(() => { location.hash = 'hk-oak12'; }); await t.load(true);
      t.same([await t.text('#menuErr'), await t.eval(() => location.hash), await t.seen('#menu')], ['Playing with friends isn\'t open yet. Bots are.', '', true], 'the line, the address and the menu after an old invite link');
      t.same(await t.eval(() => HK.Net.join('oak12', { n: 'Wren' }).then(() => 'joined', e => e.message)), 'Playing with friends isn\'t open yet. Bots are.', 'asking the game itself for a room');
    },
    'a sword wounds whoever it passes through, and the last one standing wins': async t => {
      await go(t); t.need(await calm(t, 1), 'no open ground to fight on'); await t.eval(() => HK.Match.me.give('sword')); await t.page.mouse.move(683, 384); await t.run(200); await foe(t); await t.run(200); t.same(await t.eval(() => [HK.Match.aliveCount(), HK.Match.phase, __b.hp]), [2, 'play', 100], 'two left, one of them unhurt');
      const swing = async () => { await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(900); }; await swing(); const hp = await t.eval(() => __b.hp); t.check(hp < 100 && hp > 0, 'one swing at a step and a half took the other from 100 to ' + hp);
      for (let i = 0; i < 9 && await t.eval(() => __b.alive); i++) await swing(); t.same(await t.eval(() => [__b.alive, HK.Match.phase, HK.Match.winner, HK.Match.me.kills]), [false, 'end', 'me', 1], 'the other one, the match, its winner and your count');
      await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await t.text('#endTitle'), 'Last one standing', 'the title'); await t.run(200); await t.press('#btnMenu'); t.same((await t.text('#rec')).replace(/^.*(?=Matches)/, ''), 'Matches: 1 · Wins: 1 · Best place: 1', 'your record on the menu');
    },
    'a raised guard stops a blow and costs breath, without one it hurts': async t => {
      await go(t); t.need(await calm(t, 2), 'no open ground to fight on'); await t.eval(() => { const m = HK.Match.me; m.give('sword'); HK.settings.assist = true; }); await t.page.mouse.move(683, 384); await t.run(200); await foe(t); await t.eval(() => { __b.give('sword'); __b.skill = 1; });
      const blow = async () => { await t.eval(() => { __b.stamina = 100; HK.Combat.idle(__b); HK.Combat.tryAttack(__b); }); await t.run(900); return t.eval(() => [HK.Match.me.hp, HK.Match.me.stamina]); };
      await t.page.keyboard.down('Shift'); await t.run(600); const [hp, st] = await blow(); t.same(hp, 100, 'your health after a blow on your guard'); t.check(st < 100, 'stopping a blow cost no breath'); await t.page.keyboard.up('Shift'); await t.run(1700); const [open] = await blow(); t.check(open < 100, 'the same blow without a guard did not hurt');
    },
    'the fog hurts outside its wall, not inside, and can put you out': async t => {
      await go(t); await calm(t); const to = r => t.eval(r => { const W = HK.World, M = HK.Match, z = M.zone; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = z.x + Math.cos(a) * r, y = z.z + Math.sin(a) * r; if (W.h(x, y) > 1 && !W.nearestTree(x, y, 2)) { M.me.pos.set(x, W.h(x, y) + 0.05, y); M.me.vel.set(0, 0, 0); return true; } } return false; }, r);
      t.need(await to(285), 'no dry land inside the wall'); await t.run(3000); t.same(await me(t, 'hp'), 100, 'your health after three seconds fifteen metres inside'); t.need(await to(306), 'no dry land outside the wall'); await t.run(3000); const hp = await me(t, 'hp'); t.check(Math.abs(hp - 94) < 0.3, 'three seconds in the fog, at two a second, left ' + hp);
      await t.eval(() => { HK.Match.me.hp = 1; }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the fog never put you out'); t.same([await t.text('#endTitle'), await t.text('#endLine')], ['You fell', 'You were lost to the fog. You placed 12 of 12.'], 'the end screen');
    },
    'the Eat key takes the ration, asks before wild food, and charcoal root cures the poison': async t => {
      await go(t); await calm(t); await t.eval(() => { const m = HK.Match.me, bad = window.__bad = Object.keys(HK.Match.toxic).find(k => HK.Match.toxic[k] === 2); m.give(bad); m.give('ration'); m.give('cure'); m.hunger = 30; });
      await t.key('r'); await t.run(1300); t.check(Math.abs(await me(t, 'hunger') - 75) < 1, 'a ration (45) on 30 left hunger at ' + await me(t, 'hunger')); await t.key('r'); await t.run(1300); t.same(await t.eval(() => [HK.Match.me.slots().some(s => s && s.type === __bad), HK.Match.me.poison]), [true, null], 'the wild food after one press, and poison'); t.check(/check the logbook/i.test(await t.text('#msgs')), 'nothing on screen says to check the logbook');
      await t.key('r'); await t.run(2500); const hp = await me(t, 'hp'); t.check(await t.eval(() => !!HK.Match.me.poison) && hp < 100, 'deadly food did no harm'); await t.eval(() => { const m = HK.Match.me; m.select(m.belt.findIndex(s => s && s.type === 'cure')); }); await t.page.mouse.move(683, 384); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(1400);
      t.same(await me(t, 'poison'), null, 'the poison after charcoal root'); const after = await me(t, 'hp'); await t.run(1500); t.check(await me(t, 'hp') >= after, 'you go on losing health after the cure');
    },
    'the longer a bow is drawn the harder it hits, and without arrows nothing flies': async t => {
      await go(t); t.need(await calm(t, 2), 'no open ground to shoot on'); await t.eval(() => { const m = HK.Match.me; m.give('bow'); m.give('arrows', 2); }); await t.page.mouse.move(683, 384); await t.run(200);
      await foe(t, 4); await t.run(300); await aim(t);
      const shoot = async ms => { const had = await t.eval(() => { __b.hp = 100; return HK.Match.me.arrowsN; }); await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); await t.run(1000); return t.eval(had => [Math.round(100 - __b.hp), had - HK.Match.me.arrowsN], had); };
      const [short, one] = await shoot(400), [full, two] = await shoot(1200), none = await shoot(1200); t.check(short > 0 && full > short * 1.3, `a short draw took ${short} and a full one ${full}`); t.same([one, two], [1, 1], 'arrows a shot costs'); t.same([none, await t.eval(() => HK.Combat.arrows.length)], [[0, 0], 0], 'harm, arrows used and arrows in the air with an empty quiver');
    },
    'you pick up what lies before you, a full belt needs a backpack, and the fallen leave what they carried': async t => {
      await go(t); t.need(await calm(t, 2), 'no open ground to stand on'); await t.eval(() => { for (const id of [...HK.Items.list.keys()]) HK.Items.remove(id); }); await t.page.mouse.move(683, 384); await t.run(200);
      const lay = async type => { await t.eval(type => { const d = HK.Game.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), m = HK.Match.me.pos, x = m.x + d.x, z = m.z + d.z; HK.Match.dropItem({ type, n: 1, x, y: HK.World.h(x, z) + 0.4, z, v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1] }); }, type); await t.run(800); }, take = async type => { await lay(type); await t.key('e'); await t.run(500); };
      const have = () => t.eval(() => HK.Match.me.slots().map(s => s && s.type)), lies = type => t.eval(type => [...HK.Items.list.values()].filter(i => i.type === type).length, type), belt = ['knife', 'sword', 'axe', 'spear'];
      for (const w of belt) await take(w); t.same(await have(), belt, 'the belt after picking up four weapons'); await take('bow'); t.same([await have(), await lies('bow')], [belt, 1], 'the belt, and bows on the ground, after trying to take a fifth'); await take('backpack'); await t.key('e'); await t.run(500); const all = await have(); t.check(all.length > 4 && all.includes('bow') && !await lies('bow'), 'with a backpack you carry ' + all);
      await t.key('2'); await t.run(300); t.same(await me(t, 'item'), belt[1], 'what 2 puts in your hands'); await t.key('q'); await t.run(800); t.same([await me(t, 'item'), await lies(belt[1])], [null, 1], 'your hands, and swords on the ground, after dropping it');
      await t.eval(() => { const b = HK.Match.chars.filter(c => c.isBot && c.alive)[0]; b.belt = b.belt.map(() => null); b.give('cure'); b.hurt(999, { kind: 'fall', w: 'the fall' }, true); }); await t.run(500); t.same(await lies('cure'), 1, 'what the fallen one carried, on the ground');
    },
    'the same blow hurts more on Hard than on Easy, and nobody can strike you twice at once': async t => {
      const level = async v => {
        await t.eval(v => { const s = document.querySelector('#sDiff'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, v); await go(t); t.need(await calm(t, 2), 'no open ground to fight on'); await t.page.mouse.move(683, 384); await t.run(200); await foe(t);
        const skill = await t.eval(() => HK.Match.chars.filter(c => c.isBot).map(c => c.ai.skill)); await t.eval(() => { __b.give('sword'); const C = HK.Combat, f = window.__f ||= C.resolve; C.resolve = (v, cl) => { if (v.isLocal) window.__on = HK.Rig.PART_MULT[cl.part] || 1; return f(v, cl); }; });
        // (what it took, had it met the chest)
        const blow = async () => { await t.eval(() => { HK.Match.me.hp = 100; __b.stamina = 100; HK.Combat.idle(__b); HK.Combat.tryAttack(__b); }); await t.run(900); return t.eval(() => (100 - HK.Match.me.hp) / window.__on); }; const one = await blow(), two = await blow(); await t.run(1700); const three = await blow(); await t.key('Escape'); await t.press('#btnQuit'); return { skill, one, two, three };
      };
      const easy = await level('easy'), hard = await level('hard'); t.check(easy.one > 0 && hard.one > easy.one * 1.1, `the same blow took ${easy.one} on Easy and ${hard.one} on Hard`); t.check(Math.min(...hard.skill) > Math.max(...easy.skill), 'a contender on Hard is no better than one on Easy: ' + JSON.stringify([easy.skill, hard.skill]));
      for (const [w, l] of [['Easy', easy], ['Hard', hard]]) { t.same(l.two, 0, `on ${w}, what the next blow took, right after the first`); t.check(l.three > 0, `on ${w}, a blow two seconds later did nothing`); }
    },
    'a win without a bow gives a title, which stays on until you take it off': async t => {
      const goal = () => t.eval(() => { const g = HK.Goals.state().find(g => g.id === 'nobow'), b = document.querySelector('[data-goal=nobow]'); return [g.done, !!b && b.getAttribute('aria-pressed') === 'true', document.querySelector('#rec').textContent.includes(', ' + g.title)]; });
      const win = async bow => { await go(t); if (bow) { await t.eval(() => { HK.Match.me.give('bow'); }); await t.run(200); } await t.eval(() => HK.Match.chars.filter(c => c.isBot).forEach(c => c.hurt(999, { kind: 'fall', w: 'the fall' }, true))); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await t.eval(() => HK.Match.winner), 'me', 'the winner'); const said = await t.seen('#end .goal'); await t.press('#btnMenu'); return said; };
      t.same([await win(true), await goal()], [false, [false, false, false]], 'after a win with a bow: told on the end screen, reached, worn, beside your name'); t.same([await win(false), await goal()], [true, [true, true, true]], 'after a win without one');
      await t.load(true); t.same(await goal(), [true, true, true], 'after opening the game again: reached, worn, beside your name'); await t.press('#goalSum'); await t.press('[data-goal=nobow]'); t.same(await goal(), [true, false, false], 'after taking it off'); await t.load(true); t.same(await goal(), [true, false, false], 'after taking it off and opening the game again');
    },
    'tapping W twice and holding it makes you run faster, for as long as you have breath': async t => {
      await go(t); t.need(await calm(t), 'no open ground to run on'); await t.page.mouse.move(683, 384); await t.run(200);
      const back = () => t.eval(() => { const m = HK.Match.me; m.pos.set(__at[0], HK.World.h(...__at), __at[1]); m.vel.set(0, 0, 0); m.stamina = 100; }), speed = async () => { await t.run(400); return t.eval(() => [Math.hypot(HK.Match.me.vel.x, HK.Match.me.vel.z), HK.Match.me.stamina]); };
      await back(); await t.page.keyboard.down('w'); const [walk, calmly] = await speed(); await t.page.keyboard.up('w'); await t.run(600); await back(); await t.key('w'); await t.page.keyboard.down('w'); const [run, st] = await speed(); t.check(walk > 1 && run > walk * 1.3, `walking you do ${walk.toFixed(1)} metres a second, running ${run.toFixed(1)}`); t.check(calmly === 100 && st < 98, `of 100 breath, walking left ${calmly} and running ${st.toFixed(1)}`);
      await back(); await t.eval(() => { HK.Match.me.stamina = 1; }); const [out] = await speed(); t.check(Math.abs(out - walk) < 0.3, `out of breath you still do ${out.toFixed(1)}`); await t.page.keyboard.up('w'); await t.run(1500); const rest = await me(t, 'stamina'); t.check(rest > 15, 'after a second and a half of standing still your breath is ' + rest);
    },
    'a bandage mends after a moment and is used up, sleep mends slowly, and an empty stomach never kills': async t => {
      await go(t); t.need(await calm(t), 'no open ground to stand on'); await t.eval(() => { const m = HK.Match.me; m.give('bandage', 2); m.select(m.belt.findIndex(s => s && s.type === 'bandage')); m.hp = 40; }); await t.page.mouse.move(683, 384); await t.run(200);
      const use = async () => { await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(1000); const soon = await me(t, 'hp'); await t.run(1800); return [soon, ...await t.eval(() => [HK.Match.me.hp, HK.Match.me.slots().reduce((n, s) => n + (s && s.type === 'bandage' ? s.n : 0), 0)])]; }, mends = await t.eval(() => HK.ITEMS.bandage.heal);
      t.same(await use(), [40, 40 + mends, 1], 'your health one second into winding a bandage on, after it, and the bandages left'); await t.eval(() => { HK.Match.me.hp = 100; }); t.same(await use(), [100, 100, 1], 'the same when you are not hurt');
      await t.eval(() => { HK.Match.me.hp = 50; }); await t.key('z'); await t.run(4000); const up = await me(t, 'hp'); t.check(await me(t, 'sleeping') && up > 52 && up < 60, `after four seconds of sleep on 50 your health is ${up}`); await t.key(' '); await t.run(1500);
      await t.eval(() => { Object.assign(HK.Match.me, { hp: 16.5, hunger: 0 }); }); await t.run(2000); const low = await me(t, 'hp'); await t.eval(() => { HK.Match.me.hp = 15.2; }); await t.run(4000); const hp = await me(t, 'hp'); t.check(low < 16, 'two seconds with an empty stomach cost nothing'); t.check(hp > 14.5, 'an empty stomach went on to ' + hp);
    },
    'your record keeps your best place, not the last one, and none you came by doing nothing': async t => {
      const nums = async sel => ((await t.text(sel)).match(/\d+/g) || []).map(Number), rec = async () => { await t.press('#btnMenu'); return nums('#rec'); };
      const fall = async (place, took) => { await t.eval(([place, took]) => { const M = HK.Match; if (took) M.mine.dist = 300; M.chars.filter(c => c.isBot).slice(place - 1).forEach(c => c.hurt(999, { kind: 'fall', w: 'the fall' }, true)); M.me.hurt(999, { kind: 'fall', w: 'the fall' }, true); }, [place, took]); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await nums('#endLine'), [place, 12], 'your place and how many there were, on the end screen'); };
      await go(t); await fall(3, false); t.same(await rec(), [1, 0], 'matches, wins and no best place after coming third without doing a thing'); await go(t); await fall(5, true); t.same(await rec(), [2, 0, 5], 'the same after coming fifth, having walked 300 metres'); await go(t); await fall(8, true); t.same(await rec(), [3, 0, 5], 'the same after coming eighth'); await t.load(true); t.same(await nums('#rec'), [3, 0, 5], 'the same after opening the game again');
    },
    'you climb a tree and back down again, a short drop is nothing and a long fall hurts': async t => {
      await go(t); t.need(await calm(t), 'no open ground to stand on'); await t.eval(() => { for (const id of [...HK.Items.list.keys()]) HK.Items.remove(id); });
      t.need(await t.eval(() => { const W = HK.World, m = HK.Match.me; for (const k of W.trees) { if (Math.hypot(k.x, k.z) > 200 || k.perchY - k.y > 7 || k.y < 1) continue; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = k.x + Math.cos(a) * (k.r + 0.6), z = k.z + Math.sin(a) * (k.r + 0.6); if (Math.abs(W.h(x, z) - k.y) > 0.3 || W.nearestTree(x, z, 0.95) !== k || W.support(x, z, k.y + 1) > W.h(x, z) + 0.05) continue; m.pos.set(x, W.h(x, z), z); m.vel.set(0, 0, 0); window.__tree = k; return true; } } return false; }), 'no tree to climb'); await t.run(200);
      const at = () => t.eval(() => [HK.Match.me.onPlat, +(HK.Match.me.pos.y - __tree.y).toFixed(1)]), top = await t.eval(() => +(__tree.perchY - __tree.y).toFixed(1)); t.check(top > 2, 'the branches are only ' + top + ' up'); await t.key('e'); await t.page.keyboard.down('w'); await t.until(() => HK.Match.me.onPlat, 9000); await t.page.keyboard.up('w'); await t.run(300); t.same(await at(), [true, top], 'in the branches, and how high, after E and holding W'); const b = await me(t, 'stamina'); t.check(b < 95, 'the climb cost no breath: ' + b);
      await t.key('e'); await t.until(() => !HK.Match.me.climb && HK.Match.me.grounded, 9000); const [on, y] = await at(); t.check(!on && y < 0.5, `after E again you are ${y} up`); t.same(await me(t, 'hp'), 100, 'your health after climbing up and down');
      const drop = async h => { await t.eval(h => { const m = HK.Match.me; m.hp = 100; m.pos.set(__at[0], HK.World.h(...__at) + h, __at[1]); m.vel.set(0, 0, 0); m.grounded = false; }, h); await t.run(1500); return me(t, 'hp'); }; t.same(await drop(2), 100, 'your health after a drop of two metres'); const hp = await drop(8); t.check(hp < 90 && hp > 0, 'after a fall of eight metres your health is ' + hp);
    },
    'the fog closes in step by step and hurts more the later it is, and it hurries once only three are left': async t => {
      await go(t); t.need(await calm(t, 3), 'no open ground to stand on'); await t.eval(() => { HK.Arena.step = () => {}; }); const wall = () => t.eval(() => { const out = []; for (let s = 0; s <= 1020; s += 10) out.push(Math.round(HK.Match.zoneAt(s).r)); return out; }), later = s => t.eval(s => { HK.Match.t0 -= (s - HK.Match.time()) * 1000; }, s);
      const a = await wall(), last = l => l.findIndex(r => r <= 60) * 10; t.check(a[0] > 200 && a.every((r, i) => !i || r <= a[i - 1]) && a[a.length - 1] === 0 && new Set(a).size > 20, 'the wall’s size every ten seconds: ' + a); t.check(a.some((r, i) => i && i < 60 && r === a[i - 1]) && last(a) > 300, 'the fog never waits, or is all but shut after ' + last(a));
      const hurts = async () => { t.need(await t.eval(() => { const M = HK.Match, W = HK.World, z = M.zoneAt(M.time() + 2); for (let d = 8; d < 60; d += 4) for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = z.x + Math.cos(a) * (z.r + d), y = z.z + Math.sin(a) * (z.r + d); if (W.h(x, y) > 1 && !W.nearestTree(x, y, 2)) { M.me.pos.set(x, W.h(x, y) + 0.05, y); M.me.vel.set(0, 0, 0); M.me.hp = 100; return true; } } return false; }), 'no dry land outside the wall'); await t.run(1000); return 100 - await me(t, 'hp'); };
      await later(100); const early = await hurts(); await t.eval(() => { HK.Match.me.pos.set(__at[0], HK.World.h(...__at), __at[1]); HK.Match.me.hp = 100; }); await t.run(1000); t.same(await wall(), a, 'the wall with four left'); await t.eval(() => { HK.Match.chars.find(c => c.isBot && c.alive).hurt(999, { kind: 'fall', w: 'the fall' }, true); }); await t.run(1000); const b = await wall(); t.check(last(b) > 0 && last(b) < last(a) * 0.85, `with three left the wall is down to sixty metres after ${last(b)} seconds, with four after ${last(a)}`);
      await later(500); const late = await hurts(); t.check(early > 1 && late > early * 1.5, `a second in the fog takes ${early.toFixed(1)} early on and ${late.toFixed(1)} later`);
    },
  },
  online: {
    // (rooms are off for players: see "Opening rooms" in the game's notes)
    join: async (t, room) => { await t.page.addInitScript(() => { window.HK_ONLINE = true; }); await t.load(true); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#btnJoin'); await t.needs(() => !document.querySelector('#lobby').hidden, 12000, 'could not get into the room'); },
    players: () => (document.querySelector('#lobby').hidden ? HK.Match.chars.filter(c => !c.isBot && c.present).length : document.querySelectorAll('#plist li').length),
    then: async (a, b, both) => {
      await a.press('#sBots'); await a.press('#btnStart'); a.need(await both(20000, async () => await a.eval(() => HK.Match.phase === 'play') && await b.eval(() => HK.Match.phase === 'play')), 'the match never began in both windows'); a.same(await a.eval(() => HK.Match.seed), await b.eval(() => HK.Match.seed), 'the forest in the two windows'); await both(1000);
      await b.eval(() => HK.Match.me.hurt(999, { kind: 'fall', w: 'the fall' }, true)); a.need(await both(12000, async () => await a.seen('#end') && await b.seen('#end')), 'the match did not end in both windows when one of two fell'); a.same([await a.text('#endTitle'), await b.text('#endTitle')], ['Last one standing', 'You fell'], 'how it ended in the two windows');
    },
  },
  breaks: [
    { name: 'blades hurt nobody', file: 'js/entity.js', find: 'this.hp -= dmg;', put: 'if (!cl || cl.kind !== \'melee\') this.hp -= dmg;', test: 'a sword wounds whoever it passes through, and the last one standing wins' },
    { name: 'a guard stops nothing', file: 'js/combat.js', find: "if (a.type === 'guard') {", put: 'if (false) {', test: 'a raised guard stops a blow and costs breath, without one it hurts' },
    { name: 'the fog is harmless', file: 'js/match.js', find: "if (out && M.phase === 'play') c.hurt(", put: "if (false) c.hurt(", test: 'the fog hurts outside its wall, not inside, and can put you out' },
    { name: 'charcoal root cures nothing', file: 'js/entity.js', find: 'this.poison = null; this.sickT = 0; if (this.isLocal) HK.emit(', put: 'if (this.isLocal) HK.emit(', test: 'the Eat key takes the ration, asks before wild food, and charcoal root cures the poison' },
    { name: 'every shot is a full one', file: 'js/combat.js', find: 'dmg: HK.lerp(T.ARROW_DMG0, T.ARROW_DMG1, k)', put: 'dmg: T.ARROW_DMG1', test: 'the longer a bow is drawn the harder it hits, and without arrows nothing flies' },
    { name: 'arrows are never used up', file: 'js/combat.js', find: 'c.arrowsN--; c.changed();', put: 'c.changed();', test: 'the longer a bow is drawn the harder it hits, and without arrows nothing flies' },
    { name: 'a backpack holds nothing', file: 'js/entity.js', find: 'const groups = d.kind === \'weapon\' ? [this.belt, this.pack] : [this.pack, this.belt]', put: 'const groups = [this.belt]', test: 'you pick up what lies before you, a full belt needs a backpack, and the fallen leave what they carried' },
    { name: 'the fallen leave nothing', file: 'js/entity.js', find: 'this.dropAll();', put: '', test: 'you pick up what lies before you, a full belt needs a backpack, and the fallen leave what they carried' },
    { name: 'every level hits alike', file: 'js/ai.js', find: 'AI.softer = (c, o) => o.isChar && !o.ai ? lv().hit : 1;', put: 'AI.softer = (c, o) => 0.5;', test: 'the same blow hurts more on Hard than on Easy, and nobody can strike you twice at once' },
    { name: 'blow upon blow', file: 'js/combat.js', find: "if (cl.kind === 'melee' && HK.AI.waits(att, tgt) > 0) return;", put: '', test: 'the same blow hurts more on Hard than on Easy, and nobody can strike you twice at once' },
    { name: 'a bow in your hands is not noticed', file: 'js/goals.js', find: "if (me.item === 'bow') f.bow = true;", put: '', test: 'a win without a bow gives a title, which stays on until you take it off' },
    { name: 'goals are not kept', file: 'js/goals.js', find: 'try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}', put: '', test: 'a win without a bow gives a title, which stays on until you take it off' },
    { name: 'running costs no breath', file: 'js/core.js', find: 'STAM_SPRINT: 8.5', put: 'STAM_SPRINT: 0', test: 'tapping W twice and holding it makes you run faster, for as long as you have breath' },
    { name: 'you run on without breath', file: 'js/entity.js', find: 'inp.mz > 0.3 && this.stamina > 0.5', put: 'inp.mz > 0.3', test: 'tapping W twice and holding it makes you run faster, for as long as you have breath' },
    { name: 'a bandage does nothing', file: 'js/entity.js', find: 'this.hp = Math.min(T.HP, this.hp + d.heal); if (this.isLocal)', put: 'if (this.isLocal)', test: 'a bandage mends after a moment and is used up, sleep mends slowly, and an empty stomach never kills' },
    { name: 'a bandage is wasted on somebody unhurt', file: 'js/entity.js', find: "if (d.kind === 'heal' && this.hp >= T.HP) {", put: 'if (false) {', test: 'a bandage mends after a moment and is used up, sleep mends slowly, and an empty stomach never kills' },
    { name: 'an empty stomach kills', file: 'js/core.js', find: 'STARVE_FLOOR: 15', put: 'STARVE_FLOOR: 0', test: 'a bandage mends after a moment and is used up, sleep mends slowly, and an empty stomach never kills' },
    { name: 'sleep mends nothing', file: 'js/core.js', find: 'SLEEP_HEAL: 1', put: 'SLEEP_HEAL: 0', test: 'a bandage mends after a moment and is used up, sleep mends slowly, and an empty stomach never kills' },
    { name: 'the last place is the best', file: 'js/core.js', find: 'if (!idle && (!o.b || place < o.b)) o.b = place;', put: 'if (!idle) o.b = place;', test: 'your record keeps your best place, not the last one, and none you came by doing nothing' },
    { name: 'standing still gives a best place', file: 'js/core.js', find: 'idle = took === false && place > 1', put: 'idle = false', test: 'your record keeps your best place, not the last one, and none you came by doing nothing' },
    { name: 'nobody gets up into a tree', file: 'js/entity.js', find: 'if (c.h >= top - 0.75 && dh > 0) {', put: 'if (false) {', test: 'you climb a tree and back down again, a short drop is nothing and a long fall hurts' },
    { name: 'no fall hurts', file: 'js/core.js', find: 'FALL_DMG_PER_MS: 7', put: 'FALL_DMG_PER_MS: 0', test: 'you climb a tree and back down again, a short drop is nothing and a long fall hurts' },
    { name: 'the fog never hurries', file: 'js/match.js', find: 'M.chars.length > 3 && M.aliveCount() <= 3', put: 'false', test: 'the fog closes in step by step and hurts more the later it is, and it hurries once only three are left' },
    { name: 'the fog always hurts the same', file: 'js/match.js', find: '(T.ZONE_DPS[zone.idx] || 10)', put: 'T.ZONE_DPS[0]', test: 'the fog closes in step by step and hurts more the later it is, and it hurries once only three are left' },
    { name: 'your record is not kept', file: 'js/core.js', find: 'try { localStorage.setItem(RKEY, JSON.stringify(o)); } catch (e) {}', put: '' },
    { name: 'the pause screen does not stop the match', file: 'js/main.js', find: 'G.paused = on; G.hush();', put: 'G.paused = false; G.hush();' },
  ],
};
