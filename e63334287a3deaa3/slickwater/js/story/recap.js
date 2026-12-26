/*
 * Where were we (RP.Story.recap()): come back after a while and Nell writes what happened last, and what is waiting. A day away is enough; once a visit.
 * Save, in the story's part: seen (the day you last played, in ms).
 */
(function () {
  'use strict';
  var K = RP.Story, G = RP.G, AWAY = 20 * 3600e3, due = 0, t = 0;
  var L = {
    'borrowed-time': 'You two were just back from the funeral, hon. In the hearse you stole. Now you want to know who bought your dad’s loan. I know a way in. It’s soup.',
    'lunch-rush': 'Where were we, hon? Hale’s lawyer has forty buildings in a briefcase, and he’s getting married. I’ve made a cake. It has a plan in it.',
    'wedding-cake': 'Last time, you ruined a wedding, and it turned out she was grateful. Now there’s a gray van that goes wherever you go. Slowly.',
    'slow-tail': 'You’ve got Bastion’s big radio now, and you’ve got Fenn. She eats like three people. Your dad hid something in a brass seagull. It’s up for auction.',
    'golden-gull': 'You stole a seagull, hon. Inside there was a list, in your dad’s writing. A taxi. Something armored. A garbage truck. And milk.',
    'shopping-list': 'You’ve got everything on the list, and I’ve got a garbage truck behind my diner. Cousin Dov is quitting his job today. He’ll need a ride.',
    'keep-it-running': 'Dov is on my couch, with a chair he won’t explain. City Patrol has your dad’s notebook. Jonah says all he has to do is get arrested.',
    'evidence': 'You’ve got the notebook back. And a detective’s attention. The loan is due Friday, hon. Fifty-eight thousand. There’s a jeweler who owes this city some honesty.',
    'forty-seven': 'You paid Hale, with his own money. He sent it back. So it was never about the money. Also my nephew’s been tidying. I don’t like the look of that shelf.',
    'dust-to-dust': 'Your dad’s back on his shelf, seat belt on. You two said some things to each other, and it was about time. Fenn’s gone down into an old station. She’s late.',
    'last-stop': 'Fenn’s dry again. Now you know what key 219 is for: a box on Wall Street. It’s your dad’s own bank job, hon. The one he never did.',
    'safe-deposit': 'You’ve got the long key. But they were waiting for you outside. Six of us knew. I’ve been counting forks and not looking at anybody.',
    'three-stories': 'It was Odell. I know. I charged him for a coffee today, first time in thirty years. Now Hale knows we know, and he’s coming for the garage.',
    'closing-time': 'They’ve got the garage. You’ve all got cots, behind my kitchen. And there’s one door left in that tower. Mara’s borrowed my good coat.',
    'the-viewing': 'You’ve seen the top floor. Two locks, thirty feet apart, two people. Your dad built it for you two, hon. Eat something before you go.'
  };
  K.RECAP = L;
  function S() { return RP.part('story', { flags: {} }); }
  function last() { var o = RP.missions.order, i; for (i = o.length - 1; i >= 0; i--) if (RP.Run.done(o[i]) && RP.missions.list[o[i]].kind === 'story') return o[i]; return null; }
  K.recap = function () { var id = last(); if (!id || !L[id] || !RP.Phone) return false; RP.Phone.text('nell', L[id]); return true; };
  RP.sys.add('recap', { order: 87, start: function (how) { var s = S(), n = Date.now(); due = how !== 'new' && s.seen && n - s.seen > AWAY ? 6 : 0; s.seen = n; t = 0; },
    step: function (dt) { if ((t += dt) > 60) { t = 0; S().seen = Date.now(); } if (due <= 0 || RP.Run.cur || G.loading || RP.Talk.busy(0)) return; due -= dt; if (due <= 0) K.recap(); } });
})();
