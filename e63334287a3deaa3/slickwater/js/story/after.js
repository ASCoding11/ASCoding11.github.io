/*
 * The city answers (BIBLE.md 8). After each mission: a story in the paper, one call, and Nell's bill, which only ever gets longer.
 *
 *   RP.Story.after(id)      what follows a mission (it hangs on the 'mission' event by itself). Nothing comes during a job, a chase or a talk; if the next
 *                           job starts first, the call waits, and only the newest one is ever rung.
 *   RP.Story.bill()         what Nell is owed
 *
 * Save, in the story's part: ring (whose call is still to come), papers (stories not printed yet), told { id: 1 } (rung already), bill (dollars), how { id: plan }.
 */
(function () {
  'use strict';
  var K = RP.Story, G = RP.G, quiet = 0;
  function S() { var s = RP.part('story', { flags: {} }); s.told = s.told || {}; s.how = s.how || {}; s.papers = s.papers || []; s.bill = +s.bill || 0; return s; }
  // [headline, story] or by the way it was done { loud, clever, quiet }; then the bill: what for, and how much
  var A = {
    'borrowed-time': [['Hearse leaves tow pound without paying', 'Bastion says the car was “released”. The gate says otherwise.'], 'Tea, three. Sandwich, one. Petrol, some. That’s ${n} so far.', 31],
    'lunch-rush': [['Lawyer praises soup', 'Prentiss Cole’s office reports a missing invitation and an excellent lunch.'], 'Soup, three. Jacket, one. Bicycle, bent. That’s ${n} so far.', 74],
    'wedding-cake': [['Wedding ends at the cake', 'Guests at Washington Square stayed for two more hours. The groom did not.'], 'Cake, one, four tiers. Van, one. That’s ${n} so far.', 410],
    'slow-tail': [['Traffic jam blamed on one polite van', 'A grey van crossed Chinatown at nine miles an hour. Drivers behind it have started a club.'], 'Noodles for Fenn, two. Noodles for Pete, one. That’s ${n} so far.', 38],
    'golden-gull': [{
      loud: ['Van enters auction by the wrong door', 'It bid nothing and left with Lot 47. The shutter is being replaced.'], clever: ['Auction house sells gull, loses gull', 'Somebody bid for Lot 47, somebody won it, and nobody has paid for it.'], quiet: ['Auction house loses gull, finds rope', 'Nobody heard a thing. The guard, who may be called Tony, has been asked again.']
    }, 'Supper, five. Bear, feeding of. That’s ${n} so far.', 96],
    'shopping-list': [['Rubbish not collected on the Lower East Side', 'The truck is missing. So is an armoured van, a taxi, and, one shop says, some milk.'], 'Milk, returned. Breakfast, all day. That’s ${n} so far.', 52],
    'keep-it-running': [['Accountant resigns, loudly', 'Hale’s bank has confirmed that a man left at noon. It will not discuss the chair.'], 'Dov, bed and board. Fish, one, not eaten. That’s ${n} so far.', 120],
    'evidence': [['Officer Ed “sure it was here a minute ago”', 'City Patrol has lost a notebook, a uniform and a sandwich. Only the sandwich is urgent.'], 'Soup, sent to the cells. Spoon, not returned. That’s ${n} so far.', 27],
    'forty-seven': [{
      loud: ['Truck collects from jeweller', 'It was not collection day. Lustre House would like its front window back.'], clever: ['Inspector inspects jeweller to the bone', 'The man had a clipboard. Nobody asked him for anything else.'], quiet: ['Bakery blames mice for hole in ceiling', 'The mice also opened a vault next door. City Patrol is looking for tall mice.']
    }, 'Coffee for Dov, nineteen. That’s ${n} so far.', 57],
    'dust-to-dust': [['Coffee tin rescued from recycling', 'Witnesses saw two people hug it. The tin had a seat belt on.'], 'Nothing. That one’s on me. That’s ${n} so far.', 0],
    'last-stop': [['Ghost train light seen under City Hall', 'The station closed in 1945. Somebody has been paying its electricity bill.'], 'Dry socks, four pairs. Fenn, soup, seven. That’s ${n} so far.', 88],
    'safe-deposit': [{
      loud: ['Two ducks and an open gate at bank', 'The ducks are helping with enquiries. The bank says one box is empty and will not say whose.'], clever: ['Bank customer rents box, takes the one beside it', 'Staff called the pair “very ordinary”, which is now the official description.'], quiet: ['Bank wall leaks bricks', 'Six of them, all since Monday. The bank blames the subway. The subway blames the bank.']
    }, 'Plasters. Tea, a lot. No charge for the sitting up. That’s ${n} so far.', 45],
    'three-stories': [['Bastion raids an empty address', 'Forty guards surrounded nobody for an hour. Nobody has not been arrested.'], 'Coffee, Odell, one. That’s ${n} so far.', 2],
    'closing-time': [['Garage under the bridge closed for “improvements”', 'Neighbours say a man read aloud to it for some time first.'], 'Camp beds, five. Soup, thrown. Pot, dented. That’s ${n} so far.', 140],
    'the-viewing': [['Zurich heiress charms Hale Meridian', 'Zurich has been asked and does not know her.'], 'Coat, two days. “Zurich.” That’s ${n} so far.', 89],
    'the-quiet-room': [['Forty buildings wake up belonging to themselves', 'The papers came by hand, before breakfast. Corwin Hale has no comment. He asked for a chair.'], null, 0],
    'bridges': [['Bridges were fine all along', 'Hale Meridian signed the order that shut them. Gus, 71, has his old job back and will open them when he has looked at every rivet.'], null, 0]
  };
  K.AFTER = A;
  K.bill = function () { return S().bill; };
  function calm() { return !RP.Run.cur && !G.over && !G.loading && !G.paused && G.player && !RP.Talk.busy() && !(RP.Alert && RP.Alert.level > 0) && !(RP.Police && RP.Police.level > 0) && !(RP.Phone && RP.Phone.up); }
  K.after = function (id) { var s = S(); if (!A[id] || s.told[id]) return; s.ring = id; s.papers.push(id); if (id === 'the-quiet-room') s.papers.push('bridges'); quiet = 0; RP.writeSave(); };
  function paper(id) { var n = A[id][0]; if (!Array.isArray(n)) n = n[S().how[id]] || n.quiet; if (RP.Phone) RP.Phone.news(n[0], n[1]); }
  function owe(id) {
    var s = S(), a = A[id]; s.bill += a[2]; if (!RP.Phone) return;
    if (id === 'the-quiet-room') { RP.Phone.text('nell', s.bill ? 'The bill: ${n}. Paid. I tore it up. Come and eat.' : 'The bill: nothing. You’d paid it. Come and eat.', { p: { n: s.bill } }); s.bill = 0; RP.writeSave(); return; }
    RP.Phone.text('nell', a[1], { p: { n: s.bill } });
  }
  function ring() {
    var s = S(), id = s.ring, T = RP.Talk, k = 'calls/after-' + id; s.ring = null; s.told[id] = 1; RP.writeSave(); if (!T.S[k]) return owe(id);
    T.set('j', G.player.who !== 'mara'); T.set('quiet', id === 'golden-gull' && s.how[id] === 'quiet'); T.set('few', (+s.flags.deeds || 0) < 120);
    RP.Audio.ui('ok'); RP.after(0.45, function () { RP.Audio.ui('ok'); }); RP.after(1.1, function () { T.play(k, { then: function () { delete T.flags.quiet; RP.after(4, function () { owe(id); }); } }); });
  }
  RP.on('mission', function (id, st) { if (st === 'step') { var m = RP.Run.cur; if (m && m.plan) S().how[id] = m.plan; } else if (st === 'done') K.after(id); });
  RP.sys.add('after', { order: 82, init: nell, clear: function () { quiet = 0; }, frame: function (dt) {
    var s = RP.save.story; if (!RP.Run || !s || !s.ring && !(s.papers && s.papers.length)) return; if (!calm()) { quiet = Math.max(0, quiet - dt); return; } quiet += dt;
    if (s.papers && s.papers.length && quiet > 9) { quiet = 0; paper(s.papers.shift()); RP.writeSave(); return; } if (quiet > 26 && s.ring) { quiet = 0; ring(); }
  } });
  function nell() { if (RP.Phone) RP.Phone.contact('nell', { name: 'Nell', role: 'The diner', acts: [{ t: 'Pay Nell’s bill', sub: function () { return K.bill() ? '$' + K.bill() : RP.t('Nothing owing'); }, no: function () { return !K.bill() ? 'Nothing owing' : RP.Cash.n < K.bill() ? 'Not enough money' : ''; }, fn: function () {
    var s = S(), n = s.bill; if (!n || !RP.Cash.pay(n, 'Nell’s bill')) return; s.bill = 0; RP.writeSave(); RP.Phone.text('nell', 'You paid it? All of it? Are you ill?');
  } }] }); }
})();
