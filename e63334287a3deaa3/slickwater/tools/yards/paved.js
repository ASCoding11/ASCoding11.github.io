/*
 * Every piece of 'grass' in the city's tiles south of 62nd Street, for tools/yards/paved.py (the map's data calls whole playgrounds and school yards grass).   node tools/yards/paved.js <out.json>
 */
const fs=require('fs'),zlib=require('zlib'),vm=require('vm'),c={self:{},console,TextDecoder};vm.createContext(c);vm.runInContext(fs.readFileSync('js/city/worker.js','utf8').replace("'use strict';",''),c);
const T=[];for(const f of fs.readdirSync('assets/city/t')){const m=f.match(/^(-?\d+)_(-?\d+)\.bin$/);if(!m||+m[2]*256<-1000)continue;const ox=m[1]*256+128,oz=m[2]*256+128,b=zlib.gunzipSync(fs.readFileSync('assets/city/t/'+f)),t=c.unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));let rv=0,ri=0;
for(let r=0;r<t.n_gC;r++){const n=t.gC[r*2],q=t.gC[r*2+1],k=t.gK[r*2];if(k===4){const p=i=>[t.gX[(rv+i)*2]/64+ox,t.gX[(rv+i)*2+1]/64+oz],tr=[];for(let j=0;j<q;j+=3)tr.push([0,1,2].map(i=>p(t.gI[ri+j+i])));T.push([k,m[1]+'_'+m[2],r,tr.map(a=>a.map(v=>v.map(x=>Math.round(x*100)/100)))]);}rv+=n;ri+=q;}}
fs.writeFileSync(process.argv[2],JSON.stringify(T));console.log(T.length);
