/* Mission 3: Long Reach (bomber escort). Four Heron bombers from Kestrel Field go for the stores on Tern Rock, the
   volcano the raids on the atoll were supplied from. You fly the Kestrel beside them: fighters come for the bombers
   twice on the way in and once more from in front on the way out, and the stores' own flak waits over the target. Fewer than two
   Herons bombing is a failed strike. Checkpoints once the first fighters are beaten off and when the bombs are gone. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const RW = { x: 0, z: 0, y: 6, heading: 0.35, len: 1300 };                     // Kestrel Field, as in Hold the Atoll
  const c0 = Math.cos(RW.heading), s0 = Math.sin(RW.heading);
  const LB = (lx, lz) => new V3(RW.x + lx * c0 + lz * s0, 0, RW.z - lx * s0 + lz * c0);
  const TERN = { x: -2400, z: 15200, r: 2300 };                                  // fifteen kilometres north, a little east
  const DEP = { x: -2300, z: 13650, y: 30, rot: 0.15 };                          // a terrace cut into its south flank
  const c1 = Math.cos(DEP.rot), s1 = Math.sin(DEP.rot);
  const L = (lx, lz) => new V3(DEP.x + lx * c1 + lz * s1, 0, DEP.z - lx * s1 + lz * c1);
  const SITES = [
    ['hangar', -150, 30, 'store', 's1'], ['hangar', -40, 40, 'store', 's2'], ['hangar', 70, 30, 'store', 's3'], ['fuel', 190, 70, 'store', 's4'], ['fuel', 245, 20, 'store', 's5'],
    ['depot', -100, -70, 'misc', 'm1'], ['depot', -60, -75, 'misc', 'm2'], ['depot', 20, -80, 'misc', 'm3'], ['barracks', 150, -90, 'misc', 'm4'], ['radar', 290, 140, 'misc', 'm5'],
    ['flak', -290, -30, 'flak', 'k1'], ['flak', 330, -60, 'flak', 'k2'], ['flak', 10, 170, 'flak', 'k3'],
    ['aa', -220, 120, 'aa', 'a1'], ['aa', 210, 160, 'aa', 'a2'], ['aa', -30, -150, 'aa', 'a3']
  ];
  const FIRST = 2600, SECOND = 7600;      // how far north the first Heron is when each of the two attacks on the way in is called: 25 to 35 s of quiet before the one and between the two, not a minute
  const HOME = new V3(0, 900, -3000), ALT = 950, NAMES = ['Heron One', 'Heron Two', 'Heron Three', 'Heron Four'];
  let field = null;
  IW.on('bombsAway', p => { const M = IW.mission; if (M.def && M.def.id === 'longreach' && p.tag === 'heron') M.flags.dropped = (M.flags.dropped || 0) + 1; });
  const home = () => IW.units.byTag('heron').filter(h => h.alive && !h.falling).length;
  IW.missions.register({
    id: 'longreach', num: 3, title: 'Long Reach', kind: 'Bomber escort', mood: 'noon',
    sky: { sun: [36, 128, '#fff2dc', 2.8], clouds: { cover: 0.5, type: 0.92, base: 1200, top: 3900, seed: 19, cirrus: 0.4 } },   // an afternoon of towering cloud
    line: 'Four Herons are going for the stores on Tern Rock. Get them there, and get them clear.',
    briefing: [
      'The raids on Kestrel Field were fed from Tern Rock: fuel, bombs and spares, stacked on a terrace on the south side of the volcano. Now that the field is ours, four Heron bombers can reach it.',
      'The Herons will circle the field until you are up. Join them and they set course: fifteen kilometres north, just under the cloud.',
      'A Heron is slow and holds its course, and the enemy knows it. Their fighters will go for the bombers, not for you. Stay close and shoot them off: you are not there to chase.',
      'Over the target the bombers need a straight run through the flak. Once the bombs are gone they turn for home, and the fighters will come again. Two Herons must bomb or the strike has failed.'
    ],
    loadout: { bombs: 0, rockets: 8 },
    medals: [
      { text: 'Three of the four Herons come home', ok: () => home() >= 3 },
      { text: 'Shoot down 6 fighters yourself', ok: s => s.kills >= 6 },
      { text: 'Sink the supply ship too', ok: (s, M) => M.isDone('supply') }
    ],
    verdict: () => { const n = home(); return { say: n === 4 ? 'All four Herons came home.' : n === 1 ? 'Only one of the four Herons came home.' : '{n} of the four Herons came home.', vars: { n } }; },
    // a Heron whose target is already burning picks another and goes round again, or closes its doors if nothing is left
    step(M) {
      for (const h of IW.units.byTag('heron')) {
        if (!h.alive || h.falling || h.role !== 'bomber' || !(h.payload > 0) || h.st !== 'egress') continue;
        const left = IW.units.targets.filter(e => e.alive && e.isGround && e.team === 'red' && (e.tag === 'store' || e.tag === 'misc'));
        if (left.length) { h.target = left[Math.floor(Math.random() * left.length)]; h.st = 'cruise'; } else h.payload = 0;
      }
    },
    again: () => { const h = IW.units.byTag('heron').find(h => h.alive); return { pos: h.pos.clone().addScaledVector(h.dir, -450).add(new V3(0, 60, 0)), dir: h.dir.clone().setY(0).normalize(), t: 40 }; },
    build(M) {
      const W = IW.world, U = IW.units;
      W.addIsland({ x: 0, z: 0, r: 1550, h: 95, seed: 5, flats: [{ x: RW.x + 60 * c0, z: RW.z - 60 * s0, hx: 260, hz: 760, rot: RW.heading, y: RW.y, blend: 90 }] });
      W.addIsland({ x: TERN.x, z: TERN.z, r: TERN.r, h: 620, seed: 23, type: 'volcano', flats: [{ x: DEP.x, z: DEP.z, hx: 400, hz: 250, rot: DEP.rot, y: DEP.y, blend: 140 }] });
      W.addIsland({ x: 5200, z: 7600, r: 620, h: 55, seed: 14 });
      field = U.airfield({ x: RW.x, z: RW.z, y: RW.y, heading: RW.heading, len: RW.len, width: 46, team: 'blue', name: 'Kestrel Field' });
      for (const [k, lx, lz] of [['hangar', 135, -260], ['hangar', 135, -150], ['tower', 95, 90], ['fuel', 175, 230], ['barracks', 200, 120], ['aa', -120, -520], ['aa', 150, 520]]) { const p = LB(lx, lz); M.structure({ kind: k, team: 'blue', pos: p, y: Math.max(RW.y, W.landAt(p.x, p.z)), yaw: RW.heading, tag: 'field' }); }
      for (const [k, lx, lz, tag, uid] of SITES) { const p = L(lx, lz); M.structure({ kind: k, team: 'red', pos: p, y: Math.max(DEP.y, W.landAt(p.x, p.z)), yaw: DEP.rot, tag, uid }); }
      M.ship({ kind: 'tanker', team: 'red', pos: new V3(DEP.x + 700, 0, DEP.z - 3100), heading: 1.3, speed: 0, hp: 750, tag: 'supply', uid: 'sup' });
      M.ship({ kind: 'destroyer', team: 'red', pos: new V3(DEP.x - 1500, 0, DEP.z - 3600), heading: -1.2, speed: 5, zigzag: 55, tag: 'picket', uid: 'pk' });
    },
    setup(M, cp, data) {
      const P = IW.player, U = IW.units;
      const stores = () => U.byTag('store');
      const tgt = i => { const a = stores().filter(e => e.alive); return a.length ? a[i % a.length] : stores()[0]; };
      const toDep = at => new V3(DEP.x - at.x, 0, DEP.z - at.z).normalize();
      // the four Herons in a vic: 'hold' circles the field until you join, 'in' is on the way, 'out' has bombed
      const spawn = (at, dir, state) => {
        const side = new V3().crossVectors(dir, new V3(0, 1, 0)).normalize(), out = [];
        for (let i = 0; i < 4; i++) {
          if (M.killed.has('h' + i)) continue;
          const row = Math.ceil(i / 2), s = i === 0 ? 0 : (i % 2 ? 1 : -1), p = at.clone().addScaledVector(side, s * row * 85).addScaledVector(dir, -row * 75); p.y += row * 14;
          const h = U.spawnPlane({ kind: 'heron', role: 'bomber', team: 'blue', pos: p, dir, target: tgt(i), alt: ALT, tag: 'heron', uid: 'h' + i, name: NAMES[i], hpK: 1.85, tough: M.diff > 1 ? 0.4 : 0.25 });
          h.exit = HOME;
          if (state === 'hold') { h.role = 'drone'; h.home = new V3(0, 0, -400); h.ring = 1500 + row * 90; h.droneSpeed = 95; h.alt = 700 + row * 14; }
          if (state === 'out') { h.payload = 0; h.st = 'egress'; h.stT = 20; }
          out.push(h);
        }
        return out;
      };
      const fired = () => M.stats.shots + M.stats.rockets, f0 = fired(), idle = () => fired() === f0;      // (not a shot from you since this start)
      let herons;
      if (cp >= 2) { herons = spawn(new V3(DEP.x + 500, ALT, DEP.z + 700), new V3(0.3, 0, -1).normalize(), 'out'); M.airStart(new V3(DEP.x + 350, ALT + 70, DEP.z + 1100), new V3(0.3, 0, -1).normalize(), 120); }
      else if (cp === 1) { const at = new V3(DEP.x * 0.6, ALT, 8300); herons = spawn(at, toDep(at), 'in'); M.airStart(at.clone().add(new V3(-160, 60, -260)), toDep(at), 115); }
      else if (data.air) { const at = new V3(DEP.x * 0.2, ALT, 2600); herons = spawn(at, toDep(at), 'in'); M.launch(field); }      // (after a failure: they are on their way, and you come up behind them)
      else { herons = spawn(new V3(0, 700, -1900), new V3(1, 0, 0), 'hold'); M.launch(field); }
      M.wingmen(2);
      M.ward(herons, 'Herons');
      const up = () => herons.filter(h => h.alive).length, live = () => herons.filter(h => h.alive && !h.falling);
      const loaded = () => live().filter(h => h.payload > 0).length, lead = () => live()[0] || null, prog = () => { const l = lead(); return l ? l.pos.z : 1e9; };
      const bandits = (n, off, o) => { const l = lead(); if (!l) return; M.bandits(Object.assign({ n, pos: l.pos.clone().add(off), toward: l.pos, tag: 'bandit', hunt: 'heron' }, o || {})); M.after(30, () => { if (idle() && U.alive('bandit') && !M.flags.told) { M.flags.told = 1; M.say('Hale', 'You have not fired a shot, and they are all over the Herons. Get in there!'); } }); };
      const away = () => {
        if ((M.flags.dropped || 0) < 2 && stores().some(e => e.alive)) return M.fail('The strike was broken up before it reached Tern Rock.');
        M.done('escort'); M.flags.out = 1;
        M.say('Heron One', 'Bombs gone! Turning for home. Stay with us, Kestrels.'); M.checkpoint(2);
        out();
      };
      const out = () => {
        M.obj('home', 'Cover the Herons on the way out', { count: () => up() + ' flying', marker: () => live() });
        M.after(9, () => { M.say('Hale', 'Fighters ahead, between us and home! They want the bombers.'); bandits(M.diff > 1 ? 5 : 4, new V3(900, 300, -5400), { skill: 1.1 }); });   // from the south, head on: from behind they took a minute to catch up
        M.after(22, () => M.when(() => U.alive('bandit') === 0 || prog() < 5600, () => {
          if (idle()) return M.fail('You left it to your wingmen.'); M.done('home'); M.say('Heron One', up() === 4 ? 'All four of us are going home. We owe you a drink, Kestrel.' : 'We are clear. Thank you, Kestrel.'); M.after(4, () => M.complete());
        }));
        M.when(() => up() === 0, () => M.fail('Every Heron was lost.'));
      };
      const inbound = () => {
        M.obj('escort', 'Get the Herons to Tern Rock', { count: () => up() + '/4 flying', marker: () => live() });
        M.obj('supply', 'Sink the supply ship off Tern Rock', { optional: true, marker: () => U.byTag('supply').filter(s => s.alive) });
        if (!U.byTag('supply').length) M.done('supply');
        M.when(() => U.byTag('supply').length && U.alive('supply') === 0, () => { M.done('supply'); M.say('Hale', 'The supply ship is going down.'); });
        if (cp < 1) {
          M.when(() => prog() > FIRST, () => { M.say('Heron One', 'Fighters, eleven o\'clock high! Kestrels, keep them off us.'); bandits(cp || data.air || M.diff > 1 ? 4 : 2, new V3(1900, 450, 4700)); });
          M.when(() => prog() > 6700 && U.alive('bandit') <= 1, () => M.checkpoint(1));
        }
        // the second attack, in two halves; the first of them sooner if you have made short work of the ones before
        let clear = M.time; const quiet = () => { if (U.alive('bandit') || prog() < FIRST + 1500) clear = M.time; return M.time - clear > 14; };
        M.when(() => prog() > (cp ? 9200 : SECOND) || !cp && quiet(), () => { M.say('Hale', 'Three more, coming round the island!'); bandits(3, new V3(-3000, 350, 4200)); });
        M.when(() => prog() > (cp ? 9200 : DEP.z - 4300), () => { M.say('Hale', 'More of them, climbing up from the island!'); bandits(M.diff === 1 ? 3 : 2, new V3(600, -450, 3600), { skill: M.diff === 1 ? 1 : 0.9 }); });
        M.when(() => prog() > DEP.z - 2600, () => M.say('Heron One', 'Target in sight. Bomb doors open. Hold them off us through the flak.'));
        M.when(() => !M.flags.out && (M.flags.dropped || 0) + loaded() < 2 && stores().some(e => e.alive), () => M.fail('The strike was broken up before it reached Tern Rock.'));
        M.when(() => loaded() === 0 && up() > 0, away);
      };
      M.behind('The Herons are far ahead of us, and one of the fighters is coming back for you!');
      M.obj('takeoff', 'Take off from Kestrel Field', {}); M.obj('join', 'Join the Herons over the field', {});
      if (cp >= 1) { M.done('takeoff'); M.done('join'); }
      if (cp >= 2) { M.obj('escort', 'Get the Herons to Tern Rock', {}); M.done('escort'); M.flags.out = 1; M.say('Heron One', 'Bombs are gone. Take us home, Kestrel.'); out(); return; }
      if (cp === 1) { M.say('Heron One', 'Eight kilometres to run. They will be back.'); inbound(); return; }
      M.say('Kestrel Field', 'Kestrel flight, the Herons are circling the field at seven hundred metres. Get up there and join them.');
      // two of the first four come early, for the Herons while they circle: something to do on the way up
      M.when(() => !P.grounded && P.pos.y > 40, () => { M.done('takeoff'); if (data.air) return; M.say('Hale', 'Two fighters over the field already! They want the Herons. Clear them off.'); M.bandits({ n: 2, pos: new V3(1800, 750, 3900), toward: new V3(0, 0, -400), tag: 'bandit', hunt: 'heron' }); });
      M.obj('join', 'Join the Herons over the field', { marker: () => live() });
      M.when(() => !P.grounded && live().some(h => h.pos.distanceTo(P.pos) < 650), () => {
        M.done('takeoff'); M.done('join');
        for (const h of herons) if (h.alive) { h.role = 'bomber'; h.st = 'cruise'; }
        M.say('Heron One', 'Good to see you, Kestrel. Herons, set course for Tern Rock.');
        inbound();
      });
    }
  });
})();
