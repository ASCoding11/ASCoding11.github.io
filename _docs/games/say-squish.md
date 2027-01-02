# Say Squish!

`e63334287a3deaa3/say-squish/` · [All notes](../../README.md)

Say Squish! (Back Room, Party games; open to everyone since January 2027, typed address `/say-squish`). A party game,
played alone with bots for now: **rooms with friends are switched off** (`window.SQ_ONLINE` at the top of its
`index.html`; see "Opening rooms" below). It was made for 2 to 8 phones in the same room, held upright (December 2026).

`window.SQ_PREVIEW` at the top of `index.html` is off since it opened. Turned on, it sends anyone without the
`saysquish:preview` flag back to the Back Room before anything loads; nothing sets that flag any more.

Everybody is a bean on a photographer's stage. A photo is taken every few seconds, and you score for how much of your
face is in it. Left thumb moves, HOP jumps. Standing still makes you smile, but smiles go stale. Landing on somebody
squashes them flat, and hopping into them knocks them over. The last page is the album of every photo, with captions.
Everybody can put a heart on one photo; the one with the most is the Photo of the Night, big on the saved picture.

## Rounds

A show is 1, 3 or 5 rounds (5 unless you change it), each about 40 seconds (`LONG` in `show.js`; Bad Photographer is 46 to 56). `plan()` never repeats a
kind until all have been on, and puts the kinds this phone hasn't played for longest first (`saysquish:had`), so two
shows never repeat a kind: they bring ten of the twenty, at least eight of the sixteen in `FAR` among them (there is only room for eight), the third brings five more, and the fourth the last five. A phone's very first show opens with a three-photo Class Photo, because that
teaches the controls, then one of the sixteen kinds that play least like it (`FAR`), then two more of those and one other in any order; later shows can start with anything. The last round is double points and is sometimes on ice or on
the moon. Every card shows the whole show as a strip of small pictures, and "On your own" has every kind to pick from.
The first version opened every show with a full minute of Class Photo, so people didn't find out that
there were other rounds.

- **Class Photo**: the frame moves and shrinks. Be seen, and be smiling. Whoever stands under the star counts double.
- **Not Me!**: a police line-up. Points for *not* being seen. Hide behind people and three cardboard cutouts, which
  fall when you hop into them.
- **Do As I Say**: the photographer shouts an order and you have a moment to do it. Of the seven photos, three have one plain order, two have the photographer changing
  their mind 2.2 seconds before the flash (`left>right`), and two want two things at once (`left+jump`). `DRILL` in `core.js` says which photo gets which, `asks(S)` gives what
  counts right now, and the picture on the wall, the words and the bots all go by that. Freeze means stopping within the last second: standing still from the start doesn't count.
  No hug or spread orders with two players.
- **Selfie Stick**: one phone. The photo follows whoever holds it, and hopping into them takes it. The sharper bots stay at the holder's shoulder and
  jump in during the last three seconds; the rest chase it all round. How often a bot does that is drawn for every photo and rises with its strength: never
  at 0.55 and below, about one photo in five at 0.62, always from 0.9. It used to be every photo from 0.7 and never below, so a bot of 0.65 won 32% at a table of four and
  one of 0.7 won 65%; now it is 46% and 49% (400 games each, against three of 0.5). The sharpest bot in a show (0.60 or 0.65) does it now and then. The numbers are in
  `SNATCH`. The solo job The influencer convention (bots of 0.53, 0.65 and 0.77) was measured again, 150 tries a row: 39% of players of 0.6 still knock into 8 people, and
  68% of players of 0.8 (56% before), so its target stays at 8.
- **Grandma's Cake**: she's asleep behind her cake. Take a slice (you walk slower with it) and get it to a basket. There is no
  countdown: 0.95 s before she wakes (`WAKE`) the snoring stops and one eye opens, and whoever is moving at the flash is caught,
  gets nothing and is ringed on the photo. A slice in a basket is 50, one still in your hands 20. The slices run out (`cakeLeft`), and from then on
  hopping into somebody takes one slice out of their basket and into your hands (`rob`), so it still has to be carried home. Before this
  everyone stood about for the last 3.5 seconds or so of each nap. It doesn't work while there is cake left, or with your hands or your own basket full. The plate never holds more than 9
  slices (4, 5, 7, 8 and 9 with 2 to 6 players, 9 from then on). It used to go up to 11 with 7 and 12 with 8, so in a big group the cake hardly ever
  ran out: with 8 bots the plate was empty for 20% of the round and somebody was robbed about 4 times, now 42% and about 10 times (300 rounds each).
  With 7 it went from 26% to 41%. A round with 8 pays about 194 points a person instead of 246.
  It makes the two "Never get caught moving" jobs a choice: a middling bot that joins in passes about 45% of the time (75% before), one that stops when the plate
  is empty passes 94% but wins far less often. So their targets stay at 5 of 5.
- **Take a Seat**: stools drop from the ceiling, fewer for every photo, one for the last. Be sitting at the flash, for 100 to 200. Bots take a moment to see that a sitter can be knocked off (about 0.2 s for the best, about 0.7 s for one in the middle). They used to jump within 0.1 s, so nobody could hold a stool and skill hardly counted: with 5 players the best bot won 25% of rounds, now about 43%.
  Walk into a stool to sit; push again to get up. Hopping into somebody knocks them off, and you are on their stool at once (`rob`,
  `seat`). For the first half second you can't be knocked off (`SNUG`), and you have your breath back, so you can dodge.
  **Dodging:** hop on the spot (thumb let go) as somebody dives at you. They go sprawling underneath (`dodge`), nobody can touch you
  or take your stool while you are up (`duck`, `claim`, `mine`), and you land on it 0.55 s later. After that you are out of breath for a second.
  In the air doesn't count as sitting, so a dodge in the last 0.45 s loses the photo.
  Why it is like this: with nothing to do once you sat, a good player got no more than the others with four people or more, and the
  last stool was empty in one photo in five. Now it is about one in forty, attacking without ever dodging gets less than average, and
  doing both well wins about a quarter of rounds with six (17% would be luck). `DUCK`, how long you are safe after a dodge, has to stay
  short: at 0.5 s everybody can hop a second before the flash and nothing more can happen.
- **Pile Up**: land on a head and you stand on it (nobody is squashed here). 60 for each level up, 25 for everybody you carry, 40
  more for the highest. If the one below hops, everybody above goes flying. The frame and the view grow with the tower.
  After each photo everybody who was up is thrown well to one side (at least 2.4 a second sideways). They used to go nearly straight
  up, came down on the same head, and whoever was on top first kept the place all round. With two players the bots take turns to
  carry and now and then step out from under the other one (a better bot more often): before that the better bot of two won every
  round and the other was never up in a photo.
- **Pie Fight**: the frame is the whole stage and there are five quick photos. Each trolley holds one pie: touch it to pick the pie
  up. With a pie in your hands the button throws it at whoever you face (it helps you aim); without one it hops. A hit is cream on the
  face for about 2 s and a stagger. If they were holding a pie, that takes the hit instead and is gone, so throwing leaves you open. A blocked pie still
  counts as a knock (`ouch` 0.4): `mend` in `net.js` only takes a shove from the host when something says there was one, and without it a friend's
  screen showed them up to a step away from where the host had them for about a second. Hopping into
  somebody takes their pie. At the flash: up to 60 for a clean face, 50 for every other face wearing *your* cream. A trolley takes a while to fill up again (`restock`).
  With 2 or 3 people pies come back in half the time, cream lasts 3.2 s and the bots hang on to a pie for less time (`few` in `PIE`): at two, nothing at all
  used to happen in four photos out of ten.
- **Beach Ball**: two teams, a towel each (Dots on the left, Stripes on the right), one big ball and five photos. Hop into the ball to boot it at the
  other towel, or walk into it to roll it. Running into a fast one lays you flat. At the flash, everyone standing on their own towel gets 100 if the ball
  is on the *other* one, and whichever of them is on their feet nearest the middle line gets 50 more (`front`, with a ring round them while the ball is
  over there). One step over the line and you're on the wrong towel, for nothing. Touching the ball last pays nothing now, but it still has its own
  label, captions and solo job. With odd numbers the team that is one short gets the smaller towel, so it has less to
  look after (`odd`). Teams come from the round's seed (`sides`) and last the whole round; the ball goes back to the middle after each photo. A boot that
  reaches the side wall stops there instead of bouncing home (`hot`), or a good boot would lose you the photo. Whoever stands in front of the ball doesn't hide it: once more than about a quarter of it
  is covered it shows faintly through them with a ring round it (`globe`, `cover` and `through` in `draw.js`; not on the
  finished photo). Until December 2026 the 50 went to the
  last touch, and with 6 to 8 players playing well hardly paid (1.06 to 1.13 times playing badly), because sharp and dull bots get the last touch about
  as often. Nearest the line pays 1.50, 1.26, 1.32, 1.42, 1.29, 1.26 and 1.27 times with 2 to 8 players. 100 for it paid more, but then somebody who only
  ever stood at the line made as much as an average player with 8; at 50 they make 0.83 to 0.95 of one with 6 to 8, and less with fewer.
- **One Scarf** (`scarf`): two people are tied together by one long scarf and trip everybody else with it. It has to be tight (over 1.15 between
  the two) and moving across somebody's shins, or them into it; hopping gets you over. Whoever is caught lies wound up for 3.4 s, less if they
  keep pressing hop. The photo pays 60 for being on your own feet and 80 more for each person your scarf has on the floor, the same to both
  ends. You get a new partner every photo until you've had everyone; the odd one out, and both people when there are only 2, have a coat
  stand on the other end. Standing there holding an end isn't enough: after 1.5 s without moving or hopping that end gets nothing for a catch, and
  the bots go for people who stand still. The numbers are in `SCARF`. Being good at it counts most with 2 to 4 players.
  With 2 or 3 people a slower scarf is enough to bring somebody down, and they lie there for 7 s (about 4 s if they keep hopping) (`few` in `SCARF`).
  Its cloakroom has teal striped paper, cream panelling and a honey floor on purpose: the wall, the floor and the people
  each have a brightness of their own, so nobody sinks into the background (it used to be brown on brown).
- **Ducks in a Row** (`ducks`): ducklings wander in from the sides, three more than there are people, and each one follows whoever it meets
  first. Nobody can steal one; the only way to lose them is to fall over, and then the whole line runs for it and is free to anybody half a
  second later. The camera shows less than half of the pond, a different bit every time, so people have to come back with their line before
  the photo. The photo pays 20 for standing in it and 35 for each duckling in the frame, and the longest line gets the star. Bots skip the far
  ones when time is short. A yellow ring on the edge of the lawn shows where each next duckling walks on and fills up
  over its last 3.6 seconds (`doors` in `draw.js`, looks only, worked out from the duckling's own place and `SQ.WALK`),
  because on a computer they used to come in unseen from the side. With three or more players the better bots also go to the edge to meet ducklings still
  walking on: `pro` in `core.js` rolls for it afresh for each photo, never at 0.55 and below, about one photo in five at 0.62, always from 0.9 (the same scale as the
  stick in Selfie Stick, and as the best bots' tricks in Who Was It?). It used to be every photo from 0.7 and never below, so at a table of four, against three of 0.5, a
  bot of 0.69 won 24% and one of 0.71 won 32%; now it is 33% and 33%. In Who Was It? at three players that was 35% and 54%, now 44% and 43% (240 to 400 games each). Bots in
  a show reach 0.65 at most, so players see the trick now and then from the sharpest bot. Pile Up's bots still change all at once at 0.7: spreading that out showed up an
  older fault in how a pile is taken over by another phone (`under` looks 0.6 around, `ride` lets people stand up to 0.66 off the middle), and that comes first. The ordinary bots don't: giving it to them was tried, and with five players the best bot won less often. The numbers are in `POND`. From five players up the pond is wider (`POND.room` for each one over four), because
  in the old one eight people knocked each other over so much that playing well lost.
- **Biggest Fan** (`fans`): everybody is secretly a fan of one other person and wants to be right beside them (1.05) when it flashes. Only
  your own phone shows who yours is. Go too early and you're spotted: 1.8 s within 1.3 of them in all and there's no photo for you this time
  (it runs down again, slower, while you keep away). Whoever spotted you glares at you for a second
  (`glare` in `game.js`, only drawn, never sent). People see a heart over anybody whose fan is close, but not whose fan it is. The photo
  pays 100 for getting yours and 50 if your own fan didn't get you, and both together is the star. Who likes whom is drawn again for every
  photo, always in one big ring, so everybody has exactly one fan; two players take turns at being the one who is chased. The numbers are
  in `FANS`, and `spot` is the rule for being spotted. Rushing straight in loses; what pays is keeping away until about a second before
  the flash and not wasting time guessing who your own fan is.
- **Ah-Choo!** (`sneeze`): five photos of five seconds, and somebody has hay fever (two of them from six players up). Only your own
  phone tells you when it's you. Your nose goes red for everybody to see 1.15 s before the end, you slow down and can't hop, and 0.2 s
  before the photo you sneeze: everybody within `reach` (1.7, or 1.45 with six or more players) is blown over. The sneezer is paid for each
  one (100 with two players, 150 with three, 80 with four or five, 50 from six up: `each`) and gets the star for two or more, or for
  the only other player. Everybody else gets 100 for a face in the photo without being blown over. Landing on the sneezer's head while the
  nose is going stops it (`stifle`): they get nothing, and whoever did it gets the star and more on top (`stop`: 20 with two players,
  75 with three to five, 100 with six, 125 with seven or eight). With two, a sneeze that catches nobody still pays the sneezer 60 (`miss`);
  from three up it pays nothing. The numbers are in `AH`. They changed in December 2026 because playing well paid about 2.5 times as much
  as playing badly with 2, and only 1.18 times with 8; it is now 1.7 and 1.36, and 1.4 to 1.6 in between.
  Standing still loses with any number.
- **How much a round counts** (December 2026): Pie, Not Me!, See-Saw and Bad Photographer hardly moved the score. With eight bots the points in one
  of them lay 61 to 76 apart (standard deviation), against 86 to 155 in most other rounds, so a show was decided elsewhere. Each now pays about half
  to two thirds more (`snap`, `SEE.all`, `CAM.pay`, `CAM.front`) and lies 100 to 123 apart. Who wins the round itself is the same as before.
  Two other places follow those points: 'Perfect!' on a photo (`words.js`, 92% of `CAM.front`) and the See-Saw award at the end (`show.js`).
- **See-Saw** (`seesaw`): five photos of five seconds. Everybody stands on one long plank and the picture only takes in whoever is up high, so
  run to the light end; but everybody runs there and it stops being the light end. A fat cat walks along the plank, naps, and turns back
  (`prowl`); it weighs half a person for every player (`SEE.cat`), because without it the first end to go down stayed down. The plank is the first prop
  (`k` 10): its `x` is the tilt, -1 to 1, with the right end up above 0, not a place. The cat is the second (`k` 11): `down` is 0 for a nap, 1 for
  walking right, 2 for left. A player's `y` is how high they are above the plank, so jumping and standing on heads work as on any stage; `height` and `raised`
  give the real height, and `lift` in `game.js` uses it only while drawing. All the numbers are in `SEE`. A jump just before the flash
  pays even from only barely on the high side; standing still and hopping all the time both lose. On a wide screen (900 or more
  across and wider than tall) `size()` in `game.js` gives `#hud` the class `side`: the photographer's bubble goes to the left and
  the hint to the bottom left, so everybody is about a third bigger. Since December 2026 every other round does the same when it makes people
  at least 12% bigger than the layout with the bubble on top (Hats On, which has the tallest photo, nearly always). Bad Photographer
  keeps room below the stage for whoever holds the camera, so its people sit a little higher, and its status box (`#me`) sits under
  the scores instead of at the bottom, where it covered the holder. The keys
  hint sits 12 px off the bottom there, not 34, so it stays clear of the corner of Bad Mirror's wide photo. The countdown is a big number at the right on every wide screen, whichever layout the round has, so it's on nobody's face.
  A pop-up word (SQUISH, BONK, WAAAH) starts above its own person's head and above any face right behind it (`clear` in `game.js`), at most 2.8 up, or
  2.2 in Pile Up, where higher would put it in the dimmed part above the photo.
- **The round card on a computer** (900 px wide or more and over 520 high): the words are on the left and the Yes and No pictures are about twice the size on the
  right, so people can read it from the sofa. It is all in `squish.css` (`#intro .sheet`), and `card()` in `game.js` draws the pictures at 640 px there. It has to fit without
  scrolling in a 1366×650 window with a rival, a dare and a solo job's three goals showing; stacked in one column it doesn't. Screens from 1600×880 show it 1.3 times larger. Phones keep the narrow card.
- **The other pages on a computer** (the same 900 by 520 rule, all in `squish.css`): the start is one wide row, the lobby has the code and QR on the left and
  the settings on the right, and the scores after a round list people in two columns. All three sit low along the bottom so the people waiting stand above them:
  `size()` in `game.js` reads the sheet's height and gives them the rest, so big screens get larger sizes there and never `zoom`. Picking the rounds shows all 20
  in two rows. The ending has the podium with the prizes under it (`#endA`) beside who came where, and the album three to a row underneath. On a phone `#endA` is
  `display:contents` and the prizes come after the scores, as before. In the round names (`cardName`) only "Photographer" may break, and only on a card too narrow for it.
- **Wedding Crush** (`wedding`): five photos of five seconds. Two families, Top Hats and Flower Hats, split as evenly as the seats allow, and one
  small frame that jumps somewhere new for each photo. The family with the bigger share of its people in the photo wins it: 100 for everybody in it, even
  those who missed the picture, and 50 more for each of them who is in it (`WED`, `turnout`, `won`). It counts shares, not heads, so three against two is
  fair (measured: the bigger family wins 54 to 61%). Level goes to the family with somebody nearest the middle; without that, 30 to 80% of
  photos were draws. A face counts only if the camera can see it, so landing on a head or barging somebody out is worth as much as getting in. The badge
  over the frame shows who is ahead now; it sits above the frame because inside it covered faces. The hats are only drawn: they hide nobody.
- **Panorama** (`pano`): one long photo taken in four strips, left to right or right to left, three times over. The camera sweeps from one end of the
  floor to the other, and whoever keeps up is in the finished photo four times. Your first strip pays 25, your second 50,
  then 75 and 100, so 250 for all four. Each of the three goes faster than the one before (`PANO.len`), and with 2 or 3 people all three are quicker still and each strip's frame is a fifth narrower than the strip (`few` and `slim` in `PANO`), because
  two people used to manage all four strips nearly every time. The finished strips along the top shrink to stay clear of the Photographer's bubble (`film` and `underSay` in `game.js`), never under 50 px high; with two players the bubble used to cover 7 to 29 px of them on most computer screens. Moving the strips closer together made it easier, not harder. Standing still gets one strip at most, and starting at the
  wrong end gets nothing at first. Each strip is an ordinary photo in `S.pics`, so nothing new is sent; `by` is how many strips you are in so far.
  `SQShow.photos(M)` joins the strips for the album, the poster and the end page (`wide` is the four, `sum` everybody's points): use it, not `M.pics`,
  wherever people look at photos. `film()` in `game.js` fills the strip along the bottom while the camera is still going.
  The lookout is bright on purpose, and the veil outside the frame is lighter than in other rounds (`game.js`, where
  the photo frame is drawn): the frame is so narrow here that the usual veil left most of the screen dark.
- **Bad Photographer** (`camera`): one person has the camera and steers the picture to cut everybody out of it, and everybody else runs after it.
  Whoever has it (`hold`) stands with their back to us in front of the stage: `off` is 1, so nobody can push them and they are in nobody's way. The
  stick swings the picture, which has weight (`CAM.top`, `grip`), and jump takes the photo once 42% of the time has gone (`wait`, `ready`).
  Otherwise the clock does. They get `pay` for each person who shows less than 35% (`out`, `missed`), and somebody cut out gets nothing;
  everybody else scores as in a class photo. With five players or fewer there is a little for trying: at least `least` for anybody else who is standing
  there (cut out or not) and `tried` for the photographer when nobody is cut out (20 with two or three, 15 with four, 10 with five).
  Without it, playing well paid 3 times as much as playing badly with 2, 2.7 with 3 and 2 with 4; it is now 1.7, 1.8 and 1.5.
  **With two players** (December 2026) the better one won nearly every time, because a small difference decided every photo. Two things now apply to two
  players only: a bot in front of the camera reacts and leads much the same however good it is (`chaser`), and cutting the other one out pays 90, against up to 160 for a good face in front,
  because that bot is easier to cut out. In 500 games with bots, 0.6 against 0.4 won 90% and now wins 77%, and 0.9 against 0.5 won 98% and now wins 85%. It
  still leans to the better one. Tried and dropped: more and shorter photos, less grip, a wider picture that pays more, and a wider picture for whoever is behind.
  Either nothing changed or the photographer nearly always failed. The same softer bots with three or more made the camera pay far more than standing in front of it.
  **Everybody has the camera equally often**, so the number of photos goes by how many are playing (`CAM.shots`: 8, 6, 8, 5, 6, 7, 8 for 2 to 8), and so do the length of
  one (`len`) and the pay. `newRound` takes it from there whatever a plan says. The order is dealt from the seed (`whose`), so a friend who takes the
  round over carries on with the same turns. Measured with bots, 2 to 8 players: the photographer makes 36, 39, 29, 28, 23, 23, 25 a photo and
  everybody else 34, 37, 31, 30, 25, 23, 21, and 22 to 45% of people are cut out. Playing it well pays in both jobs with any number: behind the camera about two to
  five times as much as playing it badly, in front of it 1.4 to 4 times. Things that were tried and didn't work: a wide or slow picture (only 12 to 32% were cut out), and
  counting only people who can't be seen at all (somebody's hat in the corner cost the photographer their point).
- **Too Many Hats** (`hats`): hats lie about a hat shop and more drop from above. Walk over one and it goes on top of your pile, up to seven. Run into
  somebody at speed (`HATS.bump`) and their top hat flies off, but only the one who came in slower loses it; a hop onto a head takes two, and falling off the
  stage takes them all. After losing one you can't pick up for 1.3 s (`lock`), so a theft can't be undone on the spot. From four players
  there is one more second (`safe`) in which you can pick up but nobody can take another off you, because in a crowd the next person was on you before you had one back
  on; and past five, more hats lie about and they drop faster (`supply`, `drop`). For as long as nobody can take another, somebody who
  still has hats holds them on with both hands (`SQ.spared`; `p.clutch` and `p.cling` in `game.js`), so you can see who isn't worth
  jumping on yet. Looks only: each screen starts it from the hat it saw go, and nothing is sent. Somebody left with none doesn't do
  it, there is nothing to take, and with them in it half the room did it at once. Every hat slows you 5.5% and the
  pile sways. At the flash each hat is 30 and the most of all gets 40 more
  (`HATS.per`, `HATS.top`). It was 40 and 60, and with eight that paid about twice what the other rounds do, so one tall pile could settle a whole
  show: the gap from first to last was 566 points and is 414 now, and who wins is the same (400 games of bots a size). A hat's design goes by whose head it is on and how high (`SQ.hatOn`), so a
  stolen hat changes look when it is put on; that is what keeps heads in step on every screen with three bits a seat. Nobody plays it on Ice or the
  Moon or at sea or in the gale or the Dark. Measured with 500 matches a size, half the bots good and half poor: somebody has a hat within half a second,
  6 to 21 hats are knocked off a photo (2 to 8 players), the lead changes late in 42 to 74% of photos, 11 to 18% of people end a photo with none, and the
  good half wins 60 to 76% of games. (Before the safe second and the extra hats, 26% ended with none at eight and 21% at four, and 12 hats were on
  heads at eight at the flash, not 18.6; 300 games of bots a size.) Eight players still knock more than two a second, so a crowd gets help to
  follow it. Past four players the room is wider (`HATS.room`, 0.14 a head each side), which at eight takes the share of people with somebody standing right in front
  of them at the flash from 26% to 23%, and the extra hats bring it back to 25%. Past five, BONK is only written for whoever is in it (and so is SQUISH, here and in the ball round, where eight players make it pop up about 2 and 8 times a photo), words are smaller and start above the head, and hats in the
  air are smaller and fly over the faces (`word` in `game.js`, the loose props in `draw.js`). Up to four players nothing is different. In
  every round with six or more, SQUISH, WAAAH, BLESS YOU! and LOOSE! about other people are held back for the last 1.2 s before the flash
  (`hush` in `game.js`; the sounds and puffs stay), because in Biggest Fan they covered the picture just as people lined up.
- **Bad Mirror** (`mirror`): a mirror stands down the middle and people are paired. One of each pair
  is real, the other is the reflection and has to be where the real one's mirror image would be: as far from the glass, as deep, and
  in the air when they are. Roles swap every photo and pairs change (`cast`, from the seed and photo number only; with an odd number
  one real one has two copying). You can't cross the glass. **On their feet people squeeze past each other** (`MIRROR.squeeze`:
  seven tenths of the overlap is let through and nobody is knocked); only a hop is a barge. Without this the real one could not get
  away in a crowd and won 38% of pairs at eight. **There is no countdown**:
  no 3-2-1, no music build-up and no late viewfinder, and only the instant of the flash counts (`likeness`). With a countdown the real
  one simply turned round at the last moment and a reflection with any delay lost. A photo is worth 160 between a pair: the
  reflection gets its share by how good the copy is and the real one the rest, so standing still as the real one pays nothing. The
  numbers are `MIRROR` in `core.js`. No twists (wind and sea would push the two sides differently) and no secret state is sent.
  **While you play, everybody outside your pair is pale, behind your pair and has no ring** (`ours`, `sheet` and `lay` in `draw.js`): at
  eight there are four people a side and your own partner got lost. The pale ones are drawn on a spare canvas and laid down in one go,
  because parts of a person set their own see-throughness. In the photo, and for anyone only watching, everybody is drawn in full. When
  two are copying you and stand together, one name goes above the other.
  Measured with bots of skill 0.42 over 400 matches at 2, 4, 6 and 8: the real one wins 42 to 44% of pairs with no delay, 50 to 54%
  when every reflection sees them 0.1 s late (`S.lag`) and 58 to 60% at 0.2 s. `rules.js pay` holds both ends between 38 and 62%.
  **Don't tune this with no delay only**: making the real one's life easier (`far`, `up`, `squeeze`) lifts all three together, so
  what looks even with bots is lopsided for friends on their own phones. **Still weak**: over the internet the reflection's job is
  harder for a friend than for whoever runs the room. Eight players and their reflections are crowded to look at. Not tried with people.
- **Who Was It?** (`who`): one player, or the dog, has a tummy ache and lets out three little
  green puffs a photo. Only the culprit's own screen says so. A puff comes up 0.6 to 2 s after it is let out (`late`, `later`)
  and up to 1.65 away (`off`), so it is a clue and not a pointer. With two or three there is nobody else to suspect, so theirs
  comes up further off (`from`, `off`: 0.6 to 2.7 with two, 0.4 to 2.1 with three), and
  eight are packed so tight that it has to be close to mean anything (0.6 at most: at 1.65 the better player won 16% of rounds and the worse one 14%). At the flash a big green cloud goes off round the culprit:
  anybody within `cloud` (a dashed ring on the finished photo) is caught and scores little, anybody clear scores, and more for
  being beside somebody who isn't the culprit (`company`), which is why nobody can just sit in a corner. The culprit scores for
  each person caught, at a rate set by how many are playing (`head`), and should act normal and get close. It moves on every
  photo (`culprit`, from the seed and the photo's number, weighted to even out turns); the dog is likelier with few players
  (`dog`). The numbers are `WHO` in `core.js`. Measured with bots over 900 matches a size: somebody innocent's top suspect at the
  flash is the culprit this often, at skill 0.42 and at 0.9: two players 75% and 78%, three 65% and 74%, four to eight 55 to 63%
  and 75 to 79% (`rules.js pay` holds two and three between 58 and 83%). What pays an innocent
  is keeping beside somebody, watching right up to the end and stepping away from the suspect in the last two seconds.
  **Still weak**: with eight that is worth only about 1.15 times as much (even knowing the culprit for certain barely helps),
  watching is easy with two or three, and it has not been tried with people. Nothing on anybody
  else's screen gives the culprit away before the flash, but the line under the culprit's own picture says it, so somebody who
  can see that phone knows.
- **on Ice**, **on the Moon**, **in a Gale**, **in the Dark** and **at Sea** are twists (`TWISTS`), in the last round of a show and in solo jobs. Ice and the Moon only
  go with the photo rounds (Class Photo, Hide, Selfie). The fan (`'wind'`) goes with every kind in `WINDY` in `show.js`: not Pile Up, where nobody
  could stay up, nor Do As I Say, where too many went over the edge. From the second show on, one round in the middle has it too.
  Bad Photographer goes with the fan and the Dark. Not with Ice (nobody can turn round in time: the photographer made 61 a photo against 10 with two players, 34 against
  16 with eight) and not at Sea (everybody slides out of the picture: 44 against 27 with three, 36 against 22 with five).
- **in a Gale**: a big fan stands at one side and swaps sides every photo (`SQ.fan`, by the photo's number). It blows right through every photo
  (in Bad Photographer one that is taken early can miss it), and once before that if there is time; it always speeds up for 0.8 s first as a warning. `SQ.gust(S, t)` works it out from the seed and the clock,
  so every phone has the same wind and nothing extra is sent. It moves people without touching their speed, so standing still in it still counts
  as still. Beans in the air go further, flat ones hardly move, and nobody on a stool moves.
- **in the Dark** (`'dark'`, always the fifth in `TWISTS`): the lights are off until the flash. You see everybody's eyes, a small pool of light round your
  own bean, candles, and a spotlight that wanders over the stage; the photo is lit, with red eyes. It is only a picture (`night`, `lamp` and `seen` in
  `draw.js`): the rules, the bots and what is sent are the same as with the lights on, and a test checks that. Bots see perfectly. The kinds that can have it
  are in `DARK` in `show.js`; Do As I Say is left out because you have to see who is doing what, and Selfie, Pie, Beach Ball, Scarf, Fans, Ah-Choo!
  and See-Saw because you have to see one thing coming. From the second show on, one round in the middle has it, next to the windy one. Names over
  friends' heads are off while it is dark, or they would give everybody away.
- **at Sea** (`'sea'`, always the sixth in `TWISTS`): the room rolls from side to side every 3.2 seconds and everybody on
  their feet slides to the low side, about 0.75 m each way. A hop halves it; sitting down or being on somebody keeps you
  where you are. The roll comes from the round's clock (`SQ.heel`), so every phone has the same one and nothing extra is
  sent, and the room is level again for the photo. It goes with the rounds in `ROLL` in `show.js`; Pie Fight is left out
  because it turned into a lottery. From the third show on, between a third and half of the shows have one round at sea. The picture tilts
  a couple of degrees, only during play and never with reduced motion. More people fall off the edge than on land, about
  as many as in a gale, most of all in the cake round. The sea rounds are in three parts of the ship, so two
  of them don't look alike: `SHIP` in `draw.js` puts the beach ball, selfie and scarf rounds on the open deck, the stools
  and cake rounds down in the cargo hold, and the rest in the cabin (Hide and Seek stays there on purpose: crates would
  look like places to hide). `place(V)` gives the part, on every phone alike, and it is only a picture: nothing is sent.

You reach a stool or a head with your thumb still pushing, so pushing only counts as leaving once you have let go, or after
0.7 s (`GRIP`). Without that people walked straight off again.

**What the newer rounds remember** goes in `S.hold`, a number the other phones already get: three bits a seat (`slot`, `BITS`). Bad Photographer: just the seat of whoever has the camera, and the picture itself is `frame` and `to` as ever. Wedding: 1 for the Flower Hats. Hats: how many are on your head; loose hats are props (`k` 12 lying, 13 in the air, `down` the design). Cake: 1 for
a slice in hand, 2 for each one in a basket. Stools: 1 if you are sitting (which stool goes by where you are). Pile: the level. Pie: 1 for a pie in hand, 2 to 6 for how
much cream is left (6 is fresh). Trolleys (`k` 4, `down` 1 when empty) and pies in the air (`k` 6, `down` is the way they fly) are props, like the
cardboard cutouts. So they needed nothing new sent
between phones, and `net.js` doesn't know about them. The others work out the sounds from how it changes (`changed` in `game.js`),
and a dodge from who falls over next to somebody up in the air (`event`). Your own dodge shows on your phone at once (`home` in `solo`).
Measured over 120 stool photos online: a friend gets a seat as often as whoever runs the room (52 and 49). That needs `solo` to put them
down on a stool they stole as soon as the runner says so: while it let the hop finish first, they couldn't dodge and got 26 to 45.
A friend's copy of the props only takes `k` and `down` when a prop has moved, so `hats` in `game.js` reads a hat's from the newest update and times its flight
there; photos keep them as sent. A caption's name (`offer` in `words.js`) must be eight letters or fewer or a friend's phone writes its own line; `rules.js words` checks.
A Pie Fight round that arrives without its trolleys, or a Beach Ball round without its ball, is refused by `unpack`, as a cake round without its table is, and a One Scarf round where somebody is tied to nobody. So is a star order without its star, and a fans round where somebody's idol isn't in the show. A phone on the stage only counts in Selfie; a clock below nothing counts as nothing, and a number missing from a thing on the stage counts as 0. `tests/rules.js text` breaks every part of a round and plays on from it: a new kind of round is in that check as soon as it is in `NAMES`. When another phone takes a Pie Fight over, `heal` in `core.js` makes a fair guess at what isn't sent: how far each pie has flown, how long a trolley has been
empty and how much cream is left. Who threw the cream isn't sent either, so a thrower can lose the 50 points for a face hit just before that.
In a Beach Ball the ball's speed isn't sent, so it stops dead at that moment. In One Scarf, who wound somebody up and which ends were awake isn't sent either: a friend's phone works out
  whose scarf it was from where everybody stands (`SQ.catcher`), and counts both ends as awake. Ducks in a Row loses
  nothing: whose line a duckling is in is sent with it (`down`, seat + 1, 0 for nobody), and the order is worked out from where they stand.
  Nor does Biggest Fan: who likes whom is in `hold`, and how long somebody has hung about is their `held`. A friend's phone runs its own player
  ahead of the host, which leaves that number behind, so `mob` in `game.js` takes the host's (`Net.newest`) on every frame.
  Nor does Ah-Choo!: who has the sneeze, who was blown over and who stopped it are three bits a seat in `hold`. The slow walk and no hop
  while the nose is going are inside `move`, so a friend's phone gets them right by itself, and `itch` in `game.js` sees the sneeze there.
  Nor does Bad Mirror: who copies whom comes from the seed and the photo's number, and how good a copy is from where the two stand.
  Nor does Who Was It?: the culprit and the dog's walk come from the seed and the photo's number. The puffs are props (`k` 14,
  `down` which one of the three), and the dog is one in the finished photo (`k` 15, `down` the way it faces).
  Nor does See-Saw: the plank's tilt and the cat go as the two props. **A new kind of prop has to be let through in both readers**, `unpack` in
  `core.js` and `unpackPic` in `show.js`: they cap `k`, and the plank and the cat first came out as two ducks on friends' screens. `rules.js text` catches that.
  Nor does Bad Photographer: `to` is where the picture will be in 0.4 s (`CAM.see`), so its speed is sent too. A friend who has the camera steers it on their own screen at once (`SQ.sight` in `game.js`), and the host hears of it with their stick and
  hops, as in any round. `mend` in `net.js` tells of anybody whose `off` changed, so `game.js` keeps quiet about falls for whoever has the camera (`SQ.behind`).
  Beach Ball's `down` is only sent as falling or landed on purpose; `bounce` in `draw.js` runs the fall on its own clock.
`KINDS`, `ORDERS` and `TWISTS` are sent as their place in the list: **only ever add at the end**.

Alone, there are 31 jobs with three ticks each (`JOBS` in `show.js`), a quick show, or any one round. Three jobs
are open at a time: a job opens when fewer than three before it have no tick.

## Secret dares

From the second round on, every person gets a dare of their own for bonus points: 100, or 200 in the double round. It is on their card, in a small strip while they play (with how many photos they have so far), and on the marks page, where everyone finds out who had been doing what. There are seven: stand beside somebody, get in front of somebody, be in the air, be nearest the front or the back, be furthest left or right. Which ones a round can have, and in how many photos, is in `DARES` in `show.js`: the ones that happen by themselves in that round, or can't be done there, are left out. Panorama and Bad Photographer have none, bots have none, and nobody gets the same kind twice running.

**Nothing about a dare is sent.** Every screen works them out from the show's seed, the seats and the photos, which are sent anyway, in whole hundredths so that rounding can't make two screens disagree. So don't use anything only one phone knows (where somebody is right now, say) to choose or to check one. Somebody who leaves keeps their seat's `uid`, so no dare changes in the middle of a round; a friend who takes over a bot's seat on a card can change whom a dare is about, on that card only.

## Files

Plain scripts and one canvas: no three.js, no downloads, about 90 KB as sent, so it opens quickly on a phone.

- `core.js` (`SQ`): the rules of one round, 60 steps a second, nothing drawn, no `Math.random`. The same seed and the
  same thumbs always give the same round. `look()` works out who is visible from the same outlines `draw.js` draws,
  so what you see is what is scored: **change an outline in both or neither**. Bots are here too (`think`).
- `show.js` (`SQShow`): a whole show: cards, rounds, scores, prizes, jobs, and packing a show or a photo into text. Pie Fight, Beach Ball, One Scarf, Ducks in a Row, Biggest Fan, Ah-Choo!, See-Saw, Wedding Crush, Panorama, Bad Photographer, Too Many Hats, Bad Mirror and Who Was It? each have a prize of their own (`AW`), counted in `awards`; a new kind needs one there too.
- `words.js` (`SQWords`): captions, tags, what the photographer says. A caption is picked by what is in the photo.
- `draw.js` (`SQDraw`): everything drawn. A photo is only numbers, and each phone develops it itself with `photo()`. Every round has its own place, in `SETS`: a painting carried on across the whole wall by `spread()` (`sky` its colours, `how` it repeats, `hi` the band along the top), or one of the four plain walls in `walls()` (`wall`, `top`, and `bare` for no lamps). `roomFor()` paints a room once, as wide as the screen needs, and keeps the last four; `around()` gives the colours above and below it.
- `move.js` (`SQMove`): the loose parts: hands, feet and hats. Looks only, never read by the rules. Hands are weights on
  springs, feet stand still until the body has moved on and then step (on ice they slide), a hat hangs in the air when the
  head drops away. `tick()` is for a live picture. `still()` works the same out for a photo from the photo's numbers
  alone (which pose, who gets rabbit ears; never the hands on the hats, which is only for live play), so every phone develops the same one: use nothing in it that isn't in `packPic`.
  Beans were animated here and not with `motionkit/`: that moves people with elbows and knees.
- While you play, bodies stretch and squash up to 12% (`V.give` in `game.js`), but not in the last tenth of a second
  before a photo, nor in the photo: there the outline is exactly the one the rules use.
- `sound.js` (`SQSound`): Web Audio, made in code. `album.js` (`SQAlbum`): the last page and the picture you can save.
- **Computer keys:** arrows or WASD move, Space or Enter hops and also presses Ready or Carry on (not in a card's first half
  second, when you may still be hopping), Escape stops the clock.
- `qr.js` (`SQQr`): makes the room's QR code (own encoder, checked against a real decoder at 2 to 178 characters).
- `net.js` (`SQNet`): friends. `game.js`: the page. `scene()` gets a fresh copy of the view `V` every frame, so anything drawn that has to
  last from one frame to the next goes inside an object made with `V`, like `V.air` (the wind). `window.__sq` is there for the tests.

## Opening rooms

With `SQ_ONLINE` false the menu has one button, Play, and no code box; `enter()` in `game.js` does nothing, so the game never
talks to the database; and an invite link opens the menu with a line saying that playing with friends isn't open yet.
`window.SQ_ONLINE = true` set before the page loads turns rooms on for tests (`tests/online.js` and the shared tester do).

How online play works is an owner's decision, so this waits for their go-ahead. When they give it:

1. Mend this first: in Do As I Say, when the friend running the room leaves, the phone that takes over doesn't know which orders have been
   given (`S.said` is never sent, and `net.js` takes over an empty one), so an order can come twice. `tests/online.js hand` catches it by chance.
2. Set `SQ_ONLINE` to true in `index.html`.
3. Add `sq` to `netrelay-config.js` and to the invite links on the home page, with `data-invite="sq"` on the card's Play button.
4. List it with the other online games: `party.js` (a room entry in place of the solo one), `hot.js`, `playingnow.js`,
   `social.js`, and `'os'` in `gamesearch.js`.
5. Put the friends back in its words: the card, the phone row, `play/games.json`, the Spanish and the line in `README.md`.
6. Run `tests/online.js` and the shared tester, then play it in two windows.

## Friends

The site's usual way: Firebase anonymous sign-in, room `rooms/sq-<word>-<three digits>`, each phone writes only
`players/<its uid>`. **Room prefix `sq`** (don't reuse it). It goes over the relay with its own test for the prefix
passed to `NetRelay.database()`, so `netrelay-config.js` was not touched; that means taking a prefix out of the list
there doesn't move this game back to Firebase, but blanking the relay's address does (tested, and the existing
database rules allow it).

- One phone runs the show and says so in its `g` (settings and when it took over); the rest follow it. If it goes
  quiet for 3.5 s, or its page is put away, whoever has been there longest carries on from the last thing it heard.
  If two say they run it, one with a show going beats one without, then the one who took over last. Somebody new
  waits up to 6 s to hear from the runner before running anything (`grace`), or a joiner could wipe out a show.
- "Play with friends" looks for a code nobody is using (`create`).
- A seat whose phone is silent for 4 s, or put away, is played by a bot until it is back. A friend who comes in the
  middle takes a bot's seat at once. The same phone gets its own seat and points back.
- Your own bean moves on your phone straight away and is nudged to where the runner has it (`mend`); the others are
  drawn a moment in the past with `../netsmooth.js`. Hops are counted, not sent as "down now", so none gets lost.
- The runner picks each caption and sends it with the photo, so everybody laughs at the same words.
- Hearts: each phone writes its own in its node (`f`, "show:round.shot") and counts everybody's itself (`night` in
  `album.js`; two photos with as many hearts: the funnier one). Nothing is stored. On your own it says "Your favourite".
- Updates are about 1.6 KB at most with eight people (the relay's limit is 4 KB), 15 a second in a round.
- If the relay can't be reached it says so and stays on the menu. It does not switch to Firebase by itself: half the
  room would end up somewhere else.

**Which rounds** (December 2026): the host can press Pick in the lobby and choose up to five rounds, played in the order they
were pressed. Nobody has to: with none picked it is the usual surprise mix. The list opens inside the lobby sheet
(`#pick`), not as its own page, because any change to the room sends other pages back to the lobby, so it would shut each
time somebody joined. `picks` in `game.js` goes to `Sh.make` as `only` and is emptied after every start. Picked rounds run
at full length, the last one still counts double and gets a twist, and the Rounds row hides because the picks decide how
many there are. Nothing new is sent: friends get the finished list of rounds as they always did, and only read that the host picks.

## Saved on this phone

`saysquish:name`, `saysquish:look`, `saysquish:solo` (one number a job, joined with dots; bits 1, 2 and 4 are the three
ticks), `saysquish:mute`, `saysquish:moved` (has moved once, so the "Drag to move" hint stays away), `saysquish:room` (the last
code), `saysquish:had` (the kinds of round played, the latest last). Nothing is saved online.

## Tests

- **Does playing well pay?** (December 2026) Measured by giving one seat a sharp bot (0.9) or a dull one (0.2) with everybody
  else at 0.5, same seeds. The sharp one now makes more and wins more often in every round that was tuned (Ducks, Ah-Choo!, Who,
  See-Saw, Fans, Pie, Pile Up, Beach Ball), at 2, 4, 6 and 8. Only Ducks (the wider pond), Ah-Choo!, Bad Photographer and Beach Ball (their pay, above)
  changed the round itself. The aim for how much more the sharp one makes is about 1.3 to 1.8 times; Beach Ball with 3 and with 6 to 8 is a little under it.
  Everything else was the bot playing badly: its new habits sit behind `skill >= POND.pro` (0.7), which no bot
  in a show reaches any more (next point), nor any bot in a solo job of those rounds. They are kept for measuring how a good player does.
  Two of them have since been let in little by little from 0.55 up: the ducklings' and Who Was It?'s (`pro`, see Ducks in a Row).
- **One bot to beat** (December 2026): the bots used to be nearly alike, so nobody at the table was good or bad. `SPREAD` in `show.js` gives each its own
  skill by the order they sit down: the first is the best (0.6 in a quick game, 0.65 online) and the rest go from 0.2 to 0.55. The first round's card says who
  to watch out for (`Sh.rival`). It was 0.2 sharper still at first (0.8 and 0.85), and that was too much. The
  first measurement counted each round's points more than once (`p.sum` is the running total of the whole show, so a script sets its totals from it and
  never adds it on) and said a middling player won as often as before. They didn't. Counted properly, over 300 quick games of five rounds, a middling player
  (skill 0.5) and that bot win, at the first setting then this one: 2 players 15% and 85%, then 35% and 65%; 4 players 16% and 67%, then 30% and 46%; 6 players
  16% and 49%, then 24% and 29%; 8 players 14% and 41%, then 15% and 25%. With no bot like it they won 30% at 4 and 14% at 8. A good player (0.7) now wins 52% at 4,
  42% at 6 and 35% at 8, more than the bot does each time. Solo jobs pass `even` and keep the old narrow spread,
  because their targets were measured with it. A friend who leaves is played at the plain skill, and nobody else's changes. Nothing about it is sent.
- `node e63334287a3deaa3/say-squish/tests/rules.js shows|text|fair|words|moves|kinds|pay`: no browser. Run it after any change to the
  rules, the bots or the jobs. `fair` checks that standing still and hopping about both lose, in every kind. `moves` checks that feet don't slide and that a photo is the same on every phone. `kinds` checks the
  rules of the newer rounds: slices add up, one bean to a stool, a dodge in time, too early and with the thumb held, nobody stands on nothing,
  each pie rule by itself, 30 pie fights that another phone takes over, and the ball's, the scarf's, the ducklings', the fans', the sneeze's, the see-saw's, the hats', the mirror's and Who Was It?'s rules one by one. `fair` has
  Bad Photographer's: turns, pay, who can steer and snap, the length of a round, both jobs at 2 to 8 players, and that skill pays in each.
  `fair` plays 14 games of most kinds and more where luck counts for more (60 of Biggest Fan and Pie Fight, where 14 were mostly luck, 40 of Who Was It? and 400 of Bad Mirror).
  `pay` checks that playing well pays with eight in Ducks and Ah-Choo!, that it pays neither too much nor too little in Ah-Choo! with 2 and 8
  and Bad Photographer with 2 to 4, and that Bad Mirror and Who Was It? stay fair at every table size.
  `shows` also checks the secret dares: `SAY=1` prints how often each one is done by accident and by somebody who tries.
- With the repo served on port 8962 and `NODE_PATH=$(npm root -g)`: `tests/page.js gate|solo|jobs|sizes|computer` (the gate,
  real touches, saving, every screen at nine sizes, a round with only the keyboard, the camera in your hands and in somebody else's) and `tests/online.js play|kinds|hand|camera|pie|ball|scarf|ducks|fans|sneeze|seesaw|dodge|late|away|again|full|direct|pick|down` (real
  browsers in a real room, up to eight). `DESK=1` gives both of them computer windows (not `sizes`). Most parts take under a minute,
  `hand` about nine (`HAND=pano,cake` runs only those) and `kinds` about ten (`LOT=0` to `4` runs one lot of it, two and a half at most); run two at a time.
