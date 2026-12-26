// What does each part of the walls' shader cost? Draws the walls alone, each variant in turns with the shader as it is.
//   node tests/light-parts.js medium 1650/1.7/-956/180/8 14 variants.js      (place: x/y/z/yaw/pitch; W, H: the picture; SEC: seconds)
// variants.js: module.exports = [['name', [['text in the fragment shader', 'what to put there'], ...]], ...]. PORT: where the site is served.
// Every variant is drawn once without being timed first: a good half of a picture's work ends up in the next reading otherwise,
// and everything looks three times cheaper than it is. The first row is the shader against itself: how far the numbers can be trusted.
// Drawn by the processor: good for comparing, not for what a graphics card would need.
const {chromium}=require('playwright'),fs=require('fs');
const gpu=()=>{for(const d of fs.readdirSync('/proc'))if(/^\d+$/.test(d))try{if(fs.readFileSync('/proc/'+d+'/cmdline','utf8').includes('--type=gpu-process'))return d}catch(e){}};
(async()=>{const [q,at,h,file,N,mesh='walls']=process.argv.slice(2);const [x,y,z,yw,t]=at.split('/');const V=[['base (noise)',[]]].concat(require(require('path').resolve(file)));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:+(process.env.W||1920),height:+(process.env.H||1080)}});p.on('pageerror',e=>console.log('PAGE '+e));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))});
await p.goto(`http://127.0.0.1:${process.env.PORT||8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&far=0&q=${q}&reach=400&h=${h}&x=${x}&y=${y}&z=${z}&yaw=${yw}&pitch=${t}`);await p.waitForFunction('window.__ready',null,{timeout:120000});
const miss=await p.evaluate(([V,mesh])=>{const R=RP.R,r=R.renderer,gl=r.getContext(),W=[],miss=[];R.draw(0.016);
R.scene.traverse(o=>{if(o.isLight){if(o.shadow){o.shadow.autoUpdate=false;o.shadow.needsUpdate=false}return}if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;if(o.name===mesh)W.push(o);if(o.name===mesh||o.name===mesh+' first')o.layers.set(0);else o.layers.set(9)});R.camera.layers.set(0);
const m0=W[0].material,rt=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType});
const mk=([n,rep],i)=>{const m=m0.clone();m.defines=Object.assign({},m0.defines);m.shadowSide=m0.shadowSide;m.onBeforeCompile=(s,rr)=>{m0.onBeforeCompile(s,rr);for(const [a,c] of rep){const o=s.fragmentShader;s.fragmentShader=o.split(a).join(c);if(o===s.fragmentShader)miss.push(n+': '+a)}};m.customProgramCacheKey=()=>'q'+i;return m};
const M=V.map(mk);const pf=new Float32Array(4);window.run=(i,n)=>{W.forEach(o=>{if(o.material===m0||M.includes(o.material))o.material=i<0?M[0]:M[i]});for(let k=0;k<n;k++){r.setRenderTarget(rt);r.render(R.scene,R.camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,pf);const er=gl.getError();if(er)window.glErr=er}};for(let i=0;i<M.length;i++)run(i,3);return miss},[V,mesh]);
if(miss.length)console.log('NOT FOUND',miss.join(' | ').slice(0,500));
const pid=gpu(),cpu=()=>{let s=0n;for(const t of fs.readdirSync('/proc/'+pid+'/task'))try{s+=BigInt(fs.readFileSync('/proc/'+pid+'/task/'+t+'/schedstat','utf8').split(' ')[0])}catch(e){}return Number(s)/1e6};
const one=async i=>{await p.evaluate(i=>run(i,1),i);const c=cpu();await p.evaluate(i=>run(i,1),i);return cpu()-c};const K=+N||14,A=V.map(()=>[]),B=[];
const END=Date.now()+(+process.env.SEC||170)*1000;let a=await one(-1),k=0;for(;k<40&&Date.now()<END;k++)for(let i=0;i<V.length;i++){const v=await one(i),c=await one(-1);A[i].push(v/((a+c)/2)-1);B.push(c);a=c}
console.log('gl error',await p.evaluate(()=>window.glErr||0));const Q=(a,f)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*f)];console.log(q,at,h,mesh,'rounds',k,'base cpu ms',Q(B,.5).toFixed(0));V.forEach((v,i)=>console.log('  '+v[0].padEnd(34),(Q(A[i],.5)*100).toFixed(1).padStart(6)+'%',` middle half ${(Q(A[i],.25)*100).toFixed(0)}..${(Q(A[i],.75)*100).toFixed(0)}`));await b.close()})();
