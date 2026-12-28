// node e63334287a3deaa3/kerfuffle/tests/bots-check.js
// Rule tests for the computer players' choices: the block between the BOT CHOICES marks in index.html.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const SM=new Function(src.match(/\/\/ \[BOT CHOICES\n([\s\S]*?)\/\/ BOT CHOICES\]/)[1]+'return SM')();
let n=0,bad=0;const ok=(name,c)=>{n++;if(!c){bad++;console.log('FAIL: '+name)}};

// launch: the game's own sum
const h={d:16,a:38,b:5.8,g:1};
const low=SM.launch(h,0,1,1,false),high=SM.launch(h,120,1,1,false);
ok('more damage launches further',Math.hypot(high.vx,high.vy)>Math.hypot(low.vx,low.vy));
ok('heavier flies less',Math.hypot(SM.launch(h,80,1.4,1,false).vx,0)<SM.launch(h,80,.74,1,false).vx);
ok('direction',SM.launch(h,50,1,-1,false).vx<0);
ok('a downward hit pops a grounded fighter up',SM.launch({d:11,a:275,b:4,g:.6},50,1,1,true).vy<0);

// shots
const f={x:0,y:0,hw:18,hh:76},shot={x:200,y:-40,vx:-10,vy:0,r:14,P:{},life:40,max:60};
const t=SM.eta(shot,f,30);ok('a shot coming in is seen',t>10&&t<20);
ok('a shot going away is not',SM.eta({...shot,vx:10},f,30)===-1);
ok('a shot too far off to matter yet is not',SM.eta({...shot,x:900},f,30)===-1);
ok('a shot passing overhead is not',SM.eta({...shot,y:-200},f,30)===-1);
ok('a pillar about to erupt underfoot is',SM.eta({x:10,y:0,vx:0,vy:0,r:40,life:30,max:34,P:{drop:1,arm:14,tall:160}},f,30)===10);

// protected
ok('respawning is protected',SM.shielded({state:'respawn',inv:0}));
ok('blinking is protected',SM.shielded({state:'air',inv:60}));
ok('a roll is not',!SM.shielded({state:'dodge',inv:16}));
ok('nor is a roll seen over the network',!SM.shielded({state:'dodge',inv:30,remote:true})&&!SM.shielded({state:'ledge',inv:30,remote:true}));
ok('someone blinking over the network is',SM.shielded({state:'run',inv:30,remote:true}));

// target
const c=(id,d,o)=>Object.assign({id,d,dmg:0,open:false,onMe:false,safe:false,person:false,claims:0},o);
ok('nearest on Easy',SM.pickTarget([c('a',300),c('b',100,{dmg:0}),c('c',150,{dmg:150,open:true})],null,0)==='b');
ok('skips the protected one',SM.pickTarget([c('a',50,{safe:true}),c('b',500)],null,0)==='b');
ok('takes the protected one if it is all there is',SM.pickTarget([c('a',50,{safe:true})],null,0)==='a');
ok('no more than two on one person',SM.pickTarget([c('p',50,{person:true,claims:2}),c('b',500)],null,0)==='b');
ok('the person is still picked if alone',SM.pickTarget([c('p',50,{person:true,claims:2})],null,2)==='p');
ok('Hard goes for the one nearly out',SM.pickTarget([c('a',100),c('b',160,{dmg:140})],null,2)==='b');
ok('the current one wins a near-tie',SM.pickTarget([c('a',100),c('b',120)],'b',2)==='b');
ok('but not a far one',SM.pickTarget([c('a',100),c('b',400)],'b',2)==='a');

// openings
ok('a broken shield, once seen',SM.opening({state:'dizzy',st:20},12)>0);
ok('not before it has been seen',SM.opening({state:'dizzy',st:4},12)===0);
const grab={t:28,grab:[5,8]};
ok('a missed grab is not used before the reaction time',SM.opening({state:'atk',move:grab,mf:grab.grab[1]+9},12)===0);
ok('a missed grab',SM.opening({state:'atk',move:grab,mf:16},6)>0);
ok('a grab still reaching is not an opening',SM.opening({state:'atk',move:grab,mf:6},6)===0);
ok('a jab is never an opening',SM.opening({state:'atk',move:{t:14,hits:[{f:[3,5]}]},mf:12},6)===0);
ok('the end of a Smash',SM.opening({state:'atk',move:{t:38,big:1,hits:[{f:[12,15]}]},mf:24},6)>0);
ok('a Smash being charged is not',SM.opening({state:'atk',charging:true,move:{t:38,big:1,hits:[{f:[12,15]}]},mf:0},6)===0);
ok('a fighter seen only over the network, with nothing filled in',SM.opening({state:'atk'},6)===0&&SM.seen({})===0);

// the Super's biggest hit
ok('Super with shots',SM.superHit({proj:[{d:7,g:.55},{d:7,g:.55}]}).d===7);
ok('Super with a finishing blow',SM.superHit({hits:[{d:2},{d:14,g:1.1}]}).d===14);
ok('Super that is only a strike',SM.superHit({strike:{}})===null);

// the levels
ok('Easy never punishes, finishes, follows up or goes off the edge',[SM.T.punish,SM.T.finish,SM.T.combo,SM.T.guardEdge,SM.T.recover].every(a=>a[0]===0&&a[1]<=a[2]));
console.log(bad?bad+' of '+n+' failed':'all '+n+' passed');process.exit(bad?1:0);
