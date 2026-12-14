#!/usr/bin/env node
// Rampline glitch check: drives the real car physics (the RL module in ../index.html) over every built-in track and
// over every piece and every pair of pieces, and counts the ways a car gets caught on the track.
//
//   node e63334287a3deaa3/rampline/tests/glitch-check.js            everything (a few minutes)
//   node e63334287a3deaa3/rampline/tests/glitch-check.js --quick    each piece on its own instead of every pair
//   ... --pv 3                                                     drive with older contact rules, to compare
//   ... --part tracks,pieces,wander                                only some parts
//   ... --file other.html                                           another copy of the page (e.g. from git show)
//
// What it counts (per part):
//   snags     a sphere caught on an edge or on the back of a face (the lip of a ramp, a seam, a barrier's open end)
//             and losing more than 1.5 m/s into it; real walls are faces, and touching them is not a snag
//   falls     a car sent back to a checkpoint (or the start) because it left the track
//   stuck     on the road, holding go, under 1 m/s for 2 s
//   unfinished  never reached the finish
//   sunk      on the road with road just above it (sunk into the slab)
//   replay    the bot's recorded inputs driven again give a different time (must be 0)
// The tracks part is the checking bot (runBot) in four styles; pieces is a driver that follows the line at 0 m and
// 2.4 m either side of the middle, as fast as the bot's own speed plan allows, capped at 30, 50 and 75 m/s; wander is the
// same driver on the built-in tracks, drifting across the road like a person does.
'use strict';
const fs=require('fs'),path=require('path');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]};
const flag=k=>process.argv.includes('--'+k);
const file=arg('file',path.join(__dirname,'..','index.html'));
const html=fs.readFileSync(file,'utf8'),a=html.indexOf('// ==CORE=='),b=html.indexOf('// ==/CORE==');
if(a<0||b<0)throw new Error('no RL core in '+file);
// a hook in collide() so the check can see each contact (what was hit, and how)
let src=html.slice(a,b);const HOOK='touched=true;';
if(src.includes(HOOK))src=src.replace(HOOK,HOOK+'if(globalThis.__rlhit)globalThis.__rlhit(B,car,bi,bm,v);');
const RL=new Function(src+'\nreturn RL;')();
const pv=+arg('pv',RL.PHYS_NOW);
const parts=(arg('part','tracks,pieces,wander')).split(',');
const {len,sub,dot,madd,mul,norm,cross}=RL.v,DT=RL.DT;
const pid=(B,i)=>{const pc=B.pcs[i];return pc&&RL.PIECES[pc.t]?RL.PIECES[pc.t].id:'?'};

// ---- watching one car: steps it and counts snags and sinking ----
function Watch(B,car,tally){this.B=B;this.car=car;this.t=tally}
Watch.prototype.step=function(inp){
  const B=this.B,car=this.car,hits=[];
  globalThis.__rlhit=(B,c,bi,bm,v)=>{const o=bi*24;hits.push({bi,vn:dot(v,bm),cos:bm[0]*B.D[o+9]+bm[1]*B.D[o+10]+bm[2]*B.D[o+11],gr:c.gr})};
  const resp=car.resp;RL.step(B,car,inp);globalThis.__rlhit=null;
  if(car.resp!==resp||car.out>0)return;
  for(const h of hits)if(h.vn<-1.5&&h.cos<0.9){this.t.count('snags',pid(B,B.PC[h.bi])+(h.cos<0?' (back of a face)':' (edge)')+(B.TY[h.bi]?'':' road')+(h.gr?' on the road':' in the air'));break}
  if(car.gr){const up=RL.rayCast(B,car.p,car.n,1.2,true,car.n);if(up&&up.d<0.9)this.t.count('sunk',pid(B,up.pc))}
};
function Tally(name){this.name=name;this.n={runs:0,snags:0,falls:0,stuck:0,unfinished:0,sunk:0,replay:0};this.by={}}
Tally.prototype.count=function(k,what,n){n=n||1;this.n[k]=(this.n[k]||0)+n;if(what){const key=k+': '+what;this.by[key]=(this.by[key]||0)+n}};
Tally.prototype.print=function(){
  console.log('\n'+this.name+'  '+Object.entries(this.n).map(([k,v])=>k+' '+v).join(', '));
  const top=Object.entries(this.by).sort((x,y)=>y[1]-x[1]).slice(0,flag('all')?999:12);
  for(const [k,v] of top)console.log('  '+String(v).padStart(6)+'  '+k);
};

// ---- a driver: the line at an offset, the bot's speed plan, the air brake in the air ----
function drive(B,o,watch){
  const car=RL.newCar(B,o.pv),P=B.path,PH=RL.PH;if(o.v0)car.v=mul(car.f,o.v0);
  const w=watch?new Watch(B,car,watch):null;let idx=0,stuck=0;
  for(let k=0;k<Math.round((o.maxT||40)/DT);k++){
    if(car.fin>=0)break;
    let bi=idx,bd=Infinity;for(let i=Math.max(0,idx-6);i<Math.min(P.length,idx+60);i++){const d=len(sub(P[i].p,car.p));if(d<bd){bd=d;bi=i}}idx=bi;
    const spd=len(car.v);let ti=idx;while(ti<P.length-1&&P[ti].s-P[idx].s<3+spd*0.2)ti++;
    const n=car.gr?car.n:car.u,f=norm(madd(car.f,n,-dot(car.f,n)),car.f),s=cross(n,f);
    const ta=car.pv>=3&&P[ti].ft?P[ti].ft:P[ti].t,off=(o.off||0)+(o.weave?o.weave*Math.sin(k*DT*2.2):0);
    const ang=Math.atan2(dot(ta,s),dot(ta,f))-Math.atan(1.8*(dot(sub(car.p,P[idx].p),s)+off)/(spd+3));
    let inp=0;if(car.gr){if(ang>0.02)inp|=4;else if(ang<-0.02)inp|=8}
    let tgt=Infinity,need=0,cap=Infinity,brk=0;
    for(let i=idx;i<P.length&&P[i].s-P[idx].s<130;i++){const pi=P[i],dd=pi.s-P[idx].s;
      if(i>idx&&!pi.j&&!P[i-1].j)brk+=pi.s-P[i-1].s;
      if(pi.jv&&dd<50)need=Math.max(need,pi.jv);if(pi.jm&&dd<90)cap=Math.min(cap,pi.jm);
      if(pi.vc&&!pi.j)tgt=Math.min(tgt,Math.sqrt(pi.vc*pi.vc*1.05+2*PH.brake*0.75*brk));
      if(pi.j||pi.k<1e-3)continue;const vl=Math.sqrt(PH.grip*1.26*(1+2.2*pi.bank)*(pi.w<6?0.85:1)/pi.k)+2;
      tgt=Math.min(tgt,Math.sqrt(vl*vl+2*PH.brake*0.75*brk))}
    let V=Math.min(o.V,Math.min(Math.max(tgt,need),Math.max(cap,need)));if(need)V=Math.max(V,need);
    if(spd<V-0.5)inp|=1;else if(spd>V+1.5&&car.gr)inp|=2;
    if(!car.gr)inp|=32;
    if(car.gr&&spd<1&&k>120)stuck++;else stuck=0;
    if(w)w.step(inp);else RL.step(B,car,inp);
    if(stuck>240)return {car,stuck:true};
  }
  return {car,stuck:false};
}

const t0=Date.now();
console.log('Rampline glitch check: contact rules '+pv+(pv===RL.PHYS_NOW?' (the current ones)':'')+', '+path.basename(file));

if(parts.includes('tracks')){
  const T=new Tally('Built-in tracks, checking bot (4 styles)');
  RL.TRACKS.forEach((d,i)=>{const B=RL.buildTrack(RL.trackOf(i));
    for(const st of [{ag:0.8,jk:1},{ag:1,jk:1},{ag:1.2,jk:1.05},{ag:1.1,jk:0.95}]){
      const r=RL.runBot(B,Object.assign({pv},st));T.count('runs');
      const car=RL.newCar(B,pv),w=new Watch(B,car,T);for(let k=0;k<r.rec.length;k++)w.step(r.rec[k]);
      if(car.fin!==r.time)T.count('replay',d.id);
      if(!r.fin)T.count('unfinished',d.id);if(r.falls)T.count('falls',d.id,r.falls);
    }});
  T.print();
}

if(parts.includes('pieces')){
  const V=[];const add=(n,f)=>V.push([n,f]);
  add('straight',c=>c.s());add('boost',c=>c.boost());add('checkpoint',c=>c.cp());add('ring',c=>c.ring());
  for(const z of ['S','M','L','X']){add('curve '+z+' left',c=>c.L(z));add('curve '+z+' right',c=>c.R(z))}
  add('S-bend left',c=>c.sL());add('S-bend right',c=>c.sR());
  add('slope up',c=>c.up());add('slope down',c=>c.down());add('steep up',c=>c.up('steep'));add('steep down',c=>c.down('steep'));
  add('long climb',c=>c.climb());add('long drop',c=>c.drop());add('climbing curve L',c=>c.cuL());add('climbing curve R',c=>c.cuR());
  add('dropping curve L',c=>c.cdL());add('dropping curve R',c=>c.cdR());add('bump',c=>c.bump());
  add('bank M left',c=>c.bL('M'));add('bank M right',c=>c.bR('M'));add('bank L left',c=>c.bL('L'));add('bank L right',c=>c.bR('L'));
  add('loop left',c=>c.loop('L'));add('loop right',c=>c.loop('R'));add('wall ride right',c=>c.wall('R'));add('wall ride left',c=>c.wall('L'));
  add('narrow',c=>c.narrow());add('gap',c=>c.gap());add('platform',c=>c.plat());add('platform turn',c=>c.plat('L'));
  add('kicker',c=>c.ramp().jump(2,0,30));add('big ramp',c=>c.ramp(true).jump(4,-1,27));
  const quick=flag('quick'),T=new Tally('Pieces'+(quick?' (each on its own)':' (every pair, both ways round)')+', speeds 30/50/75 m/s, lines -2.4/0/+2.4 m');
  for(const A of V)for(const Bv of quick?[['straight',c=>c.s()]]:V){
    const c=new RL.Course('t');c.y=10;c.start().s(3);let tr;
    try{A[1](c);Bv[1](c);c.s(8).fin();tr=c.done()}catch(e){continue}
    if(RL.overlaps(tr.pieces).size)continue;
    const B=RL.buildTrack(tr),pair=A[0]+' > '+Bv[0];
    for(const sp of [30,50,75])for(const off of [0,-2.4,2.4]){
      T.count('runs');const r=drive(B,{V:sp,v0:30,off,pv},T);
      if(r.stuck)T.count('stuck',pair);else if(r.car.fin<0)T.count('unfinished',pair);
      if(r.car.falls)T.count('falls',pair,r.car.falls);
    }}
  T.print();
}

if(parts.includes('wander')){
  const T=new Tally('Built-in tracks, a driver wandering across the road (9 ways each)');
  RL.TRACKS.forEach((d,i)=>{const B=RL.buildTrack(RL.trackOf(i));
    for(const weave of [0,1.2,2.2])for(const off of [0,-1.5,1.5]){T.count('runs');
      const r=drive(B,{V:120,off,weave,pv,maxT:150},T);
      if(r.stuck)T.count('stuck',d.id);else if(r.car.fin<0)T.count('unfinished',d.id);
      if(r.car.falls)T.count('falls',d.id,r.car.falls)}});
  T.print();
}
console.log('\n'+((Date.now()-t0)/1000).toFixed(0)+' s');
