// Slide Squad
const go = () => DBG.G && DBG.G.phase === 'go' && document.querySelector('#pause').hidden && document.querySelector('#res').hidden;
const drive = async (t, mode = 'run', place = 'lot') => { await t.press('#mDrive'); await t.press(`#modeSeg [data-v=${mode}]`); await t.press(`[data-p=${place}]`); await t.needs(go, 9000, 'the drive never started'); };
const end = async (t, n) => { await t.eval(n => { DBG.G.S.total = n; DBG.finish(); }, n); await t.needs(() => !document.querySelector('#res').hidden, 5000, 'the time is up and there are no results'); await t.run(1100); };
const credits = async t => +(await t.text('#crN')).replace(/\D/g, '');
// gas, turn in, a tap of the handbrake, and hold the slide
const slide = async t => { const k = t.page.keyboard; await k.down('ArrowUp'); await t.run(2600); await k.down('ArrowLeft'); await k.down(' '); await t.run(350); await k.up(' '); await t.run(500); await k.up('ArrowLeft'); await t.run(1600); };

export default {
  ready: () => window.DBG && !document.querySelector('#home').hidden && document.querySelector('#load').hidden,
  start: async t => { await t.press('#mDrive'); await t.press('#modeSeg [data-v=run]'); await t.fits('the list of places'); await t.press('[data-p=lot]'); await t.needs(go, 9000, 'the drive never started'); },
  playing: go, now: () => [DBG.G.c.x.toFixed(2), DBG.G.c.z.toFixed(2), DBG.G.t],
  play: async t => { if (t.touch) { await t.run(1500); const [x, y] = await t.mid('#tSteer'); await t.drag(x, y, x + 50, y, 600); } else { await t.page.keyboard.down('ArrowUp'); await t.run(1500); await t.key('ArrowRight', 500); await t.page.keyboard.up('ArrowUp'); } t.check(await t.eval(() => DBG.G.c.v) > 5, 'the gas does not move the car'); },
  pause: t => (t.touch ? t.press('#pauseBtn') : t.key('Escape')), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#pGo'),
  back: async t => { if (await t.seen('#pause')) await t.press('#pGo'); },
  more: async t => { if (t.touch) return t.run(700); await t.key('ArrowUp', 900); },
  restart: async t => { await (t.touch ? t.press('#pauseBtn') : t.key('Escape')); await t.press('#pAgain'); await t.needs(go, 9000, 'the drive never started again'); }, fresh: () => DBG.G.t < 1 && DBG.G.S.total === 0,
  toSave: async t => { await end(t, 7000); await t.fits('the results'); },
  saves: ['drift:save'], saved: () => [DBG.save.cr, DBG.save.best.lot, DBG.save.st],

  rules: {
    'a slide only counts once you straighten up, and going back to the road loses it': async t => {
      const chain = async () => { await slide(t); const c = await t.eval(() => [Math.round(DBG.G.S.chain), DBG.G.S.total]); t.need(c[0] > 50, 'a slide with the handbrake earned a chain of ' + c[0]); t.same(c[1], 0, 'points in the bank during the slide'); return c[0]; };
      await drive(t, 'free'); await chain(); await t.key('r', 60); await t.page.keyboard.up('ArrowUp'); await t.run(4000); t.same(await t.eval(() => [DBG.G.S.chain, DBG.G.S.total]), [0, 0], 'chain and points after going back to the road in a slide');
      await t.key('Escape'); await t.press('#pAgain'); await t.needs(go, 9000, 'the drive never started again'); const c = await chain(); await t.page.keyboard.up('ArrowUp'); await t.needs(() => DBG.G.S.total > 0, 9000, 'straightening up banked nothing'); const n = await t.eval(() => DBG.G.S.total); t.check(n >= c, `a chain of ${c} became ${n}`); await t.run(1500); t.same((await t.text('#totN')).replace(/\D/g, ''), '' + n, 'the points on screen');
    },
    'two minutes end a run, a medal pays once, and the best is kept': async t => {
      await drive(t); t.same(await t.eval(() => DBG.G.dur), 120, 'seconds in a run'); await end(t, 6000); t.same([await t.text('#resT'), await t.text('#resN'), await credits(t)], ['New best!', '6,000', 1400], 'a run of 6,000: title, points, and credits (a point in fifteen, and 1,000 for bronze)'); await t.press('#rAgain'); await t.needs(go, 9000, 'no second run'); await end(t, 6000); t.same(await credits(t), 1800, 'credits after the same run again');
      await t.press('#rAgain'); await t.needs(go, 9000, 'no third run'); await end(t, 300); t.check(await t.text('#resT') !== 'New best!', 'a run of 300 is a new best'); await t.load(true); t.same(await credits(t), 1820, 'credits after opening the game again'); await t.press('#mDrive'); await t.press('#modeSeg [data-v=run]'); t.same(await t.text('[data-p=lot] span.b'), '6,000', 'the best on the place card');
    },
    'the most points beat the bots': async t => { await drive(t, 'battle'); t.same(await t.eval(() => [DBG.G.dur, DBG.G.cars.size]), [180, 5], 'seconds and bots in a battle'); await end(t, 900000); t.same([await t.text('#resT'), await credits(t)], ['You win!', 62000], 'a win: title and credits'); await t.press('#rAgain'); await t.needs(go, 9000, 'no second battle'); await end(t, 0); t.same([await t.text('#resT'), await credits(t)], ['You came 6 of 6', 62000], 'last place: title and credits'); },
    'a car costs its price, and stays yours': async t => {
      const [id, price] = await t.eval(() => { const c = DR.CARS.filter(c => c.price).sort((a, b) => a.price - b.price)[0]; DBG.save.cr = c.price - 1; DBG.store(); return [c.id, c.price]; });
      await t.load(true); await t.press('#mGar'); await t.eval(id => { [...document.querySelectorAll('#garB .car')].find(b => b.textContent.startsWith(DR.carOf(id).n)).id = 'want'; }, id); await t.press('#want'); await t.press('#garB .buy'); t.same(await t.eval(id => [!!DBG.save.own[id], DBG.save.cr], id), [false, price - 1], 'the car, one credit short of it');
      await t.eval(p => { DBG.save.cr = p + 5; }, price); await t.press('#garB .buy'); t.same([await t.eval(() => DBG.save.car), await credits(t)], [id, 5], 'the car you drive and the credits left'); await t.load(true); t.same([await t.eval(() => DBG.save.car), await credits(t)], [id, 5], 'the same after opening the game again');
    },
    'the Daily slide pays once a day': async t => { await t.press('#mDaily'); await t.needs(go, 9000, 'the Daily slide never started'); const [goal, place, car] = await t.eval(() => [DBG.G.o.goal, DBG.G.place, DBG.G.id]); await end(t, goal); const a = await credits(t); t.same(a, Math.floor(goal / 15) + 2500, 'credits for beating the target'); await t.press('#rMenu'); t.same(await t.text('#dailyT'), 'Done', 'the menu'); await t.press('#mDaily'); await t.needs(go, 9000, 'the Daily slide does not start twice'); t.same(await t.eval(() => [DBG.G.place, DBG.G.id]), [place, car], 'the place and car of the second go'); await end(t, goal); t.same(await credits(t) - a, Math.floor(goal / 15), 'credits for beating it again'); },
    'a race road is clear, and the camera stays out of the buildings beside it': async t => {
      await drive(t, 'race', 'lot'); t.same(await t.eval(() => { const E = DBG.G.race.env, ray = new THREE.Raycaster(), ms = [], O = {}, hit = new Set(); DBG.W.scene.updateMatrixWorld(true); DBG.W.scene.traverse(o => { if (o.isMesh && o.visible && !o.material.transparent && o.geometry.attributes.position) ms.push(o); });
        for (let s = 45; s < E.len - 45; s += 3) for (const f of [-0.95, -0.6, -0.3, 0, 0.3, 0.6, 0.95]) { E.at(E.s0 + s, f * E.W[Math.floor(s / E.ds) % E.n], O); ray.set(new THREE.Vector3(O.x, O.y + 2.6, O.z), new THREE.Vector3(0, -1, 0)); ray.far = 2.2; if (ray.intersectObjects(ms, false).length) hit.add(Math.round(O.x) + ',' + Math.round(O.z)); } return [...hit]; }), [], 'places on the Overflow Lot race road with something standing on them');
      await t.key('Escape'); await t.press('#pQuit'); await drive(t, 'race', 'city'); const far = await t.eval(() => { const c = DBG.G.c; Object.assign(c, { x: -85.3, z: -75.3, h: 3.57, vx: 0, vz: 0, v: 0, w: 0 }); c.px = c.x; c.pz = c.z; c.ph = c.h; DBG.G.snap = true; DBG.tick(1 / 60); const p = DBG.cam.position; return [p.x, p.z]; });
      t.check(!(Math.abs(far[0] + 63) < 20 && Math.abs(far[1] + 63) < 20), 'the camera is inside the tower at ' + far.map(Math.round));
    },
  },
  online: {
    join: async (t, room) => { await t.press('#mNet'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#nRoomF'); await t.needs(() => DBG.G && DBG.G.net && document.querySelector('#load').hidden, 20000, 'could not get into the room'); },
    players: () => (Net.refs ? Net.people().length : 0),
    then: async (a, b, both) => {
      const p0 = await a.eval(() => [DBG.G.c.x, DBG.G.c.z]); if (a.touch) await both(2500); else { await a.page.keyboard.down('ArrowUp'); await both(2500); await a.page.keyboard.up('ArrowUp'); } await a.eval(() => { DBG.G.S.total = 5000; }); await both(400);
      const p = await a.eval(() => [DBG.G.c.x, DBG.G.c.z]), q = await b.eval(() => [...DBG.G.cars.values()].map(o => [o.s.x, o.s.z, o.n])); a.check(Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 8, 'the gas did not move the car'); a.same(q.map(v => v[2]), ['tester01'], 'the other cars in the second window'); a.check(q[0] && Math.hypot(q[0][0] - p[0], q[0][1] - p[1]) < 8, `your car is at ${p.map(Math.round)} and the other window has it at ${q[0] && q[0].slice(0, 2).map(Math.round)}`);
      a.need(await both(3000, () => b.eval(() => /tester015,000/.test(document.querySelector('#board').textContent))), 'your points never reached the other window');
    },
  },
  breaks: [
    { name: 'banking adds nothing', file: 'js/core.js', find: 'S.total += p;', put: '', test: 'a slide only counts once you straighten up, and going back to the road loses it' },
    { name: 'going back to the road banks the chain', file: 'js/game.js', find: "if (G.S.chain) DR.lose(G.S, 'reset');", put: 'if (G.S.chain) DR.bank(G.S);', test: 'a slide only counts once you straighten up, and going back to the road loses it' },
    { name: 'a medal pays every time', file: 'js/game.js', find: 'if (h && !b.g[i])', put: 'if (h)', test: 'two minutes end a run, a medal pays once, and the best is kept' },
    { name: 'the fewest points win', file: 'js/game.js', find: 'list.sort((a, b) => b.p - a.p); const r =', put: 'list.sort((a, b) => a.p - b.p); const r =', test: 'the most points beat the bots' },
    { name: 'cars are free', file: 'js/game.js', find: 'save.cr -= n; store();', put: 'store();', test: 'a car costs its price, and stays yours' },
    { name: 'the Daily pays every time', file: 'js/game.js', find: 'if (won && !D.done)', put: 'if (won)', test: 'the Daily slide pays once a day' },
    { name: 'the pause does not stop the car', file: 'js/game.js', find: 'const held = scr && !G.net;', put: 'const held = false;' },
    { name: 'nothing is saved', file: 'js/game.js', find: 'localStorage.setItem(KEY, JSON.stringify(save));', put: '' },
    { name: 'parked cars stand on the race road', file: 'js/world.js', find: 'if (!onRoad(p[0], p[1])) ', put: '', test: 'a race road is clear, and the camera stays out of the buildings beside it' },
    { name: 'the race camera goes through buildings', file: 'js/game.js', find: 'if (W.env.open)', put: 'if (ENV().open)', test: 'a race road is clear, and the camera stays out of the buildings beside it' },
    { name: 'points stay in one window', file: 'js/net.js', find: 'o.p = Math.round(num(v.p, 0, 1e8));', put: 'o.p = 0;', test: 'online' },
  ],
};
