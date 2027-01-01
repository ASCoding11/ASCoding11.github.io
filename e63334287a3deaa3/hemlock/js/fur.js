/*
 * Starving Trials: the animals' skin and fur (fauna.js builds the animals out of parts; this file makes one coat of them).
 *
 * Skin: an animal is lofted in parts (a body, a neck, four legs, a skull, a muzzle, a tail) that push into one another.
 * Skin holds the same parts as distances and joins them with a soft minimum, so that every corner near a joint can be
 * moved out onto one smooth surface and take its normal from it: a shoulder runs into the chest with no crease.
 *
 * Fur: every corner says which way the hair lies there and how long it is (the `fur` attribute, in the bind pose, so the
 * coat stays put as the animal moves). Fur.skin(material) draws the hair's streaks and its light and dark on the skin
 * itself; Fur.coat(material, n) is the coat standing off it: the same corners drawn n times, each time a little further
 * out along the hair and with less of it left (shells), for the animals close to the camera. Only the drawing: hit boxes
 * know nothing of it.
 */
(function () {
  'use strict';
  const HK = window.HK, F = HK.Fur = { coatDist: 15 };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const Y3 = [0, 1, 0];

  // ------------------------------------------------------------------ one skin over the parts
  function Skin() { this.parts = []; this.runs = []; }
  // a tube (fauna.js's loft sections) or an ellipsoid. k: how far its joints with the parts before it are rounded off
  Skin.prototype.tube = function (secs, k) {
    const S = secs.map(s => {
      const A = norm(s.a), u0 = s.u || Y3, d = dot(u0, A), U = norm([u0[0] - A[0] * d, u0[1] - A[1] * d, u0[2] - A[2] * d]), L = cross(U, A);
      return [s.c[0], s.c[1], s.c[2], L[0], L[1], L[2], U[0], U[1], U[2], A[0], A[1], A[2], s.w, s.t, s.b, s.e || 2, s.p || 0];
    });
    let r = 0; const m = [0, 0, 0], a = S[0], b = S[S.length - 1];
    for (let i = 0; i < 3; i++) m[i] = (a[i] + b[i]) / 2;
    for (const s of S) r = Math.max(r, Math.hypot(s[0] - m[0], s[1] - m[1], s[2] - m[2]) + Math.max(s[12], s[13], s[14]));
    this.parts.push({ S, k, m, r, d: tubeD });
  };
  Skin.prototype.ball = function (c, ax, r, k) { this.parts.push({ c, ax, q: r, k, m: c, r: Math.max(r[0], r[1], r[2]), d: ballD }); };
  function ballD(P, x, y, z) {
    const c = P.c, a = P.ax, q = P.q, dx = x - c[0], dy = y - c[1], dz = z - c[2];
    const u = (a[0][0] * dx + a[0][1] * dy + a[0][2] * dz) / q[0], v = (a[1][0] * dx + a[1][1] * dy + a[1][2] * dz) / q[1], w = (a[2][0] * dx + a[2][1] * dy + a[2][2] * dz) / q[2];
    const l = Math.hypot(u, v, w), g = Math.hypot(u / q[0], v / q[1], w / q[2]);
    return g > 1e-6 ? l * (l - 1) / g : -Math.min(q[0], q[1], q[2]);
  }
  const T = new Float64Array(17);
  function tubeD(P, x, y, z) {
    const S = P.S, n = S.length;
    let bi = 0, bt = 0, bd = 1e9;
    for (let i = 0; i < n - 1; i++) {
      const a = S[i], b = S[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
      let t = ((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez || 1);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = x - a[0] - ex * t, qy = y - a[1] - ey * t, qz = z - a[2] - ez * t, d = qx * qx + qy * qy + qz * qz;
      if (d < bd - 1e-12) { bd = d; bi = i; bt = t; }
    }
    const a = S[bi], b = S[bi + 1];
    for (let j = 0; j < 17; j++) T[j] = a[j] + (b[j] - a[j]) * bt;
    const qx = x - T[0], qy = y - T[1], qz = z - T[2];
    const u = qx * T[3] + qy * T[4] + qz * T[5], v = qx * T[6] + qy * T[7] + qz * T[8], l = Math.hypot(u, v);
    const h = v >= 0 ? T[13] : T[14], w = T[12] * (v < 0 ? 1 - T[16] * Math.min(1, -v / h) : 1), e = T[15];
    let d = -Math.min(w, h);
    if (l > 1e-6) d = l * (1 - 1 / Math.pow(Math.pow(Math.abs(u) / w, e) + Math.pow(Math.abs(v) / h, e), 1 / e));
    if ((bi === 0 && bt === 0) || (bi === n - 2 && bt === 1)) { const o = qx * T[9] + qy * T[10] + qz * T[11]; d = Math.hypot(Math.max(d, 0), o) - (d < 0 ? 0 : 0); }
    return d;
  }
  Skin.prototype.d = function (x, y, z) {
    let d = 1e9;
    for (const P of this.parts) {
      const far = Math.hypot(x - P.m[0], y - P.m[1], z - P.m[2]) - P.r;
      if (far > d + P.k) continue;
      const q = P.d(P, x, y, z), k = P.k, h = Math.max(k - Math.abs(d - q), 0) / k;
      d = Math.min(d, q) - h * h * k * 0.25;
    }
    return d;
  };
  Skin.prototype.grad = function (x, y, z, o) {
    const e = 0.004, a = this.d(x + e, y - e, z - e), b = this.d(x - e, y - e, z + e), c = this.d(x - e, y + e, z - e), d = this.d(x + e, y + e, z + e);
    o[0] = a - b - c + d; o[1] = -a - b + c + d; o[2] = -a + b - c + d;
    const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l;
    return o;
  };
  // corners i0 to i1 belong to this skin; those further in than `deep` are inside the animal for good
  Skin.prototype.run = function (i0, i1, deep) { this.runs.push([i0, i1, deep]); };
  // moves them out onto it (those inside for good stay) and works out which way each faces
  Skin.prototype.fit = function (pos, nrm) {
    const g = [0, 0, 0];
    for (const [i0, i1, deep] of this.runs) for (let i = i0; i < i1; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const d0 = this.d(x, y, z);
      if (d0 < -deep) continue;
      this.grad(x, y, z, g);
      if (d0 < -5e-4) {
        const k = 1 - HK.smooth(deep * 0.6, deep, -d0);
        x -= g[0] * d0 * k; y -= g[1] * d0 * k; z -= g[2] * d0 * k;
        const d1 = Math.min(0, this.d(x, y, z));
        this.grad(x, y, z, g);
        x -= g[0] * d1 * k; y -= g[1] * d1 * k; z -= g[2] * d1 * k;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      nrm[i * 3] = g[0]; nrm[i * 3 + 1] = g[1]; nrm[i * 3 + 2] = g[2];
    }
  };
  F.Skin = Skin;

  // the hair lies in the skin: whatever of its direction points out of it is taken off
  F.comb = function (fur, nrm) {
    for (let i = 0; i < fur.length; i += 4) {
      const j = i / 4 * 3, a = nrm[j], b = nrm[j + 1], c = nrm[j + 2], d = fur[i] * a + fur[i + 1] * b + fur[i + 2] * c;
      const x = fur[i] - a * d, y = fur[i + 1] - b * d, z = fur[i + 2] - c * d, l = Math.hypot(x, y, z) || 1;
      fur[i] = x / l; fur[i + 1] = y / l; fur[i + 2] = z / l;
    }
  };
  // the coat of a finished animal: the triangles that have hair standing on them, once for each of n layers (outermost
  // first, so the inner ones are mostly hidden behind it before they are drawn)
  F.shells = function (g, n, min) {
    const src = g.index.array, L = g.attributes.fur.array, ix = [];
    for (let i = 0; i < src.length; i += 3) if (L[src[i] * 4 + 3] + L[src[i + 1] * 4 + 3] + L[src[i + 2] * 4 + 3] > min * 3) ix.push(src[i], src[i + 1], src[i + 2]);
    if (!ix.length) return null;
    const o = new THREE.InstancedBufferGeometry(), lay = new Float32Array(n);
    for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.attributes[k]);
    for (let i = 0; i < n; i++) lay[i] = (n - i) / n;
    o.setIndex(ix); o.setAttribute('lay', new THREE.InstancedBufferAttribute(lay, 1)); o.instanceCount = n;
    return o;
  };

  // ------------------------------------------------------------------ the shaders, on top of the people's (body.js)
  // hair: h, how tall the hair is just here (0 to 1), in locks and in single hairs drawn out along the way it lies
  const HAIR = [
    'varying vec4 vFur; varying float vLay;',
    'uniform vec2 uHair;',
    'vec4 hair(vec3 p, vec3 f) {',
    '  vec3 q = p - f * dot(p, f) * 0.86;',
    '  vec2 a = texture(uDirtN, q * uHair.x).rg, b = texture(uDirtN, q * uHair.x * 3.1 + 0.37).rg;',
    '  return vec4(a, b);',
    '}'].join('\n');
  function base(m, key, coat) {
    const under = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      under(sh);
      sh.uniforms.uHair = m.userData.hair; sh.uniforms.uSoft = HK.Flora.softU;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fur;\n' + (coat ? 'attribute float lay;\n' : '') + 'varying vec4 vFur; varying float vLay;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = fur; vLay = ' + (coat ? 'lay' : '0.0') + ';' + (coat ? [
          '',
          '{ float hl = fur.w * clamp((' + F.coatDist.toFixed(1) + ' - distance(skinMatrix0(position), cameraPosition)) * 0.25, 0.0, 1.0);',
          '  transformed += normal * hl * (0.62 * lay - 0.2 * lay * lay) + fur.xyz * hl * 0.85 * lay * lay; }'].join('\n') : ''));
      if (coat) sh.vertexShader = sh.vertexShader.replace('void main() {', 'vec3 skinMatrix0(vec3 p) { return ( bindMatrixInverse * ( ( skinWeight.x * getBoneMatrix( skinIndex.x ) + skinWeight.y * getBoneMatrix( skinIndex.y ) ) * bindMatrix * vec4( p, 1.0 ) ) ).xyz / max( 0.01, skinWeight.x + skinWeight.y ); }\nvoid main() {');
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + [
        // (hairs too fine to see any more fade into an even coat)
        'vec4 hr = hair(vBP, normalize(vFur.xyz + 1e-5)); float hFw = length(fwidth(vBP)) * uHair.x, hN = 1.0 - smoothstep(0.05, 0.2, hFw);',
        'float hH = mix(0.5, 0.42 * hr.x + 0.58 * hr.z, max(hN, 0.35)), hL = smoothstep(0.002, 0.012, vFur.w), hS = uHair.y;',
        coat ? [
          'float hCut = 0.12 + 0.86 * vLay, hW = max(fwidth(hH) * 1.2, 0.02);',
          'if (uSoft > 0.5) { diffuseColor.a = smoothstep(-hW, hW, hH - hCut); if (diffuseColor.a < 0.04) discard; } else if (hH < hCut) discard;',
          // darker at the roots, where little light gets in; paler toward the tips
          'diffuseColor.rgb *= (0.5 + 0.72 * vLay) * (0.8 + 0.4 * hr.w) * mix(1.0, 0.86 + 0.28 * hr.y, hS);'].join('\n')
          : 'diffuseColor.rgb *= mix(1.0, (0.72 + 0.52 * hH) * (0.88 + 0.24 * hr.y), hS * (0.45 + 0.55 * hL)); if (vFur.w > 0.0) diffuseColor.rgb *= 1.0 - 0.18 * hL;'].join('\n'))
        // each lock catches the light its own way
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vFur.w >= 0.0) normal = normalize(normal + (vec3(hr.y, hr.z, hr.w) - 0.5) * hS * ' + (coat ? '1.0' : '0.6') + ' * max(hN, 0.3));')
        .replace('#include <common>', '#include <common>\nuniform float uSoft;')
        .replace('void main() {', HAIR + '\nvoid main() {');
    };
    m.customProgramCacheKey = () => key;
    return m;
  }
  // hair: [how fine it is, how strongly it shows]
  F.skin = function (m, hair) { m.userData.hair = { value: new THREE.Vector2(hair[0], hair[1]) }; return base(m, 'hk-hair', false); };
  // the coat shares everything about its animal's skin: the colour, the flash when it is hit
  F.coat = function (skin, make) { const m = make(); m.color = skin.color; m.userData = skin.userData; m.side = THREE.FrontSide; m.alphaToCoverage = HK.Flora.softU.value > 0.5; return base(m, 'hk-coat', true); };
})();
