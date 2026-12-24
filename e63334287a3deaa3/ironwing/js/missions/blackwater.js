/* Mission 6: Black Water (night strike). The enemy's last two fleet tankers run without lights, north of the Resolute,
   with two destroyers. Launch by moonlight, find them, sink both: a tanker burns on the water long after she is
   gone, and the fire brings their night fighters. Land to rearm if you need to. Checkpoint when the first tanker
   goes down. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const C0 = new V3(3200, 0, 10800), FH = 2.6, FS = 6;      // where the convoy starts, its heading (south-south-west) and speed
  const FD = new V3(Math.sin(FH), 0, Math.cos(FH)), FSIDE = new V3(Math.cos(FH), 0, -Math.sin(FH));
  const at = t => C0.clone().addScaledVector(FD, FS * t);
  let G = null;
  IW.missions.register({
    id: 'blackwater', num: 6, strike: true, regular: { aiAim: 0.77, aiTurn: 0.69, seek: 0.4, aaAim: 0.62, hitYou: 1.6, dmgTaken: 0.66 }, veteran: { dmgTaken: 0.7, hitYou: 1.85 }, title: 'Black Water', kind: 'Night strike', mood: 'night',
    line: 'Two tankers, running dark. Find them by moonlight and sink them.',
    briefing: [
      'The aircraft that cut through us over Kalder Reef were jets, and jets drink fuel. The enemy has two fleet tankers left to carry it, and tonight they are at sea, seven kilometres north of us, with two destroyers and no lights.',
      'You launch by moonlight with two bombs and eight rockets. A tanker is a big, slow, soft target, but she takes more than one hit: put a bomb into her and finish her with rockets, or come back for more.',
      'Their gunners will see your exhaust before you see them: the tracer will show you where the ships are. Once the first tanker is burning, the whole sea will be lit, and their night fighters will come to the fire.',
      IW.byTouch('The Resolute will show her deck lights for you when you come home. Hold L and the landing officer will bring you in.',
        'The Resolute will show her deck lights for you when you come home. Hold Land and the landing officer will bring you in.')
    ],
    loadout: { bombs: 2, rockets: 8 },
    par: 540,
    medals: [
      { text: 'Sink a destroyer too', ok: (s, M) => M.isDone('dd') },
      { text: 'Bring both wingmen home', ok: s => s.wingLost === 0 },
      { text: 'Finish in under 4 minutes', ok: s => s.time < 240 }
    ],
    again: () => ({ pos: at(0).add(new V3(-600, 700, -5200)), dir: new V3(0.1, 0, 1).normalize(), t: 30 }),
    build(M, data) {
      const t = data.time || 0, c = at(t);
      G = M.carrierGroup({ pos: new V3(0, 0, 4800 + 4 * t), heading: 0, speed: 4 });
      M.ship({ kind: 'tanker', team: 'red', pos: c, heading: FH, speed: FS, tag: 'tanker', uid: 't1', name: 'tanker' });
      M.ship({ kind: 'tanker', team: 'red', pos: c.clone().addScaledVector(FD, -520).addScaledVector(FSIDE, 120), heading: FH, speed: FS, tag: 'tanker', uid: 't2', name: 'tanker' });
      M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(FSIDE, 650).addScaledVector(FD, 150), heading: FH, speed: FS, zigzag: 44, tag: 'dd', uid: 'd1' });
      M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(FSIDE, -620).addScaledVector(FD, -350), heading: FH, speed: FS, zigzag: 39, tag: 'dd', uid: 'd2' });
      IW.world.addIsland({ x: 7600, z: 6200, r: 800, h: 90, seed: 29 });
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units;
      const convoy = () => U.byTag('tanker').find(s => s.alive) || U.byTag('dd').find(s => s.alive);
      const night = (n, off, skill) => { const c = convoy(); const pos = (c ? c.pos : at(M.time)).clone().add(off); M.bandits({ n, pos, toward: P.pos, tag: 'cap', skill: skill || 1 }); };
      if (cp === 0) { M.launch(G.deck); M.wingmen(2); }
      else { M.airStart(at(M.time).add(new V3(-600, 700, -4600)), new V3(0.1, 0, 1).normalize(), 130); M.wingmen(2); }
      M.obj('takeoff', 'Take off', {}); if (cp) M.done('takeoff');
      M.say('Strike lead', cp ? 'One tanker is burning. The other is trying to slip away in the dark. Go and find her.' : 'Kestrel flight, launch. Convoy bears north-north-west, seven kilometres. Watch for their tracer.');
      const jobs = () => {
        M.obj('tankers', 'Sink both tankers', { count: () => (2 - U.alive('tanker')) + '/2', marker: () => U.byTag('tanker').filter(s => s.alive) });
        M.obj('dd', 'Sink a destroyer', { optional: true, marker: () => U.byTag('dd').filter(s => s.alive) });
        M.when(() => U.alive('dd') < 2, () => { M.done('dd'); M.say('Strike lead', 'Destroyer going under. That one was not on the list, but we will take it.'); });
        if (!cp) M.when(() => U.alive('tanker') === 1, () => { M.say('Strike lead', 'She\'s burning! Look at that. You can read by it.'); M.checkpoint(1); });
        M.when(() => U.alive('tanker') === 0, () => {
          M.done('tankers'); M.say('Resolute', 'Both tankers confirmed. Their jets fly on what is left in their tanks. Come home, Kestrel: the deck lights are on.');
          M.obj('land', 'Land on the Resolute', { marker: () => G.carrier.toWorld(0, G.carrier.deckY + 20, -60) });
          M.when(() => P.state === 'rearm' && U.alive('tanker') === 0, () => { M.done('land'); M.after(2.5, () => M.complete()); });
        });
      };
      if (cp) jobs(); else M.when(() => !P.grounded && P.pos.y > 50, () => { M.done('takeoff'); jobs(); });
      // two night fighters over the convoy from the start; more come to the fire
      M.when(() => { const c = convoy(); return c && P.pos.distanceTo(c.pos) < 6000; }, () => { M.say('Hale', 'Tracer, dead ahead. That is them. Night fighters above, two of them.'); night(2, new V3(300, 900, 500)); });
      M.when(() => U.alive('tanker') < 2, () => M.after(cp ? 12 : M.diff === 1 ? 20 : 28, () => { M.say('Resolute', 'Radar has fighters coming to the fire from the north-east.'); night(M.diff > 0 ? 4 : 3, new V3(-5200, 1100, 4200), M.diff === 1 ? 0.95 : 1.1); }));
      M.when(() => !G.carrier.alive, () => M.fail('The Resolute was sunk.'));
    }
  });
})();
