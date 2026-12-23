/*
 * What people in the street say about the last thing you did (BIBLE.md 8): one line, from somebody close by who goes on with their day. On foot,
 * when all is quiet; each line once, the newest mission first. They don't know it was you. Save, in the story's part: street { id: lines said }.
 */
(function () {
  'use strict';
  var K = RP.Story, T = RP.Talk, G = RP.G, t = 25;
  var L = {
    'borrowed-time': ['Did you see that old green car? It went through the gate like the gate had asked for it.', 'Somebody stole a hearse. Well, it is now.', 'My car’s in that pound. Nobody ever breaks MINE out.'],
    'lunch-rush': ['A guy on a bike did forty blocks with three soups. Didn’t spill. I timed him.', 'I called that lawyer. They put me on hold, and I could hear them slurping.'],
    'wedding-cake': ['Best wedding I’ve ever been to. I wasn’t invited.', 'The groom cut the cake with his face.', 'She kept the cake and gave back the ring. That’s math.'],
    'slow-tail': ['I was behind that van. I’ve read a whole book. I’ve started another.', 'Nine miles an hour! My grandmother passed them. She’s a statue.'],
    'golden-gull': ['Four million dollars, for a bird that can’t even fly.', 'They stole the gull and a bear. Who takes the bear?', 'I bid on it. By accident. I was waving at my wife.'],
    'shopping-list': ['My taxi drove past me. I was the driver.', 'Who steals a garbage truck? Full?', 'Somebody stole a milk and brought it back. I don’t know what to think anymore.'],
    'keep-it-running': ['He quit with a chair. I’ve got a desk job. I’m thinking about the desk.', 'He read them the numbers out loud. On the steps. People clapped at the decimals.'],
    'evidence': ['An officer waved at that car. In his own car. That was HIS car.', 'They got robbed. The police. Who do they call?'],
    'forty-seven': ['They robbed a jewelry store on 47th Street. There are ninety of them. How do you even pick?', 'My ring’s from there. I’m not checking. Don’t tell me.'],
    'dust-to-dust': ['I saw a man hug a coffee tin. I went home and called my dad.', 'They stopped a garbage truck for a tin. It had a seat belt on. I cried.'],
    'last-stop': ['I heard a train under City Hall. There’s no train under City Hall.', 'The lights came on down there. Eighty years, and somebody paid the bill.'],
    'safe-deposit': ['Two ducks robbed a bank. That’s not a joke, that’s the whole report.', 'They took one box. ONE. I’d have been there all night.', 'She wouldn’t leave him there. She stood on those steps and she waited.'],
    'three-stories': ['Forty guards, one empty building. They arrested a plant.', 'Everybody’s got a friend who can’t keep a secret. I’m that friend.'],
    'closing-time': ['They shut the garage. He did my brakes for thirty years. He never once said they were fine.', 'They threw soup at them. Good soup, too. What a way to go.'],
    'the-viewing': ['I met the heiress. She asked where the exits were. All of them.', 'Ninety-four floors up, and she asked him who used to live there.'],
    'the-quiet-room': ['There was an envelope under my door. It’s my door. It says so. It’s MY door.', 'My building belongs to my building. I read it out to the whole stairs.', 'Whoever it was, they delivered by hand. All forty. Before breakfast.', 'I don’t know who did it. I made them a sandwich anyway. It’s on the step.']
  };
  K.STREET = L;
  function S() { var s = RP.part('story', { flags: {} }); return s.street || (s.street = {}); }
  // the newest thing done that somebody still has something to say about
  function next() { var o = RP.missions.order, s = S(), i, id; for (i = o.length - 1; i >= 0; i--) { id = o[i]; if (L[id] && RP.Run.done && RP.Run.done(id)) return (s[id] || 0) < L[id].length ? id : null; } return null; }
  K.gossip = function (force) {
    var p = G.player, id = next(), best = null, far = 7, P = RP.Peds; if (!id || !P || !P.near) return false;
    P.near(p.pos.x, p.pos.z, far, function (m, d) { if (d < far && d > 1.2 && !m.keep && (!m.state || !/flee|cower|dive|down|getup/.test(m.state))) { far = d; best = m; } });
    if (!best || !P.say(best, L[id][S()[id] || 0], force)) return false; S()[id] = (S()[id] || 0) + 1; RP.emit('gossip', id); return true;
  };
  RP.sys.add('gossip', { order: 86, step: function (dt) {
    var p = G.player; if (!p || p.vehicle || p.alive === false || RP.Run.cur || G.loading || G.over || T.busy(0) || RP.Alert && RP.Alert.level > 0 || RP.Police && RP.Police.level > 0) { t = Math.max(t, 6); return; }
    t -= dt; if (t > 0) return; t = K.gossip() ? 45 : 1.5;
  } });
})();
