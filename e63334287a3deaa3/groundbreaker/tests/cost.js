/* What a frame costs: node tests/play.js "ch=5&cp=1&q=medium" /tmp/x/c 1280 720 tests/cost.js. Draw calls and triangles (all passes), and the game's own script time a step
   (this machine's, not a player's: only good for comparing before and after). The real frame rate needs a real graphics card. */
const bot = require('./bot.js'), L = [{ t: .2 }, { do: "GB.R.renderer.info.autoReset=false;1" }, { do: bot({}) }];
for (let i = 0; i < 6; i++) { L.push({ t: 7 }); L.push({ do: "(function(){var r=GB.R.renderer.info,a=performance.now(),n=60;__T(1);var ms=(performance.now()-a)/n;r.reset();__draw();return JSON.stringify([GB.G.level&&GB.G.level.part,'calls',r.render.calls,'tris',r.render.triangles,'ms/step',+ms.toFixed(2),'foes',GB.G.foes.length,'geo',r.memory.geometries,'tex',r.memory.textures])})()" }); }
exports.list = L;
