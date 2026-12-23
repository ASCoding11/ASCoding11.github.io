/* Boostball: the things to do on your own (README, Boostball, "On your own"). Loaded by index.html just before the game.

   - Training: four kinds of drill (striker, goalkeeper, aerial, wall), three levels each, five shots a level. The ball
     is fired exactly the same way on every attempt and nothing moves until you do; reset is instant.
   - The tour ("Tutorial" on the menu): seven short steps that name the player's own keys, buttons or touch controls.
   - The season: a league of six made-up clubs, then semi-finals and a final, against bots that get better as it goes on.

   Training and the tour run inside free play (mode 'free' in the page) and a season match is an ordinary match against
   bots (mode 'practice'), so nothing here can reach an online match. This file never touches the physics: it puts the
   car and the ball in place (placeCar, ball.pos / ball.vel), holds the ball until you move (hold), and watches.

   window.BoostballSolo(G): G is what the page lends (SOLOAPI in index.html). What it gives back is at the bottom.
   Saved in this browser only: boostball-training {v,best:{'striker-1':420}}, boostball-tour ('no' | 'done'),
   boostball-season (see "The season"). Anything unreadable in them is treated as not there. */
window.BoostballSolo=function(G){
'use strict';
const {THREE,scene,$,T,KB,store,clamp,cleanName,ball,BR,AW,AL,GW,GH,GRAV,SUPER,CAR_Y,BOT_NAMES}=G;
const V3=THREE.Vector3;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const readJSON=k=>{try{const v=JSON.parse(store.get(k,'null'));return v&&typeof v==='object'?v:null}catch(e){return null}};
let live=null;       // what is running in free play: {kind:'drill'|'tour', ...} or null
let cup=null;        // the season match being played: {opp, stage} or null
let view='';         // the screen showing in #solo: '', 'drills', 'result', 'tourEnd', 'season', 'setup'

// ---------- the player's own controls, by name ----------
// ctl('jump') is what this player presses: a key or mouse button (whatever it is bound to), a gamepad button, or the
// name on the touch button. input() is 'keys', 'pad' or 'touch', whichever was used last.
const PAD={
  xbox:{drive:'RT',back:'LT',steer:'Left stick',jump:'A',boost:'B',slide:'X',ballcam:'Y',reset:'D-pad up',skip:'D-pad right'},
  ps:{drive:'R2',back:'L2',steer:'Left stick',jump:'✕',boost:'○',slide:'□',ballcam:'△',reset:'D-pad up',skip:'D-pad right'}
};
function ctl(id){
  const k=G.input();
  if(k==='pad')return T((/054c|dualshock|dualsense|playstation/i.test(G.padId())?PAD.ps:PAD.xbox)[id]||'');
  if(k==='touch')return T({drive:'stick',jump:'JUMP',boost:'BOOST',slide:'DRIFT',ballcam:'CAM'}[id]||'');
  return T(KB.short({drive:'forward',back:'back',left:'left',right:'right'}[id]||id));
}
const B=s=>'<b>'+esc(s)+'</b>';

// ---------- things put on the pitch: a ring to drive through, a ring on the grass to land the ball in ----------
let gate=null,spot=null;
function props(){
  if(gate)return;
  gate=new THREE.Mesh(new THREE.TorusGeometry(4.2,.28,8,40),new THREE.MeshBasicMaterial({color:0xffd34a}));
  spot=new THREE.Mesh(new THREE.RingGeometry(.94,1,64),new THREE.MeshBasicMaterial({color:0xffd34a,transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
  spot.rotation.x=-Math.PI/2;spot.renderOrder=2;gate.visible=spot.visible=false;scene.add(gate);scene.add(spot);
}
function showGate(x,z,yaw){props();gate.position.set(x,3.6,z);gate.rotation.y=yaw||0;gate.visible=true}
function showSpot(x,z,r){props();spot.position.set(x,.06,z);spot.scale.setScalar(r);spot.visible=true}
function clearProps(){if(gate)gate.visible=spot.visible=false}

// =====================================================================
//  Training
// =====================================================================
// You always attack +z and defend -z. A shot is {b: ball place, v: ball speed, c: [car x, car z, heading]}, heading 0
// facing the far goal. to(b, x, y, z, t) is the speed that takes the ball from b to a place in t seconds (it allows
// for gravity and the air), so a goalkeeper's shots are written as where they will cross the line.
const to=(b,x,y,z,t)=>{const k=1+.015*t;return[(x-b[0])/t*k,(y-b[1])/t*k+.5*GRAV*t,(z-b[2])/t*k]};
const shot=(b,v,c)=>({b,v,c});
const save=(b,x,y,t)=>shot(b,to(b,x,y,-AL-BR-1,t),[0,-AL+5,0]);
const roll=(b,x,t)=>{const v=to(b,x,BR,-AL-BR-1,t);v[1]=0;return shot(b,v,[0,-AL+5,0])};
const TRY_PTS=[100,60,40,20];     // a shot scored at the first, second, third, any later try
const SHOTS=5;
const DRILLS=[
  {id:'striker',name:'Striker',goal:'Score.',icon:'M4 20h24M8 20V9h16v11M16 26a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    about:'Ground shots, crosses and bouncing balls.',levels:[
    {secs:9,shots:[
      shot([0,BR,62],[0,0,0],[0,30,0]),
      shot([-20,BR,66],[8,0,0],[0,34,0]),
      shot([20,BR,66],[-8,0,0],[0,34,0]),
      shot([10,BR,46],[0,0,7],[4,16,.1]),
      shot([-6,BR,86],[1,0,-12],[0,34,0])]},
    {secs:9,shots:[
      shot([-34,BR,70],[15,9,1],[6,26,0]),
      shot([34,BR,70],[-15,9,1],[-6,26,0]),
      shot([0,14,64],[0,0,0],[0,24,0]),
      shot([40,BR,50],[-6,0,8],[22,18,.5]),
      shot([-40,BR,50],[6,0,8],[-22,18,-.5])]},
    {secs:9,shots:[
      shot([-58,BR,78],[23,16,-3],[10,24,-.1]),
      shot([58,BR,78],[-23,16,-3],[-10,24,.1]),
      shot([52,BR,74],[0,0,0],[52,38,-.1]),
      shot([-10,16,34],[4,6,12],[-10,-2,.1]),
      shot([0,BR,92],[-3,14,-22],[8,10,0])]}
  ]},
  {id:'keeper',name:'Goalkeeper',goal:'Keep it out of your goal.',icon:'M5 24V9h22v15M9 24v-7h3v-4M23 24v-7h-3v-4M12 13h8',
    about:'Shots at your own goal, low, wide and high.',levels:[
    {secs:5,shots:[
      roll([0,BR,-30],0,2.6),
      roll([-24,BR,-34],-7,2.6),
      roll([24,BR,-34],7,2.6),
      roll([-10,BR,-26],9,2.7),
      save([14,BR,-40],-6,3,1.7)]},
    {secs:5,shots:[
      roll([-30,BR,-26],13,2.1),
      roll([30,BR,-26],-13,2.1),
      save([0,BR,-34],0,8,1.7),
      save([-36,BR,-44],11,5,1.7),
      save([36,BR,-44],-11,7,1.7)]},
    {secs:5,shots:[
      save([-16,BR,-26],-12,8,1.9),
      save([16,BR,-26],12,8,1.9),
      roll([0,BR,-32],-15,1.6),
      save([-46,BR,-48],14,8,1.6),
      save([46,BR,-48],-14,4,1.5)]}
  ]},
  {id:'aerial',name:'Aerial',goal:'',icon:'M6 26l7-7M9 27l9-9 5 5-4-10-10-4 5 5M24 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    about:'Jump, tilt back and boost up to the ball.',levels:[
    {secs:7,goal:'Fly up and touch the ball before it comes down.',touch:6,shots:[
      shot([0,BR,20],[0,23,2],[0,-8,0]),
      shot([-8,BR,22],[2,23,1],[0,-8,0]),
      shot([8,BR,22],[-2,23,1],[0,-8,0]),
      shot([0,BR,30],[0,24,-4],[0,-8,0]),
      shot([-14,BR,20],[6,24,3],[0,-10,0])]},
    {secs:7,goal:'Touch the ball higher than the crossbar before it comes down.',touch:GH,shots:[
      shot([0,BR,26],[0,27,4],[0,-10,0]),
      shot([-20,BR,30],[8,27,2],[0,-10,0]),
      shot([20,BR,30],[-8,27,2],[0,-10,0]),
      shot([0,BR,50],[0,28,-8],[0,-10,0]),
      shot([26,BR,20],[-6,28,8],[10,-14,.2])]},
    {secs:8,goal:'Score, meeting the ball in the air before it comes down.',air:true,shots:[
      shot([0,BR,44],[0,25,9],[0,8,0]),
      shot([-26,BR,62],[9,25,3],[0,16,0]),
      shot([26,BR,62],[-9,25,3],[0,16,0]),
      shot([-46,BR,74],[17,25,-1],[6,18,-.1]),
      shot([46,BR,74],[-17,25,-1],[-6,18,.1])]}
  ]},
  {id:'wall',name:'Wall shot',goal:'',icon:'M7 4v20c0 3 2 4 5 4h16M20 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 22l4-5',
    about:'Follow the ball up the side wall and hit it from there.',levels:[
    {secs:8,goal:'Drive up the wall and hit the ball while it is up there.',wall:4,shots:[
      shot([60,BR,0],[24,0,6],[44,-10,1.1]),
      shot([-60,BR,0],[-24,0,6],[-44,-10,-1.1]),
      shot([60,BR,20],[26,0,2],[42,6,1.1]),
      shot([-60,BR,20],[-26,0,2],[-42,6,-1.1]),
      shot([58,BR,-24],[24,0,14],[40,-38,.95])]},
    {secs:9,goal:'Hit it off the wall and bring it down in the ring.',wall:4,land:[14,58,34],shots:[
      shot([60,BR,30],[27,0,3],[42,14,1.1]),
      shot([-60,BR,30],[-27,0,3],[-42,14,-1.1]),
      shot([60,BR,22],[26,0,4],[42,6,1.1]),
      shot([-60,BR,22],[-26,0,4],[-42,6,-1.1]),
      shot([60,BR,42],[25,0,2],[44,26,1.1])]},
    {secs:10,goal:'Score from the wall.',wall:4,score:true,shots:[
      shot([62,BR,54],[24,0,1],[44,38,1.05]),
      shot([-62,BR,54],[-24,0,1],[-44,38,-1.05]),
      shot([62,BR,50],[23,0,2],[44,34,1.05]),
      shot([-62,BR,50],[-23,0,2],[-44,34,-1.05]),
      shot([62,BR,58],[24,0,0],[44,42,1.05])]}
  ]}
];
const LEVELS=['Rookie','Pro','All-Star'];
const drillById=id=>DRILLS.find(d=>d.id===id)||null;
const stars=p=>p>=450?3:p>=300?2:p>=100?1:0;
let bests=(()=>{const s=readJSON('training'),o={};const b=s&&s.best&&typeof s.best==='object'?s.best:{};for(const d of DRILLS)for(let l=1;l<=3;l++){const v=+b[d.id+'-'+l];if(v>0)o[d.id+'-'+l]=Math.min(500,Math.floor(v))}return o})();

function startDrill(id,level){
  const d=drillById(id);if(!d||!d.levels[level-1])return;
  begin({kind:'drill',d,lv:d.levels[level-1],level,no:0,got:[],tries:0});
  resetShot();
}
// free play with something on: the page puts you in an empty arena, then we take over
function begin(l){
  close();clearProps();live=null;
  G.startLocal('free');
  live=l;l.t=0;l.over=0;$('scorebar').hidden=true;$('tnames').hidden=true;$('soloBar').hidden=false;G.setHint('',.01);
  l.cam=G.ballCam();if(l.kind==='tour')G.ballCam(true);
}
// The same shot again, exactly: the car, the ball, its speed, a full tank, every pad ready. Nothing moves until you do.
function resetShot(){
  const l=live,s=l.lv.shots[l.no],me=G.me();if(!me)return;
  G.kickoff();                                  // clears skid marks, goal explosions and touches, and refills the pads
  ball.pos.set(s.b[0],s.b[1],s.b[2]);ball.vel.set(s.v[0],s.v[1],s.v[2]);ball.ang.set(0,0,0);ball.roll=false;
  G.placeCar(me,s.c[0],s.c[1],s.c[2]);me.boost=100;
  G.hold(1);G.snap();
  l.t=0;l.held=0;l.over=0;l.hit=false;l.good=false;l.up=false;l.down=0;
  if(l.lv.land){l.ring=l.lv.land.slice();if(s.b[0]<0)l.ring[0]*=-1;showSpot(...l.ring)}else clearProps();   // the ring is a little to the side the shot comes from
  bar();
}
// R (or D-pad up, or Try again): straight back to the start of this shot. Only an attempt under way costs you a try.
function retry(){if(!live)return;if(live.kind==='tour'){tourStep(live.no);return}if(live.over>0&&live.won)return;if(live.t>0)live.tries++;resetShot()}
function skip(){if(!live)return;if(live.kind==='tour'){tourNext();return}if(live.over>0&&live.won)return;live.got[live.no]=0;nextShot()}
function nextShot(){
  const l=live;l.no++;l.tries=0;l.won=false;
  if(l.no>=SHOTS){drillDone();return}
  resetShot();
}
const total=l=>l.got.reduce((a,b)=>a+(b||0),0);
function won(text){
  const l=live;if(l.over>0)return;
  const pts=TRY_PTS[Math.min(l.tries,TRY_PTS.length-1)];l.got[l.no]=pts;l.won=true;l.over=1.5;
  if(text!==null)G.banner(text,'+'+pts,1.4);else G.banner('GOAL!','+'+pts,1.4,0);
  G.sfx('go');bar();
}
function lost(text){const l=live;if(l.over>0)return;l.won=false;l.over=1;G.banner(T(text),'',.9);G.sfx('bonk')}
function drillDone(){
  const l=live,key=l.d.id+'-'+l.level,p=total(l),old=bests[key]||0;
  l.best=p>old&&p>0;if(l.best){bests[key]=p;store.set('training',JSON.stringify({v:1,best:bests}))}
  result={d:l.d,level:l.level,p,old,best:l.best,got:l.got.slice()};
  stop();G.toMenu();open('result');
}
let result=null;
function drillTick(dt){
  const l=live,me=G.me(),lv=l.lv;
  if(l.over>0){l.over-=dt;if(l.over<=0){if(l.won)nextShot();else{l.tries++;resetShot()}}return}
  if(G.held()){
    // everything waits until you touch the controls (a key still down from the last shot has .4 s to come up)
    l.held+=dt;const i=me.inp;
    if(l.held>.4&&(i.jump||i.boost||i.slide||Math.abs(i.thr)>.2||Math.abs(i.steer)>.3||Math.abs(i.roll)>.3)){G.hold(0);l.t=1e-3;bar()}
    return;
  }
  l.t+=dt;
  const y=ball.pos.y,floor=y<BR+.12;if(y>BR+1.5)l.up=true;
  const left=lv.secs-l.t;if(Math.ceil(left)!==l.shown){l.shown=Math.ceil(left);bar()}
  if(l.d.id==='keeper'){
    // saved: you got a touch and it is no longer going in, or it never went in at all
    if(l.hit){l.sv=G.predictGoal(ball.pos,ball.vel,3)===-1?0:(l.sv||0)+dt;if(l.sv>.7){won('SAVE!');return}}else l.sv=0;
    if(left<=0)won('SAVE!');
    return;
  }
  if((lv.touch||lv.wall&&!lv.land&&!lv.score)&&l.good){won(lv.touch?T('Got it!'):T('Off the wall!'));return}
  if(lv.land&&l.good&&floor){
    if(Math.hypot(ball.pos.x-l.ring[0],ball.pos.z-l.ring[1])<=l.ring[2])won(T('In the ring!'));else lost('Outside the ring');
    return;
  }
  if((lv.touch||lv.air)&&!l.good&&l.up&&floor){lost('It came down');return}
  if(left<=0)lost("Time's up");
}
// c touched the ball (you: there is nobody else here)
function drillTouch(){
  const l=live,lv=l.lv,me=G.me();if(l.over>0||G.held())return;
  l.hit=true;
  const air=!me.onGround,high=ball.pos.y;
  if(lv.touch&&air&&high>=lv.touch)l.good=true;
  else if(lv.air&&air&&high>BR+2)l.good=true;
  else if(lv.wall&&high>=lv.wall&&(air||me.gN.y<.7))l.good=true;
}
function drillGoal(team){
  const l=live;G.boom(team);G.hideBall();G.sfx('goal',null,team);
  if(l.over>0)return;
  if(l.d.id==='keeper'){if(team===0)won(null);else lost('Goal against you');return}
  if(team!==0){lost('Own goal');return}
  const lv=l.lv;
  if(lv.touch||lv.land)lost('Not this time');
  else if((lv.air||lv.score)&&!l.good)lost(lv.air?'Meet it in the air':'From the wall, please');
  else won(null);
}

// =====================================================================
//  The tour
// =====================================================================
// Each step: what to say with keys, a gamepad and touch (the player's own controls are filled in), how it starts, and
// how it is done. goals: how many times.
const TOUR=[
  {name:'Drive',n:3,
    keys:()=>T('Hold {a} to drive, {b} to reverse, and steer with {c} and {d}. Drive through the yellow rings.',{a:B(ctl('drive')),b:B(ctl('back')),c:B(ctl('left')),d:B(ctl('right'))}),
    pad:()=>T('Hold {a} to drive, {b} to reverse, and steer with the left stick. Drive through the yellow rings.',{a:B(ctl('drive')),b:B(ctl('back'))}),
    touch:()=>T('Push the stick up to drive, tilt it to steer, pull it down to reverse. Drive through the yellow rings.'),
    start(l){G.placeCar(G.me(),0,-70,0);l.gates=[[0,-44,0],[14,-16,.5],[-6,12,-.6]];l.g=0;showGate(...l.gates[0])},
    tick(l,me){const g=l.gates[l.g];if(g&&Math.hypot(me.pos.x-g[0],me.pos.z-g[1])<4.6){l.g++;l.got=l.g;G.sfx('pad',null,1);if(l.gates[l.g])showGate(...l.gates[l.g]);bar()}return l.g>=3}},
  {name:'Boost',n:0,
    keys:()=>T('Hold {a} to fire your rocket. Keep it on until you reach top speed. In a match the glowing pads on the floor fill your boost.',{a:B(ctl('boost'))}),
    pad:()=>T('Hold {a} to fire your rocket. Keep it on until you reach top speed. In a match the glowing pads on the floor fill your boost.',{a:B(ctl('boost'))}),
    touch:()=>T('Hold {a} to fire your rocket. Keep it on until you reach top speed. In a match the glowing pads on the floor fill your boost.',{a:B(ctl('boost'))}),
    start(){G.placeCar(G.me(),0,-90,0)},tick(l,me){l.pct=clamp(me.vel.length()/(SUPER-1),0,1);return l.pct>=1}},
  {name:'Jump',n:0,
    keys:()=>T('Tap {a} to jump. Tap it again in the air to jump higher.',{a:B(ctl('jump'))}),
    pad:()=>T('Tap {a} to jump. Tap it again in the air to jump higher.',{a:B(ctl('jump'))}),
    touch:()=>T('Tap {a} to jump. Tap it again in the air to jump higher.',{a:B(ctl('jump'))}),
    start(){G.placeCar(G.me(),0,-40,0)},tick(l,me){if(me.hasDbl)l.did=true;return l.did&&me.onGround}},
  {name:'Flip',n:0,
    keys:()=>T('Tap {a}, then hold {b} and tap {a} again. The car flips forward: that is how you hit the ball hard.',{a:B(ctl('jump')),b:B(ctl('drive'))}),
    pad:()=>T('Tap {a}, then push the left stick up and tap {a} again. The car flips forward: that is how you hit the ball hard.',{a:B(ctl('jump'))}),
    touch:()=>T('Tap {a}, then push the stick up and tap {a} again. The car flips forward: that is how you hit the ball hard.',{a:B(ctl('jump'))}),
    start(){G.placeCar(G.me(),0,-40,0)},tick(l,me){if(me.hasFlipped&&me.flipF>.4)l.did=true;return l.did&&me.onGround}},
  {name:'Hit the ball',n:0,ball:true,
    keys:()=>T('Drive into the ball and knock it into the {t} goal. Missed? Press {a} to try again.',{t:T(G.TEAM[1].name),a:B(ctl('reset'))}),
    pad:()=>T('Drive into the ball and knock it into the {t} goal. Missed? Press {a} to try again.',{t:T(G.TEAM[1].name),a:B(ctl('reset'))}),
    touch:()=>T('Drive into the ball and knock it into the {t} goal. Missed? Tap Try again.',{t:T(G.TEAM[1].name)}),
    start(){ball.pos.set(0,BR,84);G.placeCar(G.me(),0,48,0)},   // (close enough that even a full-speed hit stays under the bar)
    tick(l){if(l.goal)return true;l.idle=ball.vel.length()<.5&&l.touched?(l.idle||0)+l.dt:0;if(l.idle>4||l.t>25&&l.touched)tourStep(l.no);return false}},
  {name:'Ball cam',n:2,ball:true,
    keys:()=>T('Ball cam always looks at the ball. Press {a} to switch it off and look ahead, then press it again to bring it back.',{a:B(ctl('ballcam'))}),
    pad:()=>T('Ball cam always looks at the ball. Press {a} to switch it off and look ahead, then press it again to bring it back.',{a:B(ctl('ballcam'))}),
    touch:()=>T('Ball cam always looks at the ball. Tap {a} to switch it off and look ahead, then tap it again to bring it back.',{a:B(ctl('ballcam'))}),
    start(l){ball.pos.set(-34,BR,10);G.placeCar(G.me(),0,-20,.4);l.was=G.ballCam()},
    tick(l){if(G.ballCam()!==l.was){l.was=G.ballCam();l.got=(l.got||0)+1;bar()}return (l.got||0)>=2}},
  {name:'First aerial',n:0,ball:true,
    keys:()=>T('The ball is hanging in the air. Drive at it and tap {a} on the yellow ring. Let go of {d}, hold {b} to tilt your nose up, then hold {c} and fly into it.',{a:B(ctl('jump')),d:B(ctl('drive')),b:B(ctl('back')),c:B(ctl('boost'))}),
    pad:()=>T('The ball is hanging in the air. Drive at it and tap {a} on the yellow ring, pull the left stick down to tilt your nose up, then hold {c} and fly into it.',{a:B(ctl('jump')),c:B(ctl('boost'))}),
    touch:()=>T('The ball is hanging in the air. Drive at it and tap {a} on the yellow ring, pull the stick down to tilt your nose up, then hold {c} and fly into it.',{a:B(ctl('jump')),c:B(ctl('boost'))}),
    start(){ball.pos.set(0,7.5,20);G.placeCar(G.me(),0,-22,0);showSpot(0,-4,3.4);G.hold(2)}   /* a jump anywhere from 18 to 28 before the ball gets there */,tick(l){return !!l.touched}}
];
function startTour(){begin({kind:'tour',no:0,got:0});tourStep(0)}
function tourStep(no){
  const l=live,s=TOUR[no];Object.assign(l,{no,t:0,over:0,got:0,did:false,goal:false,touched:false,pct:0,idle:0});
  G.kickoff();clearProps();G.hold(0);
  if(!s.ball)G.hideBall(true);
  s.start(l);G.snap();bar();
}
function tourNext(){if(live.no+1>=TOUR.length){store.set('tour','done');stop();G.toMenu();open('tourEnd');return}tourStep(live.no+1)}
function tourTick(dt){
  const l=live;l.t+=dt;l.dt=dt;
  if(l.over>0){l.over-=dt;if(l.over<=0)tourNext();return}
  if(TOUR[l.no].tick(l,G.me())){l.over=1.4;clearProps();G.banner(T(l.no+1<TOUR.length?'Nice!':'You can fly!'),'',1.2);G.sfx('go');bar()}
  else if(l.pct!==l.pctShown){l.pctShown=l.pct;const f=$('soloBar').querySelector('.sb-meter i');if(f)f.style.width=Math.round(l.pct*100)+'%'}
}

// ---------- the panel at the top of the screen during a drill or the tour ----------
function bar(){
  const el=$('soloBar'),l=live;if(!l){el.hidden=true;el.innerHTML='';return}
  let h='';
  const btn=(a,label,key)=>'<button type="button" data-a="'+a+'">'+esc(T(label))+(key&&G.input()!=='touch'?' <kbd>'+esc(key)+'</kbd>':'')+'</button>';
  if(l.kind==='drill'){
    const wait=G.held(),left=Math.max(0,Math.ceil(l.lv.secs-l.t)),dots=[];
    for(let i=0;i<SHOTS;i++)dots.push('<i class="'+(l.got[i]>0?'ok':l.got[i]===0?'no':i===l.no?'now':'')+'"></i>');
    h='<div class="sb-h"><b>'+esc(T(l.d.name))+'</b><span>'+esc(T(LEVELS[l.level-1]))+'</span><span class="sb-dots">'+dots.join('')+'</span><span class="sb-r">'+(wait?esc(T('{n} points',{n:total(l)})):left+' s')+'</span></div>'+
      '<p>'+esc(T(l.lv.goal||l.d.goal))+(wait?' <em>'+esc(T('The ball waits until you move.'))+'</em>':'')+'</p>'+
      '<div class="sb-b">'+btn('retry','Try again',ctl('reset'))+btn('skip','Skip',ctl('skip'))+'</div>';
  }else{
    const s=TOUR[l.no];
    h='<div class="sb-h"><b>'+esc(T(s.name))+'</b><span>'+esc(T('Step {n} of {m}',{n:l.no+1,m:TOUR.length}))+'</span>'+(s.n?'<span class="sb-r">'+(l.got||0)+' / '+s.n+'</span>':'')+'</div>'+
      '<p>'+(l.over>0?'<em>'+esc(T('Done!'))+'</em>':s[G.input()]())+'</p>'+(l.no===1?'<div class="sb-meter"><i></i></div>':'')+
      '<div class="sb-b">'+(s.ball?btn('retry','Try again',ctl('reset')):'')+btn('skip','Skip step',ctl('skip'))+btn('exit','End tutorial')+'</div>';
  }
  if(el._h!==h){el._h=h;el.innerHTML=h}
  el.hidden=false;
}
$('soloBar').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||!live)return;b.blur();G.wake();
  if(b.dataset.a==='retry')retry();else if(b.dataset.a==='skip')skip();
  else if(b.dataset.a==='exit'){store.set('tour','done');stop();G.toMenu()}
});
function stop(){
  if(live&&live.kind==='tour')G.ballCam(live.cam);
  live=null;G.hold(0);clearProps();$('soloBar').hidden=true;$('tnames').hidden=false;$('scorebar').hidden=false;
}

// =====================================================================
//  The season
// =====================================================================
// Six clubs: yours and five made-up ones, weakest first. You meet them in that order, one a round, while the other two
// games of the round are worked out from how strong the clubs are. The top four go on to the semi-finals (first against
// fourth, second against third) and the final. Every match is an ordinary one against bots: only which bots (their
// usual three levels, never changed here) goes up. Saved as boostball-season after every round:
//   {v:1, league 0-2, sz 1-3, len minutes, me: club name, clubs:[{n,r,p}], rounds:[[[a,b,ga,gb,ot],...]],
//    cup:[[a,b,ga,gb,ot],...] (two semis, then the final), won: [cups won in each league], no: season number}
// Club 0 is always yours; p is three positions in BOT_NAMES, so a club keeps its players all season.
const LEAGUES=['Rookie League','Pro League','All-Star League'];
// how strong the five clubs are, weakest first: 0 = all Rookie bots, .5 = all Pro, 1 = all All-Star (levels())
const POWER=[[0,0,.2,.3,.5],[.3,.4,.5,.6,.75],[.6,.7,.8,.9,1]];
const MATE=['normal','normal','hard'];     // the bots on your own team
const CLUBS=['Copper Kites','Dune Diggers','Neon Otters','Polar Pistons','Marsh Rockets','Tidal Turbos','Lantern City','Glacier Gears','Orchard Owls','Quarry Crew','Saffron Sparks','Meteor Mules','Velvet Vans','Thistle Town','Paper Pandas','Canyon Crickets','Midnight Milk','Harbour Hoppers','Pickle Parade','Gravel Geese'];
const GOALS5=[2.7,2.5,2.1];                // about how many goals a team gets in five minutes, by league (from bot matches)
let S=loadSeason();
function loadSeason(){
  const s=readJSON('season');if(!s||s.v!==1||!Array.isArray(s.clubs)||s.clubs.length!==6)return null;
  const okG=g=>Array.isArray(g)&&g.length>=4&&g[0]>=0&&g[0]<6&&g[1]>=0&&g[1]<6&&isFinite(g[2])&&isFinite(g[3]);
  const o={v:1,league:clamp(s.league|0,0,2),sz:clamp(s.sz|0,1,3),len:[2,3,5].includes(s.len)?s.len:5,no:Math.max(1,s.no|0),me:cleanName(s.me)||'Turbo Town',
    clubs:s.clubs.map((c,i)=>({n:String(c&&c.n||'Club '+i).slice(0,24),r:clamp(+(c&&c.r)||0,0,1),p:(c&&Array.isArray(c.p)?c.p:[]).slice(0,3).map(k=>k>=0&&k<BOT_NAMES.length?k|0:0)})),
    rounds:(Array.isArray(s.rounds)?s.rounds:[]).slice(0,5).filter(r=>Array.isArray(r)&&r.length===3&&r.every(okG)),
    cup:(Array.isArray(s.cup)?s.cup:[]).slice(0,3).filter(okG),won:[0,1,2].map(i=>Math.max(0,s.won&&s.won[i]|0))};
  return o;
}
function saveSeason(){store.set('season',JSON.stringify(S))}
const pickN=(n,k)=>{const a=[];while(a.length<k){const i=Math.floor(Math.random()*n);if(!a.includes(i))a.push(i)}return a};
function newSeason(o){
  const names=pickN(CLUBS.length,5),pl=pickN(BOT_NAMES.length,18);
  S={v:1,league:o.league,sz:o.sz,len:o.len,no:S?S.no+1:1,me:o.me,rounds:[],cup:[],won:S?S.won:[0,0,0],
    clubs:[{n:o.me,r:0,p:pl.slice(0,3)}].concat(POWER[o.league].map((r,i)=>({n:CLUBS[names[i]],r,p:pl.slice(3+i*3,6+i*3)})))};
  saveSeason();
}
const club=i=>i===0?S.me:S.clubs[i].n;
// the three bots of a club: how many Pro and All-Star ones its strength buys
function levels(r,n){const s=Math.round(r*n*2+1e-6),a=[];for(let i=0;i<n;i++)a.push(s>n?(i<s-n?'hard':'normal'):(i<s?'normal':'easy'));return a}
const levelText=a=>[['hard','All-Star'],['normal','Pro'],['easy','Rookie']].map(([k,n])=>{const c=a.filter(x=>x===k).length;return c?(a.length>1&&c<a.length?c+' ':'')+T(n):''}).filter(Boolean).join(' + ');
// round k (1 to 5): you against club k; the other four meet so that everyone plays everyone once
function pairs(k){const out=[[0,k]],seen=new Set([k]);for(let i=1;i<=5;i++){if(seen.has(i))continue;const j=((2*k-i)%5+5)%5||5;seen.add(i);seen.add(j);out.push([i,j])}return out}
function table(){
  const t=S.clubs.map((c,i)=>({i,p:0,w:0,l:0,gf:0,ga:0}));
  for(const r of S.rounds)for(const [a,b,x,y] of r){const A=t[a],C=t[b];A.p++;C.p++;A.gf+=x;A.ga+=y;C.gf+=y;C.ga+=x;if(x>y){A.w++;C.l++}else{C.w++;A.l++}}
  return t.sort((a,b)=>b.w-a.w||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||b.i-a.i);
}
// a game between two bot clubs: goals come at random, more for the stronger club; level at the end means overtime
function play(a,b){
  const ra=S.clubs[a].r,rb=S.clubs[b].r,k=GOALS5[S.league]*S.len/5,po=l=>{let n=0,p=Math.exp(-l),s=p,u=Math.random();while(u>s&&n<15){n++;p*=l/n;s+=p}return n};
  let x=po(k*Math.exp(1.1*(ra-rb))),y=po(k*Math.exp(1.1*(rb-ra))),ot=0;
  if(x===y){ot=1;if(Math.random()<.5+.5*(ra-rb))x++;else y++}
  return[a,b,x,y,ot];
}
const winner=g=>g[2]>g[3]?g[0]:g[1];
// where the season is: {stage:'league'|'semi'|'final'|'over', opp, champ}
function where(){
  if(S.rounds.length<5)return{stage:'league',opp:S.rounds.length+1};
  const pos=table().findIndex(r=>r.i===0);
  if(S.cup.length<2){const g=semis().find(p=>p.includes(0));return{stage:'semi',opp:g[0]===0?g[1]:g[0],pos}}
  if(S.cup.length<3)return{stage:'final',opp:winner(S.cup[0])===0?winner(S.cup[1]):winner(S.cup[0]),pos};
  return{stage:'over',champ:winner(S.cup[2]),pos};
}
function semis(){const t=table();return[[t[0].i,t[3].i],[t[1].i,t[2].i]]}
// play the rest of the cup without you once you are out of it
function finishCup(){
  if(S.rounds.length<5)return;
  if(S.cup.length<2){const p=semis();if(p.some(g=>g.includes(0)))return;S.cup=p.map(g=>play(g[0],g[1]))}
  if(S.cup.length===2){const a=winner(S.cup[0]),b=winner(S.cup[1]);if(a!==0&&b!==0)S.cup.push(play(a,b))}
}
function playSeason(){
  const w=where();if(w.stage==='over')return;
  const foes=levels(S.clubs[w.opp].r,S.sz),nm=(c,i)=>BOT_NAMES[S.clubs[c].p[i]]||BOT_NAMES[i];
  close();
  cup={opp:w.opp,stage:w.stage};
  G.startLocal('practice',{size:S.sz,len:S.len*60000,mates:Array.from({length:S.sz-1},(_,i)=>({d:MATE[S.league],n:nm(0,i)})),foes:foes.map((d,i)=>({d,n:nm(w.opp,i)}))});
}
// the final whistle of a season match: keep the result, and say what the end screen should
function seasonEnd(R){
  if(!cup||!S)return null;
  const w=where(),g=[0,cup.opp,R.sb,R.so,R.rem<=0&&R.g>0&&!R.bz?1:0],win=R.sb>R.so;
  if(w.stage!==cup.stage||w.opp!==cup.opp)return null;
  if(w.stage==='league')S.rounds.push(pairs(w.opp).map(p=>p[0]===0?g:play(p[0],p[1])));
  else if(w.stage==='semi')S.cup=semis().map(p=>p.includes(0)?g:play(p[0],p[1]));
  else S.cup.push(g);
  finishCup();
  const n=where();let msg='';
  if(w.stage==='league'){const p=table().findIndex(r=>r.i===0)+1;msg=n.stage==='league'?T('You are number {n} in the table.',{n:p}):p<=4?T('You finished number {n}: you are in the semi-finals!',{n:p}):T('You finished number {n}. The top four go on, so the season ends here.',{n:p})}
  else if(w.stage==='semi')msg=win?T('You are in the final!'):T('Out in the semi-finals.');
  else msg=win?T('You won the {l} cup!',{l:T(LEAGUES[S.league])}):T('Beaten in the final.');
  if(n.stage==='over'&&n.champ===0)S.won[S.league]++;
  saveSeason();
  return{msg,sub:S.me+' '+R.sb+' – '+R.so+' '+club(cup.opp)+(g[4]?' · '+T('won in overtime'):''),title:w.stage==='final'&&win?T('Champions!'):''};
}

// =====================================================================
//  Screens (#solo): the drills, a drill's result, the end of the tour, the season
// =====================================================================
function open(v){view=v;G.home();$('menu').hidden=true;$('solo').hidden=false;paint();$('solo').scrollTop=0;const c=$('soloCard');c.scrollTop=0;G.focus()}
function close(){view='';$('solo').hidden=true}
function back(){close();$('menu').hidden=false;G.focus()}
const seg=(k,opts,cur)=>'<div class="seg" role="group" data-seg="'+k+'">'+opts.map(([v,n])=>'<button type="button" data-v="'+v+'" aria-pressed="'+(String(v)===String(cur))+'">'+esc(T(n))+'</button>').join('')+'</div>';
const starRow=n=>'<span class="stars" aria-label="'+n+' / 3">'+'★'.repeat(n)+'<u>'+'★'.repeat(3-n)+'</u></span>';
let form=null;      // the season's setup choices
function paint(){
  const c=$('soloCard');let h='';
  if(view==='drills'){
    h='<h2>'+esc(T('Training'))+'</h2><p class="sub">'+esc(T('Five shots a level, fired the same way every time. 100 points for a shot you make first try, fewer after that.'))+'</p><div class="drills">'+
      DRILLS.map(d=>'<div class="drill"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+d.icon+'"/></svg><div class="dt"><b>'+esc(T(d.name))+'</b><p>'+esc(T(d.about))+'</p></div><div class="lv">'+
        LEVELS.map((n,i)=>{const p=bests[d.id+'-'+(i+1)]||0;return '<button type="button" data-a="drill" data-id="'+d.id+'" data-l="'+(i+1)+'"><b>'+esc(T(n))+'</b>'+starRow(stars(p))+'<small>'+(p?p+' / 500':esc(T('Not played')))+'</small></button>'}).join('')+'</div></div>').join('')+'</div>'+
      '<div class="row end"><button class="btn alt" type="button" data-a="tour">'+esc(T('Tutorial'))+'</button><button class="btn" type="button" data-a="back">'+esc(T('Back'))+'</button></div>';
  }else if(view==='result'&&result){
    const r=result,n=stars(r.p);
    h='<h2>'+esc(T(r.d.name))+' · '+esc(T(LEVELS[r.level-1]))+'</h2><p class="bigpts">'+r.p+'<small> / 500</small> '+starRow(n)+'</p><p class="sub">'+
      esc(r.best?T(r.old?'New best! It was {n}.':'New best!',{n:r.old}):r.old?T('Your best is {n}.',{n:r.old}):T('Keep at it: every shot can be made.'))+'</p><div class="shots">'+
      r.got.map((p,i)=>'<span class="'+(p?'ok':'no')+'">'+(i+1)+'<b>'+(p||'–')+'</b></span>').join('')+'</div>'+
      '<div class="row"><button class="btn" type="button" data-a="drill" data-id="'+r.d.id+'" data-l="'+r.level+'">'+esc(T('Play again'))+'</button>'+
      (r.level<3?'<button class="btn alt" type="button" data-a="drill" data-id="'+r.d.id+'" data-l="'+(r.level+1)+'">'+esc(T('Next level'))+'</button>':'')+
      '<button class="btn alt" type="button" data-a="drills">'+esc(T('All drills'))+'</button></div>';
  }else if(view==='tourEnd'){
    h='<h2>'+esc(T('You know the moves'))+'</h2><p class="sub">'+esc(T('Next, a match against easy bots or some target practice. Quick match on the menu finds other players.'))+'</p>'+
      '<div class="row"><button class="btn" type="button" data-a="first">'+esc(T('Play Rookie bots'))+'</button><button class="btn alt" type="button" data-a="drills">'+esc(T('Training'))+'</button><button class="btn alt" type="button" data-a="back">'+esc(T('Menu'))+'</button></div>';
  }else if(view==='setup'){
    const f=form;
    h='<h2>'+esc(T('New season'))+'</h2><p class="sub">'+esc(T('Five league matches against five clubs, each better than the last. The top four play semi-finals and a final for the cup.'))+'</p>'+
      '<div class="label">'+esc(T('Your club'))+'</div><div class="field"><input id="clubName" maxlength="14" autocomplete="off" spellcheck="false" value="'+esc(f.me)+'" aria-label="'+esc(T('Your club'))+'"></div>'+
      '<div class="label">'+esc(T('League'))+'</div>'+seg('league',LEAGUES.map((n,i)=>[i,LEVELS[i]]),f.league)+
      '<div class="label">'+esc(T('Teams'))+'</div>'+seg('sz',[[1,'1v1'],[2,'2v2'],[3,'3v3']],f.sz)+
      '<div class="label">'+esc(T('Match length'))+'</div>'+seg('len',[[2,'2 min'],[3,'3 min'],[5,'5 min']],f.len)+
      '<div class="row end"><button class="btn alt" type="button" data-a="'+(S?'season':'back')+'">'+esc(T('Back'))+'</button><button class="btn" type="button" data-a="begin">'+esc(T('Start the season'))+'</button></div>';
  }else if(view==='season'&&S){
    const w=where(),t=table(),over=w.stage==='over',cups=S.won.map((n,i)=>n?T('{l} cup × {n}',{l:T(LEVELS[i]),n}):'').filter(Boolean);
    h='<h2>'+esc(T(LEAGUES[S.league]))+'</h2><p class="sub">'+esc(T('Season {n}',{n:S.no})+' · '+S.sz+'v'+S.sz+' · '+T('{n} min',{n:S.len}))+(cups.length?' · <b class="cups">'+esc(cups.join(' · '))+'</b>':'')+'</p>';
    if(over){
      const mine=w.champ===0;
      h+='<div class="next'+(mine?' gold':'')+'"><b>'+esc(mine?T('{c} are champions!',{c:S.me}):T('{c} won the cup.',{c:club(w.champ)}))+'</b><span>'+
        esc(mine?(S.league<2?T('Ready for the {l}?',{l:T(LEAGUES[S.league+1])}):T('You have won it all. Defend it?')):T('You finished number {n} in the league.',{n:w.pos+1}))+'</span></div>';
    }else{
      const o=w.opp,pos=t.findIndex(r=>r.i===o)+1;
      h+='<div class="next"><small>'+esc(w.stage==='league'?T('Round {n} of 5',{n:o}):T(w.stage==='semi'?'Semi-final':'Final'))+'</small><b>'+esc(S.me)+' <i>v</i> '+esc(club(o))+'</b><span>'+
        esc(T('Their bots: {b}',{b:levelText(levels(S.clubs[o].r,S.sz))})+(S.rounds.length?' · '+T('number {n} in the table',{n:pos}):''))+'</span></div>';
    }
    h+='<table class="tbl league"><tr><th>'+esc(T('Club'))+'</th><th>'+esc(T('Played'))+'</th><th>'+esc(T('Won'))+'</th><th>'+esc(T('Lost'))+'</th><th>'+esc(T('Goals'))+'</th><th>+/–</th></tr>'+
      t.map((r,i)=>'<tr class="'+(r.i===0?'me ':'')+(i===3?'cut':'')+'"><td>'+(i+1)+'. '+esc(club(r.i))+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.gf+'–'+r.ga+'</td><td>'+(r.gf-r.ga>0?'+':'')+(r.gf-r.ga)+'</td></tr>').join('')+'</table>';
    if(S.rounds.length===5){
      const line=(g,p)=>g?'<div><span class="'+(winner(g)===g[0]?'w':'')+'">'+esc(club(g[0]))+'</span><b>'+g[2]+' – '+g[3]+(g[4]?' <small>'+esc(T('OT'))+'</small>':'')+'</b><span class="'+(winner(g)===g[1]?'w':'')+'">'+esc(club(g[1]))+'</span></div>':
        '<div><span>'+esc(p?club(p[0]):'?')+'</span><b>v</b><span>'+esc(p?club(p[1]):'?')+'</span></div>';
      const sf=S.cup.length>=2?S.cup:semis();
      h+='<div class="cupbox"><small>'+esc(T('Semi-finals'))+'</small>'+(S.cup.length>=2?line(sf[0])+line(sf[1]):line(null,sf[0])+line(null,sf[1]))+'<small>'+esc(T('Final'))+'</small>'+(S.cup[2]?line(S.cup[2]):line(null,S.cup.length>=2?[winner(S.cup[0]),winner(S.cup[1])]:null))+'</div>';
    }else if(S.rounds.length){
      const last=S.rounds[S.rounds.length-1];
      h+='<p class="note">'+esc(T('Last round')+': '+last.map(g=>club(g[0])+' '+g[2]+'–'+g[3]+' '+club(g[1])).join(' · '))+'</p>';
    }else h+='<p class="note">'+esc(T('Everyone plays everyone once. The top four go on to the semi-finals.'))+'</p>';
    h+='<div class="row end">'+(over?'':'<button class="btn" type="button" data-a="play">'+esc(T('Play the match'))+'</button>')+'<button class="btn'+(over?'':' alt')+'" type="button" data-a="setup">'+esc(T('New season'))+'</button><button class="btn alt" type="button" data-a="back">'+esc(T('Menu'))+'</button></div>';
  }
  c.innerHTML=h;
}
function setup(){
  const up=S&&where().stage==='over'&&where().champ===0?1:0;
  form={me:S?S.me:'Turbo Town',league:S?Math.min(2,S.league+up):0,sz:S?S.sz:clamp(G.teamSize(),1,3),len:S?S.len:G.matchMin()};
  open('setup');
}
$('solo').addEventListener('click',e=>{
  const sb=e.target.closest('[data-seg] button');
  if(sb){const k=sb.parentNode.dataset.seg;form.me=($('clubName')||{}).value||form.me;form[k]=+sb.dataset.v;sb.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===sb)));G.sfx('click');return}
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;G.wake();G.sfx('click');
  if(a==='back')back();
  else if(a==='drill')startDrill(b.dataset.id,+b.dataset.l);
  else if(a==='drills')open('drills');
  else if(a==='tour')startTour();
  else if(a==='first'){close();G.startLocal('practice',{size:1,foes:[{d:'easy'}]})}
  else if(a==='setup')setup();
  else if(a==='season')open('season');
  else if(a==='begin'){form.me=cleanName($('clubName').value)||'Turbo Town';newSeason(form);open('season')}
  else if(a==='play')playSeason();
});
document.addEventListener('backroom:lang',()=>{if(!$('solo').hidden){if($('clubName'))form.me=$('clubName').value;paint()}if(live){$('soloBar')._h='';bar()}});
KB.onChange(()=>{if(live)bar()});

return{
  get live(){return !!live},get kind(){return live?live.kind:''},get cup(){return cup},get view(){return view},
  startDrill,startTour,retry,skip,back,
  openTraining(){open('drills')},openSeason(){if(S)open('season');else setup()},
  // offered once, to a browser that has never played a match (the menu's strip); 'no' or 'done' from then on
  get offer(){return store.get('tour','')===''},
  noOffer(){store.set('tour','no')},
  tick(dt){if(live){if(live.kind==='drill')drillTick(dt);else tourTick(dt)}},
  touch(c){if(!live||c!==G.me())return;if(live.kind==='drill')drillTouch();else{live.touched=true;if(G.held())G.hold(0)}},
  // a goal in free play: true if it was ours to deal with
  goal(team){if(!live)return false;if(live.kind==='drill')drillGoal(team);else{G.boom(team);G.hideBall();G.sfx('goal',null,team);if(TOUR[live.no].name==='Hit the ball')live.goal=team===0;if(!live.goal&&live.over<=0)tourStep(live.no)}return true},
  relabel(){if(live)bar()},
  unlimited:()=>!live||live.kind==='tour',                // boost never runs out in free play and the tour; a drill is one full tank
  // leaving what is on (the menu, or another match): where to go back to, 'drills', 'season' or ''
  leave(){const w=live?(live.kind==='drill'?'drills':''):cup?'season':'';if(live){if(live.kind==='tour')store.set('tour','done');stop()}cup=null;return w},
  reopen(w){if(w==='season'&&S||w==='drills')open(w)},
  pauseText(){return live?(live.kind==='tour'?T('Tutorial'):T('Training')+' · '+T(live.d.name)+' · '+T(LEVELS[live.level-1])):cup?T(LEAGUES[S.league])+' · '+(cup.stage==='league'?T('Round {n} of 5',{n:cup.opp}):T(cup.stage==='semi'?'Semi-final':'Final')):''},
  team(t){return cup&&S?(t===0?S.me:club(cup.opp)):''},
  seasonEnd,
  // for tests
  _:{DRILLS,TOUR,LEVELS,to,get S(){return S},set S(v){S=v},where,table,pairs,play,levels,newSeason,playSeason,get liveState(){return live},bests,seasonEnd}
};
};
