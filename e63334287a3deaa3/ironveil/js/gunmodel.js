/* WWII: Frontline: the first-person view models. An M1A1 Thompson held by two gloved hands in olive wool sleeves, all
   built from code; an M1 rifle and a scoped bolt-action rifle built round the same two hands (buildRifle and
   buildSniper, further down). Metres, real size (0.81 m long). Origin at the centre of the receiver above the pistol grip; the
   barrel points down -Z, up is +Y, the gun's right side is +X. Everything is on layer 1 (the weapon camera).
   Movable pieces (bolt, magazine, trigger, each hand) are their own groups; the rest merges to one mesh per material. */
(function () {
  'use strict';
  const MO = window.MO, PI = Math.PI, V3 = THREE.Vector3;
  const v = (x, y, z) => new V3(x, y, z);
  const X = v(1, 0, 0), Y = v(0, 1, 0), NY = v(0, -1, 0);
  /* the gun's own materials (December 2026, gunMats below): blued steel worn bright at its edges, darker small parts, bare
     steel (the bolt, pins), oiled walnut, webbing and leather for the slings. The hands keep the world's glove and wool. */
  const SB = 'gun_blue', SD = 'gun_dark', ST = 'gun_bright', W = 'gun_wood', GL = 'glove', WO = 'wool_olive', LD = 'gun_leather', WEB = 'gun_web', VO = 'void';
  const GUNMAT = { gun_blue: 1, gun_dark: 1, gun_bright: 1, gun_wood: 1, gun_leather: 1, gun_web: 1 };
  const lerpA = (a, f) => { const i = Math.min(a.length - 2, Math.max(0, Math.floor(f))), t = f - i; return a[i] + (a[i + 1] - a[i]) * t; };

  /* ---- vertex colour. A part's colour carries what its shape says about its finish: r its brightness, g its wear (1 and
     more: worn through, on a bevel or a raised edge; faces and vertices whose normal is not along an axis are bevels), b
     how deep in a recess it is (finish() works that out once the gun is built). The gun's materials read them that way;
     on the gloves and sleeves the builder turns them back into one brightness, r + g, as before. */
  function setCol(g, f) {
    const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const s = f(n.getX(i), n.getY(i), n.getZ(i), p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = Math.min(s, 1); c[i * 3 + 1] = Math.max(0, s - 1); c[i * 3 + 2] = 0; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  const wear = (g, k) => (k ? setCol(g, (x, y, z) => 1 + k * MO.sat((1 - Math.max(Math.abs(x), Math.abs(y), Math.abs(z))) * 5)) : g);
  const wearZ = (g, k) => (k ? setCol(g, (x, y, z) => (Math.abs(z) > 0.15 && Math.abs(z) < 0.95 ? 1 + k : 1)) : g);   // extrusion bevels only

  // a pin or rod along local Y with bevelled ends
  function rodG(r, len, k, seg) {
    const h = len / 2, b = Math.min(r * 0.28, 0.0009, h * 0.6);
    const g = MO.lathe([[0, -h], [r - b, -h], [r, -h + b], [r, h - b], [r - b, h], [0, h]], seg || 10);
    return k ? setCol(g, (nx, ny, nz, x, y, z) => (Math.hypot(x, z) > r - b * 1.05 && Math.abs(y) > h - b * 1.05 ? 1 + k : 1)) : g;
  }

  // ---- lofts: a skin through rings of points (each ring counter-clockwise about the direction of travel)
  function superPt(a, b, e, phi) { const c = Math.cos(phi), s = Math.sin(phi), r = Math.pow(Math.pow(Math.abs(c / a), e) + Math.pow(Math.abs(s / b), e), -1 / e); return [r * c, r * s]; }
  function ringPts(c, S, N, a, b, e, n, mod) {
    const out = [];
    for (let j = 0; j < n; j++) { let q = superPt(a, b, e, j / n * PI * 2); if (mod) q = mod(q[0], q[1]); out.push(c.clone().addScaledVector(S, q[0]).addScaledVector(N, q[1])); }
    return out;
  }
  function loft(rings, o) {
    o = o || {}; const n = rings[0].length, m = rings.length, pos = [], col = [], idx = [], cols = o.cols || [];
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const p = rings[i][j], c = cols[i] === undefined ? 1 : cols[i]; pos.push(p.x, p.y, p.z); col.push(Math.min(c, 1), Math.max(0, c - 1), 0); }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, d, a, d, c); }
    const cap = (ri, flip, cc) => {
      const base = pos.length / 3, ctr = v(0, 0, 0); rings[ri].forEach((p) => { ctr.add(p); pos.push(p.x, p.y, p.z); col.push(Math.min(cc, 1), Math.max(0, cc - 1), 0); }); ctr.multiplyScalar(1 / n);
      pos.push(ctr.x, ctr.y, ctr.z); col.push(Math.min(cc, 1), Math.max(0, cc - 1), 0);
      for (let j = 0; j < n; j++) { const a = base + j, b = base + (j + 1) % n; if (flip) idx.push(base + n, b, a); else idx.push(base + n, a, b); }
    };
    if (o.capA !== false) cap(0, true, o.capColA === undefined ? (cols[0] === undefined ? 1 : cols[0]) : o.capColA);
    if (o.capB !== false) cap(m - 1, false, o.capColB === undefined ? (cols[m - 1] === undefined ? 1 : cols[m - 1]) : o.capColB);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // sweep a superellipse along a path. sec(i) -> [half size along the side vector, half size across, colour]
  function sweep(P, S0, sec, o) {
    o = o || {}; const n = o.n || 10, e = o.e || 2, m = P.length, rings = [], cols = [], fr = [];
    for (let i = 0; i < m; i++) {
      const T = P[Math.min(i + 1, m - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
      const S = S0.clone().addScaledVector(T, -S0.dot(T)).normalize(), N = T.clone().cross(S), q = sec(i);
      fr.push({ T: T, S: S, N: N, q: q }); rings.push(ringPts(P[i], S, N, q[0], q[1], e, n, o.mod)); cols.push(q[2] === undefined ? 1 : q[2]);
    }
    const dome = (f, sign, len) => {
      const out = [];
      [0.45, 0.9, 1.3].forEach((ph) => { out.push(ringPts(f.fp.clone().addScaledVector(f.T, sign * len * Math.sin(ph)), f.S, f.N, f.q[0] * Math.cos(ph), f.q[1] * Math.cos(ph), e, n)); });
      return out;
    };
    if (o.domeB) { const f = fr[m - 1]; f.fp = P[m - 1]; dome(f, 1, o.domeB === true ? Math.min(f.q[0], f.q[1]) : o.domeB).forEach((r) => { rings.push(r); cols.push(cols[m - 1]); }); }
    if (o.domeA) { const f = fr[0]; f.fp = P[0]; dome(f, -1, o.domeA === true ? Math.min(f.q[0], f.q[1]) : o.domeA).forEach((r) => { rings.unshift(r); cols.unshift(cols[0]); }); }
    return loft(rings, { cols: cols, capA: o.capA, capB: o.capB, capColA: o.capColA, capColB: o.capColB });
  }
  // a smooth path through control points; f is the (fractional) control index of each sample
  function cr(pts, n) { const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = c.getPoints(n), f = []; for (let i = 0; i <= n; i++) f.push(i / n * (pts.length - 1)); return { P: P, f: f }; }
  // points on an ellipse wrapped round an axis: t metres along A, angle from w toward u, off metres off the surface
  function wrap(P0, A, u, w, a, b) { return (t, deg, off) => { const r = deg * PI / 180; return P0.clone().addScaledVector(A, t).addScaledVector(u, (a + off) * Math.sin(r)).addScaledVector(w, (b + off) * Math.cos(r)); }; }

  // blued steel is nearly black at night, so lift it (and calm the walnut) with the vertex colour; finer leather and wool grain
  const GAIN = { gun_blue: 1.9, gun_dark: 1.6, gun_bright: 1.1, gun_wood: 0.8, glove: 0.8, wool_olive: 1, gun_leather: 1.3, gun_web: 1 };
  const UVS = { glove: 1.6, wool_olive: 2.6, gun_wood: 1.4, gun_leather: 2.2, gun_web: 1.6, gun_blue: 1.25, gun_dark: 1.25, gun_bright: 1.25 };
  function newB() {
    const B = new MO.Builder(), add = B.add.bind(B);
    B.add = (g, mat, m, col, o) => { const k = (GAIN[mat] || 1) * (col === undefined ? 1 : col), uo = UVS[mat] ? Object.assign({ uv: UVS[mat] }, o || {}) : o, c = g.attributes.color;
      if (GUNMAT[mat]) { if (!c) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((q, i) => (i % 3 ? 0 : 1)), 3)); return add(g, mat, m, [k, 1, 1], uo); }      // (r: brightness, g: wear, b: depth)
      if (c && !g.userData.one) { for (let i = 0; i < c.count; i++) { const s = c.getX(i) + c.getY(i); c.setXYZ(i, s, s, s); } g.userData.one = true; }      // the old single brightness (once: a glove's skin is used for every gun)
      return add(g, mat, m, k, uo); };
    return B;
  }

  /* ---- the gun's materials (December 2026). Every gun part used to be the world's steel or walnut with its edges brightened
     in the vertex colour, which read as clean, new and plasticky. Now they are their own textures, baked like the world's
     (tex.js's families, added here), and a few lines in the shader that read the vertex colour as wear and depth: where a
     part is worn (g) the bluing is gone to bright, smoother bare steel (on the wood: paler, hand-polished wood), broken up
     by the texture so the edge is ragged; where it is deep in a recess (b) there is dark old oil and dirt, rougher, and less
     of the sky's light reaches it. Families: gunmetal (milled steel under a blued finish: fine tool marks along the gun,
     scratches every way, pits, the blue gone thin and plum in patches), gunwood (oiled walnut: grain and growth rings along
     the stock, open pores, dents and pale scratches), gunweb (cotton webbing for a sling). Each texture's u runs along the
     gun (finish(), below), so grain and tool marks run lengthwise on every face. */
  const FAMS = {
    gunmetal: { tile: 0.6, px: 1024, bump: 0.45, src: `
      float n = fbm(uv, vec2(6.0, 4.0), 4), f = fbm(uv + 0.3, vec2(48.0), 3), tool = pn(vec2(uv.x * 4.0, uv.y * 520.0), vec2(4.0, 520.0));
      vec2 P = uv * 36.0, ip = floor(P), fp = fract(P); float sc = 0.0, sw = max(0.02, fwidth(P.x) * 1.3), sk = sqrt(0.02 / sw);      // (sw: a scratch is never thinner than the texture's own dots, only fainter: they came out as rows of dashes)
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = mod(ip + g, 36.0);
        vec2 o = vec2(hash(c), hash(c + 5.3)) - 0.5 + g - fp; float a = hash(c + 9.1) - 0.5, len = 0.25 + 0.65 * hash(c + 1.7), hs = hash(c + 7.7); a *= a * a * 12.6;      // (most lie along the gun, and most are faint: a few deep ones)
        vec2 dr = vec2(cos(a), sin(a)); float al = dot(o, dr), ac = abs(dot(o, vec2(-dr.y, dr.x)));
        sc = max(sc, step(0.72, hash(c + 3.3)) * sk * smoothstep(sw, 0.0, ac) * smoothstep(len, len * 0.5, abs(al)) * (0.12 + 0.88 * hs * hs * hs * hs)); }
      vec3 v = voro(uv, vec2(64.0)); float pit = smoothstep(0.09, 0.03, v.x) * step(0.82, v.z), mott = smoothstep(0.38, 0.78, n);
      s.tint = 1.0 - 0.4 * sc; s.alb = vec3(0.55) * (0.74 + 0.4 * n) * (0.93 + 0.12 * tool) * (1.0 - 0.45 * pit) + vec3(0.11) * sc;
      s.alb *= mix(vec3(1.0), vec3(1.12, 0.96, 0.92), mott * 0.6);
      s.m = 1.0; s.r = 0.36 + 0.22 * n + 0.1 * f - 0.16 * sc + 0.3 * pit; s.h = 0.5 + 0.03 * tool + 0.04 * f - 0.1 * sc - 0.25 * pit;` },
    gunwood: { tile: 0.6, px: 1024, bump: 0.7, src: `
      float w = fbm(uv, vec2(2.0, 3.0), 4), w2 = fbm(uv + 0.37, vec2(2.0, 8.0), 3);
      float ring = 0.5 + 0.5 * sin((uv.y * 14.0 + w * 2.5 + w2 * 1.5) * 6.2832);
      float grain = pn(vec2(uv.x * 5.0, (uv.y + w * 0.08) * 300.0), vec2(5.0, 300.0)), pore = smoothstep(0.7, 0.92, pn(vec2(uv.x * 150.0, (uv.y + w * 0.08) * 820.0), vec2(150.0, 820.0)));
      vec2 P = uv * 22.0, ip = floor(P), fp = fract(P); float sc = 0.0, sw = max(0.025, fwidth(P.x) * 1.3), sk = sqrt(0.025 / sw);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), c = mod(ip + g, 22.0);
        vec2 o = vec2(hash(c), hash(c + 5.3)) - 0.5 + g - fp; float a = hash(c + 9.1) * 3.1416, len = 0.25 + 0.6 * hash(c + 1.7);
        vec2 dr = vec2(cos(a), sin(a)); float al = dot(o, dr), ac = abs(dot(o, vec2(-dr.y, dr.x)));
        sc = max(sc, step(0.7, hash(c + 3.3)) * sk * smoothstep(sw, 0.0, ac) * smoothstep(len, len * 0.5, abs(al)) * (0.4 + 0.6 * hash(c + 7.7))); }
      vec3 v = voro(uv, vec2(26.0)); float dent = smoothstep(0.08, 0.02, v.x) * step(0.93, v.z);
      s.alb = mix(vec3(0.034, 0.018, 0.009), vec3(0.135, 0.07, 0.034), clamp(ring * 0.5 + grain * 0.4 + w * 0.25 - 0.05, 0.0, 1.0)) * (1.0 - 0.35 * pore) * (1.0 - 0.2 * dent);
      s.alb = mix(s.alb, vec3(0.16, 0.1, 0.055), sc * 0.35);
      s.tint = 0.0; s.m = 0.0; s.r = 0.4 + 0.18 * grain + 0.25 * pore + 0.15 * sc + 0.2 * dent; s.h = 0.5 + 0.1 * grain + 0.04 * ring - 0.22 * pore - 0.3 * dent - 0.12 * sc;` },
    gunweb: { tile: 0.6, bump: 1.1, src: `
      float tw = sin((uv.x + uv.y) * 130.0 * 6.2832) * sin((uv.x - uv.y) * 65.0 * 6.2832), n = fbm(uv, vec2(5.0), 4), f = fbm(uv, vec2(60.0), 3);
      s.tint = 1.0; s.alb = vec3(0.68) * (0.72 + 0.28 * (0.5 + 0.5 * tw)) * (0.72 + 0.5 * n) * (0.9 + 0.2 * f); s.m = 0.0; s.r = 0.93; s.h = 0.5 + 0.25 * tw + 0.1 * n; s.ao = 0.8 + 0.2 * (0.5 + 0.5 * tw);` }
  };
  const GUN_VP = 'attribute vec3 color; varying vec3 vGC; varying vec3 vGP;', GUN_VM = 'vGC = color; vGP = position;';
  const GUN_FP = 'varying vec3 vGC; varying vec3 vGP; uniform vec3 uBare; uniform float uBareR; uniform float uBareK; uniform vec3 uGrimeC; uniform float uWearAll;';
  // after the colour map: the builder's brightness, then worn edges to bare metal (or polished wood), then dirt in the recesses
  const GUN_FM = `
  float gT = clamp((dot(tx.rgb, vec3(0.3333)) - 0.62) * 4.0 + 0.5, 0.0, 1.0), gB = vn3(vGP * 38.0);
  float gWear = smoothstep(0.32, 0.72, clamp(vGC.g, 0.0, 1.4) * (0.65 + 0.7 * gT) + uWearAll * (gB - 0.45) * 2.0) * uBareK;
  float gDirt = smoothstep(0.12, 0.8, vGC.b) * (0.6 + 0.8 * gB);
  diffuseColor.rgb *= vGC.r;
  diffuseColor.rgb = mix(diffuseColor.rgb, uBare * (0.65 + 0.7 * gT), gWear);
  diffuseColor.rgb = mix(diffuseColor.rgb, uGrimeC * (0.6 + 0.8 * gB), clamp(gDirt * 0.8, 0.0, 0.9));
`;
  const GUN_FN = `
  roughnessFactor = mix(mix(roughnessFactor, uBareR, gWear), 0.92, clamp(gDirt * 0.7, 0.0, 1.0)); metalnessFactor *= 1.0 - clamp(gDirt * 0.8, 0.0, 1.0);
`;
  // the light that reaches into a recess: little of the sky's, some of the moon's; and the shine of a lamp, the moon or a flash levels off (gS), so a flat top
  // turned to the moon is lit steel (until 25 December 2026 the Thompson's was one white slab on Night Drop, all the time you walked toward the moon)
  const GUN_FE = `
  { float gO = clamp(vGC.b, 0.0, 1.0); reflectedLight.indirectDiffuse *= 1.0 - 0.75 * gO; reflectedLight.indirectSpecular *= 1.0 - 0.85 * gO; reflectedLight.directDiffuse *= 1.0 - 0.3 * gO; reflectedLight.directSpecular *= 1.0 - 0.5 * gO;
    vec3 gS = reflectedLight.directSpecular; reflectedLight.directSpecular = gS / (1.0 + max(gS.r, max(gS.g, gS.b)) * 3.0); }
`;
  function gunMats() {
    if (MO.matInfo('gun_blue').gun) return;
    for (const k in FAMS) if (!MO.FAM[k]) MO.FAM[k] = FAMS[k];
    const mk = (name, fam, hex, o) => { const t = MO.bake(fam);
      const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, aoMap: t.orm, roughnessMap: t.orm, metalnessMap: t.orm, color: MO.lin(hex), roughness: o.r, metalness: 1, vertexColors: false, envMapIntensity: o.env || 1 });
      m.name = name;
      MO.patchStd(m, { wet: o.wet, macro: 0, key: 'gun', vpars: GUN_VP, vmain: GUN_VM, fpars: GUN_FP, fmap: GUN_FM, fnormal: GUN_FN, fend: GUN_FE,
        uniforms: { uBare: { value: MO.lin(o.bare) }, uBareR: { value: o.bareR }, uBareK: { value: o.bareK }, uGrimeC: { value: MO.lin(o.grime) }, uWearAll: { value: o.all } } });
      MO.addMat(name, m, { gun: true, noCast: true, u0: o }); };      // (u0: its numbers, for a Locker camo's copy: skinMat)
    // name, family, colour (sRGB), and: roughness, bare (worn-through colour), its roughness, how much shows, grime, handling wear all over, rain
    mk('gun_blue', 'gunmetal', 0x1a1e26, { r: 1.25, env: 0.7, bare: 0x7d8086, bareR: 0.48, bareK: 1, grime: 0x15120e, all: 0.2, wet: 0.18 });      // (roughness 0.9, full reflections, bare edges 0.3 and rain 0.35 until the lead's review: the receiver's flat top caught the moonlit sky as one white bar)
    mk('gun_dark', 'gunmetal', 0x15171a, { r: 1.35, env: 0.7, bare: 0x6c6e70, bareR: 0.5, bareK: 0.85, grime: 0x120f0c, all: 0.1, wet: 0.18 });
    mk('gun_bright', 'gunmetal', 0x6e7074, { r: 0.75, bare: 0x9a9da1, bareR: 0.42, bareK: 0.6, grime: 0x1a1612, all: 0.15, wet: 0.15 });
    mk('gun_wood', 'gunwood', 0xffffff, { r: 1, bare: 0x6a4127, bareR: 0.28, bareK: 0.75, grime: 0x120b07, all: 0.28, wet: 0.25 });
    mk('gun_web', 'gunweb', 0x47462f, { r: 1, bare: 0x7a7656, bareR: 0.9, bareK: 0.5, grime: 0x1c1a12, all: 0.3, wet: 0.5 });
    mk('gun_leather', 'leather', 0x4a2c16, { r: 1, bare: 0x7a5434, bareR: 0.5, bareK: 0.7, grime: 0x140c07, all: 0.3, wet: 0.4 });
  }

  /* A Locker camo's own copy of one of those materials (js/looks.js; nothing calls this for a player who wears none). The
     paint goes on under the wear and the dirt above, so a painted gun still rubs bare at its edges and holds oil in its
     recesses. The sights are left alone (no paint over 32 mm above the bore, nor over 13 mm at the muzzle end, where the front post stands): a gold or white post is easier to
     see than a black one, and no look may help you aim. o: tex (the pattern, sRGB, tiling, its alpha how much paint there is), span (metres across one tile), r and m (the paint's
     roughness and metalness), lit (times the paint's own colour, linear: the greens came out bright and yellow under the gun's lights), wear (how much of the bare edges still shows, 0 to 1), bare (their colour), tint and over
     (for a part left unpainted: its own colour, or a stain over wood's, and how much wear all over), env. */
  const SKIN_FP = GUN_FP + ' uniform sampler2D uCam; uniform float uCamT, uCamR, uCamM, uCamF; uniform vec3 uCamW, uCamL; float gCam = 0.0;';
  const SKIN_FM = GUN_FM.replace('  diffuseColor.rgb *= vGC.r;\n', `  vec4 cam = texture2D(uCam, vMapUv * uCamT); gCam = cam.a * (1.0 - smoothstep(0.0, 0.002, vGP.y - (vGP.z < uCamF ? 0.0125 : 0.0315))); cam.rgb *= cam.rgb; diffuseColor.rgb *= uCamW;
  diffuseColor.rgb = mix(diffuseColor.rgb, cam.rgb * uCamL * (0.82 + 0.3 * gT) * (0.94 + 0.12 * gB), gCam);
  diffuseColor.rgb *= vGC.r;
`), SKIN_FN = '\n  roughnessFactor = mix(roughnessFactor, uCamR * (0.85 + 0.3 * gB), gCam); metalnessFactor = mix(metalnessFactor, uCamM, gCam);' + '\n  metalnessFactor = mix(metalnessFactor, uBareM, gWear);' + GUN_FN;
  function skinMat(base, o) {
    const b = MO.mat(base), u = b.userData.u0, us = UVS[base];
    const m = new THREE.MeshStandardMaterial({ map: b.map, normalMap: b.normalMap, aoMap: b.aoMap, roughnessMap: b.roughnessMap, metalnessMap: b.metalnessMap, color: o.tint !== undefined && base !== 'gun_wood' ? MO.lin(o.tint, o.gain || 1) : b.color.clone(),
      roughness: b.roughness * (o.rough || 1), metalness: 1, vertexColors: false, envMapIntensity: o.env || b.envMapIntensity }); m.name = base;
    MO.patchStd(m, { wet: u.wet, macro: 0, key: 'gunskin', vpars: GUN_VP, vmain: GUN_VM, fpars: SKIN_FP + ' uniform float uBareM;', fmap: SKIN_FM, fnormal: SKIN_FN, fend: GUN_FE,
      uniforms: { uBare: { value: MO.lin(o.bare === undefined ? u.bare : o.bare) }, uBareR: { value: u.bareR }, uBareK: { value: u.bareK * (o.wear === undefined ? 1 : o.wear) }, uGrimeC: { value: MO.lin(u.grime) }, uWearAll: { value: o.over === undefined ? u.all : o.over },
        uBareM: { value: base === 'gun_wood' || base === 'gun_web' || base === 'gun_leather' ? 0 : 1 }, uCam: { value: o.tex }, uCamF: { value: base === 'gun_wood' ? -9 : -0.4 }, uCamT: { value: 1 / (us * o.span) }, uCamR: { value: o.r === undefined ? 0.7 : o.r }, uCamM: { value: o.m || 0 }, uCamL: { value: o.lit ? new THREE.Color().fromArray(o.lit) : new THREE.Color(1, 1, 1) }, uCamW: { value: o.tint !== undefined && base === 'gun_wood' ? MO.lin(o.tint, o.gain || 1) : new THREE.Color(1, 1, 1) } } });
    m.userData.gun = true; return m;
  }

  /* ---- finish(root): the wear and depth of every vertex of the gun's own parts, worked out from the built shape (the
     hands and anything else are left alone), and the textures turned to run along the gun.
     First every big triangle is split until no edge is over 12 mm (a thin sliver, such as a bevel, until none is over 4 cm),
     so wear and depth can change across a face (a receiver's side was two triangles from end to end, so one dark corner
     darkened the whole side).
     Wear: how sharply the surface turns outward along each triangle's edges (a bevel, a rounded corner, a pin's head,
     the lip of a muzzle: where hands, holsters and slings rub the blue off), from 1/60 m up (a radius of 17 mm) to full
     at about 1/3 mm. Depth: how much of the gun is close round it, looking out over the surface in eight directions as
     far as 3 cm through a grid of 2.5 mm cells that marks where the gun's surface is; a surface that turns sharply
     inward adds to it. About a quarter of a second for a gun, once, when the mission hands it out. */
  const AOD = (() => { const out = []; for (let i = 0; i < 8; i++) { const a = i * 2.39996, z = 0.35 + 0.6 * ((i + 0.5) / 8), r = Math.sqrt(1 - z * z); out.push([Math.cos(a) * r, Math.sin(a) * r, z]); } return out; })();
  const STEPS = [1.6, 2.7, 4, 5.8, 8.2, 11.5];
  function tess(g, L, A, LL) {      // split triangles at the middle of their longest edge until every edge is at most L, leaving slivers under A m² alone unless an edge is over LL (position, normal, colour)
    const P = g.attributes.position.array, N = g.attributes.normal.array, Cc = g.attributes.color.array, L2 = L * L, LL2 = LL * LL, op = [], on = [], oc = [], st = [];
    const tri = (t) => { const o = []; for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3; o.push(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], Cc[i], Cc[i + 1], Cc[i + 2]); } return o; };
    for (let t = 0; t < P.length / 9; t++) { st.push(tri(t));
      while (st.length) { const q = st.pop(); let be = -1, bl = L2;
        for (let e = 0; e < 3; e++) { const a = e * 9, b = ((e + 1) % 3) * 9, l = (q[b] - q[a]) ** 2 + (q[b + 1] - q[a + 1]) ** 2 + (q[b + 2] - q[a + 2]) ** 2; if (l > bl) { bl = l; be = e; } }
        let small = false; if (be >= 0 && bl < LL2) { const ux = q[9] - q[0], uy = q[10] - q[1], uz = q[11] - q[2], vx = q[18] - q[0], vy = q[19] - q[1], vz = q[20] - q[2]; small = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < A; }
        if (be < 0 || small) { for (let k = 0; k < 3; k++) { const a = k * 9; op.push(q[a], q[a + 1], q[a + 2]); on.push(q[a + 3], q[a + 4], q[a + 5]); oc.push(q[a + 6], q[a + 7], q[a + 8]); } continue; }
        const a = be * 9, b = ((be + 1) % 3) * 9, c = ((be + 2) % 3) * 9, m = []; for (let k = 0; k < 9; k++) m.push((q[a + k] + q[b + k]) / 2);
        const nl = Math.hypot(m[3], m[4], m[5]) || 1; m[3] /= nl; m[4] /= nl; m[5] /= nl;
        st.push(q.slice(a, a + 9).concat(m, q.slice(c, c + 9)), m.concat(q.slice(b, b + 9), q.slice(c, c + 9))); } }
    if (op.length === P.length) return;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(op), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(on), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(oc), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(op.length / 3 * 2), 2)); g.computeBoundingSphere();
  }
  function finish(root) {
    const ms = []; root.updateMatrixWorld(true);
    root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.gun && o.geometry.attributes.color) ms.push(o); });
    if (!ms.length) return;
    const C = 0.0025, parts = []; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (const o of ms) { tess(o.geometry, 0.012, 8e-6, 0.04); const p = o.geometry.attributes.position.array, w = new Float32Array(p.length), e = o.matrixWorld.elements;
      for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2];
        const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14]; w[i] = wx; w[i + 1] = wy; w[i + 2] = wz;
        if (wx < x0) x0 = wx; if (wy < y0) y0 = wy; if (wz < z0) z0 = wz; if (wx > x1) x1 = wx; if (wy > y1) y1 = wy; if (wz > z1) z1 = wz; }
      parts.push({ o: o, w: w }); }
    const pad = 16, nx = Math.ceil((x1 - x0) / C) + pad * 2, ny = Math.ceil((y1 - y0) / C) + pad * 2, nz = Math.ceil((z1 - z0) / C) + pad * 2, grid = new Uint8Array(nx * ny * nz);
    const bx = x0 - pad * C, by = y0 - pad * C, bz = z0 - pad * C;      // the grid's corner: every cell index below is positive
    const rnd = MO.rng(9127);
    for (const q of parts) { const w = q.w;      // mark the surface: points spread over each triangle by its area
      for (let t = 0; t < w.length; t += 9) { const ux = w[t + 3] - w[t], uy = w[t + 4] - w[t + 1], uz = w[t + 5] - w[t + 2], vx = w[t + 6] - w[t], vy = w[t + 7] - w[t + 1], vz = w[t + 8] - w[t + 2];
        const area = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), n = Math.min(4000, 2 + Math.ceil(area / (C * C * 0.3)));
        for (let s = 0; s < n; s++) { let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
          const i = ((w[t] + ux * a + vx * b - bx) / C) | 0, j = ((w[t + 1] + uy * a + vy * b - by) / C) | 0, k = ((w[t + 2] + uz * a + vz * b - bz) / C) | 0; grid[(k * ny + j) * nx + i] = 1; } } }
    const seen = new Map(), occA = [], off = C * 1.8;
    for (const q of parts) {
      const g = q.o.geometry, w = q.w, nA = g.attributes.normal.array, col = g.attributes.color.array, uv = g.attributes.uv.array, cnt = w.length / 3, us = UVS[q.o.material.name] || 1, kmax = new Float32Array(cnt), kmin = new Float32Array(cnt);
      for (let t = 0; t < cnt; t += 3) for (let e = 0; e < 3; e++) { const a = t + e, b = t + (e + 1) % 3;      // curvature along each edge: + outward (a bevel), - inward
        const dx = w[b * 3] - w[a * 3], dy = w[b * 3 + 1] - w[a * 3 + 1], dz = w[b * 3 + 2] - w[a * 3 + 2], l2 = dx * dx + dy * dy + dz * dz; if (l2 < 1e-12) continue;
        const k = ((nA[b * 3] - nA[a * 3]) * dx + (nA[b * 3 + 1] - nA[a * 3 + 1]) * dy + (nA[b * 3 + 2] - nA[a * 3 + 2]) * dz) / l2;
        if (k > kmax[a]) kmax[a] = k; if (k > kmax[b]) kmax[b] = k; if (k < kmin[a]) kmin[a] = k; if (k < kmin[b]) kmin[b] = k; }
      /* corners at the same spot that face the same way are one corner: the two triangles across a bevel each saw only some of its edges, so
         its wear came and went along it, and every ring of the scope looked stitched (25 December 2026) */
      const id = new Int32Array(cnt).fill(-1);
      for (let i = 0; i < cnt; i++) { const x = nA[i * 3], y = nA[i * 3 + 1], z = nA[i * 3 + 2], nl = Math.hypot(x, y, z); if (nl < 1e-6) continue;
        const key = Math.round(w[i * 3] * 4000) + ',' + Math.round(w[i * 3 + 1] * 4000) + ',' + Math.round(w[i * 3 + 2] * 4000) + ',' + Math.round(x / nl * 6) + ',' + Math.round(y / nl * 6) + ',' + Math.round(z / nl * 6);
        let n = seen.get(key); if (n === undefined) { n = occA.length; occA.push(-1); seen.set(key, n); } id[i] = n; }
      { const hi = new Float32Array(occA.length); for (let i = 0; i < cnt; i++) if (id[i] >= 0 && kmax[i] > hi[id[i]]) hi[id[i]] = kmax[i]; 
        for (let t = 0; t < cnt; t += 3) { const m = Math.max(kmax[t], kmax[t + 1], kmax[t + 2]); for (let i = t; i < t + 3; i++) if (id[i] >= 0) kmax[i] = Math.max(kmax[i], Math.min(m, hi[id[i]])); } }      // (no more than its own triangle's sharpest edge: the flat face beside a bevel stays as it was)
      for (let i = 0; i < cnt; i++) { if (id[i] < 0) continue;
        const px = w[i * 3], py = w[i * 3 + 1], pz = w[i * 3 + 2]; let nx0 = nA[i * 3], ny0 = nA[i * 3 + 1], nz0 = nA[i * 3 + 2]; const nl = Math.hypot(nx0, ny0, nz0); nx0 /= nl; ny0 /= nl; nz0 /= nl;
        let occ = occA[id[i]];
        if (occ < 0) { occ = 0;      // look out over the surface: the first cell of the gun met in each direction, nearer counting more
          let tx = 0, ty = -nz0, tz = ny0; if (Math.abs(nx0) >= 0.9) { tx = nz0; ty = 0; tz = -nx0; } const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
          const qx = ny0 * tz - nz0 * ty, qy = nz0 * tx - nx0 * tz, qz = nx0 * ty - ny0 * tx;
          for (let d = 0; d < AOD.length; d++) { const D = AOD[d], dx = tx * D[0] + qx * D[1] + nx0 * D[2], dy = ty * D[0] + qy * D[1] + ny0 * D[2], dz = tz * D[0] + qz * D[1] + nz0 * D[2];
            for (let s = 0; s < STEPS.length; s++) { const r = STEPS[s] * C, ci = ((px + nx0 * off + dx * r - bx) / C) | 0, cj = ((py + ny0 * off + dy * r - by) / C) | 0, ck = ((pz + nz0 * off + dz * r - bz) / C) | 0;
              if (ci >= 0 && cj >= 0 && ck >= 0 && ci < nx && cj < ny && ck < nz && grid[(ck * ny + cj) * nx + ci]) { occ += 1 - s / STEPS.length; break; } } }
          occA[id[i]] = occ; }
        const depth = Math.max(MO.sat(occ / AOD.length * 1.7), MO.sat((-kmin[i] - 90) / 400) * 0.6), edge = MO.sat((kmax[i] - 60) / 260);
        col[i * 3 + 1] = Math.max(col[i * 3 + 1], edge * (1 - depth)); col[i * 3 + 2] = depth;
        const ax = Math.abs(nx0), ay = Math.abs(ny0), az = Math.abs(nz0);      // u along the gun (z) wherever the face allows
        if (az > ax && az > ay) { uv[i * 2] = px * us; uv[i * 2 + 1] = py * us; } else { uv[i * 2] = pz * us; uv[i * 2 + 1] = (ax >= ay ? py : px) * us; }
      }
      g.attributes.color.needsUpdate = true; g.attributes.uv.needsUpdate = true;
    }
  }

  // ---- helpers bound to one Builder
  function kit(B, M) {
    const K = {
      box(mat, w, h, d, x, y, z, o) { o = o || {}; B.add(wear(o.ch === 0 ? new THREE.BoxGeometry(w, h, d) : MO.chamferBox(w, h, d, o.ch === undefined ? 0.0012 : o.ch), o.k === undefined ? 0.9 : o.k), mat, MO.xf(x, y, z, o.rx, o.ry, o.rz), o.col); return K; },
      rx(mat, r, len, x, y, z, o) { o = o || {}; B.add(rodG(r, len, o.k === undefined ? 0.8 : o.k, o.seg), mat, MO.xf(x, y, z, 0, 0, -PI / 2), o.col); return K; },   // rod along X
      ry(mat, r, len, x, y, z, o) { o = o || {}; B.add(rodG(r, len, o.k === undefined ? 0.8 : o.k, o.seg), mat, MO.xf(x, y, z), o.col); return K; },
      rz(mat, r, len, x, y, z, o) { o = o || {}; B.add(rodG(r, len, o.k === undefined ? 0.8 : o.k, o.seg), mat, MO.xf(x, y, z, PI / 2, 0, 0), o.col); return K; },
      // an outline drawn in the side view ([z, y] pairs), extruded across X
      side(mat, pts, w, xc, o) {
        o = o || {}; const b = o.bev || 0, f = (q) => [-q[0], q[1]];
        B.add(wearZ(MO.extrude(pts.map(f), w - 2 * b, (o.holes || []).map((h) => h.map(f)), b), o.k === undefined ? 1 : o.k), mat, MO.xf(xc || 0, 0, 0, 0, PI / 2, 0), o.col); return K;
      },
      geo(mat, g, col) { B.add(g, mat, M, col); return K; },
      // a slotted screw's head standing out of a surface that faces d ([x, y, z]), radius r: two half domes with the slot
      // between them, turned any way, its floor black (o.a: the slot's angle)
      screw(mat, r, x, y, z, d, o) { o = o || {}; const m = orient(x, y, z, d, o.a === undefined ? Math.random() * PI : o.a), s = r * 0.13;
        [0, PI].forEach((p0, k) => { const g = new THREE.LatheGeometry(HEAD.map((q) => new THREE.Vector2(q[0] * r, q[1] * r)), 7, p0, PI); g.translate(k ? -s : s, 0, 0); B.add(g, mat, m, o.col); });
        B.add(new THREE.CircleGeometry(r * 0.96, 12).rotateX(-PI / 2).translate(0, r * 0.14, 0), VO, m); return K; },
      // a rivet's or a pin's domed head
      dome(mat, r, x, y, z, d, o) { o = o || {}; B.add(MO.lathe(DOME.map((q) => [q[0] * r, q[1] * r]), 10), mat, orient(x, y, z, d, 0), o.col); return K; },
      // a flat strap (a sling) through points ([x, y, z]), w wide across the gun and t thick
      strap(mat, pts, w, t, o) { o = o || {}; const c = cr(pts.map((p) => v(p[0], p[1], p[2])), Math.max(16, pts.length * 6)); B.add(sweep(c.P, o.side || X, () => [w / 2, t / 2, 1], { n: 12, e: 8 }), mat, null, o.col); return K; },
      // a sling swivel: a loop of round wire in the x-y plane at z, hanging from y (its top) on a small block
      swivel(mat, x, y, z, w, h, o) { o = o || {}; K.box(mat, w * 0.5, 0.005, 0.009, x, y - 0.0025, z, { col: 1.2 });
        B.add(MO.tube([[x - w * 0.2, y - 0.004, z], [x - w * 0.5, y - 0.006, z], [x - w * 0.55, y - h * 0.6, z], [x - w * 0.35, y - h, z], [x + w * 0.35, y - h, z], [x + w * 0.55, y - h * 0.6, z], [x + w * 0.5, y - 0.006, z], [x + w * 0.2, y - 0.004, z]], o.r || 0.0016, 6), mat, null, 0.9); return K; }
    };
    return K;
  }
  const HEAD = [[1, 0], [1, 0.2], [0.82, 0.46], [0.45, 0.6], [0.0001, 0.63]], DOME = [[1, 0], [0.97, 0.22], [0.75, 0.45], [0.4, 0.56], [0, 0.58]];      // a screw's and a rivet's head, in radii
  const orient = (x, y, z, d, a) => new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromUnitVectors(Y, v(d[0], d[1], d[2]).normalize()), v(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationY(a));
  const done = (B, grp) => { B.build(grp, { layer: 1, cast: false, receive: false, ao: false }); return grp; };
  const doneHand = (B, grp) => { done(B, grp); grp.traverse((o) => { if (o.isMesh && (o.material === MO.mat(GL) || o.material === MO.mat(WO))) MO.body.weld(o.geometry); }); return grp; };      // (its many small triangles share their corners)

  // =====================================================================================================  the gun
  const FEY = -0.0355, FEB = 0.0205;     // fore-end section: centre height and half height
  const TOPY = 0.030, BORE = 0.010, SIGHT_Y = 0.044;
  const GT = v(0, -0.056, 0.022), GB = v(0, -0.150, 0.058);                      // pistol grip axis: top and bottom centres
  const GA = GB.clone().sub(GT).normalize(), GF = v(0, -GA.z, GA.y);            // down the grip; out of its front

  function buildGun(gun) {
    const B = newB(), K = kit(B);
    // --- receiver: a milled bar with chamfered top edges. The right wall is its own plate with the ejection port and
    // the cocking slot cut through it, and black behind, so the bolt really sits inside
    B.add(wear(MO.extrude([[-0.020, -0.014], [0.016, -0.014], [0.016, TOPY], [-0.0165, TOPY], [-0.020, 0.0255]], 0.292), 1.1), SB, MO.xf(0, 0, -0.065));
    B.add(wear(MO.extrude([[0.016, 0.0255], [0.020, 0.0255], [0.0165, TOPY], [0.016, TOPY]], 0.292), 1.1), SB, MO.xf(0, 0, -0.065));
    K.side(SB, [[-0.211, -0.014], [0.081, -0.014], [0.081, 0.0255], [-0.211, 0.0255]], 0.004, 0.018, { k: 0,
      holes: [[[-0.112, -0.010], [-0.058, -0.010], [-0.058, 0.009], [-0.112, 0.009]], [[-0.119, 0.0165], [-0.040, 0.0165], [-0.040, 0.0228], [-0.119, 0.0228]]] });
    K.box(VO, 0.0006, 0.036, 0.084, 0.0162, 0.0062, -0.079, { ch: 0, k: 0 });
    // bright lips round the port and slot
    [[-0.0105, 0.0007, 0.055, -0.085], [0.0095, 0.0007, 0.055, -0.085], [0.0162, 0.0006, 0.080, -0.0795], [0.0231, 0.0006, 0.080, -0.0795]].forEach((q) => K.box(SB, 0.0012, q[1], q[2], 0.0199, q[0], q[3], { ch: 0.0003, col: 2.2, k: 0 }));
    K.box(SB, 0.041, 0.0452, 0.009, 0, 0.008, 0.0845, { ch: 0.003, k: 1.3 });                       // rear cap (buffer end)
    K.box(SB, 0.041, 0.0452, 0.011, 0, 0.008, -0.2135, { ch: 0.0025, k: 1.3 });                     // front trunnion
    K.rx(SD, 0.0036, 0.0426, 0, 0.008, 0.070, { col: 1.5 });                                        // buffer pin
    K.rx(SD, 0.0042, 0.0036, -0.0212, 0.004, -0.088, { col: 1.5 }).rx(ST, 0.0018, 0.002, -0.0235, 0.004, -0.088);   // ejector
    K.box(SB, 0.0012, 0.006, 0.050, -0.0203, -0.006, -0.155, { ch: 0.0004, col: 1.3 });             // rib on the left of the nose
    for (let i = 0; i < 2; i++) K.rx(SD, 0.0022, 0.0412, 0, 0.018, -0.185 + i * 0.022, { col: 1.4 });
    // --- frame (trigger housing) with the boss the grip bolts to
    K.side(SB, [[-0.110, -0.014], [0.088, -0.014], [0.088, -0.034], [0.060, -0.040], [0.0444, -0.0474], [-0.0004, -0.0646], [-0.006, -0.056], [-0.008, -0.040], [-0.110, -0.040]], 0.036, 0, { bev: 0.001, col: 0.92, k: 1.2 });
    K.box(SB, 0.0335, 0.009, 0.051, 0, -0.0428, -0.082, { ch: 0.0015, col: 0.9 });                  // magazine well collar
    K.box(VO, 0.026, 0.0006, 0.042, 0, -0.0472, -0.082, { ch: 0, k: 0 });
    // pins through the frame (heads show on both sides)
    [[-0.026, -0.034, 0.0022], [0.010, -0.030, 0.0020], [0.034, -0.0195, 0.0020], [0.072, -0.025, 0.0030], [-0.068, -0.029, 0.0022], [-0.100, -0.021, 0.0018], [0.052, -0.030, 0.0016]].forEach((q) => { K.rx(SD, q[2], 0.0396, 0, q[1], q[0], { col: 1.6 }); K.dome(SD, q[2] * 1.35, -0.0196, q[1], q[0], [-1, 0, 0]); });      // (domed heads on the side you see)
    // fire selector and safety (left side): pivot disc, paddle, knurled knob
    const lever = (pz, py, ang, len) => {
      const s = Math.sin(ang), c = Math.cos(ang);
      K.rx(SD, 0.0048, 0.004, -0.0205, py, pz, { col: 1.35 }).rx(ST, 0.0016, 0.0012, -0.0228, py, pz);
      K.box(SD, 0.0026, 0.0052, len, -0.0222, py + s * len / 2, pz - c * len / 2, { rx: ang, col: 1.3, ch: 0.0008 });
      K.rx(SD, 0.0031, 0.007, -0.0245, py + s * len, pz - c * len, { col: 1.7 });
      for (let i = 0; i < 3; i++) K.rx(SD, 0.0035, 0.0007, -0.0232 - i * 0.0018, py + s * len, pz - c * len, { col: 1.2, k: 0 });
    };
    lever(0.000, -0.0235, 0.35, 0.017); lever(0.030, -0.0235, -0.25, 0.017);
    K.rx(SD, 0.0012, 0.003, -0.0195, -0.017, -0.016, { col: 1.5 }).rx(SD, 0.0012, 0.003, -0.0195, -0.030, 0.014, { col: 1.5 });   // lever stops
    // magazine catch (left)
    K.box(SD, 0.0024, 0.0065, 0.034, -0.0200, -0.0285, -0.066, { col: 1.25, ch: 0.0008 }).rx(SD, 0.003, 0.004, -0.0205, -0.0285, -0.052, { col: 1.5 });
    K.box(SD, 0.0042, 0.011, 0.009, -0.0212, -0.031, -0.0445, { col: 1.3, ch: 0.001 });
    for (let i = 0; i < 4; i++) K.box(SD, 0.0008, 0.0012, 0.0086, -0.0236, -0.0275 - i * 0.0024, -0.0445, { col: 1.7, ch: 0.0003, k: 0 });
    K.box(SD, 0.004, 0.006, 0.006, -0.0195, -0.0285, -0.084, { col: 1.2 });
    // frame latch (rear, left) and its right-side twin
    K.box(SD, 0.002, 0.006, 0.012, -0.0198, -0.0245, 0.079, { col: 1.3, ch: 0.0006 });
    // --- trigger guard: a flat strap
    const gp = cr([v(0, -0.039, -0.058), v(0, -0.054, -0.058), v(0, -0.0635, -0.052), v(0, -0.066, -0.040), v(0, -0.066, -0.021), v(0, -0.0635, -0.012), v(0, -0.056, -0.0065)], 22);
    B.add(sweep(gp.P, X, () => [0.006, 0.0016, 1.15], { n: 8, e: 4 }), SB);
    K.rx(SD, 0.0021, 0.0396, 0, -0.034, -0.026, { col: 1.6 });
    // --- barrel: smooth, slightly tapered, with the breech collar and a crowned muzzle
    B.add(MO.lathe([[0, 0], [0.0128, 0], [0.0128, 0.016], [0.0116, 0.019], [0.0112, 0.030], [0.0093, 0.262], [0.0088, 0.267], [0.0064, 0.267], [0.0057, 0.2655], [0.0057, 0.245], [0, 0.245]], 18), SB, MO.xf(0, BORE, -0.215, -PI / 2, 0, 0));
    B.add(new THREE.CylinderGeometry(0.0056, 0.0056, 0.001, 12), VO, MO.xf(0, BORE, -0.4775, PI / 2, 0, 0));
    K.rz(SB, 0.0139, 0.004, 0, BORE, -0.2215, { col: 1.25, seg: 16 });
    K.rz(ST, 0.0090, 0.0012, 0, BORE, -0.4812, { col: 1.5, seg: 16, k: 0 });                      // worn crown
    B.add(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0016, 12), VO, MO.xf(0, BORE, -0.4814, PI / 2, 0, 0));
    // front sight: band, base and a ramped blade whose tip is exactly on the sight line
    const fz = -0.468;
    K.rz(SB, 0.0113, 0.014, 0, BORE, fz, { col: 1.15, seg: 16 }).box(SD, 0.008, 0.006, 0.014, 0, 0.0228, fz, { col: 1.2 });
    K.side(SD, [[fz + 0.006, 0.024], [fz + 0.006, SIGHT_Y], [fz + 0.003, SIGHT_Y], [fz - 0.007, 0.028], [fz - 0.007, 0.024]], 0.0022, 0, { k: 0, col: 1.5 });
    K.rx(ST, 0.0011, 0.0092, 0, 0.0222, fz - 0.003);
    // --- rear sight: base plate, peep leaf with a real hole, two protective ears
    K.box(SD, 0.030, 0.0032, 0.037, 0, 0.0313, 0.052, { ch: 0.001, col: 1.15 });
    const hole = []; for (let i = 0; i < 14; i++) hole.push([Math.cos(i / 14 * PI * 2) * 0.0026, SIGHT_Y + Math.sin(i / 14 * PI * 2) * 0.0026]);
    B.add(wear(MO.extrude([[-0.0072, 0.0322], [0.0072, 0.0322], [0.0072, 0.0495], [0.0042, 0.0530], [-0.0042, 0.0530], [-0.0072, 0.0495]], 0.0022, [hole]), 0.9), SD, MO.xf(0, 0, 0.058), 1.2);
    [-1, 1].forEach((s) => {
      K.side(SD, [[0.034, 0.0322], [0.0705, 0.0322], [0.0705, 0.0385], [0.063, 0.0545], [0.054, 0.0545], [0.034, 0.0372]], 0.0024, s * 0.0128, { bev: 0.0004, col: 1.25, k: 1.3 });
      K.screw(SD, 0.0019, s * 0.0085, 0.0329, 0.040, [0, 1, 0]);      // the sight base's screws
    });
    // --- grip mount bar under the barrel, and the walnut fore-end with a finger groove down each side
    K.box(SB, 0.016, 0.015, 0.133, 0, -0.0085, -0.2825, { ch: 0.002, col: 0.95 });
    const fe = [], fzs = [-0.118, -0.121, -0.126, -0.150, -0.190, -0.230, -0.270, -0.310, -0.334, -0.341, -0.345];
    fzs.forEach((z, i) => {
      const k = i === 0 || i === fzs.length - 1 ? 0.86 : i === 1 || i === fzs.length - 2 ? 0.96 : 1, drop = i >= 8 ? (i - 7) * 0.0012 : 0;
      fe.push(ringPts(v(0, FEY - drop * 0.3, z), X, NY, 0.0245 * k, (FEB - drop * 0.5) * k, 3.4, 28, (x, y) => [x * (1 - 0.20 * Math.exp(-Math.pow((y + 0.0057) / 0.0036, 2)) * (i > 1 && i < 9 ? 1 : 0.3)), y]));
    });
    B.add(loft(fe), W);
    K.ry(SD, 0.0058, 0.0012, 0, -0.0558, -0.175, { col: 1.2 }).ry(SD, 0.0058, 0.0012, 0, -0.0558, -0.228, { col: 1.2 }).screw(SD, 0.0042, 0, -0.0564, -0.175, [0, -1, 0]).screw(SD, 0.0042, 0, -0.0564, -0.228, [0, -1, 0]);      // fore-end screws in their washers
    // barrel band round fore-end and barrel, with the sling swivel under it
    const band = (z, g) => {
      const out = [];
      for (let i = 0; i < 15; i++) { const q = superPt(0.0245 + g, FEB + g, 3.4, (-20 + i * 220 / 14) * PI / 180); out.push(v(q[0], FEY - q[1], z)); }
      for (let i = 0; i < 7; i++) { const a = (180 + i * 30) * PI / 180; out.push(v(Math.cos(a) * (0.0108 + g), BORE - Math.sin(a) * (0.0108 + g), z)); }
      return out;
    };
    B.add(loft([band(-0.3195, 0.0004), band(-0.320, 0.0013), band(-0.331, 0.0013), band(-0.3315, 0.0004)], { cols: [1.6, 1.15, 1.15, 1.6] }), SD);
    K.rx(SD, 0.0022, 0.0545, 0, -0.012, -0.3255, { col: 1.6 }).dome(SD, 0.0029, -0.0272, -0.012, -0.3255, [-1, 0, 0]);
    K.box(SD, 0.009, 0.006, 0.009, 0, -0.0595, -0.3255, { col: 1.2 });
    B.add(MO.tube([[-0.003, -0.0605, -0.3255], [-0.014, -0.0615, -0.3255], [-0.017, -0.070, -0.3255], [-0.012, -0.0765, -0.3255], [0.012, -0.0765, -0.3255], [0.017, -0.070, -0.3255], [0.014, -0.0615, -0.3255], [0.003, -0.0605, -0.3255]], 0.0015, 6), ST, null, 0.8);
    /* the sling (December 2026; it used to be a short tab, kept off so it never hung across the hands): cotton webbing
       through the front swivel, folded back on itself under a steel keeper, hanging in a loose curve well below the hands
       to a buckle and the rear swivel under the stock */
    K.strap(WEB, [[0, -0.079, -0.3285], [0, -0.0805, -0.3195], [0, -0.092, -0.300], [0, -0.125, -0.255], [0, -0.162, -0.18], [0, -0.188, -0.085], [0, -0.197, 0.01], [0, -0.19, 0.105], [0, -0.172, 0.185], [0, -0.150, 0.24], [0, -0.1395, 0.2635]], 0.031, 0.0024);
    K.strap(WEB, [[0, -0.0752, -0.3305], [0, -0.0838, -0.3215], [0, -0.0965, -0.304], [0, -0.1285, -0.259]], 0.031, 0.0024, { col: 0.9 });
    K.box(SD, 0.036, 0.0105, 0.008, 0, -0.1115, -0.2775, { rx: 0.63, ch: 0.0012, col: 1.1 }).box(SD, 0.0365, 0.0062, 0.019, 0, -0.1785, 0.152, { rx: -0.22, ch: 0.001, col: 1.15 }).rx(ST, 0.0011, 0.034, 0, -0.1745, 0.1525);
    // --- walnut pistol grip with finger grooves down the front
    const gr = [], NB = GA.clone().cross(X);                                       // NB points out of the back of the grip
    for (let i = 0; i <= 20; i++) {
      const s = i / 20, t = -0.004 + s * 0.104, end = i === 20 ? 0.9 : 1;
      gr.push(ringPts(GT.clone().addScaledVector(GA, t), X, NB, (0.0162 + 0.0024 * s) * end, (0.0240 + 0.0032 * s * s) * end, 2.5, 16,
        (x, y) => [x, y < 0 ? y * (1 - 0.055 * Math.cos((t - 0.012) / 0.0214 * PI * 2) * MO.sat(-y / 0.012) * MO.sat((0.075 - t) / 0.01)) : y]));
    }
    [0.72, 0.4].forEach((k, i) => gr.push(ringPts(GT.clone().addScaledVector(GA, 0.1015 + i * 0.0012), X, NB, 0.0186 * k, 0.0272 * k, 2.5, 16)));
    B.add(loft(gr), W);
    B.add(rodG(0.0045, 0.003, 0.8), SD, new THREE.Matrix4().makeRotationX(Math.atan2(GA.z, -GA.y) * -1).setPosition(GB.x, GB.y - 0.0028, GB.z + 0.001), 1.4);   // grip screw
    // --- walnut buttstock (cheap: mostly behind the camera), steel butt plate, cross bolt, rear swivel
    const st = [[0.087, -0.011, -0.040, 0.0165], [0.094, -0.007, -0.044, 0.0178], [0.110, -0.002, -0.051, 0.0188], [0.135, 0.000, -0.062, 0.0195], [0.200, -0.012, -0.092, 0.021], [0.270, -0.026, -0.125, 0.022], [0.322, -0.036, -0.150, 0.022]];
    B.add(loft(st.map((q) => ringPts(v(0, (q[1] + q[2]) / 2, q[0]), X, Y, q[3], (q[1] - q[2]) / 2, 2.7, 14))), W);
    B.add(loft([[0.3215, 0.0008], [0.3285, 0.0008], [0.3295, -0.0012]].map((q) => ringPts(v(0, -0.093, q[0]), X, Y, 0.022 + q[1], 0.057 + q[1], 2.7, 14)), { cols: [1.1, 1.5, 1.1] }), SD);
    K.screw(SD, 0.0028, 0, -0.058, 0.3302, [0, 0, 1]).screw(SD, 0.0028, 0, -0.128, 0.3302, [0, 0, 1]).rz(SD, 0.0075, 0.0012, 0, -0.092, 0.3295, { col: 1.3 });
    K.rx(SD, 0.0046, 0.0385, 0, -0.027, 0.108, { col: 1.5 }).rx(ST, 0.0017, 0.0397, 0, -0.027, 0.108).screw(SD, 0.0047, -0.0193, -0.027, 0.108, [-1, 0, 0]);      // the stock's cross bolt, its slotted head on the left
    K.box(SD, 0.009, 0.004, 0.022, 0, -0.1215, 0.262, { rx: -0.44, col: 1.2 });
    B.add(MO.tube([[-0.003, -0.122, 0.262], [-0.016, -0.124, 0.262], [-0.016, -0.137, 0.266], [0.016, -0.137, 0.266], [0.016, -0.124, 0.262], [0.003, -0.122, 0.262]], 0.0015, 5), ST, null, 0.8);
    done(B, gun);
  }

  function buildBolt(grp) {
    const B = newB(), K = kit(B);
    K.box(ST, 0.0022, 0.0178, 0.075, 0.0180, -0.0005, -0.0935, { ch: 0.0006, col: 0.55, k: 0.6 });   // bolt, seen through the port
    K.box(SD, 0.0008, 0.0032, 0.022, 0.0192, 0.0035, -0.076, { ch: 0.0003, col: 0.8, k: 0 });      // extractor
    K.rx(ST, 0.0028, 0.013, 0.0225, 0.0196, -0.108, { col: 0.9 });                                 // handle stem through the slot
    K.rx(ST, 0.0060, 0.013, 0.0335, 0.0196, -0.108, { col: 0.75, seg: 12 });
    for (let i = 0; i < 4; i++) K.rx(ST, 0.0066, 0.0011, 0.0292 + i * 0.0029, 0.0196, -0.108, { col: 1.15, seg: 12, k: 0 });   // knurled rings
    return done(B, grp);
  }

  function buildMag(grp) {       // origin: top of the magazine, inside the well
    const B = newB(), K = kit(B);
    K.box(SD, 0.0235, 0.245, 0.039, 0, -0.1225, 0, { ch: 0.0022, k: 1.4 });
    K.box(SD, 0.0262, 0.0042, 0.0416, 0, -0.2455, 0, { ch: 0.0012, col: 1.3, k: 1.4 });          // floor plate
    K.box(SD, 0.009, 0.238, 0.0022, 0, -0.123, 0.0199, { ch: 0.001, col: 1.2 });                  // spine rib
    [-1, 1].forEach((s) => {
      K.box(SD, 0.0012, 0.200, 0.0045, s * 0.0119, -0.135, -0.0105, { ch: 0.0005, col: 1.25 });   // stamped rib
      for (let i = 0; i < 5; i++) {                                                               // witness holes
        B.add(new THREE.CylinderGeometry(0.0027, 0.0027, 0.0008, 10), VO, MO.xf(s * 0.01178, -0.066 - i * 0.040, 0.0085, 0, 0, PI / 2));
        K.rx(SD, 0.0036, 0.0006, s * 0.01172, -0.066 - i * 0.040, 0.0085, { col: 1.5, k: 0 });
      }
    });
    K.box(ST, 0.012, 0.004, 0.030, 0, -0.001, -0.002, { ch: 0.0015, col: 0.8 });                  // follower / feed lips
    return done(B, grp);
  }

  function buildTrigger(grp) {   // origin: the pivot
    const B = newB();
    const p = cr([v(0, 0.004, 0.0015), v(0, -0.006, -0.002), v(0, -0.016, -0.0045), v(0, -0.0235, -0.0042), v(0, -0.0285, -0.001)], 12);
    B.add(sweep(p.P, X, (i) => [0.0032 - i * 0.00004, 0.0022 - i * 0.00006, 1.5], { n: 8, e: 3, domeB: 0.001 }), SD);
    return done(B, grp);
  }

  // =====================================================================================================  the rifle
  /* An M1 rifle, drawn round the Thompson's two hands so they fit both guns without being remade: its trigger and
     guard are where the Thompson's are, the wrist the right hand closes on follows the same line, and the stock under
     the left hand has the Thompson fore-end's section. What differs is everything you look at: a long walnut stock
     and handguard, the receiver open on top for the clip, the operating rod's handle on the right, a peep sight
     between two ears, and a barrel 18 cm longer (muzzle at z = -0.66). */
  const R_BORE = 0.014, R_SIGHT = 0.052, R_MUZ = -0.66;
  function buildRifle(gun) {
    const B = newB(), K = kit(B);
    // --- walnut: the stock under the left hand, the handguard over the barrel, the block under the receiver, wrist, butt
    const fe = [], fzs = [-0.098, -0.106, -0.116, -0.160, -0.240, -0.320, -0.385, -0.405, -0.413, -0.417];
    fzs.forEach((z, i) => { const k = i === 0 || i === fzs.length - 1 ? 0.86 : i === 1 || i === fzs.length - 2 ? 0.96 : 1; fe.push(ringPts(v(0, FEY, z), X, NY, 0.0245 * k, FEB * k, 3.2, 24)); });
    B.add(loft(fe), W);
    const hg = [], hzs = [-0.118, -0.124, -0.135, -0.200, -0.300, -0.385, -0.398, -0.404];
    hzs.forEach((z, i) => { const k = i === 0 || i === hzs.length - 1 ? 0.8 : i === 1 || i === hzs.length - 2 ? 0.94 : 1; hg.push(ringPts(v(0, R_BORE + 0.002, z), X, Y, 0.0205 * k, 0.0185 * k, 2.6, 18)); });
    B.add(loft(hg), W, null, 0.9);
    K.box(W, 0.037, 0.016, 0.28, 0, -0.008, -0.262, { ch: 0.004, k: 0.3 });
    K.box(W, 0.047, 0.038, 0.2, 0, -0.03, -0.004, { ch: 0.008, k: 0.4 });
    const gr = [], NB = GA.clone().cross(X);
    for (let i = 0; i <= 14; i++) { const s = i / 14, t = -0.004 + s * 0.104, end = i === 14 ? 0.9 : 1; gr.push(ringPts(GT.clone().addScaledVector(GA, t), X, NB, (0.0162 + 0.0024 * s) * end, (0.0240 + 0.0032 * s * s) * end, 2.5, 14)); }
    B.add(loft(gr), W);
    const st = [[0.087, -0.011, -0.040, 0.0165], [0.094, -0.007, -0.044, 0.0178], [0.110, -0.002, -0.051, 0.0188], [0.135, 0.000, -0.062, 0.0195], [0.200, -0.012, -0.092, 0.021], [0.270, -0.026, -0.125, 0.022], [0.322, -0.036, -0.150, 0.022]];
    B.add(loft(st.map((q) => ringPts(v(0, (q[1] + q[2]) / 2, q[0]), X, Y, q[3], (q[1] - q[2]) / 2, 2.7, 14))), W);
    B.add(loft([[0.3215, 0.0008], [0.3285, 0.0008], [0.3295, -0.0012]].map((q) => ringPts(v(0, -0.093, q[0]), X, Y, 0.022 + q[1], 0.057 + q[1], 2.7, 14)), { cols: [1.1, 1.5, 1.1] }), SD);
    // --- the receiver: a steel block open on top, a hump at the back for the sight
    K.box(SB, 0.038, 0.036, 0.19, 0, 0.011, -0.012, { ch: 0.004, k: 1.2 });
    K.box(VO, 0.021, 0.0006, 0.068, 0, 0.0294, -0.04, { ch: 0, k: 0 });
    [-0.0118, 0.0118].forEach((x) => K.box(SB, 0.0018, 0.0012, 0.068, x, 0.0297, -0.04, { ch: 0.0004, col: 2.0, k: 0 }));       // bright rails of the opening
    K.box(SB, 0.04, 0.015, 0.036, 0, 0.0335, 0.064, { ch: 0.004, k: 1.2 });
    // the peep: a thin ring on a short neck, wide enough to see a man through (24 December 2026: aimed, you look through it; weapon.js, line)
    const hole = [], ring = [[-0.0035, 0.04], [0.0035, 0.04]]; for (let i = 0; i < 20; i++) hole.push([Math.cos(i / 20 * PI * 2) * 0.0066, R_SIGHT + Math.sin(i / 20 * PI * 2) * 0.0066]);
    for (let i = 0; i <= 20; i++) { const a = -1.16 + i / 20 * (PI + 2.32); ring.push([Math.cos(a) * 0.0084, R_SIGHT + Math.sin(a) * 0.0084]); }
    B.add(wear(MO.extrude(ring, 0.0022, [hole]), 0.9), SD, MO.xf(0, 0, 0.071), 1.2);
    [-1, 1].forEach((s) => {
      K.side(SD, [[0.05, 0.04], [0.087, 0.04], [0.087, 0.047], [0.079, 0.063], [0.069, 0.063], [0.05, 0.045]], 0.0026, s * 0.0135, { bev: 0.0004, col: 1.25, k: 1.3 });
      K.rx(SD, 0.0075, 0.007, s * 0.0235, 0.046, 0.069, { col: 1.4, seg: 12 });
      for (let i = 0; i < 3; i++) K.rx(SD, 0.0079, 0.0008, s * (0.0215 + i * 0.002), 0.046, 0.069, { col: 1.9, seg: 12, k: 0 });
    });
    K.rx(SD, 0.0026, 0.04, 0, 0.004, 0.05, { col: 1.5 }).rx(SD, 0.0022, 0.04, 0, 0.0, -0.08, { col: 1.5 }).dome(SD, 0.0032, -0.0198, 0.004, 0.05, [-1, 0, 0]).dome(SD, 0.0028, -0.0198, 0.0, -0.08, [-1, 0, 0]);
    K.box(SD, 0.003, 0.0095, 0.013, -0.0196, 0.009, -0.004, { ch: 0.0008, col: 1.2 }).dome(SD, 0.0016, -0.0212, 0.0115, -0.004, [-1, 0, 0]);      // the clip latch, on the left of the receiver
    // the front handguard's steel ferrule where it meets the receiver
    B.add(loft([-0.1185, -0.119, -0.1265, -0.127].map((z, i) => ringPts(v(0, R_BORE + 0.002, z), X, Y, 0.0205 + (i % 3 ? 0.0012 : 0.0004), 0.0185 + (i % 3 ? 0.0012 : 0.0004), 2.6, 18)), { cols: [1.5, 1.05, 1.05, 1.5] }), SD);
    // --- trigger guard and floor plate (the Thompson's guard, so the same finger reaches the same trigger)
    const gp = cr([v(0, -0.039, -0.058), v(0, -0.054, -0.058), v(0, -0.0635, -0.052), v(0, -0.066, -0.040), v(0, -0.066, -0.021), v(0, -0.0635, -0.012), v(0, -0.056, -0.0065)], 22);
    B.add(sweep(gp.P, X, () => [0.006, 0.0016, 1.15], { n: 8, e: 4 }), SB);
    K.box(SB, 0.03, 0.005, 0.105, 0, -0.0505, -0.062, { ch: 0.002, col: 1.1 });
    K.box(SD, 0.0068, 0.0085, 0.0042, 0, -0.0468, -0.0598, { ch: 0.0009, col: 1.25 });      // the safety, at the front of the guard
    // --- barrel, gas cylinder under it, front sight between two ears, the band that closes the stock
    B.add(MO.lathe([[0, 0], [0.0105, 0], [0.0105, 0.02], [0.0088, 0.03], [0.0082, 0.5], [0.0076, 0.553], [0.0052, 0.553], [0.0045, 0.551], [0.0045, 0.53], [0, 0.53]], 16), SB, MO.xf(0, R_BORE, -0.107, -PI / 2, 0, 0));
    B.add(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0016, 12), VO, MO.xf(0, R_BORE, R_MUZ - 0.0002, PI / 2, 0, 0));
    K.rz(ST, 0.0079, 0.0012, 0, R_BORE, R_MUZ, { col: 1.5, seg: 16, k: 0 });
    K.rz(SB, 0.0078, 0.2, 0, R_BORE - 0.0185, -0.535, { seg: 12, col: 1.05 }).rz(SD, 0.0063, 0.008, 0, R_BORE - 0.0185, -0.639, { col: 1.4, seg: 10 });
    K.box(SB, 0.019, 0.036, 0.016, 0, R_BORE - 0.007, -0.626, { ch: 0.003, col: 1.1 });
    const fz = -0.626;
    K.box(SD, 0.02, 0.006, 0.02, 0, R_BORE + 0.012, fz, { ch: 0.001, col: 1.2 });
    K.side(SD, [[fz + 0.006, 0.028], [fz + 0.006, R_SIGHT], [fz + 0.003, R_SIGHT], [fz - 0.006, 0.034], [fz - 0.006, 0.028]], 0.0022, 0, { k: 0, col: 1.5 });
    [-1, 1].forEach((s) => K.side(SD, [[fz - 0.009, 0.028], [fz + 0.009, 0.028], [fz + 0.009, 0.05], [fz + 0.004, 0.057], [fz - 0.004, 0.057], [fz - 0.009, 0.05]], 0.0018, s * 0.0088, { k: 0.8, col: 1.25, bev: 0.0003 }));
    K.box(SD, 0.053, 0.066, 0.012, 0, -0.012, -0.412, { ch: 0.005, col: 1.2, k: 1.3 });
    K.rx(SD, 0.0022, 0.056, 0, -0.03, -0.412, { col: 1.6 }).dome(SD, 0.0029, -0.0272, -0.03, -0.412, [-1, 0, 0]);
    /* the sling (December 2026): webbing from a swivel under the gas cylinder, doubled back under a keeper, hanging in a
       long loose curve below the hands to a buckle and the swivel under the butt */
    K.swivel(SD, 0, R_BORE - 0.0262, -0.586, 0.03, 0.018).swivel(SD, 0, -0.1215, 0.262, 0.032, 0.016);
    K.strap(WEB, [[0, -0.0335, -0.5905], [0, -0.0345, -0.581], [0, -0.05, -0.553], [0, -0.105, -0.46], [0, -0.16, -0.34], [0, -0.2, -0.21], [0, -0.222, -0.07], [0, -0.218, 0.05], [0, -0.2, 0.14], [0, -0.172, 0.21], [0, -0.150, 0.248], [0, -0.1395, 0.2635]], 0.031, 0.0024);
    K.strap(WEB, [[0, -0.0298, -0.5925], [0, -0.0372, -0.5835], [0, -0.0535, -0.5565], [0, -0.096, -0.486]], 0.031, 0.0024, { col: 0.9 });
    K.box(SD, 0.036, 0.0105, 0.008, 0, -0.084, -0.505, { rx: 0.55, ch: 0.0012, col: 1.1 }).box(SD, 0.0365, 0.0062, 0.019, 0, -0.2075, 0.105, { rx: -0.3, ch: 0.001, col: 1.15 }).rx(ST, 0.0011, 0.034, 0, -0.2035, 0.1055);
    done(B, gun);
  }
  function buildRifleBolt(grp) {       // the operating rod: its handle on the right, the rod forward under the barrel, the bolt's top in the opening
    const B = newB(), K = kit(B);
    K.box(ST, 0.014, 0.011, 0.022, 0.027, 0.016, -0.07, { ch: 0.003, col: 0.8 }); K.rx(ST, 0.0042, 0.012, 0.031, 0.016, -0.061, { col: 0.9 });
    K.box(SD, 0.005, 0.007, 0.26, 0.0215, 0.002, -0.2, { ch: 0.001, col: 1.2 });
    K.box(ST, 0.017, 0.006, 0.05, 0, 0.0262, -0.02, { ch: 0.002, col: 0.7, k: 0.6 });
    return done(B, grp);
  }
  function buildClip(grp) {            // origin: the top of the clip, level with the receiver's opening
    // eight rounds in two columns of four, in a clip of bent steel: two sides with a rib along each, a back, open at the front and on top
    const B = newB(), K = kit(B);
    for (let r = 0; r < 4; r++) [-1, 1].forEach((s) => { const x = s * (r ? 0.0053 : 0.0058), y = -0.001 - r * 0.0098 + (r && s > 0 ? 0.0012 : 0);
      // (the two on top are seen close: a rim, the groove before it and a primer in the middle of the base)
      if (r) B.add(rodG(0.0056, 0.05, 0.5, 8), 'brass', MO.xf(x, y, 0.004, PI / 2, 0, 0), 0.8);
      else [[[[0, 0.0003], [0.0021, 0.0003]], 0.95], [[[0.0021, 0.0003], [0.0025, 0.0003]], 0.3], [[[0.0025, 0], [0.0052, 0]], 0.8], [[[0.0052, 0], [0.0056, 0.0004], [0.0056, 0.0013]], 1.1], [[[0.0056, 0.0013], [0.0049, 0.0015], [0.0049, 0.0026], [0.0056, 0.0034]], 0.4], [[[0.0056, 0.0034], [0.0056, 0.0502]], 0.85]].forEach((q) => B.add(MO.lathe(q[0], 16), 'brass', MO.xf(x, y, 0.0292, -PI / 2, 0, 0), q[1]));
      B.add(MO.lathe([[0, 0], [0.0042, 0], [0.0038, 0.012], [0.0018, 0.024], [0, 0.026]], 10), 'brass', MO.xf(x, y, -0.021, -PI / 2, 0, 0), 0.5); });
    [-1, 1].forEach((s) => { K.box(ST, 0.0011, 0.0325, 0.043, s * 0.0116, -0.0205, 0.0085, { ch: 0.0004, col: 0.62 }); K.box(ST, 0.0010, 0.0026, 0.037, s * 0.0123, -0.0215, 0.0085, { ch: 0.0004, col: 0.8 }); });
    K.box(ST, 0.0238, 0.0325, 0.0011, 0, -0.0205, 0.0302, { ch: 0.0004, col: 0.62 }); K.box(ST, 0.022, 0.0012, 0.04, 0, -0.0365, 0.0085, { ch: 0.0004, col: 0.5 });
    return done(B, grp);
  }

  // =====================================================================================================  the scoped rifle
  /* A bolt-action sniper rifle of the M1903A4 kind, built on the M1's lines so the same two hands fit: the same wrist,
     pistol grip, trigger and guard, and the fore-end the left hand holds. What differs: a round receiver with a bolt
     whose handle is bent down to clear the scope, a longer fore-end with two bands, no iron sights, a barrel to
     z = -0.70, and a telescope on two rings, its eyepiece over the wrist (the eye point is `sight`, 9 cm behind it). */
  const S_MUZ = -0.70, SC_Y = 0.061, SC_Z = 0.072, SC_LEN = 0.295;      // the muzzle; the scope's axis height and where its eyepiece ends
  const KNOB = v(0.0425, -0.0215, 0.035);                               // the bolt knob, from the bore axis, handle down
  function buildSniper(gun) {
    const B = newB(), K = kit(B);
    // --- walnut: fore-end (longer than the M1's), handguard, the block under the receiver, wrist and grip, butt
    // (with a grasping groove along each side, from 0.18 to 0.34 m out, as on the rifle's own stock)
    const fe = [], fzs = [-0.098, -0.106, -0.116, -0.160, -0.172, -0.186, -0.26, -0.334, -0.348, -0.360, -0.430, -0.452, -0.462, -0.466];
    fzs.forEach((z, i) => { const k = i === 0 || i === fzs.length - 1 ? 0.86 : i === 1 || i === fzs.length - 2 ? 0.96 : 1, t = MO.sat((-z - 0.3) / 0.17), gk = MO.sat((-z - 0.168) / 0.016) * MO.sat((0.352 + z) / 0.016);
      fe.push(ringPts(v(0, FEY + t * 0.006, z), X, NY, 0.0245 * k * (1 - 0.14 * t), FEB * k * (1 - 0.22 * t), 3.2, 32, (x, y) => [x * (1 - 0.15 * gk * Math.exp(-Math.pow((y + 0.0085) / 0.0034, 2))), y])); });
    B.add(loft(fe), W);
    const hg = [], hzs = [-0.138, -0.144, -0.155, -0.230, -0.340, -0.430, -0.441, -0.446];
    hzs.forEach((z, i) => { const k = i === 0 || i === hzs.length - 1 ? 0.8 : i === 1 || i === hzs.length - 2 ? 0.94 : 1; hg.push(ringPts(v(0, R_BORE + 0.001, z), X, Y, 0.0175 * k, 0.0155 * k, 2.6, 18)); });
    B.add(loft(hg), W, null, 0.9);
    K.box(W, 0.037, 0.016, 0.33, 0, -0.008, -0.287, { ch: 0.004, k: 0.3 });
    K.box(W, 0.047, 0.038, 0.2, 0, -0.03, -0.004, { ch: 0.008, k: 0.4 });
    const gr = [], NB = GA.clone().cross(X);
    for (let i = 0; i <= 14; i++) { const s = i / 14, t = -0.004 + s * 0.104, end = i === 14 ? 0.9 : 1; gr.push(ringPts(GT.clone().addScaledVector(GA, t), X, NB, (0.0162 + 0.0024 * s) * end, (0.0240 + 0.0032 * s * s) * end, 2.5, 14)); }
    B.add(loft(gr), W);
    const st = [[0.087, -0.011, -0.040, 0.0165], [0.094, -0.007, -0.044, 0.0178], [0.110, -0.002, -0.051, 0.0188], [0.135, 0.000, -0.062, 0.0195], [0.200, -0.012, -0.092, 0.021], [0.270, -0.026, -0.125, 0.022], [0.322, -0.036, -0.150, 0.022]];
    B.add(loft(st.map((q) => ringPts(v(0, (q[1] + q[2]) / 2, q[0]), X, Y, q[3], (q[1] - q[2]) / 2, 2.7, 14))), W);
    B.add(loft([[0.3215, 0.0008], [0.3285, 0.0008], [0.3295, -0.0012]].map((q) => ringPts(v(0, -0.093, q[0]), X, Y, 0.022 + q[1], 0.057 + q[1], 2.7, 14)), { cols: [1.1, 1.5, 1.1] }), SD);
    // --- the receiver: a round body, a front ring and a bridge, open on top between them so the bolt shows
    const rc = (r, z0, z1, col) => B.add(MO.lathe([[0, 0], [r - 0.0012, 0], [r, 0.0012], [r, z1 - z0 - 0.0012], [r - 0.0012, z1 - z0], [0, z1 - z0]], 20), SB, MO.xf(0, R_BORE, -z0, -PI / 2, 0, 0), col);
    rc(0.0172, 0.092, 0.137, 1.05); rc(0.0158, -0.030, 0.004, 1.05);       // front ring (z -0.092 to -0.137); bridge (z +0.030 to -0.004)
    [-1, 1].forEach((s) => K.box(SB, 0.004, 0.022, 0.093, s * 0.0128, R_BORE - 0.003, -0.048, { ch: 0.0012, k: 1.2 }));     // the walls either side of the bolt
    K.box(SB, 0.026, 0.014, 0.176, 0, -0.005, -0.049, { ch: 0.002, k: 1 });              // the receiver's floor, down into the wood
    K.box(VO, 0.0215, 0.0006, 0.088, 0, R_BORE - 0.012, -0.048, { ch: 0, k: 0 });
    K.box(SB, 0.014, 0.016, 0.05, 0, -0.004, 0.062, { ch: 0.002, k: 1 });               // the tang behind, on the wrist
    K.screw(SD, 0.0034, 0, 0.0042, 0.078, [0, 1, 0]);                                      // its screw
    [[0.03, -0.031], [-0.112, -0.026]].forEach((q) => { K.rx(SD, 0.0062, 0.0012, -0.0236, q[1], q[0], { col: 1.2 }).screw(SD, 0.0042, -0.0242, q[1], q[0], [-1, 0, 0]); });      // the stock's two cross bolts, heads on the left in their washers
    // --- trigger guard and floor plate (as the M1's), the bayonet-less nose cap and a middle band
    const gp = cr([v(0, -0.039, -0.058), v(0, -0.054, -0.058), v(0, -0.0635, -0.052), v(0, -0.066, -0.040), v(0, -0.066, -0.021), v(0, -0.0635, -0.012), v(0, -0.056, -0.0065)], 22);
    B.add(sweep(gp.P, X, () => [0.006, 0.0016, 1.15], { n: 8, e: 4 }), SB);
    K.box(SB, 0.03, 0.005, 0.105, 0, -0.0505, -0.062, { ch: 0.002, col: 1.1 }).screw(SD, 0.0036, 0, -0.0532, -0.104, [0, -1, 0]);
    K.box(SD, 0.046, 0.052, 0.014, 0, -0.009, -0.462, { ch: 0.006, col: 1.25, k: 1.3 });
    K.box(SD, 0.051, 0.06, 0.009, 0, -0.011, -0.33, { ch: 0.0035, col: 1.2, k: 1.3 });
    K.rx(SD, 0.0018, 0.05, 0, -0.03, -0.33, { col: 1.6 }).dome(SD, 0.0025, -0.0256, -0.03, -0.33, [-1, 0, 0]);
    /* the sling (December 2026): a leather one of the period, through a swivel under the nose cap, doubled back through two
       leather keepers with its brass hook between them, hanging loose below the hands to the swivel under the butt */
    K.swivel(SD, 0, -0.035, -0.458, 0.03, 0.017).swivel(SD, 0, -0.1215, 0.262, 0.032, 0.016);
    K.strap(LD, [[0, -0.0535, -0.4625], [0, -0.055, -0.452], [0, -0.075, -0.42], [0, -0.13, -0.33], [0, -0.185, -0.20], [0, -0.215, -0.06], [0, -0.212, 0.06], [0, -0.19, 0.155], [0, -0.16, 0.225], [0, -0.142, 0.257], [0, -0.1395, 0.2635]], 0.032, 0.0034);
    K.strap(LD, [[0, -0.0495, -0.4645], [0, -0.0585, -0.4535], [0, -0.0785, -0.4235], [0, -0.1095, -0.372]], 0.032, 0.0034, { col: 0.85 });
    K.box(LD, 0.038, 0.012, 0.012, 0, -0.0835, -0.412, { rx: 0.56, ch: 0.002, col: 1.1 }).box(LD, 0.038, 0.012, 0.012, 0, -0.1, -0.385, { rx: 0.56, ch: 0.002, col: 1.1 });
    K.box('brass', 0.022, 0.006, 0.014, 0, -0.0925, -0.3985, { rx: 0.56, ch: 0.0015, col: 0.8 });
    // --- barrel: through the stock to a plain crowned muzzle
    const BL = -0.137 - S_MUZ;
    B.add(MO.lathe([[0, 0], [0.0112, 0], [0.0112, 0.02], [0.0094, 0.034], [0.0086, 0.42], [0.0078, BL], [0.0054, BL], [0.0046, BL - 0.002], [0.0046, BL - 0.02], [0, BL - 0.02]], 16), SB, MO.xf(0, R_BORE, -0.137, -PI / 2, 0, 0));
    B.add(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0016, 12), VO, MO.xf(0, R_BORE, S_MUZ - 0.0002, PI / 2, 0, 0));
    K.rz(ST, 0.0076, 0.0012, 0, R_BORE, S_MUZ, { col: 1.5, seg: 16, k: 0 });
    // --- the scope: eyepiece, tube, a saddle with two turrets, the objective bell; glass at both ends
    const LENS = (() => { try { return MO.mat('glass') && 'glass'; } catch (e) { return VO; } })();
    B.add(MO.lathe([[0.0112, 0.005], [0.0119, 0.0004], [0.0156, 0], [0.0161, 0.003], [0.0161, 0.034], [0.0154, 0.041], [0.0116, 0.057], [0.0099, 0.066], [0.0099, 0.112], [0.0108, 0.1155],
      [0.0108, 0.1625], [0.0099, 0.166], [0.0099, 0.228], [0.0117, 0.249], [0.0136, 0.266], [0.0139, 0.291], [0.0124, SC_LEN], [0.0113, 0.29]], 28), SB, MO.xf(0, SC_Y, SC_Z, -PI / 2, 0, 0), 1.1);
    for (const t of [0.007, 0.029]) B.add(MO.lathe([[0.0162, 0], [0.0164, 0.0009], [0.0162, 0.0018]], 28), SB, MO.xf(0, SC_Y, SC_Z - t, -PI / 2, 0, 0), 1.9);      // the eyepiece's two grip rings, worn bright
    B.add(new THREE.CircleGeometry(0.0113, 24), LENS, MO.xf(0, SC_Y, SC_Z - 0.005, 0, 0, 0));                        // the eyepiece's glass, toward you
    B.add(new THREE.CircleGeometry(0.0114, 24), LENS, MO.xf(0, SC_Y, SC_Z - 0.29, 0, PI, 0));                         // the objective's, away from you
    const tz = SC_Z - 0.139;
    K.ry(SB, 0.0074, 0.013, 0, SC_Y + 0.0145, tz, { col: 1.05, seg: 16 }).ry(SD, 0.0079, 0.0022, 0, SC_Y + 0.0205, tz, { col: 1.5, seg: 16 });        // elevation turret and its cap
    K.rx(SB, 0.0074, 0.013, 0.0145, SC_Y, tz, { col: 1.05, seg: 16 }).rx(SD, 0.0079, 0.0022, 0.0205, SC_Y, tz, { col: 1.5, seg: 16 });                // windage, on the right
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; K.box(ST, 0.0011, 0.0016, 0.0011, Math.cos(a) * 0.0078, SC_Y + 0.0213, tz + Math.sin(a) * 0.0078, { ch: 0, col: 1.2, k: 0 }); }     // the cap's knurling
    // two rings, a screw each side, each on its own base: one on the bridge, one on the front ring (the opening between
    // them is where rounds go in, one at a time: with the scope on, a clip won't fit)
    for (const q of [[SC_Z - 0.07, 0.0308, 0.013], [SC_Z - 0.186, 0.0322, -0.1145]]) {
      const z = q[0], top = q[1] + 0.002;
      B.add(MO.lathe([[0.0102, 0], [0.0118, 0], [0.0121, 0.0015], [0.0121, 0.0085], [0.0118, 0.01], [0.0102, 0.01]], 24), SD, MO.xf(0, SC_Y, z + 0.005, -PI / 2, 0, 0), 1.2);
      K.box(SD, 0.017, SC_Y - 0.0112 - top, 0.01, 0, (SC_Y - 0.0112 + top) / 2, z, { ch: 0.0015, col: 1.25 });
      [-1, 1].forEach((s) => K.rx(ST, 0.0024, 0.003, s * 0.0128, SC_Y - 0.0112, z, { col: 0.9, seg: 10 }).screw(SD, 0.0021, s * 0.0143, SC_Y - 0.0112, z, [s, 0, 0]));
      K.box(SD, 0.0165, 0.004, 0.036, 0, q[1], q[2], { ch: 0.0012, col: 1.15, k: 1.2 });
    }
    done(B, gun);
  }
  /* the bolt, its origin on the bore axis, so turning it about Z lifts the handle (+) and moving it along Z draws it back */
  function buildSniperBolt(grp) {
    const B = newB(), K = kit(B);
    K.rz(ST, 0.0086, 0.12, 0, 0, -0.025, { col: 0.85, seg: 16 });                                    // the body, seen in the opening
    K.box(ST, 0.0035, 0.0035, 0.07, 0, 0.0086, -0.03, { ch: 0.001, col: 1.1, k: 0.5 });             // the extractor along its top
    K.rz(SD, 0.0095, 0.028, 0, 0, 0.052, { col: 1.2, seg: 16 });                                    // the sleeve at the back
    K.ry(SD, 0.0035, 0.012, 0, 0.012, 0.061, { col: 1.3 });                                         // the safety's flag
    const h = cr([v(0.007, 0, 0.034), v(0.022, -0.002, 0.0345), v(0.034, -0.009, 0.035), KNOB.clone()], 10);      // the handle, from just behind the bridge, bent down to clear the scope
    B.add(sweep(h.P, Y, () => [0.0032, 0.0032, 1.1], { n: 10, e: 2 }), ST);
    B.add(new THREE.SphereGeometry(0.0068, 14, 10), ST, MO.xf(KNOB.x, KNOB.y, KNOB.z, 0, 0, 0, 1, 1.12, 1), 1.05);
    return done(B, grp);
  }
  /* one round, held by its base (origin) and pointing down -Z: the hand brings it to the opening and presses it in */
  function buildRound(grp) {
    const B = newB();
    B.add(MO.lathe([[0, 0], [0.0059, 0], [0.0059, 0.0012], [0.0056, 0.0018], [0.0058, 0.05], [0.0043, 0.056], [0.0039, 0.064]], 12), 'brass', MO.xf(0, 0, 0, -PI / 2, 0, 0), 0.75);
    B.add(MO.lathe([[0, 0], [0.0039, 0], [0.0039, 0.006], [0.0032, 0.014], [0.0016, 0.02], [0, 0.0215]], 12), 'brass', MO.xf(0, 0, -0.064, -PI / 2, 0, 0), 0.42);      // the bullet, darker
    return done(B, grp);
  }

  // =====================================================================================================  hands
  /* A hand is one glove grown over its bones (glove.js) with its seams, strap and buckle laid on it, and a sleeve. H says where
     the bones go: palm (points from the knuckles round to the wrist, S0 the line across the knuckles, and the palm's half
     widths and half thicknesses at those points), the fingers (joints and thicknesses), the balls of muscle, the wrist Wr and
     the way the forearm goes from it, d; mid is the middle of what is held, so that away from it is the back of the hand. */
  const KEPT = {};
  function glove(B, M, key, H) {
    const at = (s) => H.Wr.clone().addScaledVector(H.d, s), c = cr(H.pts.concat([at(0.034), at(0.074)]), 18), hw = H.hw.concat([0.031, 0.035]), ht = H.ht.concat([0.0225, 0.0275]);
    const fr = c.P.map((p, i) => { const T = c.P[Math.min(i + 1, c.P.length - 1)].clone().sub(c.P[Math.max(i - 1, 0)]).normalize(), S = H.S0.clone().addScaledVector(T, -H.S0.dot(T)).normalize(), N = T.clone().cross(S);
      if (N.dot(p.clone().sub(H.mid)) < 0) N.negate(); return { p: p, S: S, N: N, w: lerpA(hw, c.f[i]), t: lerpA(ht, c.f[i]) }; });
    // the back's own frame: at the wrist "away from what is held" is no longer the back of the hand, so carry it on from the knuckles
    for (let i = 1; i < fr.length; i++) if (fr[i].N.dot(fr[i - 1].N) < 0) fr[i].N.negate();
    let K = KEPT[key]; const cell = MO.glove.cell();
    if (!K || K.cell !== cell) {
      const G = MO.glove.skin();
      for (let i = 0; i < fr.length - 1; i++) for (let k = -1.5; k < 2; k++) { const q = (f) => f.p.clone().addScaledVector(f.S, k / 1.5 * Math.max(0, f.w - f.t * 0.95)).addScaledVector(f.N, -0.0012 * (Math.abs(k) - 0.5)); G.cap(0, q(fr[i]), q(fr[i + 1]), fr[i].t * 0.95, fr[i + 1].t * 0.95); }
      H.balls.forEach((b) => G.cap(0, b[0], b[1], b[2], b[3] || b[2]));
      H.fingers.forEach((F, q) => {
        const J = F[0], r = F[1], P = cr(J, 18), last = J.length - 1, seg = J.map((p, j) => (j < last ? p.distanceTo(J[j + 1]) : 0));
        G.ball(0, J[0].clone().addScaledVector(J[0].clone().sub(H.mid).normalize(), 0.0008), r[0] * 1.13);      // the knuckle
        for (let i = 0; i < 18; i++) { const f0 = P.f[i], f1 = P.f[i + 1], rr = (f) => { const j = Math.round(f), kn = j > 0 && j < last ? Math.exp(-(f - j) * (f - j) * 30) : 0; return lerpA(r, f) * (1 + 0.07 * kn); };
          const j = Math.round((f0 + f1) / 2), L = seg[Math.min(last - 1, Math.max(0, j - (f0 + f1 < 2 * j ? 1 : 0)))];      // leather creases round each joint
          G.cap(q + 1, P.P[i], P.P[i + 1], rr(f0), rr(f1), j > 0 && j < last ? (t) => { const x = (f0 + (f1 - f0) * t - j) * L; return -0.0011 * Math.exp(-x * x / 5e-5) * (0.5 + 0.5 * Math.cos(x * 1300)); } : null); } });
      G.grow(cell, 0.007);
      K = KEPT[key] = { cell: cell, skin: G, g: G.mesh() };
    }
    B.add(K.g, GL, M, undefined, { keepUV: true });
    // three seams down the back of the hand, one between each pair of knuckles, and a rolled edge down each side of the palm
    const G = K.skin, seam = (k, i0, i1, r) => { const P = []; for (let i = i0; i <= i1; i += 0.5) { const f = fr[Math.floor(i)], g = fr[Math.min(fr.length - 1, Math.ceil(i))], m = (a, b) => a.clone().add(b).multiplyScalar(0.5), S = m(f.S, g.S), N = m(f.N, g.N).normalize(), q = m(f.p, g.p).addScaledVector(S, k * (f.w - f.t * 0.9)).addScaledVector(N, 0.032), h = G.on(q, N.clone().negate()); if (h) P.push(h.addScaledVector(N, 0.0001)); }
      const Q = run(P); if (Q.length > 3) B.add(sweep(Q, H.S0, (i) => { const e = Math.min(i, Q.length - 1 - i) / 2; return [r * Math.min(1, 0.3 + e), r * Math.min(1, 0.3 + e), 0.78 + (i % 2) * 0.3]; }, { n: 6 }), GL, M); };
    // (a seam stops where the skin jumps away under it: at the root of the thumb)
    const run = (P) => { let best = [], cur = []; for (const p of P) { if (cur.length && p.distanceTo(cur[cur.length - 1]) > 0.0075) { if (cur.length > best.length) best = cur; cur = []; } cur.push(p); } return cur.length > best.length ? cur : best; };
    const edge = (k, i0, i1, r) => { const P = []; for (let i = i0; i <= i1; i += 0.5) { const f = fr[Math.floor(i)], g = fr[Math.ceil(i)], S = f.S.clone().add(g.S).multiplyScalar(0.5 * k), q = f.p.clone().add(g.p).multiplyScalar(0.5), h = G.on(q.clone().addScaledVector(S, 0.07), S.clone().negate()); if (h) P.push(h.addScaledVector(S, 0.0001)); }
      const Q = run(P); if (Q.length > 3) B.add(sweep(Q, H.S0.clone().cross(H.d), (i) => [r, r, 0.74 + (i % 2) * 0.34], { n: 6 }), GL, M); };
    [-0.66, 0, 0.66].forEach((k) => seam(k, 1, 8, 0.0010));
    [-1, 1].forEach((k) => edge(k, 2, fr.length - 5, 0.0011));
    // the strap round the wrist: laid on the skin, with a buckle on the back of the hand
    const wf = fr[fr.length - 3], wS = wf.S, wN = wf.N, ring = (s, up) => { const o = at(s), R = []; for (let j = 0; j < 32; j++) { const a = j / 32 * PI * 2, q = wS.clone().multiplyScalar(Math.cos(a)).addScaledVector(H.d.clone().cross(wS).normalize(), Math.sin(a)), h = G.on(o.clone().addScaledVector(q, 0.05), q.clone().negate()) || o.clone().addScaledVector(q, 0.028); R.push(h.addScaledVector(q, up)); } return R; };
    B.add(MO.glove.tube([[0.0085, -0.001, 0.4], [0.0085, 0.0011, 0.45], [0.0095, 0.0018, 0.68], [0.0105, 0.0014, 0.5], [0.0195, 0.0014, 0.5], [0.0205, 0.0018, 0.68], [0.0215, 0.0011, 0.45], [0.0215, -0.001, 0.4]].map((q) => ring(q[0], q[1])), (i) => [0.4, 0.45, 0.68, 0.5, 0.5, 0.68, 0.45, 0.4][i]), GL, M, undefined, { keepUV: true });
    const bs = G.on(at(0.015).addScaledVector(wN, 0.05), wN.clone().negate());
    if (bs) { const y = H.d.clone().normalize(), z = wN.clone().addScaledVector(y, -wN.dot(y)).normalize(), x = y.clone().cross(z), Q = M.clone().multiply(new THREE.Matrix4().makeBasis(x, y, z).setPosition(bs.addScaledVector(z, 0.0028)));
      const bar = (lx, ly, x0, y0) => B.add(MO.chamferBox(lx, ly, 0.0016, 0.0005), ST, Q.clone().multiply(MO.xf(x0, y0, 0)), 0.9);
      bar(0.0165, 0.0018, 0, 0.0082); bar(0.0165, 0.0018, 0, -0.0082); bar(0.0018, 0.0165, -0.0074, 0); bar(0.0018, 0.0165, 0.0074, 0); bar(0.0125, 0.0014, -0.0012, 0);      // the frame and its prong
      B.add(MO.chamferBox(0.0055, 0.0145, 0.0018, 0.0006), GL, Q.clone().multiply(MO.xf(0.0135, 0, -0.0006)), 0.62); }      // the keeper
    // the sleeve, and its cuff turned back over the glove
    const r = (u) => [0.0385 + 0.040 * u, 0.0335 + 0.038 * u], o = at(0.044), W0 = r(0), cuff = [[0, -0.0028, 0.45], [0.0002, 0.0022, 0.8], [0.0015, 0.0042, 1], [0.0045, 0.0047, 0.72], [0.0062, 0.0047, 1], [0.018, 0.0050, 1.02], [0.0315, 0.0052, 1], [0.0332, 0.0052, 0.72], [0.0352, 0.0050, 1.05], [0.0368, 0.0036, 0.85], [0.0370, 0.0004, 0.5]];
    if (!K.sl) K.sl = MO.glove.sleeve(o, H.d, H.S0, 0.47, r);
    B.add(K.sl, WO, M, undefined, { keepUV: true });
    B.add(MO.glove.tube(cuff.map((q) => { const S = H.S0.clone().addScaledVector(H.d, -H.S0.dot(H.d)).normalize(), h = r(q[0] / 0.47); return ringPts(o.clone().addScaledVector(H.d, q[0]), S, H.d.clone().cross(S), h[0] + q[1], h[1] + q[1], 2.1, 36); }), (i) => cuff[i][2]), WO, M, undefined, { keepUV: true });
    B.add(sweep([o.clone().addScaledVector(H.d, 0.004), o.clone().addScaledVector(H.d, 0.006)], H.S0, () => [W0[0], W0[1], 0.1], { n: 16, capColA: 0.08, capB: false }), WO, M);      // the dark inside it
    const S = H.S0.clone().addScaledVector(H.d, -H.S0.dot(H.d)).normalize(), bq = (g, k, up, col, mat) => B.add(g, mat, M.clone().multiply(new THREE.Matrix4().makeBasis(H.d.clone().cross(S), S, H.d.clone().negate()).setPosition(o.clone().addScaledVector(H.d, 0.017).addScaledVector(S, k * (W0[0] + 0.0066 + up)))), col);
    bq(MO.lathe([[0, -0.0012], [0.0058, -0.0012], [0.0064, 0], [0.0058, 0.0009], [0.0042, 0.0006], [0, 0.0005]], 14), 1, 0, 1.5, SD);      // the cuff button
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => bq(new THREE.SphereGeometry(0.0006, 5, 4).translate(q[0] * 0.0013, 0.0006, q[1] * 0.0013), 1, 0, 0.5, SD));      // (its four holes)
  }
  // the parts of a hand that every hold shares
  const HW = [0.043, 0.042, 0.039, 0.034, 0.030], HT = [0.011, 0.0125, 0.014, 0.016, 0.021];
  const FR = (k) => [0.0099 * k, 0.0095 * k, 0.0089 * k, 0.0079 * k], TH = [0.0138, 0.0124, 0.0110, 0.0094];

  function buildRightHand(grp) {
    const B = newB(), R = wrap(GT, GA, X, GF, 0.0165, 0.0245);
    const O = R(0.028, 140, 0.014), M = new THREE.Matrix4().makeTranslation(-O.x, -O.y, -O.z); grp.position.copy(O);
    const Wr = v(0.013, -0.094, 0.114), d = v(0.25, -0.42, 0.87).normalize();
    // middle, ring and little fingers wrap the front of the grip, tips on the left side; the index finger lies along the frame
    // and onto the trigger; the thumb goes round the back and forward along the left of the frame
    glove(B, M, 'right', { pts: [R(0.022, 75, 0.012), R(0.024, 105, 0.013), R(0.028, 140, 0.014), R(0.034, 172, 0.015), Wr], S0: GA, hw: HW, ht: HT, Wr: Wr, d: d, mid: R(0.03, 0, 0).add(R(0.03, 180, 0)).multiplyScalar(0.5),
      fingers: [0.012, 0.0335, 0.055].map((t, i) => { const k = i === 2 ? 0.88 : 1, tip = i === 2 ? -92 : -106; return [[R(t, 80, 0.0108), R(t + 0.001, 16, 0.0102 * k), R(t + 0.002, -47, 0.0096 * k), R(t + 0.003, tip, 0.0088 * k)], FR(k)]; }).concat([
        [[v(0.0295, -0.049, 0.013), v(0.0290, -0.0505, -0.025), v(0.0165, -0.052, -0.0435), v(-0.005, -0.0525, -0.0415)], FR(0.99)],
        [[v(-0.008, -0.062, 0.062), v(-0.022, -0.059, 0.042), v(-0.0290, -0.055, 0.019), v(-0.0288, -0.052, -0.004)], TH]]),
      balls: [[v(-0.002, -0.080, 0.072), v(-0.004, -0.066, 0.066), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }

  // The right hand off the grip, working the bolt: a closed fist round the knob, built round its own origin (the knob's
  // centre), its axis straight down, the fingers round the front from the right, the thumb along the left, the palm at the
  // right and back, and the sleeve going down and back as on the grip. The index and middle fingers close over and under
  // the knob; the ring and little fingers curl into the palm.
  function buildBoltHand(grp) {
    const B = newB(), A = NY, F = v(0, 0, -1), P0 = v(0, 0.012, 0), K = wrap(P0, A, X, F, 0.0068, 0.0074), Kt = wrap(P0, A, X, F, 0.0035, 0.004), M = new THREE.Matrix4();
    const last = wrap(P0, A, X, F, 0.0068, 0.0074)(0.0375, 172, 0.015), Wr = last.clone().add(v(0.0086, -0.0344, 0.0332)), d = v(0.25, -0.703, 0.662).normalize();
    glove(B, M, 'bolt', { pts: [K(0.0255, 75, 0.012), K(0.0275, 105, 0.013), K(0.0315, 140, 0.014), last, Wr], S0: A, hw: HW, ht: HT, Wr: Wr, d: d, mid: P0,
      fingers: [0, 0.0195, 0.038, 0.055].map((t, i) => { const W = i < 2 ? K : Kt, k = i === 3 ? 0.88 : 1, a = i < 2 ? [80, 8, -72, -150] : [80, 0, -85, -170]; return [[W(t, a[0], 0.0108), W(t + 0.001, a[1], 0.0102 * k), W(t + 0.002, a[2], 0.0096 * k), W(t + 0.003, a[3], 0.0088 * k)], FR(k)]; }).concat([
        [[v(-0.006, -0.008, 0.017), v(-0.0155, 0.002, 0.0084), v(-0.0185, 0.012, -0.0012), v(-0.016, 0.018, -0.011)], TH]]),
      balls: [[v(-0.002, -0.029, 0.020), v(-0.003, -0.015, 0.0175), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }

  /* The right hand with a rifle clip in it, built round the clip's own origin (the middle of its top): the hand is on the
     clip's right, palm to it, the index and middle fingers bent round onto its side, the other two under it, and the thumb
     over the top, its pad on the cartridges, which is what pushes the clip down into the rifle. The sleeve goes back, down
     and out to the right. (weapon.js moves it; until December 2026 it was the hand off the grip, trigger finger and all.) */
  function buildClipHand(grp) {
    const B = newB(), M = new THREE.Matrix4(), Wr = v(0.080, -0.027, 0.080), d = v(0.42, -0.36, 0.83).normalize();
    glove(B, M, 'clip', { pts: [v(0.048, -0.008, 0.000), v(0.057, -0.012, 0.018), v(0.065, -0.016, 0.038), v(0.073, -0.021, 0.058), Wr], S0: v(0, -0.97, -0.236).normalize(), hw: HW, ht: HT, Wr: Wr, d: d, mid: v(0, -0.01, 0.02),
      fingers: [
        [[v(0.048, 0.022, 0.0075), v(0.047, 0.015, -0.029), v(0.033, 0.004, -0.042), v(0.0190, -0.004, -0.028)], FR(0.99)],
        [[v(0.048, 0.002, 0.0025), v(0.047, -0.005, -0.036), v(0.032, -0.014, -0.049), v(0.0190, -0.0195, -0.0335)], FR(1)],
        [[v(0.048, -0.018, -0.001), v(0.045, -0.026, -0.038), v(0.030, -0.034, -0.046), v(0.0205, -0.0385, -0.028)], FR(0.98)],
        [[v(0.049, -0.0375, 0.001), v(0.044, -0.046, -0.030), v(0.031, -0.053, -0.036), v(0.0235, -0.0555, -0.020)], FR(0.88)],
        [[v(0.033, 0.012, 0.045), v(0.020, 0.022, 0.028), v(0.006, 0.0225, 0.008), v(-0.004, 0.0150, -0.012)], TH]],
      balls: [[v(0.052, -0.002, 0.060), v(0.042, 0.006, 0.050), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }
  /* the hand that brings the M1903 its rounds: a cartridge held by its base between the thumb and two fingers, the other
     two curled into the palm. Its origin is the cartridge's (the middle of its base, the bullet down -Z), so weapon.js puts
     the two in the same place. The hand is drawn at 0.85 and the cartridge is not, so the fingertips close on 0.0069. */
  function buildRoundHand(grp) {
    const B = newB(), M = new THREE.Matrix4(), Wr = v(0.080, -0.027, 0.080), d = v(0.42, -0.36, 0.83).normalize();
    glove(B, M, 'round', { pts: [v(0.048, -0.008, 0.000), v(0.057, -0.012, 0.018), v(0.065, -0.016, 0.038), v(0.073, -0.021, 0.058), Wr], S0: v(0, -0.97, -0.236).normalize(), hw: HW, ht: HT, Wr: Wr, d: d, mid: v(0, -0.01, 0.02),
      fingers: [
        [[v(0.048, 0.022, 0.0075), v(0.045, 0.018, -0.027), v(0.030, 0.010, -0.037), v(0.0145, 0.003, -0.024)], FR(0.99)],
        [[v(0.048, 0.002, 0.0025), v(0.045, -0.005, -0.034), v(0.028, -0.013, -0.040), v(0.0090, -0.0120, -0.028)], FR(1)],
        [[v(0.048, -0.018, -0.001), v(0.044, -0.026, -0.036), v(0.027, -0.034, -0.030), v(0.0270, -0.0290, -0.003)], FR(0.98)],
        [[v(0.049, -0.0375, 0.001), v(0.044, -0.046, -0.028), v(0.030, -0.052, -0.022), v(0.0310, -0.0460, 0.002)], FR(0.88)],
        [[v(0.033, 0.012, 0.045), v(0.020, 0.022, 0.028), v(0.005, 0.0225, 0.008), v(-0.006, 0.0150, -0.012)], TH]],
      balls: [[v(0.052, -0.002, 0.060), v(0.042, 0.006, 0.050), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }

  /* A fist round something held upright at its own origin, for either hand (m: 1 the right, -1 the left, mirrored): the
     grenade (actions.js). wide: closed round the grenade's body (a 33 mm radius), the thumb round the back; otherwise
     closed tight on something small, the pin's ring, as the bolt hand is on its knob. The sleeve goes down and back. */
  function buildFist(grp, m, wide) {
    const B = newB(), A = NY, F = v(0, 0, -1), U = v(m, 0, 0), P0 = v(0, wide ? 0.022 : 0.012, 0), ra = wide ? 0.031 : 0.0068, rb = wide ? 0.032 : 0.0074;
    const K = wrap(P0, A, U, F, ra, rb), Kt = wide ? K : wrap(P0, A, U, F, 0.0035, 0.004), M = new THREE.Matrix4(), mx = (x, y, z) => v(x * m, y, z);
    const last = K(0.0375, 172, 0.015), Wr = last.clone().add(mx(0.0086, -0.0344, 0.0332)), d = mx(0.25, -0.703, 0.662).normalize();
    const tp = K(0.034, 184, 0.012);
    glove(B, M, 'fist' + m + (wide ? 'w' : ''), { pts: [K(0.0255, 75, 0.012), K(0.0275, 105, 0.013), K(0.0315, 140, 0.014), last, Wr], S0: A, hw: HW, ht: HT, Wr: Wr, d: d, mid: P0,
      fingers: [0, 0.0195, 0.038, 0.055].map((t, i) => { const W = i < 2 ? K : Kt, k = i === 3 ? 0.88 : 1, a = wide ? [80, 28, -30, -84 + i * 3] : i < 2 ? [80, 8, -72, -150] : [80, 0, -85, -170]; return [[W(t, a[0], 0.0108), W(t + 0.001, a[1], 0.0102 * k), W(t + 0.002, a[2], 0.0096 * k), W(t + 0.003, a[3], 0.0088 * k)], FR(k)]; }).concat([
        [wide ? [K(0.03, 186, 0.016), K(0.014, 222, 0.014), K(0.002, 256, 0.012), K(-0.006, 288, 0.0105)] : [mx(-0.006, -0.008, 0.017), mx(-0.0155, 0.002, 0.0084), mx(-0.0185, 0.012, -0.0012), mx(-0.016, 0.018, -0.011)], TH]]),
      balls: [wide ? [tp, tp, 0.018] : [mx(-0.002, -0.029, 0.020), mx(-0.003, -0.015, 0.0175), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }

  // a hand laid flat on top of something, fingers ahead: its pads are at the origin, on y = 0. For climbing (climb.js)
  function buildPalm(grp, m) {
    const B = newB(), M = new THREE.Matrix4(), mx = (x, y, z) => v(x * m, y, z), Wr = mx(0, 0.022, 0.135), d = mx(0.18, -0.42, 0.89).normalize(), fw = [0, 0.008, 0.004, -0.010];
    glove(B, M, 'palm' + m, {
      pts: [mx(0, 0.029, 0.040), mx(0, 0.030, 0.058), mx(0, 0.029, 0.080), mx(0, 0.027, 0.105), Wr], S0: v(m, 0, 0), hw: HW, ht: HT, Wr: Wr, d: d, mid: v(0, -0.02, 0.04),
      fingers: [0, 1, 2, 3].map((i) => {
        const x = -0.029 + i * 0.0195, f = fw[i];
        return [[mx(x, 0.030, 0.045), mx(x * 1.05, 0.033, 0.004 - f), mx(x * 1.1, 0.022, -0.024 - f), mx(x * 1.12, 0.011, -0.046 - f)], FR(i === 3 ? 0.88 : 1)];
      }).concat([[[mx(-0.026, 0.022, 0.100), mx(-0.043, 0.018, 0.072), mx(-0.052, 0.014, 0.044), mx(-0.055, 0.011, 0.018)], TH]]),
      balls: [[mx(-0.022, 0.022, 0.098), mx(-0.032, 0.019, 0.082), 0.0185, 0.0165]]
    });
    return doneHand(B, grp);
  }

  function buildLeftHand(grp) {
    const B = newB(), A = v(0, 0, -1), L = wrap(v(0, FEY, 0), A, X, NY, 0.0245, FEB);
    const O = L(0.2685, 0, 0.013), M = new THREE.Matrix4().makeTranslation(-O.x, -O.y, -O.z); grp.position.copy(O);
    const Wl = v(-0.062, -0.078, -0.243), d = v(-0.60, -0.50, 0.62).normalize();
    // four fingers up the right side of the fore-end, tips over its top edge (the hand is turned a little, so they fan); the thumb
    // lies forward along the left side
    glove(B, M, 'left', { pts: [L(0.2685, 28, 0.012), L(0.2685, 0, 0.013), L(0.267, -30, 0.014), L(0.263, -62, 0.016), Wl], S0: A, hw: [0.043, 0.042, 0.040, 0.036, 0.030], ht: HT, Wr: Wl, d: d, mid: v(0, FEY, -0.267),
      fingers: [0, 1, 2, 3].map((f) => { const t = 0.300 - f * 0.0212, da = (f - 1.5) * 7, k = f === 3 ? 0.88 : 1;
        return [[L(t, 28 + da, 0.0118), L(t + 0.005, 82 + da * 0.6, 0.0108 * k), L(t + 0.009, 124 + da * 0.3, 0.0100 * k), L(t + 0.012, f === 3 ? 146 : 153, 0.0092 * k)], FR(k)]; }).concat([
        [[v(-0.041, -0.052, -0.236), v(-0.0375, -0.040, -0.261), v(-0.0355, -0.031, -0.284), v(-0.0325, -0.024, -0.304)], TH]]),
      balls: [[v(-0.044, -0.064, -0.232), v(-0.042, -0.057, -0.243), 0.0185, 0.0165]] });
    return doneHand(B, grp);
  }

  // the materials every model needs: the gun's own (gunMats) and the black behind openings
  function prep() { try { MO.mat(VO); } catch (e) { MO.addMat(VO, new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }), { noCast: true }); } gunMats(); }
  MO.gunModel = {
    skinMat: skinMat, UVS: UVS,
    /* the hands that throw a grenade (actions.js): the right closed round it, the left closed on the pin's ring; and the
       patch of jacket and webbing the grenades hang on, seen when you look down for one (a Builder to add its parts to) */
    buildNadeHands() { return this.buildFists(true, false); },
    buildPalms() { prep(); const r = new THREE.Group(), l = new THREE.Group(); buildPalm(r, 1); buildPalm(l, -1); return { rhand: r, lhand: l }; },      // both laid flat
    buildFists(rw, lw) { prep(); const r = new THREE.Group(), l = new THREE.Group(); buildFist(r, 1, rw); buildFist(l, -1, lw); return { rhand: r, lhand: l, builder: newB, done: done }; },      // each closed on something wide or on something thin
    build() {
      prep();
      const root = new THREE.Group(), gun = new THREE.Group(), bolt = new THREE.Group(), mag = new THREE.Group(), trigger = new THREE.Group(), rhand = new THREE.Group(), lhand = new THREE.Group();
      root.add(gun); gun.add(bolt); gun.add(mag); gun.add(trigger); root.add(rhand); root.add(lhand);
      buildGun(gun); buildBolt(bolt);
      mag.position.set(0, -0.016, -0.082); buildMag(mag);
      trigger.position.set(0, -0.034, -0.026); buildTrigger(trigger);
      buildRightHand(rhand); buildLeftHand(lhand); finish(root);
      return { root: root, gun: gun, bolt: bolt, mag: mag, trigger: trigger, rhand: rhand, lhand: lhand, lfingers: null, rfinger: null,
        muzzle: v(0, BORE, -0.482), eject: v(0.020, -0.0005, -0.085), sight: v(0, SIGHT_Y, 0.058), magWell: v(0, -0.047, -0.082) };
    },
    buildRifle() {
      prep();
      const root = new THREE.Group(), gun = new THREE.Group(), bolt = new THREE.Group(), mag = new THREE.Group(), trigger = new THREE.Group(), rhand = new THREE.Group(), lhand = new THREE.Group();
      root.add(gun); gun.add(bolt); gun.add(mag); gun.add(trigger); root.add(rhand); root.add(lhand);
      buildRifle(gun); buildRifleBolt(bolt);
      mag.position.set(0, 0.0292, -0.04); buildClip(mag);
      trigger.position.set(0, -0.034, -0.026); buildTrigger(trigger);
      buildRightHand(rhand); buildLeftHand(lhand); finish(root);
      const chand = new THREE.Group(); root.add(chand); buildClipHand(chand); chand.visible = false;      // (the right hand with a clip in it; weapon.js swaps it in)
      return { root: root, gun: gun, bolt: bolt, mag: mag, trigger: trigger, rhand: rhand, lhand: lhand, chand: chand, lfingers: null, rfinger: null,
        muzzle: v(0, R_BORE, R_MUZ - 0.002), eject: v(0.012, 0.036, -0.04), sight: v(0, R_SIGHT, 0.071), magWell: v(0, 0.04, -0.04) };
    },
    /* the scoped rifle: `sight` is the eye point behind the scope; `mag` is the round the right hand loads; `knob` is the
       bolt knob (on the bolt, from the bore axis) and `bore` the bolt's place in the gun */
    buildSniper() {
      prep();
      const root = new THREE.Group(), gun = new THREE.Group(), bolt = new THREE.Group(), mag = new THREE.Group(), trigger = new THREE.Group(), rhand = new THREE.Group(), lhand = new THREE.Group();
      root.add(gun); gun.add(bolt); gun.add(mag); gun.add(trigger); root.add(rhand); root.add(lhand);
      buildSniper(gun); bolt.position.set(0, R_BORE, 0); buildSniperBolt(bolt); buildRound(mag);
      trigger.position.set(0, -0.034, -0.026); buildTrigger(trigger);
      buildRightHand(rhand); buildLeftHand(lhand); finish(root);
      const bhand = new THREE.Group(); root.add(bhand); buildBoltHand(bhand); bhand.visible = false;      // (the right hand on the bolt; weapon.js swaps it in)
      const ahand = new THREE.Group(); root.add(ahand); buildRoundHand(ahand); ahand.visible = false;    // (the right hand with a round in it, for the reload)
      return { root: root, gun: gun, bolt: bolt, mag: mag, trigger: trigger, rhand: rhand, lhand: lhand, bhand: bhand, ahand: ahand, lfingers: null, rfinger: null, knob: KNOB.clone(), bore: v(0, R_BORE, 0), grip: GT.clone().addScaledVector(GA, 0.034),
        muzzle: v(0, R_BORE, S_MUZ - 0.002), eject: v(0.016, R_BORE + 0.012, -0.03), sight: v(0, SC_Y, SC_Z + 0.09), magWell: v(0, R_BORE + 0.006, -0.05) };
    }
  };
})();
