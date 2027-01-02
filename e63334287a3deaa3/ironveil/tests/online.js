/* Warzone's online play is switched off for now (window.WZ_ONLINE in ../index.html). The versus tests keep checking it, so they switch it on before the page does:
     await p.addInitScript(require('./online.js')); */
module.exports = () => { Object.defineProperty(window, 'WZ_ONLINE', { value: true, writable: false }); };
