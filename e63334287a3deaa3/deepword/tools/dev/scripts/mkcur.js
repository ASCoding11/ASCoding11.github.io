const fs=require('fs'),vm=require('vm');const D='/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/';
const ps=JSON.parse(fs.readFileSync('prompts-all.json','utf8'));const misses=JSON.parse(fs.readFileSync('probe-misses.json','utf8'));
const ctx={};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync('orig/e63334287a3deaa3/deepword/bank/index.js','utf8'),ctx);const IX=ctx.DW_EXT.index;
const by=new Map();for(const p of ps){if(p.L==='@words')continue;if(!by.has(p.L))by.set(p.L,{L:p.L,file:IX[p.L]?IX[p.L][0]:null,n:IX[p.L]?IX[p.L][1]:0,cats:new Set(),ps:[]});const o=by.get(p.L);o.cats.add(p.cat);o.ps.push({i:p.i,q:p.q,f:p.f})}
const MERGED={allanimals:1,allcities:1,produce:1};
const lists=[...by.values()].map(o=>({L:o.L,file:o.file,n:o.n,cat:[...o.cats][0],np:o.ps.length,nf:o.ps.filter(p=>p.f).length,miss:(misses[o.L]||[]).length,q:o.ps[0].q}));
for(const l of lists)l.w=1+0.35*l.nf+0.1*(l.np-l.nf)+(l.n>1500?0.6:0)+(l.miss>20?0.5:0);
const w1=lists.filter(l=>!MERGED[l.L]).sort((a,b)=>a.cat.localeCompare(b.cat)||b.w-a.w);
const batches=[];const CAP=7.5;
for(const cat of [...new Set(w1.map(l=>l.cat))]){const ls=w1.filter(l=>l.cat===cat);let cur=[],cw=0;
  for(const l of ls){if(l.w>=4.5){batches.push({cat,lists:[l.L],w:l.w});continue}
    if(cw+l.w>CAP||cur.length>=7){batches.push({cat,lists:cur.map(x=>x.L),w:cw});cur=[];cw=0}cur.push(l);cw+=l.w}
  if(cur.length)batches.push({cat,lists:cur.map(x=>x.L),w:cw})}
fs.writeFileSync('cur-lists.json',JSON.stringify(lists));fs.writeFileSync('cur-batches.json',JSON.stringify(batches));
console.log(lists.length,'lists;',batches.length,'batches wave1; by cat:',[...new Set(batches.map(b=>b.cat))].map(c=>c+':'+batches.filter(b=>b.cat===c).length).join(' '));
console.log('heavy:',lists.filter(l=>l.w>=3).map(l=>l.L+'('+l.np+'p/'+l.nf+'f,'+l.n+')').join(' '));
console.log('merged:',lists.filter(l=>MERGED[l.L]).map(l=>l.L+'('+l.np+'p/'+l.nf+'f)').join(' '));
console.log('sample batches:',batches.slice(0,4).map(b=>b.lists.join('+')).join(' | '));
