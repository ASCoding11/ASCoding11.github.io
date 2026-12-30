// Quarry (archived). The page gives no way into its own numbers, so everything here goes through keys, the F3 lines, the hotbar and the saved world.
const GRASS = 1, STONE = 3, COBBLE = 4, LOG = 7, PLANKS = 9, FURNACE = 26, RAW_IRON = 90, COAL = 101, IRON = 102, GEM = 104, BREAD = 129, WOOD_PICK = 130, BED = 230, CHEST = 35, OBSIDIAN = 58, LAPIS = 94, IRON_PICK = 132, FLINT_STEEL = 301, TNT = 406, SHELF = 23, TABLE = 454, DIAMOND_ARMOUR = [552, 553, 554, 555];
const PLAT = 60, floor = more => [-2, -1, 0, 1, 2].flatMap(x => [-3, -2, -1, 0, 1, 2].map(z => [x, PLAT, z, STONE])).concat(more || []).map(b => b.join()).join(';');
const shaft = [1, 2, 3, 4].flatMap(h => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, z]) => [x, PLAT + h, z, STONE]));      // walls round where you stand, so what you drop stays there
// a world of its own, already saved: you stand on a stone floor high in the air, looking along it
const world = (sv, mode = 'survival') => ({ flags: { 'quarry:name': '"Wren"', 'quarry:mod_aj': '"off"', 'quarry:worlds': JSON.stringify([{ id: 't1', name: 'Test', seed: 7, mode, made: 1, last: 1 }]), 'quarry:w:t1': JSON.stringify({ e: floor(), p: [0.5, PLAT + 1, 0.5, 0, 0], sp: { x: 0.5, y: PLAT + 1, z: 0.5 }, hp: 20, fd: 20, st: 5, t: 0.05, ...sv }) } });
const shown = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
const playing = () => !document.getElementById('hud').hidden && ['menu', 'loading', 'pause', 'dead', 'inv', 'win'].every(i => document.getElementById(i).hidden);
const begin = async t => { await t.press('.world .ghost'); await t.needs(playing, 30000, 'the saved world never opened'); if (!await t.eval(shown, 'debug')) await t.key('F3'); await t.run(300); };
const line = (t, w) => t.eval(w => ((document.querySelector('#debug').textContent.split('\n').find(l => l.startsWith(w)) || '').slice(w.length)).trim(), w);
// (Escape, which in a browser first gives the mouse back)
const pause = t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock()));
// what the world has written down: [[what, how many], …]
const kept = async t => { await pause(t); await t.needs(shown, 2000, 'it did not pause', 'pause'); return t.eval(() => { const s = JSON.parse(localStorage.getItem('quarry:w:t1')); return { bag: s.inv.filter(Boolean).map(a => [a[0], a[1]]), hp: s.hp, food: s.fd }; }); };
const at = async t => (await line(t, 'XYZ:')).split(' / ').map(Number), use = async t => { await t.page.mouse.down({ button: 'right' }); await t.run(60); await t.page.mouse.up({ button: 'right' }); await t.run(400); };
const again = async t => { await t.load(true); await begin(t); };

const slots = async (t, l) => { for (const r of l) { await t.press(`[data-r="${r}"]`); await t.run(400); } }, saved = t => t.eval(() => JSON.parse(localStorage.getItem('quarry:w:t1')));
const CHESTS = 'a chest keeps what you put in when the world is opened again, and gives it all back when you dig it out', WORLDS = 'a world goes only when you press twice, and one that can not be read stays closed, just as it is saved',
  BLAST = 'TNT blows a hole and hurts, and armour takes most of it and wears', ENCHANT = 'an enchantment costs levels and lapis, stays on the tool, and one you have too few levels for is not to be had';
const three = more => { const w = world({}).flags, l = JSON.parse(w['quarry:worlds'])[0]; return { flags: { ...w, 'quarry:worlds': JSON.stringify([{ ...l, last: 3 }, { ...l, id: 't2', name: 'Other', last: 2 }, { ...l, id: 't3', name: 'Third', last: 1 }]), 'quarry:w:t2': w['quarry:w:t1'], 'quarry:w:t3': w['quarry:w:t1'], ...more } }; };
const listed = t => t.eval(() => [...document.querySelectorAll('#worldList .wn b')].map(e => e.textContent)), kept3 = t => t.eval(() => [1, 2, 3].map(i => localStorage.getItem('quarry:w:t' + i)));

const FARMLAND = 238, SEEDS = 240, WHEAT = 128, HOE = 150, SWORD = 147, DUST = 160, LEVER = 168, IRON_DOOR = 214;
const FARM = 'seeds on hoed grass grow into wheat, and dug out too soon they are only seeds again', WIRES = 'a lever at the end of a wire opens an iron door, a hand does not, and it stays open when the world is opened again',
  NETHER = 'a whole frame of obsidian, lit, takes you to the Nether and back out of the same portal', ZOMBIE = 'a zombie comes in the dark and hits until you are dead, and a sword kills it first';
const say = async (t, s) => { await t.key('/'); await t.run(100); await t.page.keyboard.type(s); await t.key('Enter'); await t.run(300); }, mobs = async t => parseInt(await line(t, 'Mobs:')), column = (x, z, id, ...h) => h.map(h => [x, PLAT + h, z, id]), chance = (t, c) => t.eval(c => { Math.random = () => c; }, c);

export default {
  flags: { 'quarry:name': '"Wren"', 'quarry:mod_aj': '"off"' }, limit: 200, plain: true,
  ready: () => !!document.querySelector('#worldList').children.length,
  start: async t => { await t.page.fill('#newName', 'First'); await t.page.fill('#newSeed', '7'); await t.press('#create'); await t.needs(playing, 30000, 'the new world never opened'); await t.key('F3'); await t.run(300); },
  playing, now: () => document.querySelector('#debug').textContent.split('\n').filter(l => /^(Quarry|XYZ|Facing|Time)/.test(l)).map(l => l.replace(/ · \d+ fps/, '')),
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 5, y - 40, 900); await t.drag(260, 300, 330, 380, 400); const [mx, my] = await t.mid('#tMine'); await t.drag(mx, my, mx + 2, my, 1400); await t.press('#tJump'); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(100); await t.page.mouse.move(850, 600); await t.page.mouse.down(); await t.run(1400); await t.page.mouse.up(); await t.key(' ', 200); }
  },
  pause, paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.key('d', 700),
  restart: async t => { await pause(t); await t.press('#leave'); await t.needs(shown, 3000, 'Save & quit did not go back to the title', 'menu'); await t.page.fill('#newName', 'Second'); await t.press('#create'); await t.needs(playing, 30000, 'the second world never opened'); await t.run(300); },
  fresh: () => /Second/.test(document.querySelector('#debug').textContent) && !document.querySelector('#hotbar img'),
  toSave: async t => { await pause(t); await t.press('#leave'); await t.run(200); },
  saves: ['quarry:worlds'], saved: () => [...document.querySelectorAll('#worldList .wn b')].map(e => e.textContent),

  rules: {
    'a log you dig out goes in your bag, and is still gone and still yours when the world is opened again': { spec: world({ e: floor([[0, PLAT + 2, -2, LOG]]) }), test: async t => {
      await begin(t); t.check(/^Oak log/i.test(await line(t, 'Looking at:')), 'you look at: ' + await line(t, 'Looking at:')); await t.page.mouse.down(); await t.run(1500); t.check(/^Oak log/i.test(await line(t, 'Looking at:')), 'a log comes out in a second and a half by hand');
      await t.run(2300); await t.page.mouse.up(); t.same(await line(t, 'Looking at:'), '', 'what is there after digging'); await t.key('w', 450); await t.run(900); t.same((await kept(t)).bag, [[LOG, 1]], 'the bag');
      await again(t); t.same([await line(t, 'Looking at:'), (await kept(t)).bag], ['', [[LOG, 1]]], 'the block and the bag when the world is opened again');
    } },
    'a log makes four planks, and a plank you put down leaves the bag and stays in the world': { spec: world({ inv: [[LOG, 2, 0]], p: [0.5, PLAT + 1, 0.5, 0, -0.6] }), test: async t => {
      await begin(t); await t.key('e'); await t.needs(shown, 2000, 'E did not open the bag', 'inv'); await t.press('[data-r="i:0"]'); await t.run(400); await t.press('[data-r="g:0"]'); await t.run(400); await t.press('[data-r="o"]'); await t.run(400); await t.press('[data-r="i:0"]'); await t.run(200); await t.key('e'); await t.run(300);
      t.same((await kept(t)).bag, [[PLANKS, 4], [LOG, 1]], 'the bag after making planks from one of two logs'); await t.press('#resume'); await t.run(300); await t.key('1'); await t.page.mouse.down({ button: 'right' }); await t.run(60); await t.page.mouse.up({ button: 'right' }); await t.run(400);
      t.check(/planks/i.test(await line(t, 'Looking at:')), 'you put a plank down and look at: ' + await line(t, 'Looking at:')); t.same((await kept(t)).bag, [[PLANKS, 3], [LOG, 1]], 'the bag after putting one down'); await again(t); t.check(/planks/i.test(await line(t, 'Looking at:')), 'the plank is not there when the world is opened again: ' + await line(t, 'Looking at:'));
    } },
    'a long fall kills, spills what you carry, and Respawn brings you back whole to pick it up': { spec: world({ e: floor(shaft), inv: [[GEM, 3, 0]], p: [0.5, 92, 0.5, 0, 0] }), test: async t => {
      await begin(t); await t.needs(shown, 6000, 'a fall of thirty blocks did not kill', 'dead'); t.same(await t.text('#deadMsg'), 'Wren fell from a high place', 'what the screen says'); t.same(await t.eval(() => JSON.parse(localStorage.getItem('quarry:w:t1')).inv.filter(Boolean).length), 0, 'things still in the bag');
      await t.press('#respawn'); await t.needs(playing, 5000, 'Respawn did nothing'); await t.run(1500); const s = await kept(t); t.same([s.hp, s.food, s.bag], [20, 20, [[GEM, 3]]], 'hearts, hunger and the bag after coming back to where it fell');
    } },
    'bread fills the hunger bar, and well fed you heal': { spec: world({ inv: [[BREAD, 2, 0]], hp: 10, fd: 14 }), test: async t => {
      await begin(t); await t.page.mouse.down({ button: 'right' }); await t.run(1900); await t.page.mouse.up({ button: 'right' }); const s = await kept(t); t.same([s.food, s.bag, s.hp], [19, [[BREAD, 1]], 10], 'hunger, bread left and hearts after eating one'); await t.press('#resume'); await t.run(5000); t.same((await kept(t)).hp, 11, 'half hearts four seconds later');
    } },
    'stone dug by hand gives nothing, with a pickaxe a cobblestone, and the pickaxe wears': { spec: world({ e: floor([[0, PLAT + 2, -2, STONE], [0, PLAT + 2, -3, STONE]]), inv: [[WOOD_PICK, 1, 59]] }), test: async t => {
      await begin(t); const see = () => line(t, 'Looking at:'), first = await see(); t.check(/^Stone/.test(first), 'you look at: ' + first); await t.key('2'); await t.page.mouse.down(); await t.run(1500); t.same(await see(), first, 'what you look at after digging a second and a half by hand'); await t.run(6400); await t.page.mouse.up(); await t.run(100);
      const second = await see(); t.check(second !== first && /^Stone/.test(second), 'the first stone should be out, and the second behind it in sight: ' + second); await t.key('1'); await t.page.mouse.down(); await t.run(1400); await t.page.mouse.up(); await t.run(100); t.same(await see(), '', 'what you look at after as long with the pickaxe'); await t.key('w', 600); await t.run(900);
      t.same((await kept(t)).bag, [[WOOD_PICK, 1], [COBBLE, 1]], 'the bag after one stone by hand and one with the pickaxe'); t.same(await t.eval(() => JSON.parse(localStorage.getItem('quarry:w:t1')).inv[0][2]), 58, 'stones left in a pickaxe good for 59');
    } },
    'a furnace makes iron of raw iron and coal, and goes on with it when the world is opened again': { spec: world({ e: floor([[0, PLAT + 2, -2, FURNACE]]), inv: [[RAW_IRON, 2, 0], [COAL, 1, 0]] }), test: async t => {
      const open = async () => { await use(t); await t.needs(shown, 2000, 'the furnace did not open', 'inv'); }, put = async l => { for (const r of l) { await t.press(`[data-r="${r}"]`); await t.run(400); } }, shut = async () => { await t.key('e'); await t.run(300); };
      await begin(t); await open(); await put(['i:0', 'b:0', 'i:1', 'b:1']); await shut(); t.same((await kept(t)).bag, [], 'the bag with everything in the furnace'); await t.press('#resume'); await t.run(10500); await open(); await put(['b:2', 'i:0']); await shut(); t.same((await kept(t)).bag, [[IRON, 1]], 'the bag after some ten seconds');
      await again(t); await t.run(9000); await open(); await put(['b:2', 'i:0']); await shut(); t.same((await kept(t)).bag, [[IRON, 2]], 'the bag another ten seconds on, the world opened again in between');
    } },
    'a bed takes you to the morning, and is where you come back after you die': { spec: world({ e: floor([[0, PLAT + 1, -2, BED], [0, PLAT + 1, -3, BED + 1]]), t: 0.75, p: [0.5, PLAT + 1, 0.5, 0, -0.54], sp: { x: -1.5, y: PLAT + 1, z: 2.5 } }), test: async t => {
      await begin(t); t.check(/night/.test(await line(t, 'Time:')), 'it should be night: ' + await line(t, 'Time:')); await use(t); t.check(await t.eval(shown, 'sleepFade'), 'you used the bed and are not in it'); await t.run(4000); const hour = parseInt(await line(t, 'Time:')); t.check(hour < 1000, `the night (18000) did not pass in four seconds in bed: it is ${hour}`); t.check(!await t.eval(shown, 'sleepFade'), 'it is morning and you are still in bed');
      await t.key('w', 1050); const a = await at(t); t.check(a[1] > PLAT && a[2] > 0, 'you should have walked away from the bed: ' + a); await t.key('/'); await t.run(100); await t.page.keyboard.type('kill'); await t.key('Enter'); await t.needs(shown, 3000, 'you did not die', 'dead'); await t.press('#respawn'); await t.needs(playing, 5000, 'Respawn did nothing'); await t.run(300);
      const b = await at(t); t.check(Math.hypot(b[0] - 0.5, b[2] + 2) < 2.2 && b[1] > PLAT, 'you came back at ' + b + ', and the bed is at 0.5, 61, -2');
    } },
    'in Creative nothing hurts, blocks don\'t run out, and two taps on Space let you fly': { spec: world({ e: floor([[0, PLAT + 2, -2, STONE]]), inv: [[PLANKS, 1, 0]], p: [0.5, 92, 0.5, 0, 0] }, 'creative'), test: async t => {
      await begin(t); await t.run(4000); t.same([await t.eval(shown, 'dead'), (await at(t))[1]], [false, PLAT + 1], 'whether you are dead, and how high up you are, after a fall of thirty blocks'); const see = () => line(t, 'Looking at:'), stone = await see(); await use(t); t.check(/planks/i.test(await see()), 'you put a plank down and look at: ' + await see());
      await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(300); t.same(await see(), stone, 'what you look at after one click on the plank'); const s = await kept(t); t.same([s.bag, s.hp], [[[PLANKS, 1]], 20], 'the bag and your hearts'); await t.press('#resume'); await t.run(300);
      await t.key(' ', 60); await t.run(80); await t.key(' ', 1200); await t.run(1000); const up = (await at(t))[1]; await t.run(1500); t.check(up > PLAT + 4 && Math.abs((await at(t))[1] - up) < 0.6, `two taps on Space, the second held, took you up to ${up}, and a second and a half later you are at ${(await at(t))[1]}`);
    } },
    [CHESTS]: { spec: world({ e: floor([[0, PLAT + 2, -2, CHEST]]), inv: [[GEM, 5, 0], [BREAD, 3, 0]] }), test: async t => {
      const open = async () => { await use(t); await t.needs(shown, 2000, 'the chest did not open', 'inv'); }, shut = async () => { await t.key('e'); await t.run(300); };
      await begin(t); await open(); await slots(t, ['i:0', 'b:3']); await t.page.click('[data-r="i:1"]', { button: 'right' }); await t.run(400); await slots(t, ['b:26']); await shut(); t.same((await kept(t)).bag, [[BREAD, 1]], 'the bag with five gems and the bigger half of three breads in the chest');
      await again(t); await open(); await t.page.click('[data-r="b:26"]', { modifiers: ['Shift'] }); await t.run(400); await shut(); t.same((await kept(t)).bag, [[BREAD, 3]], 'the bag after taking the bread out, the world opened again in between'); await t.press('#resume'); await t.run(300);
      await t.page.mouse.down(); await t.needs(() => !/Looking at: *Chest/i.test(document.querySelector('#debug').textContent), 9000, 'the chest can not be dug out'); await t.page.mouse.up(); await t.key('w', 450); await t.run(1200); t.same((await kept(t)).bag.sort((a, b) => a[0] - b[0]), [[CHEST, 1], [GEM, 5], [BREAD, 3]], 'the bag after digging the chest out');
    } },
    // (the third world is cut off in the middle)
    [WORLDS]: { spec: three({ 'quarry:w:t3': '{"e":"0,60,0,3;1,60' }), test: async t => {
      const del = '.world:nth-child(2) .del', all = await kept3(t); t.same(await listed(t), ['Test', 'Other', 'Third'], 'the worlds at the start'); await t.press(del); t.same((await listed(t)).length, 3, 'worlds after one press on ×'); await t.run(3500); await t.press(del); t.same([await listed(t), await kept3(t)], [['Test', 'Other', 'Third'], all], 'the worlds, and what is saved of them, after another press some seconds later');
      await t.press(del); const left = [['Test', 'Third'], [all[0], null, all[2]]]; t.same([await listed(t), await kept3(t)], left, 'the same after a second press right behind it'); await t.press('.world:nth-child(2) .ghost'); await t.run(4000); t.same([await t.eval(shown, 'menu'), await t.eval(shown, 'hud')], [true, false], 'whether the title and a world are there after pressing Play on the one that can not be read');
      t.check((await t.text('#netMsg')).includes('Third'), 'it says nothing about that world: ' + await t.text('#netMsg')); await t.load(true); t.same([await listed(t), await kept3(t)], left, 'the worlds, and what is saved of them, after opening the game again'); await begin(t); t.check((await line(t, 'Quarry')).includes('Test'), 'the first world does not open: ' + await line(t, 'Quarry'));
    } },
    // (an obsidian room, which no TNT can hurt; not quite full, so no heart comes back)
    [BLAST]: { spec: world({ e: [-2, -1, 0, 1, 2].flatMap(x => [-4, -3, -2, -1, 0, 1, 2].flatMap(z => [PLAT, ...Math.abs(x) === 2 || z === -4 || z === 2 ? [1, 2, 3, 4, 5].map(h => PLAT + h) : []].map(y => [x, y, z, OBSIDIAN]))).concat([[0, PLAT + 2, -2, TNT], [0, PLAT + 2, -3, PLANKS]]).map(b => b.join()).join(';'), inv: [[FLINT_STEEL, 1, 60], ...DIAMOND_ARMOUR.map(id => [id, 1, 300])], fd: 14 }), test: async t => {
      const start = await saved(t), boom = async () => { t.check(/TNT/i.test(await line(t, 'Looking at:')), 'you look at: ' + await line(t, 'Looking at:')); await use(t); t.check(/planks/i.test(await line(t, 'Looking at:')), 'once the TNT is lit you look at: ' + await line(t, 'Looking at:')); const hp = (await kept(t)).hp; await t.press('#resume'); await t.run(2500); t.check(/planks/i.test(await line(t, 'Looking at:')), 'it went off within three seconds'); await t.run(2500); return hp - (await kept(t)).hp; };
      await begin(t); const bare = await boom(), after = await saved(t); t.check(bare >= 6 && bare < 20, `the TNT took ${bare} half hearts of 20`); const has = (s, w) => s.e.includes([0, PLAT + 2, -3, w].join()); t.check(!has(after, PLANKS), 'the planks behind it are still there'); await t.press('#leave'); await t.needs(shown, 3000, 'Save & quit did not go back to the title', 'menu');
      await t.eval(s => localStorage.setItem('quarry:w:t1', JSON.stringify(s)), start); await begin(t); for (const k of ['2', '3', '4', '5']) { await t.key(k); await use(t); } await t.key('1'); await t.run(300); const armed = await boom(), s = await saved(t); t.check(armed > 0 && armed < bare / 2, `in full diamond armour it took ${armed} half hearts, without ${bare}`);
      t.same([s.inv.slice(1, 5), s.inv.slice(36, 40).map(a => a[0])], [[0, 0, 0, 0], DIAMOND_ARMOUR], 'the armour in the bag and on you'); t.check(s.inv.slice(36, 40).every(a => a[2] < 300), 'the armour did not wear: ' + s.inv.slice(36, 40).map(a => a[2])); t.same(s.inv[0][2], 59, 'what is left of a flint and steel good for 60');
    } },
    // (with two bookshelves the third offer costs four levels or more and the first at most three, whatever the numbers drawn)
    [ENCHANT]: { spec: world({ e: floor([[0, PLAT + 2, -2, TABLE], [-2, PLAT + 2, -2, SHELF], [2, PLAT + 2, -2, SHELF]]), inv: [[IRON_PICK, 1, 200], [LAPIS, 5, 0]], xp: 30 }), test: async t => {
      const level = async () => +(await t.text('#xpLvl')) || 0, offers = () => t.eval(() => [...document.querySelectorAll('#eopts .eopt')].map(e => [+(e.querySelector('em') || {}).textContent || 0, !e.classList.contains('no')])), open = async () => { await use(t); await t.needs(shown, 2000, 'the table did not open', 'inv'); await slots(t, ['i:0', 'e:0', 'i:1', 'e:1']); };
      await begin(t); const had = await level(); t.same(had, 3, 'levels at the start'); await open(); const l = await offers(); t.same(l.map(o => o[1]), l.map(o => o[0] > 0 && o[0] <= had), `which of the three can be had, with ${had} levels and prices of ${l.map(o => o[0])}`);
      t.check(l[2][0] >= 4, 'with two bookshelves the third costs ' + l[2][0]); await t.press('#eopts .eopt:nth-child(3)'); await t.run(300); t.same(await offers(), l, 'the offers after pressing one that costs too many levels');
      await t.press('#eopts .eopt:nth-child(1)'); await t.run(300); await t.key('e'); await t.run(300); t.same(await level(), had - 1, 'levels after the first of the three'); await pause(t); await t.run(200); const s = await saved(t), pick = s.inv.find(a => a && a[0] === IRON_PICK); t.check(/^[a-z]+\d/.test(pick[3] || ''), 'the pickaxe is saved as ' + JSON.stringify(pick)); t.same(s.inv.filter(a => a && a[0] === LAPIS).map(a => a[1]), [4], 'lapis left of five');
      await again(t); t.same(await level(), had - 1, 'levels when the world is opened again'); t.same((await kept(t)).bag.length, 2, 'things in the bag'); t.same((await saved(t)).inv.find(a => a && a[0] === IRON_PICK), pick, 'the pickaxe then');
    } },
    [FARM]: { spec: world({ e: floor([[0, PLAT, -2, GRASS]]), inv: [[HOE, 1, 59], [SEEDS, 2, 0]], p: [0.5, PLAT + 1, -0.4, 0, -1] }), test: async t => {
      const see = () => line(t, 'Looking at:'), dig = async () => { await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(1500); }, bag = async () => { const b = (await kept(t)).bag; await t.press('#resume'); await t.run(300); return [SEEDS, WHEAT].map(id => b.filter(a => a[0] === id).reduce((n, a) => n + a[1], 0)); };
      await begin(t); t.check(/^Grass/i.test(await see()), 'you look at: ' + await see()); await t.key('2'); await use(t); t.same(await bag(), [2, 0], 'seeds and wheat after trying to sow on grass'); await t.key('1'); await use(t); t.check(/^Farmland/i.test(await see()), 'after the hoe you look at: ' + await see());
      await t.key('2'); await use(t); t.check(/wheat/i.test(await see()), 'after sowing you look at: ' + await see()); t.same(await bag(), [1, 0], 'seeds and wheat after sowing one'); await dig(); t.same(await bag(), [2, 0], 'seeds and wheat after digging it out at once'); await use(t); t.same(await bag(), [1, 0], 'seeds and wheat after sowing again');
      await t.eval(() => { window.__chance = Math.random; Math.random = () => 0.02; }); await t.run(9000); await t.eval(() => { Math.random = window.__chance; });      // (chance is kind: what can grow grows a step every second)
      await dig(); const [seeds, wheat] = await bag(); t.same(wheat, 1, 'wheat after nine seconds in which it could grow'); t.check(seeds > 1, 'ripe wheat gives no seeds: ' + seeds);
    } },
    // (the wire runs from the lever along the floor to the door; a wall behind it, so that you stay on the floor)
    [WIRES]: { spec: world({ e: floor([...[-4, -5].flatMap(z => [-1, 0, 1].map(x => [x, PLAT, z, STONE])), ...[-3, -2, -1, 0, 1, 2].flatMap(z => [3, 4].map(x => [x, PLAT, z, STONE])), ...column(0, -5, STONE, 1, 2), ...[[8, 1], [9, 2]].map(([v, h]) => [0, PLAT + h, -2, IRON_DOOR + v]), [1, PLAT + 1, -2, DUST], [2, PLAT + 1, -2, DUST], [3, PLAT + 1, -2, LEVER]]), p: [0.5, PLAT + 1, 0.5, 0, -0.56] }), test: async t => {
      const see = () => line(t, 'Looking at:'), go = x => say(t, `tp ${x} ${PLAT + 1} 0.5`), through = async () => { await go(0.5); await t.key('w', 1500); return (await at(t))[2] < -2.3; }, pull = async () => { await go(3.5); t.check(/^Lever/i.test(await see()), 'you look at: ' + await see()); await use(t); };
      await begin(t); t.check(/iron door/i.test(await see()), 'you look at: ' + await see()); await use(t); t.same(await through(), false, 'whether you get through the iron door after using it by hand'); await pull(); t.same(await through(), true, 'whether you get through with the lever on'); await kept(t); await again(t); t.same(await through(), true, 'whether you get through when the world is opened again'); await pull(); t.same(await through(), false, 'whether you get through with the lever off again');
    } },
    // (the second frame has a gap: it is a stone where obsidian should be. In the Nether chance is held still, so that nothing comes near)
    [NETHER]: { spec: world({ e: floor([0, 6].flatMap(o => [...[-1, 0, 1, 2, 3].flatMap(x => [-3, -2, -1, 0, 1, 2].map(z => [o + x, PLAT, z, STONE])), ...[0, 1].flatMap(x => column(o + x, -2, OBSIDIAN, 0, 4)), ...[-1, 2].flatMap(x => column(o + x, -2, OBSIDIAN, 1, 2, 3))]).concat([[8, PLAT + 3, -2, STONE]])), inv: [[FLINT_STEEL, 1, 60]], p: [0.5, PLAT + 1, 0.5, 0, -0.6] }), test: async t => {
      const nether = async () => !!(await line(t, 'Nether:')), walk = async (k, far) => { const z = (await at(t))[2]; await t.page.keyboard.down('Shift'); await t.page.keyboard.down(k); const ok = await t.until(([z, far]) => Math.abs(+document.querySelector('#debug').textContent.split('\n').find(l => l.startsWith('XYZ')).split(' / ')[2] - z) > far, 6000, [z, far]); await t.page.keyboard.up(k); await t.page.keyboard.up('Shift'); await t.run(300); return ok; };
      const across = async (to, words) => { await t.needs(to ? () => /\nNether:/.test(document.querySelector('#debug').textContent) : () => /\nBiome:/.test(document.querySelector('#debug').textContent), 12000, words); await t.needs(playing, 60000, 'the other side never opened'); await t.run(500); };
      await begin(t); await say(t, `tp 6.5 ${PLAT + 1} 0.5`); await use(t); await t.run(300); const has = async x => { const s = (await kept(t), await saved(t)); await t.press('#resume'); await t.run(300); return s.e.split(';').filter(b => b.endsWith(',82') && Math.abs(+b.split(',')[0] - x) < 3).length; }; t.same(await has(6), 0, 'cells of portal in the frame with a gap');
      await say(t, `tp 0.5 ${PLAT + 1} 0.5`); await use(t); t.same(await has(0), 6, 'cells of portal in the whole frame'); await walk('w', 1.7); await across(true, 'ten seconds in the portal and you are not in the Nether'); await chance(t, 0.99); t.check(await walk('s', 0.9), 'there is no room to step out of the portal in the Nether'); await walk('w', 0.6); await across(false, 'the portal in the Nether does not take you back');
      const p = await at(t); t.check(p[0] > -0.1 && p[0] < 2.1 && p[1] === PLAT + 1 && p[2] > -2.2 && p[2] < -0.8, 'you come out at ' + p + ', and the portal you went in by is at 1, 61, -1.5');
    } },
    // (chance is held still: so that a zombie comes, to a place on this narrow floor, and after that nothing to anywhere near)
    [ZOMBIE]: { spec: world({ e: [...Array(23).keys()].flatMap(x => [...Array(21).keys()].map(z => [x - 2, z - 2])).filter(([x, z]) => Math.abs(x * 15 - z * 17) < 70).flatMap(([x, z]) => [PLAT, ...(x === -2 || z === -2 ? [PLAT + 1, PLAT + 2] : [])].map(y => [x, y, z, STONE].join())).join(';'), inv: [[SWORD, 1, 250]], p: [0.5, PLAT + 1, 0.5, Math.atan2(-17, -15), -0.05] }), test: async t => {
      const near = () => /Looking at: zombie/.test(document.querySelector('#debug').textContent), come = async () => { const n = await mobs(t); await chance(t, 0.12); await say(t, 'time set midnight'); await t.needs(n => parseInt(document.querySelector('#debug').textContent.split('Mobs: ')[1]) > n, 4000, 'no zombie comes in the dark', n); await chance(t, 0.99); await t.needs(near, 20000, 'the zombie does not come to you'); };
      await begin(t); await come(); await t.run(1500); const hp = (await kept(t)).hp; await t.press('#resume'); t.check(hp < 20 && hp > 5, `a second and a half beside the zombie, you have ${hp} of 20 half hearts`); const xp = (await saved(t)).xp || 0; let hits = 0; while (hits < 12 && await t.until(near, 3000)) { await t.page.mouse.down(); await t.run(34); await t.page.mouse.up(); await t.run(700); hits++; }
      t.check(hits > 1 && hits < 8, `it took ${hits} blows with an iron sword`); await t.run(3000); await kept(t); const s = await saved(t); await t.press('#resume'); t.check(s.xp > xp, 'the zombie left no experience'); t.check(s.inv[0][2] < 250 && s.inv[0][2] >= 250 - hits, `the sword was good for 250 and is good for ${s.inv[0][2]} after ${hits} blows`);
      await say(t, 'time set day'); await kept(t); await again(t); await come(); await t.needs(shown, 40000, 'the second zombie does not kill you', 'dead'); t.check(/zombie/i.test(await t.text('#deadMsg')), 'the screen says: ' + await t.text('#deadMsg'));
    } },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(playing, 40000, 'could not get into the world'); },
    players: () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab' })); return document.querySelectorAll('#tablist div').length; },
  },
  breaks: [
    { name: 'the pause screen does not stop the world', find: "const running=state==='play'||state==='inv'||state==='chat'||state==='dead'||online;", put: 'const running=true;' },
    { name: 'new worlds are not written down', find: "set(k,v){try{", put: "set(k,v){if(k==='worlds')return true;try{" },
    { name: 'blocks drop nothing', find: 'const drop=B[id].drop;if(drop)', put: 'const drop=0;if(drop)', test: 'a log you dig out goes in your bag, and is still gone and still yours when the world is opened again' },
    { name: 'what you changed in a world is forgotten', find: 'e:world.serialize(),', put: 'e:(session.first=session.first||world.serialize()),', test: 'a log makes four planks, and a plank you put down leaves the bag and stays in the world' },
    { name: 'falls do not hurt', find: "if(cause==='fall'){", put: "if(cause==='fall'){return;", test: 'a long fall kills, spills what you carry, and Respawn brings you back whole to pick it up' },
    { name: 'stone needs no pickaxe', find: 't=heldTool();return !b.tier||(', put: 't=heldTool();return true||(', test: 'stone dug by hand gives nothing, with a pickaxe a cobblestone, and the pickaxe wears' },
    { name: 'tools last for ever', find: 's.d-=n;uiDirty=true;', put: '', test: 'stone dug by hand gives nothing, with a pickaxe a cobblestone, and the pickaxe wears' },
    { name: 'what is in a furnace is forgotten', find: 'fly:pl.fly,bx,ms', put: 'fly:pl.fly,bx:{},ms', test: 'a furnace makes iron of raw iron and coal, and goes on with it when the world is opened again' },
    { name: 'raw iron does not smelt', find: 'const SMELT={[RAW_IRON]:IRON,', put: 'const SMELT={', test: 'a furnace makes iron of raw iron and coal, and goes on with it when the world is opened again' },
    { name: 'the night does not pass in bed', find: "else{dayTime=.001;toast('Good morning');", put: "else{toast('Good morning');", test: 'a bed takes you to the morning, and is where you come back after you die' },
    { name: 'the bed is not where you come back', find: 'pl.bed={x:hx,y:hy,z:hz};toast(', put: 'toast(', test: 'a bed takes you to the morning, and is where you come back after you die' },
    { name: 'blocks run out in Creative', find: "if(!s||mode!=='survival')return;s.n--;", put: 'if(!s)return;s.n--;', test: 'in Creative nothing hurts, blocks don\'t run out, and two taps on Space let you fly' },
    { name: 'a fall hurts in Creative', find: "if(mode!=='survival'||(state!=='play'", put: "if((state!=='play'", test: 'in Creative nothing hurts, blocks don\'t run out, and two taps on Space let you fly' },
    { name: 'chests are not written down', find: 'for(const [k,b] of boxes)bx[k]=packBox(b);', put: "for(const [k,b] of boxes)if(b.k==='f')bx[k]=packBox(b);", test: CHESTS },
    { name: 'a chest dug out takes everything with it', find: "if(box){if(mode==='survival'||true)", put: 'if(box){if(false)', test: CHESTS },
    { name: 'one press deletes a world', find: 'if(del.dataset.armed){worlds=', put: 'if(true){worlds=', test: WORLDS },
    { name: 'a world stays ready to be deleted', find: 'delete del.dataset.armed;', put: '', test: WORLDS },
    { name: 'a deleted world leaves its blocks behind', find: "store.del('w:'+w.id);", put: '', test: WORLDS },
    { name: 'a world that can not be read is opened', find: "if(store.broken('w:'+w.id)){", put: 'if(false){', test: WORLDS },
    { name: 'TNT does not hurt', find: "hurtBy(dmg,pl.x-x,pl.z-z,o.cause||'boom')", put: '0', test: BLAST },
    { name: 'TNT breaks nothing', find: 'edit(X,Y,Z,AIR);removeOther(X,Y,Z,id);gone.push([X,Y,Z]);', put: 'gone.push([X,Y,Z]);', test: BLAST },
    { name: 'armour helps nothing', find: 'pl.hitAt=now;hurt(armorReduce(n,cause),cause);', put: 'pl.hitAt=now;armorReduce(n,cause);hurt(n,cause);', test: BLAST },
    { name: 'armour lasts for ever', find: 's.d-=n;if(s.d<=0){inv.armor[i]=null;', put: 'if(s.d<=0){inv.armor[i]=null;', test: BLAST },
    { name: 'enchanting costs no levels', find: 'spendLevels(o.lapis);l.n-=o.lapis;', put: 'l.n-=o.lapis;', test: ENCHANT },
    { name: 'enchantments are not written down', find: 'const packSt=s=>s?(s.e?', put: 'const packSt=s=>s?(false?', test: ENCHANT },
    { name: 'the levels are not written down', find: 'won:session.won?1:0,xp:pl.xp,', put: 'won:session.won?1:0,', test: ENCHANT },
    { name: 'every enchantment can be had', find: 'lvl>=o.cost&&lap>=o.lapis);', put: 'lap>=o.lapis);', test: ENCHANT },
    { name: 'nothing grows', find: 'edit(x,y,z,id+1);\n    }else if(id===OAK_SAP', put: ';\n    }else if(id===OAK_SAP', test: FARM },
    { name: 'seeds grow anywhere', find: '&&!isFarm(below))return false;', put: '&&false)return false;', test: FARM },
    { name: 'wheat gives wheat before it is ripe', find: 'if(id===WHEAT0+7){dropBlockItem(WHEAT,', put: 'if(true){dropBlockItem(WHEAT,', test: FARM },
    { name: 'a hand opens an iron door', find: 'if(id>=IDOOR)return true;', put: '', test: WIRES },
    { name: 'the wire carries nothing', find: 'if(DP.get(k)<v-1){DP.set(k,v-1);', put: 'if(false){DP.set(k,v-1);', test: WIRES },
    { name: 'the door stays open', find: 'const nv=(v&~2)|(powered?2:0);', put: 'const nv=v|2;', test: WIRES },
    { name: 'a frame with a gap lights too', find: 'if(G(x0-dx,by+j,z0-dz)!==OBSIDIAN||G(x0+dx*w,by+j,z0+dz*w)!==OBSIDIAN)return null;', put: ';', test: NETHER },
    { name: 'a portal takes you nowhere', find: "{travel('nether');return}", put: '{return}', test: NETHER },
    { name: 'a portal works only once', find: 'portalT=Math.max(0,portalT-dt*2);portalCool=false}', put: 'portalT=Math.max(0,portalT-dt*2)}', test: NETHER },
    { name: 'zombies do not hurt', find: "if(best.uid==='me')hurtBy(T.dmg,dx/l,dz/l,m.type);", put: "if(best.uid==='me');", test: ZOMBIE },
    { name: 'a sword is no better than a hand', find: "t.type!=='bow'?t.dmg:1;", put: "t.type!=='bow'?1:1;", test: ZOMBIE },
    { name: 'zombies leave no experience', find: 'function dropXP(x,y,z,n){', put: 'function dropXP(x,y,z,n){return;', test: ZOMBIE },
    { name: 'food does not fill you', find: 'pl.food=Math.min(20,pl.food+food[0]);', put: '', test: 'bread fills the hunger bar, and well fed you heal' },
  ],
};
