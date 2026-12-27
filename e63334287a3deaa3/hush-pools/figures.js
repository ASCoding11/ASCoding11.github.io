/*
 * Dark Splash's people, monster and small props, made in code with ../modelkit.js. index.html owns every rule, position
 * and pose value; this file only makes the shapes, so nothing here can change how the game plays or what the monster hears.
 *
 *   const F = DarkFigures(THREE, { LAMPU, GLSL_LAMPS, low })     the working lamps' uniforms and shader code from index.html
 *   F.real                                  the photo-real swimmers (real.js): load(small), ready, loading(), textures()
 *   F.swimmer(colour, mine, look)   { g, cm: { color, emissive }, pose(o, dt), dispose() }; look: what they wear (locker.js), or nothing
 *   F.monsterSteps()    F.monster() in steps: the last one returns it
 *   F.monster()         the same pivots poseMonster has always turned (hip, knee, neck, jaw ...), as bones in one skin
 *   F.props             geometries for the ladder, valve, lifebuoy, thrown things ... painted; draw them with F.mat
 *
 * The page writes its colours straight to the screen (no outputEncoding), hence MK.linear = false.
 */
// what the Locker (locker.js) hangs its drawings on; it stays empty for everyone who hasn't got one, and then a swimmer is the plain one
window.SplashLooks = {};
window.DarkFigures = function (THREE, D) {
  'use strict';
  const MK = window.MK; MK.linear = false;
  const PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth, bump } = MK, low = !!D.low;
  const real = window.DarkReal ? window.DarkReal(THREE, MK) : { ready: false, load() {}, loading: () => false, textures: () => [] };
  // ---- the wet material: painted colour and gloss, the working lamps (with a wet highlight), a rim so shapes separate
  // from the dark. surf = gloss (as roughness), how much of the swimmer's own colour, glow.
  function wet(o) {
    const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: o.specular || 0x5a6a66 });
    const u = Object.assign({ uRim: { value: new THREE.Color(o.rim || 0) }, uTeam: { value: new THREE.Color(o.team || '#ffffff') } }, D.LAMPU);
    m.userData.u = u; if (o.flesh) m.defines = { FLESH: 1 };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surf; varying vec3 vSurf, vLW, vLN, vOP;')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
          vSurf = surf; vOP = position; vec4 lw = vec4(transformed, 1.0); vec3 ln = objectNormal;
          #ifdef USE_INSTANCING
            lw = instanceMatrix * lw; ln = mat3(instanceMatrix) * ln;
          #endif
          lw = modelMatrix * lw; vLW = lw.xyz; vLN = normalize(mat3(modelMatrix) * ln);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurf, vLW, vLN, vOP; uniform vec3 uRim, uTeam;' + D.GLSL_LAMPS + `
          void wetLamps(vec3 p, vec3 n, vec3 v, float g, out vec3 s, out vec3 k) {
            s = vec3(0.0); k = vec3(0.0);
            for (int i = 0; i < ${D.LAMPU.uLamp.value.length}; i++) {
              vec4 L = uLamp[i]; if (L.w <= 0.0) continue;
              vec3 d = L.xyz - p; float r2 = dot(d, d), a = L.w * (1.0 - smoothstep(1.2, 7.5, length(d.xz))) / (1.0 + 0.045 * r2);
              d *= inversesqrt(r2);
              s += uLampC[i] * a * (0.2 + 0.8 * max(dot(n, d) * 0.85 + 0.15, 0.0));
              k += uLampC[i] * (a + 0.12 * L.w / (1.0 + 0.03 * r2)) * pow(max(dot(n, normalize(d + v)), 0.0), mix(10.0, 90.0, g)) * g;
            }
            s = min(s, vec3(1.15));
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float wetG = 1.0 - vSurf.x; vec3 lnn = normalize(vLN);
          #ifdef FLESH
            // drowned skin: blotches and thin dark veins that stay put on the body, and small bumps that catch the lamps
            vec3 q = vOP * 1.15; vec4 nA = texture2D(uNoise, q.xy + q.z * 0.6), nB = texture2D(uNoise, q.zy * 2.6 + q.x * 0.9);
            float vein = 1.0 - smoothstep(0.0, 0.04, abs(nA.r - 0.5)), blot = smoothstep(0.35, 0.8, nA.g * 0.6 + nB.b * 0.4);
            float fl = 1.0 - vSurf.y;
            diffuseColor.rgb *= 1.0 - fl * (0.26 * vein * smoothstep(0.4, 0.7, nB.r) + 0.42 * blot);
            wetG *= 0.55 + 0.75 * nB.g;
            lnn = normalize(lnn + fl * 0.34 * (vec3(nB.r, nB.g, nA.b) - 0.5));
          #else
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uTeam, vSurf.y);
          #endif`)
        .replace('#include <specularmap_fragment>', 'float specularStrength = wetG * wetG * 1.6;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec3 wV = normalize(cameraPosition - vLW), wS, wK; if (!gl_FrontFacing) lnn = -lnn;
          wetLamps(vLW, lnn, wV, wetG, wS, wK);
          totalEmissiveRadiance += diffuseColor.rgb * wS * 0.8 + wK * 0.75 + diffuseColor.rgb * vSurf.z;
          totalEmissiveRadiance += uRim * pow(1.0 - max(dot(lnn, wV), 0.0), 2.5);`);
    };
    m.customProgramCacheKey = () => 'ds-wet' + (o.flesh ? 1 : 0);
    return m;
  }
  // a skin over a set of bones: parts = [[geometry, bone index or weight function], ...] in the standing pose
  function skinned(g, bones, parts, mat, r, cy) {
    for (const [q, w] of parts) MK.bind(q, w);
    const G = MK.join(parts.map((p) => p[0])), mesh = new THREE.SkinnedMesh(G, mat);
    g.add(mesh); g.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    G.boundingSphere = mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cy, 0), r);   // (the mesh's own too: or three measures every point of it)
    mesh.tris = G.index.count / 3; return mesh;
  }

  // ---------------------------------------------------------------- swimmers
  // The suit is painted in this pink and swapped for "the swimmer's own colour" afterwards, shading kept.
  const TEAM = '#ff00ff', INK = '#1b2425', WEB = '#0f1415', PALE = '#cfd8cf';
  const SKINS = ['#e3b797', '#b97c56', '#8a5636', '#d59f78', '#f0cdb4', '#6d432b'], EYES = ['#3a2a1c', '#2b1c12', '#3d5a63'];
  const hash = (s) => { let h = 7; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  // the pieces every swimmer has over the wetsuit; an outfit or a head from the Locker keeps the ones it doesn't replace
  function kitOf(add, J, det) {
    const H = 1.74, k = J.headK * H, y0 = J.head, put = (g, c, r, bone, m) => add(MK.paint(g, c, { r, m: m || 0 }), bone || 'head'), T0 = (y, w, f, b) => ({ y: y * H, w: w * H, f: f * H, b: b * H, n: 2.6 });
    return { H, k, y0, put, T0, add,
      goggles() { // two dark lenses in rubber cups, a nose bridge and the strap round the cap
        for (const s of [-1, 1]) {
          put(MK.at(MK.ball(0.0136 * k, 0.0106 * k, 0.0082 * k, det ? 12 : 7), s * 0.0168 * k, y0 + 0.0045 * k, 0.0432 * k, 0, s * 0.3, 0), WEB, 0.6);
          put(MK.at(MK.ball(0.0108 * k, 0.0080 * k, 0.0052 * k, det ? 12 : 7), s * 0.0176 * k, y0 + 0.0045 * k, 0.0486 * k, 0, s * 0.3, 0), '#24474c', 0.04);
        }
        put(MK.tube([[-0.006 * k, y0 + 0.008 * k, 0.0478 * k], [0, y0 + 0.0095 * k, 0.0496 * k], [0.006 * k, y0 + 0.008 * k, 0.0478 * k]], 0.0022 * k, 5, { sub: 1 }), WEB, 0.6);
        const sr = (t) => ({ y: y0 + t * k, w: 0.0418 * k, f: 0.0465 * k, b: 0.0535 * k });
        put(MK.band([sr(0.0005), sr(0.0085)], 0, 1, 0.0016 * k, { seg: det ? 20 : 12 }), WEB, 0.65);
      },
      strips() { // a pale strip across the shoulders and round each arm, so a teammate shows up at the edge of the light
        put(MK.band([T0(0.742, 0.1105, 0.0765, 0.0675), T0(0.757, 0.1125, 0.0760, 0.0690)], 0, 1, 0.003, { seg: [8, 12, 18][det] }), PALE, 0.45, 'chest');
        for (const s of [-1, 1]) put(MK.band([{ x: s * J.shX, y: J.sh - 0.10 * H, w: 0.0335 * H, f: 0.0365 * H }, { x: s * J.shX, y: J.sh - 0.115 * H, w: 0.0325 * H, f: 0.0355 * H }], 0, 1, 0.003, { seg: 10 }), PALE, 0.45, s > 0 ? 'shL' : 'shR');
      },
      belt(painted) { // belt, a mesh bag for pebbles on the left hip and a clip on the right
        if (!painted) put(MK.band([T0(0.556, 0.0975, 0.0625, 0.0680), T0(0.574, 0.0935, 0.0620, 0.0645)], 0, 1, 0.005, { seg: 18 }), WEB, 0.7, 'hips');
        put(MK.at(MK.box(0.05, 0.034, 0.014, 0.005), 0, 0.565 * H, 0.066 * H), '#6a7472', 0.3, 'hips');
        put(MK.at(MK.loft([{ y: 0.075, w: 0.034, f: 0.024 }, { y: 0.05, w: 0.043, f: 0.034 }, { y: 0.0, w: 0.056, f: 0.042 }, { y: -0.045, w: 0.050, f: 0.038 }, { y: -0.07, w: 0.030, f: 0.024 }], { seg: det ? 12 : 8, sub: 1 }), 0.098 * H, 0.525 * H, -0.02, 0, 0.5, 0.12), (x, y) => (y > 0.55 * H ? WEB : Math.sin(y * 210) * Math.sin(x * 160) > 0 ? '#59635c' : '#39423d'), 0.8, 'hips');
        put(MK.at(MK.tube([[0, 0.05, 0], [0, -0.09, 0.004]], [0.016, 0.016], 8), -0.103 * H, 0.525 * H, 0.012, 0.1, 0, -0.1), '#8d2f26', 0.45, 'hips');
        put(MK.at(MK.ball(0.017, 0.012, 0.017, 8), -0.107 * H, 0.525 * H + 0.052, 0.016), '#d8d2bd', 0.5, 'hips');
      } };
  }
  function suit(colour, det, look) {
    const h = hash(colour), skin = SKINS[h % SKINS.length], o = {
      h: 1.74, detail: det, skin, mat: wet({ skin: true, team: colour, rim: 0x3a3428 }),
      build: { head: 1.13, shoulder: 1.03, chest: 1.02, arm: 1.06, leg: 1.04, hand: 1.08, foot: 1.05 },
      hair: { style: 'cap', color: TEAM }, face: { eyes: EYES[h % 3], brow: 0.05, brows: '#2a1d16' },
      top: { kind: 'long', tuck: true, paint: (x, y, z) => (Math.abs(x) > 0.062 && y < 0.775 && y > 0.6 && Math.abs(z) < 0.05 ? INK : y > 0.835 ? INK : TEAM), sleeve: TEAM, cuff: INK },
      bottom: { kind: 'tights', c: TEAM }, legs: [INK, INK], gloves: null, shoes: { c: INK, sole: '#394241', high: 1 },
      extra: (add, J) => { const q = kitOf(add, J, det); q.goggles(); if (!J.real) q.strips(); q.belt(J.real); }   // (on a photo-real body the strips and the band are paint)
    };
    if (look && window.SplashLooks.suit) window.SplashLooks.suit(o, look, { det, kitOf, colour, TEAM, INK, WEB, PALE, skin });
    // a photo-real swimmer once the files are in; bare feet in the plain wetsuit
    if (real.ready) { if (!(look && look.outfit)) o.shoes = { none: 1 }; return real.human(o, colour, !(look && look.outfit)); }
    return MK.human(o);
  }
  // pink -> white, with the mask in surf.y
  function teamMask(G) {
    const C = G.attributes.color.array, S = G.attributes.surf.array;
    for (let i = 0; i < C.length; i += 3) { const r = C[i], g = C[i + 1], b = C[i + 2], v = Math.max(r, b); if (v > 0.02 && g < v * 0.5 && Math.abs(r - b) < v * 0.35) { const k = clamp(1 - g / v * 2, 0, 1); S[i + 1] = k; C[i] = C[i + 2] = v; C[i + 1] = lerp(g, v, k); S[i] = Math.min(S[i], 0.62); } }
  }
  function swimmer(colour, me, look) {
    const LK = window.SplashLooks, det = low ? (me ? 1 : 0) : me ? 2 : 1, rig = suit(colour, det, look), P = {}, m = rig.mesh.material; if (!rig.real) teamMask(rig.mesh.geometry);
    const S = { g: rig.g, rig, real: !!rig.real, cm: { color: m.userData.u.uTeam.value, emissive: m.emissive }, ph: 0, t: Math.random() * 9, air: 0, land: 0, lastY: 0, tris: rig.tris };
    // o: { speed, air, inW, down, crouch, held, vy } -> the pose
    S.pose = (o, dt) => {
      for (const k in P) P[k] = 0; const t = (S.t += dt), sp = o.speed || 0; let k = 1 - Math.exp(-dt * 14);
      S.ph += MK.cadence(o.crouch ? sp * 1.5 : sp, rig.H) * dt; rig.root.rotation.x = rig.root.position.y = rig.root.position.z = 0;
      if (o.down) { // floating on their back, arms sculling
        rig.root.rotation.x = -1.45; rig.root.position.y = 0.2 + Math.sin(t * 3.3) * 0.05; rig.root.position.z = 0.75;
        P.float = 1; P.la = 2.5 + Math.sin(t * 5.5) * 0.4; P.ra = 2.5 + Math.cos(t * 5.2) * 0.4; P.lo = P.ro = 0.55; P.le = P.re = 0.5; P.ll = 0.12 + Math.sin(t * 4) * 0.14; P.rl = 0.12 - Math.sin(t * 4) * 0.14; P.lk = P.rk = 0.3; P.lz = P.rz = 0.16; P.nx = 0.25;
      } else if (o.held) { // kicking and pulling at the hand that has them
        P.float = 1; P.la = P.ra = 2.2; P.la += Math.sin(t * 21) * 0.25; P.ra += Math.cos(t * 19) * 0.25; P.lo = P.ro = 0.25; P.le = P.re = 1.5; P.ll = 0.5 + Math.sin(t * 17) * 0.6; P.rl = 0.5 - Math.sin(t * 17) * 0.6; P.lk = 0.9 + Math.cos(t * 17) * 0.5; P.rk = 0.9 - Math.cos(t * 17) * 0.5; P.nx = -0.35; P.sx = -0.15; P.cz = Math.sin(t * 9) * 0.12;
      } else if (o.air) { // knees up on the way, legs reaching for the tile on the way down
        const up = clamp((o.vy == null ? 0 : o.vy) / 4, -1, 1); k = 1 - Math.exp(-dt * 18);
        P.la = 1.15 + 0.7 * up; P.ra = 0.75 + 0.5 * up; P.lo = 0.75 - 0.2 * up; P.ro = 0.8 - 0.2 * up; P.le = 0.75; P.re = 0.85; P.ll = 0.95 - 0.1 * up; P.lk = 1.0 + 0.35 * up; P.rl = 0.05 - 0.35 * up; P.rk = 0.55 + 0.5 * up; P.lf = 0.15; P.rf = -0.35; P.sx = 0.12; P.cx = 0.1; P.nx = 0.05 + (up < 0 ? 0.2 : -0.1); P.float = 1;
      } else if (o.inW) { // wading: leaning in, arms held up out of the water
        MK.stride(P, S.ph, Math.min(sp, 2.6)); const w = smooth(0.1, 1.2, sp); P.ll *= 1.25; P.rl *= 1.25; P.lk = P.lk * 1.2 + 0.12; P.rk = P.rk * 1.2 + 0.12;
        P.sx = 0.08 + 0.1 * w; P.cx = 0.08; P.nx = -0.1; P.lo = 0.75 + Math.sin(S.ph) * 0.14 * w; P.ro = 0.75 - Math.sin(S.ph) * 0.14 * w; P.la = 0.45 + P.la * 0.35; P.ra = 0.45 + P.ra * 0.35; P.le = 1.05; P.re = 1.05; P.hz = Math.sin(S.ph) * 0.07 * w;
      } else {
        if (sp > 0.15) MK.stride(P, S.ph, sp); else { MK.idle(P, t); P.ny = Math.sin(t * 0.5) * 0.4 + Math.sin(t * 1.3) * 0.06; P.sx = 0.06; P.la = P.ra = 0.12; P.le = P.re = 0.42; P.lo = P.ro = 0.16; P.lk = P.rk = 0.1; P.ll = P.rl = 0.05; }
        if (o.crouch) { const w = smooth(0.1, 1, sp); P.ll = P.ll * 0.7 + 0.85; P.rl = P.rl * 0.7 + 0.85; P.lk += 1.15; P.rk += 1.15; P.lf += 0.28; P.rf += 0.28; P.hx = 0.1; P.sx = 0.3; P.cx = 0.22; P.nx = -0.5; P.lo = P.ro = 0.32; P.la = 0.5 + 0.2 * w * Math.sin(S.ph); P.ra = 0.5 - 0.2 * w * Math.sin(S.ph); P.le = P.re = 0.95; }
        if (S.land > 0) { const q = Math.sin(Math.min(1, S.land / 0.22) * PI); P.ll += 0.55 * q; P.rl += 0.55 * q; P.lk += 1.0 * q; P.rk += 1.0 * q; P.lf += 0.4 * q; P.rf += 0.4 * q; P.sx += 0.22 * q; P.lo += 0.3 * q; P.ro += 0.3 * q; S.land -= dt; k = 1 - Math.exp(-dt * 26); }
      }
      if (S.air && !o.air && !o.down && !o.held) S.land = o.inW ? 0 : 0.22; S.air = o.air;
      MK.pose(rig, P, S.set ? k : 1); S.set = 1; if (S.held) S.held.step(o, dt);
    };
    if (look && LK.carry) S.held = LK.carry(S, look, { det, wet, colour });   // the light and the charm on their belt
    S.dispose = () => { rig.dispose(); m.dispose(); if (S.held) S.held.free(); };
    return S;
  }

  // ---------------------------------------------------------------- the monster
  // Very tall and starved: ribs, spine and hip bones through grey drowned skin, arms that trail in the water, knees that
  // bend the wrong way, a long skull with small milky eyes far back in it, wet black hair and a mouth split to the ears.
  let monMat = null;
  const vn = (() => { const h = (x, y, z) => { let n = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }; return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = smooth(0, 1, x - X), v = smooth(0, 1, y - Y), w = smooth(0, 1, z - Z); let s = 0; for (let i = 0; i < 8; i++) s += h(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2)) * (i & 1 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 4 ? w : 1 - w); return s; }; })();
  const push = (g, fn) => { const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i += 3) { const d = fn(P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2]); P[i] += d[0]; P[i + 1] += d[1]; P[i + 2] += d[2]; } g.computeVertexNormals(); return g; };
  // (in steps, so the page can build it a little at a time behind the menu; monster() does them all at once)
  function* monsterSteps() {
    const Q = low ? 0 : 1, g = new THREE.Group(), bones = [], parts = [], B = (p, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); p.add(b); b.i = bones.length; bones.push(b); return b; };
    const FLESH = '#69766d', DEEP = '#272e2a', BONEC = '#8b968a', INKH = '#0b0d0d', put = (q, w, c, r, o) => { parts.push([MK.paint(q, c, Object.assign({ r: r == null ? 0.42 : r }, o)), typeof w === 'number' || typeof w === 'function' ? w : w.i]); return q; };
    const blend = (a, b, y0, y1) => (x, y) => { const t = smooth(y0, y1, y); return t <= 0 ? [a.i, 1] : t >= 1 ? [b.i, 1] : [a.i, 1 - t, b.i, t]; };
    // the pivots: the same places and names as ever, so poseMonster's numbers still mean the same thing
    const body = B(g, 0, 0, 0);
    const legs = [-1, 1].map((s) => { const hip = B(body, s * 0.15, 1.55, 0), knee = B(hip, 0, -0.8, 0), ank = B(knee, 0, -0.85, 0); return { hip, knee, ank, s }; });
    const torso = B(body, 0, 1.55, 0), neck = B(torso, 0, 1.34, 0.02), headP = B(neck, 0, 0.55, 0), jaw = B(headP, 0, 0.01, -0.06);
    const arms = [-1, 1].map((s) => { const sh = B(torso, s * 0.36, 1.28, 0), el = B(sh, 0, -1.0, 0), hand = B(el, 0, -1.05, 0), fingers = []; for (let i = 0; i < 4; i++) { const f = B(hand, (i - 1.5) * 0.031, -0.12 + Math.abs(i - 1.4) * 0.008, 0); f.rz = (i - 1.5) * 0.13; fingers.push(f); } return { sh, el, hand, fingers, s }; });
    const mouth = new THREE.Object3D(); // (poseMonster still opens and shuts this; the throat is part of the skin now)
    // --- the trunk, from hips to neck, bowed backwards
    const bow = (y) => -0.085 * Math.sin(PI * clamp((y - 1.6) / 1.35, 0, 1)), R = (y, w, f, b, n) => ({ y, z: bow(y), w, f, b, n: n || 2.2 });
    const trunk = MK.loft([R(1.40, 0.05, 0.05, 0.05), R(1.455, 0.135, 0.075, 0.085), R(1.55, 0.172, 0.078, 0.10, 2.5), R(1.635, 0.168, 0.062, 0.085, 2.6), R(1.74, 0.112, 0.050, 0.072), R(1.90, 0.090, 0.040, 0.068), R(2.02, 0.106, 0.052, 0.080), R(2.11, 0.158, 0.105, 0.098), R(2.28, 0.198, 0.142, 0.118, 2.3), R(2.47, 0.212, 0.140, 0.130, 2.4), R(2.64, 0.215, 0.112, 0.132, 2.6), R(2.755, 0.270, 0.074, 0.108, 2.4), R(2.825, 0.262, 0.056, 0.082, 2.2), R(2.885, 0.115, 0.054, 0.068), R(2.95, 0.058, 0.052, 0.056)], { seg: Q ? 44 : 28, sub: Q ? 7 : 5 });
    const ribs = (x, y, z) => { // 0..1: how far this spot is up on a rib
      const zz = z - bow(y), fr = zz > 0 ? smooth(0, 0.12, zz) : 0, u = y + 0.075 * fr - 0.03 * (1 - fr), low2 = 2.03 + 0.10 * smooth(0.10, 0.0, Math.abs(x)) * fr;
      return Math.pow(0.5 + 0.5 * Math.cos(TAU * u / 0.082), 1.5) * smooth(low2 - 0.02, low2 + 0.05, y) * smooth(2.76, 2.62, y) * (zz > 0 ? smooth(0.018, 0.05, Math.abs(x)) : smooth(0.03, 0.07, Math.abs(x)));
    };
    const inRibs = (y) => smooth(2.06, 2.14, y) * smooth(2.76, 2.66, y);
    push(trunk, (x, y, z, nx, ny, nz) => {
      const zz = z - bow(y), back = zz < 0 ? smooth(0, -0.05, zz) : 0; let d = 0.017 * ribs(x, y, z) - 0.007 * inRibs(y);
      if (back) d += 0.030 * bump(x, 0.026) * (0.4 + 0.6 * Math.cos(TAU * (y - 1.6) / 0.118)) * smooth(1.5, 1.66, y) * smooth(2.95, 2.86, y) - 0.014 * bump(Math.abs(x) - 0.052, 0.02) * inRibs(y); // the spine, and the hollow each side
      if (back) d += 0.034 * bump(Math.abs(x) - 0.135 - (2.6 - y) * 0.10, 0.045) * smooth(2.36, 2.48, y) * smooth(2.76, 2.66, y);                                     // shoulder blades
      if (zz > 0) d -= 0.012 * bump(x, 0.02) * inRibs(y);                                                                                                       // breastbone
      if (zz > 0) d += 0.022 * bump(Math.abs(x) - 0.125, 0.035) * bump(y - 1.61, 0.045) - 0.018 * bump(x, 0.07) * bump(y - 1.86, 0.13);                              // hip bones, the sunken belly
      d += (vn(x * 22, y * 16, z * 22) - 0.5) * 0.006; return [nx * d, ny * d * 0.3, nz * d];
    });
    put(trunk, (x, y) => { if (y > 2.86) { const t = smooth(2.86, 2.96, y); return [torso.i, 1 - t, neck.i, t]; } const t = smooth(1.46, 1.74, y); return [body.i, 1 - t, torso.i, t]; },
      (x, y, z) => { const r = ribs(x, y, z), k = inRibs(y), zz = z - bow(y); let c = MK.mix(FLESH, DEEP, 0.62 * k * (1 - r)); if (zz > 0) c = MK.mix(c, DEEP, 0.6 * bump(x, 0.10) * bump(y - 2.0, 0.08)); c = MK.mix(c, BONEC, 0.4 * k * r + 0.55 * (zz < 0 ? bump(x, 0.018) * (0.5 + 0.5 * Math.cos(TAU * (y - 1.6) / 0.118)) : 0)); return MK.mix(c, DEEP, 0.35 * smooth(0.55, 0.9, vn(x * 9, y * 7, z * 9 + 4)) + 0.3 * smooth(1.66, 1.5, y)); });
    for (const s of [-1, 1]) put(MK.tube([[s * 0.012, 2.725, 0.022], [s * 0.12, 2.785, 0.046], [s * 0.22, 2.80, 0.006], [s * 0.325, 2.842, -0.040]], [0.006, 0.015, 0.014, 0.010], Q ? 8 : 5), torso, MK.mix(FLESH, BONEC, 0.35), 0.42);  // collarbones
    yield;
    // --- neck: thin, with cords
    const nk = MK.loft([{ y: 2.86, z: 0.005, w: 0.085, f: 0.060, b: 0.066 }, { y: 2.93, z: 0.014, w: 0.056, f: 0.050, b: 0.054 }, { y: 3.12, z: 0.02, w: 0.044, f: 0.044, b: 0.048 }, { y: 3.32, z: 0.014, w: 0.046, f: 0.044, b: 0.052 }, { y: 3.46, z: -0.002, w: 0.066, f: 0.040, b: 0.066 }], { seg: Q ? 18 : 9, sub: Q ? 5 : 2, cap: 'none' });
    push(nk, (x, y, z, nx, ny, nz) => { const a = Math.atan2(z - 0.015, x), c = 0.011 * (bump(Math.abs(a - PI / 2) - 0.62, 0.2) - 0.55 * bump(a - PI / 2, 0.3)) + (z < 0.01 ? 0.012 * bump(x, 0.014) * (0.5 + 0.5 * Math.cos(TAU * y / 0.1)) : 0); return [nx * c, 0, nz * c]; });
    put(nk, (x, y) => { if (y < 3.0) { const t = smooth(2.86, 2.96, y); return [torso.i, 1 - t, neck.i, t]; } const t = smooth(3.36, 3.46, y); return [neck.i, 1 - t, headP.i, t]; }, (x, y, z) => MK.mix(FLESH, DEEP, 0.5 * bump(Math.atan2(z - 0.015, x) - PI / 2, 0.3) + 0.25 * vn(x * 30, y * 10, z * 30)));
    yield;
    // --- the head. hx, hy, hz: its pivot. The mouth line runs level across the front and curls up to where ears would be.
    const HY = 3.44, HZ = 0.02, lip = (x) => 0.004 + 0.062 * smooth(0.05, 0.155, Math.abs(x)), up = (q) => MK.at(q, 0, HY, HZ);
    const skullAt = (d) => {
      let x = d[0] * 0.158, y = 0.16 + d[1] * (d[1] > 0 ? 0.245 : 0.20), z = -0.045 + d[2] * (d[2] > 0 ? 0.222 : 0.238); const f = smooth(0.05, 0.7, d[2]), a = Math.abs(x);
      if (d[1] > 0) { x *= 1 + 0.10 * d[1]; z -= 0.02 * d[1] * f; }
      x *= 1 - 0.10 * f * smooth(0.12, 0.0, y);
      const pit = bump(a - 0.066, 0.034) * bump(y - 0.198 + (a - 0.066) * 0.35 * 1, 0.027) * f;
      z -= 0.062 * pit;                                                                                                          // eye sockets, slanting
      z += f * (0.016 * bump(y - 0.247 + (a - 0.05) * 0.25, 0.017) * bump(a - 0.045, 0.06) + 0.013 * bump(a, 0.014) * smooth(0.11, 0.15, y) * smooth(0.24, 0.2, y)); // brow, the bridge of a nose that isn't there
      z -= f * 0.026 * bump(a - 0.0125, 0.0075) * bump(y - 0.112 + a * 0.6, 0.022);                                              // two slits
      const ck = bump(a - 0.112, 0.03) * bump(y - 0.142, 0.02) * smooth(-0.1, 0.4, d[2]); x += Math.sign(x) * 0.013 * ck; z += 0.008 * ck;                                  // cheekbones
      const hol = bump(y - 0.088, 0.03) * bump(a - 0.118, 0.035) * smooth(-0.1, 0.3, d[2]); x -= Math.sign(x) * 0.022 * hol; z -= 0.012 * hol;                               // hollow cheeks
      z += f * 0.012 * bump(y - 0.035, 0.03);                                                                                      // the lip, stretched over the teeth
      const cut = lip(x) * smooth(-0.13, 0.0, z) - 0.05 * smooth(0.0, -0.13, z); if (y < cut) { y = cut; }
      const w = (vn(x * 40 + 9, y * 40, z * 40) - 0.5) * 0.004; return [x + w, y, z + w];
    };
    put(up(MK.blob(Q ? 64 : 26, Q ? 52 : 20, skullAt)), headP, (X, Y, Z) => { const x = X, y = Y - HY, z = Z - HZ, a = Math.abs(x), f = smooth(0.02, 0.12, z); const pit = bump(a - 0.066, 0.036) * bump(y - 0.196 + (a - 0.066) * 0.35, 0.030) * f;
      let c = MK.mix(FLESH, DEEP, clamp(1.35 * pit, 0, 1)); if (pit > 0.3) c = MK.mix(c, '#060808', smooth(0.3, 0.8, pit)); c = MK.mix(c, '#0a0c0b', 0.85 * f * bump(a - 0.0125, 0.008) * bump(y - 0.112 + a * 0.6, 0.02));
      c = MK.mix(c, '#141a18', 0.75 * f * bump(a - 0.074 - 0.004 * Math.sin(y * 90), 0.008) * smooth(0.0, 0.06, y) * smooth(0.2, 0.15, y));  // what has run down from the eyes
      c = MK.mix(c, DEEP, 0.55 * bump(y - 0.09, 0.03) * bump(a - 0.108, 0.03) + 0.3 * smooth(0.5, 0.85, vn(x * 16, y * 16, z * 16))); c = MK.mix(c, '#3d1f1c', 0.75 * smooth(lip(x) + 0.017, lip(x) + 0.003, y) * smooth(-0.13, 0, z)); return y > 0.24 ? MK.mix(c, BONEC, 0.2) : c; });
    yield;
    // the lower jaw: a long bowl on its own pivot; loose skin at the corners stretches as it drops
    const jawAt = (d) => { let x = d[0] * 0.140, y = d[1] < 0 ? d[1] * 0.118 : 0, z = -0.03 + d[2] * (d[2] > 0 ? 0.200 : 0.115); const f = smooth(0, 1, d[2]); x *= 1 - 0.24 * f * smooth(0.3, 1, d[2]); if (d[1] < 0) { y *= 1 - 0.22 * (1 - f) + 0.12 * f; x *= 1 - 0.30 * d[1] * d[1]; z += 0.018 * f * smooth(-0.2, -0.8, d[1]); x -= Math.sign(x) * 0.016 * bump(d[1] + 0.35, 0.25) * bump(d[2] - 0.2, 0.4); } y += lip(x) * smooth(-0.13, 0, z) - 0.006 - (d[1] >= 0 ? 0.018 * (1 - Math.hypot(d[0], d[2])) : 0); return [x, y, z]; };
    put(up(MK.blob(Q ? 48 : 20, Q ? 28 : 12, jawAt)), jaw, (X, Y, Z, nx, ny) => { const x = X, y = Y - HY, l = lip(x); return ny > 0.6 && y > l - 0.035 ? '#1c0b0b' : MK.mix(MK.mix(FLESH, DEEP, 0.35 * smooth(0.4, 0.8, vn(x * 18, y * 18, Z * 18)) + 0.3 * smooth(-0.04, -0.12, y)), '#3d1f1c', 0.75 * smooth(l - 0.024, l - 0.008, y)); }, 0.36);
    { const G = parts[parts.length - 1][0], C = G.attributes.color.array, S = G.attributes.surf.array; for (let i = 0; i < C.length; i += 3) if (C[i] < 0.13 && C[i + 1] < 0.06) { S[i] = 0.86; S[i + 1] = 1; } } // the inside of the mouth is dull, so it stays black
    put(up(MK.at(MK.ball(0.105, 0.075, 0.10, Q ? 16 : 8), 0, -0.012, -0.055)), headP, '#090404', 0.8);                         // the throat
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (0.128 - i * 0.006), z = -0.075 + i * 0.030, l = lip(x); put(up(MK.tube([[x * 0.99, l + 0.026, z], [x * 1.005, l, z + 0.003], [x * 0.98, l - 0.034, z]], [0.011 - i * 0.001, 0.006 - i * 0.0012, 0.011 - i * 0.001], Q ? 6 : 4)), (X, Y) => { const t = smooth(HY + l + 0.02, HY + l - 0.02, Y); return [headP.i, 1 - t, jaw.i, t]; }, '#4a3530', 0.3); }
    yield;
    // teeth: needles, all lengths, set in dark gums
    const tooth = (x, y, z, len, dir, lean, in_) => { const b = in_ ? 0.55 : 0.12, h = Math.hypot(x, z + 0.04) || 1, ox = x / h, oz = (z + 0.04) / h; return MK.tube([[x, y, z], [x + lean * len * 0.4 - ox * b * 0.35 * len, y + dir * len * 0.5, z - oz * b * 0.35 * len], [x + lean * len - ox * b * len, y + dir * len * (in_ ? 0.85 : 1), z - oz * b * len]], [0.0064, 0.0046, 0.0007], Q ? 5 : 4, { sub: Q ? 2 : 1 }); };
    const rnd = MK.rand(77), nU = Q ? 27 : 17, nL = Q ? 23 : 15, arc = (a, rx, rz, z0) => [Math.sin(a) * rx, z0 + Math.cos(a) * rz], gumU = [], gumL = [];
    for (let i = 0; i < nU; i++) { const a = (i / (nU - 1) - 0.5) * 2.75, [x, z] = arc(a, 0.137, 0.198, -0.040), y = lip(x); if (i % 2 === 0 || i === nU - 1) gumU.push([x * 0.99, y + 0.004, z - 0.004]); put(up(tooth(x, y + 0.008, z, 0.036 + rnd() * 0.045 * (1 - 0.4 * Math.abs(a) / 1.4), -1, (rnd() - 0.5) * 0.3)), headP, (X, Y) => MK.mix('#d9d0ae', '#6d5a3c', smooth(HY + y - 0.02, HY + y + 0.006, Y)), 0.22, { m: 1 }); }
    for (let i = 0; i < nL; i++) { const a = (i / (nL - 1) - 0.5) * 2.6, [x, z] = arc(a, 0.121, 0.176, -0.034), y = lip(x) - 0.010; if (i % 2 === 0 || i === nL - 1) gumL.push([x * 1.0, y - 0.002, z]); put(up(tooth(x, y - 0.004, z, 0.030 + rnd() * 0.042 * (1 - 0.4 * Math.abs(a) / 1.3), 1, (rnd() - 0.5) * 0.3, 1)), jaw, (X, Y) => MK.mix('#d9d0ae', '#6d5a3c', smooth(HY + y + 0.016, HY + y - 0.004, Y)), 0.22, { m: 1 }); }
    put(up(MK.tube(gumU, 0.0105, Q ? 6 : 4, { sub: Q ? 2 : 1 })), headP, '#34191a', 0.22); put(up(MK.tube(gumL, 0.0105, Q ? 6 : 4, { sub: Q ? 2 : 1 })), jaw, '#34191a', 0.22);
    yield;
    // eyes: small, milky and blind, not quite level
    for (const s of [-1, 1]) { const r = s > 0 ? 0.0165 : 0.0138; put(up(MK.at(MK.ball(r, r * 0.92, r, Q ? 16 : 8), s * 0.067, 0.196 + (s > 0 ? -0.006 : 0.002), 0.107)), headP, (x, y, z) => MK.mix('#8a9690', '#4b5653', smooth(0.012, 0.0, Math.hypot(x - s * 0.068 + s * 0.004, y - HY - 0.194))), 0.12, { m: 1, e: 0.42 }); }
    yield;
    // --- hair: a wet cap over the crown and long flat locks hanging from it. Each lock's top stays on the head and its end follows its pivot.
    put(up(MK.blob(Q ? 56 : 18, Q ? 18 : 12, (d) => { const p = skullAt(d), line = d[2] > 0 ? lerp(0.35, 0.80, smooth(0.0, 0.65, d[2])) : lerp(0.35, -0.35, smooth(0, -0.6, d[2])), k = d[1] > line ? 1.05 + 0.022 * Math.sin(Math.atan2(d[0], d[2]) * (Q ? 14 : 4)) * smooth(0, 0.5, Math.hypot(d[0], d[2])) : 0.93; return [p[0] * k, 0.16 + (p[1] - 0.16) * k, -0.045 + (p[2] + 0.045) * k]; })), headP, INKH, 0.34, { m: 1 });
    const strands = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU, front = Math.cos(a) > 0.55, len = front ? 0.45 + (i % 3) * 0.12 : 0.7 + ((i * 7) % 5) * 0.11; if (front && Math.abs(Math.sin(a)) < 0.6) continue; // a wide parting: the face shows through
      yield;
      const px = Math.sin(a) * 0.17, pz = Math.cos(a) * 0.19 - 0.02, p = B(headP, px, 0.36, pz); p.base = front ? 0.12 : 0.2; p.rotation.x = 0; p.fr = Math.cos(a); strands.push(p);
      for (let j = 0; j < (Q ? 3 : 2); j++) {
        const b = a + (j - 1) * 0.13 + (rnd() - 0.5) * 0.08, sn = Math.sin(b), cs = Math.cos(b), L = len * (0.72 + rnd() * 0.42), wv = (rnd() - 0.5) * 0.05, w = 0.024 + rnd() * 0.014, pt = (r, y) => [sn * r * 0.93, 0.36 + y, cs * r * 1.06 - 0.035];
        const P0 = [pt(0.055, 0.036), pt(0.115, 0.0), pt(0.160, -0.09), pt(0.168, -0.21), pt(0.150 + wv, -0.21 - (L - 0.21) * 0.45), pt(0.140 - wv, -L)], q = MK.tube(P0, [w * 0.7, w, w, w * 0.8, w * 0.55, 0.003], Q ? 5 : 4, { sub: 2 });
        // flatten the lock against the head: thin outwards, wide around
        const C = q.attributes.position.array; for (let v = 0; v < C.length; v += 3) { const o = C[v] * sn + C[v + 2] * cs, y = C[v + 1]; let near = 0, bd = 9; for (let k = 0; k < P0.length - 1; k++) { const y0 = P0[k][1], y1 = P0[k + 1][1], t = clamp((y - y0) / (y1 - y0), 0, 1), e = Math.abs(y0 + (y1 - y0) * t - y); if (e < bd) { bd = e; near = lerp(P0[k][0] * sn + P0[k][2] * cs, P0[k + 1][0] * sn + P0[k + 1][2] * cs, t); } } const sh = (near - o) * 0.62; C[v] += sn * sh; C[v + 2] += cs * sh; } q.computeVertexNormals();
        const R0 = rnd() * 0.5; put(up(q), (X, Y) => { const t = smooth(0.36, 0.10, Y - HY); return [headP.i, 1 - t, p.i, t]; }, (X, Y, Z, nx, ny, nz) => MK.mix(INKH, '#1d2422', R0 * 0.8 + 0.3 * smooth(0.2, 1, ny)), 0.16 + 0.1 * R0, { m: 1 });
      }
    }
    // --- arms and hands
    for (const A of arms) {
      yield;
      const s = A.s, X = s * 0.36, y0 = 2.83, arm = MK.loft([{ y: y0 + 0.055, x: X - s * 0.04, z: -0.01, w: 0.040, f: 0.040 }, { y: y0 + 0.018, x: X - s * 0.008, w: 0.062, f: 0.060 }, { y: y0 - 0.06, x: X + s * 0.004, w: 0.055, f: 0.056 }, { y: y0 - 0.20, x: X, w: 0.036, f: 0.043, b: 0.040 }, { y: y0 - 0.50, x: X, w: 0.035, f: 0.042, b: 0.036 }, { y: y0 - 0.82, x: X, w: 0.028, f: 0.030 }, { y: y0 - 0.955, x: X, w: 0.041, f: 0.034, b: 0.044 }, { y: y0 - 1.02, x: X, w: 0.045, f: 0.034, b: 0.047 }, { y: y0 - 1.09, x: X, w: 0.035, f: 0.034 }, { y: y0 - 1.24, x: X, w: 0.039, f: 0.040, b: 0.034 }, { y: y0 - 1.60, x: X, w: 0.027, f: 0.026 }, { y: y0 - 1.92, x: X, w: 0.023, f: 0.021 }, { y: y0 - 2.02, x: X, w: 0.034, f: 0.026 }, { y: y0 - 2.08, x: X, w: 0.034, f: 0.022 }], { seg: Q ? 14 : 8, sub: Q ? 4 : 2 });
      push(arm, (x, y, z, nx, ny, nz) => { const a = Math.atan2(z, x - X), c = 0.006 * Math.cos(a * 3 + s) * smooth(1.85, 1.95, Math.abs(y - 1.83) + 1.7) + (vn(x * 30, y * 12, z * 30) - 0.5) * 0.006; return [nx * c, 0, nz * c]; });
      const dark = (y) => smooth(1.7, 0.55, y);
      put(arm, (x, y) => { if (y > 1.7) { const t = smooth(1.89, 1.77, y); return [A.sh.i, 1 - t, A.el.i, t]; } const t = smooth(0.83, 0.75, y); return [A.el.i, 1 - t, A.hand.i, t]; }, (x, y, z) => MK.mix(MK.mix(FLESH, BONEC, 0.45 * bump(y - 1.82, 0.05)), DEEP, 0.75 * dark(y) + 0.3 * smooth(0.5, 0.85, vn(x * 12, y * 6, z * 12))));
      put(MK.loft([{ y: 0.80, x: X, w: 0.032, f: 0.023 }, { y: 0.745, x: X, z: 0.002, w: 0.050, f: 0.022, n: 2.6 }, { y: 0.685, x: X, z: 0.004, w: 0.060, f: 0.020, n: 2.8 }, { y: 0.648, x: X, z: 0.004, w: 0.055, f: 0.016, n: 2.6 }], { seg: Q ? 14 : 8, sub: Q ? 3 : 1 }), A.hand, (x) => MK.mix(DEEP, '#4d5852', 0.5 * (0.5 + 0.5 * Math.cos((x - X) / 0.031 * TAU))));
      const bent = (x, y, z, len, sp, w, bone) => { const e = low ? [[0, 0], [0.42, 0.012], [0.74, 0.03], [1, 0.02]] : [[0, 0], [0.36, 0.010], [0.42, 0.014], [0.48, 0.016], [0.70, 0.030], [0.75, 0.032], [0.80, 0.032], [1, 0.012]], r = low ? [0.012, 0.014, 0.009, 0.001] : [0.0125, 0.0100, 0.0150, 0.0100, 0.0085, 0.0118, 0.0085, 0.0008]; put(MK.tube(e.map((q) => [x + sp * q[0] * len, y - q[0] * len, z + q[1] * w]), r, Q ? 7 : 5, { sub: Q ? 2 : 1 }), bone, (px, py) => (py < y - len * 0.80 ? '#0e1110' : MK.mix(DEEP, '#58645c', 0.35 + 0.35 * bump((y - py) / len - 0.42, 0.06))), 0.3); };
      A.fingers.forEach((f, i) => bent(X + f.position.x, 0.78 + f.position.y, 0, 0.40 - Math.abs(i - 1.4) * 0.045, f.rz, 1, f));
      bent(X - s * 0.045, 0.735, 0.012, 0.22, -s * 0.42, 1.6, A.hand); // the thumb
    }
    yield;
    // --- legs: long shins that fold backwards, three hooked toes
    for (const L of legs) {
      const s = L.s, X = s * 0.15, leg = MK.loft([{ y: 1.64, x: X - s * 0.03, z: -0.01, w: 0.062, f: 0.056, b: 0.070 }, { y: 1.52, x: X, w: 0.074, f: 0.066, b: 0.080 }, { y: 1.36, x: X, w: 0.058, f: 0.062, b: 0.062 }, { y: 1.05, x: X, w: 0.045, f: 0.050, b: 0.044 }, { y: 0.87, x: X, w: 0.040, f: 0.042 }, { y: 0.785, x: X, w: 0.056, f: 0.062, b: 0.044 }, { y: 0.72, x: X, w: 0.056, f: 0.058, b: 0.044 }, { y: 0.63, x: X, w: 0.041, f: 0.042, b: 0.046 }, { y: 0.46, x: X, w: 0.041, f: 0.036, b: 0.056 }, { y: 0.14, x: X, w: 0.027, f: 0.031, b: 0.026 }, { y: -0.04, x: X, w: 0.030, f: 0.029, b: 0.036 }, { y: -0.12, x: X, w: 0.036, f: 0.034, b: 0.046 }, { y: -0.20, x: X, w: 0.028, f: 0.026, b: 0.030 }, { y: -0.44, x: X, w: 0.032, f: 0.022, b: 0.022 }, { y: -0.52, x: X, z: 0.01, w: 0.036, f: 0.026, b: 0.020 }], { seg: Q ? 14 : 8, sub: Q ? 3 : 1 });
      push(leg, (x, y, z, nx, ny, nz) => { const c = (vn(x * 30, y * 10, z * 30 + 7) - 0.5) * 0.008; return [nx * c, 0, nz * c]; });
      put(leg, (x, y) => { if (y > 1.35) { const t = smooth(1.62, 1.42, y); return [body.i, 1 - t, L.hip.i, t]; } if (y > 0.3) { const t = smooth(0.83, 0.67, y); return [L.hip.i, 1 - t, L.knee.i, t]; } const t = smooth(-0.04, -0.16, y); return [L.knee.i, 1 - t, L.ank.i, t]; }, (x, y, z) => MK.mix(MK.mix(FLESH, BONEC, 0.5 * bump(y - 0.75, 0.05) * smooth(0, 0.04, z)), DEEP, 0.7 * smooth(0.7, 0.0, y) + 0.3 * smooth(0.5, 0.85, vn(x * 12, y * 6, z * 12 + 3))));
      for (let i = -1; i <= 1; i++) put(MK.tube([[X + i * 0.02, -0.505, 0.012], [X + i * 0.045, -0.515, 0.10], [X + i * 0.065, -0.508, 0.18], [X + i * 0.075, -0.535, 0.26]], [0.017, 0.014, 0.012, 0.001], Q ? 6 : 4, { sub: 2 }), L.ank, DEEP, 0.35);
    }
    yield;
    if (!monMat) monMat = wet({ skin: true, flesh: true, rim: 0x4a645d, specular: 0x7c8f89 });
    const mesh = skinned(g, bones, parts, monMat, 3.4, 1.6);
    for (const A of arms) for (const f of A.fingers) f.rotation.z = 0;
    for (const p of strands) p.rotation.x = p.base;
    g.scale.setScalar(1.2);
    return { g, mesh, body, torso, neck, headP, jaw, mouth, legs, arms, strands };
  }

  // ---------------------------------------------------------------- small props (painted; drawn with F.mat, most of them instanced)
  const P = (q, c, r, o) => MK.paint(q, c, Object.assign({ r }, o));
  const rusty = (a) => (x, y, z) => MK.mix(a, '#4b2c19', clamp(0.75 * smooth(0.42, 0.75, vn(x * 14, y * 9, z * 14)) + 0.5 * smooth(0.4, 0.0, y), 0, 1));
  const props = {
    // the metal tray round a ceiling light panel (2.2 x 1.1), and a joint on the wall pipes
    tray: () => { const L = [], bar = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.deleteAttribute('uv'); L.push(P(MK.at(g, x, y, z), '#4a514d', 0.5)); }; for (const s of [-1, 1]) { bar(2.3, 0.10, 0.06, 0, -0.035, s * 0.575); bar(0.06, 0.10, 1.12, s * 1.12, -0.035, 0); } bar(0.035, 0.05, 1.1, 0, -0.02, 0); return MK.join(L); },
    joint: () => MK.join([P(MK.at(MK.turn([[1, 0.07], [1.32, 0.055], [1.32, -0.055], [1, -0.07]], 9), 0, 0, 0, PI / 2), rusty('#4f4238'), 0.5)]),
    // a pool ladder, y = 0 at the deck's top, hooked over its edge (the water is at z > 0)
    ladder: () => { const L = []; for (const s of [-1, 1]) { L.push(P(MK.tube([[s * 0.28, 0.0, -0.32], [s * 0.28, 0.62, -0.30], [s * 0.28, 0.84, -0.16], [s * 0.28, 0.80, 0.03], [s * 0.28, 0.55, 0.07], [s * 0.28, -0.4, 0.07], [s * 0.28, -1.2, 0.07]], 0.024, 6, { sub: 3 }), rusty('#8d938c'), 0.3)); L.push(P(MK.at(MK.turn([[0, 0.02], [0.045, 0.02], [0.05, 0], [0.05, -0.004]], 12), s * 0.28, 0.002, -0.32), '#5c6059', 0.45)); } for (let i = 0; i < 4; i++) L.push(P(MK.at(MK.box(0.56, 0.028, 0.075, 0.01, 1), 0, 0.12 - i * 0.34, 0.075), rusty('#7f857f'), 0.4)); return MK.join(L); },
    // a lifebuoy facing +z, with its rope
    buoy: () => { const g = new THREE.TorusGeometry(0.32, 0.088, 8, 24); g.deleteAttribute('uv'); const L = [P(g, (x, y, z) => { const a = (Math.atan2(y, x) / TAU + 1) % 1, on = (a * 4 + 0.125) % 1 < 0.3; return MK.mix(on ? '#8f3022' : '#b9b29c', '#3c4032', 0.75 * smooth(0.45, 0.8, vn(x * 9, y * 9, z * 9 + 2))); }, 0.55)]; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.35, pts = []; for (let k = 0; k <= 4; k++) { const b = a + k / 4 * (PI / 2 - 0.12), r = 0.415 + 0.035 * Math.sin(k / 4 * PI); pts.push([Math.cos(b) * r, Math.sin(b) * r, 0.02]); } L.push(P(MK.tube(pts, 0.010, 5, { sub: 1 }), '#8d8468', 0.9)); } return MK.join(L); },
    // the valve's stand, and its wheel (turns round y, middle at 0,0,0)
    stand: () => MK.join([P(MK.turn([[0.12, 0], [0.12, 0.05]], 14), rusty('#59605c'), 0.5), P(MK.turn([[0.0, -0.02], [0.24, -0.02], [0.25, 0.0], [0.25, 0.035], [0.24, 0.045], [0.14, 0.05], [0.115, 0.08], [0.115, 0.56], [0.15, 0.58], [0.15, 0.64], [0.12, 0.66], [0.10, 0.80], [0.055, 0.86], [0.038, 0.88], [0.038, 1.10], [0, 1.10]], 16), rusty('#5f6a66'), 0.42)].concat([0, 1, 2, 3, 4, 5].map((i) => P(MK.at(MK.turn([[0, 0.03], [0.02, 0.028], [0.024, 0.0]], 6), Math.cos(i * PI / 3) * 0.195, 0.042, Math.sin(i * PI / 3) * 0.195), '#6b6256', 0.45)), [P(MK.at(MK.wheelTurn([[0, 0.19], [0.085, 0.185], [0.085, 0.15], [0.06, 0.14], [0.06, -0.14], [0.085, -0.15], [0.085, -0.185], [0, -0.19]], 12), 0, 0.42, 0), rusty('#59605c'), 0.45)])),
    wheel: () => { const t = new THREE.TorusGeometry(0.42, 0.042, 9, 40); t.deleteAttribute('uv'); const red = (x, y, z) => MK.mix('#b8322a', '#3a1a12', 0.6 * smooth(0.5, 0.8, vn(x * 12, y * 12, z * 12))); const L = [P(MK.at(t, 0, 0, 0, PI / 2), red, 0.35, { e: 0.12 }), P(MK.turn([[0, 0.05], [0.05, 0.045], [0.085, 0.02], [0.085, -0.045], [0.05, -0.06], [0, -0.06]], 12), red, 0.35, { e: 0.12 })]; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; L.push(P(MK.tube([[Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06], [Math.cos(a + 0.12) * 0.22, 0.018, Math.sin(a + 0.12) * 0.22], [Math.cos(a) * 0.41, 0, Math.sin(a) * 0.41]], [0.026, 0.02, 0.024], 6, { sub: 2 }), red, 0.35, { e: 0.12 })); } for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + 0.3; L.push(P(MK.at(MK.ball(0.052, 0.05, 0.052, 7), Math.cos(a) * 0.425, 0, Math.sin(a) * 0.425), red, 0.35, { e: 0.12 })); } return MK.join(L); },
    pebble: (r, s) => { const g = MK.blob(9, 6, (d) => { const n = 0.82 + 0.36 * vn(d[0] * 1.6 + s * 7, d[1] * 1.6 + 5, d[2] * 1.6 + s); return [d[0] * r * n, d[1] * r * 0.72 * n, d[2] * r * 1.12 * n]; }); return P(g, (x, y, z, nx, ny) => MK.mix('#6d726c', '#a3a79e', 0.5 + 0.5 * ny), 0.35); },
    stone: () => props.pebble(0.075, 3),
    pile: () => { const L = []; for (let i = 0; i < 8; i++) { const a = i * 2.4, r = i < 6 ? 0.10 + 0.085 * (i % 3) : 0.05; L.push(MK.at(props.pebble(0.115 + (i * 37 % 5) * 0.012, i), Math.cos(a) * r * 1.35, i < 6 ? 0.07 : 0.19, Math.sin(a) * r, 0.3 * i, i, 0)); } return MK.join(L); },
    bottle: () => MK.join([P(MK.turn([[0, -0.13], [0.046, -0.13], [0.05, -0.122], [0.05, 0.02], [0.044, 0.05], [0.02, 0.085], [0.017, 0.10], [0.017, 0.125], [0.021, 0.128], [0.021, 0.14], [0, 0.14]], 12), '#3c7a4c', 0.08), P(MK.at(MK.turn([[0.0508, -0.09], [0.0512, -0.085], [0.0512, -0.02], [0.0508, -0.015]], 12), 0, 0, 0), '#b9ad86', 0.8)]),
    toy: () => { const L = [P(MK.at(MK.box(0.11, 0.05, 0.20, 0.014), 0, 0, 0), '#e0a92f', 0.35), P(MK.at(MK.box(0.10, 0.062, 0.075, 0.016), 0, 0.05, 0.045), '#e0a92f', 0.35), P(MK.at(MK.box(0.104, 0.032, 0.05, 0.008), 0, 0.054, 0.047), '#274247', 0.12), P(MK.at(MK.box(0.098, 0.035, 0.10, 0.006), 0, 0.034, -0.045), '#b23a2c', 0.4)]; for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(P(MK.at(MK.wheelTurn([[0, 0.012], [0.02, 0.012], [0.03, 0.008], [0.03, -0.008], [0.02, -0.012], [0, -0.012]], 10), x * 0.056, -0.026, z * 0.062), '#15191a', 0.6)); L.push(P(MK.tube([[0, 0.05, -0.09], [0, 0.115, -0.09]], 0.006, 5, { straight: 1 }), '#aab0ac', 0.2)); for (const s of [-1, 1]) L.push(P(MK.at(MK.ball(0.022, 0.017, 0.005, 8), s * 0.021, 0.125, -0.09), '#aab0ac', 0.2)); return MK.join(L); },
    flare: () => MK.join([P(MK.turn([[0, -0.15], [0.03, -0.15], [0.032, -0.145], [0.032, 0.09], [0, 0.09]], 10), '#b13327', 0.5, { e: 0.5 }), P(MK.turn([[0.0326, -0.06], [0.033, -0.055], [0.033, -0.02], [0.0326, -0.015]], 10), '#e6dfc8', 0.6, { e: 0.4 }), P(MK.at(MK.ball(0.034, 0.05, 0.034, 8), 0, 0.115, 0), '#ffd9a0', 0.9, { e: 3 })])
  };
  function monster() { const steps = monsterSteps(); let r; while (!(r = steps.next()).done); return r.value; }
  return { swimmer, real, monster, monsterSteps, props, mat: () => wet({}), wet };
};
