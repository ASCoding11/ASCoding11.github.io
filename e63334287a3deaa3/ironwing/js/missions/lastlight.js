/* Mission 9: Last Light (the finale, flown in the Whistler jet). With Skarn's radar dark, everything flies at the enemy
   carrier Hadrun before the sun is gone: six Herons to bomb her, your jets ahead of them to clear her fighters,
   Wraiths among them. Then sink her, with the Herons' bombs and your own, and bring it home to the Resolute. A
   second wave of bombers comes if the first is not enough. Checkpoints when her fighters are cleared and when she
   is half sunk. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const H0 = new V3(-2600, 0, 12800), HH = 1.25, HS = 9;                         // the Hadrun: where she starts, her heading (west by north), speed
  const HD = new V3(Math.sin(HH), 0, Math.cos(HH)), HSIDE = new V3(Math.cos(HH), 0, -Math.sin(HH));
  const hadAt = t => H0.clone().addScaledVector(HD, HS * t);
  const HOME = new V3(0, 900, -4000), ALT = 950, NAMES = ['Heron One', 'Heron Two', 'Heron Three', 'Heron Four', 'Heron Five', 'Heron Six'], SECOND = ['Heron Seven', 'Heron Eight', 'Heron Nine', 'Heron Ten'];
  let G = null, had = null;
  IW.missions.register({
    id: 'lastlight', num: 9, strike: true, regular: Object.assign({}, IW.GENTLE, { dmgTaken: 0.6, aaAim: 0.52 }), veteran: { aiAim: 0.63, aiTurn: 0.61, aaAim: 0.61, dmgTaken: 0.66, hitYou: 2, hitWing: 0.9 }, title: 'Last Light', kind: 'Fleet strike', mood: 'dusk', aircraft: 'jet',
    line: 'The Hadrun is in the open and the sun is going down. Sink her.',
    briefing: [
      'Skarn is dark and the Hadrun has run for open water. She is thirteen kilometres north of us, steaming west into the sunset with a cruiser and three destroyers. Tonight she is in reach. Tomorrow she will not be.',
      'Six Herons are already on their way to bomb her. They are slow, and her fighters will be waiting: Wraiths, and whatever else she can still fly. Take your Whistlers in ahead of the bombers and clear the sky over her.',
      'Then she has to sink. The Herons\' bombs will hurt her; your two bombs and eight rockets will hurt her more. If the first wave is not enough, a second is fuelling at Kestrel Field. The Resolute will rearm you if you land.',
      'When she is gone, come home. The deck lights will be on for you.'
    ],
    loadout: { bombs: 2, rockets: 8 },
    par: 540,
    medals: [
      { text: 'Four Herons of the first wave come home', ok: () => IW.units.byTag('heron').filter(h => h.alive).length >= 4 },
      { text: 'Sink the cruiser too', ok: (s, M) => M.isDone('ca') },
      { text: 'Finish in under 9 minutes', ok: s => s.time < 540 }
    ],
    step(M) {      // a Heron whose run was spoiled goes round again while she floats
      if (!had || !had.alive) return;
      for (const h of IW.units.planes) if ((h.tag === 'heron' || h.tag === 'heron2') && h.alive && !h.falling && h.payload > 0 && h.st === 'egress') { h.target = had; h.st = 'cruise'; }
    },
    build(M, data) {
      const t = data.time || 0, c = hadAt(t);
      G = M.carrierGroup({ pos: new V3(0, 0, 10 * t), heading: 0, speed: 10 });
      had = M.ship({ kind: 'carrier', team: 'red', pos: c, heading: HH, speed: HS, tag: 'hadrun', uid: 'cv', name: 'Hadrun', turn: 0, hp: 2600 });
      if (had && data.hadrunHp) had.hp = data.hadrunHp;
      M.ship({ kind: 'cruiser', team: 'red', pos: c.clone().addScaledVector(HD, 950), heading: HH, speed: HS, tag: 'ca', uid: 'ca', zigzag: 47 });
      M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(HSIDE, 800).addScaledVector(HD, 150), heading: HH, speed: HS, tag: 'dd', uid: 'd1', zigzag: 41 });
      M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(HSIDE, -800).addScaledVector(HD, -100), heading: HH, speed: HS, tag: 'dd', uid: 'd2', zigzag: 38 });
      M.ship({ kind: 'destroyer', team: 'red', pos: c.clone().addScaledVector(HD, -1000), heading: HH, speed: HS, tag: 'dd', uid: 'd3', zigzag: 44 });
      IW.world.addIsland({ x: -9500, z: 17500, r: 1500, h: 420, seed: 53, type: 'range', snow: 520 });   // the last of Skarn's skerries, far to the north-east
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units, now = hadAt(M.time);
      const toHad = at => new V3(now.x - at.x, 0, now.z - at.z).normalize();
      // a vic of Herons going for the Hadrun: 'in' has its bombs, 'out' has dropped
      const wave = (n, tag, uid, at, state, names) => {
        const dir = state === 'out' ? new V3(0, 0, -1) : toHad(at), side = new V3().crossVectors(dir, new V3(0, 1, 0)).normalize(), out = [];
        for (let i = 0; i < n; i++) {
          if (M.killed.has(uid + i)) continue;
          const row = Math.ceil(i / 2), s = i === 0 ? 0 : (i % 2 ? 1 : -1), p = at.clone().addScaledVector(side, s * row * 85).addScaledVector(dir, -row * 75); p.y += row * 14;
          const h = U.spawnPlane({ kind: 'heron', role: 'bomber', team: 'blue', pos: p, dir, target: had, alt: ALT, tag, uid: uid + i, name: names[i], hpK: 1.5, tough: 0.4 });
          h.exit = HOME; if (state === 'out') { h.payload = 0; h.st = 'egress'; h.stT = 20; }
          out.push(h);
        }
        return out;
      };
      let herons;
      if (cp >= 2) { herons = wave(6, 'heron', 'h', now.clone().add(new V3(600, ALT, -2600)), 'out', NAMES); M.airStart(now.clone().add(new V3(900, 700, -3400)), toHad(now.clone().add(new V3(900, 0, -3400))), 200); }
      else if (cp === 1) { const at = now.clone().add(new V3(500, ALT, -4800)); herons = wave(6, 'heron', 'h', at, 'in', NAMES); M.airStart(now.clone().add(new V3(-400, 800, -3000)), toHad(now.clone().add(new V3(-400, 0, -3000))), 200); }
      else { const at = new V3(-500, ALT, 1500); herons = wave(6, 'heron', 'h', at, 'in', NAMES); M.airStart(new V3(-700, 1000, 3700), toHad(new V3(-700, 0, 3700)), 200); }
      M.wingmen(2);
      M.ward(herons, 'Herons');
      const live = L => L.filter(h => h.alive && !h.falling), loaded = L => live(L).filter(h => h.payload > 0).length;
      const cap = (n, kind, off, tag) => M.bandits({ n, kind, pos: had.pos.clone().add(off), toward: P.pos, tag: tag || 'cap', home: had.pos, skill: kind === 'ejet' ? 1.1 : 1 });
      const pct = () => Math.max(0, Math.round(had.hp / had.maxHp * 100));
      const sink = () => {
        M.obj('hadrun', 'Sink the Hadrun', { count: () => pct() + '% afloat', marker: () => had.alive ? [had] : null });
        M.obj('ca', 'Sink the cruiser', { optional: true, marker: () => U.byTag('ca').filter(s => s.alive) });
        if (!U.byTag('ca').length) M.done('ca'); else M.when(() => U.alive('ca') === 0, () => { M.done('ca'); M.say('Hale', 'The cruiser is going over!'); });
        // she scrambles what she has left the first time she is hit
        M.when(() => had.alive && had.hp < had.maxHp - 60 && !M.flags.scramble, () => { M.flags.scramble = 1; M.say('Hale', 'She is launching! Two more Wraiths off her deck!'); M.bandits({ n: 2, kind: 'ejet', pos: had.toWorld(0, had.deckY + 60, 160), dir: had.dir, tag: 'cap2', home: had.pos, skill: 1.1 }); });
        if (cp < 2) M.when(() => had.alive && had.hp < had.maxHp * 0.5, () => { M.say('Heron One', 'She is burning from end to end and still under way. Hit her again!'); M.checkpoint(2, { hadrunHp: had.hp }); });
        // the first wave spent and she still floats: the second wave comes
        M.when(() => loaded(herons) === 0 && had.alive && !M.flags.second, () => {
          M.flags.second = 1;
          M.after(cp >= 2 ? 15 : 40, () => { if (!had.alive) return; M.say('Resolute', 'Second wave is eight kilometres out: four more Herons. Keep her fighters off them.'); const w2 = wave(4, 'heron2', 'g', had.pos.clone().add(new V3(700, ALT, -8000)), 'in', SECOND); M.ward(live(herons).concat(w2), 'Herons'); });
        });
        M.when(() => !had.alive, () => {
          M.done('hadrun'); M.alert = null;
          M.say('Resolute', 'Hadrun is going down. All aircraft: she is going down! Come home, Whistler. The deck lights are on.');
          M.obj('land', 'Land on the Resolute', { marker: () => G.carrier.toWorld(0, G.carrier.deckY + 20, -60) });
          M.when(() => P.state === 'rearm' && !had.alive, () => { M.done('land'); M.after(2.5, () => M.complete()); });
        });
      };
      M.obj('cap', 'Clear the fighters over the Hadrun', { count: () => U.alive('cap') + ' left', marker: () => U.byTag('cap').filter(e => e.alive) });
      if (cp >= 1) { M.done('cap'); M.say('Heron One', cp >= 2 ? 'She is hurt. Finish her, Whistler.' : 'Sky is clear. Herons are running in.'); if (cp >= 2) M.flags.scramble = 1; }
      else {
        cap(3, 'ejet', new V3(300, 1300, -600)); cap(M.diff > 1 ? 3 : 2, 'raider', new V3(-500, 1000, 300));
        M.say('Hale', 'Whistler flight, burners. The Herons are two minutes behind us: her fighters have to be gone by then.');
        M.when(() => had.alive && P.pos.distanceTo(had.pos) < 7000, () => M.say('Hale', U.byTag('cap').some(e => e.jet && e.alive) ? 'There she is, against the sun. Wraiths coming up!' : 'There she is, against the sun.'));
        // (she may be sunk before her fighters are: then nobody is running in any more)
        M.when(() => U.alive('cap') === 0, () => {
          M.done('cap'); const h = live(herons)[0], who = h ? h.name : 'Resolute';
          if (!had.alive) { M.say(who, h ? 'That is the last of her fighters too. The Herons are going home. Thank you, Whistler.' : 'That is the last of her fighters too. Come home, Whistler.'); return; }
          M.say(who, loaded(herons) ? 'That is a clear sky. Herons running in. Thank you, Whistler.' : 'That is a clear sky. Thank you, Whistler. Now finish her.'); M.checkpoint(1, { hadrunHp: had.hp });
        });
      }
      if (cp >= 2) M.flags.second = 0;
      sink();
      M.when(() => !G.carrier.alive, () => M.fail('The Resolute was sunk.'));
    }
  });
})();
