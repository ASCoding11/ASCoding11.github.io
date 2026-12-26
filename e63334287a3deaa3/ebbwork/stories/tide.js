/* Flood Crew story: Spring Tide (id tide). Saltmouth, a harbour town at the mouth of an estuary, during a run of spring
   tides with an onshore gale behind them. You cannot stop the sea, so the story is about when water may leave: the
   tide rises and falls on a clock you can read at the top of the screen, the flaps on the outfalls only open while the
   sea is lower than the land behind them, and the waves at high water find every low place in the wall.
   Four jobs, one after another: Harbour Steps (quay: a jammed tide flap), The Promenade (prom: flood boards and
   waves), Tide Mill (tidemill: use the tide, open a sluice at low water and shut it in time) and Lifeboat Station
   (lifeboat: all of it at dusk, then the floodlights).
   How it works: each job has a `tide` ({hi, lo, p, th}: high and low water in metres, the period in seconds, the time
   of the first high water). The sea is a strip of held cells (b.river marked tide:true) whose level follows a cosine;
   it is set from tick, so node and the page agree. Waves are scheduled from the job's own seeded random numbers and pour
   water over the low parts of a wall. Flaps are drains whose `mul`/`back` follow the sea. Everything visual (the sea
   to the horizon, spray, the flaps, boards and the sluice) is drawn by the looks further down. */
(function(root){
'use strict';
var EW=root.EW,EWMaps=root.EWMaps,T=EW.T,bump=EWMaps.bump,dist=EWMaps.dist,CS=EW.CS,AREA=CS*CS,WD=EW.World;
WD.CLOGW[3]=1.3;   // seaweed: wet fronds that wrap a grate
WD.CLOGW[4]=1.7;   // wrack: rope ends, net floats, bits of driftwood
function tr(s,v){if(root.BackRoomLang)return root.BackRoomLang.t(s,v);return v?s.replace(/\{(\w+)\}/g,function(m,k){return v[k]}):s}
function clamp(v,a,b){return v<a?a:v>b?b:v}

// ================================================================ the tide (plain rules: node runs these too)
var DATUM=-1.8;   // the tide boards read the sea's height above this level, in metres
function lvAt(td,t){return (td.hi+td.lo)/2+(td.hi-td.lo)/2*Math.cos(6.283185307*(t-td.th)/td.p)}
function turnAt(td,t){var ph=((t-td.th)%td.p+td.p)%td.p;return ph<td.p/2?{s:td.p/2-ph,high:false}:{s:td.p-ph,high:true}}   // seconds to the next low or high water
// Set up from init. The page normally refills held cells itself and counts what they give as water "from outside" (with
// a journal line about sandbags); the tide does that here instead, so the cells leave w.holdList (they stay held in
// w.hold, so pumps, buckets and sandbags still treat them as the sea). What crosses into the job's own cells from
// anywhere outside them (the sea, a beach, a mill pond) is measured on the edges between the two (inR, m3/s).
function seaInit(w){
  var S=w.S,W=w.W,n=S.n,td=w.def.tide,i,x,k,ts=w.tideS={cells:w.holdList.filter(function(i){return !S.solid[i]}),tidal:null,lv:lvAt(td,0),inR:0,flaps:[],nHit:0,hits:[],lastOver:-99,
    waveT:1e9,waveG:1,nextH:0,nextBig:0,rng:WD.mulberry((w.def.seed||1)*7919+3),ei:[],es:[],secs:[],opened:0,lights:0,bigHeld:0};
  w.holdList.length=0;
  ts.tidal=new Uint8Array(ts.cells.length);var tc={};w.rivers.forEach(function(r){if(r.tide)r.cells.forEach(function(c){tc[c]=1})});
  for(k=0;k<ts.cells.length;k++)ts.tidal[k]=tc[ts.cells[k]]?1:0;
  for(i=0;i<n;i++){if(!w.mask[i]||S.solid[i])continue;x=i%W;
    if(x>0&&!w.mask[i-1]&&!S.solid[i-1]){ts.ei.push(i-1);ts.es.push(1)}
    if(x<W-1&&!w.mask[i+1]&&!S.solid[i+1]){ts.ei.push(i);ts.es.push(-1)}
    if(i>=W&&!w.mask[i-W]&&!S.solid[i-W]){ts.ei.push(n+i-W);ts.es.push(1)}
    if(i<n-W&&!w.mask[i+W]&&!S.solid[i+W]){ts.ei.push(n+i);ts.es.push(-1)}}
  w.fixtures.forEach(function(f){if(f.data&&f.data.rect){var r=f.data.rect,out=[];w.each(r[0],r[1],r[2],r[3],function(i){if(!S.solid[i])out.push(i)});f.data.cells=out;if(f.data.bar)w.setBar(out,f.data.bar(f),true)}});
  var wv=td.waves;
  if(wv){wv.sections.forEach(function(s){var r=s.r,c0=Math.round(r[0]/CS),c1=Math.round(r[2]/CS),z0=Math.round(r[1]/CS),z1=Math.round(r[3]/CS),cols=[];
      for(var cx=c0;cx<c1;cx++){var crest=[];for(var cz=z0;cz<z1;cz++)crest.push(cz*W+cx);cols.push({crest:crest,land:z1*W+cx})}
      ts.secs.push({id:s.id,x0:r[0],x1:r[2],z:r[1],cols:cols,vol:0,over:-9})});
    ts.waveT=wv.first;waveNext(w,0,wv.first)}
  seaHold(w);
}
function seaHold(w){var S=w.S,d=S.d,ts=w.tideS,c=ts.cells,h=w.hold,k,i,want,df,lv=ts.lv;
  for(k=0;k<c.length;k++){i=c[k];if(ts.tidal[k])h[i]=lv;want=h[i]-S.g[i]-S.bar[i];if(want<0)want=0;df=want-d[i];if(df>1e-5||df<-1e-5){d[i]=want;S.wake(i)}}
  for(k=0;k<w.rivers.length;k++)if(w.rivers[k].tide)w.rivers[k].level=lv}
function seaStep(w,dt){
  var S=w.S,ts=w.tideS,td=w.def.tide,n=S.n,q=0,k,e;
  for(k=0;k<ts.ei.length;k++){e=ts.ei[k];q+=ts.es[k]*(e<n?S.fx[e]:S.fy[e-n])}
  ts.inR+=(q-ts.inR)*Math.min(1,dt*2);
  ts.lv=lvAt(td,w.t);seaHold(w);flapStep(w);
  if(td.waves)waveStep(w,dt);
  // wet seaweed, once raked into a heap, is heavy and tangled: it stays where it was put (wrack floats off again)
  if(w.tick%3===0)for(k=0;k<w.debris.length;k++){var p=w.debris[k];if(p.k===3&&p.kick>0&&!(p.heavy>200))p.heavy=300}
}
// is the sea still getting in? (leaks, backflowing gullies and rain are the page's own checks)
function seaIncoming(w){var ts=w.tideS;return ts.inR>0.004||w.t-ts.lastOver<5}
function seaRising(w){return !turnAt(w.def.tide,w.t).high?false:true}

// ---------------------------------------------------------------- tide flaps
// A gully whose pipe runs out through the sea wall to a flap. The flap opens when the water on the land side is higher
// than the sea at the outfall, and shuts when the sea is higher. Jammed open (weed, a rope), it lets the sea back up the
// pipe: the gully fountains (drain.back) until the land side has risen to the sea's level.
function flap(w,id,o){var d=w.drainById(id),f={d:d,id:id,inv:o.inv,jam:!!o.jam,maxBack:o.maxBack||0.25,kb:o.kb||0.7,state:0};w.tideS.flaps.push(f);return f}
function flapOf(w,id){var f=w.tideS.flaps;for(var k=0;k<f.length;k++)if(f[k].id===id)return f[k];return null}
function flapStep(w){var S=w.S,ts=w.tideS,k;
  for(k=0;k<ts.flaps.length;k++){var f=ts.flaps[k],d=f.d,i=d.i,surf=S.g[i]+S.bar[i]+S.d[i],sea=ts.lv;
    if(f.jam&&sea>surf+0.004){d.mul=0;d.back=Math.min(f.maxBack,f.kb*(sea-surf));f.state=-1}
    else{d.back=0;var hd=surf-Math.max(sea,f.inv);d.mul=hd<=0.004?0:Math.min(1,hd/0.15);f.state=d.mul>0.01?1:0}}}
// the fixture that frees a jammed flap: hold the boat hook on it
function flapFix(b,id,drain,x,z,y,nx,nz,toast){return b.fixture(x,z,{id:id,kind:'flap',tool:'tide_hook',hold:1.3,reach:4.6,y:y,nx:nx,nz:nz,sfxHold:'tide_tug',sfxDone:'tide_clunk',
  need:'This flap is jammed open. The boat hook would reach it.',label:'free the jammed flap',can:function(w,f){return !f.state},data:{drain:drain},
  act:function(w,f,api){f.state=1;flapOf(w,drain).jam=false;if(api&&api.toast)api.toast(tr(toast||'The flap swings shut. The sea cannot get back up the pipe now.'),4)}})}

// ---------------------------------------------------------------- waves
// Near high water the swell reaches the wall and breaks on it. Each wave is scheduled from the job's own random numbers
// (not the world's, so raking never changes the sea), and its height grows as the tide comes up. Along each low part of
// the wall (a section), every 0.5 m column whose crest (the highest of its cells: ground + boards + sandbags, or the top
// of a solid block) is lower than the sea plus the wave takes cw x overtopping^1.5 x 0.5 m3 onto the cell behind it.
function waveNext(w,now,g){var ts=w.tideS,wv=w.def.tide.waves,r=ts.rng;if(g==null)g=wv.every[0]+(wv.every[1]-wv.every[0])*r();else r();
  ts.nextH=wv.H[0]+(wv.H[1]-wv.H[0])*r();ts.nextBig=(ts.nHit+1)%4===0?1:0;
  (wv.bigAt||[]).forEach(function(b){if(b>now+0.5&&b<=now+g+3){g=b-now;ts.nextBig=2}});
  ts.waveT=g;ts.waveG=g}
function crestOf(w,cells){var S=w.S,m=-9;for(var k=0;k<cells.length;k++){var i=cells[k],h=S.solid[i]?w.sh[i]:S.g[i]+S.bar[i];if(h>m)m=h}return m}
function waveH(w){var ts=w.tideS,td=w.def.tide,wv=td.waves,reach=(ts.lv-wv.min)/(td.hi-wv.min);return ts.nextH*(ts.nextBig===2?wv.huge:ts.nextBig?wv.big:1)*clamp(0.3+0.7*reach,0,1)*(reach>0?1:0)}
function waveStep(w,dt){var ts=w.tideS,td=w.def.tide,wv=td.waves,S=w.S,lv=ts.lv;
  ts.waveT-=dt;if(ts.waveT>0)return;
  var H=waveH(w),tot=0;ts.hits=[];
  if(H>0){ts.nHit++;ts.lastH=H;ts.lastBig=ts.nextBig;ts.lastT=w.t;
    ts.secs.forEach(function(s){var vol=0,mo=-9;
      s.cols.forEach(function(c){var over=lv+H-crestOf(w,c.crest);if(over>mo)mo=over;if(over<=0)return;var v=wv.cw*Math.pow(over,1.5)*CS,i=c.land;if(S.solid[i])return;w.added+=S.add(i,v);S.v[i]=1.2;vol+=v});
      s.vol=vol;s.over=mo;tot+=vol;ts.hits.push({id:s.id,x0:s.x0,x1:s.x1,z:s.z,over:mo,vol:vol,H:H,big:ts.nextBig})});
    if(tot>0.002)ts.lastOver=w.t;
    if(ts.nextBig&&tot<0.002&&ts.lv>(td.hi+wv.min)/2)ts.bigHeld++}
  waveNext(w,w.t)}

// ---------------------------------------------------------------- flood boards, the sluice gate, a switch (fixtures)
// Boards: hold Do at the slot to drop a board into the grooves (each raises the barrier 0.3 m, up to three); once all
// three are in, the same hold lifts them out again one at a time.
function boardSlot(b,id,x,z,rect,o){o=o||{};return b.fixture(x,z,{id:id,kind:'boards',hold:0.8,reach:3.2,y:o.y==null?0.9:o.y,nx:o.nx||0,nz:o.nz||0,sfxHold:'tide_creak',sfxDone:'tide_board',state:0,
  data:{rect:rect,dir:1,cells:null,bar:function(f){return f.state*0.3},drop:0},
  label:function(w,f){var n=f.state;return f.data.dir>0?(n?'slot in another board ('+n+' of 3 in)':'slot in a flood board'):(n>1?'lift a board out ('+n+' in)':'lift the last board out')},
  act:function(w,f,api){var D=f.data;f.state+=D.dir;D.drop=1;if(f.state>=3){f.state=3;D.dir=-1;if(api&&api.toast)api.toast(tr('Three boards in. That gap is shut to the sea.'),2.6)}else if(f.state<=0){f.state=0;D.dir=1}w.setBar(D.cells,f.state*0.3,true)}})}
function boardsIn(w,ids){var n=0;ids.forEach(function(id){n+=w.fixtureById(id).state});return n}

// ================================================================ the jobs
function dr(bl,o){for(var k in o)bl[k]=o[k];return bl}   // drawing hints on a block (how deep its face goes, what it stands on): the looks read them, the rules do not
function wallTo(b,x0,z0,x1,z1,top,col,kind){var lo=1e9;b.each(x0,z0,x1,z1,function(i){if(b.S.g[i]<lo)lo=b.S.g[i]});if(lo>1e8)lo=0;var bl=b.wall(x0,z0,x1,z1,top-lo,col,kind);bl.top=top;return bl}
function fmtS(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+(s%60<10?'0':'')+s%60}
function tideHud(w,api){var td=w.def.tide,ts=w.tideS,tn=turnAt(td,w.t),h=(ts.lv-DATUM).toFixed(1);
  if(root.BackRoomLang&&root.BackRoomLang.get&&root.BackRoomLang.get()==='es')h=h.replace('.',',');
  return {t:api.T(tn.high?'Tide {h} m ▲ high in {m}':'Tide {h} m ▼ low in {m}',{h:h,m:fmtS(tn.s)}),warn:w.t-ts.lastOver<6||ts.flaps.some(function(f){return f.state<0})}}
function flapTask(w,api,fid,where){var f=w.fixtureById(fid);return{t:api.T('Stop the sea coming back up the gully'),s:f.state?api.T('The flap is free. It shuts whenever the sea is higher than the ground behind it.'):api.T(where),done:!!f.state}}

// 1. Harbour Steps: a cobbled lane below the harbour wall. Its gully drains through a pipe under the quay to a flap in
// the harbour wall; the flap is jammed open with rope and kelp, so every high tide comes back up through the grate.
var quay={id:'quay',name:'Harbour Steps',sub:'Lane below the harbour wall',w:30,h:20,seed:101,pay:120,par:160,env:'tide_day',lend:['tide_hook'],needs:['rake'],
  brief:'The lane below the harbour wall floods at every high tide, and it is getting worse. The harbour master wants to know why.',
  tide:{hi:0.42,lo:-1.3,p:300,th:30},debrisSpare:0,sea:{side:'n',wall:4},
  build:function(b){
    b.ground(function(x,z){
      if(z<4)return -1.72-0.1*Math.max(0,(4-z)/4)+0.04*Math.sin(x*0.7);   // the harbour bed
      if(z<7)return -1.8;                                                  // under the quay
      var v=Math.min(Math.abs(x-13.25),Math.abs(x-4.25)+0.6),g=0.02+0.012*v+0.035*Math.max(0,z-11.5);   // the lane: two low points, one at each gully
      return g-0.05*bump(dist(x,z,13.25,9.25)/1.3)-0.04*bump(dist(x,z,4.25,9.25)/1.1)});
    b.surf(0,0,30,4,T.GRAVEL);b.surf(0,7,30,20,T.COBBLE);b.noise(0.008,1.6,0,7,30,14);
    b.river(0,0,30,4,-0.6).tide=true;
    wallTo(b,0,4,30,7,1.1,0x8f8b83,'tide_quay');                          // the quay: granite, its walkway 1.1 m above the lane's low point
    dr(wallTo(b,0,4,22,4.5,2.45,0x2c383e,'tide_rail'),{base:1.1});dr(wallTo(b,22,4,24.5,4.5,2.45,0x2c383e,'tide_chain'),{base:1.1});dr(wallTo(b,24.5,4,30,4.5,2.45,0x2c383e,'tide_rail'),{base:1.1});   // drawn 1.1 m high; solid a little higher so nobody can jump it
    [[20,8.5,0.34],[20,8,0.58],[20,7.5,0.82],[20,7,1.06]].forEach(function(s){wallTo(b,s[0],s[1],s[0]+2,s[1]+0.5,s[2],0x9a958b,'tide_step')});   // the harbour steps up from the lane
    [6,16.5,26.5].forEach(function(x){dr(wallTo(b,x,6,x+0.5,6.5,1.62,0x2b2f33,'tide_bollard'),{base:1.1})});
    wallTo(b,0,7,1,20,2.7,0x8d877c,'tide_granite');wallTo(b,29,7,30,20,2.3,0x8d877c,'tide_granite');
    wallTo(b,1,14,7.5,20,5.2,0xe9e4d8,'houseN');wallTo(b,7.5,14,13.5,20,4.9,0xbfd6cf,'houseN');wallTo(b,13.5,14,20.5,20,5.4,0xe8d6aa,'houseN');wallTo(b,20.5,14,29,20,5.0,0xc6d4e2,'houseN');
    wallTo(b,1,7,2,8,0.95,0x2d4a3a,'tide_pots');wallTo(b,1,8,1.5,9.5,0.62,0x7a5a3c,'tide_fishbox');wallTo(b,24,12.5,26.5,13.5,0.95,0x2f5f7a,'tide_dinghy');wallTo(b,9.5,13,11,13.5,0.6,0x7a5a3c,'bench');
    b.drain(13.25,9.25,{rate:0.36,cap:11,id:'gA'});b.drain(4.25,9.25,{rate:0.2,cap:8,id:'gB'});
    flapFix(b,'flapA','gA',13.25,3.0,1.4,0,-1);   // at the flap, on the end of its outfall pipe
    b.litter(13.25,9.25,0.7,12,3);b.litter(4.25,9.25,0.6,9,3);b.litter(24.5,12.5,2.2,4,4);b.litter(8.5,13,2.5,3,4);
    b.flood(0,7,30,14,0.18);
    b.spot(13.25,9.25,2.6,'A gully, choked with weed. Its pipe runs under the quay and out into the harbour.');
    b.spot(13.25,5.4,2.2,'The gully\'s pipe comes out in the harbour wall below here. A flap on its end lets water out, and should keep the sea from coming back in.');
    b.spot(21,5.4,2.2,'Steps down into the harbour. You can watch the tide climb them.');
    b.spot(24,12.5,3,'Water at the doorsteps. People here say it comes back twice a day.');
    b.spawnAt(26.5,11,Math.PI/2);
  },
  init:function(w){seaInit(w);flap(w,'gA',{inv:-0.55,jam:true,maxBack:0.26,kb:0.7});flap(w,'gB',{inv:-0.6})},
  tick:function(w,dt){seaStep(w,dt)},
  incoming:seaIncoming,
  done:function(w){return !!w.fixtureById('flapA').state},
  hud:tideHud,
  tasks:function(w,api){return[flapTask(w,api,'flapA','At high water something lets the sea back in.')]},
  guide:[
    {t:'Water is coming UP out of that grate. Watch the tide at the top of the screen: it is near high water.',ok:function(api){return api.world.t>7}},
    {t:'The grate\'s pipe runs under the quay to the harbour. Climb the steps and look over the wall, above the pipe.',ok:function(api){var p=api.pl;return api.world.fixtureById('flapA').state||(p.z<5.6&&Math.abs(p.x-13.25)<3.5)}},
    {t:function(api){return api.touch?api.T('Its flap is jammed open with rope and kelp. Pick the boat hook and hold Use on the flap.'):api.T('Its flap is jammed open with rope and kelp. Pick the boat hook ({k}) and hold click on the flap.',{k:api.bar.indexOf('tide_hook')+1})},ok:function(api){return !!api.world.fixtureById('flapA').state}},
    {t:'Rake the weed off both grates, so the lane can drain when the tide lets it.',ok:function(api){var w=api.world;return w.drains.every(function(d){return d.clear>0.55})}},
    {t:'The sea is still higher than the lane, so the flaps stay shut. Wait for the tide to fall: the lane drains on its own.',ok:function(api){return api.world.fraction()<0.25}}]
};

// 2. The Promenade: a sea wall with a beach in front and beach huts behind. The slipway gap in the wall takes flood
// boards, a low stretch of the wall lets the waves over at high water, and one outfall flap is jammed again.
var prom={id:'prom',name:'The Promenade',sub:'Sea wall and beach huts',w:32,h:22,seed:211,pay:180,par:110,env:'tide_day2',lend:['tide_hook','sandbags'],lendInv:{sandbags:5},needs:['rake','sandbags'],
  brief:'A storm tide is coming up the beach. Last night\'s sea is still lying on the promenade, the slipway gap is wide open, and a flap is jammed again. Drain what you can while the tide is out.',
  tide:{hi:1.0,lo:-1.3,p:240,th:80,waves:{min:-0.1,H:[0.24,0.36],every:[6.5,9.5],first:4,cw:0.55,big:1.2,huge:1.35,bigAt:[43],sections:[{id:'gap',r:[20,10,23,11]},{id:'low',r:[3,10,9,11]}]}},
  debrisSpare:{4:4},sea:{side:'n',wall:10},
  build:function(b){
    b.ground(function(x,z){
      if(z<10){var s=-1.75+1.97*Math.pow(z/10,1.1)+0.025*Math.sin(x*1.1+z*1.7)*Math.min(1,z/4);
        if(x>19.6&&x<23.4&&z>3)s=Math.max(s,0.6-(10-z)*0.27);        // the slipway, down onto the sand
        return s}
      if(z<11)return x>=20&&x<23?0.6:x>=3&&x<9?1.12:0.9;              // the wall line: the slipway's sill, the low stretch
      var v=Math.min(Math.abs(x-6.25),Math.abs(x-16.25),Math.abs(x-25.75));
      if(z>=19.5)return 0.85;                                          // the road behind the huts
      return 0.47+0.022*(z-11)+0.013*v-0.06*bump(dist(x,z,6.25,12.25)/1.2)-0.05*bump(dist(x,z,16.25,12.25)/1.1)-0.06*bump(dist(x,z,25.75,12.25)/1.2)});
    b.surf(0,0,32,10,T.SAND);b.surf(20,3,23,11,T.CONC);b.surf(3,10,9,11,T.CONC);b.surf(0,11,32,19.5,T.PAVE);b.surf(0,19.5,32,22,T.ROAD);
    b.noise(0.012,2.1,0,0,32,9.5);
    b.river(0,0,32,10,-0.8).tide=true;
    [[0,3],[9,20],[23,32]].forEach(function(r){dr(wallTo(b,r[0],10,r[1],11,1.6,0x9c9a92,'tide_seawall'),{deep:-0.6,lip:1,stain:1.15})});
    var hc=[0xd9534f,0x3f8fc9,0xf0c419,0x5fae6a,0xf2f0e8,0xe58a3a,0x7b6bc4,0x2fb3a6];
    for(var k=0;k<8;k++){var hx=0.6+k*4;wallTo(b,hx,17,hx+2.8,19.4,2.6,hc[k],'tide_hut')}
    wallTo(b,14.5,15.6,16.5,16.1,0.95,0x6f5638,'bench');wallTo(b,30.4,15.4,31,16,1.0,0x3c4a52,'tide_bin');
    b.drain(6.25,12.25,{rate:0.32,cap:10,id:'P1'});b.drain(16.25,12.25,{rate:0.24,cap:8,id:'P3'});b.drain(25.75,12.25,{rate:0.32,cap:10,id:'P2'});
    boardSlot(b,'gap',21.5,10.25,[20,10,23,10.5],{nz:1,y:0.95});
    flapFix(b,'flapP','P1',6.25,9.7,0.1,0,-1);
    b.litter(6.25,12.25,0.6,10,3);b.litter(16.25,12.25,0.5,7,3);b.litter(25.75,12.25,0.6,10,3);b.litter(12,14.5,4,4,4);b.litter(21.5,12,1.5,3,4);
    b.flood(0,11,32,17,0.63);
    b.spot(21.5,11.6,2.6,'The slipway gap. Grooves in both sides take flood boards; a stack of them lies by the wall.');
    b.spot(6.25,11.4,2.4,'The low stretch of the wall. At high water the waves come over it. Its gully\'s flap is down at the foot of the wall, on the beach side.');
    b.spot(25.75,12.25,2.2,'A promenade gully. Its pipe runs out through the wall onto the beach.');
    b.spot(12,16.4,3,'Beach huts, with sand on their doorsteps from the last tide.');
    b.spawnAt(16,20.7,0);
  },
  init:function(w){seaInit(w);flap(w,'P1',{inv:0.0,jam:true,maxBack:0.3,kb:0.7});flap(w,'P2',{inv:0.0});flap(w,'P3',{inv:0.0})},
  tick:function(w,dt){seaStep(w,dt)},
  incoming:seaIncoming,
  done:function(w){return w.fixtureById('gap').state>=3&&!!w.fixtureById('flapP').state&&w.t>w.def.tide.th+4},
  hud:tideHud,
  tasks:function(w,api){var n=w.fixtureById('gap').state,tn=turnAt(w.def.tide,w.t),past=w.t>w.def.tide.th+4;
    return[{t:api.T('Board up the slipway gap'),s:n>=3?api.T('Three boards in.'):api.T('{n} of 3 boards in.',{n:n}),done:n>=3},
      flapTask(w,api,'flapP','One of the flaps on this wall is jammed open.'),
      {t:api.T('See the promenade through high water'),s:past?api.T('The tide has turned.'):api.T('High water in {m}.',{m:fmtS(tn.high?tn.s:0)}),done:past}]},
  guide:[
    {t:'The tide is coming in fast. Board up the slipway gap before the sea reaches it: hold E at the gap, three times.',tt:'The tide is coming in fast. Board up the slipway gap before the sea reaches it: hold Do at the gap, three times.',ok:function(api){return api.world.fixtureById('gap').state>=3}},
    {t:'Waves will come over the low stretch of wall. Lay the sandbags along its top (R turns a row).',tt:'Waves will come over the low stretch of wall. Lay the sandbags along its top.',ok:function(api){return lowBagged(api.world,'low')>=8}},
    {t:'One flap on this wall is jammed open. Find it and free it with the boat hook.',ok:function(api){return !!api.world.fixtureById('flapP').state}},
    {t:'Now hold the promenade through high water. When the tide falls, the flaps open and the rest drains.',ok:function(api){return api.world.t>api.world.def.tide.th+4}}]
};
// how many 0.5 m columns of a wave section are topped with sandbags
function lowBagged(w,id){var s=null;w.tideS.secs.forEach(function(q){if(q.id===id)s=q});if(!s)return 0;var n=0;
  s.cols.forEach(function(c){for(var k=0;k<c.crest.length;k++)if(w.S.bar[c.crest[k]]>0.3){n++;return}});return n}

// 3. Tide Mill: an old tide mill on the estuary. The surge filled the mill pond and someone shut the sluice on it, so
// the pond has spilled into the mill yard and the gardens. Let it out through the race while the tide is low, then shut
// the sluice before the sea comes back the same way. A sunken lawn needs a trench cut through its bank.
function millG(x,z){
  if(x>=28)return -2.1+0.08*Math.sin(z*0.6);                         // the estuary bed
  if(z>=9&&z<10.5&&x>=9)return x<13?-0.95:-1.1;                       // the race, and its mouth cut into the pond
  var px=(x-6.3)/6.6,pz=(z-8.8)/6.9,r2=px*px+pz*pz,bowl=-0.95+1.35*r2,land;
  if(z<2.2)land=0.75;
  else if(x>=13)land=0.27+0.024*(x-13)+0.006*Math.abs(z-16);          // the mill yard, falling west to the pond
  else if(x>=9.5&&z>=10.5&&z<16.5)land=0.27+0.06*(x-13)+0.025*(z-16.5);   // the cobbled hard from the yard down into the pond
  else if(x>=10&&z<8.5)land=0.3+0.06*(x-13)+0.008*(8.5-z);              // the cart track from the north yard down to the pond
  else{var base=0.46+0.012*Math.max(0,z-16),e=Math.min(x-3.5,8.5-x,z-17,21.5-z),fl=0.16+0.045*(z-17);
    land=Math.min(base,e>=0?fl:fl-e*0.9)}                               // the gardens, and a sunken lawn whose floor falls north to its bank
  return Math.min(land,bowl)}
function lawnLeft(w){var S=w.S,v=0;for(var z=17.25;z<21.5;z+=0.5)for(var x=3.75;x<8.5;x+=0.5)v+=S.d[w.cell(x,z)];return v*AREA}
var tidemill={id:'tidemill',name:'Tide Mill',sub:'Mill pond, race and gardens',w:32,h:24,seed:307,pay:240,par:90,env:'tide_day3',lend:['shovel'],needs:['rake','shovel'],digFloor:-0.3,
  brief:'The surge filled the old mill pond to the brim, and somebody shut the sluice on it. Now the pond has spilled into the mill yard and the gardens. The tide is going out.',
  tide:{hi:0.5,lo:-1.5,p:300,th:-38},sea:{side:'e',wall:28},
  build:function(b){
    b.ground(millG);
    b.surf(0,0,32,24,T.GRASS,1);b.surf(13,11,28,24,T.COBBLE);b.surf(0,0,32,2.2,T.GRAVEL);b.surf(28,0,32,24,T.SAND);
    b.surf(9.5,10.5,13,16.5,T.COBBLE);b.surf(10,2.2,13,8.5,T.GRAVEL);
    b.each(0,2.2,13,16.5,function(i,x,z){var px=(x-6.3)/6.6,pz=(z-8.8)/6.9,r=px*px+pz*pz;if(r<1.04&&b.S.g[i]<0.4){b.type[i]=T.SOIL;if(r<0.8)b.soft[i]=0}});   // the pond's silt bed (its rim can be dug)
    b.surf(9,9,28,10.5,T.CONC);
    b.river(28,0,32,24,0.2).tide=true;
    // the race banks (parapets), the mill over the race, the quay along the estuary
    wallTo(b,13,8.5,18,9,1.95,0x8b8378,'tide_parapet');wallTo(b,24,8.5,27,9,1.95,0x8b8378,'tide_parapet');   // drawn about 1.2 m high, solid higher
    wallTo(b,13,10.5,18,11,1.95,0x8b8378,'tide_parapet');wallTo(b,24,10.5,27,11,1.95,0x8b8378,'tide_parapet');
    wallTo(b,18,3.5,24,9,5.6,0xd9cdb6,'tide_mill');wallTo(b,18,10.5,24,14,5.6,0xd9cdb6,'tide_millS');
    dr(wallTo(b,27,0,28,9,1.95,0x8b8378,'tide_quayE'),{deep:-2.4});dr(wallTo(b,27,10.5,28,24,1.95,0x8b8378,'tide_quayE'),{deep:-2.4});
    wallTo(b,13,2.2,18,3.5,0.9,0x7a5a3c,'tide_sacks');wallTo(b,25,19,27,21.5,1.4,0x6d5a42,'tide_cart');wallTo(b,14.5,21,16,22.5,0.55,0x9a958b,'tide_stone');
    wallTo(b,0,23.5,13,24,1.3,0x7d6a52,'fence');
    b.noJob(9,9,28,10.5);
    b.each(0,2.2,13,16.5,function(i,x,z){var px=(x-6.3)/6.6,pz=(z-8.8)/6.9,r=px*px+pz*pz;if(r<1.0&&b.S.g[i]<0.27||r<1.25&&z>13&&x<9.5)b.mask[i]=0});   // the pond and its south bank are not part of the job
    b.fixture(15.25,10.85,{id:'sluice',kind:'sluice',hold:2.2,reach:3,y:1.0,nz:1,sfxHold:'tide_ratchet',sfxDone:'tide_clunk',state:0,
      data:{rect:[15,9,15.5,10.5],bar:function(f){return f.state?0:2.3},open:0},
      label:function(w,f){return f.state?'lower the sluice gate':'raise the sluice gate'},
      act:function(w,f,api){f.state=f.state?0:1;w.setBar(f.data.cells,f.state?0:2.3,true);if(f.state)w.tideS.opened=1;
        if(api&&api.toast){var ts=w.tideS,pond=w.S.g[w.cell(11,9.75)]+w.S.d[w.cell(11,9.75)];
          api.toast(tr(!f.state?'Sluice down. Nothing goes in or out of the pond now.':pond>ts.lv+0.05?'The sluice is up. The pond is pouring out through the race.':'The sluice is up, but the sea is higher than the pond: it is coming in!'),3.5)}}});
    b.litter(15.8,13,2.2,5,4);b.litter(22,17,4,5,4);b.litter(5,19.5,2.4,6,3);
    b.flood(0,2.2,13,16,0.45);b.flood(13,9,15,10.5,0.45);b.flood(13,2.2,18,8.5,0.45);b.flood(13,11,28,24,0.45);b.flood(0,16.5,13,24,0.4);b.flood(15.5,9,28,10.5,0.2);
    b.spot(15.25,11.6,2.4,'The sluice between the pond and the race. Raise it and the pond runs out to the estuary, as long as the sea is lower than the pond.');
    b.spot(12,13.5,3,'The yard runs down this cobbled hard into the pond. It cannot drain until the pond is lower than it.');
    b.spot(6,18.4,2.8,'The sunken lawn is full to its brim. Only a bank of soft earth keeps it from the pond: a trench through it would let it out.');
    b.spot(22,15,3,'The mill. Its wheel sits in the race at the seaward end, and turns whenever water runs through.');
    b.spawnAt(24,21.5,Math.PI/2);
  },
  init:function(w){seaInit(w)},
  tick:function(w,dt){seaStep(w,dt)},
  incoming:seaIncoming,
  done:function(w){return !w.fixtureById('sluice').state&&!!w.tideS.opened},
  hud:tideHud,
  tasks:function(w,api){var f=w.fixtureById('sluice'),ts=w.tideS,pi=w.cell(9.5,9.75),pond=w.S.g[pi]+w.S.d[pi],low=pond<-0.1;
    return[{t:api.T('Let the pond out through the race'),s:low?api.T('The pond is down.'):f.state?api.T('The sluice is up and the pond is going down.'):api.T('The sluice is shut. The pond can only go out through it.'),done:low||!!ts.opened&&!f.state},
      {t:api.T('Drain the sunken lawn'),s:api.T('A bank of soft earth keeps it from the pond. Dig through it.'),done:lawnLeft(w)<0.12},
      {t:api.T('Shut the sluice before the tide comes back'),s:f.state?api.T('The gate is up. When the sea rises past the pond, it will pour in.'):ts.opened?api.T('Shut.'):api.T('Not opened yet.'),done:!f.state&&!!ts.opened}]}
};

// 4. Lifeboat Station: the boathouse at the top of the slipway, its yard behind the sea wall, at dusk on the top of a
// spring tide. Board the big doors, free a flap wrapped in a fender rope, sandbag the low wall, pump the winch pit,
// and switch on the floodlights once the yard is dry.
var lifeboat={id:'lifeboat',name:'Lifeboat Station',sub:'Boathouse, slipway and yard',w:34,h:24,seed:409,pay:320,par:170,env:'tide_dusk',lend:['tide_hook','sandbags','pump'],lendInv:{sandbags:5,pump:2},needs:['rake','sandbags','pump'],
  brief:'The lifeboat could be called out tonight, on top of a spring tide. Keep the station dry and get it lit: board the boathouse doors, keep the sea out of the yard and pump out the winch pit.',
  tide:{hi:1.1,lo:-1.3,p:360,th:140,waves:{min:-0.1,H:[0.22,0.32],every:[6,9],first:3,cw:0.55,big:1.2,huge:1.25,bigAt:[95,125],sections:[{id:'doorW',r:[13,8.5,16,9]},{id:'doorE',r:[16,8.5,19,9]},{id:'low',r:[26,7,32,8.5]}]}},
  debrisSpare:{4:4},sea:{side:'n',wall:8.5},
  build:function(b){
    b.ground(function(x,z){
      if(z<7){var s=-2.0+0.25*z;if(x>=13&&x<19)s=Math.max(s,0.6-(8.5-z)*0.2);return s}   // the sea, and the slipway down into it
      if(z<8.5)return x>=26&&x<32?1.15:x>=13&&x<19?0.6-(8.5-z)*0.2:0.5;  // the wall line: the low stretch, the top of the slipway
      if(x>=12&&x<20&&z<15.5)return 0.62;                              // the boathouse floor
      if(x>=24&&x<28&&z>=12&&z<15)return -0.75;                        // the winch pit
      var v=Math.min(dist(x,z,6.25,12.25),dist(x,z,29.25,13.25)*1.1,dist(x,z,16,19)*1.6);
      return 0.42+0.012*v+0.008*Math.max(0,z-16)-0.06*bump(dist(x,z,6.25,12.25)/1.2)-0.06*bump(dist(x,z,29.25,13.25)/1.2)});
    b.surf(0,0,34,24,T.CONC);b.surf(0,15.5,34,24,T.PAVE);b.surf(12,9,20,15.5,T.TILE);b.surf(24,12,28,15,T.CONC);
    b.noise(0.006,1.8,0,8.5,34,24);
    b.river(0,0,34,7,-1).tide=true;b.noJob(13,7,19,8.5);   // the top of the slipway is the sea's, not the job's
    // the sea wall: a walkway on the west, the low stretch on the east
    [[0,12],[20,26],[32,34]].forEach(function(r){dr(wallTo(b,r[0],7,r[1],8.5,1.75,0x9a968c,'tide_seawall'),{deep:-1.2,lip:1,stain:1.2})});
    wallTo(b,12,2,13,8.5,1.75,0x9a968c,'tide_seawall');wallTo(b,19,2,20,8.5,1.75,0x9a968c,'tide_seawall');      // the slipway's side walls
    // the boathouse
    wallTo(b,11,8.5,12,16,6.2,0xe8e2d4,'tide_boathouse');wallTo(b,20,8.5,21,16,6.2,0xe8e2d4,'tide_boathouseE');
    wallTo(b,12,8.5,13,9,6.2,0xe8e2d4,'tide_jamb');wallTo(b,19,8.5,20,9,6.2,0xe8e2d4,'tide_jamb');
    wallTo(b,12,15.5,15,16,6.2,0xe8e2d4,'tide_jamb');wallTo(b,17,15.5,20,16,6.2,0xe8e2d4,'tide_jamb');
    wallTo(b,14.5,10,17.5,14.5,2.4,0x2e5d8f,'tide_lifeboat');
    wallTo(b,24,11.5,28,12,1.1,0xd8b21c,'tide_pitrail');wallTo(b,24,15,28,15.5,1.1,0xd8b21c,'tide_pitrail');wallTo(b,23.5,11.5,24,15.5,1.1,0xd8b21c,'tide_pitrail');
    wallTo(b,2,21,3,22,6.5,0x3a4248,'tide_mast');wallTo(b,31,21,32,22,6.5,0x3a4248,'tide_mast');
    wallTo(b,0,23.5,34,24,1.6,0x8c8478,'tide_seawall');
    b.drain(6.25,12.25,{rate:0.34,cap:10,id:'Y1'});b.drain(29.25,13.25,{rate:0.3,cap:10,id:'Y2'});b.drain(16,19,{rate:0.22,cap:8,id:'Y3'});
    boardSlot(b,'doorW',14.5,8.75,[13,8.5,16,9],{nz:1,y:1.0});boardSlot(b,'doorE',17.5,8.75,[16,8.5,19,9],{nz:1,y:1.0});
    flapFix(b,'flapY','Y1',13.1,6.2,0.35,1,0,'The rope comes free and the flap drops shut.');
    b.socket(21.05,13.5,{nx:1,y:1.0,id:'sock'});b.socket(10.95,12.5,{nx:-1,y:1.0,id:'sockW'});
    b.fixture(13.6,16.1,{id:'lights',kind:'switch',hold:0.6,reach:2.6,y:1.25,nz:1,sfxHold:'tick',sfxDone:'tide_clunk',
      label:function(w,f){return f.state?'the floodlights are on':'switch on the floodlights'},can:function(w,f){return !f.state},
      act:function(w,f,api){var why=lightsWhy(w);if(why){if(api&&api.toast)api.toast(tr(why),3.5);return}f.state=1;w.tideS.lights=1;w.tideS.litAt=w.t;if(api&&api.toast)api.toast(tr('Floodlights on. The station is ready for a launch.'),4)}});
    b.litter(6.25,12.25,0.6,9,3);b.litter(29.25,13.25,0.6,9,3);b.litter(16,19,0.6,6,3);b.litter(8,18,5,5,4);b.litter(26,10,2,3,4);
    b.flood(0,8.5,11,24,0.58);b.flood(21,8.5,34,24,0.58);b.flood(11,16,21,24,0.58);
    b.spot(16,9.6,2.8,'The boathouse doors open straight onto the slipway. Grooves in the frame take flood boards, three to each half.');
    b.spot(26,10,2.6,'The low stretch of the sea wall, and the winch pit behind it, full to the top.');
    b.spot(12.4,7.4,2.6,'A pipe comes out of the slipway wall here, from the gully in the west yard. Something is wrapped round its flap.');
    b.spot(13.6,17,2.4,'The floodlight switch. The crew want light, but not while there is water in the yard.');
    b.spawnAt(17,21.6,0);
  },
  init:function(w){seaInit(w);flap(w,'Y1',{inv:-0.1,jam:true,maxBack:0.3,kb:0.7});flap(w,'Y2',{inv:-0.1})},   // Y3, at the back, runs to the town drain: the tide does not reach it
  tick:function(w,dt){seaStep(w,dt)},
  incoming:seaIncoming,
  done:function(w){return !!w.tideS.lights&&w.t>lastBig(w)+2&&w.t>w.tideS.litAt+4},   // a few seconds to see the yard lit before the results
  hud:tideHud,
  tasks:function(w,api){var n=boardsIn(w,['doorW','doorE']),pi=w.cell(26,13.5),pit=w.S.d[pi],td=w.def.tide;
    return[{t:api.T('Board up the boathouse doors'),s:api.T('{n} of 6 boards in.',{n:n}),done:n>=6},
      flapTask(w,api,'flapY','A gully in the west yard comes up at high water.'),
      {t:api.T('Pump out the winch pit'),s:pit>0.05?api.T('Still {n} cm of water in it.',{n:Math.round(pit*100)}):api.T('Empty.'),done:pit<=0.05},
      {t:api.T('Switch on the floodlights'),s:w.tideS.lights?api.T('On.'):api.T('Only once the yard is dry and the doors are boarded.'),done:!!w.tideS.lights},
      {t:api.T('See out the biggest waves'),s:w.t>lastBig(w)+2?api.T('The worst of it has broken on the wall.'):api.T('They come near the top of the tide, in {m}.',{m:fmtS(lastBig(w)+2-w.t)}),done:w.t>lastBig(w)+2}]}
};
function lastBig(w){var b=w.def.tide.waves.bigAt;return b[b.length-1]}
function lightsWhy(w){if(boardsIn(w,['doorW','doorE'])<6)return 'Not with the doors open to the sea. Board them up first.';
  if(!w.fixtureById('flapY').state)return 'Not yet: a gully in the yard is still letting the sea in.';
  if(w.S.d[w.cell(26,13.5)]>0.05)return 'Not yet: the winch pit is still full of water.';
  if(w.fraction()>0.05)return 'Not yet: there is still water standing in the yard.';
  return ''}

EWMaps.addStory({id:'tide',name:'Spring Tide',place:'Saltmouth',col:'#2f9bc1',
  blurb:'A spring tide and an onshore gale. You cannot stop the sea: you can choose when water may leave.',
  intro:'Twice a day the sea comes over Saltmouth\'s walls, and twice a day it goes out again. The harbour master has work for a crew who can read the tide. Watch the level at the top of the screen: high water is when the trouble comes, and low water is when water can leave.',
  outro:'The lifeboat station is dry and lit, the boards are in and the flaps are shut. Saltmouth will still get the sea twice a day, but now it gets it back.'},
  [quay,prom,tidemill,lifeboat]);

// ================================================================ the boat hook (lent)
root.EWTools=root.EWTools||{};
root.EWTools.tide_hook={name:'Boat hook',desc:'A long pole with a hook on the end, for things out of reach: a jammed flap, a fender rope.',alt:0,reach:4,
  tip:'Hold click on a jammed flap',ttip:'Hold Use on a jammed flap',icon:'<path d="M4 20 16 8M16 8c0-3 4-4 5-1s-2 4-4 3"/>',
  use:function(api){api.swing(0.42,1);api.cool(0.45)}};

// ================================================================ how it looks (the page only; nothing below changes the rules)
// The looks read the tide (w.tideS) and the fixtures and draw them: the sea out to the horizon at the tide's level, with
// a swell, and the breaker the rules have scheduled rolling in so that it reaches the wall as the countdown runs out;
// spray and the crash when it hits; water fountaining from a gully whose flap is jammed; the flaps, the boards, the
// sluice gate and the mill wheel; tide boards on the walls; gulls, moored boats, and the lifeboat station's floodlights.
// The page's own water mesh is left to the job's cells: where the sea is, it is drawn here instead (blankSea).
var VIS=typeof window!=='undefined'&&!!root.EWLook,LAY=VIS?root.EWLook.H.LAY:{};
function sm(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
// the bed under any point: the map's own ground (its edge carried on along the coast), then on down beyond the seaward
// edge, or up again to a far bank across an estuary
function bedAt(w,o,x,z){var W=w.W,H=w.H,g=w.S.g[clamp(Math.floor(z/CS),0,H-1)*W+clamp(Math.floor(x/CS),0,W-1)],q=o.side==='n'?-z:x-w.def.w;
  if(q>0){g=Math.max(-7,g-(o.slope||0.03)*q);if(o.bank)g+=(o.bank.h-g)*sm(o.bank.a,o.bank.b,q)}return g}
// The sea surface. Three long swells (their heights die away where the water is shallow and far from the camera, where
// the grid is coarse), plus the breaker: a crest that is steep in front and long behind, uCr metres out from the wall.
// Where the bed is above the water the grid shows the bed instead (beyond the map) or nothing (on the map: the ground is there).
// aK is 0 on the job's own cells: their water is the page's to draw, so the sea never covers them.
var SEA_V='attribute float aG,aK;uniform float uT,uLv,uSw,uCr,uCh,uWall,uSide;uniform vec2 uDa,uDb,uDc;uniform vec3 uCam;varying vec3 vW;varying vec3 vN;varying float vD;varying float vCr;varying float vOff;varying float vG;'+
  'void main(){vec3 p=position;vec2 sh=uSide<0.5?vec2(0.0,1.0):vec2(-1.0,0.0);float off=uSide<0.5?uWall-p.z:p.x-uWall,al=uSide<0.5?p.x:p.z,dep=uLv-aG,cd=length(uCam.xz-p.xz),dm=smoothstep(0.0,1.6,dep),h=0.0,a,ph;vec2 g=vec2(0.0);'+
  'a=0.5*(1.0-smoothstep(70.0,190.0,cd));ph=0.273*dot(uDa,p.xz)-1.636*uT;h+=a*sin(ph);g+=a*0.273*cos(ph)*uDa;'+
  'a=0.3*(1.0-smoothstep(35.0,95.0,cd));ph=0.483*dot(uDb,p.xz)-2.176*uT+1.7;h+=a*sin(ph);g+=a*0.483*cos(ph)*uDb;'+
  'a=0.2*(1.0-smoothstep(16.0,42.0,cd));ph=0.898*dot(uDc,p.xz)-2.966*uT+4.1;h+=a*sin(ph);g+=a*0.898*cos(ph)*uDc;'+
  'h*=uSw*dm;g*=uSw*dm;'+
  'float x=off-uCr+0.6*sin(al*0.07+1.3)+0.3*sin(al*0.23+uT*0.2),s=x<0.0?1.2:2.9,c=uCh*exp(-x*x/(s*s))*(0.8+0.2*sin(al*0.13+uT*0.35))*smoothstep(-0.1,0.5,dep);'+
  'h+=c;g+=sh*(c*2.0*x/(s*s));'+
  'vD=aK>0.5?dep+h:-1.0;p.y=aK>0.5?max(aG,uLv+h):aG;vN=normalize(vec3(-g.x,1.0,-g.y));vCr=uCh>0.02?c/uCh:0.0;vOff=off;vG=aG;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
// Dark and green where deep, the bed showing through where shallow; the sky in it at a low angle (Fresnel), a path of
// glints towards the sun, foam on the breaking crest, along the foot of the wall (more just after a wave) and at the edge.
var SEA_F='precision highp float;uniform sampler2D tN;uniform float uT,uFogN,uFogF,uTorch,uDay,uNoSun,uLv,uFoam,uHit;uniform vec3 uCam,uSun,uSunC,uSky,uHor,uFog,uDeep,uShal,uBed;uniform vec4 uMapR;'+
  'varying vec3 vW;varying vec3 vN;varying float vD;varying float vCr;varying float vOff;varying float vG;'+
  'void main(){if(uNoSun>0.5)discard;'+
  'float inM=step(uMapR.x,vW.x)*step(vW.x,uMapR.z)*step(uMapR.y,vW.z)*step(vW.z,uMapR.w);'+
  'vec3 tv=uCam-vW;float fd=length(tv);vec3 V=tv/max(fd,0.001);float lit=uDay+uTorch*1.4/(1.0+fd*fd*0.1);'+
  'float gr=texture2D(tN,vW.xz*0.43).b,bg=texture2D(tN,vW.xz*0.071+0.3).b,sl=clamp(uSun.y*1.7,0.0,1.0);'+
  'vec3 bed=uBed*(0.80+0.34*gr)*(0.84+0.32*bg)*lit*(0.62+0.38*sl)*mix(1.0,0.62,1.0-smoothstep(0.0,1.1,vG-uLv));'+
  'if(vD<=0.0){if(inM>0.5)discard;gl_FragColor=vec4(mix(bed,uFog,smoothstep(uFogN,uFogF,fd)),1.0);return;}'+
  'vec2 uv=vW.xz;vec3 na=texture2D(tN,uv*0.075+vec2(uT*0.010,uT*0.006)).rgb,nb=texture2D(tN,uv*0.19-vec2(uT*0.013,-uT*0.011)).rgb,nc=texture2D(tN,uv*0.53+vec2(-uT*0.03,uT*0.024)).rgb;'+
  'float near=1.0-smoothstep(5.0,70.0,fd);vec2 rn=(na.xy-0.5)*0.9+(nb.xy-0.5)*0.6+(nc.xy-0.5)*0.5*near;vec3 N=normalize(vN+vec3(rn.x,0.0,rn.y)*0.32);'+
  'float fres=0.02+0.98*pow(1.0-max(dot(N,V),0.0),5.0);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=mix(uHor,uSky,pow(clamp(R.y,0.0,1.0),0.55));'+
  'float dp=1.0-exp(-vD*0.85),sn=max(dot(N,uSun),0.0);vec3 body=mix(uShal,uDeep,dp)*lit*(0.62+0.38*sn)+uShal*vCr*vCr*0.45*lit;'+
  'vec3 col=mix(body,sky,fres);float sd=max(dot(R,uSun),0.0);col+=uSunC*(pow(sd,700.0)*3.0+pow(sd,60.0)*0.2)*(1.0-0.6*vCr);'+
  'float fn=texture2D(tN,uv*0.6+vec2(uT*0.05,-uT*0.03)).r*0.6+texture2D(tN,uv*1.7-vec2(uT*0.07,uT*0.02)).g*0.4;'+
  'float fo=smoothstep(0.5,0.95,vCr+(fn-0.5)*0.6)+smoothstep(2.4,0.0,vOff)*(0.22+uHit*0.9)*smoothstep(0.35,0.75,fn+uHit*0.25)+smoothstep(0.16,0.0,vD)*smoothstep(0.42,0.7,fn)*0.8;'+
  'fo=clamp(fo*uFoam,0.0,0.92);col=mix(col,vec3(0.90,0.93,0.92)*lit*(0.78+0.22*sn),fo);'+
  'float al=1.0;if(inM>0.5)al=clamp(0.3+dp*1.1+fres*0.5+fo,0.0,1.0)*smoothstep(0.0,0.025,vD);else col=mix(bed*0.72,col,clamp(1.0-exp(-vD*2.6)+fres*0.4+fo,0.0,1.0));'+
  'gl_FragColor=vec4(mix(col,uFog,smoothstep(uFogN,uFogF,fd)),al);}';
// a grid in world coordinates: half-metre cells on the map, then rows and columns that grow by a tenth each step out to R
function seaMesh(c){
  var THREE=root.THREE,w=c.w,o=c.V,dw=c.dw,dh=c.dh,R=o.R||250,n=o.side==='n',i,j,k,q=0;
  function grow(a,dir,lim){var out=[],st=0.5,s0=a;while(Math.abs(a-s0)<=lim){out.push(a);st*=1.1;a+=dir*st}return out}
  function cen(a,b){var out=[];for(var v=a+0.25;v<b;v+=0.5)out.push(v);return out}
  var along=grow(-0.25,-1,R).reverse().concat(cen(0,n?dw:dh),grow((n?dw:dh)+0.25,1,R)),
      offs=n?grow(-0.25,-1,o.Ro||R).reverse().concat(cen(0,o.wall),[o.wall-0.01]):[o.wall+0.01].concat(cen(o.wall,dw),grow(dw+0.25,1,o.Ro||R));
  var nA=along.length,nO=offs.length,pos=new Float32Array(nA*nO*3),gA=new Float32Array(nA*nO),idx=new Uint32Array((nA-1)*(nO-1)*6);
  var S=w.S,kA=new Float32Array(nA*nO);
  for(j=0;j<nO;j++)for(i=0;i<nA;i++){k=j*nA+i;var x=n?along[i]:offs[j],z=n?offs[j]:along[i],ci=x>=0&&x<dw&&z>=0&&z<dh?w.cell(x,z):-1;pos[k*3]=x;pos[k*3+2]=z;gA[k]=bedAt(w,o,x,z);kA[k]=ci>=0&&w.mask[ci]&&!S.solid[ci]?0:1}
  for(j=0;j<nO-1;j++)for(i=0;i<nA-1;i++){k=j*nA+i;var a1=n?k+nA:k+1,a2=n?k+1:k+nA;idx[q++]=k;idx[q++]=a1;idx[q++]=a2;idx[q++]=k+1;idx[q++]=n?k+nA:k+nA+1;idx[q++]=n?k+nA+1:k+nA}   // wound to face up on either side
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aG',new THREE.BufferAttribute(gA,1));g.setAttribute('aK',new THREE.BufferAttribute(kA,1));g.setIndex(new THREE.BufferAttribute(idx,1));
  var U=c.opt.waterMat.uniforms,s0=n?0:-1,s1=n?1:0;function rot(a){return new THREE.Vector2(s0*Math.cos(a)-s1*Math.sin(a),s0*Math.sin(a)+s1*Math.cos(a))}
  var u={uT:U.uT,uCam:U.uCam,uSun:U.uSun,uSunC:U.uSunC,uSky:U.uSky,uHor:U.uHor,uFog:U.uFog,uFogN:U.uFogN,uFogF:U.uFogF,tN:U.tN,uTorch:U.uTorch,uDay:U.uDay,uNoSun:U.uNoSun,
    uLv:{value:w.tideS.lv},uSw:{value:o.swell},uCr:{value:1e3},uCh:{value:0},uWall:{value:o.face},uSide:{value:n?0:1},uHit:{value:0},uFoam:{value:o.foam},
    uDa:{value:rot(-0.32)},uDb:{value:rot(0.27)},uDc:{value:rot(0.62)},uDeep:{value:new THREE.Color(o.deep)},uShal:{value:new THREE.Color(o.shal)},uBed:{value:new THREE.Color(o.bed)},
    uMapR:{value:new THREE.Vector4(0.25,0.25,dw-0.25,dh-0.25)}};
  var m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,vertexShader:SEA_V,fragmentShader:SEA_F,transparent:true,depthWrite:true}));m.frustumCulled=false;m.renderOrder=-1;c.grp.add(m);   // before every other see-through thing, so drops and the flood water draw over it
  return{m:m,u:u}}
// the cells the sea grid covers (the sea's, not the job's), and the solid cells that touch the sea and no job cell: the
// page's water mesh leaves these alone (blankSea), so the sea is not drawn twice
function seaCells(c){var w=c.w,S=w.S,W=w.W,o=c.V,n=o.side==='n',inR=new Uint8Array(S.n),out=[],i,k;
  function job(j){return w.mask[j]&&!S.solid[j]}
  for(i=0;i<S.n;i++){var x=(i%W+0.5)*CS,z=(Math.floor(i/W)+0.5)*CS;if((n?z<o.wall:x>o.wall)&&!S.solid[i]&&!w.mask[i])inR[i]=1}
  for(i=0;i<S.n;i++){if(inR[i]){out.push(i);continue}if(!S.solid[i])continue;var sea=0,nj=0,nb=[i-1,i+1,i-W,i+W];
    for(k=0;k<4;k++){var j=nb[k];if(j<0||j>=S.n||(k<2&&Math.floor(j/W)!==Math.floor(i/W)))continue;if(inR[j])sea=1;else if(job(j))nj=1}
    if(sea&&!nj)out.push(i)}
  return out}
function blankSea(c){var L=c.L,S=c.w.S,wp=L.wp,wd=L.wd,pv=L.prev,l=c.blank,ch=0;if(!pv)return;
  for(var k=0;k<l.length;k++){var i=l[k];if(wd[i]>-0.04){var y=S.g[i]-0.06;wp[i*3+1]=y;wd[i]=-0.06;pv[i*2]=y;pv[i*2+1]=-0.06;ch=1}}
  if(ch){var a=L.wg.attributes;a.position.needsUpdate=true;a.aDepth.needsUpdate=true;if(a.aPrev)a.aPrev.needsUpdate=true}}

// ---------------------------------------------------------------- spray: drops and drifting mist (two point clouds)
function dotTex(){var c=document.createElement('canvas');c.width=c.height=32;var x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,15);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.5,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new root.THREE.CanvasTexture(c)}
function particles(c,n,size,op,tex,grav,drag){var THREE=root.THREE,P=new Float32Array(n*3),V=new Float32Array(n*3),Lf=new Float32Array(n),g=new THREE.BufferGeometry(),K=0,live=0,k;
  for(k=0;k<n;k++)P[k*3+1]=-99;g.setAttribute('position',new THREE.BufferAttribute(P,3));
  var mat=new THREE.PointsMaterial({size:size,map:tex,transparent:true,opacity:op,depthWrite:false,color:0xf2f6f5}),pts=new THREE.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=9;c.grp.add(pts);
  return{mat:mat,add:function(x,y,z,vx,vy,vz,life){k=K;K=(K+1)%n;P[k*3]=x;P[k*3+1]=y;P[k*3+2]=z;V[k*3]=vx;V[k*3+1]=vy;V[k*3+2]=vz;Lf[k]=life;live=1},
    step:function(dt){if(!live)return;var any=0,dd=Math.max(0,1-drag*dt);for(k=0;k<n;k++){if(Lf[k]<=0)continue;Lf[k]-=dt;if(Lf[k]<=0){P[k*3+1]=-99;continue}any=1;
      V[k*3]*=dd;V[k*3+2]*=dd;V[k*3+1]=V[k*3+1]*dd-grav*dt;P[k*3]+=V[k*3]*dt;P[k*3+1]+=V[k*3+1]*dt;P[k*3+2]+=V[k*3+2]*dt}
      g.attributes.position.needsUpdate=true;live=any}}}

// ---------------------------------------------------------------- small drawing helpers
function pipeTo(B,H,ax,ay,az,bx,by,bz,r,col){var dx=bx-ax,dy=by-ay,dz=bz-az,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||0.001;H.Q.setFromUnitVectors(H.UP,H.V.set(dx/l,dy/l,dz/l));
  H.M4.compose(H.V.set((ax+bx)/2,(ay+by)/2,(az+bz)/2),H.Q,H.SC.set(r,l,r));B.geo(H.UNIT.cyl,H.M4,col)}
function railX(B,x0,x1,z,base,col){for(var x=x0;x<=x1+0.01;x+=1.5)B.box(x-0.04,base,z-0.04,x+0.04,base+1.06,z+0.04,col);B.rod(x0,base+1.05,z,x1,base+1.05,z,0.035,col);B.rod(x0,base+0.55,z,x1,base+0.55,z,0.025,col)}
function seaWallRun(B,SH,x0,x1,z0,z1,top,bot,col,lip,stain){B.plain.box(x0,bot,z0,x1,top-0.14,z1,col,LAY.render);B.plain.box(x0-0.02,top-0.14,z0-0.06,x1+0.02,top,z1+0.04,SH(col,1.1),LAY.stone);
  if(lip)B.plain.box(x0,top-0.5,z0-0.22,x1,top-0.1,z0,SH(col,0.94),LAY.render);if(stain!=null)B.plain.box(x0,bot,z0-0.015,x1,stain,z0,SH(col,0.6),LAY.render)}
function hut(B,b,H){var SH=H.shade,gy=b.y0+0.6,c=b.col,x0=b.x0,x1=b.x1,z0=b.z0,z1=b.z1,y1=b.y1,tr=0xf2f0e8,mx=(x0+x1)/2;
  B.wood.box(x0,gy-0.3,z0,x1,y1,z1,c);B.roof.pitch(x0-0.15,z0-0.35,x1+0.15,z1+0.15,y1,0.8,0x8d8f91,B.wood,c,'z',{walls:[x0,z0,x1,z1],board:tr});   // planked walls, a roof with its gable to the sea
  B.wood.box(x0-0.05,gy-0.3,z0-0.6,x1+0.05,gy+0.1,z0,0x8a7556);                                                      // a deck in front
  B.plain.box(mx-0.62,gy+0.1,z0-0.03,mx+0.62,gy+1.95,z0,SH(c,0.78));B.plain.box(mx-0.025,gy+0.1,z0-0.05,mx+0.025,gy+1.95,z0-0.02,tr);   // double doors
  B.plain.box(x0,y1-0.12,z0-0.05,x1,y1,z0,tr);B.plain.box(x0,gy+0.1,z0-0.05,x0+0.1,y1,z0,tr);B.plain.box(x1-0.1,gy+0.1,z0-0.05,x1,y1,z0,tr)}
var CONEG=null;function spike(B,x,y0,z,r,h,col){var H=root.EWLook.H;if(!CONEG){CONEG=new root.THREE.ConeGeometry(1,1,10).toNonIndexed();CONEG.computeVertexNormals()}H.M4.makeScale(r,h,r).setPosition(x,y0+h/2,z);B.geo(CONEG,H.M4,col)}
// a window on a face looking along +x/-x (s = which way) or +z/-z
function winX(B,x,s,z,y,wd,ht){B.win.glass(x+s*0.03,y,z+s*wd/2,0,-s,wd,ht,Math.abs(z*0.37+y*0.19)%1,0,0);var f=0xf1eee6,t=0.07;
  B.plain.box(Math.min(x,x+s*0.07),y-t,z-wd/2-t,Math.max(x,x+s*0.07),y,z+wd/2+t,f);B.plain.box(Math.min(x,x+s*0.07),y+ht,z-wd/2-t,Math.max(x,x+s*0.07),y+ht+t,z+wd/2+t,f);
  B.plain.box(Math.min(x,x+s*0.07),y,z-wd/2-t,Math.max(x,x+s*0.07),y+ht,z-wd/2,f);B.plain.box(Math.min(x,x+s*0.07),y,z+wd/2,Math.max(x,x+s*0.07),y+ht,z+wd/2+t,f);B.plain.box(Math.min(x,x+s*0.05),y+ht*0.5-0.02,z-wd/2,Math.max(x,x+s*0.05),y+ht*0.5+0.02,z+wd/2,f)}
function winZ(B,z,s,x,y,wd,ht){B.win.glass(x-s*wd/2,y,z+s*0.03,s,0,wd,ht,Math.abs(x*0.37+y*0.19)%1,0,0);var f=0xf1eee6,t=0.07;
  B.plain.box(x-wd/2-t,y-t,Math.min(z,z+s*0.07),x+wd/2+t,y,Math.max(z,z+s*0.07),f);B.plain.box(x-wd/2-t,y+ht,Math.min(z,z+s*0.07),x+wd/2+t,y+ht+t,Math.max(z,z+s*0.07),f);
  B.plain.box(x-wd/2-t,y,Math.min(z,z+s*0.07),x-wd/2,y+ht,Math.max(z,z+s*0.07),f);B.plain.box(x+wd/2,y,Math.min(z,z+s*0.07),x+wd/2+t,y+ht,Math.max(z,z+s*0.07),f);B.plain.box(x-wd/2,y+ht*0.5-0.02,Math.min(z,z+s*0.05),x+wd/2,y+ht*0.5+0.02,Math.max(z,z+s*0.05),f)}
// a picture on a plane: a sign, a tide board
function plane(c,tex,w,h,x,y,z,nx,nz,lit){var THREE=root.THREE,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lit?new THREE.MeshLambertMaterial({map:tex}):new THREE.MeshBasicMaterial({map:tex}));
  m.position.set(x+nx*0.015,y,z+nz*0.015);m.rotation.y=Math.atan2(nx,nz);c.grp.add(m);return m}
// a tide board: white, a black bar every 10 cm, a line every half metre, the metres in red (read from DATUM, as the HUD does)
function gauge(c,g){var r0=g.y0-DATUM,r1=g.y1-DATUM,h=r1-r0,cv=document.createElement('canvas'),Wd=64,Hh=Math.min(1024,Math.round(Wd*h/0.32)),x;cv.width=Wd;cv.height=Hh;x=cv.getContext('2d');
  var ppm=Hh/h;x.fillStyle='#f4f1e6';x.fillRect(0,0,Wd,Hh);x.fillStyle='#1d2328';
  for(var d=Math.ceil(r0*10);d<=Math.floor(r1*10);d++){var y=Hh-(d/10-r0)*ppm;if(d%5===0)x.fillRect(0,y-1.5,Wd,3);x.fillRect(0,y-ppm*0.05,Wd*0.42,ppm*0.05)}
  x.font='700 30px "Barlow Condensed",Arial Narrow,sans-serif';x.textAlign='center';x.fillStyle='#c8362b';for(var m=Math.ceil(r0);m<=r1;m++){var ym=Hh-(m-r0)*ppm;x.fillText(String(m),Wd*0.72,Math.max(28,ym-6))}
  x.strokeStyle='#1d2328';x.lineWidth=3;x.strokeRect(1.5,1.5,Wd-3,Hh-3);var t=new root.THREE.CanvasTexture(cv);t.anisotropy=4;
  plane(c,t,0.32,h,g.x,(g.y0+g.y1)/2,g.z,g.nx,g.nz,true)}

// ---------------------------------------------------------------- tide flaps: the pipe's end, the flap on its hinge, and (while jammed) what jams it
function flapVis(c,sp){var THREE=root.THREE,B=c.B.plain,H=c.H,r=sp.r||0.17,o=sp.out||0,x=sp.x,z=sp.z,y=sp.y,nx=sp.nx,nz=sp.nz,ex=x+nx*o,ez=z+nz*o;
  pipeTo(B,H,x-nx*0.15,y,z-nz*0.15,ex+nx*0.24,y,ez+nz*0.24,r,0x3b3f42);pipeTo(B,H,ex+nx*0.01,y,ez+nz*0.01,ex+nx*0.07,y,ez+nz*0.07,r+0.05,0x34383a);
  if(o>0.5)B.rod(x+nx*0.02,y-0.75,z+nz*0.02,ex-nx*0.15,y-r,ez-nz*0.15,0.035,0x34383a);   // a long outfall has an iron strut under it, back to the wall
  var pv=new THREE.Group();pv.rotation.order='YXZ';pv.position.set(ex+nx*0.27,y+r+0.03,ez+nz*0.27);pv.rotation.y=Math.atan2(nx,nz);c.grp.add(pv);
  var dg=new THREE.CylinderGeometry(r+0.05,r+0.05,0.05,16);dg.rotateX(Math.PI/2);var fg=new THREE.Group(),disc=new THREE.Mesh(dg,c.iron);disc.position.y=-(r+0.03);fg.add(disc);
  fg.add(new THREE.Mesh(new THREE.BoxGeometry(0.2,0.05,0.08),c.iron));H.bake(fg);pv.add(fg);var tan=null;
  if(sp.tangle){var tb=new H.Batch(),tc=sp.tangle,R=H.rnd(Math.floor(x*13+z*7)+3);   // weed and rope, wedged under the flap and trailing from it
    for(var k=0;k<9;k++){var a=R()*6.283;tb.blob(Math.cos(a)*0.16,-(r+0.03)-0.12-R()*0.26,-0.04-R()*0.12,0.05+R()*0.05,0.12+R()*0.12,0.03,tc[k%2],R()*3)}
    tb.rod(-0.2,-0.04,-0.06,0.14,-(r+0.03)*2-0.05,-0.1,0.025,tc[2]);tb.rod(0.18,-0.06,-0.08,-0.1,-(r+0.03)*2-0.18,-0.04,0.022,tc[2]);tb.blob(0,-(r+0.03)*2+0.02,-0.08,0.2,0.06,0.07,tc[0],0.3);
    tan=tb.mesh(new THREE.MeshLambertMaterial({vertexColors:true}));tan.castShadow=false;pv.add(tan)}
  // the gully this flap serves: while the sea comes back up the pipe, water domes up out of its grate
  var boil=null,flo=null,sw=null,fl=flapOf(c.w,sp.d);
  if(sp.tangle&&fl){boil=new THREE.Mesh(new THREE.SphereGeometry(0.4,18,6,0,6.2832,0,1.5708),new THREE.MeshLambertMaterial({color:0xc9cfc0,transparent:true,opacity:0.42,depthWrite:false}));
    boil.position.set(fl.d.x,0,fl.d.z);boil.visible=false;boil.renderOrder=6;c.grp.add(boil);
    // with the outfall under water: what jams it shows at the surface (kelp, and a fender still on its rope), and the sea swirls down into the pipe
    var fb=new H.Batch(),R2=H.rnd(Math.floor(x*7+z*3)+11);
    for(var j=0;j<8;j++){var a2=R2()*6.283,d2=0.1+R2()*0.4;fb.blob(Math.cos(a2)*d2,0,Math.sin(a2)*d2,0.18+R2()*0.14,0.025,0.06+R2()*0.04,sp.tangle[j%2],a2)}
    fb.blob(0.28,0.04,-0.12,0.13,0.13,0.25,0xe8702a,0.6);fb.rod(0.28,0,-0.12,0,-1.4,0.15,0.02,sp.tangle[2]);
    flo=fb.mesh(new THREE.MeshLambertMaterial({vertexColors:true}));flo.castShadow=false;flo.position.set(ex+nx*1.0,0,ez+nz*1.0);flo.visible=false;c.grp.add(flo);
    sw=new THREE.Mesh(new THREE.RingGeometry(0.05,0.75,24,1),new THREE.MeshBasicMaterial({map:H.swirlTex,transparent:true,opacity:0,depthWrite:false}));sw.rotation.x=-Math.PI/2;sw.position.set(ex+nx*0.45,0,ez+nz*0.45);sw.renderOrder=6;sw.visible=false;c.grp.add(sw)}
  return{sp:sp,ex:ex,ez:ez,pv:pv,tan:tan,boil:boil,flo:flo,sw:sw,bh:0,so:0,fa:0,ang:0,gq:0,fq:0,ph:x*0.7+z}}
function flapsUpdate(c,dt,api){var w=api.world,S=w.S,pl=api.pl,R=Math.random;
  c.flaps.forEach(function(F){var f=flapOf(w,F.sp.d),d=f&&f.d,sp=F.sp;if(!f)return;
    var tgt=f.jam?0.62+0.06*Math.sin(c.t*1.3+F.ph):Math.min(0.85,d.mul*0.8+(d.mul>0.05&&d.flow>0.002?0.04*Math.sin(c.t*9+F.ph):0));
    F.ang+=(tgt-F.ang)*Math.min(1,dt*(f.jam?2:5));F.pv.rotation.x=-F.ang;
    if(F.tan&&F.tan.visible&&!f.jam){F.tan.visible=false;api.splash(F.ex+sp.nx*0.5,w.tideS.lv,F.ez+sp.nz*0.5,10,0.8)}
    var near=Math.hypot(pl.x-sp.x,pl.z-sp.z);
    if(!f.jam&&d.mul>0.02&&d.flow>0.002&&near<40){F.gq+=Math.min(40,d.flow*500)*dt;while(F.gq>=1){F.gq--;var s=(R()-0.5)*0.22,mx=F.ex+sp.nx*0.34,mz=F.ez+sp.nz*0.34,sx=sp.nz?s:0,sz=sp.nx?s:0,v=0.9+R()*1.3;
        api.drop(mx+sx,sp.y-0.06+R()*0.1,mz+sz,sp.nx*v+sx,0.2+R()*0.5,sp.nz*v+sz,0.8)}}
    // jammed with the sea higher: the gully on land fountains
    var on=f.state===-1&&d.back>0.003,i=d.i,y=S.g[i]+S.d[i],lv=w.tideS.lv,sub=lv>sp.y+0.12;
    if(F.flo){var fo=F.flo;if(f.jam){fo.visible=sub;if(sub){fo.position.y=lv+0.01+0.02*Math.sin(c.t*1.7+F.ph);fo.rotation.y=0.15*Math.sin(c.t*0.4+F.ph)}}
      else if(fo.visible){F.fa+=dt;fo.position.x+=sp.nx*dt*0.35;fo.position.z+=sp.nz*dt*0.35;fo.position.y=lv+0.01;fo.scale.setScalar(Math.max(0.01,1-F.fa/7));if(F.fa>7)fo.visible=false}}   // freed: it drifts off
    if(F.sw){F.so+=((on&&sub?Math.min(0.8,d.back*5):0)-F.so)*Math.min(1,dt*2);F.sw.visible=F.so>0.02;if(F.sw.visible){F.sw.material.opacity=F.so;F.sw.position.y=lv+0.015;F.sw.rotation.z+=dt*(1.5+F.so*3)}}
    if(F.boil){var hb=on?0.06+d.back*1.3:0,b=F.boil;F.bh+=(hb-F.bh)*Math.min(1,dt*3);b.visible=F.bh>0.01;
      if(b.visible){var wb=1+0.08*Math.sin(c.t*11+F.ph)+0.05*Math.sin(c.t*17.3);b.position.y=y-0.02;b.scale.set(1+F.bh*0.6,F.bh/0.4*wb,1+F.bh*0.6)}}
    if(on){F.fq+=Math.min(90,d.back*420)*dt;while(F.fq>=1){F.fq--;var a=R()*6.283,q=R()*0.3,v2=0.25+0.6*R();
        c.drops.add(d.x+Math.cos(a)*q,y+0.05,d.z+Math.sin(a)*q,Math.cos(a)*v2,1.5+d.back*8*(0.6+R()*0.6),Math.sin(a)*v2,0.75)}
      if(c.t-(F.rt||0)>0.3){F.rt=c.t;api.ring(d.x,y,d.z,0.9+d.back*4,0.7)}
      var dd=Math.hypot(pl.x-d.x,pl.z-d.z);if(dd<18&&c.t-(F.st||0)>0.9){F.st=c.t;api.sfx('tide_gurgle',Math.min(1,d.back*4)/(1+dd*0.15))}}})}

// ---------------------------------------------------------------- flood boards: three in each slot, the rest stacked nearby; each drops into its grooves
function boardsVis(c,list){var THREE=root.THREE,w=c.w,n=list.length*3,im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),n),col=new THREE.Color(),o3=new THREE.Object3D(),k;
  im.frustumCulled=false;c.grp.add(im);for(k=0;k<n;k++){col.setHex([0x8a6a42,0x7a5c38,0x957650][k%3]);im.setColorAt(k,col)}if(im.instanceColor)im.instanceColor.needsUpdate=true;
  var B=c.B.plain,slots=list.map(function(o){var f=w.fixtureById(o.f),sy=w.groundAt((o.sp.x0+o.sp.x1)/2,o.sp.z);
    [o.x0,o.x1].forEach(function(x){B.box(x-0.06,o.sill-0.02,o.z-0.09,x+0.06,o.sill+1.0,o.z+0.09,0x4a4f53)});   // steel grooves either side
    B.box(o.sp.x0+0.2,sy,o.sp.z-0.16,o.sp.x0+0.32,sy+0.05,o.sp.z+0.16,0x5b4a36);B.box(o.sp.x1-0.32,sy,o.sp.z-0.16,o.sp.x1-0.2,sy+0.05,o.sp.z+0.16,0x5b4a36);   // bearers under the stack
    return{o:o,f:f,a:[0,0,0],sy:sy+0.05,len:o.x1-o.x0-0.05}});
  function pose(s,k,j){var o=s.o,a=s.a[k],mx=(o.x0+o.x1)/2,sx=(o.sp.x0+o.sp.x1)/2,sy=s.sy+0.036+(2-k)*0.074,ry=o.sill+k*0.3+0.15,top=o.sill+1.25,px,py,pz,rx;
    if(a<=0.75){var t=a/0.75;t=t*t*(3-2*t);px=sx+(mx-sx)*t;pz=o.sp.z+(o.z-o.sp.z)*t;py=sy+(top-sy)*t+0.5*Math.sin(Math.PI*t);rx=-Math.PI/2*(1-t)}
    else{var t2=(a-0.75)/0.25;px=mx;pz=o.z;py=top+(ry-top)*t2*t2;rx=0}
    o3.position.set(px,py,pz);o3.rotation.set(rx,0,0);o3.scale.set(s.len,0.29,0.07);o3.updateMatrix();im.setMatrixAt(j,o3.matrix)}
  function all(){slots.forEach(function(s,si){for(var k=0;k<3;k++)pose(s,k,si*3+k)});im.instanceMatrix.needsUpdate=true}
  slots.forEach(function(s){for(var k=0;k<3;k++)s.a[k]=k<s.f.state?1:0});all();
  return{update:function(dt,api){var dirty=0;slots.forEach(function(s,si){for(var k=0;k<3;k++){var tg=k<s.f.state?1:0,a=s.a[k];if(a===tg)continue;dirty=1;
      var na=tg>a?Math.min(1,a+dt*2.3):Math.max(0,a-dt*2.3);s.a[k]=na;
      if(na===1){var o=s.o,mx=(o.x0+o.x1)/2,i=w.cell(mx,o.z),dep=i>=0?w.S.d[i]:0;if(dep>0.02)api.splash(mx,o.sill+dep,o.z,10,0.8);api.ring(mx,o.sill+Math.max(dep,0.01),o.z,1.2,0.6)}}});
    if(dirty)all()}}}

// ---------------------------------------------------------------- gulls (one instanced mesh; the wings beat by stretching the model up and down)
function gullsVis(c,n){var THREE=root.THREE,P=[0,0,0.32,-0.06,0,0.02,0,0.05,0.02, 0,0,0.32,0,0.05,0.02,0.06,0,0.02, -0.06,0,0.02,0,0.02,-0.28,0,0.05,0.02, 0,0.05,0.02,0,0.02,-0.28,0.06,0,0.02],k;
  [1,-1].forEach(function(s){var rf=[-0.05*s,0,0.1],rb=[-0.05*s,0,-0.08],mf=[-0.48*s,0.14,0.04],mb=[-0.48*s,0.14,-0.08],tp=[-0.92*s,0.04,-0.15];[rf,mf,rb, rb,mf,mb, mf,tp,mb].forEach(function(v){P.push(v[0],v[1],v[2])})});
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();
  var im=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xf3f2ee,side:THREE.DoubleSide}),n),o3=new THREE.Object3D(),G=[],R=c.H.rnd(c.w.def.seed*3+1);im.frustumCulled=false;c.grp.add(im);
  for(k=0;k<n;k++)G.push({cx:c.dw*0.5+(R()-0.5)*40,cz:c.dh*0.5+(c.V.side==='n'?-12:0)+(R()-0.5)*30,cxo:c.V.side==='e'?14:0,r:8+R()*16,y:7+R()*9,w:(0.16+R()*0.22)*(R()<0.5?-1:1),ph:R()*6.283,fl:R()*6.283});
  return{update:function(t){for(var k=0;k<n;k++){var q=G[k],a=q.ph+q.w*t,x=q.cx+q.cxo+Math.cos(a)*q.r,z=q.cz+Math.sin(a)*q.r,s=q.w<0?-1:1,flap=Math.sin(t*0.45+q.fl)>0.25;
      o3.position.set(x,q.y+Math.sin(t*0.3+q.ph)*0.8,z);o3.rotation.set(0,Math.atan2(-Math.sin(a)*s,Math.cos(a)*s),-s*0.32);o3.scale.set(1.15,flap?Math.cos(t*9+q.fl)*1.1:0.35,1.15);o3.updateMatrix();im.setMatrixAt(k,o3.matrix)}
    im.instanceMatrix.needsUpdate=true}}}

// ---------------------------------------------------------------- moored boats: one instanced hull; they ride the tide, and sit on the mud when it leaves them
function boatsVis(c,list){var THREE=root.THREE,H=c.H,b=new H.Batch();
  b.blob(0,0.1,0,0.95,0.42,2.3,0xf2efe8);b.blob(0,0.28,0,0.97,0.1,2.32,0x8a8f96);b.box(-0.8,0.44,-1.8,0.8,0.5,1.7,0xb9a274);   // hull, a rubbing strake, the deck
  b.box(-0.55,0.5,-0.4,0.55,1.25,0.8,0xf2efe8);b.box(-0.56,0.95,-0.42,0.56,1.12,0.82,0x24333f);b.box(-0.6,1.25,-0.45,0.6,1.32,0.85,0x6d7378);b.rod(0,1.3,0.2,0,3.2,0.2,0.03,0x8b9499);   // a wheelhouse, a mast
  var tmp=new THREE.MeshLambertMaterial(),geo=b.mesh(tmp).geometry,im=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}),list.length),col=new THREE.Color(),o3=new THREE.Object3D();
  tmp.dispose();im.frustumCulled=false;list.forEach(function(q,k){col.setHex(q[4]||0xffffff);im.setColorAt(k,col)});if(im.instanceColor)im.instanceColor.needsUpdate=true;c.grp.add(im);
  var bed=list.map(function(q){return bedAt(c.w,c.V,q[0],q[1])});
  return{update:function(t,lv){list.forEach(function(q,k){var fl=lv-0.12>bed[k],y=fl?lv-0.12+Math.sin(t*1.1+k*2)*0.06*c.V.swell*8:bed[k]+0.16;
      o3.position.set(q[0],y,q[1]);o3.rotation.set(fl?Math.sin(t*0.9+k)*0.03:0.02,q[2]+(fl?Math.sin(t*0.13+k)*0.06:0),fl?Math.sin(t*1.3+k*1.7)*0.05:0.16);o3.scale.setScalar(q[3]);o3.updateMatrix();im.setMatrixAt(k,o3.matrix)});
    im.instanceMatrix.needsUpdate=true}}}

// ---------------------------------------------------------------- a wave hits the wall
function waveHit(c,api){var w=api.world,ts=w.tideS,V=c.V,pl=api.pl,n=V.side==='n',H=ts.lastH||0.2,big=ts.lastBig||0,lv=ts.lv,k,R=Math.random,
    pa=n?pl.x:pl.z,dist=Math.max(0,n?pl.z-V.face:V.face-pl.x),m=big===2?1.6:big?1.25:1;
  c.hit=Math.min(1.3,0.55+H*1.2*m);
  function add(sys,a,o,y,va,up,land,life){if(n)sys.add(a,y,V.face-o,va,up,land,life);else sys.add(V.face+o,y,a,-land,up,va,life)}
  var N=Math.round((34+H*70)*m);for(k=0;k<N;k++)add(c.drops,pa+(R()-0.5)*40,0.12+R()*0.3,lv+0.05+R()*0.2,(R()-0.5)*0.8,(2.4+H*7.5*m)*(0.5+R()*0.65),0.6+R()*2.6,1.1+R()*0.9);
  N=Math.round((8+H*16)*m);for(k=0;k<N;k++)add(c.mist,pa+(R()-0.5)*36,0.3,lv+0.4+R()*1.2*m,(R()-0.5)*0.6,1.2+R()*2.2*m,0.8+R()*1.6,2.2+R()*1.6);
  var secs=w.def.tide.waves.sections,over=[],held=[];
  ts.hits.forEach(function(h){var sec=null;secs.forEach(function(s){if(s.id===h.id)sec=s});if(!sec||h.over<-0.4)return;var r=sec.r,cnt=Math.round(12+Math.max(0,h.over+0.4)*70);
    for(k=0;k<cnt;k++)c.drops.add(r[0]+R()*(r[2]-r[0]),lv+H*0.8,r[1]+R()*0.3,(R()-0.5)*0.8,2+R()*3.5*m+Math.max(0,h.over)*4,1.5+R()*3,1.2+R()*0.6);
    if(h.vol>0.002){over.push(h.id);var lz=r[3]+0.4;for(k=0;k<4;k++){var lx=r[0]+R()*(r[2]-r[0]),ly=w.groundAt(lx,lz)+w.depthAt(lx,lz);api.splash(lx,ly,lz,8,0.9);api.ring(lx,ly,lz,1.4,0.9)}}
    else if(big)held.push(h.id)});
  api.sfx('tide_crash',clamp((0.3+H*1.6*m)/(1+dist*dist*0.004),0.05,1.4));
  if(dist<10)api.kick(Math.min(2.5,(1.6-dist*0.14)*H*3*m));
  // a word the first time each low place lets the sea in, and when a big wave is stopped by what the player put there
  if(V.over)over.forEach(function(id){if(V.over[id]&&!c.said[id]){c.said[id]=1;api.toast(api.T(V.over[id]),3.2)}});
  if(V.held&&big)V.held(w,held,big).forEach(function(msg){if(!c.said[msg]){c.said[msg]=1;api.toast(api.T(msg),3.6)}})}

// ---------------------------------------------------------------- every job's look: the shared parts, then the job's own (extra)
function tideLook(L,w,H,B,grp,opt,extra){var THREE=root.THREE,V=w.def.vis,c={L:L,w:w,H:H,B:B,grp:grp,opt:opt,V:V,dw:w.def.w,dh:w.def.h,t:0,hit:0,said:{},hitN:w.tideS.nHit,
    iron:new THREE.MeshLambertMaterial({color:0x2f3336})};
  w._tv=c;c.sea=seaMesh(c);c.blank=seaCells(c);
  var dt0=dotTex();c.drops=particles(c,320,0.11,0.92,dt0,9.5,0.1);c.mist=particles(c,110,1.6,0.2,dt0,0.45,0.9);
  c.flaps=(V.flaps||[]).map(function(sp){return flapVis(c,sp)});c.boards=V.slots?boardsVis(c,V.slots):null;
  (V.gauges||[]).forEach(function(g){gauge(c,g)});c.gulls=V.gulls?gullsVis(c,V.gulls):null;c.boats=V.boats?boatsVis(c,V.boats):null;
  var ex=extra?extra(c):null;
  return{enter:function(api){blankSea(c);if(ex&&ex.enter)ex.enter(api)},
    update:function(dt,time,api){var w=api.world,ts=w.tideS,u=c.sea.u,td=w.def.tide,pl=api.pl;c.t+=dt;u.uLv.value=ts.lv;
      if(td.waves){var cr=4.6*Math.max(0,ts.waveT);u.uCr.value=cr;u.uCh.value=(0.1+1.35*waveH(w))*(1-sm(26,42,cr))}
      if(ts.nHit!==c.hitN){c.hitN=ts.nHit;waveHit(c,api)}
      c.hit=Math.max(0,c.hit-dt*0.45);u.uHit.value=c.hit;
      blankSea(c);
      var day=Math.min(1,api.U.uDay.value+0.12);c.drops.mat.color.setScalar(0.3+0.7*day);c.mist.mat.color.setScalar(0.28+0.72*day);c.drops.step(dt);c.mist.step(dt);
      flapsUpdate(c,dt,api);if(c.boards)c.boards.update(dt,api);if(c.gulls)c.gulls.update(c.t);if(V.gulls&&c.t>(c.gullT||4)){c.gullT=c.t+5+Math.random()*11;api.sfx('tide_gull',0.4+Math.random()*0.6)}if(c.boats)c.boats.update(c.t,ts.lv);
      // a sheltered harbour: now and then a small wave slaps the wall near you
      if(V.slap&&c.t>(c.slapT||0)){c.slapT=c.t+1.5+Math.random()*3;var n=V.side==='n',dist=n?pl.z-V.face:V.face-pl.x;if(dist<9)for(var k=0;k<10;k++){var a=(n?pl.x:pl.z)+(Math.random()-0.5)*8,o=0.08+Math.random()*0.15,
        x=n?a:V.face+o,z=n?V.face-o:a;c.drops.add(x,ts.lv+0.02,z,(Math.random()-0.5)*0.3,0.8+Math.random()*1.2,(n?-1:1)*0.3,0.6)}}
      if(ex&&ex.update)ex.update(dt,time,api)}}}
// the sound of the place: the sea on the wall (louder near it and for a while after a wave), and a gusting wind
function tideAmb(w,pl,api){var V=w.def.vis,c=w._tv,n=V.side==='n',d=Math.max(0,n?pl.z-V.face:V.face-pl.x),t=w.t;
  var surf=(V.surf||0.4)*(0.6+0.25*Math.sin(t*0.5)+0.15*Math.sin(t*1.7+1))/(1+d*0.07)+(c?c.hit*0.6/(1+d*0.05):0),wind=(V.wind||0.3)*(0.7+0.2*Math.sin(t*0.37)+0.18*Math.sin(t*1.13+2)*Math.sin(t*0.21));
  var o={surf:Math.min(1,surf),wind:wind};if(V.amb)V.amb(w,pl,api,o);return o}

// ---------------------------------------------------------------- the blocks' kinds (b.wall(..., 'tide_...'))
if(VIS){(function(){var K=root.EWLook.kind,SH=root.EWLook.H.shade;
  // the harbour quay: granite courses, a coping that overhangs the water, weed below low water and a dark band to high water
  K('tide_quay',function(B,b){var top=b.y1,bot=b.y0;B.brick.box(b.x0,bot,b.z0,b.x1,top-0.12,b.z1,b.col,LAY.rubble);for(var q=b.x0;q<b.x1-0.01;q+=1.5)B.plain.box(q+0.004,top-0.12,b.z0-0.1,Math.min(b.x1,q+1.5)-0.004,top,b.z1,SH(0x9e9a91,0.94+0.1*((q*7)%3)/3),LAY.stone);
    B.plain.box(b.x0,bot,b.z0-0.02,b.x1,-0.95,b.z0,0x26302a,LAY.rubble);B.plain.box(b.x0,-0.95,b.z0-0.015,b.x1,0.45,b.z0,0x4c5244,LAY.rubble)});
  K('tide_rail',function(B,b){railX(B.plain,b.x0+0.05,b.x1-0.05,(b.z0+b.z1)/2,b.base||b.y0+0.6,b.col)});
  K('tide_chain',function(B,b){var base=b.base||b.y0+0.6,z=(b.z0+b.z1)/2;[b.x0+0.06,b.x1-0.06].forEach(function(x){B.plain.box(x-0.06,base,z-0.06,x+0.06,base+1.1,z+0.06,b.col);B.plain.blob(x,base+1.12,z,0.08,0.05,0.08,b.col)});
    [0.95,0.5].forEach(function(hy){for(var k=0;k<=18;k++){var t=k/18,x=b.x0+0.06+(b.x1-b.x0-0.12)*t;B.plain.blob(x,base+hy-0.28*4*t*(1-t),z,0.045,0.03,0.025,0x3a3d40,k%2?1.57:0)}})});
  K('tide_step',function(B,b){B.brick.box(b.x0,b.y0,b.z0,b.x1,b.y1-0.05,b.z1,b.col,LAY.stone);B.plain.box(b.x0,b.y1-0.05,b.z0-0.03,b.x1,b.y1,b.z1,SH(b.col,1.1),LAY.stone)});
  K('tide_bollard',function(B,b){var base=b.base||b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;B.plain.turn([[0,0],[0.25,0],[0.25,0.035],[0.2,0.055],[0.175,0.09],[0.155,0.2],[0.15,0.32],[0.17,0.37],[0.23,0.4],[0.245,0.44],[0.225,0.485],[0.14,0.51],[0,0.515]],x,base,z,b.col,LAY.metal,22)});
  K('tide_granite',function(B,b){B.brick.box(b.x0,b.y0,b.z0,b.x1,b.y1-0.15,b.z1,b.col,LAY.rubble);B.plain.box(b.x0-0.05,b.y1-0.15,b.z0-0.05,b.x1+0.05,b.y1,b.z1+0.05,SH(b.col,1.12),LAY.stone,0.02)});
  K('tide_pots',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;for(var l=0;l<2;l++){var y=gy+l*0.44;B.wood.box(x-0.42,y,z-0.28,x+0.42,y+0.05,z+0.28,0x6a5236);B.plain.blob(x,y+0.05,z,0.4,0.36,0.26,b.col,0);
      [-0.25,0,0.25].forEach(function(o){B.plain.rod(x+o,y+0.05,z-0.27,x+o,y+0.38,z,0.012,0xb89a5a);B.plain.rod(x+o,y+0.38,z,x+o,y+0.05,z+0.27,0.012,0xb89a5a)})}});
  K('tide_fishbox',function(B,b){var gy=b.y0+0.6,cs=[0x2f6fa0,0xc0463a,0xe58a3a];for(var l=0;l<3;l++){var o=(l%2)*0.04;B.plain.box(b.x0+0.02+o,gy+l*0.19,b.z0+0.05,b.x1-0.02+o,gy+l*0.19+0.18,b.z1-0.05,cs[l])}});
  K('tide_dinghy',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,hx=(b.x1-b.x0)/2,hz=(b.z1-b.z0)/2;   // a dinghy turned upside down on the cobbles
    B.plain.blob(x,gy+0.02,z,hx,0.5,hz*0.95,b.col);B.plain.blob(x,gy+0.02,z,hx+0.02,0.14,hz*0.95+0.02,0xf2efe8);B.wood.box(b.x0+0.15,gy+0.48,z-0.03,b.x1-0.15,gy+0.56,z+0.03,0x6d5a42)});
  K('tide_seawall',function(B,b){var lx=b.x1-b.x0>=b.z1-b.z0;seaWallRun(B,SH,b.x0,b.x1,b.z0,b.z1,b.y1,b.deep!=null?b.deep:b.y0,b.col,lx&&b.lip,lx?b.stain:null)});
  K('tide_hut',function(B,b,H){hut(B,b,H)});
  K('tide_bin',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;B.plain.cyl(x,gy,z,0.24,0.85,b.col);B.plain.cyl(x,gy+0.85,z,0.27,0.08,SH(b.col,0.8))});
  // the race's banks: a stone kerb half a metre above the yard, its faces running down to the bed of the race, with iron
  // railings on it (about 1.2 m in all), so the water in the race, the gate and the wheel can be seen from the yard
  K('tide_parapet',function(B,b){var gy=b.y0+0.6,top=gy+0.5,z=(b.z0+b.z1)/2,n=Math.max(2,Math.round((b.x1-b.x0)/0.9)),k,x,rc=0x2b3034;
    B.brick.box(b.x0,-1.25,b.z0,b.x1,top,b.z1,b.col,LAY.rubble);B.plain.box(b.x0-0.03,top,b.z0-0.05,b.x1+0.03,top+0.1,b.z1+0.05,SH(b.col,1.12),LAY.stone);
    for(k=0;k<=n;k++){x=b.x0+0.08+(b.x1-b.x0-0.16)*k/n;B.plain.box(x-0.03,top+0.1,z-0.03,x+0.03,top+0.72,z+0.03,rc)}
    B.plain.rod(b.x0+0.05,top+0.7,z,b.x1-0.05,top+0.7,z,0.03,rc);B.plain.rod(b.x0+0.05,top+0.38,z,b.x1-0.05,top+0.38,z,0.018,rc)});
  // the mill: whitewashed stone over the race (its roof, and the part over the race, are in the job's look)
  function mill(B,b,south){var gy=b.y0+0.6,c=b.col,y1=b.y1;B.brick.box(b.x0,-1.25,b.z0,b.x1,y1,b.z1,c,LAY.render);B.plain.box(b.x0-0.03,gy-0.05,b.z0-0.03,b.x1+0.03,gy+0.35,b.z1+0.03,SH(c,0.72),LAY.stone);
    for(var z=b.z0+1.0;z<b.z1-0.6;z+=1.9){winX(B,b.x0,-1,z,gy+1.3,0.9,1.1);winX(B,b.x1,1,z,gy+1.3,0.9,1.1);winX(B,b.x0,-1,z,gy+3.3,0.9,1.0);winX(B,b.x1,1,z,gy+3.3,0.9,1.0)}
    if(south){winZ(B,b.z1,1,19.6,gy+3.3,0.9,1.0);winZ(B,b.z1,1,22.4,gy+3.3,0.9,1.0);B.plain.box(20.4,gy,b.z1,21.6,gy+2.2,b.z1+0.06,0x4e3b28);B.plain.box(20.3,gy+2.2,b.z1,21.7,gy+2.3,b.z1+0.09,0xf1eee6)}
    else{winZ(B,b.z0,-1,21,gy+3.3,1.1,1.2);B.plain.box(20.3,gy+1.3,b.z0-0.06,21.7,gy+2.9,b.z0,0x4e3b28);B.wood.box(20.9,y1-0.3,b.z0-1.3,21.1,y1-0.1,b.z0,0x5b4630)}}   // a loading door and its hoist beam
  K('tide_mill',function(B,b){mill(B,b,false)});K('tide_millS',function(B,b){mill(B,b,true)});
  K('tide_quayE',function(B,b){var top=b.y1,bot=b.deep!=null?b.deep:b.y0;B.brick.box(b.x0,bot,b.z0,b.x1,top-0.12,b.z1,b.col,LAY.rubble);B.plain.box(b.x0,top-0.12,b.z0,b.x1+0.1,top,b.z1,0x9e9a91,LAY.stone);
    B.plain.box(b.x1,bot,b.z0,b.x1+0.02,-1.3,b.z1,0x26302a);B.plain.box(b.x1,-1.3,b.z0,b.x1+0.015,0.4,b.z1,0x4c5244)});
  K('tide_sacks',function(B,b,H){var gy=b.y0+0.6,cs=[0xd8ccb0,0xcfc2a2,0xe0d6bc],k=0;B.wood.box(b.x0+0.1,gy,b.z0+0.1,b.x1-0.1,gy+0.12,b.z1-0.1,0x8a6a42);
    for(var l=0;l<2;l++)for(var x=b.x0+0.45+l*0.3;x<b.x1-0.3;x+=0.62)[b.z0+0.42,b.z1-0.42].forEach(function(z){H.parts.bag(B.plain,x,gy+0.27+l*0.3,z,k*0.7,cs[k++%3],1.02)})});
  K('tide_cart',function(B,b,H){var gy=b.y0+0.6,mz=(b.z0+b.z1)/2,c=b.col;B.wood.box(b.x0+0.25,gy+0.75,b.z0+0.1,b.x1-0.25,gy+0.85,b.z1-0.1,c);
    B.wood.box(b.x0+0.25,gy+0.85,b.z0+0.1,b.x0+0.31,gy+1.3,b.z1-0.1,c);B.wood.box(b.x1-0.31,gy+0.85,b.z0+0.1,b.x1-0.25,gy+1.3,b.z1-0.1,c);B.wood.box(b.x0+0.25,gy+0.85,b.z1-0.16,b.x1-0.25,gy+1.3,b.z1-0.1,c);
    [b.x0+0.16,b.x1-0.16].forEach(function(x){H.M4.makeRotationZ(Math.PI/2).scale(H.V.set(0.62,0.08,0.62)).setPosition(x,gy+0.62,mz);B.wood.geo(H.UNIT.cyl,H.M4,0x5b4630);B.plain.cyl(x-0.06,gy+0.56,mz,0.06,0.12,0x2b2f33)});
    B.wood.rod(b.x0+0.5,gy+0.78,b.z0+0.1,b.x0+0.6,gy+0.06,b.z0-1.5,0.045,c);B.wood.rod(b.x1-0.5,gy+0.78,b.z0+0.1,b.x1-0.6,gy+0.06,b.z0-1.5,0.045,c)});
  K('tide_stone',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;B.plain.turn([[0,0],[0.7,0],[0.72,0.03],[0.72,0.25],[0.7,0.28],[0.16,0.285],[0.15,0.27],[0.15,0.2],[0,0.2]],x,gy,z,b.col,LAY.stone,30);for(var k=0;k<10;k++){var a=k/10*6.283;B.plain.box(x+Math.cos(a)*0.44-0.012,gy+0.279,z+Math.sin(a)*0.44-0.012,x+Math.cos(a)*0.44+0.012,gy+0.286,z+Math.sin(a)*0.44+0.012,0x6d675e)}});
  // the boathouse: rendered walls with tall windows down the sides (its roof, the wall over the doors and the sign are in the look)
  function bh(B,b,s){var gy=b.y0+0.6,c=b.col;B.plain.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,c,LAY.render);B.plain.box(b.x0-0.04,gy-0.05,b.z0-0.04,b.x1+0.04,gy+0.4,b.z1+0.04,SH(c,0.7));
    var x=s<0?b.x0:b.x1;for(var z=10.2;z<15.5;z+=2.2)winX(B,x,s,z,gy+1.6,0.9,2.0)}
  K('tide_boathouse',function(B,b){bh(B,b,-1)});K('tide_boathouseE',function(B,b){bh(B,b,1)});
  K('tide_jamb',function(B,b){var gy=b.y0+0.6;B.plain.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,b.col,LAY.render);B.plain.box(b.x0-0.04,gy-0.05,b.z0-0.04,b.x1+0.04,gy+0.4,b.z1+0.04,SH(b.col,0.7))});
  // the lifeboat on its cradle: navy hull, orange wheelhouse, its bow to the sea
  K('tide_lifeboat',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;B.plain.box(x-0.9,gy,z-1.7,x+0.9,gy+0.34,z+1.7,0x3a3d40);
    B.plain.blob(x,gy+1.08,z,1.28,0.74,2.15,0x203c66);B.plain.blob(x,gy+1.42,z,1.3,0.12,2.17,0xf2efe8);B.plain.blob(x,gy+1.5,z-1.6,0.6,0.35,0.9,0x203c66);
    B.plain.box(x-0.9,gy+1.5,z-0.7,x+0.9,gy+1.62,z+1.85,0x2c3a44);B.plain.box(x-0.7,gy+1.62,z-0.4,x+0.7,gy+2.5,z+0.9,0xe0701c);B.glass.box(x-0.71,gy+2.05,z-0.42,x+0.71,gy+2.38,z+0.92,0x24333f);
    B.plain.rod(x,gy+2.5,z+0.2,x,gy+3.6,z+0.2,0.04,0xd8d2c6);B.plain.blob(x,gy+3.62,z+0.2,0.07,0.07,0.07,0x2f6fa0)});
  K('tide_pitrail',function(B,b){var gy=b.y0+0.6,top=gy+1.0,c=b.col,k;if(b.x1-b.x0>=b.z1-b.z0){var z=(b.z0+b.z1)/2;for(k=b.x0+0.05;k<=b.x1;k+=1.0)B.plain.box(k-0.03,gy,z-0.03,k+0.03,top,z+0.03,c);B.plain.rod(b.x0,top,z,b.x1,top,z,0.03,c);B.plain.rod(b.x0,gy+0.55,z,b.x1,gy+0.55,z,0.025,c)}
    else{var x=(b.x0+b.x1)/2;for(k=b.z0+0.05;k<=b.z1;k+=1.0)B.plain.box(x-0.03,gy,k-0.03,x+0.03,top,k+0.03,c);B.plain.rod(x,top,b.z0,x,top,b.z1,0.03,c);B.plain.rod(x,gy+0.55,b.z0,x,gy+0.55,b.z1,0.025,c)}});
  K('tide_mast',function(B,b){var gy=b.y0+0.6,x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;B.plain.box(x-0.3,gy,z-0.3,x+0.3,gy+0.12,z+0.3,0x6d7378);B.plain.cyl(x,gy,z,0.13,b.y1-gy,b.col)});
  // seaweed (wet, flat clumps) and wrack (rope ends, net floats, driftwood)
  root.EWLook.debrisKind(3,{geo:function(){var T=root.THREE,P=[];[[0,0,0.2],[0.95,0.012,0.17],[-0.85,0.02,0.16],[2.3,0.006,0.13]].forEach(function(q){var g=new T.IcosahedronGeometry(1,0);if(g.index)g=g.toNonIndexed();   // four flat fronds from one holdfast
    g.scale(q[2],0.022,0.055);g.translate(q[2]*0.55,q[1],0);g.rotateY(q[0]);P.push.apply(P,g.attributes.position.array)});var G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.computeVertexNormals();return G},cols:[0x4a4a1e,0x5b5524,0x3e3a19,0x6b5a2a],lift:0.02,scale:1,shadow:false});
  root.EWLook.debrisKind(4,{geo:function(){var g=new root.THREE.CylinderGeometry(0.045,0.05,0.36,6);g.rotateZ(Math.PI/2);return g},cols:[0xd9c7a0,0xe8702a,0x2f6fa0,0xc9b48a],lift:0.035,scale:1,shadow:true});
  // the boat hook in your hands: a long ash pole, a brass ferrule, a spike and a hook
  root.EWLook.toolModel('tide_hook',function(k){return k.pole(function(h){var br=k.L(0xc9a64a);h.add(k.box(0.05,0.05,0.1,br,0,0,0.03));h.add(k.box(0.022,0.022,0.2,k.steel,0,0,-0.1));
    var p=[[0,0,-0.03],[0,0.06,-0.04],[0,0.11,-0.01],[0,0.13,0.04],[0,0.11,0.08]];for(var i=0;i<p.length-1;i++)h.add(k.rod(new k.THREE.Vector3(p[i][0],p[i][1],p[i][2]),new k.THREE.Vector3(p[i+1][0],p[i+1][1],p[i+1][2]),0.011,0.011,k.steel))},1.6)});
})()}

// ---------------------------------------------------------------- light and sky
root.EWEnvs=root.EWEnvs||{};
root.EWEnvs.tide_day={fog:0xd3dfe4,zen:0x3f7fc0,hor:0xd6e4ec,sunC:0xfff0d0,sunL:0xfff0d8,sun:1.0,hemi:0.62,hemiSky:0xbcd4ea,hemiGnd:0x7d7464,fogN:70,fogF:290,day:1,sunDir:[-0.3,0.42,-0.86]};   // a clear morning, the sun over the harbour
root.EWEnvs.tide_day2={fog:0xaeb8bd,zen:0x5d6f80,hor:0xbcc5c9,sunC:0xe2ddcf,sunL:0xd9dde0,sun:0.55,hemi:0.85,hemiSky:0xc8d2da,hemiGnd:0x6f6a60,fogN:40,fogF:240,day:0.86,air:0.07,sunDir:[0.25,0.55,-0.8]};   // grey and blowing
root.EWEnvs.tide_day3={fog:0xe6dccd,zen:0x5b8fc8,hor:0xf0dcc2,sunC:0xffd59a,sunL:0xffd8a8,sun:1.0,hemi:0.6,hemiSky:0xc9d8e8,hemiGnd:0x7a6c50,fogN:60,fogF:280,day:1,sunDir:[0.85,0.33,0.22]};   // early, the sun low over the estuary
root.EWEnvs.tide_dusk={fog:0xb88a74,zen:0x2f4a78,hor:0xeea070,sunC:0xff9a50,sunL:0xffb070,sun:0.72,hemi:0.48,hemiSky:0x9aa6c8,hemiGnd:0x5a4a40,fogN:40,fogF:250,day:0.78,torch:0,sunDir:[-0.5,0.2,-0.84]};   // sunset over the sea
root.EWEnvs.tide_night={fog:0x141d2b,zen:0x0a1322,hor:0x1d2a40,sunC:0x000000,sunL:0x6a7fb0,sun:0.16,hemi:0.3,hemiSky:0x4a5a80,hemiGnd:0x1a1a22,fogN:22,fogF:170,day:0.2,torch:0.8,air:0.03,sunDir:[-0.5,0.2,-0.84]};
root.EWEnvs.tide_lit={fog:0x1a2230,zen:0x0a1322,hor:0x1d2a40,sunC:0x000000,sunL:0x6a7fb0,sun:0.16,hemi:0.46,hemiSky:0xf0d6b0,hemiGnd:0x3e3a32,fogN:24,fogF:175,day:0.4,torch:0.25,air:0.03,sunDir:[-0.5,0.2,-0.84]};   // the floodlights on

// ---------------------------------------------------------------- sounds, made in code
root.EWSfx=root.EWSfx||{};
root.EWSfx.tide_tug=function(A,v){A.nz(0.22,'bandpass',700,320,0.2*v,2.5);A.tone(0.12,'triangle',150,110,0.04*v)};                 // pulling at rope and weed
root.EWSfx.tide_clunk=function(A,v){A.tone(0.28,'sine',110,42,0.55*v);A.nz(0.16,'lowpass',1300,200,0.28*v);A.tone(0.09,'square',230,140,0.05*v)};   // iron shutting on iron
root.EWSfx.tide_creak=function(A,v){A.nz(0.3,'bandpass',420,260,0.14*v,7);A.tone(0.22,'sawtooth',96,82,0.025*v)};
root.EWSfx.tide_board=function(A,v){A.tone(0.2,'triangle',190,92,0.3*v);A.nz(0.14,'lowpass',900,200,0.3*v);A.tone(0.14,'sine',92,58,0.4*v,0.05)};   // a board dropping into its grooves
root.EWSfx.tide_ratchet=function(A,v){for(var k=0;k<4;k++)A.tone(0.03,'square',1250,900,0.035*v,k*0.07);A.nz(0.3,'bandpass',2000,1500,0.04*v,8)};
root.EWSfx.tide_crash=function(A,v){A.tone(0.6,'sine',72,30,0.55*Math.min(1.2,v));A.nz(1.7,'lowpass',2600,240,0.5*v);A.nz(1.0,'bandpass',900,380,0.28*v,1.2);A.nz(2.4,'highpass',4200,1900,0.1*v);
  if(v>0.9)A.tone(0.9,'sine',48,26,0.4*Math.min(1.3,v),0.08)};   // the boom, the wash, the spray coming down
root.EWSfx.tide_gull=function(A,v){A.tone(0.22,'sawtooth',1450,2050,0.018*v);A.tone(0.34,'triangle',2150,1300,0.035*v,0.2);A.tone(0.3,'triangle',2050,1250,0.028*v,0.58)};
root.EWSfx.tide_gurgle=function(A,v){A.nz(0.5,'bandpass',300,750,0.24*v,4);A.tone(0.2,'sine',115,230,0.12*v)};
root.EWSfx.tide_roar=function(A,v){A.nz(2.6,'lowpass',1900,500,0.5*v);A.nz(2.0,'bandpass',800,380,0.3*v,1);A.tone(1.2,'sine',60,40,0.25*v)};
root.EWSfx.tide_light=function(A,v){A.tone(0.12,'square',90,60,0.2*v);A.tone(1.4,'sawtooth',50,100,0.025*v,0.1);A.nz(0.25,'highpass',3000,5000,0.06*v)};

// ---------------------------------------------------------------- each job: what its sea looks like, and its own things
quay.vis={side:'n',wall:4,face:4,deep:0x0f2c33,shal:0x2c5b56,bed:0x6a6152,swell:0.07,foam:0.4,wind:0.3,surf:0.4,slap:1,gulls:6,
  flaps:[{d:'gA',x:13.25,z:4,y:-0.33,nx:0,nz:-1,out:1.1,tangle:[0x3f4a1e,0x4f4b22,0xc98a3a]},{d:'gB',x:4.25,z:4,y:-0.38,nx:0,nz:-1,out:0.45}],
  gauges:[{x:19.35,z:2.77,nx:0,nz:1,y0:-1.8,y1:1.0}],
  boats:[[7,-9,0.35,1.0,0xffffff],[27,-15,2.1,0.85,0xc6d4e2],[-13,-21,1.2,1.15,0xe8d6aa],[44,-31,0.1,1.3,0xbfd6cf],[-35,-12,2.6,1.0,0xf2d0c0]]};
quay.look=function(L,w,H,B,grp,opt){return tideLook(L,w,H,B,grp,opt,function(c){
  // stone steps down the face of the quay into the harbour: the tide climbs them
  for(var k=0;k<12;k++){var x0=22.3+k*0.48,y=0.875-k*0.21;B.brick.box(x0,-1.95,3.05,x0+0.48,y-0.04,3.98,0x8f8b83);B.plain.box(x0,y-0.04,3.02,x0+0.5,y,3.98,0x9e9a91)}
  B.wood.box(19.22,-1.95,2.53,19.48,1.25,2.77,0x4a3f33);B.plain.box(19.2,1.25,2.51,19.5,1.31,2.79,0x2b2f33);   // a post out in the harbour for the tide board, where you can see it from the quay
  plane(c,H.signTex(tr('SALTMOUTH HARBOUR'),'#1d3557','#f2efe8'),2.4,0.6,28.98,1.9,10.5,-1,0,true);return null})};
quay.amb=tideAmb;quay.around=function(B,H,w,o){var qc=0x8f8b83;
  [[-150,0],[30,180]].forEach(function(r){B.brick.box(r[0],-2.4,4,r[1],0.98,7,qc);B.plain.box(r[0],0.98,3.9,r[1],1.1,7,0x9e9a91);B.plain.box(r[0],-2.4,3.98,r[1],-0.95,4,0x26302a);B.plain.box(r[0],-0.95,3.985,r[1],0.45,4,0x4c5244)});
  railX(B.plain,-16,-0.2,4.25,1.1,0x2c383e);railX(B.plain,30.2,46,4.25,1.1,0x2c383e);
  B.plain.box(-150,0.6,7,0.3,1.1,160,0x8c877d);B.plain.box(29.7,0.6,7,180,1.1,160,0x8c877d);B.plain.box(0.3,0.0,19.7,29.7,0.55,160,0x7d7a72);
  H.town(B,w,1.1,{skip:function(a,x,z){return z<12},n:18,R:30,cols:[0xe9e4d8,0xbfd6cf,0xe8d6aa,0xc6d4e2,0xd9c2b0,0xf0e6c8]});
  // the breakwater across the harbour mouth with a light on its end, the far side of the harbour, headlands
  B.brick.box(-80,-7,-53,18,2.5,-47,0x8a867d);B.plain.box(-80,2.5,-53.2,18,2.7,-46.8,0x9e9a91);
  B.plain.cyl(15,2.7,-50,1.6,8.4,0xf2efe8);B.plain.cyl(15,5.6,-50,1.62,1.3,0xc8362b);B.plain.cyl(15,11.1,-50,2.0,0.22,0x2b2f33);B.glass.cyl(15,11.32,-50,1.05,1.2,0xa9c9d4);spike(B.plain,15,12.52,-50,1.3,1.1,0xc8362b);
  B.brick.box(58,-7,-60,66,1.8,4,0x8a867d);B.plain.box(58,1.8,-60,66,1.95,4,0x9e9a91);
  B.plain.blob(-210,-20,-170,120,48,80,0x6d7a62);B.plain.blob(250,-22,-140,130,44,90,0x67745e);B.plain.blob(60,-30,-260,160,34,60,0x75806b)};

prom.vis={side:'n',wall:10,face:10,deep:0x1d3a45,shal:0x4f7b74,bed:0xc2ad80,swell:0.22,foam:1,wind:0.75,surf:0.75,gulls:3,slope:0.05,
  flaps:[{d:'P1',x:6.25,z:10,y:0.38,nx:0,nz:-1,r:0.15,tangle:[0x3f4a1e,0x4f4b22,0x2f6fa0]},{d:'P3',x:16.25,z:10,y:0.38,nx:0,nz:-1,r:0.15},{d:'P2',x:25.75,z:10,y:0.38,nx:0,nz:-1,r:0.15}],
  slots:[{f:'gap',x0:20,x1:23,z:10.25,sill:0.6,sp:{x0:16.6,x1:19.6,z:11.55}}],
  gauges:[{x:19.4,z:10,nx:0,nz:-1,y0:0.15,y1:1.55}],
  over:{gap:'A wave came straight through the slipway gap!',low:'Waves are coming over the low stretch of wall.'},
  held:function(w,held){var out=[];if(held.indexOf('gap')>=0&&w.fixtureById('gap').state>=3)out.push('That wave hit the boards and stopped dead.');if(held.indexOf('low')>=0&&lowBagged(w,'low')>=8)out.push('The sandbags on the low wall held.');return out}};
prom.look=function(L,w,H,B,grp,opt){return tideLook(L,w,H,B,grp,opt,function(c){
  B.plain.box(3,-0.6,9.97,9,1.1,11,0x9c9a92);B.plain.box(3,-0.6,9.955,9,0.95,9.97,0x5e5d58);   // the low stretch of the wall, stained to high water
  [2,11,27,31].forEach(function(x){var gy=w.groundAt(x,11.3);B.plain.cyl(x,gy,11.3,0.11,0.3,0x2c3a44);B.plain.cyl(x,gy,11.3,0.06,3.3,0x2c3a44);B.plain.blob(x,gy+3.45,11.3,0.2,0.26,0.2,0xf3f0e0);B.plain.cyl(x,gy+3.65,11.3,0.12,0.1,0x2c3a44)});   // lamp posts
  return null})};
prom.amb=tideAmb;prom.around=function(B,H,w,o){var SH=H.shade,V=w.def.vis,k,z;
  [[-150,0],[32,182]].forEach(function(r){seaWallRun(B,SH,r[0],r[1],10,11,1.6,-0.6,0x9c9a92,1,1.15);
    for(z=11;z<19.5;z+=1)B.plain.box(r[0],0.0,z,r[1],0.55+0.022*(z+0.5-11),z+1,0xa8a297);B.plain.box(r[0],0.0,19.5,r[1],0.85,22,0x45474b)});
  B.plain.box(-150,0.2,22,182,0.9,170,0x8c877d);
  var hc=[0x3f8fc9,0xf0c419,0xd9534f,0x5fae6a,0xe58a3a,0x7b6bc4];for(k=0;k<5;k++){hut(B,{x0:-3.6-k*4,x1:-0.8-k*4,z0:17,z1:19.4,y0:0.02,y1:2.6,col:hc[k]},H);hut(B,{x0:32.8+k*4,x1:35.6+k*4,z0:17,z1:19.4,y0:0.02,y1:2.6,col:hc[5-k]},H)}
  // wooden groynes down the beach, and a pier off to the east
  [-22,-47,57,82].forEach(function(x){for(var q=10;q>-9;q-=1.5){var g=bedAt(w,V,x,q),t=g+0.9*clamp((q+9)/19,0.25,1);B.wood.box(x-0.12,g-0.6,q-0.12,x+0.12,t+0.12,q+0.12,0x4e3f2e);B.wood.box(x-0.05,g-0.4,q-1.5,x+0.05,t,q,0x6d5a42)}});
  for(z=10;z>-75;z-=7){[70.4,73.6].forEach(function(x){var g=bedAt(w,V,x,z);B.plain.cyl(x,g-1,z,0.22,3.0-g,0x4a4f53)})}
  B.wood.box(70,2.0,-76,74,2.2,10.6,0x8a7556);B.plain.rod(70.05,3.05,-76,70.05,3.05,10.6,0.04,0xe9e4d8);B.plain.rod(73.95,3.05,-76,73.95,3.05,10.6,0.04,0xe9e4d8);
  for(z=10;z>-76;z-=2.5){B.plain.box(69.99,2.2,z-0.04,70.11,3.05,z+0.04,0xe9e4d8);B.plain.box(73.89,2.2,z-0.04,74.01,3.05,z+0.04,0xe9e4d8)}
  B.plain.box(67,2.2,-86,77,5.2,-76,0xf2efe8);B.roof.pitch(66.6,-86.4,77.4,-75.6,5.2,2.2,0x5f8a8f,B.plain,0xf2efe8,'x',{walls:[67,-86,77,-76]});
  H.town(B,w,0.9,{skip:function(a,x,z){return z<26},n:18,R:30});
  B.plain.blob(-230,-20,-150,130,46,80,0x6d7a62);B.plain.blob(260,-26,-90,120,40,70,0x67745e)};

tidemill.vis={side:'e',wall:28,face:28,deep:0x2b3a33,shal:0x5a6a52,bed:0x6b5f4e,swell:0.06,foam:0.5,Ro:115,bank:{a:50,b:110,h:1.4},wind:0.25,surf:0.25,gulls:5,
  gauges:[{x:16.9,z:9,nx:0,nz:1,y0:-1.1,y1:1.8}],boats:[[31,4.5,1.45,0.7,0x7a9a6a],[36,17,1.2,0.75,0xc9b48a]],
  amb:function(w,pl,api,o){var c=w._tv;if(c&&c.race)o.surf=Math.max(o.surf,Math.min(1,Math.abs(c.race)*1.6)/(1+Math.max(0,Math.hypot(pl.x-17,pl.z-9.75)-3)*0.12))}};
tidemill.look=function(L,w,H,B,grp,opt){return tideLook(L,w,H,B,grp,opt,function(c){var THREE=root.THREE,cream=0xd9cdb6,k;
  B.roof.pitch(17.7,3.2,24.3,14.3,5.6,2.6,0x4e5560,B.brick,cream,'z',{walls:[18,3.5,24,14],gl:LAY.render});B.brick.box(18,1.3,9,24,5.6,10.5,cream,LAY.render);   // one roof over the mill, which bridges the race
  [17.95,24.05].forEach(function(x){B.plain.box(x-0.06,1.12,8.9,x+0.06,1.36,10.6,0x8b8378)});
  plane(c,H.signTex(tr('TIDE MILL'),'#2b3a33','#f1ead2'),1.8,0.45,21,w.groundAt(21,14.2)+2.75,14,0,1,true);
  // the sluice: guide posts, a beam, the gate on its rack, and the winding wheel on a post by the parapet
  B.plain.box(15.05,-1.2,8.82,15.45,3.95,9.0,0x4a4f53);B.plain.box(15.05,-1.2,10.5,15.45,3.95,10.68,0x4a4f53);B.plain.box(15.0,3.95,8.75,15.5,4.2,10.75,0x4a4f53);
  var g=new THREE.Group(),oak=new THREE.MeshLambertMaterial({color:0x6b5236}),ir=c.iron;function add(m,y){m.position.y=y;g.add(m)}
  add(new THREE.Mesh(new THREE.BoxGeometry(0.2,2.3,1.48),oak),1.15);[0.25,1.15,2.05].forEach(function(y){add(new THREE.Mesh(new THREE.BoxGeometry(0.24,0.08,1.5),ir),y)});add(new THREE.Mesh(new THREE.BoxGeometry(0.1,2.7,0.14),ir),2.3+1.35);for(k=0;k<17;k++){var tq=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.05,0.05),ir);tq.position.z=0.09;add(tq,2.45+k*0.15)}
  H.bake(g);g.position.set(15.25,-1.1,9.75);grp.add(g);
  var gy=w.groundAt(15.25,11.2);B.plain.box(15.08,gy,11.0,15.42,gy+1.05,11.28,0x4a4f53);
  var red=new THREE.MeshLambertMaterial({color:0x8c2f2a}),wh=new THREE.Group();wh.add(new THREE.Mesh(new THREE.TorusGeometry(0.26,0.025,6,20),red));for(k=0;k<3;k++){var sp=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.03,0.03),red);sp.rotation.z=k*Math.PI/3;wh.add(sp)}
  H.bake(wh);wh.position.set(15.25,gy+1.15,11.33);grp.add(wh);
  // the wheel in the race at the seaward end of the mill
  var wl=new THREE.Group(),tim=new THREE.MeshLambertMaterial({color:0x5b4a36});[-0.6,0.6].forEach(function(o){var t=new THREE.Mesh(new THREE.TorusGeometry(1.3,0.06,6,28),ir);t.position.z=o;wl.add(t);
      for(var q=0;q<4;q++){var s=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.08,0.06),tim);s.rotation.z=q*Math.PI/4;s.position.z=o;wl.add(s)}});
  for(k=0;k<12;k++){var a=k*Math.PI/6,p=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.05,1.26),tim);p.position.set(Math.cos(a)*1.12,Math.sin(a)*1.12,0);p.rotation.z=a;wl.add(p)}
  var ax=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,1.5,10),ir);ax.rotation.x=Math.PI/2;wl.add(ax);H.bake(wl);wl.position.set(25.4,0.35,9.75);grp.add(wl);
  B.plain.box(25.15,0.05,9.0,25.65,0.65,9.1,0x3a3f44);B.plain.box(25.15,0.05,10.4,25.65,0.65,10.5,0x3a3f44);
  // foam on the race below the gate while it runs: streaks that move with the water and fade along it
  function cv(f){var e=document.createElement('canvas');e.width=128;e.height=64;f(e.getContext('2d'));var t=new THREE.CanvasTexture(e);return t}
  var fT=cv(function(x){for(var q=0;q<70;q++){var y=4+Math.random()*56,a=Math.random()*128,l=8+Math.random()*30;x.strokeStyle='rgba(255,255,255,'+(0.35+Math.random()*0.5).toFixed(2)+')';x.lineWidth=1+Math.random()*2.5;x.beginPath();x.moveTo(a,y);x.lineTo(a+l,y+(Math.random()-0.5)*3);x.stroke();if(a+l>128){x.beginPath();x.moveTo(a-128,y);x.lineTo(a+l-128,y);x.stroke()}}});
  fT.wrapS=THREE.RepeatWrapping;var fA=cv(function(x){var gr=x.createLinearGradient(0,0,128,0);gr.addColorStop(0,'#000');gr.addColorStop(0.06,'#fff');gr.addColorStop(0.45,'#bbb');gr.addColorStop(1,'#000');x.fillStyle=gr;x.fillRect(0,0,128,64)});
  var fm=new THREE.Mesh(new THREE.PlaneGeometry(3,1.45),new THREE.MeshBasicMaterial({map:fT,alphaMap:fA,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,color:0xeef0e6}));
  fm.rotation.x=-Math.PI/2;fm.renderOrder=6;fm.visible=false;grp.add(fm);var fo=0;
  var race=[w.cell(26.25,9.25),w.cell(26.25,9.75),w.cell(26.25,10.25)],gate=[w.cell(15.25,9.25),w.cell(15.25,9.75),w.cell(15.25,10.25)],gh=0,om=0,was=0,sq=0,sw2=0;c.race=0;
  return{update:function(dt,time,api){var w=api.world,f=w.fixtureById('sluice'),S=w.S,R=Math.random,tg=f.state?2.3:0,dh=clamp(tg-gh,-1.6*dt,1.6*dt);gh+=dh;g.position.y=-1.1+gh;wh.rotation.z+=dh*5;
    var pi=w.cell(11,9.75),pond=S.g[pi]+S.d[pi];
    if(f.state&&!was&&pond>w.tideS.lv+0.05)api.sfx('tide_roar',0.9);was=f.state;
    var q=0;race.forEach(function(i){q+=S.fx[i]});c.race+=(q-c.race)*Math.min(1,dt*2);om+=(clamp(c.race*3,-2.6,2.6)-om)*Math.min(1,dt*1.2);wl.rotation.z+=om*dt;
    var gq=0;gate.forEach(function(i){gq+=S.fx[i]});c.gq=(c.gq||0)+(gq-(c.gq||0))*Math.min(1,dt*2);var gout=c.gq>=0,fx=gout?16.95:13.55,fi=w.cell(fx,9.75);
    fo+=((gh>0.3?Math.min(0.85,Math.abs(c.gq)*0.6):0)-fo)*Math.min(1,dt*1.5);fm.visible=fo>0.02;
    if(fm.visible){fm.material.opacity=fo;fm.position.set(fx,S.g[fi]+S.d[fi]+0.03,9.75);fm.scale.x=gout?1:-1;fT.offset.x-=Math.min(2,Math.abs(S.u[w.cell(gout?16:14.5,9.75)]))*dt/3}
    if(Math.abs(om)>0.35){sw2+=Math.abs(om)*9*dt;while(sw2>=1){sw2--;var e=om>0?1:-1,wi=w.cell(25.4+e*1.1,9.75),wy=S.g[wi]+S.d[wi];api.drop(25.4+e*(1.0+R()*0.35),wy+0.06,9.2+R()*1.1,e*(0.2+R()*0.5),0.7+R()*1.1,(R()-0.5)*0.3,0.55)}}
    // white water where the race leaves the gate and where it meets the wheel
    if(gh>0.3&&Math.abs(c.gq)>0.05){sq+=Math.min(36,Math.abs(c.gq)*60)*dt;var up=w.cell(gout?14.9:15.6,9.75),dn=w.cell(gout?15.6:14.9,9.75),hd=clamp(((S.g[up]+S.d[up])-(S.g[dn]+S.d[dn]))*5,0,1);
      while(sq>=1){sq--;var out=gout,x=out?15.6:14.9,i=w.cell(x,9.75),y=S.g[i]+S.d[i];
        api.drop(x,y+0.05,9.1+R()*1.3,(out?1:-1)*(1.2+R()*1.5)*(1+hd),(0.4+R()*0.9)*(1+hd*0.8),(R()-0.5)*0.4,0.6+hd*0.2);if(R()<0.35){var j=w.cell(24.4,9.75);api.drop(24.3+R()*0.6,S.g[j]+S.d[j]+0.1,9.2+R()*1.1,(R()-0.5),1+R()*1.4,(R()-0.5)*0.5,0.5)}}}}}})};
tidemill.amb=tideAmb;tidemill.around=function(B,H,w,o){
  [[-150,0],[24,174]].forEach(function(r){B.brick.box(27,-2.4,r[0],28,1.83,r[1],0x8b8378);B.plain.box(27,1.83,r[0],28.1,1.95,r[1],0x9e9a91)});
  B.plain.box(-150,0.3,-150,27,0.75,0.3,0x6a7d45);B.plain.box(-150,0.1,0.3,0.3,0.5,23.7,0x5e7a3c);B.plain.box(-150,0.1,23.7,27,0.6,174,0x5e7a3c);
  // the far bank: fields and hedges, a farm, a church, hills behind
  B.plain.box(146,0.6,-250,420,1.4,280,0x6f8a4a);
  for(var z=-200;z<260;z+=38)B.plain.box(146,1.4,z,300,2.4,z+1.2,0x3f5a2e);for(var x=180;x<300;x+=55)B.plain.box(x,1.4,-200,x+1.2,2.3,260,0x3f5a2e);
  H.house(B,{x0:156,x1:168,z0:-24,z1:-16,y0:0.8,y1:6.2,col:0xe9e4d8,noDoor:true,far:true},false,3);H.house(B,{x0:170,x1:176,z0:-30,z1:-24,y0:0.8,y1:5.2,col:0xc9b48a,noDoor:true,far:true},false,4);
  B.plain.box(178,1.4,40,186,14,48,0xb9b2a8);spike(B.plain,182,14,44,4.2,10,0x5a606a);B.plain.box(186,1.4,40,198,8,48,0xb9b2a8);B.roof.pitch(186,40,198,48,8,3,0x5a606a,B.plain,0xb9b2a8,'x',{in:0});
  B.plain.blob(260,-30,-60,90,46,120,0x6f8059);B.plain.blob(250,-26,150,90,40,110,0x75866a);B.plain.blob(-180,-24,-160,110,40,70,0x6d7a62);
  H.town(B,w,0.6,{skip:function(a,x,z){return x>18},n:16,R:30})};

lifeboat.vis={side:'n',wall:8.5,face:7,deep:0x0d2233,shal:0x2a4d58,bed:0x8f8c84,swell:0.2,foam:1,wind:0.85,surf:0.85,
  flaps:[{d:'Y1',x:13,z:6.2,y:0.4,nx:1,nz:0,tangle:[0x3f4a1e,0xd9d4c4,0xe8702a]},{d:'Y2',x:29.25,z:6.96,y:0.12,nx:0,nz:-1}],
  slots:[{f:'doorW',x0:13,x1:16,z:8.75,sill:0.62,sp:{x0:12.2,x1:15.2,z:9.65}},{f:'doorE',x0:16,x1:19,z:8.75,sill:0.62,sp:{x0:16.8,x1:19.8,z:9.65}}],
  gauges:[{x:13,z:4,nx:1,nz:0,y0:-0.25,y1:1.65}],
  over:{doorW:'A wave came in under the boathouse doors!',doorE:'A wave came in under the boathouse doors!',low:'Waves are breaking over the low wall into the yard.'},
  held:function(w,held,big){return big===2&&held.indexOf('doorW')>=0&&held.indexOf('doorE')>=0&&boardsIn(w,['doorW','doorE'])>=6?['The biggest wave of the night broke on the doors, and the boards held.']:[]}};
var LH=[-95,26.3,-72];   // the headland light (around and the look agree on it)
var EA=null,EB=null;
function envMix(a,b,t){var o={},k,keys={};if(!EA){EA=new root.THREE.Color();EB=new root.THREE.Color()}for(k in a)keys[k]=1;for(k in b)keys[k]=1;
  for(k in keys){if(k==='sunDir'){o[k]=a[k]||b[k];continue}var x=a[k]!=null?a[k]:b[k],y=b[k]!=null?b[k]:x;
    if(/fog$|zen|hor|sunC|sunL|hemiSky|hemiGnd/.test(k)){EA.setHex(x);EB.setHex(y);o[k]=EA.lerp(EB,t).getHex()}else o[k]=x+(y-x)*t}return o}
lifeboat.look=function(L,w,H,B,grp,opt){return tideLook(L,w,H,B,grp,opt,function(c){var THREE=root.THREE,wh=0xe8e2d4;
  B.roof.pitch(10.7,8.2,21.3,16.3,6.2,2.6,0x5a5f66,B.plain,wh,'z',{walls:[11,8.5,21,16],gl:LAY.render});B.plain.box(13,4.3,8.5,19,6.2,9,wh);B.plain.box(13,4.0,8.62,19,4.3,8.98,0x6d7378);   // roof, the wall over the doors, the rolled-up door
  B.plain.box(15,2.95,15.5,17,6.2,16,wh);B.plain.box(14.95,2.85,15.96,17.05,2.97,16.06,0xd0c9b8);winZ(B,16,1,13.4,3.9,0.9,1.1);winZ(B,16,1,18.6,3.9,0.9,1.1);   // the wall over the back door, its lintel, two high windows
  B.plain.box(26,-1.2,6.96,32,1.17,7.3,0x9a968c);B.plain.box(26,-1.2,6.945,32,0.9,6.96,0x5a5a55);   // the low stretch of the sea wall
  [15.25,16.75].forEach(function(x){for(var z=15.4;z>0.6;z-=0.5)B.plain.rod(x,w.groundAt(x,z)+0.06,z,x,w.groundAt(x,z-0.5)+0.06,z-0.5,0.04,0x5d6266)});   // the launching rails
  H.M4.makeRotationZ(Math.PI/2).scale(H.V.set(0.35,1.8,0.35)).setPosition(26,-0.35,14.3);B.plain.geo(H.UNIT.cyl,H.M4,0x3a3d40);B.plain.box(24.9,-0.75,14.0,25.05,0.05,14.6,0xd8b21c);B.plain.box(26.95,-0.75,14.0,27.1,0.05,14.6,0xd8b21c);   // the winch, down in its pit
  plane(c,H.signTex(tr('LIFEBOAT STATION'),'#1d3557','#f2efe8'),3.6,0.9,16,5.2,8.5,0,-1,true);
  // the switch on the back wall, its lever and its lamp
  var sy=w.groundAt(13.6,16.1);B.plain.box(13.38,sy+1.0,16.0,13.82,sy+1.5,16.14,0x6d7378);
  var lev=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.2,0.05),new THREE.MeshLambertMaterial({color:0xc8362b}));lev.geometry.translate(0,0.1,0);lev.position.set(13.6,sy+1.2,16.17);grp.add(lev);
  var ind=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),new THREE.MeshBasicMaterial({color:0x8a1d18}));ind.position.set(13.72,sy+1.42,16.16);grp.add(ind);
  // the floodlights: two on each mast over the yard and one over the doors, aimed down the slipway
  var LP=[[2.5,6.35,21.5,10,0.5,14],[2.5,6.35,21.5,6,0.5,12],[31.5,6.35,21.5,24,0.5,14],[31.5,6.35,21.5,29,0.5,12],[16,5.95,8.3,16,0.3,3]];
  B.plain.box(1.9,6.12,21.42,3.1,6.2,21.58,0x3a4248);B.plain.box(30.9,6.12,21.42,32.1,6.2,21.58,0x3a4248);
  var pan=[],beam=[],bt=[],o3=new THREE.Object3D(),lp=[],ld=[];
  LP.forEach(function(q){var p=new THREE.Vector3(q[0],q[1],q[2]),t=new THREE.Vector3(q[3],q[4],q[5]),d=t.clone().sub(p),len=d.length();d.normalize();lp.push(p);ld.push(d);
    B.plain.box(q[0]-0.22,q[1]-0.16,q[2]-0.2,q[0]+0.22,q[1]+0.16,q[2]+0.2,0x2b2f33);
    var cg=new THREE.CircleGeometry(0.17,12);o3.position.copy(p).addScaledVector(d,0.22);o3.lookAt(t);o3.updateMatrix();cg.applyMatrix4(o3.matrix);pan.push(cg.toNonIndexed());
    var cy=new THREE.CylinderGeometry(0.17,len*0.3,len,20,1,true);cy.translate(0,-len/2,0);var P=cy.attributes.position;for(var i=0;i<P.count;i++)bt.push(-P.getY(i)/len);
    o3.position.copy(p);o3.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),d);o3.scale.set(1,1,1);o3.updateMatrix();cy.applyMatrix4(o3.matrix);beam.push(cy)});
  function merge(list,nrm){var P=[],N=[];list.forEach(function(g){var q=g.index?g.toNonIndexed():g;P.push.apply(P,q.attributes.position.array);if(nrm)N.push.apply(N,q.attributes.normal.array)});
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(nrm)g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
  var panM=new THREE.MeshBasicMaterial({color:0x2a2c2e,side:THREE.DoubleSide}),panel=new THREE.Mesh(merge(pan),panM);grp.add(panel);
  var bT=[],base=0;beam.forEach(function(g){var idx=g.index.array;for(var i=0;i<idx.length;i++)bT.push(bt[base+idx[i]]);base+=g.attributes.position.count});   // each vertex's distance down its beam, in merged order
  var bg=merge(beam,true);bg.setAttribute('aT',new THREE.Float32BufferAttribute(bT,1));
  var U=opt.waterMat.uniforms,bu={uOn:{value:0},uCam:U.uCam};
  var beams=new THREE.Mesh(bg,new THREE.ShaderMaterial({uniforms:bu,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'attribute float aT;varying float vT;varying vec3 vN;varying vec3 vP;void main(){vT=aT;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float uOn;uniform vec3 uCam;varying float vT;varying vec3 vN;varying vec3 vP;void main(){float e=abs(dot(normalize(vN),normalize(uCam-vP)));gl_FragColor=vec4(vec3(1.0,0.93,0.78)*uOn*0.13*pow(e,1.5)*(1.0-vT)*(1.0-vT),1.0);}'}));
  beams.frustumCulled=false;beams.renderOrder=8;beams.visible=false;grp.add(beams);
  // pools of light on the ground: the ground's own mesh once more, adding only the light
  var gu={uOn:{value:0},uLp:{value:lp},uLd:{value:ld}};
  var pools=new THREE.Mesh(L.tg,new THREE.ShaderMaterial({uniforms:gu,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
    vertexShader:'varying vec3 vW;varying vec3 vNo;void main(){vW=position;vNo=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 uLp[5];uniform vec3 uLd[5];uniform float uOn;varying vec3 vW;varying vec3 vNo;void main(){float s=0.0;for(int i=0;i<5;i++){vec3 d=vW-uLp[i];float r=length(d);vec3 l=d/r;s+=smoothstep(0.78,0.95,dot(l,uLd[i]))*max(dot(normalize(vNo),-l),0.0)*30.0/(r*r+8.0);}gl_FragColor=vec4(vec3(1.0,0.9,0.72)*min(s,0.7)*uOn*1.1,1.0);}'}));
  pools.frustumCulled=false;pools.renderOrder=1;pools.visible=false;grp.add(pools);
  // a glow round each lamp once it is on
  var gc=document.createElement('canvas');gc.width=gc.height=64;var gx=gc.getContext('2d'),rg=gx.createRadialGradient(32,32,0,32,32,32);rg.addColorStop(0,'rgba(255,248,225,1)');rg.addColorStop(0.22,'rgba(255,232,185,0.6)');rg.addColorStop(1,'rgba(255,220,160,0)');gx.fillStyle=rg;gx.fillRect(0,0,64,64);
  var gp=new Float32Array(LP.length*3);LP.forEach(function(q,i){gp[i*3]=q[0]+ld[i].x*0.25;gp[i*3+1]=q[1]+ld[i].y*0.25;gp[i*3+2]=q[2]+ld[i].z*0.25});var gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));
  var glow=new THREE.Points(gg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(gc),size:2.4,sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));glow.frustumCulled=false;glow.renderOrder=9;glow.visible=false;grp.add(glow);
  // the light on the headland, sweeping once it is dark
  var lg=new THREE.Mesh(new THREE.SphereGeometry(0.9,10,8),new THREE.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:0}));lg.position.set(LH[0],LH[1],LH[2]);lg.visible=false;grp.add(lg);
  var lb=new THREE.Group(),cg2=new THREE.CylinderGeometry(0.4,9,150,16,1,true);cg2.translate(0,-75,0);cg2.rotateZ(Math.PI/2);
  var lbm=new THREE.Mesh(cg2,new THREE.ShaderMaterial({uniforms:{uOn:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying float vX;void main(){vX=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float uOn;varying float vX;void main(){float t=clamp(vX/150.0,0.0,1.0);gl_FragColor=vec4(vec3(1.0,0.95,0.8)*uOn*0.1*(1.0-t)*(1.0-t),1.0);}'}));
  lbm.frustumCulled=false;lb.add(lbm);lb.position.set(LH[0],LH[1],LH[2]);lb.rotation.z=-0.05;lb.visible=false;grp.add(lb);
  var on=0,lit=0,was=0,E=root.EWEnvs,lt=0;
  return{update:function(dt,time,api){var w=api.world,f=w.fixtureById('lights'),night=sm(10,150,w.t);
    if(f.state&&!was){was=1;api.sfx('tide_light',1)}
    if(f.state){lt+=dt;on=lt<0.9?(Math.random()<0.5+lt*0.5?1:0.15):Math.min(1,on+dt*2)}lit+=((f.state?1:0)-lit)*Math.min(1,dt*0.8);
    panM.color.setHex(on>0.5?0xfff3d6:0x2a2c2e);bu.uOn.value=on*(0.35+0.65*night);gu.uOn.value=on;beams.visible=pools.visible=glow.visible=on>0.01;glow.material.opacity=on*(0.45+0.55*night);
    lev.rotation.x=f.state?-0.7:0.7;ind.material.color.setHex(f.state?0x3cdc6a:0x8a1d18);
    api.mixEnv(envMix(E.tide_dusk,E.tide_night,night),E.tide_lit,lit*night);
    var ln=sm(0.35,0.7,night);lb.visible=lg.visible=ln>0.01;lb.rotation.y=c.t*0.7;lbm.material.uniforms.uOn.value=ln;lg.material.opacity=ln*(0.55+0.45*Math.max(0,Math.cos(c.t*0.7-2.2)))}}})};
lifeboat.amb=tideAmb;lifeboat.around=function(B,H,w,o){var SH=H.shade;
  [[-150,0],[34,184]].forEach(function(r){seaWallRun(B,SH,r[0],r[1],7,8.5,1.75,-2.5,0x9a968c,1,1.2)});
  B.plain.box(-150,0.0,8.5,0.3,0.5,160,0x8f8c84);B.plain.box(33.7,0.0,8.5,184,0.5,160,0x8f8c84);B.plain.box(0.3,0.0,23.7,33.7,0.6,160,0x7d7a72);
  B.plain.blob(-110,-8,-80,70,26,45,0x5d5a50);B.plain.blob(-70,-12,-95,40,18,30,0x67645a);   // the headland and its light
  B.plain.cyl(LH[0],16.3,LH[2],1.4,8.6,0xf2efe8);B.plain.cyl(LH[0],21,LH[2],1.42,1.2,0xc8362b);B.plain.cyl(LH[0],24.9,LH[2],1.8,0.2,0x2b2f33);B.glass.cyl(LH[0],25.1,LH[2],0.95,1.6,0x9fb8c4);spike(B.plain,LH[0],26.7,LH[2],1.2,1.0,0x2b2f33);
  H.town(B,w,0.6,{skip:function(a,x,z){return z<14},n:16,R:30,cols:[0xe8e2d4,0xc6d4e2,0xe9d8b4,0xd2c6b8,0xb9c9c4]})};

// ================================================================ in Spanish (place, job and sign names stay in English)
if(root.BackRoomLang)root.BackRoomLang.add({
  'Spring Tide':'Marea viva',
  'A spring tide and an onshore gale. You cannot stop the sea: you can choose when water may leave.':'Una marea viva y un temporal que sopla hacia la costa. No puedes parar el mar: puedes elegir cuándo sale el agua.',
  'Twice a day the sea comes over Saltmouth\'s walls, and twice a day it goes out again. The harbour master has work for a crew who can read the tide. Watch the level at the top of the screen: high water is when the trouble comes, and low water is when water can leave.':'Dos veces al día el mar pasa por encima de los muros de Saltmouth, y dos veces al día se vuelve a ir. El capitán del puerto tiene trabajo para una cuadrilla que sepa leer la marea. Mira el nivel arriba de la pantalla: con la marea alta llegan los problemas, y con la marea baja el agua puede salir.',
  'The lifeboat station is dry and lit, the boards are in and the flaps are shut. Saltmouth will still get the sea twice a day, but now it gets it back.':'La estación de salvamento está seca e iluminada, las tablas están puestas y las tapas cerradas. El mar seguirá llegando a Saltmouth dos veces al día, pero ahora también se vuelve a ir.',
  'Lane below the harbour wall':'Callejón al pie del muro del puerto',
  'Sea wall and beach huts':'Malecón y casetas de playa',
  'Mill pond, race and gardens':'Estanque, canal del molino y jardines',
  'Boathouse, slipway and yard':'Galpón del bote, rampa y patio',
  'The lane below the harbour wall floods at every high tide, and it is getting worse. The harbour master wants to know why.':'El callejón al pie del muro del puerto se inunda con cada marea alta, y cada vez peor. El capitán del puerto quiere saber por qué.',
  'A storm tide is coming up the beach. Last night\'s sea is still lying on the promenade, the slipway gap is wide open, and a flap is jammed again. Drain what you can while the tide is out.':'Una marea de tormenta sube por la playa. El mar de anoche sigue sobre el paseo, el hueco de la rampa está abierto de par en par y una tapa volvió a trabarse. Saca toda el agua que puedas mientras la marea está baja.',
  'The surge filled the old mill pond to the brim, and somebody shut the sluice on it. Now the pond has spilled into the mill yard and the gardens. The tide is going out.':'La crecida llenó hasta el borde el viejo estanque del molino, y alguien le cerró la compuerta. Ahora el estanque se desbordó sobre el patio del molino y los jardines. La marea está bajando.',
  'The lifeboat could be called out tonight, on top of a spring tide. Keep the station dry and get it lit: board the boathouse doors, keep the sea out of the yard and pump out the winch pit.':'Esta noche podrían llamar al bote salvavidas, en plena marea viva. Mantén seca la estación y enciende las luces: pon las tablas en los portones del galpón, no dejes que el mar entre al patio y saca con la bomba el agua del foso del torno.',
  // what you find when you look around
  'A gully, choked with weed. Its pipe runs under the quay and out into the harbour.':'Un sumidero tapado de algas. Su caño pasa por debajo del muelle y sale al puerto.',
  'The gully\'s pipe comes out in the harbour wall below here. A flap on its end lets water out, and should keep the sea from coming back in.':'El caño del sumidero sale en el muro del puerto, aquí abajo. Una tapa en su extremo deja salir el agua y debería impedir que el mar vuelva a entrar.',
  'Steps down into the harbour. You can watch the tide climb them.':'Escalones que bajan al puerto. Puedes ver cómo la marea los va subiendo.',
  'Water at the doorsteps. People here say it comes back twice a day.':'Agua en los umbrales. La gente de aquí dice que vuelve dos veces al día.',
  'The slipway gap. Grooves in both sides take flood boards; a stack of them lies by the wall.':'El hueco de la rampa. Las ranuras de los dos lados sostienen tablas contra inundaciones; hay una pila junto al muro.',
  'The low stretch of the wall. At high water the waves come over it. Its gully\'s flap is down at the foot of the wall, on the beach side.':'El tramo bajo del muro. Con la marea alta, las olas pasan por encima. La tapa de su sumidero está abajo, al pie del muro, del lado de la playa.',
  'A promenade gully. Its pipe runs out through the wall onto the beach.':'Un sumidero del paseo. Su caño atraviesa el muro y sale a la playa.',
  'Beach huts, with sand on their doorsteps from the last tide.':'Casetas de playa, con arena de la última marea en los umbrales.',
  'The sluice between the pond and the race. Raise it and the pond runs out to the estuary, as long as the sea is lower than the pond.':'La compuerta entre el estanque y el canal. Si la subes, el estanque se vacía hacia el estuario, siempre que el mar esté más bajo que el estanque.',
  'The yard runs down this cobbled hard into the pond. It cannot drain until the pond is lower than it.':'El patio baja por esta rampa empedrada hasta el estanque. No puede vaciarse hasta que el estanque esté más bajo que él.',
  'The sunken lawn is full to its brim. Only a bank of soft earth keeps it from the pond: a trench through it would let it out.':'El césped hundido está lleno hasta el borde. Solo lo separa del estanque un borde de tierra blanda: una zanja que lo atraviese lo dejaría salir.',
  'The mill. Its wheel sits in the race at the seaward end, and turns whenever water runs through.':'El molino. Su rueda está en el canal, del lado del mar, y gira cada vez que pasa agua.',
  'The boathouse doors open straight onto the slipway. Grooves in the frame take flood boards, three to each half.':'Los portones del galpón dan directo a la rampa. Las ranuras del marco sostienen tablas contra inundaciones, tres en cada mitad.',
  'The low stretch of the sea wall, and the winch pit behind it, full to the top.':'El tramo bajo del malecón y, detrás, el foso del torno, lleno hasta arriba.',
  'A pipe comes out of the slipway wall here, from the gully in the west yard. Something is wrapped round its flap.':'Aquí sale un caño del muro de la rampa, desde el sumidero del patio oeste. Algo está enredado en su tapa.',
  'The floodlight switch. The crew want light, but not while there is water in the yard.':'El interruptor de los reflectores. La tripulación quiere luz, pero no mientras haya agua en el patio.',
  // things you can do, and what they say
  'free the jammed flap':'soltar la tapa trabada',
  'slot in a flood board':'encajar una tabla',
  'slot in another board ({n} of 3 in)':'encajar otra tabla ({n} de 3 puestas)',
  'lift a board out ({n} in)':'sacar una tabla ({n} puestas)',
  'lift the last board out':'sacar la última tabla',
  'raise the sluice gate':'subir la compuerta',
  'lower the sluice gate':'bajar la compuerta',
  'switch on the floodlights':'encender los reflectores',
  'the floodlights are on':'los reflectores están encendidos',
  'This flap is jammed open. The boat hook would reach it.':'Esta tapa está trabada abierta. El bichero llegaría hasta ella.',
  'The flap swings shut. The sea cannot get back up the pipe now.':'La tapa se cierra. El mar ya no puede volver a subir por el caño.',
  'The rope comes free and the flap drops shut.':'La cuerda se suelta y la tapa cae cerrada.',
  'Three boards in. That gap is shut to the sea.':'Tres tablas puestas. Ese hueco ya está cerrado al mar.',
  'Sluice down. Nothing goes in or out of the pond now.':'Compuerta abajo. Ahora no entra ni sale nada del estanque.',
  'The sluice is up. The pond is pouring out through the race.':'La compuerta está arriba. El estanque sale a chorros por el canal.',
  'The sluice is up, but the sea is higher than the pond: it is coming in!':'La compuerta está arriba, pero el mar está más alto que el estanque: ¡está entrando!',
  'Floodlights on. The station is ready for a launch.':'Reflectores encendidos. La estación está lista para botar el bote.',
  'Not with the doors open to the sea. Board them up first.':'No con los portones abiertos al mar. Primero ponles las tablas.',
  'Not yet: a gully in the yard is still letting the sea in.':'Todavía no: un sumidero del patio sigue dejando entrar el mar.',
  'Not yet: the winch pit is still full of water.':'Todavía no: el foso del torno sigue lleno de agua.',
  'Not yet: there is still water standing in the yard.':'Todavía no: sigue habiendo agua estancada en el patio.',
  'A wave came straight through the slipway gap!':'¡Una ola entró derecho por el hueco de la rampa!',
  'Waves are coming over the low stretch of wall.':'Las olas pasan por encima del tramo bajo del muro.',
  'That wave hit the boards and stopped dead.':'Esa ola golpeó las tablas y se frenó en seco.',
  'The sandbags on the low wall held.':'Los sacos de arena del muro bajo aguantaron.',
  'A wave came in under the boathouse doors!':'¡Una ola entró por debajo de los portones del galpón!',
  'Waves are breaking over the low wall into the yard.':'Las olas rompen sobre el muro bajo y entran al patio.',
  'The biggest wave of the night broke on the doors, and the boards held.':'La ola más grande de la noche rompió contra los portones, y las tablas aguantaron.',
  // the tide line at the top, and the journal
  'Tide {h} m ▲ high in {m}':'Marea {h} m ▲ alta en {m}',
  'Tide {h} m ▼ low in {m}':'Marea {h} m ▼ baja en {m}',
  'Stop the sea coming back up the gully':'Impide que el mar vuelva a subir por el sumidero',
  'The flap is free. It shuts whenever the sea is higher than the ground behind it.':'La tapa está libre. Se cierra cada vez que el mar está más alto que el suelo de atrás.',
  'At high water something lets the sea back in.':'Con la marea alta, algo deja que el mar vuelva a entrar.',
  'Board up the slipway gap':'Pon las tablas en el hueco de la rampa',
  'Three boards in.':'Tres tablas puestas.',
  '{n} of 3 boards in.':'{n} de 3 tablas puestas.',
  'One of the flaps on this wall is jammed open.':'Una de las tapas de este muro está trabada abierta.',
  'See the promenade through high water':'Protege el paseo durante la marea alta',
  'The tide has turned.':'La marea ya cambió.',
  'High water in {m}.':'Marea alta en {m}.',
  'Let the pond out through the race':'Vacía el estanque por el canal',
  'The pond is down.':'El estanque ya bajó.',
  'The sluice is up and the pond is going down.':'La compuerta está arriba y el estanque está bajando.',
  'The sluice is shut. The pond can only go out through it.':'La compuerta está cerrada. El estanque solo puede salir por ahí.',
  'Drain the sunken lawn':'Vacía el césped hundido',
  'A bank of soft earth keeps it from the pond. Dig through it.':'Un borde de tierra blanda lo separa del estanque. Cava a través de él.',
  'Shut the sluice before the tide comes back':'Cierra la compuerta antes de que vuelva la marea',
  'The gate is up. When the sea rises past the pond, it will pour in.':'La compuerta está arriba. Cuando el mar suba más que el estanque, entrará a chorros.',
  'Shut.':'Cerrada.',
  'Not opened yet.':'Todavía no se abrió.',
  'Board up the boathouse doors':'Pon las tablas en los portones del galpón',
  '{n} of 6 boards in.':'{n} de 6 tablas puestas.',
  'A gully in the west yard comes up at high water.':'Un sumidero del patio oeste rebalsa con la marea alta.',
  'Pump out the winch pit':'Saca con la bomba el agua del foso del torno',
  'Still {n} cm of water in it.':'Todavía tiene {n} cm de agua.',
  'Empty.':'Vacío.',
  'Switch on the floodlights':'Enciende los reflectores',
  'On.':'Encendidos.',
  'Only once the yard is dry and the doors are boarded.':'Solo cuando el patio esté seco y los portones tengan las tablas.',
  'See out the biggest waves':'Aguanta las olas más grandes',
  'The worst of it has broken on the wall.':'Lo peor ya rompió contra el muro.',
  'They come near the top of the tide, in {m}.':'Llegan cerca del pico de la marea, en {m}.',
  // the guides on the first two jobs
  'Water is coming UP out of that grate. Watch the tide at the top of the screen: it is near high water.':'El agua está SUBIENDO por esa rejilla. Mira la marea arriba de la pantalla: está cerca de la marea alta.',
  'The grate\'s pipe runs under the quay to the harbour. Climb the steps and look over the wall, above the pipe.':'El caño de la rejilla pasa por debajo del muelle hasta el puerto. Sube los escalones y asómate por el muro, encima del caño.',
  'Its flap is jammed open with rope and kelp. Pick the boat hook and hold Use on the flap.':'Su tapa está trabada abierta con cuerda y algas. Elige el bichero y mantén Usar sobre la tapa.',
  'Its flap is jammed open with rope and kelp. Pick the boat hook ({k}) and hold click on the flap.':'Su tapa está trabada abierta con cuerda y algas. Elige el bichero ({k}) y mantén el clic sobre la tapa.',
  'Rake the weed off both grates, so the lane can drain when the tide lets it.':'Saca con el rastrillo las algas de las dos rejillas, para que el callejón pueda vaciarse cuando la marea lo deje.',
  'The sea is still higher than the lane, so the flaps stay shut. Wait for the tide to fall: the lane drains on its own.':'El mar sigue más alto que el callejón, así que las tapas siguen cerradas. Espera a que baje la marea: el callejón se vacía solo.',
  'The tide is coming in fast. Board up the slipway gap before the sea reaches it: hold E at the gap, three times.':'La marea sube rápido. Pon las tablas en el hueco de la rampa antes de que llegue el mar: mantén E en el hueco, tres veces.',
  'The tide is coming in fast. Board up the slipway gap before the sea reaches it: hold Do at the gap, three times.':'La marea sube rápido. Pon las tablas en el hueco de la rampa antes de que llegue el mar: mantén Hacer en el hueco, tres veces.',
  'Waves will come over the low stretch of wall. Lay the sandbags along its top (R turns a row).':'Las olas van a pasar por encima del tramo bajo del muro. Pon los sacos de arena a lo largo de su borde (R gira una fila).',
  'Waves will come over the low stretch of wall. Lay the sandbags along its top.':'Las olas van a pasar por encima del tramo bajo del muro. Pon los sacos de arena a lo largo de su borde.',
  'One flap on this wall is jammed open. Find it and free it with the boat hook.':'Una tapa de este muro está trabada abierta. Encuéntrala y suéltala con el bichero.',
  'Now hold the promenade through high water. When the tide falls, the flaps open and the rest drains.':'Ahora protege el paseo durante la marea alta. Cuando baje la marea, las tapas se abren y el resto se va.',
  // the lent tool
  'Boat hook':'Bichero',
  'A long pole with a hook on the end, for things out of reach: a jammed flap, a fender rope.':'Un palo largo con un gancho en la punta, para lo que queda fuera de alcance: una tapa trabada, la cuerda de una defensa.',
  'Hold click on a jammed flap':'Mantén el clic sobre una tapa trabada',
  'Hold Use on a jammed flap':'Mantén Usar sobre una tapa trabada'
});

root.TIDE_DEBUG={lvAt:lvAt,turnAt:turnAt,flapOf:flapOf,lowBagged:lowBagged,crestOf:crestOf};   // read by the node test bots (they play each job to prove it can be finished); the game does not use it
})(typeof window!=='undefined'?window:global);
