// T=<tests dir> SEEDS=a-b node missed.js : tail-check's part `missed` with known dice
const {page,run}=require('./lib'), fs=require('fs'); const BOT=fs.readFileSync(__dirname+'/tail-bot.js','utf8');
const [a,z]=process.env.SEEDS.split('-').map(Number), ids=(process.env.IDS||'paper,twin,shade,door,cut,hail,walk').split(',');
run({ async m(b){ const p=await page(b); await p.evaluate(BOT); await p.evaluate(()=>{RP._noDraw=true;const t=__RP__;t.start('tail');t.step(2);const a=RP.Cam.yaw;t.look(50,0);t.step(1);BOT.k=(a-RP.Cam.yaw)/50;});
 for(let s=a;s<=z;s++) for(const id of ids){ await p.waitForTimeout(1500); const r=await p.evaluate(([id,s])=>{ let hit=0,end=null; Math.random=RP.M.rng(s*131+7); RP.Run.cp=0;RP.Run.cpPos=null;RP.Run.cpS=null;__RP__.start('tail'); const log=[]; let was='';
  const r=BOT.run({fps:30,wrong:[id],max:420,at:(S,tl)=>{ const k=[S,!!tl.cold,tl.bt[id],tl.w,tl.lost].join('/'); if(k!==was){was=k;log.push(Math.round(RP.G.mission.t||RP.G.time)+':'+k);} if(!hit&&tl.bt[id]===0&&S<4&&!tl.cold){hit=1;RP.Tail.chill(RP.G.mission);} if(S===4&&!end)end=tl.bt[id]; }}); return {hit,end,most:r.most,lost:r.lost,won:r.won,step:JSON.stringify(r.step),notes:r.notes,res:r.result.slice(0,140),log}; },[id,s]);
  const ok=r.hit&&r.end===-1&&r.most>=1&&r.lost===1; console.log(ok?'ok':'BAD',s,id,ok?'':JSON.stringify(r)); } } });
