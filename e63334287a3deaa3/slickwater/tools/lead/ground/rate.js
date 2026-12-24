// the class and the City's rating of the ground at places: AT="x,z;x,z" node rate.js  (reads the tiles, without the worker's corrections)
const fs=require('fs'),zlib=require('zlib'),path=process.cwd()+'/assets/city/t/';
const src=fs.readFileSync(process.cwd()+'/js/city/worker.js','utf8');
const m=/function unpack\(buf\)[\s\S]*?\n}\n/.exec(src)[0], h=/function half\(v\)[\s\S]*?\n}\n/.exec(src);
const unpack=new Function((h?h[0]:'')+m+';return unpack;')();
const C={};
for(const p of process.env.AT.split(';')){const [x,z]=p.split(',').map(Number),tx=Math.floor(x/256),tz=Math.floor(z/256),k=tx+'_'+tz;
 let t=C[k]; if(!t){const b=zlib.gunzipSync(fs.readFileSync(path+k+'.bin'));t=C[k]=unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}
 const X=(x-tx*256-128)*64,Z=(z-tz*256-128)*64;let rv=0,ri=0,out=[];
 for(let r=0;r<t.n_gC;r++){const n=t.gC[r*2],c=t.gC[r*2+1];for(let j=0;j<c;j+=3){const s=(a,b)=>(t.gX[b*2]-t.gX[a*2])*(Z-t.gX[a*2+1])-(t.gX[b*2+1]-t.gX[a*2+1])*(X-t.gX[a*2])>=0,a=rv+t.gI[ri+j],b=rv+t.gI[ri+j+1],d=rv+t.gI[ri+j+2],u=s(a,b);if(u===s(b,d)&&u===s(d,a)){out.push(t.gK[r*2]+'/'+t.gK[r*2+1]);break;}}rv+=n;ri+=c;}
 console.log(p,out.join(' '));}
