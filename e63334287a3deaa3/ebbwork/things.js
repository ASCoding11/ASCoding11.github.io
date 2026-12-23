/* Flood Crew: buildings and props. Every block a map puts down has a kind (house, fence, hedge, bin, van...), and thing()
   draws it into the batches: B.brick, B.wood, B.roof and B.plain (one mesh in the end), B.win (window panes with a room
   behind them), B.leaf (sprays of leaves) and B.glass (plain dark glass). A story's own kinds come through EWLook.kind.
   Nothing here changes a map: what stops you, and the water, is worked out in core.js from the same blocks. */
var EWThings=(function(){
'use strict';
var KIT=EWKit,K=KIT.K,L=KIT.LAY,rnd=KIT.rnd,shade=KIT.shade,mix=KIT.mix,Batch=KIT.Batch,PI=Math.PI;
var KINDS={};
var IRON=0x2b2f33,STEEL=0x9aa3a8,ZINC=0x8b949a,WHITE=0xf1eee6,RUBBER=0x17191b,STONE=0xbdb8ad,CONC=0xa9a59b;
var ROOFS=[0x5a606a,0x8a5140,0x6a5a52,0x4e5a63],DOORS=[0x2f6f6a,0x8c2f2a,0x2e4a78,0x3d5a3a,0xd9a441],GREENS=[0x4f7a3c,0x5b8a3f,0x44693a,0x668f45];
// the batches a job site is drawn with
function batches(){return{brick:new Batch(L.brick),wood:new Batch(L.board),roof:new Batch(L.slate),plain:new Batch(L.paint),glass:new Batch(L.glass),win:new Batch(),leaf:new Batch()}}

// ---------------------------------------------------------------- a wall face with openings in it
// Works on one side of a building. s: +1 for the side facing +z, -1 for -z; zf: where that face is. Along the wall is x.
function Face(B,zf,s){return{
  // a piece standing out from the wall by d0 to d1 metres (below 0: set back into it)
  box:function(xa,ya,xb,yb,d0,d1,bt,col,ly,cut){bt.box(xa,ya,Math.min(zf+s*d0,zf+s*d1),xb,yb,Math.max(zf+s*d0,zf+s*d1),col,ly,cut)},
  // the wall itself from (X0, Y0) to (X1, Y1) with holes cut in it, and the sides of each hole going d deep
  wall:function(bt,X0,Y0,X1,Y1,holes,d,col,ly,rev){var xs=[X0,X1],ys=[Y0,Y1],i,j,h,run;holes.forEach(function(q){xs.push(q[0],q[2]);ys.push(q[1],q[3])});function uq(a,lo,hi){a=a.filter(function(v){return v>=lo-1e-6&&v<=hi+1e-6}).sort(function(p,q){return p-q});return a.filter(function(v,k){return !k||v-a[k-1]>1e-4})}xs=uq(xs,X0,X1);ys=uq(ys,Y0,Y1);
    function open(x,y){for(h=0;h<holes.length;h++)if(x>holes[h][0]&&x<holes[h][2]&&y>holes[h][1]&&y<holes[h][3])return true;return false}
    for(j=0;j<ys.length-1;j++){run=null;for(i=0;i<xs.length;i++){var o=i===xs.length-1||open((xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2);if(!o){if(run===null)run=xs[i]}else if(run!==null){bt.face([run,ys[j],zf],[xs[i],ys[j],zf],[xs[i],ys[j+1],zf],[run,ys[j+1],zf],0,0,s,col,ly);run=null}}}
    var zi=zf-s*d,rc=rev==null?shade(col,0.88):rev;holes.forEach(function(q){var a=q[0],b=q[1],c=q[2],e=q[3];bt.face([a,b,zf],[a,b,zi],[a,e,zi],[a,e,zf],1,0,0,rc,ly);bt.face([c,b,zf],[c,b,zi],[c,e,zi],[c,e,zf],-1,0,0,rc,ly);bt.face([a,e,zf],[c,e,zf],[c,e,zi],[a,e,zi],0,-1,0,shade(rc,0.8),ly);bt.face([a,b,zf],[c,b,zf],[c,b,zi],[a,b,zi],0,1,0,rc,ly)})},
  pane:function(bt,x,y,w,h,d,seed,lit,kind){bt.glass(s>0?x:x+w,y,zf+s*d,s,0,w,h,seed,lit,kind)}}}
// a sash window in its hole: frame, two sashes with the top one further out, bars, and a stone sill
function sash(F,B,x,y,w,h,seed,o){o=o||{};var fr=o.col||WHITE,d=o.depth||0.09,t=0.055,m=y+h*0.52,e=0.004;F.pane(B.win,x+t,y+t,w-2*t,h-2*t,-d+0.012,seed,o.lit||0,0);
  F.box(x-e,y-e,x+t,y+h+e,-d-0.01,-d+0.055,B.plain,fr);F.box(x+w-t,y-e,x+w+e,y+h+e,-d-0.01,-d+0.055,B.plain,fr);F.box(x+t,y+h-t,x+w-t,y+h+e,-d-0.01,-d+0.055,B.plain,fr);F.box(x+t,y-e,x+w-t,y+t,-d-0.01,-d+0.04,B.plain,fr);
  F.box(x+t,m-0.022,x+w-t,m+0.022,-d,-d+0.042,B.plain,fr);var n=o.bars||1;for(var k=1;k<=n;k++){var bx=x+w*k/(n+1);F.box(bx-0.013,y+t,bx+0.013,y+h-t,-d,-d+0.03,B.plain,fr,null,0)}
  F.box(x-0.09,y-0.085,x+w+0.09,y-e,-d,0.075,B.plain,o.sill||STONE,L.stone)}
// the head over an opening: a stone lintel, or bricks stood on end
function lintel(F,B,x,y,w,c,kind){if(kind===0)F.box(x-0.16,y,x+w+0.16,y+0.2,-0.02,0.018,B.plain,STONE,L.stone);
  else{var n=Math.max(6,Math.round((w+0.2)/0.082)),bw=(w+0.2)/n;for(var k=0;k<n;k++){var u=(k+0.5)/n*2-1,up=kind===2?0.09*(1-u*u):0;F.box(x-0.1+k*bw+0.004,y+up,x-0.1+(k+1)*bw-0.004,y+up+0.215,-0.02,0.012,B.brick,shade(c,0.80+0.16*((k*53)%11)/11),L.stone,0)}F.box(x-0.1,y,x+w+0.1,y+0.21,-0.02,0.004,B.plain,0x9a958b,L.render,0)}}
// a panelled front door, set back in its frame, with a light over it, a letterbox, a knob and a step
function door(F,B,x,gy,dc,seed,o){o=o||{};var w=0.95,h=2.02,d=0.12,fr=WHITE,k;F.box(x,gy,x+w,gy+h,-d-0.02,-d+0.02,B.plain,dc);F.box(x-0.075,gy,x,gy+h+0.33,-d-0.02,-d+0.075,B.plain,fr);F.box(x+w,gy,x+w+0.075,gy+h+0.33,-d-0.02,-d+0.075,B.plain,fr);F.box(x-0.075,gy+h+0.33,x+w+0.075,gy+h+0.40,-d-0.02,-d+0.075,B.plain,fr);F.box(x,gy+h,x+w,gy+h+0.055,-d-0.02,-d+0.06,B.plain,fr);
  F.pane(B.win,x,gy+h+0.055,w,0.275,-d+0.02,seed+0.31,0,0);[[0.10,0.18,0.43,0.82],[0.52,0.18,0.85,0.82],[0.10,1.08,0.43,1.86],[0.52,1.08,0.85,1.86]].forEach(function(q){F.box(x+q[0],gy+q[1],x+q[2],gy+q[3],-d+0.012,-d+0.026,B.plain,shade(dc,0.8),null,0);F.box(x+q[0]+0.045,gy+q[1]+0.045,x+q[2]-0.045,gy+q[3]-0.045,-d+0.018,-d+0.036,B.plain,shade(dc,1.06),null,0.012)});
  F.box(x+0.34,gy+0.93,x+0.61,gy+1.0,-d+0.018,-d+0.03,B.plain,0xc9a94e,L.metal,0.004);var kz=F.at(-d+0.062);B.plain.blob(x+w-0.09,gy+0.98,kz,0.032,0.032,0.032,0xd9c15a,0,L.metal);F.box(x-0.16,gy-0.1,x+w+0.16,gy+0.055,-d,0.34,B.plain,STONE,L.stone);
  if(o.canopy){F.box(x-0.28,gy+2.52,x+w+0.28,gy+2.585,-0.02,0.62,B.plain,0x4a4f55,L.metal);[x-0.2,x+w+0.16].forEach(function(bx){F.box(bx,gy+2.16,bx+0.045,gy+2.52,0,0.05,B.plain,WHITE);F.box(bx,gy+2.47,bx+0.045,gy+2.52,0,0.52,B.plain,WHITE);B.plain.rod(bx+0.022,gy+2.2,F.at(0.04),bx+0.022,gy+2.48,F.at(0.42),0.018,WHITE)})}
  else{F.box(x-0.2,gy+2.42,x+w+0.2,gy+2.6,-0.02,0.03,B.plain,STONE,L.stone);F.box(x-0.24,gy+2.6,x+w+0.24,gy+2.66,-0.02,0.09,B.plain,STONE,L.stone)}
  k=x+w+0.32;F.box(k,gy+1.95,k+0.1,gy+2.0,0,0.12,B.plain,IRON);F.box(k-0.01,gy+1.68,k+0.11,gy+1.95,0.05,0.17,B.plain,0xf3e2b4)}   // a lamp by the door
// a shop: stall riser, big panes between pilasters, a door set back, and a painted board over it all
function shopFront(F,B,x0,x1,gy,seed,col,fas,name){var H=2.42,w=x1-x0,dw=1.0,dx=x0+0.3+(seed%2?0:w-0.6-dw),k,tr=shade(col,0.8);
  function win(a,b){var n=Math.max(1,Math.round((b-a)/1.35)),ww=(b-a)/n;F.box(a,gy,b,gy+0.5,-0.14,-0.02,B.plain,tr);for(var i=0;i<n;i++){var p=a+i*ww;F.box(p+0.1,gy+0.09,p+ww-0.1,gy+0.41,-0.03,0.0,B.plain,shade(col,1.05))}
    F.box(a-0.01,gy+0.5,b+0.01,gy+0.57,-0.2,0.04,B.plain,col);F.box(a,gy+H-0.12,b,gy+H,-0.2,-0.05,B.plain,col);F.pane(B.win,a,gy+0.57,b-a,H-0.69,-0.15,seed+a*0.013,F.lit==null?0.30:F.lit,F.kind||0.5);for(i=0;i<=n;i++){p=a+i*ww;F.box(Math.max(a,p-0.03),gy+0.57,Math.min(b,p+0.03),gy+H-0.12,-0.17,-0.09,B.plain,col)}F.box(a,gy+H-0.62,b,gy+H-0.57,-0.16,-0.10,B.plain,col)}
  if(dx-x0-0.3>0.4)win(x0+0.26,dx-0.09);if(x1-0.26-(dx+dw+0.09)>0.4)win(dx+dw+0.09,x1-0.26);
  // the door: glass over a solid foot
  F.box(dx,gy,dx+dw,gy+0.62,-0.42,-0.37,B.plain,col);F.pane(B.win,dx+0.11,gy+0.62,dw-0.22,H-0.95,-0.39,seed+0.77,F.lit==null?0.30:F.lit,F.kind||0.5);F.box(dx,gy+0.62,dx+0.11,gy+H-0.33,-0.42,-0.36,B.plain,col);F.box(dx+dw-0.11,gy+0.62,dx+dw,gy+H-0.33,-0.42,-0.36,B.plain,col);F.box(dx,gy+H-0.4,dx+dw,gy+H,-0.42,-0.36,B.plain,col);F.box(dx+dw-0.17,gy+0.9,dx+dw-0.13,gy+1.3,-0.34,-0.30,B.plain,0xd9c15a,L.metal);
  F.box(dx-0.02,gy-0.06,dx+dw+0.02,gy+0.03,-0.44,0.02,B.plain,STONE,L.stone);F.box(dx-0.09,gy+H-0.004,dx+dw+0.09,gy+H+0.05,-0.44,-0.08,B.plain,tr);F.box(dx-0.09,gy,dx,gy+H,-0.44,-0.02,B.plain,tr);F.box(dx+dw,gy,dx+dw+0.09,gy+H,-0.44,-0.02,B.plain,tr);
  [x0+0.02,x1-0.26].forEach(function(p){F.box(p,gy,p+0.24,gy+H+0.55,-0.1,0.09,B.plain,tr);F.box(p-0.02,gy,p+0.26,gy+0.24,-0.1,0.12,B.plain,shade(col,0.7));F.box(p-0.03,gy+H+0.42,p+0.27,gy+H+0.62,-0.1,0.17,B.plain,tr)});
  F.box(x0+0.26,gy+H,x1-0.26,gy+H+0.52,-0.1,0.06,B.plain,fas);F.box(x0,gy+H+0.55,x1,gy+H+0.63,-0.1,0.2,B.plain,col);F.box(x0+0.02,gy+H+0.63,x1-0.02,gy+H+0.67,-0.1,0.24,B.plain,0x70777c,L.metal);
  if(name)F.signs.push({t:name,bg:fas,x:(x0+x1)/2,y:gy+H+0.26,z:F.at(0.064),w:Math.min(w-0.8,3.4),h:0.42,ry:F.s>0?0:PI});
  if(seed%3===1){var aw=shade(fas,1.25),n2=Math.round((w-0.5)/0.3),sw=(w-0.5)/n2;for(k=0;k<n2;k++){var a=x0+0.25+k*sw,c=k%2?0xf0ece0:aw,y1=gy+H-0.02,y2=gy+H-0.42,z1=F.at(0.05),z2=F.at(1.0);B.plain.face([a,y1,z1],[a+sw,y1,z1],[a+sw,y2,z2],[a,y2,z2],0,1,F.s,c,L.cloth);B.plain.face([a,y1-0.02,z1],[a+sw,y1-0.02,z1],[a+sw,y2-0.02,z2],[a,y2-0.02,z2],0,-1,-F.s,shade(c,0.7),L.cloth);B.plain.face([a,y2,z2],[a+sw,y2,z2],[a+sw,y2-0.16,z2],[a,y2-0.16,z2],0,0,F.s,c,L.cloth);B.plain.face([a,y2,z2],[a+sw,y2,z2],[a+sw,y2-0.16,z2],[a,y2-0.16,z2],0,0,-F.s,shade(c,0.7),L.cloth)}}}

var SHOPS=[['BAKERY',0x3f5a46,0x24382c,0.42],['HARDWARE',0x7a2f28,0x4a1c18,0.62],['BOOKS',0x2f4a66,0x1c2f45,0.66],['GREENGROCER',0x4a6a3a,0x2c4424,0.46],['CAFE',0x8a6a3a,0x54401f,0.54],['CLEANERS',0x5a4a6a,0x3a2f48,0.58]];
// b: the block. far: a house in the distance. noDoor, noWin: a plain wall. shop: shop fronts along the ground floor
function house(B,b,north,seed){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,zf=north?z0:z1,s=north?-1:1,k,r=rnd(seed*13+7),far=b.far||false,near=!far,st=seed%3,two=y1-gy>4.4;
  if(!B.win){B.brick.box(x0,y0,z0,x1,y1,z1,c);B.roof.pitch(x0-0.3,z0-0.3,x1+0.3,z1+0.3,y1,2,ROOFS[seed%4],B.brick,c);return}
  var lum=(((c>>16)&255)*0.3+((c>>8)&255)*0.59+(c&255)*0.11)/255,WL=lum>0.78?L.render:L.brick;   // pale walls are plastered and painted
  var F=Face(B,zf,s);F.s=s;F.at=function(d){return zf+s*d};F.signs=B.signs||(B.signs=[]);
  // the front, with its openings; the other three sides plain
  var doorAt=x1-2.6,wins=[],holes=[],doorX=null,ww=1.3;
  if(!b.noWin)for(k=x0+1.3;k+1.3<x1-0.9;k+=2.9){var isDoor=Math.abs(k-doorAt)<1.45&&!b.noDoor;if(!isDoor&&!b.shop)wins.push([k,gy+1.0,1.3,1.25]);if(two)wins.push([k,gy+3.35,1.3,1.15])}
  if(!b.noDoor&&!b.shop)doorX=doorAt;
  if(near)wins.forEach(function(q){holes.push([q[0],q[1],q[0]+q[2],q[1]+q[3]])});if(near&&doorX!==null)holes.push([doorX-0.075,gy,doorX+1.025,gy+2.42]);
  var bays=[];if(b.shop){var nb=Math.max(1,Math.round((x1-x0-0.4)/4.6)),bw=(x1-x0-0.4)/nb;for(k=0;k<nb;k++){var a=x0+0.2+k*bw+0.12,e=x0+0.2+(k+1)*bw-0.12;bays.push([a,e]);holes.push([a+0.05,gy-0.02,e-0.05,gy+2.9])}}
  var d=b.shop?0.46:0.13,up=st===1&&two&&!far,wy=up?gy+2.86:y1,rend=mix(c,0xefe8d8,0.72);
  F.wall(B.brick,x0,y0,x1,wy,holes.filter(function(q){return q[1]<wy}),d,c,WL);if(up)F.wall(B.brick,x0,wy,x1,y1,holes.filter(function(q){return q[1]>=wy}),0.1,rend,L.render,rend);
  B.brick.face([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],-1,0,0,c,WL);B.brick.face([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],1,0,0,c,WL);var zb=north?z1:z0;B.brick.face([x0,y0,zb],[x1,y0,zb],[x1,y1,zb],[x0,y1,zb],0,0,-s,c,WL);
  var span=Math.min(x1-x0,z1-z0),rh=Math.min(2.4,span*0.42+0.4),o=0.3;B.roof.pitch(x0-o,z0-o,x1+o,z1+o,y1,rh,ROOFS[seed%4],B.brick,up?rend:c,null,{far:far,gl:up?L.render:WL});
  // chimney: a stack stepping out at the top, with its pots
  var long=(x1-x0)>=(z1-z0),cx=long?x0+(x1-x0)*0.28:(x0+x1)/2,cz=long?(z0+z1)/2:z0+(z1-z0)*0.28,ct=y1+rh+0.75,bc=shade(c,0.92);B.brick.box(cx-0.3,y1+rh*0.35,cz-0.3,cx+0.3,ct-0.16,cz+0.3,bc);B.brick.box(cx-0.35,ct-0.16,cz-0.35,cx+0.35,ct,cz+0.35,bc);B.plain.box(cx-0.32,ct,cz-0.32,cx+0.32,ct+0.06,cz+0.32,0x8d8a82,L.render);
  if(far){B.plain.cyl(cx,ct+0.06,cz,0.1,0.3,0x9a5a40,true,L.render)}else{[-0.15,0.15].forEach(function(u,i){B.plain.turn([[0.075,0],[0.11,0.03],[0.09,0.09],[0.085,0.26],[0.115,0.29],[0.115,0.33],[0.08,0.34],[0.07,0.2]],cx+(long?u:0),ct+0.04+i*0.03,cz+(long?0:u),i?0x9a5a40:0xa8694a,L.render,K.hi?14:8)});
    B.roof.box(cx-0.42,y1+rh*0.6,cz-0.42,cx+0.42,y1+rh*0.6+0.04,cz+0.42,0x70777c,L.metal);
    if(seed%2&&K.hi){var ax=cx+(long?0.38:0),az=cz+(long?0:0.38),ay=ct+0.9;B.plain.rod(ax,ct-0.7,az,ax,ay,az,0.014,ZINC,L.metal);B.plain.rod(ax-0.55,ay-0.04,az,ax+0.5,ay-0.04,az,0.01,ZINC,L.metal);for(k=0;k<8;k++)B.plain.rod(ax-0.5+k*0.13,ay-0.04,az-0.2+k*0.012,ax-0.5+k*0.13,ay-0.04,az+0.2-k*0.012,0.005,ZINC,L.metal)}}
  if(far){wins.forEach(function(q){F.box(q[0]-0.07,q[1]-0.1,q[0]+q[2]+0.07,q[1]+q[3]+0.07,-0.02,0.02,B.plain,WHITE,null,0);F.pane(B.win,q[0],q[1],q[2],q[3],0.03,(seed*7+q[0])%1,0,0);F.box(q[0]+q[2]/2-0.02,q[1],q[0]+q[2]/2+0.02,q[1]+q[3],0.02,0.045,B.plain,WHITE,null,0);F.box(q[0],q[1]+q[3]*0.55-0.02,q[0]+q[2],q[1]+q[3]*0.55+0.02,0.02,0.045,B.plain,WHITE,null,0)});return}
  // gutters under both eaves, held up by brackets, and a pipe down to the ground
  [1,-1].forEach(function(t){if(long){var gz=t>0?z1+o-0.02:z0-o+0.02;B.plain.rod(x0-o,y1-0.02,gz,x1+o,y1-0.02,gz,0.058,IRON,null,true);if(t===s)for(k=x0;k<x1;k+=1.1)B.plain.box(k,y1-0.1,Math.min(gz,gz-t*0.1),k+0.03,y1+0.03,Math.max(gz,gz-t*0.1),IRON)}});
  var px=x0+0.42,pz=F.at(0.1),dp=[[px,y1-0.06,F.at(o-0.03)],[px,y1-0.2,F.at(o-0.05)],[px,y1-0.42,pz],[px,gy+0.16,pz],[px,gy+0.05,F.at(0.22)]];if(long)B.plain.pipe(dp,0.042,IRON);for(k=gy+0.7;k<y1-0.6;k+=1.5)F.box(px-0.07,k,px+0.07,k+0.05,0,0.15,B.plain,IRON);
  // stone at the foot, a course between the floors, and corner stones on some
  if(!b.shop)F.box(x0-0.02,y0,doorX!==null?doorX-0.09:x1+0.02,gy+0.3,-0.02,0.045,B.plain,shade(STONE,0.86),L.stone);if(doorX!==null&&!b.shop)F.box(doorX+1.04,y0,x1+0.02,gy+0.3,-0.02,0.045,B.plain,shade(STONE,0.86),L.stone);
  if(two&&!b.shop)F.box(x0-0.01,gy+2.74,x1+0.01,gy+2.88,-0.02,0.04,B.plain,up?shade(rend,0.86):STONE,L.stone);
  if(st===2||b.shop){for(k=0;k*0.36+gy+0.3<y1-0.3;k++){var qy=gy+0.3+k*0.36,qw=k%2?0.42:0.28;F.box(x0-0.02,qy+0.008,x0+qw,qy+0.352,-0.05,0.022,B.plain,shade(STONE,0.92+0.12*((k*31)%7)/7),L.stone);F.box(x1-qw,qy+0.008,x1+0.02,qy+0.352,-0.05,0.022,B.plain,shade(STONE,0.92+0.12*((k*17)%7)/7),L.stone)}}
  wins.forEach(function(q,i){sash(F,B,q[0],q[1],q[2],q[3],((seed*0.137+i*0.31+q[1]*0.07)%1+1)%1,{depth:0.09,bars:seed%2?1:2});if(!(up&&q[1]>wy))lintel(F,B,q[0],q[1]+q[3],q[2],c,WL===L.render?0:st)});
  if(doorX!==null)door(F,B,doorX,gy,DOORS[Math.floor(r()*DOORS.length)],(seed*0.61)%1,{canopy:seed%2===0});
  bays.forEach(function(q,i){B.nShop=(B.nShop==null?-1:B.nShop)+1;var S=SHOPS[B.nShop%SHOPS.length];F.kind=S[3];shopFront(F,B,q[0],q[1],gy,seed+i,S[1],S[2],S[0])})}

// ---------------------------------------------------------------- fences, hedges, walls, sheds
function fence(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,lx=(x1-x0)>(z1-z0),k,len=lx?x1-x0:z1-z0,mid=lx?(z0+z1)/2:(x0+x1)/2,gy=y0+0.6,r=rnd(Math.floor(x0*11+z0*5)+len*3+9);
  function seg(a,bb,ya,yb,t0,t1,bt,col,ly,cut){if(lx)bt.box(x0+a,ya,mid+t0,x0+bb,yb,mid+t1,col,ly,cut);else bt.box(mid+t0,ya,z0+a,mid+t1,yb,z0+bb,col,ly,cut)}
  var np=Math.max(1,Math.round(len/1.8)),pl=len/np;
  for(k=0;k<np;k++)seg(k*pl+0.05,(k+1)*pl-0.05,y0,gy+0.2,-0.028,0.028,B.plain,CONC,L.render);                 // gravel boards
  [[gy+0.42,gy+0.5],[(gy+y1)/2-0.04,(gy+y1)/2+0.04],[y1-0.34,y1-0.26]].forEach(function(q){seg(0,len,q[0],q[1],-0.055,0.055,B.wood,shade(c,0.82),L.timber)});   // arris rails, seen on both sides
  if(K.hi){var n=Math.max(2,Math.round(len/0.125)),w=len/n;for(k=0;k<n;k++){var u=(k+0.5)*w%pl;if(u<0.05||u>pl-0.05)continue;var f=0.84+r()*0.3,ty=y1-0.075-r()*0.014,t=(k%2?0.004:-0.004);seg(k*w-0.006,(k+1)*w+0.006,gy+0.21,ty,-0.017+t,0.017+t,B.wood,shade(c,f),L.timber,0)}}
  else seg(0,len,gy+0.2,y1-0.075,-0.016,0.016,B.wood,c,L.board);
  seg(0,len,y1-0.08,y1-0.045,-0.055,0.055,B.wood,shade(c,0.92),L.timber);
  for(k=0;k<=np;k++){var a=Math.min(len-0.055,Math.max(0.055,k*pl));seg(a-0.055,a+0.055,y0,y1+0.03,-0.06,0.06,B.wood,shade(c,0.74),L.timber);if(K.hi){seg(a-0.075,a+0.075,y1+0.03,y1+0.055,-0.08,0.08,B.wood,shade(c,0.84),L.timber);seg(a-0.045,a+0.045,y1+0.055,y1+0.08,-0.05,0.05,B.wood,shade(c,0.84),L.timber)}}}
function hedge(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,lx=(x1-x0)>(z1-z0),len=lx?x1-x0:z1-z0,r=rnd(Math.floor(x0*7+z0*13)+3),k,gy=y0+0.6,h=y1-gy;
  if(!B.leaf){B.plain.box(x0,y0,z0,x1,y1,z1,c,L.grass);return}
  B.plain.box(x0+0.09,y0,z0+0.09,x1-0.09,y1-0.12,z1-0.09,shade(c,0.72),L.grass,0);
  var cols=[c,shade(c,1.12),shade(c,0.9),mix(c,0x7a9a45,0.35)],per=K.hi?62:15,n=Math.round(len*per),s=K.hi?0.38:0.6,w=(lx?z1-z0:x1-x0)/2-0.02,m=lx?(z0+z1)/2:(x0+x1)/2,area=2*h+2*w;
  for(k=0;k<n;k++){var a=(k+r())/n*len,q=r()*area,ox,oy,nx,ny;if(q<h){ox=-w;oy=q;nx=-1;ny=0.15}else if(q<2*h){ox=w;oy=q-h;nx=1;ny=0.15}else{ox=q-2*h-w;oy=h;nx=ox/w*0.5;ny=1}
    var wv=0.05*Math.sin(a*2.1+x0)+0.03*Math.sin(a*5.3+z0),px=lx?x0+a:m+ox+(ox<0?-wv:wv)*0.6,pz=lx?m+ox+(ox<0?-wv:wv)*0.6:z0+a,py=gy+oy+(oy>=h?wv:0)-0.04,li=0.84+0.34*Math.min(1,oy/h)+0.18*r();
    B.leaf.card(px,py,pz,lx?0:nx,ny,lx?nx:0,s*(0.8+0.5*r()),shade(cols[(r()*4)|0],li*1.25),1,r)}}
// a garden wall: bricks, a coping of separate stones, and piers
function brickWall(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,low=y1-gy<3,lx=(x1-x0)>=(z1-z0),len=lx?x1-x0:z1-z0,k;B.brick.box(x0,y0,z0,x1,y1,z1,c,L.brick,0);
  if(!low){return}
  var n=Math.max(1,Math.round(len/0.62)),w=len/n;for(k=0;k<n;k++){var f=0.92+0.14*((k*37)%11)/11,a=k*w+0.004,e=(k+1)*w-0.004;if(lx)B.plain.box(x0+a,y1,z0-0.05,x0+e,y1+0.075,z1+0.05,shade(CONC,f),L.stone);else B.plain.box(x0-0.05,y1,z0+a,x1+0.05,y1+0.075,z0+e,shade(CONC,f),L.stone)}
  if(len>5&&(lx?z1-z0:x1-x0)<0.8)for(k=0;k<=Math.floor(len/3);k++){var q=Math.min(len-0.24,Math.max(0.24,k*len/Math.floor(len/3)));if(lx)B.brick.box(x0+q-0.22,y0,z0-0.07,x0+q+0.22,y1-0.001,z1+0.07,shade(c,0.95),L.brick,0);else B.brick.box(x0-0.07,y0,z0+q-0.22,x1+0.07,y1-0.001,z0+q+0.22,shade(c,0.95),L.brick,0)}}
function shed(B,b,cx,cz){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,o=0.16;
  B.plain.box(x0-0.04,y0,z0-0.04,x1+0.04,gy+0.07,z1+0.04,CONC,L.render);
  // lapped boards: each one leans out a little at its foot
  if(K.hi){var n=Math.round((y1-gy-0.05)/0.145),h=(y1-gy-0.05)/n,k,f,r=rnd(Math.floor(x0*3+z0)+5);for(k=0;k<n;k++){var ya=gy+0.05+k*h,yb=ya+h+0.012,t=0.016;f=0.86+0.26*r();var q=shade(c,f);
      function lap(ax,az,bx,bz,nx,nz){var s0=k*1.7+nx,s1=s0+Math.abs(bx-ax)+Math.abs(bz-az),u=k*0.31+nz;var e=0.24*t,ym=ya+h*0.76;B.wood.face([ax+nx*t,ya,az+nz*t],[bx+nx*t,ya,bz+nz*t],[bx+nx*e,ym,bz+nz*e],[ax+nx*e,ym,az+nz*e],nx,0,nz,q,L.timber,[[u,s0],[u,s1],[u+h*0.76,s1],[u+h*0.76,s0]]);B.wood.face([ax+nx*e,ym,az+nz*e],[bx+nx*e,ym,bz+nz*e],[bx,yb,bz],[ax,yb,az],nx,0,nz,shade(q,0.62),L.timber,[[u+h*0.76,s0],[u+h*0.76,s1],[u+h,s1],[u+h,s0]]);B.wood.face([ax+nx*t,ya,az+nz*t],[bx+nx*t,ya,bz+nz*t],[bx,ya,bz],[ax,ya,az],0,-1,0,shade(q,0.4),L.timber)}
      lap(x0,z0,x1,z0,0,-1);lap(x0,z1,x1,z1,0,1);lap(x0,z0,x0,z1,-1,0);lap(x1,z0,x1,z1,1,0)}
    [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(function(p){B.wood.box(p[0]-0.035,gy,p[1]-0.035,p[0]+0.035,y1,p[1]+0.035,shade(c,0.78),L.timber)})}
  else B.wood.box(x0,y0,z0,x1,y1,z1,c);
  B.roof.pitch(x0-o,z0-o,x1+o,z1+o,y1,0.75,0x474d52,B.wood,c,null,{in:o,board:shade(c,0.75),ridge:0x3a3f43});
  var mx=(x0+x1)/2,mz=(z0+z1)/2,dx=cx-mx,dz=cz-mz,X=Math.abs(dx)>Math.abs(dz),s=X?(dx<0?-1:1):(dz<0?-1:1),fc=X?(dx<0?x0:x1):(dz<0?z0:z1);   // the door goes on the side facing the middle of the map
  function P(u,y,d){return X?[fc+s*d,y,mz+u]:[mx+u,y,fc+s*d]}
  function bx(u0,ya,u1,yb,d0,d1,bt,col,ly,cut){var a=P(u0,ya,d0),e=P(u1,yb,d1);bt.box(a[0],a[1],a[2],e[0],e[1],e[2],col,ly,cut)}
  var dc=shade(c,0.8);bx(-0.5,gy+0.06,0.5,gy+1.95,0,0.03,B.wood,shade(c,0.66),L.timber,0);for(k=0;k<7;k++)bx(-0.45+k*0.129,gy+0.08,-0.45+(k+1)*0.129-0.006,gy+1.9,0.02,0.05,B.wood,shade(dc,0.92+0.16*((k*5)%7)/7),L.timber);
  [gy+0.35,gy+1.0,gy+1.62].forEach(function(y){bx(-0.44,y,0.44,y+0.1,0.045,0.07,B.wood,shade(c,0.72),L.timber)});[gy+0.39,gy+1.66].forEach(function(y){bx(-0.46,y,-0.12,y+0.03,0.068,0.078,B.plain,IRON,L.metal)});bx(0.30,gy+0.96,0.42,gy+1.0,0.07,0.09,B.plain,IRON,L.metal);bx(0.33,gy+0.86,0.4,gy+0.95,0.07,0.1,B.plain,0xb8a04a,L.metal);
  // a small window beside the door
  var hw=(X?z1-z0:x1-x0)/2,wx=-hw+0.22,wl=Math.min(0.7,hw-0.8);if(wl>0.3){var a=P(s*(X?-1:1)>0?wx:wx+wl,gy+1.1,0.035);if(B.win)B.win.glass(a[0],a[1],a[2],X?0:s,X?-s:0,wl,0.55,(x0*0.17)%1,0,1);bx(wx-0.05,gy+1.05,wx,gy+1.7,0,0.055,B.wood,WHITE,L.timber);bx(wx+wl,gy+1.05,wx+wl+0.05,gy+1.7,0,0.055,B.wood,WHITE,L.timber);bx(wx-0.05,gy+1.65,wx+wl+0.05,gy+1.7,0,0.055,B.wood,WHITE,L.timber);bx(wx-0.07,gy+1.03,wx+wl+0.07,gy+1.1,0,0.09,B.wood,WHITE,L.timber);bx(wx+wl/2-0.013,gy+1.1,wx+wl/2+0.013,gy+1.65,0.03,0.05,B.wood,WHITE,L.timber,0)}}

// ---------------------------------------------------------------- garden and street things
function flower(B,x,y,z,c,r){var n=5,k,s=0.028+r()*0.012,t=r()*6;B.plain.rod(x,y-0.16,z,x,y,z,0.005,0x4f7f3d);if(!K.hi){B.plain.blob(x,y,z,0.055,0.045,0.055,c);return}for(k=0;k<n;k++){var a=t+k/n*6.283;B.plain.blob(x+Math.cos(a)*s,y,z+Math.sin(a)*s,s*0.95,s*0.32,s*0.95,shade(c,0.9+0.2*r()))}B.plain.blob(x,y+0.012,z,s*0.55,s*0.4,s*0.55,0xf0c94a)}
function planter(B,b,r){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,h=y1-gy,n=Math.max(2,Math.round(h/0.17)),k,j,mz=(z0+z1)/2;
  B.plain.box(x0+0.06,y0,z0+0.06,x1-0.06,y1-0.05,z1-0.06,0x4a3524,L.soil,0);
  for(k=0;k<n;k++){var a=k?gy+k*h/n+0.006:y0,e=gy+(k+1)*h/n-0.004,q=shade(c,0.9+0.2*r());B.wood.box(x0,a,z0,x1,e,z0+0.05,q,L.timber);B.wood.box(x0,a,z1-0.05,x1,e,z1,q,L.timber);B.wood.box(x0,a,z0+0.05,x0+0.05,e,z1-0.05,q,L.timber);B.wood.box(x1-0.05,a,z0+0.05,x1,e,z1-0.05,q,L.timber)}
  [[x0-0.02,z0-0.02],[x1-0.07,z0-0.02],[x0-0.02,z1-0.07],[x1-0.07,z1-0.07]].forEach(function(p){B.wood.box(p[0],y0,p[1],p[0]+0.09,y1+0.025,p[1]+0.09,shade(c,0.78),L.timber)});
  var fl=[0xd94f4f,0xf0c94a,0xf2efe6,0xb85fc4,0xe58a3a],m=Math.round((x1-x0)*2.4);for(k=0;k<m;k++){var px=x0+0.22+k*(x1-x0-0.44)/Math.max(1,m-1),pz=mz+(k%2?0.12:-0.12)*(z1-z0)/0.9;if(B.leaf)B.leaf.clump(px,y1+0.12,pz,0.19,0.17,0.19,K.hi?22:9,K.hi?0.2:0.3,GREENS,k%3?1:2,r);else B.plain.blob(px,y1+0.12,pz,0.18,0.18,0.18,0x4f7f3d,0,L.grass);for(j=0;j<(K.hi?4:1);j++)flower(B,px+(r()-0.5)*0.26,y1+0.27+r()*0.09,pz+(r()-0.5)*0.24,fl[(k+(r()*2|0))%5],r)}}
function tableSet(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,n=7,k,mz=(z0+z1)/2;for(k=0;k<n;k++)B.wood.box(x0,y1-0.035,z0+k*(z1-z0)/n+0.006,x1,y1,z0+(k+1)*(z1-z0)/n-0.006,shade(c,0.92+0.16*((k*3)%7)/7),L.timber);
  B.wood.box(x0+0.1,y1-0.11,z0+0.1,x1-0.1,y1-0.035,z0+0.13,shade(c,0.85),L.timber);B.wood.box(x0+0.1,y1-0.11,z1-0.13,x1-0.1,y1-0.035,z1-0.1,shade(c,0.85),L.timber);[[x0+0.09,z0+0.09],[x1-0.15,z0+0.09],[x0+0.09,z1-0.15],[x1-0.15,z1-0.15]].forEach(function(q){B.wood.box(q[0],y0,q[1],q[0]+0.06,y1-0.035,q[1]+0.06,shade(c,0.8),L.timber)});
  // two chairs, one pushed back
  function chair(px,pz,f){function P(u,v){var a=Math.cos(f),s=Math.sin(f);return[px+u*a-v*s,pz+u*s+v*a]}var q;
    for(k=0;k<4;k++){q=P(-0.2+k*0.11+0.045,0);B.wood.put(new THREE.BoxGeometry(0.095,0.022,0.4),q[0],gy+0.44,q[1],shade(c,0.96),L.timber,0,-f,0)}
    [[-0.18,-0.17,0.43],[-0.18,0.17,0.43],[0.2,-0.17,0.92],[0.2,0.17,0.92]].forEach(function(w){q=P(w[0],w[1]);B.wood.rod(q[0],y0+0.55,q[1],q[0]+(w[2]>0.5?0.05*Math.cos(f):0),gy+w[2],q[1]+(w[2]>0.5?0.05*Math.sin(f):0),0.018,shade(c,0.8),L.timber)});
    for(k=0;k<3;k++){q=P(0.225+k*0.006,0);B.wood.put(new THREE.BoxGeometry(0.018,0.075,0.38),q[0],gy+0.6+k*0.125,q[1],shade(c,0.96),L.timber,0,-f,0)}}
  chair(x0-0.3,mz,PI);chair((x0+x1)/2+0.2,z1+0.34,PI/2-0.25)}
function wheelie(B,x0,z0,x1,z1,y0,y1,c,zs){var gy=y0+0.6,mx=(x0+x1)/2,w=x1-x0,h=y1-gy,front=zs>0?z1:z0;
  B.plain.taper(x0+0.02,gy+0.06,z0+0.04,x1-0.02,y1-0.05,z1-0.03,0.8,c,L.paint,0.022);
  B.plain.box(x0,y1-0.10,z0+0.02,x1,y1-0.05,z1-0.01,shade(c,0.86));                                                 // the rim
  B.plain.box(x0+0.005,y1-0.045,z0+0.015,x1-0.005,y1-0.005,z1,shade(c,1.08));if(K.hi)B.plain.box(x0+0.05,y1-0.01,z0+0.06,x1-0.05,y1+0.015,z1-0.05,shade(c,1.08));   // the lid, raised in the middle
  var bz=zs>0?z0:z1,bs=zs>0?-1:1;B.plain.rod(x0+0.05,y1-0.07,bz+bs*0.04,x1-0.05,y1-0.07,bz+bs*0.04,0.014,shade(c,0.7));[x0+0.05,x1-0.05].forEach(function(p){B.plain.rod(p,y1-0.07,bz,p,y1-0.07,bz+bs*0.045,0.014,shade(c,0.7))});
  if(K.hi)[-0.13,0,0.13].forEach(function(u){B.plain.box(mx+u*w-0.012,gy+0.2,Math.min(front-zs*0.075,front-zs*0.02),mx+u*w+0.012,y1-0.18,Math.max(front-zs*0.075,front-zs*0.02),shade(c,0.92),null,0)});
  [x0+0.035,x1-0.035].forEach(function(p){B.plain.disc(p,gy+0.1,bz+(zs>0?0.13:-0.13),0.1,0.055,RUBBER);B.plain.disc(p,gy+0.1,bz+(zs>0?0.13:-0.13),0.045,0.062,0x6d7478)});B.plain.box(x0+0.06,gy,front-zs*0.1-0.04,x1-0.06,gy+0.07,front-zs*0.1+0.04,shade(c,0.7))}
function bins(B,b,cz){var w=b.x1-b.x0,d=b.z1-b.z0,X=w>=d,len=X?w:d,n=Math.max(1,Math.round(len/0.55)),k,gy=b.y0+0.6,h=b.y1-gy,s=len/n,z=(b.z0+b.z1)/2<cz?1:-1;
  for(k=0;k<n;k++){var x0=X?b.x0+k*s+0.015:b.x0,x1=X?b.x0+(k+1)*s-0.015:b.x1,z0=X?b.z0:b.z0+k*s+0.015,z1=X?b.z1:b.z0+(k+1)*s-0.015,c=k%2?mix(b.col,0x5a5f63,0.75):b.col;
    if(h>0.7)wheelie(B,x0,z0,x1,z1,b.y0,b.y1,c,z);
    else{B.plain.taper(x0+0.01,b.y0+0.55,z0+0.03,x1-0.01,b.y1-0.04,z1-0.03,0.86,c,L.paint,0.02);B.plain.box(x0,b.y1-0.075,z0+0.02,x1,b.y1-0.035,z1-0.02,shade(c,0.82));B.plain.box(x0+0.005,b.y1-0.035,z0+0.025,x1-0.005,b.y1,z1-0.025,shade(c,1.12));B.plain.box((x0+x1)/2-0.07,b.y1-0.09,z>0?z1-0.03:z0-0.005,(x0+x1)/2+0.07,b.y1-0.06,z>0?z1+0.005:z0+0.03,IRON)}}}
function butt(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,mx=(x0+x1)/2,mz=(z0+z1)/2,gy=b.y0+0.6,h=b.y1-gy,c=b.col,k,R=Math.min(x1-x0,z1-z0)*0.44,p=[[0,0.12],[R*0.80,0.12],[R*0.84,0.16]];
  B.plain.box(mx-R,b.y0,mz-R*0.9,mx-R*0.15,gy+0.12,mz+R*0.9,CONC,L.render);B.plain.box(mx+R*0.15,b.y0,mz-R*0.9,mx+R,gy+0.12,mz+R*0.9,CONC,L.render);
  for(k=0;k<6;k++){var u=0.16+k*(h-0.22)/6,v=0.16+(k+1)*(h-0.22)/6,ra=R*(0.86+0.14*Math.sin((k+0.5)/6*PI));p.push([ra,u+0.03],[ra,v-0.03],[ra+0.014,v-0.015],[ra+0.014,v]);}p.push([R*0.86,h-0.05],[R*0.88,h-0.02]);B.plain.turn(p,mx,gy,mz,c);
  B.plain.turn([[R*0.92,h-0.05],[R*0.94,h-0.02],[R*0.94,h],[R*0.6,h+0.03],[0.05,h+0.04],[0,h+0.04]],mx,gy,mz,shade(c,0.7));B.plain.cyl(mx,gy+h+0.03,mz,0.035,0.03,shade(c,0.6));
  B.plain.rod(mx,gy+0.3,mz+R*0.82,mx,gy+0.3,mz+R+0.1,0.018,0xcaa64a,L.metal);B.plain.rod(mx,gy+0.3,mz+R+0.09,mx,gy+0.22,mz+R+0.1,0.016,0xcaa64a,L.metal);B.plain.box(mx-0.04,gy+0.33,mz+R+0.05,mx+0.04,gy+0.345,mz+R+0.07,0xc8362b);
  B.plain.pipe([[mx-R*0.6,gy+h+0.55,mz-R*1.05],[mx-R*0.6,gy+h+0.28,mz-R*1.0],[mx-R*0.5,gy+h+0.12,mz-R*0.6],[mx-R*0.5,gy+h-0.02,mz-R*0.55]],0.035,IRON)}
function crate(B,b,r){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,h=y1-gy,n=Math.max(2,Math.round(h/0.16)),k,dk=shade(c,0.74);
  B.wood.box(x0+0.05,y0,z0+0.05,x1-0.05,y1-0.05,z1-0.05,shade(c,0.42),L.timber,0);
  for(k=0;k<n;k++){var a=gy+0.02+k*(h-0.04)/n+0.009,e=gy+0.02+(k+1)*(h-0.04)/n-0.009,q=shade(c,0.88+0.26*r());B.wood.box(x0+0.02,a,z0+0.022,x1-0.02,e,z0+0.05,q,L.timber);B.wood.box(x0+0.02,a,z1-0.05,x1-0.02,e,z1-0.022,q,L.timber);B.wood.box(x0+0.022,a,z0+0.05,x0+0.05,e,z1-0.05,q,L.timber);B.wood.box(x1-0.05,a,z0+0.05,x1-0.022,e,z1-0.05,q,L.timber)}
  var m=Math.max(3,Math.round((z1-z0)/0.17));for(k=0;k<m;k++)B.wood.box(x0+0.01,y1-0.05,z0+k*(z1-z0)/m+0.008,x1-0.01,y1-0.022,z0+(k+1)*(z1-z0)/m-0.008,shade(c,0.9+0.24*r()),L.timber);
  [[x0,z0],[x1-0.075,z0],[x0,z1-0.075],[x1-0.075,z1-0.075]].forEach(function(q){B.wood.box(q[0],y0,q[1],q[0]+0.075,y1-0.02,q[1]+0.075,dk,L.timber)});[gy+0.06,y1-0.15].forEach(function(y){B.wood.box(x0+0.075,y,z0,x1-0.075,y+0.085,z0+0.022,dk,L.timber);B.wood.box(x0+0.075,y,z1-0.022,x1-0.075,y+0.085,z1,dk,L.timber);B.wood.box(x0,y,z0+0.075,x0+0.022,y+0.085,z1-0.075,dk,L.timber);B.wood.box(x1-0.022,y,z0+0.075,x1,y+0.085,z1-0.075,dk,L.timber)});
  if(K.hi)[[x0+0.037,z0-0.002],[x1-0.037,z0-0.002],[x0+0.037,z1+0.002],[x1-0.037,z1+0.002]].forEach(function(q){[gy+0.1,y1-0.11].forEach(function(y){B.plain.box(q[0]-0.009,y-0.009,q[1]-0.003,q[0]+0.009,y+0.009,q[1]+0.003,0x6d7478,L.metal,0)})})}
// a workbench: thick top, vice, toolbox, paint tins
function bench(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,k,zt=y1;for(k=0;k<4;k++)B.wood.box(x0,y1-0.075,z0+k*(z1-z0)/4+0.004,x1,y1,z0+(k+1)*(z1-z0)/4-0.004,shade(c,0.94+0.12*((k*3)%4)/4),L.timber);
  B.wood.box(x0+0.06,y1-0.2,z1-0.1,x1-0.06,y1-0.075,z1-0.06,shade(c,0.82),L.timber);for(k=0;k<4;k++)B.wood.box(x0+0.06,gy+0.2,z0+0.05+k*(z1-z0-0.1)/4+0.005,x1-0.06,gy+0.235,z0+0.05+(k+1)*(z1-z0-0.1)/4-0.005,shade(c,0.85),L.timber);
  [[x0+0.05,z0+0.05],[x1-0.14,z0+0.05],[x0+0.05,z1-0.14],[x1-0.14,z1-0.14]].forEach(function(q){B.wood.box(q[0],y0,q[1],q[0]+0.09,y1-0.075,q[1]+0.09,shade(c,0.75),L.timber)});
  // toolbox
  var tx=x0+0.3,tz=z0+0.28;B.plain.taper(tx,zt,tz,tx+0.52,zt+0.17,tz+0.26,0.94,0xe07a1c,L.paint,0.012);B.plain.box(tx-0.008,zt+0.165,tz-0.008,tx+0.528,zt+0.215,tz+0.268,0xc7651a);B.plain.pipe([[tx+0.13,zt+0.21,tz+0.13],[tx+0.14,zt+0.265,tz+0.13],[tx+0.38,zt+0.265,tz+0.13],[tx+0.39,zt+0.21,tz+0.13]],0.011,IRON);[tx+0.1,tx+0.38].forEach(function(p){B.plain.box(p,zt+0.12,tz+0.255,p+0.05,zt+0.19,tz+0.275,STEEL,L.metal)});
  // a vice at the front edge
  var vx=x1-0.62,vz=z1-0.12;B.plain.box(vx-0.07,zt,vz-0.16,vx+0.07,zt+0.05,vz+0.06,0x3f6f8a);B.plain.box(vx-0.075,zt+0.05,vz-0.06,vx+0.075,zt+0.16,vz-0.02,0x3f6f8a);B.plain.box(vx-0.075,zt+0.05,vz+0.04,vx+0.075,zt+0.16,vz+0.08,0x3f6f8a);B.plain.box(vx-0.07,zt+0.12,vz-0.02,vx+0.07,zt+0.155,vz-0.01,STEEL,L.metal);B.plain.rod(vx,zt+0.08,vz-0.04,vx,zt+0.08,vz+0.17,0.016,STEEL,L.metal);B.plain.rod(vx-0.08,zt+0.08,vz+0.16,vx+0.08,zt+0.08,vz+0.16,0.007,STEEL,L.metal);
  // tins and a spray can
  [[x1-0.24,z0+0.26,0.085,0.19,0x9aa3a8,0xc8362b],[x1-0.44,z0+0.24,0.07,0.15,0x9aa3a8,0x3f7fa8]].forEach(function(q){B.plain.turn([[0,0],[q[2],0],[q[2]+0.004,0.008],[q[2],0.016],[q[2],q[3]-0.014],[q[2]+0.004,q[3]-0.006],[q[2],q[3]],[q[2]-0.012,q[3]-0.008],[0,q[3]-0.008]],q[0],zt,q[1],q[4],L.metal);B.plain.cyl(q[0],zt+0.03,q[1],q[2]+0.002,q[3]-0.06,q[5])});
  B.plain.turn([[0,0],[0.032,0],[0.034,0.14],[0.026,0.165],[0.012,0.17],[0.012,0.2],[0,0.2]],x0+1.0,zt,z0+0.3,0x3f7fa8);
  // tools hung on the wall behind
  var wz=z0+0.02,wy=zt+0.56;B.wood.box(x0+0.1,zt+0.06,wz-0.02,x1-0.1,zt+0.82,wz+0.015,0x8f6b42,L.timber);[0,1,2,3,4].forEach(function(i){var hx=x0+0.32+i*0.42;B.plain.rod(hx,wy+0.15,wz,hx,wy+0.17,wz+0.07,0.006,STEEL,L.metal);
    if(i===0){B.wood.rod(hx,wy-0.3,wz+0.05,hx,wy+0.12,wz+0.05,0.014,0xa8804e,L.timber);B.plain.box(hx-0.09,wy+0.06,wz+0.03,hx+0.07,wy+0.12,wz+0.075,STEEL,L.metal)}
    else if(i===1){B.plain.box(hx-0.02,wy-0.32,wz+0.04,hx+0.02,wy+0.05,wz+0.055,STEEL,L.metal);B.plain.turn([[0.028,0],[0.045,0.004],[0.045,0.016],[0.028,0.02]],hx,wy+0.09,wz+0.055,STEEL,L.metal,12,PI/2)}
    else if(i===2){B.plain.box(hx-0.16,wy-0.05,wz+0.045,hx+0.16,wy+0.05,wz+0.05,STEEL,L.metal);B.wood.box(hx+0.14,wy-0.07,wz+0.03,hx+0.26,wy+0.08,wz+0.06,0x8a5a34,L.timber)}
    else if(i===3){B.plain.rod(hx,wy-0.05,wz+0.05,hx,wy+0.13,wz+0.05,0.018,0xc8362b);B.plain.rod(hx,wy-0.24,wz+0.05,hx,wy-0.05,wz+0.05,0.006,STEEL,L.metal)}
    else{B.plain.put(new THREE.TorusGeometry(0.13,0.016,6,K.hi?20:10),hx,wy-0.02,wz+0.05,0xe0701c);B.plain.put(new THREE.TorusGeometry(0.118,0.016,6,K.hi?20:10),hx,wy-0.02,wz+0.075,0xe0701c)}})}
function rail(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,gy=y0+0.6,X=x1-x0>z1-z0,len=X?x1-x0:z1-z0,mx=(x0+x1)/2,mz=(z0+z1)/2,n=Math.max(1,Math.round(len/1.5)),k;function P(a){return X?[x0+a,mz]:[mx,z0+a]}var a=P(0),e=P(len);
  B.plain.rod(a[0],y1-0.03,a[1],e[0],y1-0.03,e[1],0.026,c,L.metal,true);B.plain.rod(a[0],gy+0.52,a[1],e[0],gy+0.52,e[1],0.022,c,L.metal,true);for(k=0;k<=n;k++){var p=P(Math.min(len-0.04,Math.max(0.04,k*len/n)));B.plain.rod(p[0],y0+0.4,p[1],p[0],y1-0.03,p[1],0.026,c,L.metal,true);if(K.hi){B.plain.cyl(p[0],y1-0.075,p[1],0.037,0.09,shade(c,0.85),false,L.metal);B.plain.cyl(p[0],gy+0.475,p[1],0.036,0.09,shade(c,0.85),false,L.metal);B.plain.cyl(p[0],gy-0.01,p[1],0.075,0.03,shade(c,0.8),false,L.metal)}}}
function barrier(B,b){var x0=b.x0,x1=b.x1,mz=(b.z0+b.z1)/2,gy=b.y0+0.6,k,n=Math.max(1,Math.round((x1-x0)/2.25)),w=(x1-x0)/n;
  for(k=0;k<n;k++){var a=x0+k*w+0.05,e=x0+(k+1)*w-0.05,m=6,j;[[gy+0.76,gy+0.98],[gy+0.42,gy+0.6]].forEach(function(q){B.plain.box(a,q[0],mz-0.018,e,q[1],mz+0.018,0xf1eee6);for(j=0;j<m;j++){if(j%2)continue;var u=a+(e-a)*j/m,v=a+(e-a)*(j+1)/m,sl=0.12;[1,-1].forEach(function(s){B.plain.face([u,q[0]+0.012,mz+s*0.0195],[v-sl,q[0]+0.012,mz+s*0.0195],[v,q[1]-0.012,mz+s*0.0195],[u+sl,q[1]-0.012,mz+s*0.0195],0,0,s,0xd8362b)})}});
    [a+0.16,e-0.16].forEach(function(p){B.plain.box(p-0.03,gy+0.05,mz-0.03,p+0.03,gy+1.04,mz+0.03,0xe8e4da);B.plain.box(p-0.11,gy,mz-0.36,p+0.11,gy+0.09,mz+0.36,RUBBER)});
    var q=a+0.16;B.plain.box(q-0.075,gy+1.04,mz-0.04,q+0.075,gy+1.12,mz+0.04,0x3a3f43);B.plain.turn([[0.075,0],[0.075,0.012],[0.068,0.012],[0.068,0.1],[0.05,0.135],[0,0.14]],q,gy+1.12,mz,0xf0921c)}}
// a lorry-sized deck over a road, or a cellar's ceiling: poured concrete, or boards on joists
function slab(B,b,wood){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,k,w=b.well;
  if(w){var h=b.y1+2.3,bc=0x857b6e;[[x0,z0,w[0],z1],[w[2],z0,x1,z1],[w[0],w[3],w[2],z1]].forEach(function(q){slab(B,{x0:q[0],z0:q[1],x1:q[2],z1:q[3],y0:b.y0,y1:b.y1,col:b.col},true)});   // round the stairs, a shaft up to the street door
    B.brick.box(w[0]-0.3,b.y0,w[1]-0.3,w[0],h,w[3]+0.3,bc);B.brick.box(w[2],b.y0,w[1]-0.3,w[2]+0.3,h,w[3]+0.3,bc);B.brick.box(w[0],b.y0,w[3],w[2],h,w[3]+0.3,bc);B.brick.box(w[0],b.y0-0.4,w[1]-0.3,w[2],h,w[1],bc);slab(B,{x0:w[0]-0.3,x1:w[2]+0.3,z0:w[1]-0.3,z1:w[3]+0.3,y0:h,y1:h+0.2,col:b.col},true);
    var m=(w[0]+w[2])/2,f=1.5,z=w[1];B.wood.box(m-0.55,f,z,m+0.55,f+2.1,z+0.05,0x4a5a50);[[m-0.66,f,m-0.55,f+2.2],[m+0.55,f,m+0.66,f+2.2],[m-0.66,f+2.1,m+0.66,f+2.2]].forEach(function(q){B.wood.box(q[0],q[1],z,q[2],q[3],z+0.09,0x3a3026,L.timber)});for(k=0;k<3;k++)B.plain.box(m-0.55,f+0.3+k*0.7,z+0.05,m+0.3,f+0.36+k*0.7,z+0.065,IRON,L.metal);B.plain.box(m+0.36,f+0.95,z+0.05,m+0.46,f+1.1,z+0.09,IRON,L.metal);
    if(B.win){B.win.glass(m-0.45,f+2.35,z+0.02,1,0,0.9,0.45,0.4,1,1);B.wood.box(m-0.5,f+2.3,z,m+0.5,f+2.35,z+0.07,0x3a3026,L.timber);B.wood.box(m-0.5,f+2.8,z,m+0.5,f+2.85,z+0.07,0x3a3026,L.timber);B.wood.box(m-0.02,f+2.35,z,m+0.02,f+2.8,z+0.05,0x3a3026,L.timber)}return}
  if(!wood){B.plain.box(x0,b.y0,z0,x1,b.y1,z1,b.col,L.render,0);return}
  B.wood.box(x0,b.y0,z0,x1,b.y1,z1,b.col,L.board,0);for(k=x0+0.6;k<x1-0.3;k+=0.62)B.wood.box(k,b.y0-0.17,z0+0.3,k+0.07,b.y0,z1-0.3,shade(b.col,0.9),L.timber);B.plain.box((x0+x1)/2-0.09,b.y0-0.3,z0+0.3,(x0+x1)/2+0.09,b.y0-0.17,z1-0.3,0x4a4038,L.metal)}
function boiler(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,mx=(x0+x1)/2,mz=(z0+z1)/2,gy=b.y0+0.6,h=b.y1-gy,c=b.col,R=Math.min(x1-x0,z1-z0)*0.46,k;
  B.plain.turn([[0,0.02],[R*0.7,0.02],[R*0.7,0.12],[R,0.12],[R,0.2],[R+0.012,0.21],[R+0.012,0.26],[R,0.27],[R,h*0.62],[R+0.012,h*0.62+0.01],[R+0.012,h*0.62+0.06],[R,h*0.62+0.07],[R,h-0.16],[R*0.86,h-0.05],[R*0.5,h+0.01],[0,h+0.02]],mx,gy,mz,c,L.metal,K.hi?28:14);
  if(K.hi)for(k=0;k<22;k++){var a=k/22*6.283;[0.235,h*0.62+0.035].forEach(function(y){B.plain.blob(mx+Math.cos(a)*(R+0.012),gy+y,mz+Math.sin(a)*(R+0.012),0.011,0.011,0.011,shade(c,0.9),0,L.metal)})}
  B.plain.pipe([[mx,gy+h-0.05,mz],[mx,gy+h+0.45,mz],[mx-0.05,gy+h+0.62,mz-0.12],[mx-0.05,gy+h+0.68,z0-0.3]],0.065,0x8b9499,L.metal,12);
  B.plain.box(mx-0.2,gy+0.32,z1-0.06,mx+0.2,gy+0.66,z1+0.03,0x3a4045,L.metal);B.plain.box(mx-0.15,gy+0.36,z1+0.03,mx+0.15,gy+0.62,z1+0.045,0x2b2f33,L.metal);B.plain.box(mx+0.1,gy+0.47,z1+0.04,mx+0.18,gy+0.5,z1+0.07,STEEL,L.metal);
  B.plain.turn([[0,0],[0.075,0],[0.075,0.03],[0.062,0.034],[0.06,0.03],[0,0.03]],mx-0.16,gy+1.05,z1-0.07,0xd8c27a,L.metal,16,PI/2);B.plain.turn([[0.058,0],[0.058,0.003],[0,0.003]],mx-0.16,gy+1.05,z1-0.04,0xf4f1e6,null,16,PI/2);B.plain.box(mx-0.164,gy+1.05,z1-0.037,mx-0.156,gy+1.095,z1-0.034,0xc8362b,null,0);B.plain.box(mx+0.03,gy+0.95,z1-0.06,mx+0.23,gy+1.12,z1+0.0,0xe0b21c)}
// the crew's van, and any other car: a body from carkit.js
function carInto(B,spec,x,y,z,ry,deck){if(!window.MK||!MK.car)return false;var c=MK.car(Object.assign({detail:K.hi?2:0},spec));B.plain.put(c.geo,x,y,z,null,L.paint,0,ry,0);B.plain.put(c.tail,x,y,z,null,L.paint,0,ry,0);
  var w0=c.wheels[0],wg=MK.wheel({r:w0.r,w:w0.w,detail:K.hi?1:0,style:spec.wheel||'steel'}),ca=Math.cos(ry),sa=Math.sin(ry);c.wheels.forEach(function(w){B.plain.put(wg,x+w.x*ca+w.z*sa,y+w.y,z-w.x*sa+w.z*ca,null,L.paint,0,ry+(w.x>0?0:PI),0)});if(deck)deck(c,ca,sa);return true}
function van(B,b){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,gy=b.y0+0.6,mx=(x0+x1)/2,mz=(z0+z1)/2,W=Math.min(2.06,x1-x0-0.1),k,top=gy+2.12;
  if(!carInto(B,{kind:'van',L:z1-z0-0.04,W:W,H:2.12,paint:'#e9e4d6',flash:{c:'#e07a1c',q:[0.46,0.60]},trim:'#23272b'},mx,gy,mz,PI)){B.plain.box(x0+0.1,gy+0.4,z0,x1-0.1,gy+2.1,z1,b.col);return}
  // a roof rack with a ladder, two lengths of pipe and an orange lamp
  [z0+1.75,z0+2.85,z1-0.4].forEach(function(z){B.plain.box(mx-W*0.42,top+0.03,z-0.02,mx+W*0.42,top+0.065,z+0.02,IRON,L.metal);[-1,1].forEach(function(s){B.plain.box(mx+s*W*0.41-0.02,top-0.06,z-0.03,mx+s*W*0.41+0.02,top+0.05,z+0.03,IRON,L.metal)})});
  [-0.62,-0.22].forEach(function(u){B.plain.box(mx+u-0.022,top+0.075,z0+1.45,mx+u+0.022,top+0.145,z1-0.05,0xc9ced2,L.metal)});for(k=0;k<10;k++)B.plain.rod(mx-0.62,top+0.11,z0+1.6+k*0.29,mx-0.22,top+0.11,z0+1.6+k*0.29,0.015,0xc9ced2,L.metal);
  [0.3,0.46].forEach(function(u,i){B.plain.rod(mx+u,top+0.13,z0+1.5+i*0.2,mx+u,top+0.13,z1-0.1,0.055,i?0x8a8f93:0xd8702a,null,true)});B.plain.turn([[0.08,0],[0.08,0.03],[0.065,0.03],[0.065,0.11],[0.045,0.14],[0,0.145]],mx,top-0.02,z0+1.25,0xf0921c)}

function thing(B,b,seed,cx,cz){var x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y0=b.y0,y1=b.y1,c=b.col,kd=b.kind,gy=y0+0.6,mx=(x0+x1)/2,mz=(z0+z1)/2,r=rnd(seed+11);
  if(kd==='house')house(B,b,false,seed);else if(kd==='houseN')house(B,b,true,seed);
  else if(kd==='fence')fence(B,b);else if(kd==='hedge')hedge(B,b);else if(kd==='shed')shed(B,b,cx,cz);else if(kd==='wall')brickWall(B,b);
  else if(kd==='tree')KIT.tree(B.wood,B.leaf,mx,gy,mz,(y1-gy)*0.92,1.5,c,[0xc98f2e,0xd0a03a,0x9a9a3a,0xb8702a,0x8a9a3f],r);
  else if(kd==='planter')planter(B,b,r);else if(kd==='table')tableSet(B,b);else if(kd==='bench')bench(B,b);else if(kd==='bin')bins(B,b,cz);else if(kd==='butt')butt(B,b);else if(kd==='crate')crate(B,b,r);
  else if(kd==='rail')rail(B,b);else if(kd==='barrier')barrier(B,b);else if(kd==='van')van(B,b);else if(kd==='boiler')boiler(B,b);else if(kd==='deck')slab(B,b,false);else if(kd==='ceil')slab(B,b,true);
  else if(KINDS[kd])KINDS[kd](B,b,EWThings.H,r,seed,cx,cz);   // a story's own kind of block (EWLook.kind)
  else B.plain.box(x0,y0,z0,x1,y1,z1,c)}
function deco(B,w,d){var gy=w.groundAt(d.x,d.z),s=d.s,r=rnd(Math.floor(d.x*31+d.z*17)+5),k;
  if(d.kind==='bush'){for(k=0;k<3;k++){var px=d.x+(r()-0.5)*0.6*s,pz=d.z+(r()-0.5)*0.6*s,ry=(0.42+r()*0.2)*s;B.leaf.clump(px,gy+ry*0.85,pz,(0.45+r()*0.18)*s,ry,(0.45+r()*0.18)*s,K.hi?44:16,K.hi?0.32:0.48,GREENS,k===2?2:1,r)}if(K.hi)for(k=0;k<5;k++){var a=r()*6.283,q=(0.5+r()*0.25)*s;flower(B,d.x+Math.cos(a)*q,gy+0.25+r()*0.5*s,d.z+Math.sin(a)*q,r()<0.5?0xf2efe6:0xd98ab8,r)}
    for(k=0;k<(K.hi?6:2);k++)B.leaf.card(d.x+(r()-0.5)*1.3*s,gy-0.02,d.z+(r()-0.5)*1.3*s,0,1,0,0.3+r()*0.12,shade(0x5f8a3f,0.9+r()*0.4),3,r,true)}
  else if(d.kind==='pegs'){var x,px2=null,py=0;for(x=d.x;x<=d.x1+0.01;x+=1.4){var g=w.groundAt(x,d.z);B.wood.box(x-0.022,g-0.05,d.z-0.022,x+0.022,g+0.6,d.z+0.022,0xc9a36a,L.timber);B.plain.box(x-0.026,g+0.5,d.z-0.026,x+0.026,g+0.62,d.z+0.026,0xff6a10);
      if(px2!==null)B.plain.rod(px2,py,d.z,x,g+0.56,d.z,0.006,0xff8a2a);px2=x;py=g+0.56}}   // survey pegs with a string between them: where to dig
  else if(d.kind==='pot'){B.plain.turn([[0,0],[0.13*s,0],[0.14*s,0.02],[0.19*s,0.29*s],[0.215*s,0.295*s],[0.215*s,0.36*s],[0.19*s,0.36*s],[0.18*s,0.31*s],[0,0.31*s]],d.x,gy,d.z,0xb0603c,L.render);B.plain.cyl(d.x,gy+0.28*s,d.z,0.175*s,0.04,0x4a3524,true,L.soil);B.leaf.clump(d.x,gy+0.5*s,d.z,0.2*s,0.18*s,0.2*s,K.hi?26:10,K.hi?0.2:0.3,GREENS,2,r);for(k=0;k<(K.hi?7:3);k++)flower(B,d.x+(r()-0.5)*0.32*s,gy+(0.6+r()*0.14)*s,d.z+(r()-0.5)*0.32*s,k%3?0xd94f4f:0xf0a0a8,r)}}

// ---------------------------------------------------------------- what you put down, and what the water runs into
// a filled sandbag about 60 cm long, slumped, with its ends pinched flat
var BAG={};
function bagGeo(){var k=K.hi?1:0;if(BAG[k])return BAG[k];function p(v,e){return (v<0?-1:1)*Math.pow(Math.abs(v),e)}
  return BAG[k]=MK.blob(k?22:10,k?13:6,function(d){var x=p(d[0],0.72)*0.31,z=p(d[2],0.62)*0.2,y=p(d[1],0.8)*0.088,e=Math.max(0,(Math.abs(x)-0.2)/0.11);y*=1-0.68*e*e;z*=1+0.10*e-0.05*Math.cos(x*22);y+=0.007*Math.sin(x*31+z*17)+0.005*Math.sin(z*43-x*13);if(y<0)y*=0.8;return[x,y,z]})}
function bag(B,x,y,z,ry,col,s){s=s||1;B.put(bagGeo(),x,y,z,col,L.cloth,0,ry,0,s);if(K.hi){var ca=Math.cos(ry),sa=Math.sin(ry);[1,-1].forEach(function(t){var ex=x+ca*0.285*t*s,ez=z-sa*0.285*t*s;B.rod(ex-sa*0.15*s,y+0.012*s,ez-ca*0.15*s,ex+sa*0.15*s,y+0.012*s,ez+ca*0.15*s,0.0045*s,shade(col,0.6),L.cloth)})}}
// a submersible pump standing at (x, y, z), 46 cm to the top of its handle; s scales it (in the hand it is smaller)
function pump(B,x,y,z,s){s=s||1;var k,or=0xe0701c,dk=0x2a3034;function T(p,yy,c,l){B.turn(p.map(function(q){return[q[0]*s,q[1]*s]}),x,y+yy*s,z,c,l,K.hi?26:12)}
  T([[0,0.02],[0.135,0.02],[0.15,0.03],[0.15,0.05],[0.118,0.055],[0.118,0.115],[0.15,0.12],[0.15,0.14],[0.125,0.15],[0,0.15]],0,dk);if(K.hi)for(k=0;k<18;k++){var a=k/18*6.283;B.box(x+Math.cos(a)*0.136*s-0.006*s,y+0.05*s,z+Math.sin(a)*0.136*s-0.006*s,x+Math.cos(a)*0.136*s+0.006*s,y+0.12*s,z+Math.sin(a)*0.136*s+0.006*s,0x4a5258,L.metal,0)}
  T([[0.122,0.14],[0.128,0.15],[0.128,0.17],[0.118,0.178],[0.118,0.205],[0.128,0.212],[0.128,0.232],[0.118,0.24],[0.118,0.268],[0.128,0.275],[0.128,0.292],[0.112,0.31],[0.07,0.322],[0,0.324]],0,or);
  T([[0,0.32],[0.055,0.32],[0.055,0.345],[0.04,0.352],[0,0.352]],0,dk);
  B.pipe([[x-0.1*s,y+0.27*s,z],[x-0.105*s,y+0.40*s,z],[x-0.075*s,y+0.445*s,z],[x+0.075*s,y+0.445*s,z],[x+0.105*s,y+0.40*s,z],[x+0.1*s,y+0.27*s,z]],0.012*s,dk,L.metal,8);B.rod(x-0.055*s,y+0.445*s,z,x+0.055*s,y+0.445*s,z,0.019*s,0x17191b);
  // the outlet: an elbow and a coupling
  B.pipe([[x,y+0.225*s,z+0.1*s],[x,y+0.225*s,z+0.165*s],[x,y+0.25*s,z+0.19*s],[x,y+0.31*s,z+0.19*s]],0.033*s,0x8b9499,L.metal,12);B.cyl(x,y+0.285*s,z+0.19*s,0.044*s,0.035*s,0xb8bfc4,false,L.metal);B.box(x-0.05*s,y+0.215*s,z-0.128*s,x+0.05*s,y+0.265*s,z-0.12*s,0xf1eee6);B.box(x-0.04*s,y+0.235*s,z-0.131*s,x+0.04*s,y+0.246*s,z-0.12*s,0x1d2a33,null,0)}
// a small generator in its tube frame, 66 x 60 x 46 cm
function generator(B,x,y,z,s){s=s||1;var dk=0x2b3134,ye=0xe0b21c,k;function bx(a,b,c,d,e,f,col,l,cut){B.box(x+a*s,y+b*s,z+c*s,x+d*s,y+e*s,z+f*s,col,l,cut)}
  [-0.23,0.23].forEach(function(w){B.pipe([[-0.33,0.05],[-0.33,0.53],[-0.29,0.585],[0.29,0.585],[0.33,0.53],[0.33,0.09],[0.29,0.045],[-0.29,0.045],[-0.33,0.09]].map(function(q){return[x+q[0]*s,y+q[1]*s,z+w*s]}),0.0165*s,dk,L.metal,8)});
  [[-0.31,0.075],[0.31,0.075],[-0.27,0.585],[0.27,0.585]].forEach(function(q){B.rod(x+q[0]*s,y+q[1]*s,z-0.23*s,x+q[0]*s,y+q[1]*s,z+0.23*s,0.015*s,dk,L.metal,true)});[[-0.27,-0.2],[0.21,-0.2],[-0.27,0.14],[0.21,0.14]].forEach(function(q){bx(q[0],0,q[1],q[0]+0.06,0.045,q[1]+0.06,0x17191b)});
  bx(-0.26,0.40,-0.18,0.26,0.555,0.18,ye,L.paint,0.03);B.turn([[0,0],[0.045*s,0],[0.045*s,0.012*s],[0.036*s,0.026*s],[0,0.028*s]],x+0.05*s,y+0.553*s,z,dk);bx(-0.255,0.40,-0.185,0.255,0.415,0.185,dk);     // the tank and its cap
  B.put(new THREE.CylinderGeometry(0.125,0.125,0.26,K.hi?22:12),x-0.12*s,y+0.235*s,z,0x3a4348,L.metal,0,0,PI/2,s);for(k=0;k<(K.hi?9:4);k++){var f=k/(K.hi?8:3);bx(0.04+f*0.2,0.1,-0.13,0.052+f*0.2,0.375,0.13,0x9aa3a8,L.metal,0)}bx(0.05,0.12,-0.11,0.23,0.35,0.11,0x5d666b,L.metal,0);          // alternator, and an engine with fins
  B.disc(x+0.262*s,y+0.235*s,z,0.098*s,0.045*s,ye);B.disc(x+0.29*s,y+0.235*s,z,0.045*s,0.02*s,dk);B.put(new THREE.CylinderGeometry(0.052,0.052,0.24,14),x+0.13*s,y+0.30*s,z-0.17*s,0x8b9499,L.metal,0,0,PI/2,s);
  bx(-0.27,0.13,0.135,0.02,0.375,0.185,dk);[-0.21,-0.11].forEach(function(u){B.put(new THREE.CylinderGeometry(0.036,0.036,0.014,14),x+u*s,y+0.30*s,z+0.19*s,0x2f79a0,L.paint,PI/2,0,0,s);B.put(new THREE.CylinderGeometry(0.02,0.02,0.018,10),x+u*s,y+0.30*s,z+0.19*s,0x101214,L.paint,PI/2,0,0,s)});bx(-0.05,0.27,0.18,-0.005,0.33,0.198,0xc8362b);bx(-0.24,0.16,0.182,-0.04,0.225,0.19,0xf1eee6)}
// an iron grate over a drain: h is half its width
function grate(B,x,gy,z,h){var c=0x4a5257,d=0x3a4045,k,n=K.hi?7:6;[[-h-0.075,-h-0.075,h+0.075,-h],[-h-0.075,h,h+0.075,h+0.075],[-h-0.075,-h,-h,h],[h,-h,h+0.075,h]].forEach(function(q){B.box(x+q[0],gy-0.03,z+q[1],x+q[2],gy+0.022,z+q[3],d,L.metal,0.006)});
  for(k=0;k<n;k++){var bx=x-h+0.045+k*(h*2-0.09)/(n-1);B.box(bx-0.019,gy-0.01,z-h,bx+0.019,gy+0.034,z+h,c,L.metal,0.006)}[-0.5,0.5].forEach(function(t){B.box(x-h,gy-0.012,z+t*h-0.018,x+h,gy+0.028,z+t*h+0.018,shade(c,0.9),L.metal,0.006)})}
// a red hand wheel facing along z, r metres to the middle of its rim (used in a group that turns)
function wheel(B,r,col){var k,n=5;B.put(new THREE.TorusGeometry(r,r*0.155,K.hi?10:6,K.hi?30:16),0,0,0,col,L.paint);for(k=0;k<n;k++){var a=k/n*6.283;B.pipe([[Math.cos(a)*r*0.2,Math.sin(a)*r*0.2,0.012],[Math.cos(a+0.12)*r*0.6,Math.sin(a+0.12)*r*0.6,0.004],[Math.cos(a+0.16)*r*0.96,Math.sin(a+0.16)*r*0.96,0]],r*0.10,col,L.paint,6)}B.turn([[0,-0.02],[r*0.26,-0.02],[r*0.26,0.016],[r*0.18,0.026],[0,0.026]],0,0,0,shade(col,0.9),L.paint,14,PI/2);B.turn([[0,0],[r*0.11,0],[r*0.11,0.014],[0,0.016]],0,0,0.026,STEEL,L.metal,6,PI/2)}

return{batches:batches,Face:Face,sash:sash,lintel:lintel,door:door,shopFront:shopFront,house:house,fence:fence,hedge:hedge,wall:brickWall,shed:shed,thing:thing,deco:deco,car:carInto,flower:flower,bag:bag,pump:pump,generator:generator,grate:grate,wheel:wheel,KINDS:KINDS,H:null,
  C:{IRON:IRON,STEEL:STEEL,ZINC:ZINC,WHITE:WHITE,RUBBER:RUBBER,STONE:STONE,CONC:CONC}};
})();
