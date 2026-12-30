// Falls at each save point in the game's own real-time loop and checks that the picture comes back (play.js draws nothing between shots, so it cannot tell).
//   python3 -m http.server 8000 (from the repo's root)   then   node falls.js 1.0 1.1 2.3 ...   (chapter.savepoint)
const {chromium}=require('playwright');(async()=>{const list=process.argv.slice(2);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--autoplay-policy=no-user-gesture-required']});
for(const s of list){const [c,k]=s.split('.');const p=await b.newPage({viewport:{width:320,height:180}});p.on('pageerror',e=>console.log(s,'ERR',e.message));await p.route(/fonts\./,r=>r.abort());
try{await p.goto(`http://127.0.0.1:${process.env.PORT||8000}/e63334287a3deaa3/thunderwake/?q=low&ch=${c}&cp=${k}`);await p.waitForFunction('window.TW&&TW.G&&TW.G.running&&TW.G.player',null,{timeout:60000});await p.waitForTimeout(2500);
const st="[TW.falls,document.getElementById('fade').style.opacity,+TW.G.time.toFixed(1),!!TW.G.cine,TW.Hud.goalText]";
const a=await p.evaluate(st);await p.evaluate("window.L0=TW.G.level;TW.Menu.fail('Down',.6);0");await p.waitForFunction('TW.G.running&&TW.G.level&&TW.G.level!==L0&&TW.G.time>.5',null,{timeout:60000});
let ok=false;try{await p.waitForFunction("+(document.getElementById('fade').style.opacity||0)<.05",null,{timeout:25000});ok=true}catch(e){}
console.log(s,ok?'ok   ':'BLACK',JSON.stringify(a),JSON.stringify(await p.evaluate(st)));}catch(e){console.log(s,'FAIL',e.message.slice(0,80),await p.evaluate("JSON.stringify([TW.G.running,TW.G.paused,!!TW.G.player,TW.G.time,TW.falls,TW.Menu.at,TW.Menu.failing,TW.G.level===window.L0])").catch(()=>'gone'))}await p.close();}await b.close();})();
