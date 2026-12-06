// node accept.js <prompt index (bank)> <file of answers> [bankdir]   -> which lines the prompt refuses / how they read
const g=require('/home/user/ASCoding11.github.io/e63334287a3deaa3/deepword/tools/game.js').load({bank:process.argv[4]||undefined,files:'none'});
const p=g.P.find(x=>x.b===+process.argv[2]);g.loadList(p.L);
const all=process.argv[5]==='all';
for(const line of require('fs').readFileSync(process.argv[3],'utf8').split('\n')){const t=line.trim();if(!t||t[0]==='#')continue;
  const e=g.check(p,t);
  if(!e){const s=g.suggest(p,t);console.log('REFUSED  '+t+(s.length?'   (button: '+s.map(x=>x.raw).join(', ')+')':''))}
  else if(all||g.check.how!=='exact'||g.norm(e.raw)!==g.norm(t))console.log((g.check.how+'     ').slice(0,6)+'   '+t+' -> '+e.raw+'  [first spelling '+e.n+'; core '+(e.core?e.w:'-')+']')}
