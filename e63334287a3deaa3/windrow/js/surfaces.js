/* Leaf Sweep: what everything is made of. When the page opens, the graphics card draws one stack of close-up pictures
   (brick, boards, slate, plaster, grass, stone, soil, gravel, iron, bark, cloth...), each with its own bumps, and nearly
   every solid thing in every story is drawn with one material that picks its picture from the stack. No image files.
   - WR.surf.LAY: which picture is which (WR.Builder's `as('brick')` names one of these).
   - WR.surf.init(renderer, low) asks for the pictures; finish() draws them (just before the first frame).
   - skin() is the material for solid things, ground() for the ground, leaves() for sprays of leaves on cards, pane()
     for windows with a room behind the glass, water() for still water, and sky(mat) adds clouds to the painted sky.
   - look(L, sunDir) tells them the colours of the sky; tick(t) moves the wind, the water and the clouds.
   Colours here are linear light (what WR.lin gives). On Low the bumps are left out (`bumps(false)`). */
(function () {
  'use strict';
  var WR = window.WR = window.WR || {};

  /* ---------- drawing the stack ----------
     Each picture tiles. What is kept: r, g: which way the surface leans; b: how light it is (half is neutral);
     a: which of its two tints it leans to (for brick, under a tenth means mortar). */
  var HEAD = 'precision highp float;precision highp int;varying vec2 vUv;\n' +
    'uint hu(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v.x^(v.y>>3u);}\n' +
    'float h1(vec2 p){return float(hu(uvec2(ivec2(p)+8192))&0xffffffu)/16777215.0;}vec2 h2(vec2 p){return vec2(h1(p),h1(p+vec2(517.0,91.0)));}\n' +
    // value noise and layered noise that repeat every P
    'float vn(vec2 p,vec2 P){vec2 i=floor(p),f=p-i;f=f*f*(3.0-2.0*f);vec2 j=mod(i+1.0,P);i=mod(i,P);return mix(mix(h1(i),h1(vec2(j.x,i.y)),f.x),mix(h1(vec2(i.x,j.y)),h1(j),f.x),f.y);}\n' +
    'float fb(vec2 p,vec2 P,int n){float s=0.0,a=0.5,t=0.0;for(int k=0;k<n;k++){s+=a*vn(p,P);t+=a;p=p*2.0;P*=2.0;a*=0.5;}return s/t;}\n' +
    'float fb(vec2 p,float P,int n){return fb(p,vec2(P),n);}\n' +
    // cells: x how far to the nearest point, y how far to the edge between two, z that cell's own number
    'vec3 vo(vec2 p,vec2 P,float j){vec2 i=floor(p),f=p-i;float a=9.0,b=9.0,id=0.0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P);vec2 r=g+0.5+(h2(c+31.0)-0.5)*j-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+7.0);}else if(d<b)b=d;}a=sqrt(a);return vec3(a,sqrt(b)-a,id);}\n' +
    // the same with every other row shifted half a cell, like laid stones
    'vec3 vs(vec2 p,vec2 P,float j){vec2 i=floor(p),f=p-i;float a=9.0,b=9.0,id=0.0;for(int y=-1;y<=1;y++)for(int x=-2;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P);vec2 r=g+0.5+(h2(c+31.0)-0.5)*j-f;r.x+=0.5*mod(c.y,2.0);float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+7.0);}else if(d<b)b=d;}a=sqrt(a);return vec3(a,sqrt(b)-a,id);}\n' +
    'float sat(float x){return clamp(x,0.0,1.0);}\n' +
    // one blade per cell, several layers of them: the tallest wins
    'vec3 blades(vec2 uv,float N,float len,float wd,float sd){vec2 p=uv*N,i=floor(p);float top=0.0,shade=0.3,hue=0.5;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 c=i+vec2(x,y),cc=mod(c,N);vec2 r=h2(cc+sd),q=h2(cc+sd+61.0);float an=q.x*6.2832;vec2 d=vec2(cos(an),sin(an)),e=p-(c+r);float l=len*(0.6+0.8*q.y),t=sat(dot(e,d)/l);float bend=(r.x-0.5)*0.5*t*t*l;vec2 o=e-d*t*l-vec2(-d.y,d.x)*bend;float w=wd*(1.0-t*0.85),k=length(o);if(k<w){float hh=(0.25+0.75*t)*(0.6+0.4*r.y);if(hh>top){top=hh;shade=0.32+0.5*t+0.18*(1.0-k/w);hue=r.x;}}}return vec3(top,shade,hue);}\n' +
    'vec3 S(vec2 uv){float h=0.0,a=0.5,t=0.5;\n';
  var WOOD = 'float bi=mod(floor(uv.x*K),K),fx=fract(uv.x*K),r1=h1(vec2(bi,5.0)),r2=h1(vec2(bi,19.0));float w=vn(vec2(uv.x*6.0,uv.y*3.0+r1*8.0),vec2(6.0,3.0));float gr=vn(vec2(uv.x*96.0+w*5.0,uv.y*4.0),vec2(96.0,4.0))*0.55+vn(vec2(uv.x*192.0+w*7.0,uv.y*9.0),vec2(192.0,9.0))*0.45;' +
    'vec2 kc=vec2(0.3+0.4*r1,r2);vec2 kd=vec2((fx-kc.x)/K,abs(fract(uv.y-kc.y+0.5)-0.5));float kn=K>1.0?exp(-dot(kd*vec2(80.0,34.0),kd*vec2(80.0,34.0))):0.0;float rg=sin((uv.x*K*6.0+w*5.0+kn*9.0)*6.2832)*0.5+0.5;' +
    'float gp=K>1.0?smoothstep(0.0,0.05,min(fx,1.0-fx)):1.0;h=(gr*0.28+rg*0.12-kn*0.15)*gp+gp*0.75+r1*0.12;a=(0.34+0.17*gr+0.05*rg+0.10*r2)*mix(0.35,1.0,gp)-kn*0.16;t=K>1.0?r2:0.35+0.4*w;';
  var PICTURE = {
    brick: 'vec2 q=uv*vec2(6.0,16.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),6.0),r),f=fract(q);float n=fb(uv*40.0,40.0,3),g=fb(uv*96.0,96.0,2);vec2 d=min(f,1.0-f)*vec2(20.8,7.8);float e=min(d.x,d.y)-0.42-0.7*(n-0.45);float b=smoothstep(0.0,0.4,e);float r1=h1(id+3.0),r2=h1(id+71.0);' +
      'float pit=smoothstep(0.74,0.84,g)*0.25;h=b*(0.75+0.2*r1-pit)+0.12*g;a=mix(0.44+0.16*g,0.40+0.17*r1+0.16*(n-0.5)-0.12*pit+0.06*g,b);t=mix(0.0,0.28+0.72*r2,b);h*=0.9;',
    board: 'float K=8.0;' + WOOD,
    timber: 'float K=1.0;' + WOOD,
    slate: 'float r=floor(uv.y*8.0);float x=uv.x*6.0+mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(x),6.0),r),f=vec2(fract(x),fract(uv.y*8.0));float r1=h1(id+3.0),r2=h1(id+41.0);float n=fb(uv*vec2(40.0,24.0),vec2(40.0,24.0),3);float sd=min(f.x,1.0-f.x)*21.0,lo=f.y*15.6-0.7*(n-0.3)-r1*0.8;float gp=smoothstep(0.1,0.45,sd)*smoothstep(0.0,0.35,lo);' +
      'h=gp*(1.5-f.y+0.25*r1)+0.18*n;a=(0.36+0.2*r1+0.12*(n-0.5))*mix(0.4,1.0,gp)*(1.0-0.28*smoothstep(0.86,1.0,f.y));t=r2*0.75+0.25*n;',
    paint: 'float n=fb(uv*24.0,24.0,4),m=fb(uv*5.0+3.0,5.0,3);h=n*0.10+vn(uv*150.0,vec2(150.0))*0.05;a=0.46+0.05*(n-0.5)+0.10*(m-0.4);t=m;',
    render: 'float n=fb(uv*64.0,64.0,3),m=fb(uv*4.0,4.0,4),v=vo(uv*46.0,vec2(46.0),0.9).x;h=n*0.35+(1.0-v)*0.28;a=0.41+0.12*(n-0.5)+0.09*(m-0.4)+0.05*(0.5-v);float cr=abs(fb(uv*3.0+9.0,3.0,5)-0.5);float ck=smoothstep(0.006,0.0,cr)*smoothstep(0.45,0.6,m);h-=ck*0.3;a-=ck*0.06;t=m;',
    grass: 'vec3 g=blades(uv,30.0,1.7,0.17,3.0),k=blades(uv+0.37,22.0,1.8,0.19,40.0),w=blades(uv+0.71,38.0,1.6,0.21,90.0);float m=fb(uv*5.0,5.0,3);vec3 b=g;if(k.x*0.92>b.x)b=k;if(w.x*0.8>b.x)b=w;h=b.x*0.9;a=0.16+0.44*b.y*(0.75+0.25*b.x)+0.08*(m-0.5);if(b.x<=0.0)a=0.2+0.12*m;t=sat(b.z*0.65+m*0.55-0.08);',
    stone: 'float n=fb(uv*48.0,48.0,4),m=fb(uv*4.0,4.0,4),v=vo(uv*70.0,vec2(70.0),1.0).x;float pit=smoothstep(0.24,0.10,v)*smoothstep(0.62,0.8,vn(uv*17.0,vec2(17.0)));h=n*0.4-pit*0.3;a=0.42+0.16*(n-0.5)+0.2*(m-0.42)-pit*0.12;t=m*0.6+n*0.4;',
    soil: 'vec3 v=vo(uv*18.0+fb(uv*9.0,9.0,2),vec2(18.0),0.95),w=vo(uv*52.0,vec2(52.0),1.0);float n=fb(uv*30.0,30.0,4),m=fb(uv*5.0,5.0,3);float st=step(0.93,w.z)*smoothstep(0.45,0.2,w.x);h=(1.0-v.x)*0.8+(1.0-w.x)*0.35+n*0.55+st*0.4;a=0.26+0.24*(1.0-v.x)*n+0.16*(n-0.3)+0.10*(1.0-w.x)+st*0.28+0.1*(m-0.5);t=mix(m,0.1,st);',
    gravel: 'vec3 v=vo(uv*20.0,vec2(20.0),0.85),w=vo(uv*44.0+11.0,vec2(44.0),0.9);float n=fb(uv*70.0,70.0,2);float A=smoothstep(0.02,0.34,v.y)*step(0.3,v.z),B=smoothstep(0.02,0.3,w.y);float dA=sqrt(sat(1.0-v.x*v.x*2.2))*A,dB=sqrt(sat(1.0-w.x*w.x*2.2))*B*0.55;h=max(dA,dB)*1.5+n*0.06;float id=dA>dB?v.z:w.z;a=(0.24+0.36*id)*(0.45+0.6*max(dA,dB*1.5))+0.06*(n-0.5);t=fract(id*7.31);',
    metal: 'float s=vn(vec2(uv.x*12.0,uv.y*190.0),vec2(12.0,190.0)),n=fb(uv*40.0,40.0,3),m=fb(uv*6.0,6.0,4);float ru=smoothstep(0.56,0.72,m+0.12*(n-0.5));h=0.06*s+ru*(0.25+0.3*n);a=0.45+0.05*(s-0.5)+0.06*(m-0.5)-ru*0.13+ru*0.1*(n-0.5);t=mix(0.4,1.0,ru);',
    // field stones laid dry, in rough courses
    rubble: 'vec2 P=vec2(5.0,12.0);vec2 q=uv*P;float n=fb(uv*30.0,30.0,3);vec3 v=vs(q+vec2(0.12,0.35)*(n-0.5)+0.34*(vec2(vn(uv*vec2(5.0,8.0),vec2(5.0,8.0)),vn(uv*vec2(7.0,6.0)+0.5,vec2(7.0,6.0)))-0.5),P,0.86);float b=smoothstep(0.02,0.13,v.y);h=b*(0.8+0.4*fract(v.z*5.3))-v.x*0.3*b+0.35*n;a=mix(0.20,0.34+0.24*v.z+0.20*(n-0.5),b);t=fract(v.z*9.7);',
    bark: 'float w=fb(vec2(uv.x*5.0,uv.y*3.0),vec2(5.0,3.0),3);vec3 v=vo(vec2(uv.x*15.0+w*4.5,uv.y*3.0+w*0.9),vec2(15.0,3.0),0.95);float n=fb(uv*vec2(60.0,14.0),vec2(60.0,14.0),3),m=fb(uv*vec2(26.0,34.0),vec2(26.0,34.0),2);float b=smoothstep(0.0,0.55,v.y+0.10*(n-0.5));h=b*(1.0+0.35*(m-0.5))+n*0.55;a=0.29+0.15*b+0.22*(n-0.45)+0.08*(m-0.5);t=0.25+0.3*v.z+0.35*(m-0.3);',
    cloth: 'vec2 q=uv*56.0;float A=sin(q.x*6.2832)*0.5+0.5,B=sin(q.y*6.2832)*0.5+0.5;float ch=mod(floor(q.x)+floor(q.y),2.0);float n=fb(uv*14.0,14.0,4);h=mix(A,B,ch)*0.35+n*0.08;a=0.42+0.09*mix(A,B,ch)+0.05*(n-0.45);t=0.5+0.3*(n-0.5);',
    cobble: 'vec2 q=uv*8.0;float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),8.0),r),f=fract(q)-0.5;float n=fb(uv*40.0,40.0,3),r1=h1(id+5.0),r2=h1(id+77.0);vec2 e=abs(f)*2.0;float d=pow(pow(e.x,4.0)+pow(e.y,4.0),0.25)+0.16*(n-0.5);float b=smoothstep(0.96,0.80,d);h=b*(1.1-0.65*d*d+0.2*r1)+0.15*n;a=mix(0.2,0.36+0.2*r1+0.12*(n-0.5),b)*(0.75+0.25*smoothstep(1.0,0.5,d));t=r2;',
    // b how thick a cloud is, a a second, finer billow; also the noise the other shaders read
    cloud: 'vec2 w=vec2(fb(uv*4.0+3.0,4.0,4),fb(uv*4.0+vec2(1.0,2.0),4.0,4));a=fb(uv*4.0+w*1.7,4.0,7);t=fb(uv*9.0+w*3.0,9.0,5);h=0.0;',
    // squared blocks of stone in courses, 42 by 21 centimetres
    ashlar: 'vec2 q=uv*vec2(3.0,6.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5+(h1(vec2(r,4.0))-0.5)*0.36;vec2 id=vec2(mod(floor(q.x),3.0),r),f=fract(q);float n=fb(uv*48.0,48.0,4),m=fb(uv*9.0,9.0,3),r1=h1(id+13.0),r2=h1(id+57.0);vec2 d=min(f,1.0-f)*vec2(41.0,20.5);float e=min(d.x,d.y)-0.4-0.8*(n-0.45);float b=smoothstep(0.0,0.8,e);float pit=smoothstep(0.66,0.8,fb(uv*22.0+3.0,22.0,3));h=b*(0.75+0.2*r1)+0.30*n*b-pit*0.25*b;a=mix(0.25,0.37+0.15*r1+0.16*(n-0.5)+0.12*(m-0.5)-pit*0.08,b);t=mix(0.3,r2*0.7+0.3*m,b);',
    straw: 'vec3 g=blades(uv,24.0,1.9,0.12,5.0),k=blades(uv+0.31,19.0,1.9,0.11,44.0),w=blades(uv+0.63,31.0,1.9,0.14,83.0);vec3 b=g;if(k.x>b.x)b=k;if(w.x*0.85>b.x)b=w;h=b.x;a=0.17+0.42*b.y;t=b.z;'
  };
  var NAMES = Object.keys(PICTURE), NL = NAMES.length, LAY = {};
  NAMES.forEach(function (n, k) { LAY[n] = k; });
  // the second step: how the surface leans, from the heights either side
  var LEAN = 'precision highp float;uniform sampler2D tH;uniform float uN;varying vec2 vUv;void main(){float e=1.0/uN;vec3 c=texture2D(tH,vUv).rgb;float x=texture2D(tH,vUv+vec2(e,0.0)).r-texture2D(tH,vUv-vec2(e,0.0)).r,y=texture2D(tH,vUv+vec2(0.0,e)).r-texture2D(tH,vUv-vec2(0.0,e)).r;float k=uN/512.0*1.25;gl_FragColor=vec4(clamp(vec4(0.5-x*k,0.5-y*k,c.g,c.b),0.0,1.0));}';

  // values every material here shares
  var U = { tS: { value: null }, uHiS: { value: 1 }, uClk: { value: 0 }, uHorC: { value: new THREE.Color(0.8, 0.75, 0.6) }, uZenC: { value: new THREE.Color(0.1, 0.25, 0.55) }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(1, 0.9, 0.7) },
    tG: { value: null }, uG: { value: new THREE.Vector4(0, 0, 1, 1) }, uTC: { value: [] }, uTP: { value: [] }, uTQ: { value: [] }, uCl: { value: new THREE.Vector4(0.5, 0, 0, 0) }, uClC: { value: new THREE.Color(1, 1, 1) } };
  var MAXG = 8, i0; for (i0 = 0; i0 < MAXG; i0++) { U.uTC.value.push(new THREE.Vector3(1, 1, 1)); U.uTP.value.push(new THREE.Vector4(LAY.stone, 0.6, 0, 0)); U.uTQ.value.push(new THREE.Vector4()); }

  var rt = null, hr = null, mk = null, rdr = null, next = NL, size = 0;
  function init(renderer, low) {
    var n = low ? 256 : 512, vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
    if (size >= n) return; rdr = renderer; size = n; if (rt) rt.dispose();
    rt = new THREE.WebGLArrayRenderTarget(n, n, NL, { depthBuffer: false, stencilBuffer: false });
    var t = rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = low ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.generateMipmaps = false;
    if (hr) hr.dispose(); hr = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    if (!mk) {
      mk = { s: new THREE.Scene(), c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)) }; mk.s.add(mk.q);
      mk.m = NAMES.map(function (nm) { return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: HEAD + PICTURE[nm] + '\nreturn vec3(h,a,t);}\nvoid main(){gl_FragColor=vec4(S(vUv),1.0);}', depthTest: false, depthWrite: false, toneMapped: false }); });
      mk.l = new THREE.ShaderMaterial({ uniforms: { tH: { value: null }, uN: { value: n } }, vertexShader: vs, fragmentShader: LEAN, depthTest: false, depthWrite: false, toneMapped: false });
      [mk.l].concat(mk.m).forEach(function (m) { mk.q.material = m; renderer.compile(mk.s, mk.c); });   // the driver can get on with these while the garden is built
    }
    mk.l.uniforms.uN.value = n; mk.l.uniforms.tH.value = hr.texture; next = 0; U.tS.value = t;
  }
  function one() {
    var k = next++, old = rdr.getRenderTarget(); mk.q.material = mk.m[k]; rdr.setRenderTarget(hr); rdr.render(mk.s, mk.c);
    if (k === NL - 1) rt.texture.generateMipmaps = true;   // the smaller copies are made once, after the last picture
    mk.q.material = mk.l; rdr.setRenderTarget(rt, k); rdr.render(mk.s, mk.c); rdr.setRenderTarget(old);
  }
  function finish() { while (next < NL) one(); }
  /* The same, a little at a time while the title is up, so that opening the page does not freeze: call it once a frame
     until it says false. It draws the pictures whose shaders the graphics driver has finished with, then waits for the
     shaders of the garden itself. late: stop waiting. */
  function built(m) { var P = rdr.properties.get(m).currentProgram; return !P || !P.isReady || P.isReady(); }
  var asked = false;
  function more(scene, camera, late) {
    if (!rdr) return false; var t = performance.now();
    while (next < NL) { if (!late && !(built(mk.l) && built(mk.m[next]))) return true; one(); if (next < NL && performance.now() - t > 6) return true; }
    if (late) return false; if (!asked) { asked = true; rdr.compile(scene, camera); return true; } var ok = true; scene.traverse(function (o) { if (ok && o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (!built(m)) ok = false; }); }); return !ok;
  }
  function redo() { if (rt) next = 0; finish(); }   // after the browser has lost and given back the graphics card

  /* ---------- the material for every solid thing ----------
     Lit by three's own Lambert model (sun, sky, shadows), with the picture's bumps, tints and shine added. Walls
     darken a little at the foot, where they meet the ground (every story is flat, at height 0), and old masonry
     carries moss low down and on its flat tops. */
  var VDEF = 'attribute float aL;varying float vL;varying vec2 vUvS;varying vec3 vWs;varying vec3 vWn;\n#include <common>',
    VSET = '#include <project_vertex>\nvL=aL;vUvS=uv;\n#ifdef USE_INSTANCING\nmat4 wm_=modelMatrix*instanceMatrix;\n#else\nmat4 wm_=modelMatrix;\n#endif\nvWs=(wm_*vec4(transformed,1.0)).xyz;vWn=mat3(wm_)*objectNormal;',
    FDEF = 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform float uHiS;uniform vec3 uHorC,uZenC;varying float vL;varying vec2 vUvS;varying vec3 vWs;varying vec3 vWn;float glo_=0.0;vec4 s_=vec4(0.5);\n' +
      'vec3 lean(vec3 N,vec3 P,vec2 uv,vec2 n){vec3 q0=dFdx(P),q1=dFdy(P);vec2 a=dFdx(uv),b=dFdy(uv);vec3 A=cross(q1,N),B=cross(N,q0);vec3 T=A*a.x+B*b.x,K=A*a.y+B*b.y;float d=max(dot(T,T),dot(K,K));float s=d<1e-20?0.0:inversesqrt(d);float z=sqrt(max(0.05,1.0-min(0.95,dot(n,n))));return normalize(T*(n.x*s)+K*(n.y*s)+N*z);}\n#include <common>';
  function is(n) { return '(La>' + (LAY[n] - 0.5).toFixed(1) + '&&La<' + (LAY[n] + 0.5).toFixed(1) + ')'; }
  function lay(n) { return LAY[n].toFixed(1); }
  var FCOL = '#include <color_fragment>\nfloat La=floor(vL+0.5);s_=texture(tS,vec3(vUvS,La));vec3 c_=diffuseColor.rgb;float li_=s_.b*2.12;li_*=li_;\n' +
    'if(' + is('brick') + '){float mo=1.0-smoothstep(0.03,0.2,s_.a),k=clamp((s_.a-0.28)/0.72,0.0,1.0);vec3 br=c_*mix(vec3(0.60,0.60,0.66),vec3(1.36,1.12,0.94),k);c_=mix(br,vec3(0.44,0.39,0.32)*(0.45+1.4*dot(c_,vec3(0.4,0.5,0.1))),0.88*mo);}' +
    'else if(' + is('slate') + ')c_*=mix(vec3(0.70,0.80,0.94),vec3(1.32,1.06,0.82),s_.a);' +
    'else if(' + is('metal') + '){float ru=smoothstep(0.58,0.98,s_.a)*smoothstep(0.50,0.72,texture(tS,vec3(vUvS*0.23+0.4,' + lay('render') + ')).a);c_=mix(c_,vec3(0.16,0.055,0.02),ru*0.55);glo_=0.40*(1.0-ru);li_=mix(1.0+(li_-1.0)*0.25,li_,ru);}' +
    'else if(' + is('render') + '){c_*=mix(vec3(0.95,0.96,1.0),vec3(1.06,1.01,0.95),s_.a);li_=1.0+(li_-1.0)*0.5;}' +
    'else if(' + is('grass') + '){c_*=mix(vec3(0.74,1.0,0.66),vec3(1.46,1.16,0.66),s_.a);c_*=0.72+0.6*texture(tS,vec3(vUvS*0.13,' + lay('render') + ')).a;}' +
    'else c_*=mix(vec3(0.86,0.90,1.0),vec3(1.14,1.0,0.85),s_.a);' +
    'if(' + is('paint') + ')glo_=0.10;c_*=li_;\n';
  // weather: only on things standing in the garden
  var FWEA = 'float up_=1.0-abs(normalize(vWn).y);{vec4 nz_=texture(tS,vec3(vec2(vWs.x+vWs.z*0.8,vWs.y*0.8+vWs.z*0.33)*0.16,' + lay('cloud') + '));float ma_=(' + ['brick', 'stone', 'rubble', 'ashlar', 'render', 'cobble'].map(is).join('||') + ')?1.0:0.0;' +
    'c_*=mix(1.0,0.80+0.42*nz_.b,' + is('render') + '?0.45:1.0);float lo_=exp(-max(vWs.y,0.0)*1.9)*step(-0.3,vWs.y);' +
    'float ms_=ma_*smoothstep(0.50,0.72,nz_.a*0.62+lo_*0.36*up_+(1.0-up_)*0.16*step(0.0,vWn.y));c_=mix(c_,vec3(0.075,0.105,0.028)*(0.6+li_*0.6),ms_*0.62);' +
    'c_*=mix(1.0,1.0-0.52*exp(-max(vWs.y,0.0)*5.0)*step(-0.3,vWs.y),up_);}\n';
  var FNOR = '#include <normal_fragment_maps>\nif(uHiS>0.5){vec2 nn_=(s_.rg-0.5)*(vL<0.5?1.25:abs(vL-' + lay('render') + ')<0.5?0.8:2.0);normal=lean(normal,-vViewPosition,vUvS,nn_);}\n',
    // a little of the sky in anything smooth, most at a low angle
    FEM = '#include <emissivemap_fragment>\nif(glo_>0.0){vec3 vd_=normalize(vViewPosition);float f_=pow(1.0-max(dot(normal,vd_),0.0),4.0);vec3 rw_=(vec4(reflect(-vd_,normal),0.0)*viewMatrix).xyz;totalEmissiveRadiance+=mix(uHorC,uZenC,clamp(rw_.y,0.0,1.0))*glo_*(0.08+0.92*f_)*smoothstep(-0.35,0.25,rw_.y)*0.5;}\n';
  function wire(sh) { ['tS', 'uHiS', 'uHorC', 'uZenC', 'uClk', 'uSunD', 'uSunC', 'tG', 'uG', 'uTC', 'uTP', 'uTQ', 'uCl', 'uClC'].forEach(function (k) { sh.uniforms[k] = U[k]; }); }
  function patch(m, key, fn) { m.onBeforeCompile = function (sh) { wire(sh); fn(sh); }; m.customProgramCacheKey = function () { return 'lsw' + key; }; return m; }
  function swap(s, list) { for (var k = 0; k < list.length; k += 2) { if (s.indexOf(list[k]) < 0) throw new Error('Leaf Sweep: this three.js has no ' + list[k]); s = s.replace(list[k], list[k + 1]); } return s; }
  // o: { hand: held in front of the camera, so no weather; side; two: seen from both sides }
  function skin(o) {
    o = o || {};
    return patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: o.two ? THREE.DoubleSide : THREE.FrontSide }), 'skin' + (o.hand ? 1 : 0), function (sh) {
      sh.vertexShader = swap(sh.vertexShader, ['#include <common>', VDEF, '#include <project_vertex>', VSET]);
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', FDEF, '#include <color_fragment>', FCOL + (o.hand ? '' : FWEA) + 'diffuseColor.rgb=c_;\n', '#include <normal_fragment_maps>', FNOR, '#include <emissivemap_fragment>', FEM]);
    });
  }

  /* ---------- the ground ----------
     One material for all of it. A small picture of the grid (one texel a cell) says which kind of ground is where and
     how close the nearest wall is; each kind has a picture, a size, a colour and perhaps slabs or planks. Where a soft
     kind (grass, gravel, soil) meets another, the line wanders; two hard ones keep it straight.
     ground({ far: true }) is the country beyond the walls: pasture near by, a patchwork of fields farther off. */
  var KINDS = {
    lawn: { lay: 'grass', scale: 0.62, color: '#6f9444', soft: 1, stripe: 0.10 }, pave: { lay: 'stone', scale: 0.5, color: '#b3a994', slab: [0.92, 0.56] }, deck: { lay: 'timber', scale: 1.3, color: '#a8794a', slab: [2.4, 0.145], plank: 1 }, gravel: { lay: 'gravel', scale: 0.8, color: '#cbb98f', soft: 1 },
    turf: { lay: 'grass', scale: 0.55, color: '#869552', soft: 1 }, meadow: { lay: 'grass', scale: 0.42, color: '#8b9a4c', soft: 1 }, field: { lay: 'grass', scale: 0.36, color: '#a3954f', soft: 1 }, cobble: { lay: 'cobble', scale: 0.85, color: '#97917f' }, flag: { lay: 'stone', scale: 0.55, color: '#a39a88', slab: [0.74, 0.62] },
    board: { lay: 'timber', scale: 1.3, color: '#8f6a44', slab: [2.2, 0.19], plank: 1 }, soil: { lay: 'soil', scale: 0.55, color: '#6b4c33', soft: 1 }, path: { lay: 'soil', scale: 0.5, color: '#a58d68', soft: 1 }, water: { lay: 'stone', scale: 0.5, color: '#4a4a3a' }
  };
  // grounds: the plan's list; each takes KINDS[g.surf || g.tex || g.id] and may change its colour (`tint`)
  function lay2(grounds, lin) {
    grounds.slice(0, MAXG).forEach(function (g, k) {
      var K = KINDS[g.surf || (typeof g.tex === 'string' ? g.tex : g.id)] || KINDS.pave, c = lin(g.tint || K.color), s = K.slab || [0, 0];
      U.uTC.value[k].set(c.r, c.g, c.b); U.uTP.value[k].set(LAY[K.lay], K.scale, s[0], s[1]); U.uTQ.value[k].set(K.soft ? 1 : 0, K.stripe || 0, K.plank || 0, 0);
    });
  }
  // the picture of the grid: r what kind, g how open the spot is
  function gridMap() {
    var GW = WR.GW, GH = WR.GH, n = GW * GH, D = new Float32Array(n), d = new Uint8Array(n * 4), x, z, i, p;
    for (i = 0; i < n; i++) D[i] = WR.solid[i] && !WR.gateCell[i] ? 0 : 9;
    for (p = 0; p < 2; p++) {
      for (z = 0; z < GH; z++) for (x = 0; x < GW; x++) { i = z * GW + x; if (x) D[i] = Math.min(D[i], D[i - 1] + 1); if (z) D[i] = Math.min(D[i], D[i - GW] + 1); if (x && z) D[i] = Math.min(D[i], D[i - GW - 1] + 1.4); }
      for (z = GH - 1; z >= 0; z--) for (x = GW - 1; x >= 0; x--) { i = z * GW + x; if (x < GW - 1) D[i] = Math.min(D[i], D[i + 1] + 1); if (z < GH - 1) D[i] = Math.min(D[i], D[i + GW] + 1); if (x < GW - 1 && z < GH - 1) D[i] = Math.min(D[i], D[i + GW + 1] + 1.4); }
    }
    for (i = 0; i < n; i++) { d[i * 4] = WR.gtype[i]; d[i * 4 + 1] = D[i] <= 0 ? 90 : D[i] < 1.5 ? 176 : D[i] < 2.6 ? 224 : D[i] < 3.7 ? 244 : 255; d[i * 4 + 3] = 255; }
    var t = new THREE.DataTexture(d, GW, GH, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    if (U.tG.value) U.tG.value.dispose(); U.tG.value = t; U.uG.value.set(WR.X0, WR.Z0, GW, GH);
  }
  function ground(o) {
    o = o || {}; var far = !!o.far, C = lay('cloud');
    return patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'ground' + (far ? 1 : 0), function (sh) {
      sh.vertexShader = swap(sh.vertexShader, ['#include <common>', 'varying vec3 vWs;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;']);
      var col = far ?
        'float big_=n1_.b;float ds_=length(pw_-cameraPosition.xz);vec2 fp_=(pw_+(n0_.ba-0.5)*26.0)/vec2(58.0,44.0);vec2 fi_=floor(fp_),ff_=fract(fp_);float fh_=ht_(fi_),fk_=ht_(fi_+5.1);float fm_=smoothstep(52.0,74.0,length(pw_));' +
        'vec3 fc_=fh_<0.42?c_*(0.80+0.5*fk_):fh_<0.66?vec3(0.42,0.31,0.10)*(0.8+0.4*fk_):fh_<0.82?vec3(0.20,0.27,0.07):vec3(0.155,0.10,0.055);' +   // pasture, stubble, a late crop, plough
        'float he_=min(min(ff_.x,1.0-ff_.x)*58.0,min(ff_.y,1.0-ff_.y)*44.0);fc_=mix(vec3(0.045,0.065,0.02),fc_,smoothstep(0.8,1.7,he_-n1_.a));c_=mix(c_,fc_,fm_);' +
        's_=texture(tS,vec3(pw_*0.42,' + lay('grass') + '));float li_=s_.b*2.2;c_*=mix(1.0,li_*li_,1.0-0.7*smoothstep(20.0,90.0,ds_))*(0.72+0.62*big_)*mix(vec3(0.9,1.0,0.8),vec3(1.15,1.02,0.8),n1_.a);lean_=(s_.rg-0.5)*1.4;' :
        'vec2 gp_=(pw_-uG.xy)/0.25,gu_=gp_/uG.zw;ivec2 mx_=ivec2(uG.zw)-1;vec2 wv_=((n1_.ba-0.5)*0.9+(n2_.ab-0.5)*0.5)/0.25;' +
        'int t0_=int(texelFetch(tG,clamp(ivec2(floor(gp_)),ivec2(0),mx_),0).r*255.0+0.5),t1_=int(texelFetch(tG,clamp(ivec2(floor(gp_+wv_*0.62)),ivec2(0),mx_),0).r*255.0+0.5);' +
        't0_=clamp(t0_,0,' + (MAXG - 1) + ');t1_=clamp(t1_,0,' + (MAXG - 1) + ');int ty_=max(uTQ[t0_].x,uTQ[t1_].x)>0.5?t1_:t0_;float ao_=texture(tG,gu_).g;vec4 tp_=uTP[ty_],tq_=uTQ[ty_];c_=uTC[ty_];' +
        // slabs and planks: each one shifted, toned and tilted a little on its own, with a joint between them
        'vec2 uv_=pw_*tp_.y;if(tq_.z>0.5)uv_=uv_.yx;vec2 dx_=dFdx(uv_),dy_=dFdy(uv_);float j_=0.0;vec2 bv_=vec2(0.0);if(tp_.z>0.0){vec2 q_=pw_/tp_.zw;float rw_=floor(q_.y);q_.x+=mod(rw_,2.0)*0.5+(ht_(vec2(rw_,3.0))-0.5)*0.24;vec2 id_=floor(q_),f_=q_-id_-0.5,e_=(0.5-abs(f_))*tp_.zw;float ed_=min(e_.x,e_.y),h_=ht_(id_),h2_=ht_(id_+7.3);uv_+=vec2(h_,h2_)*7.0;' +
          'float w_=tq_.z>0.5?0.003:0.0055+0.006*n2_.b,fw_=max(1e-4,length(vec2(length(dFdx(pw_)),length(dFdy(pw_)))));j_=clamp((w_-ed_)/fw_+0.5,0.0,1.0)*min(1.0,w_*2.0/fw_);float be_=smoothstep(w_+0.016,w_,ed_)*(1.0-j_)*smoothstep(0.03,0.008,fw_);bv_=(e_.x<e_.y?vec2(sign(f_.x),0.0):vec2(0.0,sign(f_.y)))*be_*0.6+(vec2(h_,h2_)-0.5)*0.05;c_*=(0.80+0.40*h_)*mix(vec3(1.04,1.0,0.94),vec3(0.95,1.0,1.05),h2_);}' +
        's_=textureGrad(tS,vec3(uv_,tp_.x),dx_,dy_);lean_=(s_.rg-0.5)*2.0;if(tq_.z>0.5)lean_=lean_.yx;lean_=lean_*(1.0-j_)+bv_;float li_=s_.b*2.12;li_*=li_;float gr_=abs(tp_.x-' + lay('grass') + ')<0.5?1.0:0.0;' +
        'float mac_=(0.70+0.62*n0_.b)*(0.86+0.28*n1_.a);' +
        // grass: greener and drier patches, and stripes where it has been mown
        'if(gr_>0.5){c_*=mix(vec3(0.80,0.98,0.66),vec3(1.60,1.14,0.70),clamp(s_.a*0.55+n0_.a*0.9-0.24,0.0,1.0))*li_*1.10;c_*=1.0+tq_.y*clamp(sin(pw_.x*2.85)*5.0,-1.0,1.0);}else c_*=mix(vec3(0.86,0.91,1.0),vec3(1.16,1.0,0.84),s_.a)*li_;' +
        'c_*=mac_;c_=mix(c_,c_*0.22+vec3(0.018,0.026,0.006)*smoothstep(0.42,0.62,n1_.b)*step(0.2,tp_.w),j_*0.9);' +   // the joints: dark grit, with moss where it stays damp
        'if(tp_.z>0.0&&tq_.z<0.5)c_=mix(c_,vec3(0.07,0.10,0.026)*li_,0.55*smoothstep(0.60,0.74,n1_.a*0.6+n0_.a*0.4+(1.0-ao_)*0.30));' +
        'c_*=ao_*ao_;';
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform sampler2D tG;uniform vec4 uG;uniform vec3 uTC[' + MAXG + '];uniform vec4 uTP[' + MAXG + '],uTQ[' + MAXG + '];uniform float uHiS;varying vec3 vWs;vec2 lean_=vec2(0.0);vec4 s_=vec4(0.5);float ht_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n#include <common>',
        '#include <color_fragment>', '#include <color_fragment>\nvec2 pw_=vWs.xz;vec4 n0_=texture(tS,vec3(pw_*0.021,' + C + ')),n1_=texture(tS,vec3(pw_*0.093+0.37,' + C + ')),n2_=texture(tS,vec3(pw_*0.61+0.11,' + C + '));vec3 c_=diffuseColor.rgb;' + col + 'diffuseColor.rgb=c_;\n',
        '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uHiS>0.5)normal=normalize(normal+(viewMatrix*vec4(lean_.x,0.0,lean_.y,0.0)).xyz*0.85);\n']);
    });
  }

  /* ---------- leaves on cards ----------
     Sprays of leaves drawn on flat cards: eight pictures in one (0 a branch of broad leaves, 1 a clipped hedge, 2 fern,
     3 long grass, 4 a thin autumn twig, 5 ivy, 6 petals, 7 yew). Grey, so each card is tinted by its own colour. */
  var leafT = null, TILE = { broad: 0, hedge: 1, fern: 2, grass: 3, twig: 4, ivy: 5, petal: 6, yew: 7 };
  function leafTex() {
    if (leafT) return leafT;
    var N = 256, c = document.createElement('canvas'), x, r = (function (a) { return function () { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(4711), k, j; c.width = N * 4; c.height = N * 2; x = c.getContext('2d', { willReadFrequently: true });
    function grey(v) { v = Math.max(0, Math.min(255, v)); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
    function leaf(px, py, an, l, w, v) {
      x.save(); x.translate(px, py); x.rotate(an); var g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, grey(v * 0.80)); g.addColorStop(0.49, grey(v)); g.addColorStop(0.51, grey(v * 0.88)); g.addColorStop(1, grey(v * 0.70)); x.fillStyle = g;
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.35, -w * 1.25, l, 0); x.quadraticCurveTo(l * 0.35, w * 1.25, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.95, 0); x.stroke(); x.restore();
    }
    // a lobed leaf, like a maple's or ivy's: n points round it
    function lobed(px, py, an, s, v, n) {
      x.save(); x.translate(px, py); x.rotate(an); x.fillStyle = grey(v); x.beginPath(); for (var i = 0; i <= n * 2; i++) { var a = -2.7 + i / (n * 2) * 5.4, q = i % 2 ? s * (1 - 0.18 * Math.abs(a) / 2.7) * (i === n ? 1.15 : 1) : s * 0.52; if (i) x.lineTo(Math.cos(a) * q, Math.sin(a) * q); else x.moveTo(Math.cos(a) * q, Math.sin(a) * q); } x.lineTo(-s * 0.3, 0); x.closePath(); x.fill();
      x.fillStyle = 'rgba(0,0,0,0.14)'; x.beginPath(); x.moveTo(-s * 0.3, 0); x.lineTo(s, 0); x.lineTo(Math.cos(1.2) * s * 0.7, Math.sin(1.2) * s * 0.7); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 1; [-1.2, 0, 1.2].forEach(function (a) { x.beginPath(); x.moveTo(-s * 0.3, 0); x.lineTo(Math.cos(a) * s * 0.75, Math.sin(a) * s * 0.75); x.stroke(); }); x.restore();
    }
    function tile(t, f) { var tx = t % 4, ty = t >> 2; x.save(); x.beginPath(); x.rect(tx * N, ty * N, N, N); x.clip(); x.translate(tx * N, ty * N); f(); x.restore(); }
    function branch(n, rmin, rr, fn) { var L = [], k2, j2; for (k2 = 0; k2 < n; k2++) { var a = k2 / n * 6.283 + r() * 0.5, len = rmin + r() * rr; x.strokeStyle = 'rgb(92,84,74)'; x.lineWidth = 3; x.beginPath(); x.moveTo(N / 2, N / 2); x.lineTo(N / 2 + Math.cos(a) * len, N / 2 + Math.sin(a) * len); x.stroke(); for (j2 = 1; j2 < 6; j2++) { var t = j2 / 5, bx = N / 2 + Math.cos(a) * len * t, by = N / 2 + Math.sin(a) * len * t; L.push([bx, by, a + 0.9 + r() * 0.4], [bx, by, a - 0.9 - r() * 0.4]); } L.push([N / 2 + Math.cos(a) * len, N / 2 + Math.sin(a) * len, a]); } L.sort(function () { return r() - 0.5; }); L.forEach(fn); }
    tile(0, function () { branch(7, 66, 34, function (q) { if (r() < 0.55) lobed(q[0] + Math.cos(q[2]) * 14, q[1] + Math.sin(q[2]) * 14, q[2], 15 + r() * 7, 135 + r() * 110, 5); else leaf(q[0], q[1], q[2], 26 + r() * 12, 8 + r() * 4, 140 + r() * 105); }); });
    tile(1, function () { for (k = 0; k < 230; k++) { var a = r() * 6.283, d = Math.sqrt(r()) * 104; leaf(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, r() * 6.283, 13 + r() * 8, 4.5 + r() * 2.5, 110 + 135 * Math.min(1, k / 230 + r() * 0.2)); } });
    tile(2, function () { for (k = 0; k < 9; k++) { var a = -1.57 + (k - 4) * 0.3 + r() * 0.1, len = 100 + r() * 36, px = N / 2 + (k - 4) * 3, py = N - 14; for (j = 0; j < 17; j++) { var t = j / 16, b = a + (k - 4) * 0.1 * t, qx = px + Math.cos(b) * len * t * 1.2, qy = py + Math.sin(b) * len * t * 1.45, s = (1 - t * 0.8) * 24; leaf(qx, qy, b + 1.15, s, 3.6, 140 + t * 90); leaf(qx, qy, b - 1.15, s, 3.6, 130 + t * 90); } } });
    tile(3, function () { for (k = 0; k < 46; k++) { var px = 30 + r() * 196, h = 110 + r() * 125, ln = (r() - 0.5) * 90, v = 120 + r() * 120, w = 3 + r() * 3, g = x.createLinearGradient(0, N, 0, N - h); g.addColorStop(0, grey(v * 0.45)); g.addColorStop(1, grey(v)); x.fillStyle = g; x.beginPath(); x.moveTo(px - w, N); x.quadraticCurveTo(px - w * 0.5 + ln * 0.2, N - h * 0.6, px + ln, N - h); x.quadraticCurveTo(px + w * 0.7 + ln * 0.2, N - h * 0.55, px + w, N); x.fill(); } });
    tile(4, function () { branch(5, 78, 34, function (q) { if (r() < 0.62) leaf(q[0], q[1], q[2], 22 + r() * 10, 6.5 + r() * 3.5, 135 + r() * 110); }); });
    tile(5, function () { for (k = 0; k < 74; k++) { var a = r() * 6.283, d = Math.sqrt(r()) * 100; lobed(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, 1.57 + (r() - 0.5) * 1.2, 12 + r() * 9, 105 + 130 * Math.min(1, k / 74 + r() * 0.25), 3); } });
    tile(6, function () { for (j = 3; j >= 0; j--) for (k = 0; k < 7; k++) { var a = k / 7 * 6.283 + j * 0.45, d = 18 + j * 19; x.save(); x.translate(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d); x.rotate(a); var g = x.createRadialGradient(-16, 0, 4, 0, 0, 40); g.addColorStop(0, grey(120 + j * 12)); g.addColorStop(1, grey(205 + j * 14 + r() * 16)); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 30 + j * 3, 27 + j * 3, 0, 0, 6.3); x.fill(); x.restore(); } });
    tile(7, function () { for (k = 0; k < 15; k++) { var a = k / 15 * 6.283 + r() * 0.3, len = 82 + r() * 34; for (j = 2; j < 19; j++) { var t = j / 19, qx = N / 2 + Math.cos(a) * len * t, qy = N / 2 + Math.sin(a) * len * t, s = 17 * (1 - t * 0.5); leaf(qx, qy, a + 0.8, s, 1.9, 105 + t * 120); leaf(qx, qy, a - 0.8, s, 1.9, 95 + t * 120); } } });
    // see-through texels keep a leaf's grey, so edges do not go dark when the picture is seen small
    var d = x.getImageData(0, 0, N * 4, N * 2).data, out = new Uint8Array(d.length); for (k = 0; k < d.length; k += 4) { var al = d[k + 3], on = al > 8; out[k] = on ? d[k] : 165; out[k + 1] = on ? d[k + 1] : 165; out[k + 2] = on ? d[k + 2] : 165; out[k + 3] = al; }
    leafT = new THREE.DataTexture(out, N * 4, N * 2, THREE.RGBAFormat); leafT.generateMipmaps = true; leafT.minFilter = THREE.LinearMipmapLinearFilter; leafT.magFilter = THREE.LinearFilter; leafT.anisotropy = 4; leafT.needsUpdate = true; return leafT;
  }
  // three keeps these texels as numbers, so squaring them here does what an sRGB picture would
  var LEAF_COL = '#include <map_fragment>\n{float g_=sampledDiffuseColor.g;diffuseColor.rgb*=g_*g_*1.75/max(g_,0.02);}\n',
    // the leaves of a far-off card stay as thick as they look close up
    LEAF_CUT = '{float lo_=max(0.0,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*512.0));diffuseColor.a*=1.0+0.34*lo_;}\n#include <alphatest_fragment>',
    // lit as part of the round shape they belong to (their normals point out from its middle), with the sun coming through
    LEAF_NOR = '#include <normal_fragment_maps>\nnormal=normalize(vNormal);',
    LEAF_SUN = '#include <aomap_fragment>\n#if NUM_DIR_LIGHTS > 0\n{float bl_=pow(max(0.0,-dot(normalize(vViewPosition),directionalLights[0].direction)),3.0);float th_=0.5+0.5*dot(normal,directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(bl_*0.42+0.10*th_);}\n#endif';
  function leafFrag(s) { return swap(s, ['#include <map_fragment>', LEAF_COL, '#include <alphatest_fragment>', LEAF_CUT, '#include <normal_fragment_maps>', LEAF_NOR, '#include <aomap_fragment>', LEAF_SUN]); }
  function leafBase(aa) { var m = new THREE.MeshLambertMaterial({ vertexColors: true, map: leafTex(), alphaTest: 0.42, side: THREE.DoubleSide }); if (aa) m.alphaToCoverage = true; return m; }
  function leaves(o) {
    o = o || {}; var sway = o.sway == null ? 0.02 : o.sway;
    return patch(leafBase(o.aa !== false && WR.fine), 'leaf' + sway, function (sh) {
      if (sway) sh.vertexShader = swap(sh.vertexShader, ['#include <common>', 'uniform float uClk;\n#include <common>', '#include <begin_vertex>', '#include <begin_vertex>\nfloat wi_=uClk*1.25+position.x*0.7+position.z*0.9;transformed+=vec3(sin(wi_),0.35*sin(wi_*1.7+1.0),cos(wi_*0.83))*' + sway.toFixed(3) + '*min(1.0,position.y*0.6)*(0.6+0.4*sin(uClk*0.37+position.x*0.1));']);
      sh.fragmentShader = leafFrag(sh.fragmentShader);
    });
  }

  /* ---------- windows ----------
     A pane is one flat face, but behind the glass there is a room: the eye's line is followed in to its back wall, side
     walls, floor and ceiling, with curtains just inside, and the sky lies over it more the lower you look along it.
     uv: metres from the pane's lower left corner. colour: (a number of its own, how lit it is from 0 to 1, kind: 0 a
     home, 0.5 books and plaster, 1 a bare shed, 2 stained glass), aL: its width + 1000 x its height in centimetres (whole
     numbers). pane({ dim: a uniform from 0 to 1 }) has lamps that can be turned up and down. */
  function pane(o) {
    var dim = o && o.dim;
    return patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'pane' + (dim ? 1 : 0), function (sh) {
      if (dim) sh.uniforms.uDim = dim;
      sh.vertexShader = swap(sh.vertexShader, ['#include <common>', 'attribute float aL;varying vec2 vUvS;varying vec3 vWs,vWn;varying vec2 vSz;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvUvS=uv;vWs=(modelMatrix*vec4(transformed,1.0)).xyz;vWn=mat3(modelMatrix)*normal;vSz=vec2(mod(aL,1000.0),floor(aL/1000.0))*0.01;']);
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', (dim ? 'uniform float uDim;' : 'const float uDim=1.0;') + 'uniform vec3 uHorC,uZenC;uniform vec4 uCl;varying vec2 vUvS;varying vec3 vWs,vWn;varying vec2 vSz;float hp_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n#include <common>',
        '#include <color_fragment>', '#include <color_fragment>\nvec3 id_=vColor.rgb;diffuseColor.rgb=vec3(0.0);',
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
        '{vec3 N=normalize(vWn),V=normalize(vWs-cameraPosition),Tn=normalize(cross(vec3(0.0,1.0,0.0),N));float c0=max(0.02,-dot(V,N));vec3 d=vec3(dot(V,Tn),V.y,c0);vec2 p=vUvS;float se=floor(id_.r*997.0+0.5)*0.131,lit=id_.g*uDim,kd=id_.b;' +
        'vec3 lt=mix(sqrt(mix(uHorC,uZenC,0.4))*0.55,vec3(1.0,0.76,0.42),lit);vec3 col=vec3(0.0);' +
        'float D=2.6,x0=-0.9-hp_(vec2(se,1.0)),x1=vSz.x+0.7+hp_(vec2(se,2.0)),y0=kd>0.75?-1.2:-0.95,y1=vSz.y+0.45;' +
        'float tx=(d.x>0.0?x1-p.x:x0-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=(d.y>0.0?y1-p.y:y0-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=D/d.z;float t=min(tz,min(abs(tx),abs(ty)));vec3 h=vec3(p,0.0)+d*t;float dp=h.z/D;' +
        'vec3 wc=kd>0.75?vec3(0.36,0.28,0.20):mix(vec3(0.62,0.58,0.48),mix(vec3(0.42,0.52,0.52),vec3(0.62,0.46,0.40),hp_(vec2(se,5.0))),0.6);' +
        'if(t==tz){col=wc*0.62;vec2 q=vec2(h.x-x0,h.y-y0);float fx=x0+0.5+hp_(vec2(se,3.0))*1.2;' +
          'if(kd<0.25){float so=step(fx,h.x)*step(h.x,fx+1.5)*step(h.y,-0.1+0.12*step(abs(h.x-fx-0.75),0.6));col=mix(col,vec3(0.16,0.13,0.12),so);vec2 pf=abs(vec2(h.x-fx-0.7,h.y-0.75))-vec2(0.34,0.25);float pi=max(pf.x,pf.y);col=mix(col,vec3(0.22,0.15,0.09),step(pi,0.0));col=mix(col,vec3(0.45,0.52,0.56)*(0.7+0.4*h.y),step(pi,-0.05));vec2 lp=vec2(h.x-fx-1.75,h.y-0.42);col=mix(col,vec3(1.0,0.86,0.55)*1.5,lit*step(abs(lp.x),0.13-0.35*lp.y)*step(0.0,lp.y)*step(lp.y,0.2));}' +
          'else if(kd<0.75){float ry=q.y/0.36,fy=fract(ry);float u=q.x/0.052;col=fy<0.10?vec3(0.24,0.15,0.09):fy<0.10+0.52+0.3*hp_(vec2(floor(u),floor(ry)+se))?(vec3(0.34,0.24,0.17)+0.12*cos(6.2832*(hp_(vec2(floor(u)*1.7,floor(ry)+se))+vec3(0.0,0.25,0.55))))*(0.6+0.5*sin(3.1416*fract(u))):vec3(0.10,0.07,0.05);}}' +   // a room of books
        'else if(t==abs(tx))col=wc*mix(0.85,0.55,dp);else if(d.y>0.0)col=(kd>0.75?wc*0.8:vec3(0.62,0.60,0.56))*mix(1.0,0.6,dp);else col=vec3(0.34,0.24,0.16)*mix(1.0,0.5,dp);' +
        'col*=mix(1.0,0.45,dp)*lt*1.15;' +
        // curtains, or a plant on the sill
        'if(kd<0.25){vec2 g=p+d.xy*(0.07/d.z);float cw=vSz.x*(0.13+0.13*hp_(vec2(se,7.0))),k=min(g.x,vSz.x-g.x);vec3 cc=mix(vec3(0.72,0.66,0.55),0.45+(0.35-0.15*lit)*cos(6.2832*(hp_(vec2(se,11.0))+vec3(0.0,0.33,0.67))),0.55);float fo=0.78+0.22*sin(g.x*58.0+1.5*sin(g.y*3.0));if(k<cw*(1.0+0.12*sin(g.y*5.0)))col=cc*fo*lt*0.95;' +
          'if(hp_(vec2(se,19.0))>0.5){vec2 pl=vec2(g.x-vSz.x*(0.35+0.3*hp_(vec2(se,23.0))),g.y);if(abs(pl.x)<0.055&&pl.y<0.09)col=vec3(0.45,0.22,0.14)*lt;else if(length((pl-vec2(0.0,0.17))*vec2(1.0,0.8))<0.085+0.03*sin(atan(pl.y-0.17,pl.x)*7.0))col=vec3(0.14,0.24,0.10)*lt;}}' +
        // stained glass: small panes of colour in lead round a row of medallions, lit from inside at night
        'if(kd>1.5){vec2 g=vec2(p.x-vSz.x*0.5,p.y);float md=vSz.x*0.98,ro=floor(g.y/md);vec2 m=vec2(g.x,g.y-(ro+0.5)*md)/md;float r=length(m),an=atan(m.y,m.x)/6.2832+0.5,h1,h2;vec2 id2;float ld;' +
          'if(r<0.17){id2=vec2(floor(an*6.0),ro+31.0);ld=min(abs(r-0.17)*md,abs(fract(an*6.0)-0.5)<0.5?min(fract(an*6.0),1.0-fract(an*6.0))*r*md:1.0);h1=0.06;}else if(r<0.44){float q=an*8.0+0.5;id2=vec2(floor(q),ro);ld=min(min(abs(r-0.17),abs(r-0.44))*md,min(fract(q),1.0-fract(q))*r*0.78*md);h1=mod(floor(q)+ro,2.0)<0.5?0.62:0.01;}' +
          'else{vec2 q=vec2(g.x/0.11,g.y/0.16)+vec2(0.0,step(0.5,fract(g.x/0.22))*0.5);id2=floor(q)+vec2(7.0,ro*3.0);vec2 f=fract(q);ld=min(min(min(f.x,1.0-f.x)*0.11,min(f.y,1.0-f.y)*0.16),abs(r-0.44)*md);h1=hp_(id2)<0.6?0.60:hp_(id2+3.0)<0.5?0.36:0.12;}' +
          'h2=hp_(id2+se);vec3 gc=h1<0.03?vec3(0.80,0.10,0.08):h1<0.09?vec3(0.98,0.74,0.24):h1<0.2?vec3(0.90,0.58,0.20):h1<0.5?vec3(0.16,0.46,0.22):vec3(0.13,0.25,0.72);gc=mix(gc,gc*gc*1.2,h2*0.6)*(0.72+0.45*h2)*(0.86+0.14*sin(p.x*90.0+h2*20.0)*sin(p.y*70.0));' +
          'float le=smoothstep(0.009+0.002/c0,0.005,ld);col=mix(gc*(0.20+0.92*lit),vec3(0.05),le);}' +
        'col*=col;col*=1.0+1.6*lit*(1.0+2.6*uCl.y);vec3 R=reflect(V,N);vec3 rc=R.y>0.0?mix(uHorC,uZenC,clamp(R.y*1.3,0.0,1.0)):mix(uHorC*0.2,vec3(0.02,0.025,0.012),clamp(-R.y*3.0,0.0,1.0));float fr=0.08+0.80*pow(1.0-c0,3.0);col=mix(col,rc,min(0.9,fr*(1.0-0.5*lit)));totalEmissiveRadiance=col;}\n']);
    });
  }
  // clear sheets of glass (a glasshouse): the sky in them at a low angle, a tint straight on
  function glass() {
    return patch(new THREE.MeshLambertMaterial({ color: 0x9fbcb8, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }), 'glass', function (sh) {
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', 'uniform vec3 uHorC,uZenC;\n#include <common>', '#include <opaque_fragment>', '{vec3 vd_=normalize(vViewPosition);float f_=pow(1.0-abs(dot(normal,vd_)),3.0);vec3 rw_=(vec4(reflect(-vd_,normal),0.0)*viewMatrix).xyz;outgoingLight=mix(diffuseColor.rgb*0.5,mix(uHorC,uZenC,clamp(rw_.y,0.0,1.0)),0.25+0.75*f_);diffuseColor.a=0.10+0.62*f_;}\n#include <opaque_fragment>']);
    });
  }

  /* ---------- still water (a pond, a fountain, a trough) ---------- */
  function water(o) {
    o = o || {}; var c = o.color || new THREE.Color(0.02, 0.055, 0.05), rip = (o.ripple || 1).toFixed(2);
    return patch(new THREE.MeshLambertMaterial({ color: c }), 'water' + rip, function (sh) {
      sh.vertexShader = swap(sh.vertexShader, ['#include <common>', 'varying vec3 vWs;\n#include <common>', '#include <project_vertex>', '#include <project_vertex>\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;']);
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform float uClk;uniform vec3 uHorC,uZenC,uSunD,uSunC;varying vec3 vWs;\n#include <common>',
        '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{vec2 p_=vWs.xz;vec4 a_=texture(tS,vec3(p_*0.21+vec2(uClk*0.010,uClk*0.006),' + lay('cloud') + ')),b_=texture(tS,vec3(p_*0.33-vec2(uClk*0.008,-uClk*0.011)+0.4,' + lay('cloud') + '));' +
        'vec2 sl_=vec2(a_.b-b_.b,a_.a-b_.a)*0.16*' + rip + ';vec3 n_=normalize(vec3(sl_.x,1.0,sl_.y)),v_=normalize(vWs-cameraPosition);vec3 r_=reflect(v_,n_);r_.y=abs(r_.y);float f_=0.035+0.92*pow(1.0-max(0.0,-dot(v_,n_)),4.0);' +
        'vec3 sk_=mix(uHorC,uZenC,clamp(r_.y*1.25,0.0,1.0));totalEmissiveRadiance+=sk_*f_*0.9+uSunC*pow(max(0.0,dot(r_,uSunD)),180.0)*1.4;}\n']);
    });
  }

  /* ---------- clouds, added to a sky that is painted on the inside of a ball ---------- */
  function sky(m) {
    return patch(m, 'sky', function (sh) {
      sh.vertexShader = swap(sh.vertexShader, ['#include <common>', 'varying vec3 vDr;\n#include <common>', '#include <begin_vertex>', '#include <begin_vertex>\nvDr=position;']);
      sh.fragmentShader = swap(sh.fragmentShader, ['#include <common>', 'precision highp sampler2DArray;uniform sampler2DArray tS;uniform float uClk;uniform vec4 uCl;uniform vec3 uClC,uHorC,uZenC,uSunD;varying vec3 vDr;\n#include <common>',
        '#include <map_fragment>', '#include <map_fragment>\n{vec3 d_=normalize(vDr);if(d_.y>0.004&&uCl.x>0.0){vec2 p_=d_.xz/(d_.y+0.20)*0.36+vec2(uClk*0.0009,uClk*0.0004);vec2 to_=uSunD.xz*0.030;' +
        'vec4 a_=texture(tS,vec3(p_,' + lay('cloud') + ')),b_=texture(tS,vec3(p_*2.7+0.31,' + lay('cloud') + '));float q_=a_.b*0.80+b_.a*0.28;vec4 e_=texture(tS,vec3(p_+to_,' + lay('cloud') + '));float w_=e_.b*0.80+b_.a*0.28;' +
        'float th_=0.76-0.34*uCl.x;float cv_=smoothstep(th_,th_+0.20,q_)*smoothstep(0.012,0.14,d_.y);float su_=max(0.0,dot(d_,uSunD));' +
        // the side of a cloud towards the sun is bright, its thick middle greyer, its rim glows when the sun is behind it
        'float li_=clamp(0.62+(q_-w_)*2.6-0.55*smoothstep(th_+0.10,th_+0.36,q_),0.0,1.0);vec3 cc_=mix(mix(uHorC,uZenC,0.35)*0.72+0.10,uClC,li_);cc_+=uClC*pow(su_,8.0)*(1.0-smoothstep(th_,th_+0.24,q_))*0.35;diffuseColor.rgb=mix(diffuseColor.rgb,cc_,cv_*0.90);}}\n']);
    });
  }

  // L: a look as in a plan ({ sky: { stops, clouds, cloud }, sun: { color, intensity } }), in screen colours
  function look(L, dir, lin) {
    var st = (L.sky && L.sky.stops || []).filter(function (s) { return s[0] <= 0.5; }), z, h; if (st.length) { z = lin(st[0][1]); h = lin(st[Math.max(0, st.length - 2)][1]).lerp(lin(st[st.length - 1][1]), 0.5); U.uZenC.value.copy(z); U.uHorC.value.copy(h); U.uCl.value.y = Math.max(0, Math.min(1, (0.115 - (z.r * 0.21 + z.g * 0.72 + z.b * 0.07)) / 0.08)); }   // (y: how dark it is out, so lit windows show)
    if (dir) U.uSunD.value.copy(dir); if (L.sun && L.sun.color) { U.uSunC.value.copy(lin(L.sun.color)); if (L.sun.intensity != null) U.uSunC.value.multiplyScalar(L.sun.intensity); }
    if (L.sky && L.sky.clouds != null) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(L.sky.cloud || 'rgba(255,250,240,.3)'); U.uCl.value.x = L.sky.clouds <= 0 ? 0 : Math.min(1, 0.30 + L.sky.clouds * 0.028); if (m) U.uClC.value.copy(lin('rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')')); }
  }
  WR.surf = { LAY: LAY, TILE: TILE, U: U, KINDS: KINDS, init: init, finish: finish, more: more, redo: redo, skin: skin, ground: ground, grounds: lay2, gridMap: gridMap, leaves: leaves, leafBase: leafBase, leafFrag: leafFrag, leafTex: leafTex, wire: wire, swap: swap, patch: patch, pane: pane, glass: glass, water: water, sky: sky, look: look,
    bumps: function (on) { U.uHiS.value = on ? 1 : 0; }, tick: function (t) { U.uClk.value = t; } };
})();
