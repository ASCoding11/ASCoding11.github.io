// Records picksFor(day) from the ORIGINAL page (git HEAD copy in orig-index.html) for 120 days, to picks-before.json.
const {load}=require('./lib'),fs=require('fs'),path=require('path');
const g=load({html:path.join(__dirname,'orig-index.html')});
const out={};const d=new Date(2026,10,1);
for(let i=0;i<120;i++){const k=String(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate());out[k]=g.picksFor(k);d.setDate(d.getDate()+1)}
fs.writeFileSync(path.join(__dirname,'picks-before.json'),JSON.stringify(out));
console.log('recorded',Object.keys(out).length,'days; 20261205 ->',JSON.stringify(out['20261205']));
