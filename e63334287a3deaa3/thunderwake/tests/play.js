// Drives the real game page in headless Chromium, one 1/60 s step at a time, so a test runs the same on a slow machine.
//   python3 -m http.server 8000 (from the repo's root)   then   node play.js "q=low&ch=2&cp=5" /tmp/shots/h 960 540 steps.js
// steps.js exports a list: {do: 'js'} runs it (its value is printed) · {t: seconds, until: 'js', log: every n steps} lets time pass ·
// {shot: 'name'} draws one frame and saves <prefix>-name.png · {get: 'js'} prints a value. Nothing is drawn between shots: that is what
// makes it quick. It needs from the game: ?test (its own loop stays off), TW.Main.tick(dt), TW.R.draw, TW.In.fake, window.__tw {ready, err}.
const {chromium}=require('playwright');(async()=>{const [,,qs,out,w,h,scr]=process.argv;const steps=require(require('path').resolve(scr));const t0=Date.now();
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const ctx=await b.newContext({viewport:{width:+w,height:+h},...(steps.ctx||{})});const p=await ctx.newPage();let n=0;
p.on('console',m=>{const t=m.text();if(/GL Driver Message|experimental SIMD|Failed to load resource.*(fonts|404)/.test(t))return;if(n++<30)console.log('[c]',t.slice(0,900));});p.on('pageerror',e=>{if(n++<30)console.log('[e]',(e.stack||e.message).slice(0,900));});p.on('requestfailed',r=>{if(!/fonts\.g/.test(r.url()))console.log('[rf]',r.url().slice(-90));});p.on('response',r=>{if(r.status()>=400)console.log('[http]',r.status(),r.url().slice(-90));});
await p.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
await p.goto(`http://127.0.0.1:${process.env.PORT||8000}/e63334287a3deaa3/${process.env.GAME||'thunderwake'}/?test&`+qs,{waitUntil:'load'});
if(!/noch/.test(qs))await p.waitForFunction('window.TW&&TW.G&&TW.G.running||window.__tw&&__tw.err',null,{timeout:120000}).catch(e=>console.log('timeout waiting to run'));
console.log('ready',((Date.now()-t0)/1000).toFixed(1)+'s');
await p.evaluate(()=>{if(window.AutoRes)AutoRes.off();/* it resizes the canvas between a test's draw and its picture, which leaves the picture black */window.__T=function(t,every,until,draw){const M=TW.Main,R=TW.R,o=[];if(!window.__d)window.__d=R.draw;const d=window.__d;let n=Math.round(t*60),i,hit=false;const f=until?new Function('return ('+until+')'):null;for(i=0;i<n;i++){if(TW.Menu.at)break;R.draw=function(dt){TW.emit('drawn',dt);R.flash.multiplyScalar(Math.exp(-dt*9));};if(window.__bot)window.__bot(1/60);TW.In.update(1/60);M.tick(1/60);const P=TW.G.player;if(every&&i%every===0&&P)o.push([(TW.G.time).toFixed(1),P.mode||P.kind||'',...P.pos.toArray().map(v=>+v.toFixed(1)),+(P.v?P.v.length():0).toFixed(1)].join(' '));if(f&&f()){hit=true;break;}}R.draw=d;return {o,t:+(i/60).toFixed(1),hit};};
window.__draw=function(){const M=TW.Main,R=TW.R;R.draw=window.__d||R.draw;TW.In.update(1/60);const s=TW.G.scale;M.tick(1/600);};});
for(const s of steps.list||steps){
 if(s.do){const r=await p.evaluate(s.do);if(r!==undefined&&r!==null&&typeof r!=='function')console.log('=',JSON.stringify(r).slice(0,1500));}
 if(s.t){const r=await p.evaluate(([t,e,u])=>__T(t,e,u),[s.t,s.log||0,s.until||'']);if(r.o.length)console.log(r.o.join('\n'));if(s.until)console.log((r.hit?'reached ':'NOT reached ')+s.until+' after '+r.t+'s');}
 if(s.shot){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>{__draw();TW.R.renderer.getContext().finish();r();})));await p.waitForTimeout(+(process.env.WAIT||90));await p.screenshot({path:out+'-'+s.shot+'.png'});}
 if(s.get)console.log(String(JSON.stringify(await p.evaluate(s.get))).slice(0,+(process.env.GET||3000)));
}
const e=await p.evaluate('window.__tw&&__tw.err');if(e)console.log('ERR',e);console.log('done',((Date.now()-t0)/1000).toFixed(1)+'s');await b.close();})();
