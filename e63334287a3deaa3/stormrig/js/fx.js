/*
 * Effects (SR.FX). Built so a big fight costs the processor almost nothing:
 *
 *   particles   one instanced draw. A particle is written once when it is born (24 numbers) and its whole flight, growth, fade
 *               and colour are worked out by the graphics chip from its age. Fire cools into smoke in the same particle
 *   ribbons     one draw: lightning, engine and missile trails, tracers, the Big Light. Strips of points turned to face the eye
 *   cones       one draw: light you can see in the air (lamps on heads, the lighthouse, searchlights)
 *   marks       one draw: scorches and soft shadows on the ground     rain   one draw, wrapped round the camera
 *   lights      a fixed few point lights, given to whatever matters most near the camera
 *
 * All of it blends "premultiplied" (light added, smoke laid over), so one draw can hold both. Colours are linear and may be
 * far over 1: that is what the bloom picks up. Time is the game's own, so slow motion slows the sparks as well.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, F = SR.FX = { on: false }, rnd = M.rnd;
  var V = function (x, y, z) { return new T.Vector3(x || 0, y || 0, z || 0); };

  // tiles of the sheet (tools/fx/atlas.py)
  var GLOW = 0, FLASH = 1, SMOKE = 2, CHIP = 4, RING = 5, SHOCK = 6, SPLASH = 7, BILLOW = 8, STREAK = 10, ARC = 11, SCORCH = 12, FOAM = 13, RIPPLE = 14, EMBER = 15;
  // how it lies: 0 faces the eye, 1 stretched along its flight, 2 flat on the ground, 3 facing along its velocity (which then does not move it)
  // what it is: 0 light, 1 lit smoke or dust or spray, 2 fire that cools to smoke, 3 solid chip
  F.TILE = { GLOW: GLOW, FLASH: FLASH, SMOKE: SMOKE, CHIP: CHIP, RING: RING, SHOCK: SHOCK, SPLASH: SPLASH, BILLOW: BILLOW, STREAK: STREAK, ARC: ARC, SCORCH: SCORCH, FOAM: FOAM, RIPPLE: RIPPLE, EMBER: EMBER };

  var HAZE = ['uniform vec3 uSkyFog[6]; uniform float uFogD;', 'float hazeF(vec3 d){ float fy = d.y * uSkyFog[4].y; float k = abs(fy) > 0.002 ? (1.0 - exp(-fy)) / fy : 1.0; return 1.0 - exp(-uFogD * length(d) * min(1.6, exp((uSkyFog[4].z - cameraPosition.y) * uSkyFog[4].y)) * k); }',
    'vec3 hazeC(vec3 dv){ vec3 d = normalize(dv); vec3 c = mix(uSkyFog[0], uSkyFog[1], pow(1.0 - clamp(d.y, 0.0, 1.0), 4.0)); return c + uSkyFog[2] * (pow(max(dot(d, uSkyFog[3]), 0.0), 6.0) * 0.28) + vec3( 0.55, 0.62, 0.8 ) * uSkyFog[4].x * ( 0.14 + 1.5 * pow( max( dot( d, uSkyFog[5] ), 0.0 ), 7.0 ) ); }'].join('\n');
  F.HAZE = HAZE;
  // The last step of every see-through effect. With the picture kept in real light (Medium and up) there is nothing to do. On Low they
  // go straight onto the screen, where light no longer adds up as light: what is added is worked out over a typical background (uBg),
  // or a soft glow would turn into a hard white ball and thin smoke into chalk. And the brighter a layer is, the more it covers
  var OUT = ['', '#if defined( TONE_MAPPING )', '{ float qa = 1.0 - gl_FragColor.a; vec3 q0 = linearToOutputTexel( vec4( toneMapping( vec3( uBg ) ), 1.0 ) ).rgb, q1 = linearToOutputTexel( vec4( toneMapping( vec3( uBg * qa ) + gl_FragColor.rgb ), 1.0 ) ).rgb; vec3 qd = q1 - q0 * qa; qa *= 1.0 - 0.8 * clamp( max( qd.r, max( qd.g, qd.b ) ), 0.0, 1.0 ); gl_FragColor = vec4( max( vec3( 0.0 ), q1 - q0 * qa ), 1.0 - qa ); }',
    // (in real light it is one line: the brighter a layer is, the more it covers. Ten glows on top of one another are then as bright as one good fire, and keep its
    // colour, where plain adding burnt them, and whoever stood in them, to white)
    '#else', 'gl_FragColor.a = max( gl_FragColor.a, min( 0.9, 0.42 * max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ) ) );', '#include <colorspace_fragment>', '#endif', ''].join('\n'), BG = { value: .05 };
  SR.on('atmos', function () { var c = R.fog.color; BG.value = M.clamp((c.r * .3 + c.g * .59 + c.b * .11) * .8, .008, .25); });
  function uni(o) { return Object.assign({ uSkyFog: R.fogU, uFogD: F.fogD, tNoise: { value: R.noise } }, R.see, o); }
  // solid(): how far off, straight ahead, the nearest solid thing is behind this very pixel (far off on Low, which does not know). R.see in render.js
  var SEE = 'uniform highp sampler2D tDep; uniform vec4 uDep; float solid(){ return uDep.y < 0.5 ? 1e5 : uDep.x * uDep.y / (uDep.y - texture2D(tDep, gl_FragCoord.xy * uDep.zw).r * (uDep.y - uDep.x)); }';
  function blend(m) { m.fragmentShader = 'uniform float uBg;\n' + m.fragmentShader; m.uniforms.uBg = BG; m.transparent = true; m.depthWrite = false; m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendEquation = T.AddEquation; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; m.premultipliedAlpha = true; return m; }

  F.kit = { uni: uni, blend: blend, OUT: OUT, SEE: SEE };   // for an effect with a file of its own (pour.js); and sun, amb: the light on whatever hangs in the air

  // smoke, steam and dust stand in the same light as the rock: the room's baked lamps, the four strongest moving lights, the headlamp
  var NL = 4, PL = { value: [] }, PC = { value: [] }, HL = { value: new T.Vector4(0, 0, 0, 0) }, HD = { value: new T.Vector4(0, 0, 1, .9) }; for (var li_ = 0; li_ < NL; li_++) { PL.value.push(new T.Vector4(0, -500, 0, 1)); PC.value.push(V()); }
  var ROOM = ['uniform highp sampler3D tVolA; uniform vec4 uVolO; uniform vec3 uVolS; uniform float uVolK; uniform vec4 uPL[' + NL + ']; uniform vec3 uPC[' + NL + ']; uniform vec4 uHL; uniform vec4 uHD;',
    'vec3 room(vec3 p){ vec3 l = vec3(0.0); if (uVolO.w > 0.5) { vec3 b = texture(tVolA, (p - uVolO.xyz) * uVolS).rgb; l += b * b * 2.6 * uVolK; }',
    ' for (int i = 0; i < ' + NL + '; i++) { vec3 d = uPL[i].xyz - p; float r2 = dot(d, d), w = max(0.0, 1.0 - r2 / (uPL[i].w * uPL[i].w)); l += uPC[i] * w * w / (1.5 + r2); }',
    ' if (uHL.w > 0.0) { vec3 d = p - uHL.xyz; float r2 = dot(d, d) + 1e-4, c = dot(d, uHD.xyz) / sqrt(r2); l += vec3(1.0, 0.86, 0.62) * uHL.w * smoothstep(uHD.w, uHD.w + 0.06, c) / (1.0 + r2 * 0.25); } return min(l, vec3(1.5)); }'].join('\n');
  F.kit.ROOM = ROOM; F.kit.room = { uPL: PL, uPC: PC, uHL: HL, uHD: HD };   // (and R.vol)
  // eyes used to the dark are blinded by less: how bright fire burns in this air (an atmosphere's fireK)
  var FK = { value: 1 }; SR.on('atmos', function (a) { FK.value = (a.fireK || 1) * (R.post ? 1 : .4); }); F.kit.fire = FK;   // without the glow of the better settings, fire that hot is only white
  var PX = SR.Rig.px;              // how much of the world one dot of the picture covers, a metre away
  var ME = { value: new T.Vector4() }, _me = V();   // the hero as the eye sees them (w 0: nobody to keep clear)
  // the headlamp in use: a SpotLight, or null
  F.spot = null;

  // ================================================================== particles
  var PN, PD, PB, pI = 0, pLo, pHi, pWrap, PM, time = 0, S = 24;
  function buildParticles() {
    PN = Math.round(7000 * R.q.fx); PD = new Float32Array(PN * S); for (var i = 0; i < PN; i++) PD[i * S + 3] = -99;
    var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    PB = new T.InstancedInterleavedBuffer(PD, S); PB.setUsage(T.DynamicDrawUsage); PB.onUpload(function () { pLo = 1e9; pHi = -1; pWrap = false; });   // kept until the card has them: a frame may be worked out and never drawn
   
    for (i = 0; i < 6; i++) g.setAttribute('a' + i, new T.InterleavedBufferAttribute(PB, 4, i * 4)); g.instanceCount = PN;
    var m = blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni({ tMap: { value: F.sheet }, uT: F.time, uSun: { value: new T.Color() }, uAmb: { value: new T.Color() }, uSunV: { value: V(0, 1, 0) }, uWind: { value: V() }, tVolA: R.vol.tVolA, uVolO: R.vol.uVolO, uVolS: R.vol.uVolS, uVolK: R.vol.uVolK, uPL: PL, uPC: PC, uHL: HL, uHD: HD, uFire: FK, uMe: ME, uPx: PX }),
      vertexShader: ['attribute vec4 a0; attribute vec4 a1; attribute vec4 a2; attribute vec4 a3; attribute vec4 a4; attribute vec4 a5;', 'uniform float uT; uniform vec3 uWind; uniform vec4 uMe; uniform float uPx; varying vec2 vUv; varying vec4 vC; varying vec4 vK; varying vec3 vD; varying vec2 vR; varying vec3 vL; varying vec2 vN;', ROOM,
        'void main(){ float t = uT - a0.w, u = t / a1.w; if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }',
        ' float tile = mod(a4.w, 16.0), mode = mod(floor(a4.w / 16.0), 4.0), look = floor(a4.w / 64.0);',
        ' float k = max(a4.x, 0.05), e = exp(-k * t); vec3 g = vec3(0.0, -a4.y, 0.0) + uWind * k * a5.z; vec3 v0 = mode > 2.5 ? vec3(0.0) : a1.xyz; vec3 p = a0.xyz + g * t / k + (v0 - g / k) * (1.0 - e) / k; vec3 v = g / k + (v0 - g / k) * e;',
        ' if (a5.y > -900.0 && p.y < a5.y) { p.y = a5.y + abs(p.y - a5.y) * 0.18 * (1.0 - u); }',
        ' vL = look > 0.5 ? room(p) : vec3(0.0); float s = mix(a3.x, a3.y, look > 4.5 ? u : look > 3.5 ? 1.0 - (1.0 - u) * (1.0 - u) : look > 1.5 ? 1.0 - pow(1.0 - u, 3.5) : look > 0.5 ? u * (2.0 - u) : u); vec4 mv; vec2 q = position.xy; float ro = a3.z + a3.w * t; vec2 bit = vec2(0.0), z = q;',
        // a chip of stone or wood tumbles: seen edge on it is narrow, it turns dark and light, it comes to rest, and none fills the picture
        ' if (look > 2.5 && look < 3.5) { float w = (1.0 - e) / k; ro = a3.z + a3.w * w; float tw = cos(a3.w * 1.37 * w + a3.z * 5.0); z *= vec2(0.72 + 0.56 * fract(a3.z * 3.7), 0.42 + 0.58 * abs(tw)); bit = vec2(0.42 + 0.58 * (0.5 + 0.5 * tw), 1.0); s *= mix(0.25, 1.0, smoothstep(0.5, 2.6, length(p - cameraPosition))); }',
        ' float c = cos(ro), sn = sin(ro), slim = 1.0;',
        ' if (mode < 0.5) { mv = viewMatrix * vec4(p, 1.0); vec2 r = vec2(c * z.x - sn * z.y, sn * z.x + c * z.y); mv.xy += r * s; }',
        ' else if (mode < 1.5) { mv = viewMatrix * vec4(p, 1.0); float lw = uPx * max(0.1, -mv.z) * 1.7; if (s < lw) { slim = s / lw; s = lw; } vec4 tl = viewMatrix * vec4(p - v * a4.z, 1.0); vec2 d = mv.xy - tl.xy; float L = length(d); vec2 dn = L > 1e-4 ? d / L : vec2(0.0, 1.0); vec2 n = vec2(-dn.y, dn.x); vec4 a = mix(tl, mv, q.y + 0.5); a.xy += n * q.x * s + dn * q.y * s; mv = a; c = 1.0; sn = 0.0; }',
        ' else if (mode < 2.5) { vec2 r = vec2(c * q.x - sn * q.y, sn * q.x + c * q.y); mv = viewMatrix * vec4(p + vec3(r.x, 0.0, r.y) * s, 1.0); }',
        ' else { vec3 n = normalize(a1.xyz), b = normalize(cross(abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), w = cross(n, b); vec2 r = vec2(c * q.x - sn * q.y, sn * q.x + c * q.y); mv = viewMatrix * vec4(p + (b * r.x + w * r.y) * s, 1.0); }',
        ' vUv = (vec2(mod(tile, 4.0), 3.0 - floor(tile / 4.0)) + q * 0.97 + 0.5) * 0.25; vR = vec2(c, sn); vD = (vec4(mv.xyz, 0.0) * viewMatrix).xyz; float nearK = smoothstep(0.25, 0.8 + s * 0.45, -mv.z); vN = q * clamp(0.40 + s * 0.05, 0.42, 0.9) + vec2(fract(a0.w * 0.731 + a3.z * 0.159), fract(a0.w * 1.370 + a3.z * 0.613 - t * 0.05)); if (bit.y > 0.5) vN = bit;',
        // whatever hangs between the eye and the hero goes thin: a fight is only fun while you can see yourself in it
        ' if (mode < 0.5 && uMe.w > 0.0 && s > 0.5) { vec4 c4 = viewMatrix * vec4(p, 1.0); float nearer = smoothstep(-0.3, 1.2, c4.z - uMe.z), at = uMe.z / min(-0.2, c4.z); nearK *= 1.0 - 0.75 * uMe.w * nearer * smoothstep(1.6, 0.2, length(c4.xy * at - uMe.xy) - s * 0.28 * at); }',
        ' float al = a2.w * slim * min(1.0, a5.x > 0.0 ? t / a5.x : 1.0) * (look > 4.5 ? (0.4 + 0.6 * u) * min(1.0, (1.0 - u) * 14.0) : pow(1.0 - u, look > 3.5 ? 1.0 : look > 0.5 ? 0.8 : 1.5)); vC = vec4(a2.rgb, al * (look > 0.5 || s > 1.2 ? nearK : 1.0)); vK = vec4(look < 0.5 && tile > 9.5 && tile < 10.5 ? -1.0 : look, u, look > 4.5 ? a5.w * 2.0 / max(s, 0.1) : a5.w, look > 4.5 ? 0.0 : look > 3.5 ? min(2.5, s * 0.05) : mode < 0.5 && (look > 0.5 || s > 0.6) ? min(1.2, s * 0.35) : 0.0); gl_Position = projectionMatrix * mv; }'].join('\n'),
      fragmentShader: ['uniform sampler2D tMap; uniform float uFire; uniform vec3 uSun; uniform vec3 uAmb; uniform vec3 uSunV; varying vec2 vUv; varying vec4 vC; varying vec4 vK; varying vec3 vD; varying vec2 vR; varying vec3 vL; varying vec2 vN; uniform sampler2D tNoise; uniform float uLid;', HAZE, SEE,
        'void main(){ vec3 tx = texture2D(tMap, vUv).rgb; tx.r = max(0.0, tx.r * 1.024 - 0.024); float d = tx.r * vC.a, body = tx.r;',
        // a strong light is a small hot heart with a wide faint shine round it. Drawn only brighter, the soft round spot of a weak one turns into a solid ball
        ' if (vK.x < 0.5 && vUv.x < 0.25 && vUv.y > 0.75) { float hot = clamp((max(vC.r, max(vC.g, vC.b)) * vC.a - 0.9) * 0.3, 0.0, 1.0); d = mix(d, (tx.r * tx.r * tx.r * 0.86 + tx.r * 0.14) * vC.a, hot); }',
        // a streak: a hot round head on a tail that runs out to nothing (the picture's own is a wedge, and as bright as a spark is, a wedge is a matchstick).
        // Which ones they are is told by a number, not by the place in the sheet: at a smoothed edge that place lies a little outside, and every spark had a row of dots on either side
        ' if (vK.x < -0.5) { vec2 l = (vUv * 4.0 - vec2(2.5, 1.5)) / 0.485; float h = clamp(l.y * 0.5 + 0.5, 0.0, 1.0), th = mix(0.05, 0.30, h * h) * sqrt(max(0.0, 1.0 - smoothstep(0.82, 1.0, h))), w = max(max(th, fwidth(l.x) * 0.8), 0.001); d = exp(-2.2 * l.x * l.x / (w * w)) * th / w * mix(0.015, 1.0, h * h * h) * vC.a; }',
        ' if (vK.x < 3.5 && d < 0.002) discard;',
        // no two puffs alike, and none of them fades out like a slide: smoke, spray and fire are eaten away from their thin places
        ' vec4 ns = vec4(0.5); if (vK.x > 0.5 && (vK.x < 2.5 || vK.x > 3.5)) ns = texture2D(tNoise, vN); if (vK.x > 0.5 && vK.x < 2.5) { body = tx.r * (0.50 + 0.72 * ns.r + 0.30 * ns.g); float gone = vK.y * vK.y * 0.72; d = clamp((body - gone) / (1.0 - gone * 0.8), 0.0, 1.0) * vC.a; if (d < 0.002) discard; }',
        // a shock front: a thin bright edge with a little behind it, stronger here than there, thinner the further it has run, and gone where it meets the ground
        ' if (vK.x > 3.5) { vec2 l = (fract(vUv * 4.0) - 0.5) * 2.062, ln = l / max(length(l), 0.05); float r = length(l), n = texture2D(tNoise, ln * 0.21 + vN * 0.02).r;',
        // a sign: a line as thick here as there, that does not fade but grows stronger until it is time
        '  if (vK.x > 4.5) { float px = fwidth(r), w = max(vK.z, px * 1.1), e = (r - 0.90) / w; d = (exp(-e * e) + 0.22 * exp(-abs(e) * 0.35)) * min(1.0, vK.z / (px * 1.1) + 0.35) * (0.62 + 0.76 * n) * smoothstep(0.99, 0.95, r) * vC.a; }',
        '  else { float m = texture2D(tNoise, ln * 0.67 + vN * 0.05).g, th = mix(0.13, 0.026, sqrt(vK.y)) * (0.35 + n); r += (m - 0.5) * 0.05 * vK.y; d = smoothstep(0.985, 0.970, r) * pow(smoothstep(0.970 - th, 0.970, r), 2.4) * (0.05 + 1.25 * smoothstep(0.36, 0.74, n * 0.62 + m * 0.42)) * vC.a; } if (d < 0.003) discard; }',
        ' if (vK.w > 0.0) d *= clamp((solid() - 1.0 / gl_FragCoord.w) / vK.w, 0.0, 1.0) * (uLid > -1e3 ? clamp((cameraPosition.y + vD.y - uLid) / vK.w * 1.5, 0.0, 1.0) : 1.0); float f = hazeF(vD); vec3 rgb; float a;',
        ' if (vK.x < 0.5 || vK.x > 3.5) { rgb = vC.rgb * d * (1.0 - f); a = 0.0; }',
        ' else { vec2 n2 = tx.gb * 2.0 - 1.0; n2 = vec2(vR.x * n2.x - vR.y * n2.y, vR.y * n2.x + vR.x * n2.y); float nz = sqrt(max(0.0, 1.0 - dot(n2, n2))); float li = clamp(dot(vec3(n2, nz), uSunV) * 0.6 + 0.4, 0.0, 1.0); vec3 lit = uAmb + uSun * li + vL * (0.5 + 0.5 * nz);',
        '  if (vK.x < 1.5) { rgb = vC.rgb * lit; a = d; }',
        // fire: orange where it is thick, red where it thins, dark crust between; white only in its first moment; then only its smoke
        '  else if (vK.x < 2.5) { float fold = smoothstep(0.30, 0.97, nz), fine = texture2D(tNoise, vN * 2.3 + 0.37).g, h = clamp(body * (0.80 + 0.42 * fold) + (fine - 0.5) * 0.34 - vK.y * vK.z * 0.92 + n2.y * 0.10, 0.0, 1.0), sm = 1.0 - smoothstep(0.03, 0.45, h);',
        // on the smallest setting it goes straight onto the screen: worked out as it will be seen, and laid over by its own thickness. Added as light, every thin rim of
        // it burnt as bright as its heart, and a fireball was a cut-out of flat yellow paper
        '#if defined( TONE_MAPPING )', ' vec3 seen = vec3(0.75, 0.075, 0.006) * smoothstep(0.02, 0.36, h) + vec3(1.05, 0.36, 0.020) * smoothstep(0.26, 0.66, h) + vec3(0.9, 0.85, 0.16) * smoothstep(0.55, 0.98, h) + vec3(0.8, 0.86, 0.5) * smoothstep(0.55, 1.0, h) * smoothstep(0.11, 0.0, vK.y);',
        ' float young = smoothstep(0.30, 0.04, vK.y); seen += vec3(0.95, 0.15, 0.012) * young * smoothstep(0.5, 0.0, h); sm *= 1.0 - young; seen = mix(seen * uFire * 2.5 * (1.0 - f) + vC.rgb * lit * sm, hazeC(vD), f * sm); float over = smoothstep(0.02, 0.75, d); gl_FragColor = vec4(linearToOutputTexel(vec4(toneMapping(seen), 1.0)).rgb * over, over);',
        '#else', ' vec3 fire = (vec3(1.5, 0.22, 0.02) * smoothstep(0.03, 0.40, h) + vec3(2.7, 0.98, 0.10) * smoothstep(0.32, 0.86, h) + vec3(3.4, 2.7, 1.5) * smoothstep(0.55, 0.95, h) * smoothstep(0.15, 0.0, vK.y)) * uFire; a = mix(0.6, 1.0, sm);',
        ' rgb = fire * (1.0 - f) + vC.rgb * lit * sm; rgb *= d; rgb = mix(rgb, hazeC(vD) * a * d, f * sm); gl_FragColor = vec4(rgb, a * d);', OUT, '#endif', ' return; }',
        '  else { rgb = vC.rgb * vN.x * (uAmb + uSun * li * 1.4 + vL * (0.16 + 0.30 * nz)); a = smoothstep(0.3, 0.6, tx.r) * step(0.01, vC.a); } rgb = mix(rgb, hazeC(vD), f) * a; }',
        ' gl_FragColor = vec4(rgb, a);', OUT, '}'].join('\n') }));
    PM = new T.Mesh(g, m); PM.frustumCulled = false; PM.renderOrder = 20; R.scene.add(PM); F.kit.sun = m.uniforms.uSun; F.kit.amb = m.uniforms.uAmb;
  }
  // p({ x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag, grav, tile, mode, look, rot, spin, stretch, fade, floor, wind, cool })
  // (a throw of water has a foot and a top: unless told otherwise it stands on the screen the way it flies)
  function along(o) { var e = R.camera.matrixWorld.elements, x = o.vx || 0, y = o.vy || 0, z = o.vz || 0; return Math.atan2(-(x * e[0] + y * e[1] + z * e[2]), x * e[4] + y * e[5] + z * e[6]); }
  function p(o) {
    var i = pI * S, d = PD; pI = (pI + 1) % PN; if (pI === 0) pWrap = true;
    d[i] = o.x; d[i + 1] = o.y; d[i + 2] = o.z; d[i + 3] = time + (o.delay || 0); d[i + 4] = o.vx || 0; d[i + 5] = o.vy || 0; d[i + 6] = o.vz || 0; d[i + 7] = o.life; d[i + 8] = o.r; d[i + 9] = o.g; d[i + 10] = o.b; d[i + 11] = o.a == null ? 1 : o.a;
    d[i + 12] = o.s0; d[i + 13] = o.s1 == null ? o.s0 : o.s1; d[i + 14] = o.rot != null ? o.rot : o.tile === SPLASH && !o.mode ? along(o) : Math.random() * 6.28; d[i + 15] = o.spin || 0; d[i + 16] = o.drag || 0; d[i + 17] = o.grav || 0; d[i + 18] = o.stretch || 0; d[i + 19] = (o.tile || 0) + 16 * (o.mode || 0) + 64 * (o.look || 0);
    d[i + 20] = o.fade || 0; d[i + 21] = o.floor == null ? -999 : o.floor; d[i + 22] = o.wind || 0; d[i + 23] = o.cool || 1.4; if (i < pLo) pLo = i; if (i > pHi) pHi = i;
  }
  F.p = p;

  // ================================================================== ribbons
  // a strip: points with a width and a colour. look 0: a soft glowing line · 1: the Big Light (churning core) · 2: smoke · 3: hard-cored lightning
  var RV = 5200, RD, RB, rN = 0, RG, RX, rI = 0, RSM, RS = 14;
  function buildRibbons() {
    RD = new Float32Array(RV * RS); RB = new T.InterleavedBuffer(RD, RS); RB.setUsage(T.DynamicDrawUsage); RG = new T.BufferGeometry(); RG.setAttribute('position', new T.InterleavedBufferAttribute(RB, 3, 0)); RG.setAttribute('aDir', new T.InterleavedBufferAttribute(RB, 3, 3)); RG.setAttribute('aCol', new T.InterleavedBufferAttribute(RB, 4, 6)); RG.setAttribute('aSd', new T.InterleavedBufferAttribute(RB, 4, 10));
    RX = new Uint16Array(RV * 3); RG.setIndex(new T.BufferAttribute(RX, 1)); RG.index.setUsage(T.DynamicDrawUsage);
    var m = blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni({ uT: F.time, uSun: { value: new T.Color() }, uAmb: { value: new T.Color() } }),
      vertexShader: ['attribute vec3 aDir; attribute vec4 aCol; attribute vec4 aSd; varying vec4 vC; varying vec4 vS; varying vec3 vD;', 'void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); vec3 d = mat3(viewMatrix) * aDir; vec3 sd = cross(d, mv.xyz); float l = length(sd); sd = l > 1e-5 ? sd / l : vec3(1.0, 0.0, 0.0);',
        // (one end of a strip may be behind the eye, and it may be nothing wide there: 0 / 0 is no number, and one such pixel makes a black hole in the glow)
        ' float arc = step(2.5, aSd.w), w = max(max(arc > 0.5 ? min(aSd.y * 2.4, 0.020 - mv.z * 0.024) : aSd.y, -mv.z * 0.0018), 1e-4); mv.xyz += sd * aSd.x * w; vC = aCol; vS = aSd; if (arc > 0.5) vS.y = w / max(-mv.z, 0.05) * 720.0; vC.a *= min(mix(4.0, 1.4, arc), aSd.y * (1.0 + 1.4 * arc) / w) * smoothstep(aSd.y * 1.2, aSd.y * 4.0 + 0.25, -mv.z); vD = position - cameraPosition; gl_Position = projectionMatrix * mv; }'].join('\n'),
      fragmentShader: ['uniform float uT; uniform sampler2D tNoise; uniform vec3 uSun; uniform vec3 uAmb; varying vec4 vC; varying vec4 vS; varying vec3 vD;', HAZE,
        'void main(){ float u = min(1.0, abs(vS.x)), f = hazeF(vD), a = 0.0, al = max(0.0, vC.a); vec3 c;',      // (at the rim of a very thin one the middle of the pixel lies outside it)
        ' if (vS.w < 0.5) { float g = 1.0 - u; g *= g; c = vC.rgb * g * al * (1.0 - f); }',
        ' else if (vS.w < 1.5) { float n = texture2D(tNoise, vec2(vS.z * 0.013 - uT * 2.1, vS.x * 0.22 + uT * 0.13)).r, n2 = texture2D(tNoise, vec2(vS.z * 0.04 - uT * 4.7, vS.x * 0.5 - uT * 0.31)).g, k = smoothstep(0.35, 1.0, vS.y) * smoothstep(0.016, 0.042, vS.y / max(length(vD), 0.5));',
        ' float core = smoothstep(0.42 + n * 0.12, 0.10, u), g = pow(max(0.0, 1.0 - u), 2.2); c = vC.rgb * g * (0.45 + 1.1 * n * n2 * 2.0) + (vC.rgb * 0.45 + 3.2) * core * (0.75 + 0.5 * n2);',
        // one that is broad in the picture is more than a white bar: its light runs in streaks, from its own deep colour to white-hot, and two strands wind round it. It covers what lies under it, or all of it would add up to white again
        ' if (k > 0.0) { float n3 = texture2D(tNoise, vec2(vS.z * 0.043 - uT * 6.1, vS.x * 0.9 + 0.37)).a, n4 = texture2D(tNoise, vec2(vS.z * 0.075 - uT * 8.7, vS.x * 0.5 - uT * 0.31)).g, h = n4 * 0.62 + n3 * 0.42 + 0.62 * (0.28 - u), body = smoothstep(0.80, 0.42, u + (n - 0.45) * 0.35), w1 = vS.z * 0.42 - uT * 31.0, w2 = w1 * 0.81 + 2.1;',
        '  float st = smoothstep(0.12, 0.02, abs(vS.x - 0.42 * sin(w1))) * (0.5 + 0.5 * cos(w1)) + smoothstep(0.10, 0.02, abs(vS.x + 0.50 * sin(w2))) * (0.5 + 0.5 * cos(w2));',
        '  vec3 b = mix(mix(vC.rgb * vec3(0.12, 0.05, 0.022), vC.rgb * vec3(0.34, 0.22, 0.10), smoothstep(0.18, 0.52, h)), vC.rgb * 0.3 + 1.9, smoothstep(0.50, 0.86, h)) + (vC.rgb * vec3(0.5, 0.4, 0.25) + 0.7) * st;',
        '  c = mix(c, b * body + vC.rgb * g * 0.12 * (1.0 - body), k); a = 0.94 * body * k * min(1.0, al); } c *= al * (1.0 - f * 0.7); }',
        ' else if (vS.w < 2.5) { float ag = (vS.w - 2.0) * 2.22, n = texture2D(tNoise, vec2(vS.z * 0.09, vS.x * 0.18 + vS.z * 0.013)).r, m = texture2D(tNoise, vec2(vS.z * 0.034 + uT * 0.02, vS.x * 0.10 - vS.z * 0.021)).g; a = smoothstep(0.0, 0.75 - 0.2 * ag, (1.0 - u) - (1.0 - n) * (0.45 + 0.5 * ag) - max(0.0, 0.62 - m) * 2.4 * ag) * al; c = mix(vC.rgb * (uAmb + uSun * (0.55 + 0.3 * vS.x)) * (0.72 + 0.56 * n), hazeC(vD), f) * a; }',
        // lightning is no tube: one hot thread that never runs straight, two thinner ones that leave it and come back, and the air between them only glows. (vS.y: half its width in the picture, in dots)
        ' else { float br = smoothstep(3.0, 10.0, vS.y), ed = max(0.055, 1.05 / max(vS.y, 1.0)); vec4 na = texture2D(tNoise, vec2(vS.z * 0.031, 0.137)), nb = texture2D(tNoise, vec2(vS.z * 0.113 + 0.31, 0.611));',
        '  float t0 = abs(vS.x - ((na.r - 0.43) * 0.9 + (nb.r - 0.43) * 0.5) * br), t1 = abs(vS.x - (na.g - 0.53) * 2.3 - (nb.g - 0.53) * 1.0), t2 = abs(vS.x + (na.a - 0.46) * 2.5 - (nb.a - 0.46) * 1.2);',
        '  float th = smoothstep(ed * 1.7, ed * 0.4, t0) * (0.62 + 0.75 * nb.b) + br * (smoothstep(ed * 0.9, ed * 0.2, t1) * smoothstep(0.22, 0.60, na.b) * 0.55 + smoothstep(ed * 0.8, ed * 0.2, t2) * smoothstep(0.20, 0.55, nb.b) * 0.40), g = max(0.0, 1.0 - t0 * 1.7), rim = 1.0 - u * u;',
        '  g *= g; c = (vC.rgb * (g * g * 0.55 + g * 0.10) * rim + (vC.rgb * 0.5 + 2.2) * th * smoothstep(0.0, 0.12, rim)) * al * (1.0 - f * 0.6); }',
        ' gl_FragColor = vec4(c, a);', OUT, '}'].join('\n') }));
    RSM = new T.Mesh(RG, m); RSM.frustumCulled = false; RSM.renderOrder = 21; R.scene.add(RSM);
  }
  // strip(points, n, width(i) or number, colour [r,g,b], alpha(i) or number, look): points is a flat array x,y,z,x,y,z...
  function strip(P, n, w, col, al, look, s0, ls) {
    if (n < 2 || rN + n * 2 > RV) return; var b = rN, len = s0 || 0, wf = typeof w === 'function', af = typeof al === 'function', lf = typeof look === 'function';
    for (var i = 0; i < n; i++) {
      var a = Math.max(0, i - 1) * 3, c = Math.min(n - 1, i + 1) * 3, k = i * 3, dx = P[c] - P[a], dy = P[c + 1] - P[a + 1], dz = P[c + 2] - P[a + 2], ww = wf ? w(i) : w, aa = af ? al(i) : al; if (i) len += Math.hypot(P[k] - P[k - 3], P[k + 1] - P[k - 2], P[k + 2] - P[k - 1]);
      for (var s = -1; s < 2; s += 2) { var o = rN * RS, d = RD; d[o] = P[k]; d[o + 1] = P[k + 1]; d[o + 2] = P[k + 2]; d[o + 3] = dx; d[o + 4] = dy; d[o + 5] = dz; d[o + 6] = col[0]; d[o + 7] = col[1]; d[o + 8] = col[2]; d[o + 9] = aa; d[o + 10] = s; d[o + 11] = ww; d[o + 12] = ls ? len * ls : len; d[o + 13] = lf ? look(i) : look; rN++; }
      if (i) { var v = b + i * 2; RX[rI++] = v - 2; RX[rI++] = v - 1; RX[rI++] = v; RX[rI++] = v - 1; RX[rI++] = v + 1; RX[rI++] = v; }
    }
  }
  F.strip = strip;
  var _two = new Float32Array(6);
  F.line = function (a, b, w, col, al, look) { _two[0] = a.x; _two[1] = a.y; _two[2] = a.z; _two[3] = b.x; _two[4] = b.y; _two[5] = b.z; strip(_two, 2, w, col, al, look || 0); };

  // a flame or jet: wide at a, gone at b
  var _fl = new Float32Array(18); F.flame = function (a, b, w, col, al, look) { for (var i = 0; i < 6; i++) { var u = i / 5; _fl[i * 3] = a.x + (b.x - a.x) * u; _fl[i * 3 + 1] = a.y + (b.y - a.y) * u; _fl[i * 3 + 2] = a.z + (b.z - a.z) * u; } strip(_fl, 6, function (i) { var u = i / 5; return w * (0.55 + 0.6 * Math.min(1, u * 5)) * (1 - 0.72 * u); }, col, function (i) { var u = i / 5; return al * (i ? 1 : 0.4) * (1 - u) * (1 - u * 0.3); }, look || 0); };

  // a shot in the air: rounded at the head, drawn out thin behind, and never a plank across the eye when it passes close
  var TW = [.25, 1, .92, .66, .38, .1], TA = [0, 1, .9, .55, .22, 0], TU = [0, .05, .2, .45, .72, 1]; F.tracer = function (a, b, w, col, look) {
    var c = R.camera.position, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, q = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy + (c.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz + 1e-6))), k = Math.max(0, Math.min(1, (Math.hypot(a.x + dx * q - c.x, a.y + dy * q - c.y, a.z + dz * q - c.z) - .9) / 3.6)); if (k <= 0) return;
    for (var i = 0; i < 6; i++) { _fl[i * 3] = a.x + dx * TU[i]; _fl[i * 3 + 1] = a.y + dy * TU[i]; _fl[i * 3 + 2] = a.z + dz * TU[i]; } strip(_fl, 6, function (i) { return w * TW[i]; }, col, function (i) { return k * TA[i]; }, look || 0); };

  // ---- trails: a line left behind something. t = F.trail({ col, w, life, n, look, a }); t.add(x, y, z, k); t.end() lets it fade away
  var trails = [];
  F.trail = function (o) {
    var n = o.n || 26, t = { P: new Float32Array(n * 3), B: new Float32Array(n), K: new Float32Array(n), c: 0, s0: 0, sd: rnd(0, 40), n: n, o: o, live: true, gap: o.gap || 0.02, last: -9, x: 0, y: 0, z: 0 };
    t.add = function (x, y, z, k) { // the newest point always sits on the thing itself; a new one is kept when the last is old enough
      if (t.c && Math.abs(t.P[t.c * 3 - 3] - x) + Math.abs(t.P[t.c * 3 - 2] - y) + Math.abs(t.P[t.c * 3 - 1] - z) > 22) t.c = 0; var keep = time - t.last > t.gap || !t.c; if (keep) { if (t.c >= n) lose(t); t.c++; t.last = time; } var i = t.c - 1; t.P[i * 3] = x; t.P[i * 3 + 1] = y; t.P[i * 3 + 2] = z; t.B[i] = time; t.K[i] = k == null ? 1 : k; };
    t.end = function () { t.live = false; }; t.cut = function () { t.c = 0; }; trails.push(t); return t;
  };
  // its oldest point goes; how long it was is kept, or the pattern along it would slide
  function lose(t) { var P = t.P; if (t.c > 1) t.s0 += Math.hypot(P[3] - P[0], P[4] - P[1], P[5] - P[2]); P.copyWithin(0, 3); t.B.copyWithin(0, 1); t.K.copyWithin(0, 1); t.c--; }
  // how old a point is, 0..1. (Never below 0: B keeps only seven digits, so the newest one may lie a hair in the future, and the root of that is no number)
  function old(t, j, L) { return Math.max(0, time - t.B[j]) / L; }
  // smoke does not stay where it was laid: it curls, a little more every moment, and rises
  var curl = new Float32Array(180); function curled(t, L, w) { var P = t.P, n = t.c, i, j, u, a, h; if (curl.length < n * 3) curl = new Float32Array(n * 3); for (i = 0; i < n; i++) { j = i * 3; u = Math.min(1, old(t, i, L)); a = w * 2.3 * u * (1.2 - .4 * u); h = t.B[i] * 5.2 + t.sd; curl[j] = P[j] + Math.sin(h * 1.7 + u * 2) * a; curl[j + 1] = P[j + 1] + Math.sin(h * 1.13 + 1.3 - u) * a * .8 + u * u * w * 1.6; curl[j + 2] = P[j + 2] + Math.cos(h * 1.41 + u) * a; } return curl; }
  // (o.near: metres from the eye within which it thins out: what runs past the camera is not to stand before the one who makes it)
  function away(t, j, n) { var c = R.camera.position, x = t.P[j * 3] - c.x, y = t.P[j * 3 + 1] - c.y, z = t.P[j * 3 + 2] - c.z; return M.smooth((Math.sqrt(x * x + y * y + z * z) - .5) / n); }
  function drawTrails() {
    for (var i = trails.length - 1; i >= 0; i--) {
      var t = trails[i], o = t.o, L = o.life; while (t.c && time - t.B[0] > L) lose(t); if (!t.c && !t.live) { trails.splice(i, 1); continue; } if (t.c < 2) continue;
      strip(o.look === 2 ? curled(t, L, o.w) : t.P, t.c, function (j) { var u = old(t, j, L); return o.look === 2 ? o.w * (0.35 + 2.3 * Math.sqrt(u)) * (1 + (o.w < .3 ? .42 * Math.min(1, u * 5) * Math.sin(t.B[j] * 47 + t.sd) : 0)) : o.w * (1 - u * 0.75) * (0.3 + 0.7 * t.K[j]); }, o.col, function (j) { var u = old(t, j, L); return (o.a == null ? 1 : o.a) * t.K[j] * (1 - u) * (o.look === 2 ? Math.min(1, u * 14) : 1) * (o.near ? away(t, j, o.near) : 1); }, o.look === 2 ? function (j) { return 2 + .45 * Math.min(1, old(t, j, L)); } : o.look || 0, t.s0, o.look === 2 && o.w < .3 ? .4 / o.w : 0);   // (thin smoke is thick here and thin there, and its folds are as small as it is)
    }
  }

  // ---- lightning. F.bolt(a, b, { w, life, col, jag, fork, flick }): a to b, broken by halving; forks peel off it
  var bolts = [], _bp = V(), _bq = V(), _br = V();
  function jagged(a, b, jag, lev) {
    var n = (1 << lev) + 1, P = new Float32Array(n * 3), i, st; P[0] = a.x; P[1] = a.y; P[2] = a.z; P[(n - 1) * 3] = b.x; P[(n - 1) * 3 + 1] = b.y; P[(n - 1) * 3 + 2] = b.z; var L = a.distanceTo(b) * jag;
    for (st = n - 1; st > 1; st >>= 1, L *= 0.52) for (i = 0; i + st < n; i += st) { var m = i + (st >> 1), p0 = i * 3, p1 = (i + st) * 3; P[m * 3] = (P[p0] + P[p1]) / 2 + rnd(-L, L); P[m * 3 + 1] = (P[p0 + 1] + P[p1 + 1]) / 2 + rnd(-L, L); P[m * 3 + 2] = (P[p0 + 2] + P[p1 + 2]) / 2 + rnd(-L, L); } return P;
  }
  F.bolt = function (a, b, o) { o = o || {}; if (bolts.length > 40) bolts.shift(); var B = { a: a.clone(), b: b.clone(), w: o.w || 0.16, life: o.life || 0.16, col: o.col || [1.1, 2.0, 4.2], jag: o.jag || 0.16, fork: o.fork || 0, flick: o.flick || 0.045, lev: o.lev || (a.distanceTo(b) > 60 ? 6 : 4), t: 0, nt: 0, S: [], k: o.k || 1, thin: o.thin, near: o.near == null ? a.distanceTo(b) > 110 ? 30 : 0 : o.near, bend: o.bend == null ? .22 : o.bend, back: o.back }; bolts.push(B); return B; };   // thin: how fine it is at the b end (a bolt held in a fist next to the eye)
  // near: metres before its end from which the joints are small: out of the clouds in great strides, into a fist in short ones · bend: how far out of line it is where they begin
  // back: it comes out of b (the fist), so its forks point away from there
  function fine(B) {
    var L = B.a.distanceTo(B.b), k = B.near / L; if (k > .45) return jagged(B.a, B.b, B.jag, B.lev); _bp.lerpVectors(B.b, B.a, k); k = B.near * B.bend; _bp.x += rnd(-k, k); _bp.z += rnd(-k, k);
    var p = jagged(B.a, _bp, B.jag, B.lev), q = jagged(_bp, B.b, B.jag * 1.05, 5), P = new Float32Array(p.length + q.length - 3); P.set(p); P.set(q.subarray(3), p.length); return P;
  }
  // a fork leaves its stem at a slant, never across it, and thins out to nothing
  function fork(B, st, w) {
    var P = st.P, n = P.length / 3, j = 1 + Math.floor(Math.random() * (n - 2)); _bp.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); _bq.subVectors(B.b, B.a); var L = _bq.length(), left = _br.subVectors(B.b, _bp).length(); if (B.back) _bq.negate();
    _bq.normalize().add(_br.set(rnd(-.75, .75), rnd(-.6, .45), rnd(-.75, .75))).normalize().multiplyScalar(Math.min(L * rnd(0.10, 0.34), left * rnd(0.35, 0.8)) * (w < .4 ? .6 : 1)).add(_bp); B.S.push({ P: jagged(_bp, _bq, B.jag * 1.2, Math.max(2, B.lev - 2)), w: w, s: rnd(0, 90), k: Math.random() });
  }
  // thick and thin along the way
  function knot(q, j) { var h = Math.sin(j * 12.99 + q.k * 78.2) * 437.5; return .62 + .66 * (h - Math.floor(h)); }
  function drawBolts(dt) {
    for (var i = bolts.length - 1; i >= 0; i--) {
      var B = bolts[i]; B.t += dt; if (B.t > B.life) { bolts.splice(i, 1); continue; }
      if (B.t >= B.nt) { B.nt = B.t + B.flick; B.S = [{ P: B.near ? fine(B) : jagged(B.a, B.b, B.jag, B.lev), w: 1, s: rnd(0, 90), k: Math.random() }]; for (var f = 0; f < B.fork; f++) fork(B, B.S[f > 2 && f % 2 ? 1 + f % (B.S.length - 1) : 0], f > 2 && f % 2 ? .28 : .5); }
      var al = B.k * (1 - B.t / B.life) * rnd(0.75, 1.1); for (var s = 0; s < B.S.length; s++) { var q = B.S[s], m = q.P.length / 3, fk = s > 0; strip(q.P, m, fk ? function (j) { return B.w * q.w * knot(q, j) * (1 - j / (m - 1) * 0.92); } : B.thin ? function (j) { var u = 1 - j / (m - 1); return B.w * (B.thin + (1 - B.thin) * Math.min(1, u * u * 5)); } : function (j) { var u = j / (m - 1); return B.w * knot(q, j) * (1.1 - .3 * u) * Math.min(1, .2 + (1 - u) * 5); }, B.col, fk ? function (j) { return al * 0.85 * (1 - j / (m - 1) * .8); } : B.thin ? function (j) { return al * (.4 + .6 * Math.min(1, (1 - j / (m - 1)) * 4)); } : al, 3, q.s); }
    }
  }
  // ---- tracers: short bright darts that really cross the air
  var darts = [];
  F.dart = function (a, b, o) { o = o || {}; var L = a.distanceTo(b); if (L < 0.5) return; darts.push({ a: a.clone(), d: b.clone().sub(a).divideScalar(L), L: L, t: 0, sp: o.speed || 260, len: o.len || 5, w: o.w || 0.05, col: o.col || [6, 3.6, 1.3] }); if (darts.length > 60) darts.shift(); };
  function drawDarts(dt) { for (var i = darts.length - 1; i >= 0; i--) { var d = darts[i]; d.t += dt * d.sp; var h = Math.min(d.L, d.t), t = Math.max(0, d.t - d.len); if (t >= d.L) { darts.splice(i, 1); continue; } _bp.copy(d.a).addScaledVector(d.d, t); _bq.copy(d.a).addScaledVector(d.d, h); F.tracer(_bq, _bp, d.w, d.col, 0); } }

  // ================================================================== light in the air: cones, and halos round lamps
  var CN = 48, CG, CP, cones = [], CMX = 0;
  // Who stands in the light: the body most in a small beam's way throws its shadow on through it; light in the air never paints out whoever stands
  // behind it; and a lamp that shines on the hero really lights that side (lit: one of the pool's lights, a step away toward the lamp)
  var BD = [], BDN = 0, HERO = { value: new T.Vector4(0, -1e4, 0, 1) }, HEROH = { value: 1.9 }, lit = { pos: V(), k: 0, col: [1, 1, 1], r: 4.2, first: true }, litC = null, wayR = 0, wayA = 0;
  function standing(p, r, h) { var b = BD[BDN] || (BD[BDN] = {}); b.x = p.x; b.y = p.y; b.z = p.z; b.r = r; b.h = h; BDN++; }
  function bodies() {
    var G = SR.G, P = G && G.player, i, f, big; BDN = 0; HERO.value.y = -1e4; if (!P || !P.actor || !P.actor.root || !P.actor.root.visible) return;
    big = P.kind === 'kettle'; standing(P.actor.root.position, big ? .5 : .32, big ? 2.3 : 1.85); HERO.value.set(BD[0].x, BD[0].y, BD[0].z, big ? 1.1 : .85); HEROH.value = BD[0].h;
    for (i = 0; i < G.actors.length && BDN < 26; i++) { f = G.actors[i]; if (f.a && f.a.bones && f.a.root.visible && !f.ghost) standing(f.a.root.position, f.rag ? .45 : .3, f.rag ? .5 : 1.75); }
  }
  // how squarely a body stands in a beam, 0..1 (wayA: how far from the lamp, wayR: how far from the beam's middle)
  function inWay(c, b) {
    var x = b.x - c.pos.x, z = b.z - c.pos.z, h = Math.sqrt(c.dir.x * c.dir.x + c.dir.z * c.dir.z); if (h < .5) return 0; var y = M.clamp(c.pos.y + c.dir.y / h * Math.sqrt(x * x + z * z), b.y + .15, b.y + b.h - .15) - c.pos.y, a = x * c.dir.x + y * c.dir.y + z * c.dir.z;
    if (a < .5 || a > c.len) return 0; wayA = a; wayR = Math.sqrt(Math.max(0, x * x + y * y + z * z - a * a)); return M.sat((c.spread * a + b.r - wayR) / (b.r * 2));
  }
  function buildCones() {
    // the shell only says where the eye enters the beam; what is seen is the light added up along the way through it
    var seg = 28, g = new T.InstancedBufferGeometry(), v = [], ix = [], i; for (i = 0; i <= seg; i++) { var a = i / seg * 6.2832; v.push(Math.cos(a), Math.sin(a), 0, Math.cos(a), Math.sin(a), 1); if (i) { var k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); CP = new Float32Array(CN * 16); var b = new T.InstancedInterleavedBuffer(CP, 16); b.setUsage(T.DynamicDrawUsage); for (i = 0; i < 4; i++) g.setAttribute('c' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.instanceCount = 0; CG = g; CG.buf = b;
    var m = blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni({ uT: F.time, uHero: HERO, uHeroH: HEROH }),
      vertexShader: ['attribute vec4 c0; attribute vec4 c1; attribute vec4 c2; attribute vec4 c3; varying vec4 vB; varying float vBy; varying vec3 vP; varying vec3 vN; varying vec3 vO; varying vec3 vC; varying vec3 vW; varying vec3 vA; varying vec2 vS;', 'void main(){ vec3 n = normalize(c1.xyz), b = normalize(cross(abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), w = cross(n, b); float r = c1.w * (position.z + 0.004) * 1.004; vec3 o = (b * position.x + w * position.y); vec3 q = n * position.z + o * r; vec3 p = c0.xyz + q * c0.w;',
        ' vN = o - n * c1.w; vP = p - cameraPosition; vO = q; vA = n; vS = vec2(c1.w, c0.w); vC = c2.rgb; vB = c3; vBy = c2.w; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }'].join('\n'),
      fragmentShader: ['varying vec3 vP; varying vec3 vN; varying vec3 vO; varying vec3 vC; varying vec3 vW; varying vec3 vA; varying vec2 vS; uniform sampler2D tNoise; uniform float uT; uniform float uLid; uniform vec4 uHero; uniform float uHeroH; varying vec4 vB; varying float vBy;', HAZE, SEE,
        'float body(vec3 p, vec2 c, float r, float y0, float y1, float m){ float w = smoothstep(y0 + 0.06 * m, y0 + 0.40 * m, p.y); return (1.0 - smoothstep(r * mix(0.34, 0.92, w), r * mix(0.62, 1.0, w), length(p.xz - c))) * step(y0 - 0.15 * m, p.y) * (1.0 - smoothstep(y1 + 0.15 * m, y1 + 0.35 * m, p.y)); }',
        'void main(){ vec3 d = normalize(vP), n = normalize(vA); if (dot(d, vN) > 0.0) discard; float K = 1.0 + vS.x * vS.x, dn = dot(d, n), on = dot(vO, n), A = 1.0 - K * dn * dn, B = dot(vO, d) - K * on * dn;',   // everything in lengths of the beam
        ' float s = A > 1e-4 ? max(0.0, -2.0 * B / A) : 9.0; if (dn > 1e-3) s = min(s, (1.0 - on) / dn); s = min(s, 2.0); if (d.y < -1e-4 && uLid > -1e3) s = min(s, max(0.0, (uLid - cameraPosition.y) / d.y - length(vP)) / vS.y); float far = solid() / max(-(viewMatrix * vec4(d, 0.0)).z, 0.05); s = min(s, max(0.0, far - length(vP)) / vS.y); float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5), sum = 0.0;',
        ' for (int i = 0; i < 8; i++) { vec3 q = vO + d * s * (float(i) + 0.15 + 0.7 * j) / 8.0; float a = clamp(dot(q, n), 0.001, 1.0), r2 = max(0.0, dot(q, q) - a * a) / (vS.x * vS.x * a * a); float e = max(0.0, 1.0 - r2); float o = 1.0 - a; if (vB.z > 0.0) { float t = clamp(dot(vB.xy, q.xz) / max(dot(q.xz, q.xz), 1e-7), 0.0, 1.0), y = q.y * t; e *= 1.0 - 0.96 * step(t, 0.998) * (1.0 - smoothstep(0.75, 1.2, length(q.xz * t - vB.xy) / vB.z)) * smoothstep(vBy - 0.3 * vB.z, vBy, y) * (1.0 - smoothstep(vB.w - 0.3 * vB.z, vB.w + 0.3 * vB.z, y)); } sum += e * sqrt(e) * o * o * smoothstep(0.0, 0.75, o) / (a * a + 0.05 * a + 0.004); }',
        ' float wd = smoothstep(0.10, 0.24, vS.x), k = sum / 8.0 * s / vS.x * 0.17 * (1.0 - (dn > 0.0 ? mix(0.93, 0.80, wd) * smoothstep(0.60, 0.98, dn) : 0.60 * (1.0 - wd) * smoothstep(0.70, 0.99, -dn))); k *= 1.0 - 0.97 * (1.0 - wd) * smoothstep(0.950, 0.9990, dn); k = k / (1.0 + k * 0.95); float w = texture2D(tNoise, vW.xz * 0.021 + vec2(uT * 0.013, vW.y * 0.03)).r; vec3 c = vC * k * (0.55 + 0.9 * w) * (1.0 - hazeF(vP) * 0.5); float m = max(c.r, max(c.g, c.b)); if (m > 0.34) c *= (0.34 + (m - 0.34) / (1.0 + (m - 0.34) * 3.6)) / m; if (far < 200.0) { float me = body(cameraPosition + d * far, uHero.xz, uHero.w, uHero.y, uHero.y + uHeroH, 1.0); if (vB.z > 0.0) me = max(me, body(vO + d * (far - length(vP)) / vS.y, vB.xy, vB.z * 2.4, vBy, vB.w, 1.0 / vS.y)); c *= 1.0 - 0.88 * me; } gl_FragColor = vec4(c, 0.0);', OUT, '}'].join('\n') }));   // (whoever looks along a long beam from beside its lamp sees it run out, not end in a ball; and however strong the lamp, you can see through its light: past a third it grows slowly, and never to white)
    CMX = new T.Mesh(g, m); CMX.frustumCulled = false; CMX.renderOrder = 19; R.scene.add(CMX);
  }
  // c = F.cone({ pos, dir (Vector3s, kept by reference), len, spread (radius per metre), col [r,g,b], k }); c.k = 0 hides it; F.drop(c)
  F.coneK = 1; SR.on('atmos', function (a) { F.coneK = a.beams == null ? 1 : a.beams; F.lightK = a.flashK || 1; }); F.lightK = 1;   // how much a beam shows in this air
  F.cone = function (o) { o.k = o.k == null ? 1 : o.k; cones.push(o); return o; };
  F.drop = function (c) { var i = cones.indexOf(c); if (i >= 0) cones.splice(i, 1); i = halos.indexOf(c); if (i >= 0) halos.splice(i, 1); i = holds.indexOf(c); if (i >= 0) holds.splice(i, 1); };
  function drawCones(dt) { var n = 0, cam_ = R.camera.position, lb = null, lw = .03, w, j, b, bw; bodies(); for (var i = 0; i < cones.length && n < CN; i++) { var c = cones[i]; if (c.k < 0.004) continue; b = null; if (c.len < 80) { for (j = 0, bw = .08; j < BDN; j++) { w = inWay(c, BD[j]); if (!w) continue; if (!j) { var lv = w * c.k * (1 - .9 * SR.Clouds.k) * (1 - SR.Clouds.high) * Math.pow(1 - wayA / c.len, 1.5) * M.sat(1.15 - wayR / (c.spread * wayA + BD[0].r)); if (lv > lw) { lw = lv; lb = c; } } w *= Math.min(1, BD[j].r / (c.spread * wayA)); if (w > bw) { bw = w; b = BD[j]; } } } var o = n * 16, ex = cam_.x - c.pos.x, ey = cam_.y - c.pos.y, ez = cam_.z - c.pos.z, ea = ex * c.dir.x + ey * c.dir.y + ez * c.dir.z, er = Math.sqrt(Math.max(0, ex * ex + ey * ey + ez * ez - ea * ea)), out = ea > c.len ? 9 : ea < 0 ? Math.sqrt(er * er + ea * ea) : er - ea * c.spread, near = M.smooth((out - .05) / (c.len > 40 ? 2.5 + 1.8 * Math.max(0, ea) * c.spread : Math.min(1.7, c.len * .1))); if (near < .01) continue; // from inside it, or right beside it, a beam has no shape: a searchlight that comes your way is a glare, not a shaft
      CP[o] = c.pos.x; CP[o + 1] = c.pos.y; CP[o + 2] = c.pos.z; CP[o + 3] = c.len; CP[o + 4] = c.dir.x; CP[o + 5] = c.dir.y; CP[o + 6] = c.dir.z; CP[o + 7] = c.spread; var ck = c.k * F.coneK * near * (SR.G.cine ? .55 : 1); CP[o + 8] = c.col[0] * ck; CP[o + 9] = c.col[1] * ck; CP[o + 10] = c.col[2] * ck; if (b) { CP[o + 11] = (b.y - c.pos.y) / c.len; CP[o + 12] = (b.x - c.pos.x) / c.len; CP[o + 13] = (b.z - c.pos.z) / c.len; CP[o + 14] = b.r / c.len; CP[o + 15] = (b.y + b.h - c.pos.y) / c.len; } else CP[o + 14] = 0; n++; }
    if (lb !== litC && lit.k < .05) litC = lb; var want = litC && litC === lb ? Math.min(3.4, lw * 9) : 0; lit.k = M.damp(lit.k, want, want > lit.k ? 9 : 14, dt); if (litC && lit.k > .01) { b = BD[0]; lit.col[0] = litC.col[0] / litC.col[0]; lit.col[1] = litC.col[1] / litC.col[0]; lit.col[2] = litC.col[2] / litC.col[0]; lit.pos.set(litC.pos.x - b.x, litC.pos.y - b.y - b.h * .6, litC.pos.z - b.z); lit.pos.multiplyScalar(Math.min(1, (b.r + 1) / lit.pos.length())); lit.pos.x += b.x; lit.pos.y += b.y + b.h * .6; lit.pos.z += b.z; }
    CG.instanceCount = n; CMX.visible = n > 0; CG.buf.needsUpdate = true; }

  var HN = 360, HG, HP, HM, halos = [];
  function buildHalos() {
    var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); HP = new Float32Array(HN * 8); var b = new T.InstancedInterleavedBuffer(HP, 8); b.setUsage(T.DynamicDrawUsage); g.setAttribute('h0', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('h1', new T.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = 0; HG = g; HG.buf = b;
    // drawn a little toward the eye, so the lamp it belongs to does not cut it in half
    var m = blend(new T.ShaderMaterial({ uniforms: uni({ tMap: { value: F.sheet } }), vertexShader: 'attribute vec4 h0; attribute vec4 h1; varying vec2 vU; varying vec3 vC; varying vec3 vD; void main(){ vec4 mv = viewMatrix * vec4(h0.xyz, 1.0); float z = -mv.z, q = max(0.2, 1.0 - 0.45 * h0.w / max(z, 0.1)); mv.xyz *= q; float s = h0.w * (1.0 + z * h1.w) * q; mv.xy += position.xy * s; vU = position.xy * 2.0; vC = h1.rgb; vD = h0.xyz - cameraPosition; gl_Position = projectionMatrix * mv; }',
      fragmentShader: ['varying vec2 vU; varying vec3 vC; varying vec3 vD;', HAZE, 'void main(){ float r = length(vU); if (r > 1.0) discard; float q = 1.0 - r, hot = clamp((max(vC.r, max(vC.g, vC.b)) - 3.0) * 0.14, 0.0, 1.0), g = exp(-r * r * mix(26.0, 60.0, hot)) * 1.6 + q * q * q * mix(0.34, 0.13 * q, hot); gl_FragColor = vec4(vC * g * (1.0 - hazeF(vD) * 0.75), 0.0);', OUT, '}'].join('\n') }));
    HM = new T.Mesh(g, m); HM.frustumCulled = false; HM.renderOrder = 18; R.scene.add(HM);
  }
  // h = F.halo({ pos, s: size, col, k, far: how much it grows with distance, max: the most it grows to, flick }): a lamp's glow
  F.halo = function (o) { o.k = o.k == null ? 1 : o.k; halos.push(o); return o; };
  function drawHalos() { var n = 0, c = R.camera.position; for (var i = 0; i < halos.length && n < HN; i++) { var h = halos[i]; if (h.k < 0.004) continue; var dx = h.pos.x - c.x, dz = h.pos.z - c.z, dy = h.pos.y - c.y, d = Math.sqrt(dx * dx + dy * dy + dz * dz), far = h.far || 0; if (h.max && h.s * (1 + d * far) > h.max) far = Math.max(0, (h.max / h.s - 1) / d); if (h.s * (1 + d * far) < d * .0012) continue; var k = h.k; if (h.flick) k *= 1 - h.flick * M.noise2(time * 9 + i * 7.3, i * 3.1); var o = n * 8; HP[o] = h.pos.x; HP[o + 1] = h.pos.y; HP[o + 2] = h.pos.z; HP[o + 3] = h.s; HP[o + 4] = h.col[0] * k; HP[o + 5] = h.col[1] * k; HP[o + 6] = h.col[2] * k; HP[o + 7] = far; n++; } HG.instanceCount = n; HM.visible = n > 0; HG.buf.needsUpdate = true; }

  // ================================================================== marks on the ground
  var MN = 96, MG, MPb, MM, mI = 0;
  function buildMarks() {
    var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); MPb = new Float32Array(MN * 12); for (var i = 0; i < MN; i++) MPb[i * 12 + 7] = -1e4; var b = new T.InstancedInterleavedBuffer(MPb, 12); b.setUsage(T.DynamicDrawUsage); for (i = 0; i < 3; i++) g.setAttribute('m' + i, new T.InterleavedBufferAttribute(b, 4, i * 4)); g.instanceCount = MN; MG = g; MG.buf = b;
    var m = blend(new T.ShaderMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: uni({ tMap: { value: F.sheet }, tBlow: { value: F.blow }, uT: F.time }),
      // (drawn a hand's breadth toward the eye, or the stones that stand proud of a wall would cut it off)
      vertexShader: ['attribute vec4 m0; attribute vec4 m1; attribute vec4 m2; uniform float uT; varying vec2 vU; varying vec4 vK; varying vec3 vD; varying vec4 vP; varying vec2 vL;',
        'void main(){ float t = uT - m1.w; vec3 n = normalize(m1.xyz), b = normalize(cross(abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), w = cross(n, b); float c = cos(m2.x), s = sin(m2.x); vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y); vec3 p = m0.xyz + (b * q.x + w * q.y) * m0.w; float tile = floor(m2.y);',
        ' vU = (vec2(mod(tile, 4.0), 3.0 - floor(tile / 4.0)) + position.xy * 0.96 + 0.5) * 0.25; vK = vec4(t, m2.z, m2.w, fract(m2.y)); vP = vec4(position.xy * 2.0, m0.w * 0.5, m2.x * 7.0); vD = p - cameraPosition; vec3 l = abs(n.y) > 0.9 ? vec3(-0.4, 0.0, 0.8) : vec3(0.25, 0.9, 0.0); vec2 lq = vec2(dot(l, b), dot(l, w)); vL = vec2(c * lq.x + s * lq.y, c * lq.y - s * lq.x);',
        ' vec4 e = viewMatrix * vec4(p, 1.0); float L = length(e.xyz); e.xyz *= 1.0 - min(mix(0.22, 0.07, abs(n.y)), L * 0.2) / L; gl_Position = projectionMatrix * e; if (t < 0.0 || t > m2.z) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }'].join('\n'),
      // two kinds. Fire: the place glows, cools from its rim inward in blotches, a few embers outlive it, and what is left is soot. A blow (hot below 0): broken stone,
      // from assets/fx/blow.webp (tools/fx/blow.py), lit from above. (Paler than what it lies on is a cover of less than nothing; the plain screen of Low cannot do
      // that, and has the dark half of it alone.) On wood and iron a blow leaves only its smudge
      fragmentShader: ['uniform sampler2D tMap; uniform sampler2D tNoise; uniform sampler2D tBlow; uniform float uT; varying vec2 vU; varying vec4 vK; varying vec3 vD; varying vec4 vP; varying vec2 vL;', HAZE, 'vec2 h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract(vec2(p.x + p.y, p.x * 3.7 + p.y) * vec2(p.y * 95.7, p.x * 71.3)); }',
        'void main(){ float d = texture2D(tMap, vU).r, t = vK.x, life = (1.0 - smoothstep(0.7, 1.0, t / vK.y)) * (1.0 - hazeF(vD)), a = 0.0; vec2 P = vP.xy * vP.z + vP.w; vec4 n = texture2D(tNoise, P * 0.21), m = texture2D(tNoise, P * 0.83 + 0.37); vec3 hot = vec3(0.0); float px = 0.7 * length(fwidth(P));',
        ' if (vK.z >= 0.0) { a = d * 0.82 * life; float k = min(1.0, vK.z * 1.5) * (d * 1.45 - 0.30 + (n.g - 0.5) * 1.3 + (m.g - 0.5) * 1.1) * exp(-t * 1.6) - 0.10 * t, g = max(0.0, k - 0.22); hot = mix(vec3(2.6, 0.30, 0.03), vec3(7.5, 2.5, 0.42), min(1.0, g * 1.4)) * g * g * 1.1 * d;',
        '  if (vK.z > 0.0 && t < 9.0) { vec2 c = floor(P * 2.6), h = h2(c), e = c + 0.15 + 0.7 * h2(c + 17.0); float r = max(0.012 + 0.012 * h.y, px), on = step(0.62, h.x + (n.g - 0.5) * 0.9) * smoothstep(0.0, 1.0, (0.8 + 6.0 * h.y * h.y - t) * 0.7) * (0.65 + 0.35 * sin(uT * (3.0 + 6.0 * h.y) + h.x * 40.0)); hot += vec3(6.0, 1.35, 0.17) * on * min(1.0, 0.016 / r) * (1.0 - smoothstep(r * 0.4, r, length(P * 2.6 - e) / 2.6)) * smoothstep(0.25, 0.6, d) * min(1.0, vK.z * 1.6) * life; } }',
        ' else if (vK.w > 0.25) a = d * -vK.z * life;',
        ' else { vec3 q = texture2D(tBlow, vec2(0.25 + 0.25 * vP.x + 0.5 * step(0.5, fract(vP.w * 0.473)), 0.5 + 0.5 * vP.y)).rgb * 2.0 - 1.0; a = (1.0 - max(0.12, 1.0 + 2.1 * dot(q.xy, vL)) * (1.0 + q.z * (q.z < 0.0 ? 0.92 : 0.85))) * min(1.0, -vK.z * 1.9) * life;', '#ifdef TONE_MAPPING', ' a *= 1.3;', '#endif', ' }',
        ' float s = max(a, 0.0); gl_FragColor = vec4(hot + vec3(0.008, 0.007, 0.006) * s, s);', OUT, '#ifndef TONE_MAPPING', ' if (a < 0.0) gl_FragColor = vec4(0.0, 0.0, 0.0, a);', '#endif', '}'].join('\n') }));
    MM = new T.Mesh(g, m); MM.frustumCulled = false; MM.renderOrder = 3; R.scene.add(MM);
  }
  // a big one is no larger than what it is on: soot does not hang in the air past the edge of a wall
  var _mn = V(), _mb = V(), _mw = V(), MNW = { noWater: true };
  function fits(x, y, z, size) { _mb.set(Math.abs(_mn.y) > .9 ? 1 : 0, Math.abs(_mn.y) > .9 ? 0 : 1, 0).cross(_mn).normalize(); _mw.crossVectors(_mn, _mb); for (var k = 0; k < 4; k++, size *= .74) { for (var i = 0, r = size * .4; i < 4; i++) { var a = i < 2 ? _mb : _mw, s = i & 1 ? r : -r; if (!SR.W.ray(x + _mn.x * .5 + a.x * s, y + _mn.y * .5 + a.y * s, z + _mn.z * .5 + a.z * s, -_mn.x, -_mn.y, -_mn.z, 1.1, MNW)) break; } if (i === 4) break; } return size; }
  // F.mark(place, way up, size, hot, life, mat): hot 0…1 for fire, below 0 for a blow; mat = what it is on, if that is known
  F.mark = function (x, y, z, nx, ny, nz, size, hot, life, mat) { if (size > 1.1 && SR.W) { _mn.set(nx, ny, nz).normalize(); size = fits(x, y, z, size); } var o = mI * 12, d = MPb; mI = (mI + 1) % MN; d[o] = x + nx * 0.02; d[o + 1] = y + ny * 0.02; d[o + 2] = z + nz * 0.02; d[o + 3] = size; d[o + 4] = nx; d[o + 5] = ny; d[o + 6] = nz; d[o + 7] = time; d[o + 8] = Math.random() * 6.28; d[o + 9] = SCORCH + (!F.blow || mat === 'wood' || mat === 'metal' || mat === 'cloth' ? .5 : 0); d[o + 10] = life || 26; d[o + 11] = hot == null ? 1 : hot; MG.buf.needsUpdate = true; };

  // ---- the ground under whoever is near it: a soft dark patch where they touch it and, wherever there is baked light (the mine, the boathouse, the quays), the shadow
  // their body throws away from it. The box of baked light knows for every spot which way its light comes from, so this costs one look into it for each person and no
  // shadow map: it works on Low too, turns and grows as they walk past a lamp, and has their own two feet in it. (In the air the patch says how high you are.)
  var BN = 192, BM, bP, bH, bF, bS; F.blobs = [];
  function buildBlobs() {
    var g = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(2, 2); pl.rotateX(-Math.PI / 2); g.index = pl.index; g.setAttribute('position', pl.attributes.position);
    [['iP', 4], ['iH', 2], ['iF', 4], ['iS', 3]].forEach(function (q, i) { var at = new T.InstancedBufferAttribute(new Float32Array(BN * q[1]), q[1]); at.setUsage(T.DynamicDrawUsage); g.setAttribute(q[0], at); if (i === 0) bP = at; else if (i === 1) bH = at; else if (i === 2) bF = at; else bS = at; });
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: Object.assign({ uK: { value: new T.Vector2(R.q.shadow ? .62 : .8, R.post ? 1 : .68) } }, R.vol),
      vertexShader: ['precision highp sampler3D; uniform sampler3D tVolA, tVolB; uniform vec4 uVolO; uniform vec3 uVolS; uniform float uVolK; attribute vec4 iP, iF; attribute vec2 iH; attribute vec3 iS;',
        'varying vec2 vC; varying vec4 vS; varying vec4 vF; varying float vK;',
        'void main(){ vec3 q = iP.xyz + vec3( 0.0, iH.x * 0.5, 0.0 ), v = ( q - uVolO.xyz ) * uVolS; float k = 0.0, L = 0.0, r = iP.w * 0.5, w = r; vec2 aw = vec2( 0.0, 1.0 );',
        ' if ( iH.x > 0.0 && uVolO.w > 0.5 && v == clamp( v, 0.0, 1.0 ) ) { vec3 d = texture( tVolB, v ).xyz * 2.0 - 1.0, c = texture( tVolA, v ).rgb; c *= c * 4.0 * uVolK; float h = length( d.xz );',
        '  k = ( 1.0 - pow( 1.0 - clamp( length( d ), 0.0, 1.0 ), 2.6 ) ) * smoothstep( 0.006, 0.06, dot( c, vec3( 0.3, 0.59, 0.11 ) ) ); if ( h > 1e-3 ) aw = - d.xz / h; L = iH.x * min( 1.7, 1.3 * h / max( d.y, 0.05 ) ); w = max( r, 0.62 * iH.y ); }',
        ' vec2 sd = vec2( aw.y, - aw.x ), u = vec2( position.x * w, mix( - r, max( r, L * 0.95 + 0.35 ), position.z * 0.5 + 0.5 ) ); vC = u; vS = vec4( r, L, iH.y, k ); vF = vec4( dot( iF.xy, sd ), dot( iF.xy, aw ), dot( iF.zw, sd ), dot( iF.zw, aw ) );',
        ' vK = iS.z; vec2 o = sd * u.x + aw * u.y; vec4 e = viewMatrix * vec4( iP.x + o.x, iP.y + 0.03 + dot( iS.xy, o ), iP.z + o.y, 1.0 ); vS.w *= 1.0 - smoothstep( 22.0, 42.0, - e.z ); gl_Position = projectionMatrix * e; }'].join('\n'),
      fragmentShader: ['uniform vec2 uK; varying vec2 vC; varying vec4 vS; varying vec4 vF;',
        'varying float vK; float seg( vec2 p, vec2 a, vec2 b ){ p -= a; b -= a; return length( p - b * clamp( dot( p, b ) / max( dot( b, b ), 1e-4 ), 0.0, 1.0 ) ); }',
        'void main(){ float q = clamp( 1.0 - length( vC ) / vS.x, 0.0, 1.0 ), a = uK.x * q * ( 1.5 - 0.5 * q );',
        ' if ( vS.w > 0.01 ) { float L = vS.y, z = vS.z, d = min( seg( vC, vF.xy, vec2( 0.09 * z, L * 0.5 ) ), seg( vC, vF.zw, vec2( - 0.09 * z, L * 0.5 ) ) ) - 0.085 * z;',
        '  d = min( d, seg( vC, vec2( 0.0, L * 0.55 ), vec2( 0.0, L * 0.76 ) ) - 0.21 * z ); d = min( d, length( vC - vec2( 0.0, L * 0.93 ) ) - 0.12 * z );',
        '  float t = clamp( vC.y / max( L, 0.3 ), 0.0, 1.0 ), s = ( 0.05 + 0.17 * t ) * z; a = 1.0 - ( 1.0 - a ) * ( 1.0 - vS.w * ( 0.86 - 0.42 * t ) * ( 1.0 - smoothstep( - s, s, d ) ) ); }',
        ' a *= vK; if ( a < 0.004 ) discard; gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 - pow( 1.0 - a, uK.y ) ); }'].join('\n') });
    BM = new T.Mesh(g, m); BM.frustumCulled = false; BM.renderOrder = 2; g.instanceCount = 0; R.scene.add(BM);
  }
  // F.blob(x, y (ground), z, width of the patch, height of whoever stands there (none: only the patch), how broad (1: a person), their body): asked for every frame by whoever wants one
  // (gx, gz: the slope it lies on; k: how strong, 1 for someone standing)
  F.blob = function (x, y, z, s, tall, wide, body, gx, gz, k) {
    var b = F.blobs, B = body && body.bones, l = B && B.foot_l, r = B && B.foot_r, o = body && body.root; b.push(x, y, z, s, tall || 0, wide || 1);
    if (tall && l && r && o) { l = l.matrixWorld.elements; r = r.matrixWorld.elements; o = o.matrixWorld.elements; b.push(l[12] - o[12], l[14] - o[14], r[12] - o[12], r[14] - o[14]); } else b.push(.1, 0, -.1, 0);
    b.push(gx || 0, gz || 0, k == null ? 1 : k);
  };
  // Someone lying there: a soft patch under the head, the chest, the hips, the knees, the feet and the hands, each on the ground as it
  // is drawn under it and tilted with it, weaker the further that part is off it. F.lie() looks at where they are (kept by whoever asks,
  // so a body that has stopped is looked at once); F.lying() draws what it saw, k from 0 to 1. (With real shadows, only a little.)
  var LIE = [['Head', .75, .13], ['spine_03', 1.2, .16], ['pelvis', 1.2, .16], ['calf_l', .72, .08], ['calf_r', .72, .08], ['foot_l', .6, .08], ['foot_r', .6, .08], ['hand_l', .45, .05], ['hand_r', .45, .05]], _lf = {};
  F.lie = function (B, y, into) {
    var out = into || [], W = SR.W, n = 0;
    function top(x, z, yr) { var g = W.floor(x, yr, z, _lf).y; return g > -1e3 ? g + W.rise(x, g, z) : -1e4; }
    LIE.forEach(function (p) {
      var bone = B[p[0]]; if (!bone) return;
      var e = bone.matrixWorld.elements, x = e[12], z = e[14], yr = Math.max(y, e[13]) + .3, g = top(x, z, yr); if (g < -1e3) return;
      var h = e[13] - g - p[2], k = M.sat(1 - (h - .12) / .6); if (!k) return;
      // (the slope from either side of it: at a ledge or beside a wall one side is nonsense, and the gentler one is taken)
      function side(dx, dz) { var a = (top(x + dx, z + dz, yr) - g) / .3, b = (g - top(x - dx, z - dz, yr)) / .3, s = Math.abs(a) < Math.abs(b) ? a : b; return Math.abs(s) > 1.2 ? 0 : s; }
      var q = out[n] || (out[n] = {}); n++; q.x = x; q.y = g; q.z = z; q.s = p[1]; q.gx = side(.3, 0); q.gz = side(0, .3); q.k = k;
    });
    out.length = n; return out;
  };
  F.lying = function (at, k) { k *= R.q.shadow ? .45 : 1; for (var i = 0; i < at.length; i++) { var q = at[i]; F.blob(q.x, q.y, q.z, q.s, 0, 1, null, q.gx, q.gz, q.k * k); } };
  function drawBlobs() {
    var b = F.blobs, n = Math.min(BN, b.length / 13), i, j; for (i = 0, j = 0; i < n; i++, j += 13) { bP.setXYZW(i, b[j], b[j + 1], b[j + 2], b[j + 3]); bH.setXY(i, b[j + 4], b[j + 5]); bF.setXYZW(i, b[j + 6], b[j + 7], b[j + 8], b[j + 9]); bS.setXYZ(i, b[j + 10], b[j + 11], b[j + 12]); }
    BM.geometry.instanceCount = n; BM.visible = n > 0; if (n) bP.needsUpdate = bH.needsUpdate = bF.needsUpdate = bS.needsUpdate = true; b.length = 0;
  }

  // ================================================================== moving lights: a few, shared
  var lamps = [], flashes = [], holds = [];
  function buildLights() { for (var i = 0; i < R.q.lights; i++) { var l = new T.PointLight(0xffffff, 0, 20, 2); l.position.set(0, -500, 0); R.scene.add(l); lamps.push(l); } }
  // Underground everything is close: a flash that is right over open water burns a tunnel out to white. So it looks about it, six ways, and goes by the room there is
  var SIX = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
  function roomFor(p, k) { var W = SR.W, d = 0, h; if (!W || !W.cave || k <= 6) return k; for (var j = 0; j < 6; j++) { h = W.ray(p.x, p.y, p.z, SIX[j][0], SIX[j][1], SIX[j][2], 12); d += h ? h.t : 12; } d /= 6; return Math.min(k, Math.max(6, .55 * d * d)); }
  F.light = function (pos, k, dur, col, range) { k = roomFor(pos, k); flashes.push({ pos: pos.clone(), k: k * F.lightK, t: 0, dur: dur, col: col || [1, 0.7, 0.4], r: range || 22 }); if (flashes.length > 14) flashes.shift(); };
  // a light that stays: { pos (by reference), k, col, r }. It gets a real lamp when it matters more than the others (own: the hero wears it, js/rig.js)
  F.hold = function (o) { holds.push(o); return o; };
  var _lc = [], FULL = 2.6;
  function driveLights(dt) {
    var c = R.camera.position, i; _lc.length = 0;
    for (i = flashes.length - 1; i >= 0; i--) { var f = flashes[i]; f.t += dt; if (f.t >= f.dur) { flashes.splice(i, 1); continue; } var u = 1 - f.t / f.dur; f.now = f.k * u * u; f.w = f.now * f.r / (8 + c.distanceTo(f.pos)); _lc.push(f); }
    for (i = 0; i < holds.length; i++) { var h = holds[i]; if (!(h.k > 0.01)) continue; h.now = h.k; h.w = h.k * h.r / (8 + c.distanceTo(h.pos)) * (h.first ? 6 : 1); _lc.push(h); }
    if (lit.k > .02) { lit.now = lit.k; lit.w = lit.k * lit.r / (8 + c.distanceTo(lit.pos)) * 3; _lc.push(lit); }
    _lc.sort(function (a, b) { return b.w - a.w; });
    // all of them together, where the hero is: more than so much, and every flash gives way a little (a lamp that stays does not)
    var P = SR.G && SR.G.player, me = P && P.cpos || c, sum = 0, cut; for (i = 0; i < Math.min(lamps.length, _lc.length); i++) { q = _lc[i]; if (q.dur) sum += q.now / (9 + me.distanceToSquared(q.pos)); } cut = sum > FULL ? FULL / sum : 1;
    for (i = 0; i < lamps.length; i++) { var l = lamps[i], q = _lc[i]; if (!q) { l.intensity = 0; continue; } l.position.copy(q.pos); l.color.setRGB(q.col[0], q.col[1], q.col[2]); l.intensity = q.now * (q.dur ? cut : 1) * Math.PI * 0.5; l.distance = q.r; l.decay = q.own ? 2.01 : 2; }
    for (i = 0; i < NL; i++) { q = _lc[i]; if (!q) { PC.value[i].set(0, 0, 0); continue; } PL.value[i].set(q.pos.x, q.pos.y, q.pos.z, q.r); PC.value[i].set(q.col[0], q.col[1], q.col[2]).multiplyScalar(q.now * .5 / Math.max(.3, F.lightK)); }
    var sp = F.spot; if (sp && sp.visible && sp.intensity > .01) { HL.value.set(sp.position.x, sp.position.y, sp.position.z, sp.intensity * .10); _bp.subVectors(sp.target.position, sp.position).normalize(); HD.value.set(_bp.x, _bp.y, _bp.z, Math.cos(sp.angle)); } else HL.value.w = 0;
  }

  // ================================================================== rain
  var RNM, rainU;
  function buildRain() {
    var n = R.q.rain, g = new T.InstancedBufferGeometry(), sd = new Float32Array(n * 3), rr = M.rng(3), i; for (i = 0; i < n * 3; i++) sd[i] = rr(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('sd', new T.InstancedBufferAttribute(sd, 3)); g.instanceCount = n;
    rainU = { uT: F.time, uCam: { value: V() }, uOff: { value: V() }, uVel: { value: V(0, -20, 0) }, uK: { value: 0 }, uAmb: { value: new T.Color() }, uSkyFog: R.fogU };
    var m = blend(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: rainU, vertexShader: ['attribute vec3 sd; uniform vec3 uCam; uniform vec3 uOff; uniform vec3 uVel; uniform float uK; varying float vA; varying float vX;', 'void main(){ vec3 box = vec3(46.0, 34.0, 46.0); vec3 p = mod(sd * box + uOff, box) - box * 0.5; float r = length(p); vec3 w = uCam + p; vec3 a = w - uVel * (0.012 + 0.010 * sd.x); vec4 h = viewMatrix * vec4(w, 1.0), t = viewMatrix * vec4(a, 1.0); vec2 d = h.xy / max(0.1, -h.z) - t.xy / max(0.1, -t.z); vec2 q = normalize(vec2(-d.y, d.x) + 1e-6); vec4 mv = mix(t, h, position.y); mv.xy += q * position.x * (0.0035 + 0.00075 * -mv.z); vA = uK * step(sd.y, uK * 1.2) * smoothstep(23.0, 12.0, r) * smoothstep(0.7, 3.0, r) * (position.y * 0.8 + 0.2); vX = position.x; gl_Position = (h.z > -0.3 || t.z > -0.3) ? vec4(2.0) : projectionMatrix * mv; }'].join('\n'),
      fragmentShader: ['uniform vec3 uAmb; uniform vec3 uSkyFog[6]; varying float vA; varying float vX;', 'void main(){ float a = vA * max(0.0, 1.0 - vX * vX); gl_FragColor = vec4((uAmb * 0.9 + vec3(0.5, 0.56, 0.7) * uSkyFog[4].x * 0.6) * a * 0.5, a * 0.16);', OUT, '}'].join('\n') }));
    RNM = new T.Mesh(g, m); RNM.frustumCulled = false; RNM.renderOrder = 22; RNM.visible = false; R.scene.add(RNM);
  }
  F.rain = 0; F.roof = 0; F.wind = V(6, 0, 3);     // F.rain 0..1, set by the level; F.roof 1 when the camera is indoors
  var camV = V(), camP = V(), rainV = V();
  function driveRain(dt, real) {
    var c = R.camera.position; if (real > 0) { camV.lerp(_bp.subVectors(c, camP).divideScalar(real).clampLength(0, 130), 1 - Math.exp(-real * 10)); } camP.copy(c); var k = F.rain * (1 - F.roof) * (1 - SR.Clouds.high); rainU.uK.value = M.damp(rainU.uK.value, k, 4, real || 0.016); RNM.visible = rainU.uK.value > 0.01; if (!RNM.visible) return;
    rainV.set(F.wind.x * 0.8, -24, F.wind.z * 0.8); rainU.uOff.value.addScaledVector(rainV, dt).addScaledVector(camV, -real); rainU.uOff.value.set(rainU.uOff.value.x % 46, rainU.uOff.value.y % 34, rainU.uOff.value.z % 46); rainU.uCam.value.copy(c); rainU.uVel.value.copy(rainV).addScaledVector(camV, -0.75);
    rainU.uAmb.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity * 0.55);
  }

  // ================================================================== recipes
  var amt = function (n) { n *= R.q.fx; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); }, i;
  // light, not a ball: a big strong glow is a small hot heart in a faint wide shine (in one piece it saturates out to its edge). What is lit anew in every picture (life under .05) says itself how it wants to look
  F.glow = function (x, y, z, size, col, life, grow) {
    var l = life || 0.12, k = grow || 1.4, top = Math.max(col[0], col[1], col[2]), big = size >= 1.4 && l >= 0.05 && top > 1.2, h = big ? 0.52 : 1, f = 0.36 / top;
    p({ x: x, y: y, z: z, life: l, s0: size * h, s1: size * h * k, r: col[0], g: col[1], b: col[2], tile: GLOW }); if (big) p({ x: x, y: y, z: z, life: l * 1.35, s0: size * 1.6, s1: size * 1.6 * k, r: col[0] * f, g: col[1] * f, b: col[2] * f, tile: GLOW });
  };
  F.sparks = function (x, y, z, nx, ny, nz, n, o) { // hot metal: gold by default, falls and bounces
    o = o || {}; var c = o.col || [9, 4.4, 1.3], sp = o.speed || 9, sprd = o.spread == null ? 0.7 : o.spread; n = n || 12; n = amt(n * (n < 10 ? 2 : 1.4)); var fl = o.floor == null ? (SR.W && SR.W.bounds ? SR.W.floor(x, y + 0.5, z).y : -999) : o.floor;
    for (i = 0; i < n; i++) { var s = sp * rnd(0.25, 1.15), h = rnd(0.45, 1); h *= h; p({ x: x, y: y, z: z, vx: (nx + rnd(-sprd, sprd)) * s, vy: (ny + rnd(-sprd * 0.6, sprd)) * s, vz: (nz + rnd(-sprd, sprd)) * s, life: rnd(0.18, 0.7) * (o.life || 1), s0: rnd(0.018, 0.045) * (o.size || 1), s1: 0.006, r: c[0] * h, g: c[1] * h, b: c[2] * h, drag: 1.1, grav: o.grav == null ? 12 : o.grav, tile: STREAK, mode: 1, stretch: 0.028, floor: fl }); }
  };
  F.arcs = function (x, y, z, k, n) { // a crackle of electricity
    k = k || 1; n = n || 3; for (i = 0; i < n; i++) p({ x: x + rnd(-0.2, 0.2) * k, y: y + rnd(-0.2, 0.2) * k, z: z + rnd(-0.2, 0.2) * k, life: rnd(0.05, 0.13), delay: i * 0.02, s0: rnd(0.6, 1.3) * k, r: 1.4, g: 2.7, b: 6, tile: ARC }); p({ x: x, y: y, z: z, life: 0.1, s0: 1.1 * k, s1: 0.4 * k, r: 0.42, g: 0.85, b: 2.1, tile: GLOW });
  };
  F.puff = function (x, y, z, n, o) { // smoke, dust, steam: colour is what the light falls on
    o = o || {}; var c = o.col || [0.5, 0.48, 0.45], sp = o.speed || 1.2, d = o.dir; n = amt(n);
    for (i = 0; i < n; i++) p({ x: x + rnd(-1, 1) * (o.area || 0.1), y: y + rnd(0, 1) * (o.area || 0.1), z: z + rnd(-1, 1) * (o.area || 0.1), vx: rnd(-1, 1) * sp + (d ? d.x : 0), vy: rnd(0.1, 1) * sp + (d ? d.y : 0), vz: rnd(-1, 1) * sp + (d ? d.z : 0), life: rnd(0.7, 1.4) * (o.life || 1), s0: (o.s0 || 0.3) * rnd(0.7, 1.2), s1: (o.s1 || 1.6) * rnd(0.7, 1.3), r: c[0], g: c[1], b: c[2], a: o.a == null ? 0.6 : o.a, drag: o.drag == null ? 2.2 : o.drag, grav: o.grav == null ? -0.4 : o.grav, tile: SMOKE + (Math.random() < 0.5 ? 1 : 0), look: 1, spin: rnd(-0.7, 0.7), fade: o.fade == null ? 0.06 : o.fade, wind: o.wind == null ? 0.6 : o.wind });
  };
  F.steam = function (x, y, z, d, n, k) { k = k || 1; n = amt(n || 5); for (i = 0; i < n; i++) p({ x: x, y: y, z: z, vx: d.x * rnd(0.6, 1.2) + rnd(-0.6, 0.6) * k, vy: d.y * rnd(0.6, 1.2) + rnd(-0.3, 0.8) * k, vz: d.z * rnd(0.6, 1.2) + rnd(-0.6, 0.6) * k, life: rnd(0.5, 1.2), s0: 0.14 * k, s1: rnd(1.2, 2.4) * k, r: 0.86, g: 0.88, b: 0.9, a: 0.42, drag: 2.6, grav: -1.4, tile: SMOKE + (i & 1), look: 1, spin: rnd(-1, 1), fade: 0.03, wind: 0.7 }); };
  F.chips = function (x, y, z, nx, ny, nz, n, col, o) { o = o || {}; n = amt(n); var fl = SR.W && SR.W.bounds ? SR.W.floor(x, y + 0.5, z).y : -999, sp = o.speed || 6; for (i = 0; i < n; i++) p({ x: x, y: y, z: z, vx: nx * sp * rnd(0.3, 1) + rnd(-1, 1) * sp * 0.45, vy: ny * sp * rnd(0.3, 1) + rnd(0, 1) * sp * 0.5, vz: nz * sp * rnd(0.3, 1) + rnd(-1, 1) * sp * 0.45, life: rnd(0.6, 1.5), s0: rnd(0.05, 0.16) * (o.size || 1), s1: rnd(0.04, 0.12) * (o.size || 1), r: col[0], g: col[1], b: col[2], drag: 0.35, grav: 14, tile: CHIP, look: 3, spin: rnd(-14, 14), floor: fl }); };
  // a shock front. Lit ones are thin and quick. Dust (look: 1) lying on the ground is not a ring at all but a skirt of dust driven outward, and facing the eye a cloud thrown every way
  F.ring = function (x, y, z, r0, r1, life, col, o) {
    o = o || {}; if (o.look && o.tile == null) { cloud(x, y, z, r0, r1, life, col, o); return; } if (!o.look && o.tile == null) o = Object.assign({}, o, { look: 4 }); p({ x: x, y: y, z: z, vx: o.n ? o.n.x : 0, vy: o.n ? o.n.y : 0, vz: o.n ? o.n.z : 0, life: life, s0: r0 * 2, s1: r1 * 2, r: col[0], g: col[1], b: col[2], a: o.a == null ? 1 : o.a, tile: o.tile == null ? SHOCK : o.tile, mode: o.n ? 3 : o.face ? 0 : 2, look: o.look || 0, delay: o.delay || 0 }); };
  // the same thrown out round a line instead of over the ground (o.n: along it): what a dash or a door bursting does to the air
  var ab = V(), aw = V(); function around(x, y, z, r0, r1, life, col, o) {
    var n = Math.max(7, amt(M.clamp(8 + r1 * 1.6, 10, 26))), L = life * 1.4 + 0.2, dr = 4, v = (r1 - r0) * dr / (1 - Math.exp(-dr * L)), s = Math.min(2.4, r1 * 0.22), j, a, w, c, q; ab.set(0, 1, 0); if (Math.abs(o.n.y) > 0.9) ab.set(1, 0, 0); ab.cross(o.n).normalize(); aw.crossVectors(o.n, ab).normalize();
    for (j = 0; j < n; j++) { a = (j + rnd(0, 0.9)) / n * 6.283; c = Math.cos(a); q = Math.sin(a); w = v * rnd(0.6, 1.1); var dx = ab.x * c + aw.x * q, dy = ab.y * c + aw.y * q, dz = ab.z * c + aw.z * q; p({ x: x + dx * r0, y: y + dy * r0, z: z + dz * r0, vx: dx * w, vy: dy * w, vz: dz * w, life: L * rnd(0.7, 1.2), delay: o.delay || 0, s0: s * rnd(0.3, 0.6), s1: s * rnd(1.5, 2.5), r: col[0], g: col[1], b: col[2], a: (o.a == null ? 0.5 : o.a) * rnd(0.7, 1.1), drag: dr, grav: -0.3, tile: SMOKE + (j & 1), look: 1, spin: rnd(-1.2, 1.2), fade: 0.02, wind: 0.5 }); }
  }
  // something the player must read: a line on the ground w metres thick that goes from r0 to r1 at one steady pace (what it stands for does too), stronger toward the end
  F.sign = function (x, y, z, r0, r1, life, col, o) { o = o || {}; p({ x: x, y: y, z: z, vx: o.n ? o.n.x : 0, vy: o.n ? o.n.y : 0, vz: o.n ? o.n.z : 0, life: life, s0: r0 * 2.29, s1: r1 * 2.29, r: col[0], g: col[1], b: col[2], a: o.a == null ? 1 : o.a, mode: o.n ? 3 : o.face ? 0 : 2, look: 5, delay: o.delay || 0, cool: o.w || .3, spin: o.spin || 0 }); };
  function cloud(x, y, z, r0, r1, life, col, o) {
    if (o.n) { around(x, y, z, r0, r1, life, col, o); return; } var n = amt(M.clamp(7 + r1 * 1.5, 9, 30)), L = life * 1.5 + 0.35, dr = 3.2, v = (r1 * 0.86 - r0) * dr / (1 - Math.exp(-dr * L)), s = Math.min(3.4, r1 * 0.20), a, e, h, j; if (n < 5) n = 5;
    for (j = 0; j < n; j++) { a = (j + rnd(0, 0.9)) / n * 6.283; e = o.face ? Math.asin(rnd(-0.9, 1)) : 0; h = Math.cos(e); var w = v * rnd(0.78, 1.06); p({ x: x + Math.cos(a) * r0 * h, y: y + (o.face ? Math.sin(e) * r0 : s * 0.12), z: z + Math.sin(a) * r0 * h, vx: Math.cos(a) * w * h, vy: o.face ? Math.sin(e) * w : rnd(0.2, 1.1) * Math.sqrt(r1) * 0.5, vz: Math.sin(a) * w * h, life: L * rnd(0.75, 1.25), delay: o.delay || 0, s0: s * rnd(0.45, 0.8), s1: s * rnd(1.7, 2.6), r: col[0], g: col[1], b: col[2], a: Math.min(0.9, (o.a == null ? 0.6 : o.a) * 1.05), drag: dr, grav: o.face ? -0.6 : 0.3, tile: SMOKE + (j & 1), look: 1, spin: rnd(-0.9, 0.9), fade: 0.03, wind: 0.5, floor: o.face ? null : y }); }
  }
  F.splash = function (x, y, z, k, dx, dz) { // into the sea: a crown thrown outward, a jet out of the middle just after it, drops that come down again, a white patch left behind
    k = k || 1; dx = dx || 0; dz = dz || 0; var q = Math.sqrt(k), l = 0.62 + 0.38 * q, m = Math.min(k, 2.5), n = Math.max(5, amt(5 + 4 * m)), a, s;
    for (i = 0; i < n; i++) { a = (i + rnd(0, 0.9)) / n * 6.283; s = rnd(1.5, 3) * q; p({ x: x + Math.cos(a) * 0.3 * k, y: y + 0.1 * k, z: z + Math.sin(a) * 0.3 * k, vx: Math.cos(a) * s + dx, vy: rnd(3.2, 6.2) * q, vz: Math.sin(a) * s + dz, life: rnd(0.55, 0.95) * l, s0: 0.5 * k, s1: rnd(1.5, 2.6) * k, r: 0.8, g: 0.86, b: 0.88, a: 0.85, drag: 0.8, grav: 10, tile: SPLASH, look: 1, wind: 0.15 }); }
    n = Math.max(2, amt(1 + 2 * m)); for (i = 0; i < n; i++) p({ x: x + rnd(-0.14, 0.14) * k, y: y, z: z + rnd(-0.14, 0.14) * k, vx: dx * 0.5 + rnd(-0.5, 0.5) * q, vy: rnd(6, 8.8) * q, vz: dz * 0.5 + rnd(-0.5, 0.5) * q, delay: rnd(0.05, 0.17), life: rnd(0.75, 1.1) * l, s0: 0.45 * k, s1: rnd(1.9, 3) * k, r: 0.84, g: 0.9, b: 0.92, a: 0.8, drag: 0.5, grav: 11, tile: SPLASH, look: 1, wind: 0.15 });
    n = amt(6 + 7 * m); for (i = 0; i < n; i++) { a = rnd(0, 6.283); s = rnd(0.4, 3.8) * q; p({ x: x + Math.cos(a) * 0.25 * k, y: y + 0.05, z: z + Math.sin(a) * 0.25 * k, vx: Math.cos(a) * s + dx, vy: rnd(3.5, 9.5) * q, vz: Math.sin(a) * s + dz, delay: rnd(0, 0.1), life: rnd(0.7, 1.35) * l, s0: rnd(0.05, 0.11) * (0.5 + 0.5 * q), s1: 0.03, r: 0.95, g: 1, b: 1.02, a: 0.95, drag: 0.2, grav: 9.8, tile: GLOW, mode: 1, look: 1, stretch: 0.018, floor: y - 0.4 }); }
    n = amt(1 + m); for (i = 0; i < n; i++) p({ x: x + rnd(-0.4, 0.4) * k, y: y + 0.3 * k, z: z + rnd(-0.4, 0.4) * k, vx: dx * 0.6, vy: rnd(1, 2.4) * q, vz: dz * 0.6, life: rnd(1, 1.8) * l, s0: 0.7 * k, s1: rnd(2.2, 3.4) * k, r: 0.8, g: 0.86, b: 0.88, a: 0.24, drag: 1.6, grav: 0.8, tile: SMOKE + (i & 1), look: 1, fade: 0.12, wind: 0.8 });
    p({ x: x, y: y + 0.08, z: z, life: 3, s0: 1.4 * k, s1: 5.4 * k, r: 0.75, g: 0.82, b: 0.84, a: 0.7, tile: FOAM, mode: 2, look: 1, spin: rnd(-0.1, 0.1) }); F.ring(x, y + 0.06, z, 0.4 * k, 4.5 * k, 0.9, [0.6, 0.68, 0.7], { tile: RIPPLE, look: 1, a: 0.35 });
  };
  F.spray = function (x, y, z, vx, vy, vz, k, n) { n = amt(n || 2); for (i = 0; i < n; i++) p({ x: x + rnd(-0.5, 0.5) * k, y: y, z: z + rnd(-0.5, 0.5) * k, vx: vx + rnd(-2, 2), vy: vy * rnd(0.5, 1.2), vz: vz + rnd(-2, 2), life: rnd(0.4, 0.95), s0: 0.4 * k, s1: rnd(1.6, 3) * k, r: 0.8, g: 0.87, b: 0.9, a: 0.42, drag: 1.5, grav: 8, tile: Math.random() < 0.5 ? SMOKE : SPLASH, look: 1, wind: 0.4 }); };
  F.foam = function (x, y, z, s, life) { p({ x: x, y: y + 0.07, z: z, life: life || 2.2, s0: s * 0.6, s1: s * 1.9, r: 0.75, g: 0.82, b: 0.84, a: 0.6, tile: FOAM, mode: 2, look: 1 }); };
  // the drops and the mist off the water somebody fast tears up (js/wake.js makes the sheets and the trail). By the metre, not by the second, so there is
  // as much of it at any speed. s: anything that remembers (one a flier), k: how near the water
  F.skim = function (s, x, y, z, vx, vz, k, dt) {
    var v = Math.hypot(vx, vz), st = 1.3 / (0.4 + 0.6 * R.q.fx); if (!(dt > 0) || v < 1 || k < 0.03) return; var ux = vx / v, uz = vz / v; s.d = Math.min((s.d || 0) + v * dt, st * 5);
    while (s.d >= st) { s.d -= st; s.n = (s.n || 0) + 1; var g = s.n % 2 ? 1 : -1, px = x - ux * s.d + uz * g * 0.6, pz = z - uz * s.d - ux * g * 0.6;
      for (i = 0; i < 2; i++) { var o = rnd(4, 11) * (0.5 + 0.5 * k), c = rnd(0.35, 0.7); p({ x: px, y: y + rnd(0.05, 0.7) * k, z: pz, vx: vx * c + uz * g * o, vy: rnd(3, 7.5) * (0.4 + 0.6 * k), vz: vz * c - ux * g * o, life: rnd(0.4, 0.9), s0: rnd(0.045, 0.10), s1: 0.03, r: 0.95, g: 1, b: 1.02, a: 0.9 * M.sat(k * 1.6), drag: 0.9, grav: 10, tile: GLOW, mode: 1, look: 1, stretch: 0.012, floor: y - 0.4 }); }
      if (s.n % 3 === 0) p({ x: px, y: y + 0.4, z: pz, vx: vx * 0.42 + uz * g * rnd(2, 5), vy: rnd(1, 2.4), vz: vz * 0.42 - ux * g * rnd(2, 5), life: rnd(0.7, 1.4), s0: 0.6, s1: rnd(2.4, 4.2), r: 0.84, g: 0.90, b: 0.92, a: 0.22 * k, drag: 1.5, tile: SMOKE + (s.n & 1), look: 1, fade: 0.06, wind: 0.8 }); }
  };
  // the sea thrown up by something the size of a house: a crown R metres across and H high, a column in it, mist after, and white water left behind
  F.surge = function (x, y, z, R0, H) {
    var up = Math.sqrt(2 * 13 * H), n = amt(16), a, s, w = function (q) { return { r: 0.86 * q, g: 0.92 * q, b: 0.95 * q }; }, put = function (o, c) { o.r = c.r; o.g = c.g; o.b = c.b; o.look = 1; p(o); };
    // the body of it: white water, thick, thrown up all round and in the middle
    for (i = 0; i < n; i++) { a = (i + rnd(0, 1)) / n * 6.283; s = rnd(0.6, 1.05) * R0 * 0.7; put({ x: x + Math.cos(a) * R0 * 0.42, y: y + rnd(-0.6, 0.4), z: z + Math.sin(a) * R0 * 0.42, vx: Math.cos(a) * s, vy: up * rnd(0.42, 0.8), vz: Math.sin(a) * s, life: rnd(1.1, 1.7), s0: R0 * rnd(0.24, 0.36), s1: R0 * rnd(0.55, 0.85), a: 0.9, drag: 0.4, grav: 13, tile: BILLOW + (i & 1), spin: rnd(-0.7, 0.7), fade: 0.04, wind: 0.15 }, w(rnd(0.86, 1.04))); }
    n = amt(8); for (i = 0; i < n; i++) put({ x: x + rnd(-1, 1) * R0 * 0.2, y: y, z: z + rnd(-1, 1) * R0 * 0.2, vx: rnd(-1, 1) * 1.8, vy: up * rnd(0.6, 1.08), vz: rnd(-1, 1) * 1.8, life: rnd(1.2, 1.9), s0: R0 * 0.3, s1: R0 * rnd(0.6, 0.95), a: 0.9, drag: 0.3, grav: 13, tile: BILLOW + (i & 1), spin: rnd(-0.5, 0.5), wind: 0.15 }, w(1));
    // what tears off it: fans of drops, leaning the way they were thrown
    n = amt(26); for (i = 0; i < n; i++) { a = (i + rnd(0, 1)) / n * 6.283; s = rnd(0.8, 1.35) * R0 * 0.8; put({ x: x + Math.cos(a) * R0 * 0.5, y: y + rnd(-0.4, 0.8), z: z + Math.sin(a) * R0 * 0.5, vx: Math.cos(a) * s, vy: up * rnd(0.6, 1.05), vz: Math.sin(a) * s, life: rnd(1, 1.75), s0: R0 * rnd(0.2, 0.34), s1: R0 * rnd(0.6, 1.1), a: 0.9, drag: 0.3, grav: 13, tile: SPLASH, wind: 0.15 }, w(1.06)); }
    n = amt(8); for (i = 0; i < n; i++) put({ x: x + rnd(-1, 1) * R0 * 0.25, y: y, z: z + rnd(-1, 1) * R0 * 0.25, vx: rnd(-1, 1) * 2.2, vy: up * rnd(0.9, 1.35), vz: rnd(-1, 1) * 2.2, delay: rnd(0, 0.2), life: rnd(1.1, 1.9), s0: R0 * 0.3, s1: R0 * rnd(0.7, 1.15), a: 0.85, drag: 0.28, grav: 13, tile: SPLASH, wind: 0.15 }, w(1.06));
    // and the mist it hangs in
    n = amt(8); for (i = 0; i < n; i++) put({ x: x + rnd(-1, 1) * R0 * 0.7, y: y + rnd(0, 0.4) * H, z: z + rnd(-1, 1) * R0 * 0.7, vx: rnd(-2, 2), vy: rnd(1, 4), vz: rnd(-2, 2), life: rnd(2, 3.6), delay: rnd(0.2, 0.6), s0: R0 * 0.5, s1: R0 * rnd(1.3, 2.1), a: 0.32, drag: 1, grav: 0.8, tile: SMOKE + (i & 1), fade: 0.25, wind: 1 }, w(0.92));
    F.foam(x, y + 0.3, z, R0 * 1.1, 5.5); F.foam(x + rnd(-1, 1) * R0 * 0.5, y + 0.6, z + rnd(-1, 1) * R0 * 0.5, R0 * 0.8, 4.6); F.ring(x, y + 0.5, z, R0 * 0.5, R0 * 2.4, 1.3, [0.75, 0.82, 0.84], { tile: RIPPLE, look: 1, a: 0.5 });
  };
  // a bucket of molten slag bursting: a small hot heart and a lot of drops that fall and go dark
  F.slag = function (pos, k) {
    var x = pos.x, y = pos.y, z = pos.z, n, a, s, nk = 0.3 + 0.7 * M.sat((R.camera.position.distanceTo(pos) - 3) / 14); p({ x: x, y: y, z: z, life: 0.16, s0: 2.2 * k, s1: 4.4 * k, r: 5 * nk, g: 2.1 * nk, b: 0.5 * nk, tile: GLOW });
    n = amt(22); for (i = 0; i < n; i++) { a = rnd(0, 6.28); s = rnd(4, 15) * k; p({ x: x, y: y, z: z, vx: Math.cos(a) * s, vy: rnd(-3, 13) * k, vz: Math.sin(a) * s, life: rnd(0.5, 1.15), s0: rnd(0.09, 0.2) * k, s1: 0.03, r: 8, g: 2.9, b: 0.5, drag: 0.6, grav: 17, tile: STREAK, mode: 1, stretch: 0.05 }); }
    n = amt(4); for (i = 0; i < n; i++) p({ x: x, y: y, z: z, vx: rnd(-3, 3) * k, vy: rnd(-1, 3) * k, vz: rnd(-3, 3) * k, life: rnd(0.5, 0.9), s0: 0.7 * k, s1: rnd(1.8, 2.8) * k, r: 0.12, g: 0.11, b: 0.1, a: 0.8, drag: 3, grav: -1.5, tile: BILLOW + (i & 1), look: 2, spin: rnd(-1, 1), cool: rnd(2.6, 3.6), wind: 0.5 }); F.light(pos, 26 * k * nk, 0.3, [1, 0.5, 0.18], 26);
  };
  // an explosion of radius r. kind 'spark': blue and electric instead of fire
  var crowd = 0, crowdT = 0;
  F.boom = function (pos, r, o) {
    o = o || {}; var x = pos.x, y = pos.y, z = pos.z, k = r / 5, g = SR.W && SR.W.bounds ? SR.W.floor(x, y + 1, z) : { y: y, water: false }, low = y - g.y < r * 0.8, n, a, s, e, h;
    var nk = (0.25 + 0.75 * M.sat((R.camera.position.distanceTo(pos) - r * 0.3) / (r * 1.1))) * Math.sqrt(FK.value); crowd = crowd * Math.exp(-(time - crowdT) * 5); crowdT = time; nk /= 1 + crowd * 0.8; crowd += M.sat(1 - R.camera.position.distanceTo(pos) / (r * 9)); // going off in your face, or one on top of another, they must not blank the picture
    // white for the blink of an eye, and then never again: what you see is fire, and soon only its smoke
    p({ x: x, y: y, z: z, life: 0.07, s0: r * 0.9, s1: r * 1.5, r: 8 * nk, g: 5.6 * nk, b: 2.9 * nk, tile: FLASH }); p({ x: x, y: y, z: z, life: 0.13, s0: r * 0.8, s1: r * 1.25, r: 3 * nk, g: 1.35 * nk, b: 0.4 * nk, tile: GLOW }); p({ x: x, y: y, z: z, life: 0.24, s0: r * 2.6, s1: r * 3.8, r: 0.42 * nk, g: 0.17 * nk, b: 0.045 * nk, tile: GLOW });   // (a hot heart and a faint wide shine: one strong glow is a ball with a rim)
    // (without the bloom of the better settings nothing shines round a fire by itself: a wide warm breath of light for as long as it burns)
    if (!R.post) { p({ x: x, y: y, z: z, life: 0.62 + 0.12 * k, s0: r * 2.2, s1: r * 4.4, r: 0.20 * nk, g: 0.090 * nk, b: 0.024 * nk, tile: GLOW }); }
    // the ball: thrown out hard, stopped at once by the air, then rolling up
    n = amt(9 + 6 * Math.min(2, k)); for (i = 0; i < n; i++) { a = rnd(0, 6.28); s = rnd(0.2, 1); e = rnd(-0.35, 1); h = Math.sqrt(1 - e * e * 0.8); p({ x: x, y: y, z: z, vx: Math.cos(a) * s * h * 17 * k, vy: e * s * 15 * k + 2 * k, vz: Math.sin(a) * s * h * 17 * k, life: rnd(0.75, 1.7) * (0.75 + 0.3 * k), s0: rnd(1.1, 1.9) * k, s1: rnd(4.2, 7) * k * (1.15 - 0.45 * s), r: 0.075, g: 0.069, b: 0.064, a: 1, drag: 6, grav: -2.8, tile: BILLOW + (i & 1), look: 2, spin: rnd(-0.9, 0.9), cool: rnd(1.5, 3.1), wind: 0.5 }); }
    // fingers: a few burning pieces fly on and leave their own fire and smoke behind them
    if (r > 2.6 && !o.plain) { n = Math.round((3 + 2 * Math.min(2, k)) * Math.min(1, R.q.fx + 0.2)); for (i = 0; i < n; i++) { a = (i + rnd(0, 0.8)) / n * 6.283; e = rnd(0.1, 0.95); h = Math.sqrt(1 - e * e); s = rnd(13, 22) * Math.sqrt(k); for (var j = 1; j < 7; j++) { var tj = j * 0.055, g_ = (1 - Math.exp(-1.6 * tj)) / 1.6 * s, m = 1 - j / 8.5; p({ x: x + Math.cos(a) * h * g_, y: y + e * g_ - 5 * tj * tj, z: z + Math.sin(a) * h * g_, vx: Math.cos(a) * h * s * 0.07, vy: e * s * 0.07, vz: Math.sin(a) * h * s * 0.07, delay: tj, life: rnd(0.7, 1.3) * (0.5 + m), s0: 0.8 * k * m, s1: 2.6 * k * m, r: 0.09, g: 0.083, b: 0.077, a: 0.9, drag: 2, grav: 0.6, tile: BILLOW + (j & 1), look: 2, mode: 1, stretch: 0.8, spin: rnd(-1, 1), cool: 1.9 + j * 0.22, wind: 0.6 }); } } }
    n = amt(7 * Math.min(2, k)); for (i = 0; i < n; i++) p({ x: x + rnd(-1, 1) * k, y: y + rnd(0.2, 1.6) * k, z: z + rnd(-1, 1) * k, vx: rnd(-1.6, 1.6) * k, vy: rnd(1.4, 4) * k, vz: rnd(-1.6, 1.6) * k, life: rnd(2.4, 5), delay: rnd(0.12, 0.35), s0: rnd(2, 3.2) * k, s1: rnd(6, 10) * k, r: 0.085, g: 0.081, b: 0.078, a: 0.95, drag: 1.4, grav: -0.9, tile: SMOKE + (i & 1), look: 1, fade: 0.3, spin: rnd(-0.4, 0.4), wind: 1 });
    F.sparks(x, y, z, 0, 0.5, 0, 24 * Math.min(1.6, k), { speed: 21 * Math.sqrt(k), spread: 1, life: 1.3, size: 1.2 });
    if (low) { if (g.water) { F.splash(x, g.y, z, 1.8 * k); } else { F.ring(x, g.y + 0.12, z, r * 0.3, r * 2.1, 0.55, [0.42, 0.38, 0.33], { look: 1, a: 0.5 }); F.chips(x, g.y + 0.2, z, 0, 1, 0, 12 * Math.min(1.6, k), [0.16, 0.14, 0.12], { speed: 10 * Math.sqrt(k), size: 1.3 }); if (!o.noMark) F.mark(x, g.y, z, 0, 1, 0, r * 1.7, 1); } }
    F.light(pos, 60 * k * nk * Math.sqrt(FK.value), 0.4, [1, 0.56, 0.22], 16 + r * 6); if (SR.Cam) SR.Cam.quake(pos, r); if (SR.Audio) SR.Audio.at('boom', pos, { k: k });
  };

  // ================================================================== the frame
  F.time = { value: 0 }; F.fogD = { value: 0.001 };
  F.init = function (sheet, blow) {
    F.blow = blow || null; if (blow) { blow.anisotropy = R.aniso; } F.sheet = sheet; sheet.minFilter = T.LinearMipmapLinearFilter; sheet.generateMipmaps = true; sheet.needsUpdate = true;
    buildParticles(); buildRibbons(); buildCones(); buildHalos(); buildMarks(); buildBlobs(); buildLights(); buildRain(); pLo = 1e9; pHi = -1; F.on = true;
  };
  F.clear = function () { rN = rI = 0; for (var i = 0; i < PN; i++) PD[i * S + 3] = -99; pLo = 0; pHi = (PN - 1) * S; for (i = 0; i < MN; i++) MPb[i * 12 + 7] = -1e4; MG.buf.needsUpdate = true; trails.length = bolts.length = darts.length = cones.length = halos.length = flashes.length = holds.length = 0; R.see.uLid.value = -1e4; F.spot = null; F.rain = 0; F.roof = 0; };
  F.lists = function () { return { trails: trails.length, bolts: bolts.length, cones: cones.length, halos: halos.length, holds: holds.length }; };
  // dt: the game's own seconds since the last frame (0 when held) · real: the player's
  F.update = function (dt, real) {
    time += dt; F.time.value = time; F.fogD.value = R.fog.density; PX.value = 2 * Math.tan(R.camera.fov * Math.PI / 360) / Math.max(1, R.renderer.domElement.height);
    SR.emit('ribbons', dt);   // (what was laid down since the last frame, by a level or a hero being drawn, is in there already)
    drawTrails(); drawBolts(dt); drawDarts(dt); RSM.visible = rI > 0; if (rI) { RG.setDrawRange(0, rI); RB.clearUpdateRanges(); RB.addUpdateRange(0, rN * RS); RB.needsUpdate = true; RG.index.clearUpdateRanges(); RG.index.addUpdateRange(0, rI); RG.index.needsUpdate = true; } rN = rI = 0;
    drawCones(dt); drawHalos(); drawBlobs(); driveLights(dt); driveRain(dt, real == null ? dt : real);
    var P = SR.G && SR.G.player, on = P && P.cpos && !P.dead && !SR.G.cine && !SR.Cam.cine; if (on) { R.camera.updateMatrixWorld(); _me.copy(P.cpos).applyMatrix4(R.camera.matrixWorldInverse); ME.value.set(_me.x, _me.y, _me.z, _me.z < -1 ? 1 : 0); } else ME.value.w = 0;
    if (pHi >= 0) { PB.clearUpdateRanges(); if (!pWrap) PB.addUpdateRange(pLo, pHi - pLo + S); PB.needsUpdate = true; }
    var u = PM.material.uniforms, a = R.atmos; if (a) {
      u.uSun.value.copy(R.sun.color).multiplyScalar(a.sunI * 0.42); u.uAmb.value.copy(R.hemi.color).multiplyScalar(R.hemi.intensity * 0.5); u.uAmb.value.r += R.hemi.groundColor.r * R.hemi.intensity * 0.12 + 0.01; u.uAmb.value.g += R.hemi.groundColor.g * R.hemi.intensity * 0.12 + 0.01; u.uAmb.value.b += R.hemi.groundColor.b * R.hemi.intensity * 0.12 + 0.01;
      u.uSunV.value.copy(R.sunDir).transformDirection(R.camera.matrixWorldInverse); u.uWind.value.copy(F.wind).multiplyScalar(0.8); RSM.material.uniforms.uSun.value.copy(u.uSun.value); RSM.material.uniforms.uAmb.value.copy(u.uAmb.value);
    }
  };
})();
