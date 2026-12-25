/* WWII: Frontline: the story. The campaign's words (the Story screen on the title: MO.story) and the film that opens each
   mission (cine.js plays them: MO.cine.film). All of it is this game's own invention: the section, its people, the
   operation's name and the places are made up; only the dates and the two regions are history.

   The story in one paragraph. "Midnight" is the planners' name for a job given to one glider section of twelve under
   you, Sergeant Rowan: go in ahead of the landings, at night, and break what would stop them. The glider (Chalk 7) loses
   its tow to flak on the night of 5 June 1944 and comes down three miles short, beside a hamlet with a flak battery
   (mission 1). Corporal Dunning, the section's signaller, is the voice on your radio; Hale and Marsh are the two of the
   stick you find. From there each mission follows from the last: the guns silenced, the landings need the bridge (2); at
   the bridge Marcel, a Resistance driver, brings word of a fuel train (3) and the plans of the coast batteries, which he
   has to carry across a watched square (4); the plans show the battery on the dunes (5); the armour gathering to cut the
   beachhead has one road, through Les Quatre-Chemins (6); an order found there names the corps headquarters in the
   Château de Mérival (7). Six months later the same men, fewer, are in the Ardennes in the snow (8).

   The films are short (17 to 27 seconds) and say only what you need to follow the campaign; the Story screen has the
   longer telling for whoever wants it (an owner's wish, 25 December 2026: less story, and all of it skippable). Skipping
   one goes to its slide, MO.story.briefs: a title, what happened, why it matters, and last what to do (js/cine.js).

   A film is a function of the level (so it can read the start point and the targets) that returns { shots: [...] }; the
   coordinates in it are that mission's own map (x east, z south, metres), so a map that moves things must move its film. */
(function () {
  'use strict';
  const MO = window.MO, C = MO.cine, PR = MO.props, PI = Math.PI, lerp = MO.lerp, R = Math.random, rr = (a) => (R() - 0.5) * 2 * a;

  MO.story = {
    prologue: { title: 'Operation Midnight', text: 'Spring 1944. Before the landings can begin, somebody has to go in ahead of them, at night, and break the things that would stop them: guns, bridges, fuel, radios. The men picked for it are one glider section of twelve, under you, Sergeant Rowan. The planners call the job Midnight. The section took the name for itself.' },
    chapters: {
      nightdrop: { before: 'Chalk Seven lifts off at ten past eleven on 5 June, on a tow rope behind a transport. Over the coast the flak finds the tug, and the rope parts three miles short of the landing zone. The glider comes down hard in a field outside a hamlet. You wake beside the wreck with a radio that still works, Corporal Dunning on the other end of it, and a flak battery tearing into the second wave overhead.',
        after: 'You spiked all three guns and found two of your own on the way, Hale and Marsh. The second wave came in clean.' },
      bridge: { before: 'With the battery quiet, the landings need a road inland, and the only bridge for ten miles that will carry a tank is wired to blow. You, Hale and Marsh walk four miles of hedgerow in the dark to be there at first light.',
        after: 'The wires were cut, and the bridge held through three counter-attacks. By the middle of the morning our armour was rolling over it.' },
      railyard: { before: 'At the bridge a Frenchman climbs down from a baker\'s lorry and asks who is in charge. His name is Marcel, he drives for the Resistance, and he has seen a fuel train standing in the yard on the edge of his town with steam up, bound for the tanks that are meant to throw the landings back into the sea. He drives you there himself.',
        after: 'The train burned until morning. Marcel drove you out with the yard coming apart behind you.' },
      clocktower: { before: 'Marcel did not come only about the train. In his coat are the plans of the coast batteries, and the people who can get them to England are on the far side of a market square that is watched from every corner. He will walk across it at twenty to ten. You will be in the clock tower with a rifle.',
        after: 'Marcel got across. The plans were on a boat before midnight, and the belfry took a shell for it.' },
      battery: { before: 'The plans show four heavy guns in concrete on the dunes, still shelling the beach where the supply ships unload. The ships come back at first light. Dunning brings the radio up to the wire himself for this one, and you, Hale and Marsh go through it at three in the morning.',
        after: 'Four guns wrecked, one flare from the point, and the ships found their range. A boat took you off the beach.' },
      crossroads: { before: 'A day asleep in a barn, then a lorry north. The enemy\'s armour is gathering to cut the beachhead in two, and on this part of the front it has one road: through Les Quatre-Chemins, where four roads meet. Abbott and Reyes have held the village since the ninth. They are down to two.',
        after: 'Two tanks burning, and the relief column in the square by eight. One of their officers carried an order with the name of a château on it.' },
      chateau: { before: 'The order came from a corps headquarters in the Château de Mérival, a few kilometres behind their line. Marcel drove supplies to that house for years and knows its kitchen door. The plans for their next attack are in the general\'s safe. Nobody has asked you to go. Dunning says that is because nobody thought anyone would.',
        after: 'The plans crossed the Channel by noon. When the counter-attack came two days later, the guns were waiting for it. Normandy was over for the section.' },
      radiomast: { before: 'Six months on. The section that landed twelve strong is five, and it is snowing in the Ardennes. The enemy\'s last offensive has broken through the forest, and a signals compound in the woods is calling his guns down on your line. The same men, the same kind of night, one more thing to break.',
        after: 'The mast is down. The guns were blind until dawn, and by dawn the line had held.' }
    },
    /* the slide a skipped film goes to: three short lines at most, the last one the job (when: what stands over the title, the mission's own place and time if left out) */
    briefs: {
      nightdrop: { title: 'Operation Midnight', lines: ['Flak cut your glider loose three miles short. You came down beside a hamlet.', 'Its three guns are shooting down the second wave.', 'Destroy all three guns.'] },
      bridge: { title: 'The only bridge', lines: ['The landings need a road inland. No other bridge for ten miles will carry a tank.', 'They have wired this one to blow.', 'Cut the wires on both charges, then hold the bridge.'] },
      railyard: { title: 'Marcel\'s train', lines: ['Marcel drives for the Resistance. He brought you to a train full of fuel.', 'It is for the tanks that will attack the beaches.', 'Set three charges on the tank wagons, then get to his truck.'] },
      clocktower: { title: 'Marcel\'s crossing', lines: ['Marcel is carrying the plans of every gun on this coast.', 'To hand them over he has to walk across a guarded square.', 'Get up the clock tower and shoot anyone who goes for him.'] },
      battery: { title: 'The guns on the dunes', lines: ['Marcel\'s plans led you here: four heavy guns, shelling the beach where our ships unload.', 'The ships come back at first light.', 'Get through the wire and destroy all four guns.'] },
      crossroads: { title: 'The road north', lines: ['Their tanks are gathering to cut the beachhead in two. Their only road runs through this village.', 'Abbott and Reyes are all that is left of the men holding it.', 'Hold the crossroads until the relief column comes.'] },
      chateau: { title: 'Behind their line', lines: ['The tanks at the crossroads were sent from this house.', 'The plans for their next attack are in the general\'s safe.', 'Get in quietly, take the plans, and meet Marcel at the back gate.'] },
      radiomast: { title: 'Six months later', lines: ['It is December. Of the twelve who landed, five are left.', 'A radio in these woods is calling shells down on your line.', 'Destroy the transmitter in the bunker, then drop the mast.'] },
      end: { title: 'The twelve', when: 'June to December 1944', lines: ['The mast is down, and the line held.', 'Twelve of you landed in June. Five are left: Rowan, Dunning, Hale, Marsh and Reyes.', 'The ships came in, and the bridge is still standing.'] }
    }
  };
  if (!C) return;

  // ------------------------------------------------------------------------------------------ things the films share
  const F = () => MO.fx;
  /* a glider in the air, its nose toward +z: a plywood fuselage, a high wing, a tail */
  function gliderParts(b) {
    const O = 'paint_olive';
    b.add(MO.lathe([[0, -10], [0.45, -9.7], [0.8, -6.5], [1.12, -1.5], [1.15, 3], [0.98, 5.3], [0.55, 6.5], [0, 6.9]], 12), O, MO.xf(0, 0, 0, PI / 2, 0, 0), 0.8);
    b.box(O, 26.5, 0.3, 3.1, 0, 1.15, 1.6, { ch: 0.1, col: 0.75 }); b.box(O, 8.4, 0.2, 1.9, 0, 0.5, -9, { ch: 0.06, col: 0.75 }); b.box(O, 0.22, 2.7, 2.3, 0, 1.6, -9.1, { ch: 0.06, col: 0.8 });
    for (const s of [-1, 1]) { b.box(O, 0.12, 1.5, 0.14, s * 1.8, 0.35, 1.6, { ch: 0.02, rz: s * -0.75, col: 0.6 }); b.cyl('rubber', 0.36, 0.36, 0.22, s * 1.25, -1.2, 2.4, { rz: PI / 2, seg: 10 }); }
    b.box('steel_dark', 0.9, 0.5, 1.5, 0, 0.55, 5.4, { ch: 0.2, col: 0.5 });      // the cockpit's glazing, dark
  }
  const fly = (g, x, y, z, yaw, pitch, bank) => { g.rotation.order = 'YXZ'; g.position.set(x, y, z); g.rotation.set(pitch || 0, yaw || 0, bank || 0); };
  /* tracer going up from a gun on the ground toward a point in the sky, and the burst where its shell goes off */
  function flakAt(S, gx, gz, tx, ty, tz, miss) {
    const ox = gx, oy = 2.5, oz = gz, ax = tx + rr(miss), ay = ty + rr(miss * 0.5), az = tz + rr(miss), dx = ax - ox, dy = ay - oy, dz = az - oz, d = Math.hypot(dx, dy, dz), V = 170, life = d / V;
    F().add.add({ x: ox, y: oy, z: oz, vx: dx / d * V, vy: dy / d * V, vz: dz / d * V, life: life, size: 0.9, r: 3.4, g: 2.1, b: 0.8, kind: 1 });
    (S.v.bursts = S.v.bursts || []).push({ t: life, x: ax, y: ay, z: az });
  }
  function bursts(S, dt) { const L = S.v.bursts || []; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; if (q.t > 0) continue; L.splice(i, 1);
    F().add.add({ x: q.x, y: q.y, z: q.z, life: 0.2, size: 4, grow: 26, r: 5, g: 3.6, b: 1.8 }); F().smoke.add({ x: q.x, y: q.y, z: q.z, vx: 2, vy: 0.5, life: 4, size: 6, grow: 1.6, r: 0.03, g: 0.03, b: 0.035, a: 0.45, fade: 1 }); } }
  const every = (S, key, dt, gap, fn) => { S.v[key] = (S.v[key] === undefined ? 0 : S.v[key]) - dt; if (S.v[key] <= 0) { S.v[key] = gap * (0.6 + 0.8 * R()); fn(); } };
  /* a lorry to drive along a road (its nose toward +z), and the two dim hooded lamps on its nose */
  function lorry(S, mat, open) { const g = S.prop((b) => PR.truck(b, 0, 0, 0, mat || 'paint_olive', open ? { open: true } : undefined), { cast: false }); g.rotation.order = 'YXZ'; return g; }
  const drive = (g, x0, z0, x1, z1, k, bump) => { const x = lerp(x0, x1, k), z = lerp(z0, z1, k); g.position.set(x, MO.phys.floor ? 0 : 0, z); g.rotation.y = Math.atan2(x1 - x0, z1 - z0); g.rotation.z = bump ? Math.sin(MO.time * 9) * 0.006 : 0; return g; };
  const eyeOf = (L) => [L.spawn.x, (L.spawn.y || 0) + 1.66, L.spawn.z];
  const ahead = (L, d, y) => { const s = L.spawn, yaw = s.yaw || 0; return [s.x - Math.sin(yaw) * d, y === undefined ? 1.66 : y, s.z - Math.cos(yaw) * d]; };

  // ------------------------------------------------------------------------------------------ 1. Night Drop
  C.film('nightdrop', (L) => {
    const guns = L.targets.map((t) => [t.x, t.z]), sp = L.spawn, GX = -70, GY = 175, FLY = 5.5;      // (FLY: seconds on the rope before the flak hits)
    let gl = null, tug = null, rope = null, others = [];
    const gz = (t) => 300 - t * 46;        // the glider's place along its run north, t seconds into the flight
    const setRope = () => { const p = rope.geometry.attributes.position; p.setXYZ(0, gl.position.x, gl.position.y + 0.2, gl.position.z + 6.5); p.setXYZ(1, tug.position.x, tug.position.y - 0.4, tug.position.z - 9); p.needsUpdate = true; };
    /* the one shot that looks down on the hamlet: the ground is a 700 m square, whose corner showed against black, so it is four times as wide while the shot
       lasts; and the searchlights are out, or the foot of each beam hangs in the air. On the rope the ground is not drawn at all (sea):
       a corner of it lay under the glider as a pale slab, and below you is the sea at night */
    const sea = (on) => { MO.ground.mesh.visible = !on; };
    const high = (on) => { const g = MO.ground.mesh, k = on ? 4 : 1; if (g.matrix.elements[0] !== k) { g.matrix.elements[0] = g.matrix.elements[10] = k; g.matrixWorldNeedsUpdate = true; } for (const q of L.beams || []) q.visible = !on; };
    return { music: 0.55, shots: [
      { t: 5.5, map: { sheet: 'channel', from: 'airfield', via: ['coast'], to: 'nightdrop', show: ['dz'], mark: ['coast', 0.7, 'Tow rope cut'], kicker: '5 June 1944, 23:10', title: 'Operation Midnight' }, fadeIn: 0.8, fadeOut: 0.5,
        cap: [[0.7, 'One night to break the guns behind the beaches. Twelve men, one glider.']] },
      { t: FLY, fadeIn: 0.7, slug: 'Over the coast of Normandy. 6 June 1944, 01:31', cam: [0, 0, 0], look: [0, 0, 0], fov: [42, 46],
        cap: [[0.7, 'A plywood glider on the end of a rope, over a coast full of guns.']],
        on: (S) => {
          gl = S.prop(gliderParts, { cast: false }); tug = S.add(PR.plane(MO.R.scene)); tug.visible = true; others = [0, 1].map(() => { const p = S.add(PR.plane(MO.R.scene)); p.visible = true; return p; });
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); rope = S.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x8a8672 }))); rope.frustumCulled = false; rope.material.userData = {}; rope.userData.ownMat = true;
          S.v.eng = S.loop('tank_engine'); S.v.ft = 0; sea(true); },
        off: () => sea(false),
        tick: (S, k, dt, t) => {
          const z = gz(t), bob = Math.sin(t * 1.3) * 0.5; fly(gl, GX, GY + bob, z, PI, 0.02, Math.sin(t * 0.9) * 0.04); fly(tug, GX + Math.sin(t * 0.7) * 0.8, GY + 6, z - 62, PI, 0, 0); setRope();
          others.forEach((p, i) => fly(p, GX + (i ? 120 : -95), GY + (i ? 30 : -18), z - 160 + i * 240, PI, 0, 0));
          const cam = MO.R.camera; cam.position.set(GX - 19 + k * 5, GY + 3.5 - k * 1.5, z + 24 - k * 6); cam.lookAt(GX + 2, GY + 1, z - 18); MO.player.pos.set(cam.position.x, 0, cam.position.z);
          every(S, 'ft', dt, 0.16, () => { const g = guns[Math.floor(R() * guns.length)]; flakAt(S, g[0], g[1], GX + 20 + rr(40), GY + rr(16), z - 50 - R() * 140, 30); }); bursts(S, dt);
          every(S, 'fs', dt, 1.1, () => S.sfx('flak', { x: GX, y: 20, z: z - 60, vol: 0.5 })); every(S, 'fb', dt, 1.6, () => S.sfx('explosion_far', { x: GX + rr(40), y: GY, z: z - 80, vol: 0.45 }));
          S.v.eng.set(tug.position.x, tug.position.y, tug.position.z, 0.9, 1.5); F().shake = Math.max(F().shake, 0.1);
        } },
      { t: 4.8, cam: [0, 0, 0], look: [0, 0, 0], fov: 46,
        cap: [[1.2, 'The flak hit our tug three miles short, and the rope went.']],
        on: () => sea(true),
        tick: (S, k, dt, t) => {
          const T0 = FLY + t, z = gz(T0), hit = t > 0.9, h = Math.max(0, t - 0.9), cam = MO.R.camera;
          if (hit && !S.v.hit) { S.v.hit = true; rope.visible = false; F().add.add({ x: tug.position.x + 3, y: tug.position.y, z: tug.position.z, life: 0.4, size: 22, grow: 90, r: 6, g: 4, b: 1.6 }); F().shake = 0.9; S.sfx('explosion', { x: tug.position.x, y: tug.position.y, z: tug.position.z, vol: 0.9 }); S.sfx('hit_wood', { vol: 0.9 }); }
          fly(gl, GX - h * h * 1.2, GY - h * h * 1.6, z, PI + h * 0.05, -h * 0.07, hit ? -0.1 - h * 0.09 : 0);
          fly(tug, GX + h * h * 3.2, GY + 6 - h * h * 2.6, z - 62 - h * 6, PI - h * 0.09, -h * 0.08, h * 0.22); if (!hit) setRope();
          if (hit) { for (let i = 0; i < 2; i++) F().add.add({ x: tug.position.x + 4.4 + rr(1), y: tug.position.y + rr(0.6), z: tug.position.z + 2 + rr(1), vx: rr(2), vy: 2, vz: 30, life: 0.4 + R() * 0.4, size: 4 + R() * 3, grow: -4, r: 4.6, g: 1.9, b: 0.4, a: 1, fade: 1 });
            if (R() < 0.5) F().smoke.add({ x: tug.position.x + 4.4, y: tug.position.y, z: tug.position.z + 4, vz: 20, vy: 1, life: 4, size: 5, grow: 3, r: 0.02, g: 0.02, b: 0.022, a: 0.5, fade: 1 }); }
          others.forEach((p, i) => fly(p, GX + (i ? 120 : -95), GY + (i ? 30 : -18), gz(T0) - 160 + i * 240, PI, 0, 0));
          cam.position.set(GX - 12 - h * 1.5, GY + 4 - h * h * 1.2, z + 20); cam.lookAt(gl.position.x + 3, gl.position.y + 1, z - 26); MO.player.pos.set(cam.position.x, 0, cam.position.z);
          every(S, 'ft', dt, 0.14, () => { const g = guns[Math.floor(R() * guns.length)]; flakAt(S, g[0], g[1], GX + 20 + rr(40), GY + rr(16), z - 50 - R() * 140, 30); }); bursts(S, dt);
          S.v.eng.set(tug.position.x, tug.position.y, tug.position.z, hit ? Math.max(0, 0.9 - h * 0.25) : 0.9, hit ? 1.5 - h * 0.12 : 1.5);
        }, off: (S) => { sea(false); tug.visible = false; others.forEach((p) => { p.visible = false; }); S.v.eng.set(0, 0, 0, 0, 1); } },
      { t: 4.2, fadeIn: 0.25, cam: [0, 0, 0], look: [0, 0, 0], fov: [50, 62],
        cap: [[0.3, 'You pick a field, and you hope.']],
        tick: (S, k, dt, t) => {
          const e = k * 0.8 + k * k * 0.2, x0 = sp.x + 62, z0 = sp.z + 150, x1 = sp.x - 3, z1 = sp.z - 8, dl = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / dl, dz = (z1 - z0) / dl;
          const x = lerp(x0, x1, e), y = lerp(58, 2.4, Math.pow(e, 0.85)), z = lerp(z0, z1, e), wob = Math.sin(t * 2.6) * 0.08 * (1 - e * 0.5);
          high(true);
          fly(gl, x, y, z, Math.atan2(dx, dz), 0.14 - e * 0.1, wob);
          const cam = MO.R.camera; cam.position.set(x - dx * 25 + dz * 3, y + 6.5 - e * 2.5, z - dz * 25 - dx * 3); cam.lookAt(x + dx * 16, y - 3, z + dz * 16); cam.rotateZ(wob * 0.6); MO.player.pos.set(cam.position.x, 0, cam.position.z); F().shake = Math.max(F().shake, 0.15 + k * k * 0.75);
          every(S, 'ft', dt, 0.3, () => { const g = guns[Math.floor(R() * guns.length)]; flakAt(S, g[0], g[1], rr(80), 150 + rr(30), rr(80), 40); }); bursts(S, dt);
        }, off: (S) => { gl.visible = false; high(false); } },
      { t: 1.8, black: true, slug: L.def.stamp, on: (S) => { S.sfx('melee_wall', { vol: 1 }); S.sfx('hit_wood', { vol: 1 }); S.sfx('explosion', { vol: 0.5, pitch: 0.7 }); F().shake = 1; }, tick: (S, k, dt, t) => { if (t > 0.35 && !S.v.c2) { S.v.c2 = true; S.sfx('hit_wood', { vol: 0.8, pitch: 0.8 }); S.sfx('melee_wall', { vol: 0.7, pitch: 0.7 }); } } },
      { t: 5.5, ease: true, toPlayer: true, fadeIn: 1.8, cam: [sp.x + 0.5, 0.24, sp.z + 0.6], look: [-36, 1.6, 55], fov: 58, roll: [1.15, 0], capHold: true,
        cap: [[0.9, 'I came to beside the wreck. Close by, the guns we had come for were still firing.']],
        tick: (S, k, dt) => { every(S, 'ft', dt, 0.5, () => { const g = guns[Math.floor(R() * guns.length)]; flakAt(S, g[0], g[1], rr(80), 150 + rr(30), rr(80), 40); }); bursts(S, dt); every(S, 'fs', dt, 2.2, () => S.sfx('flak', { x: guns[0][0], y: 3, z: guns[0][1], vol: 0.6 })); } }
    ] };
  });

  // ------------------------------------------------------------------------------------------ the shots the films share
  /* a point given from where the mission starts: f metres ahead of the way you face there, r metres to your right */
  const pt = (L, f, r) => { const s = L.spawn, yaw = s.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw); return [s.x + fx * f - fz * (r || 0), s.z + fz * f + fx * (r || 0)]; };
  /* the nearest place to x, z that a man can stand */
  const free = (x, z) => { const Ph = MO.phys; for (let r = 0; r < 9; r += 0.7) for (let k = 0; k < (r ? 12 : 1); k++) { const a = k / 12 * PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (Ph.walkable(px, pz) && !Ph.blocked(px, 0, pz, 0.34, 1.7)) return [px, pz]; } return [x, z]; };
  const mapShot = (m, cap, t) => ({ t: t || 5.5, map: m, fadeIn: 0.8, fadeOut: 0.5, slug: '', cap: cap });
  /* one of the mission's title views, drifting d metres toward what it looks at (or along `to`) */
  const viewShot = (v, o) => { const dx = v[3] - v[0], dy = v[4] - v[1], dz = v[5] - v[2], l = Math.hypot(dx, dy, dz) || 1, d = o.d === undefined ? 2.5 : o.d;
    return Object.assign({ t: 7, fadeIn: 0.7, fov: [50, 47], cam: [v[0], v[1], v[2], v[0] + dx / l * d + (o.sx || 0), v[1] + dy / l * d + (o.sy || 0), v[2] + dz / l * d + (o.sz || 0)], look: [v[3], v[4], v[5]] }, o); };
  /* n of ours walk in file toward where the mission starts, the camera standing off to one side of their way. The way in
     is found on the mission's own map (whichever side of the start has open ground and a path), and the camera stands
     where nothing is between it and the file. */
  const along = (P, d) => { for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l || i === P.length - 2) { const k = l ? Math.min(1, d / l) : 0; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], k), i]; } d -= l; } return [P[0][0], P[0][1], 0]; };
  const plen = (P) => { let l = 0; for (let i = 0; i < P.length - 1; i++) l += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return l; };
  const walkShot = (L, o) => { let men = []; const n = o.n || 3, side = o.side || 5.5, D = Math.abs(o.f0 || 19);
    return Object.assign({ t: 7, fadeIn: 0.7, fov: [44, 48], cam: [0, 0, 0], look: [0, 0, 0],
      on: (S) => { const Ph = MO.phys, end = free.apply(null, pt(L, -2.5, 0)); let way = null, bestL = 0; men = [];
        for (const q of [[-D, 0], [-D * 0.8, D * 0.5], [-D * 0.8, -D * 0.5], [-D * 0.4, D * 0.9], [-D * 0.4, -D * 0.9], [D * 0.2, D], [D * 0.2, -D], [-D * 0.6, 0], [D * 0.7, D * 0.6], [D * 0.7, -D * 0.6]]) { const w = pt(L, q[0], q[1]), a = free(w[0], w[1]);
          if (Math.hypot(a[0] - w[0], a[1] - w[1]) > 2 || !Ph.walkable(a[0], a[1])) continue; const pp = Ph.path(a[0], a[1], end[0], end[1]); if (!pp) continue;
          const P = [a].concat(pp.map((v) => [v.x, v.z]), [end]), l = plen(P); if (l > D * 1.7 || l < 8) continue; if (l > bestL) { bestL = l; way = P; } if (l > D * 0.8) break; }
        if (!way) { const a = free.apply(null, pt(L, -6, 0)); way = [a, end]; bestL = plen(way); }
        for (let i = 0; i < n; i++) { const d0 = Math.max(0, (n - 1 - i) * 2.1 - 0), a = along(way, (n - 1 - i) * 2.1), pts = way.slice(a[2] + 1), b = pts[pts.length - 1] || a, m = S.actor('f', a[0], a[1], Math.atan2((pts[0] || a)[0] - a[0], (pts[0] || a)[1] - a[1])); if (pts.length) S.go(m, pts, o.speed || 1.45, { straight: true }); men.push(m); }
        S.v.lx = men[1 % n].x; S.v.lz = men[1 % n].z;
        /* the camera: beside the middle of the stretch they will cover in this shot */
        const cover = Math.min(bestL, (o.speed || 1.45) * (o.t || 7) + 4), c0 = along(way, cover * 0.35), c1 = along(way, cover * 0.75), dx = c1[0] - c0[0], dz = c1[1] - c0[1], dl = Math.hypot(dx, dz) || 1, nx = -dz / dl, nz = dx / dl; let best = -1; S.v.c = [c1[0] + nx * side, c1[1] + nz * side]; S.v.h = o.h || 1.2;
        for (const sd of [side, -side, side * 0.7, -side * 0.7, side * 1.4, -side * 1.4, side * 0.45, -side * 0.45]) for (const hh of [o.h || 1.2, 2.2]) { const c = [c1[0] + nx * sd + dx / dl * 2, c1[1] + nz * sd + dz / dl * 2], y = hh + Ph.floor(c[0], 0, c[1], 0.2); let sc = 0;
          if (!Ph.blocked(c[0], 0, c[1], 3.2, 5)) sc += 3; else if (!Ph.blocked(c[0], 0, c[1], 1.2, 3)) sc += 1; if (Ph.walkable(c[0], c[1])) sc += 1;
          for (const q of [c0, c1, along(way, cover * 0.1), along(way, cover)]) if (Ph.los(c[0], y, c[1], q[0], 1.3, q[1])) sc += 1;
          if (sc > best + 0.01) { best = sc; S.v.c = c; S.v.h = hh; } } },
      tick: (S, k, dt) => { const c = S.v.c, cam = MO.R.camera, m = men[1 % men.length]; S.v.lx = MO.damp(S.v.lx, m.x, 4, dt); S.v.lz = MO.damp(S.v.lz, m.z, 4, dt);
        cam.position.set(c[0], S.v.h + MO.phys.floor(c[0], 0, c[1], 0.2), c[1]); cam.lookAt(S.v.lx, m.y + 1.25, S.v.lz); MO.player.pos.set(c[0], 0, c[1]); },
      off: (S) => { S.drop(men); } }, o); };
  /* the last shot: from behind and above the start point down into your own eyes */
  const arrive = (L, o) => { const c = pt(L, -(o.back || 7), o.r === undefined ? 2.4 : o.r), l = pt(L, 14, 0);
    return Object.assign({ t: 4.8, ease: true, toPlayer: true, squad: true, fadeIn: 0.7, fov: 50, capHold: true, cam: [c[0], (o.h || 3.4) + (L.spawn.y || 0), c[1]], look: [l[0], 1.3, l[1]] }, o); };
  /* someone stands in front of you and says his piece, then goes: seen over your shoulder */
  const talkShot = (L, o) => { let who = null; const at = free.apply(null, pt(L, o.f || 4.2, o.r || 0.8)), away = o.away || pt(L, 16, 5), c = pt(L, 0.6, -0.7), s = L.spawn;
    return Object.assign({ t: 6.2, fadeIn: 0.7, fov: [42, 40], cam: [c[0], (s.y || 0) + 1.62, c[1], c[0], (s.y || 0) + 1.6, c[1]], look: [at[0], 1.5, at[1]],
      on: (S) => { who = S.actor(o.kind || 'c', at[0], at[1], Math.atan2(s.x - at[0], s.z - at[1])); },
      tick: (S, k, dt, t) => { if (t > (o.leave || 4.7) && !S.v.left) { S.v.left = true; S.go(who, [free(away[0], away[1])], 1.6); } const cam = MO.R.camera; cam.lookAt(who.x, who.y + 1.5, who.z); },
      off: (S) => { S.drop([who]); } }, o); };

  // ------------------------------------------------------------------------------------------ 2. Bridge at Dawn
  C.film('bridge', (L) => { const V = L.def.views; return { shots: [
    mapShot({ sheet: 'normandy', from: 'nightdrop', to: 'bridge', done: ['nightdrop'], show: ['beach'], kicker: '6 June 1944, 03:50', title: 'Four miles of hedgerow' },
      [[0.7, 'The guns were quiet. Now the landings needed a road inland.']]),
    viewShot(V[1], { t: 7.5, d: 5, slug: 'Normandy. 6 June 1944, 05:40', cap: [[0.6, 'The only bridge for ten miles that would carry a tank.'], [4.1, 'They had it wired to blow.']] }),
    arrive(L, { cap: [[0.7, 'Hale, Marsh and I would go in along the river bank.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 3. Rail Yard
  C.film('railyard', (L) => { const V = L.def.views; let lor = null; return { shots: [
    mapShot({ sheet: 'normandy', from: 'bridge', to: 'railyard', done: ['nightdrop', 'bridge'], kicker: '6 June 1944, 22:40', title: 'Marcel\'s lorry' },
      [[0.7, 'A Frenchman called Marcel found us at the bridge. He knew of a train.']]),
    { t: 5.5, fadeIn: 0.7, fov: [40, 44], slug: 'Normandy. 7 June 1944, 01:05', cam: [-46, 1.25, 29.2, -46, 1.35, 29.2], look: [0, 1.4, 27.6],
      cap: [[0.7, 'He drove us through his own town with the lamps out.']],
      on: (S) => { lor = lorry(S, 'paint_field'); S.v.eng = S.loop('tank_engine'); },
      tick: (S, k) => { const e = MO.smoother(Math.min(1, k * 1.25)); drive(lor, 34, 27.6, -30, 27.6, e, k < 0.8); MO.R.camera.lookAt(lor.position.x, 1.5, lor.position.z); S.v.eng.set(lor.position.x, 1.2, lor.position.z, 0.7 * (1 - MO.sat((k - 0.75) * 4)), 1.7 - e * 0.6); },
      off: (S) => { S.v.eng.set(0, 0, 0, 0, 1); lor.visible = false; } },
    viewShot(V[0], { t: 5.5, d: 5, cap: [[0.6, 'Six wagons of fuel, for every tank between here and the coast.']] }),
    arrive(L, { cap: [[0.7, 'Marcel would wait behind the engine shed.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 4. The Clocktower
  C.film('clocktower', (L) => { const V = L.def.views; return { shots: [
    mapShot({ sheet: 'normandy', from: 'railyard', to: 'clocktower', done: ['nightdrop', 'bridge', 'railyard'], kicker: '8 June 1944, 21:15', title: 'The market town' },
      [[0.7, 'In Marcel\'s coat were the plans of every gun on that coast.']]),
    viewShot(V[0], { t: 6.8, d: 3, sy: 1.2, slug: 'Normandy. 8 June 1944, 21:30', cap: [[0.6, 'The people who needed them were across a market square.'], [3.9, 'Every corner of it was watched.']] }),
    talkShot(L, { cap: [[0.9, 'I cross at twenty to ten. If I do not reach the far side, burn what is in my coat.', 'Marcel']] }),
    arrive(L, { squad: false, cap: [[0.7, 'I would be in the clock tower, with the rifle.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 5. The Battery
  C.film('battery', (L) => { const V = L.def.views, G = L.targets.filter((t) => t.kind === 'coastGun'); return { shots: [
    mapShot({ sheet: 'normandy', from: 'clocktower', to: 'battery', done: ['nightdrop', 'bridge', 'railyard', 'clocktower'], show: ['beach'], kicker: '9 June 1944, 02:30', title: 'The guns on the dunes' },
      [[0.7, 'Marcel\'s plans showed four heavy guns, shelling the beach where our ships unloaded.']], 6),
    { t: 6.8, fadeIn: 0.7, fov: [52, 48], slug: 'The coast of Normandy. 9 June 1944, 02:55', cam: [G[3].x + 30, 9, G[3].z + 30, G[3].x + 24, 8, G[3].z + 26], look: [G[1].x, 3, G[1].z + 6],
      cap: [[0.7, 'The ships would be back at first light.'], [3.6, 'So the guns had until first light.']],
      tick: (S, k, dt) => { every(S, 'gf', dt, 1.5, () => { const g = G[Math.floor(R() * G.length)], x = g.x, z = g.z + 8.5; F().add.add({ x: x, y: 3, z: z, life: 0.16, size: 9, grow: 60, r: 6, g: 4.4, b: 2.2 }); F().light(x, 3.5, z, [1, 0.75, 0.45], 40, 60, 0.14);
        for (let i = 0; i < 5; i++) F().smoke.add({ x: x + rr(1.5), y: 3 + rr(1), z: z + 2 + R() * 4, vx: rr(1), vy: 0.8, vz: 5 + R() * 5, life: 3 + R() * 2, size: 3, grow: 3, r: 0.12, g: 0.11, b: 0.1, a: 0.4, fade: 1 });
        S.sfx('tank_gun', { x: x, y: 3, z: z, vol: 1, pitch: 0.7 }); F().shake = Math.max(F().shake, 0.35); }); } },
    arrive(L, { cap: [[0.7, 'Through the wire, along the trench, and a charge on every breech.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 6. The Crossroads
  C.film('crossroads', (L) => { const V = L.def.views, s = L.spawn; let lor = null; return { shots: [
    mapShot({ sheet: 'normandy', from: 'battery', via: ['sea', 'beach'], to: 'crossroads', done: ['nightdrop', 'bridge', 'railyard', 'clocktower', 'battery'], kicker: '11 June 1944, 04:50', title: 'The road north' },
      [[0.7, 'Their tanks were gathering to cut the beachhead in two. They had one road.']], 6),
    { t: 5.5, fadeIn: 0.7, fov: [38, 44], slug: L.def.stamp, cam: [s.x + 3.4, 1.3, s.z - 9, s.x + 3.8, 1.5, s.z - 8], look: [s.x, 1.4, s.z - 40],
      cap: [[0.7, 'It ran through Les Quatre-Chemins, a village where four roads met.']],
      on: (S) => { lor = lorry(S, 'paint_olive', true); S.v.eng = S.loop('tank_engine'); },
      tick: (S, k) => { const e = MO.smoother(Math.min(1, k * 1.2)); drive(lor, s.x - 0.4, s.z - 58, s.x - 0.4, s.z - 17, e, k < 0.8); MO.R.camera.lookAt(lor.position.x, 1.5, lor.position.z); S.v.eng.set(lor.position.x, 1.2, lor.position.z, 0.7 * (1 - MO.sat((k - 0.8) * 5)), 1.7 - e * 0.6); },
      off: (S) => { S.v.eng.set(0, 0, 0, 0, 1); } },
    viewShot(V[0], { t: 6.5, d: 4, squad: true, cap: [[0.6, 'Abbott and Reyes had held it for two days.'], [3.4, 'There had been more of them when they started.']] }),
    arrive(L, { cap: [[0.7, 'We had to hold it until the relief column came.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 7. The Château
  C.film('chateau', (L) => { const V = L.def.views; return { shots: [
    mapShot({ sheet: 'normandy', from: 'crossroads', to: 'chateau', done: ['nightdrop', 'bridge', 'railyard', 'clocktower', 'battery', 'crossroads'], kicker: '13 June 1944, 00:40', title: 'Behind their line' },
      [[0.7, 'The tanks at the crossroads had been sent from a château behind their line.']]),
    viewShot(V[1], { t: 6, d: 4, slug: L.def.stamp, cap: [[0.6, 'The plans for their next attack were in the general\'s safe.']] }),
    talkShot(L, { cap: [[0.9, 'The breach in the wall is where I told you. I will have the car at the back gate.', 'Marcel']] }),
    arrive(L, { cap: [[0.7, 'We would go in by the kitchen door.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ 8. The Radio Mast
  C.film('radiomast', (L) => { const V = L.def.views; return { music: 0.5, shots: [
    mapShot({ sheet: 'ardennes', from: 'lines', to: 'radiomast', show: ['guns'], kicker: '22 December 1944, 02:00', title: 'Six months later' },
      [[0.7, 'December, in the Ardennes. Twelve of us had landed in June. Five were left.']], 6),
    viewShot(V[0], { t: 6.8, d: 5, slug: L.def.stamp, cap: [[0.6, 'A radio in these woods was telling their guns where we were.']],
      tick: (S, k, dt) => { every(S, 'af', dt, 2.4, () => { const x = rr(90), z = -200 - R() * 60; F().add.add({ x: x, y: 20 + R() * 20, z: z, life: 0.35, size: 60, grow: 120, r: 2.2, g: 2, b: 1.8 }); S.sfx('explosion_far', { x: x, y: 10, z: z, vol: 0.6, delay: 0.7 }); }); } }),
    arrive(L, { squad: false, cap: [[0.7, 'Hale and Marsh would wait at the treeline. I went in alone.']] })
  ] }; });

  // ------------------------------------------------------------------------------------------ the end of it
  /* The film that closes the campaign, after mission 8 (main.js plays it before the grade; the Story screen has it again).
     The film gives only the count, five of twelve, kept with the rest of the story: twelve landed; four were lost where the glider came down, Finn and Cole at
     Les Quatre-Chemins (Abbott and Reyes were 'down to two' there), Abbott in the autumn; five are left. */
  C.film('end', (L) => { const V = L.def.views; return { music: 0.15, shots: [
    viewShot(V[0], { t: 7, d: 4, fadeIn: 1.2, squad: false, slug: MO.T('The Ardennes. 22 December 1944, before dawn'), cap: [[1, 'Their guns were blind until dawn.'], [3.9, 'By dawn the line had held.']] }),
    walkShot(L, { t: 6.5, f0: -18, f1: -6, n: 4, speed: 1.15, cap: [[0.7, 'We walked back the way we had come.']] }),
    mapShot({ sheet: 'normandy', from: 'crossroads', to: 'chateau', done: ['nightdrop', 'bridge', 'railyard', 'clocktower', 'battery', 'crossroads'], kicker: 'June to December 1944', title: 'The twelve' },
      [[0.7, 'Twelve of us landed in June.'], [3.2, 'Rowan, Dunning, Hale, Marsh and Reyes. Five, out of twelve.']], 7.5),
    { t: 7.5, black: true, slug: '', cap: [[0.7, 'It was a small job, and it will not be in the histories.'], [4, 'But the ships came in, and the bridge is still standing.']] }
  ] }; });
})();
