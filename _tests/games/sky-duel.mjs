// Sky Duel
// the bots stay out of it; with `tail` one of them flies straight on in front of you, in your sights, and does not roll
// (a roll throws off three missiles in four)
const quiet = (t, tail = false) => t.eval(tail => {
  const { G } = __skd, me = G.me, l = [...G.ents.values()].filter(e => e.bot), b = window.__b = l[0]; for (const e of l) if (!(tail && e === b)) { e.alive = false; e.respT = 1e9; e.mesh.visible = false; }
  me.shield = 0; me.pos.y = Math.max(me.pos.y, 1100); me.p = me.aimP = 0; me.aimH = me.h; if (!tail) return;
  if (!b.alive) __skd.spawn(b); window.__pin = setInterval(() => { if (!b.alive) return; b.pos.copy(me.pos).addScaledVector(me.fwd, 260); b.h = b.aimH = me.h; b.p = b.aimP = me.p; b.speed = me.speed; b.vel.copy(me.vel); b.shield = b.grace = 0; b.rollT = 0; b.rolling = false; b.rollCd = 9; b.flares = 0; b.heat = 1; b.jam = true; }, 16);
}, tail);
// you stand still high over the middle, and one of them stays this far ahead of you (or behind, below 0), without a shot of its own. fresh: it leaves what protects a plane at the start alone
const pin = (t, ahead, fresh = false) => t.eval(([ahead, fresh]) => {
  const { G } = __skd, me = G.me, b = __b; clearInterval(window.__pin); b.alive = false; __skd.spawn(b);
  window.__pin = setInterval(() => { me.pos.set(0, 850, 0); me.h = me.aimH = me.p = me.aimP = 0; if (!fresh) me.shield = me.grace = b.shield = b.grace = 0; if (!b.alive) return; b.pos.set(0, 850, ahead); b.h = b.aimH = b.p = b.aimP = 0; b.speed = me.speed; b.vel.copy(me.vel); b.rollT = 0; b.rolling = false; b.rollCd = 9; b.flares = 0; b.heat = 1; b.jam = true; b.lock.t = 0; }, 16);
}, [ahead, fresh]);
// a missile from the one behind you
const missile = t => t.eval(() => { __b.msl = 2; __skd.fireMissile(__b, __skd.G.me); }), landed = t => t.needs(() => !__skd.G.missiles.length, 9000, 'the missile never went');
const HOT = 'guns held too long jam and boost runs dry, and both come back', ROLL = 'a barrel roll shakes off a missile that is about to hit, but not one roll straight after another', FRESH = 'just after a start neither guns nor missiles do any harm, a few seconds later they do', LEVEL = 'level on kills when the clock runs out is a draw, and the table puts the one who lost fewer planes first';
const DUEL = 'a duel is flown to the target and time you chose, a foe who crashes from your guns is your kill, and the choices are kept', TEAM = 'in 2v2 the kills of your wingman count too, your guns do not hurt him, and the team wins', EDGE = 'out of the arena you have eight seconds to turn back', FLARE = 'a missile on your tail takes more than half the hull, a flare throws it off';
const fly = async t => { await t.press('#solo'); await t.needs(() => __skd.G.me && __skd.G.me.alive, 8000, 'your plane never took off'); };
const ended = t => t.needs(() => !document.querySelector('#end').hidden, 3000, 'the match did not end');

export default {
  ready: () => window.__skd && !document.querySelector('#menu').hidden,
  start: fly,
  playing: () => __skd.G.phase === 'play' && !__skd.G.paused,
  now: () => { const e = __skd.G.me; return [e.pos.x, e.pos.y, e.pos.z, e.h].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 30, y - 15, 1200); const [fx, fy] = await t.mid('#tFire'); await t.drag(fx, fy, fx, fy, 500); await t.press('#tFlare'); await t.press('#tRoll'); await t.run(500); }
    else { await t.key('ArrowLeft', 700); await t.key('w', 400); await t.key(' ', 500); await t.key('f'); await t.key('Shift', 500); }
  },
  pause: t => (t.touch ? t.press('#tMenu') : t.key('Escape')), paused: () => __skd.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await t.eval(() => { __skd.G.me.kills = 10; }); await ended(t); await t.fits('the end screen'); await t.run(300); await t.press('#again'); await t.needs(() => __skd.G.phase === 'play' && __skd.G.me.alive, 8000, 'Fly again did not start a match'); },
  fresh: () => __skd.G.me.kills === 0 && __skd.G.me.deaths === 0,
  toSave: async t => { await (t.touch ? t.press('#tMenu') : t.key('Escape')); await t.press('#leave'); await t.press('#soloLvl [data-v="2"]'); await t.press('#swatches [data-c]:nth-child(3)'); },
  saves: ['skyduel-slvl'], saved: () => [document.querySelector('#soloLvl .on').textContent, document.querySelector('#swatches .on').dataset.c],

  rules: {
    'your guns bring a plane down, and the tenth kill wins': async t => {
      await fly(t); await quiet(t, true); await t.run(200); await t.eval(() => { __skd.G.me.kills = 8; }); await t.page.keyboard.down(' '); t.check(await t.until(() => !__b.alive, 5000), 'five seconds of guns at a plane right in front did not bring it down'); await t.page.keyboard.up(' ');
      t.same([await t.eval(() => [__skd.G.me.kills, __b.deaths]), await t.eval(() => __skd.G.phase)], [[9, 1], 'play'], 'your kills, its losses, and the match with nine'); await t.run(200); t.same(await t.text('#scoreL'), '9', 'your score on the screen'); await t.eval(() => { __b.respT = 0; __skd.G.me.heat = 0; __skd.G.me.jam = false; }); await t.needs(() => __b.alive, 1000, 'it never came back');
      await t.page.keyboard.down(' '); await t.until(() => !__b.alive, 5000); await t.page.keyboard.up(' '); await ended(t); t.same(await t.text('#endTitle'), 'Victory', 'the title');
    },
    'when the clock runs out the pilot with the most kills has won': async t => {
      await fly(t); await quiet(t); await t.eval(() => { __b.kills = 4; __b.name = 'Baron'; __skd.G.me.kills = 2; __skd.G.rs.t0 = Date.now() - __skd.G.rs.tl * 1000 + 1500; }); await t.run(900); t.same(await t.eval(() => __skd.G.phase), 'play', 'the match just before the end'); await ended(t);
      t.same([await t.text('#endTitle'), await t.text('#endSub')], ['Shot down', 'Baron wins the match.'], 'the end screen');
    },
    'the ground is fatal, and you fly again three seconds later': async t => {
      await fly(t); await quiet(t); await t.eval(() => { const m = __skd.G.me; m.hp = 70; m.pos.y = __skd.groundH(m.pos.x, m.pos.z) + 60; m.p = m.aimP = -1.1; }); await t.needs(() => !__skd.G.me.alive, 4000, 'flying into the ground did nothing'); t.same(await t.eval(() => [__skd.G.me.deaths, __skd.G.me.kills]), [1, 0], 'your losses and kills');
      await t.run(2800); t.check(await t.eval(() => !__skd.G.me.alive), 'back too soon'); await t.run(800); t.same(await t.eval(() => { const m = __skd.G.me; return [m.alive, m.hp, m.pos.y > __skd.groundH(m.pos.x, m.pos.z) + 100]; }), [true, 100, true], 'flying, whole and well above the ground');
    },
    'a missile needs a lock, then finds its target': async t => {
      await fly(t); await quiet(t, true); await t.run(300); await t.key('r'); t.same(await t.eval(() => __skd.G.me.msl), 2, 'missiles after pressing the key without a lock'); await t.run(1500); await t.key('r'); t.same(await t.eval(() => [__skd.G.me.msl, __skd.G.missiles.length]), [1, 1], 'missiles left and in the air after a second and a half of aiming');
      await t.needs(() => __b.hp < 100, 7000, 'the missile never hit'); t.same(await t.eval(() => __b.hp), 45, 'the hull of the plane it hit');
    },
    'a green ring repairs the hull and is gone for twenty seconds': async t => {
      await fly(t); await quiet(t); await t.eval(() => { const m = __skd.G.me; window.__p = __skd.PICKS.find(p => p.kind === 0); m.hp = 40; m.pos.set(__p.x, __p.y, __p.z); }); await t.run(50); t.same(await t.eval(() => __skd.G.me.hp), 85, 'the hull after the ring'); await t.eval(() => { const m = __skd.G.me; m.pos.set(__p.x, __p.y, __p.z); }); await t.run(50); t.same(await t.eval(() => __skd.G.me.hp), 85, 'the hull after flying through it again');
      t.check(await t.eval(() => { const s = (__p.until - Date.now()) / 1000; return s > 18 && s <= 20; }), 'the ring is not gone for twenty seconds');
    },
    'the match clock stands still while solo is paused': async t => { await fly(t); await quiet(t); await t.run(1000); await t.key('Escape'); await t.needs(() => __skd.G.paused, 1000, 'it did not pause'); await t.run(500); const a = await t.text('#clock'); await t.run(20000); await t.press('#resume'); await t.run(300); t.same(await t.text('#clock'), a, 'the clock after a pause of 20 seconds'); },
    [DUEL]: async t => {
      const set = { soloMode: 0, soloLvl: 2, soloKl: 5, soloTl: 180 }; for (const id in set) await t.press(`#${id} [data-v="${set[id]}"]`); await fly(t); t.same(await t.eval(() => [...__skd.G.ents.values()].map(e => (e.bot ? e.lvl : 'you'))), ['you', 2], 'who flies, and the level of the bot'); const c = await t.text('#clock'); t.check(c === '3:00' || c.startsWith('2:5'), `the clock starts at ${c}, not at 3 minutes`);
      await quiet(t, true); await t.run(200); await t.eval(() => { __skd.G.me.kills = 3; }); await t.page.keyboard.down(' '); await t.needs(() => __b.hp < 60, 5000, 'guns at a plane right in front do nothing'); await t.page.keyboard.up(' '); t.check(await t.eval(() => __b.alive), 'it came down before it could crash');
      const crash = () => t.eval(() => { clearInterval(__pin); __b.pos.y = __skd.groundH(__b.pos.x, __b.pos.z) - 10; }); await crash(); await t.run(100); t.same(await t.eval(() => [__b.alive, __b.deaths, __skd.G.me.kills, __skd.G.phase]), [false, 1, 4, 'play'], 'the other plane, its losses, your kills and the match after it crashed with your holes in it');
      await t.eval(() => { __b.respT = 0; }); await t.needs(() => __b.alive, 1000, 'it never came back'); await crash(); await t.run(100); t.same(await t.eval(() => [__b.deaths, __skd.G.me.kills]), [2, 4], 'its losses and your kills after it crashed on its own'); await t.eval(() => { __b.respT = 0; }); await t.needs(() => __b.alive, 1000, 'it never came back'); await t.eval(() => { __skd.kill(__b, 'me', 0); }); await ended(t); t.same(await t.text('#endTitle'), 'Victory', 'the title at the fifth kill');
      await t.press('#toMenu'); await t.load(true); t.same(await t.eval(set => Object.keys(set).map(id => +document.querySelector(`#${id} .on`).dataset.v), set), Object.values(set), 'mode, level, kills and time on the menu after opening the game again');
    },
    [TEAM]: async t => {
      await t.press('#soloMode [data-v="2"]'); await t.press('#soloKl [data-v="5"]'); await fly(t); await quiet(t); t.same(await t.eval(() => { const l = [...__skd.G.ents.values()], me = __skd.G.me; return [l.length, l.filter(e => e.team === me.team).length]; }), [4, 2], 'planes, and those of your team');
      // the wingman flies just ahead, in your sights
      await t.eval(() => { const { G } = __skd, me = G.me, w = window.__w = [...G.ents.values()].find(e => e !== me && e.team === me.team); __skd.spawn(w); window.__pin = setInterval(() => { w.pos.copy(me.pos).addScaledVector(me.fwd, 200); w.h = w.aimH = me.h; w.p = w.aimP = me.p; w.speed = me.speed; w.vel.copy(me.vel); w.shield = w.grace = 0; w.rollT = 0; w.rolling = false; w.heat = 1; w.jam = true; }, 16); });
      await t.run(200); await t.key(' ', 1500); t.same(await t.eval(() => [__w.hp, __w.alive]), [100, true], 'the hull of your wingman after a second and a half of your guns'); await t.eval(() => { const { G } = __skd; G.me.kills = 2; __w.kills = 2; __b = [...G.ents.values()].find(e => e.team !== G.me.team); __b.deaths = 0; }); await t.run(300); t.same([await t.text('#scoreL'), await t.eval(() => __skd.G.phase)], ['4', 'play'], 'your side of the score with two kills each, and the match');
      await t.eval(() => { __skd.spawn(__b); __skd.kill(__b, __w.id, 0); }); await ended(t); t.same(await t.text('#endTitle'), 'Victory', 'the title after your wingman’s kill'); t.same(await t.eval(() => [...document.querySelectorAll('#endTable tr')].filter(r => r.querySelector('th[colspan]')).map(r => r.querySelector('.n').textContent).sort()), ['0', '5'], 'the sums of the two teams');
    },
    [EDGE]: async t => {
      const at = x => t.eval(x => { clearInterval(window.__pin); const m = __skd.G.me; m.shield = 0; window.__pin = setInterval(() => { m.pos.set(x, 1200, 0); m.p = m.aimP = 0; }, 16); }, x), up = () => t.eval(() => __skd.G.me.alive); await fly(t); await quiet(t);
      await at(2450); await t.run(6000); t.check(await up(), 'down after six seconds outside'); await at(1500); await t.run(500); await at(2450); await t.run(6000); t.same(await t.eval(() => __skd.G.me.deaths), 0, 'losses after six seconds outside, a moment inside and six more outside'); await t.run(2600); t.same(await t.eval(() => [__skd.G.me.alive, __skd.G.me.deaths, Math.max(...[...__skd.G.ents.values()].map(e => e.kills))]), [false, 1, 0], 'still flying, your losses, and kills for anyone after eight seconds outside');
      await t.eval(() => { clearInterval(__pin); }); await t.needs(() => __skd.G.me.alive, 5000, 'you never fly again'); await at(2700); await t.run(200); t.check(!await up(), 'nothing happens far past the edge');
    },
    [FLARE]: async t => {
      await fly(t); await quiet(t); await t.eval(() => { const { G } = __skd, me = G.me, b = __b; __skd.spawn(b); window.__pin = setInterval(() => { me.grace = me.shield = 0; me.p = me.aimP = 0; b.pos.copy(me.pos).addScaledVector(me.fwd, -500); b.h = b.aimH = me.h; b.p = b.aimP = 0; b.speed = me.speed; b.heat = 1; b.jam = true; b.lock.t = 0; }, 16); }); await t.run(300);
      const shot = () => t.eval(() => { __b.msl = 2; __skd.fireMissile(__b, __skd.G.me); }), gone = () => t.needs(() => !__skd.G.missiles.length, 9000, 'the missile never went'), me = () => t.eval(() => [__skd.G.me.hp, __skd.G.me.flares]); await shot(); await t.run(200); t.same(await t.eval(() => __skd.G.incoming), 1, 'missiles you are warned of'); await gone(); await t.run(50); const [hp, n] = await me(); t.check(hp > 0 && hp < 50 && n > 0, `the hull is at ${hp} after a missile`);
      // (seven flares in ten work: this one does)
      await shot(); await t.run(500); await t.eval(() => { window.__r = Math.random; Math.random = () => 0.1; }); await t.key('f'); await t.eval(() => { Math.random = __r; }); await gone(); await t.run(200); t.same(await me(), [hp, n - 1], 'the hull and the flares left after a flare'); t.same(await t.text('#flN'), String(n - 1), 'the flares on the screen');
      await t.needs(() => !__skd.G.flares.length, 4000, 'the flare never burns out'); await t.eval(() => { __skd.G.me.flares = 0; }); await t.key('f'); t.same(await t.eval(() => [__skd.G.me.flares, __skd.G.flares.length]), [0, 0], 'flares left and in the air after F with none'); await t.run(17000); t.same(await t.eval(() => __skd.G.me.flares), 1, 'flares after seventeen seconds');
    },
    [HOT]: async t => {
      const me = () => t.eval(() => { const { G, FX } = __skd, m = G.me; return { jam: m.jam, boost: m.boostM, speed: m.speed, shots: FX.bullets.filter(b => b.on && b.by === m.id).length }; }), hot = () => t.text('#heN'); await fly(t); await quiet(t); await pin(t, -900); await t.run(500);
      await t.page.keyboard.down(' '); await t.run(2500); const a = await me(); t.check(!a.jam && a.shots > 5 && !await hot(), `two and a half seconds of guns: ${a.shots} bullets in the air, ${a.jam ? '' : 'not '}jammed, the gauge says “${await hot()}”`);
      await t.run(2700); const b = await me(); t.same([b.jam, b.shots, !!await hot()], [true, 0, true], 'whether the guns jam when you hold them five seconds, the bullets in the air then, and whether the gauge says so'); await t.page.keyboard.up(' '); await t.run(900); await t.key(' ', 300); const c = await me(); t.check(!c.jam && c.shots > 1, `a second later: ${c.shots} bullets in the air, ${c.jam ? '' : 'not '}jammed`);
      await t.page.keyboard.down('Shift'); await t.run(3000); const d = await me(); await t.run(5000); const e = await me(); await t.page.keyboard.up('Shift'); t.check(d.speed > c.speed + 40, `the speed went from ${c.speed.toFixed()} to ${d.speed.toFixed()} with three seconds of boost`); t.check(e.boost < 0.1 && e.speed < d.speed - 20, `after eight seconds of boost ${e.boost.toFixed(2)} of it is left, and the speed went from ${d.speed.toFixed()} to ${e.speed.toFixed()}`);
      await t.run(10000); const f = await me(); t.check(f.boost > 0.95 && f.speed < c.speed + 10, `ten seconds later the boost is at ${f.boost.toFixed(2)}, and the speed at ${f.speed.toFixed()}`);
    },
    [ROLL]: async t => {
      // (three rolls in four do it: these do)
      await fly(t); await quiet(t); await pin(t, -500); await t.run(300); await t.eval(() => { Math.random = () => 0.1; }); const near = () => t.needs(() => { const m = __skd.G.missiles[0]; return m && m.pos.distanceTo(__skd.G.me.pos) < 170; }, 5000, 'the missile never came near'), rolls = () => t.eval(() => __skd.G.me.rolling), hp = () => t.eval(() => __skd.G.me.hp);
      const rest = () => t.needs(() => !__skd.G.me.rolling, 1500, 'the roll never ends'); await missile(t); await near(); await t.key('q'); t.check(await rolls(), 'Q does not roll the plane'); await rest(); await t.key('e'); t.check(!await rolls(), 'you can roll again at once'); await landed(t); await t.run(50); t.same(await hp(), 100, 'the hull after a roll with a missile right behind');
      await t.key('e'); t.check(await rolls(), 'you can not roll again some seconds later'); await pin(t, -250); await rest(); await missile(t); await near(); await t.key('q'); await landed(t); await t.run(50); t.check(await hp() < 60, `the hull is at ${await hp()} after a missile right after a roll`);
    },
    [FRESH]: async t => {
      const hp = who => t.eval(who => (who === 'me' ? __skd.G.me : __b).hp, who); await fly(t); await quiet(t); await pin(t, -500, true); await missile(t); await landed(t); await t.run(50); t.same(await hp('me'), 100, 'your hull after a missile right after your start'); await t.run(5000); await missile(t); await landed(t); await t.run(50); t.check(await hp('me') < 60, `your hull is at ${await hp('me')} after a missile some seconds later`);
      await pin(t, 260, true); await t.key(' ', 1500); t.same(await hp('b'), 100, 'the hull of a plane that has just come back after a second and a half of your guns'); await t.run(1500); await t.key(' ', 1500); t.check(await hp('b') < 60, `its hull is at ${await hp('b')} after as much some seconds later`);
    },
    [LEVEL]: async t => {
      const over = async (me, foe) => { await quiet(t); await t.eval(([me, foe]) => { const { G } = __skd; [...G.ents.values()].forEach(e => { [e.kills, e.deaths] = e === G.me ? me : e === __b ? foe : [0, 1]; }); G.rs.t0 = Date.now() - G.rs.tl * 1000 + 700; }, [me, foe]); await ended(t); return [await t.text('#endTitle'), ...await t.eval(() => [...document.querySelectorAll('#endTable tr')].slice(1, 3).map(r => [r.classList.contains('me') ? 'you' : 'foe', ...[...r.querySelectorAll('.n')].map(e => +e.textContent)]))]; };
      await fly(t); t.same(await over([3, 2], [3, 1]), ['Draw', ['foe', 3, 1], ['you', 3, 2]], 'the title, and the first two in the table with their kills and losses, at three kills each'); await t.press('#again'); await t.needs(() => __skd.G.phase === 'play' && __skd.G.me.alive, 8000, 'Fly again did not start a match'); t.same(await over([4, 5], [3, 0]), ['Victory', ['you', 4, 5], ['foe', 3, 0]], 'the same with one kill more, and five losses');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 12000, 'could not get into the room'); },
    players: () => (__skd.G.phase === 'lobby' ? document.querySelectorAll('#lobbyList li').length : [...__skd.G.ents.values()].filter(e => !e.bot && !e.out).length),
    then: async (a, b, both) => {
      await a.press('#setFill [data-v="0"]'); await a.press('#startMatch'); a.need(await both(12000, async () => await a.eval(() => !!(__skd.G.phase === 'play' && __skd.G.me.alive)) && await b.eval(() => !!(__skd.G.phase === 'play' && __skd.G.me.alive))), 'the match never started in both windows');
      await b.eval(() => { const m = __skd.G.me; m.pos.set(0, 1200, 0); m.shield = m.grace = 0; m.p = m.aimP = 0; m.aimH = m.h; }); await both(800);
      await a.eval(() => { const { G } = __skd, m = G.me, o = [...G.ents.values()].find(e => e !== m); m.shield = 0; window.__pin = setInterval(() => { if (!o.alive) return; m.h = m.aimH = o.h; m.p = m.aimP = o.p; m.pos.set(o.pos.x - Math.sin(o.h) * Math.cos(o.p) * 200, o.pos.y - Math.sin(o.p) * 200, o.pos.z - Math.cos(o.h) * Math.cos(o.p) * 200); m.speed = 120; }, 16); }); await both(500);
      await a.page.keyboard.down(' '); a.check(await both(6000, () => b.eval(() => !__skd.G.me.alive)), 'six seconds of guns in one window did not bring down the plane in the other'); await a.page.keyboard.up(' '); await both(500); a.same([await a.eval(() => __skd.G.me.kills), await b.eval(() => __skd.G.me.deaths)], [1, 1], 'the kill in one window, the loss in the other');
    },
  },
  breaks: [
    { name: 'the pause does not stop the clock', find: 'if(G.paused&&!G.online&&wallT)soloOff+=w-wallT;', put: '', test: 'the match clock stands still while solo is paused' },
    { name: 'a plane shot down is not counted', find: "if(by&&by!==v&&by.local&&G.phase==='play'){by.kills++;", put: "if(by&&by!==v&&by.local&&G.phase==='play'){", test: 'your guns bring a plane down, and the tenth kill wins' },
    { name: 'the match has no end', find: 'now-rs.t0>=rs.tl*1000', put: 'false', test: 'when the clock runs out the pilot with the most kills has won' },
    { name: 'planes fly through the ground', find: 'if(e.pos.y<groundH(e.pos.x,e.pos.z)+2.2){', put: 'if(false){', test: 'the ground is fatal, and you fly again three seconds later' },
    { name: 'missiles go without a lock', find: 'me.lock.t>=LOCK_T&&G.tgt&&me.lock.id===G.tgt.id', put: 'G.tgt', test: 'a missile needs a lock, then finds its target' },
    { name: 'a ring is back at once', find: 'PICK_RESPAWN=20000', put: 'PICK_RESPAWN=0', test: 'a green ring repairs the hull and is gone for twenty seconds' },
    { name: 'a foe who crashes is nobody’s kill', find: "kill(e,G.time-e.lastHitT<6?e.lastHitBy:'',2)", put: "kill(e,'',2)", test: DUEL },
    { name: 'every crash is your kill', find: "kill(e,G.time-e.lastHitT<6?e.lastHitBy:'',2)", put: "kill(e,e===G.me?'':'me',2)", test: DUEL },
    { name: 'the kills to win are not the ones chosen', find: 'kl:solo.kl,', put: 'kl:10,', test: DUEL },
    { name: 'the mode is not kept', find: "store.set('smode',v)", put: '0', test: DUEL },
    { name: 'your guns hurt your wingman', find: 'if(!t.alive||t===by||!enemies(by,t))continue;', put: 'if(!t.alive||t===by)continue;', test: TEAM },
    { name: 'only your own kills count in 2v2', find: 'if(e.team===t&&!e.out)s+=e.kills;return s}', put: 'if(e.team===t&&!e.out&&!e.bot)s+=e.kills;return s}', test: TEAM },
    { name: 'the arena has no edge', find: 'if(rr>ARENA_R){', put: 'if(false){', test: EDGE },
    { name: 'coming back in does not help', find: 'return}}else e.outT=0;', put: 'return}}', test: EDGE },
    { name: 'a flare does nothing', find: "m.pos.distanceTo(by.pos)<FLARE_R&&Math.random()<.7", put: 'false', test: FLARE },
    { name: 'flares are never used up', find: 'e.flares--;dropFlareFx(e);', put: 'dropFlareFx(e);', test: FLARE },
    { name: 'the missiles of the bots do no harm', find: "emit({t:'h',by:m.by,to:tg.id,d:MSL_DMG,w:1})", put: '0', test: FLARE },
    { name: 'guns never jam', find: 'e.heat=1;e.jam=true;e.firing=false;break', put: 'e.heat=1;break', test: HOT },
    { name: 'jammed guns stay jammed', find: 'if(e.jam&&e.heat<.35)e.jam=false', put: '', test: HOT },
    { name: 'boost never runs dry', find: 'Math.max(0,e.boostM-dt*.3)', put: 'e.boostM', test: HOT },
    { name: 'a roll does not shake a missile off', find: 'if(tg.rolling&&d<180&&!m.rollChk)', put: 'if(false)', test: ROLL },
    { name: 'you can roll all the time', find: 'c.roll&&e.rollT<=0&&e.rollCd<=0', put: 'c.roll&&e.rollT<=0', test: ROLL },
    { name: 'missiles hit right after a start', find: 'e.grace=MSL_GRACE;', put: 'e.grace=0;', test: FRESH },
    { name: 'guns hit right after a start', find: 'e.shield=SHIELD;', put: 'e.shield=0;', test: FRESH },
    { name: 'missiles never do harm', find: 'e.grace=Math.max(0,e.grace-dt);', put: '', test: FRESH },
    { name: 'one of two level pilots wins', find: '(s.length<2||s[0].kills>s[1].kills)', put: 'true', test: LEVEL },
    { name: 'more losses come first', find: 'y.kills-x.kills||x.deaths-y.deaths', put: 'y.kills-x.kills||y.deaths-x.deaths', test: LEVEL },
    { name: 'the pause card does not stop the planes', find: 'const sim=!(G.paused&&!G.online);', put: 'const sim=true;', size: 'phone' },
    { name: 'the bots chosen are not kept', find: "store.set('slvl',v)", put: '0' },
  ],
};
