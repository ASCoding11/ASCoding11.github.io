// Plays a chapter in Spanish and lists every string the screen asked for that has no Spanish:  MAX=200 node tests/play.js "q=low&ch=1" /tmp/es 640 360 tests/spanish.js
const fs = require('fs'), src = fs.readFileSync(__dirname + '/bot.js', 'utf8'), max = +(process.env.MAX || 200), l = [];
l.push({ do: "window.NOES = {}; const t0 = TW.t; const f = function (e, v) { if (typeof e === 'string' && /[a-zA-Z]{2}/.test(e) && BackRoomLang.get() === 'es' && !(e in TW.ES) && !Object.values(TW.ES).includes(e)) NOES[e] = 1; return t0(e, v); }; TW.t = TW.T = f; 'lang ' + BackRoomLang.get()" }, { do: src });
for (let t = 0; t < max; t += 20) { l.push({ t: 20, until: "TW.Menu.at==='end'" }); l.push({ do: "TW.G.player&&TW.G.player.dead?new Promise(r=>{let n=0,i=setInterval(()=>{if(++n>120||TW.G.running&&TW.G.player&&!TW.G.player.dead){clearInterval(i);r()}},100)}):undefined" }); }
l.push({ shot: 'es' }, { get: 'Object.keys(NOES)' }); l.ctx = { locale: 'es-ES' }; module.exports = l;
