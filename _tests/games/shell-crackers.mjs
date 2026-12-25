// Shell Crackers
// the bots stay out of it: all but the first `keep` are cracked for good, those have a gun that is never loaded
const quiet = (t, keep = 0) => t.eval(n => { __sc.ents.filter(e => e.isBot).forEach((b, i) => { if (i < n) { b.reloadT = 9999; b.spawnShield = 0; b.meleeCD = 9999; } else { b.alive = false; b.respawnT = 9999; } }); }, keep);
// open ground with a clear line across it: where you stand, where the other egg stands, and which way you look
const open = (t, dist = 8) => t.eval(dist => {
  const S = __sc, V = S.player.pos.constructor;
  for (const s of S.spawns()) for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, y = s.y == null ? S.GROUND_Y : s.y, x = s.x + Math.cos(a) * dist, z = s.z + Math.sin(a) * dist, d = new V(Math.cos(a), 0, Math.sin(a)); if (S.entHits(x, y, z) || Math.abs(S.floorBelow(x, y + 0.3, z) - y) > 0.1) continue;
    if ([0.5, 1.2].every(h => S.rayWorld(new V(s.x, y + h, s.z), d, dist + 1) >= dist)) return { me: [s.x, y, s.z], it: [x, y, z], yaw: Math.atan2(-d.x, -d.z) };
  }
}, dist);
// a bot held there, and you looking at it
const face = async (t, dist) => { const at = await open(t, dist); t.need(at, 'no open ground to shoot across'); await t.eval(at => { const p = __sc.player, b = window.__b = __sc.ents.find(e => e.isBot && e.alive); p.pos.set(...at.me); p.vel.set(0, 0, 0); p.yaw = at.yaw; p.pitch = -0.05; b.hp = 100; clearInterval(window.__pin); const hold = () => { b.pos.set(...at.it); b.vel.set(0, 0, 0); }; hold(); window.__pin = setInterval(() => { if (b.alive) hold(); }, 16); }, at); };
const shoot = async (t, until, ms = 4000) => { await t.page.mouse.down(); const ok = await t.until(until, ms); await t.page.mouse.up(); await t.run(34); return ok; };

export default {
  ready: () => window.__sc && document.querySelector('#menu') && !document.querySelector('#menu').hidden,
  start: t => t.press('#practice'),
  playing: () => __sc.state === 'playing' && !__sc.paused,
  now: () => __sc.ents.map(e => [+e.pos.x.toFixed(2), +e.pos.z.toFixed(2)]),
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 900); await t.press('#tJump'); await t.drag(...await t.mid('#tFire'), 300, 560, 500); await t.drag(260, 300, 330, 300, 400); }
    else { await t.key('w', 900); await t.page.mouse.move(700, 384); await t.run(200); await t.page.mouse.move(850, 384); await t.key(' ', 400); await shoot(t, () => false, 600); await t.key('d', 500); }
  },
  pause: t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock())), paused: () => __sc.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => { __sc.player.kills = 20; }); await t.needs(() => !document.querySelector('#end').hidden, 3000, 'twenty cracks did not end the match'); await t.fits('the end screen'); await t.run(300); await t.press('#again'); },
  fresh: () => __sc.player.kills === 0 && __sc.player.deaths === 0 && __sc.ents.length === 6,
  saves: ['shellcr-rank'], saved: () => [localStorage['shellcr-rank'], document.querySelector('#rankNum').textContent],

  rules: {
    'shooting an egg cracks it, and the twentieth crack wins and moves the rating': async t => {
      await t.press('#practice'); await quiet(t, 1); await face(t); await t.run(300); await t.eval(() => { __sc.player.kills = 18; });
      const ammo = await t.eval(() => __sc.player.ammo.beater); t.check(await shoot(t, () => !__b.alive), 'four seconds of fire at an egg eight metres away did not crack it'); t.same(await t.text('#myK'), '19', 'your cracks on screen'); t.check(await t.eval(() => __sc.player.ammo.beater) < ammo, 'shooting used no ammo');
      t.same(await t.eval(() => __sc.state), 'playing', 'the match with nineteen cracks'); await t.needs(() => __b.alive, 4000, 'the cracked egg never hatched again'); await t.eval(() => { __b.reloadT = 9999; __b.meleeCD = 9999; __b.spawnShield = 0; }); await face(t); await shoot(t, () => !__b.alive);
      await t.needs(() => !document.querySelector('#end').hidden, 1000, 'twenty cracks did not end the match'); t.same(await t.text('#endTitle'), 'Champion egg!', 'the title'); t.same((await t.text('#endSub')).replace(/ in .* with/, ' with'), 'Most cracks with 20.', 'the line under it');
      // five bots at 1000, all beaten: 36 × 0.4 × (1 − 0.5) = 7
      t.same(await t.eval(() => { const r = JSON.parse(localStorage['shellcr-rank'] || '{}'); return [r.r, r.g, r.wn]; }), [1007, 1, 1], 'rating, matches and wins saved'); await t.load(true); t.same(await t.text('#rankNum'), '1007', 'the rating after opening the game again');
    },
    'being cracked costs a life, and you hatch again after three seconds': async t => {
      await t.press('#practice'); await quiet(t, 1); await face(t, 6); await t.eval(() => { __sc.player.spawnShield = 0; __sc.player.hp = 1; __b.reloadT = 0; __b.target = __sc.player; });
      await t.needs(() => !__sc.player.alive, 8000, 'a bot six metres away never hit you'); t.same([await t.eval(() => [__sc.player.deaths, __b.kills]), await t.seen('#dead')], [[1, 1], true], 'your deaths, the bot’s cracks and the “cracked” card'); t.check((await t.text('#deadBy')).includes(await t.eval(() => __b.name)), 'the card does not say who did it');
      await t.eval(() => { __b.reloadT = 9999; }); await t.run(2700); t.check(await t.eval(() => !__sc.player.alive), 'you hatched too soon'); await t.run(500); t.same(await t.eval(() => [__sc.player.alive, __sc.player.hp, __sc.player.ammo.beater]), [true, 100, 30], 'alive, health and ammo after hatching');
    },
    'when the clock runs out the egg with the most cracks has won': async t => {
      await t.press('#practice'); await quiet(t); await t.eval(() => { const b = __sc.ents.find(e => e.isBot); b.kills = 5; b.name = 'Yolanda'; __sc.player.kills = 3; __sc.matchEnds = Date.now() + 1500; }); await t.run(1000); t.same(await t.eval(() => __sc.state), 'playing', 'half a second before the end');
      await t.needs(() => !document.querySelector('#end').hidden, 1500, 'the clock ran out and the match went on'); t.same(await t.text('#endTitle'), '2nd place', 'the title'); t.check(/^Yolanda won .* with 5\.$/.test(await t.text('#endSub')), 'the winner: ' + await t.text('#endSub'));
    },
    'a flag carried home scores, and the third one wins': async t => {
      await t.press('[data-m=ctf]'); await t.press('#practice'); await quiet(t); const go = k => t.eval(k => { const c = __sc.ctf, b = c.base[k ? c.team : 1 - c.team], p = __sc.player; p.pos.copy(b); p.vel.set(0, 0, 0); }, k), score = () => t.eval(() => { const c = __sc.ctf; return [c.S.s[c.team], c.S.s[1 - c.team]]; });
      for (let i = 1; i <= 3; i++) { await go(0); await t.run(200); t.check(await t.eval(() => { const c = __sc.ctf, f = c.S.f[1 - c.team]; return f.st === 1 && f.by === 'me'; }), 'touching the other flag did not pick it up'); await go(1); await t.run(200); t.same(await score(), [i, 0], `the score after ${i} flags`); if (i < 3) t.same(await t.text('#myK'), String(i), 'your score on screen'); }
      await t.needs(() => !document.querySelector('#end').hidden, 1000, 'three flags did not end the match'); t.same(await t.text('#endTitle'), 'Your team wins!', 'the title'); t.check(!(await t.store())['shellcr-rank'], 'capture the flag moved the rating');
    },
    'the match clock stands still while practice is paused': async t => { await t.press('#practice'); await t.run(2000); await t.eval(() => document.exitPointerLock()); await t.needs(() => __sc.paused, 1000, 'it did not pause'); const a = await t.text('#clock'); await t.run(20000); await t.press('#resume'); await t.run(100); t.same(await t.text('#clock'), a, 'the clock after a pause of 20 seconds'); },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __sc.mode === 'online' && __sc.state === 'playing', 12000, 'could not get into the room'); },
    players: () => __sc.ents.filter(e => e.remote && e.active).length + 1,
    then: async (a, b, both) => {
      a.same(await a.eval(() => __sc.map), await b.eval(() => __sc.map), 'the map in the two windows'); const at = await open(a, 6); a.need(at, 'no open ground'); await a.page.mouse.move(683, 384); await both(100);
      await a.eval(at => { const p = __sc.player; p.pos.set(...at.me); p.vel.set(0, 0, 0); p.yaw = at.yaw; p.pitch = -0.05; }, at); await b.eval(at => { const p = __sc.player; p.pos.set(...at.it); p.vel.set(0, 0, 0); p.spawnShield = 0; }, at); await both(800);
      await a.page.mouse.down(); await both(4000, () => b.eval(() => !__sc.player.alive)); await a.page.mouse.up(); await both(500);
      a.check(await b.seen('#dead'), 'four seconds of fire from one window did not crack the egg in the other'); a.same([await a.text('#myK'), await b.eval(() => __sc.player.deaths)], ['1', 1], 'the crack in the window that shot, and in the one that was hit');
    },
  },
  breaks: [
    { name: 'the pause does not stop the clock', find: 'if(paused&&!online&&wallT)soloOff+=w-wallT;', put: '', test: 'the match clock stands still while practice is paused' },
    { name: 'the rating is never saved', find: "function saveRank(){store.set('rank',JSON.stringify(rank));", put: 'function saveRank(){', test: 'shooting an egg cracks it, and the twentieth crack wins and moves the rating' },
    { name: 'your cracks are not counted', find: 'else creditKill(att&&att!==t?att:null,t,head,wkey);', put: '', test: 'shooting an egg cracks it, and the twentieth crack wins and moves the rating' },
    { name: 'a cracked egg never hatches again', find: 't.respawnT=RESPAWN', put: 't.respawnT=1e9', test: 'being cracked costs a life, and you hatch again after three seconds' },
    { name: 'a match has no end', find: 'top>=target||nowMs()>=matchEnds', put: 'top>=target', test: 'when the clock runs out the egg with the most cracks has won' },
    { name: 'a flag carried home counts for the other side', find: 'n.s[1-k]++', put: 'n.s[k]++', test: 'a flag carried home scores, and the third one wins' },
    { name: 'the pause button stops nothing', find: "((mode==='practice'||mode==='training')&&paused)||", put: '' },
    { name: 'the Practice button off the edge of a phone', find: '</head>', put: '<style>#practice{position:relative;left:900px}</style></head>', size: 'phone' },
  ],
};
