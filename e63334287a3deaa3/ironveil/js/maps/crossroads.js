/* WWII: Frontline, mission 6: The Crossroads. Dawn, 11 June 1944. Les Quatre-Chemins, a village where four roads meet,
   is the only road north for the enemy's armour on this part of the front, and the men holding it are down to two.
   You come in with Hale and Marsh to hold it with Abbott and Reyes until the relief column comes up the north road.
   The barricade across the south road first: an attack up the street and through the gardens and the orchard, then a
   second from the east road under mortar fire. Then the first tank, which stops at the hedgehogs and shells the
   barricade until you get round behind it (through the gardens to the west) and set a charge on its engine deck. More
   armour is coming, so everyone falls back through the square to the walled farm west of it, and holds the yard. The
   second tank comes in by the east road, turns up the north road and stops in the lane mouth, firing down the lane
   into the farmyard: out through the farmhouse's back door, round by the fields to the north road, and a charge on
   that one too. Then the relief.
   The beats, as intended intensity from 0 to 1: the square 0.1 > the first attack 0.6 > a breath 0.2 > mortars and the
   east road 0.8 > the first tank 0.9 (the flank through the gardens 0.6) > the fall-back 0.7 > the farmyard 0.5 rising
   to 0.8 > the second tank 1.0 > the relief 0.2.
   The village: two roads 7 m wide cross at the square, and terraces front them 6 m out from each road's centre line,
   with gaps for lanes. The farmyard has a chest-high wall round it (gates east, west and south), the farmhouse along
   its north side (a door front and back) and an open barn along its south side. Gardens lie behind the south road's
   west side, an orchard behind its east side, and bocage fields all round. Tanks don't steer round anything: their
   routes keep to the roads. Doorways and gaps are 2 m or more wide and centred on whole metres, so the path grid gets
   through them. Coordinates: x east, z south, metres. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI;
  const WHO = 'Cpl. Dunning';
  const BAR = 11.5, HOG = 25.5;                                // the barricade across the south road; the hedgehogs further out
  const FY = { x0: -40, x1: -18, z0: -40, z1: -20 };           // the farmyard's walls
  const FH = { x: -29, z: -40 };                                // the farmhouse (12 by 7), its front on the yard
  const BK = { x: 10, z: 16 };                                  // the bakery (10 by 8) on the south road's east side, its door by the barricade
  const START = { x: 0, z: -3 }, EXIT = { x: 0, z: -62 };
  const SUP = [{ x: -4.6, z: 9.4, ph: [0, 3] }, { x: -20.4, z: -38.6, ph: [4, 7] }];      // ammunition: behind the barricade, in the farmyard's corner (ph: the phases it is there in, see PH)
  const SH = ['paint_blue', 'paint_red', 'paint_olive', 'paint_grey', 'planks_dark', 'paint_blue'];
  /* where the attacks come from: the fields south, the east road, the fields north-east; for the farm, west and north-west */
  const G_S = { x: 0, z: 66 }, G_SW = { x: -36, z: 62 }, G_SE = { x: 36, z: 62 }, G_E = { x: 62, z: 0 }, G_NE = { x: 56, z: -46 }, G_W = { x: -62, z: -32 }, G_NW = { x: -56, z: -60 };
  /* Abbott and Reyes, posted: at the barricade, then (from the fall-back) at the farmyard's west and east gates */
  const DEF = { bar: [{ x: -2.6, z: 10.3, face: 0 }, { x: 2.6, z: 10.3, face: 0 }], farm: [{ x: -38.4, z: -34, face: -PI / 2 }, { x: -19.6, z: -29.5, face: PI / 2 }] };
  const CP = { bar: { x: -2, z: 8.6, yaw: PI }, yard: { x: -24, z: -31, yaw: -PI / 2 }, house: { x: -33, z: -40, yaw: PI } };
  const inRect = (x, z, x0, z0, x1, z1, f) => Math.min(MO.smooth(x0 - f, x0, x), MO.smooth(x1 + f, x1, x), MO.smooth(z0 - f, z0, z), MO.smooth(z1 + f, z1, z));
  const PUDDLES = [[-1.8, -6, 1.6], [2.4, 6.5, 1.3], [-1.2, 19, 1.7], [1.5, 42, 1.9], [-0.8, 58, 2.2], [-29, -27, 2.0], [-24, -34, 1.3], [21, -1.5, 1.5], [-44, 1.2, 1.7],
    [0.9, -44, 1.8], [-1.4, -70, 2.0], [16, -25, 1.6], [-30, 30, 1.4], [32, 40, 1.6], [-9, -25, 1.4]];

  function paint(x, z) {
    const n = MO.fbm(x * 0.12 + 7, z * 0.12 + 3, 4), n2 = MO.fbm(x * 0.5 + 1, z * 0.5 + 8, 3);
    const road = Math.max(inRect(x, z, -3.5, -96, 3.5, 96, 0.4), inRect(x, z, -96, -3.5, 96, 3.5, 0.4));
    const village = inRect(x, z, -44, -50, 44, 40, 4), square = inRect(x, z, -14, -11, 14, 11, 0.4);
    // in the village the setts run from house front to house front; out of it the roads are earth and gravel
    const street = Math.max(inRect(x, z, -6, -46, 6, 36, 0.3), inRect(x, z, -40, -6, 40, 6, 0.3), square);
    const lane = Math.max(inRect(x, z, -18, -27.2, 27, -22.8, 0.7), inRect(x, z, 24.8, -27, 28.2, -6, 0.7), inRect(x, z, -27, -20, -22, -14, 0.7));      // the farm lane, its arm to the east road, the way to the farm's south gate
    const yard = inRect(x, z, FY.x0, FY.z0, FY.x1, FY.z1, 0.5);
    const cob = street * (1 - 0.55 * MO.smooth(0.64, 0.76, n2));      // worn places where the setts have gone to mud
    // worn: the roads out of the village (earth and gravel), the lanes and the yard, where nothing grows
    const worn = MO.sat(Math.max(road, lane * 0.9, yard * 0.85, street));
    const grass = MO.sat((1 - worn) * MO.smooth(0.22, 0.38, n + 0.12));
    // the fields drain (they stand a little higher), so only the hollows listed in PUDDLES hold water
    let low = 0.5 + 0.15 * (1 - worn) + (n - 0.5) * 0.2 + (n2 - 0.5) * 0.06;
    for (const p of PUDDLES) { const d = Math.hypot(x - p[0], z - p[1]) / p[2]; if (d < 1) { const f = 1 - d * d; low -= 0.3 * f * f * (0.7 + 0.6 * n2); } }
    low -= road * (1 - village) * 0.06 * MO.smooth(0.4, 0.6, n2);      // ruts in the roads out of the village
    return [low, 1 - cob, grass, 0];
  }

  /* a row of houses side by side from a0 to a1 along an axis, their fronts on the line c facing face (+1 toward +z or +x).
     Widths and heights vary (neighbours never the same height, so their roofs don't fight); stone or plaster; only the
     two end houses have windows in their gables. (As in The Clocktower.) */
  function row(b, rnd, a0, a1, c, axis, face, o) {
    o = o || {}; const d = o.d || 9, len = a1 - a0, n = Math.max(1, Math.round(len / (o.w || 8.4))), ws = [];
    for (let i = 0; i < n; i++) ws.push(0.8 + rnd() * 0.4);
    const sum = ws.reduce((p, q) => p + q, 0); let at = a0, hp = 0;
    ws.forEach((wf, i) => { const w = wf / sum * len, m = at + w / 2; at += w;
      let h = 5.6 + rnd() * 0.8; if (Math.abs(h - hp) < 0.2) h = hp + (hp > 6 ? -0.3 : 0.3); hp = h;
      const cols = Math.max(2, Math.floor(w / 2.7)), lit = rnd() < (o.lit === undefined ? 0.25 : o.lit) ? [Math.floor(rnd() * cols * 4)] : [];
      const ry = axis === 'x' ? (face > 0 ? 0 : PI) : (face > 0 ? PI / 2 : -PI / 2), x = axis === 'x' ? m : c - face * d / 2, z = axis === 'x' ? c - face * d / 2 : m;
      const ho = { h: h, mat: rnd() < 0.4 ? 'plaster' : 'stone', shutter: SH[Math.floor(rnd() * SH.length)], lit: lit, ends: (i === 0 || i === n - 1) ? 'lr' : '', chimneys: rnd() < 0.5 ? 2 : 1, door: Math.floor(rnd() * cols) };
      if (SHELLS.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4)) Object.assign(ho, { burnt: 1, wear: 1, shell: true, lit: [] });      // burnt out to its walls (second pass: its collider stops at their tops)
      PR.house(b, x, z, ry, w, d, ho); });
  }
  /* the houses burnt out to their walls (December 2026, second pass): one up the north road, one on the east road, one on
     the west road, at the village's edges; nothing stands higher than a man near them, so nothing sees over them that
     could not before */
  const SHELLS = [[-10, -37], [32, 10], [-37, -10]];
  /* a garden shed: plank walls, a lean-to roof falling to its door; solid */
  function shed(b, x, z, ry, w, d) {
    b.at(x, 0, z, ry);
    b.box('planks_dark', w, 2.1, d, 0, 1.05, 0, { ch: 0.02 }); b.box('planks_dark', w, 0.36, 0.1, 0, 2.28, -d / 2 + 0.05, { ch: 0.01 });
    b.box('slate', w + 0.4, 0.08, d + 0.5, 0, 2.3, 0, { rx: 0.15, ch: 0.02 });
    b.box('planks', 0.8, 1.8, 0.05, w * 0.22, 0.92, d / 2 + 0.03, { ch: 0.01, col: 0.8 });
    b.col(0, 1.15, 0, w, 2.3, d, 'wood'); b.at();
  }

  /* ---- the soldiers. The only posts are the men with each tank (part 't1', 't2'): they come up behind it as it
     stops (spawnPart, from the tank's onPark). A man you killed there stays dead after a checkpoint (st.dead). Everyone
     else comes in waves from the gates. ---- */
  const PH = ['setup', 'w1', 'w2', 'tank1', 'fall', 'hold', 'tank2', 'relief'];      // the phases, in order
  const phase = (st) => Math.max(0, PH.indexOf(st.phase));
  const isDead = (st, i) => (',' + (st.dead || '') + ',').indexOf(',' + i + ',') >= 0;
  const inYard = (x, z) => x > FY.x0 + 0.3 && x < FY.x1 - 0.3 && z > FY.z0 - 3 && z < FY.z1 - 0.3;      // (the farmhouse counts)
  const tank = (n) => MO.level.targets[n - 1];
  function spawnPart(st, part) { MO.level.posts.forEach((p, i) => { if (p.part === part && !isDead(st, i)) MO.enemies.spawn(p.k, p.x, p.z, p); }); }
  /* a wave is beaten when nobody is still to come and at most one man is left (or three, after two minutes: a straggler
     who has gone to ground somewhere far off does not hold the mission up) */
  const beaten = (st) => !MO.enemies.queue.length && (MO.enemies.alive() <= 1 || (st.t > 120 && MO.enemies.alive() <= 3));
  MO.on('kill', (s) => { const L = MO.level, st = MO.mission.state_ && MO.mission.state_(); if (!st || !L.def || L.def.id !== 'crossroads' || !s.post) return;
    const i = L.posts.findIndex((p) => p.k === s.kind && Math.abs(p.x - s.post.x) < 0.01 && Math.abs(p.z - s.post.z) < 0.01); if (i >= 0 && !isDead(st, i)) st.dead = (st.dead ? st.dead + ',' : '') + i; });

  /* ---- the script ---- */
  let bombs = [], mortT = 0, rumbleT = 0;      // not part of the saved state
  /* a mortar bomb: the whistle, then the burst a second later, on open ground 8 to 22 m from you (never on top of you) */
  function mortar() {
    const P = MO.player.pos;
    for (let k = 0; k < 12; k++) { const a = Math.random() * PI * 2, r = 8 + Math.random() * 14, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r;
      if (!MO.phys.walkable(x, z)) continue;
      bombs.push({ x: x, z: z, t: 1.15 }); MO.audio.play('incoming', { x: x, y: 18, z: z, vol: 0.8, pitch: 1.15 }); return; }
  }
  function burst(q) {
    const P = MO.player, A = MO.audio;
    MO.fx.explosion(q.x, 0, q.z, 1.0); A.play('explosion', { x: q.x, y: 1, z: q.z, vol: 0.9, pitch: 1.1 });
    for (const s of MO.enemies.list) { const ds = Math.hypot(s.x - q.x, s.z - q.z); if (s.alive && ds < 4) s.hit(200, false, s.x - q.x, s.z - q.z, false, { x: q.x, y: 0.5, z: q.z, f: 5 + 4 * (1 - ds / 4), kind: 'blast' }); }
    const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); if (d < 10 && MO.phys.los(q.x, 0.6, q.z, P.pos.x, P.pos.y + 1, P.pos.z)) P.damage(55 * (1 - d / 10), q.x, q.z, 'mortar');
    MO.squad.blast(q.x, 0.3, q.z, 10, 55);      // the squad too
  }
  function tankOne(M, st) {
    st.phase = 'tank1'; st.t = 0; M.checkpoint(CP.bar); tank(1).tank.go(); M.objective(); MO.hud.wave(MO.T('Tank!'));
    M.say(WHO, 'Hear that? Tank, coming up the south road. Bullets won\'t stop it: get round behind it and set a charge on its engine deck.', 6);
  }
  /* a tank has stopped where it means to fight: the men with it come up, and Dunning says where to go */
  function parked(tk) {
    const M = MO.mission, st = M.state_ && M.state_(), one = tk.t.id === 'T1'; if (!st || MO.level.def.id !== 'crossroads') return;
    spawnPart(st, one ? 't1' : 't2'); MO.enemies.wave(2, 1, one ? [G_S, G_SE] : [G_NE]);
    M.say(WHO, one ? 'It has stopped at the hedgehogs. Go round through the gardens on the west side and come at it from behind.'
      : 'It is in the lane mouth, firing down the lane into the yard. Out the back of the farmhouse, round by the fields to the north road, and get behind it.', 6);
  }

  MO.missions.register({
    id: 'crossroads', num: 6, seed: 7311, title: 'The Crossroads', place: 'Normandy, 11 June 1944', stamp: 'Les Quatre-Chemins, Normandy. 11 June 1944, 05:40',
    line: 'Hold the village where four roads meet until the relief column comes. Their armour will come too: a charge on the engine deck stops a tank.',
    mood: 'grey', far: 0, edge: 74, guns: [0, 1],
    views: [[-1, 2.0, 5, 1, 1.6, 40], [-15, 2.4, -25, -34, 1.2, -30], [12, 1.9, 22, 34, 1.6, 36]],
    paint: paint, par: [540, 780],
    exitLabel: 'Relief column', exitTitle: 'Meet the relief column on the north road',
    mapNotes: [[0, -1, 'Square'], [0, BAR - 1.5, 'Barricade'], [BK.x, BK.z, 'Bakery'], [-29, -30, 'Farm'], [-28, 28, 'Gardens'], [32, 33, 'Orchard']],
    build: (b, L, rnd) => {
      // --- the terraces along the four roads, fronts 6 m out from each road's centre line (houses about 6 m wide)
      const T = (a0, a1, c, axis, face) => row(b, rnd, a0, a1, c, axis, face, { d: 8, w: 5.8 });
      T(-46, -28, -6, 'z', 1); T(-22, -11, -6, 'z', 1); T(-46, -28, 6, 'z', -1); T(-22, -11, 6, 'z', -1);      // the north road, either side of the farm lane
      T(11, 22, -6, 'z', 1); T(27, 36, -6, 'z', 1); T(27, 36, 6, 'z', -1);                                         // the south road (the bakery is the first on the east side)
      T(14, 24, -6, 'x', 1); T(14, 24, 6, 'x', -1); T(29, 40, 6, 'x', -1);                                         // the east road
      T(-24, -14, -6, 'x', 1); T(-40, -29, -6, 'x', 1); T(-24, -14, 6, 'x', -1); T(-40, -29, 6, 'x', -1);      // the west road
      PR.ruin(b, 29, -14, 40, -6, { s: [[33, 35]], w: [[-11, -9]] });      // a house on the east road that took a shell: its walls, open to the sky
      // --- the bakery: the first house on the south road's east side, its door on the square's side of the barricade,
      //     windows onto the street and the back gardens, two lamp-lit rooms
      PR.farmhouse(b, BK.x, BK.z, -PI / 2, 10, 8, { h: 5.5, mat: 'plaster', shutter: 'paint_blue', open: [['l', 0, 2, true], ['f', -3, 1.4], ['f', 3, 1.4], ['b', 0, 1.4], ['b', 3, 1.4]], part: [1, 0, 2], lamps: [[-2.5, 0], [3, 0]] });
      for (let k = 0; k < 3; k++) b.box('planks', 2.2, 0.06, 0.6, 7.2 + k * 0.02, 0.9 + k * 0.5, 14.2, { ry: PI / 2, ch: 0.01, col: 0.7 });       // the shop's shelves
      PR.crates(b, 12.6, 19.6, PI / 2, 3);
      // --- the barricade: sandbags from house front to house front, a gap in the middle; a cart behind it
      PR.sandbags(b, -6, BAR, -1, BAR, 5); PR.sandbags(b, 1, BAR, 6, BAR, 5);
      PR.cart(b, 4.3, 7.8, 0.06);
      for (const x of [-5, -2.5, 0, 2.5, 5]) PR.hedgehog(b, x, HOG);       // the steel hedgehogs further out, too heavy for a tank to push through
      // the street beyond: things to shelter behind on the way up, for them, and for you on the way to the first tank
      PR.crates(b, -4.6, 18.2, 0.2, 2); PR.barrel(b, 4.5, 23.6); PR.barrel(b, 4.9, 22.9); PR.cart(b, -4.4, 33.2, 0.12); PR.crates(b, 4.6, 40.5, -0.3, 3);
      // --- the square
      PR.well(b, -9.5, -8.5); PR.tree(b, 11.4, -8.8, 0.95); PR.tree(b, -10.6, 8.6, 0.85); PR.signpost(b, -5.2, 5.2, 0.6);
      PR.barrel(b, 12.9, 9.4); PR.crates(b, -12.4, -6.9, 0, 2);
      // --- the farm: a chest-high wall round the yard (gates east, west and south), the farmhouse along its north side, the barn along its south
      PR.farmhouse(b, FH.x, FH.z, 0, 12, 7, { mat: 'stone', shutter: 'paint_olive', open: [['f', 1, 2, true], ['f', -4, 1.4], ['f', 4, 1.4], ['b', 3, 2, true], ['b', -4, 1.4], ['l', 0, 1.4], ['r', 0, 1.4]], part: [-2, 0, 2], lamps: [[-4, 0], [1.5, 0]] });
      PR.crates(b, -33.6, -42.2, 0, 2); PR.table(b, -27.5, -41.6, 0);
      PR.barn(b, -33.5, -23.5, PI, 13, 7);
      for (let i = 0; i < 3; i++) PR.haystack(b, -38.2 + i * 1.3, -22.4, 3);
      const yw = (x1, z1, x2, z2) => PR.wall(b, x1, z1, x2, z2, 1.4, 0.5);
      yw(FY.x0, FY.z0, FY.x0, -35.2); yw(FY.x0, -32.8, FY.x0, -27);      // west (the barn's side wall closes the rest)
      yw(FY.x1, FY.z0, FY.x1, -27); yw(FY.x1, -23, FY.x1, FY.z1);         // east, the gate onto the lane
      yw(-27, FY.z1, -24, FY.z1); yw(-22, FY.z1, FY.x1, FY.z1);           // south, a gate to the back of the west road
      yw(FY.x0, FY.z0, -35, FY.z0); yw(-23, FY.z0, FY.x1, FY.z0);          // north, either side of the farmhouse
      PR.well(b, -27.5, -29); PR.cart(b, -21.6, -33.4, 0.3); PR.haystack(b, -37.5, -30.5, 3); PR.crates(b, -20.6, -25.6, PI / 2, 2); PR.barrel(b, -24.5, -21.2); PR.barrel(b, -23.8, -21.4);
      PR.sandbags(b, -19.2, -22.4, -19.2, -21.0, 3);
      // --- the gardens behind the south road's west side: sheds, fruit trees, a wall between two plots, a hedge at the far end
      shed(b, -33, 21, 0, 3.4, 2.6); shed(b, -20.5, 31.5, PI / 2, 3, 2.4);
      for (const [x, z] of [[-26, 18.5], [-37, 30], [-30, 35.5], [-18, 22], [-25, 40]]) PR.tree(b, x, z, 0.62, false, 'apple');
      PR.wall(b, -40, 26, -29, 26, 1.0, 0.45); PR.wall(b, -40, 14.5, -40, 26, 1.0, 0.45);
      PR.hedge(b, -48, 45.5, -28, 45.5, 2.4, 1.6); PR.hedge(b, -23, 45.5, -12, 45.5, 2.4, 1.6);
      // --- the orchard behind the south road's east side
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if ((i * 3 + j) % 7 === 4) continue; PR.tree(b, 20 + i * 6.4 + (rnd() - 0.5) * 1.4, 21.5 + j * 7 + (rnd() - 0.5) * 1.4, 0.7, false, 'apple'); }
      PR.cart(b, 36, 19.5, 1.2); PR.crates(b, 24.6, 46, 0.4, 2);
      // --- the lane's arm down to the east road, the gardens beside it, and a haystack in the field north of the lane
      PR.wall(b, 14, -22, 24, -22, 1.1, 0.45); shed(b, 17.5, -18.2, PI, 3, 2.4);
      PR.haystack(b, 33, -34, 4); PR.haystack(b, -8, -58, 3);
      // --- the north road out of the village: cover for the way down to the second tank
      PR.cart(b, 4.1, -40, 0.1); PR.crates(b, -4.4, -35.8, 0.1, 2); PR.barrel(b, 4.6, -31.5);
      // --- the fields: bocage hedges with gaps, trees along them, telegraph poles down the roads
      for (const h of [[-66, 50, -42, 50], [-34, 50, -10, 50], [10, 50, 32, 50], [40, 50, 66, 50], [-66, -54, -48, -54], [-40, -54, -10, -54], [10, -54, 36, -54], [44, -54, 66, -54],
        [-50, -46, -50, -36], [-50, -28, -50, -10], [-50, 10, -50, 40], [50, -46, 50, -10], [52, 12, 52, 44]]) PR.hedge(b, h[0], h[1], h[2], h[3], 2.6, 1.8);
      for (const [x, z, s] of [[-58, 49, 1.0], [-24, 49.5, 0.9], [22, 50.5, 1.05], [57, 49, 0.9], [-57, -54.5, 1.0], [-26, -53.5, 0.95], [24, -54.5, 1.0], [-50.5, -20, 0.9], [-49.5, 26, 1.0], [50.5, -30, 0.95], [52.5, 30, 1.0]]) PR.tree(b, x, z, s);
      const poles = [[4.6, -16], [4.6, -44], [4.6, -64], [44, -4.6], [60, -4.6], [-4.6, 46], [-4.6, 64]];
      poles.forEach((p, i) => { PR.pole(b, p[0], p[1], p[0] === 4.6 || p[0] === -4.6 ? 0 : PI / 2); const q = poles[i + 1]; if (q && (q[0] === p[0] || q[1] === p[1])) for (const s of [-0.6, 0.6]) {
        const vert = q[0] === p[0]; PR.wire(b, p[0] + (vert ? s : 0), 7.55, p[1] + (vert ? 0 : s), q[0] + (vert ? s : 0), 7.55, q[1] + (vert ? 0 : s), 0.6); } });
      PR.wreckTruck(b, 4.6, 56, 0.08, { fire: true, fs: 1.6 });      // one of theirs from yesterday, burnt out on the verge and still burning (December 2026: it was a whole lorry)
      L.spawn = { x: START.x, z: START.z, yaw: PI };
      L.exit = { x: EXIT.x, z: EXIT.z };
      for (const s of SUP) for (let k = 0; k < 2; k++) b.box('paint_olive', 0.5, 0.26, 0.3, s.x + k * 0.06, 0.13 + k * 0.26, s.z, { ch: 0.02, ry: k * 0.2 });
      // --- the two tanks: the first up the south road to the hedgehogs; the second in by the east road, up the north road and
      //     into the farm lane's mouth, where it turns on the spot to face down the lane at the farmyard's east gate
      const verb = 'Hold to set the charge on its engine deck';
      L.targets = [
        { id: 'T1', label: 'Tank', kind: 'tank', x: 0, z: 31.75, route: [[0, 88], [0, 30]], face: PI, reach: 2.6, big: 1.8, verb: verb, cp: { x: -8.5, z: 38.5, yaw: 0 }, onPark: parked },
        { id: 'T2', label: 'Tank', kind: 'tank', x: -2.75, z: -25, route: [[80, 0], [0.5, 0], [0.5, -25], [-4.5, -25]], road: 5.4, face: -PI / 2, reach: 2.6, big: 1.8, verb: verb, cp: { x: 2, z: -36, yaw: PI }, onPark: parked }
      ];
      // --- the men with each tank (see spawnPart): behind the first, out of sight of the barricade; round the second's back
      const post = (part, k, x, z, o) => { L.posts.push(Object.assign({ part: part, k: k, x: x, z: z }, o)); };
      post('t1', 'r', -10, 39.5, { face: PI }); post('t1', 's', 9.5, 40.5, { face: PI }); post('t1', 'r', -3.5, 44, { face: PI });
      post('t2', 'r', -1.5, -33.5, { face: PI }); post('t2', 's', 4.2, -18, { face: 0 }); post('t2', 'r', 9.5, -25, { face: PI / 2 });
      L.gates = [G_S, G_SW, G_SE, G_E, G_NE, G_W, G_NW];

      // --- December 2026: yesterday's fighting is still lying in the village: wrecks on the verges and in the fields,
      //     shell holes, rubble, a car burnt out in the square, sandbags thrown up across its corner. From a stream of its
      //     own (PR.apart). The tanks drive their routes without steering, so the south road (x within 2.8 of 0 from z 28),
      //     the east road (z within 2.8 of 0), the north road to the lane mouth and the lane mouth itself stay clear.
      PR.apart(7312, () => {
        PR.wreckCar(b, 6.5, -7.2, 1.1); PR.sandbags(b, -11, -2.6, -6.6, -3.1, 3); PR.litter(b, -4, -6, 5, 18); PR.litter(b, 6, 6, 4, 12); PR.kit(b, -7.5, 6.5); PR.kit(b, 9.5, -2.8);
        PR.wreckTank(b, 56, -12, 0.3, { broken: true, turn: -0.8, fire: true, fs: 1.5 }); PR.wreckCar(b, 50, 4.6, 1.45, { mat: 'wreck_olive' });
        PR.wreckTruck(b, -4.6, -54, Math.PI, { mat: 'wreck_olive' });
        for (const [cx, cz, r] of [[5.5, 33, 1.4], [-6, 52, 1.6], [7, 70, 1.5], [-14, 60, 1.7], [18, 64, 1.5], [-36, 38, 1.4], [28, 30, 1.5], [40, 40, 1.4], [33, -42, 1.6], [-44, -12, 1.5],
          [44, 14, 1.4], [-52, 30, 1.6], [2.5, -58, 1.3], [-20, -60, 1.6], [24, -36, 1.4], [62, 30, 1.5], [-62, -40, 1.5], [14, 44, 1.2]]) PR.crater(b, cx, cz, r);
        PR.fallenTree(b, 37, 46, 0.3, 7, 0.75); PR.rubble(b, 42.5, -10, 1.1, { h: 0.75 }); PR.timber(b, 35, -3.8, 0.1, 3); PR.litter(b, 34, -10, 5, 14);
        PR.rubble(b, -44, 8.5, 1.0, { h: 0.7, mat: 'plaster' }); PR.litter(b, -20, -2, 5, 14); PR.kit(b, -30, -16);
        PR.litter(b, -30, -30, 6, 16); PR.kit(b, -21, -27); PR.timber(b, -42.5, -30, 1.4, 2);
        // more cover in the square's south half and the street beyond the barricade, and in the north road past the lane
        // mouth (clear of the second tank's turn on the spot at (-4.5, -25), about 3.4 m round it)
        PR.wreckCar(b, 9.5, 5.6, Math.PI / 2 - 0.1); PR.sandbags(b, -13.5, 5.2, -10.2, 4.6, 3); PR.wreckCar(b, 4.3, 16.5, 0.08, { mat: 'wreck_olive' });
        PR.wreckCar(b, 3.9, -47.5, -0.05); PR.sandbags(b, -6, -31, -2.6, -31.4, 3); PR.litter(b, 0, -40, 4, 12); PR.rubble(b, -4.6, -44, 0.8, { h: 0.6, mat: 'stone' });
      });
    },
    after: (L, S) => {
      // the relief column's first two lorries, up the north road: drawn apart from the map, and only there at the end
      const bb = new MO.Builder(); PR.truck(bb, 0.7, -70, 0, 'paint_olive'); PR.truck(bb, -0.6, -79, 0.03, 'paint_olive');
      L.relief = new THREE.Group(); bb.build(L.relief, { dynamic: true }); L.relief.visible = false; S.add(L.relief);
    },
    bombs: () => bombs,
    objective: (M) => { const i = phase(M.state_());
      if (i === 0) return { title: 'Get to the barricade on the south road' };
      if (i <= 2) return { title: 'Hold the crossroads' };
      if (i === 3) return { title: 'Knock out the tank: a charge on its engine deck', count: 'Tanks', done: M.done, total: 2 };
      if (i === 4) return { title: 'Fall back to the farm west of the square' };
      if (i === 5) return { title: 'Hold the farm' };
      return { title: 'Knock out the second tank', count: 'Tanks', done: M.done, total: 2 }; },
    exitWhen: (M) => M.state_().phase === 'relief',
    marks: (M) => [
      { x: 0, z: BAR - 1, y: 1.6, label: MO.T('Barricade'), get hide() { return phase(M.state_()) !== 0; } },
      { x: FY.x1, z: -25, y: 1.8, label: MO.T('Farm'), get hide() { return phase(M.state_()) !== 4; } },
      M.foeSide(0, 48, (st) => phase(st) === 1), M.foeSide(50, 0, (st) => phase(st) === 2 && st.sent), M.foeSide(-54, -42, (st) => phase(st) === 5)      // each attack's own gates (below): the street, the east road, the fields west of the farm
    ].concat(SUP.map((s) => ({ x: s.x, z: s.z, y: 1.1, label: MO.T('Ammunition'), opt: true, ammo: true, get hide() { const i = phase(M.state_()); return i < s.ph[0] || i > s.ph[1]; } }))),
    lean: () => (['w1', 'hold'].includes(MO.mission.state_().phase) ? 0.25 : 1),      // (squad.js: in the first attack and in the yard's last hold your men hold on without you, but the fight is yours to win. In between you leave them for the tanks)
    skipPost: () => true,      // (the posts are only the tanks' men, put out by spawnPart)
    intro: (M) => { M.say(WHO, 'They will come up the south road first. Get down to the barricade with Abbott and Reyes.', 5.5); },
    onBegin: (M, st) => {
      const L = MO.level, P = MO.player, i = phase(st);
      bombs.length = 0; mortT = 3; rumbleT = 6; st.phase = PH[i];
      // the tanks: not there until their turn (a wreck stays a wreck); one whose turn it is comes back where it was
      for (const t of L.targets) if (t.tank.state !== 'dead') t.tank.off();
      if (i === 3) tank(1).tank.go();
      if (i === 6) tank(2).tank.place();
      L.relief.visible = i === 7;
      // Hale and Marsh are with you all the way; Abbott and Reyes hold the barricade, then the farmyard's gates
      const spot = (k) => { for (const [dx, dz] of [[1.2, 0], [-1.2, 0], [0, -1.2], [0, 1.2]]) { const x = P.pos.x + dx * (k + 1), z = P.pos.z + dz * (k + 1); if (MO.phys.walkable(x, z)) return [x, z]; } return [P.pos.x, P.pos.z]; };
      ['Hale', 'Marsh'].forEach((n, k) => { const s = spot(k); MO.squad.add(n, s[0], s[1]); });
      const D = i >= 4 ? DEF.farm : DEF.bar; ['Abbott', 'Reyes'].forEach((n, k) => MO.squad.add(n, D[k].x, D[k].z, false, D[k]));
      if (i === 1) MO.enemies.wave(4, 1, [G_S, G_SE, G_SW]);
      if (i === 2) { st.sent = st.off = 0; st.t = 0; }
      if (i !== 6) st.scouts = 0;
      if (i === 4) MO.enemies.wave(3, 1, [G_S, G_SE, G_E]);
      if (i === 5) MO.enemies.wave(3, 2, [G_W, G_NW]);
    },
    onBlow: (M, t, st) => {
      const EN = MO.enemies, P = MO.player;
      EN.shout(t.x, t.z, 45, P.pos.x, P.pos.z);
      if (t.id === 'T1') { st.phase = 'fall'; st.t = 0; mortT = 4;
        for (const f of MO.squad.list) { const k = ['Abbott', 'Reyes'].indexOf(f.name); if (k >= 0) { f.post = DEF.farm[k]; f.way = null; } }
        EN.wave(4, 2, [G_S, G_SE, G_E]); MO.hud.wave(MO.T('Fall back'));
        M.say(WHO, 'Got it! But there is more armour on the way, and the barricade won\'t stop it. Everyone back to the farm west of the square. Move!', 6); }
      else { st.phase = 'relief'; EN.queue.length = 0; MO.level.relief.visible = true; M.openExit(); MO.audio.play('objective', { vol: 0.7, delay: 1.2 });
        M.say(WHO, 'That is both of them! And there is the relief column, on the north road. Go and meet them.', 5.5); }
    },
    update: (M, dt, st) => {
      const P = MO.player, p = P.pos, EN = MO.enemies, A = MO.audio, ph = phase(st);
      st.t = (st.t || 0) + dt;
      // --- the barricade: the first attack when you get there (or soon after anyway), a breath, the second with mortars
      if (ph === 0 && (Math.hypot(p.x, p.z - BAR + 2) < 5.5 || st.t > 45)) { st.phase = 'w1'; st.t = 0; EN.wave(6, 2, [G_S, G_SE, G_SW]); MO.hud.wave(MO.T('Here they come')); M.objective();
        M.say(WHO, 'Here they come: up the street, and through the gardens and the orchard either side. Watch the gaps between the houses.', 5); }
      if (ph === 1 && st.t > 20 && beaten(st)) { st.phase = 'w2'; st.t = 0; st.sent = st.off = 0; M.checkpoint(CP.bar); M.objective();
        M.say(WHO, 'That is the first lot. Ammunition is by the wall behind the barricade. They won\'t come the same way twice.', 5); }
      if (ph === 2) {
        // (they set off when you are set, loaded, restocked and healed, or after 8 s: it takes them a good 10 s to come into sight, and until 25 December 2026 that came on top of the 8)
        if (!st.off && (st.t > 8 || (st.t > 2 && P.hp >= P.cap - 1 && MO.weapon.ready()))) { st.off = 1; EN.wave(4, 3, [G_E, G_NE, G_SE]); }      // (five riflemen until December 2026, when some of them got stuck on the way and now none does)
        if (st.off && !st.sent && st.t > 7) { st.sent = 1;
          MO.hud.wave(MO.T('Mortars!')); mortT = 1.5;
          M.say(WHO, 'Mortars! And they are coming round by the east road this time. Don\'t let them into the square behind you.', 5); }
        if (st.sent && st.t > 30 && beaten(st)) tankOne(M, st); }
      // --- the fall-back: in through any of the farm's gates
      if (ph === 4 && inYard(p.x, p.z)) { st.phase = 'hold'; st.t = 0; M.checkpoint(CP.yard); EN.wave(4, 2, [G_W, G_NW]); MO.hud.wave(MO.T('Counter-attack')); M.objective();
        M.say(WHO, ['Reyes', 'Abbott'].every((n) => MO.squad.list.some((f) => f.name === n && f.alive)) ? 'Into the yard and keep your heads down. They will try the west side now. Reyes, Abbott: a gate each.' : 'Into the yard and keep your head down. They will try the west side now.', 5); }
      if (ph === 5 && ((st.t > 30 && beaten(st)) || st.t > 80)) { st.phase = 'tank2'; st.t = 0; M.checkpoint(CP.house); tank(2).tank.go(); M.objective(); MO.hud.wave(MO.T('Tank!'));
        M.say(WHO, 'Another tank, coming in by the east road. Stay out of sight of the lane until it stops.', 5); }
      // (it is half a minute on the road, forty seconds before `road` above, and until 25 December 2026 there was nothing to do but wait for it: two riflemen come ahead of it, over the fields west of the yard)
      if (ph === 6 && !st.scouts && st.t > 3) { st.scouts = 1; if (tank(2).tank.state === 'drive') EN.wave(2, 0, [G_W, G_NW]); }
      // (and those two were beaten ten seconds in, with 24 s of nothing left before it stopped: two more set off once they are, never on top of them, and not so late that they arrive with the tank)
      if (ph === 6 && st.scouts === 1 && st.t > 11 && st.t < 24 && !EN.queue.length && EN.alive() <= 1 && tank(2).tank.state === 'drive') { st.scouts = 2; EN.wave(2, 0, [G_W, G_NW]);
        M.say(WHO, 'Two more in the west field. Deal with them before the tank gets here.', 4); }
      // --- mortars: the second attack and the fall-back
      if ((ph === 2 && st.sent) || ph === 4) { mortT -= dt; if (mortT <= 0) { mortT = 2.6 + Math.random() * 2.8; mortar(); } }
      for (let i = bombs.length - 1; i >= 0; i--) { const q = bombs[i]; q.t -= dt; if (q.t <= 0) { bombs.splice(i, 1); burst(q); } }
      // --- ammunition (behind the barricade, in the farmyard)
      for (const s of SUP) if (ph >= s.ph[0] && ph <= s.ph[1] && Math.hypot(s.x - p.x, s.z - p.z) < 1.7 && MO.weapon.restock()) { MO.hud.msg(MO.T('Ammunition restocked')); A.play('mag_in', { vol: 0.7, pitch: 0.85 }); }
    },
    ambient: (M, dt) => {      // the front: guns a long way off
      const P = MO.player; rumbleT -= dt;
      if (rumbleT <= 0) { rumbleT = 9 + Math.random() * 16; const a = Math.random() * PI - PI / 2; MO.audio.play('explosion_far', { x: P.pos.x + Math.sin(a) * 260, y: 40, z: P.pos.z + Math.cos(a) * 260, vol: 0.55, pitch: 0.55 + Math.random() * 0.2 }); }
    },
    cpLine: 'You go back in from your last checkpoint.', startLine: 'You go back to the square.',
    doneLine: 'The relief column came up the north road at eight. The crossroads held, and their armour never got through.'
  });
})();
