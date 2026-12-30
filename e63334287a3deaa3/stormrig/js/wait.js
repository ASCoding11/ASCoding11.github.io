/*
 * The wait before a chapter (SR.Wait): the site's shared loading screen (../loadscreen.js) with the chapter's own picture (assets/ui/load*.webp),
 * the keys of the suit it is played in, and one thing worth knowing.
 *   Wait.show(id, quiet, on) → a promise that ends once it is on screen · Wait.part(0..1) how much has arrived · Wait.done() · Wait.fail(why) · Wait.up() ·
 *   Wait.asks() there is a button on it (it did not load), so the mouse must be free
 * The very first wait, before any of the game's scripts are here, is at the top of <body> in index.html. With ?test in the address there is none.
 * The pictures are the game itself, 1440 wide, made small with .github/scripts/loadart.py, which also prints the tiny copy of each.
 */
(function () {
  'use strict';
  var LS = SR.test ? null : window.LoadScreen, W = SR.Wait = {};
  var ART = {
    1: ['load1', '63% 50%', 'UklGRoQAAABXRUJQVlA4IHgAAAAQBACdASoYAA4APxFysFAsJqSisAgBgCIJbAC2yCP8btPLlasKPo17GAD+5B+JsCj1JSbTJ5rkOY5uDqCX9KwVqELY88LBThl9W1j9oZZ0t9/MD8B6+gG2yWYZTC3I66uO2Byoo3Hy/UF/2FvQ3uYhQ2+e98msAAA='],
    2: ['load2', '50% 90%', 'UklGRmQAAABXRUJQVlA4IFgAAADwAwCdASoYAA4APxFysFAsJqSisAgBgCIJZACw7BoynzsTmqikpKI4AP7bWrkLgHuI0GFzTWsnFQjGCiKW9mWFWB911cxOgO1msIQSwuLMi39qqwokgAAA'],
    3: ['load3', '41% 100%', 'UklGRmwAAABXRUJQVlA4IGAAAADQAwCdASoYAA4APxFysVCsJqSisAgBgCIJQBOmUABpVdv1IPkfhmAA/NMFdd3gb/R+QnfyF6KQxoQmxG9CQpUEY0uy0KZPBmXwiVgoi5DXN7lfoYXuNPL/AZDH7pf6gAA='],
    4: ['load4', '59% 85%', 'UklGRoYAAABXRUJQVlA4IHoAAACwAwCdASoYAA4APxFysFAsJqSisAgBgCIJZQC06B4zFHB6z/opAAD+2m4YYb+wPZeTCNTAc59FG3mvyCqv7a4CQ80VeSQeyG1BhKaRJCqT9Zy72VaUEjZPBKcUIEfCv0g42W6ZCHk8xj4sZCWFIAhv8N3yBvxQz4AAAA=='],
    5: ['load5', '46% 55%', 'UklGRoYAAABXRUJQVlA4IHoAAADwAwCdASoYAA4APxFysFAsJqSisAgBgCIJQBOgAl45vzV9MeMuoD5AAPqIZuEoRqAm9jv0IDVX4CgBEotw3zjAR0eFykrL+DTJl0uyCExDLsRU3ofUL4aAABD/Ffncz3motSxxh89h6pru7Ieeuc5Hep3XkcNwGPAAAA=='],
    patrol: ['loadp', '41% 75%', 'UklGRnIAAABXRUJQVlA4IGYAAACwAwCdASoYAA4APxFysFAsJqSisAgBgCIJQBOmUAA0vXvFPzy0EAD+zZ1yTy5t2cVPUjbqDz1CtvcT7po5nEKDfazLSGMck0yAugYkz+3gUUrtBIEzG1EZjgJtJL5EeCvCH7Hv4AA='],
    quiet: ['title', '79% 50%', 'UklGRnwAAABXRUJQVlA4IHAAAACwAwCdASoYAA4APxF4slEsJ6SisAgBgCIJaACdAC0i5n0ZxN3PAAD+589WecerTRWxt59in9DgSLEai25KK9KZAsJvbRimTi5l/w29bkiY7gFvhpDLKx1dmTB1IVLNSFt7JWAXX7MIMnlbIbIxIXAA']
  };
  // what is on the keys (short: there is room for a few words; third, the actions, for a player who has changed them), what is on the buttons of a touch screen, and what helps
  var SUIT = {
    foot: {
      keys: [['W A S D', 'Move', 'up left down right'], ['C', 'Crouch', 'crouch'], ['Shift', 'Run: loud', 'sprint'], ['Left_click', 'Hold, let go: throw a bolt', 'fire'], ['E', 'Use, take, climb in', 'use']],
      touch: [['Left thumb', 'Move'], ['Right thumb', 'Look'], ['Duck', 'Quieter, harder to see'], ['Throw', 'Throw a bolt'], ['Use', 'Use, take, climb in']],
      tips: ['Guards see you by light. Keep to the dark and wait for backs to turn.', 'Throw a bolt and guards go to look at the noise. Then go the other way.', 'Running is loud. Crouching is quiet, and much harder to see.']
    },
    kettle: {
      keys: [['W A S D', 'Move', 'up left down right'], ['Left_click', 'Ram', 'fire'], ['Right_click', 'Rivets', 'aim'], ['Q', 'Hook', 'sprat'], ['V', 'Slam the floor', 'melee'], ['Shift', 'Charge', 'sprint'], ['F', 'Boil Over', 'beam']],
      touch: [['Left thumb', 'Move'], ['Right thumb', 'Look'], ['Ram', 'Three in a row throws them'], ['Hook', 'Reel them in'], ['Boil', 'Steam on everyone near']],
      tips: ['Ram three times in a row. The third one throws them.', 'Throw them at a wall. It hurts more than the floor does.', 'A charge does the most damage. Take a run at it.', 'When they are all round you, open every valve at once.']
    },
    bird: {
      keys: [['Shift', 'Fly: point where you look', 'sprint'], ['Space C', 'Up, down', 'jump crouch'], ['Left_click', 'Blast', 'fire'], ['Right_click', 'Hold: heavy blast', 'aim'], ['Q', 'Hold, let go: sprats', 'sprat'], ['F', 'The Big Light', 'beam'], ['V', 'Punch, or dive strike', 'melee'], ['R', 'Catch the lightning', 'storm']],
      touch: [['Left thumb', 'Move. Push right out to fly'], ['Right thumb', 'Look'], ['Blast', 'Hold to keep firing'], ['Sprats', 'Hold, look across them, let go'], ['Light', 'The Big Light'], ['Dive', 'Come down on top of them']],
      tips: ['Look where you want to go, and the suit follows.', 'The longer you fly without stopping, the faster you go.', 'Punch from high up and you come down on top of them.', 'Three punches in a row, and the last one sends them flying.', 'Fly at a wall and your boots catch it. Look away while you still hold fly, and you shoot off it.', 'A dash to the side shakes off rockets.', 'Under a storm you can catch the lightning. It fills every charge you have.', 'Get round behind anything big. It turns more slowly than you do.']
    }
  };
  function say(l) { return l.map(function (r) { return [SR.T(r[0]), SR.T(r[1])]; }); }

  // (on: the story is in the middle of something, so no name and no number)
  W.show = function (id, quiet, on) {
    if (!LS) return Promise.resolve(); var a = ART[quiet ? 'quiet' : id], s = SUIT[quiet ? 'bird' : id === 1 ? 'foot' : id === 2 ? 'kettle' : 'bird'], tips = s === SUIT.bird && !(id > 3 || id === 'patrol') ? s.tips.slice(0, 5) : s.tips;   // (the storm and the rockets come later)
    var r = LS.again({ name: on ? '' : quiet ? SR.GAME_NAME : SR.T(id === 'patrol' ? 'Patrol' : SR.Menu.CH[id][0]), line: on || quiet ? '' : id === 'patrol' ? SR.T('Fly the coast') : SR.T('Chapter {n}', { n: id }), art: 'assets/ui/' + a[0] + '.webp', spot: a[1], spotUp: a[1], tiny: 'data:image/webp;base64,' + a[2], keys: s.keys.map(function (r) { return [r[0], SR.T(r[1]), r[2]]; }), touch: say(s.touch), tips: tips.map(function (t) { return SR.T(t); }) }), e = document.getElementById('ls');
    if (e && window.MutationObserver) new MutationObserver(function () { if (W.asks()) SR.In.unlock(); }).observe(e, { attributes: true, attributeFilter: ['class'] }); return r;
  };
  W.part = function (k) { if (LS) LS.part(k); };
  W.done = function () { return LS ? LS.done() : Promise.resolve(); };
  W.fail = function (t) { if (LS && LS.up) LS.fail(SR.T(t)); };
  W.up = function () { return !!(LS && LS.up); };
  W.asks = function () { return W.up() && !!document.querySelector('#ls.ls-ask'); };
})();
