/* WWII: Frontline: the loading screen and the title menu (December 2026, after Call of Duty: Ghosts). Both are dark, with
   a big masked soldier on the right and the menu on the left as a stack of thin bars, the chosen one lit, with a line
   under it saying what it does. Everything here is made in code as the page opens:
   - the soldier (paint): a close three-quarter bust of a special-forces operator in the soldiers' modern kit (gear.js),
     drawn by a fragment shader that marches rays through shapes blended together (signed distances): a high-cut
     helmet in a camouflage cover with its edge trim, side rails, hook-and-loop panels and a counterweight, a four-tube
     night sight swung up on its mount, a headset on arms from the rails, a black rubber gas mask with amber eyepieces
     in clipped steel rings, the speaking unit and a filter on the left cheek, its harness over a knit hood, the shirt's
     collar, a plate carrier's padded shoulder straps and a radio aerial behind the shoulder. It is lit like a poster:
     a warm key from the menu's side that pools on his head and leaves the near half of the face in the dark, a cold
     back light that rims the far edge and glows in the haze just outside it, soft shadows and occlusion, dust in the
     hollows, rain falling through the light, then graded nearly to black and white with film grain; through the lit
     eyepiece the key comes amber, and behind each a pupil just catches the light. No national or other symbols on him.
     It is drawn once, on a graphics context of its own made without three.js (so AutoRes never sees it), its program
     built off the main thread where the browser can (KHR_parallel_shader_compile) and drawn a band of rows at a time
     so no single draw is long, copied into the loading screen's and the title's canvases, and the context let go. Once
     the loading screen has faded it leaves the page, and its copy of the picture with it;
   - the grit: a speckled mask (noise in a 2D canvas, as a picture in a CSS variable) that chips the stencil titles;
   - the smoke (the same kind of picture) drifting behind the soldier on the loading screen and over him on the title,
     which mission is loading, with a tip under the bar;
   - the title menu: up and down (or W and S) move the lit bar, the mouse lights what it is over, and the line under
     the menu follows it (Deploy shows the mission's own line, which main.js writes into #t-line); the content note a
     first visit shows before the title has the same look, its two choices bars that move the same way.
   This file loads first, before three.js, so the soldier can be drawing while the rest of the game downloads; it
   only reads MO (words, the mission) once the page has loaded. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  /* ---- the soldier ---- */
  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  const FS = `precision highp float;
uniform vec2 uRes;
float gM;
vec3 rY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 rX(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
float sdEll(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float sdBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float sdCyl(vec3 p, vec3 a, vec3 n, float r, float l, float rr){ vec3 q = p - a; float z = dot(q, n); vec2 d = vec2(length(q - n * z) - r + rr, abs(z - 0.5 * l) - 0.5 * l + rr); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rr; }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float fbm3(vec3 p){ return 0.5 * vn3(p) + 0.25 * vn3(p * 2.03 + 3.1) + 0.125 * vn3(p * 4.07 + 7.7) + 0.0625 * vn3(p * 8.1 + 1.3); }
float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
float vn2(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm2(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }

// the pose: the head turned toward the menu (screen left), the chin down a little; the body turned further
const float HY = 0.58, HP = -0.1, BY = 0.86;
vec3 toHead(vec3 p){ return rX(rY(p, HY), HP); }
vec3 toBody(vec3 p){ return rY(p - vec3(0.0, 0.024, -0.012), BY); }
// lights, as directions toward them: the key low from the menu's side, the rim behind on the other side, a faint fill from the front
const vec3 LK = vec3(-0.9144, 0.3861, 0.1219), LR = vec3(0.5764, 0.2584, -0.7752), LF = vec3(0.1932, 0.0966, 0.9764);
// materials: 1 helmet cover, 2 hard polymer (rails, shroud, mount, housing, headset), 3 night-vision tube, 4 night-vision glass, 5 mask rubber,
// 6 eyepiece ring, 7 eyepiece lens, 8 speaking unit and filter, 9 hood knit, 10 harness strap, 11 shirt, 12 plate carrier nylon, 13 aerial and cable
const vec3 E1 = vec3(0.033, 0.006, 0.079), N1 = vec3(0.2873, 0.0479, 0.9566);      // his left eyepiece (x mirrored for the right)
const vec3 VC = vec3(0.0, -0.064, 0.08), VN = vec3(0.0, -0.2873, 0.9578);          // the speaking unit
const vec3 FC = vec3(0.05, -0.066, 0.05), FN = vec3(0.7962, -0.3279, 0.5084);      // the filter, on his left cheek
float map(vec3 p){
  vec3 h = toHead(p), b = toBody(p); float d = 1e3; gM = 0.0;
  // ===== the body: the shirt from the neck to the upper arms, its collar, the plate carrier's front and its straps, the aerial
  float tor = sdEll(b - vec3(0.0, -0.45, -0.024), vec3(0.17, 0.2, 0.108));
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0;
    tor = smin(tor, sdCap(b, vec3(s * 0.045, -0.238, -0.042), vec3(s * 0.15, -0.282, -0.034), 0.045), 0.045);
    tor = smin(tor, sdEll(b - vec3(s * 0.182, -0.322, -0.026), vec3(0.06, 0.064, 0.066)), 0.05);
    tor = smin(tor, sdCap(b, vec3(s * 0.194, -0.35, -0.022), vec3(s * 0.22, -0.78, 0.0), 0.058), 0.045); }
  tor += 0.0018 * sin(b.y * 80.0 + 6.0 * sin(b.x * 17.0)) * smoothstep(-0.27, -0.38, b.y) + 0.0012 * sin(b.x * 60.0 + b.y * 30.0);
  d = tor; gM = 11.0;
  // the front plate bag rides high, its top at the notch of the collarbones, the corners cut; rows of webbing and a panel on it
  vec3 q = rX(b - vec3(0.0, -0.41, 0.112), 0.3);
  float pb = sdBox(q, vec3(0.124, 0.17, 0.02), 0.011);
  pb = smax(pb, dot(vec2(abs(q.x), q.y) - vec2(0.124, 0.108), vec2(0.6644, 0.7474)), 0.006);
  pb = min(pb, sdBox(q - vec3(0.0, 0.07, 0.022), vec3(0.085, 0.05, 0.005), 0.004));
  pb -= 0.0012 * smoothstep(0.35, 0.0, abs(fract(q.y * 40.0) - 0.5) - 0.2) * step(q.y, 0.01);
  float sx = abs(abs(b.x) - 0.098);
  float st = max(abs(tor - 0.0125) - 0.0095 + 0.0025 * smoothstep(0.022, 0.028, sx), sx - 0.028); st = max(st, -0.3 - b.y);
  pb = min(pb, st);
  if (pb < d) { d = pb; gM = 12.0; }
  float ae = min(sdCap(b, vec3(0.1, -0.36, -0.2), vec3(0.17, 0.3, -0.276), 0.0045), sdCap(b, vec3(0.1, -0.36, -0.2), vec3(0.11, -0.25, -0.212), 0.0095));
  if (ae < d) { d = ae; gM = 13.0; }
  // ===== the head: only worked out near it
  if (length(h - vec3(0.0, 0.04, 0.0)) - 0.21 > d) return d;
  // --- the hood (a balaclava) and the neck in it, ribbed at the throat
  float hood = sdEll(h - vec3(0.0, 0.012, -0.02), vec3(0.082, 0.112, 0.092));
  hood = smin(hood, sdCap(h, vec3(0.0, -0.05, -0.03), vec3(0.0, -0.27, -0.048), 0.06), 0.045);
  hood += 0.00035 * sin(atan(h.x, h.z) * 40.0) * smoothstep(-0.05, -0.13, h.y) + 0.0012 * sin(h.y * 150.0 + 3.0 * sin(h.x * 40.0)) * smoothstep(-0.12, -0.18, h.y);
  if (hood < d) { d = hood; gM = 9.0; }
  // the shirt's collar, standing round the neck and turned out at its top
  float cr = length(h.xz - vec2(0.0, -0.044 + 0.12 * (h.y + 0.2)));
  float col = max(abs(cr - 0.062 - 0.006 * smoothstep(-0.2, -0.17, h.y) - 0.018 * smoothstep(-0.23, -0.27, h.y)) - 0.0035, abs(h.y + 0.222) - 0.052);
  col += 0.0012 * sin(atan(h.x, h.z) * 9.0 + h.y * 60.0);
  if (col < d) { d = col; gM = 11.0; }
  // --- the gas mask: the face piece (forehead, cheeks, nose cup, chin cup), a rolled lip where it meets the hood, the eyepiece frames
  float mk = sdEll(h - vec3(0.0, -0.032, 0.002), vec3(0.083, 0.098, 0.09));
  mk = smin(mk, sdEll(h - vec3(0.0, 0.034, 0.0), vec3(0.08, 0.048, 0.086)), 0.02);
  mk = smin(mk, sdEll(h - vec3(0.0, -0.046, 0.066), vec3(0.034, 0.044, 0.042)), 0.025);
  mk = smin(mk, sdEll(h - vec3(0.0, -0.104, 0.044), vec3(0.043, 0.031, 0.041)), 0.02);
  vec3 ha = vec3(abs(h.x), h.y, h.z);
  mk = smin(mk, sdCyl(ha, E1 - N1 * 0.016, N1, 0.032, 0.014, 0.006), 0.012);
  mk = smax(mk, -sdCyl(ha, E1 - N1 * 0.01, N1, 0.0285, 0.04, 0.0), 0.003);
  mk = min(mk, length(vec2(hood, mk)) - 0.0034);
  if (mk < d) { d = mk; gM = 5.0; }
  if (length(h - vec3(0.02, -0.03, 0.07)) - 0.105 < d) {      // (the fittings on the mask: only near its front)
  // the eyepieces: a steel ring with three clips, the glass set back in it
  float rg = sdCyl(ha, E1 - N1 * 0.012, N1, 0.0285, 0.0255, 0.003); rg = max(rg, -sdCyl(ha, E1 - N1 * 0.02, N1, 0.0212, 0.06, 0.0));
  vec3 rq = ha - E1; float rz = dot(rq, N1); vec3 rp = rq - N1 * rz; float ang = atan(rp.y, dot(rp, vec3(0.9579, 0.0, -0.2877)));
  float clip = max(max(abs(length(rp) - 0.0285) - 0.0032, abs(rz - 0.0105) - 0.0035), (abs(fract(ang / 2.0944 + 0.25) - 0.5) - 0.06) * 0.03);
  rg = min(rg, clip);
  if (rg < d) { d = rg; gM = 6.0; }
  float ln = sdCyl(ha, E1 + N1 * 0.0015, N1, 0.0215, 0.0035, 0.0018);
  if (ln < d) { d = ln; gM = 7.0; }
  // the speaking unit (a ring, a grille face, the outlet valve under it) and the filter screwed in on the left cheek
  float vm = sdCyl(h, VC, VN, 0.0185, 0.038, 0.005);
  vm = min(vm, sdBox(rX(h - VC - VN * 0.031, -0.29), vec3(0.021, 0.019, 0.006), 0.005));
  vm = smax(vm, -sdBox(rX(h - VC - VN * 0.038, -0.29), vec3(0.0135, 0.0115, 0.003), 0.002), 0.001);
  vm = min(vm, sdCyl(h, vec3(0.0, -0.088, 0.072), vec3(0.0, -0.8, 0.6), 0.013, 0.022, 0.004));
  float fl = sdCyl(h, FC + FN * 0.012, FN, 0.041, 0.05, 0.006);
  fl = smax(fl, -sdCyl(h, FC + FN * 0.059, FN, 0.031, 0.01, 0.0), 0.002);
  fl = min(fl, sdCyl(h, FC - FN * 0.01, FN, 0.025, 0.024, 0.004));
  vm = min(vm, fl);
  if (vm < d) { d = vm; gM = 8.0; }
  }
  // the harness: a strap from each cheek round the back of the head, under the ear cups
  float sp = max(abs(hood) - 0.0024, abs(h.y + 0.056 - 0.18 * h.z) - 0.0085); sp = max(sp, h.z - 0.012);
  if (sp < d) { d = sp; gM = 10.0; }
  // --- the headset: an ear cup each side on an arm down from the helmet's rail
  if (length(vec3(abs(h.x) - 0.1, h.y - 0.005, h.z + 0.016)) - 0.085 < d)
  for (int i = 0; i < 2; i++) { float s = i == 0 ? -1.0 : 1.0; vec3 c = vec3(s * 0.088, -0.024, -0.016), ax = vec3(s, 0.0, 0.0);
    float cu = sdCyl(h, c + ax * 0.012, ax, 0.039, 0.028, 0.011);
    cu = smin(cu, sdEll(h - c - ax * 0.036, vec3(0.011, 0.031, 0.031)), 0.012);
    cu = min(cu, sdCyl(h, c - ax * 0.004, ax, 0.037, 0.018, 0.008));
    cu = min(cu, sdBox(h - c - vec3(s * 0.026, 0.04, 0.0), vec3(0.006, 0.02, 0.009), 0.003));
    cu = min(cu, sdCap(h, c + vec3(s * 0.025, 0.055, 0.0), vec3(s * 0.114, 0.083, -0.016), 0.0058));
    if (cu < d) { d = cu; gM = 2.0; } }
  // --- the helmet: a high-cut shell in a fabric cover (cut high over the ears, down at the back) with an edge trim, hook-and-loop
  //     panels, rails each side, a counterweight pouch at the back, a bungee, the night-vision shroud and mount on the front
  vec3 hc = h - vec3(0.0, 0.014, -0.02); float e = sdEll(hc, vec3(0.111, 0.138, 0.121));
  float u = abs(atan(hc.x, hc.z)), rim = 0.056 + 0.017 * smoothstep(0.42, 0.95, u) - 0.1 * smoothstep(1.95, 2.65, u);
  float sh = smax(abs(e + 0.0045) - 0.0045, rim - h.y, 0.0015);
  sh = min(sh, length(vec2(e + 0.0045, h.y - rim)) - 0.0048);
  sh = min(sh, max(e - 0.0016, max(abs(h.y - 0.1) - 0.028, max(0.75 - u, u - 1.9) * 0.1)));
  sh = min(sh, max(e - 0.0016, sdBox(hc - vec3(0.0, 0.13, -0.02), vec3(0.04, 0.05, 0.06), 0.01)));
  sh = min(sh, sdBox(rX(h - vec3(0.0, 0.028, -0.142), -0.35), vec3(0.044, 0.03, 0.016), 0.008));
  if (sh < d) { d = sh; gM = 1.0; }
  float ra = max(max(e - 0.0068, abs(h.y - rim - 0.017) - 0.0095), max(0.6 - u, u - 2.0) * 0.11);
  ra = min(ra, max(e - 0.0045, sdBox(h - vec3(0.0, 0.103, 0.09), vec3(0.029, 0.021, 0.05), 0.006)));
  ra = min(ra, sdBox(rX(h - vec3(0.0, 0.104, 0.093), 0.55), vec3(0.02, 0.013, 0.01), 0.003));
  if (ra < d) { d = ra; gM = 2.0; }
  // --- night vision, four tubes, swung up on its mount: the bridge across their feet, the tubes, their lenses facing the sky
  if (length(h - vec3(0.0, 0.15, 0.115)) - 0.075 < d) {
    float nv = sdBox(rX(h - vec3(0.0, 0.138, 0.112), 0.5), vec3(0.05, 0.0125, 0.02), 0.007);
    nv = min(nv, sdBox(rX(h - vec3(0.0, 0.121, 0.111), 0.2), vec3(0.011, 0.014, 0.012), 0.004));
    if (nv < d) { d = nv; gM = 2.0; }
    float ec = min(sdCyl(h, vec3(0.017, 0.132, 0.124), vec3(0.0, -0.45, 0.893), 0.0115, 0.016, 0.003), sdCyl(h, vec3(-0.017, 0.132, 0.124), vec3(0.0, -0.45, 0.893), 0.0115, 0.016, 0.003));
    ec = smax(ec, -min(sdCyl(h, vec3(0.017, 0.132, 0.124) + vec3(0.0, -0.45, 0.893) * 0.012, vec3(0.0, -0.45, 0.893), 0.0075, 0.01, 0.0), sdCyl(h, vec3(-0.017, 0.132, 0.124) + vec3(0.0, -0.45, 0.893) * 0.012, vec3(0.0, -0.45, 0.893), 0.0075, 0.01, 0.0)), 0.001);
    if (ec < d) { d = ec; gM = 5.0; }
    for (int i = 0; i < 4; i++) { float fi = float(i), s = fi < 1.5 ? -1.0 : 1.0, o = (fi == 0.0 || fi == 3.0) ? 1.0 : 0.0;
      vec3 ax = normalize(vec3(s * 0.2 * o, 0.88, 0.42)), a0 = vec3(s * (0.0158 + 0.0302 * o), 0.142 - 0.004 * o, 0.106 - 0.003 * o);
      float L = 0.04 - 0.006 * o, r = 0.0146 - 0.0008 * o;
      float tb = sdCyl(h, a0, ax, r, L, 0.003);
      tb = smin(tb, sdCyl(h, a0 + ax * (L - 0.011), ax, r + 0.0012, 0.011, 0.002), 0.002);
      tb = smax(tb, -sdCyl(h, a0 + ax * (L - 0.003), ax, r - 0.0016, 0.01, 0.0), 0.0008);
      if (tb < d) { d = tb; gM = 3.0; }
      float gl = sdCyl(h, a0 + ax * (L - 0.0058), ax, r - 0.0015, 0.0028, 0.0);
      if (gl < d) { d = gl; gM = 4.0; } }
  }
  return d;
}
vec3 nrm(vec3 p){ const vec2 e = vec2(0.0002, -0.0002); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
float shadow(vec3 ro, vec3 rd, float k){ float res = 1.0, t = 0.003; for (int i = 0; i < 36; i++) { float h = map(ro + rd * t); res = min(res, k * h / t); t += clamp(h, 0.002, 0.04); if (res < 0.005 || t > 0.5) break; } return clamp(res, 0.0, 1.0); }
float occ(vec3 p, vec3 n){ float o = 0.0, s = 1.0; for (int i = 1; i <= 5; i++) { float hr = 0.003 + 0.012 * float(i); o += (hr - map(p + n * hr)) * s; s *= 0.7; } return clamp(1.0 - 3.2 * o, 0.0, 1.0); }
vec3 envK(vec3 r, float g){ return vec3(1.0, 0.84, 0.68) * pow(max(dot(r, LK), 0.0), mix(4.0, 110.0, g)) * (0.6 + 4.0 * g); }      // what a shiny surface reflects: the key's soft box
vec3 envR(vec3 r, float g){ return vec3(0.55, 0.72, 1.0) * pow(max(dot(r, LR), 0.0), mix(7.0, 60.0, g)) * (1.6 + 5.0 * g) + vec3(0.004, 0.005, 0.007) * (0.5 + 0.5 * r.y); }      // the big one behind, for the rim
// the relief each material has, as a height (only its slope is used): weave, knit, grain
float relief(vec3 p, float m){
  vec3 h = toHead(p), b = toBody(p);
  if (m < 1.5) { vec3 hc = h - vec3(0.0, 0.014, -0.02); return 0.25 * vn3(hc * 1100.0) + 0.9 * fbm3(hc * 48.0 + 2.0) + 0.35 * vn3(hc * 260.0); }
  if (m > 8.5 && m < 9.5) { return 0.3 * sin(atan(h.x, h.z) * 72.0 + 2.0 * vn3(h * 120.0)) * (0.7 + 0.3 * sin(h.y * 420.0)) + 0.2 * vn3(h * 400.0) + 0.6 * fbm3(h * 45.0); }
  if (m > 10.5 && m < 11.5) { vec2 g = abs(fract(b.xy * 200.0) - 0.5); return 0.35 * smoothstep(0.42, 0.5, max(g.x, g.y)) + 0.7 * fbm3(b * 34.0) + 0.2 * vn3(b * 900.0); }
  if (m > 11.5 && m < 12.5) { vec2 g = fract(b.yz * vec2(330.0, 330.0)) - 0.5; return 0.2 * (1.0 - 4.0 * g.x * g.x) + 0.2 * (1.0 - 4.0 * g.y * g.y) + 0.5 * fbm3(b * 45.0) + 0.6 * smoothstep(0.0, 0.004, abs(abs(abs(b.x) - 0.098) - 0.02)); }
  if (m > 4.5 && m < 5.5) { return 0.5 * vn3(h * 700.0) + 0.5 * fbm3(h * 80.0); }
  if (m > 7.5 && m < 8.5) { vec3 q = h - FC; float z = dot(q, FN), rr = length(q - FN * z); return 0.6 * step(0.04, rr) * sin(atan(q.y, dot(q, vec3(0.5, 0.0, -0.8))) * 70.0) + 0.5 * step(rr, 0.036) * sin(rr * 900.0) + 0.3 * vn3(h * 900.0); }
  return 0.3 * vn3(p * 500.0) + 0.3 * vn3(p * 140.0);
}
vec3 camo(vec3 x, vec3 c0, vec3 c1, vec3 c2, vec3 c3){ vec3 c = x * 24.0; vec3 w = c + 0.6 * vec3(vn3(c * 0.7), vn3(c * 0.7 + 4.0), vn3(c * 0.7 + 9.0));
  float a = smoothstep(0.5, 0.54, fbm3(w + 3.0)), b = smoothstep(0.56, 0.6, fbm3(w * 1.5 + 11.0)), k = smoothstep(0.62, 0.65, fbm3(w * 2.6 + 5.0));
  return mix(mix(mix(c0, c1, a), c2, b), c3, k); }
void main(){
  vec2 fc = gl_FragCoord.xy, uv = (fc - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.07, -0.19, 1.48), ta = vec3(-0.042, -0.018, 0.0);
  vec3 ww = normalize(ta - ro), uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0))), vv = cross(uu, ww);
  float F = 3.15; vec3 rd = normalize(uv.x * uu + uv.y * vv + F * ww);
  // the haze behind him: dark, a cold glow behind the rim's side, wisps of smoke drifting through
  vec2 sq = fc / uRes.y; float ar = uRes.x / uRes.y;
  float sm1 = fbm2(sq * vec2(2.2, 3.0) + vec2(1.3, 7.1)), sm2 = fbm2(sq * 6.0 + vec2(sm1 * 2.5, 3.3));
  float glow = exp(-2.0 * length((sq - vec2(ar * 0.86, 0.7)) * vec2(1.15, 1.0)));
  float smoke = smoothstep(0.38, 0.92, sm1 * 0.75 + sm2 * 0.42);
  vec3 bg = vec3(0.4, 0.53, 0.74) * glow * (0.05 + 0.3 * smoke) + vec3(0.16, 0.18, 0.21) * smoke * 0.05;
  float ba = clamp(glow * (0.25 + 0.75 * smoke) + smoke * 0.25, 0.0, 1.0) * smoothstep(0.0, 0.3, sq.x / ar);
  // march
  float t = 1.0, near = 1e3, tn = 0.0; bool hit = false;
  for (int i = 0; i < 160; i++) { vec3 p = ro + rd * t; float h = map(p); float k = h / t; if (k < near) { near = k; tn = t; }
    if (h < 0.00016 * t) { hit = true; break; } t += h * 0.9; if (t > 2.2) break; }
  float px = 1.0 / (uRes.y * F), cover = hit ? 1.0 : 1.0 - smoothstep(0.0, px * 1.4, near);
  float wrap = 0.0;
  if (!hit && near < px * 40.0) { vec3 pn = ro + rd * tn, nn = nrm(pn); wrap = exp(-near / (px * 16.0)) * smoothstep(0.0, 0.7, dot(nn, LR)) * smoothstep(0.0, 3.0, near / px); }
  vec3 c = vec3(0.0); float lum = 0.0;
  if (cover > 0.003) {
    if (!hit) t = tn;
    vec3 p = ro + rd * t, n = nrm(p); float m = gM;
    if (!hit) p -= n * map(p);
    float e = 0.0005, r0 = relief(p, m); vec3 g = vec3(relief(p + vec3(e, 0.0, 0.0), m) - r0, relief(p + vec3(0.0, e, 0.0), m) - r0, relief(p + vec3(0.0, 0.0, e), m) - r0) / e;
    float bk = m < 1.5 ? 0.0002 : m > 8.5 && m < 9.5 ? 0.00014 : m > 10.5 && m < 12.5 ? 0.00018 : m > 4.5 && m < 5.5 ? 0.00005 : m > 7.5 && m < 8.5 ? 0.00008 : 0.00003;
    n = normalize(n - bk * (g - n * dot(g, n)));
    vec3 h = toHead(p), b = toBody(p);
    vec3 al = vec3(0.05); float ro2 = 0.7, f0 = 0.04, gloss = 0.0;
    if (m < 1.5) { al = camo(h, vec3(0.15, 0.124, 0.088), vec3(0.085, 0.09, 0.058), vec3(0.095, 0.07, 0.048), vec3(0.04, 0.036, 0.03)) * (0.8 + 0.4 * r0); ro2 = 0.9; }
    else if (m < 2.5) { al = vec3(0.028, 0.029, 0.03); ro2 = 0.42; f0 = 0.05; gloss = 0.35; }
    else if (m < 3.5) { al = vec3(0.022, 0.023, 0.024); ro2 = 0.3; f0 = 0.06; gloss = 0.5; }
    else if (m < 4.5) { al = vec3(0.0); ro2 = 0.05; f0 = 0.08; gloss = 1.0; }
    else if (m < 5.5) { al = vec3(0.024, 0.025, 0.026); ro2 = 0.38; f0 = 0.05; gloss = 0.38; }
    else if (m < 6.5) { al = vec3(0.04, 0.04, 0.041); ro2 = 0.28; f0 = 0.1; gloss = 0.6; }
    else if (m < 7.5) { al = vec3(0.0); ro2 = 0.04; f0 = 0.06; gloss = 1.0; }
    else if (m < 8.5) { al = vec3(0.036, 0.038, 0.032); ro2 = 0.5; f0 = 0.045; gloss = 0.25; }
    else if (m < 9.5) { al = vec3(0.022, 0.022, 0.021) * (0.8 + 0.4 * r0); ro2 = 1.0; f0 = 0.02; }
    else if (m < 10.5) { al = vec3(0.02, 0.02, 0.019); ro2 = 0.7; f0 = 0.03; }
    else if (m < 11.5) { al = camo(b * 0.9 + 2.0, vec3(0.11, 0.095, 0.07), vec3(0.065, 0.068, 0.046), vec3(0.07, 0.052, 0.038), vec3(0.03, 0.028, 0.024)) * (0.85 + 0.3 * r0); ro2 = 0.95; f0 = 0.02; }
    else if (m < 12.5) { al = vec3(0.13, 0.105, 0.075) * (0.8 + 0.3 * r0); ro2 = 0.85; f0 = 0.03; }
    else { al = vec3(0.012); ro2 = 0.5; f0 = 0.04; gloss = 0.3; }
    vec3 V = -rd; float nv = max(dot(n, V), 0.0), fr = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
    float ao = occ(p, n), dust = smoothstep(0.5, 0.85, fbm3(p * 38.0 + 7.0)) * smoothstep(-0.2, 0.7, n.y) * (m < 1.5 ? 0.35 : m > 10.5 ? 0.15 : 0.6);
    al = mix(al * (0.55 + 0.45 * ao), vec3(0.16, 0.14, 0.11), dust * 0.4); ro2 = mix(ro2, 1.0, dust); gloss *= 1.0 - dust;
    float sk = shadow(p + n * 0.0015, LK, 12.0), sr = shadow(p + n * 0.0015, LR, 4.0);
    float pool = 0.02 + 0.98 * smoothstep(0.25, 0.06, length((p - vec3(-0.045, 0.025, 0.05)) * vec3(1.0, 1.35, 1.0)));
    pool = max(pool, 0.26 * smoothstep(0.22, 0.04, length((p - vec3(-0.15, -0.24, 0.04)) * vec3(1.0, 1.2, 1.0))));      // and spills onto the far shoulder      // the key is a pool of light on his head, falling off down his body
    float dk = max(dot(n, LK), 0.0) * sk * pool, dr = max(dot(n, LR), 0.0) * sr, df = max(dot(n, LF), 0.0);
    float a2 = max(ro2 * ro2, 0.002); a2 *= a2;
    vec3 Hk = normalize(LK + V), Hr = normalize(LR + V); float nk = max(dot(n, Hk), 0.0), nr = max(dot(n, Hr), 0.0);
    float Dk = a2 / (3.1416 * pow(nk * nk * (a2 - 1.0) + 1.0, 2.0)), Dr = a2 / (3.1416 * pow(nr * nr * (a2 - 1.0) + 1.0, 2.0));
    vec3 Ck = vec3(1.0, 0.86, 0.72) * 2.7, Cr = vec3(0.56, 0.72, 1.0) * 4.2, Cf = vec3(0.6, 0.7, 0.9) * 0.018;
    c = al * (Ck * dk + Cr * dr * (0.5 + 0.5 * ao) + Cf * df * ao + vec3(0.004, 0.005, 0.007) * ao);
    c += (Ck * Dk * dk + Cr * Dr * dr) * fr * 0.6 * min(1.0, 4.0 * nv);
    float kg = (ro2 + 1.0) * (ro2 + 1.0) * 0.125, G = nv / (nv * (1.0 - kg) + kg);      // rough cloth does not mirror at grazing angles (masking)
    vec3 rr = reflect(rd, n); c += (envK(rr, gloss) * pool * sk + envR(rr, gloss) * (0.4 + 0.6 * sr)) * fr * G * ao * (0.12 + 0.88 * gloss);
    // a thin rim on what faces away on the rim's side, unshadowed (soft shadows kill light at the grazing angles a rim lives at)
    float rimF = pow(1.0 - (hit ? nv : max(nv, 0.18)), 3.0) * smoothstep(0.0, 0.5, dot(n, LR));      // (the pixels just outside his edge are not all rim: they alternated with the ones inside as a dotted line)
    c += (al * 2.6 + 0.045) * Cr * rimF * 0.8 * smoothstep(0.4, 0.9, ao) * (0.3 + 0.7 * sr);      // (only on open edges: not where one part lies over another)
    if (m > 6.5 && m < 7.5) {      // amber glass: what it reflects, and through it, barely, an eye catching the light
      vec3 sd = vec3(h.x < 0.0 ? -1.0 : 1.0, 1.0, 1.0), en = N1 * sd, ec = E1 * sd, ex = normalize(cross(vec3(0.0, 1.0, 0.0), en)), ey = cross(en, ex);
      vec3 rh = rX(rY(rd, HY), HP); float dz = max(0.2, -dot(rh, en));
      vec3 q = h - ec; vec2 l = (vec2(dot(q, ex), dot(q, ey)) + vec2(dot(rh, ex), dot(rh, ey)) / dz * 0.016) / 0.021;
      float lid = smoothstep(0.03, -0.03, abs(l.y) - 0.3 * (1.0 - l.x * l.x / 0.5));
      float glint = smoothstep(0.09, 0.0, length(l - vec2(-0.1 * sd.x, 0.08))) * lid;
      float tr = (1.0 - fr) * (0.35 + 0.65 * sk);
      vec3 rf = envK(reflect(rd, n), 1.0) * (0.3 + 0.7 * sk) + envR(reflect(rd, n), 1.0); float side = clamp(0.5 - 0.9 * dot(l, vec2(sd.x, -0.4)), 0.0, 1.0);      // brighter on the side the key comes in from
      c = vec3(1.0, 0.44, 0.07) * (0.06 + 0.22 * side * side) * max(dot(n, LK), 0.0) * sk * pool * (1.0 - fr) + rf * fr * 1.8 + rf * (1.0 - fr) * vec3(1.0, 0.5, 0.12) * 0.22 + tr * vec3(1.0, 0.48, 0.1) * (0.012 + 0.012 * lid + glint * 0.5) + vec3(1.0, 0.5, 0.15) * 0.03 * pow(1.0 - nv, 1.5);
    }
    c = max(c, 0.0);
  }
  // rain: streaks falling at a slant in three depths, bright where the back light catches them
  float rain = 0.0;
  for (int i = 0; i < 3; i++) { float fi = float(i), sc = 30.0 + fi * 24.0; vec2 rq = vec2(sq.x + sq.y * 0.2, sq.y * 0.2 + fi * 3.7) * sc;
    vec2 ci = floor(rq), cf = fract(rq); float rh = h21(ci + fi * 17.0);
    float on = step(0.62, rh), x0 = 0.2 + 0.6 * h21(ci + 5.3 + fi), ln = smoothstep(0.0, 0.35, cf.y) * smoothstep(1.0, 0.55, cf.y);
    rain += on * ln * smoothstep(0.08 / (1.0 + fi), 0.0, abs(cf.x - x0)) * (0.5 + 0.5 * h21(ci + 9.1)) * (1.0 - fi * 0.25); }
  float rlit = 0.15 + 0.85 * glow + 0.6 * wrap;
  // smoke drifting in front of him, low down
  float fs = smoothstep(0.5, 0.95, fbm2(sq * vec2(1.6, 2.6) + vec2(5.1, 2.2)) + 0.35 * (1.0 - smoothstep(0.0, 0.45, sq.y)));
  c = mix(c, vec3(0.05, 0.06, 0.075) * (0.4 + glow), fs * 0.45 * cover);
  // the grade: a filmic curve, mostly black and white, cold in the shadows, warm in the light; grain
  c *= 1.55; c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.45);
  lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(lum), c, 0.5);
  c *= mix(vec3(0.88, 0.97, 1.12), vec3(1.06, 1.0, 0.92), smoothstep(0.04, 0.45, lum));
  bg += vec3(0.45, 0.6, 0.9) * wrap * 0.12; ba = max(ba, wrap * 0.6);
  bg += vec3(0.5, 0.62, 0.8) * rain * rlit * 0.3; ba = max(ba, rain * rlit * 0.7);
  c += vec3(0.5, 0.62, 0.8) * rain * rlit * 0.08 * smoothstep(0.25, 0.7, glow);
  vec3 o = c * cover + bg * (1.0 - cover); float a = cover + ba * (1.0 - cover);
  o = o / max(a, 0.001);
  float gr = h21(fc + 17.0) - 0.5; o += gr * 0.022 * smoothstep(0.0, 0.25, lum + 0.08) * (1.0 - 0.5 * lum);
  gl_FragColor = vec4(pow(max(o, 0.0), vec3(1.0 / 2.2)), a);
}`;
  /* draw the soldier w x h, a band at a time, then call done(canvas) with a 2D copy; null if there is no graphics */
  function paint(w, h, done) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const how = { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false, depth: false }, gl = cv.getContext('webgl2', how) || cv.getContext('webgl', how);
    if (!gl) { done(null); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(), vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    const par = gl.getExtension('KHR_parallel_shader_compile');
    const fail = (m) => { (window.MO && MO.errors || []).push('poster: ' + m); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); done(null); };
    const go = () => {
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { fail(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(pr)); return; }
      gl.useProgram(pr); const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(gl.getUniformLocation(pr, 'uRes'), w, h);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
      let y = 0, band = 16;      // rows a draw: sized as it goes so each takes about 20 ms (a real graphics card does it in a few draws)
      const last = () => { const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, 0, 0);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); done(out); };
      /* a band, and then the page goes on: each frame asks whether the card is done with it (a fence, WebGL 2). Waiting for it on the spot kept the page still
         while the card got ready for its first band, 3 s where it is slow, and the menu could not come up (25 December 2026) */
      let mark = null, n = 0, at = 0;
      const ask = () => { if (gl.isContextLost()) { fail('lost'); return; }
        if (mark) { if (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) { requestAnimationFrame(ask); return; } gl.deleteSync(mark); mark = null; const ms = performance.now() - at;
          y += n; band = Math.max(4, Math.min(h, ms < 24 ? n * 4 : Math.round(n * 20 / ms))); }      // (back by the next frame: as good as nothing)
        if (y >= h) { last(); return; }
        n = Math.min(band, h - y); gl.scissor(0, y, w, n); gl.drawArrays(gl.TRIANGLES, 0, 3); mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); at = performance.now(); requestAnimationFrame(ask); };
      const step = () => { const t0 = performance.now();
        while (y < h && performance.now() - t0 < 12) { const n = Math.min(band, h - y), a = performance.now(); gl.scissor(0, y, w, n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); y += n;
          band = Math.max(4, Math.min(h, Math.round(n * 20 / Math.max(1, performance.now() - a)))); }
        if (y < h) requestAnimationFrame(step); else last(); };
      requestAnimationFrame(gl.fenceSync ? ask : step); };
    // with KHR_parallel_shader_compile the program builds off the main thread: wait for it a frame at a time instead of stalling the page
    if (par) { const wait = () => { if (gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) go(); else requestAnimationFrame(wait); }; wait(); } else go();
  }
  window.MOPoster = { paint: paint };

  /* ---- the grit (chips and scratches in the stencil titles) and the smoke behind the loading screen: two small
     pictures made here and handed to the CSS as variables (--grit, --smoke) ---- */
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  function grit() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    for (let i = 0; i < N * N; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
    const pit = (x, y, r, a) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r + r) continue; const o = (((y + j + N) % N) * N + (x + i + N) % N) * 4; d[o + 3] = Math.min(d[o + 3], a); } };
    for (let k = 0; k < 700; k++) pit((rnd() * N) | 0, (rnd() * N) | 0, rnd() < 0.86 ? 0 : 1, (rnd() * 90) | 0);      // pits: most a pixel, a few three
    for (let k = 0; k < 5200; k++) pit((rnd() * N) | 0, (rnd() * N) | 0, 0, 120 + ((rnd() * 110) | 0));                // and a wash of worn spots
    g.putImageData(im, 0, 0); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round';
    for (let k = 0; k < 12; k++) { g.strokeStyle = 'rgba(0,0,0,' + (0.45 + rnd() * 0.45).toFixed(2) + ')'; g.lineWidth = 0.5 + rnd() * 0.8; const x = rnd() * N, y = rnd() * N, a = rnd() * 6.28, l = 8 + rnd() * 46;      // scratches
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    document.documentElement.style.setProperty('--grit', 'url(' + c.toDataURL() + ')');
  }
  function smoke() {      // tiling value noise, five octaves, as soft grey haze on transparent
    const N = 192, P = 4, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const L = []; for (let i = 0; i < 9216; i++) L.push(rnd());
    const h = (x, y, per) => L[(((y % per) + per) % per) * 96 + (((x % per) + per) % per)];      // (the finest octave's lattice is 96 across)
    const vn = (x, y, per) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      return (h(xi, yi, per) * (1 - u) + h(xi + 1, yi, per) * u) * (1 - v) + (h(xi, yi + 1, per) * (1 - u) + h(xi + 1, yi + 1, per) * u) * v; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, a = 0.5, per = P;
      for (let o = 0; o < 3; o++) { s += a * vn(x / N * per, y / N * per, per); per *= 2; a *= 0.5; }
      const k = Math.max(0, Math.min(1, (s / 0.875 - 0.35) * 1.8)), i = (y * N + x) * 4; d[i] = 150; d[i + 1] = 160; d[i + 2] = 172; d[i + 3] = (k * k * 105) | 0; }
    g.putImageData(im, 0, 0); document.documentElement.style.setProperty('--smoke', 'url(' + c.toDataURL() + ')');
  }

  /* ---- the soldier, once, into the loading screen and the title: a square picture as tall as the screen (as wide on
     a phone held upright), at up to one and a half times its pixels on a sharp screen, at most 1080 pixels a side ---- */
  function poster() {
    const port = innerHeight > innerWidth, k = Math.min(1.5, devicePixelRatio || 1);
    const S = Math.round(Math.max(420, Math.min(1080, (port ? innerWidth : innerHeight) * k)));
    paint(S, S, (img) => { if (!img) return;
      for (const id of ['boot-art', 't-art']) { const c = $(id); if (!c || (id === 'boot-art' && $('boot').style.display === 'none')) continue;
        c.width = S; c.height = S; c.getContext('2d').drawImage(img, 0, 0); c.classList.add('on'); }
      noteArt(); });
  }
  /* once the loading screen has faded (main.js marks it done), take it out of the page: its smoke stops drifting and
     its copy of the picture is let go (the title keeps its own) */
  function retire() {
    const b = $('boot'); if (!b || !window.MutationObserver) return;
    const off = () => { b.style.display = 'none'; const c = $('boot-art'); if (c) { c.width = 1; c.height = 1; } };
    new MutationObserver((l, o) => { if (b.classList.contains('done')) { o.disconnect(); setTimeout(off, 900); } }).observe(b, { attributes: true, attributeFilter: ['class'] });
    const n = $('note'); if (n) new MutationObserver(noteArt).observe(n, { attributes: true, attributeFilter: ['class'] });
  }
  /* the content note (a first visit only) looks like the title, the soldier behind it too: copied from the title's
     picture while the note is shown, and let go when it closes */
  function noteArt() {
    const n = $('note'), c = $('n-art'), src = $('t-art'); if (!n || !c || !src) return;
    if (n.classList.contains('on') && src.classList.contains('on')) { if (c.width !== src.width) { c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); } c.classList.add('on'); }
    else if (!n.classList.contains('on') && c.width > 1) { c.classList.remove('on'); c.width = 1; c.height = 1; }
  }

  /* ---- what is loading (and a tip), and the title menu ---- */
  const TIPS = ['Pale blue bands on both arms: one of yours. No bands: one of theirs.', 'If you are hurt badly you cannot heal all the way back. The next checkpoint makes your health full again.', 'A red dot on the radar is a man who has just fired, or one your squad can see.',
    'Stay low and out of the light: they take longer to see you.', 'A grenade gets men out from behind cover.', 'Rounds close to a man make him duck, even if they miss.', 'Listen: you can hear a man run before you see him.', 'Hurt? Get out of sight and keep moving. They search round where they last saw you.', 'A charge needs a clear line: no wall between you and the target.',
    'Out of fire for a few seconds, your health starts to come back.', 'From behind, the rifle butt kills without a sound.', 'A guard turns his head to you before he is sure. Get out of his sight and he looks away.'];
  const TIPS_MP = ['Pale blue bands on both arms: one of yours. Orange bands: one of theirs.', 'A red dot on the radar is a man who has just fired, or one your squad can see.', 'A grenade gets men out from behind cover.', 'Out of fire for a few seconds, your health starts to come back.',
    'Strongpoints: stand in a ring to take it. One of theirs in it holds you up.', 'Kneel to hold the sights steady at a distance.'];      // Warzone's own: nothing about checkpoints and charges
  const DESC = { 'b-cont': 'Carry on from your last checkpoint.', 'b-locker': 'Looks for your guns and sleeves. None change how you fight.', 'b-story': 'How the section got here: the campaign so far, and the film that opens this mission.', 'b-missions': 'Pick any mission you have opened, and see your record and today\'s challenges.', 'b-settings': 'Graphics, difficulty, look speed, sound, blood and the hints.',
    'b-controls': 'Every key, and how to play on a phone or tablet.', 'b-back': 'Leave for the Back Room.' };
  function bootInfo() {
    const MO = window.MO; if (!MO || !MO.missions || !MO.missions.pick) return; const d = MO.missions.pick(), t = $('boot-tag'), tip = $('boot-tip');
    if (t && d) t.textContent = (d.num ? 'M' + d.num + '  ·  ' + MO.T(d.title) + '  ·  ' : '') + MO.T(d.stamp || d.place || '');      // (Warzone's maps have no number, and the name is already above)
    if (tip) tip.textContent = MO.T((window.IV_MP ? TIPS_MP : TIPS)[Math.floor(Math.random() * (window.IV_MP ? TIPS_MP : TIPS).length)]);
  }
  /* a stack of bars (the title's menu, and the content note's two): up and down (or W and S) move the lit bar while its
     screen is shown, the mouse lights what it is over, focus follows; onPick(bar) for anything else a bar changes */
  function bars(box, screen, onPick) {
    const MO = window.MO; if (!box || !screen || !MO) return;
    const list = () => [].slice.call(box.querySelectorAll('.btn')).filter((b) => !b.hidden);      // (asked for each time: the Locker's button may join the menu later)
    const pick = (b) => { if (!b) return; list().forEach((x) => x.classList.toggle('sel', x === b)); if (onPick) onPick(b); };
    const at = (e) => { const b = e.target.closest && e.target.closest('.btn'); return b && box.contains(b) ? b : null; };
    box.addEventListener('focusin', (e) => pick(at(e))); box.addEventListener('pointerover', (e) => { const b = at(e); if (b && e.pointerType === 'mouse' && document.activeElement !== b) { pick(b); b.focus({ preventScroll: true }); } });
    document.addEventListener('keydown', (e) => { if (!screen.classList.contains('on')) return; const up = e.key === 'ArrowUp' || e.code === 'KeyW', dn = e.key === 'ArrowDown' || e.code === 'KeyS'; if (!up && !dn) return;
      e.preventDefault(); const items = list(); let i = items.findIndex((x) => x.classList.contains('sel')); i = (i + (dn ? 1 : items.length - 1)) % items.length; items[i].focus({ preventScroll: true }); pick(items[i]);
      if (MO.audio && MO.audio.ready) MO.audio.play('ui_hover', { vol: 0.4 }); });
    pick(list()[0]);
  }
  function menu() {
    const MO = window.MO, line = $('t-line'), desc = $('t-desc');
    bars($('t-menu'), $('title'), (b) => { const t = DESC[b.id]; line.classList.toggle('off', !!t); desc.classList.toggle('off', !t); if (t) desc.textContent = MO.T(t); });
    bars($('n-menu'), $('note'));
  }

  try { grit(); smoke(); } catch (e) {}
  // the soldier starts after the loading screen's first frame is on screen, so building his program never holds up that paint
  if ($('boot-art')) { requestAnimationFrame(() => setTimeout(poster, 0)); retire(); } else document.addEventListener('DOMContentLoaded', () => { requestAnimationFrame(() => setTimeout(poster, 0)); retire(); });
  document.addEventListener('DOMContentLoaded', () => { try { bootInfo(); menu(); } catch (e) { (window.MO && MO.errors || []).push('title: ' + e.message); } });
})();
