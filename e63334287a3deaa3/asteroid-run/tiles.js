/*
 * Asteroid Run's tiles, as solid shapes: plain ones with a face for each zone, broken slabs, ice, belts, ramps, goo, speed strips,
 * lamps and Spool's woven bridges.
 *
 *   const TILES = window.AsteroidTiles(THREE, S, { AR, scene })     S: the shape tools, ../chromaflage/shapes.js
 *   TILES.begin(), TILES.put(type, matrix, colour, o), TILES.end()  the tiles in view (index.html: rebuildTiles)
 *   TILES.fallers, TILES.bridges                                    the same three calls for tiles that are dropping, and the bridges
 *   TILES.style(theme)                                              which face a zone's plain tiles have
 *   TILES.plain = true                                              Fast graphics: no shine
 *   TILES.U                                                         what the material needs each frame: uT the time, uD how far the
 *                                                                   runner is, uFog and uFogR the fog, uSpark where the runner's spark is
 *
 * STYLE  Mood: bright, clean, weightless. Palette: one colour to a zone (THEMES), one colour to a kind of special tile (TCOL),
 *        near-black space behind. Shapes: thick bevelled slabs with broken rock underneath.
 *        Light: none in the scene. Every tile works out its own light in its OWN frame (up is the way it faces), so a wall
 *        looks exactly the same once it turns into the floor. That rule, and the plain dark holes, are what make it readable
 *        at speed: keep the top of a tile close to its plain colour (relief is worth about a tenth), and keep space dark.
 *
 * LOOKS ONLY. A tile is 1 m by 1.5 m with its face at height 0 whatever it is made of; what it does is in index.html (T).
 * All kinds of tile share one material (one program), so nothing is compiled in the middle of a run. Rows close by use the
 * full shapes (NEAR), rows further off one plain slab with the same face drawn on it (`far`).
 */
window.AsteroidTiles = function (THREE, S, E) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, floor, hypot, round } = Math, { rbox, slab, lying, rand } = S;
  const { AR, scene } = E, T = AR.T;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

  // ================================================================ the faces drawn on the tiles
  // One picture holds a face for each zone. Each is painted as heights (grey 128 is level), which are turned into light and shade
  // here once; a second drawing marks what glows. r: light and shade (.5 = none), g: glow, b: how shiny.
  const CW = 256, CH = 384, COLS = 4, ROWS = 4, STYLE = { launch: 0, roll: 1, frost: 2, rubble: 3, junction: 4, gauntlet: 5, drift: 6, burn: 7, spring: 8, hush: 9, comet: 10, core: 11, endless: 0, crack: 12, goo: 13 };
  const sheet = document.createElement('canvas'); sheet.width = CW * COLS; sheet.height = CH * ROWS;
  const sg = sheet.getContext('2d'); sg.fillStyle = 'rgb(128,0,90)'; sg.fillRect(0, 0, sheet.width, sheet.height);
  const tex = new THREE.CanvasTexture(sheet); tex.anisotropy = 4; tex.flipY = true;
  const grey = (v) => 'rgb(' + v + ',' + v + ',' + v + ')', drawn = {};
  const path = (g, p, shut) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (shut) g.closePath(); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const disc = (g, x, y, r, v) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = grey(v); g.fill(); };
  const bolt = (g, x, y, r) => { disc(g, x, y, r + 4, 104); disc(g, x, y, r, 176); g.save(); g.translate(x, y); g.rotate(x * 7 + y); g.fillStyle = grey(120); g.fillRect(-r * .7, -1.5, r * 1.4, 3); g.restore(); };
  const line = (g, p, w, v) => { path(g, p); g.lineWidth = w; g.strokeStyle = grey(v); g.stroke(); };
  // h: the heights, a: flat tone (128 none), o: the glow
  const FACES = {
    launch(h) { rr(h, 26, 28, 204, 328, 22); h.fillStyle = grey(156); h.fill(); h.lineWidth = 7; h.strokeStyle = grey(98); h.stroke(); for (const x of [48, 208]) for (const y of [52, 332]) bolt(h, x, y, 9); for (let i = 0; i < 3; i++) { rr(h, 92, 296 - i * 17, 72, 8, 4); h.fillStyle = grey(96); h.fill(); } },
    roll(h) { for (const x of [60, 196]) { rr(h, x - 17, 18, 34, 348, 17); h.fillStyle = grey(170); h.fill(); } h.lineWidth = 12; h.beginPath(); h.arc(128, 192, 40, 0, 7); h.strokeStyle = grey(176); h.stroke(); disc(h, 128, 192, 26, 104); disc(h, 128, 192, 12, 150); },
    frost(h, a, o, R) { for (let i = 0; i < 70; i++) { const x = R() * CW, y = R() * CH, r = 14 + R() * 34, k = h.createRadialGradient(x, y, 0, x, y, r), v = 128 + (R() < .5 ? -1 : 1) * 16; k.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',.7)'); k.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); h.fillStyle = k; h.fillRect(x - r, y - r, r * 2, r * 2); }
      // snow lying along the edges
      for (let i = 0; i < 90; i++) { const e = i % 4, t = R(), d = R() * R() * 34, x = e < 2 ? (e ? CW - d : d) : t * CW, y = e < 2 ? t * CH : (e === 2 ? d : CH - d), r = 9 + R() * 13; disc(h, x, y, r, 146); a.beginPath(); a.arc(x, y, r, 0, 7); a.fillStyle = 'rgba(170,170,170,.4)'; a.fill(); }
      for (let i = 0; i < 5; i++) { let x = 40 + R() * 170, y = 40 + R() * 300; const p = [[x, y]], d = R() * 6; for (let k = 0; k < 4; k++) { x += cos(d + (R() - .5)) * 26; y += sin(d + (R() - .5)) * 26; p.push([x, y]); } line(h, p, 2.5, 100); } },
    rubble(h, a, o, R) { rr(h, 12, 12, 232, 360, 26); h.fillStyle = grey(150); h.fill(); for (let i = 0; i < 46; i++) { const x = 22 + R() * 212, y = 22 + R() * 340, r = 3 + R() * R() * 17; h.beginPath(); h.ellipse(x, y, r, r * (.55 + R() * .4), R() * 3, 0, 7); h.fillStyle = grey(round(112 - R() * 14)); h.fill(); } for (let i = 0; i < 18; i++) { const x = R() * CW, y = R() * CH, s = 26 + R() * 46; a.beginPath(); a.ellipse(x, y, s, s * .7, R() * 3, 0, 7); a.fillStyle = 'rgba(' + (R() < .5 ? '104,104,104' : '150,150,150') + ',.35)'; a.fill(); } },
    junction(h, a) { path(h, [[20, 20], [236, 20], [236, 180], [20, 356]], 1); h.fillStyle = grey(160); h.fill(); path(h, [[20, 364], [236, 364], [236, 204]], 1); h.fillStyle = grey(160); h.fill(); path(a, [[20, 20], [236, 20], [236, 180], [20, 356]], 1); a.fillStyle = grey(142); a.fill(); path(h, [[128, 138], [170, 192], [128, 246], [86, 192]], 1); h.fillStyle = grey(196); h.fill(); path(a, [[128, 138], [170, 192], [128, 246], [86, 192]], 1); a.fillStyle = grey(172); a.fill(); },
    gauntlet(h) { rr(h, 46, 46, 164, 292, 10); h.fillStyle = grey(100); h.fill(); for (const s of [[[56, 56], [200, 328]], [[200, 56], [56, 328]]]) line(h, s, 26, 164); disc(h, 128, 192, 27, 176); bolt(h, 128, 192, 11); for (let i = 0; i < 5; i++) for (const x of [24, 232]) bolt(h, x, 30 + i * 81, 8); for (const x of [94, 162]) for (const y of [24, 360]) bolt(h, x, y, 8); },
    drift(h) { rr(h, 16, 16, 224, 352, 8); h.fillStyle = grey(120); h.fill(); h.lineCap = 'round'; for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { const x = 38 + c * 36, y = 36 + r * 39, d = (r + c) & 1 ? 1 : -1; line(h, [[x - 9, y - 9 * d], [x + 9, y + 9 * d]], 9, 184); } h.lineCap = 'butt'; },
    burn(h, a, o, R) { o.fillStyle = 'rgb(150,150,150)'; o.fillRect(6, 6, CW - 12, CH - 12); for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const x = 6 + c * 122 + (r & 1 ? 61 : 0), y = 6 + r * 93; rr(h, x + 5, y + 5, 112, 83, 12); h.fillStyle = grey(168); h.fill(); rr(o, x + 4, y + 4, 114, 85, 12); o.fillStyle = '#000'; o.fill(); const k = a.createRadialGradient(x + 61, y + 46, 20, x + 61, y + 46, 74), v = 118 + R() * 14; k.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',.9)'); k.addColorStop(1, 'rgba(92,92,92,.9)'); rr(a, x + 5, y + 5, 112, 83, 12); a.fillStyle = k; a.fill(); } },
    spring(h, a) { for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const x = 41 + c * 58, y = 42 + r * 60; disc(h, x, y, 22, 150); disc(h, x, y, 17, 176); a.beginPath(); a.arc(x, y, 21, 0, 7); a.fillStyle = grey(146); a.fill(); } },
    hush(h, a, o, R) { rr(h, 18, 18, 220, 348, 40); h.fillStyle = grey(142); h.fill(); h.lineWidth = 4; h.strokeStyle = grey(108); h.beginPath(); h.arc(128, 192, 84, 0, 7); h.stroke(); h.beginPath(); h.arc(128, 192, 54, 0, 7); h.stroke(); const p = [[74, 66], [122, 112], [178, 96], [160, 178], [98, 226], [142, 288], [192, 322]]; line(h, p, 3, 108); for (const [i, q] of p.entries()) { o.beginPath(); o.arc(q[0], q[1], i % 3 ? 5.5 : 8.5, 0, 7); o.fillStyle = '#fff'; o.fill(); } },
    comet(h, a) { const c = [118, 178], e = [[8, 8], [140, 8], [248, 8], [248, 150], [248, 376], [150, 376], [8, 376], [8, 214]], v = [156, 142, 119, 109, 116, 130, 146, 160]; e.forEach((q, i) => { path(a, [c, q, e[(i + 1) % 8]], 1); a.fillStyle = grey(v[i]); a.fill(); }); h.lineWidth = 3; e.forEach((q) => line(h, [c, q], 3, 160)); },
    core(h, a, o) { rr(h, 20, 20, 216, 344, 14); h.fillStyle = grey(150); h.fill(); const L = [[[52, 20], [52, 110], [92, 150], [92, 240], [52, 280], [52, 364]], [[204, 20], [204, 84], [160, 128], [160, 196]], [[204, 364], [204, 236], [160, 196]], [[128, 20], [128, 70]], [[128, 364], [128, 300]]]; for (const p of L) { line(h, p, 13, 100); path(o, p); o.lineWidth = 5; o.strokeStyle = '#fff'; o.stroke(); } for (const q of [[160, 196], [128, 76], [128, 294], [92, 195]]) { disc(h, q[0], q[1], 17, 100); disc(h, q[0], q[1], 11, 168); o.beginPath(); o.arc(q[0], q[1], 7, 0, 7); o.fillStyle = '#fff'; o.fill(); } },
    // (seen only from far off, in place of the real broken slab and the real puddle)
    crack(h, a) { a.lineWidth = 11; a.lineCap = 'round'; a.strokeStyle = grey(30); for (const p of CRACKS) { path(a, p.map((q) => [(q[0] + .5) * CW, (q[1] / 1.5 + .5) * CH])); a.stroke(); } },
    goo(h, a, o, R) { for (let i = 0; i < 16; i++) { a.beginPath(); a.arc(24 + R() * 208, 24 + R() * 336, 12 + R() * 20, 0, 7); a.fillStyle = grey(R() < .6 ? 186 : 96); a.fill(); } }
  };
  // the cracks in a cracked tile, and the five pieces they make (x, z)
  const cA = [-.1, .1], cB = [.13, -.2], cD = [.12, .2], cN = [.06, -.75], cW = [-.5, -.12], cE = [.5, .06], cS = [-.14, .75];
  const CRACKS = [[cN, cB, cE], [cB, cA, cW], [cA, cS], [cA, cD, cB]];
  const SHARDS = [[[-.5, -.75], cN, cB, cA, cW], [cN, [.5, -.75], cE, cB], [cB, cE, [.5, .75], cS, cA, cD], [cA, cS, [-.5, .75], cW], [cA, cB, cD]];
  function face(style) {
    if (drawn[style]) return; drawn[style] = 1;
    const name = Object.keys(STYLE).find((k) => STYLE[k] === style), R = rand(style * 97 + 5), mk = (v) => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'); g.fillStyle = grey(v); g.fillRect(0, 0, CW, CH); return g; };
    const h = mk(128), a = mk(128), o = mk(0); if (!FACES[name]) return; FACES[name](h, a, o, R);
    const H = h.getImageData(0, 0, CW, CH).data, A = a.getImageData(0, 0, CW, CH).data, O = o.getImageData(0, 0, CW, CH).data, out = sg.createImageData(CW, CH), D = out.data;
    const at = (x, y) => H[(clamp(y, 0, CH - 1) * CW + clamp(x, 0, CW - 1)) * 4];
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      // light from the near left: a slope that faces it is brighter. Two widths of slope, so bevels are soft and edges are crisp.
      const i = (y * CW + x) * 4, s = (at(x + 1, y) - at(x - 1, y)) * .8 - (at(x, y + 1) - at(x, y - 1)) + ((at(x + 3, y) - at(x - 3, y)) * .8 - (at(x, y + 3) - at(x, y - 3))) * .6;
      D[i] = clamp(A[i] + clamp(s * .42, -62, 62) + (at(x, y) - 128) * .12, 0, 255); D[i + 1] = O[i]; D[i + 2] = clamp(90 + (at(x, y) - 128) * .9, 0, 255); D[i + 3] = 255;
    }
    sg.putImageData(out, (style % COLS) * CW, floor(style / COLS) * CH); tex.needsUpdate = true;
  }

  // ================================================================ the one tile material
  // tone: a part's own colour (a), or how light the tile's colour is on it (when k.x is 1). k: painted the tile's colour (0..1), gloss,
  // glow, 1 where the tile's face is drawn. sh: a piece that moves by itself (its middle x, z, which one, and 1 a shard, 2 a bubble).
  // info (each tile): 1 in the dark, kind of face * 20 + which, open sides (bits) or how long it has been falling, a random number.
  const M_ZONE = 0, M_BELT = 1, M_SIDE = 2, M_SPEED = 3, M_ICE = 4, M_GOO = 5, M_LAMP = 6, M_CRACK = 7, M_WEAVE = 8, M_RAMP = 9;
  const VERT = `
    attribute vec3 tone; attribute vec4 k; attribute vec4 sh; attribute vec4 info;
    uniform float uT;
    varying vec3 vC,vI3,vN,vL,vV,vW; varying vec4 vK,vI,vO; varying float vF;
    void main(){
      vec3 p=position,n=normal;
      float seed=info.w; vI=info; vO=vec4(0.);
      if(sh.w>.5&&sh.w<1.5){
        // a broken slab: once it goes, each piece drops and turns on its own
        float a=info.z; vec3 c=vec3(sh.x,-.1,sh.y); float id=sh.z;
        if(a<0.){ p.y+=a*(.5+.5*sin(uT*90.+id*2.1)); }
        else if(a>0.){ float t=max(0.,a-id*.035),s=t*(2.2+id*.7)*(mod(id,2.)<.5?1.:-1.); vec3 q=p-c; float C=cos(s),Z=sin(s);
          q=vec3(q.x*mix(1.,C,.5)-q.y*Z*.5,q.y*C-q.z*Z,q.y*Z+q.z*C); n=vec3(n.x,n.y*C-n.z*Z,n.y*Z+n.z*C);
          p=c*vec3(1.+t*.5,1.,1.+t*.4)+q; p.y-=5.*t*t+t; }
      } else {
        if(sh.w>1.5){ float s=fract(uT*.45+sh.z*.27+seed); vec3 c=vec3(sh.x,0.,sh.y); p=c+(p-c)*(s<.86?sin(s/.86*1.5708):0.); }
        float m=info.z; vO=vec4(mod(m,2.),mod(floor(m/2.),2.),mod(floor(m/4.),2.),mod(floor(m/8.),2.));
        vI.z=mod(floor(m/16.),2.)-2.*mod(floor(m/32.),2.);   // 1: a corner of the tunnel on its left, -2: on its right, -1: both
      }
      vL=p; vC=tone; vK=k; vN=n;
      #ifdef USE_INSTANCING_COLOR
      vI3=instanceColor;
      #else
      vI3=vec3(1.);
      #endif
      vec4 w=modelMatrix*(instanceMatrix*vec4(p,1.)); vW=w.xyz;
      vec3 v=cameraPosition-vW; vV=vec3(dot(v,instanceMatrix[0].xyz),dot(v,instanceMatrix[1].xyz),dot(v,instanceMatrix[2].xyz));
      vec4 q=viewMatrix*w; vF=-q.z; gl_Position=projectionMatrix*q;
    }`;
  const FRAG = `
    uniform sampler2D uTex; uniform float uT,uD,uA; uniform vec3 uFog,uSpark; uniform vec2 uFogR; uniform float uSparkK;
    varying vec3 vC,vI3,vN,vL,vV,vW; varying vec4 vK,vI,vO; varying float vF;
    float bump(float d,float w){ float a=fwidth(d)+.0005; return clamp((w-d)/a+.5,0.,1.)*min(1.,2.*w/a); }
    // arrow heads one after another: p along, q across
    float chev(float p,float q,float w){ float s=p-abs(q)*.95,a=fwidth(s)*1.6,f=abs(fract(s)-.5); return mix(smoothstep(w+a,w-a,f),w*2.,clamp(a*1.4-.2,0.,1.)); }
    void main(){
      vec3 n=normalize(vN),V=normalize(vV);
      float mode=floor(vI.y/20.+.01),sty=vI.y-mode*20.;
      // the light belongs to the tile: from above, a little behind and to the left
      float d=max(0.,dot(n,vec3(-.342,.855,.391))),sh=.4+.7*d;
      float dep=clamp(-(vL.y+.02)/.4,0.,1.); sh*=1.-.62*dep;
      vec3 t=vI3*vC,c=mix(vC,t,vK.x); float gloss=vK.y,glow=vK.z,lift=max(vI3.r,max(vI3.g,vI3.b));
      vec3 add=vec3(0.); float shine=1.;
      if(vK.w>.5){
        vec2 q=vL.xz; float ex=.5-abs(q.x),ez=.75-abs(q.y),flat_=1.-min(1.,fwidth(q.x)*7.);
        if(vK.w<1.5){
          if(mode<.5||(mode>6.5&&mode<7.5&&sh>0.)){
            // a plain tile: its zone's own face, turned round for some of them
            float cell=mode<.5?sty:12.; vec2 u=vec2(q.x+.5,.5-q.y/1.5); if(vI.w>.5)u=1.-u; if(fract(vI.w*7.)>.5&&cell!=0.)u.x=1.-u.x;
            u=u*vec2(.976,.984)+vec2(.012,.008);
            vec3 m=texture2D(uTex,vec2((mod(cell,4.)+u.x)/4.,1.-(floor(cell/4.)+1.-u.y)/4.)).rgb;
            c*=1.+(m.r-.5)*(mode<.5?.95:1.7); add+=mix(vI3,vec3(1.,.95,.85),.45)*m.g*(.62+.2*sin(uT*2.2+vW.z*.35)); gloss*=.4+1.3*m.b;
            c*=1.+(vI.w-.5)*.05;
          } else if(mode<1.5){ float w=sty<1.5?-q.y:q.y,a=chev(w*1.35-uT*2.2,q.x*1.35,.16),r=abs(fract(w*8.-uT*13.)-.5);
            c=mix(c,vec3(.08,.06,.16),a*.7); c*=1.-.1*flat_*smoothstep(.3,.42,r); }
          else if(mode<2.5){ float w=sty<1.5?q.x:-q.x,a=chev(w*1.35-uT*2.2,q.y*1.2,.16),r=abs(fract(w*8.-uT*13.)-.5);
            c=mix(c,vec3(.08,.06,.16),a*.7); c*=1.-.1*flat_*smoothstep(.3,.42,r); }
          else if(mode<3.5){ float a=chev(-q.y*1.5-uT*4.2,q.x*1.7,.2),e=clamp(1.-abs(fract(-q.y*.33-uT*1.1)-.5)*3.,0.,1.);
            c=mix(c*(1.+.3*e),vec3(.05,.08,.2),a*.72); add+=vec3(.5,.9,1.)*(1.-a)*e*.18; }
          else if(mode<4.5){
            // ice: clear at the top, with cracks and bubbles hanging inside it
            vec2 u=q-V.xz/max(.35,V.y)*.09; float f=sin(u.x*9.+sin(u.y*5.+vI.w*20.)*1.7)+sin(u.y*7.-u.x*4.+vI.w*31.);
            float cr=min(abs(u.x*.8+u.y*.6-.12+.05*sin(u.y*13.+vI.w*9.)),abs(u.x*.9-u.y*.45+.2+.04*sin(u.x*17.)));
            c=mix(vec3(.36,.68,.92),c,.3+.36*smoothstep(-1.5,1.6,f)); c+=vec3(.2,.13,.06)*bump(cr,.014)*flat_; vec2 b=fract(u*vec2(5.,5.)+vI.w*3.)-.5; float bi=fract(sin(dot(floor(u*5.+vI.w*3.),vec2(12.99,78.2)))*437.5);
            c+=vec3(.2,.14,.07)*step(.72,bi)*bump(length(b),.07+.12*fract(bi*9.))*flat_; shine=.22; }
          else if(mode<5.5){ vec2 u=vec2(q.x+.5,.5-q.y/1.5); vec3 m=texture2D(uTex,(vec2(1.,.0)+u)/vec2(4.,4.)).rgb; c*=1.+(m.r-.5)*.9; }
          else if(mode<6.5){ float r=length(q*vec2(1.15,.8)); c=mix(vec3(1.,.98,.86),c,smoothstep(.0,.62,r)); glow=max(glow,.9); }
          else if(mode<8.5){ c*=.9; }
          else { float a=chev(-q.y*1.5-uT*1.2,q.x*1.6,.19); c=mix(c,vec3(.13,.3,.05),a*.7); }
          // the thin bright edge, a stronger one where the tile ends in a hole, and a little shade down in the tunnel's corners
          float L=clamp(lift*2.5,0.,1.),e=bump(min(ex,ez),.042)*.5;
          vec4 o=vec4(bump(q.x+.5,.075),bump(.5-q.x,.075),bump(.75-q.y,.075),bump(q.y+.75,.075))*vO; e=max(e,max(max(o.x,o.y),max(o.z,o.w))*.8);
          c=mix(c,mix(vI3,vec3(1.),.72),e*L);
          float k=vI.z>.5?q.x+.5:vI.z<-1.5?.5-q.x:vI.z<-.5?.5-abs(q.x):9.; sh*=1.-.2*(1.-smoothstep(0.,.6,k));
        }
      }
      vec3 o=c*mix(sh,1.05,min(1.,glow))+c*max(0.,glow-1.)+add;
      #ifndef PLAIN
      float nv=clamp(dot(n,V),0.,1.); vec3 H=normalize(V+vec3(-.25,.8,-.55)); float sp=pow(clamp(dot(n,H),0.,1.),18.+110.*gloss)*gloss;
      float fr=pow(1.-nv,4.)*gloss;
      o+=mix(c,vec3(1.),.6)*(sp*.75+fr*.16)*shine*(1.-dep);
      #endif
      // in the dark a tile only shows from just behind the runner to a few rows ahead
      float a=(-vW.z-uD)/1.5,lit=a<-3.?.05:a<4.?1.:a<14.?1.-.65*(a-4.)/10.:a<18.?.05+.3*(1.-(a-14.)/4.):.05; o*=mix(1.,lit,vI.x);
      // the spark the runner carries warms the tiles round it
      vec3 s=uSpark-vW; float g=exp(-dot(s,s)*.3)*uSparkK*(1.+vI.x*1.3); o=o*(1.+g*.3)+vec3(1.,.62,.26)*g*.1*(1.-dep);
      o=mix(o,uFog,smoothstep(uFogR.x,uFogR.y,vF));
      gl_FragColor=vec4(o,uA);
    }`;
  const U = { uTex: { value: tex }, uT: { value: 0 }, uD: { value: 0 }, uFog: { value: new THREE.Color() }, uFogR: { value: new THREE.Vector2(60, 75) }, uSpark: { value: new THREE.Vector3(0, -99, 0) }, uSparkK: { value: 1 } };
  const material = (a, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, { uA: { value: a } }), vertexShader: VERT, fragmentShader: FRAG, extensions: { derivatives: true } }, o || {}));
  const mat = material(1), glassMat = material(.86, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

  // ================================================================ the shapes
  let parts = [];
  // o: k gloss, g glow, own: its own colour (a hex), v: how light the tile's colour is on it, face: draw the tile's face, tint: part own, part the tile's
  const add = (o, fn) => { const g = S.G(); fn(g); parts.push({ g, o }); return g; };
  function build(fn) {
    parts = []; fn(); let n = 0, m = 0; for (const p of parts) { n += p.g.n; m += p.g.I.length; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Float32Array(n * 4), H = new Float32Array(n * 4), I = new Uint16Array(m); let v = 0, i = 0;
    for (const { g, o } of parts) {
      P.set(g.P, v * 3); N.set(g.N, v * 3); const c = o.own ? rgb(o.own) : [o.v == null ? 1 : o.v, o.v == null ? 1 : o.v, o.v == null ? 1 : o.v], t = o.tint != null ? o.tint : o.own ? 0 : 1, s = o.sh || [0, 0, 0, 0];
      for (let q = v; q < v + g.n; q++) { C.set(c, q * 3); K[q * 4] = t; K[q * 4 + 1] = o.k == null ? .25 : o.k; K[q * 4 + 2] = o.g || 0; K[q * 4 + 3] = o.face || 0; H.set(s, q * 4); }
      for (let q = 0; q < g.I.length; q++) I[i + q] = g.I[q] + v; v += g.n; i += g.I.length;
    }
    const geo = new THREE.BufferGeometry(), at = (k, a, s) => geo.setAttribute(k, new THREE.BufferAttribute(a, s)); at('position', P, 3); at('normal', N, 3); at('tone', C, 3); at('k', K, 4); at('sh', H, 4); geo.setIndex(new THREE.BufferAttribute(I, 1)); return geo;
  }
  const quad = (g, a, b, c, d, n) => { if (!n) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...x) || 1; n = x.map((q) => q / l); } const i = [a, b, c, d].map((p) => g.v(p[0], p[1], p[2], n[0], n[1], n[2])); g.q(...i); };
  // the four sides of a tile, anticlockwise from above: near, right, far, left
  const RING = (x, z) => [[-x, z], [x, z], [x, -z], [-x, -z]];
  const band = (g, x0, z0, y0, x1, z1, y1) => { const A = RING(x0, z0), B = RING(x1, z1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(g, [B[i][0], y1, B[i][1]], [B[j][0], y1, B[j][1]], [A[j][0], y0, A[j][1]], [A[i][0], y0, A[i][1]]); } };
  const X = .5, Z = .75, EDGE = .03;
  // the slab: a flat top with a cut edge and a band of its own colour below
  const top = (o, y) => { y = y || 0; add(Object.assign({ face: 1 }, o), (g) => quad(g, [-X + EDGE, y, Z - EDGE], [X - EDGE, y, Z - EDGE], [X - EDGE, y, -Z + EDGE], [-X + EDGE, y, -Z + EDGE], [0, 1, 0])); };
  const rim = (o, v) => { add(Object.assign({ v: v || 1.22 }, o), (g) => band(g, X - EDGE, Z - EDGE, 0, X, Z, -EDGE)); add(Object.assign({ v: .82 }, o), (g) => band(g, X, Z, -EDGE, X, Z, -.15)); };
  // broken rock hanging under it
  const rock = (seed, o) => add(Object.assign({ own: '#8d8794', tint: .3, k: 0 }, o || {}), (g) => {
    const R = rand(seed), top_ = [], low = [], n = [3, 4, 3, 4], c = RING(X - .035, Z - .035);
    for (let s = 0; s < 4; s++) for (let i = 0; i < n[s]; i++) { const a = c[s], b = c[(s + 1) % 4], t = i / n[s], x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), k = .55 + R() * .38; top_.push([x, -.15, z]); low.push([x * k, -.3 - R() * .24, z * k]); }
    for (let i = 0; i < top_.length; i++) { const j = (i + 1) % top_.length; quad(g, low[i], low[j], top_[j], top_[i]); }
  });
  const slabTile = (seed) => { top({ k: .3 }); rim({ k: .3 }); rock(seed); };
  const belt = (across) => {
    const W = across ? Z : X, L = across ? X : Z, put = (g, a, b, c, d, n) => { const f = (p) => (across ? [p[2], p[1], p[0]] : p), o = across ? [d, c, b, a] : [a, b, c, d]; quad(g, ...o.map(f), f(n)); };
    // the frame: a dark tray with a rail down each side
    add({ own: '#2b2c46', tint: 0, k: .2 }, (g) => { quad(g, [-X, -.09, Z], [X, -.09, Z], [X, -.09, -Z], [-X, -.09, -Z], [0, 1, 0]); band(g, X, Z, -.09, X, Z, -.2); });
    for (const s of [-1, 1]) { const a = s * W, b = s * (W - .065); add({ v: 1.15, k: .5 }, (g) => (across ? rbox(g, -X, -.1, min(a, b), X, .028, max(a, b), .014, 1, { stand: 1 }) : rbox(g, min(a, b), -.1, -Z, max(a, b), .028, Z, .014, 1, { stand: 1 }))); }
    // the belt itself, going down over a roller at each end
    add({ face: 1, k: .18 }, (g) => { const w = W - .075, l = L - .03, r = .075, p = []; for (let i = 0; i <= 3; i++) { const a = i / 3 * PI / 2; p.push([l - r + sin(a) * r, -r + cos(a) * r, sin(a), cos(a)]); } const all = [...p.slice().reverse().map((q) => [-q[0], q[1], -q[2], q[3]]), ...p];
      for (let i = 0; i < all.length - 1; i++) { const A = all[i], B = all[i + 1], n = [0, (A[3] + B[3]) / 2, (A[2] + B[2]) / 2], m = hypot(n[1], n[2]) || 1; put(g, [-w, B[1], B[0]], [w, B[1], B[0]], [w, A[1], A[0]], [-w, A[1], A[0]], [0, n[1] / m, n[2] / m]); } });
    rock(across ? 31 : 27, { own: '#5d5b78' });
  };
  const ICE_LOW = () => { top({ k: 1 }); rim({ k: 1 }, 1.06); add({ own: '#8fd3f2', tint: .35, k: .8 }, (g) => band(g, X, Z, -.15, X - .05, Z - .05, -.27));
    const R = rand(12); add({ own: '#a9e2fa', tint: .3, k: .8 }, (g) => { for (let i = 0; i < 9; i++) { const e = i % 4, t = R() * 1.7 - .85, x = e === 1 ? .45 : e === 3 ? -.45 : t * .5, z = e === 0 ? .7 : e === 2 ? -.7 : t * .75, l = .1 + R() * .24, r = .03 + R() * .03, st = [[x - r, -.26, z + r], [x + r, -.26, z + r], [x, -.26, z - r * 1.3]], b = [x, -.26 - l, z]; for (let q = 0; q < 3; q++) { const A = st[q], B = st[(q + 1) % 3]; quad(g, b, b, B, A); } } }); };
  const NEAR = {
    [T.N]: () => slabTile(3),
    // broken into five pieces that only just hold together
    [T.C]: () => SHARDS.forEach((p, i) => {
      let cx = 0, cz = 0; for (const q of p) { cx += q[0] / p.length; cz += q[1] / p.length; } const sh = [cx, cz, i, 1], R = rand(i * 7 + 2), sink = [.0, .012, .004, .018, .034][i], tilt = [(R() - .5) * .035, (R() - .5) * .035];
      // pulled in a little from the cracks, but not from the edges of the tile
      const inn = p.map((q, j) => { const a = p[(j + p.length - 1) % p.length], b = p[(j + 1) % p.length], e = (u, w) => { const dx = w[0] - u[0], dz = w[1] - u[1], l = hypot(dx, dz), edge = (abs(u[0]) === .5 && u[0] === w[0]) || (abs(u[1]) === .75 && u[1] === w[1]); return [dz / l, -dx / l, edge ? .002 : .02]; }, A = e(a, q), B = e(q, b); let s = 0; for (let k = 0; k < p.length; k++) { const u = p[k], w = p[(k + 1) % p.length]; s += u[0] * w[1] - w[0] * u[1]; } const f = s > 0 ? -1 : 1, d = A[0] * B[1] - A[1] * B[0]; if (abs(d) < .05) return [q[0] + f * A[0] * A[2], q[1] + f * A[1] * A[2]]; return [q[0] + f * (A[2] * B[1] - B[2] * A[1]) / d, q[1] + f * (B[2] * A[0] - A[2] * B[0]) / d]; });
      const o = inn.map((q) => [q[0], -q[1]]); let s = 0; for (let k = 0; k < o.length; k++) { const u = o[k], w = o[(k + 1) % o.length]; s += u[0] * w[1] - w[0] * u[1]; } if (s < 0) o.reverse();
      const g = add({ k: .12, sh, v: 1 }, (g) => { slab(g, o, lying(-.2), .2 - sink, .028); g.bend(0, (q) => { q[1] += (q[0] - cx) * tilt[0] + (q[2] - cz) * tilt[1]; }); });
      // (bend shades everything smooth: go back to flat faces)
      const F = S.G(); for (let t = 0; t < g.I.length; t += 3) { const q = [0, 1, 2].map((e) => g.I[t + e] * 3).map((e) => [g.P[e], g.P[e + 1], g.P[e + 2]]), u = [0, 1, 2].map((e) => q[1][e] - q[0][e]), w = [0, 1, 2].map((e) => q[2][e] - q[0][e]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...x); if (l < 1e-9 || x[1] / l < -.9) continue; F.t(...q.map((e) => F.v(e[0], e[1], e[2], x[0] / l, x[1] / l, x[2] / l))); }
      g.P = F.P; g.N = F.N; g.I = F.I;
      // rubble hanging off it
      if (i < 4) add({ own: '#8a5a34', tint: .3, k: 0, sh }, (h) => { const n = 5, a = []; for (let q = 0; q < n; q++) { const t = q / n * TAU, r = .13 + R() * .1; a.push([cx + cos(t) * r, -.19, cz + sin(t) * r]); } const b = [cx + (R() - .5) * .1, -.34 - R() * .12, cz + (R() - .5) * .1]; for (let q = 0; q < n; q++) quad(h, a[q], a[(q + 1) % n], b, b); });
    }),
    [T.I]: ICE_LOW,
    [T.VL]: () => belt(true), [T.VR]: () => belt(true), [T.VF]: () => belt(false), [T.VB]: () => belt(false),
    // a launch ramp: a wedge on two side beams, with a lip at the top
    [T.B]: () => {
      top({ k: .3, v: .55, face: 0 }); rim({ k: .3 }); rock(9);
      const h = .42, w = .43, y = (z) => (Z - z) / (2 * Z) * h, l = hypot(h, 2 * Z), n = [0, 2 * Z / l, h / l];
      add({ own: '#d6ff7a', tint: 0, face: 1, k: .35, g: .12 }, (g) => quad(g, [-w, .004, Z], [w, .004, Z], [w, h, -Z], [-w, h, -Z], n));
      add({ own: '#5c8a2a', k: .2 }, (g) => { quad(g, [w, 0, Z], [w, 0, -Z], [w, h, -Z], [w, h, -Z]); quad(g, [-w, 0, -Z], [-w, 0, Z], [-w, h, -Z], [-w, h, -Z]); quad(g, [w, 0, -Z], [-w, 0, -Z], [-w, h, -Z], [w, h, -Z]); });
      add({ own: '#f4ffd0', k: .6, g: .9 }, (g) => { for (const s of [-1, 1]) { const a = s * w, b = s * (w + .05), x0 = min(a, b), x1 = max(a, b), k = .03; quad(g, [x0, k, Z], [x1, k, Z], [x1, h + k, -Z], [x0, h + k, -Z], n); quad(g, [x1, 0, Z], [x1, 0, -Z], [x1, h + k, -Z], [x1, k, Z], [1, 0, 0]); quad(g, [x0, 0, -Z], [x0, 0, Z], [x0, k, Z], [x0, h + k, -Z], [-1, 0, 0]); quad(g, [x0, 0, Z], [x1, 0, Z], [x1, k, Z], [x0, k, Z], [0, 0, 1]); } });
    },
    // a tray of goo, with bubbles coming up
    [T.K]: () => {
      top({ v: .5, k: .3, face: 0 }); rim({ k: .3 }, .95); rock(15); const R = rand(8), nx = 8, nz = 11, lob = [...Array(9)].map(() => [R() * .7 - .35, R() * 1.1 - .55, .12 + R() * .16]);
      add({ v: 1.02, k: 1 }, (g) => { const H = (u, w) => { const x = u - .5, z = (w - .5) * 1.5, e = min(1, min(.5 - abs(x), .75 - abs(z)) / (.1 + .05 * sin(x * 13 + z * 9))); let y = -.012 + .034 * min(1, max(0, e) * 1.4); for (const q of lob) { const d = hypot(x - q[0], z - q[1]) / q[2]; if (d < 1) y += .034 * (1 - d * d) * min(1, max(0, e)); } return y; };
        const st = g.n; for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const u = j / nx, w = i / nz; g.v((u - .5) * .97, H(u, w), (w - .5) * 1.47, 0, 1, 0); } for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = st + i * (nx + 1) + j; g.q(a + nx + 1, a + nx + 2, a + 1, a); } g.soft(st); });
      [[-.22, -.4, .07], [.2, -.1, .09], [-.1, .28, .075], [.27, .45, .06]].forEach((q, i) => add({ own: '#e7c2ff', tint: .35, k: 1, g: .15, sh: [q[0], q[1], i, 2] }, (g) => { const a = 8, st = g.n; for (let e = 0; e <= 3; e++) for (let f = 0; f <= a; f++) { const y = e / 3 * PI / 2, x = f / a * TAU; g.v(q[0] + cos(y) * cos(x) * q[2], .03 + sin(y) * q[2], q[1] - cos(y) * sin(x) * q[2], cos(y) * cos(x), sin(y), -cos(y) * sin(x)); } for (let e = 0; e < 3; e++) for (let f = 0; f < a; f++) { const p = st + e * (a + 1) + f; g.q(p, p + 1, p + a + 2, p + a + 1); } }));
    },
    // a speed strip: a bright track between two light bars
    [T.S]: () => { top({ k: .7 }); rim({ k: .5 }); rock(21, { own: '#6d7ea0' }); for (const s of [-1, 1]) add({ own: '#eaffff', g: 1.1, k: .3 }, (g) => rbox(g, s * .455 - .022, 0, -.7, s * .455 + .022, .035, .7, .012, 1, { stand: 1 })); },
    // a lamp set in a frame
    [T.L]: () => { rim({ k: .5 }); rock(5, { own: '#8a7a5c' }); top({ own: '#8a6a2c', k: .4, face: 0 }, -.002); add({ face: 1, g: .95, k: .5 }, (g) => rbox(g, -.41, -.02, -.66, .41, .03, .66, .03, 1, { stand: 1 })); add({ own: '#8a6a2c', k: .5 }, (g) => { for (const z of [-.24, .24]) rbox(g, -.47, 0, z - .018, .47, .045, z + .018, .01, 1, { stand: 1 }); }); },
    // Spool's bridge: glowing cords woven over and under each other
    [T.BR]: () => {
      const strip = (o, p, w, side) => add(o, (g) => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (side) quad(g, [a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]]); else quad(g, [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], [a[0], a[1], a[2] - w]); } });
      for (let i = 0; i < 5; i++) { const x = -.4 + i * .2, p = []; for (let q = 0; q <= 14; q++) { const z = .75 - q / 14 * 1.5; p.push([x, .012 + .022 * sin(z / 1.5 * 7 * PI + i * PI), z]); } strip({ v: 1.05, g: .5, k: .8 }, p, .07, 1); }
      for (let i = 0; i < 7; i++) { const z = -.643 + i * .2143, p = []; for (let q = 0; q <= 10; q++) { const x = -.5 + q / 10; p.push([x, .012 - .022 * sin(z / 1.5 * 7 * PI + round((x + .4) / .2) * PI), z]); } strip({ v: .72, g: .4, k: .8 }, p, .075, 0); }
      for (const s of [-1, 1]) add({ own: '#e8fff6', g: 1.1, k: .5 }, (g) => rbox(g, s * .475 - .02, -.02, -.75, s * .475 + .02, .035, .75, .012, 1));
    }
  };
  const farGeo = () => build(() => { add({ face: 1, k: .3 }, (g) => quad(g, [-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z], [0, 1, 0])); add({ v: .7, k: 0 }, (g) => band(g, X, Z, 0, X, Z, -.12)); add({ own: '#8d8794', tint: .4, k: 0 }, (g) => band(g, X, Z, -.12, X * .7, Z * .8, -.36)); });
  const MODE = { [T.N]: M_ZONE, [T.C]: M_CRACK, [T.I]: M_ICE, [T.VL]: M_SIDE, [T.VR]: M_SIDE, [T.VF]: M_BELT, [T.VB]: M_BELT, [T.B]: M_RAMP, [T.K]: M_GOO, [T.S]: M_SPEED, [T.L]: M_LAMP, [T.BR]: M_WEAVE };

  // ================================================================ drawing many of them
  class Pack {
    constructor(geo, cap, m) {
      this.info = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.info.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('info', this.info);
      const me = this.mesh = new THREE.InstancedMesh(geo, m || mat, cap); me.instanceMatrix.setUsage(THREE.DynamicDrawUsage); me.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); me.instanceColor.setUsage(THREE.DynamicDrawUsage);
      me.count = 0; me.visible = false; me.frustumCulled = false; this.cap = cap; this.n = 0; scene.add(me);
    }
    put(m, c, dark, mode, open, seed) { const n = this.n; if (n >= this.cap) return; this.mesh.instanceMatrix.array.set(m.elements, n * 16); const a = this.mesh.instanceColor.array; a[n * 3] = c.r; a[n * 3 + 1] = c.g; a[n * 3 + 2] = c.b; const i = this.info.array; i[n * 4] = dark; i[n * 4 + 1] = mode; i[n * 4 + 2] = open; i[n * 4 + 3] = seed; this.n = n + 1; }
    end() { const n = this.n, me = this.mesh; me.count = n; me.visible = n > 0; if (!n) return; for (const [a, s] of [[me.instanceMatrix, 16], [me.instanceColor, 3], [this.info, 4]]) { a.updateRange.offset = 0; a.updateRange.count = n * s; a.needsUpdate = true; } }
  }
  const CAP = { [T.N]: 1500, [T.C]: 500, [T.B]: 60, [T.L]: 200 }, near = {}, packFor = (t) => { const k = t === T.VR ? T.VL : t === T.VB ? T.VF : t; return near[k] || (near[k] = new Pack(build(NEAR[k]), CAP[k] || 500)); };
  // Fast graphics leave out the shine
  let plain = false; const setPlain = (v) => { if (v === plain) return; plain = v; for (const m of [mat, glassMat]) { m.defines = v ? { PLAIN: 1 } : {}; m.needsUpdate = true; } };
  const far = new Pack(farGeo(), 2600), fallPack = new Pack(build(NEAR[T.C]), 160), bridgePack = new Pack(build(NEAR[T.BR]), 80, glassMat); bridgePack.mesh.renderOrder = 1; far.mesh.renderOrder = 1;
  const seedOf = (r, j) => { let h = Math.imul(r * 73856093 ^ j * 19349663, 0x45d9f3b); h ^= h >>> 15; return (h >>> 0) % 997 / 997; };
  const api = {
    U, STYLE, seedOf, set plain(v) { setPlain(v); },
    // which face a zone's plain tiles have (drawn the first time it is asked for)
    style(theme) { const s = STYLE[theme] || 0; face(s); return s; },
    begin() { for (const k in near) near[k].n = 0; far.n = 0; },
    // type: from T. o: near (the full shape), dark (0 or 1), style, open (bits: 1 left, 2 right, 4 near, 8 far side open; 16, 32: a corner of the tunnel on its left, right), seed
    put(type, m, c, o) { (o.near ? packFor(type) : far).put(m, c, o.dark, modeCode(type, o.style), type === T.C && o.near ? 0 : o.open, o.seed); },
    end() { for (const k in near) near[k].end(); far.end(); },
    fallers: { begin() { fallPack.n = 0; }, put(m, c, age) { fallPack.put(m, c, 0, modeCode(T.C), age, 0); }, end() { fallPack.end(); } },
    bridges: { begin() { bridgePack.n = 0; }, put(m, c, seed) { bridgePack.put(m, c, 0, modeCode(T.BR), 0, seed); }, end() { bridgePack.end(); } },
    get count() { let n = far.n; for (const k in near) n += near[k].n; return n; }
  };
  // the kind of face and which one, as one number (a belt that runs the other way is one more)
  function modeCode(type, style) { const m = MODE[type]; if (m === M_BELT) return m * 20 + (type === T.VF ? 1 : 2); if (m === M_SIDE) return m * 20 + (type === T.VR ? 1 : 2); return m * 20 + (style || 0); }
  face(STYLE.crack); face(STYLE.goo);
  return api;
};
