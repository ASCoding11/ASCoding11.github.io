/*
 * The helicopter's searchlight (RP.Searchlight), at dusk.
 *   light   one strong moving light for the whole scene: SL.U, eight vec4s that every lit material reads (the way the rooms do
 *           in sky.js). It lights whatever it falls on, stops at what stands in its way (five rays tell how far it gets) and
 *           up to four people in it throw a shadow
 *   beam    what is to be seen of it in the air: only from outside, strongest by the lamp and gone before it meets anything,
 *           so it has no edge anywhere. And the glare of the lamp when it points your way
 *   crew    they go round and round where you were last seen. Caught in the light for a moment, you are held: it follows you,
 *           the guards hear where you are, and the man in the door may fire. Out of sight a little while, and they have lost you
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, SL = RP.Searchlight = { held: true, k: 0 };
  var TN = SL.TUNE = {
    wide: 0.13, hold: 0.105, tight: 0.075,   // half the beam's width a metre out: searching, on you, about to fire
    get: 0.4, lose: 1.8,                     // seconds in it until they have you; out of it until they have lost you
    sweep: 8.5, ring: [5, 14],               // how fast the light moves over the ground when it searches, and how far round it goes, the longer the further
    power: 3.7, colour: [0.9, 0.97, 1.08]
  };
  // [0] the lamp, and 1 while it burns; [1] which way it points, and half its width a metre out; [2] its light, and how far it gets
  // along its middle; [3] how far it gets to the right, below, left and above of that; [4..7] people in it: feet, and height (0: none)
  SL.U = { value: new Float32Array(32) };
  SL.GLSL = [
    'uniform vec4 uBeam[8];',
    'vec3 beamAt(vec3 p){',
    '  vec3 l = p - uBeam[0].xyz, d = uBeam[1].xyz; float s = dot(l, d), R = s * uBeam[1].w; if (s <= 0.0) return vec3(0.0);',
    '  vec3 o = l - d * s; float q = dot(o, o) / (R * R); if (q >= 1.0) return vec3(0.0);',
    '  vec3 rx = normalize(vec3(d.z, 0.0, -d.x)), ry = cross(d, rx); vec2 a = vec2(dot(o, rx), dot(o, ry)) / R; vec4 w = vec4(max(a, 0.0), max(-a, 0.0)); w *= w;',
    '  float t = min(q * 2.8, 1.0), far = uBeam[2].w * (1.0 - t) + dot(w, uBeam[3]) * t / max(q, 1e-4), r = sqrt(q);',
    '  float k = smoothstep(1.0, 0.8, r) * (1.25 - 0.45 * q + 0.05 * cos(r * 21.0)) * (1.0 - smoothstep(far + 0.7, far + 2.2, s)); if (k <= 0.0) return vec3(0.0);',
    '  vec3 n = l / length(l);',
    // a body: an upright egg, narrower at the feet, somewhere between here and the lamp
    '  for (int i = 4; i < 8; i++) { vec4 m = uBeam[i]; if (m.w <= 0.0) break; vec3 e = vec3(0.27, m.w * 0.52, 0.27), c = (p - m.xyz - vec3(0.0, m.w * 0.5, 0.0)) / e, v = n / e; float u = dot(c, v) / dot(v, v);',
    '    if (u > 0.3) { c -= v * u; k *= mix(1.0, smoothstep(0.7, 1.25, dot(c, c) * mix(2.0, 0.85, clamp(c.y * 0.6 + 0.5, 0.0, 1.0))), 0.86 * smoothstep(0.3, 0.7, u)); } }',
    '  return uBeam[2].rgb * k;',
    '}'
  ].join('\n');
  // for three's chunk with the lights (sky.js, patchFog). Its shine is held down: so strong a light would turn every rough ground white
  SL.LIT = '#if defined( USE_FOG ) && defined( RE_Direct )\n\tif ( uBeam[0].w > 0.0 ) { vec3 bP = cameraPosition + vFogDir, bC = beamAt( bP ); if ( bC.g > 0.0 ) { directLight.color = bC; directLight.direction = normalize( mat3( viewMatrix ) * ( uBeam[0].xyz - bP ) ); directLight.visible = true; vec3 bS = reflectedLight.directSpecular; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); reflectedLight.directSpecular = mix( bS, reflectedLight.directSpecular, 0.3 ); } }\n#endif';

  // ------------------------------------------------------------------ what is to be seen of it in the air
  var beam, glare, uB = { value: new T.Vector4() };   // (how long the beam is, how strong, how much of the glare, -)
  function build() {
    var W2 = RP.R.q.post, at = 'vec3 d = uBeam[1].xyz, rx = normalize(vec3(d.z, 0.0, -d.x)), ry = cross(d, rx);', out = W2 ? 'gl_FragColor = vec4(c, 0.0);' : 'gl_FragColor = vec4(1.0 - exp(-c * 1.1), 0.0);';   // (Low has no exposure of its own to come after)
    function mat(vs, fs) { return new T.ShaderMaterial({ uniforms: { uBeam: SL.U, uB: uB }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, premultipliedAlpha: true, toneMapped: false, fog: false, vertexShader: 'uniform vec4 uBeam[8]; uniform vec4 uB; varying vec3 vW;\n' + vs, fragmentShader: 'uniform vec4 uBeam[8]; uniform vec4 uB; varying vec3 vW;\n' + fs }); }
    var N = 28, P = [], I = [], i; for (i = 0; i <= N; i++) { P.push(i / N * 6.28319, 0, 0, i / N * 6.28319, 1, 0); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
    beam = new T.Mesh(g, mat('void main(){ ' + at + ' float s = position.y * uB.x; vW = uBeam[0].xyz + d * s + (rx * cos(position.x) + ry * sin(position.x)) * (0.14 + s * uBeam[1].w); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      // how near the line of sight passes to the beam's middle: thick and bright there, nothing at its edge
      'void main(){ vec3 v = normalize(vW - cameraPosition), d = uBeam[1].xyz, o = cameraPosition - uBeam[0].xyz; float b = dot(v, d), D = dot(v, o), E = dot(d, o), q = max(1.0 - b * b, 0.01), s = clamp((E - b * D) / q, 0.0, uB.x), t = max(dot(d * s - o, v), 0.0);' +
      ' float R = 0.14 + s * uBeam[1].w, r = length(o + v * t - d * s) / R, k = pow(max(0.0, 1.0 - r * r), 1.5) / (R + 0.3) * min(3.0, inversesqrt(q)) * (1.0 - smoothstep(0.45, 0.96, s / uB.x)) * uB.y; vec3 c = uBeam[2].rgb * k; ' + out + ' }'));
    beam.material.side = T.DoubleSide;
    var q4 = new T.BufferGeometry(); q4.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q4.setIndex([0, 1, 2, 0, 2, 3]);
    glare = new T.Mesh(q4, mat('void main(){ vec3 c = uBeam[0].xyz, o = normalize(cameraPosition - c); float g = pow(max(dot(uBeam[1].xyz, o), 0.0), 46.0); vec4 p = viewMatrix * vec4(c + o * 1.4, 1.0); p.xy += position.xy * (0.55 + 5.5 * g); vW = vec3(position.xy, 0.05 + g); gl_Position = projectionMatrix * p; }',
      'void main(){ float r = length(vW.xy), a = atan(vW.y, vW.x), f = max(0.0, 1.0 - r); f *= f; float k = exp(-r * r * 170.0) * 5.0 + exp(-r * r * 22.0) * 0.55 + f * (0.10 + 0.07 * pow(abs(sin(a * 3.0 + 0.4)), 9.0)); vec3 c = uBeam[2].rgb * k * vW.z * uB.z; ' + out + ' }'));
    [beam, glare].forEach(function (m) { m.frustumCulled = false; m.visible = false; m.renderOrder = 5; });
  }
  SL.prepare = function () { if (!beam) build(); if (!beam.parent) { RP.R.scene.add(beam); RP.R.scene.add(glare); } beam.visible = glare.visible = false; };   // (before R.warm, so that nothing is compiled when it comes)
  SL.off = function () { SL.U.value.fill(0); SL.k = len = 0; SL.at = SL.dir = null; SL.held = true; if (beam) beam.visible = glare.visible = false; };

  // ------------------------------------------------------------------ its crew
  var LAMP = [0, -0.92, 1.87], _l = new T.Vector3(), _c = new T.Vector3(), _g = new T.Vector3(), _d = new T.Vector3(), _x = new T.Vector3(), _y = new T.Vector3(), _v = new T.Vector3();
  function lamp(h, out) { return out.set(LAMP[0], LAMP[1], LAMP[2]).applyQuaternion(h.q).add(h.pos); }
  function say(t) { if (RP.G.time - (SL.saidT || -99) < 9) return; SL.saidT = RP.G.time; RP.emit('sub', t, 3); }
  // every step while it is in the air. SL.held: they have you (by day they just look)
  SL.step = function (h, p, dt) {
    if (!RP.G.night) { SL.held = true; return; }
    var AL = RP.Alert, S = SL; lamp(h, _l); _c.set(p.pos.x, p.pos.y + (p.stealth ? 0.7 : 1.1), p.pos.z);
    if (!S.at) { S.at = (AL.searchCentre || p.pos).clone(); S.c = S.at.clone(); S.seen = S.gone = S.eye = S.w = S.toldT = 0; S.held = false; S.clear = false; S.tan = TN.wide; S.saidT = -99; }
    if ((S.eye -= dt) <= 0) { S.eye = 0.12; S.clear = p.alive && RP.W.los(_l.x, _l.y, _l.z, _c.x, _c.y, _c.z) && !RP.AI.smoky(_l.x, _l.y, _l.z, _c) && RP.B.leavesBetween(_l.x, _l.y, _l.z, _c.x, _c.y, _c.z) <= 0.8; }
    _d.subVectors(S.at, _l).normalize(); _v.subVectors(_c, _l); var s = _v.dot(_d), off = s > 0 ? _v.addScaledVector(_d, -s).length() / (s * S.tan) : 9;
    if (S.clear && off < 1.05) { S.seen += dt; S.gone = 0; } else { S.seen = Math.max(0, S.seen - dt * 0.7); S.gone += dt; }
    if (!S.held && S.seen > TN.get) { S.held = true; say('Radio: Air unit has them in the light.'); }
    if (S.held && S.gone > TN.lose) { S.held = false; S.seen = 0; S.c.copy(p.pos); S.w = 0; say('Radio: Air unit has lost them. Searching.'); }
    if (S.held && S.gone < 0.2) { S.c.copy(p.pos); if ((S.toldT -= dt) <= 0) { S.toldT = 0.6; AL.seen(p.pos); RP.AI.squad.know(p.pos, 0.6); } }
    if (S.held && S.gone < 0.7) _g.set(p.pos.x + (p.vel ? p.vel.x : 0) * 0.15, p.pos.y + 0.5, p.pos.z + (p.vel ? p.vel.z : 0) * 0.15);
    else {
      if (AL.searchCentre && RP.G.time - AL.seenT < 1) { S.c.copy(AL.searchCentre); S.w = 0; }   // (somebody on the ground sees you)
      S.w += dt; var r = Math.min(TN.ring[1], TN.ring[0] + S.w * 0.7); _g.set(S.c.x + Math.sin(S.w * 0.83 + 0.6) * r, S.c.y, S.c.z + Math.sin(S.w * 0.61 + 1.9) * r * 0.85); _g.y = Math.max(RP.W.water, RP.W.ground(_g.x, _g.z, S.c.y + 1.5).y);
    }
    var D = S.at.distanceTo(_g), go = S.held ? Math.min(D, D * (1 - Math.exp(-dt * 5)) + 1.5 * dt) : Math.min(D, (TN.sweep + (D > 16 ? 14 : 0)) * dt); if (D > 0.001) S.at.lerp(_g, go / D);
    S.tan = M.damp(S.tan, S.held ? h.tell > 0 || h.burst > 0 ? TN.tight : TN.hold : TN.wide, 5, dt);
  };

  SL.lit = function () { return SL.k > 0 && SL.held && SL.gone < 0.2; };   // (are you standing in it?)

  // ------------------------------------------------------------------ every frame: from where its lamp is drawn
  var turn = 0, len = 0;
  function reach(o, dx, dy, dz) { var r = RP.W.ray(o.x, o.y, o.z, dx, dy, dz, 120); return r ? r.t : 120; }
  SL.frame = function (h, p, dt, from) {
    var S = SL, U = S.U.value, on = !!RP.G.night && !!S.at && h.state !== 'down' && h.state !== 'out', i;
    S.k = M.approach(S.k, on ? 1 : 0, on ? 1.6 : 3, dt); if (!beam) return; if (S.k <= 0 || !S.at) { U[3] = 0; beam.visible = glare.visible = false; return; }
    _d.subVectors(S.at, from).normalize(); if (!S.dir) S.dir = _d.clone(); S.dir.lerp(_d, dt > 0.2 ? 1 : 1 - Math.exp(-dt * 22)).normalize(); _d.copy(S.dir);
    _x.set(_d.z, 0, -_d.x).normalize(); _y.crossVectors(_d, _x);
    var tan = S.tan, hot = h.tell > 0 || h.burst > 0 ? 1.35 : 1, P = TN.power * S.k * hot, k = dt > 0.2 ? 1 : 1 - Math.exp(-dt * 16);
    U[0] = from.x; U[1] = from.y; U[2] = from.z; U[3] = 1; U[4] = _d.x; U[5] = _d.y; U[6] = _d.z; U[7] = tan; for (i = 0; i < 3; i++) U[8 + i] = TN.colour[i] * P;
    // how far it gets: along the middle, and at one of four places round it in turn
    U[11] = reach(from, _d.x, _d.y, _d.z); turn = (turn + 1) & 3; for (i = 0; i < 4; i++) { if (i !== turn && U[12 + i] && dt <= 0.2) continue;
      var a = i & 1 ? 0 : i ? -1 : 1, b = i & 1 ? i === 1 ? 1 : -1 : 0; _v.copy(_d).addScaledVector(_x, a * tan * 0.6).addScaledVector(_y, b * tan * 0.6).normalize(); var f = reach(from, _v.x, _v.y, _v.z); U[12 + i] = U[12 + i] ? U[12 + i] + (f - U[12 + i]) * Math.min(1, k * 4) : f; }
    // who stands in it
    var n = 0; function body(e) { if (n > 3 || !e.actor || !e.actor.root || e.vehicle || e.actor.rag || e.alive === false) return; var q = e.actor.root.position; _v.subVectors(q, from); var s = _v.dot(_d); if (s < 0 || _v.addScaledVector(_d, -s).length() > s * tan * 1.2 + 1) return; var o = 16 + n * 4; e.actor.head(_c); U[o] = q.x; U[o + 1] = q.y; U[o + 2] = q.z; U[o + 3] = Math.max(0.6, _c.y - q.y + 0.12); n++; }
    body(p); RP.G.guards.forEach(body); RP.G.civilians.forEach(body); for (; n < 4; n++) U[19 + n * 4] = 0;
    // from inside it nothing shows but the glare
    _v.subVectors(RP.R.camera.position, from); var sc = _v.dot(_d), rc = _v.addScaledVector(_d, -sc).length() / Math.max(0.5, sc * tan);
    len = dt > 0.2 || !len ? U[11] : M.damp(len, U[11], 9, dt);   // (what its rim meets on the way matters little: it is thin there)
    uB.value.set(Math.max(4, len), 0.085 * (sc > len + 3 || sc < 0 ? 1 : M.smooth((rc - 1.05) / 0.8)), S.k, 0); beam.visible = uB.value.y > 0.0005; glare.visible = true;
  };
})();
