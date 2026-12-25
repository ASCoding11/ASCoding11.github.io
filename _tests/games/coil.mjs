// Slither Snake
const steer = async (t, dx, dy, ms) => { const [x, y] = await t.mid('#view'); if (t.touch) await t.drag(x, y, x + dx, y + dy, ms); else { await t.page.mouse.move(x + dx, y + dy); await t.run(ms); } };
const alone = t => t.eval(() => { for (const b of __coil.bots.splice(0)) __coil.snakes.delete(b.id); });

export default {
  ready: () => window.__coil,
  start: t => t.press('#practice'),
  playing: () => __coil.player && __coil.player.alive && document.querySelector('#pause').hidden,
  now: () => { const p = __coil.player; return p && [Math.round(p.x), Math.round(p.y)]; },
  play: async t => { for (const [dx, dy] of [[120, 0], [0, 120], [-120, 0]]) await steer(t, dx, dy, 900); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => steer(t, 100, -60, 600),
  // out over the edge, then Play again
  restart: async t => { await t.eval(() => __coil.kill(__coil.player)); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no end screen after a crash'); await t.fits('the end screen'); await t.press('#again'); },
  fresh: () => __coil.player.score < 14,
  saves: ['coil:best'], saved: () => localStorage['coil:best'],

  rules: {
    'food makes the snake longer': async t => {
      await t.press('#practice'); await alone(t); const a = await t.eval(() => __coil.player.score); await steer(t, 150, 20, 6000);
      const b = await t.eval(() => [__coil.player.score, document.querySelector('#sLen').textContent]); t.check(b[0] > a + 1, `six seconds among the food: from ${a} to ${b[0]}`); t.same(+b[1], Math.floor(b[0]), 'the length on screen');
    },
    'leaving the arena ends the run and saves the best': async t => {
      await t.press('#practice'); await alone(t); await steer(t, 100, 0, 1500); await t.eval(() => { __coil.player.score = __coil.player.peak = 57; const p = __coil.player, d = 3560 - p.x; p.x += d; for (let i = 0; i < p.n; i++) p.sx[i] += d; p.h = 0; });
      await steer(t, 200, 0, 100); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the edge of the arena did not end the run');
      t.same(await t.text('#endTitle'), 'Out of bounds', 'why it ended'); t.check(+(await t.text('#ePeak')) >= 57, 'the best length of the run is not on the end screen'); t.same(await t.text('#eBestLbl'), 'New best!', 'the best label');
      const best = await t.text('#eBest'); await t.load(true); await t.press('#practice'); await alone(t); await t.eval(() => __coil.kill(__coil.player)); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no end screen'); t.same(await t.text('#eBest'), best, 'the best after opening the game again'); t.same(await t.text('#eBestLbl'), 'Personal best', 'the label after a worse run');
    },
    'a snake that runs into you is out, and it counts': async t => {
      await t.press('#practice'); await t.run(1500);
      await t.eval(() => { const p = __coil.player, l = __coil.bots; for (const b of l.splice(1)) __coil.snakes.delete(b.id); const b = l[0], i = Math.floor(p.n / 2), h = p.h + Math.PI / 2, dx = p.sx[i] - Math.cos(h) * 40 - b.x, dy = p.sy[i] - Math.sin(h) * 40 - b.y; b.x += dx; b.y += dy; b.h = h; b.px = []; b.py = []; for (let k = 900; k >= 0; k -= 6) { b.px.push(b.x - Math.cos(h) * k); b.py.push(b.y - Math.sin(h) * k); } b.think = 99; b.th = h; b.born = -9; window.__b = b; });
      await t.until(() => !__b.alive || !__coil.player.alive, 1500); t.check(await t.eval(() => !__b.alive && __coil.player.alive), 'the other snake drove into the side of yours and lived'); await t.run(300); t.same(await t.text('#sKills'), '1', 'cut-offs on screen');
    },
    'the level you choose decides how many are against you, and stays chosen': async t => {
      const rivals = async level => { if (level) await t.press(`#diffSeg [data-d=${level}]`); await t.press('#practice'); await t.run(600); const n = +(await t.text('#sRank')).split('/')[1] - 1; await t.key('Escape'); await t.press('#leave'); return n; };
      const easy = await rivals('easy'), normal = await rivals('normal'), hard = await rivals('hard'); t.check(easy > 0 && easy < normal && normal < hard, `snakes against you on easy, normal and hard: ${easy}, ${normal}, ${hard}`);
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#diffSeg [aria-checked=true]')].map(b => b.dataset.d)), ['hard'], 'the level chosen after opening the game again'); t.same(await rivals(), hard, 'snakes against you then');
    },
    'boosting is faster and costs length, and a short snake cannot': async t => {
      await t.press('#practice'); await alone(t); await t.run(1300); const place = async n => { await alone(t); await t.eval(n => { const p = __coil.player; clearInterval(window.__keep); if (n < 14) window.__keep = setInterval(() => { p.score = n; }, 16); for (let i = 0; i < p.px.length; i++) { p.px[i] -= p.x; p.py[i] -= p.y; } p.x = p.y = 0; p.score = p.peak = n; __coil.input.aim = p.h; }, n); };
      const ride = async (n, held, ms) => { await place(n); if (held) await t.page.keyboard.down(' '); await t.run(ms); const r = await t.eval(() => { const p = __coil.player; return { far: Math.hypot(p.x, p.y), score: p.score, boost: p.boost }; }); if (held) await t.page.keyboard.up(' '); await t.run(50); return r; };
      const slow = await ride(80, false, 1000), fast = await ride(80, true, 1000), long = await ride(80, true, 4000), short = await ride(10, true, 1000);
      t.check(fast.far > slow.far * 1.6, `a second of boost took you ${Math.round(fast.far)}, a second without ${Math.round(slow.far)}`); t.check(long.score < 75, `four seconds of boost from 80 left ${long.score.toFixed(1)}`);
      t.check(!short.boost && short.far < slow.far * 1.1, `a snake of 10 boosted: ${Math.round(short.far)} in a second`);
    },
    'driving into another snake ends the run, and the end screen has this run\'s numbers': async t => {
      await t.press('#practice'); await t.run(1500); await t.eval(() => { const p = __coil.player; p.score = p.peak = 60; }); await t.page.keyboard.down(' '); await t.run(2000); await t.page.keyboard.up(' ');
      // across the middle of the body of the only one left, who goes straight on
      const [name, len] = await t.eval(() => { const p = __coil.player, l = __coil.bots; for (const b of l.splice(1)) __coil.snakes.delete(b.id); const b = l[0], i = Math.floor(b.n / 2), h = b.h + Math.PI / 2, x = b.sx[i] - Math.cos(h) * 60, y = b.sy[i] - Math.sin(h) * 60; b.brain = { ...b.brain, think: 99 }; p.px.length = p.py.length = 0; for (let d = 200; d > 0; d -= 5) { p.px.push(x - Math.cos(h) * d); p.py.push(y - Math.sin(h) * d); } p.x = x; p.y = y; p.h = h; __coil.input.aim = h; return [b.name, p.score]; });
      const secs = s => +s.split(':')[0] * 60 + +s.split(':')[1]; await t.needs(() => !__coil.player.alive, 1500, 'you drove into the side of another snake and lived'); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no end screen after the crash');
      t.check((await t.text('#endTitle')).includes(name), `the end screen does not name ${name}, who did it: “${await t.text('#endTitle')}”`); const [l, peak, kills] = [+await t.text('#eLen'), +await t.text('#ePeak'), +await t.text('#eKills')]; t.check(Math.abs(l - len) < 4 && l < 60, `the last length on the end screen: ${l}, it was ${len.toFixed(1)}`); t.check(peak >= 60, `the longest on the end screen: ${peak}, it was 60`); t.same(kills, 0, 'cut-offs on the end screen');
      const first = secs(await t.text('#eTime')); t.check(first >= 3 && first <= 5, `the time on the end screen after about four seconds: ${first} s`); await t.press('#again'); await alone(t); await t.run(900); t.check(await t.eval(() => __coil.player.alive && __coil.player.score < 30), 'Play again did not begin with a short snake'); await t.eval(() => __coil.kill(__coil.player)); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'no end screen the second time'); t.check(secs(await t.text('#eTime')) <= 2, 'the time of the second run: ' + await t.text('#eTime')); t.check(+await t.text('#ePeak') < 30, 'the longest of the second run: ' + await t.text('#ePeak'));
    },
    'a snake that crashed is food for whoever comes by': async t => {
      await t.press('#practice'); await t.run(1300); const big = await t.eval(() => { const p = __coil.player, l = __coil.bots, h = p.h; for (const b of l.splice(1)) __coil.snakes.delete(b.id); const b = l[0]; b.score = 200; __coil.input.aim = h; for (let i = 0; i < b.n; i++) { b.sx[i] = p.x + Math.cos(h) * (60 + i * 5); b.sy[i] = p.y + Math.sin(h) * (60 + i * 5); } __coil.kill(b); return b.score; });
      const a = await t.eval(() => __coil.player.score); await t.run(3500); const b = await t.eval(() => __coil.player.score); t.check(b - a > big * 0.3, `along the whole of a crashed snake of ${big}: from ${a.toFixed(1)} to ${b.toFixed(1)}`);
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __coil.mode === 'online' && __coil.player && __coil.player.alive, 8000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => [...__coil.snakes.values()].filter(s => s.alive && !s.bot && !/^b/.test(s.id)).length,
    then: async (a, b, both) => { const p = await a.eval(() => [__coil.player.x, __coil.player.y]), q = await b.eval(() => { const s = [...__coil.snakes.values()].find(s => s.remote && !/^b/.test(s.id)); return [s.x, s.y, s.name]; }); a.check(Math.hypot(p[0] - q[0], p[1] - q[1]) < 160, `the other window sees you ${Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]))} away from where you are`); a.same(q[2], 'tester01', 'the name the other window sees'); },
  },
  breaks: [
    { name: 'food gives nothing', find: 's.score+=gained;', put: '', test: 'food makes the snake longer' },
    { name: 'the edge does nothing', find: '{killLocal(s,null);continue}', put: '{}', test: 'leaving the arena ends the run and saves the best' },
    { name: 'the best is never saved', find: "pb=peak;store.set('best',pb)", put: 'pb=peak', test: 'leaving the arena ends the run and saves the best' },
    { name: 'snakes drive through each other', find: 'if(o)killLocal(s,o);', put: '', test: 'a snake that runs into you is out, and it counts' },
    { name: 'the level buttons change nothing', find: 'function setDiff(d){diffKey=d;', put: 'function setDiff(d){', test: 'the level you choose decides how many are against you, and stays chosen' },
    { name: 'the level is not kept', find: "store.set('diff',d);", put: '', test: 'the level you choose decides how many are against you, and stays chosen' },
    { name: 'boosting costs nothing', find: 'const lose=DRAIN*dt;', put: 'const lose=0;', test: 'boosting is faster and costs length, and a short snake cannot' },
    { name: 'a short snake boosts too', find: 's.boostWant&&s.score>MIN_BOOST;', put: 's.boostWant;', test: 'boosting is faster and costs length, and a short snake cannot' },
    { name: 'the end screen does not say who', find: "if(killer)$('endTitle').querySelector('span').textContent=killer.name;", put: '', test: 'driving into another snake ends the run, and the end screen has this run\'s numbers' },
    { name: 'the last length is the longest', find: "$('eLen').textContent=len;", put: "$('eLen').textContent=peak;", test: 'driving into another snake ends the run, and the end screen has this run\'s numbers' },
    { name: 'the time goes on from the run before', find: 'run={t0:clock,', put: 'run={t0:run?run.t0:clock,', test: 'driving into another snake ends the run, and the end screen has this run\'s numbers' },
    { name: 'a crashed snake leaves nothing', find: "addExtra(base+'.'+j,x,y,v,pat[j%pat.length],32000,s.sx[i],s.sy[i]);", put: '', test: 'a snake that crashed is food for whoever comes by' },
    { name: 'the pause does not stop the arena', find: "paused=mode==='practice';", put: 'paused=false;' },
    { name: 'the menu button is off the screen', find: '</head>', put: '<style>#practice{position:relative;left:900px}</style></head>', size: 'phone' },
    { name: 'a mistake in the script', find: 'function step(dt,bg){', put: 'function step(dt,bg){nothing.here();' },
    { name: 'the room is never read', find: "r.players.on('child_added',up);r.players.on('child_changed',up);", put: '', test: 'online' },
  ],
};
