/*
 * Agent 00X: free roam has no failing. `node e63334287a3deaa3/blacktie/tests/roam-check.js`.
 * A fall, or a lost launch, and you are up again near by, out of sight, with the guards you took down still down, the clock and
 * the extra goals carried on; all twelve down is still the end of it, and a story mission still fails.
 */
const { ok, page, run } = require('./lib'), RATES = [60, 30, 20];
const HELP = () => {
  const t = __RP__, G = RP.G, W = RP.W; RP._noDraw = true;
  window.F = {
    at(x, y, z) { const P = G.player; P.pos.set(x, y, z); P.fallStart = y; }, up: () => G.guards.filter(g => g.alive).length,
    down: g => g.takeDamage(9999, { from: G.player, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone(), bullet: true, region: 'head', weapon: RP.Weapons.eff('corsa', { suppressor: true }) }),
    sees: (a, b) => W.los(a.pos.x, a.pos.y + 1.6, a.pos.z, b.pos.x, b.pos.y + 1.6, b.pos.z),
    // who is too near, or in plain sight
    close: () => { const P = G.player; return G.guards.filter(g => g.alive && (Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z) < 15 || F.sees(P, g))).map(g => [g.type, Math.round(Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z)), Math.round(g.pos.x), Math.round(g.pos.z)].join(' ')); },
    die(dt) { G.player.takeDamage(9999, {}); t.step(Math.ceil(3.2 / dt), dt); }
  };
};
const open = async (b, o) => { const p = await page(b, o); await p.evaluate(HELP); return p; };
run({
  async roam(b) {
    const p = await open(b);
    for (const fps of RATES) {
      const r = await p.evaluate(dt => {
        const t = __RP__, G = RP.G, o = [], D = RP.Weapons.DEFS; delete RP.save.goals; t.start('free'); const shut = () => document.getElementById('results').hidden;
        const say = () => ({ shut: shut(), alive: G.player.alive, hp: G.player.hp, up: F.up(), sub: RP.HUD.obj.sub, near: F.close().filter(s => +s.split(' ')[1] < 70), t: Math.round(G.time), level: RP.Alert.level, k: G.player.kills, bodies: G.guards.filter(g => !g.alive && g.actor.root.visible).length, x: Math.round(G.player.pos.x) });
        const kinds = ['corsa', 'vespa', 'breaker', 'longreach', 'mauler', 'gale'], down = (n, i) => G.guards.filter(g => g.alive).slice(0, n).forEach((g, j) => g.takeDamage(9999, { from: G.player, dir: new THREE.Vector3(0, 0, 1), point: g.pos.clone(), bullet: true, weapon: D[kinds[i + j]] }));
        down(3, 0); t.step(60 * 2, dt); RP.Alert.set(3); F.at(-171, 24, 40); G.player.godT = 0; F.die(dt); o.push(say());
        t.step(Math.round(6 / dt), dt); o.push(say()); down(2, 3); F.at(20, 5, -30); t.step(2, dt); G.player.godT = 0; F.die(dt); o.push(say());
        const v = RP.Vehicles.list.filter(v => v.ty.water)[0]; RP.Vehicles.enter(G.player, v); t.step(40, dt); G.player.godT = 1e9; RP.Run.lose('Launch wrecked', 'x'); t.step(Math.ceil(2.4 / dt), dt); o.push(say()); G.player.godT = 1e9;
        o.goal = [(RP.save.goals || {}).free || []]; down(1, 5); o.goal.push((RP.save.goals || {}).free || []); down(20, 0); t.step(Math.ceil(2.5 / dt), dt); o.push(Object.assign(say(), { title: document.getElementById('resTitle').innerText })); return { o, goal: o.goal }; }, 1 / fps), [a, a2, b2, c, d] = r.o;
      console.log('roam', fps, JSON.stringify(r.o));
      ok(a.shut && a.alive && a.hp === 100 && a.up === 9 && /^3 /.test(a.sub) && a.level === 0 && a.k === 3 && !a.bodies, 'a fall puts you up again, three still down, at ' + fps, a); ok(!a.near.length && !b2.near.length && !c.near.length && a2.alive, 'nobody near there, or in sight within 70 m', [a.near, b2.near, c.near]);
      ok(b2.alive && b2.up === 7 && /^5 /.test(b2.sub) && b2.t > a.t && Math.abs(b2.x - 20) < 120, 'and a second time, the clock running on, near where you fell', b2); ok(c.shut && c.alive && c.up === 7, 'a launch lost at sea as well', c);
      ok(!r.goal[0].includes('kinds') && r.goal[1].includes('kinds'), 'the six kinds count on through it', r.goal); ok(!d.shut && /complete/i.test(d.title), 'and all twelve down is the end of it', d);
    }
    // a story mission still fails
    ok(await p.evaluate(() => { const t = __RP__; t.start('villa'); RP.G.player.godT = 0; F.die(1 / 60); return !document.getElementById('results').hidden && /failed/i.test(document.getElementById('resTitle').innerText); }), 'a story mission still ends');
  }
});
