// Tumble Trials
const lv = (t, id) => t.eval(id => __ko.LEVELS.findIndex(l => l.id === id), id);
// a show with these rounds ([round, how many go on], ...), and a short wait before GO
const show = async (t, ...rounds) => {
  const plan = []; for (const [id, q] of rounds) plan.push({ lv: await lv(t, id), q });
  await t.eval(plan => { const rs = __ko.newShow({ set: { mx: 16, len: 1, bots: 1, col: 1 } }); for (const p of plan) p.kind = __ko.LEVELS[p.lv].kind; Object.assign(rs, { plan, lv: plan[0].lv, qn: plan[0].q, go: __ko.now() + 600 }); __ko.setRS(rs); }, plan);
  await t.needs(() => __ko.roundT() > 0.1, 3000, 'the round did not start');
};
const run = async (t, ms) => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x, y - 45, ms); } else await t.key('w', ms); };
// stand in front of the finish line, facing it
const atLine = t => t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'fin'), b = __ko.me.b; b.pos.set((z.min[0] + z.max[0]) / 2, z.min[1] + 2.1, z.max[2] + 2); b.vel.set(0, 0, 0); __ko.camYaw = 0; });
const drop = (t, who) => t.eval(who => { for (const e of __ko.ents.values()) if (who === 'bots' ? !e.isMe : e.isMe) { e.b.pos.set(60, __ko.L.kill + 1, 60); e.b.vel.set(0, 0, 0); } }, who);
const stats = t => t.eval(() => JSON.parse(localStorage['tumble-stats'] || '{}'));
const podium = async (t, words) => { await t.needs(() => !document.querySelector('#podium').hidden, 9000, words); await t.run(50); return t.eval(() => __ko.G.rs.win.map(i => __ko.G.rs.ro[i])); };
const CROWN = 'in Crown Dash the first to touch the crown wins, and when the time is up whoever got furthest', HEX = 'a honeycomb tile falls away a second after you step on it, and below the last floor the crown goes to the other one', LAST = 'a survival sends on everyone still up when the time runs out, or ends once few enough are left', LOOK = 'your look, your name and the practice round you picked are kept, and your bean wears them';
const LEDGE = 'computer players spread out along the ledge on Springboard Skyway';

export default {
  ready: () => window.__ko && __ko.L,
  start: async t => { await t.press('#solo'); t.need(await t.eval(() => __ko.ents.size) === 16, 'a solo show is 16 contestants'); await show(t, ['whirl', 12], ['dish', 8], ['spin', 1]); },
  playing: () => __ko.G.mode === 'solo' && !__ko.G.paused && __ko.me && __ko.G.rs.ph === 'round' && __ko.roundT() > 0,
  now: () => [__ko.roundT().toFixed(1), ...__ko.me.b.pos.toArray().map(v => v.toFixed(1))],
  play: async t => { await run(t, 900); if (t.touch) await t.press('#tJump'); else await t.key(' ', 60); await run(t, 700); },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __ko.G.paused, resume: t => t.press('#resume'),
  more: t => run(t, 500),
  // win a final, then Rematch
  restart: async t => { await show(t, ['spin', 1]); await drop(t, 'bots'); await t.needs(() => !document.querySelector('#podium').hidden, 9000, 'no podium after the final'); await t.fits('the podium'); await t.press('#rematch'); await t.run(300); await t.eval(() => { __ko.G.rs.go = __ko.now() + 300; }); },
  fresh: () => __ko.G.rs.rn === 0 && __ko.roundT() < 1 && __ko.G.rs.pl.length === 16,
  saves: ['tumble-stats'], saved: () => [JSON.parse(localStorage['tumble-stats'] || '{}'), document.querySelector('#stW').textContent],

  rules: {
    'over the line in time goes through, and counts': async t => {
      await t.press('#solo'); await show(t, ['whirl', 2], ['spin', 1]); await atLine(t); await run(t, 700); await t.needs(() => __ko.G.rs.q.length, 2000, 'crossing the line did nothing');
      t.same(await t.eval(() => __ko.G.rs.ro[__ko.G.rs.q[0]]), 'me', 'the first one through'); t.check((await t.text('#banner')).includes('QUALIFIED'), `the banner says “${await t.text('#banner')}”`); const s = await stats(t); t.same([s.q, s.w], [1, 0], 'rounds you qualified from, and crowns');
    },
    'too late in a race is out, and the show goes on without you': async t => {
      await t.press('#solo'); await show(t, ['whirl', 8], ['spin', 1]); await t.eval(() => { for (const e of __ko.ents.values()) if (!e.isMe) e.b.pos.z -= 30; __ko.G.vt += 149600; }); await t.needs(() => __ko.G.rs.ph === 'results', 3000, 'the race did not end when its time was up');
      t.same(await t.eval(() => [__ko.G.rs.q.length, __ko.G.rs.x.includes(__ko.G.rs.ro.indexOf('me'))]), [8, true], 'how many go through, and you are out'); await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results after the race'); t.same(await t.eval(() => document.querySelector('#results').dataset.stamp), 'KNOCKED OUT', 'the stamp on the results');
      await t.needs(() => __ko.G.rs.rn === 1 && __ko.G.rs.ph === 'round', 9000, 'the next round never came'); t.same(await t.eval(() => [__ko.ents.size, !!__ko.me]), [8, false], 'who is in the final'); t.same((await stats(t)).q, 0, 'rounds you qualified from');
    },
    'the slime sends you back to the last checkpoint in a race': async t => {
      await t.press('#solo'); await show(t, ['whirl', 12], ['spin', 1]); const z = await t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'cp' && z.idx === 1), s = z.spawns[0]; __ko.me.b.pos.set(s[0], s[1] + 0.1, s[2]); return s[2]; }); await t.run(100); t.same(await t.eval(() => __ko.me.cp), 1, 'the checkpoint');
      await t.eval(() => { __ko.me.b.pos.set(40, __ko.L.kill + 1, 40); }); await t.needs(() => __ko.me.hidden, 1500, 'the slime did nothing'); await t.needs(() => !__ko.me.hidden, 3000, 'it never came back from the slime');
      const at = await t.eval(() => __ko.me.b.pos.z); t.check(Math.abs(at - z) < 6, `came back at ${at.toFixed(1)}, the checkpoint is at ${z}`); t.check(await t.eval(() => !__ko.me.out), 'the slime knocked you out of a race');
    },
    'the slime ends a survival for you': async t => {
      await t.press('#solo'); await show(t, ['dish', 8], ['spin', 1]); await drop(t, 'me'); await t.needs(() => __ko.G.rs.x.length, 2000, 'falling did not count'); t.same(await t.eval(() => [__ko.G.rs.ro[__ko.G.rs.x[0]], __ko.me.out, __ko.me.hidden]), ['me', true, true], 'who is out'); await t.run(1500); t.check(await t.eval(() => __ko.me.hidden), 'you came back after being knocked out');
    },
    'the last one standing wins the crown, and it is kept': async t => {
      await t.press('#solo'); await show(t, ['spin', 1]); await drop(t, 'bots'); await t.needs(() => !document.querySelector('#podium').hidden, 9000, 'no podium after the final'); t.same(await t.text('#podTitle'), 'You win the crown!', 'the podium');
      const s = await stats(t); t.same([s.g, s.w], [1, 1], 'shows and crowns saved'); await t.load(true); t.same([await t.text('#stG'), await t.text('#stW')], ['1', '1'], 'shows and crowns on the menu after opening the game again');
    },
    'practice keeps the best time': async t => { // (the next go comes 3.6 s after the line, and its GO 3.4 s later)
      const go = async late => { await t.needs(() => __ko.G.mode === 'practice' && !__ko.me.fin && __ko.roundT() > 0.1, 8000, 'the practice round did not start'); await t.eval(late => { __ko.G.vt += late * 1000; }, late); await t.run(100); await atLine(t); await run(t, 700); await t.needs(() => __ko.me.fin, 1500, 'crossing the line did nothing'); return t.eval(() => +localStorage['tumble-best-whirl']); };
      await t.press('#practice'); const a = await go(20); t.check(a > 20000 && a < 22000, `about 20.5 seconds, saved as ${a}`); t.same([await go(40), await go(5) < a], [a, true], 'the best after a slower run, and after a faster one');
    },
    [CROWN]: async t => {
      // on the spot under the crown: `low` once it is within reach, else while it is right up
      const under = (who, low) => t.needs(([who, low]) => { const L = __ko.L, z = __ko.World.zones.find(z => z.type === 'fin'), e = __ko.ents.get(who), y = z.max[1] - 0.95, all = Array.from({ length: 80 }, (_, i) => L.crownY(i / 10)), bottom = Math.min(...all); if (low ? y > bottom + 0.3 : y < Math.max(...all) - 0.3) return false; e.b.pos.set((z.min[0] + z.max[0]) / 2, bottom - 1.05, (z.min[2] + z.max[2]) / 2); e.b.vel.set(0, 0, 0); return true; }, 8000, 'the crown never comes down', [who, low]);
      await t.press('#solo'); await show(t, ['crown', 1]); await under('me', false); await t.run(500); t.same(await t.eval(() => __ko.G.rs.q.length), 0, 'winners while the crown is out of reach'); await t.needs(() => __ko.G.rs.q.length, 5000, 'touching the crown did nothing'); t.same(await podium(t, 'no podium after the crown was touched'), ['me'], 'who won with the crown');
      await show(t, ['crown', 1]); await under('b3', true); t.same(await podium(t, 'no podium after a bot touched the crown'), ['b3'], 'who won when a bot was first'); let s = await stats(t); t.same([s.g, s.w], [2, 1], 'shows and crowns after one won and one lost');
      await show(t, ['crown', 1]); await t.eval(() => { const z = __ko.World.zones.find(z => z.type === 'cp' && z.idx === 2), p = z.spawns[0]; __ko.me.b.pos.set(p[0], p[1] + 0.1, p[2]); __ko.me.b.vel.set(0, 0, 0); __ko.G.vt += (__ko.L.def.time - __ko.roundT()) * 1000 - 300; }); t.same(await podium(t, 'no podium when the time was up'), ['me'], 'who won when the time was up'); s = await stats(t); t.same([s.g, s.w], [3, 2], 'shows and crowns after the third');
    },
    [HEX]: async t => {
      // you on the tile in the middle of the top floor, one bot on the far edge, and the others gone
      await t.press('#solo'); await show(t, ['hex', 1]); await t.eval(() => { const top = __ko.L.tiles.filter(q => q.li === 0), far = q => Math.hypot(q.x, q.z), put = (e, q) => { e.b.pos.set(q.x, q.y + 0.05, q.z); e.b.vel.set(0, 0, 0); }; top.sort((a, b) => far(a) - far(b)); window.__tile = top[0]; for (const [id, e] of __ko.ents) if (id === 'me') put(e, top[0]); else if (id === 'b0') { put(e, top[top.length - 1]); e.ai = null; } else { e.b.pos.set(60, __ko.L.kill + 1, 60); e.b.vel.set(0, 0, 0); } });
      const y = () => t.eval(() => __ko.me.b.pos.y); await t.run(600); t.check(await y() > -0.2 && await t.eval(() => !__tile.gone && __tile.touch < 1e9), `the tile did not light up under you or did not hold: you are at ${(await y()).toFixed(1)}`); await t.needs(() => __tile.gone, 900, 'the tile never fell'); await t.needs(() => __ko.me.b.pos.y < -5 && __ko.me.b.onGround, 2500, 'you did not land on the floor below'); t.check(Math.abs(await y() + 7.5) < 0.5 && await t.eval(() => !__ko.me.out), `after the first floor you are at ${(await y()).toFixed(1)}, or out already`);
      await t.eval(() => { const low = Math.min(...__ko.L.tiles.map(q => q.y)); __ko.me.b.pos.y = low - 2; }); await t.needs(() => __ko.me.out, 3000, 'below the last floor nothing happened'); t.same(await podium(t, 'no podium with one left'), ['b0'], 'who won'); const s = await stats(t); t.same([s.g, s.w], [1, 0], 'shows and crowns after losing a final');
    },
    [LAST]: async t => {
      const over = () => t.needs(() => __ko.G.rs.ph === 'results', 1500, 'the round did not end'), thru = () => t.eval(() => __ko.G.rs.q.map(i => __ko.G.rs.ro[i])), down = l => t.eval(l => { for (const id of l) { const b = __ko.ents.get(id).b; b.pos.set(60, __ko.L.kill + 1, 60); b.vel.set(0, 0, 0); } }, l), bots = (a, b) => Array.from({ length: b - a }, (_, i) => 'b' + (a + i));
      await t.press('#solo'); await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 5)); await t.run(200); t.same(await t.eval(() => __ko.G.rs.ph), 'round', 'the round with eleven left'); await t.eval(() => { __ko.G.vt += (__ko.L.def.time - __ko.roundT()) * 1000 - 200; }); await over(); t.same([(await thru()).sort(), await t.eval(() => __ko.G.rs.win)], [[...bots(5, 15), 'me'].sort(), []], 'who goes through when the time is up, and a winner already');
      await t.needs(() => !document.querySelector('#results').hidden, 4000, 'no results'); t.same([await t.eval(() => [document.querySelector('#results').dataset.stamp, document.querySelectorAll('#resList .q').length, document.querySelectorAll('#resList .x').length]), (await stats(t)).q], [['QUALIFIED', 11, 5], 1], 'the stamp, the two lists, and rounds you got through');
      await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 13)); await over(); t.same((await thru()).sort(), ['b13', 'b14', 'me'], 'who goes through once only three are left'); await show(t, ['dish', 3], ['spin', 1]); await down(bots(0, 12)); await t.run(300); t.same(await t.eval(() => __ko.G.rs.ph), 'round', 'the round with four left'); await down([...bots(12, 15), 'me']); await over(); const q = await thru(); t.check(q.length === 3 && q.every(id => ['b12', 'b13', 'b14', 'me'].includes(id)), 'when the last four fell together these went through: ' + q);
    },
    [LOOK]: async t => {
      const on = () => t.eval(() => ['colors', 'faceSeg', 'patSeg', 'pcolors'].map(id => [...document.getElementById(id).children].findIndex(b => b.getAttribute('aria-pressed') === 'true'))), go = async () => { await t.press('#practice'); await t.needs(() => __ko.G.mode === 'practice' && __ko.me, 3000, 'practice did not start'); return t.eval(() => [__ko.L.def.id, __ko.me.look, __ko.me.name]); };
      const at = await on(), want = at.map((i, k) => (i + 1 + k) % 5); for (const [k, id] of ['colors', 'faceSeg', 'patSeg', 'pcolors'].entries()) await t.press(`#${id} button:nth-child(${want[k] + 1})`); await t.page.fill('#name', 'Wobbly'); await t.page.selectOption('#pracMap', String(await lv(t, 'gates'))); t.same(await on(), want, 'the look picked'); const a = await go(); t.same([a[0], a[1].f, a[1].p, a[2]], ['gates', want[1], want[2], 'Wobbly'], 'the round, and the face, pattern and name of your bean');
      t.same([a[1].c, a[1].pc], await t.eval(w => ['colors', 'pcolors'].map((id, k) => document.getElementById(id).children[w[k * 3]].getAttribute('aria-label')), want), 'the colours of your bean'); await t.load(true); t.same([await on(), await t.eval(() => document.querySelector('#name').value)], [want, 'Wobbly'], 'the look and the name after opening the game again'); t.same(await go(), a, 'the round and your bean after opening the game again');
    },
    [LEDGE]: async t => {
      // two bots side by side behind the ledge, one that keeps left and one that keeps right: where is each when it reaches the edge?
      await t.press('#solo'); await show(t, ['spring', 12], ['spin', 1]);
      await t.eval(() => { window.__at = {}; ['b1', 'b2'].forEach((id, i) => { const e = __ko.ents.get(id), s = i ? 1 : -1; e.b.pos.set(s * 0.6, 3.6, -19); e.b.vel.set(0, 0, 0); e.cp = 1; Object.assign(e.ai, { node: 5, off: s, stuck: 0, best: 1e9 }); }); });
      await t.needs(() => { for (const id of ['b1', 'b2']) { const e = __ko.ents.get(id); if (!(id in __at) && e.b.pos.z < -23.5) __at[id] = e.b.pos.x; } return Object.keys(__at).length === 2; }, 5000, 'the two bots never reached the edge');
      const [a, b] = await t.eval(() => [__at.b1, __at.b2]); t.check(a < -1.7 && b > 1.7, `at the edge they stand at ${a.toFixed(1)} and ${b.toFixed(1)}, not to either side`);
    },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __ko.G.mode === 'online' && __ko.Net.refs && __ko.Net.loaded, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__ko.Net.others.keys()].filter(k => __ko.Net.live(k)).length,
    // both ready: the show starts, the same round for both, and what one does the other sees
    then: async (a, b, both) => {
      await a.press('#readyBtn'); await b.press('#readyBtn'); a.need(await both(8000, async () => await a.eval(() => __ko.G.rs.ph === 'round') && await b.eval(() => __ko.G.rs.ph === 'round')), 'both were ready but the show did not start in both windows');
      const r = t => t.eval(() => [__ko.G.rs.id, __ko.G.rs.lv, __ko.G.rs.seed, __ko.G.rs.ro.length, __ko.G.rs.ro.filter(id => !/^b\d+$/.test(id)).length]); const ra = await r(a); a.same(await r(b), ra, 'the round in the second window'); a.same(ra.slice(3), [16, 2], 'contestants, and players among them');
      await a.eval(() => { const b = __ko.me.b; b.pos.x += 0.8; b.yaw = 1; }); await both(700); const p = await a.eval(() => __ko.me.b.pos.toArray()), q = await b.eval(id => { const e = __ko.ents.get(id); return e && !e.hidden && e.b.pos.toArray(); }, a.uid);
      a.check(q && Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.5, `the other window has you at ${q && q.map(v => v.toFixed(1))}, you are at ${p.map(v => v.toFixed(1))}`);
    },
  },
  breaks: [
    { name: 'the finish line is not noticed', find: 'e.finRep=true;', put: 'e.finRep=true;continue;', test: 'over the line in time goes through, and counts' },
    { name: 'a race never runs out of time', find: "||alive.length===0||rt>=L.def.time){end=true;for(const i of alive)x.push(i)}", put: '||alive.length===0){end=true;for(const i of alive)x.push(i)}', test: 'too late in a race is out, and the show goes on without you' },
    { name: 'checkpoints are forgotten', find: 'z.idx>e.cp){e.cp=z.idx;', put: 'z.idx>e.cp){', test: 'the slime sends you back to the last checkpoint in a race' },
    { name: 'a survival lets you come back', find: 'if(!knock){', put: 'if(true){', test: 'the slime ends a survival for you' },
    { name: 'crowns are not counted', find: "if(rs.win.includes(myI))bumpStatOnce('w',rs)", put: '', test: 'the last one standing wins the crown, and it is kept' },
    { name: 'a slower practice replaces the best', find: 'nb=!best||ms<best;', put: 'nb=true;', test: 'practice keeps the best time' },
    { name: 'the crown is always within reach', find: 'zone.min[1]=y-1.05;', put: 'zone.min[1]=0;', test: CROWN },
    { name: 'nobody wins Crown Dash when the time is up', find: 'if(back.length){q.push(back[0]);x.splice(x.indexOf(back[0]),1)}}win=q.slice()}', put: '}win=q.slice()}', test: CROWN },
    { name: 'when the time is up the last one wins Crown Dash', find: 'back.sort((a,b)=>far(b)-far(a));if(back.length)', put: 'back.sort((a,b)=>far(a)-far(b));if(back.length)', test: CROWN },
    { name: 'tiles never fall', find: 'if(age>=DELAY){', put: 'if(false){', test: HEX },
    { name: 'tiles fall at once', find: 'const DELAY=1,', put: 'const DELAY=.1,', test: HEX },
    { name: 'a lost final counts as a crown', find: "if(rs.win.includes(myI))bumpStatOnce('w',rs)", put: "bumpStatOnce('w',rs)", test: HEX },
    { name: 'a survival never runs out of time', find: "else if(kind==='survival'){if(alive.length<=rs.qn||rt>=L.def.time){", put: "else if(kind==='survival'){if(alive.length<=rs.qn){", test: LAST },
    { name: 'a survival goes on when few enough are left', find: "else if(kind==='survival'){if(alive.length<=rs.qn||rt>=L.def.time){", put: "else if(kind==='survival'){if(rt>=L.def.time){", test: LAST },
    { name: 'places left over stay empty', find: 'if(end&&!isFinal&&q.length<want){', put: 'if(false){', test: LAST },
    { name: 'the look is not kept', find: "function lookChanged(){store.set('look',myLook);", put: 'function lookChanged(){', test: LOOK },
    { name: 'the practice round is not kept', find: "sel.onchange=()=>store.set('pmap',+sel.value)", put: 'sel.onchange=()=>0', test: LOOK },
    { name: 'computer players all wait in one spot', find: 'steer(b,ai.off*3,edge,inp,1);', put: 'steer(b,0,edge,inp,1);', test: LEDGE },
    { name: 'the pause does not stop the show', find: "if(G.mode!=='online')G.paused=true;", put: '' },
    { name: 'nothing is saved', find: "store.set('stats',stats);", put: '' },
    { name: 'the show does not reach the others', find: "if(G.mode==='online'&&G.host)Net.pubRS(rs);", put: '', test: 'online' },
  ],
};
