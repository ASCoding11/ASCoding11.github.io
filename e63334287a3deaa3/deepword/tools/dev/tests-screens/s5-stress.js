// The fullest reveal the game can show, on the longest questions, at one screen size: a lure reached through a typo
// (lure line + "read as"), a missed Seafloor find, the other-divers count, two example lines. Nothing may overlap,
// and Next must be on the screen, or inside the card when the card has to scroll (sideways phones).
const {chromium}=require('playwright');
const {serve,open,layout,shot,ok,eq,done,typing,revealed,REVEAL_IDS}=require('./slib');
const SIZE=process.argv[2]||'side';
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    for(const lang of ['en','es']){
      const {page,errors,ctx}=await open(browser,srv.url,SIZE,{lang});
      const plan=await page.evaluate(async()=>{const w=window.__dw;
        // the longest questions whose lists have plain data answers to turn into lures and gems
        const cand=w.P.filter(p=>!p.words&&!p.f).sort((a,b)=>b.q.length-a.q.length).slice(0,40),out=[];
        for(const p of cand){await w.loadExt(p.L);const e=w.fullEntries(p.L),core=e.filter(x=>x.core),long=core.slice(35).filter(x=>x.n.length>=12&&x.n.length<=24).slice(-3);
          if(core.length<45||long.length<3)continue;
          DW_EXT.rank(p.L,{v:1,s:core.slice(0,35).map(x=>x.n).join(';'),l:long[0].n,g:long.slice(1).map(x=>x.n).join(';')});
          const n=long[0].n,typo=n.slice(0,5)+n.slice(6);
          if((w.check(p,typo)||{}).n!==n||w.check.how!=='fix')continue;
          out.push({i:p.i,q:p.q,typo,lure:long[0].raw});if(out.length>=3)break}
        // fourteen other divers who each said the most-said answer to whatever the dive asks
        const snap={forEach(cb){const a=w.D.picks.map(pi=>w.said(w.P[pi])[0].n).join(';');for(let d=0;d<14;d++)cb({key:'o'+d,val:()=>({n:'D'+d,a,ts:1})})}};
        w.Net.init=async()=>{};w.Net.ready=true;w.Net.uid='me';w.Net.db={ref:()=>({set:async()=>{},once:async()=>snap})};
        return out});
      ok(plan.length===3,lang+': three long prompts found: '+plan.map(x=>x.q.length+' letters').join(', '));
      await page.evaluate(plan=>{const w=window.__dw;w.setToday('20261205');w.startDive(true);plan.forEach((x,i)=>{w.D.picks[i]=x.i})},plan);
      await page.waitForFunction(()=>window.__dw.Daily.ok,null,{timeout:5000});
      for(let i=0;i<3;i++){
        await typing(page,i);await page.fill('#ans',plan[i].typo);await page.press('#ans','Enter');await revealed(page,i);await page.waitForTimeout(600);
        const r=await page.evaluate(()=>{const g=id=>{const e=document.getElementById(id);return e.hidden||getComputedStyle(e).display==='none'?null:e.textContent},c=document.getElementById('pcard'),n=document.getElementById('next').getBoundingClientRect(),k=c.getBoundingClientRect();
          return{pct:g('rPct'),rare:g('rRare'),find:g('rFind'),more:g('rMore'),scroll:c.scrollHeight-c.clientHeight,card:[Math.round(k.top),Math.round(k.bottom)],next:[Math.round(n.top),Math.round(n.bottom)],vh:innerHeight}});
        ok(/reach for it|la eligen/.test(r.pct)&&/read as|leído como/.test(r.pct)&&r.find&&/other diver|otro buzo|Ningún/i.test(r.rare),lang+' '+i+': the fullest reveal: '+r.pct+' / '+r.rare+' / '+r.find);
        const l=await layout(page,REVEAL_IDS,{scrolls:r.scroll>0?['rRare','rFind','rMore','next','rPts','rPct']:[]});
        eq(l.bad,[],lang+' '+SIZE+' fullest reveal '+i+' ('+plan[i].q.length+' letters): nothing overlaps; card '+r.card.join('-')+' of '+r.vh+', scrolls '+r.scroll+' px');
        if(r.scroll>0){const fit=await page.evaluate(()=>{const c=document.getElementById('pcard');c.scrollTop=c.scrollHeight;const n=document.getElementById('next').getBoundingClientRect();return n.bottom<=innerHeight+0.5&&n.top>=0});ok(fit,lang+' '+i+': Next can be reached by scrolling the card')}
        else ok(r.next[1]<=r.vh,lang+' '+i+': Next is on the screen ('+r.next.join('-')+' of '+r.vh+')');
        if(i===0)await shot(page,SIZE+(lang==='es'?'-es':'')+'-reveal-fullest');
        await page.click('#next');
      }
      eq(errors,[],lang+': no console errors');await ctx.close();
    }
  }finally{await browser.close();srv.stop()}
  done('s5-stress '+SIZE);
})().catch(e=>{console.error(e);process.exit(1)});
