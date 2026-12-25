/* WWII: Frontline, mission 1: Night Drop. A Norman hamlet written as code with plain coordinates (x east, z south,
   metres). A cobbled lane runs north from the drop zone between hedgerow banks, past a walled farm (flak gun A),
   through a crossroads with a checkpoint, an orchard to the east (gun B), and on to a shelled church (gun C) and the
   rally point at the wayside cross.
   It plays as a fight through dug-in positions, in order, not a walk across open ground:
   - the lane is covered by a machine-gun nest, so the way to the farm is a trench across the glider field and through
     a breach in the farm wall into a small walled court (a checkpoint); the only way on from there is through the
     farmhouse, which is held: in by its west door, two lamp-lit rooms, out by the door on the yard, where the gun
     is. Its windows look onto the gun pit, and its east window onto the side of the nest;
   - gun B sits at the end of a trench that fills the only gap in the orchard wall;
   - the lane north of the crossroads is covered by a second nest; the way round is a ruined cottage whose back
     wall is the breached wall of gun C's yard;
   - the guns are spiked in order A, B, C (each one is `locked` until the one before is done); more soldiers come out
     as you reach each position (the triggers in update), on top of the reinforcements each blast brings;
   - the mission ends by holding the wayside cross for 45 seconds (`exitHold`), not by touching it.
   The beats, as intended intensity from 0 to 1 (keep a rest before each spike, and one before the last fight):
   field 0.1 (quiet: learn to move) > field trench 0.4 > court 0.15 (checkpoint) > farmhouse 0.6 > gun A and its
   reinforcements 0.8 > lane and orchard trench 0.6 > gun B 0.8 > crossroads 0.5 > ruin 0.6 > gun C 0.85 > the lane
   north 0.5 > the cross 0.2 (ammunition, a breath) > the hold 1.0.
   Overhead: every gun still standing fires tracer into the cloud, shells burst up there, two searchlights sweep,
   and transports cross in ones and twos. Trench centre lines sit on half metres so the path grid has a free cell
   down the middle. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props;
  const laneX = (z) => 2.6 * Math.sin(z * 0.031);
  const PUDDLES = [[1.2, 58, 2.2], [-1.4, 47, 1.6], [0.8, 33, 2.6], [-0.6, 21, 1.8], [2.4, 9, 1.7], [-1.5, -3, 2.8], [1.8, -10, 2.2], [-6, -8.5, 2.0], [9, -7.6, 2.4], [-0.6, -24, 2.0], [1.2, -38, 2.6], [-1.0, -52, 1.8], [0.9, -63, 2.4],
    [-14, 20, 2.6], [-22, 12, 2.0], [-25, 22, 1.7], [-11, 11, 1.5], [-18, 28, 1.6], [24, 12, 2.2], [33, 18, 1.8], [18, -40, 2.0], [-12, -40, 2.2], [-20, -47, 1.6], [-30, 50, 3.0], [-44, 58, 2.2],
    [-22.5, 45, 1.1], [-27, 40.5, 1.0], [10.5, 16.5, 1.0], [19, 11.5, 1.1], [-19, -27.5, 1.6]];
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  function paint(x, z) {
    const dl = Math.abs(x - laneX(z)), n = MO.fbm(x * 0.13 + 40, z * 0.13 + 7, 4), n2 = MO.fbm(x * 0.5, z * 0.5, 3);
    let cob = Math.max(1 - MO.smooth(2.3, 3.1, dl + (n2 - 0.5) * 0.9), (1 - MO.smooth(2.0, 2.8, Math.abs(z + 8) + (n2 - 0.5) * 0.9)) * (Math.abs(x) < 60 ? 1 : 0));
    cob = Math.max(cob, inRect(x, z, -34.5, 5.5, -6.5, 34.5, 0.8), inRect(x, z, 7, -56, 30, -30, 1.0) * 0.0, inRect(x, z, -24, -50, -8, -34, 1.5) * MO.smooth(0.35, 0.6, n));
    cob *= z < 46 || dl < 2.2 ? 1 : MO.smooth(64, 46, z) + 0.0;       // the lane turns to a mud track toward the drop zone
    let dirt = Math.max(1 - MO.smooth(4.2, 6.2, dl + (n - 0.5) * 3), 1 - MO.smooth(3.2, 5.0, Math.abs(z + 8) + (n - 0.5) * 3));
    dirt = Math.max(dirt, inRect(x, z, 18, 4, 44, 26, 3) * MO.smooth(0.3, 0.55, n), inRect(x, z, 6, -58, 32, -28, 2) * 0.8, inRect(x, z, -26, -52, -6, -32, 2), inRect(x, z, -38, 40, -22, 60, 4) * MO.smooth(0.4, 0.6, n));
    // trampled mud: the trench floors, the garden behind the crossroads houses
    dirt = Math.max(dirt, inRect(x, z, -32.5, 35, -30.5, 41, 0.4), inRect(x, z, -32.5, 39.5, -21.5, 41.5, 0.4), inRect(x, z, -23.5, 40, -21.5, 51, 0.4), inRect(x, z, 7, 15.5, 15.5, 17.5, 0.4), inRect(x, z, 13.5, 10.5, 15.5, 17.5, 0.4), inRect(x, z, 13.5, 10.5, 25, 12.5, 0.4), inRect(x, z, -26, -31, -9, -22.5, 1.2));
    const grass = MO.sat(1 - Math.max(cob, dirt));
    let low = 0.5 + (n - 0.5) * 0.22 + (n2 - 0.5) * 0.06;
    for (let i = 0; i < PUDDLES.length; i++) { const p = PUDDLES[i], d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    if (dl < 2.6) low -= 0.07 * Math.exp(-Math.pow((dl - 1.15) / 0.3, 2)) * (0.4 + n);      // wheel ruts
    return [low, 1 - cob, grass];
  }

  const WHO = 'Cpl. Dunning', WAVES = [[3, 1], [3, 2], [4, 3]], HOLD = 45, MATES = [['Hale', -3.5, 20.5], ['Marsh', 2.5, 16.5]];      // who joins you, and where he comes in from
  const SUP = { x: laneX(-70) + 0.2 - 2.6, z: -70.6 };        // ammunition stacked by the wayside cross: a resupply once the hold begins
  const BARN = [['r', -30, 12.5, 0.6, 1], ['r', -29.5, 18, 0.6, 1]];        // the two who come from the barn when you reach the court
  /* the farmhouse is most people's first fight. On top of its own two, both men from the barn come only on Veteran: one on the other levels, and none once you have
     fallen there (24 December 2026: a scripted beginner on Regular fell there about twice before the first gun) */
  const barn = () => BARN.slice(0, MO.settings.diff === 'veteran' ? 2 : MO.mission.fell() ? 0 : 1);
  const NESTS = [{ x: 1.4, z: 25.4, face: 0 }, { x: -2.0, z: -34.4, face: 0 }];      // machine-gun nests: the south lane, the lane north of the crossroads
  /* what is in the air, kept out of the saved state: shells on their way up, aircraft */
  let bursts = [], planes = [], wrecks = [], hitT = 16, hitSaid = false;
  /* soldiers who come out as you reach a position; never more than 16 standing at once. Each entry is
     [kind, x, z, facing, hears you]; combat: they already know where you are */
  const bring = (list, combat) => { const P = MO.player, EN = MO.enemies;
    for (const q of list) { if (EN.alive() >= 16) return; const s = EN.spawn(q[0], q[1], q[2], combat ? { state: 'combat' } : { face: q[3] || 0 });
      if (combat) { s.seen.x = P.pos.x; s.seen.z = P.pos.z; s.seen.t = MO.time; } else if (q[4]) s.alert(P.pos.x, P.pos.z, false); } };

  MO.missions.register({
    id: 'nightdrop', num: 1, light: 'storm', seed: 6644, title: 'Night Drop', place: 'Normandy, 6 June 1944', stamp: 'Normandy, France. 6 June 1944, 01:42',
    line: 'You came down three miles off the drop zone. The flak battery in this hamlet is tearing up the second wave. Fight through its trenches, spike its three guns, then hold the rally point.',
    views: [[-21.6, 1.6, 31.6, -18.4, 1.35, 17], [2.5, 1.6, 4, -1, 1.5, -14], [1.5, 1.65, -27, -12, 2.2, -44]],      // from inside the farmhouse, out of its window at the gun; the lane; the church yard
    paint: paint, exitHold: true, ease: 0.75,      // (ease: enemy.js, shoot: his shots at you find you a quarter less often on Recruit and Regular, as this is the mission you learn in, alone until the first gun)
    mapNotes: [[-20.5, 24, 'Farm'], [28, 29, 'Orchard'], [27, -52, 'Church'], [18, -9.5, 'Crossroads'], [-40, 70, 'Drop zone'], [-14.5, 45, 'Trench'], [19, 7.6, 'Trench'], [-19.5, -27, 'Ruin']],
    build: (b, L, rnd) => {

      // --- the south lane: hedgerow banks either side, a gate into the glider field
      const seg = (fn, side, z0, z1, off, a, c) => { for (let z = z0; z > z1; z -= 9) { const za = z, zb = Math.max(z1, z - 9); fn(b, laneX(za) + side * off, za, laneX(zb) + side * off, zb, a, c); } };
      seg(PR.hedge, 1, 78, 37, 5.6); seg(PR.hedge, -1, 78, 58, 5.6); seg(PR.hedge, -1, 53, 37, 5.6);
      PR.fence(b, laneX(58) - 5.4, 58, laneX(53) - 5.4, 53.4);
      PR.hedge(b, -62, 78, 8, 78); PR.hedge(b, -62, 78, -62, 37); PR.hedge(b, -62, 37, -37, 37); PR.hedge(b, 8, 78, 62, 78); PR.hedge(b, 62, 78, 62, 37); PR.hedge(b, 62, 37, 46, 37);
      PR.glider(b, -34, 54, 0.9);
      PR.tree(b, -8.2, 61, 1.25); PR.chute(b, -8.2, 61);
      for (const t of [[-50, 44], [-20, 70], [-55, 66], [20, 60], [40, 48], [30, 70], [52, 60], [12, 46]]) PR.tree(b, t[0], t[1], 0.9 + rnd() * 0.5, false, 'field');
      PR.crates(b, 3.2, 60, 0.3, 2); PR.crate(b, -2.6, 0, 49, 0.9, 1, 'paint_olive');

      // --- the trench across the glider field: from its mouth north, a dog-leg, then through the breach in the farm wall
      PR.trenchWall(b, -32.45, 35.3, -32.45, 41.45, -1, 0); PR.trenchWall(b, -30.55, 35.3, -30.55, 39.55, 1, 0);
      PR.trenchWall(b, -32.45, 41.45, -23.45, 41.45, 0, 1); PR.trenchWall(b, -30.55, 39.55, -21.55, 39.55, 0, -1);
      PR.trenchWall(b, -23.45, 41.45, -23.45, 49, -1, 0); PR.trenchWall(b, -21.55, 39.55, -21.55, 49, 1, 0);       // this leg stands clear of the glider's wing
      PR.duckboards(b, -31.5, 35.3, -31.5, 40.5); PR.duckboards(b, -31.5, 40.5, -22.5, 40.5); PR.duckboards(b, -22.5, 40.5, -22.5, 49.6);
      PR.sandbags(b, -24.4, 49.8, -25.6, 50.9, 3); PR.sandbags(b, -20.6, 49.8, -19.4, 50.9, 3); PR.crate(b, -18.6, 0, 50.6, 0.3, 0.8, 'paint_olive');

      // --- the farm, west of the lane (its south wall breached where the trench comes in)
      const Y = { x0: -35, x1: -6, z0: 5, z1: 35 };
      PR.wall(b, Y.x0, Y.z0, Y.x0, Y.z1, 1.7); PR.wall(b, Y.x0, Y.z1, -33.1, Y.z1, 1.7); PR.wall(b, -29.9, Y.z1, Y.x1, Y.z1, 1.7); PR.wall(b, Y.x1, Y.z1, Y.x1, 23.5, 1.5); PR.wall(b, Y.x1, 17.5, Y.x1, Y.z0, 1.5);
      for (let i = 0; i < 7; i++) b.blob('stone', 0.2 + rnd() * 0.3, -33.4 + rnd() * 3.8, 0.05, 34.2 + rnd() * 1.6, { i: i, sy: 0.6, col: 0.6 + rnd() * 0.4 });      // what the breach left
      PR.wall(b, Y.x0, Y.z0, -23, Y.z0, 1.5); PR.wall(b, -17.5, Y.z0, Y.x1, Y.z0, 1.5);
      for (const gz of [23.5, 17.5]) { b.box('stone', 0.7, 2.1, 0.7, Y.x1, 1.05, gz, { ch: 0.05 }); b.box('stone', 0.86, 0.16, 0.86, Y.x1, 2.15, gz, { ch: 0.04, col: 1.2 }); b.col(Y.x1, 1.1, gz, 0.7, 2.2, 0.7); }
      // the farmhouse is held, and is the way on: in by the door off the walled court the trench comes up in, through two
      // rooms, out by the door on the yard. (Turned half round: its own +x end is the west end, its front faces the yard.)
      PR.farmhouse(b, -22, 30.5, Math.PI, 13, 7, { shutter: 'paint_blue', chimneys: 2, lit: [1], part: [0.275, 0.5, 2], lamps: [[3.4, 0.6], [-3.2, -0.4]], wear: 0.9, cave: true,      // (well worn, part of its roof fallen in: December 2026, second pass)
        open: [['r', -0.5, 2, true], ['f', -4, 2, true], ['f', -1.25, 1.1], ['f', 2, 1.1], ['f', 4.5, 1.1], ['l', 0, 1.1]] });
      PR.wall(b, Y.x0, 27.2, -28.5, 27.2, 1.7);                                                                    // the court's north wall: no way round the house
      PR.table(b, -25.4, 32.95, 0); PR.crates(b, -27.3, 28.5, 1.5, 2); PR.barrel(b, -23.1, 33.0);                  // the west room: a signals table, stores
      b.box('stone', 1.3, 1.5, 0.8, -16.7, 0.75, 33.1, { ch: 0.04, col: 0.8 }); b.box('void', 0.8, 0.6, 0.1, -16.7, 0.5, 32.68, { ch: 0 }); b.col(-16.7, 0.75, 33.1, 1.3, 1.5, 0.8, 'stone');      // the east room: the hearth, a bed, a chair
      PR.fires.push({ x: -16.7, y: 0.3, z: 32.8, s: 0.3 }); PR.lights.push({ x: -16.7, y: 0.7, z: 32.3, c: [1, 0.45, 0.14], i: 1.6, d: 7, flicker: true });
      b.box('planks_dark', 2.0, 0.42, 0.95, -20.4, 0.21, 33.0, { ch: 0.02, col: 0.7 }); b.box('burlap', 1.9, 0.14, 0.86, -20.4, 0.48, 33.0, { ch: 0.05, col: 0.9 }); b.box('wool_grey', 1.1, 0.07, 0.9, -20.0, 0.57, 33.0, { ch: 0.03, col: 0.8 }); b.col(-20.4, 0.29, 33.0, 2.0, 0.58, 0.95, 'wood');
      b.box('planks_dark', 0.42, 0.45, 0.42, -16.6, 0.225, 28.4, { ch: 0.02, col: 0.6 }); b.box('planks_dark', 0.42, 0.5, 0.06, -16.6, 0.7, 28.2, { ch: 0.01, col: 0.6 }); b.col(-16.6, 0.48, 28.35, 0.42, 0.95, 0.5, 'wood');
      PR.barn(b, -30, 15, Math.PI / 2, 13, 8.5);
      PR.well(b, -11.5, 28); PR.cart(b, -10.5, 9.5, 0.5); PR.crates(b, -24.5, 8, 0.1, 4); PR.barrel(b, -8, 12.5); PR.barrel(b, -8.6, 13.2); PR.jerry(b, -9.2, 12.4, 0.4);
      PR.sandbagRing(b, -18, 17, 3.5, Math.PI / 2, 4);
      PR.crates(b, -33.6, 30.2, 0.2, 3); PR.barrel(b, -29.6, 26.2); PR.sandbags(b, -27.6, 22.6, -24.4, 22.8, 3); PR.sandbags(b, -13.2, 24.2, -13.4, 21.4, 3);
      PR.tree(b, -33.3, 24.4, 1.1); PR.truck(b, 3.6 + laneX(27), 27, Math.PI + 0.05);
      // --- the nest that covers the south lane
      PR.mgNest(b, NESTS[0].x, NESTS[0].z, NESTS[0].face); PR.wireCoil(b, -2.6, 28.6, -5.2, 29.4); PR.hedgehog(b, -3.4, 30.6);

      // --- the crossroads
      PR.sandbags(b, 2.9, -3.2, 6.8, -3.4, 4); PR.sandbags(b, 6.8, -3.4, 7.0, -5.6, 4); PR.sandbags(b, -3.2, -12.2, -6.6, -12.4, 4); PR.sandbags(b, -6.6, -12.4, -6.8, -10.6, 3);
      PR.lamp(b, 4.4, -12.0, -2.2, 3.6); PR.signpost(b, -4.0, -3.8, 0.4);
      PR.hedgehog(b, -1.9, -17.5); PR.hedgehog(b, 1.6, -18.4); PR.wireCoil(b, 3.4, -17.6, 6.4, -18.2); PR.wireCoil(b, -3.6, -17.8, -7.0, -17.0);
      PR.house(b, 15, -17.5, 0, 10, 6.5, { mat: 'plaster', lit: [1], shutter: 'paint_red', wear: 0.95, burnt: 0, cave: true });      // (second pass: old and stained, its plaster coming away, part of its roof in)
      PR.house(b, -17, -18.5, 0, 11, 7, { mat: 'stone', lit: [], shutter: 'paint_dark', chimneys: 2, wear: 1, burnt: 1, shell: true });      // (burnt out to its walls; nothing could see over it before or after)
      PR.wall(b, 7.5, -14.2, 7.5, -28, 1.4); PR.wall(b, -8.5, -14.6, -8.5, -30, 1.4);
      PR.hedge(b, 62, -4.4, 62, 37); PR.hedge(b, -62, -4.4, -62, 37); PR.hedge(b, 62, -11.6, 62, -78); PR.hedge(b, -62, -11.6, -62, -78);
      PR.hedge(b, -36.5, 2.4, -62, 2.6, 2.8, 1.8); PR.hedge(b, 50, -11.8, 22, -12.2, 2.8, 1.8); PR.hedge(b, -26.5, -12.4, -60, -12.0, 2.8, 1.8);
      PR.crates(b, 9.5, -4.6, 1.2, 3); PR.barrel(b, -8.2, -6.2); PR.barrel(b, -9.0, -5.6, 'paint_red');
      // --- the ruined cottage behind the west house: the way round the second nest. Its back is the wall of gun C's yard.
      PR.ruin(b, -24, -31, -15, -23.6, { n: false, s: [[-21.5, -19.5]], w: [[-28.5, -26.5]] });
      PR.table(b, -17.2, -25.6, 0.5); PR.crates(b, -22.8, -25.2, 0.4, 2); PR.barrel(b, -12.6, -24.4); PR.crates(b, -10.4, -28.6, 0.2, 3);
      PR.fires.push({ x: -22.7, y: 0.15, z: -29.7, s: 0.45 }); PR.lights.push({ x: -22.5, y: 0.9, z: -29.3, c: [1, 0.5, 0.18], i: 2.6, d: 9, flicker: true });

      // --- the orchard, east of the lane; a trench fills the gap in its wall and runs to gun B
      PR.wall(b, 6.8, 36.5, 6.8, 19, 1.3); PR.wall(b, 6.8, 13.5, 6.8, -2.6, 1.3); PR.wall(b, 6.8, 36.5, 46, 36.5, 1.3); PR.wall(b, 6.8, -2.6, 50, -2.4, 1.3); PR.wall(b, 50, -2.4, 50, 36.5, 1.3);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const tx = 12 + i * 6.6 + (rnd() - 0.5) * 1.6, tz = 1.5 + j * 7.2 + (rnd() - 0.5) * 1.6; if (Math.hypot(tx - 30, tz - 15) < 7.5 || Math.hypot(tx - 39, tz - 21) < 4) continue;
        if (tx < 26 && tz > 7.2 && tz < 20.8) continue; PR.tree(b, tx, tz, 0.72 + rnd() * 0.25, false, 'apple'); }
      PR.trenchWall(b, 7.6, 15.55, 13.55, 15.55, 0, -1); PR.trenchWall(b, 7.6, 17.45, 15.45, 17.45, 0, 1);
      PR.trenchWall(b, 15.45, 17.45, 15.45, 12.45, 1, 0); PR.trenchWall(b, 13.55, 15.55, 13.55, 10.55, -1, 0);
      PR.trenchWall(b, 13.55, 10.55, 23.5, 10.55, 0, -1); PR.trenchWall(b, 15.45, 12.45, 23.5, 12.45, 0, 1);
      PR.duckboards(b, 7.2, 16.5, 14.5, 16.5); PR.duckboards(b, 14.5, 16.5, 14.5, 11.5); PR.duckboards(b, 14.5, 11.5, 24, 11.5);
      PR.sandbagRing(b, 30, 15, 3.5, -Math.PI / 2, 4);
      PR.tent(b, 39.5, 22, 0.4); PR.table(b, 36.5, 9.5, 1.1); PR.crates(b, 24.5, 22.5, 0.5, 5); PR.barrel(b, 35, 21); PR.jerry(b, 34.2, 21.4, 1.2); PR.jerry(b, 34.4, 20.7, 0.2);

      // --- the church and the north lane
      PR.church(b, 21, -43, -Math.PI / 2);
      PR.wall(b, 6.2, -30, 6.2, -41, 1.2); PR.wall(b, 6.2, -46, 6.2, -60, 1.2); PR.wall(b, 6.2, -60, 44, -60, 1.2); PR.wall(b, 7.5, -28.4, 44, -28.4, 1.2);
      for (let i = 0; i < 12; i++) PR.grave(b, 8.6 + (i % 3) * 2.5 + (rnd() - 0.5) * 0.5, -33 - Math.floor(i / 3) * 6.4 + (rnd() - 0.5), Math.PI / 2);
      PR.tree(b, 12, -56, 1.3, true); PR.tree(b, 15.5, -32, 1.0);
      PR.wall(b, -26, -31, -26, -53, 1.3); PR.wall(b, -26, -53, -6.4, -53, 1.3); PR.wall(b, -6.4, -53, -6.4, -45.5, 1.3); PR.wall(b, -6.4, -40, -6.4, -31, 1.3);
      PR.wall(b, -26, -31, -19.4, -31, 1.3); PR.wall(b, -16.6, -31, -8.5, -31, 1.3);       // the yard's south wall, breached inside the ruin
      for (let i = 0; i < 6; i++) b.blob('stone', 0.2 + rnd() * 0.3, -19.6 + rnd() * 3.2, 0.05, -31.6 + rnd() * 1.4, { i: i, sy: 0.6, col: 0.6 + rnd() * 0.4 });
      PR.sandbagRing(b, -16, -42.5, 3.5, Math.PI / 2, 4);
      PR.truck(b, -20, -35, Math.PI / 2 + 0.1); PR.crates(b, -22.5, -48.5, 0.2, 4); PR.lamp(b, -8.0, -47.6, -1.6, 3.4); PR.barrel(b, -9, -34); PR.barrel(b, -9.8, -33.4);
      // --- the nest that covers the lane from the crossroads north
      PR.mgNest(b, NESTS[1].x, NESTS[1].z, NESTS[1].face);
      seg(PR.hedge, 1, -62, -78, 5.4); seg(PR.hedge, -1, -55, -78, 5.4);
      PR.hedge(b, 8, -78, 62, -78); PR.hedge(b, -8, -78, -62, -78);
      // the rally point: a wayside cross and a hooded blue lamp
      const ex = L.exit = { x: laneX(-70) + 0.2, z: -70 };
      b.box('stone', 1.5, 0.5, 1.5, ex.x + 3.6, 0.25, ex.z - 1, { ch: 0.05 }); b.box('stone', 1.0, 0.4, 1.0, ex.x + 3.6, 0.7, ex.z - 1, { ch: 0.05 }); b.box('stone', 0.26, 2.8, 0.26, ex.x + 3.6, 2.3, ex.z - 1, { ch: 0.04, col: 1.1 }); b.box('stone', 1.3, 0.26, 0.26, ex.x + 3.6, 3.0, ex.z - 1, { ch: 0.04, col: 1.1 });
      b.col(ex.x + 3.6, 1.5, ex.z - 1, 1.5, 3, 1.5); b.sph('glow_blue', 0.06, ex.x + 3.6, 1.05, ex.z - 0.4, { seg: 6, seg2: 4 });
      PR.lights.push({ x: ex.x + 3.0, y: 1.2, z: ex.z - 0.2, c: [0.25, 0.5, 1], i: 2.2, d: 10 });
      PR.crate(b, SUP.x, 0, SUP.z, 0.1, 1.0, 'paint_olive'); PR.crate(b, SUP.x + 0.95, 0, SUP.z - 0.1, -0.2, 0.9, 'paint_olive'); PR.crate(b, SUP.x + 0.4, 0.62, SUP.z - 0.05, 0.4, 0.8, 'paint_olive');      // the stick's supply bundle
      // something to hold the cross from: a wall across the west half of the lane, a second across the east half behind it,
      // so the way in is a dog-leg wide enough for the path grid (the squad and whoever attacks come through it too)
      PR.sandbags(b, ex.x - 2.65, ex.z + 4.7, ex.x + 0.55, ex.z + 4.7, 3); PR.sandbags(b, ex.x + 0.6, ex.z + 1.9, ex.x + 2.8, ex.z + 1.9, 3);
      PR.crate(b, ex.x + 3.7, 0, ex.z + 3.6, 0.06, 1, 'paint_olive'); PR.crate(b, ex.x + 3.65, 0, ex.z + 2.8, -0.05, 1); PR.crate(b, ex.x + 3.68, 0.6, ex.z + 3.2, 0.3, 0.85, 'paint_olive');

      // --- telegraph poles along the lane, wires sagging between them
      let prev = null;
      for (let z = 70; z >= -66; z -= 22.6) { const px = laneX(z) + 3.7, ry = 0.1; if (Math.abs(z + 8) < 6) { prev = null; continue; } PR.pole(b, px, z, ry);
        if (prev) for (const s of [-0.75, 0.75]) PR.wire(b, prev[0] + s, 7.66, prev[1], px + s, 7.66, z, 0.9); prev = [px, z]; }

      /* the guns, in order: each is locked, and its marker hidden, until the one before it is spiked */
      const gun = (id, i, x, z, ry) => ({ id: id, label: id, kind: 'flak', x: x, z: z, ry: ry, locked: (M) => M.done < i, hidden: (M) => M.done < i });
      L.targets = [gun('A', 0, -18, 17, 1.0), gun('B', 1, 30, 15, -1.3), gun('C', 2, -16, -42.5, 2.4)];
      L.spawn = { x: -27, z: 67, yaw: -0.22 };      // the glider field, behind the hedgerow: a quiet start, the trench mouth ahead
      /* soldiers on the map at the start: kind, post, and a patrol route if they walk one (mg: a machine-gunner) */
      L.posts = [
        { k: 'r', x: NESTS[0].x, z: NESTS[0].z - 0.1, face: NESTS[0].face, mg: true }, { k: 'r', x: 0.5, z: 21, path: [[0.5, 21], [-1, 6], [0.8, 21]] },
        { k: 'r', x: -28.5, z: 40.5, face: 1.57 }, { k: 'r', x: -31.5, z: 37.4, face: 0 },
        { k: 'r', x: -9, z: 20.5, face: 1.5 }, { k: 'r', x: -24.5, z: 29.5, face: -1.57 }, { k: 'r', x: -17.5, z: 30.5, face: 3.14 }, { k: 's', x: -21, z: 14, face: 0.8 },      // the gate; one in each room of the farmhouse; the gun
        { k: 's', x: 4.8, z: -5.2, face: 0.2 }, { k: 'r', x: -4.6, z: -10.8, face: 0.1 },
        { k: 'r', x: 27.5, z: 18, face: -1.2 }, { k: 'r', x: 33, z: 12.5, face: -2.4 }, { k: 'r', x: 16, z: 28, path: [[16, 28], [42, 30], [44, 4], [28, 5]] },
        { k: 'r', x: NESTS[1].x, z: NESTS[1].z - 0.1, face: NESTS[1].face, mg: true },
        { k: 'r', x: -13.5, z: -40, face: 1.6 }, { k: 's', x: -19, z: -45, face: 0.6 }, { k: 'r', x: 10, z: -45, path: [[10, -45], [10, -55], [3, -50], [3, -42], [10, -38]] }
      ];
      /* where reinforcements come from, tried in order of distance from the player (never the nearest) */
      L.gates = [{ x: laneX(-74), z: -74 }, { x: 58, z: -8 }, { x: -58, z: -8 }, { x: -36, z: 46 }, { x: 40, z: 33 }];

      // --- December 2026: the hamlet has been fought over: shell holes across the fields, a lorry burning at the
      //     crossroads, cars burnt out in the lanes, rubble and kit in the yards, a tree down in the orchard. All of it from
      //     a stream of its own (PR.apart), clear of the trenches, the lane north, the west road, the posts and patrols
      PR.apart(6645, () => {
        for (const [cx, cz, r] of [[-45, 60, 1.8], [-15, 66, 1.5], [-52, 47, 1.6], [24, 56, 1.7], [46, 66, 1.5], [-46, 24, 1.6], [-50, 12, 1.3], [-14, 8, 1.3], [20, 26, 1.5], [40, 12, 1.3], [25, 3, 1.2],
          [10, -10, 1.2], [-10, -2, 1.4], [-12, -48, 1.3], [17, -55, 1.3], [-15, -63, 1.5], [15, -68, 1.4], [-32, -66, 1.6], [-44, -30, 1.7], [44, -30, 1.6], [52, 20, 1.4]]) PR.crater(b, cx, cz, r);
        // the farmyard and the court: rubble off the farm's walls, a dead man's kit, burnt timber by the barn
        PR.rubble(b, -12, 14, 0.9, { h: 0.7 }); PR.litter(b, -20, 22, 4, 14); PR.kit(b, -14, 22.5); PR.timber(b, -27.5, 7.5, 0.5, 3); PR.litter(b, -27, 31, 2.5, 8);
        // the south lane: a staff car burnt out on the verge
        PR.wreckCar(b, laneX(48) + 3, 48, 0.15);
        // the orchard: a tree brought down by the shelling, litter round the gun
        PR.fallenTree(b, 36, 32, 1.4, 7, 0.75); PR.litter(b, 28, 20, 5, 16); PR.kit(b, 33, 17.5); PR.timber(b, 18, 22.5, 1.1, 2);
        // the crossroads: a lorry burning on the east road, a car burnt out on the west road, a cart overturned for cover
        PR.wreckTruck(b, 22, -7.8, Math.PI / 2 + 0.1, { fire: true, fs: 1.7 }); PR.wreckCar(b, -12, -9.2, -1.3);
        PR.cart(b, 4.5, 6, 1.2); PR.litter(b, 0, -6, 5, 16); PR.kit(b, -5, -4.5); PR.rubble(b, 12.2, -12.3, 0.8, { h: 0.6, mat: 'plaster' });
        // the church: what the shelling brought down outside the nave, timber, a gravestone's worth of stone
        PR.rubble(b, 36, -36.6, 1.2, { h: 0.8 }); PR.rubble(b, 32, -50.4, 1.0, { h: 0.7 }); PR.timber(b, 27, -35, 0.2, 3); PR.litter(b, 30, -43, 6, 14);
        PR.rubble(b, -23, -40, 1.0, { h: 0.75, col: true }); PR.kit(b, -11, -38);
        // the lane north: a lorry burnt out on the verge (not burning), litter
        PR.wreckTruck(b, 0.9, -52, Math.PI + 0.06, { mat: 'wreck_olive' }); PR.litter(b, -2, -64, 4, 12);
      });

    },
    after: (L, S) => {
      L.mg = NESTS.map((n) => { const g = PR.mgGun(); g.position.set(n.x + Math.sin(n.face) * 0.85, 0.77, n.z + Math.cos(n.face) * 0.85); g.rotation.y = n.face; S.add(g); return { g: g, s: null, x: n.x, z: n.z }; });
      L.beams = [PR.skyBeam(S, -150, -170), PR.skyBeam(S, 190, -60)];
      planes = [0, 1, 2].map((i) => ({ g: PR.plane(S), t: 3 + i * 7, on: false, hit: false, vy: 0, x: 0, z: 0, y: 0, dx: 0, dz: 1 }));
    },
    exitLabel: 'Rally',
    lean: () => (MO.mission.state_().holding ? 0.25 : 1),      // (squad.js: the last hold is not won by standing still)
    marks: (M) => [{ x: SUP.x + 0.4, z: SUP.z, y: 1.7, label: MO.T('Ammunition'), opt: true, get hide() { return !M.state_().holding; } }],
    objective: (M) => (M.done < 3 ? { title: ['Spike the gun in the farmyard', 'Spike the gun in the orchard', 'Spike the gun by the church'][M.done], count: 'Guns', done: M.done, total: 3 }
      : { title: M.state_().holding ? 'Hold the rally point' : 'Reach the rally point' }),
    intro: (M) => { M.say(WHO, 'You are down and in one piece. Good. The battery in that hamlet is cutting the second wave to bits.', 5.5); M.say(WHO, 'Three guns, all dug in. The farmyard first, then the orchard, then the one by the church.', 5.5); M.say(WHO, 'A machine gun covers the lane. Take the trench across the field: it runs into the farm.', 5.5); },
    onBegin: (M, st) => {
      const L = MO.level; bursts.length = 0; wrecks.length = 0; hitT = 16; MO.hud.clock('');
      for (const n of L.mg) n.s = MO.enemies.list.find((s) => s.mg && Math.hypot(s.x - n.x, s.z - n.z) < 1.5) || null;
      if (st.holding) { st.holdT = HOLD; MO.enemies.wave(3, 1); }       // back in at the cross: the hold starts again
      if (st.t1 && !M.done) bring(barn());                                // back in at the court: the two from the barn are on their way again
      for (let i = 0; i < (st.squad || 0); i++) MO.squad.add(MATES[i][0], MO.player.pos.x + 1.5 + i, MO.player.pos.z + 1.5);      // whoever had joined you is still with you
    },
    onBlow: (M, t, st) => {
      const w = WAVES[M.done - 1] || WAVES[2]; MO.enemies.wave(w[0], w[1]); M.alarm(t);
      if (M.done >= 3) { M.openExit(); M.say(WHO, 'That is all three. Rally at the wayside cross, north end of the lane. Move!', 5.5); }
      else if (M.done === 1) { bring([['r', 11.5, 16.5, -1.57], ['r', 19.5, 11.5, -1.57]]); M.say(WHO, 'One gun down, and now they know. The orchard next: a trench runs in through the gap in its wall.', 5.5); }
      else { bring([['r', -17.5, -27, 2.4], ['r', -21.5, -29.2, 0.3]]); M.say(WHO, 'Two down. Another machine gun covers the lane north. Go round by the west, through the ruined cottage.', 6); }
      if (M.done < 3) { const m = MATES[M.done - 1]; st.squad = M.done; MO.squad.add(m[0], m[1], m[2], true);       // the blast brings one of ours in: he is with you from here on
        M.say('Pvt. ' + m[0], M.done === 1 ? 'Hale, second platoon! Saw the gun go up. I am with you.' : 'Marsh! Came down in the orchard wall. Lead on.', 4); }
    },
    update: (M, dt, st) => {
      const P = MO.player, L = MO.level, x = P.pos.x, z = P.pos.z, n0 = L.mg[0].s;
      if (!st.mgSaid && n0 && n0.alive && n0.mg && n0.state === 'combat') { st.mgSaid = true; M.say(WHO, 'Machine gun! Get off the lane. Use the trench.', 3.5); }
      // --- more of them come out as you reach each position
      // the walled court where the trench comes up: a checkpoint, and two more come from the barn, in through the house's yard door
      if (!st.t1 && M.done === 0 && x < -28.6 && z < 34.4 && z > 27.6) { st.t1 = true; M.checkpoint({ x: -31.5, z: 33.9, yaw: 0 }); bring(barn());
        M.say(WHO, 'That farmhouse is held. Clear it room by room: the gun is in the yard beyond.', 4.5); }
      if (!st.t2 && M.done === 1 && x > 8 && x < 26 && z > 9.5 && z < 18.5) { st.t2 = true; bring([['s', 38, 20.5], ['r', 36.5, 23]], true); }                  // the orchard trench: two from the tent
      if (!st.t3 && M.done === 2 && x > -24.5 && x < -14.5 && z > -31.5 && z < -23.4) { st.t3 = true; bring([['r', -3, -42.5], ['s', -2, -44.2]], true); }      // the ruin: two in through the yard gate
      // --- the rally point: reach the cross, then hold it
      if (M.exitOpen()) { const ex = L.exit, d = Math.hypot(x - ex.x, z - ex.z);
        if (!st.holding) { if (d < 6.5 && P.alive) { st.holding = true; st.holdT = HOLD; M.checkpoint({ x: ex.x - 0.6, z: ex.z + 3.2, yaw: 3.14 }); MO.enemies.wave(3, 1); MO.enemies.shout(x, z, 300, x, z);
          M.say(WHO, 'Hold the cross. There is ammunition stacked by it. The rest of the stick is coming up the lane.', 5); M.objective(); } }
        else if (st.holdT > 0) {
          // the supply bundle by the cross: walk up to it (the breath before the last fight)
          st.supT = Math.max(0, (st.supT || 0) - dt);
          if (st.supT <= 0 && P.alive && Math.hypot(x - SUP.x - 0.4, z - SUP.z) < 2.3 && MO.weapon.restock()) { st.supT = 20; MO.hud.msg(MO.T('Ammunition restocked')); MO.audio.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
          if (!st.relief && st.holdT < 15) { st.relief = true; ['Reyes', 'Cole', 'Finn'].forEach((n, i) => MO.squad.add(n, laneX(-42) + i - 1, -42 - i * 1.6, true)); }      // the rest of the stick, up the lane
          if (d < 24) st.holdT -= dt; else if (!(st.warnT > MO.time)) { st.warnT = MO.time + 6; MO.hud.msg(MO.T('Stay near the cross')); }
          const s = Math.max(0, Math.ceil(st.holdT)); MO.hud.clock(MO.T('Hold: {t}', { t: '0:' + (s < 10 ? '0' : '') + s }));
          if (st.holdT <= 0) { MO.hud.clock(''); st.endT = 3.5; M.say(WHO, 'Friendlies on the lane. The guns are quiet. Good work.', 4); } }
        else { st.endT -= dt; if (st.endT <= 0 && P.alive) M.complete(); } }
    },
    ambient: (M, dt) => {
      const L = MO.level, t = MO.time, F = MO.fx;
      // --- every gun still standing fires a clip of tracer into the cloud; the shells burst up there
      for (const g of L.targets) { if (g.planted) continue; g.ft = (g.ft === undefined ? 1.5 + Math.random() * 4 : g.ft) - dt;
        if (g.ft <= 0) { g.ft = 4 + Math.random() * 5; g.fn = 5; g.fs = 0; MO.audio.play('flak', { x: g.x, y: 3, z: g.z, vol: 0.7 }); }
        if (g.fn > 0) { g.fs -= dt; if (g.fs <= 0) { g.fs = 0.13; g.fn--;
          const el = 0.62 + (Math.random() - 0.5) * 0.05, ya = (g.ry || 0) + (Math.random() - 0.5) * 0.05, dx = Math.sin(ya) * Math.cos(el), dy = Math.sin(el), dz = Math.cos(ya) * Math.cos(el), V = 150, life = 1.3 + Math.random() * 0.5, ox = g.x + dx * 2, oy = 2.5, oz = g.z + dz * 2;
          F.add.add({ x: ox, y: oy, z: oz, vx: dx * V, vy: dy * V, vz: dz * V, life: life, size: 0.75, r: 3.4, g: 2.1, b: 0.8, kind: 1 });
          if (g.fn % 2 === 0) F.light(g.x, 3.5, g.z, [1, 0.7, 0.4], 14, 30, 0.1);
          bursts.push({ t: life, x: ox + dx * V * life, y: oy + dy * V * life, z: oz + dz * V * life }); } } }
      for (let i = bursts.length - 1; i >= 0; i--) { const q = bursts[i]; q.t -= dt; if (q.t > 0) continue; bursts.splice(i, 1);
        F.add.add({ x: q.x, y: q.y, z: q.z, life: 0.22, size: 8, grow: 45, r: 5, g: 3.6, b: 1.8 }); F.smoke.add({ x: q.x, y: q.y, z: q.z, vx: 2, vy: 0.5, life: 5, size: 7, grow: 1.6, r: 0.03, g: 0.03, b: 0.035, a: 0.45, fade: 1 }); }
      // --- each nest's gun follows its gunner
      for (const n of L.mg) if (n.s && n.s.alive && n.s.mg) n.g.rotation.y = n.s.h;
      // --- searchlights on the cloud, transports crossing
      L.beams[0].rotation.set(0.55 + 0.3 * Math.sin(t * 0.07 + 1), 0, -(0.5 + 0.3 * Math.sin(t * 0.11)));
      L.beams[1].rotation.set(0.25 + 0.3 * Math.sin(t * 0.09), 0, 0.55 + 0.3 * Math.sin(t * 0.06 + 2));
      hitT -= dt;
      for (const p of planes) {
        if (!p.on) { p.t -= dt; if (p.t <= 0) { const a = -0.9 + Math.random() * 0.8, off = (Math.random() - 0.5) * 240; p.dx = Math.sin(a); p.dz = -Math.cos(a); p.x = -p.dx * 430 + p.dz * off; p.z = -p.dz * 430 - p.dx * off; p.y = 150 + Math.random() * 70; p.vy = 0; p.hit = false; p.on = true; p.g.visible = true; p.g.rotation.set(0, Math.atan2(p.dx, p.dz), 0); } continue; }
        const sp = p.hit ? 62 : 78; p.x += p.dx * sp * dt; p.z += p.dz * sp * dt; p.g.position.set(p.x, p.y, p.z);
        // now and then the flak finds one: it burns, rolls, falls away and goes in beyond the hedges
        if (!p.hit && hitT <= 0 && Math.hypot(p.x, p.z) < 170 && L.targets.some((g) => !g.planted)) { p.hit = true; hitT = 55 + Math.random() * 50;
          F.add.add({ x: p.x, y: p.y, z: p.z, life: 0.35, size: 16, grow: 70, r: 6, g: 4, b: 1.6 }); MO.audio.play('explosion_far', { x: p.x, y: p.y, z: p.z, vol: 0.7, delay: 0.5 });
          if (!hitSaid && !MO.mp) { hitSaid = true; M.say(WHO, 'They hit one. That is what those guns are doing. Keep going.', 4.5); } }
        if (p.hit) { p.vy -= 13 * dt; p.y += p.vy * dt; p.g.rotation.z += 0.3 * dt; p.g.rotation.x = Math.min(0.55, p.g.rotation.x + 0.13 * dt);
          F.add.add({ x: p.x + (Math.random() - 0.5) * 5, y: p.y + (Math.random() - 0.5) * 2, z: p.z + (Math.random() - 0.5) * 5, vx: -p.dx * 12, vy: 3, vz: -p.dz * 12, life: 0.5 + Math.random() * 0.6, size: 6 + Math.random() * 5, grow: -4, r: 4.6, g: 1.9, b: 0.4, a: 1, fade: 1 });
          if (Math.random() < 0.4) F.smoke.add({ x: p.x, y: p.y, z: p.z, vx: -p.dx * 6, vy: 1, vz: -p.dz * 6, life: 5 + Math.random() * 3, size: 6, grow: 2.6, r: 0.02, g: 0.02, b: 0.022, a: 0.55, fade: 1 });
          if (p.y < 5) { p.on = false; p.g.visible = false; p.t = 22 + Math.random() * 20; wrecks.push({ x: p.x, z: p.z, t: 26 });
            F.add.add({ x: p.x, y: 8, z: p.z, life: 0.8, size: 40, grow: 150, r: 6, g: 3.2, b: 1 }); MO.audio.play('explosion_far', { x: p.x, y: 2, z: p.z, vol: 1, delay: Math.min(2.5, Math.hypot(p.x - MO.player.pos.x, p.z - MO.player.pos.z) / 340) }); F.shake = Math.max(F.shake, 0.3); }
          continue; }
        if (Math.hypot(p.x, p.z) > 470) { p.on = false; p.g.visible = false; p.t = 9 + Math.random() * 16; } }
      for (let i = wrecks.length - 1; i >= 0; i--) { const w = wrecks[i]; w.t -= dt; if (w.t <= 0) { wrecks.splice(i, 1); continue; }       // what burns where it came down
        if (Math.random() < dt * 14) F.add.add({ x: w.x + (Math.random() - 0.5) * 16, y: 2 + Math.random() * 4, z: w.z + (Math.random() - 0.5) * 16, vy: 5 + Math.random() * 5, life: 0.8 + Math.random() * 0.7, size: (8 + Math.random() * 6) * Math.min(1, w.t / 8), grow: -4, r: 3.8, g: 1.5, b: 0.3, a: 0.9, fade: 1 }); }
    },
    cpLine: 'You go back in from your last checkpoint.', startLine: 'You go back in from the drop zone.',
    doneLine: 'The battery is silent. The second wave is coming in clean.', par: [600, 840]
  });
})();
