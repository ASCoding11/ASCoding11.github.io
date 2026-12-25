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
const face = async (t, dist) => { const at = await open(t, dist); t.need(at, 'no open ground to shoot across'); await t.eval(at => { const p = __sc.player, b = window.__b = __sc.ents.find(e => e.isBot && e.alive); p.pos.set(...at.me); p.vel.set(0, 0, 0); p.yaw = at.yaw; p.pitch = -0.05; b.hp = 100; b.yaw = at.yaw + Math.PI; clearInterval(window.__pin); const hold = () => { b.pos.set(...at.it); b.vel.set(0, 0, 0); }; hold(); window.__pin = setInterval(() => { if (b.alive) hold(); }, 16); }, at); };
const shoot = async (t, until, ms = 4000) => { await t.page.mouse.down(); const ok = await t.until(until, ms); await t.page.mouse.up(); await t.run(34); return ok; };
// one bot that never fires, a hit away from cracking, five metres in front of you: crack it (a click at a time, for the guns that need one)
const crackOne = async t => {
  await t.needs(() => { const b = window.__b || __sc.ents.find(e => e.isBot && e.alive); return b && b.alive && __sc.player.alive; }, 5000, 'nobody hatched'); await face(t, 5); await t.eval(() => { __b.reloadT = 9999; __b.meleeCD = 9999; }); await t.run(400);
  for (let i = 0; i < 6 && await t.eval(() => __b.alive); i++) { await face(t, 5); await t.eval(() => { __b.hp = 1; __b.spawnShield = 0; }); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.until(() => !__b.alive, 1300); } t.need(await t.eval(() => !__b.alive), 'six shots at five metres did not crack an egg that was as good as broken');
};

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
    'Gun Game: every crack brings the next gun, and one with the last gun wins': async t => {
      const n = await t.eval(() => __sc.GMODES.findIndex(m => m.ladder)), L = await t.eval(n => __sc.GMODES[n].ladder, n), me = () => t.eval(() => [__sc.player.gg, __sc.player.wkey]); await t.page.selectOption('#rules', String(n)); await t.press('#practice'); await quiet(t, 1); t.same(await me(), [0, L[0]], 'the first gun');
      await crackOne(t); t.same(await me(), [1, L[1]], 'the gun after one crack'); t.same(await t.text('#myK'), '2/' + L.length, 'your place on screen'); await t.eval(n => { __sc.ggSet(__sc.player, n); __sc.player.kills = 30; }, L.length - 1); await t.run(100); t.same([await me(), await t.eval(() => __sc.state)], [[L.length - 1, L[L.length - 1]], 'playing'], 'on the last gun');
      await crackOne(t); await t.needs(() => !document.querySelector('#end').hidden, 1000, 'a crack with the last gun did not end the match'); t.same(await t.text('#endTitle'), 'Champion egg!', 'the title'); t.check(!(await t.store())['shellcr-rank'], 'Gun Game moved the rating'); await t.load(true); t.same(await t.eval(() => document.querySelector('#rules').value), String(n), 'the rules picked, after opening the game again');
    },
    'three cracks in a row earn a reward, and being cracked ends the row': async t => {
      const crackMe = async () => { await t.eval(() => { __sc.player.spawnShield = 0; __sc.damage(__sc.player, 500, __b, false, 'beater'); }); await t.needs(() => __sc.player.alive, 4000, 'you never hatched again'); }, me = () => t.eval(() => [__sc.player.streak, __sc.player.ks]), r = await t.eval(() => __sc.KS[0].id);
      await t.press('#practice'); await quiet(t, 1); await crackOne(t); t.same(await me(), [1, []], 'the row and the rewards after one crack'); await t.eval(() => { __sc.player.streak = 2; }); await crackMe(); await crackOne(t); t.same(await me(), [1, []], 'the row after being cracked and cracking one more');
      await t.eval(() => { __sc.player.streak = 2; }); await crackOne(t); t.same(await me(), [3, [r]], 'the row and the rewards after three'); await t.needs(() => __b.alive, 4000, 'the bot never hatched'); await t.key('x'); t.same([(await me())[1], await t.eval(() => [__sc.player.candleT > 2, !!(__b.model.glow && __b.model.glow.visible)])], [[], [true, true]], 'the rewards left, the lamp burning and a rival glowing after X'); await t.run(3200); t.same(await t.eval(() => __b.model.glow.visible), false, 'a rival glowing when the lamp is out');
    },
    'with your own flag away nothing scores, and touching it brings it home': async t => {
      await t.press('[data-m=ctf]'); await t.press('#practice'); await quiet(t); const at = k => t.eval(k => { const c = __sc.ctf, p = __sc.player, o = c.S.f[c.team], q = k === 'own' ? { x: o.x, y: o.y, z: o.z } : c.base[k === 'home' ? c.team : 1 - c.team]; p.pos.set(q.x, q.y, q.z); p.vel.set(0, 0, 0); }, k), now = () => t.eval(() => { const c = __sc.ctf; return [c.S.s[c.team], c.S.f[c.team].st, c.S.f[1 - c.team].st]; });
      // (a bot took our flag and lost it at one of our own hatching spots, well away from the stand)
      await t.eval(() => { const c = __sc.ctf, b = __sc.ents.find(e => e.isBot && e.team !== c.team), h = c.base[c.team], s = c.spawns[c.team].slice().sort((p, q) => Math.hypot(q.x - h.x, q.z - h.z) - Math.hypot(p.x - h.x, p.z - h.z))[0]; __sc.ctfDo({ a: 'take', k: c.team, by: b.id }); __sc.ctfDo({ a: 'drop', k: c.team, by: b.id, x: s.x, y: s.y == null ? __sc.GROUND_Y : s.y, z: s.z, t: Date.now() }); });
      await at('theirs'); await t.run(200); await at('home'); await t.run(500); t.same(await now(), [0, 2, 1], 'score, our flag (lying about) and theirs (with you) on our stand'); await at('own'); await t.run(200); t.same(await now(), [0, 0, 1], 'the same after touching our own flag'); await at('home'); await t.run(200); t.same(await now(), [1, 0, 0], 'the same back on the stand');
      await at('theirs'); await t.run(200); await t.eval(() => { __sc.player.spawnShield = 0; __sc.damage(__sc.player, 500, __sc.ents.find(e => e.isBot && e.team !== __sc.player.team), false, 'beater'); }); await t.run(100); t.same(await now(), [1, 0, 2], 'the same after being cracked with their flag'); await t.run(19000); t.same((await now())[2], 2, 'their flag nineteen seconds later'); await t.run(1500); t.same((await now())[2], 0, 'their flag after twenty');
    },
    'losing costs rating, more against Easy bots than Hard ones': async t => {
      const lose = async d => { await t.press(`#diffSeg [data-d=${d}]`); await t.press('#practice'); await quiet(t); await t.eval(() => { __sc.player.deaths = 3; __sc.ents.filter(e => e.isBot).forEach((b, i) => { b.kills = i ? 1 : 20; }); }); await t.needs(() => !document.querySelector('#end').hidden, 1500, 'a bot has twenty cracks and the match goes on'); t.same(await t.text('#endTitle'), '6th place', 'the title'); const r = await t.eval(() => JSON.parse(localStorage['shellcr-rank'])); t.check((await t.text('#endRank')).includes('→ ' + r.r), 'the end says: ' + await t.text('#endRank')); await t.press('#toMenu'); return r; };
      const a = await lose('easy'), b = await lose('hard'); t.same([b.g, b.wn], [2, 0], 'matches and wins'); t.check(a.r < 1000 && b.r < a.r && 1000 - a.r > a.r - b.r, `the rating went from 1000 to ${a.r} against Easy and on to ${b.r} against Hard`); await t.load(true); t.same([await t.text('#rankNum'), await t.eval(() => document.querySelector('#diffSeg [aria-pressed=true]').dataset.d)], [String(b.r), 'hard'], 'the rating and the difficulty after opening the game again');
    },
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
    { name: 'a crack brings no new gun', find: 'ggSet(k,k.gg+1);', put: '', test: 'Gun Game: every crack brings the next gun, and one with the last gun wins' },
    { name: 'Gun Game moves the rating', find: "mode==='training'||mapCtf||RULES!==GMODES[0]||choseUnranked()", put: "mode==='training'||mapCtf||choseUnranked()", test: 'Gun Game: every crack brings the next gun, and one with the last gun wins' },
    { name: 'the rules picked are not kept', find: "store.set('rules',String(i));", put: '', test: 'Gun Game: every crack brings the next gun, and one with the last gun wins' },
    { name: 'being cracked does not end the row', find: 'streak=0;', put: 'streak+=0;', test: 'three cracks in a row earn a reward, and being cracked ends the row' },
    { name: 'the lamp shows nobody', find: "if(id==='candle')e.candleT=KS_CANDLE;", put: "if(id==='candle');", test: 'three cracks in a row earn a reward, and being cracked ends the row' },
    { name: 'a flag scores while your own is away', find: "if(e.carry===foe&&M.st===0&&ctfNear(e,ctfBase[e.team]))ctfDo({a:'cap',k:foe,by:e.id});", put: "if(e.carry===foe&&ctfNear(e,ctfBase[e.team])){const n=ctfReduce({s:S.s,f:S.f.map((q,k)=>k===foe?q:{st:0})},{a:'cap',k:foe,by:e.id});if(n)ctfSync(n)}", test: 'with your own flag away nothing scores, and touching it brings it home' },
    { name: 'touching your own flag does nothing', find: "ctfDo({a:'ret',k:e.team});", put: ';', test: 'with your own flag away nothing scores, and touching it brings it home' },
    { name: 'a flag left lying never goes home', find: "if(F.st===2&&now-F.t>=CTF_RETURN_MS)", put: 'if(false)', test: 'with your own flag away nothing scores, and touching it brings it home' },
    { name: 'losing costs nothing', find: 'rank.r=clamp(rank.r+ch.delta,', put: 'rank.r=clamp(rank.r+Math.max(0,ch.delta),', test: 'losing costs rating, more against Easy bots than Hard ones' },
    { name: 'every bot counts the same', find: 'e.isBot?BOT_R[diffKey]', put: 'e.isBot?1000', test: 'losing costs rating, more against Easy bots than Hard ones' },
    { name: 'the pause button stops nothing', find: "((mode==='practice'||mode==='training')&&paused)||", put: '' },
    { name: 'the Practice button off the edge of a phone', find: '</head>', put: '<style>#practice{position:relative;left:900px}</style></head>', size: 'phone' },
  ],
};
