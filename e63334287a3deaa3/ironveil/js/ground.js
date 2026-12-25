/* WWII: Frontline: the wet ground. One flat plane. A mask painted on the CPU (512 x 512 over the level) says, per
   point: how low the ground is (hollows and wheel ruts fill with water), how much is mud instead of cobbles, how
   much is grass. The shader blends cobble, mud and grass by that mask and by the textures' own heights (mud sits in
   the gaps first), then derives every wet state from one water depth: damp, soaked, standing water. Standing water
   is a mirror: the scene is drawn a second time from below the ground (a planar reflection) and blurred by
   roughness. Rain rings spread on the puddles. The same mask answers "what am I standing on" for footsteps.
   A fourth value in the mask marks running water (a river, a ditch): always deep, its surface tilted by noise that
   slides with the current (the mission's `flow`, metres a second), murky under the reflection. */
(function () {
  'use strict';
  const MO = window.MO, G = MO.ground = {};
  const N = 512, SIZE = 200;
  G.size = SIZE;
  G.build = (paint, flow, sea) => {      // sea: past this z the world beyond the mask is open water, not fields (the coast of mission 6)
    const R = MO.R, data = G.data = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * SIZE - SIZE / 2, z = (j + 0.5) / N * SIZE - SIZE / 2, p = paint(x, z), o = (j * N + i) * 4;
      data[o] = MO.clamp(p[0], 0, 1) * 255; data[o + 1] = MO.clamp(p[1], 0, 1) * 255; data[o + 2] = MO.clamp(p[2], 0, 1) * 255; data[o + 3] = MO.clamp(p[3] || 0, 0, 1) * 255;      // optional fourth value: running water (a river, a ditch)
    }
    const mask = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); mask.magFilter = THREE.LinearFilter; mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
    const cob = MO.bake('cobble'), mud = MO.bake('mud'), grs = MO.bake('grass'), snw = MO.shared.uSnow.value > 0 ? MO.bake('snow') : null;
    // the mirrored pass only where there is something to mirror: a wet mood's puddles, a river, a ditch or the sea (December
    // 2026: a dry map saves a whole second drawing of the scene on Medium and High)
    const planar = R.Q.planar > 0 && (MO.shared.uWet.value > 0.25 || !!flow || sea !== undefined);
    const U = G.u = { tMask: { value: mask }, tMudA: { value: mud.map }, tMudO: { value: mud.orm }, tMudN: { value: mud.normal }, tGrassA: { value: grs.map },
      tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uGSize: { value: SIZE }, uTime: MO.shared.uTime, uPlanar: { value: planar ? 1 : 0 },
      uFlow: { value: new THREE.Vector2(flow ? flow[0] : 0, flow ? flow[1] : 0.6) }, uSea: { value: sea === undefined ? 1e5 : sea },      // the current, metres a second (x, z)
      tSnowA: { value: null }, tSnowB: { value: null }, uWindD: MO.shared.uWindD, tSnowT: { value: snw && snw.map }, tSnowN: { value: snw && snw.normal } };      // the snow field (G.snowField), the wind's heading, the snow's own texture (tex.js)
    const m = new THREE.MeshStandardMaterial({ map: cob.map, normalMap: cob.normal, roughnessMap: cob.orm, roughness: 1, metalness: 0 });
    MO.patchStd(m, { wet: 0, key: 'ground', own: true, uniforms: U,
      fpars: `uniform sampler2D tMask, tMudA, tMudO, tMudN, tGrassA, tRefl, tSnowA, tSnowB, tSnowT, tSnowN; uniform mat4 uReflM; uniform float uGSize, uTime, uPlanar; uniform vec2 uFlow, uWindD; uniform float uSea; vec3 gNts; float gPud, gSpec, gSnowG = 0.0;
        uniform vec4 uDryB[16]; uniform int uDryN;
        vec3 vnd(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);      // value noise and its slope
          float a = vh2(i), b = vh2(i + vec2(1.0, 0.0)), c = vh2(i + vec2(0.0, 1.0)), d = vh2(i + vec2(1.0, 1.0));
          return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx)); }
        float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        vec2 ripple(vec2 p, float t){ vec2 acc = vec2(0.0);
          for (int l = 0; l < 3; l++) { float sc = l == 0 ? 2.1 : (l == 1 ? 3.7 : 6.3); vec2 q = p * sc + float(l) * 13.1, c = floor(q), f = fract(q) - 0.5;
            float h = gh(c), ph = fract(t * (0.8 + 0.5 * h) + h * 7.0); vec2 o = (vec2(gh(c + 1.3), gh(c + 2.7)) - 0.5) * 0.5, d = f - o; float r = length(d);
            float ring = sin((r - ph * 0.42) * 44.0) * smoothstep(0.07, 0.0, abs(r - ph * 0.42)) * (1.0 - ph) * (1.0 - ph); acc += d / (r + 1e-4) * ring; }
          return acc; }`,
      fnormal: `{ vec2 g = vWP.xz; vec4 mk = texture2D(tMask, g / uGSize + 0.5);
        float edge = smoothstep(uGSize * 0.5, uGSize * 0.46, max(abs(g.x), abs(g.y))); mk = mix(g.y > uSea ? vec4(0.0, 1.0, 0.0, 1.0) : vec4(0.5, 0.0, 1.0, 0.0), mk, edge); float riv = smoothstep(0.3, 0.7, mk.a);
        // how wet comes from the mood (uWet, sky.js; December 2026: it was soaked on every map): as it dries the water draws
        // back into the deepest hollows, and what is dry is dusty. Under a roof (uDryB) it is dry whatever the weather
        float roofed = 0.0; if (uWet + uSnow > 0.001) for (int i = 0; i < 16; i++) { if (i >= uDryN) break; vec4 bb = uDryB[i]; if (g.x > bb.x && g.x < bb.z && g.y > bb.y && g.y < bb.w) roofed = 1.0; }
        float dist = length(vViewPosition); vec2 gdx = dFdx(g), gdy = dFdy(g);
        // ---- snow (a winter mood; rebuilt in the December 2026 second pass: it was a flat white sheet). Worked out first:
        // where it covers the ground entirely the ground under it is not worked out at all. The snow field (ground.js:
        // snowField) says how it has drifted, where it is trodden, rutted, dirty or melted; the shader adds the lie of it
        // (two scales of undulation), the ripples the wind drew across it, boot prints on the trodden ground, dead grass and
        // earth where it is blown thin, and bits of debris lying on it. Lit by the moon it is a cold grey-blue, not white.
        float sCov = 0.0, sR = 0.8, sWt = 0.0, sH = 0.0; vec3 sAlb = vec3(0.0); vec2 sG = vec2(0.0);
        if (uSnow > 0.0) { vec2 su = g / uGSize + 0.5; vec4 sa = texture2D(tSnowA, su), sb = texture2D(tSnowB, su);
          float drift = sa.r, pk = sa.g, ash = sa.b, rut = sa.a, sn = uSnow * (1.0 - roofed) * (1.0 - riv);
          vec3 d1 = vnd(g * 0.21 + 3.1), d2 = vnd(g * 0.67 + 8.3), ch = vnd(g * 2.6 + 1.7);
          vec4 sT = textureGrad(tSnowT, g / 3.0, gdx / 3.0, gdy / 3.0); vec3 sNt = textureGrad(tSnowN, g / 3.0, gdx / 3.0, gdy / 3.0).xyz * 2.0 - 1.0;      // its crust, clods, pits and grain
          sG = (sb.rg - 0.5) * 2.0 + d1.yz * 0.21 * 0.45 + d2.yz * 0.67 * 0.12;      // the slope: drifts and ruts (the field), the undulations
          vec2 wd = uWindD, wq = vec2(-wd.y, wd.x); float s = dot(g, wd), t = dot(g, wq);
          float ph = s * 2.4 + vn2(vec2(t * 0.45, s * 0.12)) * 3.0 + vn2(vec2(t * 1.7, s * 0.5)) * 0.7, fr = fract(ph);
          float amp = smoothstep(0.35, 0.7, vn2(g * 0.09 + 5.0)) * (1.0 - pk) * (1.0 - smoothstep(0.3, 0.9, drift)) * (1.0 - smoothstep(0.2, 0.55, fwidth(ph)));
          sG += wd * (fr < 0.78 ? 1.0 / 0.78 : -1.0 / 0.22) * 2.4 * 0.0045 * amp;      // ripples: a long gentle windward side and a short steep lee
          float thin = smoothstep(0.62, 0.86, vn2(g * 0.29 + 2.0) * 0.7 + vn2(g * 2.3) * 0.3) * (1.0 - smoothstep(0.08, 0.35, drift)) * (1.0 - 0.7 * pk) * (1.0 - smoothstep(0.1, 0.4, ash));
          float melt = smoothstep(0.8, 0.93, ash), ice = max(smoothstep(0.43, 0.37, mk.r) * (1.0 - riv), smoothstep(0.75, 0.95, rut) * 0.85) * (1.0 - melt);      // hollows where water lay, and the bottoms of the ruts, frozen over
          thin *= 1.0 - ice;
          sCov = sn * (1.0 - melt) * (1.0 - thin * smoothstep(0.35, 0.65, vn2(g * 7.0) * 0.6 + vn2(g * 23.0) * 0.4));      // broken up finely where it is thin
          // its colour: fresh powder a cold grey, a shade darker in the hollows; trodden, packed and greyer, dirty where
          // most used; the floors of boot prints greyer still; ruts churned with mud to a brown slush; grey ash and black
          // soot round fires and craters
          vec3 fresh = uSnowC * (sT.rgb * sT.rgb / vec3(0.6, 0.63, 0.69)) * (0.9 + 0.12 * d1.x + 0.05 * vn2(g * 3.7)) * (1.0 - 0.1 * drift * (1.0 - d2.x));
          float used = smoothstep(0.1, 0.6, pk);
          sG += ch.yz * 2.6 * 0.03 * used * (0.4 + 0.6 * d2.x) - sNt.xy * (0.85 - 0.45 * used);      // churned where it is used; the crust's own relief
          vec3 c = mix(fresh, uSnowC * mix(vec3(0.78, 0.78, 0.81), vec3(0.34, 0.31, 0.28), clamp(smoothstep(0.3, 1.0, pk) * (0.3 + 0.7 * vn2(g * 0.55)) + 0.3 * (vn2(g * 2.7) - 0.5) * used, 0.0, 1.0)), used);
          c = mix(c, fresh * 1.06, smoothstep(0.15, 0.6, drift) * (1.0 - smoothstep(0.15, 0.6, rut)));      // drifts are clean new snow, whiter than the trodden yard
          float fp = 0.0;
          if (pk > 0.12 && dist < 26.0) for (int L = 0; L < 2; L++) {      // boot prints: two tracks crossing, each a print in a cell
            float an = vn2(g * 0.07 + float(L) * 17.0) * 6.2832; vec2 dr = vec2(cos(an), sin(an)), q = vec2(dot(g, vec2(dr.y, -dr.x)), dot(g, dr)) + float(L) * 0.37;
            vec2 cid = floor(q / vec2(0.42, 0.74)), cq = q - (cid + 0.5) * vec2(0.42, 0.74); float hs = vh2(cid + float(L) * 9.1);
            if (hs < pk * 0.55) { vec2 pq = cq - (vec2(vh2(cid + 1.7), vh2(cid + 4.2)) - 0.5) * vec2(0.18, 0.3); float ro = (vh2(cid + 6.6) - 0.5) * 0.5;
              pq = vec2(pq.x * cos(ro) - pq.y * sin(ro), pq.x * sin(ro) + pq.y * cos(ro)); vec2 e = pq / vec2(0.058 + 0.012 * step(pq.y, -0.04), 0.15);
              fp = max(fp, (1.0 - smoothstep(0.15, 1.0, dot(e, e))) * (0.5 + 0.5 * hs / max(pk * 0.55, 0.01))); } }
          fp *= (1.0 - smoothstep(18.0, 26.0, dist)) * smoothstep(0.3, 0.8, pk);      // (crisp only where most trodden: elsewhere old and blurred)
          c *= mix(vec3(1.0), vec3(0.84, 0.86, 0.92), fp) * mix(vec3(1.0), vec3(0.72, 0.68, 0.64), used * smoothstep(0.4, 0.8, vn2(g * 1.1)) * 0.7);      // (and dirty where it is churned)
          float rs = smoothstep(0.15, 0.75, rut);
          float trd = smoothstep(0.35, 0.65, abs(fract(dot(g, vec2(cos(sb.b * 6.2832), sin(sb.b * 6.2832))) * 5.0) - 0.5) * 2.0) * smoothstep(0.55, 0.85, rut);
          c = mix(c, mix(vec3(0.05, 0.044, 0.038), uSnowC * vec3(0.6, 0.6, 0.61), vn2(g * 1.7) * 0.6 + 0.4 * (1.0 - rs)) * (1.0 - 0.18 * trd), rs * 0.75);      // (packed and dirty, the tread across its middle)
          c = mix(c, mix(vec3(0.075, 0.074, 0.078), vec3(0.018, 0.016, 0.015), smoothstep(0.4, 0.85, ash)), smoothstep(0.04, 0.55, ash) * (0.7 + 0.3 * vn2(g * 1.3)));
          if (dist < 22.0) { vec2 dc = floor(g * 6.0); float dh = vh2(dc + 3.3);      // debris lying on it: stones, twigs, scraps
            if (dh > 0.962) { vec2 dq = fract(g * 6.0) - (vec2(vh2(dc + 1.1), vh2(dc + 2.2)) * 0.5 + 0.25); float tw = step(0.982, dh), ra = dh * 40.0;
              dq = vec2(dq.x * cos(ra) - dq.y * sin(ra), dq.x * sin(ra) + dq.y * cos(ra)); float ds = length(dq * vec2(1.0, 1.0 + 5.0 * tw));
              c = mix(c, mix(vec3(0.05, 0.045, 0.04), vec3(0.03, 0.022, 0.015), tw), (1.0 - smoothstep(0.07, 0.12, ds)) * (1.0 - smoothstep(14.0, 22.0, dist))); } }
          sAlb = c; sR = mix(mix(0.86, 0.7, used), 0.5, rs); sWt = rs * 0.35 * (1.0 - ice) + melt;
          if (ice > 0.0) { float cr = smoothstep(0.955, 0.99, 1.0 - abs(2.0 * vn2(g * 2.1 + 7.0) - 1.0)) * (1.0 - smoothstep(10.0, 20.0, dist));      // ice: dark and glassy, a few fine cracks, frost grey at its edge and dusted over it
            float fro = clamp(smoothstep(0.5, 0.85, vn2(g * 6.0) * 0.6 + vn2(g * 23.0) * 0.4) * 0.5 + (1.0 - smoothstep(0.15, 0.8, ice)), 0.0, 1.0);
            sAlb = mix(sAlb, mix(vec3(0.03, 0.038, 0.052), uSnowC * 0.6, fro) * (1.0 + 0.6 * cr), ice * 0.94); sR = mix(sR, mix(0.12, 0.55, fro), ice); sG *= 1.0 - 0.85 * ice; }
          sH = -fp * 0.008 - trd * 0.004; }
        // ---- the ground under it
        vec3 alb = vec3(0.0), nts = vec3(0.0, 0.0, 1.0); float rgh = 1.0, gr = 0.0, pud = 0.0, soak = 0.0;
        if (sCov < 0.999) {
          vec2 x3 = gdx / 3.0, y3 = gdy / 3.0, x4 = gdx / 4.0, y4 = gdy / 4.0;
          vec4 cA = textureGrad(map, g / 3.0, x3, y3), cM = textureGrad(tMudA, g / 4.0, x4, y4), cG = textureGrad(tGrassA, g / 4.0, x4, y4), oA = textureGrad(roughnessMap, g / 3.0, x3, y3), oM = textureGrad(tMudO, g / 4.0, x4, y4);
          vec3 nA = textureGrad(normalMap, g / 3.0, x3, y3).xyz * 2.0 - 1.0, nM = textureGrad(tMudN, g / 4.0, x4, y4).xyz * 2.0 - 1.0;
          float hb = smoothstep(-0.2, 0.2, (mk.g * 2.0 - 1.0) + (oM.a - oA.a) * 0.7 + 0.25 * (vn3(vec3(g * 0.9, 1.0)) - 0.5));
          alb = mix(cA.rgb * cA.rgb, cM.rgb * cM.rgb, hb); rgh = mix(oA.g, oM.g, hb); float hgt = mix(oA.a, oM.a, hb); nts = normalize(mix(nA, nM, hb));
          gr = smoothstep(0.35, 0.65, mk.b + 0.3 * (cG.g - 0.25));
          alb = mix(alb, cG.rgb * cG.rgb, gr); rgh = mix(rgh, 0.85, gr); nts = normalize(mix(nts, vec3(0.0, 0.0, 1.0), gr * 0.6));
          alb *= 0.78 + 0.44 * (vn3(vec3(g * 0.21, 3.0)) * 0.6 + vn3(vec3(g * 0.9, 7.0)) * 0.4);
          if (uSnow > 0.0) { alb = mix(alb, alb * vec3(1.15, 0.95, 0.7) + vec3(0.02, 0.015, 0.005), gr * 0.8); alb *= 0.75; }      // under snow: the grass dead and straw-coloured, the earth frozen dark
          float depth = (0.5 - mk.r) * 0.6 + (0.45 - hgt) * 0.085 + (vn3(vec3(g * 0.55, 5.0)) - 0.55) * 0.07 - gr * 0.05 + riv * 0.4;
          float wW = max(uWet, sWt * 0.8) * (1.0 - roofed), wl = (1.0 - wW) * 0.09;
          pud = smoothstep(0.0, 0.03, depth - wl) * step(0.01, wW) * max(riv, step(0.02, wW)); soak = smoothstep(-0.07, 0.0, depth - wl * 1.8) * min(1.0, wW * 1.3); float damp = min(1.0, wW * 1.3) * (0.55 + 0.45 * smoothstep(-0.3, -0.05, depth));
          pud = max(pud, riv * smoothstep(0.0, 0.03, depth)); soak = max(soak, riv);
          alb *= mix(1.0, 0.62, damp) * mix(1.0, 0.72, soak) * mix(1.0, 0.45, pud);
          float dryK = (1.0 - min(1.0, wW * 1.6)) * uDust * (1.0 - riv);      // dust on dry ground, less on grass
          alb = mix(alb, uDustC * (0.75 + 0.5 * vn3(vec3(g * 0.6, 13.0))), dryK * mix(0.45, 0.15, gr)); rgh = mix(rgh, max(rgh, 0.9), dryK * 0.6);
          rgh = mix(rgh, 0.5 + 0.3 * (rgh - 0.5) + 0.12 * hb, damp * (1.0 - 0.8 * gr)); rgh = mix(rgh, mix(0.36, 0.55, gr), soak); rgh = mix(rgh, 0.1, pud);      // (December 2026: 0.2 and 0.045, glass and a perfect mirror)
          nts = normalize(mix(nts, vec3(0.0, 0.0, 1.0), soak * 0.6 * (1.0 - 0.6 * gr))); nts = normalize(mix(nts, vec3(0.0, 0.0, 1.0), pud));
          if (pud > 0.0 && dist < 34.0) { vec2 rp = ripple(g, uTime) * pud * smoothstep(34.0, 8.0, dist); nts = normalize(nts + vec3(rp * 0.35, 0.0)); }      // (rain rings only where there is a puddle near enough to see them: the sum is skipped everywhere else)
          rgh += pud * smoothstep(8.0, 34.0, dist) * 0.05;
          if (riv > 0.002) {      // running water: two layers of noise slide with the current and tilt the surface; murky under the reflection
            vec2 q = g * 0.5 - uFlow * uTime * 0.5, q2 = g * 1.6 - uFlow * uTime * 1.3 + 7.3; const float e = 0.35;
            float h0 = vn3(vec3(q, 2.0)), k0 = vn3(vec3(q2, 4.0));
            vec2 sl = vec2(h0 - vn3(vec3(q + vec2(e, 0.0), 2.0)), h0 - vn3(vec3(q + vec2(0.0, e), 2.0))) * 1.1 + vec2(k0 - vn3(vec3(q2 + vec2(e, 0.0), 4.0)), k0 - vn3(vec3(q2 + vec2(0.0, e), 4.0))) * 0.5;
            float farK = smoothstep(6.0, 45.0, dist);      // far off the waves are finer than a pixel is tall: calmer and rougher there, or they break into bright dashes (Low most of all)
            nts = normalize(nts + vec3(sl * riv * (1.0 - 0.85 * farK), 0.0)); alb = mix(alb, vec3(0.011, 0.015, 0.012), riv * 0.85); rgh = mix(rgh, 0.075 + 0.1 * farK, riv); } }
        // the snow over it: the slope as worked out above (and the prints' own, from how their depth changes across the screen)
        if (uSnow > 0.0) { float hx = dFdx(sH), hy = dFdy(sH), det = gdx.x * gdy.y - gdx.y * gdy.x;
          vec2 gH = abs(det) > 1e-9 ? vec2(hx * gdy.y - hy * gdx.y, hy * gdx.x - hx * gdy.x) / det : vec2(0.0);
          vec3 sN = normalize(vec3(-(sG + clamp(gH, -1.5, 1.5)), 1.0));
          alb = mix(alb, sAlb, sCov); rgh = mix(rgh, sR, sCov); nts = normalize(mix(nts, sN, sCov)); gSnowG = sCov; pud *= 1.0 - sCov; soak *= 1.0 - sCov; }
        wWet = max(pud, soak * 0.6);      // (the weathering's own measure of wet, so the reflections of wet ground are kept: tex.js)
        diffuseColor.rgb = alb; roughnessFactor = clamp(rgh, 0.04, 1.0); metalnessFactor = 0.0;
        normal = normalize((viewMatrix * vec4(nts.x, nts.z, nts.y, 0.0)).xyz); gNts = nts; gPud = max(pud, soak * 0.5); gSpec = mix(1.0, 0.22, gr * (1.0 - pud) * (1.0 - riv)) * mix(1.0, 0.5, pud * (1.0 - riv)) * mix(1.0, 0.45, gSnowG); }`,
      fend: `if (uPlanar > 0.5) { vec4 rq = uReflM * vec4(vWP, 1.0); vec2 ruv = rq.xy / rq.w + gNts.xy * 0.035;
        vec3 rc = min(textureLod(tRefl, ruv, roughnessFactor * 7.0).rgb, vec3(3.0));
        float fres = 0.025 + 0.975 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);
        float mirror = smoothstep(0.36, 0.06, roughnessFactor);
        reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, rc * fres, mirror); }` });
    // (gSpec 0.22 since December 2026, and half on standing water; it was 0.35 and all, and wet grass and puddles still caught a low moon as a sheet)
    // grass keeps gSpec of the moon's highlight (its blades shade the rest; a flat shiny plane facing a low moon showed a big
    // white patch that read as snow or ice until December 2026). Only what the directional light adds to the shine is
    // scaled, so lamps, fires and flashes still glint on wet grass; if three's light loop ever changes, it is left as it is.
    { const ob = m.onBeforeCompile, a = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', e = '#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )';
      m.onBeforeCompile = (sh, r) => { ob(sh, r); const f = sh.fragmentShader;
        if (f.indexOf(a) > 0 && f.indexOf(e) > f.indexOf(a)) sh.fragmentShader = f.replace(a, 'vec3 gS0 = reflectedLight.directSpecular;\n' + a).replace(e, 'reflectedLight.directSpecular = gS0 + (reflectedLight.directSpecular - gS0) * gSpec;\n' + e); }; }
    const geo = new THREE.PlaneGeometry(700, 700, 1, 1); geo.rotateX(-Math.PI / 2);
    const mesh = G.mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.renderOrder = 0.5; R.scene.add(mesh);      // (after the walls and before the sky: what stands on it hides much of it)
    if (planar) {
      const vcam = G.vcam = new THREE.PerspectiveCamera(); G.rt = null;
      const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
      const pos = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Quaternion();
      const pos0 = new THREE.Vector3(1e6, 0, 0), q0 = new THREE.Quaternion();
      /* The mirror is a second drawing of the whole scene, so (December 2026) it is drawn every second frame, on the one that
         doesn't redraw the shadows, unless the view has jumped; the ground looks it up with the matrix it was drawn with, so
         it stays in place between. It is a little wider than the screen, so a turn doesn't run off its edge; and it leaves
         out what can't be told there: the grass, the fine figures and the walls' small wear (uLite, tex.js). */
      G.mirrored = 0;
      R.hooks.push((r) => {
        if (!R.Q.planar || !mesh.visible) return;      // (turned off for a computer that can't keep up: render.js, R.watch; or no ground in the picture: the glider's flight in story.js)
        R.camera.updateMatrixWorld(); R.camera.getWorldPosition(pos); R.camera.getWorldQuaternion(q);
        if (G.rt && R.frame % 2 === 0 && pos.distanceToSquared(pos0) < 1 && Math.abs(q.dot(q0)) > 0.985) return;      // (1 m, or 20 degrees)
        pos0.copy(pos); q0.copy(q); G.mirrored++;
        const w = Math.max(2, Math.floor(R.w * R.Q.planar)), h = Math.max(2, Math.floor(R.h * R.Q.planar));
        if (!G.rt || G.rt.width !== w || G.rt.height !== h) { if (G.rt) G.rt.dispose();
          G.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); U.tRefl.value = G.rt.texture; }
        const cam = R.camera, lite = MO.shared.uLite, was = lite.value;
        look.set(0, 0, -1).applyQuaternion(q); up.set(0, 1, 0).applyQuaternion(q);
        look.add(pos); look.y = -look.y; pos.y = -pos.y; up.y = -up.y;
        vcam.position.copy(pos); vcam.up.set(up.x, up.y, up.z); vcam.lookAt(look);
        vcam.fov = Math.atan(Math.tan(cam.fov * Math.PI / 360) * 1.08) * 360 / Math.PI; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = 260; vcam.updateProjectionMatrix(); vcam.updateMatrixWorld();
        U.uReflM.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
        mesh.visible = false; lite.value = 1; MO.emit('reflect', true);
        r.setRenderTarget(G.rt); r.clear(true, true, false); r.render(R.scene, vcam);
        mesh.visible = true; lite.value = was; MO.emit('reflect', false);
      });
    }
  };
  /* The snow field (December 2026, second pass), for a winter mood: two maps over the level at the mask's resolution,
     worked out once the colliders are known (level.js). A: r how deep the snow has drifted (in the lee of whatever stands
     up out of it, banked against its windward side, a fillet all round), g how trodden (the paths and the yard from the
     mask, the posts' patrol routes, def.trodden), b how dirty (ash round fires and soot round scorch, earth thrown out of
     craters; past 0.8 it has melted through), a the wheel ruts of def.ruts (each a line of [x, z] points: a pair of ruts
     1.7 m apart along it). B: rg the slope of the drifts and ruts (for the light), b the ruts' heading. */
  G.snowField = (def, L, boxes) => {
    const R = SIZE / N, N2 = N * N, px = (v) => (v / SIZE + 0.5) * N - 0.5, cl = (v) => MO.clamp(Math.round(v), 0, N - 1), PR = MO.props;
    const occ = new Uint8Array(N2), dist = new Float32Array(N2).fill(1e4);
    for (const b of boxes) { if (b.dead || b.maxX - b.minX > 40 || b.maxZ - b.minZ > 40 || b.minY > 0.5 || b.maxY < 0.35) continue;      // what stands up out of the snow
      for (let j = cl(px(b.minZ)); j <= cl(px(b.maxZ)); j++) for (let i = cl(px(b.minX)); i <= cl(px(b.maxX)); i++) { occ[j * N + i] = 1; dist[j * N + i] = 0; } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; let d = dist[o];      // how far to it (a chamfer distance, in texels)
      if (i > 0) d = Math.min(d, dist[o - 1] + 1); if (j > 0) { d = Math.min(d, dist[o - N] + 1); if (i > 0) d = Math.min(d, dist[o - N - 1] + 1.414); if (i < N - 1) d = Math.min(d, dist[o - N + 1] + 1.414); } dist[o] = d; }
    for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { const o = j * N + i; let d = dist[o];
      if (i < N - 1) d = Math.min(d, dist[o + 1] + 1); if (j < N - 1) { d = Math.min(d, dist[o + N] + 1); if (i < N - 1) d = Math.min(d, dist[o + N + 1] + 1.414); if (i > 0) d = Math.min(d, dist[o + N - 1] + 1.414); } dist[o] = d; }
    const wv = MO.mood.wind || [1, 0, 0], wl = Math.hypot(wv[0], wv[2]) || 1, ux = wv[0] / wl, uz = wv[2] / wl;
    const dr = new Float32Array(N2), tr = new Float32Array(N2), ash = new Float32Array(N2), rut = new Float32Array(N2), hd = new Float32Array(N2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; if (occ[o]) continue;
      let lee = 0, wnd = 0;
      for (let k = 1; k <= 13; k++) if (occ[cl(j - uz * k) * N + cl(i - ux * k)]) { lee = Math.pow(1 - k / 14, 1.6); break; }      // in the lee: up to 5 m downwind of it
      for (let k = 1; k <= 4; k++) if (occ[cl(j + uz * k) * N + cl(i + ux * k)]) { wnd = (1 - k / 5) * 0.55; break; }      // banked against its windward side
      const x = (i + 0.5) * R - SIZE / 2, z = (j + 0.5) * R - SIZE / 2;
      dr[o] = Math.min(1, Math.max(lee, wnd) + Math.exp(-dist[o] * R / 0.5) * 0.35) * (0.5 + 0.9 * MO.fbm(x * 0.21 + 40, z * 0.21 + 7, 3)); }
    const blur = (a, n) => { const t = new Float32Array(N2); for (let r = 0; r < n; r++) {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; t[o] = (a[o] * 2 + a[j * N + Math.max(0, i - 1)] + a[j * N + Math.min(N - 1, i + 1)]) / 4; }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; a[o] = (t[o] * 2 + t[Math.max(0, j - 1) * N + i] + t[Math.min(N - 1, j + 1) * N + i]) / 4; } } };
    blur(dr, 3);
    // trodden: the paths and yards of the mask, then the patrol routes and def.trodden as strips
    for (let o = 0; o < N2; o++) tr[o] = MO.sat((0.65 - G.data[o * 4 + 2] / 255) * 1.6) * 0.6;
    const strip = (pts, w, f) => { for (let k = 0; k + 1 < pts.length; k++) { const [x1, z1] = pts[k], [x2, z2] = pts[k + 1], dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1, e = w + 1;
      for (let j = cl(px(Math.min(z1, z2) - e)); j <= cl(px(Math.max(z1, z2) + e)); j++) for (let i = cl(px(Math.min(x1, x2) - e)); i <= cl(px(Math.max(x1, x2) + e)); i++) {
        const x = (i + 0.5) * R - SIZE / 2, z = (j + 0.5) * R - SIZE / 2, t = MO.clamp(((x - x1) * dx + (z - z1) * dz) / l2, 0, 1), sx = x - x1 - dx * t, sz = z - z1 - dz * t; f(j * N + i, (sx * dz - sz * dx) / Math.sqrt(l2), Math.atan2(dz, dx)); } } };
    for (const p of (L.posts || []).concat(def.trodden ? def.trodden.map((t) => ({ path: t })) : [])) if (p.path) strip(p.path, 0.6, (o, l) => { tr[o] = Math.max(tr[o], MO.sat(1 - Math.abs(l) / 0.75) * 0.9); });
    for (const r of def.ruts || []) strip(r, 1.4, (o, l, a) => { const g = Math.exp(-Math.pow((Math.abs(l) - 0.85) / 0.17, 2)); if (g > rut[o]) { rut[o] = g; hd[o] = ((a / Math.PI / 2) % 1 + 1) % 1; } tr[o] = Math.max(tr[o], MO.sat(1 - Math.abs(l) / 1.6) * 0.75); });
    // dirt: fires melt it and drop ash round them, scorch leaves soot, craters throw out earth in streaks
    const disk = (x0, z0, r, f) => { for (let j = cl(px(z0 - r)); j <= cl(px(z0 + r)); j++) for (let i = cl(px(x0 - r)); i <= cl(px(x0 + r)); i++) { const x = (i + 0.5) * R - SIZE / 2 - x0, z = (j + 0.5) * R - SIZE / 2 - z0, d = Math.hypot(x, z); if (d < r) f(j * N + i, d, Math.atan2(z, x)); } };
    for (const f of PR.burning) { const m = 0.9 + 0.7 * f.s, r = 3.2 + 1.8 * f.s; disk(f.x, f.z, r, (o, d, a) => { const n = MO.fbm(Math.cos(a) * 2 + f.x, Math.sin(a) * 2 + d * 0.3, 2); ash[o] = Math.max(ash[o], d < m * (0.8 + 0.4 * n) ? 1 : 0.78 * Math.pow(1 - (d - m) / (r - m), 1.3) * (0.6 + 0.6 * n)); });
      const fx = f.x + ux * 4, fz = f.z + uz * 4, R2 = 9 + 3 * f.s; disk(fx, fz, R2, (o, d) => { const x = (o % N) * R, z = Math.floor(o / N) * R; ash[o] = Math.max(ash[o], 0.3 * Math.pow(1 - d / R2, 1.5) * (0.4 + 0.9 * MO.fbm(x * 0.6, z * 0.6, 2))); }); }      // and its ash fallen downwind
    for (const c of PR.scorch) disk(c.x, c.z, c.r * 1.1, (o, d) => { ash[o] = Math.max(ash[o], 0.55 * (1 - d / (c.r * 1.1))); });
    for (const c of PR.craters || []) { const s0 = c.x * 3.1 + c.z * 1.7; disk(c.x, c.z, c.r * 2.8, (o, d, a) => { const st = 0.35 + 0.65 * Math.pow(Math.abs(Math.sin(a * 4.5 + s0) * Math.sin(a * 7.3 + s0 * 2)), 0.5), k = d < c.r * 0.6 ? 0.5 : 0.62 * Math.pow(MO.sat(1 - (d - c.r * 0.6) / (c.r * 2.2)), 1.4) * st; ash[o] = Math.max(ash[o], k); }); }
    // the height (metres) and its slope
    const H = new Float32Array(N2); for (let o = 0; o < N2; o++) H[o] = dr[o] * 0.5 - rut[o] * 0.07 - tr[o] * 0.015;
    const A = new Uint8Array(N2 * 4), B = new Uint8Array(N2 * 4), e8 = (v) => Math.round(MO.sat(v) * 255);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, sx = (H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)]) / (2 * R), sz = (H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i]) / (2 * R);
      A[o * 4] = e8(dr[o]); A[o * 4 + 1] = e8(tr[o]); A[o * 4 + 2] = e8(ash[o]); A[o * 4 + 3] = e8(rut[o]);
      B[o * 4] = e8(0.5 + sx * 0.5); B[o * 4 + 1] = e8(0.5 + sz * 0.5); B[o * 4 + 2] = e8(hd[o]); B[o * 4 + 3] = 255; }
    const mk = (d) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
    G.u.tSnowA.value = mk(A); G.u.tSnowB.value = mk(B); G.snow = { A: A, B: B };
  };
  /* what is under a point: {mud, grass, low, water} from the mask (0..1 each) */
  const out = { mud: 0, grass: 1, low: 0.5, water: 0, kind: 'grass' };
  G.at = (x, z) => {
    const i = Math.floor((x / SIZE + 0.5) * N), j = Math.floor((z / SIZE + 0.5) * N);
    if (i < 0 || j < 0 || i >= N || j >= N || !G.data) { out.mud = 0; out.grass = 1; out.low = 0.5; out.water = 0; out.kind = 'grass'; return out; }
    const o = (j * N + i) * 4; out.low = G.data[o] / 255; out.mud = G.data[o + 1] / 255; out.grass = G.data[o + 2] / 255; out.water = G.data[o + 3] / 255;
    out.kind = out.low < 0.44 ? 'puddle' : out.grass > 0.5 ? 'grass' : out.mud > 0.5 ? 'mud' : 'stone';
    return out;
  };
})();
