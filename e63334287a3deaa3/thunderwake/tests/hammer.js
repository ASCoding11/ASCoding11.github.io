// The hammer in numbers, in the practice yard:  node tests/play.js "q=low&ch=yard" /tmp/h 640 360 tests/hammer.js      Every line should start with ok.
const l = [{ t: .5 }], keys = o => ({ do: `TW.In.fake=${JSON.stringify(o)};0` });
const start = n => ({ do: `(()=>{var P=TW.G.player,h=P.hammer;TW.In.fake={};P.god=true;TW.stopScripts();TW.G.foes.slice().forEach(function(f){f.dispose()});if(h.st!=='hand'){h.release();h.own(P)}P.place(8,null,24,Math.PI);TW.Cam.snap(Math.PI,-.02);h.n=${n || 0};window.G0=TW.G.time;window.hits=[];window.maxx=0;window.far=0;return 0})()` });
const foe = (x, z, k) => ({ do: `(()=>{var f=TW.Foes.man('${k || 'draug'}',${x}+8,null,${z},{yaw:0});f.brain=TW.Foes.IDLE;(window.FF=window.FF||[]).push(f);f.h0=f.hp;return 0})()` });
const none = { do: 'window.FF=[];0' }, ok = (name, js) => l.push({ get: `(()=>{var P=TW.G.player,h=P.hammer,F=window.FF||[],r=(()=>{${js}})();return (r[0]?'ok   ':'FAIL ')+${JSON.stringify(name)}+'  '+r[1]})()` });
const tap = [keys({ aim: true }), { t: .06 }, keys({}), { t: .3 }], full = [keys({ aim: true }), { t: .9 }, keys({}), { t: .3 }];
// out and back through one man: hurt both ways
l.push(none, start(), foe(0, 14), { t: .4 }, ...tap, { t: 2, until: "TW.G.player.hammer.st==='stuck'||TW.G.player.hammer.p.z<4" }); ok('it goes out and hits', "F[0].h1=F[0].hp;return [F[0].hp<F[0].h0,'hp '+F[0].h0+' to '+Math.round(F[0].hp)+', hammer '+h.st+' at z '+h.p.z.toFixed(1)]");
l.push({ do: 'window.c0=TW.G.time;0' }, ...tap, { t: 3, until: "TW.G.player.hammer.st==='hand'" }); ok('it comes back to the hand and hits again', "return [h.st==='hand'&&F[0].hp<F[0].h1,'hp now '+Math.round(F[0].hp)+', home in '+(TW.G.time-c0).toFixed(2)+' s']");
l.push(none, start(), { t: .4 }, ...tap, { t: 3, until: "TW.G.player.hammer.st==='stuck'||TW.G.player.hammer.L>30" }, foe(2.6, 12), { t: .1 }, ...tap, { t: 3, until: "TW.G.player.hammer.st==='hand'" }); ok('called back, it goes through a man 2.6 m to the side', "return [F[0].hp<F[0].h0,'hp '+Math.round(F[0].hp)]");
// bend: turn the view while it flies
l.push(none, start(), { t: .4 }, ...tap, keys({ look: [-.018, 0] }), { t: .7, until: "TW.G.player.hammer.st!=='out'" }, keys({})); ok('it bends the way you look', "return [Math.abs(h.p.x-8)>4,'sideways '+(h.p.x-8).toFixed(1)+' m, out to z '+h.p.z.toFixed(1)]");
// round a shield: a straight throw is stopped, the way back is not
l.push(none, start(), foe(0, 12, 'jotun'), { t: .4 }, ...tap, { t: 1.4, until: "TW.G.player.hammer.st!=='out'" }); ok('a shield (if he has one up) or a big man takes a hit', "return [F[0].hp<=F[0].h0,'hp '+F[0].h0+' to '+Math.round(F[0].hp)+', shield '+!!F[0].shield]");
// pin
l.push(none, start(), foe(0, 13), { t: .4 }, ...full, { t: 2, until: "TW.G.player.hammer.st!=='out'&&TW.G.player.hammer.st!=='hand'" }, { t: .2 }); ok('a full throw pins', "return [h.st==='pin'||h.foe||!F[0].alive,'hammer '+h.st+', hp '+Math.round(F[0].hp)]");
// charge fills when it lies (thrown at the ground in front) under the sky, bolt spends it and chains
l.push(none, start(), { do: 'TW.Cam.snap(Math.PI,-.35);0' }, { t: .2 }, ...tap, { t: 3, until: "TW.G.player.hammer.st==='stuck'" }, { do: 'window.n0=TW.G.player.hammer.n;0' }, { t: 2 }); ok('lying out under the sky fills it', "return [h.n>n0+.8,n0.toFixed(2)+' to '+h.n.toFixed(2)+' in 2 s']");
l.push(none, start(3), foe(0, 14), foe(2, 13), foe(-2, 12.6), { t: .5 }, keys({ bolt: true }), { t: .06 }, keys({}), { t: 1.2 }); ok('lightning hits one and jumps', "return [F.filter(f=>f.hp<f.h0).length>1,F.map(f=>Math.round(f.hp)).join()+' left, charge '+h.n.toFixed(1)]");
l.push(none, start(3), foe(0, 22.4), foe(1.6, 24), { t: .4 }, keys({ whirl: true }), { t: 1 }); ok('whirl hurts all round', "return [F.every(f=>f.hp<f.h0),F.map(f=>Math.round(f.hp)).join()+' left, charge '+h.n.toFixed(2)]");
l.push(none, start(), foe(0, 21), foe(2, 22), { t: .4 }, keys({ slam: true }), { t: .06 }, keys({}), { t: 1.2 }); ok('slam hurts those near', "return [F.every(f=>f.hp<f.h0),F.map(f=>Math.round(f.hp)).join()+' left']");
l.push(none, start(), foe(0, 22), { t: .4 }, { do: 'TW.G.player.belt=1;TW.G.player.can.belt=true;0' }, keys({ belt: true }), { t: .1 }, keys({}), { t: .6 }, keys({ fire: true }), { t: .06 }, keys({}), { t: .7 }); ok('the belt doubles a blow', "return [F[0].h0-F[0].hp>=60||!F[0].alive,'one blow took '+Math.round(F[0].h0-F[0].hp)+', belt left '+P.beltT.toFixed(1)]");
module.exports = l;
