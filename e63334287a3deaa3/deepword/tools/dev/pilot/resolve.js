// node resolve.js <curated file name> [bankdir]   -> every said/lure/gem/deep line whose shown name is not what was written
const fs=require('fs'),path=require('path');const DW='/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword';
const game=require(DW+'/tools/game.js'),cur=require(DW+'/tools/curate.js');
const g=game.load({rank:false,bank:process.argv[3]||undefined}),dir=path.join(DW,'tools/curated'),C=cur.readCurated(g,dir);
const f=cur.parseFile(dir,process.argv[2]);const key=[...g.lists].find(k=>g.fileOf(k)===f.bankFile);const R=cur.compile(g,C,key);
const p=f.kind==='prompt'?g.P.find(x=>x.b===f.pindex):g.makePrompt({q:'\u0001r',L:key,f:''});const m=g.mapOf(p);
let n=0;for(const s of ['said','lure','gem','deep'])for(const x of (f.sec[s]||[])){if(x.text==null)continue;const e=m.get(g.norm(x.text));n++;
  if(!e)console.log(s+': '+x.text+' -> NOT FOUND');else if(g.norm(e.raw)!==g.norm(x.text))console.log(s+': '+x.text+' -> shown as "'+e.raw+'"  (first spelling '+e.n+(e.core?', hand-written '+e.w:'')+'; '+e.al.length+' spellings: '+e.al.slice(0,8).join(', ')+')')}
console.log(n+' lines checked');
