/* Slickwater: the first two missions. Characters: Odell (runs Odell's Garage), Nell (cook at The Brine Diner).
   Phases (SW.mission.phase), in order:
     borrowed-time: walk -> pullout -> lose -> deliver -> done      (lose is skipped when there is no SW.heat)
     lunch-rush:    drop1 -> drop2 -> drop3 -> done
   Points come from SW.city data: a dock-yard parking spot near the pier, and kerbside points in three districts. */
(function () {
  'use strict';
  const SW = window.SW;
  if (!SW.missions) return;
  const C = SW.city, CH = C.CH, RD = SW.TUNING.world.road;
  const T = SW.TUNING.missions = {
    yardMin: 30, yardMax: 260, carR: 4, tipDist: 10, tipTime: 4, easyUnits: 1, abandonR: 45, abandonTime: 30, garageR: 7,
    dropR: 7, dropSpeed: 4, legSpeed: 7.5, legSpare: 70, coldPay: 0.5, bonus: 150, crashMin: 3
  };
  // yardMin..yardMax m from the pier to the coupe; carR m to "reach" it; the tip-off comes tipDist m out of the spot or
  // tipTime s after getting in; until the job has been done once the heat stays at level 1 with easyUnits patrol cars; abandonR m away for abandonTime s fails; garageR m delivery radius;
  // dropR m and under dropSpeed m/s to hand over a lunch; each lunch has its own clock, road distance / legSpeed m/s + legSpare s,
  // and nothing carries over: later than that it is cold, and its third of the pay is only coldPay of a third;
  // bonus $ for all three hot and no crashes; crashes slower than crashMin m/s closing speed do not count.

  const heatLevel = () => (SW.heat ? SW.heat.level | 0 : 0);
  // A kerbside point on the east-west road south of lot (i, j), eastbound lane: the same rule city.js uses for places.
  const kerb = (i, j, t) => ({ x: i * CH + RD + t * (CH - RD), z: j * CH + RD - 5.5, yaw: Math.PI / 2, i: i, j: j });

  // ---- 1. Borrowed Time
  function yardSpot() {
    const pier = C.places.pier; let best = null, bd = 1e9;
    for (let k = 0; k < C.chunks.length; k++) {
      const ch = C.chunks[k]; if (ch.district !== 'docks') continue;
      for (let q = 0; q < ch.parking.length; q++) {
        const s = ch.parking[q]; if (s.kind !== 'yard') continue;
        const d = Math.sqrt(SW.dist2(s.x, s.z, pier.x, pier.z));
        if (d < T.yardMin || d > T.yardMax) continue;
        const score = Math.abs(d - 70);                    // a short walk, not right beside the pier
        if (score < bd) { bd = score; best = s; }
      }
    }
    if (best) return best;
    return { x: pier.x + 30, z: pier.z + 30, yaw: 0 };   // no yard nearby (should not happen with this map)
  }
  SW.missions.register({
    id: 'borrowed-time', no: 1, title: 'Borrowed Time', giver: 'Odell', start: 'pier', requires: null, reward: 400, medals: [115, 140, 260], hot: true,
    brief: 'A rival crew left my coupe in a dock yard. Bring it home to my garage. That one, not another.',
    setup(ctx) {
      if (SW.heat && !SW.save.missions['borrowed-time']) SW.heat.easy = T.easyUnits;      // everybody's first chase
      const s = ctx.state, spot = yardSpot();
      s.spot = spot; s.inT = 0; s.away = 0; s.warned = false; s.nagHeat = false; s.nagCar = false; s.tipped = false;
      s.coupe = ctx.spawnCar('coupe', spot.x, spot.z, spot.yaw, { colour: 'carE' });
      if (!s.coupe) { ctx.fail(SW.T('The coupe never showed')); return; }
      ctx.phase('walk');
      ctx.objective(SW.T('Find the coupe in the dock yard'), spot.x, spot.z, T.carR);
    },
    step(dt, ctx) {
      const s = ctx.state, car = s.coupe, ph = ctx.phase(), g = C.places.garage;
      if (!ctx.alive(car)) { ctx.fail(SW.T('The coupe is gone')); return; }
      const inIt = ctx.inCar(car);
      // left behind: the player far from the coupe for too long
      if (!inIt && ph !== 'walk' && !ctx.at(car.pos.x, car.pos.z, T.abandonR)) {
        s.away += dt;
        if (!s.warned) { s.warned = true; ctx.say('Odell', SW.T("Don't leave my coupe out there.")); }
        if (s.away >= T.abandonTime) { ctx.fail(SW.T('You left the car behind')); return; }
      } else s.away = 0;
      if (ph === 'walk') {
        // taking the rival crew's car is the job, not a crime: crimes do not count right by it
        ctx.suppress(ctx.at(car.pos.x, car.pos.z, T.carR + 6));
        if (inIt) { ctx.phase('pullout'); s.inT = 0; ctx.objective(SW.T("Take the coupe to Odell's Garage"), g.x, g.z, T.garageR); }
        return;
      }
      if (ph === 'pullout') {
        s.inT += dt;
        if (s.inT >= T.tipTime || !ctx.at(s.spot.x, s.spot.z, T.tipDist) || !inIt) {
          ctx.suppress(false); s.tipped = true;
          if (SW.heat && SW.heat.add) {
            SW.heat.add(1, car.pos.x, car.pos.z);
            ctx.say('Odell', SW.T('Somebody tipped off the Harbor Patrol. Shake them!'));
            ctx.phase('lose');
          } else ctx.phase('deliver');
        }
        if (ctx.phase() === 'pullout') return;
      }
      if (heatLevel() > 0) {
        if (ctx.phase() !== 'lose') ctx.phase('lose');
        ctx.objective(SW.T('Lose the Harbor Patrol'), null, null, 0);
        if (ctx.at(g.x, g.z, T.garageR) && !s.nagHeat) { s.nagHeat = true; ctx.say('Odell', SW.T('Not with the Patrol behind you. Lose them first.')); }
        else if (!ctx.at(g.x, g.z, T.garageR * 2)) s.nagHeat = false;
        return;
      }
      if (ctx.phase() !== 'deliver') { ctx.phase('deliver'); if (s.tipped) ctx.say('Odell', SW.T("Clean. Now bring it to the garage.")); }
      ctx.objective(inIt ? SW.T("Deliver the coupe to Odell's Garage") : SW.T('Get back in the coupe'), inIt ? g.x : car.pos.x, inIt ? g.z : car.pos.z, inIt ? T.garageR : T.carR);
      const carHome = SW.dist2(car.pos.x, car.pos.z, g.x, g.z) <= T.garageR * T.garageR;
      if (carHome && ctx.at(g.x, g.z, T.garageR * 2)) {
        ctx.say('Odell', SW.T('Not a scratch. Well, a few. Thanks.'));
        ctx.done(); return;
      }
      // turned up in some other car
      const p = SW.player;
      if (p && p.mode === 'car' && p.vehicle !== car && ctx.at(g.x, g.z, T.garageR)) {
        if (!s.nagCar) { s.nagCar = true; ctx.say('Odell', SW.T("That's not my coupe. Go get it.")); }
      } else if (!ctx.at(g.x, g.z, T.garageR * 2)) s.nagCar = false;
    },
    cleanup(ctx) { ctx.suppress(false); if (SW.heat) SW.heat.easy = 0; }
  });

  // ---- 2. Lunch Rush
  const ROUTE = ['heights', 'oldtown', 'docks'];
  function drops() {
    const out = []; let from = C.places.diner; const left = ROUTE.slice();
    while (left.length) {
      let best = null, bd = 1e9, bi = 0;
      for (let k = 0; k < C.chunks.length; k++) {
        const ch = C.chunks[k]; if (!ch.hasLot) continue;
        const di = left.indexOf(ch.district); if (di < 0) continue;
        const p = kerb(ch.i, ch.j, 0.5), d = Math.abs(p.x - from.x) + Math.abs(p.z - from.z);
        if (d < 180) continue;                               // far enough to be a drive
        const score = Math.abs(d - 300);
        if (score < bd) { bd = score; best = p; best.district = ch.district; bi = di; }
      }
      if (!best) break;
      left.splice(bi, 1); out.push(best); from = best;
    }
    return out;
  }
  const legTime = (a, b) => (Math.abs(a.x - b.x) + Math.abs(a.z - b.z)) / T.legSpeed + T.legSpare;
  function aim(ctx) {
    const s = ctx.state, d = s.drops[s.n];
    ctx.phase('drop' + (s.n + 1));
    const o = { n: s.n + 1, d: SW.T(SW.DISTRICTS[d.district].name) };
    ctx.objective(s.late ? SW.T('Cold: half pay. Take lunch {n} of 3 to {d}', o) : SW.T('Deliver lunch {n} of 3 in {d}', o), d.x, d.z, T.dropR);
  }
  SW.missions.register({
    id: 'lunch-rush', no: 2, title: 'Lunch Rush', giver: 'Nell', start: 'diner', requires: 'borrowed-time', reward: 250, medals: [205, 255, 420],
    brief: 'Three lunches, a clock for each. Hot pays full, cold pays half. There is soup.',
    setup(ctx) {
      const s = ctx.state; s.drops = drops(); s.n = s.crashes = s.cold = 0; s.late = false;
      if (s.drops.length < 3) { ctx.fail(SW.T('No orders today')); return; }
      s.timer = ctx.timer(legTime(C.places.diner, s.drops[0]));
      aim(ctx);
    },
    step(dt, ctx) {
      const s = ctx.state, d = s.drops[s.n];
      if (s.timer.done && !s.late) { s.late = true; s.cold++; aim(ctx); ctx.say('Nell', SW.T('That one is cold. Half pay. Take it anyway.')); }
      if (ctx.at(d.x, d.z, T.dropR) && ctx.speed() < T.dropSpeed) {
        s.n++;
        if (s.n >= s.drops.length) {
          const bonus = s.crashes || s.cold ? 0 : T.bonus, n = s.drops.length;
          ctx.say('Nell', bonus ? SW.T('All hot, not a drop spilled. Bonus!') : s.cold ? SW.T('All delivered. Cold ones pay half.') : SW.T('All hot. Bit of soup on the seats, so no bonus.'));
          ctx.done({ share: (n - s.cold * (1 - T.coldPay)) / n, bonus: bonus, note: s.cold ? SW.T('Cold lunches: {n} of 3, half pay each.', { n: s.cold }) : '' }); return;
        }
        s.late = false; s.timer.set(legTime(d, s.drops[s.n]));
        ctx.say('Nell', s.n === 1 ? SW.T('One down. Next one, quick.') : SW.T('Last one. Go!'));
        aim(ctx);
      }
    },
    on: {
      'veh:crash'(ctx, veh, other, speed) {
        const p = SW.player;
        if (!p || !p.vehicle || (p.vehicle !== veh && p.vehicle !== other) || (speed || 0) < T.crashMin) return;
        ctx.state.crashes++;
        if (ctx.state.crashes === 1) ctx.say('Nell', SW.T('Careful! That was the soup.'));
      }
    }
  });
})();
