/*
 * Building things out of flat pieces (TL.Geo), all in one material (TL.Geo.mat), so a whole city block is one draw.
 *   g = TL.Geo() · g.use(kind, colour, { seed, p, glow }) · g.box(x, y0, z, hx, y1, hz, yaw, { top, no }) · g.quad(a, b, c, d, u, v) · g.tube(points, r, sides) · g.cyl(x, y0, z, r, y1, n, rTop) · g.mesh()
 *   kind: what a face is made of (KIND). p and seed: read by that kind (window style, how many are lit). Every face carries metres along it and up it.
 * The walls, their windows, the road's paint and the wet are worked out in the shader: there is no texture, and nothing shimmers far away because each
 * pattern melts into its own average as it gets small on the screen.
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, K = { plain: 0, brick: 1, neon: 2, glass: 3, roof: 4, road: 5, walk: 6, leaf: 7, metal: 8, sign: 9, cloth: 10, water: 11, grey: 12, grass: 13, shop: 14 };
  var cc = new T.Color(), cache = {}; function col(c) { return cache[c] || (cache[c] = TL.col(c)); }
  TL.Geo = function () {
    var P = [], N = [], U = [], C = [], F = [], I = [], k = 0, c = col('#888888'), sd = 0, pp = 0, gl = 0, sc = 1, flip = null, g = { tris: 0 };
    g.flip = function (h) { flip = h; return g; };
    g.use = function (kind, colour, o) { k = K[kind]; if (colour) c = col(colour); o = o || {}; sd = o.seed || 0; pp = o.p || 0; gl = o.glow || 0; sc = o.shade || 1; return g; };
    function vert(x, y, z, nx, ny, nz, u, v, s) { if (flip != null) { y = flip - y; ny = -ny; } P.push(x, y, z); N.push(nx, ny, nz); U.push(u, v); s = (s == null ? 1 : s) * sc; C.push(c.r * s, c.g * s, c.b * s); F.push(k, sd, pp, gl); return P.length / 3 - 1; }
    function tri(a, b, d) { if (flip != null) I.push(a, d, b); else I.push(a, b, d); g.tris++; }
    // four corners, anticlockwise from outside; u, v in metres
    g.quad = function (a, b, d, e, u0, v0, u1, v1, s0, s1) { var x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], tri3 = e[0] === a[0] && e[1] === a[1] && e[2] === a[2], x2 = (tri3 ? d : e)[0] - a[0], y2 = (tri3 ? d : e)[1] - a[1], z2 = (tri3 ? d : e)[2] - a[2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; var i = vert(a[0], a[1], a[2], nx, ny, nz, u0 || 0, v0 || 0, s0); vert(b[0], b[1], b[2], nx, ny, nz, u1 || 0, v0 || 0, s0); vert(d[0], d[1], d[2], nx, ny, nz, u1 || 0, v1 || 0, s1); vert(e[0], e[1], e[2], nx, ny, nz, u0 || 0, v1 || 0, s1); tri(i, i + 1, i + 2); tri(i, i + 2, i + 3); return g; };
    // o.top: [kind, colour] for the top; o.no: faces left out ('b' bottom by default, 't' top, 's' sides); o.dark: shade at the foot
    g.box = function (x, y0, z, hx, y1, hz, yaw, o) {
      o = o || {}; var s = Math.sin(yaw || 0), q = Math.cos(yaw || 0), no = o.no == null ? 'b' : o.no, cx = [-hx, hx, hx, -hx], cz = [hz, hz, -hz, -hz], w = [hx * 2, hz * 2, hx * 2, hz * 2], i; function p(j, y) { return [x + cx[j] * q + cz[j] * s, y, z - cx[j] * s + cz[j] * q]; }
      if (no.indexOf('s') < 0) { var u = o.u || 0; for (i = 0; i < 4; i++) { var j = (i + 1) % 4; g.quad(p(i, y0), p(j, y0), p(j, y1), p(i, y1), u, o.v || 0, u + w[i], (o.v || 0) + y1 - y0, o.dark == null ? 1 : o.dark, 1); u += w[i] + 1.7; } }
      if (no.indexOf('t') < 0) { var k0 = k, c0 = c, s0 = sd, p0 = pp, g0 = gl; if (o.top) { k = K[o.top[0]]; c = col(o.top[1]); gl = 0; } g.quad(p(0, y1), p(1, y1), p(2, y1), p(3, y1), x - hx, z - hz, x + hx, z + hz); k = k0; c = c0; sd = s0; pp = p0; gl = g0; }
      if (no.indexOf('b') < 0) g.quad(p(3, y0), p(2, y0), p(1, y0), p(0, y0), 0, 0, w[0], w[1], .55, .55); return g; };
    g.cyl = function (x, y0, z, r, y1, n, r1, o) { o = o || {}; n = n || 8; r1 = r1 == null ? r : r1; var i, a0, b, ring = []; for (i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), sl = (r - r1) / Math.max(.01, y1 - y0), l = Math.hypot(1, sl); a0 = vert(x + s * r, y0, z + q * r, s / l, sl / l, q / l, a * r, 0, o.dark); b = vert(x + s * r1, y1, z + q * r1, s / l, sl / l, q / l, a * r, y1 - y0); ring.push(a0, b); if (i) { tri(ring[i * 2 - 2], a0, b); tri(ring[i * 2 - 2], b, ring[i * 2 - 1]); } }
      if (!o.open && r1 > .01) { var m = vert(x, y1, z, 0, 1, 0, 0, 0), t = []; for (i = 0; i <= n; i++) { a = i / n * Math.PI * 2; t.push(vert(x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1, 0, 1, 0, Math.sin(a) * r1, Math.cos(a) * r1)); if (i) tri(m, t[i - 1], t[i]); } } return g; };
    // a pipe, cable or rail along points [[x, y, z], ...]
    g.tube = function (pts, r, n) { n = n || 4; var last = null, i, j, u = 0; for (i = 0; i < pts.length; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; var sx, sy, sz; if (Math.abs(dy) > .95) { sx = 1; sy = 0; sz = 0; } else { l = Math.hypot(dx, dz); sx = -dz / l; sy = 0; sz = dx / l; } var tx = sy * dz - sz * dy, ty = sz * dx - sx * dz, tz = sx * dy - sy * dx, row = []; if (i) u += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); for (j = 0; j <= n; j++) { var an = j / n * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an), nx = sx * cs + tx * sn, ny = sy * cs + ty * sn, nz = sz * cs + tz * sn; row.push(vert(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r, nx, ny, nz, an * r, u)); } if (last) for (j = 0; j < n; j++) { tri(last[j], last[j + 1], row[j + 1]); tri(last[j], row[j + 1], row[j]); } last = row; } return g; };
    // leaves: a rough ball, lumpy, lit from above
    g.blob = function (x, y, z, r, ry, n, seed) { n = n || 6; ry = ry || r; var rows = Math.max(3, Math.round(n * .7)), i, j, last = null, s0 = sc; for (i = 0; i <= rows; i++) { var v = i / rows * Math.PI, row = [], sy = Math.cos(v), sr = Math.sin(v); for (j = 0; j <= n; j++) { var a = (j % n) / n * Math.PI * 2 + (seed || 0), q = .82 + .36 * M.hash2((j % n) * 3.1 + (seed || 0) * 7, i * 5.7 + x); if (i === 0 || i === rows) q = .9; row.push(vert(x + Math.sin(a) * sr * r * q, y + sy * ry * q, z + Math.cos(a) * sr * r * q, Math.sin(a) * sr, sy * .8 + .25, Math.cos(a) * sr, a * r, v * ry, .62 + .5 * (sy * .5 + .5))); } if (last) for (j = 0; j < n; j++) { if (i > 1) tri(last[j], row[j], last[j + 1]); if (i < rows) tri(last[j + 1], row[j], row[j + 1]); } last = row; } sc = s0; return g; };
    g.empty = function () { return !I.length; };
    g.geometry = function () { var b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); b.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); b.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); b.setAttribute('aF', new T.BufferAttribute(new Float32Array(F), 4)); b.setIndex(P.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(I), 1) : new T.BufferAttribute(new Uint16Array(I), 1)); b.computeBoundingSphere(); return b; };
    g.mesh = function (o) { var m = new T.Mesh(g.geometry(), TL.Geo.mat()); m.castShadow = !(o && o.cast === false); m.receiveShadow = true; return m; }; return g;
  };
  TL.Geo.KIND = K;

  // ------------------------------------------------------------------ the one material
  var U = TL.Geo.u = { uLit: { value: 1 }, uWetG: TL.R.wet, uSnow: { value: 0 }, uTime: { value: 0 }, uWave: { value: 0 } }, mt = null;
  var FR = [
    'float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    // a rectangle in a cell, soft by one screen dot; w: how much of the pattern can still be seen
    'float rect(vec2 q, vec2 lo, vec2 hi, vec2 e){ vec2 a=smoothstep(lo-e,lo+e,q)*(1.0-smoothstep(hi-e,hi+e,q)); return a.x*a.y; }',
    'void surface(inout vec3 c, inout float ro, inout float me, inout vec3 em){',
    '  int k=int(vF.x+.5); float sd=vF.y, pp=vF.z; vec2 uv=vU, fw=max(fwidth(uv),vec2(1e-4)); em=vec3(0.0); me=0.0; ro=.86; float n1=texture2D(tN,uv*.11+sd).r, n2=texture2D(tN,uv*.53).g;',
    '  if(k==9){ em=c*vF.w; c*=.25; ro=.4; return; }',
    '  c*=.86+.28*n1; em=c*vF.w;',
    '  if(k==1||k==2||k==3||k==12){',
    '    vec2 cell=k==1?vec2(2.9,3.7):k==2?vec2(2.5,3.2):k==3?vec2(1.7,3.9):vec2(3.0,3.5); if(pp>.5&&k!=3) cell.x*=1.35; vec2 id=floor(uv/cell), q=uv/cell-id, e=fw/cell; float keep=1.0-smoothstep(.32,.95,max(e.x,e.y)); e=min(e,vec2(.45)); float gf=step(uv.y,cell.y);',
    '    vec2 lo=k==1?vec2(.30,.24):k==2?vec2(.10,.30):k==3?vec2(.035,.17):vec2(.25,.25), hi=k==1?vec2(.70,.80):k==2?vec2(.90,.84):k==3?vec2(.965,1.0):vec2(.75,.78); float win=rect(q,lo,hi,e), avg=(hi.x-lo.x)*(hi.y-lo.y);',
    '    float r1=h1(id+sd*91.7), r2=h1(id*1.7+sd*37.1+3.0), lit=step(1.0-(k==3?.20:k==2?.27:.34)*uLit,r1), ho=h1(vec2(id.y,sd*13.0)); if(k==3) lit=step(1.0-.30*uLit,h1(vec2(floor(id.x/4.0),id.y)+sd*9.0));',
    '    vec3 wall=c, glass=k==3?vec3(.10,.17,.19)*(.8+.4*c):vec3(.035,.045,.055); vec3 lamp=k==2?(r2<.62?mix(vec3(1.0,.56,.24),vec3(1.0,.80,.52),r2*1.6):r2<.82?vec3(.40,.80,.95):vec3(.95,.34,.50))*(.25+.95*h1(id*2.3+sd)):k==3?vec3(1.0,.86,.62):mix(vec3(1.0,.60,.25),vec3(1.0,.80,.48),r2);',
    '    if(k==1){ vec2 b=uv*vec2(4.4,12.5); b.x+=.5*mod(floor(b.y),2.0); vec2 bf=fract(b), be=fwidth(b); float bk=1.0-smoothstep(.25,.8,max(be.x,be.y)); float mort=1.0-rect(bf,vec2(.05,.10),vec2(.95,.90),min(be,vec2(.4))); wall*=mix(1.0,mix(.84+.32*h1(floor(b)),1.28,mort*.55),bk); wall*=.80+.34*n1; float band=smoothstep(.0,.03,q.y-.965)+(1.0-smoothstep(.02,.05,q.y)); wall=mix(wall,wall*1.35+.03,band*keep*.45);',
    '      float sill=rect(q,vec2(.26,.19),vec2(.74,.24),e)+rect(q,vec2(.26,.80),vec2(.74,.875),e); wall=mix(wall,vec3(.36,.33,.28)*(.8+.4*n2),sat(sill)*keep); }',
    '    if(k==2){ wall*=.74+.5*n1; float str=step(.93,h1(vec2(id.x,sd*7.0))); wall=mix(wall,wall*.6,str); float slab=1.0-smoothstep(.10,.13,q.y); wall=mix(wall,wall*1.5+.02,slab*keep*.6); wall*=1.0-.38*smoothstep(.5,1.0,texture2D(tN,uv*vec2(.31,.035)+sd).r); float ac=rect(q,vec2(.58,.12),vec2(.84,.28),e)*step(.52,r2); wall=mix(wall,vec3(.42,.44,.45)*(.6+.4*step(.5,fract(uv.y*9.0))),ac*keep); }',
    '    if(k==3){ wall=mix(vec3(.62,.66,.64),c,.7); glass*=.72+.6*h1(id+sd*5.0); glass=mix(glass,glass*vec3(1.25,.95,.75),step(.8,sd)); float bl=step(.80,h1(id*1.3+sd*3.0)); glass=mix(glass,vec3(.40,.42,.40)*step(q.y,.35+.65*r1)+glass*step(.35+.65*r1,q.y),bl*.6); }',
    // how deep the window sits: its top and one side are in its own shade; a bar across it; curtains, blinds, somebody home
    '    float rev=(k==3)?0.0:1.0-smoothstep(0.0,.055,hi.y-q.y)*smoothstep(0.0,.05,q.x-lo.x); float bar=k==1?rect(q,vec2(.485,.24),vec2(.515,.80),e)+rect(q,vec2(.30,.50),vec2(.70,.53),e):k==2?rect(q,vec2(.49,.30),vec2(.51,.84),e):0.0; float cur=k==3?0.0:step(q.y,hi.y-(hi.y-lo.y)*r2*.55)*1.0; vec3 room=lamp*(.35+.65*smoothstep(lo.y,hi.y,q.y))*(.55+.45*cur)*(.7+.6*h1(floor(uv*vec2(3.0,2.0))+r1*40.0));',
    '    glass*=1.0-.6*rev; vec3 wc=mix(glass,vec3(.30,.27,.22)*(k==1?1.0:.6),sat(bar)); float gk=win*keep+avg*(1.0-keep); c=mix(wall,wc,gk); ro=mix(.88,k==3?.07:.13,gk*(1.0-sat(bar))); me=k==3?gk*.55:0.0; em+=room*lit*gk*(1.0-sat(bar))*(1.0-rev*.6)*(k==3?.55:k==2?1.5:1.15)*max(uLit,.12);',
    '    c*=.55+.45*smoothstep(0.0,7.0,uv.y); }',
    '  else if(k==14){ vec2 cell=vec2(5.2,4.2); vec2 id=floor(uv/cell), q=uv/cell-id, e=min(fw/cell,vec2(.4)); float r=h1(id+sd*17.0); float g=rect(q,vec2(.08,.10),vec2(.92,.70),e), sg=rect(q,vec2(.04,.76),vec2(.96,.95),e); vec3 hue=.5+.5*cos(6.283*(r+vec3(0.0,.33,.67))); vec3 warm=mix(vec3(1.0,.66,.32),hue,pp); float door=rect(q,vec2(.44,.0),vec2(.58,.70),e); c=mix(c,vec3(.03),g); ro=mix(.8,.12,g); float shut=step(.72+.2*uLit,r); em+=(1.0-shut)*uLit*(warm*g*(.5+.8*h1(floor(uv*vec2(2.2,1.6))+r*9.0))*(1.0-.6*door)*.9+hue*sg*pp*1.1); c=mix(c,mix(hue*.35,vec3(.08,.13,.11),1.0-pp),sg); c=mix(c,vec3(.22)*(.6+.4*step(.4,fract(uv.y*6.0))),g*shut); }',
    '  else if(k==4){ c*=.75+.5*n2; ro=.95; float s=smoothstep(.45,.75,n1); c=mix(c,c*.62,s*.6); }',
    '  else if(k==5){ float across=uv.x, w=pp; c*=.72+.36*n2; ro=.90; float dash=step(fract(uv.y/7.0),.45), ew=fw.x; float mid=(1.0-smoothstep(.07,.07+ew,abs(across)))*dash, ed=1.0-smoothstep(.06,.06+ew,abs(abs(across)-w+1.3)); float zy=abs(uv.y)-sd; float zeb=step(0.0,-zy)*0.0; c=mix(c,vec3(.55,.52,.42),sat(mid+ed*.55)*(.5+.5*n1)); float pud=smoothstep(.50,.62,n1); ro=mix(ro,mix(.34,.04,pud),uWetG); c*=1.0-uWetG*(.42+.25*pud); me=uWetG*pud*.25; }',
    '  else if(k==6){ vec2 s=uv/1.5; vec2 e=min(fwidth(s),vec2(.5)); vec2 q=fract(s); float j=1.0-rect(q,vec2(.02),vec2(.98),e); c*=.82+.3*h1(floor(s))*(1.0-smoothstep(.3,.8,e.x)); c*=1.0-.35*j*(1.0-smoothstep(.2,.7,e.x)); ro=mix(.9,.28,uWetG*smoothstep(.35,.6,n1)); c*=1.0-uWetG*.35; }',
    '  else if(k==7){ c*=.62+.8*n2; ro=.8; }',
    '  else if(k==8){ ro=.46; me=.55; c*=.8+.4*n2; c=mix(c,vec3(.17,.075,.035),smoothstep(.62,.85,n1)*pp); ro=mix(ro,.9,smoothstep(.62,.85,n1)*pp); }',
    '  else if(k==10){ ro=.95; c*=.8+.3*fract(uv.x*2.0+n2); }',
    '  else if(k==11){ vec2 w=uv*.06; float a=texture2D(tN,w+uTime*.012).r, b=texture2D(tN,w*1.7-uTime*.016).g; c=mix(c,c*1.6,a*b); ro=.05; me=.3; }',
    '  else if(k==13){ c*=.7+.55*n2; ro=.95; }',
    '  else { ro=.75; }',
    '}'].join('\n');
  TL.Geo.mat = function () {
    if (mt) return mt; mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); mt.userData.keep = true; mt.envMapIntensity = 1;
    mt.onBeforeCompile = function (sh) {
      sh.uniforms.uLit = U.uLit; sh.uniforms.uWetG = U.uWetG; sh.uniforms.uSnow = U.uSnow; sh.uniforms.uTime = U.uTime; sh.uniforms.tN = { value: TL.R.noise }; if (TL.R.light) TL.R.light(sh);
      sh.vertexShader = 'attribute vec4 aF; flat varying vec4 vF; varying vec2 vU; varying vec3 vNW; uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF=aF; vU=uv; vNW=mat3(modelMatrix)*objectNormal;\n#ifdef USE_INSTANCING\n vNW=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;\n#endif\n\n if(aF.x>9.5&&aF.x<10.5){ float s=sin(uTime*2.3+position.x*.7+position.z*.9); transformed+=normal*s*.10*clamp(uv.y,0.0,1.0); }');
      sh.fragmentShader = 'flat varying vec4 vF; varying vec2 vU; varying vec3 vNW; uniform float uLit,uWetG,uSnow,uTime; uniform sampler2D tN;\n#define sat(x) clamp(x,0.0,1.0)\n' + FR + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float sRo,sMe; vec3 sEm; surface(diffuseColor.rgb,sRo,sMe,sEm); { float up=smoothstep(.55,.85,normalize(vNW).y); float sn=uSnow*up*smoothstep(.25,.55,texture2D(tN,vU*.09).r+.1)*(vF.x>8.5&&vF.x<11.5?0.0:vF.x>4.5&&vF.x<5.5?.25:1.0); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),sn); sRo=mix(sRo,.85,sn); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=sRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sMe;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=sEm;');
    }; mt.customProgramCacheKey = function () { return 'tl-city'; }; return mt;
  };
})();
