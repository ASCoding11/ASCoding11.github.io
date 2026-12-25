// Quarry (archived). The page gives no way into its own numbers, so everything here goes through keys, the F3 lines, the hotbar and the saved world.
const GRASS = 1, STONE = 3, LOG = 7, PLANKS = 9, GEM = 104, BREAD = 129;
const PLAT = 60, floor = more => [-2, -1, 0, 1, 2].flatMap(x => [-3, -2, -1, 0, 1, 2].map(z => [x, PLAT, z, STONE])).concat(more || []).map(b => b.join()).join(';');
const shaft = [1, 2, 3, 4].flatMap(h => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, z]) => [x, PLAT + h, z, STONE]));      // walls round where you stand, so what you drop stays there
// a world of its own, already saved: you stand on a stone floor high in the air, looking along it
const world = sv => ({ flags: { 'quarry:name': '"Wren"', 'quarry:mod_aj': '"off"', 'quarry:worlds': JSON.stringify([{ id: 't1', name: 'Test', seed: 7, mode: 'survival', made: 1, last: 1 }]), 'quarry:w:t1': JSON.stringify({ e: floor(), p: [0.5, PLAT + 1, 0.5, 0, 0], sp: { x: 0.5, y: PLAT + 1, z: 0.5 }, hp: 20, fd: 20, st: 5, t: 0.05, ...sv }) } });
const shown = id => { const e = document.getElementById(id); return !!e && !e.hidden; };
const playing = () => !document.getElementById('hud').hidden && ['menu', 'loading', 'pause', 'dead', 'inv', 'win'].every(i => document.getElementById(i).hidden);
const begin = async t => { await t.press('.world .ghost'); await t.needs(playing, 30000, 'the saved world never opened'); if (!await t.eval(shown, 'debug')) await t.key('F3'); await t.run(300); };
const line = (t, w) => t.eval(w => ((document.querySelector('#debug').textContent.split('\n').find(l => l.startsWith(w)) || '').slice(w.length)).trim(), w);
// (Escape, which in a browser first gives the mouse back)
const pause = t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock()));
// what the world has written down: [[what, how many], …]
const kept = async t => { await pause(t); await t.needs(shown, 2000, 'it did not pause', 'pause'); return t.eval(() => { const s = JSON.parse(localStorage.getItem('quarry:w:t1')); return { bag: s.inv.filter(Boolean).map(a => [a[0], a[1]]), hp: s.hp, food: s.fd }; }); };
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
    { name: 'food does not fill you', find: 'pl.food=Math.min(20,pl.food+food[0]);', put: '', test: 'bread fills the hunger bar, and well fed you heal' },
  ],
};
