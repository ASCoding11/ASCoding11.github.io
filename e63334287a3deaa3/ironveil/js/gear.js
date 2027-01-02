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
  const lerp = MO.lerp, sm = (a, b, x) => { const t = MO.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---- textures: three more families for tex.js's baker (MO.FAM), baked the first time a soldier is built.
     camo: blotches from warped noise in four colours, a ripstop grid, sun-fading and mud; its colours are the texture's
     own (tint 0), so the vertex colour only shades it. cordura: the nylon of the vest, pouches, straps and covers, a
     basket weave, mottled and soiled, in plain grey that the vertex colour tints. */
  const v3 = (hex, k) => { const c = MO.lin(hex, k); return 'vec3(' + c.r.toFixed(5) + ', ' + c.g.toFixed(5) + ', ' + c.b.toFixed(5) + ')'; };
  const camo = (c0, c1, c2, c3) => `
      vec2 w = uv + 0.03 * vec2(fbm(uv, vec2(9.0), 3) - 0.5, fbm(uv + 0.31, vec2(9.0), 3) - 0.5);
      float n1 = fbm(w, vec2(13.0), 4), n2 = fbm(w + 0.57, vec2(17.0), 4), n3 = fbm(w + 0.19, vec2(22.0), 4);
      float b1 = smoothstep(0.49, 0.51, n1), b2 = smoothstep(0.54, 0.56, n2) * (1.0 - 0.6 * b1), b3 = smoothstep(0.575, 0.59, n3);
      vec3 c = mix(mix(mix(${c0}, ${c1}, b1), ${c2}, b2), ${c3}, b3);
      vec2 g = abs(fract(uv * 110.0) - 0.5); float rip = smoothstep(0.43, 0.5, max(g.x, g.y));
      float fine = pn(uv * 512.0, vec2(512.0)), fade = fbm(uv + 0.6, vec2(9.0), 3), dirt = smoothstep(0.52, 0.8, fbm(uv + 0.77, vec2(3.0), 5));
      float cz = abs(2.0 * fbm(w + 0.43, vec2(8.0), 4) - 1.0), cz2 = abs(2.0 * fbm(w + 0.71, vec2(15.0), 3) - 1.0), wr = (1.0 - smoothstep(0.0, 0.3, cz)) * 0.7 + (1.0 - smoothstep(0.0, 0.26, cz2)) * 0.3;      // creases: the lines where two broad noises cross
      c *= (0.88 + 0.24 * fade) * (0.93 + 0.12 * fine) * (1.0 - 0.07 * rip) * (1.06 - 0.24 * wr);
      c = mix(c, c * vec3(0.84, 0.75, 0.6), dirt * 0.75);
      s.tint = 0.0; s.alb = c; s.r = 0.9 - 0.06 * dirt; s.h = 0.55 + 0.05 * rip + 0.08 * fine + 0.03 * (b1 - b3) - 0.4 * wr; s.ao = 1.0 - 0.05 * rip - 0.2 * wr;`;
  Object.assign(MO.FAM, {
    camo_e: { tile: 1.2, bump: 0.6, src: camo(v3(0x555a48, 0.62), v3(0x454a3a, 0.62), v3(0x60644f, 0.62), v3(0x2e312a, 0.62)) },      // field grey (as dark as the old wool: 0x575c4c), a darker grey-green, a paler grey, charcoal
    camo_f: { tile: 1.2, bump: 0.6, src: camo(v3(0x5d5a43, 0.62), v3(0x4a4b33, 0.62), v3(0x433b2c, 0.62), v3(0x2e3027, 0.62)) },      // khaki, olive, brown, dark olive: kept muted and green (a warmer tan turns mustard in the dawn sun)
    cordura: { tile: 0.6, bump: 0.6, src: `
      vec2 q = uv * 180.0, f = fract(q) - 0.5; float over = mod(floor(q.x) + floor(q.y), 2.0), wv = mix(1.0 - 4.0 * f.x * f.x, 1.0 - 4.0 * f.y * f.y, over);
      float n = fbm(uv, vec2(6.0), 4), f2 = fbm(uv + 0.4, vec2(23.0), 3), soil = smoothstep(0.55, 0.85, fbm(uv + 0.13, vec2(4.0), 5));
      vec3 c = vec3(0.62) * (0.93 + 0.07 * wv) * (0.86 + 0.28 * n) * (0.94 + 0.12 * f2);
      s.tint = 1.0; s.alb = mix(c, c * vec3(0.8, 0.72, 0.58), soil * 0.8); s.r = 0.72 + 0.1 * (1.0 - wv) + 0.08 * soil; s.h = 0.5 + 0.12 * wv + 0.12 * n; s.ao = 0.94 + 0.06 * wv;` },
    /* boots, masks, pads, radios: one surface for greased leather and moulded rubber alike. A grain too fine to see past arm's
       length, soft dents, worn paler in patches, scuffed, dust in the low places */
    hide: { tile: 0.25, bump: 0.5, src: `
      vec3 v = voro(uv, vec2(120.0)); float gr = smoothstep(0.03, 0.2, v.y - v.x), n = fbm(uv, vec2(5.0), 4), d = fbm(uv + 0.37, vec2(11.0), 3);
      float sc = smoothstep(0.62, 0.8, fbm(uv + 0.2, vec2(34.0, 5.0), 3)) * smoothstep(0.5, 0.66, fbm(uv + 0.9, vec2(4.0), 3)), worn = smoothstep(0.52, 0.75, n), dust = smoothstep(0.55, 0.8, fbm(uv + 0.55, vec2(3.0), 5));
      s.tint = 1.0; s.alb = vec3(0.57) * (0.93 + 0.07 * gr) * (0.86 + 0.24 * d) * (1.0 + 0.16 * worn + 0.22 * sc); s.alb = mix(s.alb, s.alb * vec3(1.05, 0.94, 0.8), dust * 0.6);
      s.r = 0.56 + 0.12 * d + 0.12 * dust - 0.08 * worn + 0.1 * sc; s.h = 0.4 + 0.07 * gr + 0.3 * n + 0.12 * d - 0.05 * sc; s.ao = 0.94 + 0.06 * gr;` },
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
      float cz = abs(2.0 * fbm(w + 0.43, vec2(8.0), 4) - 1.0), cz2 = abs(2.0 * fbm(w + 0.71, vec2(15.0), 3) - 1.0), wr = (1.0 - smoothstep(0.0, 0.3, cz)) * 0.7 + (1.0 - smoothstep(0.0, 0.26, cz2)) * 0.3;
      c *= (0.84 + 0.24 * fade) * (0.92 + 0.14 * fine) * (1.0 - 0.07 * rip) * (1.0 - 0.3 * grime) * (1.05 - 0.2 * wr);
      c = mix(c, c * vec3(0.6, 0.54, 0.44), dirt * 0.85); c = mix(c, c * vec3(0.45, 0.45, 0.47), soot * 0.5); c = mix(c, c * vec3(0.76, 0.78, 0.83), wet * 0.65);
      s.tint = 0.0; s.alb = c; s.r = 0.92 - 0.06 * dirt - 0.1 * wet; s.h = 0.55 + 0.05 * rip + 0.08 * fine + 0.03 * b1 - 0.03 * tw - 0.4 * wr; s.ao = 1.0 - 0.05 * rip - 0.2 * wr;` },
    olive_w: { tile: 1.2, bump: 0.5, src: `
      vec2 q = uv * 230.0; float tw = fract((q.x + q.y) * 0.5), rib = smoothstep(0.15, 0.5, tw) * (1.0 - smoothstep(0.65, 0.95, tw));      // the twill's diagonal ribs
      float n1 = fbm(uv, vec2(4.0), 4), n2 = fbm(uv + 0.4, vec2(13.0), 3), fine = pn(uv * 512.0, vec2(512.0)), fade = smoothstep(0.45, 0.75, fbm(uv + 0.6, vec2(5.0), 4));
      vec3 c = mix(${v3(0x4e4d34, 0.62)}, ${v3(0x43442e, 0.62)}, n1) * (0.9 + 0.12 * n2) * (0.94 + 0.1 * fine) * (0.95 + 0.07 * rib);
      float cz = abs(2.0 * fbm(uv + 0.43, vec2(8.0), 4) - 1.0), cz2 = abs(2.0 * fbm(uv + 0.71, vec2(15.0), 3) - 1.0), wr = (1.0 - smoothstep(0.0, 0.3, cz)) * 0.7 + (1.0 - smoothstep(0.0, 0.26, cz2)) * 0.3;
      c = mix(c, ${v3(0x66634a, 0.62)}, fade * 0.45) * (1.05 - 0.22 * wr);
      float dirt = smoothstep(0.52, 0.8, fbm(uv + 0.77, vec2(3.0), 5)), wet = smoothstep(0.58, 0.76, fbm(uv + 0.41, vec2(4.0), 4));
      c = mix(c, c * vec3(0.78, 0.72, 0.62), dirt * 0.7); c *= 1.0 - 0.3 * wet;
      s.tint = 0.0; s.alb = c; s.r = 0.88 - 0.06 * dirt - 0.12 * wet; s.h = 0.55 + 0.06 * rib + 0.06 * fine - 0.4 * wr; s.ao = 0.97 + 0.03 * rib - 0.2 * wr;` }
  });

  /* ---- materials (made the first time a soldier is built, behind the loading screen). kit_hard is the hide family
     above in white, so boots, gloves' palms, pads, masks, goggle frames, headsets, radios and buckles all take their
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
      mk('kit_nylon_w', 'cordura', { wet: 0.45, macro: 0.15, fr: 0.6 }); mk('kit_hard_w', 'hide', { r: 1.12, wet: 0.5, macro: 0.1, fr: 0.25 }); }
    else { mk('kit_camo_e', 'camo_e', { wet: 0.4, macro: 0.2 }); mk('kit_camo_f', 'camo_f', { wet: 0.4, macro: 0.2 });
      mk('kit_nylon', 'cordura', { wet: 0.45, macro: 0.15 }); mk('kit_hard', 'hide', { r: 1.12, wet: 0.5, macro: 0.1 }); }
    // the photo-real bodies' cloth in the same camouflage (real.js)
    if (MO.real) MO.real.mats(W ? [{ name: 'real_kit_snow_e', fam: 'snow_e', frost: FROST(1.2) }, { name: 'real_kit_olive_w', fam: 'olive_w', frost: FROST(1.2) }] : [{ name: 'real_kit_camo_e', fam: 'camo_e' }, { name: 'real_kit_camo_f', fam: 'camo_f' }]);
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
     ears), flare (the old flared shape in a cover), peaked (an officer's peaked cap, crown: its pale top), boonie (wide soft brim). nvg: 4 or 2 tubes,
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
      { side: 'e', helm: 'peaked', face: 'scarf', eyes: 'glasses', vest: 'rig', back: 'radio', belt: 'battle', holster: 1,
        gear: 0x3c3e38, hard: 0x262725, cover: 0x3a3d35, crown: 0x8b8e7c, bala: 0x2e302c, lens: 0x4a5a6c, boot: 0x1e1e1e, paint: 1 },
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
  /* G.next: WWII Frontline: Crossroads: the next figure made wears this kit (an outfit from the Locker, looks-mp.js: its number + 100) */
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
      { cover2: 0x5f5a52, gear: 0x666962, bala: 0xa19f97, paint: 0, mic: 0, holster: 0, boot: 0x75756f, glove: 0x8c8e88, mitt: 1, smock: 0.74, hood: 1 },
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
  /* (the shapes themselves are in body.js: lofts, cushions, straps, pouches) */
  /* smooth normals for a part whose points have been moved, by where they stand: points that lie together share theirs */
  const renormal = (q) => { const P = q.P, N = q.N, H = new Map(), key = (i) => Math.round(P[i] * 2e4) + ',' + Math.round(P[i + 1] * 2e4) + ',' + Math.round(P[i + 2] * 2e4), K = []; for (let i = 0; i < P.length; i += 9) { const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2], vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (let k = 0; k < 9; k += 3) { const h = key(i + k); K.push(h); const e = H.get(h) || H.set(h, [0, 0, 0]).get(h); e[0] += x; e[1] += y; e[2] += z; } }
    for (let i = 0; i < P.length; i += 3) { const e = H.get(K[i / 3]), l = Math.hypot(e[0], e[1], e[2]) || 1; N[i] = e[0] / l; N[i + 1] = e[1] / l; N[i + 2] = e[2] / l; } };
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

  /* ---- dress a figure. c is the rig's builder and helpers (see rig() in enemy.js); K the loadout. Every piece is made at its
     finished size and laid on the surface it is worn on: the shirt (B.onTrunk), the head (B.skull) or the helmet (its own `at`), so
     straps lie on the shoulders and nothing hangs in the air. */
  G.dress = (c, K) => {
    const B = MO.body, NY = K.winter ? 'kit_nylon_w' : 'kit_nylon', HD = K.winter ? 'kit_hard_w' : 'kit_hard';      // (the winter kit's own materials: see the top)
    const b = c.b, J = c.J, lo = c.lo, on = c.on, F = K.side === 'f', U = G.uniform(K), hi = !lo;
    const put = (g, mat, m, cl, fl) => { b.add(g, mat, m, cl); const L = b.b[mat], q = L[L.length - 1]; q.raw = true; if (fl) Object.assign(q, fl); return q; };
    const xf = MO.xf, gc = col(NY, K.gear), gd = col(NY, K.gear, 0.72), gx = col(NY, K.gear, 0.5), hc = col(HD, K.hard), hd = col(HD, K.hard, 0.6), cv = col(NY, K.cover), lc = col(LN, K.lens), bc = col(NY, K.bala), web = col(NY, K.gear, 0.84);
    const NS = { ns: true }, seg = lo ? 0.6 : 1, N = (k) => Math.max(4, Math.round(k * seg));
    const BLv = (y0, y1, ns) => ({ bl: ['spine', y0, y1], ns: !!ns });      // shared with the spine below y1 (all of it below y0): a vest bends with the body
    const box = (mat, w, h, d, x, y, z, cl, o) => { o = o || {}; return put(o.ch ? MO.chamferBox(w, h, d, o.ch) : new THREE.BoxGeometry(w, h, d), mat, xf(x, y, z, o.rx, o.ry, o.rz), cl, o.fl); };
    const cyl = (mat, r1, r2, h, x, y, z, cl, o) => { o = o || {}; return put(new THREE.CylinderGeometry(r1, r2, h, N(o.n || 10), 1, !!o.open), mat, xf(x, y, z, o.rx, o.ry, o.rz), cl, o.fl); };
    const turn = (mat, pts, x, y, z, cl, o) => { o = o || {}; return put(MO.lathe(pts, N(o.n || 12)), mat, xf(x, y, z, o.rx, o.ry, o.rz, o.sx || 1, o.sy || 1, o.sz || 1), cl, o.fl); };
    const ball = (mat, r, x, y, z, sx, sy, sz, cl, n, m, fl) => put(new THREE.SphereGeometry(r, n || 8, m || 6), mat, xf(x, y, z, 0, 0, 0, sx, sy, sz), cl, fl);
    const pad = (mat, o, cl, fl) => { if (lo) o = Object.assign({}, o, { n: Math.max(4, Math.round((o.n || 12) * 0.5)), m: Math.min(o.m || 6, 4) }); return put(B.pad(o), mat, null, cl, fl); };
    const soft = (mat, w, h, d, x, y, z, cl, o) => { o = o || {}; return put(B.soft(w, h, d, { r: o.r || 0.01, puff: o.puff, sag: o.sag, lo: lo }), mat, xf(x, y, z, o.rx, o.ry, o.rz), cl, o.fl); };
    const cord = (mat, pts, r, cl, sg) => (lo && r < 0.004 && pts.length < 5 && !sg ? null : B.cord(b, mat, pts, r, cl, sg || (lo ? 3 : 5)));
    const ribbon = (mat, pts, w, t, cl, o, fl) => { const q = B.ribbon(b, mat, pts, w, t, cl, Object.assign({ m: lo ? Math.max(2, pts.length - 1) : 0 }, o)); if (fl) Object.assign(q, fl); return q; };
    /* a place on the shirt: the point `off` metres out from it at the angle a and height y, and the way it faces there */
    const seat = (a, y, off) => { const p = B.onTrunk(a, y, off), q0 = B.onTrunk(a - 0.03, y, off), q1 = B.onTrunk(a + 0.03, y, off); return { x: p[0], y: y, z: p[2], ry: Math.atan2(-(q1[2] - q0[2]), q1[0] - q0[0]) }; };
    const atX = (x, y) => { let a = x / 0.2; for (let i = 0; i < 6; i++) a += (x - B.onTrunk(a, y, 0)[0]) / 0.17; return a; };      // the angle at which the shirt's front is x to the side
    const over = (a0, a1, y0, y1, o) => Object.assign({ a0: a0, a1: a1, y0: y0, y1: y1, rx: 1, rz: 1, on: (a, y, off) => B.onTrunk(a, y, (o.off || 0.01) + off) }, o);      // a pad on the shirt
    /* a pouch sitting at the angle a on what is `off` from the shirt, its lid, its webbing loop or cord */
    const pouch = (a, y, off, w, h, d, cl, o) => { o = o || {}; const s = seat(a, y, off + d / 2), ry = s.ry + (o.ry || 0), nx = Math.sin(ry), nz = Math.cos(ry); soft(NY, w, h, d, s.x, y, s.z, cl, { r: o.r || 0.009, puff: o.puff === undefined ? 0.008 : o.puff, sag: 0.35, ry: ry, rz: o.rz, fl: o.fl });
      if (o.lid) { soft(NY, w * 1.05, h * o.lid, d * 0.5, s.x + nx * d * 0.3, y + h * (0.5 - o.lid * 0.45), s.z + nz * d * 0.3, o.lc || gd, { r: 0.006, puff: 0.007, sag: 0.6, ry: ry, rz: o.rz, fl: NS }); if (hi) box(HD, 0.012, 0.014, 0.004, s.x + nx * (d * 0.62 + 0.004), y + h * (0.5 - o.lid * 0.86), s.z + nz * (d * 0.62 + 0.004), hd, { ry: ry, fl: NS }); }
      return { x: s.x, y: y, z: s.z, ry: ry, nx: nx, nz: nz }; };
    /* rows of webbing sewn across a panel: a strip with a stitched-down bar every 4 cm */
    const rows = (a0, a1, ys, off, fl) => { if (lo) return; const len = (a1 - a0) * 0.17, m = Math.max(4, Math.round(len / 0.013)); for (const y of ys) put(B.pad(over(a0, a1, y, y + 0.02, { off: off, t: 0.0035, n: m, m: 2, e: 0.003, shade: (a) => (Math.round((a - a0) / (a1 - a0) * m) % 3 ? 1 : 0.62) })), NY, null, web, Object.assign({ ns: true }, fl)); };

    /* ===== the trunk. Plate carriers and chest rigs are padded panels over the shirt, joined by straps over the shoulders. */
    const vest = K.vest, plate = vest === 'plate' || vest === 'heavy', smg = c.kind === 's' && !F, PT = 0.036;      // (PT: how thick a plate bag is)
    const mag = (x, y, z, ry, w, h) => { soft(ST, w, h, 0.02, x, y, z, [1.1, 1.1, 1.1], { r: 0.004, puff: 0.002, ry: ry, fl: NS }); if (hi) for (const e of [-0.3, 0.3]) box(ST, w * 0.1, h * 0.8, 0.003, x + Math.cos(ry) * w * e + Math.sin(ry) * 0.0115, y, z - Math.sin(ry) * w * e + Math.cos(ry) * 0.0115, [0.7, 0.7, 0.7], { ry: ry, fl: NS }); };
    const strapUp = (x, off, w, cl, front, back) => { const L = []; for (const y of front) { const a = atX(x * (0.86 + 0.14 * sm(1.4, 1.5, y)), y), p = B.onTrunk(a, y, off(y)); L.push(p); }      // a strap up the front, over the shoulder and down the back
      L.push([x * 1.06, 1.5205, 0.034], [x * 1.1, 1.522, -0.012], [x * 1.06, 1.5165, -0.056]); for (const y of back) { const p = B.onTrunk(PI - atX(x * (0.86 + 0.14 * sm(1.4, 1.5, y)), y), y, off(y)); L.push(p); } return ribbon(NY, L, w, 0.0095, cl, { m: lo ? 8 : 20, fore: 1 }); };
    if (plate) {
      on('chest');
      const fTop = (a) => 1.452 - 0.055 * sm(0.26, 0.72, Math.abs(a)), bTop = (a) => 1.446 - 0.035 * sm(PI - 0.4, PI - 0.74, Math.abs(a)), low = (a) => 1.112 + 0.02 * sm(0.5, 0.76, Math.abs(a));
      pad(NY, over(-0.76, 0.76, low, fTop, { off: 0.008, t: PT, e: 0.022, n: 16, m: 10 }), gc, BLv(1.13, 1.3));      // the front plate bag, its top corners cut like the plate inside
      pad(NY, over(PI - 0.76, PI + 0.76, 1.12, bTop, { off: 0.008, t: PT - 0.004, e: 0.022, n: 16, m: 10 }), gc, BLv(1.13, 1.3));      // the back one
      rows(-0.6, 0.6, [1.29, 1.375], 0.008 + PT, BLv(1.13, 1.3, 1)); if (K.back !== 'hyd' && K.back !== 'pack' && K.back !== 'radio') rows(PI - 0.6, PI + 0.6, [1.17, 1.215, 1.26, 1.305, 1.35], 0.004 + PT, BLv(1.13, 1.3, 1));
      on('spine');
      for (const s of [-1, 1]) {      // the cummerbund round each side, rows of webbing on it
        const a0 = s > 0 ? 0.64 : -2.5, a1 = s > 0 ? 2.5 : -0.64; pad(NY, over(a0, a1, 1.062, 1.236, { off: 0.006, t: 0.014, e: 0.012, n: 14, m: 6 }), gd, BLv(1.0, 1.4)); rows(a0 + 0.12, a1 - 0.12, [1.082, 1.126, 1.17, 1.206], 0.019, BLv(1.0, 1.4)); }
      on('chest');
      for (const s of [-1, 1]) { strapUp(s * 0.094, (y) => 0.009 + 0.031 * sm(1.492, 1.41, y), 0.056, gc, [1.405, 1.43, 1.455, 1.478, 1.498], [1.496, 1.47, 1.44, 1.405]);
        if (hi) { const q = seat(atX(s * 0.083, 1.42), 1.42, 0.046); box(HD, 0.05, 0.024, 0.008, q.x, 1.42, q.z, hd, { ch: 0.003, ry: q.ry, rx: -0.3, fl: NS }); } }      // the strap's buckle
      ribbon(NY, [[-0.045, 1.43, -0.198], [-0.03, 1.452, -0.21], [0.03, 1.452, -0.21], [0.045, 1.43, -0.198]], 0.024, 0.006, gd, { face: [0, 0.5, -1] }, NS);      // drag handle
      // the front: magazine pouches side by side with the magazines' tops showing and a pull cord over each, a map pocket above, a plain patch on it
      const mags = smg ? 2 : 3, w = smg ? 0.056 : 0.068;
      for (let i = 0; i < mags; i++) { const a = atX((i - (mags - 1) / 2) * (w + 0.004), 1.2), q = pouch(a, 1.196, 0.004 + PT, w, 0.108, 0.04, gc, { r: 0.008, puff: 0.006, fl: BLv(1.13, 1.3) }); mag(q.x, 1.262, q.z - 0.003, q.ry, smg ? 0.036 : 0.054, 0.046);
        if (hi) { cord(HD, [[q.x + q.nx * 0.024, 1.215, q.z + q.nz * 0.024], [q.x + q.nx * 0.026, 1.262, q.z + q.nz * 0.022], [q.x + q.nx * 0.004, 1.293, q.z + q.nz * 0.004], [q.x - q.nx * 0.012, 1.27, q.z - q.nz * 0.012]], 0.0028, hd); box(NY, 0.014, 0.024, 0.004, q.x + q.nx * 0.027, 1.226, q.z + q.nz * 0.027, gx, { ry: q.ry, fl: NS }); } }
      { const q = seat(0, 1.338, 0.004 + PT + 0.012); soft(NY, 0.158, 0.078, 0.024, 0, 1.338, q.z, gd, { r: 0.008, puff: 0.007, sag: 0.3, rx: -0.04 }); box(NY, 0.07, 0.038, 0.003, -0.024, 1.345, q.z + 0.02, gx, { rx: -0.05, fl: NS }); if (hi) { ribbon(HD, [[-0.07, 1.369, q.z + 0.0135], [0, 1.371, q.z + 0.018], [0.07, 1.369, q.z + 0.0135]], 0.006, 0.003, hd, { face: [0, 0.3, 1] }, NS);
          cyl(HD, 0.0045, 0.0045, 0.075, 0.05, 1.352, q.z + 0.018, col(HD, F ? 0x4a5a3a : 0x5a5f55), { n: 6, fl: NS }); cyl(HD, 0.0045, 0.0045, 0.06, 0.062, 1.355, q.z + 0.016, hc, { n: 6, fl: NS }); } }      // (a pocket, its zip, two pens in the loops)
      if (vest === 'heavy') {      // a padded collar round the neck with a throat flap, and a flap over the groin
        pad(NY, { a0: -PI + 0.3, a1: PI - 0.3, y0: (a) => 1.512 + 0.004 * Math.cos(a), y1: (a) => 1.592 - 0.02 * Math.max(0, Math.cos(a)), rx: [0.112, 0.088], rz: [0.092, 0.083], cz: -0.004, t: 0.018, puff: 0.3, e: 0.018, n: 20, m: 7 }, gc);
        soft(NY, 0.105, 0.09, 0.02, 0, 1.492, 0.128, gc, { r: 0.009, puff: 0.01, rx: -0.5 });
        on('hips'); pad(NY, { a0: -0.52, a1: 0.52, y0: (a) => 0.845 + 0.05 * sm(0.2, 0.52, Math.abs(a)), y1: 0.992, rx: 0.176, rz: [0.158, 0.146], t: 0.02, puff: 0.2, e: 0.02, n: 10, m: 8 }, gc); if (hi) for (const y of [0.9, 0.94]) pad(NY, { a0: -0.4, a1: 0.4, y0: y, y1: y + 0.02, rx: 0.197, rz: 0.176, t: 0.003, e: 0.003, n: 9, m: 2 }, web, NS); on('chest'); }
    } else if (vest === 'rig') {
      on('chest');      // a chest rig over the shirt: a panel of pouches on the stomach, harness straps over the shoulders crossing on the back
      pad(NY, over(-0.98, 0.98, 1.1, (a) => 1.268 - 0.02 * sm(0.6, 0.98, Math.abs(a)), { off: 0.006, t: 0.018, e: 0.014, n: 16, m: 8 }), gc, BLv(1.1, 1.27));
      put(B.pad(over(0.95, PI * 2 - 0.95, 1.122, 1.156, { off: 0.006, t: 0.006, e: 0.005, n: N(20), m: 3 })), NY, null, gd, BLv(1.1, 1.27)); if (hi) { const q = seat(PI - 0.3, 1.139, 0.016); box(HD, 0.044, 0.036, 0.008, q.x, 1.139, q.z, hd, { ch: 0.003, ry: q.ry, fl: NS }); }
      for (const s of [-1, 1]) { const L = []; for (const [x, y] of [[0.092, 1.262], [0.095, 1.34], [0.097, 1.42], [0.099, 1.485]]) L.push(B.onTrunk(atX(s * x, y), y, 0.007)); L.push([s * 0.102, 1.518, 0.034], [s * 0.106, 1.519, -0.012], [s * 0.1, 1.512, -0.058]);
        for (const [x, y] of [[0.075, 1.475], [0.045, 1.42], [0.0, 1.345], [-0.06, 1.25], [-0.12, 1.16]]) L.push(B.onTrunk(PI - atX(s * x, y), y, s > 0 ? 0.007 : 0.011)); ribbon(NY, L, 0.044, 0.009, gc, { m: lo ? 11 : 28, fore: 1 }, BLv(1.1, 1.3));
        if (hi) { const q = seat(atX(s * 0.096, 1.32), 1.32, 0.018); box(HD, 0.05, 0.022, 0.007, q.x, 1.315, q.z, hd, { ch: 0.003, ry: q.ry, fl: NS }); } }
      soft(NY, 0.05, 0.05, 0.01, 0, 1.352, -B.trunk(1.35)[2] - 0.028, gd, { r: 0.006, puff: 0.004, ry: PI, fl: NS });
      const n = smg ? 3 : 4, w = smg ? 0.066 : 0.058;
      for (let i = 0; i < n; i++) { const a = atX((i - (n - 1) / 2) * (w + 0.003), 1.2), q = pouch(a, 1.198, 0.022, w, 0.112, 0.038, gc, { r: 0.008, puff: 0.007, fl: BLv(1.1, 1.27) }); mag(q.x, smg ? 1.284 : 1.266, q.z - 0.002, q.ry, smg ? 0.034 : 0.046, smg ? 0.07 : 0.044);
        if (hi) { cord(HD, [[q.x + q.nx * 0.024, 1.215, q.z + q.nz * 0.024], [q.x + q.nx * 0.024, 1.262, q.z + q.nz * 0.022], [q.x, smg ? 1.324 : 1.292, q.z], [q.x - q.nx * 0.014, 1.262, q.z - q.nz * 0.014]], 0.0026, hd); box(NY, 0.03, 0.012, 0.004, q.x + q.nx * 0.026, 1.168, q.z + q.nz * 0.027, gx, { ry: q.ry, fl: NS }); } }
      { const q = seat(0, 1.31, 0.02); soft(NY, 0.17, 0.066, 0.02, 0, 1.306, q.z, gd, { r: 0.007, puff: 0.007, sag: 0.4, rx: -0.03 }); }      // map pocket on top of the panel
      for (const a of [0.93, 1.32]) grenade(a, 1.176, 0.022); }      // both on his left, clear of his firing hand
    /* a grenade in a small open pouch, its cap and lever showing */
    function grenade(a, y, off) { const s = seat(a, y, off + 0.026); turn(NY, [[0, -0.045], [0.022, -0.044], [0.0285, -0.034], [0.0295, 0.0], [0.028, 0.03], [0.025, 0.031]], s.x, y, s.z, gc, { n: 12 }); turn(HD, [[0.0265, 0.02], [0.0265, 0.036], [0.021, 0.05], [0.011, 0.056], [0.0105, 0.068], [0, 0.07]], s.x, y, s.z, hc, { n: 10, fl: NS }); if (hi) { ribbon(ST, [[s.x, y + 0.072, s.z], [s.x + Math.sin(s.ry) * 0.022, y + 0.066, s.z + Math.cos(s.ry) * 0.022], [s.x + Math.sin(s.ry) * 0.029, y + 0.03, s.z + Math.cos(s.ry) * 0.029]], 0.009, 0.002, [1, 1, 1], { face: [Math.sin(s.ry), 0.6, Math.cos(s.ry)], m: 5 }, NS); } }
    // a radio on the back of the left hip (not with a radio on the back), its aerial up behind the shoulder and a cable to the front
    if (K.back !== 'radio') { on('spine'); const q = pouch(2.05, 1.15, plate ? 0.02 : 0.012, 0.072, 0.135, 0.046, gc, { r: 0.01, puff: 0.006 }), x = q.x, z = q.z; soft(HD, 0.06, 0.06, 0.038, x, 1.236, z, hc, { r: 0.006, puff: 0.001, ry: q.ry, fl: NS });
      if (hi) { const X = Math.cos(q.ry), Z = -Math.sin(q.ry); cyl(HD, 0.0075, 0.0075, 0.016, x - X * 0.016, 1.273, z - Z * 0.016, hd, { n: 8, fl: NS }); ribbon(NY, [[x + q.nx * 0.03, 1.2, z + q.nz * 0.03], [x + q.nx * 0.026, 1.25, z + q.nz * 0.026], [x, 1.272, z], [x - q.nx * 0.02, 1.25, z - q.nz * 0.02]], 0.016, 0.003, gd, { face: [q.nx, 0.7, q.nz] }, NS); }
      on('chest'); cord(HD, [[x - 0.008, 1.268, z], [x - 0.012, 1.42, z - 0.045], [x - 0.036, 1.56, z - 0.06], [x - 0.06, 1.66, z - 0.1]], 0.0036, hd, 5); ball(HD, 0.0055, x - 0.06, 1.66, z - 0.1, 1, 1, 1, hd, 5, 4, NS);
      if (hi) cord(HD, [[x - 0.02, 1.26, z + 0.02], B.onTrunk(1.2, 1.3, 0.012), B.onTrunk(0.95, 1.4, 0.012), B.onTrunk(0.62, 1.43, plate ? 0.05 : 0.014)], 0.0036, hd); }

    // ===== the back (on the back plate, or on the shirt under a chest rig's straps)
    on('chest'); const BZ = B.trunk(1.3)[2] + (plate ? 0.004 + PT : 0.016);
    if (K.back === 'hyd') { const z = -(BZ + 0.024); soft(NY, 0.2, 0.31, 0.046, 0, 1.28, z, gc, { r: 0.018, puff: 0.022, sag: 0.45, ry: PI, fl: BLv(1.13, 1.3) }); soft(NY, 0.205, 0.07, 0.03, 0, 1.405, z - 0.014, gd, { r: 0.012, puff: 0.012, sag: 0.5, ry: PI, fl: NS });
      if (hi) for (const y of [1.18, 1.31]) ribbon(NY, [[-0.104, y, z + 0.012], [-0.09, y, z - 0.03], [-0.04, y, z - 0.044], [0.04, y, z - 0.044], [0.09, y, z - 0.03], [0.104, y, z + 0.012]], 0.02, 0.004, gx, { oz: z + 0.03, m: 14 }, NS);
      cord(HD, [[-0.05, 1.42, z - 0.006], [-0.085, 1.5, z + 0.05], [-0.108, 1.533, -0.03], [-0.112, 1.526, 0.05], [-0.095, 1.47, 0.135], [-0.078, 1.4, 0.2], [-0.07, 1.36, 0.204]], 0.0062, hd, 6); if (hi) cyl(HD, 0.009, 0.007, 0.024, -0.07, 1.35, 0.206, hc, { n: 8, fl: NS }); }
    else if (K.back === 'pack') {      // an assault pack: body, lid, front pocket, side pockets, compression straps with their buckles, a rolled mat on top (ours carry more)
      const g = F ? 1 : 0.8, D = 0.18 * g, z = -(BZ + D / 2 - 0.004), W = 0.3 * g + 0.01, y0 = 1.27;
      soft(NY, W, 0.36 * g, D, 0, y0, z, gc, { r: 0.034, puff: 0.03 * g, sag: 0.5, ry: PI, fl: BLv(1.13, 1.3) }); soft(NY, W * 1.02, 0.09 * g, D * 1.06, 0, y0 + 0.165 * g, z - 0.006, gd, { r: 0.026, puff: 0.022, sag: 0.6, ry: PI });
      soft(NY, W * 0.72, 0.17 * g, 0.05 * g, 0, y0 - 0.06 * g, z - D / 2 - 0.034 * g, gc, { r: 0.018, puff: 0.02, sag: 0.5, ry: PI, fl: NS }); if (hi) soft(NY, W * 0.74, 0.05 * g, 0.03 * g, 0, y0 + 0.022 * g, z - D / 2 - 0.048 * g, gd, { r: 0.01, puff: 0.012, sag: 0.5, ry: PI, fl: NS });
      for (const s of [-1, 1]) { soft(NY, 0.11 * g, 0.2 * g, 0.052, s * (W / 2 + 0.022), 1.22, z + 0.012, gd, { r: 0.016, puff: 0.014, sag: 0.5, ry: s * PI / 2 });
        if (F && hi) turn(HD, [[0, 0.075], [0.026, 0.07], [0.032, 0.055], [0.033, 0.0]], s * (W / 2 + 0.024), 1.275, z + 0.012, hc, { n: 12, fl: NS });      // a bottle in each side pocket
        if (hi) { ribbon(NY, [[s * 0.075 * g, y0 + 0.2 * g, z + D * 0.3], [s * 0.078 * g, y0 + 0.212 * g, z - D * 0.2], [s * 0.078 * g, y0 + 0.15 * g, z - D * 0.62 - 0.012], [s * 0.076 * g, y0 + 0.05 * g, z - D * 0.62 - 0.03], [s * 0.074 * g, y0 - 0.02, z - D * 0.62 - 0.045 * g]], 0.02, 0.004, gx, { face: [0, 0.4, -1], m: 12 }, NS); box(HD, 0.026, 0.028, 0.008, s * 0.077 * g, y0 + 0.085 * g, z - D * 0.62 - 0.028, hd, { ch: 0.003, rx: -0.15, fl: NS });
          for (const y of [y0 - 0.07 * g, y0 + 0.06 * g]) ribbon(NY, [[s * W * 0.47, y, z + D * 0.42], [s * (W * 0.5 + 0.052), y + 0.004, z + 0.012], [s * W * 0.46, y + 0.004, z - D * 0.52]], 0.018, 0.003, gx, { oz: z, m: 8 }, NS); } }
      ribbon(NY, [[-0.04, y0 + 0.19 * g, z + D * 0.44], [-0.028, y0 + 0.215 * g, z + D * 0.47], [0.028, y0 + 0.215 * g, z + D * 0.47], [0.04, y0 + 0.19 * g, z + D * 0.44]], 0.022, 0.006, gx, { face: [0, 0.3, 1] }, NS);
      if (F) { const rz = z + 0.01, ry = 1.505, c2 = col(NY, K.bala, 0.8), cd = col(NY, K.bala, 0.5); turn(NY, [[0, -0.186], [0.02, -0.188], [0.024, -0.183], [0.04, -0.188], [0.05, -0.185], [0.056, -0.176], [0.054, -0.1], [0.05, -0.088], [0.055, -0.07], [0.0565, 0], [0.055, 0.07], [0.05, 0.088], [0.054, 0.1], [0.056, 0.176], [0.05, 0.185], [0.04, 0.188], [0.024, 0.183], [0.02, 0.188], [0, 0.186]].reverse(), 0, ry, rz, c2, { rz: PI / 2, n: 14 });
        for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 2 * PI; L.push([s * 0.088, ry + Math.cos(a) * 0.053, rz + Math.sin(a) * 0.053]); } if (hi) { const q = B.ribbon(b, NY, L, 0.02, 0.004, cd, { m: 14, face: null, ox: s * 0.088, oz: rz }); q.ns = true; } } } }
    else if (K.back === 'radio') {      // a radio set on the back with a tall whip aerial: the leader, picked out by his outline
      const z = -(BZ + 0.052); soft(NY, 0.23, 0.29, 0.108, 0, 1.275, z, gc, { r: 0.02, puff: 0.014, sag: 0.4, ry: PI, fl: BLv(1.13, 1.3) }); box(HD, 0.206, 0.062, 0.096, 0, 1.447, z, hc, { ch: 0.012 });
      soft(NY, 0.15, 0.1, 0.03, -0.02, 1.215, z - 0.07, gd, { r: 0.012, puff: 0.012, sag: 0.5, ry: PI, fl: NS });
      if (hi) { for (const x of [-0.085, -0.02, 0.03]) { cyl(HD, 0.0125, 0.0135, 0.016, x, 1.485, z + 0.012, hd, { n: 10, fl: NS }); box(HD, 0.003, 0.003, 0.018, x, 1.494, z + 0.018, col(HD, 0xb8b4a4), { fl: NS }); } ribbon(NY, [[-0.05, 1.466, z + 0.044], [-0.04, 1.51, z + 0.036], [0.04, 1.51, z + 0.036], [0.05, 1.466, z + 0.044]], 0.022, 0.005, gx, { face: [0, 0.4, 1] }, NS);
        for (const s of [-1, 1]) { ribbon(NY, [[s * 0.07, 1.48, z - 0.02], [s * 0.072, 1.46, z - 0.055], [s * 0.072, 1.38, z - 0.066], [s * 0.07, 1.2, z - 0.072], [s * 0.068, 1.14, z - 0.05]], 0.022, 0.004, gx, { face: [0, 0.3, -1], m: 12 }, NS); box(HD, 0.028, 0.03, 0.008, s * 0.072, 1.37, z - 0.07, hd, { ch: 0.003, fl: NS }); } }
      turn(HD, [[0.018, -0.03], [0.018, -0.01], [0.0125, 0.0], [0.0115, 0.03], [0.0065, 0.04]], 0.075, 1.505, z - 0.02, hd, { n: 8, fl: NS }); cord(HD, [[0.075, 1.53, z - 0.02], [0.083, 1.76, z - 0.036], [0.092, 2.0, z - 0.06], [0.106, 2.2, z - 0.1]], 0.0034, hd, 4);
      if (hi) { cord(HD, [[-0.085, 1.49, z + 0.03], [-0.105, 1.545, z + 0.07], [-0.116, 1.532, -0.02], [-0.114, 1.5, 0.08], [-0.095, 1.45, 0.13], [-0.085, 1.41, 0.17]], 0.0045, hd); soft(HD, 0.034, 0.07, 0.026, -0.086, 1.39, B.trunk(1.39)[1] + (plate ? 0.056 : 0.022), hc, { r: 0.008, puff: 0.002, rx: 0.1, fl: NS }); } }      // (the handset, clipped to the front strap)

    // ===== the belt: padded, with an inner belt and buckle at the front, pouches round it
    on('spine');
    const BW = K.belt === 'battle', ring = (y0, y1, off, t, a0, a1, n) => ({ a0: a0, a1: a1, y0: y0, y1: y1, rx: 0.166 + off, rz: 0.129 + off, t: t, e: 0.008, n: n || 26, m: 5 });
    if (BW) { pad(NY, ring(0.98, 1.052, 0.006, 0.016, 0.36, PI * 2 - 0.36), gd); if (hi) put(B.pad({ a0: 0.5, a1: PI * 2 - 0.5, y0: 1.006, y1: 1.03, rx: 0.189, rz: 0.152, t: 0.004, e: 0.003, n: 40, m: 2, shade: (a) => (Math.round((a - 0.5) / (PI * 2 - 1) * 40) % 3 ? 1 : 0.62) }), NY, null, web, NS); }
    else pad(NY, ring(0.992, 1.037, 0.005, 0.009, 0.2, PI * 2 - 0.2), gc);
    put(B.pad(Object.assign(ring(1.003, 1.035, 0.004, 0.007, -0.5, 0.5, N(10)), { e: 0.004, m: 3 })), HD, null, hd); box(HD, 0.052, 0.04, 0.012, 0, 1.019, 0.144, hc, { ch: 0.004, fl: NS }); if (hi) for (const x of [-0.013, 0.013]) box(HD, 0.007, 0.024, 0.004, x, 1.019, 0.151, hd, { fl: NS });
    const onBelt = (a, w, h, d, y, o) => { o = o || {}; const r = BW ? 0.02 : 0.012, x = Math.sin(a) * (0.168 + r + d / 2), z = Math.cos(a) * (0.131 + r + d / 2); soft(NY, w, h, d, x, y, z, o.c || gc, { r: o.r || 0.009, puff: o.puff === undefined ? 0.008 : o.puff, sag: 0.5, ry: a, rz: o.rz });
      if (o.lid) { soft(NY, w * 1.05, h * 0.42, d * 0.5, x + Math.sin(a) * d * 0.3, y + h * 0.31, z + Math.cos(a) * d * 0.3, gd, { r: 0.006, puff: 0.006, sag: 0.6, ry: a, rz: o.rz, fl: NS }); if (hi) box(HD, 0.013, 0.013, 0.004, x + Math.sin(a) * (d * 0.56 + 0.007), y + h * 0.16, z + Math.cos(a) * (d * 0.56 + 0.007), hd, { ry: a, fl: NS }); } return [x, z]; };
    if (BW) { const [mx, mz] = onBelt(-2.35, 0.13, 0.09, 0.05, 0.985, { puff: 0.012, r: 0.014 }), n = [Math.sin(-2.35), Math.cos(-2.35)]; if (hi) for (const e of [-0.045, 0.045]) ribbon(NY, [[mx + n[1] * e + n[0] * 0.02, 1.032, mz - n[0] * e + n[1] * 0.02], [mx + n[1] * e + n[0] * 0.038, 0.985, mz - n[0] * e + n[1] * 0.038], [mx + n[1] * e + n[0] * 0.02, 0.938, mz - n[0] * e + n[1] * 0.02]], 0.016, 0.003, gx, { m: 6 }, NS); box(HD, 0.018, 0.034, 0.006, mx + n[0] * 0.042, 1.0, mz + n[1] * 0.042, col(HD, 0x7a2a1c), { ry: -2.35, fl: NS });      // first-aid pouch and its pull tab
      onBelt(2.5, 0.1, 0.1, 0.04, 0.955, { c: gd, r: 0.018, puff: 0.014, rz: 0.12 });      // the dump pouch, folded
      if (K.vest !== 'rig') { on('spine'); const a = 0.95, x = Math.sin(a) * 0.225, z = Math.cos(a) * 0.188; turn(NY, [[0, -0.045], [0.022, -0.044], [0.0285, -0.034], [0.0295, 0], [0.028, 0.034], [0.025, 0.035]], x, 0.992, z, gc, { n: 12 }); turn(HD, [[0.0265, 0.024], [0.0265, 0.04], [0.021, 0.054], [0.011, 0.06], [0.0105, 0.072], [0, 0.074]], x, 0.992, z, hc, { n: 10, fl: NS }); } }
    for (const k of [0, 1]) { onBelt(1.4 + k * 0.2, 0.037, 0.078, 0.026, 0.985, { puff: 0.004 }); }      // pistol magazine pouches
    if (F) onBelt(-1.5, 0.085, 0.12, 0.05, 0.965, { c: gc, lid: 1, r: 0.018, puff: 0.012 });      // canteen pouch

    /* ===== winter: the smock (or the greatcoat) hangs from under the belt to mid-thigh (to the knee): B.skirt. Its hood is down,
       bunched round the back of the collar. The greatcoat has a deep pile collar over the shoulders and a double row of buttons. */
    if (K.smock || K.coat) { on('hips');
      const hem = K.coat || K.smock, long = !!K.coat, top = 1.01;
      B.skirt({ b: b, BI: c.BI, lo: lo, U: U }, { hem: hem, top: top, rx: [long ? 0.285 : 0.226, 0.171], rz: [long ? 0.222 : 0.172, 0.135], keep: long ? 0.78 : 0.62, folds: long ? 0.013 : 0.008, col: 0.97 });
      if (long) for (const y of [0.9, 0.78, 0.66]) for (const x of [-0.008, 0.075]) { const v = (top - y) / (top - hem), rz = lerp(0.135, 0.222, Math.pow(v, 0.85)) + 0.014, z = rz - x * x * 1.6, q = put(new THREE.SphereGeometry(0.0095, 7, 5), HD, xf(x, y, z, 0, 0, 0, 1, 1, 0.5), hc, NS), kp = 0.78 * sm(top, hem, y) * 0.99; q.VB = new Uint8Array(q.P.length / 3).fill(c.BI.hips); q.V2 = new Uint8Array(q.P.length / 3).fill(c.BI.lTh); q.W = new Float32Array(q.P.length / 3).fill(1 - kp); } }      // buttons down the front of the skirt, on the left half
    if (K.hood) { on('chest'); const hq = pad(U, { a0: 1.75, a1: PI * 2 - 1.75, y0: (a) => 1.47 - 0.02 * Math.max(0, -Math.cos(a)), y1: 1.6, rx: [0.098, 0.084], rz: [0.1, 0.088], cz: -0.014, t: 0.034, puff: 0.5, e: 0.03, n: 18, m: 9 }, [0.92, 0.92, 0.92], NS); crumple(hq, 0.012, 17, 0.35);
      const h2 = soft(U, 0.19, 0.13, 0.05, 0, 1.462, -0.142, [0.86, 0.86, 0.86], { r: 0.022, puff: 0.022, sag: 0.5, ry: PI, rx: 0.12, fl: NS }); crumple(h2, 0.01, 19, 0.35); }
    if (K.coat) { on('chest');
      mottle(crumple(turn(NY, [[0.2, 1.402], [0.213, 1.42], [0.2, 1.462], [0.164, 1.5], [0.124, 1.528], [0.101, 1.565], [0.097, 1.598], [0.086, 1.608]], 0, 0, -0.006, col(NY, K.collar), { n: 26, sz: 0.76 }), 0.008, 46, 0.3), col(NY, K.collar, 0.6), 24, 0.5);
      for (const y of [1.352, 1.392]) for (const x of [-0.05, 0.06]) { const q = seat(atX(x, y), y, 0.012); put(new THREE.SphereGeometry(0.0095, 7, 5), HD, xf(q.x, y, q.z + 0.008, 0, 0, 0, 1, 1, 0.5), hc, NS); } }
    /* cloth or pile that is not smooth: every point pushed about by noise (by up to k, sc: lumps a metre) and shaded with it. Points that
       lie together move together */
    function crumple(q, k, sc, dark) { const P = q.P, C = q.C; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], n = MO.vnoise(x * sc + z * sc * 0.6 + 7.7, y * sc * 1.2 - z * sc * 0.8 + 2.2) - 0.5, m = MO.vnoise(z * sc * 1.1 - x * sc * 0.5 + 31, y * sc * 0.9 + x * sc + 12) - 0.5; P[i] += q.N[i] * k * (n + m); P[i + 1] += q.N[i + 1] * k * (n + m); P[i + 2] += q.N[i + 2] * k * (n + m); const s = 1 + (dark || 0) * (n + m) * 1.6; C[i] *= s; C[i + 1] *= s; C[i + 2] *= s; }
      renormal(q); return q; }

    // ===== limbs. Ours and theirs alike: a pocket and a plain patch on each upper arm, cargo pockets on the thighs.
    for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', x = J[n + 'Up'][0];
      on(n + 'Up'); const sy = s * PI / 2; soft(U, 0.082, 0.1, 0.012, x + s * 0.0735, 1.312, 0.004, [0.94, 0.94, 0.94], { r: 0.005, puff: 0.007, sag: 0.3, ry: sy, rx: 0.03, fl: NS }); if (hi) soft(U, 0.085, 0.026, 0.008, x + s * 0.0815, 1.353, 0.004, [0.84, 0.84, 0.84], { r: 0.003, puff: 0.004, ry: sy, fl: NS }); box(NY, 0.056, 0.044, 0.003, x + s * 0.0865, 1.312, 0.004, gx, { ry: sy, ch: 0.001, fl: NS });
      if (vest === 'heavy') {      // shoulder plates: a cap over the shoulder and two lames down the arm, all on the upper arm
        const cp = new THREE.SphereGeometry(1, N(16), N(8), s > 0 ? PI - 1.2 : -1.2, 2.4, 0.2, 1.3), P = cp.attributes.position; put(cp, NY, xf(x - s * 0.006, 1.43, 0, 0, 0, 0, 0.096, 0.092, 0.104), gc);
        for (const [y0, y1, r, t] of [[1.348, 1.424, 0.084, 0.013], [1.288, 1.36, 0.08, 0.011]]) pad(NY, { a0: s > 0 ? 0.2 : -PI + 0.2, a1: s > 0 ? PI - 0.2 : -0.2, y0: y0, y1: y1, cx: x, rx: r, rz: r + 0.006, t: t, puff: 0.15, e: 0.01, n: 14, m: 5 }, gd); if (hi) for (const a of [0.7, PI - 0.7]) ball(HD, 0.005, x + s * Math.sin(a) * 0.097, 1.34, Math.cos(a) * 0.103, 1, 1, 1, hc, 6, 4, NS); }
      if (K.elbow) { on(n + 'Fo'); const E = J[n + 'Fo'];      // elbow pad: a hard cap on a soft one behind the elbow, its straps round the arm
        knob(x, E[1] + 0.004, -0.058, 0.05, 0.066, 0.03, -1, K.pad ? col(HD, K.pad) : hc);
        if (hi) for (const [y, bn, r] of [[E[1] + 0.056, 'Up', 0.068], [E[1] - 0.052, 'Fo', 0.064]]) { on(n + bn); pad(NY, { a0: -PI, a1: PI, y0: y, y1: y + 0.018, cx: x, cz: -0.002, rx: r, rz: r * 1.1, t: 0.004, e: 0.003, n: 14, m: 3 }, gd, NS); } }      // (the strap above the elbow rides on the upper arm)
      on(n + 'Th'); const tx = J[n + 'Th'][0], L = B.legAt(0.65);
      if (!c.real) soft(U, 0.15, 0.17, 0.026, tx + s * (L[0] + 0.008), 0.64, 0.01, [0.92, 0.92, 0.92], { r: 0.01, puff: 0.012, sag: 0.6, ry: sy, rx: 0.05 }), soft(U, 0.156, 0.05, 0.014, tx + s * (L[0] + 0.024), 0.708, 0.01, [0.78, 0.78, 0.78], { r: 0.005, puff: 0.006, sag: 0.5, ry: sy, rx: 0.06, fl: NS }); if (hi && !c.real) for (const z of [-0.045, 0.065]) ball(HD, 0.005, tx + s * (L[0] + 0.034), 0.695, z, 0.6, 1, 1, hd, 6, 4, NS);
      if (K.knee) { on(n + 'Sh'); const Kn = J[n + 'Sh'];      // knee pad: a hard cap on a soft pad on the knee, straps above and below it
        knob(tx, Kn[1] + 0.006, 0.098, 0.058, 0.08, 0.034, 1, K.pad ? col(HD, K.pad) : hc);
        for (const [y, bn] of K.legging ? [[Kn[1] + 0.052, 'Th']] : [[Kn[1] + 0.052, 'Th'], [Kn[1] - 0.078, 'Sh']]) {      // (the strap under the knee is under a legging)
          const A = B.legAt(y + 0.01); on(n + bn); pad(NY, { a0: 0.55, a1: PI * 2 - 0.55, y0: y, y1: y + 0.024, cx: tx, cz: A[2], rx: A[0] + 0.004, rz: A[1] + 0.004, t: 0.005, e: 0.004, n: 16, m: 3 }, gd, NS); } } }      // (the strap above the knee rides on the thigh)
    if (F && !K.legging) for (const s of [1, -1]) { const n = s > 0 ? 'l' : 'r', x = J[n + 'Sh'][0], bt = col(HD, K.boot, 0.9); on(n + 'Sh');      // ours: two buckled straps round the top of each boot
      pad(HD, { a0: -PI, a1: PI, y0: 0.178, y1: 0.256, cx: x, cz: -0.002, rx: [0.0585, 0.0625], rz: [0.0705, 0.0725], t: 0.004, e: 0.004, n: 20, m: 4 }, bt, NS); if (hi) for (const y of [0.193, 0.226]) { pad(HD, { a0: s > 0 ? -0.2 : -PI, a1: s > 0 ? PI : 0.2, y0: y, y1: y + 0.013, cx: x, cz: -0.002, rx: 0.0635, rz: 0.0755, t: 0.003, e: 0.002, n: 10, m: 2 }, col(HD, K.boot, 0.62), NS); box(ST, 0.004, 0.018, 0.018, x + s * 0.0665, y + 0.0065, 0.012, [1.6, 1.5, 1.3], { ch: 0.001, fl: NS }); } }
    /* a hard cap over a soft pad, facing front (d 1) or back (-1): ridged down the middle, a rim round it */
    function knob(x, y, z, rx, ry, rz, d, cl) { const m = N(14), k = N(9), bone = b.bone, R = (f, off) => { const p = []; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, sx = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.82), sq = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.82); p.push([x + sx * rx * f, y + sq * ry * f, z + d * (rz * Math.sqrt(Math.max(0, 1 - f * f * 0.98)) + off + 0.0045 * Math.exp(-Math.pow(sx * f * 3.4, 2)) * (f < 0.8 ? 1 : 0))]); } return p; };
      const rg = (f, off, sh) => ({ p: R(f, off), sh: sh === undefined ? 1 : sh, b: [bone, bone], w: 1 }); B.loft(b, NY, [rg(1.13, -0.018, 0.6), rg(1.14, -0.008), rg(1.0, 0.001), rg(0.8, 0.0)], { col: gd, flip: d < 0, ns: true });
      B.loft(b, HD, (lo ? [[1.0, 0], [0.8, 0.006], [0.45, 0.006], [0.1, 0.006]] : [[1.02, -0.004], [1.03, 0.003], [0.97, 0.0075], [0.88, 0.0055], [0.7, 0.006], [0.5, 0.006], [0.3, 0.006], [0.08, 0.006]]).map((q, i) => rg(q[0], q[1], i === 3 && hi ? 0.78 : 1)), { col: cl, caps: [0, 1], flip: d < 0, SH: B.plain([rg(1, 0), rg(0.3, 0.006)], { caps: [0, 1], flip: d < 0 }) }); }
    if (K.holster) { on('rTh'); const tx = J.rTh[0] - B.legAt(0.73)[0] - 0.006;      // pistol in a holster on a platform on the right thigh, two straps round the leg
      soft(NY, 0.115, 0.2, 0.016, tx - 0.004, 0.72, 0.012, gd, { r: 0.007, puff: 0.004, ry: -PI / 2 });
      const sh = MO.extrude([[-0.03, 0.09], [0.034, 0.088], [0.038, 0.045], [0.028, 0.03], [0.024, -0.075], [0.012, -0.092], [-0.012, -0.092], [-0.024, -0.075], [-0.034, 0.03]], 0.03, null, 0.004); put(sh, HD, xf(tx - 0.032, 0.732, 0.02, 0, -PI / 2, 0), hc); if (hi) box(HD, 0.004, 0.1, 0.012, tx - 0.052, 0.72, 0.022, hd, { fl: NS });
      const gr = MO.extrude([[-0.02, 0.0], [0.016, 0.004], [0.004, 0.066], [-0.006, 0.072], [-0.034, 0.066], [-0.036, 0.056]], 0.024, null, 0.003); put(gr, HD, xf(tx - 0.032, 0.812, 0.012, 0, -PI / 2, 0), hd, NS); if (hi) ribbon(NY, [[tx - 0.013, 0.8, 0.03], [tx - 0.02, 0.852, 0.022], [tx - 0.044, 0.852, 0.022], [tx - 0.052, 0.8, 0.03]], 0.018, 0.003, gx, { face: [0, 1, 0.4] }, NS);
      for (const y of [0.76, 0.665]) { const A = B.legAt(y + 0.012); pad(NY, { a0: -PI, a1: PI, y0: y, y1: y + 0.025, cx: J.rTh[0], cz: A[2], rx: A[0] + 0.004, rz: A[1] + 0.004, t: 0.005, e: 0.004, n: 20, m: 3 }, gd, NS); }
      ribbon(NY, [[tx - 0.004, 0.81, 0.012], [tx - 0.006, 0.88, 0.01], [tx + 0.022, 0.985, 0.0]], 0.034, 0.005, gd, { ox: J.rTh[0] }); }

    // ===== the head. The head is at 1.53 (its bone); the skull's top at 1.78, eyes at 1.672. What is worn on the face lies on B.skull.
    on('head');
    // (ours, with a photo-real face: the scarf is pulled down round the neck and the goggles are up on the helmet, so you can see who he is)
    const face = K.face, masked = face !== 'scarf', bare = c.face && F, eyes = bare && K.eyes === 'goggles' ? null : K.eyes, EY = 1.672, HY = 1.672;
    const onHead = (a, y, off) => { const p = B.skull(a, y, 1), l = Math.hypot(p[0], p[2]) || 1; return [p[0] + p[0] / l * off, y, p[2] + p[2] / l * off]; };
    const overH = (a0, a1, y0, y1, o) => Object.assign({ a0: a0, a1: a1, y0: y0, y1: y1, rx: 1, rz: 1, r: 0.095, on: (a, y, off) => onHead(a, y, (o.off || 0) + off) }, o);
    const disc = (mat, pts, x, y, z, tx, ty, cl, n, fl) => put(MO.lathe(pts, N(n || 14)), mat, new THREE.Matrix4().makeRotationY(ty).multiply(new THREE.Matrix4().makeRotationX(PI / 2 + tx)).setPosition(x, y, z), cl, fl);      // a turned part whose axis points out of the face (tx: tipped down, ty: turned to his left)
    if (masked) {      // a balaclava over the whole head (the mask, if any, goes over it)
      B.head({ b: b, BI: c.BI, lo: lo, mat: NY, col: bc, cover: 1 }); on('head');
      if (face === 'bala') pad(HD, overH(-0.62, 0.62, EY - 0.017, EY + 0.015, { off: 0.0005, t: 0.0015, n: 10, m: 4, e: 0.003 }), col(HD, 0x0e0e0e), NS);
      if (hi && face !== 'gas') { const L = []; for (const y of [1.56, 1.6, 1.65, 1.7]) L.push(onHead(PI, y, 0.0015)); ribbon(NY, L, 0.005, 0.0015, col(NY, K.bala, 0.6), { m: 6 }, NS); }      // the seam behind
      if (K.gaiter) {      // winter: a thick knit gaiter round the neck over the balaclava, its ribs in the shading
        const q = crumple(turn(NY, [[0.07, 1.494], [0.088, 1.503], [0.096, 1.52], [0.0935, 1.536], [0.0985, 1.55], [0.095, 1.568], [0.097, 1.584], [0.09, 1.602], [0.081, 1.613], [0.072, 1.617]], 0, 0, 0.006, col(NY, K.gaiter), { n: 24, sz: 1.05, fl: Object.assign({ bl: ['chest', 1.52, 1.575] }, NS) }), 0.006, 34, 0.4);
        for (let i = 0; i < q.C.length; i += 3) { const k = 0.86 + 0.14 * Math.cos(Math.atan2(q.P[i], q.P[i + 2]) * 48); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } } }
    else {      // a scarf over the nose and mouth, wound round the neck, its knot behind; the face above is the figure's own (rig())
      const sc = bc, sd = col(NY, K.bala, 0.75), fold = (q, k) => { for (let i = 0; i < q.C.length; i += 3) { const a = Math.atan2(q.P[i], q.P[i + 2]), v = Math.abs(Math.sin(q.P[i + 1] * 150 + Math.sin(a * 2 + 0.7) * 2.2 + 0.6)); for (let h = 0; h < 3; h++) q.C[i + h] *= 0.72 + 0.28 * Math.pow(v, 0.6); } return q; };
      const wave = (a, y) => 0.0042 * (Math.pow(Math.abs(Math.sin(y * 150 + Math.sin(a * 2 + 0.7) * 2.2 + 0.6)), 0.7) - 0.6);      // (the scarf's folds run round the head, dipping and rising)
      if (!bare) fold(put(B.pad({ a0: -PI, a1: PI, y0: (a) => 1.556, y1: (a) => 1.6565 - 0.03 * sm(0.5, 1.7, Math.abs(a)) + 0.006 * Math.exp(-a * a * 14), rx: 1, rz: 1, r: 0.09, n: hi ? N(28) : 28, m: hi ? 11 : 7, t: 0.011, e: 0.008, on: (a, y, off) => onHead(a, y, off + (hi ? wave(a, y) * sm(0, 0.006, off) : sm(0, 0.006, off) * 0.003)) }), NY, null, sc, { bl: ['chest', 1.53, 1.58] }));
      crumple(turn(NY, [[0.07, 1.5], [0.09, 1.508], [0.1, 1.524], [0.0985, 1.538], [0.092, 1.546], [0.098, 1.556], [0.096, 1.572], [0.086, 1.585], [0.076, 1.588]], 0, 0, 0.01, sc, { n: 24, sz: 1.06, fl: { bl: ['chest', 1.52, 1.58] } }), 0.012, 30, 0.7);
      crumple(soft(NY, 0.05, 0.042, 0.034, 0, 1.592, -0.108, sd, { r: 0.014, puff: 0.006, fl: NS }), 0.006, 60, 0.5); for (const [x, z, rz] of [[0.016, 0.05, 0.16], [-0.014, 0.075, -0.2]]) crumple(soft(NY, 0.036, 0.088, 0.008, x, 1.545, -0.118 - z * 0.06, sd, { r: 0.003, puff: 0.003, rx: 0.2, rz: rz, fl: NS }), 0.008, 40, 0.5);
      if (K.winter) {      // winter: a thick wool scarf, wound a second time round the neck, its two ends hanging down the chest
        crumple(turn(NY, [[0.082, 1.494], [0.104, 1.5], [0.114, 1.515], [0.111, 1.533], [0.1, 1.546], [0.088, 1.55]], 0, 0, 0.014, sd, { n: 24, sz: 1.08, fl: Object.assign({ bl: ['chest', 1.51, 1.56] }, NS) }), 0.012, 26, 0.7);
        on('chest'); const zf = B.trunk(1.38)[1] + (K.vest === 'rig' ? 0.03 : 0.062);
        crumple(ribbon(NY, [[0.03, 1.528, 0.095], [0.056, 1.49, zf - 0.03], [0.066, 1.43, zf], [0.07, 1.34, zf + 0.004]], 0.064, 0.012, sc, { m: lo ? 4 : 12 }, NS), 0.007, 30, 0.6); crumple(ribbon(NY, [[-0.02, 1.525, 0.1], [-0.03, 1.48, zf - 0.02], [-0.036, 1.4, zf + 0.002]], 0.058, 0.012, sd, { m: lo ? 3 : 10 }, NS), 0.007, 30, 0.6);
        if (hi) for (const [x, y0, cl] of [[0.07, 1.34, sc], [-0.036, 1.4, sd]]) for (let i = -3; i <= 3; i++) box(NY, 0.0045, 0.026, 0.005, x + i * 0.0085, y0 - 0.012, zf + 0.008, cl, { rz: i * 0.03, fl: NS });      // (the fringed ends)
        on('head'); } }
    if (face === 'gas') {      // a full gas mask: the face piece, two round eyepieces, the speaking valve, a filter on the left cheek, the harness
      pad(HD, overH(-1.42, 1.42, (a) => 1.566 + 0.05 * sm(0.7, 1.42, Math.abs(a)), (a) => 1.724 - 0.02 * sm(0.5, 1.42, Math.abs(a)), { off: 0.002, t: 0.013, e: 0.016, n: 20, m: 12, on: (a, y, off) => { const p = onHead(a, y, 0.002 + off); p[2] += 0.012 * Math.exp(-Math.pow(p[0] / 0.03, 2) - Math.pow((y - 1.6) / 0.03, 2)); return p; } }), hc);
      const wd = [[0.024, -0.012], [0.035, -0.012], [0.036, 0.002], [0.0345, 0.011], [0.0305, 0.014], [0.027, 0.0135], [0.0262, 0.007]];
      for (const s of [-1, 1]) { const e = onHead(s * 0.42, EY, 0.012); disc(HD, wd, s * 0.037, EY, e[2] + 0.002, 0.06, s * 0.34, hd, 18); put(new THREE.SphereGeometry(0.0268, N(14), 4, 0, 2 * PI, 0, 0.5 * PI), LN, new THREE.Matrix4().makeRotationY(s * 0.34).multiply(new THREE.Matrix4().makeRotationX(PI / 2 + 0.06)).multiply(new THREE.Matrix4().makeScale(1, 0.22, 1)).setPosition(s * 0.037 + s * 0.003, EY, e[2] + 0.009), lc, NS); }
      disc(HD, [[0, -0.02], [0.03, -0.02], [0.0295, 0.004], [0.0255, 0.012], [0.024, 0.02], [0.0205, 0.0235], [0.019, 0.02], [0, 0.0195]], 0, 1.594, 0.127, 0.32, 0, hd, 16); if (hi) for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; ball(HD, 0.0032, Math.sin(a) * 0.0105, 1.5895 + Math.cos(a) * 0.0105, 0.1455 - Math.cos(a) * 0.0035, 1, 1, 1, col(HD, 0x0a0a0a), 5, 3, NS); }      // the valve, its holes
      const fc = col(HD, 0x3d4035); disc(HD, [[0, -0.03], [0.026, -0.03], [0.027, 0.0], [0.031, 0.002], [0.031, 0.012], [0.028, 0.014]], 0.066, 1.594, 0.093, 0.3, 0.75, hd, 14); disc(HD, [[0.028, 0.0], [0.043, 0.004], [0.0455, 0.01], [0.0455, 0.018], [0.0435, 0.02], [0.0435, 0.03], [0.0455, 0.032], [0.0455, 0.042], [0.0435, 0.044], [0.0435, 0.054], [0.0455, 0.056], [0.0445, 0.066], [0.038, 0.071], [0.016, 0.071], [0.014, 0.067], [0, 0.067]], 0.075, 1.591, 0.1, 0.3, 0.75, fc, 18);
      for (const s of [-1, 1]) for (const [y, y2] of [[1.708, 1.725], [1.612, 1.632]]) { const L = []; for (let i = 0; i <= 4; i++) L.push(onHead(s * lerp(1.3, 2.7, i / 4), lerp(y, y2, i / 4), 0.004)); ribbon(HD, L, 0.016, 0.0035, hd, { m: 7 }, NS); if (hi) { const p = onHead(s * 1.36, y + 0.001, 0.008); box(HD, 0.016, 0.02, 0.005, p[0], p[1], p[2], hc, { ry: s * 1.36, ch: 0.002, fl: NS }); } } }
    else if (face === 'resp') {      // a half-mask respirator over the nose and mouth, a filter cartridge on each cheek
      pad(HD, overH(-1.12, 1.12, (a) => 1.564 + 0.026 * sm(0.5, 1.12, Math.abs(a)), (a) => 1.662 - 0.036 * sm(0.1, 0.9, Math.abs(a)), { t: 0.017, e: 0.02, n: 18, m: 10, on: (a, y, off) => { const p = onHead(a, y, 0.001 + off); p[2] += 0.02 * Math.exp(-Math.pow(p[0] / 0.034, 2) - Math.pow((y - 1.612) / 0.03, 2)); return p; } }), hc);
      for (const s of [-1, 1]) { disc(HD, [[0, -0.02], [0.024, -0.02], [0.025, 0.0], [0.033, 0.002], [0.0345, 0.006], [0.0345, 0.012], [0.0325, 0.0135], [0.0325, 0.019], [0.0345, 0.0205], [0.0345, 0.0265], [0.031, 0.0305], [0.0, 0.031]], s * 0.063, 1.598, 0.092, 0.12, s * 0.85, col(HD, K.hard, 1.6), 16); if (hi) disc(HD, [[0.025, 0.0305], [0.024, 0.0325], [0.02, 0.0325], [0.019, 0.0305]], s * 0.063, 1.598, 0.092, 0.12, s * 0.85, hd, 14, NS); }
      disc(HD, [[0.02, -0.008], [0.02, 0.006], [0.0165, 0.0105], [0.0, 0.0105]], 0, 1.584, 0.124, 0.4, 0, hd, 14, NS); if (hi) for (const x of [-0.007, 0, 0.007]) box(HD, 0.0022, 0.018, 0.003, x, 1.5815, 0.1335, hc, { rx: 0.4, fl: NS });
      if (hi) for (const [y, y2] of [[1.622, 1.65], [1.596, 1.6]]) for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 5; i++) L.push(onHead(s * lerp(0.98, PI, i / 5), lerp(y, y2, i / 5), 0.002)); ribbon(NY, L, 0.013, 0.003, hd, { m: 9 }, NS); } }
    else if (face === 'mask') {      // a plain hard face mask: a keel down the middle, cheeks swept back, a single visor slit across the eyes, vent slots at the mouth
      const keel = (a, y, off) => { const p = onHead(a, y, 0.003 + off), ax = Math.abs(p[0]); if (p[2] > 0) { p[2] += 0.017 * Math.exp(-ax / 0.03) * sm(1.56, 1.6, y) * sm(1.665, 1.64, y) + 0.006 * Math.exp(-ax / 0.05) * sm(1.683, 1.7, y); p[2] -= 0.006 * Math.exp(-Math.pow((y - EY) / 0.012, 2)) * sm(0.095, 0.07, ax); } return p; };
      pad(HD, overH(-1.4, 1.4, (a) => 1.557 + 0.052 * sm(0.45, 1.4, Math.abs(a)), (a) => 1.736 - 0.022 * sm(0.4, 1.4, Math.abs(a)), { t: 0.011, e: 0.009, n: 26, m: 16, on: keel, shade: (a, y) => 1 - 0.35 * Math.exp(-Math.pow((y - EY) / 0.014, 2)) * sm(1.0, 0.8, Math.abs(a)) }), hc);
      pad(LN, overH(-0.74, 0.74, (a) => EY - 0.0085 + 0.003 * Math.abs(a), EY + 0.0075, { t: 0.003, e: 0.003, n: 14, m: 3, on: (a, y, off) => keel(a, y, off + 0.0105) }), lc);
      if (hi) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = keel(s * 0.2, 1.594 + i * 0.012, 0.0115); box(HD, 0.026, 0.0045, 0.004, p[0], p[1], p[2], col(HD, 0x080808), { ry: s * 0.62, rz: s * 0.18, fl: NS }); } for (const s of [-1, 1]) for (const [a, y] of [[1.12, 1.708], [1.1, 1.63]]) { const p = keel(s * a, y, 0.012); ball(HD, 0.006, p[0], p[1], p[2], 1, 1, 1, hd, 8, 5, NS); } }
      for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 3; i++) L.push(onHead(s * lerp(1.3, 2.4, i / 3), lerp(1.69, 1.715, i / 3), 0.006)); ribbon(NY, L, 0.018, 0.004, hd, { m: 5 }, NS); } }
    // eyes: goggles (a frame, a lens, a strap round the head), or wrap-round glasses
    const ER = masked ? [0.102, 0.112] : [0.097, 0.107];
    if (eyes === 'goggles' && face !== 'gas' && face !== 'mask') {
      const nose = (k) => (a) => EY - k + 0.62 * k * (1 - sm(0.0, 0.3, Math.abs(a))), brow = (k, e) => (a) => EY + k - 0.35 * k * sm(e - 0.25, e, Math.abs(a));
      pad(HD, { a0: -1.02, a1: 1.02, y0: nose(0.029), y1: brow(0.028, 1.02), cz: -0.006, rx: ER[0] - 0.004, rz: ER[1] - 0.004, t: 0.016, e: 0.007, n: 20, m: 7 }, hd);
      pad(LN, { a0: -0.86, a1: 0.86, y0: nose(0.0205), y1: brow(0.0205, 0.86), cz: -0.006, rx: ER[0] + 0.0095, rz: ER[1] + 0.0105, t: 0.0045, e: 0.006, n: 16, m: 5 }, lc);
      pad(NY, { a0: 0.98, a1: PI * 2 - 0.98, y0: (a) => EY - 0.013, y1: (a) => EY + 0.013, cz: -0.006, rx: ER[0] - 0.002, rz: ER[1] - 0.003, t: 0.005, e: 0.003, n: 18, m: 3 }, col(NY, 0x18181a), NS); if (hi) for (const s of [-1, 1]) box(HD, 0.02, 0.032, 0.007, s * (ER[0] * Math.sin(1.06) + 0.004), EY, -0.006 + Math.cos(1.06) * (ER[1] + 0.004), hc, { ry: s * 1.06, ch: 0.003, fl: NS }); }
    else if (eyes === 'glasses') {
      const under = (a) => EY - 0.0175 + 0.013 * (1 - sm(0.02, 0.24, Math.abs(a))) + 0.005 * sm(0.55, 0.9, Math.abs(a));
      pad(LN, { a0: -0.92, a1: 0.92, y0: under, y1: (a) => EY + 0.0135 - 0.003 * sm(0.5, 0.92, Math.abs(a)), cz: -0.006, rx: ER[0] + 0.002, rz: ER[1] + 0.005, t: 0.0035, e: 0.004, n: 18, m: 5 }, lc);
      pad(HD, { a0: -0.95, a1: 0.95, y0: (a) => EY + 0.011 - 0.003 * sm(0.5, 0.92, Math.abs(a)), y1: (a) => EY + 0.0185 - 0.003 * sm(0.5, 0.92, Math.abs(a)), cz: -0.006, rx: ER[0] + 0.002, rz: ER[1] + 0.005, t: 0.0055, e: 0.003, n: 18, m: 3 }, hd, NS);      // the frame's top bar
      for (const s of [-1, 1]) ribbon(HD, [[s * 0.083, EY + 0.013, 0.06], [s * 0.0945, EY + 0.011, 0.03], [s * 0.097, EY + 0.007, -0.012], [s * 0.095, EY - 0.004, -0.03]], 0.006, 0.0035, hd, { m: 6 }, NS); }

    // ===== headgear. A helmet is one shell: its crown an ellipsoid a little squarer than a ball, its edge cut to a line round it (cut(a),
    // metres above the middle of the ear), a rubber trim along that edge; H.y, H.xz: places on it, for what is fixed to it.
    const helm = K.helm, SQ = 0.92;
    const dome = (o) => { const H = { o: o }, rz = (s) => (s > 0 ? o.rzF || o.rz : o.rzB || o.rz), E = 1 / SQ;
      const P = (a, y, r, off) => { const sn = Math.sin(a), cs = Math.cos(a), R = rz(cs), x = o.rx * r * sn, z = R * r * cs, nx = x / (o.rx * o.rx), ny = Math.max(0, y) / (o.ry * o.ry), nz = z / (R * R), l = Math.hypot(nx, ny, nz) || 1; return [x + nx / l * off, HY + y + ny / l * off, o.cz + z + nz / l * off]; };
      const rad = (y) => (y <= 0 ? 1 - 0.35 * (y / o.ry) * (y / o.ry) : Math.pow(Math.max(0, 1 - Math.pow(y / o.ry, 2 * E)), SQ / 2));
      H.y = (a, y, off) => P(a, y - HY, rad(y - HY), off || 0);      // at the angle a and the height y
      H.xz = (x, z, off) => { const dz = z - o.cz, R = rz(dz), r = Math.min(1, Math.hypot(x / o.rx, dz / R)); return P(Math.atan2(x / o.rx, dz / R), o.ry * Math.pow(Math.max(0, 1 - Math.pow(r, 2 * E)), SQ / 2), r, off || 0); };      // straight over the point x, z
      const ring = (v, off, sh, m, flat) => { const p = [], q = []; for (let i = 0; i < m; i++) { const a = PI + i / m * 2 * PI, ct = o.cut(MO.body.wrap(a)), A = 1.25 * o.ry, L = ct < 0 ? A - ct : A * Math.acos(Math.pow(MO.sat(ct / o.ry), E)) / (PI / 2), s = v * L; let y, r;
          if (s < A) { const th = s / A * PI / 2; y = o.ry * Math.pow(Math.cos(th), SQ); r = Math.pow(Math.sin(th), SQ); } else { y = -(s - A); r = rad(y); }
          const fl = 0.0045 * sm(0.86, 1, v), n = flat ? 0 : (MO.vnoise(Math.sin(a) * 4 * r + 3 + v, Math.cos(a) * 4 * r + v * 6 + 9) - 0.5) * 0.0026 * (o.cloth || 0) * sm(0.05, 0.3, v); p.push(P(a, y, r, off + fl + n)); q.push(sh * (1 + n * 90)); } return { p: p, sh: q, b: [c.BI.head, c.BI.head], w: 1 }; };
      const m = lo ? 14 : 28, V = lo ? [0.06, 0.28, 0.5, 0.72, 0.9] : [0.04, 0.12, 0.21, 0.31, 0.41, 0.51, 0.61, 0.71, 0.81, 0.9, 0.95], R = V.map((v) => ring(v, 0, 1, m)); if (hi) R.push(ring(0.955, 0.0028, 0.62, m), ring(0.995, 0.003, 0.62, m)); R.push(ring(1, 0.001, 0.5, m), ring(1, -0.006, 0.35, m), ring(0.86, -0.012, 0.22, m));
      H.part = B.loft(b, NY, R, { col: o.col, caps: [1, 0], flip: false, uv: [0.8, 0.3], SH: B.plain([ring(0.1, 0, 1, 9, 1), ring(0.6, 0, 1, 9, 1), ring(1, 0, 1, 9, 1)], { caps: [1, 0] }) }); if (o.col2) mottle(H.part, o.col2, 15, 0.52);      // (winter: a white cover blotched with grey, or the other way round)
      H.over = (a0, a1, y0, y1, p) => Object.assign({ a0: a0, a1: a1, y0: y0, y1: y1, rx: 1, rz: 1, r: o.rx, on: (a, y, off) => H.y(a, y, (p.off || 0) + off) }, p); return H; };
    /* a thin flat strip along points on a helmet (netting, seams, cords): two triangles a step */
    const strand = (pts, w, cl) => { const P = [], n = pts.length, d = new THREE.Vector3(), o = new THREE.Vector3(), x = new THREE.Vector3(), E = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)], p = pts[i]; d.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]); o.set(p[0], p[1] - HY, p[2]); x.crossVectors(d, o).normalize().multiplyScalar(w / 2); o.normalize(); E.push([p[0] - x.x, p[1] - x.y, p[2] - x.z, p[0] + x.x, p[1] + x.y, p[2] + x.z, o.x, o.y, o.z]); }
      const Nn = []; for (let i = 0; i < n - 1; i++) { const a = E[i], e = E[i + 1]; for (const [q, j] of [[a, 0], [a, 3], [e, 0], [a, 3], [e, 3], [e, 0]]) { P.push(q[j], q[j + 1], q[j + 2]); Nn.push(q[6], q[7], q[8]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); return put(g, NY, null, cl, NS); };
    // high cut: the edge just over the brow, cut high over the ears, down at the back; full cut: round, down over the ears
    const hcut = (a) => { const u = Math.abs(a); return u < 0.45 ? 0.035 : u < 0.85 ? lerp(0.035, 0.054, sm(0.45, 0.85, u)) : u < 1.85 ? 0.054 : lerp(0.054, -0.05, sm(1.85, 2.6, u)); };
    const fcut = (a) => { const u = Math.abs(a); return u < 0.5 ? 0.034 : lerp(0.034, -0.035, sm(0.5, 1.6, u)) - 0.012 * sm(2.0, 3.0, u); };
    let H = null;
    if (helm === 'hc' || helm === 'fc') {
      const hc1 = helm === 'hc'; H = dome({ rx: hc1 ? 0.124 : 0.129, ry: hc1 ? 0.138 : 0.135, rzF: hc1 ? 0.132 : 0.137, rzB: hc1 ? 0.138 : 0.142, cz: -0.01, cut: hc1 ? hcut : fcut, cloth: 1, col: cv, col2: K.cover2 ? col(NY, K.cover2) : null });
      if (hi) for (const s of [-1, 1]) { const L = []; for (let i = 0; i <= 12; i++) L.push(H.xz(s * 0.043, lerp(0.112, -0.136, i / 12), 0.0008)); strand(L, 0.005, col(NY, K.cover, 0.62)); }      // the cover's seams, front to back
      if (hc1) { const rail = hcut; for (const s of [-1, 1]) { pad(HD, H.over(s > 0 ? 0.66 : -2.2, s > 0 ? 2.2 : -0.66, (a) => HY + Math.max(0.045, rail(a)) + 0.012, (a) => HY + Math.max(0.045, rail(a)) + 0.031, { off: 0, t: 0.0085, e: 0.004, n: 12, m: 4 }), hc);      // side rails
          if (hi) { for (const a of [0.8, 1.4, 2.05]) { const p = H.y(s * a, HY + 0.075, 0.009); ball(HD, 0.0042, p[0], p[1], p[2], 1, 1, 1, hd, 6, 4, NS); } const L = []; for (let i = 0; i < 7; i++) L.push(H.y(s * (0.95 + i * 0.17), HY + (i % 2 ? 0.112 : 0.086), 0.002)); for (let i = 0; i < 6; i++) strand([L[i], L[i + 1]], 0.0035, hd); }      // their bolts, the shock cord laced above them
          pad(NY, H.over(s > 0 ? 1.15 : -1.95, s > 0 ? 1.95 : -1.15, HY + 0.099, HY + 0.121, { off: 0.0005, t: 0.0025, e: 0.003, n: 7, m: 3 }), gx, NS); } }
      else if (F && hi) {      // ours: a net over the round helmet, scraps of cloth pushed under the band
        const nc = col(NY, K.gear, 0.55), g = 0.033; for (const e of [-1, 1]) for (let k = -5; k <= 5; k++) { const L = []; for (let i = -8; i <= 8; i++) { const u = k * g / 1.414, v = i * 0.0165, x = (u + v) * 0.98, z = e * (v - u) - 0.012; if (Math.hypot(x / 0.129, (z + 0.01) / 0.139) < 0.985) L.push(H.xz(x, z, 0.0018)); } if (L.length > 2) strand(L, 0.0028, nc); } }
      if (!hc1) { pad(NY, H.over(-PI, PI, HY + 0.037, HY + 0.055, { off: 0.0015, t: 0.0035, e: 0.003, n: 28, m: 3 }), gd, NS);      // the band round it
        if (hi && F) for (let i = 0; i < 9; i++) { const a = (i / 9 * 2 - 1) * PI + 0.35 + (MO.vnoise(i * 3.3, 1.7) - 0.5) * 0.5, y = HY + 0.05, up = 0.02 + 0.018 * MO.vnoise(i * 5.1, 4.2), sw = (MO.vnoise(i * 7.7, 8.8) - 0.5) * 0.3, L = [H.y(a, y - 0.012, 0.006), H.y(a + sw * 0.4, y + up * 0.6, 0.009), H.y(a + sw, y + up * 1.5, 0.006)]; ribbon(NY, L, 0.017, 0.003, i % 3 === 0 ? col(NY, 0x55583a) : i % 3 === 1 ? col(NY, 0x6a6048) : col(NY, 0x3d3f2c), { m: 3, taper: 1, ox: 0, oz: -0.01 }, NS); } }
      const f0 = H.y(0, 1.742, 0), fz = f0[2];
      if (hc1 || K.mount) { pad(HD, H.over(-0.2, 0.2, 1.722, 1.764, { off: 0, t: 0.007, e: 0.004, n: 6, m: 5 }), hc); box(HD, 0.026, 0.022, 0.008, 0, 1.745, fz + 0.009, hd, { rx: -0.42, ch: 0.002, fl: NS }); if (hi) for (const [x, y] of [[-0.018, 1.729], [0.018, 1.729], [-0.018, 1.758], [0.018, 1.758]]) { const p = H.y(Math.asin(x / 0.12), y, 0.0075); ball(HD, 0.003, p[0], p[1], p[2], 1, 1, 1, hd, 5, 3, NS); }      // the night-vision mount on the front
        const bk = H.y(PI, 1.69, 0); soft(NY, 0.084, 0.052, 0.03, 0, 1.692, bk[2] - 0.012, gd, { r: 0.01, puff: 0.008, sag: 0.4, ry: PI, rx: 0.05 }); if (hi) { const sb = H.xz(0.0, -0.085, 0.01); soft(HD, 0.03, 0.022, 0.05, sb[0], sb[1], sb[2], hd, { r: 0.007, puff: 0.001, rx: 0.62, fl: NS }); } }      // counterweight pouch behind, a marker lamp on top
      if (K.nvg) {      // night-vision goggles, flipped up: the arm, the housing, the tubes with their lenses
        box(HD, 0.022, 0.04, 0.014, 0, 1.766, fz + 0.016, hd, { rx: -0.7, ch: 0.003, fl: NS });
        soft(HD, K.nvg === 4 ? 0.1 : 0.074, 0.03, 0.034, 0, 1.783, fz + 0.026, hc, { r: 0.009, puff: 0.002, rx: -0.75 });
        const xs = K.nvg === 4 ? [-0.038, -0.013, 0.013, 0.038] : [-0.015, 0.015], tb = [[0.0, -0.022], [0.0115, -0.022], [0.0125, -0.014], [0.0125, 0.004], [0.0145, 0.006], [0.0145, 0.02], [0.0125, 0.023], [0.0112, 0.0225], [0.0105, 0.018]];      // the tubes side by side, pointing up and forward, the lenses at their ends
        for (const x of xs) { const out = Math.abs(x) > 0.03 ? Math.sign(x) * 0.16 : 0, m = xf(x, 1.795, fz + 0.046, 0.85, 0, -out); put(MO.lathe(tb, N(12)), HD, m, hc); put(new THREE.SphereGeometry(0.0106, N(10), 3, 0, 2 * PI, 0, PI / 2), LN, m.clone().multiply(new THREE.Matrix4().makeScale(1, 0.3, 1).setPosition(0, 0.0185, 0)), col(LN, 0x2a5a3a), NS); } }
      if (helm === 'fc' && K.mount && !K.nvg) box(HD, 0.026, 0.034, 0.014, 0, 1.768, fz + 0.012, hd, { rx: -0.75, ch: 0.003, fl: NS });
      if (face === 'bala' || face === 'scarf' || face === 'resp') chin(hc1 ? 1.72 : 1.655, masked || bare ? 0.003 : 0.013); }
    else if (helm === 'flare') {      // the old flared helmet, in a fabric cover with a band round it: the crown, the ridge where the skirt begins, the skirt swept out over the ears and the neck, a peak in front
      const prof = [[0.05, 0.133], [0.031, 0.1335], [0.052, 0.1285], [0.075, 0.1195], [0.096, 0.105], [0.112, 0.0855], [0.122, 0.062], [0.1275, 0.036], [0.129, 0.016], [0.1245, 0.0], [0.1245, -0.014], [0.128, -0.034], [0.1335, -0.052], [0.142, -0.069], [0.152, -0.081], [0.1575, -0.0855]].slice(1), P = (r, y, a, off, sh) => { const cc = Math.cos(a), tt = MO.sat((0.012 - y) / 0.1), fr = Math.pow(MO.sat((cc - 0.2) / 0.8), 1.2), bk = MO.sat((-cc - 0.3) / 0.7); return [Math.sin(a) * (r + off), HY + y + (0.125 * fr - 0.012 * bk) * tt - 0.02 * 0.1 * cc, -0.012 + cc * (r + off) * 1.09]; };
      const ring = (q, off, sh, m, flat) => { const p = [], s = []; for (let i = 0; i < m; i++) { const a = PI + i / m * 2 * PI, n = flat ? 0 : (MO.vnoise(Math.sin(a) * 4 * q[0] * 8 + 3, Math.cos(a) * 32 * q[0] + q[1] * 40 + 9) - 0.5); p.push(P(q[0], q[1], a, off + n * 0.002)); s.push(sh * (1 + n * 0.2)); } return { p: p, sh: s, b: [c.BI.head, c.BI.head], w: 1 }; }, m = lo ? 14 : 28, L = lo ? prof.filter((q, i) => i % 2 === 0 || i === prof.length - 1) : prof, last = prof[prof.length - 1];
      B.loft(b, NY, L.map((q, i) => ring(q, 0, i === L.length - 1 ? 0.7 : 1, m)).concat([ring([last[0], last[1] - 0.004], -0.001, 0.55, m), ring([0.148, -0.083], 0, 0.35, m), ring([0.128, -0.05], -0.006, 0.25, m), ring([0.118, -0.005], -0.004, 0.2, m)]), { col: cv, caps: [1, 0], uv: [0.8, 0.3], SH: B.plain([prof[1], prof[6], prof[9], last].map((q) => ring(q, 0, 1, 9, 1)), { caps: [1, 0] }) });
      put(B.pad({ a0: -PI, a1: PI, y0: 1.702, y1: 1.722, rx: 1, rz: 1, r: 0.13, n: N(26), m: 3, t: 0.004, e: 0.003, on: (a, y, off) => [Math.sin(a) * (0.1285 + off - 0.25 * Math.max(0, y - 1.712)), y - 0.004 * Math.cos(a), -0.012 + Math.cos(a) * (0.1285 + off) * 1.09] }), NY, null, gd, NS);
      if (hi) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 2 * PI; box(NY, 0.014, 0.03, 0.003, Math.sin(a) * 0.1345, 1.712, -0.012 + Math.cos(a) * 0.1345 * 1.09, gx, { ry: a, rx: -0.08, fl: NS }); }      // the loops that hold it
      for (const s of [-1, 1]) ball(HD, 0.0065, s * 0.129, 1.697, 0.012, 0.6, 1, 1, hd, 8, 5, NS);
      if (face !== 'gas') chin(1.655, masked ? 0.003 : 0.013); }
    else if (helm === 'peaked') {   // an officer's peaked cap: a dark band, a wide pale crown that stands up in front, a short shiny peak and a cord over it. Pale so that he can be told from the helmets at 30 m at night
      const RB = 0.1075, RD = 0.1155, m = lo ? 14 : 30, cc = col(NY, K.crown, 1), pipe = col(NY, K.crown, 1.25), dark = col(NY, 0x22231f), up = (a) => 0.013 * Math.cos(a) + 0.013 * Math.pow(Math.max(0, Math.cos(a)), 3);
      const ring = (out, y, k, sh) => { const p = []; for (let i = 0; i <= m; i++) { const a = PI + i / m * 2 * PI, w = 1 + 0.01 * k * Math.sin(a * 5 + 0.7) + 0.007 * k * Math.sin(a * 3 + 2), rx = Math.max(0.0005, RB + out), rz = Math.max(0.0005, RD + out * 1.05); p.push([Math.sin(a) * rx * w, y + up(a) * k, -0.008 + Math.cos(a) * rz * w]); } return { p: p, sh: sh, b: [c.BI.head, c.BI.head], w: 1 }; };
      put(B.pad({ a0: -PI, a1: PI, y0: 1.697, y1: 1.747, cz: -0.008, rx: RB, rz: RD, t: 0.004, e: 0.002, n: N(28), m: 3 }), NY, null, dark, NS);
      B.loft(b, NY, [ring(0.002, 1.743, 0, 0.7), ring(0.01, 1.751, 0.25, 0.8), ring(0.021, 1.762, 0.6, 0.9), ring(0.029, 1.773, 0.95, 1), ring(0.031, 1.778, 1, 1), ring(0.0285, 1.7835, 1, 1), ring(0.02, 1.7865, 0.95, 1), ring(-0.03, 1.794, 0.6, 0.99), ring(-0.075, 1.8, 0.25, 0.99), ring(-0.1075, 1.802, 0, 0.99)], { col: cc, uv: [1, 0.2], flip: true, ns: true });
      if (hi) { const line = (out, y, k) => ring(out, y, k, 1).p; cord(NY, line(0.0315, 1.777, 1), 0.0019, pipe, 4); cord(NY, line(0.0045, 1.746, 0), 0.0017, pipe, 4); }
      peak(1.709, RB + 0.002, RD + 0.002, 0.047, 0.012, col(HD, 0x0d0d0c), 1.12, HD, 0.019);
      const o = []; for (let i = 0; i <= 8; i++) { const a = lerp(-1.12, 1.12, i / 8); o.push([Math.sin(a) * (RB + 0.0065), 1.7155 - 0.004 * Math.pow(Math.abs(a / 1.12), 2), -0.008 + Math.cos(a) * (RD + 0.0065)]); } cord(HD, o, 0.0026, col(HD, 0x8a8474), 4);
      if (hi) { for (const q of [o[0], o[8]]) ball(HD, 0.0052, q[0], q[1], q[2], 1, 1, 1, col(HD, 0x8a8474), 8, 6, NS); ball(HD, 0.0085, 0, 1.7325, -0.008 + RD + 0.005, 1, 1, 0.4, col(HD, 0x8f8b7c), 12, 8, NS); }
    }
    else if (helm === 'boonie') {      // a wide soft brim hat with a band, the brim drooping and rippled, a cord under the chin
      crumple(put(MO.lathe([[0.1105, 0.0], [0.112, 0.022], [0.1105, 0.05], [0.106, 0.069], [0.094, 0.08], [0.066, 0.0865], [0.03, 0.089], [0, 0.0895]], N(26)), NY, xf(0, 1.703, -0.008, 0, 0, 0, 1, 1, 1.07), cv), 0.008, 28, 0.55);
      const br = (r, y, k, sh) => { const p = [], m = lo ? 16 : 32; for (let i = 0; i < m; i++) { const a = PI + i / m * 2 * PI, w = (Math.sin(a * 3 + 0.8) * 0.011 + Math.sin(a * 5 + 2) * 0.005 + Math.abs(Math.sin(a)) * 0.012) * k; p.push([Math.sin(a) * r, 1.72 + y + w, -0.008 + Math.cos(a) * r * 1.07]); } return { p: p, sh: sh, b: [c.BI.head, c.BI.head], w: 1 }; };
      B.loft(b, NY, [br(0.109, 0.004, 0, 0.75), br(0.128, -0.006, 0.2, 1), br(0.15, -0.014, 0.5, 0.96), br(0.172, -0.023, 0.8, 1), br(0.193, -0.033, 1, 0.92), br(0.197, -0.038, 1, 0.7), br(0.19, -0.038, 1, 0.5), br(0.15, -0.02, 0.5, 0.42), br(0.108, -0.006, 0, 0.35)], { col: col(NY, K.cover, 0.95), uv: [1, 0.2], SH: B.plain([br(0.109, 0, 0, 1), br(0.196, -0.035, 1, 1)]) });
      put(B.pad({ a0: -PI, a1: PI, y0: 1.72, y1: 1.744, cz: -0.008, rx: 0.1105, rz: 0.1185, t: 0.005, e: 0.003, n: N(24), m: 3 }), NY, null, gd, NS); if (hi) { for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * 2 * PI; box(NY, 0.008, 0.027, 0.003, Math.sin(a) * 0.1165, 1.732, -0.008 + Math.cos(a) * 0.125, gx, { ry: a, fl: NS }); }
        for (const s of [-1, 1]) cord(HD, [[s * 0.108, 1.712, 0.0], onHead(s * 1.35, 1.64, 0.006), onHead(s * 0.95, 1.585, 0.014), [s * 0.012, 1.552, 0.088]], 0.0022, hd, 4); } }
    else if (helm === 'pile') {      // winter: a pile cap: a quilted crown, a deep rim of pile, the front turned up, the ear flaps down and their ties loose
      const pc = col(NY, K.cover2), pd = col(NY, K.cover2, 0.62), pile = (o) => mottle(crumple(pad(NY, Object.assign({ e: 0.016, m: 7 }, o), pc), 0.012, 85, 0.7), pd, 46, 0.46);
      const cr = crumple(put(MO.lathe([[0.104, 0.0], [0.108, 0.028], [0.106, 0.052], [0.095, 0.071], [0.072, 0.082], [0.036, 0.087], [0, 0.0885]], N(26)), NY, xf(0, 1.704, -0.008, 0, 0, 0, 1, 1, 1.08), cv), 0.007, 26, 0.5); mottle(cr, col(NY, K.cover, 0.78), 30, 0.5);
      if (hi) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; strand([[Math.sin(a) * 0.1085, 1.735, -0.008 + Math.cos(a) * 0.117], [Math.sin(a) * 0.1, 1.773, -0.008 + Math.cos(a) * 0.107], [Math.sin(a) * 0.072, 1.7875, -0.008 + Math.cos(a) * 0.078], [Math.sin(a) * 0.012, 1.7935, -0.008 + Math.cos(a) * 0.012]], 0.005, col(NY, K.cover, 0.55)); }
      pile({ a0: -PI, a1: PI, y0: 1.684, y1: 1.734, cz: -0.008, rx: 0.103, rz: 0.111, t: 0.02, n: 30 });
      pile({ a0: -0.95, a1: 0.95, y0: 1.724, y1: (a) => 1.79 - 0.03 * sm(0.3, 0.95, Math.abs(a)), cz: -0.008, rx: [0.126, 0.118], rz: [0.132, 0.124], t: 0.018, n: 16 });
      for (const s of [-1, 1]) { pile({ a0: s > 0 ? 1.05 : -2.2, a1: s > 0 ? 2.2 : -1.05, y0: (a) => 1.582 + 0.03 * sm(1.5, 2.2, Math.abs(a)) + 0.03 * sm(1.35, 1.05, Math.abs(a)), y1: 1.7, cz: -0.012, rx: [0.103, 0.105], rz: [0.107, 0.109], t: 0.02, n: 11 });
        if (hi) cord(NY, [[s * 0.118, 1.594, 0.012], [s * 0.114, 1.55, 0.034], [s * 0.107, 1.508, 0.05], [s * 0.1, 1.47, 0.1]], 0.003, col(NY, 0x2a2a28)); } }
    else if (helm === 'watch') {      // winter: a knit cap pulled down to the brow, its edge turned up
      const rib = (q) => { for (let i = 0; i < q.C.length; i += 3) { const k = 0.84 + 0.16 * Math.cos(Math.atan2(q.P[i], q.P[i + 2] + 0.008) * 56); q.C[i] *= k; q.C[i + 1] *= k; q.C[i + 2] *= k; } return q; };
      rib(crumple(put(MO.lathe([[0.1015, -0.012], [0.106, 0.022], [0.1055, 0.046], [0.098, 0.068], [0.08, 0.084], [0.052, 0.0935], [0.024, 0.0965], [0, 0.097]], N(30)), NY, xf(0, 1.7, -0.01, -0.05, 0, 0, 1, 1, 1.09), cv), 0.007, 26, 0.4));
      rib(crumple(put(B.pad({ a0: -PI, a1: PI, y0: 1.681, y1: 1.728, cz: -0.009, rx: 0.1015, rz: 0.1105, t: 0.011, puff: 0.1, e: 0.012, n: N(32), m: 6 }), NY, null, col(NY, K.cover, 0.86)), 0.004, 36, 0.3)); }
    // goggles pushed up on the helmet's front
    if (K.up && H) { pad(HD, H.over(-0.8, 0.8, (a) => 1.725 + 0.006 * (1 - sm(0, 0.25, Math.abs(a))), (a) => 1.774 - 0.012 * sm(0.5, 0.8, Math.abs(a)), { off: 0.001, t: 0.017, e: 0.007, n: 16, m: 7 }), hd);
      pad(LN, H.over(-0.68, 0.68, (a) => 1.732 + 0.006 * (1 - sm(0, 0.25, Math.abs(a))), (a) => 1.767 - 0.01 * sm(0.45, 0.68, Math.abs(a)), { off: 0.016, t: 0.0045, e: 0.006, n: 14, m: 5 }), col(LN, 0x3a2a16), NS);
      put(B.pad(H.over(0.78, PI * 2 - 0.78, 1.737, 1.761, { off: 0.0015, t: 0.004, e: 0.003, n: N(20), m: 3 })), NY, null, col(NY, 0x18181a), NS); }
    // a headset: ear cups over the ears, hung from the rails of a high-cut helmet, or under a
    // boonie (the full cut and the flared helmet cover the ears); a boom microphone to the mouth, over a balaclava or a scarf
    const cups = helm === 'hc' || helm === 'boonie' || helm === 'watch' ? [-1, 1] : [];
    for (const s of cups) { const x = s * (helm === 'watch' ? 0.102 : 0.0945), cup = [[0.028, -0.004], [0.038, -0.003], [0.0395, 0.003], [0.037, 0.008], [0.0385, 0.0095], [0.0385, 0.017], [0.0365, 0.0205], [0.029, 0.0215], [0.027, 0.0195], [0.012, 0.0195], [0.0105, 0.0225], [0.0, 0.0225]];
      put(MO.lathe(cup, N(18)), HD, new THREE.Matrix4().makeRotationZ(-s * PI / 2).multiply(new THREE.Matrix4().makeScale(1.12, 1, 0.92)).setPosition(x, 1.658, -0.008), hc); if (hi) { box(HD, 0.004, 0.03, 0.014, x + s * 0.0225, 1.66, -0.008, hd, { ch: 0.001, fl: NS }); cord(HD, [[x + s * 0.02, 1.622, -0.016], [s * 0.108, 1.58, -0.03], [s * 0.086, 1.53, -0.06], [s * 0.07, 1.49, -0.11]], 0.0024, hd, 4); }
      if (helm === 'hc') ribbon(HD, [[x + s * 0.022, 1.672, -0.008], [s * 0.1245, 1.7, -0.009], H.y(s * 1.6, 1.738, 0.009)], 0.014, 0.004, hd, { m: 5 }, NS); }
    if (K.mic && (face === 'bala' || face === 'scarf')) { const sx = helm === 'watch' ? 0.118 : 0.108; cord(HD, [[sx, 1.648, 0.02], [0.1, 1.622, 0.078], [0.064, 1.602, 0.122], [0.026, 1.6, 0.138]], 0.0028, hd, 5); ball(HD, 0.0105, 0.024, 1.6, 0.138, 1.35, 1, 1, col(HD, 0x111111), 9, 6, NS); }

    /* the chinstrap: from the edge of a helmet at the height y down each side to a cup under the chin, off the head by `off` */
    function chin(y, off) { const cl = col(NY, 0x1a1a1a); for (const s of [-1, 1]) { ribbon(NY, [onHead(s * 1.15, y, off), onHead(s * 1.02, lerp(y, 1.6, 0.6), off + 0.001), onHead(s * 0.72, 1.584, off + 0.002), onHead(s * 0.3, 1.566, off + 0.002)], 0.012, 0.003, cl, { m: 8 }, NS); if (hi) { ribbon(NY, [onHead(s * 2.0, y - 0.02, off), onHead(s * 1.6, lerp(y - 0.02, 1.61, 0.6), off + 0.001), onHead(s * 1.02, 1.606, off + 0.002)], 0.011, 0.003, cl, { m: 6 }, NS); const p = onHead(s * 0.98, 1.61, off + 0.005); box(HD, 0.016, 0.016, 0.004, p[0], p[1], p[2], hd, { ry: s * 1.0, ch: 0.001, fl: NS }); } }
      const q = onHead(0, 1.569, off); soft(NY, 0.052, 0.02, 0.012, 0, 1.567, q[2] + 0.002, cl, { r: 0.005, puff: 0.003, rx: 0.5, fl: NS }); }
    /* the peak of a cap: from the crown's edge (half-widths rx, rz) out `d` in front, curved down at the sides by `dr` */
    function peak(y, rx, rz, d, dr, cl, wd, mat, dn) { const m = lo ? 7 : 13, row = (k, dy, off, sh) => { const p = []; for (let i = 0; i < m; i++) { const a = lerp(-wd, wd, i / (m - 1)), e = Math.cos(a / wd * PI / 2), x = Math.sin(a) * rx * (1 + 0.03 * k), z = -0.008 + Math.cos(a) * rz + d * k * Math.pow(e, 0.55); p.push([x, y + dy - dr * Math.pow(Math.abs(a / wd), 2) * k - (dn || 0.014) * k + off, z]); } return { p: p, sh: sh, b: [c.BI.head, c.BI.head], w: 1 }; };
      B.loft(b, mat || NY, [row(0, 0.004, 0, 1), row(0.35, 0.004, 0.001, 1), row(0.7, 0.003, 0.001, 1), row(0.96, 0.002, 0, 0.9), row(1, 0, -0.002, 0.65), row(0.95, -0.003, -0.002, 0.45), row(0.4, -0.003, 0, 0.35), row(0, -0.002, 0, 0.3)], { col: cl, open: true, flip: false, ns: true }); }
  };
})();
