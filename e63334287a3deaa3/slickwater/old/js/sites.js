/* Slickwater: the named places as real places. Runs once, right after city.js, before anything is drawn: it clears a
   rectangle of a generated lot (buildings, props, parking) and puts hand-placed boxes and props there. It is still only
   data: stream.js draws it, and collision, sight, people and the minimap read the same boxes as everywhere else.

   SW.sites.<name> = the points jobs use, in world metres (see DESIGN.md, "Named places are real places"):
     pier    { giver, car }                          garage { giver, car, bay, order }        diner { giver, car, van }
     lookout { car, zone, gull, guards, out }        depot  { car, zone, gate, ledger, guards, out }
   giver { x, z, yaw } is where the person stands; stand where the player is put to play a job again; car { x, z, yaw } where the player's own car waits; zone { x0, z0, x1, z1 }
   the ground where being seen counts; guards a list of closed loops [[x, z, seconds to stop], ...].

   Boxes: { x0, z0, x1, z1, h, kind, wall, seed, front, thin }. front (0 south, 1 east, 2 north, 3 west) picks the face with
   the doors; thin marks walls, hedges and crates, which the far backdrop leaves out; paved: no apron
   round it, the site lays its own ground (the 'pave' props). The lots' own coordinates (u, w) below run
   0..80 from the lot's south-west corner; u is x, w is z, and the street in front of every place is on the south side. */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, CH = C.CH, RD = SW.TUNING.world.road, S = SW.sites = {};
  const PI = Math.PI;
  let ch, X, Z;                                              // the chunk being worked on and its lot's corner
  const lot = (i, j) => { ch = C.chunk(i, j); X = i * CH + RD; Z = j * CH + RD; };
  /* Take out whatever the generator put in the rectangle u0..u1, w0..w1 (a building that only touches it goes too). */
  function clear(u0, w0, u1, w1) {
    const x0 = X + u0, z0 = Z + w0, x1 = X + u1, z1 = Z + w1, inR = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1, over = (b) => b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1;
    ch.buildings = ch.buildings.filter((b) => !over(b)); ch.boxes = ch.boxes.filter((b) => !over(b));
    ch.props = ch.props.filter((p) => !inR(p)); ch.circles = ch.circles.filter((c) => !inR(c));
    ch.parking = ch.parking.filter((p) => !(p.x > x0 - 1.8 && p.x < x1 + 1.8 && p.z > z0 - 3 && p.z < z1 + 3));
  }
  function put(kind, u0, w0, u1, w1, h, o) { const b = Object.assign({ x0: X + u0, z0: Z + w0, x1: X + u1, z1: Z + w1, h: h, kind: kind, wall: 'wallF', seed: 7, paved: true }, o || {}); ch.buildings.push(b); ch.boxes.push(b); return b; }
  const wall = (u0, w0, u1, w1, h) => put('wall', u0, w0, u1, w1, h || 2.5, { thin: true });
  const hedge = (u0, w0, u1, w1) => put('hedge', u0, w0, u1, w1, 1.9, { thin: true });
  const crate = (u, w, s, h) => put('crate', u, w, u + (s || 1.8), w + (s || 1.8), h || 1.9, { thin: true, seed: (u * 7 + w * 3) | 0 });
  const box40 = (u, w, along, h, wl) => put('container', u, w, u + (along ? 6.1 : 2.5), w + (along ? 2.5 : 6.1), h || 2.6, { wall: wl || 'carB', seed: (u + w * 5) | 0 });
  const pave = (u0, w0, u1, w1, key) => ch.props.push({ type: 'pave', x: X + (u0 + u1) / 2, z: Z + (w0 + w1) / 2, x0: X + u0, z0: Z + w0, x1: X + u1, z1: Z + w1, key: key || 'walk' });
  const sign = (text, u, w, y, h, bg, col) => ch.props.push({ type: 'sign', text: text, x: X + u, z: Z + w, y: y, h: h, yaw: PI, bg: bg || 'ink', col: col || 'paper' });
  const tree = (u, w, s) => { ch.props.push({ type: 'tree', x: X + u, z: Z + w, yaw: u, s: s || 0.9 }); ch.circles.push({ x: X + u, z: Z + w, r: 0.4 }); };
  const at = (u, w, yaw) => ({ x: X + u, z: Z + w, yaw: yaw === undefined ? PI : yaw });
  const loop = (pts) => pts.map((p) => [X + p[0], Z + p[1], p[2] || 0]);
  const zone = (u0, w0, u1, w1) => ({ x0: X + u0, z0: Z + w0, x1: X + u1, z1: Z + w1 });

  // ---- Pier 4: the ferry hut, and a bay for the player's own car
  lot(4, 1); clear(22, 0.2, 78, 15);
  pave(24, 0, 70, 14); put('shop', 42, 5.5, 51, 11.5, 3.9, { wall: 'wallA', seed: 2, front: 0 }); sign('PIER 4', 46.5, 5.4, 4.75, 0.95, 'clothB');
  S.pier = { giver: at(48.8, 2.6), car: at(61, 6), stand: at(47.6, 0.6, 0) };

  // ---- Odell's Garage: a forecourt open to the street with two bays, the garage behind it
  lot(1, 6); clear(2, -2.8, 62, 41);
  pave(4, 0, 60, 18, 'road'); put('warehouse', 10, 18, 44, 36, 6.4, { wall: 'wallC', seed: 9, front: 0 }); sign("ODELL'S GARAGE", 27, 17.9, 7.3, 1.25, 'carB');
  crate(46.5, 19, 1.8, 1.9); crate(46.5, 21.2, 1.8, 1.4); wall(60, 0.4, 60.4, 36, 1.2);
  S.garage = { giver: at(46.6, 16.4), car: at(55, 12), bay: at(40, 9), order: at(14, 9), stand: at(45.6, 14.2, 0) };

  // ---- The Brine Diner: a low diner with a car park beside it
  lot(5, 3); clear(28, 0.2, 80, 24);
  pave(30, 0, 78, 21); put('shop', 33, 5, 57, 17, 4.9, { wall: 'wallF', seed: 0, front: 0 }); sign('THE BRINE DINER', 45, 4.9, 5.85, 1.1, 'carA');
  S.diner = { giver: at(41.8, 2.4), car: at(75, 10), van: at(65, 10), stand: at(41, 0.4, 0) };

  /* ---- Gull Lookout: a villa round an open court, in a walled garden. Ways in: the front gate, and a gap in the back
     wall on the next street. Ways into the court: its open south side, and the passage behind the west wing. */
  lot(7, 8); clear(0.2, -2, 80, 80);
  wall(4, 4, 37.2, 4.5); wall(38.8, 4, 76, 4.5); wall(4, 4.5, 4.5, 76); wall(75.5, 4.5, 76, 76); wall(4, 76, 60, 76.5); wall(61.6, 76, 76, 76.5);
  put('house', 20, 50, 60, 63, 8.5, { wall: 'wallA', seed: 3, front: 0 }); put('house', 20, 33, 29, 47, 6, { wall: 'wallA', seed: 6, front: 3 }); put('house', 51, 33, 60, 50, 6, { wall: 'wallA', seed: 9, front: 1 });
  pave(29, 32, 51, 50, 'wallD'); pave(20, 47, 29, 50, 'wallD'); pave(36.6, 0, 39.4, 32, 'wallD'); pave(59.4, 63, 62.2, 80, 'wallD');
  hedge(11, 13, 24, 14.2); hedge(45, 11, 56, 12.2); hedge(28, 20, 35, 21.2); hedge(41, 20, 48, 21.2); hedge(56, 21, 68, 22.2); hedge(12, 22, 13.2, 33); hedge(66, 32, 67.2, 45); hedge(33, 30, 37, 31.2); hedge(43, 30, 47, 31.2);
  hedge(12, 43, 13.2, 56); hedge(28, 69, 41, 70.2); hedge(47, 69, 55, 70.2); hedge(66, 56, 67.2, 68);
  tree(8.5, 9); tree(71, 9); tree(71, 27, 1.1); tree(8.5, 39); tree(8.5, 70, 1.1); tree(71, 71); tree(17, 27); sign('GULL LOOKOUT', 46, 3.9, 1.7, 0.95, 'clothB');
  put('plinth', 39.6, 45.1, 40.4, 45.9, 0.96, { thin: true });
  S.lookout = { car: at(16, -2.2, PI / 2), stand: at(19.5, -1.5, 0), zone: zone(4.5, 4.5, 75.5, 76), gull: at(40, 45.5), out: { front: at(38, 2), back: at(60.8, 78.5) },
    guards: [loop([[38, 8, 2], [61, 8.5], [61, 17], [52, 18], [52, 26, 2], [38, 26, 1.5], [22, 26], [18, 18, 2], [26.5, 17], [26.5, 9]]),
      loop([[40, 40, 3], [40, 26], [63.5, 27], [63.5, 66, 2], [44, 66.4, 1], [16.5, 66, 2], [16.5, 48.5], [31, 48.5, 1], [34, 42]])] };

  /* ---- Harbor Patrol Depot: the station on the street, and behind it the impound yard inside a wall. Ways in: a locked
     gate on the west side, and the open vehicle gate on the east side, which a guard keeps coming back to. */
  lot(8, 5); clear(0.2, -2, 80, 80);
  pave(4, 0, 76, 77, 'road'); put('shop', 14, 7, 66, 21, 7.2, { wall: 'wallE', seed: 5, front: 0 }); sign('HARBOR PATROL', 40, 6.9, 8.3, 1.4, 'patrolBand');
  wall(4, 16, 14, 16.5); wall(66, 16, 76, 16.5); wall(4, 16.5, 4.5, 51.2); wall(4, 52.8, 4.5, 77); wall(4.5, 76.5, 76, 77); wall(75.5, 16.5, 76, 28); wall(75.5, 33, 76, 76.5);
  const gate = { x0: X + 4, z0: Z + 51.2, x1: X + 4.5, z1: Z + 52.8, h: 2.3, kind: 'gate', thin: true };
  wall(40, 58, 40.5, 68, 3); wall(52, 58, 52.5, 68, 3); wall(40, 68, 52.5, 68.5, 3); put('cageroof', 40, 58, 52.5, 68.5, 3.3, { thin: true }); ch.boxes.pop();      // a roof is over people's heads: drawn, not solid
  box40(10, 26, true, 2.6, 'carA'); box40(11, 35, true, 5.2, 'carE'); box40(10, 57, true, 2.6, 'carF'); box40(24, 41, false, 2.6, 'carB'); box40(24, 60, false, 5.2, 'carA'); box40(33, 27, false, 2.6, 'carF');
  box40(44, 40, true, 2.6, 'carE'); box40(57, 47, false, 2.6, 'carB'); box40(61, 63, true, 2.6, 'carA'); box40(56, 27, true, 5.2, 'carF'); crate(43, 28); crate(45.2, 28); crate(33, 60); crate(33, 62.2, 1.8, 1.4); crate(66, 42); crate(68.2, 42, 1.8, 1.4); crate(17, 46);
  put('plinth', 45.8, 65, 46.6, 65.8, 0.92, { thin: true });
  S.depot = { car: at(10, -2.2, PI / 2), stand: at(13.5, -1.5, 0), zone: zone(4.5, 16.5, 75.5, 76.5), gate: gate, gateAt: at(2.6, 52, PI / 2), ledger: at(46.2, 65.4), out: { west: at(2, 52), east: at(78.5, 30.5) },
    guards: [loop([[20, 24.5, 1], [21, 32, 1], [30, 34], [30, 52, 2], [21, 53], [8, 48, 2], [8, 24.5]]),
      loop([[38, 54, 1.5], [55, 54, 1], [55, 71.5, 1.5], [46, 72.5], [37.5, 71.5, 2]]),
      loop([[72, 30.5, 4], [70, 48, 1], [62, 57, 1], [62, 45], [53, 45], [53, 36], [64, 35.5]])] };

  // ---- a wall that can be opened: a gate is a box put in and taken out of its chunk's solids while the game runs
  C.addBox = (b) => { const c = C.chunkAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (c && c.boxes.indexOf(b) < 0) c.boxes.push(b); return b; };
  C.removeBox = (b) => { const c = b && C.chunkAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2), k = c ? c.boxes.indexOf(b) : -1; if (k >= 0) c.boxes.splice(k, 1); };
  C.addBox(gate);                                          // shut until somebody picks it
})();
