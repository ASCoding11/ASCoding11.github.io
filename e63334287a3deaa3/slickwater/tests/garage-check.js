/* Garage and saves check: BASE=... node tests/garage-check.js   (exit 1 on any failure). About 40 s.
   Old saves (v: 1, before the garage) load with everything kept; the two first jobs can be played again, for half the pay,
   keeping the best time; and the garage: buying, wearing, saving, the player's own car, and items added by number later. */
const { open } = require('./bot.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; return c; };
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('slickwater:save')));
(async () => {
  let b = null;
  { // ---- a save from before any of this
    const old = { v: 1, settings: { quality: 'low', vol: 0.4, invert: true }, missions: { 'borrowed-time': { done: true, best: 91.2 }, 'lunch-rush': { done: true, best: 140.5 } }, cash: 775 };
    const o = await open({ save: old }); b = o.b; const p = o.p;
    const r = await p.evaluate(() => { __sw.start(); B.draw(false); B.step(10); const g = SW.garage; return { cash: SW.player.cash, vol: SW.settings.vol, inv: SW.settings.invert, m: SW.save.missions, av: SW.mission.available().map((d) => d.id), pip: g.owned('car', 1), own: g.own && g.own.type, near: g.own && Math.hypot(g.own.pos.x - SW.player.pos.x, g.own.pos.z - SW.player.pos.z), orders: SW.save.orders, errors: SW.errors }; });
    ok(r.cash === 775 && r.vol === 0.4 && r.inv === true && r.m['borrowed-time'].best === 91.2 && r.m['lunch-rush'].best === 140.5, 'an old save keeps its cash, settings and best times');
    ok(r.av.join() === 'wedding-cake,slow-tail,car-order', 'and opens the next jobs: ' + r.av); ok(r.pip && r.own === 'hatch' && r.near < 40, 'and has a car waiting at the start, ' + Math.round(r.near) + ' m away');
    ok(r.orders && r.orders.n === 0 && !r.errors.length && !p.errs.length, 'no errors ' + JSON.stringify(r.errors.concat(p.errs)));

    // ---- play the first two again, from the Jobs list, by driving them
    for (const [id, best] of [['borrowed-time', 91.2], ['lunch-rush', 140.5]]) {
      const q = await p.evaluate(([id]) => {
        const M = SW.mission, P = SW.player; let done = null; SW.on('mission:done', (m, d) => { if (m.id === id) done = d; }); let gos = 0; const c = SW.city.places;
        while (!done && gos < 8) {
          gos++; if (SW.state !== 'play') SW.game.respawn(); SW.heat.clear(); if (P.mode === 'car') SW.vehicles.exit(); B.step(40 * gos); const cash = SW.save.cash; if (!M.replay(id)) return { no: true }; SW.save.missions[id].best = 1; let guard = 0;
          if (id === 'borrowed-time') { const v = SW.vehicles.list.find((x) => x.owner === 'mission'); B.getIn(v, 60); while (M.active && SW.state === 'play' && guard++ < 14) { if (SW.heat.level) B.lose(80, () => !M.active); else B.drive(c.garage.x, c.garage.z, { v: 15, vc: 7.5, max: 120, until: () => !M.active || SW.heat.level > 0 }); } }
          else { if (SW.garage.own) B.getIn(SW.garage.own, 30); while (M.active && SW.state === 'play' && P.mode === 'car' && guard++ < 20) { const s = M.ctx.state, n = s.n, d = s.drops[n]; B.drive(d.x, d.z, { v: 21, vc: 9, stopR: 6.5, max: 60, across: true, until: () => !M.active || s.n !== n }); } }
          if (done) return { gos, done, paid: SW.save.cash - cash, saved: SW.save.missions[id], errors: SW.errors };
        }
        return { gos, done }; }, [id]);
      if (ok(!!q.done && q.done.replay === true, id + ': played again to the end, on go ' + q.gos)) {
        const full = id === 'borrowed-time' ? 400 : 250, cold = +((/^Cold lunches: (\d) of 3/.exec(q.done.note || '') || [])[1] || 0);      // the driver is late with a lunch in about two goes in five: that third then pays half (mission-check.js), to the dollar
        ok(q.paid === q.done.reward && q.done.reward - q.done.bonus === Math.round(full / 2 * (1 - cold / 6)), id + ': the second time pays half, $' + (q.done.reward - q.done.bonus) + ' and $' + q.done.bonus + ' bonus');
        ok(q.saved.best === 1 && q.done.best === false, id + ': a slower time does not replace the best one'); console.log('     ' + id + ' took ' + Math.floor(q.done.time / 60) + ':' + ('0' + Math.round(q.done.time % 60)).slice(-2)); }
    }
    await o.ctx.close();
  }
  { // ---- the garage, by walking and clicking
    const o = await open({ browser: b, w: 1000, h: 620, save: { v: 1, settings: {}, missions: { 'borrowed-time': { done: true, best: 90 } }, gold: { 'borrowed-time': 1 }, cash: 700 } }), p = o.p;
    const open1 = await p.evaluate(() => { __sw.start(); B.draw(false); B.step(10); const g = SW.sites.garage.bay; SW.garage.home('garage'); SW.player.place(g.x - 7, g.z - 6, 0); B.step(10); B.walkTo(g.x, g.z, 0.6, 12); B.step(60); return { st: SW.state, scr: SW.hud.screen && SW.hud.screen() }; });
    ok(open1.st === 'pause' && open1.scr === 'garage', 'standing in the teal bay opens the garage: ' + JSON.stringify(open1));
    const press = async (t) => { await p.click('.scr-garage :text("' + t + '")'); await p.waitForTimeout(60); };
    await press('Ferry White'); let s = await stored(p); ok(s.cash === 700 && !(s.garage && s.garage.owned && s.garage.owned.paint), 'one press only asks'); await press('Ferry White'); s = await stored(p);
    ok(s.cash === 550 && s.garage.owned.paint.join() === '1' && s.garage.worn.paint === 1, 'the second press buys it and puts it on: $700 -> $' + s.cash);
    await press('Horns'); await press('Quack'); await press('Quack'); await press('Cars'); await press('Skimmer'); await press('Skimmer'); s = await stored(p);
    ok(s.cash === 300 && s.garage.worn.horn === 3 && s.garage.owned.car.join() === '1', 'a horn bought; a car that costs too much is not: $' + s.cash);
    const w = await p.evaluate(() => { const v = SW.garage.own, wt = { paint: v.mesh.userData.paint.material === SW.R.paint('pntFerry'), horn: Array.isArray(v.hornSeq) && v.hornSeq.length }; document.querySelector('.scr-garage [data-act=back]').click(); return Object.assign(wt, { st: SW.state }); });
    ok(w.paint && w.horn === 4 && w.st === 'play', 'the car wears them, and Drive off goes back to the game');
    await p.reload(); await p.waitForFunction('window.__ready'); const r = await p.evaluate(() => { __sw.start(); __sw.step(10); const v = SW.garage.own; return { cash: SW.player.cash, paint: v && v.mesh.userData.paint.material === SW.R.paint('pntFerry'), horn: v && v.hornSeq && v.hornSeq.length, type: v && v.type }; });
    ok(r.cash === 300 && r.paint && r.horn === 4 && r.type === 'hatch', 'all of it is there after a reload');
    // ---- caught, and starting again: the car comes too
    const c = await p.evaluate(() => { SW.game.end('caught'); __sw.step(5); SW.game.respawn(); __sw.step(10); const v = SW.garage.own; return { d: Math.hypot(v.pos.x - SW.player.pos.x, v.pos.z - SW.player.pos.z), n: SW.vehicles.list.filter((x) => x.owner === 'own').length, paint: v.mesh.userData.paint.material === SW.R.paint('pntFerry') }; });
    ok(c.d < 40 && c.n === 1 && c.paint, 'after being caught the car waits by the depot, painted, and there is one of it (' + Math.round(c.d) + ' m)');
    // ---- numbers from 101: how the shop's items will be added later
    const later = await p.evaluate(() => { const G = SW.garage, before = SW.save.cash; G.add('paint', { n: 101, name: 'Test paint', key: 'pntPlum' }); const a = [G.wear('paint', 101), G.buy('paint', 101), G.worn('paint')]; G.grant('paint', 101); const b = G.wear('paint', 101), v = G.own; const on = v.mesh.userData.paint.material === SW.R.paint('pntPlum'); return { a, b, on, worn: G.worn('paint'), cash: SW.save.cash === before }; });
    ok(later.a[0] === false && later.a[1] === null && later.a[2] === 1 && later.b && later.on && later.worn === 101 && later.cash, 'an item numbered 101 can be added, is not for sale for cash, and can be granted and worn');
    await p.reload(); await p.waitForFunction('window.__ready'); const gone = await p.evaluate(() => { __sw.start(); __sw.step(10); return { worn: SW.garage.worn('paint'), kept: SW.save.garage.owned.paint.join(), errors: SW.errors }; });
    ok(gone.worn === 0 && gone.kept === '1,101' && !gone.errors.length, 'a saved item the game does not know this time is kept but not worn, and nothing breaks');
    // ---- damaged saves
    for (const [name, g] of [['garage is text', 'x'], ['owned is a number', { owned: 3, worn: { paint: 'a' } }], ['wearing what is not owned', { owned: {}, worn: { paint: 4, car: 5 } }]]) {
      const q = await open({ browser: b, save: { v: 1, settings: {}, missions: { 'borrowed-time': { done: true, best: 90 } }, cash: 50, garage: g, orders: 'no' } });
      const z = await q.p.evaluate(() => { __sw.start(); __sw.step(20); return { cash: SW.player.cash, type: SW.garage.own && SW.garage.own.type, paint: SW.garage.worn('paint'), errors: SW.errors }; }); ok(z.cash === 50 && z.type === 'hatch' && z.paint === 0 && !z.errors.length && !q.p.errs.length, 'a damaged save still starts (' + name + ')'); await q.ctx.close();
    }
    ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs)); await o.ctx.close();
  }
  await b.close(); console.log(fails ? 'FAILED: ' + fails : 'all garage checks passed'); process.exit(fails ? 1 : 0);
})();
