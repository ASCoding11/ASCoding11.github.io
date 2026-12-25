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
    { name: 'the pause does not stop the show', find: "if(G.mode!=='online')G.paused=true;", put: '' },
    { name: 'nothing is saved', find: "store.set('stats',stats);", put: '' },
    { name: 'the show does not reach the others', find: "if(G.mode==='online'&&G.host)Net.pubRS(rs);", put: '', test: 'online' },
  ],
};
