// Shell Crackers
import { onlineTest } from '../lib/online.mjs';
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
// the bots can't hurt anybody (a bot that can't use its gun would take out its pistol)
const harmless = t => t.eval(() => { for (const b of __sc.ents) if (b.isBot) { b.fireCD = b.meleeCD = 9999; b.grenades = 0; } });
// one careful shot through the sights at a height on the bot in front of you (metres over its feet), `dist` metres away: what it cost it
const hit = async (t, y, dist = 8) => {
  await face(t, dist); await harmless(t); await t.page.mouse.down({ button: 'right' }); await t.run(1300); await t.eval(([y, dist]) => { const p = __sc.player; __b.hp = 100; __b.spawnShield = 0; p.pitch = Math.atan2(y - 1.22, dist); }, [y, dist]);
  await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.page.mouse.up({ button: 'right' }); await t.run(50); return t.eval(() => (__b.alive ? +(100 - __b.hp).toFixed(1) : 'cracked'));
};
const hatched = t => t.needs(() => __sc.ents.every(e => e.alive), 6000, 'not everybody hatched');

// Quick match with nobody there: bots until a second window comes in by the same button. Nothing about them reaches the database
const FILL = 'alone in Quick match bots play until a real player comes, then they go and the score is the real one', FILLFLAG = 'alone in Capture the flag bots fill both teams, and their flags are gone when a real player comes';
const bots = t => t.eval(() => __sc.ents.filter(e => e.isBot).length), mine = (a, u) => (a.db.at('rooms') && Object.values(a.db.at('rooms')).map(r => r.players && r.players[u]).find(Boolean)) || {};
const quick = (mode, alone, met) => ({ join: async (t, room, seat, both) => {
  if (mode) await t.press(`[data-m=${mode}]`); await t.press('#quick'); await both(12000, () => t.eval(() => __sc.mode === 'online' && __sc.state === 'playing')); if (seat) return;
  t.need(await both(8000, async () => await bots(t) > 0), 'alone in the room, no bots came'); await alone(t, both);
}, players: () => __sc.ents.filter(e => e.remote && e.active).length + 1, then: met });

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
    'an empty gun fills itself, and a reload you break off gives nothing': async t => {
      const have = () => t.eval(() => [__sc.player.wkey, __sc.player.ammo[__sc.player.wkey]]), { mag, reload } = await t.eval(() => __sc.WEAPONS.beater), full = reload * 1000; await t.press('#practice'); await quiet(t); await t.run(300);
      await t.eval(() => { __sc.player.ammo.beater = 3; }); t.check(await shoot(t, () => __sc.player.reloadT > 0, 2000), 'the last bullet is gone and nothing is loaded'); t.same(await have(), ['beater', 0], 'the gun and its bullets while loading'); await t.page.mouse.down(); await t.run(full - 500); t.same(await have(), ['beater', 0], 'the same a moment before it is loaded'); await t.page.mouse.up(); await t.run(700); t.same(await have(), ['beater', mag], 'the same when it is loaded');
      await t.eval(() => { __sc.player.ammo.beater = 10; }); await t.key('r'); await t.run(500); await t.key('2'); t.same((await have())[0], 'cracker', 'the gun after pressing 2 while loading'); await t.run(200); await t.key('1'); await t.run(full + 500); t.same(await have(), ['beater', 10], 'the gun and its bullets after swapping away and back while loading'); await t.key('r'); await t.run(full + 200); t.same(await have(), ['beater', mag], 'the same after loading to the end');
    },
    'a yolk bomb hurts most up close, you only half, nobody behind a wall, and you carry two': async t => {
      await t.press('#practice'); await hatched(t); await quiet(t, 2); await harmless(t); const at = await open(t, 9); t.need(at, 'no open ground'); const left = () => t.eval(() => [__sc.player.grenades, __sc.nades.length]); for (let i = 0; i < 3; i++) await t.key('g'); t.same(await left(), [0, 2], 'bombs left, and in the air, after pressing G three times');
      // the first goes off two metres from you and from one bot and five from the other, the second with a wall between it and that first bot
      const boom = l => t.eval(l => { const S = __sc, [n, m] = S.nades, up = [S.player, ...S.ents.filter(e => e.isBot && e.alive)]; up.forEach((e, i) => { e.hp = 100; e.spawnShield = l[i + 1] ? 0 : 99; if (l[i + 1]) e.pos.set(...l[i + 1]); e.vel.set(0, 0, 0); }); n.m.position.set(l[0][0], l[0][1] + 0.5, l[0][2]); n.v.set(0, 0, 0); n.t = 0.01; if (m) { m.v.set(0, 0, 0); m.t = 99; } window.__up = up; }, l).then(() => t.run(34)).then(() => t.eval(() => __up.map(e => Math.round(100 - e.hp))));
      const on = d => at.me.map((v, i) => v + (at.it[i] - v) * d / 9), [me, near, far] = await boom([on(2), on(0), on(4), on(7)]); t.check(near > far + 20 && far > 20, `it cost the egg two metres away ${near} and the one five metres away ${far}`); t.check(Math.abs(me - near / 2) <= 2, `it cost you, just as near as the first, ${me}`);
      const wall = await t.eval(() => { const S = __sc, V = S.player.pos.constructor; for (const s of S.spawns()) for (let k = 0; k < 16; k++) for (let d = 1.5; d <= 5; d += 0.5) { const y = s.y == null ? S.GROUND_Y : s.y, x = s.x + Math.cos(k * Math.PI / 8) * d, z = s.z + Math.sin(k * Math.PI / 8) * d; if (!S.entHits(x, y, z) && Math.abs(S.floorBelow(x, y + 0.3, z) - y) < 0.1 && [0.5, 0.75, 1].every(h => [0.5, 0.75, 1.2].every(q => !S.los(new V(s.x, y + h, s.z), new V(x, y + q, z))))) return [[s.x, y, s.z], [x, y, z]]; } });
      t.need(wall, 'no wall near any of the places where eggs hatch'); t.same((await boom([wall[0], null, wall[1]]))[1], 0, 'what it cost an egg behind a wall'); t.same(await left(), [0, 0], 'bombs left, and in the air');
    },
    'a shot in the head costs more, and health comes back after a while without a hit': async t => {
      const { dmg, head } = await t.eval(() => __sc.WEAPONS.beater), health = async () => +await t.text('#hpN'), ouch = n => t.eval(n => { __sc.player.spawnShield = 0; __sc.damage(__sc.player, n, __b, false, 'beater'); }, n); await t.press('#practice'); await hatched(t); await quiet(t, 1); await harmless(t);
      t.same([await hit(t, 0.5), await hit(t, 1.2)], [dmg, +(dmg * head).toFixed(1)], 'what one bullet in the body and one in the head cost'); await ouch(60); await t.run(4000); t.same(await health(), 40, 'your health four seconds after losing 60'); await t.run(2500); const some = await health(); t.check(some > 55 && some < 95, `two and a half seconds later your health is ${some}`);
      await ouch(10); await t.run(50); const less = await health(); await t.run(3500); t.same(await health(), less, 'your health three and a half seconds after another hit'); await t.run(6000); t.same(await health(), 100, 'your health six seconds after that');
    },
    'the gun you pick comes with your next egg, and stays picked': async t => {
      const card = (n, box = '#weapons') => `${box} .wpn:nth-child(${n})`, have = () => t.eval(() => [__sc.player.wkey, __sc.player.ammo[__sc.player.wkey]]), gun = await t.eval(() => __sc.WKEYS.map(k => [k, __sc.WEAPONS[k].mag])), next = async () => { await t.eval(() => { __sc.player.spawnShield = 0; __sc.damage(__sc.player, 500, null, false, 'beater'); }); await t.run(200); }, hatch = () => t.needs(() => __sc.player.alive, 4000, 'you never hatched again');
      await t.press(card(3)); await t.press('#practice'); t.same(await have(), gun[2], 'the gun in your hands and its bullets, after picking the third'); await hatched(t); await quiet(t); await next(); await t.key('2'); await hatch(); t.same(await have(), gun[1], 'the same after pressing 2 while cracked');
      await t.run(2500); await t.eval(() => document.exitPointerLock()); await t.press(card(4, '#weapons2')); await t.press('#resume'); await t.run(100); t.same(await have(), gun[1], 'the same after picking the fourth in the pause, long after hatching'); await next(); await hatch(); t.same(await have(), gun[3], 'the same with the next egg');
      await t.load(true); t.same(await t.eval(() => [...document.querySelectorAll('#weapons .wpn')].findIndex(b => b.getAttribute('aria-pressed') === 'true')), 3, 'the card that is picked (0 is the first) after opening the game again'); await t.press('#practice'); t.same(await have(), gun[3], 'and the gun in your hands');
    },
    'Snipers Only leaves everybody one gun and no bombs, and in One-Shot one bullet cracks': async t => {
      const mode = async id => { await t.page.selectOption('#rules', String(await t.eval(id => __sc.GMODES.findIndex(m => m.id === id), id))); await t.press('#practice'); await hatched(t); }; await mode('snipers'); t.same(await t.eval(() => [...new Set(__sc.ents.map(e => e.wkey + ' ' + e.grenades))]), ['sunny 0'], 'the guns and bombs of all six');
      await quiet(t); await t.key('2'); await t.key('q'); await t.key('q'); await t.key('q'); await t.key('g'); t.same(await t.eval(() => [__sc.player.wkey, __sc.nades.length]), ['sunny', 0], 'your gun after pressing 2 and Q, and the bombs in the air after G'); await t.load(true); await mode('oneshot'); await quiet(t, 1); const n = await t.eval(() => __sc.player.shotCount); t.same([await hit(t, 0.5), await t.eval(() => __sc.player.shotCount) - n], ['cracked', 1], 'an egg with full health after a bullet in the body, and the shots it took');
    },
    'the training range counts shots, hits and cracks, and nothing there touches the rating': async t => {
      const says = () => Promise.all(['Hits', 'Acc', 'Head', 'Crack'].map(k => t.text('#ts' + k))), shot = async (x, y, z, pitch) => { await t.run(1300); await t.eval(([x, y, z, pitch]) => { const p = __sc.player; p.pos.set(x, __sc.GROUND_Y, z + 8); p.vel.set(0, 0, 0); p.yaw = 0; p.pitch = pitch == null ? Math.atan2(y - __sc.GROUND_Y - 1.22, 8) : pitch; }, [x, y, z, pitch]); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(100); };
      await t.press('#training'); await t.needs(() => __sc.mode === 'training' && __sc.range.targets.length, 8000, 'the range never opened'); await t.run(500); await t.key('3'); await t.run(500); t.same(await t.eval(() => __sc.player.wkey), 'sunny', 'the gun after pressing 3'); await t.page.mouse.down({ button: 'right' }); const b = await t.eval(() => { const b = __sc.range.targets[0]; return [b.x, b.y, b.z]; });
      await shot(...b); t.same((await says()).slice(0, 2), ['1/1', '100%'], 'hits, shots and accuracy after a shot at the middle of a board'); await shot(...b, 1.2); t.same((await says()).slice(0, 2), ['1/2', '50%'], 'the same after a shot at the sky');
      const d = await t.eval(() => { const d = window.__d = __sc.range.dummies[0], [x, , z] = [d.pos.x, 0, d.pos.z]; window.__pin = setInterval(() => { if (d.alive) { d.pos.set(x, __sc.GROUND_Y, z); d.vel.set(0, 0, 0); } }, 16); return [x, __sc.GROUND_Y + 1.2, z]; }); await shot(...d); t.same(await says(), ['2/3', '67%', '1', '1'], 'hits, accuracy, headshots and cracks after a shot at the head of a dummy'); t.same(await t.eval(() => __d.alive), false, 'the dummy after that'); await t.needs(() => __d.alive, 4000, 'the dummy never comes back');
      await t.page.mouse.up({ button: 'right' }); const bombs = await t.eval(() => __sc.player.grenades); await t.key('g'); t.same(await t.eval(() => __sc.player.grenades), bombs - 1, 'yolk bombs after throwing one'); await t.run(3500); t.same(await t.eval(() => __sc.player.grenades), bombs, 'yolk bombs a few seconds later'); await t.key('t'); await t.run(50); t.same((await says()).map(x => parseInt(x) || 0), [0, 0, 0, 0], 'the four numbers after T'); t.check(!(await t.store())['shellcr-rank'], 'the range moved the rating');
    },
    [FILL]: { spec: { online: quick('', async (a, both) => {
      a.same(await bots(a), 3, 'bots in the small arena'); a.check(/bots/i.test(await a.text('#netline')), 'the line at the top does not say these are bots: ' + await a.text('#netline'));
      await a.eval(() => { const b = window.__b = __sc.ents.find(e => e.isBot); b.spawnShield = 0; if (!b.alive) __sc.respawn(b); b.spawnShield = 0; __sc.damage(b, 500, __sc.player, false, 'ar'); }); await both(300); a.same(await a.eval(() => __sc.player.kills), 1, 'cracks on your own board after cracking a bot');
      await a.eval(() => { const p = __sc.player; p.spawnShield = 0; __sc.damage(p, 500, __sc.ents.find(e => e.isBot), false, 'ar'); }); await both(300); a.same(await a.eval(() => [__sc.player.alive, __sc.player.deaths]), [false, 1], 'cracked by a bot'); await both(4500); a.check(await a.eval(() => __sc.player.alive), 'you did not hatch again');
      const m = mine(a, a.uid); a.same([m.k, m.dt], [0, 0], 'the score the database is given'); a.check(!/"by":|"b[0-9]"/.test(JSON.stringify(Object.values(a.db.at('rooms'))[0].events || {})), 'something about the bots was sent to the room');
    }, async (a, b, both) => {
      await both(3000); a.same([await bots(a), await bots(b)], [0, 0], 'bots left once two people are in the room'); a.same(await a.eval(() => [__sc.player.kills, __sc.player.deaths]), [0, 0], 'your score once a real player is here');
      const at = await open(a, 6); a.need(at, 'no open ground'); await a.eval(at => { const p = __sc.player; p.pos.set(...at.me); p.vel.set(0, 0, 0); p.yaw = at.yaw; p.pitch = -0.05; }, at); await b.eval(at => { const p = __sc.player; p.pos.set(...at.it); p.vel.set(0, 0, 0); p.spawnShield = 0; }, at); await both(800);
      await a.page.mouse.down(); await both(4000, () => b.eval(() => !__sc.player.alive)); await a.page.mouse.up(); await both(500); a.same([await a.eval(() => __sc.player.kills), await b.eval(() => __sc.player.deaths)], [1, 1], 'a real crack, in both windows');
      // nobody heard because this window's own connection has stalled isn't being alone
      await a.eval(() => { const m = __sc.Net.refs.me; window.__set = m.set; m.set = () => new Promise(() => {}); }); await both(6000); await b.eval(() => { __sc.toMenu(); }); await both(4000); a.same(await bots(a), 0, 'bots while the connection has stalled');
      await a.eval(() => { __sc.Net.refs.me.set = window.__set; }); a.need(await both(25000, async () => await bots(a) > 0), 'the other player left and no bots came back'); a.same(mine(a, a.uid).k, 1, 'the real crack is still what the room is shown');
      // the match against the bots is over and its results are up: whoever comes now gets a game at once
      await a.eval(() => { __sc.player.kills = 99; }); a.need(await both(3000, () => a.eval(() => __sc.state === 'end')), 'enough cracks to win and the match goes on'); await b.press('#quick'); a.need(await both(12000, () => a.eval(() => __sc.remotes.size > 0)), 'the other player did not get back in');
      a.need(await both(2000, () => a.eval(() => __sc.state === 'playing')), 'a real player waits for the results of a match against bots'); await both(1500); a.same([await bots(a), await a.eval(() => __sc.Net.matchId) === await b.eval(() => __sc.Net.matchId)], [0, true], 'bots left, and both windows in one match');
    }) }, test: onlineTest },
    [FILLFLAG]: { spec: { online: quick('ctf', async (a, both) => {
      a.same(await a.eval(() => [0, 1].map(k => __sc.ents.filter(e => e.team === k).length)), [3, 3], 'eggs on the two teams'); await a.eval(() => { __sc.ctf.S.s[__sc.player.team] = 2; });
      await a.eval(() => { const t = __sc.player.team, f = [{ st: 0 }, { st: 0 }]; f[1 - t] = { st: 1, by: __sc.Net.uid }; __sc.Net.refs.round.update({ ctf: { s: [0, 0], f } }); }); /* as if a flag was being carried when the bots came */ await both(1500); a.same(await a.eval(() => __sc.ctf.S.s[__sc.player.team]), 2, 'the score against bots');
    }, async (a, b, both) => {
      await both(3000); a.same([await bots(a), await bots(b)], [0, 0], 'bots left once two people are in the room'); a.same(await a.eval(() => __sc.ctf.S.s), [0, 0], 'captures against bots once a real player is here'); a.same(await b.eval(() => __sc.ctf.S.s), [0, 0], 'captures in the other window'); for (const t of [a, b]) a.same(await t.eval(() => __sc.ctf.S.f.map(f => f.st)), [0, 0], 'the flag carried when the bots came is home again'); a.check(await a.eval(() => __sc.player.team) !== await b.eval(() => __sc.player.team), 'both on one team');
    }) }, test: onlineTest },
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
    { name: 'no bots come when you are alone', find: 'FILL_WAIT=2', put: 'FILL_WAIT=1e9', test: FILL },
    { name: 'a stalled connection brings bots', find: 'if(!filling&&performance.now()-Net.heard>5000){fillT=0;return}', put: '', test: FILL },
    { name: 'a real player waits for the results of a bot match', find: "if(state==='end'&&endTimer>-5)endTimer=-5;", put: '', test: FILL },
    { name: 'the bots stay when a real player comes', find: 'clearBots();for(const n of nades)scene.remove(n.m)', put: 'for(const n of nades)scene.remove(n.m)', test: FILL },
    { name: 'the flag from before the bots is back in your hands', find: "{n.f[k]={st:0};ctfDo({a:'lost',k,by:player.id})}", put: ';', test: FILLFLAG },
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
    { name: 'an empty gun stays empty', find: "if(e.ammo[e.wkey]<=0){startReload(e);", put: 'if(e.ammo[e.wkey]<=0){', test: 'an empty gun fills itself, and a reload you break off gives nothing' },
    { name: 'a reload goes on after a swap', find: "'cracker';e.reloadT=0;", put: "'cracker';", test: 'an empty gun fills itself, and a reload you break off gives nothing' },
    { name: 'a yolk bomb goes through walls', find: 'if(!los(o,c,false))continue;', put: '', test: 'a yolk bomb hurts most up close, you only half, nobody behind a wall, and you carry two' },
    { name: 'your own bomb hurts you in full', find: 'if(t.id===n.owner)dmg*=.5;', put: '', test: 'a yolk bomb hurts most up close, you only half, nobody behind a wall, and you carry two' },
    { name: 'you never run out of bombs', find: 'e.grenades--;e.spawnShield=0;', put: 'e.spawnShield=0;', test: 'a yolk bomb hurts most up close, you only half, nobody behind a wall, and you carry two' },
    { name: 'the head counts like the body', find: 'let dmg=w.dmg*(he.head?w.head:1)*falloff(w,t);', put: 'let dmg=w.dmg*falloff(w,t);', test: 'a shot in the head costs more, and health comes back after a while without a hit' },
    { name: 'health never comes back', find: 'e.hp=Math.min(100,e.hp+dt*18);', put: '', test: 'a shot in the head costs more, and health comes back after a while without a hit' },
    { name: 'health comes back at once', find: 'if(clock-e.lastHurt>4.5&&e.hp<100', put: 'if(e.hp<100', test: 'a shot in the head costs more, and health comes back after a while without a hit' },
    { name: 'no picking a gun while cracked', find: 'if(n>=1&&n<=5){setLoadout(PRIMARIES[n-1]);hudDirty=true}', put: '', test: 'the gun you pick comes with your next egg, and stays picked' },
    { name: 'a gun picked in the pause is there at once', find: 'player.alive&&player.spawnShield>0&&player.slot===0', put: 'player.alive&&player.slot===0', test: 'the gun you pick comes with your next egg, and stays picked' },
    { name: 'the gun you picked is forgotten', find: "store.set('loadout',k);", put: '', test: 'the gun you pick comes with your next egg, and stays picked' },
    { name: 'Snipers Only still has pistols and bombs', find: 'const oneGun=()=>!!(RULES.guns||RULES.ladder);', put: 'const oneGun=()=>!!RULES.ladder;', test: 'Snipers Only leaves everybody one gun and no bombs, and in One-Shot one bullet cracks' },
    { name: 'One-Shot takes as many as ever', find: "if(RULES.one&&wkey!=='nade'", put: "if(false&&wkey!=='nade'", test: 'Snipers Only leaves everybody one gun and no bombs, and in One-Shot one bullet cracks' },
    { name: 'a miss counts as a hit on the range', find: 'S.shots++;if(hit)S.hits++;', put: 'S.shots++;S.hits++;', test: 'the training range counts shots, hits and cracks, and nothing there touches the rating' },
    { name: 'a cracked dummy stays away', find: 'e.respawnT-=dt;if(e.respawnT<=0)Range.respawnDummy(e)', put: '', test: 'the training range counts shots, hits and cracks, and nothing there touches the rating' },
    { name: 'the pause button stops nothing', find: "((mode==='practice'||mode==='training')&&paused)||", put: '' },
    { name: 'the Practice button off the edge of a phone', find: '</head>', put: '<style>#practice{position:relative;left:900px}</style></head>', size: 'phone' },
  ],
};
