/* Slickwater: the driving jobs of the second milestone (DESIGN.md, "The jobs"). Each asks for something different:
     wedding-cake     van -> ride -> lose -> deliver            something fragile aboard, and the Patrol halfway
     slow-tail        meet -> tail -> watch -> leave            near enough to see him, far enough not to be seen
     shopping-list    fetch1 -> home1 -> fetch2 -> ... home3    three marked cars, one clock
     keep-it-running  go -> board -> swap -> lose -> drop       a getaway for somebody else, with a change of car */
(function () {
  'use strict';
  const SW = window.SW;
  if (!SW.missions || !SW.sites) return;
  const C = SW.city, CH = C.CH, RD = SW.TUNING.world.road, S = SW.sites, NN = C.N + 1;
  const T = SW.TUNING.jobs = {
    away: 45, awayT: 30,                          // m from a car the job needs, and s, before it counts as left behind
    // the cake (1 = whole): share lost per m/s of a knock above knockMin; m/s2 sideways or braking it stands; share lost a second at twice that; where it is ruined
    knock: 0.016, knockMin: 1, slide: 6.4, slideK: 0.16, ruined: 0.25, neat: 0.8, fair: 0.55, bonusNeat: 200, bonusFair: 100,
    callAt: [70, 450], seenAt: 350, parkR: 7,     // m driven when somebody calls in the van, twice (the second waits until the first is shaken); where the second caller saw it; m
    // the tail: closer than near m he notices, sooner the closer; past far m he is getting away; s of that before he is gone; s near him until he is sure; share he forgets a second; what one honk costs; m a honk carries
    near: 17, far: 95, lostT: 9, sure: 2.6, forget: 0.09, honk: 0.4, honkR: 45, pace: 0.86, leaveT: 30, leaveR: 45, watchT: 5, watchMin: 16, clearR: 110,
    // the list
    perM: 7.2, spare: 150, whole: 50, listR: 8,    // m/s the clock expects over the road there and back; s on top of that; $ for each car brought back whole; m
    // the getaway
    stopR: 7, run: 4.2, boardR: 2.4, swapBonus: 150, callT: 6     // m, m/s Dov runs at, m; $ for changing cars unseen; s from Dov getting in to the call
  };
  const heat = () => (SW.heat ? SW.heat.level | 0 : 0);
  const kerb = (i, j, t) => ({ x: i * CH + RD + t * (CH - RD), z: j * CH + RD - 5.5, yaw: Math.PI / 2 });
  const roadM = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  const mine = () => { const p = SW.player; return p && p.mode === 'car' ? p.vehicle : null; };
  /* A car the job needs, left standing: warns, then fails. Returns true when the job has failed. */
  function leftBehind(ctx, dt, car, who, line) {
    const s = ctx.state;
    if (ctx.inCar(car) || ctx.at(car.pos.x, car.pos.z, T.away)) { s.awayT = 0; s.awayTold = false; return false; }
    s.awayT = (s.awayT || 0) + dt; if (!s.awayTold) { s.awayTold = true; ctx.say(who, line); }
    if (s.awayT > T.awayT) { ctx.fail(SW.T('You left the car behind')); return true; }
    return false;
  }
  /* The parking spot nearest to a point, out of the way of the street. */
  function spotNear(x, z, not) {
    let best = null, bd = 1e12;
    for (let k = 0; k < C.chunks.length; k++) { const c = C.chunks[k]; for (let q = 0; q < c.parking.length; q++) { const p = c.parking[q], d = SW.dist2(p.x, p.z, x, z); if (d < bd && !(not && not.some((o) => SW.dist2(o.x, o.z, p.x, p.z) < 100))) { bd = d; best = p; } } }
    return best || { x: x, z: z, yaw: 0 };
  }

  // ---- 3. Wedding Cake
  const WED = kerb(1, 7, 0.5);
  SW.missions.register({
    id: 'wedding-cake', no: 3, title: 'Wedding Cake', giver: 'Nell', start: 'diner', requires: 'lunch-rush', reward: 450, medals: [145, 180, 270],
    brief: 'Three tiers and two sugar doves for a wedding in Tern Park. It is in the van. Hard corners and hard braking will ruin it.',
    setup(ctx) {
      const s = ctx.state, b = S.diner.van; s.cake = 1; s.driven = 0; s.calls = 0; s.by = null; s.vx = s.vz = 0; s.g = 0;
      s.van = ctx.spawnCar('van', b.x, b.z, b.yaw, { colour: 'carC' });
      if (!s.van) { ctx.fail(SW.T('The van never showed')); return; }
      ctx.phase('van'); ctx.objective(SW.T('Get in the white van'), b.x, b.z, 4);
    },
    step(dt, ctx) {
      const s = ctx.state, v = s.van;
      if (!ctx.alive(v)) { ctx.fail(SW.T('The van is gone')); return; }
      const inIt = ctx.inCar(v);
      if (ctx.phase() === 'van') { if (!inIt) { if (ctx.at(v.pos.x, v.pos.z, 60)) return; leftBehind(ctx, dt, v, 'Nell', SW.T('The cake is in the van, love.')); return; } ctx.phase('ride'); s.vx = v.vel.x; s.vz = v.vel.z; }
      if (leftBehind(ctx, dt, v, 'Nell', SW.T('You cannot leave a cake in the sun!'))) return;
      // what the cake feels: the van's own change of speed, smoothed over a few steps so one bump of the wheel is nothing
      const ax = (v.vel.x - s.vx) / dt, az = (v.vel.z - s.vz) / dt, a = Math.min(30, Math.sqrt(ax * ax + az * az)); s.vx = v.vel.x; s.vz = v.vel.z;
      s.g = SW.damp(s.g, a, 7, dt); s.driven += Math.sqrt(s.vx * s.vx + s.vz * s.vz) * dt;
      if (s.g > T.slide && inIt) s.cake -= (s.g / T.slide - 1) * T.slideK * dt;
      ctx.gauge(SW.T('Cake'), Math.max(0, s.cake), s.cake < T.fair ? 1 : 0);
      if (!s.half && s.cake < 0.6) { s.half = true; ctx.say('Nell', SW.T('I can hear it sliding from here. Slower on the corners!')); }
      if (s.cake <= T.ruined) { ctx.fail(SW.T('The cake is a pudding')); return; }
      if (!s.by && s.driven > T.seenAt) s.by = { x: v.pos.x, z: v.pos.z };
      if (s.calls < T.callAt.length && s.driven > T.callAt[s.calls] && heat() === 0) {
        const b = s.calls ? s.by : C.places.diner; ctx.patrol(1, b.x, b.z);          // they know the van and where it was seen, not where it is now
        ctx.say('Nell', s.calls ? SW.T('Somebody has seen the van again. Out of that circle, and stay out of their sight!') : SW.T('Ah. The van. I may have forgotten to ask its owner. They are looking round the diner. Slip away, gently!')); s.calls++; ctx.phase('lose');
      }
      if (heat() > 0) { ctx.phase('lose'); ctx.objective(SW.heat.seen ? SW.T('They have seen the van! Lose them, and mind the cake') : SW.T('Get out of the search area unseen'), null, null, 0); return; }
      if (ctx.phase() === 'lose') ctx.phase('deliver');
      ctx.objective(inIt ? SW.T('Take the cake to the wedding in Tern Park') : SW.T('Get back in the van'), inIt ? WED.x : v.pos.x, inIt ? WED.z : v.pos.z, inIt ? T.parkR : 4);
      if (inIt && s.calls && ctx.at(WED.x, WED.z, T.parkR) && ctx.speed() < 2.5) {
        const b = s.cake >= T.neat ? T.bonusNeat : s.cake >= T.fair ? T.bonusFair : 0;
        ctx.say('Nell', b === T.bonusNeat ? SW.T('Both doves still on top. You are a marvel.') : b ? SW.T('A little lean to it. They will think it is modern.') : SW.T('We will call it a trifle.'));
        ctx.done(b);
      }
    },
    on: { 'veh:crash'(ctx, a, b, sp) { const s = ctx.state; if (a !== s.van && b !== s.van) return; const k = Math.max(0, (sp || 0) - T.knockMin); if (ctx.phase() !== 'van') { s.cake -= k * T.knock; s.g = 0; } } }
  });

  // ---- 4. Slow Tail. Fenn drives by the traffic system's own rules (lights, gaps, reactions), on a fixed route.
  const ROUTE = [[2, 6], [3, 6], [3, 5], [4, 5], [5, 5], [5, 6], [6, 6], [6, 7], [7, 7], [7, 8], [8, 8]].map((n) => n[0] + n[1] * NN);
  SW.missions.register({
    id: 'slow-tail', no: 4, title: 'Slow Tail', giver: 'Odell', start: 'garage', requires: 'lunch-rush', reward: 400, noMedal: 'No medal: Fenn sets the pace.',
    brief: 'Fenn has something of mine, and I want to know where he sleeps. Yellow Marlow, just up the road. Follow him. Do not let him see you.',
    setup(ctx) {
      const s = ctx.state; s.sus = 0; s.lost = 0; s.t = 0; s.told = 0;
      if (SW.garage && !mine()) SW.garage.home('garage');
      s.fenn = SW.traffic && SW.traffic.scripted ? SW.traffic.scripted('sedan', 'carE', ROUTE, { s: 34, stopAt: 50, pace: T.pace, held: true }) : null;
      if (!s.fenn) { ctx.fail(SW.T('Fenn never showed')); return; }
      ctx.own(() => { if (s.fenn) SW.traffic.unscript(s.fenn); });
      ctx.phase('meet');
    },
    step(dt, ctx) {
      const s = ctx.state, f = s.fenn; if (!f || !f.veh || f.veh.removed) { ctx.fail(SW.T('Fenn got away')); return; }
      const at = mine() ? mine().pos : SW.player.pos, p = f.veh.pos, d = Math.sqrt(SW.dist2(at.x, at.z, p.x, p.z)), ph = ctx.phase(); s.t += dt;
      if (ph === 'meet') {
        ctx.objective(mine() ? SW.T('Get behind the yellow Marlow') : SW.T('Get in a car. Fenn is about to leave'), p.x, p.z, 6);
        if (d < 12) s.sus += dt / T.sure; ctx.gauge(s.sus > 0 ? SW.T('Suspicion') : null, s.sus, 1); if (s.sus >= 1) { ctx.fail(SW.T('Fenn saw you')); return; }
        if ((mine() && d < T.leaveR) || s.t > T.leaveT) { f.held = false; s.t = 0; ctx.phase('tail'); ctx.say('Odell', SW.T('There he goes. Three or four lengths back, and hands off the horn.')); }
        return;
      }
      if (ph === 'tail') {
        if (d < T.near && ctx.speed() + f.veh.speed > 0.5) s.sus += dt / T.sure * SW.clamp((T.near - d) / 9, 0.25, 1); else s.sus = Math.max(0, s.sus - T.forget * dt);
        if (s.sus >= 1) { ctx.fail(SW.T('Fenn saw you')); return; }
        if (s.sus > 0.5 && !s.told) { s.told = 1; ctx.say('Odell', SW.T('He keeps looking in his mirror. Drop back.')); }
        s.lost = d > T.far ? s.lost + dt : Math.max(0, s.lost - 2 * dt); if (s.lost > T.lostT) { ctx.fail(SW.T('You lost him')); return; }
        ctx.gauge(SW.T('Suspicion'), s.sus, 1);
        ctx.objective(d > T.far ? SW.T('You are losing him. Catch up!') : s.sus > 0.35 ? SW.T('Too close. Drop back') : SW.T('Follow Fenn. Keep your distance'), p.x, p.z, 5);
        if (f.arrived) { ctx.phase('watch'); s.t = 0; const g = S.lookout.out.front; s.man = ctx.actor({ look: 'fenn', x: p.x, z: p.z + 1.8, yaw: 0, ghost: true }); if (s.man) SW.actors.walkTo(s.man, g.x, g.z + 6, 1.7); ctx.say('Odell', SW.T('He has stopped. Hang back and watch where he goes.')); }
        return;
      }
      if (ph === 'watch') {
        if (d < T.watchMin) s.sus += dt / T.sure; if (s.sus >= 1) { ctx.fail(SW.T('Fenn saw you')); return; }
        ctx.gauge(SW.T('Suspicion'), s.sus, 1); ctx.objective(SW.T('Stay back and watch'), p.x, p.z, T.watchMin);
        if (d < T.far) s.lost += dt; if (s.lost > T.watchT) { ctx.phase('leave'); if (s.man) s.man.hidden = true; ctx.say('Odell', SW.T('Gull Lookout. So that is where my gull went. Now slip away before he comes out.')); }
        return;
      }
      ctx.gauge(SW.T('Distance'), d / T.clearR); ctx.objective(SW.T('Leave without a fuss'), null, null, 0);
      if (d > T.clearR && heat() === 0) ctx.done();
    },
    on: {
      horn(ctx, veh) { const s = ctx.state; if (!s.fenn || !s.fenn.veh || veh !== mine() || ctx.phase() === 'leave' || SW.dist2(veh.pos.x, veh.pos.z, s.fenn.veh.pos.x, s.fenn.veh.pos.z) > T.honkR * T.honkR) return; s.sus += T.honk; ctx.say('Odell', SW.T('Did you just honk at him?')); },
      'veh:crash'(ctx, a, b) { const s = ctx.state, f = s.fenn && s.fenn.veh; if (f && ctx.phase() !== 'leave' && ((a === f && b === mine()) || (b === f && a === mine()))) ctx.fail(SW.T('You ran into the man you were following')); }
    }
  });

  // ---- 6. Shopping List
  SW.missions.register({
    id: 'shopping-list', no: 6, title: 'Shopping List', giver: 'Odell', start: 'garage', requires: 'slow-tail', reward: 600, medals: [245, 280, 335], hot: true,
    brief: 'Three cars, three streets, one buyer who is always early. Bring them here one at a time. The clock is running.',
    setup(ctx) {
      const s = ctx.state, g = C.places.garage, want = [['hatch', 'carA', 60, 380], ['pickup', 'carB', 380, 560], ['coupe', 'carD', 330, 420]], used = [];
      s.list = []; s.n = 0; s.bonus = 0; let road = 0;
      want.forEach((w) => { const p = spotNear(w[2], w[3], used); used.push(p); if (SW.traffic && SW.traffic.clearNear) SW.traffic.clearNear(p.x, p.z, 3); const v = ctx.spawnCar(w[0], p.x, p.z, p.yaw, { colour: w[1] }); if (v) s.list.push(v); road += 2 * roadM(p, g); });
      if (s.list.length < 3) { ctx.fail(SW.T('The cars never showed')); return; }
      if (SW.garage && !mine()) SW.garage.home('garage');
      s.clock = ctx.timer(Math.round(road / T.perM + T.spare)); ctx.phase('fetch1');
    },
    step(dt, ctx) {
      const s = ctx.state, v = s.list[s.n], g = C.places.garage, name = SW.T(v.spec.name), k = s.n + 1;
      s.clock.held = heat() > 0;                    // the clock waits while the Patrol is after you
      if (s.clock.done) { ctx.fail(SW.T('The buyer has gone')); return; }
      if (!ctx.alive(v)) { ctx.fail(SW.T('The car is gone')); return; }
      if (!ctx.inCar(v)) { ctx.phase('fetch' + k); ctx.objective(SW.T('Fetch the {car}, {n} of 3', { car: name, n: k }), v.pos.x, v.pos.z, 4); return; }
      ctx.phase('home' + k);
      if (heat() > 0) { ctx.objective(SW.T('Lose the Harbor Patrol'), null, null, 0); return; }
      ctx.objective(SW.T("Bring the {car} to Odell's Garage", { car: name }), g.x, g.z, T.listR);
      if (!ctx.at(g.x, g.z, T.listR) || ctx.speed() > 3) return;
      const whole = v.health > 92; if (whole) s.bonus += T.whole;
      v.vel.set(0, 0, 0); SW.vehicles.exit(); SW.vehicles.remove(v); s.n++;
      if (s.n >= 3) { ctx.say('Odell', s.bonus === 3 * T.whole ? SW.T('Three for three and not a scratch. I could cry.') : SW.T('That is the list. Buyer is on the phone already.')); ctx.done(s.bonus); return; }
      if (SW.garage) SW.garage.home('garage');
      ctx.say('Odell', whole ? SW.T('Lovely. Your own car is out front. Next one!') : SW.T('I will hammer that out. Your own car is out front. Next one!'));
    }
  });

  // ---- 7. Keep It Running
  const EXCH = kerb(4, 4, 0.5), PIER = C.places.pier;
  SW.missions.register({
    id: 'keep-it-running', no: 7, title: 'Keep It Running', giver: 'Nell', start: 'diner', requires: 'wedding-cake', reward: 650, medals: [140, 170, 240], hot: true,
    brief: 'My cousin Dov is collecting an old debt in Midtown. He goes in polite and comes out running. Take my blue Skimmer, and keep the engine on.',
    setup(ctx) {
      const s = ctx.state, p = spotNear(250, 235); s.spot = p; s.told = false; s.boarded = false; s.clean = false;
      const b = S.diner.van; if (SW.traffic && SW.traffic.clearNear) SW.traffic.clearNear(b.x, b.z, 3);
      s.lent = ctx.spawnCar('coupe', b.x, b.z, b.yaw, { colour: 'carF' });
      if (SW.traffic && SW.traffic.clearNear) SW.traffic.clearNear(p.x, p.z, 3);
      s.swap = ctx.spawnCar('pickup', p.x, p.z, p.yaw, { colour: 'carC' });
      s.dov = ctx.actor({ look: 'dov', x: EXCH.x + 15, z: EXCH.z + 4.6, yaw: Math.PI, ghost: true });
      if (!s.swap) { ctx.fail(SW.T('Nobody came')); return; }
      ctx.phase('go');
    },
    step(dt, ctx) {
      const s = ctx.state, v = mine(), ph = ctx.phase(), sw = s.swap;
      if (!ctx.alive(sw)) { ctx.fail(SW.T('The second car is gone')); return; }
      if (ph === 'go') {
        if (heat() > 0) { ctx.objective(SW.T('Lose the Harbor Patrol before you go near Dov'), null, null, 0); return; }
        ctx.objective(v ? SW.T('Pull up outside the Exchange and wait for Dov') : SW.T('Get a car, then pick up Dov outside the Exchange'), EXCH.x, EXCH.z, T.stopR);
        if (v && ctx.at(EXCH.x, EXCH.z, T.stopR) && ctx.speed() < 1) { ctx.phase('board'); ctx.say('Dov', SW.T('That is my lift! Do not go anywhere!')); }
        return;
      }
      if (ph === 'board') {
        ctx.objective(SW.T('Wait for Dov to get in'), EXCH.x, EXCH.z, T.stopR);
        if (!v || !ctx.at(EXCH.x, EXCH.z, T.stopR * 2.2)) { s.gone = (s.gone || 0) + dt; if (s.gone > 6) { ctx.fail(SW.T('You left without Dov')); return; } } else s.gone = 0;
        const d = s.dov;
        if (d && v) { const side = v.width / 2 + 0.6, x = v.pos.x - Math.cos(v.yaw) * side, z = v.pos.z + Math.sin(v.yaw) * side; if (ctx.speed() < 1.5) SW.actors.walkTo(d, x, z, T.run); if (SW.dist2(d.x, d.z, v.pos.x, v.pos.z) > T.boardR * T.boardR) return; }
        else if (d) return;
        if (d) d.hidden = true; s.boarded = true; if (SW.audio && SW.audio.play) SW.audio.play('door', { vol: 0.9 });
        s.t = 0; ctx.phase('swap'); ctx.say('Dov', SW.T('Go, go, go! There is a white Drayman waiting for us. They will be looking for this one.'));
        return;
      }
      if (ph === 'swap') {
        s.t += dt; if (!s.called && s.t > T.callT) { s.called = true; ctx.patrol(2, EXCH.x, EXCH.z); }          // the Exchange has rung them: they comb the streets round it
        if (ctx.inCar(sw)) {
          s.clean = !(SW.heat && SW.heat.seen); if (s.dov) s.dov.hidden = true;
          if (s.clean) { if (SW.heat) SW.heat.clear(); ctx.say('Dov', SW.T('And just like that, we are two people in a truck.')); } else ctx.say('Dov', SW.T('They watched us do that! Drive!'));
          ctx.phase('lose'); return;
        }
        const near = SW.heat && SW.heat.seen; ctx.objective(near ? SW.T('Get out of their sight, then swap cars') : SW.T('Swap to the white Drayman'), s.spot.x, s.spot.z, 5);
        return;
      }
      if (heat() > 0) { ctx.phase('lose'); ctx.objective(SW.T('Lose the Harbor Patrol'), null, null, 0); return; }
      ctx.phase('drop'); const inC = !!v;
      ctx.objective(inC ? SW.T('Drop Dov at Pier 4') : SW.T('Get back in a car'), inC ? PIER.x : sw.pos.x, inC ? PIER.z : sw.pos.z, inC ? T.parkR : 5);
      if (inC && ctx.at(PIER.x, PIER.z, T.parkR) && ctx.speed() < 2) { ctx.say('Dov', SW.T('Tell Nell the debt is settled. And that I am moving to the islands.')); ctx.done(s.clean ? T.swapBonus : 0); }
    },
    on: {
      'player:exit'(ctx, veh) {                                          // Dov hops out too, and makes for the second car
        const s = ctx.state, d = s.dov; if (!d || ctx.phase() !== 'swap' || !s.boarded || SW.dist2(veh.pos.x, veh.pos.z, s.spot.x, s.spot.z) > 35 * 35) return;
        const w = veh.width / 2 + 0.7; d.x = veh.pos.x - Math.cos(veh.yaw) * w; d.z = veh.pos.z + Math.sin(veh.yaw) * w; d.hidden = false; SW.actors.walkTo(d, s.swap.pos.x - Math.cos(s.swap.yaw) * 1.7, s.swap.pos.z + Math.sin(s.swap.yaw) * 1.7, T.run);
      }
    }
  });
})();
