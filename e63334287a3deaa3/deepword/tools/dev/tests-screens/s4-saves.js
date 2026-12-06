// Hand-made localStorage saves in every format the game has written, loaded by the real page:
//  A  `last` from before rarity scores (no rs, no picks, no ks/ns): today's results reopen, tiers guessed from points
//  B  `last` with the first rarity scores (rs like 86.3, pts like 86) and picks: tiers from rs, rows as saved
//  C  `today` part-way (old-rule pts and rs, with picks): the Daily resumes at prompt 4 and finishes under the new rule
//  D  `today` part-way from before rs and picks: resumes, older tiers guessed from points
//  E  `today` with all eight answered: goes straight to the results
//  F  Best depth: stored best until there is a Daily on or after RULES_FROM, then the deepest of those
// Usage: node s4-saves.js [desk|port|side]
const {chromium}=require('playwright');
const {serve,open,layout,shot,ok,eq,done,typing,revealed,answer,RESULT_IDS}=require('./slib');
const SIZE=process.argv[2]||'desk';
const today=(()=>{const d=new Date();return String(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())})();
const J=JSON.stringify,rows=page=>page.evaluate(()=>[...document.querySelectorAll('#rList li')].map(li=>li.querySelector('.q').textContent+' | '+li.querySelector('.a').textContent+' | '+li.querySelector('.tg').textContent+' | '+li.querySelector('.p').textContent));
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    // what the day asks, and some real answers to put in the saves
    const probe=await open(browser,srv.url,SIZE);
    const info=await probe.page.evaluate(async day=>{const w=window.__dw,picks=w.picksFor(day),ps=picks.map(i=>w.P[i]);for(const p of ps){await w.loadExt(p.L)}
      return{picks,qs:ps.map(p=>p.q),ans:ps.map((p,i)=>w.said(p)[i].n),raws:ps.map((p,i)=>w.said(p)[i].raw),other:[...picks].reverse(),otherQs:[...picks].reverse().map(i=>w.P[i].q)}},today);
    await probe.ctx.close();
    const sq=t=>t;
    // ---- A: the oldest finished save
    {const pts=[100,86,13,0,55,72,95,30],depth=Math.min(10935,pts.reduce((a,b)=>a+b,0)*15);
     const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:days':J({[today]:depth,'20261101':9000}),'deepword:best':'9000','deepword:dives':'7','deepword:last':J({day:today,ans:info.ans.map((a,i)=>i===3?'':a),pts})}});
     eq(await page.evaluate(()=>[document.getElementById('daily').textContent,document.getElementById('mBest').textContent,document.getElementById('mDives').textContent]),['Today\'s results','9,000 m','7'],'A menu: the day is done, stored best and dives shown');
     await page.click('#daily');await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(900);
     const r=await rows(page),want=info.qs.map((q,i)=>q+' | '+(i===3?'—':info.raws[i])+' | '+['Seafloor','Deep water','Shallows','','Drop-off','Deep water','Abyss','Reef'][i]+' | +'+pts[i]);
     eq(r,want,'A: rows from the oldest save (the day\'s own prompts, tiers guessed from the points)');
     eq(await page.evaluate(()=>[document.getElementById('rDepth').textContent,document.getElementById('rSq').textContent,document.getElementById('rBest').textContent,document.getElementById('rRank').hidden,document.getElementById('rDivers').textContent]),[depth.toLocaleString('en-US')+' m','🟧🟦⬜⬛🟩🟦🟪🟨','9,000 m',true,'–'],'A: depth, squares, best, no divers line');
     ok(/🟧🟦⬜⬛🟩🟦🟪🟨/.test(await page.evaluate(()=>window.__dw.shareText())),'A: share text');
     {const l=await layout(page,RESULT_IDS,{scrolls:['rList','share','rAgain','rMenu','rSq']});eq(l.bad,[],SIZE+' A results: nothing overlaps')}
     await shot(page,SIZE+'-oldsave-results');
     // All answers still opens from an old row, with the day's seed
     await page.evaluate(()=>document.querySelector('#rList li:nth-child(1) .all').scrollIntoView({block:'center'}));await page.click('#rList li:nth-child(1) .all');
     await page.waitForFunction(()=>document.querySelectorAll('#alList li').length>5);
     ok(await page.evaluate(day=>window.__dw.D.seed===day&&!!document.querySelector('#alList li.me'),today),'A: All answers opens, mine marked, seeded by the day');
     eq(await page.evaluate(()=>[localStorage.getItem('deepword:best'),localStorage.getItem('deepword:dives')]),['9000','7'],'A: nothing rewritten by looking');
     eq(errors,[],'A: no console errors');await ctx.close()}
    // ---- B: a finished save from the first rarity scores, with its own picks (not the day's)
    {const pts=[86,13,100,45,10,72,91,60],rs=[86.3,12.5,100,44.6,3.2,71.9,90.6,60.1],depth=Math.min(10935,pts.reduce((a,b)=>a+b,0)*15);
     const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:days':J({[today]:depth}),'deepword:best':String(depth),'deepword:dives':'1','deepword:last':J({day:today,picks:info.other,ans:[...info.ans].reverse(),pts,rs,ks:[1,2,1,1,3,1,1,1],ns:[4,4,4,4,4,4,4,4]})}});
     await page.click('#daily');await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(900);
     const r=await rows(page);
     eq(r.map(x=>x.split(' | ')[0]),info.otherQs,'B: the save\'s own prompts, in its order');
     eq(r.map(x=>x.split(' | ').slice(2).join(' | ')),['Deep water | +86','Shallows | +13','Seafloor | +100','Reef | +45','Shallows | +10','Deep water | +72','Abyss | +91','Drop-off | +60'],'B: tiers from the saved rarity, points as saved');
     eq(await page.evaluate(()=>document.getElementById('rSq').textContent),'🟦⬜🟧🟨⬜🟦🟪🟩','B: squares');
     eq(errors,[],'B: no console errors');await ctx.close()}
    // ---- C: a Daily in progress from the first rarity scores resumes and finishes under the new rule
    {const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:today':J({day:today,picks:info.picks,ans:info.ans.slice(0,3),pts:[86,13,100],rs:[86.3,12.5,100],ks:[1,1,1],ns:[1,1,1]}),'deepword:best':'10935','deepword:days':J({'20261101':10935})}});
     await page.click('#daily');await typing(page,3);
     eq(await page.evaluate(()=>{const w=window.__dw;return[w.D.i,w.D.total,w.D.ans.length,w.D.seed===w.D.day,document.getElementById('dProg').textContent,document.getElementById('dPts').textContent]}),[3,199,3,true,'4 / 8','199'],'C: resumes at prompt 4 with the saved points');
     for(let i=3;i<8;i++){await answer(page,i,info.raws[i]);await revealed(page,i);
       if(i===3){const s=await page.evaluate(()=>window.__dw.store.get('today'));eq([s.ans.length,s.pts.slice(0,3),s.rs.slice(0,3),Object.keys(s).sort()],[4,[86,13,100],[86.3,12.5,100],['ans','day','ks','ns','picks','pts','rs']],'C: the save keeps its old entries and the same fields');ok([10,30,50,70,90,100].indexOf(s.rs[3])>=0&&s.pts[3]===s.rs[3],'C: the new answer is scored by the new rule ('+s.rs[3]+')')}
       await page.click('#next')}
     await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(700);
     const r=await rows(page),st=await page.evaluate(()=>({last:window.__dw.store.get('last'),today:window.__dw.store.get('today',null),days:window.__dw.store.get('days'),best:localStorage.getItem('deepword:best'),shown:document.getElementById('rBest').textContent,msg:document.getElementById('shareMsg').textContent,total:window.__dw.D.total}));
     eq(r.slice(0,3).map(x=>x.split(' | ').slice(2).join(' | ')),['Deep water | +86','Shallows | +13','Seafloor | +100'],'C: the old rows keep their tiers and points');
     ok(st.today===null&&st.last.ans.length===8&&st.days[today]===Math.min(10935,st.total*15)&&st.best==='10935','C: finished and saved; the stored best stays');
     eq([st.shown,st.msg],['10,935 m',''],'C: before RULES_FROM the stored best is what is shown, and no "new personal best"');
     eq(errors,[],'C: no console errors');await ctx.close()}
    // ---- D: a Daily in progress from before rs and picks
    {const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:today':J({day:today,ans:info.ans.slice(0,2),pts:[55,95]})}});
     await page.click('#daily');await typing(page,2);
     eq(await page.evaluate(()=>{const w=window.__dw;return[w.D.i,w.D.total,w.D.rs,w.D.picks]}),[2,150,[null,null],info.picks],'D: resumes at prompt 3; no rarity for the old answers; the day\'s prompts');
     for(let i=2;i<8;i++){if(i===5){await typing(page,i);await page.evaluate(()=>window.__dw.setAir(20));await revealed(page,i)}else{await answer(page,i,info.raws[i]);await revealed(page,i)}await page.click('#next')}
     await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(700);
     const r=await rows(page);eq(r.slice(0,2).map(x=>x.split(' | ').slice(2).join(' | ')),['Drop-off | +55','Abyss | +95'],'D: old rows get tiers guessed from the points');
     eq(r[5].split(' | ').slice(1).join(' | '),'— |  | +0','D: the out-of-air row');
     eq(await page.evaluate(()=>document.getElementById('shareMsg').textContent),'New personal best!','D: a first dive is a personal best');
     eq(errors,[],'D: no console errors');await ctx.close()}
    // ---- E: all eight already answered: straight to the results (offline here, so no divers line)
    {const pts=[10,30,50,70,90,100,30,10];
     const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:today':J({day:today,picks:info.picks,ans:info.ans,pts,rs:pts,ks:[1,1,1,1,1,1,1,1],ns:[1,1,1,1,1,1,1,1]})}});
     await page.click('#daily');await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(500);
     eq(await page.evaluate(()=>[document.getElementById('rDepth').textContent,document.getElementById('rRank').hidden,window.__dw.store.get('today',null),window.__dw.store.get('last').pts]),['5,850 m',true,null,pts],'E: results at once, saved as finished');
     eq(errors,[],'E: no console errors');await ctx.close()}
    // ---- F: Best depth
    {const {page,errors,ctx}=await open(browser,srv.url,SIZE,{storage:{'deepword:days':J({'20261101':10935,'20261211':10800,'20261212':4005,'20261213':5205,'20261214':3000}),'deepword:best':'10935','deepword:dives':'5'}});
     eq(await page.textContent('#mBest'),'5,205 m','F: with Dailies on or after RULES_FROM, the deepest of those is shown');
     eq(await page.evaluate(()=>{const w=window.__dw;return[w.RULES_FROM,w.shownBest({'20261101':10935,'20261211':10800},10935),w.shownBest({},0),w.shownBest(null,'7000'),w.shownBest({'20261212':15},10935),w.shownBest({'20261213':0},9000),w.shownBest({'x20261299':99999,'20270101':150},1)]}),['20261212',10935,0,7000,15,9000,150],'F: shownBest: stored best until there is one, then only the new ones');
     // a Daily on 2026-12-15 that goes deeper than the new-rule best is a personal best, even under the stored one
     const res=await page.evaluate(async()=>{const w=window.__dw;w.setToday('20261215');w.toMenu();w.startDive(true);const picks=w.D.picks;for(const pi of picks)await w.loadExt(w.P[pi].L);
       w.D.ans=picks.map(pi=>w.said(w.P[pi])[0].n);w.D.pts=[100,100,100,30,30,10,10,10];w.D.rs=w.D.pts.slice();w.D.ks=[1,1,1,1,1,1,1,1];w.D.ns=w.D.ks.slice();w.D.total=390;w.D.i=8;w.finishDive();
       return{best:localStorage.getItem('deepword:best'),shown:document.getElementById('rBest').textContent,msg:document.getElementById('shareMsg').textContent,days:w.store.get('days')['20261215']}});
     eq(res,{best:'10935',shown:'5,850 m',msg:'New personal best!',days:5850},'F: deeper than the shown best: a personal best; the stored best is left alone');
     await page.click('#rMenu');eq(await page.textContent('#mBest'),'5,850 m','F: and the menu shows it');
     await shot(page,SIZE+'-menu-best');
     eq(errors,[],'F: no console errors');await ctx.close()}
  }finally{await browser.close();srv.stop()}
  done('s4-saves '+SIZE);
})().catch(e=>{console.error(e);process.exit(1)});
