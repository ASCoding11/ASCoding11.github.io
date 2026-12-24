// roofs.mjs in.json out.json : a roof over every outline (straight skeleton), short hipped ends stood up into gables
import fs from 'fs'; import {createRequire} from 'module'; globalThis.self=globalThis; globalThis.window=globalThis; globalThis.document={currentScript:{src:''}}; globalThis.importScripts=()=>{}; globalThis.location={href:''}; const {SkeletonBuilder}=createRequire(import.meta.url)('straight-skeleton');
const inp=JSON.parse(fs.readFileSync(process.argv[2])),out={}; await SkeletonBuilder.init();
const area=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return a/2};
let bad=0,gab=0;
for(const b of inp){
  const rings=b.rings.map((r,i)=>{r=r.slice();if((area(r)>0)!==(i===0))r.reverse();return r});
  let s=null; try{s=SkeletonBuilder.buildFromPolygon(rings)}catch(e){}
  if(!s){bad++;continue}
  const V=s.vertices.map(v=>v.slice()),F=s.polygons.map(p=>p.slice());
  // faces that are a triangle on one outline edge
  const use=V.map(()=>[]);F.forEach((f,i)=>f.forEach(v=>use[v].push(i)));
  const gables=[];
  if(b.gable!==false)F.forEach((f,i)=>{
    const g=f.filter(v=>V[v][2]<1e-6),t=f.filter(v=>V[v][2]>=1e-6);
    if(g.length!==2||t.length!==1)return;
    const a=V[g[0]],c=V[g[1]],p=V[t[0]],L=Math.hypot(a[0]-c[0],a[1]-c[1]);
    if(L<(b.gmin||3.5)||L>(b.gmax||16))return;
    if(use[t[0]].length!==3)return;
    const mx=(a[0]+c[0])/2,my=(a[1]+c[1])/2;
    // only square-ish ends: the peak must stand straight in from the middle of the edge
    const off=Math.abs((p[0]-mx)*(c[0]-a[0])+(p[1]-my)*(c[1]-a[1]))/L; if(off>L*0.12)return;
    V[t[0]]=[mx,my,p[2]]; gables.push(i); gab++;
  });
  // ends that stand against a neighbour (stand: their two corners) go straight up, wherever the peak is
  if(b.stand)F.forEach((f,i)=>{
    const g=f.filter(v=>V[v][2]<1e-6),t=f.filter(v=>V[v][2]>=1e-6); if(g.length!==2||t.length!==1||use[t[0]].length!==3)return;
    const a=V[g[0]],c=V[g[1]],p=V[t[0]],near=(u,w)=>Math.hypot(u[0]-w[0],u[1]-w[1])<0.12; if(!b.stand.some(e=>near(e[0],a)&&near(e[1],c)||near(e[0],c)&&near(e[1],a)))return;
    const L2=(c[0]-a[0])**2+(c[1]-a[1])**2,s=((p[0]-a[0])*(c[0]-a[0])+(p[1]-a[1])*(c[1]-a[1]))/L2; if(s<0||s>1)return; V[t[0]]=[a[0]+(c[0]-a[0])*s,a[1]+(c[1]-a[1])*s,p[2]]; gables.push(i);
  });
  const faces=F.map((f,i)=>({v:f.map(k=>V[k].map(x=>+x.toFixed(2))),g:gables.includes(i)?1:0}));
  out[b.id]=faces;
}
fs.writeFileSync(process.argv[3],JSON.stringify(out)); console.log('roofs',Object.keys(out).length,'failed',bad,'gables',gab);
