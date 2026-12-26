// the worker's own curbs of a tile near a place: node seams.js tx tz x z r
const fs=require('fs'),zlib=require('zlib'),R='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/',dir=R+'assets/city/t/';
global.self=global; global.importScripts=()=>{}; global.onmessage=null; (0,eval)(fs.readFileSync(R+'js/city/worker.js','utf8').replace("'use strict';",''));
const [tx,tz,X,Z,r]=process.argv.slice(2).map(Number); const b=zlib.gunzipSync(fs.readFileSync(dir+tx+'_'+tz+'.bin')); const t=unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)); const m={tx,tz,cuts:[],gone:[],url:''}; const ox=tx*256+128,oz=tz*256+128;
relay(t,m); strip(t,tx*256,tz*256); marks(t); painted(t,m); const K=kinds(t); console.log('stripped',t.stripped,'newRoad',t.newRoad&&t.newRoad.length,'cX',t.n_cX);
if(t.stripped) overrun(t,K); t.gone=new Uint8Array(t.n_cX); for(let i=0;i<t.n_cX;i++) if(t.cK[i]===0&&(t.rim.length&&rimmed(t,K,t.cX[i*4],t.cX[i*4+1],t.cX[i*4+2],t.cX[i*4+3])||loose(t,K,t.cX[i*4],t.cX[i*4+1],t.cX[i*4+2],t.cX[i*4+3])&&!edging(t,i))) t.gone[i]=1;
const near=(a,b)=>Math.hypot(a/64+ox-X,b/64+oz-Z)<r; const f=(a,b)=>'('+(a/64+ox).toFixed(2)+','+(b/64+oz).toFixed(2)+')';
for(let i=0;i<t.n_cX;i++) if(near(t.cX[i*4],t.cX[i*4+1])||near(t.cX[i*4+2],t.cX[i*4+3])) console.log('own ',t.cK[i],f(t.cX[i*4],t.cX[i*4+1]),f(t.cX[i*4+2],t.cX[i*4+3]),t.gone&&t.gone[i]?'gone':'');
const M=seams(t,K); for(let i=0;i<M.length;i+=5) if(near(M[i],M[i+1])||near(M[i+2],M[i+3])) console.log('seam',M[i+4],f(M[i],M[i+1]),f(M[i+2],M[i+3]));
const C='.scLgpPm=cdt#oLTb'; for(let z=Z-r;z<=Z+r;z+=.5){let l='';for(let x=X-r;x<=X+r;x+=.5){const a=Math.floor((x-tx*256)*2),c=Math.floor((z-tz*256)*2);const k=a>=0&&c>=0&&a<512&&c<512?K[c*512+a]:-1;l+=k<0?' ':k===255?'~':k===254?'B':(C[k]||'?');}console.log(z.toFixed(1).padStart(7),l);}
