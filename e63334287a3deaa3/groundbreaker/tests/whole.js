/* A whole chapter from its first second to the end card, played by the bot: node tests/play.js "ch=2&q=low" /tmp/x/w 640 360 tests/whole.js. Prints which part it had reached when. */
const bot = require('./bot.js'), L = [{ t: .2 }, { do: bot({ watch: 1 }) }];
for (let i = 0; i < 12; i++) { L.push({ t: 60, until: "GB.Menu.at==='end'" }); L.push({ do: "JSON.stringify([GB.Menu.at,GB.G.level&&GB.G.level.part,GB.G.player&&GB.G.player.pos.toArray().map(Math.round),window.__log&&__log.slice(-3)])" }); }
exports.list = L;
