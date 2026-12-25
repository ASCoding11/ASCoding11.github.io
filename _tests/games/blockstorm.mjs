// Blockstorm
// the bots stay out of it; with `foe` one of them stands on your own roof a few metres away, its gun never loaded
const alone = (t, foe = false, dist = 6) => t.eval(([foe, dist]) => {
  const { G, SPAWNS } = __bs, p = G.player, b = G.chars.find(c => c.isBot); for (const c of G.chars) if (c.isBot && !(foe && c === b)) { c.alive = false; c.respawnT = 1e9; c.model.root.visible = false; } if (!foe) return true; window.__b = b;
  for (const s of SPAWNS) for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6, x = s.x - Math.sin(a) * dist, z = s.z - Math.cos(a) * dist, e = (x, z, y) => ({ x, y, z });
    if (![0.3, 0.6, 1].every(q => __bs.onFloor(s.x + (x - s.x) * q, s.z + (z - s.z) * q)) || ![0.4, 1.2, 1.9].every(y => __bs.losClear(e(s.x, s.z, y), e(x, z, y)))) continue;
    Object.assign(p, { yaw: a, pitch: -0.08, protT: 0 }); p.pos.set(s.x, 0, s.z); p.vel.set(0, 0, 0); window.__at = [x, z];
    clearInterval(window.__pin); window.__pin = setInterval(() => { if (!b.alive || window.__free) return; b.pos.set(x, 0, z); b.vel.set(0, 0, 0); b.protT = 0; if (!window.__armed) for (const w of b.weapons) if (w) w.reloadT = 9; }, 16); return true;
  }
  return false;
}, [foe, dist]);
const shoot = async (t, until, ms = 4000) => { await t.page.mouse.down(); const ok = await t.until(until, ms); await t.page.mouse.up(); await t.run(34); return ok; };
const over = t => t.needs(() => !document.querySelector('#endScreen').hidden, 3000, 'the match did not end');

export default {
  ready: () => window.__bs && !document.querySelector('#menu').hidden,
  start: t => t.press('#btnSolo'),
  playing: () => __bs.G.state === 'play' && !__bs.G.paused,
  now: () => { const { G } = __bs, b = G.chars.find(c => c.isBot); return [G.player.pos.x, G.player.pos.z, b.pos.x, b.pos.z, G.left].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 700); await t.press('#tJump'); await t.drag(...await t.mid('#tFire'), 300, 560, 400); await t.drag(260, 300, 330, 300, 400); }
    else { await t.key('w', 700); await t.page.mouse.move(700, 384); await t.run(100); await t.page.mouse.move(850, 384); await t.key(' ', 400); await shoot(t, () => false, 400); await t.key('s', 400); }
  },
  pause: t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock())), paused: () => __bs.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#btnResume'),
  more: t => t.run(700),
  restart: async t => {   // on a phone a thumb is still on the stick when the match ends, and when the next one starts
    const thumb = what => t.touch && t.eval(what => { document.querySelector('#tStick').dispatchEvent(new PointerEvent(what, { pointerId: 77, clientX: 90, clientY: 600, bubbles: true })); }, what);
    await thumb('pointerdown'); await t.eval(() => { __bs.G.left = 0.2; }); await over(t); await thumb('pointermove'); await t.fits('the end screen'); await t.press('#btnAgain'); await t.run(100); await thumb('pointerup');
  },
  fresh: () => __bs.G.left > 295 && __bs.G.player.kills === 0 && __bs.G.player.deaths === 0 && Number.isFinite(__bs.G.player.pos.x),
  toSave: async t => { await t.eval(() => { __bs.G.left = 0; }); await over(t); await t.press('#btnMenu'); await t.press('[data-scr=loadouts]'); await t.press('[data-lo="1"]'); await t.press('#loActive'); },
  saves: ['blockstorm_profile'], saved: () => { const p = JSON.parse(localStorage.blockstorm_profile || 'null'); return p && [p.active, p.loadouts.map(l => l.guns), Object.keys(p.owned)]; },

  rules: {
    'a kill counts, the fifth unlocks Rare guns, and most kills wins': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true), 'no clear line on any roof'); await t.run(300); t.same(await t.eval(() => [__b.hp, __b.sh]), [100, 100], 'the bot’s health and shield'); await t.eval(() => { __bs.G.player.kills = 4; });
      t.check(await shoot(t, () => !__b.alive), 'four seconds of rifle fire at a bot six metres away did not bring it down'); await t.run(700); t.same(await t.eval(() => [__bs.G.player.kills, __b.deaths, __bs.G.player.tier, __bs.G.player.weapons.filter(w => w).every(w => w.def.r === 1)]), [5, 1, 1, true], 'kills, the bot’s deaths, your gun tier and whether every gun is Rare');
      await t.eval(() => { const o = __bs.G.chars.filter(c => c.isBot); o[1].kills = 4; __bs.G.left = 0.3; }); await over(t); t.same(await t.text('#endTitle'), 'YOU WIN!', 'the title'); t.check((await t.text('#endTable .me')).startsWith('1'), 'you are not first in the table');
    },
    'being shot down costs a life, and you come back after three seconds': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true), 'no clear line on any roof'); await t.eval(() => { window.__armed = 1; for (const w of __b.weapons) if (w) w.reloadT = 0; __bs.G.player.sh = 0; __bs.G.player.hp = 1; });
      await t.needs(() => !__bs.G.player.alive, 8000, 'a bot six metres away never hit you'); t.same(await t.eval(() => [__bs.G.player.deaths, __b.kills]), [1, 1], 'your deaths and the bot’s kills'); t.check((await t.text('#deathBy')).includes(await t.eval(() => __b.name)), 'the card does not say who did it: ' + await t.text('#deathBy'));
      await t.run(2800); t.check(await t.eval(() => !__bs.G.player.alive), 'you came back too soon'); await t.run(700); t.same(await t.eval(() => { const p = __bs.G.player; return [p.alive, p.hp, p.sh, p.w.ammo === p.w.st.mag]; }), [true, 100, 100, true], 'alive, health, shield and a full gun after coming back');
      await t.eval(() => { __b.kills = 7; __bs.G.left = 0.2; }); await over(t); t.check(/^YOU PLACED #\d/.test(await t.text('#endTitle')), 'the title after losing: ' + await t.text('#endTitle'));
    },
    'a shove off the edge is a kill': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true, 2), 'no clear line on any roof'); await t.run(200); const from = await t.eval(() => { window.__free = 1; return [__b.pos.x, __b.pos.z]; }); await t.key('f'); await t.run(250); t.check(await t.eval(([x, z]) => Math.hypot(__b.pos.x - x, __b.pos.z - z) > 1.5, from), 'the shove did not move a bot two metres away'); t.check(await t.eval(() => __b.hp + __b.sh < 200), 'the shove did no harm');
      await t.eval(() => { __b.pos.set(300, -5, 300); }); await t.run(1500); t.same(await t.eval(() => [__b.alive, __bs.G.player.kills]), [false, 1], 'the bot that fell, and your kills');
    },
    'three captured flags win for the team': async t => {
      await t.press('[data-mode=ctf]'); await t.press('#btnSolo'); await alone(t); const go = own => t.eval(own => { const { G, CTF } = __bs, p = G.player, f = CTF.flags.find(f => (f.team === p.team) === own && f.state === 'home'); p.protT = 0; p.pos.set(f.spot.x, 0, f.spot.z); p.vel.set(0, 0, 0); }, own), score = () => t.eval(() => [__bs.CTF.score[__bs.G.player.team], __bs.CTF.score[1 - __bs.G.player.team]]);
      for (let i = 1; i <= 3; i++) { await go(false); await t.run(100); t.check(await t.eval(() => __bs.CTF.flags.some(f => f.state === 'carried' && f.carrier === __bs.G.player)), 'touching the other flag did not pick it up'); await go(true); await t.run(100); t.same(await score(), [i, 0], `the score after ${i} flags`); }
      await over(t); t.check(new RegExp((await t.eval(() => ['BLUE', 'RED'][__bs.G.player.team])) + ' TEAM WINS').test(await t.text('#endTitle')), 'the title: ' + await t.text('#endTitle'));
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden && document.querySelectorAll('#lobbyList li').length, 12000, 'could not get into the room'); },
    players: () => (document.querySelector('#lobby').hidden ? __bs.G.chars.filter(c => c.isPlayer || (c.puppet && !c.isBot)).length : document.querySelectorAll('#lobbyList li').length),
    then: async (a, b, both) => {
      await a.eval(() => { const s = document.querySelector('#lobbyBots'); s.value = '0'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await a.press('#btnLobbyStart'); a.need(await both(10000, async () => await a.eval(() => __bs.G.state === 'play' && __bs.G.player.alive) && await b.eval(() => __bs.G.state === 'play' && __bs.G.player.alive)), 'the match never started in both windows'); await both(2600); await a.page.mouse.move(683, 384); await both(100);
      const at = await a.eval(() => { const { G, SPAWNS } = __bs, p = G.player, dist = 6; for (const s of SPAWNS) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = s.x - Math.sin(a) * dist, z = s.z - Math.cos(a) * dist, e = (x, z, y) => ({ x, y, z }); if ([0.3, 0.6, 1].every(q => __bs.onFloor(s.x + (x - s.x) * q, s.z + (z - s.z) * q)) && [0.4, 1.2, 1.9].every(y => __bs.losClear(e(s.x, s.z, y), e(x, z, y)))) { p.yaw = a; p.pitch = -0.08; p.pos.set(s.x, 0, s.z); p.vel.set(0, 0, 0); return [x, z]; } } });
      await b.eval(([x, z]) => { const p = __bs.G.player; p.pos.set(x, 0, z); p.vel.set(0, 0, 0); }, at); await both(800);
      await a.page.mouse.down(); a.check(await both(6000, () => b.eval(() => !__bs.G.player.alive)), 'six seconds of fire in one window did not bring down the player in the other'); await a.page.mouse.up(); await both(500);
      a.same([await a.eval(() => __bs.G.player.kills), await b.eval(() => __bs.G.chars.find(c => !c.isPlayer).kills), await b.eval(() => __bs.G.player.deaths)], [1, 1, 1], 'the kill in the window that shot, the same kill in the other, and its deaths');
    },
  },
  breaks: [
    { name: 'kills are not counted', find: 'killer.kills++; killer.streak++;', put: 'killer.streak++;', test: 'a kill counts, the fifth unlocks Rare guns, and most kills wins' },
    { name: 'Rare guns after six kills', find: 'const TIER_KILLS = [0, 5,', put: 'const TIER_KILLS = [0, 6,', test: 'a kill counts, the fifth unlocks Rare guns, and most kills wins' },
    { name: 'coming back takes ten seconds', find: 'v.respawnT = 3.2;', put: 'v.respawnT = 10;', test: 'being shot down costs a life, and you come back after three seconds' },
    { name: 'falling off the map does nothing', find: 'if (c.pos.y < -14)', put: 'if (c.pos.y < -1e9)', test: 'a shove off the edge is a kill' },
    { name: 'a captured flag scores nothing', find: 'CTF.score[c.team]++;', put: '', test: 'three captured flags win for the team' },
    { name: 'the profile is never saved', find: "const saveProfile = () => store.set('profile', profile);", put: 'const saveProfile = () => {};' },
    { name: 'a thumb left on the stick when a match ends breaks the next one', find: 'if (!R) return;', put: '', size: 'phone' },
    { name: 'the pause screen does not stop the game', find: "stopped = G.state === 'play' && G.paused && !netActive();", put: 'stopped = false;', size: 'phone' },
  ],
};
