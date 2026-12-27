// Escapade
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
const toExit = t => t.eval(() => { const p = __er.G.W.parts.find(p => p.finish); Object.assign(__er.me, { x: p.x, y: p.y - p.hy + 0.1, z: p.z, vx: 0, vy: 0, vz: 0 }); });
const out = async t => { await toExit(t); await t.needs(() => !document.querySelector('#results').hidden, 2500, 'going through the exit did nothing'); };
const prof = t => t.eval(() => JSON.parse(localStorage['escapade:prof']));
// World 1 with every level but the last escaped, in thirty seconds each
const SEVEN = { flags: { 'escapade:prof': JSON.stringify({ best: { class: 30, lab: 30, kitchen: 30, toys: 30, sewer: 30, vault: 30, space: 30 }, st: { class: 3, lab: 3, kitchen: 3, toys: 1, sewer: 1, vault: 1, space: 1 }, esc: 7, deaths: 0 }) } };

export default {
  ready: () => window.__er && __er.G.W,
  start: t => t.press('#playBtn'),
  playing: () => __er.G.mode === 'solo' && !__er.G.paused && !__er.G.overlay && !__er.G.finished,
  now: () => [__er.G.t.toFixed(1), __er.me.x.toFixed(1), __er.me.y.toFixed(1), __er.me.z.toFixed(1)],
  play: async t => { await run(t, 700); if (t.touch) await t.press('#tJump'); else await t.key(' ', 100); await run(t, 500); },
  pause: t => (t.touch ? t.press('#tPause') : t.key('Escape')), paused: () => __er.G.paused, resume: t => t.press('#resume'),
  more: t => run(t, 400),
  restart: async t => { await out(t); await t.fits('the results'); await t.press('#resAgain'); },
  fresh: () => __er.G.t < 1 && __er.G.lv === 0 && !__er.G.finished,
  saves: ['escapade:prof'], saved: () => [__er.prof.best, __er.prof.st, __er.prof.esc],

  rules: {
    'every level of the first world can be escaped': async t => {
      const r = await t.eval(() => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const r = __er.runBot(__er.buildLevel(i, 12345), 0, 400); return [__er.LEVELS[i].name, r.ok, r.ok ? '' : String(r.why).slice(0, 120)]; }));
      for (const [name, ok, why] of r) t.check(ok, `the escaping bot can't get out of ${name}: ${why}`);
    },
    'an escape is kept, with its time and stars, and opens the next level': async t => {
      await t.press('#playBtn'); await t.eval(() => __er.autopilot(true)); await t.needs(() => !document.querySelector('#results').hidden, 60000, 'the bot never got out of the first level'); const id = await t.eval(() => __er.LEVELS[0].id), par = await t.eval(() => __er.LEVELS[0].par), p = await prof(t);
      t.check(p.best[id] > 5 && p.best[id] < 60, `the time saved is ${p.best[id]}`); t.same(p.st[id] & 3, p.best[id] <= par ? 3 : 1, 'stars saved for escaping and for the time'); t.same(p.esc, 1, 'escapes');
      await t.press('#resNext'); t.same(await t.eval(() => __er.G.lv), 1, 'the level after Next level'); await t.load(true); t.same(await t.eval(() => [__er.firstOpen(), __er.unlocked(1), __er.unlocked(2), __er.worldOpen(2)]), [1, true, false, false], 'after opening the game again: where Play goes on, and what is open');
    },
    'the lab door opens to the right code only': async t => {
      await t.eval(() => __er.startLevel(1)); await t.run(300); const [k, code, set] = await t.eval(() => { const W = __er.G.W, p = W.btns.find(p => p.btn.pad), k = p.btn.pad; Object.assign(__er.me, { x: p.x, y: 0.02, z: p.z + p.hz + 0.9, vx: 0, vz: 0 }); return [k, W.codes[k], W.pads[k].set]; }); await t.run(200);
      await t.key('e'); await t.needs(() => !document.querySelector('#keypad').hidden, 600, 'the keypad did not open'); const type = async c => { for (const d of c) await t.press(`#kpKeys button[aria-label="${d}"]`); };
      await type(String((+code + 1111) % 10000).padStart(4, '0')); t.check(!(await t.eval(f => __er.flagOn(__er.G.W, f, __er.G.t), set)), 'a wrong code opened the door'); await t.run(900); await type(code); t.check(await t.eval(f => __er.flagOn(__er.G.W, f, __er.G.t), set), `the right code (${k}) did not open the door`); await t.needs(() => document.querySelector('#keypad').hidden, 1500, 'the keypad stayed on the screen');
    },
    'a fall puts you back at the last checkpoint with what you found': async t => {
      await t.press('#playBtn'); await t.run(200); const cp = await t.eval(() => { const W = __er.G.W, c = W.cps[W.cps.length - 1], it = W.items[0]; Object.assign(__er.me, { x: it.x, y: it.y - 0.5, z: it.z }); return [c.x, c.y, c.z]; }); await t.run(150); const had = await t.eval(() => __er.G.W.st.inv); t.check(Object.keys(had).length === 1, 'the first item was not picked up');
      await t.eval(cp => { Object.assign(__er.me, { x: cp[0], y: cp[1] + 0.05, z: cp[2], vx: 0, vz: 0 }); }, cp); await t.run(200); await t.eval(() => { __er.me.x += 300; }); await t.needs(() => __er.G.respawnAt, 4000, 'falling did nothing'); await t.run(800);
      t.check(await t.eval(cp => Math.hypot(__er.me.x - cp[0], __er.me.z - cp[2]) < 1.5, cp), 'it came back somewhere else than the last checkpoint'); t.same(await t.eval(() => __er.G.W.st.inv), had, 'what you carry after the fall'); t.same((await prof(t)).deaths, 1, 'falls saved');
    },
    'only a faster escape is a new best': async t => {
      const go = async sec => { await t.eval(() => __er.startLevel(0)); await t.run(200); await t.eval(sec => { __er.G.startT = __er.G.t - sec; }, sec); await out(t); const p = await prof(t); return p.best[await t.eval(() => __er.LEVELS[0].id)]; };
      const a = await go(30); t.check(a >= 30 && a < 30.5, `thirty seconds saved as ${a}`); t.same(await go(40), a, 'the best after a slower escape'); t.check((await t.text('#resTime')).includes('Best 0:30'), `the results say ${await t.text('#resTime')}`); const c = await go(20); t.check(c >= 20 && c < 20.5, `the best after a faster escape is ${c}`);
    },
    'the later worlds can be escaped too, with their ice, carts, water, belts, cannons and rings of fire': async t => {
      for (const [w, ...ids] of [[2, 'ice', 'temple', 'gale'], [3, 'ddmine', 'ddflood', 'ddpump'], [4, 'turbine'], [5, 'balloonfest', 'orbiter'], [6, 'dreamwalk', 'gauntlet']]) {
        await t.eval(w => { window.__world = ''; __er.ensureWorld(w).then(() => { __world = 'ok'; }, e => { __world = String(e); }); }, w); await t.until(() => __world, 3000); t.same(await t.eval(() => __world), 'ok', 'loading World ' + w);
        for (const id of ids) { const [name, ok, why] = await t.eval(id => { const i = __er.LEVELS.findIndex(l => l && l.id === id); if (i < 0) return [id, false, 'no such level']; const r = __er.runBot(__er.buildLevel(i, 12345), 0, 200); return [__er.LEVELS[i].name, r.ok, String(r.why).slice(0, 120)]; }, id); t.check(ok, `the escaping bot can't get out of ${name} in World ${w}: ${why}`); }
      }
    },
    'the gem and the target time are a star each, kept once you have escaped with them': async t => {
      const gem = async () => { await t.eval(() => { const g = __er.G.W.items.find(p => p.item === 'gem'); Object.assign(__er.me, { x: g.x, y: g.y - 0.5, z: g.z, vx: 0, vy: 0, vz: 0 }); }); await t.needs(() => __er.G.gemRun, 500, 'the gem was not picked up'); }, stars = async () => [(await prof(t)).st[await t.eval(() => __er.LEVELS[0].id)], await t.eval(() => [...document.querySelectorAll('#resStars > div')].map(e => e.classList.contains('on')))];
      const go = async (slow, withGem) => { await t.eval(() => __er.startLevel(0)); await t.run(200); await t.eval(slow => { __er.G.startT = __er.G.t - __er.LEVELS[0].par - (slow ? 5 : -5); }, slow); if (withGem) await gem(); await out(t); return stars(); };
      await t.press('#playBtn'); await t.run(200); await gem(); await t.key('Escape'); await t.press('#leave'); t.same([await t.text('#pgStars'), await t.eval(() => __er.totalStars())], ['0', 0], 'stars after finding the gem and leaving without escaping');
      t.same(await go(true, true), [5, [true, false, true]], 'stars after a slow escape with the gem, saved and on the results'); t.same(await go(false, false), [7, [true, true, true]], 'stars after a fast escape without it'); t.same(await go(true, false), [7, [true, false, true]], 'stars after a slow escape without it'); await t.load(true); t.same(await t.text('#pgStars'), '3', 'stars on the menu after opening the game again');
    },
    'escaping the last level of World 1 opens World 2, and gives the world its total time': { spec: SEVEN, test: async t => {
      const open = () => t.eval(() => [...document.querySelectorAll('#wlds > button')].slice(0, 3).map(b => !b.disabled)); await t.press('#levelsBtn'); t.same(await open(), [true, false, false], 'the first three worlds, open or not'); await t.press('#wlds > button:nth-child(1)'); await t.press('#lvls > button:nth-child(8)'); t.same(await t.eval(() => [__er.G.lv, __er.G.mode]), [7, 'solo'], 'the level after clicking the eighth of World 1');
      await t.run(200); await t.eval(() => { __er.G.startT = __er.G.t - 40; }); await out(t); await t.press('#resNext'); await t.needs(() => __er.G.lv === 8 && !__er.G.overlay && __er.G.W, 5000, 'World 2 did not start from the results'); await t.key('Escape'); await t.press('#leave'); await t.load(true); const best = Object.values((await prof(t)).best), sum = best.reduce((a, b) => a + b, 0); t.same(best.length, 8, 'levels with a best time');
      const [m, s] = (await t.text('#pgTotal')).split(':'); t.check(Math.abs(+m * 60 + +s - sum) < 0.1, `World 1 total on the menu: ${m}:${s}, and the best times add up to ${sum.toFixed(1)} seconds`); t.same((await t.text('#pgCleared')).split('/')[0], '8', 'levels escaped on the menu'); await t.press('#levelsBtn'); t.same(await open(), [true, true, false], 'the first three worlds, open or not, the game opened again');
    } },
    'the pantry opens to the recipe in its order, and a wrong button starts it over': async t => {
      await t.eval(() => __er.startLevel(2)); await t.run(300); const { order, set, other } = await t.eval(() => { const W = __er.G.W, { order, set } = W.seqs.recipe; return { order, set, other: W.btns.map(p => p.btn.sym).find(s => s && !order.includes(s)) }; });
      const cook = async l => { for (const s of l) { await t.eval(s => { const p = __er.G.W.btns.find(p => p.btn.sym === s); Object.assign(__er.me, { x: p.stand[0], y: 0.02, z: p.stand[1], vx: 0, vy: 0, vz: 0 }); }, s); await t.run(100); await t.key('e'); await t.run(50); } return t.eval(f => __er.flagOn(__er.G.W, f, __er.G.t), set); };
      t.same(order.length, 3, 'things in the recipe'); t.same(await cook([...order].reverse()), false, 'the pantry after the recipe backwards'); t.same(await cook([order[0], order[1], other, order[2]]), false, 'the pantry with something else in between'); t.same(await cook(order), true, 'the pantry after the recipe in its order');
    },
    'red kills: the floor, a low beam, and a curtain while it is lit but not while it is out': async t => {
      // put down facing it, and W held for as long as it takes to walk through
      const go = async (x, z, ms) => { const n = await t.eval(([x, z]) => { Object.assign(__er.me, { x, y: 0.02, z, vx: 0, vy: 0, vz: 0 }); return __er.G.deaths; }, [x, z]); await t.key('w', ms); const r = await t.eval(n => [__er.G.deaths - n, __er.me.z], n); if (r[0]) await t.needs(() => !__er.G.respawnAt && !__er.me.dead, 2000, 'it never came back'); return r; };
      const curtain = on => t.needs(on => { const { W, t } = __er.G, k = W.byName.get('cur0').timed; return Escapade.phaseOn(k, t + 0.05) === on && Escapade.phaseOn(k, t - 0.05) !== on; }, 6000, 'the curtain never went ' + (on ? 'on' : 'off'), on);
      await t.press('#playBtn'); await t.run(200); t.same((await go(3, -4.8, 300))[0], 1, 'falls after walking onto the red floor of the first level'); await t.eval(() => __er.startLevel(1)); await t.run(200); t.same((await go(0, -15.3, 300))[0], 1, 'falls after walking into the low beam in the lab');
      await curtain(true); t.same((await go(0, -4.8, 300))[0], 1, 'falls after walking into the curtain while it is lit'); await curtain(false); const [n, z] = await go(0, -4.8, 300); t.same(n, 0, 'falls after walking through it while it is out'); t.check(z < -6.6, `it never got through: it is at ${z.toFixed(1)}, and the curtain is at -6`);
    },
    'in the sewer the valve holds the gate open for a few seconds, and a fall shuts it': async t => {
      const at = (x, z) => t.eval(([x, z]) => { Object.assign(__er.me, { x, y: 0.02, z, vx: 0, vy: 0, vz: 0 }); }, [x, z]), through = async () => { await at(-4, -43); await t.key('w', 350); return t.eval(() => __er.me.z < -44.6); }, valve = async () => { await at(-4.2, -35.8); await t.run(100); await t.key('e'); };
      await t.eval(() => __er.startLevel(4)); await t.run(300); const sec = await t.eval(() => __er.G.W.byName.get('valve').btn.dur); t.same(await through(), false, 'walking through the gate before the valve is turned'); await valve(); t.same(await through(), true, 'walking through right after turning it'); await t.run(sec * 1000 - 1600); t.same(await through(), true, `the same nearly ${sec} seconds later`); await at(-4, -40.5); await t.run(1500); t.same(await through(), false, 'the same after its time is up');
      await valve(); t.same(await through(), true, 'walking through after turning it again'); await t.key('r'); await t.needs(() => __er.G.respawnAt, 500, 'R did not start it over'); await t.needs(() => !__er.G.respawnAt, 2000, 'it never came back'); t.same(await through(), false, 'walking through after starting over from the checkpoint');
    },
    'the Warden’s door opens after all three switches, and a switch stays on after a fall': async t => {
      const press = async s => { await t.eval(s => { const p = __er.G.W.btns.find(p => p.btn.set === s); Object.assign(__er.me, { x: p.stand[0], y: 3.42, z: p.stand[1], vx: 0, vy: 0, vz: 0 }); }, s); await t.run(100); await t.key('e'); await t.run(50); }, through = async () => { await t.eval(() => { Object.assign(__er.me, { x: 0, y: 0.02, z: -42.6, vx: 0, vy: 0, vz: 0 }); }); await t.key('w', 350); return t.eval(() => __er.me.z < -44.6); };
      await t.eval(() => __er.startLevel(7)); await t.run(300); await press('s3'); await press('s1'); t.same(await through(), false, 'walking out with two of the three switches on'); await t.key('r'); await t.needs(() => __er.G.respawnAt, 500, 'R did not start it over'); await t.needs(() => !__er.G.respawnAt, 2000, 'it never came back');
      t.same(await through(), false, 'the same after a fall'); await press('s2'); t.same(await through(), true, 'walking out with the third switch on, the other two pressed before the fall');
    },
    'the block goes home after a fall until it is on the star, and on the star it opens the door': async t => {
      const at = (x, z) => t.eval(([x, z]) => { Object.assign(__er.me, { x, y: 0.02, z, vx: 0, vy: 0, vz: 0 }); }, [x, z]), block = () => t.eval(() => { const c = __er.G.W.byName.get('block'); return [+c.x.toFixed(1), +c.z.toFixed(1)]; }), through = async () => { await at(6, -26.6); await t.key('w', 350); return t.eval(() => __er.me.z < -28.6); };
      const push = async (key, fn, text) => { await t.page.keyboard.down(key); const ok = await t.until(fn, 6000); await t.page.keyboard.up(key); await t.run(300); t.need(ok, text); }, fall = async () => { await t.key('r'); await t.needs(() => __er.G.respawnAt, 500, 'R did not start it over'); await t.needs(() => !__er.G.respawnAt, 2000, 'it never came back'); };
      await t.eval(() => __er.startLevel(3)); await t.run(300); const home = await block(); await at(-10, -11); await push('d', () => __er.G.W.byName.get('block').x > -6, 'walking into the block does not push it'); await fall(); t.same(await block(), home, 'where the block is after being pushed halfway and a fall'); t.same(await through(), false, 'walking through the door meanwhile');
      await at(-10, -11); await push('d', () => __er.G.W.byName.get('block').x > -4.05, 'the block never got level with the star'); await at(-4, -8.4); await push('w', () => __er.flagOn(__er.G.W, 'block', __er.G.t), 'the block is on the star and nothing happened'); const star = await block(); await fall(); t.same(await block(), star, 'where the block is after another fall, once it is on the star'); t.same(await through(), true, 'walking through the door with the block on the star');
    },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __er.G.mode === 'online' && __er.Net.refs && __er.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__er.Net.others.keys()].filter(k => __er.Net.live(k)).length,
    // the same level with the same codes for both, and an escape in one window shows in the other (one under 3 s would not count)
    then: async (a, b, both) => {
      a.need(await both(14000, async () => await a.eval(() => __er.G.room && __er.G.t > 4) && await b.eval(() => __er.G.room && __er.G.t > 4)), 'the round did not start in both windows'); const r = t => t.eval(() => [__er.G.room, __er.G.lv, __er.G.W.seed]); a.same(await r(b), await r(a), 'the round in the second window');
      await toExit(a); await both(1500); a.check(await b.eval(id => (__er.Net.others.get(id).f || {}).ms > 0, a.uid), 'the first window escaped and the second never heard'); await b.key('Escape'); a.check(/^1Tester0/.test(await b.text('#roomList li')), `the room list in the second window begins “${await b.text('#roomList li')}”`);
    },
  },
  breaks: [
    { name: 'nobody gets out of the water', find: 'LEAP:12.6', put: 'LEAP:4', test: 'the later worlds can be escaped too, with their ice, carts, water, belts, cannons and rings of fire' },
    { name: 'cannons do not fire', find: 'w5Launch(pl,w5Aim(p,t),t);st.used', put: 'st.used', test: 'the later worlds can be escaped too, with their ice, carts, water, belts, cannons and rings of fire' },
    { name: 'the gem is worth no star', find: '|(G.gemRun?4:0)', put: '', test: 'the gem and the target time are a star each, kept once you have escaped with them' },
    { name: 'a slower escape takes a star back', find: 'const mask=old|1|', put: 'const mask=1|', test: 'the gem and the target time are a star each, kept once you have escaped with them' },
    { name: 'World 2 stays shut', find: 'escaped(WORLDS[n-2].ids[WPL-1])||', put: '', test: 'escaping the last level of World 1 opens World 2, and gives the world its total time' },
    { name: 'the recipe goes in any order', find: 'if(!s.every((v,i)=>v===g.order[i])){st.seq[a.seq]=[];', put: 'if(g.order.indexOf(a.sym)<0){st.seq[a.seq]=[];', test: 'the pantry opens to the recipe in its order, and a wrong button starts it over' },
    { name: 'a wrong button is forgiven', find: 'if(!s.every((v,i)=>v===g.order[i])){st.seq[a.seq]=[];', put: 'if(!s.every((v,i)=>v===g.order[i])){s.pop();', test: 'the pantry opens to the recipe in its order, and a wrong button starts it over' },
    { name: 'jumps are lower', find: 'JUMP_V:17.6', put: 'JUMP_V:14', test: 'every level of the first world can be escaped' },
    { name: 'stars are not kept', find: 'prof.st[d.id]=mask;', put: '', test: 'an escape is kept, with its time and stars, and opens the next level' },
    { name: 'any code opens the door', find: 'if(String(code)===W.codes[k]){', put: 'if(true){', test: 'the lab door opens to the right code only' },
    { name: 'a fall takes what you found', find: "W.st.seq={};W.st.lastStep='';", put: "W.st.seq={};W.st.inv={};W.st.lastStep='';", test: 'a fall puts you back at the last checkpoint with what you found' },
    { name: 'any time is a new best', find: 'const nb=!pb||tm<pb;', put: 'const nb=true;', test: 'only a faster escape is a new best' },
    { name: 'the pause does not stop the clock', find: "G.paused=G.mode!=='online';", put: 'G.paused=false;' },
    { name: 'nothing is saved', find: "function saveProf(){store.set('prof',prof)}", put: 'function saveProf(){}' },
    { name: 'the room does not hear of an escape', find: "Net.upd({f:G.room.rr+':'", put: "void({f:G.room.rr+':'", test: 'online' },
    { name: 'red does nothing', find: 'if(xzDist(p,b,pl.x,pl.z,_h)<P.R+.04){pl.dead=true;', put: 'if(false){pl.dead=true;', test: 'red kills: the floor, a low beam, and a curtain while it is lit but not while it is out' },
    { name: 'a curtain that is out still kills', find: 'return p.kill&&(!p.timed||phaseOn(p.timed,t))&&', put: 'return p.kill&&', test: 'red kills: the floor, a low beam, and a curtain while it is lit but not while it is out' },
    { name: 'the gate stays open', find: 'if(a.timed){st.f[a.timed]=t+a.dur;', put: 'if(a.timed){st.f[a.timed]=true;', test: 'in the sewer the valve holds the gate open for a few seconds, and a fall shuts it' },
    { name: 'a fall leaves the gate open', find: "if(typeof W.st.f[k]==='number')delete W.st.f[k];", put: '{}', test: 'in the sewer the valve holds the gate open for a few seconds, and a fall shuts it' },
    { name: 'two switches are enough', find: "['p3',n>=3]", put: "['p3',n>=2]", test: 'the Warden’s door opens after all three switches, and a switch stays on after a fall' },
    { name: 'a fall takes the switches back', find: "if(typeof W.st.f[k]==='number')delete W.st.f[k];", put: 'delete W.st.f[k];', test: 'the Warden’s door opens after all three switches, and a switch stays on after a fall' },
    { name: 'the block stays where you left it', find: 'if(!c.locked){c.x=c.home[0];c.z=c.home[1];c.sv=null}', put: '{}', test: 'the block goes home after a fall until it is on the star, and on the star it opens the door' },
    { name: 'the block goes home from the star too', find: 'if(!c.locked){c.x=c.home[0];', put: '{c.x=c.home[0];', test: 'the block goes home after a fall until it is on the star, and on the star it opens the door' },
  ],
};
