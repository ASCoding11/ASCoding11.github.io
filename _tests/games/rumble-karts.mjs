// Rumble Karts
// you and one bot that does nothing, 14 metres apart on open floor and facing the same way (you behind, or in front)
const duel = (t, item, behind = true) => t.eval(([item, behind]) => {
  const R = __rumble, me = R.S.me, open = (x, z) => { for (let d = -3; d <= 22; d++) if (R.pointBlocked(x, z + d, 3) || R.lavaNear(x, z + d, 5) || Math.abs(z + d) > 80) return false; return true; }; let at = null;
  for (let x = -60; x <= 60 && !at; x += 4) for (let z = -70; z <= 50 && !at; z += 4) if (open(x, z)) at = [x, z];
  const [bot, ...rest] = [...R.karts.values()].filter(k => k !== me); rest.forEach(k => k.dispose()); bot.ai = { think: () => ({ throttle: 0, steer: 0, fire: !!bot.shoot }) }; window.__bot = bot;
  for (const [k, d] of [[me, behind ? 0 : 14], [bot, behind ? 14 : 0]]) { if (k.dead) k.respawn(); Object.assign(k, { x: at[0], z: at[1] + d, h: 0, vx: 0, vz: 0, fwd: 0, hp: 100, shield: 0, blast: 0, item: null }); }
  const k = behind ? me : bot; k.item = item; k.itemHeld = 9; k.arrows = item === 'gandiva' ? 3 : 0; R.S.camSnap = true;
}, [item, behind]);
const go = async (t, mode = 'classic') => { await t.press(`#modes [data-m=${mode}]`); await t.press('#bBots'); await t.needs(() => __rumble.S.mode === 'offline' && __rumble.S.me && !__rumble.S.me.dead, 3000, 'the round did not start'); await t.run(300); };
const over = async t => { await t.eval(() => { __rumble.S.round.ends = __rumble.Net.now() + 200; }); await t.needs(() => !document.querySelector('#results').hidden, 3000, 'the three minutes are over and there are no results'); };

const LATE = 'the results and the wins counted agree when a shot lands after the end';

export default {
  ready: () => window.__rumble && __rumble.karts.size > 3,
  start: async t => { await t.page.fill('#inName', 'Tester'); await t.press('#swatches .sw:nth-child(3)'); await t.press('#modes [data-m=zone]'); await t.press('#bBots'); },
  playing: () => __rumble.S.mode === 'offline' && __rumble.S.phase === 'play' && document.querySelector('#menu').hidden,
  now: () => { const k = __rumble.S.me; return k && [k.x.toFixed(2), k.z.toFixed(2), k.h.toFixed(2)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#joy'); await t.drag(x, y, x + 15, y - 40, 2500); await t.press('#fire'); } else { await t.page.keyboard.down('w'); await t.run(1200); await t.key('d', 500); await t.key(' ', 100); await t.run(700); await t.page.keyboard.up('w'); } },
  // it has no pause: Esc and Leave go back to the menu (see the bug list)
  more: async t => { if (t.touch) { const [x, y] = await t.mid('#joy'); await t.drag(x, y, x, y - 40, 900); } else await t.key('s', 900); },
  restart: async t => { await over(t); await t.fits('the results'); await t.needs(() => __rumble.S.round.id === 2, 12000, 'the next round never came'); }, fresh: () => __rumble.S.me.score === 0 && document.querySelector('#results').hidden,
  saves: ['rk_name', 'rk_mode', 'rk_color'], saved: () => [document.querySelector('#inName').value, document.querySelector('#modes [aria-checked=true]').textContent, document.querySelector('#swatches [aria-checked=true]').getAttribute('aria-label')],

  rules: {
    'a rocket wrecks, the wreck counts, and most wrecks win': async t => {
      await go(t); await duel(t, 'rocket'); await t.key(' ', 50); await t.needs(() => __bot.dead, 2500, 'a rocket fired straight at a kart did not wreck it'); await t.run(400); t.same(await t.eval(() => [__rumble.S.me.score, __rumble.S.me.item]), [1, null], 'your wrecks and what you hold after the shot');
      t.same(await t.text('#lb .lb-row.me .sc'), '1', 'wrecks on screen'); await over(t); t.same(await t.text('#rWinner'), 'You win with 1 wreck', 'the results');
    },
    'being wrecked puts you back three seconds later': async t => {
      await go(t); await duel(t, 'rocket', false); await t.eval(() => { __bot.shoot = true; }); await t.needs(() => __rumble.S.me.dead, 3000, 'a rocket in the back did nothing'); t.same(await t.text('#bTitle'), 'Wrecked!', 'the words on screen'); t.same(await t.eval(() => __bot.score), 1, 'wrecks of the one who shot');
      await t.eval(() => { __bot.shoot = false; }); await t.run(2700); t.check(await t.eval(() => __rumble.S.me.dead), 'you are back before three seconds are over'); await t.run(500); t.same(await t.eval(() => [__rumble.S.me.dead, __rumble.S.me.hp]), [false, 100], 'dead or not, and armour, after three seconds');
      await over(t); t.check(/^(?!You).* wins with 1 wreck$/.test(await t.text('#rWinner')), 'the results after losing: ' + await t.text('#rWinner'));
    },
    'driving through a ? box gives a weapon': async t => {
      await go(t); await duel(t, null); const ok = await t.eval(() => { const R = __rumble, me = R.S.me; for (const [x, z] of R.BOX_POS) if ([4, 6, 8, 10].every(d => !R.pointBlocked(x, z - d, 3) && !R.lavaNear(x, z - d, 4))) { Object.assign(me, { x, z: z - 9, h: 0, vx: 0, vz: 0, fwd: 0, item: null }); return true; } }); t.need(ok, 'no box with open floor in front of it');
      await t.page.keyboard.down('w'); const got = await t.until(() => __rumble.S.me.item, 2500); await t.page.keyboard.up('w'); t.check(got, 'nothing in hand after driving through a ? box'); await t.run(900); t.same(await t.text('#slotName'), await t.eval(() => { const m = __rumble.S.me; return m.item === 'cream' ? '2 blobs' : m.item === 'gandiva' ? '3 arrows' : __rumble.ITEMS[m.item].name; }), 'the weapon on screen');
    },
    'Zone: a point a second alone, none with a rival inside': async t => {
      await go(t, 'zone'); await duel(t, null); const at = who => t.eval(who => { const R = __rumble, z = R.zoneInfo().cur; for (const k of [R.S.me, __bot]) { k.x = z.x + (k === __bot ? 5 : 0); k.z = z.z + (k === __bot && !who ? 60 : 0); k.vx = k.vz = 0; } }, who); const score = () => t.eval(() => __rumble.S.me.score);
      await at(false); await t.run(4100); const a = await score(); t.same(a, 4, 'points after four seconds alone in the zone'); await at(true); await t.run(3000); t.check(await score() - a <= 1, `points with a rival in the zone: from ${a} to ${await score()}`);
    },
    'Gun Game: a wreck gives the next weapon, the last one wins': async t => {
      await go(t, 'gun'); await duel(t, 'rocket'); await t.key(' ', 50); await t.needs(() => __bot.dead, 2500, 'the rocket missed'); await t.run(1500); t.same(await t.eval(() => [__rumble.S.me.score, __rumble.S.me.item || __rumble.S.me.blast && 'blaster']), [1, 'blaster'], 'level and weapon after the first wreck'); await t.run(2500);
      await duel(t, 'gandiva'); await t.eval(() => { __rumble.S.me.gg = __rumble.S.me.score = 13; }); await t.key(' ', 50); await t.needs(() => !document.querySelector('#results').hidden, 5000, 'a wreck with the last weapon did not win'); t.same(await t.text('#rWinner'), 'You won Gun Game', 'the results');
    },
    'a computer driver does not fire the bow at a wall': async t => {
      await go(t); const got = await t.eval(() => {
        const R = __rumble, me = R.S.me, bot = [...R.karts.values()].find(k => k !== me && k.ai), out = {}, free = (x, z) => !R.pointBlocked(x, z, 2);
        const ask = (x, z) => { for (const [k, d] of [[bot, 0], [me, 30]]) Object.assign(k, { x, z: z + d, h: 0, vx: 0, vz: 0, fwd: 0, dead: false, hp: 100, shield: 0, ghost: 0 }); Object.assign(bot, { item: 'gandiva', arrows: 3, itemHeld: 3 }); Object.assign(bot.ai, { target: me, retarget: 9, delay: .5, rev: 0, stuck: 0 }); return !!bot.ai.think(1 / 30).fire; };
        for (let x = -80; x <= 80; x += 8) for (let z = -80; z <= 50; z += 8) {
          if (!free(x, z) || !free(x, z + 30)) continue; let solid = 0, near = 0; for (let d = 0; d <= 30; d += .5) { if (R.pointBlocked(x, z + d, 0)) solid++; if (R.pointBlocked(x, z + d, 2)) near++; }
          if (solid > 3 && !('wall' in out)) out.wall = ask(x, z); if (!near && !('open' in out)) out.open = ask(x, z);
        } return out;
      }); t.same([got.wall, got.open], [false, true], 'does it fire with a wall in the way, and in the open');
    },
    'lava burns, and whoever knocked you in gets the wreck': async t => {
      await go(t); await t.eval(() => { __rumble.setMap(__rumble.MAPS.findIndex(m => m.id === 'foundry')); }); await duel(t, null); const into = who => t.eval(who => { const R = __rumble, z = R.ZONES.find(z => z.k === 'lava'), k = who ? __bot : R.S.me; Object.assign(k, { x: z.x, z: z.z, vx: 0, vz: 0, fwd: 0 }); }, who);
      await t.eval(() => { __bot.damage(10, __rumble.S.me.id, __rumble.S.me.name, 'rocket', 0, 0); }); await into(true); t.need(await t.until(() => __bot.dead, 3000), 'the lava did not wreck the kart in it'); await t.run(200); t.same(await t.eval(() => [__rumble.S.me.score, __bot.score]), [1, 0], 'wrecks of the one who hit it before it went in, and its own');
      await into(false); t.need(await t.until(() => __rumble.S.me.dead, 3000), 'the lava did not wreck you'); await t.run(200); t.same(await t.eval(() => [__rumble.S.me.score, [...__rumble.karts.values()].filter(k => k !== __rumble.S.me).reduce((a, k) => a + k.score, 0)]), [1, 0], 'your wrecks and those of the rest after you drove in by yourself'); t.check(await t.seen('#banner'), 'nothing on screen says what happened');
    },
    'special weapons land on the map, and driving over one gives it': async t => {
      await go(t); await duel(t, null); const at = s => t.eval(s => { __rumble.S.round.st = __rumble.Net.now() - s * 1000; }, s); await at(28); await t.run(1000); t.same(await t.eval(() => __rumble.drops.length), 0, 'specials on the map after 29 seconds'); await t.needs(() => __rumble.drops.length === 1, 2000, 'nothing landed after 30 seconds');
      const [it, tier] = await t.eval(() => { const d = __rumble.drops[0], me = __rumble.S.me; Object.assign(me, { x: d.x, z: d.z - 4.2, h: 0, vx: 0, vz: 0, fwd: 0, item: null }); return [d.it, __rumble.ITEMS[d.it].tier]; }); t.same(tier, 2, 'how rare the first one is (2: Epic)'); await t.key('w', 600);
      t.same(await t.eval(() => [__rumble.S.me.item, __rumble.drops[0].up]), [it, false], 'what you hold, and whether it is still lying there'); await at(151); await t.run(100); t.same(await t.eval(() => __rumble.drops.map(d => d.it).pop()), 'gandiva', 'the last one, with 30 seconds left');
    },
    'Gun Game: a wreck with another weapon does not count': async t => {
      await go(t, 'gun'); const shoot = async gg => { await duel(t, 'rocket'); await t.eval(gg => { const me = __rumble.S.me; me.gg = me.score = gg; }, gg); await t.key(' ', 50); await t.needs(() => __bot.dead, 2500, 'the rocket missed'); await t.run(300); return t.eval(() => __rumble.S.me.score); };
      t.same(await shoot(1), 1, 'your level after a wreck with a rocket, when it is the turn of the second weapon'); t.same(await shoot(0), 1, 'your level after the same wreck, when it is the turn of the rocket');
    },
    [LATE]: async t => {
      await go(t); await duel(t, 'rocket'); await t.eval(() => { __rumble.S.round.ends = __rumble.Net.now() + 90; }); await t.key(' ', 50); await t.needs(() => __rumble.S.phase === 'results', 1000, 'the round did not end'); await t.needs(() => __bot.dead, 2000, 'the rocket missed'); await t.run(1000);
      const won = await t.eval(() => +(/wins\\?":(\d+)/.exec(JSON.stringify(localStorage['lbs:v2'] || '')) || [])[1] || 0); t.same((await t.text('#rWinner')).startsWith('You win'), won === 1, `the card says “${await t.text('#rWinner')}” and ${won} wins were counted: does that agree`);
      t.same(await t.eval(() => [document.querySelector('#results .kd').textContent.match(/[\d.]+$/)[0], document.querySelector('#bSub').textContent.includes('+1')]), ['0.00', false], 'your K/D for the round, and whether the banner still says +1');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#inName', t.uid.slice(0, 8)); await t.page.fill('#inRoom', room); await t.press('#bOnline'); await t.needs(() => __rumble.S.mode === 'online' && __rumble.S.me, 8000, 'could not get into the room'); },
    players: () => __rumble.karts.size,
    then: async (a, b, both) => {
      a.need(await both(6000, async () => await a.eval(() => !__rumble.S.me.dead) && await b.eval(() => !__rumble.S.me.dead)), 'the round did not start for both');
      const spot = await a.eval(() => { const R = __rumble; for (let x = -60; x <= 60; x += 4) for (let z = -70; z <= 50; z += 4) { let ok = true; for (let d = -3; d <= 22 && ok; d++) ok = !R.pointBlocked(x, z + d, 3) && !R.lavaNear(x, z + d, 5); if (ok) return [x, z]; } });
      const put = (t, d, item) => t.eval(([x, z, d, item]) => Object.assign(__rumble.S.me, { x, z: z + d, h: 0, vx: 0, vz: 0, fwd: 0, shield: 0, item, itemHeld: 9 }), [...spot, d, item]); await put(a, 0, 'rocket'); await put(b, 14, null); await both(700);
      const see = await a.eval(() => { const k = [...__rumble.karts.values()].find(k => !k.local); return [k.x, k.z, k.name]; }); a.check(Math.hypot(see[0] - spot[0], see[1] - spot[1] - 14) < 1.5, 'the other kart is drawn somewhere else than where it is'); a.same(see[2], 'tester02', 'the name of the other kart');
      await a.eval(() => { __rumble.S.me.shield = 0; }); await b.eval(() => { __rumble.S.me.shield = 0; }); await a.key(' ', 50); a.need(await both(3000, () => b.eval(() => __rumble.S.me.dead)), 'a rocket from one window did not wreck the kart in the other'); await both(500);
      a.same([await a.eval(() => __rumble.S.me.score), await b.eval(() => [...__rumble.karts.values()].find(k => !k.local).score)], [1, 1], 'the wreck in both windows');
    },
  },
  breaks: [
    { name: 'a hit after the time is up counts for the K/D and gets a +1', find: "const live = S.phase === 'play';", put: 'const live = true;', test: LATE },
    { name: 'a hit after the time is up still counts', find: "if (S.phase !== 'play') return;                      // the time", put: "if (S.gm === 'gun' && S.phase !== 'play') return;    // the time", test: LATE },
    { name: 'wrecks do not count', find: "if (S.gm !== 'gun') { k.score++; return; }", put: "if (S.gm !== 'gun') return;", test: 'a rocket wrecks, the wreck counts, and most wrecks win' },
    { name: 'back at once after a wreck', find: 'this.respawnT = RESPAWN_S', put: 'this.respawnT = .2', test: 'being wrecked puts you back three seconds later' },
    { name: 'boxes cannot be picked up', find: 'if (b.up && Math.hypot(this.x - b.x, this.z - b.z) < 2.8) {', put: 'if (false) {', test: 'driving through a ? box gives a weapon' },
    { name: 'the zone counts with rivals in it', find: 'zone.holder = inside.length === 1 ? inside[0] : null;', put: 'zone.holder = inside[0] || null;', test: 'Zone: a point a second alone, none with a rival inside' },
    { name: 'the last weapon does not win', find: 'if (k.gg >= GG_LADDER.length) { ggWin(k); return; }', put: 'if (k.gg >= GG_LADDER.length) return;', test: 'Gun Game: a wreck gives the next weapon, the last one wins' },
    { name: 'a push into the lava is worth nothing', find: "this.die(lb ? lb.o : ''", put: "this.die(''", test: 'lava burns, and whoever knocked you in gets the wreck' },
    { name: 'the bow fires at walls', find: 'Math.abs(ae) < .6 && lineClear(k.x, k.z, e.x, e.z)', put: 'Math.abs(ae) < .6', test: 'a computer driver does not fire the bow at a wall' },
    { name: 'lava only glows', find: 'this.hp -= 60 * dt;', put: '', test: 'lava burns, and whoever knocked you in gets the wreck' },
    { name: 'specials cannot be picked up', find: 'claimDrop(k, d); break;', put: 'break;', test: 'special weapons land on the map, and driving over one gives it' },
    { name: 'the last special never lands', find: 'const DROP_AT = [30, 60, 90, 120, 150];', put: 'const DROP_AT = [30, 60, 90, 120, 999];', test: 'special weapons land on the map, and driving over one gives it' },
    { name: 'any wreck gives the next weapon', find: 'if (!ggCounts(w, e.w, e.lw)) {', put: 'if (false) {', test: 'Gun Game: a wreck with another weapon does not count' },
    { name: 'the driver name is not kept', find: "store.set('name', player.name);", put: '' },
    { name: 'the next round never starts', find: 'S.round = { id: (S.round ? S.round.id : 0) + 1', put: 'if (!S.round) S.round = { id: 1' },
    { name: 'hits stay in their own window', find: "case 'hit': {", put: "case 'hit': if (Net.online) break; {", test: 'online' },
  ],
};
