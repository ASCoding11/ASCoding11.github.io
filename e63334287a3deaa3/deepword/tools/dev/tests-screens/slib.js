// Shared helpers for the reveal / results / menu tests (SPEC section 6).
const path=require('path');
const {serve}=require('../tests-core/serve');
const SHOTS='/tmp/claude-0/s/899252238317/scratchpad/shots-screens';
let pass=0,fail=0;
const ok=(c,msg)=>{if(c){pass++;if(process.env.DW_VERBOSE)console.log('  ok  '+msg)}else{fail++;console.log('  FAIL '+msg)}};
const eq=(a,b,msg)=>{const x=JSON.stringify(a),y=JSON.stringify(b);ok(x===y,msg+(x===y?'':'\n       got  '+x+'\n       want '+y))};
const done=name=>{console.log((fail?'FAILED ':'ok ')+name+': '+pass+' passed, '+fail+' failed');process.exitCode=fail?1:0};
const SIZES={desk:{viewport:{width:1366,height:768}},port:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2},side:{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}};
// A page with the outside world shut off (Firebase, fonts, ads, analytics), console errors collected, and
// localStorage filled in before the page's own scripts run (storage: {key: value}; lang: 'es' for Spanish).
async function open(browser,url,size,opts){
  opts=opts||{};
  const ctx=await browser.newContext(Object.assign({},SIZES[size]||SIZES.desk)),page=await ctx.newPage(),errors=[];
  await ctx.route('**/*',r=>{const u=r.request().url();if(u.indexOf('http://127.0.0.1')===0)r.continue();else r.abort()});
  const st=Object.assign({},opts.storage||{});if(opts.lang)st['lang:v1']=opts.lang;
  await ctx.addInitScript(s=>{try{if(!sessionStorage.getItem('__seeded')){for(const k in s)localStorage.setItem(k,s[k]);sessionStorage.setItem('__seeded','1')}}catch(e){}},st);
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error'){const t=m.text(),loc=(m.location()&&m.location().url)||'';if(/Failed to load resource/.test(t)&&loc.indexOf('http://127.0.0.1')!==0)return;if(/net::ERR_FAILED/.test(t)&&!/127\.0\.0\.1/.test(t))return;errors.push('console: '+t+' '+loc)}});
  await page.goto(url);await page.waitForFunction(()=>window.__dw&&window.__dw.P.length>0);
  return{ctx,page,errors};
}
// Layout of the things that are showing: every listed element that is visible must sit inside the viewport (or
// inside a scrolling card), and no two of them may overlap.
async function layout(page,ids,opts){
  return page.evaluate(({ids,opts})=>{
    const vis=el=>{if(!el||el.hidden)return false;const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return false;for(let e=el;e;e=e.parentElement)if(e.hidden||getComputedStyle(e).display==='none')return false;const b=el.getBoundingClientRect();return b.width>0&&b.height>0};
    const boxes=[],bad=[];
    for(const id of ids){const el=document.getElementById(id);if(!vis(el))continue;const b=el.getBoundingClientRect();boxes.push({id,l:b.left,t:b.top,r:b.right,b:b.bottom})}
    for(const x of boxes){if(x.l<-0.5||x.r>innerWidth+0.5)bad.push(x.id+' is off the side ('+Math.round(x.l)+'..'+Math.round(x.r)+' of '+innerWidth+')');if(!(opts&&opts.scrolls&&opts.scrolls.indexOf(x.id)>=0)&&(x.t<-0.5||x.b>innerHeight+0.5))bad.push(x.id+' is off the screen ('+Math.round(x.t)+'..'+Math.round(x.b)+' of '+innerHeight+')')}
    const inside=(a,b)=>{const A=document.getElementById(a),B=document.getElementById(b);return A.contains(B)||B.contains(A)};
    for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(inside(a.id,b.id))continue;const ox=Math.min(a.r,b.r)-Math.max(a.l,b.l),oy=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(ox>1&&oy>1)bad.push(a.id+' overlaps '+b.id+' by '+Math.round(ox)+'x'+Math.round(oy))}
    return{bad,boxes:boxes.map(b=>b.id+':'+Math.round(b.t)+'-'+Math.round(b.b))};
  },{ids,opts:opts||null});
}
const REVEAL_IDS=['back','quit','depthPill','mute','helpBtn','dProg','dPts','pcard','pcat','pq','rAns','rTier','rPct','rPts','rRare','rFind','rMore','next','gauge'];
const RESULT_IDS=['back','quit','depthPill','mute','helpBtn','rKick','rDepth','rZone','rMark','rRank','rSq','rList','share','rAgain','rMenu'];
const shot=(page,name)=>page.screenshot({path:path.join(SHOTS,name+'.png')});
// what the reveal card says right now
const revealNow=page=>page.evaluate(()=>{const w=window.__dw,g=id=>{const e=document.getElementById(id);return e.hidden||getComputedStyle(e).display==='none'?null:e.textContent};const i=w.D.ans.length-1,p=w.P[w.D.picks[i]],e=w.D.ans[i]?w.byN(p).get(w.D.ans[i]):null;
  return{i,q:p.q,ans:g('rAns'),tier:g('rTier'),pct:g('rPct'),pts:g('rPts'),rare:g('rRare'),find:g('rFind'),more:g('rMore'),next:g('next'),R:w.D.rs[i],p:w.D.pts[i],ri:e?w.rankInfo(p,e,w.D.seed):null,deepest:w.deepestR(p,w.D.seed),findRaw:(w.seafloorFind(p,w.D.seed)||{}).raw||null,count:w.entriesOf(p).length,total:w.D.total}});
const typing=(page,i)=>page.waitForFunction(n=>window.__dw.D.state==='typing'&&window.__dw.D.i===n,i,{timeout:20000});
const revealed=(page,i)=>page.waitForFunction(n=>window.__dw.D.state==='reveal'&&window.__dw.D.ans.length===n+1,i,{timeout:20000});
async function answer(page,i,text){await typing(page,i);await page.fill('#ans',text);await page.press('#ans','Enter')}
module.exports={serve,open,layout,shot,ok,eq,done,revealNow,typing,revealed,answer,REVEAL_IDS,RESULT_IDS,SHOTS,SIZES};
