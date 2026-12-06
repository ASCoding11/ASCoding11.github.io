// A whole Practice dive through the real buttons at one screen size (nothing injected: the bank as it is), checking
// every reveal against rankInfo, the layout, the per-dive seed, the results and the All answers list.
// Usage: node s2-practice.js <desk|port|side>
const {chromium}=require('playwright');
const {serve,open,layout,shot,ok,eq,done,revealNow,typing,revealed,REVEAL_IDS,RESULT_IDS}=require('./slib');
const SIZE=process.argv[2]||'desk';
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await open(browser,srv.url,SIZE);
    const touch=SIZE!=='desk',press=sel=>touch?page.tap(sel):page.click(sel);
    {const l=await layout(page,['back','depthPill','mute','helpBtn']);eq(l.bad,[],SIZE+' menu top bar: nothing overlaps')}
    await press('#practice');
    await page.waitForFunction(()=>window.__dw.G.scene==='dive');
    const seed=await page.evaluate(()=>window.__dw.D.seed);
    ok(/^p[a-z0-9]{4,}$/.test(seed),'practice: a random seed for the dive ('+seed+')');
    const seen=[];
    for(let i=0;i<8;i++){
      await typing(page,i);
      // what to type: a different kind of answer each prompt
      const text=await page.evaluate(i=>{const w=window.__dw,p=w.P[w.D.picks[i]],sd=w.said(p),ents=w.entriesOf(p),ri=e=>w.rankInfo(p,e,w.D.seed);
        const pickBy=f=>ents.find(f)||sd[0];
        const e=i===0?sd[0]:i===1?(sd[6]||sd[0]):i===2?(sd[15]||sd[0]):i===3?pickBy(x=>ri(x).R===70):i===4?pickBy(x=>ri(x).R===90):i===5?null:i===6?(sd[sd.length-1]):pickBy(x=>ri(x).R===w.deepestR(p,w.D.seed));
        return e?e.raw:''},i);
      if(i===5){await page.fill('#ans','zzqqxxnotananswer');await page.press('#ans','Enter');
        const st=await page.evaluate(()=>({state:window.__dw.D.state,hint:document.getElementById('ansHint').textContent,cls:document.getElementById('ansHint').className}));
        // the list may still be loading its tail (then it waits); either way it ends refused, never counted
        await page.waitForFunction(()=>window.__dw.D.state==='typing'&&/isn't on the list/.test(document.getElementById('ansHint').textContent),null,{timeout:12000});
        {const l=await layout(page,['pcard','pq','pcount','ans','submit','ansHint','dProg','dPts','quit','depthPill','mute','helpBtn']);eq(l.bad,[],SIZE+' refused answer: nothing overlaps')}
        await page.evaluate(()=>window.__dw.setAir(30));
      }else{await page.fill('#ans',text);if(touch)await page.tap('#submit');else await page.press('#ans','Enter')}
      await revealed(page,i);await page.waitForTimeout(500);
      const r=await revealNow(page);seen.push(r.R);
      const side=SIZE==='side';
      if(i===5){eq([r.ans,r.pct,r.pts],['zzqqxxnotananswer','No points this time.','+0'],'prompt 6: out of air with a wrong answer in the box')}
      else{
        ok([10,30,50,70,90,100].indexOf(r.R)>=0&&r.p===r.R,i+': R is one of the six values and points match ('+r.R+')');
        eq(r.tier,({10:'Shallows',30:'Reef',50:'Drop-off',70:'Deep water',90:'Abyss',100:'Seafloor'})[r.R],i+': tier badge');
        const want=r.ri.lure?null:r.ri.pos?'yours is the #'+r.ri.pos.toLocaleString('en-US')+' most said':'outside the most-said answers';
        ok(want===null||r.rare.indexOf(want)>=0,i+': info line "'+r.rare+'" has "'+want+'"');
        ok(r.rare.indexOf(r.count.toLocaleString('en-US')+' answers counted')===0||/answers counted/.test(r.rare),i+': answers counted');
        const deepLine=r.pct.indexOf('As deep as this prompt goes.')>=0;
        eq(deepLine,r.R>=r.deepest,i+': "As deep as this prompt goes." exactly when R ('+r.R+') is the deepest the prompt reaches ('+r.deepest+'): '+r.pct);
        eq(r.pct.split('As deep as this prompt goes.').length-1,deepLine?1:0,i+': …and only once');
      }
      eq(r.find,r.findRaw&&!(r.ri&&r.ri.gem)?'Seafloor find: '+r.findRaw:null,i+': Seafloor line only where there is a find that was missed');
      if(!side){ok(/Most said:/.test(r.more||''),i+': most said line');
        const top=await page.evaluate(()=>{const w=window.__dw,i=w.D.ans.length-1,p=w.P[w.D.picks[i]];return w.said(p).filter(e=>e.n!==w.D.ans[i]).slice(0,3).map(e=>e.raw).join(', ')});
        ok(r.more.indexOf('Most said: '+top)>=0,i+': most said is the top of the said list: '+top);
        if(r.R>=90)ok(r.more.indexOf('Deeper finds:')<0,i+': no deeper finds under the deepest tiers')}
      else ok(r.more===null,i+': sideways hides the two example lines');
      const l=await layout(page,REVEAL_IDS,{scrolls:[]});eq(l.bad,[],SIZE+' reveal '+(i+1)+': nothing overlaps or leaves the screen ('+l.boxes.join(' ')+')');
      if(i===1)await shot(page,SIZE+'-practice-reveal');
      eq(await page.evaluate(()=>window.__dw.D.seed),seed,i+': the seed stays for the whole dive');
      await press('#next');
    }
    await page.waitForFunction(()=>window.__dw.G.scene==='results');await page.waitForTimeout(700);
    const res=await page.evaluate(()=>({kick:document.getElementById('rKick').textContent,rank:document.getElementById('rRank').hidden,rows:document.querySelectorAll('#rList li').length,best:document.getElementById('rBest').textContent,days:localStorage.getItem('deepword:days'),last:localStorage.getItem('deepword:last')}));
    eq([res.kick,res.rank,res.rows,res.days,res.last],['Practice dive',true,8,null,null],'practice results: eight rows, no divers line, nothing saved');
    {const l=await layout(page,RESULT_IDS,{scrolls:['rList','share','rAgain','rMenu','rSq']});eq(l.bad,[],SIZE+' practice results: nothing overlaps')}
    await shot(page,SIZE+'-practice-results');
    await page.evaluate(()=>document.querySelector('#rList li:nth-child(2) .all').scrollIntoView({block:'center'}));
    await press('#rList li:nth-child(2) .all');
    await page.waitForFunction(()=>!document.getElementById('answers').hidden&&document.querySelectorAll('#alList li').length>3);
    const al=await page.evaluate(()=>{const w=window.__dw,p=w.P[w.D.picks[1]],rows=[...document.querySelectorAll('#alList li')].map(li=>({rk:li.querySelector('.rk').textContent,a:li.querySelector('.a').textContent,tg:li.querySelector('.tg').textContent,p:+li.querySelector('.p').textContent,me:li.className==='me'}));
      const ord=w.answerOrder(p);return{rows,want:ord.slice(0,rows.length).map(e=>{const r=w.rankInfo(p,e,w.D.seed);return{rk:r.pos?'#'+r.pos:'',a:e.raw,tg:w.tierOf(r.R).n,p:w.pointsFor(r.R),me:e.n===w.D.ans[1]}}),nSaid:w.said(p).length}});
    eq(al.rows,al.want,'all answers: each row is rankInfo with the dive\'s seed, said order first ('+al.nSaid+' said)');
    ok(al.rows.some(x=>x.me),'all answers: mine is marked in the first hundred');
    await shot(page,SIZE+'-practice-allanswers');
    await press('#alClose');
    // another practice dive gets another seed
    await press('#rAgain');await page.waitForFunction(()=>window.__dw.G.scene==='dive'&&window.__dw.D.on);
    const seed2=await page.evaluate(()=>window.__dw.D.seed);ok(seed2!==seed&&/^p/.test(seed2),'a new Practice dive has a new seed ('+seed2+')');
    // a Past dive uses that day as its seed
    await page.evaluate(()=>{const w=window.__dw;w.toMenu();w.startDive(false,{day:'20261120'})});
    eq(await page.evaluate(()=>window.__dw.D.seed),'20261120','a Past dive is seeded by its day');
    eq(errors,[],SIZE+': no console errors');
    console.log('  tiers seen: '+seen.join(', '));
  }finally{await browser.close();srv.stop()}
  done('s2-practice '+SIZE);
})().catch(e=>{console.error(e);process.exit(1)});
