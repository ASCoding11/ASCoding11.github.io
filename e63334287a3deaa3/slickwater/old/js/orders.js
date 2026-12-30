/* Slickwater: Odell's car orders, the job that never runs out. SW.save.orders = { n, best }: orders delivered, and the
   most one has paid. Odell names a type of car; any one of that type will do, parked or driven, taken any way the player
   likes. Pay is min(cap, base + step x n), times how whole the car is, plus a share on top for being quick.
   It is an ordinary mission (mission.js) with repeat: true, so its marker, a ring on the forecourt, is always there. */
(function () {
  'use strict';
  const SW = window.SW;
  if (!SW.missions) return;
  const C = SW.city, CH = C.CH, RD = SW.TUNING.world.road;
  const T = SW.TUNING.orders = { base: 300, step: 40, cap: 600, worst: 0.5, quick: 0.25, quickT: 150, r: 8, giveUp: 420, scan: 0.7, seeR: 220 };
  // $ for the first, $ more for each done, $ at most; share of the pay for a wreck; share on top when under quickT s; m of
  // the garage it counts as delivered in; s until Odell stops waiting; s between looks for a matching car; m it is marked from
  const S = SW.save.orders, TYPES = ['hatch', 'van', 'sedan', 'pickup', 'coupe'], WHERE = { hatch: 'oldtown', van: 'docks', sedan: 'downtown', pickup: 'docks', coupe: 'downtown' };
  const pay = (n) => Math.min(T.cap, T.base + T.step * n);
  SW.orders = { pay: pay, type: () => TYPES[(S.n * 2 + 1) % TYPES.length] };
  const nameOf = (type) => { const ty = SW.vehicles && SW.vehicles.TYPES && SW.vehicles.TYPES[type]; return ty ? ty.name : type; };
  /* The middle of the nearest part of the district a type is common in, so there is somewhere to head for. */
  function hunting(type, x, z) {
    let best = null, bd = 1e12;
    for (let k = 0; k < C.chunks.length; k++) { const c = C.chunks[k]; if (!c.hasLot || c.district !== WHERE[type]) continue; const px = c.x + RD + 40, pz = c.z + RD - 5.5, d = SW.dist2(px, pz, x, z); if (d > 150 * 150 && d < bd) { bd = d; best = { x: px, z: pz, d: c.district }; } }
    return best;
  }
  /* The nearest one, a parked one for choice: a moving one counts as twice as far. The one already marked stays marked until it is well out of reach. */
  function nearestOf(type, x, z, was) {
    if (was && !was.removed && was.health >= 25 && was.driver !== 'patrol' && SW.dist2(was.pos.x, was.pos.z, x, z) < T.seeR * T.seeR * 1.7) return was;
    const L = SW.vehicles ? SW.vehicles.list : []; let best = null, bd = T.seeR * T.seeR;
    for (let i = 0; i < L.length; i++) { const v = L[i]; if (v.type !== type || v.owner === 'own' || v.owner === 'mission' || v.driver === 'patrol' || v.health < 25) continue; const d = SW.dist2(v.pos.x, v.pos.z, x, z) * (v.driver === 'ai' ? 4 : 1); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  SW.missions.register({
    id: 'car-order', no: 99, title: 'Car Order', giver: 'Odell', start: SW.sites ? SW.sites.garage.order : 'garage', requires: 'borrowed-time', reward: 0, repeat: true,
    setup(ctx) {
      const s = ctx.state; s.type = SW.orders.type(); s.name = nameOf(s.type); s.scan = 0; s.mark = null; s.got = false; s.nag = false; s.pay = pay(S.n);
      ctx.say('Odell', SW.T('I have a buyer for a {car}. ${n} if you bring it whole.', { car: s.name, n: s.pay }));
      s.clock = ctx.timer(T.quickT, true); s.end = ctx.timer(T.giveUp, true); ctx.phase('find');
    },
    step(dt, ctx) {
      const s = ctx.state, P = SW.player, v = P && P.mode === 'car' ? P.vehicle : null, g = C.places.garage, mine = !!(v && v.type === s.type && v.owner !== 'own');
      if (s.end.done && !mine) { ctx.fail(SW.T('The buyer went elsewhere')); return; }
      if (!mine) {
        if (s.got) { s.got = false; ctx.phase('find'); }
        if (v && v.type === s.type && !s.nag) { s.nag = true; ctx.say('Odell', SW.T('Not your own one. Somebody else\'s.')); }
        s.scan -= dt;
        if (s.scan <= 0) {
          s.scan = T.scan; const at = v ? v.pos : P.pos, n = s.mark = nearestOf(s.type, at.x, at.z, s.mark);
          if (n) { s.far = null; ctx.objective(SW.T('Bring Odell a {car}: there is one near you', { car: s.name }), n.pos.x, n.pos.z, 5); }
          else { if (!s.far || SW.dist2(s.far.x, s.far.z, at.x, at.z) < 60 * 60) s.far = hunting(s.type, at.x, at.z); const f = s.far; ctx.objective(f ? SW.T('Find a {car}. Try {d}', { car: s.name, d: SW.T(SW.DISTRICTS[f.d].name) }) : SW.T('Find a {car}', { car: s.name }), f ? f.x : null, f ? f.z : null, 12); }
        }
        return;
      }
      if (!s.got) { s.got = true; ctx.phase('bring'); }
      if (SW.heat && SW.heat.level > 0) { ctx.objective(SW.T('Lose the Harbor Patrol'), null, null, 0); return; }
      ctx.objective(SW.T("Bring the {car} to Odell's Garage", { car: s.name }), g.x, g.z, T.r);
      if (ctx.at(g.x, g.z, T.r) && ctx.speed() < 3) {
        const whole = T.worst + (1 - T.worst) * SW.sat(v.health / 100), quick = !s.clock.done, base = Math.round(s.pay * whole / 5) * 5, extra = quick ? Math.round(s.pay * T.quick / 5) * 5 : 0;
        S.n++; S.best = Math.max(S.best, base + extra); v.vel.set(0, 0, 0); SW.vehicles.exit(); SW.vehicles.remove(v);
        ctx.say('Odell', whole > 0.9 ? SW.T('Look at that. Not a mark on it.') : whole > 0.7 ? SW.T('It will polish out.') : SW.T('I said a car. This is a kit.'));
        ctx.done({ pay: base, bonus: extra });
      }
    }
  });
})();
