/* Mission 2: Hold the Atoll (base defence). Scramble from Kestrel Field and break up three raids before they flatten
   the base: level bombers, then dive bombers, then a big mixed raid from a new direction. While the first is on its way a scout circles the
   field: shot down in time, that raid has nobody to guide it and hits less. A raid that gets through although you were up costs about a fifth of
   the field (units.js, U.newRaid), so all three leave it standing at 37%; the medal goes by the raids you break up, and there is a bronze as well for
   a field that is 70% whole at the end. Land on the runway to rearm. The base is lost if its integrity drops under 35%. Checkpoint after each raid.
   How high and how far out the raids start (RAIDS) is set by what a Kestrel can do: from the runway she is at 1,000 metres after about 90 seconds,
   at 1,900 after 135. The first raid used to come in at 1,900 and drop after 87: nobody could have reached it. On Recruit and Regular it is three
   bombers, and two kilometres further out (25 s); on Veteran four at twelve kilometres. How well Regular's fighters aim here (`regular`)
   was set with a scripted pilot who aims like a person: with 0.74, as in later missions, he held the field in 11 flights of 20, with 0.73 in 18 of 24,
   with 0.72 in 32 of 38. Then one fighter of each raid began to come ahead of it, alone, and it is 0.77 for that: 33 of 40.
   Chance plays a large part in each of those, so go by twenty flights or more. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const RW = { x: 0, z: 0, y: 6, heading: 0.35, len: 1300 };
  const c = Math.cos(RW.heading), s = Math.sin(RW.heading);
  const L = (lx, lz) => new V3(RW.x + lx * c + lz * s, 0, RW.z - lx * s + lz * c);   // a point beside the runway
  const BASE = [
    ['hangar', 135, -260, 'h1'], ['hangar', 135, -150, 'h2'], ['hangar', 135, -40, 'h3'], ['tower', 95, 90, 'tw'],
    ['fuel', 175, 230, 'f1'], ['fuel', 175, 300, 'f2'], ['barracks', 200, 120, 'b1'], ['barracks', 200, -380, 'b2']
  ];
  const DEF = [['aa', -120, -520], ['aa', 150, 520], ['aa', -110, 420], ['aa', 230, -520], ['flak', -170, 0], ['flak', 260, 420]];
  const FIRST = { n: 3, dist: 14100, call: 'Raid 1 inbound, bearing {b}: three bombers, fourteen kilometres out, at a thousand metres.' };      // the first raid on Recruit and Regular
  const RAIDS = [      // (esc: its escorts, one fewer on Recruit; on Veteran the second and the third bring one more)
    [{ role: 'bomber', n: 4, from: 0.75, dist: 12000, alt: 1000, esc: 2, call: 'Raid 1 inbound, bearing {b}: bombers, twelve kilometres out, at a thousand metres.' }],
    [{ role: 'dive', n: 4, from: 1.05, dist: 11500, alt: 1400, esc: 2, call: 'Raid 2 inbound, bearing {b}: dive bombers, eleven kilometres out, at fourteen hundred metres.' }],
    [{ role: 'bomber', n: 4, from: -2.3, dist: 12000, alt: 1100, esc: 3, call: 'Raid 3 inbound, bearing {b}: bombers and dive bombers together, twelve kilometres out.' }, { role: 'dive', n: 3, from: -2.0, dist: 11500, alt: 1400, esc: 0 }]
  ];
  // what the field says when a raid is over, from what really happened: bombs that hit, bombers that paid for it
  const say = (R, held) => {
    if (held) return !R.hits ? 'Raid broken up. Next one is forming: land and rearm if you need it.' : 'Raid broken up, though a few bombs hit us. Next one is forming: land and rearm if you need it.';
    return !R.hits ? 'They got through, but their bombs fell wide. The next raid is forming.' : R.paid >= R.dropped ? 'Their bombs fell on us, but not one of those bombers is flying home. The next raid is forming.' : R.paid ? 'They got through and bombed us, and you made them pay for it. We are still standing. The next raid is forming.' : 'They got through and bombed us, but we are still standing. The next raid is forming.';
  };
  const THROUGH = ['Radar\'s clear. Not one raid got through. Bring it in.', 'Radar\'s clear. One raid got through, and the field held. Bring it in.', 'Radar\'s clear. Two raids got through, but the field held. Bring it in.', 'Radar\'s clear. All three raids got through, but the field held. Bring it in.'];
  const last = () => { const n = through(); return n === 3 && integrity() < 0.5 ? 'Radar\'s clear. All three raids got through. The field held, only just. Bring it in.' : !n && IW.mission.flags.hit ? 'Radar\'s clear. You broke up all three raids. Bring it in.' : THROUGH[n]; };
  const through = () => [0, 1, 2].filter(i => IW.mission.flags['through' + i]).length;
  let deck = null;
  const integrity = IW.kestrelLeft = () => { const b = IW.units.byTag('base'); let hp = 0, mx = 0; for (const e of b) { hp += Math.max(0, e.hp); mx += e.maxHp; } return mx ? hp / mx : 1; };
  // Kestrel Field as it stands: the island with its runway, the buildings (tag base) and its guns. The daily sortie uses it too (daily.js)
  const field = IW.kestrelField = function (M) {
    const W = IW.world, U = IW.units;
    W.addIsland({ x: 0, z: 0, r: 1550, h: 95, seed: 5, flats: [{ x: RW.x + 60 * c, z: RW.z - 60 * s, hx: 260, hz: 760, rot: RW.heading, y: RW.y, blend: 90 }] });
    W.addIsland({ x: -4200, z: 2600, r: 700, h: 60, seed: 8 });
    W.addIsland({ x: 3800, z: -3300, r: 520, h: 45, seed: 13 });
    const deck = U.airfield({ x: RW.x, z: RW.z, y: RW.y, heading: RW.heading, len: RW.len, width: 46, team: 'blue', name: 'Kestrel Field' });
    for (const [k, lx, lz, uid] of BASE) { const p = L(lx, lz); M.structure({ kind: k, team: 'blue', pos: p, y: RW.y, yaw: RW.heading, tag: 'base', uid }); }
    for (const [k, lx, lz] of DEF) { const p = L(lx, lz); M.structure({ kind: k, team: 'blue', pos: p, y: Math.max(RW.y, W.landAt(p.x, p.z)), tag: 'def' }); }
    return deck;
  };
  IW.missions.register({
    id: 'atoll', num: 2, regular: { aiAim: 0.77 }, title: 'Hold the Atoll', kind: 'Base defence', mood: 'noon',
    line: 'Three raids are coming for Kestrel Field. Break them up.',
    briefing: [
      'Kestrel Field is the only airstrip between the enemy and our fleet anchorage. Radar has a raid forming to the north-west, and it will not be the last.',
      'You scramble from the field with two wingmen. Climb straight at the bombers: they hold their course, and one that is badly hit turns back. Go for the leader first, the one with the double mark. When he turns, another gives up with him. Hit one yourself, and your wingmen go for the rest.',
      'Stop half of a raid before it drops, and it is broken up. One that gets through costs us a fifth of the field. Under a third of its strength, we lose it. Break up one raid, or save 70% of the field, and there is a medal in it.',
      'Land back on the runway at any time to refuel, rearm and patch up.'
    ],
    loadout: { bombs: 0, rockets: 4 },
    par: 540,
    medals: [
      { text: 'Break up the first raid', ok: (s, M) => M.isDone('wave0') },
      { text: 'Break up the second raid', ok: (s, M) => M.isDone('wave1') },
      { text: 'Break up the third raid', ok: (s, M) => M.isDone('wave2') }
    ],
    plus: { text: 'Or save 70% of the field: a bronze', ok: () => integrity() >= 0.7 },
    again: () => ({ pos: deck.toWorld(0, 700, 600), dir: new V3(Math.sin(RAIDS[0][0].from), 0, Math.cos(RAIDS[0][0].from)), t: 40 }),
    // what the results say beside the medal
    verdict: () => { const n = through(), left = Math.round(integrity() * 100); return { held: n === 3 && 'Hold the Atoll: the field held', say: n === 3 ? 'All three raids got through. The field is at {p}%.' : n === 2 ? 'Two of the three raids got through. The field is at {p}%.' : n ? 'One of the three raids got through. The field is at {p}%.' : left < 100 ? 'All three raids were broken up. The field is at {p}%.' : 'Not one raid got through. The field is at {p}%.', vars: { p: left } }; },
    build(M, data) {
      deck = field(M); const U = IW.units;
      if (data.base) for (const e of U.byTag('base')) if (e.alive && data.base[e.uid] > 0) e.hp = Math.min(e.maxHp, data.base[e.uid]);      // (what the raids before the checkpoint left of each building)
      // a few parked aircraft and a picket destroyer off the reef
      U.spawnShip({ kind: 'destroyer', team: 'blue', pos: new V3(2400, 0, 2000), heading: 1.2, speed: 4, zigzag: 60, tag: 'picket' });
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units;
      let wave = cp, told = false;
      function raid(groups) {
        const targets = U.byTag('base').filter(e => e.alive), tag = 'w' + wave, R = U.newRaid(); let nth = 0;
        if (!wave && M.diff < 2) groups = [Object.assign({}, groups[0], FIRST)];
        for (const g of groups) {
          const a = g.from, pos = new V3(Math.sin(a) * g.dist, g.alt, Math.cos(a) * g.dist);
          // a flight goes for one thing at a time: level bombers all for the same hangar, dive bombers for the fuel and then the tower
          const pref = targets.filter(e => g.role === 'dive' ? e.kind === 'fuel' || e.kind === 'tower' : e.kind === 'hangar').sort((x, y) => (x.kind === 'tower') - (y.kind === 'tower')), L = pref.length ? pref : targets, pick = i => L[g.role === 'dive' ? (i + 1 >> 1) % L.length : 0];
          const esc = g.esc && g.esc + (M.diff < 1 ? -1 : M.diff > 1 && wave ? 1 : 0);
          const r = U.raid({ pos, dir: new V3(-Math.sin(a), 0, -Math.cos(a)), count: g.n, kind: g.role, role: g.role, alt: g.alt, target: pick(0), tag, escort: esc && esc - (wave > 1 && M.diff === 1 ? 0 : 1), escortTag: tag, wave, raid: R });
          r.planes.forEach((p, i) => { p.target = pick(i); p.among = targets; p.nth = nth++; });
          /* the last of the escorts flies ahead of the rest to meet you: a raid takes more than a minute to come, and nobody was near all that time. After the first raid he
             has a good start if you are in the air and fit to fight (lead: about half way through the wait, the third raid being the longest); if not, he sets out with the others.
             On Regular he comes on top of the third raid's escort: met one after the other the fighters were too easy (16 of 16 held; with him, 33 of 40) */
          if (!esc) continue; const at = pos.clone().add(new V3(0, 300, 0)), v = at.clone().sub(P.pos), d = v.length(), lead = wave > 1 ? 8000 : 5500; if (wave && M.fit() && d > lead) at.copy(P.pos).addScaledVector(v, lead / d).setY(Math.max(500, at.y));
          const e = U.spawnPlane({ kind: 'raider', role: 'fighter', team: 'red', pos: at, dir: P.pos.clone().sub(at).setY(0).normalize(), escort: r.planes[0], slotH: esc * 40 - 40, tag, wave, raid: R }); e.sent = P;
          if (!told) M.after(5, () => M.when(() => told || !e.alive || e.pos.distanceTo(P.pos) < 5200 && !P.grounded, () => { if (e.alive && !told) { told = true; M.say('Hale', 'One of their fighters is flying ahead of the raid. He is coming straight for you!'); } }));      // (once, and after Radar's call)
        }
        const bearing = Math.round(((-groups[0].from / IW.deg) % 360 + 360) % 360);   // a compass bearing: +X is west, so the angle runs the other way
        M.say('Radar', groups[0].call.replace('{b}', String(bearing).padStart(3, '0')));
        const left = () => R.coming().length;
        M.obj('wave' + wave, 'Stop raid ' + (wave + 1) + ' of 3', { count: () => !left() && R.falling() ? 'bombs falling' : left() + (left() === 1 ? ' bomber' : ' bombers'), marker: R.coming });
        // nothing left to guard: the escorts turn for home, so there is time to land before the next raid
        M.when(() => !left(), () => { for (const e of U.byTag(tag)) if (e.alive && e.role === 'fighter') e.quit = e.pos.clone().setY(0).normalize(); });
        // over once none is on the way in and the last bomb is down: only then is it known whether it was stopped
        M.when(() => !left() && !R.falling(), () => {
          const held = R.stopped(); R.end();
          if (held) M.done('wave' + wave); else { M.lose('wave' + wave); M.flags['through' + wave] = 1; } if (R.hits) M.flags.hit = 1; wave++;
          if (wave >= 3) { if (!held && R.hits && R.paid >= R.dropped) { M.say('Kestrel Field', 'Their bombs fell on us, but not one of those bombers is flying home.'); M.after(6, () => M.say('Kestrel Field', last())); } else M.say('Kestrel Field', last()); M.obj('land', 'Land at Kestrel Field', { marker: () => deck.toWorld(0, RW.y + 30, -RW.len / 2 + 200) }); M.when(() => M.flew && (P.state === 'rearm' || P.grounded && P.speed < 3), () => { M.done('land'); M.after(2, () => M.complete()); }); return; }
          if (held || R.fought) M.checkpoint(wave, { wave, base: Object.fromEntries(U.byTag('base').map(e => [e.uid, Math.round(Math.max(0, e.hp))])) });      // (no place to begin again from: a field bombed while you were elsewhere)
          M.say('Kestrel Field', say(R, held));
          M.lull(12, 34, () => raid(RAIDS[wave]));
        });
      }
      // a scout (mission.js) for the minute before the first raid is near
      const scout = () => M.scout({ pos: deck.toWorld(-1750, 560, 500), dir: deck.dirToWorld(new V3(0, 0, 1)), home: new V3(RW.x, 0, RW.z), ring: 1800, who: 'Kestrel Field', say: 'That one circling us is their scout, here to guide them in. Get him before they come.', when: () => !P.grounded && P.pos.y > 40,
        over: () => wave > 0 || U.byTag('w0').some(b => b.role !== 'fighter' && Math.hypot(b.pos.x, b.pos.z) < 5000), R: () => (U.byTag('w0').find(b => b.raid) || {}).raid });
      if (cp === 0) { M.launch(deck); M.wingmen(2); M.obj('takeoff', 'Scramble from Kestrel Field', {}); M.say('Kestrel Field', 'Scramble, scramble! Get off the ground.'); M.when(() => !P.grounded && P.pos.y > 40, () => M.done('takeoff')); M.after(6, () => raid(RAIDS[0])); scout(); }
      else { M.airStart(deck.toWorld(0, 900, 600), deck.dirToWorld(new V3(0, 0, 1)), 125); M.wingmen(2); for (let i = 0; i < cp; i++) { M.obj('wave' + i, 'Stop raid ' + (i + 1) + ' of 3', {}); M[M.flags['through' + i] ? 'lose' : 'done']('wave' + i); } M.after(12, () => raid(RAIDS[cp])); }
      M.obj('base', 'Keep the base standing', { count: () => Math.round(integrity() * 100) + '%', marker: null }); M.site = { title: 'Kestrel Field', short: 'Field', left: integrity, floor: 0.35, parts: U.byTag('base') };
      M.when(() => integrity() < 0.35, () => M.fail('Kestrel Field was flattened.'));
    }
  });
})();
