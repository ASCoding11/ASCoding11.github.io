/*
 * Say Squish!: what gets written on the photos (window.SQWords). The same photo gets the same words on every phone: the choice comes from
 * the photo's own numbers, never from Math.random. {a} and {b} are names. All lines are our own.
 */
(function (G) {
  'use strict';
  var SQ = G.SQ || require('./core.js'), T = {
    flat: ['{a} came in at half height.', '{a}, freshly ironed.', 'Someone stood on {a}. Twice.', '{a} is now a rug.', '{a} by {b}. Mixed media, floor.', 'We asked {a} to squeeze in.'],
    down: ['{a}, moments after "watch this".', '{a} takes a lie down.', 'Gravity 1, {a} 0.', '{a} saw the ceiling. Nice ceiling.', 'The floor would like to thank {a}.', '{a} was told to look natural.'],
    air: ['{a} left the ground and the plan.', '{a} thought it was a video.', 'Not pictured: {a} landing.', '{a}, seconds from regret.', 'Nobody told {a} to jump.'],
    hid: ['{a} is behind {b}. Honest.', 'Lovely photo of the back of {b}, says {a}.', '{b} makes a better door than a window, {a}.', 'If you look closely you still can\'t see {a}.', 'Somewhere in here: {a}.'],
    ouch: ['{a} heard "squish" and took it badly.', '{a} was fine until just now.', '{b} says it was an accident.', '{a} would like to speak to a teacher.'],
    out: ['{a} almost made it.', 'Best foot forward, {a}.', '{a}\'s good side: the left edge.', 'The camera cut {a}. It was nothing personal.'],
    off: ['{a} has left the stage. Quickly.', '{a} is not in this one. Listen for the crash.', 'Thump. That was {a}.'],
    tired: ['{a} has been smiling since Tuesday.', '{a}\'s cheeks have resigned.'],
    grin: ['{a} practised this in the mirror.', 'One for {a}\'s fridge.', '{a} woke up like this.', 'Teeth by {a}.', '{a} found the light.'],
    all: ['A nice one! Quick, frame it.', 'Everyone behaved. Suspicious.', 'Nobody was hurt in this picture.'],
    none: ['A lovely picture of the backdrop.', 'Nobody turned up.', 'Wall, floor. Lovely.'],
    // Not Me!
    found: ['{a} hid in plain sight.', 'There you are, {a}.', '{a}, master of standing there.', 'Case closed. It was {a}.'],
    gone: ['{a} was never here.', '{a} has an alibi.', 'Not pictured: {a}.', '{a} has gone very quiet.'],
    behind: ['{a} is using {b} as a wall.', '{b} makes a lovely curtain, says {a}.', '{a} is not behind {b}. Stop looking.', '{b} has been framed by {a}.'],
    // Do As I Say
    rebel: ['Everyone did it except {a}.', '{a} does things their own way.', 'One of these is not like the others, {a}.'],
    deaf: ['{a} heard something else.', '{a} was thinking about lunch.', '{a} is still working out what that meant.', '{a} would prefer not to.'],
    obey: ['Everybody did as they were told. Once.', 'Well trained, the lot of them.', 'Nobody argued. Eerie.'],
    // Selfie Stick
    bomb: ['Photo by {a}. Ruined by {b}.', '{b} was not invited, says {a}.', '{a} wanted this one alone.', '{a}\'s holiday, starring {b}.'],
    self: ['{a} took 40 of these.', '{a} and their best friend, {a}.', '{a}, by {a}.', 'New profile picture for {a}.'],
    // Grandma's Cake
    caught: ['{a} was just looking.', 'Crumbs on {a}. Case closed.', '{a} says it was like that already.', '{a} has never seen a cake before in their life.', 'Grandma is not angry, {a}. She is disappointed.'],
    tray: ['{a} is holding that for a friend.', 'What cake? asks {a}, holding cake.', '{a} brought this one from home.', 'Nobody look above {a}\'s head.'],
    loot: ['{a} is having a party later. You are not invited.', '{a} calls it a balanced diet.', '{a} only came for the cake.', 'Dinner is ruined, {a}.'],
    // Ducks in a Row
    parade: ['{a} is their mother now.', '{a} left the house alone this morning.', 'The ducklings voted. {a} won.', 'Everybody quack for {a}.', '{a} has a following.'],
    spilled: ['{a} went down. So did the parade.', 'Every duckling for itself, thanks to {a}.', '{a} was a mother for four seconds.', 'The ducklings have seen enough of {a}.', '{a} trips, ducklings leave.'],
    chick: ['{a} and one loyal friend.', 'It is a short parade, {a}, but a proud one.', 'One duckling believes in {a}.', '{a} says one is plenty.'],
    fan: ['{a} finally got the photo with {b}.', '{b} has no idea who {a} is.', '{a} will be framing this one. {b} will not.', 'Best day of {a}\'s life. An ordinary one for {b}.', '{a} has told everybody that {b} is a close friend.'],
    choo: ['{a} did warn everybody. Sort of.', 'It was the sunflowers. It was always the sunflowers.', '{a} feels so much better now.', 'Nobody will be standing next to {a} again.', '{a}: one sneeze, no regrets.'],
    blown: ['{b} was standing much too close to {a}.', '{b} has stopped trusting {a}.', '{a} sneezed. {b} left.', '{b} would like a towel, please.'],
    held: ['{b} sat on it before it got out.', '{b} saved the photo. {a} has a headache.', 'Bless you, {a}. Said {b}, from on top.', '{a} was so close. So was {b}.'],
    aloft: ['{a} had the best view in the park.', '{a} has friends in low places.', 'It is lovely up there, says {a}.', '{a} got the high end. Ask nobody how.'],
    seat: ['{a} sat down so that {b} could go up.', '{b} is up there because {a} is down here.', '{a} was holding {b} up. Nobody asked {a} to.', '{b} says thank you to {a}, from a height.'],
    whee: ['{a} did not plan to fly today.', '{a} has left the see-saw.', '{a} went up. The see-saw stopped. {a} did not.', 'Somebody catch {a}, please.'],
    escape: ['{a} got away from {b}. This time.', '{b} was one step behind {a}, all day.', 'No photos of {a}, please. Sorry, {b}.', '{b} came all this way for the back of {a}\'s head.', '{a} was gone before {b} said hello.'],
    lurk: ['{a} was not hanging around {b}. Honest.', '{a} has been asked to leave {b} alone.', '{b} had seen {a} coming for a while.', '{a} stood next to {b} a bit too long.', 'Nobody waits near {b} by accident, {a}.'],
    lonely: ['Not one duckling picked {a}.', '{a} came for ducks. {a} got none.', '{a} quacked. Nobody came.', 'The ducklings looked at {a} and kept walking.', '{a} is good with animals. Just not these.'],
    // One Scarf
    trip: ['{a} and {b} went fishing. Look at that.', 'One scarf, two villains: {a} and {b}.', '{a} and {b} swear it was an accident.', 'Never walk between {a} and {b}.', '{a} and {b} are not sorry. Nor is the scarf.'],
    rack: ['{a} did all that with a coat stand.', '{a} and a coat stand. A dangerous pair.', 'The coat stand was {a}\'s idea.', '{a} brought furniture to a party. It worked.', 'Somebody take the coat stand off {a}.'],
    tangled: ['{a} did not see the scarf.', '{a} is warm, at least.', 'Wool 1, {a} 0.', '{a} lay down for this one. Not on purpose.', '{a} would like to be unwrapped now.'],
    clear: ['{a} is only here for the warm neck.', '{a} stayed on both feet. That counts.', 'Nobody tripped {a}. Nobody noticed {a} either.', '{a} wore the scarf properly. How dull.', 'Half a scarf, all of {a}.'],
    // Wedding Crush
    four: ['{a} is one person. Honestly.', 'Four tickets were sold to {a}.', '{a} brought {a}, {a} and {a}.', 'The whole view, and {a} is all of it.', '{a} has never run so far to stand still.'],
    twins: ['{a} has met {a} before.', '{a} was asked to stay put. {a} was not.', 'Two for the price of {a}.', '{a} waved at {a}. {a} waved back.', 'Nobody told {a} it was one each.'],
    nowhere: ['{a} was behind the camera the whole way.', 'A lovely long picture of no {a} at all.', '{a} is just past the edge. Both edges.', 'Every hill is in it. {a} is not.', '{a} went the other way.'],
    hatwin: ['{a} married into the right family.', 'The album is theirs now. Thank you, {a}.', '{a} is related to everybody who matters.', 'A lovely day for {a}\'s side of the church.', '{a} did not come here to be in the background.'],
    hatloss: ['{a} is here for the food anyway.', 'Wrong hats, {a}. Sorry.', '{a} will bring this up at every birthday.', '{a} was told there would be more cousins.', 'A brave face from {a}\'s side of the church.'],
    hataway: ['{a} won this from the car park.', '{a} is just out of shot, cheering.', 'The family won. Nobody has told {a}.', '{a} sent the family in first.', 'Not pictured: {a}, very proud.'],
    // Beach Ball
    toe: ['{a} had one toe on the line and no shame.', 'Any closer and {a} changes teams.', '{a} is guarding the border. Nobody asked.', 'One more step and {a} needs a passport.', '{a} measured it. Twice.'],
    boot: ['{a} sent it over. No apology.', 'Beach ball, with love from {a}.', '{a} has one good leg and no regrets.', 'That is their ball now. Signed, {a}.', '{a} kicked it, then smiled. In that order.'],
    beached: ['A lovely photo of a ball, and some of {a}.', '{a} and the ball are very close.', 'Somebody should have kicked it, says {a}.', 'Behind that ball is {a}\'s whole holiday.', '{a} brought the ball home. Nobody asked.'],
    lost: ['Wrong towel, {a}.', '{a} went over to say hello. Mid-photo.', '{a} got lost on a beach four steps wide.', '{a}\'s shirt says one team. {a}\'s feet say the other.'],
    rolled: ['{a} met the ball.', '{a} tried to stop it. It did not stop.', 'Flat {a}, round ball.', '{a} is now also a towel.'],
    sunny: ['{a} is having a nice day at the beach.', '{a} did nothing and it worked.', 'Sun, sand and {a}.'],
    pied: ['{b} says sorry. {b} is not sorry, {a}.', '{a} asked for a small slice.', 'That is not sun cream, {a}.', '{b} sends {a} their love. And a pie.', '{a} never saw it coming. {a} sees nothing now.', 'Somewhere under there is {a}.'],
    armed: ['{a} still has one. Nobody move.', '{a} came to throw, not to smile.', 'Put it down, {a}. Slowly.', '{a} is saving that for somebody special.'],
    clean: ['Not a drop on {a}. Suspicious.', '{a} would like to thank everybody\'s bad aim.', '{a} ironed that face this morning.'],
    baker: ['{a} delivers.', '{a} did most of this and would do it again.', 'All {a}\'s own work.', '{a} should not be left alone with dessert.'],
    asleep: ['Five statues and a cake.', 'Grandma saw nothing. Nothing at all.', 'Everybody froze. Very natural.'],
    // Take a Seat
    throne: ['{a}, seated. {b}, not.', '{a} is saving this seat for {a}.', '{a} has the best seat in the house. And the only one.', 'Long may {a} reign.', '{b} will stand, thanks to {a}.'],
    stand: ['{a} prefers to stand, apparently.', '{a} was told there would be chairs.', '{a} sat down. Sadly not on anything.', '{a} is thinking of the floor.'],
    // Pile Up
    top: ['{a} can see their house from up there.', '{a}, now with a view.', 'The air is thin around {a}.', '{a} did not get here alone, but will say so.'],
    base: ['{a} does not get paid for this.', '{a} used to be taller.', 'Everybody say thank you to {a}.', '{a} has one itchy nose and no free hands.'],
    ground: ['{a} has both feet on the floor. Sensible.', 'Everyone climbed except {a}.', '{a} is guarding the carpet.'],
    drop: ['{a} took this on the way down.', '{a} will not be paying for that phone.', 'The phone survived. {a} is thinking about it.'],
    clearout: ['A lovely picture of a curtain, by {a}.', 'Not one face in it. {a} is very proud.', '{a} missed. Everybody. On purpose.', '{a} says the wall is the best bit.', '{a} took a photo of where they all were.'],
    cropped: ['{b} says {a} was never there.', '{b} cut {a} out. They were friends this morning.', 'Just out of shot: {a}. Thanks, {b}.', '{a} was here. {b} says not.', '{b} had room for {a}. {b} kept that quiet.', '{a} went left. The camera did not.'],
    kept: ['{b} tried everything. {a} is still in it.', '{b} could not shake {a} off.', '{a} did not come here to be cut out.', '{a} stuck to that frame like gum.'],
    twinned: ['{a} is a perfect {b}. {b} is worried.', 'One {b} is plenty. Thanks, {a}.', 'Which one is {b}? {a} will not say.', '{a} has been practising being {b}.', 'Same pose, same face, somehow. {a} and {b}.'],
    cracked: ['{a} is not how {b} remembers it.', 'This mirror is broken. Ask {a}.', '{a} is doing an impression of somebody else.', '{b} looked in the mirror and {a} had gone out.', '{a} reflects badly on {b}.'],
    shook: ['{a} gave the mirror the slip.', '{b} cannot keep up with {a}.', '{a} lost their own reflection.', '{a} did that on purpose, {b}.', 'No {a} in this mirror.'],
    shadowed: ['{a} cannot get rid of {b}.', '{b} knew what {a} was going to do.', '{a} has a second {a}, run by {b}.', 'Nowhere to hide from {b}, {a}.', '{a} was far too easy to copy.'],
    milliner: ['{a} is mostly hat now.', 'Somewhere under there: {a}.', '{a} has a hat for every mood, all at once.', '{a} would like a taller door.', 'Nobody tell {a} which one suits.'],
    bare: ['{a} came home with nothing but hair.', '{a} is above hats. Allegedly.', '{a} had one a second ago.', 'A bold look from {a}: head.', '{a} says hats were never the point.'],
    onehat: ['{a} went for quality.', 'One hat. {a} is making it work.', '{a} likes to keep it simple.', '{a} only needed the one. Apparently.'],
    guilty: ['It was {a}. It was always {a}.', '{a} would like to blame the dog.', 'Mystery solved. Hello, {a}.', '{a} looks far too calm about this.', 'Green cloud, courtesy of {a}.'],
    lonepuff: ['{a} did that all alone.', 'A big cloud, and nobody there for it. Poor {a}.', 'Everyone had {a} worked out.', '{a} will have to enjoy it by themselves.'],
    doggone: ['It was the dog. {a} can stop staring at people.', 'The dog did it. {a} owes somebody an apology.', '{a} blames the dog. For once, rightly.', 'Good dog? {a} thinks not.'],
    whiffed: ['{a} stood in exactly the wrong place.', '{a} will not be forgetting this photo.', 'That face is for framing, {a}.', '{a} chose their spot badly.', '{a} held their breath too late.'],
    fresh: ['{a} saw it coming and left.', 'Fresh air for {a}.', '{a} is a very good detective.', '{a} stood well clear and smiled about it.'],
    sorry: ['{a} took a nice photo by accident.', 'Everybody is in it. {a} is furious.', '{a} tried to lose them. They all came along.', 'A lovely group photo. {a} can only say sorry.']
  };
  function pick(l, n) { return l[Math.abs(n) % l.length]; }
  // the funniest true thing about a photo: { t: words, a, b } (a and b are places in the list of players, or -1)
  // used: { kind: how often it has been said this show, line: true }, so the album doesn't tell one joke six times
  function caption(pic, salt, used) {
    used = used || {}; var best = null, seen = 0, good = 0, n = salt || 0; pic.at.forEach(function (p, i) { n += Math.round(Math.abs(p.x) * 97 + p.z * 31) * (i + 3); });
    function offer(k, v, a, b) { v -= (used[k] || 0) * 0.7; if (!best || v > best.v) best = { k: k, v: v, a: a, b: b >= 0 && b < 8 ? b : -1 }; }
    var kind = pic.kind, wrong = []; function bit(i) { return pic.hold > 0 ? pic.hold >> 3 * i & 7 : 0; }
    pic.at.forEach(function (p, i) {
      var r = kind === 'pano' ? Object.assign({}, (pic.sum || pic.rows)[i], { by: -1, copies: pic.rows[i].by }) : kind === 'mirror' ? Object.assign({}, pic.rows[i], { by: -1, of: pic.rows[i].by }) : kind === 'who' ? Object.assign({}, pic.rows[i], { by: -1, it: pic.rows[i].by }) : kind === 'ball' || kind === 'wedding' ? Object.assign({}, pic.rows[i], { by: -1, team: pic.rows[i].by }) : kind === 'scarf' ? Object.assign({}, pic.rows[i], { by: -1, mate: pic.rows[i].by }) : kind === 'ducks' ? Object.assign({}, pic.rows[i], { by: -1, ducks: pic.rows[i].by }) : kind === 'hats' ? Object.assign({}, pic.rows[i], { by: -1, hats: pic.rows[i].by }) : kind === 'fans' ? Object.assign({}, pic.rows[i], { by: -1, fan: pic.rows[i].by }) : pic.rows[i], q = ((n * (i + 7)) % 13) / 26, inn = r.out < 0.7; if (r.see > 0.5) seen++; if (r.see > 0.7 && r.smile > 0.7) good++; if (kind === 'orders' && !r.star) wrong.push(i); var by = r.by; if (SQ.BITS[kind]) { r = { by: -1, out: r.out, see: r.see, star: r.star, pts: r.pts, fan: r.fan }; if (kind === 'cake' && by === 99 && !p.off) offer('caught', 3.7 + q, i); }
      if (SQ.behind(pic, i)) { var cut = SQ.missed(pic); if (cut === pic.at.length - 1) offer('clearout', 4.2 + q, i); else if (!cut) offer('sorry', 2.6 + q, i); return; }
      if (kind === 'camera' && !p.off && r.see < SQ.CAM.out && (r.out > 0.5 || r.by < 0)) offer('cropped', 2.7 + q, i, pic.hold); else if (kind === 'camera' && r.see > 0.8) offer('kept', 2 + q, i, pic.hold);
      if (p.off) offer('off', 2.2 + q, i); else if (p.flat > 0.25 && inn && kind === 'ball') offer('rolled', 3.7 + q, i); else if (p.flat > 0.25 && inn) offer('flat', 3.6 + q, i, r.by); else if (p.down > 0.15 && inn) offer(kind === 'selfie' && pic.hold === i ? 'drop' : 'down', 3.4 + q, i, r.by); else if (p.air && inn && pic.order !== 'jump') offer('air', 2.9 + q, i, r.by); else if (p.ouch > 0 && inn && r.see > 0.4) offer('ouch', 2.3 + q, i, r.by);
      if (p.off || !inn && kind !== 'class') return;
      if (kind === 'hide') { if (r.see > 0.8) offer('found', 2.5 + q, i); else if (r.star) offer('gone', 2.8 + q, i); else if (r.by >= 0 && r.by < 8 && r.see < 0.5) offer('behind', 2.7 + q, i, r.by); }
      else if (kind === 'orders') return;
      else if (kind === 'cake') { var v = bit(i); if (by === 99) return; if (v >= 6) offer('loot', 3 + q, i); else if (v & 1) offer('tray', 2.9 + q, i); }
      else if (kind === 'stools') { if (r.star) { var b2 = -1; pic.at.forEach(function (o, k) { if (!pic.rows[k].star && !o.off) b2 = k; }); offer('throne', 2.7 + q + (pic.props.length < 2 ? 1 : 0), i, b2); } else offer('stand', 2.4 + q, i); }
      else if (kind === 'pile') { if (r.star) offer('top', 2.6 + bit(i) * 0.4 + q, i); else if (by > 0) offer('base', 2.2 + by * 0.4 + q, i); else if (!bit(i)) offer('ground', 1.8 + q, i); }
      else if (kind === 'who') {
        var src = whoSpot(pic);
        if (i === r.it) offer(pic.at.some(function (o, j) { return j !== i && src && SQ.fumed(null, o, src); }) ? 'guilty' : 'lonepuff', 3.3 + q, i);
        else if (src && SQ.fumed(null, p, src)) offer('whiffed', 2.7 + q, i); else if (r.it === pic.at.length) offer('doggone', 2.8 + q, i); else offer('fresh', 2 + q, i);
      }
      else if (kind === 'mirror') {
        if (r.of >= 0) { if (r.star) offer('twinned', 3 + q, i, r.of); else if (r.pts < 60) offer('cracked', 2.6 + q, i, r.of); }
        else { var copy = -1; pic.rows.forEach(function (o, k) { if (o.by === i) copy = k; }); if (copy >= 0) { if (r.pts >= 120) offer('shook', 3.1 + q, i, copy); else if (r.pts < 40) offer('shadowed', 2.8 + q, i, copy); } }
      }
      else if (kind === 'hats') { if (r.star) offer('milliner', 2.9 + bit(i) * 0.15 + q, i); else if (!r.hats) offer('bare', 2.7 + q, i); else if (r.hats === 1) offer('onehat', 2 + q, i); }
      else if (kind === 'ducks') { if (p.down > 0) offer('spilled', 3.6 + q, i); else if (r.star && r.ducks > 1) offer('parade', 2.6 + r.ducks * 0.2 + q, i); else if (r.ducks === 1) offer('chick', 2.3 + q, i); else if (!r.ducks) offer('lonely', 2.6 + q, i); }
      else if (kind === 'seesaw') { var low = pic.rows.findIndex(function (o, j) { return !pic.at[j].off && o.out > 0.6; }); if (r.pts) { if (p.air) offer('whee', 3.2 + q, i); offer('aloft', (r.star ? 2.9 : 2.2) + q, i); if (low >= 0) offer('seat', 2.7 + q, low, i); } }
      else if (kind === 'sneeze') { var nose = bit(i), hit = -1; pic.at.forEach(function (o, j) { if (!(bit(j) & 1) && bit(j) & (nose & 4 ? 4 : 2)) hit = j; }); if (nose & 1 && nose & 4 && hit >= 0) offer('held', 3.3 + q, i, hit); else if (nose & 1 && nose & 2) { offer('choo', (r.star ? 3 : 2.3) + q, i); if (hit >= 0) offer('blown', 3.1 + q, i, hit); } }
      else if (kind === 'fans') { if (p.held >= SQ.FANS.nosy - 0.01 && bit(i) !== i) offer('lurk', 3 + q, i, bit(i)); else if (r.pts >= SQ.FANS.got) offer('fan', (r.star ? 3.2 : 2.8) + q, i, bit(i)); else if (r.pts && r.fan >= 0) offer('escape', 2.5 + q, i, r.fan); }
      else if (kind === 'scarf') { if (p.down > 0) offer('tangled', 2.7 + q, i); else if (r.star && r.mate === i) offer('rack', 3.1 + q, i); else if (r.star && r.mate >= 0) offer('trip', 3.1 + q, i, r.mate); else if (r.pts) offer('clear', 1.9 + q, i); }
      else if (kind === 'pano') { if (r.copies > 3) offer('four', 3.2 + q, i); else if (r.copies > 1) offer('twins', 2.2 + q + r.copies * 0.2, i); else if (!r.copies) offer('nowhere', 2.3 + q, i); }
      else if (kind === 'wedding') { if (r.pts > 100) offer('hatwin', 2.7 + q, i); else if (r.pts === 100) offer('hataway', 2.4 + q, i); else if (inn && !r.pts) offer('hatloss', 2.6 + q, i); }
      else if (kind === 'ball') { if (r.pts && pic.hold >> 3 * i & 2) offer('boot', 3.1 + q, i); else if (r.star) offer('toe', 2.9 + q, i); else if ((p.x > SQ.middle({ n: pic.at.length, hold: pic.hold }) ? 1 : 0) !== r.team) offer('lost', 2.7 + q, i); else if (!r.pts) offer('beached', 2.6 + q, i); else if (r.see > 0.7) offer('sunny', 2.1 + q, i); }
      else if (kind === 'pie') { if (by >= 0) offer('pied', 2.9 + q, i, by); else if (r.star) offer('baker', 3.2 + q, i); else if (bit(i) & 1) offer('armed', 2.5 + q, i); else if (r.see > 0.8) offer('clean', 2.3 + q, i); }
      else if (kind === 'selfie' && pic.hold === i) { var b = -1; pic.rows.forEach(function (o, k) { if (k !== i && o.see > 0.45 && (b < 0 || o.see > pic.rows[b].see)) b = k; }); if (b >= 0) offer('bomb', 2.8 + q, i, b); else if (r.see > 0.8) offer('self', 2.5 + q, i); }
      else if (r.by >= 0 && r.by < 8 && r.see < 0.3 && inn) offer('hid', 2.6 + q, i, r.by); else if (r.out > 0.35 && r.out < 0.95) offer('out', 1.9 + q, i); else if (r.see > 0.7 && p.held > 2.4) offer('tired', 2.4 + q, i); else if (r.see > 0.9 && r.smile > 0.9) offer('grin', 1.2 + q, i);
    });
    if (kind === 'orders') { if (!wrong.length) offer('obey', 3.2, -1); else if (wrong.length === 1 && pic.at.length > 2) offer('rebel', 4.2, wrong[0]); else offer('deaf', 2.6, wrong[n % wrong.length]); }
    if (kind === 'cake' && pic.rows.every(function (r) { return r.by !== 99; })) offer('asleep', 3.1, -1); if (kind !== 'hide' && kind !== 'camera' && !SQ.BITS[kind] && !seen) offer('none', 9, -1); else if (kind === 'class' && good === pic.at.length) offer('all', 9, -1); if (!best) best = { k: kind === 'hide' ? 'none' : 'all', a: -1, b: -1, v: 0 };
    var l = T[best.k]; if (best.b < 0) l = l.filter(function (s) { return s.indexOf('{b}') < 0; }); used[best.k] = (used[best.k] || 0) + 1; for (var i = 0; i < l.length && used[pick(l, n)]; i++) n++; var t = pick(l, n); used[t] = 1; return { t: t, i: T[best.k].indexOf(t), a: best.a, b: best.b, k: best.k, v: best.v };
  }
  // the words of a caption that came with the photo (cap: k which list, i which line, a and b who); '' if there is no such line
  function line(cap) { var l = Object.prototype.hasOwnProperty.call(T, cap.k) ? T[cap.k] : [], t = l[cap.i] || ''; return t.indexOf('{a}') >= 0 && cap.a < 0 || t.indexOf('{b}') >= 0 && cap.b < 0 ? '' : t; }
  // where the cloud was in a finished Who Was It? photo: on a person, or on the dog
  function whoSpot(pic) { var it = pic.rows[0] ? pic.rows[0].by : -1; return it >= 0 && it < pic.at.length ? pic.at[it] : (pic.props || []).filter(function (b) { return b.k === 15; })[0] || null; }
  // one or two words for one person in a photo
  function tag(p, r, pic) {
    var k = pic ? pic.kind : 'class', cut; if (k === 'camera' && SQ.behind(pic, pic.rows.indexOf(r))) { cut = SQ.missed(pic); return cut === pic.rows.length - 1 ? 'Cut them all out!' : cut ? 'Cut out ' + cut : 'They’re all in it'; } if (p.off) return 'Fell off!'; if (k === 'camera' && r.see < SQ.CAM.out && (r.out > 0.5 || r.by < 0)) return 'Cut out!';
    if (k === 'hide') return r.star ? 'Vanished!' : r.see > 0.8 ? 'Caught!' : r.see > 0.5 ? 'Half hidden' : 'Sneaky';
    if (k === 'who') { var it = r.by, src = whoSpot(pic); return pic.rows.indexOf(r) === it ? 'It was me!' : src && SQ.fumed(null, p, src) ? 'Phew-ee!' : r.star ? 'Safe, together!' : 'Well clear'; }
    if (k === 'orders') return !r.star ? 'Not that!' : r.see > 0.8 ? 'Perfect!' : r.see < 0.3 ? 'Did it, unseen' : 'Did it!';
    if (k === 'cake') { var v = pic.hold >> 3 * pic.rows.indexOf(r) & 7; return r.by === 99 ? 'Caught!' : v >= 6 ? 'Full basket!' : v > 1 ? 'Got away!' : v ? 'Hands full' : 'No cake'; }
    if (k === 'stools') return r.star ? 'Seated!' : p.down > 0.1 ? 'Knocked off' : p.air ? 'In mid-air' : 'No seat'; if (k === 'pile') return r.star ? 'Top of the pile!' : r.by > 1 ? 'Strong!' : r.by > 0 ? 'Holding up' : r.pts ? 'Going up' : 'On the floor';
    if (k === 'sneeze') { var z = pic.hold > 0 ? pic.hold >> 3 * pic.rows.indexOf(r) & 7 : 0; return z & 1 ? z & 4 ? 'Squashed!' : z & 2 ? pic.rows.some(function (o, j) { return (pic.hold >> 3 * j & 3) === 2; }) ? 'AH-CHOO!' : 'Sneezed alone' : 'Still tickling' : z & 2 ? 'Blown over' : z & 4 ? 'Squashed it!' : r.pts ? 'Kept clear' : r.out > 0.6 ? 'Not in it' : 'Hidden'; }
    if (k === 'seesaw') return r.pts ? p.air ? 'Flying!' : r.star ? 'Best view!' : 'Up high' : r.out > 0.6 ? 'Down low' : 'Hidden';
    if (k === 'fans') return r.pts >= SQ.FANS.got ? (r.pts > SQ.FANS.got ? 'Got it, and got away!' : 'Got the photo!') : p.held >= SQ.FANS.nosy - 0.01 ? 'Caught hanging about' : p.off ? 'Off the edge' : r.pts ? 'Dodged a fan' : 'No photo';
    if (k === 'mirror') return r.by >= 0 ? r.pts >= 150 ? 'Spot on!' : r.star ? 'Good copy!' : r.pts > 0 ? 'Nearly' : 'Not even close' : r.pts >= 150 ? 'Lost them!' : r.star ? 'Shook them off' : r.pts > 0 ? 'Half copied' : 'Copied';
    if (k === 'hats') return r.star ? 'Best dressed!' : r.by > 1 ? r.by + ' hats' : r.by ? 'One hat' : 'Bare head';
    if (k === 'ducks') return p.down > 0 ? 'Lost the lot' : r.star ? 'Longest line!' : r.by > 1 ? r.by + ' ducklings' : r.by > 0 ? 'One duckling' : r.pts ? 'No ducklings' : p.air ? 'Mid-hop' : 'Hidden';
    if (k === 'scarf') return p.down > 0 ? 'Tangled' : r.star ? 'Best catch!' : r.pts > 60 ? 'Caught one' : r.pts ? 'On your feet' : p.air ? 'Mid-hop' : 'Hidden';
    if (k === 'pano') return ['Not there', 'Just the one', 'Twins!', 'Triplets!', 'All four!'][r.by] || '';
    if (k === 'wedding') return r.pts > 100 ? 'Winning side!' : r.pts === 100 ? 'Family won it' : r.pts ? 'A draw' : p.flat > 0.25 ? 'Squashed' : p.down > 0 ? 'Down the aisle' : r.see > 0.1 ? 'Outnumbered' : 'Not in it';
    if (k === 'ball') return p.flat > 0.25 ? 'Rolled over' : r.star ? 'Toe on the line!' : (p.x > SQ.middle({ n: pic.at.length, hold: pic.hold }) ? 1 : 0) !== r.by ? 'Wrong towel' : r.pts ? pic.hold >> 3 * pic.rows.indexOf(r) & 2 ? 'Big boot!' : 'Clean towel' : 'Ball in the way';
    if (k === 'pie') return r.by >= 0 ? 'Creamed!' : r.star ? 'Pie champion' : r.see > 0.8 ? 'Spotless' : r.see > 0.3 ? 'Half in' : 'Hiding';
    if (k === 'selfie' && r.star) return r.pts >= 120 ? 'Your selfie!' : r.pts ? 'You had it' : 'Oops';
    if (r.see < 0.1) return r.out > 0.6 ? 'Not in it' : 'Hidden'; if (p.flat > 0.2) return 'Pancake'; if (p.down > 0.1) return 'Timber!'; if (p.air) return 'Airborne'; if (k === 'class' && r.star && r.pts >= 150) return 'Star shot!'; if (k === 'selfie' && r.pts >= 45) return 'Photobomb!'; if (r.pts >= (k === 'camera' ? SQ.CAM.front * 0.92 : 92)) return 'Perfect!'; if (p.ouch > 0) return 'Oof!'; if (r.see > 0.6 && r.smile < 0.35) return 'No smile'; if (r.out > 0.4) return 'Half in'; if (r.see < 0.55) return 'Peekaboo'; return 'Nice';
  }
  // what the photographer shouts, and one line on what counts
  var SAY = { jump: ['JUMP!', 'Be in the air when it flashes'], left: ['LEFT!', 'Everyone to the left'], right: ['RIGHT!', 'Everyone to the right'], front: ['FRONT ROW!', 'Right up to the camera'], back: ['BACK ROW!', 'Up against the cloth'], huddle: ['GROUP HUG!', 'Touch two people'], spread: ['SPREAD OUT!', 'Nobody near you'], nosmile: ['NO SMILING!', 'Keep moving. Still people smile'], grin: ['BIG SMILE!', 'Stop just before the flash'], freeze: ['FREEZE!', 'Keep moving. Stop right at the flash'], star: ['ON THE STAR!', 'All of you. Yes, all'],
    // the photographer changed their mind (said when it happens), and two things at once
    'left>right': ['No, RIGHT!', 'The other left! Go!'], 'right>left': ['No, LEFT!', 'I meant my left. That way!'], 'front>back': ['No, BACK ROW!', 'Too close! Up against the cloth'], 'back>front': ['No, FRONT ROW!', 'I can\'t see anybody! Come here'],
    'huddle>spread': ['No, SPREAD OUT!', 'Not that close! Nobody touching'], 'grin>nosmile': ['No, NO SMILING!', 'That was awful. Keep moving'],
    'left+jump': ['LEFT and JUMP!', 'Get there, then be in the air'], 'right+jump': ['RIGHT and JUMP!', 'Get there, then be in the air'], 'back+jump': ['BACK ROW and JUMP!', 'Get there, then be in the air'], 'huddle+jump': ['HUG and JUMP!', 'Get close, then be in the air'],
    'left+grin': ['LEFT and SMILE!', 'Get there and stop just before the flash'], 'right+grin': ['RIGHT and SMILE!', 'Get there and stop just before the flash'],
    'front+nosmile': ['FRONT ROW, NO SMILE!', 'Right up close. Keep moving'], 'back+nosmile': ['BACK ROW, NO SMILE!', 'Against the cloth. Keep moving'] };
  var LINES = { who: ['Such a lovely garden!', 'Big smiles! Deep breaths!', 'Closer together, please!', 'Who brought the dog?', 'Is somebody feeling all right?'], mirror: ['Mirror, mirror!', 'Snap! Are you two twins?', 'Which one is the real one?', 'Hold that pose. Both of you.', 'Somebody is a very bad mirror.'], hats: ['Hats on! All of them!', 'Chin up, or they slide!', 'Somebody has too many!', 'Is that a duck up there?', 'Very smart. Very tall.'], camera: ['Is this thing on?', 'Everybody in? No? Good.', 'Left a bit. My left.', 'What a lovely curtain!', 'Nobody move! Except the ones moving.'], seesaw: ['Whose cat is that?', 'I can only fit the high end in!', 'Lean the other way! Your other way!', 'Nobody feed the cat!', 'Hold still up there!'], sneeze: ['Mind the flowers, please!', 'Who keeps sniffing?', 'Is it dusty in here?', 'Nobody breathe in!', 'Smile! And tissues ready!'], pano: ['A nice slow sweep. Nobody move!', 'Hold still, it is a long one!', 'Everybody in it once, please. Once!', 'Mind the edges, it all joins up!', 'Left to right! Or was it right to left?'],
    wedding: ['Both families, please! Both!', 'Lovely hats! Which one is Dave?', 'Mind the bride! Mind the BRIDE!', 'Elbows are not a gift!', 'One big happy family! Sort of!'], fans: ['One at a time! No pushing!', 'Is that who I think it is?', 'No autographs, just photos!', 'Act natural. More natural!', 'Who is with who? Smile anyway!'], ducks: ['Lovely day at the pond!', 'Mind the little ones!', 'In a row, please. A row!', 'Quack! No? Quack!', 'Nobody step on anybody!'], scarf: ['Lovely scarves! Who knitted those?', 'Closer, you two. No, closer!', 'Mind the wool. Too late.', 'On your feet, everybody!', 'It was a gift. Be nice to it.'], ball: ['One big happy beach!', 'Mind the ball. Not that ball.', 'Lovely sunshine. Hold still!', 'Who brought a ball?', 'Towels straight, everybody!'], class: ['Everybody squeeze in!', 'Lovely. Now over here!', 'Hmm. Try this side.', 'Wrong lens. There!', 'Closer! Closer than that!'], hide: ['Which one of you did it?', 'I can see feet.', 'Stop moving, cactus.', 'Somebody is breathing.', 'Right. Nobody leave.'], orders: ['Wait for it…', 'Listen carefully…', 'Now then…', 'Are we ready?', 'Eyes on me…'], selfie: ['Whose phone is that?', 'Do the duck face!', 'Get my good side!', 'One for the group chat!', 'Hold it steady!'], cake: ['Shhh. She\'s asleep.', 'She counts the slices, you know.', 'Nobody breathe.', 'Mind the squeaky floorboard.', 'Go on. She\'ll never know.'], stools: ['Stools are on their way down!', 'Mind your heads!', 'Fewer this time!', 'Hop, and they\'ll miss you.', 'There is one stool. ONE.'], pile: ['The tall ones at the back… oh.', 'Higher!', 'Who said stand on Dad?', 'I can fit more in. Up you go!', 'Mind the lamp!'], pie: ['Nice clean shirts today!', 'Who ordered all this pie?', 'It is for eating. EATING.', 'Not the lens! Not the lens!', 'I am standing too close.'] };
  G.SQWords = { T: T, SAY: SAY, LINES: LINES, caption: caption, line: line, tag: tag }; if (typeof module === 'object' && module.exports) module.exports = G.SQWords;
})(typeof window === 'object' ? window : globalThis);
