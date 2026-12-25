/* Flood Crew: what everything is made of. The graphics card draws one stack of close-up pictures when the page opens
   (brick, boards, slate, plaster, grass, paving, soil, tarmac, gravel, snow, metal, cloth...), each with its own bumps,
   and every solid thing in the game is drawn with one material that picks its picture from the stack. The same material
   knows how high the flood stood at every spot, so walls, fences and crates carry a muddy line, and it darkens the foot
   of a wall where it meets the ground. No image files: all of it is worked out here.
   EWSurf.init(renderer, low) makes the pictures; EWSurf.site(world) starts a job; models.js and game.js use the rest. */
var EWSurf=(function(){
'use strict';
var CS=EW.CS;
// Which picture is which. models.js gives every surface one of these numbers (glass has no picture: it is flat and shiny).
var LAY={brick:0,board:1,timber:2,slate:3,paint:4,render:5,grass:6,stone:7,soil:8,road:9,gravel:10,sand:11,snow:12,metal:13,rubble:14,bark:15,cloth:16,cobble:17,cloud:18,tile:19,glass:20},NL=20;
// Shared by every material here (game.js adds its own light and sky values to it).
var U={tS:{value:null},tSite:{value:null},uSite:{value:new THREE.Vector4(1,1,1,1)},uHiS:{value:1},uTC:{value:[]},uTP:{value:new Float32Array(11)},uMud:{value:new THREE.Color(0x5b4a30)},uGlow:{value:0},uClk:{value:0}};
for(var i0=0;i0<11;i0++)U.uTC.value.push(new THREE.Vector3(1,1,1));

// ---------------------------------------------------------------- drawing the stack
// Each picture tiles. r, g: which way the surface leans; b: how light it is (half is neutral); a: which of its two
// tints it leans to (for brick, under a tenth means mortar).
var MAKE='precision highp float;precision highp int;varying vec2 vUv;\n'+
'uint hu(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v.x^(v.y>>3u);}\n'+
'float h1(vec2 p){return float(hu(uvec2(ivec2(p)+8192))&0xffffffu)/16777215.0;}vec2 h2(vec2 p){return vec2(h1(p),h1(p+vec2(517.0,91.0)));}\n'+
// value noise and layered noise that repeat every P
'float vn(vec2 p,vec2 P){vec2 i=floor(p),f=p-i;f=f*f*(3.0-2.0*f);vec2 j=mod(i+1.0,P);i=mod(i,P);return mix(mix(h1(i),h1(vec2(j.x,i.y)),f.x),mix(h1(vec2(i.x,j.y)),h1(j),f.x),f.y);}\n'+
'float fb(vec2 p,vec2 P,int n){float s=0.0,a=0.5,t=0.0;for(int k=0;k<n;k++){s+=a*vn(p,P);t+=a;p=p*2.0;P*=2.0;a*=0.5;}return s/t;}\n'+
'float fb(vec2 p,float P,int n){return fb(p,vec2(P),n);}\n'+
// cells: x how far to the nearest point, y how far to the edge between two, z that cell\'s own number
'vec3 vo(vec2 p,vec2 P,float j){vec2 i=floor(p),f=p-i;float a=9.0,b=9.0,id=0.0;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,P);vec2 r=g+0.5+(h2(c+31.0)-0.5)*j-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h1(c+7.0);}else if(d<b)b=d;}a=sqrt(a);return vec3(a,sqrt(b)-a,id);}\n'+
'float sat(float x){return clamp(x,0.0,1.0);}\n'+
// one blade of grass per cell, several layers of them: the tallest wins
'vec3 blades(vec2 uv,float N,float len,float wd,float sd){vec2 p=uv*N,i=floor(p);float top=0.0,shade=0.3,hue=0.5;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 c=i+vec2(x,y),cc=mod(c,N);vec2 r=h2(cc+sd),q=h2(cc+sd+61.0);float an=q.x*6.2832;vec2 d=vec2(cos(an),sin(an)),e=p-(c+r);float l=len*(0.6+0.8*q.y),t=sat(dot(e,d)/l);float bend=(r.x-0.5)*0.5*t*t*l;vec2 o=e-d*t*l-vec2(-d.y,d.x)*bend;float w=wd*(1.0-t*0.85),k=length(o);if(k<w){float hh=(0.25+0.75*t)*(0.6+0.4*r.y);if(hh>top){top=hh;shade=0.32+0.5*t+0.18*(1.0-k/w);hue=r.x;}}}return vec3(top,shade,hue);}\n'+
'vec3 S(vec2 uv){float h=0.0,a=0.5,t=0.5;\n'+
'\n#if LN==0\n{vec2 q=uv*vec2(6.0,16.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),6.0),r),f=fract(q);float n=fb(uv*40.0,40.0,3),g=fb(uv*96.0,96.0,2);vec2 d=min(f,1.0-f)*vec2(20.8,7.8);float e=min(d.x,d.y)-0.42-0.7*(n-0.45);float b=smoothstep(0.0,0.4,e);float r1=h1(id+3.0),r2=h1(id+71.0);'+
  'float pit=smoothstep(0.74,0.84,g)*0.25;h=b*(0.75+0.2*r1-pit)*1.0+0.12*g;a=mix(0.44+0.16*g,0.40+0.17*r1+0.16*(n-0.5)-0.12*pit+0.06*g,b);t=mix(0.0,0.28+0.72*r2,b);h*=0.9;}\n'+
'\n#elif LN==1||LN==2\n{float K=LN==1?8.0:1.0;float bi=mod(floor(uv.x*K),K),fx=fract(uv.x*K),r1=h1(vec2(bi,5.0)),r2=h1(vec2(bi,19.0));float w=vn(vec2(uv.x*6.0,uv.y*3.0+r1*8.0),vec2(6.0,3.0));float gr=vn(vec2(uv.x*96.0+w*5.0,uv.y*4.0),vec2(96.0,4.0))*0.55+vn(vec2(uv.x*192.0+w*7.0,uv.y*9.0),vec2(192.0,9.0))*0.45;'+
  'vec2 kc=vec2(0.3+0.4*r1,r2);vec2 kd=vec2((fx-kc.x)/K*1.0,abs(fract(uv.y-kc.y+0.5)-0.5));float kn=LN==1?exp(-dot(kd*vec2(80.0,34.0),kd*vec2(80.0,34.0))):0.0;float rg=sin((uv.x*K*6.0+w*5.0+kn*9.0)*6.2832)*0.5+0.5;'+
  'float gp=LN==1?smoothstep(0.0,0.05,min(fx,1.0-fx)):1.0;h=(gr*0.28+rg*0.12-kn*0.15)*gp+gp*0.75+r1*0.12;a=(0.34+0.17*gr+0.05*rg+0.10*r2)*mix(0.35,1.0,gp)-kn*0.16;t=LN==1?r2:0.35+0.4*w;}\n'+
'\n#elif LN==3\n{float r=floor(uv.y*8.0);float x=uv.x*6.0+mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(x),6.0),r),f=vec2(fract(x),fract(uv.y*8.0));float r1=h1(id+3.0),r2=h1(id+41.0);float n=fb(uv*vec2(40.0,24.0),vec2(40.0,24.0),3);float sd=min(f.x,1.0-f.x)*21.0,lo=f.y*15.6-0.7*(n-0.3)-r1*0.8;float gp=smoothstep(0.1,0.45,sd)*smoothstep(0.0,0.35,lo);'+
  'h=gp*(1.5-f.y*1.0+0.25*r1)+0.18*n;a=(0.36+0.2*r1+0.12*(n-0.5))*mix(0.4,1.0,gp)*(1.0-0.28*smoothstep(0.86,1.0,f.y));t=r2*0.75+0.25*n;}\n'+
'\n#elif LN==4\n{float n=fb(uv*24.0,24.0,4),m=fb(uv*5.0+3.0,5.0,3);h=n*0.10+vn(uv*150.0,vec2(150.0))*0.05;a=0.46+0.05*(n-0.5)+0.10*(m-0.4);t=m;}\n'+
'\n#elif LN==5\n{float n=fb(uv*64.0,64.0,3),m=fb(uv*4.0,4.0,4),v=vo(uv*46.0,vec2(46.0),0.9).x;h=n*0.35+(1.0-v)*0.28;a=0.41+0.12*(n-0.5)+0.09*(m-0.4)+0.05*(0.5-v);float cr=abs(fb(uv*3.0+9.0,3.0,5)-0.5);float ck=smoothstep(0.006,0.0,cr)*smoothstep(0.45,0.6,m);h-=ck*0.3;a-=ck*0.06;t=m;}\n'+
'\n#elif LN==6\n{vec3 g=blades(uv,30.0,1.7,0.17,3.0),k=blades(uv+0.37,22.0,1.8,0.19,40.0),w=blades(uv+0.71,38.0,1.6,0.21,90.0);float m=fb(uv*5.0,5.0,3);vec3 b=g;if(k.x*0.92>b.x)b=k;if(w.x*0.8>b.x)b=w;h=b.x*0.9;a=0.16+0.44*b.y*(0.75+0.25*b.x)+0.08*(m-0.5);if(b.x<=0.0)a=0.2+0.12*m;t=sat(b.z*0.65+m*0.55-0.08);}\n'+
'\n#elif LN==7\n{float n=fb(uv*48.0,48.0,4),m=fb(uv*4.0,4.0,4),v=vo(uv*70.0,vec2(70.0),1.0).x;float pit=smoothstep(0.24,0.10,v)*smoothstep(0.62,0.8,vn(uv*17.0,vec2(17.0)));h=n*0.4-pit*0.3;a=0.42+0.16*(n-0.5)+0.2*(m-0.42)-pit*0.12;t=m*0.6+n*0.4;}\n'+
'\n#elif LN==8\n{vec3 v=vo(uv*18.0+fb(uv*9.0,9.0,2),vec2(18.0),0.95),w=vo(uv*52.0,vec2(52.0),1.0);float n=fb(uv*30.0,30.0,4),m=fb(uv*5.0,5.0,3);float st=step(0.93,w.z)*smoothstep(0.45,0.2,w.x);h=(1.0-v.x)*0.8+(1.0-w.x)*0.35+n*0.55+st*0.4;a=0.26+0.24*(1.0-v.x)*n+0.16*(n-0.3)+0.10*(1.0-w.x)+st*0.28+0.1*(m-0.5);t=mix(m,0.1,st);}\n'+
'\n#elif LN==9\n{vec3 v=vo(uv*74.0,vec2(74.0),1.0),w=vo(uv*38.0+5.0,vec2(38.0),1.0);float m=fb(uv*4.0,4.0,4),n=fb(uv*60.0,60.0,2);float s=smoothstep(0.5,0.15,v.x),b=smoothstep(0.42,0.2,w.x)*step(0.55,w.z);h=max(s*0.55,b*0.75)+n*0.15;a=0.30+0.2*s*(0.35+v.z)+0.22*b*(w.z-0.35)+0.14*(m-0.45);float cr=abs(fb(uv*3.0+2.0,3.0,5)-0.5);float ck=smoothstep(0.008,0.002,cr)*smoothstep(0.42,0.55,m);h-=ck*0.5;a-=ck*0.16;t=0.35+0.4*w.z*b+0.2*m;}\n'+
'\n#elif LN==10\n{vec3 v=vo(uv*20.0,vec2(20.0),0.85),w=vo(uv*44.0+11.0,vec2(44.0),0.9);float n=fb(uv*70.0,70.0,2);float A=smoothstep(0.02,0.34,v.y)*step(0.3,v.z),B=smoothstep(0.02,0.3,w.y);float dA=sqrt(sat(1.0-v.x*v.x*2.2))*A,dB=sqrt(sat(1.0-w.x*w.x*2.2))*B*0.55;h=max(dA,dB)*1.5+n*0.06;float id=dA>dB?v.z:w.z;a=(0.24+0.36*id)*(0.45+0.6*max(dA,dB*1.5))+0.06*(n-0.5);t=fract(id*7.31);}\n'+
'\n#elif LN==11\n{float n=fb(uv*70.0,70.0,2),m=fb(uv*4.0,4.0,3);float rp=sin((uv.y*13.0+2.6*fb(uv*4.0+7.0,4.0,3))*6.2832)*0.5+0.5;rp*=smoothstep(0.35,0.65,fb(uv*3.0+1.0,3.0,3));h=rp*0.40+n*0.28;a=0.43+0.12*(n-0.5)+0.03*rp+0.15*(m-0.45);t=m;}\n'+
'\n#elif LN==12\n{float n=fb(uv*36.0,36.0,3),m=fb(uv*5.0,5.0,4),g=h1(floor(uv*256.0));h=m*0.9+n*0.28;a=0.47+0.04*(n-0.5)+0.05*(m-0.5)+0.05*step(0.985,g);t=0.35+0.3*m;}\n'+
'\n#elif LN==13\n{float s=vn(vec2(uv.x*12.0,uv.y*190.0),vec2(12.0,190.0)),n=fb(uv*40.0,40.0,3),m=fb(uv*6.0,6.0,4);float ru=smoothstep(0.56,0.72,m+0.12*(n-0.5));h=0.06*s+ru*(0.25+0.3*n);a=0.45+0.05*(s-0.5)+0.06*(m-0.5)-ru*0.13+ru*0.1*(n-0.5);t=0.4-0.35*ru;t=mix(0.4,1.0,ru);}\n'+
'\n#elif LN==14\n{vec2 P=vec2(5.0,11.0);vec2 q=uv*P;float r=floor(q.y);float n=fb(uv*30.0,30.0,3);q.x+=h1(vec2(mod(r,11.0),2.0))*3.0;vec3 v=vo(vec2(q.x,q.y+0.35*(n-0.5)),P,0.62);float b=smoothstep(0.02,0.13,v.y);h=b*(0.8+0.4*fract(v.z*5.3))-v.x*0.3*b+0.35*n;a=mix(0.20,0.34+0.24*v.z+0.20*(n-0.5),b);t=fract(v.z*9.7);}\n'+
'\n#elif LN==15\n{float w=vn(vec2(uv.x*5.0,uv.y*3.0),vec2(5.0,3.0));vec3 v=vo(vec2(uv.x*14.0+w*1.6,uv.y*5.0),vec2(14.0,5.0),0.9);float n=fb(uv*vec2(40.0,20.0),vec2(40.0,20.0),3);float b=smoothstep(0.0,0.35,v.y);h=b*1.2+n*0.4;a=0.22+0.24*b+0.16*(n-0.4);t=0.3+0.4*v.z;}\n'+
'\n#elif LN==16\n{vec2 q=uv*56.0;float A=sin(q.x*6.2832)*0.5+0.5,B=sin(q.y*6.2832)*0.5+0.5;float ch=mod(floor(q.x)+floor(q.y),2.0);float n=fb(uv*14.0,14.0,4);h=mix(A,B,ch)*0.35+n*0.3;a=0.40+0.10*mix(A,B,ch)+0.16*(n-0.45);t=n;}\n'+
'\n#elif LN==17\n{vec2 q=uv*vec2(8.0,8.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),8.0),r),f=fract(q)-0.5;float n=fb(uv*40.0,40.0,3),r1=h1(id+5.0),r2=h1(id+77.0);vec2 e=abs(f)*2.0;float d=pow(pow(e.x,4.0)+pow(e.y,4.0),0.25)+0.16*(n-0.5);float b=smoothstep(0.96,0.80,d);h=b*(1.1-0.65*d*d+0.2*r1)+0.15*n;a=mix(0.2,0.36+0.2*r1+0.12*(n-0.5),b)*(0.75+0.25*smoothstep(1.0,0.5,d));t=r2;}\n'+
// glazed wall tiles, laid like bricks: 15 by 7.5 centimetres
'\n#elif LN==19\n{vec2 q=uv*vec2(4.0,8.0);float r=floor(q.y);q.x+=mod(r,2.0)*0.5;vec2 id=vec2(mod(floor(q.x),4.0),r),f=fract(q);float n=fb(uv*22.0,22.0,4),r1=h1(id+9.0),r2=h1(id+41.0);vec2 d=min(f,1.0-f)*vec2(2.0,1.0);float e=min(d.x,d.y);float b=smoothstep(0.012,0.075,e);h=b*0.55+0.05*(r1-0.5)*(f.x-0.5)*b+0.12*(1.0-b)*n;a=mix(0.25,0.47+0.05*r1+0.05*(n-0.45),b);if(r2>0.955){float ck=smoothstep(0.03,0.0,abs(f.x-0.35-0.35*f.y+0.12*(n-0.5)));h-=ck*0.25;a-=ck*0.12;}t=mix(0.35,0.55*r2+0.2*n,b);}\n'+
// cloud: h unused, b how thick, a a second, finer billow
'\n#else\n{vec2 w=vec2(fb(uv*4.0+3.0,4.0,4),fb(uv*4.0+vec2(1.0,2.0),4.0,4));a=fb(uv*4.0+w*1.7,4.0,7);t=fb(uv*9.0+w*3.0,9.0,5);h=0.0;}\n'+
'\n#endif\nreturn vec3(h,a,t);}\n'+
'void main(){gl_FragColor=vec4(S(vUv),1.0);}',
  // the second step: how the surface leans, from the heights either side
  LEAN='precision highp float;uniform sampler2D tH;uniform float uN;varying vec2 vUv;void main(){float e=1.0/uN;vec3 c=texture2D(tH,vUv).rgb;float x=texture2D(tH,vUv+vec2(e,0.0)).r-texture2D(tH,vUv-vec2(e,0.0)).r,y=texture2D(tH,vUv+vec2(0.0,e)).r-texture2D(tH,vUv-vec2(0.0,e)).r;float k=uN/512.0*1.25;gl_FragColor=vec4(clamp(vec4(0.5-x*k,0.5-y*k,c.g,c.b),0.0,1.0));}';
var rt=null,hr=null,made=0,next=NL,mk=null,rdr=null,asked=false;
// n: 512 on High, 256 on Low. The pictures are drawn one at a time (work) while the menu is up, and whatever is left is
// drawn when a job starts (finish). They are only drawn again if High is chosen after Low.
function init(renderer,low){rdr=renderer;var n=low?256:512,k;if(rt&&rt.width>=n)return;if(rt)rt.dispose();if(hr)hr.dispose();
  rt=new THREE.WebGLArrayRenderTarget(n,n,NL,{depthBuffer:false,stencilBuffer:false});var t=rt.texture;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=low?2:Math.min(8,renderer.capabilities.getMaxAnisotropy());t.generateMipmaps=false;
  hr=new THREE.WebGLRenderTarget(n,n,{type:THREE.HalfFloatType,depthBuffer:false,stencilBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  if(!mk){mk={s:new THREE.Scene(),c:new THREE.OrthographicCamera(-1,1,1,-1,0,1),m:[],q:new THREE.Mesh(new THREE.PlaneGeometry(2,2))};mk.s.add(mk.q);var vs='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
    for(k=0;k<NL;k++)mk.m.push(new THREE.ShaderMaterial({defines:{LN:k},vertexShader:vs,fragmentShader:MAKE,depthTest:false,depthWrite:false}));
    mk.l=new THREE.ShaderMaterial({uniforms:{tH:{value:null},uN:{value:n}},vertexShader:vs,fragmentShader:LEAN,depthTest:false,depthWrite:false})}
  mk.l.uniforms.uN.value=n;mk.l.uniforms.tH.value=hr.texture;next=0;U.tS.value=t;made=n}
function one(){var k=next++,old=rdr.getRenderTarget();mk.q.material=mk.m[k];rdr.setRenderTarget(hr);rdr.render(mk.s,mk.c);
  if(k===NL-1)rt.texture.generateMipmaps=true;   // the smaller copies are made once, after the last picture
  mk.q.material=mk.l;rdr.setRenderTarget(rt,k);rdr.render(mk.s,mk.c);rdr.setRenderTarget(old);
  if(next>=NL&&hr){hr.dispose();hr=null}}
// The same work without waiting for the graphics card. ask: have it make the programs, side by side. work: draw one picture
// if its programs are there. 2: drew one, 1: the programs are not there yet, 0: every picture is drawn
function able(m){var p=rdr.properties.get(m).currentProgram;return !p||p.isReady()}
function ask(){asked=true;mk.m.concat(mk.l).forEach(function(m){mk.q.material=m;rdr.compile(mk.s,mk.c)})}
function work(){if(next>=NL)return 0;if(!asked)ask();if(!able(mk.m[next])||!able(mk.l))return 1;one();return 2}
function finish(){while(next<NL)one()}

// ---------------------------------------------------------------- the site: ground, flood line, corners and ground types
// One texel a cell: r ground height, g the highest the flood has stood there (or well below the ground), b how open the
// spot is (dark beside a wall), a which kind of ground.
var site={w:null,data:null,tex:null,line:null,t:0};
var BASE=[[0.34,0.50,0.22],[0.66,0.63,0.57],[0.36,0.27,0.19],[0.74,0.74,0.70],[0.25,0.26,0.28],[0.56,0.52,0.45],[0.60,0.59,0.56],[0.76,0.68,0.50],[0.90,0.92,0.95],[0.46,0.45,0.43],[0.68,0.78,0.84]];
function newSite(w,cols,pats){var S=w.S,W=w.W,H=w.H,n=S.n,i,k;site.w=w;site.data=new Uint16Array(n*4);site.line=new Float32Array(n).fill(-99);site.t=0;
  if(site.tex)site.tex.dispose();site.tex=new THREE.DataTexture(site.data,W,H,THREE.RGBAFormat,THREE.HalfFloatType);site.tex.minFilter=site.tex.magFilter=THREE.LinearFilter;U.tSite.value=site.tex;U.uSite.value.set(W*CS,H*CS,W,H);
  for(k=0;k<11;k++){var c=cols&&cols[k]||BASE[k];U.uTC.value[k].set(c[0],c[1],c[2]);U.uTP.value[k]=pats[k]}
  // corners: how far to the nearest solid thing, in cells
  var D=new Float32Array(n),x,z;for(i=0;i<n;i++)D[i]=S.solid[i]?0:9;
  for(var p=0;p<2;p++){for(z=0;z<H;z++)for(x=0;x<W;x++){i=z*W+x;if(x)D[i]=Math.min(D[i],D[i-1]+1);if(z)D[i]=Math.min(D[i],D[i-W]+1);if(x&&z)D[i]=Math.min(D[i],D[i-W-1]+1.4)}
    for(z=H-1;z>=0;z--)for(x=W-1;x>=0;x--){i=z*W+x;if(x<W-1)D[i]=Math.min(D[i],D[i+1]+1);if(z<H-1)D[i]=Math.min(D[i],D[i+W]+1);if(x<W-1&&z<H-1)D[i]=Math.min(D[i],D[i+W+1]+1.4)}}
  var h=THREE.DataUtils.toHalfFloat;for(i=0;i<n;i++)site.data[i*4+2]=h(D[i]<=0?0.42:D[i]<1.5?0.8:D[i]<2.6?0.95:1);
  tide();ground();tick(9)}
// the highest the water has stood, carried half a metre into the walls beside it
function tide(){var w=site.w,S=w.S,n=S.n,L=site.line,ch=false,i;for(i=0;i<n;i++)if(!S.solid[i]&&S.d[i]>0.02){var y=S.g[i]+S.bar[i]+S.d[i];if(y>L[i]+0.012){L[i]=y;ch=true}}return ch}
// a kind of ground, as the shader reads it: with 0.25 added when the eight cells round it are the same kind
var KIND=[];(function(){for(var k=0;k<32;k++)KIND.push(THREE.DataUtils.toHalfFloat((k>>1)+(k&1)*0.25))})();
function same(T,W,H,x,z){var t=T[z*W+x];for(var b=z>0?z-1:0;b<=z+1&&b<H;b++)for(var a=x>0?x-1:0;a<=x+1&&a<W;a++)if(T[b*W+a]!==t)return 0;return 1}
function ground(){var w=site.w,S=w.S,h=THREE.DataUtils.toHalfFloat,D=site.data,W=w.W,H=w.H,L=site.line,x,z;
  for(z=0;z<H;z++)for(x=0;x<W;x++){var i=z*W+x,g=S.g[i],y=L[i];if(y<-50){for(var b=-2;b<=2;b++)for(var a=-2;a<=2;a++){var X=x+a,Z=z+b;if(X<0||Z<0||X>=W||Z>=H)continue;var q=L[Z*W+X];if(q>y)y=q}}
    D[i*4]=h(g);D[i*4+1]=h(y<-50?g-0.6:y);D[i*4+3]=KIND[w.type[i]*2+same(w.type,W,H,x,z)]}
  site.tex.needsUpdate=true}
function tick(dt){site.t+=dt;if(!site.w||site.t<0.8)return;site.t=0;if(tide())ground()}

// ---------------------------------------------------------------- the sun's shadow
// Read at the same five points as three.js reads it, but with their turn worked out once instead of ten sines and cosines
// for every dot on the screen, and not read at all on a face turned away from the light, which gets none of it either way.
(function(){var C=THREE.ShaderChunk,k,a,r,t=[];for(k=0;k<5;k++){a=k*2.399963229728653;r=Math.sqrt((k+0.5)/5);t.push('texture(shadowMap,vec3(shadowCoord.xy+tu_*'+(Math.cos(a)*r).toFixed(8)+'+tv_*'+(Math.sin(a)*r).toFixed(8)+',shadowCoord.z))')}
  C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \([\s\S]*?\) \* 0\.2;/,'float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2,co_=cos(phi),si_=sin(phi);vec2 tu_=vec2(co_,si_)*radius,tv_=vec2(-si_,co_)*radius;shadow=('+t.join('+')+')*0.2;');
  C.lights_fragment_begin=C.lights_fragment_begin.replace(/\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/,'( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap')})();

// ---------------------------------------------------------------- one material for every solid thing
// Lit by three's own Lambert model (sun, sky, shadows, the torch), with the picture's bumps, tints and shine added.
var VDEF='attribute float aL;varying float vL;varying vec2 vUvS;varying vec3 vWs;\n#include <common>',
  VSET='#include <project_vertex>\nvL=aL;vUvS=uv;\n#ifdef USE_INSTANCING\nvWs=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvWs=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif',
  FDEF='precision highp sampler2DArray;uniform sampler2DArray tS;uniform sampler2D tSite;uniform vec4 uSite;uniform float uHiS;uniform vec3 uMud,uHorC,uZenC;varying float vL;varying vec2 vUvS;varying vec3 vWs;float glo_=0.0;vec4 s_=vec4(0.5);\n'+
    'vec3 lean(vec3 N,vec3 P,vec2 uv,vec2 n){vec3 q0=dFdx(P),q1=dFdy(P);vec2 a=dFdx(uv),b=dFdy(uv);vec3 A=cross(q1,N),B=cross(N,q0);vec3 T=A*a.x+B*b.x,K=A*a.y+B*b.y;float d=max(dot(T,T),dot(K,K));float s=d<1e-20?0.0:inversesqrt(d);float z=sqrt(max(0.05,1.0-min(0.95,dot(n,n))));return normalize(T*(n.x*s)+K*(n.y*s)+N*z);}\n#include <common>',
  // the picture and its two tints
  FCOL='#include <color_fragment>\nfloat La=floor(vL+0.5);s_=La>19.5?vec4(0.5):texture(tS,vec3(vUvS,La));vec3 c_=diffuseColor.rgb;float li_=s_.b*2.0;\n'+
    'if(La<0.5){float mo=1.0-smoothstep(0.03,0.2,s_.a),k=clamp((s_.a-0.28)/0.72,0.0,1.0);vec3 br=c_*mix(vec3(0.82,0.80,0.83),vec3(1.14,1.01,0.89),k);c_=mix(br,mix(c_,vec3(0.66,0.63,0.57)*(0.30+0.70*smoothstep(0.12,0.55,dot(c_,vec3(0.34,0.5,0.16)))),0.72),mo);}'+
    'else if(La>2.5&&La<3.5)c_*=mix(vec3(0.84,0.90,0.98),vec3(1.14,1.02,0.90),s_.a);'+
    'else if(La>12.5&&La<13.5){float ru=smoothstep(0.58,0.98,s_.a)*smoothstep(0.50,0.72,texture(tS,vec3(vUvS*0.23+0.4,5.0)).a);c_=mix(c_,vec3(0.42,0.24,0.13),ru*0.55);glo_=0.35*(1.0-ru);li_=mix(1.0+(li_-1.0)*0.25,li_,ru);}'+
    'else if(La>5.5&&La<6.5){c_*=mix(vec3(0.86,1.0,0.80),vec3(1.22,1.08,0.80),s_.a);c_*=0.86+0.3*texture(tS,vec3(vUvS*0.13,5.0)).a;}'+
    'else c_*=mix(vec3(0.93,0.95,1.0),vec3(1.07,1.0,0.92),s_.a);'+
    'if(La>3.5&&La<4.5)glo_=0.10;if(La>18.5)glo_=La>19.5?1.3:0.55;c_*=li_;\n',
  // the foot of a wall, and how high the flood came
  FSITE='vec2 su_=vWs.xz/uSite.xy;vec2 so_=step(vec2(-0.01),su_)*step(su_,vec2(1.01));float in_=so_.x*so_.y;vec4 st_=texture2D(tSite,su_);float hg_=vWs.y-st_.r;'+
    // more than half a metre up and 69 cm over the flood line, none of this shows, so it is not worked out
    'if(in_>0.5&&(hg_<0.5||vWs.y-st_.g<0.69)){vec4 nz_=texture(tS,vec3(vec2(vWs.x+vWs.z,vWs.y)*0.33,5.0));float ln_=st_.g+0.05*(nz_.a-0.4);float up_=1.0-abs(normalize((vec4(vNormal,0.0)*viewMatrix).xyz).y);'+
    'c_*=mix(1.0,0.62+0.38*smoothstep(-0.05,0.5,hg_),up_);float mu_=smoothstep(ln_+0.035,ln_-0.01,vWs.y);c_=mix(c_,c_*vec3(0.62,0.55,0.44)+uMud*0.12,mu_*0.75*(0.8+0.4*nz_.a));'+
    'c_=mix(c_,uMud,smoothstep(0.03,0.0,abs(vWs.y-ln_+0.012))*0.35*nz_.b*2.0);float dw_=smoothstep(ln_+0.30+0.35*nz_.a,ln_,vWs.y)*(1.0-mu_);c_*=1.0-0.16*dw_;glo_=max(glo_,mu_*0.22);}\n',
  FEND='diffuseColor.rgb=c_;\n',
  FNOR='#include <normal_fragment_maps>\nif(uHiS>0.5){vec2 nn_=(s_.rg-0.5)*(vL<0.5?1.25:vL>4.5&&vL<5.5?0.8:2.0);normal=lean(normal,-vViewPosition,vUvS,nn_);}\n',
  // a little of the sky in anything smooth or wet, most at a low angle
  FEM='#include <emissivemap_fragment>\nif(glo_>0.0){vec3 vd_=normalize(vViewPosition);float f_=pow(1.0-max(dot(normal,vd_),0.0),4.0);vec3 rw_=(vec4(reflect(-vd_,normal),0.0)*viewMatrix).xyz;totalEmissiveRadiance+=mix(uHorC,uZenC,clamp(rw_.y,0.0,1.0))*glo_*(0.10+0.9*f_)*smoothstep(-0.35,0.25,rw_.y)*0.55;}\n';
var sky={hor:{value:new THREE.Color(0xf3dfbd)},zen:{value:new THREE.Color(0x4f86c0)},sun:{value:new THREE.Vector3(0,1,0)},sunC:{value:new THREE.Color(0xffd7a0)},cam:{value:new THREE.Vector3()},day:{value:1}};
function wire(sh){sh.uniforms.tS=U.tS;sh.uniforms.tSite=U.tSite;sh.uniforms.uSite=U.uSite;sh.uniforms.uHiS=U.uHiS;sh.uniforms.uMud=U.uMud;sh.uniforms.uHorC=sky.hor;sh.uniforms.uZenC=sky.zen}
// o: {site: false for things held in the hand, side, clip}
function skin(o){o=o||{};var m=new THREE.MeshLambertMaterial({vertexColors:true,side:o.side||THREE.FrontSide}),st=o.site!==false;if(o.clip)m.clippingPlanes=[o.clip];m.userData.keep=true;
  m.onBeforeCompile=function(sh){wire(sh);sh.vertexShader=sh.vertexShader.replace('#include <common>',VDEF).replace('#include <project_vertex>',VSET);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',FDEF).replace('#include <color_fragment>',FCOL+(st?FSITE:'')+FEND).replace('#include <normal_fragment_maps>',FNOR).replace('#include <emissivemap_fragment>',FEM)};
  m.customProgramCacheKey=function(){return'ewskin'+(st?1:0)};return m}

// ---------------------------------------------------------------- the ground
// Each kind of ground has its own picture. Where two kinds meet, soft ones (grass, soil, gravel, sand, snow) wander over
// the line; two hard ones keep it straight. G holds game.js's own values: time, light, the ripple noise.
var GLAY=[6,7,8,7,9,10,5,11,12,17,12],GSC=[0.62,0.5,0.55,1.5,1.0,0.8,0.42,0.6,0.35,0.9,0.35];
function earth(G){var m=new THREE.MeshLambertMaterial({vertexColors:true});m.userData.keep=true;
  m.onBeforeCompile=function(sh){wire(sh);var u=sh.uniforms;u.tN=G.tN;u.uT=G.uT;u.uSunC=G.uSunC;u.uDay=G.uDay;u.uHi=G.uHi;u.uTC=U.uTC;u.uTP=U.uTP;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','attribute float aPat;attribute float aWet;attribute float aWd;attribute float aDug;varying float vPat;varying float vWet;varying float vWd;varying float vDug;varying vec3 vWp;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nvPat=aPat;vWet=aWet;vWd=aWd;vDug=aDug;vWp=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','precision highp sampler2DArray;uniform sampler2DArray tS;uniform sampler2D tSite,tN;uniform vec4 uSite;uniform vec3 uHorC,uZenC,uSunC,uMud,uTC[11];uniform float uTP[11],uT,uDay,uHi,uHiS;varying float vPat;varying float vWet;varying float vWd;varying float vDug;varying vec3 vWp;vec2 lean_=vec2(0.0);float wetg_=0.0;\n'+
      'const float GL_[11]=float[11]('+GLAY.map(function(v){return v.toFixed(1)}).join(',')+');const float GS_[11]=float[11]('+GSC.map(function(v){return v.toFixed(3)}).join(',')+');\n'+
      'float ht_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n#include <common>')
    .replace('#include <color_fragment>','#include <color_fragment>\nvec2 pw_=vWp.xz,su_=pw_/uSite.xy;bool in_=su_.x>=0.0&&su_.y>=0.0&&su_.x<=1.0&&su_.y<=1.0;vec3 g_=texture2D(tN,pw_*0.43).rgb;float big_=texture2D(tN,pw_*0.071+0.3).b;'+
      'vec3 c_=diffuseColor.rgb;float P_=vPat,La=8.0,sc_=0.55,ao_=1.0,ln_=-99.0;int ty_=-1;'+
      'if(in_){vec4 st_=texture2D(tSite,su_);ao_=st_.b;ln_=st_.g;ivec2 mx_=ivec2(uSite.zw)-1;ivec2 a_=clamp(ivec2(floor(pw_/'+CS.toFixed(2)+')),ivec2(0),mx_);float k0_=texelFetch(tSite,a_,0).a;int t0_=int(k0_+0.5),t1_=t0_;'+
        // the line only wanders where two kinds meet: a cell whose neighbours are all its own kind is marked with a quarter
        'if(k0_-float(t0_)<0.1){vec2 wv_=(texture2D(tN,pw_*0.9).rg-0.5)*0.36+(texture2D(tN,pw_*3.7).gr-0.5)*0.16;t1_=int(texelFetch(tSite,clamp(ivec2(floor((pw_+wv_)/'+CS.toFixed(2)+')),ivec2(0),mx_),0).a+0.5);}bool s0_=t0_==0||t0_==2||t0_==5||t0_>=7&&t0_!=9,s1_=t1_==0||t1_==2||t1_==5||t1_>=7&&t1_!=9;ty_=(s0_||s1_)?t1_:t0_;ty_=clamp(ty_,0,10);c_=uTC[ty_]*(1.0-vDug);P_=uTP[ty_];La=GL_[ty_];sc_=GS_[ty_];if(ty_==9)P_=0.0;}'+
      'else{float lu_=dot(c_,vec3(0.33));La=lu_>0.7?12.0:c_.g>c_.r*1.08?6.0:8.0;sc_=La>11.0?0.35:0.6;}'+
      // slabs: each one shifted, toned and tilted a little on its own; a joint between them
      'vec2 uv_=pw_*sc_,dx_=dFdx(uv_),dy_=dFdy(uv_);float j_=0.0;vec2 bv_=vec2(0.0);if(P_>0.02){vec2 q_=pw_/P_,f_=fract(q_)-0.5,id_=floor(q_);vec2 e_=abs(f_);float ed_=(0.5-max(e_.x,e_.y))*P_;float h_=ht_(id_),h2_=ht_(id_+7.3);uv_+=vec2(h_,h2_)*7.0;'+
        'float w_=0.004+0.007*min(1.0,P_*1.4)*(0.6+0.8*g_.g),fw_=max(1e-4,length(vec2(length(dFdx(pw_)),length(dFdy(pw_)))));j_=clamp((w_-ed_)/fw_+0.5,0.0,1.0)*min(1.0,w_*2.0/fw_);float be_=smoothstep(w_+0.016,w_,ed_)*(1.0-j_)*smoothstep(0.03,0.008,fw_);bv_=(e_.x>e_.y?vec2(sign(f_.x),0.0):vec2(0.0,sign(f_.y)))*be_*0.6+(vec2(h_,h2_)-0.5)*0.05;c_*=0.90+0.19*h_;}'+
      'vec4 s_=textureGrad(tS,vec3(uv_,La),dx_,dy_);lean_=(s_.rg-0.5)*2.0*(1.0-j_)+bv_;'+
      'float mac_=(0.86+0.28*big_)*(0.93+0.14*g_.b);'+
      'if(La<6.5&&La>5.5){c_*=mix(vec3(0.92,0.95,0.80),vec3(1.38,1.05,0.78),clamp(s_.a*0.7+big_*0.5-0.1,0.0,1.0))*mac_;c_*=s_.b*2.1;}'+
      'else{c_*=mix(vec3(0.92,0.95,1.0),vec3(1.09,1.0,0.90),s_.a)*mac_*s_.b*2.12;}'+
      // the joints: dark grit, with moss where it stays damp
      'c_=mix(c_,c_*0.42+vec3(0.03,0.04,0.012)*uDay*smoothstep(0.45,0.75,g_.r)*step(0.5,P_)*2.0,j_*0.85);'+
      // what the flood leaves behind it: a film of silt in the low places
      'float sil_=smoothstep(ln_+0.02,ln_-0.10,vWp.y)*smoothstep(0.42,0.75,g_.r*0.6+big_*0.5)*step(0.5,float(ty_));c_=mix(c_,uMud*(0.8+0.5*s_.b),sil_*0.45);'+
      'float wet_=clamp(vWet,0.0,1.0)*(0.72+0.4*g_.g);wet_=min(wet_,1.0);c_*=mix(1.0,0.54,wet_)*ao_;wetg_=wet_;'+
      // under water the ground takes on the colour of the silt in it
      'float uw_=smoothstep(0.0,0.18,vWd);c_=mix(c_,vec3(0.32,0.25,0.15),uw_*0.55);diffuseColor.rgb=c_;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(uHiS>0.5){normal=normalize(normal+(viewMatrix*vec4(lean_.x,0.0,lean_.y,0.0)).xyz*0.85*(1.0-0.55*wetg_*step(0.5,float(ty_))));}')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+
      // wet ground takes in the sky at a low angle: hard ground more than grass
      'if(wetg_>0.0){vec3 vd_=normalize(vViewPosition);float fr_=pow(1.0-max(dot(normal,vd_),0.0),4.0);vec3 rw_=(vec4(reflect(-vd_,normal),0.0)*viewMatrix).xyz;totalEmissiveRadiance+=mix(uHorC,uZenC,clamp(rw_.y*1.4,0.0,1.0))*(0.03+0.5*fr_)*wetg_*(1.0-uw_)*(ty_==0?0.12:ty_==2?0.3:0.62)*ao_;}'+
      // caustics: sunlight focused by the ripples into a moving net of bright lines on the bottom of shallow water
      'if(uHi>0.5&&vWd>0.004&&vWd<0.3){vec2 cp_=vWp.xz*1.25;float c1_=texture2D(tN,cp_*0.61+vec2(uT*0.031,uT*0.019)).b;float c2_=texture2D(tN,cp_*0.73-vec2(uT*0.023,-uT*0.029)+0.5).b;'+
      'float ca_=pow(max(0.0,1.0-abs(c1_-c2_)*3.2),6.0);totalEmissiveRadiance+=uSunC*uDay*ca_*0.55*smoothstep(0.004,0.03,vWd)*exp(-vWd*11.0);}')};
  m.customProgramCacheKey=function(){return'ewearth'};return m}

// ---------------------------------------------------------------- windows
// A pane is one flat face, but behind the glass there is a room: the eye's line is followed in to its back wall, side
// walls, floor and ceiling, with curtains just inside, and the sky lies over it more the lower you look along it.
// uv: metres from the pane's lower left corner. colour: (a number of its own, how lit it is (1 and over: a cold light, 1.8
// is cold and 0.8 strong), kind: 0 home, 0.33 launderette, 0.42 to 0.66 a shop, 1 a bare room) and aL: its width + 100 x its height in centimetres (whole numbers).
function pane(clip){var m=new THREE.MeshLambertMaterial({vertexColors:true});if(clip)m.clippingPlanes=[clip];m.userData.keep=true;
  m.onBeforeCompile=function(sh){wire(sh);sh.uniforms.uCamP=sky.cam;sh.uniforms.uDayL=sky.day;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','attribute float aL;varying vec2 vUvS;varying vec3 vWs,vWn;varying vec2 vSz;\n#include <common>').replace('#include <project_vertex>','#include <project_vertex>\nvUvS=uv;vWs=(modelMatrix*vec4(transformed,1.0)).xyz;vWn=normal;vSz=vec2(mod(aL,1000.0),floor(aL/1000.0))*0.01;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','precision highp sampler2DArray;uniform sampler2DArray tS;uniform vec3 uCamP,uHorC,uZenC;uniform float uDayL,uHiS;varying vec2 vUvS;varying vec3 vWs,vWn;varying vec2 vSz;float hp_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n#include <common>')
    .replace('#include <color_fragment>','#include <color_fragment>\nvec3 id_=vColor.rgb;diffuseColor.rgb=vec3(0.0);')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+
      '{vec3 N=normalize(vWn),V=normalize(vWs-uCamP),Tn=normalize(cross(vec3(0.0,1.0,0.0),N));float c0=max(0.02,-dot(V,N));vec3 d=vec3(dot(V,Tn),V.y,c0);vec2 p=vUvS;float fw_=length(fwidth(vUvS)),se=floor(id_.r*997.0+0.5)*0.131,cold=step(1.001,id_.g),lit=id_.g-cold,kd=id_.b;'+
      'vec3 lt=mix(mix(uHorC,uZenC,0.4)*0.60*(0.25+0.75*uDayL),mix(vec3(1.0,0.76,0.42),vec3(0.78,0.90,1.0),cold),lit);vec3 col=vec3(0.0);'+
      'float D=kd>0.25&&kd<0.75?1.6:2.6,x0=-0.9-hp_(vec2(se,1.0)),x1=vSz.x+0.7+hp_(vec2(se,2.0)),y0=kd>0.75?-1.2:-0.95,y1=vSz.y+0.45;'+
      'float tz=D/d.z,tx=(d.x>0.0?x1-p.x:x0-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=(d.y>0.0?y1-p.y:y0-p.y)/(abs(d.y)<1e-4?1e-4:d.y);float t=min(tz,min(abs(tx),abs(ty)));vec3 h=vec3(p,0.0)+d*t;float dp=h.z/D;'+
      'vec3 wc=mix(vec3(0.62,0.58,0.48),mix(vec3(0.42,0.52,0.52),vec3(0.62,0.46,0.40),hp_(vec2(se,5.0))),0.6);'+
      'if(t==tz){col=wc*0.62;vec2 q=vec2(h.x-x0,h.y-y0);float fx=x0+0.5+hp_(vec2(se,3.0))*1.2;if(kd<0.25){float so=step(fx,h.x)*step(h.x,fx+1.5)*step(h.y,-0.1+0.12*step(abs(h.x-fx-0.75),0.6));col=mix(col,vec3(0.16,0.13,0.12),so);vec2 pf=abs(vec2(h.x-fx-0.7,h.y-0.75))-vec2(0.34,0.25);float pi=max(pf.x,pf.y);col=mix(col,vec3(0.22,0.15,0.09),step(pi,0.0));col=mix(col,vec3(0.45,0.52,0.56)*(0.7+0.4*h.y),step(pi,-0.05));}}'+
      'else if(t==abs(tx))col=wc*mix(0.85,0.55,dp);else if(d.y>0.0)col=vec3(0.62,0.60,0.56)*mix(1.0,0.6,dp);else col=vec3(0.34,0.24,0.16)*mix(1.0,0.5,dp);'+
      'col*=mix(1.0,0.45,dp)*lt*1.15;'+
      // a shop: shelves of goods a little way in
      'if(kd>0.25&&kd<0.4){vec2 g=p+d.xy*(1.1/d.z);float rw=floor((g.y+0.55)/0.78);vec2 q=vec2((fract(g.x/0.66+0.3)-0.5)*0.66,fract((g.y+0.55)/0.78)*0.78-0.40);if(rw>-1.0&&rw<2.0){float r=length(q);col=vec3(0.66,0.69,0.72);col=mix(col,vec3(0.34,0.38,0.42),step(r,0.235));col=mix(col,vec3(0.10,0.14,0.18)+0.10*step(0.1,q.x+q.y),step(r,0.19));if(q.y>0.27)col=mix(vec3(0.30,0.36,0.44),vec3(0.9,0.6,0.2),step(length(q-vec2(0.2,0.31)),0.02));if(abs(q.x)>0.318||q.y>0.365)col*=0.4;col*=lt*(1.0-0.12*rw);}else col*=0.8;}'+
      // a shop by what it sells (0.04 apart: 0.42 loaves, 0.46 fruit, 0.50 a bit of everything, 0.54 a cafe, 0.58 clothes on a rail, 0.62 tins, 0.66 books)
      'if(kd>0.4&&kd<0.75){float sk=floor((kd-0.4)*25.0);vec2 g=p+d.xy*(0.75/d.z);float ry=(g.y+0.9)/0.42,row=floor(ry),fy=fract(ry)*0.42,u,cx,fx2,a,b;vec2 q;vec3 bk=col*0.7,av=vec3(0.24,0.21,0.17)*lt;float cs=0.17;'+
        'bool wd=fy<0.03&&sk!=3.0&&sk!=4.0;vec3 gd=wd?vec3(0.30,0.22,0.15)*lt*1.3:bk;'+
        'if(sk<0.5){cs=0.27;u=g.x/cs+row*0.37;cx=floor(u);a=hp_(vec2(cx,row+se));b=hp_(vec2(cx+4.0,row+se));q=vec2((fract(u)-0.5)*cs,fy-0.095)/vec2(0.085+0.035*a,0.045+0.035*b);float r=length(q);av=vec3(0.36,0.22,0.10)*lt;if(!wd){if(r<1.0&&b>0.1)gd=mix(vec3(0.70,0.45,0.19),vec3(0.42,0.22,0.09),a)*(1.12-0.5*r*r)*(1.0+0.3*step(0.8,cos(q.x*8.0+q.y*2.5)))*lt;else if(fy<0.062)gd=vec3(0.40,0.29,0.16)*(0.75+0.35*step(0.5,fract(g.x*28.0)))*lt;}}'+
        'else if(sk<1.5){cs=0.075;u=g.x/0.44+row*0.37;a=hp_(vec2(floor(u),row+se))*6.0;vec3 fc=a<1.0?vec3(0.62,0.12,0.09):a<2.0?vec3(0.82,0.38,0.06):a<3.0?vec3(0.32,0.47,0.13):a<4.0?vec3(0.82,0.64,0.15):a<5.0?vec3(0.33,0.13,0.27):vec3(0.55,0.60,0.26);av=fc*0.6*lt;if(!wd){float v=(fy-0.095)/0.062,r2=floor(v);q=fract(vec2(g.x/cs+0.5*mod(r2,2.0),v))-0.5;if(fy<0.10)gd=vec3(0.50,0.37,0.21)*(0.65+0.4*step(0.18,fract(fy/0.034)))*step(0.03,fract(u))*lt;else if(v<3.0&&abs(fract(u)-0.5)<0.49-0.05*r2)gd=fc*(1.15-2.3*dot(q,q))*(1.0+0.5*step(length(q-vec2(-0.14,0.16)),0.09))*lt;}}'+
        'else if(sk<2.5){u=g.x/cs+row*0.37;cx=floor(u);fx2=fract(u);float hh=0.12+0.2*hp_(vec2(cx,row+se));if(!wd&&fy<hh&&fx2>0.08&&fx2<0.92&&hp_(vec2(cx+3.0,row*2.0+se))>0.14)gd=(vec3(0.44,0.41,0.36)*(0.75+0.5*hp_(vec2(cx+9.0,row+se)))+(0.22-0.10*lit)*cos(6.2832*(hp_(vec2(cx*1.7,row+se*1.3))+vec3(0.0,0.35,0.62))))*lt*(0.75+0.4*fy);}'+
        'else if(sk<3.5){cs=0.5;av=bk;gd=col;u=g.x/0.85+se;q=vec2((fract(u)-0.5)*0.85,g.y-vSz.y+0.42);if(abs(q.x)<0.006&&q.y>0.0)gd=vec3(0.05);if(q.y<0.02&&q.y>-0.13&&abs(q.x)<0.05-0.75*q.y)gd=vec3(0.16,0.30,0.27)*lt*1.4;if(length(q+vec2(0.0,0.15))<0.045)gd=vec3(1.0,0.82,0.5);vec2 n=p+d.xy*(0.06/d.z);if(n.y<vSz.y*0.42)gd=av=vec3(0.70,0.62,0.48)*(0.80+0.16*sin(n.x*46.0+1.2*sin(n.y*4.0)))*(n.y>vSz.y*0.38||fract(n.y*7.0)<0.12?0.82:1.0)*lt;else if(n.y<vSz.y*0.42+0.022)gd=av=vec3(0.62,0.47,0.18)*lt;}'+
        'else if(sk<4.5){u=g.x/cs+0.3;cx=floor(u);fx2=fract(u)-0.5;a=hp_(vec2(cx,se));b=hp_(vec2(cx+5.0,se));float ty2=vSz.y-0.28;gd=bk;av=vec3(0.34,0.33,0.34)*lt;if(abs(g.y-ty2)<0.014)gd=vec3(0.6)*lt;else if(g.y<ty2&&g.y>ty2-0.07&&abs(fx2)<0.03)gd=vec3(0.45)*lt;else if(g.y<ty2-0.07-0.22*abs(fx2)&&g.y>ty2-0.75-0.45*b)gd=(vec3(0.40,0.38,0.36)*(0.5+0.8*a)+0.10*cos(6.2832*(b+vec3(0.0,0.33,0.67))))*(0.85+0.25*cos(fx2*14.0+a*6.0))*(1.0-0.9*step(0.46,abs(fx2)))*lt+0.05*step(0.9,cos(fx2*9.0+g.y*2.0))*lt;}'+
        'else if(sk<5.5){cs=0.15;u=g.x/cs+row*0.37;cx=floor(u);fx2=(fract(u)-0.5)*2.0;a=hp_(vec2(cx,row+se));b=hp_(vec2(cx+7.0,row+se));float hh=0.14+0.11*step(0.5,a);if(!wd&&fy<0.03+hh&&abs(fx2)<0.88&&b>0.10){vec3 tc=a<0.3?vec3(0.55,0.56,0.57):vec3(0.40,0.37,0.33)+0.22*cos(6.2832*(b+vec3(0.0,0.3,0.6)));gd=(fy>0.018+hh?vec3(0.62):fy>0.03+hh*0.25&&fy<0.03+hh*0.75?mix(tc,vec3(0.66,0.63,0.55),step(abs(fx2),0.45)*step(0.45,b)):tc*0.85)*(0.45+0.65*sqrt(max(0.0,1.0-fx2*fx2)))*lt;}}'+
        'else{cs=0.036;u=g.x/cs+row*0.37;cx=floor(u);fx2=fract(u);a=hp_(vec2(cx,row+se));b=hp_(vec2(cx*1.7,row+se*1.3));float hh=0.20+0.09*a;if(!wd&&fy<0.03+hh&&hp_(vec2(floor(cx/9.0),row*2.0+se))>0.16){gd=(vec3(0.36,0.32,0.27)*(0.6+0.7*a)+(0.20-0.08*lit)*cos(6.2832*(b+vec3(0.0,0.30,0.58))))*(0.55+0.55*sin(3.1416*fx2))*lt;if(abs(fy-0.03-hh*0.76)<0.012)gd=mix(gd,vec3(0.74,0.62,0.36)*lt,0.7);}av=wd?gd:fy<0.27?vec3(0.27,0.23,0.19)*lt:bk;}'+
        'col=mix(gd,av,smoothstep(0.35,1.1,fw_/cs));}'+
      // curtains or a blind, just inside
      'if(kd<0.25){vec2 g=p+d.xy*(0.07/d.z);float cw=vSz.x*(0.13+0.13*hp_(vec2(se,7.0))),k=min(g.x,vSz.x-g.x);vec3 cc=mix(vec3(0.72,0.66,0.55),0.45+(0.35-0.15*lit)*cos(6.2832*(hp_(vec2(se,11.0))+vec3(0.0,0.33,0.67))),0.55);float fo=0.78+0.22*sin(g.x*58.0+1.5*sin(g.y*3.0));float bl=step(0.72,hp_(vec2(se,13.0)));if(bl>0.5){float by=vSz.y*(0.45+0.4*hp_(vec2(se,17.0)));if(g.y>by)col=mix(cc,vec3(0.82,0.78,0.68),0.5)*lt*0.9*(0.94+0.06*step(0.5,fract(g.y*9.0)));}else if(k<cw*(1.0+0.12*sin(g.y*5.0)))col=cc*fo*lt*0.95;'+
        'if(hp_(vec2(se,19.0))>0.66){vec2 pl=vec2(g.x-vSz.x*(0.35+0.3*hp_(vec2(se,23.0))),g.y);if(abs(pl.x)<0.055&&pl.y<0.09)col=vec3(0.45,0.22,0.14)*lt;else if(length((pl-vec2(0.0,0.17))*vec2(1.0,0.8))<0.085+0.03*sin(atan(pl.y-0.17,pl.x)*7.0))col=vec3(0.14,0.24,0.10)*lt;}}'+
      // the glass: a faint wobble, the sky and the ground over the way in it
      'col*=1.0+2.9*lit;col=mix(col,1.0-exp(-1.25*col),lit);vec2 wb=uHiS>0.5?(texture(tS,vec3(vWs.xy*0.12+vWs.z*0.12,5.0)).rg-0.5)*0.12:vec2(0.0);vec3 R=reflect(V,normalize(N+Tn*wb.x+vec3(0.0,wb.y,0.0)));vec3 rc=R.y>0.0?mix(uHorC,uZenC,clamp(R.y*1.3,0.0,1.0)):mix(uHorC*0.42,vec3(0.10,0.12,0.09)*(0.3+0.7*uDayL),clamp(-R.y*3.0,0.0,1.0));float fr=0.20+0.80*pow(1.0-c0,3.0);col=mix(col,rc,min(0.92,fr*(1.0-0.45*lit)));'+
      'totalEmissiveRadiance=col;}\n')};
  m.customProgramCacheKey=function(){return'ewpane'};return m}

// ---------------------------------------------------------------- leaves
// Sprays of leaves on flat cards: four pictures in one (0 a branch of broad leaves, 1 a clipped hedge, 2 fern and nettle,
// 3 grass standing up). Grey, so each card is tinted by its own colour.
var leafT=null;
function leafTex(){if(leafT)return leafT;var N=256,c=document.createElement('canvas');c.width=c.height=N*2;var x=c.getContext('2d',{willReadFrequently:true}),r=(function(a){return function(){a=(a*16807)%2147483647;return a/2147483647}})(4711),k,j;
  function leaf(px,py,an,l,w,v){x.save();x.translate(px,py);x.rotate(an);var g=x.createLinearGradient(0,-w,0,w);g.addColorStop(0,'rgb('+v*0.80+','+v*0.80+','+v*0.80+')');g.addColorStop(0.49,'rgb('+v+','+v+','+v+')');g.addColorStop(0.51,'rgb('+v*0.9+','+v*0.9+','+v*0.9+')');g.addColorStop(1,'rgb('+v*0.72+','+v*0.72+','+v*0.72+')');x.fillStyle=g;
    x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*0.35,-w*1.25,l,0);x.quadraticCurveTo(l*0.35,w*1.25,0,0);x.fill();x.strokeStyle='rgba(255,255,255,0.35)';x.lineWidth=1;x.beginPath();x.moveTo(0,0);x.lineTo(l*0.95,0);x.stroke();x.restore()}
  function tile(tx,ty,f){x.save();x.beginPath();x.rect(tx*N,ty*N,N,N);x.clip();x.translate(tx*N,ty*N);f();x.restore()}
  tile(0,0,function(){var L=[];for(k=0;k<7;k++){var a=k/7*6.283+r()*0.5,len=70+r()*34;x.strokeStyle='rgb(92,84,74)';x.lineWidth=3;x.beginPath();x.moveTo(N/2,N/2);x.lineTo(N/2+Math.cos(a)*len,N/2+Math.sin(a)*len);x.stroke();for(j=1;j<6;j++){var t=j/5,bx=N/2+Math.cos(a)*len*t,by=N/2+Math.sin(a)*len*t;L.push([bx,by,a+0.9+r()*0.4],[bx,by,a-0.9-r()*0.4])}L.push([N/2+Math.cos(a)*len,N/2+Math.sin(a)*len,a])}
    L.sort(function(){return r()-0.5});L.forEach(function(q){leaf(q[0],q[1],q[2],26+r()*14,8+r()*4,150+r()*95)})});
  tile(1,0,function(){for(k=0;k<230;k++){var a=r()*6.283,d=Math.sqrt(r())*104;leaf(N/2+Math.cos(a)*d,N/2+Math.sin(a)*d,r()*6.283,13+r()*8,4.5+r()*2.5,120+130*Math.min(1,k/230+r()*0.2))}});
  tile(0,1,function(){for(k=0;k<9;k++){var a=-1.57+(k-4)*0.3+r()*0.1,len=100+r()*36,px=N/2+(k-4)*3,py=N-14;for(j=0;j<17;j++){var t=j/16,b=a+(k-4)*0.05*t*2,qx=px+Math.cos(b)*len*t*1.2,qy=py+Math.sin(b)*len*t*1.45,s=(1-t*0.8)*24;leaf(qx,qy,b+1.15,s,3.6,140+t*90);leaf(qx,qy,b-1.15,s,3.6,130+t*90)}}});
  tile(1,1,function(){for(k=0;k<46;k++){var px=30+r()*196,h=110+r()*125,ln=(r()-0.5)*90,v=120+r()*120,w=3+r()*3;var g=x.createLinearGradient(0,N,0,N-h);g.addColorStop(0,'rgb('+v*0.45+','+v*0.45+','+v*0.45+')');g.addColorStop(1,'rgb('+v+','+v+','+v+')');x.fillStyle=g;x.beginPath();x.moveTo(px-w,N);x.quadraticCurveTo(px-w*0.5+ln*0.2,N-h*0.6,px+ln,N-h);x.quadraticCurveTo(px+w*0.7+ln*0.2,N-h*0.55,px+w,N);x.fill()}});
  // see-through texels keep a leaf's grey, so edges do not go dark when the picture is seen small
  var im=x.getImageData(0,0,N*2,N*2),d=im.data,out=new Uint8Array(d.length);for(k=0;k<d.length;k+=4){var al=d[k+3];out[k]=al>8?d[k]:150;out[k+1]=al>8?d[k+1]:150;out[k+2]=al>8?d[k+2]:150;out[k+3]=al}
  leafT=new THREE.DataTexture(out,N*2,N*2,THREE.RGBAFormat);leafT.generateMipmaps=true;leafT.minFilter=THREE.LinearMipmapLinearFilter;leafT.magFilter=THREE.LinearFilter;leafT.anisotropy=4;leafT.needsUpdate=true;return leafT}
// lit as part of the round shape they belong to (their normals point out from its middle), with light coming through
function leaf(clip,aa){var m=new THREE.MeshLambertMaterial({vertexColors:true,map:leafTex(),alphaTest:0.42,side:THREE.DoubleSide});if(aa)m.alphaToCoverage=true;if(clip)m.clippingPlanes=[clip];m.userData.keep=true;
  m.onBeforeCompile=function(sh){sh.uniforms.uClk=U.uClk;sh.uniforms.uSunD=sky.sun;sh.uniforms.uSunC=sky.sunC;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','uniform float uClk;\n#include <common>').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat wi_=uClk*1.35+position.x*0.7+position.z*0.9;transformed+=vec3(sin(wi_),0.35*sin(wi_*1.7+1.0),cos(wi_*0.83))*0.018*(0.6+0.4*sin(uClk*0.37+position.x*0.1));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','uniform vec3 uSunD,uSunC;\n#include <common>').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(vNormal);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{vec3 sv_=(viewMatrix*vec4(uSunD,0.0)).xyz;float tr_=pow(max(dot(normalize(-vViewPosition),sv_),0.0),3.0);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*tr_*0.30;}')};
  m.customProgramCacheKey=function(){return'ewleaf'};return m}

return{LAY:LAY,U:U,sky:sky,init:init,ask:ask,work:work,finish:finish,site:newSite,tick:tick,ground:function(){if(site.w)ground()},skin:skin,earth:earth,pane:pane,leaf:leaf,leafTex:leafTex,wire:wire,BASE:BASE,MAKE:MAKE,get size(){return made},get rt(){return rt},get map(){return site},lean:FDEF};
})();
