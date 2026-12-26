// Walks over what the parks built: stairs, bridges, rocks, an arcade (node tests/play.js tests/parks-check.js).  ONLY=bow,rock  just those
// The whole of it takes more than 15 minutes: SHARE=1/4 to SHARE=4/4 are four runs of 5 to 6 minutes that together do everything
// each: from x, z toward yaw (0 downtown, 1.57 east) for so many steps of 1/60 s; what must be true of the way: { max, end: highest and last y; d: metres gone }
const AX = 0.225, B = (a, b) => [203.4 + a * Math.cos(AX) + b * Math.sin(AX), -2197 - a * Math.sin(AX) + b * Math.cos(AX)];
const WAYS = {
  stairs: [...B(-20.6, 34), AX, 400, r => r.max > 5.8 && r.d > 20], arcade: [...B(-1.4, 45), AX, 420, r => r.max < 0.6 && r.d > 26], mall: [300, -1760, AX + Math.PI, 420, r => r.d > 20 && r.max < 0.5],
  bow: [30.6, -2313.8, 1.05, 900, r => r.max > 1.7 && r.end < 0.6 && r.d > 40], gapstow: [371.2, -1344.7, Math.PI - 0.6, 520, r => r.max > 2.3 && r.d > 20],
  // (nobody gets into the memorial's pools)
  pool: [424, 5538, 0, 420, r => r.end > 0 && r.d < 10],
  rock: [-30, -1452, 0, 900, r => r.max > 1.6 && r.d > 15], rink: [283, -1405, 1.57, 700, r => r.d < 32 && r.max < 0.5], bandshell: [262, -2026.5, 1.35, 300, r => r.d < 16],
  // Pier 15: up the stairs to the upper deck; along the ramp and down again; under the decks from end to end
  pier15: [1488.2, 5883.0, 1.219, 800, r => r.max > 5.9 && r.end > 5.9 && r.d > 45], ramp: [1484.0, 5859.4, 1.219, 1500, r => r.max > 3.3 && r.end < 0.5 && r.d > 90], under: [1495.2, 5869.7, 1.219, 1600, r => r.max < 0.6 && r.d > 100],
  // over a knoll in Central Park
  knoll: [346, -1238, Math.PI, 700, r => r.max > 1.8 && r.d > 30],
  // up Belvedere Castle's stairs onto its terrace, and over the rock under it
  ewalk: [1956, -1160, 0.02, 700, r => r.d > 45 && r.end < 0.6], elow: [1969, -930, 0, 700, r => r.d > 45 && r.max < 0.4, 0.4], eover: [1914.5, -700.8, -1.705, 360, r => r.end > 5 && r.d > 22, 5.5], ecurl: [1915.9, -659.5, 3.0, 160, r => r.d > 8 && r.end > 1.5, 1.9], ebridge: [1881.8, -722, 0, 420, r => r.max > 5],
  // East River Park: along the river by the track, through the wood, along the new promenade; from the round stage up between the seats and over the hill; onto the tennis courts
  // the Battery's playground: over the white hill, and over the sand between the rocks
  // Bryant Park's corner at 42nd Street: up three steps to the kiosks and up the flight into the park; the great steps from Sixth Avenue
  bcorner: [282, 269.4, 1.57, 420, r => r.end > 1.2 && r.d > 18], bsteps: [282, 326, 1.57, 420, r => r.end > 1.2 && r.d > 12],
  phill: [886.2, 6630.5, 1.57, 300, r => r.max > 0.9 && r.d > 9], psand: [879, 6605.5, 1.57, 260, r => r.d > 3 && r.max < 0.6],
  minuit: [972, 6534, 0.34, 700, r => r.d > 40 && r.max < 0.5], tkhall: [1982.1, 2837, 0, 260, r => r.d > 12 && r.max < 0.5], egg: [-968, 916.35, -1.57, 300, r => r.d > 6 && r.d < 12.5 && r.max < 0.5],
  eside: [2883, 2960, 0.33, 900, r => r.d > 60 && r.max < 0.5], ewood: [2844, 3149, 1.912, 700, r => r.d > 45 && r.max < 0.6], eprom: [3108, 3900, 0.13, 900, r => r.d > 60 && r.max < 0.7], ehill: [3102, 4222.9, -1.49, 700, r => r.max > 1.4 && r.d > 30],
  castle: [60.5, -2746, Math.PI, 500, r => r.max > 5.2 && r.end > 5.2 && r.d > 18], vista: [37, -2790, 1.57, 420, r => r.max > 1.2 && r.d > 8],
  // the High Line's seats over Tenth Avenue: down the steps to the window, which must stop you
  // the Spur: from the High Line into the passage; between the woods to the boat; along the bridge of trees; through the timber; down the stairs
  mouth: [-195, 4172.5, -1.45, 900, r => r.d > 35 && r.end > 0.1, 1.5], finger: [-268, 4187.6, -1.194, 1700, r => r.d > 100 && r.end > 0.1, 1.5],
  vaults: [440.9, 6440.3, -0.753, 900, r => r.d > 28, 1.9], wagroof: [455.8, 6476.1, -2.324, 1200, r => r.end > 7.6 && r.d > 30, 1.2],
  spur1: [-944, 1188.5, 2.2, 900, r => r.d > 5 && r.end > 8.5, 9], spur2: [-930, 1179, 1.57, 1200, r => r.d > 50 && r.end > 8.5, 9], spur3: [-812, 1189, 1.614, 1500, r => r.d > 85 && r.end > 8.5, 9], spur4: [-718.4, 1186, Math.PI, 2100, r => r.max > 8.8 && r.d > 95 && r.end < 0.6, 9],
  window10: [-815.6, 2236.8, Math.PI, 260, r => r.d > 8 && r.d < 14 && r.end > 6.5 && r.end < 7.4, 9],
  // Union Square, a terrace held by walls: from 14th Street up both flights to the general; on among the lawns to the north; up the seven steps behind the
  // pavilion as far as the playground's railing; in from the west by the slope; and the wall, which stops you
  unionsteps: [826, 2444, Math.PI, 420, r => r.d > 20 && r.max > 1.3 && r.max < 1.8], unionpath: [818.5, 2406, -2.9, 400, r => r.d > 15 && r.end > 1.2 && r.max < 2.4],
  unionnorth: [843, 2272, 0, 260, r => r.max > 1 && r.d > 11 && r.d < 14], unionside: [784, 2287.3, 1.57, 520, r => r.max > 1.4 && r.d > 25], unionwall: [776, 2355, 1.57, 420, r => r.max < 0.8 && r.d < 16],
  // the tilted field in Battery Park City: over its low end and up to the lookout; its base from the river side, which stops you. Liberty Park: up the stairs
  field: [49, 5426, -1.57, 700, r => r.max > 1.9 && r.d > 15], fieldwall: [-16, 5419, 1.57, 420, r => r.max < 0.6 && r.d < 9], liberty: [574, 5790, -1.57, 700, r => r.max > 7.4 && r.d > 20],
  // the open-air theater: up an aisle to the top; its drum, which stops you
  theater: [34.1, -2856.2, -2.702, 420, r => r.max > 7.6 && r.d > 14 && r.d < 20], drum: [5, -2880, 0.81, 420, r => r.max < 0.6 && r.d < 22],
  // the tilted field: in from the river side, under it and into the cottage; over that passage on the grass
  tunnel: [-14, 5421, 1.5708, 460, r => r.max < 1.1 && r.d > 27], overtunnel: [4, 5425.5, 3.1416, 220, r => r.max > 4 && r.end > 4 && r.d > 5],
  // Greenacre: in under the gateway from the street and on toward the falls
  greenacre: [1290.6, -488, 3.1416, 240, r => r.max < 0.8 && r.d > 7],
  // the zoo: along under the vines; from the court up the steps to the sea lions' pool, which stops you
  zoo: [496, -1575.4, -1.57, 460, r => r.d > 25 && r.max < 0.5], sealions: [483.5, -1510, Math.PI, 300, r => r.d > 3 && r.d < 9 && r.max < 0.8],
  // the Arsenal: up the front steps to the door, which stops you
  arsenal: [545.5, -1528, -1.57, 300, r => r.max > 2.6 && r.d > 6 && r.d < 10.5],
  // along the colonnade to the clock, and through its arch
  zooclock: [511.8, -1572, 3.1416, 420, r => r.max < 0.6 && r.d > 15],
  // the Reservoir's railing stops you before the water
  reservoir: [225, -3388.5, Math.PI, 300, r => r.d > 1 && r.d < 6 && r.end > 0],
  // Pier 11: in at one end of the ferry hall and out at the other, on to the head of the pier
  ferry: [1398.7, 6147.7, 1.219, 1500, r => r.max < 0.4 && r.d > 60],
  // up to the garden on the roof; out of a skate bowl; from the shore onto the barge; over the rocks' deck
  acre: [1234.7, 6340.5, 2.81, 700, r => r.max > 10.2 && r.end > 10.2 && r.d > 30], bowl: [-1283, 1866, 1.57, 420, r => r.max > 1.0 && r.d > 15], barge: [-1366, 1516.5, -1.57, 1080, r => r.end > 0.3 && r.d > 60], tide: [-272, 4777.6, -0.73, 260, r => r.d > 12 && r.end > 0]
};
const share = (process.env.SHARE || '').split('/').map(Number), all = Object.keys(WAYS), cut = i => Math.round(all.length * i / share[1]);
if (process.env.SHARE && !(share[0] >= 1 && share[0] <= share[1])) throw new Error('SHARE=1/4 to 4/4');
const only = process.env.ONLY ? process.env.ONLY.split(',') : (share[1] ? all.slice(cut(share[0] - 1), cut(share[0])) : all).concat('line');
await ev(async draw => { await __RP__.start('new'); __RP__.sim(30); if (RP.Run.cur) RP.Run.quit(); if (!draw) Object.defineProperty(RP, '_noDraw', { get: () => true, set: () => {} }); }, !!process.env.OUT);   // (nothing is drawn while they walk, unless somebody wants pictures: OUT)
// the whole High Line: a body is pushed along the middle of the walk, 120 m at a time (PART=0/2: the first half); it must never fall behind or leave the deck
if (only.includes('line')) {
  const [part, of] = process.env.PART ? process.env.PART.split('/').map(Number) : share[1] ? [share[0] - 1, share[1]] : [0, 1], n = await ev(() => RP.Parks.lineWalk().length), bad = [];
  // walked both ways; and at every point how wide the way is (a body 20 cm thick goes out to both sides until something stops it)
  let thin = [99];
  for (let a = Math.floor(n * part / of); a < Math.floor(n * (part + 1) / of) - 1; a += 60) { const r = await ev(async a => {
    const Q = RP.Parks.lineWalk(), e = Math.min(Q.length - 1, a + 60), m = Q[Math.min(Q.length - 1, a + 30)], out = []; let thin = [99]; await RP.Game.go({ x: m[0], y: 9, z: m[1], yaw: 0 }); for (let i = 0; i < 120 && (RP.Parks.busy || i < 12); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); }
    for (const way of [1, -1]) { const s0 = way > 0 ? a : e, p = { x: Q[s0][0], y: Q[s0][2], z: Q[s0][1] };
      for (let i = s0 + way; way > 0 ? i <= e : i >= a; i += way) {
        for (let k = 0; k < 12; k++) { const dx = Q[i][0] - p.x, dz = Q[i][1] - p.z, l = Math.hypot(dx, dz); if (l < 0.05) break; const s = Math.min(0.25, l); RP.W.move(p, dx / l * s, dz / l * s, 0.32, 1.8, 0.45); }
        const g = RP.W.ground(p.x, p.z, p.y, 0.6), off = Math.hypot(Q[i][0] - p.x, Q[i][1] - p.z); p.y = g.y; if (off > 0.6 || Math.abs(g.y - Q[i][2]) > 0.3) { p.y = Q[i][2]; out.push([way > 0 ? 'out ' : 'back', i, Q[i][0].toFixed(1), Q[i][1].toFixed(1), 'off ' + off.toFixed(1), 'y ' + g.y.toFixed(2)].join(' ')); p.x = Q[i][0]; p.z = Q[i][1]; }
      } }
    for (let i = a + 1; i < e; i++) { const dx = Q[i + 1][0] - Q[i - 1][0], dz = Q[i + 1][1] - Q[i - 1][1], l = Math.hypot(dx, dz) || 1; let w = 0.2; for (const s of [1, -1]) { const p = { x: Q[i][0], y: Q[i][2], z: Q[i][1] }; for (let k = 0; k < 50; k++) { const x = p.x, z = p.z; RP.W.move(p, -dz / l * s * 0.1, dx / l * s * 0.1, 0.1, 1.8, 0.2); if ((p.x - x) * -dz / l * s + (p.z - z) * dx / l * s < 0.05) break; w += 0.1; } } if (w < thin[0]) thin = [+w.toFixed(1), Q[i][0].toFixed(1), Q[i][1].toFixed(1)]; }
    return { out, thin };
  }, a); bad.push(...r.out); if (r.thin[0] < thin[0]) thin = r.thin; }
  log('  narrowest ' + thin[0] + ' m at ' + thin.slice(1).join(', '));
  bad.slice(0, 20).forEach(b => log('  blocked', b)); ok('line ' + bad.length + ' of ' + n, !bad.length);
}
// places to sit (ONLY=seats): how many RP.Parks.seats has in each square, all of them with a floor under them
if (process.env.ONLY && only.includes('seats')) {
  const AT = { bryant: [370, 320], union: [810, 2340], madison: [660, 1650], washington: [600, 3230], circle: [-288, -1149], highline: [-876, 2000], stuy: [1760, 2095], penn: [-380, 1400], tompkins: [1870, 3000], greeley: [215, 910], father: [261, 3362], memorial: [430, 5630], bowling: [775, 6290] };
  for (const n in AT) { const r = await ev(async ([x, z]) => {
    await RP.Game.go({ x, y: 0, z, yaw: 0 }); for (let i = 0; i < 160 && (RP.Parks.busy || i < 16); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); } await new Promise(f => setTimeout(f, 250)); __RP__.sim(2);
    const S = RP.Parks.seats; return [S.length, S.filter(s => s.length !== 4 || s.some(v => !isFinite(v)) || s[1] < 3 && Math.abs(RP.City.floor(s[0], s[2]) - s[1]) > 0.6).length]; }, AT[n]); log(n, r.join(' seats, no floor ')); ok('seats ' + n, r[0] > 0 && r[1] === 0); }
}
for (const n of only) {
  if (!WAYS[n]) continue;
  const [x, z, yaw, steps, good, y0] = WAYS[n];   // (y0: from this height, where a deck hangs over a street)
  const r = await ev(async ([x, z, yaw, steps, y0]) => {
    if (y0) await RP.Game.go({ x, y: y0, z, yaw }); else await __RP__.go(x, z, yaw); for (let i = 0; i < 90 && (RP.Parks.busy || i < 12); i++) { __RP__.sim(2); await new Promise(f => setTimeout(f, 15)); } if (y0) { for (let i = 0; i < 3; i++) { await new Promise(f => setTimeout(f, 220)); __RP__.sim(2); } RP.G.player.pos.set(x, y0, z); RP.G.player.state = 'move'; __RP__.sim(6); }
    const p = RP.G.player, a = [p.pos.x, p.pos.z]; let max = -9; __RP__.move(0, 1); for (let i = 0; i < steps; i += 10) { __RP__.sim(10); max = Math.max(max, p.pos.y); } __RP__.move(0, 0);
    return { max: +max.toFixed(2), end: +p.pos.y.toFixed(2), d: +Math.hypot(p.pos.x - a[0], p.pos.z - a[1]).toFixed(1), at: [p.pos.x.toFixed(1), p.pos.z.toFixed(1)], state: p.state };
  }, [x, z, yaw, steps, y0 || 0]);
  log(n, JSON.stringify(r)); ok(n, good(r)); if (process.env.OUT) await shot('p_' + n);
}
