/* WWII Frontline: Crossroads (once "WWII: Frontline Versus"). Team Deathmatch for two to eight players, one to four a side (the host picks
   1v1, 2v2, 3v3 or 4v4 in the room), on Night Drop's hamlet. Its own game, at ../warzone/ (see that page).
   Style brief: the campaign's own (dark, wet, brass on night; angular; physically based; realistic; Black Ops One and
   Oswald). Nothing new is drawn for it: the players are the campaign's soldiers, guns, sounds and HUD.

   HOW IT IS BUILT
   - ../warzone/index.html opens this page as WWII Frontline: Crossroads (window.IV_WZ, index.html); MO.mp then exists, and the few places in the
     campaign's code that must behave differently ask for it (main.js: the lobby in place of the title, the menu that
     does not stop the world; mission.js: no death screen; actions.js: whose grenade it was).
   - The map is mission 1's, built by its own file with nothing changed (def() below); none of its soldiers are put out.
   - Rooms go through the site's game relay like the other online games (netrelay.js; rooms/mo-<code>), signed in with
     the site's Firebase project anonymously. players/<uid> holds who you are (n name, tm team, j when you joined; the
     host's also has sz, how many a side, which everyone else follows) and,
     twenty times a second in a match, where you are (s, below). round is the match (id, st lobby | play | over, t0,
     sc the two scores, lim the kills that win it). ev is a short list of things that happen once: a hit (h), a kill (k), a grenade thrown (g).
   - Other players are the campaign's Soldier (enemy.js) with its thinking replaced (puppet(), below). Your side wears
     our uniform and goes in MO.squad.list, so the HUD already names them and puts them on the radar and your rounds
     pass them by; the other side wears the enemy's and goes in MO.enemies.list, so the gun, the rifle butt and the
     grenade already find them. Both sides see it that way round: on every screen you are the paratroopers.
   - WHO DECIDES A HIT: the one who fired. Your screen tests your round against the other players as it shows them
     (drawn a little in the past, netsmooth.js) and tells the man hit; his screen takes the health off and says so if
     it killed him. So what looks like a hit to you is a hit.
   - WHAT IS CHECKED (nothing here runs on a server, so each page checks the others): a player writes only his own node, and
     his hits, grenades and falls travel on it (`e`, the last few, numbered), so nobody can speak for somebody else. A hit counts
     only from a living man of the other side in this match, for no more than his gun does, no faster than it fires, a butt only
     from beside you (allowed()). A kill is counted only from the man who fell, once a life. A change to `round` that is not a
     valid next step is ignored and put right (onRound). What this can NOT stop: a changed page that aims for its player, sees
     through walls or refuses to fall. That needs a server that runs the match.
   - The first to join is the host, who starts the match. The judge (the oldest player IN the match) keeps the score in `round`
     and ends it, so a host who quits to the room does not leave the rest in a match with no end; every page also ends it by
     itself a few seconds after time or the limit.
   - Two waits: a man not heard from for TV.live is not drawn; he is out of the room only after TV.here (browsers slow the
     timers of a hidden tab to about one a minute, and the relay takes a dropped player away by itself).
   Numbers are in MO.TUNE.versus. */
(function () {
  'use strict';
  const MO = window.MO; if (!window.IV_MP || !MO) return;
  const T = (s, v) => MO.T(s, v), $ = (id) => document.getElementById(id), clamp = MO.clamp, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  MO.GAME_NAME = 'WWII Frontline: Crossroads';      // (main.js puts it in the tab's title)
  const MP = MO.mp = { menu: false, state: 'boot' };      // state: boot, join (the form), lobby (in a room), match, over
  const TV = (MO.TUNE = MO.TUNE || {}).versus = {
    perTeam: 4,                 // players a side, at most (the host picks 1 to this in the room: size below)
    limits: [0, 15, 20, 25, 30],      // kills that win it, by the players on the fuller side at the start (goal(); `limit` is the fallback)
    apart: 36,                  // you come back in at least this far from the nearest of them (m), and never in their sight
    close: 20,                  // a match to this many or fewer (two a side at most) comes in closer together: the ends are 130 m apart, a long walk to look for one man
    limit: 30,                  // kills that win
    time: 480,                  // seconds a match lasts
    respawn: 2.5,               // seconds down before you are back
    protect: 2.5,               // seconds after coming back when nothing can hurt you (over as soon as you fire)
    send: 50,                   // milliseconds between position updates in a match (20 a second)
    idle: 2000,                 // the same in the lobby (only to say you are still there)
    live: 12000,                // a player not heard from for this long is not drawn
    here: 90000,                // and for this long is out of the room
    afk: 90,                    // seconds without touching anything before you are taken out of a match with others
    afkRoom: 180,               // the same, out of a Quick match room
    practice: 4,                // soldiers to practice on while nobody else is in the match
    limb: 90,                   // the scoped rifle in an arm or a leg: not enough by itself (anywhere else on the body it is)
    head: { rifle: 200, smg: 60, scope: 200 },      // a round in the head: the rifle kills, the Thompson takes two
    melee: [90, 200],           // the rifle butt: from the front, from behind
    blast: 1.6,                 // a grenade against the campaign's (95 at its middle, nothing at 6 m): here it kills a whole man within about 2 m
    maxHit: 200                 // no single hit takes more than this, whatever the message says
  };
  /* STRONGPOINTS (hold.js): three places to hold. */
  const TH = MO.TUNE.hold = { leave: 15,      // (seconds a place stands empty before somebody in a fight goes for it too: hold.js pull)
   
    goal: 180, time: 540,       // points that win it, and the most seconds it lasts
    every: 4,                   // seconds between the points: one for each place a side holds
    r: 7,                       // metres: the ring
    take: 7, more: 0.4,         // seconds for one man to take a place that is nobody's (twice that if the other side has it), and how much faster each of the next two makes it
    none: 1.6,                  // a side that holds nothing takes its first place this much faster, so nobody is shut out
    back: 14,                   // seconds for a place left half taken to go back
    fair: { crossroads: 2, hamlet: 2.6 },      // metres more that the second end walks to the places, on average (the ground is not alike on both sides)
    send: 500                   // milliseconds between the judge's words on the places
  };
  /* QUICK MATCH (open rooms with strangers): its button shows only when this is true. The owners decide at the opening, because a
     changed page can still cheat there (WHAT IS CHECKED, above). Rooms with friends don't need it. */
  const QUICK_MATCH = false;
  /* ONLINE: the page's own switch (WZ_ONLINE in ../index.html). While it is off a match is you against computer soldiers: the room lives in this page (localRoom), nothing is
     loaded from or sent to a server, and the lobby has no room codes, invite links or bots off. */
  const ONLINE = window.WZ_ONLINE === true;
  /* TELLING THE SIDES APART without the name tags. As each player sees it, on every quality: everyone on the other side wears the
     flared helmet with an orange stripe over it and a wide orange band on both arms; everyone on his own side the round helmet with a pale blue band round it, and
     blue bands on the arms. Lit, so they show in the dark; blue against orange, and round the helmet or over it from front to back, so it does not rest on
     colour alone. Both sides are marked alike, a Locker outfit can't cover it (its colours lie under the bands), and nobody can turn it off. */
  for (const k of ['r', 's', 'f']) for (const q of MO.gear.KITS[k]) { q.helm = k === 'f' ? 'fc' : 'flare'; delete q.nvg; delete q.mount; delete q.up; }
  const MARK = { foe: [1.0, 0.17, 0.03], own: [0.16, 0.5, 1.0], k: 0.9 }, markGeo = {}, markMat = {};
  function mark(s, foe) {
    const M = markMat[foe] || (markMat[foe] = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...(foe ? MARK.foe : MARK.own)).multiplyScalar(MARK.k) }));
    if (!markGeo.head) { markGeo.head = new THREE.CylinderGeometry(0.146, 0.152, 0.045, 18, 1, true); markGeo.crest = new THREE.CylinderGeometry(1, 1, 0.05, 10, 1, true, 0.7, 1.74).rotateZ(Math.PI / 2).scale(1, 0.2, 0.19); }
    const put = (bone, g, y, z, sz) => { const m = new THREE.Mesh(g, M); m.position.set(0, y, z); m.scale.z = sz; m.castShadow = false; m.name = 'mark'; m.userData.z = sz; s.b[bone].add(m); s.marks.push(m); }; s.marks = MO.enemies.armBands(s, 0.11, 'mark'); for (const m of s.marks) m.material.color.copy(M.color);      // (the arm bands are measured and cut in enemy.js)
    if (foe) put('head', markGeo.crest, 0.1, -0.038, 1); else put('head', markGeo.head, 0.2, 0, 1.16);
  }
  /* beyond 20 m the bands grow with the distance (1.9 times at most), or at 40 m on low quality they would be two pixels
     (the stripe grows wider, not taller: it lies on the helmet). The arm bands are narrow close to, where a wide one looks like a
     plate, and half as tall again by 14 m. */
  function markSize(s) { const c = MO.R.camera.position, d = Math.hypot(s.x - c.x, s.z - c.z), k = clamp(d / 20, 1, 1.9); for (const m of s.marks) if (m.geometry === markGeo.crest) m.scale.set(1 + (k - 1) * 1.5, 1, 1); else if (m.userData.grow) m.userData.grow.set(1 + (k - 1) * 0.6, k * clamp(1 + (d - 3) * 0.05, 1, 1.55)); else m.scale.set(1 + (k - 1) * 0.6, k, m.userData.z * (1 + (k - 1) * 0.6)); }
  const TEAMS = ['Able', 'Baker'], PREFIX = 'mo', PATH = '/e63334287a3deaa3/warzone/';
  let UI = null, def = null;

  /* ------------------------------------------------------------------ the maps: two of the campaign's, nobody in them. mid: where the sides meet;
     zone: where each side comes in, [x0, x1, z0, z1]: the first side's end, the second's, then the closer pair for a small match.
     A page builds one map as it opens (?map=<id>, the hamlet if none), so changing it opens the page again (changeMap). */
  MO.sky.MOODS.day = Object.assign({}, MO.sky.MOODS.dawn, { sun: [0.62, 0.62, -0.48], light: [1.0, 0.93, 0.82], lightI: 2.1, hemiSky: [0.42, 0.5, 0.62], hemiGnd: [0.36, 0.36, 0.27], hemiI: 1.7, fog: [0.26, 0.3, 0.35], fogD: 0.0055,
    zen: [0.13, 0.23, 0.42], hor: [0.4, 0.46, 0.52], cloudA: [0.2, 0.22, 0.26], cloudB: [0.8, 0.79, 0.77], rim: [1.0, 0.92, 0.8], halo: [1.0, 0.92, 0.78], band: [0, 0, 0], below: [0.05, 0.055, 0.06], cover: 0.14, rain: 0, rainVol: 0.12, wet: 0.08 });      // a dry morning with high cloud
  /* The hamlet's own night, with more light on the soldiers. Made from `night` (Night Drop itself has `storm`, so its light can change without this one); the bots see in the dark, and
     at 25 m a man was about 10 levels of 255 from what stood behind him; now about 30, as on the day map. Both sides are lit alike. */
  { const N = MO.sky.MOODS[MO.missions.byId.nightdrop.mood] || MO.sky.MOODS.night; MO.sky.MOODS.nightmp = Object.assign({}, N, { fig: N.fig.map((v) => v * 14) }); }
  const MAPS = {
    hamlet: { base: 'nightdrop', name: 'The hamlet, night', mood: 'nightmp', mid: [18, -9.5], zone: [[-46, 46, 52, 72], [-46, 46, -72, -52], [-30, 46, 22, 36], [-30, 46, -56, -42]] },
    crossroads: { base: 'crossroads', name: 'The crossroads, day', mood: 'day', mid: [0, 0], zone: [[-46, 46, 52, 72], [-46, 46, -72, -56], [-44, 44, 28, 46], [-44, 44, -50, -30]] }
  };
  /* The day map comes first (22 December 2026: easier to see on for a first match); until then an address without ?map= meant the hamlet, and so did
     a room whose host says no map (Net.join, onNode), which it still does. So links and reopened pages always name their map now. */
  const mapOf = (v) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(MAPS, v) ? v : ''), MAP = mapOf(MO.params.get('map')) || 'crossroads', saysMp = (v) => { if (v === undefined) return { m: 'hamlet', md: '' }; const q = String(v).split('+'), m = mapOf(q[0]); return m && (q.length === 1 || (q.length === 2 && q[1] === 'hold')) ? { m: m, md: q[1] || '' } : { m: '?', md: '' }; }, other = MAP === 'hamlet' ? 'crossroads' : 'hamlet';
  /* the day map's looks are other files' shaders with a line changed. A line that has been reworded there says so here, or the look would go without a word
     (it did in December 2026: the crowns were black boulders again for a few hours) */
  const swap = (s, at, by) => { if (!s.includes(at)) console.error('mp.js: the day map lost a line of a shader: ' + at.slice(0, 60)); return s.replace(at, by); };
  /* LEAVES BY DAY. The campaign's leaves are painted for the night (the mass inside a crown nearly black, so a tree is a shape against the sky);
     under a day's sky that made every crown a black boulder from below. On the day map they are lighter, and some of the light comes through them,
     and they do not glint (the wet shine that suits the moon made every leaf towards the sun a white one: 0.75 of the fifth that leaves keep, tex.js `shine`). */
  /* The masses inside a crown and a hedge were smooth balls to look at, by day: now each is broken into clumps of leaves, dark deep between them, and in a
     tree with gaps, so the sky and the leaves behind show through from below (25 December 2026). A hedge has no gaps: nobody sees through one, as before. */
  const LEAFY = `{ float q1 = vn3(vWP * 4.3), q2 = vn3(vWP * 11.0 + 5.0), qh = q1 * 0.5 + q2 * 0.5; HOLES float qk = 1.0 - smoothstep(GAP - 0.3, GAP, qh);
    diffuseColor.rgb *= (0.3 + 1.15 * qk) * mix(vec3(1.0), vec3(1.18, 1.02, 0.7), q2 * q2); }`;
  /* against a hedge (January 2027). You stop with your eye among its leaves, half a metre from its heart: a leaf that near filled a quarter
     of the screen, and past them the heart was a black wall. So within arm's length the leaf cards go (all of them
     within 0.5 m, none past 0.95), and the heart wears four layers of the same small leaves, which fade out by 5 m, where the cards in front of it do that work.
     It stays solid: you see no more through a hedge than a bot does */
  const NEARBY = `{ float qd = distance(vWP, cameraPosition); if (qd < 0.5 + 0.45 * vn3(vWP * 9.0)) discard; }`;
  const HEART = `{ float qd = distance(vWP, cameraPosition), qn = 1.0 - smoothstep(2.5, 5.0, qd); vec3 qg = abs(cross(dFdx(vWP), dFdy(vWP)));
    vec2 qp = qg.y > max(qg.x, qg.z) ? vWP.xz : qg.x > qg.z ? vWP.zy : vWP.xy, qx = dFdx(qp), qy = dFdy(qp);
    if (qn > 0.0) for (int i = 0; i < 4; i++) { float f = float(i), c = cos(f * 1.3 + 0.4), s = sin(f * 1.3 + 0.4); mat2 m = mat2(c, s, -s, c) * (1.9 - f * 0.25);
      vec4 l = textureGrad(uLeaf, m * qp + f * vec2(0.37, 0.19), m * qx, m * qy); diffuseColor.rgb = mix(diffuseColor.rgb, l.rgb * l.rgb * (0.35 + 0.35 * f) * (0.6 + 0.8 * vn3(vWP * 5.0 + f * 9.0)), qn * step(0.5, l.a)); } }`;
  function dayLeaves() { for (const [n, k, thru, gap] of [['leaves', 5, 1, 0.56], ['hedge', 2, 0.5, 0.66], ['leafcard', 1.4, 0.7, 0]]) { const m = MO.mat(n), was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, R) => { was(sh, R); sh.fragmentShader = swap(sh.fragmentShader, '/* painted */', '\n diffuseColor.rgb *= ' + k.toFixed(2) + ';' + (gap ? LEAFY.replace('HOLES', n === 'leaves' ? 'if (qh > GAP) discard;' : '').replace(/GAP/g, gap.toFixed(2)) : NEARBY) + (n === 'hedge' ? HEART : ''));
      if (n === 'hedge') { sh.uniforms.uLeaf = { value: MO.mat('leafcard').map }; sh.fragmentShader = 'uniform sampler2D uLeaf;\n' + sh.fragmentShader; }
      sh.fragmentShader = swap(sh.fragmentShader, 'vec3 totalDiffuse =', 'reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.95, 1.0, 0.55) * ' + thru.toFixed(2) + ';\n reflectedLight.directSpecular *= 0.75;\n vec3 totalDiffuse ='); }; m.customProgramCacheKey = () => key() + '-day-' + n; } }
  /* and by night the same gaps, in the trees only and no lighter: the sky shows through a crown from below, where its heart was a few flat black blocks (January 2027) */
  function nightLeaves() { const m = MO.mat('leaves'), was = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, R) => { was(sh, R); sh.fragmentShader = swap(sh.fragmentShader, '/* painted */', '\n' + LEAFY.replace('HOLES', 'if (qh > GAP) discard;').replace(/GAP/g, '0.54')); }; m.customProgramCacheKey = () => key() + '-night-leaves'; }
  /* GRASS BY DAY. The campaign's grass is one dark green, right for the night; under a day's sky it was a lawn. Here it is a grazed field: big patches greener and
     drier, straw showing through, bare trodden spots, and at your feet the light and dark of the blades (fading out with distance, where they are finer than a pixel). */
  const LIE = 'float a2 = vn3(vec3(g * 0.21, 3.0)), a3 = vn3(vec3(g * 0.9, 7.0)); alb *= 0.78 + 0.44 * (a2 * 0.6 + a3 * 0.4);';      // (the ground's own two noises, kept to be used again)
  const FIELD = `if (gr > 0.01) { float a1 = vn2(g * 0.043 + 3.0), a4 = vn2(g * 3.1);
      vec3 fg = alb * vec3(1.0, 0.92, 0.72); float fl = dot(fg, vec3(0.3, 0.6, 0.1)), dry = smoothstep(0.3, 0.75, a1 * 0.55 + a2 * 0.3 + a3 * 0.15);
      fg = mix(fg, vec3(1.22, 1.07, 0.42) * fl, 0.12 + 0.55 * dry); fg *= 0.6 + 0.34 * a2 + 0.3 * a3 + 0.26 * a4;
      fg = mix(fg, vec3(0.105, 0.085, 0.045), smoothstep(0.55, 0.85, a3 * 0.6 + a4 * 0.4) * 0.4 * dry);
      fg = mix(fg, vec3(0.062, 0.049, 0.034), smoothstep(0.74, 0.86, a2 * 0.5 + a3 * 0.3 + a4 * 0.2) * 0.8);
      if (dist < 26.0) fg *= mix(0.42 + 1.16 * (vn2(vec2(g.x * 31.0 + a4 * 5.0, g.y * 11.0)) * 0.55 + vn2(vec2(g.x * 13.0, g.y * 37.0 + a4 * 5.0)) * 0.45), 1.0, smoothstep(6.0, 26.0, dist));
      alb = mix(alb, fg, gr); }`;
  function dayGround() { const m = MO.ground.mesh.material, was = m.onBeforeCompile, key = m.customProgramCacheKey, at = 'alb *= 0.78 + 0.44 * (vn3(vec3(g * 0.21, 3.0)) * 0.6 + vn3(vec3(g * 0.9, 7.0)) * 0.4);';
    m.onBeforeCompile = (sh, R) => { was(sh, R); sh.fragmentShader = swap(sh.fragmentShader, at, LIE + FIELD); }; m.customProgramCacheKey = () => key() + '-day'; }
  /* THE GUN BY DAY. Its steel is painted a cold blue-black for moonlight, and a day's blue sky on top of that made it navy. By day the steel itself is a warm
     near-black, so what you see is dark steel with the sky's blue in it. (A Locker camo has its own colours: gunmodel.js skinMat.) */
  let steel = false; const dayGun = () => { if (!MO.matInfo('gun_blue').gun) return; steel = true; for (const [n, c] of [['gun_blue', 0x322d27], ['gun_dark', 0x2a2621]]) MO.mat(n).color.copy(MO.lin(c)); };      // (once the gun is built, which is after the map: MP.update)
  MP.def = () => {
    if (def) return def; const base = MO.missions.byId[MAPS[MAP].base];
    def = Object.assign({}, base, { id: 'versus', num: 0, title: 'WWII Frontline: Crossroads', line: 'Team Deathmatch.', exitHold: true, mood: MAPS[MAP].mood || base.mood,
      build: (b, L, rnd) => { if (MAPS[MAP].mood === 'day') { dayLeaves(); dayGround(); } else nightLeaves(); base.build(b, L, rnd); L.posts = []; L.gates = []; if (MAP === 'crossroads') L.targets = []; },      // the hamlet's guns and nests stay as cover; no soldiers, and no tanks at the crossroads
      objective: () => ({ title: round && round.md ? 'Strongpoints' : 'Team Deathmatch' }), marks: () => [], update: null, onBegin: null, onBlow: null, intro: null });
    return def;
  };
  /* difficulty is the campaign's: here a hit is a hit for everyone */
  MO.applyDiff = () => { MO.diffK = 1; MO.hurtK = 1; MO.diffTokens = 2; MO.guardT = 0; MO.saveOnce = false; }; MO.applyDiff();

  /* where each side comes in: open ground at its end of the map that you can walk to the crossroads from (worked out once) */
  const SP = [[], []], NEAR = [[], []];      // (NEAR: 65 to 110 m apart, for a small match)
  /* which way you look as you come in: along the way to the middle, at the furthest point of its first 14 m or so that you can see. Until 25 December 2026 it was straight at the
     middle, whatever stood between: one start in eight by day, and nearly one in five at the hamlet, had a hedge or a wall within 10 m of your face, and in one in eleven leaves or a wall filled over half the picture */
  function wayOut(x, z, path) { let at = null, len = 0, px = x, pz = z; for (const q of path) { len += Math.hypot(q.x - px, q.z - pz); px = q.x; pz = q.z; if (len > 3 && MO.phys.los(x, 1.6, z, q.x, 1.4, q.z)) at = q; if (len > 14 && at) break; } return at ? Math.atan2(x - at.x, z - at.z) : undefined; }
  function findSpawns() {
    const Ph = MO.phys, mid = MAPS[MAP].mid, zone = MAPS[MAP].zone;
    for (let i = 0; i < 4; i++) { const z = zone[i], to = i < 2 ? SP[i] : NEAR[i - 2];
      for (let x = z[0]; x <= z[1]; x += 4) for (let zz = z[2]; zz <= z[3]; zz += 4) {
        if (!Ph.walkable(x, zz) || Ph.blocked(x, 0, zz, 0.5, 1.8) || Ph.floor(x, 0, zz, 0.2) > 0.3) continue;
        const p = Ph.path(x, zz, mid[0], mid[1]), e = p && p[p.length - 1]; if (!e || Math.hypot(e.x - mid[0], e.z - mid[1]) > 3) continue;
        const yaw = wayOut(x, zz, p); if (yaw !== undefined) to.push({ x: x, z: zz, yaw: yaw }); } }      // (so hemmed in that you can't see 3 m of the way: 9 places in 397 by day)
    // a start place that can see any start place of the other side is no use: at the start nobody knows where the others come in. The pairs
    // that see each other are broken up by dropping the place that sees most, one at a time (never below six a side).
    for (const S of [SP, NEAR]) { const sees = (p, q) => MO.phys.los(p.x, 1.65, p.z, q.x, 1.0, q.z) || MO.phys.los(q.x, 1.65, q.z, p.x, 1.0, p.z);
      const n = S.map((L, t) => L.map((p) => S[1 - t].filter((q) => sees(p, q))));
      for (;;) { let bt = -1, bi = -1, bn = 0; for (let t = 0; t < 2; t++) if (S[t].length > 6) n[t].forEach((l, i) => { if (l.length > bn) { bn = l.length; bt = t; bi = i; } }); if (bt < 0) break;
        const p = S[bt][bi]; S[bt].splice(bi, 1); n[bt].splice(bi, 1); n[1 - bt].forEach((l) => { const k = l.indexOf(p); if (k >= 0) l.splice(k, 1); }); } }
    if (!SP[0].length) SP[0].push({ x: MO.level.spawn.x, z: MO.level.spawn.z }); if (!SP[1].length) SP[1].push({ x: MO.level.exit.x, z: MO.level.exit.z + 4 });
  }
  /* yours: the place at your end furthest from the nearest of them (of the best three, one at random) */
  /* the ends are not equal (on the hamlet, in a small match, one walks about 80 m to the middle and the other about 60), so they change over
     every match: which end a side has goes by the match's id, odd or even, and the host makes each id the other kind from the last. */
  const odd = (id) => (id ? id.charCodeAt(id.length - 1) & 1 : 0), endOf = (team) => (odd(round && round.id) ? 1 - team : team);
  function newId() { const was = round && round.id; let id = ''; do id = Math.random().toString(36).slice(2, 8); while (id.length < 6 || (was && odd(id) === odd(was))); return id; }
  function spawnAt(side, vs) { const team = endOf(side);
    const foes = vs || MO.enemies.list.filter((s) => s.alive && s.net), small = round && round.lim <= TV.close && NEAR[0].length && NEAR[1].length;
    const seen = (p) => foes.some((s) => MO.phys.los(p.x, 1.6, p.z, s.x, 1.5, s.z));      // (a small match: the near places first, unless one of them is close to it or looking at it)
    if (small) { const ok = NEAR[team].filter((p) => foes.every((s) => Math.hypot(s.x - p.x, s.z - p.z) > TV.apart) && !seen(p)); if (ok.length) { const near = (p) => Math.min(...foes.map((s) => Math.hypot(s.x - p.x, s.z - p.z))); if (foes.length) ok.sort((p, q) => near(p) - near(q)); return place(ok[Math.floor(Math.random() * (foes.length ? Math.ceil(ok.length / 2) : ok.length))]); } }
    /* back into a match that is on: of all the places at your end, one that is out of everybody's sight and at least TV.apart from the nearest of them, but no
       further than it must be (23 December 2026: it was always the far end, 60 to 80 m and 10 to 15 s of empty field from anybody) */
    if (foes.length && !(round && round.md)) { const ok = SP[team].concat(NEAR[team]).map((p) => { let d = 1e9; for (const s of foes) d = Math.min(d, Math.hypot(s.x - p.x, s.z - p.z)); return { p: p, d: d }; }).filter((c) => c.d > TV.apart && !seen(c.p)).sort((a, b) => a.d - b.d);
      if (ok.length) return place(ok[Math.floor(Math.random() * Math.min(4, ok.length))].p); }
    const Q = round && round.md ? MP.hold.starts() : SP, hid = Q[team].filter((p) => !seen(p)), c = (hid.length ? hid : Q[team]).map((p) => { let d = 60; for (const s of foes) d = Math.min(d, Math.hypot(s.x - p.x, s.z - p.z)); return { p: p, d: d + Math.random() * 6 }; }).sort((a, b) => b.d - a.d);
    return place(c[Math.floor(Math.random() * Math.min(3, c.length))].p);
  }
  function place(p) {
    return { x: p.x + (Math.random() - 0.5), z: p.z + (Math.random() - 0.5), yaw: p.yaw !== undefined ? p.yaw : Math.atan2(p.x - MAPS[MAP].mid[0], p.z - MAPS[MAP].mid[1]) };
  }

  /* ------------------------------------------------------------------ the room (Firebase's API; the relay behind it) */
  const FIREBASE_CONFIG = { apiKey: 'AIzaSyDZD_Ku8cixteXfwkDYzGv3GKiZFF8sRSM', authDomain: 'rumblekarts.firebaseapp.com', databaseURL: 'https://rumblekarts-default-rtdb.firebaseio.com', projectId: 'rumblekarts',
    storageBucket: 'rumblekarts.firebasestorage.app', messagingSenderId: '910009166464', appId: '1:910009166464:web:cb0f8872c8f06749fc9465' };      // the site's shared project (see the README), as every online game here uses it
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/', BLOCKED = 'Could not reach the game server. A school or work network may be blocking it: try another network.';
  const timeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
  const script = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(BLOCKED)); document.head.appendChild(s); });
  const cleanName = (s) => { s = String(s || '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14); try { if (window.NameFilter && NameFilter.clean) s = NameFilter.clean(s); } catch (e) {} return private_(s) ? '' : s; };
  /* NOBODY'S PHONE NUMBER OR ADDRESS FOR A NAME (the players are children): seven digits or more in all, whatever stands between them, or what looks like an
     e-mail or web address. The one who types it is told why (join); from a page that let it through it is not shown (cleanName: the name is then the plain
     one). Only Warzone's: /namefilter.js is shared by every game and leaves these alone. Returns '' for a name that may be used, else what is wrong. */
  function private_(raw) { const s = String(raw || '').normalize('NFKC').toLowerCase(), l = s.replace(/[^\p{L}\p{N}]+/gu, ' ');
    if ((s.match(/\p{Nd}/gu) || []).length >= 7) return 'phone';
    if (/[^\s@]{3,}\s*@\s*[^\s@]{3,}|@[^\s@]+\.[^\s@]/.test(s) || /gmail|\bg mail\b|hotmail|outlook\W?com|icloud|yahoo/.test(l) || /https?\W|(^|[^\p{L}])www\s?\./u.test(s) || /[\p{L}\p{N}_-]{2,}(\s?\.\s?(com|net|org)|\.(edu|gov|info|biz|io|co|gg|tv|app|dev|xyz|es|mx|uk|fr))(?![\p{L}\p{N}])/u.test(s) || /dot ?com\b/.test(l)) return 'address'; return ''; }
  /* A match on your own: a stand-in for the few database calls Net makes, kept in this page, so one set of rules runs both kinds of match. A write lands whole and is then
     told to whoever listens; a listener hears only what changed for it. */
  function localRoom() {
    const tree = { '.info': { connected: true, serverTimeOffset: 0 } }, subs = [], keys = (o) => o && typeof o === 'object' ? Object.keys(o) : [], parts = (p) => String(p).split('/').filter(Boolean);
    const get = (at) => at.reduce((o, k) => o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null, tree), str = (v) => JSON.stringify(v === undefined ? null : v);
    const clean = (v) => { if (!v || typeof v !== 'object') return v === undefined ? null : v; if (v['.sv']) return Date.now(); if (Array.isArray(v)) return v.map(clean); const o = {}; keys(v).forEach((k) => { const c = clean(v[k]); if (c !== null) o[k] = c; }); return o; };
    const put = (o, at, v) => { const k = at[0]; if (at.length > 1) { if (!o[k] || typeof o[k] !== 'object') { if (v === null) return; o[k] = {}; } put(o[k], at.slice(1), v); v = o[k]; } if (v === null || (typeof v === 'object' && !keys(v).length)) delete o[k]; else o[k] = v; };
    const snap = (key, v) => ({ key: key, val: () => v == null ? null : JSON.parse(JSON.stringify(v)), exists: () => v != null, forEach: (fn) => { keys(v).sort().forEach((k) => { fn(snap(k, v[k])); }); } });
    const tell = (s) => {
      const v = get(s.at); if (s.ev === 'value') { const j = str(v); if (j !== s.was) { s.was = j; s.fn(snap(s.at[s.at.length - 1], v)); } return; }
      const old = s.was || {}, now = {}; keys(v).forEach((k) => { now[k] = str(v[k]); }); s.was = now;
      new Set(keys(old).concat(keys(now))).forEach((k) => { const ev = !(k in old) ? 'child_added' : !(k in now) ? 'child_removed' : old[k] !== now[k] ? 'child_changed' : ''; if (ev === s.ev && s.on) s.fn(snap(k, k in now ? v[k] : JSON.parse(old[k]))); });
    };
    const wrote = (at) => { subs.slice().forEach((s) => { if (s.on && s.at.every((k, i) => i >= at.length || k === at[i])) tell(s); }); return Promise.resolve(); };
    const ref = (path) => { const at = parts(path); return { key: at[at.length - 1], child: (p) => ref(path + '/' + p),
      set: (v) => { put(tree, at, clean(v)); return wrote(at); }, remove: () => { put(tree, at, null); return wrote(at); },
      update: (o) => { keys(o).forEach((k) => put(tree, at.concat(parts(k)), clean(o[k]))); return wrote(at); },
      once: (ev, fn) => { const s = snap(at[at.length - 1], get(at)); if (fn) fn(s); return Promise.resolve(s); },
      on: (ev, fn) => { const s = { at: at, ev: ev, fn: fn, on: true }; subs.push(s); Promise.resolve().then(() => { if (s.on) tell(s); }); return fn; },
      off: (ev, fn) => { for (let i = subs.length; i--;) { const s = subs[i]; if (s.at.join('/') === at.join('/') && (!ev || s.ev === ev) && (!fn || s.fn === fn)) { s.on = false; subs.splice(i, 1); } } },
      onDisconnect: () => ({ remove: () => Promise.resolve(), cancel: () => Promise.resolve() }) }; };
    return { ref: ref };
  }
  const Net = MP.net = {
    ready: false, uid: null, db: null, offset: 0, room: null, refs: null, j: 0, others: new Map(), sentAt: 0, fullAt: 0, off: false, pub: false, looseT: 0,
    now() { return Date.now() + this.offset; },
    async init() {
      if (this.ready) return;
      if (!ONLINE) { this.uid = 'you'; this.db = localRoom(); this.ready = true; return; }
      if (!window.firebase || !firebase.database) { await script(SDK + 'firebase-app-compat.js'); await script(SDK + 'firebase-auth-compat.js'); await script(SDK + 'firebase-database-compat.js'); }
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      await timeout(((a) => new Promise((r) => { const s = a.onAuthStateChanged(() => { s(); r(); }); }).then(() => a.currentUser || a.signInAnonymously()))(firebase.auth()), 25000, 'Signing in timed out. Check your connection.');
      this.uid = firebase.auth().currentUser.uid;
      this.db = window.NetRelay ? NetRelay.database(firebase.database(), window.RELAY_ROOMS) : firebase.database();
      await new Promise((res) => { setTimeout(res, 3000); this.db.ref('.info/serverTimeOffset').once('value', (s) => { this.offset = s.val() || 0; res(); }); });
      this.db.ref('.info/serverTimeOffset').on('value', (s) => { this.offset = s.val() || 0; });
      this.ready = true;
    },
    live(o) { return !!o && this.now() - o.ts < TV.live; },
    here(o) { return !!o && this.now() - o.ts < TV.here; },
    loose() { return performance.now() < this.looseT; },      // just in, or just back: events were missed, so take the room's word for the score
    async count(code) { let n = 0; (await timeout(this.db.ref('rooms/' + PREFIX + '-' + code + '/players').once('value'), 10000, BLOCKED)).forEach((c) => { const v = c.val(); if (c.key !== this.uid && v && v.j && this.now() - (+v.ts || 0) < TV.here) n++; }); return n; },
    /* your whole entry, and its removal if you drop: at the start, and again whenever the room has lost it (a line down for longer than the relay waits) */
    full() { const o = { n: me.name, j: this.j, tm: me.tm, sz: size, bt: btOf(), mp: tag(MAP), hv: 1, ts: Math.round(this.now()) }; if (myLook()) o.ck = this.ck = myLook(); if (!this.noRk) o.rk = myRank(); if (MP.state === 'match' && round) { o.rid = round.id; o.k = me.k; o.d = me.d; if (document.hidden) o.aw = 1; } return o; },
    put() { if (!this.refs || this.gone) return Promise.resolve(); this.sentAt = this.fullAt = performance.now(); const me_ = this.refs.me, o = this.full(); let p = me_.set(o);
      if (o.rk !== undefined) p = p.catch((e) => { this.noRk = true; if (!this.refs || this.refs.me !== me_ || this.gone) throw e; return me_.set(this.full()); });      // (refused? once more without the rank, so that a badge can never keep anybody out of a room)
      me_.onDisconnect().remove(); return p; },
    back() { if (!this.refs) return; this.looseT = performance.now() + 10000; this.evs = this.evs.filter((e) => e.k === 'k'); this.put().catch(() => {}); if (MP.state === 'match') send(true); },
    /* the clock again, once the page has stopped loading (the first reading is taken while it is busiest, and was up to 0.4 s out): the server's own time written and read back, the quickest of four */
    async clock() { let best = null; for (let i = 0; i < 4 && this.refs; i++) { const r = this.refs.me.child('t'), t0 = Date.now(); try { await r.set({ '.sv': 'timestamp' }); const t1 = Date.now(), v = (await r.once('value')).val(); if (typeof v === 'number' && (!best || t1 - t0 < best[0])) best = [t1 - t0, v - (t0 + t1) / 2]; } catch (e) { return; } }
      if (best && best[0] < 600) this.offset = Math.round(best[1]); if (this.refs) this.refs.me.child('t').remove().catch(() => {}); },
    async join(code, pub, res) {
      const room = PREFIX + '-' + code, ref = this.db.ref('rooms/' + room);
      const snap = await timeout(ref.child('players').once('value'), 10000, BLOCKED); let n = 0, tm = [0, 0], hj = Infinity, hs = 0, hm = '', hd = '', beside = -1;
      const own = snap.val() && snap.val()[this.uid]; if (own && !res && own.j && this.now() - (+own.ts || 0) < 6000) throw new Error('This browser is already in a room. Use that tab, or close it and try again in a few seconds.');      // (one sign-in for all its tabs: they would share one soldier)
      snap.forEach((c) => { const v = c.val(); if (c.key !== this.uid && v && v.j && this.now() - (+v.ts || 0) < TV.here) { n++; if (v.tm === 0 || v.tm === 1) tm[v.tm]++; if ((+v.j || 0) < hj) { hj = +v.j || 0; hs = v.sz | 0; beside = v.bt && (v.tm === 0 || v.tm === 1) ? v.tm : -1; { const q = saysMp(v.mp); hm = q.m; hd = q.md; } } } });
      if (n) size = clamp(hs || TV.perTeam, 1, TV.perTeam); if (pub) size = TV.perTeam;      // (an empty room: yours, at the size you last chose)
      mode = pub ? '' : n ? hd : store('mode') === 'hold' ? 'hold' : '';
      if (n && !res && !pub && hm === '?') throw new Error('This match needs the newest version. Reload the page.');
      if (n && !res && !pub && hm !== MAP) { reopen(hm, { c: code }); return false; }      // (his room is on the other map: this page opens again on it, and comes straight in)
      if (n >= size * 2) throw new Error(T('That room is full. Try another code.'));
      this.alone = !n; this.room = room; this.code = code; this.pub = !!pub; this.gone = false; this.looseT = performance.now() + 10000; round = null; this.others.clear(); this.j = res && res.j ? res.j : Math.round(this.now()); me.tm = res && res.j ? (res.tm ? 1 : 0) : !pub && beside >= 0 && tm[beside] < size ? beside : tm[1] < tm[0] ? 1 : 0;      // (against bots a friend starts beside the host, if there is room; without them the sides are evened. Either can switch)
      this.refs = { room: ref, players: ref.child('players'), me: ref.child('players/' + this.uid), rounds: { '': MAP === 'hamlet' ? ref.child('round') : ref.child('round').child(MAP), hold: ref.child('round').child('hold').child(MAP) } };      // (a match on another map stands one step further in: a page opened before there were two maps sees no match there, and waits in the room instead of walking the wrong map)
      await timeout(this.put(), 10000, BLOCKED);
      // (your own entry without its time of joining: the relay has opened the room again, empty, and there is only what you have sent since. Nobody
      // can place you by that, and the relay doesn't say it happened, so put the whole entry back)
      const up = (s) => { if (s.key !== this.uid) return onNode(s.key, s.val()); const v = s.val(); if (this.refs && !this.gone && v && !v.j && performance.now() - this.fullAt > 1000) this.back(); };
      this.refs.players.on('child_added', up); this.refs.players.on('child_changed', up);
      this.refs.players.on('child_removed', (s) => { if (s.key !== this.uid) onGone(s.key); else this.back(); });
      for (const md of ['', 'hold']) this.refs.rounds[md].on('value', (s) => onRound(s.val(), md));
      let was = false; this.info = (s) => { const up = !!s.val(); if (up && this.off) this.back(); if (was || up) this.off = !up; was = was || up; netNote(); }; this.db.ref('.info/connected').on('value', this.info);
      clearInterval(this.beat); this.beat = setInterval(beat, 1000); clearTimeout(this.clk); this.clk = setTimeout(() => { if (MP.state === 'lobby' && !document.hidden) this.clock(); }, 4000);
      if (!pub && ONLINE) try { history.replaceState(null, '', location.pathname + location.search + '#' + room); } catch (e) {}
      return true;
    },
    leave() {
      clearInterval(this.beat); clearTimeout(this.clk); if (this.info) { try { this.db.ref('.info/connected').off('value', this.info); } catch (e) {} this.info = null; } this.off = false; netNote();
      if (this.refs) { const r = this.refs; try { r.players.off(); r.rounds[''].off(); r.rounds.hold.off(); r.me.onDisconnect().cancel(); r.me.remove(); } catch (e) {} }
      const had = !!this.refs; this.refs = null; this.room = null; this.pub = false; this.evs = []; this.others.clear();
      if (had) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}      // (an invite link that failed to join stays in the address, to try again)
    },
    upd(o) { if (!this.refs) return; o.ts = Math.round(this.now()); this.sentAt = performance.now(); this.refs.me.update(o).catch(() => {}); },
    /* tell the room something: on your own node, the last few, each with a number that only goes up (hits stay 1.5 s, the rest 6 s) */
    evs: [], evN: 0,
    ev(o) { if (!this.refs) return; const t = Math.round(this.now()); this.evN = o.c = Math.max(this.evN + 1, t); this.evs = this.evs.filter((e) => t - e.c < (e.k === 'h' ? 1500 : 6000)).slice(-15); this.evs.push(o); this.evNew = true; send(true); },
    /* the host: whoever has been in the room longest */
    hostId() { let best = this.uid, bj = this.j; for (const [k, v] of this.others) { if (!this.here(v)) continue; if (v.j < bj || (v.j === bj && k < best)) { best = k; bj = v.j; } } return best; },
    host() { return !!this.refs && this.hostId() === this.uid; },
    /* the judge: the same among those in the match with the game in front of them */
    judgeId() { let best = MP.state === 'match' && !document.hidden ? this.uid : '', bj = best ? this.j : Infinity; for (const [k, v] of this.others) { if (!this.live(v) || !inMatch(v) || v.aw) continue; if (v.j < bj || (v.j === bj && k < best)) { best = k; bj = v.j; } } return best; },
    judge() { return !!this.refs && this.judgeId() === this.uid; },
    setRound(o) { if (this.refs) this.refs.rounds[o.md || ''].set(o).catch(() => {}); }
  };
  function netNote() { const e = $('mp-net'); if (e) e.classList.toggle('on', !!Net.refs && Net.off); }
  /* once a second, by a timer: drawing stops in a hidden tab, and a player must not fall out of the room for looking at another one */
  let actT = performance.now(), overAt = 0, autoT = 0; ['keydown', 'pointerdown', 'pointermove', 'mousemove', 'touchstart', 'touchmove', 'wheel'].forEach((k) => addEventListener(k, () => { actT = performance.now(); }, { capture: true, passive: true }));
  function beat() {
    if (!Net.refs) return; const now = performance.now(), idle = (now - Math.max(actT, MO.input.padAt)) / 1000; if (now - Net.sentAt >= TV.idle - 100) Net.upd({});
    if (MP.state === 'match') { endCheck(); if (idle > TV.afk && foes()) { note('You were away, so you left the match.'); UI.toTitle(); } return; }
    if (!Net.pub) return;
    if (idle > TV.afkRoom) { leaveRoom(); err(T('You were away, so you left the room.')); return; }
    if (MP.state === 'over') { if (overAt && now - overAt > 12000) UI.toTitle(); return; }
    // a Quick match room starts by itself with two in it, a few seconds after the second is there
    if (MP.state === 'lobby' && Net.host() && !going() && [...others.values()].some((o) => Net.here(o))) { if (!autoT) autoT = now; else if (now - autoT > 6000) { autoT = 0; start(); } } else autoT = 0;
  }
  document.addEventListener('visibilitychange', () => { if (Net.refs) Net.upd({ aw: document.hidden ? 1 : null }); });

  /* ------------------------------------------------------------------ you, the others, the match */
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem('ironveil:mp' + k); localStorage.setItem('ironveil:mp' + k, v); } catch (e) {} return null; };
  const me = MP.me = { name: cleanName(store('name')) || 'Para' + Math.floor(100 + Math.random() * 900), tm: 0, k: 0, d: 0, life: 0 };
  let size = clamp(parseInt(store('size'), 10) || TV.perTeam, 1, TV.perTeam);      // players a side: the host's choice, followed by the rest
  const goal = (n) => TV.limits[clamp(n, 1, TV.perTeam)] || TV.limit;      // by who is really there, not by the room's size: two friends in a room for eight could never reach 30
  const limit = () => (round && +round.lim) || TV.limits[size] || TV.limit;
  let clockT = 0;      // the real clock, seconds (the game's own runs slow under 20 frames a second; these waits must not)
  let round = null, sc = [0, 0], feed = [], respawnT = 0, protectT = 0, lastBy = null, shotSeen = 0, corpses = [], endSent = false, deadBy = '', deadUid = '', deadHow = '', sendT = 0, hudKey = '', boardKey = '', introT = 0;
  /* LOOKS (the Locker: looks-mp.js, locker.js): what a player wears travels on his node as `ck`, only when he wears something. Whoever
     draws him needs the looks' own files: index.html fetches them (MO.needLooks) when the first such player arrives.
     A new outfit shows from his next life, his card and emblem at once. Only drawn: never read by hits, scores or movement. */
  const myLook = () => (MO.locker && MO.looks.wire ? MO.looks.wire(MO.locker.wearing()) : '');
  const wears = (o) => { if (!o.ck || !MO.looks || !MO.looks.read) return {}; if (o.wk !== o.ck) { o.wk = o.ck; o.w = MO.looks.read(o.ck); } return o.w; };
  const worn = (uid) => (uid === Net.uid ? (MO.locker ? MO.locker.wearing() : {}) : wears(others.get(uid) || {}));
  const plate = (box, uid, before) => { const p = MO.looks && MO.looks.plate && MO.looks.plate(worn(uid)); if (p) box.insertBefore(p, before || null); };
  /* RANK (record.js): each player's row says the number of his (`rk`), and his badge and title stand by his name in the room, the table, the list of who got
     whom and the card when you fall. For show; the computer's soldiers have none. A row from before this has no `rk`, and shows nothing. */
  let mineRk = -1; const myRank = () => (mineRk >= 0 ? mineRk : MP.record ? (mineRk = MP.record.mine()) : 0);
  const rankOf = (uid) => { if (uid === Net.uid) return myRank(); const o = others.get(uid); return o && typeof o.rk === 'number' && o.rk >= 0 ? Math.min(MP.record.RANKS.length - 1, Math.floor(o.rk)) : -1; };
  const badge = (box, uid, before) => { const i = MP.record ? rankOf(uid) : -1; if (i >= 0) box.insertBefore(MP.record.badge(i), before || null); };
  MP.newLook = () => { const ck = myLook(); if (Net.refs && ck !== (Net.ck || '')) { Net.ck = ck; Net.upd({ ck: ck || null }); } MP.lk = ''; boardKey = ''; if (MP.state === 'lobby') lobby(); };
  /* in the lobby, one a second: make the figures of the outfits in the room, so none has to be made in the middle of the fight */
  const made = {}; function tailor() { for (const o of others.values()) { const it = Net.live(o) && wears(o).outfit; if (it) for (const k of o.tm === me.tm ? ['f'] : ['s', 'r']) if (!made[k + it.no]) { made[k + it.no] = 1; MO.enemies.dress(k, 100 + it.no); return; } } }
  const others = Net.others;      // uid -> { n, tm, j, ts, k, d, rid, s: the newest state, pup: his soldier here, snaps, lag, sn, life }
  const inMatch = (o) => !!round && o.rid === round.id;
  const foes = () => { for (const o of others.values()) if (inMatch(o) && Net.here(o) && o.tm !== me.tm) return true; return false; }, anyone = () => { for (const o of others.values()) if (inMatch(o) && Net.here(o)) return true; return false; };
  let mode = store('mode') === 'hold' ? 'hold' : '';      // what kind of match the room plays next: '' Team Deathmatch, 'hold' Strongpoints (the host's choice, followed by the rest)
  const tag = (m) => m + (mode ? '+' + mode : ''), lasts = () => (round && round.md ? TH.time : TV.time);
  /* a match is on: started, time left, and somebody in it (or it began this moment) */
  const going = () => !!round && round.st === 'play' && lasts() - (Net.now() - round.t0) / 1000 > 5 && (Net.now() - round.t0 < 10000 || MP.state === 'match' || anyone());
  MP.blood = store('blood') === '1'; MP.setBlood = (on) => { MP.blood = !!on; store('blood', on ? '1' : '0'); };      // red on the screen as you are hurt: only for a player who chose it here
  /* the computer soldiers (bots.js): kept apart from `others`, so that nothing that asks who is in the room can take one for a player.
     An entry is made like a player's, from the rows the judge's page sends. */
  const bots = new Map(), who = (uid) => others.get(uid) || bots.get(uid), isBot = (uid) => /^b[0-7]$/.test(uid), drawn = function* () { yield* others; yield* bots; };
  let scoped = store('rifle') === 'scope';      // your second gun: the M1, or the scoped rifle (this player's own choice; the Thompson is the first either way)
  const LV = ['Easy', 'Regular', 'Hard']; let botLv = 1, hostLv = -1;      // how hard the computer's side fights, when every player is on the other: 0 easy, 1 regular, 2 hard (bots.js TB.level). The host's choice; it goes with the match (`lv`), and before it with his entry: `bt` is 0 for no bots, 2, 3 or 4 for the three levels (1 from a page of before that: on, and no more is known; hostLv -1). A page of before reads any of them as on
  const firstLv = () => { const s = store('botlv'); botLv = s === '0' ? 0 : s === '2' ? 2 : s === '1' ? 1 : MP.record && MP.record.read().m ? 1 : 0; }, btOf = () => (botsOn ? 2 + botLv : 0);      // (nothing chosen yet: Easy for whoever has not finished a match)
  const BT = ['mp-bt0', 'mp-bt1', 'mp-bt2', 'mp-bt3'], oneSide = (l) => l.every((r) => r.tm === l[0].tm);
  let botsOn = !ONLINE || store('bots') !== '0';      // do they fill the sides? The host's choice, followed by the rest
  const teamOf = (uid) => (uid === Net.uid ? me.tm : (who(uid) || {}).tm);
  const nameOf = (uid) => (uid === Net.uid ? me.name : (who(uid) || {}).n || '?');

  /* the newest word on where he is, what he does and where he fired: a player's, or a computer soldier's */
  function state(o, s) { o.seen = o.ts;
      const st = { t: o.ts, x: clamp(+s[0] || 0, -80, 80), y: clamp(+s[1] || 0, -5, 30), z: clamp(+s[2] || 0, -90, 90), h: +s[3] || 0, p: clamp(+s[4] || 0, -1.5, 1.5) };
      const life = s[12] | 0; if (life !== o.life) { o.life = life; o.snaps.length = 0; o.lag.reset(); if (o.pup) dropPup(o); }      // back in at another place: never glide there from where he fell
      if ((o.f & 16) && !(s[5] & 16)) o.downAt = Net.now(); o.f = s[5] | 0; o.hp = clamp(+s[6] || 0, 0, 100); o.gun = s[7] | 0;
      if (o.lag.note(st.t, Net.now())) { o.snaps.push(st); if (o.snaps.length > 30) o.snaps.shift(); }
      const sn = s[8] | 0; if (o.sn >= 0 && sn !== o.sn && o.pup && o.pup.alive) shotFx(o, +s[9] || 0, +s[10] || 0, +s[11] || 0); o.sn = sn; }
  function onNode(uid, v) {
    if (!v || typeof v !== 'object' || !+v.j || isBot(uid)) return;      // (no j: what is left of an entry the room has dropped, until he writes it whole again)
    const o = others.get(uid) || { j: +v.j > Net.now() - 216e5 && +v.j < Net.now() + 10000 ? +v.j : Math.round(Net.now()), snaps: [], lag: NetSmooth.lag(), sn: -1, life: -1, pup: null }; const was = o.tm;
    o.n = cleanName(v.n) || 'Para'; if (was === undefined || !inMatch(o) || v.rid !== o.rid) o.tm = v.tm === 1 ? 1 : 0; o.aw = !!v.aw;      // (nobody changes sides in a match)
     o.ts = Math.min(+v.ts || 0, Net.now() + 5000); o.k = clamp(v.k | 0, 0, 999); o.d = clamp(v.d | 0, 0, 999); o.rid = v.rid || ''; o.sz = clamp(v.sz | 0, 0, TV.perTeam); { const q = saysMp(v.mp); o.mp = q.m; o.md = q.md; } o.old = v.mp === undefined; o.hv = !!v.hv; o.bt = v.bt === undefined ? undefined : !!v.bt; o.bl = v.bt >= 2 && v.bt <= 4 ? Math.floor(v.bt) - 2 : -1;
    o.rk = typeof v.rk === 'number' && v.rk >= 0 && v.rk < 100 ? Math.floor(v.rk) : -1;
    o.ck = typeof v.ck === 'string' && /^[0-9a-z]{3}$/.test(v.ck) ? v.ck : ''; if (o.ck && MO.needLooks) MO.needLooks();
    if (!others.has(uid)) { others.set(uid, o); if (MP.state === 'match') say(T('{n} joined', { n: o.n })); }
    if (was !== undefined && was !== o.tm && o.pup) dropPup(o);      // (changed sides: he is made again in the other uniform)
    const s = Array.isArray(v.s) && v.s.length >= 13 ? v.s : null;
    if (s && inMatch(o) && o.ts > (o.seen || 0)) state(o, s);
    { const E = Array.isArray(v.e) ? v.e : v.e && typeof v.e === 'object' ? Object.values(v.e) : [], fresh = o.ec === undefined; let top = o.ec || 0;
      for (const e of E) { if (!e || typeof e !== 'object' || !(+e.c > (o.ec || 0))) continue; top = Math.max(top, +e.c); if (!fresh && +e.c < Net.now() + 5000) onEv(uid, o, e); } o.ec = Math.min(top, Net.now() + 5000); }
    if (round && round.bt && MP.state === 'match' && Array.isArray(v.b) && +v.bc && uid === Net.judgeId()) take(v.b, Math.min(+v.bc, Net.now() + 5000));
    if (round && round.md && MP.state === 'match' && Array.isArray(v.pl) && +v.plc && uid === Net.judgeId()) MP.hold.take(v.pl, Math.min(+v.plc, Net.now() + 5000));
    if (MP.state === 'lobby') lobby();
  }
  /* the judge's rows of the computer soldiers (bots.js), his own page's too */
  function take(L, t) {
    const got = new Set(); for (const q of L.slice(0, 8)) { const i = Array.isArray(q) && q.length >= 17 ? q[0] | 0 : -1, uid = 'b' + i; if (i < 0 || i > 7) continue; got.add(uid);
      let o = bots.get(uid); if (!o) bots.set(uid, o = { bot: true, uid: uid, n: MP.bots.name(i), snaps: [], lag: NetSmooth.lag(), sn: -1, life: -1, pup: null });
      o.tm = i < 4 ? 0 : 1; o.rid = round.id; o.k = clamp(q[2] | 0, 0, 999); o.d = clamp(q[3] | 0, 0, 999); o.ts = t; if (t > (o.seen || 0)) state(o, q.slice(4)); }
    for (const [uid, o] of bots) if (!got.has(uid)) { if (o.pup) dropPup(o); bots.delete(uid); }
  }
  function onGone(uid) { const o = others.get(uid); if (!o) return; if (o.pup) dropPup(o); others.delete(uid); if (MP.state === 'match') say(T('{n} left', { n: o.n })); if (MP.state === 'lobby') lobby(); }
  function onRound(v, md) {
    if (round && round.md !== md && !(v && v.id && +v.t0 > round.t0)) return;      // (the two kinds of match have a place each: an older one at the other's, or nothing there, says nothing about this one)
    const was = round, n = v && typeof v === 'object' && v.id ? { id: String(v.id).slice(0, 12), st: v.st === 'over' ? 'over' : 'play', t0: +v.t0 || 0, sc: Array.isArray(v.sc) ? [clamp(v.sc[0] | 0, 0, 999), clamp(v.sc[1] | 0, 0, 999)] : [0, 0], lim: clamp(v.lim | 0, 1, 999), md: md, bt: clamp(v.bt | 0, 0, TV.perTeam), lv: v.lv === 0 || v.lv === 2 ? v.lv : 1, mv: String(v.mv || '').slice(0, 300) } : null;
    if (!nextStep(was, n)) { if (was && Net.judge() && performance.now() - fixT > 2000) { fixT = performance.now(); setTimeout(() => { if (round === was && Net.judge()) Net.setRound(asSent()); }, 300); } return; }
    if (n && was && was.id === n.id) n.bt = was.bt; round = n;
    if (n && was && was.id === n.id) { if (MP.state === 'match' && !md && !Net.loose()) spare -= Math.max(0, n.sc[0] - sc[0]) + Math.max(0, n.sc[1] - sc[1]); sc[0] = Math.max(sc[0], n.sc[0]); sc[1] = Math.max(sc[1], n.sc[1]); } else if (n) { sc = n.sc.slice(); spare = 3; }
    if (n && n.st === 'play' && (MP.state === 'lobby' || MP.state === 'over') && (!was || was.id !== n.id || was.st !== 'play') && Net.now() - n.t0 < 8000) {      // the host has started it: everyone in the room goes in, also one still reading the last scores
      if (n.mv.split(',').indexOf(Net.uid) >= 0) { me.tm = 1 - me.tm; Net.upd({ tm: me.tm }); setTimeout(() => { if (MP.state === 'match') say(T('The sides were evened. You are with {t} now.', { t: T(TEAMS[me.tm]) })); }, 4600); } last = null; evenOn = false; show(''); enter(); }
    else if (n && n.st === 'over' && MP.state === 'match') over();
    if (MP.state === 'lobby') lobby();
  }
  /* may `round` go from a to b? In a match your own count says how far the score can have come. */
  let fixT = 0, spare = 3; const asSent = () => Object.assign({ id: round.id, st: round.st, t0: round.t0, sc: sc.slice(), lim: round.lim }, round.bt ? { bt: round.bt } : null, round.bt && round.lv !== 1 ? { lv: round.lv } : null, round.md ? { md: round.md } : null);
  function nextStep(a, b) {
    if (b && ((b.md ? b.lim !== TH.goal : TV.limits.indexOf(b.lim) < 0) || b.t0 > Net.now() + 10000)) return false;
    if (MP.state !== 'match' || !a || a.st === 'over') return true;
    if (!b || b.id !== a.id) return false;      // nobody swaps or removes the match you are in
    if (b.t0 !== a.t0 || b.lim !== a.lim) return false;
    if (Net.loose()) return true;
    if (b.md) { const s = (Net.now() - a.t0) / 1000; if (b.sc[0] + b.sc[1] > (s / TH.every + 3) * 3) return false; return b.st !== 'over' || TH.time - s < 5 || Math.max(b.sc[0], b.sc[1]) >= a.lim - 3; }      // (three places are worth three points each time, no more)
    if (Math.max(0, b.sc[0] - sc[0]) + Math.max(0, b.sc[1] - sc[1]) > spare) return false;      // (three in a whole match may come this way: falls you never heard of)
    return b.st !== 'over' || TV.time - (Net.now() - a.t0) / 1000 < 5 || Math.max(sc[0], sc[1]) >= a.lim - 3;
  }
  /* no faster than it can be done: `n` at once, then `rate` a second */
  function often(o, key, n, rate) { const B = o.bk = o.bk || {}, t = performance.now(), b = B[key] = B[key] || { v: n, t: t }; b.v = Math.min(n, b.v + (t - b.t) / 1000 * rate); b.t = t; if (b.v < 1) return false; b.v--; return true; }
  const GUN = { smg: { max: 26, n: 10, rate: 12.5 }, rifle: { max: 85, n: 4, rate: 5.5 }, scope: { max: 150, n: 2, rate: 1.3 } }, gunOf = (v) => (v.gn === 'rifle' || v.gn === 'scope' ? v.gn : 'smg');      // weapon.js's damage and rate of fire, with room for a few arriving together
  const worthOf = (v) => { const gun = gunOf(v); return v.kd === 'melee' ? (+v.d >= 999 ? TV.melee[1] : TV.melee[0]) : v.hd ? TV.head[gun] : clamp(+v.d || 0, 0, GUN[gun].max); }, howOf = (v) => (v.kd === 'melee' ? 'melee' : v.hd ? 'head' : gunOf(v) === 'smg' ? 'smg' : 'rifle');
  /* a hit he says he made on you (or on a computer soldier, asked by the page that runs them): the health it takes, or 0 */
  function allowed(o, v) {
    const to = v.to === Net.uid ? null : bots.get(v.to), ls = to && to.snaps[to.snaps.length - 1]; if (v.to !== Net.uid && !ls) return 0;
    if (o.tm === (to ? to.tm : me.tm) || !inMatch(o) || !Net.live(o) || !((o.f & 16) || Net.now() - (o.downAt || 0) < 700)) return 0;      // (his last round may land just after he falls)
    const s = o.snaps[o.snaps.length - 1], P = ls || MO.player.pos, far = s ? Math.hypot(s.x - P.x, s.z - P.z) : 999;
    if (v.kd === 'melee') return far < 4.5 && often(o, 'm', 2, 1.5) ? worthOf(v) : 0;
    const gun = gunOf(v), G = GUN[gun]; if (far > 200 || !often(o, gun, G.n, G.rate)) return 0;
    return worthOf(v);
  }
  function onEv(from, o, v) {
    if (MP.state !== 'match' || !round || v.r !== round.id || !inMatch(o)) return; const P = MO.player;
    if (v.k === 'h') {      // a hit: his screen says his round struck you
      if (isBot(v.to)) { if (round.bt && Net.judge()) { const d = allowed(o, v); if (d) MP.bots.hurt(v.to, d, from, howOf(v)); } return; }
      if (v.to !== Net.uid || !P.alive || protectT > 0) return;
      if (v.b) { const q = bots.get(v.b); if (from === Net.judgeId() && q && q.tm !== me.tm && often(q, 'h', 6, 8)) botGotMe(v.b, clamp(+v.d || 0, 0, 65), v.gn, +v.x || 0, +v.z || 0); return; }      // (a computer soldier's round: only the page that runs them may say so)
      const d = allowed(o, v); if (!d) return;
      const how = howOf(v), s = o.snaps[o.snaps.length - 1];
      lastBy = { uid: from, how: how, t: MO.time, x: s ? s.x : undefined, z: s ? s.z : undefined }; P.damage(d, s ? s.x : P.pos.x, s ? s.z : P.pos.z);
    } else if (v.k === 'k' && v.v) { const q = bots.get(v.v); if (!q || from !== Net.judgeId() || v.l === q.lastFall) return; q.lastFall = v.l; killed(v.v, String(v.by || ''), String(v.how || ''), v);
    } else if (v.k === 'k') { if (v.l === o.lastFall || !often(o, 'k', 2, 1 / (TV.respawn - 1))) return; o.lastFall = v.l; killed(from, String(v.by || ''), String(v.how || ''), v); }      // he fell: only he can say so, once a life
    else if (v.k === 'g') { const s = o.snaps[o.snaps.length - 1], x = +v.x || 0, z = +v.z || 0; if (!s || Math.hypot(s.x - x, s.z - z) > 12 || !often(o, 'g', 3, 0.7)) return;
      const late = clamp((Net.now() - v.c) / 1000, 0, 1.5), n = MO.actions.launch(x, clamp(+v.y || 0, -5, 30), z, clamp(+v.vx || 0, -30, 30), clamp(+v.vy || 0, -30, 30), clamp(+v.vz || 0, -30, 30), Math.max(0.3, 3.2 - late), o.tm !== me.tm);
      if (n) n.by = from; }
  }
  function botGotMe(uid, d, gun, x, z) { if (!MO.player.alive || protectT > 0) return; lastBy = { uid: uid, how: gun === 'rifle' ? 'rifle' : 'smg', t: MO.time, x: x, z: z }; MO.player.damage(d, x, z); }
  const HOW = { head: 'headshot', grenade: 'grenade', melee: 'rifle butt', smg: 'Thompson' };      // (anything else: the rifle)
  /* what brought you down: with what, from how far and from which side, as you were facing (read as you fall, before the view tips over) */
  function fromWhere(by) {
    const P = MO.player, gun = T(HOW[by.how] || 'rifle'); if (by.how === 'grenade' || by.how === 'melee' || !isFinite(by.x) || !isFinite(by.z)) return gun;
    return T('{g}, {d} m, {w}', { g: gun[0].toUpperCase() + gun.slice(1), d: Math.max(1, Math.round(Math.hypot(by.x - P.pos.x, by.z - P.pos.z))), w: T(P.sideOf(by.x, by.z)) });
  }
  /* what bots.js may use, and how it tells the room (its page is the judge's) */
  MP.forBots = { map: MAP, SP: SP, points: (d) => { if (!d[0] && !d[1]) return; for (const t of [0, 1]) sc[t] = Math.min(round.lim, sc[t] + d[t]); Net.refs.rounds.hold.child('sc').set(sc.slice()).catch(() => {}); }, TV: TV, round: () => round, inMatch: inMatch, bots: bots, safe: () => protectT > 0, spawnAt: spawnAt, teamOf: teamOf, take: take,
    hit: (b, m, d) => { const gn = b.gun ? 'rifle' : 'smg'; if (m.bot) MP.bots.hurt(m.uid, d, b.uid, gn); else if (m.uid === Net.uid) botGotMe(b.uid, d, gn, b.x, b.z); else Net.ev({ k: 'h', r: round.id, to: m.uid, b: b.uid, d: d, hd: 0, gn: gn, kd: '', x: r2(b.x), z: r2(b.z) }); },
    down: (b, by, how) => { const ev = { k: 'k', r: round.id, v: b.uid, l: b.life, by: by || '', how: how || '' }; Net.ev(ev); killed(b.uid, ev.by, ev.how, ev); } };
  /* actions.js, for every grenade that goes off */
  MP.boom = (n, x, y, z) => { if (MP.state === 'match' && round && round.bt) MP.bots.boom(n.by || Net.uid, x, y, z); };
  /* actions.js asks, as a grenade goes off within reach of you: how hard does it hurt you (times the campaign's)? Yours and theirs do, your side's do not. */
  MP.blast = (n) => { const by = n.by || Net.uid; if (MP.state !== 'match' || protectT > 0) return 0; if (by !== Net.uid && teamOf(by) === me.tm) return 0; lastBy = { uid: by, how: 'grenade', t: MO.time }; return TV.blast; };
  /* your grenade leaves your hand: the others are sent the throw, rounded, and each page flies it for itself, so yours flies the rounded one too */
  MO.on('nade', (n) => { n.by = Net.uid; thrown++; if (MP.state !== 'match' || !round) return; const p = n.p, w = n.v; p.set(r2(p.x), r2(p.y), r2(p.z)); w.set(r2(w.x), r2(w.y), r2(w.z));
    Net.ev({ k: 'g', r: round.id, x: p.x, y: p.y, z: p.z, vx: w.x, vy: w.y, vz: w.z }); });

  /* someone went down (you tell the room when it is you; everyone counts it the same way) */
  function killed(v, by, how, w) {
    if (!by || by === v || teamOf(by) === teamOf(v)) by = '';      // his own grenade, or nobody's doing: no score
    if (by) { const t = teamOf(by); if (!round.md && (t === 0 || t === 1)) sc[t]++; if (by === Net.uid) { me.k++; MP.record.down(how); if (isBot(v)) me.bk++; MO.emit('hit', how === 'head', true); MO.hud.msg(T('You got {n}', { n: nameOf(v) })); } }
    feed.push({ a: by, b: v, how: how, t: MO.time + 6 }); if (feed.length > 4) feed.shift(); hudKey = '';
    if (isBot(by) && round && round.bt) MP.bots.scored(by);
    const o = who(v); if (o && o.pup && o.pup.alive) fall(o, by, how, w);
    if (round && !round.md && round.st === 'play' && Net.judge()) Net.refs.rounds[''].child('sc').set(sc).catch(() => {});
  }
  MO.on('dead', () => {
    if (MP.state !== 'match') return; const by = lastBy && MO.time - lastBy.t < 6 ? lastBy : null, P = MO.player;
    if (!prac.on) falls.push(fellHow(by)); me.d++; if (!prac.on) MP.record.fell(); respawnT = TV.respawn; MO.R.hideWeapon = true; deadBy = by && by.uid !== Net.uid ? nameOf(by.uid) : ''; deadUid = deadBy ? by.uid : ''; deadHow = deadBy ? fromWhere(by) : '';
    if (prac.on) { me.d--; send(true); } else { const ev = { k: 'k', r: round.id, l: me.life, by: by ? by.uid : '', how: by ? by.how : '' }; Net.ev(ev); killed(Net.uid, ev.by, ev.how, ev); }
    MO.audio.play('mission_fail', { vol: 0.5 }); lastBy = null; void P;
  });

  /* ------------------------------------------------------------------ the other players' soldiers */
  const smp = { x: 0, y: 0, z: 0, h: 0, p: 0 }, RH = {};
  /* a Soldier whose mind is another player's: no thinking, only where the room says he is. `this` is the soldier. */
  function puppetUpdate(dt) {
    const o = this.net, RK = MO.enemies.RK, RC = MO.enemies.RC; if (dt < 1e-4) return;
    if (NetSmooth.sample(o.snaps, o.lag.time(Net.now()), smp, ['x', 'y', 'z', 'p'], ['h'])) {
      const vx = (smp.x - this.x) / dt, vz = (smp.z - this.z) / dt, sp = Math.min(9, Math.hypot(vx, vz)); this.vx = vx; this.vz = vz;
      this.x = smp.x; this.y = smp.y; this.z = smp.z; this.speed = MO.damp(this.speed, sp, 10, dt); this.ph += this.speed * dt * 2.3;
      this.h = smp.h + Math.PI; this.pitch = MO.damp(this.pitch, smp.p, 12, dt); }      // (a player's yaw looks down -z, a soldier's heading down +z)
    const f = o.f | 0, run = (f & 8) !== 0; this.fireT = Math.max(0, (this.fireT || 0) - dt);
    this.aim = MO.damp(this.aim, !run && ((f & 4) || this.fireT > 0) ? 1 : 0, 9, dt); this.crouch = MO.damp(this.crouch, f & 3 ? 1 : 0, 9, dt); this.duck = MO.damp(this.duck, f & 2 ? 1 : 0, 6, dt);      // (lying down: as low as the soldier's rig goes, kneeling and ducked)
    // his footsteps, near you: loud at a run, faint at a walk, none crouched or lying down
    if (this.speed > 0.8 && !(f & 3)) { this.stepD = (this.stepD || 0) + this.speed * dt; if (this.stepD > (run ? 2.1 : 1.55)) { this.stepD = 0; const c = MO.R.camera.position; if (Math.hypot(this.x - c.x, this.z - c.z) < 24) MO.audio.play('step_' + (this.y > 0.1 ? 'wood' : MO.ground.at(this.x, this.z).kind), { x: this.x, y: this.y, z: this.z, vol: run ? 1.6 : 0.9 }); } }
    this.flinch = Math.max(0, this.flinch - dt * 4); this.svx = this.svz = 0; this.hp = o.hp;
    { const R = this.rx; let n = Math.min(8, Math.ceil(dt / 0.008)); const h = dt / n; while (n-- > 0) for (let i = 0; i < 11; i++) { R[12 + i] += (-RK[i] * R[i] - RC[i] * R[12 + i]) * h; R[i] += R[12 + i] * h; } }      // a hit's jolt settles (as squad.js)
    this.pose(dt, this.speed, 0);
  }
  /* your round, butt or grenade found one of theirs (weapon.js, wounds.js and actions.js call hit() as they do in the campaign):
     show it here, and tell him. He is not dead until his own screen says so. */
  function puppetHit(dmg, head, dx, dz, silent, w) {
    if (!this.alive) return false; w = w || {}; const Wd = MO.wounds, P = MO.player;
    const zone = head ? 'head' : w.kind === 'blast' ? 'blast' : w.zone || 'chest', show = Math.min(dmg, 90);
    if (Wd && !w.fx) Wd.struck(this, show, head, dx, dz, w, zone);
    this.react(zone, dx, dz, show, w); this.flinch = 0.6;
    const sc = !!MO.weapon.scope && w.gun === 'rifle' && w.kind !== 'melee', gn = sc ? 'scope' : w.gun || ''; if (sc && !head && zone !== 'chest' && zone !== 'gut') dmg = Math.min(dmg, TV.limb);
    if (w.kind === 'blast') return false;      // (a blast: every player works out his own, MP.blast)
    if (this.net.bot && Net.judge()) { const v = { d: Math.min(Math.round(dmg), 999), hd: head ? 1 : 0, gn: gn, kd: w.kind || '' }; if (protectT > 0) protectT = 0; MP.bots.hurt(this.net.uid, worthOf(v), Net.uid, howOf(v)); return false; }
    Net.ev({ k: 'h', r: round.id, to: this.net.uid, d: Math.min(Math.round(dmg), 999), hd: head ? 1 : 0, gn: gn, kd: w.kind || '', x: r2(P.pos.x), z: r2(P.pos.z) });
    if (protectT > 0) protectT = 0;
    return false;
  }
  function makePup(uid, o) {
    const foe = o.tm !== me.tm, s0 = o.snaps[o.snaps.length - 1], fit = wears(o).outfit; if (fit) MO.gear.next = 100 + fit.no;
    const s = MO.enemies.actor(foe ? (o.gun === 1 ? 'r' : 's') : 'f', s0.x, s0.z);
    s.net = o; o.uid = uid; s.name = o.n; s.y = s0.y; s.h = s0.h + Math.PI; s.state = 'combat'; s.update = puppetUpdate; s.foe = foe; s.fo = { live: false }; s.hurtT = 0; s.target = null;
    if (foe) { s.hit = puppetHit; MO.enemies.list.push(s); } else MO.squad.list.push(s);
    mark(s, foe); o.pup = s; return s;
  }
  function unlist(s) { for (const L of [MO.enemies.list, MO.squad.list]) { const i = L.indexOf(s); if (i >= 0) L.splice(i, 1); } }
  /* his soldier goes */
  function dropPup(o) { const s = o.pup; if (!s) return; o.pup = null; unlist(s); if (corpses.indexOf(s) < 0) s.remove(); }      // (one who fell lies there a while: `corpses` takes him away)
  function fall(o, by, how, w) {
    const s = o.pup, kx = by === Net.uid ? MO.player.pos.x : by && who(by) && who(by).pup ? who(by).pup.x : s.x - Math.sin(s.h), kz = by === Net.uid ? MO.player.pos.z : by && who(by) && who(by).pup ? who(by).pup.z : s.z - Math.cos(s.h);
    let dx = s.x - kx, dz = s.z - kz; const l = Math.hypot(dx, dz) || 1, F = MO.TUNE.enemy.fall; dx /= l; dz /= l;
    s.alive = false; s.state = 'dead'; s.deadT = 0; for (const m of s.marks) m.visible = false;      // (his bands go out: one on the ground is not a target)
    unlist(s); corpses.push(s); if (corpses.length > 6) bury();
    s.kill = { x: s.x - dx * 0.2, y: s.y + (how === 'head' ? 1.6 : 1.2), z: s.z - dz * 0.2, dx: dx, dy: 0, dz: dz, f: how === 'grenade' ? F.blast[0] + F.blast[1] * 0.6 : how === 'melee' ? F.melee : how === 'smg' ? F.base + 26 * F.perDmg : F.base + 85 * F.perDmg,
      kind: how === 'grenade' ? 'blast' : how === 'melee' ? 'melee' : 'shot', head: how === 'head', vx: s.vx || 0, vz: s.vz || 0, zone: how === 'head' ? 'head' : how === 'grenade' ? 'blast' : 'chest', gun: how === 'smg' ? 'smg' : 'rifle', burst: 1 };
    MO.audio.play('enemy_down', { x: s.x, y: 1, z: s.z, vol: 0.9 }); if (s.foe && Math.random() < 0.6) MO.enemies.drop(s.x, s.z);      // (one of theirs may leave ammunition, as in the campaign)
  }
  /* a round he fired: the streak, the report, the flash, and what it struck (worked out here, from where it ended) */
  function shotFx(o, ex, ey, ez) {
    const s = o.pup, A = MO.audio, mx = s.x + Math.sin(s.h) * 0.7, my = s.y + 1.42 - s.crouch * 0.45, mz = s.z + Math.cos(s.h) * 0.7; let dx = ex - mx, dy = ey - my, dz = ez - mz; const l = Math.hypot(dx, dy, dz);
    s.fireT = 1.4; s.flinch = 0.35; if (s.foe) s.rdT = MO.time + 2.6;      // firing puts him on your radar for a moment, as in the campaign
    A.play(o.gun === 1 ? 'shot_rifle' : 'shot', { x: mx, y: my, z: mz, vol: 0.9, pitch: o.gun === 1 ? 1.04 : 0.92 }); MO.fx.light(mx, my, mz, [1, 0.62, 0.3], 7, 14, 0.07);
    if (l < 0.5 || l > 320) return; dx /= l; dy /= l; dz /= l; MO.fx.tracer(mx, my, mz, ex, ey, ez, !s.foe);
    if (MO.phys.ray(ex - dx * 0.6, ey - dy * 0.6, ez - dz * 0.6, dx, dy, dz, 1.2, RH, true)) MO.fx.impact(RH.x, RH.y, RH.z, RH.nx, RH.ny, RH.nz, RH.box ? RH.box.tag : MO.ground.at(RH.x, RH.z).kind);
  }
  function bury() { const c = corpses.shift(); if (c.net && c.net.pup === c) c.net.pup = null; c.remove(); }
  function clearPups() { while (corpses.length) bury(); for (const o of others.values()) { if (o.pup) dropPup(o); o.snaps.length = 0; o.sn = -1; o.life = -1; o.seen = 0; } for (const o of bots.values()) if (o.pup) dropPup(o); bots.clear(); }

  /* ------------------------------------------------------------------ the match */
  function send(force) {
    const P = MO.player, W = MO.weapon, now = performance.now(); if (!force && (Net.off || now - Net.sentAt < TV.send)) return;      // (line down: only the once-a-second word that you are there, or hundreds of old places would go out on its return)
    const f = (P.crouchK > 0.5 ? 1 : 0) | (P.proneK > 0.5 ? 2 : 0) | (P.aimK > 0.5 ? 4 : 0) | (P.sprintK > 0.5 ? 8 : 0) | (P.alive ? 16 : 0);
    const u = { rid: round ? round.id : '', k: me.k, d: me.d, s: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r3(P.yaw), r3(P.pitch), f, Math.round(P.hp), W.name.indexOf('THOMPSON') >= 0 ? 0 : 1, (W.shotN || 0) & 0xffff, r2(W.shotX || 0), r2(W.shotY || 0), r2(W.shotZ || 0), me.life] };
    if (Net.evNew) { Net.evNew = false; u.e = Net.evs.slice(); } Net.upd(u);
  }
  function comeIn() { const P = MO.player; me.life++; P.reset(spawnAt(me.tm)); MO.weapon.reset([0, scoped ? 2 : 1]); MO.R.hideWeapon = false; protectT = TV.protect; respawnT = 0; lastBy = null; shotSeen = MO.weapon.shotN || 0; MO.input.reset(); UI.mark(); }
  /* into the match the host started (or one already going) */
  function enter() {
    if (MP.state === 'match' || !round) return; note(''); actT = performance.now(); doneAt = 0; if (MO.locker && MO.screen === 'locker') MO.locker.close(); const M = MO.mission, A = MO.audio; MP.state = 'match'; MP.menu = false; endSent = false;
    A.init(); A.setVolume(MO.settings.vol); A.play('ui_click'); $('fade').classList.add('on');
    setTimeout(() => { if (MP.state !== 'match') { $('fade').classList.remove('on'); return; }
      UI.show(''); clearPups(); MO.enemies.clear(); MO.squad.clear(); MO.actions.reset(); me.k = me.d = me.bk = 0; MP.record.start(); falls = []; thrown = 0; feed.length = 0; hudKey = boardKey = '';
      comeIn(); M.state = 'play'; M.time = 0; MO.R.warm();
      MO.hud.show(true); MO.hud.setMarks(MP.hold ? MP.hold.marks() : []); MO.hud.objective('', T(round.md ? 'Strongpoints' : 'Team Deathmatch'), 0, 0, ''); MO.hud.escort(''); MO.input.active = true; MO.input.lock();
      A.pause(false); A.setRain(1); A.setMusic(true); A.setIntensity(0.45); A.play('mission_start', { vol: 0.8 });
      $('i-a').textContent = T(round.md ? 'Strongpoints' : 'Team Deathmatch'); $('i-b').textContent = T(round.md ? 'Stand in the rings to take A, B and C. First to {n}.' : '{a} against {b}. First to {n}.', { a: T(TEAMS[me.tm]), b: T(TEAMS[1 - me.tm]), n: limit() }); const s = $('intro'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); introT = 3.6;
      send(true); $('fade').classList.remove('on'); }, 650);
  }
  /* HOW YOU FELL, kept on this page for one match: the losing side's last screen gives one tip, and only for something that happened at least twice and in
     two falls out of five (or no grenade thrown in three lives). Nothing of it is sent or saved. */
  let falls = [], thrown = 0;
  function fellHow(by) {
    const P = MO.player, W = MO.weapon, o = by && who(by.uid), s = o && o.snaps[o.snaps.length - 1]; let open = true;
    for (let i = 0; i < 8 && open; i++) { const a = i * Math.PI / 4; if (!MO.phys.los(P.pos.x, P.pos.y + 0.8, P.pos.z, P.pos.x + Math.cos(a) * 3, P.pos.y + 0.8, P.pos.z + Math.sin(a) * 3)) open = false; }
    const shot = !!by && by.how !== 'grenade' && by.how !== 'melee';
    return { reload: shot && W.reloading, run: shot && P.sprintK > 0.5, far: shot && !!s && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) > 45, open: shot && open, nade: !!by && by.how === 'grenade' };
  }
  const TIPS = [['reload', 'You were reloading {n} of the {d} times you fell. Get behind a wall before you reload.'], ['run', 'You were running {n} of the {d} times you fell. Slow down for the last stretch, so your gun is up.'],
    ['nade', 'Grenades got you {n} of the {d} times you fell. Move off as soon as one lands near you.'], ['far', 'You were hit from far off {n} of the {d} times you fell. Keep to the walls, and take out the rifle for long shots.'],
    ['open', 'You fell in the open {n} of the {d} times. Go from wall to wall, and stop only behind something.']];
  function tip() {
    const d = falls.length; let best = null; for (const [k, t] of TIPS) { const n = falls.filter((f) => f[k]).length; if (n >= 2 && n / d >= 0.4 && (!best || n > best.n)) best = { n: n, t: t }; }
    return best ? T(best.t, { n: best.n, d: d }) : d >= 3 && !thrown ? T('You threw no grenades. Every life starts with two: throw one before you go round a corner.') : '';
  }
  /* A LOPSIDED MATCH: the room's host may have the next Start even the sides out (a button, off until pressed). `last`: who did how well. */
  let last = null, evenOn = false; const worth = (k, d) => 2 + Math.max(0, k - d * 0.25);      // (never nothing: one more man on a side always helps it)
  function lopsided() { const hi = Math.max(sc[0], sc[1]), lo = Math.min(sc[0], sc[1]); last = null; evenOn = false; if (hi < 8 || lo > hi * 0.6) return; last = { [Net.uid]: worth(me.k, me.d) }; for (const [uid, o] of others) if (inMatch(o) && Net.here(o)) last[uid] = worth(o.k | 0, o.d | 0); }
  /* who should change sides: of every way to split those here (as many on each side, give or take one), the closest in what they did, and of those the fewest moves. [] when it would gain nothing. */
  function evenOut(all) {
    if (!last || all.length < 3 || all.length > 8) return []; const n = all.length, ks = Object.values(last), mean = ks.reduce((a, b) => a + b, 0) / Math.max(1, ks.length), v = all.map((r) => (last[r.uid] === undefined ? mean : last[r.uid])), gap = (m) => { let a = 0, b = 0, c = 0, mv = 0; for (let i = 0; i < n; i++) { const t = (m >> i) & 1; if (t) { a += v[i]; c++; } else b += v[i]; if (t !== all[i].tm) mv++; } return { g: Math.abs(a - b), c: c, mv: mv }; };
    let now = 0; all.forEach((r, i) => { if (r.tm) now |= 1 << i; }); const was = gap(now); let best = null, bm = now;
    for (let m = 0; m < 1 << n; m++) { const q = gap(m); if (Math.abs(2 * q.c - n) > 1 || q.c > size || n - q.c > size) continue; if (!best || q.g < best.g - 0.01 || (q.g < best.g + 0.01 && q.mv < best.mv)) { best = q; bm = m; } }
    return best && (was.g - best.g >= 3 || Math.abs(2 * was.c - n) > 1) ? all.filter((r, i) => ((bm >> i) & 1) !== r.tm).map((r) => r.uid) : [];
  }
  const present = () => { const all = [{ uid: Net.uid, tm: me.tm, j: Net.j }]; for (const [uid, o] of others) if (Net.here(o) && !(o.old && MAP !== 'hamlet') && !(mode && !o.hv)) all.push({ uid: uid, tm: o.tm, j: o.j }); return all; };
  /* it is over: the scores, then back to the lobby */
  function over() {
    if (MP.state !== 'match') return; if (MP.bots) MP.bots.clear(); const lone = prac.on; stopPrac(); MP.record.finish({ k: me.k, d: me.d, won: sc[me.tm] > sc[1 - me.tm], map: MAP, took: round && round.md && !lone ? MP.hold.took : 0, held: round && round.md && !lone ? MP.hold.kept : 0, real: !lone }); send(true); MP.state = 'over'; overAt = performance.now(); MP.menu = false; const M = MO.mission; M.state = 'done'; MO.hud.show(false); MO.input.active = false; MO.input.unlock(); $('intro').classList.remove('on');
    const mine = sc[me.tm], theirs = sc[1 - me.tm]; $('mp-oh').textContent = T(lone && !mine && !theirs ? 'Practice over' : mine > theirs ? 'Victory' : mine < theirs ? 'Defeat' : 'Draw');
    const tk = round && round.md && !lone && MP.hold ? MP.hold.took : 0, took = tk ? '. ' + (tk > 1 ? T('You took {n} places.', { n: tk }) : T('You took one place.')) : '';      // (each is worth points in the service record, as a man down is)
    const spent = !lone && !!round && lasts() - (Net.now() - round.t0) / 1000 <= 1, out = () => spent && sc[0] < round.lim && sc[1] < round.lim ? T('Time ran out.') + ' ' : '';      // (nobody got to the limit: say why it is over)
    const table = () => { $('mp-ol').textContent = out() + T('{a} {x}, {b} {y}', { a: T(TEAMS[0]), x: sc[0], b: T(TEAMS[1]), y: sc[1] }) + took; board($('mp-ob'), true); }; table(); setTimeout(() => { if (MP.state === 'over') table(); }, 300);      // (again in a moment: the last kill's row is still on its way)
    lopsided(); const tp = mine < theirs ? tip() : ''; $('mp-tip').textContent = tp; $('mp-tip').hidden = !tp;
    { mineRk = -1; if (Net.refs && !Net.noRk) Net.upd({ rk: myRank() }); }      // (he may have gone up)
    MP.record.results($('mp-rc2'), !lone && !me.k && !me.d ? 'This match does not count in your record: you brought nobody down and never went down yourself.' : '');
    const again = Net.host() && !Net.pub; $('mp-again').hidden = !again; $('mp-back').classList.toggle('go', !again);
    if (MO.locker) MO.locker.line($('mp-over').querySelector('.card'), () => UI.toTitle());
    MO.audio.play(mine >= theirs ? 'mission_done' : 'mission_fail', { vol: 0.9 }); MO.audio.setIntensity(0); UI.show(''); show('mp-over');
  }
  /* out of the match (the menu's Quit, or after the scores): main.js's toTitle clears the rest and shows the lobby */
  MP.leaveMatch = () => { if (MP.hold) MP.hold.hide(); if (MP.bots) MP.bots.clear(); stopPrac(); clearPups(); $('intro').classList.remove('on'); MP.menu = false; respawnT = 0; protectT = 0; MO.player.god = false; $('mp-dead').classList.remove('on'); $('mp-board').classList.remove('on'); if (Net.refs) { MP.state = 'lobby'; Net.upd({ rid: '', s: null, e: null }); Net.evs = []; if (!ONLINE && round && round.st === 'play') { const r = Net.refs.rounds[round.md]; round = null; r.remove(); } } else MP.state = 'join'; };      // (offline nobody else is in the match, so quitting it ends it)

  MP.update = (dt) => {
    if (!steel && MAPS[MAP].mood === 'day') dayGun();
    const P = MO.player, W = MO.weapon, now = performance.now(), rdt = clockT ? Math.min(1, (now - clockT) / 1000) : dt; clockT = now;
    if (MP.state !== 'match') { if (MP.state === 'lobby' && now - (MP.drawn || 0) > 1000) { lobby(); tailor(); } return; }
    // the others: each one in the match has a soldier here once the room has said where he is; yours are posed here, theirs by enemy.js
    if (MP.bots) MP.bots.update(rdt);
    if (MP.hold) MP.hold.update(rdt, !!round && (!!round.bt || anyone()));      // (alone, with no bots, it is only practice: the places can be seen, and nothing counts)
    for (const [uid, o] of drawn()) { const want = inMatch(o) && Net.live(o) && o.snaps.length > 0 && (o.f & 16);
      if (want && !o.pup) makePup(uid, o); else if (!want && o.pup && o.pup.alive) { if (inMatch(o) && Net.live(o) && !(o.f & 16) && (o.deadT = (o.deadT || 0) + rdt) > 0.6) fall(o, '', '', null); else if (!inMatch(o) || !Net.live(o)) dropPup(o); }
      if (o.pup && o.pup.alive) markSize(o.pup); if (want) o.deadT = 0; if (o.pup && o.pup.alive && !o.pup.foe) o.pup.update(dt); }
    for (const c of corpses) { c.deadT += dt; c.pose(dt, 0, 0); if (!c.pooled && c.rag && (c.rag.asleep || c.rag.t > 3)) { c.pooled = true; MO.wounds && MO.wounds.settle(c); } }
    while (corpses.length && corpses[0].deadT > 25) bury();
    // you: down for a few seconds, then back in at your end; safe for a moment, until you fire
    if (!P.alive) { respawnT -= rdt; if (respawnT <= 0) comeIn(); }
    if (protectT > 0) { protectT -= rdt; if ((W.shotN || 0) !== shotSeen) protectT = 0; } P.god = protectT > 0;
    if (introT > 0) { introT -= dt; if (introT <= 0) $('intro').classList.remove('on'); }
    send(false);
    // the clock and the score; the host ends it
    const left = round ? lasts() - (Net.now() - round.t0) / 1000 : 0;
    endCheck(); if (MP.state !== 'match') return; practice(rdt);
    if (def && def.ambient) { try { def.ambient(MO.mission, dt, {}); } catch (e) {} }      // the battery still fires at the sky over you
    hud(left);
  };

  /* is he fighting you, for the control hints? (Every soldier here is 'in combat' as far as the campaign's code knows, so the hints for walking,
     running and changing gun never came.) One near enough to matter that you can see, or anyone while you are being hit. */
  MP.fighting = (s) => { const P = MO.player; return P.hp < 60 || (Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 40 && MO.phys.los(P.pos.x, P.pos.y + 1.6, P.pos.z, s.x, s.y + 1.4, s.z)); };

  /* the end: the judge says so; a page that has heard nothing a few seconds later ends it for itself */
  let doneAt = 0;
  function endCheck() {
    if (MP.state !== 'match' || !round || round.st !== 'play') return; const now = performance.now();
    if (lasts() - (Net.now() - round.t0) / 1000 > 0 && sc[0] < round.lim && sc[1] < round.lim) { doneAt = 0; return; }
    if (!doneAt) doneAt = now; if (!endSent && Net.judge()) { endSent = true; Net.setRound(Object.assign(asSent(), { st: 'over' })); } else if (now - doneAt > 4000) over();
  }
  /* PRACTICE: alone in a match, a few of the campaign's soldiers to fight at the other end, on this page only, until somebody comes in.
     Nothing in it counts: not the score or the table. */
  const prac = MP.prac = { on: false, t: 0, k: 0, men: [] };
  function stopPrac() { for (const p of prac.men) if (p.s) { if (p.s.tok) { p.s.tok = false; MO.enemies.tokens--; } unlist(p.s); p.s.remove(); } prac.men = []; prac.on = false; prac.t = 0; prac.k = 0; $('mp-prac').classList.remove('on'); }
  function practice(dt) {
    if (anyone() || round.bt) { if (prac.on) { stopPrac(); comeIn(); } prac.t = 0; return; }      // (somebody is in: both start whole, at their own ends)
    if (!prac.on) { if ((prac.t += dt) < 3) return; prac.on = true; prac.men = Array.from({ length: TV.practice }, (_, i) => ({ s: null, t: i * 0.6, i: i })); prac.txt = ''; $('mp-prac').classList.add('on'); }
    const tx = T('Practice until someone joins') + (prac.k ? '  ·  ' + prac.k : ''); if (tx !== prac.txt) { prac.txt = tx; $('mp-prac').textContent = tx; }
    for (const p of prac.men) { if (p.s && p.s.alive) continue; p.t -= dt; if (p.t > 0) continue; if (p.s) { unlist(p.s); p.s.remove(); }
      const S = SP[endOf(1 - me.tm)], far = S.filter((q) => Math.hypot(q.x - MO.player.pos.x, q.z - MO.player.pos.z) > 25), L = far.length ? far : S, at = L[Math.floor(Math.random() * L.length)], P = MO.player.pos;
      p.s = MO.enemies.spawn(p.i % 2 ? 'r' : 's', at.x, at.z, { state: 'combat' }); p.s.seen.x = P.x; p.s.seen.z = P.z; p.s.seen.t = MO.time; p.t = 8; }
  }
  MO.on('kill', (s) => { if (prac.on && prac.men.some((p) => p.s === s)) prac.k++; });

  /* ------------------------------------------------------------------ what you see: the score, who got whom, the wait to come back, the table */
  let say = (t) => MO.hud.msg(t), tapT = 0; const flip = () => { tapT = performance.now() < tapT ? 0 : performance.now() + 4000; };      // the table by touch: its button, or the score itself
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let late = false; const near = [false, false], NEAR_END = 0.1;
  function hud(left) {
    const lt = !!round && !prac.on && left <= 60;      // the last minute: said once, as it begins, and the clock is red until the end
    if (lt !== late) { late = lt; $('hud').classList.toggle('late', lt); if (lt && left > 55) say(T('One minute left')); }
    for (const t of [0, 1]) {      // a side with a tenth of the limit or less to go: said once, and its number is underlined until the end
      const n = !!round && !prac.on && sc[t] < limit() && limit() - sc[t] <= Math.max(2, limit() * NEAR_END); if (n === near[t]) continue;
      near[t] = n; hudKey = ''; if (n) say(T(t === me.tm ? 'You are close to winning' : 'They are close to winning'));
    }
    const P = MO.player, L = Math.max(0, Math.ceil(left)), ck = Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0'); MO.hud.clock(ck);
    while (feed.length && feed[0].t < MO.time) { feed.shift(); hudKey = ''; }
    const key = sc[0] + ':' + sc[1] + ':' + feed.length + ':' + (feed.length ? feed[feed.length - 1].t : 0) + ':' + me.tm;
    if (key !== hudKey) { hudKey = key; const s = $('mp-score'); s.textContent = '';
      s.appendChild(el('b', near[me.tm] ? 'f nr' : 'f', T('You') + ' ' + sc[me.tm])); s.appendChild(el('i', '', String(limit()))); s.appendChild(el('b', near[1 - me.tm] ? 'e nr' : 'e', sc[1 - me.tm] + ' ' + T('Them')));
      const fd = $('mp-feed'); fd.textContent = ''; for (const f of feed) { const r = el('div');
        if (f.a) { badge(r, f.a); r.appendChild(el('b', teamOf(f.a) === me.tm ? 'f' : 'e', nameOf(f.a))); r.appendChild(el('i', '', T(HOW[f.how] || 'rifle'))); }
        badge(r, f.b); r.appendChild(el('b', teamOf(f.b) === me.tm ? 'f' : 'e', nameOf(f.b))); if (!f.a) r.appendChild(el('i', '', T('down'))); fd.appendChild(r); } }
    const dead = !P.alive, dk = dead ? Math.max(1, Math.ceil(respawnT)) : 0; if (MP.dk !== dk) { MP.dk = dk; const d = $('mp-dead'); d.classList.toggle('on', dead);
      if (dead) { $('mp-dk').textContent = deadBy ? T('Killed by {n}', { n: deadBy }) : T('You went down'); if (deadUid) badge($('mp-dk'), deadUid, $('mp-dk').firstChild); $('mp-dh').textContent = deadHow; $('mp-dt').textContent = T('Back in {s}', { s: dk }); d.querySelectorAll('.lk-plate').forEach((e) => e.remove()); if (deadUid) plate(d, deadUid, $('mp-dt')); } }
    const pk = protectT > 0; if (MP.pk !== pk) { MP.pk = pk; $('mp-safe').classList.toggle('on', pk); }
    const on = (!!MO.input.status || performance.now() < tapT) && !MP.menu; if (MP.bon !== on) { MP.bon = on; $('mp-board').classList.toggle('on', on); boardKey = ''; } if (on) board($('mp-bb'), false);
  }
  /* the table: each side's players, kills and deaths (Tab in a match; after the match) */
  function board(box, force) {
    const rows = [{ uid: Net.uid, n: me.name, tm: me.tm, k: me.k, d: me.d, me: true }]; for (const [uid, o] of drawn()) if (inMatch(o) && Net.here(o)) rows.push({ uid: uid, n: o.n, tm: o.tm, k: o.k, d: o.d });
    const key = sc.join() + rows.map((r) => r.uid + rankOf(r.uid) + ',' + r.k + '/' + r.d + r.tm + ((others.get(r.uid) || {}).ck || '')).join() + !!(MO.looks && MO.looks.plate); if (!force && key === boardKey) return; boardKey = key; box.textContent = '';
    for (const t of [me.tm, 1 - me.tm]) { const c = el('div', 'mp-col ' + (t === me.tm ? 'f' : 'e')); c.appendChild(el('h3', '', T(TEAMS[t]) + '  ' + sc[t])); const hd = el('div', 'mp-r hd'); hd.appendChild(el('span', '', T(t === me.tm ? 'Your side' : 'Their side'))); hd.appendChild(el('em', '', T('Kills'))); hd.appendChild(el('em', '', T('Deaths'))); c.appendChild(hd);
      rows.filter((r) => r.tm === t).sort((a, b) => b.k - a.k).forEach((r) => { const d = el('div', 'mp-r' + (r.me ? ' me' : '')); badge(d, r.uid); d.appendChild(el('span', '', r.n)); if (rankOf(r.uid) >= 0) d.appendChild(el('small', 'rk-t', T(MP.record.RANKS[rankOf(r.uid)][1]))); plate(d, r.uid); d.appendChild(el('em', '', String(r.k))); d.appendChild(el('em', '', String(r.d))); c.appendChild(d); });
      box.appendChild(c); }
  }

  /* ------------------------------------------------------------------ the lobby */
  const mine = ['mp-lobby', 'mp-over'];
  function show(id) { mine.forEach((s) => { const e = $(s); if (e) e.classList.toggle('on', s === id); }); }      // (not built yet when the page can't start, no 3D graphics say: main.js still has to say so, not stop here)
  /* main.js tells us which of its screens is up; 'lobby' is ours (it stands where the campaign has its title) */
  let came = false, aloneNote = false;
  MP.screen = (name) => { if (name === 'lobby') { if (!came) { came = true; setTimeout(comeBack, 0); } if (MP.state === 'boot') MP.state = 'join'; if (MP.state === 'match' || MP.state === 'over') MP.state = Net.refs ? 'lobby' : 'join'; show('mp-lobby'); lobby(); } else if (name || MP.state !== 'over') show(''); };
  MP.ui = (u) => { UI = u; firstLv(); build(); findSpawns(); };
  const link = () => location.origin + PATH + '?map=' + MAP + '#' + Net.room;
  function lobby() {
    MP.drawn = performance.now(); const inRoom = MP.state === 'lobby' && !!Net.refs; $('mp-join').hidden = inRoom; $('mp-room').hidden = !inRoom; if (!inRoom) { MP.record.draw($('mp-rc')); return; }
    const host = Net.hostId(), list = [{ uid: Net.uid, n: me.name, tm: me.tm, j: Net.j, me: true }]; for (const [uid, o] of others) if (Net.here(o)) list.push({ uid: uid, n: o.n, tm: o.tm, j: o.j, in: inMatch(o) && round && round.st === 'play' });
    if (aloneNote && list.length > 1) { aloneNote = false; note(''); }      // (the friend has come: 'nobody is in the room yet' is no longer so)
    const isHost = host === Net.uid, ho = others.get(host), on0 = MP.leaving;
    if (!isHost && ho && !Net.pub && ho.mp !== '?' && !ho.old && ho.mp !== MAP && !on0 && performance.now() > backT) { reopen(ho.mp, { c: Net.code, j: Net.j, tm: me.tm }); return; }
    if (!isHost && ho && !Net.pub && ho.mp !== '?' && ho.md !== mode) { mode = ho.md; Net.upd({ mp: tag(MAP) }); }
    if (!isHost && ho && ho.sz && ho.sz !== size) size = ho.sz; if (!isHost && ho) { botsOn = !!ho.bt; hostLv = ho.bl; }      // the host's size is the room's, and whether the computer fills it
    if (isHost && MP.sent !== size + '|' + btOf() + mode) { MP.sent = size + '|' + btOf() + mode; Net.upd({ sz: size, bt: btOf(), mp: tag(MAP) }); }      // (also when the host left and it fell to you)
    const key = list.map((r) => r.uid + rankOf(r.uid) + ',' + r.n + r.tm + (r.in ? 1 : 0) + ((others.get(r.uid) || {}).ck || '') + ((others.get(r.uid) || {}).mp || '') + !!(others.get(r.uid) || {}).old + !!(others.get(r.uid) || {}).hv).join() + mode + !!(MO.looks && MO.looks.plate) + host + size + going() + Net.pub + (round ? round.id + round.st : '') + evenOn + botsOn + botLv + hostLv + !!last; if (key === MP.lk) return; MP.lk = key;
    $('mp-code-k').textContent = T(Net.pub ? 'Quick match' : 'Room'); $('mp-code-l').textContent = Net.pub ? '' : Net.code; $('mp-copy').hidden = Net.pub; $('mp-start').textContent = T(Net.pub ? 'Practice now' : 'Start the match');
    const fill = Net.pub ? false : going() ? !!round.bt : botsOn;
    for (let t = 0; t < 2; t++) { const c = $('mp-t' + t); c.textContent = ''; c.className = 'mp-col ' + (t === me.tm ? 'f' : 'e'); c.appendChild(el('h3', '', T(TEAMS[t]) + (t === me.tm ? '  ·  ' + T('your side') : '')));
      const ps = list.filter((r) => r.tm === t).sort((a, b) => a.j - b.j); ps.forEach((r) => { const d = el('div', 'mp-r' + (r.me ? ' me' : '')); badge(d, r.uid); d.appendChild(el('span', '', r.n)); if (rankOf(r.uid) >= 0) d.appendChild(el('small', 'rk-t', T(MP.record.RANKS[rankOf(r.uid)][1]))); plate(d, r.uid); d.appendChild(el('em', '', r.uid === host ? (ONLINE ? T('Host') : '') : r.in ? T('In the fight') : '')); c.appendChild(d); });
      for (let i = ps.length; i < size; i++) { const d = el('div', 'mp-r open', T(fill ? 'Bot' : 'Open')); if (i === ps.length && size - i > 1) d.dataset.n = '× ' + (size - i); c.appendChild(d); } }      // (a small screen shows only the first of these rows, with how many it stands for)
    const n = [0, 1].map((t) => list.filter((r) => r.tm === t).length), on = going(), over = n[0] > size || n[1] > size;
    $('mp-map').hidden = !isHost || on || Net.pub;
    { const one = oneSide(list), pick = isHost && !on, rl = on && round ? (round.bt ? round.lv : -2) : isHost ? botLv : hostLv; $('mp-bots').hidden = Net.pub;      // four choices for the host, and the one it is in words for everybody else. With people on both sides there is only on and off
      $('mp-bt-l').textContent = pick ? T(one || !botsOn ? 'Bots' : 'Bots: all the same, with people on both sides') : T('Bots: {l}', { l: T(on ? (rl === -2 ? 'Off' : one ? LV[rl] : 'On') : !botsOn ? 'Off' : one && rl >= 0 ? LV[rl] : 'On') });
      BT.forEach((id, i) => { const b = $(id), lit = i ? botsOn && (one ? botLv === i - 1 : i === 2) : !botsOn; b.hidden = !pick || (!ONLINE && !i); b.disabled = !one && (i === 1 || i === 3); b.classList.toggle('sel', lit); b.setAttribute('aria-pressed', String(lit)); b.textContent = T(i ? !one && i === 2 ? 'On' : LV[i - 1] : 'Off'); }); } $('mp-map-l').textContent = T(MAPS[MAP].name); $('mp-mode').hidden = $('mp-map').hidden; $('mp-mode').textContent = T(mode ? 'Change to: Team Deathmatch' : 'Change to: Strongpoints'); $('mp-mode-l').textContent = T(mode ? 'Strongpoints: hold A, B and C' : 'Team Deathmatch');
    $('mp-size-l').textContent = T('{n} against {n}. First to {k}.', { n: size, k: on && round ? round.lim : mode ? TH.goal : fill ? goal(size) : goal(Math.max(n[0], n[1]) - (n[0] && n[1] ? 0 : list.length > 1 ? 1 : 0)) });
    for (let i = 1; i <= TV.perTeam; i++) { const b = $('mp-sz' + i); b.hidden = !isHost || on || Net.pub; b.classList.toggle('sel', i === size); }
    drawRifle();
    $('mp-start').hidden = on || !isHost || (Net.pub && list.length > 1); $('mp-fight').hidden = !on; $('mp-swap').disabled = n[1 - me.tm] >= size;
    $('mp-wait').textContent = on ? T('A match is going on in this room.') : Net.pub ? T(list.length < 2 ? 'Nobody else is here yet. The match starts by itself when someone comes in.' : 'The match starts by itself in a moment.') : isHost ? (list.length < 2 && fill ? T(ONLINE ? 'Bots fill the empty places, so you can start now. Send the link to bring friends in.' : 'Computer soldiers fill both teams. Start when you are ready.') : list.length < 2 ? T('You can start alone to look round the map. Send the link to bring friends in.') : over ? T('A side has too many players for this size: someone must switch, or pick a bigger match.') : T(!fill ? 'Everyone here goes in when you start.' : oneSide(list) ? 'You are all on one side: you will fight the bots together.' : 'There are people on both sides, so all bots fight the same. Easy and Hard are for when you are all on one side.')) : T('Waiting for {n} to start the match.', { n: nameOf(host) });
    $('mp-rule').hidden = !mode || on; $('mp-rule').textContent = mode ? T('Stand in a ring to take it. One of theirs in it holds you up. Each place your side holds scores a point every {n} seconds.', { n: TH.every }) : '';
    const mv = isHost && !on && !Net.pub && !fill ? evenOut(present()) : [], eb = $('mp-even'); if (!mv.length) evenOn = false; eb.hidden = !mv.length; eb.classList.toggle('sel', evenOn); eb.setAttribute('aria-pressed', String(evenOn));
    if (mv.length) $('mp-wait').textContent = evenOn ? T('When you start, these change sides: {n}.', { n: mv.map(nameOf).join(', ') }) : T('The last match was one-sided. You can even the sides before the next one.');
    const od = MAP === 'hamlet' ? [] : list.filter((r) => !r.me && others.get(r.uid).old); if (od.length) $('mp-wait').textContent = T('{n} has an older copy of this page and can\'t come to this map. Ask them to reload it.', { n: od.map((r) => r.n).join(', ') });
    const nh = mode ? list.filter((r) => !r.me && !others.get(r.uid).hv) : []; if (nh.length) $('mp-wait').textContent = T('{n} has an older copy of this page and can\'t join this kind of match. Ask them to reload it.', { n: nh.map((r) => r.n).join(', ') });
    if (!isHost && ho && ho.mp === '?') $('mp-wait').textContent = T('This match needs the newest version. Reload the page.');      // (the room went to a map this page has never heard of)
    $('mp-start').disabled = over && !evenOn;
  }
  const err = (t) => { $('mp-err').textContent = t || ''; }, note = (t) => { const e = $('mp-note'); if (e) { e.textContent = t ? T(t) : ''; e.hidden = !t; } };
  const drawRifle = () => { [['mp-r1', !scoped], ['mp-r2', scoped]].forEach(([id, on]) => { $(id).classList.toggle('sel', on); $(id).setAttribute('aria-pressed', String(on)); }); };
  const leaveRoom = () => { if (MP.state === 'over' || MP.state === 'match') UI.toTitle(); Net.leave(); round = null; size = clamp(parseInt(store('size'), 10) || TV.perTeam, 1, TV.perTeam); botsOn = !ONLINE || store('bots') !== '0'; note(''); MP.state = 'join'; lobby(); };
  /* THE OTHER MAP: the host's button. His entry says so (`mp`), every page in the room opens again on it, and each comes back by itself to the
     same room and side, with its old time of joining, so the host is still the host. `ironveil:mpback` (this tab only) carries that over, for three minutes. */
  let backT = 0;
  function reopen(map, o) { if (MP.leaving) return; MP.leaving = true; err(T('Loading the map...')); note('Loading the map...'); try { sessionStorage.setItem('ironveil:mpback', JSON.stringify(Object.assign({ t: Date.now() }, o))); } catch (e) {}
    const u = new URL(location.href); u.searchParams.set('map', map); u.hash = ONLINE ? 'mo-' + o.c : ''; location.replace(u.toString()); }
  function changeMap() { if (!Net.host() || going() || Net.pub || MP.leaving) return; Net.upd({ mp: tag(other) }); note('Loading the map...'); setTimeout(() => { if (Net.refs) reopen(other, { c: Net.code, j: Net.j, tm: me.tm }); }, 1000); }      // (a second, so the others have read it before his entry goes)
  function comeBack() { let r = null; try { r = JSON.parse(sessionStorage.getItem('ironveil:mpback')); sessionStorage.removeItem('ironveil:mpback'); } catch (e) {} if (!r || Date.now() - r.t > 180000 || !/^[a-z0-9]{1,8}$/.test(r.c)) return; $('mp-code').value = r.c; backT = performance.now() + 12000;
    ['pointerdown', 'keydown'].forEach((k) => addEventListener(k, () => MO.audio.init(), { once: true, capture: true })); join(false, r); }      // (nobody has clicked on this page yet, so the browser holds the sound back until they do)
  /* the host's Start (a Quick match room's starts by itself). With one side empty and two or more on the other, the newest of them goes over. */
  function start() {
    const kind = (o, more) => Object.assign(o, mode && !Net.pub ? { md: mode, lim: TH.goal } : null, more);
    if (!Net.host() || going()) return; for (const o of others.values()) o.rid = ''; const all = present(), ev = evenOn ? evenOut(all) : [];
    if (ev.length) { const a = all.filter((r) => (ev.indexOf(r.uid) >= 0 ? 1 - r.tm : r.tm) === 0).length; Net.setRound(kind({ id: newId(), st: 'play', t0: Math.round(Net.now()), sc: [0, 0], lim: goal(Math.max(a, all.length - a)), mv: ev.join() })); return; }
    if (botsOn && !Net.pub) { if (oneSide(all)) store('botlv', String(botLv)); Net.setRound(kind({ id: newId(), st: 'play', t0: Math.round(Net.now()), sc: [0, 0], lim: goal(size), bt: size, mv: '' }, oneSide(all) && botLv !== 1 ? { lv: botLv } : null)); return; }      // (nobody is moved over: friends on one side fight the computer's)
    const by = [0, 1].map((t) => all.filter((r) => r.tm === t)), many = by[0].length ? by[1].length ? null : by[0] : by[1], mv = many && many.length > 1 ? many.sort((a, b) => b.j - a.j)[0].uid : '', most = Math.max(by[0].length, by[1].length) - (mv ? 1 : 0);
    Net.setRound(kind({ id: newId(), st: 'play', t0: Math.round(Net.now()), sc: [0, 0], lim: goal(most), mv: mv }));
  }
  const quick = async () => { await Net.init(); let best = '', bn = -1; const n = await Promise.all([1, 2, 3, 4].map((i) => Net.count('pub-' + i))); n.forEach((c, i) => { if (c < TV.perTeam * 2 && c > bn) { bn = c; best = 'pub-' + (i + 1); } }); if (!best) throw new Error('Every room is full. Try again in a minute.'); await Net.join(best, true); };
  async function join(q, res) {
    if (MP.busy) return; q = q === true; const bad = private_($('mp-name').value); if (bad) { err(T(bad === 'phone' ? 'That looks like a phone number. To keep you safe, pick a nickname with fewer than 7 digits.' : 'That looks like an e-mail or web address. To keep you safe, pick a nickname instead.')); $('mp-name').focus(); return; }
    const nm = cleanName($('mp-name').value) || me.name, typed = String($('mp-code').value || '').toLowerCase().replace(/^mo-/, '').replace(/[^a-z0-9]/g, '').slice(0, 8); let code = typed || (ONLINE ? '' : 'solo');
    me.name = nm; store('name', nm); MP.busy = true; if (ONLINE) err(T('Connecting...')); $('mp-go').disabled = $('mp-quick').disabled = true;
    try { MO.audio.init(); MO.audio.setVolume(MO.settings.vol); MO.audio.play('ui_click'); } catch (e) {}
    try { if (q) await quick(); else { await Net.init(); if (!code) for (let i = 0; i < 6; i++) { code = String(Math.floor(1000 + Math.random() * 9000)); if (!await Net.count(code)) break; }      // (a new room: one with nobody in it)
        if (!await Net.join(code, false, res && res.c === code ? res : null)) { MP.busy = false; return; } }
      actT = performance.now(); MP.state = 'lobby'; MP.lk = ''; err(''); aloneNote = ONLINE && typed && !q && !res && !!Net.alone; note(aloneNote ? T('Nobody is in room {c} yet. If a friend gave you this code, check it with them.', { c: code }) : ''); lobby(); if (q) setTimeout(() => { if (MP.state === 'lobby' && Net.pub && going()) enter(); }, 600); }
    catch (e) { Net.leave(); err(T(e && e.message || String(e))); }
    MP.busy = false; $('mp-go').disabled = $('mp-quick').disabled = false;
  }
  function build() {
    const css = document.createElement('style'); css.textContent = `
#mp-lobby .card,#mp-over .card{width:min(640px,100%)}
#mp-lobby:has(#mp-room:not([hidden])) .card>p{display:none}@media (max-height:800px){#mp-lobby:has(#mp-room:not([hidden])) .card{padding-top:16px;padding-bottom:14px}#mp-lobby:has(#mp-room:not([hidden])) .mp-size{margin-bottom:8px}#mp-lobby:has(#mp-room:not([hidden])) .mp-code{margin:8px 0}}
/* the first card stands to one side, so the place you will fight in can be seen */
#mp-lobby:has(#mp-join:not([hidden])){background:rgba(5,7,9,.45)}
@media (min-width:1000px){#mp-lobby:has(#mp-join:not([hidden])){justify-content:flex-start;padding-left:clamp(28px,6vw,110px);background:linear-gradient(90deg,rgba(5,7,9,.72),rgba(5,7,9,.3) 55%,rgba(5,7,9,.05))}#mp-lobby:has(#mp-join:not([hidden])) .card{width:560px}}
.mp-in{font:inherit;font-family:var(--f-ui);font-size:16px;letter-spacing:.08em;color:var(--ink);background:rgba(232,227,214,.07);border:1px solid var(--line);padding:8px 10px;width:min(240px,52vw);text-transform:none}
.mp-in::placeholder{color:rgba(232,227,214,.35)}
#mp-err{min-height:1.4em;color:var(--brass-hot);margin:12px 0 0}#mp-err.off:empty{display:none}
.mp-code{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:2px 0 12px;font-family:var(--f-ui);font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim)}
.mp-code b{font-family:var(--f-num);font-weight:600;font-size:34px;line-height:1;letter-spacing:.12em;color:var(--brass-hot)}
.mp-code .btn,.mp-size .btn{min-height:34px;padding:0 14px;font-size:12px}
.mp-size{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:0 0 12px}.mp-size span{flex:1;min-width:150px;font-family:var(--f-ui);font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim)}.mp-size .btn{padding:0 12px;letter-spacing:.08em}.mp-gun{flex-wrap:nowrap}.mp-gun span{min-width:0}.mp-gun .btn{white-space:nowrap}.mp-size .btn:disabled{opacity:.35}.mp-size .btn.sel{background:var(--lit);color:#0c0d0e;text-shadow:none}
.mp-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mp-col{border-top:3px solid var(--faint);padding-top:8px;min-width:0}.mp-col.f{border-top-color:#8fc8ff}.mp-col.e{border-top-color:#ff8a70}
.mp-col h3{font-family:var(--f-ui);font-weight:600;font-size:16px;letter-spacing:.14em;text-transform:uppercase;margin:0 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-col.f h3{color:#a9d6ff}.mp-col.e h3{color:#ffab98}
.mp-r{display:flex;align-items:center;gap:10px;min-height:30px;padding:0 8px;margin-top:2px;background:rgba(232,227,214,.06);font-family:var(--f-text);font-weight:600;font-size:16px;letter-spacing:.03em}
.mp-r span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mp-r em{font-style:normal;font-family:var(--f-ui);font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);min-width:52px;text-align:right;font-variant-numeric:tabular-nums}
.mp-r.me{box-shadow:inset 3px 0 0 var(--brass)}.mp-r.open{color:rgba(232,227,214,.3);font-weight:500;background:none;border:1px dashed var(--line)}.mp-r.hd{background:none;min-height:22px}.mp-r.hd span,.mp-r.hd em{font-family:var(--f-ui);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);font-weight:500}
#mp-wait{margin:14px 0 0}
#mp-tip{margin:12px 0 0;padding-left:10px;border-left:3px solid var(--brass)}#mp-tip[hidden]{display:none}#mp-even.sel{box-shadow:inset 0 0 0 1px var(--brass);color:var(--brass-hot)}
#mp-oh{margin-bottom:4px}#mp-ol{font-family:var(--f-num);font-size:26px;letter-spacing:.06em;color:var(--ink)}
body.mp .h-obj b{white-space:nowrap}body.mp .h-alert,body.mp #h-status,body.mp #h-objs{display:none}
#mp-score{position:absolute;left:var(--gl);top:calc(var(--gt) + 30px);display:flex;align-items:baseline;gap:10px;font-family:var(--f-num);font-weight:600;font-size:26px;line-height:1;letter-spacing:.05em;font-variant-numeric:tabular-nums}
#mp-score b{font-weight:600}#mp-score .nr{text-decoration:underline 2px;text-underline-offset:5px}#mp-score .f,#mp-feed .f{color:#a9d6ff}#mp-score .e,#mp-feed .e{color:#ffab98}#mp-score i{font-style:normal;font-family:var(--f-ui);font-weight:500;font-size:12px;letter-spacing:.14em;color:var(--dim);border:1px solid var(--faint);padding:1px 5px}
body.mp .h-clock{top:calc(var(--gt) + 62px);color:var(--ink);opacity:1}
body.mp #hud.late .h-clock{color:var(--danger)}
#mp-feed{position:absolute;right:var(--gr);top:var(--gt);display:flex;flex-direction:column;align-items:flex-end;gap:3px}
#mp-feed div{background:var(--plate);padding:2px 9px;font-family:var(--f-text);font-weight:600;font-size:15px;letter-spacing:.03em;white-space:nowrap;text-shadow:none;animation:mpf .25s ease-out}
svg.rk{width:18px;height:18px;flex:none;vertical-align:-4px;fill:none;stroke:var(--brass);stroke-width:2.4;stroke-linejoin:miter}svg.rk .fill{fill:var(--brass);stroke:none}#mp-feed svg.rk{width:15px;height:15px;margin-right:5px;vertical-align:-3px}#mp-dk svg.rk{width:26px;height:26px;margin-right:10px}.rc-r svg.rk{width:24px;height:24px;margin-right:8px;vertical-align:-5px}.rk-t{font-family:var(--f-text);font-weight:500;font-size:13px;color:var(--dim);white-space:nowrap}@media (max-width:900px){.rk-t{display:none}}
#mp-feed i{font-style:normal;font-family:var(--f-ui);font-weight:500;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);margin:0 8px}
@keyframes mpf{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}
#mp-dead{position:absolute;left:50%;top:34%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .15s;padding:12px 20px;width:max-content;max-width:86vw;box-sizing:border-box;background:rgba(8,10,12,.78);border-top:2px solid var(--danger)}#mp-dead.on{opacity:1}
#mp-dead b{display:block;font-family:var(--f-stencil);font-weight:400;font-size:clamp(22px,3.2vw,34px);letter-spacing:.08em;text-transform:uppercase;color:var(--danger)}
#mp-dead span{display:block;margin-top:6px;font-family:var(--f-ui);font-weight:500;font-size:16px;letter-spacing:.2em;text-transform:uppercase}
#mp-dead em{display:block;margin-top:6px;font-style:normal;font-family:var(--f-text);font-weight:600;font-size:16px;color:var(--ink)}#mp-dead em:empty{display:none}#hud:has(#h-map.on) #mp-dead{opacity:0}
@media (orientation:portrait){body.mp.touch #intro{align-items:flex-start;padding:calc(var(--gt) + 192px) var(--gr) 0 var(--gl)}}
@media (max-height:460px){body.mp.touch #intro div{max-width:46vw}}@media (max-height:460px) and (max-width:700px) and (orientation:landscape){body.mp.touch #intro div{max-width:calc(96vw - var(--gl) - var(--gr) - 320px)}}
#hud:has(#mp-dead.on) .h-dmg{visibility:hidden}body.mp-day #compass{background:linear-gradient(90deg,transparent,rgba(9,11,13,.5) 25%,rgba(9,11,13,.5) 75%,transparent) top/100% 28px no-repeat}body.mp-day #mp-score i{color:var(--ink);background:var(--plate);text-shadow:none}
#mp-safe{position:absolute;left:50%;top:calc(var(--gt) + 64px);transform:translateX(-50%);font-family:var(--f-ui);font-weight:500;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#a9d6ff;opacity:0;transition:opacity .2s;white-space:nowrap}#mp-safe.on{opacity:1}
#mp-board{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,86vw);background:var(--solid);border:1px solid var(--line);padding:14px 16px 16px;display:none;text-shadow:none}#mp-board.on{display:block}
body.touch #mp-score{top:calc(var(--gt) + 28px);font-size:21px;gap:8px}body.touch.mp .h-clock{top:calc(var(--gt) + 66px)}body.touch #mp-feed{right:calc(var(--gr) + 154px);top:var(--gt)}body.touch #mp-feed div{font-size:13px}
#mp-prac{position:absolute;left:50%;top:calc(var(--gt) + 84px);transform:translateX(-50%);font-family:var(--f-ui);font-weight:500;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--brass-hot);white-space:nowrap;display:none}#mp-prac.on{display:block}
#mp-pl{display:none;position:absolute;left:calc(var(--gl) + 2px);top:calc(var(--gt) + 92px);gap:6px}#mp-pl.on{display:flex}body.mp.touch #mp-pl{left:calc(var(--gl) + 98px);top:calc(var(--gt) + 130px)}@media (min-width:600px) and (min-height:461px){body.mp.touch #mp-pl{left:calc(var(--gl) + 126px)}}@media (max-height:460px){body.mp.touch #mp-pl{top:calc(var(--gt) + 96px)}}#mp-pl span{position:relative;width:26px;height:26px;border:1.5px solid rgba(207,199,178,.7);background:rgba(9,11,13,.6);overflow:hidden;text-align:center}#mp-pl span.f{border-color:#8cc8ff}#mp-pl span.e{border-color:#ff9d86}#mp-pl span.in{box-shadow:0 0 0 2px var(--brass)}#mp-pl i{position:absolute;left:0;right:0;bottom:0}#mp-pl i.f{background:#2f6fb4}#mp-pl i.e{background:#b5432c}#mp-pl b{position:relative;font-family:var(--f-ui);font-weight:600;font-size:15px;line-height:23px;color:#fff;text-shadow:0 1px 2px #000}
.h-mark.f{color:#8cc8ff}.h-mark.f i{border-color:#8cc8ff;background:#2f6fb4}.h-mark.e{color:#ff9d86}.h-mark.e i{border-color:#ff9d86;background:#b5432c}
#mp-net{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 112px);transform:translateX(-50%);z-index:60;background:var(--solid);border:1px solid var(--line);color:var(--brass-hot);font-family:var(--f-ui);font-size:14px;letter-spacing:.08em;padding:7px 14px;white-space:nowrap;display:none}#mp-net.on{display:block}
#mp-note{color:var(--brass-hot);margin:0 0 10px}.mp-code[hidden],#mp-join .row[hidden]{display:none!important}.mp-quick[hidden]{display:none!important}.mp-quick{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;margin:12px 0 10px;font-family:var(--f-ui);font-size:13px;letter-spacing:.12em;color:var(--dim)}
body:has(#mp-board.on) #intro,body:not(.touch):has(#mp-board.on) #h-hint{opacity:0}body.touch:has(#mp-board.on) #touch .tb:not(#t-board):not(#t-pause){opacity:.15}body.touch:has(#mp-board.on) #t-board{border-color:var(--brass);color:var(--brass)}      /* (the button that shuts the table again stays in sight) */
@media (max-width:560px){.mp-teams{grid-template-columns:1fr}#mp-lobby .card>h2:has(~ #mp-room:not([hidden]))+p,#mp-lobby .mp-r.open~.mp-r.open{display:none}#mp-lobby .mp-r.open[data-n]::after{content:attr(data-n);margin-left:6px}
body.mp .h-clock,body.touch.mp .h-clock{left:calc(var(--gl) + 196px);right:auto;top:calc(var(--gt) + 28px);font-size:20px;text-align:left}
#mp-score,body.touch #mp-score{font-size:20px;gap:7px}#mp-feed,body.touch #mp-feed{right:var(--gr);top:calc(var(--gt) + 162px)}body.touch.mp #h-hint{top:calc(var(--gt) + 214px);left:var(--gl);transform:none;width:calc(100vw - 92px)}#mp-feed div{font-size:13px}#mp-feed div:nth-last-child(n+3){display:none}
#mp-prac{left:auto;right:var(--gr);transform:none;top:calc(var(--gt) + 112px);font-size:11px;letter-spacing:.08em}#mp-safe{left:auto;right:var(--gr);transform:none;top:calc(var(--gt) + 134px);letter-spacing:.12em}#mp-net{font-size:12px;top:calc(env(safe-area-inset-top) + 200px)}}
#mp-how{position:absolute;left:50%;top:calc(var(--gt) + 118px);transform:translateX(-50%);width:max-content;max-width:min(340px,80vw);margin:0;padding:10px 14px;background:rgba(8,10,12,.82);border-left:3px solid var(--brass);font-size:15px;line-height:22px;pointer-events:none;opacity:0;transition:opacity .3s}#mp-how.on{opacity:1}#mp-how div+div{margin-top:3px}@media (max-width:599px){#mp-how{top:calc(var(--gt) + 162px)}}@media (max-height:460px){body.touch #mp-feed{left:var(--gl);right:auto;top:calc(var(--gt) + 150px);align-items:flex-start}#mp-feed div:nth-last-child(n+4){display:none}body.touch.mp #h-hint{width:min(410px,48vw)}#mp-how{top:calc(var(--gt) + 56px);font-size:13px;line-height:17px;padding:6px 10px}}
#mp-lobby .card #mp-rule{display:block;margin:0 0 8px;font-size:14px;line-height:19px;color:var(--dim)}#mp-lobby .card #mp-rule[hidden]{display:none}
/* a short window (a 1366 x 768 laptop leaves about 625 inside a browser): one row for the empty places, so Start stays on the screen */
@media (min-height:461px) and (max-height:740px),(max-width:599px){#mp-lobby .mp-r.open~.mp-r.open{display:none}#mp-lobby .mp-r.open[data-n]::after{content:attr(data-n);margin-left:6px}}
@media (min-height:461px) and (max-height:740px) and (min-width:600px){#mp-lobby .card h2{font-size:26px;line-height:32px;margin-bottom:6px}#mp-lobby .card #mp-wait{margin-top:8px}#mp-lobby .t-btns{margin-top:10px}}
@media (max-height:460px){#mp-lobby .card #mp-rule{display:none}}
@media (max-height:460px) and (max-width:700px){.mp-gun span{display:none}}
@media (max-width:599px) and (min-height:600px){#mp-lobby .card h2{font-size:21px;line-height:26px;margin-bottom:6px}#mp-room .t-btns{position:sticky;bottom:-14px;margin:8px -4px -14px;padding:8px 4px 14px;background:#0b0d0f;z-index:1;gap:6px}#mp-room .t-btns .btn{font-size:12px;letter-spacing:.06em;padding:0 11px;min-height:40px}#mp-room .t-btns #mp-start{flex:1 1 auto}}
@media (max-height:460px){#mp-room{position:relative}.mp-gun{position:absolute;right:0;top:-36px;margin:0}.mp-gun span{letter-spacing:.06em;margin-right:4px;white-space:nowrap}#mp-lobby .mp-r.open~.mp-r.open{display:none}#mp-lobby .mp-r.open[data-n]::after{content:attr(data-n);margin-left:6px}#mp-lobby .card>p{display:none}#mp-lobby:has(#mp-room:not([hidden])) .mp-size{margin-bottom:3px}.mp-size .btn,.mp-code .btn{min-height:28px}#mp-lobby .card{padding-top:10px;padding-bottom:10px}#mp-lobby .t-btns .btn{min-height:36px}#mp-lobby .card h2{font-size:22px;line-height:28px;margin-bottom:6px}#mp-lobby:has(#mp-room:not([hidden])) .mp-code{margin:2px 0 4px}.mp-code b{font-size:26px}.mp-r{min-height:24px;font-size:14px}#mp-lobby .card #mp-wait{margin-top:6px;font-size:12px;line-height:16px}#mp-lobby .t-btns,#mp-over .t-btns{margin-top:8px}#mp-lobby .row{padding:6px 0}}
/* what you press is always on the screen: on a low window the buttons stay at the bottom while the rest scrolls under them */
@media (max-height:860px){#mp-room .t-btns{position:sticky;bottom:-20px;margin:8px -4px -20px;padding:8px 4px 16px;background:#0b0d0f;z-index:1;gap:6px}#mp-room .t-btns .btn{font-size:12px;letter-spacing:.05em;padding:0 9px;min-height:38px}}
@media (max-height:860px),(max-width:599px){#mp-room .t-btns{box-shadow:0 24px 0 #0b0d0f}}
@media (max-height:460px){#mp-room .t-btns{bottom:-10px;margin:4px -4px -10px;padding:4px 4px 8px}#mp-lobby #mp-room .t-btns .btn{min-height:34px;padding:0 9px}}
@media (max-height:299px),(max-width:329px){#mp-room .t-btns{position:static;box-shadow:none}}
/* fingers (24 December 2026): the room's choices were 28 to 34 px high. And what goes under the row of buttons fades instead of being cut through */
body.touch #mp-lobby #mp-room .mp-size .btn,body.touch #mp-lobby #mp-room .mp-code .btn{min-height:40px}body.touch #mp-lobby #mp-room .t-btns .btn{min-height:44px}
@media (max-height:460px){body.touch #mp-lobby #mp-room .mp-size .btn,body.touch #mp-lobby #mp-room .mp-code .btn{min-height:40px}body.touch #mp-lobby #mp-room .t-btns .btn{min-height:40px}body.touch #mp-lobby #mp-room .mp-size{margin-bottom:4px}
  body.touch #mp-lobby .card h2:has(~ #mp-room:not([hidden])){display:none}body.touch #mp-lobby #mp-room .mp-gun{top:0;margin:0}body.touch #mp-lobby #mp-room .mp-code{margin:0 0 4px}body.touch #mp-lobby #mp-room .mp-code .btn{letter-spacing:.02em;padding:0 10px}      /* (the room's own number stands where the game's name was: a row more for who is in it) */
  body.touch #mp-lobby #mp-room .t-btns{flex-wrap:nowrap;gap:4px}body.touch #mp-lobby #mp-room .t-btns .btn{flex:0 1 auto;font-size:11.5px;letter-spacing:0;padding:0 8px}}
@media (max-height:460px) and (max-width:700px){body.touch #mp-lobby #mp-room .mp-code{gap:8px}body.touch #mp-lobby #mp-room .mp-code>*{letter-spacing:0}body.touch #mp-lobby #mp-room .mp-code .btn{padding:0 7px;font-size:11.5px}body.touch #mp-lobby #mp-room .mp-code b{font-size:22px}}
@media (max-height:860px) and (min-height:300px) and (min-width:330px){#mp-room .t-btns::before{content:'';position:absolute;left:0;right:0;bottom:100%;height:20px;background:linear-gradient(rgba(11,13,15,0),#0b0d0f);pointer-events:none}}
@media (max-width:480px){#mp-bots span,#mp-room .mp-size:has(#mp-sz1) span{flex-basis:100%}#mp-bots .btn,#mp-room .mp-size:has(#mp-sz1) .btn{flex:1 1 auto;padding:0 6px}}
/* the tables: a name is shown whole, and the words of the rank give way first */
@media (min-width:800px){#mp-over .card{width:min(780px,100%)}#mp-board{width:min(760px,86vw)}}
@media (max-width:460px){#mp-over .mp-r,#mp-board .mp-r{gap:6px}#mp-over .mp-r:not(.hd) em,#mp-board .mp-r:not(.hd) em{min-width:44px}}
@media (max-height:460px){#mp-over .t-btns{position:sticky;bottom:-24px;margin:8px -4px -22px;padding:8px 4px 14px;background:#0b0d0f;box-shadow:0 24px 0 #0b0d0f;z-index:1}#mp-over .t-btns .btn{min-height:32px;height:32px;font-size:12px;padding:0 14px}#mp-over .card{padding-top:10px}#mp-over .card h2{float:left;font-size:21px;line-height:26px;margin:0 16px 0 0}#mp-over #mp-ol{font-size:17px;line-height:26px;margin:0 0 4px}#mp-over .mp-teams{clear:both;margin-top:4px}#mp-over .mp-r{min-height:21px;margin-top:1px}#mp-over .mp-r.hd{min-height:17px}#mp-over .mp-col h3{margin:0 0 2px;font-size:14px;line-height:18px}#mp-over .rc{margin-top:5px;padding-top:4px;font-size:13px;line-height:17px}#mp-over .rc-bar{margin:3px 0}#mp-over #mp-tip{margin:4px 0 0;font-size:13px;line-height:17px}}
#mp-over .mp-r:not(.hd) span,#mp-board .mp-r:not(.hd) span{flex:0 1 auto;margin-right:auto}.mp-r .rk-t{flex:0 1000 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
/* a wide screen: a name is whole in the lobby too, there is room for a rank beside it, and a rank there is still no room for goes (the badge says it) instead of being cut: its words drop to a second line that is not shown */
@media (min-width:1000px){#mp-lobby:has(#mp-room:not([hidden])) .card{width:min(800px,100%)}#mp-over .card{width:min(880px,100%)}#mp-board{width:min(860px,86vw)}
#mp-lobby .mp-r:not(.hd):not(.open) span{flex:0 1 auto;margin-right:auto}.mp-r .rk-t{flex:0 1000000 auto;display:flex;flex-wrap:wrap;height:18px;line-height:18px}.mp-r .rk-t::before{content:'';width:0;height:18px}}
@media (prefers-reduced-motion:reduce){#mp-feed div{animation:none}}`;
    document.head.appendChild(css); document.body.classList.add('mp'); document.body.classList.toggle('mp-day', MAPS[MAP].mood === 'day');
    const app = $('app'), h = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
    app.insertBefore(h(`<div class="screen card-wrap" id="mp-lobby"><div class="card">
      <h2>WWII Frontline: Crossroads</h2><p>Team Deathmatch or Strongpoints, from one against one to four against four. ${ONLINE ? 'Play against computer soldiers, with friends, or both.' : 'You and your squad against computer soldiers.'}</p>
      <div id="mp-join">
        <label class="row"><span>Your name</span><input class="mp-in" id="mp-name" maxlength="14" autocomplete="off" spellcheck="false" data-noi18n></label>
        <div class="mp-quick"><button class="btn go" id="mp-quick">Quick match</button><span>or play with friends:</span></div>
        <label class="row"${ONLINE ? '' : ' hidden'}><span>Room code</span><input class="mp-in" id="mp-code" maxlength="11" autocomplete="off" spellcheck="false" placeholder="Blank for a new room"></label>
        <p id="mp-err"${ONLINE ? '' : ' class="off"'} aria-live="polite" data-noi18n></p>
        <div class="t-btns"><button class="btn go" id="mp-go">${ONLINE ? 'Enter the room' : 'Set up a match'}</button><button class="btn" id="mp-set1">Settings</button><button class="btn" id="mp-ctl1">Controls</button><a class="btn" href="/e63334287a3deaa3/">Back</a></div>
        <div id="mp-rc" class="rc" data-noi18n></div>
      </div>
      <div id="mp-room" hidden>
        <p id="mp-note" aria-live="polite" data-noi18n hidden></p>
        <div class="mp-code"${ONLINE ? '' : ' hidden'}><span id="mp-code-k" data-noi18n></span><b id="mp-code-l" data-noi18n></b><button class="btn" id="mp-copy">Copy invite link</button></div>
        <div class="mp-size mp-moder"><span id="mp-mode-l" data-noi18n></span><button class="btn" id="mp-mode" data-noi18n></button></div><p id="mp-rule" data-noi18n hidden></p>
        <div class="mp-size mp-mapr"><span id="mp-map-l" data-noi18n></span><button class="btn" id="mp-map" data-noi18n></button></div>
        <div class="mp-size mp-bots" id="mp-bots"><span id="mp-bt-l" data-noi18n></span><button class="btn" id="mp-bt0" data-noi18n></button><button class="btn" id="mp-bt1" data-noi18n></button><button class="btn" id="mp-bt2" data-noi18n></button><button class="btn" id="mp-bt3" data-noi18n></button></div>
        <div class="mp-size"><span id="mp-size-l" data-noi18n></span><button class="btn" id="mp-sz1" data-noi18n>1v1</button><button class="btn" id="mp-sz2" data-noi18n>2v2</button><button class="btn" id="mp-sz3" data-noi18n>3v3</button><button class="btn" id="mp-sz4" data-noi18n>4v4</button></div>
        <div class="mp-size mp-gun"><span>Your rifle</span><button class="btn" id="mp-r1">M1</button><button class="btn" id="mp-r2">Scoped</button></div>
        <div class="mp-teams" data-noi18n><div id="mp-t0"></div><div id="mp-t1"></div></div>
        <p id="mp-wait" aria-live="polite" data-noi18n></p>
        <div class="t-btns"><button class="btn go" id="mp-start" data-noi18n>Start the match</button><button class="btn go" id="mp-fight" hidden>Join the fight</button><button class="btn" id="mp-even" aria-pressed="false" hidden>Even the sides</button><button class="btn" id="mp-swap">Switch sides</button><button class="btn" id="mp-set2">Settings</button><button class="btn" id="mp-ctl2">Controls</button><button class="btn" id="mp-leave">Leave</button></div>
      </div></div></div>`), $('boot'));
    app.insertBefore(h(`<div class="screen card-wrap" id="mp-over"><div class="card">
      <h2 id="mp-oh" data-noi18n></h2><p id="mp-ol" data-noi18n></p><div class="mp-teams" id="mp-ob" data-noi18n></div><div id="mp-rc2" class="rc" data-noi18n hidden></div><p id="mp-tip" data-noi18n hidden></p>
      <div class="t-btns"><button class="btn go" id="mp-again" hidden>Play again</button><button class="btn" id="mp-back">${ONLINE ? 'Back to the room' : 'Change the match'}</button></div></div></div>`), $('boot'));
    const hud = $('hud'); ['<div id="mp-score" data-no-ad-refresh></div>', '<div id="mp-prac"></div>', '<div id="mp-feed" aria-live="polite"></div>', '<div id="mp-dead"><b id="mp-dk"></b><em id="mp-dh"></em><span id="mp-dt"></span></div>', '<div id="mp-safe"></div>', '<div id="mp-how" role="status"></div>', '<div id="mp-board"><div class="mp-teams" id="mp-bb"></div></div>'].forEach((x) => { const e = h(x); e.setAttribute('data-noi18n', ''); hud.appendChild(e); });
    const nt = el('div', '', T('Connection lost. Reconnecting...')); nt.id = 'mp-net'; nt.setAttribute('data-noi18n', ''); nt.setAttribute('role', 'status'); app.appendChild(nt); addEventListener('pointerdown', (e) => { if (!MO.touch || MP.state !== 'match' || MP.menu) return; const r = $('mp-score').getBoundingClientRect(), p = 10; if (e.clientX < r.left - p || e.clientX > r.right + p || e.clientY < r.top - p || e.clientY > r.bottom + p) return; e.stopPropagation(); flip(); }, true);      // (the touch layer lies over the score, so the tap is caught before it; a second tap puts the table away)
    { const b = $('t-board'); if (b) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (MP.state === 'match' && !MP.menu) flip(); }); }
    $('mp-safe').textContent = T('Protected'); $('mp-name').value = me.name;
    document.querySelector('.mp-quick').hidden = !QUICK_MATCH;
    const m = /^#mo-([a-z0-9]{3,8})$/i.exec(location.hash); if (m && !ONLINE) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} err(T('Playing with friends is not open yet. You can play against computer soldiers now.')); MP.noInvite = true; }
    if (m && ONLINE) { $('mp-code').value = m[1].toLowerCase(); $('mp-go').textContent = 'Join the room'; document.querySelector('.mp-quick').hidden = true; }      // (a friend sent this link: his room, not a stranger's)
    const on = (id, fn) => $(id).addEventListener('click', fn), click = () => { if (MO.audio.ready) MO.audio.play('ui_click'); };
    on('mp-go', join); on('mp-quick', () => join(true)); $('mp-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); }); $('mp-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') join(); });
    ['mp-set1', 'mp-set2'].forEach((id) => on(id, () => $('b-settings').click())); ['mp-ctl1', 'mp-ctl2'].forEach((id) => on(id, () => $('b-controls').click()));
    on('mp-leave', () => { click(); leaveRoom(); });
    for (let i = 1; i <= TV.perTeam; i++) on('mp-sz' + i, () => { if (!Net.host() || size === i) return; click(); size = i; store('size', String(i)); MP.lk = ''; lobby(); });
    [['mp-r1', false], ['mp-r2', true]].forEach(([id, sc]) => on(id, () => { if (scoped === sc) return; click(); scoped = sc; store('rifle', sc ? 'scope' : 'm1'); drawRifle(); }));
    on('mp-swap', () => { click(); me.tm = 1 - me.tm; Net.upd({ tm: me.tm }); MP.lk = ''; lobby(); });
    $('mp-map').textContent = T('Change to: {m}', { m: T(MAPS[other].name) }); on('mp-map', () => { click(); changeMap(); });
    on('mp-mode', () => { if (!Net.host() || going() || Net.pub) return; click(); mode = mode ? '' : 'hold'; store('mode', mode || 'tdm'); MP.lk = ''; lobby(); });
    BT.forEach((id, i) => on(id, () => { if (!Net.host() || going()) return; click(); botsOn = i > 0; if (i && oneSide(present())) { botLv = i - 1; store('botlv', String(botLv)); } if (ONLINE) store('bots', botsOn ? '1' : '0'); MP.lk = ''; lobby(); }));
    on('mp-even', () => { click(); evenOn = !evenOn; MP.lk = ''; lobby(); });
    on('mp-copy', () => { const b = $('mp-copy'), done = (ok) => { b.textContent = T(ok ? 'Copied' : 'Copy failed'); setTimeout(() => { b.textContent = T('Copy invite link'); }, 1600); };
      try { navigator.clipboard.writeText(link()).then(() => done(true), () => done(false)); } catch (e) { done(false); } });
    on('mp-start', start);
    on('mp-fight', () => { if (round && round.st === 'play') enter(); });
    on('mp-back', () => { click(); UI.toTitle(); });
    on('mp-again', () => { click(); UI.toTitle(); if (!$('mp-start').disabled) start(); });      // (the others are carried in from their score tables, as with the room's own Start)
    addEventListener('pagehide', () => { Net.gone = true; try { if (Net.refs) Net.refs.me.remove(); } catch (e) {} }); addEventListener('pageshow', () => { if (Net.gone) { Net.gone = false; Net.back(); } });
    if (window.BackRoomLang && BackRoomLang.apply) { BackRoomLang.apply($('mp-lobby')); BackRoomLang.apply($('mp-over')); }
  }
  /* the language was changed: what this file wrote itself is written again */
  MP.relang = () => { MP.lk = ''; if (MP.noInvite && $('mp-err').textContent) err(T('Playing with friends is not open yet. You can play against computer soldiers now.')); $('mp-safe').textContent = T('Protected'); $('mp-map').textContent = T('Change to: {m}', { m: T(MAPS[other].name) }); if (lkB) lkB.forEach((b) => { b.textContent = T('Locker'); }); if (MP.state !== 'match') lobby(); };
  /* the Locker's button, before Settings, on both faces of the lobby (locker.js calls this when it is allowed, and when it no longer is) */
  let lkB = null; MP.lockerBtn = (may, fn) => { if (!lkB && may) lkB = ['mp-set1', 'mp-set2'].map((id, i) => { const b = el('button', 'btn', T('Locker')); b.id = 'mp-lk' + (i + 1); b.setAttribute('data-noi18n', ''); b.addEventListener('click', fn); $(id).before(b); return b; }); if (lkB) lkB.forEach((b) => { b.hidden = !may; }); };
  // for the tests
  MP._ = { botGotMe: botGotMe, protect: (v) => { protectT = v; }, map: MAP, others: others, bots: bots, sc: () => sc, round: () => round, corpses: corpses, SP: SP, NEAR: NEAR, at: spawnAt, endOf: endOf, newId: newId, enter: enter, TV: TV, GUN: GUN, mark: mark, markSize: markSize, tip: tip, setFalls: (f, t) => { falls = f; thrown = t; }, evenOut: evenOut, setLast: (l) => { last = l; }, dbg: () => ({ protectT: protectT, respawnT: respawnT, lastBy: lastBy }) };
})();
