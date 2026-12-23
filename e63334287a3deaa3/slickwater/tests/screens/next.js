// After the first job: the card, the news and what comes next, one after the other.  node tests/play.js tests/screens/next.js
await ev(async()=>{const R=__RP__;await R.start('new');for(let i=0;i<20;i++)R.sim(15);});
await ev(()=>{const g=RP.Story.curb('garage'),d=RP.Run.cur.cars.duchess;RP.Story.put(d,g);const mm=RP.Run.cur;RP.Talk.hush();mm.step=mm.def.steps.length-1;mm.over=true;});
const txt=()=>ev(()=>{const see=e=>{let o=1;for(let k=e;k;k=k.parentElement){const c=getComputedStyle(k);if(c.display==='none'||c.visibility==='hidden')return false;o*=+c.opacity;}return o>.2;};return['#card','#objective','#way','#hint','#prompt','#tUse','#callout','#ping','#feed','#subs','#results','#screen-results','#purse'].map(s=>{const e=document.querySelector(s);return e&&see(e)&&e.innerText.trim()?s+': '+e.innerText.replace(/\s+/g,' ').trim():'';}).filter(Boolean).join(' | ');});
let was='',said='',n=0;for(let i=0;i<26;i++){await ev(()=>__RP__.sim(60));const t=await txt();const k=t.replace(/\d+/g,'');if(k!==was){was=k;said+=t;log(i+' s',t.slice(0,400));if(n<14)await shot('a'+String(++n).padStart(2,'0'));}}
log(await ev(()=>JSON.stringify({route:RP.Marks.route,marks:Object.values(RP.Marks.all).filter(m=>!m.quiet).slice(0,12).map(m=>[m.id,m.name,m.icon])})));
ok('it says what comes next', await ev(() => /^job\./.test(RP.Marks.route || '')) && /Lunch Rush|hora del almuerzo/.test(said));
