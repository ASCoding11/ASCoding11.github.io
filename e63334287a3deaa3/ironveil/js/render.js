/* WWII: Frontline: renderer and post-processing.
   The scene is drawn into a floating-point (HDR) target, then: the gun is drawn over it with its own camera (so it
   never pokes through walls and keeps one size at any field of view), bloom is built from a chain of smaller copies,
   and one last pass does exposure, the filmic tone curve, a cool-shadow / warm-highlight grade, vignette, grain, a
   moment's darkening at the edges on each hit, and the lens: blood on the screen as you are hurt (LENS, below). Quality presets pick resolution, anti-aliasing, shadow and texture size, reflections and rain. */
(function () {
  'use strict';
  const MO = window.MO, R = MO.R = {};
  const QUALITY = {
    low:    { name: 'low',    scale: 0.75, msaa: 0, shadow: 1024, tex: 512,  planar: 0,   ao: false, rain: 0.5, bloom: 4, shadowEvery: 3, figShadow: 24, figThin: 25, aniso: [4, 1] },
    medium: { name: 'medium', scale: 0.9,  msaa: 2, shadow: 2048, tex: 512,  planar: 0.5, ao: true,  rain: 0.8, bloom: 5, shadowEvery: 2, figShadow: 36, figFine: 9, figThin: 36, aniso: [6, 2] },
    high:   { name: 'high',   scale: 1,    msaa: 4, shadow: 2048, tex: 1024, planar: 0.6, ao: true,  rain: 1,   bloom: 5, shadowEvery: 2, figShadow: 50, figFine: 14, figThin: 50, aniso: [8, 2] }
    // aniso: how sharp a texture stays when seen at a slant, for the colour and for the rest (relief, roughness); the ground is most of the picture and all of it is at a slant, so this is real work for a slow card
    // shadowEvery: the shadow map (the whole map plus every figure that casts) is redrawn every so many frames; figShadow: how far from you a figure still casts one (metres); figFine: nearer than this a figure is drawn in full, further off in the plain shapes Low uses throughout (enemy.js); figThin: further than this, those with the corners a pixel couldn't show merged (MO.body.thin)
  };
  function pickQuality(gl) {
    const want = MO.params.get('q') || MO.settings.quality;
    let name = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (err) {}
    R.noCard = /swiftshader|llvmpipe|software|basic render/i.test(name);      // the browser draws without the graphics card (switched off in its settings, or no driver): said on the title (main.js)
    if (QUALITY[want]) return QUALITY[want];
    R.auto = true; const k = remembered(); if (k) return QUALITY[k.q];
    if (MO.touch) return QUALITY.low;
    // school laptops (Intel graphics, Chromebooks) and anything we can't identify start on low; AutoRes trims resolution further
    if (/swiftshader|llvmpipe|software|mali|adreno|powervr|intel(?!.*arc)|mesa/i.test(name) || !name) return QUALITY.low;
    if (/apple|nvidia|geforce|rtx|radeon rx|arc/i.test(name)) return QUALITY.high;
    return QUALITY.medium;
  }

  /* A computer that can't keep up with the graphics Auto chose (December 2026). autores.js lowers the resolution first. If
     that isn't enough, the picture gives up at once, one thing at a time, what costs the most and shows the least: the
     puddles' mirror (they reflect the sky alone, as on Low), then the smoothed edges, then the walls' small wear, the fine
     figures near you and some of the shadow updates. It takes a step when frames have taken over 36 ms for two and a half
     seconds with the resolution already well down, or over 60 ms whatever it is (36, because a browser saving power gives
     every page 30 frames a second, and nothing given up here would change that). What it came to is remembered for a week
     (localStorage 'ironveil:auto' = {q, n, t}: the preset, how many of its steps, when), and with every step taken and
     still too slow, the next visit starts on Low. A quality chosen in Settings is never touched. */
  const AKEY = 'ironveil:auto';
  function remembered() { try { const k = JSON.parse(localStorage.getItem(AKEY)); if (k && QUALITY[k.q] && k.n >= 0 && Date.now() - k.t < 6048e5) return k; } catch (e) {} return null; }
  const EASE = [
    [() => R.Q.planar > 0, () => { R.Q.planar = 0; if (MO.ground.u) MO.ground.u.uPlanar.value = 0; }],
    [() => R.Q.msaa > 0, () => { R.Q.msaa = 0; R.w = 0; }],
    [() => true, () => { R.Q.figFine = 0; R.Q.figThin = 25; R.Q.figShadow = 24; R.Q.shadowEvery = 4; MO.shared.uLite.value = 1; }] ];
  R.eased = 0;
  R.ease = () => { while (R.eased < EASE.length) { const e = EASE[R.eased++]; if (e[0]()) { e[1](); return true; } } return false; };
  R.easeForget = () => { try { localStorage.removeItem(AKEY); } catch (e) {} };
  let wAvg = 16, wSlow = 0, wOn = 0, wLong = 0;
  R.watch = (ms, on) => {
    if (!R.auto || R.eased > EASE.length) return;
    if (!on) { wAvg = 16; wSlow = wOn = wLong = 0; return; }
    if (ms > 1000 && ++wLong < 3) return; if (ms <= 1000) wLong = 0; ms = Math.min(ms, 1000);      // (one long pause says nothing)
    if ((wOn += ms) < 2000) return;      // nor do the first two seconds
    wAvg += (ms - wAvg) * 0.08; const res = window.AutoRes ? AutoRes.scale : 0;
    wSlow = wAvg > 60 || (wAvg > 36 && res <= 0.6) ? wSlow + ms : 0; if (wSlow < 2500) return;
    wAvg = 16; wSlow = wOn = 0; let q = R.Q.name, n = 0;
    if (R.ease()) n = R.eased; else { R.eased = 9; if (q === 'low') return; q = 'low'; }
    try { localStorage.setItem(AKEY, JSON.stringify({ q: q, n: n, t: Date.now() })); } catch (e) {}
  };

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms: uniforms, depthTest: false, depthWrite: false });
  /* The lens (December 2026, after Black Ops 2): blood on the screen that builds up as you are hurt, in place of the flat
     red tint. It comes in from the frame (the corners first) as organic smears, with flicks pointing inward, spatter just
     beyond the front and runs hanging down from it; each hit also throws a fresh splash on the side it came from. Fresh
     blood is a translucent deep red with a wet sheen; it darkens toward brown and loses the sheen as it dries, and draws
     back to the edges as you heal. With Blood off it is grey-brown dirt. Its shapes come from one 512 x 512 texture baked
     on the graphics card at start-up (LENS_BAKE: r smear, g droplets, b streaks, a grain; it tiles), so the final pass
     reads it three to five times, and only where the frame lets blood reach. The amounts are player.js's (uBl: how far
     in 0 to 1, how wet, blood or dirt, the screen's aspect; uSp: the last four splashes, x and y in screen heights from
     the middle, size, strength). lensMid holds all of it off the middle of the picture, a shape as tall or as wide as the
     screen, so you can always see what you are aiming at (tests/play.js, lens). */
  const LENS_BAKE = `
    float h21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(mod(i, per)), h21(mod(i + vec2(1.0, 0.0), per)), u.x), mix(h21(mod(i + vec2(0.0, 1.0), per)), h21(mod(i + vec2(1.0, 1.0), per)), u.x), u.y); }
    float fbm(vec2 p, vec2 per){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p, per); p *= 2.0; per *= 2.0; a *= 0.5; } return s / 0.97; }
    void main(){ vec2 p = vUv;
      vec2 w = vec2(fbm(p * 3.0, vec2(3.0)), fbm(p * 3.0 + vec2(5.2, 1.3), vec2(3.0)));                  // a warp, so the shapes run and pool instead of making clouds
      float blob = clamp((fbm(p * 5.0 + (w - 0.5) * 1.8, vec2(5.0)) - 0.5) * 2.3 + 0.5, 0.0, 1.0);
      vec2 g = p * 20.0, gi = floor(g); float drop = 0.0;                                              // droplets: most cells of a 20 x 20 grid hold one, a few big
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = gi + vec2(float(i), float(j)), cm = mod(c, 20.0);
        float sz = h21(cm + 3.1), on = step(0.3, h21(cm + 11.3)), rad = 0.05 + pow(sz, 5.0) * 0.42; vec2 o = vec2(h21(cm), h21(cm + 7.7));
        drop = max(drop, on * smoothstep(rad, rad * 0.6, length(c + o - g))); }
      float run = clamp((fbm(vec2(p.x * 40.0, p.y * 4.0), vec2(40.0, 4.0)) - 0.5) * 2.0 + 0.5, 0.0, 1.0);     // streaks, long top to bottom: where it runs
      gl_FragColor = vec4(blob, drop, run, fbm(p * 48.0, vec2(48.0))); }`;
  const LENS = `
    float lensCov(vec2 q, vec4 n, float k){ vec2 e = abs(q) / vec2(0.5 * uBl.w, 0.5); float s = pow(pow(e.x, 6.0) + pow(e.y, 6.0), 1.0 / 6.0);      // the frame: 1 on it, more in the corners, 0 in the middle
      return s * 1.1 + (n.r - 0.5) * 0.9 - mix(1.5, 0.6, k); }                                                 // > 0: smeared over
    float lensMid(vec2 q){ return 1.6 * (1.0 - smoothstep(0.55, 0.88, length(q / vec2(0.5 * uBl.w, 0.5)))); }
    vec3 lens(vec3 t, vec2 uv){
      float A = uBl.w, k = uBl.x, wet = uBl.y; vec2 q = vec2((uv.x - 0.5) * A, uv.y - 0.5);               // centred, in screen heights
      float spl = 0.0;
      for (int i = 0; i < 4; i++) { vec4 p = uSp[i]; if (p.w > 0.01) spl = max(spl, (1.0 - length(q - p.xy) / (p.z * (0.6 + 0.4 * p.w))) * min(1.0, p.w * 2.5)); }
      float e6 = lensCov(q, vec4(0.5), 1.0) + 0.6; if (e6 < 0.12 && spl <= 0.0) return t;                    // (the middle: nothing reaches it)
      vec2 tc = q * 0.58 + vec2(0.37, 0.61); vec4 n = texture2D(tBl, tc);
      float spk = texture2D(tBl, vec2(atan(q.y, q.x) * 0.4775 + 0.5, length(q) * 0.9)).b;                // flicks: the streak channel turned round the middle, so they point inward; they thin out toward it
      float c = lensCov(q, n, k) + max(0.0, spk - 0.55) * (0.18 + 0.3 * k) * smoothstep(0.25, 0.8, e6 / 1.1), cs = spl * 1.4 - 0.35 + (n.r - 0.5) * 0.7 + max(0.0, spk - 0.52) * 0.5 * spl; c = max(c, cs) - lensMid(q);
      float L = 0.03 + 0.13 * k, cu = lensCov(q + vec2(0.0, L), texture2D(tBl, tc + vec2(0.0, L * 0.58)), k) - lensMid(q);     // what is above: runs hang below the smear
      float run = smoothstep(0.62, 0.8, n.b) * step(0.0, cu) * smoothstep(-0.5, -0.02, c);
      float band = smoothstep(-0.42, -0.06, c) * (1.0 - smoothstep(-0.02, 0.0, c)), drop = n.g * band * smoothstep(0.05, 0.25, k);    // spatter beyond the front
      float cov = max(max(smoothstep(0.0, 0.05, c), run * 0.9), drop * 0.9); if (cov < 0.004) return t;
      float th = smoothstep(0.0, 0.45, c) * (0.7 + 0.6 * n.a), rim = smoothstep(0.0, 0.025, c) * (1.0 - smoothstep(0.025, 0.08, c));     // thicker inside, a darker rim where it stops
      vec2 hx = vec2(1.5 / 512.0, 0.0); float gx = texture2D(tBl, tc + hx.xy).r - n.r, gy = texture2D(tBl, tc + hx.yx).r - n.r;
      vec3 N = normalize(vec3(-gx * 9.0, -gy * 9.0, 1.0)); float sp = pow(max(dot(N, normalize(vec3(-0.35, 0.55, 1.0))), 0.0), 60.0);      // the wet sheen
      float dry = clamp(1.0 - wet + (1.0 - th) * 0.25 * (1.0 - wet), 0.0, 1.0);                           // (the thin edges dry first)
      vec3 film;
      if (uBl.z > 0.5) { film = mix(t * vec3(0.6, 0.045, 0.035) + vec3(0.03, 0.0, 0.0), t * vec3(0.2, 0.05, 0.035) + vec3(0.011, 0.003, 0.002), dry);
        film *= 1.0 - 0.55 * th - 0.35 * rim; film += vec3(1.0, 0.78, 0.72) * sp * (0.05 + 0.3 * wet) * (0.4 + th); }
      else film = (t * vec3(0.36, 0.34, 0.3) + vec3(0.03, 0.027, 0.022)) * (0.8 + 0.4 * n.a) * (1.0 - 0.45 * th - 0.25 * rim);      // Blood off: dirt
      return mix(t, film, cov * (0.86 + 0.14 * th)); }`;

  R.init = (canvas) => {
    const r = R.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    R.Q = Object.assign({}, pickQuality(r.getContext()));      // (its own copy: R.watch changes it)
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    r.autoClear = false; r.setClearColor(0x000000, 1);
    { const gl = r.getContext(), sm = r.shadowMap, draw = sm.render; sm.render = (a, b, c) => { if (!sm.needsUpdate) return; gl.depthRange(0, 1); draw.call(sm, a, b, c); if (worldFrom) gl.depthRange(worldFrom, 1); }; }      // (the shadow map is redrawn in the middle of drawing the world, and needs the whole range: R.render)
    R.scene = new THREE.Scene();
    R.camera = new THREE.PerspectiveCamera(MO.settings.fov, 16 / 9, 0.08, 900);
    R.wcam = new THREE.PerspectiveCamera(43, 16 / 9, 0.01, 6); R.wcam.layers.set(1);       // the gun's own camera (a narrow view, so the gun and hands fill the lower right as in modern shooters; 52 degrees until December 2026)
    R.scene.add(R.camera); R.camera.add(R.wcam);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false;
    R.fs = { scene: new THREE.Scene(), cam: new THREE.Camera(), quad: q }; R.fs.scene.add(q);

    R.mPre = pass(`uniform sampler2D tA; uniform vec2 uPx;
      vec3 s(vec2 o){ vec3 c = texture2D(tA, vUv + o * uPx).rgb; return abs(c.r + c.g + c.b) < 2e4 ? clamp(c, 0.0, 60.0) : vec3(0.0); }   // (a spoilt pixel stays one pixel: the glow would spread it)
      float kw(vec3 c){ return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }
      void main(){ vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1));
        float wa = kw(a), wb = kw(b), wc = kw(c), wd = kw(d); vec3 col = (a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd);   // Karis average: no fireflies
        float l = max(col.r, max(col.g, col.b)); col *= smoothstep(0.7, 2.2, l); gl_FragColor = vec4(col, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    R.mDown = pass(`uniform sampler2D tA; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tA, vUv).rgb * 4.0;
        c += texture2D(tA, vUv + vec2(-1, -1) * uPx).rgb + texture2D(tA, vUv + vec2(1, -1) * uPx).rgb + texture2D(tA, vUv + vec2(-1, 1) * uPx).rgb + texture2D(tA, vUv + vec2(1, 1) * uPx).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    R.mUp = pass(`uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uPx; uniform float uK;
      void main(){ vec3 c = texture2D(tA, vUv + vec2(-1, 0) * uPx).rgb + texture2D(tA, vUv + vec2(1, 0) * uPx).rgb + texture2D(tA, vUv + vec2(0, -1) * uPx).rgb + texture2D(tA, vUv + vec2(0, 1) * uPx).rgb;
        c = c * 0.125 + texture2D(tA, vUv).rgb * 0.5; gl_FragColor = vec4(texture2D(tB, vUv).rgb + c * uK, 1.0); }`, { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 0.9 } });
    R.mFinal = pass(`uniform sampler2D tA; uniform sampler2D tB; uniform vec2 uPx; uniform float uExp; uniform float uBloom; uniform float uTime; uniform float uHurt; uniform float uLow; uniform float uFade; uniform float uFlash; uniform float uAim; uniform float uLift;
      uniform sampler2D tBl; uniform vec4 uBl; uniform vec4 uSp[4]; uniform float uCool;
      ${LENS}
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){ vec2 d = vUv - 0.5; float r2 = dot(d, d);
        // no colour fringing: until December 2026 red and blue were pulled apart toward the edges (each moved about 6 pixels
        // in the corners at 1080p), which turned anything a pixel fine, like distant chain-link in the searchlight, magenta and green
        vec3 c = texture2D(tA, vUv).rgb; if (!(abs(c.r + c.g + c.b) < 2e5)) c = vec3(0.0);
        vec3 b = texture2D(tB, vUv).rgb; c += b * uBloom; c += uFlash * vec3(1.0, 0.82, 0.6);
        c *= uExp * mix(uLift, 1.0, smoothstep(0.012, 0.09, dot(c, vec3(0.2126, 0.7152, 0.0722))));      // the dark part of the picture gets more (sky.js: lift)
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.08);                                   // filmic curve, pulled a little toward neutral so bright lights don't go neon
        vec3 t = aces(c); float tl = dot(t, vec3(0.2126, 0.7152, 0.0722)); t = mix(vec3(tl), t, 0.9 - 0.25 * smoothstep(0.6, 1.0, tl));
        t += uCool * mix(smoothstep(0.0, 0.03, tl), 1.0, clamp(uCool * 2.0 - 1.0, 0.0, 1.0)) * vec3(-0.012, 0.004, 0.022) * (1.0 - smoothstep(0.0, 0.35, tl));      // cool shadows: the moon's blue, so half of it by day and a fifth under a roof (uCool). It is added, so on near-black it is all there is to see: only the moon may turn black blue, elsewhere it fades out below 0.03
        t *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), smoothstep(0.45, 1.0, tl));     // warm highlights
        float vig = smoothstep(0.95, 0.25, sqrt(r2) * (1.25 - 0.15 * uAim)); t *= mix(0.42, 1.0, vig);
        float tg = dot(t, vec3(0.299, 0.587, 0.114)); t = mix(t, vec3(tg) * vec3(1.0, 0.9, 0.88), uLow * 0.6);
        t *= 1.0 - uHurt * 0.45 * smoothstep(0.2, 0.6, r2 * 1.6); t = mix(t, t * mix(vec3(0.7), vec3(1.0, 0.3, 0.25), uBl.z), uHurt * 0.6 * smoothstep(0.15, 0.55, r2 * 1.6));      // a hit: the edges darken (and redden) for a moment; the lens is what lasts
        if (uBl.x > 0.003) t = lens(t, vUv);
        t = pow(max(t, 0.0), vec3(1.0 / 2.2));
        float g = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 91.7) - 0.5; t += g * (0.035 * (1.0 - tl) + 0.012);
        gl_FragColor = vec4(t * uFade, 1.0); }`, { tA: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uExp: { value: 1 }, uBloom: { value: 0.09 }, uTime: { value: 0 }, uHurt: { value: 0 }, uLow: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uAim: { value: 0 }, uLift: { value: 1 },
      tBl: { value: null }, uCool: { value: 1 }, uBl: { value: new THREE.Vector4(0, 0, 1, 16 / 9) }, uSp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0.2, 0)) } });
    R.exposure = 1; R.lift = 1; R.cool = 1; R.roof = -1; R.hooks = []; R.w = 0; R.h = 0;
    R.resize();
    // iPhone Safari sends 'resize' before the page has its new size (hiding the toolbar, turning the phone), so also
    // watch the game area itself, and check again a moment after anything that can change the size
    const later = () => { R.resize(); setTimeout(R.resize, 120); setTimeout(R.resize, 400); setTimeout(R.resize, 900); };
    window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
    document.addEventListener('fullscreenchange', later); document.addEventListener('webkitfullscreenchange', later);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', later);
    if (window.ResizeObserver) new ResizeObserver(() => R.resize()).observe(canvas.parentElement);
    return r;
  };

  function targets(w, h) {
    if (R.hdr) { R.hdr.dispose(); R.bl.forEach((t) => t.dispose()); }
    R.hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: R.Q.msaa, depthBuffer: true, resolveDepthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    R.bl = [];
    let bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
    for (let i = 0; i < R.Q.bloom; i++) { R.bl.push(new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); bw = Math.max(2, bw >> 1); bh = Math.max(2, bh >> 1); }
    R.w = w; R.h = h;
  }
  const canZoom = !!(window.CSS && CSS.supports && CSS.supports('zoom', '1.2'));      // (a browser without CSS zoom keeps the HUD at its own size)
  R.resize = () => {
    const el = R.renderer.domElement.parentElement, w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    if (w === R.vw && h === R.vh && R.dpr === devicePixelRatio) return; R.dpr = devicePixelRatio;
    R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MO.startTouch ? 1.5 : 1.25) * R.Q.scale);
    R.renderer.setSize(w, h, false);
    R.camera.aspect = R.wcam.aspect = w / h; R.camera.updateProjectionMatrix(); R.wcam.updateProjectionMatrix();
    R.vw = w; R.vh = h; R.zoom();
  };
  R.zoom = () => {
    // one scale for the whole HUD: it was drawn for a 1366 x 768 laptop, and grows with bigger screens so its text keeps
    // the same share of the picture (about 18 px at 1080p). Phones keep their own layout.
    MO.uiK = MO.touch || !canZoom ? 1 : MO.clamp(Math.min(R.vw / 1366, R.vh / 768), 1, 2); document.documentElement.style.setProperty('--ui', MO.uiK.toFixed(3));
  };
  /* Build every shader the scene can need before play starts, so the first shot, blast, soldier or squadmate does not
     stall a frame while its program is compiled. Everything hidden is shown, and everything out of view is drawn too,
     for one real frame through the real path, so every shape and texture is on the graphics card before play starts
     (until December 2026 only what was in view was, and the rest went up the first time it turned into view, which
     could stall that frame); the rest is compiled without being drawn. Call it behind a covered screen. */
  const all = (fn) => { const r = R.renderer, hid = [], cul = [], hw = R.hideWeapon;
    R.scene.traverse((o) => { if (o.visible === false) { hid.push(o); o.visible = true; } if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } }); R.hideWeapon = false;
    try { fn(r); } catch (e) { MO.errors.push('warm: ' + (e && e.message || e)); }
    R.hideWeapon = hw; for (const o of hid) o.visible = false; for (const o of cul) o.frustumCulled = true; r.setRenderTarget(null); };
  /* every shader is asked for at once: the graphics driver builds several side by side, off the page's own thread. Each camera's own things only: until
     25 December 2026 everything in the world was also built as the gun's camera would see it (other lights reach it), 33 shaders of 73 that nothing
     ever used; and the frame was drawn first, which builds each shader when it is first needed and waits for it. */
  const ask = (r) => { if (!R.hdr) { const s = r.getDrawingBufferSize(new THREE.Vector2()); targets(Math.max(2, Math.floor(s.x)), Math.max(2, Math.floor(s.y))); }
    r.setRenderTarget(R.hdr); for (const cam of [R.camera, R.wcam]) { const list = []; R.scene.traverse((o) => { if (o.material && o.layers.test(cam.layers)) list.push(o); });
      r.compile({ traverse: (fn) => list.forEach(fn), traverseVisible: () => {} }, cam, R.scene); } };      // (three asks its first argument for nothing else: the lights come from the scene)
  /* The shadows' own shaders. three draws all the shadows with one material, and builds a shader for it the first time it meets a new mix of three things:
     a figure or not, a picture on it or not, and how many lights the drawing before had. With the gun out of sight (behind the scope, in a film, shot down
     in Warzone) that is one light fewer, so another set was built in the middle of play, the first time you looked down the scope. And it only looks at the
     mix again where a figure comes next to something else, so which ones loading built hung on the order of things in the scene. So here every object asks
     again (each), and the world is drawn twice more by itself, very small: once for its lights, once for the shadows. */
  const each = (fn) => { const P = THREE.Object3D.prototype, was = P.onBeforeShadow; P.onBeforeShadow = (r, o, c, sc, g, m) => { m.needsUpdate = true; }; try { fn(); } finally { P.onBeforeShadow = was; } };
  const bare = (r) => { r.setRenderTarget(R.bl[R.bl.length - 1]); for (const on of [false, true]) { r.shadowMap.needsUpdate = on; r.render(R.scene, R.camera); } };
  R.warm = () => all((r) => { ask(r); each(() => { R.render(MO.time, 0); bare(r); }); });
  /* The first half of that by itself, for the loading screen, which goes on moving while they are built. built(): all of them are there (true too
     where the browser cannot say) */
  R.ask = () => all(ask);
  R.built = () => (R.renderer.info.programs || []).every((p) => p.isReady());
  function blit(mat, target) { R.fs.quad.material = mat; R.renderer.setRenderTarget(target); R.renderer.render(R.fs.scene, R.fs.cam); }

  /* The gun and hands cover up to a quarter of the screen, most of it over the ground, the dearest thing there is to draw.
     So (December 2026) their solid parts are drawn first, into the nearest fifth of the depth range, and the world after
     them in the rest of it: whatever is behind them is never worked out, and the picture is the same as when the gun was
     drawn over a finished world. What you can see through (the flash, the smoke off the barrel, the scope) still goes on
     last. solid and clear: what the gun's camera sees, in two lists; one of them is hidden from it while the other is drawn. */
  const solid = [], clear = [], NEAR = 0.2; let worldFrom = 0;
  const sortGun = (o) => { if (o.isMesh && (o.layers.mask & 2)) (o.material.transparent ? clear : solid).push(o); };
  const hide = (l, on) => { for (let i = 0; i < l.length; i++) l[i].layers.mask = on ? 0 : 2; };
  function gunPass(list, other) { const r = R.renderer, gl = r.getContext(); hide(other, true); gl.depthRange(0, NEAR); MO.fx.forGun(true); r.render(R.scene, R.wcam); MO.fx.forGun(false); gl.depthRange(0, 1); hide(other, false); }
  const size = new THREE.Vector2(); R.frame = 0;
  /* how blue the darkest parts are: the mood's R.cool in the open, a fifth of it under a roof (MO.props.dry), where no
     moon shines and it turned black iron navy. Eased over a doorway, at once on a cut or a jump. */
  const was = { x: 1e9, z: 0 };
  function cool(dt) {
    const c = R.camera.position; let roof = 0;
    for (const b of MO.props.dry) if (c.x > b.minX && c.x < b.maxX && c.z > b.minZ && c.z < b.maxZ && c.y < b.maxY) { roof = 1; break; }
    if (R.roof < 0 || Math.hypot(c.x - was.x, c.z - was.z) > 3) R.roof = roof; else R.roof += (roof - R.roof) * (1 - Math.exp(-dt * 5));
    was.x = c.x; was.z = c.z; return R.cool * (1 - 0.8 * R.roof);
  }
  R.render = (time, dt) => {
    const r = R.renderer; r.getDrawingBufferSize(size);
    const w = Math.max(2, Math.floor(size.x)), h = Math.max(2, Math.floor(size.y));
    if (w !== R.w || h !== R.h) targets(w, h);       // AutoRes changes the drawing size on its own; follow it
    R.frame++;
    MO.shared.uTime.value = time;
    for (let i = 0; i < R.hooks.length; i++) R.hooks[i](r, time, dt);      // reflection pass and the like
    r.setRenderTarget(R.hdr); r.clear(true, true, false);
    solid.length = clear.length = 0; if (!R.hideWeapon) { R.camera.traverseVisible(sortGun); const s = MO.fx.gunSmoke; if (s && s.live) clear.push(s.mesh); }
    R.hdr.samples = 0;      // (three smooths the edges out at the end of every drawing into the target: not yet)
    if (solid.length) gunPass(solid, clear);
    R.hdr.samples = R.Q.msaa;
    r.shadowMap.needsUpdate = R.frame % R.Q.shadowEvery === 0 || R.frame < 4;
    worldFrom = NEAR; r.getContext().depthRange(NEAR, 1); r.render(R.scene, R.camera); r.getContext().depthRange(0, 1); worldFrom = 0;
    if (clear.length) gunPass(clear, solid);      // (your own muzzle flash: fx.js F.forGun)
    // bloom: bright parts, down the chain, back up
    const B = R.bl;
    R.mPre.uniforms.tA.value = R.hdr.texture; R.mPre.uniforms.uPx.value.set(1 / w, 1 / h); blit(R.mPre, B[0]);
    for (let i = 1; i < B.length; i++) { R.mDown.uniforms.tA.value = B[i - 1].texture; R.mDown.uniforms.uPx.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); blit(R.mDown, B[i]); }
    r.autoClear = false;
    for (let i = B.length - 1; i > 0; i--) {     // add each smaller level into the one above it (additive blend into the existing target)
      R.mAdd.uniforms.tA.value = B[i].texture; R.mAdd.uniforms.uPx.value.set(1 / B[i].width, 1 / B[i].height); blit(R.mAdd, B[i - 1]);
    }
    const u = R.mFinal.uniforms; u.tA.value = R.hdr.texture; u.tB.value = B[0].texture; u.uTime.value = time; const bk = MO.settings.bright || 1; u.uExp.value = R.exposure * Math.pow(bk, 0.4); u.uLift.value = R.lift * Math.pow(bk, 0.6); u.uCool.value = cool(dt);      // Settings: Brightness, mostly in the dark part (all of it there, 0.4 of it in what is lit)
    if (!u.tBl.value) bakeLens(); if (MO.mission && MO.mission.state === 'title') u.uBl.value.x = 0;      // (no blood on the title after quitting a fight)
    blit(R.mFinal, null);
  };
  /* the lens's shapes (LENS_BAKE above), drawn once into a texture that tiles */
  function bakeLens() { const t = R.lensTex = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const m = pass(LENS_BAKE, {}); blit(m, t); m.dispose(); R.mFinal.uniforms.tBl.value = t.texture; }
  // additive tent upsample
  MO.on('boot', () => {
    R.mAdd = pass(`uniform sampler2D tA; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tA, vUv + vec2(-1, 0) * uPx).rgb + texture2D(tA, vUv + vec2(1, 0) * uPx).rgb + texture2D(tA, vUv + vec2(0, -1) * uPx).rgb + texture2D(tA, vUv + vec2(0, 1) * uPx).rgb;
        c = c * 0.125 + texture2D(tA, vUv).rgb * 0.5; gl_FragColor = vec4(c * 0.85, 1.0); }`, { tA: { value: null }, uPx: { value: new THREE.Vector2() } });
    R.mAdd.blending = THREE.AdditiveBlending; R.mAdd.transparent = true;
  });
  R.QUALITY = QUALITY;
  MO.on('ready', () => { const k = R.auto && remembered(); if (k && k.q === R.Q.name) while (R.eased < k.n && R.ease()); });      // start as the last visit ended
})();
