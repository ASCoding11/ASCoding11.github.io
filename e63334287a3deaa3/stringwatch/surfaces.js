/* Stringwatch: what the Halloway is made of. When the page opens the graphics card draws one stack of close-up pictures
   (floorboards, damask wallpaper, velvet, cracked paint, brushed metal...), each with its own bumps, and the flat art
   (faces, posters, painted cloths, papers) is drawn on canvases and added to the same stack. Everything solid in the game
   then shares one material, `SW.mat`, that picks its picture by number, so a whole room is a handful of draw calls.
   No image files: all of it is worked out here.
   SW.surfaces(renderer, low) makes the stack, a picture at a time (give it to SW.later in kit.js). SW.LAY names the pictures. */
(function () {
'use strict';
const T = window.THREE, SW = window.SW = window.SW || {};
// Words painted on a picture, in the site's language (es.js). English is drawn as it always was; a translation is
// squeezed to `max` pixels wide when it is longer than the paper it is printed on. Pictures are painted once, as the
// page loads, so a change of language shows on them the next time the game is opened.
SW.words = (g, s, x, y, max) => { const t = window.BackRoomLang ? window.BackRoomLang.t(s) : s; if (t === s) g.fillText(s, x, y); else g.fillText(t, x, y, max); };

// The first fifteen are drawn by the shader below; the rest come from canvases (SW.art).
const LAY = SW.LAY = { paint: 0, board: 1, timber: 2, plaster: 3, damask: 4, stripe: 5, carpet: 6, velvet: 7, wool: 8, silk: 9, leather: 10, metal: 11, brick: 12, crackle: 13, rope: 14, paper: 15,
  vell: 16, pir: 17, gully: 18, prom: 19, poster1: 20, poster2: 21, poster3: 22, moon: 23, forest: 24, desk: 25, dials: 26, motley: 27, own1: 28, own2: 29, own3: 30 };   // own1, own2: spare, for a look's wallpaper and television set (locker.js, through SW.repaint)
const ART = 16, NL = 31;
// how many times each picture repeats in a metre (the art ones are stretched to fit instead)
SW.US = [0.8, 0.9, 1.6, 0.5, 1.45, 1.3, 1.25, 1.6, 5, 6, 3, 1.4, 0.95, 3.2, 9, 1.5];

const U = SW.U = { tS: { value: null }, uFine: { value: 1 }, uLo: { value: new T.Vector3(-9, -9, -9) }, uHi: { value: new T.Vector3(9, 9, 9) }, uDim: { value: new T.Vector2(1, 1) } };

// Each picture tiles. x: height; y: how light it is (half is neutral); z: which of its two tints it leans to.
const MAKE = `precision highp float;precision highp int;varying vec2 vUv;
uint hu(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v.x^(v.y>>3u);}
float h1(vec2 p){return float(hu(uvec2(ivec2(p)+8192))&0xffffffu)/16777215.0;}vec2 h2(vec2 p){return vec2(h1(p),h1(p+vec2(517.0,91.0)));}
float vn(vec2 p,vec2 P){vec2 i=floor(p),f=p-i;f=f*f*(3.0-2.0*f);vec2 j=mod(i+1.0,P);i=mod(i,P);return mix(mix(h1(i),h1(vec2(j.x,i.y)),f.x),mix(h1(vec2(i.x,j.y)),h1(j),f.x),f.y);}
float fb(vec2 p,vec2 P,int n){float s=0.0,a=0.5,t=0.0;for(int k=0;k<n;k++){s+=a*vn(p,P);t+=a;p=p*2.0;P*=2.0;a*=0.5;}return s/t;}
float fb(vec2 p,float P,int n){return fb(p,vec2(P),n);}
vec3 vo(vec2 p,vec2 P,float j){vec2 i=floor(p),f=p-i;float a=9.0,b=9.0,id=0.0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P);vec2 r=g+0.5+(h2(c+31.0)-0.5)*j-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+7.0);}else if(d<b)b=d;}a=sqrt(a);return vec3(a,sqrt(b)-a,id);}
float sat(float x){return clamp(x,0.0,1.0);}
float el(vec2 p,vec2 c,vec2 r,float a){p-=c;float s=sin(a),k=cos(a);p=vec2(k*p.x+s*p.y,k*p.y-s*p.x)/r;return 1.0-length(p);}
vec3 S(vec2 uv){float h=0.0,a=0.5,t=0.5;
#if LN==0
{float n=fb(uv*24.0,24.0,4),m=fb(uv*5.0+3.0,5.0,3);h=n*0.12+vn(uv*150.0,vec2(150.0))*0.05;a=0.47+0.05*(n-0.5)+0.10*(m-0.45);t=m;}
#elif LN==1||LN==2
{float K=LN==1?8.0:1.0;float bi=mod(floor(uv.x*K),K),fx=fract(uv.x*K),r1=h1(vec2(bi,5.0)),r2=h1(vec2(bi,19.0));float w=vn(vec2(uv.x*6.0,uv.y*3.0+r1*8.0),vec2(6.0,3.0));float gr=vn(vec2(uv.x*96.0+w*5.0,uv.y*4.0),vec2(96.0,4.0))*0.55+vn(vec2(uv.x*192.0+w*7.0,uv.y*9.0),vec2(192.0,9.0))*0.45;
vec2 kc=vec2(0.3+0.4*r1,r2);vec2 kd=vec2((fx-kc.x)/K,abs(fract(uv.y-kc.y+0.5)-0.5));float kn=LN==1?exp(-dot(kd*vec2(80.0,34.0),kd*vec2(80.0,34.0))):0.0;float rg=sin((uv.x*K*6.0+w*5.0+kn*9.0)*6.2832)*0.5+0.5;
float gp=LN==1?smoothstep(0.0,0.05,min(fx,1.0-fx)):1.0;float ey=abs(fract(uv.y*1.0-r2*0.93)-0.5);if(LN==1)gp*=smoothstep(0.0,0.004,ey);
float wear=smoothstep(0.42,0.75,fb(uv*3.0+5.0,3.0,4));h=(gr*0.28+rg*0.12-kn*0.15)*gp+gp*0.75+r1*0.12;a=(0.34+0.17*gr+0.05*rg+0.12*r2)*mix(0.28,1.0,gp)-kn*0.16+(LN==1?0.09*wear*gp:0.0);t=LN==1?mix(r2*0.7,1.0,wear*0.6):0.35+0.4*w;
if(LN==1){vec2 nl=vec2(abs(fx-0.5)-0.34,(ey-0.022)*8.0/K*1.0);float nd=length(nl*vec2(1.0,8.0));h-=0.3*smoothstep(0.045,0.02,nd);a-=0.18*smoothstep(0.045,0.02,nd);}}
#elif LN==3
{float n=fb(uv*64.0,64.0,3),m=fb(uv*4.0,4.0,5),v=vo(uv*46.0,vec2(46.0),0.9).x;h=n*0.22+(1.0-v)*0.10;a=0.42+0.09*(n-0.5)+0.14*(m-0.4);float cr=abs(fb(uv*3.0+9.0,3.0,5)-0.5);float ck=smoothstep(0.007,0.0,cr)*smoothstep(0.42,0.6,m);h-=ck*0.35;a-=ck*0.12;float fl=smoothstep(0.60,0.615,fb(uv*6.0+3.0,6.0,5));h-=fl*0.35;a-=fl*0.07;t=mix(m,1.0,fl);}
#elif LN==4
{vec2 q=uv*2.0;float col=floor(q.x);q.y+=0.5*mod(col,2.0);vec2 f=fract(q)-0.5;f.x=abs(f.x);float g=-1.0;
g=max(g,el(f,vec2(0.0,0.05),vec2(0.062,0.15),0.0));g=max(g,el(f,vec2(0.115,0.02),vec2(0.040,0.135),-0.62));g=max(g,el(f,vec2(0.20,0.13),vec2(0.032,0.115),-1.0));g=max(g,el(f,vec2(0.085,-0.17),vec2(0.036,0.125),0.75));g=max(g,el(f,vec2(0.0,-0.24),vec2(0.024,0.10),0.0));g=max(g,el(f,vec2(0.0,0.29),vec2(0.030,0.075),0.0));g=max(g,el(f,vec2(0.075,0.27),vec2(0.022,0.075),-0.7));g=max(g,el(f,vec2(0.17,-0.26),vec2(0.026,0.080),1.1));
float cut=max(el(f,vec2(0.0,0.05),vec2(0.018,0.10),0.0),el(f,vec2(0.115,0.02),vec2(0.009,0.10),-0.62));float og=abs(f.x-(0.29+0.17*cos(6.2832*f.y)));float ln=smoothstep(0.016,0.009,og)+smoothstep(0.034,0.030,og)*smoothstep(0.024,0.028,og)*0.6;
float m=sat(smoothstep(0.0,0.10,g)*(1.0-smoothstep(0.0,0.2,cut))+ln);float n=fb(uv*40.0,40.0,3),l=vn(vec2(uv.x*6.0,uv.y*260.0),vec2(6.0,260.0)),wo=fb(uv*5.0+2.0,5.0,5);float worn=smoothstep(0.55,0.70,wo+0.10*(n-0.5));m*=1.0-0.75*worn;
h=m*0.22+0.05*l+0.10*n;a=0.44+0.05*(l-0.5)+0.08*(n-0.5)+0.10*(wo-0.45);float seam=abs(fract(uv.x)-0.002);seam=min(seam,1.0-seam);float sm=smoothstep(0.0030,0.0,seam);h-=sm*0.2;a-=sm*0.05;t=m;}
#elif LN==5
{float x=uv.x*6.0,f=fract(x);float st=smoothstep(0.10,0.12,f)*smoothstep(0.50,0.48,f);float pin=smoothstep(0.02,0.012,abs(f-0.06))+smoothstep(0.02,0.012,abs(f-0.54));vec2 q=vec2((fract(x)-0.77)*1.0,fract(uv.y*6.0+0.5*mod(floor(x),2.0))-0.5);q.x=abs(q.x);float m=max(el(q,vec2(0.0,0.0),vec2(0.035,0.10),0.0),max(el(q,vec2(0.05,-0.08),vec2(0.022,0.08),0.9),el(q,vec2(0.05,0.05),vec2(0.020,0.07),-0.9)));m=smoothstep(0.0,0.2,m);
float n=fb(uv*40.0,40.0,3),wo=fb(uv*5.0+2.0,5.0,5);float worn=smoothstep(0.52,0.68,wo+0.1*(n-0.5));t=sat(st*0.35+pin*0.8+m)*(1.0-0.7*worn);h=t*0.14+0.1*n;a=0.44+0.08*(n-0.5)+0.12*(wo-0.45)-0.03*st;float seam=abs(fract(uv.x)-0.5);float sm=smoothstep(0.0035,0.0,seam);h-=sm*0.3;a-=sm*0.14;}
#elif LN==6
{vec2 q=uv*2.0;vec2 f=fract(q)-0.5;vec2 g=abs(f);float d=g.x+g.y;float dm=smoothstep(0.02,0.0,abs(d-0.44)-0.012)+smoothstep(0.02,0.0,abs(d-0.36)-0.004);float ro=length(f),an=atan(f.y,f.x);float fl=smoothstep(0.012,0.0,ro-0.13-0.055*cos(an*8.0));float ey=smoothstep(0.01,0.0,ro-0.045);vec2 k=abs(g-0.5);float cs=smoothstep(0.012,0.0,length(k)-0.09-0.02*cos(atan(k.y,k.x)*4.0));t=sat(dm+fl*(1.0-ey)+cs);
float n=fb(uv*30.0,30.0,3),p=vn(uv*170.0,vec2(170.0)),wo=fb(uv*3.0+1.0,3.0,4);h=p*0.5+t*0.12+n*0.2;a=0.36+0.20*p+0.12*(n-0.5)+0.08*(wo-0.5);t*=0.55+0.45*smoothstep(0.7,0.4,wo);}
#elif LN==7
{float n=fb(vec2(uv.x*46.0,uv.y*16.0),vec2(46.0,16.0),4),m=fb(uv*7.0,7.0,4),p=vn(uv*230.0,vec2(230.0));h=p*0.16+n*0.12+m*0.3;a=0.40+0.10*(p-0.5)+0.14*(n-0.5)+0.24*(m-0.48);t=m;}
#elif LN==8
{vec2 q=uv*56.0;float tw=fract((q.x+q.y)*0.5)*2.0-1.0,A=1.0-tw*tw,B=sin(q.x*6.2832)*0.5+0.5;float n=fb(uv*14.0,14.0,4);h=A*0.30+B*0.10+n*0.25;a=0.38+0.13*A+0.14*(n-0.45);t=n;}
#elif LN==9
{float A=sin(uv.y*128.0*6.2832)*0.5+0.5,n=fb(vec2(uv.x*8.0,uv.y*60.0),vec2(8.0,60.0),3),m=fb(uv*5.0,5.0,3);h=A*0.10+n*0.10+m*0.2;a=0.45+0.05*(A-0.5)+0.08*(n-0.5)+0.10*(m-0.5);t=m;}
#elif LN==10
{vec3 v=vo(uv*44.0,vec2(44.0),1.0),w=vo(uv*17.0+fb(uv*9.0,9.0,2),vec2(17.0),1.0);float n=fb(uv*8.0,8.0,4);h=smoothstep(0.0,0.35,v.y)*0.35+smoothstep(0.0,0.10,w.y)*0.25+n*0.2;a=0.34+0.10*smoothstep(0.0,0.3,v.y)+0.05*smoothstep(0.0,0.08,w.y)+0.14*(n-0.4);t=smoothstep(0.5,0.75,n);}
#elif LN==11
{float s=vn(vec2(uv.x*12.0,uv.y*190.0),vec2(12.0,190.0)),n=fb(uv*40.0,40.0,3),m=fb(uv*6.0,6.0,4);float ru=smoothstep(0.56,0.72,m+0.12*(n-0.5));h=0.06*s+ru*(0.2+0.25*n);a=0.47+0.05*(s-0.5)+0.08*(m-0.5)-ru*0.10+ru*0.1*(n-0.5);t=ru;}
#elif LN==12
{vec2 q=uv*vec2(4.0,12.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),4.0),r),f=fract(q);float n=fb(uv*40.0,40.0,3),g=fb(uv*96.0,96.0,2);vec2 d=min(f,1.0-f)*vec2(26.0,8.7);float e=min(d.x,d.y)-0.40-0.8*(n-0.45);float b=smoothstep(0.0,0.45,e);float r1=h1(id+3.0),r2=h1(id+71.0);float pit=smoothstep(0.70,0.84,g)*0.3;h=b*(0.75+0.25*r1-pit)+0.15*g;a=mix(0.28+0.14*g,0.38+0.18*r1+0.18*(n-0.5)-0.12*pit,b);t=mix(0.0,0.3+0.7*r2,b);}
#elif LN==13
{vec2 w=vec2(fb(uv*8.0,8.0,3),fb(uv*8.0+4.0,8.0,3))*0.5;vec3 v=vo(uv*7.0+w,vec2(7.0),1.0),k=vo(uv*17.0+w*2.0,vec2(17.0),1.0);float n=fb(uv*30.0,30.0,3),m=fb(uv*4.0,4.0,4);float A=smoothstep(0.030,0.006,v.y),B=smoothstep(0.040,0.01,k.y)*smoothstep(0.40,0.55,m)*0.7;float l=max(A*(0.35+0.65*smoothstep(0.3,0.6,m)),B);h=-l*0.40+n*0.10+0.25*(1.0-v.x)*0.4;a=0.49-l*0.13+0.04*(n-0.5)+0.05*(m-0.5);t=l;}
#elif LN==14
{float s=fract(uv.x*4.0+uv.y*3.0),b=sin(s*3.1416);float f=vn(vec2((uv.x*4.0+uv.y*3.0)*14.0,uv.y*12.0-uv.x*8.0),vec2(56.0,4.0));h=b*1.1+f*0.18;a=0.22+0.26*b+0.10*(f-0.5);t=f;}
#else
{float n=fb(uv*36.0,36.0,4),m=fb(uv*4.0,4.0,4),f=vn(vec2(uv.x*140.0+n*5.0,uv.y*24.0),vec2(140.0,24.0));float fx=smoothstep(0.66,0.78,fb(uv*11.0+4.0,11.0,3));h=n*0.10+f*0.05;a=0.46+0.05*(n-0.5)+0.09*(m-0.5)-fx*0.05;t=fx;}
#endif
return vec3(h,a,t);}
void main(){gl_FragColor=vec4(S(vUv),1.0);}`;
const LEAN = 'precision highp float;uniform sampler2D tH;uniform float uN;varying vec2 vUv;void main(){float e=1.0/uN;vec3 c=texture2D(tH,vUv).rgb;float x=texture2D(tH,vUv+vec2(e,0.0)).r-texture2D(tH,vUv-vec2(e,0.0)).r,y=texture2D(tH,vUv+vec2(0.0,e)).r-texture2D(tH,vUv-vec2(0.0,e)).r;float k=uN/512.0*1.25;gl_FragColor=vec4(clamp(vec4(0.5-x*k,0.5-y*k,c.g,c.b),0.0,1.0));}';
const COPY = 'precision highp float;uniform sampler2D tH;varying vec2 vUv;void main(){gl_FragColor=texture2D(tH,vUv);}';
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';

SW.surfaces = function* (renderer, low) {
  const n = low ? 256 : 512, rt = new T.WebGLArrayRenderTarget(n, n, NL, { depthBuffer: false, stencilBuffer: false }), t = rt.texture;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = low ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.generateMipmaps = false;
  const hr = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, stencilBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new T.Mesh(new T.PlaneGeometry(2, 2)); s.add(q);
  const mk = (frag, o) => new T.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: frag, depthTest: false, depthWrite: false }, o));
  const lean = mk(LEAN, { uniforms: { tH: { value: hr.texture }, uN: { value: n } } }), copy = mk(COPY, { uniforms: { tH: { value: null } } });
  // All the programs go to the driver first: it prepares them while the canvases are painted. The canvases are painted in their
  // own order (they share one run of chance numbers), and the spare pictures at the end stay empty until a look paints them.
  const ask = []; q.material = lean; ask.push(SW.compile(renderer, s, c, rt)); q.material = copy; ask.push(SW.compile(renderer, s, c, rt)); yield;
  const make = []; for (let k = 0; k < ART; k++) { make.push(q.material = mk(MAKE, { defines: { LN: k } })); ask.push(SW.compile(renderer, s, c, hr)); yield; }
  for (let k = ART; k < NL; k++) { if (!SW.art[k]) continue; const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(n / 512, n / 512); SW.art[k](g); make[k] = cv; yield; }
  yield* SW.until(...ask);
  for (let k = 0; k < NL; k++) {
    if (!make[k]) continue; const old = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; let m = make[k]; make[k] = null;
    if (k < ART) { q.material = m; renderer.setRenderTarget(hr); renderer.render(s, c); q.material = lean; } else { m = new T.CanvasTexture(m); m.generateMipmaps = false; m.minFilter = T.LinearFilter; copy.uniforms.tH.value = m; q.material = copy; }
    if (!make.some((x) => x)) t.generateMipmaps = true;   // the smaller copies are made once, after the last picture
    renderer.setRenderTarget(rt, k); renderer.render(s, c); m.dispose(); renderer.setRenderTarget(old); renderer.toneMapping = tone; yield* SW.until(SW.sent(renderer)); yield;
  }
  hr.dispose(); lean.dispose(); copy.dispose(); q.geometry.dispose();
  U.tS.value = t; U.uFine.value = low ? 0 : 1;
  // draw one picture of the stack again: draw(g) on a 512 x 512 canvas (locker.js)
  SW.repaint = (k, draw) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.scale(n / 512, n / 512); draw(g); const tx = new T.CanvasTexture(cv), old = renderer.getRenderTarget(), tone = renderer.toneMapping, m = mk(COPY, { uniforms: { tH: { value: tx } } }), sc = new T.Scene(), pl = new T.Mesh(new T.PlaneGeometry(2, 2), m); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; sc.add(pl);
    renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt, k); renderer.render(sc, c); renderer.setRenderTarget(old); renderer.toneMapping = tone; tx.dispose(); m.dispose(); pl.geometry.dispose(); return cv;
  };
};

// ---------------------------------------------------------------- the one material
// Attributes (packed small by kit.js): uv where on the picture, color its tint (the square root of it, so dark colours keep
// their steps), aM: roughness, metal, glow and which picture.
const PV = 'attribute vec4 aM;varying vec4 vM;varying vec3 vWs,vWn;varying vec2 vUvS;\n#include <common>';
const PF = 'precision highp sampler2DArray;float fa_=0.0;uniform sampler2DArray tS;uniform float uFine;uniform vec3 uLo,uHi;uniform vec2 uDim;varying vec4 vM;varying vec3 vWs,vWn;varying vec2 vUvS;float La;vec4 s_;vec3 c_;float ro_,me_;\n' +
  'vec3 lean(vec3 N,vec3 P,vec2 uv,vec2 n){vec3 q0=dFdx(P),q1=dFdy(P);vec2 a=dFdx(uv),b=dFdy(uv);vec3 A=cross(q1,N),B=cross(N,q0);vec3 T=A*a.x+B*b.x,K=A*a.y+B*b.y;float d=max(dot(T,T),dot(K,K));float s=d<1e-20?0.0:inversesqrt(d);float z=sqrt(max(0.05,1.0-min(0.95,dot(n,n))));return normalize(T*(n.x*s)+K*(n.y*s)+N*z);}\n#include <common>';
const COL = `#include <color_fragment>
La=floor(vM.w*255.0+0.5);s_=texture(tS,vec3(vUvS,La));c_=diffuseColor.rgb*diffuseColor.rgb;ro_=vM.x;me_=vM.y;
if(La>15.5){vec3 q=s_.rgb;q=mix(q/12.92,pow((q+0.055)/1.055,vec3(2.4)),step(0.04045,q));c_*=q;
 if(La<19.5||(La>26.5&&La<27.5)){vec4 k=texture(tS,vec3(vUvS*(La<19.5?1.7:2.6)+0.3,La<19.5?13.0:8.0));if(La<19.5){c_*=mix(1.0,0.35,k.a);ro_+=k.a*0.3+0.25*(1.0-dot(q,vec3(0.33)));}c_*=k.b*2.0;s_.rg=k.rg;fa_=1.0;}else{vec4 k=texture(tS,vec3(vUvS*1.3,15.0));c_*=k.b*2.0;s_.rg=k.rg;}}
else{float li=s_.b*2.0;vec3 b=c_;
 if(La<0.5||La>14.5)c_*=mix(vec3(0.93,0.95,1.0),vec3(1.07,1.0,0.92),s_.a);
 else if(La<1.5)c_*=mix(vec3(0.80,0.76,0.76),vec3(1.22,1.10,0.98),s_.a);
 else if(La<2.5)c_*=mix(vec3(0.90,0.90,0.94),vec3(1.12,1.02,0.90),s_.a);
 else if(La<3.5)c_*=mix(vec3(1.0),vec3(0.74,0.66,0.56),smoothstep(0.35,1.0,s_.a));
 else if(La<5.5){c_=mix(c_,mix(c_*1.9,vec3(0.26,0.155,0.055),0.6),s_.a*0.8);ro_-=s_.a*0.28;}
 else if(La<6.5)c_=mix(c_,mix(c_*1.6,vec3(0.36,0.20,0.065),0.8),s_.a);
 else if(La<7.5){float nv=1.0-abs(dot(normalize(vViewPosition),normalize(vNormal)));c_*=0.42+1.9*nv*nv;}
 else if(La<8.5)c_*=0.85+0.3*s_.a;
 else if(La<9.5){float nv=1.0-abs(dot(normalize(vViewPosition),normalize(vNormal)));c_*=0.75+0.7*nv;}
 else if(La<10.5){c_*=mix(vec3(1.0),vec3(1.5,1.25,1.0),s_.a*0.6);ro_-=0.12*s_.a;}
 else if(La<11.5){float ru=s_.a*smoothstep(0.25,0.6,vM.x);c_=mix(c_,vec3(0.115,0.040,0.014),ru*0.75);ro_=mix(ro_,0.9,ru);me_*=1.0-ru;}
 else if(La<12.5){float mo=1.0-smoothstep(0.03,0.2,s_.a);c_=mix(c_*mix(vec3(0.78,0.74,0.76),vec3(1.18,1.02,0.90),clamp((s_.a-0.28)/0.72,0.0,1.0)),vec3(0.13,0.115,0.10),mo);}
 else if(La<13.5){c_*=mix(1.0,0.35,s_.a);ro_+=s_.a*0.3;}
 c_*=li;}
// dirt in broad patches, the dark that gathers in the corners of a room, and the halls beside the booth (uDim: how much
// light reaches the left and the right one)
{float gr=texture(tS,vec3(vUvS*0.21+0.17,3.0)).a;c_*=1.0-0.34*smoothstep(0.35,0.8,gr);
vec3 d_=min(abs(vWs-uLo),abs(uHi-vWs)),w_=1.0-abs(normalize(vWn));vec3 o_=1.0-0.52*w_*exp(-d_*4.2)-0.20*w_*exp(-d_*1.3);c_*=o_.x*o_.y*o_.z;c_*=vWs.x<-3.62?uDim.x:vWs.x>3.62?uDim.y:1.0;}
diffuseColor.rgb=c_;`;
SW.mat = function (o) {
  o = o || {}; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: o.side || T.FrontSide, transparent: !!o.transparent, alphaTest: o.alphaTest || 0 });
  if (o.env) { m.envMap = o.env; m.envMapIntensity = o.envK == null ? 0.5 : o.envK; }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', PV).replace('#include <project_vertex>', '#include <project_vertex>\nvM=aM;vUvS=uv;\n#ifdef USE_INSTANCING\nvWs=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;vWn=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;\n#else\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;vWn=mat3(modelMatrix)*objectNormal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', PF).replace('#include <color_fragment>', COL)
      .replace('#include <lights_fragment_begin>', '#undef RE_Direct\n#define RE_Direct(l,p,n,v,c,m,r) if(l.visible&&dot(n,l.direction)>0.0)RE_Direct_Physical(l,p,n,v,c,m,r)\n#include <lights_fragment_begin>')   // a lamp that doesn't reach a dot, or is behind it, adds nothing: left out
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro_,0.06,1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me_;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uFine>0.5){vec2 nn=(s_.rg-0.5)*(La<0.5||(La>14.5&&fa_<0.5)?0.9:La>3.5&&La<5.5?1.2:1.9);normal=lean(normal,-vViewPosition,vUvS,nn);}')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=c_*vM.z*4.0;');
  };
  m.customProgramCacheKey = () => 'sw' + (o.key || ''); return m;
};
})();
