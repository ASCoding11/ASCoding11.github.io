// node mkwave.js <name> <cats comma list | 'A4'> <nWorkflows> : writes wave-<name>.json = [[batch,...] per workflow]
const fs=require('fs');const ps=require('./prompts-all.json'),lists=require('./cur-lists.json');
const [name,catsArg,nwf]=process.argv.slice(2);
const a4=new Set();for(const p of ps){if(p.f&&/[a-z]{3,}/.test(p.f))a4.add(p.L)}
const MERGED={allanimals:1,allcities:1,produce:1};
const done=new Set(fs.existsSync('waves-done.json')?JSON.parse(fs.readFileSync('waves-done.json','utf8')):[]);
let pick;
if(catsArg==='A4')pick=lists.filter(l=>a4.has(l.L)||MERGED[l.L]);
else{const cats=catsArg.split(',');pick=lists.filter(l=>cats.includes(l.cat)&&!a4.has(l.L)&&!MERGED[l.L]);}
pick=pick.filter(l=>!done.has(l.L));
const CAP=+process.env.CAP||4.6,MAXL=+process.env.MAXL||4;
const batches=[];
for(const cat of [...new Set(pick.map(l=>l.cat))]){
  const ls=pick.filter(l=>l.cat===cat).sort((a,b)=>b.w-a.w);let cur=[],cw=0;
  for(const l of ls){if(l.w>=3.2){batches.push({cat,lists:[l.L],w:l.w});continue}
    if(cw+l.w>CAP||cur.length>=MAXL){batches.push({cat,lists:cur.map(x=>x.L),w:cw});cur=[];cw=0}cur.push(l);cw+=l.w}
  if(cur.length)batches.push({cat,lists:cur.map(x=>x.L),w:cw})}
// attach prompt info for the agent prompt
const byL={};for(const p of ps){(byL[p.L]=byL[p.L]||[]).push(p.i+' '+p.q)}
for(const b of batches)b.info=b.lists.map(L=>L+': '+byL[L].slice(0,6).join(' / ')+(byL[L].length>6?' / … ('+byL[L].length+' questions)':'')).join('\n');
// deal the batches round-robin into workflows so categories spread
const n=+nwf||8;const groups=Array.from({length:n},()=>[]);batches.forEach((b,i)=>groups[i%n].push(b));
fs.writeFileSync('wave-'+name+'.json',JSON.stringify(groups));
console.log(pick.length,'lists ->',batches.length,'batches ->',n,'workflows of',groups.map(g=>g.length).join(','));
console.log(batches.slice(0,5).map(b=>b.lists.join('+')).join(' | '));
