// Backrooms 1v1-4v4
// the fight, with the Entity held still a few metres in front of you: its gun is never loaded and it builds nothing
const fight = async (t, gun = false) => {
  await t.press('#play'); await t.needs(() => __br.phase === 'fight', 4000, 'the round never began');
  await t.eval(gun => { const p = __br.player, o = __br.opp, at = [p.pos.x + 5, 0, p.pos.z]; clearInterval(window.__pin); window.__pin = setInterval(() => { o.pos.set(...at); o.vel.set(0, 0, 0); o.buildCd = 99; if (!gun && o.alive) o.reloadT = 99; if (window.__aim) __br.aimAt(o); }, 16); }, gun);
};
const shoot = async (t, until, ms = 4000) => { await t.eval(() => { window.__aim = true; }); await t.run(50); await t.page.mouse.down(); const ok = await t.until(until, ms); await t.page.mouse.up(); await t.eval(() => { window.__aim = false; }); await t.run(17); return ok; };
const pause = t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock()));

export default {
  ready: () => window.__br && !document.querySelector('#menu').hidden,
  start: async t => { await t.press('#dEasy'); await t.press('#play'); await t.needs(() => __br.phase === 'fight', 4000, 'the round never began'); },
  playing: () => __br.state === 'playing' && document.querySelector('#pause').hidden,
  now: () => [__br.player.pos.x, __br.player.pos.z, __br.opp.pos.x, __br.opp.pos.z].map(v => +v.toFixed(2)),
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 900); await t.press('#tJump'); await t.drag(...await t.mid('#tFire'), 300, 560, 400); await t.drag(260, 300, 330, 300, 400); }
    else { await t.key('w', 800); await t.page.mouse.move(700, 384); await t.run(200); await t.page.mouse.move(850, 384); await t.key(' ', 400); await t.page.mouse.down(); await t.run(300); await t.page.mouse.up(); await t.key('d', 400); }
  },
  pause, paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => { __br.score.opp = 4; __br.score.you = 0; if (__br.player.alive) __br.damageEntity(__br.player, 999, false, __br.opp); else __br.score.opp = 5; }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'five lost rounds did not end the match'); await t.fits('the end screen'); await t.run(300); await t.press('#again'); },
  fresh: () => __br.score.you === 0 && __br.score.opp === 0 && __br.player.hp === 100,
  saves: ['br1v1-diff'], saved: () => document.querySelector('#diffSeg [aria-checked=true]').id,

  rules: {
    'shooting the Entity down wins the round, and the fifth round the match': async t => {
      await fight(t); t.same(await t.eval(() => [__br.opp.hp, __br.opp.shield]), [100, 50], 'the Entity’s health and shield'); t.check(await shoot(t, () => !__br.opp.alive), 'four seconds of rifle fire did not bring the Entity down');
      t.same([await t.text('#sYou'), await t.text('#sBot')], ['1', '0'], 'the score after one round'); t.same(await t.eval(() => __br.state), 'playing', 'the match after one round'); await t.needs(() => __br.phase === 'fight' && __br.opp.alive, 6000, 'the next round never came');
      t.same(await t.eval(() => [__br.player.hp, __br.player.shield, __br.player.ammo[0]]), [100, 50, 30], 'your health, shield and rifle in a new round'); await t.eval(() => { __br.score.you = 4; }); await t.eval(() => { const o = __br.opp, p = __br.player; clearInterval(__pin); const at = [p.pos.x + 5, 0, p.pos.z]; window.__pin = setInterval(() => { o.pos.set(...at); o.vel.set(0, 0, 0); if (o.alive) o.reloadT = 99; if (window.__aim) __br.aimAt(o); }, 16); });
      await shoot(t, () => !__br.opp.alive); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'five rounds did not end the match'); t.same([await t.text('#endTitle'), await t.text('#eYou'), await t.text('#eBot')], ['YOU GOT OUT', '5', '0'], 'the end screen');
    },
    'the Entity wins the round when it gets you, and the fifth is the end': async t => {
      await fight(t, true); await t.eval(() => { const p = __br.player; __br.score.opp = 4; __br.score.you = 2; p.shield = 0; p.hp = 1; }); await t.needs(() => !__br.player.alive, 10000, 'the Entity five metres away never hit you');
      await t.needs(() => !document.querySelector('#end').hidden, 5000, 'five lost rounds did not end the match'); t.same([await t.text('#endTitle'), await t.text('#eYou'), await t.text('#eBot')], ['NO EXIT', '2', '5'], 'the end screen');
    },
    'a wall you build stops bullets until it breaks': async t => {
      await fight(t); await t.eval(() => { __br.player.yaw = -Math.PI / 2; __br.player.pitch = 0; }); await t.key('q'); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [...__br.pieces.values()].map(p => p.spec.kind)), ['wall'], 'what was built');
      await t.key('1'); await t.run(400); await shoot(t, () => false, 500); t.same(await t.eval(() => [__br.pieces.size, __br.opp.hp + __br.opp.shield]), [1, 150], 'the wall, and the health of the Entity behind it, after half a second of fire');
      t.check(await shoot(t, () => __br.pieces.size === 0, 2000), 'the wall never broke'); t.check(await shoot(t, () => __br.opp.hp + __br.opp.shield < 150, 1500), 'nothing hits the Entity after the wall is gone');
    },
    'an empty rifle reloads before it fires again': async t => {
      await fight(t); await t.eval(() => { __br.player.ammo[0] = 2; __br.player.yaw = Math.PI / 2; }); await t.page.mouse.down(); await t.run(500); t.same(await t.eval(() => __br.player.ammo[0]), 0, 'bullets left after firing the last two'); t.check(await t.seen('#reload'), 'the reload bar is not shown'); await t.page.mouse.up(); await t.run(1800); t.same([await t.eval(() => __br.player.ammo[0]), await t.text('#am0')], [30, '30 / 30'], 'bullets after reloading');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __br.lobbyShown, 12000, 'could not get into the room'); },
    players: () => (__br.online ? __br.liveHumans().length : 0),
    then: async (a, b, both) => {
      for (const [t, id] of [[a, '#joinRed'], [b, '#joinBlue']]) if (await t.eval(id => !document.querySelector(id).disabled, id)) await t.press(id); await both(800); await a.press('#startMatch'); a.need(await both(15000, async () => (await a.eval(() => __br.phase)) === 'fight' && (await b.eval(() => __br.phase)) === 'fight'), 'the match never started in both windows');
      a.same(await a.eval(() => __br.mapKey), await b.eval(() => __br.mapKey), 'the rooms in the two windows'); const at = await a.eval(() => { const p = __br.player.pos; return [p.x, p.z]; }); await b.eval(([x, z]) => __br.teleport(x + 5, z), at); await both(600);
      await a.page.mouse.move(683, 384); await a.eval(() => { const e = [...__br.remotes.values()][0]; window.__pin = setInterval(() => __br.aimAt(e), 16); }); await both(100); await a.page.mouse.down(); a.check(await both(5000, () => b.eval(() => !__br.player.alive)), 'five seconds of fire in one window did not bring down the player in the other'); await a.page.mouse.up();
      await both(1000); for (const [t, w] of [[a, 'first'], [b, 'second']]) a.same([await t.text('#sYou'), await t.text('#sBot')], ['1', '0'], `Red’s and Blue’s score in the ${w} window`);
    },
  },
  breaks: [
    { name: 'a won round is not counted', find: 'if(victim===opp){score.you++;', put: 'if(victim===opp){', test: 'shooting the Entity down wins the round, and the fifth round the match' },
    { name: 'the match never ends', find: 'if(score.you>=FIRST_TO||score.opp>=FIRST_TO)endMatch();', put: 'if(false)endMatch();', test: 'the Entity wins the round when it gets you, and the fifth is the end' },
    { name: 'walls never break', find: 'if(pc.hp<=0){removePiece(pc,true);return}', put: '', test: 'a wall you build stops bullets until it breaks' },
    { name: 'an empty rifle stays empty', find: 'e.ammo[e.wi]=WEAPONS[e.wi].mag', put: 'e.ammo[e.wi]=0', test: 'an empty rifle reloads before it fires again' },
    { name: 'the pause screen does not stop the game', find: "const running=state==='playing'&&(!paused||online);", put: "const running=state==='playing';" },
    { name: 'the difficulty is not kept', find: "store.set('diff',d)", put: '0' },
  ],
};
