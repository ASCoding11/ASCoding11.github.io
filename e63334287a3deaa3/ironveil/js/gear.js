/* WWII: Frontline: what the soldiers wear. The figure itself (bones, skin, limbs) is built in enemy.js (rig()); this file
   dresses it: the loadouts each side picks from, the soldier-only textures and materials, and the kit, every piece a
   part on one bone (or shared between two, see `bl`), merged per material with the rest of the figure.
   The look is a modern special-forces kit on a Second World War battlefield: a plate carrier or a chest rig with
   pouches, a radio and straps, a battle belt, pads at the knees and elbows, gloves, helmets in fabric covers with
   rails, night-vision mounts and headsets, and the face covered (a balaclava with goggles, a gas mask, a respirator,
   a plain hard face mask, or a scarf and glasses). The enemy wears grey and charcoal over a field-grey camouflage, our
   men tan and olive over a tan camouflage, with a round helmet and a big pack so they read apart by outline too. No
   markings beyond plain patches: no national, political or unit signs.
   Loadouts: MO.gear.KITS[kind] (kind as in enemy.js: 'r' rifleman, 's' sergeant, 'f' one of ours; the civilian, 'c',
   has none and is built as before). MO.gear.pick(kind) chooses one for a new figure: the enemy's turn by turn in a
   shuffled order, so neighbours are never the same; ours by the order they join the squad, so Hale always looks like
   Hale. MO.gear.force = { r: 2 } makes the next figure of that kind wear that loadout (tests).
   Winter (December 2026): on a mission whose mood has snow (sky.js; The Radio Mast, the Ardennes) every loadout is worn in
   its winter version, MO.gear.WINTER[kind][i] laid over MO.gear.KITS[kind][i] (MO.gear.kit does it, so the same man keeps
   his loadout and Hale is still Hale): the enemy in dirty snow overwhites (a smock to mid-thigh over white trousers, the
   hood down), white and grey helmet covers, grey kit and grey-white boots, a knit neck gaiter under the mask, white mittens
   with long cuffs and white tape on the rifles (enemy.js); one sergeant in a long grey greatcoat with a pile collar, the
   other in a pile cap with the flaps down;
   ours in olive smocks, white helmet covers or a knit cap, wool scarves wound twice, leather gloves and canvas leggings,
   so the two sides never look alike in the snow. Snow lies on everyone's helmet, shoulders and pack and is caked on boots
   and lower legs (frost() below: a value per point that the winter materials read). The winter kit has materials of its
   own (kit_snow_e, kit_olive_w, kit_nylon_w, kit_hard_w), made only on a winter mission, so other missions are untouched.
   MO.gear.season = 'winter' or 'summer' forces one (tests). */
(function () {
  'use strict';
  const MO = window.MO, PI = Math.PI, G = MO.gear = { force: null };
  const sm = (a, b, x) => { const t = MO.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---- textures: three more families for tex.js's baker (MO.FAM), baked the first time a soldier is built.
     camo: blotches from warped noise in four colours, a ripstop grid, sun-fading and mud; its colours are the texture's
     own (tint 0), so the vertex colour only shades it. cordura: the nylon of the vest, pouches, straps and covers, a
     basket weave, mottled and soiled, in plain grey that the vertex colour tints. */
  const v3 = (hex, k) => { const c = MO.lin(hex, k); return 'vec3(' + c.r.toFixed(5) + ', ' + c.g.toFixed(5) + ', ' + c.b.toFixed(5) + ')'; };
  const camo = (c0, c1, c2, c3) => `
      vec2 w = uv + 0.03 * vec2(fbm(uv, vec2(9.0), 3) - 0.5, fbm(uv + 0.31, vec2(9.0), 3) - 0.5);
      float n1 = fbm(w, vec2(6.0), 4), n2 = fbm(w + 0.57, vec2(9.0), 4), n3 = fbm(w + 0.19, vec2(14.0), 3);
      float b1 = smoothstep(0.5, 0.53, n1), b2 = smoothstep(0.55, 0.58, n2) * (1.0 - 0.6 * b1), b3 = smoothstep(0.6, 0.625, n3);
      vec3 c = mix(mix(mix(${c0}, ${c1}, b1), ${c2}, b2), ${c3}, b3);
      vec2 g = abs(fract(uv * 110.0) - 0.5); float rip = smoothstep(0.43, 0.5, max(g.x, g.y));
      float fine = pn(uv * 512.0, vec2(512.0)), fade = fbm(uv + 0.6, vec2(9.0), 3), dirt = smoothstep(0.52, 0.8, fbm(uv + 0.77, vec2(3.0), 5));
      c *= (0.88 + 0.24 * fade) * (0.93 + 0.12 * fine) * (1.0 - 0.07 * rip);
      c = mix(c, c * vec3(0.84, 0.75, 0.6), dirt * 0.75);
      s.tint = 0.0; s.alb = c; s.r = 0.9 - 0.06 * dirt; s.h = 0.5 + 0.05 * rip + 0.08 * fine + 0.06 * (b1 - b3); s.ao = 1.0 - 0.05 * rip;`;
  Object.assign(MO.FAM, {
    camo_e: { tile: 1.2, bump: 0.6, src: camo(v3(0x555a48, 0.62), v3(0x454a3a, 0.62), v3(0x60644f, 0.62), v3(0x2e312a, 0.62)) },      // field grey (as dark as the old wool: 0x575c4c), a darker grey-green, a paler grey, charcoal
    camo_f: { tile: 1.2, bump: 0.6, src: camo(v3(0x5d5a43, 0.62), v3(0x4a4b33, 0.62), v3(0x433b2c, 0.62), v3(0x2e3027, 0.62)) },      // khaki, olive, brown, dark olive: kept muted and green (a warmer tan turns mustard in the dawn sun)
    cordura: { tile: 0.6, bump: 0.6, src: `
      vec2 q = uv * 180.0, f = fract(q) - 0.5; float over = mod(floor(q.x) + floor(q.y), 2.0), wv = mix(1.0 - 4.0 * f.x * f.x, 1.0 - 4.0 * f.y * f.y, over);
      float n = fbm(uv, vec2(6.0), 4), f2 = fbm(uv + 0.4, vec2(23.0), 3), soil = smoothstep(0.55, 0.85, fbm(uv + 0.13, vec2(4.0), 5));
      vec3 c = vec3(0.62) * (0.93 + 0.07 * wv) * (0.86 + 0.28 * n) * (0.94 + 0.12 * f2);
      s.tint = 1.0; s.alb = mix(c, c * vec3(0.8, 0.72, 0.58), soil * 0.8); s.r = 0.72 + 0.1 * (1.0 - wv) + 0.08 * soil; s.h = 0.5 + 0.12 * wv + 0.12 * n; s.ao = 0.94 + 0.06 * wv;` },
    /* winter. snow_e: the enemy's overwhites, an off-white cotton gone grey with wear: a sparse pattern of pale grey blotches
       and thin grey-brown twigs (lines along the noise, broken up), as snow camouflage has, a ripstop grid, and soiled:
       grime, soot smears and wet grey stains. olive_w: ours, a plain olive windproof smock: a fine twill, faded in patches,
       dirty and damp. Both, like the camouflage, are their own colour (tint 0): the vertex colour only shades them. */
    snow_e: { tile: 1.2, bump: 0.5, src: `
      vec2 w = uv + 0.035 * vec2(fbm(uv, vec2(7.0), 3) - 0.5, fbm(uv + 0.31, vec2(7.0), 3) - 0.5);
      float n1 = fbm(w, vec2(5.0), 4), n2 = fbm(w + 0.57, vec2(9.0), 4), n3 = fbm(w + 0.19, vec2(16.0), 3);
      float b1 = smoothstep(0.575, 0.605, n1), tw = (1.0 - smoothstep(0.012, 0.03, abs(n2 - 0.6))) * smoothstep(0.42, 0.58, n3);
      vec3 c = mix(mix(${v3(0xadaea7, 0.62)}, ${v3(0x878a84, 0.62)}, b1 * 0.85), ${v3(0x67645b, 0.62)}, tw * 0.75);
      vec2 g = abs(fract(uv * 110.0) - 0.5); float rip = smoothstep(0.43, 0.5, max(g.x, g.y));
      float fine = pn(uv * 512.0, vec2(512.0)), fade = fbm(uv + 0.6, vec2(9.0), 3), dirt = smoothstep(0.46, 0.78, fbm(uv + 0.77, vec2(3.0), 5)), grime = smoothstep(0.42, 0.72, fbm(uv + 0.13, vec2(2.0), 4));
      float soot = smoothstep(0.62, 0.82, fbm(uv + 0.23, vec2(6.0), 4)), wet = smoothstep(0.56, 0.74, fbm(uv + 0.41, vec2(4.0), 4));
      c *= (0.84 + 0.24 * fade) * (0.92 + 0.14 * fine) * (1.0 - 0.07 * rip) * (1.0 - 0.3 * grime);
      c = mix(c, c * vec3(0.6, 0.54, 0.44), dirt * 0.85); c = mix(c, c * vec3(0.45, 0.45, 0.47), soot * 0.5); c = mix(c, c * vec3(0.76, 0.78, 0.83), wet * 0.65);
      s.tint = 0.0; s.alb = c; s.r = 0.92 - 0.06 * dirt - 0.1 * wet; s.h = 0.5 + 0.05 * rip + 0.08 * fine + 0.03 * b1 - 0.03 * tw; s.ao = 1.0 - 0.05 * rip;` },
    olive_w: { tile: 1.2, bump: 0.5, src: `
      vec2 q = uv * 230.0; float tw = fract((q.x + q.y) * 0.5), rib = smoothstep(0.15, 0.5, tw) * (1.0 - smoothstep(0.65, 0.95, tw));      // the twill's diagonal ribs
      float n1 = fbm(uv, vec2(4.0), 4), n2 = fbm(uv + 0.4, vec2(13.0), 3), fine = pn(uv * 512.0, vec2(512.0)), fade = smoothstep(0.45, 0.75, fbm(uv + 0.6, vec2(5.0), 4));
      vec3 c = mix(${v3(0x4e4d34, 0.62)}, ${v3(0x43442e, 0.62)}, n1) * (0.9 + 0.12 * n2) * (0.94 + 0.1 * fine) * (0.95 + 0.07 * rib);
      c = mix(c, ${v3(0x66634a, 0.62)}, fade * 0.45);
      float dirt = smoothstep(0.52, 0.8, fbm(uv + 0.77, vec2(3.0), 5)), wet = smoothstep(0.58, 0.76, fbm(uv + 0.41, vec2(4.0), 4));
      c = mix(c, c * vec3(0.78, 0.72, 0.62), dirt * 0.7); c *= 1.0 - 0.3 * wet;
      s.tint = 0.0; s.alb = c; s.r = 0.88 - 0.06 * dirt - 0.12 * wet; s.h = 0.5 + 0.06 * rib + 0.06 * fine; s.ao = 0.97 + 0.03 * rib;` }
  });

  /* ---- materials (made the first time a soldier is built, behind the loading screen). kit_hard is tex.js's leather
     family in white, so boots, gloves' palms, pads, masks, goggle frames, headsets, radios and buckles all take their
     colour from the vertex colour in one material; kit_lens is glossy and has no texture (goggles, glasses, eyepieces).
     The winter kit has its own four (below), the same but for the cloth, each reading how much snow lies on each point
     (aSnow, from frost()) and laying it over what is there: the world's snow colour, a crust of grain that sticks to the
     cloth (it comes from the texture's own coordinates, in metres, so it does not swim as the limbs move), matte. Only
     a winter mission makes them, so every other mission draws exactly what it drew before. */
  const FROST = (tile) => ({ key: 'figsnow', uniforms: { uSnT: { value: tile } }, vpars: 'attribute float aSnow; varying float vSnowF;', vmain: 'vSnowF = aSnow;',
    fpars: 'varying float vSnowF; uniform float uSnT;', fnormal: `
  if (vSnowF > 0.004) { vec2 su = vMapUv * uSnT; float sg = vn2(su * 31.0) * 0.55 + vn2(su * 83.0 + 7.0) * 0.45, sn = smoothstep(0.2, 0.6, vSnowF + (sg - 0.5) * 0.55);
    diffuseColor.rgb = mix(diffuseColor.rgb, uSnowC * (1.2 + 0.4 * (sg - 0.5)), sn); roughnessFactor = mix(roughnessFactor, 0.8 + 0.12 * sg, sn); metalnessFactor *= 1.0 - sn;
    normal = normalize(mix(normal, nonPerturbedNormal, sn * 0.65)); }
` });
  const made = {};
  G.mats = () => {
    const W = G.winter(); if (made[W]) return; made[W] = true;
    const mk = (name, fam, o) => { const t = MO.bake(fam), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm,
      color: new THREE.Color(1, 1, 1), roughness: o.r || 1, metalness: 1, vertexColors: true });
      MO.patchStd(m, Object.assign({ wet: o.wet, macro: o.macro }, o.fr ? FROST(o.fr) : {})); MO.addMat(name, m, {}); };
    if (W) { mk('kit_snow_e', 'snow_e', { wet: 0.3, macro: 0.2, fr: 1.2 }); mk('kit_olive_w', 'olive_w', { wet: 0.4, macro: 0.2, fr: 1.2 });
      mk('kit_nylon_w', 'cordura', { wet: 0.45, macro: 0.15, fr: 0.6 }); mk('kit_hard_w', 'leather', { r: 1.12, wet: 0.5, macro: 0.1, fr: 0.25 }); }
    else { mk('kit_camo_e', 'camo_e', { wet: 0.4, macro: 0.2 }); mk('kit_camo_f', 'camo_f', { wet: 0.4, macro: 0.2 });
      mk('kit_nylon', 'cordura', { wet: 0.45, macro: 0.15 }); mk('kit_hard', 'leather', { r: 1.12, wet: 0.5, macro: 0.1 }); }
    if (made.lens) return; made.lens = true;
    const L = new THREE.MeshStandardMaterial({ color: new THREE.Color(1, 1, 1), roughness: 0.08, metalness: 0.75, vertexColors: true, envMapIntensity: 2.0 });
    MO.patchStd(L, { wet: 0, macro: 0, key: 'lens' }); MO.addMat('kit_lens', L, {});
  };
  G.SNOWY = { kit_snow_e: 1, kit_olive_w: 1, kit_nylon_w: 1, kit_hard_w: 1 };      // the materials that read aSnow
  const CAMO = { e: 'kit_camo_e', f: 'kit_camo_f' }, WCAMO = { e: 'kit_snow_e', f: 'kit_olive_w' }, NY = 'kit_nylon', HD = 'kit_hard', LN = 'kit_lens', ST = 'steel_dark';
  G.uniform = (K) => (typeof K === 'string' ? CAMO[K] : (K.winter ? WCAMO : CAMO)[K.side]);      // the cloth: a side ('e', 'f'), or a loadout (its season too)
  /* the season: a mission whose mood has snow dresses everyone in winter kit (see the top of this file) */
  G.season = null;
  G.winter = () => (G.season ? G.season === 'winter' : !!(MO.mood && MO.mood.snow));
  G.tag = () => (G.winter() ? 'w' : '');
  /* a colour for a part: sRGB hex in, the vertex colour that gives it on that material out (each texture's own grey is
     taken out: nylon and the hard family are about 0.55 and 0.5, the lens has none) */
  const BASE = { kit_nylon: 0.55, kit_hard: 0.5, kit_lens: 1, kit_nylon_w: 0.55, kit_hard_w: 0.5 };
  const col = (mat, hex, k) => { const c = MO.lin(hex), f = (k || 1) / (BASE[mat] || 1); return [c.r * f, c.g * f, c.b * f]; };
  G.col = col;

  /* ---- loadouts. side: 'e' the enemy, 'f' ours. helm: hc (high cut, ears free, rails), fc (full cut, round, over the
     ears), flare (the old flared shape in a cover), cap (soft patrol cap), boonie (wide soft brim). nvg: 4 or 2 tubes,
     flipped up; mount: the mount alone. face: bala (balaclava), gas (full gas mask), resp (half-mask respirator), mask
     (plain hard face mask), scarf (pulled over nose and mouth, the eyes and brow bare; paint: in camouflage paint). eyes:
     goggles or glasses; up: goggles pushed up on the helmet as well. vest: plate (plate carrier), heavy (plate carrier with shoulder plates, collar and
     groin flap), rig (chest rig). back: hyd (hydration carrier), pack (assault pack), radio (radio with a whip aerial).
     belt: battle (padded, with pouches), light. Colours are sRGB hex: gear (nylon), hard (polymer, boots), cover (the
     helmet's), bala (balaclava or scarf), lens. mic: a boom microphone; knee, elbow: pads; holster: on the right thigh. */
  G.KITS = {
    r: [
      { side: 'e', helm: 'hc', nvg: 4, face: 'bala', eyes: 'goggles', vest: 'plate', back: 'hyd', belt: 'battle', holster: 1, knee: 1, elbow: 1, mic: 1,
        gear: 0x3a3c36, hard: 0x222326, cover: 0x40433b, bala: 0x1d1e1c, lens: 0x5a697e, boot: 0x1d1d1d },
      { side: 'e', helm: 'flare', face: 'gas', vest: 'rig', back: 'pack', belt: 'light', knee: 1,
        gear: 0x50534a, hard: 0x232422, cover: 0x575b4f, bala: 0x2c2e2b, lens: 0xa8742c, boot: 0x242322 },
      { side: 'e', helm: 'hc', face: 'mask', vest: 'heavy', back: 'none', belt: 'battle', holster: 1, knee: 1, elbow: 1, mic: 1,
        gear: 0x2d2e2b, hard: 0x3b3d3a, cover: 0x33352f, bala: 0x1b1c1a, lens: 0x3a4250, boot: 0x1b1b1b },
      { side: 'e', helm: 'fc', face: 'resp', eyes: 'goggles', vest: 'plate', back: 'hyd', belt: 'light', knee: 1,
        gear: 0x4b4e46, hard: 0x2a2b29, cover: 0x4e5348, bala: 0x262826, lens: 0xa0602a, boot: 0x202020 }
    ],
    s: [
      { side: 'e', helm: 'cap', face: 'scarf', eyes: 'glasses', vest: 'rig', back: 'radio', belt: 'battle', holster: 1, mic: 1,
        gear: 0x3c3e38, hard: 0x262725, cover: 0x3a3d35, bala: 0x2e302c, lens: 0x4a5a6c, boot: 0x1e1e1e, paint: 1 },
      { side: 'e', helm: 'hc', nvg: 2, face: 'bala', eyes: 'goggles', vest: 'heavy', back: 'radio', belt: 'battle', knee: 1, elbow: 1, mic: 1,
        gear: 0x32342f, hard: 0x252628, cover: 0x393c34, bala: 0x1c1d1b, lens: 0x56687e, boot: 0x1c1c1c }
    ],
    f: [
      { side: 'f', helm: 'fc', mount: 1, face: 'scarf', eyes: 'glasses', up: 1, vest: 'plate', back: 'pack', belt: 'battle', knee: 1, mic: 1,
        gear: 0x544b3a, hard: 0x40372a, cover: 0x585140, bala: 0x4a4934, lens: 0x7a5a32, boot: 0x372c22, paint: 1 },
      { side: 'f', helm: 'fc', face: 'scarf', eyes: 'goggles', vest: 'rig', back: 'pack', belt: 'battle', elbow: 1, knee: 1,
        gear: 0x474b36, hard: 0x3b3428, cover: 0x484b32, bala: 0x504b3a, lens: 0x5c6c4a, boot: 0x342a21, paint: 1 },
      { side: 'f', helm: 'boonie', face: 'scarf', eyes: 'glasses', vest: 'plate', back: 'radio', belt: 'light', knee: 1, mic: 1,
        gear: 0x4f4c37, hard: 0x3c3429, cover: 0x504f37, bala: 0x55503e, lens: 0x4c5a6a, boot: 0x342a21, paint: 1 }
    ]
  };
  /* which loadout the next figure of this kind wears: see the top of this file */
  const order = {};
  /* G.next: WWII Frontline: Warzone: the next figure made wears this kit (an outfit from the Locker, looks-mp.js: its number + 100) */
  G.next = 0;
  G.pick = (kind) => {
    if (G.next) { const n = G.next; G.next = 0; if (G.outfit(kind, n)) return n; }
    const L = G.KITS[kind]; if (!L) return 0;
    if (G.force && G.force[kind] !== undefined) return G.force[kind] % L.length;
    if (kind === 'f') return (MO.squad && MO.squad.list ? MO.squad.list.length : 0) % L.length;
    let o = order[kind]; if (!o || !o.q.length) { const q = L.map((x, i) => i); for (let i = q.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = q[i]; q[i] = q[j]; q[j] = t; }
      if (o && q[q.length - 1] === o.last && q.length > 1) { const t = q[0]; q[0] = q[q.length - 1]; q[q.length - 1] = t; }      // (never the same twice running across a reshuffle)
      o = order[kind] = { q: q, last: o ? o.last : -1 }; }
    o.last = o.q.pop(); return o.last;
  };
  /* ---- the winter version of each loadout, laid over it (same order). Besides the colours: smock, the overwhite or olive
     smock's hem (metres from the ground), coat, the greatcoat's hem instead (collar: its pile collar); hood: the smock's
     hood, down; gaiter: a knit neck gaiter under a mask; glove: the gloves' colour, mitt: wool mittens (else leather
     gloves), cuff: the knit gauntlet's colour (the glove's colour if none); legging: canvas leggings over the boots;
     cover2: the helmet cover's second colour, in blotches; pad: the knee and elbow pads'; tone: how much darker his cloth is
     (the greatcoat is grey, not white); helm 'pile' (a pile cap with the ear flaps down) and 'watch' (a knit cap). The enemy
     reads as white and grey (most in grey-white rubber winter boots), ours as olive under white helmets, from every side. */
  G.WINTER = {
    r: [
      { cover: 0xa2a39d, cover2: 0x7b7e79, gear: 0x6c6f69, hard: 0x2f3130, pad: 0x8a8c86, bala: 0x2e2f2d, boot: 0x7a7a75, glove: 0x9d9e98, mitt: 1, gaiter: 0x7d7f7a, holster: 0, smock: 0.76, hood: 1 },
      { cover: 0xa9aaa4, gear: 0x60635d, hard: 0x232422, pad: 0x7d7f7a, bala: 0x484a47, boot: 0x6e6e6a, glove: 0x8f918b, mitt: 1, gaiter: 0x969893, smock: 0.74, hood: 1 },
      { cover: 0x7e817c, cover2: 0xa6a7a1, gear: 0x4f524d, hard: 0x393b38, pad: 0x6a6c67, bala: 0x2a2b2a, boot: 0x4a4946, glove: 0x9a9b95, mitt: 1, gaiter: 0x666863, holster: 0, smock: 0.78, hood: 1 },
      { cover: 0xa7a8a2, cover2: 0x868984, gear: 0x777a74, hard: 0x2e2f2e, pad: 0x8f918b, bala: 0x4a4c49, boot: 0x83837e, glove: 0xa3a49e, mitt: 1, gaiter: 0x9b9d97, smock: 0.76, hood: 1 }
    ],
    s: [
      { helm: 'pile', cover: 0x9a9b95, cover2: 0x5f5a52, gear: 0x666962, bala: 0xa19f97, paint: 0, mic: 0, holster: 0, boot: 0x75756f, glove: 0x8c8e88, mitt: 1, smock: 0.74, hood: 1 },
      { coat: 0.5, tone: 0.74, collar: 0x6a655d, vest: 'rig', cover: 0xa4a5a0, cover2: 0x7f827d, gear: 0x62655f, bala: 0x30312f, boot: 0x45433f, glove: 0x9d9e98, mitt: 1, knee: 0, elbow: 0 }
    ],
    f: [
      { cover: 0xb3b4ac, gear: 0x55553d, pad: 0x4f4d3a, bala: 0x6a6955, paint: 0, glove: 0x4a3a2a, cuff: 0x55543d, legging: 0x5f5d45, smock: 0.78, hood: 1 },
      { cover: 0xb9bab2, cover2: 0x9c9d95, gear: 0x4c4e38, pad: 0x4a4936, bala: 0x5d5c4c, paint: 0, glove: 0x3f3226, cuff: 0x4c4b36, legging: 0x5a5841, smock: 0.78, hood: 1 },
      { helm: 'watch', cover: 0x4e4d3c, gear: 0x524f3a, pad: 0x4d4b38, bala: 0x6f6c58, paint: 0, glove: 0x4a3a2a, cuff: 0x52513a, legging: 0x5d5b43, smock: 0.78, hood: 1 }
    ]
  };
  const wk = {};
  G.outfit = (kind, i) => (i >= 100 && MO.looks && MO.looks.outKit ? MO.looks.outKit(kind, i) : null);
  G.kit = (kind, i) => { const L = G.KITS[kind]; if (!L) return null; const o = G.outfit(kind, i); if (o) return o; i %= L.length; if (!G.winter()) return L[i];
    return wk[kind + i] || (wk[kind + i] = Object.assign({}, L[i], G.WINTER[kind][i], { winter: 1 })); };

  /* ---- shapes */
  /* an elliptical band about the vertical through (cx, cz): from angle a0 to a1 (0 is the front, +z; a quarter turn is
     the figure's left, +x), its inside on the ellipse rx by rz (each may be [at the bottom, at the top] to taper), from y0
     to y1 (numbers, or functions of the angle for a shaped edge), t thick, n segments. Faces out, top, bottom and both
     ends; the inside is left open (it lies on the body). Belts, cummerbunds, plates, straps round a limb, goggle frames. */
  function shell(o) {
    const n = o.n || 10, a0 = o.a0 === undefined ? -PI : o.a0, a1 = o.a1 === undefined ? PI : o.a1, full = a1 - a0 > 6.28, t = o.t || 0.01, cx = o.cx || 0, cz = o.cz || 0;
    const RX = o.rx.length ? o.rx : [o.rx, o.rx], RZ = o.rz.length ? o.rz : [o.rz, o.rz], Y0 = typeof o.y0 === 'function' ? o.y0 : () => o.y0, Y1 = typeof o.y1 === 'function' ? o.y1 : () => o.y1;
    const P = [], N = [], pt = (a, v, out) => { const s = Math.sin(a), c = Math.cos(a), d = out ? t : 0; return [cx + s * (MO.lerp(RX[0], RX[1], v) + d), MO.lerp(Y0(a), Y1(a), v), cz + c * (MO.lerp(RZ[0], RZ[1], v) + d)]; };
    const nrm = (a, v) => { const s = Math.sin(a), c = Math.cos(a), rx = MO.lerp(RX[0], RX[1], v) + t, rz = MO.lerp(RZ[0], RZ[1], v) + t, h = Y1(a) - Y0(a) || 1e-3;
      const ta = [c * rx, 0, -s * rz], tv = [s * (RX[1] - RX[0]), h, c * (RZ[1] - RZ[0])], q = [ta[1] * tv[2] - ta[2] * tv[1], ta[2] * tv[0] - ta[0] * tv[2], ta[0] * tv[1] - ta[1] * tv[0]];
      const l = Math.hypot(q[0], q[1], q[2]) || 1, k = q[0] * s + q[2] * c < 0 ? -1 / l : 1 / l; return [q[0] * k, q[1] * k, q[2] * k]; };
    const tri = (A, B, C, nA, nB, nC, out) => {      // wound to face `out` (a direction), or the given normals' way
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const want = out || nA, flip = g[0] * want[0] + g[1] * want[1] + g[2] * want[2] < 0, gl = Math.hypot(g[0], g[1], g[2]) || 1, fn = [g[0] / gl * (flip ? -1 : 1), g[1] / gl * (flip ? -1 : 1), g[2] / gl * (flip ? -1 : 1)];
      const L = flip ? [A, C, B] : [A, B, C], NL = out ? [fn, fn, fn] : flip ? [nA, nC, nB] : [nA, nB, nC];
      for (let k = 0; k < 3; k++) { P.push(L[k][0], L[k][1], L[k][2]); N.push(NL[k][0], NL[k][1], NL[k][2]); } };
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
      const A0 = pt(a, 0, 1), A1 = pt(a, 1, 1), B0 = pt(b, 0, 1), B1 = pt(b, 1, 1), nA0 = nrm(a, 0), nA1 = nrm(a, 1), nB0 = nrm(b, 0), nB1 = nrm(b, 1);
      tri(A0, B0, B1, nA0, nB0, nB1); tri(A0, B1, A1, nA0, nB1, nA1);
      const a0i = pt(a, 0, 0), a1i = pt(a, 1, 0), b0i = pt(b, 0, 0), b1i = pt(b, 1, 0), up = [0, 1, 0], dn = [0, -1, 0];
      tri(a1i, b1i, B1, null, null, null, up); tri(a1i, B1, A1, null, null, null, up); tri(a0i, B0, b0i, null, null, null, dn); tri(a0i, A0, B0, null, null, null, dn); }
    if (!full) for (const [a, sg] of [[a0, -1], [a1, 1]]) { const s = Math.sin(a), c = Math.cos(a), d = [sg * c, 0, -sg * s], i0 = pt(a, 0, 0), i1 = pt(a, 1, 0), o0 = pt(a, 0, 1), o1 = pt(a, 1, 1);
      tri(i0, o0, o1, null, null, null, d); tri(i0, o1, i1, null, null, null, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
  }
  /* a dome: the top of an ellipsoid (half-widths rx, ry, rz about its centre) whose edge is edge(a) metres above the centre
     all round (a: the angle round, 0 at the front); with `lip`, a smaller inside and a rim, so its edge has thickness.
     Normals are the ellipsoid's own, so it shades as one smooth shell. Helmets, caps. */
  function dome(rx, ry, rz, edge, seg, rings, lip) {
    const P = [], N = [], I = [], row = seg + 1;
    const add = (sc, inside) => { const base = P.length / 3;
      for (let k = 0; k <= rings; k++) for (let i = 0; i <= seg; i++) { const a = -PI + 2 * PI * i / seg, te = Math.acos(MO.clamp(edge(a) / ry, -0.98, 0.98)), th = te * k / rings;
        const x = Math.sin(th) * Math.sin(a) * rx * sc, y = Math.cos(th) * ry * sc, z = Math.sin(th) * Math.cos(a) * rz * sc; P.push(x, y, z);
        const nx = x / (rx * rx), ny = y / (ry * ry), nz = z / (rz * rz), l = Math.hypot(nx, ny, nz) * (inside ? -1 : 1); N.push(nx / l, ny / l, nz / l); }
      for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { const a = base + k * row + i, b = a + 1, c = a + row, d = c + 1; if (inside) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); } };
    add(1, false);
    if (lip) { add(lip, true); const o = rings * row, inn = P.length / 3 - row; for (let i = 0; i < seg; i++) { const base = P.length / 3;
      for (const j of [o + i, o + i + 1, inn + i + 1, inn + i]) P.push(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]);
      const ax = P[(o + i) * 3], az = P[(o + i) * 3 + 2], l = Math.hypot(ax, az) || 1; for (let k = 0; k < 4; k++) N.push(ax / l * 0.3, -0.95, az / l * 0.3); I.push(base, base + 2, base + 1, base, base + 3, base + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  /* part of a sphere (three's own angles: phi round the vertical from -x, the front is phi = PI / 2; theta down from the
     top), scaled: pads, masks, the scarf over the face */
  const cap = (n, m, phi0, phiL, th0, thL) => new THREE.SphereGeometry(1, n, m, phi0, phiL, th0, thL);
  /* a part's colour in blotches: each point between its own colour and c2 by value noise on where it stands (sc: blotches a
     metre; th: how much is c2). A helmet cover in two colours, pile, knit. */
  const mottle = (q, c2, sc, th) => { const P = q.P, C = q.C;
    for (let i = 0; i < C.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], m = sm(th - 0.07, th + 0.07, MO.vnoise(x * sc + z * sc * 0.7 + 4.1, y * sc - z * sc * 0.6 + 1.3) * 0.7 + MO.vnoise(x * sc * 2.3 + 9.2, z * sc * 2.3 - y * sc * 1.7) * 0.3);
      for (let k = 0; k < 3; k++) C[i + k] += (c2[k] - C[i + k]) * m; } return q; };
  /* how much snow lies on each point of a part of a winter figure (0 to 1: the aSnow that the winter materials read), from
     its points as built, in the rest pose (arms down, legs straight): settled, in patches, on what faces up from the waist
     up (the helmet, the shoulders, the tops of the pack and pouches); caked on the boots and lower legs in clumps, more the
     nearer the ground; and pressed onto the front of the knees from kneeling. k scales it. enemy.js asks for it, part by part. */
  G.frost = (q, k) => { const P = q.P, Nn = q.N, n = P.length / 3, S = new Float32Array(n); k = k === undefined ? 1 : k;
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], ny = Nn[i * 3 + 1], nz = Nn[i * 3 + 2];
      const pa = MO.vnoise(x * 11 + z * 6.3 + 1.7, y * 9.1 - z * 7.7 + 3.3) * 0.62 + MO.vnoise(x * 27 - y * 15 + 5.1, z * 25 + y * 12 + 9.9) * 0.38;
      let s = sm(0.42, 0.88, ny) * sm(1.08, 1.3, y) * sm(0.3, 0.6, pa) * 0.74;      // (under about 0.6 the crust's grain breaks it up: see FROST)
      s = Math.max(s, sm(0.5, 0.05, y) * sm(0.2 + 0.25 * sm(0.32, 0.1, y), 0.62, pa) * (0.6 + 0.25 * sm(0.2, 0.04, y)));
      s = Math.max(s, Math.exp(-Math.pow((y - 0.5) / 0.065, 2)) * sm(0.3, 0.8, nz) * sm(0.38, 0.66, pa) * 0.56);
      S[i] = Math.min(0.95, s * k); }
    return S; };

  /* ---- dress a figure. c is the rig's builder and helpers (see rig() in enemy.js); K the loadout. */
  G.dress = (c, K) => {
    const NY = K.winter ? 'kit_nylon_w' : 'kit_nylon', HD = K.winter ? 'kit_hard_w' : 'kit_hard';      // (the winter kit's own materials: see the top)
    const b = c.b, J = c.J, lo = c.lo, on = c.on, F = K.side === 'f', U = G.uniform(K);
    const put = (g, mat, m, cl, fl) => { b.add(g, mat, m, cl); const L = b.b[mat], q = L[L.length - 1]; if (fl) Object.assign(q, fl); return q; };
    const xf = MO.xf, gc = col(NY, K.gear), gd = col(NY, K.gear, 0.72), hc = col(HD, K.hard), hd = col(HD, K.hard, 0.6), cv = col(NY, K.cover), lc = col(LN, K.lens), bc = col(NY, K.bala);
    const box = (mat, w, h, d, x, y, z, cl, o) => { o = o || {}; return put(o.ch ? MO.chamferBox(w, h, d, o.ch) : new THREE.BoxGeometry(w, h, d), mat, xf(x, y, z, o.rx, o.ry, o.rz), cl, o.fl); };
    const cyl = (mat, r1, r2, h, x, y, z, cl, o) => { o = o || {}; return put(new THREE.CylinderGeometry(r1, r2, h, o.n || 10, 1, !!o.open), mat, xf(x, y, z, o.rx, o.ry, o.rz), cl, o.fl); };
    const ball = (mat, r, x, y, z, sx, sy, sz, cl, n, m, fl) => put(new THREE.SphereGeometry(r, n || 8, m || 6), mat, xf(x, y, z, 0, 0, 0, sx, sy, sz), cl, fl);
    const band = (mat, o, cl, fl) => put(shell(o), mat, null, cl, fl);
    const tube = (mat, a, e, r1, r2, cl, n, fl) => { const d = new THREE.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]), h = d.length(); d.normalize();
      return put(new THREE.CylinderGeometry(r2, r1, h, n || 6, 1, true), mat, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1)), cl, fl); };
    const path = (mat, pts, r, cl, fl) => { for (let i = 0; i < pts.length - 1; i++) tube(mat, pts[i], pts[i + 1], r, r, cl, 5, fl); };
    /* a flat strap from a to e, w wide and t thick, its face turned away from the vertical through (ox, oz) */
    const strap = (mat, a, e, w, t, cl, ox, oz, fl) => { const Y = new THREE.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]), h = Y.length(); Y.normalize();
      const Z = new THREE.Vector3((a[0] + e[0]) / 2 - (ox || 0), 0, (a[2] + e[2]) / 2 - (oz || 0)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new THREE.Vector3().crossVectors(Y, Z);
      return put(new THREE.BoxGeometry(w, h + 0.01, t), mat, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2), cl, fl); };
    const straps = (mat, pts, w, t, cl, ox, oz, fl) => { for (let i = 0; i < pts.length - 1; i++) strap(mat, pts[i], pts[i + 1], w, t, cl, ox, oz, fl); };
    const R = { raw: true }, RNS = { raw: true, ns: true }, NS = { ns: true };      // raw: placed at its finished size (the build pass leaves it); ns: too small for the shadow
    const BLv = (y0, y1) => ({ bl: ['spine', y0, y1] });      // shared with the spine below y1 (all of it below y0): a vest bends with the body
    const seg = lo ? 0.6 : 1, N = (k) => Math.max(4, Math.round(k * seg));
    const ch = (k) => (lo ? Math.min(k, 0.012) : k);

    /* ===== the trunk: what goes on the torso is placed on the figure as built before the build pass widens the trunk
       (see rig()), so it is widened with it and stays on the surface it was placed on. Torso at chest height: half-width
       0.2, half-depth 0.124; at the waist 0.168 by 0.114. */
    const vest = K.vest, plate = vest === 'plate' || vest === 'heavy';
    if (plate) {
      on('chest');
      const fTop = (a) => 1.448 - 0.05 * sm(0.28, 0.74, Math.abs(a)), bTop = (a) => 1.44 - 0.03 * sm(PI - 0.4, PI - 0.74, Math.abs(a));
      band(NY, { a0: -0.76, a1: 0.76, y0: 1.118, y1: fTop, rx: 0.212, rz: 0.134, t: 0.034, n: N(10) }, gc, BLv(1.13, 1.3));                       // front plate bag, its top corners cut like the plate inside
      band(NY, { a0: PI - 0.74, a1: PI + 0.74, y0: 1.125, y1: bTop, rx: 0.212, rz: 0.14, t: 0.03, n: N(10) }, gc, BLv(1.13, 1.3));             // back plate bag
      on('spine');
      for (const s of [-1, 1]) {      // the cummerbund round each side, rows of webbing on it
        band(NY, { a0: s > 0 ? 0.62 : -2.52, a1: s > 0 ? 2.52 : -0.62, y0: 1.06, y1: 1.238, rx: [0.172, 0.192], rz: [0.117, 0.13], t: 0.014, n: N(8) }, gc);
        if (!lo) for (let k = 0; k < 4; k++) { const y = 1.082 + k * 0.04; band(NY, { a0: s > 0 ? 0.75 : -2.4, a1: s > 0 ? 2.4 : -0.75, y0: y, y1: y + 0.021, rx: 0.1885 + k * 0.0045, rz: 0.1325 + k * 0.003, t: 0.004, n: 7 }, gd, NS); } }
      on('chest');
      for (const s of [-1, 1]) straps(NY, [[s * 0.086, 1.436, 0.142], [s * 0.096, 1.47, 0.104], [s * 0.106, 1.5, 0.072], [s * 0.114, 1.532, 0.0], [s * 0.106, 1.5, -0.072], [s * 0.096, 1.468, -0.106], [s * 0.086, 1.43, -0.148]], 0.058, 0.016, gc, 0, 0);      // padded shoulder straps, lying on the shoulders
      box(NY, 0.075, 0.022, 0.03, 0, 1.448, -0.172, gd, { ch: 0.008 });                                                                     // drag handle
      if (!lo && K.back !== 'hyd' && K.back !== 'pack') for (let k = 0; k < 4; k++) { const y = 1.18 + k * 0.045; band(NY, { a0: PI - 0.62, a1: PI + 0.62, y0: y, y1: y + 0.022, rx: 0.244, rz: 0.172, t: 0.004, n: 6 }, gd, NS); }
      // the front: three magazine pouches with the magazines' tops showing and a cord over each, a flap pouch above, a plain patch on it
      const mags = K.side === 'e' && c.kind === 's' ? 2 : 3;
      for (let i = 0; i < mags; i++) { const x = (i - (mags - 1) / 2) * 0.074, a = Math.asin(x / 0.246), z = 0.168 * Math.cos(a) + 0.021;
        box(NY, 0.066, 0.104, 0.042, x, 1.2, z, gc, { ch: ch(0.009), ry: a * 0.9 });
        box(ST, c.kind === 's' ? 0.036 : 0.05, 0.042, 0.022, x, 1.268, z - 0.002, [1.1, 1.1, 1.1], { ry: a * 0.9, fl: NS });
        if (!lo) box(HD, 0.054, 0.006, 0.028, x, 1.258, z, hd, { ry: a * 0.9, fl: NS }); }
      box(NY, 0.15, 0.066, 0.026, 0, 1.335, 0.181, gd, { ch: ch(0.008) }); box(NY, 0.066, 0.036, 0.004, -0.02, 1.34, 0.196, col(NY, K.gear, 0.55), { fl: NS });
      if (vest === 'heavy') {      // a padded collar round the neck with a throat flap, and a flap over the groin
        band(NY, { y0: 1.505, y1: 1.585, rx: [0.112, 0.09], rz: [0.1, 0.085], t: 0.022, n: N(12) }, gc);
        box(NY, 0.1, 0.07, 0.022, 0, 1.52, 0.12, gc, { ch: ch(0.01), rx: 0.3 });
        on('hips'); band(NY, { a0: -0.5, a1: 0.5, y0: 0.86, y1: 0.99, rx: 0.165, rz: 0.13, t: 0.018, n: N(6) }, gc); on('chest'); }
    } else if (vest === 'rig') {
      on('chest');      // a chest rig over the shirt: a panel of pouches on the stomach, harness straps over the shoulders crossing on the back
      band(NY, { a0: -0.95, a1: 0.95, y0: 1.105, y1: 1.262, rx: 0.205, rz: 0.13, t: 0.02, n: N(10) }, gc, BLv(1.12, 1.27));
      band(NY, { a0: 0.95, a1: PI * 2 - 0.95, y0: 1.12, y1: 1.155, rx: 0.2, rz: 0.13, t: 0.008, n: N(10) }, gd, BLv(1.12, 1.27));
      for (const s of [-1, 1]) { straps(NY, [[s * 0.1, 1.262, 0.14], [s * 0.104, 1.4, 0.113], [s * 0.106, 1.48, 0.086], [s * 0.114, 1.532, 0.0], [s * 0.104, 1.48, -0.088], [s * 0.045, 1.36, -0.128], [-s * 0.11, 1.16, -0.1]], 0.045, 0.012, gc, 0, 0, BLv(1.15, 1.3)); }
      box(NY, 0.04, 0.04, 0.012, 0, 1.36, -0.134, gd, { ch: 0.006 });
      const n = c.kind === 's' ? 3 : 4;
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (c.kind === 's' ? 0.07 : 0.062), a = Math.asin(x / 0.225), z = 0.15 * Math.cos(a) + 0.02;
        box(NY, c.kind === 's' ? 0.058 : 0.054, 0.1, 0.04, x, 1.21, z, gc, { ch: ch(0.008), ry: a * 0.9 });
        box(ST, c.kind === 's' ? 0.032 : 0.044, c.kind === 's' ? 0.07 : 0.04, 0.02, x, c.kind === 's' ? 1.285 : 1.272, z - 0.002, [1.1, 1.1, 1.1], { ry: a * 0.9, fl: NS }); }
      box(NY, 0.16, 0.06, 0.02, 0, 1.3, 0.155, gd, { ch: ch(0.006), rx: -0.12 });      // map pocket on top of the panel
      for (const s of [-1, 1]) { const a = s * 1.08; cyl(NY, 0.028, 0.028, 0.085, Math.sin(a) * 0.228, 1.19, Math.cos(a) * 0.15, gc, { n: N(10) }); ball(HD, 0.026, Math.sin(a) * 0.228, 1.245, Math.cos(a) * 0.15, 1, 0.8, 1, hc, N(8), 5, NS); }      // a grenade pouch each side
    }
    // a radio on the back of the left hip (not with a radio on the back), its aerial up behind the shoulder and a cable to the front
    if (K.back !== 'radio') { on('spine'); const a = 2.05, x = Math.sin(a) * 0.222, z = Math.cos(a) * 0.15;
      box(NY, 0.075, 0.13, 0.05, x, 1.16, z, gc, { ch: ch(0.01), ry: a }); box(HD, 0.062, 0.05, 0.042, x, 1.245, z, hc, { ry: a, fl: NS });
      on('chest'); path(HD, [[x - 0.008, 1.27, z], [x - 0.02, 1.42, z - 0.035], [x - 0.04, 1.56, z - 0.07], [x - 0.06, 1.66, z - 0.1]], 0.004, hd, RNS);
      if (!lo) path(HD, [[x - 0.02, 1.26, z + 0.02], [0.17, 1.4, 0.06], [0.11, 1.45, 0.13]], 0.005, hd, RNS); }

    // ===== the back (on the back plate, or on the shirt under a chest rig's straps)
    on('chest'); const BZ = plate ? 0.17 : 0.13;
    if (K.back === 'hyd') { const z = -(BZ + 0.027); box(NY, 0.2, 0.3, 0.05, 0, 1.28, z, gc, { ch: ch(0.02), fl: BLv(1.13, 1.3) }); if (!lo) for (const y of [1.2, 1.33]) box(NY, 0.21, 0.02, 0.054, 0, y, z, gd, { fl: NS });
      path(HD, [[-0.06, 1.42, z - 0.002], [-0.11, 1.52, -0.06], [-0.112, 1.5, 0.09], [-0.09, 1.42, 0.17]], 0.006, hd, RNS); }
    else if (K.back === 'pack') {      // an assault pack: body, lid, side pockets, compression straps, a rolled mat on top (ours carry more)
      const big = F ? 1 : 0.8, z = -(BZ + 0.08 * big);
      box(NY, 0.3 * big + 0.02, 0.36 * big, 0.16 * big, 0, 1.27, z, gc, { ch: ch(0.035), fl: BLv(1.13, 1.3) });
      box(NY, 0.3 * big, 0.06, 0.16 * big + 0.012, 0, 1.27 + 0.18 * big, z - 0.004, gd, { ch: ch(0.02) });
      for (const s of [-1, 1]) box(NY, 0.05, 0.2 * big, 0.1 * big, s * (0.15 * big + 0.03), 1.22, z + 0.01, gd, { ch: ch(0.015) });
      if (!lo) for (const y of [1.2, 1.32]) box(NY, 0.33 * big, 0.022, 0.166 * big, 0, y, z, gd, { fl: NS });
      if (F) cyl(NY, 0.055, 0.055, 0.36, 0, 1.5, z + 0.01, col(NY, K.bala, 0.8), { rz: PI / 2, n: N(10) }); }
    else if (K.back === 'radio') {      // a radio set on the back with a tall whip aerial: the leader, picked out by his outline
      const z = -(BZ + 0.052); box(NY, 0.23, 0.3, 0.11, 0, 1.28, z, gc, { ch: ch(0.02), fl: BLv(1.13, 1.3) }); box(HD, 0.2, 0.06, 0.095, 0, 1.45, z, hc, { ch: ch(0.01) });
      cyl(HD, 0.012, 0.014, 0.05, 0.07, 1.5, z - 0.008, hd, { n: 6, fl: NS }); path(HD, [[0.07, 1.52, z - 0.008], [0.085, 1.85, z - 0.048], [0.1, 2.2, z - 0.088]], 0.0035, hd, RNS);
      if (!lo) { box(HD, 0.03, 0.03, 0.02, -0.06, 1.48, z + 0.042, hd, { fl: NS }); path(HD, [[-0.06, 1.48, z + 0.042], [-0.1, 1.52, -0.08], [-0.11, 1.48, 0.08], [-0.09, 1.42, 0.16]], 0.005, hd, RNS); } }

    // ===== the belt: padded, with an inner belt and buckle at the front, pouches round it
    on('spine');
    const BW = K.belt === 'battle';
    band(NY, { a0: 0.34, a1: PI * 2 - 0.34, y0: BW ? 0.985 : 0.995, y1: BW ? 1.048 : 1.035, rx: 0.172, rz: 0.118, t: BW ? 0.016 : 0.008, n: N(14) }, BW ? gd : gc);
    band(HD, { y0: 1.004, y1: 1.034, rx: 0.17, rz: 0.116, t: 0.006, n: N(14) }, hd);
    box(HD, 0.05, 0.036, 0.012, 0, 1.019, 0.126, hc, { ch: 0.004, fl: NS });
    const onBelt = (a, w, h, d, y, o) => { const x = Math.sin(a) * (0.19 + d / 2), z = Math.cos(a) * (0.134 + d / 2); return box(NY, w, h, d, x, y, z, o && o.c || gc, Object.assign({ ch: ch(0.01), ry: a }, o || {})); };
    if (BW) { onBelt(-2.35, 0.13, 0.085, 0.058, 0.985); box(HD, 0.018, 0.03, 0.006, Math.sin(-2.35) * 0.255, 1.005, Math.cos(-2.35) * 0.18, col(HD, 0x7a2a1c), { ry: -2.35, fl: NS });      // first-aid pouch and its pull tab
      box(NY, 0.1, 0.1, 0.05, Math.sin(2.45) * 0.218, 0.955, Math.cos(2.45) * 0.158, gd, { ch: ch(0.022), ry: 2.45, rz: 0.12 });      // the dump pouch, folded
      if (K.vest !== 'rig') { cyl(NY, 0.03, 0.03, 0.09, Math.sin(0.95) * 0.222, 0.995, Math.cos(0.95) * 0.155, gc, { n: N(10) }); ball(HD, 0.027, Math.sin(0.95) * 0.222, 1.055, Math.cos(0.95) * 0.155, 1, 0.8, 1, hc, N(8), 5, NS); } }
    for (const k of [0, 1]) onBelt(1.42 + k * 0.17, 0.036, 0.072, 0.026, 0.985);      // pistol magazine pouches
    if (K.side === 'f') onBelt(-1.5, 0.07, 0.11, 0.04, 0.975, { c: gd });      // canteen pouch

    /* ===== winter: the smock (or the greatcoat) hangs from under the belt to mid-thigh (to the knee) in two halves on the
       hips, the left lapping over the right, each shared toward its hem with its own thigh (more at the front than at the
       back), so the cloth swings with the legs and parts at the front and back as a coat does. Its hood is down, bunched
       round the back of the collar. The greatcoat has a deep pile collar over the shoulders and a double row of buttons. */
    if (K.smock || K.coat) { on('hips');
      const hem = K.coat || K.smock, long = !!K.coat, keep = long ? 0.78 : 0.62, top = 1.006;
      const follow = (q, s) => { const n = q.P.length / 3, Wt = new Float32Array(n);      // (the share each point keeps on the hips: the rest is on the thigh)
        for (let i = 0; i < n; i++) Wt[i] = 1 - keep * sm(top, hem, q.P[i * 3 + 1]) * (0.45 + 0.55 * sm(-0.12, 0.12, q.P[i * 3 + 2]));
        q.W = Wt; q.bone2 = c.BI[s > 0 ? 'lTh' : 'rTh']; return q; };
      const RX = [long ? 0.285 : 0.219, 0.172], RZ = [long ? 0.222 : 0.163, 0.135];
      for (const s of [1, -1]) { const d = s > 0 ? 0.005 : 0, q = follow(band(U, { a0: s > 0 ? -0.12 : -PI - 0.12, a1: s > 0 ? PI + 0.12 : 0.12, y0: hem, y1: top, rx: [RX[0] + d, RX[1] + d], rz: [RZ[0] + d, RZ[1] + d], t: 0.012, n: N(long ? 12 : 9) }, [0.97, 0.97, 0.97], R), s);
        for (let i = 0; i < q.C.length; i += 3) { const k = 1 - 0.24 * sm(0.96, hem, q.P[i + 1]); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } }      // (grimier toward the hem)
      if (long) { const at = (y) => MO.lerp(RZ[0] + 0.005, RZ[1] + 0.005, (y - hem) / (top - hem)) + 0.018;      // buttons down the front of the skirt, on the left half
        for (const y of [0.9, 0.78, 0.66]) for (const x of [-0.008, 0.075]) follow(box(HD, 0.018, 0.018, 0.01, x, y, at(y) - x * x * 1.6, hc, { fl: RNS }), 1); } }
    if (K.hood) { on('chest');
      band(U, { a0: 1.95, a1: PI * 2 - 1.95, y0: 1.505, y1: 1.592, rx: [0.09, 0.08], rz: [0.094, 0.083], cz: -0.012, t: 0.03, n: N(9) }, [0.9, 0.9, 0.9], NS);
      ball(U, 0.075, 0, 1.476, -0.11, 1.35, 0.72, 0.6, [0.84, 0.84, 0.84], N(10), N(6), NS); }
    if (K.coat) { on('chest');
      mottle(put(MO.lathe([[0.215, 1.405], [0.223, 1.432], [0.2, 1.47], [0.16, 1.505], [0.118, 1.53], [0.098, 1.57], [0.094, 1.6], [0.086, 1.606]], N(14)), NY, xf(0, 0, -0.006, 0, 0, 0, 1, 1, 0.66), col(NY, K.collar)), col(NY, K.collar, 0.6), 24, 0.5);
      for (const y of [1.352, 1.392]) for (const x of [-0.05, 0.06]) box(HD, 0.018, 0.018, 0.01, x, y, 0.131, hc, { fl: NS }); }

    // ===== limbs. Ours and theirs alike: a pocket and a plain patch on each upper arm, cargo pockets on the thighs.
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', x = J[n + 'Up'][0];
      on(n + 'Up'); box(U, 0.016, 0.09, 0.08, x + s * 0.084, 1.36, 0.004, [0.92, 0.92, 0.92], { ch: ch(0.006), rz: s * 0.04 }); box(NY, 0.004, 0.05, 0.062, x + s * 0.093, 1.37, 0.004, col(NY, K.gear, 0.65), { rz: s * 0.04, fl: NS });
      if (vest === 'heavy') {      // shoulder plates: a cap over the shoulder and two lames down the arm, all on the upper arm
        put(cap(N(10), N(5), s > 0 ? PI - 1.075 : -1.075, 2.15, 0.15, 1.25), NY, xf(x + s * 0.004, 1.448, 0, 0, 0, 0, 0.098, 0.085, 0.1), gc);
        for (const [y0, y1, r] of [[1.36, 1.43, 0.092], [1.3, 1.37, 0.088]]) band(NY, { a0: s > 0 ? 0.25 : -PI + 0.25, a1: s > 0 ? PI - 0.25 : -0.25, y0: y0, y1: y1, cx: x, rx: r, rz: r + 0.006, t: 0.014, n: N(8) }, gd); }
      if (K.elbow) { on(n + 'Fo'); const E = J[n + 'Fo'];      // elbow pad: a hard cap behind the elbow, its straps round the arm
        put(cap(N(8), N(5), PI + PI / 2 - 1.25, 2.5, 0.5, 2.1), HD, xf(x, E[1] + 0.005, -0.052, 0, 0, 0, 0.058, 0.07, 0.034), K.pad ? col(HD, K.pad) : hc);
        if (!lo) for (const [y, bn] of [[E[1] + 0.055, 'Up'], [E[1] - 0.05, 'Fo']]) { on(n + bn); band(NY, { a0: -PI, a1: PI, y0: y, y1: y + 0.016, cx: x, cz: -0.004, rx: 0.068, rz: 0.075, t: 0.004, n: 8 }, gd, NS); } }      // (the strap above the elbow rides on the upper arm)
      on(n + 'Th'); const tx = J[n + 'Th'][0];
      box(U, 0.03, 0.17, 0.14, tx + s * 0.103, 0.64, 0.008, [0.9, 0.9, 0.9], { ch: ch(0.012), rz: s * 0.03 }); box(U, 0.034, 0.045, 0.146, tx + s * 0.107, 0.713, 0.008, [0.74, 0.74, 0.74], { rz: s * 0.03 });
      if (K.knee) { on(n + 'Sh'); const Kn = J[n + 'Sh'];      // knee pad: a hard cap on the knee, straps above and below it
        put(cap(N(10), N(6), PI / 2 - 1.3, 2.6, 0.35, 2.4), HD, xf(tx, Kn[1] + 0.008, 0.098, 0, 0, 0, 0.062, 0.078, 0.032), K.pad ? col(HD, K.pad) : hc);
        for (const [y, bn] of K.legging ? [[Kn[1] + 0.05, 'Th']] : [[Kn[1] + 0.05, 'Th'], [Kn[1] - 0.075, 'Sh']]) {      // (the strap under the knee is under a legging)
          on(n + bn); band(NY, { a0: 1.1, a1: PI * 2 - 1.1, y0: y, y1: y + 0.022, cx: tx, cz: 0.01, rx: 0.093, rz: 0.104, t: 0.005, n: N(8) }, gd, NS); } } }      // (the strap above the knee rides on the thigh)
    if (K.holster) { on('rTh'); const tx = J.rTh[0] - 0.122;      // pistol in a holster on a platform on the right thigh, two straps round the leg
      box(NY, 0.024, 0.2, 0.11, tx - 0.004, 0.72, 0.012, gd, { ch: ch(0.008) }); box(HD, 0.046, 0.17, 0.068, tx - 0.03, 0.735, 0.02, hc, { ch: ch(0.012) });
      box(HD, 0.032, 0.06, 0.034, tx - 0.03, 0.845, 0.0, hd, { rx: -0.25, fl: NS });
      for (const [y, rx, rz] of [[0.77, 0.11, 0.124], [0.67, 0.105, 0.117]]) band(NY, { y0: y, y1: y + 0.022, cx: J.rTh[0], cz: 0.006, rx: rx, rz: rz, t: 0.005, n: N(12) }, gd, NS);
      strap(NY, [tx - 0.004, 0.82, 0.012], [tx + 0.03, 0.93, 0.0], 0.03, 0.006, gd, J.rTh[0], 0); }

    // ===== the head. The head is at 1.53 (its bone); the skull's top at 1.78, the face's front at z 0.1, eyes at 1.672.
    on('head');
    const face = K.face, masked = face !== 'scarf', EY = 1.672;
    if (masked) {      // a balaclava over the whole head (the mask, if any, goes over it)
      ball(NY, 0.097, 0, 1.676, -0.006, 1.03, 1.08, 1.07, bc, N(14), N(9), R);
      ball(NY, 0.068, 0, 1.604, 0.026, 1.12, 0.95, 1.12, bc, N(12), N(7), R);
      cyl(NY, 0.064, 0.074, 0.1, 0, 1.56, 0.0, bc, { n: N(12), open: true, fl: R });
      ball(NY, 0.064, 0, 1.694, 0.07, 1.02, 0.32, 0.46, bc, N(10), 5, R);
      if (face === 'bala') { ball(NY, 0.02, 0, 1.64, 0.1, 0.9, 1.3, 0.9, bc, 6, 5, RNS); box(HD, 0.09, 0.03, 0.02, 0, EY, 0.091, col(HD, 0x0e0e0e), { fl: RNS }); }
      if (K.gaiter) {      // winter: a thick knit gaiter round the neck over the balaclava, its ribs in the shading
        const q = put(MO.lathe([[0.07, 1.494], [0.087, 1.505], [0.094, 1.53], [0.096, 1.562], [0.092, 1.594], [0.083, 1.612], [0.072, 1.617]], N(12)), NY, xf(0, 0, 0.008, 0, 0, 0, 1, 1, 1.05), col(NY, K.gaiter), Object.assign({ bl: ['chest', 1.52, 1.575] }, RNS));
        for (let i = 0; i < q.C.length; i += 3) { const k = 0.86 + 0.14 * Math.cos(q.P[i + 1] * 260); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } } }
    else {      // a scarf over the nose and mouth, wound round the neck, its knot behind; the face above is the figure's own (rig())
      const sc = bc, sd = col(NY, K.bala, 0.75);
      put(MO.lathe([[0.072, 1.505], [0.092, 1.526], [0.097, 1.55], [0.093, 1.572], [0.085, 1.595], [0.08, 1.612]], N(12)), NY, xf(0, 0, 0.012, 0, 0, 0, 1, 1, 1.06), sc, Object.assign({ bl: ['chest', 1.53, 1.58] }, R));
      put(cap(N(12), N(7), PI / 2 - 1.38, 2.76, 1.1, 1.8), NY, xf(0, 1.613, 0.026, 0, 0, 0, 0.095, 0.072, 0.095), sc, R);
      if (!lo) for (const y of [1.598, 1.626]) band(NY, { a0: -1.2, a1: 1.2, y0: y, y1: y + 0.007, cz: 0.026, rx: 0.093, rz: 0.093, t: 0.003, n: 8 }, sd, RNS);
      ball(NY, 0.03, 0, 1.6, -0.1, 1.3, 0.9, 0.8, sd, 6, 5, RNS); box(NY, 0.04, 0.09, 0.012, 0.01, 1.54, -0.11, sd, { rx: 0.25, fl: RNS });
      if (K.winter) {      // winter: a thick wool scarf, wound a second time round the neck, its two ends hanging down the chest
        put(MO.lathe([[0.084, 1.497], [0.104, 1.508], [0.109, 1.528], [0.103, 1.55], [0.09, 1.56]], N(12)), NY, xf(0, 0, 0.016, 0, 0, 0, 1, 1, 1.1), sd, Object.assign({ bl: ['chest', 1.51, 1.56] }, RNS));
        on('chest'); const zf = K.vest === 'rig' ? 0.205 : 0.228;
        straps(NY, [[0.03, 1.525, 0.1], [0.056, 1.475, zf - 0.02], [0.066, 1.42, zf + 0.01], [0.07, 1.35, zf + 0.018]], 0.062, 0.012, sc, 0, 0, RNS);
        straps(NY, [[-0.02, 1.522, 0.104], [-0.03, 1.47, zf - 0.016], [-0.036, 1.41, zf + 0.022]], 0.056, 0.012, sd, 0, 0, RNS);
        if (!lo) for (const x of [0.07, -0.036]) box(NY, 0.058, 0.018, 0.012, x, x > 0 ? 1.346 : 1.406, zf + (x > 0 ? 0.02 : 0.024), col(NY, K.bala, 0.6), { fl: RNS });      // (the fringed ends)
        on('head'); } }
    if (face === 'gas') {      // a full gas mask: the face piece, two round eyepieces, the speaking valve, a filter on the left cheek, the harness
      put(cap(N(14), N(9), PI / 2 - 1.38, 2.76, 0.32, 2.3), HD, xf(0, 1.645, 0.005, 0, 0, 0, 0.106, 0.108, 0.115), hc, R);
      for (const s of [-1, 1]) { cyl(HD, 0.031, 0.031, 0.016, s * 0.037, EY, 0.112, hd, { rx: PI / 2, ry: s * 0.3, n: N(12), fl: R }); cyl(LN, 0.025, 0.025, 0.006, s * 0.039, EY, 0.12, lc, { rx: PI / 2, ry: s * 0.3, n: N(12), fl: RNS }); }
      cyl(HD, 0.026, 0.022, 0.034, 0, 1.59, 0.118, hd, { rx: PI / 2 + 0.35, n: N(10), fl: R }); cyl(HD, 0.017, 0.017, 0.012, 0, 1.584, 0.137, hc, { rx: PI / 2 + 0.35, n: 8, fl: RNS });
      cyl(HD, 0.031, 0.031, 0.018, 0.07, 1.59, 0.085, hd, { rx: PI / 2 + 0.35, ry: 0.75, n: 8, fl: R }); cyl(HD, 0.044, 0.044, 0.066, 0.094, 1.578, 0.11, col(HD, 0x3d4035), { rx: PI / 2 + 0.35, ry: 0.75, n: N(12), fl: R });
      for (const s of [-1, 1]) { strap(HD, [s * 0.1, 1.705, 0.02], [s * 0.075, 1.73, -0.09], 0.016, 0.004, hd, 0, 0, RNS); strap(HD, [s * 0.098, 1.6, 0.02], [s * 0.08, 1.63, -0.095], 0.016, 0.004, hd, 0, 0, RNS); } }
    else if (face === 'resp') {      // a half-mask respirator over the nose and mouth, a filter cartridge on each cheek
      put(cap(N(12), N(7), PI / 2 - 1.3, 2.6, 0.85, 1.75), HD, xf(0, 1.615, 0.03, 0, 0, 0, 0.084, 0.07, 0.09), hc, R);
      for (const s of [-1, 1]) { cyl(HD, 0.031, 0.031, 0.026, s * 0.066, 1.598, 0.098, col(HD, K.hard, 1.6), { rx: PI / 2, ry: s * 0.85, n: N(12), fl: R }); cyl(HD, 0.024, 0.024, 0.006, s * 0.077, 1.598, 0.109, hd, { rx: PI / 2, ry: s * 0.85, n: 8, fl: RNS }); }
      cyl(HD, 0.016, 0.016, 0.012, 0, 1.574, 0.115, hd, { rx: PI / 2 + 0.3, n: 8, fl: RNS });
      if (!lo) band(NY, { a0: 1.1, a1: PI * 2 - 1.1, y0: 1.612, y1: 1.626, cz: -0.004, rx: 0.1, rz: 0.108, t: 0.003, n: 8 }, hd, RNS); }
    else if (face === 'mask') {      // a plain hard face mask: smooth, a single visor slit across the eyes, vent slots at the mouth
      put(cap(N(14), N(9), PI / 2 - 1.38, 2.76, 0.42, 1.85), HD, xf(0, 1.642, 0.008, 0, 0, 0, 0.108, 0.112, 0.112), hc, R);
      band(LN, { a0: -0.62, a1: 0.62, y0: EY - 0.01, y1: EY + 0.009, cz: 0.008, rx: 0.104, rz: 0.108, t: 0.004, n: N(8) }, lc, R);
      if (!lo) for (const y of [1.592, 1.604, 1.616]) box(HD, 0.034, 0.004, 0.006, 0, y, 0.115, col(HD, 0x080808), { fl: RNS });
      box(HD, 0.008, 0.05, 0.008, 0, 1.718, 0.093, hd, { rx: -0.6, fl: RNS });
      for (const s of [-1, 1]) strap(HD, [s * 0.1, 1.69, 0.02], [s * 0.115, 1.715, -0.03], 0.014, 0.006, hd, 0, 0, RNS); }
    // eyes: goggles (a frame, a lens, a strap round the head), or wrap-round glasses
    const ER = masked ? [0.102, 0.112] : [0.097, 0.107];
    if (K.eyes === 'goggles' && face !== 'gas' && face !== 'mask') {
      const nose = (k) => (a) => EY - k + 0.6 * k * (1 - sm(0.0, 0.3, Math.abs(a))), brow = (k, e) => (a) => EY + k - 0.35 * k * sm(e - 0.25, e, Math.abs(a));
      band(HD, { a0: -1.0, a1: 1.0, y0: nose(0.026), y1: brow(0.026, 1.0), cz: -0.006, rx: ER[0], rz: ER[1], t: 0.012, n: N(14) }, hd, R);
      band(LN, { a0: -0.86, a1: 0.86, y0: nose(0.02), y1: brow(0.02, 0.86), cz: -0.006, rx: ER[0] + 0.009, rz: ER[1] + 0.01, t: 0.004, n: N(12) }, lc, R);
      band(NY, { a0: 1.0, a1: PI * 2 - 1.0, y0: EY - 0.012, y1: EY + 0.012, cz: -0.006, rx: ER[0] - 0.003, rz: ER[1] - 0.004, t: 0.005, n: N(10) }, col(NY, 0x18181a), RNS); }
    else if (K.eyes === 'glasses') {
      band(LN, { a0: -0.9, a1: 0.9, y0: (a) => EY - 0.016 + 0.011 * (1 - sm(0.0, 0.25, Math.abs(a))), y1: EY + 0.013, cz: -0.006, rx: ER[0] + 0.002, rz: ER[1] + 0.005, t: 0.003, n: N(12) }, lc, R);
      band(HD, { a0: -0.92, a1: 0.92, y0: EY + 0.012, y1: EY + 0.018, cz: -0.006, rx: ER[0] + 0.002, rz: ER[1] + 0.005, t: 0.005, n: N(12) }, hd, RNS);      // the frame's top bar
      for (const s of [-1, 1]) strap(HD, [s * 0.087, EY + 0.012, 0.06], [s * 0.098, EY + 0.006, -0.03], 0.006, 0.004, hd, 0, 0, RNS); }

    // ===== headgear
    const helm = K.helm, HY = 1.672;
    // high cut: the edge just over the brow, cut high over the ears, down at the back; full cut: round, down over the ears
    const hcut = (a) => { const u = Math.abs(a); return u < 0.45 ? 0.035 : u < 0.85 ? MO.lerp(0.035, 0.054, sm(0.45, 0.85, u)) : u < 1.85 ? 0.054 : MO.lerp(0.054, -0.05, sm(1.85, 2.6, u)); };
    const fcut = (a) => { const u = Math.abs(a); return u < 0.5 ? 0.034 : MO.lerp(0.034, -0.035, sm(0.5, 1.6, u)) - 0.012 * sm(2.0, 3.0, u); };
    let hR = [0.126, 0.134], hRy = 0.136;
    if (helm === 'hc' || helm === 'fc') {
      const hi = helm === 'hc', rx = hi ? 0.124 : 0.128, ry = hi ? 0.138 : 0.134, rz = hi ? 0.134 : 0.138, cz = -0.01, cut = hi ? hcut : fcut; hR = [rx, rz]; hRy = ry;
      const shellQ = put(dome(rx, ry, rz, cut, N(18), N(7), lo ? 0 : 0.93), NY, xf(0, HY, cz), cv, R);      // the shell in its fabric cover
      if (K.cover2) mottle(shellQ, col(NY, K.cover2), 15, 0.52);      // (winter: a white cover blotched with grey, or the other way round)
      const at = (y) => { const k = Math.sqrt(Math.max(0, 1 - ((y - HY) / ry) * ((y - HY) / ry))); return [rx * k, rz * k]; };
      if (!lo) for (const y of [1.742, 1.765]) { const r = at(y + 0.003); band(HD, { y0: y, y1: y + 0.005, cz: cz, rx: r[0] + 0.001, rz: r[1] + 0.001, t: 0.004, n: 16 }, hd, RNS); }      // two cords round the cover
      box(NY, 0.07, 0.006, 0.05, 0, HY + ry - 0.004, cz - 0.01, col(NY, K.cover, 0.7), { fl: RNS });      // a plain patch on top
      if (hi) { const rr = at(1.742); for (const s of [-1, 1]) band(HD, { a0: s > 0 ? 0.62 : -2.35, a1: s > 0 ? 2.35 : -0.62, y0: 1.732, y1: 1.752, cz: cz, rx: rr[0], rz: rr[1], t: 0.011, n: N(8) }, hc, R); }      // side rails
      const fz = cz + at(1.745)[1];
      box(HD, 0.048, 0.036, 0.012, 0, 1.745, fz + 0.002, hc, { rx: -0.55, fl: RNS });      // the night-vision mount on the front
      if (hi || K.mount) box(NY, 0.08, 0.05, 0.032, 0, 1.69, cz - (at(1.69)[1] + 0.012), gd, { ch: ch(0.008), fl: R });      // counterweight pouch behind
      if (K.nvg) {      // night-vision goggles, flipped up: the arm, the housing, the tubes with their lenses
        box(HD, 0.03, 0.036, 0.02, 0, 1.762, fz + 0.018, hd, { rx: -0.7, fl: RNS });
        box(HD, K.nvg === 4 ? 0.092 : 0.07, 0.03, 0.04, 0, 1.776, fz + 0.03, hc, { ch: ch(0.008), rx: -0.75, fl: R });
        const xs = K.nvg === 4 ? [-0.036, -0.012, 0.012, 0.036] : [-0.0135, 0.0135];      // the tubes side by side, pointing up and forward, the lenses at their ends
        for (const x of xs) { const out = Math.abs(x) > 0.03 ? Math.sign(x) * 0.12 : 0; cyl(HD, 0.0122, 0.0128, 0.034, x, 1.792, fz + 0.05, hc, { rx: 0.85, rz: -out, n: N(8), fl: R });
          cyl(LN, 0.0108, 0.0108, 0.003, x - out * 0.02, 1.803, fz + 0.064, col(LN, 0x2a5a3a), { rx: 0.85, rz: -out, n: N(8), fl: RNS }); } }
      if (helm === 'fc' && K.mount && !K.nvg) box(HD, 0.026, 0.04, 0.02, 0, 1.765, fz + 0.016, hd, { rx: -0.9, fl: RNS });
      // the chinstrap down each side to a cup under the chin (not under a mask that covers the jaw)
      if (face === 'bala' || face === 'scarf' || face === 'resp') { for (const s of [-1, 1]) straps(NY, [[s * (rx - 0.012), hi ? 1.72 : 1.665, -0.01], [s * 0.09, 1.6, 0.04], [s * 0.035, 1.555, 0.078]], 0.013, 0.004, col(NY, 0x1a1a1a), 0, 0.02, RNS);
        box(NY, 0.05, 0.012, 0.036, 0, 1.552, 0.074, col(NY, 0x1a1a1a), { rx: 0.3, fl: RNS }); }
    } else if (helm === 'flare') {      // the old flared helmet, in a fabric cover with a band round it
      const helmG = (pts, cl) => { const gq = MO.lathe(pts, N(16)), p = gq.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, cc = z / r, tt = MO.sat((0.012 - y) / 0.1);
          const fr = Math.pow(MO.sat((cc - 0.2) / 0.8), 1.2), bk = MO.sat((-cc - 0.3) / 0.7); p.setY(i, y + (0.125 * fr - 0.012 * bk) * tt); }
        gq.computeVertexNormals(); put(gq, NY, xf(0, HY, -0.012, 0.05, 0, 0, 1.0, 1, 1.09), cl, R); };
      helmG([[0.156, -0.09], [0.144, -0.077], [0.129, -0.046], [0.123, -0.005], [0.129, 0.012], [0.127, 0.032], [0.12, 0.066], [0.1, 0.099], [0.068, 0.122], [0.031, 0.132], [0, 0.134]], cv);
      helmG([[0, 0.12], [0.06, 0.11], [0.1, 0.08], [0.112, 0.03], [0.111, -0.008], [0.12, -0.05], [0.136, -0.076], [0.149, -0.087]], col(NY, K.cover, 0.25));
      band(NY, { y0: 1.705, y1: 1.722, cz: -0.012, rx: 0.13, rz: 0.142, t: 0.006, n: N(16) }, gd, R); hR = [0.13, 0.142];
      if (face !== 'gas') for (const s of [-1, 1]) straps(NY, [[s * 0.11, 1.672, 0.004], [s * 0.078, 1.606, 0.04], [s * 0.014, 1.572, 0.07]], 0.013, 0.005, col(NY, 0x1a1a1a), 0, 0.02, RNS); }
    else if (helm === 'cap') {      // a soft patrol cap: a flat-topped crown and a short peak
      put(MO.lathe([[0.104, -0.01], [0.107, 0.025], [0.108, 0.052], [0.102, 0.066], [0.06, 0.071], [0, 0.072]], N(14)), NY, xf(0, 1.7, -0.008, 0, 0, 0, 1, 1, 1.08), cv, R);
      put(new THREE.CylinderGeometry(0.096, 0.096, 0.007, N(10), 1, false, -PI / 2, PI), NY, xf(0, 1.703, 0.1, 0.25, 0, 0, 1, 1, 0.62), col(NY, K.cover, 0.8), R);
      box(NY, 0.06, 0.035, 0.004, 0, 1.738, 0.112, col(NY, K.cover, 0.6), { rx: -0.05, fl: RNS }); hR = [0.108, 0.116]; }
    else if (helm === 'boonie') {      // a wide soft brim hat with a band, the brim drooping a little
      put(dome(0.112, 0.09, 0.12, () => 0.02, N(14), N(5), 0), NY, xf(0, 1.7, -0.008), cv, R);
      put(MO.lathe([[0.112, 0.0], [0.15, -0.012], [0.19, -0.03], [0.2, -0.036]], N(18)), NY, xf(0, 1.72, -0.008, 0, 0, 0, 1, 1, 1.07), col(NY, K.cover, 0.9), R);
      put(MO.lathe([[0.2, -0.04], [0.19, -0.034], [0.15, -0.016], [0.11, -0.004]], N(18)), NY, xf(0, 1.72, -0.008, 0, 0, 0, 1, 1, 1.07), col(NY, K.cover, 0.55), R);
      band(NY, { y0: 1.722, y1: 1.745, cz: -0.008, rx: 0.113, rz: 0.121, t: 0.004, n: N(14) }, gd, RNS); hR = [0.112, 0.12]; }
    else if (helm === 'pile') {      // winter: a pile cap: a quilted crown, a deep rim of pile, the front turned up, the ear flaps down and their ties loose
      const pc = col(NY, K.cover2), pd = col(NY, K.cover2, 0.62);
      mottle(put(dome(0.104, 0.086, 0.112, () => 0.0, N(14), N(5), 0), NY, xf(0, 1.704, -0.008), cv, R), col(NY, K.cover, 0.78), 30, 0.5);
      mottle(band(NY, { y0: 1.686, y1: 1.73, cz: -0.008, rx: 0.104, rz: 0.112, t: 0.022, n: N(14) }, pc, R), pd, 46, 0.46);
      mottle(band(NY, { a0: -0.9, a1: 0.9, y0: 1.728, y1: (a) => 1.786 - 0.028 * sm(0.3, 0.9, Math.abs(a)), cz: -0.008, rx: [0.13, 0.118], rz: [0.136, 0.124], t: 0.016, n: N(8) }, pc, R), pd, 46, 0.46);
      for (const s of [-1, 1]) { mottle(band(NY, { a0: s > 0 ? 1.1 : -2.15, a1: s > 0 ? 2.15 : -1.1, y0: (a) => 1.585 + 0.03 * sm(1.5, 2.15, Math.abs(a)), y1: 1.69, cz: -0.012, rx: [0.104, 0.106], rz: [0.108, 0.11], t: 0.018, n: N(5) }, pc, R), pd, 46, 0.46);
        if (!lo) path(NY, [[s * 0.118, 1.59, 0.012], [s * 0.112, 1.55, 0.03], [s * 0.104, 1.505, 0.04]], 0.003, col(NY, 0x2a2a28), RNS); }
      hR = [0.11, 0.118]; }
    else if (helm === 'watch') {      // winter: a knit cap pulled down to the brow, its edge turned up
      put(dome(0.103, 0.088, 0.111, () => -0.012, N(14), N(5), 0), NY, xf(0, 1.7, -0.008), cv, R);
      band(NY, { y0: 1.684, y1: 1.724, cz: -0.008, rx: 0.103, rz: 0.111, t: 0.012, n: N(14) }, col(NY, K.cover, 0.8), R); hR = [0.104, 0.112]; }
    // goggles pushed up on the helmet's front
    if (K.up && (helm === 'hc' || helm === 'fc')) { const y = 1.75, k = Math.sqrt(1 - ((y - HY) / hRy) * ((y - HY) / hRy)), rx = hR[0] * k + 0.004, rz = hR[1] * k + 0.004;
      band(HD, { a0: -0.75, a1: 0.75, y0: y - 0.02, y1: y + 0.022, cz: -0.01, rx: rx, rz: rz, t: 0.016, n: N(10) }, hd, R);
      band(LN, { a0: -0.62, a1: 0.62, y0: y - 0.014, y1: y + 0.016, cz: -0.01, rx: rx + 0.012, rz: rz + 0.013, t: 0.004, n: N(8) }, col(LN, 0x3a2a16), RNS);
      band(NY, { a0: 0.75, a1: PI * 2 - 0.75, y0: y - 0.012, y1: y + 0.012, cz: -0.01, rx: rx - 0.002, rz: rz - 0.002, t: 0.004, n: N(10) }, col(NY, 0x18181a), RNS); }
    // a headset: ear cups over the ears, hung from the rails of a high-cut helmet, or on a band over a cap (one ear) or under a
    // boonie (the full cut and the flared helmet cover the ears); a boom microphone to the mouth, over a balaclava or a scarf
    const cups = helm === 'hc' || helm === 'boonie' || helm === 'watch' ? [-1, 1] : helm === 'cap' ? [1] : [];
    for (const s of cups) { const x = s * (helm === 'watch' ? 0.116 : masked ? 0.108 : 0.104);
      cyl(HD, 0.043, 0.043, 0.036, x, 1.662, -0.008, hc, { rz: PI / 2, n: N(14), fl: R }); cyl(HD, 0.034, 0.034, 0.012, x + s * 0.022, 1.662, -0.008, hd, { rz: PI / 2, n: N(10), fl: RNS });
      if (helm === 'hc') box(HD, 0.014, 0.036, 0.016, s * 0.12, 1.716, -0.01, hd, { rz: s * 0.15, fl: RNS }); }
    if (helm === 'cap') straps(HD, [[0.104, 1.69, -0.008], [0.098, 1.75, -0.01], [0.06, 1.787, -0.01], [0, 1.795, -0.01], [-0.06, 1.787, -0.01], [-0.098, 1.75, -0.01], [-0.1, 1.71, -0.008]], 0.016, 0.006, hd, 0, -0.01, RNS);
    if (K.mic && (face === 'bala' || face === 'scarf')) { const sx = helm === 'watch' ? 0.12 : masked ? 0.112 : 0.106;
      path(HD, [[sx, 1.655, 0.02], [0.098, 1.628, 0.075], [0.06, 1.6, 0.118], [0.028, 1.6, 0.133]], 0.0035, hd, RNS); ball(HD, 0.011, 0.026, 1.6, 0.133, 1.2, 1, 1, col(HD, 0x111111), 6, 4, RNS); }
  };
})();
