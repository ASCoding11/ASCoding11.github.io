/* Mission 4: Fleet Shield (fleet defence). A grey, rough morning: torpedo bombers skim in low from the east, dive
   bombers come down from the clouds in the west, then both at once. Keep the Resolute afloat. An attack that gets through although you were up costs her
   about a fifth of her hull (units.js, U.newRaid), and the medal goes by the attacks you break up. Checkpoint after each. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  let G = null;
  const through = () => [0, 1, 2].filter(i => IW.mission.flags['through' + i]).length;
  const HIT = 'That\'s the last of them. All three attacks broken up, though a few of them hit us. All aircraft, come aboard.';
  // what the ship says when an attack is over: nothing that the torpedo just gone into her side makes a lie of
  const say = (R, held) => {
    if (held) return !R.hits ? 'Attack beaten off. Radar shows more forming. Rearm if you need to.' : R.dropped * 2 < R.n ? R.hits < 2 ? 'Most of them are down or turned back, but one hit us. More are forming. Rearm if you need to.' : 'Most of them are down or turned back, but some hit us. More are forming. Rearm if you need to.' : R.hits < 2 ? 'Half of them are down or turned back, but one hit us. More are forming. Rearm if you need to.' : 'Half of them are down or turned back, but some hit us. More are forming. Rearm if you need to.';
    return !R.hits ? 'They got through, but every one of them missed. More are forming.' : R.paid >= R.dropped ? 'They got through and hit us, but not one of those is flying home. We are still afloat. More are forming.' : 'They got through and hit us, but we are still afloat. More are forming.';
  };
  const LAST = ['That\'s the last of them, and not one attack got through. All aircraft, come aboard.', 'That\'s the last of them. One attack got through, and we are still afloat. All aircraft, come aboard.', 'That\'s the last of them. Two attacks got through, but we are still afloat. All aircraft, come aboard.', 'That\'s the last of them. Every attack got through, and we are only just afloat. All aircraft, come aboard.'];
  IW.on('torpedoHit', s => { const M = IW.mission; if (G && s === G.carrier && M.def && M.def.id === 'fleetshield') { M.flags.torpHit = 1; M.say('Resolute', 'Torpedo hit! We\'re still making way.'); } });
  IW.missions.register({
    id: 'fleetshield', num: 4, veteran: { aiAim: 0.75, aiTurn: 0.67, dmgTaken: 0.66, hitYou: 2, hitWing: 1 }, title: 'Fleet Shield', kind: 'Fleet defence', mood: 'overcast',
    line: 'Torpedo and dive bombers are coming for the Resolute. Stop them.',
    briefing: [
      'The enemy has found the task force. Their carriers are out of reach, but their aircraft are not, and every one of them wants the Resolute.',
      'Torpedo bombers come in just above the waves and drop about a kilometre out: catch them before they line up. Their torpedoes leave a white trail; the carrier turns slowly.',
      'Dive bombers come in at sixteen hundred metres, then point straight down. Climb to meet them. One that is badly hit turns back, and when the leader turns, the one with the double mark, another goes with him.',
      'Stop half of an attack before it drops, and it is broken up. One that gets through costs the Resolute a fifth of her hull. You can land on her to rearm in between.'
    ],
    loadout: { bombs: 0, rockets: 4 },
    par: 720,
    medals: [
      { text: 'Break up the torpedo attack', ok: (s, M) => M.isDone('wave0') },
      { text: 'Break up the dive bombers', ok: (s, M) => M.isDone('wave1') },
      { text: 'Break up the last attack', ok: (s, M) => M.isDone('wave2') }
    ],
    verdict: () => { const n = through(), left = Math.max(0, Math.round(G.carrier.hp / G.carrier.maxHp * 100)); return { held: n === 3 && 'Fleet Shield: the ship held', say: n === 3 ? 'All three attacks got through. The Resolute is at {p}%.' : n === 2 ? 'Two of the three attacks got through. The Resolute is at {p}%.' : n ? 'One of the three attacks got through. The Resolute is at {p}%.' : left < 100 ? 'All three attacks were broken up. The Resolute is at {p}%.' : 'Not one attack got through. The Resolute is at {p}%.', vars: { p: left } }; },
    again: () => ({ pos: G.carrier.toWorld(0, 800, 1500), dir: G.carrier.dir.clone(), t: 25 }),
    build(M, data) {
      const t = data.time || 0;
      G = M.carrierGroup({ pos: new V3(0, 0, 14 * t), heading: 0, speed: 14, escorts: [[1000, -200], [-1000, -400], [0, 1500]] });
      if (data.carrierHp) G.carrier.hp = data.carrierHp;
      IW.world.addIsland({ x: -9000, z: 6000, r: 900, h: 110, seed: 21 });
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units, cv = G.carrier;
      let wave = cp;
      const at = (a, d, h) => cv.pos.clone().add(new V3(Math.sin(a) * d, h, Math.cos(a) * d));
      const WAVES = [      // (the last one has a fighter more on Regular, and a little less skill in all of them: a scripted pilot who aims like a person had won 13 of 16 without him, and 8 with him as good as the rest)
        () => go([{ role: 'torpedo', kind: 'torpedo', n: 4, a: -1.35, alt: 500, d: 9500 }], 2, 'Torpedo bombers, low on the water, bearing 080!'),
        () => go([{ role: 'dive', kind: 'dive', n: 4, a: 1.6, alt: 1600, d: 11500 }], 3, 'Dive bombers high in the west, coming out of the clouds!'),
        () => go([{ role: 'torpedo', kind: 'torpedo', n: 3, a: -2.4, alt: 500, d: 10500 }, { role: 'dive', kind: 'dive', n: 3, a: 0.6, alt: 1600, d: 11500 }], M.diff === 1 ? 5 : 4, 'Two groups: torpedoes from the south-east, dive bombers from the north-west!', M.diff === 1 ? 0.9 : 1)
      ];
      function go(groups, esc, call, skill) {
        const tag = 'w' + wave, R = U.newRaid(); if (M.diff > 1) R.gun = 1;      // (their gunners made this one hard on Veteran, and still do)
        groups.forEach((g, gi) => { const p = at(g.a, g.d, g.alt); U.raid({ pos: p, dir: cv.pos.clone().sub(p).setY(0).normalize(), count: g.n, kind: g.kind, role: g.role, alt: g.alt, target: cv, tag, escort: gi === 0 ? esc : 1, skill, escortTag: tag, wave, raid: R }); });
        M.say('Resolute', call);
        const left = () => R.coming().length;
        M.obj('wave' + wave, 'Stop attack ' + (wave + 1) + ' of 3', { count: () => !left() && R.falling() ? (IW.combat.torps.length ? 'torpedoes running' : 'bombs falling') : left() + (left() === 1 ? ' bomber' : ' bombers'), marker: R.coming });
        M.when(() => !left() && !R.falling(), () => {
          const held = R.stopped(); R.end();
          if (held) M.done('wave' + wave); else { M.lose('wave' + wave); M.flags['through' + wave] = 1; } if (R.hits) M.flags.hit = 1; wave++;
          if (wave >= 3) { M.say('Resolute', !through() && M.flags.hit ? HIT : LAST[through()]); M.obj('land', 'Land on the Resolute', { marker: () => cv.toWorld(0, cv.deckY + 20, -60) }); M.when(() => P.state === 'rearm', () => { M.done('land'); M.after(2, () => M.complete()); }); return; }
          if (held || R.fought) M.checkpoint(wave, { carrierHp: cv.hp });      // (no place to begin again from: a ship bombed while you were elsewhere)
          M.say('Resolute', say(R, held));
          M.lull(12, 34, WAVES[wave]); M.after(3, spy);
        });
      }
      // while the next attack is forming, one of theirs goes round the ship and counts (M.scout): two and a half kilometres or so from you, and as far over to the side the next lot
      // will come from as that allows, so that whoever goes for him is where he is wanted next
      const FROM = [[], [1.6], [-2.4, 0.6]];
      function spy() {
        const raid = () => U.byTag('w' + wave).filter(b => b.raid); if (raid().length) return; let pos = null, best = 1e9;
        for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, p = at(a, 3000, 650), d = p.distanceTo(P.pos), v = Math.min(...FROM[wave].map(f => Math.abs(IW.wrapPi(a - 0.4 - f)))) * 1000 + Math.max(0, d - 2900, 2300 - d) * 3; if (v < best) { best = v; pos = p; } }
        M.scout({ pos, home: cv.pos, ring: 3000, speed: 72, who: 'Resolute', say: 'One of them has stayed behind: a scout, circling us to guide in the next lot. Get him if you can.', over: () => raid().some(b => b.role !== 'fighter' && b.pos.distanceTo(cv.pos) < 5000), R: () => (raid()[0] || {}).raid });
      }
      if (cp === 0) { M.launch(G.deck); M.wingmen(2); M.obj('takeoff', 'Launch', {}); M.say('Resolute', 'Launch all fighters! Bogeys on radar to the east.'); M.when(() => !P.grounded && P.pos.y > 50, () => M.done('takeoff')); M.after(4, WAVES[0]); }
      else { M.airStart(cv.toWorld(0, 800, 1500), cv.dir.clone(), 125); M.wingmen(2); for (let i = 0; i < cp; i++) { M.obj('wave' + i, 'Stop attack ' + (i + 1) + ' of 3', {}); M[M.flags['through' + i] ? 'lose' : 'done']('wave' + i); } M.after(10, WAVES[cp]); }
      M.obj('cv', 'Keep the Resolute afloat', { count: () => Math.max(0, Math.round(cv.hp / cv.maxHp * 100)) + '%', marker: null }); M.site = { title: 'Resolute', short: 'Ship', left: () => Math.max(0, cv.hp / cv.maxHp), floor: 0, parts: [] };
      M.when(() => !cv.alive, () => M.fail('The Resolute was sunk.'));
    }
  });
})();
