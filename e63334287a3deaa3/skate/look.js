/*
 * Curb Club: light, surfaces, sky and the finished picture. Loaded before gfx.js, crew.js and rider.js; makes window.CG.
 *
 * STYLE BRIEF
 * 1. Mood: a real skate session filmed late in the day by a friend with a good camera.
 * 2. Light: one low warm sun, a cool sky filling the shadows, haze that fades into the sky behind it. LIGHT below, one set per level.
 * 3. Surfaces: real materials at real size, worn where wheels, trucks and shoes go. Muted colours; paint is faded.
 * 4. Shape language: true sizes. Nothing outlined, nothing glowing that would not glow.
 * 5. Realism: as close to real life as the browser can manage, all of it made in code.
 *
 * CG.stage(canvas, quality)  the renderer, scene, sun and camera picture: S.light(id, B), S.bake(), S.render(focus, look)
 * CG.lit(material, o)        any three.js lit material, joined to this light: far shadow, lamps, haze, finish. o adds GLSL (see lit)
 * CG.surf(name, o)           a ground or wall material by the names levels.js uses; needs uv in metres
 * CG.propMat()               for merged props with MK's color and surf (roughness, metal, glow) attributes
 * CG.U                       the uniforms every shader shares
 */
(function () {
'use strict';
const T = window.THREE, MK = window.MK, CC = window.CC, PI = Math.PI, TAU = PI * 2, { clamp, lerp } = MK;
const CG = window.CG = {};
const lin = CG.lin = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };
const vec = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(', ')})`, hex = (s) => s.replace(/#([0-9a-f]{6})\b/g, (q) => vec(lin(q))); // colours in shaders are written as on paper

// dir: towards the sun. sunK: how strong; zen: the sky overhead; hor, hor2: its edge towards the sun and away from it; glow round the sun; gnd: what the ground throws back
// up; haze per metre; cloud 0..1; ex exposure; warm, cool: the tint of the bright and the dark parts of the picture; con, sat: contrast, colour
const LIGHT = CG.LIGHT = {
  school: { dir: [-0.66, 0.37, -0.62], sunC: '#ffd3a6', sunK: 7.4, zen: '#5487c4', hor: '#ffdfba', hor2: '#ccd5dd', glow: '#ffb06c', gnd: '#776c60', skyK: 1.65, haze: 0.0036, cloud: 0.44, cloudC: '#fff0dc', ex: 0.44, warm: '#fff8ee', cool: '#f0f4ff', con: 1.07, sat: 1.0 },
  plaza: { dir: [0.90, 0.29, 0.33], sunC: '#ffc392', sunK: 7.0, zen: '#5a80b2', hor: '#ffd0a4', hor2: '#c3cbd2', glow: '#ffa05c', gnd: '#756b60', skyK: 1.6, haze: 0.0034, cloud: 0.52, cloudC: '#ffe4cf', ex: 0.47, warm: '#fff8ec', cool: '#f3f5f8', con: 1.07, sat: 0.94 },
  bay: { dir: [0.42, 0.80, -0.36], sunC: '#ffe8c8', sunK: 6.6, zen: '#5f8ccc', hor: '#e6e2d8', hor2: '#d3dbe2', glow: '#ffd9a8', gnd: '#6b6257', skyK: 1.5, haze: 0.0040, cloud: 0.3, cloudC: '#ffffff', ex: 0.62, warm: '#fff8ec', cool: '#ecf3f5', con: 1.06, sat: 0.97 },
  park: { dir: [-0.70, 0.44, 0.56], sunC: '#ffe2bf', sunK: 7.0, zen: '#4683c6', hor: '#ebe8df', hor2: '#c8d9e5', glow: '#ffd9a8', gnd: '#75716a', skyK: 1.7, haze: 0.0024, cloud: 0.45, cloudC: '#fffaf2', ex: 0.38, warm: '#fffaf2', cool: '#eef4ff', con: 1.07, sat: 1.0 }
};
LIGHT.lesson = Object.assign({}, LIGHT.park, { cloud: 0.35 });
// a few plain colours for the dust, the maps in the menus and the like
CG.INKS = { school: { low: '#b9a58c', mid: '#a88f74', top: '#6f8fc0', line: '#2a2723', fog: '#d9bfa2' }, plaza: { low: '#a99a94', mid: '#8f8390', top: '#54689c', line: '#23242b', fog: '#d8ae9c' }, bay: { low: '#a89d8c', mid: '#7f8784', top: '#52605f', line: '#1d2322', fog: '#8f9490' }, park: { low: '#b7b3a8', mid: '#9db4c0', top: '#4f7fb4', line: '#22282c', fog: '#c9d6dc' } }; CG.INKS.lesson = CG.INKS.park;

const f1 = (v) => ({ value: v == null ? 0 : v }), v3 = (a) => ({ value: new T.Vector3(...(a || [0, 0, 0])) });
const U = CG.U = { time: f1(), uSunD: v3([0, 1, 0]), uSunC: v3([1, 1, 1]), uSkyT: { value: null }, uSkyK: f1(1), uHaze: f1(0.003), uEx: f1(1), uCon: f1(1), uSat: f1(1), uWarm: v3([1, 1, 1]), uCool: v3([1, 1, 1]), uSM: { value: null }, uSMat: { value: new T.Matrix4() }, uSMon: f1(), uSMpx: { value: new T.Vector2(1, 1) }, uNz: { value: null }, uGr: { value: null }, uLp: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uLc: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uLn: { value: 0 }, uIn: f1() };

// ---------- shader code everything shares ----------
const SKYUV = 'vec2 skyUv(vec3 d) { return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5); }\n';
const FINISH = `
  uniform float uEx, uCon, uSat; uniform vec3 uWarm, uCool;
  vec3 ccTone(vec3 c) { // the film curve: bright parts roll off and lose colour, dark parts keep a little weight
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;
    vec3 a = c * (c + 0.0245786) - 0.000090537, b = c * (0.983729 * c + 0.4329510) + 0.238081; c = a / b;
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
  }
  vec3 ccFinish(vec3 c) {
    c = ccTone(max(c, 0.0) * uEx * 1.7); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(l), c, uSat); c *= mix(uCool, uWarm, smoothstep(0.02, 0.55, l));
    vec3 s = sqrt(max(c, 0.0)); s = mix(s, s * s * (3.0 - 2.0 * s), (uCon - 1.0) * 2.0); return s * s; // contrast is judged by eye, so on a curve like the eye's
  }\n`;
const FRAG = `
  uniform vec3 uSunD, uSunC; uniform sampler2D uSkyT, uNz, uGr; uniform float uHaze, uSkyK, uSMon, uIn, time; uniform mat4 uSMat; uniform vec2 uSMpx;
  uniform vec4 uLp[8]; uniform vec4 uLc[8]; uniform int uLn; varying vec3 vWP, vWN;
  #ifdef CC_FAR
  uniform highp sampler2DShadow uSM;
  #endif
  float ccIgn(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  ${SKYUV}
  // the shadow of everything that never moves, drawn once for the whole place
  float ccFar(vec3 p, vec3 n) {
    #ifdef CC_FAR
    float nl = dot(n, uSunD); vec3 q = (uSMat * vec4(p + n * (0.035 + 0.05 * (1.0 - clamp(nl, 0.0, 1.0))), 1.0)).xyz; vec2 e = abs(q.xy - 0.5); if (uSMon < 0.5 || max(e.x, e.y) > 0.499 || q.z > 1.0) return 1.0;
    float a = ccIgn(gl_FragCoord.xy) * 6.2831853, s = 0.0; mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
    #ifdef CC_FEW
    vec2 k[4]; k[0] = vec2(-0.6, -0.5); k[1] = vec2(0.7, -0.4); k[2] = vec2(-0.3, 0.7); k[3] = vec2(0.5, 0.6);
    for (int i = 0; i < 4; i++) s += texture(uSM, vec3(q.xy + r * k[i] * uSMpx * 1.3, q.z)); return s * 0.25;
    #else
    vec2 k[9]; k[0] = vec2(0.0); k[1] = vec2(-0.94, 0.09); k[2] = vec2(0.35, -0.87); k[3] = vec2(0.77, 0.52); k[4] = vec2(-0.32, 0.86); k[5] = vec2(-0.48, -0.42); k[6] = vec2(0.45, -0.18); k[7] = vec2(0.13, 0.42); k[8] = vec2(-0.78, 0.63);
    for (int i = 0; i < 9; i++) s += texture(uSM, vec3(q.xy + r * k[i] * uSMpx * 1.9, q.z)); return s / 9.0;
    #endif
    #else
    return 1.0;
    #endif
  }
  vec3 ccLamps(vec3 p, vec3 n) { vec3 c = vec3(0.0); for (int i = 0; i < 8; i++) { if (i >= uLn) break; vec3 d = uLp[i].xyz - p; float l = length(d), k = max(0.0, 1.0 - l / uLp[i].w); c += uLc[i].rgb * k * k * clamp(dot(n, d) / max(l, 0.01) * 0.8 + 0.2, 0.0, 1.0) * mix(1.0, smoothstep(0.25, 0.75, d.y / max(l, 0.01)), uLc[i].a); } return c; }
  vec3 ccHaze(vec3 c, vec3 p) { vec3 d = p - cameraPosition; float l = length(d); d /= max(l, 0.001); float k = 1.0 - exp(-l * uHaze * (1.0 - 0.55 * clamp(d.y * 3.0, 0.0, 1.0))); vec3 s = textureLod(uSkyT, skyUv(normalize(vec3(d.x, max(d.y, 0.015) + 0.02, d.z))), 5.0).rgb; return mix(c, s * mix(1.0, 0.42, uIn), k); }
  ${FINISH}`;

/*
 * Joins a three.js lit material to the light above. o: { key (a name, unique for each set of added code), near (dissolves right in front of the
 * lens), uni (uniforms), and GLSL: vdecl, vert (after begin_vertex), fdecl, color (diffuseColor), rough (roughnessFactor, metalnessFactor),
 * normal (view-space normal), emis (totalEmissiveRadiance), light (outgoingLight, before the haze), ao (float ccAo) }
 */
let LOW = false;
const lit = CG.lit = function (m, o) {
  o = o || {}; const low = LOW; m.fog = false; const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    if (o.first) old.call(m, s, r); Object.assign(s.uniforms, U, o.uni || {});
    s.vertexShader = 'varying vec3 vWP, vWN;\n' + (o.vdecl || '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 ccW = vec4(transformed, 1.0); vec3 ccN = objectNormal;
      #ifdef USE_INSTANCING
      ccW = instanceMatrix * ccW; ccN = mat3(instanceMatrix) * ccN;
      #endif
      vWP = (modelMatrix * ccW).xyz; vWN = mat3(modelMatrix) * ccN;`);
    const L = T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ccSun;');
    s.fragmentShader = `${low ? '#define CC_LOW\n#define CC_FEW\n' : ''}#define CC_FAR\n` + hex(FRAG + (o.fdecl || '')) + '\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float ccAo = 1.0;' + (o.near ? ' { float dn = distance(vWP, cameraPosition); if (dn < 1.7 && ccIgn(gl_FragCoord.xy) > smoothstep(0.5, 1.7, dn)) discard; }' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + hex(o.color || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (o.rough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + hex(o.emis || ''))
      .replace('#include <lights_fragment_begin>', 'vec3 ccWn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0); float ccSun = ccFar(vWP, ccWn);\n' + L)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n ' + (o.ao || '') + '\n { float ccK = mix(1.1, 40.0, max(metalnessFactor, 1.0 - smoothstep(0.12, 0.34, roughnessFactor))); reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / ccK; } reflectedLight.indirectDiffuse *= ccAo; reflectedLight.indirectSpecular *= ccAo * mix(1.0, 0.35, uIn); reflectedLight.directDiffuse += diffuseColor.rgb * ccLamps(vWP, ccWn) * 0.3183;')
      .replace('#include <opaque_fragment>', hex(o.light || '') + '\n outgoingLight = ccHaze(outgoingLight, vWP);\n #ifdef CC_LOW\n outgoingLight = ccFinish(outgoingLight);\n #endif\n #include <opaque_fragment>');
  };
  const key = 'cc' + (low ? 'L' : 'H') + (o.key || '') + (o.near ? 'n' : ''); m.customProgramCacheKey = () => key; return m;
};
CG.ink = lit; // its old name

// ---------- surfaces, painted by the graphics card: colour and roughness in one picture, bumps in another ----------
// Each: [metres one picture covers, how deep the bumps are drawn, code]. The code sets c (colour), r (roughness), h (height, metres),
// a (how open to the sky, 0..1) and e (glow) at u (0..1 across the picture); every noise wraps, so the picture tiles.
const NOISE = `
  float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float vn(vec2 p, vec2 w) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h1(mod(i, w)), h1(mod(i + vec2(1, 0), w)), f.x), mix(h1(mod(i + vec2(0, 1), w)), h1(mod(i + 1.0, w)), f.x), f.y); }
  float fb(vec2 u, vec2 w) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(u * w + float(i) * 0.37 * 0.0, w); w *= 2.0; a *= 0.5; } return s / 0.984; } // 0..1, wraps
  vec3 vo(vec2 p, vec2 w) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, w), d = g + h2(c + 7.0) - f; float l = dot(d, d); if (l < a) { b = a; a = l; id = h1(c + 3.0); } else if (l < b) b = l; } return vec3(sqrt(a), sqrt(b), id); }
  float crk(vec2 u, vec2 w, float t) { vec2 q = u * w + (vec2(fb(u, w * 2.0), fb(u + 0.31, w * 2.0)) - 0.5) * 1.1; vec3 v = vo(q, w); return 1.0 - smoothstep(0.0, t, v.y - v.x); } // thin cracks
  float ln(float x, float n, float t) { float d = abs(fract(x * n + 0.5) - 0.5) / n; return 1.0 - smoothstep(t * 0.5, t, d); } // n lines across, t wide (in picture units)
  // long thin marks: s of them wide, l long
  float scr(vec2 u, vec2 w, float t) { float k = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = u * w + vec2(0.0, (vn(u * vec2(3.0, 2.0) + fi, vec2(3.0, 2.0)) - 0.5) * 2.0); k = max(k, smoothstep(t, 1.0, vn(q + 17.0 * fi, w)) * smoothstep(0.35, 0.7, vn(u * vec2(5.0, 9.0) + fi * 3.0, vec2(5.0, 9.0)))); } return k; }\n`;
const conc = (base, dark, n, j) => `
  float f = fb(u, vec2(3.0)), g = fb(u + 0.4, vec2(14.0)), k = fb(u + 0.7, vec2(60.0)); c = mix(${dark}, ${base}, smoothstep(0.18, 0.78, f * 0.6 + g * 0.4)); c *= 0.92 + 0.16 * k;
  float st = smoothstep(0.62, 0.8, fb(u + 0.13, vec2(5.0))); c *= 1.0 - 0.20 * st; r = 0.86 - 0.12 * g - 0.08 * st; h = k * 0.0009 + g * 0.0016;
  float pit = (1.0 - smoothstep(0.05, 0.16, vo(u * 90.0, vec2(90.0)).x)) * step(0.72, h1(floor(u * 90.0))); h -= pit * 0.0016; c *= 1.0 - pit * 0.28;
  float cr = crk(u, vec2(3.0), 0.0065) * smoothstep(0.46, 0.64, fb(u + 0.55, vec2(4.0))); c *= 1.0 - cr * 0.5; h -= cr * 0.002; a = 1.0 - cr * 0.4;
  ${n ? `float jt = max(ln(u.x, ${n}.0, ${j}), ln(u.y, ${n}.0, ${j})); c = mix(c, ${dark} * 0.42, jt * 0.85); h -= jt * 0.006; a *= 1.0 - jt * 0.6; r = mix(r, 0.95, jt); vec2 id = floor(u * ${n}.0); c *= 0.95 + 0.1 * h1(id + 2.0);` : ''}`;
const boards = (n, len, cols, gap) => { const [a, b, d] = cols; return `
  float row = floor(u.y * ${n}.0), off = floor(h1(vec2(row, 5.0)) * 4.0) / 4.0 * ${len === 1 ? '0.0' : '1.0'}, col = floor(fract(u.x + off) * ${len}.0); vec2 id = vec2(col, row); float s = h1(id + 1.0);
  vec2 g = vec2(u.x * 4.0, u.y * 64.0) + floor(h2(id) * 64.0) * vec2(0.0, 1.0); float w = vn(u * vec2(6.0, 24.0), vec2(6.0, 24.0)); float gr = fb(vec2(u.x, u.y + (w - 0.5) * 0.012), vec2(4.0, 90.0)), fine = fb(u, vec2(12.0, 340.0));
  c = mix(${b}, ${a}, gr * 0.75 + s * 0.35); c *= 0.86 + 0.24 * fine; c = mix(c, ${d}, smoothstep(0.62, 0.86, gr) * 0.35); r = 0.66 + 0.18 * fine; h = gr * 0.0006 + fine * 0.0003;
  float jt = max(ln(u.y, ${n}.0, ${gap}), ln(fract(u.x + off), ${len}.0, ${gap})); c *= 1.0 - jt * 0.72; h -= jt * 0.004; a = 1.0 - jt * 0.6;`; };
// a block of rooms behind glass: cols x rows windows over the picture. wall: code for the wall itself
const rooms = (cols, rows, w, hh, wall, frame, glass, litK) => `
  vec2 q = u * vec2(${cols}.0, ${rows}.0), id = floor(q), f = fract(q); ${wall}
  vec2 d = abs(f - vec2(0.5, 0.52)) - vec2(${w}, ${hh}); float o = max(d.x, d.y), win = 1.0 - smoothstep(-0.004, 0.004, o), rim = win * smoothstep(-0.030, -0.022, max(d.x, d.y)); float mul = win * (1.0 - smoothstep(0.008, 0.014, abs(f.x - 0.5)));
  float s = h1(id + 9.0), on = step(1.0 - ${litK}, h1(id + 4.0)), bl = step(0.45, s) * step(f.y, 0.52 + ${hh}) * step(0.52 + ${hh} - ${hh} * 1.7 * fract(s * 7.3), f.y); vec2 rq = (f - 0.5) * 6.0 + id * 3.0;
  vec3 in0 = mix(${glass}, ${glass} * 0.45, vn(rq, vec2(999.0))); in0 = mix(in0, #a59c8c * (0.72 + 0.28 * step(0.25, fract(f.y * 46.0))), bl * 0.62); vec3 warm = mix(#ffb56a, #ffe2b4, fract(s * 13.7)) * (0.45 + 0.55 * vn(rq * 0.7 + 4.0, vec2(999.0)));
  c = mix(c, in0, win); r = mix(r, mix(0.07, 0.35, bl * 0.6), win); e = win * on * (0.35 + 0.65 * fract(s * 5.1)) * (1.0 - 0.45 * bl); c = mix(c, warm * 0.55, e * 0.8); h -= win * 0.10;
  float fr = max(rim, mul); c = mix(c, ${frame}, fr); r = mix(r, 0.5, fr); h += fr * 0.05; e *= 1.0 - fr; a *= mix(1.0, 0.75 + 0.25 * smoothstep(0.0, 0.14, 0.52 + ${hh} - f.y), win);
  float sill = step(abs(f.x - 0.5), ${w} + 0.03) * (1.0 - smoothstep(0.02, 0.03, abs(f.y - (0.52 - ${hh} - 0.03)))); c = mix(c, ${frame} * 1.05, sill); h += sill * 0.05; float drip = smoothstep(0.5, 0.9, vn(vec2(f.x * 14.0 + id.x * 5.0, 3.0), vec2(999.0))) * step(abs(f.x - 0.5), ${w}) * smoothstep(0.52 - ${hh} - 0.34, 0.52 - ${hh}, f.y) * step(f.y, 0.52 - ${hh}); c *= 1.0 - drip * 0.22;`;
const brick = (a, b, mortar, nx, ny) => `
  vec2 bq = u * vec2(${nx}.0, ${ny}.0); bq.x += 0.5 * mod(floor(bq.y), 2.0); vec2 bi = vec2(mod(floor(bq.x), ${nx}.0), floor(bq.y)), bf = fract(bq); vec2 be = min(bf, 1.0 - bf) * vec2(0.215, 0.075); float m = smoothstep(0.0035, 0.0075, min(be.x, be.y) + (fb(u, vec2(120.0)) - 0.5) * 0.004);
  float bs = h1(bi + 2.0), bn = fb(u, vec2(50.0)); vec3 bc = mix(${a}, ${b}, bs); bc = mix(bc, ${b} * 0.45, step(0.93, h1(bi + 8.0)) * 0.6); bc *= 0.78 + 0.42 * bn; c = mix(${mortar} * (0.8 + 0.3 * bn), bc, m); r = mix(0.95, 0.86, m); h = m * 0.007 + bn * 0.002; a = 0.7 + 0.3 * m; c *= 0.86 + 0.26 * fb(u + 0.2, vec2(4.0));`;
const paintMetal = (col, extra) => `
  float f = fb(u, vec2(4.0)), k = fb(u + 0.3, vec2(40.0)); c = ${col} * (0.9 + 0.16 * f); r = 0.38 + 0.16 * k; h = f * 0.0008; float ch = smoothstep(0.70, 0.76, fb(u + 0.6, vec2(16.0))); c = mix(c, #5b4a40, ch * 0.7); r = mix(r, 0.8, ch); h -= ch * 0.0004; ${extra || ''} c *= 0.94 + 0.1 * k;`;
const MATS = CG.MATS = {
  asphalt: [8, 1, `float f = fb(u, vec2(3.0)), g = fb(u + 0.4, vec2(20.0)); vec3 v = vo(u * 430.0, vec2(430.0)); c = mix(#565556, #7f7c78, smoothstep(0.25, 0.75, f * 0.7 + g * 0.3)); c *= 0.72 + 0.52 * v.z; c = mix(c, #a29c93, step(0.94, v.z) * 0.45); h = (1.0 - v.x) * 0.0012 + g * 0.002; r = 0.93 - 0.08 * f; a = 0.82 + 0.18 * (1.0 - v.x);
    float cr = crk(u, vec2(3.0), 0.0085) * smoothstep(0.46, 0.62, fb(u + 0.55, vec2(3.0))); c = mix(c, #232222, cr * 0.85); h -= cr * 0.004; float tar = crk(u + 0.37, vec2(2.0), 0.014) * smoothstep(0.5, 0.56, fb(u + 0.8, vec2(2.0))); c = mix(c, #2a2928, tar * 0.9); r = mix(r, 0.62, tar);
    float sc = scr(u, vec2(3.0, 90.0), 0.88); c *= 1.0 - sc * 0.3; float oil = smoothstep(0.70, 0.82, fb(u + 0.9, vec2(6.0))); c *= 1.0 - oil * 0.28;`],
  conc: [6, 1, conc('#b0aaa0', '#837d74', 2, '0.0022')], slab: [9, 1, conc('#a39f97', '#7f7b74', 3, '0.0010') + ' r = clamp(r - 0.34, 0.2, 1.0) ; float ty = scr(u.yx, vec2(2.0, 40.0), 0.90); c *= 1.0 - ty * 0.35; r += ty * 0.12;'],
  tile: [6, 1, `vec2 q = u * vec2(4.0), id = floor(q), f = fract(q); float s = h1(id + 1.0), sp = h1(floor(u * 512.0)), fl = fb(u, vec2(90.0)), m = fb(u + 0.3, vec2(5.0)); c = mix(#8f8a84, #b1a9a0, s * 0.7 + m * 0.3); c *= 0.84 + 0.30 * fl; c = mix(c, #54504d, step(0.86, sp) * 0.35); c = mix(c, #d6d0c6, step(0.93, h1(floor(u * 512.0) + 9.0)) * 0.3); r = 0.74 - 0.10 * s + 0.1 * fl; h = fl * 0.0006 + s * 0.0006;
    float j = max(ln(u.x, 4.0, 0.0016), ln(u.y, 4.0, 0.0016)); c = mix(c, #4a4641, j * 0.9); h -= j * 0.005; a = 1.0 - 0.6 * j; r = mix(r, 0.95, j); vec2 ed = min(f, 1.0 - f); c *= 0.90 + 0.10 * smoothstep(0.0, 0.06, min(ed.x, ed.y)); vec3 gv = vo(u * 26.0, vec2(26.0)); float gum = (1.0 - smoothstep(0.07, 0.13, gv.x)) * step(0.945, gv.z); c = mix(c, #67625e, gum * 0.5); float st = smoothstep(0.6, 0.8, fb(u + 0.13, vec2(7.0))); c *= 1.0 - st * 0.16;`],
  ply: [4.88, 1, boards(4, 2, ['#c6a478', '#a98357', '#8a653f'], '0.0008') + `
    vec2 sq = vec2(fract(fract(u.x + off) * 2.0) * 6.0, fract(u.y * 4.0) * 3.0), sf = abs(fract(sq) - 0.5) * vec2(0.4067, 0.4067); float sd = length((fract(sq) - 0.5) * vec2(0.4067)); float scw = 1.0 - smoothstep(0.004, 0.0062, sd); c = mix(c, #6d6256, scw * 0.8); h -= scw * 0.0012; r = mix(r, 0.42, scw); c *= 1.0 - 0.25 * (1.0 - smoothstep(0.005, 0.02, sd));
    float wr = scr(u.yx, vec2(2.0, 70.0), 0.83), w2 = scr(u.yx + 0.4, vec2(2.0, 46.0), 0.86); c = mix(c, #3d342c, wr * 0.42 + w2 * 0.25); r += wr * 0.1; float dm = smoothstep(0.5, 0.8, fb(u + 0.21, vec2(3.0))); c = mix(c, c * vec3(0.72, 0.70, 0.68), dm * 0.7); r -= 0.10 * (1.0 - dm);`],
  ply2: [2.44, 1, boards(2, 1, ['#a98a62', '#8a6a45', '#6d4f33'], '0.0016') + ' float dr = smoothstep(0.45, 0.85, fb(u * vec2(1.0) + 0.2, vec2(12.0, 2.0))); c *= 1.0 - dr * 0.35; r = 0.85;'],
  wood: [1.4, 1, boards(8, 1, ['#8d6a49', '#6b4c33', '#4a3323'], '0.0070') + ' c = mix(c, #8f8a80, smoothstep(0.45, 0.75, fb(u + 0.6, vec2(5.0))) * 0.45);'],
  marble: [3, 1, `float w = fb(u, vec2(3.0)), v1 = 1.0 - smoothstep(0.0, 0.05, abs(fb(u + vec2(w * 0.0 + 0.2, 0.1), vec2(3.0)) - 0.5)), v2 = 1.0 - smoothstep(0.0, 0.02, abs(fb(u + 0.6, vec2(6.0)) - 0.5)); c = mix(#c9c4bb, #aaa59c, smoothstep(0.35, 0.7, w)); c = mix(c, #7f7a74, v1 * 0.28 + v2 * 0.3); r = 0.34 + 0.18 * fb(u + 0.4, vec2(20.0)); h = fb(u, vec2(60.0)) * 0.0003; float wax = smoothstep(0.45, 0.8, fb(u + 0.33, vec2(8.0))); c *= 1.0 - wax * 0.22; float sc = scr(u, vec2(3.0, 60.0), 0.82); c *= 1.0 - sc * 0.3; r += sc * 0.2;`],
  brick: [2.58, 1, brick('#9a5a44', '#7d4334', '#a39a8c', 12, 34)],
  bricktower: [19.35, 1, brick('#8a5546', '#6d4238', '#91897d', 90, 258) + rooms(5, 6, '0.23', '0.29', '', '#d8d0c2', '#2b3238', '0.16') + ' c *= 0.9 + 0.2 * fb(u + 0.1, vec2(3.0, 2.0)); float bd = (1.0 - smoothstep(0.012, 0.02, abs(f.y - 0.015))); c = mix(c, #b0a898, bd); h += bd * 0.05;'],
  glass: [24, 1, rooms(12, 7, '0.47', '0.40', 'c = #6f7274; r = 0.45; h = 0.0;', '#4a4e52', '#26323a', '0.20') + ' c = mix(c, c * 0.8, step(0.92, f.y));'],
  glass2: [20, 1, rooms(7, 6, '0.42', '0.27', 'c = #a79f94 * (0.86 + 0.2 * fb(u, vec2(8.0, 3.0))); r = 0.85; h = fb(u, vec2(40.0)) * 0.004; float pj = ln(u.x, 7.0, 0.0010); c *= 1.0 - pj * 0.5;', '#3d3f40', '#28323a', '0.18')],
  corr: [3.2, 1, `float w = 0.5 + 0.5 * cos(u.x * 6.2831853 * 14.0), p = smoothstep(0.12, 0.45, w); h = p * 0.030; c = #8b9390 * (0.90 + 0.12 * fb(u, vec2(3.0, 6.0))); r = 0.44 + 0.14 * fb(u, vec2(24.0)); a = 0.62 + 0.38 * p; float ru = smoothstep(0.60, 0.8, fb(u + 0.4, vec2(30.0, 3.0))) * 0.55; c = mix(c, #7c5238, ru * 0.6); r += ru * 0.3; float lap = ln(u.y, 1.0, 0.0016); c *= 1.0 - lap * 0.6;`],
  roof: [6, 1, `vec3 v = vo(u * 160.0, vec2(160.0)); float f = fb(u, vec2(5.0)); c = mix(#6a665f, #8d877d, v.z) * (0.8 + 0.35 * f); r = 0.95; h = (1.0 - v.x) * 0.008; a = 0.7 + 0.3 * (1.0 - v.x);`],
  steel: [2.44, 1, `float f = fb(u, vec2(3.0)), b = fb(u, vec2(4.0, 220.0)); c = #8f9294 * (0.88 + 0.2 * f); r = 0.30 + 0.16 * b + 0.1 * f; h = b * 0.0002; float wr = scr(u.yx, vec2(2.0, 60.0), 0.78); c *= 1.0 - 0.2 * wr; r += wr * 0.15; float ru = smoothstep(0.66, 0.8, fb(u + 0.5, vec2(9.0))); c = mix(c, #7a5540, ru * 0.55); r += ru * 0.3; float j = max(ln(u.x, 1.0, 0.0012), ln(u.y, 2.0, 0.0012)); c *= 1.0 - j * 0.7; h -= j * 0.003; vec2 sq = vec2(u.x * 8.0, fract(u.y * 2.0) * 4.0), sf = fract(sq) - 0.5; float sd = length(sf * vec2(0.305)); float scw = (1.0 - smoothstep(0.006, 0.009, sd)) * step(0.5, max(step(sq.y, 1.0), step(3.0, sq.y))); c = mix(c, #5f6163, scw * 0.7); h += scw * 0.001; e = 0.0;`],
  poolb: [7, 1, conc('#a9b4b4', '#7f8c90', 0) + ' float pt = smoothstep(0.38, 0.58, fb(u + 0.24, vec2(5.0)) + 0.12 * (fb(u, vec2(50.0)) - 0.5)); c = mix(c, #7fa3b3 * (0.85 + 0.25 * f), pt * 0.80); r = mix(r - 0.12, 0.62, pt); float cv = scr(u.yx, vec2(2.0, 60.0), 0.80); c = mix(c, #55585a, cv * 0.35);'],
  poolc: [7, 1, conc('#b9b1a4', '#8d8579', 0) + ' r -= 0.16; float cv = scr(u.yx, vec2(2.0, 60.0), 0.79); c = mix(c, #57514a, cv * 0.36); float tr = smoothstep(0.55, 0.8, fb(u + 0.6, vec2(2.0, 9.0))); c *= 1.0 - tr * 0.14;'],
  pool: [3.2, 1, `vec2 q = u * 32.0, id = floor(q), f = abs(fract(q) - 0.5); float s = h1(id + 1.0), m = (1.0 - smoothstep(0.43, 0.47, max(f.x, f.y))); c = mix(#6f8f96, #8fb0b2, s) * (0.85 + 0.2 * h1(id + 5.0)); c = mix(c, #5f7f8c, step(0.86, s) * 0.6); float gone = step(0.972, h1(id + 12.0)); c = mix(c, #8b857b, gone); r = mix(0.24 + 0.12 * s, 0.9, gone); h = m * 0.0018 * (1.0 - gone) + s * 0.0004; c = mix(#97958d, c, m); r = mix(0.9, r, m); a = 0.8 + 0.2 * m; float sc = scr(u.yx, vec2(2.0, 40.0), 0.80); c *= 1.0 - sc * 0.3; r += sc * 0.25; float lm = smoothstep(0.55, 0.8, fb(u + 0.2, vec2(3.0))); c = mix(c, #a9a59a, lm * 0.28);`],
  crate: [1.3, 1, boards(8, 1, ['#a8865a', '#86653f', '#5e432a'], '0.0085') + ' vec2 nq = vec2(abs(fract(u.x * 2.0) - 0.5) * 0.65 - 0.27, (fract(u.y * 8.0) - 0.5) * 0.1625); float nd = length(vec2(nq.x, abs(nq.y) - 0.04)); float nl = 1.0 - smoothstep(0.003, 0.005, nd); c = mix(c, #3b322a, nl); c *= 0.8 + 0.3 * fb(u + 0.3, vec2(4.0));'],
  soil: [2, 1, `vec3 v = vo(u * 40.0, vec2(40.0)); float f = fb(u, vec2(8.0)); c = mix(#4a392b, #6b5540, v.z * 0.6 + f * 0.4); c = mix(c, #7d6a45, step(0.86, v.z) * 0.6); r = 0.97; h = (1.0 - v.x) * 0.014 + f * 0.02; a = 0.55 + 0.45 * (1.0 - v.x);`],
  buspaint: [2.6, 1, paintMetal('#c98a1c', 'float bk = max((1.0 - smoothstep(0.020, 0.024, abs(u.y - 0.36))), (1.0 - smoothstep(0.010, 0.014, abs(u.y - 0.27)))); c = mix(c, #1d1c1c, bk); h += bk * 0.01; r = mix(r, 0.6, bk); float ds = (1.0 - smoothstep(0.0, 0.26, u.y)); c = mix(c, #6f5f4a, ds * 0.45); r += ds * 0.25;')],
  taxi: [2, 1, paintMetal('#c7951f')], stall: [2.6, 1, paintMetal('#8b3a38', 'float bd = step(0.3, u.y) * step(u.y, 0.64); c = mix(c, #c9c0b0, bd * (1.0 - ch)); float pn = ln(u.x, 4.0, 0.002); c *= 1.0 - pn * 0.5; h -= pn * 0.003;')],
  awning: [2, 1, `float s = step(0.5, fract(u.x * 2.0)), w = 0.5 + 0.25 * sin(u.x * 6.2831853 * 160.0) + 0.25 * sin(u.y * 6.2831853 * 160.0); c = mix(#c4b9a4, #8a3f3b, s) * (0.86 + 0.16 * w); c *= 0.82 + 0.3 * fb(u, vec2(4.0)); r = 0.95; h = w * 0.0004 + fb(u, vec2(2.0, 5.0)) * 0.02;`],
  metal: [1, 1, paintMetal('#3c4042')], dark: [1, 1, paintMetal('#2c2e30')],
  rail: [1, 1, paintMetal('#7f3a33', 'float ws = smoothstep(0.45, 0.62, fb(u + 0.15, vec2(6.0, 2.0))); c = mix(c, #a2a09c, ws * 0.85); r = mix(r, 0.27, ws); e = ws;')],
  edge: [1, 1, `float f = fb(u, vec2(6.0, 3.0)), b = fb(u, vec2(3.0, 80.0)); c = #8d8c8a * (0.8 + 0.3 * f); r = 0.26 + 0.22 * b; e = 1.0; float ru = smoothstep(0.62, 0.78, fb(u + 0.5, vec2(12.0))); c = mix(c, #6d4a36, ru * 0.6); r += ru * 0.35; e *= 1.0 - ru; h = b * 0.0002;`],
  coping: [1, 1, `float f = fb(u, vec2(6.0, 3.0)), b = fb(u, vec2(3.0, 60.0)); c = #a5a4a1 * (0.82 + 0.26 * f); r = 0.22 + 0.2 * b; e = 1.0; float ru = smoothstep(0.66, 0.8, fb(u + 0.5, vec2(9.0))); c = mix(c, #75513b, ru * 0.5); r += ru * 0.35; e *= 1.0 - ru; h = b * 0.0002;`]
};
MATS.marble2 = [3, 1, MATS.marble[2].replace('#c9c4bb', '#a8948c').replace('#aaa59c', '#8a756e').replace('#7f7a74', '#6a5650')];
const METAL = { steel: 1, rail: 1, edge: 1, coping: 1, corr: 1 }, GLOW = { glass: 1, glass2: 1, bricktower: 1 }, GRAIN = { asphalt: 0.5, conc: 0.34, slab: 0.16, tile: 0.2, poolb: 0.3, poolc: 0.3, marble: 0.1, marble2: 0.1, roof: 0.4, brick: 0.3, bricktower: 0.3 };
// each level's own paint: the same surfaces, a little different in each place
const TINT = CG.TINT = { school: { rail: '#ffffff' }, plaza: { asphalt: '#dadbe2', conc: '#efe9e4', rail: '#8fa3a8' }, bay: { rail: '#d9b46a', ply: '#f4ece0' }, park: { conc: '#f3f0ea', rail: '#8f9fae' }, lesson: { conc: '#f3f0ea' } };

// ---------- the painter: runs a small program over a picture on the graphics card ----------
const QUAD = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
let RD = null; const qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qg = new T.BufferGeometry(); qg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const qm = new T.Mesh(qg); qm.frustumCulled = false; qs.add(qm);
const pass = (frag, uni, o) => new T.ShaderMaterial(Object.assign({ vertexShader: QUAD, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: uni || {}, depthTest: false, depthWrite: false, toneMapped: false }, o));
const run = (m, rt) => { if (rt && !rt.ready) { const t = rt.texture, g = t.generateMipmaps; t.generateMipmaps = false; RD.initRenderTarget(rt); t.generateMipmaps = g; rt.ready = true; } /* or its small copies are made twice, once of nothing */ qm.material = m; RD.setRenderTarget(rt); RD.render(qs, qc); };
const target = (w, h, o) => new T.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 8 }, o));
/* The slow jobs of making a place (painting its surfaces, the sky, the still shadows) wait here in order until S.render, so a menu can be on screen before they start.
   place: the job belongs to the place being made, so a newer place throws it away. */
const JOBS = [], later = (f, place) => { JOBS.push({ f, place }); };
const baked = {}, prep = {}, TWO = {}; let NRM = null, COPY = null, WARM = null; // TWO: the working picture for each size, thrown away once a place is ready
const MISS = (name) => MATS[name] || MATS.conc, sizeOf = (name) => LOW ? 512 : name === 'bricktower' ? 2048 : 1024;
// One small program for each surface. High paints two pictures at once: colour and roughness, and height with the rest, which NRM turns into bumps.
const recipe = (name) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: QUAD, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `varying vec2 vUv; layout(location = 0) out highp vec4 o0; ${LOW ? '' : 'layout(location = 1) out highp vec4 o1;'}\n` + NOISE + `void M(vec2 u, out vec3 c, out float r, out float h, out float a, out float e) { c = vec3(0.5); r = 0.8; h = 0.0; a = 1.0; e = 0.0; ${hex(MISS(name)[2])} }
  void main() { vec3 c; float r, h, a, e; M(vUv, c, r, h, a, e); o0 = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(r, 0.05, 1.0)); ${LOW ? '' : 'o1 = vec4(h * 100.0, a, e, 1.0);'} }` });
// Start every program a place needs at once: the graphics driver compiles them side by side instead of one after another.
CG.warm = (names) => { const G = new T.Scene(), l = []; for (const n of names) { const k = n + (LOW ? 'L' : ''); if (!MATS[n] || baked[k] || prep[k]) continue; const m = new T.Mesh(qg, prep[k] = recipe(n)); m.frustumCulled = false; G.add(m); l.push(m); } if (l.length) { RD.setRenderTarget(WARM || (WARM = target(1, 1, { generateMipmaps: false, minFilter: T.NearestFilter }))); RD.compile(G, qc); RD.setRenderTarget(null); } }; // (a program for the screen is not the same as one for a picture)
function bake(name) { // the two pictures of a surface, made the first time it is needed
  const key = name + (LOW ? 'L' : ''), had = baked[key]; if (had && !had.lost) return had; const [S, k] = MISS(name), n = sizeOf(name), a = had ? had.ra : target(n, n), b = LOW ? null : had && had.rb || target(n, n), A = prep[key] || recipe(name); delete prep[key];
  later(() => { if (LOW) run(A, a); else {
    let two = TWO[n]; if (!two) { two = TWO[n] = target(n, n, { count: 2, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, anisotropy: 1 }); two.textures[1].type = T.HalfFloatType; } run(A, two);
    if (!COPY) COPY = pass('uniform sampler2D t; void main() { gl_FragColor = texelFetch(t, ivec2(gl_FragCoord.xy), 0); }', { t: { value: null } }); COPY.uniforms.t.value = two.textures[0]; run(COPY, a);
    if (!NRM) NRM = pass('uniform sampler2D t; uniform vec2 q; void main() { ivec2 p = ivec2(gl_FragCoord.xy), z = textureSize(t, 0); vec4 c = texelFetch(t, p, 0); vec2 g = (c.r - vec2(texelFetch(t, ivec2((p.x + 1) % z.x, p.y), 0).r, texelFetch(t, ivec2(p.x, (p.y + 1) % z.y), 0).r)) * 0.01 * q.x; g /= max(1.0, length(g) / 1.6); vec3 v = normalize(vec3(g, 1.0)); gl_FragColor = vec4(v.xy * 0.5 + 0.5, c.g, c.b); }', { t: { value: null }, q: { value: new T.Vector2() } });
    NRM.uniforms.t.value = two.textures[1]; NRM.uniforms.q.value.set(n / S * k, 0); run(NRM, b);
  }
  A.dispose(); RD.setRenderTarget(null); });
  return (baked[key] = { a: a.texture, b: b && b.texture, S, ra: a, rb: b });
}
const shared = {}; function bakeShared() { // noise for stains that never repeat, and fine grain for anything close to the lens
  if (U.uNz.value && !shared.lost) return; const a = shared.a = shared.a || target(256, 256), b = shared.b = shared.b || target(512, 512), A = pass(NOISE + 'void main() { gl_FragColor = vec4(fb(vUv, vec2(4.0)), fb(vUv + 0.37, vec2(6.0)), fb(vUv + 0.71, vec2(16.0)), h1(floor(vUv * 256.0))); }'); later(() => { run(A, a); A.dispose(); });
  const B = pass(NOISE + 'void main() { vec3 v = vo(vUv * 96.0, vec2(96.0)); gl_FragColor = vec4(mix(0.25, 0.9, v.z) * (1.0 - 0.5 * v.x), fb(vUv, vec2(64.0)), scr(vUv, vec2(4.0, 60.0), 0.8), vn(vUv * 256.0, vec2(256.0))); }'); later(() => { run(B, b); B.dispose(); RD.setRenderTarget(null); }); U.uNz.value = a.texture; U.uGr.value = b.texture; shared.lost = false;
}

const surfs = {};
/* A material for ground and walls. o: { tint, side, key, and lit's GLSL hooks; prog: the name of the code, when several keys share it }. Colour comes from the picture and big soft stains laid over
   the whole place, so no two metres match. */
CG.surf = function (name, o) {
  o = o || {}; const id = name + JSON.stringify([o.tint, o.side, o.key, LOW]); if (surfs[id]) return surfs[id];
  const t = bake(name), low = LOW, metal = METAL[name], glow = GLOW[name], g = GRAIN[name] || 0.12, m = new T.MeshStandardMaterial({ vertexColors: true, color: o.tint || '#ffffff', roughness: 1, metalness: 0, side: o.side || T.FrontSide });
  const uni = { tA: { value: t.a }, tB: { value: t.b }, uTile: { value: 1 / t.S }, uGm: { value: new T.Vector2(g, name === 'corr' ? 0.35 : name === 'steel' ? 0.85 : low ? 0.7 : -1) } }; // uGm: how grainy, and how much of a metal (-1: the picture says). Settings, not code, so surfaces share one program
  lit(m, {
    key: 'surf' + (metal ? 'M' : '') + (glow ? 'G' : '') + (o.prog || o.key || ''), uni: Object.assign(uni, o.uni || {}), near: o.near,
    vdecl: 'varying vec2 vSt;\n' + (o.vdecl || ''), vert: 'vSt = uv;' + (o.vert || ''),
    fdecl: 'varying vec2 vSt; uniform sampler2D tA, tB; uniform float uTile; uniform vec2 uGm; vec4 sA, sB; vec3 nzA; float grn;\n' + (o.fdecl || ''),
    color: `sA = texture2D(tA, vSt * uTile); sB = ${low ? 'vec4(0.5, 0.5, 1.0, 0.0)' : 'texture2D(tB, vSt * uTile)'};
      vec2 wq = abs(vWN.y) > 0.5 ? vWP.xz : vec2(vWP.x + vWP.z, vWP.y * 1.6); vec4 z1 = texture2D(uNz, wq / 19.0), z2 = texture2D(uNz, wq.yx / 7.3 + 0.3); nzA = vec3(z1.r, z2.g, z1.b); grn = texture2D(uGr, vSt * 1.9).r;
      diffuseColor.rgb *= sA.rgb * sA.rgb; diffuseColor.rgb *= mix(0.80, 1.16, smoothstep(0.25, 0.75, z1.r * 0.6 + z2.g * 0.4)); diffuseColor.rgb *= mix(vec3(1.0), vec3(1.04, 0.99, 0.93), (z2.r - 0.5) * 1.4); diffuseColor.rgb *= 1.0 + (grn - 0.5) * uGm.x;
      ${o.color || ''}`,
    rough: `roughnessFactor = clamp(sA.a + (nzA.y - 0.5) * 0.22, 0.06, 1.0); ${metal ? 'metalnessFactor = uGm.y < 0.0 ? sB.a : uGm.y;' : ''} ${glow ? 'metalnessFactor = 0.0;' : ''} ${o.rough || ''}`,
    normal: low ? (o.normal || '') : `{ vec3 dp1 = dFdx(-vViewPosition), dp2 = dFdy(-vViewPosition); vec2 d1 = dFdx(vSt), d2 = dFdy(vSt); vec3 p2 = cross(dp2, normal), p1 = cross(normal, dp1), tt = p2 * d1.x + p1 * d2.x, bb = p2 * d1.y + p1 * d2.y; float iv = inversesqrt(max(max(dot(tt, tt), dot(bb, bb)), 1e-12)); vec2 nm = sB.xy * 2.0 - 1.0;
      vec2 gd = vec2(texture2D(uGr, vSt * 1.9 + vec2(0.004, 0.0)).r - grn, texture2D(uGr, vSt * 1.9 + vec2(0.0, 0.004)).r - grn) * uGm.x * 0.9; nm -= gd; normal = normalize(tt * iv * nm.x + bb * iv * nm.y + normal * sqrt(max(0.05, 1.0 - dot(nm, nm)))); } ${o.normal || ''}`,
    emis: (glow && !low ? 'totalEmissiveRadiance += vec3(1.0, 0.72, 0.42) * sB.a * sB.a * 1.5 * smoothstep(0.0, 0.3, sA.r);' : '') + (o.emis || ''), ao: low ? '' : 'ccAo *= sB.b;', light: o.light
  });
  return (surfs[id] = m);
};

// Everything built from modelkit shapes: colour, roughness, metal and glow are in the points themselves. Fine grain and dirt are added
// here so nothing looks like plastic; things right in front of the lens fade out.
const pm = {};
CG.propMat = function () {
  const k = LOW ? 'L' : 'H'; if (pm[k]) return pm[k]; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  return (pm[k] = lit(m, { key: 'prop', near: 1, vdecl: 'attribute vec3 surf; varying vec3 vSf;', vert: 'vSf = surf;', fdecl: 'varying vec3 vSf; float pGn;',
    color: 'vec3 pw = abs(normalize(vWN)); vec2 pq = pw.y > 0.6 ? vWP.xz : pw.x > pw.z ? vWP.zy : vWP.xy; vec4 pn = texture2D(uNz, pq * 0.6), pg = texture2D(uGr, pq * 1.3); pGn = pg.g; diffuseColor.rgb *= (0.84 + 0.32 * pn.g) * (0.93 + 0.14 * pg.r); diffuseColor.rgb *= 1.0 - 0.22 * pg.b * (1.0 - vSf.y);',
    rough: 'roughnessFactor = clamp(vSf.x + (pGn - 0.5) * 0.3, 0.08, 1.0); metalnessFactor = vSf.y;', emis: 'totalEmissiveRadiance += diffuseColor.rgb * vSf.z * 2.6;' }));
};

// ---------- pictures drawn on a canvas, for signs, murals and mesh ----------
const texCache = {};
CG.paintTex = function (name, size, fn, rep, h) {
  if (texCache[name]) return texCache[name]; const c = document.createElement('canvas'); c.width = size; c.height = h || size; const g = c.getContext('2d'), r = CC.rng(name.length * 7919 + name.charCodeAt(0) * 31); fn(g, size, r);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; const k = 1 / (rep || 4); t.repeat.set(k, k); return (texCache[name] = t);
};

// ---------- the sky: painted once for each place on a wide picture, then used for the dome, the haze and every reflection ----------
const SKY = NOISE + SKYUV + `
  uniform vec3 uD, uZen, uHor, uHo2, uGlow, uCl, uGnd; uniform float uCloud, uK;
  float f3(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 7; i++) { s += a * vn(p, vec2(4096.0)); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; } return s; }
  float dens(vec2 q) { float w = f3(q * 0.35 + 9.0), n = f3(q + w * 1.6); return smoothstep(1.0 - uCloud * 0.86, 1.24 - uCloud * 0.62, n + (w - 0.5) * 0.55); }
  void main() {
    float el = (vUv.y - 0.5) * 3.14159265, az = (vUv.x - 0.5) * 6.2831853; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); float y = max(d.y, 0.0), s = max(dot(d, uD), 0.0);
    float ts = dot(normalize(vec2(d.x, d.z)), normalize(uD.xz)) * 0.5 + 0.5; vec3 ho = mix(uHo2, uHor, ts * ts) * 1.12; vec3 c = mix(uZen, ho, exp(-y * 5.2) * 0.96); c = mix(c, mix(uHor, uGlow, 0.55), exp(-y * 9.0) * pow(s, 3.0) * 0.7); c += uGlow * (pow(s, 6.0) * 0.22 * exp(-y * 1.6) + pow(s, 40.0) * 0.32 + pow(s, 400.0) * 0.9);
    if (d.y > 0.01) { vec2 q = d.xz / (d.y + 0.11) * vec2(1.15, 1.5) + 30.0; float k = dens(q), t = dens(q + uD.xz / max(0.2, length(uD.xz)) * 0.16); float th = clamp(k - t * 0.75 + 0.35, 0.0, 1.0); vec3 cl = mix(mix(uZen, ho, 0.6) * 0.84, uCl * 1.22, th); cl += uGlow * pow(s, 10.0) * (1.0 - k) * 1.3; c = mix(c, cl, k * smoothstep(0.02, 0.22, d.y) * 0.92);
      float hi = f3(vec2(d.x, d.z) / (d.y + 0.25) * vec2(0.7, 3.4) + 70.0); c = mix(c, uCl, smoothstep(0.52, 0.82, hi) * 0.28 * smoothstep(0.08, 0.4, d.y) * (1.0 - k)); }
    c = mix(c, uGnd * mix(ho, vec3(1.0), 0.4) * 0.9, (1.0 - smoothstep(-0.10, 0.0, d.y))); gl_FragColor = vec4(c * uK, 1.0);
  }`;
const DOME = { v: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',
  f: (low) => `varying vec3 vD; uniform sampler2D uSkyT; uniform vec3 uSunD, uSunC; ${SKYUV} ${FINISH} void main() { vec3 d = normalize(vD); vec2 q = skyUv(d); vec3 c = textureLod(uSkyT, q, 0.0).rgb; float s = dot(d, uSunD); c += uSunC * (smoothstep(0.99985, 0.99993, s) * 1.6 + smoothstep(0.9975, 1.0, s) * 0.06); gl_FragColor = vec4(${low ? 'ccFinish(c)' : 'c'}, 1.0);\n#include <colorspace_fragment>\n}` };

// ---------- the stage ----------
CG.stage = function (canvas, q) {
  const low = LOW = q === 'low', R = RD = new T.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = low ? T.PCFShadowMap : T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.info.autoReset = false; R.debug.checkShaderErrors = /^(localhost|127\.|192\.168)/.test(location.hostname); // asking about each program makes loading wait for it, so only while testing
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, 0.12, 900), sun = new T.DirectionalLight(0xffffff, 1); scene.add(sun, sun.target); sun.castShadow = true; const ms = low ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); const e = low ? 9 : 11; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 90 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 1.6;
  const S = { R, scene, cam, sun, low, e, ms, dir: new T.Vector3(0, 1, 0), world: null, frame: 0, lamps: [] };
  bakeShared();
  const right = new T.Vector3(), up = new T.Vector3(), c = new T.Vector3(), db = new T.Vector2();

  // the light of a place. B.indoor: the sky is only seen through the roof lights
  let skyRT = null, envRT = null, dome = null;
  S.light = function (id, B) {
    for (let i = JOBS.length; i--;) if (JOBS[i].place) JOBS.splice(i, 1); if (B && B.mesh) CG.warm(Object.keys(B.mesh));
    const L = S.L = LIGHT[id] || LIGHT.park; S.dir.set(...L.dir).normalize(); U.uSunD.value.copy(S.dir); const sc = lin(L.sunC); U.uSunC.value.set(sc[0], sc[1], sc[2]).multiplyScalar(L.sunK * 0.5); sun.color.setRGB(sc[0], sc[1], sc[2]); sun.intensity = L.sunK; U.uHaze.value = L.haze; U.uEx.value = L.ex; U.uCon.value = L.con; U.uSat.value = L.sat; U.uWarm.value.set(...lin(L.warm)); U.uCool.value.set(...lin(L.cool)); U.uIn.value = B && B.indoor ? 1 : 0;
    heavens(L, B); S.lamps = []; U.uLn.value = 0; U.uSMon.value = 0; S.last = null; S.B0 = B;
  };
  function heavens(L, B) { // the sky, and what shiny and shaded things see of it
    if (!skyRT) skyRT = target(low ? 1024 : 2048, low ? 512 : 1024, { type: T.HalfFloatType, wrapT: T.ClampToEdgeWrapping, anisotropy: 1 }); const V = (h) => ({ value: new T.Vector3(...lin(h)) }), m = pass(SKY, { uD: { value: S.dir }, uZen: V(L.zen), uHor: V(L.hor), uHo2: V(L.hor2), uGlow: V(L.glow), uCl: V(L.cloudC), uGnd: V(L.gnd), uCloud: { value: L.cloud }, uK: { value: L.skyK } }); later(() => { run(m, skyRT); m.dispose(); R.setRenderTarget(null); }, m, true); U.uSkyT.value = skyRT.texture;
    if (!dome) { dome = new T.Mesh(new T.SphereGeometry(500, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: DOME.v, fragmentShader: DOME.f(low) })); dome.renderOrder = 6; dome.frustumCulled = false; scene.add(dome); } S.sky = dome;
    // what shiny and shaded things see: the sky and the lit ground, or a dim hall with bright roof lights
    later(() => {
    const es = new T.Scene(), pg = new T.PMREMGenerator(R), add = (g, mt, x, y, z, rx) => { const o = new T.Mesh(g, mt); o.position.set(x, y, z); if (rx) o.rotation.x = rx; es.add(o); }, B1 = (h, k) => { const a = lin(h); return new T.MeshBasicMaterial({ color: new T.Color(a[0] * k, a[1] * k, a[2] * k), side: T.DoubleSide, toneMapped: false }); };
    if (B && B.indoor) { add(new T.BoxGeometry(40, 13, 40), B1('#8d8b84', 0.42), 0, 5, 0); add(new T.PlaneGeometry(39.8, 39.8), B1('#8f8778', 0.62), 0, -1.4, 0, PI / 2); for (const x of [-12, -4, 4, 12]) add(new T.PlaneGeometry(2.2, 34), B1('#e8eef2', 5.5), x, 11.3, 0, PI / 2); add(new T.PlaneGeometry(8, 5), B1('#ffe2bb', 3.4), -19.8, 2, 0); es.children[es.children.length - 1].rotation.y = PI / 2; }
    else { es.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { t: { value: skyRT.texture } }, vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 v; uniform sampler2D t; ${SKYUV} void main() { gl_FragColor = vec4(min(textureLod(t, skyUv(normalize(v)), 2.0).rgb, vec3(3.0)), 1.0); }` }))); add(new T.CircleGeometry(48, 24), B1(L.gnd, 0.55 + L.sunK * 0.055), 0, -1.6, 0, -PI / 2); }
    const rt = pg.fromScene(es, 0, 0.1, 100); if (envRT) envRT.dispose(); envRT = rt; pg.dispose(); es.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); scene.environment = rt.texture; R.setRenderTarget(null);
    }, true);
  }
  // a lamp that lights what is round it: place, colour, strength, how far it reaches; down: only below it
  S.lamp = function (x, y, z, col, k, reach, down) { const i = U.uLn.value; if (i >= (low ? 4 : 8)) return; const a = lin(col); U.uLp.value[i].set(x, y, z, reach); U.uLc.value[i].set(a[0] * k, a[1] * k, a[2] * k, down ? 1 : 0); U.uLn.value = i + 1; S.lamps.push([x, y, z]); };

  // the shadow of the place itself: drawn once, from the sun, over the whole level. Call it when everything that stands still is in.
  let smRT = null; const smCam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400), depthM = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
  S.bake = function (G, lim) {
    S.last = [G, lim]; const W = low ? 2048 : 4096, H = W >> 1; if (!smRT) { const d = new T.DepthTexture(W, H, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; smRT = new T.WebGLRenderTarget(W, H, { depthTexture: d, depthBuffer: true, generateMipmaps: false }); }
    // fit the sun's view round the ground people see: the skating area and some way past it
    right.set(0, 1, 0).cross(S.dir).normalize(); up.copy(S.dir).cross(right); const p = new T.Vector3(), a = [1e9, -1e9, 1e9, -1e9], M = 13; for (const x of [lim[0] - M, lim[1] + M]) for (const z of [lim[2] - M, lim[3] + M]) for (const y of [-3, 5]) { p.set(x, y, z); const u = p.dot(right), v = p.dot(up); a[0] = Math.min(a[0], u); a[1] = Math.max(a[1], u); a[2] = Math.min(a[2], v); a[3] = Math.max(a[3], v); }
    Object.assign(smCam, { left: a[0], right: a[1], bottom: a[2], top: a[3], near: 1, far: 420 }); smCam.position.copy(S.dir).multiplyScalar(210); smCam.up.copy(up); smCam.lookAt(0, 0, 0); smCam.updateProjectionMatrix(); smCam.updateMatrixWorld();
    const cast = new Set(); G.traverse((o) => { if ((o.castShadow || o.userData.sunny) && !o.userData.live && o.visible) cast.add(o); }); // what is there now: things put in later throw no still shadow
    later(() => {
    const undo = []; G.updateMatrixWorld(true); G.traverse((o) => { if (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite) return; if (cast.has(o)) { undo.push([o, o.material]); o.material = o.customDepthMaterial || depthM; } else if (o.visible) { undo.push([o, null]); o.visible = false; } });
    const old = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(smRT); R.clear(); R.render(G, smCam); R.setRenderTarget(null); R.shadowMap.enabled = old; for (const [o, m] of undo) if (m) { o.material = m; o.castShadow = false; o.userData.sunny = true; } else o.visible = true;
    U.uSM.value = smRT.depthTexture; U.uSMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.4996, 0, 0, 0, 1).multiply(smCam.projectionMatrix).multiply(smCam.matrixWorldInverse); U.uSMpx.value.set(1 / W, 1 / H); U.uSMon.value = 1;
    }, true); S.cold = true;
  };

  // ---------- the finished picture (High): soft shade in corners, glow, speed, film ----------
  const post = low ? null : (() => {
    const N = { minFilter: T.LinearFilter, generateMipmaps: false, wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping, anisotropy: 1 }, hf = Object.assign({ type: T.HalfFloatType }, N), P = { w: 0, h: 0 }, BN = 5;
    const main = new T.WebGLRenderTarget(4, 4, Object.assign({ samples: 4, depthBuffer: true, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }, hf)), ao = target(4, 4, N), ao2 = target(4, 4, N), bl = Array.from({ length: BN }, () => target(4, 4, hf)), px = { value: new T.Vector2() }, tx = (v) => ({ value: v });
    const DEPTH = 'uniform sampler2D tD; uniform vec4 uCam; float dz(vec2 u) { float z = texture2D(tD, u).r * 2.0 - 1.0; return 2.0 * uCam.x * uCam.y / (uCam.y + uCam.x - z * (uCam.y - uCam.x)); } vec3 vp(vec2 u) { float d = dz(u); return vec3((u * 2.0 - 1.0) * uCam.zw * d, -d); }\n', cu = { value: new T.Vector4() };
    const AO = pass(DEPTH + `uniform vec2 px; void main() { vec3 p = vp(vUv); if (-p.z > 60.0) { gl_FragColor = vec4(1.0); return; } vec3 r = vp(vUv + vec2(px.x, 0.0)) - p, l = p - vp(vUv - vec2(px.x, 0.0)), u = vp(vUv + vec2(0.0, px.y)) - p, d = p - vp(vUv - vec2(0.0, px.y)); vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, s = 0.0, R = 0.75, sr = clamp(R / (-p.z * uCam.w * 2.0), 0.004, 0.22); for (int i = 0; i < 12; i++) { float k = (float(i) + 0.5) / 12.0, t = a + float(i) * 2.3999632; vec2 o = vec2(cos(t), sin(t)) * k * sr * vec2(px.x / px.y, 1.0); vec3 v = vp(vUv + o) - p; float q = dot(v, v); s += max(0.0, dot(v, n) / sqrt(q + 1e-4) - 0.10) * (1.0 - smoothstep(0.0, R * R * 1.6, q)); }
      gl_FragColor = vec4(clamp(1.0 - s / 12.0 * 2.5, 0.0, 1.0), 0.0, 0.0, 1.0); }`, { tD: tx(main.depthTexture), uCam: cu, px });
    const BLUR = pass(DEPTH + 'uniform sampler2D t; uniform vec2 dir; void main() { float d0 = dz(vUv), s = 0.0, w = 0.0; for (int i = -3; i <= 3; i++) { vec2 u = vUv + dir * float(i); float k = exp(-abs(dz(u) - d0) * 9.0 / (0.3 + d0 * 0.12)) * (1.0 - abs(float(i)) * 0.18); s += texture2D(t, u).r * k; w += k; } gl_FragColor = vec4(s / w, 0.0, 0.0, 1.0); }', { tD: tx(main.depthTexture), uCam: cu, t: tx(null), dir: tx(new T.Vector2()) });
    const DOWN = pass('uniform sampler2D t; uniform vec2 px; uniform float uFirst; vec3 g(vec2 o) { vec3 c = texture2D(t, vUv + o * px).rgb; if (uFirst > 0.5) { c = min(c, vec3(24.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.1, 3.2, l) * 0.9 + 0.02; c /= 1.0 + l * 0.12; } return c; } void main() { vec3 c = g(vec2(0.0)) * 0.25 + (g(vec2(-1.0, -1.0)) + g(vec2(1.0, -1.0)) + g(vec2(-1.0, 1.0)) + g(vec2(1.0, 1.0))) * 0.1875; gl_FragColor = vec4(c, 1.0); }', { t: tx(null), px: tx(new T.Vector2()), uFirst: tx(0) });
    const UP = pass('uniform sampler2D t; uniform vec2 px; void main() { vec3 c = vec3(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(t, vUv + vec2(x, y) * px).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(c / 16.0, 1.0); }', { t: tx(null), px: tx(new T.Vector2()) }, { blending: T.AdditiveBlending, transparent: true });
    const OUT = pass(`uniform sampler2D tS, tA, tG; uniform float uSpeed, time, uFlash; uniform vec2 px; ${FINISH} float hh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main() { vec2 d = vUv - vec2(0.5, 0.46); float e = dot(d, d); vec3 c = texture2D(tS, vUv).rgb; if (uSpeed > 0.01) { float k = uSpeed * smoothstep(0.10, 0.48, e) * 0.026, j = hh(gl_FragCoord.xy + time) * 0.6 + 0.4, w = 1.0; for (int i = 1; i <= 6; i++) { c += texture2D(tS, vUv - d * k * (float(i) - 1.0 + j)).rgb; w += 1.0; } c /= w; }
        float a = texture2D(tA, vUv).r, l = dot(c, vec3(0.3333)); c *= mix(a, 1.0, smoothstep(0.7, 3.2, l) * 0.65); c += texture2D(tG, vUv).rgb * 0.20; c *= 1.0 - e * 0.52; c = ccFinish(c); c = pow(max(c, 0.0), vec3(1.0 / 2.2)); float g = hh(gl_FragCoord.xy + fract(time * 7.0) * 311.0) - 0.5; c += g * 0.028 * (1.0 - 0.6 * dot(c, vec3(0.3333))); gl_FragColor = vec4(c, 1.0); }`, Object.assign({}, U, { tS: tx(main.texture), tA: tx(ao.texture), tG: tx(bl[0].texture), uSpeed: tx(0), px }));
    P.main = main; P.size = (w, h) => { if (w === P.w && h === P.h) return; P.w = w; P.h = h; main.setSize(w, h); const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1); ao.setSize(hw, hh); ao2.setSize(hw, hh); bl.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); px.value.set(1 / hw, 1 / hh); };
    P.draw = (look) => {
      R.setRenderTarget(main); R.clear(); R.render(scene, cam); const ty = Math.tan(cam.fov * PI / 360); cu.value.set(cam.near, cam.far, ty * cam.aspect, ty);
      run(AO, ao2); BLUR.uniforms.t.value = ao2.texture; BLUR.uniforms.dir.value.set(px.value.x, 0); run(BLUR, ao); BLUR.uniforms.t.value = ao.texture; BLUR.uniforms.dir.value.set(0, px.value.y); run(BLUR, ao2); OUT.uniforms.tA.value = ao2.texture;
      let src = main; bl.forEach((t, i) => { DOWN.uniforms.t.value = src.texture; DOWN.uniforms.px.value.set(1 / src.width, 1 / src.height); DOWN.uniforms.uFirst.value = i ? 0 : 1; run(DOWN, t); src = t; }); const ac = R.autoClear; R.autoClear = false; for (let i = BN - 1; i > 0; i--) { UP.uniforms.t.value = bl[i].texture; UP.uniforms.px.value.set(1 / bl[i].width, 1 / bl[i].height); run(UP, bl[i - 1]); } R.autoClear = ac;
      OUT.uniforms.uSpeed.value = (look && look.speed) || 0; run(OUT, null);
    };
    return P;
  })();

  // The graphics card can drop everything (a driver restart, a tab long in the background). three.js sends shapes and drawn pictures again by itself;
  // whatever we painted on the card we paint again, into the same pictures, so nothing else has to know.
  canvas.addEventListener('webglcontextrestored', () => {
    if (!S.L) return; JOBS.length = 0; const fresh = (t) => { if (t) t.ready = false; }; for (const k in baked) { const b = baked[k]; b.lost = true; fresh(b.ra); fresh(b.rb); } for (const n in TWO) delete TWO[n]; fresh(shared.a); fresh(shared.b); fresh(skyRT); fresh(WARM); shared.lost = true; envRT = null;
    bakeShared(); for (const k in baked) bake(LOW ? k.slice(0, -1) : k); heavens(S.L, S.B0); if (S.last) S.bake(...S.last);
  });
  S.size = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  S.fresh = () => !!S.cold; // a new place is waiting: its first S.render does all the slow work at once
  // focus: where the skaters are; their own shadows are drawn finely round it. look: { speed 0..1 }
  S.render = (focus, look) => {
    if (JOBS.length) { while (JOBS.length) JOBS.shift().f(); for (const n in TWO) { TWO[n].dispose(); delete TWO[n]; } }
    // the shadow map follows the skater in whole texels, so edges never crawl
    c.copy(focus || cam.position); right.set(0, 1, 0).cross(S.dir).normalize(); up.copy(S.dir).cross(right); const tx = 2 * e / ms, a = Math.round(c.dot(right) / tx) * tx, b = Math.round(c.dot(up) / tx) * tx, d = c.dot(S.dir);
    c.copy(right).multiplyScalar(a).addScaledVector(up, b).addScaledVector(S.dir, d); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(S.dir, 45); sun.target.updateMatrixWorld();
    R.info.reset(); if (!low || S.frame % 2 === 0) R.shadowMap.needsUpdate = true; S.frame++; if (S.cold) { S.cold = false; R.setRenderTarget(post ? post.main : null); R.compile(scene, cam); R.setRenderTarget(null); } if (post) { R.getDrawingBufferSize(db); post.size(db.x, db.y); post.draw(look); } else R.render(scene, cam);
  };
  S.size(); return S;
};
})();
