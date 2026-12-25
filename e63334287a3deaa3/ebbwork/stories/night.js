/* Flood Crew story: Night Shift (id night). Brackwater, a city on a wet night, and the water board's night crew.
   New skills, taught one job at a time:
   - Rain that comes and goes. Each job has its own showers (heavy, light, a dry spell); rain on open ground and the
     water it sends off roofs, railway decks and streets (down pipes, ramps and stairs) keeps a job from finishing until
     it eases. The HUD line says how hard it is falling and when that changes.
   - Manholes, lifted with a lent lifter (hold Use on the cover): the street pours into the sewer with a roar.
   - A sewer so full that it pushes back: its gullies (and any open manhole) fountain instead of draining. A lent bung
     seals a gully; a cover goes back on with the lifter. Once the sewer has room, each gully drains like any other.
   - Power: sockets that are dead until the right breaker is thrown, relay pumping (one pump into a sump, a second
     out of it), and a pumping station: a generator to keep dry, pumps started in order, a trash screen to rake.
   Jobs: Arches Road (introduce), Level Minus One (develop), Canal Street Station (twist), Ferry Lane Pumping Station
   (test). How it works:
   - w.nt is a job's own state: the rain now (ri, 0..1), the runoff that lags behind it (run), the sewer level (sew:
     1 = full to the brim, more = it pushes back up), the story's gullies and manholes (gul), each job's machines.
   - The story's gullies are not in world.drains at first. While the sewer is over full they fountain (water added in
     tick, not drain.back, so the job itself decides what still counts as coming in); a bung or a cover seals one; the
     first time one has room to drain it joins world.drains for good, so it whirls, gulps and clogs like any drain.
   - Everything in the rules is decided from the world's clock and w.rand(), so the node bot plays the same jobs.
   The look (night city, streetlights and their pools and streaks on the wet road, lamp-lit rain, trains, the station's
   machines), the sounds and the Spanish are below the jobs, and only run in the browser. */
(function(root){
'use strict';
var EW=root.EW,EWMaps=root.EWMaps,T=EW.T,bump=EWMaps.bump,dist=EWMaps.dist;
var RMAX=1.2e-5;                  // heavy rain: metres of water a second on open ground (43 mm an hour)
EW.World.CLOGW[7]=1.2;EW.World.CLOGW[8]=2.0;   // bottles, and bags (a bag over a grate blocks a lot of it)
var API=null;                     // the page's api once a job of this story has been entered (never set in node)
function clamp(v,a,b){return v<a?a:v>b?b:v}

// ---------------------------------------------------------------- rain
// A job's showers: [start s, end s, strength 0..1]. Between them it is dry; after the last it has stopped for good.
// A shower fades in and out over 8 s (one already falling when the job starts does not fade in).
function showerAt(S,t){for(var k=0;k<S.length;k++){var s=S[k];if(t>=s[0]&&t<s[1])return s[2]*clamp(Math.min(s[0]===0?99:t-s[0]+1,s[1]-t)/8,0.06,1)}return 0}
function lastRain(S){return S.length?S[S.length-1][1]:0}
function rainOver(w){return w.t>=lastRain(w.nt.sched)&&w.nt.run<0.04}
function rainWord(ri){return ri>0.66?'Downpour':ri>0.33?'Rain':ri>0?'Drizzle':''}
function nextChange(S,t){for(var k=0;k<S.length;k++){var s=S[k];if(t<s[0])return{dt:s[0]-t,to:s[2],start:true};
    if(t<s[1]){var nx=S[k+1];return{dt:s[1]-t,to:nx&&nx[0]<=s[1]+0.5?nx[2]:0}}}return null}
function inTime(api,s){return s>=75?api.T('{n} min',{n:Math.round(s/60)}):s>=15?api.T('{n} s',{n:Math.round(s/10)*10}):api.T('moments')}
// the HUD line about the rain: how hard, and when that changes
function rainLine(w,api){var N=w.nt,ri=N.ri,c=nextChange(N.sched,w.t);
  if(ri>0){var word=api.T(rainWord(ri));if(!c)return word;var dur=inTime(api,c.dt);
    return{t:word+' · '+(c.to>0.01&&c.to<ri?api.T('easing in {t}',{t:dur}):c.to>=ri?api.T('heavier in {t}',{t:dur}):api.T('stops in {t}',{t:dur})),warn:ri>0.66}}
  if(c&&c.start)return api.T('Dry spell')+' · '+api.T('rain in {t}',{t:inTime(api,c.dt)});
  return N.run>0.04?api.T('Rain stopped · run-off'):api.T('The rain has stopped')}
function dryNow(w){return w.nt.ri===0&&w.nt.run<0.04}
function rainTask(w,api){var N=w.nt,c=nextChange(N.sched,w.t),over=rainOver(w);
  return{t:api.T('Let the rain ease'),s:over?api.T('It has stopped.'):N.ri>0?(c&&c.to===0&&w.t>=N.sched[N.sched.length-1][0]?api.T('The last of it. Nothing can finish while it falls.'):api.T('Nothing can finish while it falls. It comes and goes.')):api.T('Dry for now. More is on the way.'),done:dryNow(w)}}

// ---------------------------------------------------------------- a job's own state, the runoff and the sewer
function nightInit(w,o){var N=w.nt={sched:o.rain,ri:0,run:0,sew:o.sew==null?0.4:o.sew,fount:0,fin:0,src:[],gul:w._ntG||[],mh:[],ev:[]};
  (o.src||[]).forEach(function(s){var cells=[];if(s.x0!=null)w.each(s.x0,s.z0,s.x1,s.z1,function(i){if(!w.S.solid[i])cells.push(i)});else cells.push(w.cell(s.x,s.z));N.src.push({cells:cells,rate:s.rate})});
  N.gul.forEach(function(g){if(g.man)N.mh.push(g)});return N}
// rain now, and the runoff that follows it a few seconds behind (and keeps coming a little after it stops)
function weatherTick(w,dt){var N=w.nt,ri=showerAt(N.sched,w.t);N.ri=ri;w.rain=ri>0.005?ri*RMAX:0;
  N.run+=(ri-N.run)*Math.min(1,dt/8);if(ri===0&&N.run<0.004)N.run=0;
  if(N.run>0)for(var k=0;k<N.src.length;k++){var s=N.src[k],q=s.rate*N.run*dt/s.cells.length;for(var j=0;j<s.cells.length;j++)w.added+=w.S.add(s.cells[j],q)}}
// the story's gullies and manholes against the sewer: sealed, fountaining (over full), or draining (room in it)
function sewerTick(w,dt){var N=w.nt,S=w.S,sew=N.sew;N.fount=0;N.fin=0;
  for(var k=0;k<N.gul.length;k++){var g=N.gul[k],d=g.d;
    if(g.bung||(g.man&&!g.open)){d.mul=0;g.f=0;continue}
    if(sew>1){var f=g.F*clamp((sew-1)/0.25,0.12,1);g.f=f;d.mul=0;w.added+=S.add(d.i,f*dt);N.fount+=f;if(g.inside)N.fin+=f}
    else{g.f=0;d.mul=clamp((1-sew)/0.08,0,1);if(d.mul>0&&!g.joined){g.joined=true;w.drains.push(d);if(API&&API.world===w)API.see('d'+(w.drains.length-1))}}}}
// a gully (or a manhole) joined to the sewer: built here, joined to world.drains only once it has room to drain
function gully(b,x,z,o){var d={x:x,z:z,i:b.cell(x,z),rate:o.rate||0.12,cap:o.cap||10,clear:1,flow:0,n:0,kind:'grate',pipe:null,mul:0,back:0,id:o.id||null};
  (b._ntG||(b._ntG=[])).push({d:d,id:o.id||'',F:o.F||0.03,man:!!o.man,open:false,bung:false,f:0,joined:false,inside:o.inside!==false,t:-99,bt:-99});return d}
function gOf(w,id){var G=w.nt?w.nt.gul:w._ntG||[];for(var k=0;k<G.length;k++)if(G[k].id===id)return G[k];return null}
// a manhole: a cover the lifter takes off (or puts back). Open, it is a big drain, or a big fountain if the sewer is full.
function manhole(b,x,z,id,o){o=o||{};gully(b,x,z,{id:id,man:true,rate:o.rate||0.45,cap:40,F:o.F||0.14,inside:o.inside});
  b.fixture(x,z,{id:id,kind:'manhole',y:0.06,reach:2.7,hold:1.3,tool:'night_lifter',need:'A heavy iron cover. It needs the manhole lifter.',
    label:function(w){return gOf(w,id).open?'drop the cover back on':'lift the manhole cover'},act:function(w,f,api){mhToggle(w,id,api)},sfxHold:'night_lever',sfxDone:'night_clank'})}
function mhToggle(w,id,api){var g=gOf(w,id);g.open=!g.open;g.t=w.t;
  if(g.open){if(w.nt.sew>1){api.sfx('night_burst',1);api.toast(api.T('It bursts up out of the shaft! The sewer is full to the brim. Put the cover back on.'),5)}else api.sfx('night_roar',1)}
  else api.toast(api.T('Cover back on.'),1.8)}
// debris that floats over an open, running manhole goes down it
function swallow(w){if(w.tick%3)return;var N=w.nt;for(var k=0;k<N.mh.length;k++){var g=N.mh[k];if(!g.open||g.d.flow<0.05)continue;
    for(var j=w.debris.length-1;j>=0;j--){var p=w.debris[j],dx=p.x-g.d.x,dz=p.z-g.d.z;if(p.fl&&dx*dx+dz*dz<0.22)w.removeDebris(p)}}}
function meanD(w,cells){var s=0;for(var k=0;k<cells.length;k++)s+=w.S.d[cells[k]];return cells.length?s/cells.length:0}
function maxD(w,cells){var m=0;for(var k=0;k<cells.length;k++)if(w.S.d[cells[k]]>m)m=w.S.d[cells[k]];return m}
function cellsIn(w,x0,z0,x1,z1){var out=[];w.each(x0,z0,x1,z1,function(i){if(!w.S.solid[i])out.push(i)});return out}
function ev(w,e){if(w.nt.ev.length<12)w.nt.ev.push(e)}

// ---------------------------------------------------------------- the bung: seals a gully the sewer is pushing up through
function bungTarget(w,x,z,r){var N=w.nt,best=null,bd=r;for(var k=0;k<N.gul.length;k++){var g=N.gul[k];if(g.man)continue;var q=Math.hypot(g.d.x-x,g.d.z-z);if(q<bd){bd=q;best=g}}return best}
function bungSet(w,g,on){g.bung=on;g.bt=w.t}
root.EWTools=root.EWTools||{};
root.EWTools.night_bung={name:'Gully bungs',desc:'Lent by the water board: rubber bungs that seal a gully. Pull one out to use it again.',
  icon:'<path d="M7 10h10l-1.5 8h-7zM9 10V7a3 3 0 0 1 6 0v3"/>',tip:'Click: seal the gully in front of you · Right click: pull a bung out',ttip:'Use: seal a gully · Alt: pull a bung out',alt:1,reach:2.8,
  use:function(api,alt){var w=api.world,a=api.aim;api.cool(0.35);var g=a.ok?bungTarget(w,a.x,a.z,1.0):null;if(!g)g=bungTarget(w,api.pl.x,api.pl.z,1.2);
    if(!g){if(!alt)api.toast(api.T('Point it at a gully to seal it.'),1.8);return}
    if(alt){if(!g.bung){api.toast(api.T('That gully has no bung in it.'),1.6);return}bungSet(w,g,false);api.inv.night_bung=(api.inv.night_bung||0)+1;api.sfx('night_bung',0.6);api.toast(api.T('Bung pulled out.'),1.6);return}
    if(g.bung){api.toast(api.T('That gully is already sealed.'),1.6);return}
    if(!(api.inv.night_bung>0)){api.toast(api.T('No bungs left. Pull one out to use it again.'),2.2);return}
    bungSet(w,g,true);api.inv.night_bung--;api.swing(0.42,1);api.sfx('night_bung',1);api.hitFx(g.d.x,g.d.z,1);api.toast(g.f>0?api.T('Sealed. It has stopped fountaining.'):api.T('Gully sealed.'),2)},
  ghost:function(api){var a=api.aim,g=bungTarget(api.world,a.x,a.z,1.0);return g?{cells:[g.d.i],ok:!g.bung&&api.inv.night_bung>0}:null}};
// the lifter: the manhole fixtures do the work (hold Use on a cover); a click anywhere else says so
root.EWTools.night_lifter={name:'Manhole lifter',desc:'Lent by the water board: two keys on a bar, for lifting a manhole cover and putting it back.',
  icon:'<path d="M4 6h16M8 6v9l-2 2M16 6v9l2 2"/>',tip:'Hold click on a manhole cover to lift it or put it back',ttip:'Hold Use on a manhole cover',alt:0,reach:2.7,
  use:function(api){api.cool(0.25);var w=api.world,near=false;for(var k=0;k<w.fixtures.length;k++){var f=w.fixtures[k];if(f.kind==='manhole'&&Math.hypot(f.x-api.pl.x,f.z-api.pl.z)<3)near=true}
    if(!near)api.toast(api.T('Stand over a manhole cover and hold.'),1.8)},
  anim:function(m,s,api){if(api.held){var w=api.world;for(var k=0;k<w.fixtures.length;k++){var f=w.fixtures[k];if(f.kind==='manhole'&&Math.hypot(f.x-api.pl.x,f.z-api.pl.z)<3){m.rotation.x=-0.18+Math.sin(performance.now()*0.018)*0.06;m.position.y-=0.06;return}}}}};

// ---------------------------------------------------------------- 1. Arches Road (introduce): rain, and a manhole
var ARCHES={id:'arches',name:'Arches Road',sub:'Street under the railway',w:24,h:18,seed:71,pay:130,par:130,env:'night_city',needs:['rake'],lend:['night_lifter'],
  brief:'Rain is still coming down on the street under the railway arches, and its low end has turned into a pond.',
  build:function(b){
    b.ground(function(x,z){var r=x<11.5?0.30*(11.5-x)/11.5:0.45*(x-11.5)/12.5;
      if(z<4.5)return r+0.3;
      if(z<7)return r+0.14+0.03*(7-z)/2.5;                                              // the pavement in front of the arches
      if(z<13)return r+0.05*bump((z-10)/3)-0.19*bump(dist(x,z,11.75,10.25)/4.6);        // the road: crowned, with a dip at its low point
      if(z<15.5)return r+0.14+0.02*(z-13)/2.5;                                          // the pavement in front of the shops
      return r+0.3});
    b.surf(0,0,24,18,T.ROAD);b.surf(0,4.5,24,7,T.PAVE);b.surf(0,13,24,15.5,T.PAVE);
    b.noise(0.004,1.6,0,4.5,24,15.5);
    b.wall(0,0,24,4.5,7.2,0x4a2e26,'night_viaduct');
    b.wall(0,15.5,24,18,8.6,0x3e3630,'night_terrace');
    [4,11.5,19].forEach(function(x){b.wall(x,13.5,x+0.5,14,4,0x30343a,'night_none')});   // lamp posts (drawn in the look)
    b.wall(14.5,13.5,15.2,14.2,1.0,0x2d4a3a,'night_none');b.wall(7.2,5,7.7,5.5,0.9,0x2a2c30,'night_none');   // a litter bin, a bollard
    b.drain(5.75,12.75,{rate:0.10,cap:9,id:'g1'});b.drain(17.25,7.25,{rate:0.10,cap:9,id:'g2'});
    manhole(b,11.75,10.25,'mh',{rate:0.45});
    b.litter(5.75,12.75,0.7,8,2);b.litter(5.75,12.75,0.6,3,8);b.litter(5.75,12.75,0.8,4,0);
    b.litter(17.25,7.25,0.7,7,7);b.litter(17.25,7.25,0.6,3,8);b.litter(17.25,7.25,0.8,4,0);
    b.litter(12,10,8,12);b.litter(15,10.5,6,5,7);b.litter(8,9,5,3,8);
    b.flood(0,4.5,24,15.5,0.30);
    b.spot(11.75,10.25,3.4,'The road dips here under the streetlight, and there is no gully at the bottom. Only a manhole cover.');
    b.spot(4.75,5.4,2.4,'Rain off the railway is pouring out of this downpipe.');
    b.spot(21.5,10,3.4,'Rainwater is running down the hill into this street.');
    b.spawnAt(2.5,14.2,-Math.PI/2);
  },
  init:function(w){nightInit(w,{rain:[[0,40,1],[40,80,0.45]],sew:0.35,src:[{x:4.75,z:4.75,rate:0.010},{x:19.25,z:4.75,rate:0.010},{x0:23.5,z0:7.5,x1:24,z1:12.5,rate:0.024}]})},
  tick:function(w,dt){weatherTick(w,dt);sewerTick(w,dt);swallow(w)},
  incoming:function(w){return w.nt.run>0.04},
  hud:function(w,api){return rainLine(w,api)},
  tasks:function(w,api){var g=gOf(w,'mh');return[{t:api.T('Give the low point a way into the sewer'),s:g.open?api.T('Cover off. The street is pouring into it.'):api.T('The dip under the streetlight has no gully, only a manhole.'),done:g.open},rainTask(w,api)]},
  weather:function(w){return{rain:w.nt.ri,wind:[0.7,0.25]}},
  amb:function(w,pl){return nightAmb(w,pl,{hum:0.35})},
  guide:[
    {t:'Rake the litter off the gullies by the kerbs',ok:function(api){var w=api.world;return w.drainById('g1').clear>0.85&&w.drainById('g2').clear>0.85}},
    {give:'night_lifter',t:function(api){var k=api.bar.indexOf('night_lifter')+1;return api.touch?api.T('No gully in the dip. Lift the manhole cover with the lifter'):api.T('No gully in the dip. Lift the manhole cover: lifter, key {k}',{k:k})},ok:function(api){return gOf(api.world,'mh').open}},
    {t:'The job can finish once the rain stops',ok:function(api){return rainOver(api.world)}}
  ],
  look:function(L,w,H,B,grp,opt){return lookArches(L,w,H,B,grp,opt)},around:'none',
  typeCol:{4:[0.13,0.13,0.15],1:[0.34,0.33,0.32]}};

// ---------------------------------------------------------------- 2. Level Minus One (develop): sandbags, a breaker, relay pumping
function inPit(x,z){return x>9.9&&x<11.6&&z>10.4&&z<12.1}
// a pump whose hose ends in the sump pit at the foot of the ramp is relaying, not pumping water back where it came from
function relayMark(w){for(var k=0;k<w.pumps.length;k++){var p=w.pumps[k];
    if(!p._ntR){p._ntR=1;p._ntAw=!!p.away;Object.defineProperty(p,'away',{get:function(){return !!(this._ntIn||this._ntAw)},set:function(v){this._ntAw=v},configurable:true,enumerable:true})}
    p._ntIn=!!(p.hose&&inPit(p.hose.x,p.hose.z))}}
var CARPARK={id:'carpark',name:'Level Minus One',sub:'Underground car park',w:20,h:20,seed:83,pay:180,par:100,env:'night_carpark',needs:[],lend:['pump','sandbags'],lendInv:{pump:2},roofY:2.3,
  brief:'Rain off the street is running down the ramp into the car park, and the lowest bays are under water.',
  build:function(b){
    b.ground(function(x,z){
      if(z<3)return 0.14-0.006*x-0.0275*z+0.03*Math.max(0,x-13.5);                        // the street, falling east to a gully, and toward its kerb
      var ramp=x>=7&&x<12.5;                                                                  // (and under the walls of its slot)
      if(ramp&&z<10.5)return -0.03-0.006*(x-9.75)-0.3067*(z-3)-0.02*(x-7.5)/4.5;            // the ramp down
      if(z<6)return 0.24-0.006*x;                                                           // the pavement either side of it
      if(x>=10&&x<11.5&&z>=10.5&&z<12)return -3.0;                                          // the sump pit at the foot of the ramp
      return -2.40+0.010*dist(x,z,4.75,15.25)-0.24*bump(dist(x,z,4.75,15.25)/4.6)-0.07*bump(dist(x,z,10.75,11.25)/2.6)});   // level minus one, lowest in the far bays
    b.surf(0,0,20,3,T.ROAD);b.surf(0,3,20,6,T.PAVE);b.surf(7.5,3,12,10.5,T.CONC);b.surf(0,6,20,20,T.CONC);
    b.noise(0.003,1.5,0,6,20,20);
    b.wall(7,3,7.5,10.5,3.4,0x5d5a55,'night_conc');b.wall(12,3,12.5,10.5,3.4,0x5d5a55,'night_conc');   // the walls of the ramp's slot
    b.wall(0,5.5,7,6,1.0,0x5d5a55,'night_none');b.wall(12.5,5.5,20,6,1.0,0x5d5a55,'night_none');       // the slab edge (a parapet at street level)
    b.wall(0,6,0.5,20,2.7,0x6a6862,'night_conc');b.wall(19.5,6,20,20,2.7,0x6a6862,'night_conc');b.wall(0.5,19.5,19.5,20,2.7,0x6a6862,'night_conc');
    [[3,9.5],[15.75,10.25],[15.75,14.25],[8.25,17.25],[3,12.5]].forEach(function(c){b.wall(c[0],c[1],c[0]+0.5,c[1]+0.5,2.6,0x8a8880,'night_col')});   // columns
    [[0.8,15.8,2.6,19.4,0x8c2b22],[6.3,15.8,8.1,19.4,0x2c4f7a],[13.1,15.8,14.9,19.4,0xbfbab0],[16.7,15.8,18.5,19.4,0x2d2f33],[1,6.3,2.8,9.9,0x3d6b4a],[16.2,6.3,18,9.9,0x7a6a3a]].forEach(function(c){
      b.wall(c[0],c[1],c[2],c[3],1.35,c[4],'night_car')});
    b.socket(0.52,13.5,{nx:1,y:1.1});
    b.socket(12.25,10.52,{nz:1,y:0.9,live:false,id:'rs'});
    b.fixture(15.75,6.3,{id:'fb',kind:'breaker',nz:1,y:1.4,hold:0.7,label:function(w,f){return f.state?'switch the ramp sockets off':'reset the tripped breaker'},
      act:function(w,f,api){f.state=f.state?0:1;w.sockets.forEach(function(s){if(s.id==='rs')s.live=!!f.state});api.toast(f.state?api.T('Breaker reset. The socket by the ramp is live.'):api.T('Ramp sockets off.'),2.6)},sfxHold:'tick',sfxDone:'night_breaker'});
    b.sinkArea(12,2.5,13,3);
    b.noJob(0,0,20,3);b.noJob(0,3,7.5,6);b.noJob(12,3,20,6);
    b.roofArea(0,6,7,20);b.roofArea(12.5,6,20,20);b.roofArea(7,10.5,12.5,20);
    b.flood(0.5,6,19.5,19.5,-2.28);
    b.litter(4.75,15.25,3,6,8);b.litter(10,12,3,4,7);
    b.spot(9.75,3.6,3,'Rainwater off the street is pouring down the ramp.');
    b.spot(4.75,15.25,3.5,'The lowest bays. Everything that comes down the ramp ends up here.');
    b.spot(10.75,11.25,2.4,'A sump pit at the foot of the ramp. Its own pump has gone away for repair.');
    b.spot(12.5,2.75,2.4,'A street gully at the top of the ramp. Water that gets in here is gone.');
    b.spot(15.75,7,2.4,'A fuse box for the ramp sockets. One breaker has tripped.');
    b.sign(15.75,6.25,'RAMP SOCKETS',{nz:1,y:1.95});
    b.spawnAt(9.75,1.4,Math.PI);
  },
  init:function(w){var N=nightInit(w,{rain:[[0,45,0.9],[45,75,0.35],[115,155,0.7]],src:[{x0:0,z0:2.5,x1:1,z1:3,rate:0.04}]});
    N.rampTop=cellsIn(w,7.5,5,12,6);N.rampW=0;N.caught=false},
  tick:function(w,dt){weatherTick(w,dt);relayMark(w);var N=w.nt;
    if(w.tick%10===0)N.rampW=maxD(w,N.rampTop);
    if(!N.caught)for(var k=0;k<w.pumps.length;k++){var p=w.pumps[k];if(p.run&&p.hose&&w.sink[p.hose.i]&&p.flow>0.1){N.caught=true;N.caughtT=w.t;N.caughtP=p;ev(w,'caught')}}},
  incoming:function(w){return w.nt.rampW>0.006},
  hud:function(w,api){var N=w.nt;if(N.rampW>0.006)return{t:api.T('Street water on the ramp'),warn:true};return rainLine(w,api)},
  tasks:function(w,api){var N=w.nt,fb=w.fixtureById('fb');return[
    {t:api.T('Keep the street water off the ramp'),s:N.rampW>0.006?api.T('It pours in at the top, off the street.'):api.T('Nothing is coming down it now.'),done:N.rampW<=0.006},
    {t:api.T('Get power to the socket by the ramp'),s:fb.state?api.T('Breaker reset. It is live.'):api.T('It is dead. Its breaker has tripped somewhere.'),done:!!fb.state},
    rainTask(w,api)]},
  weather:function(w){return{rain:w.nt.ri,wind:[0.4,0.6]}},
  amb:function(w,pl){return nightAmb(w,pl,{hum:0.3,inside:pl.z>6})},
  look:function(L,w,H,B,grp,opt){return lookCarpark(L,w,H,B,grp,opt)},around:'none',
  typeCol:{6:[0.40,0.40,0.39],4:[0.13,0.13,0.15],1:[0.34,0.33,0.32]},typePat:{6:0}};

// ---------------------------------------------------------------- 3. Canal Street Station (twist): the sewer pushes back
var METRO={id:'metro',name:'Canal Street Station',sub:'Underground station',w:22,h:20,seed:97,pay:240,par:140,env:'night_station_dark',needs:[],lend:['night_bung','sandbags','night_lifter'],lendInv:{night_bung:3},roofY:2.7,
  brief:'Rain is pouring down the steps into the station, and the sewer under the street is so full that the drains are pushing water up.',
  build:function(b){
    b.ground(function(x,z){
      if(z<4.5)return 0.10-0.022*z+0.006*Math.abs(x-10.75);                                  // the street: its kerb runs down to the station steps from both ends
      if(z<10)return -0.535*(z-4.5)+0.003*Math.abs(clamp(x,8.5,13)-10.75);                       // the steps down (and under the walls beside them)
      if(z<14.5)return -3.0+0.012*(14.5-z)+0.003*Math.abs(x-11);                               // the ticket hall, falling to the platform
      if(z<17)return -3.0-0.012*(z-14.5);                                                       // the platform, falling to its edge
      return -3.85});                                                                            // the track
    b.surf(0,0,22,4.5,T.ROAD);b.surf(0,3.5,22,4.5,T.PAVE);b.surf(8.5,4.5,13,10,T.CONC);b.surf(0,10,22,17,T.TILE);b.surf(0,17,22,20,T.GRAVEL);
    b.noise(0.003,1.4,0,10,22,17);
    b.wall(0,4.5,8.5,10,4.5,0x2e3036,'night_none');b.wall(13,4.5,22,10,4.5,0x2e3036,'night_none');
    b.wall(0,10,1,17,6.5,0x2e3036,'night_none');b.wall(21,10,22,17,6.5,0x2e3036,'night_none');
    b.wall(0,17,0.5,19.5,6.5,0x2e3036,'night_none');b.wall(21.5,17,22,19.5,6.5,0x2e3036,'night_none');b.wall(0,19.5,22,20,6.5,0x2e3036,'night_none');
    b.wall(6,12,7,12.6,1.1,0x3a3e44,'night_none');b.wall(15,12,16,12.6,1.1,0x3a3e44,'night_none');   // ticket machines
    b.wall(9,13.3,13,13.6,1.0,0x5a5e64,'night_none');                                              // the ticket gates
    gully(b,4.25,12.25,{id:'gf1',F:0.032});gully(b,17.75,12.25,{id:'gf2',F:0.032});
    gully(b,4.25,4.25,{id:'gs1',F:0.03,inside:false});gully(b,17.25,4.25,{id:'gs2',F:0.03,inside:false});
    manhole(b,10.75,1.75,'mh',{F:0.15,inside:false});
    b.drain(20.75,18.25,{rate:0.3,cap:20,id:'sump'});
    [0,1,2,3].forEach(function(k){b.fixture(1.02,10.55+k*0.42,{id:'br'+k,kind:'breaker',nx:1,y:1.45,reach:2.4,hold:0.45,
      label:function(w){return (w.nt.brk[k]?'switch breaker {n} off':'switch breaker {n} on').replace('{n}',k+1)},act:function(w,f,api){brkAct(w,k,api)},sfxHold:'tick',sfxDone:'night_breaker'})});
    b.noJob(0,0,22,4.5);b.noJob(0,17,22,20);
    b.roofArea(0,5.5,22,20);
    b.flood(1,10,21,19.5,-2.86);
    b.litter(10,12,6,6,2);b.litter(20.75,18.25,1,3,7);
    b.spot(10.75,3.4,3.6,'Water is bubbling up out of the gullies in the street. The sewer under it must be full to the brim.');
    b.spot(10.75,8,2.4,'Everything that runs off the street comes down these steps.');
    b.spot(4.25,12.25,2.6,'This floor gully is pushing sewer water up into the station.');b.spot(17.75,12.25,2.6,'This floor gully is pushing sewer water up into the station.');
    b.spot(1.6,11.2,2.6,'The station fuse board. The labels have worn off.');
    b.spot(20.75,18.25,3,'The sump at the end of the track. Its pumps are not running.');
    b.spot(10.75,1.75,2.2,'The manhole cover is rattling. Something is pushing up hard underneath it.');
    b.sign(1.02,12.3,'FUSE BOARD',{nx:1,y:2.0});
    b.spawnAt(10.75,1.2,Math.PI);
  },
  init:function(w){var N=nightInit(w,{rain:[[0,40,1],[40,75,0.6],[75,105,0.3]],sew:1.32,src:[{x0:0,z0:4,x1:0.5,z1:4.5,rate:0.022},{x0:21.5,z0:4,x1:22,z1:4.5,rate:0.022}]});
    N.brk=[0,0,0,0];N.brkT=[-99,-99,-99,-99];N.sump=w.drainById('sump');N.sump.mul=0;N.stair=cellsIn(w,8.5,5.5,13,6.5);N.stairW=0},
  tick:function(w,dt){weatherTick(w,dt);var N=w.nt;var was=N.sew;N.sew=clamp(N.sew+(0.0016*N.ri-0.0032)*dt,0.6,1.6);if(was>=1&&N.sew<1)ev(w,'room');sewerTick(w,dt);N.sump.mul=N.brk[2]?1:0;
    if(w.tick%10===0)N.stairW=maxD(w,N.stair)},
  incoming:function(w){var N=w.nt;return N.stairW>0.006||N.fin>0},
  hud:function(w,api){var N=w.nt;if(N.sew>1)return{t:api.T('Sewer full')+(N.ri>0?' · '+api.T(rainWord(N.ri)):''),warn:true};return rainLine(w,api)},
  tasks:function(w,api){var N=w.nt,n=0;N.gul.forEach(function(g){if(g.inside&&!g.man&&g.f>0)n++});return[
    {t:api.T('Get the station sump pumps running'),s:N.brk[2]?api.T('Running.'):api.T('They have no power. Try the fuse board.'),done:!!N.brk[2]},
    {t:api.T('Stop the floor gullies pushing water in'),s:n?api.T('{n} still fountaining. A bung seals one.',{n:n}):api.T('Sealed.'),done:!n},
    {t:api.T('Keep the street water out of the station'),s:N.stairW>0.006?api.T('It runs down the steps.'):api.T('Nothing is coming down the steps now.'),done:N.stairW<=0.006},
    rainTask(w,api)]},
  weather:function(w){return{rain:w.nt.ri,wind:[0.5,0.4]}},
  amb:function(w,pl){return nightAmb(w,pl,{hum:w.nt.brk[1]?0.5:0.25,inside:pl.z>5.5})},
  look:function(L,w,H,B,grp,opt){return lookMetro(L,w,H,B,grp,opt)},around:'none',
  typeCol:{3:[0.62,0.60,0.55],4:[0.13,0.13,0.15],1:[0.34,0.33,0.32],5:[0.30,0.27,0.24]}};
var BRK=['The adverts in the ticket hall light up.','A fan starts up somewhere in the ceiling.','The platform lights flicker on, and the sump pumps start!','The ticket gates beep and reset.'];
function brkAct(w,k,api){var N=w.nt;N.brk[k]=N.brk[k]?0:1;N.brkT[k]=w.t;api.toast(N.brk[k]?api.T(BRK[k]):api.T('Breaker {n} off.',{n:k+1}),k===2&&N.brk[k]?4:2.6)}

// ---------------------------------------------------------------- 4. Ferry Lane Pumping Station (test): everything at once, until dawn
var PUMPHOUSE={id:'pumphouse',name:'Ferry Lane Pumping Station',sub:'The district\'s pumping station',w:24,h:22,seed:109,pay:320,par:355,env:'night_city',needs:['rake'],lend:['sandbags','night_bung','night_lifter'],lendInv:{night_bung:2},roofY:4.2,
  debrisSpare:{7:22,8:16},
  brief:'The pumping station that drains this whole district has stopped. Until it runs again, the sewer has nowhere to go, and neither does the rain.',
  build:function(b){
    b.ground(function(x,z){
      if(z<0.5)return 0.45;
      if(z>=2.5&&z<4.5&&x<21.5){if(x<7.5)return -1.0-0.004*x;if(x<8)return -1.05;return -2.2}       // the inlet channel, the screen, the wet well
      if(x<7.5&&z<5)return 0.45;                                                                      // the walkway and the kerb by the channel
      if(x>=7.5&&z<8)return 0.45;                                                                     // the pump hall
      if(x>=18.5&&x<20&&z>=15.5&&z<16)return 0.27;                                                    // the sill of the generator's bay
      if(x>=18.5&&z>=16)return -0.05+0.004*(x-18.5);                                                  // the generator's bay, below the yard
      return 0.07+0.0095*dist(x,z,3,19.5)-0.19*bump(dist(x,z,3,19.5)/3.6)});                         // the yard, falling to a dip by the gate
    b.surf(0,0,24,22,T.CONC);b.surf(0,5,24,22,T.ROAD);b.surf(18.5,15.5,24,22,T.CONC);b.surf(0,2.5,21.5,4.5,T.CONC);
    b.noise(0.004,1.7,0,8,24,22);
    b.wall(0,0,24,0.5,1.0,0x4a4640,'night_none');                                                     // the river wall
    b.wall(23.5,0.5,24,8,4.2,0x5a4a3e,'night_brick');b.wall(0,5,0.5,22,2.2,0x4a4038,'night_brick');b.wall(0.5,21.5,24,22,2.2,0x4a4038,'night_none');b.wall(23.5,8,24,21.5,2.2,0x4a4038,'night_brick');
    [9.75,13.75,17.75].forEach(function(x){b.wall(x,0.5,x+1.5,2.5,1.6,0x2f5f8a,'night_none')});       // the three pumps
    [7.5,12,16.5,21].forEach(function(x){b.wall(x,7.5,x+0.5,8,4.2,0x6a6862,'night_col')});            // the hall's columns
    b.wall(9,6.5,13,7.2,1.9,0x3a4046,'night_none');                                                    // the control panel
    b.wall(20,15.5,24,16,1.1,0x6a655c,'night_conc');b.wall(18,15.5,18.5,22,1.1,0x6a655c,'night_conc'); // the generator's bay
    b.wall(21,18,23.5,21,2.3,0xd9a521,'night_none');                                                   // the generator
    b.wall(3.5,5.5,6,7,1.4,0x3d5a3a,'night_none');                                                     // a skip for the screenings
    // railings round the channel and the well, so nobody walks in
    var rail=[];b.each(0.5,2,7.5,2.5,function(i){rail.push(i)});b.each(0.5,4.5,7.5,5,function(i){rail.push(i)});b.each(8,4.5,21.5,5,function(i){rail.push(i)});
    [[8,9.75],[11.25,13.75],[15.25,17.75],[19.25,21.5]].forEach(function(r){b.each(r[0],2,r[1],2.5,function(i){rail.push(i)})});b.each(21.5,2.5,22,4.5,function(i){rail.push(i)});
    b.setBar(rail,0.6,true);
    gully(b,9.25,11.75,{id:'g1',F:0.03,rate:0.12});gully(b,14.75,15.25,{id:'g2',F:0.03,rate:0.12});gully(b,6.25,15.75,{id:'g3',F:0.03,rate:0.12});
    gully(b,19.75,18.75,{id:'gb',F:0.07,rate:0.08});                                                  // a sewer gully in the bay: over full, it floods it
    b.drain(19.25,21.0,{id:'bd',rate:0.02,cap:6});                                                   // and the bay's own small drain, through a flap to the river
    manhole(b,2.75,19.25,'mh',{rate:0.4,F:0.12});
    b.fixture(20.98,19.5,{id:'gen',kind:'switch',nx:-1,y:1.1,hold:1.2,label:function(w){return w.nt.gen.on?'stop the generator':'start the generator'},act:function(w,f,api){genAct(w,api)},sfxHold:'tick',sfxDone:'lever'});
    b.fixture(9.5,6.48,{id:'chg',kind:'breaker',nz:-1,y:1.25,hold:0.7,label:function(w){return w.nt.chg?'switch the panel back to the mains':'switch the panel over to the generator'},act:function(w,f,api){chgAct(w,api)},sfxHold:'tick',sfxDone:'night_breaker'});
    [0,1,2].forEach(function(k){b.fixture(10.5+k,6.48,{id:'p'+(k+1),kind:'button',nz:-1,y:1.25,hold:0.6,label:function(w){return (w.nt.pump[k].on?'stop pump {n}':'start pump {n}').replace('{n}',k+1)},act:function(w,f,api){pumpAct(w,k,api)},sfxHold:'tick',sfxDone:'night_breaker'})});
    b.fixture(7.25,2.48,{id:'scr',kind:'screen',nz:1,y:0.2,reach:2.8,hold:1.2,tool:'rake',need:'Rubbish is piling up on the screen. It needs the rake.',
      can:function(w){return screenCount(w)>0},label:function(){return 'rake the screen clean'},act:function(w,f,api){screenRake(w,api)},sfxHold:'rake',sfxDone:'rake'});
    b.noJob(0,2.5,21.5,4.5);
    b.roofArea(7.5,0,24,8);
    b.flood(0.5,5,18,21.5,0.235);b.flood(18,5,23.5,15.5,0.235);b.flood(0,2.5,21.5,4.5,0.25);
    b.litter(12,14,7,10,2);b.litter(4,10,3,4,8);
    b.spot(7.5,3.5,3.2,'The trash screen. Everything the sewer carries in gets caught on its bars before the pumps.');
    b.spot(20,17,3.4,'The standby generator, in a bay lower than the yard. If water gets in there, it drowns. The bay has a small drain of its own, out to the river.');
    b.spot(11,7,2.6,'The pump panel. Its lights are all out.');
    b.spot(2.75,19.25,3.4,'The yard dips here by the gate. There is a manhole, but no gully.');
    b.spot(0.8,3.5,2.6,'The culvert that brings in the whole district\'s sewer.');
    b.spawnAt(11.5,10.5,0);
  },
  init:function(w){var N=nightInit(w,{rain:[[0,90,0.85],[90,170,0.45],[170,230,0.22]],sew:1.42});
    N.gen={on:false,t0:0,drown:null};N.chg=0;N.power=false;N.pump=[0,1,2].map(function(k){var x=10.5+k*4;return{on:false,wait:false,t0:0,flow:0,cells:cellsIn(w,x-0.5,2.5,x+0.5,3.5)}});
    N.well=cellsIn(w,8,2.5,21.5,4.5);N.wellD=1;N.lowT=0;N.cul=w.cell(1.25,3.5);N.culCells=cellsIn(w,0,2.5,0.5,4.5);N.qin=0;N.spT=4;N.spawned=0;
    N.scr=cellsIn(w,7.5,2.5,8,4.5);N.scrH=0;N.block=0;N.genCells=cellsIn(w,20.5,18,21,21);N.genD=0;N.allRan=false;N.dawn=0},
  tick:function(w,dt){weatherTick(w,dt);var N=w.nt,S=w.S,k;
    N.genD=meanD(w,N.genCells);if(N.gen.on&&N.genD>0.12){N.gen.on=false;N.gen.drown=w.t;ev(w,'drown')}
    N.power=N.gen.on&&!!N.chg;
    N.wellD=meanD(w,N.well);var run=0;
    for(k=0;k<3;k++){var P=N.pump[k];if(P.on&&!N.power){P.on=false;P.wait=false;ev(w,'off'+k)}
      if(P.on&&P.wait&&N.wellD>0.62){P.wait=false;P.t0=w.t;ev(w,'resume'+k)}
      if(!P.on||P.wait){P.flow*=0.9;continue}run++;
      var per=0.30*dt/P.cells.length,got=0;for(var j=0;j<P.cells.length;j++)got+=S.take(P.cells[j],per);w.removed+=got;P.flow+=(got/dt-P.flow)*0.1}
    // the well running low: the last pump to run waits for it to fill again (level control), but a choked screen trips it
    if(run&&N.wellD<0.32){N.lowT+=dt;if(N.lowT>2.5){for(k=2;k>=0;k--){var Q=N.pump[k];if(Q.on&&!Q.wait){if(N.block>0.5){Q.on=false;ev(w,'trip'+k)}else{Q.wait=true;ev(w,'wait'+k)}break}}N.lowT=0}}else N.lowT=0;
    // the district's sewer: rain fills it; what the culvert lets into the channel empties it
    var cl=S.g[N.cul]+S.d[N.cul],head=-1.0+1.15*N.sew,qin=clamp(0.95*(head-cl),0,0.9)*clamp((0.30-cl)/0.12,0,1);N.qin=qin;
    if(qin>0){var q=qin*dt/N.culCells.length;for(k=0;k<N.culCells.length;k++)w.added+=S.add(N.culCells[k],q)}
    N.sew=clamp(N.sew+(0.0020*N.ri-qin*0.0058-0.0003*(1-N.ri)*clamp(N.sew-0.4,0,1))*dt,0.3,1.7);
    sewerTick(w,dt);
    // rubbish washed in through the culvert, carried down the channel onto the screen
    N.spT-=dt;if(qin>0.15&&N.spT<=0&&N.spawned<30){N.spT=8.5;N.spawned++;w.spawnDebris(0.7,2.8+w.rand()*1.4,w.rand()<0.55?7:8,{vx:0.5,sz:0.85+w.rand()*0.4})}
    var sum=0;for(k=0;k<w.debris.length;k++){var p=w.debris[k];if(p.z>2.4&&p.z<4.6&&p.x<7.8){if(p.fl&&p.x<7.3)p.vx+=(0.42-p.vx)*Math.min(1,dt*1.2);if(p.x>7.3){p.x=7.3;if(p.vx>0)p.vx=0}if(p.x>5.8)sum+=EW.World.CLOGW[p.k]||1}}
    N.block=clamp(sum/9,0,1);var h=1.25*N.block;if(Math.abs(h-N.scrH)>0.03){N.scrH=h;for(k=0;k<N.scr.length;k++){S.bar[N.scr[k]]=h;S.wake(N.scr[k])}}
    if(N.pump[0].on&&N.pump[1].on&&N.pump[2].on)N.allRan=true;
    swallow(w)},
  incoming:function(w){var N=w.nt;return N.run>0.04||N.fin>0},
  done:function(w){return w.nt.sew<1},
  hud:function(w,api){var N=w.nt;if(N.gen.drown!=null&&!N.gen.on&&w.t-N.gen.drown<20)return{t:api.T('The generator has drowned'),warn:true};
    if(N.block>0.45)return{t:api.T('Trash screen {p}% blocked',{p:Math.round(N.block*100)}),warn:true};
    return{t:api.T('Sewer {p}% full',{p:Math.round(N.sew*100)})+(N.ri>0?' · '+api.T(rainWord(N.ri)):''),warn:N.sew>1}},
  tasks:function(w,api){var N=w.nt,run=N.pump.filter(function(p){return p.on&&!p.wait}).length,wt=-1,mh=gOf(w,'mh');N.pump.forEach(function(p,k){if(p.on&&p.wait)wt=k});return[
    {t:api.T('Start the generator, and keep it dry'),s:N.gen.on?api.T('Running.'):N.gen.drown!=null||N.genD>0.08?api.T('It is standing in water. Get the water away from it, then start it.'):api.T('It is in its bay in the corner of the yard.'),done:N.gen.on},
    {t:api.T('Switch the pump panel over to the generator'),s:N.power?api.T('The panel is lit.'):N.chg?api.T('Switched over, but the generator is not running.'):api.T('It is still switched to the mains, and the mains are off.'),done:N.power},
    {t:api.T('Start the pumps in order: 1, 2, 3'),s:wt>=0?api.T('Pump {n} is waiting for the well to fill.',{n:wt+1}):api.T('{n} of 3 running.',{n:run}),done:N.allRan},
    {t:api.T('Keep the trash screen clear'),s:api.T('{p}% blocked.',{p:Math.round(N.block*100)}),done:N.block<0.3},
    {t:api.T('Get the sewer below full'),s:api.T('Sewer {p}% full.',{p:Math.round(N.sew*100)}),done:N.sew<1},
    {t:api.T('Drain the dip by the gate'),s:mh.open?(N.sew>1?api.T('The sewer is still pushing up through it.'):api.T('Cover off. It is draining.')):api.T('A manhole, and no gully.'),done:mh.open&&N.sew<1},
    rainTask(w,api)]},
  weather:function(w){return{rain:w.nt.ri,wind:[0.9,0.3]}},
  amb:function(w,pl){var N=w.nt,r=N.pump.filter(function(p){return p.on&&!p.wait}).length;return nightAmb(w,pl,{hum:0.15+r*0.25+(N.gen.on?0.25:0),inside:pl.x>7.5&&pl.z<8})},
  look:function(L,w,H,B,grp,opt){return lookPumphouse(L,w,H,B,grp,opt)},around:'none',
  typeCol:{6:[0.36,0.36,0.35],4:[0.16,0.16,0.17]}};
function screenCount(w){var n=0;for(var k=0;k<w.debris.length;k++){var p=w.debris[k];if(p.z>2.4&&p.z<4.6&&p.x>5.6&&p.x<7.8)n++}return n}
function screenRake(w,api){var n=0;for(var k=w.debris.length-1;k>=0;k--){var p=w.debris[k];if(p.z>2.4&&p.z<4.6&&p.x>5.2&&p.x<7.8){w.removeDebris(p);n++}}
  api.toast(n?api.T('Screen clear: {n} pieces lifted into the skip.',{n:n}):api.T('The screen is clear.'),2.2)}
function genAct(w,api){var N=w.nt;if(N.gen.on){N.gen.on=false;api.toast(api.T('Generator off.'),2);return}
  if(N.genD>0.08){api.toast(api.T('It is standing in water. It will not start until the water is away from it.'),3.5);return}
  N.gen.on=true;N.gen.t0=w.t;api.sfx('night_diesel',1);api.toast(N.chg?api.T('The generator catches and settles into a roar. The panel lights up.'):api.T('The generator catches and settles into a roar.'),3)}
function chgAct(w,api){var N=w.nt;N.chg=N.chg?0:1;
  api.toast(!N.chg?api.T('Back on the mains. The panel goes dark.'):N.gen.on?api.T('Switched over. The panel lights up.'):api.T('Switched over, but the generator is not running.'),2.8)}
function pumpAct(w,k,api){var N=w.nt,P=N.pump[k];if(P.on){P.on=false;P.wait=false;api.toast(api.T('Pump {n} stopped.',{n:k+1}),2);return}
  if(!N.power){api.toast(N.chg?api.T('The panel is dead: the generator is not running.'):api.T('The panel is dead. It is switched to the mains, and the mains are off.'),3.5);return}
  if(k>0){var Q=N.pump[k-1];if(!Q.on){api.toast(api.T('Pump {n} will not start before pump {m}.',{n:k+1,m:k}),3);return}
    if(w.t-Q.t0<6){api.toast(api.T('Pump {n} will not start until pump {m} has settled.',{n:k+1,m:k}),3);return}}
  if(N.wellD<0.5){api.toast(api.T('The wet well is too low for another pump. Clear the screen first.'),3.5);return}
  P.on=true;P.wait=false;P.t0=w.t;api.sfx('night_motor',1);api.toast(api.T('Pump {n} running.',{n:k+1}),2)}

// ---------------------------------------------------------------- ambient sound, shared
// rain (the page muffles it indoors), a roar near an open manhole that is taking water or a gully fountaining, the hum
// of the city (or a station's machines), and a little wind
function nightAmb(w,pl,o){var N=w.nt,roar=0;for(var k=0;k<N.gul.length;k++){var g=N.gul[k],q=Math.hypot(g.d.x-pl.x,g.d.z-pl.z),s=g.man?Math.min(1,g.d.flow*1.6+g.f*5):g.f*8;if(s>0)roar+=s/(1+q*q*0.08)}
  return{rain:N.ri*(o.inside?0.6:1),surf:Math.min(1,roar),hum:o.hum||0,wind:o.inside?0.05:0.2+0.25*N.ri}}

EWMaps.addStory({id:'night',name:'Night Shift',place:'Brackwater',col:'#8a78ff',
  blurb:'A wet night in the city, and the water board is short of a crew. Rain, manholes, and a sewer that pushes back.',
  intro:'The water board in Brackwater has called in every crew it can find. It has been raining since teatime, the sewers are full, and the night has only just started. You will be lent the lifters and bungs. Work fast between showers.',
  outro:'The pumps at Ferry Lane are carrying the district\'s water out to the river, and the streets are draining. The sky over the city is going grey, then gold. The night shift is over.'},
  [ARCHES,CARPARK,METRO,PUMPHOUSE]);

// ---------------------------------------------------------------- the look (browser only)
// Few real lights; the rest is faked, a handful of draw calls for a whole job. Each street lamp is a glowing head, a halo,
// a faint cone of light, a pool of light laid on the ground or the water (laid again as the water rises and falls), a
// streak toward you on the wet ground, and the rain falling through it (lines moved on the graphics card). Lit things use
// unlit materials, so the water's mirror picks them up. The night sky, the city round the edge and its lit windows are
// drawn once. NightKit gathers all of it for one job; nightLook() runs it.
var LAY=root.EWLook?root.EWLook.H.LAY:{};
var PEND=[],NTX=null,_M=null,_V,_Q,_S,_E;
function hex3(c,f){f=f==null?1:f;return[((c>>16)&255)/255*f,((c>>8)&255)/255*f,(c&255)/255*f]}
function lerpHex(a,b,t){var r=((a>>16)&255)*(1-t)+((b>>16)&255)*t,g=((a>>8)&255)*(1-t)+((b>>8)&255)*t,c=(a&255)*(1-t)+(b&255)*t;return(Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(c)}
var ECOL={fog:1,zen:1,hor:1,sunC:1,sunL:1,hemiSky:1,hemiGnd:1};
function envLerp(a,b,t,o){o=o||{};for(var k in a){var x=a[k],y=b[k]!=null?b[k]:x;o[k]=k==='sunDir'?x:ECOL[k]?lerpHex(x,y,t):x+(y-x)*t}return o}
function smooth(e0,e1,x){var t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)}
function scratch(){if(!_M){var T3=root.THREE;_M=new T3.Matrix4();_V=new T3.Vector3();_Q=new T3.Quaternion();_S=new T3.Vector3();_E=new T3.Euler()}}
// a box turned about its centre (rx, ry, rz radians), into a batch
function obox(bt,H,cx,cy,cz,sx,sy,sz,rx,ry,rz,col,ly){scratch();_E.set(rx,ry,rz);_Q.setFromEuler(_E);_M.compose(_V.set(cx,cy,cz),_Q,_S.set(sx,sy,sz));bt.geo(H.UNIT.box,_M,col,null,ly)}
// a slab whose top runs from height ya at x0 to yb at x1 (a street that climbs), th thick
function slabX(bt,H,x0,ya,x1,yb,z0,z1,th,col,ly){var dx=x1-x0,dy=yb-ya,a=Math.atan2(dy,dx),l=Math.sqrt(dx*dx+dy*dy);obox(bt,H,(x0+x1)/2+Math.sin(a)*th/2,(ya+yb)/2-Math.cos(a)*th/2,(z0+z1)/2,l,th,z1-z0,0,0,a,col,ly)}
// the same along z: its top runs from height ya at z0 to yb at z1, between x0 and x1
function slabZ(bt,H,z0,ya,z1,yb,x0,x1,th,col,ly){var dz=z1-z0,dy=yb-ya,a=Math.atan2(dy,dz),l=Math.sqrt(dz*dz+dy*dy);obox(bt,H,(x0+x1)/2,(ya+yb)/2-Math.cos(a)*th/2,(z0+z1)/2+Math.sin(a)*th/2,x1-x0,th,l,-a,0,0,col,ly)}
function ntex(H){if(NTX)return NTX;NTX={
  dot:H.tex(64,function(x,N){var g=x.createRadialGradient(N/2,N/2,0,N/2,N/2,N/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.08,'rgba(255,255,255,0.7)');g.addColorStop(0.3,'rgba(255,255,255,0.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,N,N)}),
  streak:H.tex(64,function(x,N){var im=x.createImageData(N,N),d=im.data;for(var j=0;j<N;j++)for(var i=0;i<N;i++){var u=(i+0.5)/N*2-1,v=(j+0.5)/N*2-1,a=Math.exp(-u*u*5)*Math.pow(Math.max(0,1-v*v),1.4)*(0.75+0.25*Math.sin(j*1.7+i*0.3)),o=(j*N+i)*4;d[o]=d[o+1]=d[o+2]=255;d[o+3]=Math.round(clamp(a,0,1)*255)}x.putImageData(im,0,0)}),
  puff:H.tex(64,function(x,N){var r=H.rnd(9);for(var k=0;k<16;k++){var cx=N/2+(r()-0.5)*N*0.34,cy=N/2+(r()-0.5)*N*0.34,rr=N*(0.13+r()*0.17),g=x.createRadialGradient(cx,cy,0,cx,cy,rr);g.addColorStop(0,'rgba(255,255,255,0.3)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,N,N)}}),
  lid:H.tex(128,function(x,N){x.fillStyle='#8a8884';x.fillRect(0,0,N,N);x.strokeStyle='#4a4a48';x.lineWidth=5;for(var k=-N;k<2*N;k+=16){x.beginPath();x.moveTo(k,0);x.lineTo(k+N,N);x.stroke();x.beginPath();x.moveTo(k,N);x.lineTo(k+N,0);x.stroke()}x.lineWidth=9;x.beginPath();x.arc(N/2,N/2,N/2-8,0,6.283);x.stroke()}),
  ad:H.tex(256,function(x,N){var g=x.createLinearGradient(0,0,0,N);g.addColorStop(0,'#1d3f6e');g.addColorStop(0.55,'#e8834a');g.addColorStop(1,'#2a2030');x.fillStyle=g;x.fillRect(0,0,N,N);
    x.fillStyle='#ffd98a';x.beginPath();x.arc(N*0.5,N*0.56,N*0.17,0,6.283);x.fill();x.fillStyle='#1b1d2a';x.fillRect(0,N*0.62,N,N*0.38);x.fillStyle='rgba(255,210,140,0.5)';for(var k=0;k<7;k++)x.fillRect(N*0.42+k*3-(k*k),N*0.66+k*12,N*0.16+k*6,3);
    x.fillStyle='#fff6e6';x.textAlign='center';x.font='700 30px "Barlow Condensed",Arial Narrow,sans-serif';x.fillText(say('THE RIVER WALK'),N/2,N*0.2,N*0.92);x.font='600 20px "Barlow Condensed",Arial Narrow,sans-serif';x.fillText(say('OPEN LATE ON FRIDAYS'),N/2,N*0.3,N*0.92)})};
  return NTX}
// a sign as wide as it needs: a canvas of w x h pixels, text centred, in the player's language
function say(s){return root.BackRoomLang?root.BackRoomLang.t(s):s}
function wideSign(text,w,h,bg,fg,font,line){var T3=root.THREE,c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);if(line){x.fillStyle=line;x.fillRect(0,h*0.78,w,h*0.08)}
  x.fillStyle=fg;x.font=font||('700 '+Math.round(h*0.56)+'px "Barlow Condensed",Arial Narrow,sans-serif');x.textAlign='center';x.textBaseline='middle';x.fillText(say(text),w/2,h*0.44,w*0.92);var t=new T3.CanvasTexture(c);t.anisotropy=4;return t}
function NightKit(L,w,H,B,grp,opt){var K=this;scratch();K.L=L;K.w=w;K.H=H;K.B=B;K.grp=grp;K.clip=opt.clip?[opt.clip]:null;K.tx=ntex(H);
  K.glow=new H.Batch();K.black=new H.Batch();K.glz=new H.Batch();K.lamps=[];K.ups=[];K.sw=[];K.leds=[];K.pt=0;K.dirty=true;K.wt=0;K.trafT=5;
  for(var k=0;k<PEND.length;k++){var p=PEND[k];K.glow.box(p[0],p[1],p[2],p[3],p[4],p[5],p[6])}PEND.length=0}
var NK=NightKit.prototype;
NK.basic=function(o){o.clippingPlanes=this.clip;if(o.fog==null)o.fog=false;return new root.THREE.MeshBasicMaterial(o)};
NK.lambert=function(o){o.clippingPlanes=this.clip;return new root.THREE.MeshLambertMaterial(o)};
// a lamp. o: x,y,z (its head), col, r (pool radius; rz for an oblong pool), a (strength), on (0..1, switched on), pa/ha/sa/ra
// (pool, halo, streak, rain strength), halo (size, m), cone, rain, streak (1 = draw them), gy (the ground under it),
// outY(x,z) (the ground beyond the map's edge, for pools and streaks that reach past it), cut(x,z) (true: no light there)
NK.lamp=function(o){if(o.a==null)o.a=1;if(o.on==null)o.on=1;if(o.rz==null)o.rz=o.r||0;var i=this.w.cell(o.x,o.z);if(o.gy==null)o.gy=i>=0?this.w.groundAt(o.x,o.z):o.outY?o.outY(o.x,o.z)||0:0;this.lamps.push(o);return o};
// the surface under a point, as a lamp's light lands on it: the ground (or what stands on it), the water, or null for a wall
NK.under=function(o,x,z){var w=this.w,S=w.S,i=w.cell(x,z);if(i<0)return o.outY?o.outY(x,z):null;if(S.solid[i])return null;var y=w.groundAt(x,z)+S.bar[i],d=S.d[i];if(d>0.004)y=Math.max(y,S.g[i]+S.bar[i]+d);return y};
// a little light (an indicator, a button) whose colour the look sets each frame: one instanced mesh for all of them
NK.led=function(x,y,z,sx,sy,sz,col){this.leds.push({x:x,y:y,z:z,sx:sx,sy:sy||sx,sz:sz||sx,c:col||0});return this.leds.length-1};
NK.setLed=function(k,col){var l=this.leds[k];if(l.c!==col){l.c=col;this.ledDirty=true}};
var PN=12;
NK.build=function(){var K=this,T3=root.THREE,ls=K.lamps,k,j,i;
  // the pools of light
  K.pl=ls.filter(function(o){return o.r>0});
  if(K.pl.length){var pv=(PN+1)*(PN+1),pos=new Float32Array(K.pl.length*pv*3),col=new Float32Array(K.pl.length*pv*3),idx=[];
    for(k=0;k<K.pl.length;k++)for(j=0;j<PN;j++)for(i=0;i<PN;i++){var a=k*pv+j*(PN+1)+i;idx.push(a,a+PN+1,a+1,a+1,a+PN+1,a+PN+2)}
    var g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(pos,3));g.setAttribute('color',new T3.BufferAttribute(col,3));g.setIndex(idx);
    K.poolM=new T3.Mesh(g,K.basic({vertexColors:true,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));K.poolM.frustumCulled=false;K.poolM.renderOrder=7;K.grp.add(K.poolM)}
  // streaks on the wet ground
  K.sl=ls.filter(function(o){return o.streak});
  if(K.sl.length){var n6=K.sl.length*6,sp=new Float32Array(n6*3),sc=new Float32Array(n6*3),su=new Float32Array(n6*2),si=[];
    for(k=0;k<K.sl.length;k++){for(j=0;j<3;j++)for(i=0;i<2;i++){var q=k*6+j*2+i;su[q*2]=i;su[q*2+1]=j/2}for(j=0;j<2;j++){var b=k*6+j*2;si.push(b,b+2,b+1,b+1,b+2,b+3)}}
    var sg=new T3.BufferGeometry();sg.setAttribute('position',new T3.BufferAttribute(sp,3));sg.setAttribute('color',new T3.BufferAttribute(sc,3));sg.setAttribute('uv',new T3.BufferAttribute(su,2));sg.setIndex(si);
    K.strM=new T3.Mesh(sg,K.basic({vertexColors:true,map:K.tx.streak,transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));K.strM.frustumCulled=false;K.strM.renderOrder=7;K.grp.add(K.strM)}
  // halos round the lamp heads: points of their own size, the right size in the mirror's smaller picture too
  K.hl=ls.filter(function(o){return o.halo});
  if(K.hl.length){var hp=new Float32Array(K.hl.length*3),hc=new Float32Array(K.hl.length*3),hs=new Float32Array(K.hl.length);
    K.hl.forEach(function(o,k){hp[k*3]=o.x;hp[k*3+1]=o.y;hp[k*3+2]=o.z;hs[k]=o.halo});
    var hg=new T3.BufferGeometry();hg.setAttribute('position',new T3.BufferAttribute(hp,3));hg.setAttribute('aCol',new T3.BufferAttribute(hc,3));hg.setAttribute('aSize',new T3.BufferAttribute(hs,1));
    K.haloU={tDot:{value:K.tx.dot},uScale:{value:400}};
    K.haloM=new T3.Points(hg,new T3.ShaderMaterial({uniforms:K.haloU,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,
      vertexShader:'attribute vec3 aCol;attribute float aSize;uniform float uScale;varying vec3 vC;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(300.0,aSize*uScale/max(0.3,-mv.z));gl_Position=projectionMatrix*mv;}',
      fragmentShader:'uniform sampler2D tDot;varying vec3 vC;void main(){float a=texture2D(tDot,gl_PointCoord).a;gl_FragColor=vec4(vC*a,1.0);}'}));
    K.haloM.onBeforeRender=function(r,s,cam){var rt=r.getRenderTarget(),h=rt?rt.height:r.domElement.height;K.haloU.uScale.value=h*0.5/Math.tan((cam.fov||74)*Math.PI/360)};
    K.haloM.frustumCulled=false;K.haloM.renderOrder=9;K.grp.add(K.haloM)}
  // soft cones of light under the lamps that have one
  var cl=ls.filter(function(o){return o.cone});K.cl=cl;
  if(cl.length){var P=[],TT=[],C=[],I=[],seg=14;cl.forEach(function(o){var h=Math.max(1,o.y-o.gy-0.05),r0=0.12,r1=Math.min(o.r,o.rz)*0.62,b=P.length/3;
      for(var j=0;j<=1;j++)for(var i=0;i<=seg;i++){var an=i/seg*6.2832,rr=j?r1:r0;P.push(o.x+Math.cos(an)*rr,o.y-0.08-j*h,o.z+Math.sin(an)*rr);TT.push(j);C.push(0,0,0)}
      for(i=0;i<seg;i++){var a=b+i,d=b+seg+1+i;I.push(a,d,a+1,a+1,d,d+1)}});
    var cg=new T3.BufferGeometry();cg.setAttribute('position',new T3.Float32BufferAttribute(P,3));cg.setAttribute('aT',new T3.Float32BufferAttribute(TT,1));cg.setAttribute('aCol',new T3.Float32BufferAttribute(C,3));cg.setIndex(I);cg.computeVertexNormals();
    K.coneM=new T3.Mesh(cg,new T3.ShaderMaterial({transparent:true,depthWrite:false,blending:T3.AdditiveBlending,side:T3.DoubleSide,
      vertexShader:'attribute float aT;attribute vec3 aCol;varying float vT;varying vec3 vC;varying vec3 vN;varying vec3 vV;void main(){vT=aT;vC=aCol;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying float vT;varying vec3 vC;varying vec3 vN;varying vec3 vV;void main(){float d=length(vV);float f=pow(abs(dot(normalize(vN),vV/d)),1.5)*(1.0-vT)*(1.0-vT*0.4)*smoothstep(0.8,4.5,d)*0.07;gl_FragColor=vec4(vC*f,1.0);}'}));
    K.coneM.frustumCulled=false;K.coneM.renderOrder=7;K.grp.add(K.coneM)}
  // rain that shows in the light of the outdoor lamps
  var rl=ls.filter(function(o){return o.rain}).slice(0,8);K.rl=rl;
  if(rl.length){var per=root.matchMedia&&root.matchMedia('(pointer: coarse)').matches?90:150,S3=[],E=[],LI=[],rr=K.H.rnd(17);
    for(var li=0;li<rl.length;li++)for(var n=0;n<per;n++){var s0=rr(),s1=rr(),s2=rr();for(var e=0;e<2;e++){S3.push(s0,s1,s2);E.push(e);LI.push(li)}}
    var rg=new T3.BufferGeometry();rg.setAttribute('position',new T3.Float32BufferAttribute(new Float32Array(S3.length),3));
    rg.setAttribute('aS',new T3.Float32BufferAttribute(S3,3));rg.setAttribute('aE',new T3.Float32BufferAttribute(E,1));rg.setAttribute('aL',new T3.Float32BufferAttribute(LI,1));
    var lp=[],lc=[];for(li=0;li<8;li++){var o=rl[Math.min(li,rl.length-1)];lp.push(new T3.Vector4(o.x,o.y,o.z,Math.min(o.r,o.rz)*0.75));lc.push(new T3.Vector4(0,0,0,Math.max(1,o.y-o.gy)))}
    K.rainU={uT:{value:0},uRain:{value:0},uWind:{value:new T3.Vector2()},uLamp:{value:lp},uLc:{value:lc}};
    K.rainM=new T3.LineSegments(rg,new T3.ShaderMaterial({uniforms:K.rainU,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,
      vertexShader:'attribute vec3 aS;attribute float aE;attribute float aL;uniform float uT,uRain;uniform vec2 uWind;uniform vec4 uLamp[8];uniform vec4 uLc[8];varying vec3 vC;'+
        'void main(){int li=int(aL+0.5);vec4 L=uLamp[li];vec4 C=uLc[li];float H=C.w;float sp=8.5+aS.x*3.0;float y=mod(aS.y*H-uT*sp,H);float dn=H-y;'+
        'float an=aS.x*61.7+aS.z*13.1;float q=sqrt(aS.z);float rr=q*L.w*(0.22+0.78*dn/H);'+
        'vec3 p=vec3(L.x+cos(an)*rr,L.y-dn,L.z+sin(an)*rr)+vec3(uWind.x,0.0,uWind.y)*dn/9.5+vec3(uWind.x*0.035,0.3,uWind.y*0.035)*aE;'+
        'float b=(1.0-q*0.8)*smoothstep(0.0,0.6,dn)*(1.0-0.75*aE)*step(fract(aS.x*7.31+aS.y*3.7),uRain);'+
        'vec4 mv=modelViewMatrix*vec4(p,1.0);b*=smoothstep(0.6,2.4,-mv.z);vC=C.rgb*b;gl_Position=projectionMatrix*mv;}',
      fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.0);}'}));
    K.rainM.frustumCulled=false;K.rainM.renderOrder=8;K.grp.add(K.rainM)}
  // whirls over the story's gullies while they drain (the game draws them only for the drains a job starts with)
  if(K.sw.length){var rgeo=new T3.RingGeometry(0.08,1.05,28,1);rgeo.rotateX(-Math.PI/2);
    K.swM=new T3.InstancedMesh(rgeo,K.basic({map:K.H.swirlTex,transparent:true,depthWrite:false,blending:T3.AdditiveBlending}),K.sw.length);K.swM.frustumCulled=false;K.swM.renderOrder=6;
    var c0=new T3.Color(0,0,0);for(k=0;k<K.sw.length;k++){_M.makeScale(0.001,0.001,0.001).setPosition(0,-50,0);K.swM.setMatrixAt(k,_M);K.swM.setColorAt(k,c0)}K.grp.add(K.swM)}
  // the little lights
  if(K.leds.length){K.ledM=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),K.basic({fog:true}),K.leds.length);K.ledM.frustumCulled=false;var lcol=new T3.Color();
    K.leds.forEach(function(l,k){_M.makeScale(l.sx,l.sy,l.sz).setPosition(l.x,l.y,l.z);K.ledM.setMatrixAt(k,_M);K.ledM.setColorAt(k,lcol.setHex(l.c))});K.grp.add(K.ledM)}
  // the lit things and the black holes, as one mesh each
  var m=K.glow.mesh(K.basic({vertexColors:true,fog:true}));if(m){m.castShadow=m.receiveShadow=false;K.grp.add(m)}
  m=K.black.mesh(K.basic({color:0x020203,fog:true}));if(m){m.castShadow=m.receiveShadow=false;K.grp.add(m)}
  m=K.glz.mesh(new root.THREE.MeshPhongMaterial({vertexColors:true,shininess:40,specular:0x1c2228,clippingPlanes:K.clip}));if(m){m.castShadow=m.receiveShadow=false;K.grp.add(m)}
  K.relight()};
// colours that follow each lamp's strength and switch (cones, halos, rain); the pools follow at their next laying
NK.relight=function(){var K=this,k,o,c;
  if(K.haloM){var ha=K.haloM.geometry.attributes.aCol;for(k=0;k<K.hl.length;k++){o=K.hl[k];c=hex3(o.col,o.a*o.on*(o.ha||0.7));ha.array[k*3]=c[0];ha.array[k*3+1]=c[1];ha.array[k*3+2]=c[2]}ha.needsUpdate=true}
  if(K.coneM){var ca=K.coneM.geometry.attributes.aCol,n=30;for(k=0;k<K.cl.length;k++){o=K.cl[k];c=hex3(o.col,o.a*o.on);for(var j=0;j<n;j++){var q=k*n+j;ca.array[q*3]=c[0];ca.array[q*3+1]=c[1];ca.array[q*3+2]=c[2]}}ca.needsUpdate=true}
  if(K.rainU)for(k=0;k<K.rl.length;k++){o=K.rl[k];c=hex3(o.col,o.a*o.on*(o.ra||0.85));K.rainU.uLc.value[k].set(c[0],c[1],c[2],Math.max(1,o.y-o.gy))}
  K.dirty=true};
NK.layPools=function(){var K=this,pl=K.pl;if(!pl||!pl.length)return;var g=K.poolM.geometry,pos=g.attributes.position.array,col=g.attributes.color.array,q=0;
  for(var k=0;k<pl.length;k++){var o=pl[k],c=hex3(o.col,o.a*o.on*(o.pa||0.45)),off=c[0]+c[1]+c[2]<0.002,px=o.px!=null?o.px:o.x,pz=o.pz!=null?o.pz:o.z;
    for(var j=0;j<=PN;j++)for(var i=0;i<=PN;i++){var u=i/PN*2-1,v=j/PN*2-1,x=px+u*o.r,z=pz+v*o.rz,f=1-(u*u+v*v),y=off?null:K.under(o,x,z);
      if(y==null||f<=0||(o.cut&&o.cut(x,z))){f=0;if(y==null)y=o.gy}
      f=f*f*(1.6-0.6*f);pos[q*3]=x;pos[q*3+1]=y+0.014;pos[q*3+2]=z;col[q*3]=c[0]*f;col[q*3+1]=c[1]*f;col[q*3+2]=c[2]*f;q++}}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true};
NK.layStreaks=function(cam){var K=this,sl=K.sl,g=K.strM.geometry,pos=g.attributes.position.array,col=g.attributes.color.array;
  for(var k=0;k<sl.length;k++){var o=sl[k],dx=o.x-cam.x,dz=o.z-cam.z,D=Math.sqrt(dx*dx+dz*dz)||0.001,ux=dx/D,uz=dz/D,hs=K.under(o,o.x,o.z);if(hs==null)hs=o.gy;
    var e=Math.max(0.3,cam.y-hs),h=Math.max(0.5,o.y-hs),tt=e/(e+h),mx=cam.x+dx*tt,mz=cam.z+dz*tt,len=clamp(D*0.5,1.2,8),wd=0.18+D*0.02,b=o.a*o.on*(o.sa||0.5)*clamp((D-1.0)/2.5,0,1),hm=K.under(o,mx,mz);if(hm==null){b=0;hm=hs}
    var c=hex3(o.col,b);
    for(var j=0;j<3;j++){var s=(j/2-0.62)*len,px=mx+ux*s,pz=mz+uz*s,y=K.under(o,px,pz);if(y==null)y=hm;y+=0.018;
      for(var i=0;i<2;i++){var q=k*6+j*2+i,sd=(i?1:-1)*wd;pos[q*3]=px-uz*sd;pos[q*3+1]=y;pos[q*3+2]=pz+ux*sd;col[q*3]=c[0];col[q*3+1]=c[1];col[q*3+2]=c[2]}}}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true};
// the page has 160 drops for every splash and spray on the job: the look's own spray keeps to about 55 a second in all
NK.spray=function(x,y,z,vx,vy,vz,life){if(!(this.db>=1)||!API)return false;this.db--;API.drop(x,y,z,vx,vy,vz,life);return true};
NK.update=function(dt,t,api){var K=this,cam=api.camera.position;K.db=Math.min(9,(K.db||0)+dt*55);
  K.pt-=dt;if(K.pt<=0||K.dirty){K.pt=0.2;K.dirty=false;K.layPools()}
  if(K.strM)K.layStreaks(cam);
  if(K.rainU){K.rainU.uT.value=t;K.rainU.uRain.value=clamp(api.WX.rain,0,1);K.rainU.uWind.value.set(api.WX.wx,api.WX.wz)}
  if(K.skyM){K.skyM.position.copy(cam);K.skyU.uT.value=t}
  if(K.swM){var S=K.w.S,c=new root.THREE.Color();for(var k=0;k<K.sw.length;k++){var s=K.sw[k],d=s.d,dep=S.d[d.i],f=dep>0.015&&d.mul>0?clamp(d.flow*11,0,0.8):0;s.a=(s.a||0)-dt*(2.5+d.flow*45);
      if(f<0.01)_M.makeScale(0.001,0.001,0.001).setPosition(d.x,-50,d.z);else{var ss=(0.6+Math.min(1,d.flow*5)*0.6)*s.s;_M.makeRotationY(s.a).scale(_V.set(ss,1,ss)).setPosition(d.x,S.g[d.i]+Math.max(0.03,dep*0.5+0.004),d.z)}
      K.swM.setMatrixAt(k,_M);c.setRGB(f*0.42,f*0.42,f*0.4);K.swM.setColorAt(k,c)}K.swM.instanceMatrix.needsUpdate=true;if(K.swM.instanceColor)K.swM.instanceColor.needsUpdate=true}
  for(var j=0;j<K.ups.length;j++)K.ups[j](dt,t,api);
  if(K.ledDirty&&K.ledM){K.ledDirty=false;var lc=new root.THREE.Color();for(k=0;k<K.leds.length;k++)K.ledM.setColorAt(k,lc.setHex(K.leds[k].c));K.ledM.instanceColor.needsUpdate=true}};
// the sky: dark overhead, the city's orange glow on the low cloud near the horizon (its colours can change: dawn)
NK.sky=function(o){var K=this,T3=root.THREE;o=o||{};
  K.skyU={uZen:{value:new T3.Color(o.zen||0x04060b)},uHor:{value:new T3.Color(o.hor||0x2e2016)},uCl:{value:new T3.Color(o.cl||0x4c3424)},uT:{value:0},tN:{value:null}};
  K.skyM=new T3.Mesh(new T3.SphereGeometry(150,24,12),new T3.ShaderMaterial({uniforms:K.skyU,side:T3.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.0)).xyww;}',   // as far off as can be, and drawn last: see skyDome in game.js
    fragmentShader:'uniform vec3 uZen,uHor,uCl;uniform float uT;uniform sampler2D tN;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(uHor,uZen,pow(clamp(h,0.0,1.0),0.42));'+
      'vec2 uv=d.xz/(max(h,0.03)+0.22);float n=texture2D(tN,uv*0.05+vec2(uT*0.0011,uT*0.0004)).b*0.62+texture2D(tN,uv*0.15-vec2(uT*0.0018,0.0)).r*0.38;'+
      'float cl=smoothstep(0.36,0.8,n)*smoothstep(-0.02,0.2,h);c=mix(c,uCl*(0.55+0.6*n)*(1.0-0.5*clamp(h,0.0,1.0)),cl*0.75);'+
      'if(h<0.0)c=mix(uHor*0.7,uZen*0.5,clamp(-h*5.0,0.0,1.0));gl_FragColor=vec4(c,1.0);}'}));
  K.skyM.frustumCulled=false;K.skyM.renderOrder=11;K.grp.add(K.skyM);return K.skyU};
// the city round the edge: dark blocks with some windows lit. b: [x0,z0,x1,z1,height,face toward the map ('n' the z0 side,
// 's' the z1 side, 'w' the x0 side, 'e' the x1 side), colour, share of windows lit, base height]
var WINC=[0xffc98a,0xffd9a8,0xf4b26a,0xffe6c4,0xbfd4ff,0x9db7ff,0xffcf9e];
NK.city=function(blocks,seed){var K=this,B=K.B,G=K.glow,r=K.H.rnd(seed||7),sh=K.H.shade;
  blocks.forEach(function(b,k){var x0=b[0],z0=b[1],x1=b[2],z1=b[3],h=b[4],fc=b[5],col=b[6]||0x1b1d23,lit=b[7]==null?0.3:b[7],y0=b[8]||0;
    B.plain.box(x0,y0-0.6,z0,x1,y0+h,z1,k%3===1?sh(col,1.15):col,k%3===1?LAY.brick:LAY.render,0);B.plain.box(x0-0.1,y0+h,z0-0.1,x1+0.1,y0+h+0.35,z1+0.1,sh(col,0.8),LAY.render,0);
    if(r()<0.5){var mx=x0+(x1-x0)*(0.2+r()*0.3),mz=z0+(z1-z0)*(0.2+r()*0.3);B.plain.box(mx,y0+h+0.35,mz,mx+(x1-x0)*0.25,y0+h+1.8,mz+(z1-z0)*0.3,sh(col,0.9),LAY.render)}
    if(r()<0.35)G.box((x0+x1)/2-0.08,y0+h+0.35,(z0+z1)/2-0.08,(x0+x1)/2+0.08,y0+h+0.6,(z0+z1)/2+0.08,0xff3a2a);   // an aircraft warning light
    var ns=fc==='n'||fc==='s',along=ns?x1-x0:z1-z0,nw=Math.max(1,Math.floor((along-0.8)/2.3)),nf=Math.max(1,Math.floor((h-1.2)/3.0)),off=(along-nw*2.3)/2+0.55;
    for(var f=0;f<nf;f++){var y=y0+1.4+f*3.0;
      if(ns)B.plain.box(x0,y-0.14,fc==='n'?z0-0.07:z1-0.02,x1,y-0.02,fc==='n'?z0+0.02:z1+0.07,sh(col,1.25),LAY.render,0);else B.plain.box(fc==='w'?x0-0.07:x1-0.02,y-0.14,z0,fc==='w'?x0+0.02:x1+0.07,y-0.02,z1,sh(col,1.25),LAY.render,0);
      for(var i=0;i<nw;i++){var on=r()<=lit,c=WINC[Math.floor(r()*WINC.length)],v=0.4+r()*0.5,a=off+i*2.3,q=on?v+((c&255)>240?1:0):0,sd=(k*0.137+f*0.31+i*0.071)%1;
        if(fc==='n')B.win.glass(x0+a+1.2,y,z0-0.02,-1,0,1.2,1.35,sd,q,0);else if(fc==='s')B.win.glass(x0+a,y,z1+0.02,1,0,1.2,1.35,sd,q,0);
        else if(fc==='w')B.win.glass(x0-0.02,y,z0+a,0,1,1.2,1.35,sd,q,0);else B.win.glass(x1+0.02,y,z0+a+1.2,0,-1,1.2,1.35,sd,q,0)}}})};
// a story gully: frame and bars (in the batches), its hole, a whirl when it drains, a mound of water and spray while the
// sewer pushes up through it, and a black rubber bung when one is in it
NK.gullies=function(){var K=this,T3=root.THREE,w=K.w,G=w.nt.gul,B=K.B,S=w.S;
  var gl=G.filter(function(g){return !g.man});
  gl.forEach(function(g){var d=g.d,gy=S.g[d.i],h=0.34;B.plain.box(d.x-h-0.05,gy-0.02,d.z-h-0.05,d.x+h+0.05,gy+0.016,d.z+h+0.05,0x3a4045);K.black.box(d.x-h,gy+0.017,d.z-h,d.x+h,gy+0.019,d.z+h,0);
    for(var k=0;k<6;k++){var bx=d.x-h+0.05+k*(h*2-0.1)/5;B.plain.box(bx-0.025,gy+0.012,d.z-h,bx+0.025,gy+0.034,d.z+h,0x596268)}K.swirl(d,0.8)});
  var n=G.length;
  var boil=new T3.InstancedMesh(new T3.SphereGeometry(1,12,5,0,6.2832,0,1.5708),K.lambert({color:0x5e584c,transparent:true,opacity:0.38,depthWrite:false}),n);boil.frustumCulled=false;boil.renderOrder=6;K.grp.add(boil);
  var bung=new T3.InstancedMesh(new T3.CylinderGeometry(0.3,0.24,0.09,14),K.lambert({color:0x1a1a1c}),Math.max(1,gl.length));bung.frustumCulled=false;K.grp.add(bung);
  K.ups.push(function(dt,t,api){var bi=0;for(var k=0;k<n;k++){var g=G[k],d=g.d,f=g.f,y=S.g[d.i]+S.d[d.i],s=f>0?Math.min(1,f*14):0;
      if(s<0.01)_M.makeScale(0.001,0.001,0.001).setPosition(d.x,-50,d.z);else{var wob=1+0.18*Math.sin(t*13+k*2.1);_M.makeScale((0.22+0.3*s)*wob,(0.05+0.16*s)*(2-wob),(0.22+0.3*s)*wob).setPosition(d.x,y,d.z)}
      boil.setMatrixAt(k,_M);
      if(f>0){g._sp=(g._sp||0)+dt*f*110;var m=0;while(g._sp>=1&&m++<6){g._sp--;var a=Math.random()*6.283,v=0.15+Math.random()*0.3;if(!K.spray(d.x+Math.cos(a)*0.1,y+0.04,d.z+Math.sin(a)*0.1,Math.cos(a)*v,0.5+f*16*(0.5+Math.random()*0.7),Math.sin(a)*v,0.65)){g._sp=0;break}}
        g._rg=(g._rg||0)-dt;if(g._rg<=0){g._rg=0.3;api.ring(d.x,y,d.z,0.6+f*9,0.9)}}
      if(!g.man){if(g.bung)_M.makeTranslation(d.x,S.g[d.i]+0.05,d.z);else _M.makeScale(0.001,0.001,0.001).setPosition(d.x,-50,d.z);bung.setMatrixAt(bi++,_M)}}
    boil.instanceMatrix.needsUpdate=true;bung.instanceMatrix.needsUpdate=true})};
NK.swirl=function(d,s){this.sw.push({d:d,s:s||0.8})};
// a manhole: its frame (in the batches), the shaft (black), and the cover, which slides off when it is lifted and
// rattles while the sewer under it is over full
NK.manhole=function(g){var K=this,T3=root.THREE,w=K.w,d=g.d,gy=w.S.g[d.i],B=K.B,gy2=w.groundAt(d.x+0.78,d.z+0.12);
  B.plain.box(d.x-0.47,gy-0.05,d.z-0.47,d.x+0.47,gy+0.018,d.z+0.47,0x34373a);K.black.cyl(d.x,gy+0.0185,d.z,0.37,0.002,0);
  var lid=new T3.Mesh(new T3.CylinderGeometry(0.37,0.37,0.05,24),K.lambert({color:0x6e6c68,map:K.tx.lid}));lid.position.set(d.x,gy+0.03,d.z);lid.castShadow=true;K.grp.add(lid);
  var st={k:g.open?1:0,was:g.open};K.swirl(d,1.05);
  K.ups.push(function(dt,t,api){st.k+=((g.open?1:0)-st.k)*Math.min(1,dt*3.4);var k=st.k,lift=Math.sin(clamp(k,0,1)*Math.PI)*0.32;
    lid.position.set(d.x+0.78*k,gy+(gy2-gy)*k+0.03+lift,d.z+0.12*k);lid.rotation.z=-0.3*Math.sin(k*Math.PI);
    if(!g.open&&k<0.02&&w.nt.sew>1)lid.position.y+=Math.max(0,Math.sin(t*21+Math.sin(t*6.3)*3))*0.014;
    if(g.open!==st.was){st.was=g.open;var y=gy+w.S.d[d.i];if(g.open){api.ring(d.x,y,d.z,3,1.2);api.splash(d.x,y,d.z,10,0.9)}else api.ring(d.x,y,d.z,1.2,0.6)}});
  return st};
// steam rising off a grate, catching the light
NK.steam=function(x,z,col){var K=this,T3=root.THREE,n=16,y0=K.w.groundAt(x,z)+0.04,pos=new Float32Array(n*3),ph=[];for(var k=0;k<n;k++)ph.push(k/n);
  var g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(pos,3));
  var m=new T3.Points(g,new T3.PointsMaterial({size:1.2,map:K.tx.puff,color:col||0x6a625a,transparent:true,opacity:0.45,depthWrite:false}));m.frustumCulled=false;m.renderOrder=8;K.grp.add(m);
  K.B.plain.box(x-0.4,y0-0.06,z-0.25,x+0.4,y0+0.004,z+0.25,0x2c2f33);for(var b=0;b<7;b++)K.black.box(x-0.36+b*0.11,y0+0.005,z-0.2,x-0.31+b*0.11,y0+0.007,z+0.2,0);
  K.ups.push(function(dt,t,api){var wx=api.WX.wx*0.25,wz=api.WX.wz*0.25;for(var k=0;k<n;k++){var p=(ph[k]+t*0.11)%1;pos[k*3]=x+Math.sin(k*2.3+t*0.4)*0.25*p+p*wx*3;pos[k*3+1]=y0+p*3.0;pos[k*3+2]=z+Math.cos(k*1.7)*0.2*p+p*wz*3}g.attributes.position.needsUpdate=true})};
// smoke from an exhaust while something runs (on() true), drifting with the wind
NK.smoke=function(x,y,z,on){var K=this,T3=root.THREE,n=20,pos=new Float32Array(n*3),age=[];for(var k=0;k<n;k++){age.push(99);pos[k*3+1]=-50}
  var g=new T3.BufferGeometry();g.setAttribute('position',new T3.BufferAttribute(pos,3));
  var m=new T3.Points(g,new T3.PointsMaterial({size:1.3,map:K.tx.puff,color:0x45464a,transparent:true,opacity:0.6,depthWrite:false}));m.frustumCulled=false;m.renderOrder=8;K.grp.add(m);
  var next=0,j=0;K.ups.push(function(dt,t,api){var run=on();next-=dt;if(run&&next<=0){next=0.22;age[j]=0;j=(j+1)%n}
    for(var k=0;k<n;k++){var a=age[k]+=dt;if(a>4){pos[k*3+1]=-50;continue}pos[k*3]=x+api.WX.wx*a*0.9+Math.sin(k*3.1+a)*0.1*a;pos[k*3+1]=y+a*0.9-a*a*0.06;pos[k*3+2]=z+api.WX.wz*a*0.9}g.attributes.position.needsUpdate=true})};
// a lamp post: a column, an arm out to the head, and the head (lit); standing at (x,z), head at (hx,hz), h metres up
NK.post=function(x,z,hx,hz,h,col,gy){var K=this,B=K.B;if(gy==null)gy=K.w.groundAt(x,z);var top=gy+h;
  B.plain.turn([[0.15,-0.05],[0.15,0.05],[0.115,0.09],[0.11,0.75],[0.125,0.79],[0.10,0.84],[0.072,0.92],[0.055,h-0.3],[0.07,h-0.27],[0.03,h-0.2],[0,h-0.17]],x,gy,z,0x2a2f35,LAY.metal,14);B.plain.box(x-0.05,gy+0.25,z-0.118,x+0.05,gy+0.6,z-0.1,0x1f2328,LAY.metal);
  if(hx!==x||hz!==z){B.plain.pipe([[x,top-0.6,z],[x+(hx-x)*0.12,top-0.28,z+(hz-z)*0.12],[x+(hx-x)*0.42,top-0.1,z+(hz-z)*0.42],[hx,top-0.06,hz]],0.036,0x2b3036,LAY.metal)}
  B.plain.taper(hx-0.3,top-0.17,hz-0.17,hx+0.3,top+0.05,hz+0.17,0.62,0x22262b,LAY.metal,0.03);K.glow.box(hx-0.22,top-0.21,hz-0.11,hx+0.22,top-0.17,hz+0.11,col||0xffb35c);return top-0.24};
// a fluorescent tube under a ceiling: its fitting (batches), the tube (lit), and a lamp for its light. along: 'x' or 'z'
NK.tube=function(x,y,z,along,col,o){var K=this,ax=along==='x',l=0.72,B=K.B;B.plain.box(x-(ax?l+0.06:0.1),y-0.012,z-(ax?0.1:l+0.06),x+(ax?l+0.06:0.1),y+0.06,z+(ax?0.1:l+0.06),0x8a8c8e,LAY.metal);[-1,1].forEach(function(e){B.plain.box(x+(ax?e*(l+0.03)-0.03:-0.05),y-0.085,z+(ax?-0.05:e*(l+0.03)-0.03),x+(ax?e*(l+0.03)+0.03:0.05),y,z+(ax?0.05:e*(l+0.03)+0.03),0x6e7276)});
  var lamp=K.lamp(Object.assign({x:x,y:y-0.06,z:z,col:col||0xe2eeff,r:ax?2.3:1.5,rz:ax?1.5:2.3,a:1,pa:0.36,halo:0.55,ha:0.4},o||{}));
  lamp.tubeBox=[x-(ax?l:0.04),y-0.07,z-(ax?0.04:l),x+(ax?l:0.04),y-0.03,z+(ax?0.04:l)];return lamp};
// tubes are switched with the lights they belong to: their glowing part is an instanced box, lit or dark
NK.tubes=function(list){var K=this,T3=root.THREE;if(!list.length)return;var m=new T3.InstancedMesh(new T3.BoxGeometry(1,1,1),K.basic({fog:true}),list.length),c=new T3.Color();m.frustumCulled=false;
  list.forEach(function(o,k){var b=o.tubeBox;_M.makeScale(b[3]-b[0],b[4]-b[1],b[5]-b[2]).setPosition((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);m.setMatrixAt(k,_M);m.setColorAt(k,c.setHex(0x222326))});K.grp.add(m);
  var last=[];K.ups.push(function(){var ch=false;for(var k=0;k<list.length;k++){var o=list[k],v=Math.round(o.on*o.a*20);if(last[k]!==v){last[k]=v;ch=true;var cc=hex3(o.col,0.15+0.85*o.on*o.a);c.setRGB(Math.max(cc[0],0.13),Math.max(cc[1],0.135),Math.max(cc[2],0.15));m.setColorAt(k,c)}}if(ch)m.instanceColor.needsUpdate=true})};
// a real light, for the one lamp that matters most on a job (the rest are faked)
NK.realLight=function(o,int,dist){var T3=root.THREE,p=new T3.PointLight(o.col,int,dist,1);p.position.set(o.x,o.y-0.15,o.z);this.grp.add(p);o.real=p;o.realI=int;return p};
// rain wets every open cell (the game dries them again a few seconds after the rain stops)
function wetten(K,dt){var w=K.w,N=w.nt,wet=K.L.wet;K.wt-=dt;if(K.wt>0||!wet)return;K.wt=0.5;if(N.ri<0.03)return;var S=w.S,v=0.55+0.45*N.ri;
  for(var i=0;i<S.n;i++)if(!w.roof[i]&&!S.solid[i]&&wet[i]<v)wet[i]=v}
// the game's own rain lines are pale grey: at night they are dimmed, so the rain shows mostly in the lamps' light
var rainDim=false;
function dimRain(api){if(rainDim)return;var rl=null;api.scene.traverse(function(o){if(o.isLineSegments&&o.material&&o.material.isLineBasicMaterial&&o.material.color.getHex()===0xc2d0da)rl=o});if(!rl)return;rainDim=true;var m=rl.material,c0=m.color.getHex(),o0=m.opacity;
  rl.onBeforeRender=function(){var n=API&&API.def&&NIGHT[API.def.id];m.opacity=n?0.13:o0;m.color.setHex(n?0x8a9cb4:c0)}}
var NIGHT={arches:1,carpark:1,metro:1,pumphouse:1};
// a look for one of this story's jobs: o.draw(K) draws it; the rest is shared (events from the rules, traffic, wet ground)
function nightLook(L,w,H,B,grp,opt,o){var K=new NightKit(L,w,H,B,grp,opt);o.draw(K);K.build();
  return{enter:function(api){API=api;dimRain(api);if(K.skyU)K.skyU.tN.value=api.U.tN.value;K.trafT=3+Math.random()*5;if(o.enter)o.enter(K,api)},
    update:function(dt,t,api){if(api.world!==w)return;K.update(dt,t,api);wetten(K,dt);
      K.trafT-=dt;if(K.trafT<=0){K.trafT=7+Math.random()*16;var tv=o.traffic?o.traffic(K,api):0.6;if(tv>0)api.sfx('night_car',tv*(0.6+Math.random()*0.5))}
      var ev=w.nt.ev;if(ev.length){var e=ev.splice(0,ev.length);for(var k=0;k<e.length;k++)if(o.ev)o.ev(K,e[k],api)}
      if(o.update)o.update(K,dt,t,api)}}}
// a long noise that swells and fades (the game's own noise is short): trains, roaring water, passing cars
var NBUF=null;
function longNoise(A,dur,type,f0,f1,vol,q,att,delay){var AC=A.AC;if(!AC||!A.out)return;if(!NBUF){NBUF=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);var d=NBUF.getChannelData(0),b=0;for(var i=0;i<d.length;i++){var r=Math.random()*2-1;b=(b+0.03*r)/1.03;d[i]=r*0.45+b*3.2}}
  var s=AC.createBufferSource();s.buffer=NBUF;s.loop=true;var fl=AC.createBiquadFilter();fl.type=type;fl.Q.value=q||0.8;var t=AC.currentTime+(delay||0);fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  var g=AC.createGain(),at=att||0.3;g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+at);g.gain.setValueAtTime(vol,t+Math.max(at,dur*0.55));g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(fl);fl.connect(g);g.connect(A.out);s.start(t,Math.random());s.stop(t+dur+0.1)}

// ---------------------------------------------------------------- shared pieces of the city
var SODIUM=0xffa24c,SODIUM2=0xffb35c;
// a lit sign on a plane (MeshBasic: it shines), w x h metres, facing ry
function litSign(K,tex,x,y,z,w,h,ry,dim){var T3=root.THREE,m=new T3.Mesh(new T3.PlaneGeometry(w,h),K.basic({map:tex,fog:true,color:dim||0xffffff}));m.position.set(x,y,z);m.rotation.y=ry||0;K.grp.add(m);return m}
// a painted sign (lit by whatever light falls on it)
function paintSign(K,tex,x,y,z,w,h,ry){var T3=root.THREE,m=new T3.Mesh(new T3.PlaneGeometry(w,h),K.lambert({map:tex}));m.position.set(x,y,z);m.rotation.y=ry||0;K.grp.add(m);return m}
// a roller shutter: ribs on a grey sheet, the face at z (facing +z if s=1, -z if s=-1)
function shutter(K,x0,x1,y0,y1,z,s,col){var B=K.B,sh=K.H.shade,c=col||0x4a4e52,n=Math.max(6,Math.round((y1-y0-0.34)/0.105)),h=(y1-y0-0.34)/n;function b(xa,ya,xb,yb,d0,d1,cc,cut){B.plain.box(xa,ya,Math.min(z+s*d0,z+s*d1),xb,yb,Math.max(z+s*d0,z+s*d1),cc,LAY.paint,cut)}
  function P(x,y,d){return[x,y,z+s*d]}
  for(var k=0;k<n;k++){var y=y0+0.09+k*h,m=y+h*0.62,cc=sh(c,1.06+0.10*((k*7)%5)/5);B.plain.face(P(x0,y,0.052),P(x1,y,0.052),P(x1,m,0.058),P(x0,m,0.058),0,0.1,s,cc,LAY.paint);B.plain.face(P(x0,m,0.058),P(x1,m,0.058),P(x1,y+h,0.03),P(x0,y+h,0.03),0,0.8,s,sh(cc,0.72),LAY.paint)}
  b(x0,y0,x1,y0+0.09,0,0.075,sh(c,0.7));b(x0-0.07,y0,x0+0.02,y1-0.2,-0.02,0.1,sh(c,0.62));b(x1-0.02,y0,x1+0.07,y1-0.2,-0.02,0.1,sh(c,0.62));b(x0-0.09,y1-0.26,x1+0.09,y1,-0.02,0.24,sh(c,0.82));
  b((x0+x1)/2-0.09,y0+0.1,(x0+x1)/2+0.09,y0+0.16,0.05,0.10,sh(c,0.5))}
// a row of town houses with shops underneath, fronts on the line z=zf, facing -z (s=-1) or +z (s=1); gy(x) the pavement
// an office's desks and screens, dark against its lit window (z is the glass's front, on a wall that looks toward +z when
// s is 1, -z when s is -1); homes, shops and the launderette are drawn by the glass itself (EWSurf.pane)
function zz(z,s,a,b){return[Math.min(z+s*a,z+s*b),Math.max(z+s*a,z+s*b)]}
function dressOffice(K,x0,y0,x1,y1,z,s,col,r){var G=K.glow,B=K.B,sh=K.H.shade,c=zz(z,s,0.004,0.012),f=zz(z,s,0.012,0.04),ph=y0+(y1-y0)*0.26;
  G.box(x0,y0,c[0],x1,ph,c[1],sh(col,0.36));
  for(var x=x0+0.2;x<x1-0.3;x+=0.45+r()*0.4)if(r()<0.65)G.box(x,ph,c[0],x+0.24,ph+0.17,c[1],sh(col,0.22));
  for(var m=1;m<3;m++){var mx=x0+(x1-x0)*m/3;B.plain.box(mx-0.03,y0,f[0],mx+0.03,y1,f[1],0x22262c)}}
// a pane of glass (lit 0 dark, up to 1 warm, 1 and over cold), seen from the side that looks toward s
function pane(K,x0,y0,x1,y1,z,s,lit,kind){K.pn=(K.pn||0)+1;K.B.win.glass(s>0?x0:x1,y0,z,s,0,x1-x0,y1-y0,(K.pn*0.137+x0*0.013)%1,lit||0,kind||0)}
// the shared surface material for things that move about (no flood line on them)
var SKM=null;function skinM(K){return SKM||(SKM=root.EWSurf.skin({site:false,clip:K.clip?K.clip[0]:null}))}
function litOf(c,v){return v+((c&255)>=0xf0?1:0)}
// a row of town houses with shops underneath. Houses near the map have real openings, sash windows and shop fronts
// (things.js); those further down the street have plain ones
function terrace(K,xa,xb,zf,s,gy,seed,shops){var B=K.B,H=K.H,TH=H.parts,G=K.glow,sh=H.shade,r=H.rnd(seed),cols=[0x5e4a3c,0x6e4c38,0x54504c,0x745640,0x5c4a40,0x684c40],fr=[0x2f4a3a,0x5a2a26,0x2c3e56,0x4a3f34,0x3c3a4a],k=0,W=K.w.def.w;
  for(var x0=xa;x0<xb-0.1;x0+=6,k++){var x1=x0+6,xc=x0+3,g=gy(xc),top=g+8.3+(k%3)*0.5,col=cols[k%cols.length],zb=zf-s*10,near=x0>-11&&x0<W+5,sp=shops&&shops[x0],kind=sp?0:r()<0.55?1:2,wins=[],holes=[],f,i,D=0.47;
    var F=TH.Face(B,zf,s);F.s=s;F.at=function(d){return zf+s*d};F.signs=[];F.lit=sp?litOf(sp.win,0.85):0;F.kind=!sp?[0.5,0.66,0.62,0.42][k%4]:/LAUNDERETTE/.test(sp.text)?0.33:/CAFE|FOOD/.test(sp.text)?0.54:0.5;
    for(f=0;f<2;f++)for(i=0;i<2;i++)wins.push([x0+0.95+i*2.85,g+4.0+f*2.25,1.25,1.5]);
    if(near){wins.forEach(function(q){holes.push([q[0],q[1],q[0]+q[2],q[1]+q[3]])});holes.push(kind===1?[x0+0.4,g-0.02,x1-0.4,g+2.72]:[x0+0.27,g-0.02,x1-0.27,g+2.9])}
    F.wall(B.brick,x0,g-0.6,x1,top,holes,D,col,LAY.brick);B.brick.box(x0,g-0.6,Math.min(zb,zf-s*D),x1,top,Math.max(zb,zf-s*D),col,LAY.brick,0);
    [x0,x1].forEach(function(x,j){B.brick.face([x,g-0.6,zf-s*D],[x,g-0.6,zf],[x,top,zf],[x,top,zf-s*D],j?1:-1,0,0,col,LAY.brick)});
    F.box(x0-0.02,top-0.42,x1+0.02,top-0.2,-0.02,0.12,B.plain,0x7a7266,LAY.stone);F.box(x0-0.02,top-0.2,x1+0.02,top-0.12,-0.02,0.19,B.plain,0x6c655a,LAY.stone);
    B.roof.pitch(x0,Math.min(zf,zb)+0.05,x1,Math.max(zf,zb)-0.05,top,2.2,0x3c4148,null,null,'x',{far:!near});
    var ch=x0+0.6+r()*4.2,cz=zf-s*2.6;B.brick.box(ch,top,cz-0.4,ch+0.8,top+2.5,cz+0.4,sh(col,0.85));B.brick.box(ch-0.05,top+2.5,cz-0.45,ch+0.85,top+2.66,cz+0.45,sh(col,0.8));for(i=0;i<3;i++)B.plain.cyl(ch+0.16+i*0.24,top+2.66,cz,0.085,0.34,0x7a4a34,!near,LAY.render);
    wins.forEach(function(q){var c=WINC[(r()*WINC.length)|0],v=0.35+r()*0.5,l=r()<0.40?litOf(c,v):0;
      if(near){TH.sash(F,B,q[0],q[1],q[2],q[3],r(),{lit:l,col:0xb9b2a2,sill:0x7a7266});TH.lintel(F,B,q[0],q[1]+q[3],q[2],col,k%2?0:2)}
      else{r();F.box(q[0]-0.06,q[1]-0.12,q[0]+q[2]+0.06,q[1]+q[3]+0.06,-0.02,0.02,B.plain,0x8a8478,null,0);F.pane(B.win,q[0],q[1],q[2],q[3],0.03,(k*0.17+q[0]*0.05+q[1]*0.03)%1<0?0.4:(k*0.17+Math.abs(q[0])*0.05)%1,l,0);F.box(q[0],q[1]+q[3]*0.52,q[0]+q[2],q[1]+q[3]*0.52+0.05,0.02,0.05,B.plain,0x8a8478,null,0)}});
    if(kind!==1){if(near){TH.shopFront(F,B,x0+0.2,x1-0.2,g,k*2+(k%2),sp?sp.fascia:fr[k%5],sp?sh(sp.fascia,0.6):sh(fr[k%5],0.6),null)}
      else{F.box(x0+0.2,g,x1-0.2,g+3.1,-0.02,0.05,B.plain,sp?sp.fascia:sh(fr[k%5],0.7),null,0);F.pane(B.win,x0+0.5,g+0.5,5,2.0,0.07,(k*0.23)%1,F.lit,F.kind)}
      if(sp&&sp.text)litSign(K,wideSign(sp.text,512,80,sp.bg,sp.fg),xc,g+2.68,zf+s*(near?0.075:0.08),4.9,0.5,s>0?0:Math.PI)}
    else shutter(K,x0+0.45,x1-0.45,g,g+2.72,zf-s*(near?0.2:0),s,k%3?0x4a4e52:0x3c4650);
    if(near){var px=x0+0.12;B.plain.pipe([[px,top-0.45,F.at(0.09)],[px,g+0.2,F.at(0.09)],[px,g+0.06,F.at(0.24)]],0.05,0x24282c,LAY.metal);for(i=0;i<4;i++)F.box(px-0.08,g+0.9+i*2.0,px+0.08,g+0.96+i*2.0,0,0.15,B.plain,0x24282c,LAY.metal)}}}
// a train of four cars: a body and its lit windows, built once along +x (its front at x=0), moved by the look
function trainGroup(K,ydeck){var T3=root.THREE,H=K.H,Bb=new H.Batch(),Bg=new H.Batch(),cars=4,L=19.5,gap=0.9,W=2.8,y0=ydeck+0.35,h=3.4;
  for(var c=0;c<cars;c++){var x0=-c*(L+gap)-L,x1=x0+L,sec=[[-W/2+0.06,0],[-W/2,0.25],[-W/2,2.35],[-W/2+0.16,3.0],[-W/2+0.6,3.36],[0,3.46],[W/2-0.6,3.36],[W/2-0.16,3.0],[W/2,2.35],[W/2,0.25],[W/2-0.06,0]];
    for(var q=0;q<sec.length-1;q++){var a=sec[q],e=sec[q+1],nz=-(e[1]-a[1]),ny=e[0]-a[0],nl=Math.hypot(nz,ny)||1;if(q>0&&q<9){nz=(a[0]+e[0])/W*1.2;ny=q<3||q>6?0.25:1}Bb.face([x0,y0+a[1],a[0]],[x1,y0+a[1],a[0]],[x1,y0+e[1],e[0]],[x0,y0+e[1],e[0]],0,ny/nl,nz/nl,q<2||q>7?0x3d4654:0x59626e,LAY.metal)}
    [x0,x1].forEach(function(x,j){for(var q=0;q<sec.length-2;q++){var a=sec[0],b=sec[q+1],e=sec[q+2],m=j?1:-1;Bb.quad([x,y0+a[1],a[0]],[x,y0+(m>0?e:b)[1],(m>0?e:b)[0]],[x,y0+(m>0?b:e)[1],(m>0?b:e)[0]],[x,y0+a[1],a[0]],0x343b46,LAY.metal)}});
    Bb.box(x0+0.02,y0+0.5,-W/2-0.012,x1-0.02,y0+0.7,W/2+0.012,0xb8452a,LAY.paint,0);Bb.box(x0+0.4,y0-0.35,-W/2+0.3,x1-0.4,y0,W/2-0.3,0x1c1e22,LAY.metal);
    [3,L-3].forEach(function(u){[-1.1,1.1].forEach(function(t){Bb.put(H.UNIT.cyl,x0+u+t,y0-0.22,0,0x24272b,LAY.metal,Math.PI/2,0,0,[0.42,W-0.5,0.42])})});
    for(var k=0;k<8;k++){var wx=x0+1.5+k*2.15,dr=k%3===1;[1,-1].forEach(function(t){var z0=t>0?W/2+0.004:-W/2-0.022,z1=z0+0.018;if(dr){Bb.box(wx-0.08,y0+0.12,z0-0.004,wx+1.53,y0+2.42,z1-0.006,0x8a3a26,LAY.metal,0);Bg.box(wx+0.06,y0+1.05,z0,wx+0.66,y0+2.2,z1,0xd9e6f0);Bg.box(wx+0.79,y0+1.05,z0,wx+1.39,y0+2.2,z1,0xd9e6f0)}
      else{Bb.box(wx-0.05,y0+1.2,z0-0.004,wx+1.5,y0+2.3,z1-0.006,0x22272e,LAY.metal,0);Bg.box(wx,y0+1.25,z0,wx+1.45,y0+2.25,z1,0xd9e6f0)}})}}
  Bg.box(-0.05,y0+0.75,-0.9,0.01,y0+1.0,-0.5,0xfff6dc);Bg.box(-0.05,y0+0.75,0.5,0.01,y0+1.0,0.9,0xfff6dc);Bg.box(-0.05,y0+2.6,-0.6,0.01,y0+2.95,0.6,0xffa030);
  var xt=-cars*(L+gap)+gap;Bg.box(xt-0.01,y0+0.75,-0.9,xt+0.05,y0+0.95,-0.6,0xff2a1a);Bg.box(xt-0.01,y0+0.75,0.6,xt+0.05,y0+0.95,0.9,0xff2a1a);
  var g=new T3.Group(),mb=Bb.mesh(skinM(K)),mg=Bg.mesh(K.basic({vertexColors:true,fog:true}));mb.castShadow=mb.receiveShadow=mg.castShadow=mg.receiveShadow=false;g.add(mb);g.add(mg);g.visible=false;K.grp.add(g);
  return{g:g,len:cars*(L+gap)}}

// ---------------------------------------------------------------- 1. Arches Road
function archR(x){return x<0?0.30-0.013*x:x>24?0.45+0.018*(x-24):x<11.5?0.30*(11.5-x)/11.5:0.45*(x-11.5)/12.5}
function archOut(x,z){if(z<4.5||z>15.5)return null;var r=archR(x);return z<7||z>13?r+0.15:r}
function archGeo(span,top,depth){var T3=root.THREE,R=span/2,s=new T3.Shape();s.moveTo(0,0);s.lineTo(0,top);s.lineTo(span,top);s.lineTo(span,0);s.absarc(R,0,R,0,Math.PI,false);
  var g=new T3.ExtrudeGeometry(s,{depth:depth,bevelEnabled:false,curveSegments:20});if(g.index)g=g.toNonIndexed();g.computeVertexNormals();return g}
// the railway viaduct along the north side (its face on z=zf): brick piers and arches, the deck, a parapet, downpipes
function viaduct(K,zf){var B=K.B,H=K.H,G=K.glow,sh=H.shade,col=0x4a2e26,stone=0x6e6256,ys=3.3,deck=6.85,par=7.4,span=5.95,R=span/2,ag=archGeo(span,deck-ys,0.62),k;
  B.brick.box(-48,-0.6,-8,72,deck,zf-0.62,sh(col,0.9),LAY.brick,0);B.brick.box(-48,deck,zf-0.45,72,par,zf,col,LAY.brick,0);
  for(k=-48;k<72;k+=1.5){B.plain.box(k+0.004,par,zf-0.5,k+1.496,par+0.12,zf+0.06,sh(stone,0.94+0.12*((k*7+90)%5)/5),LAY.stone,0.012);B.plain.box(k+0.004,6.05,zf-0.02,k+1.496,6.25,zf+0.13,sh(stone,0.94+0.12*((k*5+90)%7)/7),LAY.stone,0.012);B.plain.box(k+0.42,5.86,zf-0.02,k+1.08,6.05,zf+0.075,sh(stone,0.9),LAY.stone,0)}
  for(k=-7;k<=9;k++){var px=4.75+k*7.25,gy=archR(px)+0.15,near=k>=-2&&k<=4;
    B.brick.box(px-0.65,gy-0.6,zf-0.62,px+0.65,deck,zf+0.05,sh(col,1.05),LAY.brick);B.plain.box(px-0.72,ys-0.2,zf-0.62,px+0.72,ys,zf+0.11,stone,LAY.stone);B.plain.box(px-0.69,ys-0.3,zf-0.62,px+0.69,ys-0.2,zf+0.08,sh(stone,0.9),LAY.stone);B.plain.box(px-0.71,gy-0.6,zf-0.62,px+0.71,gy+0.42,zf+0.1,sh(stone,0.8),LAY.stone);
    if(k>8)continue;var xa=px+0.65,xb=xa+span,xm=xa+R,g2=archR(xm)+0.15,zb=zf-0.6;
    _M.makeTranslation(xa,ys,zf-0.62);B.brick.geo(ag,_M,col);
    // the ring of bricks stood on end round the arch
    if(near){for(var q=0;q<74;q++){var an=(q+0.5)/74*Math.PI,rr=R+0.17;obox(B.brick,H,xm+Math.cos(an)*rr,ys+Math.sin(an)*rr,zf-0.02,0.34,0.112,0.11,0,0,an,sh(col,0.92+0.36*((q*37)%11)/11),LAY.stone)}}
    B.brick.box(xa,g2-0.6,zf-0.7,xb,ys+R,zb,sh(col,0.72),LAY.brick,0);   // what fills the arch at the back
    if(near)for(var t=0;t<5;t++){var ta=xa+t*span/5,tb=ta+span/5,ty=archR(ta+span/10)+0.318;B.plain.box(ta+0.004,ty-0.4,zb,tb-0.004,ty,zf+0.035,sh(stone,0.96+0.1*((t*3+k+9)%4)/4),LAY.stone,0.012)}   // stone sills: the ground under the arches stands 15 cm higher
    if(k===1){   // a bike workshop, still lit
      B.plain.box(xa+0.42,g2,zb,xb-1.82,g2+0.32,zb+0.07,0x26302c,LAY.paint);pane(K,xa+0.5,g2+0.3,xb-1.9,g2+2.9,zb+0.02,1,0.9,0.62);pane(K,xb-1.5,g2+0.95,xb-0.7,g2+2.2,zb+0.045,1,0.8,0.62);
      B.plain.box(xb-1.6,g2,zb,xb-0.6,g2+2.3,zb+0.04,0x3a5a4c,LAY.paint);B.plain.box(xb-1.68,g2,zb,xb-1.6,g2+2.38,zb+0.08,0x26282c);B.plain.box(xb-0.6,g2,zb,xb-0.52,g2+2.38,zb+0.08,0x26282c);B.plain.box(xb-1.68,g2+2.3,zb,xb-0.52,g2+2.38,zb+0.08,0x26282c);B.plain.box(xb-1.5,g2+0.2,zb+0.03,xb-0.7,g2+0.8,zb+0.055,0x30493e);B.plain.box(xb-1.55,g2+1.0,zb+0.04,xb-1.51,g2+1.25,zb+0.1,0xb8a05a,LAY.metal);
      for(var m=0;m<=6;m++){var mx=xa+0.5+m*(span-2.4)/6;B.plain.box(mx-0.022,g2+0.3,zb,mx+0.022,g2+2.9,zb+0.055,0x26282c,LAY.metal,0)}
      [0.3,1.15,2.0,2.86].forEach(function(y){B.plain.box(xa+0.46,g2+y,zb,xb-1.86,g2+y+0.05,zb+0.06,0x26282c,LAY.metal,0)});
      bike(K,xa+1.35,archR(xa+1.35)+0.32,zb+0.36,0.06,0xc8452f);bike(K,xa+2.75,archR(xa+2.75)+0.32,zb+0.30,-0.05,0x3a78a8);
      litSign(K,wideSign('ARCH 10  BIKE REPAIRS',512,80,'#1b1d22','#ffcf8a'),xm-0.6,g2+3.35,zf-0.5,3.6,0.56,0);B.plain.box(xm-2.44,g2+3.05,zb,xm+1.24,g2+3.65,zf-0.51,0x15171b)}
    else if(k%2===0)shutter(K,xa+0.35,xb-0.35,g2,g2+3.1,zb,1,k%4?0x4a5055:0x5a4c40);
    else{B.plain.box(xa+2.4,g2,zb,xa+3.4,g2+2.2,zb+0.05,0x35404a,LAY.metal);B.plain.box(xa+2.3,g2,zb,xa+2.4,g2+2.3,zb+0.09,0x22262b);B.plain.box(xa+3.4,g2,zb,xa+3.5,g2+2.3,zb+0.09,0x22262b);B.plain.box(xa+2.3,g2+2.2,zb,xa+3.5,g2+2.32,zb+0.09,0x22262b);B.plain.box(xa+3.2,g2+1.0,zb+0.04,xa+3.3,g2+1.12,zb+0.11,0x8a8c8e,LAY.metal);
      [xa+0.8,xb-1.9].forEach(function(wx){pane(K,wx,g2+1.2,wx+1.1,g2+2.2,zb+0.015,1,0,1);[0,0.52,1.04].forEach(function(u){B.plain.box(wx+u,g2+1.2,zb,wx+u+0.06,g2+2.2,zb+0.05,0x2a2e33,LAY.metal,0)});[-0.05,0.48,0.99].forEach(function(u){B.plain.box(wx-0.03,g2+1.2+u,zb,wx+1.13,g2+1.25+u,zb+0.055,0x2a2e33,LAY.metal,0)});for(var b=1;b<8;b++)B.plain.rod(wx+b*0.137,g2+1.16,zb+0.09,wx+b*0.137,g2+2.24,zb+0.09,0.011,0x1b1e22,LAY.metal);B.plain.box(wx-0.08,g2+1.06,zb,wx+1.18,g2+1.15,zb+0.12,stone,LAY.stone)})}}
  [4.75,19.25].forEach(function(px){var gy=archR(px)+0.15;B.plain.taper(px-0.17,6.0,zf+0.14,px+0.17,6.34,zf+0.42,1,0x2a2d30,LAY.metal);B.plain.pipe([[px,6.05,zf+0.24],[px,5.75,zf+0.19],[px,gy+0.5,zf+0.19],[px,gy+0.3,zf+0.24],[px,gy+0.19,zf+0.44]],0.062,0x2a2d30,LAY.metal);[1.3,2.7,4.1,5.5].forEach(function(y){B.plain.cyl(px,gy+y-0.04,zf+0.19,0.082,0.09,0x25282b,false,LAY.metal);B.plain.box(px-0.13,gy+y-0.02,zf+0.05,px+0.13,gy+y+0.03,zf+0.13,0x25282b,LAY.metal)})})}
// a bicycle leaning on a wall behind it, standing on height y, its middle at (x, z)
function bike(K,x,y,z,lean,col){var T3=root.THREE,b=new K.H.Batch(LAY.paint),r=0.33,dk=0x17191c,g=new T3.TorusGeometry(r,0.018,6,K.H.K.hi?28:14),k,m,p=b.p,n=b.n;
  [-0.52,0.52].forEach(function(u){b.put(g,u,r,0,dk);b.rod(u,r,-0.04,u,r,0.04,0.022,0x8a8f94,LAY.metal);for(k=0;k<9;k++){m=k/9*6.283;b.rod(u,r,0,u+Math.cos(m)*(r-0.02),r+Math.sin(m)*(r-0.02),0,0.0028,0x8a8f94,LAY.metal)}});
  [[-0.52,r,-0.12,0.3],[-0.12,0.3,-0.24,0.80],[-0.52,r,-0.22,0.74],[-0.12,0.3,0.33,0.72],[-0.22,0.74,0.32,0.80],[0.30,0.88,0.40,0.62],[0.40,0.62,0.52,r],[-0.24,0.80,-0.26,0.90]].forEach(function(q){b.rod(q[0],q[1],0,q[2],q[3],0,0.0155,col,LAY.paint,true)});
  b.box(-0.39,0.90,-0.06,-0.13,0.945,0.06,dk);b.pipe([[0.36,0.92,-0.27],[0.29,0.95,-0.2],[0.30,0.94,0],[0.29,0.95,0.2],[0.36,0.92,0.27]],0.013,0x2a2d31,LAY.metal);b.turn([[0,-0.01],[0.09,-0.01],[0.09,0.01],[0,0.01]],-0.12,0.3,0.03,0x8a8f94,LAY.metal,16,Math.PI/2);b.rod(-0.12,0.3,0.05,-0.04,0.16,0.05,0.01,0x8a8f94,LAY.metal);b.box(-0.09,0.145,0.05,0.01,0.165,0.13,dk);
  var a=-0.2,ca=Math.cos(a),sa=Math.sin(a),cy=Math.cos(lean),sy=Math.sin(lean),o=K.B.plain,at=o.l.length;b.i.forEach(function(q){o.i.push(at+q)});for(k=0;k<p.length;k+=3){var X=p[k],Y=p[k+1]*ca-p[k+2]*sa,Z=p[k+1]*sa+p[k+2]*ca,A=n[k],Q=n[k+1]*ca-n[k+2]*sa,C=n[k+1]*sa+n[k+2]*ca;o.p.push(x+X*cy+Z*sy,y+Y,z-X*sy+Z*cy);o.n.push(A*cy+C*sy,Q,-A*sy+C*cy)}
  o.c.push.apply(o.c,b.c);o.u.push.apply(o.u,b.u);o.l.push.apply(o.l,b.l)}
function lookArches(L,w,H,B,grp,opt){var tr=null,trainT=10,trainX=0,trainDir=1,spT=0;
  return nightLook(L,w,H,B,grp,opt,{
  draw:function(K){var G=K.glow,sh=H.shade,ys=[],k;
    K.sky();viaduct(K,4.5);
    terrace(K,-42,66,15.5,-1,function(x){return archR(x)+0.15},41,{0:{win:0xd6e8ff,fascia:0x2a4a6a,text:'LAUNDERETTE',bg:'#24507a',fg:'#ffffff'},12:{win:0xffd9a0,fascia:0x7a2a22,text:'HOT FOOD',bg:'#8a2a20',fg:'#ffe6a0'}});
    // the street beyond both ends of the map: road, pavements and kerbs, climbing away as it does on the map
    [[-46,0],[24,70]].forEach(function(s){var a=s[0],b=s[1],ra=archR(a),rb=archR(b);
      slabX(B.plain,H,a,ra,b,rb,7,13,0.6,0x26272a,LAY.road);slabX(B.plain,H,a,ra+0.15,b,rb+0.15,4.5,7,0.6,0x45433f,LAY.stone);slabX(B.plain,H,a,ra+0.15,b,rb+0.15,13,15.5,0.6,0x45433f,LAY.stone);
      slabX(B.plain,H,a,ra+0.16,b,rb+0.16,6.9,7.04,0.32,0x77736a,LAY.stone);slabX(B.plain,H,a,ra+0.16,b,rb+0.16,12.96,13.1,0.32,0x77736a,LAY.stone);
      slabX(B.plain,H,a,ra+0.004,b,rb+0.004,7.3,7.36,0.02,0xc9a634);slabX(B.plain,H,a,ra+0.004,b,rb+0.004,12.64,12.7,0.02,0xc9a634)});
    // kerbs, the yellow lines and the centre line on the map (the street falls to x=11.5 from both ends)
    [[0,11.5],[11.5,24]].forEach(function(s){var a=s[0],b=s[1],ra=archR(a),rb=archR(b);
      slabX(B.plain,H,a,ra+0.155,b,rb+0.155,6.9,7.03,0.34,0x77736a,LAY.stone);slabX(B.plain,H,a,ra+0.155,b,rb+0.155,12.97,13.1,0.34,0x77736a,LAY.stone);
      slabX(B.plain,H,a,ra+0.004,b,rb+0.004,7.3,7.36,0.02,0xc9a634);slabX(B.plain,H,a,ra+0.004,b,rb+0.004,12.64,12.7,0.02,0xc9a634)});
    [0.6,3.8,16.9,20.1].forEach(function(x){slabX(B.plain,H,x,archR(x)+0.054,x+1.7,archR(x+1.7)+0.054,9.94,10.06,0.02,0xbdbab0)});
    // a bin and a bollard (their blocks are solid on the map)
    var bg=archR(14.85)+0.15;B.plain.taper(14.57,bg+0.06,13.57,15.13,bg+0.82,14.13,1.06,0x24382f,LAY.metal);B.plain.box(14.6,bg,13.6,15.1,bg+0.06,14.1,0x15191a);[14.66,14.85,15.04].forEach(function(x){B.plain.box(x-0.02,bg+0.1,13.55,x+0.02,bg+0.78,14.15,0x1b2b24,LAY.metal)});
    B.plain.box(14.53,bg+0.82,13.53,14.6,bg+1.1,14.17,0x24382f,LAY.metal);B.plain.box(15.1,bg+0.82,13.53,15.17,bg+1.1,14.17,0x24382f,LAY.metal);B.plain.taper(14.5,bg+1.1,13.5,15.2,bg+1.2,14.2,0.8,0xb08a3a,LAY.metal,0.02);B.plain.blob(14.85,bg+0.86,13.85,0.24,0.1,0.24,0x4a4a48,1,LAY.cloth);
    B.plain.turn([[0.17,-0.02],[0.17,0.06],[0.135,0.09],[0.13,0.62],[0.15,0.65],[0.15,0.69],[0.13,0.72],[0.13,0.84],[0.10,0.93],[0,0.96]],7.45,archR(7.45)+0.15,5.25,0x24272b,LAY.metal,20);B.plain.turn([[0.134,0.73],[0.136,0.74],[0.136,0.82],[0.134,0.83]],7.45,archR(7.45)+0.15,5.25,0xc9a23a,null,20);
    // the city beyond, taller than the viaduct and the terrace
    K.city([[-40,-34,-18,-20,24,'s'],[-14,-30,2,-18,16,'s'],[6,-44,26,-26,34,'s'],[30,-36,48,-22,20,'s'],[52,-40,70,-24,28,'s'],
      [-40,30,-20,44,22,'n'],[-14,28,4,40,30,'n'],[10,30,26,46,18,'n'],[30,28,48,42,26,'n'],[52,30,68,44,20,'n']],11);
    // street lamps on posts by the shops (their posts are solid on the map), and more along the street beyond it
    [[4.25,12.45,6.2],[11.75,10.6,6.4],[19.25,12.45,6.2]].forEach(function(p,i){ys[i]=K.post(p[0],13.75,p[0],p[1],p[2],0xffc77a)});
    K.lamp({x:4.25,y:ys[0],z:12.45,col:SODIUM,r:4.4,halo:1.1,cone:1,rain:1,streak:1,outY:archOut});
    var hero=K.lamp({x:11.75,y:ys[1],z:10.6,col:SODIUM,r:5.0,pa:0.34,halo:1.35,cone:1,rain:1,streak:1,sa:0.65,outY:archOut});K.realLight(hero,1.25,13);
    K.lamp({x:19.25,y:ys[2],z:12.45,col:SODIUM,r:4.4,halo:1.1,cone:1,rain:1,streak:1,outY:archOut});
    [-10.25,-24.75,33.75,48.25].forEach(function(x,i){var gy=archR(x)+0.15,y=K.post(x,13.75,x,12.45,6.2,0xffc77a,gy);K.lamp({x:x,y:y,z:12.45,col:SODIUM,r:4.4,halo:1.1,cone:i===0||i===2,rain:i===0||i===2,streak:1,outY:archOut,gy:gy})});
    [-3.5,27.5].forEach(function(x){var gy=archR(x)+0.15,y=K.post(x,5.2,x,6.5,6.0,0xffc77a,gy);K.lamp({x:x,y:y,z:6.5,col:SODIUM,r:4.2,halo:1.0,streak:1,outY:archOut,gy:gy})});
    // a lamp on the pier between the arches, the lit workshop and the two lit shops
    B.plain.box(11.82,2.62,4.55,12.18,2.95,4.82,0x23262a);G.box(11.86,2.58,4.6,12.14,2.62,4.8,0xffd08a);
    K.lamp({x:12,y:2.7,z:4.72,col:0xffb870,r:2.6,a:0.85,halo:0.6,rain:1,streak:1,sa:0.35,outY:archOut});
    K.lamp({x:15.0,y:1.4,z:4.5,col:0xffc070,r:3.0,rz:1.9,pa:0.3,streak:1,sa:0.25,outY:archOut});
    K.lamp({x:2.4,y:1.3,z:15.5,col:0xd6e8ff,r:2.9,rz:1.9,pa:0.3,streak:1,sa:0.25,outY:archOut});
    K.lamp({x:14.4,y:1.3,z:15.5,col:0xffd9a0,r:2.9,rz:1.9,pa:0.32,streak:1,sa:0.25,outY:archOut});
    K.steam(16.6,14.6,0x7a6a58);
    K.manhole(gOf(w,'mh'));
    tr=trainGroup(K,6.85);tr.g.position.z=1.6},
  enter:function(K,api){api.setEnv('night_city')},
  traffic:function(){return 0.75},
  update:function(K,dt,t,api){var N=w.nt;
    // rain off the deck pouring out of the two downpipes
    if(N.run>0.02){spT+=dt*N.run*14;var m=0;while(spT>=1&&m++<4){spT--;[4.75,19.25].forEach(function(px){var gy=archR(px)+0.15;K.spray(px+(Math.random()-0.5)*0.06,gy+0.2,4.98,(Math.random()-0.5)*0.3,-0.2-Math.random()*0.4,0.9+Math.random()*0.8,0.55)})}}
    // a train over the arches now and then
    trainT-=dt;if(trainT<=0&&!tr.g.visible){tr.g.visible=true;trainDir=Math.random()<0.5?1:-1;trainX=trainDir>0?-60:84;tr.g.rotation.y=trainDir>0?0:Math.PI;api.sfx('night_train',1)}
    if(tr.g.visible){trainX+=trainDir*15*dt;tr.g.position.x=trainX;if((trainDir>0&&trainX-tr.len>90)||(trainDir<0&&trainX+tr.len<-66)){tr.g.visible=false;trainT=45+Math.random()*30}}}})}

// ---------------------------------------------------------------- 2. Level Minus One
function carOut(x,z){if(z<-2.6||z>6)return null;if(z<0)return 0.27;var xc=clamp(x,0,20);if(z<3)return 0.14-0.006*xc-0.0275*z+0.03*Math.max(0,xc-13.5);return 0.24-0.006*xc}
function lookCarpark(L,w,H,B,grp,opt){var fb=w.fixtureById('fb'),lever=null,ledFb=0,ledRs=0,flick=null,inside=0,envO={},gushO=0,ringT=0;
  return nightLook(L,w,H,B,grp,opt,{
  draw:function(K){var G=K.glow,sh=H.shade,k,z;
    K.sky();
    // the street beyond the map, the far pavement, and the shops across the road
    B.plain.box(-40,-0.5,0,0,0.13,3,0x26272a,LAY.road,0);B.plain.box(20,-0.5,0,60,0.2,3,0x26272a,LAY.road,0);B.plain.box(-40,-0.5,3,0,0.24,6,0x45433f,LAY.stone,0);B.plain.box(20,-0.5,3,60,0.12,6,0x45433f,LAY.stone,0);
    B.plain.box(-40,-0.5,-2.6,60,0.27,0,0x45433f,LAY.stone,0);B.plain.box(-40,-0.4,-0.12,60,0.29,0.02,0x77736a,LAY.stone,0);
    terrace(K,-40,60,-2.6,1,function(){return 0.27},29,{'-4':{win:0xffe0b0,fascia:0x2a5a3a,text:'CORNER SHOP',bg:'#245a36',fg:'#ffffff'},14:{win:0xd8f0ff,fascia:0x30343a,text:'ALL NIGHT PHARMACY',bg:'#1f6a4a',fg:'#eaffea'}});
    // the office block over the car park, set back where the ramp goes in
    var OB=0x2c3036;B.plain.box(-16,0.24,6.25,7,15,16,OB,LAY.render,0);B.plain.box(12.5,0.24,6.25,36,15,16,OB,LAY.render,0);B.plain.box(7,-0.1,10.5,12.5,15,16,OB,LAY.render,0);
    for(var f=0;f<4;f++){var y=1.0+f*3.5;[[-16,7,6.24,'n'],[12.5,36,6.24,'n'],[7,12.5,10.49,'n']].forEach(function(s,i){var lit=H.rnd(f*7+i*3+5);
        var ya=y+(f?0:0.6),yb=y+2.2,n=Math.round((s[1]-s[0]-0.6)/2.4),bw=(s[1]-s[0]-0.6)/n;B.plain.box(s[0]+0.2,ya-0.12,s[2]-0.09,s[1]-0.2,ya,s[2]+0.02,0x4c5056,LAY.render,0);
        for(var q=0;q<n;q++){var x=s[0]+0.3+q*bw,on=lit()<(f?0.2:0.1),oc=f?0xcfe0f0:0xf4e2c0;pane(K,x,ya,x+bw,yb,s[2]-0.02,-1,on?(f?1.75:0.7):0,1);if(on)dressOffice(K,x,ya,x+bw,yb,s[2]-0.02,-1,oc,lit);
          [0,0.5].forEach(function(u){B.plain.box(x+bw*u-(u?0.02:0.035),ya,s[2]-0.07,x+bw*u+(u?0.02:0.035),yb,s[2],0x5a6068,LAY.metal,0)})}
        [ya,yb-0.04,ya+(yb-ya)*0.66].forEach(function(v){B.plain.box(s[0]+0.26,v,s[2]-0.065,s[1]-0.26,v+0.045,s[2],0x5a6068,LAY.metal,0)})})}
    for(k=0;k<4;k++){pane(K,13.5+k*1.525,0.6,13.5+(k+1)*1.525,3.0,6.215,-1,0.55,1);B.plain.box(13.47+k*1.525,0.6,6.13,13.53+k*1.525,3.0,6.22,0x4c5258,LAY.metal,0)}B.plain.box(13.47,2.96,6.12,19.63,3.06,6.22,0x4c5258,LAY.metal,0);   // the lobby, lit
    B.plain.box(-16,0.24,5.5,7,1.15,6.25,0x5d5a55,LAY.render,0);B.plain.box(12.5,0.24,5.5,36,1.15,6.25,0x5d5a55,LAY.render,0);B.plain.box(-16,1.15,5.46,7.03,1.2,5.62,0x77736a,LAY.stone,0);B.plain.box(12.47,1.15,5.46,36,1.2,5.62,0x77736a,LAY.stone,0);   // a planter wall in front, with shrubs
    var shr=H.rnd(77);for(k=0;k<14;k++){var px=k<6?0.6+k*1.1:12.9+(k-6)*0.85;B.leaf.clump(px,1.36,5.9,0.52,0.34,0.32,H.K.hi?46:16,H.K.hi?0.26:0.4,[0x24331f,0x2b3a22,0x34472a,0x1f2d1b],1,shr)}
    litSign(K,wideSign('CAR PARK  ·  LEVEL -1',512,80,'#1d3f8a','#ffffff'),9.75,0.95,10.44,4.6,0.72,Math.PI);
    // inside: the slab overhead, beams, the walls painted, the bays, the pit, a height bar at the way in
    var CC=0x55534f;B.plain.box(0.5,-0.1,6,7,0.24,20,CC,LAY.render,0);B.plain.box(12.5,-0.1,6,19.5,0.24,20,CC,LAY.render,0);B.plain.box(7,-0.1,10.5,12.5,0.24,20,CC,LAY.render,0);
    [13.2,17.2].forEach(function(z){B.plain.box(0.5,-0.45,z-0.2,19.5,-0.1,z+0.2,sh(CC,0.9),LAY.render)});
    B.plain.box(0.5,-2.7,5.6,7,0.24,6.22,0x6a6862,LAY.render,0);B.plain.box(12.5,-2.7,5.6,19.5,0.24,6.22,0x6a6862,LAY.render,0);
    [[0.5,6.22,0.53,19.5],[19.47,6.22,19.5,19.5],[0.5,19.47,19.5,19.5]].forEach(function(s){var gy=-2.62;B.plain.box(s[0],gy,s[1],s[2],gy+1.25,s[3],0xc9c6bc,LAY.render,0);B.plain.box(s[0]-0.005,gy+1.25,s[1]-0.005,s[2]+0.005,gy+1.4,s[3]+0.005,0x2c6a4a,LAY.render,0)});
    paintSign(K,wideSign('LEVEL  -1',512,128,'#e8e4da','#2c6a4a'),9.75,-1.0,19.44,2.4,0.6,Math.PI);
    [[3.1,15.6,19.4],[5.85,15.6,19.4],[8.6,15.6,19.4],[12.4,15.6,19.4],[15.75,15.6,19.4],[3.4,6.3,10],[15.2,6.3,10]].forEach(function(l){var gy=w.groundAt(l[0],(l[1]+l[2])/2);B.plain.box(l[0]-0.05,gy+0.004,l[1],l[0]+0.05,gy+0.012,l[2],0xd8d6cc)});
    var pg=w.groundAt(10.75,10.25);[[9.9,10.4,11.6,10.5],[9.9,12.0,11.6,12.1],[9.9,10.4,10.0,12.1],[11.5,10.4,11.6,12.1]].forEach(function(s){B.plain.box(s[0],pg-0.02,s[1],s[2],pg+0.03,s[3],0xd2a228)});
    for(k=0;k<8;k++)B.plain.box(7.6+k*0.54,-0.5,10.36,7.6+k*0.54+0.54,-0.36,10.42,k%2?0x1c1d20:0xd8b22c);[7.62,11.9].forEach(function(x){B.plain.rod(x,-0.36,10.39,x,-0.1,10.39,0.012,0x8a8c8e)});
    // under the slab: a sprinkler pipe with its heads, a cable tray, and rubber stops at the end of each bay
    [6.9,13.7].forEach(function(z,i){B.plain.rod(0.6,-0.27,z,19.4,-0.27,z,0.045,0x7a2a22,LAY.metal);for(k=1;k<19;k+=1.5)B.plain.box(k-0.02,-0.33,z-0.06,k+0.02,-0.09,z+0.06,0x55595d,LAY.metal,0);for(k=2;k<19;k+=3.1){B.plain.rod(k,-0.27,z,k,-0.39,z,0.014,0x7a2a22,LAY.metal);B.plain.turn([[0,0],[0.03,0],[0.03,0.008],[0,0.012]],k,-0.40,z,0xb0a878,LAY.metal,10)}});
    B.plain.box(7.2,-0.36,11.2,7.55,-0.34,19.4,0x8a8f94,LAY.metal,0);[7.2,7.53].forEach(function(x){B.plain.box(x,-0.36,11.2,x+0.02,-0.28,19.4,0x8a8f94,LAY.metal,0)});[7.27,7.33,7.42].forEach(function(x,i){B.plain.rod(x,-0.315,11.2,x,-0.315,19.4,0.02+i*0.004,[0x1b1d20,0x2a2d31,0x6a3a20][i])});for(z=11.6;z<19.4;z+=1.4)[7.19,7.54].forEach(function(x){B.plain.rod(x,-0.36,z,x,-0.1,z,0.008,0x8a8f94,LAY.metal)});
    // the ramp: grooves across it
    for(z=3.3;z<10.4;z+=0.45){var gy2=w.groundAt(9.75,z);B.plain.box(7.55,gy2-0.01,z-0.03,11.95,gy2+0.006,z+0.03,0x3a3a38,LAY.render,0)}
    // the fuse box and its breaker
    var fy=w.groundAt(15.75,6.3);B.plain.box(15.45,fy+1.05,6.22,16.05,fy+1.8,6.42,0x7c8288,LAY.metal);B.plain.box(15.5,fy+1.1,6.41,16.0,fy+1.75,6.43,0x6c7278,LAY.metal);[15.62,15.88].forEach(function(x){B.plain.rod(x,fy+1.8,6.3,x,-0.1,6.3,0.02,0x8a8f94,LAY.metal)});B.plain.box(15.69,fy+1.22,6.43,15.81,fy+1.58,6.44,0x2a2d31);
    lever=new root.THREE.Mesh(new root.THREE.BoxGeometry(0.07,0.2,0.07),K.lambert({color:0x1c1d20}));lever.position.set(15.75,fy+1.4,6.47);K.grp.add(lever);
    ledFb=K.led(15.92,fy+1.66,6.44,0.04,0.04,0.02,0x5a0806);
    var sk=w.sockets.filter(function(s){return s.id==='rs'})[0];if(sk){var sy=w.groundAt(sk.x,sk.z)+sk.y;ledRs=K.led(sk.x+0.09,sy+0.09,sk.z+0.14,0.035,0.035,0.02,0x5a0806)}
    // light: tubes under the slab (one of them failing), a lamp on the ramp wall, the street lamps
    var tubes=[];[[2.5,8.3],[5.2,8.3],[14.6,8.3],[17.2,8.3],[2.5,12.4],[5.6,12.4],[9.2,12.6],[13.6,12.4],[17.0,12.4],[2.4,15.6],[6.0,15.6],[10.0,15.6],[14.0,15.6],[17.4,15.6],[4.6,18.6],[12,18.6]].forEach(function(p,i){
      var o=K.tube(p[0],-0.1,p[1],'x',0xe2eeff,{streak:i===4||i===9||i===10||i===14,sa:0.35});tubes.push(o);if(i===10)flick=o});
    K.tubes(tubes);
    B.plain.box(11.88,-0.95,7.85,12.0,-0.6,8.15,0x23262a);G.box(11.85,-0.92,7.9,11.88,-0.63,8.1,0xffd08a);K.lamp({x:11.7,y:-0.75,z:8.0,col:0xffb870,r:2.6,a:0.8,halo:0.5,streak:1,sa:0.3});
    [[2.5,0.4],[16.5,0.4],[-12,0.4],[31,0.4]].forEach(function(p,i){var y=K.post(p[0],-1.5,p[0],p[1],6.2,0xffc77a,0.27);K.lamp({x:p[0],y:y,z:p[1],col:SODIUM,r:4.4,halo:1.1,cone:i<2,rain:i<2,streak:1,outY:carOut,gy:0.2})});
    K.city([[-40,-40,-18,-26,22,'s'],[-12,-38,8,-26,30,'s'],[12,-44,30,-28,18,'s'],[34,-40,54,-26,26,'s'],[-36,22,-16,36,26,'n'],[38,20,56,34,22,'n']],23)},
  enter:function(K,api){api.setEnv('night_city')},
  traffic:function(K,api){return api.pl.z>6?0.25:0.65},
  ev:function(K,e,api){if(e==='caught'){var p=w.nt.caughtP;api.toast(api.T('The second pump catches. The hose at the top of the ramp runs full!'),3.5);api.sfx('night_gush',1);
      if(p&&p.hose){var y=w.groundAt(p.hose.x,p.hose.z)+0.1;api.splash(p.hose.x,y,p.hose.z,16,1.1);api.ring(p.hose.x,y,p.hose.z,2,1)}}},
  update:function(K,dt,t,api){var f=smooth(4.5,9.0,api.pl.z);if(Math.abs(f-inside)>0.004||!envO.fog){inside=f;envLerp(ENV.night_city,ENV.night_carpark,f,envO);api.mixEnv(envO,envO,0)}
    lever.rotation.x+=((fb.state?-0.6:0.6)-lever.rotation.x)*Math.min(1,dt*12);
    K.setLed(ledFb,fb.state?0x2aff5a:0xff2a1a);K.setLed(ledRs,fb.state?0x2aff5a:0xff2a1a);
    if(flick){var on=Math.sin(t*23)>0.3&&Math.sin(t*3.1+Math.sin(t*0.7)*4)>-0.5?1:0.08;if(on!==flick.on){flick.on=on;K.relight()}}
    // once the relay has caught, the hose at the top of the ramp gushes (hard for the first seconds), with rings spreading round it
    var cp=w.nt.caught?w.nt.caughtP:null;
    if(cp&&cp.hose&&cp.run&&cp.flow>0.02){var age=w.t-w.nt.caughtT,dx=cp.hose.x-cp.x,dz=cp.hose.z-cp.z,dl=Math.hypot(dx,dz)||1,hy=w.groundAt(cp.hose.x,cp.hose.z)+0.12,n=0;dx/=dl;dz/=dl;
      gushO+=dt*(age<3?34:8+Math.min(14,cp.flow*30));
      while(gushO>=1&&n++<4){gushO--;var sp=0.8+Math.random()*0.9;K.spray(cp.hose.x,hy,cp.hose.z,dx*sp+(Math.random()-0.5)*0.5,0.45+Math.random()*0.8,dz*sp+(Math.random()-0.5)*0.5,0.7)}
      ringT-=dt;if(ringT<=0){ringT=age<3?0.35:0.8;api.ring(cp.hose.x,hy-0.08,cp.hose.z,age<3?1.6:1.1,1)}}}})}

// ---------------------------------------------------------------- 3. Canal Street Station
function metroOut(x,z){if(z<-2.6||z>4.5)return null;if(z<0)return 0.22;return 0.10-0.022*z+0.006*Math.abs(clamp(x,0,22)-10.75)}
// the fuse board's face: four numbered breakers whose labels have worn away
function boardTex(){var T3=root.THREE,c=document.createElement('canvas');c.width=256;c.height=160;var x=c.getContext('2d');x.fillStyle='#6c7278';x.fillRect(0,0,256,160);x.strokeStyle='#4a4f54';x.lineWidth=4;x.strokeRect(4,4,248,152);
  for(var k=0;k<4;k++){var cx=213-56.6*k;x.fillStyle='#2a2d30';x.fillRect(cx-16,52,32,46);x.fillStyle='#e8e2c8';x.fillRect(cx-14,108,28,22);x.fillStyle='#1a1c1e';x.font='700 20px Arial';x.textAlign='center';x.fillText(String(k+1),cx,126);
    x.fillStyle='rgba(232,226,200,0.55)';x.fillRect(cx-22,24,44,14);x.fillStyle='rgba(60,60,60,0.5)';for(var j=0;j<5;j++)x.fillRect(cx-20+Math.random()*30,27+Math.random()*6,4+Math.random()*8,2)}
  return new T3.CanvasTexture(c)}
function lookMetro(L,w,H,B,grp,opt){var N=w.nt,litK=0,litT=-99,was2=0,was3=0,envS={},envO={},tubes=[],fan=null,fanV=0,adM=null,adK=0,lev=null,levS=[-1,-1,-1,-1],ledG=[],ledS=[],fy=0;
  return nightLook(L,w,H,B,grp,opt,{
  draw:function(K){var G=K.glow,sh=H.shade,k,x,z,T3=root.THREE;
    K.sky();
    // the street beyond the map, the far pavement, and shops with flats over them across the road
    slabZ(B.plain,H,0,0.1645,3.5,0.0875,-40,0,0.5,0x26272a,LAY.road);slabZ(B.plain,H,3.5,0.0875,4.5,0.0655,-40,0,0.5,0x45433f,LAY.stone);
    slabZ(B.plain,H,0,0.1675,3.5,0.0905,22,62,0.5,0x26272a,LAY.road);slabZ(B.plain,H,3.5,0.0905,4.5,0.0685,22,62,0.5,0x45433f,LAY.stone);
    B.plain.box(-40,-0.5,-2.6,62,0.22,0,0x45433f,LAY.stone,0);B.plain.box(-40,-0.4,-0.12,62,0.24,0.02,0x77736a,LAY.stone,0);
    terrace(K,-40,62,-2.6,1,function(){return 0.22},53,{2:{win:0xffe0b0,fascia:0x6a3a1a,text:'ALL NIGHT CAFE',bg:'#6a3a1a',fg:'#ffe6b0'},26:{win:0xd8ecff,fascia:0x2a4a6a,text:'LAUNDERETTE',bg:'#24507a',fg:'#ffffff'}});
    K.city([[-40,-42,-18,-28,26,'s'],[-14,-40,6,-28,18,'s'],[10,-46,30,-30,32,'s'],[34,-40,54,-28,22,'s'],[-30,26,-8,40,20,'n'],[30,26,50,40,28,'n']],37);
    // the station building: its front on z=4.5 (glazed tiles below, brick above), the way in over the steps
    var TL=0x6e2b24,BR=0x5a4034,CE=0x4a4c50;
    [[-2,8.5],[13,24]].forEach(function(s){B.brick.box(s[0],0.05,4.5,s[1],9.5,20,BR,LAY.brick,0);B.plain.box(s[0],-0.3,4.5,s[1],0.05,20,CE,LAY.render,0);B.plain.box(s[0],-0.1,4.42,s[1],4.2,4.5,TL,LAY.tile,0);B.plain.box(s[0]-0.01,-0.1,4.39,s[1]+0.01,0.42,4.5,0x3a1c18,LAY.stone,0);B.plain.box(s[0]-0.02,4.2,4.33,s[1]+0.02,4.32,4.5,0x8a7a62,LAY.stone);B.plain.box(s[0]-0.02,4.32,4.38,s[1]+0.02,4.42,4.5,0x7a6c56,LAY.stone);B.plain.box(s[0]-0.02,9.2,4.3,s[1]+0.02,9.36,4.5,0x8a7a62,LAY.stone);B.plain.box(s[0]-0.02,9.36,4.24,s[1]+0.02,9.5,4.5,0x8a7a62,LAY.stone);
      for(x=s[0]+1.0;x<s[1]-1.4;x+=2.6){pane(K,x,1.2,x+1.3,3.2,4.405,-1,0,1);[[x-0.1,1.1,x,3.3],[x+1.3,1.1,x+1.4,3.3],[x,3.2,x+1.3,3.3]].forEach(function(q){B.plain.box(q[0],q[1],4.35,q[2],q[3],4.42,0x8a7a62,LAY.stone)});B.plain.box(x-0.14,1.08,4.32,x+1.44,1.2,4.42,0x8a7a62,LAY.stone);[0.63,0].forEach(function(u,i){if(!i)B.plain.box(x+u,1.2,4.37,x+u+0.04,3.2,4.41,0x23262a,LAY.metal,0)});B.plain.box(x,2.5,4.37,x+1.3,2.54,4.41,0x23262a,LAY.metal,0);
        var up=H.rnd(Math.round(x*13+29))()<0.3;pane(K,x,5.2,x+1.3,8.2,4.47,-1,up?0.75:0,0);[0,0.42,0.85,1.26].forEach(function(u){B.plain.box(x+u,5.2,4.43,x+u+0.04,8.2,4.49,0x3a3e42,LAY.metal,0)});[5.2,5.95,6.7,7.45,8.16].forEach(function(v){B.plain.box(x,v,4.435,x+1.3,v+0.04,4.49,0x3a3e42,LAY.metal,0)});B.plain.box(x-0.12,5.06,4.36,x+1.42,5.2,4.5,0x8a7a62,LAY.stone);
        for(var ab=0;ab<15;ab++){var aa=Math.PI*(ab+0.5)/15;obox(B.brick,H,x+0.65+Math.cos(aa)*0.78,8.24+Math.sin(aa)*0.28,4.49,0.13,0.24,0.06,0,0,aa-Math.PI/2,sh(BR,0.9+0.3*((ab*7)%5)/5),LAY.stone)}}});
    B.brick.box(8.5,3.4,4.5,13,9.5,5.5,BR,LAY.brick,0);B.plain.box(8.5,3.4,4.42,13,4.2,4.5,TL,LAY.tile,0);B.plain.box(8.48,4.2,4.33,13.02,4.32,4.5,0x8a7a62,LAY.stone);B.plain.box(8.48,4.32,4.38,13.02,4.42,4.5,0x7a6c56,LAY.stone);B.plain.box(8.48,9.2,4.3,13.02,9.36,4.5,0x8a7a62,LAY.stone);B.plain.box(8.48,9.36,4.24,13.02,9.5,4.5,0x8a7a62,LAY.stone);
    B.brick.box(8.5,2.4,5.5,13,9.5,20,BR,LAY.brick,0);B.plain.box(8.5,-0.3,10,13,0.05,19.5,CE,LAY.render,0);
    litSign(K,wideSign('CANAL STREET',512,96,'#1b3a6b','#ffffff',null,'#c8372b'),10.75,3.82,4.4,4.0,0.72,Math.PI);
    // the canopy over the steps, lit underneath
    K.glz.box(7.9,3.45,3.3,13.6,3.5,4.5,0x2a3a48);B.plain.box(7.9,3.38,3.22,13.6,3.6,3.32,0x30343a,LAY.metal);for(k=0;k<=6;k++){x=7.9+k*0.9333;B.plain.box(x,3.38,3.3,x+0.07,3.52,4.5,0x30343a,LAY.metal)}[8.0,13.5].forEach(function(x){B.plain.rod(x,3.5,3.4,x,4.25,4.45,0.018,0x30343a,LAY.metal);B.plain.pipe([[x,2.75,4.44],[x,3.0,4.1],[x,3.3,3.85],[x,3.4,3.5]],0.025,0x30343a,LAY.metal)});
    G.box(8.3,3.36,3.86,13.2,3.38,3.96,0xfff0d8);
    K.lamp({x:10.75,y:3.3,z:3.9,col:0xfff0d8,r:2.9,rz:1.9,pa:0.42,streak:1,sa:0.3,outY:metroOut});
    K.lamp({x:10.75,y:3.9,z:4.3,col:0x8ab0ff,r:2.4,rz:1.5,pa:0.18,streak:1,sa:0.22,outY:metroOut});
    // lanterns on the front, and street lamps across the road
    [6.0,15.5].forEach(function(x){B.plain.pipe([[x,2.7,4.44],[x,2.78,4.32],[x,2.95,4.24]],0.018,0x23262a,LAY.metal);B.plain.box(x-0.13,2.93,4.11,x+0.13,2.97,4.37,0x23262a,LAY.metal);G.box(x-0.1,2.98,4.14,x+0.1,3.24,4.34,0xffcf8a);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){B.plain.box(x+q[0]*0.11-0.012,2.96,4.24+q[1]*0.11-0.012,x+q[0]*0.11+0.012,3.26,4.24+q[1]*0.11+0.012,0x23262a,LAY.metal,0)});B.plain.taper(x-0.17,3.25,4.07,x+0.17,3.4,4.41,0.3,0x23262a,LAY.metal);B.plain.blob(x,3.42,4.24,0.03,0.04,0.03,0x23262a);
      K.lamp({x:x,y:3.1,z:4.2,col:SODIUM2,r:3.4,halo:0.8,cone:1,rain:1,streak:1,outY:metroOut})});
    [[2.5,0.2],[19.5,0.2],[-11,0.2],[33,0.2]].forEach(function(p,i){var y=K.post(p[0],-1.4,p[0],p[1],6.2,0xffc77a,0.22);K.lamp({x:p[0],y:y,z:p[1],col:SODIUM,r:4.4,halo:1.1,cone:i<2,rain:i<2,streak:1,outY:metroOut,gy:0.15})});
    // the steps: tiled walls, a band that follows them down, handrails, yellow nosings, the ceiling over them
    B.plain.box(8.36,-3.3,4.5,8.51,3.4,10,0xd8d2c0,LAY.tile,0);B.plain.box(12.99,-3.3,4.5,13.14,3.4,10,0xd8d2c0,LAY.tile,0);
    slabZ(B.plain,H,4.5,1.15,10,-1.79,8.5,8.535,0.16,0x2f5a4a,LAY.tile);slabZ(B.plain,H,4.5,1.15,10,-1.79,12.965,13,0.16,0x2f5a4a,LAY.tile);
    [8.62,12.88].forEach(function(x){var a=w.groundAt(x,4.7)+0.92,b=w.groundAt(x,9.9)+0.92;B.plain.rod(x,a,4.7,x,b,9.9,0.026,0xb08a3a,LAY.metal,true);for(var z=5.2;z<9.9;z+=1.5){var y=w.groundAt(x,z);B.plain.rod(x,y+0.92,z,x+(x<10?-0.12:0.12),y+0.92,z,0.015,0x8a8c8e)}});
    for(z=4.75;z<10;z+=0.5)slabZ(B.plain,H,z-0.05,w.groundAt(10.75,z-0.05)+0.008,z+0.04,w.groundAt(10.75,z+0.04)+0.008,8.5,13,0.012,0xd2a228,LAY.stone);
    var sa=Math.atan2(2.405,4.5),sl=Math.sqrt(4.5*4.5+2.405*2.405);obox(B.plain,H,10.75,0.9625+0.15*Math.cos(sa),7.75+0.15*Math.sin(sa),4.5,0.3,sl,sa,0,0,CE,LAY.render);
    B.plain.box(8.5,2.1,5.42,13,3.4,5.6,CE,LAY.render,0);
    // the hall: tiled walls with a band, the ceiling, a lower soffit over the track
    var TI=0xd4ccb4,BA=0x2f5a4a;[[0.88,10,1.0,17],[21.0,10,21.12,17],[1,9.88,8.5,10.0],[13,9.88,21,10.0]].forEach(function(s){B.plain.box(s[0],-3.2,s[1],s[2],-0.3,s[3],TI,LAY.tile,0);B.plain.box(s[0]-(s[0]<1?0:0.012),-1.65,s[1]-(s[1]<9.9?0:0.012),s[2]+(s[2]>21?0:0.012),-1.5,s[3]+0.012,BA,LAY.tile,0);B.plain.box(s[0]-(s[0]<1?0:0.02),-3.2,s[1]-(s[1]<9.9?0:0.02),s[2]+(s[2]>21?0:0.02),-2.28,s[3]+0.02,0x3c4a44,LAY.tile,0);B.plain.box(s[0]-(s[0]<1?0:0.05),-0.46,s[1]-(s[1]<9.9?0:0.05),s[2]+(s[2]>21?0:0.05),-0.3,s[3]+0.05,0x8c867a,LAY.render,0)});
    [[0.38,17,0.5,19.5],[21.5,17,21.62,19.5],[0.5,19.38,21.5,19.5]].forEach(function(s){B.plain.box(s[0],-3.95,s[1],s[2],-1.15,s[3],TI,LAY.tile,0);B.plain.box(s[0]-(s[0]>21?0.012:0),-2.7,s[1]-(s[1]>19?0.012:0),s[2]+(s[2]<1?0.012:0),-2.55,s[3],BA,LAY.tile,0)});
    B.plain.box(0.5,-1.15,17,21.5,-0.3,19.5,CE,LAY.render,0);B.plain.box(0.5,-1.2,16.96,21.5,-0.3,17.04,0x3a3c40,LAY.metal,0);for(x=1.2;x<21.4;x+=1.7)B.plain.box(x,-1.22,16.92,x+0.05,-0.3,16.98,0x33363a,LAY.metal,0);
    // ribs across the ceiling, a pipe and a cable tray along it, benches on the platform, clocks
    [2.9,6.9,14.7,18.7].forEach(function(x){B.plain.box(x-0.13,-0.42,10,x+0.13,-0.3,16.96,sh(CE,0.86),LAY.render)});B.plain.rod(1.1,-0.42,10.5,20.9,-0.42,10.5,0.05,0x5a5e62,LAY.metal);for(x=1.8;x<20.9;x+=2.4)B.plain.box(x-0.025,-0.5,10.43,x+0.025,-0.29,10.57,0x3a3e42,LAY.metal,0);
    
    K.black.box(0.5,-3.85,17.3,0.53,-1.6,19.2,0);K.black.box(21.47,-3.85,17.3,21.5,-1.6,19.2,0);G.box(0.53,-1.45,17.38,0.57,-1.33,17.5,0xff2a1a);G.box(21.43,-1.45,17.38,21.47,-1.33,17.5,0xff2a1a);
    paintSign(K,wideSign('CANAL STREET',512,96,'#1b3a6b','#ffffff',null,'#c8372b'),7.0,-2.05,19.37,2.6,0.48,Math.PI);paintSign(K,wideSign('CANAL STREET',512,96,'#1b3a6b','#ffffff',null,'#c8372b'),15.0,-2.05,19.37,2.6,0.48,Math.PI);
    // the platform edge, the track
    var pe=w.groundAt(10,16.9);B.plain.box(1,-3.86,16.75,21,pe-0.02,17.0,0x34363a,LAY.brick,0);B.plain.box(1,pe-0.02,16.8,21,pe+0.012,17.0,0xd8d4c8,LAY.stone);B.plain.box(1,pe-0.02,16.22,21,pe+0.008,16.34,0xd2a228,LAY.stone);
    [17.95,18.95].forEach(function(z){B.plain.box(0.5,-3.74,z-0.06,21.5,-3.72,z+0.06,0x4a3a30,LAY.metal,0);B.plain.box(0.5,-3.72,z-0.012,21.5,-3.64,z+0.012,0x5a4638,LAY.metal,0);B.plain.box(0.5,-3.645,z-0.032,21.5,-3.615,z+0.032,0x9a9ea2,LAY.metal,0.006);for(x=0.9;x<21.2;x+=0.65)if(Math.abs(x-20.75)>0.6)B.plain.box(x-0.06,-3.74,z-0.11,x+0.06,-3.70,z+0.11,0x3a3230,LAY.metal,0)});for(x=0.9;x<21.2;x+=0.65)if(Math.abs(x-20.75)>0.6)B.wood.box(x-0.12,-3.86,17.5,x+0.12,-3.74,19.4,0x3a3028,LAY.timber);
    // ticket machines and gates (their screens and lights are switched with the breakers)
    [6,15].forEach(function(x0){var g=w.groundAt(x0+0.5,12.3);B.plain.box(x0+0.04,g+0.08,12.06,x0+0.96,g+1.66,12.58,0x3f5a78,LAY.paint,0.03);B.plain.box(x0+0.08,g,12.1,x0+0.92,g+0.08,12.55,0x1c1d20);B.plain.box(x0+0.1,g+0.98,12.03,x0+0.9,g+1.46,12.07,0x23272c);B.plain.box(x0+0.1,g+0.66,12.03,x0+0.9,g+0.94,12.07,0x9aa0a6,LAY.metal);for(var kr=0;kr<12;kr++)B.plain.box(x0+0.17+(kr%4)*0.05,g+0.72+((kr/4)|0)*0.06,12.015,x0+0.205+(kr%4)*0.05,g+0.76+((kr/4)|0)*0.06,12.035,0x2a2d31,null,0.004);B.plain.box(x0+0.46,g+0.76,12.012,x0+0.64,g+0.80,12.035,0x14161a);B.plain.box(x0+0.70,g+0.72,12.012,x0+0.84,g+0.88,12.035,0x2f6a4a);B.plain.box(x0+0.2,g+0.36,12.0,x0+0.8,g+0.58,12.07,0x16181b);B.plain.box(x0+0.17,g+0.33,12.01,x0+0.83,g+0.36,12.06,0x9aa0a6,LAY.metal);B.plain.box(x0+0.04,g+1.54,12.03,x0+0.96,g+1.64,12.07,0xd2a228);ledS.push(K.led(x0+0.5,g+1.22,12.02,0.6,0.34,0.02,0x0a0c10))});
    var gg=w.groundAt(11,13.45);[9.0,9.9,10.8,11.7,12.75].forEach(function(x0,i){B.plain.box(x0,gg+0.05,13.3,x0+0.25,gg+1.0,13.6,0x9aa0a6,LAY.metal,0.025);B.plain.box(x0+0.02,gg,13.32,x0+0.23,gg+0.05,13.58,0x1c1d20);B.plain.box(x0-0.012,gg+0.985,13.285,x0+0.262,gg+1.04,13.615,0x1c1d20,LAY.paint,0.02);B.plain.box(x0+0.06,gg+1.04,13.34,x0+0.19,gg+1.052,13.46,0xd2a228);B.plain.box(x0+0.05,gg+0.35,13.292,x0+0.2,gg+0.72,13.302,0x7c8288,LAY.metal);ledG.push(K.led(x0+0.125,gg+0.86,13.29,0.13,0.06,0.01,0x3a0604));
      if(i<4)K.glz.box(x0+0.25,gg+0.45,13.43,x0+(i===3?1.05:0.9)-0.05,gg+0.95,13.47,0x5a7080)});
    // adverts on the walls: dark until their breaker is on
    adM=K.basic({map:K.tx.ad,fog:true,color:0x0c0c0c});[[3.4,-2.0,19.37,Math.PI],[18.1,-2.0,19.37,Math.PI],[1.02,-1.85,15.4,Math.PI/2],[20.98,-1.85,11.8,-Math.PI/2]].forEach(function(a){var m=new T3.Mesh(new T3.PlaneGeometry(1.6,1.1),adM);m.position.set(a[0],a[1],a[2]);m.rotation.y=a[3];K.grp.add(m)});
    // the fuse board: a grey cabinet, four breakers, numbered; an emergency lamp over it
    fy=w.groundAt(1.1,11.2);B.plain.box(1.0,fy+0.82,10.2,1.2,fy+2.08,12.15,0x6c7278,LAY.metal);[10.5,10.8,11.6].forEach(function(z){B.plain.rod(1.08,fy+2.08,z,1.08,-0.3,z,0.022,0x8a8f94,LAY.metal)});var bp=new T3.Mesh(new T3.PlaneGeometry(1.9,1.2),K.lambert({map:boardTex()}));bp.position.set(1.205,fy+1.45,11.18);bp.rotation.y=Math.PI/2;K.grp.add(bp);
    var lg=new T3.BoxGeometry(0.2,0.05,0.06);lg.translate(0.1,0,0);lev=new T3.InstancedMesh(lg,K.lambert({color:0x1c1d20}),4);lev.frustumCulled=false;K.grp.add(lev);
    // a fan in the ceiling
    var fb=new H.Batch();for(k=0;k<4;k++){_M.makeRotationY(k*1.571).multiply(new T3.Matrix4().makeTranslation(0.22,0,0)).scale(_V.set(0.4,0.02,0.1));fb.geo(H.UNIT.box,_M,0x55585c)}fb.box(-0.06,-0.04,-0.06,0.06,0.03,0.06,0x2a2c30);
    fan=fb.mesh(skinM(K));fan.castShadow=fan.receiveShadow=false;fan.position.set(17.5,-0.42,11.6);K.grp.add(fan);B.plain.box(16.95,-0.33,11.05,18.05,-0.3,12.15,0x1c1d20);[0.2,0.32,0.44,0.55].forEach(function(rr){B.plain.put(new T3.TorusGeometry(rr,0.006,5,24),17.5,-0.5,11.6,0x8a8f94,LAY.metal,Math.PI/2)});for(k=0;k<8;k++){var fa=k*0.7854;B.plain.rod(17.5,-0.5,11.6,17.5+Math.cos(fa)*0.55,-0.5,11.6+Math.sin(fa)*0.55,0.005,0x8a8f94,LAY.metal)}[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){B.plain.rod(17.5+q[0]*0.39,-0.5,11.6+q[1]*0.39,17.5+q[0]*0.39,-0.3,11.6+q[1]*0.39,0.01,0x8a8f94,LAY.metal)});
    // emergency lamps (always on), and the station's own lights (on their breaker)
    [[10.75,-0.38,10.35],[1.3,fy+2.32,11.18],[10.75,-0.38,15.9]].forEach(function(p){B.plain.box(p[0]-0.14,p[1]-0.02,p[2]-0.06,p[0]+0.14,p[1]+0.08,p[2]+0.06,0xdad8d0);G.box(p[0]-0.12,p[1]-0.04,p[2]-0.05,p[0]+0.12,p[1]-0.02,p[2]+0.05,0xd8ffe4);
      K.lamp({x:p[0],y:p[1]-0.05,z:p[2],col:0xbfffd8,r:2.4,a:0.75,pa:0.3,halo:0.4,ha:0.5})});
    [[3,11],[7,11],[14.5,11],[18.5,11],[3,13.1],[7,13.1],[15,13.1],[19,13.1],[2.5,15.6],[6.5,15.6],[10.75,15.6],[15,15.6],[19,15.6]].forEach(function(p,i){tubes.push(K.tube(p[0],-0.3,p[1],'x',0xe8f0ff,{on:0,streak:i>=8,sa:0.35}))});
    [6.4,7.9,9.4].forEach(function(z){tubes.push(K.tube(10.75,-0.535*(z-4.5)+2.68,z,'z',0xe8f0ff,{on:0}))});
    K.tubes(tubes);tubes.forEach(function(o){o.dl=0.15+Math.random()*1.4});
    K.gullies();K.manhole(gOf(w,'mh'))},
  traffic:function(K,api){return api.pl.z>5.5?0.18:0.65},
  ev:function(K,e,api){if(e==='room'){api.toast(api.T('The sewer has room again. The gullies are draining.'),3.5);api.sfx('gulp',0.9)}},
  update:function(K,dt,t,api){var b=N.brk,k;
    // the station's lights: off with their breaker; on, they come on one by one, flickering
    if(b[2]&&!was2){litT=t;api.sfx('night_flick',1)}was2=b[2];var sum=0,ch=false;
    for(k=0;k<tubes.length;k++){var o=tubes[k],v=0;if(b[2]){var a=t-litT-o.dl;v=a<0?0:a<0.45?(Math.sin(a*70+k)>0.2?1:0.1):1}if(v!==o.on){o.on=v;ch=true;if(v===1&&Math.random()<0.25)api.sfx('night_flick',0.4)}sum+=v}
    if(ch)K.relight();litK+=(sum/tubes.length-litK)*Math.min(1,dt*6);
    envLerp(ENV.night_station_dark,ENV.night_station,litK,envS);envLerp(ENV.night_city,envS,smooth(5.0,9.5,api.pl.z),envO);api.mixEnv(envO,envO,0);
    adK+=((b[0]?1:0)-adK)*Math.min(1,dt*(b[0]?2.5:8));var ad=adK*(b[0]&&adK<0.9?(Math.sin(t*40)>0?1:0.6):1);adM.color.setScalar(0.05+0.95*ad);
    fanV+=((b[1]?13:0)-fanV)*Math.min(1,dt*0.8);fan.rotation.y+=fanV*dt;
    if(b[3]&&!was3)api.sfx('night_beep',0.8);was3=b[3];for(k=0;k<ledG.length;k++)K.setLed(ledG[k],b[3]?0x2aff5a:0x7a0a06);
    for(k=0;k<ledS.length;k++)K.setLed(ledS[k],b[3]?0x6fa8ff:0x0a0c10);
    for(k=0;k<4;k++)if(levS[k]!==b[k]){levS[k]=b[k];_M.makeRotationZ(b[k]?0.55:-0.55).setPosition(1.2,fy+1.45,10.55+k*0.42);lev.setMatrixAt(k,_M);lev.instanceMatrix.needsUpdate=true}}})}

// ---------------------------------------------------------------- 4. Ferry Lane Pumping Station
function riverMat(K){var T3=root.THREE;return new T3.ShaderMaterial({uniforms:{uHor:K.skyU.uHor,uZen:K.skyU.uZen,uT:K.skyU.uT,tN:K.skyU.tN,uCam:{value:new T3.Vector3()},uFog:{value:new T3.Color()},uFogF:{value:100},uHide:{value:0}},
  vertexShader:'varying vec3 vW;void main(){vec4 p=modelMatrix*vec4(position,1.0);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform vec3 uHor,uZen,uCam,uFog;uniform float uT,uFogF,uHide;uniform sampler2D tN;varying vec3 vW;void main(){if(uHide>0.5)discard;vec3 V=normalize(uCam-vW);float fr=pow(1.0-max(V.y,0.0),3.0);'+
    'float n=texture2D(tN,vW.xz*0.04+vec2(uT*0.012,uT*0.005)).b*0.6+texture2D(tN,vW.xz*0.11-vec2(uT*0.02,0.0)).r*0.4;vec3 c=mix(vec3(0.010,0.014,0.022),mix(uHor,uZen,0.35)*(0.5+0.6*n),0.12+fr*0.75);'+
    'c=mix(c,uFog,smoothstep(uFogF*0.4,uFogF*1.4,length(uCam-vW))*0.6);gl_FragColor=vec4(c,1.0);}'})}
// far lights shimmering on the river: one strip each, toward the station
function riverGlints(K,list){var T3=root.THREE,P=[],U2=[],C=[],I=[];list.forEach(function(l){var b=P.length/3,w2=l.w||0.7,z0=l.z,z1=l.z1||-6;[[l.x-w2,z0,0,0],[l.x+w2,z0,1,0],[l.x-w2*2.2,z1,0,1],[l.x+w2*2.2,z1,1,1]].forEach(function(v){P.push(v[0],-1.28,v[1]);U2.push(v[2],v[3]);var c=hex3(l.col,l.a||0.6);C.push(c[0],c[1],c[2])});I.push(b,b+2,b+1,b+1,b+2,b+3)});
  var g=new T3.BufferGeometry();g.setAttribute('position',new T3.Float32BufferAttribute(P,3));g.setAttribute('uv',new T3.Float32BufferAttribute(U2,2));g.setAttribute('aCol',new T3.Float32BufferAttribute(C,3));g.setIndex(I);
  var u={uT:K.skyU.uT,tN:K.skyU.tN,uOn:{value:1},uHide:{value:0}};var m=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,
    vertexShader:'attribute vec3 aCol;varying vec2 vU;varying vec3 vC;void main(){vU=uv;vC=aCol;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float uT,uOn,uHide;uniform sampler2D tN;varying vec2 vU;varying vec3 vC;void main(){if(uHide>0.5)discard;float x=abs(vU.x*2.0-1.0);float n=texture2D(tN,vec2(vU.x*0.15+uT*0.015,vU.y*5.0-uT*0.09)).b;'+
      'float a=pow(max(0.0,1.0-x),2.0)*pow(1.0-vU.y,1.3)*(0.15+1.2*smoothstep(0.42,0.85,n))*uOn;gl_FragColor=vec4(vC*a,1.0);}'}));m.frustumCulled=false;m.renderOrder=7;m.onBeforeRender=function(r){u.uHide.value=r.getRenderTarget()?1:0};K.grp.add(m);return u}
// a railing of posts and two rails, from (x0,z0) to (x1,z1), standing on height y
function railing(K,x0,z0,x1,z1,y){var B=K.B,l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/1.5)),c=0xc9a227;
  for(var k=0;k<=n;k++){var t=k/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;B.plain.cyl(x,y,z,0.025,1.02,c,false,LAY.metal);B.plain.blob(x,y+1.02,z,0.042,0.042,0.042,c,0,LAY.metal);B.plain.blob(x,y+0.55,z,0.038,0.038,0.038,c,0,LAY.metal);B.plain.box(x-0.07,y,z-0.07,x+0.07,y+0.014,z+0.07,c,LAY.metal)}B.plain.rod(x0,y+1.02,z0,x1,y+1.02,z1,0.026,c,LAY.metal,true);B.plain.rod(x0,y+0.55,z0,x1,y+0.55,z1,0.022,c,LAY.metal,true)}
// a flange: a disc with bolts round it, on a pipe running along z (or up, if up is set)
function flange(B,x,y,z,r,c,up,sg){B.plain.turn([[0,-0.018],[r,-0.018],[r,0.018],[0,0.018]],x,y,z,c,LAY.metal,sg||18,up?0:Math.PI/2);for(var k=0;k<6;k++){var a=k/6*6.283,p=Math.cos(a)*r*0.8,q=Math.sin(a)*r*0.8;if(up)B.plain.cyl(x+p,y-0.028,z+q,0.013,0.056,0x9aa0a6,true,LAY.metal);else B.plain.rod(x+p,y+q,z-0.028,x+p,y+q,z+0.028,0.013,0x9aa0a6,LAY.metal)}}
function lookPumphouse(L,w,H,B,grp,opt){var N=w.nt,motors=[],ledP=[],ledB=[],ledW=[],ledM=0,ledG=0,ledPw=0,ledGR=0,ledGS=0,chgM=null,mat=null,glint=null,high=[],yard=[],dawn=0,envO={},spC=0,spO=[0,0,0],waitSaid=-99,highT=-99,wasP=false,riv=null,sky0={},sky1={};
  return nightLook(L,w,H,B,grp,opt,{
  draw:function(K){var G=K.glow,sh=H.shade,k,x,z,T3=root.THREE;
    K.sky();
    // the river, the far bank and its lights, and this bank beyond the station
    riv=new T3.Mesh(new T3.PlaneGeometry(190,58),riverMat(K));riv.rotation.x=-Math.PI/2;riv.position.set(12,-1.3,-29);riv.onBeforeRender=function(r){riv.material.uniforms.uHide.value=r.getRenderTarget()?1:0};K.grp.add(riv);
    sky0={zen:K.skyU.uZen.value.clone(),hor:K.skyU.uHor.value.clone(),cl:K.skyU.uCl.value.clone()};sky1={zen:new T3.Color(0x3a5276),hor:new T3.Color(0xe0a26c),cl:new T3.Color(0xb07a6a)};
    B.plain.box(-80,-1.8,-58,104,0.5,-55.5,0x2a2a2c,LAY.rubble,0);B.plain.box(-80,0.5,-58,104,0.62,-55.4,0x3a3a3a,LAY.stone,0);
    K.city([[-40,-74,-16,-60,14,'s',0x1d1f24,0.25,0.4],[-12,-70,6,-60,22,'s',0x22242a,0.3,0.4],[10,-76,30,-60,10,'s',0x1d1f24,0.2,0.4],[34,-72,56,-60,18,'s',0x202228,0.3,0.4],[60,-74,80,-60,12,'s',0x1d1f24,0.25,0.4]],47);
    var gl=[];for(x=-38;x<80;x+=12){B.plain.cyl(x,0.5,-55.8,0.06,3.6,0x2b3036);G.box(x-0.16,4.0,-56.0,x+0.16,4.15,-55.6,0xffb35c);K.lamp({x:x,y:4.05,z:-55.8,col:SODIUM,r:0,halo:1.4,ha:0.8});gl.push({x:x,z:-54.5,col:SODIUM,a:0.55,w:0.45})}
    [[-26,0xffd9a8],[-3,0xbfd4ff],[16,0xffc98a],[41,0xffe6c4],[66,0xffcf9e]].forEach(function(p){gl.push({x:p[0],z:-56,col:p[1],a:0.3,w:1.2})});glint=riverGlints(K,gl);
    B.plain.box(-60,-1.6,0,84,1.45,0.5,0x5a554c,LAY.rubble,0);for(x=-60;x<84;x+=1.5)B.plain.box(x+0.004,1.45,-0.05,x+1.496,1.55,0.55,sh(0x7a756a,0.94+0.12*((x*4+240)%5)/5),LAY.stone,Math.abs(x-12)<16?0.014:0);for(x=-58;x<84;x+=6.5)B.plain.box(x,-1.35,-0.08,x+0.12,1.3,0,0x3e3a35);
    K.city([[-26,0.6,-1,24,10,'e',0x2a2a2e,0.15],[26,1,44,18,15,'w',0x24262c,0.35],[-12,26,10,40,18,'n'],[14,28,34,42,26,'n'],[38,24,56,38,14,'n']],59);
    // the pump hall: roof, trusses, the wall over the river wall with high windows, a fascia
    B.plain.box(7.3,4.7,-0.3,24.2,4.85,8.3,0x3a4048,LAY.metal,0);for(x=7.4;x<24.1;x+=0.34)B.plain.box(x,4.655,-0.28,x+0.17,4.7,8.0,0x333940,LAY.metal,0);B.plain.box(7.3,4.15,8.0,24.2,4.85,8.3,0x39424a,LAY.paint,0);B.plain.box(7.25,4.8,7.95,24.25,4.9,8.36,0x2a3036,LAY.metal);B.plain.box(7.27,4.12,7.97,24.23,4.2,8.33,0x2a3036,LAY.metal);
    for(x=9.75;x<23;x+=4.5){B.plain.box(x-0.06,4.56,0.36,x+0.06,4.66,7.9,0x55606a,LAY.metal);B.plain.box(x-0.05,3.9,0.36,x+0.05,3.98,7.9,0x55606a,LAY.metal);for(z=0.4;z<7.5;z+=1.8){B.plain.rod(x,3.95,z,x,4.6,z+0.9,0.024,0x55606a,LAY.metal);B.plain.rod(x,3.95,z+1.8,x,4.6,z+0.9,0.024,0x55606a,LAY.metal);[[3.95,z],[4.6,z+0.9]].forEach(function(q){B.plain.box(x-0.014,q[0]-0.09,q[1]-0.12,x+0.014,q[0]+0.09,q[1]+0.12,0x4a545e,LAY.metal,0)})}}
    B.brick.box(7.5,1.45,0,24,4.65,0.35,0x6a5648,LAY.brick,0);for(x=8.4;x<23;x+=3.0){pane(K,x,2.9,x+1.8,4.1,0.365,1,0,1);for(k=0;k<=4;k++)B.plain.box(x+k*0.44,2.9,0.34,x+k*0.44+0.04,4.1,0.395,0x4a5660,LAY.metal,0);[2.9,3.28,3.67,4.06].forEach(function(v){B.plain.box(x,v,0.34,x+1.8,v+0.04,0.39,0x4a5660,LAY.metal,0)});B.plain.box(x-0.1,2.78,0.3,x+1.9,2.9,0.46,0x7a7568,LAY.stone);B.plain.box(x-0.1,4.1,0.3,x+1.9,4.28,0.37,0x7a7568,LAY.stone)}
    // the three pumps: a motor (it shakes when it runs), the casing, a suction pipe into the well, the discharge out to the river
    for(k=0;k<3;k++){var x0=9.75+k*4,xc=x0+0.75;B.plain.box(x0,0.45,0.5,x0+1.5,0.62,2.5,0x6a6a66,LAY.render,0.02);[[x0+0.16,0.62],[x0+0.16,2.36],[x0+1.34,0.62],[x0+1.34,2.36]].forEach(function(q){B.plain.cyl(q[0],0.6,q[1],0.028,0.06,0x9aa0a6,true,LAY.metal)});
      // the casing: a snail shell with a foot, its suction from the front, its delivery straight up
      var PB=0x2f6a9a,PD=0x2a5478,PG=0x43586a;B.plain.turn([[0,-0.15],[0.24,-0.15],[0.33,-0.12],[0.385,-0.06],[0.395,0],[0.385,0.06],[0.33,0.12],[0.24,0.15],[0,0.15]],xc,1.02,2.06,PB,LAY.metal,28,Math.PI/2);B.plain.box(xc-0.26,0.62,1.97,xc+0.26,0.78,2.15,PD,LAY.metal);
      for(var bq=0;bq<10;bq++){var ba=bq/10*6.283;B.plain.rod(xc+Math.cos(ba)*0.35,1.02+Math.sin(ba)*0.35,1.97,xc+Math.cos(ba)*0.35,1.02+Math.sin(ba)*0.35,2.15,0.016,0x9aa0a6,LAY.metal)}
      B.plain.pipe([[xc,1.02,2.18],[xc,1.02,2.62],[xc,0.98,2.84],[xc,0.80,2.95],[xc,0.5,2.95],[xc,-1.9,2.95]],0.115,PG,LAY.metal,16);flange(B,xc,1.02,2.26,0.185,PG);flange(B,xc,1.02,2.31,0.185,PG);flange(B,xc,0.56,2.95,0.185,PG,true);
      B.plain.pipe([[xc,1.3,2.02],[xc,1.92,2.02],[xc,2.08,1.97],[xc,2.15,1.8],[xc,2.15,1.5],[xc,2.15,-0.3],[xc,2.1,-0.5],[xc,1.95,-0.66],[xc,1.72,-0.72]],0.105,PG,LAY.metal,16);flange(B,xc,1.46,2.02,0.175,PG,true);flange(B,xc,1.51,2.02,0.175,PG,true);flange(B,xc,2.15,0.62,0.175,PG);flange(B,xc,2.15,0.67,0.175,PG);
      // a valve wheel on the delivery pipe, a gauge, and a strap to the wall
      B.plain.rod(xc,2.2,1.15,xc,2.48,1.15,0.02,0x9aa0a6,LAY.metal);B.plain.put(new T3.TorusGeometry(0.13,0.016,7,22),xc,2.48,1.15,0xb8332a,LAY.paint,Math.PI/2);[0,1.047,2.094].forEach(function(a){B.plain.rod(xc-Math.cos(a)*0.13,2.48,1.15-Math.sin(a)*0.13,xc+Math.cos(a)*0.13,2.48,1.15+Math.sin(a)*0.13,0.009,0xb8332a)});B.plain.turn([[0.12,-0.09],[0.15,-0.06],[0.15,0.06],[0.12,0.09]],xc,2.15,1.15,PG,LAY.metal,16,Math.PI/2);
      B.plain.turn([[0,0],[0.06,0],[0.06,0.035],[0,0.035]],xc+0.2,1.62,2.02,0xe8e4d8,LAY.paint,16,Math.PI/2);B.plain.rod(xc+0.1,1.6,2.02,xc+0.2,1.6,2.02,0.012,0x9aa0a6,LAY.metal);
      // the motor: a finned drum with an end cap and a box for its cables, on a rail; the shaft guard
      B.plain.box(xc-0.14,0.86,1.86,xc+0.14,1.2,1.96,0xc9a227,LAY.paint,0.03);B.plain.box(xc-0.3,0.62,0.62,xc+0.3,0.70,1.88,PD,LAY.metal);
      var mb=new H.Batch(),nf=H.K.hi?28:14;mb.turn([[0,-0.62],[0.2,-0.62],[0.3,-0.58],[0.335,-0.5],[0.335,0.52],[0.29,0.58],[0.1,0.6],[0,0.6]],0,0,0,PB,LAY.metal,28,Math.PI/2);for(var f2=0;f2<nf;f2++){var fa=f2/nf*6.283;if(fa>4.2&&fa<5.23)continue;obox(mb,H,Math.cos(fa)*0.36,Math.sin(fa)*0.36,0.02,0.1,0.018,0.96,0,0,fa,PD,LAY.metal)}
      mb.box(-0.13,0.32,-0.2,0.13,0.47,0.14,PD,LAY.metal);mb.box(-0.27,-0.43,-0.45,-0.12,-0.28,0.45,0x3a3e42,LAY.metal);mb.box(0.12,-0.43,-0.45,0.27,-0.28,0.45,0x3a3e42,LAY.metal);mb.rod(0,0,0.58,0,0,0.68,0.035,0x9aa0a6,LAY.metal);
      var mm=mb.mesh(skinM(K));mm.position.set(xc,1.12,1.25);mm.receiveShadow=false;K.grp.add(mm);motors.push(mm);
      ledP.push(K.led(xc,1.62,1.41,0.07,0.07,0.02,0x2a0404));paintSign(K,wideSign(String(k+1),128,128,'#2f6a9a','#ffffff'),xc,2.55,0.385,0.44,0.44,0)}
    // the control panel, its lamps and buttons, the changeover switch, a gauge for the wet well
    B.plain.box(9.02,0.55,6.5,12.98,2.35,7.2,0x93999e,LAY.paint);B.plain.box(9.06,0.45,6.54,12.94,0.55,7.16,0x2a2d31);B.plain.box(8.95,2.35,6.42,13.05,2.45,7.25,0x6a7076,LAY.metal);B.plain.box(9.1,1.45,6.46,12.9,1.95,6.5,0x7a8086,LAY.metal);[9.08,10.4,11.72].forEach(function(x){B.plain.box(x,0.62,6.475,x+1.2,1.36,6.5,0x878d92,LAY.paint);B.plain.box(x+1.06,0.9,6.44,x+1.1,1.1,6.48,0x2a2c30,LAY.metal);for(var v=0;v<4;v++)B.plain.box(x+0.2,0.7+v*0.05,6.465,x+0.9,0.72+v*0.05,6.478,0x3a3e44,null,0)});
    paintSign(K,wideSign('PUMP CONTROL',512,96,'#d8d4c8','#1d2a33'),11.0,2.17,6.47,1.8,0.32,Math.PI);
    // its back, seen from the yard: two cabinet doors with handles and louvres, a warning plate, the cable duct up into the roof
    B.plain.box(9.12,0.55,7.2,10.96,2.25,7.22,0x7e848a,LAY.paint);B.plain.box(11.04,0.55,7.2,12.88,2.25,7.22,0x7e848a,LAY.paint);
    [10.82,11.18].forEach(function(x){B.plain.box(x-0.03,1.2,7.22,x+0.03,1.55,7.27,0x2a2c30)});
    for(k=0;k<4;k++){B.plain.box(9.35,1.9+k*0.075,7.22,10.75,1.925+k*0.075,7.235,0x3a3e44);B.plain.box(11.25,1.9+k*0.075,7.22,12.65,1.925+k*0.075,7.235,0x3a3e44)}
    paintSign(K,wideSign('DANGER \u00b7 415 VOLTS',512,96,'#e8b923','#1d1d1d'),10.04,1.0,7.23,1.3,0.24,0);
    B.plain.box(10.75,2.45,6.72,11.25,4.65,7.02,0x5c636b,LAY.metal);
    ledM=K.led(9.3,2.0,6.46,0.07,0.07,0.02,0x3a0604);ledG=K.led(9.7,2.0,6.46,0.07,0.07,0.02,0x062a0a);ledPw=K.led(11.0,1.84,6.46,0.08,0.08,0.02,0x1a1a1a);
    for(k=0;k<3;k++){ledB.push(K.led(10.5+k,1.7,6.45,0.13,0.13,0.05,0x0c3a14));ledW.push(K.led(10.5+k,1.53,6.46,0.06,0.06,0.02,0x1a1a1a))}
    var wl=[];for(k=0;k<5;k++)wl.push(K.led(12.75,0.95+k*0.1,6.46,0.08,0.06,0.02,0x0a1420));ledW=ledW.concat(wl);
    chgM=new T3.Mesh(new T3.BoxGeometry(0.3,0.07,0.06),K.lambert({color:0xc8362b}));chgM.position.set(9.5,1.7,6.43);K.grp.add(chgM);B.plain.cyl(9.5,1.62,6.47,0.1,0.16,0x2a2c30);
    // the trash screen: slanted bars, a beam, and the mat of rubbish that builds up against it
    for(z=2.6;z<4.45;z+=0.16)B.plain.rod(7.6,-1.05,z,7.92,1.0,z,0.02,0x7a7f84,LAY.metal);B.plain.box(7.75,0.92,2.45,8.02,1.08,4.55,0x4a5058,LAY.metal);
    var tb=new H.Batch(),tr=H.rnd(3);for(k=0;k<26;k++)tb.blob(7.38+tr()*0.22,tr()*0.9,2.65+tr()*1.7,0.12+tr()*0.12,0.1+tr()*0.12,0.12+tr()*0.12,[0x2a2620,0x3a3428,0x1c1d20,0x4a4a44,0x6a6a5a][k%5],tr()*3);
    mat=tb.mesh(skinM(K));mat.castShadow=mat.receiveShadow=false;mat.position.y=-1.05;mat.scale.y=0.02;K.grp.add(mat);
    // the culvert the district's sewer comes in through, and its lamp
    B.plain.box(-0.6,-1.3,1.8,0.06,1.0,5.2,0x6a655c,LAY.rubble,0);K.black.box(0.06,-1.05,2.65,0.09,0.05,4.35,0);B.plain.box(-0.6,1.0,1.7,0.1,1.12,5.3,0x7a756a,LAY.stone);
    // the channel and the well have square concrete sides; railings round them
    [[0.5,2.25,7.5,2.5,-1.05],[8,2.25,21.5,2.5,-2.25],[0.5,4.5,7.5,4.75,-1.05],[8,4.5,21.5,4.75,-2.25],[21.5,2.25,21.75,4.75,-2.25]].forEach(function(q){B.plain.box(q[0],q[4],q[1],q[2],0.45,q[3],0x5e5c58,LAY.render,0)});
    railing(K,0.5,2.25,7.5,2.25,0.45);railing(K,0.5,4.75,7.5,4.75,0.45);railing(K,8,4.75,21.5,4.75,0.45);[[8,9.75],[11.25,13.75],[15.25,17.75],[19.25,21.5]].forEach(function(r){railing(K,r[0],2.25,r[1],2.25,0.45)});railing(K,21.75,2.5,21.75,4.5,0.45);
    // the skip for the screenings
    var sg=w.groundAt(4.75,6.25);var SKC=0x35683c;B.plain.box(3.75,sg+0.05,5.6,5.75,sg+0.2,6.9,SKC,LAY.metal);
    // its sides lean out toward the top, with ribs, a rolled rim and lifting lugs
    [5.55,6.95].forEach(function(z,i){var n=i?1:-1;B.plain.face([3.78,sg+0.08,z],[5.72,sg+0.08,z],[5.97,sg+1.42,z],[3.53,sg+1.42,z],0,0,n,SKC,LAY.metal);B.plain.face([3.78,sg+0.08,z-n*0.05],[5.72,sg+0.08,z-n*0.05],[5.97,sg+1.42,z-n*0.05],[3.53,sg+1.42,z-n*0.05],0,0,-n,sh(SKC,0.7),LAY.metal);[4.05,4.5,5.0,5.45].forEach(function(x){B.plain.box(x-0.035,sg+0.12,Math.min(z,z+n*0.05),x+0.035,sg+1.4,Math.max(z,z+n*0.05),sh(SKC,0.9),LAY.metal)});B.plain.box(3.5,sg+1.4,z-0.05,6.0,sg+1.47,z+0.05,sh(SKC,1.1),LAY.metal);[4.25,5.25].forEach(function(x){B.plain.rod(x,sg+1.1,z,x,sg+1.1,z+n*0.12,0.035,0x8a8f94,LAY.metal)})});
    [[3.78,3.53,-1],[5.72,5.97,1]].forEach(function(q){B.plain.face([q[0],sg+0.08,5.55],[q[0],sg+0.08,6.95],[q[1],sg+1.42,6.95],[q[1],sg+1.42,5.55],q[2],-0.18,0,SKC,LAY.metal);B.plain.face([q[0]-q[2]*0.05,sg+0.08,5.55],[q[0]-q[2]*0.05,sg+0.08,6.95],[q[1]-q[2]*0.05,sg+1.42,6.95],[q[1]-q[2]*0.05,sg+1.42,5.55],-q[2],0.18,0,sh(SKC,0.7),LAY.metal);B.plain.box(q[1]-0.05,sg+1.4,5.5,q[1]+0.05,sg+1.47,7.0,sh(SKC,1.1),LAY.metal)});
    for(k=0;k<7;k++)B.plain.blob(3.9+k*0.3,sg+1.0+(k%3)*0.08,6.0+(k%2)*0.4,0.34,0.2,0.3,[0x2a2620,0x3a3428,0x4a4a44][k%3],k,LAY.soil);for(k=0;k<9;k++)B.plain.rod(3.9+k*0.2,sg+1.05+(k%2)*0.1,5.8+(k%4)*0.25,4.2+k*0.2,sg+1.2+(k%3)*0.08,6.0+(k%3)*0.3,0.018,0x3a2e22,LAY.bark);
    // the generator in its bay: a yellow box with louvres, its control box, an exhaust; a work lamp on the bay wall
    var gy=w.groundAt(22.25,19.5);B.plain.box(21.02,gy+0.16,18.02,23.48,gy+2.3,20.98,0xd9a521,LAY.paint,0.03);B.plain.box(20.98,gy,17.98,23.52,gy+0.16,21.02,0x2a2d31,LAY.metal);B.plain.taper(20.96,gy+2.3,17.96,23.54,gy+2.42,21.04,0.96,0xc2951d,LAY.paint,0.02);
    // louvred vents on both long sides, doors with hinges and handles on the front, lifting eyes on the roof
    [[17.99,-1],[21.01,1]].forEach(function(q){[21.3,22.35].forEach(function(x){B.plain.box(x-0.03,gy+0.7,Math.min(q[0],q[0]-q[1]*0.03),x+0.83,gy+2.0,Math.max(q[0],q[0]-q[1]*0.03),0x4a3c14,LAY.paint,0);for(var v=0;v<12;v++)obox(B.plain,H,x+0.4,gy+0.78+v*0.103,q[0]+q[1]*0.005,0.8,0.012,0.09,q[1]*0.6,0,0,0xb8891a,LAY.paint);B.plain.box(x-0.05,gy+0.68,q[0]-0.02,x-0.01,gy+2.02,q[0]+0.02,0xb8891a);B.plain.box(x+0.81,gy+0.68,q[0]-0.02,x+0.85,gy+2.02,q[0]+0.02,0xb8891a)})});
    [18.12,19.92].forEach(function(z){B.plain.box(21.0,gy+0.3,z,21.03,gy+2.15,z+0.94,0xcf9c1f,LAY.paint);[0.5,1.75].forEach(function(v){B.plain.box(20.98,gy+v,z+0.02,21.01,gy+v+0.12,z+0.08,0x2a2d31)});B.plain.box(20.97,gy+1.15,z+0.8,21.01,gy+1.3,z+0.86,0x2a2d31,LAY.metal)});[[21.3,18.3],[23.2,18.3],[21.3,20.7],[23.2,20.7]].forEach(function(q){B.plain.put(new T3.TorusGeometry(0.06,0.016,6,14),q[0],gy+2.46,q[1],0x8a8f94,LAY.metal)});
    B.plain.box(20.86,gy+0.82,19.18,21.02,gy+1.42,19.82,0x2c3034,LAY.metal);ledGR=K.led(20.85,gy+1.3,19.34,0.02,0.07,0.07,0x062a0a);ledGS=K.led(20.85,gy+1.3,19.66,0.02,0.07,0.07,0x3a0604);
    B.plain.turn([[0.08,0],[0.08,0.2],[0.15,0.24],[0.15,0.62],[0.08,0.66],[0.08,0.9],[0.065,0.9],[0.065,0.7]],23.0,gy+2.4,19.0,0x4a4644,LAY.metal,18);paintSign(K,wideSign('STANDBY GENERATOR',512,96,'#d9a521','#1d1d1d'),22.25,gy+1.55,17.96,1.9,0.36,Math.PI);
    K.smoke(23.0,gy+3.35,19.0,function(){return N.gen.on});
    B.plain.rod(18.25,1.05,16.8,18.25,2.6,16.8,0.03,0x2b3036,LAY.metal,true);B.plain.box(18.3,2.4,16.62,18.6,2.68,16.98,0x23262a,LAY.metal);for(k=0;k<6;k++)B.plain.box(18.22,2.42,16.65+k*0.055,18.3,2.66,16.665+k*0.055,0x23262a,LAY.metal,0);G.box(18.6,2.43,16.66,18.62,2.65,16.94,0xeef4ff);
    // the south wall, with the gate by the dip
    var WB=0x5a463a;B.brick.box(0.5,-0.6,21.5,1.0,2.15,22,WB);B.brick.box(5.0,-0.6,21.5,24,2.15,22,WB);B.plain.box(0.45,2.15,21.45,1.05,2.25,22.05,0x8a8276,LAY.stone);B.plain.box(4.95,2.15,21.45,24,2.25,22.05,0x8a8276,LAY.stone);
    B.plain.box(0.9,-0.1,21.6,1.1,2.3,21.9,0x1f3a2c,LAY.metal);B.plain.box(4.9,-0.1,21.6,5.1,2.3,21.9,0x1f3a2c,LAY.metal);B.plain.box(1.1,0.1,21.7,4.9,0.16,21.8,0x1f3a2c,LAY.metal);B.plain.box(1.1,1.9,21.7,4.9,1.96,21.8,0x1f3a2c,LAY.metal);for(x=1.25;x<4.9;x+=0.16)B.plain.rod(x,0,21.75,x,2.0,21.75,0.014,0x1f3a2c,LAY.metal);
    // lights: the wall lamps round the yard (sodium), floods on the hall, the lamp by the screen (the real light), the work lamp,
    // the hall's high-bay lamps (on the panel's power) and its emergency light
    function wallLamp(x,y,z,nx,nz,px,pz,r){B.plain.taper(x-0.18,y-0.05,z-0.18,x+0.18,y+0.22,z+0.18,0.7,0x23262a,LAY.metal);G.box(x-0.14+nx*0.17,y-0.08,z-0.14+nz*0.17,x+0.14+nx*0.17,y-0.04,z+0.14+nz*0.17,0xffc77a);
      var o=K.lamp({x:x+nx*0.2,y:y-0.1,z:z+nz*0.2,col:SODIUM,r:r||4.4,px:px,pz:pz,halo:0.9,cone:1,rain:1,streak:1});yard.push(o);return o}
    wallLamp(8.5,2.6,21.3,0,-1,8.5,19.0);wallLamp(15.5,2.6,21.3,0,-1,15.5,19.0);wallLamp(0.7,2.6,12.0,1,0,2.6,12.0);
    var fl1=wallLamp(12.25,4.0,8.45,0,1,12.25,11.2,5.0),fl2=wallLamp(21.25,4.0,8.45,0,1,20.5,11.2,5.0);fl1.col=fl2.col=0xffb870;
    B.plain.rod(6.5,1.5,0.25,6.5,2.9,0.25,0.034,0x2b3036,LAY.metal,true);B.plain.taper(6.3,2.85,0.2,6.7,3.05,0.55,0.75,0x23262a,LAY.metal);G.box(6.34,2.82,0.24,6.66,2.85,0.51,0xeef4ff);
    var scrL=K.lamp({x:6.5,y:2.8,z:0.45,col:0xe6eefa,r:3.6,px:6.6,pz:3.2,pa:0.4,halo:0.7,rain:1,streak:1,sa:0.35});K.realLight(scrL,1.1,9);
    K.lamp({x:18.62,y:2.5,z:16.8,col:0xe6f0ff,r:3.2,rz:2.8,px:21.0,pz:19.0,pa:0.42,halo:0.6,rain:1,streak:1,cut:function(x){return x<18.5}});
    [10.75,15.0,19.25].forEach(function(x){B.plain.rod(x,4.65,4.0,x,4.42,4.0,0.014,0x4a5058,LAY.metal);B.plain.turn([[0.28,0],[0.29,0.01],[0.24,0.1],[0.12,0.2],[0.09,0.24],[0.09,0.34],[0.05,0.38],[0,0.38]],x,4.05,4.0,0x5a646e,LAY.metal,22);B.plain.turn([[0.275,0.005],[0.235,0.095],[0.115,0.19],[0,0.19]].reverse(),x,4.05,4.0,0xd8dcd8,LAY.paint,22);var o=K.lamp({x:x,y:4.0,z:4.0,col:0xdde8f5,r:4.2,a:1,on:0,pa:0.4,halo:0.8,streak:1,sa:0.4});o.tubeBox=[x-0.22,3.98,4.0-0.22,x+0.22,4.02,4.0+0.22];o.dl=Math.random()*1.2;high.push(o)});
    K.tubes(high);
    B.plain.box(10.85,3.05,7.18,11.15,3.2,7.3,0xdad8d0);G.box(10.88,3.02,7.2,11.12,3.05,7.28,0xd8ffe4);K.lamp({x:11.0,y:3.0,z:7.2,col:0xbfffd8,r:2.6,a:0.7,pa:0.3,halo:0.35,ha:0.5});
    K.gullies();K.manhole(gOf(w,'mh'))},
  traffic:function(){return 0.45},
  ev:function(K,e,api){var k=+e.slice(-1)+1;
    if(e==='drown'){api.toast(api.T('The water has reached the generator. It coughs and dies!'),4);api.sfx('night_splutter',1)}
    else if(e.indexOf('trip')===0){api.toast(api.T('Pump {n} has tripped: the screen is choked and the well ran low. Rake the screen, then start it again.',{n:k}),5);api.sfx('night_breaker',0.8)}
    else if(e.indexOf('wait')===0){var near=api.pl.z<10;if(near&&w.t-waitSaid>25){waitSaid=w.t;api.toast(api.T('Pump {n} stops to let the well fill. It starts again by itself.',{n:k}),3.5)}api.sfx('night_breaker',0.4)}
    else if(e.indexOf('resume')===0)api.sfx('night_motor',0.45)},
  update:function(K,dt,t,api){var k,P=N.pump;
    var ru=riv.material.uniforms;ru.uCam.value.copy(api.camera.position);ru.uFogF.value=api.scene.fog.far;ru.uFog.value.copy(api.scene.fog.color);
    // the pumps: motors shake while they run; their lamps (green running, amber waiting, red stopped), water out to the river
    for(k=0;k<3;k++){var p=P[k],run=p.on&&!p.wait,m=motors[k];m.position.x=10.5+k*4+(run?Math.sin(t*93+k)*0.0035:0);m.position.y=1.12+(run?Math.sin(t*71+k*2)*0.0025:0);
      var c=run?0x2aff5a:p.on?0xffb21a:N.power?0xff2a1a:0x2a0404;K.setLed(ledP[k],c);K.setLed(ledW[k],c===0x2a0404?0x1a1a1a:c);K.setLed(ledB[k],run?0x3aff6a:0x0c3a14);
      if(run&&p.flow>0.02){spO[k]+=dt*p.flow*40;var n=0;while(spO[k]>=1&&n++<3){spO[k]--;K.spray(10.5+k*4+(Math.random()-0.5)*0.15,1.72,-0.72,(Math.random()-0.5)*0.4,-0.4-Math.random()*0.6,-0.5-Math.random()*0.6,0.9)}}}
    K.setLed(ledM,0xff2a1a);K.setLed(ledG,N.gen.on?0x2aff5a:0x062a0a);K.setLed(ledPw,N.power?0xfff4d8:0x1a1a1a);K.setLed(ledGR,N.gen.on?0x2aff5a:0x062a0a);K.setLed(ledGS,N.gen.on?0x3a0604:0xff2a1a);
    for(k=0;k<5;k++)K.setLed(ledW[3+k],N.power&&N.wellD>0.25+k*0.22?0x6ab8ff:0x0a1420);
    chgM.rotation.z+=((N.chg?-Math.PI/2:0)-chgM.rotation.z)*Math.min(1,dt*10);
    mat.scale.y+=(Math.max(0.02,N.block)-mat.scale.y)*Math.min(1,dt*2);
    // the sewer coming in through the culvert
    if(N.qin>0.02){spC+=dt*N.qin*26;var n2=0;while(spC>=1&&n2++<4){spC--;K.spray(0.12,-0.75+Math.random()*0.6,2.8+Math.random()*1.4,1.4+Math.random()*1.4,Math.random()*0.5,(Math.random()-0.5)*0.4,0.6)}if(Math.random()<dt*3)api.ring(0.9,w.S.g[N.cul]+w.S.d[N.cul],3.5,1.4,0.8)}
    // the hall lamps come on with the panel's power, one by one
    if(N.power&&!wasP)highT=t;wasP=N.power;var ch=false;for(k=0;k<high.length;k++){var o=high[k],v=0;if(N.power){var a=t-highT-o.dl;v=a<0?0:a<0.6?(Math.sin(a*55+k)>0.3?1:0.15):1}if(v!==o.on){o.on=v;ch=true}}
    // dawn: the sky greys, then goes gold, as the station catches up (and the night wears on); the yard lamps go off
    var tk=smooth(60,330,w.t),pk=clamp((1.42-N.sew)/0.44,0,1),tg=clamp(0.45*tk+0.55*pk,0,1);if(tg>dawn)dawn=Math.min(tg,dawn+dt*0.05);
    envLerp(ENV.night_city,ENV.night_dawn,dawn,envO);api.mixEnv(envO,envO,0);
    var u=K.skyU,dk=dawn*dawn*(3-2*dawn);u.uZen.value.copy(sky0.zen).lerp(sky1.zen,dk);u.uHor.value.copy(sky0.hor).lerp(sky1.hor,dk);u.uCl.value.copy(sky0.cl).lerp(sky1.cl,dk);
    for(k=0;k<yard.length;k++){var y=yard[k],off=dawn>0.82+k*0.025?0:1;if(y.on!==off){y.on=off;ch=true}}glint.uOn.value=1-smooth(0.8,0.95,dawn);
    if(ch)K.relight()}})}


// ---------------------------------------------------------------- the night's skies (all the same keys, so they blend)
var SUND=[0.62,0.24,-0.62];
var ENV={
  night_city:{fog:0x0b0d13,zen:0x05070c,hor:0x2b1e15,sunC:0x000000,sunL:0xffc890,sun:0,hemi:0.8,hemiSky:0x4c5c82,hemiGnd:0x30281f,fogN:14,fogF:100,torch:0.75,day:0.13,dome:0,air:0.03,sunDir:SUND},
  night_carpark:{fog:0x0e1116,zen:0x05070c,hor:0x231a14,sunC:0x000000,sunL:0xffc890,sun:0,hemi:1.05,hemiSky:0x8696aa,hemiGnd:0x3c3a36,fogN:10,fogF:60,torch:0.45,day:0.24,dome:0,air:0.025,sunDir:SUND},
  night_station_dark:{fog:0x07080b,zen:0x05070c,hor:0x1a1510,sunC:0x000000,sunL:0xffc890,sun:0,hemi:0.42,hemiSky:0x3c4766,hemiGnd:0x1e1c1a,fogN:6,fogF:42,torch:1.15,day:0.08,dome:0,air:0.02,sunDir:SUND},
  night_station:{fog:0x12161c,zen:0x05070c,hor:0x2a2620,sunC:0x000000,sunL:0xffc890,sun:0,hemi:1.15,hemiSky:0xc6d2e0,hemiGnd:0x5a5854,fogN:12,fogF:70,torch:0.3,day:0.36,dome:0,air:0.02,sunDir:SUND},
  night_dawn:{fog:0x5c6270,zen:0x40587c,hor:0xd09868,sunC:0xffc890,sunL:0xffb878,sun:0.32,hemi:0.85,hemiSky:0x8c9cb8,hemiGnd:0x584a3e,fogN:24,fogF:170,torch:0,day:0.6,dome:0,air:0.03,sunDir:SUND}};
root.EWEnvs=root.EWEnvs||{};for(var ek in ENV)root.EWEnvs[ek]=ENV[ek];

// ---------------------------------------------------------------- sounds (made on the spot, like the game's own)
root.EWSfx=root.EWSfx||{};
var SFXN={
  night_lever:function(A,v){A.nz(0.12,'bandpass',1300+Math.random()*900,700,0.12*v,5)},                       // the lifter's keys scraping in the cover
  night_clank:function(A,v){A.tone(0.18,'sine',95,42,0.5*v);A.tone(0.9,'triangle',540,520,0.06*v,0.01);A.tone(0.7,'triangle',830,805,0.035*v,0.01);A.nz(0.25,'lowpass',1600,300,0.25*v)},
  night_roar:function(A,v){longNoise(A,4.2,'lowpass',1100,260,0.34*v,0.7,0.2);longNoise(A,3.4,'bandpass',520,190,0.18*v,1.6,0.15,0.1);A.tone(0.5,'sine',120,45,0.35*v)},
  night_burst:function(A,v){A.nz(0.9,'lowpass',3200,380,0.55*v);A.tone(0.45,'sine',90,34,0.5*v);longNoise(A,3.8,'bandpass',1500,700,0.22*v,1.1,0.08)},
  night_bung:function(A,v){A.tone(0.1,'sine',260,140,0.25*v);A.nz(0.12,'lowpass',900,200,0.22*v);A.tone(0.08,'square',180,110,0.03*v,0.05)},
  night_breaker:function(A,v){A.tone(0.03,'square',1500,900,0.07*v);A.nz(0.05,'highpass',3500,2600,0.22*v);A.tone(0.09,'sine',160,70,0.3*v)},
  night_diesel:function(A,v){for(var k=0;k<5;k++)A.tone(0.11,'sawtooth',64,48,0.07*v,k*0.15);                // the starter, then it catches
    A.tone(2.6,'sawtooth',33,46,0.11*v,0.8);A.tone(2.6,'square',66,92,0.025*v,0.8);longNoise(A,2.8,'lowpass',420,260,0.2*v,0.9,0.15,0.75)},
  night_motor:function(A,v){A.tone(1.8,'sawtooth',40,99,0.05*v);A.tone(1.8,'sine',200,495,0.03*v);longNoise(A,2.0,'lowpass',260,900,0.14*v,0.7,0.5)},
  night_train:function(A,v){longNoise(A,14,'lowpass',160,240,0.32*v,0.8,5);longNoise(A,12,'bandpass',1100,800,0.05*v,0.9,5,1.2);   // a rumble, and the wheels over the joints
    for(var k=0;k<11;k++){var d=3+k*0.82,g=(Math.sin(Math.PI*k/10)*0.16+0.03)*v;A.tone(0.07,'sine',85,48,g,d);A.tone(0.07,'sine',85,48,g*0.8,d+0.16)}},
  night_gush:function(A,v){A.nz(0.6,'lowpass',2800,600,0.42*v);longNoise(A,2.4,'bandpass',1600,950,0.2*v,1.0,0.05);A.tone(0.22,'sine',150,58,0.3*v)},
  night_car:function(A,v){longNoise(A,3.4,'highpass',2600,1700,0.07*v,0.7,1.5);longNoise(A,3.4,'bandpass',420,170,0.06*v,1.0,1.5)},   // tyres on a wet road, somewhere near
  night_flick:function(A,v){A.tone(0.03,'triangle',2300,1900,0.025*v);A.tone(0.18,'square',100,100,0.012*v,0.03);A.nz(0.04,'highpass',4200,3800,0.04*v)},
  night_beep:function(A,v){A.tone(0.09,'square',1760,1760,0.03*v);A.tone(0.09,'square',1760,1760,0.03*v,0.16)},
  night_splutter:function(A,v){for(var k=0;k<3;k++)A.tone(0.16,'sawtooth',46,30,0.1*v,k*0.32);A.nz(0.3,'lowpass',600,120,0.2*v);longNoise(A,1.6,'highpass',2200,1400,0.06*v,0.7,0.05,1.0)}};
for(var sk in SFXN)root.EWSfx[sk]=SFXN[sk];

// ---------------------------------------------------------------- blocks, rubbish and the tools in your hands (browser only)
// a parked car (carkit.js), a different body for each bay; its front faces the aisle
var CARS=['hatch','sedan','suv','compact','exec'];
function carKind(B,b,H){var w=b.x1-b.x0,l=b.z1-b.z0,mz=(b.z0+b.z1)/2,n=Math.abs(Math.round(b.x0*3+b.z0*5))%5;
  H.car(B,{kind:CARS[n],L:l-0.1,W:Math.min(1.86,w-0.14),paint:'#'+('00000'+b.col.toString(16)).slice(-6)},(b.x0+b.x1)/2,b.y0+0.6,mz,mz>13?Math.PI:0)}
if(root.EWLook){(function(LK){
  ['night_none','night_viaduct','night_terrace'].forEach(function(n){LK.kind(n,function(){})});   // drawn by the jobs' looks
  LK.kind('night_conc',function(B,b,H){B.plain.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,b.col,LAY.render,0);B.plain.box(b.x0-0.03,b.y1,b.z0-0.03,b.x1+0.03,b.y1+0.06,b.z1+0.03,H.shade(b.col,1.15),LAY.render)});
  LK.kind('night_brick',function(B,b){B.brick.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,b.col);if(b.y1-b.y0-0.6<3)B.plain.box(b.x0-0.04,b.y1,b.z0-0.04,b.x1+0.04,b.y1+0.08,b.z1+0.04,0x8a8276,LAY.stone)});
  LK.kind('night_col',function(B,b){var gy=b.y0+0.6;B.plain.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,b.col,LAY.render,0.04);for(var k=0;k<4;k++)B.plain.box(b.x0-0.006,gy+k*0.2,b.z0-0.006,b.x1+0.006,gy+k*0.2+0.2,b.z1+0.006,k%2?0x1c1d20:0xd8b22c,LAY.render,0.04)});
  LK.kind('night_car',carKind);
  // 7: bottles (green, brown, clear, blue), lying on their sides; 8: plastic bags, crumpled, floating low
  LK.debrisKind(7,{geo:function(){var T3=root.THREE,pts=[[0,0],[0.033,0],[0.035,0.012],[0.035,0.13],[0.03,0.152],[0.013,0.18],[0.012,0.215],[0.014,0.222],[0,0.222]].map(function(p){return new T3.Vector2(p[0],p[1])});
    var g=new T3.LatheGeometry(pts,LK.H.K.hi?18:8);g.translate(0,-0.111,0);g.rotateZ(Math.PI/2);g.computeVertexNormals();return g},cols:[0x2f6a3a,0x6a3f1c,0xb8c8c0,0x2a4f7a,0x3a7a44],lift:0.035,scale:1,shadow:true});
  LK.debrisKind(8,{geo:function(){var g=new root.THREE.IcosahedronGeometry(0.2,LK.H.K.hi?4:1),p=g.attributes.position;for(var i=0;i<p.count;i++){var x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+0.16*Math.sin(x*41+z*23)+0.1*Math.sin(y*37+x*17)+0.05*Math.sin(x*93-z*71)+0.03*Math.abs(Math.sin(z*120+x*60+y*50));p.setXYZ(i,x*n,y*n*0.38,z*n*0.8)}g.computeVertexNormals();return g},
    cols:[0xe8e6e0,0x1e1f22,0x2f5a9a,0xd8d0b8],lift:0.03,scale:1,shadow:true});
  // the lifter: a bar on a long handle with a key hanging from each end; the bungs: a black rubber plug with a T handle
  LK.toolModel('night_lifter',function(k){return k.pole(function(h){h.add(k.box(0.46,0.03,0.03,k.steel,0,0,0));[-0.19,0.19].forEach(function(x){h.add(k.box(0.025,0.16,0.025,k.steel,x,-0.08,0));h.add(k.box(0.07,0.025,0.025,k.steel,x+(x<0?0.02:-0.02),-0.16,0))})},1.0)});
  LK.toolModel('night_bung',function(k){return k.carry(function(o){o.add(new k.THREE.Mesh(new k.THREE.CylinderGeometry(0.1,0.075,0.09,14),k.L(0x1a1a1c)));o.add(k.box(0.03,0.09,0.03,k.dark,0,0.09,0));o.add(k.box(0.15,0.028,0.028,k.dark,0,0.14,0));o.userData.hy=0.14},0.3,-0.5,-0.62)});
})(root.EWLook)}

// ---------------------------------------------------------------- Spanish (place names and the signs painted in the world stay in English)
if(root.BackRoomLang){var ES={
  // the story
  'Night Shift':'Turno noche',
  'A wet night in the city, and the water board is short of a crew. Rain, manholes, and a sewer that pushes back.':'Una noche de lluvia en la ciudad, y a la empresa de aguas le falta una cuadrilla. Lluvia, tapas de cloaca y una cloaca que devuelve el agua.',
  'The water board in Brackwater has called in every crew it can find. It has been raining since teatime, the sewers are full, and the night has only just started. You will be lent the lifters and bungs. Work fast between showers.':'La empresa de aguas de Brackwater llamó a todas las cuadrillas que pudo encontrar. Llueve desde la merienda, las cloacas están llenas y la noche recién empieza. Te van a prestar los levantatapas y los tapones. Trabaja rápido entre chaparrón y chaparrón.',
  'The pumps at Ferry Lane are carrying the district\'s water out to the river, and the streets are draining. The sky over the city is going grey, then gold. The night shift is over.':'Las bombas de Ferry Lane llevan el agua del barrio al río, y las calles se van secando. El cielo sobre la ciudad se pone gris, y después dorado. Terminó el turno noche.',
  // rain
  'Downpour':'Aguacero','Rain':'Lluvia','Drizzle':'Llovizna','moments':'unos instantes',
  'easing in {t}':'afloja en {t}','heavier in {t}':'arrecia en {t}','stops in {t}':'para en {t}','Dry spell':'Escampa','rain in {t}':'lluvia en {t}',
  'Rain stopped · run-off':'Paró de llover · aún escurre','The rain has stopped':'Paró de llover',
  'Let the rain ease':'Espera a que afloje la lluvia','It has stopped.':'Ya paró.',
  'The last of it. Nothing can finish while it falls.':'Es lo último. Nada puede terminar mientras llueva.',
  'Nothing can finish while it falls. It comes and goes.':'Nada puede terminar mientras llueva. Viene y va.',
  'Dry for now. More is on the way.':'Por ahora no llueve. Viene más.',
  // manholes, the lifter and the bungs
  'It bursts up out of the shaft! The sewer is full to the brim. Put the cover back on.':'¡Sale a borbotones del pozo! La cloaca está llena hasta el tope. Vuelve a poner la tapa.',
  'Cover back on.':'Tapa puesta.','drop the cover back on':'volver a poner la tapa','lift the manhole cover':'levantar la tapa de la cloaca',
  'A heavy iron cover. It needs the manhole lifter.':'Una tapa pesada de hierro. Hace falta el levantatapas.',
  'Gully bungs':'Tapones de boca de tormenta',
  'Lent by the water board: rubber bungs that seal a gully. Pull one out to use it again.':'Prestados por la empresa de aguas: tapones de goma que sellan una boca de tormenta. Saca uno para volver a usarlo.',
  'Click: seal the gully in front of you · Right click: pull a bung out':'Clic: sellar la boca de tormenta que tienes delante · Clic derecho: sacar un tapón',
  'Use: seal a gully · Alt: pull a bung out':'Usar: sellar una boca de tormenta · Alt: sacar un tapón',
  'Point it at a gully to seal it.':'Apúntalo a una boca de tormenta para sellarla.','That gully has no bung in it.':'Esa boca de tormenta no tiene tapón.',
  'Bung pulled out.':'Tapón afuera.','That gully is already sealed.':'Esa boca de tormenta ya está sellada.',
  'No bungs left. Pull one out to use it again.':'No quedan tapones. Saca uno para volver a usarlo.',
  'Sealed. It has stopped fountaining.':'Sellada. Ya no sale agua a borbotones.','Gully sealed.':'Boca de tormenta sellada.',
  'Manhole lifter':'Levantatapas',
  'Lent by the water board: two keys on a bar, for lifting a manhole cover and putting it back.':'Prestado por la empresa de aguas: dos llaves en una barra, para levantar una tapa de cloaca y volver a ponerla.',
  'Hold click on a manhole cover to lift it or put it back':'Mantén el clic sobre una tapa de cloaca para levantarla o volver a ponerla',
  'Hold Use on a manhole cover':'Mantén Usar sobre una tapa de cloaca','Stand over a manhole cover and hold.':'Párate sobre una tapa de cloaca y mantén apretado.',
  // Arches Road
  'Street under the railway':'Calle bajo el ferrocarril',
  'Rain is still coming down on the street under the railway arches, and its low end has turned into a pond.':'Sigue lloviendo sobre la calle bajo los arcos del ferrocarril, y su parte más baja se volvió una laguna.',
  'The road dips here under the streetlight, and there is no gully at the bottom. Only a manhole cover.':'La calle se hunde aquí bajo el farol, y abajo no hay ninguna boca de tormenta. Solo una tapa de cloaca.',
  'Rain off the railway is pouring out of this downpipe.':'El agua de lluvia de las vías sale a chorros por este caño de bajada.',
  'Rainwater is running down the hill into this street.':'El agua de lluvia baja por la cuesta hasta esta calle.',
  'Give the low point a way into the sewer':'Dale al punto más bajo una salida a la cloaca','Cover off. The street is pouring into it.':'Sin tapa. La calle se vuelca adentro.',
  'The dip under the streetlight has no gully, only a manhole.':'La hondonada bajo el farol no tiene boca de tormenta, solo una tapa de cloaca.',
  'Rake the litter off the gullies by the kerbs':'Rastrilla la basura de las bocas de tormenta junto al cordón',
  'No gully in the dip. Lift the manhole cover: lifter, key {k}':'No hay boca de tormenta en la hondonada. Levanta la tapa de la cloaca: levantatapas, tecla {k}',
  'No gully in the dip. Lift the manhole cover with the lifter':'No hay boca de tormenta en la hondonada. Levanta la tapa de la cloaca con el levantatapas',
  'The job can finish once the rain stops':'El trabajo puede terminar cuando pare de llover',
  // Level Minus One
  'Underground car park':'Estacionamiento subterráneo',
  'Rain off the street is running down the ramp into the car park, and the lowest bays are under water.':'La lluvia de la calle baja por la rampa hasta el estacionamiento, y los lugares más bajos están bajo el agua.',
  'switch the ramp sockets off':'cortar los enchufes de la rampa','reset the tripped breaker':'rearmar la térmica que saltó',
  'Breaker reset. The socket by the ramp is live.':'Térmica rearmada. El enchufe junto a la rampa tiene corriente.','Ramp sockets off.':'Enchufes de la rampa cortados.',
  'Rainwater off the street is pouring down the ramp.':'El agua de lluvia de la calle baja a chorros por la rampa.',
  'The lowest bays. Everything that comes down the ramp ends up here.':'Los lugares más bajos. Todo lo que baja por la rampa termina aquí.',
  'A sump pit at the foot of the ramp. Its own pump has gone away for repair.':'Un pozo de bombeo al pie de la rampa. Su bomba se la llevaron a reparar.',
  'A street gully at the top of the ramp. Water that gets in here is gone.':'Una boca de tormenta arriba de la rampa. El agua que entra aquí se va.',
  'A fuse box for the ramp sockets. One breaker has tripped.':'Un tablero para los enchufes de la rampa. Saltó una térmica.',
  'Street water on the ramp':'Agua de la calle en la rampa',
  'Keep the street water off the ramp':'Que el agua de la calle no baje por la rampa','It pours in at the top, off the street.':'Entra por arriba, desde la calle.','Nothing is coming down it now.':'Ya no baja nada.',
  'Get power to the socket by the ramp':'Dale corriente al enchufe junto a la rampa','Breaker reset. It is live.':'Térmica rearmada. Tiene corriente.',
  'It is dead. Its breaker has tripped somewhere.':'No tiene corriente. Saltó su térmica en algún lado.',
  'The second pump catches. The hose at the top of the ramp runs full!':'¡La segunda bomba se ceba! La manguera de arriba de la rampa corre llena.',
  // Canal Street Station
  'Underground station':'Estación subterránea',
  'Rain is pouring down the steps into the station, and the sewer under the street is so full that the drains are pushing water up.':'La lluvia baja a chorros por la escalera hasta la estación, y la cloaca bajo la calle está tan llena que los desagües empujan el agua hacia arriba.',
  'switch breaker {n} off':'bajar la térmica {n}','switch breaker {n} on':'subir la térmica {n}',
  'Water is bubbling up out of the gullies in the street. The sewer under it must be full to the brim.':'Sale agua a borbotones de las bocas de tormenta de la calle. La cloaca de abajo debe estar llena hasta el tope.',
  'Everything that runs off the street comes down these steps.':'Todo lo que escurre de la calle baja por esta escalera.',
  'This floor gully is pushing sewer water up into the station.':'Esta rejilla del piso está metiendo agua de la cloaca en la estación.',
  'The station fuse board. The labels have worn off.':'El tablero eléctrico de la estación. Las etiquetas se borraron.',
  'The sump at the end of the track. Its pumps are not running.':'El pozo al final de la vía. Sus bombas no andan.',
  'The manhole cover is rattling. Something is pushing up hard underneath it.':'La tapa de la cloaca traquetea. Algo empuja fuerte desde abajo.',
  'Sewer full':'Cloaca llena',
  'Get the station sump pumps running':'Haz andar las bombas del pozo de la estación','Running.':'Andando.','They have no power. Try the fuse board.':'No tienen corriente. Prueba el tablero.',
  'Stop the floor gullies pushing water in':'Que las rejillas del piso dejen de meter agua','{n} still fountaining. A bung seals one.':'Quedan {n} echando agua. Un tapón sella cada una.','Sealed.':'Selladas.',
  'Keep the street water out of the station':'Que el agua de la calle no entre en la estación','It runs down the steps.':'Baja por la escalera.','Nothing is coming down the steps now.':'Ya no baja nada por la escalera.',
  'The adverts in the ticket hall light up.':'Se encienden los carteles del hall de boletería.','A fan starts up somewhere in the ceiling.':'Arranca un ventilador en algún lado del techo.',
  'The platform lights flicker on, and the sump pumps start!':'¡Parpadean y se encienden las luces del andén, y arrancan las bombas del pozo!','The ticket gates beep and reset.':'Los molinetes pitan y se reinician.',
  'Breaker {n} off.':'Térmica {n} bajada.','The sewer has room again. The gullies are draining.':'La cloaca vuelve a tener lugar. Las rejillas desagotan.',
  // Ferry Lane Pumping Station
  'The district\'s pumping station':'La estación de bombeo del barrio',
  'The pumping station that drains this whole district has stopped. Until it runs again, the sewer has nowhere to go, and neither does the rain.':'Se paró la estación de bombeo que desagota todo el barrio. Hasta que vuelva a andar, la cloaca no tiene adónde ir, y la lluvia tampoco.',
  'stop the generator':'parar el generador','start the generator':'arrancar el generador',
  'switch the panel back to the mains':'volver a pasar el tablero a la red','switch the panel over to the generator':'pasar el tablero al generador',
  'stop pump {n}':'parar la bomba {n}','start pump {n}':'arrancar la bomba {n}','rake the screen clean':'limpiar la reja con el rastrillo',
  'Rubbish is piling up on the screen. It needs the rake.':'Se acumula basura en la reja. Hace falta el rastrillo.',
  'The trash screen. Everything the sewer carries in gets caught on its bars before the pumps.':'La reja de basura. Todo lo que trae la cloaca queda atrapado en sus barrotes antes de las bombas.',
  'The standby generator, in a bay lower than the yard. If water gets in there, it drowns. The bay has a small drain of its own, out to the river.':'El generador de reserva, en un recinto más bajo que el patio. Si le entra agua, se ahoga. El recinto tiene un desagüe chico propio, que da al río.',
  'The pump panel. Its lights are all out.':'El tablero de las bombas. Tiene todas las luces apagadas.',
  'The yard dips here by the gate. There is a manhole, but no gully.':'El patio se hunde aquí junto al portón. Hay una tapa de cloaca, pero ninguna boca de tormenta.',
  'The culvert that brings in the whole district\'s sewer.':'El conducto que trae la cloaca de todo el barrio.',
  'The generator has drowned':'El generador se ahogó','Trash screen {p}% blocked':'Reja tapada al {p}%','Sewer {p}% full':'Cloaca al {p}%',
  'Start the generator, and keep it dry':'Arranca el generador y mantenlo seco',
  'It is standing in water. Get the water away from it, then start it.':'Está metido en el agua. Saca el agua de alrededor y después arráncalo.',
  'It is in its bay in the corner of the yard.':'Está en su recinto, en la esquina del patio.',
  'Switch the pump panel over to the generator':'Pasa el tablero de las bombas al generador','The panel is lit.':'El tablero está encendido.',
  'Switched over, but the generator is not running.':'Ya está pasado, pero el generador no anda.','It is still switched to the mains, and the mains are off.':'Sigue conectado a la red, y la red está cortada.',
  'Start the pumps in order: 1, 2, 3':'Arranca las bombas en orden: 1, 2, 3','Pump {n} is waiting for the well to fill.':'La bomba {n} espera a que se llene el pozo.','{n} of 3 running.':'{n} de 3 andando.',
  'Keep the trash screen clear':'Mantén limpia la reja de basura','{p}% blocked.':'Tapada al {p}%.',
  'Get the sewer below full':'Baja la cloaca por debajo del tope','Sewer {p}% full.':'Cloaca al {p}%.',
  'Drain the dip by the gate':'Desagota la hondonada junto al portón','The sewer is still pushing up through it.':'La cloaca todavía empuja agua hacia arriba por ahí.',
  'Cover off. It is draining.':'Sin tapa. Está desagotando.','A manhole, and no gully.':'Una tapa de cloaca, y ninguna boca de tormenta.',
  'Screen clear: {n} pieces lifted into the skip.':'Reja limpia: {n} pedazos al contenedor.','The screen is clear.':'La reja está limpia.','Generator off.':'Generador apagado.',
  'It is standing in water. It will not start until the water is away from it.':'Está metido en el agua. No va a arrancar hasta que le saquen el agua de alrededor.',
  'The generator catches and settles into a roar. The panel lights up.':'El generador arranca y se queda rugiendo. El tablero se enciende.','The generator catches and settles into a roar.':'El generador arranca y se queda rugiendo.',
  'Back on the mains. The panel goes dark.':'De vuelta a la red. El tablero se apaga.','Switched over. The panel lights up.':'Pasado al generador. El tablero se enciende.',
  'Pump {n} stopped.':'Bomba {n} parada.','The panel is dead: the generator is not running.':'El tablero no tiene corriente: el generador no anda.',
  'The panel is dead. It is switched to the mains, and the mains are off.':'El tablero no tiene corriente. Está conectado a la red, y la red está cortada.',
  'Pump {n} will not start before pump {m}.':'La bomba {n} no arranca antes que la bomba {m}.','Pump {n} will not start until pump {m} has settled.':'La bomba {n} no arranca hasta que la bomba {m} se estabilice.',
  'The wet well is too low for another pump. Clear the screen first.':'El pozo de bombeo está demasiado bajo para otra bomba. Primero limpia la reja.','Pump {n} running.':'Bomba {n} andando.',
  'The water has reached the generator. It coughs and dies!':'¡El agua llegó al generador! Tose y se apaga.',
  'Pump {n} has tripped: the screen is choked and the well ran low. Rake the screen, then start it again.':'Saltó la bomba {n}: la reja está tapada y el pozo quedó bajo. Limpia la reja y vuelve a arrancarla.',
  'Pump {n} stops to let the well fill. It starts again by itself.':'La bomba {n} se detiene hasta que se llene el pozo. Vuelve a arrancar sola.'};
  root.BackRoomLang.add(ES)}


// node: what the bot needs to work the bungs
root.EWTools.night_bung.set=bungSet;root.EWTools.night_bung.near=bungTarget;
})(typeof window!=='undefined'?window:global);
