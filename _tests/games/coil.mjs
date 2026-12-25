// Slither Snake
const steer = async (t, dx, dy, ms) => { const [x, y] = await t.mid('#view'); if (t.touch) await t.drag(x, y, x + dx, y + dy, ms); else { await t.page.mouse.move(x + dx, y + dy); await t.run(ms); } };
const alone = t => t.eval(() => { for (const b of __coil.bots.splice(0)) __coil.snakes.delete(b.id); });

export default {
  ready: () => window.__coil,
  start: t => t.press('#practice'),
  playing: () => __coil.player && __coil.player.alive && document.querySelector('#pause').hidden,
  now: () => { const p = __coil.player; return p && [Math.round(p.x), Math.round(p.y)]; },
  play: async t => { for (const [dx, dy] of [[120, 0], [0, 120], [-120, 0]]) await steer(t, dx, dy, 900); },
  noPause: ['phone'],                        // only Esc opens it: see the bug list
  pause: t => t.key('Escape'), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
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
      await t.eval(() => { const p = __coil.player, l = __coil.bots; for (const b of l.splice(1)) __coil.snakes.delete(b.id); const b = l[0], i = Math.floor(p.n / 2), h = p.h + Math.PI / 2, dx = p.sx[i] - Math.cos(h) * 40 - b.x, dy = p.sy[i] - Math.sin(h) * 40 - b.y; b.x += dx; b.y += dy; b.h = h; for (let k = 0; k < b.n; k++) { b.sx[k] += dx; b.sy[k] += dy; } b.brain = { ...b.brain, think: 99 }; window.__b = b; });
      await t.until(() => !__b.alive || !__coil.player.alive, 1500); t.check(await t.eval(() => !__b.alive && __coil.player.alive), 'the other snake drove into the side of yours and lived'); await t.run(300); t.same(await t.text('#sKills'), '1', 'cut-offs on screen');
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
    { name: 'the pause does not stop the arena', find: "paused=mode==='practice';", put: 'paused=false;' },
    { name: 'the menu button is off the screen', find: '</head>', put: '<style>#practice{position:relative;left:900px}</style></head>', size: 'phone' },
    { name: 'a mistake in the script', find: 'function step(dt,bg){', put: 'function step(dt,bg){nothing.here();' },
    { name: 'the room is never read', find: "r.players.on('child_added',up);r.players.on('child_changed',up);", put: '', test: 'online' },
  ],
};
