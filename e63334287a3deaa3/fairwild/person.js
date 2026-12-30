/*
 * Golf Tour's golfer as one of the site's photo-real people (../peoplekit/people.js, body `golf`). index.html still poses the
 * jointed figure it builds itself (golferPose), and this puts the person where those pieces are: hips, chest, head, knees and
 * feet where the pieces are, both hands closed round the plain club's grip, the arms reaching them. So the swing, the club and
 * the ball are exactly as they were; only the look is new. The pieces it replaces move to layer 1, which no camera draws (they
 * stay the fallback: if the files can't be had, nothing here runs). Hats, clubs and most of what the Locker adds are still the
 * golfer's own pieces; its painted outfits are drawn on the person by the shader below (golfer.userData.suit, set in locker.js).
 */
(function () {
'use strict';
window.GolfPerson = function (ctx) {
  const T = window.THREE, RP = window.RealPeople, { golfer, scene, shadows, shadowMat } = ctx; if (!RP) return null;
  const KX = golfer.userData.kit, P = KX.parts, PAL = KX.PAL, SHIRT = 0, TROU = 2, WHITE = 6, STEEL = 8, JKT = 18, JTRIM = 19;
  const HEAD = 'stubble', TILT = 65 * Math.PI / 180;      // (TILT: the angle the shaft crosses the palm at, from the line of the fingers)
  const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), M = () => new T.Matrix4();
  let rig = null, at = null, shadow = null, hands = null, top = 'polo', hat = 'cap', breath = 0;

  // ---------------- what the golfer is wearing
  const wear0 = golfer.userData.wear;
  golfer.userData.wear = (h, t, c) => { hat = h; top = t; wear0(h, t, c); };

  // ---------------- the shader: tops, the glove and the Locker's painted outfits, found by where a point is on the modelled figure
  const U = { gpOn: { value: new T.Vector4() }, gpA: { value: new T.Vector3() }, gpB: { value: new T.Vector3() }, gpTop: { value: new T.Vector3() }, gpTrim: { value: new T.Vector3() },
    gpSteel: { value: new T.Vector3() }, gpGlove: { value: new T.Vector3() }, gpY: { value: new T.Vector4() }, gpPat: { value: null }, gpFx: { value: new T.Vector4(0, 1, 0, 1) }, gpLeg: { value: 0 }, gpKnee: { value: new T.Vector3() }, gpAnkle: { value: new T.Vector3() } };
  const blank = new T.DataArrayTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, 1); blank.needsUpdate = true; U.gpPat.value = blank;
  const PARS = `
uniform vec4 gpOn, gpY; uniform float gpLeg; uniform vec3 gpA, gpB, gpTop, gpTrim, gpSteel, gpGlove; uniform vec4 gpFx; uniform highp sampler2DArray gpPat;
float gpRound(vec2 p) { return 0.5 - atan(p.y, p.x) / 6.2831853; }
float gpHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// a picture round a limb or the body: the seam at the back must not pull the smallest copy of the picture in
vec4 gpTex(vec2 uv, float layer) { vec2 dx = dFdx(uv), dy = dFdy(uv); dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5); return textureGrad(gpPat, vec3(uv, layer), dx, dy); }`;
  // gpOn: top (0 polo, 1 quarter-zip, 2 windbreaker, 3 vest, 4 blazer), a painted outfit, the glove, what legs are bare (0, 1 from the thigh, 2 from the knee)
  const MAIN = `
 if (vPart < 50.0) {
  vec3 p = vRest; float lf = p.x > 0.0 ? 1.0 : -1.0, lit = clamp(dot(rc.rgb, vec3(0.3333)) / 0.617, 0.0, 1.5);
  vec3 q = vec3(abs(p.x), p.yz), sh = q - uSh.xyz; vec3 ua = normalize(uEl.xyz - uSh.xyz), fa = uHand.xyz - uEl.xyz;
  float along = dot(sh, ua), ft = dot(q - uEl.xyz, fa) / dot(fa, fa), arm = step(0.0, along) * step(0.17, q.x) * step(1.15 - (q.x - 0.17) * 0.8, p.y);      // (the arms rest held out: the shirt's hem is as wide as the armpit but well below them)
  float shirt = smoothstep(0.1, 0.5, rc.a), legs = smoothstep(0.1, 0.5, rn.a) * (1.0 - shirt), bare = arm * (1.0 - shirt);
  float shoe = step(p.y, gpY.z + 0.015) * (1.0 - legs);
  // the chest as the golfer's own shirt has it: height from the waist, x forward, z to his right
  float cy = p.y - gpY.x; vec2 cp = vec2(p.z - 0.0, -p.x);
  vec4 pic = vec4(1.0, 1.0, 1.0, 0.0); float has = 0.0; vec3 cloth = vec3(0.0);
  vec3 elbow = q - uEl.xyz;
  // long sleeves: gpFx.z 2 to the wrist, 1 to the elbow
  float longArm = arm > 0.5 && ((gpFx.z > 1.5 && ft < 0.9) || (gpFx.z > 0.5 && ft < 0.02)) ? 1.0 : 0.0;
  if (shirt > 0.0 || longArm > 0.5) {
   bool sleeve = arm > 0.5;
   if (gpOn.y > 0.5) {      // a Locker outfit: its chest and arm pictures
    if (sleeve) { vec3 axis = ft > 0.0 ? normalize(fa) : ua; vec3 o = ft > 0.0 ? elbow : sh, med = cross(axis, vec3(0.0, 0.0, 1.0));
      vec2 a = vec2(o.z - axis.z * dot(o, axis), dot(o, med)); if (p.x < 0.0) a.y = -a.y; float d = dot(o, axis);
      pic = gpTex(vec2(gpRound(a), (ft > 0.0 ? 0.5 + (0.06 + d) / 0.72 : (0.06 + d) / 0.80)), 1.0); }
    else pic = gpTex(vec2(gpRound(cp), (0.52 - cy) / 0.65), 0.0);
    cloth = pic.rgb; has = 1.0;
   } else {
    cloth = gpA;
    if (gpOn.x > 0.5 && (gpOn.x != 3.0 || !sleeve)) cloth = gpTop;
    if (!sleeve && cp.x > 0.0 && gpOn.x > 0.5) {
     float ang = abs(atan(cp.y, cp.x)), v = clamp((cy - 0.215) / 0.231, 0.0, 1.0);
     if (gpOn.x > 3.5) { float w = mix(0.02, 0.6, pow(v, 1.15)); if (cy > 0.215 && ang < w) cloth = gpA; else if (cy > 0.205 && ang < w + mix(0.04, 0.3, smoothstep(0.0, 0.75, v))) cloth = gpTrim;
       if (abs(cp.y) < 0.008 && (abs(cy - 0.19) < 0.008 || abs(cy - 0.125) < 0.008)) cloth = gpTrim * 1.6; }
     else if (gpOn.x > 2.5) { float w = mix(0.02, 0.5, clamp((cy - 0.3) / 0.146, 0.0, 1.0)); if (cy > 0.3 && ang < w) cloth = gpA; else if (cy > 0.29 && ang < w + 0.08) cloth = gpTrim; }
     else if (abs(cp.y) < 0.0035 && cy < (gpOn.x > 1.5 ? 0.6 : 0.62) && cy > (gpOn.x > 1.5 ? -0.07 : 0.34)) cloth = gpSteel;
    }
    if (gpOn.x > 0.5 && !sleeve && cy < -0.02) cloth *= 0.82;
    if (gpOn.x > 0.5 && gpOn.x < 2.5 && sleeve && ft > 0.82) cloth = gpTrim;
    if (gpOn.x > 1.5 && gpOn.x < 2.5 && !sleeve && cy > 0.46) cloth = gpTrim;
   }
   diffuseColor.rgb = cloth * (longArm > 0.5 && shirt < 0.5 ? mix(1.0, lit, 0.25) : lit); if (shirt < 0.5) { rpSkin = 0.0; rpRough = 0.9; rpCloth = 1.0; vec4 wv = rpWeave(vMapUv, 1.0, 44.0, 0.4); rpN.xy = vec2(0.5) + wv.xy * 0.36; diffuseColor.rgb *= 1.0 - 0.36 * wv.z; }
  }
  if (legs > 0.5) {
   float ky = p.y - gpY.y;      // height from the knee
   if (gpOn.y > 0.5 && gpLeg < 0.5 && ky < -0.285) ky = -0.57 - ky;      // long trousers: the pictures stop at a sock, this man's cloth goes on down to the shoe
   if (gpOn.y > 0.5) {
    float side = -lf; vec2 lp = vec2(p.z, -(p.x - lf * 0.09) * side);
    float v = p.y > gpY.w ? (0.12 - (p.y - gpY.w)) / 1.08 : ky > 0.0 ? 0.21 + (0.07 - (p.y - gpY.w)) / 1.30 : 0.61 + (0.03 - ky) / 1.23;
    float u = p.y > gpY.w ? 0.5 - abs(atan(-p.x, p.z)) / 6.2831853 : gpRound(lp);
    pic = gpTex(vec2(u, v), 2.0); diffuseColor.rgb = pic.rgb * lit; has = 1.0;
    if (gpOn.w > 0.5 && gpOn.w < 1.5 && ky < 0.1) { diffuseColor.rgb = (ky < -0.34 ? vec3(0.8, 0.77, 0.68) : uFlat * uSkinB) * mix(1.0, lit, 0.35); has = 0.0; rpSkin = ky < -0.34 ? 0.0 : 1.0; rpN.xy = vec2(0.5); }
   } else diffuseColor.rgb = gpB * lit * (p.y > gpY.w + 0.045 ? 0.6 : 1.0);
  }
  if (shoe > 0.5 && gpOn.y > 0.5) {
   float xf = p.z, yf = p.y - gpY.z; vec2 uv = vec2(0.05 + clamp((xf + 0.09) / 0.29, 0.0, 1.0) * 0.4, 0.80 + clamp(-yf / 0.095, 0.0, 1.0) * 0.19);
   if (xf > 0.02 && xf < 0.09 && yf > -0.06) uv.x = 0.55 + clamp((xf - 0.02) / 0.07, 0.0, 1.0) * 0.4;
   pic = textureLod(gpPat, vec3(uv, 3.0), 1.0); diffuseColor.rgb = pic.rgb * clamp(dot(rc.rgb, vec3(0.3333)) / 0.72, 0.35, 1.15); has = 1.0;
  }
  // the glove on the lead (left) hand
  if (gpOn.z > 0.5 && p.x > 0.0 && ft > 0.9 && arm > 0.5) { diffuseColor.rgb = gpGlove * mix(1.0, clamp(dot(rc.rgb, vec3(0.3333)) / dot(uFlat, vec3(0.3333)), 0.6, 1.2), 0.4); rpSkin = 0.0; rpRough = 0.55; rpN.xy = vec2(0.5); }
  // a picture's see-through channel says how it shines (locker.js): up to a half gloss, above that glow
  if (has > 0.5) {
   float hot = max(0.0, pic.a * 2.0 - 1.02), k = 1.0, t = gpFx.y; rpRough = mix(rpRough, 0.3, min(1.0, pic.a * 2.0) * step(pic.a, 0.51));
   if (gpFx.x > 0.5 && gpFx.x < 1.5) k = 0.55 + 0.6 * pow(0.5 + 0.5 * sin(t * 2.6 - p.y * 22.0), 3.0);
   else if (gpFx.x > 1.5 && gpFx.x < 2.5) { float h = gpHash(floor(p * 60.0)); k = 0.35 + 0.95 * pow(0.5 + 0.5 * sin(t * (1.2 + h * 2.6) + h * 40.0), 2.0); }
   else if (gpFx.x > 2.5) { float h = gpHash(floor(p * 230.0)); k = 0.18 + 2.6 * pow(max(0.0, sin(h * 60.0 + t * 0.8 + dot(normalize(vViewPosition), vec3(9.0, 7.0, 5.0)) * 2.0)), 24.0); }
   rpGlow += hot * k * gpFx.w * 2.2;
  }
 }
 // the course's warm light and the picture's grading both redden skin: a little of that is taken back
 if (rpSkin > 0.1) { float sl = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(sl) * vec3(1.08, 1.0, 0.93), 0.27 * rpSkin) * mix(1.0, 1.08, rpSkin); }`;
  // bare shins and long socks (gpLeg): below the knee the trousers are drawn in to the shape of a calf
  const VPARS = `uniform float gpLeg; uniform vec3 gpKnee, gpAnkle;
`, CALF = `
 if (gpLeg > 0.5 && abs(position.x) < 0.32 && position.y < gpKnee.y + 0.02 && position.y > gpAnkle.y - 0.03) {
  float t = clamp((gpKnee.y - position.y) / (gpKnee.y - gpAnkle.y), 0.0, 1.0); vec2 c = mix(gpKnee.xz, gpAnkle.xz, t); c.y -= 0.018 * sin(3.14159 * min(1.0, t * 1.25)); c.x *= sign(position.x);
  vec2 o = position.xz - c; float r = length(o), R = mix(0.066, 0.043, smoothstep(0.35, 0.95, t)) + 0.006 * exp(-pow((t - 0.3) * 6.0, 2.0)); if (r > R) transformed.xz = c + o * (R + (r - R) * 0.12) / r;
 }`;
  function patch(mat) {
    const base = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (s, r) => { base(s, r); Object.assign(s.uniforms, U); s.vertexShader = VPARS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + CALF); s.fragmentShader = PARS + '\n' + s.fragmentShader.replace('roughnessFactor = rpRough;', MAIN + '\n roughnessFactor = rpRough;'); };
    mat.customProgramCacheKey = () => key + 'golf';
  }
  const set = (u, r) => u.value.set(PAL[r].r, PAL[r].g, PAL[r].b);
  function sync() {
    const s = golfer.userData.suit, W = U.gpOn.value;
    set(U.gpA, SHIRT); set(U.gpB, TROU); set(U.gpTop, JKT); set(U.gpTrim, JTRIM); set(U.gpSteel, STEEL); set(U.gpGlove, WHITE);
    W.set({ qzip: 1, wind: 2, vest: 3, jacket: 4 }[top] || 0, s ? 1 : 0, 1, s ? s.bare : 0);
    U.gpPat.value = s ? s.tex : blank; U.gpFx.value.set(s ? s.fx.value : 0, s ? s.time.value : 0, s ? s.arms : W.x === 1 || W.x === 2 || W.x === 4 ? 2 : 0, s ? s.glow.value : 0);
    U.gpLeg.value = s && (s.bare || s.no === 6 || s.no === 12) ? 1 : 0;      // (6 and 12 are knickerbockers and long socks)
    // hair stays under a hat (a visor leaves it showing; a flat cap sits lower than the others)
    const worn = (s && (s.no === 9 || s.no === 10)) ? 'cap' : hat      // (9 and 10 wear straw hats of their own)
      , on = worn !== 'none' && worn !== 'visor', flat = worn === 'flat' || (s && s.no === 3), u = rig.u;
    u.uCap.value.set(on ? at.head.y + (flat ? 0.112 : 0.125) : 0, at.head.z + 0.004); u.uCapR.value.set(on ? 0.082 : 0, on ? (flat ? 0.068 : 0.088) : 0, on ? 0.094 : 0);
  }

  // ---------------- the hands, closed round a grip: worked out once, in the person's own resting pose
  // A hand's own directions: d along the fingers, n out of its back, k across the knuckles to the thumb's side
  function handFrame(S, a) {
    const ha = at['ha' + S], d = at['m1' + S].clone().sub(ha).normalize(), k = at['i1' + S].clone().sub(at['p1' + S]); k.addScaledVector(d, -k.dot(d)).normalize();
    const n = S === 'L' ? k.clone().cross(d) : d.clone().cross(k);
    const c = k.clone().multiplyScalar(Math.sin(TILT)).addScaledVector(d, Math.cos(TILT)), grip = ha.clone().addScaledVector(d, a).addScaledVector(n, -0.026);
    return { d, n, k, c, grip, inv: M().makeBasis(d, n, d.clone().cross(n)).transpose() };
  }
  function close(S) {
    const h = handFrame(S, 0.082), from = h.grip, u = h.c, R = 0.0195, off = (p) => { const q = p.clone().sub(from); return q.addScaledVector(u, -q.dot(u)).length(); };
    const turn = {};      // each finger joint's turn from rest, in the figure's axes
    for (const f of ['i', 'm', 'r', 'p']) {
      const j = [1, 2, 3].map((k) => at[f + k + S]); j.push(j[2].clone().addScaledVector(j[2].clone().sub(j[1]), 0.95));
      // drawn in side by side (they rest spread), then each joint bent as far as it goes before it meets the grip
      const first = j[1].clone().sub(j[0]), lie = first.clone().addScaledVector(h.n, -first.dot(h.n)).normalize();
      const all = Q().setFromUnitVectors(lie, h.d), axis = h.d.clone().cross(h.n.clone().negate()).normalize(); let pos = j[0].clone();
      for (let k = 0; k < 3; k++) {
        const v = j[k + 1].clone().sub(j[k]).applyQuaternion(all), max = [1.5, 1.85, 1.35][k];
        let best = 0, most = -1;
        for (let a = max; a >= 0; a -= 0.025) { const w = v.clone().applyAxisAngle(axis, a); let near = 1; for (let t = 0.35; t <= 1.001; t += 0.13) near = Math.min(near, off(pos.clone().addScaledVector(w, t))); if (near >= R - 0.002) { best = a; break; } if (near > most) { most = near; best = a; } }
        all.premultiply(Q().setFromAxisAngle(axis, best)); turn[f + (k + 1) + S] = all.clone(); pos.add(v.applyAxisAngle(axis, best));
      }
    }
    // the thumb lies down the top of the grip, just past the palm on the fingers' side
    const t = [1, 2, 3].map((k) => at['t' + k + S]); t.push(t[2].clone().addScaledVector(t[2].clone().sub(t[1]), 0.9));
    const s0 = t[0].clone().sub(from).dot(u), out = h.d.clone().addScaledVector(h.n, -0.3); out.addScaledVector(u, -out.dot(u)).normalize(); let pos = t[0].clone(), all = Q();
    for (let k = 0; k < 3; k++) {
      const len = t[k + 1].distanceTo(t[k]), aim = from.clone().addScaledVector(u, s0 + [0.032, 0.058, 0.084][k]).addScaledVector(out, [0.021, 0.0185, 0.0165][k]).sub(pos).normalize();
      const now = t[k + 1].clone().sub(t[k]).normalize().applyQuaternion(all);
      all.premultiply(Q().setFromUnitVectors(now, aim)); turn['t' + (k + 1) + S] = all.clone(); pos.addScaledVector(aim, len);
    }
    // as turns of each bone from the one above it (the finger bones rest turned, the hand does not)
    for (const f of ['t', 'i', 'm', 'r', 'p']) { const was = Q(), now = Q(); for (let k = 1; k <= 3; k++) { const b = rig.B[f + k + S]; was.multiply(b.quaternion); const next = turn[f + k + S].clone().multiply(was); b.quaternion.copy(now.invert().multiply(next)); now.copy(next); } }
    return h;
  }

  // ---------------- putting the person where the golfer's pieces are
  const C = M().makeRotationY(Math.PI / 2);      // the person rests facing +Z, the golfer +X
  const world = {}, up = {}, put = (name, p, D, k, axis) => { const w = world[name] || (world[name] = M()); w.copy(D); if (k && k !== 1) { const n = axis, S = M().set(1 + (k - 1) * n.x * n.x, (k - 1) * n.x * n.y, (k - 1) * n.x * n.z, 0, (k - 1) * n.x * n.y, 1 + (k - 1) * n.y * n.y, (k - 1) * n.y * n.z, 0, (k - 1) * n.x * n.z, (k - 1) * n.y * n.z, 1 + (k - 1) * n.z * n.z, 0, 0, 0, 0, 1); w.multiply(S); } w.setPosition(p); const b = rig.B[name], par = up[name]; if (par) b.matrix.copy(world[par]).invert().multiply(w); else b.matrix.copy(w); b.matrixWorldNeedsUpdate = true; };
  const rot = (m) => { const p = V(), q = Q(), s = V(); m.decompose(p, q, s); return M().makeRotationFromQuaternion(q); };
  const pos = (m) => V().setFromMatrixPosition(m);
  const slerp = (a, b, t) => M().makeRotationFromQuaternion(Q().setFromRotationMatrix(a).slerp(Q().setFromRotationMatrix(b), t));
  const basis = (y, pole) => { const Y = y.clone().normalize(), Z = pole.clone().addScaledVector(Y, -pole.dot(Y)).normalize(); return M().makeBasis(Y.clone().cross(Z), Y, Z); };
  const turnOf = (restDir, restPole, dir, pole) => basis(dir, pole).multiply(basis(restDir, restPole).transpose());
  // a two-bone reach from joint `a` to `goal`, bending toward `hint`; the bones stretch a little if they must
  function reach(na, nb, nc, a, goal, hint, restPole, straight) {
    const l1 = at[na].distanceTo(at[nb]), l2 = at[nb].distanceTo(at[nc]), B = goal.clone().sub(a), d = Math.max(1e-3, B.length()), k = Math.min(1.16, Math.max(1, d / ((l1 + l2) * (straight || 0.997)))), L1 = l1 * k, L2 = l2 * k; B.divideScalar(d);
    const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), Z = hint.clone().sub(a); Z.addScaledVector(B, -Z.dot(B)).normalize();
    const e = a.clone().addScaledVector(B, x).addScaledVector(Z, h);
    // the way the joint points out, square to each bone
    const d1 = e.clone().sub(a).normalize(), d2 = goal.clone().sub(e).normalize(), p1 = Z.clone().multiplyScalar(x / L1).addScaledVector(B, -h / L1), p2 = Z.clone().multiplyScalar((d - x) / L2).addScaledVector(B, h / L2);
    const r1 = at[nb].clone().sub(at[na]).normalize(), r2 = at[nc].clone().sub(at[nb]).normalize();
    return { e, k, d1, d2, r1, r2, D1: turnOf(r1, restPole, d1, p1), D2: turnOf(r2, restPole, d2, p2) };
  }

  let mH0 = M();
  function follow(posed) {
    if (!rig) return;
    if (posed) mH0.copy(P.head.matrix);
    const mP = P.pelvis.matrix, mC = P.chest.matrix, DP = rot(mP).multiply(C), DC = rot(mC).multiply(C), DH = rot(mH0).multiply(C);
    if (breath) DC.multiply(M().makeRotationX(breath * -0.012));
    // the chest by the shoulders, the hips by the thigh joints, the spine between them
    const rs = at.shL.clone().add(at.shR).multiplyScalar(0.5), sm = V(0, 0.392, 0).applyMatrix4(mC);
    if (breath) sm.y += breath * 0.004;
    const pChest = sm.sub(rs.clone().sub(at.chest).applyMatrix4(DC));
    const mid = at.thL.clone().add(at.thR).multiplyScalar(0.5), pHips = V(0, -0.022, 0).applyMatrix4(mP).add(at.hips.clone().sub(mid).applyMatrix4(DP));
    const DS = slerp(DP, DC, 0.5), a = at.spine.clone().sub(at.hips).applyMatrix4(DP).add(pHips), b = pChest.clone().sub(at.chest.clone().sub(at.spine).applyMatrix4(DS)), pSpine = a.lerp(b, 0.5);
    put('hips', pHips, DP); put('spine', pSpine, DS); put('chest', pChest, DC);
    const pNeck = at.neck.clone().sub(at.chest).applyMatrix4(DC).add(pChest), pHead = at.head.clone().sub(at.neck).applyMatrix4(slerp(DC, DH, 0.5)).add(pNeck);
    put('neck', pNeck, slerp(DC, DH, 0.45)); put('head', pHead, DH);
    // the hats and whatever the Locker puts on the head ride on the person's head, a little bigger to fit it
    const hc = V(0, 0.099, 0.013).applyMatrix4(DH).add(pHead);
    P.head.matrix.copy(rot(mH0)).scale(V(1.07, 1.06, 1.08)).setPosition(hc);
    for (const [m, src] of KX.FOL) if (src === P.head) m.matrix.copy(P.head.matrix);
    for (const S of ['L', 'R']) {
      const s = S === 'L' ? -1 : 1, fist = S === 'L' ? P.fistL : P.fistR, e = fist.matrix.elements;
      // the grip: down the shaft (c), the back of the hand (n), from the golfer's own fists
      const c = V(-e[4], -e[5], -e[6]).normalize(), n = V(e[8], e[9], e[10]).multiplyScalar(s); n.addScaledVector(c, -n.dot(c)).normalize();
      const G = V(e[12], e[13], e[14]).addScaledVector(c, S === 'L' ? -0.008 : 0.002);
      const p = c.clone().cross(n).multiplyScalar(s), d = c.clone().multiplyScalar(Math.cos(TILT)).addScaledVector(p, Math.sin(TILT));
      const h = hands[S], DW = M().makeBasis(d, n, d.clone().cross(n)).multiply(h.inv);
      const wrist = G.clone().sub(h.grip.clone().sub(at['ha' + S]).applyMatrix4(DW));
      const sh = at['sh' + S].clone().sub(at.chest).applyMatrix4(DC).add(pChest);
      // an arm reaching across the chest (the finish) has its shoulder and elbow brought forward, so it passes in front of the
      // shirt and not through it; and either shoulder comes forward with a long reach, as shoulders do
      const across = Math.min(1, Math.max(0, -s * wrist.clone().applyMatrix4(M().copy(mC).invert()).z / 0.2)), straight = 0.995 - 0.21 * across, ahead = V(1, 0, 0).applyMatrix4(rot(mC));
      sh.addScaledVector(ahead, 0.06 * across);
      const far = wrist.clone().sub(sh), d0 = far.length(); sh.addScaledVector(far.divideScalar(d0), Math.min(0.08, Math.max(0, d0 - straight * 0.557)));
      const hint = pos((S === 'L' ? P.foreL : P.foreR).matrix).lerp(sh.clone().addScaledVector(ahead, 0.6).add(V(0, -0.15, 0)), across);
      const arm = reach('sh' + S, 'el' + S, 'ha' + S, sh, wrist, hint, V(0, 0, -1), straight);
      // the forearm turns with the hand, so the wrist does not wring
      const roll = M().makeRotationFromQuaternion(Q().setFromUnitVectors(arm.r2.clone().applyMatrix4(DW), arm.d2)).multiply(DW);
      // the upper arm mostly swings from where the chest carries it: turning it all the way to the elbow would wring the sleeve
      const carried = M().makeRotationFromQuaternion(Q().setFromUnitVectors(arm.r1.clone().applyMatrix4(DC), arm.d1)).multiply(DC);
      put('sh' + S, sh, slerp(carried, arm.D1, 0.35), arm.k, arm.r1); put('el' + S, arm.e, slerp(arm.D2, roll, 0.7), arm.k, arm.r2); put('ha' + S, wrist, DW);
      // legs: to where the golfer's feet are
      const foot = S === 'L' ? P.footL : P.footR, FR = rot(foot.matrix).multiply(C), ankle = pos(foot.matrix); ankle.y += at['ft' + S].y - 0.09;
      const hip = at['th' + S].clone().sub(at.hips).applyMatrix4(DP).add(pHips);
      const leg = reach('th' + S, 'kn' + S, 'ft' + S, hip, ankle, pos((S === 'L' ? P.shinL : P.shinR).matrix), V(0, 0, 1));
      put('th' + S, hip, leg.D1, leg.k, leg.r1); put('kn' + S, leg.e, leg.D2, leg.k, leg.r2); put('ft' + S, ankle, FR);
    }
    hide();
  }
  // the golfer's own pieces that the person takes the place of (the Locker's legs and elbows too)
  const OWN = () => [P.pelvis, P.chest, P.head, P.thighL, P.thighR, P.shinL, P.shinR, P.footL, P.footR, P.armL, P.armR, P.foreL, P.foreR, P.sleeveUL, P.sleeveUR, P.sleeveFL, P.sleeveFR, P.fistL, P.fistR, KX.hairTop, KX.poloCollar, ...Object.values(KX.tops)];
  let own = null; const LIMBS = [P.pelvis, P.thighL, P.thighR, P.shinL, P.shinR, P.armL, P.armR, P.foreL, P.foreR, P.sleeveUL, P.sleeveUR, P.sleeveFL, P.sleeveFR];
  function hide() { for (const m of own) m.layers.set(1); for (const [m, src] of KX.FOL) if (LIMBS.includes(src)) m.layers.set(1); }

  const pose0 = golfer.userData.pose, last = [0, 'iron'];
  golfer.userData.pose = (a, kind) => { last[0] = a; last[1] = kind; pose0(a, kind); follow(true); };

  function build() {
    const body = RP.body.golf, tone = RP.head[HEAD].info.tone;
    rig = RP.human({ body: 'golf', head: HEAD, h: 1.8, skin: '#' + tone.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), a: '#ffffff', b: '#ffffff', fingers: true, low: ctx.low(), rim: 0.5 });
    at = body.at; own = OWN();
    // heights on the resting figure: where the golfer's chest piece starts (the waist), the knees, the ankles, the hips
    U.gpY.value.set(at.shL.y - 0.392, at.knL.y, at.ftL.y, at.thL.y + 0.012);
    U.gpKnee.value.copy(body.made.knL); U.gpAnkle.value.copy(body.made.ftL);
    for (const name in rig.B) { const b = rig.B[name]; up[name] = b.parent && b.parent.isBone ? b.parent.name : null; if (!/^[timrp][123]/.test(name) && !/^to/.test(name)) b.matrixAutoUpdate = false; }
    patch(rig.mesh.material);
    const draw = rig.mesh.onBeforeRender; rig.mesh.onBeforeRender = (...q) => { draw(...q); sync(); };
    rig.shadow(false); rig.mesh.frustumCulled = false; golfer.add(rig.g);
    hands = { L: close('L'), R: close('R') };
    // its shadow on the ground, with the rest of the golfer's (updateGolferShadow in index.html): the same bones, flattened
    shadow = new T.SkinnedMesh(rig.mesh.geometry, shadowMat); shadow.bindMode = 'detached'; shadow.bind(rig.mesh.skeleton, M()); shadow.matrixAutoUpdate = false; shadow.frustumCulled = false; shadow.renderOrder = 2;
    shadow.userData.src = golfer; shadow.userData.skinned = true; shadow.onBeforeRender = () => rig.mesh.onBeforeShadow(); scene.add(shadow); shadows.push(shadow);      // (the lightest mesh, no hair)
    golfer.userData.real = rig; if (near && rig.sharpen) rig.sharpen();
    golfer.userData.pose(last[0], last[1]);
  }
  // The Wardrobe and the Locker look at him close up, so they ask for the full-size pictures of his face. On the course he is too small for them
  let near = false; golfer.userData.close = () => { near = true; if (rig && rig.sharpen) rig.sharpen(); };
  const lite = ctx.low();
  const loading = RP.load({ bodies: ['golf'], heads: [HEAD], small: lite ? true : 'heads' }).then(build).catch((e) => console.warn('Golf Tour: the golfer is the drawn one (' + e.message + ')'));
  return {
    loading,
    // a slow breath while he stands over the ball (the hands and the club do not move)
    frame(time, still) { const v = still ? Math.sin(time * 1.5) : 0; if (rig && v !== breath) { breath = v; follow(false); } }
  };
};
})();
