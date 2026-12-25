// Quarry (archived). The page gives no way into its own numbers, so everything here goes through keys, the F3 lines, the hotbar and the saved world.
const GRASS = 1, STONE = 3, COBBLE = 4, LOG = 7, PLANKS = 9, FURNACE = 26, RAW_IRON = 90, COAL = 101, IRON = 102, GEM = 104, BREAD = 129, WOOD_PICK = 130, BED = 230;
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
    { name: 'food does not fill you', find: 'pl.food=Math.min(20,pl.food+food[0]);', put: '', test: 'bread fills the hunger bar, and well fed you heal' },
  ],
};
