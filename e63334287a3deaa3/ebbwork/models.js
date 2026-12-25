/* Flood Crew (first built as Ebbwork): puts a job site together. The shapes come from kit.js (a box of parts), things.js
   (houses, fences, trees, the van...) and hands.js (gloves and tools); surfaces.js says what they are made of. All of it
   is built here in the browser: no model or image files. game.js calls EWLook.level(world, materials) for a job site,
   EWLook.dyn(...) for what the player has placed, and EWLook.hands(camera). */
var EWLook=(function(){
'use strict';
var CS=EW.CS,KIT=EWKit,K=KIT.K,LK=window.FloodLooks,LAY=KIT.LAY,TH=EWThings,Batch=KIT.Batch,UNIT=KIT.UNIT,rnd=KIT.rnd,shade=KIT.shade,M4=KIT.M4,V=KIT.V,Q=KIT.Q,SC=KIT.SC,E=KIT.E,UP=KIT.UP;
var house=TH.house,fence=TH.fence,hedge=TH.hedge,shed=TH.shed,thing=TH.thing,deco=TH.deco,KINDS=TH.KINDS;

// a picture drawn once on a canvas (for a story's own signs and glows)
function tex(N,draw){var c=document.createElement('canvas');c.width=c.height=N;var x=c.getContext('2d');draw(x,N);var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
// The materials a site is drawn with. Everything solid shares one (EWSurf.skin); windows and leaves have their own.
var MS=null,MSC=null;
function mats(clip){if(MS&&MSC===clip)return MS;MSC=clip;var s=EWSurf.skin({clip:clip});return MS={brick:s,wood:s,roof:s,plain:s,glass:s,win:EWSurf.pane(clip),leaf:EWSurf.leaf(clip),debris:EWSurf.skin({site:false,side:THREE.DoubleSide})}}
// Give any geometry what those materials need: a colour, which close-up picture, and where on it
function dress(g,layer,us){var n=g.attributes.position.count,k;if(!g.attributes.normal)g.computeVertexNormals();
  if(!g.attributes.color)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));
  if(!g.attributes.aL){g.setAttribute('aL',new THREE.BufferAttribute(new Float32Array(n).fill(layer==null?LAY.paint:layer),1));var P=g.attributes.position.array,N=g.attributes.normal.array,u=new Float32Array(n*2);us=us||KIT.rep(layer==null?LAY.paint:layer);
    for(k=0;k<n;k++){var X=Math.abs(N[k*3]),Y=Math.abs(N[k*3+1]),Z=Math.abs(N[k*3+2]),x=P[k*3],y=P[k*3+1],z=P[k*3+2];if(Y>=X&&Y>=Z){u[k*2]=x;u[k*2+1]=z}else if(X>=Z){u[k*2]=z;u[k*2+1]=y}else{u[k*2]=x;u[k*2+1]=y}u[k*2]*=us;u[k*2+1]*=us}g.setAttribute('uv',new THREE.BufferAttribute(u,2))}
  return g}

function signTex(text,bg,fg){var c=document.createElement('canvas');c.width=256;c.height=64;var x=c.getContext('2d');x.fillStyle=bg||'#f1ead2';x.fillRect(0,0,256,64);x.strokeStyle=fg||'#1d2a33';x.lineWidth=5;x.strokeRect(3,3,250,58);
  x.fillStyle=fg||'#1d2a33';x.font='700 34px "Barlow Condensed",Arial Narrow,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,34,236);return new THREE.CanvasTexture(c)}
var swirlTex=(function(){var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d');x.translate(64,64);x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=3;x.lineCap='round';
  for(var a=0;a<6;a++){x.rotate(6.283/6);x.beginPath();for(var t=0;t<1;t+=0.04){var r=6+t*56,an=t*3.4;x.globalAlpha=1-t;x.lineTo(Math.cos(an)*r,Math.sin(an)*r)}x.stroke()}return new THREE.CanvasTexture(c)})();

// ---------------------------------------------------------------- leaves and litter
// one fallen leaf in the flat, its stalk to -x: a lobed outline round a raised midrib, its edges curling up. f: how light
function leafInto(P,C,x,z,a,s,f,curl){var O=[[-0.5,0],[-0.34,0.17],[-0.36,0.36],[-0.13,0.27],[0.02,0.46],[0.12,0.25],[0.33,0.27],[0.27,0.12],[0.52,0]],ca=Math.cos(a),sa=Math.sin(a),k,t;
  function pt(q,m){var u=q[0],v=q[1]*m,h=0.05*(1-Math.abs(u))-0.02+curl*(u*u*0.5+v*v*1.1)-(Math.abs(v)<0.01?0.03:0);return[x+(u*ca-v*sa)*s,h*s,z+(u*sa+v*ca)*s]}
  function put(a,b,c,fa,fb){var q=[a,b,c],g=[fa,fb,fb];for(t=0;t<3;t++){P.push(q[t][0],q[t][1],q[t][2]);C.push(g[t]*f,g[t]*f*0.98,g[t]*f*0.95)}}
  for(var m=-1;m<=1;m+=2)for(k=0;k<O.length-1;k++){var c0=pt([O[k][0]*0.55-0.04,0],1),b=pt(O[k],m),c=pt(O[k+1],m),d=pt([O[k+1][0]*0.55-0.04,0],1);if(m>0){put(c0,b,c,0.8,1.04);put(c0,c,d,0.8,1.04)}else{put(c0,c,b,0.74,0.98);put(c0,d,c,0.74,0.98)}}
  var st=[pt([-0.5,0],1),pt([-0.86,0.05],1),pt([-0.86,0.09],1)];put(st[0],st[1],st[2],0.6,0.5)}
function geoOf(P,C){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(C)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g}
var DEBK=[
  {geo:function(){var P=[],C=[];leafInto(P,C,0,0,0.3,0.30,1,0.35);if(K.hi){leafInto(P,C,-0.09,0.075,2.3,0.2,0.80,0.6);leafInto(P,C,0.08,-0.085,-1.9,0.17,1.18,0.5)}return geoOf(P,C)},
    cols:[0xc9852b,0xa9641f,0xd9a531,0x8a8f2f,0xb04a1f,0xd46a2a],lift:0.014,scale:1.25,shadow:false,layer:LAY.render},                                    // 0 leaves
  {geo:function(){var b=new Batch(LAY.bark),c=0xffffff;b.pipe([[-0.25,0,0.012],[-0.1,0.012,-0.008],[0.06,0.004,0.01],[0.25,0.014,-0.012]],0.0135,c,LAY.bark,K.hi?7:5);b.pipe([[-0.06,0.01,-0.004],[0.03,0.022,-0.06],[0.1,0.018,-0.115]],0.007,c,LAY.bark,5);if(K.hi){b.pipe([[0.08,0.006,0.008],[0.14,0.02,0.05],[0.21,0.026,0.07]],0.006,c,LAY.bark,5);b.pipe([[-0.17,0.006,0.004],[-0.13,0.02,0.045]],0.0055,c,LAY.bark,5)}return batchGeo(b)},
    cols:[0x5a4130,0x6b5038,0x4a3626],lift:0.014,scale:1,shadow:true},                                                                          // 1 twigs
  {geo:function(){var b=new Batch(LAY.paint);b.turn([[0,0.004],[0.022,0.004],[0.026,0],[0.0325,0.012],[0.0325,0.094],[0.0265,0.105],[0.024,0.103],[0.0225,0.099],[0,0.099]],0.0525,0,0,0xffffff,LAY.metal,K.hi?16:8,0,0,PI2);if(K.hi)b.put(new THREE.CylinderGeometry(0.0328,0.0328,0.022,16,1,true),0,0,0,0x9a9a9a,LAY.paint,0,0,PI2);return batchGeo(b)},
    cols:[0xd8d2c0,0xc0463a,0x4f86b8,0xd9bd4a],lift:0.035,scale:1,shadow:true}];                                                                 // 2 cans and litter
var PI2=Math.PI/2;
function batchGeo(b){return b.mesh(null).geometry}
var TOOLM={};
var STATION={board:['JOB BOARD','#24323a','#ffd27a'],shop:['GEAR','#3a2a18','#ffb25a'],van:['LOAD THE VAN','#1d2a33','#e9efe9']};
var TYPECOL=[[0.34,0.50,0.22],[0.66,0.63,0.57],[0.36,0.27,0.19],[0.74,0.74,0.70],[0.25,0.26,0.28],[0.56,0.52,0.45],[0.60,0.59,0.56],
  [0.76,0.68,0.50],[0.90,0.92,0.95],[0.46,0.45,0.43],[0.68,0.78,0.84]],TYPEPAT=[0,0.75,0,0.4,0,0,2.5,0,0,0.3,0];   // ...sand, snow, cobbles, ice (the stories' ground)

// the land round the map (a flat skirt F metres wide at height bg), and a ring of houses and trees beyond it.
// o.skip(angle, x, z) can leave gaps (where a story puts the sea instead); o.cols, o.n, o.R change the look.
function skirt(B,w,bg,gc,F,ly){var dw=w.def.w,dh=w.def.h;F=F||140;[[-F,-F,dw+F,0.3],[-F,dh-0.3,dw+F,dh+F],[-F,0.3,0.3,dh-0.3],[dw-0.3,0.3,dw+F,dh-0.3]].forEach(function(q){B.plain.box(q[0],bg-0.5,q[1],q[2],bg,q[3],gc,ly==null?groundLay(gc):ly,0)})}
// which picture suits ground of this colour: snow, grass or bare
function groundLay(c){var r=(c>>16)&255,g=(c>>8)&255,b=c&255;return r>200&&b>200?LAY.snow:g>r*1.08?LAY.grass:Math.abs(r-b)<26?LAY.road:LAY.soil}
function town(B,w,bg,o){o=o||{};var dw=w.def.w,dh=w.def.h,cx=dw/2,cz=dh/2,R=o.R||Math.max(dw,dh)*0.5+11,r=rnd((w.def.seed||3)*7),hc=o.cols||[0xb39a82,0xa58b74,0xbfae96,0x9c9aa0,0xb07a5e],N=o.n||14,k;
  for(k=0;k<N;k++){var a=k/N*6.283+0.2,d=R+(k%3)*8,hx=cx+Math.cos(a)*d,hz=cz+Math.sin(a)*d,hw=4.5+(k*7%4),hh=5+(k*5%3)*0.9,hd=3.6;
    if(o.skip&&o.skip(a,hx,hz)){for(var q=0;q<28;q++)r();continue}   // use up this tree's numbers, so the others stay where they were
    house(B,{x0:hx-hw,x1:hx+hw,z0:hz-hd,z1:hz+hd,y0:bg-0.6,y1:bg+hh,col:hc[k%hc.length],noDoor:true,far:true},hz>cz,k+2);
    if(o.trees===false)continue;
    var tx=cx+Math.cos(a+0.22)*(d-6),tz=cz+Math.sin(a+0.22)*(d-6);var lv=(o.leaves||[0xb5772a,0x6f8a3a,0xc98f2e,0x55793a]);for(var j=0;j<28;j++)r();KIT.tree(B.wood,B.leaf,tx,bg,tz,3.1,1.9,0x5b4630,[lv[k%4],shade(lv[k%4],1.12),lv[(k+1)%4]],KIT.rnd(k*77+31),true)}}

// Tufts of longer grass on the lawns (High graphics): sprays of blades that stop where the turf is dug up.
function tufts(L,w,grp,mat,gc){if(!K.hi||w.thaw||w.def.sky==='cellar')return;var S=w.S,n=S.n,i,cells=[],r=rnd((w.def.seed||3)*19+5);for(i=0;i<n;i++)if(w.type[i]===0&&!S.solid[i])cells.push(i);if(cells.length<12)return;
  var N=Math.min(5200,Math.round(cells.length*2.1)),b=new Batch(),q=rnd(77),k;for(k=0;k<3;k++)b.card((k-1)*0.045,0,(k%2)*0.05-0.02,0,1,0,0.15,0xffffff,3,q,true);var g=batchGeo(b),m=new THREE.InstancedMesh(g,mat,N),at={},c=new THREE.Color(),o=new THREE.Object3D();
  var Nn=g.attributes.normal.array;for(k=0;k<Nn.length;k+=3){Nn[k]=0;Nn[k+1]=1;Nn[k+2]=0}
  for(k=0;k<N;k++){i=cells[(r()*cells.length)|0];var x=w.cx(i)+(r()-0.5)*CS,z=w.cz(i)+(r()-0.5)*CS,s=0.55+r()*0.75,f=1.25+r()*0.6,y=r();o.position.set(x,w.groundAt(x,z)-0.012,z);o.rotation.set((r()-0.5)*0.3,r()*6.283,(r()-0.5)*0.3);o.scale.set(s,s*(0.7+r()*0.6),s);o.updateMatrix();m.setMatrixAt(k,o.matrix);m.setColorAt(k,c.setRGB(gc[0]*f*(1.05+y*0.5),gc[1]*f*(0.92+y*0.12),gc[2]*f*0.9));(at[i]=at[i]||[]).push(k)}
  m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;grp.add(m);L.tufts=m;
  L.cutTufts=function(i){var a=at[i];if(!a)return;a.forEach(function(k){M4.makeScale(0.0001,0.0001,0.0001).setPosition(0,-50,0);m.setMatrixAt(k,M4)});m.instanceMatrix.needsUpdate=true;delete at[i]}}
// A job site. opt: {terrainMat, waterMat, T (translate), shown: which stations exist yet}
function level(w,opt){var it=levelIn(w,opt),r;do r=it.next();while(!r.done);return r.value}
// the same in small steps, each a few thousandths of a second, so that game.js can build a site while the menu is up
function* levelIn(w,opt){
  var S=w.S,W=w.W,H=w.H,n=S.n,grp=new THREE.Group(),i,x,z,k,MT=mats(opt.clip),L={grp:grp,W:W,H:H,dyn:null,gush:[],mats:MT};LK.clip=opt.clip;
  // ground: a vertex at every cell centre
  var pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),pat=new Float32Array(n),wet=new Float32Array(n),dg=new Float32Array(n),idx=new Uint32Array((W-1)*(H-1)*6),q=0;
  for(z=0;z<H;z++)for(x=0;x<W;x++){i=z*W+x;pos[i*3]=(x+0.5)*CS;pos[i*3+2]=(z+0.5)*CS}
  for(z=0;z<H-1;z++)for(x=0;x<W-1;x++){i=z*W+x;idx[q++]=i;idx[q++]=i+W;idx[q++]=i+1;idx[q++]=i+1;idx[q++]=i+W;idx[q++]=i+W+1}
  var tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(pos,3));tg.setAttribute('normal',new THREE.BufferAttribute(nor,3));tg.setAttribute('color',new THREE.BufferAttribute(col,3));
  tg.setAttribute('aPat',new THREE.BufferAttribute(pat,1));tg.setAttribute('aWet',new THREE.BufferAttribute(wet,1));tg.setAttribute('aDug',new THREE.BufferAttribute(dg,1));tg.setIndex(new THREE.BufferAttribute(idx,1));L.tg=tg;L.wet=wet;
  var tc=w.def.typeCol,tp=w.def.typePat;   // a job's own colours or paving pattern for a ground type
  L.vert=function(i){var x=i%W,z=(i/W)|0,g=S.g,gl=g[x>0?i-1:i],gr=g[x<W-1?i+1:i],gu=g[z>0?i-W:i],gd=g[z<H-1?i+W:i],nx=(gl-gr),nz=(gu-gd),ny=2*CS,l=Math.sqrt(nx*nx+ny*ny+nz*nz);
    pos[i*3+1]=g[i];nor[i*3]=nx/l;nor[i*3+1]=ny/l;nor[i*3+2]=nz/l;var t=w.type[i],c=tc&&tc[t]||TYPECOL[t],dug=w.g0?Math.max(0,Math.min(0.45,(w.g0[i]-g[i])*1.6)):0,sh=1-dug;col[i*3]=c[0]*sh;col[i*3+1]=c[1]*sh;col[i*3+2]=c[2]*sh;pat[i]=tp&&tp[t]!=null?tp[t]:TYPEPAT[t];dg[i]=dug;if(L.cutTufts&&(t!==0||dug>0.03||S.bar[i]>0))L.cutTufts(i)};
  for(i=0;i<n;i++)L.vert(i);
  EWSurf.site(w,tc,TYPEPAT.map(function(v,t){return tp&&tp[t]!=null?tp[t]:v}));
  tg.computeBoundingSphere();var tm=new THREE.Mesh(tg,opt.terrainMat);tm.frustumCulled=false;tm.receiveShadow=true;tm.renderOrder=5;grp.add(tm);yield;   // drawn after everything that stands on it, which hides much of it
  var cellar=w.def.sky==='cellar',B=TH.batches(),cx=w.def.w/2,cz=w.def.h/2,P=B.plain;
  for(k=0;k<w.boxes.length;k++){block(w.boxes[k],k);yield}
  function block(b,bi){if(b.kind==='house'&&w.def.depot)b.noDoor=b.noWin=true;if(w.def.id==='street'&&(b.kind==='house'||b.kind==='houseN'))b.shop=true;if(b.kind==='ceil'&&w.def.id==='cellar')b.well=[9.5,0.5,11.5,5];if(b.kind==='van'&&LK.van)LK.van(grp,b);else thing(B,b,bi+(w.def.seed||1),cx,cz)}
  for(k=0;k<w.decos.length;k++){deco(B,w,w.decos[k]);yield}
  // what lies beyond the edge of the map: 'town' (grass and a ring of houses, the default outdoors), 'none' (a cellar),
  // or a function(B,H,w,o) from a story that draws its own (the sea, fells, a city), using H.skirt and H.town if it likes
  var around=w.def.around==null?(cellar?'none':'town'):w.def.around;
  if(around!=='none'){
    var bg=0,bn=0;for(x=0;x<W;x++){bg+=S.g[x]+S.g[(H-1)*W+x];bn+=2}for(z=0;z<H;z++){bg+=S.g[z*W]+S.g[z*W+W-1];bn+=2}bg=bg/bn-0.04;
    if(typeof around==='function')around(B,HELP,w,{bg:bg,cx:cx,cz:cz});else{skirt(B,w,bg,0x58773a);yield;town(B,w,bg)}
    yield}
  // sockets: a yellow box with a lid that lifts, a lead coming up to it out of the wall
  w.sockets.forEach(function(s){var gy=w.groundAt(s.x,s.z)+s.y,tx=-s.nz,tz=s.nx;function bx(u0,v0,d0,u1,v1,d1,c,l){P.box(s.x+tx*u0+s.nx*d0,gy+v0,s.z+tz*u0+s.nz*d0,s.x+tx*u1+s.nx*d1,gy+v1,s.z+tz*u1+s.nz*d1,c,l)}
    bx(-0.13,-0.13,-0.13,0.13,0.13,0.07,0xe0b21c);bx(-0.135,-0.02,0.06,0.135,0.135,0.115,0xf0c63a);bx(-0.075,-0.105,0.065,0.075,-0.03,0.078,0x1c1f22);bx(-0.05,0.02,0.112,0.05,0.09,0.12,0x2a3034);P.rod(s.x+s.nx*0.02,gy+0.12,s.z+s.nz*0.02,s.x+s.nx*0.02,gy+0.55,s.z+s.nz*0.02,0.012,0x8b949a,LAY.metal);bx(-0.012,0.115,0.09,0.012,0.13,0.125,0x3fbf5a)});
  // pipes: copper, with elbows, and a bracket every couple of metres
  w.pipes.forEach(function(p){var pts=p.pts.map(function(a){return[a[0],w.groundAt(a[0],a[1])+p.y,a[1]]}),k;for(k=0;k<pts.length-1;k++){var a=pts[k],b=pts[k+1];P.rod(a[0],a[1],a[2],b[0],b[1],b[2],0.03,0xb87333,LAY.metal,true);if(k)P.blob(a[0],a[1],a[2],0.042,0.042,0.042,0xb87333,0,LAY.metal);
      var len=Math.hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/(len||1),dz=(b[2]-a[2])/(len||1);for(var t=1;t<len;t+=2){var u=t/len,px=a[0]+(b[0]-a[0])*u,py=a[1]+(b[1]-a[1])*u,pz=a[2]+(b[2]-a[2])*u;P.box(px-0.02-Math.abs(dz)*0.02,py-0.055,pz-0.02-Math.abs(dx)*0.02,px+0.02+Math.abs(dz)*0.02,py+0.055,pz+0.02+Math.abs(dx)*0.02,0x6d7478,LAY.metal);P.rod(px-dx*0.025,py,pz-dz*0.025,px+dx*0.025,py,pz+dz*0.025,0.041,0x8b949a,LAY.metal,true)}}});
  // a culvert with `pipe`: a concrete pipe from the grate through the bank, its mouth showing on the far side
  w.drains.forEach(function(d){if(!d.pipe)return;var y0=S.g[d.i]+0.16,x1=d.pipe[1],y1=Math.max(w.groundAt(x1,d.z),-0.3)+0.2;P.rod(d.x+0.45,y0,d.z,d.pipe[0],y0+0.02,d.z,0.26,0x9b9d97,LAY.render,true);P.rod(x1-0.7,y1+0.02,d.z,x1,y1,d.z,0.26,0x9b9d97,LAY.render,true);P.rod(x1-0.06,y1,d.z,x1-0.005,y1,d.z,0.3,0xa5a7a0,LAY.render,true);
    P.rod(x1-0.01,y1,d.z,x1+0.004,y1,d.z,0.215,0x101214,null,true);P.box(d.pipe[0]-0.1,y0-0.32,d.z-0.5,d.pipe[0]+0.12,y0+0.38,d.z+0.5,0xa5a7a0,LAY.render,0.02);P.rod(d.pipe[0]-0.12,y0,d.z,d.pipe[0]-0.095,y0,d.z,0.24,0x101214,null,true)});
  // drains: an iron frame with bars over a dark pit
  L.drains=w.drains.map(function(d){var gy=S.g[d.i],sc=d.kind==='culvert'?1.35:1,h=0.38*sc;TH.grate(P,d.x,gy,d.z,h);
    var hole=new THREE.Mesh(new THREE.PlaneGeometry(h*2,h*2),new THREE.MeshBasicMaterial({color:0x050607}));hole.rotation.x=-Math.PI/2;hole.position.set(d.x,gy+0.012,d.z);grp.add(hole);
    var sw=new THREE.Mesh(new THREE.RingGeometry(0.08,1.05,28,1),new THREE.MeshBasicMaterial({map:swirlTex,transparent:true,opacity:0,depthWrite:false}));sw.rotation.x=-Math.PI/2;sw.position.set(d.x,gy,d.z);sw.renderOrder=6;grp.add(sw);return{d:d,sw:sw,gy:gy}});
  // the enamel plates by a valve, each on a backing board with a screw at either end
  w.signs.forEach(function(s){var y=w.groundAt(s.x,s.z)+s.y,tx=-s.nz,tz=s.nx,m=new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.155),new THREE.MeshBasicMaterial({map:signTex(opt.T(s.text))}));m.position.set(s.x+s.nx*0.028,y,s.z+s.nz*0.028);m.rotation.y=Math.atan2(s.nx,s.nz);grp.add(m);
    P.box(s.x-tx*0.325-s.nx*0.01,y-0.092,s.z-tz*0.325-s.nz*0.01,s.x+tx*0.325+s.nx*0.024,y+0.092,s.z+tz*0.325+s.nz*0.024,0x2b2f33)});
  yield;L.story=w.def.look?w.def.look(L,w,HELP,B,grp,opt)||null:null;yield;   // a story job draws its own things (and may return {update(dt,time,api)})
  (B.signs||[]).forEach(function(s){var m=new THREE.Mesh(new THREE.PlaneGeometry(s.w,s.h),new THREE.MeshBasicMaterial({map:nameTex(opt.T(s.t),s.bg)}));m.position.set(s.x,s.y,s.z);m.rotation.y=s.ry;grp.add(m)});
  // everything solid is one mesh; the windows and the leaves are one each
  var sm=KIT.merge([B.brick,B.wood,B.roof,B.plain,B.glass],MT.plain);if(sm)grp.add(sm);yield;
  var wn=B.win.mesh(MT.win);if(wn){wn.castShadow=false;grp.add(wn)}var lf=B.leaf.mesh(MT.leaf);if(lf)grp.add(lf);
  yield;tufts(L,w,grp,MT.leaf,tc&&tc[0]||TYPECOL[0]);yield;
  // valves: a red wheel on a pipe
  L.valves=w.valves.map(function(v){var g=new THREE.Group(),gy=w.groundAt(v.x,v.z),b=new Batch(LAY.metal);g.position.set(v.x,gy+v.y,v.z);g.rotation.y=Math.atan2(v.nx,v.nz);
    b.box(-0.17,-0.22,0.0,0.17,0.22,0.028,0x3a4045,LAY.paint);[[-0.13,-0.18],[0.13,-0.18],[-0.13,0.18],[0.13,0.18]].forEach(function(q){b.turn([[0,0],[0.016,0],[0.014,0.01],[0,0.012]],q[0],q[1],0.026,0x9aa3a8,LAY.metal,6,Math.PI/2)});
    b.rod(0,-0.7,0.08,0,0.2,0.08,0.036,0x8b9499,LAY.metal,true);[-0.115,-0.09,0.09,0.115].forEach(function(y){b.cyl(0,y-0.009,0.08,0.066,0.018,0x7c858a,false,LAY.metal)});b.blob(0,0,0.085,0.075,0.085,0.075,0xb08a3a,0,LAY.metal);b.turn([[0.05,0],[0.05,0.018],[0.036,0.022],[0.03,0.06],[0.021,0.064],[0.013,0.066],[0.013,0.12],[0,0.12]],0,0,0.13,0xb08a3a,LAY.metal,16,Math.PI/2);
    var wh=new THREE.Group();wh.position.z=0.24;var wb=new Batch();TH.wheel(wb,0.16,0xd4372b);var bm=b.mesh(MT.plain),wm=wb.mesh(MT.plain);g.add(bm);wh.add(wm);g.add(wh);grp.add(g);return{v:v,wh:wh}});
  // leaks: the broken end of a pipe; game.js draws the water coming out
  L.leaks=w.leaks.map(function(l){var g=new THREE.Group(),gy=w.groundAt(l.x,l.z),b=new Batch(LAY.metal);g.position.set(l.px,gy+l.y,l.pz);g.rotation.y=Math.atan2(l.nx,l.nz);var hl=l.wrench?0.8:0.5,mx=l.wrench?0:0.45;
    b.rod(mx-hl,0,0.05,mx+hl,0,0.05,0.036,0xb87333,LAY.metal,true);if(l.wrench){[-0.05,0.0,0.05].forEach(function(u,i){b.put(new THREE.CylinderGeometry(i===1?0.05:0.062,i===1?0.05:0.062,i===1?0.05:0.045,i===1?16:6),u,0,0.05,i===1?0x9a7a34:0xcaa64a,LAY.metal,0,0,Math.PI/2)})}
    else{b.put(new THREE.CylinderGeometry(0.056,0.056,0.1,16),0.02,0,0.05,0xcaa64a,LAY.metal,0,0,Math.PI/2);for(var j=0;j<7;j++){var a=j/7*6.283;b.put(new THREE.ConeGeometry(0.016,0.05+0.03*((j*3)%4)/4,4),-0.05,Math.cos(a)*0.034,0.05+Math.sin(a)*0.034,0xb87333,LAY.metal,0,0,Math.PI/2+0.25*Math.cos(a))}b.put(new THREE.CylinderGeometry(0.03,0.03,0.004,12),-0.032,0,0.05,0x15110c,LAY.paint,0,0,Math.PI/2)}
    [mx-hl*0.75,mx+hl*0.75].forEach(function(u){b.box(u-0.018,-0.055,-0.02,u+0.018,0.055,0.05,0x6d7478,LAY.metal)});g.add(b.mesh(MT.plain));grp.add(g);
    return{l:l,x:l.px+l.nx*0.08,y:gy+l.y,z:l.pz+l.nz*0.08,land:gy,pow:1}});
  L.stations=w.stations.map(function(s){var st=STATION[s.kind],ry=Math.atan2(s.nx,s.nz),g=new THREE.Group(),f=new THREE.Group(),m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,0.375),new THREE.MeshBasicMaterial({map:signTex(opt.T(st[0]),st[1],st[2])})),b=new Batch(),k;
    f.position.set(s.x,w.groundAt(s.x,s.z)+s.y,s.z);f.rotation.y=ry;g.add(f);m.position.set(0,0.85,0.052);f.add(m);b.box(-0.79,0.63,0,0.79,1.07,0.045,0x3a3026,LAY.timber);
    if(s.kind==='board'){b.box(-0.85,-0.55,0.0,0.85,0.55,0.03,0xb58a55,LAY.cloth);[[-0.9,-0.6,0.9,-0.53],[-0.9,0.53,0.9,0.6],[-0.9,-0.53,-0.83,0.53],[0.83,-0.53,0.9,0.53]].forEach(function(q){b.box(q[0],q[1],-0.005,q[2],q[3],0.055,0x7a5632,LAY.timber)});
      var pt=paperTex();for(k=0;k<6;k++){var pp=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.42),new THREE.MeshLambertMaterial({color:[0xf3efe2,0xf7e9b0,0xe3eef2][k%3],map:pt}));pp.position.set((k%3-1)*0.5,k<3?0.25:-0.25,0.034);pp.rotation.z=(k*37%7-3)*0.02;f.add(pp);b.blob((k%3-1)*0.5,(k<3?0.25:-0.25)+0.18,0.042,0.014,0.014,0.014,[0xd4372b,0x2f79a0,0xe0b21c][k%3])}}
    f.add(b.mesh(MT.plain));grp.add(g);return{s:s,g:g}});
  yield;if(w.def.depot&&LK.depot)LK.depot(grp,w);
  // debris: leaves, twigs and litter, drawn as instances; a story adds kinds of its own (EWLook.debrisKind) and asks for
  // spare instances (def.debrisSpare: a number for every kind, or {kind: n}) for pieces that arrive while playing
  var nk=3,sp=w.def.debrisSpare;w.debris.forEach(function(p){if(p.k+1>nk)nk=p.k+1});if(sp&&typeof sp==='object')for(var sk in sp)if(+sk+1>nk)nk=+sk+1;
  L.deb=[];L.debFree=[];L.debLift=[];L.debScale=[];
  for(var kd=0;kd<nk;kd++)(function(kd){var D=DEBK[kd]||DEBK[0],cnt=0,spare=!sp?0:typeof sp==='number'?sp:sp[kd]||0;w.debris.forEach(function(p){if(p.k===kd)cnt++});
    var m=new THREE.InstancedMesh(dress(D.geo(),D.layer),MT.debris,Math.max(1,cnt+spare));m.frustumCulled=false;m.count=cnt+spare;m.castShadow=!!D.shadow;
    var c=new THREE.Color(),j=0,cols=D.cols;w.debris.forEach(function(p,pi){if(p.k!==kd)return;c.setHex(cols[pi%cols.length]);m.setColorAt(j,c);p._m=m;p._j=j++;p.dy=S.g[w.cell(p.x,p.z)];p.hop=0});
    var free=[];for(var q=0;q<spare;q++){c.setHex(cols[(cnt+q)%cols.length]);m.setColorAt(j,c);M4.makeScale(0.001,0.001,0.001).setPosition(0,-50,0);m.setMatrixAt(j,M4);free.push(j++)}
    if(m.instanceColor)m.instanceColor.needsUpdate=true;grp.add(m);L.deb[kd]=m;L.debFree[kd]=free.reverse();L.debLift[kd]=D.lift;L.debScale[kd]=D.scale})(kd);
  // water: the same grid, its own material
  var wp=new Float32Array(n*3),wd=new Float32Array(n),wf=new Float32Array(n*2);for(i=0;i<n;i++){wp[i*3]=pos[i*3];wp[i*3+2]=pos[i*3+2]}
  var wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.BufferAttribute(wp,3));wg.setAttribute('aDepth',new THREE.BufferAttribute(wd,1));wg.setAttribute('aFlow',new THREE.BufferAttribute(wf,2));wg.setIndex(new THREE.BufferAttribute(idx,1));
  var wm=new THREE.Mesh(wg,opt.waterMat);wm.frustumCulled=false;wm.renderOrder=5;grp.add(wm);L.wg=wg;L.wp=wp;L.wd=wd;L.wf=wf;L.wm=wm;
  return L;
}
// a shop's name over its window
function nameTex(t,bg){var c=document.createElement('canvas');c.width=512;c.height=64;var x=c.getContext('2d');x.fillStyle='#'+('00000'+bg.toString(16)).slice(-6);x.fillRect(0,0,512,64);x.fillStyle='#f0e2b8';x.font='700 44px "Barlow Condensed",Arial Narrow,sans-serif';if('letterSpacing' in x)x.letterSpacing='6px';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,35,480);var o=new THREE.CanvasTexture(c);o.anisotropy=4;return o}
// a sheet of paper with a few lines of writing and a little map on it
function paperTex(){var c=document.createElement('canvas');c.width=108;c.height=128;var x=c.getContext('2d'),k;x.fillStyle='#fff';x.fillRect(0,0,108,128);x.fillStyle='rgba(40,50,60,.8)';x.fillRect(14,20,56,7);x.fillStyle='rgba(40,50,60,.45)';for(k=0;k<5;k++)x.fillRect(14,38+k*9,80-(k*29%31),3);x.strokeStyle='rgba(47,121,160,.7)';x.lineWidth=2;x.strokeRect(14,88,80,30);x.beginPath();x.moveTo(20,112);x.quadraticCurveTo(44,84,88,102);x.stroke();return new THREE.CanvasTexture(c)}
// materials marked userData.keep are shared by every job, so they stay
function dispose(o,keep){o.traverse(function(m){if(m.geometry)m.geometry.dispose();if(m.material&&keep.indexOf(m.material)<0&&!m.material.userData.keep){if(m.material.map&&m.material.map!==swirlTex)m.material.map.dispose();m.material.dispose()}})}

// what the player has put down: sandbags, pumps with hose and cable, generators
function tube(pts,r,col){var g=dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(4,pts.length*3),r,K.hi?9:6,false),LAY.paint),c=new THREE.Color(col),a=g.attributes.color.array;for(var k=0;k<a.length;k+=3){a[k]=c.r;a[k+1]=c.g;a[k+2]=c.b}var m=new THREE.Mesh(g,mats(MSC).plain);m.castShadow=true;return m}
function linePts(w,ax,az,bx,bz,ay,by,lift){var n=Math.max(2,Math.ceil(Math.hypot(bx-ax,bz-az)/0.6)),out=[];for(var k=0;k<=n;k++){var t=k/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,i=w.cell(x,z),gy=w.groundAt(x,z)+(i>=0?w.S.bar[i]:0)+lift;if(k===0&&ay!=null)gy=ay;if(k===n&&by!=null)gy=by;out.push(new THREE.Vector3(x,gy,z))}return out}
function dyn(w,L){
  var g=new THREE.Group(),B=new Batch(),S=w.S,ends=[];if(LK.fresh)LK.fresh();
  w.barriers.forEach(function(b,bi){b.cells.forEach(function(i,k){var x=w.cx(i),z=w.cz(i),y=S.g[i],a=b.rot*Math.PI/4;if(L.cutTufts)L.cutTufts(i);for(var lay=0;lay<3;lay++){var o=(lay%2?0.13:-0.13),j=((bi*5+k*3+lay*7)%9)/9-0.5;TH.bag(B,x+Math.cos(a)*o*(lay===2?0:1),y+0.07+lay*0.118,z+Math.sin(a)*o*(lay===2?0:1),-a+(lay===2?0.4:0)+j*0.22,[0xb9a274,0xa98f60,0xc4ad80][(k+lay)%3])}})});
  w.gens.forEach(function(gn){TH.generator(B,gn.x,S.g[gn.i],gn.z)});
  w.pumps.forEach(function(p){var y=S.g[p.i];if(LK.pump)LK.pump(g,p,y);else TH.pump(B,p.x,y,p.z);
    if(p.hose){var hy=w.groundAt(p.hose.x,p.hose.z)+0.1;var pts=linePts(w,p.x,p.z+0.2,p.hose.x,p.hose.z,y+0.3,hy,0.055);if(!LK.hose)B.pipe(pts.map(function(v){return[v.x,v.y,v.z]}),0.046,0x2f79a0,LAY.paint,K.hi?10:7);var dx=p.hose.x-p.x,dz=p.hose.z-p.z,dl=Math.hypot(dx,dz)||1,q=pts[pts.length-2],e=pts[pts.length-1];ends.push({p:p,x:p.hose.x,y:hy,z:p.hose.z,dx:dx/dl,dz:dz/dl});if(LK.hose)LK.hose(g,pts);else{
      var ex=e.x-q.x,ey=e.y-q.y,ez=e.z-q.z,el=Math.sqrt(ex*ex+ey*ey+ez*ez)||1;B.rod(e.x-ex/el*0.1,e.y-ey/el*0.1,e.z-ez/el*0.1,e.x,e.y,e.z,0.058,0xb8bfc4,LAY.metal,true);B.rod(e.x-ex/el*0.002,e.y-ey/el*0.002,e.z-ez/el*0.002,e.x+ex/el*0.004,e.y+ey/el*0.004,e.z+ez/el*0.004,0.043,0x14181a,LAY.paint,true)}}
    if(p.src){var sy=p.src.gen?S.g[p.src.i]+0.3:w.groundAt(p.src.x,p.src.z)+p.src.y;B.pipe(linePts(w,p.x,p.z,p.src.x,p.src.z,y+0.35,sy,0.025).map(function(v){return[v.x,v.y,v.z]}),0.015,0xd8702a,LAY.paint,6)}});
  var m=B.mesh(L.mats.plain);if(m)g.add(m);return{grp:g,ends:ends};
}

// Bake a model made of many small meshes into one mesh with vertex colours, so it is one draw call. Children marked
// userData.keep (things that move on their own) are left as they are. A material's userData.L names its close-up picture.
function bake(group,side,hand){group.updateMatrixWorld(true);var inv=new THREE.Matrix4().copy(group.matrixWorld).invert(),b=new Batch(),kept=[],mm=new THREE.Matrix4();
  group.traverse(function(o){if(!o.isMesh)return;if(o.userData.keep){kept.push(o);return}var g=o.geometry,m=o.material,own=g.attributes.color&&m&&m.vertexColors;mm.multiplyMatrices(inv,o.matrixWorld);
    var a=b.l.length,k;b.geo(g,mm,own?null:m.color.getHex(),m.userData.us||0,m.userData.L);
    if(own&&g.attributes.aL){var al=g.attributes.aL.array,uv=g.attributes.uv.array;for(k=a;k<b.l.length;k++){b.l[k]=al[k-a];b.u[k*2]=uv[(k-a)*2];b.u[k*2+1]=uv[(k-a)*2+1]}}});
  kept.forEach(function(o){var w=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);o.parent.remove(o);w.decompose(o.position,o.quaternion,o.scale)});
  while(group.children.length)group.remove(group.children[0]);
  var sk=EWSurf.skin({site:!hand,side:side||THREE.FrontSide});sk.userData.keep=false;var bm=b.mesh(sk);if(bm){bm.castShadow=bm.receiveShadow=false;group.add(bm)}kept.forEach(function(o){group.add(o)});return group}

// what a story's look (def.look, def.around and EWLook.kind) can use
var HELP={Batch:Batch,UNIT:UNIT,LAY:LAY,K:K,shade:shade,rnd:rnd,house:house,fence:fence,hedge:hedge,shed:shed,thing:thing,deco:deco,tree:KIT.tree,signTex:signTex,tex:tex,bake:bake,dress:dress,merge:KIT.merge,car:TH.car,parts:TH,
  skirt:skirt,town:town,tube:tube,linePts:linePts,M4:M4,V:V,Q:Q,SC:SC,E:E,UP:UP,mats:mats,swirlTex:swirlTex};
TH.H=HELP;
return{level:level,levelIn:levelIn,dyn:dyn,hands:function(camera){return EWHands(camera,HELP,TOOLM)},dispose:dispose,swirlTex:swirlTex,H:HELP,
  kind:function(name,fn){KINDS[name]=fn},                 // fn(B, block, H, rnd, seed, cx, cz): draw one block of this kind into the batches
  debrisKind:function(k,o){DEBK[k]=o},                    // o: {geo(): geometry, cols: [hex...], lift, scale, shadow, layer}
  toolModel:function(id,fn){TOOLM[id]=fn}};               // fn(kit): a THREE.Group held in front of the camera
})();
