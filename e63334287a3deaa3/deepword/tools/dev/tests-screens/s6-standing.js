// The results line, case by case (SPEC section 6): only eight-answer divers count; everyone is scored with the same
// rule and seed; an answer longer than 40 characters still resolves; nothing when alone, offline, or when one of
// the eight lists gave up loading or never got its tail.
const {chromium}=require('playwright');
const {serve,open,ok,eq,done}=require('./slib');
const DAY='20261205';
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const scene=async(setup)=>{const o=await open(browser,srv.url,'desk');
      await o.page.evaluate(async({DAY})=>{const w=window.__dw;w.setToday(DAY);w.toMenu();const ps=w.picksFor(DAY).map(i=>w.P[i]);for(const p of ps){await w.loadExt(p.L);await w.extFull(p.L)}
        window.__rows=[];window.__reads=0;
        const snap={forEach(cb){for(const [k,v] of window.__rows)cb({key:k,val:()=>v})}};
        w.Net.init=async()=>{};w.Net.ready=true;w.Net.uid='me';w.Net.db={ref:()=>({set:async()=>{},once:async()=>{window.__reads++;return snap}})};
        window.__top=ps.map(p=>w.said(p)[0].n);window.__ps=ps},{DAY});
      return o};
    // finish a Daily whose eight answers are `mine` (first spellings) and read the line
    const finish=async(page,mine)=>{await page.evaluate(async mine=>{const w=window.__dw;w.startDive(true);await new Promise(r=>setTimeout(r,50));
        const ps=window.__ps;w.D.ans=mine||window.__top.slice();w.D.pts=w.D.ans.map((a,i)=>w.score(ps[i],a?w.byN(ps[i]).get(a):null,w.D.seed));w.D.rs=w.D.pts.slice();w.D.ks=ps.map(()=>1);w.D.ns=ps.map(()=>1);w.D.total=w.D.pts.reduce((a,b)=>a+b,0);w.D.i=8;w.finishDive()},mine||null);
      await page.waitForTimeout(900);return page.evaluate(()=>{const el=document.getElementById('rRank');return{text:el.hidden?'':el.textContent,reads:window.__reads,total:window.__dw.D.total}})};
    // ---- 1. a long answer (over 40 characters) resolves; part-way and empty nodes don't count; my own node is skipped
    {const {page,errors,ctx}=await scene();
     const LONG='A Very Long Piece Of Clothing Whose Name Runs Well Past Forty Characters';
     const r=await page.evaluate(LONG=>{const w=window.__dw;DW_EXT.rank('clothing',{v:1,a:LONG});const p=window.__ps[7],e=w.check(p,LONG),top=window.__top;
       window.__rows=[['a',{n:'A',a:top.slice(0,7).concat(e.n).join(';')}],['half',{n:'H',a:top.slice(0,5).join(';')}],['nine',{n:'9',a:top.concat('x').join(';')}],['empty',{n:'E',a:''}],['nostr',{n:'N'}],['me',{n:'M',a:top.slice(0,7).concat(e.n).join(';')}]];
       return{n:e.n.length,R:w.rankInfo(p,e,'20261205').R,entry:(w.slotEntry(p,e.n)||{}).n===e.n}},LONG);
     ok(r.n>40&&r.R===90&&r.entry,'1: a '+r.n+'-character answer resolves and scores 90');
     const f=await finish(page);
     eq([f.text,f.reads],['2nd of 2 divers so far today',1],'1: one finished diver, deeper through the long answer; part-way, nine-slot, empty and my own nodes left out; one read');
     // and the per-prompt count sees the long answer too
     const c=await page.evaluate(async()=>{const w=window.__dw;w.setToday('20261205');w.D.picks=window.__ps.map(p=>p.i);w.Daily.day='20261205';const e=w.byN(window.__ps[7]).get(window.__rows[0][1].a.split(';')[7]);return w.Daily.counts(7,e.n)});
     eq([c.k,c.n],[2,3],'1: "1 other diver said this" also works for the long answer (two said it, three answered that prompt)');
     eq(errors,[],'1: no console errors');await ctx.close()}
    // ---- 2. ties, places and percentages
    {const {page,errors,ctx}=await scene();
     await page.evaluate(()=>{const w=window.__dw,ps=window.__ps,top=window.__top,deep=ps.map(p=>{let b=null,m=0;for(const e of w.entriesOf(p)){const R=w.rankInfo(p,e,'20261205').R;if(R>m){m=R;b=e}}return b.n});
       window.__mk=(nDeep)=>top.map((t,i)=>i<nDeep?deep[i]:t).join(';');
       // 4 deeper than a diver with three deep answers, 2 level, 6 shallower
       window.__rows=[8,8,5,4,3,3,2,2,1,1,0,0].map((n,i)=>['d'+i,{n:'D'+i,a:window.__mk(n)}])});
     const mine=await page.evaluate(()=>window.__mk(3).split(';'));
     const f=await finish(page,mine);
     eq(f.text,'Deeper than 50% of divers so far today','2: twelve others, six of them shallower: 50%');
     eq(errors,[],'2: no console errors');await ctx.close()}
    {const {page,errors,ctx}=await scene();
     await page.evaluate(()=>{const w=window.__dw,ps=window.__ps,top=window.__top,deep=ps.map(p=>{let b=null,m=0;for(const e of w.entriesOf(p)){const R=w.rankInfo(p,e,'20261205').R;if(R>m){m=R;b=e}}return b.n});
       window.__mk=(nDeep)=>top.map((t,i)=>i<nDeep?deep[i]:t).join(';');window.__rows=[8,3,3,0].map((n,i)=>['d'+i,{n:'D'+i,a:window.__mk(n)}])});
     const f=await finish(page,await page.evaluate(()=>window.__mk(3).split(';')));
     eq(f.text,'2nd of 5 divers so far today','2: four others, one deeper, two level: 2nd of 5');
     eq(errors,[],'2b: no console errors');await ctx.close()}
    // ---- 2c. alone: nobody else has finished (only part-way divers)
    {const {page,errors,ctx}=await scene();
     await page.evaluate(()=>{window.__rows=[['h1',{n:'H',a:window.__top.slice(0,7).join(';')}],['h2',{n:'H',a:''}]]});
     const f=await finish(page);eq([f.text,f.reads],['',1],'2c: nobody else finished: no line (the nodes were still read once)');eq(errors,[],'2c: no console errors');await ctx.close()}
    // ---- 3. nothing when one of the eight lists gave up loading
    {const {page,errors,ctx}=await scene();
     await page.evaluate(()=>{window.__rows=[0,1,2].map(i=>['d'+i,{n:'D',a:window.__top.join(';')}]);window.__dw.extGaveUp.add(window.__ps[3].L)});
     const f=await finish(page);eq(f.text,'','3: a list that gave up loading: no line');eq(errors,[],'3: no console errors');await ctx.close()}
    // ---- 4. nothing when a list's tail never came (its deep answers can't be read)
    {const o=await open(browser,srv.url,'desk'),page=o.page;
     const info=await page.evaluate(day=>{const w=window.__dw,p=w.P[w.picksFor(day)[7]];return{L:p.L,file:DW_EXT.index[p.L][0],count:DW_EXT.index[p.L][1]}},DAY);
     await page.route('**/bank/'+info.file+'.*.js',r=>r.fulfill({status:404,body:'no'}));
     await page.evaluate(async({DAY,info})=>{const w=window.__dw;w.setToday(DAY);w.toMenu();DW_EXT.index[info.L]=[info.file,info.count+5,2];const ps=w.picksFor(DAY).map(i=>w.P[i]);for(const p of ps){await w.loadExt(p.L);await w.extFull(p.L)}
       window.__ps=ps;window.__top=ps.map(p=>w.said(p)[0].n);window.__rows=[0,1,2].map(i=>['d'+i,{n:'D',a:window.__top.join(';')}]);window.__reads=0;
       const snap={forEach(cb){for(const [k,v] of window.__rows)cb({key:k,val:()=>v})}};
       w.Net.init=async()=>{};w.Net.ready=true;w.Net.uid='me';w.Net.db={ref:()=>({set:async()=>{},once:async()=>{window.__reads++;return snap}})}},{DAY,info});
     const f=await finish(page);eq(f.text,'','4: a list whose tail never loaded: no line');
     eq(o.errors.filter(e=>!/404/.test(e)),[],'4: no console errors (but the 404 itself)');await o.ctx.close()}
    // ---- 5. nothing when the database read fails or is slow, and nothing offline
    {const {page,errors,ctx}=await scene();
     await page.evaluate(()=>{const w=window.__dw;w.Net.db={ref:()=>({set:async()=>{},once:()=>Promise.reject(new Error('permission denied'))})}});
     const f=await finish(page);eq(f.text,'','5: a failed read: no line, no error');
     await page.evaluate(()=>{const w=window.__dw;w.toMenu();w.Net.init=async()=>{throw new Error('offline')}});
     const g=await page.evaluate(async()=>{const w=window.__dw;w.setToday('20261206');w.startDive(true);await new Promise(r=>setTimeout(r,60));const ok=w.Daily.ok;w.D.ans=w.D.picks.map(()=>'');w.D.pts=w.D.picks.map(()=>0);w.D.rs=w.D.pts.slice();w.D.i=8;w.D.total=0;w.finishDive();await new Promise(r=>setTimeout(r,300));return{ok,hidden:document.getElementById('rRank').hidden}});
     eq(g,{ok:false,hidden:true},'5: offline: no line');
     eq(errors,[],'5: no console errors');await ctx.close()}
  }finally{await browser.close();srv.stop()}
  done('s6-standing');
})().catch(e=>{console.error(e);process.exit(1)});
