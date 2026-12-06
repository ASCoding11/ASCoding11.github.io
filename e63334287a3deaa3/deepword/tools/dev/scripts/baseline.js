const DW=require('./harness-orig.js');DW.loadAll();
const fs=require('fs');const probes=JSON.parse(fs.readFileSync('probes.json','utf8'));
const kinds=['obvious','common','lesser','deep','lures'];const st={},cat={},misses={};
const add=(o,k,ok)=>{o[k]=o[k]||[0,0];o[k][1]++;if(ok)o[k][0]++};
let vOK=0,vN=0,vWrong=0;
for(const pr of probes){const p=DW.P[pr.i];if(!p)continue;
  for(const k of kinds)for(const a of pr[k]||[]){const e=DW.check(p,a);add(st,k,!!e);add(cat,p.cat+':'+k,!!e);
    if(!e){(misses[p.L]=misses[p.L]||[]).push({i:pr.i,a,k})}}
  for(const v of pr.variants||[]){if(!v||v.length<2)continue;vN++;const e=DW.check(p,v[0]),m=DW.check(p,v[1]);if(e&&m&&e.n===m.n)vOK++;else if(e&&m)vWrong++;else (misses[p.L]=misses[p.L]||[]).push({i:pr.i,a:v[0],k:'variant of '+v[1]})}
}
console.log('ACCEPTED by kind (baseline, original game):');for(const k of kinds)console.log(' ',k,st[k][0]+'/'+st[k][1],(100*st[k][0]/st[k][1]).toFixed(1)+'%');
console.log('  variants same-answer',vOK+'/'+vN,(100*vOK/vN).toFixed(1)+'%','(resolved to a different answer:',vWrong+')');
const cats=[...new Set(DW.P.map(p=>p.cat))];
console.log('deep accepted by category:');for(const c of cats){const d=cat[c+':deep'],l=cat[c+':lesser'],o=cat[c+':common'];console.log('  '+c.padEnd(8),'deep',(100*d[0]/d[1]).toFixed(0)+'%','lesser',(100*l[0]/l[1]).toFixed(0)+'%','common',(100*o[0]/o[1]).toFixed(0)+'%')}
fs.writeFileSync('probe-misses.json',JSON.stringify(misses));
const worst=Object.entries(misses).map(([L,m])=>[L,m.length]).sort((a,b)=>b[1]-a[1]).slice(0,25);console.log('lists with most misses:',worst.map(x=>x.join(':')).join(' '));
const ex=Object.entries(misses).filter(([L])=>['animals','fruits','melts','countries','superheroes','sports','@words'].includes(L));for(const [L,m] of ex)console.log(L,'→',m.slice(0,14).map(x=>x.a+'('+x.k[0]+')').join(', '));
