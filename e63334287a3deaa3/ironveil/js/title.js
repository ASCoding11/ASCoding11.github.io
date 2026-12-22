/* WWII: Frontline: the loading screen and the title menu (December 2026, after Call of Duty: Ghosts). Both are dark, with
   a big masked soldier on the right and the menu on the left as a stack of thin bars, the chosen one lit, with a line
   under it saying what it does. Everything here is made in code as the page opens:
   - the soldier (paint): a close three-quarter bust of a glider infantryman in winter kit, drawn by a fragment shader
     that marches rays through shapes blended together (signed distances): a steel helmet under a cord net, a knit cap,
     dust goggles with two round amber glasses, a wool scarf wound round his neck and pulled up over his nose, the
     chin strap, a field jacket and its webbing. (Until 22 December 2026 he wore today's gear, a high-cut helmet with
     four-tube night vision, a headset and a gas mask, over a game set in 1944.) It is lit like a poster:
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
// materials: 1 the steel helmet and its net, 5 goggle rubber, 6 goggle ring, 7 goggle glass, 9 knit cap, 10 leather and web straps, 11 field jacket,
// 12 the webbing over it, 14 the wool scarf
const vec3 E1 = vec3(0.033, 0.006, 0.079), N1 = vec3(0.2873, 0.0479, 0.9566);      // his left goggle glass (x mirrored for the right)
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
  // the webbing's two straps over his shoulders, with a stitched edge
  float sx = abs(abs(b.x) - 0.092);
  float pb = max(abs(tor - 0.004) - 0.0035, sx - 0.0165); pb = max(pb, -0.62 - b.y);
  if (pb < d) { d = pb; gM = 12.0; }
  // ===== the head: only worked out near it
  if (length(h - vec3(0.0, -0.01, 0.0)) - 0.27 > d) return d;
  // --- the hood (a balaclava) and the neck in it, ribbed at the throat
  float hood = sdEll(h - vec3(0.0, 0.01, -0.016), vec3(0.08, 0.11, 0.09));
  hood = smin(hood, sdCap(h, vec3(0.0, -0.05, -0.03), vec3(0.0, -0.27, -0.048), 0.06), 0.045);
  hood += 0.00035 * sin(atan(h.x, h.z) * 40.0) * smoothstep(-0.05, -0.13, h.y) + 0.0012 * sin(h.y * 150.0 + 3.0 * sin(h.x * 40.0)) * smoothstep(-0.12, -0.18, h.y);
  if (hood < d) { d = hood; gM = 9.0; }
  // the shirt's collar, standing round the neck and turned out at its top
  float cr = length(h.xz - vec2(0.0, -0.044 + 0.12 * (h.y + 0.2)));
  float col = max(abs(cr - 0.062 - 0.006 * smoothstep(-0.2, -0.17, h.y) - 0.018 * smoothstep(-0.23, -0.27, h.y)) - 0.0035, abs(h.y + 0.222) - 0.052);
  col += 0.0012 * sin(atan(h.x, h.z) * 9.0 + h.y * 60.0);
  if (col < d) { d = col; gM = 11.0; }
  vec3 ha = vec3(abs(h.x), h.y, h.z);
  // --- the scarf: wool, wound twice round the neck and pulled up over the nose, in soft folds that run round him
  float an = atan(h.x, h.z + 0.02);
  float sc = sdEll(h - vec3(0.0, -0.074, 0.002), vec3(0.083, 0.072, 0.09));
  sc = smin(sc, sdEll(h - vec3(0.0, -0.036, 0.062), vec3(0.03, 0.036, 0.046)), 0.04);      // the nose under it
  sc = smin(sc, sdEll(h - vec3(0.003, -0.15, -0.02), vec3(0.088, 0.044, 0.094)), 0.02);
  sc = smin(sc, sdEll(h - vec3(-0.004, -0.196, -0.024), vec3(0.105, 0.034, 0.108)), 0.012);
  float fy = h.y + 0.012 * sin(an * 1.3 + 0.8) + 0.006 * sin(an * 3.1 + 2.0);
  fy += 0.02 * an * smoothstep(-0.04, -0.12, h.y); float fo = vn3(vec3(an * 1.6, fy * 34.0, 1.0)), f2 = vn3(vec3(an * 2.7 + 4.0, fy * 85.0, 3.0));
  sc -= 0.0085 * (fo - 0.5) + 0.0045 * (abs(f2 - 0.5) * 2.0 - 0.5);
  sc = smax(sc, h.y + 0.017 - 0.012 * smoothstep(0.035, 0.0, abs(h.x)) + 0.1 * h.z * 0.12, 0.006);      // its top edge, over the bridge of the nose
  if (sc < d) { d = sc; gM = 14.0; }
  // --- dust goggles: a moulded rubber cup across the eyes, two round glasses in steel rings, the elastic strap round the cap
  float gg = sdEll(h - vec3(0.0, 0.006, 0.004), vec3(0.083, 0.06, 0.091));
  gg = smin(gg, sdCyl(ha, E1 - N1 * 0.02, N1, 0.0315, 0.019, 0.006), 0.014);
  gg = smax(gg, abs(h.y - 0.007) - 0.031 + 0.012 * smoothstep(0.012, 0.0, abs(h.x)) * step(h.y, 0.007), 0.008);
  gg = smax(gg, -h.z + 0.012, 0.008);
  gg = smax(gg, -sdCyl(ha, E1 - N1 * 0.01, N1, 0.0265, 0.04, 0.0), 0.003);
  if (gg < d) { d = gg; gM = 5.0; }
  if (length(h - vec3(0.0, 0.0, 0.07)) - 0.09 < d) {
    float rg = sdCyl(ha, E1 - N1 * 0.012, N1, 0.0275, 0.0215, 0.003); rg = max(rg, -sdCyl(ha, E1 - N1 * 0.02, N1, 0.0225, 0.06, 0.0));
    if (rg < d) { d = rg; gM = 6.0; }
    float ln = sdCyl(ha, E1 + N1 * 0.0005, N1, 0.0228, 0.0035, 0.0018);
    if (ln < d) { d = ln; gM = 7.0; }
  }
  float sp = max(abs(hood - 0.003) - 0.0022, abs(h.y - 0.008 - 0.1 * h.z) - 0.0125); sp = max(sp, h.z - 0.03);
  if (sp < d) { d = sp; gM = 10.0; }
  // --- the helmet: a steel pot that comes down to the ears, its rim turned out all round and drawn into a short brim in front, a cord net over it
  vec3 hc = h - vec3(0.0, 0.02, -0.016); float u = abs(atan(hc.x, hc.z));
  float rim = 0.046 - 0.032 * smoothstep(0.25, 1.2, u) - 0.02 * smoothstep(1.7, 2.9, u);
  float fl = smoothstep(0.04, 0.0, h.y - rim);
  float e = sdEll(hc, vec3(0.111, 0.127, 0.126)) - (0.004 + 0.011 * smoothstep(0.95, 0.15, u)) * fl * fl;
  float sh = smax(abs(e + 0.002) - 0.002, rim - h.y, 0.0012);
  sh = min(sh, length(vec2(e + 0.002, h.y - rim)) - 0.0028);
  if (h.y > rim && e < 0.03) {      // the net: cords crossing on the slant, a knot where they meet, drawn in under the rim
    vec2 g = vec2(atan(hc.x, hc.z) * 0.098, acos(clamp(hc.y / length(hc), -1.0, 1.0)) * 0.12) * 62.0; g = vec2(g.x + g.y, g.x - g.y) + 0.12 * vec2(sin(g.y * 1.7), sin(g.x * 2.1));
    vec2 k = abs(fract(g) - 0.5); float cd = min(k.x, k.y);
    sh -= (0.0013 * smoothstep(0.16, 0.02, cd) + 0.0008 * smoothstep(0.24, 0.05, length(k))) * smoothstep(0.0, 0.05, length(hc.xz)); }
  if (sh < d) { d = sh * 0.8; gM = 1.0; }
  // the web chin strap, down the cheek and into the scarf
  float cs = max(max(abs(sdEll(h - vec3(0.0, -0.03, 0.0), vec3(0.087, 0.1, 0.095))) - 0.0022, abs(h.z - 0.004 - 0.16 * (h.y + 0.02)) - 0.0075), max(h.y - 0.03, -0.075 - h.y));
  if (cs < d) { d = cs; gM = 10.0; }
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
  if (m < 1.5) { vec3 hc = h - vec3(0.0, 0.014, -0.02); return 0.2 * vn3(hc * 900.0) + 0.5 * fbm3(hc * 60.0 + 2.0) + 0.2 * vn3(hc * 260.0); }
  if (m > 13.5) { float an = atan(h.x, h.z); return 0.45 * sin(an * 95.0 + h.y * 260.0 + 3.0 * vn3(h * 90.0)) * (0.6 + 0.4 * sin(h.y * 700.0)) + 0.35 * vn3(h * 520.0) + 0.6 * fbm3(h * 40.0); }
  if (m > 8.5 && m < 9.5) { return 0.3 * sin(atan(h.x, h.z) * 72.0 + 2.0 * vn3(h * 120.0)) * (0.7 + 0.3 * sin(h.y * 420.0)) + 0.2 * vn3(h * 400.0) + 0.6 * fbm3(h * 45.0); }
  if (m > 10.5 && m < 11.5) { vec2 g = abs(fract(b.xy * 200.0) - 0.5); return 0.35 * smoothstep(0.42, 0.5, max(g.x, g.y)) + 0.7 * fbm3(b * 34.0) + 0.2 * vn3(b * 900.0); }
  if (m > 11.5 && m < 12.5) { vec2 g = fract(b.yz * vec2(330.0, 330.0)) - 0.5; return 0.2 * (1.0 - 4.0 * g.x * g.x) + 0.2 * (1.0 - 4.0 * g.y * g.y) + 0.5 * fbm3(b * 45.0) + 0.6 * smoothstep(0.0, 0.003, abs(abs(abs(b.x) - 0.092) - 0.0125)); }
  if (m > 4.5 && m < 5.5) { return 0.5 * vn3(h * 700.0) + 0.5 * fbm3(h * 80.0); }
  return 0.3 * vn3(p * 500.0) + 0.3 * vn3(p * 140.0);
}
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
    float bk = m > 13.5 ? 0.00022 : m < 1.5 ? 0.0002 : m > 8.5 && m < 9.5 ? 0.00014 : m > 10.5 && m < 12.5 ? 0.00018 : m > 4.5 && m < 5.5 ? 0.00005 : m > 7.5 && m < 8.5 ? 0.00008 : 0.00003;
    n = normalize(n - bk * (g - n * dot(g, n)));
    vec3 h = toHead(p), b = toBody(p);
    vec3 al = vec3(0.05); float ro2 = 0.7, f0 = 0.04, gloss = 0.0;
    if (m < 1.5) { al = mix(vec3(0.062, 0.064, 0.042), vec3(0.1, 0.092, 0.06), smoothstep(0.4, 0.7, fbm3(h * 30.0))) * (0.8 + 0.4 * r0); ro2 = 0.72; f0 = 0.045; gloss = 0.12; }
    else if (m < 5.5) { al = vec3(0.03, 0.028, 0.025); ro2 = 0.46; f0 = 0.045; gloss = 0.3; }
    else if (m < 6.5) { al = vec3(0.05, 0.048, 0.044); ro2 = 0.32; f0 = 0.1; gloss = 0.5; }
    else if (m < 7.5) { al = vec3(0.0); ro2 = 0.04; f0 = 0.06; gloss = 1.0; }
    else if (m < 9.5) { al = vec3(0.045, 0.04, 0.03) * (0.8 + 0.4 * r0); ro2 = 1.0; f0 = 0.02; }
    else if (m < 10.5) { al = vec3(0.075, 0.066, 0.046); ro2 = 0.75; f0 = 0.03; }
    else if (m < 11.5) { al = vec3(0.082, 0.078, 0.052) * (0.7 + 0.5 * r0); ro2 = 0.95; f0 = 0.02; }
    else if (m < 12.5) { al = vec3(0.14, 0.125, 0.085) * (0.8 + 0.3 * r0); ro2 = 0.85; f0 = 0.03; }
    else { al = vec3(0.115, 0.1, 0.07) * (0.65 + 0.5 * r0); ro2 = 1.0; f0 = 0.02; }
    vec3 V = -rd; float nv = max(dot(n, V), 0.0), fr = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
    float ao = occ(p, n), dust = smoothstep(0.5, 0.85, fbm3(p * 38.0 + 7.0)) * smoothstep(-0.2, 0.7, n.y) * (m < 1.5 ? 0.35 : m > 8.5 ? 0.15 : 0.6);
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
      c = vec3(1.0, 0.44, 0.07) * (0.12 + 0.42 * side * side) * max(dot(n, LK), 0.0) * sk * pool * (1.0 - fr) + rf * fr * 1.8 + rf * (1.0 - fr) * vec3(1.0, 0.5, 0.12) * 0.3 + tr * vec3(1.0, 0.48, 0.1) * (0.012 + 0.012 * lid + glint * 0.5) + vec3(1.0, 0.5, 0.15) * 0.03 * pow(1.0 - nv, 1.5);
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
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false, depth: false });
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
      const step = () => { const t0 = performance.now();
        while (y < h && performance.now() - t0 < 12) { const n = Math.min(band, h - y), a = performance.now(); gl.scissor(0, y, w, n); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); y += n;
          band = Math.max(4, Math.min(h, Math.round(n * 20 / Math.max(1, performance.now() - a)))); }
        if (y < h) { requestAnimationFrame(step); return; }
        const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, 0, 0);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); done(out); };
      requestAnimationFrame(step); };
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
  const TIPS = ['Every wound heals a little less than the one before. Coming back in at a checkpoint puts you right.', 'A red dot on the radar is a man who has just fired, or one your squad can see.',
    'Stay low and out of the light: they take longer to see you.', 'A grenade gets men out from behind cover.', 'A charge needs a clear line: no wall between you and the target.',
    'Out of fire for a few seconds, your health starts to come back.', 'From behind, the rifle butt kills without a sound.'];
  const DESC = { 'b-cont': 'Carry on from your last checkpoint.', 'b-locker': 'Looks for your guns and sleeves: some you earn, and none change how you fight.', 'b-story': 'How the section got here: the campaign so far, and the film that opens this mission.', 'b-missions': 'Pick any mission you have opened. The ones you have finished show your best grade.', 'b-settings': 'Graphics, difficulty, look speed, sound, blood and the hints.',
    'b-controls': 'Every key, and how to play on a phone or tablet.', 'b-back': 'Leave for the Back Room.' };
  function bootInfo() {
    const MO = window.MO; if (!MO || !MO.missions || !MO.missions.pick) return; const d = MO.missions.pick(), t = $('boot-tag'), tip = $('boot-tip');
    if (t && d) t.textContent = 'M' + d.num + '  ·  ' + MO.T(d.title) + '  ·  ' + MO.T(d.stamp || d.place || '');
    if (tip) tip.textContent = MO.T(TIPS[Math.floor(Math.random() * TIPS.length)]);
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
