/*
 * The settings the screens add to core.js's own (RP.settings), read back here because core.js keeps only what it knows itself.
 *   hudScale 0.8 to 1.5 · hud 'full' | 'quiet' (only what just changed) | 'off' · subSize 'm' | 'l' | 'xl' · subBack: a dark plate behind talk · scenes 'full' | 'short' (js/story/skip.js)
 *   mapTurn: the small map turns with you · units 'auto' (miles in English, kilometres in Spanish) | 'mi' | 'km' · fps: the frame rate in the corner · bright 0.7 to 2: the picture's light (render.js) · wayMarks 'turns' | 'all' | 'off'
 *   keys, pad: what you changed in Controls, { action: ['KeyW'] } (js/input.js) · holdSneak, aimMode 'hold' | 'toggle', padDrive 'triggers' | 'stick', stickCurve, deadZone, touchSize · hints: ones you have seen · names: the city says its names (js/here.js) · full: the whole screen, on a phone (js/page.js)
 */
(function () {
  'use strict';
  var D = { hudScale: 1, hud: 'full', subSize: 'm', subBack: true, scenes: 'full', mapTurn: true, units: 'auto', wayMarks: 'turns', keys: null, pad: null, touchSize: 1, deadZone: 0.15, stickCurve: 2, padDrive: 'triggers', aimMode: 'hold', holdSneak: false, hints: true, names: true, full: false, fps: false, bright: 1 }, s = null, k;
  try { s = JSON.parse(localStorage.getItem('slickwater:settings') || 'null'); } catch (e) {}
  for (k in D) if (!(k in RP.settings)) RP.settings[k] = s && s[k] !== undefined && (D[k] === null || typeof s[k] === typeof D[k]) ? s[k] : D[k];
  RP.prefs = D;
})();
