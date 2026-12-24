/* Mission 7: Thunderhead (escorting the jets). Four new Whistler jets are being flown in to Kestrel Field under a line of
   thunderstorms: no guns fitted yet, no fuel to spare, holding one course and one speed. You meet them in the Kestrel
   and bring them home through three attacks, the last with the enemy's own jets in it, and past one or two fighters that wait over the runway. Two of the four must land;
   then you land. The flight keeps a timetable, so the attacks and the checkpoints (after the first and the second)
   are set by the clock. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const RW = { x: 0, z: 0, y: 6, heading: 0.35, len: 1300 };                     // Kestrel Field, as in Hold the Atoll
  const c0 = Math.cos(RW.heading), s0 = Math.sin(RW.heading);
  const LB = (lx, lz, y) => new V3(RW.x + lx * c0 + lz * s0, y || 0, RW.z - lx * s0 + lz * c0);
  const SPEED = 118, H = 430, NAMES = ['Ferry One', 'Ferry Two', 'Ferry Three', 'Ferry Four'];
  // their course: in from the south-east, a dog-leg north round the worst of the storm, then onto the runway's line
  const ROUTE = [new V3(-12000, H, -17750), new V3(-9000, H, -14500), new V3(-9500, H, -8000), LB(0, -6200, 400), LB(0, -2900, 230)];
  const CPS = [0, 52, 86];      // s: the checkpoints, each just before an attack
  const LONG = ROUTE.reduce((s, a, i) => i ? s + a.distanceTo(ROUTE[i - 1]) : 0, 0);      // all of it, in metres: about three minutes
  const along = d => {
    for (let i = 0; i < ROUTE.length - 1; i++) { const a = ROUTE[i], b = ROUTE[i + 1], L = a.distanceTo(b); if (d <= L) return { pos: a.clone().lerp(b, d / L), i: i + 1, dir: b.clone().sub(a).normalize() }; d -= L; }
    const n = ROUTE.length; return { pos: ROUTE[n - 1].clone(), i: n - 1, dir: ROUTE[n - 1].clone().sub(ROUTE[n - 2]).normalize() };
  };
  let field = null;
  IW.missions.register({
    id: 'thunderhead', num: 7, regular: { aiAim: 0.6, aiTurn: 0.58, seek: 0.8, react: 0.4 }, veteran: { aiAim: 0.95, aiTurn: 0.8, hitWing: 0.38, hitYou: 1.3 }, title: 'Thunderhead', kind: 'Escorting the jets', mood: 'storm',
    line: 'Four new jets are coming in under the storm, unarmed. Bring them home.',
    briefing: [
      'We have a jet of our own. Four Whistlers are being flown in to Kestrel Field this afternoon, straight off the supply ships: no guns fitted yet, and just enough fuel to arrive.',
      'A line of thunderstorms lies across their way, so they are coming in underneath it, at four hundred metres, in the rain. They cannot climb, cannot turn and fight, and cannot wait. The enemy has heard them coming.',
      'Meet the ferry flight south-east of the field and stay with it. Their fighters will go for the jets, not for you: keep them off. Expect the enemy\'s own jets before the end. A Wraith is much faster than you, but it has to slow down to shoot.',
      'We need at least two Whistlers on the ground. When they are down, land behind them.'
    ],
    loadout: { bombs: 0, rockets: 4 },
    medals: [
      { text: 'All four jets land', ok: () => IW.units.byTag('ferry').filter(j => j.arrived).length === 4 },
      { text: 'Shoot down a Wraith yourself', ok: (s, M) => !!M.flags.wraith },
      { text: 'Take less than 40 damage', ok: s => s.damage < 40 }
    ],
    build(M) {
      const W = IW.world, U = IW.units;
      W.addIsland({ x: 0, z: 0, r: 1550, h: 95, seed: 5, flats: [{ x: RW.x + 60 * c0, z: RW.z - 60 * s0, hx: 260, hz: 760, rot: RW.heading, y: RW.y, blend: 90 }] });
      W.addIsland({ x: -9800, z: -11500, r: 900, h: 120, seed: 37 });           // the island at the corner of their dog-leg
      W.addIsland({ x: 3800, z: -3300, r: 520, h: 45, seed: 13 });
      field = U.airfield({ x: RW.x, z: RW.z, y: RW.y, heading: RW.heading, len: RW.len, width: 46, team: 'blue', name: 'Kestrel Field' });
      for (const [k, lx, lz] of [['hangar', 135, -260], ['hangar', 135, -150], ['hangar', 135, -40], ['tower', 95, 90], ['fuel', 175, 230], ['barracks', 200, 120], ['aa', -120, -520], ['aa', 150, 520], ['aa', -110, 420], ['flak', -170, 0]]) { const p = LB(lx, lz); M.structure({ kind: k, team: 'blue', pos: p, y: Math.max(RW.y, W.landAt(p.x, p.z)), yaw: RW.heading, tag: 'field' }); }
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units;
      // the flight, wherever the clock says it is by now (a checkpoint restores the clock)
      if (cp) M.time = Math.min(M.time, CPS[cp]);      // (a checkpoint saved when the attacks came further apart: from where it is now, so that none of them is left out)
      const at0 = along(SPEED * M.time), side = new V3().crossVectors(at0.dir, new V3(0, 1, 0)).normalize(), jets = [];
      const SLOT = [[0, 0, 0], [80, 6, -70], [-80, 6, -70], [0, 12, -150]];
      for (let i = 0; i < 4; i++) {
        if (M.killed.has('f' + i)) continue;
        const off = new V3().addScaledVector(side, SLOT[i][0]).addScaledVector(at0.dir, SLOT[i][2]); off.y = SLOT[i][1];
        const j = U.spawnPlane({ kind: 'jet', role: 'ferry', team: 'blue', pos: at0.pos.clone().add(off), dir: at0.dir, speed: SPEED, cruise: SPEED, route: ROUTE.slice(at0.i).map(w => w.clone().add(off)), tag: 'ferry', uid: 'f' + i, name: NAMES[i], hpK: 2.2, tough: M.diff > 1 ? 0.22 : 0.16 });
        j.landOn = field; j.landX = [0, 9, -9, 0][i]; j.parkAt = [72, -150 + i * 34];
        jets.push(j);
      }
      M.ward(jets, 'Ferry flight', 'Two must land');
      const flying = () => jets.filter(j => j.alive && !j.falling && !j.arrived), landed = () => jets.filter(j => j.arrived).length, lost = () => 4 - jets.filter(j => j.alive && !j.falling).length;
      const lead = () => flying()[0] || null;
      const bandits = (n, off, o) => { const l = lead(); if (!l) return; M.bandits(Object.assign({ n, pos: l.pos.clone().add(off), toward: l.pos, tag: 'bandit', hunt: 'ferry' }, o || {})); };
      const at = (t, fn) => { if (M.time < t) M.after(t - M.time, fn); };
      // you: already up, on a weather patrol to the north-west of where they come in
      if (cp === 0) M.airStart(at0.pos.clone().add(new V3(2300, 40, 2500)), new V3(-0.66, 0, -0.75).normalize(), 125);
      else M.airStart(at0.pos.clone().addScaledVector(side, -150).addScaledVector(at0.dir, -260).add(new V3(0, 50, 0)), at0.dir, 122);
      M.wingmen(2);
      for (const j of jets) M.when(() => !j.alive || j.falling, () => {      // (each one lost is told, with what that leaves)
        if (j.arrived || M.finished || M.failed) return; const n = lost(); IW.hud.toast(IW.t(n > 2 ? '{name} is lost.' : n === 2 ? '{name} is lost. Both the others must land.' : '{name} is lost. Two of the other three must land.', { name: IW.t(j.name) }), 4);
      });
      M.obj('meet', 'Meet the ferry flight', { marker: () => flying() });
      M.when(() => lost() > 2, () => M.fail('Three of the four jets are lost. Two had to land.'));      // (also before you have met them)
      const escort = () => {
        M.done('meet');
        M.obj('escort', 'Bring the jets in to Kestrel Field', { count: () => landed() ? landed() + ' landed, ' + flying().length + ' flying' : flying().length + '/4 flying', marker: () => flying() });
        M.when(() => flying().length === 0 && landed() >= 2, () => {
          M.done('escort'); M.say('Kestrel Field', landed() === 4 ? 'All four Whistlers are on the ground. Beautiful work. Bring yourself in.' : landed() + ' Whistlers are on the ground. Bring yourself in, Kestrel.');
          M.obj('land', 'Land at Kestrel Field', { marker: () => field.toWorld(0, RW.y + 30, -RW.len / 2 + 200) });
          M.when(() => P.state === 'rearm' || (P.grounded && P.speed < 3), () => { M.done('land'); M.after(2, () => M.complete()); });
        });
      };
      if (cp) { escort(); M.say('Ferry One', 'Still with you, Kestrel. Field is ' + Math.max(1, Math.round((LONG - SPEED * M.time) / 1000)) + ' kilometres.'); }
      else {
        M.say('Kestrel Field', 'Kestrel flight, the ferry flight is south-east of you, low, four aircraft. Go and get them.');
        M.when(() => flying().some(j => j.pos.distanceTo(P.pos) < 900), () => { escort(); M.say('Ferry One', 'Kestrel, are we glad to see you. No guns, and the fuel is what you would expect. We go straight in.'); });
      }
      // out of reach of them, chasing somebody: the screen says so until you are back
      let lone = 0; const watch = () => { const l = flying(), d = Math.min(...l.map(j => j.pos.distanceTo(P.pos))); lone = l.length && M.isDone('meet') && P.state === 'fly' && d > 2600 ? lone + 0.5 : 0; M.alert = lone > 2 ? 'BACK TO THE JETS' : null; if (l.length) M.after(0.5, watch); else M.alert = null; }; watch();
      M.behind('The jets are far ahead of us, and one of the fighters is coming back for you!');
      at(11, () => { M.say('Hale', 'Bandits, dead ahead, coming down through the rain!'); bandits(M.diff > 1 ? 3 : 2, new V3(3000, 250, 5200)); });
      at(CPS[1], () => M.checkpoint(1));
      at(58, () => { M.say('Ferry Three', 'Fighters behind us! We cannot outrun them at this throttle.'); bandits(M.diff > 1 ? 4 : 3, new V3(-1900, 200, -3400)); });
      at(CPS[2], () => M.checkpoint(2));
      at(92, () => {
        const l = lead(); if (l) IW.weather.strike(l.pos.clone().add(new V3(500, 700, 900)), true, 1.5);
        M.say('Hale', 'Those are not ours. Jets, from the west, and they are fast!');
        bandits(2, new V3(3600, 150, 900), { kind: 'ejet', skill: 1.1 }); bandits(1 + M.diff, l ? l.dir.clone().multiplyScalar(3600).setY(200) : new V3(600, 200, 3600));
      });
      at(128, () => { M.say('Kestrel Field', M.diff > 1 ? 'Fighters over our runway, waiting for the jets! Clear them off before they come in.' : 'A fighter over our runway, waiting for the jets! Clear him off before they come in.'); M.bandits({ n: M.diff > 1 ? 2 : 1, pos: LB(300, -900, 700), toward: LB(0, -6000, 0), tag: 'bandit', hunt: 'ferry', skill: 0.9 }); });
      if (M.diff === 1) at(154, () => { M.say('Kestrel Field', 'One more of them, over the runway! Clear him off as well, the jets are less than a minute out.'); M.bandits({ n: 1, pos: LB(-300, -900, 700), toward: LB(0, -6000, 0), tag: 'bandit', hunt: 'ferry', skill: 0.9 }); });      // (on Veteran both came at 128)
      at(182, () => M.say('Ferry One', 'Field in sight. Gear coming down. Keep them off us a minute longer.'));
    }
  });
})();
