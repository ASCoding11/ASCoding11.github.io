// The wait of SPEC section 3 in a real browser: an answer that isn't found while a list's tail files are still
// loading makes the game wait (air clock stopped, the hint says it is checking), then check again; the live hint
// never says "not on the list" meanwhile; a missing tail file doesn't hang; the wait ends 8 s after the head at
// the latest; the Brawl's box never locks up.
const {chromium}=require('playwright'),{serve,openPage}=require('./serve'),{ok,eq,done}=require('./lib');
const DAY='20261205';
// a new page with the first prompt's list given a tail: `chunks` files, served by `serveTail(k)` (a body, 404 or 'hang')
async function scene(browser,url,chunks,serveTail,delay){
  const o=await openPage(browser,url),page=o.page;
  const info=await page.evaluate(day=>{const w=window.__dw,p=w.P[w.picksFor(day)[0]];return{L:p.L,file:DW_EXT.index[p.L][0],q:p.q,count:DW_EXT.index[p.L][1]}},DAY);
  o.reqs=[];
  await page.route('**/bank/'+info.file+'.*.js',async r=>{
    const k=+/\.(\d+)\.js$/.exec(r.request().url())[1],body=serveTail(k,info);o.reqs.push(k);
    if(body==='hang')return; // never answered
    await new Promise(z=>setTimeout(z,delay));
    if(body===404)return r.fulfill({status:404,body:'nope'});
    r.fulfill({contentType:'application/javascript',body});
  });
  await page.evaluate(a=>{DW_EXT.index[a.L]=[a.file,a.count+2,a.chunks]},{L:info.L,file:info.file,count:info.count,chunks});
  await page.evaluate(day=>{window.__dw.startDive(false,{day})},DAY);
  await page.waitForFunction(()=>window.__dw.D.state==='typing',null,{timeout:15000});
  o.info=info;o.t0=Date.now();return o;
}
const st=page=>page.evaluate(()=>{const w=window.__dw,h=document.getElementById('ansHint'),a=document.getElementById('ans');return{state:w.D.state,hint:h.textContent,cls:h.className,dis:a.disabled,bar:document.getElementById('airBar').style.transform,left:w.D.deadline-performance.now(),ck:w.D.ckLeft,ans:w.D.ans.slice(),pending:w.tailPending(w.P[w.D.picks[0]].L),count:document.getElementById('pcount').textContent}});
(async()=>{
  const srv=await serve(),browser=await chromium.launch();
  try{
    // ---- A. the tail brings the answer 2.5 s later
    {const more=(k,i)=>'DW_EXT.more&&DW_EXT.more('+JSON.stringify(i.L)+','+k+','+JSON.stringify(k===2?'Zzdeepanswer One|zzdeep1':'Zzdeepanswer Two')+');';
     const {page,errors,reqs,info}=await scene(browser,srv.url,3,more,2500);
     let s=await st(page);ok(s.pending,'A: tail pending once the head is in');
     ok(new RegExp('^'+(info.count+2).toLocaleString('en-US')+' ').test(s.count),'A: the card shows the index count while the tail loads ('+s.count+')');
     await page.fill('#ans','zzdeep1');s=await st(page);
     eq([s.hint,s.cls],['Checking the deep answers…','hint wait'],'A: the live hint says it is checking, not "not on the list"');
     await page.press('#ans','Enter');s=await st(page);
     eq([s.state,s.dis,s.hint],['checking',true,'Checking the deep answers…'],'A: submit waits (state checking, box off)');
     const bar0=s.bar;await page.waitForTimeout(1000);s=await st(page);
     ok(s.state==='checking'&&s.bar===bar0,'A: the air clock is stopped while it waits');
     await page.waitForFunction(()=>window.__dw.D.state==='reveal',null,{timeout:6000});s=await st(page);
     eq(s.ans,['zzdeepanswer one'],'A: once the tail is in the answer counts');
     ok(await page.evaluate(()=>window.__dw.D.rs[0]===90&&document.getElementById('rAns').textContent==='Zzdeepanswer One'),'A: scored 90, shown by name');
     eq(reqs.slice().sort(),[2,3],'A: both tail files were asked for');
     ok(!s.pending,'A: nothing pending afterwards');eq(errors,[],'A: no console errors');await page.context().close()}
    // ---- A2. the tail comes but the answer still isn't there; and the live hint corrects itself
    {const more=(k,i)=>'DW_EXT.more&&DW_EXT.more('+JSON.stringify(i.L)+','+k+',"Zzdeepanswer One");';
     const {page,errors}=await scene(browser,srv.url,2,more,2000);
     await page.fill('#ans','qqzzxxqq');let s=await st(page);eq(s.hint,'Checking the deep answers…','A2: live hint while pending');
     await page.waitForFunction(()=>document.getElementById('ansHint').textContent==='Not on the list yet…',null,{timeout:5000});
     ok(true,'A2: the live hint turns to "Not on the list yet…" by itself when the tail is in');
     await page.context().close();
     const b=await scene(browser,srv.url,2,more,2000);
     await b.page.fill('#ans','qqzzxxqq');await b.page.press('#ans','Enter');s=await st(b.page);
     const ck=s.ck;eq(s.state,'checking','A2: waits');ok(ck>20000&&ck<=30000,'A2: remembers the air left ('+Math.round(ck)+' ms)');
     await b.page.waitForFunction(()=>window.__dw.D.state==='typing',null,{timeout:5000});s=await st(b.page);
     ok(/isn't on the list/.test(s.hint)&&!s.dis,'A2: then says it isn\'t on the list, box on again');
     ok(Math.abs(s.left-ck)<400,'A2: the air clock carries on from where it stopped ('+Math.round(s.left)+' vs '+Math.round(ck)+')');
     await b.page.fill('#ans','qqzzxxqq2');await b.page.press('#ans','Enter');s=await st(b.page);
     ok(s.state==='typing'&&/isn't on the list/.test(s.hint),'A2: a second wrong answer is refused at once');
     eq(b.errors,[],'A2: no console errors');await b.page.context().close()}
    // ---- B. the tail file is missing (404): no hang
    {const {page,errors}=await scene(browser,srv.url,2,()=>404,300);
     await page.fill('#ans','qqzzxxqq');await page.press('#ans','Enter');
     await page.waitForFunction(()=>window.__dw.D.state==='typing'&&/isn't on the list/.test(document.getElementById('ansHint').textContent),null,{timeout:3000});
     ok(true,'B: a missing tail file ends the wait quickly');
     ok(errors.length===0||errors.every(e=>/404|Failed to load resource/.test(e)),'B: only the 404 itself in the console: '+errors.join(' | '));await page.context().close()}
    // ---- C. the tail never answers: the wait ends 8 s after the head
    {const {page,errors,t0}=await scene(browser,srv.url,2,()=>'hang',0);
     await page.fill('#ans','qqzzxxqq');await page.press('#ans','Enter');
     await page.waitForTimeout(3000);let s=await st(page);eq(s.state,'checking','C: still waiting after 3 s');
     await page.waitForFunction(()=>window.__dw.D.state==='typing',null,{timeout:8000});const took=Date.now()-t0;s=await st(page);
     ok(took>6500&&took<9500,'C: gave up about 8 s after the head ('+took+' ms)');
     ok(/isn't on the list/.test(s.hint)&&!s.pending&&s.left>20000,'C: says it isn\'t on the list; air left '+Math.round(s.left)+' ms');
     eq(errors,[],'C: no console errors');await page.context().close()}
    // ---- D. the Brawl: sendBrawl never locks the box; judge() uses levels A and B and never waits
    {const more=(k,i)=>'DW_EXT.more&&DW_EXT.more('+JSON.stringify(i.L)+','+k+',"Zzdeepanswer One|zzdeep1");';
     const {page,errors,info}=await scene(browser,srv.url,2,more,2000);
     await page.evaluate(L=>{const w=window.__dw;w.Net.uid='me';w.Net.upd=o=>{window.__sent=o};w.Net.now=()=>Date.now();
       w.B.rs={id:'m1',rn:1,ph:'round',pr:{q:'Test',L,f:''},pl:['me','you'],out:[],t0:Date.now(),dur:10000,pf:{},el:{},res:{}};w.B.myAns='';
       document.getElementById('bAns').disabled=false;document.getElementById('bAns').value='zzdeep1';w.sendBrawl()},info.L);
     let b=await page.evaluate(()=>({hint:document.getElementById('bHint').textContent,dis:document.getElementById('bAns').disabled,my:window.__dw.B.myAns}));
     eq([b.hint,b.dis,b.my],['Checking the deep answers…',false,''],'D: Brawl send while the tail loads: not refused, box stays open');
     await page.waitForFunction(()=>window.__dw.B.myAns==='zzdeep1',null,{timeout:5000});
     ok(await page.evaluate(()=>/^m1\.1\|zzdeep1\|/.test(window.__sent.a)&&/^Sent: Zzdeepanswer One/.test(document.getElementById('bHint').textContent)),'D: sent by itself once the tail brought the answer');
     const j=await page.evaluate(L=>{const w=window.__dw,rs=w.B.rs,p=w.makePrompt(rs.pr),s=w.said(p),a=s.find(e=>e.n.length>=6&&!/ /.test(e.n)&&e.n.slice(-1)!==e.n.slice(-2,-1)).n,typo=a.slice(0,-2)+a.slice(-1)+a.slice(-2,-1);if(w.mapOf(p).has(typo))throw new Error('typo is a listed spelling');
       const r=w.judge(rs,{me:{a:typo,t:rs.t0+10},you:{a:'qqzzxxqq',t:rs.t0+20}},rs.t0+rs.dur+2000);return{typo,a,me:r.res.me,you:r.res.you}},info.L);
     ok(j.me.w==='ok'&&j.you.w==='bad','D: judge takes a level B typo ("'+j.typo+'" for '+j.a+') and refuses nonsense');
     eq(errors,[],'D: no console errors');await page.context().close()}
  }finally{await browser.close();srv.stop()}
  done('t6-tail-browser');
})().catch(e=>{console.error(e);process.exit(1)});
