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
  var cc = new T.Color(), cache = {}; function col(c) { return cache[c] || (cache[c] = TL.col(c)); } function half(x) { return T.DataUtils.toHalfFloat(x); }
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
    // leaves: a rough ball, lumpy, lit from above. Each corner knows how far it is from the middle (sd, pp), so that the vertex shader can find the middle again
    g.blob = function (x, y, z, r, ry, n, seed) { var s1 = sd, p1 = pp; n = n || 6; ry = ry || r; var rows = Math.max(3, Math.round(n * .7)), i, j, last = null, s0 = sc; for (i = 0; i <= rows; i++) { var v = i / rows * Math.PI, row = [], sy = Math.cos(v), sr = Math.sin(v); for (j = 0; j <= n; j++) { var a = (j % n) / n * Math.PI * 2 + (seed || 0), q = .82 + .36 * M.hash2((j % n) * 3.1 + (seed || 0) * 7, i * 5.7 + x); if (i === 0 || i === rows) q = .9; if (k === K.leaf) { sd = ry * q; pp = r * q; } row.push(vert(x + Math.sin(a) * sr * r * q, y + sy * ry * q, z + Math.cos(a) * sr * r * q, Math.sin(a) * sr, sy * .75 + .25, Math.cos(a) * sr, a * r, v * ry, .62 + .5 * (sy * .5 + .5))); } if (last) for (j = 0; j < n; j++) { if (i > 1) tri(last[j], row[j], last[j + 1]); if (i < rows) tri(last[j + 1], row[j], row[j + 1]); } last = row; } sc = s0; sd = s1; pp = p1; return g; };
    g.empty = function () { return !I.length; };
    // the finished shape, 40 bytes a corner (metres and texture metres whole; direction, colour and kind as short numbers). g.take() also empties g: the lists it
    // was built in are three times the size, and a city is a hundred of them
    g.geometry = function () {
      var b = new T.BufferGeometry(), n = P.length / 3, i, no = new Int8Array(n * 4), co = new Uint16Array(n * 4), f = new Uint16Array(n * 4); for (i = 0; i < n; i++) { for (var j = 0; j < 3; j++) { no[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, N[i * 3 + j])) * 127);   /* (1.05 came back round as -.97: the top of every tree faced down) */
        co[i * 4 + j] = Math.round(Math.min(1, C[i * 3 + j]) * 65535); } co[i * 4 + 3] = 65535; } for (i = 0; i < F.length; i++) f[i] = half(F[i]);
      b.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); b.setAttribute('normal', new T.BufferAttribute(no, 4, true)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); b.setAttribute('color', new T.BufferAttribute(co, 4, true)); b.setAttribute('aF', new T.Float16BufferAttribute(f, 4)); b.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); b.computeBoundingSphere(); return b; };
    g.take = function () { var b = I.length ? g.geometry() : null; P = N = U = C = F = I = null; return b; };
    g.mesh = function (o) { var m = new T.Mesh(g.geometry(), TL.Geo.mat()); m.castShadow = !(o && o.cast === false); m.receiveShadow = true; return m; }; return g;
  };
  TL.Geo.KIND = K;
  TL.Geo.join = function (l) { var n = 0, m = 0, a = 0, b = 0, o = new T.BufferGeometry(), k, i; l.forEach(function (g) { n += g.attributes.position.count; m += g.index.count; }); var ix = n > 65535 ? new Uint32Array(m) : new Uint16Array(m), at = l[0].attributes;
    for (k in at) { var s = at[k].itemSize, r = new at[k].array.constructor(n * s); a = 0; for (i = 0; i < l.length; i++) { r.set(l[i].attributes[k].array, a * s); a += l[i].attributes.position.count; } o.setAttribute(k, at[k].isFloat16BufferAttribute ? new T.Float16BufferAttribute(r, s) : new T.BufferAttribute(r, s, at[k].normalized)); }
    a = 0; l.forEach(function (g) { for (i = 0; i < g.index.count; i++) ix[b + i] = g.index.array[i] + a; a += g.attributes.position.count; b += g.index.count; }); o.setIndex(new T.BufferAttribute(ix, 1)); o.computeBoundingSphere(); return o; };

  // ------------------------------------------------------------------ the one material
  var U = TL.Geo.u = { uLit: { value: 1 }, uWetG: TL.R.wet, uSnow: { value: 0 }, uTime: { value: 0 }, uWave: { value: 0 }, uHero: { value: new T.Vector3() } }, mt = null;
  var FR = [
    'float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
    // a rectangle in a cell, soft by one screen dot; w: how much of the pattern can still be seen
    'float rect(vec2 q, vec2 lo, vec2 hi, vec2 e){ vec2 a=smoothstep(lo-e,lo+e,q)*(1.0-smoothstep(hi-e,hi+e,q)); return a.x*a.y; }',
    'void surface(inout vec3 c, inout float ro, inout float me, inout vec3 em){',
    // (every face is one kind all over, so only its own part is worked out; and of a wall with windows only the wall or only the window, except where they meet)
    '  int k=int(vF.x+.5); float sd=vF.y, pp=vF.z; me=0.0; ro=.86; if(k==9){ em=c*vF.w; c*=.25; ro=.4; return; }',
    '  vec2 uv=vU, fw=max(fwidth(uv),vec2(1e-4)); float n1=texture2D(tN,uv*.11+sd).r, n2=texture2D(tN,uv*.53).g;',
    '  c*=.86+.28*n1; em=c*vF.w;',
    '  if(k==1||k==2||k==3||k==12){',
    '    vec2 cell=k==1?vec2(2.9,3.7):k==2?vec2(2.5,3.2):k==3?vec2(1.7,3.9):vec2(3.0,3.5); if(pp>.5&&k!=3) cell.x*=1.35; vec2 id=floor(uv/cell), q=uv/cell-id, e=fw/cell; float keep=1.0-smoothstep(.32,.95,max(e.x,e.y)); e=min(e,vec2(.45));',
    '    vec2 lo=k==1?vec2(.30,.24):k==2?vec2(.10,.30):k==3?vec2(.035,.17):vec2(.25,.25), hi=k==1?vec2(.70,.80):k==2?vec2(.90,.84):k==3?vec2(.965,1.0):vec2(.75,.78); float win=rect(q,lo,hi,e), avg=(hi.x-lo.x)*(hi.y-lo.y), gk=win*keep+avg*(1.0-keep), blank=k==1?step(pp,1.5):1.0; gk*=blank;   // (brick with p 2 has no windows)\n',
    '    float r1=h1(id+sd*91.7), r2=h1(id*1.7+sd*37.1+3.0); vec3 wall=c, wc=vec3(0.0); float streak=k==2?texture2D(tN,uv*vec2(.31,.035)+sd).r:0.0;',
    '    if(gk<.998){',
    '    if(k==1){ vec2 be=fw*vec2(4.4,12.5); float bk=1.0-smoothstep(.25,.8,max(be.x,be.y)); if(bk>0.0){ vec2 b=uv*vec2(4.4,12.5); b.x+=.5*mod(floor(b.y),2.0); vec2 bf=fract(b); float mort=1.0-rect(bf,vec2(.05,.10),vec2(.95,.90),min(be,vec2(.4))); wall*=mix(1.0,mix(.84+.32*h1(floor(b)),1.28,mort*.55),bk); } wall*=.80+.34*n1;',
    '      if(keep>0.0){ float band=smoothstep(.0,.03,q.y-.965)+(1.0-smoothstep(.02,.05,q.y)); wall=mix(wall,wall*1.35+.03,band*keep*.45); float sill=rect(q,vec2(.26,.19),vec2(.74,.24),e)+rect(q,vec2(.26,.80),vec2(.74,.875),e); wall=mix(wall,vec3(.36,.33,.28)*(.8+.4*n2),sat(sill)*keep*blank); } }',
    '    else if(k==2){ wall*=.74+.5*n1; float str=step(.93,h1(vec2(id.x,sd*7.0))); wall=mix(wall,wall*.6,str); float slab=1.0-smoothstep(.10,.13,q.y); wall=mix(wall,wall*1.5+.02,slab*keep*.6); wall*=1.0-.38*smoothstep(.5,1.0,streak); float ac=rect(q,vec2(.58,.12),vec2(.84,.28),e)*step(.52,r2); wall=mix(wall,vec3(.42,.44,.45)*(.6+.4*step(.5,fract(uv.y*9.0))),ac*keep); }',
    '    else if(k==3) wall=mix(vec3(.62,.66,.64),c,.7);',
    '    }',
    '    if(gk>.002){ float lit=k==3?step(1.0-.30*uLit,h1(vec2(floor(id.x/4.0),id.y)+sd*9.0)):step(1.0-(k==2?.27:.34)*uLit,r1); vec3 glass=k==3?vec3(.10,.17,.19)*(.8+.4*c):vec3(.035,.045,.055);',
    '    if(k==3){ glass*=.72+.6*h1(id+sd*5.0); glass=mix(glass,glass*vec3(1.25,.95,.75),step(.8,sd)); float bl=step(.80,h1(id*1.3+sd*3.0)); glass=mix(glass,vec3(.40,.42,.40)*step(q.y,.35+.65*r1)+glass*step(.35+.65*r1,q.y),bl*.6); }',
    // how deep the window sits: its top and one side are in its own shade; a bar across it; curtains, blinds, somebody home
    '    float rev=(k==3)?0.0:1.0-smoothstep(0.0,.055,hi.y-q.y)*smoothstep(0.0,.05,q.x-lo.x), bar=k==1?rect(q,vec2(.485,.24),vec2(.515,.80),e)+rect(q,vec2(.30,.50),vec2(.70,.53),e):k==2?rect(q,vec2(.49,.30),vec2(.51,.84),e):0.0; bar=sat(bar);',
    '    glass*=1.0-.6*rev; wc=mix(glass,vec3(.30,.27,.22)*(k==1?1.0:.6),bar);',
    '    if(lit>0.0){ vec3 lamp=k==2?(r2<.62?mix(vec3(1.0,.56,.24),vec3(1.0,.80,.52),r2*1.6):r2<.82?vec3(.40,.80,.95):vec3(.95,.34,.50))*(.25+.95*h1(id*2.3+sd)):k==3?vec3(1.0,.86,.62):mix(vec3(1.0,.60,.25),vec3(1.0,.80,.48),r2);',
    '      float cur=k==3?0.0:step(q.y,hi.y-(hi.y-lo.y)*r2*.55); vec3 room=lamp*(.35+.65*smoothstep(lo.y,hi.y,q.y))*(.55+.45*cur)*(.7+.6*h1(floor(uv*vec2(3.0,2.0))+r1*40.0)); em+=room*gk*(1.0-bar)*(1.0-rev*.6)*(k==3?.55:k==2?1.5:1.15)*max(uLit,.12); }',
    '    ro=mix(.88,k==3?.07:.13,gk*(1.0-bar)); me=k==3?gk*.55:0.0; } else ro=.88;',
    '    c=mix(wall,wc,gk); c*=.55+.45*smoothstep(0.0,7.0,uv.y); }',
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
  // On Low the light on it is worked out more simply than three.js does for a standard material: the sky's light on a face once a corner and not once a dot
  // (faces are flat, so it comes to the same), and what mirrors only where something shines, on bare metal, and on the ground, which you see at a slant
  var LOW = ['vec3 gV = normalize( vViewPosition ), gD = diffuseColor.rgb * ( 1.0 - metalnessFactor ), gS = mix( vec3( .04 ), diffuseColor.rgb, metalnessFactor ), gI = ambientLightColor; float gR = max( roughnessFactor, .045 );', 'IncidentLight gL; bool gX = gR < .6 || metalnessFactor > .1 || vF.x > 3.5 && vF.x < 6.5;',
    '#if NUM_HEMI_LIGHTS > 0', 'gI += getHemisphereLightIrradiance( hemisphereLights[ 0 ], normal );', '#endif', '#if NUM_DIR_LIGHTS > 0', 'getDirectionalLightInfo( directionalLights[ 0 ], gL ); vec3 gN = saturate( dot( normal, gL.direction ) ) * gL.color; gI += gN;',
    'if ( gX && gN.r > 0.0 ) { vec3 gH = normalize( gL.direction + gV ); float a2 = gR * gR * gR * gR, nh = saturate( dot( normal, gH ) ), vh = saturate( dot( gV, gH ) ), d = nh * nh * ( a2 - 1.0 ) + 1.0; reflectedLight.directSpecular += gN * RECIPROCAL_PI * a2 / ( d * d ) / max( 4.0 * vh * vh * ( gR + .5 ), .1 ) * gS; }', '#endif',
    '#if NUM_POINT_LIGHTS > 0', 'for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) if ( pointLights[ i ].color.r + pointLights[ i ].color.b > 0.0 ) { getPointLightInfo( pointLights[ i ], - vViewPosition, gL ); gI += saturate( dot( normal, gL.direction ) ) * gL.color; }', '#endif',
    'reflectedLight.indirectDiffuse = ( gI + vIrr ) * RECIPROCAL_PI * gD * .96;', '#ifdef USE_ENVMAP', 'if ( gX ) { vec4 r = gR * vec4( -1.0, -.0275, -.572, .022 ) + vec4( 1.0, .0425, 1.04, -.04 ); float nv = saturate( dot( normal, gV ) ), a4 = min( r.x * r.x, exp2( -9.28 * nv ) ) * r.x + r.y; reflectedLight.indirectSpecular = getIBLRadiance( gV, normal, gR ) * ( gS * ( r.z - 1.04 * a4 ) + r.w + 1.04 * a4 ); }',
    'else reflectedLight.indirectSpecular = vIrr * RECIPROCAL_PI * ( gS * .55 + .02 );', '#endif'].join('\n');
  TL.Geo.mat = function () {
    if (mt) return mt; mt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); mt.userData.keep = true; mt.envMapIntensity = 1; var low = TL.R.qname === 'low' && !TL.R.q.shadow;
    mt.onBeforeCompile = function (sh) {
      sh.uniforms.uLit = U.uLit; sh.uniforms.uWetG = U.uWetG; sh.uniforms.uSnow = U.uSnow; sh.uniforms.uTime = U.uTime; sh.uniforms.uHero = U.uHero; sh.uniforms.tN = { value: TL.R.noise };
      sh.vertexShader = 'attribute vec4 aF; flat varying vec4 vF; varying vec2 vU; varying vec3 vNW; uniform float uTime; uniform vec3 uHero;\n' + (low ? 'varying vec3 vIrr;\n#ifdef USE_ENVMAP\nuniform float envMapIntensity; uniform mat3 envMapRotation; uniform samplerCube envMap;\n#endif\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF=aF; vU=uv; vNW=mat3(modelMatrix)*objectNormal;\n#ifdef USE_INSTANCING\n vNW=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;\n#endif\n' + (low ? ' vIrr=vec3(0.0);\n#ifdef USE_ENVMAP\n vIrr=PI*textureLod(envMap,envMapRotation*normalize(vNW),16.0).rgb*envMapIntensity;\n#endif\n' : '') + ' if(aF.x>9.5&&aF.x<10.5){ float s=sin(uTime*2.3+position.x*.7+position.z*.9); transformed+=normal*s*.10*clamp(uv.y,0.0,1.0); }' +
        // a treetop between the camera and the hero, or against the lens, draws itself in and grows back behind you: it used to fill the whole picture
        ' if(aF.x>6.5&&aF.x<7.5){ vF.y=0.0; if(aF.z>.01){ vec3 o=vec3(normal.x*aF.z,(normal.y-.25)*1.3333*aF.y,normal.z*aF.z), m=transformed-o, w=(modelMatrix*vec4(m,1.0)).xyz-cameraPosition, d=uHero-cameraPosition; float t=clamp(dot(w,d)/max(dot(d,d),.01),0.0,1.0), l=length(w-d*t), k=1.2*(1.0-t)*(1.0-t); transformed=m+o*smoothstep(aF.z*.6+k,aF.z*1.15+.2+k,l); } }');
      var f = 'flat varying vec4 vF; varying vec2 vU; varying vec3 vNW; uniform float uLit,uWetG,uSnow,uTime; uniform sampler2D tN;' + (low ? ' varying vec3 vIrr;' : '') + '\n#define sat(x) clamp(x,0.0,1.0)\n' + FR + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n float sRo,sMe; vec3 sEm; surface(diffuseColor.rgb,sRo,sMe,sEm); if(uSnow>0.0){ float up=smoothstep(.55,.85,normalize(vNW).y); vec2 dr=texture2D(tN,vU*.09).rg; float sn=uSnow*up*smoothstep(.25,.55,dr.r+.1)*(vF.x>8.5&&vF.x<11.5?0.0:vF.x>4.5&&vF.x<5.5?.25:1.0); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.45,.60),vec3(.58,.65,.76),dr.g),sn*.92); sRo=mix(sRo,.85,sn); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=sRo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sMe;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=sEm;');
      if (low) f = f.replace('#include <lights_physical_pars_fragment>', '').replace('#include <lights_physical_fragment>', '').replace('#include <lights_fragment_begin>', LOW).replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', ''); sh.fragmentShader = f;
    }; mt.customProgramCacheKey = function () { return 'tl-city' + (low ? 'L' : ''); }; return mt;
  };
})();
