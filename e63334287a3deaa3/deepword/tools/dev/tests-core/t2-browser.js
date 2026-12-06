// (2) In a real browser at 1366x768: a whole Practice dive, then today's Daily, with no console errors; the new
// functions on window.__dw; the saved formats unchanged.
const {chromium}=require('playwright'),{serve,openPage}=require('./serve'),{ok,eq,done}=require('./lib');
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await openPage(browser,srv.url);
    // the hook: every old name still there, and the new ones
    const names=await page.evaluate(()=>Object.keys(window.__dw));
    const OLD='norm,check,nearMiss,oneOff,score,rarityOf,pointsFor,tierOf,ranksOf,fullEntries,loadExt,EXT,suggest,canon,coreCount,shareText,openAnswers,picksFor,randomPicks,dayKey,P,BANK,listEntries,entriesOf,mapOf,judge,cleanRS,onNode,applyRS,makePrompt,pickBrawlPrompt,safeRe,brawlCandidates,streakFrom,D,B,G,Net,Sea,Daily,store,startDive,submitDive,nextPrompt,joinBrawl,toMenu,zoneOf,depthOf,SQ,rematch,startMatch,setDay,setToday,setAir'.split(',');
    const NEW='rankInfo,said,known,extFull,gemPool,setPools,setSeed'.split(',');
    eq(OLD.filter(n=>names.indexOf(n)<0),[],'every old __dw name is still there');
    eq(NEW.filter(n=>names.indexOf(n)<0),[],'the new __dw names are there');
    ok(await page.evaluate(()=>typeof DW_EXT.add==='function'&&typeof DW_EXT.rank==='function'&&typeof DW_EXT.more==='function'),'DW_EXT.add, rank, more');
    ok(await page.evaluate(()=>{const h=document.documentElement.innerHTML;return h.indexOf('/* ---------- answers and scoring: start (tools/game.js runs this) ---------- */')>0&&h.indexOf('/* ---------- answers and scoring: end (tools/game.js runs this) ---------- */')>0}),'both markers are in the page');

    // ---- a whole Practice dive
    await page.fill('#name','Tester');
    await page.click('#practice');
    const seen=[];
    for(let i=0;i<8;i++){
      await page.waitForFunction(n=>window.__dw.D.state==='typing'&&window.__dw.D.i===n,i,{timeout:15000});
      // answers by turn: most said, a deep one, a typo of a known one (level B), an exact deep one, nonsense first
      const plan=await page.evaluate(n=>{const w=window.__dw,p=w.P[w.D.picks[w.D.i]],s=w.said(p),ents=w.entriesOf(p);
        const deep=ents.find(e=>w.rankInfo(p,e).R>=90)||ents[ents.length-1];
        const kn=s.find(e=>e.n.length>=6&&!/ /.test(e.n))||s[0];
        let typed=n%4===0?s[0].raw:n%4===1?deep.raw:n%4===2&&!p.words?kn.n.slice(0,-2)+kn.n.slice(-1)+kn.n.slice(-2,-1):s[Math.min(4,s.length-1)].raw;
        return{q:p.q,L:p.L,typed,words:p.words,n:ents.length,seed:w.D.seed}},i);
      if(i===0){ // a wrong answer first: the card must say so and stay on the prompt
        await page.fill('#ans','qqzzxxqq');await page.press('#ans','Enter');
        ok(await page.evaluate(()=>window.__dw.D.state==='typing'&&/isn't on the list/.test(document.getElementById('ansHint').textContent)),'a wrong answer is refused and the prompt stays');
        ok(/^p[a-z0-9]+$/.test(plan.seed),'Practice has a random seed: '+plan.seed);
      }
      await page.fill('#ans',plan.typed);
      const hint=await page.textContent('#ansHint');
      await page.press('#ans','Enter');
      const st=await page.evaluate(()=>{const w=window.__dw;return{state:w.D.state,n:w.D.ans.length,pts:w.D.pts[w.D.pts.length-1],R:w.D.rs[w.D.rs.length-1],ans:w.D.ans[w.D.ans.length-1]}});
      if(st.state!=='reveal'){ // the typo landed on nothing (two answers that close, or a short word): take a button or the top answer
        const btn=await page.$('#ansHint .sugg');if(btn)await btn.click();else{await page.fill('#ans',await page.evaluate(()=>{const w=window.__dw,p=w.P[w.D.picks[w.D.i]];return w.said(p)[0].raw}));await page.press('#ans','Enter')}
      }
      await page.waitForFunction(()=>window.__dw.D.state==='reveal');
      const rv=await page.evaluate(()=>{const w=window.__dw,g=id=>document.getElementById(id).textContent;return{R:w.D.rs[w.D.rs.length-1],pts:w.D.pts[w.D.pts.length-1],ans:g('rAns'),tier:g('rTier'),ptsText:g('rPts'),rare:g('rRare'),more:g('rMore')}});
      seen.push(rv.R);
      ok([10,30,50,70,90,100].indexOf(rv.R)>=0&&rv.pts===Math.max(10,rv.R),'prompt '+(i+1)+' "'+plan.q+'" ← "'+plan.typed+'": '+rv.tier+' R'+rv.R+' +'+rv.pts);
      ok(rv.ans&&rv.tier&&/pts/.test(rv.ptsText)&&/answers counted/.test(rv.rare),'the reveal is filled in');
      await page.click('#next');
    }
    await page.waitForFunction(()=>window.__dw.G.scene==='results');
    ok(await page.evaluate(()=>document.querySelectorAll('#rList li').length===8),'results list has eight rows');
    ok(new Set(seen).size>=2,'different tiers came up: '+seen.join(','));
    await page.click('#rList li button.all');
    await page.waitForFunction(()=>!document.getElementById('answers').hidden&&document.querySelectorAll('#alList li').length>0);
    ok(await page.evaluate(()=>[...document.querySelectorAll('#alList li .p')].every(x=>[10,30,50,70,90,100].indexOf(+x.textContent)>=0)),'All answers: every row scores one of the six values');
    await page.click('#alClose');
    ok(await page.evaluate(()=>localStorage.getItem('deepword:today')===null&&localStorage.getItem('deepword:last')===null&&localStorage.getItem('deepword:days')===null),'Practice saved nothing');
    await page.click('#rMenu');

    // ---- today's Daily
    await page.click('#daily');
    await page.waitForFunction(()=>window.__dw.D.state==='typing'&&window.__dw.D.daily,null,{timeout:15000});
    const d=await page.evaluate(()=>{const w=window.__dw;return{seed:w.D.seed,day:w.dayKey(),picks:w.D.picks,want:w.picksFor(w.dayKey()),top:w.said(w.P[w.D.picks[0]])[0].raw}});
    eq(d.seed,d.day,'the Daily seed is the day');eq(d.picks,d.want,'the Daily asks picksFor(today)');
    await page.fill('#ans',d.top);await page.press('#ans','Enter');
    await page.waitForFunction(()=>window.__dw.D.state==='reveal',null,{timeout:8000});
    const sv=await page.evaluate(()=>JSON.parse(localStorage.getItem('deepword:today')));
    eq(Object.keys(sv).sort(),['ans','day','ks','ns','picks','pts','rs'],'the saved dive has the same fields as before');
    ok(sv.day===d.day&&sv.ans.length===1&&sv.pts[0]===10&&sv.rs[0]===10&&sv.picks.length===8,'…and the top answer scored 10');
    // a reload resumes the Daily at prompt 2 with the same seed
    await page.reload();await page.waitForFunction(()=>window.__dw&&window.__dw.P.length>0);
    await page.click('#daily');await page.waitForFunction(()=>window.__dw.D.state==='typing');
    ok(await page.evaluate(()=>window.__dw.D.i===1&&window.__dw.D.seed===window.__dw.dayKey()&&window.__dw.D.total===10),'a reload resumes the Daily where it was');
    await page.waitForTimeout(300);
    eq(errors,[],'no console errors');
  }finally{await browser.close();srv.stop()}
  done('t2-browser');
})().catch(e=>{console.error(e);process.exit(1)});
