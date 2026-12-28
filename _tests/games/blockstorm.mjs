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
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = async v => { await t.eval(v => localStorage.setItem('blockstorm_profile', JSON.stringify(v)), v); await t.load(true); t.check(await t.eval(() => !!document.querySelector('#btnSolo')), 'the menu came up empty'); return t.eval(() => __bs.profile); };
      const mine = { name: 'Mine', guns: { primary: 'buzz_cube', backup: null, sniper: null, special: null } };
      let p = await set({ owned: { block_ar: { level: 4 }, buzz_cube: null, boom_box: { level: 'x' } }, loadouts: [mine, null, { name: 5 }, mine, null, { name: 'x' }], active: 5, look: 'x', custom: { odd: 3 }, settings: { sens: 'x', fov: 95 } });
      t.same([p.owned.block_ar.level, p.owned.buzz_cube.level, p.owned.boom_box.level], [4, 1, 1], 'the guns'); t.same(p.loadouts.map(l => l.name), ['Mine', 'Loadout 2', 'Loadout 3', 'Mine'], 'the loadouts');
      t.same([p.active, typeof p.look, Object.keys(p.custom).length, p.settings.sens, p.settings.fov], [0, 'number', 0, 1, 95], 'the rest');
      p = await set({ owned: { block_ar: { level: 5 } } }); t.same([p.owned.block_ar.level, p.loadouts.length], [5, 4], 'a save without loadouts');
      p = await set({ owned: { block_ar: { level: 5 } }, loadouts: [mine, mine, mine, mine], active: 2, look: 77, custom: {}, settings: { fov: 70 } }); t.same([p.owned.block_ar.level, p.active, p.look, p.settings.fov, p.loadouts.map(l => l.name).join()], [5, 2, 77, 70, 'Mine,Mine,Mine,Mine'], 'a good save');
    },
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
    'the Storm Core fills your shield, makes your shots hit harder for a while, and comes back': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true), 'no clear line on any roof'); await t.run(300); const spot = await t.eval(() => { const p = __bs.G.player.pos; return [p.x, p.z]; }), to = ([x, z]) => t.eval(([x, z]) => { const p = __bs.G.player; p.pos.set(x, 0, z); p.vel.set(0, 0, 0); }, [x, z]);
      const hit = async w => { await t.eval(() => { const { G } = __bs; __b.hp = __b.sh = 100; G.player.pitch = -0.08; for (const g of G.player.weapons) g.ammo = g.st.mag; }); await t.run(400); t.need(await shoot(t, () => __b.hp + __b.sh < 200), 'no shot landed ' + w); return t.eval(() => 200 - __b.hp - __b.sh); };
      const plain = await hit('before'); await t.eval(() => { __bs.G.player.sh = 0; }); t.check(await t.eval(() => __bs.CORE.mesh.visible), 'the core is not on its tower'); await to(await t.eval(() => [__bs.CORE.x, __bs.CORE.z])); await t.run(100); t.same(await t.eval(() => [__bs.G.player.sh, __bs.CORE.mesh.visible]), [100, false], 'your shield, and whether the core is still there, after touching it');
      await to(spot); const strong = await hit('with the core'); t.check(strong > plain * 1.15, `a shot does ${plain} without the core and ${strong} with it`); await t.run(15000); t.same(await hit('after the core'), plain, 'what a shot does once the core has run out'); t.check(!await t.eval(() => __bs.CORE.mesh.visible), 'the core is back after sixteen seconds'); await t.run(20000); t.check(await t.eval(() => __bs.CORE.mesh.visible), 'the core never came back');
    },
    'a flag lies where its thief is shot, and goes home when its own side touches it': async t => {
      await t.press('[data-mode=ctf]'); await t.press('#btnSolo'); await t.run(100); t.need(await alone(t, true), 'no clear line on any roof'); t.check(await t.eval(() => __b.team !== __bs.G.player.team), 'the bot in front of you should be on the other team');
      await t.eval(() => { const { G, CTF } = __bs, p = G.player; window.__f = CTF.flags.find(f => f.team !== p.team); const at = p.pos.clone(); window.__back = () => { p.pos.copy(at); p.vel.set(0, 0, 0); }; p.pos.set(__f.spot.x, 0, __f.spot.z); }); await t.run(100); t.same(await t.eval(() => __f.state), 'carried', 'the flag you ran into');
      await t.eval(() => { __back(); window.__armed = 1; for (const w of __b.weapons) if (w) w.reloadT = 0; __bs.G.player.sh = 0; __bs.G.player.hp = 1; }); await t.needs(() => !__bs.G.player.alive, 8000, 'a bot six metres away never hit you'); await t.run(34); t.same(await t.eval(() => [__f.state, Math.hypot(__f.x - __bs.G.player.pos.x, __f.z - __bs.G.player.pos.z) < 2]), ['dropped', true], 'the flag after its thief is shot, and whether it lies there');
      await t.eval(() => { window.__free = 1; __b.pos.set(__f.x, 0, __f.z); }); await t.run(100); t.same(await t.eval(() => [__f.state, __f.x === __f.spot.x && __f.z === __f.spot.z, __bs.CTF.score]), ['home', true, [0, 0]], 'the flag after its own side touches it, whether it stands on its spot, and the score');
    },
    'one of today’s guns you took and upgraded is still yours when the shop has changed': { spec: { date: '2026-12-20T23:59:50-05:00' }, test: async t => {
      await t.press('[data-scr=shop]'); const [id, name] = await t.eval(() => { const b = document.querySelector('#scr-shop [data-act=get]'); return [b.dataset.id, b.closest('.gun').querySelector('.nm').textContent]; }), mine = `[data-id="${id}"]`;
      await t.press(`[data-act=get]${mine}`); await t.press(`[data-act=up]${mine}`); await t.press(`[data-act=equip]${mine}`); const have = () => t.eval(name => { const s = [...document.querySelectorAll('#scr-loadouts .slot.filled')].find(e => e.querySelector('b').textContent === name); return s ? s.querySelector('.muted').textContent.split(' · ').pop() : 'not there'; }, name);
      for (const w of ['when its day is over', 'and when the game is opened again after that']) {
        if (w[0] === 'a') await t.load(true); await t.run(15000); await t.press('[data-scr=shop]'); t.same(await t.eval(id => [document.querySelectorAll('#scr-shop .new').length > 0, !!document.querySelector(`#scr-shop [data-id="${id}"]`)], id), [true, false], 'whether the shop has guns of the day, and still yours, ' + w);
        await t.press('[data-scr=loadouts]'); t.same(await have(), 'Lv2', `“${name}” in your loadout ${w}`);
      }
    } },
    'the length and the number of bots you choose are the match you get': async t => {
      const match = async () => { await t.press('#btnSolo'); await t.run(100); return t.eval(() => { const { G } = __bs; return [G.chars.filter(c => c.isBot).length, Math.ceil(G.left / 60)]; }); }, was = await match(); await t.eval(() => document.exitPointerLock()); await t.run(50); await t.press('#btnQuit');
      await t.press('[data-scr=settings]'); const pick = async sel => { const v = await t.eval(sel => [...document.querySelector(sel).options].filter(o => !o.selected).pop().value, sel); await t.page.selectOption(sel, v); return +v; }, want = [await pick('#sBots'), await pick('#sMin')]; t.check(want[0] !== was[0] && want[1] !== was[1], `what the settings showed is not the match you had: ${was}`);
      await t.load(true); t.same(await match(), want, 'the bots and the minutes in a match, once the game is opened again');
    },
    'level on flags, the team with more kills wins, a flag counts for more than any kills, and the next match starts from nothing': async t => {
      await t.press('[data-mode=ctf]'); await t.press('#btnSolo'); const end = async (mine, theirs, flags) => { await t.run(100); await alone(t); await t.eval(([mine, theirs, flags]) => { const { G, CTF } = __bs, my = G.player.team, bots = k => G.chars.filter(c => c.isBot && c.team === k); mine.forEach((n, i) => { bots(my)[i].kills = n; }); theirs.forEach((n, i) => { bots(1 - my)[i].kills = n; }); CTF.score[my] = flags[0]; CTF.score[1 - my] = flags[1]; G.left = 0.2; }, [mine, theirs, flags]); await over(t); return t.eval(() => [(/^(BLUE|RED) TEAM WINS/.exec(document.querySelector('#endTitle').textContent) || [, 'nobody'])[1], ['BLUE', 'RED'][__bs.G.player.team]]); };
      const [w1, me] = await end([2, 2], [3, 0], [1, 1]); t.same(w1, me, 'who wins 1–1 with four kills against three'); await t.press('#btnAgain'); await t.run(1000); t.same(await t.eval(() => [__bs.G.state, __bs.CTF.score, __bs.CTF.flags.every(f => f.state === 'home'), __bs.G.chars.reduce((n, c) => n + c.kills, 0), __bs.G.left > 295]), ['play', [0, 0], true, 0, true], 'the next match, its score, its flags, its kills and whether it has its whole time');
      const [w2, i2] = await end([9, 9], [0, 0], [0, 1]); t.check(w2 !== i2 && w2 !== 'nobody', `with a flag less and eighteen kills more your team (${i2}) wins: ${w2}`); await t.press('#btnAgain'); t.same((await end([1, 1], [2, 0], [1, 1]))[0], 'nobody', 'who wins when flags and kills are level');
    },
    'an empty gun reloads by itself, and changing guns calls a reload off': async t => {
      await t.press('#btnSolo'); await alone(t); await t.run(300); const gun = () => t.eval(() => { const w = __bs.G.player.weapons[0]; return [w.ammo, w.reloadT > 0]; }), [mag, ms] = await t.eval(() => { const w = __bs.G.player.weapons[0]; w.ammo = 2; return [w.st.mag, w.st.reload * 1000]; });
      t.check(await shoot(t, () => __bs.G.player.weapons[0].ammo === 0, 1000), 'the last two bullets were never fired'); t.same(await gun(), [0, true], 'bullets, and whether it reloads, after the last one'); await t.run(ms - 300); t.same(await gun(), [0, true], 'the same just before the reload is over'); await t.run(400); t.same(await gun(), [mag, false], 'the same after it');
      await t.eval(() => { __bs.G.player.weapons[0].ammo = 5; }); await t.key('r'); await t.run(300); t.same(await gun(), [5, true], 'the same after pressing R'); await t.key('2'); await t.run(300); t.same(await t.eval(() => __bs.G.player.cur), 1, 'the gun in the hand after 2'); await t.key('1'); await t.run(ms + 300); t.same(await gun(), [5, false], 'the same after changing guns in the middle of a reload, and back'); await t.key('r'); await t.run(ms + 100); t.same(await gun(), [mag, false], 'the same after a whole reload with R');
    },
    'whoever comes back can’t be hurt for two seconds, and your own shot ends it for you': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true), 'no clear line on any roof'); await t.run(300); const here = () => t.eval(() => { const { G } = __bs, p = G.player; window.__me ||= p.pos.clone(); p.pos.copy(__me); p.vel.set(0, 0, 0); p.pitch = -0.08; }), hp = () => t.eval(() => __b.hp + __b.sh); await here(); t.check(await shoot(t, () => !__b.alive), 'four seconds of rifle fire at a bot six metres away did not bring it down');
      await t.eval(() => { window.__free = 1; window.__hold = setInterval(() => { if (__b.alive) { __b.pos.set(__at[0], 0, __at[1]); __b.vel.set(0, 0, 0); for (const w of __b.weapons) if (w) w.reloadT = 9; } }, 16); for (const w of __bs.G.player.weapons) w.ammo = 99; }); await t.needs(() => __b.alive, 5000, 'the bot never came back'); await here(); await shoot(t, () => false, 1600); t.same(await hp(), 200, 'health and shield of a bot shot at for the first second and a half after it came back'); await t.run(700); await here(); t.check(await shoot(t, () => __b.hp + __b.sh < 200, 1500), 'nothing hurts it two seconds later either');
      const safe = () => t.eval(() => [__bs.G.player.protT > 0, getComputedStyle(document.querySelector('#spawnProt')).display !== 'none']), back = () => t.eval(() => { const p = __bs.G.player; __bs.spawnChar(p, { x: __me.x, z: __me.z, yaw: p.yaw }); }); await back(); await t.run(1900); t.same(await safe(), [true, true], 'whether you are safe, and told so, 1.9 seconds after coming back'); await t.run(400); t.same(await safe(), [false, false], 'the same after 2.3 seconds'); await back(); await t.run(300); await shoot(t, () => false, 100); t.same(await safe(), [false, false], 'the same after a shot of your own');
    },
    'a shield takes the hits first and comes back after a quiet while, health does not': async t => {
      await t.press('#btnSolo'); t.need(await alone(t, true), 'no clear line on any roof'); await t.run(300); const now = () => t.eval(() => [__b.hp, Math.round(__b.sh)]); t.check(await shoot(t, () => __b.sh < 100), 'four seconds of rifle fire never hit a bot six metres away'); const a = await now(); t.check(a[0] === 100 && a[1] < 100, `one hit leaves it ${a[0]} health and ${a[1]} shield`);
      await t.eval(() => { __bs.G.player.pitch = -0.08; }); t.check(await shoot(t, () => __b.hp < 100), 'its health never went down'); const b = await now(); t.check(b[1] === 0 && b[0] > 0, `the first hit on its health leaves it ${b[0]} health and ${b[1]} shield`); await t.run(5500); t.same(await now(), b, 'health and shield after five and a half quiet seconds'); await t.run(3000); const c = await now(); t.check(c[0] === b[0] && c[1] > 15 && c[1] < 60, `after eight and a half quiet seconds it has ${c[0]} health (it had ${b[0]}) and ${c[1]} shield`); await t.run(7000); t.same(await now(), [b[0], 100], 'health and shield seven seconds after that');
    },
    'a set from the shop fills all four slots and stays, and only a second press on Reset takes it away': async t => {
      const mine = async () => { await t.press('[data-scr=loadouts]'); return t.eval(() => [...document.querySelectorAll('#scr-loadouts .slot')].map(e => (e.querySelector('b') || { textContent: '' }).textContent)); }, was = await mine(); await t.press('[data-scr=shop]'); await t.press('[data-tab=sets]'); const set = await t.eval(() => [...document.querySelectorAll('#scr-shop .set:last-child .guns span')].map(e => e.textContent)); t.check(set.length === 4 && set.join() !== was.join(), 'a set of four other guns: ' + set);
      await t.press('#scr-shop .set:last-child [data-act=set]'); t.same(await mine(), set, 'the guns in your loadout after taking the set'); await t.load(true); t.same(await mine(), set, 'the same when the game is opened again');
      await t.press('[data-scr=settings]'); await t.press('#sReset'); t.same(await mine(), set, 'the same after one press on Reset'); await t.press('[data-scr=settings]'); await t.press('#sReset'); await t.press('#sReset'); t.same(await mine(), was, 'the same after two'); await t.load(true); t.same(await mine(), was, 'the same after two, when the game is opened again');
    },
    'with as many kills, fewer deaths is the higher place, and the last table has it all': async t => {
      const end = async deaths => { await t.run(100); await alone(t); await t.eval(d => { const { G } = __bs, b = G.chars.find(c => c.isBot); Object.assign(G.player, { kills: 4, deaths: d[0], best: 3 }); Object.assign(b, { kills: 4, deaths: d[1], best: 2 }); G.left = 0.2; }, deaths); await over(t); return t.eval(() => [...document.querySelectorAll('#endTable .me td')].map((e, i) => (i === 1 ? '' : +e.textContent))); };
      await t.press('#btnSolo'); t.same(await end([2, 1]), [2, '', 4, 2, 3], 'your place, kills, deaths and best streak with one death more than another with four kills'); t.check(/^YOU PLACED #2/.test(await t.text('#endTitle')), 'the title: ' + await t.text('#endTitle')); await t.press('#btnAgain'); t.same(await end([1, 2]), [1, '', 4, 1, 3], 'the same with one death less'); t.same(await t.text('#endTitle'), 'YOU WIN!', 'the title');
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
    { name: 'a lost loadout in the save stays lost', find: 'if (!is(o) || !is(o.guns)) p.loadouts[i] = l;', put: 'if (false) p.loadouts[i] = l;', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a gun with no level in the save stays so', find: 'if (!is(o)) p.owned[id] = { level: 1 };', put: 'if (!is(o)) continue;', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'one bad part wipes the whole save', find: 'if (!is(p) || !p.owned) return n;', put: 'if (!is(p) || !p.owned || !p.loadouts || !p.loadouts[1]) return n;', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a fifth bad loadout in the save is kept', find: 'p.loadouts = p.loadouts.filter(', put: '[].filter(', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'kills are not counted', find: 'killer.kills++; killer.streak++;', put: 'killer.streak++;', test: 'a kill counts, the fifth unlocks Rare guns, and most kills wins' },
    { name: 'Rare guns after six kills', find: 'const TIER_KILLS = [0, 5,', put: 'const TIER_KILLS = [0, 6,', test: 'a kill counts, the fifth unlocks Rare guns, and most kills wins' },
    { name: 'coming back takes ten seconds', find: 'v.respawnT = 3.2;', put: 'v.respawnT = 10;', test: 'being shot down costs a life, and you come back after three seconds' },
    { name: 'falling off the map does nothing', find: 'if (c.pos.y < -14)', put: 'if (c.pos.y < -1e9)', test: 'a shove off the edge is a kill' },
    { name: 'a captured flag scores nothing', find: 'CTF.score[c.team]++;', put: '', test: 'three captured flags win for the team' },
    { name: 'the Storm Core does nothing for your shots', find: 'attacker.boostT > 0) amount *= 1.3;', put: 'attacker.boostT > 0) amount *= 1;', test: 'the Storm Core fills your shield, makes your shots hit harder for a while, and comes back' },
    { name: 'the Storm Core never comes back', find: 'CORE_STATE.t -= dt; if (CORE_STATE.t <= 0)', put: 'if (CORE_STATE.t <= 0)', test: 'the Storm Core fills your shield, makes your shots hit harder for a while, and comes back' },
    { name: 'a dropped flag stays where it is', find: "f.team === c.team && f.state === 'dropped') { returnFlag(f);", put: "f.team === c.team && f.state === 'dropped') {", test: 'a flag lies where its thief is shot, and goes home when its own side touches it' },
    { name: 'a gun of the day is gone the next day', find: 'if (d.daily) profile.custom[id] = d;', put: '', test: 'one of today’s guns you took and upgraded is still yours when the shop has changed' },
    { name: 'every match has nine bots', find: 'return Math.max(0, profile.settings.bots - humans);', put: 'return 9;', test: 'the length and the number of bots you choose are the match you get' },
    { name: 'every match takes five minutes', find: 'profile.settings.minutes * 60;', put: '300;', test: 'the length and the number of bots you choose are the match you get' },
    { name: 'the profile is never saved', find: "const saveProfile = () => store.set('profile', profile);", put: 'const saveProfile = () => {};' },
    { name: 'a thumb left on the stick when a match ends breaks the next one', find: 'if (!R) return;', put: '', size: 'phone' },
    { name: 'the pause screen does not stop the game', find: "stopped = G.state === 'play' && G.paused && !netActive();", put: 'stopped = false;', size: 'phone' },
    { name: 'level on flags is always a draw', find: ' : tk[0] !== tk[1] ? (tk[0] > tk[1] ? 0 : 1) : -1;', put: ' : -1;', test: 'level on flags, the team with more kills wins, a flag counts for more than any kills, and the next match starts from nothing' },
    { name: 'the next match begins with the flags of the last', find: 'CTF.score = [0, 0];', put: '', test: 'level on flags, the team with more kills wins, a flag counts for more than any kills, and the next match starts from nothing' },
    { name: 'a reload goes on while you hold another gun', find: 'if (w) { w.reloadT = 0; w.spin = 0; }', put: '', test: 'an empty gun reloads by itself, and changing guns calls a reload off' },
    { name: 'a reload puts nothing in', find: 'w.ammo = w.st.mag; if (ch.isPlayer) hudWeapon();', put: 'if (ch.isPlayer) hudWeapon();', test: 'an empty gun reloads by itself, and changing guns calls a reload off' },
    { name: 'who comes back can be shot at once', find: 'if (!v.alive || v.protT > 0 || G.state', put: 'if (!v.alive || G.state', test: 'whoever comes back can’t be hurt for two seconds, and your own shot ends it for you' },
    { name: 'you shoot from behind the protection', find: 'p.protT -= dt; if (G.mouse.l || tAct.fire) p.protT = 0;', put: 'p.protT -= dt;', test: 'whoever comes back can’t be hurt for two seconds, and your own shot ends it for you' },
    { name: 'a hit goes through the shield', find: 'v.sh -= fromSh; v.hp -= amount - fromSh;', put: 'v.sh -= fromSh; v.hp -= amount;', test: 'a shield takes the hits first and comes back after a quiet while, health does not' },
    { name: 'a shield never comes back', find: 'if (G.time - c.lastDmgT > 6 &&', put: 'if (false &&', test: 'a shield takes the hits first and comes back after a quiet while, health does not' },
    { name: 'a set is not put in the loadout', find: 'profile.loadouts[profile.active].guns = Object.assign({}, set.guns);', put: '', test: 'a set from the shop fills all four slots and stays, and only a second press on Reset takes it away' },
    { name: 'Reset does not ask', find: 'if (!armed) {', put: 'if (false) {', test: 'a set from the shop fills all four slots and stays, and only a second press on Reset takes it away' },
    { name: 'deaths don’t count for your place', find: 'b.kills - a.kills || a.deaths - b.deaths);\n  const myRank', put: 'b.kills - a.kills);\n  const myRank', test: 'with as many kills, fewer deaths is the higher place, and the last table has it all' },
  ],
};
