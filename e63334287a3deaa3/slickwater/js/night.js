/*
 * The night (RP.Night): what electric light does to the city.
 *
 * There are thousands of street lamps and lit shop windows, so none of them is a real light. They are painted into one
 * picture of the ground seen from above, round the player: how much lamplight arrives at every spot. Every material reads it
 * (cityLamps() below, through the haze's shader chunk), so roads, walls, cars and people are all lit by the same lamps for one
 * texture read. Buildings throw shadows in it (light.js knows how high the roofs are).
 *
 *   left part    the lamps and the shops: painted again, a strip a frame, when the player has gone some way, when tiles
 *                arrive and when shops have closed; the old one stays up until the new one is ready
 *   right part   what moves: painted every frame from what others ask for in that frame:
 *                  RP.Night.beam(x, y, z, dx, dz, reach, spread, r, g, b)    headlights, a torch: (dx, dz) is where it points, of length 1
 *                  RP.Night.spot(x, y, z, radius, r, g, b)                   light all round: a muzzle flash, a fire, a siren
 *                  RP.Night.glow(x, y, z, size, r, g, b)    the glow of a lens and its streak on a wet street, no light on things: head and tail lights, signals (size 1: a street lamp)
 *                1 is as bright as the middle of a street lamp's pool. They count by day as well, but the sun drowns them
 *
 * RP.Night.HEAD[v1] tells how far a lamp's head reaches over the road from its foot, and how high it hangs: the models
 * (props.js) must match. The glow round every lamp's head is one draw call. RP.Night.k: how strongly electric light shows just
 * now (0..1, the eye's doing, RP.Sky.lampK), times how many of the lamps are on. Hours: windows and shops go by RP.Night.U.uHr.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, L = RP.CityLight, N = RP.Night = { k: 0, on: 0 };
  N.HEAD = [{ reach: 2.2, h: 7.6 }, { reach: 3.0, h: 9.4 }];   // side street · avenue
  // uHr: hours since noon, how strongly electric light shows, share of homes lit, share of offices lit
  // uNW, uND: the two parts' windows (corner x, z, 1 / size, on) · uNT: where they lie in the picture (width of the left part, of the right, 1 texel) · uNK: the lamps' strength, the moving lights', how wet everything is (weather.js)
  var U = N.U = { tNight: { value: null }, uHr: { value: new Float32Array([3.5, 0, 0, 0]) }, uNW: { value: new Float32Array(4) }, uND: { value: new Float32Array(4) }, uNT: { value: new Float32Array(4) }, uNK: { value: new Float32Array(3) } };
  Object.assign(L.U, U);
  L.GLSL += '\n' + [
    // (nightAir: from a roof or a tower a camera is set for the lights below: the avenues are white rivers and the walls between them nearly black, photographs from the Empire State Building)
    'float nightAir(){ return smoothstep(40.0, 220.0, cameraPosition.y); }',
    'uniform sampler2D tNight; uniform vec4 uHr; uniform vec4 uNW; uniform vec4 uND; uniform vec4 uNT; uniform vec3 uNK;',
    'vec3 cityLamps(vec3 p, vec3 n){',
    '  vec3 c = vec3(0.0); vec2 q = p.xz + n.xz * 1.5;',
    '  if (uNK.x > 0.0) {',
    '    vec2 u = (q - uNW.xy) * uNW.z, e = abs(u - 0.5); float in1 = smoothstep(0.5, 0.45, max(e.x, e.y)); float air = nightAir(); vec4 s = vec4(0.30, 0.255, 0.20, 0.0) * (1.0 + 1.2 * air);',   // (further off than the picture reaches: what a street gets on average)
    // (out there every lamp by itself: sparks along the streets with darkness between them, not a sheet of light. The further off, the more ground each spark stands for)
    '    vec2 v = p.xz - cameraPosition.xz; float D = length(vec3(v, cameraPosition.y - p.y)), fd = smoothstep(500.0, 1100.0, D); if (fd > 0.0 && in1 < 1.0) { float g = 30.0 * exp2(floor(max(0.0, log2(D / 1500.0)))); vec2 i = floor(q / g), f = q / g - i; float r = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453), r2 = fract(r * 57.31), r3 = fract(r * 311.7); float dt = length(f - 0.3 - 0.4 * vec2(r2, r3)); s.rgb *= mix(1.0, 0.05 + 7.5 * step(0.45, r) * (0.4 + r3) * smoothstep(0.30, 0.08, dt), fd); s.rgb = mix(s.rgb, s.rgb * vec3(1.15, 0.82, 0.45), step(0.72, r2) * fd); }',
    '    if (in1 > 0.0) s = mix(s, textureLod(tNight, vec2(clamp(u.x, 0.002, 0.998) * uNT.x, u.y), 0.0), in1);',
    '    float h = p.y - s.a / max(s.r + s.g + s.b, 1e-4), up = n.y > 0.0 ? mix(0.62, 1.0, n.y) : mix(0.62, 0.16, -n.y);',
    '    s.rgb /= 1.0 + 1.1 * max(dot(s.rgb, vec3(0.3, 0.5, 0.2)) - 0.30, 0.0);',   // (where many lamps and shop windows meet, Times Square, the eye closes a little: its road was twice as bright as in photographs)
    '    c = s.rgb * (1.0 + 1.3 * air) * uNK.x * up * (0.90 * smoothstep(12.0, 3.5, h) + 0.10 * exp(-max(h, 0.0) * 0.03)) + uNK.x * vec3(0.235, 0.208, 0.176) * (1.0 - 0.78 * air) * (1.0 - 0.7 * fd) * exp(-max(h, 0.0) * 0.045); }',
    '  if (uND.w > 0.0) { vec2 u = (q - uND.xy) * uND.z; if (all(greaterThan(u, vec2(0.004))) && all(lessThan(u, vec2(0.996)))) { vec4 s = textureLod(tNight, vec2(uNT.x + u.x * uNT.y, u.y * uNT.z), 0.0); float h = p.y - s.a / max(s.r + s.g + s.b, 1e-4); c += s.rgb / (1.0 + 1.1 * max(dot(s.rgb, vec3(0.3, 0.5, 0.2)) - 0.2, 0.0)) * uNK.y * mix(1.5, 0.75, abs(n.y)) * exp(-max(h - 0.6, 0.0) * 0.55); } }',
    '  return c;',
    '}'].join('\n');

  // ------------------------------------------------------------------ who is up at this hour: the same sums here (for averages) and in the shaders (facade.js)
  // t: hours since noon, 0 to 24. a, b, c: three numbers of the window's own, 0 to 1
  N.HOURS = [
    'float litHome(float t, float a, float b, float c){ float on = 6.0 + 3.3 * a, off = 9.6 + 4.6 * b * b; if (c < 0.70) return step(on, t) * step(t, off) + step(c, 0.32) * step(17.6 + 1.9 * b, t) * step(t, 19.2 + 1.5 * a) * step(off, t); if (c > 0.955) return step(on, t) * step(t, 17.8); return step(c, 0.76) * (step(t, off) + step(19.0, t)); }',
    // a: the tenant's (a few bays of a floor), b: the window's own
    'float litWork(float t, float a, float b){ float off = 5.2 + 8.5 * a * a * a, on = 19.0 + 1.6 * a; return step(b, 0.93) * max(step(t, off) + step(on, t), step(0.86, a)); }',
    // shops: 1 open, 0 closed. late: places to eat and drink
    'float shopOpen(float t, float a, float late){ float off = 6.6 + 3.0 * a + late * 3.2, on = 19.2 + 2.6 * fract(a * 7.3); return max(step(t, off) + step(on, t), step(0.94, a)); }'].join('\n');
  function st(e, x) { return x >= e ? 1 : 0; }
  function home(t, a, b, c) { var on = 6.0 + 3.3 * a, off = 9.6 + 4.6 * b * b; if (c < 0.70) return st(on, t) * st(t, off) + st(c, 0.32) * st(17.6 + 1.9 * b, t) * st(t, 19.2 + 1.5 * a) * st(off, t); if (c > 0.955) return st(on, t) * st(t, 17.8); return st(c, 0.76) * (st(t, off) + st(19.0, t)); }
  N.shopOpen = function (a, late) { var t = U.uHr.value[0]; return t <= 6.6 + 3 * a + (late ? 3.2 : 0) || t >= 19.2 + 2.6 * (a * 7.3 % 1) || a >= 0.94; };
  function work(t, a, b) { return st(b, 0.93) * Math.max(st(t, 5.2 + 8.5 * a * a * a) + st(19.0 + 1.6 * a, t), st(0.86, a)); }
  var rnd = [], i; for (i = 0; i < 900; i++) rnd.push(((i * 0.7548776662) + 0.31) % 1, ((i * 0.5698402909) + 0.77) % 1, ((i * 0.4301597090) + 0.12) % 1);

  // light that is added to what is there: Low's tone curve lifts black a little, and every quad would add that lift again (from a dark grey, not from
  // black: down there the curve lets green through before red, and the many faint streaks on the river added up to a teal cloud)
  var ADDED = '#if defined( TONE_MAPPING )\ngl_FragColor.rgb = max(toneMapping(gl_FragColor.rgb + vec3(0.03)) - toneMapping(vec3(0.03)), 0.0);\n#endif\n#include <colorspace_fragment>\n';
  // ------------------------------------------------------------------ the picture
  var NS, ND, SP, DP = 176, STRIPS = 20, back, front, sc, cam, lampM, shopM, frontG, panes, lampG, shopG, lampO, shopO, copyM, quad, qs, dynS, dynO, dynG, dynB, nDyn = 0, MAXD = 96, step = -1, dirty = true, cx = 1e9, cz = 1e9, doneT = -9, pend = [0, 0], H, quadG, add, glow, glowG, wet, wetW, seaG, sea, movSea, mov, movWet, movWalk, movG, movB, nMov = 0, MAXG = 320, tilesN = 0, glowDirty = true;
  N.init = function () {
    var q = R.qname, r = R.renderer; NS = q === 'high' ? 1536 : q === 'low' ? 512 : 1024; ND = q === 'low' ? 256 : 512; SP = q === 'low' ? 448 : 640;
    var o = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false };
    back = new T.WebGLRenderTarget(NS, NS, o); front = new T.WebGLRenderTarget(NS + ND, NS, o); r.initRenderTarget(front); front.texture.isTexture = false; U.tNight.value = front.texture;
    U.uNT.value.set([NS / (NS + ND), ND / (NS + ND), ND / NS, 0]); cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    quadG = function () { var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
    add = { transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, toneMapped: false, side: T.DoubleSide };
    var WIN = 'uniform vec4 uW; vec4 at(vec2 p){ return vec4((p - uW.xy) * uW.z * 2.0 - 1.0, 0.0, 1.0); }\n';
    H = 'uniform sampler2D tCityH; float roof(vec2 p){ return textureLod(tCityH, p / ' + L.span + '.0, 0.0).r; }\n';
    var mat = function (vs, fs) { return new T.ShaderMaterial(Object.assign({ uniforms: { uW: { value: new T.Vector4() }, tCityH: L.U.tCityH, uHr: U.uHr }, vertexShader: WIN + vs, fragmentShader: 'precision highp float; uniform vec4 uHr;\n' + H + fs }, add)); };
    // the light on the way from the lamp's head to the ground: what stands between throws a shadow
    var SEE = 'float see(vec2 p, vec3 h){ for (int i = 0; i < 9; i++) { float f = (float(i) + 0.7) / 9.5; if (roof(mix(p, h.xy, f)) > h.z * f + 1.2) return 0.0; } return 1.0; }\n';
    lampM = mat('attribute vec4 aA; attribute vec4 aB; attribute vec3 aC; varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec3 vC; void main(){ vec2 h = aA.xy + aA.zw * aB.x; vB = aB; if (aB.z < 13.5) vB.z = 24.0; vP = h + (position.xy * 2.0 - 1.0) * vB.z; vA = vec4(h, aA.zw); vC = aC; gl_Position = at(vP); }',
      SEE + 'varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec3 vC; void main(){ vec2 d = vP - vA.xy; float a = d.x * vA.w - d.y * vA.z, c = dot(d, vA.zw), h = max(vB.y, 5.0) * (vB.z > 30.0 ? 1.5 : 1.0), e = 1.0 - smoothstep(0.55, 1.0, length(d) / vB.z); if (e <= 0.0) discard;' +
      ' a /= h * 1.45; c /= h * (c < 0.0 ? 0.85 : 1.15); float k = pow(1.0 + a * a + c * c, -1.7) * e, s = see(vP, vec3(vA.xy, vB.y)); vec3 E = vC * (k * s + 0.030 * e); gl_FragColor = vec4(E, (E.r + E.g + E.b) * vB.w); }');
    // the shops along a wall: light through every window that is open, falling across the sidewalk
    shopM = mat('attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; varying vec2 vP; varying vec2 vQ; flat varying vec4 vB; flat varying float vL; void main(){ vec2 d = aA.zw - aA.xy; float l = max(length(d), 0.01); d /= l; float s = position.x * (l + 6.0) - 3.0, o = position.y * 11.0; vP = aA.xy + d * s + vec2(-d.y, d.x) * o; vQ = vec2(s - l * 0.5, o); vB = aB; vL = l; gl_Position = at(vP); }',
      RP.Shopfront.HOURS + '\nvarying vec2 vP; varying vec2 vQ; flat varying vec4 vB; flat varying float vL; void main(){ if (vQ.y > 0.7 && roof(vP) > 3.0) discard; float d = vQ.y + 0.7, a = max(0.3, vL * 0.5 - 0.4), open = shopHours(uHr.x, vB.x, vB.y);' +
      ' vec3 c = mix(vec3(1.0, 0.76, 0.48), vec3(0.95, 0.97, 1.0), vB.z), E = c * mix(0.08, 1.0, open) * vB.w * (atan((vQ.x + a) / d) - atan((vQ.x - a) / d)) * 0.318 / (1.0 + d * d * 0.16); gl_FragColor = vec4(E * 0.75 * smoothstep(11.0, 6.0, vQ.y), 0.0); }');
    lampG = quadG(); shopG = quadG(); lampO = new T.Mesh(lampG, lampM); shopO = new T.Mesh(shopG, shopM); lampO.frustumCulled = shopO.frustumCulled = false; sc = new T.Scene(); sc.add(lampO, shopO);
    copyM = new T.ShaderMaterial({ uniforms: { tA: { value: back.texture } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D tA; void main(){ gl_FragColor = texelFetch(tA, ivec2(gl_FragCoord.xy), 0); }', depthTest: false, depthWrite: false, toneMapped: false });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); quad = new T.Mesh(g, copyM); quad.frustumCulled = false; qs = new T.Scene(); qs.add(quad);
    // what moves. aA: x, z, direction (0, 0: all round) · aB: reach, spread, height, -
    dynG = quadG(); dynB = new T.InstancedInterleavedBuffer(new Float32Array(MAXD * 12), 12); dynB.setUsage(T.DynamicDrawUsage); dynG.setAttribute('aA', new T.InterleavedBufferAttribute(dynB, 4, 0)); dynG.setAttribute('aB', new T.InterleavedBufferAttribute(dynB, 4, 4)); dynG.setAttribute('aC', new T.InterleavedBufferAttribute(dynB, 4, 8));
    dynO = new T.Mesh(dynG, mat('attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec3 vC; void main(){ vA = aA; vB = aB; vC = aC.rgb; vec2 q = position.xy * 2.0 - 1.0; if (dot(aA.zw, aA.zw) > 0.25) { float l = position.y * (aB.x + 1.0) - 1.0; vP = aA.xy + aA.zw * l + vec2(aA.w, -aA.z) * q.x * (aB.x * aB.y * 1.6 + 2.0); } else vP = aA.xy + q * aB.x; gl_Position = at(vP); }',
      'varying vec2 vP; flat varying vec4 vA; flat varying vec4 vB; flat varying vec3 vC; void main(){ vec2 d = vP - vA.xy; float k; if (dot(vA.zw, vA.zw) > 0.25) { float l = dot(d, vA.zw), x = dot(d, vec2(vA.w, -vA.z)) / (max(l, 0.0) * vB.y + 0.75), f = l / vB.x; k = smoothstep(0.0, 2.5, l) * exp(-x * x * 1.4) * (1.0 - smoothstep(0.35, 1.0, f)) / (1.0 + f * f * 5.0); } else { float f = length(d) / vB.x; k = max(0.0, 1.0 - f * f); k = k * k / (1.0 + f * f * 9.0); }' +
      ' if (k < 0.002) discard; for (int i = 1; i < 7; i++) if (roof(mix(vP, vA.xy, float(i) / 7.0)) > vB.z + 1.0) discard; vec3 E = vC * k; gl_FragColor = vec4(E, (E.r + E.g + E.b) * max(vB.z - 0.7, 0.0)); }'));
    dynO.frustumCulled = false; dynS = new T.Scene(); dynS.add(dynO);
    // the glow at every lamp's head: a small bright heart and a wide faint ring of lit haze. Far off it is never smaller than a few dots (it would flicker), but then paler: a lamp two kilometres away is a spark
    glowG = quadG(); glow = new T.Mesh(glowG, new T.ShaderMaterial({
      uniforms: Object.assign({ uK: { value: new T.Vector3() }, uPx: { value: 0.002 } }, RP.Sky.share()), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: 'attribute vec4 aA; attribute vec4 aB; uniform vec3 uK; uniform float uPx; varying vec2 vQ; varying vec4 vC; varying vec3 vW; void main(){ vQ = position.xy * 2.0 - 1.0; vec4 m = viewMatrix * vec4(aA.xyz, 1.0); float d = max(length(m.xyz), 0.1), s = uK.z * aB.w, big = max(1.0, d * uPx * 3.4 / s); float on = step(aA.w, uK.y); vC = vec4(aB.rgb * uK.x * on, big); vW = aA.xyz - cameraPosition; m.xyz *= max(0.2, 1.0 - 0.45 / d); m.xy += vQ * s * big; gl_Position = on > 0.5 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); }',
      fragmentShader: RP.Sky.HAZE_GLSL + '\nuniform vec3 uK; varying vec2 vQ; varying vec4 vC; varying vec3 vW; void main(){ float r = length(vQ), h = max(0.0, 1.0 - r); float core = exp(-r * r * 160.0 / (vC.w * vC.w) ) * 7.0 / pow(vC.w, 1.9), halo = h * h * h * 0.10 / pow(vC.w, 1.4); vec3 c = vC.rgb * (core * h + halo) * (1.0 - hazeOver(vW)); gl_FragColor = vec4(c, 1.0);\n' + ADDED + '}' }));
    glow.material.customProgramCacheKey = function () { return 'gb-glow'; }; glow.frustumCulled = false; glow.renderOrder = 8; glow.visible = false; R.scene.add(glow);
    // what a wet street mirrors of a lamp: a strip on the ground between you and it, where the shine is worked out for every pixel. Rough
    // asphalt draws it out into a streak, a puddle shows the lamp itself
    var KERB = 'vec2 cu = (vP.xz - uCurb.xy) * uCurb.z; if (uCurb.w < 0.5 || max(abs(cu.x - 0.5), abs(cu.y - 0.5)) > 0.49) discard; float on = smoothstep(0.35, 0.65, textureLod(tCurb, cu, 0.0).g) * smoothstep(0.49, 0.42, max(abs(cu.x - 0.5), abs(cu.y - 0.5))); if (on <= 0.0) discard; ';
    var shine = function (y, walk) { return new T.Mesh(glowG, new T.ShaderMaterial({   // y: how high the ground lies; walk: only where it is a sidewalk or other paving that high (the green of ground.js's picture of the kerbs)
      uniforms: Object.assign({ tCurb: RP.Ground.curb, uCurb: RP.Ground.curbAt, uK: glow.material.uniforms.uK, uWet: RP.wetU, uRain: RP.Facade.U.uRain, uT: RP.windU }, RP.Weather.coverU, RP.Sky.share(), L.U), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      vertexShader: H + 'attribute vec4 aA; attribute vec4 aB; uniform vec3 uK; flat varying vec3 vL; flat varying vec3 vC; varying vec3 vP; varying vec2 vQ; void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vL = aA.xyz; vP = vec3(0.0); vC = aB.rgb * uK.x * aB.w; vec3 c = cameraPosition; vec2 v = aA.xz - c.xz; float D = length(v), hc = c.y - ' + y + ', hl = aA.y - ' + y + '; if (aA.w > uK.y || D > 170.0 || D < 0.5 || hc < 0.05 || hl < 0.05 || dot(vec3(v.x, 0.0, v.y), -vec3(viewMatrix[0].z, 0.0, viewMatrix[2].z)) < -8.0) return;' +
        ' float s = hc / (hc + hl); vec2 g = c.xz + v * s; for (int i = 1; i < 6; i++) { float f = float(i) / 6.5; if (roof(mix(g, aA.xz, f)) > hl * f + 1.0) return; } vC *= smoothstep(170.0, 110.0, D);' +
        ' float a = s * 0.30, b = 1.0 - (1.0 - s) * 0.25, t = mix(a, b, position.y), w = 0.25 + 0.085 * D * t; vec2 q = c.xz + v * t + vec2(v.y, -v.x) / D * (position.x * 2.0 - 1.0) * w; vP = vec3(q.x, ' + y + ', q.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); vQ = position.xy * 2.0 - 1.0; }',
      fragmentShader: RP.Sky.HAZE_GLSL + '\n' + RP.Ground.NOISE + '\n' + RP.Ground.COVER + '\nuniform float uWet; uniform float uRain; uniform float uT; flat varying vec3 vL; flat varying vec3 vC; varying vec3 vP; varying vec2 vQ;' + (walk ? ' uniform sampler2D tCurb; uniform vec4 uCurb;' : '') + ' void main(){ ' + (walk ? KERB : '') + 'vec3 V = normalize(cameraPosition - vP), Q = vL - vP; float d2 = dot(Q, Q); vec3 l = Q / sqrt(d2), h = normalize(V + l); float w = length(fwidth(vP.xz)), pud = puddle(vP, 0.5) * uWet' + (walk ? ' * 0.4' : '') + ';' +
        ' vec2 j = (vec2(vn(vP.xz * 57.0) - vn(vP.xz * 57.0 + 5.3), vn(vP.xz * 51.0 + 31.0) - vn(vP.xz * 51.0 + 8.7)) * 0.12 * smoothstep(0.03, 0.006, w) + vec2(vn(vP.xz * mat2(17.0, 6.0, -6.0, 17.0)) - vn(vP.xz * 15.0 + 5.3), vn(vP.xz * 13.0 + 31.0) - vn(vP.xz * mat2(15.0, -5.0, 5.0, 15.0) + 8.7)) * 0.055 * smoothstep(0.12, 0.02, w)) + vec2(vn(vP.xz * 1.9) - 0.5, vn(vP.xz * 1.9 + 7.0) - 0.5) * 0.05; j *= 1.0 - 0.85 * pud; vec3 n = normalize(vec3(j.x, 1.0, j.y)); float r = mix(' + (walk ? '0.36' : '0.30') + ', 0.075 + 0.05 * uRain, pud), a = r * r, x = max(dot(n, h), 0.0), k = x * x * (a * a - 1.0) + 1.0;' +
        ' float D = a * a / (3.1416 * k * k), F = 0.03 + 0.97 * pow(1.0 - max(dot(V, h), 0.0), 5.0), nl = max(l.y, 0.02), nv = max(V.y, 0.02), G = 0.5 / (nl * sqrt(nv * nv * (1.0 - a * a) + a * a) + nv * sqrt(nl * nl * (1.0 - a * a) + a * a));' +
        ' vec3 c = min(vC * 110.0 / d2 * D * F * G * nl, vec3(' + (RP.R.qname === 'low' ? '0.11' : '2.4') + ') * vC) * uWet * smoothstep(1.0, 0.6, abs(vQ.x)) * smoothstep(1.0, 0.8, abs(vQ.y)) * (1.0 - hazeOver(vP - cameraPosition)); if (uCov.z > 0.5) c *= 1.0 - 0.95 * shelter(vP);' + (walk ? ' c *= on;' : '') + ' gl_FragColor = vec4(c, 1.0);\n' + ADDED + '}' })); };
    wet = shine('0.02'); wetW = shine('0.17', true); wetW.material.customProgramCacheKey = function () { return 'gb-shine-walk'; }; wetW.frustumCulled = false; wetW.renderOrder = 4; wetW.visible = false; wetW.name = 'shine on the sidewalk'; R.scene.add(wetW);
    wet.material.customProgramCacheKey = function () { return 'gb-shine'; }; wet.frustumCulled = false; wet.renderOrder = 4; wet.visible = false; wet.name = 'shine'; R.scene.add(wet);
    // and of a shop: its lit window and its sign, turned over in the ground before it. Rough asphalt smears them out toward you, a puddle shows them
    // as they are. (Every pixel asks where the wall is that it mirrors, and how much of what it takes in there is window)
    var mirror = function (y, walk) { var m = new T.Mesh(frontG, new T.ShaderMaterial({
      uniforms: Object.assign({ tCurb: RP.Ground.curb, uCurb: RP.Ground.curbAt, uK: glow.material.uniforms.uK, uHr: U.uHr, uWet: RP.wetU, uRain: RP.Facade.U.uRain, uT: RP.windU }, RP.Weather.coverU, RP.Sky.share(), L.U), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      vertexShader: H + RP.Shopfront.HOURS + '\nattribute vec4 aA; attribute vec4 aB; attribute vec4 aC; attribute vec4 aD; uniform vec3 uK; uniform vec4 uHr; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec3 vD; varying vec3 vP; varying vec2 vQ; void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vP = vec3(0.0); vQ = vec2(0.0); vC = aC; vec2 d = aA.zw - aA.xy, c = cameraPosition.xz; float l = max(length(d), 0.1), hc = cameraPosition.y - ' + y + '; d /= l; vec2 n = vec2(-d.y, d.x), m = (aA.xy + aA.zw) * 0.5 + n; vA = vec4(aA.xy, d); vB = vec4(n, l, aB.z); float D = length(m - c); vD = aD.rgb; vP.x = 0.0;' +
        ' if (uK.x < 0.02 || hc < 0.05 || D > 90.0 || dot(c - aA.xy, n) < 0.4 || shopHours(uHr.x, aB.x, aB.y) < 0.5 || dot(vec3(m.x - c.x, 0.0, m.y - c.y), -vec3(viewMatrix[0].z, 0.0, viewMatrix[2].z)) < -l - 4.0) return; float s = hc / (hc + aC.z * 1.7), p = 0.5 + 0.03 * D; vec2 g = mix(c, m, s); for (int i = 1; i < 5; i++) if (roof(mix(g, m, float(i) * 0.24)) > 3.5) return;' +
        ' vD *= smoothstep(90.0, 60.0, D) * aB.w; vC.w = smoothstep(90.0, 60.0, D) * aB.w; vec2 q = mix(c, aA.xy + d * mix(-p, l + p, position.x), mix(s, 1.0, position.y)); vP = vec3(q.x, ' + y + ', q.y); vQ = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: RP.Sky.HAZE_GLSL + '\n' + RP.Ground.NOISE + '\n' + RP.Ground.COVER + '\nuniform vec3 uK; uniform float uWet; uniform float uRain; uniform float uT; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec3 vD; varying vec3 vP; varying vec2 vQ; float part(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }' + (walk ? ' uniform sampler2D tCurb; uniform vec4 uCurb;' : '') + ' void main(){ ' + (walk ? KERB : '') +
        'vec3 V = normalize(cameraPosition - vP); float w = length(fwidth(vP.xz)), pud = puddle(vP, 0.5) * uWet' + (walk ? ' * 0.6' : '') + '; vec2 j = vec2(vn(vP.xz * mat2(17.0, 6.0, -6.0, 17.0)) - vn(vP.xz * 15.0 + 5.3), vn(vP.xz * 13.0 + 31.0) - vn(vP.xz * mat2(15.0, -5.0, 5.0, 15.0) + 8.7)) * 0.06 * smoothstep(0.12, 0.02, w) + vec2(vn(vP.xz * 1.9) - 0.5, vn(vP.xz * 1.9 + 7.0) - 0.5) * 0.05; j *= 1.0 - 0.88 * pud; vec3 n = normalize(vec3(j.x, 1.0, j.y)), R = reflect(-V, n); float k = -dot(R.xz, vB.xy); if (k < 0.02) discard; float t = max(dot(vP.xz - vA.xy, vB.xy), 0.0) / k, y = vP.y + abs(R.y) * t, u = dot(vP.xz + R.xz * t - vA.xy, vA.zw);' +
        ' float m = mix(' + (walk ? '0.105' : '0.085') + ', 0.010 + 0.015 * uRain, pud), sy = 0.05 + t * m * 2.0, su = 0.10 + 0.010 * length(cameraPosition - vP) + t * m * (0.8 + 1.5 * V.y), along = part(u, 0.35, vB.z - 0.35, su), F = (0.03 + 0.97 * pow(1.0 - max(dot(V, n), 0.12), 5.0)) * mix(0.55, 1.0, pud);' +
        ' float goods = mix(0.72, 0.45 + 0.75 * vn(vec2(u * 1.7 + vC.x * 91.0 + vA.x, y * 1.9)), smoothstep(0.7, 0.15, sy)); vec3 c = mix(vec3(1.0, 0.76, 0.48), vec3(0.95, 0.97, 1.0), vB.w) * vC.w * goods * part(y, vC.x, vC.y, sy) + vD * 1.3 * part(y, vC.y, vC.z, sy);' +
        ' c *= along * F * 0.62 * min(uK.x, 1.5) * uWet * smoothstep(0.0, 0.12, vQ.y) * (1.0 - hazeOver(vP - cameraPosition)); if (uCov.z > 0.5) c *= 1.0 - 0.8 * shelter(vP);' + (walk ? ' c *= on;' : '') + ' gl_FragColor = vec4(c, 1.0);\n' + ADDED + '}' }));
      m.material.customProgramCacheKey = function () { return 'gb-shopshine' + (walk ? '-walk' : ''); }; m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.name = walk ? 'shops in the wet sidewalk' : 'shops in the wet road'; R.scene.add(m); return m; };
    if (RP.R.qname !== 'low') { frontG = quadG(); panes = [mirror('0.02'), mirror('0.17', true)]; }
    // the same for what moves, filled every frame
    movB = new T.InstancedInterleavedBuffer(new Float32Array(MAXG * 8), 8); movB.setUsage(T.DynamicDrawUsage); movG = quadG(); movG.setAttribute('aA', new T.InterleavedBufferAttribute(movB, 4, 0)); movG.setAttribute('aB', new T.InterleavedBufferAttribute(movB, 4, 4));
    mov = new T.Mesh(movG, glow.material); movWet = new T.Mesh(movG, wet.material); movWalk = RP.R.qname === 'low' ? null : new T.Mesh(movG, wetW.material); [mov, movWet].concat(movWalk || []).forEach(function (o) { o.frustumCulled = false; o.visible = false; R.scene.add(o); }); mov.renderOrder = 8; movWet.renderOrder = 4; if (movWalk) movWalk.renderOrder = 4;
    if (RP.City && RP.City.on) { var ch = function () { dirty = glowDirty = true; }; RP.City.on('tile', ch); RP.City.on('drop', ch); N.stale = ch; }   // (N.stale(): somebody added lamps to a tile's t.night after it came)
  };
  // and what a river mirrors of one: long and broken up, because every wave shows you the lamp from another place. The sums are those of the
  // sun's glitter (water.js), on the same waves; the strip is as wide as the waves can throw the light sideways
  function seaInit() {
    if (!RP.Sea || !RP.Sea.mat) return;
    var su = RP.Sea.mat.uniforms, seaY = (RP.City.SEA + 0.30).toFixed(2); seaG = quadG();
    sea = new T.Mesh(seaG, new T.ShaderMaterial({
      uniforms: Object.assign({ uK: glow.material.uniforms.uK, uTime: su.uTime, tWave: su.tWave }, RP.Sky.share(), L.U), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, defines: RP.R.q.sea ? { SEA_FINE: '' } : {},
      vertexShader: H + 'attribute vec4 aA; attribute vec4 aB; uniform vec3 uK; flat varying vec3 vL; flat varying vec3 vC; varying vec3 vP; varying vec2 vQ; void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vL = aA.xyz; vP = vec3(0.0); vQ = vec2(0.0); vC = aB.rgb * uK.x * aB.w; vec3 c = cameraPosition; vec2 v = aA.xz - c.xz; float D = length(v), hc = c.y - ' + seaY + ', hl = aA.y - ' + seaY + '; if (aA.w > uK.y || D > 900.0 || D < 4.0 || hc < 0.1 || hl < 0.1) return;' +
        ' vC *= smoothstep(900.0, 600.0, D); vec2 g = c.xz + v * hc / (hc + hl); for (int i = 1; i < 6; i++) { float f = float(i) / 6.5; if (roof(mix(g, aA.xz, f)) > hl * f + 1.0) return; }' +
        ' float a = clamp(hc * 1.2 / D, 0.003, 0.9), t = mix(a, 0.995, position.y * position.y), w = 0.36 * mix(hc, hl, t) + 0.0015 * D * t; vec2 q = c.xz + v * t + vec2(v.y, -v.x) / D * (position.x * 2.0 - 1.0) * w; vP = vec3(q.x, ' + seaY + ', q.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); vQ = position.xy * 2.0 - 1.0; }',
      fragmentShader: RP.Sky.HAZE_GLSL + '\nuniform float uTime; uniform sampler2D tWave; flat varying vec3 vL; flat varying vec3 vC; varying vec3 vP; varying vec2 vQ; void main(){ vec3 V = normalize(cameraPosition - vP), Q = vL - vP; float d2 = dot(Q, Q); vec3 h = normalize(V + Q / sqrt(d2)); vec2 p = vP.xz;\n' + RP.Sea.SLOPE +
        '\n vec2 hs = -h.xz / max(h.y, 0.02) - sl; float s2 = spread * 0.5 + 0.0009, F = 0.02 + 0.98 * pow(1.0 - max(dot(h, V), 0.0), 5.0);' +
        ' float k = exp(-0.5 * dot(hs, hs) / s2) / (6.2832 * s2) * F / (4.0 * max(V.y, 0.03)); vec3 c = min(vC * 110.0 / d2 * k, vec3(1.7) * vC) * smoothstep(1.0, 0.6, abs(vQ.x)) * (1.0 - hazeOver(vP - cameraPosition)); gl_FragColor = vec4(c, 1.0);\n' + ADDED + '}' }));
    // (Low has no picture with room above white: a row of lamps along a highway added up to one white sheet. There each streak only takes part of the way that is left to white)
    if (RP.R.qname === 'low') { var sm = sea.material; sm.blending = T.CustomBlending; sm.blendEquation = T.AddEquation; sm.blendSrc = T.OneMinusDstColorFactor; sm.blendDst = T.OneFactor; sm.fragmentShader = sm.fragmentShader.replace('vec3(1.7) * vC)', 'vec3(1.7) * vC) * 0.4'); }
    sea.material.customProgramCacheKey = function () { return 'gb-seashine'; }; sea.frustumCulled = false; sea.renderOrder = 4; sea.visible = false; sea.name = 'river shine'; R.scene.add(sea);
    movSea = new T.Mesh(movG, sea.material); movSea.frustumCulled = false; movSea.visible = false; movSea.renderOrder = 4; R.scene.add(movSea);
  }
  N.color = function (seed, wide, o) {   // white LEDs since 2017, the avenues' a little colder; every lamp a little its own
    var a = (seed * 7.31) % 1; if (wide) { o[0] = 1.0; o[1] = 0.89 + 0.05 * a; o[2] = 0.74 + 0.14 * a; } else { o[0] = 1.0; o[1] = 0.82 + 0.07 * a; o[2] = 0.58 + 0.14 * a; } return o;
  };
  var NONE = { lamps: [], shops: [] };   // (of a tile whose lamps aren't put up yet: js/city/city.js)
  // a tile's lamps and shops, once: [x, z, dx, dz, reach, h, radius, y, r, g, b, seed] · shops (RP.Shopfront.lights): [x0, z0, x1, z1, opens, closes, how white, how strong]
  function of(t) {
    if (t.night) return t.night; if (t.told === false) return NONE; var q4 = t.stLamps, a = (!q4 && t.props && t.props[2]) || [], l = [], s = [], i, c = [0, 0, 0], hw = Math.fround;
    for (i = 0; i < a.length; i += 6) { var w = a[i + 4] > 0.5 ? 1 : 0, h = N.HEAD[w], sd = Math.abs(Math.sin(a[i] * 12.9898 + a[i + 2] * 78.233) * 43758.5453) % 1, yw = a[i + 3], I = (w ? 1.25 : 1.0) * (0.85 + 0.3 * ((sd * 13.7) % 1)); N.color(sd, w, c); if (sd > 0.985) I = 0; l.push(a[i], a[i + 2], Math.sin(yw), Math.cos(yw), h.reach, h.h, w ? 27 : 22, a[i + 1], c[0] * I, c[1] * I, c[2] * I, sd); }
    // the lamps that stand there (RP.Props.lamps): x, y, z of the light, and 0 side street, 1 crook, 2 park, 3 avenue. A lamp faces the road beside it
    if (q4) for (i = 0; i < q4.length; i += 4) {
      var X = q4[i], Z = q4[i + 2], v = q4[i + 3] | 0, dx = 0, dz = 0; sd = Math.abs(Math.sin(X * 12.9898 + Z * 78.233) * 43758.5453) % 1;
      if (v !== 2) for (var j = 0; j < 8; j++) { var ux = Math.cos(j * 0.7854), uz = Math.sin(j * 0.7854); if (RP.City.kind(X + ux * 4, Z + uz * 4) === 0) { dx += ux; dz += uz; } }
      var dl = Math.hypot(dx, dz); if (dl > 0.1) { dx /= dl; dz /= dl; } else { dx = 1; dz = 0; }
      if (v === 0 && dl > 0.1 && RP.City.kind(X + dx * 11, Z + dz * 11) === 0) v = 3;   // (a road that wide is an avenue)
      I = sd > 0.985 ? 0 : [1.0, 0.9, 0.75, 1.25][v] * (0.85 + 0.3 * ((sd * 13.7) % 1)); N.color(sd, v > 2 ? 1 : 0, c); l.push(X, Z, dx, dz, 0, q4[i + 1] - 0.15, [22, 18, 13, 36][v], 0, c[0] * I, c[1] * I, c[2] * I, sd);
    }
    s = RP.Shopfront.lights(t);
    t.night = { lamps: hw ? new Float32Array(l) : l, shops: new Float32Array(s) }; if (frontG && RP.Shopfront && RP.Shopfront.mirror) t.night.fronts = new Float32Array(RP.Shopfront.mirror(t)); return t.night;
  }
  // the lamps of the bridges and the raised highways, where bridges.js puts them: both sides every 36 m, and the pairs along the Brooklyn Bridge's walk
  var over = null;   // (W.lamps: only between these; W.more: lamps of their own, [[x, y, z], height, wide or not, how far, how strong])
  function bridges() {
    if (over || !RP.Bridges || !RP.Bridges.list.length) return over; var l = [], c = [0, 0, 0];
    function put(p, h, wide, r, k) { var sd = Math.abs(Math.sin(p[0] * 12.9898 + p[2] * 78.233) * 43758.5453) % 1 * 0.98; N.color(sd, wide, c); l.push(p[0], p[2], 0, 1, 0, h, r, p[1], c[0] * k, c[1] * k, c[2] * k, sd); }
    RP.Bridges.list.forEach(function (W) {
      if (W.d.style === 'park') return; (W.lamps || [[0, W.len]]).forEach(function (r) { for (var s = Math.ceil(r[0] / 36) * 36; s < r[1]; s += 36) { if (W.roof && s > W.roof[0] - 4 && s < W.roof[1]) continue; var q = W.at(s); put(W.p(q, 2.1 - W.hw), 8.65, 1, 27, 1.1); put(W.p(q, W.hw - 2.1), 8.65, 1, 27, 1.1); } });
      (W.more || []).forEach(function (m) { put(m[0], m[1], m[2], m[3], m[4]); });
    });
    over = { lamps: new Float32Array(l), shops: new Float32Array(0) }; return over;
  }
  // The red lights on the tops, so that no plane hits them: every roof above 120 m and every spire has one, the masts' blink slowly. Found
  // once, a mesh at a time: the highest point of each 48 m square, and only if nothing within 48 m stands higher
  var red, redM, tops = null, todo = null, gone, round, redOf = null, redP = null, redDone = false;
  function top(x, y, z, mast) { var k = Math.floor(x / 48) * 4096 + Math.floor(z / 48), t = tops[k]; if (!t) tops[k] = [x, y, z, mast]; else if (y > t[1]) { t[0] = x; t[1] = y; t[2] = z; t[3] = mast; } }
  function redInit() {
    var g = quadG(), m = glow.material, a = 'vC = vec4(aB.rgb * uK.x * on, big);'; if (m.vertexShader.indexOf(a) < 0) console.warn('red lights');
    redM = new T.ShaderMaterial({ uniforms: Object.assign({}, m.uniforms, { uPx: { value: 0.002 }, uK: { value: new T.Vector3(1, 2, 1.5) }, uT: RP.windU }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, fragmentShader: m.fragmentShader,
      vertexShader: 'uniform float uT;\n' + m.vertexShader.replace('d * uPx * 3.4 / s', 'd * uPx * 2.8 / s').replace(a, 'vC = vec4(aB.rgb * uK.x * exp(-d / 9000.0) * (aA.w < 0.0 ? 0.8 : 0.12 + 1.3 * smoothstep(0.25, 0.75, 0.5 + 0.5 * sin(uT * 3.1 + aA.w * 40.0))), big);') });
    redM.customProgramCacheKey = function () { return 'gb-red'; }; red = new T.Mesh(g, redM); red.frustumCulled = false; red.renderOrder = 8; red.visible = false; red.name = 'red lights'; R.scene.add(red);
  }
  function redFind() {
    if (redDone || !RP.Far || !RP.Far.ready || !RP.Landmarks || !RP.Landmarks.shells) return;
    if (!todo) { tops = {}; todo = []; RP.Landmarks.shells.forEach(function (m) { if (/memorial/.test(m.name)) return; var low = /_/.test(m.name) ? 120 : 92; for (var i = 0, n = m.geometry.attributes.position.count; i < n; i += 4000) todo.push([m, i, Math.min(n, i + 4000), low]); }); RP.Far.list.forEach(function (s) { for (var i = 0; i < s.n; i += 1500) todo.push({ s: s, a: i, b: Math.min(s.n, i + 1500) }); });
      gone = {}; round = []; for (var c in RP.City.cuts) { var q = RP.City.cuts[c]; if (q.k) gone[q.k + '_' + q.b] = 1; else round.push(q); } return; }
    var j = todo.pop(), i, y;
    if (!j) {
      var v = [], keep = [];
      Object.keys(tops).forEach(function (k) { var t = tops[k], a, b, o; k = +k; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) if ((a || b) && (o = tops[k + a * 4096 + b]) && (o[1] > t[1] || o[1] === t[1] && (a > 0 || !a && b > 0)) && Math.hypot(o[0] - t[0], o[2] - t[2]) < 48) return; keep.push(t); v.push(t[0], t[1] + (t[3] ? 0.6 : 2.5), t[2], t[1] > 190 ? Math.abs(Math.sin(t[0] * 12.9898 + t[2] * 78.233)) : -1, 3.4, 0.17, 0.08, t[1] > 190 ? 2.6 : 1.8); });
      var b = new T.InstancedInterleavedBuffer(new Float32Array(v), 8), g = red.geometry; g.dispose(); g.setAttribute('aA', new T.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aB', new T.InterleavedBufferAttribute(b, 4, 4)); g.instanceCount = keep.length; N.reds = keep; tops = todo = redOf = redP = null; redDone = true; return;
    }
    if (j.length) { if (j[0] !== redOf) { redOf = j[0]; redP = redOf.parent && RP.numbers(redOf.geometry.attributes.position) || []; } var P = redP; for (i = j[1]; i < j[2]; i++) if ((y = P[i * 3 + 1]) > j[3]) top(P[i * 3], y, P[i * 3 + 2], 1); return; }
    var S = j.s; for (i = j.a; i < j.b; i++) if ((y = S.bH[i * 2 + 1] / 64) > 120) {
      var x = S.x + S.bX[i * 2] / 32, z = S.z + S.bX[i * 2 + 1] / 32, n = S.bK[i] >> 12; if (gone[(S.tx + (n & 3)) + '_' + (S.tz + (n >> 2)) + '_' + (S.bK[i] & 4095)]) continue;
      for (n = 0; n < round.length; n++) if (Math.hypot(round[n].x - x, round[n].z - z) < round[n].r) break; if (n === round.length) top(x, y, z, 0);
    }
  }
  // new tiles' lists are read one a frame; true when all are ready (one that hasn't put up its lamps yet holds nobody up: it says so when it has, N.stale)
  function ready() { var C = RP.City.tiles, k; for (k in C) if (!C[k].night && C[k].told !== false) { of(C[k]); if (!L.now) return false; } return true; }
  function gather() {
    var k, t, nl = 0, ns = 0, nf = 0, l = [], s = [], f = [], r = SP * 0.5 + 40, C = RP.City.tiles, mx = cx + SP / 2, mz = cz + SP / 2;
    for (k in C) { t = C[k]; if (Math.abs(t.x0 + 128 - mx) > r + 128 || Math.abs(t.z0 + 128 - mz) > r + 128) continue; var o = of(t); l.push(o.lamps); s.push(o.shops); if (o.fronts && o.fronts.length) { f.push(o.fronts); nf += o.fronts.length; } nl += o.lamps.length; ns += o.shops.length; }
    if (bridges()) { l.push(over.lamps); nl += over.lamps.length; }
    var A = new Float32Array(nl), B = new Float32Array(ns), i = 0; l.forEach(function (a) { A.set(a, i); i += a.length; }); i = 0; s.forEach(function (a) { B.set(a, i); i += a.length; });
    var a = new T.InstancedInterleavedBuffer(A, 12), b = new T.InstancedInterleavedBuffer(B, 8); lampG.dispose(); shopG.dispose();
    lampG.setAttribute('aA', new T.InterleavedBufferAttribute(a, 4, 0)); lampG.setAttribute('aB', new T.InterleavedBufferAttribute(a, 4, 4)); lampG.setAttribute('aC', new T.InterleavedBufferAttribute(a, 3, 8)); lampG.instanceCount = nl / 12;
    shopG.setAttribute('aA', new T.InterleavedBufferAttribute(b, 4, 0)); shopG.setAttribute('aB', new T.InterleavedBufferAttribute(b, 4, 4)); shopG.setAttribute('aC', new T.InterleavedBufferAttribute(b, 4, 4)); shopG.instanceCount = ns / 8;
    if (frontG) fronts(f, nf);
    lampM.uniforms.uW.value.set(cx, cz, 1 / SP, 0); shopM.uniforms.uW.value.set(cx, cz, 1 / SP, 0); lampO.visible = nl > 0; shopO.visible = ns > 0;
  }
  function fronts(f, n) {
    var A = new Float32Array(n), i = 0; f.forEach(function (a) { A.set(a, i); i += a.length; }); var b = new T.InstancedInterleavedBuffer(A, 16); frontG.dispose();
    ['aA', 'aB', 'aC', 'aD'].forEach(function (k, j) { frontG.setAttribute(k, new T.InterleavedBufferAttribute(b, 4, j * 4)); }); frontG.instanceCount = n / 16;
  }
  function shore(x, z) { for (var r = 24; r < 100; r += 24) for (var i = 0; i < 8; i++) if (!RP.Sea.land(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r)) return true; return false; }   // a river within 100 m
  function lampHeads() {   // of every tile that is in
    var C = RP.City.tiles, k, i, v = [], w = []; glowDirty = false;
    var all = []; for (k in C) all.push(of(C[k])); if (bridges()) all.push(over);
    for (k = 0; k < all.length; k++) { var o = all[k], a = o.lamps, by = o.shore; if (sea && !by) { by = o.shore = new Uint8Array(a.length / 12); for (i = 0; i < a.length; i += 12) by[i / 12] = shore(a[i], a[i + 1]) ? 1 : 0; } for (i = 0; i < a.length; i += 12) if (a[i + 8] > 0) { v.push(a[i] + a[i + 2] * a[i + 4], a[i + 7] + a[i + 5] - 0.12, a[i + 1] + a[i + 3] * a[i + 4], a[i + 11] % 1, a[i + 8], a[i + 9], a[i + 10], 1); if (sea && by[i / 12]) w.push.apply(w, v.slice(-8)); } }
    var b = new T.InstancedInterleavedBuffer(new Float32Array(v), 8); glowG.dispose(); glowG.setAttribute('aA', new T.InterleavedBufferAttribute(b, 4, 0)); glowG.setAttribute('aB', new T.InterleavedBufferAttribute(b, 4, 4)); glowG.instanceCount = v.length / 8;
    if (sea) { b = new T.InstancedInterleavedBuffer(new Float32Array(w), 8); seaG.dispose(); seaG.setAttribute('aA', new T.InterleavedBufferAttribute(b, 4, 0)); seaG.setAttribute('aB', new T.InterleavedBufferAttribute(b, 4, 4)); seaG.instanceCount = w.length / 8; }
  }
  function paint(n) {
    var r = R.renderer, old = r.getRenderTarget(), ac = r.autoClear, h = NS / STRIPS, to = Math.min(STRIPS, step + n); r.autoClear = false;
    back.scissorTest = true; back.scissor.set(0, Math.floor(step * h), NS, Math.ceil((to - step) * h)); r.setRenderTarget(back); clear(r); r.render(sc, cam); step = to;
    if (step === STRIPS) { front.viewport.set(0, 0, NS, NS); front.scissorTest = false; r.setRenderTarget(front); r.render(qs, cam); U.uNW.value.set([cx, cz, 1 / SP, 1]); step = -1; doneT = U.uHr.value[0]; }
    r.setRenderTarget(old); r.autoClear = ac;
  }
  var _c = new T.Color(), full = false;
  function clear(r) { r.getClearColor(_c); var a = r.getClearAlpha(); r.setClearColor(0, 0); r.clear(true, false, false); r.setClearColor(_c, a); }
  function push(x, z, dx, dz, reach, spread, y, r, g, b) {
    if (nDyn >= MAXD || Math.abs(x - pend[0]) > DP * 0.5 + reach || Math.abs(z - pend[1]) > DP * 0.5 + reach) return;
    var a = dynB.array, o = nDyn++ * 12; a[o] = x; a[o + 1] = z; a[o + 2] = dx; a[o + 3] = dz; a[o + 4] = reach; a[o + 5] = spread; a[o + 6] = y; a[o + 8] = r; a[o + 9] = g; a[o + 10] = b;
  }
  N.beam = function (x, y, z, dx, dz, reach, spread, r, g, b) { push(x, z, dx, dz, reach || 34, spread || 0.36, y, r == null ? 1 : r, g == null ? 0.92 : g, b == null ? 0.78 : b); };
  N.spot = function (x, y, z, radius, r, g, b) { push(x, z, 0, 0, radius, 0, y, r, g, b); };

  // the traffic lights near you, for the haze around them and their streaks in a wet road. Which ones stand there is looked up twice a second, which
  // lens burns every frame (the rules of sigOn in city/pool.js; the lenses sit as in city/furniture.js)
  var sig = [], sigN = 0, sigX = 0, sigZ = 0, sigF = -99, SIGC = [[0.50, 0.03, 0.017], [0.46, 0.20, 0.012], [0.02, 0.27, 0.14]];
  function lens(slot, now) {   // 0 red, 1 amber, 2 green, -1 no traffic light
    if (slot < 50 || slot > 1000) return -1; var g = Math.floor((slot + 0.05) / 100), k = (((now - (slot - g * 100)) % 90) + 90) % 90;
    return g === 1 ? (k < 45 ? 2 : k < 48 ? 1 : 0) : g === 2 ? (k < 50 ? 0 : k < 85 ? 2 : k < 88 ? 1 : 0) : g === 3 ? (k < 62 ? 2 : k < 65 ? 1 : 0) : (k < 67 ? 0 : k < 85 ? 2 : k < 88 ? 1 : 0);
  }
  N.lens = lens;
  function signals(c) {
    var P = RP.Pool, i, o, k, q, fx, fz, p = c.position; if (!P || !P.near || !P.id) return;
    if (!sigN || Math.abs(R.frame - sigF) > 30 || Math.abs(p.x - sigX) + Math.abs(p.z - sigZ) > 15) {
      sigF = R.frame; sigX = p.x; sigZ = p.z; sigN = 0; var A = P.id.sighead, B = P.id.sigheadg, W = P.N;
      P.near(p.x, p.z, 130, function (s, i) { var a = s.a, j = i * W; if ((a[j + 7] !== A && a[j + 7] !== B) || a[j + 5] <= 0 || a[j + 8] < 50 || sigN >= 96) return; o = sig[sigN] || (sig[sigN] = [0, 0, 0, 0, 0, 0]); o[0] = a[j]; o[1] = a[j + 1]; o[2] = a[j + 2]; o[3] = a[j + 3]; o[4] = a[j + 4]; o[5] = a[j + 8]; sigN++; });
      sigN = sigN || 0.5;   // (none here: ask again in half a second, not every frame)
    }
    for (i = 0; i + 1 <= sigN; i++) {
      o = sig[i]; fx = Math.sin(o[3]); fz = Math.cos(o[3]); if (fx * (p.x - o[0]) + fz * (p.z - o[2]) < 0.5) continue; k = lens(o[5], RP.G.time || 0); if (k < 0) continue; q = SIGC[k];
      N.glow(o[0] + fx * 0.13, o[1] + (0.36 - k * 0.36) * o[4], o[2] + fz * 0.13, 0.27, q[0], q[1], q[2]);
    }
  }
  N.glow = function (x, y, z, size, r, g, b) { if (nMov >= MAXG) return; var a = movB.array, o = nMov++ * 8; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = -1; a[o + 4] = r; a[o + 5] = g; a[o + 6] = b; a[o + 7] = size; };

  // (R.warm, behind the loading screen: one dot of each picture drawn for good, for the card builds a shader only at its first real drawing: at dusk that was a long hitch)
  N.warm = function () {
    if (step >= 0 || U.uNW.value[3] || !RP.City || !RP.City.count) return; var r = R.renderer, old = r.getRenderTarget(), ac = r.autoClear, p = RP.G.focus || R.camera.position, n = dynG.instanceCount;
    try {
      cx = Math.round((p.x - SP / 2) / 32) * 32; cz = Math.round((p.z - SP / 2) / 32) * 32; gather(); dirty = true; r.autoClear = false; back.scissorTest = true; back.scissor.set(0, 0, 1, 1); r.setRenderTarget(back); r.render(sc, cam); dynG.instanceCount = 1; r.render(dynS, cam);
    } catch (e) { console.warn(e); }
    dynG.instanceCount = n; r.setRenderTarget(old); r.autoClear = ac;
  };
  N.frame = function () {
    var S = RP.Sky, t = (RP.Clock.h + 12) % 24, H = U.uHr.value, c = R.camera, p = RP.G.focus || c.position, i, a = 0, b = 0; if (!RP.City) return;
    H[0] = t; H[1] = S.lampK; for (i = 0; i < rnd.length; i += 3) { a += home(t, rnd[i], rnd[i + 1], rnd[i + 2]); b += work(t, rnd[i], rnd[i + 1]); } H[2] = a * 3 / rnd.length; H[3] = b * 3 / rnd.length; RP.Facade.U.uNight.value = S.lampK; RP.Facade.U.uLitWin.value = (0.3 * H[2] + 0.7 * H[3]) * Math.min(1, S.lampK * 3);
    // lamps come on one by one while the sun goes down
    N.on = RP.M.clamp((1.2 - S.elev + (RP.Weather.dark || 0) * 12) / 3.2, 0, 1); N.k = S.lampK * N.on; U.uNK.value[0] = N.k * 3.1416; U.uNK.value[1] = S.lampK * 3.1416;
    if (N.on > 0 && RP.City.count && ready()) {
      if (Math.abs(p.x - cx - SP / 2) > SP * 0.12 || Math.abs(p.z - cz - SP / 2) > SP * 0.12) { if (step < 0) { cx = Math.round((p.x - SP / 2) / 32) * 32; cz = Math.round((p.z - SP / 2) / 32) * 32; dirty = true; } }
      if (step < 0 && Math.abs(t - doneT) > 0.2) dirty = true;
      if (dirty && step < 0 && !(L.now ? RP.City.missing : !U.uNW.value[3] && RP.City.nearMissing) && L.passes) { dirty = false; step = 0; gather(); }
      if (step >= 0) paint(L.now ? 99 : !U.uNW.value[3] && S.lampK > 0.3 ? 4 : 1);   // (the first picture of an evening in five frames, not in one: that was a hitch just as the lamps came on)
      if (glowDirty && (L.now || R.frame % 30 === 0)) lampHeads();
    }
    if (S.lampK > 0.02) signals(c); else sigN = 0;
    glow.visible = N.k > 0.02 && glowG.instanceCount > 0; wet.visible = wetW.visible = glow.visible && RP.wetU.value > 0.03; mov.visible = nMov > 0; movWet.visible = nMov > 0 && RP.wetU.value > 0.03 && S.lampK > 0.02; if (movWalk) movWalk.visible = movWet.visible; if (panes) panes[0].visible = panes[1].visible = N.k > 0.02 && frontG.instanceCount > 0 && RP.wetU.value > 0.03;
    if (S.lampK > 0.03) { if (!red) redInit(); if (!redDone) { var t0 = performance.now(); do redFind(); while (todo && (L.now || performance.now() - t0 < 1)); } redM.uniforms.uK.value.set(Math.min(1, S.lampK * 1.6), 2, 0.75); redM.uniforms.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.max(200, R.renderer.domElement.height); }
    if (red) red.visible = redDone && S.lampK > 0.03;
    if (sea) { sea.visible = N.k > 0.02 && seaG.instanceCount > 0; movSea.visible = nMov > 0 && S.lampK > 0.02 && shore(c.position.x, c.position.z); }
    if (nMov) { movB.clearUpdateRanges(); movB.addUpdateRange(0, nMov * 8); movB.needsUpdate = true; movG.instanceCount = nMov; nMov = 0; }
    if (glow.visible || mov.visible) { var u = glow.material.uniforms, hz = S.fogU.value[96]; u.uK.value.set(Math.max(0.15, S.lampK * 1.5), N.on * 1.001, Math.min(4.5, 1.5 + hz * 700)); u.uPx.value = 2 * Math.tan(c.fov * Math.PI / 360) / Math.max(200, R.renderer.domElement.height); }
    // what moves
    var D = U.uND.value;
    if (nDyn && S.lampK > 0.03) {
      dynB.clearUpdateRanges && dynB.clearUpdateRanges(); dynB.addUpdateRange && dynB.addUpdateRange(0, nDyn * 12); dynB.needsUpdate = true; dynG.instanceCount = nDyn; dynO.material.uniforms.uW.value.set(pend[0] - DP / 2, pend[1] - DP / 2, 1 / DP, 0);
      var r = R.renderer, old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; front.viewport.set(NS, 0, ND, ND); front.scissor.set(NS, 0, ND, ND); front.scissorTest = true; r.setRenderTarget(front); clear(r); r.render(dynS, cam); r.setRenderTarget(old); r.autoClear = ac;
      D[0] = pend[0] - DP / 2; D[1] = pend[1] - DP / 2; D[2] = 1 / DP; D[3] = 1;
    } else D[3] = 0;
    // the next frame's window: a little ahead of the camera, in whole texels
    nDyn = 0; var g = DP / ND, dx = -c.matrixWorld.elements[8], dz = -c.matrixWorld.elements[10], l = Math.hypot(dx, dz) || 1; pend[0] = Math.round((c.position.x + dx / l * DP * 0.3) / g) * g; pend[1] = Math.round((c.position.z + dz / l * DP * 0.3) / g) * g;
  };
  RP.sys.add('night', { order: 96, init: seaInit, frame: N.frame });
})();
