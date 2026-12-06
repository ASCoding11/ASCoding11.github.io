// SPEC section 6 in the real page: a whole Daily at one screen size, with curated data (DW_EXT.rank) injected for
// three of the day's lists and a stand-in for the day's database node, so the reveal can be seen with a said-rank
// line, a lure line, a missed Seafloor find, the Seafloor find itself, "As deep as this prompt goes.", "(read as…)",
// out of air and a "Did you mean" button; then the results line that compares with today's divers, the All
// answers list, and today's results reopened. Usage: node s1-daily.js <desk|port|side> [others]
const {chromium}=require('playwright');
const {serve,open,layout,shot,ok,eq,done,revealNow,typing,revealed,answer,REVEAL_IDS,RESULT_IDS}=require('./slib');
const SIZE=process.argv[2]||'desk',OTHERS=process.argv[3]==null?12:+process.argv[3],DAY='20261205';
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    const {page,errors}=await open(browser,srv.url,SIZE);
    // ---- the day's lists in full, curated data for three of them, and other divers' nodes
    const plan=await page.evaluate(async({DAY,OTHERS})=>{
      const w=window.__dw;w.setToday(DAY);w.toMenu();
      const picks=w.picksFor(DAY),ps=picks.map(i=>w.P[i]);
      for(const p of ps){await w.loadExt(p.L);await w.extFull(p.L)}
      const by=L=>ps.find(p=>p.L===L);
      // labgear: every answer is hand-written; 35 said lines, 2 lures and 3 gems from the rest
      {const e=w.fullEntries('labgear');DW_EXT.rank('labgear',{v:1,s:e.slice(0,35).map(x=>x.n).join(';'),l:e.slice(60,62).map(x=>x.n).join(';'),g:e.slice(80,83).map(x=>x.n).join(';')})}
      // italian and clothing: said lines from the hand-written answers, lures and gems from the data answers
      for(const L of ['italian','clothing']){const e=w.fullEntries(L),core=e.filter(x=>x.core),data=e.filter(x=>!x.core&&x.fm>=0).sort((a,b)=>b.fm-a.fm);
        DW_EXT.rank(L,{v:1,s:core.slice(0,40).map(x=>x.n).join(';'),l:data.slice(0,2).map(x=>x.n).join(';'),g:data.slice(5,9).map(x=>x.n).join(';')})}
      const ri=(p,e)=>w.rankInfo(p,e,DAY);
      const out={picks,qs:ps.map(p=>p.q),Ls:ps.map(p=>p.L)};
      // 0 pelesson: the answer at said place 5
      {const p=ps[0],e=w.said(p).find(x=>ri(p,x).pos===5)||w.said(p)[4];out.a0={text:e.raw,pos:ri(p,e).pos,R:ri(p,e).R}}
      // 1 a TW word outside the first thirty places
      {const p=ps[1],e=w.entriesOf(p).find(x=>ri(p,x).pos===0&&ri(p,x).R===90);out.a1={text:e.raw,R:90}}
      // 2 avatarchars: a slip of the finger in a well-known answer (level B)
      {const p=ps[2],e=w.said(p).find(x=>x.n.length>=7&&x.n.indexOf(' ')<0),t=e.n.slice(0,3)+e.n.slice(4);out.a2={text:t,raw:e.raw,how:(w.check(p,t)||{}).n===e.n?w.check.how:'nomatch'}}
      // 3 labgear: a lure
      {const p=by('labgear'),e=w.fullEntries('labgear')[60];out.a3={text:e.raw,ri:ri(p,e),find:w.seafloorFind(p,DAY).raw}}
      // 4 italian: the day's Seafloor find
      {const p=by('italian'),f=w.seafloorFind(p,DAY);out.a4={text:f.raw,ri:ri(p,f),pool:w.gemPool(p).length}}
      // 6 capitals: "Osol" is refused and offered as Oslo
      // 7 clothing: an Abyss answer that is not a gem
      {const p=by('clothing'),e=w.entriesOf(p).find(x=>!x.core&&ri(p,x).R===90&&x.fm>=0&&w.gemPool(p).indexOf(x)<0);out.a7={text:e.raw,find:w.seafloorFind(p,DAY).raw}}
      // other divers: OTHERS finished ones, of every depth, plus nodes that must not count (part-way, empty, no answers, mine)
      const rows=[],deepOf=p=>w.entriesOf(p).filter(x=>ri(p,x).R>=90);
      for(let d=0;d<OTHERS;d++){const a=ps.map((p,i)=>{const sd=w.said(p),dp=deepOf(p);return d%4===3?'':(d+i)%3===0&&dp.length?dp[(d*7+i)%dp.length].n:sd[(d*5+i*3)%sd.length].n});rows.push(['o'+d,{n:'D'+d,a:a.join(';'),ts:1}])}
      rows.push(['half',{n:'H',a:ps.slice(0,3).map(p=>w.said(p)[0].n).join(';'),ts:1}],['none',{n:'N',a:'',ts:1}],['odd',{n:'O',ts:1}],['me',{n:'Me',a:ps.map(p=>w.said(p)[0].n).join(';'),ts:1}]);
      out.totals=rows.slice(0,OTHERS).map(r=>r[1].a.split(';').reduce((t,s,i)=>t+w.score(ps[i],s?w.byN(ps[i]).get(s):null,DAY),0));
      // the stand-in database: every read is counted
      window.__reads=[];
      const snap={forEach(cb){for(const [k,v] of rows)cb({key:k,val:()=>v})}};
      w.Net.init=async()=>{};w.Net.ready=true;w.Net.uid='me';w.Net.db={ref:path=>({set:async()=>{},once:async()=>{window.__reads.push(path+'@'+w.D.state+'/'+w.Daily.ok);return snap}})};
      // every timer the page sets from here on, so the reveal's own can be read
      const st=window.setTimeout;window.__delays=[];window.setTimeout=function(f,ms){window.__delays.push(ms);return st.apply(this,arguments)};
      return out;
    },{DAY,OTHERS});
    ok(plan.picks.length===8,'the day has eight prompts: '+plan.Ls.join(', '));
    await shot(page,SIZE+'-menu');
    await page.click('#daily');
    await page.waitForFunction(()=>window.__dw.Daily.ok,null,{timeout:5000});
    const lastDelay=()=>page.evaluate(()=>window.__delays.filter(ms=>[5500,7000,8500].indexOf(ms)>=0).pop());
    const lay=async(tag)=>{const l=await layout(page,REVEAL_IDS,{scrolls:[]});eq(l.bad,[],SIZE+' '+tag+': nothing overlaps or leaves the screen ('+l.boxes.join(' ')+')')};
    const side=SIZE==='side';
    // 0 ---- a said answer: its place
    await answer(page,0,plan.a0.text);await revealed(page,0);await page.waitForTimeout(650);
    let r=await revealNow(page);
    ok(r.rare.indexOf('yours is the #'+plan.a0.pos+' most said')>=0,'0: the reveal gives the said place: '+r.rare);
    ok(/answers counted/.test(r.rare)&&/other diver|No other diver/.test(r.rare),'0: answers counted and the divers count are there');
    ok(r.find===null,'0: no Seafloor line on a prompt without one');
    eq(await lastDelay(),r.R>=70?7000:5500,'0: the usual time before it moves on');
    await lay('reveal 0');await shot(page,SIZE+'-reveal-said');
    await page.click('#next');
    // 1 ---- a word outside the first thirty places: Abyss, and as deep as a letter prompt goes
    await answer(page,1,plan.a1.text);await revealed(page,1);r=await revealNow(page);
    eq([r.R,r.tier],[90,'Abyss'],'1: a rare TW word is Abyss');
    ok(r.rare.indexOf('outside the most-said answers')>=0,'1: says it is outside the most-said answers: '+r.rare);
    eq(r.pct,'A real deep cut. As deep as this prompt goes.','1: Abyss is as deep as that prompt goes, and says so');
    ok(!side&&r.more?r.more.indexOf('Deeper finds:')<0:true,'1: no "Deeper finds" under an Abyss answer');
    await lay('reveal 1');await page.click('#next');
    // 2 ---- a typo of a well-known answer counts, and says what it was read as
    await answer(page,2,plan.a2.text);await revealed(page,2);r=await revealNow(page);
    eq(plan.a2.how,'fix','2: the typo is a level B guess');
    ok(r.ans===plan.a2.raw&&r.pct.indexOf('(read as '+plan.a2.raw+', from "'+plan.a2.text+'")')>=0,'2: "read as" line: '+r.pct);
    await lay('reveal 2');await shot(page,SIZE+'-reveal-readas');await page.click('#next');
    // 3 ---- a lure
    await answer(page,3,plan.a3.text);await revealed(page,3);await page.waitForTimeout(650);r=await revealNow(page);
    eq([r.R,r.p,r.tier,r.ri.lure],[30,30,'Reef',true],'3: the lure scores 30, Reef');
    eq(r.pct,'Feels like a deep cut, but lots of divers reach for it.','3: the lure line stands in place of the tier sentence');
    ok(r.rare.indexOf('most said')<0&&r.rare.indexOf('most-said')<0,'3: no said-place words next to a lure: '+r.rare);
    eq(r.find,'Seafloor find: '+plan.a3.find,'3: the missed Seafloor find is named (one name)');
    eq(await lastDelay(),7000,'3: 1.5 s longer to read (5.5 + 1.5)');
    await lay('reveal lure');await shot(page,SIZE+'-reveal-lure');await page.click('#next');
    // 4 ---- the Seafloor find itself
    await answer(page,4,plan.a4.text);await revealed(page,4);await page.waitForTimeout(650);r=await revealNow(page);
    eq([r.R,r.p,r.tier,r.ri.gem],[100,100,'Seafloor',true],'4: the Seafloor find scores 100 (pool of '+plan.a4.pool+')');
    eq(r.pct,'As deep as this prompt goes.','4: said once');eq(r.find,null,'4: nothing missed');
    eq(await lastDelay(),7000,'4: the usual 7 s for a deep answer');
    await lay('reveal seafloor');await shot(page,SIZE+'-reveal-seafloor');await page.click('#next');
    // 5 ---- out of air
    await typing(page,5);await page.evaluate(()=>window.__dw.setAir(30));await revealed(page,5);r=await revealNow(page);
    eq([r.ans,r.pct,r.pts,r.tier],['Out of air','No points this time.','+0',null],'5: out of air');
    ok(/answers counted$/.test(r.rare.split(' · ')[0]),'5: only the count on the info line: '+r.rare);
    await lay('reveal out of air');await page.click('#next');
    // 6 ---- refused, then a "Did you mean" button
    await answer(page,6,'Osol');
    const b=await page.waitForSelector('#ansHint .sugg',{timeout:3000});eq((await b.textContent()).toLowerCase(),'oslo','6: "Osol" is offered as Oslo');
    {const l=await layout(page,['pcard','pq','ans','submit','ansHint','dProg','dPts','quit','depthPill','mute','helpBtn']);eq(l.bad,[],SIZE+' suggestion: nothing overlaps')}
    await shot(page,SIZE+'-didyoumean');await b.click();await revealed(page,6);r=await revealNow(page);
    ok(r.ans.toLowerCase()==='oslo'&&r.pct.indexOf('read as')<0,'6: the button answers with it, no "read as": '+r.pct);
    await lay('reveal 6');await page.click('#next');
    // 7 ---- an Abyss answer on a prompt that has a Seafloor find
    await answer(page,7,plan.a7.text);await revealed(page,7);await page.waitForTimeout(650);r=await revealNow(page);
    eq([r.R,r.tier,r.pct],[90,'Abyss','A real deep cut.'],'7: Abyss, and not "as deep as this prompt goes" where there is a Seafloor find');
    eq(r.find,'Seafloor find: '+plan.a7.find,'7: the missed find is named');
    eq(r.next,'See results','7: last prompt');
    await lay('reveal abyss+find');await shot(page,SIZE+'-reveal-abyss');
    const readsBefore=await page.evaluate(()=>window.__reads.length);
    await page.click('#next');
    // ---- results
    await page.waitForFunction(()=>window.__dw.G.scene==='results');
    const mine=await page.evaluate(()=>window.__dw.D.total),sh=plan.totals.filter(t=>Math.min(10935,t*15)<Math.min(10935,mine*15)).length,dp=plan.totals.filter(t=>Math.min(10935,t*15)>Math.min(10935,mine*15)).length;
    const want=OTHERS>=10?'Deeper than '+Math.floor(100*sh/OTHERS)+'% of divers so far today':OTHERS>0?(dp+1)+(['st','nd','rd'][dp]||'th')+' of '+(OTHERS+1)+' divers so far today':'';
    if(want)await page.waitForFunction(()=>!document.getElementById('rRank').hidden,null,{timeout:10000});else await page.waitForTimeout(800);
    const res=await page.evaluate(()=>{const w=window.__dw,el=document.getElementById('rRank');return{rank:el.hidden?'':el.textContent,reads:window.__reads.slice(),ok:w.Daily.ok,ref:w.Daily.ref,best:document.getElementById('rBest').textContent,depth:document.getElementById('rDepth').textContent,rows:[...document.querySelectorAll('#rList li')].map(li=>li.querySelector('.a').textContent+'|'+li.querySelector('.tg').textContent+'|'+li.querySelector('.p').textContent),last:w.store.get('last'),days:w.store.get('days'),today:w.store.get('today',null),sq:document.getElementById('rSq').textContent,msg:document.getElementById('shareMsg').textContent}});
    eq(res.rank,want,'results: the line that compares with today\'s divers ('+OTHERS+' others finished; my '+mine+' pts; theirs '+plan.totals.join(',')+')');
    eq(res.reads.length-readsBefore,1,'results: the day\'s nodes are read once more, for the standing');
    ok(/@done\/true$/.test(res.reads[res.reads.length-1]),'results: …and read before Daily.disconnect ('+res.reads[res.reads.length-1]+')');
    ok(!res.ok&&res.ref===null,'results: the Daily has let go afterwards');
    eq(res.rows.map(x=>x.split('|').slice(1).join('|')),[plan.a0.R,90,null,30,100,0,null,90].map((R,i)=>R==null?res.rows[i].split('|').slice(1).join('|'):R===0?'|+0':({10:'Shallows',30:'Reef',50:'Drop-off',70:'Deep water',90:'Abyss',100:'Seafloor'})[R]+'|+'+R),'results: tiers and points per row');
    eq(Object.keys(res.last).sort(),['ans','day','ks','ns','picks','pts','rs'],'results: the saved dive has the same fields as before');
    ok(res.last.rs.every(R=>[0,10,30,50,70,90,100].indexOf(R)>=0)&&res.today===null&&res.days[DAY]===Math.min(10935,mine*15),'results: saved rs are the six values (0 for a miss), today cleared, the day\'s depth saved');
    eq(res.best,res.depth,'results: Best depth is this dive (first one)');eq(res.msg,'New personal best!','results: new personal best');
    {const l=await layout(page,RESULT_IDS,{scrolls:['rList','share','rAgain','rMenu','rSq']});eq(l.bad,[],SIZE+' results: nothing overlaps ('+l.boxes.join(' ')+')')}
    await page.waitForTimeout(700);await shot(page,SIZE+'-results');
    // ---- All answers for the clothing prompt (curated): said order with places, then the rest
    await page.evaluate(()=>{document.querySelector('#rList li:nth-child(8) .all').scrollIntoView({block:'center'})});
    await page.click('#rList li:nth-child(8) .all');
    await page.waitForFunction(()=>!document.getElementById('answers').hidden&&document.querySelectorAll('#alList li').length>50);
    const al=await page.evaluate(DAY=>{const w=window.__dw,p=w.P[w.D.picks[7]],rows=[...document.querySelectorAll('#alList li')].map(li=>({rk:li.querySelector('.rk').textContent,a:li.querySelector('.a').textContent,tg:li.querySelector('.tg').textContent,p:li.querySelector('.p').textContent,me:li.className==='me'}));
      const sd=w.said(p),ord=w.answerOrder(p),rest=ord.slice(sd.length);
      return{rows,said:sd.map(e=>e.raw),restOk:rest.every((e,i)=>!i||rest[i-1].fm>e.fm||(rest[i-1].fm===e.fm&&rest[i-1].n<=e.n)),n:ord.length,ents:w.entriesOf(p).length,count:document.getElementById('alCount').textContent,find:w.seafloorFind(p,DAY).raw,lure:w.entriesOf(p).find(e=>w.rankInfo(p,e,DAY).lure).raw}},DAY);
    eq(al.rows.slice(0,40).map(x=>x.a),al.said.slice(0,40),'all answers: the said answers first, in said order');
    eq(al.rows.slice(0,40).map(x=>x.rk),al.said.slice(0,40).map((x,i)=>'#'+(i+1)),'all answers: each with its place');
    eq([al.rows[0].tg+al.rows[0].p,al.rows[3].tg+al.rows[3].p,al.rows[10].tg+al.rows[10].p,al.rows[30].tg+al.rows[30].p],['Shallows10','Reef30','Drop-off50','Deep water70'],'all answers: tiers and points by place');
    ok(al.rows.slice(40).every(x=>x.rk==='')&&al.restOk&&al.n===al.ents,'all answers: then the rest, best known first then by name, nothing lost ('+al.n+')');
    await page.fill('#alFind',al.find);await page.waitForFunction(()=>document.querySelectorAll('#alList li').length<20);
    let hit=await page.evaluate(n=>[...document.querySelectorAll('#alList li')].map(li=>li.querySelector('.a').textContent+'|'+li.querySelector('.tg').textContent+'|'+li.querySelector('.p').textContent).find(x=>x.split('|')[0]===n),al.find);
    eq(hit,al.find+'|Seafloor|100','all answers: the day\'s Seafloor find shows as Seafloor, 100');
    await page.fill('#alFind',al.lure);await page.waitForTimeout(150);
    hit=await page.evaluate(n=>[...document.querySelectorAll('#alList li')].map(li=>li.querySelector('.a').textContent+'|'+li.querySelector('.tg').textContent+'|'+li.querySelector('.p').textContent).find(x=>x.split('|')[0]===n),al.lure);
    eq(hit,al.lure+'|Reef|30','all answers: a lure shows as Reef, 30');
    await page.fill('#alFind',plan.a7.text);await page.waitForTimeout(150);
    ok(await page.evaluate(()=>!!document.querySelector('#alList li.me')),'all answers: mine is marked');
    await page.fill('#alFind','');await page.waitForTimeout(150);
    {const l=await layout(page,['alQ','alFind','alCount','alList','alClose'],{scrolls:[]});eq(l.bad,[],SIZE+' all answers: nothing overlaps ('+l.boxes.join(' ')+')')}
    const rowLay=await page.evaluate(()=>{const li=document.querySelector('#alList li'),k=[...li.children].map(c=>c.getBoundingClientRect());let bad=0;for(let i=1;i<k.length;i++)if(k[i].left<k[i-1].right-0.5)bad++;return bad});
    eq(rowLay,0,'all answers: place, answer, tier and points sit side by side');
    await shot(page,SIZE+'-allanswers');
    await page.click('#alClose');
    // ---- back to the menu and into today's results again: the line is still there (this page's memory), nothing new is read
    const readsNow=await page.evaluate(()=>window.__reads.length);
    await page.click('#rMenu');await page.waitForFunction(()=>window.__dw.G.scene==='menu');
    eq(await page.textContent('#daily'),'Today\'s results','menu: the Daily button reopens the results');
    eq(await page.textContent('#mBest'),res.depth,'menu: Best depth');
    await page.click('#daily');await page.waitForFunction(()=>window.__dw.G.scene==='results');
    const again=await page.evaluate(()=>{const el=document.getElementById('rRank');return{rank:el.hidden?'':el.textContent,reads:window.__reads.length,rows:[...document.querySelectorAll('#rList li')].map(li=>li.querySelector('.a').textContent+'|'+li.querySelector('.tg').textContent+'|'+li.querySelector('.p').textContent),seed:window.__dw.D.seed}});
    eq([again.rank,again.reads,again.seed],[want,readsNow,DAY],'reopened: the same line, no new read, the day\'s seed');
    eq(again.rows,res.rows,'reopened: the same rows');
    // a Practice dive afterwards never shows the line
    await page.evaluate(()=>{const w=window.__dw;w.toMenu();w.startDive(false);w.D.i=8;w.finishDive()});
    ok(await page.evaluate(()=>document.getElementById('rRank').hidden&&/^p[a-z0-9]+$/.test(window.__dw.D.seed)),'practice results: no divers line, and a seed of its own');
    eq(errors,[],SIZE+': no console errors');
  }finally{await browser.close();srv.stop()}
  done('s1-daily '+SIZE+' ('+OTHERS+' others)');
})().catch(e=>{console.error(e);process.exit(1)});
