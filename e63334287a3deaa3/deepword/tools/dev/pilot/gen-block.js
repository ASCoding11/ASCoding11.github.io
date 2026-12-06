// node gen-block.js            rewrites the generated block at the end of tools/curated/l-animals.txt
// The block gives the list "animals" (Name an animal) every hand-written animal, and every hand-written spelling,
// that the lists behind "allanimals" (the letter prompts) have in prompts.js and "Name an animal" refuses.
// It reads the hand-written part of the file first (everything above the marker), so nothing is added twice.
const fs=require('fs'),path=require('path');
const DW='/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword';
const F=path.join(DW,'tools/curated/l-animals.txt'),MARK='# ---- generated block (see the note above it): do not edit by hand below this line ----';
let text=fs.readFileSync(F,'utf8');const at=text.indexOf(MARK);if(at>=0)text=text.slice(0,at);text=text.replace(/\n+$/,'\n');
fs.writeFileSync(F,text); // the hand part alone, so compile() below sees just that
const game=require(DW+'/tools/game.js'),cur=require(DW+'/tools/curate.js'),{flagged}=require(DW+'/tools/check-safe.js');
const g=game.load({rank:false,files:['animals']}),C=cur.readCurated(g,path.join(DW,'tools/curated'));cur.compile(g,C,'animals');
const p=g.P[59],map=()=>g.mapOf(p);
const cap=s=>s.replace(/(^|[\s-])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
const news=[],spell=[],claimed=new Set(),flag=[];
const ok=a=>{const y=g.check(p,a);return y&&(g.check.how==='exact'||g.check.how==='same')?y:null};
for(const e of g.listEntries('allanimals')){
  if(flagged(e.n)){flag.push(e.n);continue}
  const x=ok(e.raw);
  if(!x){
    const sp=[];for(const a of e.al.slice(1)){if(flagged(a)||claimed.has(a)||ok(a))continue;sp.push(a);claimed.add(a)}
    if(claimed.has(e.n))continue;claimed.add(e.n);
    news.push([cap(e.raw)].concat(sp).join('|'));
  }else if(x.core||x.n===e.n){ // the same animal, hand-written here too or under the same first name: only its missing spellings
    const sp=[];for(const a of e.al.slice(1)){if(flagged(a)||claimed.has(a)||ok(a))continue;sp.push(a);claimed.add(a)}
    if(sp.length)spell.push(x.n+'|'+sp.join('|'));
  }
}
const block=[MARK,'# '+news.length+' animals and '+spell.length+' lines of spellings, written by a script from the game\'s own hand-written lists in',
  '# prompts.js (the lists "allanimals" is made of), so that "Name an animal" takes everything the letter prompts take.',
  '# After a full rebuild of bank/ most of these are in the data: delete the lines `check` then reports as "already counts".'].concat(spell,news);
fs.writeFileSync(F,text+block.join('\n')+'\n');
console.log('wrote '+news.length+' answers and '+spell.length+' spelling lines; school-safe filter left out: '+(flag.join(', ')||'none'));
