// Serves the repo with `python3 -m http.server` on a free port for a test, and stops it afterwards.
const {spawn}=require('child_process'),net=require('net'),http=require('http');
const ROOT=process.env.DW_REPO||'/home/user/ASCoding11.github.io';
const freePort=()=>new Promise(r=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p))})});
async function serve(){
  const port=await freePort(),proc=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:ROOT,stdio:'ignore'});
  for(let i=0;i<80;i++){const up=await new Promise(r=>{http.get({host:'127.0.0.1',port,path:'/e63334287a3deaa3/deepword/es.js'},x=>{x.resume();r(x.statusCode===200)}).on('error',()=>r(false))});if(up)break;await new Promise(r=>setTimeout(r,100))}
  return{port,url:'http://127.0.0.1:'+port+'/e63334287a3deaa3/deepword/',stop(){try{proc.kill()}catch(e){}}};
}
// A page with the outside world shut off (Firebase, fonts, ads, analytics) and console errors collected.
async function openPage(browser,url,opts){
  const ctx=await browser.newContext(Object.assign({viewport:{width:1366,height:768}},opts||{})),page=await ctx.newPage(),errors=[];
  await ctx.route('**/*',r=>{const u=r.request().url();if(u.indexOf('http://127.0.0.1')===0)r.continue();else r.abort()});
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  page.on('console',m=>{if(m.type()==='error'){const t=m.text(),loc=(m.location()&&m.location().url)||'';if(/Failed to load resource/.test(t)&&loc.indexOf('http://127.0.0.1')!==0)return;errors.push('console: '+t+' '+loc)}});
  await page.goto(url);await page.waitForFunction(()=>window.__dw&&window.__dw.P.length>0);
  return{ctx,page,errors};
}
module.exports={serve,openPage};
