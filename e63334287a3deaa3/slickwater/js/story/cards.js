/*
 * Walter's postcards (BIBLE.md 7). He never left New York, and every year he sent Nell a postcard of New York from New York. She has found the shoebox.
 * One card at a time: she says which place it is, and you go and stand where he stood and take the same picture with your phone. Nothing on the map
 * shows the spot. With the phone's camera up, the card is in the corner to compare; a picture that is nearly right says which way to go.
 *
 *   RP.Story.cards   { LIST, now(): the card you're looking for or null, look(x, z, yaw): how good a picture from there is, next(): ask for one now, step(dt) }
 *
 * LIST: [place, x, z, yaw, pitch]. The pictures (assets/story/cards/<place>.jpg) are taken there in the game: tools/story/cards.js, then cards.py.
 * Words: js/story/lines/cards.js. Save, in the story's part: cards { i: how many are done }.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, X = K.cards = {}, PAY = 120, ALL = 1500, FAR = 90, wait = 150, el = null, thumb = null, was = 0, hush = 0, told = false;
  var L = X.LIST = [
    ['flatiron', 594, 1744, 0.14, 0.24],   // the traffic island north of the prow
    ['washingtonArch', 540, 3103, 2.32, 0.12],   // the lawn, southwest
    ['library', 590, 335, -1.742, 0.097],   // across Fifth Avenue
    ['timesSquare', 14, 25, -3.02, 0.21],   // the plaza, looking uptown
    ['grandCentral', 880, 330, 3.01, 0.11],   // Park Avenue at 40th
    ['rockefeller', 510, -364, -1.57, 0.2],   // the channel gardens, above the rink
    ['columbusCircle', -220, -1137, -1.59, 0.14],   // the park side
    ['bethesda', 212, -2138, 3.14, 0.05],   // under the arcade
    ['bowBridge', 70, -2275, -2.85, 0.01],   // the south shore
    ['guggenheim', 575, -3480, 2.467, 0.16],   // across Fifth Avenue
    ['brooklynBridge', 1595, 5327, 1.23, 0.16],   // by the parked cars on Robert F Wagner Place, both arches of the tower in view (the bridges are shut: nobody can get to Brooklyn)
    ['diner', 1985, 4425, -2.38, 0.05]   // the other side of Canal Street
  ];
  function S() { var s = RP.part('story', { flags: {} }); return s.cards || (s.cards = { i: 0 }); }
  function open() { return RP.Run.done('lunch-rush') && L.length > 0 && S().i < L.length; }
  function free() { return !RP.Run.cur && !G.over && !G.loading && G.player && G.player.alive !== false && !(K.errands && K.errands.now); }
  X.now = function () { return told && open() ? L[S().i] : null; };
  // 'good', or what to do about it: 'closer' 'back' 'left' 'right' 'turnleft' 'turnright', or null: not even near
  X.look = function (x, z, yaw) {
    var c = X.now(); if (!c) return null; var dx = c[1] - x, dz = c[2] - z, d = Math.hypot(dx, dz), s = Math.sin(c[3]), q = Math.cos(c[3]), f = dx * s + dz * q, l = dx * q - dz * s, w = RP.M.wrap(c[3] - yaw); if (d > FAR) return null;
    if (d < 7) return Math.abs(w) < 0.22 ? 'good' : w > 0 ? 'turnleft' : 'turnright'; return Math.abs(f) > Math.abs(l) ? f > 0 ? 'closer' : 'back' : l > 0 ? 'left' : 'right';
  };
  var SAY = { closer: 'Right place. He stood closer', back: 'Right place. He stood farther back', left: 'Right place. He stood more to the left', right: 'Right place. He stood more to the right', turnleft: 'This is the spot. Turn a little left', turnright: 'This is the spot. Turn a little right' };
  function src(c) { return 'assets/story/cards/' + c[0] + '.jpg'; }
  function can() { return typeof document !== 'undefined' && document.body && document.body.appendChild; }
  // the card in the corner while the phone's camera is up
  function corner(on) {
    if (!can()) return; if (!on) { if (thumb) { thumb.remove(); thumb = null; } return; } if (thumb) return; thumb = document.createElement('img'); thumb.alt = ''; thumb.src = src(X.now());
    thumb.style.cssText = 'position:fixed;left:max(22px,4vw);top:max(64px,15vh);width:min(32vw,290px);z-index:60;pointer-events:none;transform:rotate(-2deg);box-shadow:0 6px 24px rgba(0,0,0,.45)'; document.body.appendChild(thumb);
  }
  // the card itself: the picture, then the back with what he wrote
  function show(c) {
    if (!can()) return; hide(); el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:9vh;width:min(76vw,520px,78vh);aspect-ratio:3/2;transform:translateX(-50%) rotate(-1.5deg);z-index:6;pointer-events:none;background:#efe6cf;box-shadow:0 10px 44px rgba(0,0,0,.5);border-radius:3px;overflow:hidden';
    var im = document.createElement('img'); im.alt = ''; im.src = src(c); im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .5s'; var b = document.createElement('div'); b.style.cssText = 'position:absolute;inset:0;padding:7% 6%;display:flex;gap:6%;color:#2b3a55;font:italic 500 clamp(14px,2.7vh,22px)/1.45 Georgia,serif';
    var a = document.createElement('div'); a.style.cssText = 'flex:1.35;border-right:1px solid #b9ad8d;padding-right:5%'; a.textContent = RP.t(X.BACK[c[0]]); var o = document.createElement('div'); o.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:flex-end;font-size:.82em'; o.innerHTML = '<i style="position:absolute;right:6%;top:8%;width:13%;aspect-ratio:4/5;border:2px dotted #9c4a3c;background:#d9c9a4"></i>'; var n = document.createElement('div'); n.textContent = RP.t('Nell. The diner. You know where it is.'); o.appendChild(n); b.appendChild(a); b.appendChild(o); el.appendChild(b); el.appendChild(im); document.body.appendChild(el);
    RP.after(2.4, function () { im.style.opacity = 0; });
  }
  function hide() { if (el) { el.remove(); el = null; } }
  X.BACK = {
    flatiron: 'Dear Nell. This building is thin because the street ran out. Weather fine. Walter.',
    washingtonArch: 'Dear Nell. It is an arch. You can go through it. I went through it. Walter.',
    bethesda: 'Dear Nell. They have put an angel on the plumbing. I approve of that. Walter.',
    bowBridge: 'Dear Nell. A man was proposing here. I held his coat. She is thinking about it. Walter.',
    brooklynBridge: 'Dear Nell. A man offered to sell me this bridge. I asked to see the lock. Walter.',
    grandCentral: 'Dear Nell. Went to look at the trains. Did not take one. Is it soup tomorrow? Walter.',
    library: 'Dear Nell. Millions of books. I asked for one on locks. They had heard of me. Walter.',
    timesSquare: 'Dear Nell. Too loud to write. WALTER.',
    guggenheim: 'Dear Nell. You start at the top, and it lets you down slowly. Walter.',
    columbusCircle: 'Dear Nell. Every distance to New York is measured from here. You are four miles. Walter.',
    rockefeller: 'Dear Nell. They go around in a circle and pay for it. I drove around the block. Same thing. Walter.',
    diner: 'Dear Nell. Ran out of city. Walter.'
  };
  function won() {
    var c = X.now(), s = S(); s.i++; corner(false); hush = 1; if (RP.Phone && RP.Phone.up) RP.Phone.close(); show(c); RP.Cash.add(PAY, 'Postcard'); RP.writeSave(); told = false; wait = 70;
    T.play('cards/' + c[0], { then: function () { hide(); hush = 0; if (s.i >= L.length) { RP.Cash.add(ALL, 'Nell, for the whole wall'); T.play('cards/all'); RP.emit('cards', 'all'); } } });
  }
  function ask() {
    var c = L[S().i]; told = true; if (RP.Phone) RP.Phone.text('nell', X.WHERE[c[0]]); if (!S().i && !S().met) { S().met = true; T.play('cards/first'); }
  }
  X.WHERE = {
    flatiron: 'Postcard: the Flatiron, seen from the north. Take the same picture with your phone. The card shows when the camera is up.', washingtonArch: 'Next postcard: the arch in Washington Square.', bethesda: 'Next postcard: the angel in Central Park. The one on the fountain.', bowBridge: 'Next postcard: Bow Bridge, across the water.',
    brooklynBridge: 'Next postcard: the Brooklyn Bridge, from below, on our side. He never saw the point of the other side.', grandCentral: 'Next postcard: Grand Central, from the street.', library: 'Next postcard: the library with the lions.', timesSquare: 'Next postcard: Times Square. He hated it there.', guggenheim: 'Next postcard: the museum that looks like a cup.', columbusCircle: 'Next postcard: Columbus Circle.', rockefeller: 'Next postcard: Rockefeller Center.', diner: 'Last one in the box, hon. I know where that is. So do you.'
  };
  X.next = function () { wait = 0; };   // (the next card is asked for now)
  X.step = function (dt) {
    if (hush) return; if (!open()) { corner(false); return; } if (!free()) { corner(false); return; } var c = RP.Phone && RP.Phone.cam;
    if (!told) { if (RP.Police && RP.Police.level > 0) return; if (wait > 8 && wait - dt <= 8) T.ready('cards'); wait -= dt; if (wait <= 0 && !T.busy()) ask(); return; }
    corner(!!(c && c.on && !c.self)); if (!c) return; if (c.n > was) { was = c.n; if (c.self) return; var p = G.player.pos, r = X.look(p.x, p.z, RP.Cam.yaw); if (r === 'good') won(); else if (r) RP.emit('toast', RP.t(SAY[r])); }
  };
  RP.sys.add('cards', { order: 84, clear: function () { hide(); corner(false); told = false; hush = 0; wait = S().met ? 12 : 150; was = RP.Phone && RP.Phone.cam ? RP.Phone.cam.n : 0; }, step: X.step });
})();
