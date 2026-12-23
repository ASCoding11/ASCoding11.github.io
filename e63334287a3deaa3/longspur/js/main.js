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
let plate = null, bar = null, shown = 0;
LS.say = function (v) {   // loading progress: a number 0..1 from the land, or a system's name
  if (!plate) { plate = document.createElement('div'); plate.id = 'loading'; plate.innerHTML = '<div class="ld"><h1>Longspur</h1><p>' + LS.t('Saddling up') + '</p><div class="ldbar"><i></i></div></div>'; document.getElementById('screens').appendChild(plate); bar = plate.querySelector('i'); }
  if (typeof v === 'number') shown = Math.max(shown, v * 0.6); else { const i = LS.sys.findIndex((s) => s.name === v); if (i >= 0) shown = Math.max(shown, 0.6 + 0.4 * i / LS.sys.length); }
  bar.style.width = Math.round(shown * 100) + '%';
};
LS.system({ name: 'main', order: 98, always: true,
  frame() {
    const cam = LS.testCam || q.get('cam'); if (!cam || (LS.byName.player && !LS.testCam)) return;
    const a = cam.split(',').map(Number), c = LS.gfx.cam; c.position.set(a[0], LS.land.h(a[0], a[2]) + (a[1] || 1.7), a[2]); c.rotation.set(a[4] || 0, a[3] || 0, 0); LS.focus.copy(c.position);
  }
});
async function start() {
  LS.boot(); LS.say(0);
  try { await LS.initAll(LS.say); } catch (e) { console.error(e); if (plate) plate.querySelector('p').textContent = LS.t('Something went wrong loading the game. Try reloading the page.'); return; }
  LS.gfx.resize(); if (plate) { plate.classList.add('out'); setTimeout(() => plate && plate.remove(), 700); }
  if (LS.TEST) window.__ls = LS;
  if (LS.byName.hud && LS.hud) LS.hud.title(); else LS.state = 'play';
  LS.run(); window.__lsReady = true;
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();
