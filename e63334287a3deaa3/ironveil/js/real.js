/* WWII: Frontline: the photo-real soldier. The body under the kit (uniform, boots, hands) and the faces are those of the site's
   shared people (../peoplekit: Microsoft Rocketbox avatars, MIT), cut to the game's own figure once, while the game loads.
   Everything worn over it (helmet, mask, vest, pads, pouches) and every weapon stay the ones made in code (gear.js, arms.js), and
   so do the skeleton and the way it is posed (enemy.js).

   HOW. An avatar's body stands on its own skeleton with its arms out. cut() stands it at the game's rest pose (arms straight down,
   fists closed), moves every joint to where the game has it, and brings its width at each height and side to that of the figure in
   body.js, which is what the kit is cut to: so a vest that lay on the old shirt lies on this one. The folds stay. What comes out is
   an ordinary geometry on the game's bones, shared by every man; a loadout only has its own vertex colours (boots, gloves, mud).
   The cloth is the same camouflage as the kit's (gear.js), laid on from where a point stands at rest, shaded by the avatar's own
   creases: its picture's grey, and its normal map.

   IF THE FILES DON'T COME (or a part is missing) MO.real.on stays false and everybody is made in code, as before December 2026. */
(function () {
  'use strict';
  const MO = window.MO, T = window.THREE, sm = MO.smooth, sat = MO.sat, lerp = MO.lerp, PI = Math.PI, R = MO.real = { on: false };
  const HEADS = ['stubble', 'crop', 'fair', 'goatee'], COAT = 'duster', HIM = 'h_dark';
  /* ---- the files: asked for as soon as the page opens, small pictures on Low */
  let asked = null, late = false;
  R.load = () => { if (asked) return asked; const RP = window.RealPeople; if (!RP || /[?&]coded\b/.test(location.search)) return (asked = Promise.resolve(false));
    const small = MO.R.Q ? MO.R.Q.name === 'low' : !!MO.touch;
    const civ = !MO.mp && ((MO.missions && MO.missions.current || {}).figures || []).includes('c');
    const got = RP.load({ bodies: ['soldier'].concat(civ ? [COAT] : []), heads: HEADS.concat(civ ? [HIM] : []), small: small ? true : 'heads' }).then(() => { R.on = !late && !!(RP.body.soldier && RP.body.soldier.geo.LOD2); return R.on; }).catch((e) => { console.warn('the photo-real soldiers did not load, so the built ones are used', e); return false; });
    return (asked = Promise.race([got, new Promise((ok) => setTimeout(() => { late = true; ok(false); }, 25000))])); };

  const geo = (at, col, ix, snow) => { const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); if (col) g.setAttribute('color', col); if (snow) g.setAttribute('aSnow', snow); g.setIndex(ix); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.2); return g; };

  /* ---- the figure */
  const line = (L, v) => { let i = 0; while (i < L.length - 2 && v > L[i + 1][0]) i++; const a = L[i], b = L[i + 1]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };      // (straight pieces, carried on past both ends)
  const bone = (n) => { const s = n.slice(-1) === 'L' ? 'l' : 'r', k = n.slice(0, 2); return n === 'hips' || n === 'spine' || n === 'chest' ? n : n === 'neck' || n === 'head' ? 'head' : k === 'sh' ? s + 'Up' : k === 'el' ? s + 'Fo' : k === 'th' ? s + 'Th' : k === 'kn' ? s + 'Sh' : k === 'ft' || k === 'to' ? s + 'Ft' : s + 'Ha'; };
  /* what takes a point of the avatar as modelled to where it is with the arms down; fist: how far each finger is closed */
  const CURL = [1.2, 1.35, 0.9], THUMB = [0.4, 0.5, 0.6], XA = new T.Vector3(1, 0, 0);
  function stand(t, fist) {
    const W = [], q = new T.Quaternion(), c = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
    return t.joints.map((j, i) => { q.copy(j.q); const f = /^([timrp])([123])[LR]$/.exec(j.name); if (f && fist) q.multiply(c.setFromAxisAngle(XA, f[1] === 't' ? THUMB[f[2] - 1] * fist : CURL[f[2] - 1] * fist * (f[1] === 'i' ? 0.92 : 1)));
      const m = new T.Matrix4().compose(j.p, q, one); if (j.up >= 0) m.premultiply(W[j.up]); W.push(m); return m.clone().multiply(t.ibm[i]); });
  }
  const seat = (a, y) => { const W = line([[0.8, 0.2], [0.86, 0.2], [0.9, 0.194], [0.94, 0.183], [0.98, 0.171], [1.03, 0.163]], y), F = 0.121, K = line([[0.8, 0.128], [0.88, 0.143], [0.96, 0.135], [1.03, 0.121]], y), s = Math.sin(a), c = Math.cos(a); return Math.hypot(W * Math.abs(s), (c > 0 ? F : K) * c); };
  const trunk = (a, y) => { const B = MO.body, k = sm(0.97, 1.03, y), q = k > 0 ? B.onTrunk(a, Math.max(y, 0.99), 0) : null; return lerp(seat(a, y), q ? Math.hypot(q[0], q[2]) : 0, k); };
  const bodies = {};
  function cut(EN, name, fist) {
    if (bodies[name]) return bodies[name]; const t = window.RealPeople.body[name], J = EN.J, BI = EN.BI, G = t.geo.Body, A = stand(t, fist), at = t.at, n = G.attributes.position.count, e = new Float32Array(16), v = new T.Vector3();
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), arm = new Float32Array(n), leg = new Float32Array(n), hand = new Float32Array(n), a0 = G.attributes;
    const names = t.joints.map((j) => bone(j.name)), M = new T.Matrix4();
    const TY = [[0, 0.004], [at.ftL.y, J.lFt[1]], [at.knL.y, J.lSh[1]], [at.thL.y, 0.93], [at.shL.y, 1.45], [at.neck.y, 1.53], [at.neck.y + 0.1, 1.63]], AY = [[at.haL.y - 0.1, J.lHa[1] - 0.106], [at.haL.y, J.lHa[1]], [at.elL.y, J.lFo[1]], [at.shL.y, 1.45], [at.shL.y + 0.1, 1.55]];
    for (let i = 0; i < n; i++) {
      e.fill(0); const w = {}; let wa = 0, wl = 0, wh = 0;
      for (let q = 0; q < 4; q++) { const s = a0.skinWeight.getComponent(i, q); if (s <= 0) continue; const k = a0.skinIndex.getComponent(i, q), m = A[k].elements, b = names[k]; for (let c = 0; c < 16; c++) e[c] += m[c] * s; w[b] = (w[b] || 0) + s; if (/Up|Fo|Ha/.test(b)) wa += s; if (/Th|Sh|Ft/.test(b)) wl += s; if (/Ha/.test(b)) wh += s; }
      M.fromArray(e); v.set(a0.position.getX(i), a0.position.getY(i), a0.position.getZ(i)).applyMatrix4(M); const x = v.x, y = v.y, z = v.z, s = x < 0 ? -1 : 1;
      const ty = line(TY, y), ay = line(AY, y), X = [x + s * wl * (J.lTh[0] - at.thL.x) * (1 - wa), s * J.lUp[0] + (x - s * at.shL.x) * (wh > 0.5 ? 1.06 : 1)], Z = [z + 0.004, z - at.shL.z];
      P[i * 3] = lerp(X[0], X[1], wa); P[i * 3 + 1] = lerp(ty, ay, wa); P[i * 3 + 2] = lerp(Z[0], Z[1], wa);
      v.set(a0.normal.getX(i), a0.normal.getY(i), a0.normal.getZ(i)).transformDirection(M); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; U[i * 2] = a0.uv.getX(i); U[i * 2 + 1] = a0.uv.getY(i);
      // the trunk is shared between its bones as the vest over it is (gear.js: chest above 1.26, spine below 1.08), then the hips under the belt
      const tr = (w.hips || 0) + (w.spine || 0) + (w.chest || 0); if (tr > 0) { const Y = P[i * 3 + 1], c = sm(1.08, 1.26, Y), h = sm(1.05, 0.97, Y); w.chest = tr * c; w.spine = tr * (1 - c) * (1 - h); w.hips = tr * (1 - c) * h; }
      const L = Object.keys(w).filter((k) => w[k] > 0.004).sort((p, q) => w[q] - w[p]).slice(0, 4); let sum = 0; for (const k of L) sum += w[k]; L.forEach((k, q) => { SI[i * 4 + q] = BI[k]; SW[i * 4 + q] = w[k] / sum; });
      arm[i] = wa; leg[i] = wl; hand[i] = wh;
    }
    /* its girth: how wide it is round each height and side, smoothed over (so the folds are not part of it), against how wide the figure
       in body.js is there; every point goes in or out by that */
    const fit = (use, cx, cz, want, sy, sa, fade) => { const pts = []; for (let i = 0; i < n; i++) if (use(i)) { const x = P[i * 3] - cx(i), z = P[i * 3 + 2] - cz(P[i * 3 + 1]); pts.push([i, P[i * 3 + 1], Math.atan2(x * (cx(i) < 0 ? -1 : 1), z), Math.hypot(x, z)]); }
      const k = pts.map((p) => { let s = 0, r = 0; for (const q of pts) { const dy = (q[1] - p[1]) / sy; if (dy > 2.5 || dy < -2.5) continue; const da = sa ? MO.body.wrap(q[2] - p[2]) / sa : 0, g = Math.exp(-dy * dy - da * da); s += g; r += g * q[3]; } return want(p[2], p[1]) / (r / s); });
      pts.forEach((p, h) => { const i = p[0], f = lerp(1, k[h], fade(i, p[1])), x = cx(i), z = cz(p[1]); P[i * 3] = x + (P[i * 3] - x) * f; P[i * 3 + 2] = z + (P[i * 3 + 2] - z) * f; }); };
    const side = (i) => (P[i * 3] < 0 ? -1 : 1), o = MO.body, zero = () => 0;
    fit((i) => arm[i] < 0.5 && P[i * 3 + 1] > 0.8 && P[i * 3 + 1] < 1.5, zero, zero, (a, y) => trunk(a, y) + 0.002, 0.03, 0.35, (i, y) => sm(0.84, 0.93, y) * sm(1.47, 1.4, y) * (1 - arm[i]));
    fit((i) => leg[i] > 0.6 && P[i * 3 + 1] < 0.9 && P[i * 3 + 1] > 0.2, (i) => side(i) * J.lTh[0], (y) => o.legAt(y)[2], (a, y) => { const L = o.legAt(y); return (L[0] + L[1]) / 2; }, 0.03, 0, (i, y) => sm(0.9, 0.78, y) * sm(0.22, 0.3, y));
    fit((i) => arm[i] > 0.7 && hand[i] < 0.5, (i) => side(i) * J.lUp[0], zero, (a, y) => line([[0.9, 0.05], [1.0, 0.054], [1.15, 0.062], [1.26, 0.067], [1.34, 0.074]], y), 0.025, 0, (i, y) => sm(1.4, 1.3, y) * sm(0.9, 0.95, y));
    const mat4 = (g, k) => { const L = Uint32Array.from({ length: g.index.count }, (_, i) => g.index.getX(i)); return new T.BufferAttribute(n > 65535 ? L : new Uint16Array(L), 1); };
    const bare = (ix) => { const L = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (hand[a] + hand[b] + hand[c] < 1.5) L.push(a, b, c); } return new T.BufferAttribute(new Uint16Array(L), 1); };
    const ix = [mat4(G), mat4(t.geo.LOD1), mat4(t.geo.LOD2)];
    // where the boots are, and how light each point is: under the arms, between the legs
    const boot = new Uint8Array(n); for (let i = 0; i < n; i++) { const u = Math.abs(U[i * 2] - 0.5), w = U[i * 2 + 1]; boot[i] = name !== 'soldier' ? 0 : (w > 0.385 && w < 0.432 && u > 0.27) || (w > 0.72 && u > 0.18 && u < 0.255) || (w > 0.858 && u > 0.1 && u < 0.295) ? 1 : 0; }
    const at3 = (a, k) => new T.BufferAttribute(a, k); return (bodies[name] = { n, P, N, hand, boot, arm, leg, at: { position: at3(P, 3), normal: at3(N, 3), uv: at3(U, 2), skinIndex: at3(SI, 4), skinWeight: at3(SW, 4) }, ix, cutoff: ix.map(bare) });
  }

  /* ---- the cloth: what the avatar's picture says is uniform (colour.a) is the camouflage of `cloth` (a family of tex.js), the
     rest (boots, gloves) is its grey in the vertex colour; snow: the winter kit's frost (gear.js) over it */
  const NM = T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0', 'vec3 mapN = vec3( rlN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) )');
  const finish = (m, rough) => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh) => { was(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', NM).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ' + rough + ';'); }; };      // (their normal map keeps only x and y: the rest of it is the gloss and a mask)
  R.mats = (list) => { if (!R.on) return; const t = window.RealPeople.body.soldier;
    for (const q of list) { const c = MO.bake(q.fam), F = q.frost || {}, m = new T.MeshStandardMaterial({ map: t.map, normalMap: t.nrm, roughness: 1, metalness: 0, vertexColors: true });
      MO.patchStd(m, Object.assign({}, F, { wet: 0.4, macro: 0.2, key: 'real' + (q.frost ? 'snow' : ''), uniforms: Object.assign({ uCl: { value: c.map }, uPore: { value: window.RealPeople.face.pores() } }, F.uniforms), vpars: 'varying vec3 vRP, vRN;\n' + (F.vpars || ''), vmain: 'vRP = position; vRN = normal;\n' + (F.vmain || ''),
        fpars: 'varying vec3 vRP, vRN; uniform sampler2D uCl; uniform mediump sampler2DArray uPore; vec4 rlN; float rlC, rlW;\n' + (F.fpars || ''),
        fmap: `
  { rlN = texture2D(normalMap, vNormalMapUv); rlC = smoothstep(0.3, 0.6, tx.a); float gr = dot(tx.rgb, vec3(0.3333));
    vec3 rw = pow(abs(vRN), vec3(5.0)); rw /= rw.x + rw.y + rw.z; vec3 rp = vRP / 1.2;
    vec3 cl = texture2D(uCl, rp.zy).rgb * rw.x + texture2D(uCl, rp.xy + 0.37).rgb * rw.z + texture2D(uCl, rp.xz + 0.71).rgb * rw.y; cl *= cl * (1.0 + uMacro * (mac - 0.5));
    float bt = smoothstep(0.35, 0.65, rlN.a), sk = clamp(pow(gr / 0.06, 0.4), 0.6, 1.25);
    diffuseColor.rgb = mix(vec3(mix(sk, clamp(gr / 0.617, 0.0, 1.6), bt)), cl * clamp(0.3 + 0.85 * gr / 0.617, 0.0, 1.5), rlC);
    // close up (the pictures peoplekit/people.js makes): the twill of the uniform, and the pores of his hands
    vec4 th = texture(uPore, vec3(vNormalMapUv * mix(24.0, 40.0, step(0.5, rlC)), 2.0 * step(0.5, rlC))) * 2.0 - 1.0; float on = max(rlC, 1.0 - bt); rlN.xy += th.xy * mix(0.17, 0.32, rlC) * on; diffuseColor.rgb *= 1.0 - mix(0.13, 0.30, rlC) * th.z * on; rlW = th.w * on; }` }));
      finish(m, 'mix(0.7, 0.92, rlC) + 0.1 * rlW');
      MO.addMat(q.name, m, {}); } };

  /* ---- a face for a man whose face shows (the squad, a sergeant in a cap): an avatar's head, brought to the size of the skull in
     body.js, which is what the helmets, glasses and scarves are cut to (scarf: his nose is under one, so it is pressed in). Its hair is under what he wears on his head. */
  const faces = {};
  R.face = (EN, name, scarf) => { const id = name + (scarf ? '+' : ''); if (faces[id]) return faces[id]; const t = window.RealPeople.head[name]; if (!R.on || !t || !t.geo.Head) return null;
    const G = t.geo.Head, a = G.attributes, n = a.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), e = t.info.eyes, ey = t.at.head.y + e[1], BI = EN.BI;
    let top = -9, w = 0, fr = -9, bk = 9; for (let i = 0; i < n; i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); top = Math.max(top, y); if (y > ey + 0.03 && y < ey + 0.06) { w = Math.max(w, Math.abs(x)); fr = Math.max(fr, z); bk = Math.min(bk, z); } }
    let kx = 0.0885 / w, ky = 0.11 / (top - ey), kz = 0.1955 / (fr - bk); const m = (kx + ky + kz) / 3, c = (k) => MO.clamp(k, m * 0.95, m * 1.05); kx = c(kx); ky = c(ky); kz = c(kz); const z0 = 0.0945 - fr * kz;
    for (let i = 0; i < n; i++) { const y = 1.672 + (a.position.getY(i) - ey) * ky; P[i * 3] = a.position.getX(i) * kx; P[i * 3 + 1] = y; P[i * 3 + 2] = Math.min(a.position.getZ(i) * kz + z0, scarf ? lerp(0.088, 0.2, sm(1.65, 1.675, y)) : 1); N[i * 3] = a.normal.getX(i); N[i * 3 + 1] = a.normal.getY(i); N[i * 3 + 2] = a.normal.getZ(i); U[i * 2] = a.uv.getX(i); U[i * 2 + 1] = a.uv.getY(i);
      const h = sm(1.5, 1.57, y), d = (1 - 0.35 * sm(1.6, 1.55, y)) * (0.86 + 0.14 * MO.vnoise(P[i * 3] * 40 + 3, y * 40 + P[i * 3 + 2] * 30)); C[i * 3] = d; C[i * 3 + 1] = d * 0.97; C[i * 3 + 2] = d * 0.93; SI[i * 4] = BI.head; SI[i * 4 + 1] = BI.chest; SW[i * 4] = h; SW[i * 4 + 1] = 1 - h; }
    const at = { position: new T.BufferAttribute(P, 3), normal: new T.BufferAttribute(N, 3), uv: new T.BufferAttribute(U, 2), color: new T.BufferAttribute(C, 3), skinIndex: new T.BufferAttribute(SI, 4), skinWeight: new T.BufferAttribute(SW, 4), aMat: new T.BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => a._mat.getComponent(i >> 2, i & 3) * 255 + 0.5), 4, true) }, F = window.RealPeople.face;
    Object.assign(at, F.moves(G));
    // the parts of the face that move, and its eyes, skin and brows as the kit draws them (../peoplekit/people.js: RP.face), at this head's size
    const u = F.uniforms(t), q3 = (v) => v.set(v.x * kx, 1.672 + (v.y - ey) * ky, v.z * kz + z0); q3(u.uBallL.value); q3(u.uBallR.value); u.uMvK.value.multiplyScalar(m); u.uMvE.value *= m; const neck = 1.672 + ((t.info.neckY || 1.54) - ey) * ky, tn = (t.info.throat || t.info.tone).map((v) => Math.pow(v / 255, 2.2)), life = F.life(u, 3 + name.length * 1.7), was = { t: 0 };
    Object.assign(u, { uNeck: { value: neck }, uAcross: { value: t.info.uS || 1 }, uFlat: { value: new T.Vector3(...tn) } });
    const mat = new T.MeshStandardMaterial({ map: t.map, normalMap: t.nrm, roughness: 1, metalness: 0, vertexColors: true }), k = 'real_head_' + id;
    MO.patchStd(mat, { wet: 0.3, macro: 0, key: 'realhead', uniforms: u, vpars: F.vpars + 'attribute vec4 aMat; varying vec4 vMat; varying vec3 vRest;\n', vbegin: 'vMat = aMat; vRest = position;\n' + F.vmain, vmain: '#ifdef USE_SKINNING\n' + F.vend + '\n#endif\n',
      fpars: 'vec4 rlN; float rpSkin = 1.0, rpEye = 0.0, rpHair = 0.0, rpCav = 0.0; uniform vec3 uFlat; uniform float uNeck, uAcross; varying vec4 vMat; varying vec3 vRest;\n' + F.fpars, fmap: `
  rlN = texture2D(normalMap, vNormalMapUv); { vec3 c = tx.rgb; float up = vRest.y - uNeck; rpSkin = vMat.x; rpEye = vMat.z;
    if (vMat.z > 0.5) { c = rpEyeball(); rlN = vec4(0.5, 0.5, 1.0, 0.0); rpSkin = 0.0; }
    else if (rpMouth(vMapUv, up, uAcross) > 0.5) { c *= 0.3; rpSkin = 0.0; }
    else { rpSky = mix(tx.a, 0.8, smoothstep(0.12, 0.45, vLidOn)); c *= mix(1.0, rpSky, 0.5);      // (a head's alpha: how much sky each point sees)
      float dark = 1.0 - smoothstep(0.30, 0.62, dot(tx.rgb, vec3(0.333)) / dot(uFlat, vec3(0.333))); { float ld = smoothstep(0.12, 0.45, vLidOn); c = mix(c, uFlat * 0.88, ld * 0.95); rlN.xy = mix(rlN.xy, vec2(0.5), ld); } vec4 po = rpMicro(vMapUv * 18.0, 0.0); rpFine = po.w; rpFace(vec3(abs(vRest.x), vBall.yz * 0.02), tx.rgb / max(uFlat, vec3(0.02)), rpSkin); rpCav = max(po.z, 0.0) * vMat.x; rlN.xy += po.xy * 0.17 * vMat.x; c *= 1.0 - 0.13 * po.z * vMat.x; rpSkin *= 1.0 - 0.7 * dark; }
    diffuseColor.rgb = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, rpEye > 0.5 ? 1.0 : 0.74) * vec3(0.62, 0.6, 0.6); }`,
      // (the light every figure gives off so he can be seen at night (tex.js) is meant for dark cloth: on a pale face it glowed like a lamp)
      fend: '{ vec3 own = mix(vec3(dot(diffuseColor.rgb, vec3(0.333))), diffuseColor.rgb, 0.8) * 3.2 * 0.12; reflectedLight.directDiffuse -= uFig * own * (rpEye > 0.5 ? 0.5 : 0.62); }\n' + F.wet });
    finish(mat, 'clamp(mix(mix(0.66, 0.50, rlN.b) + 0.03 - 0.16 * rpOily + 0.13 * rpFine, 0.08, rpEye), 0.08, 1.0)'); { const b4 = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { b4(sh); sh.fragmentShader = sh.fragmentShader.replace('#ifdef USE_NORMALMAP_TANGENTSPACE', 'rpSoft = normal;\n#ifdef USE_NORMALMAP_TANGENTSPACE').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + F.direct); }; }
    mat.userData.live = () => { const t = performance.now() / 1000; if (t - was.t > 0.004) { was.t = t; life.tick(t, 0); } }; MO.addMat(k, mat, {});
    const lod = ['Head', 'LOD1', 'LOD2'].map((q) => geo(at, null, new T.BufferAttribute(Uint16Array.from({ length: t.geo[q].index.count }, (_, i) => t.geo[q].index.getX(i)), 1)));
    return (faces[id] = { mat: k, lod }); };
  R.who = (kind, ki) => kind === 'c' ? HIM : HEADS[(kind === 's' ? 3 : ki) % HEADS.length];

  /* ---- one loadout's body: { cut (the hands are left out: mittens), boot, glove ([r, g, b]), tone, mud, wet, frost(P, N) } at each size */
  R.body = (EN, o) => { const b = cut(EN, 'soldier', 1), n = b.n, C = new Float32Array(n * 3), P = b.P, out = [];
    for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; let k = 1 - 0.3 * b.arm[i] * sat((0.19 - x) / 0.05) * sm(0.95, 1.1, y) - 0.34 * (1 - b.arm[i]) * sat((x - 0.12) / 0.06) * sm(1.47, 1.4, y) * sm(1.0, 1.1, y) - 0.36 * b.leg[i] * sat((0.09 - x) / 0.07) * sm(0.42, 0.74, y); k = Math.max(0.45, k);
      let c = b.boot[i] ? o.boot : b.hand[i] > 0.5 ? o.glove : [o.tone * k * (y < 1 ? 0.93 : 1), o.tone * k * (y < 1 ? 0.93 : 1), o.tone * k * (y < 1 ? 0.91 : 1)];
      const md = sat((0.55 - y) / 0.32) * 0.6, mn = md > 0 ? 0.75 + 0.5 * MO.vnoise(P[i * 3] * 14 + z * 9, y * 16 + 3) : 0; c = o.wet ? [c[0] * (1 - 0.32 * md * mn), c[1] * (1 - 0.31 * md * mn), c[2] * (1 - 0.27 * md * mn)] : [c[0] * (1 - 0.12 * md * mn), c[1] * (1 - 0.2 * md * mn), c[2] * (1 - 0.34 * md * mn)];
      C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; }
    const col = new T.BufferAttribute(C, 3), fr = o.frost ? new T.BufferAttribute(o.frost({ P: P, N: b.N }), 1) : null;
    for (let l = 0; l < 3; l++) out.push(geo(b.at, col, (o.cut ? b.cutoff : b.ix)[l], fr));
    return out; };

  /* ---- the civilian (mission 5's courier, enemy.js: kind 'c'): a man in a long coat, his hands bare; asked for only where he is */
  R.coat = (EN) => { if (!R.on || !window.RealPeople.body[COAT]) return null; const t = window.RealPeople.body[COAT], b = cut(EN, COAT, 0.35), C = new Float32Array(b.n * 3);
    if (!R.coated) { R.coated = true; const m = new T.MeshStandardMaterial({ map: t.map, normalMap: t.nrm, roughness: 1, metalness: 0, vertexColors: true }), v = (h) => ({ value: new T.Vector3(...MO.lin(h).toArray()).multiplyScalar(1 / 0.617) });
      MO.patchStd(m, { wet: 0.4, macro: 0.2, key: 'realcoat', uniforms: { uDa: v(0x6f6a5c), uDb: v(0x4a3c2c) }, fpars: 'vec4 rlN; uniform vec3 uDa, uDb;',
        fmap: '\n  rlN = texture2D(normalMap, vNormalMapUv); float hi = max(tx.r, max(tx.g, tx.b)), st = (hi - min(tx.r, min(tx.g, tx.b))) / (hi + 0.01), cw = max(rlN.a, smoothstep(0.2, 0.4, hi) * (1.0 - smoothstep(0.12, 0.25, st)));      // (cw: the coat, its seams and pen too)\n  diffuseColor.rgb = tx.rgb * 0.8 * mix(vec3(1.0), uDa, tx.a) * mix(vec3(1.0), uDb, cw * (1.0 - tx.a)) * (1.0 + uMacro * (mac - 0.5));' }); finish(m, 'mix(0.9, 0.5, rlN.b)'); MO.addMat('real_coat', m, {}); }
    for (let i = 0; i < b.n; i++) { const x = Math.abs(b.P[i * 3]), y = b.P[i * 3 + 1], k = 1 - 0.3 * b.arm[i] * sat((0.19 - x) / 0.05) * sm(0.95, 1.1, y) - 0.3 * (1 - b.arm[i]) * sat((x - 0.12) / 0.06) * sm(1.47, 1.4, y) * sm(1.0, 1.1, y) - 0.3 * b.leg[i] * sat((0.09 - x) / 0.07) * sm(0.42, 0.74, y) - 0.15 * sat((0.5 - y) / 0.3); C[i * 3] = k; C[i * 3 + 1] = k * 0.99; C[i * 3 + 2] = k * 0.97; }
    const col = new T.BufferAttribute(C, 3); return { mat: 'real_coat', lod: b.ix.map((q) => geo(b.at, col, q)) }; };
})();
