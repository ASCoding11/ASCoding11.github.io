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
    1: ['load1', '62% 40%', 'UklGRmIAAABXRUJQVlA4IFYAAAAQAwCdASoYAA4APxFysVAsJqSisAgBgCIJSvPowAYZLMAA/vZ6+D9eZszKXWHAYT+XNpZiyq5VSDMXXjJD19RAxgBmy31SVFrSDK10ARLXKTRAVwAAAA=='],
    2: ['load2', '50% 40%', 'UklGRmwAAABXRUJQVlA4IGAAAADQAwCdASoYAA4APxFysFAsJqSisAgBgCIJQBWABDWDQb7X08hCIdAA/tl2BqAToPVvlUKi6j+Y2odcfUUXlS1y51eT/UXaNVcoWOHyE5R9uBd0+9xcrc2BvReFWW5AAAA='],
    3: ['load3', '50% 45%', 'UklGRmQAAABXRUJQVlA4IFgAAADQAwCdASoYAA4APxFwsFAsJiSisAgBgCIJQBYdg83Zznep7euTV/AAyquG8Wj3llp3RwNxgaJogUuBQ0mfRj3flkz4vkirktGdcfA24pZRmMi+2fwOwkAA'],
    4: ['load4', '56% 60%', 'UklGRm4AAABXRUJQVlA4IGIAAACwAwCdASoYAA4APxFysFAsJqSisAgBgCIJQBOgBD0t7GEY00i0gAD+2R7hpS2OeUbYv6Zw3nw8PnoR8K+N8s2jEKkW0jYTMzPyVBr2djAME72NF3VvHwUIB72ZiwooZXHQAA=='],
    5: ['load5', '46% 60%', 'UklGRmIAAABXRUJQVlA4IFYAAACQAwCdASoYAA4APxFysFAsJqSisAgBgCIJYwCdABeZvwt0m/CAAP2M5+h7a3YJsy6k/SLz32azlBId6571iwx1ip1RiMUIY3dwWSWKVprydJ/qu+0AAA=='],
    patrol: ['loadp', '44% 62%', 'UklGRmwAAABXRUJQVlA4IGAAAAAQBACdASoYAA4APxFwsFAsJiSisAgBgCIJQBOgA9j/FIKmAcZ2UnVI0AD930Wg+QPwku2gNI0Rheyh2ho5GePUvFsbrRhmQMFD1ktVZVWSIwzuE293G4Q0EqaRQ1xoAAA='],
    quiet: ['title', '79% 50%', 'UklGRnoAAABXRUJQVlA4IG4AAACQAwCdASoYAA4APxF0sVAsJySisAgBgCIJYgCsAAaYQWRbgr8gAP7LxcGx/sn0zIBDdRidYuZDBPoF9MMdwMA9rNOy4D96HPvNVI7Ds0YYfL88LHujaHQ551+1wPC5845s78cUtyMj4jFNCIAAAA==']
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
      tips: ['Look where you want to go, and the suit follows.', 'The longer you fly without stopping, the faster you go.', 'Punch from high up and you come down on top of them.', 'A dash to the side shakes off rockets.', 'Under a storm you can catch the lightning. It fills every charge you have.', 'Get round behind anything big. It turns more slowly than you do.']
    }
  };
  function say(l) { return l.map(function (r) { return [SR.T(r[0]), SR.T(r[1])]; }); }

  // (on: the story is in the middle of something, so no name and no number)
  W.show = function (id, quiet, on) {
    if (!LS) return Promise.resolve(); var a = ART[quiet ? 'quiet' : id], s = SUIT[quiet ? 'bird' : id === 1 ? 'foot' : id === 2 ? 'kettle' : 'bird'], tips = s === SUIT.bird && !(id > 3 || id === 'patrol') ? s.tips.slice(0, 3) : s.tips;   // (the storm and the rockets come later)
    var r = LS.again({ name: on ? '' : quiet ? SR.GAME_NAME : SR.T(id === 'patrol' ? 'Patrol' : SR.Menu.CH[id][0]), line: on || quiet ? '' : id === 'patrol' ? SR.T('Fly the coast') : SR.T('Chapter {n}', { n: id }), art: 'assets/ui/' + a[0] + '.webp', spot: a[1], spotUp: a[1], tiny: 'data:image/webp;base64,' + a[2], keys: s.keys.map(function (r) { return [r[0], SR.T(r[1]), r[2]]; }), touch: say(s.touch), tips: tips.map(function (t) { return SR.T(t); }) }), e = document.getElementById('ls');
    if (e && window.MutationObserver) new MutationObserver(function () { if (W.asks()) SR.In.unlock(); }).observe(e, { attributes: true, attributeFilter: ['class'] }); return r;
  };
  W.part = function (k) { if (LS) LS.part(k); };
  W.done = function () { return LS ? LS.done() : Promise.resolve(); };
  W.fail = function (t) { if (LS && LS.up) LS.fail(SR.T(t)); };
  W.up = function () { return !!(LS && LS.up); };
  W.asks = function () { return W.up() && !!document.querySelector('#ls.ls-ask'); };
})();
