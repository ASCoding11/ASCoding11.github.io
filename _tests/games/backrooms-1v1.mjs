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
    'one sniper bullet hurts in the body and is the end in the head': async t => {
      await fight(t); await t.key('3'); await t.run(300); await t.page.keyboard.down('Shift'); const at = up => t.eval(up => { clearInterval(window.__look); window.__look = setInterval(() => __br.aimAt({ pos: __br.opp.pos.clone().setY(up) }), 16); }, up), one = async () => { await t.run(100); await t.page.mouse.down(); await t.run(17); await t.page.mouse.up(); await t.run(200); return t.eval(() => [__br.opp.alive, __br.opp.hp + __br.opp.shield]); };
      await at(0); await t.run(100); t.check(await t.seen('#scope'), 'holding Shift with the sniper shows no scope'); const [alive, left] = await one(); t.check(alive && left < 100 && left > 0, `a bullet in the body leaves it with ${left} of 150`); t.same(await t.text('#sYou'), '0', 'your score after it');
      await t.eval(() => { __br.opp.hp = 100; __br.opp.shield = 50; }); await at(0.68); await t.run(1300); t.same((await one())[0], false, 'whether it lives with a bullet in the head'); t.same(await t.text('#sYou'), '1', 'your score after that'); await t.page.keyboard.up('Shift');
    },
    'a door you cut in your own wall lets you through, and R shuts it again': async t => {
      await fight(t); const z = await t.eval(() => { clearInterval(__pin); const o = __br.opp, p = __br.player; window.__pin = setInterval(() => { o.pos.set(p.pos.x - 3, 40, p.pos.z); o.vel.set(0, 0, 0); o.reloadT = 99; }, 16); p.yaw = -Math.PI / 2; p.pitch = 0; return p.pos.z; });
      await t.key('q'); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.key('1'); await t.run(300); const wall = await t.eval(() => __br.pieces.size === 1 ? [...__br.pieces.values()][0].spec.x * 4 : 0); t.need(wall, 'no wall was built'); const stand = () => t.eval(([w, z]) => { __br.teleport(w - 2.5, z); __br.player.yaw = -Math.PI / 2; __br.player.pitch = 0; }, [wall, z]);
      const through = async () => { await stand(); await t.key('w', 700); await t.run(100); const past = await t.eval(w => __br.player.pos.x > w, wall); await stand(); await t.run(100); return past; }, state = () => t.eval(() => [[...__br.pieces.values()].map(p => p.ed), __br.mode]);
      const look = (u, v) => t.eval(([u, v]) => { const { player: p, camera: c, edit } = __br, to = __br.edPoint(edit ? edit.pc.spec : [...__br.pieces.values()][0].spec, u, v).clone(); for (let i = 0; i < 4; i++) { __br.updateCamera(0); p.yaw = Math.atan2(-(to.x - c.position.x), -(to.z - c.position.z)); p.pitch = Math.atan2(to.y - c.position.y, Math.hypot(to.x - c.position.x, to.z - c.position.z)); } }, [u, v]);
      t.check(!await through(), 'you walk through a whole wall'); await look(1.5, 1.5); await t.run(50); await t.page.keyboard.down('g'); await t.run(300); await look(1.5, 0.5); await t.run(100); await t.page.keyboard.up('g'); await t.run(50); t.same(await state(), [[18], 'combat'], 'the wall after holding G and looking from its middle down, and whether you can fight on');
      t.check(await through(), 'the door does not let you through'); await look(2.5, 1.5); await t.run(50); await t.key('g', 34); await t.key('r'); await t.run(50); t.same(await state(), [[0], 'combat'], 'the wall after G and R, and whether you can fight on'); t.check(!await through(), 'you still walk through where the door was');
    },
    'the Entity does you more harm on Hard than on Easy': async t => {
      const harm = async level => { await t.press(level); await fight(t, true); await t.eval(() => { __br.player.hp = 1e5; }); await t.run(24000); const d = await t.eval(() => 1e5 + 50 - __br.player.hp - __br.player.shield); await pause(t); await t.press('#leave'); await t.run(100); return d; }, easy = await harm('#dEasy'), hard = await harm('#dHard');
      t.check(easy > 0, 'on Easy it never hit you in 24 seconds, five metres away'); t.check(hard > easy * 1.25, `in 24 seconds it did ${easy} on Easy and ${hard} on Hard`);
    },
    'after a minute and a half a tag shows where the Entity is, for a moment and then every so often': async t => {
      await fight(t); const F = await t.eval(() => { clearInterval(__pin); const o = __br.opp, at = __br.W - 6; window.__pin = setInterval(() => { o.pos.set(at, 0, at); o.vel.set(0, 0, 0); o.reloadT = o.buildCd = 99; }, 16); __br.findShift = __br.FIND.at - __br.findT - 1; return __br.FIND; });
      const tag = () => t.eval(() => { const e = document.querySelector('.ntag:not([hidden])'); return e ? e.textContent : null; }); await t.run(500); t.same(await tag(), null, 'the tag half a second too early'); t.check(await t.seen('#find'), 'nothing counts down to it'); await t.run(700); const far = await t.eval(() => __br.opp.pos.distanceTo(__br.player.pos)), says = +(/(\d+) m/.exec(await tag()) || [])[1];
      t.check(Math.abs(says - far) < 6, `the tag says ${says} m, and it is ${Math.round(far)} m away`); await t.run(F.show * 1000); t.same(await tag(), null, 'the tag when its moment is over'); await t.run((F.every - F.show) * 1000); t.check(await tag(), 'the tag did not come a second time');
    },
    'a ramp you build carries you up, and a floor at its top holds you there': async t => {
      await fight(t); await t.eval(() => { clearInterval(__pin); const o = __br.opp, p = __br.player; window.__pin = setInterval(() => { o.pos.set(p.pos.x, 40, p.pos.z); o.vel.set(0, 0, 0); o.reloadT = o.buildCd = 99; }, 16); __br.teleport(p.pos.x - 4, p.pos.z); p.yaw = -Math.PI / 2; p.pitch = 0; }); // you start in the middle of three open squares by three
      const at = () => t.eval(() => [+__br.player.pos.y.toFixed(1), __br.player.onGround]), put = async k => { await t.key(k); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(50); }; await put('c'); t.same(await t.eval(() => [...__br.pieces.values()].map(p => p.spec.kind)), ['ramp'], 'what was built'); const x = await t.eval(() => __br.player.pos.x);
      await t.page.keyboard.down('w'); const up = await t.until(x => __br.player.pos.x > x + 4.2, 3000, x); await t.page.keyboard.up('w'); t.need(up, 'the ramp stops you'); await t.run(300); const half = await at(); t.check(half[0] > 1 && half[0] < 4 && half[1], `standing half way up the ramp you are ${half[0]} m high`); await put('f'); t.same(await t.eval(() => [...__br.pieces.values()].map(p => p.spec.kind)), ['ramp', 'floor'], 'what was built after a floor from there');
      await t.page.keyboard.down('w'); await t.until(x => __br.player.pos.x > x + 7, 3000, x); await t.page.keyboard.up('w'); await t.run(1000); const top = await at(); t.check(top[0] > 3.8 && top[0] < 4.5 && top[1], `on the floor at the top of the ramp you stand ${top[0]} m high`);
    },
    'the next round is in another room without your builds, with the rifle, and nobody can shoot until it begins': async t => {
      await fight(t); const room = () => t.eval(() => JSON.stringify(__br.walls())), first = await room(); await t.eval(() => { __br.player.yaw = -Math.PI / 2; __br.player.pitch = 0; }); await t.key('q'); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); t.need(await t.eval(() => __br.pieces.size) === 1, 'no wall was built'); await t.key('2'); await t.run(400);
      await t.eval(() => { clearInterval(__pin); __br.damageEntity(__br.opp, 999, false, __br.player, __br.opp.pos); }); await t.needs(() => __br.phase === 'countdown', 4000, 'the next round never came'); await t.page.mouse.down(); const at = await t.eval(() => [__br.opp.pos.x, __br.opp.pos.z]); await t.run(1300); t.same(await t.eval(() => [__br.phase, __br.pieces.size, __br.player.wi, __br.player.ammo[0]]), ['countdown', 0, 0, 30], 'the phase, the builds, your gun and its bullets, with the mouse held down before the round begins');
      t.same(await t.eval(() => [__br.opp.pos.x, __br.opp.pos.z]), at, 'where the Entity stands before it begins'); t.check(await room() !== first, 'the second round is in the same room'); await t.needs(() => __br.phase === 'fight', 1000, 'the round never began'); await t.run(300); t.check(await t.eval(() => __br.player.ammo[0] < 30), 'the rifle does not fire once the round has begun'); await t.page.mouse.up();
    },
    'the shotgun is much weaker from across the room, the rifle is not': async t => {
      await fight(t); await t.eval(() => { clearInterval(__pin); const o = __br.opp, p = __br.player, x = p.pos.x, z = p.pos.z; window.__d = 3; window.__pin = setInterval(() => { p.pos.set(x - __d / 1.414, 0, z - __d / 1.414); o.pos.set(x + __d / 1.414, 0, z + __d / 1.414); for (const e of [o, p]) e.vel.set(0, 0, 0); if (o.alive) o.reloadT = o.buildCd = 99; __br.aimAt(o); }, 16); }); // across the open squares you start in
      const one = async d => { await t.eval(d => { window.__d = d; const o = __br.opp; o.hp = 1000; o.shield = 0; }, d); await t.run(1300); return t.eval(() => { const r = Math.random, o = __br.opp; Math.random = () => 0.5; __br.fire(); Math.random = r; return 1000 - o.hp; }); }; // no spread, so every pellet hits
      const rifle = [await one(2), await one(6.5)]; await t.key('2'); const gun = [await one(2), await one(6.5)]; t.check(rifle[0] > 0 && rifle[0] === rifle[1], `a rifle bullet does ${rifle[0]} from 4 m and ${rifle[1]} from 13 m`); t.check(gun[0] > rifle[0] * 2 && gun[1] > 0 && gun[1] < gun[0] * 0.85, `a shot with the shotgun does ${gun[0]} from 4 m and ${gun[1]} from 13 m`);
    },
    'the Entity finds you wherever you wait': async t => {
      await t.press('#dNormal'); await t.press('#play'); await t.needs(() => __br.phase === 'fight', 4000, 'the round never began'); const far = await t.eval(() => { __br.player.hp = 1e5; return __br.opp.pos.distanceTo(__br.player.pos); }); t.check(far > 12, `the Entity starts ${Math.round(far)} m away`); t.check(await t.until(() => __br.player.shield < 50, 45000), 'in 45 seconds the Entity never got to you');
    },
    'leaving in mid-match, the next one starts at 0 to 0, and the end screen counts that match only': async t => {
      const kill = async me => { await t.needs(() => __br.phase === 'fight', 5000, 'the next round never came'); await t.eval(me => { const { player: p, opp: o } = __br; if (me) __br.damageEntity(o, 999, false, p, o.pos); else __br.damageEntity(p, 999, false, o); }, me); await t.run(100); }; await t.press('#play'); await kill(1); await kill(1); await t.run(20000); await pause(t); await t.press('#leave');
      await t.press('#dHard'); await t.press('#play'); t.same([await t.text('#sYou'), await t.text('#sBot'), await t.eval(() => __br.pieces.size)], ['0', '0', 0], 'the score of a new match'); await kill(0); for (let i = 0; i < 5; i++) await kill(1); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'five rounds did not end the match');
      t.same([await t.text('#eYou'), await t.text('#eBot'), (await t.text('#endKd')).match(/[\d.]+/g)], ['5', '1', ['5', '1', '5.00']], 'the end screen: your rounds, its rounds, and kills, deaths and kills for a death'); const s = (await t.text('#endClock')).split(':').reduce((m, v) => m * 60 + +v, 0); t.check(s > 18 && s < 40, `the end screen says the match took ${s} seconds: six rounds of a few seconds, and the first match is not in it`); t.check(/hard/i.test(await t.text('#endMsg')), 'the end screen does not name the difficulty you played: ' + await t.text('#endMsg'));
    },
    'the shield takes the harm first, the Entity’s and yours, and what it cannot take goes on to the health': async t => {
      await fight(t); const of = who => t.eval(who => [__br[who].shield, __br[who].hp], who); t.same(await of('opp'), [50, 100], 'its shield and health at the start');
      await t.eval(() => { const o = __br.opp; window.__early = 0; window.__first = 0; setInterval(() => { if (o.alive && o.shield > 0 && o.hp < 100) window.__early++; if (!window.__first && o.shield < 50) window.__first = 50 - o.shield; }, 16); });
      t.need(await shoot(t, () => __br.opp.hp < 100, 3000), 'a rifle at five metres never got to its health'); const [shield, hp] = await of('opp'), [early, one] = await t.eval(() => [window.__early, window.__first]); t.same([early, shield], [0, 0], 'the times its health went down with shield left, and the shield once it does'); t.check(one > 0 && (150 - hp) % one === 0, `bullets of ${one} took ${150 - hp} in all: what the shield did not stop was lost`);
      const hit = n => t.eval(n => { const p = __br.player; __br.damageEntity(p, n, false, __br.opp, p.pos.clone()); return [p.shield, p.hp]; }, n); t.same([await hit(30), await hit(30)], [[20, 100], [0, 90]], 'your shield and health after a hit of 30 and another'); await t.run(50); t.same([await t.text('#shNum'), await t.text('#hpNum')], ['0', '90'], 'the shield and the health on the screen');
    },
    'changing guns stops a reload, and each gun keeps its own bullets': async t => {
      await fight(t); const ammo = () => t.eval(() => [...__br.player.ammo]); await t.eval(() => { __br.player.yaw = Math.PI / 2; }); const [a, b] = await ammo(); await t.page.mouse.down(); await t.run(400); await t.page.mouse.up(); const [left] = await ammo(); t.need(left < a - 1, 'the rifle did not fire');
      await t.key('r'); await t.run(300); t.check(await t.seen('#reload'), 'R does not reload'); await t.key('2'); await t.run(300); await t.page.mouse.down(); await t.run(17); await t.page.mouse.up(); await t.run(100); t.same((await ammo()).slice(0, 2), [left, b - 1], 'the bullets in the rifle and the shotgun after changing in the middle of the reload, and a shot');
      await t.run(2600); t.same((await ammo()).slice(0, 2), [left, b - 1], 'the bullets a good while later'); await t.key('1'); await t.run(300); await t.key('r'); await t.run(2000); t.same((await ammo()).slice(0, 2), [a, b - 1], 'the bullets after reloading the rifle only');
    },
    'a wall falls when it is shot enough, and the sniper and the shotgun need far fewer shots than the rifle': async t => {
      await fight(t); const shots = async n => { await t.eval(() => { __br.player.yaw = -Math.PI / 2; __br.player.pitch = 0; }); await t.key('q'); await t.page.mouse.down(); await t.run(50); await t.page.mouse.up(); await t.run(100); t.need(await t.eval(() => __br.pieces.size) === 1, 'no wall was built'); await t.key(String(n)); await t.run(400); const had = await t.eval(i => __br.player.ammo[i], n - 1);
        await t.eval(() => { window.__level = setInterval(() => { __br.player.yaw = -Math.PI / 2; __br.player.pitch = 0; }, 16); }); await t.page.mouse.down(); t.need(await t.until(() => __br.pieces.size === 0, 6000), `gun ${n} does not get through the wall`); await t.page.mouse.up(); await t.eval(() => clearInterval(window.__level)); const used = had - await t.eval(i => __br.player.ammo[i], n - 1); await t.run(1300); return used; };
      await t.eval(() => { clearInterval(__pin); const o = __br.opp, p = __br.player; window.__pin = setInterval(() => { o.pos.set(p.pos.x - 3, 40, p.pos.z); o.vel.set(0, 0, 0); o.buildCd = 99; o.reloadT = 99; }, 16); }); const rifle = await shots(1), shotgun = await shots(2), sniper = await shots(3); t.check(rifle > 3 && shotgun < rifle / 2 && sniper < rifle / 2 && sniper > 1, `a wall took ${rifle} rifle bullets, ${shotgun} shotgun shells and ${sniper} sniper bullets`);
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
    { name: 'a head is worth no more than a body', find: 'dmg*(res.hit.head?w.head:1)', put: 'dmg', test: 'one sniper bullet hurts in the body and is the end in the head' },
    { name: 'letting go of G changes nothing', find: 'else if(edit.mask!==h.mask0)confirmEdit(false);', put: '', test: 'a door you cut in your own wall lets you through, and R shuts it again' },
    { name: 'a door can’t be shut', find: 'm=whole?0:edit.mask;', put: 'm=edit.mask;', test: 'a door you cut in your own wall lets you through, and R shuts it again' },
    { name: 'every level plays the same', find: 'DIFF[diffKey]', put: 'DIFF.normal', test: 'the Entity does you more harm on Hard than on Easy' },
    { name: 'the tags never show', find: 'fu>=0&&fu<FIND_SHOW;', put: 'false;', test: 'after a minute and a half a tag shows where the Entity is, for a moment and then every so often' },
    { name: 'the pause screen does not stop the game', find: "const running=state==='playing'&&(!paused||online);", put: "const running=state==='playing';" },
    { name: 'the difficulty is not kept', find: "store.set('diff',d)", put: '0' },
    { name: 'nobody can stand on a ramp', find: 'for(const r of ramps){const h=rampH(r,x,z);if(h>=0&&h<=maxY&&h>g)g=h}', put: '', test: 'a ramp you build carries you up, and a floor at its top holds you there' },
    { name: 'the builds stay for the next round', find: "  clearPieces();\n  while(mapGroup", put: '  while(mapGroup', test: 'the next round is in another room without your builds, with the rifle, and nobody can shoot until it begins' },
    { name: 'you can shoot before the round begins', find: "&&!editLatch&&phase!=='countdown'", put: '&&!editLatch', test: 'the next round is in another room without your builds, with the rifle, and nobody can shoot until it begins' },
    { name: 'the Entity sets off before the round begins', find: "frozen=phase==='countdown';", put: 'frozen=false;', test: 'the next round is in another room without your builds, with the rifle, and nobody can shoot until it begins' },
    { name: 'the shotgun is as strong from anywhere', find: 'if(w.falloff)dmg*=', put: 'if(false)dmg*=', test: 'the shotgun is much weaker from across the room, the rifle is not' },
    { name: 'the Entity walks into the walls', find: 'b.path=bfs(cellOf(b.pos),g,avoid);', put: 'b.path=null;', test: 'the Entity finds you wherever you wait' },
    { name: 'a new match goes on with the old score', find: 'resetScores();newRound();', put: 'newRound();', test: 'leaving in mid-match, the next one starts at 0 to 0, and the end screen counts that match only' },
    { name: 'the clock of the last match runs on', find: 'score={you:0,opp:0};matchTime=0;', put: 'score={you:0,opp:0};', test: 'leaving in mid-match, the next one starts at 0 to 0, and the end screen counts that match only' },
    { name: 'the shield stops nothing', find: 'if(e.shield>0){sd=', put: 'if(false){sd=', test: 'the shield takes the harm first, the Entity’s and yours, and what it cannot take goes on to the health' },
    { name: 'the last of the shield stops a whole bullet', find: 'e.hp-=amt-sd;', put: 'if(!sd)e.hp-=amt;', test: 'the shield takes the harm first, the Entity’s and yours, and what it cannot take goes on to the health' },
    { name: 'a reload goes on with another gun in hand', find: 'e.wi=i;e.reloadT=0;', put: 'e.wi=i;', test: 'changing guns stops a reload, and each gun keeps its own bullets' },
    { name: 'all the guns share their bullets', find: '{playerShoot();p.ammo[p.wi]--;', put: '{playerShoot();p.ammo[0]--;', test: 'changing guns stops a reload, and each gun keeps its own bullets' },
    { name: 'walls never fall', find: '  pc.hp-=amt;\n', put: '', test: 'a wall falls when it is shot enough, and the sniper and the shotgun need far fewer shots than the rifle' },
    { name: 'every gun is as good against a wall', find: '+dmg*w.build)}', put: '+22/w.pellets)}', test: 'a wall falls when it is shot enough, and the sniper and the shotgun need far fewer shots than the rifle' },
  ],
};
