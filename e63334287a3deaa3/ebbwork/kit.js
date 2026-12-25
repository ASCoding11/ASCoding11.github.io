/* Flood Crew: the box of parts everything is built from. A Batch collects shapes and turns them into one mesh, so a
   whole street costs a handful of draw calls. Boxes get softened edges that catch the light, posts and pipes are round,
   roofs are laid with tiles over real eaves, and trees and hedges are sprays of leaves round a branching trunk.
   EWKit.hi is false on Low graphics, where the same calls make plainer shapes. Used by things.js, models.js and the
   stories (as EWLook.H.Batch). */
var EWKit=(function(){
'use strict';
var LAY=EWSurf.LAY,K={hi:true};
window.FloodLooks={};   // looks from the Locker (locker.js) hook in here: arm, held, pump, hose, van, depot, tick. Empty for everyone else
if(window.MK)MK.linear=false;   // this game's colours are written as they are seen, with no conversion
function rnd(a){return function(){a=(a*16807)%2147483647;return a/2147483647}}
function shade(col,f){var r=Math.min(255,((col>>16)&255)*f)|0,g=Math.min(255,((col>>8)&255)*f)|0,b=Math.min(255,(col&255)*f)|0;return r<<16|g<<8|b}
function mix(a,b,t){var o=0;for(var s=16;s>=0;s-=8){var x=(a>>s)&255,y=(b>>s)&255;o|=Math.round(x+(y-x)*t)<<s}return o}

// ---------------------------------------------------------------- unit shapes, scaled into place
var CACHE={};
function unit(name,hi,lo){Object.defineProperty(UNIT,name,{enumerable:true,get:function(){var k=name+(K.hi?1:0);return CACHE[k]||(CACHE[k]=(K.hi?hi:lo)())}})}
var UNIT={};
unit('box',function(){return new THREE.BoxGeometry(1,1,1)},function(){return new THREE.BoxGeometry(1,1,1)});
unit('cyl',function(){return new THREE.CylinderGeometry(1,1,1,18)},function(){return new THREE.CylinderGeometry(1,1,1,10)});
unit('cyl6',function(){return new THREE.CylinderGeometry(1,1,1,10)},function(){return new THREE.CylinderGeometry(1,1,1,6)});
unit('cone',function(){return new THREE.CylinderGeometry(0.72,1,1,18)},function(){return new THREE.CylinderGeometry(0.72,1,1,10)});
unit('ico',function(){return new THREE.SphereGeometry(1,14,9)},function(){return new THREE.SphereGeometry(1,8,6)});
// a box whose twelve edges and eight corners are cut off: [sign x3, cut x3, normal x3] for each point
var CUT=(function(){var out=[],s,t,a;
  function tri(p,q,r,w){var A=[0,1,2].map(function(i){return q[i]*(1-0.2*q[3+i])-p[i]*(1-0.2*p[3+i])}),B=[0,1,2].map(function(i){return r[i]*(1-0.2*r[3+i])-p[i]*(1-0.2*p[3+i])});
    var n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];if(n[0]*w[0]+n[1]*w[1]+n[2]*w[2]<0){var x=q;q=r;r=x}[p,q,r].forEach(function(v){for(var k=0;k<9;k++)out.push(v[k])})}
  function v(sg,axis){var o=[sg[0],sg[1],sg[2],1,1,1,0,0,0];o[3+axis]=0;o[6+axis]=sg[axis];return o}   // the point of corner sg that lies on the face across `axis`
  for(a=0;a<3;a++){var b=(a+1)%3,c=(a+2)%3;for(s=-1;s<=1;s+=2){
    var P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(q){var g=[0,0,0];g[a]=s;g[b]=q[0];g[c]=q[1];return v(g,a)}),w=[0,0,0];w[a]=s;tri(P[0],P[1],P[2],w);tri(P[0],P[2],P[3],w);
    for(t=-1;t<=1;t+=2){var e=[-1,1].map(function(z){var g=[0,0,0];g[a]=s;g[b]=t;g[c]=z;return g}),u=[0,0,0];u[a]=s;u[b]=t;tri(v(e[0],a),v(e[1],a),v(e[1],b),u);tri(v(e[0],a),v(e[1],b),v(e[0],b),u)}}}
  for(a=0;a<8;a++){var g=[a&1?1:-1,a&2?1:-1,a&4?1:-1];tri(v(g,0),v(g,1),v(g,2),g)}
  // its 24 different points, and which of them each triangle uses
  var pts=[],ix=[],at={};for(a=0;a<out.length;a+=9){var o=out.slice(a,a+9),k=o.join();if(at[k]==null){at[k]=pts.length/9;pts.push.apply(pts,o)}ix.push(at[k])}pts.ix=ix;return pts})();
var M4=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),SC=new THREE.Vector3(),N3=new THREE.Matrix3(),E=new THREE.Euler(),UP=new THREE.Vector3(0,1,0),W4=new THREE.Matrix4();

// ---------------------------------------------------------------- the batch
// layer: which close-up picture its shapes carry (EWSurf.LAY). A call can name another one.
// p, n, c, u, l: the points (place, normal, colour, picture coordinates, layer). i: three points for each triangle; a
// corner that several triangles share is one point, so anything that adds points has to add its triangles here as well.
function Batch(layer){this.p=[];this.n=[];this.c=[];this.u=[];this.l=[];this.i=[];this.layer=layer==null?LAY.paint:layer}
var B=Batch.prototype;
// how many times each picture repeats in a metre
var US=[0.8,0.8,1.5,0.8,0.8,0.6,0.62,0.6,0.55,0.6,0.8,0.6,0.4,1.2,0.75,0.9,4,0.9,1,1.667,1];
function rep(l){return US[l]||0.8}
// add a geometry through a matrix. col null: the geometry's own colours. grain 0, 1, 2: the picture runs along x, y or z
B.geo=function(g,m,col,us,layer,grain){var ix=g.index?g.index.array:null,P=g.attributes.position.array,Nn=g.attributes.normal.array,C=col==null&&g.attributes.color?g.attributes.color.array:null,cs=C?g.attributes.color.itemSize:3,p=this.p,n=this.n,c=this.c,u=this.u,lq=this.l,ly=layer==null?this.layer:layer,
    r=((col>>16)&255)/255,gg=((col>>8)&255)/255,b=(col&255)/255,e=m.elements;us=us||rep(ly);N3.getNormalMatrix(m);var ne=N3.elements,cnt=P.length/3,flip=m.determinant()<0,I=this.i,at=lq.length,i;
  for(i=0;i<cnt;i++){var k=i*3,x=P[k],y=P[k+1],z=P[k+2],wx=e[0]*x+e[4]*y+e[8]*z+e[12],wy=e[1]*x+e[5]*y+e[9]*z+e[13],wz=e[2]*x+e[6]*y+e[10]*z+e[14];
    var nx=Nn[k],ny=Nn[k+1],nz=Nn[k+2],ax=ne[0]*nx+ne[3]*ny+ne[6]*nz,ay=ne[1]*nx+ne[4]*ny+ne[7]*nz,az=ne[2]*nx+ne[5]*ny+ne[8]*nz,l=Math.sqrt(ax*ax+ay*ay+az*az)||1;ax/=l;ay/=l;az/=l;
    p.push(wx,wy,wz);n.push(ax,ay,az);if(C)c.push(C[i*cs],C[i*cs+1],C[i*cs+2]);else c.push(r,gg,b);lq.push(ly);
    var X=Math.abs(ax),Y=Math.abs(ay),Z=Math.abs(az),s,t,sa;if(Y>=X&&Y>=Z){s=wx;t=wz;sa=0}else if(X>=Z){s=wz;t=wy;sa=2}else{s=wx;t=wy;sa=0}
    if(grain!=null&&grain===sa){var h=s;s=t;t=h}u.push(s*us,t*us)}
  // the triangles; through a mirroring matrix each is wound the other way round
  cnt=ix?ix.length:cnt;for(i=0;i<cnt;i+=3){var q0=ix?ix[i]:i,q1=ix?ix[i+1]:i+1,q2=ix?ix[i+2]:i+2;if(flip)I.push(at+q0,at+q2,at+q1);else I.push(at+q0,at+q1,at+q2)}};
// a flat four-sided piece, corners anticlockwise as seen from its front. st: picture coordinates in metres for each corner
B.quad=function(a,b,c,d,col,layer,st){var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,ly=layer==null?this.layer:layer,us=rep(ly),X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz),r=((col>>16)&255)/255,g=((col>>8)&255)/255,bb=(col&255)/255,P=[a,b,c,d],at=this.l.length;this.i.push(at,at+1,at+2,at,at+2,at+3);
  for(var k=0;k<4;k++){var p=P[k];this.p.push(p[0],p[1],p[2]);this.n.push(nx/l,ny/l,nz/l);this.c.push(r,g,bb);this.l.push(ly);if(st)this.u.push(st[k][0]*us,st[k][1]*us);else if(Y>=X&&Y>=Z)this.u.push(p[0]*us,p[2]*us);else if(X>=Z)this.u.push(p[2]*us,p[1]*us);else this.u.push(p[0]*us,p[1]*us)}};
// the same, turned if need be so that it faces (nx, ny, nz)
B.face=function(a,b,c,d,nx,ny,nz,col,layer,st){var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];if((uy*vz-uz*vy)*nx+(uz*vx-ux*vz)*ny+(ux*vy-uy*vx)*nz<0)this.quad(a,d,c,b,col,layer,st&&[st[0],st[3],st[2],st[1]]);else this.quad(a,b,c,d,col,layer,st)};
// A box. Small and middling ones get cut edges on High; `cut` sets how wide (0 for none). A plank's grain runs along it,
// and anything wood that is wide both ways is drawn as boards standing up.
B.box=function(x0,y0,z0,x1,y1,z1,col,layer,cut){
  if(x1<x0){var t=x0;x0=x1;x1=t}if(z1<z0){t=z0;z0=z1;z1=t}if(y1<y0){t=y0;y0=y1;y1=t}
  var dx=x1-x0,dy=y1-y0,dz=z1-z0,mn=Math.min(dx,dy,dz),mx=Math.max(dx,dy,dz),md=dx+dy+dz-mn-mx,ly=layer==null?this.layer:layer,gr=null;
  if(ly===LAY.board&&md<0.34)ly=LAY.timber;if(ly===LAY.timber||ly===LAY.metal)gr=mx===dx?0:mx===dz?2:1;
  if(cut==null)cut=!K.hi||mn<0.028||mx>14||(mn>0.75&&ly!==LAY.paint)?0:Math.min(ly===LAY.brick?0.006:0.013,mn*0.2);
  if(!cut){M4.makeScale(dx,dy,dz).setPosition((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);this.geo(UNIT.box,M4,col,0,ly,gr);return}
  var hx=dx/2,hy=dy/2,hz=dz/2,cx=x0+hx,cy=y0+hy,cz=z0+hz,p=this.p,n=this.n,c=this.c,u=this.u,l=this.l,us=rep(ly),r=((col>>16)&255)/255,g=((col>>8)&255)/255,b=(col&255)/255,I=this.i,at=l.length,k;
  for(k=0;k<CUT.ix.length;k++)I.push(at+CUT.ix[k]);
  for(k=0;k<CUT.length;k+=9){var x=cx+CUT[k]*(hx-cut*CUT[k+3]),y=cy+CUT[k+1]*(hy-cut*CUT[k+4]),z=cz+CUT[k+2]*(hz-cut*CUT[k+5]);p.push(x,y,z);n.push(CUT[k+6],CUT[k+7],CUT[k+8]);c.push(r,g,b);l.push(ly);
    var s,q,sa;if(CUT[k+7]){s=x;q=z;sa=0}else if(CUT[k+6]){s=z;q=y;sa=2}else{s=x;q=y;sa=0}if(gr===sa){var h=s;s=q;q=h}u.push(s*us,q*us)}};
// a tub: a box whose bottom is k times the size of its top, with rounded-off edges
B.taper=function(x0,y0,z0,x1,y1,z1,k,col,layer,cut){var a=this.p.length;this.box(x0,y0,z0,x1,y1,z1,col,layer,cut);var cx=(x0+x1)/2,cz=(z0+z1)/2,h=y1-y0;for(var i=a;i<this.p.length;i+=3){var t=(this.p[i+1]-y0)/h,f=k+(1-k)*t;this.p[i]=cx+(this.p[i]-cx)*f;this.p[i+2]=cz+(this.p[i+2]-cz)*f}};
// posts standing up (six: a plainer one), and a tub that narrows to the top
B.cyl=function(x,y0,z,r,h,col,six,layer){M4.makeScale(r,h,r).setPosition(x,y0+h/2,z);this.geo(six?UNIT.cyl6:UNIT.cyl,M4,col,0,layer)};
B.cone=function(x,y0,z,r,h,col,layer){M4.makeScale(r,h,r).setPosition(x,y0+h/2,z);this.geo(UNIT.cone,M4,col,0,layer)};
// a rod between two points
B.rod=function(ax,ay,az,bx,by,bz,r,col,layer,fine){var dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||0.001;Q.setFromUnitVectors(UP,V.set(dx/l,dy/l,dz/l));M4.compose(V.set((ax+bx)/2,(ay+by)/2,(az+bz)/2),Q,SC.set(r,l,r));this.geo(fine?UNIT.cyl:UNIT.cyl6,M4,col,0,layer)};
B.blob=function(x,y,z,rx,ry,rz,col,ry2,layer){E.set(0,ry2||0,0);Q.setFromEuler(E);M4.compose(V.set(x,y,z),Q,SC.set(rx,ry,rz));this.geo(UNIT.ico,M4,col,0,layer)};
// a shape from modelkit.js (or any geometry), placed and turned
B.put=function(g,x,y,z,col,layer,rx,ry,rz,s){E.set(rx||0,ry||0,rz||0);Q.setFromEuler(E);W4.compose(V.set(x,y,z),Q,typeof s==='object'&&s?SC.set(s[0],s[1],s[2]):SC.setScalar(s||1));this.geo(g,W4,col,0,layer)};
// something turned on a lathe, standing at (x, y, z): prof is [[radius, height], ...] from the bottom up
B.turn=function(prof,x,y,z,col,layer,seg,rx,ry,rz){this.put(MK.turn(prof,seg||(K.hi?20:10)),x,y,z,col,layer,rx,ry,rz)};
B.pipe=function(pts,r,col,layer,seg){this.put(MK.tube(pts,r,seg||(K.hi?9:6)),0,0,0,col,layer)};
// a disc, wheel or lid facing along x
B.disc=function(x,y,z,r,w,col,layer){M4.makeRotationZ(Math.PI/2).scale(V.set(r,w,r)).setPosition(x,y,z);this.geo(UNIT.cyl,M4,col,0,layer)};

// ---------------------------------------------------------------- roofs
// A pitched roof over a rectangle: ridge along its longer side (or along 'x'/'z' if given). y0 is the underside at the
// eaves and y0 + h the top of the ridge. It has thickness, boards along its edges and a tiled ridge, and the walls below
// (gableTo, in colour gcol, standing `in` from the edge: 0.3 m unless told, or exactly at o.walls, [x0, z0, x1, z1]) are
// carried up to meet it.
B.pitch=function(x0,z0,x1,z1,y0,h,col,gableTo,gcol,axis,o){o=o||{};var X=axis?axis==='x':(x1-x0)>=(z1-z0),L=X?x1-x0:z1-z0,S=X?z1-z0:x1-x0,cx=(x0+x1)/2,cz=(z0+z1)/2,th=o.t||0.07,ins=o.in==null?0.3:o.in,slate=this.layer===LAY.slate,ly=this.layer,me=this,far=o.far||!K.hi;
  // local: a runs along the ridge, b across it
  function P(a,y,b){return X?[cx+a,y,cz+b]:[cx+b,y,cz-a]}
  function q(bt,A,B2,C,D,c,l,st){bt.quad(A,B2,C,D,c,l,st)}
  var hl=L/2,hs=S/2,sl=Math.sqrt(h*h+hs*hs),k,dk=0x2f3134,bd=o.board==null?0x3a3c3f:o.board,ph=0;
  [1,-1].forEach(function(s){var e0=P(-hl*s,y0+th,hs*s),e1=P(hl*s,y0+th,hs*s),r1=P(hl*s,y0+h+th,0),r0=P(-hl*s,y0+h+th,0);ph=s>0?0:0.37;
    q(me,e0,e1,r1,r0,col,ly,[[0,ph],[L,ph],[L,ph+sl],[0,ph+sl]]);                                                      // the slope
    q(me,P(hl*s,y0,hs*s),P(-hl*s,y0,hs*s),P(-hl*s,y0+h,0),P(hl*s,y0+h,0),slate?0x6a5a48:shade(col,0.8),slate?LAY.board:ly);   // its underside
    q(me,P(-hl*s,y0,hs*s),P(hl*s,y0,hs*s),e1,e0,slate?bd:col,slate?LAY.paint:ly)});                                        // the eaves edge
  // the ends
  [1,-1].forEach(function(s){[1,-1].forEach(function(t){var a=P(hl*s,y0,hs*t),b=P(hl*s,y0+h,0),c=P(hl*s,y0+h+th,0),d=P(hl*s,y0+th,hs*t);if(s*t>0)q(me,a,b,c,d,slate?bd:col,slate?LAY.paint:ly);else q(me,b,a,d,c,slate?bd:col,slate?LAY.paint:ly)})});
  if(slate&&!far){   // barge boards down the gable ends, and a row of ridge tiles
    var an=Math.atan2(h,hs);[1,-1].forEach(function(s){[1,-1].forEach(function(t){var m=P(s*(hl-0.03),y0+h/2-0.03,t*hs/2);E.set(X?t*an:0,0,X?0:-t*an);Q.setFromEuler(E);M4.compose(V.set(m[0],m[1],m[2]),Q,X?SC.set(0.035,0.17,sl):SC.set(sl,0.17,0.035));me.geo(UNIT.box,M4,bd,0,LAY.paint)})});
    var nr=Math.max(2,Math.round(L/0.46)),rl=L/nr;for(k=0;k<nr;k++){var c=P(-hl+(k+0.5)*rl,y0+h+th-0.005,0);E.set(X?0:Math.PI/2,0,X?Math.PI/2:0);Q.setFromEuler(E);M4.compose(V.set(c[0],c[1],c[2]),Q,SC.set(0.085,rl*0.97,0.105));me.geo(UNIT.cyl6,M4,shade(o.ridge||0x6b4a3c,0.9+0.2*((k*37)%7)/7),0,LAY.render)}}
  if(gableTo){var w=o.walls,a0=ins-hl,a1=hl-ins,b0=ins-hs,b1=hs-ins,top=function(b){return y0+h*Math.max(0,1-Math.abs(b)/hs)};   // the wall top follows the underside of the roof
    if(w){a0=X?w[0]-cx:cz-w[3];a1=X?w[2]-cx:cz-w[1];b0=X?w[1]-cz:w[0]-cx;b1=X?w[3]-cz:w[2]-cx}
    [1,-1].forEach(function(s){var g=s>0?a1:a0,p=s>0?b1:b0,q2=s>0?b0:b1,a=P(g,y0-0.02,p),b=P(g,y0-0.02,q2),c=P(g,top(q2),q2),d=P(g,y0+h-0.01,0),e=P(g,top(p),p);gableTo.quad(a,b,c,e,gcol,o.gl);
      tri(gableTo,e,c,d,gcol,o.gl)});
    gableTo.quad(P(a0,y0-0.02,b1),P(a1,y0-0.02,b1),P(a1,top(b1),b1),P(a0,top(b1),b1),gcol,o.gl);gableTo.quad(P(a1,y0-0.02,b0),P(a0,y0-0.02,b0),P(a0,top(b0),b0),P(a1,top(b0),b0),gcol,o.gl)}};
function tri(bt,a,b,c,col,ly){bt.quad(a,b,c,c,col,ly);bt.p.length-=3;bt.n.length-=3;bt.c.length-=3;bt.u.length-=2;bt.l.length--;bt.i.length-=3}
// corners given a, b, c, c: the first of the two triangles is the whole piece

// ---------------------------------------------------------------- windows (their own batch: EWSurf.pane)
// x, y, z: the lower left corner as seen from outside; (tx, tz) the way along it, so the glass faces (-tz, tx) turned out
B.glass=function(x,y,z,tx,tz,w,h,seed,lit,kind){var nx=-tz,nz=tx,sz=Math.round(w*100)+1000*Math.round(h*100),a=[[0,0],[w,0],[w,h],[0,h]],at=this.l.length;this.i.push(at,at+1,at+2,at,at+2,at+3);for(var k=0;k<4;k++){var q=a[k];this.p.push(x+tx*q[0],y+q[1],z+tz*q[0]);this.n.push(nx,0,nz);this.c.push(seed,lit||0,kind||0);this.u.push(q[0],q[1]);this.l.push(sz)}};

// ---------------------------------------------------------------- leaves (their own batch: EWSurf.leaf)
// A card centred at (x, y, z), its face turned by a random amount, lit as if it were part of a round crown (nx, ny, nz)
B.card=function(x,y,z,nx,ny,nz,s,col,tile,r,up){var a=r()*6.283,b=(r()-0.5)*1.5,ca=Math.cos(a),sa=Math.sin(a),l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=l;ny/=l;nz/=l;
  // two directions across the card
  var ux,uy,uz,vx,vy,vz;if(up){ux=ca;uy=0;uz=sa;vx=0;vy=1;vz=0}else{var fx=nx+(r()-0.5)*1.3,fy=ny+(r()-0.5)*1.3,fz=nz+(r()-0.5)*1.3,fl=Math.sqrt(fx*fx+fy*fy+fz*fz)||1;fx/=fl;fy/=fl;fz/=fl;var hx=Math.abs(fy)>0.9?1:0,hy=1-hx;ux=hy*fz;uy=-hx*fz;uz=hx*fy-hy*fx;var ul=Math.sqrt(ux*ux+uy*uy+uz*uz)||1;ux/=ul;uy/=ul;uz/=ul;vx=fy*uz-fz*uy;vy=fz*ux-fx*uz;vz=fx*uy-fy*ux;
    var qx=ux*ca+vx*sa,qy=uy*ca+vy*sa,qz=uz*ca+vz*sa;vx=vx*ca-ux*sa;vy=vy*ca-uy*sa;vz=vz*ca-uz*sa;ux=qx;uy=qy;uz=qz}void b;
  var R=((col>>16)&255)/255,G=((col>>8)&255)/255,Bb=(col&255)/255,h=s/2,tu=(tile&1)*0.5,tv=tile>>1?0.5:0,C=[[-1,-1],[1,-1],[1,1],[-1,1]],at=this.l.length;this.i.push(at,at+1,at+2,at,at+2,at+3);
  for(var k=0;k<4;k++){var i=C[k][0],j=C[k][1],oy=up?(j+1)*h:0;this.p.push(x+ux*i*h+(up?0:vx*j*h),y+uy*i*h+(up?oy:vy*j*h),z+uz*i*h+(up?0:vz*j*h));
    this.n.push(nx+ux*i*0.25,ny+uy*i*0.25+0.12,nz+uz*i*0.25);this.c.push(R,G,Bb);this.u.push(tu+0.004+(i+1)/2*0.492,tv+0.004+(1-(j+1)/2)*0.492);this.l.push(0)}};
// a round clump of leaves: n cards over an ellipsoid, darker underneath and inside
B.clump=function(x,y,z,rx,ry,rz,n,s,cols,tile,r){for(var k=0;k<n;k++){var h=1-2*(k+0.5)/n,q=Math.sqrt(1-h*h),a=k*2.39996+r()*0.6,dx=Math.cos(a)*q,dy=h,dz=Math.sin(a)*q,f=0.70+0.34*r(),c=cols[(r()*cols.length)|0],li=(0.60+0.30*(dy*0.5+0.5)+0.22*(f-0.7)/0.34)*(0.9+0.2*r());this.card(x+dx*rx*f,y+dy*ry*f,z+dz*rz*f,dx,dy+0.15,dz,s*(0.8+0.45*r()),shade(c,li*1.35),tile,r)}};

B.mesh=function(mat){if(!this.p.length)return null;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('aL',new THREE.Float32BufferAttribute(this.l,1));g.setIndex(corners(this.i,this.l.length));
  var m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m};
function corners(i,n){return new THREE.BufferAttribute(n>65535?new Uint32Array(i):new Uint16Array(i),1)}
// several batches as one mesh
function merge(list,mat){var out=new Batch(),k,i,q,ks=['p','n','c','u','l'],I=[],at=0;for(i=0;i<list.length;i++)if(list[i]){q=list[i].i;for(k=0;k<q.length;k++)I.push(at+q[k]);at+=list[i].l.length}for(k=0;k<ks.length;k++){q=[];for(i=0;i<list.length;i++)if(list[i])q.push(list[i][ks[k]]);var len=q.reduce(function(a,b){return a+b.length},0),f=new Float32Array(len),o=0;q.forEach(function(a){f.set(a,o);o+=a.length});out[ks[k]]=f}
  if(!out.p.length)return null;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(out.p,3));g.setAttribute('normal',new THREE.BufferAttribute(out.n,3));g.setAttribute('color',new THREE.BufferAttribute(out.c,3));g.setAttribute('uv',new THREE.BufferAttribute(out.u,2));g.setAttribute('aL',new THREE.BufferAttribute(out.l,1));g.setIndex(corners(I,at));var m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m}

// ---------------------------------------------------------------- trees
// A trunk that flares at the root and splits into boughs, with a clump of leaves at the end of each. big: how far it
// reaches; cols: its leaves. W: the wood batch, L: the leaf batch.
function tree(W,L,x,y,z,ht,big,col,cols,r,far){var top=y+ht,seg=far||!K.hi?6:9,lean=(r()-0.5)*0.25,l2=(r()-0.5)*0.25,k,tr=0.085+0.045*big;
  function limb(pts,r0,r1){for(var i=0;i<pts.length-1;i++){var u=i/(pts.length-1),v=(i+1)/(pts.length-1),a=pts[i],b=pts[i+1],ra=r0+(r1-r0)*u,rb=r0+(r1-r0)*v;ring(W,a,b,ra,rb,seg,col)}}
  var fork=[x+lean*0.6,y+ht*0.62,z+l2*0.6];limb([[x,y-0.12,z],[x+lean*0.05,y+0.16,z+l2*0.05],[x+lean*0.25,y+ht*0.35,z+l2*0.25],fork],tr*1.75,tr*0.9);
  var n=far?4:K.hi?6:5,cr=big*(far?0.72:0.62),cn=far?(K.hi?20:12):K.hi?62:26,cs=far?big*0.72:K.hi?0.62:0.85;
  for(k=0;k<n;k++){var a=k/n*6.283+r()*0.8,d=big*(k===0?0.12:0.62+r()*0.22),hy=k===0?ht*0.42+big*0.75:ht*0.38+big*(0.05+r()*0.42),ex=fork[0]+Math.cos(a)*d,ez=fork[2]+Math.sin(a)*d,ey=fork[1]+hy;
    if(!far)limb([fork,[fork[0]+Math.cos(a)*d*0.45,fork[1]+hy*0.5,fork[2]+Math.sin(a)*d*0.45],[ex,ey,ez]],tr*0.62,tr*0.18);
    if(L)L.clump(ex,ey,ez,cr*(0.95+r()*0.2),cr*(0.72+r()*0.15),cr*(0.95+r()*0.2),cn,cs,cols,0,r);else W.blob(ex,ey,ez,cr,cr*0.8,cr,cols[k%cols.length],r()*3,LAY.grass)}}
// one length of a limb: a tapering tube between two points, with bark
function ring(W,a,b,ra,rb,seg,col){var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;Q.setFromUnitVectors(UP,V.set(dx/l,dy/l,dz/l));var X=new THREE.Vector3(1,0,0).applyQuaternion(Q),Z=new THREE.Vector3(0,0,1).applyQuaternion(Q),k,i,R=((col>>16)&255)/255,G=((col>>8)&255)/255,B2=(col&255)/255,c0=Math.max(2,Math.round(ra*12));
  var at=W.l.length;for(k=0;k<seg;k++){i=at+k*2;W.i.push(i,i+1,i+3,i,i+3,i+2)}
  for(k=0;k<=seg;k++)for(var v=0;v<2;v++){var t=k/seg*6.2832,rr=v?rb:ra,cx=Math.cos(t),sz=Math.sin(t),nx=X.x*cx+Z.x*sz,ny=X.y*cx+Z.y*sz,nz=X.z*cx+Z.z*sz;W.p.push((v?b[0]:a[0])+nx*rr,(v?b[1]:a[1])+ny*rr,(v?b[2]:a[2])+nz*rr);W.n.push(nx,ny,nz);W.c.push(R,G,B2);W.u.push(k/seg*c0*0.5,((v?l:0)+a[1])*0.9);W.l.push(LAY.bark)}}
return{K:K,LAY:LAY,Batch:Batch,UNIT:UNIT,merge:merge,tree:tree,limb:ring,rnd:rnd,shade:shade,mix:mix,rep:rep,M4:M4,V:V,Q:Q,SC:SC,E:E,UP:UP,tri:tri};
})();
