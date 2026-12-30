/*
 * Dark Splash's swimmers as the site's photo-real people (../peoplekit: Microsoft Rocketbox avatars, MIT). figures.js asks for
 * one here once the files have come; until then, and if they never do, its own code-made swimmer is used.
 *
 *   const R = DarkReal(THREE, MK)     R.load(small)  R.ready  R.loading()  R.textures(colour)   (that swimmer's pictures; no colour: everyone's)
 *   R.human(o, colour, plain)         o: the MK.human options figures.js and locker.js made (top, bottom, legs, socks, shoes,
 *                                     hair, extra, mat). A rig like MK.human's, its one mesh shaded by o.mat (the game's `wet`).
 *
 * The body is one bare swimmer. His wetsuit, and an outfit's shirt, shorts, socks and cap, are painted on him by where a point
 * is on the figure as modelled (arms out at a slant); gloss, lamps, rim and the team colour are `wet`'s own. Goggles, hats,
 * shoes and the loose cloth are still made in code around the old code-made figure and then moved onto this body (retarget).
 * Looks only: nothing here moves anyone or makes a noise.
 */
window.DarkReal = function (THREE, MK) {
  'use strict';
  const clamp = MK.clamp, lerp = MK.lerp, sm = MK.smooth, H = 1.74, S = H / 1.8;
  const RP = window.RealPeople, R = { ready: false };
  // each player colour has its own face, and the skin that goes with it
  const FACES = { '#e8604c': ['blond', '#e3b797'], '#3b8fd1': ['sleek', '#8a5636'], '#f2c14e': ['goatee', '#d59f78'], '#7a5cff': ['stubble', '#e3b797'],
    '#35cf8b': ['quiff', '#a06a44'], '#ff8fb1': ['crop', '#c98f6a'], '#f08a1c': ['short', '#c98f6a'], '#5ec8ff': ['fair', '#d59f78'] };
  const faceOf = (colour) => FACES[String(colour).toLowerCase()] || ['stubble', '#d59f78'];
  const HEADS = ['blond', 'goatee', 'stubble', 'sleek', 'quiff', 'crop', 'fair', 'short'];
  let failed = false, asked = null;
  R.load = (small) => {
    if (asked) return asked;
    if (!RP) { failed = true; return (asked = Promise.resolve(false)); }
    const late = setTimeout(() => { failed = true; }, 12000);
    return (asked = RP.load({ bodies: ['swim'], heads: HEADS, small }).then(() => {
      // this game writes colours straight to the screen, so the pictures are read as they are too
      for (const t of R.textures()) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
      clearTimeout(late); failed = false; return (R.ready = true);
    }).catch((e) => { failed = true; console.warn('the photo-real swimmers did not load, so the built ones are used', e); return false; }));
  };
  R.loading = () => !!asked && !R.ready && !failed;
  R.textures = (colour) => { const L = [], own = colour && faceOf(colour)[0]; for (const k of own ? [own] : HEADS) { const h = RP && RP.head[k]; if (h) L.push(h.map, h.nrm); } const b = RP && RP.body.swim; if (b) L.push(b.map, b.nrm); return L.filter(Boolean); };

  // ---------------------------------------------------------------- from the code-made figure to this body
  // Where the old figure's joints are (metres): MK.human's own numbers with a swimmer's build. Gear is made round these.
  const OJ = (() => { const J = { hip: 0.525, hipX: 0.05, knee: 0.283, ankle: 0.045, waist: 0.60, chest: 0.69, neck: 0.85, headJ: 0.885, sh: 0.796, shX: 0.1005 * 1.03, elbow: 0.637, wrist: 0.488, head: 0.934 + 0.045 * 0.13 }; for (const k in J) J[k] *= H; J.headK = 1.13; J.real = 1; return J; })();
  // rows of [old height, new height, old middle out from the centre, new one, widening, old middle front to back, new one, deepening]
  const TRUNK = [[0.91, 0.87, 0, 0, 0.99, -0.005, 0.006, 1.07], [1.044, 1.0, 0, 0, 1.06, 0.006, 0.026, 1.18], [1.14, 1.11, 0, 0, 0.90, 0.008, 0.027, 1.07], [1.244, 1.23, 0, 0, 0.88, 0.011, 0.015, 1.05], [1.33, 1.32, 0, 0, 0.93, 0.003, 0.007, 1.06], [1.395, 1.39, 0, 0, 1.05, -0.005, -0.002, 1.04], [1.48, 1.47, 0, 0, 1.03, 0, -0.012, 1.12]];
  const ARM = [[0.78, 0.775, 0.180, 0.190, 1.0, 0, -0.022, 1.0], [0.849, 0.843, 0.180, 0.198, 1.05, 0, -0.028, 1.1], [1.0, 0.985, 0.180, 0.197, 0.82, 0, -0.028, 0.85], [1.15, 1.13, 0.180, 0.190, 0.80, 0, -0.022, 0.85], [1.385, 1.381, 0.180, 0.200, 0.95, 0, -0.020, 0.95]];
  const LEG = [[0, 0, 0.087, 0.090, 1.1, 0, 0.035, 1.12], [0.078, 0.097, 0.087, 0.086, 1.05, 0, 0.004, 1.15], [0.367, 0.36, 0.087, 0.085, 0.98, -0.005, -0.012, 1.0], [0.492, 0.48, 0.087, 0.084, 0.98, 0, 0.004, 1.0], [0.60, 0.57, 0.087, 0.078, 0.87, 0.003, 0.008, 0.90], [0.861, 0.82, 0.087, 0.080, 0.84, -0.004, 0.016, 0.88], [0.93, 0.88, 0.087, 0.082, 0.95, -0.004, 0.012, 0.98]];
  const CHAIN = { hips: TRUNK, spine: TRUNK, chest: TRUNK, neck: TRUNK, shL: ARM, elL: ARM, haL: ARM, shR: ARM, elR: ARM, haR: ARM, thL: LEG, knL: LEG, ftL: LEG, thR: LEG, knR: LEG, ftR: LEG };
  function row(L, y) { let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; const a = L[i], b = L[i + 1], t = (y - a[0]) / (b[0] - a[0]); return a.map((v, k) => (k < 2 ? v + (b[k] - v) * t : lerp(v, b[k], clamp(t, 0, 1)))); }
  const Y0 = OJ.head, EYE = 0.0089;      // (the old eyes: so far above the middle of the old head)
  // how much further out from the trunk the gear has to stand at [new height], behind and in front, so it isn't buried in this body
  const BACKOUT = [[0.9, 0.003], [1.0, 0.007], [1.09, 0], [1.18, 0], [1.23, 0.012], [1.31, 0.012], [1.39, 0.012], [1.47, 0.008]], FRONTOUT = [[1.0, 0.002], [1.09, 0.009], [1.14, 0.008], [1.2, 0.002], [1.31, 0.002], [1.37, 0.018], [1.43, 0.026], [1.5, 0.014]];
  const curve = (L, y) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; return lerp(L[i][1], L[i + 1][1], clamp((y - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1)); };
  function move(name, x, y, z, eyeY, puff, back) {
    if (name === 'head') return [x * 1.1, y - (Y0 + EYE) + eyeY, 0.029 + z * (z < -0.02 ? back : 1.01)];
    const q = row(CHAIN[name], y), s = name.endsWith('L') ? 1 : name.endsWith('R') ? -1 : x < 0 ? -1 : 1;
    let nz = q[6] + (z - q[5]) * q[7];
    if (CHAIN[name] === TRUNK) { const d = z - q[5]; nz += (d < 0 ? -(curve(BACKOUT, q[1]) + puff[0]) : curve(FRONTOUT, q[1]) + puff[0]) * clamp(Math.abs(d) / 0.04, 0, 1);
      if (puff[2] && y < 1.16) { const k = 1 - 0.14 * sm(1.16, 1.10, y) + 0.04 * sm(1.02, 0.90, y); return [s * (s * x - q[2]) * q[4] * k, q[1], q[6] + (nz - q[6]) * k]; }      // (a jacket's hem hangs straight down from the chest, not out over the hips)
    }
    else if (CHAIN[name] === LEG && q[1] > 0.45) nz += (z < q[5] ? -1 : 1) * puff[1] * clamp(Math.abs(z - q[5]) / 0.03, 0, 1);
    let out = s * x - q[2]; if (puff[1] && CHAIN[name] === LEG && out > 0) out -= 0.006 * sm(0.62, 0.42, y) * sm(0.12, 0.28, y);      // (the stripe down trousers lies on them)
    return [s * (q[3] + out * q[4]), q[1], nz];
  }
  function retarget(g, eyeY, puff, back) {
    const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    for (let i = 0; i < P.count; i++) {
      let x = 0, y = 0, z = 0, sum = 0;
      for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w <= 0) continue; const p = move(MK.bones[I.getComponent(i, k)], P.getX(i), P.getY(i), P.getZ(i), eyeY, puff, back); x += p[0] * w; y += p[1] * w; z += p[2] * w; sum += w; }
      P.setXYZ(i, x / sum, y / sum, z / sum);
    }
  }
  // a shoe round the old foot (MK.human's sole and upper)
  function shoes(add, o) {
    const so = 0.012, fk = 1.05, zb = -0.036 * fk, zf = 0.112 * fk, hi = o.high || 0.5;
    for (const sg of [1, -1]) {
      const lx = sg * 0.05, sx = sg * 0.004, ft = sg > 0 ? 'ftL' : 'ftR';
      const sole = [{ z: zb - 0.003, x: lx, y: so * 0.6, w: 0.019 * fk, f: so * 0.6, n: 3 }, { z: zb + 0.016, x: lx, y: so * 0.6, w: 0.0245 * fk, f: so * 0.6, n: 4 }, { z: 0.03, x: lx, y: so * 0.6, w: 0.0245 * fk, f: so * 0.6, n: 4 }, { z: 0.07 * fk, x: lx + sx, y: so * 0.6, w: 0.030 * fk, f: so * 0.6, n: 4 }, { z: zf - 0.008, x: lx + sx, y: so * 0.65, w: 0.026 * fk, f: so * 0.6, n: 3.4 }, { z: zf + 0.008, x: lx, y: so * 0.9, w: 0.012 * fk, f: so * 0.5, n: 3 }];
      const up = [{ z: zb, x: lx, y: 0.022, w: 0.018 * fk, f: 0.026 + 0.022 * hi, b: 0.015, n: 2.6 }, { z: zb + 0.016, x: lx, y: 0.022, w: 0.0240 * fk, f: 0.040 + 0.022 * hi, b: 0.016, n: 2.6 }, { z: 0.012, x: lx, y: 0.022, w: 0.0245 * fk, f: 0.040 + 0.020 * hi, b: 0.016, n: 2.5 }, { z: 0.034, x: lx, y: 0.020, w: 0.0245 * fk, f: 0.033, b: 0.014, n: 2.3 }, { z: 0.062 * fk, x: lx + sx, y: 0.019, w: 0.0285 * fk, f: 0.022, b: 0.012, n: 2.4 }, { z: zf - 0.012, x: lx + sx, y: 0.018, w: 0.0240 * fk, f: 0.015, b: 0.010, n: 2.4 }, { z: zf + 0.006, x: lx, y: 0.016, w: 0.0110 * fk, f: 0.008, b: 0.006, n: 2.4 }];
      for (const [L, c, r] of [[sole, o.sole || '#ffffff', 0.7], [up, o.c || '#f2f2f0', 0.55]]) { const g = MK.paint(MK.loft(L, { axis: 'z', seg: 10, sub: 1 }), c, { r }); g.translate(-lx, 0, 0); g.scale(H * 0.92, H * 0.9, H * 0.9); g.translate(lx * H, 0, 0); add(g, ft); }
    }
  }

  // ---------------------------------------------------------------- the paint
  const rgb = (c) => { if (c == null) return new THREE.Vector4(0, 0, 0, -1); const q = MK.rgb(c), r = q[0], g = q[1], b = q[2], v = Math.max(r, b);
    if (v > 0.02 && g < v * 0.5 && Math.abs(r - b) < v * 0.35) { const k = clamp(1 - g / v * 2, 0, 1); return new THREE.Vector4(v, lerp(g, v, k), v, k); }      // the pink that stands for the player's colour
    return new THREE.Vector4(r, g, b, 0); };
  // where the swim cap ends, round the head (h: from the head joint, as modelled): low at the nape, high on the forehead, up and over the ears
  const CAP = 'float capLine(vec3 h) { float ear = smoothstep(0.062, 0.074, abs(h.x)) * (1.0 - smoothstep(0.024, 0.048, abs(h.z - 0.002))); return mix(mix(0.048, 0.150, smoothstep(-0.07, 0.085, h.z)), 0.136, ear); }\n';
  const FACE = RP ? RP.face : { vpars: '', vmain: '', vend: '', fpars: '' };      // (what makes a face live: ../peoplekit/people.js)
  const VERT_PRE = FACE.vpars + 'attribute vec4 aPart, aMat; attribute vec3 aTint, aSurf; attribute float aGlow; uniform vec3 uHeadP, uPuff; uniform float uCapOn, uCapPuff; varying vec4 vMat; varying float vPart; varying vec3 vRest, vTint, vGear;\n' +
    CAP;
  const VERT = `#include <begin_vertex>
    vMat = aMat; vPart = aPart.x; vRest = position; vTint = aTint; vGear = vec3(aSurf.x, aSurf.y, aGlow);
    if (aPart.x > 50.0 && aPart.x < 150.0 && uCapOn > 0.5) { vec3 h = position - uHeadP; transformed += normal * uCapPuff * smoothstep(-0.008, 0.006, h.y - capLine(h)); }
    if (aPart.x < 50.0) { float leg = (1.0 - smoothstep(0.88, 0.98, position.y)) * step(0.09, position.y) * step(abs(position.x), 0.25) * (2.1 - 1.1 * smoothstep(0.36, 0.56, position.y)), body = smoothstep(0.9, 1.0, position.y) * (1.0 - smoothstep(1.27, 1.34, position.y) * (1.0 - smoothstep(0.17, 0.22, abs(position.x)))) * (1.0 - smoothstep(0.5, 0.56, abs(position.x)));      // (not by the neck: the throat is a piece of its own and a gap would open round it)
      transformed += normal * (uPuff.x * body + uPuff.y * leg); }` + FACE.vmain;
  const FRAG_PRE = FACE.fpars + `uniform float uNeck, uAcross; uniform sampler2D uBodyC, uBodyN, uHeadC, uHeadN; uniform vec3 uSkinB, uSkinH, uFlat, uSh, uEl, uHa, uHeadP; uniform float uRefB;
    uniform vec4 uTop, uSide, uSleeve, uCuff, uHem, uArm, uPants, uLegL, uLegR, uSock, uGlove, uCapC; uniform vec4 uCut, uCut2; uniform float uCapOn, uPlain;
    varying vec4 vMat; varying float vPart; varying vec3 vRest, vTint, vGear;
    vec3 rpN = vec3(0.5, 0.5, 0.0), dsS = vec3(0.6, 0.0, 0.0); float dsSkin = 0.0;
    ${CAP}    float dsLum(vec3 c) { return dot(c, vec3(0.3333)); }\n`;
  // uCut: how far down the arm the sleeve ends (0 shoulder, 1 wrist), how far down the leg the pants end (m), the top of the socks,
  // the bottom of the shirt. uCut2: below this the feet are in shoes, below this the legs' own colour, a cuff, the neck line.
  const MAP = `
    vec2 rdx = dFdx(vMapUv), rdy = dFdy(vMapUv);
    if (vPart > 230.0) { diffuseColor.rgb = vTint; dsS = vGear; }
    else {
      vec4 rc, rn; if (vPart < 50.0) { rc = textureGrad(uBodyC, vMapUv, rdx, rdy); rn = textureGrad(uBodyN, vMapUv, rdx, rdy); } else { rc = textureGrad(uHeadC, vMapUv, rdx, rdy); rn = textureGrad(uHeadN, vMapUv, rdx, rdy); }
      vec3 p = vRest;
      if (vPart < 50.0 && (p.y < uCut2.x || (p.y > 1.535 && p.z > 0.02))) discard;      // (feet inside shoes; and in front the head's own neck covers the top of the body's)
      rpN = mix(rn.xyz, vec3(0.5, 0.5, 0.0), vMat.y);
      vec3 skin = mix(rc.rgb, uFlat, vMat.y) * mix(vec3(1.0), vPart < 50.0 ? uSkinB : uSkinH, vMat.x);
      if (vPart > 50.0 && vPart < 150.0) {      // the eyes, the mouth, the lids, and the neck run into one colour with the body's
        if (vMat.z > 0.5) { skin = pow(rpEyeball(), vec3(0.4545)); rpN = vec3(0.5, 0.5, 0.0); }
        else if (rpMouth(vMapUv, vRest.y - uNeck, uAcross) > 0.5) skin *= 0.45;
        else { float foot = 1.0 - smoothstep(0.004, 0.055, vRest.y - uNeck), ld = smoothstep(0.12, 0.45, vLidOn); skin = mix(skin * mix(1.0, rc.a, 0.6 * (1.0 - foot)), uFlat * uSkinH * 0.92, ld * 0.95); rpN.xy = mix(rpN.xy, vec2(0.5), ld);      // (a head's alpha: how much sky each point sees)
          skin = mix(skin, uFlat * uSkinH, foot); rpN.xy = mix(rpN.xy, vec2(0.5), foot); }
      }
      vec3 col = skin; dsS = vec3(mix(0.56, 0.2, vMat.z), 0.0, 0.0);
      if (vMat.x > 0.5) {      // skin close up: pores, water lying unevenly on it, and the oily parts of the face the shiniest
        vec4 po = rpMicro(vMapUv * (vPart > 50.0 ? 18.0 : 24.0), 0.0); dsSkin = vMat.x; rpFine = po.w; if (vPart > 50.0 && vPart < 150.0) rpFace(vec3(abs(p.x), vBall.yz * 0.02), rc.rgb / max(uFlat, vec3(0.02)), 1.0);
        rpN.xy += po.xy * 0.17; col *= 1.0 - 0.12 * po.z; dsS.x = clamp(0.64 + 0.16 * po.w - 0.14 * rpOily, 0.2, 0.95);
      }
      vec4 cloth = vec4(0.0); float on = 0.0, rough = 0.6, glow = 0.0;
      if (vPart < 150.0) {
        vec3 q = vec3(abs(p.x), p.yz), ab = uEl - uSh, fc = uHa - uEl;
        float t1 = clamp(dot(q - uSh, ab) / dot(ab, ab), 0.0, 1.0), t2 = clamp(dot(q - uEl, fc) / dot(fc, fc), 0.0, 1.6);
        float d1 = distance(q, uSh + ab * t1), d2 = distance(q, uEl + fc * t2), la = length(ab), lf = length(fc);
        float t = (dot(q - uEl, fc) > 0.0 && d2 <= d1 + 0.005 ? la + lf * t2 : dot(q - uSh, ab) / la) / (la + lf);
        float arm = step(uSh.x - 0.005, q.x) * step(min(d1, d2 + step(1.0, t2) * -0.06), 0.11) * step(0.8, p.y);
        if (arm > 0.5) {
          if (t < uCut.x) { cloth = t > uCut.x - 0.055 && uCuff.w > -0.5 ? uCuff : uSleeve; on = 1.0; }
          else if (uGlove.w > -0.5 && t > 0.96) { cloth = uGlove; on = 1.0; }
          else if (uArm.w > -0.5 && t < 0.96) { cloth = uArm; on = 1.0; }
        } else if (p.y > uCut.w) {
          float neck = mix(uCut2.w + 0.042, uCut2.w - 0.008, smoothstep(-0.045, 0.045, p.z));      // higher behind, over where head and body meet
          if (p.y < neck && !(uCut.x < 0.0 && p.y > 1.4 && q.x > 0.125)) { cloth = p.y > neck - 0.045 || (q.x > 0.112 && p.y > 0.98 && p.y < 1.34 && abs(p.z - 0.012) < 0.05) ? uSide : uTop; on = 1.0; }
        } else {
          vec4 lg = p.x > 0.0 ? uLegL : uLegR;
          if (p.y < uCut2.y && lg.w > -0.5 && p.y > 0.128) { cloth = lg; on = 1.0; }
          else if (p.y > uCut.y) { cloth = uHem.w > -0.5 && p.y < uCut.y + 0.022 ? uHem : uPants; on = 1.0; }
          if (p.y < uCut.z && uSock.w > -0.5) { cloth = uSock; on = 1.0; rough = 0.9; }
        }
        if (uPlain > 0.5 && on > 0.5) {      // the pale strips, so a teammate shows at the edge of the light, and the belt
          if ((arm < 0.5 && abs(p.y - 1.295) < 0.014) || (arm > 0.5 && abs(t - 0.335) < 0.028)) { cloth = vec4(0.81, 0.85, 0.81, 0.0); rough = 0.45; }
          if (arm < 0.5 && abs(p.y - 0.968) < 0.016) { cloth = vec4(0.06, 0.08, 0.082, 0.0); rough = 0.7; }
        }
      }
      if (on > 0.5) {      // cloth takes the shape of the body under it: the light and shade of the skin, evened out
        float sh = rc.a > 0.35 && vPart < 50.0 ? dsLum(rc.rgb) / 0.808 : dsLum(rc.rgb) / (vPart < 50.0 ? uRefB : max(dsLum(uFlat), 0.05));
        if (vPart > 50.0) { sh = 1.0; rpN.xy = vec2(0.5); }      // (the throat is drawn from the head's picture, whose shading is not the body's)
        col = cloth.rgb * mix(1.0, clamp(sh, 0.55, 1.2), 0.45); dsSkin = 0.0;
        vec4 wv = rpWeave(vMapUv, rough > 0.8 ? 3.0 : 1.0, rough > 0.8 ? 26.0 : 52.0, 0.3); col *= 1.0 - 0.26 * wv.z;      // the knit of the suit: matt, with the wet caught in it here and there
        dsS = vec3(clamp(rough + 0.18 + 0.12 * wv.w, 0.0, 0.96), cloth.w, glow); rpN.xy = mix(rpN.xy, vec2(0.5), 0.35) + wv.xy * 0.26;
      }
      if (vPart > 50.0 && vPart < 150.0 && uCapOn > 0.5) { vec3 h = p - uHeadP; float e = h.y - capLine(h);
        if (e > 0.0) { col = uCapC.rgb * (0.8 + 0.2 * smoothstep(0.002, 0.012, e)); dsS = vec3(0.4, uCapC.w, 0.0); rpN.xy = vec2(0.5); } }
      diffuseColor.rgb = col;
    }
`;
  let NMAP = null, white = null;

  R.human = function (o, colour, plain) {
    const body = RP.body.swim, [hk, skinHex] = faceOf(colour), head = RP.head[hk], A = body.at;
    const eyeY = (A.head.y + head.info.eyes[1]) * S;
    const top = o.top || {}, bot = o.bottom || {}, tank = top.kind === 'tank';
    const tucked = top.tuck == null ? tank || bot.kind === 'shorts' : top.tuck, loose = !plain && !tucked;
    const wide = !plain && bot.kind === 'pants', puff = [loose ? (wide ? 0.015 : 0.008) : 0, wide ? 0.016 : 0, wide && loose ? 1 : 0];      // loose cloth stands off the body: shirt, trousers; and whether there is a jacket over the trousers
    // every head has its own back: the goggle strap and whatever else is worn behind has to stand clear of it
    let far = 0; const hp = head.geo.Head.attributes.position;
    for (let i = 0; i < hp.count; i++) if (Math.abs(hp.getY(i) * S - eyeY) < 0.035) far = Math.min(far, hp.getZ(i) * S);
    const back = clamp((0.029 - (far - 0.025)) / 0.105, 1.02, 1.36);
    // ---- the gear: made round the old figure by figures.js and locker.js, then moved onto this body
    const gear = [], glow = [], put = (g, bone) => { MK.bind(g, typeof bone === 'string' ? MK.bones.indexOf(bone) : bone); gear.push(g); return g; };
    if (o.extra) o.extra(put, OJ);
    const shod = !plain && o.shoes && !o.shoes.none; if (shod) shoes(put, o.shoes);
    for (const g of gear) {
      retarget(g, eyeY, puff, back);
      const s = g.attributes.surf, c = g.attributes.color;
      if (s && c) for (let i = 0; i < c.count; i++) { const v = rgb([c.getX(i), c.getY(i), c.getZ(i)]); if (v.w > 0) { c.setXYZ(i, v.x, v.y, v.z); s.setY(i, v.w); s.setX(i, Math.min(s.getX(i), 0.62)); } }
      for (let i = 0; i < g.attributes.position.count; i++) glow.push(s ? s.getZ(i) : 0);
    }
    const extra = gear.length ? (add) => { for (const g of gear) { const I = g.attributes.skinIndex, W = g.attributes.skinWeight; let i = 0; add(g, () => { const w = []; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0) w.push(I.getComponent(i, k), W.getComponent(i, k)); i++; return w; }); } } : null;
    const rig = RP.human({ body: 'swim', head: hk, h: H, skin: skinHex, extra, oneMesh: true });
    const geo = rig.mesh.geometry, n = geo.attributes.position.count, aGlow = new Float32Array(n);
    aGlow.set(glow, n - glow.length); geo.setAttribute('aGlow', new THREE.BufferAttribute(aGlow, 1));
    // ---- how he is painted
    const made = body.made, info = head.info;
    const tone = (t) => t.map((v) => v / 255), sk = MK.rgb(skinHex), ht = tone(info.tone), bt = tone(body.info.tone);
    const tint = sk.map((c, i) => 1 + (clamp(c / ht[i], 0.35, 1.5) - 1) * 0.8), V3 = (a) => ({ value: new THREE.Vector3(...a) }), val = (v) => ({ value: v });
    const long = top.kind === 'long', sleeves = long ? 0.95 : tank ? -1 : 0.34;
    const pantsEnd = bot.kind === 'shorts' ? A.hips.y - (bot.len || 0.175) * H * 0.95 : wide ? 0 : 0.13;
    const legs = o.legs || [], sock = o.socks, ankle = A.ftL.y, ink = typeof top.paint === 'function';
    const bald = !!o.hair && o.hair.style === 'bald', capped = bald || (!!o.hair && o.hair.style === 'cap');
    const uni = {
      uBodyC: val(body.map), uBodyN: val(body.nrm), uHeadC: val(head.map), uHeadN: val(head.nrm), uSkinH: V3(tint), uSkinB: V3(tint.map((t, i) => t * ht[i] / bt[i])), uFlat: V3(tone(info.throat || info.tone)), uRefB: val((bt[0] + bt[1] + bt[2]) / 3),
      uSh: val(made.shL.clone()), uEl: val(made.elL.clone()), uHa: val(made.haL.clone()), uHeadP: val(made.head.clone()), uPuff: V3(puff),
      uTop: val(rgb(ink ? '#ff00ff' : top.paint || top.c)), uSide: val(rgb(ink ? '#1b2425' : top.paint || top.c)), uSleeve: val(rgb(top.sleeve || top.c)), uCuff: val(rgb(top.cuff)),
      uArm: val(rgb(o.sleeve && o.sleeve[0])), uHem: val(rgb(bot.kind === 'shorts' ? bot.trim : null)), uPants: val(rgb(bot.c)), uLegL: val(rgb(legs[0])), uLegR: val(rgb(legs[1])), uSock: val(rgb(sock && sock.c)), uGlove: val(rgb(o.gloves)), uCapC: val(rgb(bald ? '#ff00ff' : o.hair && o.hair.color)), uCapPuff: val(bald ? -0.004 : 0.006),
      uCut: val(new THREE.Vector4(sleeves, pantsEnd, sock && bot.kind !== 'pants' ? ankle + (A.knL.y - ankle) * (sock.h == null ? 0.35 : sock.h) : 0, tucked ? 0.975 : 0.89)),
      uCut2: val(new THREE.Vector4(shod ? ankle + 0.012 : -1, 0.70, 0, 1.51)), uCapOn: val(capped ? 1 : 0), uPlain: val(plain ? 1 : 0)
    };
    // ---- the game's own `wet` material, with the body's and head's pictures and the paint put into it
    const m = o.mat, wet = m.onBeforeCompile, key = m.customProgramCacheKey;
    if (!NMAP) NMAP = THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = vec3( rpN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) );');
    if (!white) { white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; }
    m.map = white; m.normalMap = body.nrm; m.vertexColors = false;
    m.onBeforeCompile = (sh) => {
      wet(sh); Object.assign(sh.uniforms, rig.u, uni);
      sh.vertexShader = VERT_PRE + sh.vertexShader.replace('#include <begin_vertex>', VERT)
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + FACE.vend)
        .replace('#include <fog_vertex>', '#include <fog_vertex>\n if (aPart.x > 150.0 && aPart.x < 230.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);');      // no hair: it would come through the cap
      sh.fragmentShader = FRAG_PRE + sh.fragmentShader.replace(/vSurf\./g, 'dsS.')
        // (light that goes into skin comes out past the edge of the shade, red the furthest)
        .replace('max(dot(n, d) * 0.85 + 0.15, 0.0)', 'max(dot(n, d) * mix(vec3(0.85), vec3(0.72, 0.84, 0.88), dsSkin) + mix(vec3(0.15), vec3(0.28, 0.16, 0.12), dsSkin), 0.0)')
        .replace('#include <map_fragment>', MAP).replace('#include <normal_fragment_maps>', NMAP)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n lnn = inverseTransformDirection(normal, viewMatrix);');
    };
    m.customProgramCacheKey = () => key() + 'R';
    const own = rig.mesh.material; rig.mesh.material = m; own.dispose();
    // the size of mesh that suits how big he is on the screen
    const before = rig.mesh.onBeforeRender, at = new THREE.Vector3();
    rig.mesh.onBeforeRender = (r, scene, cam) => { if (cam.isPerspectiveCamera) rig.size(H * r.domElement.clientHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(0.5, at.setFromMatrixPosition(rig.mesh.matrixWorld).distanceTo(cam.position)))); before(); };
    return rig;
  };
  return R;
};
