// Sky Duel
// the bots stay out of it; with `tail` one of them flies straight on in front of you, in your sights
const quiet = (t, tail = false) => t.eval(tail => {
  const { G } = __skd, me = G.me, l = [...G.ents.values()].filter(e => e.bot), b = window.__b = l[0]; for (const e of l) if (!(tail && e === b)) { e.alive = false; e.respT = 1e9; e.mesh.visible = false; }
  me.shield = 0; me.pos.y = Math.max(me.pos.y, 1100); me.p = me.aimP = 0; me.aimH = me.h; if (!tail) return;
  if (!b.alive) __skd.spawn(b); window.__pin = setInterval(() => { if (!b.alive) return; b.pos.copy(me.pos).addScaledVector(me.fwd, 260); b.h = b.aimH = me.h; b.p = b.aimP = me.p; b.speed = me.speed; b.vel.copy(me.vel); b.shield = b.grace = 0; b.rollT = 0; b.rolling = false; b.flares = 0; b.heat = 1; b.jam = true; }, 16);
}, tail);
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
    { name: 'the pause card does not stop the planes', find: 'const sim=!(G.paused&&!G.online);', put: 'const sim=true;', size: 'phone' },
    { name: 'the bots chosen are not kept', find: "store.set('slvl',v)", put: '0' },
  ],
};
