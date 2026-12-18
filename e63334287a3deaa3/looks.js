/*
 * Themes ("looks") for the home page's Back Room, the Back Room page, the phone page and the Daily Puzzles page: the
 * same pages as the seasonal looks (seasons.js loads this file, so no page needs its own <script> line).
 *
 * Two looks, picked by the player in a popup and kept for this browser (localStorage `look` = 'doom' or 'dune'; no key
 * means the normal season look). While one is on, seasons.js steps aside (its scene and tint are off) and this file
 * paints the page instead:
 *
 *   Doomsday (doom): always dark. Black iron and emerald: a storm across the top with a green-ringed black eclipse, a
 *     gothic citadel with glowing green windows on a crag in the left margin, a hooded sorcerer in a cloak on a rock
 *     pillar in the right margin with arms raised under a spinning ring of runes, crackling green energy between the
 *     hands, green lightning that forks out of the clouds every few seconds, embers rising from glowing cracks in the
 *     ground and poison fog rolling along the bottom. Headings glow faintly green.
 *   Dune Sea (dune): follows the page's light or dark. Day: a white-hot sun in a hazy sky over rippled sand dunes and
 *     far mesas. Night (dark page): two moons and stars over dark dunes. Both: sand streaming off the dunes in the wind,
 *     glittering spice in the air, an ornithopter crossing the sky now and then, and every 15 to 25 seconds a giant
 *     sandworm: the sand trembles, then it breaches from the dunes in one of the margins with its jaws opening into
 *     petals and rings of teeth, arcs over and dives back under in a spray of sand. Every card gets sand in its
 *     top-right and bottom-left corners, thickest right in the corner (dustCorner), over a light dusting.
 *
 * Also here: a one-day birthday note at the top of the page (tickBirthday, BDAYS), shown with or
 * without a look and styled to match one.
 *
 * Everything is drawn in code (no image files), on two fixed canvases under the page (#look-bg for the parts that never
 * move, redrawn only when the window changes size, and #look-fx for the moving parts), like seasons.js. The big
 * scenery keeps to the empty margins either side of the page's column; on phones and narrow windows it shrinks into
 * the bottom corners. It ignores the pointer, pauses when the tab is hidden or a game covers the page, runs at 30 fps
 * on phones, and with prefers-reduced-motion shows a still picture (no lightning flashes).
 *
 * The colours: a <style id="look-style"> sets the page's colour variables (kit.css's --ground, --panel, --panel-2,
 * --line, --ink, --ink-2, --ink-3, --accent, --br-a, --br-b and their inks, plus the older --bg and --night) to the
 * look's own palette, with html:root:root so it outranks the dark-mode rules, and data-look="doom|dune" goes on
 * <html>. Doomsday also puts data-theme="dark" on <html> while it's on (without saving it), so the page's own dark
 * rules apply; the stored Auto / Light / Dark choice comes back when the look is turned off.
 *
 * The popup ("Make your choice"): both looks side by side with a live animated preview, the name, a one-line tagline
 * and a Use button each, plus "Keep the season look". The page's main buttons (Play, Tell us, Create party) take the
 * look's colour: green for Doomsday, brown for Dune Sea. While a look is on, a countdown to RELEASE (Thursday 17 Dec
 * 2026, 12:00 AM Eastern) in the look's style sits beside the page's title; see tickCountdown(). It opens by itself once per browser (localStorage `look:intro`), and any
 * time from the 🎨 button this adds to the page's footer. Testing: ?looks=1 opens it, ?look=doom / ?look=dune /
 * ?look=none shows a look without saving it. For other scripts: window.BackRoomLooks = { get(), set('doom'|'dune'|null),
 * open(), close() }, and a `site-look` event on window after a change (seasons.js listens).
 */
(function(){
  if(window.BackRoomLooks)return;
  var KEY='look',SEEN='look:intro',LOOKS=['doom','dune'];
  // The themes run until the end of Sunday 20 December 2026, Eastern time (21 Dec 05:00 UTC). Until then seasons.js
  // shows no season look, so the choice is Doomsday, Dune Sea or Basic (no scene); after it the looks switch off and the
  // holiday look comes back. seasons.js has the same date (LOOKS_TO).
  var LOOKS_TO=Date.UTC(2026,11,21,5,0,0);
  function running(){return Date.now()<LOOKS_TO}
  var root=document.documentElement;
  var mqDark=matchMedia('(prefers-color-scheme: dark)'),mqStill=matchMedia('(prefers-reduced-motion: reduce)');
  var phone=matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches;

  var urlLook,openAtStart=false;
  try{var qs=new URLSearchParams(location.search),ql=qs.get('look');if(ql==='none'||LOOKS.indexOf(ql)>=0)urlLook=ql;openAtStart=qs.get('looks')==='1'}catch(e){}
  function stored(){try{var v=localStorage.getItem(KEY);return LOOKS.indexOf(v)>=0?v:null}catch(e){return null}}
  function chosen(){if(urlLook!==undefined)return urlLook==='none'?null:urlLook;return running()?stored():null}

  // Spanish (lang.js)
  (function es(n){if(!window.BackRoomLang){if(n<100)setTimeout(function(){es(n+1)},100);return}BackRoomLang.add({
    'New · Site themes':'Nuevo · Temas del sitio','Pick your world':'Elegí tu mundo',
    'Two new looks for the Back Room. Each one repaints the whole page and wraps your games in its own living scene. Change it any time with the 🎨 button at the bottom of the page.':
      'Dos estilos nuevos para el Back Room. Cada uno pinta toda la página y rodea tus juegos con su propia escena en movimiento. Cambialo cuando quieras con el botón 🎨 al final de la página.',
    'Iron, storm and emerald sorcery':'Hierro, tormenta y hechicería esmeralda',
    'The sky tears open over a black iron citadel. On a pillar of rock a hooded sorcerer raises both arms under a spinning ring of runes, green energy crackling between their hands, while emerald lightning forks out of the storm. Embers rise from glowing cracks in the ground, poison fog rolls along the bottom and every heading on the page burns faintly green.':
      'El cielo se abre sobre una ciudadela de hierro negro. Sobre una columna de roca, un hechicero encapuchado levanta los brazos bajo un anillo de runas que gira, con energía verde chisporroteando entre sus manos, mientras rayos esmeralda salen de la tormenta. Suben brasas de grietas brillantes en el suelo, una niebla venenosa avanza por abajo y cada título de la página brilla apenas en verde.',
    'Green lightning':'Rayos verdes','Rune circle':'Círculo de runas','Rising embers':'Brasas que suben','Poison fog':'Niebla venenosa','Always dark':'Siempre oscuro',
    'Use Doomsday':'Usar Doomsday','Use Dune Sea':'Usar Dune Sea','Turn off':'Apagar','On':'Activo',
    'Spice, sand and the thing beneath':'Especia, arena y lo que hay debajo',
    'An ocean of dunes under a white-hot sun, or under two moons and a sky full of stars when your page is dark. Wind tears sand off the crests, spice glitters in the air and an ornithopter drones across the haze. Then the ground starts to tremble: a colossal sandworm breaches from the dunes, its jaws blooming open into rings of teeth, arcs over and dives back under in a spray of sand.':
      'Un océano de dunas bajo un sol blanco y ardiente, o bajo dos lunas y un cielo lleno de estrellas cuando tu página es oscura. El viento arranca arena de las crestas, la especia brilla en el aire y un ornitóptero cruza la bruma. Después el suelo empieza a temblar: un gusano de arena colosal sale de las dunas, abre sus fauces en anillos de dientes, se arquea y vuelve a hundirse en una lluvia de arena.',
    'Sandworm':'Gusano de arena','Blowing sand':'Arena al viento','Spice glow':'Brillo de especia','Day and night':'Día y noche',
    'Keep the season look':'Seguir con el estilo de temporada','Basic (no theme)':'Básico (sin tema)','Close':'Cerrar','Themes':'Temas','Day':'Día','Night':'Noche',
    'Pick a theme for the page':'Elegí un tema para la página','Make your choice':'Elegí tu lado','Change it any time with 🎨 at the bottom of the page.':'Cambialo cuando quieras con 🎨 al final de la página.',
    'arrives in':'llega en','Out now':'Ya salió','Happy birthday, Grey Zittman!':'¡Feliz cumpleaños, Grey Zittman!','Happy birthday, Khoren Andrews!':'¡Feliz cumpleaños, Khoren Andrews!','Congrats, Willem Appleton, on Chapman University!':'¡Felicidades, Willem Appleton, por Chapman University!'
  })})(0);

  /* ---------- small helpers ---------- */
  function srand(s){s=Math.floor(Math.abs(s*1e6))%2147483646+1;return function(){s=s*16807%2147483647;return (s-1)/2147483646}}
  function rnd(a,b){return a+Math.random()*(b-a)}
  function clamp(v,a,b){return v<a?a:v>b?b:v}
  function sstep(a,b,v){v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)}
  function hex(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
  function rgba(h,a){var c=hex(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}
  var glowCache={};
  // a soft round glow, 64 px, drawn once per colour
  function glow(col,hard){
    var key=col+(hard?'h':'');if(glowCache[key])return glowCache[key];
    var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,rgba(col,1));gr.addColorStop(hard?.25:.12,rgba(col,hard?.85:.6));gr.addColorStop(hard?.5:.45,rgba(col,hard?.25:.18));gr.addColorStop(1,rgba(col,0));
    g.fillStyle=gr;g.fillRect(0,0,64,64);return glowCache[key]=c;
  }
  function stamp(g,spr,x,y,s){g.drawImage(spr,x-s/2,y-s/2,s,s)}
  // a jagged line from a to b (lightning), by midpoint displacement
  function bolt(ax,ay,bx,by,rough,depth){
    var pts=[[ax,ay],[bx,by]];
    for(var d=0;d<depth;d++){var nx=[];for(var i=0;i<pts.length-1;i++){var p=pts[i],q=pts[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.sqrt(dx*dx+dy*dy),o=(Math.random()-.5)*rough*l/Math.pow(1.6,d)*.6;
      nx.push(p,[(p[0]+q[0])/2-dy/l*o,(p[1]+q[1])/2+dx/l*o])}nx.push(pts[pts.length-1]);pts=nx}
    return pts;
  }
  function line(g,pts){g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1])}

  /* ---------- where the scenery goes ---------- */
  // o: {W,H,gut,preview}. Returns the two side zones, the ground line and a scale k for the scenery.
  function zones(o){
    var W=o.W,H=o.H,z={W:W,H:H};
    if(o.preview){z.mode='preview';z.L=[0,W*.48];z.R=[W*.5,W];z.k=H/420;z.gy=H*.88;return z}
    if(o.gut>=130&&!phone){z.mode='wide';z.L=[0,o.gut];z.R=[W-o.gut,W];z.k=clamp(Math.min(o.gut/260,H/760),.5,1.25);z.gy=H-22;return z}
    var s=Math.min(W*.36,190);z.mode='narrow';z.L=[0,s];z.R=[W-s,W];z.k=phone?.4:.48;z.gy=H-10;return z;
  }

  /* ======================================================================================================
   * DOOMSDAY
   * ====================================================================================================== */
  var DM={void:'#030705',em:'#3DFF86',lime:'#B8FF6A',pale:'#E6FFF0',deep:'#0B3D1F',iron:'#26332C',steel:'#5B6B62'};
  var sigilCache={};
  function sigilSprite(R,part){
    var key=part+Math.round(R);if(sigilCache[key])return sigilCache[key];
    var n=Math.ceil(R*2.3),c=document.createElement('canvas');c.width=c.height=n;var g=c.getContext('2d'),h=n/2,r=srand(part==='o'?.31:.77);
    g.translate(h,h);g.lineCap='round';g.lineJoin='round';
    g.shadowColor=DM.em;g.shadowBlur=Math.max(4,R*.06);g.strokeStyle='#8DFFB9';
    if(part==='o'){
      g.lineWidth=Math.max(1.2,R*.018);g.beginPath();g.arc(0,0,R*.98,0,6.2832);g.stroke();
      g.lineWidth=Math.max(1,R*.01);g.beginPath();g.arc(0,0,R*.84,0,6.2832);g.stroke();g.beginPath();g.arc(0,0,R*.76,0,6.2832);g.stroke();
      // ticks
      for(var i=0;i<72;i++){var a=i/72*6.2832,l=i%6?R*.03:R*.06;g.beginPath();g.moveTo(Math.cos(a)*R*.76,Math.sin(a)*R*.76);g.lineTo(Math.cos(a)*(R*.76-l),Math.sin(a)*(R*.76-l));g.stroke()}
      // runes between the two outer rings: each a few strokes in a small cell
      var N=20,cs=R*.09;g.lineWidth=Math.max(1,R*.012);
      for(i=0;i<N;i++){
        var an=i/N*6.2832;g.save();g.rotate(an);g.translate(0,-R*.91);
        g.beginPath();var m=2+(r()*3|0);
        for(var j=0;j<m;j++){var x0=(r()-.5)*cs,y0=(r()-.5)*cs,x1=(r()-.5)*cs,y1=(r()-.5)*cs;if(r()<.25){g.moveTo(x0+cs*.18,y0);g.arc(x0,y0,cs*.18,0,6.2832)}else{g.moveTo(x0,y0);g.lineTo(x1,y1)}}
        g.stroke();g.restore();
      }
    }else{
      g.lineWidth=Math.max(1.2,R*.016);
      g.beginPath();g.arc(0,0,R*.62,0,6.2832);g.stroke();
      // a seven-pointed star {7/3}
      g.beginPath();for(i=0;i<=7;i++){var b=-Math.PI/2+i*3*6.2832/7;if(!i)g.moveTo(Math.cos(b)*R*.62,Math.sin(b)*R*.62);else g.lineTo(Math.cos(b)*R*.62,Math.sin(b)*R*.62)}g.stroke();
      g.beginPath();g.arc(0,0,R*.26,0,6.2832);g.stroke();
      g.beginPath();for(i=0;i<=6;i++){b=i/6*6.2832;if(!i)g.moveTo(Math.cos(b)*R*.2,Math.sin(b)*R*.2);else g.lineTo(Math.cos(b)*R*.2,Math.sin(b)*R*.2)}g.stroke();
      for(i=0;i<7;i++){b=-Math.PI/2+i*6.2832/7;g.beginPath();g.arc(Math.cos(b)*R*.62,Math.sin(b)*R*.62,R*.035,0,6.2832);g.stroke()}
    }
    return sigilCache[key]=c;
  }

  // The citadel: a crag, curtain walls with battlements, a tall central tower with a spire and towers either side,
  // all one silhouette lit green from below, with glowing arched windows. Units: about 260 wide and 400 tall, feet at 0.
  function citadelPath(){
    var p=new Path2D();
    p.moveTo(-140,4);p.lineTo(-128,-22);p.lineTo(-112,-30);p.lineTo(-104,-52);p.lineTo(-88,-60);p.lineTo(-84,-72);
    p.lineTo(84,-72);p.lineTo(92,-58);p.lineTo(108,-50);p.lineTo(116,-30);p.lineTo(134,-18);p.lineTo(146,4);p.closePath();
    // curtain wall and battlements
    p.rect(-84,-128,168,58);for(var x=-84;x<84;x+=12)p.rect(x,-138,7,11);
    // left tower and cone
    p.rect(-96,-214,34,90);p.moveTo(-102,-212);p.lineTo(-79,-272);p.lineTo(-56,-212);p.closePath();
    // right tower and cone
    p.rect(54,-236,36,110);p.moveTo(48,-234);p.lineTo(72,-300);p.lineTo(96,-234);p.closePath();
    // small turrets
    p.rect(-52,-170,16,44);p.moveTo(-56,-168);p.lineTo(-44,-198);p.lineTo(-32,-168);p.closePath();
    p.rect(30,-176,16,50);p.moveTo(26,-174);p.lineTo(38,-206);p.lineTo(50,-174);p.closePath();
    // the keep: a tall tower, a crown of battlements, then the spire and its needle
    p.rect(-24,-292,48,166);for(x=-28;x<28;x+=10)p.rect(x,-302,6,12);
    p.moveTo(-28,-292);p.lineTo(28,-292);p.lineTo(22,-300);p.lineTo(-22,-300);p.closePath();
    p.moveTo(-20,-300);p.lineTo(0,-388);p.lineTo(20,-300);p.closePath();
    p.rect(-1.2,-414,2.4,28);p.rect(-7,-404,14,2.4);
    // buttresses
    p.moveTo(-24,-200);p.lineTo(-44,-128);p.lineTo(-24,-128);p.closePath();p.moveTo(24,-210);p.lineTo(46,-128);p.lineTo(24,-128);p.closePath();
    return p;
  }
  var CIT_WIN=[[-6,-270,1],[6,-270,1],[0,-240,2],[-10,-205,1],[10,-205,1],[0,-170,1],[-79,-190,1],[-79,-160,0],[72,-212,1],[72,-180,1],[72,-150,0],
    [-44,-150,0],[38,-156,1],[-64,-104,0],[-40,-104,1],[-16,-104,0],[16,-104,1],[40,-104,0],[64,-104,1]];
  function drawCitadel(g,cx,gy,k,fade){
    var p=citadelPath();g.save();g.translate(cx,gy);g.scale(k,k);g.globalAlpha=fade;
    var gr=g.createLinearGradient(0,0,0,-410);gr.addColorStop(0,'#0F3A20');gr.addColorStop(.3,'#06170D');gr.addColorStop(1,'#020403');
    g.fillStyle=gr;g.fill(p);
    g.strokeStyle='rgba(61,255,134,.22)';g.lineWidth=1.2/k;g.stroke(p);
    // windows: narrow arches, glowing
    g.shadowColor=DM.em;g.shadowBlur=10;
    CIT_WIN.forEach(function(w){
      g.fillStyle=w[2]===2?'#C8FFDC':w[2]?DM.em:'#1E9C52';var ww=w[2]===2?7:4.6,wh=w[2]===2?16:11;
      g.beginPath();g.moveTo(w[0]-ww/2,w[1]+wh/2);g.lineTo(w[0]-ww/2,w[1]-wh/2+ww/2);g.arc(w[0],w[1]-wh/2+ww/2,ww/2,Math.PI,0);g.lineTo(w[0]+ww/2,w[1]+wh/2);g.closePath();g.fill();
    });
    g.restore();
    return {x:cx,y:gy-414*k};
  }
  // the sorcerer: units of 100 tall, feet at 0, drawn each frame (the cloak moves). t: the clock, or 0 when still.
  function drawSorcerer(g,x,y,u,t,fade,sparks){
    var s=u/100;g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=fade;g.lineJoin='round';g.lineCap='round';
    var w1=4*Math.sin(t*1.3),w2=7*Math.sin(t*1.1+1),i;
    // cloak, blowing to the right
    g.beginPath();g.moveTo(-15,-74);g.quadraticCurveTo(-30+w1*.4,-40,-36+w1,0);
    for(i=0;i<=8;i++){var hx=-36+w1+(74+w2-w1)*i/8;g.lineTo(hx,(i%2?-5:0)+2*Math.sin(t*2.4+i))}
    g.quadraticCurveTo(34+w2*.6,-40,15,-74);g.closePath();
    var cg=g.createLinearGradient(0,-74,0,0);cg.addColorStop(0,'#0A2414');cg.addColorStop(1,'#030805');g.fillStyle=cg;g.fill();
    g.strokeStyle='rgba(61,255,134,.45)';g.lineWidth=1;g.stroke();
    // the robe and iron breastplate
    g.beginPath();g.moveTo(-9,-70);g.lineTo(-13,0);g.lineTo(13,0);g.lineTo(9,-70);g.closePath();g.fillStyle='#071A0E';g.fill();
    g.fillStyle='#1C2822';g.fillRect(-10,-72,20,24);g.strokeStyle='#6B7D72';g.lineWidth=.8;g.strokeRect(-10,-72,20,24);
    g.beginPath();g.moveTo(-10,-60);g.lineTo(10,-60);g.moveTo(0,-72);g.lineTo(0,-48);g.stroke();
    g.fillStyle='#0E2E1A';g.fillRect(-11,-48,22,4);g.fillStyle=DM.em;g.fillRect(-2,-48,4,4);
    // arms raised in a V
    g.strokeStyle='#0B1A11';g.lineWidth=7;g.beginPath();g.moveTo(-14,-72);g.lineTo(-27,-92);g.lineTo(-25,-112);g.moveTo(14,-72);g.lineTo(27,-92);g.lineTo(25,-112);g.stroke();
    g.strokeStyle='rgba(61,255,134,.35)';g.lineWidth=1;g.stroke();
    g.fillStyle='#3A4A40';g.beginPath();g.arc(-25,-113,3.2,0,6.2832);g.arc(25,-113,3.2,0,6.2832);g.fill();
    // pauldrons
    g.fillStyle=DM.iron;g.beginPath();g.ellipse(-14,-72,9,6,-.3,0,6.2832);g.fill();g.beginPath();g.ellipse(14,-72,9,6,.3,0,6.2832);g.fill();
    g.strokeStyle=DM.steel;g.lineWidth=1;g.beginPath();g.ellipse(-14,-73,8,4.6,-.3,Math.PI*1.1,Math.PI*1.9);g.stroke();g.beginPath();g.ellipse(14,-73,8,4.6,.3,Math.PI*1.1,Math.PI*1.9);g.stroke();
    // the hood and the dark inside it
    g.beginPath();g.moveTo(-12,-72);g.quadraticCurveTo(-16,-94,0,-106);g.quadraticCurveTo(16,-94,12,-72);g.closePath();g.fillStyle='#04100A';g.fill();
    g.strokeStyle='rgba(61,255,134,.5)';g.lineWidth=1;g.stroke();
    g.beginPath();g.ellipse(0,-85,6.2,9,0,0,6.2832);g.fillStyle='#000';g.fill();
    // eyes
    var ea=.75+.25*Math.sin(t*2.3);g.globalAlpha=fade*ea;var eg=glow(DM.em);
    stamp(g,eg,-2.6,-87,12);stamp(g,eg,2.6,-87,12);g.fillStyle=DM.pale;g.fillRect(-3.6,-87.6,2,1.2);g.fillRect(1.6,-87.6,2,1.2);
    // energy at the hands and between them
    g.globalAlpha=fade;g.globalCompositeOperation='lighter';
    var hg=glow(DM.em);stamp(g,hg,-25,-114,22+3*Math.sin(t*7));stamp(g,hg,25,-114,22+3*Math.sin(t*6+1));
    if(sparks){
      g.strokeStyle=rgba(DM.lime,.35);g.lineWidth=3;sparks.forEach(function(b){line(g,b);g.stroke()});
      g.strokeStyle='#EFFFF4';g.lineWidth=.9;sparks.forEach(function(b){line(g,b);g.stroke()});
    }
    g.globalCompositeOperation='source-over';g.restore();
  }

  function makeDoom(o){
    var z=zones(o),W=z.W,H=z.H,k=z.k,S={},fade=z.mode==='narrow'?.55:1,t=0,i;
    var embers=[],fog=[],bolts=[],flash=0,nextBolt=o.preview?1.2:rnd(3,6),sparks=null,sparkT=0;
    // where things stand
    var Lc=(z.L[0]+z.L[1])/2,Rc=(z.R[0]+z.R[1])/2,citK,figU,figY,sig;
    if(z.mode==='wide'){citK=Math.min(k*.95,(z.L[1]-z.L[0])*.0034,H*.0011);figU=Math.min(150*k,(z.R[1]-z.R[0])*.5,H*.2);}
    else if(z.mode==='preview'){citK=H*.00175;figU=H*.27;Lc=W*.24;Rc=W*.72}
    else{citK=Math.min((z.L[1]-z.L[0])*.0036,.42);figU=Math.min((z.R[1]-z.R[0])*.48,70);Lc=z.L[0]+(z.L[1]-z.L[0])*.42;Rc=z.R[0]+(z.R[1]-z.R[0])*.6}
    var pillarH=figU*.42;figY=z.gy-pillarH;
    var sigR=z.mode==='narrow'?figU*.72:Math.min(figU*1.05,(z.R[1]-z.R[0])*.46);
    sig={x:Rc,y:figY-figU*1.12-sigR*.55,r:sigR};
    var spire={x:Lc,y:z.gy-414*citK};
    var eclipse=z.mode==='narrow'?null:{x:z.mode==='preview'?W*.5:Lc+(z.L[1]-z.L[0])*.12,y:z.mode==='preview'?H*.17:H*.13,r:z.mode==='preview'?H*.075:Math.min(48*k,(z.L[1]-z.L[0])*.16)};

    function spawnEmber(p,anyY){
      p.x=rnd(0,W);p.y=anyY?rnd(0,H):H+rnd(0,30);p.vy=-rnd(18,62);p.amp=rnd(6,22);p.f=rnd(.3,1);p.ph=rnd(0,6.3);p.s=rnd(5,13);p.life=rnd(.6,1);p.c=Math.random()<.65?DM.em:Math.random()<.6?DM.lime:DM.pale;return p;
    }
    var ne=z.mode==='preview'?46:z.mode==='wide'?80:phone?24:40;if(o.still)ne=Math.round(ne*.4);
    for(i=0;i<ne;i++)embers.push(spawnEmber({},true));
    var nf=z.mode==='narrow'?4:8;
    for(i=0;i<nf;i++)fog.push({x:rnd(-200,W+200),y:z.gy-rnd(0,H*.16),r:rnd(140,320)*(z.mode==='narrow'?.6:1)*(z.mode==='preview'?H/700:1),v:rnd(6,16)*(Math.random()<.5?-1:1),a:rnd(.5,1)});

    S.bg=function(g){
      var r=srand(.123);
      // the sky: black at the top, a sick green glow rising from the ground
      var sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#07150D');sk.addColorStop(.45,'#030705');sk.addColorStop(1,'#051A0D');g.fillStyle=sk;g.fillRect(0,0,W,H);
      var ug=g.createRadialGradient(W/2,H*1.15,0,W/2,H*1.15,Math.max(W,H)*.85);ug.addColorStop(0,'rgba(61,255,134,.16)');ug.addColorStop(.5,'rgba(30,140,70,.05)');ug.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=ug;g.fillRect(0,0,W,H);
      // the eclipse: a black sun with a green corona
      if(eclipse){
        var e=eclipse,cg=g.createRadialGradient(e.x,e.y,e.r*.9,e.x,e.y,e.r*4);cg.addColorStop(0,'rgba(184,255,106,.55)');cg.addColorStop(.12,'rgba(61,255,134,.28)');cg.addColorStop(.5,'rgba(20,120,60,.07)');cg.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=cg;g.fillRect(e.x-e.r*4,e.y-e.r*4,e.r*8,e.r*8);
        g.fillStyle='#010302';g.beginPath();g.arc(e.x,e.y,e.r,0,6.2832);g.fill();
        g.strokeStyle='rgba(220,255,230,.85)';g.lineWidth=1.4;g.beginPath();g.arc(e.x,e.y,e.r,-.6,1.9);g.stroke();
      }
      // storm clouds across the top, lit green from underneath
      var nc=z.mode==='narrow'?14:34,ch=z.mode==='preview'?H*.34:Math.min(H*.24,260*k);
      for(i=0;i<nc;i++){
        var cx=r()*W*1.1-W*.05,cy=r()*ch-ch*.25,cr=(60+r()*130)*(z.mode==='preview'?H/500:k)*(z.mode==='narrow'?.7:1);
        var lg=g.createRadialGradient(cx,cy+cr*.35,0,cx,cy+cr*.35,cr*1.1);lg.addColorStop(0,'rgba(61,255,134,.2)');lg.addColorStop(1,'rgba(61,255,134,0)');g.fillStyle=lg;g.fillRect(cx-cr*1.2,cy-cr*.8,cr*2.4,cr*2.4);
        var dg=g.createRadialGradient(cx,cy,0,cx,cy,cr);dg.addColorStop(0,'rgba(10,30,18,.95)');dg.addColorStop(.6,'rgba(8,24,14,.6)');dg.addColorStop(1,'rgba(8,24,14,0)');g.fillStyle=dg;g.fillRect(cx-cr,cy-cr,cr*2,cr*2);
      }
      // far jagged mountains along the ground
      g.fillStyle='#041009';g.beginPath();g.moveTo(0,H);
      var mh=z.mode==='narrow'?40:z.mode==='preview'?H*.3:Math.min(H*.3,240*k);
      for(var x=0;x<=W+20;x+=20){var edge=z.mode==='preview'?1:Math.pow(Math.abs(x-W/2)/(W/2),1.4);g.lineTo(x,z.gy-mh*(.25+.75*edge)*(.4+.6*r()))}
      g.lineTo(W,H);g.closePath();g.fill();g.strokeStyle='rgba(61,255,134,.12)';g.lineWidth=1;g.stroke();
      // the citadel, and the sorcerer's rock pillar
      var tip=drawCitadel(g,Lc,z.gy+4,citK,fade);spire.x=tip.x;spire.y=tip.y;
      var pw=figU*.62;g.globalAlpha=fade;g.fillStyle='#020604';g.beginPath();g.moveTo(Rc-pw*.75,z.gy+4);g.lineTo(Rc-pw*.55,figY+pillarH*.4);g.lineTo(Rc-pw*.5,figY+4);g.lineTo(Rc-pw*.2,figY-2);g.lineTo(Rc+pw*.3,figY+1);g.lineTo(Rc+pw*.5,figY+6);g.lineTo(Rc+pw*.62,figY+pillarH*.5);g.lineTo(Rc+pw*.8,z.gy+4);g.closePath();g.fill();
      g.strokeStyle='rgba(61,255,134,.25)';g.stroke();g.globalAlpha=1;
      // the ground, cracked open with green light
      g.fillStyle='#010302';g.beginPath();g.moveTo(0,H);for(x=0;x<=W+14;x+=14)g.lineTo(x,z.gy+2-r()*8*(z.mode==='narrow'?.5:1));g.lineTo(W,H);g.closePath();g.fill();
      g.save();g.shadowColor=DM.em;g.shadowBlur=8;g.strokeStyle=DM.em;g.lineCap='round';
      var nfis=Math.round(W/(z.mode==='narrow'?70:110));
      for(i=0;i<nfis;i++){var fx=r()*W,fy=z.gy+4+r()*Math.max(4,H-z.gy-6),pts=[[fx,fy]];for(var j=0;j<5;j++){var q=pts[pts.length-1];pts.push([q[0]+(r()-.3)*22,q[1]+(r()-.5)*7])}
        g.globalAlpha=.5+r()*.5;g.lineWidth=1+r()*1.4;line(g,pts);g.stroke()}
      g.restore();
      // a dark vignette
      var vg=g.createRadialGradient(W/2,H*.45,Math.min(W,H)*.35,W/2,H*.45,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=vg;g.fillRect(0,0,W,H);
    };
    S.step=function(dt){
      t+=dt;
      for(var i=0;i<embers.length;i++){var p=embers[i];p.y+=p.vy*dt;if(p.y<-20)spawnEmber(p,false)}
      for(i=0;i<fog.length;i++){var f=fog[i];f.x+=f.v*dt;if(f.x>W+f.r)f.x=-f.r;else if(f.x<-f.r)f.x=W+f.r}
      sparkT-=dt;if(sparkT<=0){sparkT=.07;sparks=[bolt(-25,-114,25,-114,.9,4),bolt(-2,-118,0,-150-Math.random()*30,.8,3),bolt(2,-118,(Math.random()-.5)*40,-160,.8,3)]}
      if(!o.still){
        nextBolt-=dt;
        if(nextBolt<=0){
          nextBolt=o.preview?rnd(2.2,4.5):rnd(5,11);
          var toCit=Math.random()<.5,tx=toCit?spire.x:sig.x+rnd(-1,1)*sig.r*.3,ty=toCit?spire.y:sig.y-sig.r,sx=tx+rnd(-1,1)*(z.mode==='narrow'?30:Math.max(40,(z.L[1]-z.L[0])*.5));
          var main=bolt(sx,-10,tx,ty,.55,7),br=[];
          for(var b=0;b<2;b++){var from=main[(main.length*rnd(.25,.6))|0];br.push(bolt(from[0],from[1],from[0]+rnd(-80,80)*k,from[1]+rnd(60,140)*k,.7,5))}
          bolts.push({pts:main,br:br,life:.5,age:0});flash=z.mode==='narrow'?.4:1;
        }
        for(i=bolts.length-1;i>=0;i--){bolts[i].age+=dt;if(bolts[i].age>bolts[i].life)bolts.splice(i,1)}
        flash=Math.max(0,flash-dt*5);
      }
    };
    S.fx=function(g){
      var i,p;
      // fog
      var fs=glow('#1E8C4A');g.globalAlpha=1;
      for(i=0;i<fog.length;i++){var f=fog[i];g.globalAlpha=.32*f.a*fade;g.drawImage(fs,f.x-f.r,f.y-f.r*.4,f.r*2,f.r*.8)}
      // the rune circle, turning, with a pulse
      g.globalCompositeOperation='lighter';
      var pa=(.55+.25*Math.sin(t*1.7))*fade,so=sigilSprite(sig.r,'o'),si=sigilSprite(sig.r,'i');
      g.globalAlpha=pa*.35;stamp(g,glow(DM.em),sig.x,sig.y,sig.r*2.6);
      g.globalAlpha=pa;
      g.save();g.translate(sig.x,sig.y);g.rotate(t*.12);g.drawImage(so,-so.width/2,-so.height/2);g.restore();
      g.save();g.translate(sig.x,sig.y);g.rotate(-t*.22);g.drawImage(si,-si.width/2,-si.height/2);g.restore();
      // the beam from the spire
      var bw=Math.max(3,8*citK),bh=spire.y,bg2=g.createLinearGradient(0,0,0,bh);bg2.addColorStop(0,'rgba(61,255,134,0)');bg2.addColorStop(1,'rgba(61,255,134,'+(.22+.1*Math.sin(t*3))*fade+')');
      g.globalAlpha=1;g.fillStyle=bg2;g.fillRect(spire.x-bw/2,0,bw,bh);g.globalAlpha=.8*fade;stamp(g,glow(DM.em),spire.x,spire.y,40*Math.max(.6,citK*2.2));
      // embers
      for(i=0;i<embers.length;i++){p=embers[i];var fl=.55+.45*Math.sin(t*p.f*9+p.ph);g.globalAlpha=Math.min(1,(H-p.y)/120)*fl*.9;stamp(g,glow(p.c,true),p.x+p.amp*Math.sin(t*p.f+p.ph),p.y,p.s)}
      // lightning
      for(i=0;i<bolts.length;i++){
        var bl=bolts[i],a=(1-bl.age/bl.life)*(Math.random()<.25?.35:1);
        g.globalAlpha=a*.5;g.strokeStyle=DM.em;g.lineWidth=7;line(g,bl.pts);g.stroke();
        g.globalAlpha=a;g.strokeStyle='#F2FFF6';g.lineWidth=1.8;line(g,bl.pts);g.stroke();
        g.lineWidth=1;g.strokeStyle=DM.lime;bl.br.forEach(function(q){line(g,q);g.stroke()});
        g.globalAlpha=a*.7;stamp(g,glow(DM.em),bl.pts[bl.pts.length-1][0],bl.pts[bl.pts.length-1][1],70);
      }
      g.globalCompositeOperation='source-over';g.globalAlpha=1;
      // the sorcerer
      drawSorcerer(g,Rc,figY+2,figU,o.still?0:t,fade,sparks);
      if(flash>0){g.globalAlpha=flash*.07;g.fillStyle=DM.em;g.fillRect(0,0,W,H);g.globalAlpha=1}
    };
    return S;
  }

  /* ======================================================================================================
   * DUNE SEA
   * ====================================================================================================== */
  var DN={spice:'#FF9A3C',blue:'#6FC3FF',sun:'#FFF8E6'};
  function makeDune(o){
    var z=zones(o),W=z.W,H=z.H,k=z.k,S={},L=o.light,t=0,i,narrow=z.mode==='narrow',pre=z.mode==='preview';
    var hy=pre?H*.6:narrow?H-120:H-Math.min(H*.34,300*k+60);   // the horizon
    var sand=[],motes=[],falls=[],thop=null,nextThop=pre?3:rnd(8,18),worm=null,nextWorm=pre?1.2:rnd(4,8),side=Math.random()<.5?0:1;
    // the sun or the moons
    var orb=pre?{x:W*.74,y:H*.26,r:H*.09}:narrow?{x:W-46,y:hy-6,r:18}:{x:(z.R[0]+z.R[1])/2+(z.R[1]-z.R[0])*.1,y:Math.max(90,H*.2),r:Math.min((z.R[1]-z.R[0])*.2,80*k)};
    var C=L?{sky0:'#E9D3AE',sky1:'#F4CF9C',sky2:'#F2B270',lit:['#E8BE88','#EDC690','#F3D3A3'],sh:['#C99258','#C3844A','#B5733C'],crest:'rgba(255,246,226,.75)',mesa:'rgba(170,104,58,.42)',mesa2:'rgba(150,86,46,.6)',worm:'#8C6440',wormLit:'#D9B27E',wormRing:'#5E3E22',sand:'150,96,46',mouth:'#2A1207'}
           :{sky0:'#07050D',sky1:'#1A0F18',sky2:'#4A2416',lit:['#4A2B1F','#5A3426','#6C402C'],sh:['#22120C','#28140D','#2E170F'],crest:'rgba(240,206,160,.45)',mesa:'#21100B',mesa2:'#170A07',worm:'#4E3020',wormLit:'#B48C64',wormRing:'#2A160C',sand:'236,196,140',mouth:'#0E0503'};
    // the dune layers: [base y, height, crest period, phase]
    var span=H-hy,layers=[[hy+span*.14,span*.3,W*.62,.1],[hy+span*.44,span*.34,W*.5,.53],[hy+span*.8,span*.36,W*.4,.81]];
    if(narrow)layers=[[H-80,40,W*.5,.2],[H-48,40,W*.42,.6],[H-18,36,W*.36,.9]];
    function env(x){if(pre)return 1;var e=Math.pow(Math.abs(x-W/2)/(W/2),1.3);return narrow?.35+.65*e:.3+.7*e}
    function ridgeY(l,x){
      var P=l[2],u=((x/P+l[3])%1+1)%1,c=.72,h=u<c?sstep(0,c,u):1-sstep(c,1,u);h=Math.pow(h,.8);
      return l[0]-l[1]*env(x)*(.55+.45*h)*(.85+.15*Math.sin(x*.004+l[3]*9));
    }
    var groundY=narrow?H-26:layers[2][0]-layers[2][1]*.35;

    function spawnSand(p,any){p.x=any?rnd(0,W):-rnd(10,200);p.y=rnd(hy-20,H);p.v=rnd(140,340);p.l=rnd(8,30);p.a=rnd(.15,.5);p.dy=rnd(-8,4);return p}
    var ns=pre?70:z.mode==='wide'?110:phone?36:60;if(o.still)ns=Math.round(ns*.3);
    for(i=0;i<ns;i++)sand.push(spawnSand({},true));
    var nm=pre?26:z.mode==='wide'?34:14;
    for(i=0;i<nm;i++)motes.push({x:rnd(0,W),y:rnd(hy*.5,H),vy:-rnd(4,12),vx:rnd(6,20),ph:rnd(0,6.3),f:rnd(.5,1.5),s:rnd(5,10),c:Math.random()<.78?DN.spice:DN.blue});

    S.bg=function(g){
      var r=srand(.456);
      var sk=g.createLinearGradient(0,0,0,hy);sk.addColorStop(0,C.sky0);sk.addColorStop(.7,C.sky1);sk.addColorStop(1,C.sky2);g.fillStyle=sk;g.fillRect(0,0,W,H);
      if(!L){ // stars, kept off the page's column where there are margins
        g.fillStyle='#FFF3E6';var nst=pre?140:narrow?30:180;
        for(i=0;i<nst;i++){var sx=z.mode==='wide'?(r()<.5?r()*z.L[1]:z.R[0]+r()*(W-z.R[0])):narrow?(r()<.5?r()*W*.2:W-r()*W*.2):r()*W,sy=r()*hy*.9;g.globalAlpha=.2+r()*.7;var ss=r()<.1?1.8:1.1;g.fillRect(sx,sy,ss,ss)}
        g.globalAlpha=1;
      }
      // the sun, or two moons
      var b=orb;
      if(L){
        var hz=g.createRadialGradient(b.x,b.y,b.r*.6,b.x,b.y,b.r*7);hz.addColorStop(0,'rgba(255,252,240,1)');hz.addColorStop(.16,'rgba(255,214,140,.55)');hz.addColorStop(.45,'rgba(255,180,100,.18)');hz.addColorStop(1,'rgba(255,190,120,0)');
        g.fillStyle=hz;g.fillRect(b.x-b.r*7,b.y-b.r*7,b.r*14,b.r*14);
        g.fillStyle=DN.sun;g.beginPath();g.arc(b.x,b.y,b.r,0,6.2832);g.fill();g.strokeStyle='rgba(255,170,80,.55)';g.lineWidth=2;g.beginPath();g.arc(b.x,b.y,b.r*1.35,0,6.2832);g.stroke();
      }else{
        moon(g,b.x,b.y,b.r,r);moon(g,b.x-b.r*2.1,b.y+b.r*.95,b.r*.42,r);
      }
      // heat haze or dusk glow on the horizon
      var hg=g.createLinearGradient(0,hy-span*.5,0,hy+span*.2);hg.addColorStop(0,'rgba(0,0,0,0)');hg.addColorStop(.7,L?'rgba(255,240,214,.55)':'rgba(255,120,50,.16)');hg.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=hg;g.fillRect(0,hy-span*.5,W,span*.7);
      // far mesas, flat-topped, with strata
      var mz=pre?[[W*.05,W*.42],[W*.55,W*.98]]:narrow?[[0,W*.25],[W*.75,W]]:[[z.L[0],z.L[1]],[z.R[0],z.R[1]]];
      mz.forEach(function(zz,zi){
        var n=pre?3:2;for(var m=0;m<n;m++){
          var w=(zz[1]-zz[0])*(.25+r()*.3),x0=zz[0]+r()*(zz[1]-zz[0]-w),mh=(pre?H*.12:narrow?28:70*k)*(.5+r()*.7),top=hy+span*.14-mh;
          g.fillStyle=m%2?C.mesa2:C.mesa;g.beginPath();g.moveTo(x0,hy+span*.2);g.lineTo(x0+w*.12,top+mh*.25);g.lineTo(x0+w*.18,top);g.lineTo(x0+w*.78,top);g.lineTo(x0+w*.86,top+mh*.3);g.lineTo(x0+w,hy+span*.2);g.closePath();g.fill();
          g.strokeStyle=L?'rgba(120,64,30,.25)':'rgba(255,170,110,.08)';g.lineWidth=1;g.beginPath();for(var st=1;st<4;st++){g.moveTo(x0+w*.14,top+mh*st*.22);g.lineTo(x0+w*.88,top+mh*st*.22+2)}g.stroke();
        }
      });
      // the dunes, back to front: a lit windward slope, a dark lee face, a bright crest line
      layers.forEach(function(l,li){
        g.beginPath();g.moveTo(-4,H);for(var x=-4;x<=W+4;x+=3)g.lineTo(x,ridgeY(l,x));g.lineTo(W+4,H);g.closePath();var lgr=g.createLinearGradient(0,l[0]-l[1],0,H);lgr.addColorStop(0,C.lit[li]);lgr.addColorStop(1,C.sh[li]);g.fillStyle=lgr;g.fill();
        // lee faces: from each crest down the steep side, a shadow that fades downwards
        var P=l[2],sc=hex(C.sh[li]);
        for(var n0=Math.floor(-l[3])-1;(n0+.72-l[3])*P<W+P;n0++){
          var xs=(n0+.72-l[3])*P,xe=xs+.28*P;if(xe<-4)continue;
          var ys=ridgeY(l,xs),x2=xe+P*.1;
          g.fillStyle=rgba(C.sh[li],.62);g.beginPath();g.moveTo(xs,ys);for(x=xs;x<=x2;x+=3)g.lineTo(x,ridgeY(l,x));
          g.lineTo(x2,H+2);g.lineTo(xs+P*.2,H+2);g.bezierCurveTo(xs+P*.16,ys+(H-ys)*.45,xs+P*.03,ys+(H-ys)*.12,xs,ys);g.closePath();g.fill();
          g.strokeStyle=C.crest;g.lineWidth=li===2?1.6:1.1;g.beginPath();g.moveTo(xs-P*.2,ridgeY(l,xs-P*.2));for(x=xs-P*.2;x<=xs;x+=3)g.lineTo(x,ridgeY(l,x));g.stroke();
        }
      });
      // ripples on the nearest dunes
      g.strokeStyle=L?'rgba(150,90,40,.22)':'rgba(230,190,140,.07)';g.lineWidth=1;
      var near=layers[2];for(i=0;i<(narrow?10:40);i++){var rx=r()*W,ry=ridgeY(near,rx)+10+r()*(H-ridgeY(near,rx)-10),rw=20+r()*50;g.beginPath();g.moveTo(rx,ry);g.bezierCurveTo(rx+rw*.3,ry-3,rx+rw*.6,ry+3,rx+rw,ry);g.stroke()}
      // warm vignette
      var vg=g.createRadialGradient(W/2,H*.4,Math.min(W,H)*.4,W/2,H*.4,Math.max(W,H)*.85);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,L?'rgba(140,70,20,.18)':'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(0,0,W,H);
    };
    function moon(g,x,y,r0,r){
      var gl=g.createRadialGradient(x,y,r0*.8,x,y,r0*3.2);gl.addColorStop(0,'rgba(255,232,205,.28)');gl.addColorStop(1,'rgba(255,232,205,0)');g.fillStyle=gl;g.fillRect(x-r0*3.2,y-r0*3.2,r0*6.4,r0*6.4);
      g.save();g.beginPath();g.arc(x,y,r0,0,6.2832);g.clip();
      g.fillStyle='#F1E4CC';g.fillRect(x-r0,y-r0,r0*2,r0*2);
      g.fillStyle='rgba(170,142,112,.4)';for(var c=0;c<7;c++){g.beginPath();g.arc(x+(r()-.5)*r0*1.4,y+(r()-.5)*r0*1.4,r0*(.08+r()*.16),0,6.2832);g.fill()}
      var sh=g.createRadialGradient(x+r0*.55,y-r0*.25,r0*.2,x+r0*.9,y-r0*.3,r0*1.6);sh.addColorStop(0,'rgba(7,5,13,0)');sh.addColorStop(.55,'rgba(7,5,13,.1)');sh.addColorStop(1,'rgba(7,5,13,.82)');
      g.fillStyle=sh;g.fillRect(x-r0,y-r0,r0*2,r0*2);g.restore();
    }

    // the worm: an arch from A to B; the head travels along it and the body follows, under the sand outside the arch
    function newWorm(){
      var zz,ax,bx,h,w;
      if(pre){ax=W*.4;bx=W*.95;h=H*.58;w=H*.075}
      else if(narrow){side=1-side;var s0=side?W-Math.min(W*.42,200):8;ax=s0;bx=s0+Math.min(W*.4,190);h=Math.min(H*.2,130);w=12}
      else{side=1-side;zz=side?z.R:z.L;var zw=zz[1]-zz[0];ax=zz[0]+zw*.1;bx=zz[0]+zw*.9;h=Math.min(H*.52,zw*1.25,520);w=Math.max(10,zw*.075)}
      if(Math.random()<.5){var tmp=ax;ax=bx;bx=tmp}
      var pts=[],len=0,N=90;
      for(var j=0;j<=N;j++){var u=j/N,x=ax+(bx-ax)*u,y=groundY+6-h*Math.pow(Math.sin(Math.PI*u),.8)*(1-.12*u);if(j){var q=pts[j-1];len+=Math.hypot(x-q[0],y-q[1])}pts.push([x,y,len])}
      return {pts:pts,len:len,body:len*.85,w:w,d:-1,trem:1.6,T:pre?6.5:8,age:0,ax:ax,bx:bx};
    }
    function at(wm,s){ // position and direction at distance s along the arch (outside it: under the sand)
      var p=wm.pts;if(s<=0)return [p[0][0],p[0][1]+(-s),0,1];if(s>=wm.len){var e=p[p.length-1];return [e[0],e[1]+(s-wm.len),0,1]}
      var lo=0,hi=p.length-1;while(hi-lo>1){var m=(lo+hi)>>1;if(p[m][2]<s)lo=m;else hi=m}
      var a=p[lo],b=p[hi],f=(s-a[2])/((b[2]-a[2])||1),dx=b[0]-a[0],dy=b[1]-a[1],dl=Math.hypot(dx,dy)||1;
      return [a[0]+dx*f,a[1]+dy*f,dx/dl,dy/dl];
    }
    function burst(x,y,n,up){for(var j=0;j<n;j++)falls.push({x:x+rnd(-1,1)*12,y:y,vx:rnd(-60,60),vy:-rnd(40,up?220:120),life:rnd(.8,1.6),age:0,s:rnd(1.2,3)})}

    S.step=function(dt){
      t+=dt;var i,p;
      for(i=0;i<sand.length;i++){p=sand[i];p.x+=p.v*dt;p.y+=p.dy*dt;if(p.x>W+40)spawnSand(p,false)}
      for(i=0;i<motes.length;i++){p=motes[i];p.y+=p.vy*dt;p.x+=p.vx*dt;if(p.y<hy*.4||p.x>W+10){p.y=rnd(hy,H);p.x=rnd(-10,W*.8)}}
      if(o.still)return;
      for(i=falls.length-1;i>=0;i--){p=falls[i];p.age+=dt;p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.age>p.life||p.y>H+5)falls.splice(i,1)}
      // the ornithopter
      nextThop-=dt;
      if(!thop&&nextThop<=0&&!narrow){var dir=Math.random()<.5?1:-1,zz=pre?[0,W]:(Math.random()<.5?z.L:z.R);thop={x:dir>0?zz[0]-30:zz[1]+30,x0:zz[0]-40,x1:zz[1]+40,y:(pre?H*.18:Math.max(60,hy*.35))+rnd(-20,20),v:dir*(pre?70:45)*(pre?1:k+.3)}}
      if(thop){thop.x+=thop.v*dt;if(thop.x<thop.x0||thop.x>thop.x1){thop=null;nextThop=pre?rnd(4,7):rnd(25,45)}}
      // the worm
      if(!worm){nextWorm-=dt;if(nextWorm<=0)worm=newWorm()}
      else{
        var wm=worm;wm.age+=dt;
        if(wm.age<wm.trem){if(Math.random()<dt*14)burst(wm.ax+(wm.bx-wm.ax)*rnd(-.15,.05),groundY+4,2,false)}
        else{
          var u=(wm.age-wm.trem)/wm.T,e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;   // ease in and out
          var prev=wm.d;wm.d=e*(wm.len+wm.body);
          if(prev<0&&wm.d>=0)burst(wm.pts[0][0],groundY,26,true);
          if(prev<wm.len&&wm.d>=wm.len)burst(wm.pts[wm.pts.length-1][0],groundY,22,true);
          if(wm.d>wm.len&&wm.d-wm.body<wm.len&&Math.random()<dt*20)burst(wm.pts[wm.pts.length-1][0],groundY,2,false);
          if(wm.d<wm.body&&Math.random()<dt*20)burst(wm.pts[0][0],groundY,2,false);
          // sand sliding off the body
          if(Math.random()<dt*24){var s=rnd(Math.max(0,wm.d-wm.body),Math.min(wm.len,wm.d)),q=at(wm,s);if(q[1]<groundY-4)falls.push({x:q[0],y:q[1]-wm.w*.4,vx:rnd(-20,20),vy:rnd(-10,10),life:1.4,age:0,s:rnd(1,2.4)})}
          if(u>=1){worm=null;nextWorm=pre?rnd(2,3.5):rnd(15,25)}
        }
      }
    };
    function drawWorm(g,wm){
      var a0=Math.max(0,wm.d-wm.body),a1=Math.min(wm.len,wm.d);if(a1<=a0)return;
      var st=Math.max(2,wm.w*.25),L1=[],R1=[],seg=[],s,q,r;
      for(s=a0;s<=a1+.01;s+=st){
        q=at(wm,Math.min(s,a1));var tail=(s-(wm.d-wm.body))/wm.body;var hd=(wm.d-s)/wm.w;r=wm.w*(.55+.45*sstep(0,.35,tail))*(1+.35*Math.max(0,1-hd/2.5)*(wm.d<wm.len?1:0));
        L1.push([q[0]-q[3]*r,q[1]+q[2]*r]);R1.push([q[0]+q[3]*r,q[1]-q[2]*r]);seg.push([q[0],q[1],q[2],q[3],r,s]);
      }
      g.save();g.beginPath();g.rect(0,0,W,groundY+2);g.clip();
      // body
      g.beginPath();g.moveTo(L1[0][0],L1[0][1]);for(var i=1;i<L1.length;i++)g.lineTo(L1[i][0],L1[i][1]);for(i=R1.length-1;i>=0;i--)g.lineTo(R1[i][0],R1[i][1]);g.closePath();
      g.fillStyle=C.worm;g.fill();
      // the lit back: the side facing up
      g.strokeStyle=C.wormLit;g.lineWidth=Math.max(1.5,wm.w*.12);g.beginPath();
      var up=L1[0][1]<R1[0][1]?L1:R1;for(i=0;i<seg.length;i++){var sg=seg[i],nx=-sg[3],ny=sg[2];if(ny>0){nx=-nx;ny=-ny}var px=sg[0]+nx*sg[4]*.78,py=sg[1]+ny*sg[4]*.78;if(!i)g.moveTo(px,py);else g.lineTo(px,py)}g.stroke();
      // rings
      g.strokeStyle=C.wormRing;g.lineWidth=Math.max(1,wm.w*.07);
      for(i=0;i<seg.length;i++){sg=seg[i];if(Math.floor(sg[5]/(wm.w*.55))===Math.floor((sg[5]-st)/(wm.w*.55)))continue;
        g.beginPath();g.moveTo(sg[0]-sg[3]*sg[4],sg[1]+sg[2]*sg[4]);g.quadraticCurveTo(sg[0]+sg[2]*sg[4]*.35,sg[1]+sg[3]*sg[4]*.35,sg[0]+sg[3]*sg[4],sg[1]-sg[2]*sg[4]);g.stroke()}
      // the head: jaws that open as it rises and close as it dives
      if(wm.d>0&&wm.d<wm.len){
        q=at(wm,wm.d);var f=wm.d/wm.len,open=sstep(.12,.4,f)*(1-sstep(.62,.85,f)),tx=q[2],ty=q[3],nx2=-ty,ny2=tx,rx=wm.w*1.4,ry=wm.w*.62,cx=q[0]+tx*wm.w*.1,cy=q[1]+ty*wm.w*.1;
        function P(th,sc,fw){return [cx+nx2*Math.cos(th)*rx*sc+tx*(Math.sin(th)*ry*sc+fw),cy+ny2*Math.cos(th)*rx*sc+ty*(Math.sin(th)*ry*sc+fw)]}
        // petals
        g.fillStyle=C.worm;g.strokeStyle=C.wormRing;g.lineWidth=1;
        for(i=0;i<3;i++){var th=i/3*6.2832+.5,a=P(th-.9,1,0),b=P(th+.9,1,0),tip=P(th,1+1.1*open,wm.w*1.5*open);
          g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(tip[0],tip[1],b[0],b[1]);g.closePath();g.fill();g.stroke()}
        // the rim and the throat
        g.beginPath();for(i=0;i<=24;i++){var pp=P(i/24*6.2832,1,0);if(!i)g.moveTo(pp[0],pp[1]);else g.lineTo(pp[0],pp[1])}g.closePath();g.fillStyle=open<.15?C.worm:C.wormRing;g.fill();g.strokeStyle=C.wormRing;g.lineWidth=Math.max(1,wm.w*.08);g.stroke();
        if(open>.05){
          g.beginPath();for(i=0;i<=24;i++){pp=P(i/24*6.2832,.82*open+.1,0);if(!i)g.moveTo(pp[0],pp[1]);else g.lineTo(pp[0],pp[1])}g.closePath();g.fillStyle=C.mouth;g.fill();
          // rings of teeth pointing inwards
          g.fillStyle=L?'#F6E9D2':'#E8D6BA';
          for(var rr=0;rr<2;rr++){var sc=(.82-rr*.22)*open+.1,n=18-rr*4;for(i=0;i<n;i++){var th2=i/n*6.2832+rr*.2,b1=P(th2-.12,sc,0),b2=P(th2+.12,sc,0),tp=P(th2,sc*.72,0);g.beginPath();g.moveTo(b1[0],b1[1]);g.lineTo(tp[0],tp[1]);g.lineTo(b2[0],b2[1]);g.closePath();g.fill()}}
          if(!L){g.globalCompositeOperation='lighter';g.globalAlpha=.25*open;stamp(g,glow(DN.spice),cx,cy,wm.w*2);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
        }
      }
      g.restore();
      // mounds where it goes in and out of the sand
      g.fillStyle=C.lit[2];
      [[wm.pts[0][0],a0<=0.01],[wm.pts[wm.pts.length-1][0],a1>=wm.len-.01]].forEach(function(m){if(!m[1])return;g.beginPath();g.ellipse(m[0],groundY+2,wm.w*2.2,wm.w*.55,0,Math.PI,0);g.fill();g.strokeStyle=C.crest;g.lineWidth=1;g.stroke()});
    }
    function drawThopter(g,th){
      var s=pre?1.3:narrow?.6:Math.max(.7,k),d=th.v>0?1:-1;g.save();g.translate(th.x,th.y+Math.sin(t*2)*3);g.scale(s*d,s);
      g.fillStyle=L?'#4A2E1A':'#0C0706';g.beginPath();g.ellipse(0,0,14,4.4,0,0,6.2832);g.fill();g.fillRect(-26,-1.2,14,2.4);g.beginPath();g.moveTo(-26,0);g.lineTo(-30,-5);g.lineTo(-28,0);g.fill();
      g.fillStyle=L?'rgba(255,248,230,.75)':'rgba(255,200,140,.5)';g.beginPath();g.ellipse(8,-1,4,2.2,0,0,6.2832);g.fill();
      var fl=Math.sin(t*60);g.fillStyle=L?'rgba(74,46,26,.35)':'rgba(200,170,140,.22)';
      [[-4,-1],[4,1]].forEach(function(w){g.save();g.translate(w[0],-3);g.rotate(-.25+fl*.35*w[1]);g.beginPath();g.ellipse(0,-14,2.6,14,0,0,6.2832);g.fill();g.restore();g.save();g.translate(w[0],-3);g.rotate(.25-fl*.35*w[1]);g.beginPath();g.ellipse(0,-14,2.6,14,0,0,6.2832);g.fill();g.restore()});
      if(!L&&t%1.2<.1){g.fillStyle='#FF6A3C';g.fillRect(-1,3,2,2)}
      g.restore();
    }
    S.fx=function(g){
      var i,p;
      // tremor in the sand before the worm comes up
      if(worm&&worm.age<worm.trem+.4){var tr=Math.min(1,worm.age/worm.trem);g.strokeStyle=C.crest;g.lineWidth=1.4;
        for(i=0;i<3;i++){var rx=worm.ax+(worm.bx-worm.ax)*(-.2+tr*.2),rw=(20+i*16)*(narrow?.5:1)*(.6+.4*Math.sin(t*20+i));g.globalAlpha=.6-i*.15;g.beginPath();g.ellipse(rx,groundY+2,rw,rw*.18,0,Math.PI,0);g.stroke()}g.globalAlpha=1}
      if(worm&&worm.d>0)drawWorm(g,worm);
      // falling and sprayed sand
      g.fillStyle='rgb('+C.sand+')';
      for(i=0;i<falls.length;i++){p=falls[i];g.globalAlpha=Math.max(0,1-p.age/p.life)*.85;g.fillRect(p.x,p.y,p.s,p.s)}
      // streaming sand
      for(i=0;i<sand.length;i++){p=sand[i];g.globalAlpha=p.a;g.fillRect(p.x,p.y,p.l,1.1)}
      // spice in the air
      g.globalCompositeOperation='lighter';
      for(i=0;i<motes.length;i++){p=motes[i];g.globalAlpha=(L?.5:.8)*(.3+.7*Math.pow(Math.max(0,Math.sin(t*p.f*2+p.ph)),2));stamp(g,glow(p.c,true),p.x,p.y,p.s)}
      g.globalCompositeOperation='source-over';g.globalAlpha=1;
      if(thop)drawThopter(g,thop);
    };
    return S;
  }

  /* ---------- the palettes ---------- */
  var PAL={
    doom:'--ground:#030705;--bg:#030705;--night:#030705;--panel:#09110C;--panel-2:#0E1912;--line:#1B3424;--ink:#E6F5EA;--ink-2:#9DB8A6;--ink-3:#62806C;--accent:#3DFF86;--accent-ink:#02110A;--up:#3DFF86;--tape:#09110C;'+
      '--br-a:#0E7A3A;--br-a-ink:#F0FFF5;--br-a-t:#3DFF86;--br-b:#9BFF3D;--br-b-ink:#071206;--br-b-t:#B8FF6A;--lk-btn:#3DFF86;--lk-btn-h:#6BFFA4;--lk-btn-ink:#02110A',
    duneDay:'--ground:#ECD5AC;--bg:#ECD5AC;--night:#ECD5AC;--panel:#FBF1DE;--panel-2:#F3E1BF;--line:#DCBC8B;--ink:#2B1909;--ink-2:#6A4A2A;--ink-3:#93724F;--accent:#7A4522;--accent-ink:#FFF4E2;--tape:#2B1909;'+
      '--br-a:#6B3E1F;--br-a-ink:#FFF4E2;--br-a-t:#6B3E1F;--br-b:#B07440;--br-b-ink:#1E0F04;--br-b-t:#8A4E1C;--lk-btn:#6B3E1F;--lk-btn-h:#7E4A26;--lk-btn-ink:#FFF4E2',
    duneNight:'--ground:#120A07;--bg:#120A07;--night:#120A07;--panel:#1C110B;--panel-2:#27180F;--line:#452B1A;--ink:#F5E6CF;--ink-2:#C9AE8E;--ink-3:#8C7055;--accent:#D99A5B;--accent-ink:#1A0D04;--tape:#1C110B;'+
      '--br-a:#8A5530;--br-a-ink:#FFF4E2;--br-a-t:#E0A46A;--br-b:#C98A4E;--br-b-ink:#1A0D04;--br-b-t:#E8B47C;--lk-btn:#8A5530;--lk-btn-h:#9C6239;--lk-btn-ink:#FFF4E2'
  };
  // the page's main buttons (Play, Tell us, the phone page's party buttons) take the look's button colour
  var BTN='html[data-look] .btn.primary,html[data-look] .br-games .gc .btn.primary,html[data-look] .gs-ask-btn{background:var(--lk-btn);border-color:var(--lk-btn);color:var(--lk-btn-ink)}'+
    'html[data-look] .btn.primary:hover,html[data-look] .br-games .gc .btn.primary:hover,html[data-look] .gs-ask-btn:hover{background:var(--lk-btn-h);border-color:var(--lk-btn-h);color:var(--lk-btn-ink);filter:none}'+
    'html[data-look="doom"] .br-games .gc .btn.primary,html[data-look="doom"] .gs-ask-btn{box-shadow:0 0 18px -6px rgba(61,255,134,.75)}';
  var EXTRA={
    doom:'html[data-look="doom"] h1,html[data-look="doom"] h2{text-shadow:0 0 18px rgba(61,255,134,.32)}html[data-look="doom"] ::selection{background:rgba(61,255,134,.3)}'+
      'html[data-look="doom"] .gc,html[data-look="doom"] .tile{box-shadow:0 0 0 1px rgba(61,255,134,.06),0 14px 40px -22px rgba(61,255,134,.45)}',
    dune:'html[data-look="dune"] ::selection{background:rgba(242,154,62,.32)}html[data-look="dune"] .gc,html[data-look="dune"] .tile{box-shadow:0 14px 34px -22px rgba(120,50,10,.5)}'
  };

  /* ---------- the countdown beside the page's title ---------- */
  // RELEASE: when both films come out, Thursday 17 December 2026 at 12:00 AM Eastern (05:00 UTC). Change it here.
  // Before then the look's countdown sits at the end of the page's <h1> (The Back Room, ASCoding games, Daily Puzzles);
  // for three days after it says Out now, then it goes away.
  var RELEASE=Date.UTC(2026,11,17,5,0,0),OUT_FOR=3*864e5,cd=null;
  var CD_CSS='@keyframes lkSweep{0%{transform:translateX(-120%) skewX(-20deg)}55%,100%{transform:translateX(320%) skewX(-20deg)}}'+
    '@keyframes lkPulse{0%,100%{opacity:.55}50%{opacity:1}}@keyframes lkSpin{to{transform:rotate(360deg)}}@keyframes lkBlink{0%,49%{opacity:1}50%,100%{opacity:.25}}'+
    '@keyframes lkTick{0%{transform:translateY(-5px) scale(1.08);filter:brightness(1.8)}100%{transform:none;filter:none}}'+
    '.lk-cd{display:inline-flex;align-items:center;gap:12px;margin:0 0 0 26px;padding:10px 14px 10px 12px;border-radius:18px;vertical-align:middle;position:relative;top:-.14em;isolation:isolate;overflow:hidden;letter-spacing:normal;white-space:nowrap;-webkit-text-fill-color:currentColor;text-shadow:none;font-weight:400}'+
    '.lk-cd::before{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:32%;z-index:-1;pointer-events:none;animation:lkSweep 4.5s ease-in-out infinite}'+
    '.lk-cd svg{flex:none;width:34px;height:34px;animation:lkSpin 16s linear infinite}'+
    '.lk-cd b{font:600 10px/1.25 "IBM Plex Mono",ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;text-align:left}'+
    '.lk-cd b strong{display:block;font-size:13px;letter-spacing:.14em}'+
    '.lk-cd-t{display:inline-flex;align-items:center;gap:5px}'+
    '.lk-cd i{font-style:normal;display:inline-flex;flex-direction:column;align-items:center;min-width:50px;padding:7px 6px 5px;border-radius:11px}'+
    '.lk-cd i em{font-style:normal;font-size:27px;line-height:1;font-variant-numeric:tabular-nums}.lk-cd i.tk em{animation:lkTick .45s ease-out}'+
    '.lk-cd i small{font:600 8.5px/1 "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;opacity:.75;margin-top:5px}'+
    '.lk-cd u{text-decoration:none;font:700 20px/1 "IBM Plex Mono",monospace;animation:lkBlink 1s steps(1) infinite}'+
    /* Doomsday: an iron plate with emerald light, rune tiles and a turning seal */
    'html[data-look="doom"] .lk-cd{background:linear-gradient(180deg,#0C1D12,#030805);border:1px solid #2C8A4F;color:#3DFF86;box-shadow:0 0 0 1px rgba(61,255,134,.12),0 0 44px -6px rgba(61,255,134,.6),inset 0 0 26px rgba(61,255,134,.1)}'+
    'html[data-look="doom"] .lk-cd::before{background:linear-gradient(90deg,transparent,rgba(61,255,134,.28),transparent)}'+
    'html[data-look="doom"] .lk-cd svg{filter:drop-shadow(0 0 6px rgba(61,255,134,.9))}'+
    'html[data-look="doom"] .lk-cd b strong{font-family:"Cinzel",Georgia,serif;font-weight:900;color:#E6FFF0;text-shadow:0 0 10px rgba(61,255,134,.9)}'+
    'html[data-look="doom"] .lk-cd i{background:linear-gradient(180deg,#071209,#010302);border:1px solid #1F6B3B;box-shadow:inset 0 0 14px rgba(61,255,134,.14),0 0 12px -4px rgba(61,255,134,.6)}'+
    'html[data-look="doom"] .lk-cd i em{font-family:"Cinzel",Georgia,serif;font-weight:900;color:#E6FFF0;text-shadow:0 0 8px rgba(61,255,134,1),0 0 22px rgba(61,255,134,.6)}'+
    'html[data-look="doom"] .lk-cd u{color:#3DFF86;text-shadow:0 0 8px #3DFF86}'+
    /* Dune Sea: a sandstone plate, carved tiles, a slow ring of teeth */
    'html[data-look="dune"] .lk-cd{background:linear-gradient(180deg,#F7E6C6,#E0BB86);border:1px solid #B07440;color:#6B3E1F;box-shadow:0 14px 34px -18px rgba(90,40,10,.8),inset 0 1px 0 rgba(255,255,255,.6),inset 0 -10px 22px rgba(140,80,30,.18)}'+
    'html[data-look="dune"][data-theme="dark"] .lk-cd,html.lk-night .lk-cd{background:linear-gradient(180deg,#2C1B10,#140B06);border-color:#8A5530;color:#E0A46A;box-shadow:0 0 40px -12px rgba(224,164,106,.55),inset 0 1px 0 rgba(255,220,170,.12)}'+
    'html[data-look="dune"] .lk-cd::before{background:linear-gradient(90deg,transparent,rgba(255,236,200,.55),transparent)}'+
    'html.lk-night .lk-cd::before{background:linear-gradient(90deg,transparent,rgba(242,169,75,.22),transparent)}'+
    'html[data-look="dune"] .lk-cd b strong{font-family:"Inter Tight",system-ui,sans-serif;font-weight:600;letter-spacing:.42em;color:var(--ink)}'+
    'html[data-look="dune"] .lk-cd i{background:rgba(255,248,234,.55);border:1px solid #C9965E;box-shadow:inset 0 2px 6px rgba(120,60,20,.22)}'+
    'html.lk-night .lk-cd i{background:#0E0704;border-color:#5A3720;box-shadow:inset 0 2px 8px rgba(0,0,0,.6),0 0 10px -4px rgba(224,164,106,.5)}'+
    'html[data-look="dune"] .lk-cd i em{font-family:"Inter Tight",system-ui,sans-serif;font-weight:600;letter-spacing:.04em;color:var(--ink)}'+
    'html.lk-night .lk-cd i em{color:#FCEBD2;text-shadow:0 0 12px rgba(242,169,75,.55)}'+
    'html[data-look="dune"] .lk-cd u{color:#B07440}'+
    '@media (max-width:760px){.lk-cd{display:flex;width:max-content;max-width:100%;margin:12px 0 4px;top:0;gap:9px;padding:8px 10px}.lk-cd svg{width:26px;height:26px}.lk-cd b{display:none}.lk-cd i{min-width:42px;padding:6px 4px 4px}.lk-cd i em{font-size:21px}.lk-cd u{font-size:16px}}'+
    '@media (prefers-reduced-motion:reduce){.lk-cd::before,.lk-cd svg,.lk-cd u,.lk-cd i.tk em{animation:none}}';
  // the little turning emblem at the start of the countdown: a rune seal (Doomsday) or a ring of teeth (Dune Sea)
  function cdIcon(doom){
    var i,d='',c=doom?'#3DFF86':'currentColor';
    if(doom){
      d+='<circle cx="20" cy="20" r="18" fill="none" stroke="'+c+'" stroke-width="1.6"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="'+c+'" stroke-width="1"/>';
      var pts=[];for(i=0;i<=7;i++){var a=-Math.PI/2+i*3*2*Math.PI/7;pts.push((20+Math.cos(a)*14.5).toFixed(2)+','+(20+Math.sin(a)*14.5).toFixed(2))}
      d+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+c+'" stroke-width="1.3" stroke-linejoin="round"/><circle cx="20" cy="20" r="3" fill="'+c+'"/>';
      for(i=0;i<12;i++){var b=i/12*2*Math.PI;d+='<line x1="'+(20+Math.cos(b)*16).toFixed(2)+'" y1="'+(20+Math.sin(b)*16).toFixed(2)+'" x2="'+(20+Math.cos(b)*18).toFixed(2)+'" y2="'+(20+Math.sin(b)*18).toFixed(2)+'" stroke="'+c+'" stroke-width="1.4"/>'}
    }else{
      d+='<circle cx="20" cy="20" r="18" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="20" cy="20" r="7" fill="currentColor" opacity=".25"/>';
      for(i=0;i<14;i++){var e=i/14*2*Math.PI,f=.2;d+='<path d="M'+(20+Math.cos(e-f)*16.5).toFixed(2)+','+(20+Math.sin(e-f)*16.5).toFixed(2)+'L'+(20+Math.cos(e)*8.5).toFixed(2)+','+(20+Math.sin(e)*8.5).toFixed(2)+'L'+(20+Math.cos(e+f)*16.5).toFixed(2)+','+(20+Math.sin(e+f)*16.5).toFixed(2)+'Z" fill="currentColor"/>'}
    }
    return '<svg viewBox="0 0 40 40" aria-hidden="true">'+d+'</svg>';
  }
  function titleEl(){
    var hs=[].slice.call(document.querySelectorAll('h1')).filter(function(h){return h.offsetParent&&!h.closest('.lk-veil')&&!h.classList.contains('hero-title')});
    return hs.filter(function(h){return /Back Room/.test(h.textContent)})[0]||hs[0]||null;
  }
  function pad(n){return (n<10?'0':'')+n}
  function tickCountdown(){
    var left=RELEASE-Date.now();
    if(!look||left<-OUT_FOR){if(cd){cd.remove();cd=null}return}
    var h1=titleEl();if(!h1)return;
    if(!cd||!cd.isConnected||cd.parentNode!==h1){
      if(cd)cd.remove();cd=document.createElement('span');cd.className='lk-cd';cd.setAttribute('role','timer');h1.appendChild(cd);cd._k='';
    }
    var who=look==='doom'?'Doomsday':'Dune',out=left<=0,key=look+(out?'out':'');
    root.classList.toggle('lk-night',look==='dune'&&!light);
    if(cd._k!==key){cd._k=key;
      cd.innerHTML=cdIcon(look==='doom')+'<b><strong></strong>'+(out?'':'<span>arrives in</span>')+'</b><span class="lk-cd-t">'+
        (out?'<i><em>Out now</em></i>':'<i><em></em><small>days</small></i><u>:</u><i><em></em><small>hrs</small></i><u>:</u><i><em></em><small>min</small></i><u>:</u><i class="s"><em></em><small>sec</small></i>')+'</span>';
      cd.querySelector('strong').textContent=who;
    }
    if(out)return;
    var t=Math.floor(left/1000),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),sec=t%60;
    var e=cd.querySelectorAll('em'),v=[pad(d),pad(h),pad(m),pad(sec)];
    for(var i=0;i<4;i++)if(e[i].textContent!==v[i]){e[i].textContent=v[i];var ti=e[i].parentNode;ti.classList.remove('tk');void ti.offsetWidth;ti.classList.add('tk')}
    cd.setAttribute('aria-label',who+' arrives in '+d+' days '+h+' hours '+m+' minutes');
  }

  /* ---------- a birthday shoutout ---------- */
  // A small note at the top of the page for one day, Eastern time: each entry in BDAYS shows from its from until its
  // to, then goes away by itself (a page left open swaps or removes it at midnight). It takes the look's style when
  // one is on. To add one: a line from that day's midnight Eastern (05:00 UTC in winter) to the next midnight, and
  // the same text in the Spanish list near the top of this file. icon (optional) replaces the cake, for shoutouts
  // that aren't birthdays.
  var BDAYS=[
    {from:Date.UTC(2026,11,15,5,0,0),to:Date.UTC(2026,11,16,5,0,0),text:'Happy birthday, Grey Zittman!'},
    {from:Date.UTC(2026,11,18,5,0,0),to:Date.UTC(2026,11,19,5,0,0),text:'Congrats, Willem Appleton, on Chapman University!',icon:'🎓'},
    {from:Date.UTC(2026,11,19,5,0,0),to:Date.UTC(2026,11,20,5,0,0),text:'Happy birthday, Khoren Andrews!'}
  ],bday=null;
  var BDAY_CSS='@keyframes lkBob{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-3px) rotate(6deg)}}'+
    '.lk-bday{display:flex;align-items:center;gap:10px;width:max-content;max-width:100%;margin:14px auto 16px;padding:10px 22px 10px 16px;border-radius:999px;font:600 clamp(14px,4vw,18px)/1.2 var(--body,system-ui,sans-serif);background:var(--panel);border:1px solid var(--line);color:var(--ink)}'+
    '.lk-bday .lk-cake{display:inline-block;font-size:clamp(18px,5vw,24px);animation:lkBob 2.4s ease-in-out infinite}'+
    'html[data-look="doom"] .lk-bday{background:linear-gradient(180deg,#0C1D12,#030805);border-color:#2C8A4F;color:#C8FFDC;box-shadow:0 0 22px -6px rgba(61,255,134,.6)}'+
    'html[data-look="doom"] .lk-bday b{font-family:"Cinzel",Georgia,serif;font-weight:900;letter-spacing:.04em;color:#E6FFF0;text-shadow:0 0 10px rgba(61,255,134,.85)}'+
    'html[data-look="dune"] .lk-bday{background:linear-gradient(180deg,#F7E6C6,#E0BB86);border-color:#B07440;color:#4A2A12;box-shadow:0 10px 22px -16px rgba(90,40,10,.8)}'+
    'html.lk-night .lk-bday{background:linear-gradient(180deg,#2C1B10,#140B06);border-color:#8A5530;color:#F5E6CF;box-shadow:0 0 22px -8px rgba(224,164,106,.55)}'+
    'html[data-look="dune"] .lk-bday b{letter-spacing:.06em}'+
    '@media (max-width:480px){.lk-bday{gap:8px;padding:9px 14px 9px 12px}html[data-look="doom"] .lk-bday b{letter-spacing:0;font-size:15px}html[data-look="dune"] .lk-bday b{letter-spacing:.02em}}'+
    '@media (prefers-reduced-motion:reduce){.lk-bday .lk-cake{animation:none}}';
  function tickBirthday(){
    var now=Date.now(),cur=null;
    for(var i=0;i<BDAYS.length;i++)if(now>=BDAYS[i].from&&now<BDAYS[i].to){cur=BDAYS[i];break}
    if(bday&&(!cur||bday.getAttribute('data-for')!==cur.text)){bday.remove();bday=null}
    if(!cur)return;
    var BDAY_TEXT=cur.text;
    if(!document.getElementById('lk-bday-css')){var st=document.createElement('style');st.id='lk-bday-css';st.textContent=BDAY_CSS;document.head.appendChild(st)}
    if(!bday){
      bday=document.createElement('div');bday.className='lk-bday';bday.setAttribute('role','note');bday.setAttribute('data-for',BDAY_TEXT);
      bday.innerHTML='<span class="lk-cake" aria-hidden="true">'+(cur.icon||'🎂')+'</span><b></b><span class="lk-cake" aria-hidden="true">🎉</span>';
      bday.querySelector('b').textContent=BDAY_TEXT;
    }
    // just under the suggestion box (feedback.js's #fbk, which can arrive later), else at the top of the page
    var fb=document.getElementById('fbk');
    if(fb&&fb.parentNode){if(fb.nextSibling!==bday)fb.parentNode.insertBefore(bday,fb.nextSibling)}
    else if(!bday.isConnected){var host=document.querySelector('.wrap')||document.body;host.insertBefore(bday,host.firstChild)}
  }

  /* ---------- the cards: a green glow (Doomsday), sand in their corners (Dune Sea) ---------- */
  // A card is any box drawn in the page's panel colour with rounded corners and some size (game cards, Online and
  // Party, Your school, the leaderboard, the phone page's tiles, the Daily Puzzles cards). They get data-lk-card,
  // and are looked for again every few seconds, since the pages build parts of themselves later.
  var cards=[],panelRGB='',scanT=0;
  function scanCards(){
    if(!look){cards.forEach(function(c){c.removeAttribute('data-lk-card')});cards=[];return}
    var t=document.createElement('div');t.style.background='var(--panel)';document.body.appendChild(t);panelRGB=getComputedStyle(t).backgroundColor;t.remove();
    var found=[];
    document.querySelectorAll('div,section,article,aside,nav,a,button,li,form,details').forEach(function(e){
      if(e.closest('.lk-veil,.lk-cd'))return;
      var cs=getComputedStyle(e);if(cs.backgroundColor!==panelRGB||parseFloat(cs.borderTopLeftRadius)<8)return;
      var r=e.getBoundingClientRect();if(r.width<110||r.height<46)return;
      found.push(e);
    });
    // only the outermost of nested cards
    found=found.filter(function(e){for(var p=e.parentElement;p;p=p.parentElement)if(found.indexOf(p)>=0)return false;return true});
    cards.forEach(function(c){if(found.indexOf(c)<0){c.removeAttribute('data-lk-card');c.removeAttribute('data-lk-rel');c.style.removeProperty('--lk-c')}});
    found.forEach(function(c){c.setAttribute('data-lk-card','');var rc=c.getBoundingClientRect();c.style.setProperty('--lk-c',Math.round(Math.max(80,Math.min(340,rc.width*.6,rc.height*1.2)))+'px');if(look==='dune'&&!c.hasAttribute('data-lk-rel')&&getComputedStyle(c).position==='static')c.setAttribute('data-lk-rel','')});cards=found;
  }
  var CARD_CSS='html[data-look="doom"] [data-lk-card]{box-shadow:0 0 0 1px rgba(61,255,134,.28),0 0 22px -2px rgba(61,255,134,.32),0 0 60px -18px rgba(61,255,134,.5)!important;transition:box-shadow .3s}'+
    '@media (hover:hover){html[data-look="doom"] [data-lk-card]:hover{box-shadow:0 0 0 1px rgba(61,255,134,.6),0 0 28px 0 rgba(61,255,134,.45),0 0 80px -14px rgba(61,255,134,.65)!important}}'+
    'html[data-look="dune"] [data-lk-card]{box-shadow:0 0 0 1px rgba(176,116,64,.3),0 16px 30px -22px rgba(90,40,10,.75)!important}';
  // Dust on the cards, like sand on a window (Dune Sea): an ::after over each card with a tile of fine specks all
  // over, a band of thicker specks settled along the bottom edge and a faint sandy tint there. The tiles are drawn
  // once into small images. The card gets position:relative (data-lk-rel) if it had none, so the layer covers it.
  function dustTile(w,h,n,bottom,night){
    var k=2,c=document.createElement('canvas');c.width=w*k;c.height=h*k;var g=c.getContext('2d');g.scale(k,k);
    var dark=night?[[120,84,52]]:[[128,82,40],[150,100,52]],pale=night?[[236,206,160],[214,176,128]]:[[246,226,190],[226,190,140]];
    for(var i=0;i<n;i++){
      var r=Math.random(),y=bottom?h*(1-Math.pow(Math.random(),2.4)):Math.random()*h,x=Math.random()*w;
      var col=(night?r<.75:r<.55)?pale[(Math.random()*pale.length)|0]:dark[(Math.random()*dark.length)|0];
      var sz=(bottom?.5+1.6*(y/h):.4+Math.random()*1.1)*(Math.random()<.06?1.8:1),a=(night?.16:.22)+Math.random()*(bottom?.45:.3);
      g.fillStyle='rgba('+col.join(',')+','+a.toFixed(2)+')';g.beginPath();g.arc(x,y,sz/2,0,6.2832);g.fill();
      if(Math.random()<.12){g.beginPath();g.arc(x+1+Math.random()*2,y+Math.random()*2-1,sz*.35,0,6.2832);g.fill()}
    }
    return c.toDataURL('image/png');
  }
  // A corner of sand, drawn for the top-right corner (flip: turned round for the bottom-left): thousands of grains,
  // packed tightest and most opaque right in the corner and thinning out across the card, over a faint sandy wash.
  function dustCorner(night,flip){
    var N=400,c=document.createElement('canvas');c.width=c.height=N;var g=c.getContext('2d');
    if(flip){g.translate(N,N);g.rotate(Math.PI)}
    var hi=night?[214,178,134]:[238,206,156],mid=night?[170,128,88]:[206,160,102],lo=night?[112,78,50]:[160,110,58],D=N*1.05;
    var wash=g.createRadialGradient(N,0,0,N,0,N*.75);
    wash.addColorStop(0,'rgba('+mid.join(',')+','+(night?.55:.62)+')');wash.addColorStop(.45,'rgba('+mid.join(',')+','+(night?.2:.22)+')');wash.addColorStop(1,'rgba('+mid.join(',')+',0)');
    g.fillStyle=wash;g.fillRect(0,0,N,N);
    for(var i=0;i<20000;i++){
      var t=Math.PI/2+Math.random()*Math.PI/2,d=D*Math.pow(Math.random(),1.9),x=N+Math.cos(t)*d,y=Math.sin(t)*d;
      var f=Math.max(0,1-d/D),col=Math.random()<(night?.55:.4)?hi:Math.random()<.6?mid:lo;
      var a=Math.min(1,.12+.9*Math.pow(f,1.6))*(.55+Math.random()*.45),sz=(.7+Math.random()*1.7)*(.7+.6*f);
      g.fillStyle='rgba('+col.join(',')+','+a.toFixed(2)+')';
      if(sz<1.4)g.fillRect(x,y,sz,sz);else{g.beginPath();g.arc(x,y,sz/2,0,6.2832);g.fill()}
    }
    return c.toDataURL('image/png');
  }
  function dustCSS(night){
    var a=dustTile(200,200,night?380:440,false,night),tr=dustCorner(night,false),bl=dustCorner(night,true);
    return 'html[data-look="dune"] [data-lk-rel]{position:relative}'+
      'html[data-look="dune"] [data-lk-card]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2;'+
      'background:url('+tr+') no-repeat right top/var(--lk-c,220px) var(--lk-c,220px),url('+bl+') no-repeat left bottom/var(--lk-c,220px) var(--lk-c,220px),url('+a+') repeat 0 0/200px 200px}';
  }
  /* ---------- the page's look ---------- */
  var look=null,styleEl=null,bgC=null,fxC=null,scene=null,W=0,H=0,dpr=1,light=true,still=false,covered=false,forcedDark=false;
  function pageLight(){
    // what the page would be without a look: the stored theme, or the device and the page's Auto default
    var a=root.getAttribute('data-theme');if(a==='light')return true;if(a==='dark')return false;
    var cs=getComputedStyle(root).getPropertyValue('--ground').trim(),c=/^#([0-9a-f]{6})/i.exec(cs);
    if(c){var v=hex(c[1]);return (0.2126*v[0]+0.7152*v[1]+0.0722*v[2])/255>.5}
    return !mqDark.matches;
  }
  function restoreTheme(){
    if(!forcedDark)return;forcedDark=false;
    var v=null;try{v=localStorage.getItem('theme')}catch(e){}
    if(v==='light'||v==='dark')root.setAttribute('data-theme',v);else root.removeAttribute('data-theme');
  }
  function stopPage(){
    if(bgC){bgC.remove();bgC=null}if(fxC){fxC.remove();fxC=null}scene=null;W=H=0;
    if(styleEl){styleEl.remove();styleEl=null}
    root.removeAttribute('data-look');root.classList.remove('lk-night');restoreTheme();if(cd){cd.remove();cd=null}
    cards.forEach(function(c){c.removeAttribute('data-lk-card');c.removeAttribute('data-lk-rel');c.style.removeProperty('--lk-c')});cards=[];
  }
  function startPage(){
    stopPage();look=chosen();updateButton();
    if(!look||!document.body)return;
    light=look==='dune'&&pageLight();still=mqStill.matches;
    if(look==='doom'){forcedDark=true;root.setAttribute('data-theme','dark')}
    root.setAttribute('data-look',look);
    styleEl=document.createElement('style');styleEl.id='look-style';
    styleEl.textContent='html:root:root{'+(look==='doom'?PAL.doom:light?PAL.duneDay:PAL.duneNight)+'}body{isolation:isolate}'+BTN+EXTRA[look]+CD_CSS+CARD_CSS+(look==='dune'?dustCSS(!light):'')+
      '#look-fx,#look-bg{position:fixed;left:0;right:0;bottom:0;width:100%;height:100vh;height:100lvh;z-index:-1;pointer-events:none;display:block}';
    document.head.appendChild(styleEl);
    bgC=document.createElement('canvas');bgC.id='look-bg';bgC.setAttribute('aria-hidden','true');
    fxC=document.createElement('canvas');fxC.id='look-fx';fxC.setAttribute('aria-hidden','true');
    document.body.insertBefore(fxC,document.body.firstChild);document.body.insertBefore(bgC,fxC);
    sizePage(true);loop();fontOnce();tickCountdown();scanCards();
  }
  function sizePage(force){
    if(!fxC)return;
    var w=fxC.clientWidth,h=fxC.clientHeight;if(!w||!h)return;
    var nd=Math.min(window.devicePixelRatio||1,phone?1.5:2);
    if(!force&&w===W&&h===H&&nd===dpr)return;
    W=w;H=h;dpr=nd;sigilCache={};
    bgC.width=fxC.width=Math.round(w*dpr);bgC.height=fxC.height=Math.round(h*dpr);
    var wrap=document.querySelector('.wrap'),ww=wrap?wrap.getBoundingClientRect().width:Math.min(W,1040);
    var o={W:W,H:H,gut:Math.max(0,(W-ww)/2),light:light,still:still};
    scene=look==='doom'?makeDoom(o):makeDune(o);
    var g=bgC.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);scene.bg(g);
    if(still)drawPage(0);
  }
  function drawPage(dt){
    if(!scene)return;var g=fxC.getContext('2d');
    if(dt)scene.step(dt);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,fxC.width,fxC.height);g.setTransform(dpr,0,0,dpr,0,0);
    if(still&&!dt)scene.step(0);
    scene.fx(g);g.globalAlpha=1;
  }

  /* ---------- one animation loop for the page and the popup's previews ---------- */
  var raf=0,last=0,previews=[];
  function loop(){if(raf)return;last=performance.now();raf=requestAnimationFrame(frame)}
  function frame(now){
    raf=0;
    var pageOn=scene&&!still&&!covered&&!document.hidden,prevOn=previews.length&&!document.hidden;
    if(!pageOn&&!prevOn)return;
    raf=requestAnimationFrame(frame);
    if(phone&&now-last<31)return;
    var dt=Math.min(.05,(now-last)/1000);last=now;
    if(pageOn)drawPage(dt);
    previews.forEach(function(p){p.draw(dt)});
  }

  /* ---------- the 🎨 button in the footer ---------- */
  var btn=null;
  function updateButton(){
    if(!document.body)return;
    if(!running()&&urlLook===undefined){if(btn){btn.remove();btn=null}return}
    if(!btn){
      btn=document.createElement('button');btn.type='button';btn.className='look-toggle';btn.textContent='🎨';
      btn.style.cssText='font:inherit;font-size:14px;line-height:1;color:inherit;background:none;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 35%,transparent);border-radius:999px;padding:6px 9px;margin:-10px 0 -10px 8px;cursor:pointer;vertical-align:middle;opacity:.85';
      btn.title='Themes';btn.setAttribute('aria-label','Pick a theme for the page');
      btn.addEventListener('click',open);
      var f=document.querySelector('footer, .foot');
      if(f)f.appendChild(btn);
      else{btn.style.cssText+=';position:fixed;left:calc(52px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:5;margin:0';document.body.appendChild(btn)}
    }
  }

  /* ---------- the popup ---------- */
  var veil=null,lastFocus=null,duneDay=true;
  var CSS=''+
  '.lk-veil{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));background:rgba(2,3,4,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);opacity:0;transition:opacity .25s ease}'+
  '.lk-veil.on{opacity:1}'+
  '.lk-box{position:relative;width:min(1000px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;background:radial-gradient(120% 80% at 50% -10%,#1A1D22,#0B0C0E 60%);color:#F1F2F4;border:1px solid #2A2E35;border-radius:24px;padding:28px 28px 22px;box-shadow:0 40px 120px -30px #000;font-family:"IBM Plex Sans",system-ui,sans-serif;transform:translateY(14px) scale(.98);transition:transform .35s cubic-bezier(.2,.7,.2,1)}'+
  '.lk-veil.on .lk-box{transform:none}'+
  '.lk-x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:1px solid #2F343B;background:#15181C;color:#C9CDD3;font-size:20px;line-height:1;cursor:pointer}'+
  '.lk-x:hover{background:#1F2329;color:#fff}'+
  '.lk-kick{margin:0 0 6px;font:600 11px/1.2 "IBM Plex Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#9AA1AA}'+
  '.lk-box h2{margin:0 0 20px;font:700 clamp(26px,4vw,38px)/1.05 "Inter Tight",system-ui,sans-serif;letter-spacing:-.02em}'+
  '.lk-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}'+
  '.lk-card{position:relative;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;border:1px solid #23272D;background:#101215;transition:transform .3s cubic-bezier(.2,.7,.2,1),border-color .2s,box-shadow .3s}'+
  '@media (hover:hover){.lk-card:hover{transform:translateY(-3px)}}'+
  '.lk-prev{position:relative;aspect-ratio:16/10;background:#000}'+
  '.lk-prev canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'+
  '.lk-on{position:absolute;top:10px;left:10px;display:none;padding:5px 10px;border-radius:999px;font:700 11px/1 "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase}'+
  '.lk-card.is-on .lk-on{display:block}'+
  '.lk-dn{position:absolute;top:10px;right:10px;display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(20,10,4,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}'+
  '.lk-dn button{border:0;border-radius:999px;padding:5px 10px;font:600 11px/1 "IBM Plex Mono",monospace;letter-spacing:.06em;color:#F5E6CF;background:none;cursor:pointer}'+
  '.lk-dn button[aria-pressed="true"]{background:#8A5530;color:#FFF4E2}'+
  '.lk-body{display:flex;flex-direction:column;gap:12px;padding:20px 20px 20px;flex:1}'+
  '.lk-body h3{margin:0;font-size:30px;line-height:1}'+
  '.lk-tag{margin:-2px 0 0;font:600 12px/1.3 "IBM Plex Mono",monospace;letter-spacing:.1em;text-transform:uppercase}'+
  '.lk-use{margin-top:6px;align-self:flex-start;border:0;border-radius:999px;padding:12px 20px;font:700 15px/1 "Inter Tight",system-ui,sans-serif;cursor:pointer;transition:transform .15s,filter .2s}'+
  '.lk-use:active{transform:scale(.97)}@media (hover:hover){.lk-use:hover{filter:brightness(1.1)}}'+
  /* Doomsday card */
  '.lk-doom{border-color:#14361F;background:linear-gradient(180deg,#07110B,#050806)}'+
  '.lk-doom.is-on,.lk-doom:hover{border-color:#2C8A4F;box-shadow:0 0 0 1px #1F6B3B,0 20px 60px -20px rgba(61,255,134,.35)}'+
  '.lk-doom h3{font-family:"Cinzel",Georgia,"Times New Roman",serif;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#DFFFEA;text-shadow:0 0 12px rgba(61,255,134,.8),0 0 34px rgba(61,255,134,.45)}'+
  '.lk-doom .lk-tag{color:#3DFF86}'+
  '.lk-doom .lk-use{background:#3DFF86;color:#02110A;box-shadow:0 0 24px -4px rgba(61,255,134,.7)}.lk-doom .lk-on{background:#3DFF86;color:#02110A}'+
  /* Dune Sea card */
  '.lk-dune{border-color:#3D2616;background:linear-gradient(180deg,#140C07,#0D0805)}'+
  '.lk-dune.is-on,.lk-dune:hover{border-color:#B8692C;box-shadow:0 0 0 1px #8A4A1C,0 20px 60px -20px rgba(242,154,62,.35)}'+
  '.lk-dune h3{font-family:"Inter Tight",system-ui,sans-serif;font-weight:500;letter-spacing:.42em;text-transform:uppercase;font-size:27px;background:linear-gradient(90deg,#FFE2B0,#F29A3E 55%,#C2551A);-webkit-background-clip:text;background-clip:text;color:transparent}'+
  '.lk-dune .lk-tag{color:#D9A06A}'+
  '.lk-dune .lk-use{background:linear-gradient(180deg,#9A5F33,#6B3E1F);color:#FFF4E2;box-shadow:0 0 22px -8px rgba(201,138,78,.7)}.lk-dune .lk-on{background:#8A5530;color:#FFF4E2}'+
  '.lk-card.is-on .lk-use{background:#20242A;color:#E6E8EB;box-shadow:none}'+
  '.lk-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:18px}'+
  '.lk-season{border:1px solid #33383F;background:#15181C;color:#E6E8EB;border-radius:999px;padding:10px 16px;font:600 14px/1 "Inter Tight",system-ui,sans-serif;cursor:pointer}'+
  '.lk-season[aria-pressed="true"]{border-color:#6C727A;background:#22262C}'+
  '.lk-note{margin:0;color:#6C727A;font-size:12.5px}'+
  '.lk-box :focus-visible{outline:2px solid #F1F2F4;outline-offset:3px}'+
  '@media (max-width:720px){.lk-grid{grid-template-columns:1fr}.lk-box{padding:22px 16px 16px;border-radius:20px}.lk-body h3{font-size:26px}.lk-dune h3{font-size:23px;letter-spacing:.34em}}'+
  '@media (max-height:520px) and (orientation:landscape){.lk-veil{align-items:flex-start}.lk-grid{grid-template-columns:1fr 1fr}.lk-prev{aspect-ratio:16/7}}';

  function fontOnce(){
    if(document.getElementById('look-font'))return;
    var l=document.createElement('link');l.id='look-font';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Cinzel:wght@900&display=swap';document.head.appendChild(l);
  }
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
  function card(id){
    var doom=id==='doom',c=el('article','lk-card '+(doom?'lk-doom':'lk-dune'));c.setAttribute('data-look-card',id);
    var pv=el('div','lk-prev'),cv=el('canvas');cv.setAttribute('aria-hidden','true');pv.appendChild(cv);pv.appendChild(el('span','lk-on','On'));
    if(!doom){
      var dn=el('div','lk-dn');dn.setAttribute('role','group');dn.setAttribute('aria-label','Day or night preview');
      ['Day','Night'].forEach(function(n,i){var b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',String(i?!duneDay:duneDay));b.addEventListener('click',function(){duneDay=!i;dn.querySelectorAll('button').forEach(function(x,j){x.setAttribute('aria-pressed',String(j?!duneDay:duneDay))});mkPreview(cv,'dune')});dn.appendChild(b)});
      pv.appendChild(dn);
    }
    c.appendChild(pv);
    var b=el('div','lk-body');
    b.appendChild(el('h3','',doom?'Doomsday':'Dune Sea'));
    b.appendChild(el('p','lk-tag',doom?'Iron, storm and emerald sorcery':'Spice, sand and the thing beneath'));
    var u=el('button','lk-use');u.type='button';u.addEventListener('click',function(){set(look===id?null:id);refresh()});b.appendChild(u);
    c.appendChild(b);
    return c;
  }
  function mkPreview(cv,id){
    previews=previews.filter(function(p){return p.cv!==cv});
    var r=cv.getBoundingClientRect(),w=Math.round(r.width),h=Math.round(r.height);if(!w||!h)return;
    var d=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(w*d);cv.height=Math.round(h*d);
    var bgc=document.createElement('canvas');bgc.width=cv.width;bgc.height=cv.height;
    var o={W:w,H:h,preview:true,light:id==='dune'?duneDay:false,still:mqStill.matches},s=id==='doom'?makeDoom(o):makeDune(o),bg=bgc.getContext('2d');
    bg.setTransform(d,0,0,d,0,0);s.bg(bg);
    var g=cv.getContext('2d'),p={cv:cv,draw:function(dt){if(dt)s.step(dt);g.setTransform(1,0,0,1,0,0);g.drawImage(bgc,0,0);g.setTransform(d,0,0,d,0,0);s.fx(g);g.globalAlpha=1}};
    // let the scene run a moment so the first picture already has embers and sand in the air
    for(var i=0;i<20;i++)s.step(.05);
    p.draw(0);if(!mqStill.matches)previews.push(p);loop();
  }
  function refresh(){
    if(!veil)return;
    veil.querySelectorAll('[data-look-card]').forEach(function(c){
      var id=c.getAttribute('data-look-card'),on=look===id;c.classList.toggle('is-on',on);
      c.querySelector('.lk-use').textContent=on?'Turn off':(id==='doom'?'Use Doomsday':'Use Dune Sea');
    });
    var s=veil.querySelector('.lk-season');if(s)s.setAttribute('aria-pressed',String(!look));
  }
  function open(){
    if(veil)return;fontOnce();lastFocus=document.activeElement;try{localStorage.setItem(SEEN,'1')}catch(e){}
    duneDay=look==='dune'?light:true;
    if(!document.getElementById('look-popup-css')){var st=document.createElement('style');st.id='look-popup-css';st.textContent=CSS;document.head.appendChild(st)}
    veil=el('div','lk-veil');veil.setAttribute('role','dialog');veil.setAttribute('aria-modal','true');veil.setAttribute('aria-labelledby','lk-h');
    var box=el('div','lk-box');
    var x=el('button','lk-x','×');x.type='button';x.setAttribute('aria-label','Close');x.addEventListener('click',close);box.appendChild(x);
    box.appendChild(el('p','lk-kick','New · Site themes'));
    var h=el('h2','','Make your choice');h.id='lk-h';box.appendChild(h);
    var grid=el('div','lk-grid');grid.appendChild(card('doom'));grid.appendChild(card('dune'));box.appendChild(grid);
    var ft=el('div','lk-foot'),sb=el('button','lk-season','Basic (no theme)');sb.type='button';sb.addEventListener('click',function(){set(null);refresh()});
    ft.appendChild(sb);ft.appendChild(el('p','lk-note','Change it any time with 🎨 at the bottom of the page.'));box.appendChild(ft);
    veil.appendChild(box);document.body.appendChild(veil);
    veil.addEventListener('click',function(e){if(e.target===veil)close()});
    document.addEventListener('keydown',onKey,true);
    refresh();
    requestAnimationFrame(function(){if(!veil)return;veil.classList.add('on');veil.querySelectorAll('[data-look-card]').forEach(function(c){mkPreview(c.querySelector('canvas'),c.getAttribute('data-look-card'))});(veil.querySelector('.lk-use')||x).focus({preventScroll:true})});
  }
  function close(){
    if(!veil)return;var v=veil;veil=null;previews=[];
    document.removeEventListener('keydown',onKey,true);
    v.classList.remove('on');setTimeout(function(){v.remove()},260);
    if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch(e){}
  }
  function onKey(e){
    if(!veil)return;
    if(e.key==='Escape'){e.preventDefault();close();return}
    if(e.key==='Tab'){var f=[].slice.call(veil.querySelectorAll('button')),i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}}
  }
  var resizeT=0;
  window.addEventListener('resize',function(){clearTimeout(resizeT);resizeT=setTimeout(function(){
    sizePage(false);
    if(veil)veil.querySelectorAll('[data-look-card]').forEach(function(c){mkPreview(c.querySelector('canvas'),c.getAttribute('data-look-card'))});
  },150)});

  /* ---------- choosing ---------- */
  function set(v){
    v=LOOKS.indexOf(v)>=0?v:null;urlLook=undefined;
    try{if(v)localStorage.setItem(KEY,v);else localStorage.removeItem(KEY)}catch(e){}
    startPage();
    try{window.dispatchEvent(new CustomEvent('site-look',{detail:v}))}catch(e){}
  }

  /* ---------- wiring ---------- */
  document.addEventListener('visibilitychange',function(){if(!document.hidden)loop()});
  mqStill.addEventListener&&mqStill.addEventListener('change',function(){if(look)startPage()});
  mqDark.addEventListener&&mqDark.addEventListener('change',function(){if(look==='dune')startPage()});
  // the Auto / Light / Dark switch (theme.js): Doomsday stays dark; Dune Sea follows it
  window.addEventListener('site-theme',function(){if(look==='doom'){forcedDark=true;root.setAttribute('data-theme','dark')}else if(look==='dune')startPage()});
  // another tab picked a look
  window.addEventListener('storage',function(e){if(e.key===KEY&&urlLook===undefined){startPage();try{window.dispatchEvent(new CustomEvent('site-look',{detail:chosen()}))}catch(x){}}});
  // a game opened over the page hides it: stop drawing
  setInterval(function(){
    tickBirthday();if(look&&!running()&&urlLook===undefined){startPage();try{window.dispatchEvent(new CustomEvent('site-look',{detail:null}))}catch(e){}}
    tickCountdown();if(look&&++scanT%3===0)scanCards();
    if(!scene||still)return;
    var e=document.elementFromPoint(innerWidth/2,innerHeight/2),c=!!(e&&e.tagName==='IFRAME');
    if(c!==covered){covered=c;if(!c)loop()}
  },1000);

  window.BackRoomLooks={get:function(){return look},set:set,open:open,close:close};
  function init(){
    startPage();tickBirthday();
    var seen=false;try{seen=localStorage.getItem(SEEN)==='1'}catch(e){}
    if(openAtStart)setTimeout(open,300);else if(!seen&&!look&&running())setTimeout(function(){if(!document.querySelector('.lk-veil'))open()},1600);
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init);
})();
