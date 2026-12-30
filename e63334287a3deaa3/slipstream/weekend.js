/* Slipstream: the Grand Prix weekend and the Championship (README: Slipstream, "Grand Prix weekend and Championship").
 * Single player only. index.html fetches this file when one of the two is opened and hands it the game's internals (G);
 * it calls back through GP.*, always behind `if(race.gp)`, so no other race loads, runs or draws any of it.
 *
 *   Qualifying  two timed laps on your own with a rolling start and DRS open everywhere. The 21 other times are worked out
 *               from a real lap: one bot is driven round the circuit, unseen, at three skill levels (simLap), each driver's
 *               time is read off that curve at their own skill, and a little is added for the day (botTimes).
 *   Race        the game's ordinary race from that grid, plus a held start with a jump-start penalty, blue and yellow flags
 *               and, in races of TY_LAPS laps or more, tyres that wear and one compulsory stop.
 *   Season      5, 10 or all circuits, points, both tables, a champion. Saved as `ss:season` (see loadSeason).
 *
 * Nothing here sets a leaderboard time, a ghost or a rating: tyres change the grip, so the times can't be compared.
 */
window.SlipstreamWeekend=function(G){
'use strict';
const {$,T,THREE,TRACKS,TEAMS,DRIVERS,SEATS,DIFF,PACE,KB,store,esc,fmtTime,clamp,lerp,angDiff,posAt,toast,banner,hint,beep,lin}=G;
const rnd=(a,b)=>a+Math.random()*(b-a),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const PTS=[25,18,15,12,10,8,6,4,2,1];
const LAPS=[3,5,10,15],TY_LAPS=10,Q_LAPS=2,JUMP_PEN=5,STOP_PEN=30;
// the circuits of a shorter season, in the order of the calendar
const SHORT={5:['au-1953','mc-1929','gb-1948','it-1922','ae-2009'],10:['au-1953','bh-2002','us-2022','mc-1929','gb-1948','be-1925','it-1922','sg-2008','br-1940','ae-2009']};
const calendar=n=>(SHORT[n]||TRACKS.map(t=>t.id)).filter(id=>TRACKS.some(t=>t.id===id));
const trackOf=id=>Math.max(0,TRACKS.findIndex(t=>t.id===id));

// =====================================================================
//  Tyres. g: grip when new, as a share of the car's usual grip; life: the share of the race distance after which they are
//  spent (from there they fall away fast). Index 0 to 2 is also the colour of the line on the tyre (BAND in index.html).
// =====================================================================
const TY=[{k:'H',n:'Hard',col:'#f2f2f2',g:.982,life:.86},{k:'M',n:'Medium',col:'#ffd21f',g:1,life:.62},{k:'S',n:'Soft',col:'#ff4a4a',g:1.018,life:.44}];
const tyreName=(k,short)=>T('tyre: '+(short?TY[k].k:TY[k].n)).replace('tyre: ','');   // 'Hard' is also a bot level, with another word in Spanish
const FADE=.05,CLIFF=.3;
function setGrip(c){const y=c.ty,q=TY[y.c];c.tg=q.g*(1-FADE*Math.pow(Math.min(1,y.w),1.4)-Math.min(.22,CLIFF*Math.max(0,y.w-1)))}
function fit(c,k){ // new tyres: the numbers, and the colour on the wheels
  c.ty.c=k;c.ty.w=0;c.ty.laps=0;c.ty.used.push(k);setGrip(c);
  c.band=k;const m=c.mesh;if(m){m.band=k;if(!m.blank)m.wheels.forEach((w,i)=>{w.geometry=G.wheelGeo(i<2?1:0,k,i%2+1,m.far)})}
}
function wear(c,dt){
  if(c.v<1)return;const y=c.ty,q=TY[y.c],s=Math.abs(c.steer);
  // cornering and braking hard wear them faster, a slide off the road faster still; about 1 on average for a clean lap
  y.w+=c.v*dt/(q.life*G.race.laps*G.track.L)*(.89+.66*s*s+.6*c.brk+(c.surf>=2?.7:0));setGrip(c);
}
const wearPct=c=>Math.max(0,Math.round(100-c.ty.w*100));
const stopped=c=>new Set(c.ty.used).size>1;                       // the rule: two different kinds of tyre in the race
// the compound for what is left of the race: the fastest one that lasts, never the one already on until the rule is met
function nextTyre(c,left){
  const must=!stopped(c);let best=-1;
  for(const k of [2,1,0]){if(must&&k===c.ty.c)continue;best=k;if(TY[k].life*1.06>=left)break}
  return best;
}

// =====================================================================
//  The pit lane. The garages (scenery.js) stand 9 m behind the barrier on the infield side of the start straight, so the
//  lane leaves the road 330 m before the line, runs along the inside of the barrier, goes through a gap in it, past the
//  garages and back. Cars in it are driven here, along a fixed path, with no contact; the time lost is the 80 km/h limit.
//  A circuit with no garages (Monaco's start is one long bend) has its boxes along the barrier instead.
//  Everything is measured in metres from the line (u, below zero before it).
// =====================================================================
const LIMIT=80/3.6,U_IN=-330,U_LIM=-262,U_LIM2=62;
function pitOf(){
  const T0=G.track;if(T0.pit)return T0.pit;
  const L=T0.L,N=T0.N,sd=G.world.inSide,HW=G.HALF_W;
  const wAt=u=>{const i=((Math.round(u/T0.ds)%N)+N)%N;return sd>0?T0.WP[i]:T0.WN[i]};
  let out=150;for(const t of T0.turns){const u=t*T0.ds;if(u>75&&u<190){out=clamp(u-34,95,150);break}}
  const run=u=>sd*Math.min(HW+8,wAt(u)-(T0.def.street?1.75:2.4)),edge=sd*(HW-1.7),A=[];
  const g=posAt(-60,sd*(wAt(-60)+9)),ux=Math.cos(g.h),uz=Math.sin(g.h),nx=-uz*sd,nz=ux*sd,inFront=(x,d)=>({x:g.x+ux*x-nx*d,z:g.z+uz*x-nz*d});
  const has=!!T0.garages;
  out=Math.round(out);
  for(let u=U_IN;u<=out;u=u<out&&u+(has&&u>=-136&&u<=16?8:7)>out-4?out:u+(has&&u>=-136&&u<=16?8:7)){
    if(has&&u>-140&&u<20)A.push(Object.assign({u},inFront(u+60,6.3)));
    else if(has&&(u>-186&&u<=-140||u>=20&&u<64))continue;            // through the gap: the curve joins the two
    else{const q=u<-262?smooth(U_IN,-268,u):u>out-60?1-smooth(out-60,out,u):1,p=posAt(u,lerp(edge,run(u),q));A.push({u,x:p.x,z:p.z})}
  }
  // a smooth curve through those points, a sample a metre
  const M=out-U_IN,X=new Float32Array(M+1),Z=new Float32Array(M+1),H=new Float32Array(M+1);let k=0;
  for(let i=0;i<=M;i++){
    const u=U_IN+i;while(k<A.length-2&&A[k+1].u<u)k++;
    const a=A[k],b=A[k+1],p=A[Math.max(0,k-1)],q=A[Math.min(A.length-1,k+2)],h=b.u-a.u,t=clamp((u-a.u)/h,0,1),t2=t*t,t3=t2*t;
    const m=(f)=>{const m0=(b[f]-p[f])/Math.max(1,b.u-p.u)*h,m1=(q[f]-a[f])/Math.max(1,q.u-a.u)*h;return (2*t3-3*t2+1)*a[f]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[f]+(t3-t2)*m1};
    X[i]=m('x');Z[i]=m('z');
  }
  // two passes of averaging take the corners off the way in and out of the gap
  for(let n=0;n<2;n++)for(const F of [X,Z]){const o=F.slice();for(let i=1;i<M;i++){const r=Math.min(9,i,M-i);let a=0;for(let j=i-r;j<=i+r;j++)a+=o[j];F[i]=a/(2*r+1)}}
  for(let i=0;i<=M;i++){const a=Math.max(0,i-1),b=Math.min(M,i+1);H[i]=Math.atan2(Z[b]-Z[a],X[b]-X[a])}
  // each team's box; the two cars of a team stop nose to tail in it
  const box=seat=>-60+(-66+(seat>>1)*13.2)+(seat&1?-3.3:3.3);
  return T0.pit={sd,out,X,Z,H,M,box,has,slide:has?3.9:0,front:inFront,wAt};
}
function pitPoint(P,u){const f=clamp(u-U_IN,0,P.M-.001),i=Math.floor(f),t=f-i,h=P.H[i]+angDiff(P.H[i+1],P.H[i])*t;return {x:lerp(P.X[i],P.X[i+1],t),z:lerp(P.Z[i],P.Z[i+1],t),h}}
function pitIn(c,t){
  const P=pitOf(),L=G.track.L,line=(Math.floor(c.P/L)+1)*L,u=c.P-line,p=pitPoint(P,u);
  if(c.ex)G.judgeEx(c,c.ex);
  const left=(G.race.laps*L-line)/(G.race.laps*L),k=c.next!=null?c.next:nextTyre(c,left);
  c.pit={P,line,u,v:Math.max(12,c.v),box:P.box(c.seat),dx:c.x-p.x,dz:c.z-p.z,dh:angDiff(c.h,p.h),k,t0:t,ph:0,
    wait:rnd(2.1,2.9)+(Math.random()<.05?rnd(1.5,3.5):0)};              // now and then a wheel sticks
  c.box=false;c.next=null;c.boost=false;c.drsOpen=false;c.slip=0;c.offTrack=false;c.stuck=0;c.blue=0;
  if(c===G.race.me){const m=T('Your crew has the car until the pit exit');if(G.touch)hint(m,3000);else banner(T('PIT LANE')+'<small>'+esc(m)+'</small>',2600);beep(700,.12,.16)}
}
function pitStep(c,dt,t){
  const p=c.pit,P=p.P,u=p.u;let v=p.v;
  if(p.ph===1){ // on the jacks
    v=0;p.wait-=dt;if(p.wait<=0){p.ph=2;fit(c,p.k);c.ty.stops++;c.ty.out=t;if(c===G.race.me){beep(990,.14,.2);toast(T('Pit stop {t} s · {c} tyres on',{t:p.still.toFixed(1),c:tyreName(p.k)}),'drs')}}
  }else{
    // what the driver may do here: brake for the limit, hold it, stop on the marks, go again after the exit line
    let top=u<U_LIM?Math.sqrt(LIMIT*LIMIT+2*40*(U_LIM-u)):u<U_LIM2?LIMIT:Math.min(78,G.track.VT[Math.round(((u%G.track.L)+G.track.L)%G.track.L/G.track.ds)%G.track.N]*.97);
    if(p.ph===0&&u<p.box)top=Math.min(top,Math.sqrt(2*11*Math.max(0,p.box-u))+.25);
    v=v>top?Math.max(top,v-44*dt):Math.min(top,v+(v<LIMIT+1?11:15*(1-v*v/8500))*dt);
    c.brk=v<p.v-.02?1:0;c.thr=v>p.v?1:.2;
    p.u+=v*dt;
    if(p.ph===0&&p.u>=p.box-.12){p.ph=1;p.still=p.wait;v=0}
  }
  p.v=v;c.v=v;
  const q=pitPoint(P,p.u),blend=1-smooth(U_IN,U_IN+62,p.u),side=P.slide*Math.max(0,1-smooth(0,13,Math.abs(p.u-p.box))),lx=-Math.sin(q.h)*P.sd,lz=Math.cos(q.h)*P.sd;
  c.x=q.x+p.dx*blend+lx*side;c.z=q.z+p.dz*blend+lz*side;c.h=q.h+p.dh*blend;c.steer=0;
  c.P=p.line+p.u;c.s=((c.P%G.track.L)+G.track.L)%G.track.L;c.idx=Math.round(c.s/G.track.ds)%G.track.N;
  c.lat=(c.x-G.track.X[c.idx])*G.track.NX[c.idx]+(c.z-G.track.Z[c.idx])*G.track.NZ[c.idx];c.surf=0;
  c.ers=Math.min(1,c.ers+.03*dt);
  if(p.u>=P.out){ // the car is the driver's again
    c.pit=null;c.freeT=t+1.6;c.ai.off=c.lat-G.track.RL[c.idx];c.ai.tgt=0;c.ai.hold=0;c.drsPrevP=c.P;c.lost=t-p.t0;
    G.trackUpdate(c);if(c===G.race.me)hint(T('Back on the track: the car is yours'),1800);
  }
}
// what it looks like: a strip of asphalt with white edges, the apron in front of the garages, a line at each end of the
// speed limit and a box in each team's colours. One mesh, plus a gap cut in the barrier and its fence.
let lane=null;
function laneMesh(P){
  const pos=[],col=[],C=c=>{const k=lin(c);return [k.r,k.g,k.b]},road=C(G.track.def.sky==='night'?'#4c4e55':'#5b5e65'),white=C('#eef0f2');
  const quad=(a,b,c,d,y,k)=>{for(const p of [a,b,c,b,d,c]){pos.push(p[0],y,p[1]);col.push(k[0],k[1],k[2])}};
  const at=(i,l)=>{const q=pitPoint(P,U_IN+i);return [q.x-Math.sin(q.h)*l,q.z+Math.cos(q.h)*l]},end=P.M;
  for(let i=0;i<end;i+=3){const j=Math.min(end,i+3),u=i+U_IN,e=G.track.def.street&&!(P.has&&u>-180&&u<54)?1.7:2.5;quad(at(i,-e),at(i,e),at(j,-e),at(j,e),.022,road);
    if(P.has&&u>-140&&u<20)quad(at(i,P.sd>0?2.4:-6.2),at(i,P.sd>0?6.2:-2.4),at(j,P.sd>0?2.4:-6.2),at(j,P.sd>0?6.2:-2.4),.02,road);
    for(const l of [-e,e-.18]){if(P.has&&u>-140&&u<20&&l*P.sd>0)continue;quad(at(i,l),at(i,l+.18),at(j,l),at(j,l+.18),.032,white)}}
  for(const u of [U_LIM,U_LIM2])for(let q=0;q<2;q++){const i=Math.round(u-U_IN)+q*2;quad(at(i,-2.3),at(i,2.3),at(i+1,-2.3),at(i+1,2.3),.034,white)}
  TEAMS.forEach((t,k)=>{const k0=C(t.c);for(const s of [k*2,k*2+1]){const i=Math.round(P.box(s)-U_IN),l=P.slide*P.sd,box=(a,b,c,d)=>quad(at(i+a,l+c),at(i+a,l+d),at(i+b,l+c),at(i+b,l+d),.036,k0);
    box(3,3.4,-1.2,1.2);box(-3,3,-1.35,-1.15);box(-3,3,1.15,1.35)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const n=new Float32Array(pos.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(n,3));
  const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));return m;
}
function openLane(){
  clear();
  const P=pitOf(),T0=G.track,w=G.world;lane={w,mesh:laneMesh(P),old:[],trees:[]};w.g.add(lane.mesh);
  if(P.has){ // the barrier's triangles come 6 points to a sample, in order round the lap
    const gap=new Uint8Array(T0.N);
    for(let i=0;i<=P.M;i++){const u=U_IN+i,q=G.track,s=((Math.round(u/q.ds)%q.N)+q.N)%q.N,d=((P.X[i]-q.X[s])*q.NX[s]+(P.Z[i]-q.Z[s])*q.NZ[s])*P.sd-P.wAt(u);if(d>-1.6&&d<2.7)gap[s]=gap[(s+q.N-1)%q.N]=1}
    for(const m of w.rails[P.sd]){const a=m.geometry,b=new THREE.BufferGeometry();
      for(const f of ['position','normal','uv']){const A=a.attributes[f],n=A.itemSize,o=[];for(let s=0;s<T0.N;s++)if(!gap[s])for(let v=s*6*n;v<(s+1)*6*n;v++)o.push(A.array[v]);b.setAttribute(f,new THREE.Float32BufferAttribute(o,n))}
      m.geometry=b;lane.old.push([m,a])}
  }
  // trees and floodlight masts that stand in the lane are folded away for the race
  const M=new THREE.Matrix4(),V=new THREE.Vector3(),pts=[];for(let i=0;i<=P.M;i+=4)pts.push([P.X[i],P.Z[i]]);
  const near=(x,z)=>{for(const p of pts){const dx=x-p[0],dz=z-p[1];if(dx*dx+dz*dz<20)return true}return false};
  w.g.traverse(o=>{if(!o.isInstancedMesh)return;let ch=false;for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);V.setFromMatrixPosition(M);if(V.y<-5||!near(V.x+o.position.x,V.z+o.position.z))continue;lane.trees.push([o,i,M.clone()]);M.makeScale(0,0,0);o.setMatrixAt(i,M);ch=true}if(ch)o.instanceMatrix.needsUpdate=true});
}
function clear(){
  if(!lane)return;const q=lane;lane=null;
  if(q.w!==G.world)return;   // the circuit has been taken down since, with everything on it
  q.w.g.remove(q.mesh);q.mesh.geometry.dispose();q.mesh.material.dispose();
  for(const [m,g] of q.old){m.geometry.dispose();m.geometry=g}
  for(const [o,i,m] of q.trees){o.setMatrixAt(i,m);o.instanceMatrix.needsUpdate=true}
}

// =====================================================================
//  Qualifying times for the bots
// =====================================================================
const FLY=260,ROLL=2.6;   // where the rolling start lets go of the car, metres before the line; and for how long it rolls
function flySpeed(){const T0=G.track;let v=62;for(let u=FLY-20;u<FLY+150;u+=T0.ds)v=Math.min(v,T0.VT[((Math.round(-u/T0.ds)%T0.N)+T0.N)%T0.N]*.92);return Math.max(18,v)}
function place(c,P){const T0=G.track,s=((P%T0.L)+T0.L)%T0.L,p=posAt(P,T0.RL[Math.round(s/T0.ds)%T0.N]);c.x=p.x;c.z=p.z;c.h=p.h;c.idx=p.i;c.P=P;c.s=s;c.lat=T0.RL[p.i]}
// one bot of this skill, alone, from the rolling start to the end of its first timed lap; nothing of it is seen or kept
function simLap(skill){
  const keep=G.race,c=G.makeCar(0),L=G.track.L,dt=1/120;let t=0,t0=0,lap=0;
  c.skill=skill;c.ers=1;c.ai.react=-1;c.ai.mood=.5;place(c,-FLY);c.v=flySpeed();
  try{
    G.race={cars:[c],gp:{q:true},attract:false,me:null};
    while(t<260){t+=dt;const P0=c.P,inp=G.botInput(c,dt,t);c.steer+=(inp.steer-c.steer)*.35;c.thr=inp.thr;c.brk=inp.brk;
      G.physics(c,inp,dt,true);G.trackUpdate(c);G.walls(c);G.drsUpdate(c,t);
      const at=x=>t-(c.P-x)/Math.max(1e-6,c.P-P0)*dt;
      if(P0<0&&c.P>=0)t0=at(0);if(c.P>=L){lap=at(L)-t0;break}}
  }finally{G.race=keep}
  return lap;
}
const refs={};   // track and bot level -> the lap time at three skills
function prepare(w,done){ // a slice at a time, so the page never hangs
  const my=sess;if(!G.onTrack(w.track)){G.onCircuit(w.track,()=>{if(my===sess)prepare(w,done)});return}   // the circuit is still being made
  const key=w.track+w.diff,r=refs[key];if(r){done(r);return}
  const top=DIFF[w.diff],sk=[top*PACE[PACE.length-1]*.994,top*(1+PACE[PACE.length-1])/2,top*1.004],t=[];
  const go=()=>{if(my!==sess)return;G.setTrack(w.track);t.push(simLap(sk[t.length]));if(t.length<3)setTimeout(go,16);else{
    const est=G.track.L/62;for(let i=0;i<3;i++)if(!(t[i]>0))t[i]=t.find(x=>x>0)||est;done(refs[key]={sk,t})}};
  setTimeout(go,30);
}
function refAt(r,s){const [a,b,c]=r.sk,[x,y,z]=r.t,L=(p,q,m)=>(s-p)*(s-q)/((m-p)*(m-q));return Math.max(Math.min(x,y,z)*.99,Math.min(Math.max(x,y,z)*1.01,x*L(b,c,a)+y*L(a,c,b)+z*L(a,b,c)))}
const day=()=>(Math.random()+Math.random()+Math.random())/3;   // 0 to 1, usually near the middle
// two runs each: the second is usually the better one, and now and then it goes wrong
function botTimes(w,r){
  const out={};
  for(let s=0;s<SEATS;s++){const base=refAt(r,w.skill[s]);
    const a=base*(1.001+day()*.01),b=base*(1+day()*.008)*(Math.random()<.1?1.01:1);out[s]=[a,b]}
  return out;
}

// =====================================================================
//  The weekend under way (wk) and the season
// =====================================================================
const set=Object.assign({laps:5,q:1,ty:1,ru:1,n:5},store.get('gp',null));
if(!LAPS.includes(set.laps))set.laps=5;if(![5,10,0].includes(set.n))set.n=5;
let wk=null,kind='gp',season=null,sess=0;   // sess: goes up when a session is started or left, so an old timer knows it is late
const shortName=(s,me)=>s===me?esc(seatName(s,me)):esc(DRIVERS[s].n).replace(/^(\S+ )(?=\S)/,'<span class="fn">$1</span>');   // the first name goes on a phone
const seatName=(s,me)=>s===me?(G.name||T('You')):DRIVERS[s].n;
function newWeekend(track,seat,laps,diff,ty,ru){
  return {track,seat,laps,diff,ty:!!ty&&laps>=TY_LAPS,ru:!!ru,skill:[...Array(SEATS).keys()].map(s=>DIFF[diff]*PACE[s>>1]*(1-(s&1)*.002)*rnd(.996,1.004)),grid:null,times:null,comp:-1};
}
/* ss:season = {f:1, at, id: [track ids], laps, diff, ty, ru, seat, res: [{o: [22 seats in finishing order], n: how many of
 * them were classified, f: seat of the fastest lap, g: seat on pole}], grid: [22 seats] or null, times: {seat: s}}.
 * Points and tables are always worked out from res. grid is there between qualifying and the race of the next round. */
const okSeats=a=>Array.isArray(a)&&a.length===SEATS&&new Set(a).size===SEATS&&a.every(s=>Number.isInteger(s)&&s>=0&&s<SEATS);
function loadSeason(){
  const o=store.get('season',null);
  if(!o||o.f!==1||!Array.isArray(o.id)||!o.id.length||!o.id.every(id=>TRACKS.some(t=>t.id===id))||!LAPS.includes(o.laps)||!DIFF[o.diff]||!(o.seat>=0&&o.seat<SEATS)||!Array.isArray(o.res))return null;
  o.res=o.res.filter(r=>r&&okSeats(r.o)).slice(0,o.id.length);if(!okSeats(o.grid))o.grid=null;return o;
}
function saveSeason(){if(season){season.at=Date.now();store.set('season',season)}}
function tables(res){
  const mk=n=>Array.from({length:n},(_,i)=>({i,p:0,c:new Array(SEATS).fill(0)})),D=mk(SEATS),C=mk(TEAMS.length);
  for(const r of res)r.o.forEach((s,i)=>{const p=i<(r.n==null?SEATS:r.n)?PTS[i]||0:0;for(const x of [D[s],C[s>>1]]){x.p+=p;x.c[i]++}});
  // level on points: more wins, then more second places, and so on down
  const by=(a,b)=>{if(b.p!==a.p)return b.p-a.p;for(let i=0;i<SEATS;i++)if(b.c[i]!==a.c[i])return b.c[i]-a.c[i];return a.i-b.i};
  return {D:D.sort(by),C:C.sort(by)};
}

// ---------- sessions ----------
function busy(on){const b=$('wkCard').querySelector('.cta');if(b){b.disabled=on;if(on)b.textContent=T('Getting the session ready…')}}
function human(){return new Map([[wk.seat,{me:true,name:G.name||T('You')}]])}
function startQuali(){
  const w=wk,my=++sess;busy(true);
  prepare(w,r=>{
    if(my!==sess)return;
    const tm=botTimes(w,r),v0=flySpeed();G.mode='gp';
    G.newRace({track:w.track,laps:Q_LAPS,go:G.clock+ROLL*1000,grid:[...Array(SEATS).keys()],humans:human(),runBots:true,skill:DIFF[w.diff],party:true});
    const lap=r.t[1],board=[];
    for(let s=0;s<SEATS;s++)if(s!==w.seat){const a=rnd(.3,1.02)*lap+6;board.push({s,t:tm[s],at:[a,Math.min(a+lap*1.03+rnd(0,8),lap*2-rnd(0,12))]})}
    G.race.gp={q:true,ref:r,board,mine:[],cut:new Set(),lost:0,v0,shown:-1};
    place(G.race.me,-FLY-v0*ROLL);G.race.me.ers=1;G.race.me.gridPos=0;
    G.beginRaceView();
  });
}
const boardAt=(g,t)=>g.board.map(b=>({s:b.s,t:b.at[1]<=t?Math.min(b.t[0],b.t[1]):b.at[0]<=t?b.t[0]:Infinity}));
const mine=g=>g.mine.reduce((m,x)=>Math.min(m,x.lt),Infinity);
const rank=(list)=>list.sort((a,b)=>a.t-b.t||a.s-b.s);
function closeQuali(){ // the grid, from the times of the session (or, if it was skipped, from a lap a bot would do in your car)
  const g=G.race&&G.race.gp&&G.race.gp.q?G.race.gp:null,list=boardAt(g,1e9);let t=mine(g);
  if(t===Infinity&&!g.lost)t=botTimes(wk,g.ref)[wk.seat][1];
  list.push({s:wk.seat,t});setGrid(rank(list));
}
function skipQuali(){const w=wk,my=++sess;busy(true);prepare(w,r=>{if(my!==sess)return;const tm=botTimes(w,r);setGrid(rank([...Array(SEATS).keys()].map(s=>({s,t:Math.min(tm[s][0],tm[s][1])}))))})}
function setGrid(list){
  wk.grid=list.map(x=>x.s);wk.times={};list.forEach(x=>{if(x.t<Infinity)wk.times[x.s]=+x.t.toFixed(3)});
  if(kind==='ch'&&season){season.grid=wk.grid;season.times=wk.times;saveSeason()}
  view('grid');
}
function startRace(){
  const w=wk;++sess;G.mode='gp';const hold=w.ru?rnd(.2,2.2):0;
  G.newRace({track:w.track,laps:w.laps,go:G.clock+6600+hold*1000,grid:w.grid,humans:human(),runBots:true,skill:DIFF[w.diff]});
  const R=G.race;R.gp={q:false,ru:w.ru,ty:w.ty,hold,pre:false,js:false,cv:0,mv:0,flagT:0,yel:null,msg:''};
  for(const c of R.cars){
    c.skill=w.skill[c.seat];
    if(w.ty){c.ty={c:1,w:0,laps:0,stops:0,used:[]};
      const k=c===R.me?(w.comp>=0?w.comp:1):(x=>x<.42?1:x<.8?2:0)(Math.random());fit(c,k);
      if(c!==R.me)c.plan=clamp(Math.round(w.laps*(TY[k].life*.86+rnd(-.09,.09))),2,w.laps-1)}
  }
  if(w.ty)openLane();
  G.beginRaceView();
}

// =====================================================================
//  Called by the race (index.html), for every car and step
// =====================================================================
const api={clear};
// before the lights: a rolling start in qualifying; on the grid the car is still, and moving early is a jump start
api.held=(c,inp,dt)=>{
  const g=G.race.gp;c.v=0;if(c!==G.race.me)return;
  if(g.q){const v=g.v0;c.v=v;place(c,Math.min(-FLY,-FLY+v*G.raceT()));return}
  const press=inp.thr>.12,lit=G.raceT()+g.hold>-5;
  if(!lit){g.pre=press;return}
  if(!press){g.pre=false;g.cv=0}
  if(!g.ru||G.touch||g.pre||g.js||!press)return;     // on a touch screen the car pulls away by itself
  g.cv=Math.min(5,g.cv+10*dt);c.v=g.cv;c.x+=Math.cos(c.h)*c.v*dt;c.z+=Math.sin(c.h)*c.v*dt;g.mv+=c.v*dt;
  if(g.mv>.3){g.js=true;c.v=0;c.pen=(c.pen||0)+JUMP_PEN;c.pens=(c.pens||0)+1;banner(T('JUMP START')+'<small>'+esc(T('+{n} s: wait for the lights to go out',{n:JUMP_PEN}))+'</small>',2600);beep(220,.5,.2)}
};
// a bot, or you, has its controls worked out: the launch
api.input=(c,inp,t)=>{
  const g=G.race.gp;if(c!==G.race.me||g.q||t<0||g.off)return;
  if((g.pre||G.touch)&&t<.26){inp.thr=0;return}      // throttle held since before the lights: the car goes by itself, a little late
  if(inp.thr>.12){g.off=true;if(g.ru&&!g.pre&&!G.touch&&!g.js&&t<2)toast(T('Reaction {t} s',{t:t.toFixed(3)}))}
};
// true: the car is in the pit lane and has been moved here
api.step=(c,dt,t)=>{
  const R=G.race,g=R.gp;if(g.q)return false;
  if(c===R.cars[0]&&t>=0&&(g.flagT-=dt)<=0){g.flagT=.2;flags(t)}
  if(c.pit){pitStep(c,dt,t);return true}
  if(!g.ty||t<0)return false;
  wear(c,dt);
  if(c.box&&!c.fin){const L=G.track.L,lap=Math.floor(c.P/L)+1,u=c.P-lap*L;if(u>=U_IN&&u<U_IN+34&&lap>=1&&lap<R.laps&&!R.anyFin){pitIn(c,t);return true}}
  return false;
};
// the moment a car crosses the line, to the thousandth; and what the new lap means for its tyres
api.cross=(c,k,t)=>{
  const R=G.race,g=R.gp,L=G.track.L,x=Math.max(0,t-(c.P-k*L)/Math.max(8,c.v));
  if(k===0&&g.q)c.lastCross=x;
  if(g.ty&&k>=1&&!c.fin){
    const lap=k+1;c.ty.laps++;   // lap: the one that starts now
    if(c.pit)c.ty.laps=0;         // no plans in the pit lane (the last garages are past the line, so the stop may be still to come)
    else if(c!==R.me){if((lap===c.plan&&!stopped(c))||(c.ty.w>1.02&&lap<R.laps-1))c.box=true;if(lap===R.laps-1&&!stopped(c))c.box=true}
    else if(lap===R.laps-1&&!stopped(c)&&!c.box){c.box=true;hint(T('Last chance to stop: boxing at the end of this lap'),5000);beep(520,.2,.2)}
  }
  return x;
};
api.flag=c=>{ // the chequered flag: two kinds of tyre, or a penalty
  const g=G.race.gp;if(!g.ty||stopped(c))return;
  c.pen=(c.pen||0)+STOP_PEN;if(c===G.race.me)toast(T('+{n} s: no pit stop for a second kind of tyre',{n:STOP_PEN}),'pen');
};
api.lapCut=(c,k,where)=>{ // qualifying: a lap with a cut in it is deleted, now or when it ends
  const g=G.race.gp;if(k<0)return;const i=g.mine.findIndex(x=>x.k===k);
  if(i>=0)g.mine.splice(i,1);else g.cut.add(k);
  g.lost++;c.best=mine(g)<Infinity?mine(g):0;
  const n=/(\d+)/.exec(where||'');toast(n?T('Lap deleted: you cut the track at Turn {n}',{n:n[1]}):T('Lap deleted: you cut the track'),'pen');
};
// your lap is over. true: it was a qualifying lap
api.myLap=(c,lt)=>{
  const g=G.race.gp;if(!g.q)return false;const k=c.k-1;
  if(g.cut.has(k)){c.best=mine(g)<Infinity?mine(g):0;return true}
  g.mine.push({k,lt});const l=boardAt(g,G.raceT());l.push({s:wk.seat,t:mine(g)});rank(l);
  const p=l.findIndex(x=>x.s===wk.seat)+1;toast(T('Lap {n} · {t} · P{p}',{n:k+1,t:fmtTime(lt),p}),p===1?'fl':'');
  return true;
};
api.finished=c=>{
  const g=G.race.gp;if(!g.q)return false;
  const l=boardAt(g,1e9);l.push({s:wk.seat,t:mine(g)});rank(l);const p=l.findIndex(x=>x.s===wk.seat)+1;
  banner((mine(g)<Infinity?'P'+p:T('NO TIME'))+'<small>'+esc(T('QUALIFYING IS OVER'))+'</small>',3000);beep(660,.2,.2);setTimeout(()=>beep(990,.4,.2),180);$('touch').hidden=true;return true;
};

// ---------- flags ----------
// Blue: a car about to be lapped is shown it, and a bot moves off the racing line. Yellow: a car nearly stopped on the road
// ahead of you. Both are a warning and nothing more: no penalty for ignoring one.
function flags(t){
  const R=G.race,g=R.gp,L=G.track.L,me=R.me;let yel=null,blue=null;
  if(g.ru)for(const c of R.cars){
    c.blue=0;
    c.slowT=t>8&&!c.pit&&!c.fin&&c.freeT!==1e9&&Math.abs(c.v)<9?(c.slowT||0)+.2:0;
    if(c.fin||c.pit||t<20)continue;
    for(const o of R.cars){if(o===c||o.pit||o.fin||o.P-c.P<L*.55)continue;const dp=((c.P-o.P)%L+L)%L;
      if(dp<48&&o.v>c.v-6){const rl=G.track.RL[Math.max(0,c.idx)];c.blue=Math.abs(o.lat-c.lat)>1.2?(o.lat>c.lat?-1:1):(rl>0?-1:1);if(c===me)blue=o;break}}
  }
  if(g.ru&&me&&!me.fin&&!me.pit)for(const c of R.cars){if(c===me||!(c.slowT>1.1))continue;const dp=((c.P-me.P)%L+L)%L;if(dp<340&&(!yel||dp<yel.d))yel={d:dp}}
  g.yel=yel;g.blu=blue;
}

// =====================================================================
//  HUD: the tyres (or, in qualifying, the time to beat), the flag, the tower
// =====================================================================
const css=document.createElement('style');
css.textContent=`
#wkP{position:absolute;right:14px;top:166px;width:184px;box-sizing:border-box;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:7px 9px 8px;font-size:12px;font-weight:700}
#wkP .a{display:flex;align-items:center;gap:8px}
#wkP .ring,.wkR{display:inline-grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;border:3px solid #f2f2f2;font-weight:900;font-size:12px;line-height:1;background:#101216;color:#fff;box-sizing:border-box}
.wkR{width:17px;height:17px;border-width:2px;font-size:9px;margin-right:2px;vertical-align:-3px}
#wkP .bar{flex:1;height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}#wkP .bar i{display:block;height:100%;border-radius:4px}
#wkP .pc{min-width:34px;text-align:right}
#wkP .s{color:var(--ink-2);font-weight:600;margin-top:4px}#wkP .s.w{color:var(--yellow)}
#wkP .b{display:flex;gap:5px;margin-top:6px}
#wkP button{pointer-events:auto;flex:1;min-width:0;border:1px solid var(--line);border-radius:7px;background:rgba(255,255,255,.08);font-weight:900;font-size:11px;letter-spacing:.03em;padding:5px 4px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap}
#wkP button kbd{font:900 10px var(--f);background:rgba(255,255,255,.16);border-radius:4px;padding:1px 5px}
#wkP button.on{background:var(--yellow);color:#1b1500;border-color:var(--yellow)}#wkP button.on kbd{background:rgba(0,0,0,.18)}
#wkP .q{display:flex;justify-content:space-between;align-items:baseline;gap:8px}#wkP .q span{font-size:11px;letter-spacing:.1em;color:var(--ink-3)}#wkP .q b{font-size:16px}
#wkF{position:absolute;left:50%;top:84px;transform:translateX(-50%);display:flex;align-items:center;gap:9px;background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:6px 13px 6px 8px;font-size:14px;font-weight:700;white-space:nowrap}
#wkF i{width:28px;height:19px;border-radius:3px;animation:wkw .5s ease-in-out infinite alternate}@keyframes wkw{from{transform:skewY(-7deg)}to{transform:skewY(7deg)}}@media (prefers-reduced-motion:reduce){#wkF i{animation:none}}
#hud.gp #toasts{top:122px}
#tower .wt{display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:5px;vertical-align:1px}
#tower .pi{font-size:10px;font-weight:900;color:#05121b;background:var(--cyan);border-radius:3px;padding:0 3px;margin-left:4px;vertical-align:1px}
#tower li.no .g{color:var(--ink-3)}
body.touch #hud.gp #toasts{top:auto}
body.touch #wkP{right:auto;left:50%;transform:translateX(-50%);top:112px;width:196px;padding:5px 7px}
body.touch #wkP .s{display:none}body.touch #wkP button{min-height:38px;font-size:12px}body.touch #wkP kbd{display:none}
body.touch #wkF{top:23%}
@media (max-width:560px){body.touch #wkP{left:10px;transform:none;top:150px;width:150px}body.touch #wkF{top:242px;left:10px;transform:none;font-size:12px;padding:5px 10px 5px 7px}
  body.touch #hud.gp #hint{bottom:404px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;border-radius:14px}body.touch #hud.gp #toasts{width:max-content;max-width:calc(100vw - 24px)}body.touch #tower .wt{margin-left:3px}}
@media (max-width:560px) and (max-height:760px){body.touch #hud.gp #hint{bottom:352px}}
@media (max-height:500px){body.touch #wkP{top:104px}body.touch #wkP:has(.b){width:300px;display:flex;align-items:center;gap:9px}body.touch #wkP:has(.b) .wi{flex:1;min-width:0}body.touch #wkP:has(.b) .b{flex:none;width:166px;margin:0}body.touch #hud.gp #banner{top:36%;line-height:1.1}body.touch #hud.gp #toasts{bottom:116px}body.touch #wkF{top:auto;bottom:14px}body.touch #hud.gp #hint{bottom:152px;white-space:normal;text-align:center;width:max-content;max-width:400px;border-radius:14px}}
@media (max-width:760px){body:not(.touch) #wkP{top:92px}}
#wk .card{padding-bottom:20px}
#wk h2{margin:0;font-size:28px;font-weight:900;line-height:1.1}#wk h3{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-3)}
#wk .sub{margin:3px 0 0;color:var(--ink-2);font-weight:600}
#wk .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:0 14px}#wk .g2{display:grid;grid-template-columns:1.35fr 1fr;gap:16px;margin-top:14px;align-items:start}
#wk .note{font-size:12px;color:var(--ink-3);margin:5px 0 0;line-height:1.35}
#wk .teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-top:4px}
#wk .t{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
#wk .t th{text-align:left;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-3);font-weight:700;padding:3px 6px;position:sticky;top:0;background:#10131a;z-index:1}
#wk .t td{padding:3px 6px;border-top:1px solid var(--line);font-weight:600}
#wk .t td.p{font-weight:900;width:28px}#wk .t td.d,#wk .t td.n{white-space:nowrap}#wk .t td.n,#wk .t th.n{text-align:right}#wk .t td.b{font-weight:900}
#wk .t tr.me td{background:rgba(255,210,31,.1)}#wk .t tr.me td.d{color:var(--yellow)}
#wk .t .sw{display:inline-block;width:4px;height:14px;border-radius:2px;vertical-align:-2px;margin-right:7px}
#wk .t td.tm{color:var(--ink-3)}#wk .t td.pen{color:#ff8a8f}#wk .t td.fl{color:var(--purple)}#wk .up{color:var(--green)}#wk .dn{color:#ff8a8f}#wk .t small{font-size:11px;font-weight:700}
#wk .sc{max-height:46vh;overflow:auto}
#wk .grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px 14px;max-height:50vh;overflow:auto;padding:0 2px 10px}
#wk .slot{min-width:0;display:flex;align-items:center;gap:8px;border-radius:8px;background:rgba(255,255,255,.05);padding:5px 9px;font-weight:600;font-size:14px;font-variant-numeric:tabular-nums}
#wk .slot:nth-child(even){position:relative;top:9px}#wk .slot b{width:28px;font-weight:900}#wk .slot .w{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#wk .slot .x{color:var(--ink-2);font-size:13px}
#wk .slot.me{background:rgba(255,210,31,.16)}#wk .slot.me .w{color:var(--yellow)}#wk .slot .c{width:4px;height:16px;border-radius:2px;flex:none}
#wk .cal{display:flex;gap:6px;flex-wrap:wrap;max-height:112px;overflow:auto;margin-top:12px}
#wk .cal span{font-size:12px;font-weight:700;padding:4px 9px;border-radius:7px;background:rgba(255,255,255,.05);color:var(--ink-3);white-space:nowrap}#wk .cal .dn1{color:var(--ink-2)}#wk .cal .now{background:var(--red);color:#fff}#wk .cal b{color:var(--ink)}
#wk .ch{text-align:center;padding:8px 0 4px}#wk .ch .k{font-size:13px;font-weight:700;letter-spacing:.22em;color:var(--yellow);text-transform:uppercase}#wk .ch .nm{font-size:clamp(30px,6vw,52px);font-weight:900;font-style:italic;line-height:1.05;margin:4px 0}#wk .ch .tm{font-weight:700;color:var(--ink-2)}
#wk .st{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}#wk .st div{background:rgba(255,255,255,.06);border-radius:10px;padding:7px 14px;font-size:12px;font-weight:700;color:var(--ink-2)}#wk .st b{display:block;font-size:22px;color:var(--ink);line-height:1.1}
#wk .cy button{display:flex;align-items:center;justify-content:center;gap:6px}
@media (max-width:760px){#wk .g3{grid-template-columns:1fr}#wk .g2{grid-template-columns:1fr}#wk .teams{grid-template-columns:1fr 1fr}#wk .hs{display:none}#wk h2{font-size:23px}}
@media (max-width:560px){#wk .grid{gap:5px 7px}#wk .slot{font-size:12px;padding:5px 6px;gap:5px}#wk .slot b{width:21px}#wk .slot .x{font-size:11px}#wk .fn{display:none}#wk .t{font-size:13px}#wk .t th,#wk .t td{padding-left:4px;padding-right:4px}#wk .hp{display:none}#wk .teams{gap:6px}#wk .team .tn{font-size:12px;padding:6px 8px 5px}#wk .seat{padding:7px 8px;font-size:12px;gap:5px}}
`;
document.head.appendChild(css);
const ring=(k,cls)=>'<i class="'+(cls||'wkR')+'" style="border-color:'+TY[k].col+';font-style:normal">'+tyreName(k,1)+'</i>';
const hud=$('hud'),panel=document.createElement('div'),flagEl=document.createElement('div');
panel.id='wkP';panel.hidden=true;panel.setAttribute('data-noi18n','');panel.setAttribute('data-no-ad-refresh','');
flagEl.id='wkF';flagEl.hidden=true;flagEl.setAttribute('data-noi18n','');hud.appendChild(panel);hud.appendChild(flagEl);
let sig='',bsig='',hudT=0;
panel.addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(b){act(b.dataset.p);b.blur()}});
function act(k){
  const R=G.race,c=R&&R.me;if(G.state!=='race'||!c||c.fin||!R.gp||!R.gp.ty||!$('pause').hidden)return;
  if(k==='tyre'){if(c.pit&&c.pit.ph>1)return;const n=[1,2,0],cur=c.pit?c.pit.k:c.next!=null?c.next:planned(c),at=c.ty.c;let k2=n[(n.indexOf(cur)+1)%3];if(k2===at&&!stopped(c))k2=n[(n.indexOf(k2)+1)%3];c.next=k2;if(c.pit&&c.pit.ph<1)c.pit.k=k2;hint(T('Next tyres: {c}',{c:tyreName(k2)}),1600)}
  else{
    if(c.pit)return;const L=G.track.L,lap=Math.floor(c.P/L)+1,late=c.P-lap*L>U_IN+30;
    if(c.box){c.box=false;hint(T('Staying out'),1600)}
    else if(lap>=R.laps||lap===R.laps-1&&late){hint(T('Too late to stop: this is the last lap'),2200);return}
    else{c.box=true;hint(late?T('Box next lap: {c} tyres',{c:tyreName(c.next!=null?c.next:planned(c))}):T('Box at the end of this lap: {c} tyres',{c:tyreName(c.next!=null?c.next:planned(c))}),2600);beep(880,.08,.14)}
  }
  sig='';
}
const planned=c=>{const R=G.race;return nextTyre(c,Math.max(0,1-(Math.floor(c.P/G.track.L)+1)/R.laps))};
api.key=code=>{
  if(G.state!=='race'||!$('pause').hidden||!G.race.gp.ty)return false;
  if(KB.is('pit',code)){act('pit');return true}if(KB.is('tyre',code)){act('tyre');return true}return false;
};
api.pad=k=>{if(G.state==='race')act(k)}; // the D-pad in a race
api.lights=t=>{const g=G.race.gp;return g.q?99:t<0?Math.min(-.001,t+g.hold):t};
api.hud=(dt,t)=>{
  const R=G.race,g=R.gp,me=R.me;if((hudT-=dt)>0)return;hudT=.1;
  hud.classList.add('gp');
  // the flag
  let f='';if(G.state==='race'&&me&&!me.fin&&!me.pit){if(g.yel)f='<i style="background:var(--yellow)"></i>'+esc(T('YELLOW FLAG · slow car in {d} m',{d:Math.max(10,Math.round(g.yel.d/10)*10)}));else if(g.blu)f='<i style="background:#3d8bff"></i>'+esc(T('BLUE FLAG · let the leader through'))}
  if(f!==g.msg){g.msg=f;flagEl.innerHTML=f;flagEl.hidden=!f}
  // on a phone the lights need the room, and held sideways so does a big message (qualifying, a jump start)
  if(!me||G.touch&&(t<0||innerHeight<=500&&$('banner').classList.contains('show'))){panel.hidden=true;return}
  if(g.q){
    const l=rank(boardAt(g,t)),top=l[0].t<Infinity?l[0]:null,h='<div class="q"><span>'+T('TO BEAT')+'</span><b>'+(top?fmtTime(top.t):'–')+'</b></div>'+(top?'<div class="s">'+esc(DRIVERS[top.s].n)+'</div>':'');
    if(h!==sig){sig=h;panel.innerHTML=h}panel.hidden=false;return;
  }
  if(!g.ty||me.fin){panel.hidden=true;return}
  const y=me.ty,pc=wearPct(me),nx=me.pit?me.pit.k:me.next!=null?me.next:planned(me),done=stopped(me),col=pc>50?'#2fd36b':pc>22?'#ffd21f':'#ff4a4a';
  const s=me.pit?(me.pit.ph===1?T('On the jacks {t}',{t:Math.max(0,me.pit.wait).toFixed(1)}):T('Pit lane · 80 km/h')):done?T(y.laps===1?'Stop done · {n} lap on these':'Stop done · {n} laps on these',{n:y.laps}):pc<20?T('Tyres are going: stop soon'):T('One stop to make'),w=!done&&!me.pit;
  const key=a=>'<kbd>'+esc(T(G.kn(a)))+'</kbd>';
  const h='<div class="a">'+ring(y.c,'ring')+'<span class="bar"><i style="width:'+pc+'%;background:'+col+'"></i></span><span class="pc">'+pc+'%</span></div><div class="s'+(w?' w':'')+'">'+esc(s)+'</div>',
    b=(me.pit?'':'<div class="b"><button type="button" data-p="pit" class="'+(me.box?'on':'')+'">'+key('pit')+T(me.box?'BOXING':'PIT')+'</button><button type="button" data-p="tyre" aria-label="'+esc(T('Next tyre'))+'">'+key('tyre')+T('NEXT')+ring(nx)+'</button></div>');
  // the buttons are only rebuilt when they change, so a tap that starts just before the tyre number moves isn't lost
  if(h+b!==sig){const w=panel.querySelector('.wi');sig=h+b;if(w&&b===bsig)w.innerHTML=h;else{bsig=b;panel.innerHTML='<div class="wi">'+h+'</div>'+b}}panel.hidden=false;
};
// qualifying's own tower: the times set so far
api.tower=()=>{
  const R=G.race,g=R.gp;if(!g.q)return null;
  const l=boardAt(g,R.ended?1e9:G.raceT());l.push({s:wk.seat,t:mine(g)});rank(l);const best=l[0].t,m=new Map();let h='';
  l.forEach((x,i)=>{const me=x.s===wk.seat;if(me)m.set(R.me,x.t<Infinity?i+1:'–');
    h+='<li class="'+(me?'me':'')+(x.t<Infinity?'':' no')+'"><span class="p">'+(x.t<Infinity?i+1:'')+'</span><span class="c" style="background:'+TEAMS[x.s>>1].c+'"></span><span class="n">'+esc(me?R.me.code:DRIVERS[x.s].c)+'</span><span class="g">'+(x.t<Infinity?i?'+'+(x.t-best).toFixed(3):fmtTime(x.t):'–')+'</span></li>'});
  $('towerList').innerHTML=h;$('towerLap').textContent=T(G.touch?'QUALI':'QUALIFYING');$('towerTrk').textContent=TRACKS[R.track].s.toUpperCase();
  return m;
};
api.tag=c=>{if(!G.race.gp.ty)return '';return c.pit?'<span class="pi">'+T('PIT')+'</span>':'<i class="wt" style="background:'+TY[c.ty.c].col+'"></i>'};
api.begin=()=>{ // the race view has just opened
  const R=G.race,g=R.gp;sig='';hudT=0;hud.classList.add('gp');flagEl.hidden=true;
  if(g.q){banner(T('QUALIFYING')+'<small>'+esc(T('{n} timed laps, the best one counts',{n:Q_LAPS}))+'</small>',2800);hint(T(G.touch?'The track is yours. DRS is open in every green zone · cutting the track deletes the lap':'The track is yours. DRS ({k}) is open in every green zone · cutting the track deletes the lap',{k:G.kn('drs')}),7000);return}
  toast(T('Starting P{p} for {t}',{p:R.me.gridPos,t:TEAMS[R.me.team].n}));
  if(g.ru&&!G.touch)hint(T('Wait for the red lights to go out, then hold {k} · moving early is a {n} s penalty',{k:G.kn('up'),n:JUMP_PEN}),7500);
};
api.title=()=>T(kind==='ch'?'Championship':'Grand Prix weekend')+' · '+(G.race.gp.q?T('Qualifying')+' · ':'');
// the pause screen gets one more button
const skip=document.createElement('button');skip.type='button';skip.className='ghost';skip.id='wkSkip';skip.hidden=true;skip.setAttribute('data-noi18n','');$('leave').parentNode.insertBefore(skip,$('leave'));
skip.onclick=()=>{const q=G.race&&G.race.gp&&G.race.gp.q;$('pause').hidden=true;skip.hidden=true;if(q){if(window.BackRoomReplay)BackRoomReplay.stop();closeQuali()}else startRace()};
api.paused=()=>{skip.hidden=false;skip.textContent=T(G.race.gp.q?'End qualifying':'Restart race')};
api.quit=()=>{++sess;if(window.BackRoomReplay)BackRoomReplay.stop();if(kind==='ch'&&season)view('hub');else view('setup')};

// =====================================================================
//  Screens: one card, drawn again for each step of the weekend
// =====================================================================
const sec=document.createElement('section');sec.className='screen';sec.id='wk';sec.hidden=true;sec.setAttribute('data-noi18n','');sec.innerHTML='<div class="card wide" id="wkCard"></div>';
$('results').parentNode.insertBefore(sec,$('results'));
let shown='';
api.hide=()=>{sec.hidden=true;skip.hidden=true;hud.classList.remove('gp','fl');panel.hidden=true;flagEl.hidden=true};
const btn=(a,l,main,off)=>'<button class="'+(main?'cta':'ghost')+'" type="button" data-a="'+a+'"'+(off?' disabled':'')+'>'+esc(l)+'</button>';
const seg=(k,opts,v,lbl)=>'<div class="seg" role="radiogroup" aria-label="'+esc(lbl)+'">'+opts.map(o=>'<button type="button" role="radio" data-k="'+k+'" data-v="'+o[0]+'" aria-checked="'+(String(o[0])===String(v))+'">'+esc(o[1])+'</button>').join('')+'</div>';
const fld=(l,h,note)=>'<div><label class="f">'+esc(l)+'</label>'+h+(note?'<p class="note">'+esc(note)+'</p>':'')+'</div>';
const onOff=()=>[[1,T('On')],[0,T('Off')]];
const sw=s=>'<span class="sw" style="background:'+TEAMS[s>>1].c+'"></span>';
const trackName=i=>TRACKS[i].n;
const lapsTxt=n=>T(n>1?'{n} laps':'{n} lap',{n});
function teamsHtml(){
  if(!(G.seat>=0&&G.seat<SEATS))G.seat=Math.floor(Math.random()*SEATS);
  return '<div class="teams">'+TEAMS.map((t,k)=>'<div class="team"><div class="tn"><span class="sw" style="background:linear-gradient(90deg,'+t.c+' 65%,'+t.c2+' 65%)"></span>'+esc(t.n)+'</div>'+[k*2,k*2+1].map(s=>'<button type="button" class="seat'+(s===G.seat?' mine':'')+'" data-k="seat" data-v="'+s+'"><span class="num">#'+DRIVERS[s].num+'</span><span class="who">'+(s===G.seat?esc(G.name||T('You')):'<span class="bot">'+esc(DRIVERS[s].n)+'</span>')+'</span></button>').join('')+'</div>').join('')+'</div>';
}
const TIPS={ty:()=>T('In races of {n} laps or more: soft, medium and hard, and one stop for a different kind.',{n:TY_LAPS}),ru:()=>T('Jump starts cost {n} s; blue and yellow flags warn you.',{n:JUMP_PEN})};
const V={
  setup(){
    const ch=kind==='ch';
    return '<h2>'+T(ch?'Championship':'Grand Prix weekend')+'</h2><p class="sub">'+esc(T(ch?'A season of races with points for the top ten. It saves after every race, so you can stop and come back.':'Qualify for your place on the grid, then race for the win.'))+'</p>'+
      '<div class="g3">'+(ch?fld(T('Season'),seg('n',[[5,T('{n} races',{n:5})],[10,T('{n} races',{n:10})],[0,T('All {n}',{n:TRACKS.length})]],set.n,T('Season'))):
        fld(T('Track'),'<select class="t" data-k="track" aria-label="'+esc(T('Track'))+'">'+$('trackSel').innerHTML+'</select>'))+
      fld(T('Laps'),seg('laps',LAPS.map(n=>[n,n]),set.laps,T('Laps')))+fld(T('Bots'),seg('diff',[['easy',T('Easy')],['normal',T('Normal')],['hard',T('Hard')]],G.prefs.diff,T('Bot skill')))+
      (ch?'':fld(T('Qualifying'),seg('q',onOff(),set.q,T('Qualifying')),T('Two timed laps. Off: you start where a bot in your car would.')))+
      fld(T('Tyres and pit stop'),seg('ty',onOff(),set.ty,T('Tyres and pit stop')),TIPS.ty())+fld(T('Starts and flags'),seg('ru',onOff(),set.ru,T('Starts and flags')),TIPS.ru())+'</div>'+
      '<label class="f">'+T('Your car')+'</label>'+teamsHtml()+
      '<div class="row">'+btn('go',T(ch?'Start the season':set.q?'Go to qualifying':'Go to the grid'),1)+btn('menu',T('Menu'))+'</div>';
  },
  grid(){
    const l=wk.grid,tm=wk.times||{},p0=tm[l[0]],pos=l.indexOf(wk.seat)+1;
    if(wk.comp<0)wk.comp=1;
    return '<h2>'+T('Starting grid')+'</h2><p class="sub">'+esc(trackName(wk.track)+' · '+lapsTxt(wk.laps)+' · '+T('you start P{p}',{p:pos}))+'</p>'+
      '<div class="grid" style="margin-top:12px">'+l.map((s,i)=>'<div class="slot'+(s===wk.seat?' me':'')+'"><b>'+(i+1)+'</b><span class="c" style="background:'+TEAMS[s>>1].c+'"></span><span class="w">'+shortName(s,wk.seat)+'</span><span class="x">'+(tm[s]?i?'+'+(tm[s]-p0).toFixed(3):fmtTime(tm[s]):T('No time'))+'</span></div>').join('')+'</div>'+
      (wk.ty?'<label class="f">'+T('Start on')+'</label><div class="seg cy" role="radiogroup" aria-label="'+esc(T('Start on'))+'">'+[2,1,0].map(k=>'<button type="button" role="radio" data-k="comp" data-v="'+k+'" aria-checked="'+(wk.comp===k)+'">'+ring(k)+esc(tyreName(k))+'</button>').join('')+'</div><p class="note">'+esc(tyreNote(wk.comp))+' '+esc(T('Stop once for a different kind: press {k} on the lap you want to come in.',{k:G.touch?T('PIT'):G.kn('pit')}))+'</p>':'')+
      '<div class="row">'+btn('race',T('Start race'),1)+(kind==='ch'?btn('hub',T('Standings')):btn('setup',T('Change setup')))+btn('menu',T('Menu'))+'</div>';
  },
  results(){
    const R=G.race,o=wk.order,win=o[0],me=R.me,pos=o.indexOf(me)+1,ty=R.gp.ty;
    return '<h2>'+esc(pos===1?T('You won!'):T('You finished P{p}',{p:pos}))+'</h2><p class="sub">'+esc(trackName(R.track)+' · '+lapsTxt(R.laps)+' · '+T('started P{p}',{p:me.gridPos})+(kind==='ch'?' · '+T('Round {n} of {m}',{n:season.res.length,m:season.id.length}):''))+'</p>'+
      '<div class="sc" data-me="1" style="margin-top:10px"><table class="t"><thead><tr><th>'+T('Pos')+'</th><th>'+T('Driver')+'</th><th class="hs">'+T('Team')+'</th><th class="n">'+T('Time')+'</th><th class="n hp">'+T('Pen')+'</th>'+(ty?'<th>'+T('Tyres')+'</th>':'')+'<th class="n hp">'+T('Best lap')+'</th><th class="n">'+T('Pts')+'</th></tr></thead><tbody>'+
      o.map((c,i)=>{const down=(win.finK||R.laps)-(c.fin?c.finK:Math.max(0,Math.floor(c.P/G.track.L))),pts=i<wk.cls?PTS[i]||0:0;
        const tm=i===0?fmtTime(G.raceTime(c)):!c.fin&&i>=wk.cls?T('DNF'):down>0?T(down>1?'+{n} laps':'+{n} lap',{n:down}):c.fin?'+'+(G.raceTime(c)-G.raceTime(win)).toFixed(3):T('DNF');
        return '<tr class="'+(c===me?'me':'')+'"><td class="p">'+(i+1)+'</td><td class="d">'+sw(c.seat)+shortName(c.seat,me.seat)+'</td><td class="tm hs">'+esc(TEAMS[c.team].n)+'</td><td class="n">'+tm+'</td><td class="n pen hp">'+(c.pen?'+'+c.pen+'s':'')+'</td>'+(ty?'<td>'+c.ty.used.map(k=>ring(k)).join('')+'</td>':'')+'<td class="n hp '+(c.seat===R.fastSeat?'fl':'')+'">'+fmtTime(c.best)+'</td><td class="n b">'+(pts||'')+'</td></tr>'}).join('')+'</tbody></table></div>'+
      '<div class="row">'+(kind==='ch'?btn('hub',T('Standings'),1):btn('again',T('Another weekend'),1)+btn('setup',T('Change setup')))+btn('menu',T('Menu'))+'</div>';
  },
  hub(){
    const S=season,n=S.res.length,m=S.id.length,A=tables(S.res),B=n>1?tables(S.res.slice(0,-1)):null,over=n>=m;if(over)return V.champ();
    const ti=trackOf(S.id[n]),left=m-n,sure=n&&A.D[0].p-A.D[1].p>25*left;
    return '<h2>'+T('Championship')+'</h2><p class="sub">'+esc(T('Round {n} of {m}',{n:n+1,m})+' · '+trackName(ti)+' · '+lapsTxt(S.laps))+(sure?' · '+esc(T('{n} is champion already',{n:seatName(A.D[0].i,S.seat)})):'')+'</p>'+
      '<div class="cal">'+S.id.map((id,i)=>{const r=S.res[i],p=r?r.o.indexOf(S.seat)+1:0;return '<span class="'+(r?'dn1':i===n?'now':'')+'">'+(i+1)+' · '+esc(TRACKS[trackOf(id)].s)+(r?' <b>P'+p+'</b>':'')+'</span>'}).join('')+'</div>'+
      standings(A,B,S)+'<div class="row">'+(S.grid?btn('grid',T('Go to the grid'),1):btn('quali',T('Go to qualifying'),1)+btn('skipq',T('Skip to the grid')))+btn('menu',T('Menu'))+btn('drop',T('New season'))+'</div><p class="msg" id="wkMsg"></p>';
  },
  champ(){
    const S=season,A=tables(S.res),w=A.D[0],me=A.D.findIndex(d=>d.i===S.seat),my=A.D[me],poles=S.res.filter(r=>r.g===S.seat).length,fl=S.res.filter(r=>r.f===S.seat).length;
    const box=(n,l)=>'<div><b>'+n+'</b>'+esc(l)+'</div>';
    return '<div class="ch"><div class="k">'+esc(w.i===S.seat?T('You are the champion!'):T('Champion'))+'</div><div class="nm" style="color:'+(w.i===S.seat?'var(--yellow)':'inherit')+'">'+esc(seatName(w.i,S.seat))+'</div><div class="tm">'+sw(w.i)+' '+esc(TEAMS[w.i>>1].n+' · '+T('{n} points',{n:w.p}))+'</div>'+
      '<div class="tm" style="margin-top:6px">'+esc(T('Teams\' champion: {t}',{t:TEAMS[A.C[0].i].n}))+'</div>'+
      '<div class="st">'+box('P'+(me+1),T('Your season'))+box(my.p,T('Points'))+box(my.c[0],T('Wins'))+box(my.c[0]+my.c[1]+my.c[2],T('Podiums'))+box(poles,T('Poles'))+box(fl,T('Fastest laps'))+'</div></div>'+
      standings(A,null,S)+'<div class="row">'+btn('newseason',T('New season'),1)+btn('menu',T('Menu'))+'</div>';
  }
};
function tyreNote(k){const n=Math.max(1,Math.round(TY[k].life*wk.laps));return T(k===2?'Soft: the quickest, good for about {n} laps.':k===1?'Medium: a bit slower than soft, good for about {n} laps.':'Hard: the slowest at first, good for about {n} laps.',{n})}
function standings(A,B,S){
  const was=(L,i)=>L.findIndex(x=>x.i===i),mv=(i,j)=>j<0||i===j?'':i<j?' <small class="up">▲'+(j-i)+'</small>':' <small class="dn">▼'+(i-j)+'</small>';
  const drv=A.D.map((d,i)=>'<tr class="'+(d.i===S.seat?'me':'')+'"><td class="p">'+(i+1)+'</td><td class="d">'+sw(d.i)+shortName(d.i,S.seat)+(B?mv(i,was(B.D,d.i)):'')+'</td><td class="n hp">'+(d.c[0]||'')+'</td><td class="n b">'+d.p+'</td></tr>').join('');
  const con=A.C.map((d,i)=>'<tr class="'+(d.i===S.seat>>1?'me':'')+'"><td class="p">'+(i+1)+'</td><td class="d">'+sw(d.i*2)+esc(TEAMS[d.i].n)+(B?mv(i,was(B.C,d.i)):'')+'</td><td class="n b">'+d.p+'</td></tr>').join('');
  return '<div class="g2"><div><h3>'+T('Drivers')+'</h3><div class="sc" data-me="1"><table class="t"><thead><tr><th>'+T('Pos')+'</th><th>'+T('Driver')+'</th><th class="n hp">'+T('Wins')+'</th><th class="n">'+T('Pts')+'</th></tr></thead><tbody>'+drv+'</tbody></table></div></div>'+
    '<div><h3>'+T('Teams')+'</h3><div class="sc"><table class="t"><thead><tr><th>'+T('Pos')+'</th><th>'+T('Team')+'</th><th class="n">'+T('Pts')+'</th></tr></thead><tbody>'+con+'</tbody></table></div></div></div>';
}
function view(name){
  const back=name!=='results'&&!(G.race&&G.race.attract&&G.race.track===want(name));
  shown=name;G.state='menu';
  if(back){G.mode='attract';G.setupAttract(want(name))}
  G.hideScreens();G.showHud(false);sec.hidden=false;draw();sec.scrollTop=0;
  const m=$('wkCard').querySelector('[data-me] tr.me');if(m){const b=m.closest('.sc'),y=m.getBoundingClientRect().bottom-b.getBoundingClientRect().bottom;if(y>0)b.scrollTop=y+30}   // your own row in sight
  if(name==='hub'&&season&&season.res.length>=season.id.length)G.cam.watch=tables(season.res).D[0].i;   // behind the last screen, the champion's car
}
// the circuit behind each screen
function want(name){return name==='setup'?(kind==='ch'?trackOf(calendar(set.n)[0]):G.prefs.track):name==='hub'?trackOf(season.id[Math.min(season.res.length,season.id.length-1)]):wk?wk.track:G.prefs.track}
function draw(){
  const c=$('wkCard'),at=c.scrollTop;c.innerHTML=V[shown]();c.scrollTop=at;
  const s=c.querySelector('select[data-k="track"]');if(s)s.value=G.prefs.track;
}
const save=()=>store.set('gp',set);
sec.addEventListener('change',e=>{if(e.target.dataset.k==='track'){G.setTrackPref(e.target.value|0);$('trackSel').value=G.prefs.track;view('setup')}});
sec.addEventListener('click',e=>{
  const o=e.target.closest('button[data-k]'),b=e.target.closest('button[data-a]');
  if(o){const k=o.dataset.k,v=o.dataset.v;
    if(k==='seat')G.seat=v|0;else if(k==='comp')wk.comp=v|0;else if(k==='diff'){G.prefs.diff=v;store.set('diff',v);G.segSet($('diffSeg'),v)}else{set[k]=v|0;save()}
    draw();return}
  if(!b||b.disabled)return;const a=b.dataset.a,S=season;
  if(a==='menu'){++sess;G.toMenu()}
  else if(a==='setup')view('setup');
  else if(a==='go'){
    if(kind==='ch'){season={f:1,at:0,id:calendar(set.n),laps:set.laps,diff:G.prefs.diff,ty:set.ty,ru:set.ru,seat:G.seat,res:[],grid:null,times:null};saveSeason();view('hub')}
    else{wk=newWeekend(G.prefs.track,G.seat,set.laps,G.prefs.diff,set.ty,set.ru);if(set.q)startQuali();else skipQuali()}}
  else if(a==='again'){wk=newWeekend(wk.track,wk.seat,wk.laps,wk.diff,set.ty,set.ru);if(set.q)startQuali();else skipQuali()}
  else if(a==='quali'||a==='skipq'){round();if(a==='quali')startQuali();else skipQuali()}
  else if(a==='grid'){round();wk.grid=S.grid;wk.times=S.times||{};view('grid')}
  else if(a==='race')startRace();
  else if(a==='hub')view('hub');
  else if(a==='drop'){if(b.dataset.sure){newSeason()}else{b.dataset.sure=1;b.textContent=T('Yes, start again');$('wkMsg').textContent=T('This season and its points will be gone.')}}
  else if(a==='newseason')newSeason();
});
function newSeason(){season=null;try{localStorage.removeItem('ss:season')}catch(e){}G.cam.watch=-1;view('setup')}
function round(){const S=season;wk=newWeekend(trackOf(S.id[S.res.length]),S.seat,S.laps,S.diff,S.ty,S.ru)}
// ---------- the end of a session ----------
api.results=()=>{
  if(G.race.gp.q){closeQuali();return}
  const R=G.race,L=G.track.L,o=wk.order=G.order(),done=c=>c.fin?c.finK:Math.max(0,Math.floor(c.P/L));
  // classified: nine tenths of the winner's laps, rounded down. The order puts those who did more laps first
  const need=Math.floor(done(o[0])*.9);wk.cls=o.filter(c=>done(c)>=need).length;
  if(kind==='ch'){season.res.push({o:o.map(c=>c.seat),n:wk.cls,f:R.fastSeat,g:wk.grid[0]});season.grid=season.times=null;saveSeason()}
  view('results');
};
api.open=k=>{
  kind=k;season=k==='ch'?loadSeason():season;
  if(k==='ch'&&season&&DRIVERS[season.seat]){view('hub');return}
  view('setup');
};
document.addEventListener('backroom:lang',()=>{if(!sec.hidden)draw();sig=''});
// for the automated checks (window.__ss.GP)
if(navigator.webdriver)api.test={get wk(){return wk},set wk(v){wk=v},get season(){return season},tables,loadSeason,simLap,botTimes,prepare,refAt,pitOf,TY,PTS,set,view,startRace,startQuali,skipQuali,newWeekend,stopped,calendar,fit,setGrip,get kind(){return kind},set kind(v){kind=v}};
return api;
};
