// Several pretend devices for the tests: each runs the site's real scripts with its own localStorage, one shared pretend
// database and a clock that only moves when a test moves it. No network, nothing to install.
const vm=require('vm'),fs=require('fs');
const ROOT=require('path').join(__dirname,'..')+'/';
class Clock{constructor(t){this.t=t;this.q=[];this.id=1}
  set(fn,ms,rep){const id=this.id++;this.q.push({id,at:this.t+Math.max(0,ms||0),fn,rep:rep?Math.max(1,ms):0});return id}
  clear(id){this.q=this.q.filter(x=>x.id!==id)}
  async adv(ms){const end=this.t+ms;await flushP();for(;;){this.q.sort((a,b)=>a.at-b.at||a.id-b.id);const n=this.q[0];if(!n||n.at>end)break;this.t=Math.max(this.t,n.at);if(n.rep)n.at=this.t+n.rep;else this.q.shift();try{n.fn()}catch(e){console.log('timer threw',e.message)}await flushP()}this.t=end;await flushP()}}
async function flushP(){for(let i=0;i<25;i++)await Promise.resolve();await new Promise(r=>setImmediate(r));for(let i=0;i<25;i++)await Promise.resolve()}
const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
// RTDB drops nulls/empty objects, like the real one
function prune(v){if(v===null||v===undefined)return null;if(typeof v!=='object')return v;const o={};let n=0;for(const k of Object.keys(v)){const x=prune(v[k]);if(x!==null){o[k]=x;n++}}return n?o:null}
class DB{constructor(clock){this.root={};this.clock=clock;this.sets=[];this.subs=[]}
  get(p){let o=this.root;for(const s of p.split('/')){if(o==null||typeof o!=='object')return null;o=o[s]}return clone(o)}
  put(p,v){v=prune(v);const s=p.split('/');let o=this.root;for(let i=0;i<s.length-1;i++){if(typeof o[s[i]]!=='object'||!o[s[i]])o[s[i]]={};o=o[s[i]]}if(v===null)delete o[s[s.length-1]];else o[s[s.length-1]]=v;this.sets.push([this.clock.t,p]);this.subs.forEach(x=>{if(x[0]===p)x[1]()})}
  // one device's connection: net = {down:false, lat:50, failReads:false, failWrites:false}
  conn(net,offset){const D=this,clk=this.clock;const wait=()=>new Promise((res,rej)=>{(function t(){if(!net.down)clk.set(()=>net.down?t():res(),net.lat||50);else clk.set(t,500)})()});
    const now=()=>clk.t;
    const sub=v=>{if(v&&typeof v==='object'){if(v['.sv']==='timestamp')return clk.t;for(const k of Object.keys(v))v[k]=sub(v[k])}return v};
    const live={};   // paths this device follows: what it last heard
    const ref=p=>({once:()=>p==='.info/serverTimeOffset'?Promise.resolve({val:()=>offset||0}):(net.failReads?new Promise(()=>{}):wait().then(()=>{const v=D.get(p);return{val:()=>v}})),
      on:(e,f)=>{if(p==='.info/serverTimeOffset')clk.set(()=>f({val:()=>offset||0}),10);else{const hear=()=>wait().then(()=>{live[p]=D.get(p);f({val:()=>live[p]})});D.subs.push([p,hear]);if(!net.failReads)hear()}},off(e,f){delete live[p]},
      set:v=>{v=sub(clone(v));if(net.gone)return new Promise(()=>{});return net.failWrites?Promise.reject(new Error('PERMISSION')):wait().then(()=>{if(net.gone)return new Promise(()=>{});D.put(p,v)})},
      update:v=>{v=sub(clone(v));return wait().then(()=>{D.put(p,Object.assign(D.get(p)||{},v))})},
      // Like the real one: the change starts from what this page has (nothing, unless it follows the path live), and if the
      // server holds something else it is sent again. net.gone: the page is going, so only the first message gets out.
      transaction:fn=>{const send=v=>{const r=fn(clone(v)===undefined?null:clone(v));if(r===undefined)return Promise.resolve({committed:false});return wait().then(()=>{const real=D.get(p);
        if(JSON.stringify(real)!==JSON.stringify(v===undefined?null:v))return net.gone?new Promise(()=>{}):send(real);D.put(p,clone(r));const n=D.get(p);return{committed:true,snapshot:{val:()=>n}}})};return send(live[p])},
      remove:()=>wait().then(()=>D.put(p,null)),onDisconnect:()=>({remove(){return Promise.resolve()},cancel(){}})});
    return {ref}}}
class LS{constructor(opt){this.m=new Map();this.opt=opt||{};this.tabs=[]} // opt.quota chars, opt.denied
  api(tab){const S=this;const chk=()=>{if(S.opt.denied){const e=new Error('denied');e.name='SecurityError';throw e}};
    const fire=(k,o,n)=>S.tabs.forEach(t=>{if(t!==tab&&t.alive)t.clock.set(()=>t.alive&&t.emit('storage',{key:k,oldValue:o,newValue:n}),1)});
    return {getItem:k=>{chk();return S.m.has(k)?S.m.get(k):null},
      setItem:(k,v)=>{chk();v=String(v);const old=S.m.has(k)?S.m.get(k):null;let used=0;S.m.forEach((x,y)=>used+=x.length+y.length);if(old!=null)used-=old.length+k.length;if(S.opt.quota!=null&&used+k.length+v.length>S.opt.quota){const e=new Error('full');e.name='QuotaExceededError';throw e}S.m.set(k,v);if(old!==v)fire(k,old,v)},
      removeItem:k=>{chk();const o=S.m.get(k);if(S.m.delete(k))fire(k,o,null)},key:i=>{chk();return[...S.m.keys()][i]??null},get length(){chk();return S.m.size},clear(){S.m.clear()}}}
  json(k){try{return JSON.parse(this.m.get(k))}catch(e){return undefined}}
  used(){let u=0;this.m.forEach((x,y)=>u+=x.length+y.length);return u}}
function fakeEl(){const e={style:{},children:[],childNodes:[],dataset:{},classList:{toggle(){},add(){},remove(){},contains(){return false}},isConnected:true,parentNode:null,firstChild:null,textContent:'',innerHTML:'',value:'',attributes:{},
  setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]??null},removeAttribute(){},hasAttribute(k){return k in this.attributes},append(){},appendChild(c){c.parentNode=this;return c},insertBefore(c){c.parentNode=this;return c},remove(){this.parentNode=null},addEventListener(){},removeEventListener(){},querySelector(){return null},querySelectorAll(){return[]},focus(){},click(){},closest(){return null},contains(){return false},getBoundingClientRect(){return{width:0,height:0}},insertAdjacentElement(){},replaceChildren(){}};return e}
class Tab{ // one page: its own globals, sharing the device's localStorage
  constructor(dev,o){o=o||{};this.dev=dev;this.clock=dev.clock;this.alive=true;this.h={};this.dh={};const T=this,clk=dev.clock,skew=dev.skew||0;
    dev.ls.tabs.push(this);
    class D extends Date{constructor(...a){a.length?super(...a):super(clk.t+skew)}static now(){return clk.t+skew}}
    const header=fakeEl();header.parentNode=fakeEl();
    const doc={readyState:'complete',visibilityState:'visible',hidden:false,head:fakeEl(),body:fakeEl(),documentElement:fakeEl(),currentScript:null,createElement:fakeEl,createTextNode:()=>({}),getElementById:()=>null,getElementsByTagName:()=>[],querySelector:s=>s==='header'?header:null,querySelectorAll:()=>[],addEventListener:(e,f)=>{(T.dh[e]=T.dh[e]||[]).push(f)},removeEventListener:(e,f)=>{T.dh[e]=(T.dh[e]||[]).filter(x=>x!==f)},dispatchEvent(ev){(T.dh[ev.type]||[]).forEach(f=>f(ev));return true},activeElement:null};
    doc.head.appendChild=s=>{T.scripts=(T.scripts||[]).concat(s.src||'');if(s.src&&o.scripts){const f=o.scripts(s.src);if(f)clk.set(()=>{T.load(f,s.attributes);s.onload&&s.onload()},5);else if(s.onerror)clk.set(()=>s.onerror(),5)}return s};
    const w={console,Promise,JSON,Math,Object,Array,String,Number,Boolean,RegExp,Error,isFinite,parseInt,parseFloat,Uint8Array,Symbol,Map,Set,WeakSet,WeakMap,encodeURIComponent,decodeURIComponent,URL,Intl,Date:D,
      setTimeout:(f,ms)=>clk.set(()=>T.alive&&f(),ms),clearTimeout:i=>clk.clear(i),setInterval:(f,ms)=>clk.set(()=>T.alive&&f(),ms,true),clearInterval:i=>clk.clear(i),requestAnimationFrame:f=>clk.set(f,16),
      document:doc,navigator:{webdriver:o.webdriver!==false,userAgent:'x'},location:{hostname:'localhost',pathname:o.path||'/e63334287a3deaa3/',href:'http://localhost'+(o.path||'/e63334287a3deaa3/'),search:'',hash:'',replace(){}},
      addEventListener:(e,f)=>{(T.h[e]=T.h[e]||[]).push(f)},removeEventListener:(e,f)=>{T.h[e]=(T.h[e]||[]).filter(x=>x!==f)},innerWidth:1200,innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){}}),
      CustomEvent:class{constructor(t,d){this.type=t;this.detail=d&&d.detail}},crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return a}}};
    w.window=w;w.self=w;w.parent=w;w.globalThis=w;w.sessionStorage=new LS().api({});
    const api=dev.ls.api(this);Object.defineProperty(w,'localStorage',{get(){if(dev.ls.opt.accessThrows){const e=new Error('denied');e.name='SecurityError';throw e}return api}});
    this.w=w;this.doc=doc;vm.createContext(w);
    // the account shared by every tab of the device (dev.user)
    const auth={get currentUser(){return dev.user},onAuthStateChanged(f){dev.authCbs.push([T,f]);clk.set(()=>T.alive&&f(dev.user),1);return()=>{dev.authCbs=dev.authCbs.filter(x=>x[1]!==f)}},signInAnonymously(){return Promise.reject(new Error('no'))}};
    const app={auth:()=>auth,options:{databaseURL:'https://rumblekarts-default-rtdb.firebaseio.com'},name:'[DEFAULT]',database:()=>dev.db};
    this.app=app;
    if(o.party!==false){w.Party={boot:()=>new Promise(r=>{(function t(){dev.user?r({db:dev.db,uid:dev.user.uid,app}):clk.set(t,200)})()}),now:()=>clk.t}}
    if(o.account!==false){const L=[];w.SiteAccount={boot:()=>Promise.resolve(dev.user&&!dev.user.isAnonymous?dev.user:null),user:()=>dev.user&&!dev.user.isAnonymous?dev.user:null,signIn:()=>Promise.resolve(),onChange:f=>{L.push(f)}};dev.accL.push([T,()=>{const u=w.SiteAccount.user();L.forEach(f=>f(u))}])}
    if(o.firebase){const fb={apps:[app],app:()=>app,auth:()=>auth,database:()=>dev.db};fb.database.ServerValue={TIMESTAMP:{'.sv':'timestamp'}};w.firebase=fb}
  }
  emit(e,ev){(this.h[e]||[]).slice().forEach(f=>f(ev||{type:e}))}
  load(rel,attrs){const src=fs.readFileSync(ROOT+rel,'utf8');this.doc.currentScript={src:'http://localhost/'+rel,getAttribute:k=>(attrs||{})[k]??null,hasAttribute:k=>k in (attrs||{})};vm.runInContext(src,this.w,{filename:rel});this.doc.currentScript=null}
  hide(){this.doc.visibilityState='hidden';(this.dh.visibilitychange||[]).forEach(f=>f({}));}
  show(){this.doc.visibilityState='visible';(this.dh.visibilitychange||[]).forEach(f=>f({}));}
  close(){this.hide();this.emit('pagehide');this.alive=false}
  kill(){this.alive=false}
}
class Device{constructor(clock,db,o){o=o||{};this.clock=clock;this.skew=o.skew||0;this.ls=new LS(o.ls);this.net=o.net||{down:false,lat:50};this.user=null;this.authCbs=[];this.accL=[];this.db=db.conn(this.net,o.offset!=null?o.offset:-this.skew);this.api=this.ls.api({})}
  signIn(u){this.user=u;this.authCbs.slice().forEach(([t,f])=>t.alive&&this.clock.set(()=>f(u),2));this.accL.forEach(([t,f])=>t.alive&&this.clock.set(f,5))}
  signOut(){this.signIn(null)}
  hub(){const t=new Tab(this);t.load('e63334287a3deaa3/account-nudge.js');return t}
  set(k,v){this.api.setItem(k,typeof v==='string'?v:JSON.stringify(v))}
  get(k){return this.ls.m.has(k)?this.ls.m.get(k):null}}
const G=(uid,n)=>({uid,isAnonymous:false,displayName:n||uid,email:uid+'@example.test'}),ANON=uid=>({uid,isAnonymous:true});
const SAVE=u=>'rooms/sv-saves/players/'+u;
function acct(db,u,k){const v=db.get(SAVE(u));if(!v||!v.d)return null;const e=k.replace(/[%.#$\/\[\]]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());return v.d[e]??null}
module.exports={Clock,DB,LS,Tab,Device,G,ANON,SAVE,acct,flushP,ROOT};
