/*
 * Longspur: start-up. Sorts the systems, builds each in turn behind the loading plate, then hands over to the title
 * (hud.js) or, with no HUD loaded, straight to play.
 *
 * For tests and screenshots only (a browser driven by a script, or ?cam= in the address): ?cam=x,y,z,yaw,pitch parks
 * the camera there with y metres above the ground, ?hour=14.5 sets the clock, and window.__ls is the game (LS).
 */
(function () {
'use strict';
const LS = window.LS, q = new URLSearchParams(location.search);
// The shared loading screen (../loadscreen.js, opened at the top of the page) shows three stages after the download.
const Load = window.LoadScreen && window.LoadScreen.up ? window.LoadScreen : null, STAGE = { land: 'Shaping the land', render: 'Raising the town', folk: 'Saddling up' };
LS.say = function (v) {   // loading progress: a number 0..1 from the land as it is shaped, or the name of the system about to be built
  if (!Load) return; if (typeof v === 'number') { Load.part(v); return; }
  if (STAGE[v]) { Load.step(STAGE[v]); return Load.painted(); }      // (wait for the new words to be on screen before the work holds the page)
};
LS.system({ name: 'main', order: 98, always: true,
  frame() {
    const cam = LS.testCam || q.get('cam'); if (!cam || (LS.byName.player && !LS.testCam)) return;
    const a = cam.split(',').map(Number), c = LS.gfx.cam; c.position.set(a[0], LS.land.h(a[0], a[2]) + (a[1] || 1.7), a[2]); c.rotation.set(a[4] || 0, a[3] || 0, 0); LS.focus.copy(c.position);
  }
});
async function start() {
  LS.boot();
  try { await LS.initAll(LS.say); } catch (e) { console.error(e); if (Load) Load.fail(/WebGL/i.test(e && e.message) ? 'This browser has 3D graphics switched off, so the game can\'t draw. Try another browser or device.' : 'Something went wrong loading the game. Try reloading the page.'); return; }
  LS.gfx.resize();
  if (LS.TEST) window.__ls = LS;
  if (LS.byName.hud && LS.hud) LS.hud.title(); else LS.state = 'play';
  LS.run(); if (Load) await Load.done(); window.__lsReady = true;
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
