// The two houses on the yard and the long night's field are shut: nobody can stand where no enemy can come. Prints ok or BAD per line.
// PORT=8000 node tests/play.js "q=low&ch=yard" /tmp/shut 960 540 tests/shut.js
const say = (name, js) => ({get: `(function(){var W=TW.W,r=(function(){${js}})();return (r===true?'ok   ':'BAD  ')+${JSON.stringify(name)}+(r===true?'':' '+JSON.stringify(r))})()`});
module.exports = [{t: .5},
  {do: `TW.stopScripts();(function(){var W=TW.W,st=.25,seen={'0,0':1},q=[[0,0,TW.G.player.pos.y]],v=new THREE.Vector3(),o=window.__walk=[];while(q.length){var a=q.pop();o.push([a[0]*st,a[1]*st]);[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var i=a[0]+d[0],j=a[1]+d[1],k=i+','+j;if(Math.abs(i*st)>30||Math.abs(j*st)>30||seen[k])return;v.set(a[0]*st,a[2],a[1]*st);W.move(v,d[0]*st,d[1]*st,.36,1.75);if(Math.hypot(v.x-i*st,v.z-j*st)>.06)return;var g=W.ground(v.x,v.z,a[2],.5);if(Math.abs(g.y-a[2])>.6)return;seen[k]=1;q.push([i,j,g.y])})}})();0`},
  say('the player can walk the field', `return __walk.length>20000||__walk.length`),
  say('the player cannot get into either house', `var n=__walk.filter(function(p){return Math.hypot(p[0]+17,p[1]+3)<1.8||Math.hypot(p[0]-18,p[1]+16)<1.6}).length;return n===0||n`),
  say('an enemy has a way to everywhere the player can stand', `var n=__walk.filter(function(p){return !W.navOk(p[0],p[1])&&!W.path(0,0,p[0],p[1],2600,5)}).length;return n===0||n`),
  say('no enemy can be put inside a house', `var n=0;[[-17,-3,.3,1.5,4.5],[18,-16,-1.2,1.3,3.5]].forEach(function(h){for(var a=-h[3];a<=h[3];a+=.5)for(var b=-h[4];b<=h[4];b+=.5){var c=Math.cos(h[2]),s=Math.sin(h[2]);if(W.navOk(h[0]+c*a+s*b,h[1]-s*a+c*b))n++}});return n===0||n`)];
