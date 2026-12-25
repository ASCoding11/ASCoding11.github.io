/* WWII: Frontline, mission 2: Bridge at Dawn. First light on 6 June, a few hours after Night Drop. A river in flood
   runs north to south through the middle of the map; one low stone bridge carries the road over it, wired to blow.
   East bank (yours): the field you come in from, hedgerows, a checkpoint at the bridge's east end and the mill with
   its wheel. West bank (theirs): sandbag nests, an inn, a walled orchard, a barn, and the road their counter-attacks
   come down.
   Part one: cut the wires on the two demolition charges on the parapets (targets marked `instant`: no blast). A
   machine gun in the north-west nest covers the length of the bridge: there is no way round it, so it is a job
   for the rifle, or a grenade.
   Part two: hold the bridge through three counter-attacks from the west bank, each a checkpoint; ammunition is
   stacked at the east sandbags; the last attack brings mortars. When the third is beaten the armour arrives and the
   mission ends where you stand.
   The beats, as intended intensity from 0 to 1: field 0.1 (quiet) > roadblock 0.6 > checkpoint 0.15 > the bridge under
   the far gun 0.7 > wires cut, a lull and ammunition 0.2 > first attack 0.7 > lull 0.2 > second 0.8 > lull 0.2 > third,
   with mortars 1.0 > the tank 0.1. Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props;
  const WHO = 'Cpl. Dunning', RW = 8.5, BX0 = -15.5, BX1 = 6, SUP = { x: 12.3, z: -4.9 }, WAVES = [[4, 1], [5, 2], [6, 3]];
  const riverX = (z) => -4.75 + 3.2 * Math.sin(z * 0.034);
  const roadZ = (x) => (x > 16 ? 7 * MO.smoother((x - 16) / 44) : x < -26 ? -9 * MO.smoother((-26 - x) / 34) : 0);
  const WEST = [{ x: -58, z: -9 }, { x: -56, z: -45 }, { x: -56, z: 47 }], NEST = { x: -21.4, z: -1.7, face: Math.PI / 2 };
  const PUDDLES = [[22, 1.5, 2.2], [34, 3.5, 2.6], [47, 6, 2.0], [14, -8, 2.2], [24, -13, 1.8], [19, 12, 2.0], [30, 24, 2.4], [26, 34, 2.2], [44, 50, 2.6], [52, 68, 1.8], [36, 62, 2.2],
    [-30, -1, 2.4], [-41, -4.5, 2.0], [-52, -8, 2.4], [-30, 4, 1.8], [-36, 20, 2.2], [-44, -28, 2.4], [-30, 40, 2.0], [-48, 56, 2.6], [30, -36, 2.4], [48, -52, 2.0], [-34, -52, 2.2]];
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  function paint(x, z) {
    const n = MO.fbm(x * 0.13 + 23, z * 0.13 + 5, 4), n2 = MO.fbm(x * 0.5 + 9, z * 0.5 + 2, 3);
    const dr = Math.abs(x - riverX(z)), race = inRect(x, z, 0.4, -18.6, 2.9, -12.4, 0.5);       // the mill race: a basin under the wheel
    const water = Math.max(1 - MO.smooth(RW - 1.4, RW + 0.2, dr + (n2 - 0.5) * 1.0), race);
    const dRoad = Math.abs(z - roadZ(x)), near = MO.smooth(40, 26, Math.abs(x + 4.75));          // cobbles by the bridge, a mud track further out
    let cob = (1 - MO.smooth(2.1, 2.9, dRoad + (n2 - 0.5) * 0.8)) * near;
    cob = Math.max(cob, inRect(x, z, 3.6, -11.6, 29, -5.2, 0.8) * MO.smooth(0.3, 0.5, n + 0.1), inRect(x, z, -37, -6, -25, -2.6, 0.8));
    let dirt = Math.max(1 - MO.smooth(3.6, 5.4, dRoad + (n - 0.5) * 3), 1 - MO.smooth(RW + 0.4, RW + 3.6, dr + (n - 0.5) * 2.5), MO.smooth(0.64, 0.76, n) * 0.6);
    dirt = Math.max(dirt, inRect(x, z, 15, 5, 28, 14, 2) * 0.9, inRect(x, z, -54, -14, -40, -4, 2) * 0.8);
    const grass = MO.sat(1 - Math.max(cob, dirt)) * (1 - water);
    let low = 0.5 + (n - 0.5) * 0.22 + (n2 - 0.5) * 0.06;
    for (const p of PUDDLES) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    if (dRoad < 2.6 && near < 0.6) low -= 0.07 * Math.exp(-Math.pow((dRoad - 1.15) / 0.3, 2)) * (0.4 + n);      // wheel ruts on the track
    low -= 0.5 * water;
    return [low, 1 - cob * (1 - water), grass, Math.max(MO.smooth(RW - 0.3, RW - 1.7, dr), race)];
  }
  /* an unseen wall along a line: it stops walking, not bullets or eyes, and the map leaves it out (the river's edge) */
  function edge(b, x1, z1, x2, z2) { const k = b.colliders.length; b.colSeg(x1, z1, x2, z2, 0.5, 0, 3.4, 'dirt'); for (let i = k; i < b.colliders.length; i++) { b.colliders[i].thin = true; b.colliders[i].hide = true; } }

  let shells = [], mistT = 0;      // mortar bombs in the air; not part of the saved state
  const wave = (M, st, n) => {
    const P = MO.player; st.beaten = n - 1; st.waveOn = true; st.waveT = 0; st.lull = 0; st.mT = 5;
    M.checkpoint({ x: 11.6, z: 1.2, yaw: 1.5 });
    MO.enemies.wave(WAVES[n - 1][0], WAVES[n - 1][1], WEST);
    MO.hud.wave(MO.T('Counter-attack {n} of 3', { n: n })); MO.audio.play('whistle', { x: -50, y: 3, z: -6, vol: 0.9 }); MO.audio.play('alarm', { x: -60, y: 4, z: -9, vol: 0.5, delay: 0.8 });
    M.say(WHO, n === 1 ? 'Movement on the west road. Here they come.' : n === 2 ? 'Second push, and more of them. Watch the fields either side of the road.' : 'Last push, and they have mortars. Do not stay in one place.', 4.5);
    MO.enemies.shout(P.pos.x, P.pos.z, 300, P.pos.x, P.pos.z); M.objective();
  };

  MO.missions.register({
    id: 'bridge', num: 2, seed: 5548, mood: 'dawn', flow: [0.05, 0.75], title: 'Bridge at Dawn', place: 'Normandy, 6 June 1944', stamp: 'Normandy, France. 6 June 1944, 05:48',
    line: 'The only bridge for miles that will carry a tank, and it is wired to blow. Cut the wires, then hold the bridge through three counter-attacks.',
    views: [[-25, 1.75, 9, 0, 2.4, -7], [18, 1.7, 1.3, -12, 1.3, -0.6], [-1.5, 1.5, -29, 3, 1.7, -15]],
    paint: paint, reeds: (x, z) => { if (Math.abs(z) < 4.5) return 0; const d = Math.abs(x - riverX(z)) - RW; return d > -1.5 && d < 0.9 ? 1 - Math.abs(d + 0.3) / 1.3 : 0; },
    par: [540, 780], via: [[-4.75, 0]],      // the one way across, for the path search
    mapNotes: [[10, -22, 'Mill'], [13, 8, 'Checkpoint'], [-31, -18, 'Inn'], [-37, 20, 'Orchard'], [-47, -25, 'Barn'], [-5, 40, 'River'], [50, 71, 'Start']],
    build: (b, L, rnd) => {
      // --- the river: its edges, stones along both banks, willows (the reeds are grown with the grass: see reeds below)
      for (const s of [-1, 1]) {
        const bx = (z) => riverX(z) + s * (RW - 0.9);
        for (let z = -78; z < 78; z += 3) { const za = z, zb = Math.min(78, z + 3); if (zb > -2.9 && za < 2.9) { if (za < -2.9) edge(b, bx(za), za, bx(-2.9), -2.9); if (zb > 2.9) edge(b, bx(2.9), 2.9, bx(zb), zb); continue; } edge(b, bx(za), za, bx(zb), zb); }
        for (let z = -74; z < 74; z += 1.3) { if (Math.abs(z) < 5 || (s > 0 && z > -21 && z < -10)) continue; const x = riverX(z) + s * (RW - 0.5 + rnd() * 1.6);
          if (rnd() < 0.3) b.blob('stone', 0.3 + rnd() * 0.5, x - s * 0.8, 0.05, z, { i: (z | 0) & 3, sy: 0.5, col: 0.6 + rnd() * 0.4 }); }
        for (let z = -68; z <= 68; z += 13.5) { const tz = z + (rnd() - 0.5) * 5; if (Math.abs(tz) < 12 || (s > 0 && tz > -27 && tz < -6)) continue; PR.tree(b, riverX(tz) + s * (RW + 2.2 + rnd() * 1.5), tz, 0.85 + rnd() * 0.35, false, 'river'); }
      }
      // --- the bridge, and the charges' wires along its parapets
      PR.bridge(b, BX0, BX1, 0, 5.4);
      // --- east end: the checkpoint. Sandbag nests either side of the road, a barrier, a sentry box, a lamp, the ammunition
      PR.sandbags(b, 10, -3.3, 14, -3.5, 4); PR.sandbags(b, 14, -3.5, 14.2, -6.0, 4); PR.sandbags(b, 10.4, 3.4, 14.4, 3.3, 4); PR.sandbags(b, 10.4, 3.4, 10.2, 5.8, 4);
      for (const s of [-1, 1]) { b.box('concrete', 0.5, 1.5, 0.5, 15.8, 0.75, s * 3.4, { ch: 0.05 }); b.col(15.8, 0.75, s * 3.4, 0.5, 1.5, 0.5); }
      b.box('paint_grey', 0.3, 1.0, 0.3, 15.8, 0.5, -2.7, { ch: 0.03 });
      for (let i = 0; i < 6; i++) b.box(i % 2 ? 'paint_red' : 'concrete', 0.12, 0.12, 1.05, 15.8, 1.0 + Math.cos(0.5) * (0.5 + i), -2.7 + Math.sin(0.5) * (0.5 + i), { rx: 0.5 - Math.PI / 2, ch: 0.02, col: i % 2 ? 1 : 1.8 });      // the barrier, raised
      b.at(17.2, 0, 5.0, -0.25); b.box('planks', 1.2, 2.3, 1.2, 0, 1.15, 0, { ch: 0.02 }); b.box('paint_dark', 1.5, 0.1, 1.5, 0, 2.38, 0, { ch: 0.02 }); b.box('void', 0.8, 1.7, 0.04, 0, 1.1, -0.61, { ch: 0 }); b.col(0, 1.2, 0, 1.2, 2.4, 1.2, 'wood'); b.at();
      PR.lamp(b, 9.7, -4.0, 2.3, 3.6); PR.hedgehog(b, 19.4, -2.0); PR.hedgehog(b, 20.8, 1.8); PR.wireCoil(b, 16.4, 4.2, 22, 5.2);
      PR.crate(b, SUP.x, 0, SUP.z, 0.1, 1.0, 'paint_olive'); PR.crate(b, SUP.x + 0.95, 0, SUP.z - 0.1, -0.2, 0.9, 'paint_olive'); PR.crate(b, SUP.x + 0.4, 0.62, SUP.z - 0.05, 0.4, 0.8, 'paint_olive');
      // --- the mill: a stone house on the bank with its wheel in the race, a walled yard
      PR.house(b, 8.6, -15.5, 0, 11, 7, { mat: 'stone', lit: [0, 5], shutter: 'paint_blue', chimneys: 1 });
      b.box('stone', 1.4, 1.5, 0.5, 2.5, 0.75, -12.6, { ch: 0.05, col: 0.9 }); b.box('stone', 1.4, 1.5, 0.5, 2.5, 0.75, -18.4, { ch: 0.05, col: 0.9 }); b.col(2.3, 1.7, -15.5, 1.7, 3.4, 6.3, 'wood');
      PR.wall(b, 16.6, -5.0, 30, -5.6, 1.2); PR.wall(b, 30, -5.6, 30, -21, 1.2); PR.wall(b, 30, -21, 14.6, -21, 1.2);
      PR.cart(b, 21, -10.5, 0.7); PR.crates(b, 17, -17.6, 0.3, 4); PR.barrel(b, 5.3, -10.4); PR.barrel(b, 6.0, -10.0); PR.haystack(b, 26, -15.5, 3); PR.tree(b, 23.5, -18.5, 1.25);
      // --- east bank: the road east, the bivouac, hedgerows, the field you come in from
      for (let x = 34; x <= 58; x += 8) PR.tree(b, x + (rnd() - 0.5) * 2, roadZ(x) - 5.6, 1.1 + rnd() * 0.25, false, 'poplar');
      PR.truck(b, 28, roadZ(28) + 4.6, Math.PI / 2 + 0.08); PR.tent(b, 21.5, 10.5, 0.3); PR.table(b, 17.6, 9.2, 1.2); PR.crates(b, 25, 12, 0.4, 3); PR.barrel(b, 19, 13); PR.jerry(b, 19.7, 13.3, 0.5);
      PR.hedge(b, 7.5, 32, 24, 32); PR.hedge(b, 29.5, 32, 62, 32); PR.hedge(b, 44, 32, 44, 13.5); PR.fence(b, 24, 32, 26, 32.2);
      PR.hedge(b, 8, -40, 62, -40); PR.hedge(b, 62, -78, 62, 2.5); PR.hedge(b, 62, 11.5, 62, 78); PR.hedge(b, 6, 78, 62, 78); PR.hedge(b, 6, -78, 62, -78);
      PR.haystack(b, 46.5, 58, 3); PR.haystack(b, 38, 44, 2); PR.crate(b, 50.4, 0, 66.8, 0.5, 1.0, 'paint_olive'); PR.cart(b, 56, 40, 2.4);
      for (const t of [[58, 52], [40, 71], [22, 56], [13, 44], [33, 24], [52, 22], [14, 23], [20, -30], [40, -30], [55, -22], [30, -56], [50, -64], [14, -62]]) PR.tree(b, t[0], t[1], 0.9 + rnd() * 0.5, false, 'field');
      // --- west end: two nests facing the bridge, a machine gun on the north one
      PR.mgNest(b, NEST.x, NEST.z, NEST.face); PR.sandbags(b, -23.2, 3.4, -19.8, 3.3, 4); PR.sandbags(b, -23.2, 3.4, -23.4, 5.6, 3);       // the north one is manned: it covers the whole bridge
      PR.lamp(b, -24.6, -4.3, 2.4, 3.4); PR.signpost(b, -24.4, 4.4, 0.5); PR.hedgehog(b, -27, 1.9); PR.wireCoil(b, -25.5, 5.4, -31, 6.2);
      // --- west bank: the inn, a walled orchard, a barn, their truck, hedgerows with gaps for the field paths
      PR.house(b, -31, -9.6, 0, 10, 6.5, { mat: 'plaster', lit: [1, 6], shutter: 'paint_red' });
      PR.crates(b, -24.8, -7.6, 1.2, 3); PR.barrel(b, -36.6, -5.6); PR.barrel(b, -37.2, -6.2, 'paint_red'); PR.table(b, -28, -4.6, 0.1);
      PR.wall(b, -24, 7, -33, 7, 1.3); PR.wall(b, -37, 7, -50, 7, 1.3); PR.wall(b, -50, 7, -50, 34, 1.3); PR.wall(b, -50, 34, -24, 34, 1.3); PR.wall(b, -24, 34, -24, 22, 1.3); PR.wall(b, -24, 16, -24, 7, 1.3);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) PR.tree(b, -29 - i * 5.6 + (rnd() - 0.5) * 1.5, 12 + j * 7.2 + (rnd() - 0.5) * 1.5, 0.72 + rnd() * 0.25, false, 'apple');
      PR.barn(b, -47, -19, 0, 13, 8.5); PR.cart(b, -40.5, -3.4, 1.3); PR.truck(b, -45, roadZ(-45) + 4.4, -Math.PI / 2 + 0.1); PR.haystack(b, -55, -17, 3);
      PR.hedge(b, -62, -34, -43, -34); PR.hedge(b, -37.5, -34, -20, -34); PR.hedge(b, -62, 44, -43, 44); PR.hedge(b, -37.5, 44, -20, 44);
      PR.hedge(b, -62, -78, -62, -13.5); PR.hedge(b, -62, -4.5, -62, 78); PR.hedge(b, -62, -78, -16, -78); PR.hedge(b, -62, 78, -16, 78);
      for (const t of [[-52, -44], [-30, -48], [-44, -62], [-22, -66], [-55, 56], [-34, 62], [-22, 52], [-46, 70], [-56, 20], [-56, -26]]) PR.tree(b, t[0], t[1], 0.9 + rnd() * 0.5, false, 'field');
      // --- telegraph poles along the road, both banks
      let prev = null;
      for (let x = 58; x >= -58; x -= 16.5) { if (x > -28 && x < 12) { prev = null; continue; } const pz = roadZ(x) + 3.9; PR.pole(b, x, pz, Math.PI / 2 + 0.1);
        if (prev) for (const s of [-0.75, 0.75]) PR.wire(b, prev[0], 7.66, prev[1] + s, x, 7.66, pz + s, 0.9); prev = [x, pz]; }

      L.exit = { x: 30, z: roadZ(30) };      // never opened: the mission ends on the bridge when the last attack is beaten
      const cut = { kind: 'charge', instant: true, verb: 'Hold to cut the wires', doneMsg: 'Wires cut', y0: PR.DECK, reach: 2.4 };
      L.targets = [Object.assign({ id: 'A', label: 'A', x: -1.2, z: -2.2, ry: 0, cp: { x: 4.5, z: 0.4, yaw: 1.5 } }, cut), Object.assign({ id: 'B', label: 'B', x: -10.6, z: 2.2, ry: Math.PI, cp: { x: -4, z: -0.4, yaw: 1.5 } }, cut)];
      L.spawn = { x: 52, z: 64, yaw: 0.72 };      // the far corner of the south field, two hedgerows from the road
      L.posts = [
        { k: 'r', x: 12.6, z: -2.0, face: 1.5 }, { k: 's', x: 12.6, z: 1.9, face: 1.8 }, { k: 'r', x: 17.4, z: 3.6, face: 1.1 },
        { k: 'r', x: 2, z: 0.5, path: [[2, 0.5], [-12, -0.5]] }, { k: 'r', x: 10.4, z: -10.6, face: 2.7 },
        { k: 'r', x: 31, z: 2.4, path: [[31, 2.4], [50, 6.4], [31, 2.4], [19, 0.4]] },
        { k: 'r', x: NEST.x, z: NEST.z, face: NEST.face, mg: true }, { k: 's', x: -21.4, z: 2.0, face: 1.45 }, { k: 'r', x: -29.6, z: -4.4, face: 2.3 },
        { k: 'r', x: -38, z: -2.2, path: [[-38, -2.2], [-56, -8.2], [-38, -2.2], [-27, 0]] }, { k: 'r', x: -35, z: 14, face: 0.5 }
      ];
      L.gates = WEST;

      // --- December 2026: the night's fighting on both banks: a lorry of theirs burning south of the inn, a car burnt out
      //     north of the east road, shell holes in the fields (a stream of its own: PR.apart; clear of the route and posts)
      PR.apart(5549, () => {
        PR.wreckTruck(b, -36, -24, 0.3, { fire: true, fs: 1.6 }); PR.wreckCar(b, 38, 9, Math.PI / 2 + 0.1);
        for (const [cx, cz, r] of [[40, 20, 1.6], [30, -30, 1.5], [52, -12, 1.4], [24, 44, 1.5], [55, 36, 1.4], [-44, 52, 1.6], [-30, -44, 1.5], [-52, -50, 1.6], [-56, 30, 1.5], [-18, 60, 1.4], [16, -54, 1.5]]) PR.crater(b, cx, cz, r);
        PR.litter(b, -28, -2, 5, 14); PR.kit(b, -26, 2); PR.litter(b, 14, 0, 4, 12); PR.kit(b, 18.5, -1.5); PR.timber(b, -42, -30, 0.6, 3);
      });
      // --- second pass (December 2026): the fields less open, the west bank harder to cross. East: a tree down in the south
      //     field, the walls of a field barn knocked flat, a lorry burnt out on the road verge; west: a car burnt out between
      //     the road and the orchard wall, rubble by the road. Clear of the way in (the gap in the hedge at x 24 to 29.5), the
      //     bridge and the nest's line along it, the posts and the patrols
      PR.apart(5550, () => {
        PR.fallenTree(b, 40, 56, 0.4, 9, 1.1); PR.brokenWall(b, 16, 48, 16, 54, 1.5, { t: 0.45 }); PR.brokenWall(b, 16, 48, 21, 48, 1.1, { t: 0.45 });
        PR.wreckTruck(b, 46, 10.6, Math.PI / 2 - 0.08, {}); PR.rubble(b, 33, 18.5, 0.9, { h: 0.7 });
        PR.wreckCar(b, -44, 2.8, 0.2, {}); PR.rubble(b, -33.5, 3.9, 0.9, { h: 0.7 }); PR.rubble(b, -52, -12.5, 1.0, { h: 0.75 });
      });
    },
    after: (L, S) => { L.wheel = PR.waterWheel(1.95, 0.9); L.wheel.position.set(2.2, 1.3, -15.5); S.add(L.wheel);
      L.tank = PR.tank(); L.tank.visible = false; S.add(L.tank);
      L.mgw = { g: PR.mgGun(), s: null }; L.mgw.g.position.set(NEST.x + 0.85, 0.77, NEST.z); L.mgw.g.rotation.y = NEST.face; S.add(L.mgw.g); },
    lean: () => (MO.mission.state_().phase === 1 ? 0.25 : 1),      // (squad.js: while you hold the bridge the fight is yours to win: Hale and Marsh used to beat the first attack alone)
    marks: (M) => [{ x: SUP.x + 0.4, z: SUP.z, y: 1.7, label: MO.T('Ammunition'), opt: true, get hide() { return M.state_().phase !== 1; } }, M.foeSide(-40, roadZ(-40), (st) => st.phase === 1 && st.waveOn)],
    bombs: () => shells,
    objective: (M) => { const st = M.state_();
      if (!st.phase) return { title: 'Cut the wires on both charges', count: 'Charges', done: M.done, total: 2 };
      return st.phase === 1 ? { title: 'Hold the bridge', count: 'Attacks beaten', done: st.beaten || 0, total: 3 } : { title: 'The bridge is held' }; },
    intro: (M) => { M.say(WHO, 'Two charges on the parapets, one over each pier. Cut the wires on both before they think to use them.', 6); M.say(WHO, 'The river bank will take you most of the way in without being seen.', 4.5); },
    onBegin: (M, st) => {
      shells.length = 0; mistT = 0; MO.level.tank.visible = false; MO.level.mgw.s = MO.enemies.list.find((s) => s.mg) || null;
      ['Hale', 'Marsh'].forEach((n, i) => MO.squad.add(n, MO.player.pos.x + 1.6 + i * 1.4, MO.player.pos.z + 1.6));      // the two who joined you at the hamlet
      if (st.phase === 1) { MO.enemies.clear(); st.waveOn = false; st.lull = 5; }      // back in during the hold: the attack you fell in starts again
    },
    onBlow: (M, t, st) => {
      if (M.done < 2) { M.say(WHO, 'One set of wires cut. The other charge is over the far pier.', 4.5); return; }
      st.phase = 1; st.beaten = 0; st.waveOn = false; st.lull = 16;
      M.say(WHO, 'Both charges are dead. The bridge is ours. Now keep it: they will want it back.', 5.5); M.say(WHO, 'Ammunition is stacked at the east sandbags. Armour is on its way to you.', 5);
    },
    update: (M, dt, st) => {
      const P = MO.player, W = MO.weapon, A = MO.audio, EN = MO.enemies;
      // --- the roadblock at the east end is cleared: a checkpoint, behind the sentry box where the far gun cannot see you
      if (!st.cpE && !M.done && !st.phase && P.pos.x > 8 && P.pos.x < 22 && Math.abs(P.pos.z) < 14 && !EN.list.some((s) => s.alive && s.x > 6 && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 26)) {
        st.cpE = true; M.checkpoint({ x: 18.9, z: 5.7, yaw: 1.57 }); M.say(WHO, 'The roadblock is clear. Now the bridge: mind the gun at the far end.', 4.5); }
      if (st.phase === 1) {
        // --- the ammunition at the east sandbags: walk up to it
        st.supT = Math.max(0, (st.supT || 0) - dt);
        if (st.supT <= 0 && P.alive && Math.hypot(P.pos.x - SUP.x - 0.4, P.pos.z - SUP.z) < 2.3 && W.restock()) {
          st.supT = 20; MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
        // --- the counter-attacks
        // (the pause is for getting set: loaded, restocked, healed and back at the sandbags, you wait no longer. Until 25 December 2026 it was 17 s whatever you did, and they
        //  are another 8 s on their way: 25 s of standing there, twice)
        if (!st.waveOn) { st.lull -= dt; if (st.lull > 1.5 && st.lull < 9 && P.hp >= P.cap - 1 && W.ready() && Math.hypot(P.pos.x - SUP.x, P.pos.z - SUP.z) < 14) st.lull = 1.5; if (st.lull <= 0) wave(M, st, (st.beaten || 0) + 1); }
        else {
          st.waveT += dt; st.tellT = (st.tellT || 0) - dt;
          if (st.tellT <= 0) { st.tellT = 7; EN.shout(P.pos.x, P.pos.z, 300, P.pos.x, P.pos.z); }      // an assault keeps coming: they don't lose track of you
          const left = EN.queue.length + EN.alive(), n = st.beaten + 1;
          if (n === 3) { st.mT -= dt; if (st.mT <= 0 && left > 0) { st.mT = 5.5 + Math.random() * 3.5; const a = Math.random() * 6.28, r = 1.5 + Math.random() * 4;
            shells.push({ x: P.pos.x + Math.cos(a) * r, z: P.pos.z + Math.sin(a) * r, t: 2.6 }); A.play('flak', { x: -55, y: 3, z: P.pos.z * 0.5, vol: 0.55, pitch: 0.7 }); if (!st.mTold) { st.mTold = true; MO.hud.msg(MO.T('Mortars! Keep moving')); } } }
          if (left === 0 || (left <= 1 && st.waveT > 75) || st.waveT > 170) {
            st.waveOn = false; st.beaten = n; M.objective(); A.play('objective', { vol: 0.7 });
            if (n < 3) { st.lull = 17; MO.hud.msg(MO.T('Counter-attack beaten')); M.say(WHO, n === 1 ? 'They are falling back. Restock and get set.' : 'Held. One more like that and the armour is with you.', 4.5); }
            else { st.phase = 2; st.endT = 9; st.tankX = 60; shells.length = 0; M.say(WHO, 'Armour on the east road. You held it. Stand down.', 5); }
          }
        }
      } else if (st.phase === 2) {        // the relief: a tank comes up the east road and stops short of the bridge
        const T = MO.level.tank, was = st.tankX; st.tankX = Math.max(27, st.tankX - 4.6 * dt); T.visible = true; T.position.set(st.tankX, 0, roadZ(st.tankX)); T.rotation.y = Math.PI + Math.atan2(roadZ(st.tankX + 1) - roadZ(st.tankX - 1), 2);
        if (st.tankX > 27) { st.tkT = (st.tkT || 0) - dt; if (st.tkT <= 0) { st.tkT = 2.4; A.play('tank', { x: st.tankX, y: 1.5, z: T.position.z, vol: 1 }); }
          if (Math.random() < dt * 20) MO.fx.smoke.add({ x: st.tankX + 3, y: 0.3, z: T.position.z + (Math.random() < 0.5 ? -1.3 : 1.3), vx: 1.5, vy: 1 + Math.random(), vz: (Math.random() - 0.5), life: 1.2, size: 0.5, grow: 1.2, r: 0.09, g: 0.08, b: 0.07, a: 0.5, drag: 1.5, fade: 1 });
          MO.fx.shake = Math.max(MO.fx.shake, 0.12 * MO.sat(1 - Math.hypot(st.tankX - P.pos.x, T.position.z - P.pos.z) / 40)); }
        void was; st.endT -= dt; if (st.endT <= 0 && P.alive) M.complete(); }
      // --- mortar bombs: a thump in the west, then the bomb whistles down where you were standing. It needs a clear line to
      //     you, as in the other missions (until 25 December 2026 it hurt you through a wall, and nothing told you it was coming)
      for (let i = shells.length - 1; i >= 0; i--) { const q = shells[i]; q.t -= dt;
        if (!q.w && q.t < 1.45) { q.w = true; A.play('incoming', { x: q.x, y: 18, z: q.z, vol: 0.9, pitch: 0.8 }); }      // (heard coming down for the last second and a half, and shown: `bombs`)
        if (q.t > 0) continue; shells.splice(i, 1); const y = MO.phys.floor(q.x, 1, q.z, 0.2); MO.fx.explosion(q.x, y + 0.3, q.z, 0.9); A.play('explosion', { x: q.x, y: 1, z: q.z, vol: 1 });
        const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d < 6.5 && MO.phys.los(q.x, y + 0.6, q.z, P.pos.x, P.pos.y + 1, P.pos.z)) P.damage(50 * (1 - d / 6.5), q.x, q.z, 'mortar'); }
    },
    ambient: (M, dt) => {      // the wheel turns in the race; mist drifts on the river
      const L = MO.level, P = MO.player, g = L.mgw.s; L.wheel.rotation.x += dt * 0.55;
      if (g && g.alive && g.mg) { L.mgw.g.rotation.y = g.h; if (!M.state_().mgSaid && g.state === 'combat') { M.state_().mgSaid = true; M.say(WHO, 'Machine gun at the far end of the bridge! Stay low. Your rifle will reach him.', 4.5); } }
      mistT -= dt; if (mistT <= 0) { mistT = 0.3; const z = P.pos.z + (Math.random() - 0.5) * 80, x = riverX(z) + (Math.random() - 0.5) * 15;
        MO.fx.smoke.add({ x: x, y: 0.5 + Math.random() * 0.5, z: z, vx: 0.05, vy: 0.03, vz: 0.5, life: 7 + Math.random() * 4, size: 2.4 + Math.random() * 1.6, grow: 0.3, r: 0.2, g: 0.215, b: 0.24, a: 0.085, drag: 0.05, spin: (Math.random() - 0.5) * 0.15, fade: 1 }); }
    },
    cpLine: 'You go back in from your last checkpoint.', startLine: 'You go back in from the field.',
    doneLine: 'The bridge stands, and the column is rolling over it.'
  });
})();
