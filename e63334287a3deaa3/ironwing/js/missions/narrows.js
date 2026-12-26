/* Mission 8: The Narrows (the fjord run, flown in the Whistler jet). Skarn Island's radar watches the anchorage where
   the enemy carrier hides. Its beams cannot see into the fjord that cuts the island: fly up it below the ceiling
   (430 m) and the guns on the rim sleep; climb into the beams for more than a couple of seconds and they wake, and
   the enemy's jets scramble early, and the order to stay below it shows as failed. Destroy both radar masts at the head of the fjord, then get out to the south
   past the Wraiths. Checkpoints half-way up the fjord and when the radar is blind. */
(function () {
  'use strict';
  const V3 = THREE.Vector3;
  const ISL = { x: 0, z: 12500, r: 6200 }, CEIL = 430;
  const FJ = [[-400, 5200], [300, 7800], [-600, 9600], [350, 11300], [-150, 12800], [500, 13900]];   // the channel, south to north
  const OUT = 6400;      // south of this you are out of the fjord, and the mission is over
  const HEAD = { x: 640, z: 14420, y: 30, rot: 0.4 };                            // the levelled ground at its head
  const c1 = Math.cos(HEAD.rot), s1 = Math.sin(HEAD.rot);
  const L = (lx, lz) => new V3(HEAD.x + lx * c1 + lz * s1, 0, HEAD.z - lx * s1 + lz * c1);
  const SITES = [
    ['radar', -120, 160, 'radar', 'r1'], ['radar', 140, 190, 'radar', 'r2'],
    ['bunker', 0, 60, 'power', 'p1'], ['fuel', -170, -30, 'power', 'p2'], ['fuel', -110, -70, 'power', 'p3'],
    ['depot', 90, -60, 'misc', 'm1'], ['barracks', 180, 40, 'misc', 'm2'],
    ['flak', -260, 120, 'flak', 'k1'], ['flak', 260, -20, 'flak', 'k2'], ['aa', -40, -170, 'aa', 'a1'], ['aa', 200, 200, 'aa', 'a2'], ['aa', -230, -150, 'aa', 'a3']
  ];
  const RIM = [[-1150, 6900], [1050, 8700], [-1300, 10500], [1100, 12100]];      // heavy guns on the fjord's rim, asleep until the radar sees you
  const seen = M => {
    if (M.flags.seen) return; M.flags.seen = 1; M.alert = null; M.lose('run');      // the order was to stay under it
    for (const g of IW.units.byTag('rim')) g.asleep = false;
    M.say('Hale', 'They have us on the radar! The guns on the rim are waking up. Get back down!');
  };
  IW.missions.register({
    id: 'narrows', num: 8, title: 'The Narrows', kind: 'Fjord run', mood: 'north', aircraft: 'jet', aa: 0.6, regular: IW.GENTLE, veteran: { aiAim: 0.6, aiTurn: 0.58, aaAim: 0.58, dmgTaken: 0.67 },   // the masts have to be flown at again and again, straight into their guns
    line: 'Up the fjord in the Whistler, under the radar. Blind it.',
    briefing: [
      'Their carrier, the Hadrun, lies in the northern anchorage behind Skarn Island, and Skarn\'s radar sees everything that comes within sixty kilometres. Before the fleet can strike her, that radar has to go dark.',
      'You have the Whistler now. She is slow to wake up and wide in the turn, but nothing with a propeller will catch her. Keep the speed on and think further ahead than you did in the Kestrel.',
      'The radar cannot see into the Narrows, the fjord that cuts Skarn from the south. Stay below 430 metres between the walls and the guns on the rim will never know you came. Climb into the beams and everything on the island wakes up.',
      'Two masts stand at the head of the fjord. Rockets will do it. Their jets will be up before you are out: fight them or outrun them, and get clear to the south.'
    ],
    loadout: { bombs: 2, rockets: 8 },
    par: 600,
    medals: [
      { text: 'Reach the radar unseen', ok: (s, M) => !M.flags.seen || !!M.flags.unseen },      // (unseen: settled when the order is ticked. Being seen over the masts, attacking them, takes nothing back)
      { text: 'Shoot down two Wraiths yourself', ok: (s, M) => (M.flags.wraith || 0) >= 2 },
      { text: 'Take less than 40 damage', ok: s => s.damage < 40 }
    ],
    // the radar ceiling: above it, inside the island's reach and before the masts are down, the clock runs
    step(M, dt) {
      const P = IW.player; if (M.flags.seen || M.flags.blind || !P.alive) { M.alert = null; M.ceil = 0; return; }
      const inside = P.pos.z > 5400 && Math.hypot(P.pos.x - ISL.x, P.pos.z - ISL.z) < ISL.r + 2500;
      M.ceil = P.pos.z < 5400 || inside ? CEIL : 0; M.alert = !inside || P.pos.y < CEIL - 40 ? null : P.pos.y > CEIL ? 'RADAR CEILING: GET DOWN' : 'CLOSE TO THE RADAR CEILING';      // (said by the same height as the order and the dial: above the sea)
      if (inside && P.pos.y > CEIL) { M.flags.up = (M.flags.up || 0) + dt; if (M.flags.up > 2.5) seen(M); } else M.flags.up = Math.max(0, (M.flags.up || 0) - dt * 0.5);
    },
    build(M) {
      const W = IW.world;
      W.addIsland({ x: ISL.x, z: ISL.z, r: ISL.r, h: 950, seed: 31, type: 'range', snow: 520, fjord: { pts: FJ, w: 430, floor: -40 },
        flats: [{ x: HEAD.x, z: HEAD.z, hx: 340, hz: 300, rot: HEAD.rot, y: HEAD.y, blend: 150 }] });
      W.addIsland({ x: -7400, z: 3200, r: 900, h: 260, seed: 43, type: 'range', snow: 520 });
      W.addIsland({ x: 6800, z: 1500, r: 700, h: 180, seed: 47, type: 'range', snow: 520 });
      for (const [k, lx, lz, tag, uid] of SITES) { const p = L(lx, lz); M.structure({ kind: k, team: 'red', pos: p, y: Math.max(HEAD.y, W.landAt(p.x, p.z)), yaw: HEAD.rot, tag, uid, hp: k === 'radar' ? [40, 90][M.diff] || 0 : 0, wide: k === 'radar' ? [10, 5, 0][M.diff] : 0 }); }      // (a mast is thin: near ones count, most on Recruit)
      for (const [x, z] of RIM) { const g = M.structure({ kind: 'flak', team: 'red', pos: new V3(x, 0, z), y: Math.max(3, W.landAt(x, z)), tag: 'rim' }); g.asleep = !M.flags.seen; }
      M.ship({ kind: 'destroyer', team: 'red', pos: new V3(-3200, 0, 2600), heading: 1.5, speed: 6, zigzag: 50, tag: 'picket', uid: 'pk' });
    },
    setup(M, cp) {
      const P = IW.player, U = IW.units, head = new V3(HEAD.x, 0, HEAD.z);
      const wraiths = (n, front) => { if (front) { const a = P.pos.clone().add(new V3(0, 200, -4800)); a.z = Math.max(a.z, 2500); M.bandits({ n: 1, pos: a, toward: P.pos, kind: 'ejet', tag: 'wraith', skill: 1.05 }); n--; } M.bandits({ n, pos: head.clone().add(new V3(-500, 650, 2800)), toward: P.pos, kind: 'ejet', tag: 'wraith', skill: 1.05 }); };
      const pt = i => new V3(FJ[i][0], 0, FJ[i][1]);
      if (cp >= 2) M.airStart(head.clone().add(new V3(-300, 260, -1500)), new V3(-0.2, 0, -1).normalize(), 190);
      else if (cp === 1) M.airStart(pt(2).setY(150), pt(3).sub(pt(2)).normalize(), 180);
      else M.airStart(new V3(-400, 160, 700), new V3(0, 0, 1), 190);      // (twenty-four seconds from the mouth)
      M.wingmen(1);
      const left = tag => U.alive(tag);
      const out = () => {
        M.flags.blind = 1; M.alert = null;
        M.obj('out', 'Get clear to the south', { marker: () => new V3(FJ[0][0], 300, OUT - 200) });
        // (one of them meets you head on, so that the way out is not all running from something out of sight)
        if (!M.flags.jets) { M.flags.jets = 1; M.after(M.flags.seen ? 2 : 7, () => { M.say('Hale', 'Wraiths! Coming down the fjord behind us, and one more dead ahead! Go, go!'); wraiths(M.flags.seen ? 2 : 3, true); }); }
        M.after(12, () => M.when(() => P.hands < 1e8 && (P.pos.z < OUT || U.byTag('wraith').length && left('wraith') === 0), () => {      // (never for somebody who has not touched the controls: your wingmen can deal with the Wraiths by themselves)
          M.done('out'); M.say('Resolute', left('wraith') ? 'You are clear, Whistler. Skarn is dark. Come home.' : 'Skarn is dark and their jets are in the sea. Come home, Whistler.'); M.after(4, () => M.complete());
        }));
      };
      const there = () => { if (!M.flags.seen) M.flags.unseen = 1; M.flags.head = 1; M.done('run'); };      // the way in is over (head: and what the failed screen says about flying into the ground is about the masts now, debrief.js)
      const way = () => { for (let i = 1; i < FJ.length; i++) if (P.pos.z < FJ[i][1] - 250) return pt(i).setY(120); return head.clone().setY(90); };
      M.obj('run', 'Fly up the Narrows below 430 m', { marker: way }); if (M.flags.seen) M.lose('run');
      // (once that order has failed, the fjord is still the way in: its next bend is marked along with the masts)
      M.obj('radar', 'Destroy both radar masts', { count: () => (2 - left('radar')) + '/2', marker: () => (M.flags.seen && P.pos.z < FJ[4][1] - 250 ? [way()] : []).concat(U.byTag('radar').filter(e => e.alive)) });
      M.obj('power', 'Destroy the fuel and the power bunker', { optional: true, count: () => (3 - left('power')) + '/3', marker: () => U.byTag('power').filter(e => e.alive) });
      if (!left('power')) M.done('power'); else M.when(() => left('power') === 0, () => { M.done('power'); M.say('Hale', 'Power bunker is gone. They will be a long time mending that.'); });
      if (cp >= 2) { M.done('run'); M.done('radar'); M.flags.jets = 0; M.say('Hale', 'Radar is down. Now we run.'); out(); return; }
      if (cp === 1) M.say('Hale', 'Half-way. Stay under the rim.');
      else M.say('Hale', 'There is the mouth of the Narrows, dead ahead. Down on the water, Whistler. I am on your wing.');
      if (cp < 1) M.when(() => P.pos.z > FJ[2][1], () => M.checkpoint(1));
      M.when(() => P.pos.distanceTo(head) < 2600, () => { there(); if (M.flags.unseen) M.say('Hale', 'They never saw us. Masts dead ahead. Take them!'); });
      // the first pass is over and a mast still stands: most who miss turn straight back into a steep dive, with the ridge behind it. Said as they fly past, before that dive
      let near = 1e9; M.when(() => { const L = U.byTag('radar').filter(e => e.alive); if (!L.length) return true; const d = Math.min(...L.map(e => e.pos.distanceTo(P.pos))); near = Math.min(near, d); return near < 1500 && d > near + 250; }, () => {
        const n = left('radar'); if (n) M.say('Hale', n > 1 ? 'Both still standing. Come round wide, two kilometres out, shallow and slow. And pull up early: the ridge behind them is high.' : 'One still standing. Come round wide, two kilometres out, shallow and slow. And pull up early: the ridge behind it is high.');
      });
      // seen on the way in: their jets come early; the rim guns are already awake
      M.when(() => M.flags.seen && !M.flags.jets, () => { M.flags.jets = 1; M.after(8, () => { M.say('Resolute', 'Whistler, jets scrambling from the anchorage. They know where you are.'); wraiths(M.diff > 1 ? 4 : 3); }); });
      M.when(() => left('radar') === 1, () => M.say('Hale', 'One mast down!'));
      M.when(() => left('radar') === 0, () => { there(); M.done('radar'); M.say('Hale', 'Both masts are down. Skarn is blind!'); M.checkpoint(2); out(); });
    }
  });
})();
