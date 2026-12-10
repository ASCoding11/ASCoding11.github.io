/* Flood Crew story: The Big Thaw (id thaw), four jobs at Holloway Fell, a hill village in deep snow.
   A week of snow, then a warm wind: the drains are frozen solid, the pipes burst as they thaw, and every drift on the
   hill turns to water. The new skills: break the ice on a frozen drain with the lent ice bar (its chunks float off,
   jam grates further down and slowly melt), move snow with the lent snow shovel (piled snow is a wall that holds water,
   until it melts), and find the right stop tap on a valve board when a pipe bursts. Each job's `thaw` settings give the
   temperature (it climbs, and the snow melts faster as it does), shown on the HUD.
   Rules first (plain JS, node loads this file too: see the README), then the drawing, the tools, the sounds and the
   Spanish (browser only). */
(function(root){
'use strict';
var EW=root.EW,EWMaps=root.EWMaps,T=EW.T,bump=EWMaps.bump,dist=EWMaps.dist,CS=EW.CS,AREA=CS*CS,World=EW.World;
var RHO=0.4;                          // a metre of wet snow melts into 0.4 m of water
World.CLOGW[5]=2;World.CLOGW[6]=1.5;  // debris kinds 5 (an ice chunk) and 6 (a snapped fir branch) block a grate this much
function clamp(v,a,b){return v<a?a:v>b?b:v}
function smooth(u){u=clamp(u,0,1);return u*u*(3-2*u)}

// ---------------------------------------------------------------- the thaw: temperature, snow, ice
// def.thaw: {t0 (°C at the start), t1 (°C after ramp seconds), ramp, k (metres of snow a second that melt at 4 °C), late
// (°C a second it keeps warming after the ramp)}. The rise is slow at first and quicker later: the thaw speeds up.
function temp(w){var o=w.def.thaw;if(o.fn)return o.fn(w.t);var u=Math.min(1,w.t/o.ramp);return o.t0+(o.t1-o.t0)*Math.pow(u,1.5)+Math.max(0,w.t-o.ramp)*(o.late==null?0.004:o.late)}
function meltF(c){return Math.max(0,(c+2)/6)}   // nothing melts at -2 °C; the job's k at 4 °C
// Snow is a barrier on the ground (S.bar, so water flows round it and the player stands on it) that the thaw takes down
// a little at a time, putting its water on the cell it melted from. w.thaw.sn holds how much of each cell's bar is snow.
var CW=null;                          // the world being set up (the walls drawn for it follow its ground)
function thawInit(w){var n=w.S.n;CW=w;w.thaw={sn:new Float32Array(n),on:new Uint8Array(n),pk:new Uint8Array(n),cells:[],load:0,mi:0,prod:0,left:0,snow0:0,ver:0};
  // a pipe that bursts later is not running yet. (The world marks every leak running until its first step, and game.js
  // plays the burst of any timed leak that is running: on a first frame quicker than one step, every pipe in the job
  // burst at once at the start, and none of them made a sound when it really went.)
  w.leaks.forEach(function(l){if(l.at>0)l.on=false})}
function busy(w,i){var k;for(k=0;k<w.drains.length;k++)if(w.drains[k].i===i)return true;for(k=0;k<w.fixtures.length;k++)if(w.fixtures[k].i===i)return true;return false}
function snowCell(w,i,h){var th=w.thaw,S=w.S;if(!th.on[i]){th.on[i]=1;th.cells.push(i)}th.sn[i]=h;S.bar[i]=h;S.wake(i)}
// lay snow over an area while setting up a job: fn(x,z) gives its depth (metres). Not on water, walls, drains or fixtures.
function snowFill(w,x0,z0,x1,z1,fn){var S=w.S;w.each(x0,z0,x1,z1,function(i,x,z){if(S.solid[i]||S.d[i]>0.004||S.bar[i]>0||w.sink[i]||w.hold[i]>-1e8||busy(w,i))return;var h=fn(x,z);if(!(h>0.03))return;snowCell(w,i,h);w.thaw.snow0+=h})}
// a rounded heap of snow (centre, radius, height), a little lumpy
function heap(cx,cz,r,h,s){return function(x,z){var u=bump(dist(x,z,cx,cz)/r);return u>0?h*u+0.04*World.vnoise(x*1.4,z*1.2,s)*u:0}}
function snowLeft(w){var th=w.thaw,s=0;for(var k=0;k<th.cells.length;k++)s+=th.sn[th.cells[k]];return s}
function melt(w,dt){var th=w.thaw,S=w.S,sn=th.sn,d=S.d,W=w.W,n=S.n,r=w.def.thaw.k*meltF(temp(w))*dt,prod=0,left=0,k,i,h;
  for(k=th.cells.length-1;k>=0;k--){i=th.cells[k];h=sn[i];
    if(h>0){var x=i%W,nb=Math.max(x>0?d[i-1]:0,x<W-1?d[i+1]:0,i>=W?d[i-W]:0,i+W<n?d[i+W]:0),dh=r*(1+Math.min(1,nb*10)*1.2)*(th.pk[i]?0.35:1);   // snow with water against it goes faster; packed snow slower
      if(dh>=h-0.004){dh=h;h=0}else h-=dh;sn[i]=h;S.bar[i]=h;var v=dh*RHO*AREA;S.add(i,v);prod+=v;left+=h}
    if(!(h>0)){th.on[i]=0;th.cells[k]=th.cells[th.cells.length-1];th.cells.pop()}}
  th.prod=prod/dt;th.left=left;th.mi+=r;th.ver++}
// ice chunks (debris kind 5) melt too, faster when they float, and give back their water
function chunks(w,dt){var f=(0.4+meltF(temp(w)))*dt,deb=w.debris;for(var j=deb.length-1;j>=0;j--){var p=deb[j];if(p.k!==5)continue;
    p.ice=(p.ice==null?60:p.ice)-f*(p.fl?1.5:1);if(p.ice<=0){var i=w.cell(p.x,p.z);w.removeDebris(p);if(i>=0)w.S.add(i,p.vol||0.003)}}}
// call from a job's tick
function thawTick(w){if(w.tick%6===0){melt(w,6/30);chunks(w,6/30)}}
// still running off the snow at more than a trickle: the job cannot finish yet
function melting(w){return w.thaw.prod>0.003}

// An iced-over drain: a drain the world does not know about until its ice is broken (so nothing counts it as working,
// and the journal does not call it clear), and a fixture the ice bar breaks (hold Use on it).
function iceDrain(b,x,z,o){var d=b.drain(x,z,o);b.drains.pop();
  return b.fixture(x,z,{id:o.id,kind:'thaw_ice',y:0.06,hold:o.hold||2.2,reach:2.7,tool:'thaw_icebar',need:'Frozen solid. It needs the ice bar.',label:'break the ice',
    sfxHold:'thaw_none',sfxDone:'thaw_crack',can:function(w,f){return !f.state},act:breakIce,data:{d:d,chunks:o.chunks||5,sz:o.sz||1,crack:0}})}
function iced(w){return w.fixtures.filter(function(f){return f.kind==='thaw_ice'})}
function breakIce(w,f,api){if(f.state)return;f.state=1;f.data.t=w.t;var d=f.data.d,k;w.drains.push(d);if(api&&api.see)api.see('d'+(w.drains.length-1));
  // the ice comes off in chunks: they jump clear, lie a moment, then float, and the running drain pulls them back
  for(k=0;k<f.data.chunks;k++){var a=k/f.data.chunks*6.283+w.rand()*0.9,r=0.3+w.rand()*0.4,sp=0.7+w.rand()*1.1,sz=(0.75+w.rand()*0.55)*f.data.sz,
      p=w.spawnDebris(d.x+Math.cos(a)*r,d.z+Math.sin(a)*r,5,{sz:sz,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp});p.kick=0.45;p.heavy=3+w.rand()*4;p.hop=1;p.ice=45+w.rand()*35;p.vol=0.004*sz*sz*sz}
  if(api&&api.world){var y=w.S.g[d.i]+w.S.d[d.i];api.sfx('unblock',1);if(api.splash)api.splash(d.x,y+0.05,d.z,22,1.2);if(api.ring){api.ring(d.x,y,d.z,2.4,1.2);api.ring(d.x,y,d.z,1.2,0.8)}
    if(api.kick)api.kick(1);if(api.toast)api.toast(api.T('The ice is off. Watch the chunks: they will jam the grate.'),3.5)}}

// The snow shovel: one stroke takes up to 30 cm of snow off three cells across the way you face; the next puts it down
// on three cells there, packed (it melts slower than a drift), so a few strokes build a wall. Snow dropped in deep
// water just melts into it.
var SCOOP=0.3,LOAD=0.2;
function across(dx,dz){var a=Math.atan2(dx,-dz),k=Math.round(a/(Math.PI/4));return[Math.round(Math.cos(k*Math.PI/4)),Math.round(Math.sin(k*Math.PI/4))]}
function rowOf(w,x,z,dx,dz){var i=w.cell(x,z);if(i<0)return[];var cx=i%w.W,cz=(i-cx)/w.W,o=across(dx,dz),out=[];
  for(var k=-1;k<=1;k++){var ax=cx+o[0]*k,az=cz+o[1]*k;if(ax>=0&&az>=0&&ax<w.W&&az<w.H)out.push(az*w.W+ax)}return out}
function canDrop(w,i){var S=w.S,th=w.thaw;return i>=0&&!S.solid[i]&&!w.sink[i]&&!(w.hold[i]>-1e8)&&!(S.bar[i]>0&&!(th.sn[i]>0))&&th.sn[i]<0.85&&!busy(w,i)}
function scoopSnow(w,x,z,dx,dz){var th=w.thaw,S=w.S,got=0;if(th.load>0)return 0;
  rowOf(w,x,z,dx,dz).forEach(function(i){var h=th.sn[i];if(!(h>0))return;var t=Math.min(h,SCOOP,(LOAD-got)/AREA);if(t<=0)return;h-=t;if(h<0.02){t+=h;h=0}th.sn[i]=h;S.bar[i]=h;S.wake(i);got+=t*AREA});
  if(got>0){th.load=got;th.ver++}return got}
function dropSnow(w,x,z,dx,dz){var th=w.thaw,S=w.S,used=0;if(!(th.load>0))return 0;var cells=rowOf(w,x,z,dx,dz).filter(function(i){return canDrop(w,i)});if(!cells.length)return 0;
  var each=th.load/cells.length/AREA;
  cells.forEach(function(i){var h=Math.min(each,0.3,0.9-th.sn[i]);if(h<=0)return;used+=h*AREA;
    if(S.d[i]>0.3&&!(th.sn[i]>0)){S.add(i,h*AREA*RHO);return}
    var nh=th.sn[i]+h;w.setBar([i],nh,false);snowCell(w,i,nh);th.pk[i]=1});
  th.load-=used;if(th.load<0.002)th.load=0;th.ver++;return used}

// ---------------------------------------------------------------- the jobs
function lerp(a,b,t){return a+(b-a)*t}
// 1. Chapel Lane: a steep lane down to a chapel. The plough's bank is melting into the lane, the two gullies are frozen,
//    and everything runs down into the forecourt and the porch. (Introduces the ice bar.)
function chapelG(x,z){
  var base=0.25+0.105*Math.max(0,19-z),lane;
  if(x>=5.5&&x<10.5)lane=base+0.055*(x-5.5)-0.05*bump((x-5.85)/0.5)-0.04*bump(dist(x,z,5.75,15.25)/0.8);   // the lane leans west, so water runs down the west kerb to the gully
  else if(x<5.5)lane=base+0.16+0.08*(5.5-x);else lane=base+0.30+0.05*(x-10.5); // verges, rising to the walls
  var fc=Math.min(0.3,0.06+0.045*dist(x,z,8.25,21.25));                        // the forecourt: a shallow bowl round the gully by the porch
  if(x>=7&&x<9&&z>=22.5&&z<24)return -0.06;                                     // the porch: lower than the forecourt
  if(z<18.5)return lane;if(z>20)return fc;return lerp(lane,fc,smooth((z-18.5)/1.5))}
var chapel={id:'chapel',name:'Chapel Lane',sub:'Lane to the chapel',w:16,h:30,seed:73,pay:120,par:105,needs:['rake'],lend:['thaw_icebar'],
  thaw:{t0:1.5,t1:6,ramp:90,k:0.008},env:'thaw_grey',debrisSpare:{5:12,6:0},
  brief:'Meltwater is pouring down the lane and into the chapel porch, and neither gully has taken a drop all morning.',
  build:function(b){
    b.ground(chapelG);b.noise(0.006,1.7,0,0,16,30);
    b.surf(0,0,16,30,T.GRASS,1);b.surf(5.5,0,10.5,19.5,T.ROAD);b.surf(2.5,19,13.5,24,T.COBBLE);b.surf(7,22.5,9,24,T.TILE);
    b.wall(0,0,0.5,24,1.1,0x8c867c,'thaw_drystone');b.wall(15.5,0,16,24,1.1,0x8c867c,'thaw_drystone');
    b.wall(0.5,18.5,2.5,19,1.0,0x8c867c,'thaw_drystone');b.wall(13.5,18.5,15.5,19,1.0,0x8c867c,'thaw_drystone');
    b.wall(2.5,24,13.5,29.5,5.6,0x9a948a,'thaw_chapel');
    b.wall(6.5,22.5,7,24,2.6,0x9a948a,'thaw_porch');b.wall(9,22.5,9.5,24,2.6,0x9a948a,'thaw_porch');
    b.roofArea(7,22.5,9,24);
    iceDrain(b,5.75,15.25,{id:'gA',rate:0.15,cap:10,chunks:5});
    iceDrain(b,8.25,21.25,{id:'gB',rate:0.2,cap:10,chunks:6});
    b.drain(8.25,23.25,{rate:0.07,cap:8,id:'porch'});b.litter(8.25,23.25,0.55,9,0);b.litter(8.25,23.25,0.5,4,6);
    b.flood(2.5,19,13.5,24.2,0.30);
    b.spot(3.5,6,3.2,'Snow the plough threw up in the night. All of it is melting, and all of it runs into the lane.');
    b.spot(8.25,22.6,2.4,'The porch floor is lower than the forecourt. Whatever comes down the lane ends up in here.');
    b.sign(13.48,21.5,'HOLLOWAY FELL CHAPEL',{nx:-1,y:1.3});
    b.spawnAt(8,1.6,Math.PI);
  },
  init:function(w){thawInit(w);
    // the plough's bank along the west verge, above the low kerb
    snowFill(w,0.5,1,5.5,10,function(x,z){return 0.46*bump((x-3.1)/2.2)*smooth((z-1.2)/2.0)*smooth((9.4-z)/2.0)+0.05*World.vnoise(x*1.3,z*1.1,5)});
    w.lane=cellsIn(w,5.5,0,6.5,15.6)},
  tick:function(w){thawTick(w)},
  incoming:melting,
  done:function(w){return wetIn(w,w.lane)<0.012}   // and the last of the melt has run down the kerb (under 12 litres in it)
};

// shared by the jobs below
function wetIn(w,cells){var S=w.S,s=0;for(var k=0;k<cells.length;k++){var e=S.d[cells[k]]-World.SKIN;if(e>0)s+=e}return s*AREA}   // m³ over the skin
function cellsIn(w,x0,z0,x1,z1,fn){var out=[];w.each(x0,z0,x1,z1,function(i,x,z){if(!w.S.solid[i]&&(!fn||fn(i,x,z)))out.push(i)});return out}
function inject(w,cells,q,dt){var v=q*dt/cells.length;for(var k=0;k<cells.length;k++)w.S.add(cells[k],v)}
// half-frozen ground that lets water soak away slowly (metres a second)
function soak(w,cells,rate,dt){var S=w.S;for(var k=0;k<cells.length;k++){var i=cells[k];if(S.d[i]>0)w.removed+=S.take(i,rate*dt*AREA)}}
// a pipe that has burst once stays burst; a stop tap shut on a pipe that never burst is a tap shut for nothing
// (a leak starts out on: the world turns it off until its time only after the job's tick has run, so check the time)
function pipesTick(w){for(var k=0;k<w.leaks.length;k++){var l=w.leaks[k];if(l.on&&w.t>=l.at)l.ran=1}}
function goodShut(w){return w.valves.filter(function(v){return v.closed&&!w.leaks.some(function(l){return l.valve===v.id&&l.ran})})}
function warm(w){var o=w.def.thaw;return clamp((temp(w)-o.t0)/Math.max(0.1,o.t1-o.t0),0,1)}   // 0 at the start of the thaw, 1 at its height

// 2. Fell School: the pipes burst one after another as they thaw (each fed from a stop tap on the board in the boiler
//    room); the yard drain is frozen; the caretaker's snow pile is melting straight into the sunken garden through its
//    gateway unless a snow wall goes across it. (Develops the ice bar; introduces the snow shovel and the valve board.)
var TAPS=[['kitchen','KITCHEN',19.6],['hall','HALL',20.3],['class1','CLASS 1',21.0],['class2','CLASS 2',21.7],['toilets','TOILETS',22.4]];
function tapName(id){for(var k=0;k<TAPS.length;k++)if(TAPS[k][0]===id)return TAPS[k][1];return id}
function schoolG(x,z){
  if(z<5.5)return x>=17.5?0.62:0.45;                        // the school, and the boiler house a step up from the yard
  if(x>=15.5&&x<18.5&&z>=13.5&&z<16.5)return 0.30;         // the sunken garden: soil, a step down from the yard
  if(x>=18.5&&x<19&&z>=14.5&&z<16)return 0.33;              // its gateway
  var r=dist(x,z,7.25,12.25);return 0.10+0.025*r-0.03*bump(r/2.5)}   // the yard falls to its drain, dished round it
var school={id:'school',name:'Fell School',sub:'The village school',w:24,h:20,seed:41,pay:180,par:270,needs:['rake','bucket'],lend:['thaw_icebar','thaw_shovel'],
  thaw:{t0:0.5,t1:6,ramp:180,k:0.007},env:'thaw_bright',debrisSpare:{5:10,6:0},
  brief:'The pipes in the school are thawing out and splitting, one after another. The stop taps are on a board in the boiler room. Keep an eye on the snow piles in the yard, too.',
  build:function(b){
    b.ground(schoolG);b.noise(0.003,1.9,0,6,24,20);
    b.surf(0,0,24,20,T.ROAD);b.surf(17.5,0,24,6,T.PAVE);b.surf(19,0.5,23,5,T.CONC);
    b.wall(0,0,17.5,6,4.4,0x8f8a80,'thaw_school');
    b.wall(17.5,0,18.5,5.5,2.2,0x7d786f,'thaw_boiler');
    b.wall(18.5,0,23.5,0.5,3.2,0x8f8a80,'thaw_boiler');b.wall(18.5,0.5,19,5.5,3.2,0x8f8a80,'thaw_boiler');b.wall(23,0.5,23.5,5.5,3.2,0x8f8a80,'thaw_boiler');
    b.wall(19,5,20.5,5.5,3.2,0x8f8a80,'thaw_boiler');b.wall(21.5,5,23,5.5,3.2,0x8f8a80,'thaw_boiler');
    b.roofArea(19,0.5,23,5);
    b.wall(0,6,0.5,20,1.1,0x8c867c,'thaw_drystone');b.wall(23.5,5.5,24,20,1.1,0x8c867c,'thaw_drystone');
    b.wall(0.5,19.5,9,20,1.1,0x8c867c,'thaw_drystone');b.wall(11,19.5,23.5,20,1.1,0x8c867c,'thaw_drystone');
    b.surf(15.5,13.5,18.5,16.5,T.SOIL,1);
    // the infants' garden: a low kerb all round, and a gap on the east side where the path goes in
    b.wall(15,13,19,13.5,0.16,0x8c867c,'thaw_kerb');b.wall(15,16.5,19,17,0.16,0x8c867c,'thaw_kerb');b.wall(15,13.5,15.5,16.5,0.16,0x8c867c,'thaw_kerb');
    b.wall(18.5,13.5,19,14.5,0.16,0x8c867c,'thaw_kerb');b.wall(18.5,16,19,16.5,0.16,0x8c867c,'thaw_kerb');
    TAPS.forEach(function(t){b.valve(t[2],0.55,t[0],{y:1.15,nz:1})});
    // three pipes along the front wall, back to the boiler house; each bursts in its turn
    b.pipe([[2.7,6.1],[18.5,6.1]],2.15);b.pipe([[11.7,6.1],[18.5,6.1]],1.95);b.pipe([[15.2,6.1],[18.5,6.1]],1.75);
    b.leak(3.75,6.8,{px:3.75,pz:6.1,y:2.15,nz:1,rate:0.012,valve:'kitchen',at:14,id:'kitchen',label:'The kitchen pipe'});
    b.leak(12.75,6.8,{px:12.75,pz:6.1,y:1.95,nz:1,rate:0.012,valve:'class2',at:75,id:'class2',label:'The Class 2 pipe'});
    b.leak(16.25,6.8,{px:16.25,pz:6.1,y:1.75,nz:1,rate:0.012,valve:'toilets',at:130,id:'toilets',label:'The toilets pipe'});
    iceDrain(b,7.25,12.25,{id:'drain',rate:0.22,cap:10,chunks:6});
    b.flood(0.5,6,14,19.5,0.17);
    b.spot(21,6.7,2.6,'The boiler room. The stop taps for every pipe in the school are on a board in there.');
    b.spot(19.6,15.25,2.6,'The infants\' garden is lower than the yard, and the caretaker\'s snow pile is melting straight in through its gap. The ground under it is still frozen: anything that gets in will be slow to go.');
    b.sign(21,5.53,'BOILER ROOM',{nz:1,y:2.45});b.sign(9,6.03,'HOLLOWAY FELL SCHOOL',{nz:1,y:3.3});
    b.spawnAt(10,18.9,0);
  },
  init:function(w){thawInit(w);
    // the caretaker's piles from clearing the paths
    snowFill(w,19,7,23.5,12,heap(21.6,9.4,1.9,0.85,3));snowFill(w,19.5,13,23.5,17.5,heap(22.1,15.25,1.8,0.9,4));
    w.garden=cellsIn(w,15.5,13.5,18.5,16.5);w.round=cellsIn(w,1,6,13.5,18.5,function(i,x,z){return dist(x,z,7.25,12.25)<6})},
  tick:function(w){thawTick(w);pipesTick(w);if(w.tick%6===3)soak(w,w.garden,0.0002,0.2)},
  incoming:melting,
  done:function(w){return goodShut(w).length===0&&wetIn(w,w.round)<0.006},   // (and the last sheet of water has run into the yard drain)
  tasks:function(w,api){var g=goodShut(w);
    return[{t:api.T('Only shut off the pipes that have burst'),s:g.length?api.T('The {n} tap is shut, but nothing has burst there. Turn it back on.',{n:tapName(g[0].id)}):api.T('The school needs its water.'),done:!g.length}]}
};

// 3. Beck Green: ice has jammed in the narrows and dammed the beck, which is backing up and running over the green; the
//    culvert under the road at the bottom is choked with branches, so the lower green is flooded too. Break the dam
//    while the culvert is still choked and the whole pond lands on the green. (The twist: the order matters.)
function beckCx(z){return 20.5+0.9*Math.sin(z*0.22+0.6)}
function beckBase(z){return 1.25-0.035*z-0.025*Math.max(0,z-11)}
var BK={zd:8.75,r0:18.75,r1:21.25,hz:16.25,hx:11.75};   // (hx, hz: the field gully, on a cell centre so it is the hollow's lowest point)
function beckG(x,z){
  var base,cx,ax,g,bed,hw;
  if(z>=BK.r0&&z<BK.r1)return beckBase(BK.r0)+0.5;           // the road, on a bank across the bottom of the green
  base=z>=BK.r1?beckBase(z)-0.25:beckBase(z);cx=beckCx(z);ax=Math.abs(x-cx);
  var rock=bump((z-BK.zd)/1.7),bank;                        // the narrows: rock either side of a tight channel
  hw=1.15-0.35*rock;bed=base-0.72;
  if(x<cx){
    var up=base+0.03*Math.max(0,cx-1.8-x),u=z<BK.r1?smooth((z-10.5)/1.5):0;    // the upper green falls to the beck;
    var hd=dist(x,z,BK.hx,BK.hz),crest=base+0.1,low=Math.min(crest,beckBase(BK.hz)-0.25+0.05*hd-0.03*bump(hd/1.5)-0.03*bump(hd/0.6));   // below the narrows a raised bank keeps
    bank=lerp(up,ax<2.6?crest:lerp(crest,low,smooth((ax-2.6)/0.8)),u);              // it in, and the lower green behind it
  }else bank=base+0.07*Math.max(0,x-cx-1.8);                                        // falls away to a field gully
  bank+=0.62*rock*bump((ax-2.7)/1.9);
  if(ax<hw)g=bed;else if(ax<hw+0.7)g=lerp(bed,bank,smooth((ax-hw)/0.7));else g=bank;
  return g}
var BASIN=0.005;                       // the lower green counts as drained under 5 litres (over the 8 mm skin)
function basinLeft(w){var S=w.S,c=w.beck.basin,s=0;for(var k=0;k<c.length;k++){var e=S.d[c[k]]-World.SKIN;if(e>0)s+=e}return s*AREA}
function beckTick(w){var bk=w.beck,dt=1/30,cul=bk.cul;
  thawTick(w);
  inject(w,bk.top,0.05+0.09*warm(w),dt);                                   // the beck, coming down off the fell
  if(cul.flow>0)inject(w,bk.out,cul.flow,dt);                               // what the culvert takes comes out below the road
  if(w.tick%6===0){var deb=w.debris,j,p,other=0;
    for(j=0;j<deb.length;j++){p=deb[j];var q=(p.x-cul.x)*(p.x-cul.x)+(p.z-cul.z)*(p.z-cul.z);if(q<0.72&&p.k!==5)other+=World.CLOGW[p.k]||1}
    // ice that reaches a culvert with room in it goes through, a piece at a time, and comes out the other side
    if(other<cul.cap*0.4&&w.t>=bk.pass)for(j=deb.length-1;j>=0;j--){p=deb[j];if(p.k!==5||p.out)continue;if((p.x-cul.x)*(p.x-cul.x)+(p.z-cul.z)*(p.z-cul.z)<0.5){w.removeDebris(p);
        var o=w.spawnDebris(bk.ox+(w.rand()-0.5)*0.6,bk.oz,5,{sz:p.sz,vx:0,vz:1.4});o.ice=p.ice;o.vol=p.vol;o.out=1;o.kick=0.8;bk.pass=w.t+0.5;break}}
    for(j=deb.length-1;j>=0;j--){p=deb[j];if(p.out&&p.z>w.def.h-0.8)w.removeDebris(p)}}}
function breakDam(w,f,api){if(f.state)return;f.state=1;w.setBar(f.data.cells,0,false);w.beck.broke=w.t;
  for(var k=0;k<16;k++){var sz=1.0+w.rand()*0.7,p=w.spawnDebris(f.x+(w.rand()-0.5)*1.4,f.z+0.3+w.rand()*0.8,5,{sz:sz,vx:(w.rand()-0.5)*0.8,vz:0.8+w.rand()*1.6});
    p.kick=0.6;p.heavy=0.5+w.rand()*1.5;p.hop=1;p.ice=60+w.rand()*40;p.vol=0.004*sz*sz*sz}
  if(api&&api.world){var y=w.S.g[f.i]+0.6;if(api.splash){api.splash(f.x,y,f.z,40,1.8);api.splash(f.x,y,f.z+1,26,1.4)}if(api.ring)api.ring(f.x,y-0.3,f.z+1,3.2,1.4);if(api.kick)api.kick(2.2);
    api.sfx('thaw_surge',1);if(api.toast)api.toast(api.T('The dam has gone!'),3)}}
var beck={id:'beck',name:'Beck Green',sub:'The green by the beck',w:30,h:24,seed:17,pay:240,par:62,needs:['rake','sack'],lend:['thaw_icebar','sack'],
  thaw:{t0:2,t1:7,ramp:240,k:0.006},env:'thaw_sleet',debrisSpare:{5:34,6:0},crest:0.95,
  brief:'The beck has come over the green. Something upstream is holding it back, and the culvert under the road is not taking what does get down.',
  build:function(b){
    b.ground(beckG);b.noise(0.008,2.1,0,0,30,24);
    b.surf(0,0,30,24,T.GRASS,1);
    b.each(0,0,30,24,function(i,x,z){var ax=Math.abs(x-beckCx(z));if(z>=BK.r0&&z<BK.r1)b.type[i]=T.ROAD;else if(ax<1.6){b.type[i]=T.GRAVEL;b.soft[i]=0}else if(ax<4.4&&bump((z-BK.zd)/1.7)>0.25&&ax>1.6){b.type[i]=T.CONC;b.soft[i]=0}});
    // the beck, the road and the land below it are not the job: only water on the green counts
    b.each(0,0,30,24,function(i,x,z){if(Math.abs(x-beckCx(z))<1.85||z>=BK.r0)b.mask[i]=0});
    b.sinkArea(0,23.4,30,24);b.sinkArea(0,BK.r1,0.6,23.4);
    b.wall(0,0,0.5,BK.r0,1.0,0x8c867c,'thaw_drystone');
    b.wall(2,BK.r0-0.5,16.5,BK.r0,0.8,0x8c867c,'thaw_drystone');
    b.wall(2,0.4,6,5,4.6,0xb9b0a2,'thaw_cottage');b.wall(2,6.4,6,10.6,4.6,0xa89f90,'thaw_cottage');b.wall(2,12,6,16,4.6,0xb3a898,'thaw_cottage');
    var cz=BK.r0-0.5,cx=beckCx(cz),cul=b.drain(cx,cz,{rate:0.9,cap:16,kind:'culvert',id:'culvert'});
    b.litter(cx,cz-0.3,0.75,11,6);b.litter(cx,cz-0.3,0.7,8,0);
    // the dam fills the narrows from rock to rock: every cell of the row lower than its top
    var dz=BK.zd,dx=beckCx(dz),cells=[],top=beckBase(dz)-0.72+0.95;b.each(dx-2.5,dz-0.25,dx+2.5,dz+0.25,function(i){if(b.S.g[i]<top+0.05)cells.push(i)});
    b.fixture(dx,dz,{id:'dam',kind:'thaw_dam',y:0.85,reach:3.4,hold:4.5,tool:'thaw_icebar',need:'A wall of jammed ice. It needs the ice bar.',label:'break the ice dam',
      sfxHold:'thaw_none',sfxDone:'thaw_boom',can:function(w,f){return !f.state},act:breakDam,data:{cells:cells}});
    iceDrain(b,BK.hx,BK.hz,{id:'field',rate:0.06,cap:8,chunks:4});
    b.spot(dx-2.6,dz,3.2,'Ice has jammed in the narrows and dammed the whole beck. When this goes, everything behind it comes down at once.');
    b.spot(cx-1.8,cz-1,2.8,'The culvert under the road, stuffed with branches the beck brought down. Nothing much is getting through.');
    b.spot(BK.hx,BK.hz-1.2,2.6,'A hollow in the green with a field gully, frozen over. If the beck comes over here, it will sit in this.');
    b.sign(8,BK.r0-0.48,'BECK GREEN',{nz:-1,y:1.2});
    b.spawnAt(9,BK.r0-1.4,0.35);
  },
  init:function(w){thawInit(w);var W=w.W,cul=w.drainById('culvert'),f=w.fixtureById('dam');
    w.beck={cul:cul,pass:0,broke:-1,top:cellsIn(w,0,0,30,0.5,function(i,x,z){return Math.abs(x-beckCx(z))<0.9}),
      out:cellsIn(w,0,BK.r1,30,BK.r1+0.5,function(i,x,z){return Math.abs(x-beckCx(z))<0.7}),ox:beckCx(BK.r1+0.25),oz:BK.r1+0.25,
      basin:cellsIn(w,0,11,30,BK.r0,function(i,x,z){return w.mask[i]&&x<beckCx(z)})};
    f.data.cells.forEach(function(i){w.setBar([i],beckBase(BK.zd)-0.72+0.95-w.S.g[i],true)});
    // the beck backed up behind the dam and behind the choked culvert
    w.each(0,0,30,BK.zd-0.25,function(i,x,z){var d=beckBase(BK.zd)-0.72+0.9-w.S.g[i];if(!w.S.solid[i]&&d>w.S.d[i])w.S.d[i]=d});
    w.each(0,BK.zd+2,30,BK.r0,function(i,x,z){var d=(Math.abs(x-beckCx(z))<2.6?beckBase(BK.r0)+0.12:beckBase(BK.hz)-0.2)-w.S.g[i];if(!w.S.solid[i]&&d>w.S.d[i])w.S.d[i]=d});
    },
  tick:beckTick,
  incoming:function(w){return w.beck.broke<0},
  done:function(w){return basinLeft(w)<BASIN},   // however big the flood was, the lower green has to be all but dry
  tasks:function(w,api){var f=w.fixtureById('dam'),v=basinLeft(w);return[{t:api.T('Get the beck running again'),s:f.state?api.T('Flowing again.'):api.T('Something is holding it back upstream.'),done:!!f.state},
    {t:api.T('Drain the lower green'),s:v<BASIN?api.T('Dry.'):api.T('{v} litres lying behind the bank.',{v:Math.round(v*1000)}),done:v<BASIN}]}
};

// 4. The Drovers Inn: night on the pass, still snowing. Meltwater is running down the road and turning in at the yard
//    gate; the yard gullies are frozen; the cellar main bursts; the cellar steps well fills. (The test: everything.)
function innG(x,z){
  if(z<6)return 0.3;
  if(x<1)return 0.1+0.012*z;                                                   // the ditch behind the wall: not the job
  if(z>=17)return 0.55+0.019*x+0.06*(z-17)-0.05*bump((z-17.3)/0.45)-0.03*bump((x-19.5)/1.8)*bump((z-17.3)/0.6);   // the road over the pass, leaning to the inn side
  if(x>=4.5&&x<7.5&&z<8.5)return -1.05;                                        // the cellar steps well
  // the yard falls to the inn, and along the front to the two gullies; the far end runs into the cellar steps
  var dx=Math.min(Math.abs(x-11.25),Math.abs(x-18.75));if(x<9)dx=Math.min(dx,Math.abs(x-6));
  var g=0.25+0.038*(z-6)+0.012*dx;
  g-=0.04*bump(dist(x,z,11.25,6.75)/1.2)+0.04*bump(dist(x,z,18.75,6.75)/1.2);
  for(var k=0;k<PUDS.length;k++)g-=0.08*bump(dist(x,z,PUDS[k][0],PUDS[k][1])/PR);   // where the setts have sunk: puddles that stay
  if(z>=16.5)g=lerp(g,innG(x,17.01),smooth((z-16.5)/0.5));
  return g}
// (not the job: a yard with a puddle or two in it is dry; they hold the lights at the end, see puddleLights. They lie
// in front of the door and its lanterns and two lit windows, all within a centimetre of the same height, and the middle
// cell of the one by the door stays in the job: game.js puts the water's own mirror at the level of job cells over
// 3 cm deep, so that one cell (8 litres, under 0.2% of the night's water) keeps it at puddle height once the rest of
// the yard is dry.)
var PUDS=[[13.75,9.25],[16.75,9.25],[10.75,9.75]],PR=1.1;
// the water coming down the road: more as it warms, and a rush when a bank of snow up the road gives way
function roadQ(w){var T=temp(w);return (0.015+0.03*clamp(T/2.2,0,1))*clamp((T+0.5)/0.9,0.3,1)+0.07*bump((w.t-110)/18)}   // melt off the fell: down to a trickle once the night freezes again, never quite dry
function fellQ(w){return w.t<100||roadQ(w)>0.025}   // still pouring off the fell: until the night turns cold again
function innTick(w){var o=w.inn;thawTick(w);pipesTick(w);inject(w,o.top,roadQ(w),1/30);
  var S=w.S,f=0;for(var k=0;k<o.gate.length;k++){var i=o.gate[k];f-=S.fy[i-w.W]}o.inflow+=(Math.max(0,f)-o.inflow)*0.05}   // water crossing into the yard at the gate
var inn={id:'inn',name:'The Drovers Inn',sub:'The inn on the pass',w:28,h:22,seed:29,pay:320,par:170,needs:['rake','pump','generator'],lend:['thaw_icebar','thaw_shovel','pump','generator'],
  // the thaw peaks a little before midnight; then the wind drops and it starts to freeze again
  thaw:{t0:0.6,t1:2.2,k:0.0045,fn:function(t){return t<100?0.6+1.6*smooth(t/100):2.2-2.7*smooth((t-100)/55)}},env:'thaw_night',debrisSpare:{5:12,6:0},
  brief:'Night on the pass, and still snowing. Meltwater off the fell is running down the road and into the inn yard, the gullies are frozen, and the landlord says the cellar is filling.',
  build:function(b){
    b.ground(innG);b.noise(0.005,1.8,1,6,28,17);
    b.surf(0,0,28,22,T.COBBLE);b.surf(0,17,28,22,T.ROAD);b.surf(0,0,1,22,T.GRASS,1);b.surf(4.5,6,7.5,8.5,T.CONC);
    b.each(0,17,28,22,function(i){b.mask[i]=0});b.each(0,0,1,22,function(i){b.mask[i]=0});
    var keep=b.cell(PUDS[0][0],PUDS[0][1]);b.each(1,6,28,17,function(i,x,z){if(i!==keep&&PUDS.some(function(p){return dist(x,z,p[0],p[1])<PR*0.8}))b.mask[i]=0});
    b.sinkArea(0,0,0.5,22);
    b.wall(3,0,21,6,6.6,0x8d877c,'thaw_inn');b.wall(22,0,27.5,7,5.2,0x8a8173,'thaw_barn');b.wall(21,0,22,6,1.0,0x8c867c,'thaw_drystone');
    b.wall(1,0,1.5,16.5,1.0,0x8c867c,'thaw_drystone');b.wall(1,16.5,18,17,0.9,0x8c867c,'thaw_drystone');b.wall(21,16.5,27.5,17,0.9,0x8c867c,'thaw_drystone');b.wall(27.5,7,28,17,1.0,0x8c867c,'thaw_drystone');
    b.wall(1.5,0,3,6,1.0,0x8c867c,'thaw_drystone');
    b.valve(8.25,6.05,'cellar',{y:1.1,nz:1});b.sign(8.25,6.03,'CELLAR MAIN',{nz:1,y:1.75});
    b.leak(6.0,6.5,{px:6.0,pz:6.05,y:0.9,nz:1,rate:0.014,valve:'cellar',at:30,id:'cellar',label:'The cellar main'});
    b.valve(22.6,7.05,'barn',{y:1.1,nz:1});b.sign(22.6,7.03,'BARN WATER',{nz:1,y:1.75});b.pipe([[22.9,7.08],[24.6,7.08]],0.8);
    b.leak(24.5,7.6,{px:24.5,pz:7.08,y:0.8,nz:1,rate:0.012,valve:'barn',at:72,id:'barn',label:'The barn pipe'});
    iceDrain(b,11.25,6.75,{id:'g1',rate:0.2,cap:10,chunks:5});iceDrain(b,18.75,6.75,{id:'g2',rate:0.2,cap:10,chunks:5});
    b.flood(1.5,6,27.5,16.5,0.33);
    b.spot(19.5,15.6,3,'The road water is turning in at the gate. Something has to stand across it.');
    b.spot(6,9.2,2.4,'The cellar steps, filling up. No drain down there: it will have to be pumped out over the wall.');
    b.spawnAt(24.5,12.5,0.6);   // (the inn's name is on its hanging sign, drawn in its look)
  },
  init:function(w){thawInit(w);var W=w.W;
    w.inn={top:cellsIn(w,27,17,27.5,18.4),gate:cellsIn(w,18,16.5,21,17),inflow:0};
    w.each(4.5,6,7.5,8.5,function(i){w.S.d[i]=0.55});   // the cellar steps, half full
    w.each(1,6,28,17,function(i,x,z){PUDS.forEach(function(p){var q=dist(x,z,p[0],p[1]);if(q<PR)w.S.d[i]=Math.max(w.S.d[i],0.06*bump(q/PR))})});   // and the sunken setts full of meltwater
    // snow banked up by the gate when the yard was cleared, and the plough's bank along the far side of the road
    // (both ploughed hard: they melt as slowly as a snow wall)
    snowFill(w,14,12.5,18,16.5,heap(16.2,14.7,1.6,0.7,2));snowFill(w,21,12.5,26,16.5,heap(23.3,14.7,1.6,0.7,6));
    w.thaw.cells.forEach(function(i){w.thaw.pk[i]=1});
    snowFill(w,1,20.8,28,22,function(x,z){return 0.3*smooth((z-20.8)/0.8)+0.04*World.vnoise(x*0.9,z,9)})},
  tick:innTick,
  incoming:function(w){return w.inn.inflow>0.002||fellQ(w)},
  tasks:function(w,api){var f=w.inn.inflow>0.002,q=fellQ(w);return[{t:api.T('Keep the road water out of the yard'),s:f?api.T('It is coming in at the gate.'):api.T('Held back at the gate.'),done:!f},
    {t:api.T('Wait for the water off the fell to ease'),s:q?api.T('Still pouring down the road.'):api.T('Down to a trickle.'),done:!q}]}
};

var JOBS=[chapel,school,beck,inn];
EWMaps.addStory({id:'thaw',name:'The Big Thaw',place:'Holloway Fell',col:'#bfe3f2',
  blurb:'A week of deep snow on the fell, then a warm wind. Frozen drains, bursting pipes, and every drift turning to water.',
  intro:'Holloway Fell has been snowed in for a week. Last night the wind swung round to the south-west and the thaw began. The drains are still frozen solid, the pipes are splitting as they warm, and every drift on the hill is turning to water. The parish has lent us an ice bar. Start at the chapel.',
  outro:'The last of the snow is running off the fell in a hundred little streams, and every one of them is going where it should. Holloway Fell has its drains back. The landlord at the Drovers has put the kettle on.'},JOBS);
// for tests and the bot: the same functions the tools call
root.EWThaw={temp:temp,meltF:meltF,snowLeft:snowLeft,scoop:scoopSnow,drop:dropSnow,rowOf:rowOf,breakIce:breakIce,iced:iced,RHO:RHO};
// ================================================================ what you see (browser only from here on)
// models.js draws the walls (EWLook.kind) before a job's look runs, so the kinds below draw into LK, a set of extra
// batches (dry stone, snow, lit windows) that the job's look then turns into meshes: one draw call each. CW is the world
// being built (thawInit sets it), for walls that follow the ground up the lane.
var LK=null,TX=null,UG=null,HEAP=null;
function lk(H){if(!LK)LK={stone:new H.Batch(),snow:new H.Batch(),glow:new H.Batch(),drips:[],halos:[],lit:[]};return LK}
function ug(){if(UG)return UG;var T3=root.THREE;function ni(g){var n=g.index?g.toNonIndexed():g;n.computeVertexNormals();return n}
  var cone=ni(new T3.ConeGeometry(1,1,7,1));cone.translate(0,0.5,0);                       // a cone standing on y=0, its tip at y=1
  var ici=ni(new T3.ConeGeometry(1,1,5,1));ici.rotateX(Math.PI);ici.translate(0,-0.5,0);   // an icicle hanging from y=0 down to y=-1
  UG={cone:cone,ici:ici,rock:ni(new T3.IcosahedronGeometry(1,0))};return UG}
function put(Bt,H,g,x,y,z,sx,sy,sz,ry,col){H.E.set(0,ry||0,0);H.Q.setFromEuler(H.E);H.M4.compose(H.V.set(x,y,z),H.Q,H.SC.set(sx,sy,sz));Bt.geo(g,H.M4,col)}
function rrect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.lineTo(a+w-r,b);x.quadraticCurveTo(a+w,b,a+w,b+r);x.lineTo(a+w,b+h-r);x.quadraticCurveTo(a+w,b+h,a+w-r,b+h);x.lineTo(a+r,b+h);x.quadraticCurveTo(a,b+h,a,b+h-r);x.lineTo(a,b+r);x.quadraticCurveTo(a,b,a+r,b);x.fill()}
function canvasTex(w,h,draw){var c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);var t=new root.THREE.CanvasTexture(c);t.anisotropy=4;return t}
function texes(H){if(TX)return TX;var r=H.rnd(4711);
  function speck(x,N,n){for(var k=0;k<n;k++){x.fillStyle=r()<0.5?'rgba(0,0,0,'+(0.04+r()*0.07)+')':'rgba(255,255,255,'+(0.04+r()*0.07)+')';x.fillRect(r()*N,r()*N,1+r()*2,1+r()*2)}}
  function glowDot(c0,c1,c2){return canvasTex(64,64,function(x){var g=x.createRadialGradient(32,32,0,32,32,31);g.addColorStop(0,c0);g.addColorStop(0.3,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,64,64)})}
  TX={
    // dry stone: rough courses of grey stones with dark gaps between them
    stone:H.tex(256,function(x,N){x.fillStyle='#57534c';x.fillRect(0,0,N,N);var y=0;while(y<N){var h=9+Math.floor(r()*13),xx=-Math.floor(r()*24);
        while(xx<N){var wd=16+Math.floor(r()*36),v=150+Math.floor(r()*62),t=Math.floor(r()*12)-6;x.fillStyle='rgb('+(v+t)+','+(v+2)+','+(v-5-t)+')';rrect(x,xx+1.5,y+1.5,wd-3,h-3,3);if(xx+wd>N)rrect(x,xx-N+1.5,y+1.5,wd-3,h-3,3);
          x.fillStyle='rgba(255,255,255,0.12)';x.fillRect(xx+4,y+2,Math.max(1,wd-9),2);xx+=wd}y+=h}speck(x,N,2200)}),
    // snow: white with soft blue-grey hollows and a few glints
    snow:H.tex(128,function(x,N){x.fillStyle='#f2f5f8';x.fillRect(0,0,N,N);for(var k=0;k<40;k++){var cx=r()*N,cy=r()*N,rad=6+r()*18,g=x.createRadialGradient(cx,cy,0,cx,cy,rad);g.addColorStop(0,'rgba(190,207,224,0.38)');g.addColorStop(1,'rgba(190,207,224,0)');x.fillStyle=g;x.fillRect(cx-rad,cy-rad,rad*2,rad*2)}
      for(k=0;k<260;k++){x.fillStyle='rgba(255,255,255,'+(0.5+r()*0.5)+')';x.fillRect(r()*N,r()*N,1,1)}}),
    // the cracks that spread across a frozen grate as you work at it
    crack:canvasTex(128,128,function(x,N){x.lineCap='round';x.lineJoin='round';for(var k=0;k<10;k++){var a=k/10*6.283+r()*0.5,px=N/2,py=N/2,pts=[[px,py]];for(var s=0;s<7;s++){a+=(r()-0.5)*0.9;var l=5+r()*7;px+=Math.cos(a)*l;py+=Math.sin(a)*l;pts.push([px,py])}
        [['rgba(30,50,66,0.8)',2.6],['rgba(255,255,255,0.95)',1]].forEach(function(st){x.strokeStyle=st[0];x.lineWidth=st[1];x.beginPath();pts.forEach(function(p,j){if(j)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1])});x.stroke()})}}),
    halo:glowDot('rgba(255,236,190,1)','rgba(255,186,104,0.5)','rgba(255,150,70,0)'),
    puff:glowDot('rgba(255,255,255,0.9)','rgba(255,255,255,0.45)','rgba(255,255,255,0)')};
  TX.stone.repeat.set(0.45,0.45);   // (the batches map 0.8 of a tile to a metre: this makes the stones 10 to 25 cm high)
  return TX}
// a fir under snow: dark tiers, each with snow lying on its upper side
function fir(Bp,X,H,x,y,z,h,r){var g=ug().cone,tr=h*0.3;Bp.cyl(x,y-0.2,z,Math.max(0.06,h*0.03),h*0.3,0x4a3a2c);
  for(var k=0;k<4;k++){var t=k/4,ty=y+h*(0.16+t*0.6),rr=tr*(1-t*0.66),th=h*(0.34-t*0.04),a=r()*3;put(Bp,H,g,x,ty,z,rr,th,rr,a,H.shade(0x22362a,0.8+r()*0.35));put(X.snow,H,g,x,ty+th*0.24,z,rr*0.84,th*0.6,rr*0.84,a+0.4,0xffffff)}}
// a lantern: an iron frame round a warm light, with a glow round it
function lantern(B,X,x,y,z,big){var k,f=0x1d2125;B.plain.box(x-0.12,y-0.17,z-0.12,x+0.12,y-0.13,z+0.12,f);B.plain.box(x-0.12,y+0.12,z-0.12,x+0.12,y+0.16,z+0.12,f);
  for(k=0;k<4;k++){var px=x+(k&1?0.1:-0.1),pz=z+(k&2?0.1:-0.1);B.plain.box(px-0.016,y-0.13,pz-0.016,px+0.016,y+0.12,pz+0.016,f)}
  X.glow.box(x-0.09,y-0.13,z-0.09,x+0.09,y+0.12,z+0.09,0xffd590);B.plain.cone(x,y+0.16,z,0.13,0.1,f);X.snow.box(x-0.1,y+0.25,z-0.1,x+0.1,y+0.29,z+0.1,0xffffff);X.halos.push([x,y,z,big?1:0])}
// a snow pole by a fell road, banded so the plough can find the road
function snowPole(B,x,gy,z){for(var k=0;k<4;k++)B.plain.box(x-0.035,gy+k*0.4,z-0.035,x+0.035,gy+(k+1)*0.4,z+0.035,k%2?0x1b1d20:0xf2efe6);B.plain.box(x-0.04,gy+1.6,z-0.04,x+0.04,gy+1.72,z+0.04,0xd8362b)}

// ---------------------------------------------------------------- the kinds of wall the jobs use
function dryStone(B,b,H,r){var X=lk(H),w=CW,lx=(b.x1-b.x0)>=(b.z1-b.z0),len=lx?b.x1-b.x0:b.z1-b.z0,wd=lx?b.z1-b.z0:b.x1-b.x0,h=b.y1-b.y0-0.6,n=Math.max(1,Math.round(len/0.5)),sl=len/n,k,q;
  function bx(Bt,a0,a1,y0,y1,t0,t1,col){if(lx)Bt.box(b.x0+a0,y0,b.z0+t0,b.x0+a1,y1,b.z0+t1,col);else Bt.box(b.x0+t0,y0,b.z0+a0,b.x0+t1,y1,b.z0+a1,col)}
  for(k=0;k<n;k++){var a=k*sl,e=a+sl,m=(a+e)/2,gy=w?(lx?w.groundAt(b.x0+m,(b.z0+b.z1)/2):w.groundAt((b.x0+b.x1)/2,b.z0+m)):b.y0+0.6,top=gy+h;
    bx(X.stone,a,e,gy-0.45,top-0.1,0,wd,H.shade(0xf4efe6,0.86+r()*0.18));
    for(q=0;q<2;q++){var c0=a+q*sl/2+0.03;bx(X.stone,c0,c0+sl/2-0.06,top-0.1,top+0.04+r()*0.05,0.06,wd-0.06,H.shade(0xe6e1d6,0.78+r()*0.22))}   // cope stones set on edge
    var sh=0.05+r()*0.04;bx(X.snow,a-0.005,e+0.005,top-0.02,top+sh,-0.03,wd+0.03,0xffffff);bx(X.snow,a+0.03,e-0.03,top+sh-0.01,top+sh+0.035,0.06,wd-0.06,0xffffff)}}   // and snow along the top
function kerbStone(B,b,H){var X=lk(H),gy=CW?CW.groundAt((b.x0+b.x1)/2,(b.z0+b.z1)/2):b.y0+0.6;X.stone.box(b.x0,gy-0.3,b.z0,b.x1,b.y1,b.z1,0xe4dfd5);X.snow.box(b.x0-0.01,b.y1-0.01,b.z0-0.01,b.x1+0.01,b.y1+0.035,b.z1+0.01,0xffffff)}
// a stone building under snow: walls, a snowy roof with the slates showing at the eaves and icicles under them, chimneys.
// Returns helpers to put windows and doors on its faces ('n','s','e','w').
function building(B,b,H,r,o){var X=lk(H),x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y1=b.y1,gy=b.y0+0.6,sc=H.shade(0xf3eee5,0.9+r()*0.1),ov=0.3,ax=o.ridge==='x',rh=o.rh;
  X.stone.box(x0,b.y0,z0,x1,y1,z1,sc);
  if(rh>0){X.snow.pitch(x0-ov,z0-ov,x1+ov,z1+ov,y1,rh,0xffffff,X.stone,sc,ax?'x':'z');
    var e0=ax?x0-ov:z0-ov,e1=ax?x1+ov:z1+ov;
    [ax?z0-ov:x0-ov,ax?z1+ov:x1+ov].forEach(function(ed,si){var s=si?1:-1;
      if(ax)B.plain.box(e0,y1-0.1,Math.min(ed,ed-s*0.14),e1,y1+0.01,Math.max(ed,ed-s*0.14),0x2d3237);else B.plain.box(Math.min(ed,ed-s*0.14),y1-0.1,e0,Math.max(ed,ed-s*0.14),y1+0.01,e1,0x2d3237);
      if(o.noIce)return;
      for(var t=e0+0.12;t<e1-0.1;t+=0.16+r()*0.22){var len=0.05+Math.pow(r(),2)*0.5,px=ax?t:ed,pz=ax?ed:t;put(B.glass,H,ug().ici,px,y1-0.09,pz,0.022+len*0.04,len,0.022+len*0.04,0,0xcfe6f2);if(len>0.2&&X.drips.length<160)X.drips.push([px,y1-0.09-len,pz])}})}
  (o.chim||[]).forEach(function(c){var top=y1+rh+0.6;X.stone.box(c[0]-0.32,y1+rh*0.35,c[1]-0.28,c[0]+0.32,top,c[1]+0.28,H.shade(sc,0.95));X.snow.box(c[0]-0.35,top,c[1]-0.31,c[0]+0.35,top+0.08,c[1]+0.31,0xffffff);B.plain.cyl(c[0]+0.1,top+0.08,c[1],0.08,0.24,0x8e5a42)});
  function fbox(side,a0,a1,ya,yb,d0,d1,Bt,col){if(side==='s')Bt.box(a0,ya,z1+d0,a1,yb,z1+d1,col);else if(side==='n')Bt.box(a0,ya,z0-d1,a1,yb,z0-d0,col);else if(side==='e')Bt.box(x1+d0,ya,a0,x1+d1,yb,a1,col);else Bt.box(x0-d1,ya,a0,x0-d0,yb,a1,col)}
  function win(side,a,ya,ww,wh,lit){var t=0.08,fr=0xd9d3c5,gc=lit?H.shade(0xffc46c,0.8+r()*0.3):0x25313b;
    fbox(side,a,a+ww,ya,ya+wh,-0.02,0.015,lit?X.glow:B.glass,gc);if(lit&&side==='s')X.lit.push([a,ya,z1+0.015,ww,wh,gc]);   // (the inn's puddles mirror the lit ones)
    fbox(side,a-t,a+ww+t,ya-t,ya,0,0.09,B.plain,fr);fbox(side,a-t,a+ww+t,ya+wh,ya+wh+t,0,0.09,B.plain,fr);fbox(side,a-t,a,ya,ya+wh,0,0.09,B.plain,fr);fbox(side,a+ww,a+ww+t,ya,ya+wh,0,0.09,B.plain,fr);
    fbox(side,a+ww/2-0.022,a+ww/2+0.022,ya,ya+wh,0.015,0.05,B.plain,0x2c3035);fbox(side,a,a+ww,ya+wh*0.52-0.022,ya+wh*0.52+0.022,0.015,0.05,B.plain,0x2c3035);
    fbox(side,a-0.13,a+ww+0.13,ya-t-0.07,ya-t,0,0.17,B.plain,0xcdc6b7);fbox(side,a-0.11,a+ww+0.11,ya-t,ya-t+0.045,0.01,0.16,X.snow,0xffffff)}
  function door(side,a,wd,hd,col,y){var yb=y==null?gy:y;fbox(side,a,a+wd,yb,yb+hd,0,0.05,B.plain,col);fbox(side,a-0.1,a+wd+0.1,yb+hd,yb+hd+0.13,0,0.1,B.plain,0xd9d3c5);fbox(side,a-0.1,a,yb,yb+hd,0,0.1,B.plain,0xd9d3c5);fbox(side,a+wd,a+wd+0.1,yb,yb+hd,0,0.1,B.plain,0xd9d3c5);fbox(side,a+wd-0.2,a+wd-0.14,yb+hd*0.48,yb+hd*0.52,0.05,0.09,B.plain,0xc9a64a)}
  return{fbox:fbox,win:win,door:door,gy:gy,sc:sc,X:X,y1:y1,rh:rh}}
// a small bell-cote standing on a roof or a gable
function bellcote(B,X,H,x,y,z,sc,ridge){X.stone.box(x-0.4,y,z-0.4,x+0.4,y+1.1,z+0.4,sc);
  if(ridge==='x')B.plain.box(x-0.42,y+0.45,z-0.2,x+0.42,y+0.95,z+0.2,0x14171a);else B.plain.box(x-0.2,y+0.45,z-0.42,x+0.2,y+0.95,z+0.42,0x14171a);
  B.plain.cone(x,y+0.5,z,0.16,0.32,0x6a5530);X.snow.pitch(x-0.52,z-0.52,x+0.52,z+0.52,y+1.1,0.4,0xffffff,X.stone,sc,ridge)}
if(root.EWLook){var KL=root.EWLook;
  KL.kind('thaw_drystone',dryStone);
  KL.kind('thaw_kerb',kerbStone);
  // the chapel: tall lancet windows, lit for the morning service, and a bell-cote on the west gable
  KL.kind('thaw_chapel',function(B,b,H,r){var o=building(B,b,H,r,{ridge:'x',rh:3.4}),gy=o.gy;
    [3.3,4.8,10.7,12.2].forEach(function(x){o.win('n',x,gy+1.5,0.5,2.0,true);o.fbox('n',x+0.1,x+0.4,gy+3.5,gy+3.75,0,0.09,B.plain,0xd9d3c5)});
    o.win('e',26.2,gy+1.8,0.5,1.8,true);o.win('e',27.8,gy+1.8,0.5,1.8,false);
    bellcote(B,o.X,H,b.x0+0.05,o.y1+o.rh-0.35,(b.z0+b.z1)/2,o.sc,'z');
    o.X.stone.box(b.x1-0.05,o.y1+o.rh-0.1,26.7,b.x1+0.1,o.y1+o.rh+0.8,26.82,o.sc);o.X.stone.box(b.x1-0.05,o.y1+o.rh+0.4,26.45,b.x1+0.1,o.y1+o.rh+0.52,27.07,o.sc);   // a cross on the east gable
    o.door('n',7.4,1.2,2.15,0x4a3122)});
  // the porch: two stone sides under one snowy roof
  KL.kind('thaw_porch',function(B,b,H,r){var X=lk(H),sc=0xece7de;X.stone.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,sc);
    if(b.x0<7)X.snow.pitch(b.x0-0.25,b.z0-0.3,b.x0+3.25,b.z1+0.05,b.y1,1.1,0xffffff,X.stone,sc,'z')});
  // the school: tall Victorian windows, a bell-cote on the ridge, two chimneys
  KL.kind('thaw_school',function(B,b,H,r){var o=building(B,b,H,r,{ridge:'x',rh:2.7,chim:[[2.6,3],[15,3]]}),gy=o.gy;
    [0.8,3.05,5.3,7.55,11.4,13.65,15.9].forEach(function(x){o.win('s',x,gy+0.85,0.95,1.95,false)});   // (broad day: no lights on)
    o.door('s',9.25,1.2,2.25,0x2f5a46);o.fbox('s',9.0,10.7,gy+2.5,gy+2.62,0,0.75,B.plain,0x3b4248);o.fbox('s',8.98,10.72,gy+2.62,gy+2.7,0,0.77,o.X.snow,0xffffff);
    bellcote(B,o.X,H,8.75,o.y1+o.rh-0.25,3,o.sc,'z')});   // (its openings face the yard)
  // the boiler house: stone walls; the room gets a low snowy roof and a lintel over its door
  KL.kind('thaw_boiler',function(B,b,H,r){var X=lk(H),sc=0xe9e4da;X.stone.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,sc);
    if(b.x0===17.5)X.snow.box(b.x0-0.05,b.y1,b.z0-0.05,b.x1+0.05,b.y1+0.12,b.z1+0.05,0xffffff);
    if(b.x0===18.5&&b.z0===0){X.snow.pitch(18.3,-0.25,23.7,5.75,b.y1,0.7,0xffffff,X.stone,sc,'x');X.stone.box(20.5,b.y0+0.6+0.17+2.2,5.0,21.5,b.y1,5.5,sc)}});
  // a cottage on the green: door and windows facing the beck
  KL.kind('thaw_cottage',function(B,b,H,r){var o=building(B,b,H,r,{ridge:'z',rh:2.0,chim:[[(b.x0+b.x1)/2,b.z0+0.5]]}),gy=o.gy,zm=(b.z0+b.z1)/2;
    o.door('e',zm-0.45,0.9,2.0,[0x2f6f6a,0x8c2f2a,0x2e4a78][Math.floor(r()*3)]);o.win('e',b.z0+0.5,gy+1.0,0.9,1.1,r()<0.6);o.win('e',b.z1-1.4,gy+1.0,0.9,1.1,r()<0.6);
    o.win('e',b.z0+0.5,gy+3.0,0.8,0.9,r()<0.4);o.win('e',b.z1-1.3,gy+3.0,0.8,0.9,r()<0.4)});
  // the inn: two rows of lit windows, a porch over the door with a lantern each side, and the cellar door down in its well
  KL.kind('thaw_inn',function(B,b,H,r){var o=building(B,b,H,r,{ridge:'x',rh:2.8,chim:[[4.5,3],[11.5,3],[19.5,3]]}),gy=o.gy,X=o.X;
    [3.6,8.6,10.6,16.0,18.0,19.6].forEach(function(x){o.win('s',x,gy+1.0,1.0,1.3,r()<0.85)});
    [3.6,5.7,7.8,9.9,12.0,14.1,16.2,18.3].forEach(function(x){o.win('s',x,gy+3.7,1.0,1.15,r()<0.7)});
    o.door('s',12.9,1.2,2.2,0x3b2a1e);o.fbox('s',12.5,14.5,gy+2.45,gy+2.57,0,0.9,B.plain,0x3b4248);o.fbox('s',12.48,14.52,gy+2.57,gy+2.66,0,0.92,X.snow,0xffffff);
    lantern(B,X,12.55,gy+2.05,6.25,true);lantern(B,X,14.45,gy+2.05,6.25,true);
    o.door('s',5.4,1.2,1.85,0x34261b,-1.05)});
  // the barn: big timber doors under a lantern
  KL.kind('thaw_barn',function(B,b,H,r){var o=building(B,b,H,r,{ridge:'x',rh:2.4}),gy=o.gy,X=o.X;
    o.fbox('s',24.9,27.1,gy,gy+2.8,0,0.06,B.wood,0x5d3f28);o.fbox('s',25.98,26.02,gy,gy+2.8,0.06,0.08,B.plain,0x2b2f33);
    [[24.95,26.0],[26.05,27.05]].forEach(function(p){o.fbox('s',p[0],p[1],gy+1.3,gy+1.45,0.06,0.09,B.wood,0x4b3220)});
    o.win('s',22.8,gy+2.6,0.7,0.7,true);lantern(B,X,26.0,gy+3.15,7.25,false)});
  // ice chunks off a grate or a dam, and branches snapped off the firs by the weight of snow
  // (each corner moves by a function of where it is, so the faces that share it stay joined)
  KL.debrisKind(5,{geo:function(){var g=new root.THREE.IcosahedronGeometry(0.15,0),p=g.attributes.position;for(var k=0;k<p.count;k++){var x=p.getX(k),y=p.getY(k),z=p.getZ(k),j=Math.sin(x*91.7+y*37.3+z*53.1);
      p.setXYZ(k,x*(1.05+0.25*j),y*0.45,z*(1.05-0.2*j))}g.computeVertexNormals();return g},
    cols:[0xdcecf5,0xc9e2f0,0xeef6fb,0xb7d3e4],lift:0.035,scale:1,shadow:true});
  KL.debrisKind(6,{geo:function(){var P=[],k;function tri(a,b,c){P.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])}
      tri([-0.3,0.01,-0.012],[0.3,0.01,-0.012],[0.3,0.01,0.012]);tri([-0.3,0.01,-0.012],[0.3,0.01,0.012],[-0.3,0.01,0.012]);
      for(k=0;k<7;k++){var x=-0.25+k*0.075,l=0.16-Math.abs(k-3)*0.025;tri([x,0.012,0],[x+0.05,0.02,l],[x+0.09,0.012,0]);tri([x,0.012,0],[x+0.09,0.012,0],[x+0.05,0.02,-l])}
      var g=new root.THREE.BufferGeometry();g.setAttribute('position',new root.THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g},
    cols:[0x2f4a33,0x3b5a3a,0x2a3f2c],lift:0.02,scale:1,shadow:false});
  // the ice bar: a long steel bar with a chisel end, a red band of tape where you grip it
  KL.toolModel('thaw_icebar',function(k){var T3=k.THREE,g=new T3.Group(),a=new T3.Vector3(0.34,-0.38,-0.3),b=new T3.Vector3(0.02,-0.74,-1.38),d=new T3.Vector3().subVectors(b,a).normalize();
    g.add(k.rod(a.clone().addScaledVector(d,-0.1),b,0.016,0.016,k.steel));
    var hd=new T3.Group();hd.position.copy(b);hd.quaternion.setFromUnitVectors(new T3.Vector3(0,0,-1),d);hd.add(k.box(0.055,0.012,0.13,k.steel,0,0,-0.05));hd.add(k.box(0.036,0.036,0.05,k.dark,0,0,0.05));g.add(hd);
    g.add(k.rod(a.clone().addScaledVector(d,0.2),a.clone().addScaledVector(d,0.27),0.0185,0.0185,k.L(0xc8362b)));
    g.add(k.grip(a.clone().addScaledVector(d,0.05),d,new T3.Vector3(0.6,-0.85,0.12),false));g.add(k.grip(a.clone().addScaledVector(d,0.42),d,new T3.Vector3(-0.38,-0.9,-0.12),true));return g});
  // the snow shovel: a wide blue scoop; a heap of snow rides on it while you carry a load
  KL.toolModel('thaw_shovel',function(k){return k.pole(function(h){var bl=k.L(0x2f6fb0);h.add(k.box(0.5,0.012,0.38,bl,0,-0.01,-0.17));h.add(k.box(0.5,0.11,0.012,bl,0,0.045,0.02));
    h.add(k.box(0.012,0.07,0.38,bl,-0.25,0.025,-0.17));h.add(k.box(0.012,0.07,0.38,bl,0.25,0.025,-0.17));h.add(k.box(0.5,0.008,0.024,k.steel,0,-0.014,-0.36));
    var heap=k.ball(0.21,0.085,0.16,k.L(0xf4f7fa),0,0.05,-0.16);heap.userData.keep=true;HEAP=heap;h.add(heap)},1.1)});
}

// ---------------------------------------------------------------- the snow itself, drawn from the simulation
// One mesh over the whole map with a vertex at every cell centre (the ground's own grid): a snowy cell's vertex sits on
// top of its snow, a bare one a little below the ground, so drifts round off into the ground at their edges and the
// rest is hidden under it. Redrawn when the snow changes (the thaw, a shovel); wet snow goes grey, packed snow duller.
// cv: the thin cover (drawn the same way, a couple of centimetres deep); ap: the apron round the map, whose inner edge
// follows the snow at the map's edge so the two meet without a step; tc: the ground's own colours.
function snowLayer(w,grp,opt,tx,cv,ap,tc){var THREE=root.THREE,S=w.S,W=w.W,Hh=w.H,n=S.n,th=w.thaw,i,x,z,q=0,edge=[],SC3=[0,0,0];
  for(z=0;z<Hh;z++)for(x=0;x<W;x++)if(x===0||z===0||x===W-1||z===Hh-1)edge.push(z*W+x);
  var pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),idx=new Uint32Array((W-1)*(Hh-1)*6),hy=new Float32Array(n),on=new Uint8Array(n);
  for(z=0;z<Hh;z++)for(x=0;x<W;x++){i=z*W+x;pos[i*3]=(x+0.5)*CS;pos[i*3+2]=(z+0.5)*CS;uv[i*2]=x*0.21;uv[i*2+1]=z*0.21}
  for(z=0;z<Hh-1;z++)for(x=0;x<W-1;x++){i=z*W+x;idx[q++]=i;idx[q++]=i+W;idx[q++]=i+1;idx[q++]=i+1;idx[q++]=i+W;idx[q++]=i+W+1}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
  var mat=new THREE.MeshLambertMaterial({vertexColors:true,map:tx.snow});if(opt.clip)mat.clippingPlanes=[opt.clip];
  var m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;grp.add(m);
  function refresh(){var sn=th.sn,pk=th.pk,d=S.d,gg=S.g,cov=cv?cv.cov:null;
    for(i=0;i<n;i++){var h=sn[i]>0?sn[i]:cov?cov[i]:0;on[i]=h>0?1:0;hy[i]=gg[i]+h}
    // a bare vertex next to snow sits only just under the ground, so the snow feathers out over half a cell
    for(z=0;z<Hh;z++)for(x=0;x<W;x++){i=z*W+x;if(on[i])continue;hy[i]=gg[i]-((x>0&&on[i-1])||(x<W-1&&on[i+1])||(z>0&&on[i-W])||(z<Hh-1&&on[i+W])?0.012:0.07)}
    for(z=0;z<Hh;z++)for(x=0;x<W;x++){i=z*W+x;var hh=sn[i],c0=cov?cov[i]:0;pos[i*3+1]=hy[i];
      var nx=hy[x>0?i-1:i]-hy[x<W-1?i+1:i],nz=hy[z>0?i-W:i]-hy[z<Hh-1?i+W:i],ny=2*CS,l=Math.sqrt(nx*nx+ny*ny+nz*nz);nor[i*3]=nx/l;nor[i*3+1]=ny/l;nor[i*3+2]=nz/l;
      if(hh>0||c0>0){var wet=Math.min(1,Math.max(d[i],x>0?d[i-1]:0,x<W-1?d[i+1]:0,z>0?d[i-W]:0,z<Hh-1?d[i+W]:0)*25),thin=hh>0?1-Math.min(1,hh/0.12):0.3,c=pk[i]?0.9:1;
        col[i*3]=c*(1-0.24*wet-0.2*thin)*0.97;col[i*3+1]=c*(1-0.19*wet-0.16*thin)*0.985;col[i*3+2]=c*(1-0.11*wet-0.09*thin)}
      else{col[i*3]=0.72;col[i*3+1]=0.76;col[i*3+2]=0.8}}
    g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true;g.attributes.color.needsUpdate=true;
    if(ap){for(var k=0;k<edge.length;k++){i=edge[k];if(on[i]){SC3[0]=col[i*3]*0.95;SC3[1]=col[i*3+1]*0.95;SC3[2]=col[i*3+2]*0.97}else{SC3[0]=tc[i*3];SC3[1]=tc[i*3+1];SC3[2]=tc[i*3+2]}ap.set(i,on[i]?hy[i]:gg[i],SC3)}ap.done()}}
  refresh();var ver=-1,shVer=-1,shT=0;function vs(){return th.ver*7+(cv?cv.ver:0)}ver=shVer=vs();
  return{update:function(dt,api){var v=vs();if(v!==ver){ver=v;refresh()}shT+=dt;if(shVer!==ver&&shT>3){shT=0;shVer=ver;api.shadows()}},now:function(api){ver=vs();refresh();shT=0;shVer=ver;api.shadows()}}}

// A thin cover of snow on the ground round the drifts, for the look only (the water and the player do not feel it): it
// goes in patches as the thaw comes on, wherever water runs over it, and where the ground is dug. fn(x,z,i) gives each
// cell its share of the thaw it lasts until (0..1), or -1 for none. cov[i] is its depth (metres), drawn by snowLayer.
function coverLayer(w,fn){var S=w.S,cov=new Float32Array(S.n),cells=[],u=[],g0=[],t=0;
  for(var i=0;i<S.n;i++){if(S.solid[i]||S.d[i]>0.003||w.thaw.sn[i]>0)continue;var v=fn(w.cx(i),w.cz(i),i);if(!(v>=0))continue;cells.push(i);u.push(v);g0.push(S.g[i]);cov[i]=0.015+0.02*World.vnoise(w.cx(i)*1.7,w.cz(i)*1.7,11)}
  var o={cov:cov,ver:0,update:function(dt,p){t-=dt;if(t>0)return;t=0.4;for(var k=0;k<cells.length;k++){var i=cells[k];if(!cov[i])continue;
      if(u[k]<p||S.d[i]>0.003||Math.abs(S.g[i]-g0[k])>0.01||w.thaw.sn[i]>0){cov[i]=0;o.ver++}}}};   // (any water shows through; snow shovelled onto it takes over)
  return o}

// The iced grates: the grate (models.js only draws the drains the world has at the start), a plate of ice over it that
// cracks as you work at it, and a whirlpool once it runs.
function iceGrates(w,H,B,grp,opt,tx){var THREE=root.THREE,S=w.S,out=[];
  var iceM=new THREE.MeshPhongMaterial({color:0xd5e9f3,shininess:70,specular:0x9fb6c4,transparent:true,opacity:0.93});if(opt.clip)iceM.clippingPlanes=[opt.clip];
  w.fixtures.forEach(function(f){if(f.kind!=='thaw_ice')return;var d=f.data.d,gy=S.g[d.i],h=0.38,k;
    B.plain.box(d.x-h-0.05,gy-0.02,d.z-h-0.05,d.x+h+0.05,gy+0.016,d.z+h+0.05,0x3a4045);B.plain.box(d.x-h,gy-0.3,d.z-h,d.x+h,gy+0.017,d.z+h,0x07090a);
    for(k=0;k<6;k++){var bx=d.x-h+0.05+k*(h*2-0.1)/5;B.plain.box(bx-0.025,gy+0.012,d.z-h,bx+0.025,gy+0.034,d.z+h,0x596268)}
    // the plate sits just proud of the highest ground under it (a grate is often in a dip, on a cambered road)
    var top=gy;for(k=0;k<8;k++)top=Math.max(top,w.groundAt(d.x+Math.cos(k*0.785)*0.6,d.z+Math.sin(k*0.785)*0.6));var py=top+0.025-0.1;
    var plate=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.7,0.2,13),iceM);plate.position.set(d.x,py,d.z);plate.rotation.y=d.x*1.7+d.z;plate.scale.set(1,1,0.85);plate.receiveShadow=true;grp.add(plate);
    var crM=new THREE.MeshBasicMaterial({map:tx.crack,transparent:true,opacity:0,depthWrite:false});if(opt.clip)crM.clippingPlanes=[opt.clip];
    var cr=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),crM);cr.rotation.x=-Math.PI/2;cr.position.set(d.x,top+0.03,d.z);cr.renderOrder=7;grp.add(cr);
    var sw=new THREE.Mesh(new THREE.RingGeometry(0.08,1.05,28,1),new THREE.MeshBasicMaterial({map:H.swirlTex,transparent:true,opacity:0,depthWrite:false}));sw.rotation.x=-Math.PI/2;sw.position.set(d.x,gy,d.z);sw.renderOrder=6;sw.visible=false;grp.add(sw);
    out.push({f:f,d:d,plate:plate,cr:cr,sw:sw,gy:gy,py:py,c:0})});
  return{list:out,update:function(dt){for(var k=0;k<out.length;k++){var o=out[k],f=o.f,d=o.d;
      if(f.state){if(o.plate.visible){o.plate.visible=false;o.cr.visible=false;o.sw.visible=true}var dep=S.d[d.i];o.sw.position.y=o.gy+Math.max(0.03,dep*0.45+0.004);o.sw.rotation.z-=dt*(2.5+d.flow*45);o.sw.material.opacity=Math.min(0.9,Math.max(0,d.flow*11))*(dep>0.015?1:0);var ss=0.6+Math.min(1,d.flow*5)*0.6;o.sw.scale.set(ss,ss,1)}
      else{o.c+=(Math.min(1,(f.data.crack||0)/5)-o.c)*Math.min(1,dt*8);o.cr.material.opacity=o.c*0.95;o.cr.scale.setScalar(0.45+o.c*0.6);if(f.data.hit>0){f.data.hit-=dt;o.plate.position.y=o.py+Math.sin(f.data.hit*90)*0.006}}}}}}

// Breath in the cold air, and meltwater dripping off the icicles near you
function airFx(w,grp,tx,drips){var THREE=root.THREE,N=24,P=new Float32Array(N*3),V=new Float32Array(N*3),C=new Float32Array(N*4),Lf=new Float32Array(N),k=0,next=1.5,dripT=0.5,j;
  for(j=0;j<N;j++)P[j*3+1]=-99;
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,4));
  var pts=new THREE.Points(g,new THREE.PointsMaterial({size:0.13,map:tx.puff,vertexColors:true,transparent:true,depthWrite:false}));pts.frustumCulled=false;pts.renderOrder=8;grp.add(pts);
  return{update:function(dt,api){var c=api.camera.position,pl=api.pl,T0=temp(w),q;
    next-=dt;if(next<=0&&T0<5){next=2.8+Math.random()*2.2;var fx=-Math.sin(pl.yaw),fz=-Math.cos(pl.yaw);
      for(q=0;q<5;q++){j=k;k=(k+1)%N;P[j*3]=c.x+fx*0.5+(Math.random()-0.5)*0.05;P[j*3+1]=c.y-0.3+(Math.random()-0.5)*0.04;P[j*3+2]=c.z+fz*0.5+(Math.random()-0.5)*0.05;
        V[j*3]=fx*(0.35+Math.random()*0.2)+(Math.random()-0.5)*0.1;V[j*3+1]=0.05+Math.random()*0.06;V[j*3+2]=fz*(0.35+Math.random()*0.2)+(Math.random()-0.5)*0.1;Lf[j]=1.1+Math.random()*0.6-q*0.08}}
    for(j=0;j<N;j++){if(Lf[j]<=0){C[j*4+3]=0;continue}Lf[j]-=dt;P[j*3]+=V[j*3]*dt;P[j*3+1]+=V[j*3+1]*dt;P[j*3+2]+=V[j*3+2]*dt;V[j*3]*=1-dt*0.8;V[j*3+2]*=1-dt*0.8;C[j*4]=C[j*4+1]=C[j*4+2]=1;C[j*4+3]=Math.min(1,Math.max(0,Lf[j])*1.2)*0.14*(1-clamp(T0,0,5)/6)}
    g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
    if(drips.length&&T0>0.3){dripT-=dt*Math.min(1,T0/3);if(dripT<=0){dripT=0.2+Math.random()*0.45;var dp=drips[(Math.random()*drips.length)|0],dx=dp[0]-c.x,dz=dp[2]-c.z,q2=dx*dx+dz*dz;
      if(q2<220){api.drop(dp[0],dp[1],dp[2],0,-0.4,0,1.4);if(q2<40&&Math.random()<0.5)api.sfx('thaw_drip',0.6/(1+q2*0.08))}}}}}}

// The fells: one ring of snowy hills round the whole map, rock showing on the steep bits, fading into the weather
function fellMesh(w,grp,opt,bg){var THREE=root.THREE,cx=w.def.w/2,cz=w.def.h/2,NA=96,NR=9,R0=Math.max(w.def.w,w.def.h)*0.5+52,R1=300,pos=[],col=[],idx=[],vn=World.vnoise,s=w.def.seed||3,ai,ri;
  for(ri=0;ri<NR;ri++){var u=ri/(NR-1),rr=R0+(R1-R0)*Math.pow(u,1.4);
    for(ai=0;ai<=NA;ai++){var a=ai/NA*6.283,ca=Math.cos(a),sa=Math.sin(a),x=cx+ca*rr,z=cz+sa*rr,ridge=vn(ca*2.2+5,sa*2.2+5,s)*0.65+vn(ca*6+9,sa*6+9,s+1)*0.35,
        hgt=ri===0?-0.08:(6+78*ridge*ridge)*Math.pow(Math.min(1,u*1.5),1.3)+5*vn(x*0.05,z*0.05,s+2)*u;
      pos.push(x,bg+hgt,z);var rock=Math.max(0,vn(x*0.035,z*0.035,s+3)-0.52)*2.4*Math.min(1,u*2.5),c=1-rock*0.58;col.push(0.91*c+0.06*rock,0.93*c+0.05*rock,0.97*c+0.04*rock)}}
  for(ri=0;ri<NR-1;ri++)for(ai=0;ai<NA;ai++){var a0=ri*(NA+1)+ai,b0=a0+NA+1;idx.push(a0,a0+1,b0,a0+1,b0+1,b0)}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));if(opt.clip)m.material.clippingPlanes=[opt.clip];m.frustumCulled=false;grp.add(m);return m}

// The ground just beyond the map's edge: from each edge cell out A metres, sloping to the snowfields at bg (or, where
// keep(i,side) gives a height, carrying on to it: a beck or a road leaving the map). Drawn with the ground's own material.
function apron(w,L,grp,opt,bg,A,keep){var THREE=root.THREE,S=w.S,W=w.W,Hh=w.H,tc=L.tg.attributes.color.array,pos=[],col=[],idx=[],at={},SN=[0.9,0.92,0.95],k;
  function strip(cells,ox,oz,side){var base=pos.length/3;cells.forEach(function(i){var x=w.cx(i),z=w.cz(i),gy=S.g[i],kp=keep?keep(i,side):null;(at[i]=at[i]||[]).push(pos.length/3);
      pos.push(x,gy,z,x+ox*A,kp!=null?kp:bg,z+oz*A);col.push(tc[i*3],tc[i*3+1],tc[i*3+2]);if(kp!=null)col.push(tc[i*3],tc[i*3+1],tc[i*3+2]);else col.push(SN[0],SN[1],SN[2])});
    for(k=0;k<cells.length-1;k++){var a=base+k*2;tri(a,a+2,a+1);tri(a+1,a+2,a+3)}}
  function tri(a,b,c){var ax=pos[b*3]-pos[a*3],az=pos[b*3+2]-pos[a*3+2],bx=pos[c*3]-pos[a*3],bz=pos[c*3+2]-pos[a*3+2];if(az*bx-ax*bz>0)idx.push(a,b,c);else idx.push(a,c,b)}
  var N=[],Sx=[],E=[],Wc=[];for(k=0;k<W;k++){N.push(k);Sx.push((Hh-1)*W+k)}for(k=0;k<Hh;k++){Wc.push(k*W);E.push(k*W+W-1)}
  strip(N,0,-1,'n');strip(Sx,0,1,'s');strip(Wc,-1,0,'w');strip(E,1,0,'e');
  var n=pos.length/3,z0=new Float32Array(n),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('aPat',new THREE.BufferAttribute(z0,1));g.setAttribute('aWet',new THREE.BufferAttribute(new Float32Array(n),1));g.setAttribute('aWd',new THREE.BufferAttribute(new Float32Array(n),1));g.setIndex(idx);g.computeVertexNormals();
  var m=new THREE.Mesh(g,opt.terrainMat),ca=g.attributes.color,pa=g.attributes.position;m.receiveShadow=true;m.frustumCulled=false;grp.add(m);
  // the snow at an edge cell changed: the apron's inner edge takes its height and colour (set each, then done())
  return{mesh:m,set:function(i,y,c){var a=at[i];if(!a)return;for(var j=0;j<a.length;j++){var v=a[j];pa.array[v*3+1]=y;ca.array[v*3]=c[0];ca.array[v*3+1]=c[1];ca.array[v*3+2]=c[2]}},
    done:function(){pa.needsUpdate=true;ca.needsUpdate=true}}}

// What lies round the map: snowfields (leaving gaps where the job says), firs in clumps, field walls and a farm or two
function fellsAround(o){return function(B,H,w,ao){var X=lk(H),r=H.rnd((w.def.seed||5)*31+7),dw=w.def.w,dh=w.def.h,A=14,F=150,bg=o.bg!=null?o.bg:ao.bg,col=0xe8edf1,k,j,gp=o.gaps||{};
    function strip(x0,z0,x1,z1,cut,alongX){if(!cut){B.plain.box(x0,bg-0.6,z0,x1,bg-0.02,z1,col);return}if(alongX){B.plain.box(x0,bg-0.6,z0,cut[0],bg-0.02,z1,col);B.plain.box(cut[1],bg-0.6,z0,x1,bg-0.02,z1,col)}}
    strip(-F,-F,dw+F,-A,gp.n,true);strip(-F,dh+A,dw+F,dh+F,gp.s,true);B.plain.box(-F,bg-0.6,-A,-A,bg-0.02,dh+A,col);B.plain.box(dw+A,bg-0.6,-A,dw+F,bg-0.02,dh+A,col);
    // the corners between the aprons
    [[-A,-A,0.25,0.25],[dw-0.25,-A,dw+A,0.25],[-A,dh-0.25,0.25,dh+A],[dw-0.25,dh-0.25,dw+A,dh+A]].forEach(function(c){B.plain.box(c[0],bg-0.6,c[1],c[2],bg-0.03,c[3],col)});
    var cx=ao.cx,cz=ao.cz,R=Math.max(dw,dh)*0.5+A+5;
    for(k=0;k<(o.clumps||10);k++){var a=r()*6.283,d=R+r()*34;if(o.skip&&o.skip(a)){r();r();continue}var fx=cx+Math.cos(a)*d,fz=cz+Math.sin(a)*d,nn=2+Math.floor(r()*4);for(j=0;j<nn;j++)fir(B.plain,X,H,fx+(r()-0.5)*7,bg,fz+(r()-0.5)*7,4+r()*5.5,r)}
    // field walls running off across the snow
    for(k=0;k<(o.walls||4);k++){var wa=r()*6.283;if(o.skip&&o.skip(wa))continue;var wx=cx+Math.cos(wa)*(R+2),wz=cz+Math.sin(wa)*(R+2),lx=r()<0.5,len=20+r()*30,sg=(lx?Math.cos(wa):Math.sin(wa))<0?-1:1;
      for(j=0;j<len;j+=2){var px=lx?wx+sg*j:wx,pz=lx?wz:wz+sg*j;if(px>-A-3&&px<dw+A+3&&pz>-A-3&&pz<dh+A+3)continue;   // away from the map, never across it
        X.stone.box(px,bg-0.3,pz,px+(lx?2:0.5),bg+0.85,pz+(lx?0.5:2),H.shade(0xf0ebe2,0.85+r()*0.2));X.snow.box(px-0.02,bg+0.83,pz-0.04,px+(lx?2.02:0.54),bg+0.93,pz+(lx?0.54:2.02),0xffffff)}}
    // a farm or two, their windows lit when it is dark
    for(k=0;k<(o.farms||2);k++){var fa=r()*6.283;if(o.skip&&o.skip(fa)){r();continue}var fd=R+12+r()*20,hx=cx+Math.cos(fa)*fd,hz=cz+Math.sin(fa)*fd,hw=3+r()*2,hd=2.6;
      var ob=building(B,{x0:hx-hw,x1:hx+hw,z0:hz-hd,z1:hz+hd,y0:bg-0.6,y1:bg+3.6},H,r,{ridge:'x',rh:1.9,chim:[[hx-hw+0.8,hz]],noIce:true}),fs=hz>cz?'n':'s';
      ob.win(fs,hx-hw+0.8,bg+0.9,0.9,1.0,o.lit);ob.win(fs,hx+hw-1.7,bg+0.9,0.9,1.0,o.lit);ob.door(fs,hx-0.45,0.9,1.9,0x3b4a3f)}
    if(o.extra)o.extra(B,H,w,ao,X,r)}}
// a stretch of moving water beyond the edge of the map, at the height of the water at that edge
function edgeWater(grp,opt,x0,z0,x1,z1){var THREE=root.THREE,m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),new THREE.MeshPhongMaterial({color:0x40565e,specular:0x7a8e99,shininess:80,transparent:true,opacity:0.88}));
  m.rotation.x=-Math.PI/2;m.position.set((x0+x1)/2,0,(z0+z1)/2);if(opt.clip)m.material.clippingPlanes=[opt.clip];grp.add(m);return m}

// Everything a Big Thaw job draws: the extra batches, the snow, the cover, the grates, the fells, breath and drips.
// o: {cover(x,z,i) → 0..1 or -1, progress(w) → 0..1 (how far the thaw has gone, for the cover), keep(i,side)}
function thawLook(L,w,H,B,grp,opt,o){var THREE=root.THREE,X=lk(H),tx=texes(H);LK=null;
  var stoneM=new THREE.MeshLambertMaterial({vertexColors:true,map:tx.stone}),snowM=new THREE.MeshLambertMaterial({vertexColors:true,map:tx.snow}),glowM=new THREE.MeshBasicMaterial({vertexColors:true});
  [stoneM,snowM,glowM].forEach(function(m){if(opt.clip)m.clippingPlanes=[opt.clip]});
  var ms=X.stone.mesh(stoneM),mn=X.snow.mesh(snowM),mg=X.glow.mesh(glowM);if(ms)grp.add(ms);if(mn)grp.add(mn);if(mg){mg.castShadow=false;grp.add(mg)}
  var halo=null;if(X.halos.length){var hp=[];X.halos.forEach(function(h){hp.push(h[0],h[1],h[2])});var hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));
    halo=new THREE.Points(hg,new THREE.PointsMaterial({size:1.5,map:tx.halo,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:o.halo==null?0.5:o.halo}));halo.frustumCulled=false;halo.renderOrder=9;grp.add(halo)}
  var S=w.S,bg=0,bn=0,x,z;for(x=0;x<w.W;x++){bg+=S.g[x]+S.g[(w.H-1)*w.W+x];bn+=2}for(z=0;z<w.H;z++){bg+=S.g[z*w.W]+S.g[z*w.W+w.W-1];bn+=2}bg=o.bg!=null?o.bg:bg/bn-0.04;   // (as models.js works it out for around)
  var cover=o.cover?coverLayer(w,o.cover):null;
  fellMesh(w,grp,opt,bg);var ap=apron(w,L,grp,opt,bg,14,o.keep);
  var snow=snowLayer(w,grp,opt,tx,cover,ap,L.tg.attributes.color.array),ice=iceGrates(w,H,B,grp,opt,tx),air=airFx(w,grp,tx,X.drips);
  return{X:X,tx:tx,glowM:glowM,halo:halo,snow:snow,ice:ice,bg:bg,
    update:function(dt,time,api){snow.update(dt,api);ice.update(dt);air.update(dt,api);if(cover)cover.update(dt,o.progress?o.progress(w):warm(w))}}}

// a snowman the infants built in the school yard: it slumps as it thaws
function snowman(H,grp,opt,x,gy,z){var THREE=root.THREE,g=new THREE.Group(),Wm=new THREE.MeshLambertMaterial({color:0xf4f7fa}),Dk=new THREE.MeshLambertMaterial({color:0x1d2125});
  function ball(r,y,m,px,pz){var b=new THREE.Mesh(new THREE.IcosahedronGeometry(r,2),m||Wm);b.position.set(px||0,y,pz||0);g.add(b);return b}
  ball(0.42,0.34);ball(0.3,0.92);ball(0.21,1.36);ball(0.03,1.42,Dk,-0.08,0.18);ball(0.03,1.42,Dk,0.08,0.18);[0.86,0.98,1.1].forEach(function(y){ball(0.03,y,Dk,0,0.28)});
  var nose=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.2,6),new THREE.MeshLambertMaterial({color:0xe07a1c}));nose.rotation.x=Math.PI/2;nose.position.set(0,1.35,0.27);g.add(nose);
  var sc=new THREE.Mesh(new THREE.TorusGeometry(0.2,0.05,6,14),new THREE.MeshLambertMaterial({color:0xc8362b}));sc.rotation.x=Math.PI/2;sc.position.y=1.18;g.add(sc);
  H.bake(g);g.children[0].castShadow=true;if(opt.clip)g.children[0].material.clippingPlanes=[opt.clip];g.position.set(x,gy-0.05,z);g.rotation.y=Math.PI*0.85;grp.add(g);return g}
// the ice dam: slabs of ice jammed across the narrows, one mesh (it goes when the dam breaks)
function damMesh(w,H,grp,opt){var THREE=root.THREE,f=w.fixtureById('dam'),S=w.S,g=new THREE.Group(),r=H.rnd(77),top=beckBase(BK.zd)-0.72+0.95,cols=[0xdcecf5,0xc6dfee,0xeef6fb,0xb3cfe0],k;
  for(k=0;k<52;k++){var x=f.x-2.4+r()*4.8,i=w.cell(x,BK.zd),gy=i>=0?S.g[i]:top;if(gy>top-0.08){r();r();r();r();continue}
    var sx=0.35+r()*0.6,sy=0.1+r()*0.22,sz=0.3+r()*0.55,m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshLambertMaterial({color:cols[k%4]}));
    m.position.set(x,gy+r()*(top+0.12-gy),BK.zd+(r()-0.5)*0.7);m.rotation.set((r()-0.5)*1.3,r()*3,(r()-0.5)*1.3);g.add(m)}
  H.bake(g);var mm=g.children[0];mm.material=new THREE.MeshPhongMaterial({vertexColors:true,shininess:55,specular:0x8aa3b5});if(opt.clip)mm.material.clippingPlanes=[opt.clip];mm.castShadow=true;mm.receiveShadow=true;grp.add(g);return g}
// the inn's hanging sign: painted both sides, lit from below so you can read it at night
function innSign(grp,opt,x,y,z){var THREE=root.THREE,tex=canvasTex(256,176,function(c,N,Hh){c.fillStyle='#21382c';c.fillRect(0,0,N,Hh);c.strokeStyle='#d9b45a';c.lineWidth=7;c.strokeRect(8,8,N-16,Hh-16);
    c.fillStyle='#f1e2b4';c.textAlign='center';c.textBaseline='middle';c.font='700 40px "Barlow Condensed",Arial Narrow,sans-serif';c.fillText('THE DROVERS',N/2,58,224);c.font='700 54px "Barlow Condensed",Arial Narrow,sans-serif';c.fillText('INN',N/2,116,224);
    c.strokeStyle='#d9b45a';c.lineWidth=3;c.beginPath();c.moveTo(60,88);c.lineTo(196,88);c.stroke()});
  [Math.PI/2,-Math.PI/2].forEach(function(ry){var m=new THREE.Mesh(new THREE.PlaneGeometry(1.0,0.69),new THREE.MeshBasicMaterial({map:tex,color:0xd8d0c0}));m.position.set(x+(ry>0?0.012:-0.012),y,z);m.rotation.y=ry;if(opt.clip)m.material.clippingPlanes=[opt.clip];grp.add(m)})}

// ---------------------------------------------------------------- each job's look, weather, sound and HUD line
function snowPct(w){var th=w.thaw;return th.snow0>0?Math.round(Math.min(100,th.left/th.snow0*100)):0}
function cdeg(w){return temp(w).toFixed(1)}
var CUR=null;   // the look of the job being played: the snow shovel redraws its snow straight away
function snowNow(api){if(CUR&&CUR.snow)CUR.snow.now(api)}

chapel.typeCol={0:[0.42,0.45,0.31],4:[0.25,0.26,0.28]};
chapel.around=fellsAround({clumps:11,walls:5,farms:2,lit:true});
chapel.look=function(L,w,H,B,grp,opt){var X=lk(H),gy=w.groundAt(13.45,21.5);
  // the noticeboard with the chapel's name on it, and stone gate pillars where the lane comes into the forecourt
  // (the board stands just behind the painted sign the build put at x 13.48, facing the forecourt)
  B.wood.box(13.5,gy-0.2,20.92,13.6,gy+1.95,21.0,0x3d3428);B.wood.box(13.5,gy-0.2,22.0,13.6,gy+1.95,22.08,0x3d3428);B.plain.box(13.47,gy+0.95,20.85,13.55,gy+1.75,22.15,0x2e4a3f);X.snow.pitch(13.27,20.72,13.77,22.28,gy+1.95,0.24,0xffffff,B.wood,0x3d3428,'z');
  [[2.05,18.45],[13.5,18.45]].forEach(function(p){var g0=w.groundAt(p[0]+0.22,p[1]+0.3);X.stone.box(p[0],g0-0.4,p[1],p[0]+0.45,g0+1.35,p[1]+0.6,0xeeeae2);X.snow.box(p[0]-0.04,g0+1.35,p[1]-0.04,p[0]+0.49,g0+1.45,p[1]+0.64,0xffffff)});
  lantern(B,X,2.28,w.groundAt(2.27,18.75)+1.62,18.75,false);
  var o=thawLook(L,w,H,B,grp,opt,{halo:0.3,cover:function(x,z){if(z>=19)return x<2.6||x>13.4?0.45+0.5*World.vnoise(x*0.6,z*0.6,3):-1;return x<5.5||x>=10.5?0.12+0.85*World.vnoise(x*0.55,z*0.55,2):-1}});
  CUR=o;return{update:function(dt,time,api){o.update(dt,time,api)}}};
chapel.weather=function(w){return{snow:0.2,wind:[0.5,0.25]}};
chapel.amb=function(w){return{wind:0.3+0.18*Math.sin(w.t*0.21)+0.1*Math.sin(w.t*0.77)}};
chapel.hud=function(w,api){return api.T('{c} °C · snow {p}%',{c:cdeg(w),p:snowPct(w)})};
// the chapel teaches the ice bar, a line at a time; every line can be reached whatever order you work in
chapel.guide=[
  {t:'Both gullies are frozen over. Find the one at the foot of the snow bank.',ok:function(api){var w=api.world,f=w.fixtureById('gA');return Math.hypot(api.pl.x-f.x,api.pl.z-f.z)<3.5||iced(w).some(function(q){return q.state})}},
  {t:'Hold click on the ice with the ice bar until it breaks.',tt:'Hold Use on the ice with the ice bar until it breaks.',ok:function(api){return iced(api.world).some(function(q){return q.state})}},
  {t:'Chunks of ice will jam the grate. Rake them away from it.',ok:function(api){var w=api.world;return iced(w).some(function(q){return q.state&&w.t-q.data.t>6&&q.data.d.clear>0.9})}},
  {t:function(api){return api.world.fixtureById('gA').state?'Now the other gully, down by the chapel gate.':'Now the other gully, at the foot of the snow bank.'},ok:function(api){return iced(api.world).every(function(q){return q.state})}},
  {t:'The porch drain is full of leaves. Rake it clear.',ok:function(api){var d=api.world.drainById('porch');return !!d&&d.clear>0.8}}];

school.typeCol={4:[0.27,0.28,0.3]};
school.around=fellsAround({clumps:9,walls:4,farms:2,lit:false});
school.look=function(L,w,H,B,grp,opt){var THREE=root.THREE,X=lk(H),g0=0.62;
  // the boiler, a copper pipe up from each stop tap, and the board the taps are on
  B.plain.cyl(22.3,g0,3.5,0.5,1.75,0x3c5a48);B.plain.cyl(22.3,g0+1.75,3.5,0.1,1.0,0x2c3035);B.plain.box(22.05,g0+0.6,3.99,22.55,g0+0.92,4.03,0xe0b21c);
  TAPS.forEach(function(t){B.plain.rod(t[2],g0+1.3,0.6,t[2],g0+2.55,0.6,0.026,0xb87333)});B.plain.rod(19.3,g0+2.55,0.6,22.7,g0+2.55,0.6,0.034,0xb87333);B.plain.rod(19.3,g0+2.55,0.6,19.0,g0+2.55,0.6,0.034,0xb87333);
  B.wood.box(19.15,g0+0.62,0.5,22.85,g0+1.98,0.535,0x7a5b3a);
  var lab=canvasTex(1024,80,function(c,N,Hh){c.fillStyle='#232a30';c.fillRect(0,0,N,Hh);c.fillStyle='#f1e7c8';c.font='700 46px "Barlow Condensed",Arial Narrow,sans-serif';c.textAlign='center';c.textBaseline='middle';TAPS.forEach(function(t){c.fillText(t[1],(t[2]-19.15)/3.7*N,Hh/2+2,176)})});
  // the names, painted on a strip screwed across the risers above the taps
  B.plain.box(19.15,g0+1.52,0.6,22.85,g0+1.84,0.63,0x232a30);
  var lm=new THREE.Mesh(new THREE.PlaneGeometry(3.7,0.29),new THREE.MeshBasicMaterial({map:lab}));lm.position.set(21.0,g0+1.68,0.633);if(opt.clip)lm.material.clippingPlanes=[opt.clip];grp.add(lm);
  X.glow.box(20.9,g0+2.82,1.4,21.1,g0+2.95,1.6,0xfff0c8);B.plain.rod(21,g0+2.95,1.5,21,g0+3.25,1.5,0.01,0x1d2125);
  var sm=snowman(H,grp,opt,2.4,w.groundAt(2.4,18.1),18.1);
  var o=thawLook(L,w,H,B,grp,opt,{halo:0.25,cover:function(x,z){if(z<6.6)return -1;var e=Math.min(x-0.5,23.5-x,19.5-z);if(x>15&&x<19&&z>13&&z<17)return -1;return e<1.7?0.3+0.6*World.vnoise(x*0.7,z*0.7,4)-e*0.12:-1}});
  CUR=o;return{update:function(dt,time,api){o.update(dt,time,api);var s=1-0.4*warm(w);sm.scale.set(1+(1-s)*0.3,s,1+(1-s)*0.3)}}};
school.amb=function(w){return{wind:0.12+0.08*Math.sin(w.t*0.3)}};
school.hud=function(w,api){var n=0,on=false;w.leaks.forEach(function(l){if(l.ran)n++;if(l.on)on=true});return{t:api.T('{c} °C · pipes burst: {n}',{c:cdeg(w),n:n}),warn:on}};

function beckEdge(i,side){var w=CW;if(!w||(side!=='n'&&side!=='s'))return null;var x=w.cx(i),z=w.cz(i);return Math.abs(x-beckCx(z))<1.9?w.S.g[i]:null}
beck.typeCol={0:[0.4,0.44,0.3]};
beck.around=fellsAround({clumps:12,walls:3,farms:1,lit:true,bg:1.3,gaps:{n:[beckCx(0.25)-2.1,beckCx(0.25)+2.1],s:[beckCx(23.75)-2.1,beckCx(23.75)+2.1]},
  extra:function(B,H,w,ao,X){var bn=w.S.g[w.cell(beckCx(0.25),0.25)],bs=w.S.g[w.cell(beckCx(23.75),23.75)],cn=beckCx(0.25),cs=beckCx(23.75);
    B.plain.box(cn-2.1,bn-0.6,-150,cn+2.1,bn,-14,0x7d7a70);B.plain.box(cs-2.1,bs-0.6,24+14,cs+2.1,bs,174,0x7d7a70);   // the beck's bed carried on beyond the fields
    var road=beckBase(BK.r0)+0.5;B.plain.box(-150,1.3-0.6,BK.r0,-14,road,BK.r1,0x3e4044);B.plain.box(30+14,1.3-0.6,BK.r0,180,road,BK.r1,0x3e4044)}});   // and the road
beck.look=function(L,w,H,B,grp,opt){var X=lk(H),k,r=H.rnd(97),road=beckBase(BK.r0)+0.5;
  // the culvert's headwalls either side of the road, the pipe's mouth dark in each
  var cN=beckCx(18.7),bN=beckBase(18.7)-0.72,cS=beckCx(21.3),bS=beckBase(21.3)-0.25-0.72;
  X.stone.box(cN-1.7,bN-0.2,18.68,cN+1.7,road+0.02,18.86,0xe2ddd3);B.plain.box(cN-0.5,bN+0.02,18.64,cN+0.5,bN+0.78,18.69,0x0c0e10);
  X.stone.box(cS-1.7,bS-0.2,21.14,cS+1.7,road+0.02,21.32,0xe2ddd3);B.plain.box(cS-0.5,bS+0.02,21.31,cS+0.5,bS+0.78,21.36,0x0c0e10);
  for(var x=1;x<30;x+=5){snowPole(B,x,w.groundAt(x,19.0),18.95);snowPole(B,x+2.5,w.groundAt(x+2.5,21.0),21.05)}
  // boulders along the beck, snow on their backs
  for(k=0;k<20;k++){var z=0.8+r()*16.8,side=r()<0.5?-1:1,bx=beckCx(z)+side*(1.5+r()*1.3),s=0.25+r()*0.35,ry=r()*3;if(Math.abs(z-BK.zd)<1.6)continue;var gy=w.groundAt(bx,z);
    put(B.plain,H,ug().rock,bx,gy+s*0.2,z,s*1.2,s*0.7,s,ry,H.shade(0x8a857c,0.8+r()*0.3));put(X.snow,H,ug().rock,bx,gy+s*0.5,z,s*1.02,s*0.36,s*0.86,ry,0xffffff)}
  var dam=damMesh(w,H,grp,opt),nW=edgeWater(grp,opt,beckCx(0.25)-1.9,-150,beckCx(0.25)+1.9,0.3),sW=edgeWater(grp,opt,beckCx(23.75)-1.9,23.7,beckCx(23.75)+1.9,174);
  var o=thawLook(L,w,H,B,grp,opt,{halo:0.3,bg:1.3,keep:beckEdge,cover:function(x,z){var ax=Math.abs(x-beckCx(z));if(z>=BK.r0||ax<2.4)return -1;return 0.1+0.85*World.vnoise(x*0.5,z*0.5,6)}});
  var nc=cellsIn(w,beckCx(0.25)-0.9,0,beckCx(0.25)+0.9,0.5),scl=cellsIn(w,beckCx(23.75)-0.9,23.5,beckCx(23.75)+0.9,24),fd=w.fixtureById('dam'),dy=dam.position.y;
  function lvl(c){var s=0;for(var j=0;j<c.length;j++)s+=w.S.g[c[j]]+w.S.d[c[j]];return s/c.length}
  CUR=o;return{update:function(dt,time,api){o.update(dt,time,api);nW.position.y=lvl(nc)-0.01;sW.position.y=lvl(scl)-0.01;
    if(fd.state){if(dam.visible){dam.visible=false;api.shadows()}}else if(fd.data.hit>0){fd.data.hit-=dt;dam.position.set(Math.sin(fd.data.hit*97)*0.02,dy,Math.cos(fd.data.hit*83)*0.015)}}}};
beck.weather=function(w){return{rain:0.3,snow:0.22,wind:[1.6,0.7]}};
beck.amb=function(w){var b=w.beck;return{wind:0.45+0.22*Math.sin(w.t*0.33),rain:0.35,surf:b.broke<0?0.16:0.2+0.4*clamp(1-(w.t-b.broke)/80,0,1)}};
beck.hud=function(w,api){return{t:api.T(w.beck.broke<0?'{c} °C · beck dammed':'{c} °C · beck running',{c:cdeg(w)}),warn:w.beck.broke<0}};

// the end of the night at the inn: the yard all but dry and the cold back, the snow stops and the sky clears
function innFin(w){return smooth((0.3-w.fraction())/0.25)*smooth((w.t-118)/24)}
// The lit windows and the lanterns, shining in the yard's puddles. game.js's own mirror is faint at the steep angle you
// look down into a puddle, so each light also gets a quad per puddle that the vertex shader lays on that puddle's water
// where the light's mirror image falls, as the camera sees it; the fragment shader keeps it to the middle of the
// puddle. One draw call.
function puddleLights(w,X,grp){var THREE=root.THREE,pos=[],col=[],uv=[],kd=[],pd=[],idx=[],L=[];
  function rgb(c){return[((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255]}
  X.lit.forEach(function(o){var a=o[0],y=o[1],z=o[2],ww=o[3],wh=o[4];if(a>=0&&a<=w.def.w&&z<17)L.push([[[a,y,z],[a+ww,y,z],[a+ww,y+wh,z],[a,y+wh,z]],rgb(o[5]),0])});
  X.halos.forEach(function(h){var s=h[3]?0.5:0.38,z=h[2]+0.15;L.push([[[h[0]-s,h[1]-s,z],[h[0]+s,h[1]-s,z],[h[0]+s,h[1]+s,z],[h[0]-s,h[1]+s,z]],rgb(0xffd590),1])});
  if(!L.length)return null;
  PUDS.forEach(function(p,k){L.forEach(function(q){var n=pos.length/3;q[0].forEach(function(c){pos.push(c[0],c[1],c[2]);col.push(q[1][0],q[1][1],q[1][2]);kd.push(q[2]);pd.push(k)});uv.push(0,0,1,0,1,1,0,1);idx.push(n,n+1,n+2,n,n+2,n+3)})});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('aUV',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aK',new THREE.Float32BufferAttribute(kd,1));g.setAttribute('aPud',new THREE.Float32BufferAttribute(pd,1));g.setIndex(idx);
  var SEL='vec3 sel(float k){return vec3(1.0-step(0.5,k),step(0.5,k)-step(1.5,k),step(1.5,k));}';   // (puddle k of three, without indexing)
  var U={uH:{value:new THREE.Vector3(0.38,0.38,0.38)},uP:{value:PUDS.map(function(){return new THREE.Vector4()})},uG:{value:1},uT:{value:0}};
  var m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'attribute vec3 aCol;attribute vec2 aUV;attribute float aK,aPud;uniform vec3 uH;varying vec3 vP,vC;varying vec2 vUv;varying float vK,vPud;'+SEL+
      'void main(){vC=aCol;vUv=aUV;vK=aK;vPud=aPud;float h=dot(uH,sel(aPud)),q=h+0.006;vec3 L=(modelMatrix*vec4(position,1.0)).xyz,C=cameraPosition;'+
      'if(C.y<q+0.05||L.y<h+0.02){vP=vec3(0.0);gl_Position=vec4(0.0,0.0,2.0,1.0);return;}'+   // (the mirror pass looks up from under the water: nothing to draw)
      'vec3 M=vec3(L.x,2.0*h-L.y,L.z);vP=C+(M-C)*((C.y-q)/(C.y-M.y));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0);}',
    fragmentShader:'uniform vec4 uP[3];uniform float uG,uT;varying vec3 vP,vC;varying vec2 vUv;varying float vK,vPud;'+SEL+
      'void main(){vec3 s=sel(vPud);vec4 p=uP[0]*s.x+uP[1]*s.y+uP[2]*s.z;float m=p.w*smoothstep(p.z,p.z*0.55,length((vP.xz-p.xy)*vec2(1.0,1.25)));if(m<0.004)discard;'+
      'vec2 uv=vUv+vec2(0.012*sin(vP.z*23.0+uT*2.3)+0.008*sin(vP.x*17.0-uT*1.7),0.0);float a;'+   // (a slight shiver on the water)
      'if(vK<0.5){vec2 e=min(uv,1.0-uv);a=smoothstep(0.0,0.06,min(e.x,e.y))*mix(0.15,1.0,smoothstep(0.016,0.03,abs(uv.x-0.5)))*mix(0.15,1.0,smoothstep(0.014,0.028,abs(uv.y-0.52)));}'+   // a pane and its glazing bars
      'else{vec2 c=uv*2.0-1.0;float d=dot(c,c);a=0.5*exp(-d*3.5)+exp(-d*22.0);}'+   // a lantern and its glow
      'vec3 V=normalize(cameraPosition-vP);float fr=0.28+0.72*pow(1.0-clamp(V.y,0.0,1.0),2.0);gl_FragColor=vec4(vC*(a*m*fr*uG),1.0);}'}));
  m.frustumCulled=false;m.renderOrder=6;grp.add(m);   // (after the water, which is 5)
  // each frame: where each puddle's water stands and how full it is (gone if it is bailed dry or drowned by the flood),
  // and how bright the lights are
  return{update:function(f,time){var S=w.S,h=[0,0,0];
    PUDS.forEach(function(p,k){var i=w.cell(p[0],p[1]),d=S.d[i];h[k]=S.g[i]+d;U.uP.value[k].set(p[0],p[1]-0.25,0.75,clamp((d-0.012)/0.02,0,1)*(1-smooth((d-0.07)/0.05)))});
    U.uH.value.set(h[0],h[1],h[2]);U.uG.value=0.75*(0.85+0.45*f);U.uT.value=time}}}
inn.typeCol={4:[0.2,0.21,0.23],9:[0.42,0.41,0.4]};
inn.around=fellsAround({clumps:10,walls:3,farms:3,lit:true});
inn.look=function(L,w,H,B,grp,opt){var X=lk(H),k,x;
  // gate pillars, one with a lantern
  [[17.5,16.4],[21.0,16.4]].forEach(function(p){var g0=w.groundAt(p[0]+0.25,p[1]+0.3);X.stone.box(p[0],g0-0.4,p[1],p[0]+0.5,g0+1.45,p[1]+0.7,0xeeeae2);X.snow.box(p[0]-0.04,g0+1.45,p[1]-0.04,p[0]+0.54,g0+1.56,p[1]+0.74,0xffffff)});
  lantern(B,X,17.75,w.groundAt(17.75,16.7)+1.73,16.75,true);
  // the cellar steps down the west side of the well, iron railings round the rest
  for(k=0;k<6;k++){var zt=8.5-k*0.36;X.stone.box(4.5,-1.1,zt-0.36,5.3,0.32-(k+1)*0.23,zt,0xd8d3c9)}
  [[5.3,8.5,7.5,8.5],[7.5,8.5,7.5,6.05]].forEach(function(s){var len=Math.hypot(s[2]-s[0],s[3]-s[1]),n=Math.ceil(len/0.8),y0=0.3+0.95;
    for(var j=0;j<=n;j++){var px=s[0]+(s[2]-s[0])*j/n,pz=s[1]+(s[3]-s[1])*j/n;B.plain.box(px-0.02,0.28,pz-0.02,px+0.02,y0,pz+0.02,0x1d2125)}
    B.plain.rod(s[0],y0,s[1],s[2],y0,s[3],0.022,0x1d2125);B.plain.rod(s[0],y0-0.45,s[1],s[2],y0-0.45,s[3],0.016,0x1d2125)});
  // barrels by the cellar, the hanging sign, snow poles along the road
  [[2.3,6.65],[3.05,6.55],[2.65,7.3]].forEach(function(p){var g0=w.groundAt(p[0],p[1]);B.wood.cyl(p[0],g0,p[1],0.3,0.85,0x6b4a2e);B.plain.cyl(p[0],g0+0.12,p[1],0.31,0.05,0x2b2f33);B.plain.cyl(p[0],g0+0.7,p[1],0.31,0.05,0x2b2f33);X.snow.cyl(p[0],g0+0.85,p[1],0.27,0.07,0xffffff)});
  B.plain.rod(15.6,3.6,6.0,15.6,3.6,7.2,0.025,0x1d2125);B.plain.rod(15.6,3.1,6.0,15.6,3.6,6.55,0.018,0x1d2125);innSign(grp,opt,15.6,3.18,6.68);
  [6.28,7.08].forEach(function(z){B.plain.rod(15.6,3.6,z,15.6,3.52,z,0.006,0x1d2125)});   // the chains it hangs from
  for(x=1.5;x<28;x+=5){snowPole(B,x,w.groundAt(x,17.35),17.3);snowPole(B,x+2.5,w.groundAt(x+2.5,20.55),20.55)}
  var said=0,top=0,o=thawLook(L,w,H,B,grp,opt,{halo:0.95,progress:function(){return top},cover:function(x,z){if(z>=16.5||(x>4.3&&x<7.7&&z<8.7))return -1;var e=Math.min(x-1.5,27.5-x,16.5-z,z-(x>21?7:6));return e<1.3?0.35+0.6*World.vnoise(x*0.8,z*0.8,8):-1}});
  var pm=puddleLights(w,o.X,grp);
  CUR=o;return{update:function(dt,time,api){top=Math.max(top,0.4*warm(w));o.update(dt,time,api);
    if(!said&&w.t>92&&w.t<110){said=1;api.toast(api.T('A bank of snow has given way up the road. More water is coming!'),4.5);api.sfx('thaw_surge',0.5)}
    // as the yard drains and the cold comes back, the snow stops, the sky clears, and the windows shine in the last of the water
    var f=innFin(w);api.mixEnv('thaw_night','thaw_moon',f);o.glowM.color.setScalar(0.85+0.45*f);if(o.halo)o.halo.material.opacity=0.85+0.15*f;if(pm)pm.update(f,time)}}};
inn.weather=function(w){var f=innFin(w);return{snow:0.85-0.7*f,wind:[1.3*(1-f),0.5*(1-f)]}};
inn.amb=function(w){var f=innFin(w);return{wind:(0.55+0.28*Math.sin(w.t*0.27)+0.14*Math.sin(w.t*1.1))*(1-0.7*f),surf:clamp(roadQ(w)*7,0,0.65)}};
inn.hud=function(w,api){var m=Math.round(21*60+30+w.t*1.4),hh=Math.floor(m/60)%24,mm=m%60;return{t:api.T('{t} · {c} °C',{t:(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm,c:cdeg(w)}),warn:w.t>92&&w.t<131}};

// ---------------------------------------------------------------- the tools the parish lends
root.EWTools=root.EWTools||{};
// the frozen grate or the dam you are facing, within reach: what the ice bar strikes
function iceAhead(api){var w=api.world,pl=api.pl,fx=-Math.sin(pl.yaw),fz=-Math.cos(pl.yaw),best=null,bs=0.5;
  w.fixtures.forEach(function(f){if(f.state||(f.kind!=='thaw_ice'&&f.kind!=='thaw_dam'))return;var dx=f.x-pl.x,dz=f.z-pl.z,q=Math.hypot(dx,dz);if(q>f.reach+0.4)return;var c=q<1?1:(dx*fx+dz*fz)/q;if(c>bs){bs=c;best=f}});return best}
root.EWTools.thaw_icebar={name:'Ice bar',desc:'A heavy steel bar with a chisel end, for breaking ice. Lent by the parish.',alt:0,reach:2.6,auto:true,
  tip:'Hold click on frozen ice to break it',ttip:'Hold Use on frozen ice to break it',icon:'<path d="M18 3l3 3M19.5 4.5L6 18M6 18l-2.5 3.5L7 19z"/>',
  use:function(api){var w=api.world,a=api.aim,k,f=iceAhead(api);api.cool(0.45);api.swing(0.42,1);
    if(f){f.data.crack=(f.data.crack||0)+1;f.data.hit=0.2;var gy=w.groundAt(f.x,f.z)+(f.kind==='thaw_dam'?0.7:0.1);
      for(k=0;k<7;k++)api.drop(f.x+(Math.random()-0.5)*0.5,gy,f.z+(Math.random()-0.5)*0.5,(Math.random()-0.5)*2.2,1.2+Math.random()*1.6,(Math.random()-0.5)*2.2,0.6);
      api.sfx('thaw_chip',0.9);if(f.kind==='thaw_dam'&&Math.random()<0.4)api.sfx('thaw_creak',0.9);api.kick(0.35);return}
    if(!a.ok){api.sfx('swish',0.4);return}
    // strike a chunk of ice and it breaks smaller, and melts all the quicker for it
    var best=null,bd=0.8;w.debris.forEach(function(p){if(p.k!==5)return;var q=Math.hypot(p.x-a.x,p.z-a.z);if(q<bd){bd=q;best=p}});
    if(best){var i=w.cell(best.x,best.z),part=(best.vol||0.003)*0.35;if(i>=0)w.S.add(i,part);best.vol=(best.vol||0.003)-part;best.ice=(best.ice==null?60:best.ice)*0.5;best.sz=Math.max(0.4,best.sz*0.8);best.kick=0.3;best.hop=1;
      for(k=0;k<6;k++)api.drop(best.x,a.y+0.05,best.z,(Math.random()-0.5)*1.8,1+Math.random()*1.2,(Math.random()-0.5)*1.8,0.5);api.sfx('thaw_chip',0.8);return}
    if(w.thaw&&w.thaw.sn[a.i]>0){api.splash(a.x,a.y,a.z,6,0.5);api.sfx('thaw_scrape',0.4);return}
    api.sfx('thud',0.5);api.hitFx(a.x,a.z,0.6,true)},
  anim:function(m,s){m.rotation.x=-s*0.3;m.position.y+=-s*0.12;m.position.z=-s*0.22}};   // a short stab down at the ice, kept clear of the eye
root.EWTools.thaw_shovel={name:'Snow shovel',desc:'A wide scoop for moving snow. Piled up and packed down, snow holds water back, until it melts.',alt:0,reach:2.6,
  tip:'Click: scoop up snow, then click again to pile it up',ttip:'Use: scoop up snow, then Use again to pile it up',icon:'<path d="M12 3v9M8 3h8M6 12h12l-1.5 7a2 2 0 0 1-2 1.5h-5a2 2 0 0 1-2-1.5z"/>',
  ghost:function(api){var w=api.world,a=api.aim,th=w.thaw;if(!th)return null;var cells=rowOf(w,a.x,a.z,a.dx,a.dz);if(!cells.length)return null;
    if(th.load>0){var ok=cells.filter(function(i){return canDrop(w,i)});return{cells:ok.length?ok:cells,ok:ok.length>0}}
    var sn=cells.filter(function(i){return th.sn[i]>0});return sn.length?{cells:sn,ok:true}:null},   // (nothing to scoop: no ghost)
  use:function(api){var w=api.world,a=api.aim,th=w.thaw;api.cool(0.38);api.swing(0.42,1);if(!th)return;if(!a.ok){api.sfx('swish',0.4);return}
    if(th.load>0){var into=rowOf(w,a.x,a.z,a.dx,a.dz).filter(function(i){return canDrop(w,i)}),melts=into.length&&into.every(function(i){return w.S.d[i]>0.3&&!(th.sn[i]>0)}),u=dropSnow(w,a.x,a.z,a.dx,a.dz);
      if(u>0){api.sfx('thaw_thump',0.9);api.splash(a.x,a.y+0.1,a.z,8,0.5);api.kick(0.6);snowNow(api);if(melts)api.toast(api.T('It just melts into the water.'),1.8)}else api.toast(api.T('The snow will not sit there.'),1.6)}
    else{var g=scoopSnow(w,a.x,a.z,a.dx,a.dz);if(g>0){api.sfx('thaw_scrape',0.9);api.splash(a.x,a.y,a.z,6,0.45);snowNow(api)}else api.toast(api.T('No snow to shovel here.'),1.6)}},
  anim:function(m,s,api){if(HEAP){var th=api.world&&api.world.thaw;HEAP.visible=!!(th&&th.load>0)}m.rotation.x=-s*0.3;m.position.y+=-s*0.15;m.position.z=-s*0.12}};

// ---------------------------------------------------------------- light and sky
root.EWEnvs=root.EWEnvs||{};
root.EWEnvs.thaw_grey={fog:0xcfd6dc,zen:0x9aabbb,hor:0xe3e7ea,sunC:0xfff3e0,sunL:0xf4f1ea,sun:0.55,hemi:0.85,hemiSky:0xe6edf3,hemiGnd:0x9aa1a6,fogN:35,fogF:170,torch:0,day:0.8,dome:1,sunDir:[-0.8,0.42,0.42],air:0.04};
root.EWEnvs.thaw_bright={fog:0xdbe4ea,zen:0x5f8fc2,hor:0xe9eef0,sunC:0xfff0d8,sunL:0xfff1de,sun:1.0,hemi:0.7,hemiSky:0xd9e6f2,hemiGnd:0xa7aeb3,fogN:50,fogF:220,torch:0,day:1,dome:1,sunDir:[-0.55,0.38,0.74],air:0.035};
root.EWEnvs.thaw_sleet={fog:0xb8c1c8,zen:0x7d8b98,hor:0xcdd3d7,sunC:0xe8eef2,sunL:0xdfe6ea,sun:0.35,hemi:0.8,hemiSky:0xd0d8df,hemiGnd:0x8a8f93,fogN:25,fogF:140,torch:0,day:0.7,dome:1,sunDir:[-0.3,0.55,0.6],air:0.05};
root.EWEnvs.thaw_night={fog:0x141b26,zen:0x070b14,hor:0x1f2836,sunC:0x8fa8d0,sunL:0x7f95c0,sun:0.12,hemi:0.32,hemiSky:0x41506b,hemiGnd:0x232831,fogN:14,fogF:85,torch:1.1,day:0.22,dome:1,sunDir:[0.4,0.6,-0.5],air:0.03};
root.EWEnvs.thaw_moon={fog:0x1b2536,zen:0x0a1222,hor:0x2c3c55,sunC:0xc8d8ff,sunL:0xa9bde8,sun:0.32,hemi:0.42,hemiSky:0x4d6185,hemiGnd:0x262c37,fogN:22,fogF:130,torch:1.0,day:0.32,dome:1,sunDir:[0.4,0.6,-0.5],air:0.03};

// ---------------------------------------------------------------- sounds, made in code
root.EWSfx=root.EWSfx||{};
root.EWSfx.thaw_none=function(){};   // holding the bar on the ice: each stroke makes its own sound
root.EWSfx.thaw_chip=function(A,v){A.nz(0.07,'highpass',4200+Math.random()*900,2400,0.26*v,1);A.tone(0.06,'triangle',1700+Math.random()*700,1200,0.05*v);A.nz(0.14,'bandpass',1500,800,0.12*v,2)};
root.EWSfx.thaw_crack=function(A,v){A.nz(0.22,'highpass',3200,700,0.55*v,0.8);A.tone(0.45,'sine',95,38,0.4*v);A.nz(0.7,'lowpass',1500,200,0.28*v);A.tone(0.12,'square',220,90,0.04*v,0.03)};
root.EWSfx.thaw_scrape=function(A,v){A.nz(0.3,'bandpass',1900,700,0.24*v,1.2);A.nz(0.18,'lowpass',700,200,0.14*v)};
root.EWSfx.thaw_thump=function(A,v){A.tone(0.13,'sine',115,48,0.34*v);A.nz(0.24,'lowpass',950,170,0.3*v)};
root.EWSfx.thaw_drip=function(A,v){A.tone(0.08,'sine',1300+Math.random()*600,650,0.06*v);A.tone(0.05,'sine',2300,1500,0.022*v,0.02)};
root.EWSfx.thaw_creak=function(A,v){A.tone(0.65,'sawtooth',62+Math.random()*30,48,0.035*v);A.nz(0.6,'bandpass',280+Math.random()*120,520,0.07*v,8)};
root.EWSfx.thaw_boom=function(A,v){A.tone(0.9,'sine',72,28,0.7*v);A.nz(1.2,'lowpass',1700,120,0.6*v);A.nz(0.35,'highpass',3600,1100,0.4*v)};
root.EWSfx.thaw_surge=function(A,v){A.nz(3.2,'lowpass',2400,420,0.5*v);A.nz(2.6,'bandpass',900,380,0.3*v,1.4);A.tone(1.6,'sine',60,34,0.25*v)};

// ---------------------------------------------------------------- Spanish (place names and the signs painted in the world stay English)
if(root.BackRoomLang)root.BackRoomLang.add({
  'The Big Thaw':'El Gran Deshielo',
  'A week of deep snow on the fell, then a warm wind. Frozen drains, bursting pipes, and every drift turning to water.':'Una semana de nieve profunda en la montaña, y después un viento tibio. Desagües congelados, caños que revientan y cada ventisquero convirtiéndose en agua.',
  'Holloway Fell has been snowed in for a week. Last night the wind swung round to the south-west and the thaw began. The drains are still frozen solid, the pipes are splitting as they warm, and every drift on the hill is turning to water. The parish has lent us an ice bar. Start at the chapel.':'Holloway Fell lleva una semana bajo la nieve. Anoche el viento giró al suroeste y empezó el deshielo. Los desagües siguen congelados, los caños se rajan al calentarse y cada ventisquero de la ladera se está volviendo agua. La parroquia nos prestó una barreta para hielo. Empieza por la capilla.',
  'The last of the snow is running off the fell in a hundred little streams, and every one of them is going where it should. Holloway Fell has its drains back. The landlord at the Drovers has put the kettle on.':'Lo último de la nieve baja de la montaña en cien arroyitos, y cada uno va adonde debe. Holloway Fell recuperó sus desagües. El dueño del Drovers puso la pava al fuego.',
  'Lane to the chapel':'Camino a la capilla','The village school':'La escuela del pueblo','The green by the beck':'El prado junto al arroyo','The inn on the pass':'La posada del paso',
  'Meltwater is pouring down the lane and into the chapel porch, and neither gully has taken a drop all morning.':'El agua de deshielo baja a chorros por el camino y entra en el pórtico de la capilla, y ninguna de las dos bocas de tormenta tragó una gota en toda la mañana.',
  'The pipes in the school are thawing out and splitting, one after another. The stop taps are on a board in the boiler room. Keep an eye on the snow piles in the yard, too.':'Los caños de la escuela se están descongelando y rajando, uno tras otro. Las llaves de paso están en un tablero en la sala de calderas. Vigila también los montones de nieve del patio.',
  'The beck has come over the green. Something upstream is holding it back, and the culvert under the road is not taking what does get down.':'El arroyo se desbordó sobre el prado. Algo río arriba lo está frenando, y la alcantarilla bajo el camino no traga lo poco que llega.',
  'Night on the pass, and still snowing. Meltwater off the fell is running down the road and into the inn yard, the gullies are frozen, and the landlord says the cellar is filling.':'Noche en el paso, y sigue nevando. El agua del deshielo baja por el camino y entra en el patio de la posada, las bocas de tormenta están congeladas y el dueño dice que el sótano se está llenando.',
  'Snow the plough threw up in the night. All of it is melting, and all of it runs into the lane.':'Nieve que el quitanieves amontonó anoche. Toda se está derritiendo, y toda corre hacia el camino.',
  'The porch floor is lower than the forecourt. Whatever comes down the lane ends up in here.':'El piso del pórtico está más bajo que el atrio. Todo lo que baja por el camino termina acá.',
  'The boiler room. The stop taps for every pipe in the school are on a board in there.':'La sala de calderas. Ahí adentro, en un tablero, están las llaves de paso de todos los caños de la escuela.',
  'The infants\' garden is lower than the yard, and the caretaker\'s snow pile is melting straight in through its gap. The ground under it is still frozen: anything that gets in will be slow to go.':'El jardín de los más chicos está más bajo que el patio, y el montón de nieve del portero se derrite y entra directo por su abertura. La tierra sigue congelada: lo que entre va a tardar en irse.',
  'Ice has jammed in the narrows and dammed the whole beck. When this goes, everything behind it comes down at once.':'El hielo se atascó en el angosto y represó todo el arroyo. Cuando ceda, todo lo que hay detrás va a bajar de golpe.',
  'The culvert under the road, stuffed with branches the beck brought down. Nothing much is getting through.':'La alcantarilla bajo el camino, atorada de ramas que trajo el arroyo. Casi nada pasa.',
  'A hollow in the green with a field gully, frozen over. If the beck comes over here, it will sit in this.':'Una hondonada en el prado con un desagüe de campo, congelado. Si el arroyo llega hasta acá, se va a quedar en ella.',
  'The road water is turning in at the gate. Something has to stand across it.':'El agua del camino entra por el portón. Algo tiene que cerrarle el paso.',
  'The cellar steps, filling up. No drain down there: it will have to be pumped out over the wall.':'La escalera del sótano, llenándose. Ahí abajo no hay desagüe: habrá que bombear el agua por encima del muro.',
  'Frozen solid. It needs the ice bar.':'Congelado por completo. Hace falta la barreta para hielo.','break the ice':'romper el hielo',
  'A wall of jammed ice. It needs the ice bar.':'Un muro de hielo atascado. Hace falta la barreta para hielo.','break the ice dam':'romper el dique de hielo',
  'The ice is off. Watch the chunks: they will jam the grate.':'Salió el hielo. Cuidado con los trozos: van a tapar la rejilla.',
  'The dam has gone!':'¡Cedió el dique!',
  'The kitchen pipe':'El caño de la cocina','The Class 2 pipe':'El caño del aula 2','The toilets pipe':'El caño de los baños','The cellar main':'La cañería del sótano','The barn pipe':'El caño del granero',
  'Only shut off the pipes that have burst':'Cierra solo los caños que reventaron',
  'The {n} tap is shut, but nothing has burst there. Turn it back on.':'La llave {n} está cerrada, pero ahí no reventó nada. Vuelve a abrirla.',
  'The school needs its water.':'La escuela necesita su agua.',
  'Get the beck running again':'Haz que el arroyo vuelva a correr','Flowing again.':'Vuelve a correr.','Something is holding it back upstream.':'Algo lo frena río arriba.',
  'Drain the lower green':'Vacía la parte baja del prado','Dry.':'Seco.','{v} litres lying behind the bank.':'{v} litros estancados detrás del terraplén.',
  'Keep the road water out of the yard':'Que el agua del camino no entre al patio','It is coming in at the gate.':'Está entrando por el portón.','Held back at the gate.':'Frenada en el portón.',
  'Wait for the water off the fell to ease':'Espera a que baje el agua de la montaña','Still pouring down the road.':'Sigue bajando a chorros por el camino.','Down to a trickle.':'Ya es un hilito.',
  'A bank of snow has given way up the road. More water is coming!':'Se desmoronó un banco de nieve camino arriba. ¡Viene más agua!',
  '{c} °C · snow {p}%':'{c} °C · nieve {p}%','{c} °C · pipes burst: {n}':'{c} °C · caños rotos: {n}','{c} °C · beck dammed':'{c} °C · arroyo represado','{c} °C · beck running':'{c} °C · arroyo corriendo','{t} · {c} °C':'{t} · {c} °C',
  'Both gullies are frozen over. Find the one at the foot of the snow bank.':'Las dos bocas de tormenta están congeladas. Busca la que está al pie del banco de nieve.',
  'Hold click on the ice with the ice bar until it breaks.':'Mantén el clic sobre el hielo con la barreta hasta que se rompa.',
  'Hold Use on the ice with the ice bar until it breaks.':'Mantén Usar sobre el hielo con la barreta hasta que se rompa.',
  'Chunks of ice will jam the grate. Rake them away from it.':'Los trozos de hielo van a tapar la rejilla. Apártalos con el rastrillo.',
  'Now the other gully, down by the chapel gate.':'Ahora la otra boca de tormenta, abajo junto a la entrada de la capilla.',
  'Now the other gully, at the foot of the snow bank.':'Ahora la otra boca de tormenta, al pie del banco de nieve.',
  'The porch drain is full of leaves. Rake it clear.':'El desagüe del pórtico está lleno de hojas. Destápalo con el rastrillo.',
  'Ice bar':'Barreta para hielo','A heavy steel bar with a chisel end, for breaking ice. Lent by the parish.':'Una barra de acero pesada con punta de cincel, para romper hielo. Prestada por la parroquia.',
  'Hold click on frozen ice to break it':'Mantén el clic sobre el hielo para romperlo','Hold Use on frozen ice to break it':'Mantén Usar sobre el hielo para romperlo',
  'Snow shovel':'Pala para nieve','A wide scoop for moving snow. Piled up and packed down, snow holds water back, until it melts.':'Una pala ancha para mover nieve. Amontonada y apisonada, la nieve frena el agua, hasta que se derrite.',
  'Click: scoop up snow, then click again to pile it up':'Clic: levanta nieve, y otro clic para amontonarla','Use: scoop up snow, then Use again to pile it up':'Usar: levanta nieve, y Usar otra vez para amontonarla',
  'No snow to shovel here.':'Acá no hay nieve para palear.','The snow will not sit there.':'La nieve no se queda ahí.','It just melts into the water.':'Se derrite en el agua.'});
})(typeof window!=='undefined'?window:global);
