/* Flood Crew: what you hold. A pair of gloved hands, each one smooth surface (soft shapes melted together, then skinned
   over), in rain-jacket sleeves, and every tool: long ones in both hands, the rest carried in one. Each finished tool is
   one mesh, so one draw call. EWHands(camera, H, storyTools) is called through EWLook.hands. A tool is only made when it
   is first wanted: need(id), which show(id) calls, or ahead(), which game.js calls while the menu is up. */
var EWHands=(function(){
'use strict';
var KIT=EWKit,K=KIT.K,LK=window.FloodLooks,LAY=KIT.LAY,Batch=KIT.Batch,shade=KIT.shade,PI=Math.PI;

// ---------------------------------------------------------------- a skin over soft shapes
// limb: from a to b, ra thick at one end and rb at the other. lump: an egg with radii r, turned. k: how far each melts
// into the ones before it. skin() walks a grid of cells `u` metres wide and puts a point in every cell the surface
// passes through (surface nets). look(p, n, open) gives each point its colour; open is 0 in a crease and 1 in the clear.
function limb(a,b,ra,rb,k){var d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];return{t:0,f:1,a:a,d:d,l:d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1e-9,ra:ra,rb:rb==null?ra:rb,k:k==null?0.006:k,m:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],R:Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])/2+Math.max(ra,rb||0)}}
function lump(c,r,k,turn){var e=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(turn?turn[0]:0,turn?turn[1]:0,turn?turn[2]:0)).elements;return{t:1,f:Math.max(r[0],r[1],r[2])/Math.min(r[0],r[1],r[2]),c:c,r:r,k:k==null?0.008:k,m:c,R:Math.max(r[0],r[1],r[2]),E:e}}
function d1(s,x,y,z){if(!s.t){var px=x-s.a[0],py=y-s.a[1],pz=z-s.a[2],t=Math.max(0,Math.min(1,(px*s.d[0]+py*s.d[1]+pz*s.d[2])/s.l)),qx=px-s.d[0]*t,qy=py-s.d[1]*t,qz=pz-s.d[2]*t;return Math.sqrt(qx*qx+qy*qy+qz*qz)-(s.ra+(s.rb-s.ra)*t)}
  px=x-s.c[0];py=y-s.c[1];pz=z-s.c[2];var E=s.E,r=s.r,a=(px*E[0]+py*E[1]+pz*E[2])/r[0],b=(px*E[4]+py*E[5]+pz*E[6])/r[1],c=(px*E[8]+py*E[9]+pz*E[10])/r[2],k0=Math.sqrt(a*a+b*b+c*c),A=a/r[0],B=b/r[1],C=c/r[2],k1=Math.sqrt(A*A+B*B+C*C);return k1<1e-9?-Math.min(r[0],r[1],r[2]):k0*(k0-1)/k1}
// A shape further off than d + k changes nothing, so each one is first tried by the ball it fits in (m, R), which costs a
// tenth as much. f: how many times nearer than that ball a flat egg can seem. The answer is the same to the last bit.
function balls(P){var B=new Float64Array(P.length*6);P.forEach(function(q,i){B.set([q.m[0],q.m[1],q.m[2],q.R+1e-9,q.k,q.f],i*6)});return B}
function dist(P,x,y,z){var B=P.B||(P.B=balls(P)),d=1,n=B.length,o,i=0;for(o=0;o<n;o+=6,i++){var a=x-B[o],b=y-B[o+1],c=z-B[o+2],k=B[o+4],w=d+k;w=B[o+3]+(w>0?w*B[o+5]:0);if(a*a+b*b+c*c>=w*w)continue;
  var e=d1(P[i],x,y,z),h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*0.25}return d}
var OFF,ED=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
function skin(P,u,look){var it=skinIn(P,u,look),r;do r=it.next();while(!r.done);return r.value}
// the same a layer at a time, so that a page can do it between two pictures
function* skinIn(P,u,look){var lo=[9,9,9],hi=[-9,-9,-9],i,j,k,s;P.forEach(function(q){for(i=0;i<3;i++){lo[i]=Math.min(lo[i],q.m[i]-q.R-0.008);hi[i]=Math.max(hi[i],q.m[i]+q.R+0.008)}});
  var nx=Math.ceil((hi[0]-lo[0])/u)+2,ny=Math.ceil((hi[1]-lo[1])/u)+2,nz=Math.ceil((hi[2]-lo[2])/u)+2,F=new Float32Array(nx*ny*nz),q=0;
  function fill(k){for(var j=0;j<ny;j++)for(var i=0;i<nx;i++)F[q++]=dist(P,lo[0]+i*u,lo[1]+j*u,lo[2]+k*u)}
  for(k=0;k<nz;k++){fill(k);yield}
  OFF=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];var id=new Int32Array(nx*ny*nz).fill(-1),p=[],n=[],c=[],ix=[],sy=nx,sz=nx*ny;
  function net(k){for(var j=0;j<ny-1;j++)for(var i=0;i<nx-1;i++){var s,q=i+nx*(j+ny*k),m=0;for(s=0;s<8;s++)if(F[q+OFF[s]]<0)m|=1<<s;if(m===0||m===255)continue;var ax=0,ay=0,az=0,ct=0;
    ED.forEach(function(e){if((m>>e[0]&1)===(m>>e[1]&1))return;var va=F[q+OFF[e[0]]],t=va/(va-F[q+OFF[e[1]]]);ax+=(e[0]&1)+((e[1]&1)-(e[0]&1))*t;ay+=(e[0]>>1&1)+((e[1]>>1&1)-(e[0]>>1&1))*t;az+=(e[0]>>2)+((e[1]>>2)-(e[0]>>2))*t;ct++});
    var x=lo[0]+(i+ax/ct)*u,y=lo[1]+(j+ay/ct)*u,z=lo[2]+(k+az/ct)*u,e2=u*0.35,gx,gy,gz,g;
    for(s=0;s<2;s++){gx=dist(P,x+e2,y,z)-dist(P,x-e2,y,z);gy=dist(P,x,y+e2,z)-dist(P,x,y-e2,z);gz=dist(P,x,y,z+e2)-dist(P,x,y,z-e2);g=Math.sqrt(gx*gx+gy*gy+gz*gz)||1;gx/=g;gy/=g;gz/=g;if(!s){var d=Math.max(-u*0.4,Math.min(u*0.4,dist(P,x,y,z)));x-=gx*d;y-=gy*d;z-=gz*d}}
    var o=1;[0.004,0.010,0.020].forEach(function(h){o-=Math.max(0,h-dist(P,x+gx*h,y+gy*h,z+gz*h))/h*0.34});id[q]=p.length/3;p.push(x,y,z);n.push(gx,gy,gz);var L=look([x,y,z],[gx,gy,gz],Math.max(0,o));c.push(L[0],L[1],L[2])}}
  for(k=0;k<nz-1;k++){net(k);yield}
  function face(a,b,c2,d2,flip){a=id[a];b=id[b];c2=id[c2];d2=id[d2];if(a<0||b<0||c2<0||d2<0)return;if(flip)ix.push(a,c2,b,a,d2,c2);else ix.push(a,b,c2,a,c2,d2)}
  for(k=1;k<nz-1;k++)for(j=1;j<ny-1;j++)for(i=1;i<nx-1;i++){q=i+nx*(j+ny*k);if(id[q]<0)continue;s=F[q]<0;if(s!==F[q+1]<0)face(q,q-sy,q-sy-sz,q-sz,!s);if(s!==F[q+sy]<0)face(q,q-sz,q-1-sz,q-1,!s);if(s!==F[q+sz]<0)face(q,q-1,q-1-sy,q-sy,!s)}
  var G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.setIndex(ix);return G}

// A right hand closed round a handle that runs along x through the middle, seen in its own space: the back of the hand is
// up (+y), the wrist is towards +z and the fingers go over the top, down the front and under. The left is its mirror.
function rgb(c){return[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]}
var PLAIN={back:rgb(0x5f7180),palm:rgb(0x353d45),pad:rgb(0xe58a22),seam:rgb(0x2b333a)};
function handGeo(u,C){var it=handIn(u,C),r;do r=it.next();while(!r.done);return r.value}
function handIn(u,C){var P=[],k,F=[],GL=C||PLAIN;
  P.push(lump([0,0.026,0.044],[0.045,0.0165,0.044],0.01,[0.12,0,0]),lump([0.004,0.009,0.058],[0.040,0.017,0.034],0.012),limb([0,0.013,0.078],[0,0.010,0.118],0.030,0.031,0.014),lump([-0.030,0.012,0.054],[0.018,0.017,0.032],0.012,[0,0.35,0]));
  for(k=0;k<4;k++){var x=-0.0345+k*0.0232,l=k===0?0.95:k===3?0.84:1,r=k===3?0.0102:0.0114,s=(k-1.5)*0.0016,a=[x,0.0335,0.006],b=[x+s*0.6,0.0165*l+0.003,-0.0325*l],c=[x+s,-0.0195*l,-0.0315*l],d=[x+s,-0.0305,-0.006];
    P.push(limb([x*0.9,0.030,0.034],a,r*0.95,r*1.12,0.010),limb(a,b,r*1.10,r*1.02,0.0035),limb(b,c,r*1.03,r*0.98,0.003),limb(c,d,r*0.98,r*0.92,0.003));F.push([x,b,c]);
    P.push(lump([x,0.0425,0.0045],[0.0096,0.0052,0.0105],0.0022,[0.25,0,0]))}
  var T0=[-0.036,0.014,0.050],T1=[-0.0535,0.0245,0.020],T2=[-0.0515,0.0275,-0.012],T3=[-0.0450,0.0175,-0.033];P.push(limb(T0,T1,0.0155,0.0135,0.010),limb(T1,T2,0.0130,0.0122,0.003),limb(T2,T3,0.0122,0.0105,0.003));
  return skinIn(P,u,function(p,n,o){var c=GL.back,t,x=p[0],y=p[1],z=p[2],thumb=x<-0.0465&&z<0.03;
    var under=n[1]<-0.15||(z<0&&y<-0.012);if(under)c=GL.palm;if(!thumb&&y>0.041&&z>-0.012&&z<0.018)c=GL.pad;                               // rubber palm, padded knuckles
    if(!under&&c!==GL.pad){var f=Math.abs(((x+0.0345)/0.0232+0.5)%1-0.5);if(z<0.002&&f>0.40&&!thumb)c=GL.seam;if(z>0.018&&z<0.074&&(Math.abs(x-0.012)<0.0012||Math.abs(x+0.012)<0.0012)&&n[1]>0.5)c=GL.seam}   // stitching
    if(thumb&&z<-0.020)c=GL.palm;if(z<-0.036&&!thumb&&y<0.012)c=GL.palm;
    t=0.42+0.58*o;return[c[0]*t,c[1]*t,c[2]*t]})}
function mirror(g){var o=g.clone(),p=o.attributes.position.array,n=o.attributes.normal.array,ix=o.index.array,k,t;for(k=0;k<p.length;k+=3){p[k]=-p[k];n[k]=-n[k]}for(k=0;k<ix.length;k+=3){t=ix[k];ix[k]=ix[k+1];ix[k+1]=t}return o}

// the plain gloves, one pair for each quality. gloves(false) does a little of the work and answers null until they are done
var GLOVES={};
function gloves(all){var u=K.hi?0.0034:0.0056,g=GLOVES[u]||(GLOVES[u]={it:handIn(u),r:null,l:null}),r;if(!g.r)do{r=g.it.next();if(r.done){g.r=r.value;g.l=mirror(g.r);g.it=null}}while(!g.r&&all);return g.r?g:null}

function hands(camera,H,TOOLM){
  var root=new THREE.Group(),mods={},make={},UP=KIT.UP,TH=EWThings;camera.add(root);   // make: how each tool is made. mods: the ones that are
  function L(c,ly,us){var m=new THREE.MeshLambertMaterial({color:c});if(ly!=null)m.userData.L=ly;if(us)m.userData.us=us;return m}
  var wood=L(0xa8804e,LAY.timber),steel=L(0x9aa3a8,LAY.metal),dark=L(0x2f3639),glove=L(0x5d6e7c,LAY.cloth,9),or=L(0xe0701c),hess=L(0xb9a274,LAY.cloth),own=new THREE.MeshLambertMaterial({vertexColors:true});
  // draw into a batch and get it back as one mesh
  function part(fn,ly){var b=new Batch(ly);fn(b);return b.mesh(own)}
  function box(w,h,d,m,x,y,z){var b=new Batch(m.userData.L);b.box(-w/2,-h/2,-d/2,w/2,h/2,d/2,m.color.getHex(),m.userData.L,Math.min(w,h,d)<0.01?0:null);var o=b.mesh(own);o.position.set(x||0,y||0,z||0);return o}
  function rod(a,b,r0,r1,m){var d=new THREE.Vector3().subVectors(b,a),l=d.length(),c=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,l,K.hi?16:10),m);c.position.copy(a).addScaledVector(d,0.5);c.quaternion.setFromUnitVectors(UP,d.normalize());return c}
  function ball(rx,ry,rz,mat,x,y,z){var b=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),mat);b.scale.set(rx,ry,rz);b.position.set(x||0,y||0,z||0);return b}
  var hr=null,hl=null,gm=new THREE.MeshLambertMaterial({vertexColors:true});gm.userData.L=LAY.cloth;gm.userData.us=9;
  // the jacket's sleeve: a ribbed glove cuff, then cloth that hangs in folds, with a hi-vis band round it
  function sleeve(b,wrist,elbow){var l=wrist.distanceTo(elbow),n=K.hi?22:9,sg=K.hi?20:10,P=[],N=[],C=[],ix=[],k,j,navy=rgb(0x2c4558),grey=rgb(0xc9d0d2),or2=rgb(0xe58a22);
    for(k=0;k<=n;k++){var t=k/n,y=t*l,r=0.0475+0.014*Math.min(1,t*3)+0.012*t;for(j=0;j<=sg;j++){var a=j/sg*6.2832,w=0.0035*Math.sin(t*34+Math.sin(a*2)*1.5+a)+0.0025*Math.sin(t*61-a*2+1),e=t<0.06?-0.006*(1-t/0.06):0,rr=r+w*Math.min(1,t*8)+e;P.push(Math.cos(a)*rr,y,Math.sin(a)*rr*0.94);var bd=y>0.07&&y<0.118,ed=(y>0.056&&y<=0.07)||(y>=0.118&&y<0.132),c=bd?grey:ed?or2:navy,s=0.88+w*32;C.push(c[0]*s,c[1]*s,c[2]*s)}}
    for(k=0;k<n;k++)for(j=0;j<sg;j++){var q=k*(sg+1)+j;ix.push(q,q+sg+1,q+1,q+1,q+sg+1,q+sg+2)}void N;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(ix);g.computeVertexNormals();
    var m=new THREE.Mesh(g,gm);m.position.copy(wrist);m.quaternion.setFromUnitVectors(UP,elbow.clone().sub(wrist).normalize());b.add(m)}
  // a gloved fist round a handle whose direction is `dir`, with a forearm running back to `elbow`
  function grip(at,dir,elbow,left){var g=new THREE.Group(),h=new THREE.Group();g.add(h);if(!hr&&!LK.arm){var gv=gloves(true);hr=gv.r;hl=gv.l}
    if(!LK.arm){h.add(new THREE.Mesh(left?hl:hr,gm));h.add(part(function(b){b.turn([[0.034,0.088],[0.0375,0.092],[0.0375,0.098],[0.0355,0.100],[0.0385,0.104],[0.0385,0.110],[0.0365,0.112],[0.040,0.116],[0.041,0.124],[0.038,0.128],[0.03,0.129]],0,0.011,0,0x353d45,LAY.cloth,K.hi?22:12,PI/2)}))}
    h.position.copy(at);var zA=new THREE.Vector3().subVectors(elbow,at).normalize(),xA=dir.clone().normalize(),yA=new THREE.Vector3().crossVectors(zA,xA).normalize();zA.crossVectors(xA,yA).normalize();h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA,yA,zA));
    var w=at.clone().addScaledVector(zA,0.112).addScaledVector(yA,0.010);if(LK.arm)LK.arm(g,at,h.quaternion,w,elbow,left);else sleeve(g,w,elbow);return g}
  // a long tool in both hands: head(group) draws its working end, with -z pointing on down the handle
  function pole(head,len,headZ,handle){var g=new THREE.Group(),a=new THREE.Vector3(0.36,-0.36,-0.3),b=new THREE.Vector3(0.0,-0.6,-0.3-len),d=new THREE.Vector3().subVectors(b,a).normalize(),s=a.clone().addScaledVector(d,-0.14);
    var l=s.distanceTo(b),hm=part(function(q){q.turn([[0,0],[0.012,0.001],[0.0175,0.008],[0.019,0.02],[0.017,0.05],[0.0165,l*0.5],[0.0172,l-0.02],[0.0172,l]],0,0,0,handle||0xb39a74,LAY.timber,K.hi?16:9);if(K.hi){q.turn([[0.0174,0.028],[0.0195,0.03],[0.0195,0.034],[0.0174,0.036]],0,0,0,0x6d4a2a,LAY.timber,16)}});
    hm.position.copy(s);hm.quaternion.setFromUnitVectors(UP,d);g.add(hm);
    var hd=new THREE.Group();hd.position.copy(b);hd.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),d);head(hd);g.add(hd);
    g.add(grip(a.clone().addScaledVector(d,0.05),d,new THREE.Vector3(0.6,-0.85,0.12),false));g.add(grip(a.clone().addScaledVector(d,0.46),d,new THREE.Vector3(-0.38,-0.9,-0.12),true));void headZ;return g}
  // something carried in one hand. build(group) sets userData.hy (and hz): where the hand holds it
  function carry(build,x,y,z){var g=new THREE.Group(),o=new THREE.Group();o.position.set(x,y,z);build(o);g.add(o);g.add(grip(new THREE.Vector3(x,y+o.userData.hy,z+(o.userData.hz||0)),new THREE.Vector3(1,0,0),new THREE.Vector3(x+0.24,y-0.45+o.userData.hy,z+0.5),false));return g}

  // ---- a spring rake: thirteen flat tines fanned out of a socket, their ends bent down, tied by a bar
  make.rake=function(){return pole(function(h){h.add(part(function(b){var k,n=13;b.put(new THREE.CylinderGeometry(0.019,0.024,0.13,16),0,0,0.045,0x3f7a4a,LAY.paint,PI/2,0,0);b.box(-0.052,-0.008,-0.035,0.052,0.010,0.005,0x3f7a4a,LAY.paint);
      for(k=0;k<n;k++){var a=(k-6)*0.096,s=Math.sin(a),c=Math.cos(a),R=0.385;b.pipe([[s*0.05,0,-0.02],[s*0.2,0.007,-0.2*c],[s*0.33,0.006,-0.33*c],[s*(R-0.012),-0.002,-(R-0.012)*c],[s*R,-0.028,-R*c],[s*(R-0.006),-0.062,-(R-0.006)*c]],0.0042,0xa7b0b5,LAY.metal,K.hi?6:4)}
      var br=[];for(k=0;k<=8;k++){a=(k-4)*0.146;br.push([Math.sin(a)*0.235,0.014,-Math.cos(a)*0.235])}b.pipe(br,0.0062,0x8b9499,LAY.metal,6)}))},1.35)};
  // ---- a floor squeegee: an aluminium channel on a bracket, with a black rubber blade
  make.squeegee=function(){return pole(function(h){h.add(part(function(b){b.put(new THREE.CylinderGeometry(0.02,0.023,0.1,16),0,0.004,0.035,0x2f3639,LAY.paint,PI/2,0,0);b.box(-0.05,-0.014,-0.02,0.05,0.016,0.01,0x2f3639);b.box(-0.32,-0.022,-0.028,0.32,0.012,0.0,0xb3bbc0,LAY.metal);b.box(-0.32,-0.03,-0.031,0.32,-0.018,-0.024,0x98a1a6,LAY.metal);
      b.box(-0.315,-0.1,-0.020,0.315,-0.018,-0.008,0x1b1e20,LAY.paint,0);[-0.32,0.31].forEach(function(x){b.box(x,-0.03,-0.032,x+0.01,0.014,0.002,0xe58a22)});[-0.2,0,0.2].forEach(function(x){b.turn([[0,0],[0.010,0],[0.008,0.006],[0,0.007]],x,-0.004,0.0,0x6d7478,LAY.metal,6,PI/2)})}))},1.25)};
  // ---- a round-point shovel: a dished blade with a rolled step, worn bright at its edge
  make.shovel=function(){return pole(function(h){h.add(part(function(b){var nu=K.hi?14:8,nv=K.hi?14:8,i,j;b.put(new THREE.CylinderGeometry(0.018,0.022,0.14,16),0,0.006,0.075,0x6d7478,LAY.metal,PI/2,0,0);b.put(new THREE.CylinderGeometry(0.022,0.013,0.07,16),0,0.001,-0.028,0x6d7478,LAY.metal,PI/2,0,0,[1.25,1,0.7]);
      function pt(u,v,o){var w=0.108*(v<0.55?1:Math.sqrt(Math.max(0,1-Math.pow((v-0.55)/0.45,2.2)))),x=u*w,z=-0.005-v*0.30,y=-0.006+0.026*u*u-0.034*Math.sin(Math.min(1,v*1.1)*PI)*(1-u*u)*0.55+0.014*v*v+o;return[x,y,z]}
      function fc(o,up){for(j=0;j<nv;j++)for(i=0;i<nu;i++){var u0=i/nu*2-1,u1=(i+1)/nu*2-1,v0=j/nv,v1=(j+1)/nv,m=(v0+v1)/2,e=Math.max(m-0.62,Math.abs(u0+u1)/2-0.8)*3,c=e>0?KIT.mix(0x6f787d,0xc6cdd1,Math.min(1,e)):0x6f787d;b.face(pt(u0,v0,o),pt(u1,v0,o),pt(u1,v1,o),pt(u0,v1,o),0,up,0,up>0?c:shade(c,0.7),LAY.metal)}}
      fc(0.003,1);fc(-0.001,-1);[-1,1].forEach(function(s){b.box(s*0.03,0.008,-0.012,s*0.108,0.022,0.008,0x7c858a,LAY.metal)});b.pipe([[0,0.006,-0.03],[0,-0.006,-0.09],[0,-0.013,-0.15]],0.006,0x7c858a,LAY.metal,6)}))},1.1)};
  // ---- a galvanised-handled bucket with a rolled rim
  make.bucket=function(){return carry(function(o){var bl=0x3f86b0;o.add(part(function(b){b.turn([[0,-0.13],[0.108,-0.13],[0.114,-0.124],[0.128,-0.03],[0.1295,-0.027],[0.1295,-0.017],[0.1305,-0.014],[0.1475,0.105],[0.156,0.108],[0.158,0.118],[0.153,0.127],[0.146,0.124],[0.143,0.112],[0.126,-0.014],[0.110,-0.12],[0,-0.121]],0,0,0,bl,LAY.paint,K.hi?34:18);
      [-1,1].forEach(function(s){b.box(s*0.147,0.075,-0.022,s*0.163,0.128,0.022,shade(bl,0.85));b.turn([[0,0],[0.009,0],[0.009,0.006],[0,0.008]],s*0.163,0.106,0,0x9aa3a8,LAY.metal,8,0,0,-s*PI/2)});
      var p=[],k;for(k=0;k<=14;k++){var a=k/14*PI;p.push([Math.cos(a)*0.166,0.106+Math.sin(a)*0.176,0])}b.pipe(p,0.0042,0xa7b0b5,LAY.metal,6);b.rod(-0.055,0.281,0,0.055,0.281,0,0.0125,0x2a3034,LAY.paint,true)}));
    var wt=new THREE.Mesh(new THREE.CircleGeometry(0.143,26),new THREE.MeshPhongMaterial({color:0x6b6046,shininess:80,specular:0x9fb2c0}));wt.rotation.x=-PI/2;wt.position.y=0.08;wt.userData.keep=true;o.add(wt);o.userData.water=wt;o.userData.hy=0.281},0.3,-0.5,-0.62)};
  // ---- an adjustable wrench
  make.wrench=function(){return carry(function(o){o.add(part(function(b){var bv=K.hi?0.004:0,c=0xa7b0b5;b.put(MK.slab([[-0.014,0.12],[-0.018,0.06],[-0.015,-0.02],[-0.013,-0.16],[-0.022,-0.225],[0.022,-0.225],[0.013,-0.16],[0.015,-0.02],[0.018,0.06],[0.014,0.12],[0.006,0.132],[-0.006,0.132]],0.017,bv),0,0,-0.105,c,LAY.metal,PI/2,0,0);
      b.put(MK.slab([[-0.034,0.0],[-0.044,0.03],[-0.046,0.062],[-0.038,0.098],[-0.024,0.112],[-0.016,0.104],[-0.016,0.066],[0.040,0.062],[0.042,0.03],[0.030,0.0]],0.024,bv),0,0,-0.315,c,LAY.metal,-PI/2,0,0);b.put(MK.slab([[0.014,0.055],[0.014,0.104],[0.024,0.112],[0.034,0.094],[0.038,0.055]],0.019,bv),0,0,-0.315,0xb8c0c5,LAY.metal,-PI/2,0,0);
      b.put(new THREE.CylinderGeometry(0.010,0.010,0.026,K.hi?14:8),0.018,0,-0.342,0x7c858a,LAY.metal,0,0,PI/2);b.box(-0.0085,-0.0105,-0.12,0.0085,0.0105,-0.02,0x7f898e,LAY.metal,0.003);b.put(new THREE.TorusGeometry(0.0085,0.003,6,14),0,0,0.015,0x6d7478,LAY.metal,PI/2,0,0)}));o.userData.hy=0;o.userData.hz=0},0.26,-0.27,-0.42)};
  // ---- a rubble sack, half full, held by its neck
  make.sack=function(){return carry(function(o){o.add(part(function(b){var g=MK.blob(K.hi?26:14,K.hi?20:10,function(d){var y=d[1],a=Math.atan2(d[2],d[0]),q=Math.sqrt(Math.max(0,1-y*y)),nk=y>0.45?Math.max(0.22,1-Math.pow((y-0.45)/0.42,0.8)):1,w=1+0.05*Math.sin(a*5+y*4)+0.04*Math.sin(a*9-y*7)+(y>0.4?0.10*Math.sin(a*11):0),r=Math.pow(q,0.55)*nk*w;if(y>0.96)r=0;return[Math.cos(a)*r*0.165,y*0.235-(y<-0.7?0:0)+(y>0.8?0.02:0),Math.sin(a)*r*0.125]});
      b.put(g,0,-0.01,0,0x5f7046,LAY.cloth);b.put(new THREE.TorusGeometry(0.036,0.007,6,16),0,0.168,0,0xc9b48a,LAY.cloth,PI/2,0,0);var g2=MK.turn([[0.03,0.17],[0.045,0.21],[0.06,0.235],[0.058,0.238],[0.04,0.21],[0.02,0.18]],K.hi?18:9);b.put(g2,0,0,0,0x6a7c50,LAY.cloth);b.put(g2,0,0,0,0x4d5c38,LAY.cloth,0,0,0,[0.96,0.995,0.96])}));o.userData.hy=0.195},0.3,-0.50,-0.64)};
  make.sandbags=function(){return carry(function(o){o.add(part(function(b){TH.bag(b,0,0,0,0,0xb9a274,0.82);TH.bag(b,0.01,-0.095,0.015,0.12,0xa98f60,0.82);b.pipe([[-0.06,0.055,0],[-0.045,0.09,0],[0.045,0.09,0],[0.06,0.055,0]],0.007,0x8a7448,LAY.cloth,6)}));o.userData.hy=0.09},0.26,-0.41,-0.7)};
  make.pump=function(){return carry(function(o){if(!LK.held)o.add(part(function(b){TH.pump(b,0,-0.2,0,1.0)}));o.userData.hy=0.245},0.28,-0.56,-0.68)};
  make.generator=function(){return carry(function(o){o.add(part(function(b){TH.generator(b,0,-0.2,0,0.66)}));o.userData.hy=0.186},0.28,-0.54,-0.72)};
  // tools a story lends (EWLook.toolModel(id, function(k){...}) from stories/<id>.js): built with these same parts
  var kit={THREE:THREE,pole:pole,carry:carry,box:box,rod:rod,ball:ball,grip:grip,L:L,wood:wood,steel:steel,dark:dark,or:or,hess:hess,glove:glove,UP:UP,part:part,LAY:LAY,TH:TH,H:H,hi:K.hi};
  for(var tm in TOOLM)if(!make[tm])make[tm]=TOOLM[tm].bind(null,kit);
  var bw=null,by0=0;
  function need(id){if(mods[id]||!make[id])return mods[id];var g=make[id]();if(id==='bucket')bw=g.children[0].userData.water;root.add(g);H.bake(g,THREE.FrontSide,true);g.visible=false;
    // drawn before the walls, so what the tool hides is never worked out
    g.traverse(function(o){if(o.isMesh&&!o.material.transparent)o.renderOrder=-5});
    if(bw&&id==='bucket')by0=bw.position.y;if(id==='pump'&&LK.held)LK.held(g,0.28,-0.76,-0.68);return mods[id]=g}
  // do a little more of the work for the tools on a list (all of them if there is none). False once there is none left
  function ahead(list){if(!LK.arm&&!hr&&!gloves(false))return true;for(var k in make)if(!mods[k]&&(!list||list.indexOf(k)>=0)){need(k);return true}return false}
  return{root:root,mods:mods,need:need,ahead:ahead,show:function(id){need(id);for(var k in mods)mods[k].visible=k===id},bucketWater:function(f){if(!bw)return;bw.visible=f>0.02;bw.position.y=by0-0.2+0.2*Math.min(1,f)}};
}
hands.glove=handGeo;hands.mirror=mirror;hands.skin=skin;hands.limb=limb;hands.lump=lump;return hands;   // (these on their own are for the Locker)
})();
