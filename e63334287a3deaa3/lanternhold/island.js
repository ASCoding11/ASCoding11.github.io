/*
 * Tower Defense's island: the board, its cliffs and the sea, ponds, trees, lamps, the Gloom's gates and the lantern.
 *
 *   const L = window.LanternIsland(THREE, S, K, E)     K: LanternPieces (pieces.js). E: { T, GW, GH, wx, wz, rng, renderer }
 *   L.build(W) -> { g, W, portals: [{ g, x, z, fly }], core: { g, body, geo0, flame, halo, pl, hit } }   W: a map from compileMap
 *   L.building(W)          the same, as a generator that stops often; build() runs it to the end
 *   L.free(world)          gives back what build() made
 *   L.lanternGeo()         the lantern's stand and cage as one shape (the Wardrobe may put another in its place)
 *   L.sea                  the water, one mesh for every map
 *   L.frame(t)             once a frame: waves, the swirl in the gates, fireflies, boats
 *
 * LOOKS ONLY. Which tiles are road, scenery or lantern comes from the map (W.grid) and nothing here changes it: a tree or a pond
 * fills the tiles the map says, the road is drawn over exactly its tiles, and grass grows only along the edges of the tiles you
 * can build on, so a tower never stands in a bush. The camera never sees the horizon, so there is nothing far away.
 *
 * One mesh for everything solid, one for grass and flowers, one for the light on the ground: a whole island is about a dozen draws.
 */
window.LanternIsland = function (THREE, S, K, E) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor, hypot, pow } = Math, { T, GW, GH, wx, wz, rng, renderer } = E;
  const { add, collect, stand, tilt, bake, box, lathe, rod, pipe, hoop, ell, lump, spike, plate, around, both, lin, mix, clamp, lerp, smooth, WOOD, STONE, ENAMEL, METAL, DARK, GLOW } = K.kit;
  const IW = (GW + 2) * T, IH = (GH + 2) * T, RAD = 2.4, SEA = -3.2, L = { sea: null };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const soft = new THREE.CanvasTexture(canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.62)'); g.addColorStop(.65, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));

  // ================================================================ the sea
  // one small picture of ripples, tiled and slid over itself: red and green lean the light, blue is how high the wave is
  const ripples = (() => {
    const w = 128, H = new Float32Array(w * w), r = rng(77), W = []; for (let i = 0; i < 16; i++) W.push([Math.round((r() - .5) * 10), Math.round((r() - .5) * 10) || 1, r() * TAU, .35 + r()]);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { let h = 0; for (const [a, b, p, k] of W) h += k * sin((x * a + y * b) / w * TAU + p); H[y * w + x] = 1 - abs(h) / 6; }
    const t = new THREE.CanvasTexture(canvas(w, w, (c) => { const im = c.createImageData(w, w), D = im.data; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, at = (a, b) => H[((b + w) % w) * w + (a + w) % w]; D[i] = clamp(128 + (at(x - 1, y) - at(x + 1, y)) * 420, 0, 255); D[i + 1] = clamp(128 + (at(x, y - 1) - at(x, y + 1)) * 420, 0, 255); D[i + 2] = clamp(H[y * w + x] * 255, 0, 255); D[i + 3] = 255; } c.putImageData(im, 0, 0); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const WATER = (frag) => `uniform sampler2D uR; uniform float t; varying vec3 w;
    vec3 rip(vec2 p){ vec3 a=texture2D(uR,p*.052+vec2(t*.011,t*.007)).rgb,b=texture2D(uR,p*.093+vec2(-t*.013,t*.01)+.37).rgb; return vec3((a.xy+b.xy-1.)*.9,(a.z+b.z)*.5); }
    vec3 glare(vec3 c,vec3 r,float k){ vec3 v=normalize(cameraPosition-w),n=normalize(vec3(r.x*.55,1.,r.y*.55)); float f=pow(1.-clamp(dot(v,n),0.,1.),3.); c=mix(c,vec3(.86,.62,.66),f*.55*k);
      vec3 h=normalize(v+normalize(vec3(-.55,.8,.5))); return c+vec3(1.,.86,.62)*pow(clamp(dot(n,h),0.,1.),90.)*.55*k; }
    void main(){ ${frag} }`;
  const VERT = 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }';
  const time = K.U.t;
  const sea = L.sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.ShaderMaterial({ uniforms: { uR: { value: ripples }, t: time }, vertexShader: VERT, fragmentShader: WATER(`
      vec2 q=abs(w.xz)-vec2(${(IW / 2 - RAD).toFixed(2)},${(IH / 2 - RAD).toFixed(2)}); float d=length(max(q,0.))+min(max(q.x,q.y),0.)-${RAD.toFixed(1)};
      vec3 r=rip(w.xz); float wob=(r.z-.6)*1.5+.35*sin(w.x*.7+w.z*.5+t*.6);
      // turquoise over the shallows, then deep blue going violet, as the evening does
      vec3 c=mix(vec3(.36,.8,.76),vec3(.13,.5,.66),smoothstep(.2,5.,d+wob)); c=mix(c,vec3(.12,.3,.56),smoothstep(4.,15.,d+wob*2.)); c=mix(c,vec3(.2,.2,.46),smoothstep(14.,46.,d));
      c+=(r.z-.62)*vec3(.12,.2,.22)*(1.-.6*smoothstep(6.,30.,d)); c+=vec3(.5,.75,.7)*smoothstep(.86,.97,r.z)*.34*(1.-smoothstep(1.,9.,d));
      // the island's shadow, away from the sun
      vec2 s=abs(w.xz-vec2(2.3,-2.))-vec2(${(IW / 2 - RAD).toFixed(2)},${(IH / 2 - RAD).toFixed(2)}); float sd=length(max(s,0.))+min(max(s.x,s.y),0.)-${RAD.toFixed(1)}; c*=mix(vec3(.55,.56,.74),vec3(1.),smoothstep(-.3,.7,sd));
      c=glare(c,r,smoothstep(-.3,1.,sd));
      // foam where it meets the rock, and two slow lines rolling in
      float e=d+wob*.42,f=smoothstep(1.05,.75,e)*.95; for(int i=0;i<2;i++){ float p=fract(t*.05+float(i)*.5),a=mix(4.6,.7,p); f=max(f,smoothstep(.2,.02,abs(e-a))*smoothstep(0.,.35,p)*smoothstep(.45,.75,r.z+.12)*.7); }
      c=mix(c,vec3(.93,.98,.97),f); gl_FragColor=vec4(c,1.);`) }));
  sea.rotation.x = -PI / 2; sea.position.y = SEA; sea.renderOrder = 1;   // drawn after the island, so its shader isn't run for what the island hides
  // a pond: greener, stiller
  const pondMat = new THREE.ShaderMaterial({ uniforms: { uR: { value: ripples }, t: time }, vertexShader: VERT, transparent: true, fragmentShader: WATER('vec3 r=rip(w.xz*2.1); vec3 c=mix(vec3(.1,.42,.5),vec3(.25,.68,.7),smoothstep(.4,.95,r.z)); c=glare(c,r,.9); gl_FragColor=vec4(c,.86);') });

  // ================================================================ the ground
  // which cells the road covers, the row just off the board included
  function roadCells(W) {
    const R = new Set(); for (const wp of W.M.paths) for (let i = 0; i < wp.length - 1; i++) { let [x, z] = wp[i]; const [a, b] = wp[i + 1], sx = Math.sign(a - x), sz = Math.sign(b - z); for (let g = 0; g < 100; g++) { R.add(x + ',' + z); if (x === a && z === b) break; x += sx; z += sz; } }
    return R;
  }
  const has = (R, x, z) => R.has(x + ',' + z), CR = .84;   // CR: how round the road's outer corners are, in metres
  // the edge round a group of tiles, as soft closed lines (in metres)
  function outline(cells) {
    const R = new Set(cells.map((c) => c.join())), next = new Map(), loops = []; for (const [x, z] of cells) for (const [ox, oz, a, b] of [[0, -1, [0, 0], [1, 0]], [1, 0, [1, 0], [1, 1]], [0, 1, [1, 1], [0, 1]], [-1, 0, [0, 1], [0, 0]]]) if (!has(R, x + ox, z + oz)) next.set((x + a[0]) + ',' + (z + a[1]), [x + b[0], z + b[1]]);
    while (next.size) { const k0 = next.keys().next().value; let k = k0; const l = []; while (next.has(k)) { const p = k.split(',').map(Number), q = next.get(k); next.delete(k); l.push(p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); k = q.join(); }
      let o = l.map(([x, z]) => [wx(x) - T / 2, wz(z) - T / 2]); for (let n = 0; n < 3; n++) { const q = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length]; q.push([lerp(p[0], b[0], .25), lerp(p[1], b[1], .25)], [lerp(p[0], b[0], .75), lerp(p[1], b[1], .75)]); }); o = q; } loops.push(inset(o, .1)); }
    return loops;
  }
  // a closed line moved inwards (it runs clockwise seen from above)
  const inset = (o, d) => o.map((p, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });

  // (a generator, like building() below: the picture is painted a bit at a time)
  function* boardTexture(W, R, ponds, shade) {
    const PX = K.low ? 64 : 96, w = (GW + 2) * PX, h = (GH + 2) * PX, r = rng(W.mi * 31 + 7), X = (x) => (x / T + (GW + 2) / 2) * PX, M = PX / T;   // X, Z: metres to picture
    const Z = (z) => (z / T + (GH + 2) / 2) * PX, round = (c, x, y, a, b, q) => { c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + a, y, x + a, y + b, q); c.arcTo(x + a, y + b, x, y + b, q); c.arcTo(x, y + b, x, y, q); c.arcTo(x, y, x + a, y, q); c.closePath(); };
    const blot = (c, x, y, q, col, sy) => { c.save(); c.translate(x, y); c.scale(1, sy || 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-q, -q, q * 2, q * 2); c.restore(); };
    // the road's shape: every tile it covers, with the outer corners rounded off
    const shape = (c, k) => { c.beginPath(); for (const key of R) { const [x, z] = key.split(',').map(Number), a = X(wx(x) - 1) - k, b = Z(wz(z) - 1) - k, s = PX + k * 2, n = !has(R, x, z - 1), e = !has(R, x + 1, z), u = !has(R, x, z + 1), o = !has(R, x - 1, z) && x >= 0, q = CR * M, tl = n && o ? q : 0, tr = n && e ? q : 0, br = u && e ? q : 0, bl = u && o ? q : 0; c.moveTo(a + tl, b); c.lineTo(a + s - tr, b); c.quadraticCurveTo(a + s, b, a + s, b + tr); c.lineTo(a + s, b + s - br); c.quadraticCurveTo(a + s, b + s, a + s - br, b + s); c.lineTo(a + bl, b + s); c.quadraticCurveTo(a, b + s, a, b + s - bl); c.lineTo(a, b + tl); c.quadraticCurveTo(a, b, a + tl, b); c.closePath(); } };
    const cv = canvas(w, h, () => {}), c = cv.getContext('2d');
    {
      round(c, 0, 0, w, h, PX * RAD / T); c.clip(); c.fillStyle = '#579a43'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) blot(c, r() * w, r() * h, PX * (1 + r() * 2.4), ['rgba(116,182,74,.34)', 'rgba(52,122,66,.3)', 'rgba(150,196,84,.24)', 'rgba(38,108,72,.26)'][i % 4]);
      for (let z = 0; z < GH; z++) for (let x = 0; x < GW; x++) { c.fillStyle = (x + z) % 2 ? 'rgba(24,80,44,.085)' : 'rgba(244,255,170,.085)'; c.fillRect((x + 1) * PX, (z + 1) * PX, PX, PX); }
      c.lineWidth = PX / 48; const G = ['rgba(176,220,104,', 'rgba(28,92,48,', 'rgba(98,168,66,']; for (let i = 0; i < (K.low ? 5000 : 12000); i++) { const x = r() * w, y = r() * h, l = PX * (.05 + r() * .07), a = -PI / 2 + (r() - .5) * 1.2; c.strokeStyle = G[i % 3] + (.16 + r() * .24).toFixed(2) + ')'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); if (i % 1000 === 999) yield; }
      // clover and daisies, painted flat
      for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, q = PX * (.014 + r() * .014); c.fillStyle = ['#f6f3df', '#ffe07a', '#f2a7cb', '#c9b8ff'][floor(r() * 4)]; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + (r() - .5) * PX * .2, y + (r() - .5) * PX * .2, q, 0, 7); c.fill(); } }
      // shade under whatever stands on the grass, and a darker rim
      for (const [x, z, q, k] of shade) blot(c, X(x) + M * q * .16, Z(z) - M * q * .12, M * q, 'rgba(14,44,40,' + (k || .5) + ')'); c.strokeStyle = 'rgba(20,66,44,.055)'; for (let q = .15; q < 1.5; q += .12) { c.lineWidth = PX * q; round(c, 0, 0, w, h, PX * RAD / T); c.stroke(); }
      // trodden earth beside the road, then its stones
      for (const [k, a] of [[.17, .16], [.11, .24], [.06, .4]]) { c.fillStyle = 'rgba(74,62,42,' + a + ')'; shape(c, PX * k); c.fill('nonzero'); }
      yield;
      const st = canvas(w, h, () => {});
      {
        const s = st.getContext('2d');
        s.fillStyle = '#8a6f54'; s.fillRect(0, 0, w, h); const q = PX / 5.2, col = ['#cfb793', '#bfa684', '#d9c4a2', '#b09a7e', '#c7ad8c', '#b8a89c', '#cdb5a0'];
        for (let j = -1; j < h / q + 1; j++) { if (j % 4 === 3) yield; for (let i = -1; i < w / q + 1; i++) {
          const x = (i + (j % 2 ? .5 : 0) + (r() - .5) * .24) * q, y = (j + (r() - .5) * .2) * q, cx = floor(x / PX) - 1, cz = floor(y / PX) - 1; if (!has(R, cx, cz) && !has(R, cx + 1, cz) && !has(R, cx - 1, cz) && !has(R, cx, cz + 1) && !has(R, cx, cz - 1)) { continue; }
          const a = q * (.43 + r() * .06), b = q * (.4 + r() * .06), ro = (r() - .5) * .3, C = col[floor(r() * 7)], blob = (dx, dy, k, f) => { s.fillStyle = f; s.beginPath(); const u = a * k, v = b * k, co = cos(ro), si = sin(ro); for (let e = 0; e <= 12; e++) { const t = e / 12 * TAU, X1 = Math.sign(cos(t)) * pow(abs(cos(t)), .62) * u, Y1 = Math.sign(sin(t)) * pow(abs(sin(t)), .62) * v; s[e ? 'lineTo' : 'moveTo'](x + dx + X1 * co - Y1 * si, y + dy + X1 * si + Y1 * co); } s.fill(); }; blob(q * .05, -q * .06, 1.05, 'rgba(58,40,34,.5)'); blob(0, 0, 1, C); blob(-q * .05, q * .06, .78, 'rgba(255,244,216,.2)'); const m = r(); if (m < .1) blob(0, 0, 1, 'rgba(112,140,92,.3)'); else if (m > .9) blob(0, 0, 1, 'rgba(120,98,110,.22)');
        } }
        yield;
        // worn paler along the middle; darker beside the kerb
        s.lineJoin = s.lineCap = 'round'; for (const [k, a] of [[.5, .07], [.3, .08]]) { s.strokeStyle = 'rgba(255,240,206,' + a + ')'; s.lineWidth = PX * k; for (const wp of W.M.paths) { s.beginPath(); wp.forEach(([x, z], i) => (i ? s.lineTo(X(wx(x)), Z(wz(z))) : s.moveTo(X(wx(x)), Z(wz(z))))); s.stroke(); } }
        s.globalCompositeOperation = 'destination-in'; s.fillStyle = '#000'; shape(s, 0); s.fill('nonzero');
      }
      yield;
      c.drawImage(st, 0, 0);
      yield;
      // the lantern's round court: rings of stones, warm from its light
      const k = W.core, kx = X(k.x), kz = Z(k.z); c.fillStyle = '#8a6f54'; c.beginPath(); c.arc(kx, kz, PX * .68, 0, 7); c.fill(); for (let j = 0; j < 3; j++) { const R0 = PX * (.24 + j * .15), n = 9 + j * 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + j * .3, d = PI / n * .86; c.fillStyle = ['#cdb78f', '#bda67e', '#d8c4a0'][floor(r() * 3)]; c.beginPath(); c.arc(kx, kz, R0 + PX * .065, a - d, a + d); c.arc(kx, kz, R0 - PX * .065, a + d, a - d, true); c.closePath(); c.fill(); } }
      // where the Gloom comes in, the stones have gone dark
      const walk = W.M.paths.map((p) => p[0]); for (const [x, z] of (W.M.fly || []).concat(walk)) { const bx = X(wx(x)), bz = Z(wz(z)), fly = !walk.some((q) => q[0] === x && q[1] === z); blot(c, bx, bz, PX * 1.35, fly ? 'rgba(92,18,72,.6)' : 'rgba(48,18,92,.85)'); blot(c, bx, bz, PX * .8, fly ? 'rgba(236,84,190,.4)' : 'rgba(120,62,214,.5)'); }
      // wet sand round the ponds, then a hole where the water is
      const line = (o) => { c.beginPath(); o.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.closePath(); };
      for (const o of ponds) { c.lineJoin = 'round'; for (const [q, f] of [[.62, 'rgba(120,96,58,.22)'], [.42, 'rgba(150,122,78,.45)'], [.24, '#b49a6c']]) { line(o); c.strokeStyle = f; c.lineWidth = M * q; c.stroke(); } c.globalCompositeOperation = 'destination-out'; line(o); c.fill(); c.globalCompositeOperation = 'source-over'; }
    }
    return tex(cv);
  }

  // the cliff: a wall of broken rock down into the sea, soil at the top, and turf hanging over the edge
  const PERIM = 2 * (IW + IH - 4 * RAD) + TAU * RAD;
  function rim(s, out) { // the point s metres round the island (from the front left, anticlockwise seen from above) and the way out from it
    s = ((s % PERIM) + PERIM) % PERIM; const a = IW - 2 * RAD, b = IH - 2 * RAD, q = PI / 2 * RAD, hx = IW / 2, hz = IH / 2, arc = (cx, cz, t0, d) => { const t = t0 + d / RAD; out[2] = cos(t); out[3] = sin(t); out[0] = cx + out[2] * RAD; out[1] = cz + out[3] * RAD; return out; };
    if (s < a) { out[0] = -hx + RAD + s; out[1] = hz; out[2] = 0; out[3] = 1; return out; } s -= a; if (s < q) return arc(hx - RAD, hz - RAD, PI / 2, -s); s -= q;
    if (s < b) { out[0] = hx; out[1] = hz - RAD - s; out[2] = 1; out[3] = 0; return out; } s -= b; if (s < q) return arc(hx - RAD, -hz + RAD, 0, -s); s -= q;
    if (s < a) { out[0] = hx - RAD - s; out[1] = -hz; out[2] = 0; out[3] = -1; return out; } s -= a; if (s < q) return arc(-hx + RAD, -hz + RAD, -PI / 2, -s); s -= q;
    if (s < b) { out[0] = -hx; out[1] = -hz + RAD + s; out[2] = -1; out[3] = 0; return out; } s -= b; return arc(-hx + RAD, hz - RAD, PI, -s);
  }
  function cliffs(r) {
    const N = K.low ? 84 : 170, rows = [[-.1, .02, '#6a4a30'], [-.42, .1, '#7a5637'], [-.8, -.02, '#8d6a48'], [-1.25, .22, '#9a8068'], [-1.75, .1, '#8b7f7c'], [-2.3, .34, '#97898a'], [-2.85, .3, '#7c7480'], [-3.35, .62, '#5f6270'], [-4.3, .8, '#4a5264']], p = [], q = [0, 0, 0, 0];
    for (let j = 0; j < rows.length; j++) { p.push([]); for (let i = 0; i < N; i++) { rim((i + (j % 2 ? .5 : 0) + (r() - .5) * .5) / N * PERIM, q); const d = rows[j][1] + (j ? (r() - .4) * .42 : 0), y = rows[j][0] + (j ? (r() - .5) * .26 : 0); p[j].push([q[0] + q[2] * d, y, q[1] + q[3] * d]); } }
    for (let j = 0; j < rows.length - 1; j++) for (const alt of [0, 1]) add(alt ? rows[j][2] : mix(rows[j][2], '#3a2a3e', .16), (g) => {
      for (let i = 0; i < N; i++) { const a = p[j][i], b = p[j][(i + 1) % N], c = p[j + 1][i], d = p[j + 1][(i + 1) % N], tri = (u, v, w) => { const m = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], n = [w[0] - u[0], w[1] - u[1], w[2] - u[2]], k = [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], l = hypot(...k) || 1; g.t(...[u, v, w].map((e) => g.v(e[0], e[1], e[2], k[0] / l, k[1] / l, k[2] / l))); };
        const T1 = j % 2 ? [[a, c, d], [a, d, b]] : [[a, c, b], [b, c, d]]; if ((i * 7 + j * 3) % 5 < 2 === !!alt) { tri(...T1[0]); } if ((i * 5 + j) % 3 === 0 === !!alt) { tri(...T1[1]); } }
    }, { r: .92, k: 0 });
    // turf over the edge
    const M = K.low ? 150 : 340; add('#4b8f3f', (g) => { const drop = []; for (let i = 0; i < M; i++) drop.push(.12 + pow(r(), 1.6) * .42); for (let i = 0; i <= M; i++) { rim(i / M * PERIM, q); const o = drop[i % M]; for (const [d, y, u, n] of [[-.62, .004, 1, 0], [.02, -.005, .9, .4], [.16, -.07, .5, .86], [.17, -.07 - o, .1, 1]]) g.v(q[0] + q[2] * d, y, q[1] + q[3] * d, q[2] * n, u, q[3] * n); } for (let i = 0; i < M; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 4; g.q(a, a + 1, b + 1, b); } }, { r: .95, k: 0 });
    // boulders in the surf
    for (let i = 0; i < 40; i++) { rim(r() * PERIM, q); const d = .35 + r() * .9, s = .3 + pow(r(), 2) * .85; lump(['#7c7480', '#8f8790', '#666a78'][i % 3], [q[0] + q[2] * d, SEA + s * .1, q[1] + q[3] * d], [s * 1.2, s * .85, s], i + 5, { r: .8, k: .3, y0: SEA }); }
  }

  // ================================================================ what grows
  const PINE = ['#358a57', '#2f8063', '#429a52'], LEAF = ['#52a743', '#6fb442', '#3f9a55', '#7db044'];
  function pine(x, z, s, u) {
    const H = 2.7 * s, W = 1.0 * s, tiers = K.low ? 3 : 4, n = K.low ? 10 : 13, c = PINE[floor(u * 30) % 3], a0 = u * 9; rod('#6b4a30', [x, 0, z], [x, H * .3, z], .15 * s, 6, WOOD, .11 * s);
    for (let i = 0; i < tiers; i++) { const t = i / tiers, y0 = H * lerp(.17, .68, t), y1 = min(H, y0 + H * lerp(.42, .32, t)), R = W * lerp(1, .42, t);
      add(mix(c, '#0f3a44', .16), (g) => { const top = g.v(x, y1, z, 0, 1, 0), at = (f, drop, k) => { for (let j = 0; j < n; j++) { const a = j / n * TAU + a0 + i, o = k ? (j % 2 ? (K.low ? .88 : .8) : 1.06) : 1; g.v(x + sin(a) * R * f * o, lerp(y1, y0, drop) + (k && j % 2 ? .1 * s : 0), z + cos(a) * R * f * o, 0, 1, 0); } }; at(.5, .5, 0); at(1, 1, 1); for (let j = 0; j < n; j++) { const a = 1 + j, b = 1 + (j + 1) % n; g.t(top, a, b); g.q(a, a + n, b + n, b); } g.soft(0); for (let j = 1; j < g.n; j++) { const e = j * 3; g.N[e + 1] += .55; const l = hypot(g.N[e], g.N[e + 1], g.N[e + 2]); g.N[e] /= l; g.N[e + 1] /= l; g.N[e + 2] /= l; } const m = g.n, inn = g.v(x, lerp(y1, y0, .72), z, 0, -1, 0); at(1, 1, 1); for (let j = 0; j < n; j++) { g.N[(m + 1 + j) * 3 + 1] = -1; g.t(inn, m + 1 + (j + 1) % n, m + 1 + j); } }, { r: .95, k: 0, top: mix(c, '#d6ea7c', .42), ya: y0, yb: y1 - .15 * s }); }
  }
  const puff = (hex, x, y, z, q, seed, top) => add(hex, (g) => {
    const geo = new THREE.IcosahedronGeometry(1, K.low ? 1 : 2), P = geo.attributes.position, map = {}; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), k = [X, Y, Z].map((v) => v.toFixed(3)).join(); let id = map[k]; if (id === undefined) { const d = 1 + .1 * sin(X * 5 + seed) * sin(Y * 6 + seed * 2) + .07 * sin(Z * 7 - seed); id = map[k] = g.v(x + X * d * q, y + Y * d * q * .86, z + Z * d * q, X, Y, Z); } g.I.push(id); if (i % 3 === 2) g.H.push(0); } geo.dispose(); g.soft(0);
  }, { r: .95, k: 0, top, ya: y - q * .5, yb: y + q * .8 });
  function oak(x, z, s, u) { const c = LEAF[floor(u * 40) % 4], d = mix(c, '#123d3e', .4), t = mix(c, '#fff08a', .22); pipe('#7a5636', [[x, 0, z], [x + .05 * s, .5 * s, z], [x - .03 * s, 1.1 * s, z]], (k) => lerp(.17, .1, k) * s, 7, 3, WOOD); const b = u * 20; for (const [a, R, y, q] of [[0, 0, 1.85, .72], [0, .5, 1.45, .55], [2.1, .52, 1.5, .52], [4.2, .5, 1.4, .56], [1, .22, 2.25, .48]]) puff(d, x + sin(a + b) * R * s, y * s, z + cos(a + b) * R * s, q * s, a * 3 + b, t); }
  function bush(x, z, s, u) { const c = LEAF[floor(u * 50) % 4], d = mix(c, '#123d3e', .42), t = mix(c, '#fff08a', .18); for (let i = 0; i < 3; i++) { const a = i * 2.1 + u * 9; puff(d, x + sin(a) * .32 * s, .3 * s, z + cos(a) * .32 * s, (.42 + (i % 2) * .1) * s, a, t); } if (u > .5) for (let i = 0; i < 7; i++) { const a = i * .9 + u * 5, y = .42 + (i % 3) * .1; ell(u > .75 ? '#ffd3e6' : '#fff1b8', [x + sin(a) * .5 * s, y * s, z + cos(a) * .5 * s], .06 * s, { r: .8, k: 0 }, 6, 4); } }
  function rocks(x, z, s, u) { const c = ['#8f8a97', '#9b9294', '#838696'][floor(u * 30) % 3]; lump(c, [x, .28 * s, z], [.74 * s, .56 * s, .64 * s], floor(u * 900) + 3, { r: .85, top: '#b5b1b8', ya: 0, yb: .9 * s }); lump(c, [x + .62 * s, .14 * s, z + .3 * s], [.36 * s, .3 * s, .34 * s], floor(u * 700) + 9, { r: .85 }); lump(c, [x - .5 * s, .1 * s, z + .4 * s], .24 * s, floor(u * 500) + 1, { r: .85 }); ell('#5f9447', [x - .1 * s, .66 * s, z - .04 * s], [.42 * s, .14 * s, .36 * s], { r: 1, k: 0 }, 10, 5); }
  const shroom = (x, z, s, hex) => { lathe('#f3e8d4', [[.05 * s, 0], [.04 * s, .14 * s], [.05 * s, .2 * s]], 6, { r: .8 }, x, 0, z); lathe(hex, [[.05 * s, .17 * s], [.15 * s, .18 * s], [.13 * s, .26 * s], [.07 * s, .32 * s], [0, .34 * s]], 9, { r: .4, k: 0 }, x, 0, z); };
  // blades of grass, reeds and flowers: thin and drawn from both sides
  const blade = (hex, x, z, h, w, a, lean, o) => add(hex, (g) => { const c = cos(a) * w, s = sin(a) * w, lx = sin(a) * lean * h, lz = -cos(a) * lean * h; g.v(x - c, 0, z - s, 0, 1, 0); g.v(x + c, 0, z + s, 0, 1, 0); g.v(x + c * .7 + lx * .4, h * .55, z + s * .7 + lz * .4, 0, 1, 0); g.v(x - c * .7 + lx * .4, h * .55, z - s * .7 + lz * .4, 0, 1, 0); g.v(x + lx, h, z + lz, 0, 1, 0); g.q(0, 1, 2, 3); g.t(3, 2, 4); g.q(3, 2, 1, 0); g.t(4, 2, 3); }, Object.assign({ r: .9, k: .45 }, o || {}));
  const tuft = (x, z, h, u, n) => { for (let i = 0; i < (n || 4); i++) { const a = u * 9 + i * 1.7; blade(['#7fbf4e', '#5da544', '#98cc5a'][i % 3], x + sin(a) * .07, z + cos(a) * .07, h * (.7 + (i * 37 % 10) / 22), .035, a, .35 + (i % 3) * .12, { an: [4, x + z, .05, 0, 0, 0], ph: 1 }); } };
  const flower = (x, z, h, u, hex) => { blade('#5da544', x, z, h, .018, u * 7, .1, { an: [4, x + z, .05, 0, 0, 0] }); ell(hex, [x, h, z], [.075, .045, .075], { r: .7, k: 0, an: [4, x + z, .05, 0, 0, 0] }, 6, 4); ell('#ffd24a', [x, h + .035, z], .03, { gl: .6, an: [4, x + z, .05, 0, 0, 0] }, 5, 4); };

  // ================================================================ things people built
  // a stone along the kerb, l long, turned to a
  const kerb = (x, z, a, l, r) => stand(x, 0, z, a, 1, () => { const h = .1 + r() * .07; box(['#b7a88f', '#c9bba0', '#a5977f', '#bcb2a4'][floor(r() * 4)], -l / 2 + .015, -.03, -.085, l / 2 - .015, h, .085, .035, { r: .88, k: .3 }); });
  function kerbs(R, r) {
    for (const key of R) { const [x, z] = key.split(',').map(Number), cx = wx(x), cz = wz(z);
      for (let e = 0; e < 4; e++) { // each open side, and the round corner after it
        const [ox, oz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][e], [px, pz] = [[1, 0], [0, -1], [-1, 0], [0, 1]][e]; if (has(R, x + ox, z + oz) || (x < 0 && ox < 0)) continue;   // o: out through this side, p: along it, anticlockwise
        const c1 = !has(R, x + px, z + pz), c0 = !has(R, x - px, z - pz), a0 = c0 ? -1 + CR : -1, a1 = c1 ? 1 - CR : 1, n = max(1, Math.round((a1 - a0) / .4)), l = (a1 - a0) / n; for (let i = 0; i < n; i++) { const t = a0 + (i + .5) * l; kerb(cx + ox * .93 + px * t, cz + oz * .93 + pz * t, Math.atan2(ox, oz), l, r); }
        if (c1 && !(x < 0 && px < 0)) for (let i = 0; i < 3; i++) { const f = (i + .5) / 3 * PI / 2, q = CR - .07, ax = cos(f) * ox + sin(f) * px, az = cos(f) * oz + sin(f) * pz; kerb(cx + (ox + px) * (1 - CR) + ax * q, cz + (oz + pz) * (1 - CR) + az * q, Math.atan2(ax, az), q * PI / 6 * 1.04, r); }
      } }
  }
  // a lamp on a crooked post, leaning over the road (dx, dz: which way the road is)
  function lamp(x, z, dx, dz) { stand(x, 0, z, Math.atan2(dx, dz), 1, () => { lathe('#8b8178', [[.14, 0], [.13, .1], [.08, .13]], 8, STONE); pipe('#4a3b52', [[0, .1, 0], [.01, .8, -.02], [0, 1.32, .02], [0, 1.5, .16], [0, 1.44, .34]], (t) => lerp(.05, .032, t), 6, 4, DARK); lathe('#3b2f45', [[.1, 1.06], [.115, 1.08], [.1, 1.1]], 8, DARK, 0, 0, .34); ell('#ffd58a', [0, 1.19, .34], [.09, .11, .09], GLOW, 8, 6); lathe('#3b2f45', [[.13, 1.28], [.1, 1.33], [.03, 1.42], [.02, 1.45]], 8, DARK, 0, 0, .34); }); }
  // a gate the Gloom come through: an old arch of cut stones round a slow whirl of dark. The moths' own gate (fly) has pink crystals
  function gate(fly) {
    const G1 = fly ? '#ff7ad9' : '#a873ff', G2 = fly ? '#e0489f' : '#8a54e6', G3 = fly ? '#ffb0ea' : '#c79bff';
    const r = rand_(8), c = ['#6f6788', '#7f7799', '#625a7b']; both((e) => { let y = 0; for (let i = 0; i < 4; i++) { const h = [.5, .42, .4, .36][i], w = i ? .3 : .38; box(c[floor(r() * 3)], e * 1.3 - w + (r() - .5) * .05, y, -w * .95, e * 1.3 + w + (r() - .5) * .05, y + h - .02, w * .95, .06, STONE); y += h; } });
    for (let i = 0; i < 9; i++) { const a = lerp(0, PI, (i + .5) / 9), mid = i === 4; tilt({ rz: a - PI / 2, y: 1.66 }, () => box(mid ? '#9087ab' : c[i % 3], -.24, 1.03, mid ? -.36 : -.28, .24, mid ? 1.72 : 1.55 + r() * .05, mid ? .36 : .28, .055, STONE)); }
    ell(G3, [0, 3.05, .34], [.15, .19, .08], GLOW, 10, 7); both((e) => { spike(G1, [e * 1.5, 0, .5], [e * 1.72, .85, .74], .15, { gl: .75 }); spike(G2, [e * 1.72, 0, .3], [e * 2.05, .5, .42], .11, { gl: .65 }); spike(G1, [e * 1.3, 0, .62], [e * 1.26, .42, .86], .09, { gl: .75 }); pipe('#3a2a4c', [[e * 1.8, 0, -.2], [e * 1.62, .9, .3], [e * 1.5, 1.7, .22], [e * 1.2, 2.5, .34], [e * .6, 3.0, .32]], (t) => lerp(.09, .025, t), 6, 4, { r: .8 }); ell(G3, [e * 1.3, .72, .31], [.07, .13, .03], GLOW, 7, 5); });
    lathe('#574f6e', [[1.95, 0], [1.9, .1], [1.75, .13, 1], [0, .13]], 18, STONE); parts_().slice(-1)[0].g.move(0, { sz: .42 });
  }
  const rand_ = (s) => S.rand(s), parts_ = () => K.kit.parts;
  const swirl = new THREE.ShaderMaterial({ uniforms: { t: time, tint: { value: new THREE.Color(1, 1, 1) } }, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; uniform vec3 tint; varying vec2 p;
    void main(){ vec2 q=p-vec2(0.,1.5); float r=length(q*vec2(1.,.8)),a=atan(q.y,q.x); float s=sin(a*3.+r*7.-t*2.2)*.5+.5,u=sin(a*5.-r*11.+t*1.4)*.5+.5; vec3 c=mix(vec3(.05,.015,.13),vec3(.34,.12,.68),s*smoothstep(.1,1.05,r)); c+=vec3(.62,.36,1.)*pow(s*u,3.)*smoothstep(.15,.9,r)*.8; c=mix(c,vec3(.02,.0,.06),smoothstep(.42,.0,r)); c+=vec3(.75,.5,1.)*smoothstep(.82,1.2,r)*.55; gl_FragColor=vec4(c*tint,.96); }` }), swirlFly = swirl.clone(); swirlFly.uniforms.t = time; swirlFly.uniforms.tint.value = new THREE.Color(1.9, .75, 1.05);
  const archGeo = (() => { const s = new THREE.Shape(); s.moveTo(-1.06, .06); s.lineTo(1.06, .06); s.lineTo(1.06, 1.66); s.absarc(0, 1.66, 1.06, 0, PI, false); s.lineTo(-1.06, .06); return new THREE.ShapeGeometry(s, 12); })();

  // the lantern: a stone foot with runes, an iron stem, and a glass house for the flame (its middle is at y = 2.55)
  L.lanternGeo = () => {
    S.hi = !K.low; return bake(collect(() => {
      lathe('#a8967a', [[1.12, 0], [1.14, .16], [1.08, .2, 1], [.98, .2, 1], [.98, .34], [.93, .38, 1], [.74, .38, 1], [.72, .56], [.66, .6, 1], [0, .6]], 8, STONE); around(8, (a, i) => { stand(0, 0, 0, a + PI / 8, 1, () => { box(i % 2 ? '#ffd98a' : '#ffc566', -.09, .245, .86, .09, .3, .925, .015, { gl: .8 }); if (i % 2 === 0) lathe('#97856a', [[.12, .2], [.13, .36], [.09, .42], [.05, .44]], 7, STONE, 0, 0, 1.0); }); });
      const ir = '#463a5c', go = '#e8b04a'; lathe(ir, [[.34, .6], [.36, .68], [.2, .76], [.13, .9], [.11, 1.2], [.17, 1.26], [.17, 1.32], [.11, 1.38], [.1, 1.7], [.2, 1.84], [.44, 1.96], [.56, 2.02, 1], [.6, 2.05], [.6, 2.12], [.55, 2.15, 1]], 14, DARK); lathe('#2a2036', [[.56, 2.13], [0, 2.14]], 14, { r: .9 }); hoop(go, .17, .03, 1.29, 14, METAL, .05); hoop(go, .6, .035, 2.085, 22, METAL, .04);
      around(4, (a) => pipe(ir, [[sin(a) * .3, .7, cos(a) * .3], [sin(a) * .5, 1.0, cos(a) * .5], [sin(a) * .34, 1.42, cos(a) * .34], [sin(a) * .2, 1.24, cos(a) * .2]], (t) => lerp(.045, .02, t), 6, 4, DARK), PI / 4);
      // an open cage, so the flame shows from above
      const rib = [[.52, 2.12], [.7, 2.42], [.72, 2.78], [.56, 3.16], [.27, 3.44], [.12, 3.52]]; around(8, (a, i) => pipe(i % 2 ? go : ir, rib.map(([r, y]) => [sin(a) * r, y, cos(a) * r]), i % 2 ? .026 : .042, 6, 3, i % 2 ? METAL : DARK), PI / 8);
      hoop(go, .735, .03, 2.62, 28, METAL, .045); around(8, (a) => ell(go, [sin(a) * .76, 2.62, cos(a) * .76], .055, METAL, 7, 5), PI / 8);
      lathe(ir, [[.17, 3.44], [.2, 3.47, 1], [.19, 3.53], [.11, 3.62], [.06, 3.68]], 12, DARK); hoop(go, .19, .025, 3.49, 16, METAL); ell(go, [0, 3.75, 0], .1, METAL, 10, 7); spike(go, [0, 3.8, 0], [0, 4.08, 0], .05, METAL);
    }));
  };
  const flameGeo = () => { S.hi = !K.low; const g = S.G(); S.turn(g, [[0, -.42], [.24, -.38], [.37, -.22], [.4, .0], [.31, .26], [.16, .54], [.05, .76], [0, .84]], 14); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); b.setIndex(g.I); return b; };

  // a rowing boat with a lamp in its bow, and a small sail
  function boat(sail) { const o = [[0, 1.1], [.3, .7], [.42, .1], [.38, -.6], [.28, -.95]], P = o.concat(o.slice().reverse().map(([x, z]) => [-x, z]).filter(([x]) => x)); add(sail ? '#c65a4a' : '#8f5f3a', (g) => { const n = P.length; for (const [k, y, u] of [[.72, -.12, -.3], [1, .22, .4], [.9, .24, 1], [.68, .0, .8]]) P.forEach(([x, z]) => g.v(x * k, y + (z > .8 ? .1 : 0), z * k, x, u, z * .4)); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const a = q * n + i, b = q * n + (i + 1) % n; g.q(a, b, b + n, a + n); } const c = g.v(0, 0, 0, 0, 1, 0); for (let i = 0; i < n; i++) g.t(c, 3 * n + i, 3 * n + (i + 1) % n); g.soft(0, .3); }, { r: .7, k: 0 }); for (const z of [-.4, .2]) box('#c89a62', -.36, .08, z - .08, .36, .13, z + .08, .02, WOOD); if (sail) { rod('#c89a62', [0, .05, .1], [0, 1.9, .1], .035, 6, WOOD); add('#fff1d8', (g) => { const A = g.v(0, 1.85, .08, 1, 0, 0), B = g.v(0, .4, .08, 1, 0, 0), C = g.v(.22, .45, -.85, 1, 0, 0), D = g.v(.12, 1.1, -.4, 1, .1, 0); g.t(A, D, B); g.t(B, D, C); g.t(A, B, D); g.t(B, C, D); }, { r: .9, k: 0 }); } else { both((e) => rod('#c89a62', [e * .34, .2, -.1], [e * 1.0, -.1, -.5], .025, 5, WOOD)); } rod('#4a3b52', [0, .2, .95], [0, .62, 1.0], .02, 5, DARK); ell('#ffd58a', [0, .56, 1.08], .075, GLOW, 7, 5); }

  // ================================================================ one map
  const flies = (() => { const n = 46, p = new Float32Array(n * 3), k = new Float32Array(n * 2), r = rng(5); for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * IW * .94; p[i * 3 + 1] = .5 + r() * 1.7; p[i * 3 + 2] = (r() - .5) * IH * .94; k[i * 2] = r() * 40; k[i * 2 + 1] = .6 + r() * .7; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: time, px: { value: 900 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 k; uniform float t,px; varying float a; void main(){ vec3 p=position+vec3(sin(t*.31*k.y+k.x)*1.6,sin(t*.5+k.x*2.)*.35,cos(t*.27*k.y+k.x*1.3)*1.6); a=pow(sin(t*k.y*1.3+k.x)*.5+.5,2.); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=.32*px/-v.z; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.93,.45)*(pow(max(0.,1.-d),3.)*1.3*a),1.); }' })); m.frustumCulled = false; m.renderOrder = 12; return m; })();
  const poolMat = new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const growMat = K.dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { move: 1 });
  let boats = [];
  // One map, made in small steps: a generator that stops between them, so the page can draw and answer meanwhile. Every random number
  // is drawn in one order, however it is run. build() runs it to the end.
  L.build = (W) => { const g = L.building(W); let q; do q = g.next(); while (!q.done); return q.value; };
  L.building = function* (W) {
    S.hi = !K.low; const g = new THREE.Group(), r = rng(W.mi * 977 + 3), R = roadCells(W), world = { g, W, portals: [], core: null }, shade = [], lights = [], low = K.low;
    const pondCells = W.deco.filter((d) => d.kind === 'pond').map((d) => [d.x, d.z]), ponds = pondCells.length ? outline(pondCells) : [], isPond = new Set(pondCells.map((c) => c.join()));
    const ends = W.M.paths.map((p) => p[0]).concat(W.M.fly || [], [W.M.core]);
    const solid = [], part = (fn) => { solid.push(...collect(fn)); };   // never stop inside a part: collect() borrows the kit's list
    part(() => cliffs(r)); yield; part(() => kerbs(R, r)); yield;
    {
      for (const d of W.deco) { part(() => { const x = wx(d.x), z = wz(d.z), u = r(); if (d.kind === 'tree') { const X = x + (u - .5) * .3, Z = z + (r() - .5) * .3, s = .86 + u * .26; (floor(u * 97) % 5 < 2 ? oak : pine)(X, Z, s, u); shade.push([X, Z, 1.25 * s, .55]); } else if (d.kind === 'rock') { rocks(x, z, .95 + u * .25, u); shade.push([x, z, 1.15, .5]); } }); yield; }
      // round the edge: trees at the back and sides, only low things along the front, where they would hide the board
      const N = low ? 38 : 60; for (let i = 0; i < N; i++) { if (i % 4 === 3) yield; part(() => {
        const side = i % 4, f = r(), u = r(), v = r(); let gx, gz; if (side === 0) { gx = -.8 + f * (GW + .6); gz = -1; } else if (side === 1) { gx = -.8 + f * (GW + .6); gz = GH + .12; } else if (side === 2) { gx = -1.08; gz = -.6 + f * GH; } else { gx = GW + .1; gz = -.6 + f * GH; }
        const x = wx(gx) + (u - .5) * .4, z = wz(gz) + (v - .5) * .4; if (ends.some(([a, b]) => abs(a - gx) < 1.9 && abs(b - gz) < 1.9)) return; if (shade.some(([a, b, q]) => hypot(a - x, b - z) < q * .5 + .55)) return;
        const s = .62 + r() * .4, w = side === 1 ? .45 + u * .55 : u; if (w < .34) { pine(x, z, s, v); shade.push([x, z, 1.1 * s, .5]); } else if (w < .52) { oak(x, z, s * .9, v); shade.push([x, z, 1.2 * s, .5]); } else if (w < .8) { bush(x, z, .8 + s * .45, v); shade.push([x, z, .95, .45]); } else { rocks(x, z, .5 + s * .35, v); shade.push([x, z, .8, .45]); }
      }); }
      yield;
      part(() => { for (let i = 0; i < (low ? 8 : 22); i++) { const s = shade[floor(r() * shade.length)], a = r() * TAU, q = s[2] * .72; shroom(s[0] + sin(a) * q, s[1] + cos(a) * q, .8 + r() * .5, ['#e2574c', '#f0a04b', '#c77be0'][i % 3]); } });
      yield;
      // lamps along the road
      part(() => {
      let k = 0; for (const [x, z] of W.cells) { if ((k++) % 5 !== 2) continue; let o = null; for (const [ox, oz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const a = x + ox, b = z + oz; if (a < 0 || a >= GW || b < 0 || b >= GH || !has(R, a, b)) { o = [ox, oz]; break; } } if (!o) continue; const X = wx(x) + o[0] * .84, Z = wz(z) + o[1] * .84; lamp(X, Z, -o[0], -o[1]); lights.push([X - o[0] * .34, Z - o[1] * .34, 2.2, '#ff9436', .22]); }
      });
      yield;
      part(() => {
      // ponds: banks, a dark bed, stones and lily pads
      for (const o of ponds) { const A = inset(o, .12), B = inset(o, .38), n = o.length; add('#7d6a4a', (q) => { [[inset(o, -.05), .006], [A, -.2], [B, -.52]].forEach(([l, y], e) => l.forEach(([x, z], i) => { const m = o[(i + 1) % n], h = o[(i + n - 1) % n], d = hypot(m[0] - h[0], m[1] - h[1]) || 1; q.v(x, y, z, -(m[1] - h[1]) / d * .7, .7, (m[0] - h[0]) / d * .7); })); for (let e = 0; e < 2; e++) for (let i = 0; i < n; i++) { const a = e * n + i, b = e * n + (i + 1) % n; q.q(a, a + n, b + n, b); q.q(b, b + n, a + n, a); } }, { r: .9, k: 0 });
        let a = 0; o.forEach(([x, z], i) => { const m = o[(i + 1) % n]; a += hypot(m[0] - x, m[1] - z); if (a > .42) { a = 0; const s = .1 + pow(r(), 1.5) * .16; lump(['#9a948f', '#b3aa9c', '#857f86'][floor(r() * 3)], [x, .02, z], [s * 1.25, s * .8, s], floor(r() * 99) + 2, { r: .8, k: .2 }); } }); }
      for (const [x, z] of pondCells) for (let i = 0; i < 2; i++) { const X = wx(x) + (r() - .5) * 1.1, Z = wz(z) + (r() - .5) * 1.1, s = .17 + r() * .1, a0 = r() * TAU; add(i ? '#4f9f4e' : '#3f8f55', (q) => { const c = q.v(X, -.07, Z, 0, 1, 0); for (let e = 0; e <= 10; e++) { const a = a0 + e / 10 * (TAU - .7); q.v(X + sin(a) * s, -.075, Z + cos(a) * s, 0, 1, 0); } for (let e = 1; e <= 10; e++) q.t(c, e, e + 1); }, { r: .5, k: 0 }); if (!i && r() < .7) { around(6, (a) => ell('#ffc4dc', [X + sin(a) * .07, -.02, Z + cos(a) * .07], [.045, .05, .045], { r: .7, k: 0 }, 6, 4)); ell('#ffe07a', [X, 0, Z], .035, { gl: .6 }, 6, 4); } }
      });
      yield;
      // out at sea: broken stacks with a tree or two
      part(() => {
      for (const [x, z, s] of [[-29, -11, 1.5], [-27.6, -12.6, .9], [28.5, -14.6, 1.7], [30.5, -12.4, .9], [28.6, 11.6, 1.2], [-28.4, 12.4, 1.05], [9.5, -20.5, 1.3], [-11, -21.5, 1.1]]) { const u = r(); lump('#6d6a7a', [x, SEA - .1, z], [s * 1.5, s * 1.1, s * 1.3], floor(u * 99) + 1, { r: .85, y0: SEA, k: .4, top: '#a19a9e', ya: SEA, yb: SEA + s }); lump('#78747f', [x + s * 1.25, SEA - .1, z + s * .5], [s * .7, s * .5, s * .7], floor(u * 77) + 1, { r: .85, y0: SEA, k: .4 }); ell('#55934a', [x, SEA + s * .82, z], [s * 1.0, s * .26, s * .85], { r: 1, k: 0 }, 12, 6); if (s > 1) { const l = collect(() => pine(0, 0, s * .52, u)); for (const p of l) { p.g.move(0, { x: x - s * .2, y: SEA + s * .95, z }); if (p.o.top) p.o = Object.assign({}, p.o, { ya: p.o.ya + SEA + s * .95, yb: p.o.yb + SEA + s * .95 }); } parts_().push(...l); } }
      });
    }
    yield;
    const mesh = new THREE.Mesh(bake(solid, { y0: 0 }), K.mat.solid); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
    yield;
    // grass along the edges of the tiles, reeds at the water, flowers
    const grow = [], sprout = (fn) => { grow.push(...collect(fn)); };
    {
      const free = (x, z) => x < 0 || z < 0 || x >= GW || z >= GH ? !has(R, x, z) : W.grid[z * GW + x] === 0, n = low ? 110 : 430; for (let a = 0; a < n; a += 40) { sprout(() => { for (let i = a; i < min(n, a + 40); i++) { const x = floor(r() * (GW + 1)), z = floor(r() * (GH + 1)), u = r(), v = r(); if (!free(x, z) || !free(x - (u < .5 ? 1 : 0), z - (u < .5 ? 0 : 1))) continue; const X = wx(x) + (u < .5 ? -1 : (v - .5) * 1.8) + (r() - .5) * .16, Z = wz(z) + (u < .5 ? (v - .5) * 1.8 : -1) + (r() - .5) * .16; if (i % 5 === 0) flower(X, Z, .2 + v * .16, u, ['#fff6e0', '#ffb3cf', '#ffd76a', '#c3b2ff'][i % 4]); else tuft(X, Z, .22 + v * .2, u, low ? 3 : 4); } }); yield; }
      sprout(() => { for (const o of ponds) o.forEach(([x, z], i) => { if (r() < (low ? .08 : .2)) for (let e = 0; e < 3; e++) { const X = x + (r() - .5) * .24, Z = z + (r() - .5) * .24, h = .55 + r() * .5; blade('#6fae4a', X, Z, h, .03, r() * 6, .2, { an: [4, X, .05, 0, 0, 0] }); if (e === 0) { blade('#5b9440', X, Z, h * 1.1, .012, 0, .02, { an: [4, X, .05, 0, 0, 0] }); ell('#7a4b2a', [X, h * 1.08, Z], [.035, .11, .035], { r: .9, k: 0, an: [4, X, .05, 0, 0, 0] }, 6, 4); } } }); });
    }
    yield;
    if (grow.length) { const b = bake(grow, { move: 1 }), n = b.attributes.position.count; b.setAttribute('ph', new THREE.BufferAttribute(new Float32Array(n), 1)); const m = new THREE.Mesh(b, growMat); m.receiveShadow = !low; g.add(m); }
    yield;
    // the board
    const board = new THREE.Mesh(new THREE.PlaneGeometry(IW, IH), low ? new THREE.MeshLambertMaterial({ alphaTest: .5 }) : new THREE.MeshStandardMaterial({ roughness: .94, alphaTest: .5 })); board.material.map = yield* boardTexture(W, R, ponds, shade); board.rotation.x = -PI / 2; board.position.y = .01; board.receiveShadow = true; g.add(board);
    for (const o of ponds) { const s = new THREE.Shape(inset(o, .02).map(([x, z]) => new THREE.Vector2(x, -z))), m = new THREE.Mesh(new THREE.ShapeGeometry(s), pondMat), bed = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: lin3('#17434a') })); m.rotation.x = bed.rotation.x = -PI / 2; m.position.y = -.1; bed.position.y = -.5; g.add(bed, m); }
    yield;
    // gates
    const seen = new Set(), gates = W.M.paths.map((wp) => [wp[0], wp[1]]).concat((W.M.fly || []).map((f) => [f, W.M.core])); const made = {}, walk = new Set(W.M.paths.map((p) => p[0].join())); for (const [a, b] of gates) {
      const key = a.join(); if (seen.has(key)) continue; seen.add(key); const x = wx(a[0]), z = wz(a[1]), dl = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / dl, dz = (b[1] - a[1]) / dl, p = new THREE.Group(); p.position.set(x - dx * .4, 0, z - dz * .4); p.rotation.y = Math.atan2(dx, dz); const fly = !walk.has(key), st = new THREE.Mesh(made[fly] || (made[fly] = bake(collect(() => gate(fly)))), K.mat.solid); st.castShadow = st.receiveShadow = true; const sw = new THREE.Mesh(archGeo, fly ? swirlFly : swirl); sw.renderOrder = 2; p.add(st, sw); g.add(p); world.portals.push({ g: p, x, z, fly }); lights.push([x + dx * .9, z + dz * .9, 3.2, fly ? '#ff3cb4' : '#7a3cff', fly ? .32 : .5]);
    }
    yield;
    // the lantern
    const c = W.core, cg = new THREE.Group(); cg.position.set(c.x, 0, c.z); const body = new THREE.Mesh(L.lanternGeo(), K.mat.solid); body.castShadow = body.receiveShadow = true; cg.add(body);
    const flame = new THREE.Mesh(flameGeo(), new THREE.MeshBasicMaterial({ color: lin3('#ffb03c'), toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), heart = new THREE.Mesh(flame.geometry, new THREE.MeshBasicMaterial({ color: lin3('#fff6d8'), toneMapped: false })); heart.scale.set(.58, .62, .58); heart.position.y = -.09; flame.add(heart); flame.position.y = 2.52; cg.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: lin3('#ff9d3a'), transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.set(5, 5, 1); halo.position.y = 2.55; cg.add(halo); const pl = new THREE.PointLight(lin3('#ffa347'), 1.6, 16, 1.6); pl.position.y = 2.6; cg.add(pl); g.add(cg); world.core = { g: cg, flame, halo, pl, hit: 0, body, geo0: body.geometry }; lights.push([c.x, c.z, 6.0, '#ff7a1c', .17]);
    yield;
    // light lying on the ground, one mesh
    { const n = lights.length, P = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 12), I = []; lights.forEach(([x, z, q, hex, k], i) => { const l = lin(hex); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], e) => { P.set([x + a * q, .028 + i * .0004, z + b * q], (i * 4 + e) * 3); U.set([a / 2 + .5, b / 2 + .5], (i * 4 + e) * 2); C.set(l.map((v) => v * k), (i * 4 + e) * 3); }); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('uv', new THREE.BufferAttribute(U, 2)); b.setAttribute('color', new THREE.BufferAttribute(C, 3)); b.setIndex(I); const m = new THREE.Mesh(b, poolMat); m.renderOrder = 1; g.add(m); world.pools = m; }
    // boats, and fireflies on a good computer
    boats = [[-15.5, 17.4, 1.9, 0], [23.5, -19.4, -1.1, 1]].map(([x, z, a, s]) => { const m = new THREE.Mesh(bake(collect(() => boat(s)), { y0: -9 }), K.mat.solid); m.position.set(x, SEA + .1, z); m.rotation.y = a; m.scale.setScalar(s ? 1.5 : 1.25); m.castShadow = true; m.userData.a = a; g.add(m); return m; }); if (!low) g.add(flies);
    return world;
  };
  const lin3 = (h) => new THREE.Color(h).convertSRGBToLinear();
  L.free = (world) => { world.g.remove(flies); world.core.geo0.dispose(); world.g.traverse((o) => { if (o.geometry && o.geometry !== archGeo) o.geometry.dispose(); for (const m of [].concat(o.material || [])) if (m && m !== K.mat.solid && m !== swirl && m !== swirlFly && m !== pondMat && m !== growMat && m !== poolMat) { if (m.map && m.map !== soft) m.map.dispose(); m.dispose(); } }); };
  L.px = (v) => { flies.material.uniforms.px.value = v; };
  L.frame = (t) => { time.value = t; growMat.userData.t = t; boats.forEach((b, i) => { b.position.y = SEA + .1 + sin(t * 1.1 + i * 2) * .06; b.rotation.set(sin(t * .9 + i) * .05, b.userData.a + sin(t * .2 + i) * .12, sin(t * 1.3 + i * 3) * .06); }); };
  L.soft = soft; return L;
};
