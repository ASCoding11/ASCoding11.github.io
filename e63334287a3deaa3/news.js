/*
 * Back Room "What's new".
 *
 *   <script src="/e63334287a3deaa3/news.js" defer></script>
 *
 * Puts "What's new" under the page header (above the Party panel), laid out like a newsstand: a nameplate (What's
 * new, the issue as Vol. 2 · No. 26 from the latest version, today's date, how many entries are new, ← → and All
 * updates) over a rack of magazine covers that scrolls sideways and snaps to each one (drag it with a mouse, swipe
 * it, or use the arrows or the ← → keys).
 *
 * Only the big news gets a cover: a new game, an update to a game (a 'feature' about a game with a card on the
 * page), a new theme or look for the site (a 'feature' with theme: true) or a teaser ('soon'). Everything else goes
 * In brief on the last slide. A cover is mostly picture: the game's own preview.jpg (the screenshot on its card),
 * zoomed in and printed like a poster (a wash of the cover's colour, a light leak, halftone dots, grain), with the
 * masthead and issue line on top, a "New game!" sticker on a launch, and at the foot the kicker (All new, Update ·
 * <game>, Coming soon), the headline sized to fill the width (a new game's name, or the entry's short `cover`
 * line) and one line from the entry's first point. One cover per game: a launch leads its game's cover for NEW_DAYS
 * days ("All new"), then the game's newest update does, and its other entries join that story under "Also new in
 * <game>" (the newest MORE). An update about several games gets a cover of its own. The first cover is the lead,
 * twice as wide where there's room; the rack holds SLIDES.
 *
 * The last slide is always In brief: the newest BRIEFS entries that aren't any cover's story (bug fixes, small
 * tweaks, site-wide changes) as a newspaper column, as many lines as fit, each opening its own story, and Every
 * update. A cover (or a brief) opens its story over the page: the picture, the same kicker and headline, the date,
 * every point, the keywords, the rest of that game's news, a big Play button for each of its games (in the page's
 * game layer when there is one), the entry's own link, and Next story (← → step through the stories). All updates
 * opens every change as a card per release, grouped by day, PAGE days at a time, or fewer once they hold CARDS
 * cards (Show older for more).
 *
 * A dot on the nameplate marks entries you haven't opened yet, and their covers say "Just in"; opening any story or
 * the list counts as reading them all. It's remembered only in this browser (localStorage `news:seen`). The
 * nameplate, In brief and the dialogs take the page's colours and fonts (--panel, --ink, --display…), so they fit
 * the Back Room page, the phone page and the home page's copy, light or dark; the covers bring their own, a dark
 * and a bright colour per game (PAL). With reduced motion nothing drifts, wobbles or slides.
 *
 * ---- Adding an entry ----
 * In a pull request, DON'T edit NEWS below: add your entry as its own file in news/ (see news/README.md). When the
 * pull request is merged, a workflow gives it the next version and the merge date and puts it at the top of NEWS
 * here in this same format, so open pull requests never conflict on these lines. Only a commit pushed straight to
 * main (or a typo fix in an old entry) edits NEWS directly: add an object to the TOP (newest first):
 *
 *   {date: '2026-10-22', version: '1.7', title: 'Short headline', kind: 'game',
 *    games: ['Deepword'], items: ['One short sentence per change, in plain words.', '…']},
 *
 *   date     the day it went live (the merge date, local time), as YYYY-MM-DD. An entry dated in the future is
 *            hidden until that day (for things that switch themselves on at a date, like the holidays)
 *   kind     'game'    a new game: a cover, "All new"                                  "New game 1.7" in the list
 *            'feature' a new feature or big update: a cover when it's about a game with a card on the page (named
 *                      in tags or as "Game name:" at the start of the title), else a line In brief     "Update 1.7"
 *            'fix'     bug fixes and small tweaks, to a game or the site: a line In brief, never a cover
 *                                                                                       "Bug fix 1.7.1"
 *            'soon'    a teaser for something on its way: a cover with "Coming soon" on dark violet, showing its img
 *                      or else a drawing of a curtained stage. Its version is kept for the dot but not shown. Tease,
 *                      never tell: no names, no dates. Take the entry out again when the real news goes in.
 *   version  a new game or a big feature bumps the minor number and drops the patch
 *            (1.6 -> 1.7, and 1.7.2 -> 1.8); a fix-only release adds or bumps a patch
 *            number (1.7 -> 1.7.1 -> 1.7.2). Never reuse a version.
 *            From the winter update (27 November 2026) the numbers restart at 2.01 and count up the same way,
 *            always with two digits in the middle: 2.01 -> 2.02 ... 2.09 -> 2.10, fixes 2.01.1, 2.01.2. Write
 *            '2.01', never '2.1'. Entries before that keep their 1.x numbers.
 *            An entry added afterwards for something that already went out (like the four puzzle
 *            games of Oct 23) can leave version out; it then shows as just "New game".
 *   title    a few words that say plainly what changed: the line In brief, the card's title in the list, and the
 *            subhead under a cover line in the story (left out when the two share a word). With no `cover`, the
 *            cover's headline too (a leading "Game name:" then moves up into the kicker).
 *   theme    optional, true on a 'feature' for a new theme or look for the site (a seasonal look, a new colour
 *            theme): it gets a cover of its own with the kicker "New look", its img or else a drawing.
 *   cover    the headline on the cover: 2–4 simple words that say what's new at a glance, smooth and upbeat, never a
 *            sentence and never a pun to puzzle out ('New levels added!', 'Redesigned characters', 'Harder than
 *            ever', not 'Driftfall characters get real builds'). Give one to every 'feature' about a game and every
 *            teaser. Leave the game's name out: it's in the kicker above. A new game's cover shows its name instead.
 *   games    optional: the names of the brand-new games in this entry, as on their cards. The launch's cover says
 *            "All new" and its story gets a Play button for each (each opens the Back Room folder named like the
 *            game in lowercase with dashes, so 'Melon Merge' opens melon-merge/; write 'Name:folder' when the
 *            folder is named differently). The list shows them as chips too. Leave it out for updates and fixes.
 *   items    the bullet points, written for players, in your own words. The start of the first one, up to its first
 *            colon or full stop, is the line under the cover's headline: lead with what players will notice.
 *   img      optional: a snapshot for the entry, or a list of up to 3, as a path inside the Back Room folder. A cover
 *            uses it only when it isn't a phone thumbnail ('m/thumbs/<folder>.jpg', 560 × 350); otherwise a cover
 *            shows its games' preview.jpg (up to 3 side by side), then the thumbnail if a preview is missing, then
 *            one of the NEWS_ART drawings, picked from its tags, title and points (artOf()). So a teaser can bring its
 *            own poster and an update needs no picture at all. The list shows the entry's own snapshots on its card.
 *            Only plain relative paths to .jpg/.png/.webp files are used (no http:, no ../), so every picture comes
 *            from the site's own folders.
 *   tags     optional: up to 4 short keywords shown as little tags in the story and in the list, like
 *            ['Battle royale', 'Up to 30 players', 'Build'] (each cut to 28 characters). A tag that names a game with
 *            a card on the page also files the entry under that game.
 *   link     optional: {text: 'Open the Marketplace', href: '/marketplace/'}, a link shown under the bullet points
 *            for news about another part of the site. Only paths on this site (starting with one /) are used.
 *
 * ---- Spotlight ----
 * SPOTLIGHT (below NEWS) puts one game's story first in the rack, as the lead cover, for `days` days from `from`,
 * with its own kicker ("New battle royale") and 2–3 keywords. Set SPOTLIGHT to null for none. (The strip before the
 * covers had a × that hid it, kept in localStorage `news:spot`: such a record still hides the spotlight it was for,
 * and is removed once that spotlight has ended.)
 *
 * ---- Partner banner (the ADS list) ----
 * To change it, edit ADS (below SPOTLIGHT): one entry per banner, each with name, line, button, href, img, alt, art
 * and four colours, and optionally `strong`, a part of the name drawn in bold (Flux **Pre**formance, like its logo);
 * `on: false` hides that banner. By default the banner takes the page's colours (the card colour, the text colour and
 * the Back Room's maroon for the button, blue in the holiday look), so it matches Dark, Light and the seasonal looks; the
 * four colours are then only fallbacks. `theme: false` on an entry keeps its own four colours instead. Up to two: side by side when there's room for both, stacked otherwise.
 * Each is a partner's banner under the strip, full width: its photo on one side and the name, the line and the button
 * on the other (photo on top on a phone). It carries no "Sponsored" or "Ad" tag (the owners' call: it's a partnership);
 * it opens in a new tab with rel="noopener sponsored". Nothing is loaded from the partner's site or anywhere else until
 * someone clicks: no script, no tracker, no cookie.
 *   img   optional: a picture the partner has said we may use, saved inside the Back Room folder: wide, about
 *         960 × 510 (the photo is cropped to fill its side, centred), a .jpg or .webp under about 120 KB. Left empty (or if the file is missing), the banner
 *         shows a little drawing made in code instead, chosen by `art` ('candy', a candy bar, 'car', a plain car,
 *         'video', a screen with a play button, or 'youtube', YouTube's own icon, only for a link to a YouTube channel,
 *         as YouTube's brand guidelines allow; never any other company's logo). `alt` says what the picture shows.
 *   href  an https:// address; anything else switches the tile off.
 *
 * Several entries can share a date (say 1.7 and then 1.7.1 the same day); they're shown
 * under one day. Text is put on the page as plain text, never as HTML. Leave out anything
 * private or admin-only.
 */
(function () {
  var NEWS = [
    {date: '2027-01-01', version: '2.277.5', title: 'WWII Frontline: Crossroads: better trees and a real parachute at night', kind: 'fix',
     tags: ['WWII Frontline: Crossroads'], items: [
      'On the night map you can see the sky through the trees now. From below they were solid black blocks.',
      'The parachute caught in the big oak looks like one, with its panels, folds and lines. It\'s in WWII: Frontline too.']},
    {date: '2027-01-01', version: '2.277.4', title: 'WWII Frontline: Crossroads: the whole name shows while it loads', kind: 'fix',
     tags: ['WWII Frontline: Crossroads'], items: [
      'The loading screen no longer cuts the last letter off the game\'s name on wide screens.']},
    {date: '2027-01-01', version: '2.277.3', title: 'WWII Frontline: Crossroads: hedges look like hedges up close', kind: 'fix',
     tags: ['WWII Frontline: Crossroads'], items: [
      'Run up to a hedge on The Crossroads and you see leaves, not a black patch over half the screen.',
      'The tip about sliding shows when you are really running, not while you push against a wall or a hedge.']},
    {date: '2027-01-01', version: '2.277.2', title: 'WWII Frontline: Crossroads: an empty gun swaps itself', kind: 'fix',
     tags: ['WWII Frontline: Crossroads'], items: [
      'Fire a gun with no rounds left and you pull out your other one. If both are empty, the game tells you to look for a pouch on the fallen.']},
    {date: '2027-01-01', version: '2.277.1', title: 'WWII Frontline: Crossroads: the winning kill counts on the score table', kind: 'fix',
     tags: ['WWII Frontline: Crossroads'], items: [
      'When a computer soldier wins the match, his last kill now shows next to his name, so each side\'s kills add up to its score.']},
    {date: '2027-01-01', version: '2.277', title: 'Full Paddock', kind: 'game',
     games: ['Full Paddock:paddock'], img: 'm/thumbs/paddock.jpg', tags: ['Full Paddock', 'Racing'], items: [
      '27 cars, from a town hatchback to a Grand Prix single-seater, and every one drives differently.',
      'Eight circuits: a banked speedway, a mountain pass, harbour streets, a city under floodlights and more.',
      'Win 17 career events and championships, and pass your tests to earn three licences.',
      'Race the ghost of your own best lap in time trials.',
      'Never raced before? First drive teaches you the basics, and driving help stays on until you switch it off.',
      'Open it by typing ascoding11.com/full-paddock.']},
    {date: '2027-01-01', version: '2.276', title: 'Say Squish!', kind: 'game',
     games: ['Say Squish!:say-squish'], img: 'm/thumbs/say-squish.jpg', tags: ['Say Squish!', 'Party', 'Bots', 'Photos'], items: [
      'Squeeze into the group photo, smile, and shove everyone else out of it before the flash.',
      '20 kinds of round: hide in a police line-up, throw pies, share one scarf, find out who made that smell.',
      'Play a show of five rounds with five bots. The last one counts double.',
      '31 solo jobs, with three ticks to earn on each.',
      'Every photo goes in an album at the end, ready to save.',
      'Playing with friends online comes later.',
      'Open it by typing ascoding11.com/say-squish.']},
    {date: '2027-01-01', version: '2.275', title: 'Crossroads, WWII team battles against computer soldiers', kind: 'game',
     games: ['WWII Frontline: Crossroads:warzone'], img: 'm/thumbs/warzone.jpg', tags: ['WWII Frontline: Crossroads', 'Team shooter'], items: [
      'Pick 1v1 up to 4v4, and computer soldiers fill both sides, so a match is ready whenever you are',
      'Two modes: race to the kill limit in Team Deathmatch, or take and hold A, B and C in Strongpoints',
      'Two maps, a village crossroads by day and a hamlet by night, and three levels of computer soldier',
      'Mouse and keyboard, or touch. It shows war violence, and blood is off until you turn it on']},
    {date: '2027-01-01', version: '2.274', title: 'Thunderwake: two brothers, one hammer, one angry serpent', kind: 'game',
     games: ['Thunderwake'], img: 'm/thumbs/thunderwake.jpg', tags: ['Thunderwake', 'Story action'], items: [
      'Throw the hammer, bend it round corners and call it back through everyone in the way.',
      'Five chapters from the old Norse poems: crash a giants’ wedding in a veil, race goats across the sky and face the World Serpent.',
      'Find silver off the path and cut runes that change your hammer and your lightning.',
      'Hold out as long as you can in The long night, a survival mode that keeps your best hour.']},
    {date: '2027-01-01', version: '2.273.1', title: 'Powder Flip: fair daily ranking', kind: 'fix',
     tags: ['Powder Flip'], items: [
      'Every score on the Daily mountain is now ridden again before it shows, so made-up scores stay off the ranking.',
      'Scores sent before this update are off today\'s ranking. Your own bests are safe, so ride again to get back on it.']},
    {date: '2027-01-01', version: '2.273', title: 'Grand Burglary: 16 jobs in a full-size Manhattan', kind: 'game',
     cover: 'A whole city to rob', games: ['Grand Burglary:slickwater'], img: 'm/thumbs/slickwater.jpg', tags: ['Grand Burglary'], items: [
      'Play as Mara, who picks locks, and Jonah, who drives, and switch between them on the job',
      'Pull off 16 story jobs, from a tow pound to an auction house, four of them big heists',
      'Explore Manhattan from the Battery to 110th Street by car, boat, helicopter or subway']},
    {date: '2027-01-01', version: '2.272', title: 'Stormrig, a flying suit story in five chapters', kind: 'game',
     games: ['Stormrig:stormrig'], img: 'm/thumbs/stormrig.jpg', tags: ['Stormrig', 'Story action'], items: [
      'Build a suit from scrap, smash out of a mine under the sea, then build one that flies.',
      'Hover over the waves, go flat out through the storm and catch lightning to fill your suit.',
      'Bring down giant machines. The last one is made of a harbour crane, a dredger and half a ship.',
      'Finish chapter 3 to open Patrol: five calls for help in one night, against the clock.']},
    {date: '2027-01-01', version: '2.271', title: 'Agent 00X: a spy story on the Amalfi Coast', kind: 'game',
     games: ['Agent 00X:blacktie'], img: 'm/thumbs/blacktie.jpg', tags: ['Agent 00X', 'Spy action'], items: [
      'Five missions: sneak into a villa, hold a square, outrun a helicopter, follow a courier and get an informant out',
      'Take guards down quietly from behind, or fight from cover. It\'s your call',
      'Then roam the whole town, try five jobs for medals and pick up a new assignment every day',
      'It\'s a shooter, with no blood unless you turn it on. Keyboard and mouse, controller or touch']},
    {date: '2027-01-01', version: '2.270', title: 'Starving Trials: outlast everyone in the forest', kind: 'game',
     games: ['Starving Trials:hemlock'], img: 'm/thumbs/hemlock.jpg', tags: ['Starving Trials'], items: [
      'New game: twelve start with empty hands in a huge forest. Grab a weapon, find food and be the last one standing.',
      'Block as well as you swing: swords, axes, spears, knives and bows each fight their own way.',
      'Watch the sky and the trees: storms, wildfire, wolves, floods and four supply crates change every match.']},
    {date: '2027-01-01', version: '2.269', title: 'Threeline: swing through three cities at once', kind: 'game',
     games: ['Threeline'], img: 'm/thumbs/threeline.jpg', tags: ['Threeline'], items: [
      'New game: a story in five chapters about Marlow, Dez and Pip, who live in three versions of one city.',
      'Throw a line to swing, run up walls, dive, and let go with a kick. In fights, pull people off their feet or tie them up.',
      'In Free swing, take any of the three to any of the cities. Every chapter keeps your best time.']},
    {date: '2027-01-01', version: '2.268', title: 'WWII: Ironwing, a carrier fighter campaign in ten missions', kind: 'game',
     games: ['WWII: Ironwing:ironwing'], img: 'm/thumbs/ironwing.jpg', tags: ['WWII: Ironwing', 'Air combat'], items: [
      'Ten missions over the Kalder Sea, from your first carrier launch to a hunt for the enemy carrier before dark',
      'Dogfight, drop bombs, fire rockets and land on a moving deck, or hold one key and let the aircraft land itself',
      'Scramble sends wave after wave at you, and there is a new daily sortie to fly every day',
      'Mouse and keyboard, or touch. It shows war violence, with no blood and no real nations or badges']},
    {date: '2027-01-01', version: '2.267', title: 'Curb Club: two minutes, one board, one long combo', kind: 'game',
     games: ['Curb Club:skate'], img: 'm/thumbs/skate.jpg', tags: ['Curb Club'], items: [
      'Real pushes, pops, grinds and hard falls, on a board that rolls and turns with weight',
      'Four spots to skate: a school yard, a downtown plaza, a warehouse and a park above the bay',
      'Two-minute runs with 40 goals, free skate with no clock, and battles against bots']},
    {date: '2027-01-01', version: '2.266', title: 'Groundbreaker: a superhero story you fly through', kind: 'game',
     games: ['Groundbreaker'], img: 'm/thumbs/groundbreaker.jpg', tags: ['Groundbreaker'], items: [
      'New game: a superhero story in five chapters. You are Rafa, 19, late for everything, and suddenly very strong.',
      'Fly where you look, slam down from the sky, throw cars, and watch buildings break where you hit them.',
      'Get knocked down and you can get back up, a little stronger each time. Every chapter keeps your best time.']},
    {date: '2027-01-01', version: '2.265', title: 'WWII: Frontline, a war campaign in eight missions', kind: 'game',
     games: ['WWII: Frontline:ironveil'], img: 'm/thumbs/ironveil.jpg', tags: ['WWII: Frontline', 'War campaign'], items: [
      'Eight missions, from a field in Normandy to a radio mast in the snowy Ardennes',
      'A squad that fights beside you: go in quietly with the rifle butt, or go in loud',
      'Checkpoints in every mission, a grade at the end and three difficulties',
      'Mouse and keyboard, or touch. It shows war violence, and blood is off until you turn it on']},
    {date: '2027-01-01', version: '2.264', title: 'Longspur: saddle up for an open-world Western', kind: 'game',
     games: ['Longspur'], img: 'm/thumbs/longspur.jpg', tags: ['Longspur'], items: [
      'New game: ride out across mesas, prairie, a river and pine hills, all on one map with no loading between them.',
      'Five jobs for the sheriff: chase off rustlers, guard the pay coach, clear a hideout and stand against the gang at dusk.',
      'When the story ends, the wanted posters don\'t. Track outlaws to their camps, hunt, or catch the train.']},
    {date: '2027-01-01', version: '2.263', title: 'Greenroom', kind: 'game',
     games: ['Greenroom:surf'], img: 'm/thumbs/surf.jpg', tags: ['Greenroom', 'Surfing', 'Tricks', 'Daily'], items: [
      'A brand-new surfing game: paddle in, stand up and ride each wave to its very end.',
      'Carve the face, launch airs off the lip, spin, flip and grab your board six different ways.',
      'Slow down at the right moment and the wave closes over you: that\'s the barrel.',
      'You always see what the wave does next, so every wipeout is yours to fix.',
      'Five breaks, 39 goals, and new surfers, suits and boards to unlock by playing.',
      'Today\'s swell gives everyone the same waves until midnight.',
      'Open it by typing ascoding11.com/greenroom.']},
    {date: '2027-01-01', version: '2.262', title: 'Powder Flip', kind: 'game',
     games: ['Powder Flip:ski'], img: 'm/thumbs/ski.jpg', tags: ['Powder Flip', 'Skiing', 'Tricks', 'Daily'], items: [
      'Ski down an endless mountain and turn every jump into spins, flips, corks and grabs.',
      'One life. Harder tricks score more, linking them builds a multiplier, and one fall ends the run.',
      'Seven places, from sunrise on the ridge to the northern lights.',
      'A daily mountain that\'s the same for everyone, with its own ranking.',
      'Finish goals to unlock skiers, outfits and skis.',
      'Open it by typing ascoding11.com/powder-flip.']},
    {date: '2027-01-01', version: '2.261.2', title: 'Looks take longer to earn', kind: 'fix',
     tags: ['Asteroid Run', 'Spire', 'Flip Rider', 'Slide Squad'], items: [
      'Trails in Asteroid Run, hats in Spire, vehicles and places in Flip Rider, and stripes, kits, wheels and smoke in Slide Squad now cost more coins.',
      'You keep every coin you have and every look you already own.',
      'Runners, cars and parts cost the same as before, and playing pays the same.']},
    {date: '2027-01-01', version: '2.261.1', title: 'Name filter update', kind: 'fix',
     items: [
      'Names and gift notes go through an updated name filter that understands Spanish as well as English and hides phone numbers.']},
    {date: '2027-01-01', version: '2.261', title: 'Swaphop: every jump swaps the blocks', kind: 'game',
     games: ['Swaphop'], img: 'm/thumbs/swaphop.jpg', tags: ['Swaphop'], items: [
      'New game: a blocky obby where orange and blue blocks take turns being solid, and every jump flips them.',
      'Six stages in one run, from a warm up to sliding blocks and a last climb. Green pads save your place.',
      'A clean run takes about 45 seconds. The clock keeps your best, so go beat it.']},
    {date: '2027-01-01', version: '2.260.1', title: 'The shops inside four games are open, and playing pays for it all', kind: 'fix',
     tags: ['Asteroid Run', 'Flip Rider', 'Spire', 'Slide Squad'], items: [
      'Asteroid Run: trade crystals for runners and trails.',
      'Flip Rider: spend coins on vehicles, riders and places.',
      'Spire: four hats you can buy with coins.',
      'Slide Squad: stripes, kits, wheels and smoke for your credits.',
      'Everything is paid for with what you earn by playing. No real money.']},
    {date: '2027-01-01', version: '2.260', title: 'Smooshery: smoosh two things, make a new one', kind: 'game',
     games: ['Smooshery'], img: 'm/thumbs/smooshery.jpg', tags: ['Smooshery', 'Puzzle'], items: [
      'Start with water, fire, dirt and wind, and smoosh two together to make something new.',
      'Find all 203 things, from mud and steam to castles, robots and dragons.',
      'Stuck? Use a hint, or aim for the thing on the wanted card.',
      'Open the book to see everything you’ve made and how you made it.']},
    {date: '2026-12-31', version: '2.259.2', title: 'Home page: study tools and 3D places are easier to find', kind: 'fix',
     tags: ['Home page'], items: [
      'A new Study tools button sits right beside Play games.',
      'A new Learn and explore row opens Grade planner, Test me, Handwriting Typewriter, the Colosseum, the Pyramids of Giza and the Eiffel Tower in one tap.',
      'Rubric check, Group board and Activities list are now on the home page too, under Web applications.']},
    {date: '2026-12-30', version: '2.259.1', title: 'Backrooms 1v1–4v4: online wins count once', kind: 'fix',
     tags: ['Backrooms 1v1–4v4'], items: [
      'Opening the page again on the end screen of a match you won no longer counts the win twice.']},
    {date: '2026-12-30', version: '2.259', title: 'New tool: Group board', kind: 'feature',
     tags: ['Tool'], items: [
      'Send your group one link and see who\'s doing what, by when.',
      'Late tasks and tasks nobody has taken stand out, so nothing gets missed.',
      'It\'s on the Productivity page, free, with no account.']},
    {date: '2026-12-30', version: '2.258.6', title: 'Slide Squad and Keyed Up: online races survive a bad signal', kind: 'fix',
     tags: ['Slide Squad', 'Keyed Up'], items: [
      'Slide Squad: lose the signal as a battle ends and you come back to the battle your friends are in, instead of pulling them out of it.',
      'Slide Squad: the next battle starts on time even when the first driver is looking at another tab.',
      'Slide Squad: a battle counts even if your rival leaves, or loses the signal, the moment it ends.',
      'Keyed Up: a racer who drops out for a moment comes back to the same race, and whoever stayed keeps running it.',
      'Slide Squad and Keyed Up: when two people go for a room\'s last seat at once, only one gets it.']},
    {date: '2026-12-30', version: '2.258.5', title: 'Sloped: your best stays when you leave a run', kind: 'fix',
     items: [
      'A new best is now kept if you quit to the title, restart or press R in the middle of a run, or close the page.',
      'A Daily drop that runs past midnight now counts for the day you started it.']},
    {date: '2026-12-30', version: '2.258.4', title: 'Games start right after an update', kind: 'fix',
     items: [
      'Over 100 games no longer get stuck on loading because your browser kept an old piece of them.',
      'Games you open straight from their link are now saved for playing without internet too. Big ones may need a second visit.']},
    {date: '2026-12-30', version: '2.258.3', title: 'Alone in a lobby? Now it tells you how to play bots', kind: 'fix',
     tags: ['Shell Crackers', 'Props vs Hunters', 'Chromaflage'], items: [
      'Shell Crackers, Props vs Hunters and Chromaflage: if nobody else is online yet, the waiting screen says how to jump into practice with bots.',
      'Props vs Hunters: the lobby panel no longer covers the key hints at the bottom of the screen.']},
    {date: '2026-12-30', version: '2.258.2', title: 'Slide Squad: the Look tab shows what is yours and what is free', kind: 'fix',
     tags: ['Slide Squad'], items: [
      'The Look tab shows free paint, wheel colours and the looks you own for now.',
      'Every look you bought stays on your car. Cars and parts are as they were.']},
    {date: '2026-12-30', version: '2.258.1', title: 'Signing in anywhere keeps your play time', kind: 'fix',
     tags: ['Leaderboards'], items: [
      'Play as a guest, then sign in with Google from any page: your hours and records on the Leaderboards now come with you.',
      'Before, that only worked if you signed in on the home page or in the Back Room.']},
    {date: '2026-12-30', version: '2.258', title: 'New tool: Test me', kind: 'feature',
     tags: ['Tool'], items: [
      'Paste your notes and get quizzed on the terms in them.',
      'What you miss comes back in the same round, then again on later days.',
      'It\'s on the Productivity page, free, with no account and no AI.']},
    {date: '2026-12-30', version: '2.257', title: 'New tool: Rubric check', kind: 'feature',
     tags: ['Tool'], items: [
      'Paste a rubric and your draft, then tap the sentences that meet each point.',
      'Paste a new version and your marks move with it.',
      'It\'s on the Productivity page, free, with no account and no AI.']},
    {date: '2026-12-30', version: '2.256', title: 'New tool: Activities list', kind: 'feature',
     tags: ['Tool'], items: [
      'Write your college activities to the Common App\'s limits and see exactly what would get cut off.',
      'Trim wordy lines with one click, then copy each box across.',
      'It\'s on the Productivity page, free, with no account.']},
    {date: '2026-12-30', version: '2.255', title: 'New tool: Grade planner', kind: 'feature',
     tags: ['Tool'], items: [
      'Find out what you need on the final to get the grade you want.',
      'See what each missing assignment is costing you, and what handing it in late would bring back.',
      'Type your classes in or bring them over from Canvas. It\'s on the Productivity page, free, with no account.']},
    {date: '2026-12-30', version: '2.254.16', title: 'Battle Royale: hands that look right', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Pick something up down a ramp and it comes up to your hand, then in to your chest, instead of vanishing.',
      'Pick something up beside a wall and your gun swings down out of the way, then comes back up.',
      'Open a Medkit and your fist stays below your chin, not in front of your face.']},
    {date: '2026-12-30', version: '2.254.15', title: 'Bot team-mates come for you', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Knocked down in Duos or Trios, a bot team-mate now comes to pick you up from far off, up or down a hill, or on another floor']},
    {date: '2026-12-30', version: '2.254.14', title: 'Handwriting shows your page sooner', kind: 'fix',
     tags: ['Handwriting'], items: [
      'On a phone, the paper is on screen as soon as you open it, with paper, ink and saving options folded into one row.',
      'Saving a picture of a longer piece now tells you which page you saved, and how to get the rest.']},
    {date: '2026-12-30', version: '2.254.13', title: 'Canvas Wrapped tells you what to try next', kind: 'fix',
     tags: ['Canvas Wrapped'], items: [
      'A new slide turns your numbers into up to three things to do, like which class to start a day sooner or which missing work to ask about.',
      'It compares your scores on early and last-minute work, when there are enough of both to be fair.']},
    {date: '2026-12-30', version: '2.254.12', title: 'Prompted puts your draft first', kind: 'fix',
     tags: ['Prompted'], items: [
      'On a phone, opening an essay now shows your draft straight away, and the word count stays in view while you write.',
      'Track your main 650-word Common App essay next to your supplements, due with your first school.',
      'Paste "respond to one of the following" and Prompted knows you only have to write one.',
      'Prompts copied from a form with * marks no longer run together.']},
    {date: '2026-12-30', version: '2.254.11', title: 'Nearword: your Unlimited word waits for you', kind: 'fix',
     tags: ['Nearword'], items: [
      'Play unlimited, after the word of the day, now goes on with the Unlimited word you had begun, with all your guesses. Before, it started a new one.']},
    {date: '2026-12-30', version: '2.254.10', title: 'Docket: smarter plans for tests and pasted lists', kind: 'fix',
     tags: ['Docket'], items: [
      'Studying for a test is now planned before the test day, not the evening after it.',
      'Add "Chem test Friday" and Docket files it under Chemistry by itself.',
      'Fix the title of anything you typed or pasted, right from its details.',
      'On phones, today\'s work is no longer listed twice and messages stay off the Done buttons.']},
    {date: '2026-12-30', version: '2.254.9', title: 'Deepword: finishing yesterday\'s dive leaves today\'s alone', kind: 'fix',
     tags: ['Deepword'], items: [
      'Finish yesterday\'s dive in an old tab after midnight, and the dive you have started today stays, and so do its answers once it is finished.']},
    {date: '2026-12-30', version: '2.254.8', title: 'Rimshot: your best Shootout is kept when you leave early', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Pass your best Shootout score and it is saved with that basket, even if you go to the menu, restart or close the page before the minute is up.']},
    {date: '2026-12-30', version: '2.254.7', title: 'Spire: your first finish of the sky obby pays in full', kind: 'fix',
     tags: ['Spire'], items: [
      'Reach the summit of the obby for the first time and you get the full prize: 100 coins and 300 XP. It was paying 10 and 40.',
      'The 20-coin prize for finishing a world comes once, the first time you clear it.']},
    {date: '2026-12-30', version: '2.254.6', title: 'Jarvis always sounds like Jarvis', kind: 'fix',
     tags: ['Jarvis'], items: [
      'Jarvis sometimes spoke in a completely different voice. Now it\'s always Lewis, and anything he can\'t say is shown on the screen.']},
    {date: '2026-12-30', version: '2.254.5', title: 'Jarvis has a deeper voice', kind: 'fix',
     tags: ['Jarvis'], items: [
      'Jarvis is now spoken by Lewis, a different British man with a much deeper voice.']},
    {date: '2026-12-30', version: '2.254.4', title: 'Jarvis has a proper voice now', kind: 'fix',
     tags: ['Jarvis'], items: [
      'Jarvis now speaks as a British man, on every computer. Before, it used whatever voice your browser happened to have.']},
    {date: '2026-12-30', version: '2.254.3', title: 'Jarvis: find out if a friend could fool it', kind: 'fix',
     tags: ['Jarvis'], items: [
      'After someone else reads 10 lines, Jarvis says whether it would keep out at least 99 of 100 sentences they say, and gets stricter if it has to.']},
    {date: '2026-12-30', version: '2.254.2', title: 'Jarvis: harder to fool with a single word', kind: 'fix',
     tags: ['Jarvis'], items: [
      'After "Test me", Jarvis is stricter about single words like "undo". If it isn\'t sure it\'s you, it asks for a whole sentence.']},
    {date: '2026-12-30', version: '2.254.1', title: 'Jarvis: test how well it knows your voice', kind: 'fix',
     tags: ['Jarvis'], items: [
      'Choose "Test me" and say 20 short things, and Jarvis sets itself to your voice, so someone who sounds like you has a harder time getting past.',
      'Then dare a friend to try. Jarvis counts how often it would take them for you, and keeps nothing of their voice.']},
    {date: '2026-12-30', version: '2.254', title: 'Jarvis: a sleeker look, and watch your design take shape', kind: 'feature',
     cover: 'A sleeker Jarvis', tags: ['Jarvis'], items: [
      'Jarvis has a new look, with finer lettering and more realistic metal.',
      'While a design is being made, your words float around it in 3D and a ring shows how far along it is.',
      'Say "make me a prompt for..." and Jarvis gets your words ready to paste into Claude, which writes it.',
      'Say "open the games" to jump to another part of the site.']},
    {date: '2026-12-30', version: '2.253.4', title: 'New look for the engineering projects', kind: 'fix',
     items: [
      'Joukowsky Dynamics, Tideline and Applied Robotics have been redesigned, with the 3D models and circuit drawings front and centre.']},
    {date: '2026-12-30', version: '2.253.3', title: 'A sleeker look for the study apps', kind: 'fix',
     items: [
      'Docket, Prompted, Boxed and Hype Cycle Exchange have a new dark look, with bigger headings and calmer panels.',
      'Handwriting Typewriter is now a clean desk with your page in the middle, and it has a proper dark mode.']},
    {date: '2026-12-30', version: '2.253.2', title: 'Boostball: the 3-2-1 countdown no longer hides behind the tip on phones', kind: 'fix',
     tags: ['Boostball'], items: [
      'On a phone, the first kickoff\'s countdown and the controls tip now each have their own space.',
      'In Spanish, the drift button\'s word fits inside its circle.']},
    {date: '2026-12-30', version: '2.253.1', title: 'Long Hunt: animals run round the water', kind: 'fix',
     tags: ['Long Hunt'], items: [
      'Frightened deer, zebras and other land animals now run round lakes and pools instead of galloping along the bottom.',
      'Heat should be a little easier, because its animals stay where you can hit them. Some other hunts near water may be a little harder.']},
    {date: '2026-12-30', version: '2.253', title: 'Jarvis: a 3D workbench you talk to', kind: 'feature',
     tags: ['Engineering', 'Voice'], link: {text: 'Open Jarvis', href: '/jarvis/'}, items: [
      'Say “build me a robot arm”, then “blow it up” to see every part.',
      'Teach it your voice, and it ignores most other people.',
      'Save what you make for 3D printing.']},
    {date: '2026-12-29', version: '2.252.1', title: 'Handwriting reads your photos better', kind: 'fix',
     tags: ['Website'], link: {text: 'Open Handwriting', href: '/handwriting/'}, items: [
      'The photo reader has a new brain, about three times bigger, that trained overnight on the same handwriting.',
      'It gets more words right in photos it has never seen, and fewer wrong letters get saved as your handwriting.',
      'Reading a photo takes a little longer than before.']},
    {date: '2026-12-29', version: '2.252', title: 'Crosswind: a realistic flight simulator', kind: 'game',
     games: ['Crosswind'], img: 'm/thumbs/crosswind.jpg', tags: ['Crosswind', 'Flight simulator'], items: [
      'Fly a trainer, a bush plane or a twin-jet airliner, each with a working cockpit.',
      'Learn from scratch in eight lessons, from your first takeoff to an instrument approach.',
      'Take on six scored challenges, including an engine-out glide and a night landing in low cloud.',
      'Choose the airfield, the time of day, the clouds and the wind in Free flight.']},
    {date: '2026-12-29', version: '2.251.10', title: 'Dark Splash: standing still really is safe', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'Stand still and quiet for a second and the monster now drifts right past you, even if it brushes against you.']},
    {date: '2026-12-29', version: '2.251.9', title: 'Deepword: bots answer like people', kind: 'fix',
     tags: ['Deepword'], items: [
      'In Blowfish Brawl, bots no longer give obscure spellings like "krung thep". They say Bangkok.']},
    {date: '2026-12-29', version: '2.251.8', title: 'Sumo Duel: bots catch on to the sidestep', kind: 'fix',
     tags: ['Sumo Duel'], items: [
      'Sidestep the opening charge again and again and Normal, Hard and Expert bots now stop falling for it. Stop, and they soon go back to charging.',
      'Easy plays exactly as before.']},
    {date: '2026-12-29', version: '2.251.7', title: 'Rampline: race Arjun\'s track Shortcut in Community', kind: 'fix',
     tags: ['Rampline'], items: [
      'Shortcut is up under Community: ride the walls, climb the spiral and take the top spot on its own top 10.',
      'Built a track? Share now has a Put it in Community button, so everyone can race it.']},
    {date: '2026-12-28', version: '2.251.6', title: 'Battle Royale: cleaner Medkit, aiming and pickup moves', kind: 'fix',
     items: [
      'The Medkit\'s lid now visibly swings open while you heal and shuts at the end, with your arms kept outside the box.',
      'Swap away from a rifle while aiming and the view now waits for the rifle to drop out of sight before pulling back.',
      'Pick something up down a slope or ramp and your character bends, steps down and reaches closer to it.']},
    {date: '2026-12-28', version: '2.251.5', title: 'Battle Royale: better Medkit, swap and pickup moves', kind: 'fix',
     items: [
      'Your character now works with the Medkit while healing, instead of holding it still.',
      'Swap weapons while aiming a rifle and it now lowers out of view instead of vanishing.',
      'Pick something off the floor while standing on level ground and your character steps toward it.']},
    {date: '2026-12-28', version: '2.251.4', title: 'Battle Royale: better pickups and rifle swaps', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Pick something up off the floor and your character\'s hand now goes down toward it.',
      'Switching to or from the rifle while aiming now shows the swap: one gun goes down before the next comes up.']},
    {date: '2026-12-28', version: '2.251.3', title: 'Battle Royale: cleaner weapon swaps', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Changing weapons now reads properly: the old one is lowered, your hands come free for a moment and the new one is brought up.',
      'Long guns no longer swing up over your shoulder when you put them away.']},
    {date: '2026-12-28', version: '2.251.2', title: 'Turbo Trail: your ghost keeps the right pace', kind: 'fix',
     tags: ['Turbo Trail'], items: [
      'The ghost of your best run now reaches the portal when you did. It used to get there up to a second early. A ghost you already have is put right the next time you beat that level\'s best time.']},
    {date: '2026-12-28', version: '2.251.1', title: 'Battle Royale: tidier ramp knock-outs and drinking', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'A player knocked out at the foot or the top of a ramp now comes to rest on one side of the bend, not sunk into it or hanging over the edge.',
      'When you or a bot drinks a Shield Fizz or Shield Jug, the bottle now reaches the lips, masks and costume heads included.']},
    {date: '2026-12-28', version: '2.251', title: 'Real fabric and softer skin in the realistic 3D games', kind: 'feature',
     items: [
      'Shirts, uniforms and swimsuits now show their weave and folds up close, and no longer shine like plastic.',
      'Light soaks into skin and glows through ears, and faces shine only where real faces do.',
      'It\'s on in Pitchside, Fastbreak, Blitzline, Golf Tour, Dark Splash, WWII: Frontline and Warzone.']},
    {date: '2026-12-28', version: '2.250.14', title: 'Battle Royale: you can see a knocked-out player fall', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'A knocked-out player\'s things are drawn small until the body has gone, so they no longer hide the fall.']},
    {date: '2026-12-28', version: '2.250.13', title: 'Battle Royale: shots and swings look right up close', kind: 'fix',
     items: [
      'Firing with your gun tipped up at a wall now flashes out of the muzzle.',
      'A crowbar swing now stops at the face of a wall instead of sinking into it.']},
    {date: '2026-12-28', version: '2.250.12', title: 'Handwriting has practised on more real writing', kind: 'fix',
     tags: ['Website'], link: {text: 'Open Handwriting', href: '/handwriting/'}, items: [
      'The photo reader has now also practised on 575 more handwritten pages and about 3,000 single words.',
      'It reads new photos slightly better, and fewer wrong letters get saved as your handwriting.']},
    {date: '2026-12-28', version: '2.250.11', title: 'Battle Royale: guns stay out of walls', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Stand right up against a wall and your gun is pulled back and tipped up, not stuck through it.',
      'With reduced motion on, a knocked-out body now lies on the ground and lets go of what it held.']},
    {date: '2026-12-28', version: '2.250.10', title: 'Battle Royale: better pickaxe swing, better falls on hills', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Both arms now go round the body in a pickaxe swing instead of passing through the chest.',
      'A knocked-out player on a hill or a ramp now lies along the slope instead of half inside it.']},
    {date: '2026-12-28', version: '2.250.9', title: 'Battle Royale: your character puts its arms into building', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Placing a piece now takes both arms and the chest: a wall is heaved up, a floor pressed down and a ramp scooped up.',
      'Your hands flick out when you go into build mode or swap to another piece.']},
    {date: '2026-12-28', version: '2.250.8', title: 'Battle Royale: leans into a run, debris stays on slopes', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Characters lean into a start and rock back to a stop.',
      'Pieces broken off walls and crates now land on the ground under them, even on slopes.']},
    {date: '2026-12-28', version: '2.250.7', title: 'Flip Rider: sound comes back after erasing your progress', kind: 'fix',
     tags: ['Flip Rider'], items: [
      'If you muted the game and then erased your progress, it stayed silent although Mute was off. Now you hear it again right away.']},
    {date: '2026-12-28', version: '2.250.6', title: 'Battle Royale: better view aiming up, clearer crate breaks', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Aiming upward with a gun held over the shoulder now shows more of your character.',
      'Breaking a crate now throws bigger boards and a puff of sawdust you can see from further away.']},
    {date: '2026-12-28', version: '2.250.5', title: 'Flip Rider: lit ramps pay in full', kind: 'fix',
     tags: ['Flip Rider'], items: [
      'A clean flip off a FLIP ZONE ramp now always gives its triple boost to your multiplier. Before, a small bounce on landing cost you most of it.']},
    {date: '2026-12-28', version: '2.250.4', title: 'Forkful: your hint stays on the board', kind: 'fix',
     tags: ['Forkful'], items: [
      'The squares a hint marks now stay marked after a wrong move, until you play the right one. Before, they went away and you couldn\'t get them back.']},
    {date: '2026-12-28', version: '2.250.3', title: 'Battle Royale: clearer view and better breaking', kind: 'fix',
     items: [
      'Battle Royale: looking up no longer fills the screen with your own body, a low wall behind you no longer hides you, big red arrows show which side a hit came from, and broken things fly apart as boards, stone, metal or straw.']},
    {date: '2026-12-28', version: '2.250.2', title: 'Battle Royale: aiming and breaking things look better', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Aim up or down and the whole upper body tips with it, so the gun points where you look.',
      'Rocks, trees, crates, walls and builds shake when your pickaxe hits them.',
      'A broken build comes apart into boards that fall and land on the ground.']},
    {date: '2026-12-28', version: '2.250.1', title: 'Battle Royale: moves you can see', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Building now shows from behind: elbows out, and a hand flies up for each piece',
      'Drop from high up or touch down off the glider and your fighter lands in a deep squat',
      'Skydivers kick and paddle in the wind instead of hanging stiff']},
    {date: '2026-12-28', version: '2.250', title: 'Battle Royale: fighters that look alive', kind: 'feature',
     cover: 'Livelier fighters', tags: ['Battle Royale'], items: [
      'Jump and your fighter throws an arm out for balance',
      'A hit now rocks the whole upper body, so you can see it land',
      'Stand still and fighters breathe, shift their weight and look around',
      'A picked-up fighter now gets back on their feet much sooner on screen']},
    {date: '2026-12-28', version: '2.249.31', title: 'Battle Royale: a Mac shortcut no longer leaves a key held down', kind: 'fix',
     tags: ['Controls'], items: [
      'Press a shortcut such as Cmd and a letter while you play on a Mac and you no longer walk off by yourself']},
    {date: '2026-12-28', version: '2.249.30', title: 'Boostball: a Mac shortcut no longer leaves a key held down', kind: 'fix',
     tags: ['Controls'], items: [
      'Press a shortcut such as Cmd and a letter while you play on a Mac and your car no longer drives off by itself']},
    {date: '2026-12-28', version: '2.249.29', title: 'Stackfall: a Mac shortcut no longer leaves a key held down', kind: 'fix',
     tags: ['Controls'], items: [
      'Press a shortcut such as Cmd and a letter while you play on a Mac and the falling piece no longer slides away by itself']},
    {date: '2026-12-28', version: '2.249.28', title: 'Melon Merge: a Mac shortcut no longer leaves a key held down', kind: 'fix',
     tags: ['Controls'], items: [
      'Press a shortcut such as Cmd and a letter while you play on a Mac and the fruit hanging over the tub no longer slides away by itself']},
    {date: '2026-12-28', version: '2.249.27', title: 'Battle Royale: see every shot, heal and pickup', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Every gun now kicks the figure that fires it: you, bots and other players',
      'Heals are held up where you can see them, and the Pump Shotgun swings out to the side while you load it',
      'Your fighter reaches and looks toward the loot, and puts the old item away before the new one comes up',
      'Pick a teammate up and watch them lift their head and push up as you work on them',
      'Feet stay apart on turns, stops and sidestep jumps, and no longer sink into ramps and stairs']},
    {date: '2026-12-28', version: '2.249.26', title: 'Battle Royale: a clearer match start', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Only one countdown shows while you board the Drifter.',
      'Your last replay no longer sits on top of your hotbar in the next match. It is still in My replays.']},
    {date: '2026-12-28', version: '2.249.25', title: 'Storm timer stays on screen', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'The storm timer under the map no longer runs off the screen if the game\'s font fails to load']},
    {date: '2026-12-28', version: '2.249.24', title: 'Play again starts playing', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Play again drops you straight into the next match instead of opening on the pause screen']},
    {date: '2026-12-28', version: '2.249.23', title: 'Tidier legs on hills', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'On ramps, stairs and hillsides, shoes no longer sink into a downhill slope, and legs stay joined at the belt']},
    {date: '2026-12-28', version: '2.249.22', title: 'Feet stay put', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Turning on the spot, characters now keep their feet where they are, twist at the hips and then step round, and they plant a foot when they stop instead of sliding']},
    {date: '2026-12-28', version: '2.249.21', title: 'Feet land on ramps', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Running up, down or across ramps, stairs and hills, characters now set their feet on the slope instead of running as if the ground were flat']},
    {date: '2026-12-28', version: '2.249.20', title: 'Headshots on runners land', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'A side shot at a running player\'s face now counts, as on someone standing still, unless they are swinging the crowbar']},
    {date: '2026-12-28', version: '2.249.19', title: 'Battle Royale: livelier jumps', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Jumps now move: knees gather at the top and legs reach down for the landing, where they used to hang straight.']},
    {date: '2026-12-28', version: '2.249.18', title: 'Battle Royale: see your hits land', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Someone you shoot now twists round, flings an arm back and buckles at the knees, so you can see the hit from where you stand.']},
    {date: '2026-12-28', version: '2.249.17', title: 'Battle Royale: cleaner sidesteps', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Stepping sideways, your feet now step past each other instead of going through each other.',
      'No more gaps under the belt while running: the tops of the legs stay joined to the hips.']},
    {date: '2026-12-28', version: '2.249.16', title: 'Battle Royale: you can see people build', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Building now has its own movement: the gun goes away and a hand swings up for each wall, floor or ramp.']},
    {date: '2026-12-28', version: '2.249.15', title: 'Games always start with their newest version', kind: 'fix',
     items: [
      'Coming back to a game soon after an update could mix the new page with an old file and stop it from starting. Now your browser checks for the newest files every time you open a game']},
    {date: '2026-12-28', version: '2.249.14', title: 'Replays page explains an empty list', kind: 'fix',
     items: [
      'If your browser blocks saved data, the Replays page now tells you why nothing shows up, instead of staying blank']},
    {date: '2026-12-28', version: '2.249.13', title: 'Melon Merge: chains in Spanish', kind: 'fix',
     tags: ['Spanish', 'Melon Merge'], items: [
      'Melon Merge\'s "Chain ×3" pop-up now shows in Spanish when you play in Spanish.']},
    {date: '2026-12-28', version: '2.249.12', title: 'Spire: the top-of-the-tower message is all in Spanish', kind: 'fix',
     tags: ['Spanish', 'Spire'], items: [
      'Reach the top of an online climb and the line that says the clock now runs twice as fast shows in Spanish when you play in Spanish.']},
    {date: '2026-12-28', version: '2.249.11', title: 'Dark Splash: uses less memory', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'The game only keeps the faces of swimmers who are in the water, not all eight.']},
    {date: '2026-12-28', version: '2.249.10', title: 'Golf Tour: a smaller download before the first hole', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'Your golfer\'s full-size face now waits until you open the Wardrobe, so the first hole needs less.']},
    {date: '2026-12-28', version: '2.249.9', title: 'Putt Putt: missed holes, now in Spanish too', kind: 'fix',
     tags: ['Spanish', 'Putt Putt'], items: [
      'If your friends finish a hole without you, the message about the hole you missed now shows in Spanish when you play in Spanish.']},
    {date: '2026-12-28', version: '2.249.8', title: 'Blitzline: a sharper face in the Locker', kind: 'fix',
     tags: ['Blitzline'], items: [
      'On computers, your player\'s face in the Locker now shows in full detail.']},
    {date: '2026-12-28', version: '2.249.7', title: 'Fastbreak: games start with a much smaller download', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'On computers, a game now needs about half the download it did, and about a third less memory.',
      'Players look the same on the court.']},
    {date: '2026-12-28', version: '2.249.6', title: 'Connecting to a game, now all in Spanish', kind: 'fix',
     tags: ['Spanish', 'Online play'], items: [
      '“Connecting…” in Boostball, Slither Snake, Tower Defense and Showdown now shows in Spanish when the site is in Spanish.',
      'So does Lokop\'s “Finding a room…” when you press Quick match.']},
    {date: '2026-12-28', version: '2.249.5', title: 'Pitchside: matches start with a much smaller download', kind: 'fix',
     tags: ['Pitchside'], items: [
      'On computers, a match now needs about half the download it did, and about a third less memory.',
      'Players look the same on the pitch.']},
    {date: '2026-12-28', version: '2.249.4', title: 'Showdown: cards read out loud', kind: 'fix',
     tags: ['Showdown'], items: [
      'Screen readers now read each Showdown card by its name, in English or Spanish.',
      'The message while it finds you a table is now in Spanish too.']},
    {date: '2026-12-28', version: '2.249.3', title: 'Slipstream: a missing message in Spanish', kind: 'fix',
     tags: ['Slipstream'], items: [
      'If the Grand Prix weekend or the Championship can\'t load, Slipstream now says so in Spanish too.']},
    {date: '2026-12-28', version: '2.249.2', title: 'Dark Splash explains connection trouble in Spanish', kind: 'fix',
     tags: ['Dark Splash', 'Spanish'], items: [
      'When Dark Splash can\'t reach the game server, or a room is full, the message now shows in Spanish too, with what to try next.']},
    {date: '2026-12-28', version: '2.249.1', title: 'Golf Tour: the wait before the first hole says what\'s happening', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'While a hole is being laid out, the screen now says the course is getting ready, instead of showing only the game\'s name.']},
    {date: '2026-12-27', version: '2.249', title: 'Online games hang on through bad signal', kind: 'feature',
     tags: ['Online'], items: [
      'Lose your connection in an online game and you now come back as yourself: same name, same color, same place in the room.',
      'The game tells you when the connection is gone, and when it is back.',
      'Typed the wrong room code? The game now tells you that nobody else is there.',
      'A friend who closes the game leaves the room at once instead of standing there for 15 seconds.',
      'Play together and Join now take you straight into Tower Defense rooms.',
      'Glidepuck, Tank Duel, Sumo Duel, Sandspike and Rimshot wait up to 45 seconds for a player who lost the signal, then go on from the same score.',
      'Reload in the middle of a duel, a match in the shooters or a round of golf and you keep your score.',
      'Your detailed paint in Chromaflage now reaches everybody, and so does a base of hundreds of builds in Battle Royale.',
      'Two friends going for the last seat in a room? The first one gets it, and the other hears that the room is full.',
      'Golf Tour invite links keep you on the Join screen.']},
    {date: '2026-12-27', version: '2.248.12', title: 'Prompted finds schools by their nicknames', kind: 'fix',
     tags: ['Prompted'], items: [
      'Type UMich, UCSD, CMU or WUSTL in Prompted and the right school comes up first.',
      'Small slips still work too: "St Louis" without the dot, "UNC Chapel Hill" and "John Hopkins" all find their school.']},
    {date: '2026-12-27', version: '2.248.11', title: 'Harvest Steps opens on more computers', kind: 'fix',
     tags: ['Harvest Steps'], items: [
      'If a school network blocks the 3D library, the page now loads this site\'s own copy, so the model still shows.',
      'If your browser can\'t show 3D, the energy calculator, parts list and build steps still work, and the page says why the model is missing.']},
    {date: '2026-12-27', version: '2.248.10', title: 'Rampline shows how much you beat your best by', kind: 'fix',
     tags: ['Rampline'], items: [
      'Beat your best time and the finish now shows how much faster you were, not +0.000.',
      'A new medal is named in the results when you earn it with a new best.',
      'Turn the ghost off or on in the pause and it changes right away.']},
    {date: '2026-12-27', version: '2.248.9', title: 'Canvas Wrapped: a fairer look at your year', kind: 'fix',
     tags: ['Canvas Wrapped'], items: [
      'In January the story opens on the year you just finished, not a new year with one assignment in it.',
      'Your greatest hits now favor the big ones: a 99 on a final beats full marks on a one-point exit ticket.',
      'Long first names stay in one piece on the opening slide.']},
    {date: '2026-12-27', version: '2.248.8', title: 'Putt Putt: your best round is always kept', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'Sink the last putt and your new best round counts right away, even if you go straight to the menu or close the game before the card comes up.']},
    {date: '2026-12-27', version: '2.248.7', title: 'Battle Royale: opens sooner and rests while paused', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'The menu opens sooner, with a shorter freeze while the island is built. The island and everything on it look the same.',
      'Pausing a solo match now stops the drawing behind the menu, so your computer or phone gets a rest too.']},
    {date: '2026-12-27', version: '2.248.6', title: 'Slither Snake: your longest snake is always kept', kind: 'fix',
     tags: ['Slither Snake'], items: [
      'Press Leave, switch apps or close the page in the middle of a record run and your new longest snake still counts.']},
    {date: '2026-12-27', version: '2.248.5', title: 'Deepword: “a cat” counts as “cat”', kind: 'fix',
     tags: ['Deepword'], items: [
      'Type “a cat”, “an apple” or “some bread” and it counts, the same as the word by itself.']},
    {date: '2026-12-27', version: '2.248.4', title: 'Trivium: your streak and bests are always kept', kind: 'fix',
     tags: ['Trivium'], items: [
      'Start the daily ten just before midnight and finish after it: your streak carries on.',
      'Close the page right after an answer and it still counts: the daily ten at the tenth, a Survival or Blitz best at the answer that beats it.',
      'The menu no longer shows a streak you have already lost.']},
    {date: '2026-12-27', version: '2.248.3', title: 'Docket\'s pages now say it works with Moodle and Schoology', kind: 'fix',
     tags: ['Docket'], items: [
      'Docket\'s page, its guide and its Productivity write-up used to mention only Canvas. Now they name Moodle and Schoology too.']},
    {date: '2026-12-27', version: '2.248.2', title: 'Dark Splash with friends keeps up on slow computers', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'Moving tiles and turning planks now carry you along, alone and with friends. Before, standing still on one slid you into the water in a second or two.',
      'In a room, a slow computer no longer plays in slow motion: you walk, jump and wade at the same speed as everyone else.',
      'If the player running the room has a slow computer, the monster and the clock no longer slow down for the whole room.']},
    {date: '2026-12-27', version: '2.248.1', title: 'Stackfall: your best score is always kept', kind: 'fix',
     tags: ['Stackfall'], items: [
      'Press Restart, go back to the modes or close the game in the middle of a record run and your new best score still counts.']},
    {date: '2026-12-27', version: '2.248', title: 'Docket now reads Moodle and Schoology', kind: 'feature',
     items: [
      'Drop in your Moodle or Schoology calendar file and Docket turns the due dates into homework it can plan. Moodle quizzes come in as quizzes, with the class filled in.',
      'Choose several calendar files at once and Docket now adds all of them, not just the first.']},
    {date: '2026-12-27', version: '2.247', title: 'Real skin on every face in the realistic 3D games', kind: 'feature',
     items: [
      'Footballers, golfers, soldiers, swimmers and skaters now have real skin, with pores, freckles and stubble, lit by each game\'s own sun and lamps.',
      'Faces are much sharper up close, with calmer eyes and a clean join at the neck.']},
    {date: '2026-12-27', version: '2.246.4', title: 'Geometry Run: your best percent is always kept', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'If you pass your best and then go back to the levels, restart, switch to practice or close the page, the new best percent is saved. Before, only a crash or a finish saved it.']},
    {date: '2026-12-27', version: '2.246.3', title: 'Blitzline shows your game loading', kind: 'fix',
     tags: ['Blitzline', 'Loading'], items: [
      'On a slow connection, the wait after Kick off in Blitzline now says what is loading, with a bar, instead of sitting on the name.']},
    {date: '2026-12-27', version: '2.246.2', title: 'Fastbreak shows your game loading', kind: 'fix',
     tags: ['Fastbreak', 'Loading'], items: [
      'On a slow connection, the wait after Tip off in Fastbreak now says what is loading, with a bar, instead of sitting on the name.']},
    {date: '2026-12-27', version: '2.246.1', title: 'Pitchside shows your match loading', kind: 'fix',
     tags: ['Pitchside', 'Loading'], items: [
      'On a slow connection, the wait after Kick off in Pitchside now says what is loading, with a bar, instead of sitting on the name.']},
    {date: '2026-12-27', version: '2.246', title: 'Boostball: goal replays', kind: 'feature',
     cover: 'Goal replays', tags: ['Boostball'], items: [
      'Every goal in a match against bots is shown again from behind the shot, with slow motion as it goes in.',
      'See who scored and how fast the shot was.',
      'The clock and the kickoff wait for you. Press jump to skip it.']},
    {date: '2026-12-27', version: '2.245.10', title: 'Sandspike: the player picker reads out in Spanish', kind: 'fix',
     tags: ['Sandspike', 'Spanish'], items: [
      'Using a screen reader in Spanish? The player picker in Sandspike\'s room lobby is now announced as "Tu jugador".']},
    {date: '2026-12-27', version: '2.245.9', title: 'Showdown: practice tables call you "Tú" in Spanish', kind: 'fix',
     tags: ['Showdown', 'Spanish'], items: [
      'Play a practice game in Spanish without a saved name and your seat now says "Tú" instead of "You".']},
    {date: '2026-12-27', version: '2.245.8', title: 'Battle Royale explains connection trouble in Spanish', kind: 'fix',
     tags: ['Battle Royale', 'Spanish'], items: [
      'If the game server can\'t be reached, the menu now tells you why, and what to try, in Spanish too.']},
    {date: '2026-12-27', version: '2.245.7', title: 'Backrooms explains connection trouble in Spanish', kind: 'fix',
     tags: ['Backrooms 1v1–4v4', 'Spanish'], items: [
      'With the game in Spanish, the message you get when a school or work network blocks online rooms is now in Spanish.']},
    {date: '2026-12-27', version: '2.245.6', title: 'Slither Snake calls you Tú in Spanish', kind: 'fix',
     tags: ['Slither Snake', 'Spanish'], items: [
      'Play Practice in Spanish without picking a name and your snake is now called Tú in the leaderboard.']},
    {date: '2026-12-27', version: '2.245.5', title: 'Deepword\'s waiting line is in Spanish too', kind: 'fix',
     tags: ['Deepword', 'Spanish'], items: [
      'Playing in Spanish in a room? The line you see while the next prompt loads now matches: "Ya viene la ronda 2…".']},
    {date: '2026-12-27', version: '2.245.4', title: 'The leaderboard\'s game menu is fully in Spanish', kind: 'fix',
     tags: ['Spanish', 'Leaderboard'], items: [
      'With the site in Spanish, the menu\'s group headings and the Daily Puzzles board now show in Spanish too.']},
    {date: '2026-12-27', version: '2.245.3', title: 'Showdown: every name and chip count fits', kind: 'fix',
     tags: ['Showdown'], items: [
      'On smaller windows, opponents\' names and chip counts now fit on their plates.']},
    {date: '2026-12-27', version: '2.245.2', title: 'Slide Squad: your first tap counts', kind: 'fix',
     tags: ['Slide Squad'], items: [
      'Tap a button on the menu while Slide Squad is still loading and it opens as soon as the game is ready. On a slow connection that tap used to be lost.']},
    {date: '2026-12-27', version: '2.245.1', title: 'Stringwatch\'s camera map in Spanish', kind: 'fix',
     tags: ['Stringwatch', 'Español'], items: [
      'The mark for where you sit on the camera map now says TÚ in Spanish, and screen readers say each camera\'s name in Spanish too.']},
    {date: '2026-12-27', version: '2.245', title: 'Slide Squad: race for a cup', kind: 'feature',
     cover: 'Race for a cup', games: ['Slide Squad'], tags: ['Slide Squad', 'Racing'], items: [
      'Three cups to win: Street, Mountain and Squad, with three or six races each.',
      'The same five rivals come back in every race, and every finish is worth points.',
      'Standings after each race show who you have to beat next.',
      'The top three win extra credits, and Pro and Ace pay more.']},
    {date: '2026-12-27', version: '2.244.3', title: 'Game info in Spanish for nine more games', kind: 'fix',
     tags: ['Back Room', 'Phone page', 'Español'], items: [
      'With Spanish on, the info panels for Pitchside, Blitzline, Fastbreak, Bed Battles, Golf Tour, Stringwatch, Putt Putt, Rimshot and Sumo Duel are now in Spanish from top to bottom.',
      'The phone page describes nine more games in Spanish too.']},
    {date: '2026-12-27', version: '2.244.2', title: 'Slide Squad is easier to read at speed', kind: 'fix',
     tags: ['Slide Squad'], items: [
      'All six places fit on a laptop screen, so there is no scrolling to pick one.',
      'The gaps to the cars ahead and behind sit on dark plates, so you can read them over the neon.',
      'The race list changes at the same moment as your place.']},
    {date: '2026-12-27', version: '2.244.1', title: 'Handwriting reads real photos much better', kind: 'fix',
     tags: ['Website'], link: {text: 'Open Handwriting', href: '/handwriting/'}, items: [
      'The reader has now practised on 456 photos of real handwriting, not only on practice rows we made for it.',
      'On photos it had never seen, it makes about 4 in 10 fewer letter mistakes.',
      'It also keeps more of your letters for your handwriting, with fewer wrong ones among them.']},
    {date: '2026-12-27', version: '2.244', title: 'Sculpted heads in the realistic 3D games', kind: 'feature',
     items: [
      'Players, golfers and soldiers have real depth in their faces now: eye sockets, noses, lips and ears that catch the light, instead of a photo on a smooth head.',
      'Skin, eyebrows, stubble and beards are painted fresh, and head and neck are one skin.',
      'In Pitchside, Fastbreak, Blitzline, Golf Tour, Dark Splash, WWII: Frontline and Warzone.']},
    {date: '2026-12-26', version: '2.243', title: 'Slide Squad: throw it sideways and hold it', kind: 'game',
     games: ['Slide Squad:drift'], img: 'm/thumbs/drift.jpg', tags: ['Slide Squad'], items: [
      'Race five rivals on six circuits, and slide through the bends to fill your boost.',
      'Chase points instead: link slides, build your multiplier and bank it before you spin.',
      'Six places, from a neon city after the rain to a frozen lake, with medals in each and a new daily slide.',
      'Battle or just cruise with up to 8 online, or take on bots.',
      'Earn credits by driving, then pick from ten cars and add parts, paint and coloured smoke.',
      'Open it by typing ascoding11.com/slide-squad.']},
    {date: '2026-12-26', version: '2.242.11', title: 'Leaf Sweep: get right down to the leaves', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Grab a handful and you now squat down over the leaves, as you would in a real garden.',
      'Your arm is a real arm\'s length and no longer stretches across the screen.']},
    {date: '2026-12-26', version: '2.242.10', title: 'Keyed Up: see what you type', kind: 'fix',
     tags: ['Keyed Up'], items: [
      'A bar under the passage shows the word you\'re typing, with every wrong letter in red.']},
    {date: '2026-12-26', version: '2.242.9', title: 'Stringwatch: a bang means it\'s clear', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'From Night 3, the Prompter no longer shares a doorway with Vell or Pirouette, so when one of them bangs on the shutter and leaves, nobody else is standing there.']},
    {date: '2026-12-26', version: '2.242.8', title: 'Keyed Up: bigger typing text', kind: 'fix',
     tags: ['Keyed Up'], items: [
      'The passage you type is bigger and fills more of the screen, on computers and phones.']},
    {date: '2026-12-26', version: '2.242.7', title: 'Chromaflage: the seeker bot moves on', kind: 'fix',
     tags: ['Chromaflage'], items: [
      'In practice, the seeker no longer stares at a spot you have already left. It looks for a few seconds, then goes back to searching.']},
    {date: '2026-12-26', version: '2.242.6', title: 'Props vs Hunters: in Hunt practice, props you hit now run right past you far less often.', kind: 'fix',
     tags: ['Props vs Hunters'], items: [
      'On Normal, a prop you hit looks for an escape that keeps clear of you, so you\'ll have to chase it.']},
    {date: '2026-12-26', version: '2.242.5', title: 'Tumble Trials: no more pile-ups on Springboard Skyway', kind: 'fix',
     tags: ['Tumble Trials'], items: [
      'Computer players now spread out along the ledge before the drifting platforms, so far fewer of them shove each other off.']},
    {date: '2026-12-26', version: '2.242.4', title: 'Rumble Karts: computer drivers aim before they fire', kind: 'fix',
     tags: ['Rumble Karts'], items: [
      'Computer drivers no longer waste the Gandiva bow on the wall you\'re hiding behind. They hold it until they have a clear shot.']},
    {date: '2026-12-26', version: '2.242.3', title: 'Sandspike: everyone goes for the ball in doubles', kind: 'fix',
     tags: ['Sandspike'], items: [
      'Your partner now runs for balls it used to watch land, and jumps to spike the sets you give it.',
      'The other pair wakes up too: expect a lot more spikes on Normal and up.']},
    {date: '2026-12-26', version: '2.242.2', title: 'Fastbreak: the computer shoots at the buzzer', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'When a quarter is about to end, computer players now let the ball fly from anywhere instead of dribbling out the clock.',
      'If they\'re ahead in the last quarter, they still hold on to it.']},
    {date: '2026-12-26', version: '2.242.1', title: 'Handwriting now reads whole words from your photos', kind: 'fix',
     tags: ['Website'], link: {text: 'Open Handwriting', href: '/handwriting/'}, items: [
      'Photograph a note you already wrote, and a new reader we trained ourselves looks at whole words instead of one letter at a time.',
      'In our tests on real photos it found close to twice as many words as before.',
      'It runs on your own device, so your photo stays with you.']},
    {date: '2026-12-26', version: '2.242', title: 'Real-looking fans fill the stands', kind: 'feature',
     items: [
      'The crowds in Pitchside, Fastbreak and Blitzline are photo-real people now, not little dolls: they sit, clap and jump up with both arms in the air when you score.',
      'Blitzline\'s sidelines have real-looking staff too.']},
    {date: '2026-12-26', version: '2.241', title: 'Faces that blink, look around and breathe hard', kind: 'feature',
     items: [
      'Players, golfers and soldiers in the realistic 3D games are no longer frozen: they blink, their eyes move, and they breathe hard on a run.',
      'New skin, eyes and hair up close, and no more line around the neck.',
      'In Pitchside, Fastbreak, Blitzline, Golf Tour, Dark Splash, WWII: Frontline and Warzone.']},
    {date: '2026-12-26', version: '2.240.6', title: 'Leaf Sweep: a proper arm', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Your arm now bends at the elbow and the wrist when you grab leaves, instead of sticking out like a pipe.',
      'Every Locker outfit bends with it.']},
    {date: '2026-12-26', version: '2.240.5', title: 'Lokop: computer players that hit back', kind: 'fix',
     tags: ['Lokop'], items: [
      'Normal and Hard bots now make you pay for a missed strike, guard more often and choose when to run and when to fight.',
      'Hard bots also throw in fake strikes and learn the moves you use most. Mix it up!',
      'A cornered bot with no sword now rushes in to punch instead of standing still, and bots fall into pits less often.',
      'Easy and Expert play just as they did.']},
    {date: '2026-12-26', version: '2.240.4', title: 'Smash Dudes: computer players that pick their moments', kind: 'fix',
     tags: ['Smash Dudes'], items: [
      'Normal and Hard computers now punish a missed grab or a big swing, follow up their hits and go for the knockout when you\'re nearly out.',
      'They shield or dodge shots, geysers and charged Smashes, and Hard ones jump out after you at the edge.',
      'Normal and Hard are tougher than before. Easy is still easy, and computers no longer all gang up on one person.']},
    {date: '2026-12-26', version: '2.240.3', title: 'Backrooms practice: the Entity has to find you now', kind: 'fix',
     tags: ['Backrooms 1v1–4v4'], items: [
      'In practice, the Entity goes by what it sees and hears. Break its line of sight and it has to search for you.',
      'Shots, building and running give you away. Walking while you aim is quiet.',
      'On Normal and Hard it backs off when it\'s losing and steps round a corner to reload.']},
    {date: '2026-12-26', version: '2.240.2', title: 'Home page: Play games goes straight to the games', kind: 'fix',
     tags: ['Home page'], items: [
      'The Play games button at the top of the home page now opens every game right there, with the game search and the game types on screen.']},
    {date: '2026-12-26', version: '2.240.1', title: 'Battle Royale: bots think before they shoot', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'In Solo and Zone Wars, bots now go by what they see and hear, so you can creep up behind one while aiming.',
      'Break away from a fight and a bot will come looking where it last saw you.',
      'A badly hurt bot puts up a wall or takes cover to heal.',
      'They aim and react exactly as before.']},
    {date: '2026-12-26', version: '2.240', title: 'Dark Splash: lifelike swimmers', kind: 'feature',
     cover: 'Real-looking swimmers', tags: ['Dark Splash'], items: [
      'Swimmers now have lifelike faces, hands and bare feet under their caps and goggles.',
      'Each team colour has its own face, and the lamps catch every teammate like before.',
      'Your Locker outfits, hats, lights and charms all come along.']},
    {date: '2026-12-26', version: '2.239', title: 'Golf Tour: a real-looking golfer', kind: 'feature',
     cover: 'A lifelike golfer', tags: ['Golf Tour'], items: [
      'Your golfer is now a lifelike person, with a real face, hands and clothes.',
      'Both hands wrap the grip through the whole swing, glove on the lead hand.',
      'Wardrobe tops, hats, course colours and every Locker outfit still fit him.',
      'Same swing, same shots: only the look has changed.']},
    {date: '2026-12-26', version: '2.238.1', title: 'Handwriting Typewriter: see exactly which letter it\'s asking about', kind: 'fix',
     items: [
      'When you check your letters, a yellow box marks the one in question, in the close-up and on your photo.']},
    {date: '2026-12-26', version: '2.238', title: 'Keyed Up: race your friends by typing', kind: 'game',
     games: ['Keyed Up'], img: 'm/thumbs/keyed-up.jpg', items: [
      'Everyone types the same passage, and every letter drives your little keycap car across the desk.',
      'Race up to 7 friends with an invite link, jump into a Quick race, or practice against computer racers.',
      'Take the one-minute typing test to find your speed, your slowest keys and your handicap.',
      'Turn on Handicap race and slower typists get a head start, so anyone can win.']},
    {date: '2026-12-25', version: '2.237.1', title: 'Handwriting Typewriter: far better at reading photos of your writing', kind: 'fix',
     items: [
      'A new letter reader finds and names your letters, even with shadows, ruled lines, a dim room or the desk in the picture.',
      'Photograph a page of notes written in separate letters and it types out what it says, ready for you to correct.',
      'Letters it isn\'t sure about show in red and stay out of your set until you fix them.',
      'It all happens on your device, so your photo is never sent anywhere.']},
    {date: '2026-12-25', version: '2.237', title: 'Blitzline: lifelike players', kind: 'feature',
     cover: 'Lifelike players', tags: ['Blitzline'], items: [
      'All twenty-two on the field are now real-looking athletes, with faces behind the masks and proper hands.',
      'Linemen are built broad and heavy, receivers long and lean.',
      'Jerseys fold like real cloth, over shoulder pads and tight game trousers.',
      'Your Locker uniforms, helmets, cleats and touchdown celebrations all carry over.']},
    {date: '2026-12-25', version: '2.236', title: 'Fastbreak: players who look like people', kind: 'feature',
     cover: 'Lifelike players', tags: ['Fastbreak'], items: [
      'All the players on both teams and benches now have true-to-life faces, hair, hands and bodies.',
      'Sleeveless jerseys, shorts, socks and high-tops in every team\'s colours, with headbands, arm sleeves and wristbands.',
      'Guards are slim and centers are broad, and the tallest still tower over everyone.',
      'Locker jerseys, shoes and celebrations all carry over to the new players.']},
    {date: '2026-12-25', version: '2.235', title: 'Pitchside: real-looking players', kind: 'feature',
     cover: 'Real-looking players', tags: ['Pitchside'], items: [
      'Every player, keeper and referee now has a lifelike face, hair, hands and build.',
      'Fifteen different faces, so your eleven no longer look like brothers.',
      'Shirts and shorts crease like cloth, and every club kit, name and number is still there.',
      'Every Locker kit, pair of boots and goal celebration works on the new players.']},
    {date: '2026-12-25', version: '2.234.2', title: 'Leaf Sweep: bend down and grab the leaves', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'You now bend down for the leaves: your hand comes down with its fingers spread, rakes up a clump, lifts it and pushes it into the sack.',
      'Keep clicking and you stay down, raking up a bigger handful before it goes in.',
      'The gloves have proper separate fingers.']},
    {date: '2026-12-25', version: '2.234.1', title: 'Sky Duel pilots know the mountains', kind: 'fix',
     tags: ['Sky Duel'], items: [
      'Hurt bots break off for a repair ring, and bots that run out of missiles or flares go and fetch more. Beat them to it!',
      'Hide behind a mountain or a cloud: bots can\'t shoot or lock on through a hill, and they aim worse through cloud.',
      'They climb over the peaks sooner and stop circling forever, so more dogfights end in the air.']},
    {date: '2026-12-25', version: '2.234', title: 'Check your ping, and see it while you play', kind: 'feature',
     tags: ['Ping'], items: [
      'Press Check ping at the top of the Back Room to see how fast you reach our game server, and what the number means.',
      'Switch on Show ping in games and it stays in a corner of the real-time online games while you play.']},
    {date: '2026-12-25', version: '2.233.118', title: 'Home page: the wind tunnel shapes go all the way to the top', kind: 'fix',
     items: [
      'On a computer you can now drag the satellite, the car and the chart past the name, right up to the top of the wind tunnel. They slide behind the words. Only the row of buttons still stops them.']},
    {date: '2026-12-25', version: '2.233.117', title: 'Deepword: every big question is checked', kind: 'fix',
     tags: ['Deepword'], items: [
      'The last 332 of the 2,032 biggest questions are done: we typed 21,000 normal guesses, then added the fair ones they refused.',
      'About 1,000 answers are new, like QR code for something invented in the last 100 years, dough balls at a pizza place and Gone Girl for a movie that was a book first.',
      'Another 1,180 spellings and other names count too.']},
    {date: '2026-12-25', version: '2.233.116', title: 'Asteroid Run, Spire and Flip Rider: only looks you can get now', kind: 'fix',
     tags: ['Asteroid Run', 'Spire', 'Flip Rider'], items: [
      'The runners, trails, hats and vehicles on show are the ones you own or can win by playing today.',
      'Everything you own is still yours to wear or ride.']},
    {date: '2026-12-25', version: '2.233.115', title: 'Golf Tour: a cleaner upgrade shop', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'The upgrade shop shows only what you can get right now, with the XP you earn by playing.']},
    {date: '2026-12-25', version: '2.233.114', title: 'Marketplace: see it before you buy it', kind: 'fix',
     tags: ['Marketplace'], items: [
      'Every new Marketplace listing now needs at least one photo.',
      'Changing a listing no longer drops its photos if you open the photo picker and close it again.']},
    {date: '2026-12-25', version: '2.233.113', title: 'Sharper storm chasers in Blockstorm', kind: 'fix',
     tags: ['Blockstorm'], items: [
      'Bots go for the flag in capture the flag and run it home, so keep someone back to guard yours.',
      'They turn on whoever is shooting them, look where they last saw you, and duck behind cover when they\'re hurt.',
      'They race you to a ready storm core, and shove when you\'re standing near an edge.']},
    {date: '2026-12-25', version: '2.233.112', title: 'Marketplace: sellers see that payouts need a US bank', kind: 'fix',
     tags: ['Marketplace'], items: [
      'Setting up payouts now says up front that sellers have to be in the United States.']},
    {date: '2026-12-25', version: '2.233.111', title: 'The Marketplace is in Spanish too', kind: 'fix',
     tags: ['Marketplace'], items: [
      'Listings, offers, paying, My deals and every message now follow your language. So does Stripe\'s payment page.',
      'What people type themselves stays as they wrote it.']},
    {date: '2026-12-25', version: '2.233.110', title: 'Marketplace: details you paid for stay on screen', kind: 'fix',
     tags: ['Marketplace'], items: [
      'On a slow connection, the seller\'s details could vanish for a few seconds after you opened something you had paid for. They stay put now.']},
    {date: '2026-12-25', version: '2.233.109', title: 'Boostball: rivals can demolish you too', kind: 'fix',
     tags: ['Boostball'], items: [
      'Against bots, a rival that hits you at top speed now takes your car out for three seconds, just like you can do to them.',
      'Meet head-on with both cars at top speed and both of you are out.']},
    {date: '2026-12-25', version: '2.233.108', title: 'The Terms and Contact pages are in Spanish too', kind: 'fix',
     tags: ['Site'], items: [
      'Pick EN or ES at the top of either page. They start in the language you already use on the site.']},
    {date: '2026-12-25', version: '2.233.107', title: 'Every gold disc in Geometry Run is in reach', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'The second gold disc in Kite Weather used to lead straight into a wall. The disc and the wall are both a block lower now, so you can grab it and still finish the level.']},
    {date: '2026-12-25', version: '2.233.106', title: 'Deepword: 1,100 more everyday answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      'Another 340 of the biggest questions got the same check: we typed 21,700 normal guesses, then added the fair ones they refused.',
      'New ones include Oppenheimer for a movie based on a true story, In da Club for a hit from the 2000s and Dirty Harry for a 1970s movie.',
      'Last names are enough for athletes with short ones, like Rose, Shaw and Wade.']},
    {date: '2026-12-25', version: '2.233.105', title: 'Handwriting: tables line up', kind: 'fix',
     tags: ['Website'], link: {text: 'Open Handwriting', href: '/handwriting/'}, items: [
      'Paste a table and its columns line up in your handwriting.',
      'Square and arrow bullets from Word show up instead of leaving a gap.',
      'Drop a .txt file on the page and its words are written out for you.']},
    {date: '2026-12-25', version: '2.233.104', title: 'Geometry Run: walls are walls', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'Hopping into the side of a tall block now ends the run. Before, you could hit it high up and pop out on top.',
      'Clockwork Curtain\'s finale has a clear way in, so you can fly straight into it from the floor.']},
    {date: '2026-12-25', version: '2.233.103', title: 'Long essays print in full', kind: 'fix',
     link: {text: 'Open Prompted', href: '/prompted/'}, items: [
      'Printing a draft from Prompted in Firefox or an older Safari now prints every line and all your notes, instead of stopping after the first few.']},
    {date: '2026-12-25', version: '2.233.102', title: 'Daily streaks: long ones hold too', kind: 'fix',
     tags: ['Daily puzzles'], items: [
      'A daily puzzle streak of more than 58 days no longer shrinks to 60 when you finish yesterday\'s puzzle in one tab after winning today\'s in another.']},
    {date: '2026-12-25', version: '2.233.101', title: 'Web Apps loads faster on sharp screens', kind: 'fix',
     tags: ['Web Apps'], items: [
      'On a MacBook or other Retina screen, the Web Apps page is now about a third smaller to download, and looks the same.']},
    {date: '2026-12-25', version: '2.233.100', title: 'Explore\'s list opens faster on sharp screens', kind: 'fix',
     tags: ['Explore'], items: [
      'On a MacBook or other Retina screen, the pictures on the Explore page are now about a quarter of the download, and look the same.']},
    {date: '2026-12-25', version: '2.233.99', title: 'Chromaflage: the practice seeker stops walking past you', kind: 'fix',
     tags: ['Chromaflage', 'Practice'], items: [
      'In practice, the seeker bot now comes to check when it catches one clear look at a hider with little or no paint. Before, it could glance at you and wander off.',
      'Good paint still hides you just as well.']},
    {date: '2026-12-25', version: '2.233.98', title: '3D games get their sharp picture back', kind: 'fix',
     tags: ['3D games'], items: [
      'A 3D game that turned blurry after one slow moment now sharpens again while you play. Before, it stayed blurry, on later visits too.',
      'Golf Tour runs smoother on slow computers: it now draws a lighter picture when it has to, like the other 3D games.']},
    {date: '2026-12-25', version: '2.233.97', title: 'Battle Royale: weapon swaps you can see', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Swapping guns now puts the old one away over your shoulder and pulls the new one out. Pistols go to your hip. It takes no longer than before.']},
    {date: '2026-12-25', version: '2.233.96', title: 'Study tools print properly', kind: 'fix',
     items: [
      'Print an essay from Prompted, your Docket list, handwriting pages or Harvest Steps and get dark text on white paper, even in the dark theme.',
      'Menus and buttons stay off the paper, and long essays and code print in full instead of being cut off.']},
    {date: '2026-12-25', version: '2.233.95', title: 'Battle Royale: practice bots play fair on fast screens', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'On screens that refresh 120 times a second, like newer phones, hurt practice bots threw up walls twice as readily. Now they build at the same pace on every screen.']},
    {date: '2026-12-25', version: '2.233.94', title: 'Seven games now mend a damaged save', kind: 'fix',
     tags: ['Fixes'], items: [
      'Blitzline, Fastbreak, Pitchside, Blockstorm, Flood Crew, Long Hunt and Leaf Sweep now open even if part of your save is damaged.',
      'Only the damaged part starts again. Your other records, coins and gear stay.']},
    {date: '2026-12-25', version: '2.233.93', title: 'Battle Royale: reloads you can see', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Reload and your left hand takes the magazine out, grabs a new one from your belt and clicks it in.',
      'The Pump Shotgun loads one shell at a time, by hand.']},
    {date: '2026-12-25', version: '2.233.92', title: 'Geometry Run: holes catch you now', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'Narrow holes used to let you roll right over them. Now you have to jump, starting with the eight in First Fold.',
      'Every level can still be finished, and your best percents stay.']},
    {date: '2026-12-25', version: '2.233.91', title: 'Battle Royale: crawling, picking up and healing look right', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Knocked down in Duos or Trios, you now drop to your knees and crawl on your hands and knees.',
      'Picking up a team-mate, you kneel down beside them.',
      'Shield drinks go to your mouth, and with a Bandage or Medkit you patch yourself up.']},
    {date: '2026-12-25', version: '2.233.90', title: 'Battle Royale: online bots find the stairs too', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Bots in online Duos and Trios now use stairs, doors and balconies, the way practice bots already do.',
      'Your bot team-mate no longer gets stuck upstairs, and rival bots turn up better armed.']},
    {date: '2026-12-25', version: '2.233.89', title: 'Daedalus: whiteboard lists are readable in Light mode', kind: 'fix',
     items: [
      'The bullet points on the dark whiteboard were dark text on a dark board. They are light now, like the rest of the writing on it.']},
    {date: '2026-12-25', version: '2.233.88', title: 'Daily puzzles: midnight no longer takes your puzzle', kind: 'fix',
     tags: ['Daily Puzzles'], items: [
      'Still solving at midnight? Your puzzle stays until you finish it, and it counts for the day you started.',
      'Win it after midnight and your streak goes up by one instead of dropping back to 1.',
      'A puzzle left open in another tab can no longer end your streak or replace the new day\'s puzzle.']},
    {date: '2026-12-25', version: '2.233.87', title: 'Deepword: 1,300 more everyday answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      'Another 340 of the biggest questions got the same check: we typed 25,000 normal guesses, then added the fair ones they refused.',
      'New ones include David Beckham for the sports Hall of Fame, Goodfellas for a movie set in New York and Twilight for a book series.',
      'A few wrong answers are out, like ketchup as something you sprinkle on food.']},
    {date: '2026-12-25', version: '2.233.86', title: 'Productivity and Web Apps: every project is now listed at the top', kind: 'fix',
     items: [
      'Click Docket, Prompted, Canvas Wrapped or any other name and the page jumps straight to it, so you no longer have to scroll to find out what is there.']},
    {date: '2026-12-25', version: '2.233.85', title: 'Tap Play early and it still counts', kind: 'fix',
     tags: ['Phones'], items: [
      'On a slow connection, tap a menu button the moment you see it: 2048, Slither Snake, Rimshot, Smash Dudes, Lokop, Sumo Duel and Sandspike now remember the tap and start by themselves.',
      'Geometry Run, Glidepuck, Tank Duel, Melon Merge, Hunch, Stackfall and the phone page do the same.',
      'A small note tells you the game is still loading, so you know your tap was heard.']},
    {date: '2026-12-25', version: '2.233.84', title: 'Mistyped addresses: the Page not found screen now suggests the right page', kind: 'fix',
     items: [
      'Type /dockett by mistake and it offers you Docket. It works for the study tools, the Explore places and the public games.']},
    {date: '2026-12-25', version: '2.233.83', title: 'Prompted: bring your essays to a new computer', kind: 'fix',
     tags: ['Prompted'], link: {text: 'Open Prompted', href: '/prompted/'}, items: [
      'The start screen now has a Restore from backup button, so you can load your saved schools and drafts before adding anything.',
      'Pick the wrong file and it tells you which one to look for.']},
    {date: '2026-12-25', version: '2.233.82', title: 'Blockstorm loadouts speak Spanish', kind: 'fix',
     tags: ['Blockstorm', 'Español'], items: [
      'Playing in Spanish? Your four starting loadouts in Blockstorm now have Spanish names. Any name you typed yourself stays exactly as you wrote it.']},
    {date: '2026-12-25', version: '2.233.81', title: 'The Light and Dark menu speaks Spanish', kind: 'fix',
     tags: ['Español'], items: [
      'With the site in Spanish, the Auto, Light and Dark menu is now fully in Spanish in Boxed, in Hype Cycle Exchange and here in the Back Room.']},
    {date: '2026-12-25', version: '2.233.80', title: 'Sudoku\'s number keys fit sideways', kind: 'fix',
     tags: ['Sudoku'], items: [
      'Play Sudoku with your phone sideways and every row of number keys stays on the screen, even with the browser\'s address bar showing.']},
    {date: '2026-12-25', version: '2.233.79', title: 'Pause a Deepword practice dive', kind: 'fix',
     tags: ['Deepword'], items: [
      'Practice dives have a Pause button now. Your air holds until you carry on.',
      'Switch to another app mid-question and practice pauses by itself. The Daily Dive still runs on.']},
    {date: '2026-12-25', version: '2.233.78', title: 'Pause a Trivium game', kind: 'fix',
     tags: ['Trivium'], items: [
      'Playing alone against the clock? A Pause button stops it and covers the question until you carry on.',
      'Switch to another app mid-question and the game pauses by itself, Blitz included.']},
    {date: '2026-12-25', version: '2.233.77', title: 'Curb Club: pausing stops the trick duel clock', kind: 'fix',
     tags: ['Curb Club'], items: [
      'Pause a trick duel against bots and the time to set or copy a trick waits for you. It used to keep running, and could cost you a letter.']},
    {date: '2026-12-25', version: '2.233.76', title: 'Showdown: one hand is one hand', kind: 'fix',
     tags: ['Showdown'], items: [
      'After your first practice hand, the menu now says "1 hand played" instead of "1 hands played".']},
    {date: '2026-12-25', version: '2.233.75', title: 'Puffer Party: How to play stops the fuse', kind: 'fix',
     tags: ['Puffer Party'], items: [
      'Playing the bots on your own? Open How to play in the middle of a turn and the fuse waits. Close it and you have just as much time left as before.']},
    {date: '2026-12-25', version: '2.233.74', title: 'Lokop: How to play no longer freezes the duel', kind: 'fix',
     tags: ['Lokop'], items: [
      'Open How to play in the middle of a duel, close it with Escape or P, and the fight carries on. If you had paused first, you go back to the pause screen.']},
    {date: '2026-12-25', version: '2.233.73', title: 'Rampline: undo brings back the old look', kind: 'fix',
     tags: ['Rampline'], items: [
      'Track builder: try Summer, Snow or Desert, then tap Undo once to get the old look back, with every piece still in place']},
    {date: '2026-12-25', version: '2.233.72', title: 'Putt Putt: no more stuck turns', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'Pass and play: look at the scorecard right after your ball drops, and the next player can still putt when it\'s their turn']},
    {date: '2026-12-25', version: '2.233.71', title: 'Golf Tour speaks Spanish', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'Set the site to Spanish and Golf Tour follows: menus, how to play, your caddie, scorecards and results.']},
    {date: '2026-12-25', version: '2.233.70', title: 'Deepword: 830 more everyday answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      'Another 340 of the biggest questions got the same check: we typed 20,000 normal guesses, then added the fair ones they refused.',
      'New ones include Die Hard for a movie set in California, Shaun of the Dead for one set in Britain and Sausage rolls for a picnic.',
      'Hogwarts, Central Perk and other made-up places no longer count as a real place where a movie or show is set.']},
    {date: '2026-12-25', version: '2.233.69', title: 'Hype Cycle Exchange speaks Spanish', kind: 'fix',
     tags: ['Hype Cycle Exchange'], items: [
      'Play Hype Cycle Exchange in Spanish: menus, the Daily Challenge and class games.']},
    {date: '2026-12-25', version: '2.233.68', title: 'Boxed speaks Spanish', kind: 'fix',
     tags: ['Boxed'], items: [
      'Set the site to Spanish and Boxed follows: menus, live games and share cards. The math problems stay in English.']},
    {date: '2026-12-25', version: '2.233.67', title: 'Dark Splash speaks Spanish', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'Set the site to Spanish and Dark Splash follows: menus, stalls, hints, room names and the painted signs in the pools.']},
    {date: '2026-12-25', version: '2.233.66', title: 'Bed Battles: no more frozen match after a pause', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Pressing the stall key on the pause screen used to freeze your match for good. Now it waits until you\'re back in the game.']},
    {date: '2026-12-25', version: '2.233.65', title: 'Bed Battles now speaks Spanish', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Pick Español and the whole game follows: menu, how to play, the stall, hints, knockout messages and results.',
      'Switch language in the middle of a match and nothing is lost.']},
    {date: '2026-12-25', version: '2.233.64', title: 'Scribble Live now speaks Spanish', kind: 'fix',
     tags: ['Scribble Live'], items: [
      'Menus, the lobby, topics, hints and results are all in Spanish when you pick Español. The words you draw and guess stay in English, so friends in both languages can share a room.']},
    {date: '2026-12-25', version: '2.233.63', title: 'Putt Putt in Spanish', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'The whole game reads in Spanish now: menus, how to play, tips, shot power, scorecards, the daily hole and online rooms.']},
    {date: '2026-12-25', version: '2.233.62', title: 'Battle Royale: practice bots find the stairs', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Practice bots now use stairs, doors and balconies to reach loot and get out, instead of getting stuck against a wall.',
      'They pick up more guns that way, so practice matches put up a better fight.']},
    {date: '2026-12-25', version: '2.233.61', title: 'Deepword: 690 more everyday answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      'Another 340 of the biggest questions got the same check: we typed 20,000 normal guesses, then added the fair ones they refused.',
      'New ones include The Greatest Showman for a family movie, Luke Littler for a young star and Sausage and mash for a school lunch.',
      'More British words count too, like a car\'s bonnet, a glove box, suncream and a programme at a game.']},
    {date: '2026-12-25', version: '2.233.60', title: 'Map rotation in Spanish', kind: 'fix',
     tags: ['Props vs Hunters'], items: [
      'In Spanish, the "Rotate" map choice in Props vs Hunters\' match settings now says "Rotar", like the maps next to it.']},
    {date: '2026-12-25', version: '2.233.59', title: 'Key hints in Spanish', kind: 'fix',
     tags: ['Props vs Hunters', 'Sandspike', 'Gridpop', 'Melon Merge'], items: [
      'In Spanish, key hints that list more than one key now read all the way through: "CLIC IZQ. · E" in Props vs Hunters, "Espacio · E" in Sandspike, and the same in Gridpop, Melon Merge and Rimshot.']},
    {date: '2026-12-25', version: '2.233.58', title: 'Hotspot: screen readers name the globe in Spanish', kind: 'fix',
     tags: ['Hotspot'], items: [
      'With the site in Spanish, a screen reader now calls the globe "Globo terráqueo" instead of "Globe".']},
    {date: '2026-12-25', version: '2.233.57', title: 'Dark Splash: quicker to open.', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'The menu works sooner, and the pool halls are built behind it.',
      'Playing alone on a slow computer no longer runs in slow motion.',
      'Pausing on your own now stops the drawing and the hum of the halls.']},
    {date: '2026-12-25', version: '2.233.56', title: 'Leaderboards: the title inside each game is in Spanish', kind: 'fix',
     items: [
      'With the site in Spanish, the leaderboard you open inside a game now has its title in Spanish too.']},
    {date: '2026-12-25', version: '2.233.55', title: 'Chromaflage: the map menu is fully in Spanish', kind: 'fix',
     tags: ['Chromaflage'], items: [
      'With the game in Spanish, the first choice in the map menu now reads "Rotación diaria" instead of "Daily rotation".']},
    {date: '2026-12-25', version: '2.233.54', title: 'Ranked games: your new rating is described in Spanish', kind: 'fix',
     tags: ['Battle Royale', 'Props vs Hunters'], items: [
      'With the site in Spanish, the note on your rating after a ranked match now reads "Puntaje con ranking" instead of "Ranked rating".']},
    {date: '2026-12-25', version: '2.233.53', title: 'Tower Defense: the tower buttons are described in Spanish', kind: 'fix',
     tags: ['Tower Defense'], items: [
      'With the site in Spanish, screen readers now read each tower\'s name and price in Spanish, and resting the mouse on a tower explains it in Spanish too.']},
    {date: '2026-12-25', version: '2.233.52', title: 'Geometry Run: the level code box is named in Spanish', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'With the game in Spanish, a screen reader now names the level code box in Spanish, and says when it is waiting for you to paste a code.']},
    {date: '2026-12-25', version: '2.233.51', title: 'Sudoku: the board is named in Spanish', kind: 'fix',
     tags: ['Sudoku'], items: [
      'With the game in Spanish, a screen reader now names the board and the puzzle details in Spanish too.']},
    {date: '2026-12-25', version: '2.233.50', title: 'Poopdle: empty rungs read out in Spanish', kind: 'fix',
     tags: ['Poopdle'], items: [
      'With the game in Spanish, a screen reader now says an empty step of the ladder in Spanish too.']},
    {date: '2026-12-25', version: '2.233.49', title: 'Turbo Trail: your best full run, in Spanish too', kind: 'fix',
     tags: ['Turbo Trail'], items: [
      'With the game in Spanish, the best time under Full run on the start screen now reads in Spanish.']},
    {date: '2026-12-25', version: '2.233.48', title: 'Geometry Run: Spanish label for screen readers', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'In Spanish, screen readers now name the Geometry Run stage in Spanish.']},
    {date: '2026-12-25', version: '2.233.47', title: 'Boostball in Spanish: goals, saves and quick chat', kind: 'fix',
     tags: ['Boostball'], items: [
      'In Spanish, the goal card, the match feed and quick chat now speak to you in Spanish, even if you have not picked a name.',
      'The controls list and the car colour labels are in Spanish too.']},
    {date: '2026-12-25', version: '2.233.46', title: 'Escapade: faster to load and lighter to run', kind: 'fix',
     tags: ['Escapade'], items: [
      'Opens sooner, with less of a wait while the first level gets ready.',
      'Shadows and sky are drawn with much less work, and look the same.',
      'Pausing a solo game now rests your computer.']},
    {date: '2026-12-25', version: '2.233.45', title: 'Fastbreak: a much faster start', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'The menu is up in well under a second on a computer, instead of more than one, and the arena is built behind it.',
      'Once the arena is up, Tip off starts at once if you keep the two teams from the menu, and so does Play again.',
      'The bench gets ready at the start, so a substitution no longer makes the picture hitch.',
      'Each picture takes less work to draw, the game needs less memory, and a paused game rests.']},
    {date: '2026-12-25', version: '2.233.44', title: 'Asteroid Run: your best run today now reads in Spanish', kind: 'fix',
     tags: ['Asteroid Run'], items: [
      'In Spanish, the Daily run button now shows how far you got today in Spanish too.']},
    {date: '2026-12-25', version: '2.233.43', title: 'Sloped: quicker to start and quiet on pause', kind: 'fix',
     tags: ['Sloped'], items: [
      'The menu shows up much sooner and answers while the city is still being built.',
      'While paused, the game stops drawing and turns its sound off, so your computer can rest.']},
    {date: '2026-12-25', version: '2.233.42', title: 'Updraft: the last English signs now speak Spanish', kind: 'fix',
     tags: ['Updraft'], items: [
      'In Spanish, the sign at 3,000 m and the name shown for a climber without one are now in Spanish too.']},
    {date: '2026-12-25', version: '2.233.41', title: 'Battle Royale: winners celebrate', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Win a match and the camera swings round to your face while you leap, dance and get showered in confetti.',
      'Lost the last fight? You get to watch the winner\'s dance too.',
      'When you\'re knocked out, the view turns to whoever got you and tells you their weapon and how far away they were. In Classic, Duos and Trios the end screen also says how much health they had left.']},
    {date: '2026-12-25', version: '2.233.40', title: 'Backrooms Escape plays the difficulty you pick', kind: 'fix',
     tags: ['Backrooms Escape'], items: [
      'Pick Easy or Nightmare on the menu and your first run is on it.',
      'Before, the first run kept the difficulty from before, and a time could land under the wrong one.']},
    {date: '2026-12-25', version: '2.233.39', title: 'Sloped: the best-run flag speaks Spanish', kind: 'fix',
     tags: ['Sloped'], items: [
      'Playing in Spanish? The flag that marks your best run on the track now reads RÉCORD instead of BEST.']},
    {date: '2026-12-25', version: '2.233.38', title: 'Every sign in Spanish', kind: 'fix',
     tags: ['Flood Crew'], items: [
      'Play Flood Crew in Spanish and the signs on every job are in Spanish too, from the stop tap to the names over the shops.',
      'When a pipe bursts, the message now names it in Spanish.']},
    {date: '2026-12-25', version: '2.233.37', title: 'The Halloway speaks Spanish', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'The posters, signs, notes and labels in the booth are now in Spanish when you play in Spanish',
      'Marsh’s first-night note on the desk can be read in Spanish too']},
    {date: '2026-12-25', version: '2.233.36', title: 'Deepword: 840 more everyday answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      'We typed 20,000 normal guesses into 340 of the biggest questions, then added the fair ones they refused.',
      'New ones include The Shawshank Redemption for a 1990s movie, Baked beans in the microwave and Blackpool for a vacation.',
      'More British words count too, like wellies, a boot on a car and washing up liquid.']},
    {date: '2026-12-25', version: '2.233.35', title: 'Battle Royale: ramp rushes cost half the scrap', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Run up your own ramps and each level now costs one ramp. Before, the game slipped in a second one you didn\'t need.',
      'Ramps on hills start at your feet far more often, instead of hanging out of reach.']},
    {date: '2026-12-25', version: '2.233.34', title: 'Long Hunt counts one star properly', kind: 'fix',
     tags: ['Long Hunt'], items: [
      'A locked place that needs one more star now says “1 more star”, not “1 more stars”.']},
    {date: '2026-12-25', version: '2.233.33', title: 'Avis miles in Spanish', kind: 'fix',
     items: [
      'Playing in Spanish? The Avis miles window is now all in Spanish too, from the form to the note that says whether your claim was approved.']},
    {date: '2026-12-25', version: '2.233.32', title: 'Aisles in Spanish', kind: 'fix',
     items: [
      'Playing in Spanish? The Aisles window, invites and Aisle leaderboards are now all in Spanish too, down to the names of the colors and emblems.']},
    {date: '2026-12-25', version: '2.233.31', title: 'Battle Royale: build on roofs, upstairs and through trees', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Walls now go up on rooftops, upstairs and inside rooms. Before, the game refused nearly every wall you tried up there.',
      'Put a second storey on your build and the door you cut below stays open.',
      'Trees, posts, crates and roof edges no longer stop a wall or a ramp in the middle of a fight.']},
    {date: '2026-12-25', version: '2.233.30', title: 'Prompted spots top 50 schools you type in', kind: 'fix',
     tags: ['Prompted'], link: {text: 'Open Prompted', href: '/prompted/'}, items: [
      'Type a top 50 school under Add any other school and Prompted offers its ready-made prompts and deadlines, so you don\'t have to paste them.',
      'On a keyboard, saving or adding a school keeps your place in the list.']},
    {date: '2026-12-25', version: '2.233.29', title: 'Canvas Wrapped tells you when a paste is wrong', kind: 'fix',
     link: {text: 'Open Canvas Wrapped', href: '/canvas-wrapped/'}, items: [
      'Drop or type the wrong text into the Canvas Wrapped box and it now says what\'s missing instead of doing nothing.',
      'Close your story and the keyboard goes back to the button you started from.']},
    {date: '2026-12-25', version: '2.233.28', title: 'Prompted reads a college\'s essay page better', kind: 'fix',
     tags: ['Prompted'], items: [
      'Paste a whole page into Prompted: it finds word limits written in words, limits set for a whole group, and lists of short questions',
      'Menus and page text go to the end of the list, unchecked, so only the real prompts get added']},
    {date: '2026-12-25', version: '2.233.27', title: 'The Docket spots mixed-up times', kind: 'fix',
     tags: ['Docket'], items: [
      'Mix up the start and end of an activity and the Docket tells you it runs into the next day, instead of quietly blocking your whole evening.',
      'Study hours that go past midnight say “the next day” right under the end time.',
      'Add homework with a due date that has gone by and it says so.']},
    {date: '2026-12-25', version: '2.233.26', title: 'Spire: calmer with reduced motion', kind: 'fix',
     tags: ['Spire'], items: [
      'If your device is set to reduce motion, the speed lines are gone and the view no longer stretches when you move fast.']},
    {date: '2026-12-25', version: '2.233.25', title: 'Leaderboards all in Spanish', kind: 'fix',
     tags: ['Leaderboards'], items: [
      'Leaderboards now read fully in Spanish: board names, units like races and wins, and the Top Cracker and Slipstream ace lines.',
      'Game and track names stay as they are.']},
    {date: '2026-12-25', version: '2.233.24', title: 'The Docket reads your own homework list', kind: 'fix',
     tags: ['Docket'], items: [
      'Type or paste your own homework list in the Docket, one per line, like “Math p. 112 due Friday”, and it finds the dates.',
      'It reads today, tomorrow, weekday names and dates like 1/12 at 11:59pm.',
      'A line with no date is pointed out instead of going missing.']},
    {date: '2026-12-25', version: '2.233.23', title: 'Rampline: calmer with reduced motion', kind: 'fix',
     tags: ['Rampline'], items: [
      'If your device is set to reduce motion, Speed effects now start switched off and the finish flash is gone.',
      'You can still turn Speed effects on in settings.']},
    {date: '2026-12-25', version: '2.233.22', title: 'Pages hold still while they load', kind: 'fix',
     tags: ['Home', 'Marketplace'], items: [
      'Text on the home page, Outreach and About no longer shifts when the fonts arrive.',
      'The Marketplace keeps room for its listings, so nothing jumps under your cursor.']},
    {date: '2026-12-25', version: '2.233.21', title: 'Blitzline: a much faster start', kind: 'fix',
     tags: ['Blitzline'], items: [
      'The menu is up in well under a second on a computer, instead of more than one, and the stadium is built behind it.',
      'Once the stadium is up, Kick off starts at once if you keep the two teams from the menu, and so does Play again.',
      'There are fewer short hitches while the rest of the players get ready during the coin toss.',
      'Each picture takes less work to draw, the game needs less memory, and a paused game rests.']},
    {date: '2026-12-25', version: '2.233.20', title: 'Slipstream: calmer with reduced motion', kind: 'fix',
     tags: ['Slipstream'], items: [
      'If your device is set to reduce motion, the chase camera stays steady, with no shaking and no stretching view at speed.']},
    {date: '2026-12-25', version: '2.233.19', title: 'Statue places in Explore open sooner', kind: 'fix',
     tags: ['Explore'], items: [
      'The National Mall, Eiffel Tower, Statue of Liberty and Giza download 1 to 3 MB less.',
      'The statues look exactly the same up close.']},
    {date: '2026-12-25', version: '2.233.18', title: 'Sharper sleepers in Bed Battles', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Normal and Hard bots finish breaking a bed they\'ve nearly got through, so guard yours early.',
      'They turn on whoever is hitting them, and stop building bridges to chase someone across the clouds.',
      'Easy bots play just as they did.']},
    {date: '2026-12-25', version: '2.233.17', title: 'Asteroid Run: calmer with reduced motion', kind: 'fix',
     tags: ['Asteroid Run'], items: [
      'If your device is set to reduce motion, the view no longer shakes, flashes or stretches on speed strips.']},
    {date: '2026-12-25', version: '2.233.16', title: 'Boostball: the free play hint on touch screens is all in Spanish', kind: 'fix',
     tags: ['Boostball'], items: [
      'With the site in Spanish, the free play hint about boost and the ball camera was half in English on touch screens. Now it\'s all in Spanish.']},
    {date: '2026-12-25', version: '2.233.15', title: 'Pitchside speaks Spanish', kind: 'fix',
     tags: ['Pitchside'], items: [
      'Play a whole match in Spanish: the title, How to play, the referee\'s calls, your team sheet and the shoot-out.',
      'It follows the language you chose for the site. To change it in the game, use the EN | ES switch in the setup.']},
    {date: '2026-12-25', version: '2.233.14', title: 'Fastbreak speaks Spanish', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'Play a whole match in Spanish: the title, How to play, the plays you call, the fouls and the final box score.',
      'It follows the language you chose for the site. To change it in the game, use the EN | ES switch in the setup.']},
    {date: '2026-12-25', version: '2.233.13', title: 'Stackfall: calmer with reduced motion', kind: 'fix',
     tags: ['Stackfall'], items: [
      'If your device is set to reduce motion, the board no longer shakes on hard drops.']},
    {date: '2026-12-25', version: '2.233.12', title: 'Tower Defense: calmer with reduced motion', kind: 'fix',
     tags: ['Tower Defense'], items: [
      'If your device is set to reduce motion, the map no longer shakes, and the menu view stays still.']},
    {date: '2026-12-25', version: '2.233.11', title: 'Melon Merge: calmer with reduced motion', kind: 'fix',
     tags: ['Melon Merge'], items: [
      'If your device is set to reduce motion, the box no longer shakes or flashes on big merges.']},
    {date: '2026-12-25', version: '2.233.10', title: 'Tower Defense: quicker to start', kind: 'fix',
     tags: ['Tower Defense'], items: [
      'The menu now answers while the island is still being built behind it.',
      'Play solo on the map shown behind the menu starts without building the island a second time.',
      'A paused solo game stops redrawing the board, so your computer can rest.']},
    {date: '2026-12-25', version: '2.233.9', title: 'Handwriting Typewriter keeps your accents and symbols', kind: 'fix',
     tags: ['Handwriting Typewriter'], items: [
      'Accents show up now, so café and résumé look right.',
      'Math and symbols work too: x², ½, ×, ÷, brackets and arrows, drawn to match your handwriting.',
      'Typing stays quick in long essays.',
      'If a character can\'t be drawn, the page tells you which one.',
      'You can add your own $ % + = / * and # under My letters.']},
    {date: '2026-12-25', version: '2.233.8', title: 'Lokop: calmer with reduced motion', kind: 'fix',
     tags: ['Lokop'], items: [
      'If your device is set to reduce motion, the screen no longer shakes or flashes on hits and parries.']},
    {date: '2026-12-25', version: '2.233.7', title: 'Sandspike: calmer with reduced motion', kind: 'fix',
     tags: ['Sandspike'], items: [
      'If your device is set to reduce motion, the beach no longer shakes or flashes white on big spikes.']},
    {date: '2026-12-25', version: '2.233.6', title: 'Blitzline speaks Spanish', kind: 'fix',
     tags: ['Blitzline'], items: [
      'Play the whole match in Spanish: every play, penalty, hint and final score.',
      'Pick ES in Game setup, or EN to go back to English.']},
    {date: '2026-12-25', version: '2.233.5', title: 'About and the Terms now say who runs the site', kind: 'fix',
     items: [
      'The About page and the Terms of use name the two students behind ASCoding, Arjun and Nico.']},
    {date: '2026-12-25', version: '2.233.4', title: 'Sumo Duel: calmer with reduced motion', kind: 'fix',
     tags: ['Sumo Duel'], items: [
      'If your device is set to reduce motion, the ring no longer shakes on big hits.']},
    {date: '2026-12-25', version: '2.233.3', title: 'Home page: move the wind tunnel shapes right up to the words', kind: 'fix',
     items: [
      'The satellite, the car and the chart can now go into the open space beside the buttons and under the name. An invisible box used to stop them well short of it.']},
    {date: '2026-12-25', version: '2.233.2', title: 'Home page: the most played games and the newest ones, up front', kind: 'fix',
     items: [
      'The six games on the home page are now the four most played (Slipstream, Shell Crackers, Updraft and Chromaflage) and the two newest (Long Hunt and Blitzline).']},
    {date: '2026-12-25', version: '2.233.1', title: 'Rimshot: calmer with reduced motion', kind: 'fix',
     tags: ['Rimshot'], items: [
      'If your device is set to reduce motion, the arena no longer shakes or flashes on big shots.']},
    {date: '2026-12-25', version: '2.233', title: 'Shell Crackers: bots that hunt, hide and lose track of you', kind: 'feature',
     cover: 'Smarter bots', tags: ['Shell Crackers'], items: [
      'Bots no longer see through walls: slip behind cover and they have to come and look for you.',
      'Your shots give you away, and so does running close by. Bots come to check the noise.',
      'On Normal and Hard, a badly cracked bot backs off to reload, then comes back for you.',
      'Hard bots switch to the pistol when they run dry and lob yolk bombs at eggs in hiding.',
      'Bots save their streak rewards for the right moment.',
      'Easy bots stay easy.']},
    {date: '2026-12-25', version: '2.232.7', title: 'Quizstream has left the Back Room', kind: 'fix',
     tags: ['Quizstream'], items: [
      'Quizstream, the class quiz version of Slipstream, is gone from the site, and its class codes no longer open.',
      'Slipstream itself is just as it was.']},
    {date: '2026-12-25', version: '2.232.6', title: 'Marketplace: listings no longer show street addresses', kind: 'fix',
     tags: ['Marketplace'], items: [
      'A listing\'s area can be a town, a neighbourhood or a school, but not a street address.',
      'A listing that already had an address now shows "Area hidden" to everyone but its seller.']},
    {date: '2026-12-25', version: '2.232.5', title: 'Clearer text in 2048, Hotspot, Tower Defense and Quizstream', kind: 'fix',
     tags: ['2048', 'Hotspot', 'Tower Defense', 'Quizstream'], items: [
      '2048: the score labels, the mode names and the New game button are easier to read.',
      'Hotspot, Tower Defense and Quizstream: faint words and buttons stand out more, on phones and computers.']},
    {date: '2026-12-25', version: '2.232.4', title: '3D games tell you when a browser can\'t draw 3D', kind: 'fix',
     items: [
      'If your browser can\'t draw 3D, a 3D game now says so and points you to games that work, where it used to show a menu with buttons that did nothing']},
    {date: '2026-12-25', version: '2.232.3', title: 'A shorter menu and a fuller About page', kind: 'fix',
     items: [
      'The top menu is shorter: Web Development Projects is now Web Apps, and the Marketplace moved to the home page\'s footer',
      'The About page now covers the games, Explore and Canvas Wrapped',
      'Hype Cycle Exchange: the daily round summary and the ticker now show the same change for each stock',
      'A note by your name in Online reminds you that everyone can see it']},
    {date: '2026-12-25', version: '2.232.2', title: 'Putt Putt: on the green sooner', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'The menu is ready about twice as fast, and the garden is set out behind it while you pick a course.',
      'The next hole is made while your score is up, so it appears without a hitch.',
      'The garden is lighter to draw and looks the same.',
      'On a slow computer the ball rolls at its normal speed instead of in slow motion.']},
    {date: '2026-12-25', version: '2.232.1', title: 'The sign-in reminder waits until you\'ve played', kind: 'fix',
     items: [
      'The sign-in reminder no longer pops up when you arrive. It waits until you\'ve played something.',
      'A new Jump to the games button at the top of the games page skips straight down to the games.']},
    {date: '2026-12-25', version: '2.232', title: 'Canvas Wrapped: a longer story, and results you can share', kind: 'feature',
     items: [
      'Canvas Wrapped now runs 16 slides: your homework bedtime, your day of the week, the course awards, the phases of your year, your top word and the genre your year would be.',
      'You pick what goes on the Canvas Wrapped picture: your name, your courses and your average each have their own tick box.',
      'Boxed and Hype Cycle Exchange end on a result card with a link back, ready to share or save. The cards show your own numbers and no names.',
      'Teachers get a one-page guide to running Hype Cycle Exchange in one class period, made to print.']},
    {date: '2026-12-25', version: '2.231.3', title: 'Leaf Sweep: scoop up leaves with one hand', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Your right hand now sweeps the leaves together, scoops them onto its palm and tips them into the sack. Your left hand keeps hold of the sack.',
      'Click quickly to rake up a bigger heap before you tip it in.']},
    {date: '2026-12-25', version: '2.231.2', title: 'Pitchside: a much faster start', kind: 'fix',
     tags: ['Pitchside'], items: [
      'The menu is up in well under a second on a computer, instead of a second and a half or more, and the stadium is built behind it.',
      'Once the stadium is up, Kick off starts at once if you keep the two clubs from the menu, and so does Play again.',
      'Each picture takes less work to draw, so matches run smoother on slower computers.',
      'The game needs less memory, and a paused match rests.']},
    {date: '2026-12-25', version: '2.231.1', title: 'Leaf Sweep: scoop up leaves with both hands', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Both gloves now sweep the leaves into a heap, lift it and pour it into your sack.',
      'Click quickly and the heap grows before you tip it in. Watch a few leaves slip off on the way!']},
    {date: '2026-12-25', version: '2.231', title: 'New tool: type in your own handwriting', kind: 'feature',
     tags: ['Handwriting Typewriter'], link: {text: 'Open Handwriting Typewriter', href: '/handwriting/'}, items: [
      'Photograph your handwriting once, then everything you type comes out in it.',
      'Save a page as a PDF or picture, or turn your letters into a font.']},
    {date: '2026-12-25', version: '2.230.56', title: 'Game links show the game', kind: 'fix',
     items: [
      'Copy a game\'s address into a chat and it now shows the game\'s name and picture.']},
    {date: '2026-12-25', version: '2.230.55', title: 'Play from the home page', kind: 'fix',
     items: [
      'The home page now has a Play games button and six game pictures: tap one and it starts right there.']},
    {date: '2026-12-25', version: '2.230.54', title: 'Invite links open the game straight away', kind: 'fix',
     items: [
      'Send a friend your invite link and they land right in your game or party, with no button to find first.']},
    {date: '2026-12-25', version: '2.230.53', title: 'Leaf Sweep: your picking glove is back', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'For a short while the glove that picks up leaves was missing and only its sleeve showed. It\'s back on your hand.']},
    {date: '2026-12-25', version: '2.230.52', title: 'Leaf Sweep: watch every handful drop into your sack', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Your glove now reaches down, closes on the leaves and carries them over to your sack.',
      'The very leaves you picked tumble in, and the sack dips and fills up as they land.',
      'On a phone held upright you can now see your sack while you gather.']},
    {date: '2026-12-25', version: '2.230.51', title: 'Leaf Sweep: no more slow motion', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'On a slow computer, walking and the leaves keep their normal speed instead of going into slow motion.',
      'The title menu is ready a little sooner.']},
    {date: '2026-12-25', version: '2.230.50', title: 'Flood Crew: starts sooner and runs lighter', kind: 'fix',
     tags: ['Flood Crew'], items: [
      'Press Play and you\'re in the water sooner: your first job is built while the title is up.',
      'Each picture takes much less work to draw and looks the same, so laptops should stay cooler.',
      'Pausing, or opening the job board, lets your computer rest instead of redrawing the flood behind it.']},
    {date: '2026-12-25', version: '2.230.49', title: 'Chromaflage: quicker to open, lighter to run', kind: 'fix',
     tags: ['Chromaflage'], items: [
      'The menu is up right away while the first house is built behind it.',
      'Less work for your computer every picture, with the rooms and paint looking the same.',
      'On slow computers the game now keeps its proper speed, and a paused practice game rests.']},
    {date: '2026-12-25', version: '2.230.48', title: 'Leaf Sweep: the blower clears the leaves at your feet', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Look down and blow, and the leaves right in front of you move. A new blower left them lying there.']},
    {date: '2026-12-25', version: '2.230.47', title: 'Hunch: the Hard mode switch works after a word', kind: 'fix',
     tags: ['Hunch'], items: [
      'Turn Hard mode on or off once your word is over, and the switch shows what your next word will use.']},
    {date: '2026-12-25', version: '2.230.46', title: 'Hunch and Fourcast: Unlimited always has a puzzle ready', kind: 'fix',
     tags: ['Hunch', 'Fourcast'], items: [
      'Come back to Unlimited after finishing a puzzle and a new one is waiting. Before, the old board came back and no key did anything.']},
    {date: '2026-12-25', version: '2.230.45', title: 'Back Four: Enter does what the button says', kind: 'fix',
     tags: ['Back Four'], items: [
      'On the keyboard, Enter on Deselect no longer sends your four names, and Enter on Submit sends them once.']},
    {date: '2026-12-25', version: '2.230.44', title: 'Top Bins: Leicester City counts as Leicester City', kind: 'fix',
     tags: ['Top Bins'], items: [
      'Naming Leicester City on the Premier League champions list filled in Manchester City. Now each club gets its own place.']},
    {date: '2026-12-25', version: '2.230.43', title: 'Football puzzles: the arrow keys pick the right player', kind: 'fix',
     tags: ['Football puzzles'], items: [
      'Choose a name with the arrow keys and press Enter, and that player is your guess. Before, typing “Ronaldo” always guessed Cristiano Ronaldo.']},
    {date: '2026-12-25', version: '2.230.42', title: 'Geometry Run: the results always come', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'Pausing right after you finish a level no longer freezes the game. The results come up every time.']},
    {date: '2026-12-25', version: '2.230.41', title: 'Props vs Hunters: a much faster start', kind: 'fix',
     tags: ['Props vs Hunters'], items: [
      'The menu is up in about a second on a computer, instead of three, and the map is built behind it while you choose.',
      'The long freeze while the game loads is gone, and online the next round\'s map is built while you look at the results.',
      'Matches take less work to draw, so they run smoother on slower computers.',
      'On a slow computer the game now keeps its normal speed instead of going into slow motion, and a paused practice game rests.']},
    {date: '2026-12-25', version: '2.230.40', title: 'Blockstorm: a much faster start on phones', kind: 'fix',
     tags: ['Blockstorm'], items: [
      'On a phone the menu is up in a few seconds, and the city is built behind it while you choose.',
      'Matches run smoother on a slow phone, and at full speed instead of in slow motion.',
      'The shop opens at once and its gun pictures fill in.',
      'Pausing a solo match rests your phone instead of drawing the storm behind the card.',
      'Fixed: starting a new match with your thumb still on the stick no longer leaves you with a blank screen.']},
    {date: '2026-12-25', version: '2.230.39', title: 'Backrooms Escape: now in Spanish', kind: 'fix',
     tags: ['Backrooms Escape'], items: [
      'The whole game speaks Spanish: the menu, the hints, the messages and all five tapes. Switch any time under Settings.',
      'On tablets the tape count no longer sits on top of your bars, and on small phones the messages stay off each other.']},
    {date: '2026-12-25', version: '2.230.38', title: 'Thereabouts: How to play, all in Spanish', kind: 'fix',
     tags: ['Thereabouts'], items: [
      'One paragraph of How to play was still in English when the game was in Spanish.']},
    {date: '2026-12-25', version: '2.230.37', title: 'Slipstream: the menu is up much sooner on phones', kind: 'fix',
     tags: ['Slipstream'], items: [
      'The menu shows in about half the time on a slow phone, and the circuit gets ready behind it while you pick your race.',
      'Press Start early and the race begins by itself the moment the circuit is ready.',
      'A slow phone now races at the same speed as everyone else instead of in slow motion.',
      'A paused race no longer keeps your phone busy.']},
    {date: '2026-12-25', version: '2.230.36', title: 'Melon Merge: how to drop, in full', kind: 'fix',
     tags: ['Melon Merge'], items: [
      'On phones the first tip shows whole in Spanish: drag to aim, lift your finger to drop.']},
    {date: '2026-12-25', version: '2.230.35', title: 'Boostball: the menu in Spanish fits', kind: 'fix',
     tags: ['Boostball'], items: [
      'Training, Free play and Tutorial show their whole name on every phone, in Spanish too.']},
    {date: '2026-12-25', version: '2.230.34', title: 'Yardstick: tidier answers', kind: 'fix',
     tags: ['Yardstick'], items: [
      'Your size and the real size each get their own line in the results on a phone, with the unit beside the number.',
      'The fact after each round no longer says the height twice.']},
    {date: '2026-12-25', version: '2.230.33', title: 'Rimshot: know what your baller is good at', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Pick a baller and his two best skills show in words, on phones too.',
      'On a computer the skill names on the cards are bigger, with a line that says what each one means.',
      'On the smallest phones every baller fits on the screen.']},
    {date: '2026-12-25', version: '2.230.32', title: 'Deepword: wrong answers are out', kind: 'fix',
     tags: ['Deepword'], items: [
      'We read 50,000 of the answers in 2,000 questions and took out what doesn\'t fit: bays under "an ocean or a sea", birds under "sharp teeth", plays under "a novel" and thousands more.',
      'Letter questions are stricter: "elephant" no longer counts as an animal with exactly seven letters.',
      'Everyday answers some questions still refused now count, like The Matrix, Kurt Cobain and a wolf at the zoo.',
      'About 260 answers that showed up cut off or garbled have their right names back.']},
    {date: '2026-12-25', version: '2.230.31', title: 'Sudoku: pick Ranked or Unranked', kind: 'fix',
     tags: ['Sudoku'], items: [
      'Open Statistics to choose whether your puzzles count on the Leaderboards. The switch was hidden before.',
      'In Spanish, the Statistics card is fully translated and fits small phones.']},
    {date: '2026-12-25', version: '2.230.30', title: 'Leaderboards open faster', kind: 'fix',
     tags: ['Leaderboards'], items: [
      'The leaderboards now open right away when you\'ve looked at them in the last few minutes, in every game and in the Back Room, with your own scores always up to date.']},
    {date: '2026-12-25', version: '2.230.29', title: 'Offline mode takes less space', kind: 'fix',
     tags: ['Offline'], items: [
      'Games you play are still saved to work without internet, but the site now keeps to 300 MB on your device and clears out the ones you haven\'t opened for the longest.']},
    {date: '2026-12-25', version: '2.230.28', title: 'Poopdle: pick Ranked or Unranked', kind: 'fix',
     tags: ['Poopdle'], items: [
      'Open Statistics to choose whether your games count on the Leaderboards. The switch was hidden before.']},
    {date: '2026-12-25', version: '2.230.27', title: 'Mainstream is easier to read', kind: 'fix',
     tags: ['Mainstream'], items: [
      'On a computer the prompt, the answer box and the board are bigger, and the whole board fits on the screen with the Next button.',
      'The ×1, ×2 and ×3 labels are larger and no longer sit on top of the river.']},
    {date: '2026-12-25', version: '2.230.26', title: 'Your Google name stays private', kind: 'fix',
     tags: ['Privacy'], items: [
      'The name on your Google account is now locked away with your email the next time you play: other players only get your player name.',
      'The privacy policy now says exactly what the games save and who can see it.']},
    {date: '2026-12-25', version: '2.230.25', title: 'Football puzzles start again for everyone', kind: 'fix',
     tags: ['Daily football puzzles'], items: [
      'If a daily football puzzle opened to an empty page this morning, open it again: it starts now, with your streak as it was.']},
    {date: '2026-12-25', version: '2.230.24', title: 'Dark Splash: keep your eyes on the hall', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'With your back to a wall or a pillar you now see what\'s coming, not a close-up of your own swimmer.']},
    {date: '2026-12-25', version: '2.230.23', title: 'Marketplace: see where your money is', kind: 'fix',
     tags: ['Marketplace'], items: [
      'A refund or a bank dispute now shows on the deal, for the buyer and the seller.',
      'Report something you paid for and it goes straight to the site\'s owners.',
      'Pressing Pay twice can\'t charge you twice.']},
    {date: '2026-12-25', version: '2.230.22', title: 'Gridpop: see your rank right after a game', kind: 'fix',
     tags: ['Gridpop'], items: [
      'The end card has a Leaderboard button, and on a computer there is a trophy in the top bar.',
      'The Ranked switch is in the pause card, so nothing covers the key tips or your pieces, and the tips are bigger.']},
    {date: '2026-12-25', version: '2.230.21', title: 'Hotspot: nothing covers your keys any more', kind: 'fix',
     tags: ['Hotspot'], items: [
      'The Leaderboard and Ranked buttons no longer sit on the letter keys, the guess box or the far-to-near colour key.',
      'The Leaderboard is now the trophy at the top, and the Ranked switch is in Statistics.']},
    {date: '2026-12-25', version: '2.230.20', title: 'Backrooms Escape: into the maze much faster', kind: 'fix',
     tags: ['Backrooms Escape'], items: [
      'The menu opens in a few seconds on a slow phone, and its buttons work straight away.',
      'Press Enter early and the run starts by itself as soon as your maze is ready, without the long freeze.',
      'The entity and everything else move at the same speed on slow phones as on fast computers.',
      'Pausing rests your phone instead of drawing the rooms behind the menu.']},
    {date: '2026-12-25', version: '2.230.19', title: 'Melon Merge: your best score never goes down', kind: 'fix',
     tags: ['Melon Merge'], items: [
      'Press Start over in a great run and its score still counts as your best.',
      'A lower score can no longer replace it.']},
    {date: '2026-12-25', version: '2.230.18', title: 'Hype Cycle Exchange: play the Daily even when class games are down', kind: 'fix',
     tags: ['Hype Cycle Exchange'], items: [
      'The Daily Challenge now opens even when the class games can\'t be reached, such as on a school network that blocks them. Before, all you got was a message.',
      'If the class games are slow to connect, the start screen shows after 3 seconds, so you can play the Daily while you wait.',
      'Join and Host now say when they aren\'t connected yet, and a class game you were in still opens by itself once it can.']},
    {date: '2026-12-25', version: '2.230.17', title: 'Shell Crackers: faster on phones', kind: 'fix',
     tags: ['Phones'], items: [
      'The menu opens sooner, and Practice starts on the map you see behind it instead of loading another one.',
      'The map is set out bit by bit, so the menu keeps answering while it loads.',
      'Less work for your phone in every picture, and none at all while practice is paused.',
      'Switching between Pretty and Fast no longer stops the match while the map changes.']},
    {date: '2026-12-25', version: '2.230.16', title: 'Games tell you when your browser can\'t save', kind: 'fix',
     items: [
      'If your browser\'s storage is full or blocked, a short note at the top of the game says your progress isn\'t being saved, so you find out right away.']},
    {date: '2026-12-25', version: '2.230.15', title: 'Battle Royale: the scrap count is clear in small windows', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Three-digit scrap no longer covers its picture when the game\'s window is small on a computer.']},
    {date: '2026-12-25', version: '2.230.14', title: 'Golf Tour: tee off much sooner', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'On a slow phone the menu is up in about a third of the time, and you tee off about seven seconds sooner.',
      'The next hole gets ready while you line up your shots, so walking to it no longer freezes the game.',
      'Pausing rests your phone instead of drawing the course behind the menu.']},
    {date: '2026-12-25', version: '2.230.13', title: 'Boostball: a clear view in the goal', kind: 'fix',
     tags: ['Boostball'], items: [
      'The camera slides round the goalposts, so nothing hides your car when you defend.']},
    {date: '2026-12-25', version: '2.230.12', title: 'Boostball: clearer to see, better to hear', kind: 'fix',
     tags: ['Boostball'], items: [
      'Name tags keep out of the ball\'s way and stop piling up.',
      'A faraway ball gets a small marker, so you never lose it.',
      'Sounds come from the side they happen on, and you can hear a rival driving up.',
      'The crowd rises for shots and saves, and the last ten seconds tick down in red.',
      'Change the volume from the pause menu on a computer.',
      'Switching tabs pauses a match against bots and silences the engine.']},
    {date: '2026-12-24', version: '2.230.11', title: 'Boostball online: matches that survive a bad signal', kind: 'fix',
     tags: ['Boostball'], items: [
      'Everyone\'s clock now matches, so nobody gets away early at kickoff.',
      'Lost your signal for a moment? You come back to the right score, ball and car.',
      'Friends who join at the same moment are split onto two teams.',
      'If the player running the match leaves, the bots and the ball carry on.',
      'Bots in online rooms play as smart as Pro bots in practice.',
      'Head-on clashes keep the ball in play online too.']},
    {date: '2026-12-24', version: '2.230.10', title: 'Battle Royale: weapon names fit in small windows too', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Crowbar and Shotgun now show in full in the hotbar, even when the game\'s window is small on a computer.']},
    {date: '2026-12-24', version: '2.230.9', title: 'Deepword: 5,000 more right answers', kind: 'fix',
     tags: ['Deepword'], items: [
      '193 more questions take about 5,000 new answers and 30,000 more spellings: world cities, soccer clubs, songs, movies, candy, animals and more.',
      '"An animal with exactly nine letters" now counts letters only, so "polar bear" is right.',
      '13 questions have clearer wording, like "Name a brand or company known for a red logo".']},
    {date: '2026-12-24', version: '2.230.8', title: 'Battle Royale: see where a shot came from', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Get hit and a red mark by the crosshair points to where the shot was fired. Below it means behind you.',
      'A harder hit makes a wider mark, and up to four show at once when a fight gets crowded.']},
    {date: '2026-12-24', version: '2.230.7', title: 'Stringwatch: the night starts much sooner', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'On a slow phone the night starts in about two thirds of the time, with no long freeze while it loads.',
      'Tap Clock in early and the night starts by itself as soon as the booth is ready.',
      'A camera that is still being wired up shows NO SIGNAL for a moment.',
      'Pausing rests your phone instead of drawing the theatre behind the card.']},
    {date: '2026-12-24', version: '2.230.6', title: 'Lanternhold: selling a tower pays the full 70%', kind: 'fix',
     tags: ['Lanternhold'], items: [
      'Lanternhold: selling a tower gives back the full 70% of what it cost. Some towers paid one gold too little, 118 instead of 119 for a 170-gold tower.']},
    {date: '2026-12-24', version: '2.230.5', title: 'Battle Royale: every way to play is on the first screen on a computer', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Quick match, Play in room and Practice all show as soon as the menu opens. No more scrolling to find them on a laptop.',
      'Hotbar names fit their slots: Crowbar and Shotgun are no longer cut off.']},
    {date: '2026-12-24', version: '2.230.4', title: 'Battle Royale: everyone runs, takes a hit and falls like a real person', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Running, jogging and walking follow real footsteps: heels kick up, knees drive through, and planted feet stay put.',
      'Take a shot and you see it: the body jolts the way the bullet was going, and a head shot throws it back further.',
      'A heavy hit throws you off your feet, forward or back. A light one and your knees give way, and a runner goes down mid-stride.',
      'Speed, aim, damage and hit areas are exactly the same as before.']},
    {date: '2026-12-24', version: '2.230.3', title: 'Battle Royale: kinder jumps, and guns fire the same on every phone', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Press Jump a moment early or just after stepping off an edge and you still jump.',
      'Fast guns no longer fire slower on a slow phone: every gun has the same pace on every device.']},
    {date: '2026-12-24', version: '2.230.2', title: 'Boxed: the menu keeps up with you', kind: 'fix',
     tags: ['Boxed'], items: [
      'Change the topics or difficulty during Practice, and the menu shows your new choice when you go back.']},
    {date: '2026-12-24', version: '2.230.1', title: 'Long Hunt: from the menu to the hide much faster', kind: 'fix',
     tags: ['Long Hunt'], items: [
      'The menu opens in about a third of the time it took on a slow phone.',
      'The valley for a hunt gets ready while you read about it, so Start gets you to the hide sooner.',
      'The hunt runs at the same speed on slow phones as on fast computers.',
      'Pausing or reading a page rests your phone instead of drawing the valley behind it.']},
    {date: '2026-12-24', version: '2.230', title: 'Tower Defense: play with a controller', kind: 'feature',
     tags: ['Tower Defense'], items: [
      'Drag a tower from its button straight onto the grass',
      'On phones, buttons work while your other thumb is on the board',
      'Held sideways, the wave box no longer hides your gold',
      'With friends, the +50 gold button always counts and everyone\'s gold is up to date',
      'On laptops with a touch screen, the mouse shows where a tower goes again after a tap',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller']},
    {date: '2026-12-24', version: '2.229', title: 'Leaf Sweep: play with a controller', kind: 'feature',
     tags: ['Leaf Sweep'], items: [
      'On laptops with a touch screen, the mouse and keys work again after you tap the screen',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.228', title: 'Flood Crew: play with a controller', kind: 'feature',
     tags: ['Flood Crew'], items: [
      'On phones, slide the thumb that holds Use to aim while you rake or dig',
      'On laptops with a touch screen, the keys work again after you tap the screen',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.227', title: 'Chromaflage: play with a controller', kind: 'feature',
     tags: ['Chromaflage'], items: [
      'Paint with a controller: move the dot with the left stick, hold the right trigger to paint and take colours with the left one',
      'On phones, slide the thumb that holds Tag to aim while you fire',
      'Fixed: on phones, pressing Done with a finger still on your body could leave the brush dead',
      'Fixed: paint could stay unseen by other players after you zoomed with two fingers',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.226.3', title: 'Bed Battles: pause stops the match clock', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Bed Battles against bots: the match clock now waits while the game is paused, so you come back to the time you left and your bed is still there. Online matches still go on without you.']},
    {date: '2026-12-24', version: '2.226.2', title: 'An old tab can\'t undo your progress', kind: 'fix',
     items: [
      'Left a game open in another tab? It can\'t save over what you\'ve earned since: come back to it and it picks up your newest progress.',
      'Quizstream keeps the question set you\'re writing, half-finished questions too, even if you close the page.']},
    {date: '2026-12-24', version: '2.226.1', title: 'Deepword: 15 tough questions swapped for fun ones', kind: 'fix',
     tags: ['Deepword'], items: [
      '15 questions hardly anyone could answer, like chess openings and maths theorems, are now about things you know: a superhero\'s gear, a school gym, a science museum, a desert.',
      'Each new question takes 230 to 480 answers, plus common misspellings.']},
    {date: '2026-12-24', version: '2.226', title: 'Long Hunt: play with a controller', kind: 'feature',
     tags: ['Long Hunt'], items: [
      'Hold the left trigger to raise the scope, and push the left stick to zoom while you aim',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.225.2', title: 'Updraft: tap and climb, without the long wait', kind: 'fix',
     tags: ['Updraft'], items: [
      'The game opens much sooner on phones: the tower builds itself from the street up while you start climbing.',
      'No more long freeze while it loads.',
      'Slow phones now climb at the same speed as everyone else.',
      'Pausing rests your phone.']},
    {date: '2026-12-24', version: '2.225.1', title: 'Boostball: head-on clashes keep the ball in play', kind: 'fix',
     tags: ['Boostball'], items: [
      'Meet a bot head on and the ball pops up between you instead of flying to the roof.']},
    {date: '2026-12-24', version: '2.225', title: 'Stringwatch: play with a controller', kind: 'feature',
     tags: ['Stringwatch'], items: [
      'The triggers light the two doorways and the bumpers drop their shutters',
      'Lights and the crank no longer stay on after a Cmd shortcut on a Mac',
      'Russian and Greek keyboards work, and so do the camera numbers on a French one',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller']},
    {date: '2026-12-24', version: '2.224.2', title: 'Boostball: a camera that keeps up, buttons that always answer', kind: 'fix',
     tags: ['Boostball'], items: [
      'Your car and the ball both stay on screen under a high ball.',
      'On phones, Cam and Pause now work while your other thumb drives.',
      'Slide your thumb from Boost to Jump without lifting it.',
      'Quick double taps always flip, even on a slow phone.',
      'The camera stays inside the arena when you\'re demolished.']},
    {date: '2026-12-24', version: '2.224.1', title: 'See the whole Daedalus controller', kind: 'fix',
     items: [
      'The Engineering page now shows the full Daedalus drawing on computers instead of cutting the controller in half.']},
    {date: '2026-12-24', version: '2.224', title: 'Backrooms Escape: play with a controller', kind: 'feature',
     tags: ['Backrooms Escape'], items: [
      'On phones, slide your thumb on Run to look around while you run',
      'On phones, Crouch lights up while you crouch, and Run stands you up',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.223.2', title: 'Whole pictures on the Games page', kind: 'fix',
     items: [
      'Every card on the public Games page shows the whole screenshot instead of a narrow slice, and each game\'s page has a sharp picture on computers.']},
    {date: '2026-12-24', version: '2.223.1', title: 'Stringwatch stays smooth after a break', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'Leaving the game and coming back no longer makes it slower each time. Your phone stays cooler too, as nothing is drawn twice.']},
    {date: '2026-12-24', version: '2.223', title: 'Dark Splash: play with a controller', kind: 'feature',
     tags: ['Dark Splash'], items: [
      'Playing alone, the pause menu now really stops the monster',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick when you switch tabs or use a Cmd shortcut']},
    {date: '2026-12-24', version: '2.222.3', title: 'Stringwatch: the puppets hang from their strings', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'Arms and legs swing late and settle when a puppet steps, turns or lunges.',
      'Vell walks up with his knees pulled by strings, and the Prompter drags himself along arm by arm.',
      'On the cameras, somebody sometimes plucks a string.']},
    {date: '2026-12-24', version: '2.222.2', title: 'Your progress is safer when you switch devices or share a computer', kind: 'fix',
     items: [
      'Signing in on a second device keeps whichever save is further on, instead of the newest one.',
      'Start as a guest, then sign in: your ratings come with you.',
      'If this device runs out of storage, your account save waits and tells you instead of losing anything.',
      'Prompted open in two tabs keeps what you wrote in both.']},
    {date: '2026-12-24', version: '2.222.1', title: 'Deepword: 3,000 more right answers', kind: 'fix',
     tags: ['Deepword'], items: [
      '203 more questions take about 3,000 new answers and 18,000 more spellings: Olympic cities, cat breeds, donuts, soccer clubs, movie titles and more.',
      'Answers listed twice are now one answer, so every way of typing it gives the same points.',
      '23 questions have clearer wording, like "Name a brand of milk, yogurt, cheese, butter or cream".']},
    {date: '2026-12-24', version: '2.222', title: 'Halfsky: play with a controller', kind: 'feature',
     tags: ['Halfsky'], items: [
      'One thumb or trigger for the moon, the other for the sun',
      'Leave right after a crash and the next attempt waits for you',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.221', title: 'Slither Snake: play with a controller', kind: 'feature',
     tags: ['Slither Snake'], items: [
      'Turn with A and D and the snake keeps the direction you gave it, instead of swinging back to the mouse',
      'Switching windows pauses practice',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller']},
    {date: '2026-12-24', version: '2.220.2', title: 'Updraft: climbers move like real people', kind: 'fix',
     tags: ['Updraft'], items: [
      'Running, sprinting, long leaps and hard landings now use real people\'s moves, recorded with motion capture.',
      'Shoes grip the ground instead of sliding, and you hear each step as the foot lands.',
      'Long falls look the part: arms windmilling and legs running on nothing.']},
    {date: '2026-12-24', version: '2.220.1', title: 'Boostball: bots that play as a team', kind: 'fix',
     tags: ['Boostball'], items: [
      'Bots line up their shots, finish open goals and leave one car back to defend.',
      'Rookie is gentler, Pro is a real match and All-Star is the toughest yet.',
      'Bots no longer get stuck on the goal posts.']},
    {date: '2026-12-24', version: '2.220', title: 'Geometry Run: play with a controller', kind: 'feature',
     tags: ['Geometry Run'], items: [
      'Jump on the beat with a face button or a trigger; the top one restarts',
      'Pause while holding jump and your next press counts again',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.219', title: 'Flip Rider: play with a controller', kind: 'feature',
     tags: ['Flip Rider'], items: [
      'Any face button or trigger is your gas and your backflip',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.218', title: 'Rampline: play with a controller', kind: 'feature',
     tags: ['Rampline'], items: [
      'The car\'s wheel follows your stick, for gentle turns as well as hard ones',
      'On phones, one thumb slides between the two arrows without lifting',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.217', title: 'Sloped: play with a controller', kind: 'feature',
     tags: ['Sloped'], items: [
      'The stick steers as finely as a dragged thumb',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.216', title: 'Asteroid Run: play with a controller', kind: 'feature',
     tags: ['Asteroid Run'], items: [
      'On phones, one thumb slides between the two arrows without lifting',
      'Leave while your runner is falling and the next try waits for you, paused',
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'Keys no longer stick when you switch tabs or use a Cmd shortcut']},
    {date: '2026-12-24', version: '2.215.1', title: 'Sudoku: cells with notes can be picked again', kind: 'fix',
     tags: ['Sudoku'], items: [
      'Tapping right on a pencil note now picks its cell. Before, the next number could say “Pick a cell first”.']},
    {date: '2026-12-24', version: '2.215', title: 'Pitchside: the menus by controller too', kind: 'feature',
     tags: ['Pitchside'], items: [
      'The box of controls, the hints and the pause menu name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.214', title: 'Updraft: a camera that keeps up on phones, and a climber who really jumps', kind: 'feature',
     cover: 'Better on phones', tags: ['Updraft'], items: [
      'On a phone the camera now follows you round every bend, so your thumb is free to jump. You can switch it off in Settings.',
      'Slide the thumb that\'s on Jump or Slow to look around while you hold it.',
      'Long falls look down, so you can spot something to land on.',
      'A pale ring shows where you\'ll land, even on the dark stone past the gate.',
      'Your climber pushes off, tucks and reaches for the landing, and leans into turns.',
      'A gold number shows how far it is to the next zone, and big messages stay off your climber.']},
    {date: '2026-12-24', version: '2.213.3', title: 'Phone instructions for phone players', kind: 'fix',
     tags: ['Phones'], items: [
      'Battle Royale, Backrooms, Props vs Hunters and Updraft now list the buttons on your screen, not keyboard keys.',
      'Golf Tour, Dark Splash and Yardstick say tap where they said click or press a key.',
      'The TAB button in Blockstorm and Shell Crackers is now a scoreboard icon, and Showdown\'s buttons drop their key letters.']},
    {date: '2026-12-24', version: '2.213.2', title: 'Rumble Karts: no more leaving by accident', kind: 'fix',
     tags: ['Phones'], items: [
      'On a phone, Leave sits near your thumb and ended the match on one tap. Now it asks for a second tap.',
      'On small sideways phones the round\'s opening message no longer runs under Leave.']},
    {date: '2026-12-24', version: '2.213.1', title: 'Tower Defense and Slither Snake: sound you can hear', kind: 'fix',
     tags: ['Phones'], items: [
      'On a phone, Tower Defense was far quieter than the other games. Shots, waves and leaks are now as loud as the rest.',
      'Slither Snake is louder on a phone too.']},
    {date: '2026-12-24', version: '2.213', title: 'Golf Tour: the menus by controller too', kind: 'feature',
     tags: ['Golf Tour'], items: [
      'The line under the swing meter, How to play and the pause menu name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'Bigger club, scorecard and pause buttons on phones',
      'The menus work with a controller too, and unplugging it pauses',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.212.1', title: 'Small buttons that are easier to hit', kind: 'fix',
     tags: ['Phones'], items: [
      'Dark Splash: the Menu button takes a tap from just beside it, so pausing works first time.',
      'Chromaflage and Stackfall: the bot, round and sand colour buttons are bigger.']},
    {date: '2026-12-24', version: '2.212', title: 'Putt Putt: the menus by controller too', kind: 'feature',
     tags: ['Putt Putt'], items: [
      'The hint, How to play and the scorecard name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.211.3', title: 'Props vs Hunters: Skip wait is back in reach', kind: 'fix',
     tags: ['Phones'], items: [
      'On an upright phone, the hunter\'s message covered the Skip wait button. Now you can tap it.',
      'Fire and Skip wait have dark, clearer text, and the map and bot buttons are taller.']},
    {date: '2026-12-24', version: '2.211.2', title: 'Battle Royale: smoother running jumps and landings', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Running jumps, landings, gliders and weapon switches flow into each other instead of snapping.',
      'Stairs and landings no longer jolt the view.']},
    {date: '2026-12-24', version: '2.211.1', title: 'A clearer top row in Backrooms', kind: 'fix',
     tags: ['Phones'], items: [
      'On a sideways phone, your health and shield bars no longer run into the score box.',
      'SHOTGUN fits inside its box.']},
    {date: '2026-12-24', version: '2.211', title: 'Sandspike: the menus by controller too', kind: 'feature',
     tags: ['Sandspike'], items: [
      'The coach, How to play and the pause menu name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.210.6', title: 'Buttons answer your finger', kind: 'fix',
     tags: ['Phones'], items: [
      'In every game, a button dims while you press it. In 53 of them most buttons showed nothing before.',
      'A button no longer stays lit after you tap it, as if it were still chosen.',
      'Dragging down in the middle of a game no longer reloads the page.',
      'On an iPhone turned sideways, Safari no longer enlarges the game\'s text.',
      'Dark games no longer sit between white bars in a phone\'s browser.']},
    {date: '2026-12-24', version: '2.210.5', title: 'Docket and Prompted open their windows smoothly', kind: 'fix',
     items: [
      'Prompted\'s windows, Docket\'s session pop-up and the messages in both slide in quickly instead of snapping onto the screen, and close right away.']},
    {date: '2026-12-24', version: '2.210.4', title: 'Colours that are easier to tap', kind: 'fix',
     tags: ['Phones'], items: [
      'In Escapade, Turbo Trail and Spire the ten colours fit on one row on a phone, and a tap just above or below a dot counts.',
      'Showdown\'s colour dots are bigger and further apart.']},
    {date: '2026-12-24', version: '2.210.3', title: 'Dark Splash: find the start at once', kind: 'fix',
     tags: ['Phones'], items: [
      'On phones a marker shows where to start a run and how far away it is. The glowing ring was across the pool, lost in the dark.',
      'Fall in the lobby pool and the hint box tells you how to climb out.']},
    {date: '2026-12-24', version: '2.210.2', title: 'Solo games wait for you', kind: 'fix',
     tags: ['Phones'], items: [
      'Take a call or answer a text mid-game: 17 games now open their pause menu when you leave the app, so you pick up right where you were.',
      'Match clocks stop too. Before, a few minutes away from Boostball, Shell Crackers, Sky Duel, Rumble Karts or Chromaflage practice could end the match.',
      'Pausing Shell Crackers practice or a solo Sky Duel match now really stops the clock.',
      'Online matches carry on as before.']},
    {date: '2026-12-24', version: '2.210.1', title: 'Tower Defense: a bigger island on sideways phones', kind: 'fix',
     tags: ['Tower Defense'], items: [
      'The card about the tower you picked no longer covers the tiles you build on.',
      'On small phones the island is about twice as big, so its tiles are easier to tap.']},
    {date: '2026-12-24', version: '2.210', title: 'Rimshot: the menus by controller too', kind: 'feature',
     tags: ['Rimshot'], items: [
      'The tips and How to play name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.209', title: 'Glidepuck: the menus by controller too', kind: 'feature',
     tags: ['Glidepuck'], items: [
      'On phones with a notch, the score no longer covers the top of the table, and the table stays clear of the home bar',
      'The menus work with a controller too, and unplugging it pauses',
      'The pause menu names the buttons on your own Xbox, PlayStation or Nintendo controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.208', title: 'Fastbreak: the menus by controller too', kind: 'feature',
     tags: ['Fastbreak'], items: [
      'The tips, How to play and the buttons over your teammates show what is printed on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'On phones, a thumb that lands just beside the stick still moves you']},
    {date: '2026-12-24', version: '2.207', title: 'Slipstream: see every corner on your phone', kind: 'feature',
     cover: 'See every corner', tags: ['Slipstream'], items: [
      'Held upright, the view is wider and turns with the road, so corners stay on the screen.',
      'BRAKE turns red when it\'s time to brake. Follow it and you\'ll make the corner.',
      'Cars lean when they brake and turn, and an arrow shows each place you win or lose.',
      'Tips and lap times no longer cover your car, and the results open at your own row.']},
    {date: '2026-12-24', version: '2.206.2', title: 'Battle Royale: a clearer phone screen', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Wall, Floor and Ramp pop up around Place, right by your thumb.',
      'The rounds you have left are on the Reload button, and knockout messages stay off your crosshair.',
      'Aim a rifle with the phone upright and you can see the rifle.',
      'A very quick tap on Fire or Jump always counts.']},
    {date: '2026-12-24', version: '2.206.1', title: 'Scribble Live: see the whole drawing while you type', kind: 'fix',
     tags: ['Scribble Live'], items: [
      'Sideways on a phone, the bottom of the drawing was cut off when the keyboard opened. Now all of it shows.']},
    {date: '2026-12-24', version: '2.206', title: 'Blitzline: the menus by controller too', kind: 'feature',
     tags: ['Blitzline'], items: [
      'The buttons over your receivers, the tips and How to play show what is printed on your own Xbox, PlayStation or Nintendo controller',
      'The menus work with a controller too, and unplugging it pauses',
      'On phones, a thumb that lands just beside the stick still moves you']},
    {date: '2026-12-24', version: '2.205.3', title: 'Showdown: every shown card can be read', kind: 'fix',
     tags: ['Showdown'], items: [
      'Sideways on a phone, cards shown at the end sit beside each player\'s name, so two players on one side no longer hide each other\'s.',
      '"Your turn" no longer covers who won.']},
    {date: '2026-12-24', version: '2.205.2', title: 'Quick taps don\'t zoom the games', kind: 'fix',
     tags: ['Phones'], items: [
      'On an iPhone, two quick taps on a button no longer zoom the whole page in. You can still pinch to zoom.',
      'Holding a button no longer selects its words.']},
    {date: '2026-12-24', version: '2.205.1', title: 'Text boxes that don\'t zoom the page', kind: 'fix',
     tags: ['Phones'], items: [
      'Tapping a text box no longer zooms the page in and leaves it zoomed on an iPhone: names, room codes, chat, level codes and the trade box in Hype Cycle Exchange.',
      'On small phones the room code box is wide enough to show the whole code in Shell Crackers, Props vs Hunters, Turbo Trail, Escapade and Chromaflage.']},
    {date: '2026-12-24', version: '2.205', title: 'Lokop: the menus by controller too', kind: 'feature',
     tags: ['Lokop'], items: [
      'Phones: the buttons moved clear of the home bar, and the practice list is no longer half hidden beside the notch',
      'Practice names the buttons on your controller for all 11 moves',
      'The menus work with a controller too, and unplugging it pauses',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.204.4', title: 'The site: clear of the notch', kind: 'fix',
     tags: ['Phones'], items: [
      'The home page, the Back Room, the other pages and My replays keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.204.3', title: 'Hype Cycle Exchange: clear of the notch', kind: 'fix',
     tags: ['Hype Cycle Exchange'], items: [
      'Prices and buttons keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.204.2', title: 'Smash Dudes: clear of the notch', kind: 'fix',
     tags: ['Smash Dudes'], items: [
      'The menu keeps clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.204.1', title: 'Showdown: clear of the notch', kind: 'fix',
     tags: ['Showdown'], items: [
      'The menu and the top bar, with its Leave button, keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.204', title: 'Smash Dudes: the menus by controller too', kind: 'feature',
     tags: ['Smash Dudes'], items: [
      'The menus work with a controller too, and unplugging it pauses',
      'Tips and the pause menu name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.203.2', title: 'The Marketplace fits your phone, however long the text', kind: 'fix',
     items: [
      'Long item names, places and offer notes go onto the next line instead of pushing the page off the side of the screen.',
      'Item names get two lines on a phone, so you can tell two calculators apart.']},
    {date: '2026-12-24', version: '2.203.1', title: 'Slither Snake: clear of the notch', kind: 'fix',
     tags: ['Slither Snake'], items: [
      'The leaderboard, map, Boost and your length keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.203', title: 'Tank Duel: the menus by controller too', kind: 'feature',
     tags: ['Tank Duel'], items: [
      'The menus work with a controller too, and unplugging it pauses',
      'The pause menu names the buttons on your own Xbox, PlayStation or Nintendo controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.202.4', title: 'Deepword: more right answers count', kind: 'fix',
     tags: ['Deepword'], items: [
      '212 questions with short answer lists now take about 2,500 more right answers, and thousands more spellings and typos.',
      'Wrong answers came out too: a red panda is no longer a country\'s national animal.',
      '"X, Y or Z" movie and singer questions now rank famous answers for every star they name.',
      'Four questions have clearer wording, like the Harry Potter one about names ending in Y.']},
    {date: '2026-12-24', version: '2.202.3', title: 'Glidepuck: clear of the notch', kind: 'fix',
     tags: ['Glidepuck'], items: [
      'The menu cards keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.202.2', title: 'The games page on your phone answers every tap', kind: 'fix',
     items: [
      'Buttons, game tiles and What\'s new covers on the phone page and Daily Puzzles dim while you press them.',
      'On an iPhone turned sideways, text on the site keeps its size.',
      'In Prompted, the page behind stays put while you scroll the list of schools, and the keyboard\'s Search key puts the keyboard away.']},
    {date: '2026-12-24', version: '2.202.1', title: 'Gridpop: clear of the notch', kind: 'fix',
     tags: ['Gridpop'], items: [
      'The buttons, your score and the pieces keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.202', title: 'Sumo Duel: the menus by controller too', kind: 'feature',
     tags: ['Sumo Duel'], items: [
      'The menus work with a controller too, and unplugging it pauses',
      'Tips and the pause menu name the buttons on your own Xbox, PlayStation or Nintendo controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.201.5', title: 'Deepword: clear of the notch', kind: 'fix',
     tags: ['Deepword'], items: [
      'Quit, the clock and the Dive button keep clear of the notch when you hold your phone sideways.',
      'Messages fit the screen and no longer cover the question.']},
    {date: '2026-12-24', version: '2.201.4', title: 'Stackfall: clear of the notch', kind: 'fix',
     tags: ['Stackfall'], items: [
      'Move, turn and drop buttons keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.201.3', title: 'Trivium: clear of the notch', kind: 'fix',
     tags: ['Trivium'], items: [
      'The questions and answers keep clear of the notch when you hold your phone sideways.']},
    {date: '2026-12-24', version: '2.201.2', title: 'Docket always shows the due date', kind: 'fix',
     items: [
      'A long class name no longer hides an assignment\'s due date, or pushes the page wider than your phone.',
      'Prompted wraps a long link in a school\'s notes, and Canvas Wrapped a long course name, so you can read all of it.']},
    {date: '2026-12-24', version: '2.201.1', title: 'Bed Battles has a clear aim on phones', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Carry as many items as you like: the item bar and health no longer cover the crosshair.',
      'News lines, your resources and the big messages no longer cover each other.',
      'Hold your phone sideways and Play vs bots is right there on the start card.',
      'How to play starts with the touch controls.',
      'The stick and buttons can be seen against clouds too.']},
    {date: '2026-12-24', version: '2.201', title: 'Slipstream: menus by controller, clearer phone buttons', kind: 'feature',
     tags: ['Slipstream'], items: [
      'Pick a race, pause and choose your tyres with an Xbox, PlayStation or Nintendo controller',
      'Every hint and the pause menu name the buttons on your own controller',
      'On phones, the wheel and the buttons stay clear of the notch and the home bar, and two fingers no longer zoom the page']},
    {date: '2026-12-24', version: '2.200.2', title: 'Sumo Duel: the Tournament fits a sideways phone', kind: 'fix',
     tags: ['Sumo Duel'], items: [
      'Your record, the next wrestler and the bout button now show together, with no scrolling.',
      'After a bout the panel opens on your new score.']},
    {date: '2026-12-24', version: '2.200.1', title: 'Sandspike: names and Rematch stay in full view on phones', kind: 'fix',
     tags: ['Sandspike'], items: [
      'Hold your phone upright and every name sits right over its score, even at match point',
      'Turn it sideways and Rematch, Change players and Menu are always there when a match ends',
      'The beach now fills the whole screen on the widest phones']},
    {date: '2026-12-24', version: '2.200', title: 'Escapade: play with a controller', kind: 'feature',
     tags: ['Escapade'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.199.5', title: 'Turbo Trail: one gold medal is counted properly', kind: 'fix',
     tags: ['Turbo Trail'], items: [
      'The end card now says "1 gold medal" when you have just one.']},
    {date: '2026-12-24', version: '2.199.4', title: 'Buttons on the site and the study tools feel quicker to the touch', kind: 'fix',
     items: [
      'On a phone, buttons and links on the home page and the study tools now dim the moment you press them, and don\'t stay lit after you let go.',
      'Two quick taps on a button no longer zoom the page, and the browser\'s own bar matches the page in Light and Dark.']},
    {date: '2026-12-24', version: '2.199.3', title: 'Halfsky: How to play starts at the top', kind: 'fix',
     tags: ['Halfsky'], items: [
      'On a sideways phone, How to play opens at its first line instead of its last.',
      'Level names on the Level complete card are no longer cut off at the bottom.']},
    {date: '2026-12-24', version: '2.199.2', title: 'Stringwatch: see who\'s at the door on a phone', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'On a phone, hold Light and you turn to the doorway. Before, you had to drag to see it.',
      'The puppets move now: they step out of the dark, and lean in with their eyes lit when time is nearly up.',
      'Sound captions say which side the footsteps and the dragging are on, even with the sound off.',
      'Bigger camera buttons for thumbs, and the result shows the minute you were caught.']},
    {date: '2026-12-24', version: '2.199.1', title: 'Sloped: the pause card fits a sideways phone', kind: 'fix',
     tags: ['Sloped'], items: [
      'With the phone sideways, Quit to title no longer hangs out past the edge of the pause card.']},
    {date: '2026-12-24', version: '2.199', title: 'Props vs Hunters: play with a controller', kind: 'feature',
     tags: ['Props vs Hunters'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.198.2', title: 'Updraft: messages no longer land on your climber', kind: 'fix',
     tags: ['Updraft'], items: [
      'With the phone upright, big messages now sit higher, so you can see your climber while you read them.']},
    {date: '2026-12-24', version: '2.198.1', title: 'Fastbreak: banners are readable on a sideways phone', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'The turbo bar no longer cuts through TIP-OFF, OUT OF BOUNDS and the other big signs.']},
    {date: '2026-12-24', version: '2.198', title: 'Spire: play with a controller', kind: 'feature',
     tags: ['Spire'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.197.2', title: 'Tank Duel: spot your tank at a glance on a phone', kind: 'fix',
     tags: ['Tank Duel'], items: [
      'YOU stands over your own tank as every round starts',
      'Hold your phone upright and the score bar still says which side is yours',
      'Rematch is always in sight after a match, even with your phone sideways']},
    {date: '2026-12-24', version: '2.197.1', title: 'Hunch: the Enter key reads in full on small phones', kind: 'fix',
     tags: ['Hunch'], items: [
      'Turn a small phone sideways and every key shows its whole label']},
    {date: '2026-12-24', version: '2.197', title: 'Turbo Trail: play with a controller', kind: 'feature',
     tags: ['Turbo Trail'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.196.2', title: 'Docket keeps up with a full plan', kind: 'fix',
     items: [
      'Ticking off a study session is quicker on phones when you have a lot of assignments.']},
    {date: '2026-12-24', version: '2.196.1', title: 'Forkful: the Ranked switch fits sideways', kind: 'fix',
     tags: ['Forkful'], items: [
      'Pick Ranked or Unranked with your phone on its side',
      'How to play now covers every goal, up to mate in 4']},
    {date: '2026-12-24', version: '2.196', title: 'Updraft: play with a controller', kind: 'feature',
     tags: ['Updraft'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.195.4', title: 'Thereabouts: see why a guess was refused', kind: 'fix',
     tags: ['Thereabouts'], items: [
      'On a phone held sideways, the reason now moves into view under your guess']},
    {date: '2026-12-24', version: '2.195.3', title: 'Asteroid Run: a level map you can read on phones', kind: 'fix',
     tags: ['Asteroid Run'], items: [
      'With the phone upright, zone names on the level map no longer cover each other or the levels.']},
    {date: '2026-12-24', version: '2.195.2', title: 'Word puzzles: Enter does what it says', kind: 'fix',
     tags: ['Quartets', 'Crosslet', 'Sleight'], items: [
      'After you click Unlimited, How to play or Statistics, Enter submits your answer again instead of pressing that button a second time.',
      'Crosslet on a phone: the grid no longer opens on top of the clue and the letter keys, and on its side nothing hides under the top bar.',
      'Quartets on a phone: scroll down to the Leaderboard button when a puzzle is over.']},
    {date: '2026-12-24', version: '2.195.1', title: 'Flip Rider: the menu fits small phones', kind: 'fix',
     tags: ['Flip Rider'], items: [
      'On small phones, Daily run, Challenges and Track editor no longer stick out past the edge of the screen.']},
    {date: '2026-12-24', version: '2.195', title: 'Tumble Trials: play with a controller', kind: 'feature',
     tags: ['Tumble Trials'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.194.5', title: 'Rimshot: Rematch is right there on a sideways phone', kind: 'fix',
     tags: ['Rimshot'], items: [
      'On small phones held sideways, the results now show the score, the stats and every button without scrolling.']},
    {date: '2026-12-24', version: '2.194.4', title: 'Spire: the first hints no longer cover your climber', kind: 'fix',
     tags: ['Spire'], items: [
      'With the phone upright, the opening hints now sit at the top, so you can see your feet and where to land.',
      'Your dot on the height bar stays under the Pause card.']},
    {date: '2026-12-24', version: '2.194.3', title: 'Geometry Run: the level editor\'s buttons are all reachable on phones', kind: 'fix',
     tags: ['Geometry Run'], items: [
      'With the phone upright, the zoom buttons no longer cover Share code: they moved above the pieces.',
      'With the phone sideways, the first levels and their Play buttons show as soon as you open the game.']},
    {date: '2026-12-24', version: '2.194.2', title: 'Rampline: words that match your phone\'s buttons', kind: 'fix',
     tags: ['Rampline'], items: [
      'On phones, the track builder and the results screen no longer tell you to press keyboard keys.',
      'Track builder messages no longer cover the buttons at the top.']},
    {date: '2026-12-24', version: '2.194.1', title: 'Small links are easier to tap on phones', kind: 'fix',
     items: [
      'Guide links, Project Daedalus\'s contents list and Canvas Wrapped\'s bottom links take a tap a little above or below the words.',
      'The sliders in Harvest Steps are easier to grab with a finger.']},
    {date: '2026-12-24', version: '2.194', title: 'Bed Battles: play with a controller', kind: 'feature',
     tags: ['Bed Battles'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.193', title: 'Docket and Prompted work with no internet', kind: 'feature',
     items: [
      'Open Docket or Prompted once, and they open again on that device with no signal. Tasks and essays you add there are kept.',
      'Canvas Wrapped\'s sample, Harvest Steps and Project Daedalus open without internet too.']},
    {date: '2026-12-24', version: '2.192', title: 'Sky Duel: play with a controller', kind: 'feature',
     tags: ['Sky Duel'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.191.4', title: 'Putt Putt: your score is easy to read on small phones', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'Your score against par now sits beside the hole\'s name instead of hiding under the Card button.',
      'On a phone, the menu button asks before it drops a round you have started.',
      'Quick match and Play in room now show what they are doing on a sideways phone.']},
    {date: '2026-12-24', version: '2.191.3', title: 'Stackfall: see what every button does on your phone', kind: 'fix',
     tags: ['Stackfall'], items: [
      'Controls now shows the buttons on your screen: move, turn, drop and hold',
      'How to play opens at the start, ready to read']},
    {date: '2026-12-24', version: '2.191.2', title: 'Sudoku: read the whole hint on your phone', kind: 'fix',
     tags: ['Sudoku'], items: [
      'Everyday hints now show the full reason at a glance',
      'Solve one sideways and your time, the levels and the buttons all stay on the screen']},
    {date: '2026-12-24', version: '2.191.1', title: 'Trivium opens faster on slow phones', kind: 'fix',
     tags: ['Trivium'], items: [
      'The menu shows right away on a slow connection instead of a blank screen',
      'Tap Play today\'s ten while it loads and it starts as soon as it\'s ready']},
    {date: '2026-12-24', version: '2.191', title: 'Backrooms 1v1–4v4: play with a controller', kind: 'feature',
     tags: ['Backrooms 1v1–4v4'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.190', title: 'Blockstorm: play with a controller', kind: 'feature',
     tags: ['Blockstorm'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.189.4', title: 'Pitchside: How to play now names the phone buttons', kind: 'fix',
     tags: ['Pitchside'], items: [
      'On a phone, How to play explains PASS, THRU, SHOOT and the rest instead of keyboard keys.',
      'Pausing no longer leaves a FREE KICK or KICK OFF sign behind the menu.']},
    {date: '2026-12-24', version: '2.189.3', title: 'Boostball: cleaner cars and boost in your team\'s colour', kind: 'fix',
     tags: ['Boostball'], items: [
      'Boost flames and trails now show the team\'s colour instead of white, so you can tell who is coming.',
      'Wheels look right from both sides of the car, and no parts flicker.',
      'Other players\' front wheels turn when they steer.']},
    {date: '2026-12-24', version: '2.189.2', title: 'Quizstream: the room screen fits on phones', kind: 'fix',
     tags: ['Quizstream'], items: [
      'On an upright phone you can see the whole room code, not just its first letter.',
      'If the game can\'t connect, it no longer tells you to play a Practice that Quizstream doesn\'t have.']},
    {date: '2026-12-24', version: '2.189.1', title: 'Boxed: easier to play on a phone', kind: 'fix',
     tags: ['Boxed'], items: [
      'Every new problem opens at the top, ready to read',
      'Type an AIME answer and Check stays in view above the keyboard, or just press Enter']},
    {date: '2026-12-24', version: '2.189', title: 'Shell Crackers: play with a controller', kind: 'feature',
     tags: ['Shell Crackers'], items: [
      'Plug in an Xbox, PlayStation or Nintendo controller and play, menus included',
      'The pause menu lists every button by the name on your own controller',
      'On phones, a thumb that lands just beside the stick still moves you',
      'Keys no longer stick after a Cmd shortcut on a Mac']},
    {date: '2026-12-24', version: '2.188.63', title: 'See both languages on the switch', kind: 'fix',
     tags: ['Phones'], items: [
      'In Asteroid Run, Sloped and Updraft the ES button on the language switch was there but couldn\'t be seen. Now it can.']},
    {date: '2026-12-24', version: '2.188.62', title: 'About and Contact fit very narrow phones', kind: 'fix',
     items: [
      'The two pages no longer slide sideways on a folding phone\'s outer screen, and two button labels are a little easier to read.']},
    {date: '2026-12-24', version: '2.188.61', title: 'Shell Crackers: a clearer screen on phones', kind: 'fix',
     tags: ['Shell Crackers'], items: [
      'The Controls list now shows your touch buttons instead of keyboard keys.',
      'Held sideways, the kill feed stays clear of Reload and Bomb, and Play again is in view after a match.']},
    {date: '2026-12-24', version: '2.188.60', title: 'Rumble Karts: a tidier screen on phones', kind: 'fix',
     tags: ['Rumble Karts'], items: [
      'The round-over card now fits a phone held either way, with nothing on top of it, and you can leave from it.',
      'Messages, weapon tips and wreck news no longer cover each other or the clock.']},
    {date: '2026-12-24', version: '2.188.59', title: 'The games page opens smoother on phones', kind: 'fix',
     items: [
      'What\'s new and the rows of games do less work while the page opens, so it stops freezing sooner and your first taps get through.']},
    {date: '2026-12-24', version: '2.188.58', title: 'Boostball: a clearer match screen on phones', kind: 'fix',
     tags: ['Boostball'], items: [
      'The goal and save messages no longer cover the score or the clock.',
      'Sideways, the Boost button no longer covers how much boost you have left.',
      'The MVP tag in the results and longer room codes fit on upright phones.']},
    {date: '2026-12-24', version: '2.188.57', title: 'Scrolling past a slider no longer changes it on phones', kind: 'fix',
     tags: ['All games'], items: [
      'Swipe a menu from the sensitivity or volume slider and your setting stays the same']},
    {date: '2026-12-24', version: '2.188.56', title: 'Sky Duel: a clearer cockpit and scores on phones', kind: 'fix',
     tags: ['Sky Duel'], items: [
      'Upright cockpit view keeps your hull, boost and guns in sight',
      'Sideways, the scores, status box and Fly again button are no longer hidden or covered',
      'Tap Missile too early and the game tells you why it won\'t launch']},
    {date: '2026-12-24', version: '2.188.55', title: 'Mainstream: quicker to appear, easier to type sideways', kind: 'fix',
     tags: ['Mainstream'], items: [
      'The game shows up right away while the prompts load',
      'Turn your phone sideways and the prompt, the clock and your answer all fit above the keyboard']},
    {date: '2026-12-24', version: '2.188.54', title: 'Backrooms Escape: read every message on your phone', kind: 'fix',
     tags: ['Backrooms Escape'], items: [
      'The tape\'s note no longer covers big messages like the exit unlocking',
      'Listen points to the next tape without hiding your light bar',
      'Hold your phone sideways and Enter is right there']},
    {date: '2026-12-24', version: '2.188.53', title: 'Leaf Sweep: the bin and the shed work better on phones', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Empty your sack at any bin, even right beside a locked gate',
      'The shed keeps its order while you buy, so a second tap buys the same thing',
      'Close stays in reach and garden names on the map are easier to read']},
    {date: '2026-12-24', version: '2.188.52', title: 'Deepword: “Did you mean” stays in view while you type', kind: 'fix',
     tags: ['Deepword'], items: [
      'Play sideways and the prompt, your answer and any suggestion all fit above the keyboard',
      'Upright, your depth and points stay readable with the keyboard open']},
    {date: '2026-12-24', version: '2.188.51', title: 'Tumble Trials: see your bean at the start', kind: 'fix',
     tags: ['Tumble Trials'], items: [
      'The start arch no longer blocks the view on upright phones when you start from the back rows.']},
    {date: '2026-12-24', version: '2.188.50', title: 'Yardstick: see what to resize on small phones', kind: 'fix',
     tags: ['Yardstick'], items: [
      'The yellow card that names the shape stays above the slider with your phone sideways.']},
    {date: '2026-12-24', version: '2.188.49', title: 'Glidepuck: pick Expert with your phone sideways', kind: 'fix',
     tags: ['Glidepuck'], items: [
      'All four bot levels fit on the button row now. Expert used to be cut off.']},
    {date: '2026-12-24', version: '2.188.48', title: 'Blitzline: see your receivers on a sideways phone', kind: 'fix',
     tags: ['Blitzline'], items: [
      'The passing tip moved to the bottom edge, so you can see who is open.',
      'Play again is in view as soon as the game ends.']},
    {date: '2026-12-24', version: '2.188.47', title: 'The home page uses less data', kind: 'fix',
     items: [
      'Project pictures load when you scroll to them, so tapping straight through to the games no longer downloads all of them first.']},
    {date: '2026-12-24', version: '2.188.46', title: 'Slipstream: a clear view of your car on phones', kind: 'fix',
     tags: ['Slipstream'], items: [
      'The speed panel no longer sits on top of your car when you play upright.',
      'The start lights, ghost time and steering tip each have their own spot.',
      'Start race stays in reach, and the controls list shows your touch buttons.']},
    {date: '2026-12-24', version: '2.188.45', title: 'Lokop: tournaments you can always play on a phone', kind: 'fix',
     tags: ['Lokop'], items: [
      'A tournament on a phone is now you against the bots, so you never get stuck in a match nobody can control',
      'Pause shows what each button on your screen does',
      'Turn your phone sideways and every way to play is right there on the menu']},
    {date: '2026-12-24', version: '2.188.44', title: 'Golf Tour: your phone now talks you through the swing', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'Every swing and putt tells you when to tap: start, power at the gold mark, strike on the white line',
      'Hold your phone upright and the ball stands clear above the caddie\'s advice',
      'Tee off and Play this again stay in sight, and the title fits a sideways phone']},
    {date: '2026-12-24', version: '2.188.43', title: 'The games page uses less data on phones', kind: 'fix',
     items: [
      'Opening it now loads less than half as much in pictures. The rest load as you get near the games, so switching tabs is still instant.']},
    {date: '2026-12-24', version: '2.188.42', title: 'Flood Crew is clearer on phones', kind: 'fix',
     tags: ['Flood Crew'], items: [
      'Instructions no longer cover what the buttons do',
      'Use now works at the depot, and tells you where to go',
      'Go, Done and Leave the job stay on screen with your phone sideways']},
    {date: '2026-12-24', version: '2.188.41', title: 'Puffer Party: see the category while you type', kind: 'fix',
     tags: ['Puffer Party'], items: [
      'Hold your phone sideways and the category, your air and the answer box all stay above the keyboard.',
      'Rematch stays in view under a long result list.']},
    {date: '2026-12-24', version: '2.188.40', title: 'Smash Dudes: no more fighting behind the buttons', kind: 'fix',
     tags: ['Smash Dudes'], items: [
      'Hold your phone sideways and the camera now keeps the fight between your thumbs, even at the edge of the stage',
      'How to play on a phone now explains the buttons on your screen, not keyboard keys']},
    {date: '2026-12-24', version: '2.188.39', title: 'The way back is easier to tap', kind: 'fix',
     items: [
      'On phones, the small Home and Productivity links above a page\'s title now react to a tap anywhere near them.']},
    {date: '2026-12-24', version: '2.188.38', title: 'Chromaflage: the paint tools are up front on phones', kind: 'fix',
     tags: ['Chromaflage'], items: [
      'Brush, Pick, Fill all and Undo now sit at the top of the Paint studio, so you can match a wall before time runs out.',
      'Play again stays in reach on a sideways phone, and Controls lists the touch buttons.',
      'Connection messages scroll into view instead of hiding below the screen.']},
    {date: '2026-12-24', version: '2.188.37', title: 'Props vs Hunters: you can read the scores again', kind: 'fix',
     tags: ['Props vs Hunters'], items: [
      'Names, finds and points on the Scores panel are dark on cream, on phones and computers.',
      'Play again stays in reach on a sideways phone, and connection messages scroll into view.']},
    {date: '2026-12-24', version: '2.188.36', title: 'Showdown: every card can be read at the showdown', kind: 'fix',
     tags: ['Showdown'], items: [
      'Cards at the top of the table no longer hide behind the name plates.',
      'On phones the coach is a slim strip that stays off your cards.']},
    {date: '2026-12-24', version: '2.188.35', title: 'Every game, one tap from the Games page', kind: 'fix',
     items: [
      'The Games page in the menu has a See every game button now, so the daily puzzles, word games and number games are one tap away. Searching there for a game it doesn\'t list no longer leaves you stuck.']},
    {date: '2026-12-24', version: '2.188.34', title: 'Tower Defense: see what a tower does before you buy', kind: 'fix',
     tags: ['Tower Defense'], items: [
      'On a phone, tap a tower to see its name and what it hits before you spend any gold.',
      'Bigger buttons on the pause and end screens.']},
    {date: '2026-12-24', version: '2.188.33', title: 'Hype Cycle Exchange: see why a trade was refused', kind: 'fix',
     tags: ['Hype Cycle Exchange'], items: [
      'On a phone, the reason now shows right under the Buy or Sell button you tapped',
      'Joining a class game on a phone opens at the top, with the news and the tabs in view']},
    {date: '2026-12-24', version: '2.188.32', title: 'Trivium: the whole question fits on a phone', kind: 'fix',
     tags: ['Trivium'], items: [
      'Played sideways, the question, all four answers and the Next button now fit on one screen.',
      'After each answer the page moves to the result and the fact by itself.']},
    {date: '2026-12-24', version: '2.188.31', title: 'Hotspot: the guess box stays in view on phones', kind: 'fix',
     tags: ['Hotspot'], items: [
      'Using your phone\'s own keyboard (the abc key) now keeps the guess box, your guesses and the country names in view.',
      'Every key fits on small phones held sideways.']},
    {date: '2026-12-24', version: '2.188.30', title: 'Slither Snake gets a pause button on phones', kind: 'fix',
     tags: ['Slither Snake'], items: [
      'Pause, leave or copy the invite link while you play, without crashing first',
      'A quick hint shows how to steer and boost by touch',
      'If Quick match can\'t connect, the message now shows on screen']},
    {date: '2026-12-24', version: '2.188.29', title: 'Daedalus is easier to use on phones', kind: 'fix',
     items: [
      'The workbench\'s part buttons, sliders and lists are bigger, so you hit the one you meant, and an iPhone no longer zooms in when you open a list.']},
    {date: '2026-12-24', version: '2.188.28', title: 'Nearword: every key fits on a sideways phone', kind: 'fix',
     tags: ['Nearword'], items: [
      'Played sideways, all three rows of letters are on the screen again.',
      'Using your phone\'s own keyboard (the abc key) now keeps the guess box and your last guess in view.']},
    {date: '2026-12-24', version: '2.188.27', title: 'Scribble Live: see the drawing while you type', kind: 'fix',
     tags: ['Scribble Live'], items: [
      'The picture, the guess box and Send all stay in view with your phone\'s keyboard open.',
      'Bigger colour swatches and a one-screen start menu when you play sideways.']},
    {date: '2026-12-24', version: '2.188.26', title: 'Dark Splash: easier to play on a phone', kind: 'fix',
     tags: ['Dark Splash'], items: [
      'The walking stick is always on screen, and you start facing the glowing ring.',
      'The final keypad fits a sideways phone and shows the numbers you collected.',
      'Signs name your buttons instead of keyboard keys.']},
    {date: '2026-12-24', version: '2.188.25', title: 'Backrooms 1v1–4v4: menus fit a sideways phone', kind: 'fix',
     tags: ['Backrooms 1v1–4v4'], items: [
      'Quick match and Practice are on the first screen when you hold your phone sideways.',
      'Rematch and Menu are in view as soon as a match ends.']},
    {date: '2026-12-24', version: '2.188.24', title: 'Guess an address and it opens', kind: 'fix',
     items: [
      'Type ascoding11.com/games for the games, /puzzles for today\'s puzzles, /planner for Docket or /college for Prompted. They used to open the wrong page or none at all.']},
    {date: '2026-12-24', version: '2.188.23', title: 'Clear boards on phones', kind: 'fix',
     tags: ['Puzzles'], items: [
      'The Leaderboard and Ranked buttons moved into the menu in 2048, Gridpop, Melon Merge and Stackfall. They used to cover tiles and the Play button.']},
    {date: '2026-12-24', version: '2.188.22', title: 'Blockstorm: phone controls stay on screen through the scope', kind: 'fix',
     tags: ['Blockstorm'], items: [
      'Aim the sniper on a phone and Fire, Aim, the stick and Pause stay on top of the black scope.',
      'Held sideways, Quick match is on the first screen and Play again is in view after a match.',
      'Capture the flag no longer reads Capture the Aag.']},
    {date: '2026-12-24', version: '2.188.21', title: 'Small text is easier to read', kind: 'fix',
     items: [
      'Small grey text is clearer on the games pages, Daily Puzzles and the home page, most of all on winter\'s light blue background.']},
    {date: '2026-12-24', version: '2.188.20', title: 'Stringwatch: light and shutter with two thumbs', kind: 'fix',
     tags: ['Stringwatch'], items: [
      'Hold Light with one thumb and slam the shutter with the other. The second tap used to be ignored.',
      'Your power stays in view while you check the cameras sideways.']},
    {date: '2026-12-24', version: '2.188.19', title: 'Long Hunt: the scope settles after every shot', kind: 'fix',
     tags: ['Long Hunt'], items: [
      'On slower phones the scope could swing off into the sky after you fired. Now it settles.',
      'Next hunt is in view as soon as you win with your phone held sideways.']},
    {date: '2026-12-24', version: '2.188.18', title: 'Deepword: look-alike names don\'t get mixed up', kind: 'fix',
     tags: ['Deepword'], items: [
      'Australia no longer counts as Austria, and Iceland no longer counts as Ireland.',
      'The same goes for about 90 other mix-ups, like basketball for baseball and Frozen for Frozen 2.',
      'Real typos still count, so "germny" is still Germany.']},
    {date: '2026-12-24', version: '2.188.17', title: 'Tap Play before a game has loaded', kind: 'fix',
     tags: ['Phones'], items: [
      'On a slow connection, a tap on a game\'s menu now counts while it loads, and the game starts as soon as it can.',
      'Works in 28 of the bigger games, from Slipstream to Deepword.']},
    {date: '2026-12-24', version: '2.188.16', title: 'Harvest Steps opens faster on phones', kind: 'fix',
     link: {text: 'Open Harvest Steps', href: '/harvest-steps/'}, items: [
      'The Harvest Steps workbench shows its first screen in about half a second on a slow connection, down from 1.3 seconds.',
      'The 3D view rests while it\'s scrolled off your screen, which saves battery.']},
    {date: '2026-12-24', version: '2.188.15', title: 'Replays no longer cover Play again on phones', kind: 'fix',
     tags: ['Phones'], items: [
      'In Boostball, Battle Royale and Slipstream your replay now waits behind a small note at the top. Tap it to watch or share the clip.',
      'The note goes away when your next match starts, and the clip stays in My replays.']},
    {date: '2026-12-24', version: '2.188.14', title: 'Battle Royale: the big map opens on phones', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Tap the small map to see the whole island with every place name, then tap again to close it.',
      'Scrolling the menu past a slider no longer changes your aim speed.']},
    {date: '2026-12-24', version: '2.188.13', title: 'The games page opens smoother on phones', kind: 'fix',
     items: [
      'The page freezes for about a quarter less time while it opens on a slower phone, so your first scroll or tap answers sooner.',
      'The row of game types no longer fades its last tab when every tab already fits.']},
    {date: '2026-12-24', version: '2.188.12', title: 'Game sound comes back after you leave the app', kind: 'fix',
     tags: ['Phones'], items: [
      'Answer a message or lock your phone in the middle of a game: the sound is there again when you come back.',
      'Works in every game with sound, with no need to reload.']},
    {date: '2026-12-24', version: '2.188.11', title: 'Bed Battles: the walking stick works on phones', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Push the stick and keep walking. It used to let go after one step.']},
    {date: '2026-12-24', version: '2.188.10', title: 'Start Canvas Wrapped from your phone', kind: 'fix',
     link: {text: 'Open Canvas Wrapped', href: '/canvas-wrapped/'}, items: [
      'Found Canvas Wrapped on your phone? A new button sends the link to your computer, where you make your story.']},
    {date: '2026-12-24', version: '2.188.9', title: 'Easier taps on the main pages', kind: 'fix',
     items: [
      'The logo, the home page\'s See all links and the close button on tips are now easy to hit with a thumb.',
      'The small grey words on the home page are darker in Light, so they\'re easier to read.']},
    {date: '2026-12-24', version: '2.188.8', title: 'Straight to the games on your phone', kind: 'fix',
     items: [
      'Tap the new Games button at the top of the phone page to jump right to the search and the game covers.']},
    {date: '2026-12-24', version: '2.188.7', title: 'Daily Puzzles tell you the whole story', kind: 'fix',
     items: [
      'Every puzzle\'s description on the Daily Puzzles page now shows in full instead of trailing off.',
      'The links at the bottom of the main pages are easier to tap on a phone.']},
    {date: '2026-12-24', version: '2.188.6', title: 'Docket makes sense on a phone now', kind: 'fix',
     link: {text: 'Open Docket', href: '/docket/'}, items: [
      'On a phone or tablet, Docket starts with the Canvas calendar link, the way that works without a bookmarks bar.',
      'All four ways to add work fit on the screen, and the seven weekday buttons stay on one line with your phone sideways.']},
    {date: '2026-12-24', version: '2.188.5', title: 'A tidier menu, with Games on every page', kind: 'fix',
     items: [
      'Games is now in the menu on every main page, so you can get back to playing from anywhere.',
      'With your phone sideways or on a tablet, the menu sits neatly in two rows instead of breaking apart.']},
    {date: '2026-12-24', version: '2.188.4', title: 'Prompted and Docket are easier to use on a phone', kind: 'fix',
     link: {text: 'Open Prompted', href: '/prompted/'}, items: [
      'Prompted: adding schools works with your phone sideways. The search box used to cover the whole list.',
      'Tapping into a box to type no longer zooms the page in on iPhones, in Prompted, Docket, Your school and the Online list.']},
    {date: '2026-12-24', version: '2.188.3', title: 'Canvas Wrapped fits your phone, both ways up', kind: 'fix',
     link: {text: 'Open Canvas Wrapped', href: '/canvas-wrapped/'}, items: [
      'Every slide fits on the screen, upright or sideways, and Back and Next no longer sit on top of your numbers.',
      'Turn your phone sideways and each slide puts the words on the left and the chart on the right.']},
    {date: '2026-12-24', version: '2.188.2', title: 'The games page holds still while it loads', kind: 'fix',
     items: [
      'Buttons and games no longer slide down the screen just as you go to tap them.',
      'The winter colors are there from the start instead of popping in a few seconds later.']},
    {date: '2026-12-24', version: '2.188.1', title: 'The games page loads faster', kind: 'fix',
     items: [
      'The games page downloads about half of what it used to, so it\'s ready much sooner on slow phone data.',
      'The New and Favorites tabs now wait to load their pictures until you open them.']},
    {date: '2026-12-24', version: '2.188', title: 'Deepword: 480,000 more answers count', kind: 'feature',
     cover: 'Answers for new prompts', tags: ['Deepword'], items: [
      'About 480,000 more right answers, mostly for the 2,000 new prompts, from winter sports gear to Texas wildlife.',
      '2,032 prompts now take 800 or more answers, up from 1,314.',
      'New answers are rare picks, so they score as deep dives.']},
    {date: '2026-12-24', version: '2.187.4', title: 'Every game has its own web address', kind: 'fix',
     tags: ['Site'], items: [
      'Open a game and the address bar shows its own address, like ascoding11.com/slipstream. Send it to a friend and the game opens straight away.',
      'Reload the page and you\'re back in the same game, and bookmarks open the game you saved.',
      'Archived games have their own addresses too.']},
    {date: '2026-12-24', version: '2.187.3', title: 'Games run smoother from the Back Room', kind: 'fix',
     tags: ['Back Room'], items: [
      'The Back Room now rests while a game is open, so your computer only has to run the game.',
      '3D games now help very slow computers too: if one is really choppy, it draws a softer picture to catch up.',
      'The snow behind the games goes easier on computers that struggle with it.']},
    {date: '2026-12-24', version: '2.187.2', title: 'Battle Royale: hear where the shots come from', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Shots, building and reloads now come from the left or right, so you can tell where a fight is.',
      'Anything far away or behind you sounds duller.',
      'Set your own sound volume in the menu or while paused, all the way down to silent.',
      'Each shot sounds a little different, and big fights stay clear.']},
    {date: '2026-12-24', version: '2.187.1', title: 'Boostball: Comet, Viper and Brick get their cleaner look back', kind: 'fix',
     cover: 'Cleaner cars', tags: ['Boostball'], items: [
      'Comet, Viper and Brick have their smooth, rounded shapes again.',
      'They drive and hit exactly as before.']},
    {date: '2026-12-23', version: '2.187', title: 'Canvas Wrapped: your school year, played back', kind: 'feature',
     items: [
      'See your top courses, your peak hour and your closest call before a deadline, from your own Canvas.',
      'Find out what kind of student you are, then save a picture to share.']},
    {date: '2026-12-23', version: '2.186.1', title: 'Trailer: ivy climbs Nassau Hall', kind: 'fix',
     tags: ['Home page'], items: [
      'The trailer\'s Nassau Hall now wears the same green ivy as the Princeton you can walk around in Explore, climbing between its windows.',
      'The trailer\'s picture on the home page is a new still, with the tiger at full gallop.']},
    {date: '2026-12-23', version: '2.186', title: 'Deepword: a darker, sharper sea', kind: 'feature',
     cover: 'Into darker water', tags: ['Deepword'], items: [
      'The sea is darker and drawn in much finer pixels, with a depth ruler down the side.',
      'Your answer stays on screen until you press Next.',
      'No more checkmark while you type: send your answer to find out if it counts.',
      'New art for all six creatures, and a new dive log on the results.']},
    {date: '2026-12-23', version: '2.185.1', title: 'Trailer: the tiger gallops like a real one', kind: 'fix',
     tags: ['Home page'], items: [
      'The tiger\'s run in the trailer is rebuilt from a real gallop: four paws landing one after another, a back that folds and stretches, a level head and a trailing tail.',
      'Its paws now stay put where they land, and its fast legs blur the way they do on film.']},
    {date: '2026-12-23', version: '2.185', title: 'Explore: ivy on Princeton\'s walls', kind: 'feature',
     tags: ['Explore'], link: {text: 'Go to Princeton', href: '/explore/princeton/'}, items: [
      'Nassau Hall, East Pyne and four more Princeton buildings now wear the ivy they have in real life.',
      'Visit East Pyne in autumn: its ivy turns bright red. Switch the season and the leaves change with it.',
      'East Pyne\'s west archway is open now, so you can walk through to the courtyard.']},
    {date: '2026-12-23', version: '2.184', title: 'Explore: walk into the Colosseum', kind: 'feature',
     tags: ['Explore'], link: {text: 'Go to the Colosseum', href: '/explore/colosseum/'}, items: [
      'Come in through one of the 80 gates and stand on the arena floor, where the gladiators stood.',
      'Take the steel stair down into the tunnels where lions and scenery waited for their turn.',
      'Ride the lift to the top terrace, 113 feet up, and look down on all of it.',
      'Outside, walk under the arches of Constantine and Titus and down the old road to the Forum.',
      'Stay until dark, when every arch lights up. 24 sights, each with its story, and a tour that flies you to all of them.']},
    {date: '2026-12-23', version: '2.183', title: 'Explore: step inside the Taj Mahal', kind: 'feature',
     tags: ['Explore'], link: {text: 'Go to the Taj Mahal', href: '/explore/taj-mahal/'}, items: [
      'See the Taj Mahal the way it was meant to be seen: framed in the dark doorway of the Great Gate.',
      'Climb to the marble platform and go inside, past the screen of carved marble to the two stone chests in the middle.',
      'Find the 569 prayer mats set into the floor of the mosque, and its twin on the other side.',
      'Cross the river to the Moonlight Garden and watch the tomb change color from dawn to dusk.',
      '20 sights, each with its story, and a tour that flies you to all of them.']},
    {date: '2026-12-23', version: '2.182.1', title: 'Home page: the trailer waits for you', kind: 'fix',
     tags: ['Home page'], items: [
      'The trailer no longer plays by itself when you open the home page.',
      'Find it near the bottom, under Games, and press it to watch with sound.']},
    {date: '2026-12-23', version: '2.182', title: 'Explore: walk into the Great Pyramid', kind: 'feature',
     tags: ['Explore'], link: {text: 'Go to the pyramids', href: '/explore/giza/'}, items: [
      'Walk the plateau of Giza, with nine pyramids laid block by block and more than 600 tombs in their rows.',
      'Go inside the Great Pyramid: squeeze up the low passage, climb the Grand Gallery and stand in the King’s Chamber.',
      'Stand between the paws of the Sphinx and read what a prince’s dream had carved there.',
      'Come back after dark, when floodlights come on over the stones and Cairo lights up on the horizon.',
      'Trees in every place look better too: leaves no longer tear as you walk past.']},
    {date: '2026-12-23', version: '2.181', title: 'Explore: climb the Eiffel Tower, girder by girder', kind: 'feature',
     tags: ['Explore'], link: {text: 'Climb the tower', href: '/explore/eiffel-tower/'}, items: [
      'Take the stairs up the south leg on foot, or ride the lift to all three floors and look down through the glass one.',
      'Find Gustave Eiffel’s own room at the very top, with him and Thomas Edison still sitting in it.',
      'See the rooftops of Paris out to the horizon, and pick out Notre-Dame, the Arc de Triomphe and Sacré-Cœur.',
      'Cross the Seine to the Trocadéro, where twenty water cannons fire at the tower. Then come back at sunset.']},
    {date: '2026-12-23', version: '2.180', title: 'Explore: stand on the Statue of Liberty’s torch', kind: 'feature',
     tags: ['Explore'], link: {text: 'Climb the statue', href: '/explore/statue-of-liberty/'}, items: [
      'Go up to the torch, closed to visitors since 1916, and look out over all of New York Harbor.',
      'Stand inside the crown and look through its 25 windows.',
      'Walk all of Liberty Island: the star fort, the museum with the first torch, and the grass on its roof.',
      'Watch the ferries cross to Manhattan, or come back after dark when 11,000 buildings light up across the water.']},
    {date: '2026-12-23', version: '2.179', title: 'Explore: walk the National Mall in 3D', kind: 'feature',
     tags: ['Explore'], link: {text: 'Walk the National Mall', href: '/explore/national-mall/'}, items: [
      'Climb the steps of the Lincoln Memorial, go inside and stand in front of the statue.',
      'Find 16 sights, from the Washington Monument to Einstein on his bench, or take the tour that flies you to all of them.',
      'Visit in spring and 948 cherry trees are in blossom round the water.',
      'Come back after dark, when the memorials are lit up and mirrored in the pool.',
      'Sunsets at Princeton and UChicago look smoother too.']},
    {date: '2026-12-23', version: '2.178', title: 'Intro film: a real tiger, a narrator you can hear, and music', kind: 'feature',
     tags: ['Home page'], link: {text: 'Watch the intro', href: '/intro/'}, items: [
      'The tiger in the intro film is now a realistic one with fur, running past Nassau Hall, through the arch and into the logo.',
      'The film has a soundtrack: a narrator, an orchestra, wings and paws.',
      'It plays with sound on iPhone, even with the silent switch on. Press Replay intro on the home page, or Turn sound on in the film.',
      'It is a video now, so it plays on Chromebooks and older phones that could not draw it before.',
      'The new cut plays once for everyone.']},
    {date: '2026-12-23', version: '2.177.3', title: 'Boostball\'s menu is ready to click sooner', kind: 'fix',
     tags: ['Boostball'], items: [
      'The menu no longer freezes for up to a second while the arena gets ready behind it.']},
    {date: '2026-12-23', version: '2.177.2', title: 'Blitzline: more points, fewer interceptions', kind: 'fix',
     tags: ['Blitzline'], items: [
      'More drives end in points: short games now average about 13 points, up from 10, and fewer go to overtime.',
      'The computer intercepts about half as many of your throws, and its runners gain real yards now, so watch the run.',
      'Kickoff touchbacks come out to the 35, like in the pros, and both teams start hurrying earlier before halftime.']},
    {date: '2026-12-23', version: '2.177.1', title: 'Phones: the Leaderboard strip stops covering menu buttons', kind: 'fix',
     items: [
      'In 37 games, the Leaderboard and Ranked strip sat on top of menu buttons on phones. It is now one small round button in the corner.',
      'To switch between Ranked and Unranked on a phone, scroll to the end of the menu.']},
    {date: '2026-12-23', version: '2.177', title: 'Explore: walk around the University of Chicago in 3D', kind: 'feature',
     tags: ['Explore'], link: {text: 'Walk around UChicago', href: '/explore/chicago/'}, items: [
      'The second real place to explore: about 800 buildings and 4,700 trees, each where it really stands.',
      '21 sights to find, from the gargoyles of Cobb Gate to Robie House and the spot of the first nuclear chain reaction.',
      'Princeton looks better too: tree trunks and statues catch the light properly, and picking a sight on the map always shows its own story.']},
    {date: '2026-12-23', version: '2.176', title: 'Deepword: a year of new questions', kind: 'feature',
     cover: 'A year of questions', tags: ['Deepword'], items: [
      '2,052 new questions, so no Daily Dive question comes back in all of 2027.',
      'Most open questions take hundreds of right answers, and 746 of the new ones take 1,000 or more.',
      'Special dates get up to three questions that fit the day. The rest are for everyone.']},
    {date: '2026-12-23', version: '2.175.3', title: 'Intro film: a bigger, heavier tiger', kind: 'fix',
     items: [
      'The tiger in the intro film is rebuilt: a broad head, thick neck, deep chest and heavy paws.',
      'It now runs larger than life and close to the camera at Nassau Hall, Blair Arch and the logo.',
      'Press Replay intro on the home page to see it.']},
    {date: '2026-12-23', version: '2.175.2', title: 'Intro film: the narrator now speaks on iPhone', kind: 'fix',
     items: [
      'Pressing Sound in the intro film now starts the narrator\'s voice on iPhone and iPad, where it used to stay silent.',
      'If your phone is on silent, switch that off to hear it.']},
    {date: '2026-12-23', version: '2.175.1', title: 'Explore: Princeton\'s buildings now show on more phones', kind: 'fix',
     tags: ['Explore', '3D'], items: [
      'Some Android phones could leave the buildings out. They now draw the whole campus.']},
    {date: '2026-12-23', version: '2.175', title: 'Explore: walk around Princeton in 3D', kind: 'feature',
     tags: ['Explore', '3D'], link: {text: 'Walk around Princeton', href: '/explore/princeton/'}, items: [
      'Walk, run or fly around the real campus, with every building where it truly stands.',
      'Find 18 sights, from the bronze tigers to Blair Arch, or let the tour fly you to them all.',
      'Pick any hour and the season, then take a photo.']},
    {date: '2026-12-23', version: '2.174', title: 'Intro film: a tiger, a phoenix and a narrator', kind: 'feature',
     tags: ['Home page'], link: {text: 'Watch the intro', href: '/intro/'}, items: [
      'A phoenix now flies through the Chicago shots, and a tiger runs across Princeton and up through the arch.',
      'At the end they both run into the ASCoding logo and it lights up, one half each.',
      'The film is narrated: the lines show on screen, and the Sound button turns on a voice.',
      'A new Replay intro button on the home page plays it again whenever you like.',
      'The new cut plays once for everyone, even if you saw the first one.']},
    {date: '2026-12-23', version: '2.173', title: 'Leaderboards: a new Schools board', kind: 'feature',
     items: [
      'A new Schools tab on the Leaderboards ranks every school by its players\' miles, this week or all time.',
      'Sort by total miles or by the average per player, so small schools can compete too.',
      'Pick your school to count for it. Other players can see your pick; one you made before this board opened stays private until you press Show my school.']},
    {date: '2026-12-23', version: '2.172', title: 'Sumo Duel: all six wrestlers redrawn', kind: 'feature',
     cover: 'Redrawn wrestlers', tags: ['Sumo Duel'], items: [
      'Both feet on the floor, real arms, and belts that wrap all the way round.',
      'Heads no longer flick behind the body when a wrestler makes a small turn.',
      'Everyone fits in their card on the pick screen. Weights, power and speed are the same.']},
    {date: '2026-12-23', version: '2.171.1', title: 'Better scenery in Rampline, Pitchside, Spire, Shell Crackers and Props vs Hunters', kind: 'fix',
     tags: ['Rampline', 'Pitchside', 'Spire', 'Props vs Hunters'], items: [
      'Rampline: patchy grass, gritty tarmac, and a START sign you can read.',
      'Pitchside: a town and parkland outside the stadium instead of plain white.',
      'Spire has deeper green grass, and Eggsburg\'s pavement and the mall floor are no longer blinding white.',
      'Props vs Hunters and Pitchside: the hard line down the sky is gone.']},
    {date: '2026-12-23', version: '2.171', title: 'Halfsky: a redrawn sky, hills and blocks', kind: 'feature',
     cover: 'A brand new look', tags: ['Halfsky'], items: [
      'The sun glows on the horizon and the moon is a real crescent.',
      'Two rows of hills with mist between them in each half, so the world has depth.',
      'Blocks and ground are shaded with a lit edge, and both runners cast light. Jumps, speed and levels are the same.']},
    {date: '2026-12-23', version: '2.170.5', title: 'Online games: a clear message when your network blocks them', kind: 'fix',
     tags: ['Online play'], items: [
      'If a school or work network blocks online play, the games now say so and tell you what to try, instead of showing an error code.']},
    {date: '2026-12-23', version: '2.170.4', title: 'Phones: menus and labels stop overlapping in Sky Duel, Showdown, Spire and more', kind: 'fix',
     tags: ['Sky Duel', 'Spire', 'Showdown', 'Shell Crackers'], items: [
      'Sky Duel, held upright: your hull, boost and speed sit at the top, so they no longer cover your own plane.',
      'Every game\'s menu: the floating Leaderboard button is a small trophy on phones, and never shows twice.',
      'Spire shows the whole tower name, Showdown keeps bets clear of the cards, and Melon Merge no longer overlaps Score and Best.',
      'Easier to read: Shell Crackers and Props vs Hunters scores, Pitchside, Blitzline and Fastbreak titles, and a wrong answer in Trivium is now red.']},
    {date: '2026-12-23', version: '2.170.3', title: 'Rimshot: fairer matches between all 15 ballers', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Voltrex and Pip lost far too often and Otis won too often. Now all fifteen ballers and heroes win between 42 and 59 of every 100 bot matches at every level, in one-minute games and in games to 11, 15 or 21.',
      'Pip and Voltrex are sharper shooters, Otis and Bo are quicker, Nav moves faster, Cinder jumps higher and some heights changed. Everyone still has 20 skill points.',
      'Bulwark\'s Force Field lasts 7 seconds, up from 5.']},
    {date: '2026-12-23', version: '2.170.2', title: 'Boostball: bots go up for high balls', kind: 'fix',
     tags: ['Boostball'], items: [
      'Bots now read a high ball dropping into their goal: they get back, line up, and jump or double-jump to knock it clear. Before, lobs almost always went in.',
      'How well depends on the level: Rookies still let most lobs in, All-Stars stop most of them.',
      'Your bot teammates do it for you too, in practice, in the season and online.']},
    {date: '2026-12-23', version: '2.170.1', title: 'Fastbreak: a fair fight on every level', kind: 'fix',
     tags: ['Fastbreak'], items: [
      'The computer\'s shots no longer get a hidden boost, and both teams now run, jump, shoot and steal by the same rules. Harder levels just play smarter: tighter defense, quicker help and better shots.',
      'A hand in your face now really shrinks the green window on your shot meter, so work for the open look.',
      'Grabbing a rebound in the air no longer carries you out of bounds, and the game is lighter to draw.']},
    {date: '2026-12-23', version: '2.170', title: 'New intro film on the home page', kind: 'feature',
     tags: ['Home page'], link: {text: 'Watch the intro', href: '/intro/'}, items: [
      'The home page now opens with a half-minute film of two campuses, Chicago\'s Hyde Park and Princeton, drawn live in your browser.',
      'It plays once. Skip it any time with the button or Esc, and watch it again from the link at the bottom of the home page.',
      'On Chromebooks and older computers the home page opens straight away instead.']},
    {date: '2026-12-23', version: '2.169', title: 'Home page: five more sites to open', kind: 'feature',
     tags: ['Home page'], items: [
      'The Experiments tab now opens Movi, GeoHistory, Where Have You Been?, The Pantry and Avenue & Me.',
      'Avenue & Me is for students who were emailed a code.']},
    {date: '2026-12-23', version: '2.168.8', title: 'Pitchside is lighter to draw', kind: 'fix',
     tags: ['Pitchside'], items: [
      'The match draws about half as many shapes on computers and a third fewer on phones, which helps slow laptops.',
      'Players far from the camera and shadows use simpler shapes, and stands you can\'t see are skipped.',
      'The rules, the difficulty and the players up close are the same as before.']},
    {date: '2026-12-23', version: '2.168.7', title: 'A new picture when you share ASCoding', kind: 'fix',
     items: [
      'Send a friend the link and the preview now shows real gameplay, the Docket study planner and the ASCoding logo.']},
    {date: '2026-12-23', version: '2.168.6', title: 'Blitzline: quicker games with less waiting', kind: 'fix',
     tags: ['Blitzline'], items: [
      'A Standard game takes about half as long: less waiting between plays, and quarters of 2:30.',
      'Press Space (or A on a gamepad), or tap the field, to skip ahead after a play, on field goals and between quarters.',
      'Want the full match? Long still has six-minute quarters.']},
    {date: '2026-12-23', version: '2.168.5', title: 'Hunch: the leaderboard is back in reach', kind: 'fix',
     tags: ['Hunch'], items: [
      'Hunch\'s Leaderboard button was hidden behind the puzzle. It\'s now in your Statistics, which also open when you finish.']},
    {date: '2026-12-23', version: '2.168.4', title: 'Blockstorm\'s loading screen now shows real progress', kind: 'fix',
     tags: ['Blockstorm'], items: [
      'While Blockstorm loads you see the controls, a tip and how much has really arrived.',
      'If part of the game does not arrive, it says so and gives you a Try again button.']},
    {date: '2026-12-23', version: '2.168.3', title: 'Tidier menus on phones, and a fixed Engineering page', kind: 'fix',
     items: [
      'The menu at the top takes two lines on a phone instead of three, so every page starts sooner.',
      'Project Daedalus shows its own build steps instead of the flying car\'s.',
      'Hype Cycle Exchange keeps trying to connect by itself when the school Wi-Fi drops.']},
    {date: '2026-12-23', version: '2.168.2', title: 'Prompted: smarter prompt pasting and safer drafts', kind: 'fix',
     tags: ['Prompted'], link: {text: 'Open Prompted', href: '/prompted/'}, items: [
      'Deadlines rechecked with the schools: UChicago is due January 4, not January 5. Northwestern, Georgia Tech and Boston University are corrected too.',
      'Paste a messy supplement page and get clean prompts: headings are skipped and "answer each in 50 words" fills in every limit.',
      'Your last words are saved even if you close the tab mid-sentence, and two open tabs no longer overwrite each other.',
      'Fold away schools you\'re done with, clear the example in one tap, and see which early deadlines have passed.']},
    {date: '2026-12-23', version: '2.168.1', title: 'Docket: a sharper study planner', kind: 'fix',
     tags: ['Docket'], link: {text: 'Open Docket', href: '/docket/'}, items: [
      'Your plan comes first, with a Now marker on the session you should be in and one-tap fixes for anything past due.',
      'Better guesses: Final drafts and final projects no longer count as exams, and far-off work isn\'t called impossible.',
      'Edit your activities, undo almost anything, and back up your plan to a file.',
      'Typing a time, a second Canvas import and two open tabs now all work the way they should.']},
    {date: '2026-12-23', version: '2.168', title: 'New page: ASCoding Outreach', kind: 'feature',
     tags: ['Site'], link: {text: 'Open the Outreach page', href: '/outreach/'}, items: [
      'We will donate 10% of our profits to causes like climate change and cancer research, and to infrastructure projects in Indian villages.',
      'Read what the promise means on the new Outreach page, linked from the home page.']},
    {date: '2026-12-22', version: '2.167.4', title: 'Slipstream: a tidier screen on sideways phones', kind: 'fix',
     tags: ['Slipstream'], items: [
      'The big qualifying and jump start messages no longer sit behind the panels, and the dash no longer covers the timing tower on smaller phones.']},
    {date: '2026-12-22', version: '2.167.3', title: 'Putt Putt: a clearer menu on sideways phones', kind: 'fix',
     tags: ['Putt Putt'], items: [
      'Play, Daily hole, Pass and play and Quick match all fit on the first screen, and the Ranked switch no longer sits on top of Play.']},
    {date: '2026-12-22', version: '2.167.2', title: 'Golf Tour: a tied online match is a tie', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'Finish level at the top of an online match and it now says you tied for first, not that everybody won.',
      'Players tied for first split the win bonus, and the standings show shared places as T1.']},
    {date: '2026-12-22', version: '2.167.1', title: 'Game tabs: all of them now fit on smaller laptops', kind: 'fix',
     items: [
      'All the game tabs show without scrolling on smaller laptop screens.',
      'The public Games page uses each game\'s current name.',
      'The Back Room fits the smallest phones without sliding sideways.',
      'Favorites has its star back in Edit layout, and the puzzle count is right.']},
    {date: '2026-12-22', version: '2.167', title: 'Slipstream: Grand Prix weekends, a championship and pit stops', kind: 'feature',
     cover: 'Championship mode added!', tags: ['Slipstream'], items: [
      'Grand Prix weekend: two qualifying laps on an empty track set your place on the grid, then you race for the win.',
      'Championship: 5, 10 or all 26 circuits, points for the top ten, driver and team tables, and a champion at the end. It saves after every race.',
      'Races of 10 laps or more bring soft, medium and hard tyres that wear out, and one pit stop in a real pit lane. Bots have their own plans.',
      'Move before the lights go out and it costs you 5 seconds. Blue and yellow flags warn you about faster and slower cars.',
      'New driving help: a racing line that turns red where to brake, brake help and steering help. Find the switches in the menu and on the pause screen.']},
    {date: '2026-12-22', version: '2.166', title: 'Boostball: training, a season and a tutorial', kind: 'feature',
     cover: 'Training and seasons!', tags: ['Boostball'], items: [
      'Training: 60 shots across striker, goalkeeper, aerial and wall drills, on three levels. Every try is fired the same way, reset is instant and your best score is kept.',
      'Season: take your own club through a six-club league, then semi-finals and a final. The bots get better every round, and there are three leagues to win.',
      'New to it? The tutorial teaches driving, boosting, flips, ball cam and your first aerial in seven quick steps, using your own controls.',
      'Matches against bots now last five minutes (or pick two or three), and a tie waits for the ball to land before overtime kicks off.',
      'Playing with a controller: it now works the menus, unpauses with Start, sends quick chats with the D-pad, and the scoreboard no longer gets stuck.',
      'Runs lighter: cars and boost pads take far less work to draw, with the same look.']},
    {date: '2026-12-22', version: '2.165', title: 'Rimshot: play to 11, step-backs, fouls and a Street Tour', kind: 'feature',
     cover: 'New Street Tour mode', tags: ['Rimshot'], items: [
      'Play to 11, 15 or 21 instead of the clock, and win by two. 1s and 2s and Make it, take it are there if you want them.',
      'The Street Tour: twelve stops, six courts, a tougher baller at every one, and a bonus star to earn at each.',
      'Two new moves on the keys you already use: dash away from a close defender for a step-back, or fake on the move for a hesitation.',
      'Swipe at a shooter and he gets a free throw on the shot meter. Don\'t like it? Turn Fouls off.',
      'Every jump shot now tells you what to fix: hold it longer, or let go sooner. Tips name the key you need while you learn.',
      'Fairer calls: only the rim resets the shot clock, a ball past the baseline is out, and an airball is no longer goaltending.']},
    {date: '2026-12-22', version: '2.164', title: 'Putt Putt: a back nine makes it eighteen', kind: 'feature',
     cover: 'Nine new holes!', tags: ['Putt Putt'], items: [
      'Nine new holes: putt through a windmill, ride the pipes, cross the Toll Bridge and bank round corners off slanted rails.',
      'Play the front nine, the back nine or all eighteen, each with its own best card. Your old best is still there.',
      'A new aim line shows where your putt goes until its first bounce, and a flag on the power bar marks the pace that reaches the cup. Turn it off any time.',
      'Pass and play: 2 to 4 players on one device, one shared card.',
      'Water costs a stroke, but now your ball drops where it went in. Playing solo or on one device, six putts is the limit, then you score 7.',
      'Hole in one? You get a proper celebration. Your best on every hole is on the scorecard now too.',
      'Hold Space to putt from the keyboard, or plug in a controller.',
      'Fixed: a ball that crept into a loop could hang there for good.']},
    {date: '2026-12-22', version: '2.163', title: 'Blitzline: eleven a side, four quarters and a full playbook', kind: 'feature',
     cover: 'Full football rules!', tags: ['Blitzline'], items: [
      'Eleven players a side and four quarters on a real clock, with timeouts, a two-minute warning, halftime and overtime.',
      'Win the coin toss, then run back kickoffs and punts, or wave for a fair catch.',
      '21 plays from five formations and eight defenses. Not sure? One key takes the coach\'s pick.',
      'Tap for a lob, hold for a bullet, or throw it away. Then spin, stiff-arm, truck or dive for the line.',
      'Kick the extra point or go for two, chase down fumbles, and watch for flags (you can turn penalties off).',
      'Plays with a gamepad too.']},
    {date: '2026-12-22', version: '2.162', title: 'Pitchside: offside, cards, set pieces and squads', kind: 'feature',
     cover: 'Offside, cards, penalties', tags: ['Pitchside'], items: [
      'Offside with a flag and a line on the grass, fouls, advantage, yellow and red cards, and stoppage time.',
      'Bend free kicks over the wall, take penalties, and dive to save theirs.',
      'Cup matches go to extra time and a penalty shoot-out.',
      'Pick from five formations, set your approach, and make five changes from a bench of rated players.',
      'New moves: curled and chipped shots, driven passes, one-twos, first-time shots, step-overs and jockeying.',
      'Goal replays, match statistics and controller support. Offside, fouls and replays can be switched off.']},
    {date: '2026-12-22', version: '2.161', title: 'Fastbreak: five on five, with real rules', kind: 'feature',
     cover: 'Five on five is here', tags: ['Fastbreak'], items: [
      'Play five on five with a point guard, wings and big men, or keep it loose in three on three.',
      'Every team has eight players with their own strengths, and the bench comes in when legs get tired.',
      'Tip-offs, fouls, free throws, the bonus, timeouts and pro-size lines. Rather just play? Turn fouls off.',
      'A new shot meter: let go in the green and it drops unless it gets blocked. Guarded, far out or tired, the green gets smaller.',
      'Crossovers, spins, step-backs, euro steps, floaters, post-ups and alley-oops, all from one move button and one lob button.',
      'Call a teammate over for a screen, tap a teammate to pass to him, and switch your defense to a zone or a full-court press.',
      'A full box score at the end, and controllers work.']},
    {date: '2026-12-22', version: '2.160', title: 'Sandspike: play doubles with a partner', kind: 'feature',
     cover: '2v2 doubles added!', tags: ['Sandspike'], items: [
      'Doubles: you and a computer partner against two bots. They set for you, call the ball and cover the job you leave.',
      'Two people on one computer can team up or play each other, each with a partner.',
      'Jump at the net to block, and pick your spike: hard across, down the line, a short cut shot, a pokey or a roll shot.',
      'Full matches: best of three sets to 21, 21 and 15.',
      'A coach names the key for the moment in your first match, and a ring shows where to stand and when to hit.']},
    {date: '2026-12-22', version: '2.159', title: 'Golf Tour: tournaments, match play and a caddie', kind: 'feature',
     cover: 'Tournaments and match play', tags: ['Golf Tour'], items: [
      'Enter a tournament against 39 computer golfers: one, two or four rounds, a live leaderboard, a cut and a sudden-death play-off.',
      'Play a match hole by hole, or play for Stableford points, against a computer golfer or friends on the same device.',
      'Your caddie names the club, how far the shot really plays and where to aim, and reads the slope of every putt. Turn the help up, down or off in Settings.',
      'Drives, chips and bunker shots now run out like real ones, and greens get faster on Pro and Tour.',
      'In the water or stuck in the bushes? Choose where to drop.',
      'New practice ground: hit balls from the tee, the fairway, the sand or the green and see the numbers for every shot.',
      'Play with a controller, from the menus to the last putt.']},
    {date: '2026-12-22', version: '2.158', title: 'Sumo Duel: sumo rules, throws and a tournament', kind: 'feature',
     cover: 'Throws and a tournament', tags: ['Sumo Duel'], items: [
      'Touch the floor with anything but your feet and you lose, the same as stepping out',
      'Walk in to take a grip, then drive them out, throw them, dig in or break free',
      'Time your charge at the start of every bout',
      'Fight a 15-bout tournament: win 8 and you move up a rank',
      'Collect 15 winning techniques, each with its Japanese name',
      'Tips name the key to press while you play']},
    {date: '2026-12-22', version: '2.157', title: 'Glidepuck: a bot ladder, longer matches and practice', kind: 'feature',
     cover: 'Climb the bot ladder', tags: ['Glidepuck'], items: [
      'Eight new rivals to beat in order: blockers, bank-shot players, hard hitters and one who does it all.',
      'Play one game or a best of three, five or seven, against a bot, on one screen or online.',
      'Practice your shooting and saving, with three stars to earn in each.',
      'Fight for the puck at the opening face-off, then send it back over the line within seven seconds.',
      'The results show shots on goal, saves, goals off a rail and your fastest shot, after another look at the winning goal.']},
    {date: '2026-12-22', version: '2.156.2', title: 'Search: type a game we don\'t have and it shows our closest one', kind: 'fix',
     items: [
      'Looking for a game from somewhere else? Search its name to see the ASCoding game most like it.']},
    {date: '2026-12-22', version: '2.156.1', title: 'Marketplace: nothing explicit', kind: 'fix',
     items: [
      'Explicit listings and offer notes are now refused on the Marketplace, and any that were already up are taken down.']},
    {date: '2026-12-22', version: '2.154', title: 'Find any game faster: new tabs and a smarter search', kind: 'feature',
     items: [
      'Three new tabs: All, Sports and Fighting.',
      'All has every game A to Z. Pick online with friends, solo, co-op, daily or two on one computer.',
      'Search shows games with pictures as you type. Press Enter to play the top one.',
      'Typos are fine: “slpstr” still finds Slipstream, and “raceing” finds the racing games.',
      'Try “2 player”, “co-op” or a game\'s old name.']},
    {date: '2026-12-22', version: '2.153.3', title: 'Spire, Turbo Trail and Escapade: blocky again', kind: 'fix',
     tags: ['Spire', 'Turbo Trail', 'Escapade'], items: [
      'The box people are back in all three games, with square heads, arms and legs.',
      'Blocks, towers, desks and scenery are plain and chunky again too.',
      'Your levels, times, hats and stars are just as you left them.']},
    {date: '2026-12-22', version: '2.153.2', title: 'Backrooms 1v1–4v4: blocky again', kind: 'fix',
     tags: ['Backrooms 1v1–4v4'], items: [
      'The box people are back: square hazmat suits, chunky guns and a square-headed Entity.',
      'Level 0 is plain again too, with simple walls, builds and carpet.',
      'Your rating, wins and settings are just as you left them.']},
    {date: '2026-12-22', version: '2.153.1', title: 'Leaf Sweep: friendlier garden gloves', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Your hands now wear padded cream gloves with green fingertips, red cuffs and a leaf sewn on the back, with every tool.']},
    {date: '2026-12-22', version: '2.153', title: 'Slipstream: a new view on every track', kind: 'feature',
     cover: 'New scenery everywhere!', tags: ['Slipstream'], items: [
      'Every track has its own place around it now: city skylines, snowy mountains or a red canyon, with landmarks to spot as you race.',
      'Race past neon hotels in Las Vegas, yachts in Monaco, windmills in Zandvoort and snowy peaks in Spielberg.',
      'Long straights now lead your eye to something: a tower, a castle, a big wheel or an island.',
      'Bigger grandstands with cheering fans, team garages, footbridges, hot-air balloons and boats on the water.',
      'Same tracks and same cars, so your lap times and ghosts still count.']},
    {date: '2026-12-22', version: '2.152.3', title: 'Bed Battles: knockouts, arrows and footsteps feel finished', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Knocked-out players now fall over and go up in a puff instead of vanishing.',
      'Arrows stick in the blocks they hit, and you can see other players draw their bows.',
      'Footsteps you can hear: sneak to stay silent and hide your name behind walls.',
      'Press V twice to see yourself from the front.',
      'Fixed: the win sound plays, and the camera no longer ends up inside your head.']},
    {date: '2026-12-22', version: '2.152.2', title: 'Quarry worlds always open', kind: 'fix',
     tags: ['Quarry', 'Archive'], items: [
      'Starting a world right after opening Quarry no longer gets stuck on "Building terrain".']},
    {date: '2026-12-22', version: '2.152.1', title: 'Slipstream: the skyline shows up', kind: 'fix',
     tags: ['Slipstream'], items: [
      'Twelve circuits, Monaco, Singapore and Baku among them, now have a skyline of buildings beyond the barriers. It was missing before.']},
    {date: '2026-12-22', version: '2.152', title: 'Quarry: new creatures, miners and a hand for your tools', kind: 'feature',
     cover: 'New creatures and miners', tags: ['Quarry', 'Archive'], items: [
      'Every animal and monster is rebuilt in painted pixels, with wool, bones and cracks of lava, from woolly sheep to the Void Wyrm with its folding wings.',
      'Miners get faces, hair, overalls and a lit helmet, and your name decides how you look.',
      'You now hold your tools in a gloved hand, with an arrow on the string when you draw the bow. Clouds are solid, and everything casts a shadow.',
      'Your worlds open just as you left them. Quarry is in the Archive tab.']},
    {date: '2026-12-22', version: '2.151', title: 'Kartwheel: new karts, racers and scenery', kind: 'feature',
     cover: 'New karts and scenery', tags: ['Kartwheel', 'Archive'], items: [
      'All eight racers and their karts are rebuilt: light ones carry a whip flag, heavy ones a roll bar and big pipes, and every kart wears its number.',
      'All four tracks have new scenery: a full grandstand, windmills and balloons, a boardwalk with beach huts, a volcano with rivers of lava, and a space station.',
      'The karts drive exactly as before. Pick Modern under Graphics to see the most detail. Kartwheel is in the Archive tab.']},
    {date: '2026-12-22', version: '2.150', title: 'Bed Battles: everything is blocks and pixel art now', kind: 'feature',
     cover: 'Blocky new look', tags: ['Bed Battles'], items: [
      'Sleepers, beds, stalls, forges, trees and clouds are all rebuilt out of blocks, in one pixel-art style.',
      'Every sword, pick, axe and bow is redrawn, and the picture in your hotbar matches the one in your hand.',
      'Bright blue skies replace the purple dusk, so players and bridges are easier to spot.',
      'Lighter to run: about half the drawing work per frame, which helps slower laptops.']},
    {date: '2026-12-22', version: '2.149', title: 'Leaf Sweep looks like real autumn', kind: 'feature',
     cover: 'Real autumn trees', tags: ['Leaf Sweep'], items: [
      'Every garden in all nine stories is rebuilt: trees with branches and thousands of leaves, mossy brick and stone, planks, cobbles and rippling water',
      'Leather gloves, a burlap sack that fills up with leaves, and a new rake, blower, net and leaf vacuum in your hands',
      'Lantern Night has a real fair: goods on every stall, a fair organ, stained glass in the church and villagers with faces for the lantern walk',
      'Your leaves, acorns and open gates are exactly where you left them']},
    {date: '2026-12-22', version: '2.148', title: 'The puppets got a lot creepier', kind: 'feature',
     cover: 'Creepier puppets', tags: ['Stringwatch'], items: [
      'Vell, Pirouette, Gully and the Prompter are carved again from scratch: cracked paint, jointed wooden limbs, a jaw that drops open and eyes that follow you.',
      'Your booth is a real 1960s projection room now, with a film projector, an old telephone, a hand-cranked generator and peeling plaster overhead.',
      'All eight cameras look into rebuilt rooms: rows of theatre seats, a stage with a velvet curtain, and a dressing room mirror with a real reflection.',
      'When the power runs out, Vell\'s glowing eyes now always show up in the left doorway.']},
    {date: '2026-12-22', version: '2.147', title: 'Flood Crew: all 19 places look real now', kind: 'feature',
     cover: 'Every flood looks real', tags: ['Flood Crew'], items: [
      'Pell Street is a real row of shops: loaves in the bakery, crates of fruit at the greengrocer, tins in the hardware shop, all mirrored in the flood.',
      'Brick, slate, stone, timber and snow have real texture up close, and you can see into the rooms behind the windows.',
      'All nine tools are rebuilt, held in proper work gloves.',
      'Night Shift gets lit shop fronts, a bike workshop under the railway, a tiled station and big blue pumps.']},
    {date: '2026-12-22', version: '2.146', title: 'Backrooms Escape: the thing in Level 0 is worse up close', kind: 'feature',
     cover: 'A far scarier monster', tags: ['Backrooms Escape'], items: [
      'The monster is rebuilt from the bones out: a starved black body with ribs and a spine you can count, long grasping hands and a jaw that tears open.',
      'Level 0 looks real now: peeling wallpaper, leaking ceiling tiles, damp carpet, and light that spills through every doorway.',
      'You can see the flashlight in your hand, and on computers it throws real shadows.',
      'The tapes are real video cassettes with glowing reels, almond water comes in proper bottles, and the exit is a heavy steel fire door.']},
    {date: '2026-12-22', version: '2.145', title: 'Sloped now drops through a whole city at night', kind: 'feature',
     cover: 'A whole city below you', tags: ['Sloped'], items: [
      'Look down: streets full of traffic, a river, highways and flying cars, with six kinds of skyscraper rushing past.',
      'Every hazard is a real machine now: ribbed rollers, swinging hammers on gantries, crushers on rails and bladed rotors.',
      'The track is bolted steel plates that catch the glow of its own edges, and your ball rolls in a steel cage that lights up in its colour.',
      'Same courses, same speed, same bests. On a slow computer, set Graphics to Low in Settings.']},
    {date: '2026-12-22', version: '2.144', title: 'Sky Duel has a whole new sky, and new planes to fill it', kind: 'feature',
     cover: 'New planes, new world!', tags: ['Sky Duel'], items: [
      'All four planes are rebuilt, with a pilot at the controls, real engines, and wing flaps and tails that move as you turn',
      'Fly over snowy peaks, striped red canyons and blue lakes, and look for the sailing boats, the little villages and the lighthouse',
      'Fluffier clouds to fly through, and a new view from every cockpit',
      'Each ring now shows what it gives you: a spanner, a missile or a flare',
      'Pick your plane from pictures of the real thing, in your colour']},
    {date: '2026-12-22', version: '2.143', title: 'Tower Defense is a real little world now', kind: 'feature',
     cover: 'Brand-new 3D look!', tags: ['Tower Defense'], items: [
      'All six towers are rebuilt, and each one changes as it levels up: crossbows, barrel mortars, a swinging frost bell, sparking coils, lances and a golden sun',
      'Meet the Gloom up close: Skitters scurry on six legs, Duskmoths flap, Splitblobs wobble, and the Gloomwarden stomps in with a crown',
      'Every map is a proper island, with cobbled roads, street lanterns, lily ponds, cliffs and waves rolling in',
      'Health bars now show how much health is left. Before, they looked empty']},
    {date: '2026-12-22', version: '2.142', title: 'Asteroid Run goes solid: eight new runners, tiles you can almost touch and a sky full of rocks', kind: 'feature',
     cover: 'New runners and tunnels', tags: ['Asteroid Run'], items: [
      'All eight runners are full 3D models with swinging arms and legs, and each one carries the last spark on its back',
      'Every zone has its own kind of tile: metal panels, frost, rubble, glowing circuits and more',
      'Cracked tiles break into pieces that drop one by one, ice has cracks deep inside, and goo bubbles',
      'Look through the holes: stars, clouds, planets and drifting rocks',
      'Miss a jump and the camera looks down as your runner tumbles away',
      'The levels, speeds and jumps are exactly the same, so your best times still count']},
    {date: '2026-12-22', version: '2.141', title: 'Bed Battles: faster fights, real loot drops', kind: 'feature',
     cover: 'Faster, snappier fights', tags: ['Bed Battles'], items: [
      'Copper and silver ingots and moonstones now pop out of the forges and land on the pad, ready to grab.',
      'New pixel-art ingots and moonstone, in the world and in your HUD.',
      'Walk, sprint and sneak faster, and build twice as fast when you hold Place.',
      'Quicker combos: shorter hit cooldown and a snappier sword swing.',
      'Blocks crack in ten stages as you dig and burst into chunks when they break.']},
    {date: '2026-12-22', version: '2.140', title: 'Putt Putt: a toy town round every hole', kind: 'feature',
     cover: 'A toy town round every hole', tags: ['Putt Putt'], items: [
      'Every hole has its own set: beach huts at Sandbar Bend, a big top at Loop-de-Loop, a castle at Grand Tour.',
      'Bumpers are toadstools with a rubber ring, gates are little steam engines, and the spinner is a candy-striped bar.',
      'Balls have dimples and a stripe, so you can see them roll.',
      'Wooden peg people watch your ball and hop when it drops in.',
      'Fixed: the ponds on Sandbar Bend, Grand Tour and some daily holes were hidden under the felt. Now you can see them before you splash.']},
    {date: '2026-12-22', version: '2.139', title: 'Shell Crackers: new guns, new faces and rebuilt maps', kind: 'feature',
     cover: 'New guns, faces and maps!', tags: ['Shell Crackers'], items: [
      'All seven guns are rebuilt from the grip up, and now you hold them in oven mitts.',
      'Every egg gets a bigger, cheekier face and a pair of yellow boots that step as it runs.',
      'Hits show: cracks now spread across the shell the more damage an egg takes.',
      'The block cars, buses and trees are real ones now, and every map has proper windows, crates, hay bales and lamps.',
      'Every wall and hiding spot is exactly where you left it.']},
    {date: '2026-12-22', version: '2.138', title: 'Props vs Hunters gets all-new models', kind: 'feature',
     cover: 'Every object remodeled!', tags: ['Props vs Hunters'], items: [
      'All 95 kinds of object are rebuilt: teddy bears with bow ties, leafy plants, plaid armchairs, stocked vending machines',
      'A new hunter with orange goggles, a headset, a packed backpack and a scoped toy blaster',
      'Rooms to match: shelves of separate books and toys, a proper car in the garage, a stone fountain, thick jungle bushes',
      'Disguises are still exact copies, and sizes, speeds, health and aiming haven\'t changed']},
    {date: '2026-12-22', version: '2.137', title: 'Chromaflage\'s nine maps, rebuilt in detail', kind: 'feature',
     cover: 'New look for all 9 maps', tags: ['Chromaflage'], items: [
      'Books and tins stand out of their shelves, chairs have turned legs, beds have real pillows and doorways have carved frames',
      'Rebuilt piece by piece: the suits of armour, the marble fountain, the arcade cabinets, the statues and the inn\'s stone lanterns',
      'Your Doll now has mittens and soft shoes, and your saved paint still fits',
      'Seekers get goggles, a belt of paint tins and a chunkier blaster that points where they aim']},
    {date: '2026-12-22', version: '2.136', title: 'Battle Royale: rounder fighters and a rebuilt island', kind: 'feature',
     cover: 'New fighters and island', tags: ['Battle Royale'], items: [
      'Fighters have real heads, hands, boots and faces instead of boxes, from the front and from behind',
      'Glide in under a new curved wing with ribs and a scalloped edge',
      'Leafy trees, layered firs, mossy boulders and full bushes cover Gullrock Isle',
      'The parked cars and the farm\'s tractor are proper vehicles now, with windows, wheels and lights',
      'Every wall, tree and rock is as solid as before, so your best cover still works']},
    {date: '2026-12-21', version: '2.135', title: 'Bed Battles: new sleepers, islands and gear', kind: 'feature',
     cover: 'Sleepers and islands rebuilt', tags: ['Bed Battles'], items: [
      'Every sleeper gets a real face, hair, animal slippers and pajamas in their team\'s pattern, and armor you can see: a quilted vest, steel or moonstone scales',
      'Swords, picks, axes, bows and pillows are now true 3D models, in your hand and on the hotbar',
      'Fight over new islands: grass, flowers and vines, quilted beds with a teddy on the pillow, and market stalls run by a sleepy sheep',
      'A new dusk sky with a moving sea of clouds, balloons and faraway windmills, plus real sun shadows on the Pretty setting']},
    {date: '2026-12-21', version: '2.134', title: 'Blockstorm: new fighters, new guns and a soaked neon skyline', kind: 'feature',
     cover: 'New fighters, guns and city', tags: ['Blockstorm'], items: [
      'Fighters have real faces, hair, jackets, sneakers and knees that bend, and your picture on the menu is now your fighter in 3D',
      'All 11 kinds of gun are rebuilt, from the Pocket Pop to the minigun with spinning barrels, and they shine in the light around you',
      'Every rooftop is wet: neon, crates and signs reflect in the floor, and rain rings spread in the puddles',
      'A new storm sky and a lit-up city with traffic far below the glass bridges',
      'Same maps, same aim, same damage. Slower computers switch to a lighter look by themselves']},
    {date: '2026-12-21', version: '2.133', title: 'New game: Long Hunt', kind: 'game',
     games: ['Long Hunt:longhunt'], img: 'm/thumbs/longhunt.jpg', tags: ['Long Hunt', 'Sniper'], items: [
      'One rifle, 20 hunts and four wild places: find the right animal, read the wind and make the shot.',
      'Bullets drop and drift on the way, so use the marks in the scope, and hold your breath to steady it.',
      'Herds run when they hear you, wolves go for the sheep, and a wounded buffalo comes for you.',
      'Earn stars and money to open new places and fit a better barrel, scope and muffler.',
      'Open Season gives you three minutes to set a score for the leaderboard.']},
    {date: '2026-12-21', version: '2.132.1', title: 'ascoding11.com opens straight on the home page', kind: 'fix',
     items: [
      'No more showcase page first: ascoding11.com now takes you right to the home page, and old showcase links go there too.']},
    {date: '2026-12-21', version: '2.132', title: 'Backrooms 1v1–4v4: real hazmat suits, a scarier Entity and a rebuilt Level 0', kind: 'feature',
     cover: 'Rebuilt suits, guns and rooms', tags: ['Backrooms 1v1–4v4'], items: [
      'No more box people: hazmat suits with a hood, visor, breathing hoses and air tanks, and knees that bend when you run',
      'The Entity you practice against wears a torn black suit with a glowing slashed visor',
      'Level 0 is rebuilt: pressed wallpaper, loop carpet, dropped ceilings, door frames, water stains and dark corners',
      'Your builds are real plywood now, with frames, braces and knots, and every window you cut gets its own frame',
      'Hits, builds, maps and ranked ratings work exactly as before']},
    {date: '2026-12-21', version: '2.131', title: 'Updraft: a new climber and a rebuilt world, all 6,000 m of it', kind: 'feature',
     cover: 'New look, street to star', tags: ['Updraft'], items: [
      'Your climber has a real build now: face, hands, boots, and a rucksack with straps and a bedroll',
      'All 16 zones are rebuilt: brick towers over shopfronts, cloth-bound books, grassy islands with real cliffs, space modules, ruins and brass gears',
      'Look down: there\'s a whole city under you, then a sea of clouds, then a planet',
      'Heat vents now blow columns of real-looking fire',
      'Every jump, platform and record is exactly where you left it']},
    {date: '2026-12-21', version: '2.130', title: 'Tumble Trials: stitched soft toys and floating islands', kind: 'feature',
     cover: 'Redesigned characters', tags: ['Tumble Trials'], items: [
      'Every contestant is now a stitched soft toy, and your pattern picks the animal: stripes get tiger ears and a tail, spots a cow, belly a rabbit, zigzag a dragon',
      'All 23 rounds float among islands to match their mood, from windmills and palms to neon towers and giant sweets',
      'Stands of toys cheer you on, with hot-air balloons overhead',
      'Puffy arches, starred hammers, caged fans and a proper winners\' stage with trophies',
      'The courses play exactly as before']},
    {date: '2026-12-21', version: '2.129.1', title: 'Fastbreak and Blitzline boards always show their own lettering', kind: 'fix',
     tags: ['Fastbreak', 'Blitzline'], items: [
      'On a slow connection the arena boards and field lettering could come up in a plain font; they now switch to the right one as soon as it loads',
      'Eleven games have new card pictures, including a dunk for Fastbreak and a catch under the lights for Blitzline']},
    {date: '2026-12-21', version: '2.129', title: 'Turbo Trail: a new runner and five remade worlds', kind: 'feature',
     cover: 'Five worlds, all remade!', tags: ['Turbo Trail'], items: [
      'Meet the courier: a finned helmet, goggles, a backpack and a scarf that streams behind you, all in your colour',
      'Candy Coast has giant cupcakes, donuts and swirly lollipops, and Neon City has glowing towers on both sides',
      'Lava Forge has volcanoes and stone columns, Frost Peaks has icebergs, crystals and igloos, and Star Drift has ringed planets and drifting asteroids',
      'The levels, medal times, your bests and your ghosts are exactly as they were']},
    {date: '2026-12-21', version: '2.128', title: 'Spire: new climbers and ten remade hats', kind: 'feature',
     cover: 'New climbers!', tags: ['Spire'], items: [
      'Climbers now have real faces and real gear: a harness, a rope and a chalk bag, with a shirt in your color.',
      'All ten hats are remade, from the jeweled crown to the horned Viking helmet and the spinning propeller cap.',
      'Trusses are real steel towers you climb bar by bar.',
      'The sky obby floats over rolling banks of cloud and rocky islands, and the tower stands among new hills and mountains.']},
    {date: '2026-12-21', version: '2.127', title: 'Escapade: new characters with real faces', kind: 'feature',
     cover: 'New characters!', tags: ['Escapade'], items: [
      'The box people are gone. Escapers now have faces that blink, hoodies in your color, and elbows and knees that bend.',
      'Every color is its own person, with a different look and hairstyle. Try a few!',
      'Desks have drawers, fridges have doors, and the shark in Fish Tank finally looks like a shark.',
      'Outside the walls: new trees, hills and snowy mountains.']},
    {date: '2026-12-21', version: '2.126', title: 'The thing in the water has a new face', kind: 'feature',
     cover: 'New monster, new swimmers', tags: ['Dark Splash'], items: [
      'The monster is rebuilt from the bones up: ribs, a knobbly spine, long hands that trail in the water and far too many teeth.',
      'Swimmers are real people now, in wetsuits, caps and goggles in your colour, and they creep, wade, jump and land like it.',
      'Look out for new ladders, valves, lifebuoys and rusty pipes, all wet and shining under the few lights that still work.',
      'It hunts exactly as before, so stay quiet.']},
    {date: '2026-12-21', version: '2.125', title: 'New karts, new drivers, rebuilt arenas', kind: 'feature',
     cover: 'New karts and arenas', tags: ['Rumble Karts'], items: [
      'Every kart is a proper go-kart now, with a finned engine, twin exhausts, a rear wing and a driver gripping the wheel',
      'Wyoming Wesley got a full makeover: shaggy hump, curved horns and a very angry stare',
      'Plank crates, ice crystals, block-built igloos and a volcano with lava running down its side',
      'Rockets, mines, boomerangs and ? boxes are redrawn too, and everything still hits exactly the same']},
    {date: '2026-12-21', version: '2.124', title: 'Every car on the grid is new', kind: 'feature',
     cover: 'Redesigned race cars', tags: ['Slipstream'], items: [
      'Curved bodywork, layered front wings, a halo over the cockpit and real suspension arms on all 22 cars',
      'The paint and carbon catch the light of each circuit, from desert sun to night-race floodlights',
      'In the cockpit view you now hold a proper racing wheel with a screen, buttons and gloves',
      'Same speed, same handling, same lap times to beat']},
    {date: '2026-12-21', version: '2.123', title: 'Comet, Viper and Brick are all new', kind: 'feature',
     cover: 'Three redesigned cars', tags: ['Boostball'], items: [
      'Comet is now a sleek coupe, Viper a low supercar with a tall wing, and Brick a chunky off-roader with a light bar and a bull bar',
      'All three have a rocket at the back, and your boost flame shoots right out of it',
      'New five-spoke wheels in your accent colour, plus doors, mirrors, lights and windows all round',
      'Same hitbox, same speed, same handling: they only look different']},
    {date: '2026-12-21', version: '2.122', title: 'Rampline: new cars and scenery', kind: 'feature',
     cover: 'Redesigned cars and tracks', tags: ['Rampline'], items: [
      'All three cars are rebuilt: Pebble is a proper little hatchback, Dart a winged hypercar, and Hopper an open buggy with a roll cage, big springs and a driver in a helmet',
      'Your paint, stripes, two-tone and rims all carry over, and the paint now shines',
      'New pine trees, boulders, ridged hills and puffy clouds on every track, with snow on the pines in Snowy pass',
      'The driving is exactly the same, so every best time and ghost still counts']},
    {date: '2026-12-21', version: '2.121', title: 'Pitchside: new players and packed stands', kind: 'feature',
     cover: 'New players, packed stands', tags: ['Pitchside'], items: [
      'All six clubs get redrawn players in proper soccer kit: a pattern for each club, a crest, numbers, long socks and bright boots.',
      'Keepers wear gloves, crouch ready on their line and get both hands to the ball when they dive.',
      'Throw-ins are taken from over the head, and strikes, slides, headers and celebrations all move better.',
      'Thousands of fans fill two-tier stands and jump up when you score.']},
    {date: '2026-12-21', version: '2.120', title: 'Blitzline: new players and a full stadium', kind: 'feature',
     cover: 'New players, packed stadium', tags: ['Blitzline'], items: [
      'Every player now wears real football kit: shoulder pads, a face mask, cleats and a helmet painted with the team\'s own badge.',
      'Quarterbacks drop back with the ball by their ear, receivers\' hands go to the ball, and linemen lock onto each other\'s pads.',
      'Two decks of fans all the way round the field stand up and wave after a big play.',
      'Benches, teammates and staff line both sidelines in team colors.']},
    {date: '2026-12-21', version: '2.119', title: 'Fastbreak: new players and a packed arena', kind: 'feature',
     cover: 'New players, packed arena', tags: ['Fastbreak'], items: [
      'Every player looks like a real person now, with their own face, hair, number and team kit.',
      'New moves: a low guard stance, crossover dribbles, jump shots with a follow-through, and one-handed dunks.',
      'The stands are full of fans who jump up when you score.',
      'New hoops, glass backboards, rails and scrolling light boards all the way round the court.']},
    {date: '2026-12-21', version: '2.118', title: 'Deepword: 300,000 more answers count', kind: 'feature',
     cover: 'Even more answers', tags: ['Deepword'], items: [
      'Over 300,000 more right answers across 560 prompts, from rare sports and salad dressings to rainforest animals.',
      '421 prompts now take 1,500 or more answers, so your deep cuts are far more likely to count.',
      'New answers are rare picks, so they score as deep dives.']},
    {date: '2026-12-21', version: '2.117.2', title: 'Boostball: a little sharper, a little less bright', kind: 'fix',
     tags: ['Boostball'], items: [
      'On Pretty graphics the picture is a touch sharper: the edges of cars, the grass and the banners are crisper.',
      'The whole stadium is slightly less bright, on Fast graphics too.']},
    {date: '2026-12-20', version: '2.117.1', title: 'Our games can now show up in Google search', kind: 'fix',
     items: [
      'Search for a game\'s name on Google and you can open it straight from the results.']},
    {date: '2026-12-17', version: '2.117', title: 'Bed Battles: classic block textures', kind: 'feature',
     cover: 'Classic block look', tags: ['Bed Battles'], items: [
      'Every block has a new natural texture: green grass, brown dirt, grey stone, wooden planks, red bricks, dark basalt, leafy trees and woolly team felt.',
      'Swords, picks and axes now come in wood, stone grey, steel and moon colours on dark wooden handles.']},
    {date: '2026-12-17', version: '2.116.2', title: 'App icon: bigger logo', kind: 'fix',
     items: [
      'The tiger and bird logo is bigger on the app icon, so it\'s easier to spot on your home screen.']},
    {date: '2026-12-17', version: '2.116.1', title: 'App icon: logo centred', kind: 'fix',
     items: [
      'The tiger and bird logo now sits in the middle of the app icon on your home screen instead of leaning left.']},
    {date: '2026-12-17', version: '2.116', title: 'Golf Tour: Wardrobe and better hands', kind: 'feature',
     cover: 'New golf outfits', tags: ['Golf Tour'], items: [
      'Open Wardrobe from the title screen to dress your golfer.',
      'Five hats: cap, visor, bucket hat, flat cap or none.',
      'Five tops: polo, quarter-zip, windbreaker, sweater vest and a champion\'s green blazer.',
      'Pick colours for your hat, top, shirt and trousers, or start from six ready-made looks.',
      'Your golfer\'s hands now wrap round the grip properly.']},
    {date: '2026-12-17', version: '2.115.1', title: 'Golf Tour: greens stay out of the water', kind: 'fix',
     tags: ['Golf Tour'], items: [
      'Ponds no longer run into the greens, so no pin sits at the water\'s edge (Peachwood Glen\'s 3rd most of all).',
      'Water is smooth again, without the flickering blocks.',
      'Rough now wraps all the way round every green.',
      'The golfer no longer gets stuck in the follow-through after a quick shot.']},
    {date: '2026-12-17', version: '2.115', title: 'Parties can play every game, with a search, and one-page swipes', kind: 'feature',
     items: [
      'Party leaders can pick any game in the Back Room now, solo games and daily puzzles included.',
      'Scribble Live and Golf Tour join one room together, like the other online games.',
      'A search box over Pick a game and the vote finds a game as you type.',
      'The games search sticks right above the game types while you scroll.',
      'Swiping between game types turns one page at a time again, with the tabs sliding along.']},
    {date: '2026-12-17', version: '2.114', title: 'Golf Tour: up to 8 players on one device, and a smoother, greener course', kind: 'feature',
     cover: 'Local multiplayer added', tags: ['Golf Tour'], items: [
      'Play with up to 8 friends on one computer or phone: everyone tees off in turn, then whoever is farthest from the hole plays next.',
      'Each player gets their own colour, shirt, ball on the course and row on the scorecard, with a live leaderboard.',
      'Balls fly through leaves and bushes now, slowing down a little instead of stopping dead.',
      'Smoother play: aiming no longer slows the game down, and trees out of view are no longer drawn.',
      'Forests and scrub now stretch past every hole, the turf looks like real grass, and tees sit on a collar of rough.']},
    {date: '2026-12-17', version: '2.113.3', title: 'Smoother swiping between game types', kind: 'fix',
     items: [
      'Swiping between game types is smooth now: the next type slides in beside your finger, even halfway down a list.',
      'Scrolling up and down no longer stutters, and the next type\'s games are loaded before you get there.']},
    {date: '2026-12-17', version: '2.113.2', title: 'Tab icon: no black box, bigger logo', kind: 'fix',
     items: [
      'The tiger and bird in your browser tab now sit on a clear background and fill the whole icon.']},
    {date: '2026-12-17', version: '2.113.1', title: 'Battle Royale: rocks and trees block you where you see them', kind: 'fix',
     tags: ['Battle Royale'], items: [
      'Rocks and boulders now stop you at their real edge, not at an invisible box around them. No more getting stuck under an overhang or sinking into a rock\'s side.',
      'Rocks you can see a way up are now climbable: jump from ledge to ledge to get on top.',
      'Shots stop where they hit the rock, not at its invisible corners.',
      'Tree trunks block you at the bark, not a hand\'s width before it.']},
    {date: '2026-12-17', version: '2.113', title: 'Swipe between game types and see both at once', kind: 'feature',
     items: [
      'Swiping between game types now slides the next type\'s games in right beside the ones you\'re on, so you can see both while you swipe.']},
    {date: '2026-12-17', version: '2.112.2', title: 'The app is now called ASCoding', kind: 'fix',
     items: [
      'Installing the site as an app now names it ASCoding on your home screen, dock and app list.']},
    {date: '2026-12-17', version: '2.112.1', title: 'New ASCoding icon', kind: 'fix',
     items: [
      'The tab icon and the installed app icon are now the new tiger and bird logo.',
      'The installed app opens on a black background.']},
    {date: '2026-12-17', version: '2.112', title: 'Golf Tour: upgrades and online matches', kind: 'feature',
     cover: 'Level up, play friends', tags: ['Golf Tour'], items: [
      'Earn XP on every hole, with more for birdies, eagles, full rounds and harder difficulty.',
      'Spend it on Power, Accuracy (a slower swing meter), Spin control, Recovery and four club sets, from Stock to Legend.',
      'Prices climb with every upgrade you own, so you\'ll have to choose what your game needs.',
      'Play online: everyone in a room plays the same holes and wind, with a live leaderboard.',
      'The host picks Own stats or Even field, where upgrades are off for everyone.']},
    {date: '2026-12-17', version: '2.111', title: 'Leaderboards: Ranked, Unranked and Total boards', kind: 'feature',
     tags: ['Leaderboards'], items: [
      'Every score board has a new filter: Ranked, Unranked or Total.',
      'Unranked play now keeps its own scores, so practice shows up on the Unranked boards from today.',
      'Total puts ranked and unranked together: counts add up, bests take the better one.',
      'If another player\'s Ranked choice makes your match ranked, its wins and kills count as ranked too, not just your rating.',
      'Badges, tiers and miles still go by the Ranked boards.']},
    {date: '2026-12-17', version: '2.110', title: 'Search finds games even with typos', kind: 'feature',
     items: [
      'The game search now understands typos: "slipstrem", "shoter" or "suduko" still find the right game.',
      'Search by what a game is, not just its name: try "fps", "sports", "obby", "scary" or "chess".']},
    {date: '2026-12-17', version: '2.109', title: 'Swipe between game types', kind: 'feature',
     items: [
      'On a phone, swipe sideways on the games to jump to the next game type, and the tab bar follows your finger.',
      'The tab bar now stays at the top while you scroll down, so you can switch types from anywhere.']},
    {date: '2026-12-17', version: '2.108', title: 'Scribble Live: smooth drawing, start to finish', kind: 'feature',
     cover: 'Smoother drawing', tags: ['Scribble Live', 'Drawing', 'Online'], items: [
      'Your pen keeps up with your finger all turn: big, detailed pictures no longer slow down as they fill the page.',
      'Drawing now does about four times less work, so older phones and school laptops stay smooth too.',
      'Everyone watching still sees exactly the same picture, pixel for pixel.',
      'Play a round with 2 to 12 friends at ascoding11.com/sketchy.']},
    {date: '2026-12-17', version: '2.107', title: 'Golf Tour: sharper detail everywhere', kind: 'feature',
     cover: 'Rebuilt in detail', tags: ['Golf Tour', 'Graphics'], items: [
      'A new golfer: a real face, a knit polo with collar and buttons, creased trousers, saddle shoes and hands that grip the club.',
      'Trees rebuilt with bark, curved trunks, roots and layered boughs, and they sway in the wind.',
      'Up close the ground has blades of grass, grains of sand, gravel and pine straw.',
      'Bunkers have a turf lip and shade inside, so they look like real hollows.',
      'A cloth flag with the hole number ripples in the wind over a proper white cup.',
      'Every tee has a painted hole sign, a bench and its course\'s own markers. Fairways get 100, 150 and 200 posts and bunkers get rakes.',
      'Mountains show ridges, mesas show worn cliffs, and the Gullcrest lodge has lit windows, verandas and chimneys.',
      'On computers at High graphics, a soft glow and a little sharpening finish the picture.']},
    {date: '2026-12-17', version: '2.106.2', title: 'One Ranked player now makes the match ranked in every rated game', kind: 'fix',
     tags: ['Ranked'], items: [
      'If you chose Unranked and someone else in your online match chose Ranked, your rating now moves too. It used to work this way only in Boostball.',
      'It covers every game with a ranked rating, from Rumble Karts and Driftfall to Sky Duel, Lokop and Shell Crackers. In team games a Ranked teammate counts as well.',
      'The game tells you when it happens: "Ranked match: another player chose Ranked".',
      'A match where everyone chose Unranked still changes nothing.']},
    {date: '2026-12-17', version: '2.106.1', title: 'Boostball: smoother goal explosions', kind: 'fix',
     tags: ['Boostball'], items: [
      'The first goal of a match no longer makes the game hitch: every goal explosion is drawn ahead of time.',
      'Goal explosions shrink and fade away at the end instead of popping out of sight.',
      'The Captains\' Sandworm now moves smoothly the whole way, and Doomfire\'s sorcerer king is a real 3D figure that rises, catches lightning and burns away.']},
    {date: '2026-12-16', version: '2.106', title: 'Pitchside: real kits, a TV camera and sharper passing', kind: 'feature',
     cover: 'Closer to the action', tags: ['Pitchside'], items: [
      'Players get proper builds, printed kits with numbers, faces and hairstyles.',
      'A new TV camera sits lower and closer; press C for the wide view.',
      'Passes are zippier and the computer finds teammates more often.',
      'The crowd looks like real fans, and a washed-out pitch glitch is gone.']},
    {date: '2026-12-16', version: '2.105.5', title: 'Boostball: one Ranked player makes the match ranked', kind: 'fix',
     tags: ['Boostball'], items: [
      'If one player picks Ranked and another picks Unranked, the match now counts as ranked for both.',
      'Playing on Unranked? The game tells you when a match is ranked.',
      'Matches where everyone picked Unranked still count for nothing.']},
    {date: '2026-12-16', version: '2.105.4', title: 'Online games: less lag after a Wi-Fi hiccup', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Rimshot: after a Wi-Fi hiccup the guest\'s moves are back on time in about 3 seconds, where they could stay a third of a second late for 20.',
      'Every online game: other players are no longer shown further in the past for several seconds after one hiccup.',
      'Rimshot: Play in room no longer fails when part of the game didn\'t load on bad Wi-Fi.']},
    {date: '2026-12-16', version: '2.105.3', title: 'Boostball: bumps land every time', kind: 'fix',
     tags: ['Boostball'], items: [
      'Cars now bump exactly where they touch: nose, tail and corners, with no more bumps from a car that only passed close by.',
      'Online, a car you ram is always shoved, even on slow Wi-Fi.']},
    {date: '2026-12-16', version: '2.105.2', title: 'Leaf Sweep: Millbrook points you to the net holding the last leaves', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'When a garden\'s last leaves have floated into a net, the garden panel now names that net and says to empty it, instead of saying they are in your sack.']},
    {date: '2026-12-16', version: '2.105.1', title: 'Boostball: no Elo lost when you join a losing match', kind: 'fix',
     tags: ['Boostball'], items: [
      'Dropped into a match with your team already behind? Lose it and your Elo stays put.',
      'Turn it around and win, and you still gain Elo as usual.']},
    {date: '2026-12-16', version: '2.105', title: 'New Games pages for 40 of our games', kind: 'feature',
     items: [
      'ascoding11.com/play lists 40 games, each with how to play, controls and tips.',
      'Share a game\'s page with a friend and they can start playing from there.']},
    {date: '2026-12-16', version: '2.104.1', title: 'Rimshot: much less lag online', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Online matches now run through our own game server, so moves arrive much faster.',
      'Your baller moves the moment you press a key, even when you\'re not the host.']},
    {date: '2026-12-16', version: '2.104', title: 'Rimshot: redrawn players', kind: 'feature',
     cover: 'Redesigned players', tags: ['Rimshot'], items: [
      'Every baller and hero is redrawn, your own player too: shaped arms and legs, real jerseys, roomy shorts and high-top sneakers.',
      'New faces in profile that blink, shout and get dizzy, with beards, high-tops, mohawks and caps.',
      'Heroes wear real supersuits: gloves, tall boots, glowing seams, a belt buckle, masks with white lenses and capes that fly out behind.',
      'Clean outlines and cartoon shading on everyone, and slower computers switch to flat shading on their own to stay smooth.']},
    {date: '2026-12-16', version: '2.103', title: 'Smash Dudes: every fighter redrawn in more detail', kind: 'feature',
     cover: 'Sharper, detailed fighters', tags: ['Smash Dudes'], items: [
      'Faces in full: eyes that narrow when they attack, brows, noses and mouths, with Fang, Granite, Sprocket and Rime getting new masks, brows and helmets.',
      'New gear on everyone: gloves, wraps, knee pads, belts, boots with soles, and armour that fits each fighter.',
      'Blaze gets a headband and embers, Granite a lava heart and rock spikes, Zephyr a ponytail and a knotted sash, and Fang a tail tuft and fangs.',
      'Lumen gets bell sleeves and a crystal staff, Sprocket twin fuel tanks, Volt a glowing power pack, and Rime ice armour, a frosted cape and frosty breath.',
      'Slow computers skip the finest bits by themselves, so the game stays smooth.']},
    {date: '2026-12-16', version: '2.102.2', title: 'Bed Battles: cleaner stone, pixel bow and pillow', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Stone and basalt are redrawn by hand, felt edges are softer and bark is easier to see.',
      'The bow and feather pillow are pixel art in your hand too, and drawing the bow pulls the string back with the arrow on it.',
      'On a phone held upright you can now see what you\'re holding.']},
    {date: '2026-12-16', version: '2.102.1', title: 'Boostball: Doomfire turns green', kind: 'fix',
     tags: ['Boostball'], items: [
      'The Captains\' Doomfire goal explosion is now emerald green, and an iron-masked sorcerer king rises in the smoke with energy crackling between his hands.']},
    {date: '2026-12-15', version: '2.102', title: 'Rimshot: six superheroes and three new courts', kind: 'feature',
     cover: 'Superheroes hit the court', tags: ['Rimshot'], items: [
      'Six new superheroes join the nine ballers, each with a power you fire off with a full Heat meter.',
      'Voltrex speeds up, Skyburst gets rocket hops, Lodestar pulls the ball in, Glacier freezes you in place, Cinder throws a fireball no one can block and Bulwark puts up a force field.',
      'Three new courts: a Blacktop under street lamps, a Skyline rooftop at night and the neon Hero HQ.',
      'Sharper look all round, with glowing courts, capes, masks and power effects, and a bigger character select.',
      'Heroes work against the bot, with a friend on one keyboard and online.']},
    {date: '2026-12-15', version: '2.101', title: 'Bed Battles: new pixel-art blocks and gear, every click counts', kind: 'feature',
     cover: 'Fresh pixel-art look', tags: ['Bed Battles'], items: [
      'Every block is redrawn as crisp pixel art: grass, soil, stone, bricks, planks, basalt, blossom and team felt with clean edges.',
      'Swords, picks, axes, shears and the rest are new pixel-art items, held in 3D and shown in the hotbar and shop.',
      'Fast clicking works: every click swings straight away, even at 15–20 clicks a second.']},
    {date: '2026-12-15', version: '2.100', title: 'Bed Battles: faster fights, bows and a feather pillow', kind: 'feature',
     cover: 'Bows and knockback combos', tags: ['Bed Battles'], items: [
      'Every click swings now: time your hits to land the moment they can be hurt again.',
      'Hits pop people up and back, so you can chain combos and knock them off bridges.',
      'Sprint hits knock much harder: let go of forward and press it again between hits to keep them coming.',
      'New at the stall: a bow to pick people off bridges, and a feather pillow that sends them flying.',
      'Bots fight back harder: they sprint in, jump for critical hits and shoot from range.']},
    {date: '2026-12-15', version: '2.99.3', title: 'Rimshot: fairer custom players, new pictures', kind: 'fix',
     tags: ['Rimshot'], items: [
      'Players you build can now have up to 4 in a skill, and speed plus jump can add up to 6 at most, so no build beats the whole roster any more.',
      'Nav, Otis and Pip each moved a point or two so they keep up with the rest.',
      'New pictures of the all-male roster, and the creator fits better on small phones and iPads.']},
    {date: '2026-12-15', version: '2.99.2', title: 'Bed Battles: smarter bots and a sunrise finish', kind: 'fix',
     tags: ['Bed Battles'], items: [
      'Bots no longer freeze when an enemy is across a gap they can\'t bridge.',
      'Once the beds are gone, bots hunt down the last sleepers instead of wandering.',
      'Sunrise at 12:00 ends every match: the team with the most sleepers left wins.']},
    {date: '2026-12-15', version: '2.99.1', title: 'Leaf Sweep: no more getting stuck short of acorns', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Cleared every open garden but can\'t afford the next gate? It now opens for you, in every story.',
      'Saves that were already stuck are let through a moment after loading.']},
    {date: '2026-12-15', version: '2.99', title: 'Rimshot: create your own player', kind: 'feature',
     cover: 'Build your own player', tags: ['Rimshot'], items: [
      'Create player: pick a name, skin, hair, beard, kit colours and number, then spread 20 skill points across speed, jump, shooting, handles, defence and physicality.',
      'Every baller now has exactly 20 skill points, so the roster is evenly matched on paper; a few ratings moved by a point to get there.',
      'The whole roster is men now: Juno, Mara and Rosa are now Jax, Marco and Ross.',
      'Nav is no longer a joke pick: still slow and earthbound, but he can shoot and defend.',
      'Your player is saved in this browser and works against the bot, in 2 Players, in Practice and online.']},
    {date: '2026-12-15', version: '2.98.1', title: 'Flip Rider: inspired by Lucas Goldberg', kind: 'fix',
     tags: ['Flip Rider'], items: [
      'The Flip Rider menu now credits Lucas Goldberg, who inspired the game.']},
    {date: '2026-12-15', version: '2.98', title: 'Golf Tour: two new courses and a new look', kind: 'feature',
     cover: 'Two new courses', tags: ['Golf Tour'], items: [
      'Gullcrest Bluffs: 18 holes along the top of the sea cliffs, with wind-bent cypress, the ocean in play and a lodge on the headland.',
      'Peachwood Glen: 18 holes between towering pines, with azaleas and dogwood in bloom, white sand and still ponds.',
      'Every tree, bush and cactus is rebuilt with real leaves, needles and flowers.',
      'Redrock Canyon gets a sunset sky with pink clouds, sagebrush, ocotillo, prickly pear and palo verde.',
      'A new golfer with a full swing: knees, hips, shoulders and wrists all turn.']},
    {date: '2026-12-15', version: '2.97.1', title: 'Boostball: two new goal explosions for the Captains', kind: 'fix',
     tags: ['Boostball'], items: [
      'The site\'s two owners now have their own goal explosions: Sandworm, where a sandstorm rolls in and a giant sandworm bursts out of the pitch to swallow the ball, and Doomfire, with burning runes, lightning and a blast of red fire.',
      'Everyone in the match sees them when an owner scores; nobody else can wear them.']},
    {date: '2026-12-15', version: '2.97', title: 'Halfsky: back, easier and cleaner', kind: 'feature',
     cover: 'Back and easier', tags: ['Halfsky'], items: [
      'Halfsky is back on the Back Room page and the phone page.',
      'Every level now opens with a longer run-up and one lane at a time.',
      'Crystals and gap edges are more forgiving, and a slightly late press still jumps.',
      'The tightest jumps got more room, and Endless speeds up more slowly.',
      'A calmer sky, a slimmer progress bar and a menu that fits a phone held sideways.']},
    {date: '2026-12-15', version: '2.96', title: 'Rimshot: catch fire, new Shootout and a sharper arena', kind: 'feature',
     cover: 'Catch fire!', tags: ['Rimshot'], items: [
      'Make three in a row and you catch fire: burning sneakers, a flaming ball and a net that bursts into flames.',
      'New Shootout under Practice: 60 seconds of jump shots, with every 5th ball a money ball worth double.',
      'Shots leave a trail, green after a perfect release, and the net snaps back on a swish.',
      'The Gym has a big screen over the court and a shiny floor that mirrors the players.',
      'A swish, a rim-in and a bank shot each sound different now.']},
    {date: '2026-12-15', version: '2.95', title: 'Bed Battles: sprinting, sneaking and faster building', kind: 'feature',
     cover: 'Faster bridging and building', tags: ['Bed Battles'], items: [
      'Sprint with R or a double tap forward, and sneak with Shift to lean over edges without falling off.',
      'Blocks now go on the face you\'re looking at, so you can bridge backwards off an edge like a pro.',
      'New shears and axes: felt, planks, bricks and basalt each break fastest with the right tool.',
      'Hit while falling for a critical hit, sprint into a hit to knock harder, and long falls hurt.',
      'On phones, push the stick all the way to sprint and tap the new Sneak button. Keys can be changed in Controls.']},
    {date: '2026-12-15', version: '2.94', title: 'New Archive tab: every game we took off the lists', kind: 'feature',
     tags: ['Archive'], items: [
      'A new Archive tab at the end of the game types lists every game we took off the lists, grouped by type.',
      'It\'s a short list with small pictures that scrolls in its own box, so the page stays short.',
      'Tap Play to open any of them, with your saved progress still there. Game search finds them too.']},
    {date: '2026-12-15', version: '2.93', title: 'Smash Dudes: grabs and throws', kind: 'feature',
     cover: 'New grab and throws', tags: ['Smash Dudes'], items: [
      'Grab has its own button now (U, a touch button, or a gamepad\'s left trigger), and it goes straight through shields.',
      'Every throw has its own move: shove them forward, swing them over your head, launch them up or slam them into the floor.',
      'Pummel while you hold on, and mash to break free; a dial shows how long the hold has left.',
      'Computer players now grab anyone who hides behind a shield.']},
    {date: '2026-12-15', version: '2.92', title: 'Forkful: back on the lists, with a cleaner look', kind: 'feature',
     cover: 'Back and cleaner', tags: ['Forkful', 'Daily puzzles', 'Chess'], items: [
      'Forkful\'s daily chess puzzle is back on the Back Room page, the phone page and Daily Puzzles, and your old streak and practice rating carry on where they left off.',
      'A cleaner board and panel: the goal in big letters, smoother moves, and a wrong move slides back instead of jumping.',
      'When you finish, the result sits right under the goal: one square per move, your slips and your time, or your rating change in Practice.']},
    {date: '2026-12-15', version: '2.91', title: 'Poopdle is back, tidied up', kind: 'feature',
     cover: 'Back and cleaner', tags: ['Poopdle'], items: [
      'Poopdle, the daily word ladder to POOP, is back on the Back Room page, the phone page and Daily Puzzles.',
      'A cleaner word list: no gross or unkind words, and nicer start words every day.',
      'The Leaderboard is a trophy in the top bar, and the game fits properly with your phone sideways.',
      'Letters pop in as you type, and the goal does a little wave when you get there.',
      'Your old Poopdle stats are still there.']},
    {date: '2026-12-15', version: '2.90', title: 'Trivium: a new Basketball category', kind: 'feature',
     cover: 'New basketball category', tags: ['Trivium'], items: [
      'Trivium has a Basketball category with 159 new questions on the NBA, WNBA, college hoops, the Olympics, the rules and the game\'s history.',
      'Pick it in Quick play or for a live contest, and it turns up in Survival and Blitz too.',
      'Every answer comes with a fact, from Wilt Chamberlain\'s 100-point night to the first WNBA dunk.']},
    {date: '2026-12-15', version: '2.89.1', title: 'Search finds games by their old names', kind: 'fix',
     items: [
      'Search a game\'s old name, like Kerfuffle, Driftfall or Chromeline, and it shows the game, with a note saying what it\'s called now.']},
    {date: '2026-12-15', version: '2.89', title: 'Pitchside: new look and smoother players', kind: 'feature',
     cover: 'Sharper, smoother matches', tags: ['Pitchside'], items: [
      'Players now run, tackle, slide, dive and celebrate with fully jointed bodies.',
      'A white ring shows who your next pass goes to, and your player\'s number stays on screen.',
      'A key guide in the corner shows the controls for what you\'re doing (H hides it).',
      'New sky, sharper grass, bigger stands and a close-up on every goal scorer.']},
    {date: '2026-12-15', version: '2.88', title: 'Deepword: way more answers count', kind: 'feature',
     cover: 'Thousands more answers', tags: ['Deepword'], items: [
      'Nearly 200,000 new answers across hundreds of questions, so more of your picks count.',
      'Over 470 questions now take 800 or more answers, from vegetables to scientists to film jobs.',
      'Rare varieties, regional names and lesser-known picks now count, and most score deep.']},
    {date: '2026-12-15', version: '2.87', title: 'Golf Tour: three courses repainted', kind: 'feature',
     cover: 'Gorgeous new views', tags: ['Golf Tour', 'Graphics'], items: [
      'Every course has its own time of day: a gold afternoon by the sea at Saltmere, a clear morning under snow peaks at Pinecrown and the hour before sunset at Redrock.',
      'Far hills, mountains and mesas fade into haze, so each hole has a real view behind it.',
      'Fairways are mown in a diamond cross-cut, with striped greens and tees.',
      'Fuller trees, finer grass, layered red cliffs, a lighthouse off Saltmere and water that glitters towards the sun.',
      'A new golfer, with a long shadow that follows the swing.']},
    {date: '2026-12-15', version: '2.86.1', title: 'WWII: Frontline: cars you can climb on, and shots that hit what you aim at', kind: 'fix',
     tags: ['WWII: Frontline', 'Midnight Ops'], items: [
      'Shots at a car, a lorry or a crate now hit the metal or wood itself, not an invisible wall around it.',
      'Rounds that clear a bonnet, or go through a burnt-out car\'s empty windows, carry on through.',
      'Jump up onto a staff car\'s body or a wrecked car\'s bonnet and fight from up there.',
      'Huts, tents, walls and vehicles standing at an angle now stop you at their real edges.']},
    {date: '2026-12-15', version: '2.86', title: 'Pitchside: eleven-a-side soccer', kind: 'game',
     games: ['Pitchside'], img: 'm/thumbs/pitchside.jpg', tags: ['Pitchside', 'Soccer'], items: [
      'Pitchside is here: eleven-a-side soccer against the computer, filmed from the TV camera.',
      'Pass, play a through ball, whip in a cross and power up a shot to pick your corner.',
      'Keepers dive, catch and parry, and the ball rattles off the posts.',
      'Six clubs, three difficulty levels and 2, 4 or 6 minute halves, on a keyboard or a phone.']},
    {date: '2026-12-15', version: '2.85', title: 'Blitzline: new players, new stadium, tougher defense', kind: 'feature',
     cover: 'Rebuilt and tougher', tags: ['Blitzline'], items: [
      'Players are rebuilt with real joints: they crouch in stance, pump their arms, throw over the top, reach for catches, dive and go down the way they\'re hit.',
      'Score and the stadium erupts: the scorer leaps, the camera moves in and fireworks go off over the posts.',
      'The field is easy to read: team-colour end zones, orange pylons, a thick goal line that lights up as you close in, and a sideline that glows red before you step out.',
      'Pro and All-Star are harder: faster defenders, surer tackles, tighter coverage, and jukes that don\'t always work.']},
    {date: '2026-12-15', version: '2.84.2', title: 'Game ideas box is easier to read', kind: 'fix',
     items: [
      'The game ideas box under the games now has a solid background like the game cards, so it\'s easy to read over any theme.']},
    {date: '2026-12-15', version: '2.84.1', title: 'Describe your game idea', kind: 'fix',
     items: [
      'When you ask us to make a game, there\'s now a box to describe it: how you play it and what makes it fun.']},
    {date: '2026-12-15', version: '2.84', title: 'Two new looks: Doomsday and Dune Sea', kind: 'feature',
     cover: 'Make your choice', img: 'looks.jpg', tags: ['Doomsday', 'Dune Sea'], theme: true, items: [
      'Pick Doomsday for a storm-lit green citadel, or Dune Sea for drifting sand and a sandworm rising from the dunes.',
      'Your buttons turn green or brown to match, and a countdown next to the title ticks down to release night.',
      'Doomsday cards glow green, and Dune Sea leaves a layer of sand on every card.',
      'Change your pick or go back to Basic any time with 🎨 at the bottom of the page. Both looks run until Sunday night.']},
    {date: '2026-12-14', version: '2.83.3', title: 'Puffer Party: a new picture on its card', kind: 'fix',
     img: 'm/thumbs/puffer-party.jpg', tags: ['Puffer Party'], items: [
      'Puffer Party\'s card now shows its new Deepword pixel look: the big pixel pufferfish, the pixel fish around it and a Sea creatures round.']},
    {date: '2026-12-14', version: '2.83.2', title: 'Rampline: no more getting caught on the track', kind: 'fix',
     cover: 'No more glitches', tags: ['Rampline'], items: [
      'Rampline: the lip of a kicker, a big ramp or a gap no longer catches a fast car and stops it dead, or kicks it up as it takes off.',
      'Land a little short and you land on the road instead of bouncing back off its edge.',
      'Come out of a loop, a wall ride or a gap close to the edge and the start of the barrier ahead nudges you back onto the road, instead of stopping you or throwing you across it.',
      'Your car keeps its grip at the edge of a road with no barriers while its wheels are still on it, and a slow car slides down a loop\'s wall instead of hanging there.',
      'Your best times, ghosts and the boards all still count: runs from before replay exactly as they were driven.']},
    {date: '2026-12-14', version: '2.83.1', title: 'Scribble Live: smoother drawing on phones', kind: 'fix',
     cover: 'Smoother on phones', tags: ['Scribble Live'], items: [
      'Drawing with your phone held sideways, undo and clear no longer hide under the chat: the tools now sit in a column next to the picture.',
      'Quick taps on the colours and tools always count on an iPhone, instead of being taken as a zoom.',
      'If the artist leaves mid-turn, everyone still sees what the word was.',
      'Rejoin after guessing the word and you still know it.',
      'A message held back for being too fast stays in the box, so you can send it again.',
      'Invite links now go through the home page, like the other games.']},
    {date: '2026-12-14', version: '2.83', title: 'Puffer Party joins Deepword', kind: 'feature',
     cover: 'Hundreds of new categories', tags: ['Puffer Party', 'Deepword'], items: [
      'Puffer Party now uses Deepword\'s questions: hundreds of new categories, from word puzzles to topics you\'ve seen in Deepword.',
      'Answers are checked the way Deepword checks them, with the same spellings and near misses.',
      'Every answer you give shows how deep it is, from Shallows to Abyss, and the results show each player\'s deepest answer.',
      'A new pixel-art look to match Deepword, with pixel fish for every player and an air bar for the timer.',
      'Deepword\'s menu has a Puffer Party button, and Back takes you straight back to Deepword.']},
    {date: '2026-12-14', version: '2.82', title: 'A New tab with the ten newest games', kind: 'feature',
     items: [
      'A New tab sits right after Favorites: the ten newest games, the latest first.',
      'It updates by itself whenever a new game comes out, on computers and on the phone page.',
      'Star a game or press Play right from the tab, just like in the other tabs.']},
    {date: '2026-12-14', version: '2.81', title: 'Tumble Trials: a cleaner look', kind: 'feature',
     cover: 'A cleaner look', tags: ['Tumble Trials'], items: [
      'The slime under every course is now a calm, deeper colour that fades softly into the horizon, instead of a bright, busy sheet.',
      'Softer lighting keeps bright floors and beans from washing out to flat white.',
      'Fewer floating props in the sky, and the far ones blend into the haze.',
      'Name tags fade out with distance, so a crowd of beans is easier to read.']},
    {date: '2026-12-14', version: '2.80', title: 'New names for fourteen games', kind: 'feature',
     cover: 'New game names', tags: ['Back Room', 'Names'], items: [
      'Fourteen games have new names that say what they are. Your saved progress, skins, scores and invite links all carry over.',
      'Sketchy is now called Scribble Live.',
      'Driftfall is now called Battle Royale.',
      'Odd One Out is now called Props vs Hunters.',
      'Blackwade is now called Dark Splash.',
      'Coil is now called Slither Snake.',
      'Pulsebox is now called Geometry Run.',
      'Lanternhold is now called Tower Defense.',
      'Bunkfall is now called Bed Battles.',
      'Tread Duel is now called Tank Duel.',
      'Ringout is now called Sumo Duel.',
      'Fairwild is now called Golf Tour.',
      'Putterby is now called Putt Putt.',
      'Overdrop is now called Sloped.',
      'Chromeline is now called Flip Rider.',
      'Typing the old name after ascoding11.com/ still opens the game.']},
    {date: '2026-12-14', version: '2.79.1', title: 'Faster loading across the Back Room', kind: 'fix',
     items: [
      'Game pictures on the Back Room and What\'s new load in a fraction of the bytes, with the same sharpness.',
      'Point at a game\'s Play button and it starts loading before you click.']},
    {date: '2026-12-13', version: '2.79', title: 'Smash Dudes: Kerfuffle rebuilt with new fighters, powers and stages', kind: 'feature',
     cover: 'Bigger, faster, all new', tags: ['Smash Dudes', 'Platform fighter'], items: [
      'Kerfuffle is now Smash Dudes, with snappier controls: no more slow charge when you just want a quick hit.',
      'Eight redrawn fighters, two of them new: Volt with lightning and Rime with ice.',
      'Every fighter has quick hits up close, a long-range attack, a dash attack and powers of their own.',
      'Smash has its own button, and a Super bar fills as you fight for one huge finishing move.',
      'Grab and throw, parry a hit by shielding at the last moment, and watch the final blow in slow motion.',
      'Six detailed stages, including Magma Forge with lava geysers and Orbital Station with low gravity.',
      'Fixed fighters getting stuck inside the stage, and the camera no longer starts too close.']},
    {date: '2026-12-13', version: '2.78', title: 'Backrooms Escape: the monster has a face now', kind: 'feature',
     cover: 'New monster face', tags: ['Backrooms Escape', 'Horror'], items: [
      'Shine your flashlight on it: dead grey skin, sunken weeping eyes, split cheeks and a mouth full of fangs.',
      'Its jaw hangs open, and it gapes wide when it hunts you.',
      'When it spots you, it stops dead and stares before it comes.',
      'Get close and you can hear it breathing and its jaw clicking. Static creeps over your screen as it nears.',
      'Getting caught means its face, right in yours. Gentler scare still keeps that calm.']},
    {date: '2026-12-13', version: '2.77.3', title: 'Your school: The Stony Brook School added', kind: 'fix',
     items: [
      'The Stony Brook School (Long Island, New York) is now in the Your school list.']},
    {date: '2026-12-12', version: '2.77.2', title: 'Your school: Aiglon College and P.S. 87 added', kind: 'fix',
     items: [
      'Aiglon College (Switzerland) and P.S. 87 (New York) are now in the Your school list.']},
    {date: '2026-12-11', version: '2.77.1', title: 'Online games: less delay on other players', kind: 'fix',
     tags: ['Online games'], items: [
      'Spire, Turbo Trail, Escapade, Chromaflage, Updraft, Tumble Trials, Sky Duel and Kartwheel now send your position 20 times a second instead of 10, so you see other players closer to where they really are.',
      'Every online game on the game server does less work for each update it receives, which helps most in full rooms on slow laptops.']},
    {date: '2026-12-11', version: '2.77', title: 'Leaf Sweep: a new garden every week', kind: 'feature',
     cover: 'New garden every week', tags: ['Leaf Sweep'], items: [
      'Weekly Garden is a new story in Leaf Sweep: five walled areas, a cottage and a pond, laid out fresh every Monday.',
      'Everyone gets the same garden that week, so you can compare how fast you cleared it.',
      'Your time shows on the screen, along with how long until the next garden arrives.']},
    {date: '2026-12-11', version: '2.76', title: 'Rimshot: meet Nav', kind: 'feature',
     cover: 'New baller: Nav', tags: ['Rimshot'], items: [
      'Nav joins the roster: the lowest speed, jump, shooting, handles and defence in the game, but the most physicality.',
      'New PHY stat on every card: Nav bulldozes through defenders on a drive and barely moves when you drive into him.']},
    {date: '2026-12-11', version: '2.75', title: 'New games: Blitzline and Fastbreak', kind: 'game',
     games: ['Blitzline', 'Fastbreak'], img: ['m/thumbs/blitzline.jpg', 'm/thumbs/fastbreak.jpg'], tags: ['Blitzline', 'Fastbreak', 'Football', 'Basketball'], items: [
      'Blitzline: eight-on-eight football under the lights. Call the play, snap it and hit the receiver who breaks open.',
      'Juke tacklers, kick field goals with a meter, and pick Man, Zone or Blitz on defense.',
      'Fastbreak: three-on-three basketball on a full court. Hold to rise, let go at the top.',
      'Every shot really flies, so misses bounce off the rim and everyone crashes the boards.',
      'Six made-up teams in each, three difficulty levels, and touch controls on phones.']},
    {date: '2026-12-11', version: '2.74', title: 'A new Horror tab for the scary games', kind: 'feature',
     items: [
      'Blackwade, Stringwatch and Backrooms Escape now sit together in their own Horror tab, on computers and phones.']},
    {date: '2026-12-11', version: '2.73', title: 'Deepword: 125 new questions and a creature for every tier', kind: 'feature',
     cover: 'New questions and creatures', tags: ['Deepword'], items: [
      '125 new questions across all eight categories, from Disney villains and skateboard tricks to phobias and sound words.',
      'About 15,000 new answers, each ranked by how many people would say it.',
      'Every tier now has its own pixel creature: reel in a shell, a reef fish, a turtle, an octopus, a jellyfish or a treasure chest.',
      'The results show a dive log that charts how deep each answer took you.',
      'Each question shows an icon for its category.',
      'The Daily Dive draws from the bigger question bank from now on.']},
    {date: '2026-12-11', version: '2.72', title: 'Bunkfall: a new team bed battle on sky islands', kind: 'game',
     games: ['Bunkfall'], img: '/e63334287a3deaa3/m/thumbs/bunkfall.jpg', items: [
      'Four pajama crews on four floating islands. Guard your bed: while it stands, you wake up at home.',
      'Collect copper, silver and moonstone, shop at your stall, and bridge across the sky block by block.',
      'Break the other beds and knock everyone into the clouds. Last team standing wins.',
      'Solos or Duos against bots, or online rooms for up to 8 with an invite link.',
      'Plays on phones too, with a stick and Hit, Place and Jump buttons.']},
    {date: '2026-12-11', version: '2.71', title: 'Play any game ranked or unranked', kind: 'feature',
     items: [
      'Every game now has a Ranked | Unranked switch right next to its Leaderboard button.',
      'Ranked counts your scores, records and rating on the Leaderboards, just like before.',
      'Unranked is for practice: try things out without touching your rating or your records. Play time still counts.']},
    {date: '2026-12-10', version: '2.70', title: 'Tell us what game to make next', kind: 'feature',
     items: [
      'Under the games there\'s now a box to type the game you want us to make. Send it in one tap.']},
    {date: '2026-12-10', version: '2.69.3', title: 'The "Want more games?" note reads normally again', kind: 'fix',
     items: [
      'Under the games, the note\'s words were squeezed into a column one word wide. They\'re back on one line, with Ask for it back on its own row below.']},
    {date: '2026-12-10', version: '2.69.2', title: 'Rank tags fit their card in the Online list', kind: 'fix',
     items: [
      'Opening Show everyone no longer lets "#1 this week" and "#2 all time" spill out of a player\'s card. Where there isn\'t room they shrink to just "#1".']},
    {date: '2026-12-10', version: '2.69.1', title: 'The Online list is back above the games', kind: 'fix',
     items: [
      'On big screens the Online, Party and Playing now panels were squeezed into a column on the side. They\'re full width above the games again, on every screen.']},
    {date: '2026-12-10', version: '2.69', title: 'Tread Duel: play a friend online', kind: 'feature',
     cover: 'Play online now', tags: ['Tread Duel'], items: [
      'Tread Duel has an Online mode: make a room, send a friend the invite link and duel one on one from two computers or phones.',
      'The host picks the arena, the rounds to win and whether pickups are on, and can start a rematch straight from the results.',
      'Your keys, controllers and the phone stick and Fire button all work online, and the bot and 2 Players modes are just as before.']},
    {date: '2026-12-10', version: '2.68', title: 'Sandspike: play a friend online', kind: 'feature',
     cover: 'Play online now', tags: ['Sandspike'], items: [
      'New Online 1v1 mode: make a room and send a friend the invite link or the code.',
      'Pick your player, and the host picks the match length and the beach.',
      'Works on phones too, with the same touch buttons as against the bot.',
      'Ask for a rematch when the match is over, or go back to the room to change players.']},
    {date: '2026-12-10', version: '2.67', title: 'Ringout: play a friend online, and a tougher bot', kind: 'feature',
     cover: 'Online and tougher', tags: ['Ringout'], items: [
      'New Online mode: make a room, send a friend the link, and wrestle 1 v 1 from anywhere, on a computer or a phone.',
      'The bot is smarter on Normal, Hard and Expert: it keeps out of reach, reads your shoves, braces at the edge and stops walking itself out of the ring.',
      'Easy plays just like before, for anyone new.']},
    {date: '2026-12-10', version: '2.66', title: 'Rimshot: play online, and shots that need good timing', kind: 'feature',
     cover: 'Play online now', tags: ['Rimshot', 'Online 1v1'], items: [
      'Play Rimshot one on one with a friend online: make a room and send them the link, on a computer or a phone.',
      'The green band on the shot meter is much thinner, and only a release inside it is close to a sure thing.',
      'Let go early or late and the shot usually comes up short; long shots and a hand in your face make it harder still.',
      'Layups can miss now too, and the bots shoot by the same rules, so every level is still a fair game.']},
    {date: '2026-12-10', version: '2.65.1', title: 'Kerfuffle: online rooms work again', kind: 'fix',
     cover: 'Online fixed', tags: ['Kerfuffle'], items: [
      'Quick match, room codes and invite links get you into a room again instead of showing an error.',
      'Knocking out another player online now counts as your knockout, for everyone and on the Leaderboards.']},
    {date: '2026-12-10', version: '2.65', title: 'Glidepuck: a slower puck and online play', kind: 'feature',
     cover: 'Slower puck, online play', tags: ['Glidepuck'], items: [
      'The puck moves slower, so rallies are easier to follow and every save feels earned.',
      'The bots were tuned to the slower puck, so each level is still a fair fight.',
      'New Online 1v1: pick a room code, send a friend the invite link and play on two devices.',
      'Online, you always defend the bottom of your own screen.']},
    {date: '2026-12-10', version: '2.64', title: 'New game: Fairwild', kind: 'game',
     games: ['Fairwild'], img: 'm/thumbs/fairwild.jpg', tags: ['Fairwild', 'Golf'], items: [
      'Real golf, full length: drives, irons, wedges and putts on three 18-hole courses.',
      'Play by the sea at Saltmere Links, among the pines at Pinecrown or in the desert at Redrock Canyon.',
      'Time your swing with a three-press meter. Miss the line and the ball hooks or slices.',
      'Wind, rough, bunkers, water, spin and sloping greens all change your shot, so par is hard to make.',
      'Play 3, 9 or 18 holes. Your round saves after every shot, so you can stop and come back later.']},
    {date: '2026-12-10', version: '2.63', title: 'Backrooms Escape: a much scarier Level 0', kind: 'feature',
     cover: 'Scarier than ever', tags: ['Backrooms Escape', 'Horror'], items: [
      'The thing down there is taller, thinner and hunched under the ceiling, and it moves in sudden jerks.',
      'Lights die around it and flicker harder as it gets close, while the hum warps and your heartbeat grows louder.',
      'Sometimes you glimpse it at the end of a hallway, and then it\'s gone.',
      'Lights go out down corridors, doors slam somewhere, and whispers pass from ear to ear.',
      'Getting caught is far worse now. Gentler scare still turns that off.']},
    {date: '2026-12-10', version: '2.62', title: 'Ask for a game back', kind: 'feature',
     tags: ['Feedback'], items: [
      'Miss a game we took away? At the end of the games, pick it from the list and ask for it back.',
      'You can also say what you\'d change in it.',
      'It\'s at the bottom of the games on the phone page too.']},
    {date: '2026-12-10', version: '2.61', title: 'Favorites: star the games you love', kind: 'feature',
     cover: 'Star your favorites', tags: ['Favorites'], items: [
      'Every game now has a star in its corner: tap it to make the game a favorite.',
      'Your favorites get their own tab, Favorites, first in the row of game types, and the page opens on it whenever you have some.',
      'When the tabs don\'t all fit, swipe or scroll the row of tabs sideways to see the rest.',
      'Favorites are yours alone: they\'re kept in your browser, and if you sign in with Google they follow you to your other devices.',
      'Works on the phone page too.']},
    {date: '2026-12-10', version: '2.60', title: 'Deepword: way more answers on every question', kind: 'feature',
     cover: 'Way more answers', tags: ['Deepword'], items: [
      'Every question now takes far more right answers: hundreds on most, thousands on the big ones.',
      'Every question has real deep answers to find, including a Seafloor find worth 100.',
      'Lots of wrong answers that used to sneak in no longer count.',
      'New 2026 films, songs, games and roller coasters count too.']},
    {date: '2026-12-10', version: '2.59', title: 'New game: Stringwatch', kind: 'game',
     games: ['Stringwatch'], img: 'm/thumbs/stringwatch.jpg', tags: ['Stringwatch', 'Horror'], items: [
      'Survive the night shift at a haunted puppet theatre, from midnight until 6 AM.',
      'Watch eight security cameras, light the doorways and drop the steel shutters when something is standing there.',
      'Four puppets come for you in four different ways, and your battery never lasts long enough.',
      'Five nights that get harder, plus an Encore for anyone who survives the week.',
      'Play it on a phone too, and turn on Calm mode if you want fewer jump scares.']},
    {date: '2026-12-10', version: '2.58', title: 'New game: Backrooms Escape', kind: 'game',
     games: ['Backrooms Escape:backrooms-escape'], img: 'm/thumbs/backrooms-escape.jpg', tags: ['Backrooms Escape', 'Horror'], items: [
      'A new first-person horror game: you\'ve noclipped into the endless yellow rooms of Level 0.',
      'Find five lost tapes, then reach the green EXIT door before the tall thing that lives there finds you.',
      'It follows sounds and chases on sight: crouch to stay quiet, run to break away, and watch your sanity in the dark.',
      'A new maze every run, Easy, Normal and Nightmare, and your best escape time for each. Plays on phones too.']},
    {date: '2026-12-10', version: '2.57', title: 'Leaf Sweep: four new stories, 20 new gardens', kind: 'feature',
     cover: '20 new levels!', tags: ['Leaf Sweep'], items: [
      'Four new stories with five gardens each, picked from the Stories button on the title.',
      'Hollow Farm is the gentlest: a farmhouse garden, a barnyard, raised beds, a paddock and a pond meadow.',
      'Ferry Street Allotments is busier: bean rows, sheds, pumpkins and beds for the leaves to catch on.',
      'Hollin College has stone courts where leaves slide far, a cloister full of pillars and a big deer lawn.',
      'Ashcombe Castle is the hardest: thick leaves, a knot garden with no chutes and the keep terrace.']},
    {date: '2026-12-10', version: '2.56', title: 'Badges: a new Toilet Attendant badge', kind: 'feature',
     cover: 'New crew badge', tags: ['Badges'], items: [
      'A new crew badge, Toilet Attendant, given by the Captains. It sits below Economy, whatever your miles.',
      'Cooper is no longer Vice Captain. He\'s now the site\'s first Toilet Attendant.']},
    {date: '2026-12-10', version: '2.55', title: 'The Back Room: clearer puzzles, and tabs on the phone page and Daily Puzzles', kind: 'feature',
     cover: 'Fewer, clearer puzzles', tags: ['Back Room', 'Daily Puzzles', 'Phone page'], items: [
      'Today\'s puzzles are big covers now: each one shows the game itself, with its name across the picture and one line on what it is.',
      'The phone page works in tabs like the Back Room: pick Cars, Shooters, Parkour, Party, Puzzles or Arcade instead of scrolling past every game. It opens on the tab you used last.',
      'Daily Puzzles has tabs too: To play, Done and All, with a cover for every puzzle and today\'s result on each one.',
      'Both pages have the Back Room\'s look now: black or white to match your device or the theme you pick, with maroon and orange, and blue for winter.',
      'Eight games hardly anyone played have left the lists: Patchwork Tower, Fourcast, Flickerwood, Halfsky, Warmer, Tidewick, Poopdle and Forkful.',
      'Your saved progress is kept, your daily streak is not affected, and an old link or bookmark to one of them still opens it.']},
    {date: '2026-12-10', version: '2.54', title: 'New game: Kerfuffle', kind: 'game',
     games: ['Kerfuffle:kerfuffle'], img: 'm/thumbs/kerfuffle.jpg', tags: ['Kerfuffle', 'Platform fighter', 'Online · up to 4'], items: [
      'Kerfuffle is a new platform fighter for up to four: knock everyone else off the stage, and the more damage you have taken, the further each hit sends you flying.',
      'Six fighters to pick from, each with its own speed, weight and four special moves, on four stages in the sky.',
      'Quick attacks, smash attacks you charge by holding the button, shields, rolls and dodges, and you can grab the corner of the stage to climb back up.',
      'Fight the computer, share a keyboard with a friend, or play online in a room or a Quick match. It works with a gamepad and on a phone too.',
      'Online wins and knockouts go on the Leaderboards.']},
    {date: '2026-12-10', version: '2.53', title: 'New game: Sketchy', kind: 'game',
     games: ['Sketchy'], img: 'm/thumbs/sketchy.jpg', tags: ['Sketchy', 'Drawing', 'Online'], items: [
      'Scribble Live is a drawing and guessing party game for 2 to 12 players: take turns drawing a word while everyone else guesses in the chat.',
      'Guess fast for more points. You\'re told when you\'re close, and letters show up as hints as time runs out.',
      '1,000 words in 16 topics. Play them all, or make a private room and pick only the topics you want, or add your own words.',
      'Press Play! to join a public room, or create a private room and send friends the invite link.',
      'The chat stars out rude words, never shows a right answer, and lets you mute or vote to kick a player.',
      'Open it by typing ascoding11.com/sketchy.']},
    {date: '2026-12-10', version: '2.52', title: 'Sudoku: Ninefold has a new name and a new look, and clearer puzzle covers', kind: 'feature',
     cover: 'New name, new look', tags: ['Sudoku', 'Daily Puzzles'], items: [
      'Ninefold is now called Sudoku. Your streak, stats and games in progress are all still here.',
      'A cleaner board in the site\'s colours, light or dark to match your device, and blue for winter.',
      'Pause the clock, see how many of each number are left, and watch rows, columns and boxes light up as you finish them.',
      'Fixed: on a computer, most of the Sudoku board was pushed off the left of the screen.',
      'New covers for Hunch, Nearword, Hotspot, Yardstick, Deepword, Trivium, Mainstream and Thereabouts show what each game is at a glance, and they load faster.']},
    {date: '2026-12-10', version: '2.51.1', title: 'The Back Room: games closer to the top', kind: 'fix',
     cover: 'Games up top', tags: ['Back Room'], items: [
      'On a computer, Hot right now, Playing now, Party and Online sit in a column beside the games, so the game tabs start right under What\'s new.',
      'Fixed the Back Room sometimes showing half of its new look (big coloured buttons and the old fonts) until the page was refreshed.']},
    {date: '2026-12-10', version: '2.51', title: 'The Back Room: a new look, with game tabs', kind: 'feature',
     cover: 'A whole new look', tags: ['Back Room'], items: [
      'The Back Room now looks like the home page: black and white, with maroon and orange, and blue and white for the holidays.',
      'Game types are tabs now: pick Cars, Shooters, Parkour, Party, Puzzles or Arcade instead of scrolling through every game. A search still looks through all of them.',
      'Every game card has a new cover, with the game\'s name across its picture.',
      'The Online panel is one slim row until you open it. Show everyone lists everybody here, and it stays the way you left it.',
      'The holiday look has a deeper blue and more snow.',
      'The partner banner matches the page in dark, light and the holiday look.']},
    {date: '2026-12-10', version: '2.50', title: 'Deepword: a pixel-art dive, best answers at the end', kind: 'feature',
     cover: 'All new pixel look', tags: ['Deepword'], items: [
      'Deepword is pixel art now: the screens, the letters, the ocean and the Blowfish Brawl fish.',
      'The ocean is deeper and more alive, with light shafts, far-off schools of fish, marine snow, glowing plankton and the dark closing in as you sink.',
      'While you play, the card only says how your own answer did. How many answers count, and the best answers, wait for the end.',
      'On the results screen, tap a prompt to open its best answers: the Seafloor find, the Abyss answers, the most said, and every answer.',
      'The zone name now shows in open water instead of behind the card.']},
    {date: '2026-12-10', version: '2.49', title: 'Boostball: leaving a ranked match early now costs Elo', kind: 'feature',
     cover: 'No more rage quits', tags: ['Boostball'], items: [
      'Leave an online match while your team is losing or tied and it counts as a loss in Elo.',
      'The other team gets the win they would have had, even if you close the tab.',
      'Leaving while your team is ahead changes nothing, and a short Wi-Fi drop that reconnects doesn\'t count.']},
    {date: '2026-12-09', version: '2.48', title: 'New game: Sandspike', kind: 'game',
     games: ['Sandspike'], img: 'm/thumbs/sandspike.jpg', tags: ['Sandspike', 'Volleyball', '2 players'], items: [
      'Sandspike is one-on-one beach volleyball: play the bot, or a friend on the same keyboard (WASD against the arrows) or with two controllers.',
      'One Hit button does it all: bump on the sand, hold back to set it up for yourself, then jump at the net and spike it.',
      'Hold Hit to power your serve, jump first for a jump serve, and dive for the low ones.',
      'Five players with their own strengths, four bot levels from Easy to Expert, matches to 7 or 15, and three beaches: noon, sunset and night.',
      'Your wins, win streak and spike winners against the bot go on the Leaderboards.',
      'Open it by typing ascoding11.com/sandspike.']},
    {date: '2026-12-09', version: '2.47', title: 'New game: Glidepuck', kind: 'game',
     games: ['Glidepuck'], img: 'm/thumbs/glidepuck.jpg', tags: ['Glidepuck', 'Air hockey', '2 players'], items: [
      'Glidepuck is air hockey: play the bot, or a friend on the same keyboard (WASD against the arrows) or with two controllers.',
      'On a phone or tablet, lay it flat between you and each drag in your own half: your score and messages face you.',
      'Move into the puck to hit it hard, bank it off the rails, and don\'t sit on it: after 8 seconds on one side it goes across.',
      'Four bot levels from Easy to Expert, matches to 7 or a quick one to 5, and three tables: classic wood, an ice rink and a sunset arcade.',
      'Your wins and goals against the bot and your best winning streak go on the Leaderboards.',
      'Open it by typing ascoding11.com/glidepuck.']},
    {date: '2026-12-09', version: '2.46', title: 'New game: Ringout', kind: 'game',
     games: ['Ringout'], img: 'm/thumbs/ringout.jpg', tags: ['Ringout', 'Wrestling', '2 players'], items: [
      'Ringout is a push-out wrestling duel in a round ring: play the bot, or a friend on the same keyboard (WASD against the arrows) or with two controllers.',
      'Shove, Brace and Sidestep each beat another: a shove into a brace bounces off, and a well-timed sidestep sends the shover sliding toward the edge.',
      'Near the edge you teeter: push back toward the middle fast and you can still stay in.',
      'Six animal wrestlers, four bot levels from Easy to Expert, and three rings: a clay courtyard, a slippery ice floe and a rooftop at night.',
      'Your wins against the bot and your best winning run go on the Leaderboards.',
      'Open it by typing ascoding11.com/ringout.']},
    {date: '2026-12-09', version: '2.45', title: 'New game: Tread Duel', kind: 'game',
     games: ['Tread Duel'], img: 'm/thumbs/tread-duel.jpg', tags: ['Tread Duel', 'Tanks', '2 players'], items: [
      'Tread Duel is a top-down tank duel: play the bot, or a friend on the same keyboard (WASD against the arrows) or with two controllers.',
      'Turn, drive and fire. Shells bounce off walls twice, so you can bank a shot round a corner, but your own shells can hit you too.',
      'One hit wins the round, and the first to five rounds takes the match.',
      'Six arenas, from a dusty depot to a frozen lake where tanks slide, with crates to break and pickups you can switch off: Rush, Shield and Mine.',
      'Four bot levels from Easy to Expert. Your wins and your best winning run against the bot go on the Leaderboards.',
      'Open it by typing ascoding11.com/tread-duel.']},
    {date: '2026-12-09', version: '2.44.1', title: 'Covers say the game\'s name at the top', kind: 'fix',
     items: [
      'Each cover in What\'s new now has the game\'s name across the top instead of Back Room, so you can see whose news it is at a glance.']},
    {date: '2026-12-09', version: '2.44', title: 'New game: Rimshot', kind: 'game',
     games: ['Rimshot'], img: 'm/thumbs/rimshot.jpg', tags: ['Rimshot', 'Basketball', '2 players'], items: [
      'Rimshot is one-on-one streetball at a single hoop: play the bot, or a friend on the same keyboard (WASD against the arrows) or with two controllers.',
      'Hold Shoot to jump and let go at the top of the jump: a green release goes in unless someone has a hand in your face.',
      'Drive in to dunk or lay it up, jump to block shots on the way up, reach in for steals, and fill your Heat meter for an ankle-breaker.',
      'Eight ballers with their own strengths, four bot levels from Easy to Expert, three courts and a practice mode with no clock.',
      'Your wins and dunks against the bot and your best practice streak go on the Leaderboards.',
      'Open it by typing ascoding11.com/rimshot.']},
    {date: '2026-12-09', version: '2.43', title: 'A new look for What\'s new', kind: 'feature',
     items: [
      'What\'s new is a newsstand now: every new game and every big game update gets its own magazine cover, made from a picture of the game.',
      'Click or tap a cover to read the whole story, with a big Play button that opens the game right away and Next story to keep reading.',
      'Scroll the covers sideways or use the arrows. The last one, In brief, lists the latest small fixes and changes.',
      'All updates still opens the full list of every change.']},
    {date: '2026-12-09', version: '2.42', title: 'Six new stories', kind: 'feature',
     tags: ['Flood Crew', 'Leaf Sweep'], items: [
      'Flood Crew: three new stories of four jobs each, on their own tabs on the job board once Marlow Row has a star.',
      'Spring Tide: a harbour town where the tide decides when water can leave. Drop in flood boards, shut the sluice and pump while the sea is out.',
      'The Big Thaw: break frozen drains with an ice bar, shovel the snow and shut off pipes before they burst, in a hill village.',
      'Night Shift: a city at night in the rain. Lift the manholes, bung the gullies when the sewer pushes back and reset a tripped breaker.',
      'Leaf Sweep: three new stories, each with its own save. Clear the Front Yard, then press Stories on the title screen to pick one.',
      'Gull Point: a lighthouse garden where gusts of wind move the leaves too. Put up hurdles to steer them.',
      'Millbrook: an old mill\'s water garden. Push leaves into the brook and empty the nets they float down to.',
      'Lantern Night: shake the trees, tip the stall awnings and use a leaf vacuum while a village gets ready for its lantern walk.']},
    {date: '2026-12-09', version: '2.41', title: 'Deepword: more right answers, fairer scores', kind: 'feature',
     cover: 'More right answers', tags: ['Deepword'], items: [
      'Far more right answers count now, niche ones included: small towns, rivers, wild animals, dishes, players and much more.',
      'Every question scores the same way: the answers most people would say sit in the Shallows (10), rarer ones sink deeper, and answers hardly anyone says reach the Abyss (90).',
      'Some questions have a Seafloor find: one rare answer that is worth 100 that day.',
      'On some questions, answers that only feel rare, because lots of divers reach for them, score 30 at most.',
      'An answer written another way still counts: spaces, hyphens, plurals, accents and British or American spellings.',
      'Small typos in common answers are fixed for you, and a near miss on a rare answer gets a “Did you mean” button instead of a guess.',
      'Your results show how many of today\'s divers you went deeper than, and your best depth starts again on the new scale.']},
    {date: '2026-12-08', version: '2.40.1', title: 'Odd One Out: walls stay solid', kind: 'fix',
     img: 'm/thumbs/odd-one-out.jpg', tags: ['Odd One Out', 'Fix'], items: [
      'Squeezing between an object and a wall could push you into the wall, which set off the out-of-bounds warning, or pop you out on the other side. That no longer happens on any map: you stop at the wall and slide along it.',
      'It happened most on Willow Lane and in Brightside Office, around shelves and boxes that stand close to a wall.',
      'A sofa or a bench squeezed between two things could freeze there for good. Now it can slide its way out.']},
    {date: '2026-12-08', version: '2.40', title: 'Odd One Out: two new maps', kind: 'feature',
     cover: 'New maps added!', img: 'm/thumbs/odd-one-out.jpg', tags: ['Odd One Out', 'New maps'], items: [
      'New map: Kapok Creek, an expedition camp deep in the rainforest. Hide among the tents, the roots of a giant kapok tree, a mushroom hollow with a waterfall, old stone ruins, a field lab and a river dock.',
      'New map: Comet Clipper, a friendly little starship. Hide in the cargo hold, the greenhouse, the mess hall, the sick bay, the bunks, the drive room with its glowing reactor, or up on the flight deck.',
      '36 new things to turn into across the two maps, from a pebble pile, a bunch of bananas and a stone idol to a space helmet, a helper bot and a spare spacesuit.',
      'Pick Jungle or Ship in the Map switch: in practice from the menu, or in the lobby if you are the host. Rotate now goes through all five maps.']},
    {date: '2026-12-08', version: '2.39.1', title: 'Odd One Out: small props are easier to hit, and slower', kind: 'fix',
     img: 'm/thumbs/odd-one-out.jpg', tags: ['Odd One Out', 'Balance'], items: [
      'Tiny objects like the soda cup were close to impossible to shoot. Anything smaller than a shipping box now has a hit box about half a metre across, so a shot that only just misses it still counts.',
      'Size changes your speed a lot more: a soda cup is properly slow now, and a tall plant or a sofa is nearly as quick as a hunter.',
      'Nobody gets hit through a wall, a shelf or a table top, and bigger objects are hit exactly as before.']},
    {date: '2026-12-08', version: '2.39', title: 'The ASCoding logo is on the site', kind: 'feature',
     tags: ['Website'], items: [
      'The ASCoding logo, the tiger and the phoenix with the AS, now stands big beside the name at the top of the home page, and above it on a phone.',
      'It\'s also in the top bar of the home page and the site\'s other pages, in place of the little ring.',
      'There are two versions: white letters on the dark pages, and black letters when you pick Light in the theme switch.']},
    {date: '2026-12-08', version: '2.38.3', title: 'The home page loads faster', kind: 'fix',
     tags: ['Website'], items: [
      'The wind animation at the top of the home page and its three shapes now show up within a second or two, instead of waiting for every picture further down the page, which could take 10 seconds on a slow connection.',
      'The project pictures on the home page are smaller downloads that look the same, and the ones you can\'t see yet load after the rest of the page, so opening it uses much less data.']},
    {date: '2026-12-08', version: '2.38.2', title: 'The theme switch says what Auto does', kind: 'fix',
     tags: ['Website'], items: [
      'On the home page, the site\'s pages, Boxed and Hype Cycle Exchange, Auto in the theme switch now says "dark on this page", since those pages stay dark unless you pick Light.',
      'Where Auto really does follow your device\'s light or dark mode, like the Back Room, it still says so.']},
    {date: '2026-12-08', version: '2.38.1', title: 'New pictures for Boxed and Hype Cycle Exchange', kind: 'fix',
     tags: ['Boxed', 'Hype Cycle Exchange'], items: [
      'Boxed and Hype Cycle Exchange have new pictures on their cards and in the home page\'s preview window, showing their new dark grey look.',
      'Hype Cycle Exchange\'s tile on the phone page is new too, and so is the picture that shows up when you share a link to either game.']},
    {date: '2026-12-08', version: '2.38', title: 'Hype Cycle Exchange gets the new look', kind: 'feature',
     tags: ['Hype Cycle Exchange'], items: [
      'Hype Cycle Exchange now matches the home page: dark grey, with the same lettering, cards and buttons.',
      'Prices, money and the clock are easier to read, and green and red only ever mean up and down.',
      'Showing it on a classroom projector? Pick Light in the new theme switch at the top right for a bright, high-contrast version.']},
    {date: '2026-12-08', version: '2.37', title: 'Boxed matches the home page', kind: 'feature',
     tags: ['Boxed'], items: [
      'Boxed now matches the rest of the site: dark grey, with the home page\'s lettering, cards and buttons, and the problems still on a white sheet.',
      'The answer bubbles are orange and fill in when you pick one; when you check, the right answer turns green and a wrong pick turns red.',
      'Showing it on a projector? Pick Light in the theme switch at the top right for a light grey version.']},
    {date: '2026-12-08', version: '2.36.1', title: 'The top bar\'s pages are black like the home page', kind: 'fix',
     tags: ['Website'], items: [
      'Web Development Projects, Productivity, Engineering Projects and Marketplace now use the home page\'s exact black colours instead of dark grey.',
      'About, Contact, Terms and the page-not-found page are black too.',
      'Pages inside a project, like Docket, Prompted, Project Daedalus and the guides, keep a slightly lighter grey so you can tell you\'ve stepped inside one.']},
    {date: '2026-12-08', version: '2.36', title: 'The site\'s pages match the home page', kind: 'feature',
     tags: ['Website'], items: [
      'Web Development Projects, Productivity, Engineering Projects and Marketplace now look like the home page: dark grey instead of plain white, with the same top bar, lettering and buttons.',
      'Docket, Prompted, Project Daedalus, the guides and the About, Contact and Terms pages match too.',
      'Prefer it light? Pick Light in the theme switch at the top right for a light grey version.']},
    {date: '2026-12-07', version: '2.35', title: 'A new exclusive goal explosion', kind: 'feature',
     cover: 'New goal explosion', tags: ['Boostball'], items: [
      'Boostball has a second goal explosion made for just one player. You\'ll know it when you see it.']},
    {date: '2026-12-07', version: '2.34', title: 'Home page: faster wind, new shapes', kind: 'feature',
     tags: ['Home page'], items: [
      'The wind tunnel on the home page blows almost twice as fast.',
      'The car is now an F1 car and the satellite is simpler, both as plain silhouettes.',
      'The chart is a perfect square, with only its green and red lines in colour. You can still drag all three through the wind.']},
    {date: '2026-12-07', version: '2.33', title: 'New daily puzzle: Forkful', kind: 'game',
     games: ['Forkful'], img: 'm/thumbs/forkful.jpg', tags: ['Daily puzzles', 'Chess'], items: [
      'Forkful is a chess puzzle a day: find the move that mates or wins material, then keep going while the other side\'s replies play themselves.',
      'Monday\'s puzzle is the easiest and Sunday\'s the hardest. A wrong move is taken back so you can try again, and Hint shows the piece, then the move.',
      'Practice gives you as many puzzles as you like, with a rating that climbs as you solve them cleanly, so they get harder as you go.',
      'Tap or drag the pieces, on a computer or a phone, either way up.']},
    {date: '2026-12-07', version: '2.32', title: 'Slipstream: ghost laps and Drive alone', kind: 'feature',
     cover: 'Race your ghost', tags: ['Slipstream'], items: [
      'New Drive alone mode: just you on the track, no bots, starting from pole.',
      'Your best lap on each track now comes back as a see-through ghost car you can race, in Drive alone and Practice vs bots.',
      'While you drive, a panel shows your ghost\'s time, how far ahead or behind you are, and the track record from the Leaderboards.',
      'Beat your ghost and you get a New best lap banner (and Track record pace if you beat the record).',
      'Turn the ghost on or off from the menu, the lobby, or the 👻 button while you drive. The game remembers your choice.',
      'Ghosts can\'t touch you: no crashes, no slipstream, and they never change results, ratings or stats. Online races are unchanged.']},
    {date: '2026-12-07', version: '2.31', title: 'My replays', kind: 'feature',
     cover: 'Keep your replays', tags: ['Replays', 'Slipstream', 'Boostball', 'Driftfall'], link: {text: 'Open My replays', href: '/e63334287a3deaa3/replays/'}, items: [
      'Your replay clips from Slipstream, Boostball and Driftfall are now kept in My replays, so you can watch them again later.',
      'Open My replays from the games page, the phone version, or the clip panel after a race or match.',
      'Play, save, share or delete any clip. Your newest 10 are kept, only on your own device, and nothing is uploaded.']},
    {date: '2026-12-07', version: '2.30', title: 'Tumble Trials: fairer courses', kind: 'feature',
     img: 'm/thumbs/tumble-trials.jpg', tags: ['Tumble Trials'], items: [
      'Crown Dash: a step now takes you off the end of the barrel up to the top tier, and a rail round the crown deck stops the crowd shoving you off the back.',
      'Barrel Roll Row: the barrels turn a little slower, so it takes balance rather than luck.',
      'Springboard Skyway: the drifting platforms are wider, and a new checkpoint on the sky lane means a slip there no longer sends you back to the start.',
      'Whirligig Way has two new checkpoints (after the second disc and before the belts), and the hammers swing a little slower.',
      'Sink or Skip: stepping stones and planks turn red and shake harder before they sink, so you can see it coming.',
      'Log Jam Lane: smaller gaps where the second and third lanes start, and the logs in those lanes roll a little slower.',
      'Teeter Tide: the seesaws no longer tip so far that you can\'t climb on, and the last pair is wider.',
      'Swingset Straits has a wider last bridge, Going Up\'s lifts come round sooner, and Honeycomb Havoc has bigger floors in a small final.',
      'Gap Rush and Roller Rink get going sooner, so the first half isn\'t a wait.',
      'If the host has an older or newer copy of the game open, you\'re told to refresh so you both play the same courses.']},
    {date: '2026-12-07', version: '2.29.1', title: 'Home page: the globe spins upright', kind: 'fix',
     tags: ['Home page'], items: [
      'The globe on the Experiments tab now stands straight, with north at the top, and turns level instead of at a slant.']},
    {date: '2026-12-07', version: '2.29', title: 'Choose which badges show', kind: 'feature',
     tags: ['Badges'], items: [
      'Top a lot of leaderboards? You can now pick which of your top-player badges and awards show by your name, and in what order.',
      'Open You at the top of the Online panel and look for Badges by your name. Tick the ones you want, use the arrows to order them, or go back to automatic.',
      'Up to 3 top-player shields show at once. Everyone sees your choice, and only badges you really hold can show.',
      'If you never pick, nothing changes: your badges show just like before.']},
    {date: '2026-12-07', version: '2.28', title: 'Every university in Your school', kind: 'feature',
     tags: ['Your school'], items: [
      'Your school now has more than 30,000 universities and colleges from around the world: search for yours and pick it.',
      'The search forgives typos, so “havard” or “univercity of chicago” still finds the right one, and short names like MIT or UCLA work too.',
      'Each result shows its city and country, so schools with the same name are easy to tell apart.',
      'Still missing? Add my school asks us to add it.']},
    {date: '2026-12-07', version: '2.27.2', title: 'Holidays: back to the plain winter page', kind: 'fix',
     tags: ['Back Room', 'Holidays'], items: [
      'The games page no longer opens on the cabin. You go straight to the games.',
      'The Retro TV look is gone: normal letters, sharp game pictures and no scan lines.',
      'The holiday scene stays until January 6: snow, the tree, the snowman, the menorah, the diya, gingerbread and lights.']},
    {date: '2026-12-07', version: '2.27.1', title: 'Home page: simpler coming-soon card', kind: 'fix',
     tags: ['Home page'], items: [
      'The Experiments tab on the home page now simply says other sites are coming soon.']},
    {date: '2026-12-07', version: '2.27', title: 'A brand-new home page', kind: 'feature',
     tags: ['Home page'], items: [
      'The home page has a new dark look, with the ASCoding name filling the first screen.',
      'A live wind tunnel runs behind it: drag the car, the satellite or the chart and watch the air bend around them.',
      'Web applications, Engineering and Experiments now sit in one sliding tab bar.',
      'Experiments is where the next small websites will go: for now, a spinning globe and a countdown to the new year.',
      'The Install app button is always on the home page, with steps for whichever browser you use.',
      'The games are still one tap away, at the bottom of the page.']},
    {date: '2026-12-03', version: '2.26', title: 'Quizstream: new Sherlock Holmes questions', kind: 'feature',
     cover: 'New Sherlock questions', tags: ['Quizstream'], items: [
      'The Historical Lens set has new Sherlock Holmes questions to match the presentation: the theme, Jack the Ripper, Scotland Yard and Dr. Joseph Bell. The set is now 20 questions.']},
    {date: '2026-12-03', version: '2.25.1', title: 'Quizstream: Shift no longer boosts', kind: 'fix',
     tags: ['Quizstream'], items: [
      'Holding Shift or Space in a Quizstream race does nothing now, and the race always opens in its newest version.']},
    {date: '2026-12-03', version: '2.25', title: 'Quizstream: rooms only', kind: 'feature',
     tags: ['Quizstream'], items: [
      'Quizstream races are always in a class room now: pick a room (A to D) and race your classmates. There is no solo race any more.']},
    {date: '2026-12-03', version: '2.24', title: 'Quizstream: cars from the future', kind: 'feature',
     tags: ['Quizstream'], items: [
      'After today\'s F1 car, right answers keep evolving your car into the future: a 2040s electric streamliner, a 2070s hover racer and, last of all, a rocket-powered flying car.',
      'Each future car is faster again, with a higher top speed and more acceleration than the one before.']},
    {date: '2026-12-03', version: '2.23', title: 'Quizstream: no more boost', kind: 'feature',
     tags: ['Quizstream'], items: [
      'Quiz races no longer have a boost button or ERS meter: the only way to go faster is to answer questions and evolve your car.']},
    {date: '2026-12-03', version: '2.22', title: 'Quizstream: evolve your car', kind: 'feature',
     tags: ['Quizstream'], items: [
      'Right answers now evolve your car instead of your boost: you start in a 1950s racer and work up through the 1960s, 70s, 80s, 90s and 2000s to today\'s car.',
      'Each new car has a higher top speed and more acceleration. A wrong answer takes you back one era.',
      'No more bots: quiz races are just the class, and the other cars are ghosts you can drive straight through.',
      'Every quiz race is on the new Quizstream Speedway: two long straights and two turns.',
      'A ready-made question set, Historical Lens, is the first thing on the Quizstream page (class code LENS12).']},
    {date: '2026-12-01', version: '2.21', title: 'New game: Quizstream', kind: 'game',
     games: ['Quizstream'], tags: ['Quizstream', 'Slipstream', 'Class quiz'], items: [
      'Quizstream is Slipstream with your own questions: every right answer makes your boost stronger.',
      'Type in the questions, share one class code, and everyone races with the same set.',
      'A bot drives your car while a question is on screen, so you have time to read.',
      'A live class board shows who has answered what.']},
    {date: '2026-11-30', version: '2.20', title: 'New game: Halfsky', kind: 'game',
     games: ['Halfsky:halfsky'], img: 'm/thumbs/halfsky.jpg', tags: ['Halfsky', 'Runner', 'Solo'], items: [
      'Halfsky is a new auto-runner where you steer two runners at once: a sun along the floor of the day and a moon upside down along the roof of the night.',
      'Each runner has its own jump button (W and S, the arrow keys, or the top and bottom half of a phone screen), and if either one crashes you both start again.',
      'Six levels from easy to hard, a Practice mode with checkpoints, and an Endless run that keeps getting faster.',
      'Levels cleared and your longest Endless run go on the Leaderboards.']},
    {date: '2026-11-27', version: '2.19.1', title: 'Leaf Sweep: the bin works again', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Walk up to a compost bin with leaves in your sack and a clear prompt shows again: press E or tap the button to empty it. You can stand a little farther away than before.',
      'A full sack also empties with a click, or a tap on Grab, when you are next to a bin.',
      'Picking up leaves is one click or tap for each handful: holding the button down no longer keeps grabbing. Steady hands is gone from the shed, and anyone who had it gets their 120 acorns back.',
      'Kneeling with the knee pads makes each handful twice as big, as the reward promised.',
      'The short note on what to do now shows when you start a new game.']},
    {date: '2026-11-27', version: '2.19', title: 'Replay clips', kind: 'feature',
     cover: 'Instant replay', tags: ['Slipstream', 'Boostball', 'Driftfall'], items: [
      'Slipstream, Boostball and Driftfall now save the last 15 seconds or so of every race or match as a video.',
      'When it ends, tap Share replay to send it to friends or post it, or Save video to keep it. It ends with a card that says where to play.',
      'The clip is made on your own device and never uploaded. If recording ever slows your game down, it switches itself off, and you can turn replays off any time.']},
    {date: '2026-11-27', version: '2.18.1', title: 'Chromeline: a bigger bike on upright phones', kind: 'fix',
     tags: ['Chromeline'], items: [
      'With your phone held upright, the camera comes in closer, so the bike is about twice the size it was.',
      'Small arrows on the right edge warn you about hazards and jumps just past the screen, as early as before.',
      'Trick and landing words are bigger on phones and stay clear of the bike.']},
    {date: '2026-11-27', version: '2.18', title: 'Hot right now', kind: 'feature',
     tags: ['Back Room'], items: [
      'A new Hot right now row at the top of the Back Room shows the games the most people are playing this minute.',
      'Busy games get a flame badge on their card with how many people are in, and a game that\'s filling up fast says it\'s surging.',
      'Tap one to jump straight in.']},
    {date: '2026-11-27', version: '2.17', title: 'Fastest climbing Aisles today', kind: 'feature',
     tags: ['Aisles', 'Elo'], items: [
      'A new board at the top of the Back Room shows which Aisles are climbing fastest today, with live green arrows.',
      'It adds up the Elo every member wins in ranked games today, and names each Aisle\'s top climber.',
      'It starts fresh every day, so any Aisle can top it.']},
    {date: '2026-11-27', version: '2.16', title: 'Show off your rank', kind: 'feature',
     tags: ['Elo'], items: [
      'Ranked games now have Elo tiers: Bronze, Silver (1100), Gold (1250), Platinum (1400), Diamond (1600) and Champion (1800).',
      'Reach a new tier, or break into a game\'s top 100, top 10, top 3 or #1, and a Share achievement button pops up with a picture of your rank.',
      'Share it straight to your friends, save the picture, or copy a link that takes them to the game.']},
    {date: '2026-11-27', version: '2.15', title: 'Flood Crew: tougher jobs, fewer hints', kind: 'feature',
     cover: 'Tougher jobs', tags: ['Flood Crew'], items: [
      'The first job says much less: just a few short lines, and you find the rest yourself.',
      'Tanners Field has no pegs or step-by-step lines any more, but it can always be finished now: if water sits in your trench, dig the high part deeper.',
      'Pell Street is harder: deeper water and more rubbish that washes back onto the drains.',
      'Water drains a little slower, and the target times for three stars are tighter.']},
    {date: '2026-11-27', version: '2.14', title: 'Type a game\'s name to open it', kind: 'feature',
     tags: ['Back Room'], items: [
      'Every game now has an address you can type: ascoding11.com/ followed by its name, like ascoding11.com/slipstream or ascoding11.com/driftfall.',
      'ascoding11.com/backroom opens the whole Back Room.',
      'Clicking around the site still keeps the address the same as before.']},
    {date: '2026-11-27', version: '2.13.4', title: 'Flood Crew: better gloves', kind: 'fix',
     tags: ['Flood Crew'], items: [
      'Your gloved hands look like hands now, with fingers wrapped round the handle.']},
    {date: '2026-11-27', version: '2.13.2', title: 'Account save fix', kind: 'fix',
     tags: ['Account'], items: [
      'Account save no longer pauses with “signed in as someone else” on phones.',
      'Signing in with Google from the phone version now starts saving to your account right away.']},
    {date: '2026-11-26', version: '2.13.1', title: 'Chromeline: a new start every run', kind: 'fix',
     tags: ['Chromeline'], items: [
      'Endless now starts differently every run: the first jumps, their order and their heights change each time, and it is still hard from the first seconds.',
      'The Daily run is still the same for everyone on the same day.',
      'Trick and landing messages are much smaller and quicker, and they stay by the bike instead of covering the track ahead.']},
    {date: '2026-11-26', version: '2.13', title: 'Retro TV switch tip', kind: 'feature',
     tags: ['Holidays'], items: [
      'A short note now shows you where the Retro TV switch is, the first time you visit this holiday season.',
      'You can turn the Retro TV look on or off right from the note.']},
    {date: '2026-11-26', version: '2.12', title: 'Chromeline gets tough', kind: 'feature',
     cover: 'Harder than ever', tags: ['Chromeline'], items: [
      'Endless and the Daily run are much harder: the first jumps come within seconds, and the first big launch needs a short hold in the air or you come up short.',
      'The track gets hard far sooner, with the tough pieces turning up straight after the opening.',
      'Landings are stricter: tilt more than about 53° off the slope and you crash, and a clean landing must be within 9°.',
      'The bike is rigid now: the wheels stay fixed to the frame, so it no longer bounces on landing.',
      'A simpler, cleaner bike.',
      'The camera is zoomed out and sits further back, so you can see much more of the track ahead.']},
    {date: '2026-11-26', version: '2.09.1', title: 'Boostball: new card picture', kind: 'fix',
     tags: ['Boostball'], items: [
      'Boostball\'s card shows a real match now: the ball, the cars, both goals and the stadium.']},
    {date: '2026-11-26', version: '2.07', title: 'Leaf Sweep: one handful at a time', kind: 'feature',
     cover: 'New way to sweep', tags: ['Leaf Sweep'], items: [
      'Leaf Sweep now starts with a short note on what to do, and you pick up leaves one handful at a time: each click or tap grabs what is in a small circle.',
      'Bigger handfuls widens that circle, and Steady hands later lets you hold to keep grabbing.',
      'The rake pulls at first; Rake push lets it push leaves away too. If you already had the rake, you keep pushing.']},
    {date: '2026-11-26', version: '2.06', title: 'Flood Crew: more to do, faster water', kind: 'feature',
     tags: ['Flood Crew'], items: [
      'The first job has more to learn: shut the tap, tighten a dripping joint with the wrench, clear a second drain and bucket out a puddle that has nowhere to go.',
      'Drains and pumps work much faster, so a cleared drain pulls the water down within seconds. Every job is quicker now.',
      'Tanners Field shows you what to do: orange pegs mark where to dig, the old pipe in the bank is easy to see, and a few short lines guide your first visit.',
      'Water now runs into the ditch at Tanners Field and flows away along it, instead of vanishing.']},
    {date: '2026-11-26', version: '2.05', title: 'Flood Crew: new water', kind: 'feature',
     tags: ['Flood Crew'], items: [
      'The flood moves like real water now: currents carry on round corners, swirl behind walls and settle down instead of shimmering.',
      'Wading pushes a bow wave ahead of you and leaves a wake, and splashes send out rings of ripples.',
      'Working drains pull a proper whirlpool, the reflections are sharper, and sunlight sparkles on the surface.']},
    {date: '2026-11-26', version: '2.04.1', title: 'Leaf Sweep: a calmer start', kind: 'fix',
     tags: ['Leaf Sweep'], items: [
      'Leaf Sweep\'s start is calmer: your hands gather leaves more gently, and the rake is back to 60 acorns.']},
    {date: '2026-11-26', version: '2.04', title: 'Flood Crew, rebuilt', kind: 'feature',
     img: 'm/thumbs/ebbwork.jpg', tags: ['Flood Crew'], items: [
      'Flood Crew starts in the flooded yard now, rake in hand, with one short instruction at a time. The depot and the gear shop turn up later.',
      'It looks new: proper houses with roofs and windows, fences, trees, evening light with shadows, and water that mirrors what is around it, on phones too.',
      'Raking splashes, a cleared drain gulps and pulls a whirlpool, and the ground comes up clean as the water drops.',
      'Much less on screen: one water bar, your tool, and one line of words.',
      'The two longest jobs are a good deal shorter, and raked leaves stay put for a while before they can float back.']},
    {date: '2026-11-26', version: '2.03', title: 'Leaf Sweep: a new start', kind: 'feature',
     img: 'm/thumbs/windrow.jpg', tags: ['Leaf Sweep'], items: [
      'Leaf Sweep now starts in a small front yard by a garden house, with just your hands and one thing to do at a time.',
      'Clear the yard and the gate to the big gardens opens. The rake arrives in the first couple of minutes.',
      'New look: a house, fuller trees, soft shadows, a real sky, and gloves that actually hold the rake and blower.',
      'Leaves fly in the blower\'s wind and burst when you jump into a heap. Your old progress is kept.']},
    {date: '2026-11-26', version: '2.02', title: 'Chromeline: one button and 26 new pieces', kind: 'feature',
     tags: ['Chromeline'], items: [
      'Chromeline is now one button: hold to ride on the ground, hold in the air to flip backwards, let go to stop the spin. The arrow keys and the two round touch buttons are gone.',
      '26 new track pieces, from easy to very hard: spike ceilings, glowing posts, floating triangles, wavy ground, broken track, steep ramps, triple loops, a giant loop, fast-dropping platforms and more.',
      'Loops now pay: gems sit inside them, a gold crown waits at the top of some, and every loop raises your run multiplier, which multiplies every trick and gem.',
      'Endless gets hard much sooner and keeps getting harder, and level time targets are tighter.',
      'Flips take a little more skill: a slightly slower spin and a stricter clean landing.',
      'The riders are gone: the bike rides alone now. If you owned or had picked a rider, your save still loads and nothing else changes.',
      'The Volt Hopper has a new look: a sharper shell, a headlight beam, arcs of light when it flips and a pulse of light where it lands.']},
    {date: '2026-11-26', version: '1.65.2', title: 'Blackwade\'s shop is open again', kind: 'fix',
     tags: ['Blackwade'], items: [
      'You can buy equipment and upgrades in Blackwade again. They are how you get further, so that shop stays open.',
      'Your coins and everything you owned were never touched.',
      'The shops that only sell looks (Chromeline, Spire\'s coin hats, Asteroid Run and Starhop) stay closed for now.']},
    {date: '2026-11-26', version: '1.65.1', title: 'Game shops are closed for now', kind: 'fix',
     tags: ['Chromeline', 'Spire', 'Asteroid Run', 'Blackwade'], items: [
      'For now nothing can be bought inside the games: Chromeline\'s garage, Spire\'s coin hats, Asteroid Run\'s runners and trails, Blackwade\'s equipment and upgrades, and Starhop\'s skins.',
      'Everything you already own is still yours to use, and nothing was taken away.',
      'Your coins, crystals and shards are untouched and keep adding up as you play.',
      'Things you unlock by playing, like Chromeline\'s secret vehicles, Spire\'s level hats and Asteroid Run\'s free runners, still unlock the same way.',
      'In Blackwade, equipment you carry is still used up on a run and can\'t be restocked until the shop opens again.']},
    {date: '2026-11-26', version: '1.65', title: 'Blackwade: it hunts every hall', kind: 'feature',
     cover: 'Smarter monster', img: 'm/thumbs/hush-pools.jpg', tags: ['Blackwade'], items: [
      'The monster follows you into every hall and comes up out of the water ahead of you soon after you arrive, so you know it\'s there.',
      'The water gives you away: going in is heard across the whole hall, and every step you wade calls it closer.',
      'It gets a little sharper each hall further in: it hears farther, reacts faster and moves quicker. Easy stays gentle; Hard does not.',
      'Standing still and quiet on a tile is still safe, and pebbles, bottles, toys and flares pull it away.']},
    {date: '2026-11-26', version: '1.64', title: 'Driftfall characters get real builds', kind: 'feature',
     cover: 'Redesigned characters', tags: ['Driftfall'], items: [
      'Characters look more like people and less like blocks: a smaller head on a neck, arms that taper to the wrist, a narrower waist and boots with a toe and a sole.',
      'Not everyone is the same shape any more: lean, average and broad builds, some with wider shoulders. Your outfit picks yours, and the Noob gets one from your colour.',
      'The Noob has a rounder head with ears and a nose, and keeps its colours, backpack and straps.',
      'Every outfit was re-fitted to the new body and still looks like itself.',
      'Same height, same hit areas, same moves and controls as before.']},
    {date: '2026-11-26', version: '1.63', title: 'Driftfall looks brighter', kind: 'feature',
     tags: ['Driftfall'], items: [
      'On every setting: a new sky with soft clouds, a clearer view of the island as you drop, a sea that fades into the horizon, warm layered cliffs and more varied grass and dirt.',
      'Pretty setting only: drifting clouds and a glow round the sun, water that ripples and sparkles in the sun, a little richer colour, and a glowing line where the storm meets the ground.',
      'Pretty setting only: beams of light over Rare, Epic and Legendary weapons on the floor, a column of colour where a player is knocked out, a ring of sparks when your shots land and a puff of dust when you build.']},
    {date: '2026-11-26', version: '1.62', title: 'New game: Flood Crew', kind: 'game',
     games: ['Flood Crew:ebbwork'], img: 'm/thumbs/ebbwork.jpg', tags: ['Flood Crew', 'Flood sim'], items: [
      'Flood Crew is in Arcade: a first-person game about getting flooded places dry.',
      'Work out why each place flooded: a buried drain, a leak, a broken bank, or ground with nowhere to run to.',
      'The water really flows. Rake a drain clear, dig a trench, lay sandbags or set up a pump, and watch where it goes.',
      'Six jobs, a depot with gear to buy, and up to three stars a job. Your progress saves by itself.',
      'Plays with a keyboard and mouse, or with touch on a phone.']},
    {date: '2026-11-26', version: '1.61', title: 'Top player badges: 3 per player', kind: 'feature',
     tags: ['Leaderboards', 'Badges'], items: [
      'One player can now hold at most 3 of the small Top player shields at a time.',
      'If you are first in more than 3 games, you are still first on every one of those boards. The 3 that count are the first 3 in the Leaderboards\' game order.',
      'The other games\' shields go to nobody: they don\'t pass to second place.',
      'Each game\'s main board tells you whether that one counts for you and which 3 do.']},
    {date: '2026-11-26', version: '1.60', title: 'Fourteen quiet puzzles retired', kind: 'feature',
     tags: ['Daily puzzles', 'Leaderboards'], items: [
      'Fourteen daily puzzles hardly anyone played have left the Back Room: Top Bins, Crosslet, Outline, Sleight, Scout Report, Teamsheet, Deadline Day, Crossbar, Journeyman, Stat Duel, Quartets, Unfurl, Overland and Back Four.',
      'They came off the puzzle lists on 18 November. Now their boards are out of the Leaderboards menu too, and their top-player badges and weekly titles have ended.',
      'Your saved progress is kept, your daily streak is not affected, and an old link or bookmark to one of them still opens it.']},
    {date: '2026-11-26', version: '1.59', title: 'New game: Leaf Sweep', kind: 'game',
     games: ['Leaf Sweep:windrow'], img: 'm/thumbs/windrow.jpg', tags: ['Leaf Sweep', 'Garden sim'], items: [
      'Leaf Sweep: a calm first-person game where you clear autumn leaves out of five walled gardens.',
      'Every leaf is real: gather them into your sack, drag them with the rake or push them with the blower.',
      'Earn acorns at compost bins and mulch chutes, then buy better tools and open the next gate.',
      'Works on phones too, and your gardens save themselves.']},
    {date: '2026-11-25', version: '1.51.4', title: 'Site rules and privacy, in plain words', kind: 'fix',
     link: {text: 'Read the terms', href: '/terms/'}, items: [
      'The site now has a Terms of use page: how to play fair, what you can post, how the Marketplace and buying items work, and what we can and can\'t promise.',
      'The privacy policy now also explains Prompted, buying items, the Marketplace and what we ask of players under 13.',
      'Both are linked at the bottom of every main page.']},
    {date: '2026-11-25', version: '1.51.3', title: 'A proper "page not found"', kind: 'fix',
     items: [
      'A mistyped or old link now shows a "Page not found" page with buttons back to the home page, the games and the study tools, instead of a plain error or the home page.',
      'It shows the address you tried, and has a button to tell us about the broken link.']},
    {date: '2026-11-25', version: '1.51.2', title: 'Showcase traffic chart fixed', kind: 'fix',
     items: [
      'The visitors-per-day chart on the showcase page is readable again: a bot that loaded the page about 11,000 times in three days no longer counts as visitors.',
      'The showcase now shows total engaged hours instead of the average engaged time.']},
    {date: '2026-11-25', version: '1.51.1', title: 'Putterby fixes', kind: 'fix',
     tags: ['Putterby'], items: [
      'Sliding gates no longer squash your ball through the rail and cost you an out-of-bounds stroke while you wait to putt.',
      'On the daily hole, Card now shows the daily hole instead of an empty nine-hole card, and your result can\'t be closed by accident.',
      'The scorecard at the end of a round stays open when you press Card or Tab.',
      'Online, you only see "You win!" when you beat someone who played every hole.',
      'The hole name fits on phones: it sits on its own line above the hole number, par and shot.']},
    {date: '2026-11-25', version: '1.51', title: 'Aisles: rename and customize', kind: 'feature',
     tags: ['Aisles'], items: [
      'Aisle leaders can now rename their Aisle and change its tag and colour any time: open your Aisle and press Customize.',
      'Pick an emblem to show in your tag, like a plane, a crown or a lightning bolt.',
      'Give your Aisle a motto. It shows under the name when anyone opens it.',
      'Members keep their seats, miles and ranks; everyone sees the new look straight away.']},
    {date: '2026-11-23', version: '1.50', title: 'Shell Crackers: bigger bangs, livelier blocks', kind: 'feature',
     tags: ['Shell Crackers', 'Graphics'], items: [
      'On Pretty graphics, yolk bombs go off in a soft glowing fireball and a rolling cloud, shots kick up puffs of dust or yolk, and muzzle flashes glow.',
      'Grass, sand, snow and dirt show a gentle two-tone block grid, and shadows have softer edges.',
      'Your gun is lit more clearly, with bright top edges, and picks up each map\'s light.',
    ]},
    {date: '2026-11-23', version: '1.49', title: 'Boostball: a greener, brighter stadium', kind: 'feature',
     tags: ['Boostball', 'Graphics'], items: [
      'The pitch is a fresher green with mowing stripes, a pool of floodlight in the middle and crisper lines.',
      'The crowd is drawn in blocks of fans instead of a speckle of random colours, so the stands look calmer.',
      'On Pretty graphics: a grass grain around your car, a tighter glow round bright lights and soft halos on the floodlights.',
      'Nothing changes in how the game plays, and Fast graphics costs the same as before.']},
    {date: '2026-11-23', version: '1.48', title: 'See when someone is waiting for your room', kind: 'feature',
     tags: ['Playing now'], items: [
      'When a room is full and someone queues for it, the people in that room are now told.'
    ]},
    {date: '2026-11-23', version: '1.47', title: 'A badge for the top of each board', kind: 'feature',
     tags: ['Leaderboards'], items: [
      'Whoever is top of a game\'s main leaderboard now wears a small badge for that game next to their name.',
      'The badges show in the Online panel, the Party panel and the Leaderboards.'
    ]},
    {date: '2026-11-23', version: '1.46', title: 'Sky Duel: fairer bots, bigger hits', kind: 'feature',
     img: 'm/thumbs/sky-duel.jpg', tags: ['Sky Duel'], items: [
      'Bots are fairer: they leave you alone for a few seconds after you spawn unless you shoot first, and fewer of them hunt you at once when you fly solo.',
      'Kills land harder: longer tracers, bigger explosions, more debris and a kick of the camera.',
      'The first explosion of a match no longer makes the game stutter.'
    ]},
    {date: '2026-11-23', version: '1.45', title: 'Hush Pools is now Blackwade', kind: 'feature',
     img: 'm/thumbs/hush-pools.jpg', tags: ['Blackwade'], items: [
      'Hush Pools has a new name and a new look: Blackwade, with darker, misty halls.',
      'Every noise shows a label where it happened, and a meter tells you how loud you are being.',
      'Invite links, coins, upgrades and ratings carry over.'
    ]},
    {date: '2026-11-23', version: '1.44', title: 'Beatvault is now Pulsebox', kind: 'feature',
     img: 'm/thumbs/beatvault.jpg', tags: ['Pulsebox'], items: [
      'Beatvault has a new name and a new look: Pulsebox, a neon disco with a lighting rig over every stage.',
      'Every song is about 6% faster.',
      'Your progress, keys, settings and the levels you made carry over.'
    ]},
    {date: '2026-11-23', version: '1.43', title: 'Flipline is now Chromeline', kind: 'feature',
     img: 'm/thumbs/flipline.jpg', tags: ['Chromeline'], items: [
      'Flipline has a new name and a new look: Chromeline, a stunt bike ride through a neon city at night.',
      'All 24 levels and their medal targets were run again on the arrow-key controls, and two big loops got a boost strip.',
      'The mace and the saw have a dark outline, so they stand out against the lit towers.'
    ]},
    {date: '2026-11-23', version: '1.42', title: 'Rollaway is now Overdrop', kind: 'feature',
     img: 'm/thumbs/rollaway.jpg', tags: ['Overdrop'], items: [
      'Rollaway has a new name and a new look: Overdrop, a steeper, faster track through a neon city.',
      'There are new hazards, and each kind has its own shape so you can tell them apart at speed.',
      'Your best run, gems and settings carry over.'
    ]},
    {date: '2026-11-23', version: '1.41.4', title: 'A contact page', kind: 'fix',
     items: ['The site has a Contact page now, linked at the bottom of every page: send a bug, an idea or a question, with an email if you want a reply.',
             'Only the site\'s team can read what you send.']},
    {date: '2026-11-23', version: '1.41.3', title: 'Movi is away for a rebuild', kind: 'fix',
     tags: ['Movi'], items: [
      'Movi, the movie ranking app, has been taken off the site for now while it is rebuilt.',
      'It will come back to Web Development Projects when the new version is ready.'
    ]},
    {date: '2026-11-22', version: '1.41.2', title: 'It has a shape now', kind: 'soon',
     img: 'news-soon.jpg', tags: ['???', 'Coming soon'], items: [
      'Whatever was warming up has a real shape now, down to the rivets.',
      'Still not ready, and still loud.',
      'Keep watching the sky. And the sea.'
    ]},
    {date: '2026-11-22', version: '1.41.1', title: 'Something is warming up', kind: 'soon',
     img: 'news-soon.jpg', tags: ['???', 'Coming soon'], items: [
      'Somewhere past the Back Room, something is warming up.',
      'It is loud, it is fast, and it is not ready yet.',
      'No names, no dates. Keep your eyes on the sky.'
    ]},
    {date: '2026-11-20', version: '1.41', title: 'Offline mode, rebuilt', kind: 'feature',
     tags: ['Offline', 'Every game'], items: [
      'Games load faster again: offline mode now saves files in the background instead of making you wait for them.',
      'Works with the new game server: online games connect straight to it and are never slowed down by offline mode.',
      'The installed ascoding11 app and the Projects, Productivity, Engineering and Movi pages now open with no internet too.',
      'Games you\'ve played on a device still open on it offline; play each one once with internet after this update so it\'s saved again.'
    ]},
    {date: '2026-11-20', version: '1.40.1', title: 'The app is now called ascoding11', kind: 'fix',
     items: [
      'The installable app is now named ascoding11, under its icon and in its window title. If you already installed it, Chrome updates the name on its own within a day or so.'
    ]},
    {date: '2026-11-20', version: '1.40', title: 'Online games on our own server', kind: 'feature',
     items: [
      'The fast online games now run on our own game server near New York, like Coil: Slipstream, Boostball, Kartwheel, Rumble Karts, Shell Crackers, Backrooms 1v1, Driftfall, Blockstorm, Sky Duel, Hail Mary, Updraft, Spire, Tumble Trials, Turbo Trail, Escapade, Chromaflage, Hush Pools, Putterby, Lokop and Lanternhold.',
      'Other players should move more smoothly, with less lag and fewer jumps.',
      'Nothing changes in how you play: the same room codes, invite links, Quick match, parties, bots, ratings and leaderboards.',
      'Card, word and puzzle games stay as they were.'
    ]},
    {date: '2026-11-20', version: '1.39', title: 'Coil: our own game server', kind: 'feature',
     tags: ['Coil'], img: 'm/thumbs/coil.jpg', items: [
      'Online Coil rooms now run on our own game server in New Jersey, close to New York, instead of the shared database, so other snakes should move more smoothly with less lag.',
      'Nothing changes in how you play: the same room codes, invite links, public arenas, parties and bots.',
      'More online games will move over once Coil has had a good run.'
    ]},
    {date: '2026-11-20', version: '1.38', title: 'Flipline: flip with the arrows', kind: 'feature',
     tags: ['Flipline'], img: 'm/thumbs/flipline.jpg', items: [
      'Flips are on the arrow keys now: hold ← to spin backwards and → to spin forwards, so front flips are a real trick. Space, the up arrow or the mouse is just the gas.',
      'Gravity is on: nobody levels the bike for you in the air any more. A spin keeps going until you stop it and the heavy front end drops the nose, so steer with the arrows to land on your wheels.',
      'On the ground the arrows pop a wheelie or lean you over the bars.',
      'On a phone, two round buttons in the bottom-left corner spin you back and forward; touch anywhere else for gas.',
      'Every level can still be finished with all three medals. Level ghosts saved before today can\'t replay with the new controls, so your next finish of each level saves a new one (your best times stay).'
    ]},
    {date: '2026-11-20', version: '1.37', title: 'Install the site as an app', kind: 'feature',
     items: [
      'You can now install the site as an app in Chrome (and Edge, and Chrome on Android): open the home page and click Install app under the intro, or the install icon at the right of the address bar.',
      'It opens in its own window with its own icon, like any other app on your computer, and you can pin it to the taskbar or dock.',
      'Everything works the same inside it: sign in, the Back Room code, online games and offline play.'
    ]},
    {date: '2026-11-20', version: '1.36', title: 'Movi: rank your movies', kind: 'feature',
     tags: ['Movi'], items: [
      'Movi is on the site now (Web Development Projects): rank every movie you\'ve seen by picking which of two you liked more, and each one gets a score out of 10.',
      'Type a list of movies you remember and it matches them to the real films for you, then follow friends to see what they\'re watching.',
      'Sign in with Google or email. Your Movi account is the same one you use on Movi\'s own site.'
    ]},
    {date: '2026-11-20', title: 'Sky Duel: bigger planes', kind: 'fix',
     tags: ['Sky Duel'], img: 'm/thumbs/sky-duel.jpg', items: [
      'The planes in Sky Duel are a little bigger (about 15%), so they are easier to see and to hit. Bullets hit what you see, in the chase and cockpit views alike.',
      'The briefing room shows your ranked rating, and every online match against another real pilot (free-for-all, duel or 2v2) still counts for your Elo.',
      'Parties never get bots in Sky Duel, and the HUD does less work every second, so the game runs a little smoother.'
    ]},
    {date: '2026-11-20', version: '1.35', title: 'Hush Pools: into the mist', kind: 'feature',
     tags: ['Hush Pools', 'Horror obby'], img: 'm/thumbs/hush-pools.jpg', items: [
      'The halls are much bigger now, and full of mist. You can only see a little way ahead, so you have to explore to find the way across.',
      'Each hall has three doors in the far wall, and only one of them is open.',
      'There is now just one monster, and it is very fast. When it hears you close by, it freezes, shrieks and rushes at you: be far away, or move the moment you hear it.',
      'The water is only knee deep: you can wade through it and climb back out, but wading is slow and loud. You can\'t drown any more.',
      'The monster looks creepier, and getting caught is a much bigger scare. If it\'s too much, turn on Gentler grabs in Settings.'
    ]},
    {date: '2026-11-20', title: 'New game: Putterby', kind: 'game', games: ['Putterby'],
     img: 'm/thumbs/putterby.jpg', tags: ['Mini golf', 'Online', 'Up to 8'], items: [
      'Putterby: mini golf in a little toy-town garden for 1 to 8 players. Drag back from your ball and let go to putt.',
      'Nine holes, par 27, with ramps, loops, sliding gates, a spinning bar, bumpers, sand traps and ponds to jump.',
      'Play solo, in a room with friends, or Quick match: everyone plays the same hole at once and sees the other balls rolling.',
      'A new daily hole every day, the same for everyone, and your best nine-hole card goes on the Leaderboards.'
    ]},
    {date: '2026-11-20', version: '1.34', title: 'Flipline, Beatvault and Rollaway', kind: 'game', games: ['Flipline', 'Beatvault', 'Rollaway'],
     img: ['m/thumbs/flipline.jpg', 'm/thumbs/beatvault.jpg', 'm/thumbs/rollaway.jpg'], tags: ['Stunt bike', 'Rhythm runner', 'Marble run', 'Solo'], items: [
      'Flipline: a one-button stunt bike game in cut paper. Hold to ride, keep holding in the air to tip over backwards, and let go in time to land on your wheels. Chain clean landings into a combo past ramps, gaps, see-saws, saws and crushers.',
      'Beatvault: a one-button rhythm runner. A little paper lantern runs through six stages, each built on its own song. Hop, fly, flip and dive on the beat, and look for the three vault keys hidden off the safe path.',
      'Rollaway: steer a heavy marble down a crumbling aqueduct above the clouds. It never stops speeding up, and rolling off the edge or touching the iron ends the run.',
      'All three are for one player, work on a phone, and put your best runs on the Leaderboards.'
    ]},
    {date: '2026-11-20', version: '1.33', title: 'Updraft: through the gate, 3,000 m more', kind: 'feature',
     img: 'm/thumbs/updraft.jpg', tags: ['6,000 m', 'Six new zones', 'One checkpoint', 'New leaderboard'], items: [
      'Updraft: 3,000 m more. Reach the Crown and a gate opens on it: step through into another world and climb on to the Lodestar at 6,000 m.',
      'Climb out of a pit by a black river on ferries and sinking rafts, past a river of fire with heat vents that blow on a beat, and through the Hound\'s Gate on a great wheel and across a slope of rolling boulders. Above the pit, a sky of spells: warp glyphs, crystal discs that grow and shrink, and an orrery of planets and moons.',
      'One checkpoint: once you have reached the Crown, you can start at its gate. Fall anywhere on the far side and the river brings you back to the gate.',
      'A new Leaderboard for the fastest climb from the gate to the Lodestar. Your times to the old summit and to the Crown count just as before.'
    ]},
    {date: '2026-11-19', version: '1.32', title: 'New game: Hush Pools', kind: 'game', games: ['Hush Pools'],
     img: 'm/thumbs/hush-pools.jpg', tags: ['Horror obby', 'Co-op', 'Up to 4'], items: [
      'Hush Pools: a co-op horror obby for 1 to 4 players. Hop across nine flooded tile halls while something tall and blind wades the water. It can\'t see you, but it hears every splash.',
      'Every noise sends rings across the water. Creep and stand still and it walks past; throw a pebble, a bottle or a wind-up toy to send it the other way, or a flare to stun it.',
      'If you go down, a teammate can pull you out or throw you a rope. Clear rooms for coins to spend on gear and upgrades (no real money), and beat Normal twice to open Hard.',
      'Play solo, in a room with friends, or Quick match. Your Elo, fastest escape, escapes and rescues go on the Leaderboards.'
    ]},
    {date: '2026-11-19', version: '1.31', title: 'Sky Duel: cockpit view', kind: 'feature',
     tags: ['Sky Duel', 'Cockpit'], img: 'm/thumbs/sky-duel.jpg', items: [
      'Press V in Sky Duel (or tap Cockpit on a phone) to fly from the pilot\'s seat. Press it again for the chase camera.',
      'You see out through the canopy frame over your own nose, wings and spinning propeller, with a gunsight lined up with your guns.',
      'The instrument panel works: speed, altitude, attitude, heading, climb, RPM, gun heat and hull, plus warning lights for lock, incoming missiles and stalls.',
      'Your head turns a little into turns, and the view shakes when you fire or boost. Your choice is remembered, and it is also under View in the settings.'
    ]},
    {date: '2026-11-19', version: '1.30.2', title: 'No more "moved" error offline', kind: 'fix',
     tags: ['Offline'], items: [
      'Opening a game that isn\'t saved while you\'re offline no longer shows the browser\'s "may have moved" error page.',
      'Tapping a faded game while offline now just tells you to play it once with internet first.'
    ]},
    {date: '2026-11-19', version: '1.30.1', title: 'Offline mode fixes', kind: 'fix',
     tags: ['Offline'], items: [
      'The page you open first is now always saved for offline, even if you start clicking straight away.',
      'The "You\'re offline" page now also shows on ascoding11.com.'
    ]},
    {date: '2026-11-19', version: '1.30', title: 'Offline mode', kind: 'feature',
     tags: ['Offline', 'Every game'], items: [
      'Games you\'ve played on a device now open on it again with no internet, along with the home page, the Back Room and the phone page.',
      'Practice, bots and single-player modes work offline. Online matches, leaderboards, chat and the Marketplace come back when you reconnect.',
      'While you\'re offline, a note at the bottom says so and games not saved on that device yet are faded, so you can see what you can play.',
      'On a phone, add the phone page to your home screen to use it like an app, with or without internet.'
    ]},
    {date: '2026-11-19', version: '1.29.25', title: 'An Aisles tab on the Leaderboards', kind: 'feature',
     tags: ['Leaderboards', 'Aisles'], items: [
      'The Leaderboards now have two tabs, Players and Aisles.',
      'Aisles has Aisle Miles (with this week\'s contest) and Aisle Elo side by side, instead of at the bottom of the Board menu.',
      'Going back to Players reopens the board you were on.'
    ]},
    {date: '2026-11-19', version: '1.29.24', title: 'Private messages show up again', kind: 'fix',
     tags: ['Online', 'Chat'], items: [
      'Messages in a private chat weren\'t appearing for either person since last night. They show up straight away again.'
    ]},
    {date: '2026-11-18', version: '1.29.23', title: 'Three new games', kind: 'game', games: ['Sky Duel', 'Lanternhold', 'Blockstorm'],
     img: ['m/thumbs/sky-duel.jpg', 'm/thumbs/lanternhold.jpg', 'm/thumbs/blockstorm.jpg'], tags: ['Dogfights', 'Tower defense', 'Shooter'], items: [
      'Sky Duel: arcade dogfights for up to 8 planes over hills, lakes and red-rock canyons. Play a 1v1 Duel, everyone for themselves, or 2v2, against bots or online.',
      'Lanternhold: co-op tower defense for 1 to 4 players. Build towers on a floating island to stop the Gloom before it reaches the lantern, across three maps.',
      'Blockstorm: a blocky shooter on the roofs of five sky towers joined by glass maze bridges. Free-for-all or capture the flag, a shove that can push people off the edge, and better guns as you rack up kills. Made by dessyc9 and brought here with their permission.'
    ]},
    {date: '2026-11-18', version: '1.29.22', title: 'The Back Room in Spanish', kind: 'feature',
     tags: ['Español', 'Every game'], items: [
      'The whole Back Room can be in Spanish: the page, the panels, What\'s new and almost every game\'s menus, buttons and results.',
      'Use the EN | ES switch in the header. If your browser is set to Spanish, it starts in Spanish by itself.',
      'Player names and chat messages are never translated. The word games and Puffer Party still play in English, marked "En inglés".'
    ]},
    {date: '2026-11-18', version: '1.29.21', title: 'Aisles: start a team with your friends', kind: 'feature',
     tags: ['Aisles', 'Online', 'Leaderboards'], items: [
      'Start an Aisle from the Aisle button in the Online panel: pick a name, a short tag and a colour. Up to 6 people per Aisle.',
      'Invite people from their card in the Online panel or with an invite link.',
      'Your Aisle\'s miles and Elo add up on two new boards, Aisle Miles and Aisle Elo, and each week the Aisle that flies the most miles wins.'
    ]},
    {date: '2026-11-18', version: '1.29.20', title: 'Shell Crackers: Gun Game and new rules', kind: 'feature',
     img: 'm/thumbs/shell-crackers.jpg', tags: ['Shell Crackers', 'Gun Game', 'Streaks'], items: [
      'Gun Game: everyone starts on the same gun and every crack moves you on to the next one. First through all ten guns wins.',
      'More ways to play: Snipers, Low-Gravity Snipers, Pistols Only and One-Shot. At the end of a match, vote on the next map.',
      'Streak rewards: crack 3, 5, 7, 10 or 15 eggs in one life to earn the Candler, Quick Hands, Thick Shell, the Yolk Launcher and The Big Fry.',
      'Top Cracker: whoever has the most Shell Crackers kills of all time wears a cracked-egg medal next to their badge.'
    ]},
    {date: '2026-11-18', version: '1.29.19', title: 'Driftfall: five new modes', kind: 'feature',
     img: 'm/thumbs/drop-zone.jpg', tags: ['Driftfall', 'Duos', 'Box Fights'], items: [
      'Pick a mode in the menu: Classic, Duos, Trios, Creative, Box Fights or Zone Wars.',
      'Box Fights: two teams in boxes 8 m apart, from 1v1 up to 4v4, first to 3, 5 or 7 rounds.',
      'Creative is a place to practise building, with bots to spar against. Practice plays any mode against bots.'
    ]},
    {date: '2026-11-18', version: '1.29.18', title: 'Vote on the next game, search, and dark mode', kind: 'feature',
     tags: ['Party', 'Search', 'Dark mode'], items: [
      'In a party, everyone can vote on which game to play next.',
      'A Search games box under the Online panel finds any game by name.',
      'Auto, Light or Dark: the switch in the top bar picks the site\'s look. Auto follows your device.',
      'Your school: search for your school, or add it with Add my school if it isn\'t there yet.'
    ]},
    {date: '2026-11-18', version: '1.29.17', title: 'Online panel fixes', kind: 'fix',
     tags: ['Online'], items: [
      'Clicking on people in the Online panel works again, even with your own layout.',
      'The list no longer jumps back to the top while you scroll it.'
    ]},
    {date: '2026-11-27', version: '2.01', title: 'Happy holidays: the cabin is open', kind: 'feature',
     tags: ['Back Room', 'Holidays', 'Retro TV'], items: [
      'The Back Room now opens on a log cabin at Christmas: a fire, a tree, snow at the window, and an old TV in the middle. Click the TV to step through to the games.',
      'Retro TV look: the whole page as if on that old set, with pixel letters, big-pixel game pictures and faint scan lines. The Retro TV switch at the top right turns it off.',
      'With it off you get the winter page: snow, a tree, a snowman, a menorah, a diya, gingerbread and lights. Buttons are blue for the season.',
      'It stays until January 6. The Cabin button shows the cabin again, and the ❄ button in the footer turns all of it off.'
    ]},
    {date: '2026-11-17', version: '1.29.16', title: 'Something is coming', kind: 'soon',
     img: 'news-soon.jpg', tags: ['???', 'Top secret'], items: [
      'Something is taking shape behind the curtain. We can\'t say what.',
      'A few shapes in the dark and one big question mark. Guess all you like.',
      'No more clues. Watch this space.'
    ]},
    {date: '2026-11-17', version: '1.29.15', title: 'Flickerwood', kind: 'game', games: ['Flickerwood'],
     img: 'm/thumbs/flickerwood.jpg', tags: ['Arcade', 'Maze chase', 'Solo', 'Pixel art'], items: [
      'Flickerwood: an 8-bit maze chase by moonlight. Steer Glim the firefly through a hedge maze, gather every speck of pollen, and keep away from four night critters that each hunt in their own way.',
      'A moonbloom dazzles them for a few seconds so you can send them home for points, a dash gets you out of a tight spot, and eating without a gap builds a chain worth up to five times as much.',
      'Five glades of different shapes with tunnels that slow the critters, quicker every glade. Keyboard, or swipes and a pad on a phone. Your best score goes on the Leaderboards.'
    ]},
    {date: '2026-11-17', version: '1.29.14', title: 'Driftfall: ten weapons and real scopes', kind: 'feature',
     img: 'm/thumbs/drop-zone.jpg', tags: ['Driftfall', 'Ten weapons', 'Scopes', 'Storm'], items: [
      'Ten weapons, two of every kind: Pistol and Heavy Pistol, SMG and Drum SMG, Pump and Auto Shotgun, Rifle and Heavy Rifle, Bolt Sniper and Scout Sniper. Each has its own shape, sound and punch.',
      'Every weapon has its own view when you aim, and the two snipers have a real scope to look down.',
      'The storm is a wall of thundercloud with rain and lightning. You get a warning when it is coming or you are in it, and the compass marks the safe zone.',
      'The hotbar shows a picture of what is in each slot. Scrap has its own chip in big figures, and B (or a tap on the chip) brings out the build pieces.',
      'Characters are a fifth smaller, ramps and stairs are solid so nobody comes up through them, and the ground is a painted map of the island: grass, tracks, sand and paving.',
      'Fights last a little longer and the storm closes more slowly, while running is nearly as quick as it was.',
      'A new look too: shadows, a sun in the sky and a sea that catches the light. Walls, trees, cars and fences break when you shoot them.'
    ]},
    {date: '2026-11-17', version: '1.29.13', title: 'Three new daily puzzles', kind: 'game', games: ['Mainstream', 'Thereabouts', 'Yardstick'],
     img: ['m/thumbs/mainstream.jpg', 'm/thumbs/thereabouts.jpg', 'm/thumbs/yardstick.jpg'], tags: ['Daily puzzles', 'Estimation', 'Bigger Deepword'], items: [
      'Mainstream: Deepword turned upside down. Ten prompts, 30 seconds each, and the best answer is the one most people would give.',
      'Thereabouts: three numbers a day that nobody knows by heart, like heartbeats in a lifetime or trees on Earth. Work each one out roughly, lock it in and see how many times out you were.',
      'Yardstick: judge sizes by eye. Stretch a shape until it looks right next to one whose size you are told, five rounds a day, then see the real size drawn over your guess.',
      'That makes 24 daily puzzles, and each of the new ones has an Unlimited mode for practice.',
      'Deepword and Puffer Party know a lot more: 500 new questions, about three times as many answers, and one wrong letter in a long answer still counts. Puffer Party has 45 new categories.'
    ]},
    {date: '2026-11-17', version: '1.29.12', title: 'Tumble Trials: 23 rounds and always 16 beans', kind: 'feature',
     img: 'm/thumbs/tumble-trials.jpg', tags: ['Tumble Trials', '14 new rounds', '16 contestants'], items: [
      'Fourteen new rounds, 23 in all. Ride lifts up a tower in Going Up, cross turning barrels in Barrel Roll Row, hop ferries in Ferry Frenzy, outrun the roller in Roller Rink, and race for the crown in Crown Dash, a new final.',
      'Every show starts with 16 contestants. Bots take the empty places, so three friends play with 13 bots and a solo show is you and 15.',
      'No two shows go the same way: the order of races and survivals, how many go through each round and how many reach the final all change.',
      'A race shows the place you are running in, the intro card lists the show\'s rounds, and the camera stays clear of walls.',
      'Each round has its own sky and colours. Fixed: bots that got stuck for good, and crowds pushing a bean down through the floor.'
    ]},
    {date: '2026-11-17', version: '1.29.11', title: 'Backrooms: edit your builds', kind: 'feature',
     img: 'm/thumbs/backrooms-1v1.jpg', tags: ['Backrooms', 'Editing', 'Name tags'], items: [
      'Aim at a wall, floor or ramp you built and press G (Edit on a phone). It turns into tiles: shoot the ones you want open to cut a door or a window, then press G again.',
      'Reload makes the piece whole again, and Aim cancels.',
      'Can\'t find each other? After 1:30 of a round, a name tag flashes over everyone still standing for two seconds in every 15, through walls.',
      'Ramps are solid, so nothing walks or jumps up through a build.',
      'New lighting that shows the rooms, new guns and shot effects, and a shadow under every character.'
    ]},
    {date: '2026-11-17', version: '1.29.10', title: 'Design your own avatar', kind: 'feature',
     tags: ['Avatars', 'Online', 'Party'], items: [
      'Press Edit avatar in your row of the Online panel, or tap your own face there or on your Party card.',
      'Choose your skin tone, hair style and colour, eyes, eyebrows, mouth, cheeks, glasses, hat, shirt and background, and watch the preview change as you go.',
      'Save, and everyone sees the new you in Online, Party and the Leaderboards. Reset gives back the face you started with.'
    ]},
    {date: '2026-11-17', version: '1.29.9', title: 'Leaderboards: medals, ratings and a button in every game', kind: 'feature',
     tags: ['Leaderboards', 'Miles', 'Ranked'], items: [
      'The top three on the Miles board wear a tag next to their badge wherever their name shows: #1, #2 and #3 all time in gold, silver and bronze, and the same three for this week.',
      'Every game has a Leaderboard button that opens that game\'s boards without leaving the game.',
      'Ranked ratings in twelve online games, Boostball, Rumble Karts, Backrooms and Driftfall among them. Everyone starts at 1000, beating real players moves you up, and each game has an Elo board. Matches against only bots don\'t count.',
      'This week now runs from Monday to Sunday, and the Miles board shows miles alone, without the hours underneath.',
      'Slipstream has new boards for clean laps and races, where no corner was cut.'
    ]},
    {date: '2026-11-17', version: '1.29.8', title: 'Public parties: join in one tap', kind: 'feature',
     tags: ['Parties', 'Online', 'Playing now'], items: [
      'A party is Public unless its leader picks Private. Public parties show in the Online panel with a Join party button, so you can get in without asking first.',
      'Leaders choose Public or Private right under the party code, and everyone in the party is told when someone joins.',
      'Playing now, above the Party panel, lists the online games you can join this minute, and anyone in a game you can join has a Join button on their row.',
      'Rather be left alone? Switch off Let people join my games in the Online panel.'
    ]},
    {date: '2026-11-17', title: 'Capture the flag in Shell Crackers', kind: 'feature',
     tags: ['Shell Crackers'], items: [
      'A new mode: two teams, Red and Blue, a flag each. Grab the other team\'s flag and carry it back to your own stand to score. First to 3 captures wins.',
      'You can only score while your own flag is home. A dropped flag goes back when a team-mate touches it, or after 20 seconds.',
      'Carrying a flag makes you a little slower, you can\'t scope, and everyone can see where you are.',
      'Pick Capture the flag on the menu, then Practice (3 v 3 with bots), Play in room or Quick match. It works on all six maps and doesn\'t change your rating.'
    ]},
    {date: '2026-11-17', title: 'Three new Shell Crackers maps', kind: 'feature',
     tags: ['Shell Crackers'], items: [
      'Deep Freeze: a cold store, all indoors. Tight corridors, a freezer hall, a catwalk over it and a control room above each corridor.',
      'Sunny Side Sands: a wide-open desert with a fort at each end of a long road, a deep dry wash to sneak along and a rock mesa on each side.',
      'Hardboil Heights: a three-tier hill to fight up, with tunnels through the bottom of it that cross under the summit.',
      'They join Farmstead, Yolk Works and Eggsburg in practice and in rooms.'
    ]},
    {date: '2026-11-16', version: '1.29.7', title: 'A new look for 21 games', kind: 'feature',
     img: ['m/thumbs/slipstream.jpg', 'm/thumbs/turbo-trail.jpg', 'm/thumbs/melon-merge.jpg'], tags: ['Graphics', 'Cars', 'Parkour', 'Puzzles'], items: [
      'Cars: Slipstream has true team colours, painted skies, reshaped cars and tyre smoke. Rumble Karts has skies, far hills, a panelled arena floor and glossier karts. Rampline has road markings, dust, smoke and boost flames. Boostball has sculpted cars, a stadium and shadows.',
      'Parkour: every Turbo Trail world has its own sky and sea, with a redrawn runner and speed effects. Escapade has molten lava and a light of its own in every level. Updraft has a cloud sea and signs you can read.',
      'Spire has a simpler menu with one big Play button, a coach for your first climb and an arrow that points the way.',
      'Shooters and party games: six redrawn guns, muzzle flashes and tracers in Shell Crackers, a rebuilt hunter in Odd One Out, paint splats and a sparkle when someone is found in Chromaflage, smooth scaled snakes in Coil, and a leather-and-felt table with new cards and chips in Showdown.',
      'Puzzles: fruit with faces in a glass jar in Melon Merge, keycap blocks in Stackfall, new tile colours on a walnut board in 2048, a framed board and sparks in Gridpop, and a new sea with redrawn creatures in Deepword.',
      'Driftfall, Tumble Trials and Backrooms got theirs too.'
    ]},
    {date: '2026-11-16', version: '1.29.6', title: 'More Escapade, Asteroid Run and Rampline', kind: 'feature',
     img: ['m/thumbs/escapade.jpg', 'm/thumbs/asteroid-run.jpg', 'm/thumbs/rampline.jpg'], tags: ['Escapade', 'Asteroid Run', 'Rampline', 'Edit layout'], items: [
      'Catching up on the last two weeks. Escapade has six worlds, 48 levels in all: after Breakout and Lost and Found come Deep Down, Full Power, Sky High and The Last Door.',
      'Asteroid Run has 57 levels and eight runners with their own tricks. Endless changes zone as you go, and its Daily run is the same tunnel for everyone.',
      'Rampline has 30 tracks in four tiers, online boards with ghosts to race, and Community tracks that other players have published.',
      'Edit layout, at the top of the games, lets you put the page in your own order and choose which games get big cards.'
    ]},
    {date: '2026-11-16', version: '1.29.5', title: 'Boostball bumps and other fixes', kind: 'fix',
     tags: ['Boostball', 'Slipstream', 'Back Room'], items: [
      'Boostball: ram a car and it is shoved away harder while you carry on, and bots get pushed properly. Cars, bots and the ball move more evenly on any screen, and cars come down with more weight.',
      'Slipstream: Monaco\'s hairpin is fixed, and buildings and masts keep clear of the road.',
      'The row of game types (Cars, Shooters, Parkour and the rest) stays right above the games, under Online, when you have put the page in your own order.',
      'Gridpop blocks are plain again, with no marks stamped on them, and Showdown fits a phone held sideways.'
    ]},
    {date: '2026-11-16', version: '1.29.4', title: 'One Turkey Week switch', kind: 'fix',
     tags: ['Back Room', 'Thanksgiving'], items: [
      'Turkey Week now has one switch, at the top of this page, in place of a button inside every game. Turn it off here and every game looks as usual the next time you open it.'
    ]},
    {date: '2026-11-15', version: '1.29.3', title: 'Turkey Week, until Thanksgiving', kind: 'feature',
     tags: ['Thanksgiving', 'Shell Crackers', 'Rumble Karts', 'Melon Merge', 'Trivium'], items: [
      'Until November 26: eggs in Shell Crackers are turkeys in pilgrim hats, karts in Rumble Karts are turkeys on wheels, and Melon Merge is a Thanksgiving dinner from a cranberry up to the turkey.',
      'Coil has corn and cranberries to eat, the Boostball ball is a pumpkin, and Odd One Out hides pumpkins, pies, hay bales and a turkey among its props.',
      'Pilgrim hats in Driftfall, Tumble Trials, Backrooms and Slipstream, and on the seekers in Chromaflage.',
      'Trivium has a Thanksgiving category. On Thanksgiving Day the Daily ten, Hunch, Quartets, Crosslet and Poopdle are all Thanksgiving puzzles.',
      'The Turkey Week switch at the top of this page turns the look off in every game.'
    ]},
    {date: '2026-11-14', version: '1.29.2', title: 'Fall buttons', kind: 'fix',
     tags: ['Back Room', 'Fall'], items: [
      'The green Play buttons, labels and links are harvest gold for the fall, so they match the rest of the page.'
    ]},
    {date: '2026-11-14', version: '1.29.1', title: 'A simpler suggestion box', kind: 'fix',
     tags: ['Back Room', 'Suggestions'], items: [
      'The box at the top of the page is now just that: a box. Type a suggestion or report an error and press Send, with no game or category to pick first.'
    ]},
    {date: '2026-11-14', version: '1.29', title: 'A proper fall look', kind: 'feature',
     tags: ['Back Room', 'Fall', 'Thanksgiving'], items: [
      'The cards now take on warm fall colours with the background instead of sitting grey on top of it, most of all in dark mode.',
      'A harvest scene sits behind the page: a pumpkin patch with wheat, a low sun, a branch, and a Thanksgiving turkey in a pilgrim hat that pecks at the ground.',
      'Leaves still fall, with the odd acorn. On a phone the pumpkins and the turkey are at the bottom of the page. The 🍂 button in the footer still turns it all off.'
    ]},
    {date: '2026-11-13', version: '1.28.1', title: 'Odd One Out: size sets your speed, and shots are free', kind: 'fix',
     img: 'm/thumbs/odd-one-out.jpg', tags: ['Odd One Out', 'Balance'], items: [
      'Props: the smaller the object you become, the slower you move. Big objects are now the quick ones.',
      'Hunters: shooting a real object no longer costs health. A host who wants the old penalty can switch it on in the lobby.'
    ]},
    {date: '2026-11-13', version: '1.28', title: 'Find a game faster', kind: 'feature',
     tags: ['Back Room', 'Puzzles', 'Layout'], items: [
      'Six buttons at the top of the games jump straight to Cars, Shooters, Parkour, Party games, Puzzles or Arcade.',
      'The most played kind of game comes first, and the most played game leads each group.',
      'Every daily puzzle now has its own small tile that says what it is: "Guess the 5-letter word" is Hunch, "Find the country on a globe" is Hotspot, and so on.',
      'Playing now moved up, above the Party panel.'
    ]},
    {date: '2026-11-13', version: '1.27', title: 'The Marketplace is open', kind: 'feature',
     tags: ['Buy and sell', 'Haggle', 'No fees'], link: {text: 'Open the Marketplace', href: '/marketplace/'}, items: [
      'A new Marketplace tab on the main site: post things you no longer need, with a photo and an asking price, and browse what other people are selling.',
      'Haggle over anything: every buyer gets a private thread with the seller to offer, counter and agree a price, and each listing shows its best open offer.',
      'You pay the agreed price by card. Nobody sees who they are dealing with until the item is paid for; then buyer and seller get each other\'s details to arrange the handover.',
      'The marketplace takes no cut of your sale for now.'
    ]},
    {date: '2026-11-12', version: '1.26', title: 'Tidewick: a bigger picture and truer jumps', kind: 'feature',
     img: 'm/thumbs/tidewick.jpg', tags: ['Tidewick', 'Full screen', 'Physics'], items: [
      'The picture now fills the window instead of stopping at the nearest whole size, on computers and phones. Press F (or the Full screen button) to give it the whole screen.',
      'The higher running jump now starts as soon as you are going faster than a walk, not only at full speed.',
      'Running into a wall stops you, so a jump from against a wall is a normal standing jump and no longer a full running one.',
      'Skids turn round a little sooner, long falls are a touch faster, and right Shift runs too.'
    ]},
    {date: '2026-11-12', version: '1.25', title: 'Patchwork Tower', kind: 'game', games: ['Patchwork Tower'],
     img: 'm/thumbs/patchwork-tower.jpg', tags: ['Arcade', 'Solo', 'Pixel art'], items: [
      'Patchwork Tower: a one-screen pixel-art arcade game. Rivet the repair bot hops from window to window on a brick tower, fixing each one until it glows, while the gargoyle on the roof kicks bricks down the column it stands over.',
      'Its eyes go red and red arrows mark the columns before every kick. Higher floors add planters, shutters, bats and double kicks; cocoa makes you invincible for a few seconds. Your best score goes on the Leaderboards.',
      'It takes the place of Hivefix, which has been retired: the old link opens Patchwork Tower.'
    ]},
    {date: '2026-11-12', version: '1.24', title: 'Odd One Out: no more roofs, and a fresh coat of paint', kind: 'feature',
      items: ['Nobody can stand on roofs, wall tops, fences or other players any more: you slide off, like walking into a wall.',
        'Turning into something can no longer lift you onto anything or push you through a wall.',
        'Stray off the map and a warning counts down from 3, then puts you back. Hunters see anyone who hides out of bounds at the nearest real spot, and staying out for 5 seconds of a hunt knocks you out.',
        'New look: softer light, a sky with clouds, glowing ceiling lights, skirting boards and soft shadows under everything, disguised players included.',
        'Graphics setting is now Low, Medium or High.'],
      img: 'm/thumbs/odd-one-out.jpg', tags: ['Odd One Out', 'Anti-cheat', 'Graphics']},
    {date: '2026-11-11', version: '1.22', title: 'Tidewick', kind: 'game', games: ['Tidewick'],
     img: 'm/thumbs/tidewick.jpg', tags: ['Platformer', '2 stages', 'Boss'], items: [
      'Tidewick: an 8-bit style side-scroller on a rainy harbour at dusk. Run and jump Pip across the quay, stomp Bilges and Whelks, knock lantern crates for brass buttons, find the cellar under the smoking chimney, and reach the signal mast.',
      'Then cross the Breakwater fortress, over dark water, to the Tollkeeper on its drawbridge: slip past it to the winch, or throw five sparks. Your best score goes on the Leaderboards.'
    ]},
    {date: '2026-11-10', version: '1.21', title: 'Lokop: long stages and a camera that follows', kind: 'feature', games: ['Lokop:lunge-line'],
     img: 'm/thumbs/lunge-line.jpg', tags: ['Long stages', 'Camera', 'Ledge hang', 'Deeper crouch'], items: [
      'Every stage is now a long stretch, about four screens, with raised sections, walkways, tunnels and gaps, and you can roam it back and forth while the camera follows the fight.',
      'Fall past an edge and you grab it and hang: press up or jump to pull yourself up, or down to let go.',
      'Crouching is a proper deep squat now, so you can see at a glance who is ducking.',
      'Matches are 3 stages long by default.'
    ]},
    {date: '2026-11-10', version: '1.20', title: 'Lokop: calmer, easier, and Practice', kind: 'feature', games: ['Lokop:lunge-line'],
     img: 'm/thumbs/lunge-line.jpg', tags: ['Practice', 'Easier bots', 'Crouch and kick', 'Stages'], items: [
      'A new Practice button drops you into an arena on your own, with a list of moves that tick off as you try them and an optional dummy to hit.',
      'Fencers move more calmly, face whichever way you press, and are now simple one-colour pixel figures.',
      'Hold down to crouch under a sword, and attack while crouched for a sliding kick that knocks the other fencer flat.',
      'The bots are much easier: Easy is a real beginner and is the new default, and there are four levels.',
      'Each stage has its own look and a banner when you reach it, matches can be 3 stages long, and paint splats now stay on the floor for the whole match.'
    ]},
    {date: '2026-11-10', version: '1.19', title: 'Lunge Line is now Lokop', kind: 'feature', games: ['Lokop:lunge-line'],
     img: 'm/thumbs/lunge-line.jpg', tags: ['8-bit look', 'Paint splats', 'New arenas', 'Faster moves'], items: [
      'Lunge Line has a new name, Lokop, and a whole new look: chunky pixel art, a pixel font and chip-tune music and sound.',
      'A touch now bursts the loser into paint of their colour, and the splats stay on the floors and walls for the rest of the match.',
      'Moving is much quicker and tighter: faster runs and stops, shorter lunges, a quicker roll, a jump you can steer and a heavier dive kick.',
      'Four new arenas made of plain stages with platforms, steps, low tunnels and gaps, and no more wind, ice, steam or crumbling floors. To win, run off the end of the last stage and drop into the pit.',
      'Your touches, streaks, wins, keys and settings carry over, and old invite links still work.'
    ]},
    {date: '2026-11-09', version: '1.18', title: 'Updraft: 2,000 m more', kind: 'feature',
     img: 'm/thumbs/updraft.jpg', tags: ['3,000 m', 'Five new zones', 'New leaderboard'], items: [
      'Updraft: 2,000 m more. The old summit at 1,000 m is now a milestone, and the climb goes on to the Crown at 3,000 m through five new zones.',
      'Aurora Drift, where platforms blink on and off in time; Storm Front, with rain, lightning and gusts that push you in mid-air; Skyport, a floating town at sunset with conveyor belts, barge traffic, cannons and a blimp; Orbit Yard, in low gravity over the curve of the world; and The Crown, with rising waves of steps, a giant pendulum and a carousel of moons.',
      'Your best time to the old summit still counts, and there\'s a new Leaderboard for the fastest climb to the Crown. A run saved at the old top carries on from there.'
    ]},
    {date: '2026-11-06', version: '1.16', title: 'Rampline', kind: 'game', games: ['Rampline'],
     img: 'm/thumbs/rampline.jpg', tags: ['Stunt racer', 'Time trials', 'Track builder'], items: [
      'Rampline: a stunt time-trial racer. One little car, tracks built from blocks, and the clock: brake into the corners, land your jumps straight, hold on round loops and along wall rides, and race a ghost of your best run for bronze, silver, gold and the builder\'s time on 20 tracks.',
      'It comes with a track builder: snap pieces together on a grid, test drive straight away, and share your track as a code that anyone can paste in to race it.'
    ]},
    {date: '2026-11-04', version: '1.15', title: 'Asteroid Run', kind: 'game', games: ['Asteroid Run:asteroid-run'],
     img: 'm/thumbs/asteroid-run.jpg', tags: ['Runner', 'Space tunnels', 'Endless mode'], items: [
      'Asteroid Run: a runner through tile tunnels floating in space. You run on your own; sidestep, jump, and run onto a wall to turn the whole tunnel. Cracked, icy, conveyor, boost and sticky tiles, five runners with their own feel, 32 levels on a branching map and an Endless mode.'
    ]},
    {date: '2026-11-04', version: '1.14', title: 'Driftfall', kind: 'game', games: ['Driftfall:drop-zone'],
     img: 'm/thumbs/drop-zone.jpg', tags: ['Battle royale', 'Up to 30 players', 'Build'], items: [
      'Driftfall: a battle royale for up to 30. Ride the Drifter over Gullrock Isle, jump and glide down, open chests for pistols, SMGs, shotguns, rifles and snipers, heal up, build walls and ramps like Backrooms, and outlast the storm. Quick match into a public room, play with friends, or practise against bots.'
    ]},
    {date: '2026-10-30', version: '1.13', title: 'Daily Puzzles', kind: 'game', games: ['Daily Puzzles:daily', 'Puffer Party', 'Hunch', 'Quartets', 'Hotspot', 'Deadline Day', 'Ninefold', 'Poopdle'],
     img: ['m/thumbs/daily.jpg', 'm/thumbs/hotspot.jpg', 'm/thumbs/puffer-party.jpg'], tags: ['21 puzzles a day', 'Streaks', 'Party game'], items: [
      'Daily Puzzles: a new page with 21 new puzzles every day, plus Deepword\'s daily dive, the same for everyone and fresh at midnight. It shows what you\'ve done today and keeps your streak going.',
      'Word: Hunch (guess the five-letter word), Fourcast (four words at once), Quartets (sort sixteen words into four groups), Crosslet (a mini crossword), Sleight (one cryptic clue), and Nearword and Warmer (find the secret word by its meaning).',
      'Logic: Ninefold, three new sudokus a day from Easy to Hard, and Poopdle, a word ladder where every path ends at POOP.',
      'Geography: find the mystery country on a glowing globe in Hotspot, from its shape in Outline, from its flag in Unfurl, or by the countries in between in Overland.',
      'Soccer: Deadline Day, Journeyman, Scout Report, Crossbar, Teamsheet, Back Four, Stat Duel and Top Bins, all from one big list of players.',
      'Every puzzle has a share card with no spoilers, an Unlimited mode for practice, and its own Leaderboards.',
      'Puffer Party: a new hot-potato word game for 2 to 12. Name something in the category before the pufferfish pops on you, with friends online or against bots.'
    ]},
    {date: '2026-10-30', version: '1.12', title: 'Party chat and Back Room sections', kind: 'feature', items: [
      'Party chat: message your party straight away, with no chat request first, in its own Party chat channel.',
      'Chat inside the games: when you\'re in a party, press T in an online game to send a message, and your party\'s messages show at the side of the screen. On a phone, tap Chat in the top bar.',
      'The Back Room is now in sections, Puzzles, Parkour, Shooter / Action, Multiplayer and Single player, on the computer and on the phone version.',
      'Leaderboards: play time no longer goes up and down when you play on two devices, and if you played as a guest before signing in with Google, your two entries now merge into one.'
    ]},
    {date: '2026-10-29', version: '1.11', title: 'Turbo Trail, Escapade and Spire', kind: 'game', games: ['Turbo Trail', 'Escapade'],
     img: ['m/thumbs/turbo-trail.jpg', 'm/thumbs/escapade.jpg', 'm/thumbs/spire.jpg'], tags: ['Obby', 'Escape rooms', 'Online races'], items: [
      'Turbo Trail: a speedrun obby with 25 short levels across five worlds. Race the clock for gold medals and your own ghost, try all 25 in one full run, or race up to 12 friends online.',
      'Escapade: parkour your way out of eight escape rooms. Hop the desks over lava, dodge the lasers, find the key and crack the keypad code to reach the EXIT, on your own or with up to 12 in a room.',
      'Spire is back, with a checkpoint at every landing, four new sections, and coins to grab on the way up and spend on hats.'
    ]},
    {date: '2026-10-29', version: '1.10', title: 'New Backrooms every round', kind: 'feature', items: [
      'Backrooms: Level 0 gets a fresh random layout every round, with corridors, offices, pillar halls and dark patches, so no two rounds play the same.',
      'Gridpop: blocks are easier to place. The piece floats above your finger, snaps to the nearest free spot and lands exactly where its outline shows.',
      'Shell Crackers runs smoother on slow laptops, other eggs are never drawn inside walls, and nobody spawns inside a wall or gets launched onto a roof when stuck.',
      'Slipstream: every lap you finish now counts for the fastest-lap boards, and cutting the track only adds time to your race, not to your laps.',
      'Change your name and it now shows everywhere within a few seconds: Online, Party and the Leaderboards.',
      'The site\'s owners now wear a Captain badge, one step above Private Jet.'
    ]},
    {date: '2026-10-29', version: '1.9', title: 'Avatars and status tiers', kind: 'feature', items: [
      'Everyone now has an avatar: a little face drawn from your account, the same wherever your name shows (Online, Party, Leaderboards).',
      'Miles with us: play time and wins add up to a status tier next to your name, from Economy through Business Class and First Class to Private Jet. Your own card says how far you are from the next one.',
      'Tiers come from the same self-reported numbers as the leaderboards, so they\'re for bragging rights.'
    ]},
    {date: '2026-10-28', version: '1.8.1', title: 'Fixes for walls, laps and online play', kind: 'fix', items: [
      'Backrooms: building a wall or floor on someone, standing on an edge or walking up a ramp under a floor can no longer put you inside a wall, and other players are never drawn inside one.',
      'Chromaflage: no more slipping between wall pieces or squeezing under chairs and low furniture.',
      'Slipstream: the fastest-lap board works again, and opens on a new All tracks view with the record for every track.',
      'Shell Crackers, Backrooms and Rumble Karts now count your deaths, and have a K/D board (you need 20 kills to show up).',
      'Online games wait longer for a slow sign-in and say so, Rumble Karts rooms hold up to 12 karts, and Coil and Boostball bots keep moving when the host switches tabs.',
      'Spire has been archived, so it\'s no longer on the games list or in Parties. Your Spire bests stay on the Leaderboards.'
    ]},
    {date: '2026-10-28', version: '1.8', title: 'New maps, modes and weapons', kind: 'feature', items: [
      'Chromaflage: six new maps (a school, an office, a supermarket, a hotel, a leisure centre and a block of flats). Online rooms play three of the nine each day and switch map every 15 minutes.',
      'Rumble Karts: two new weapons, Nico\'s Cream Cannon (slows and splats whoever it hits) and the rare Angry Whip.',
      '2048: new Mega (6 × 6), College and Dessert modes, each with its own best score and leaderboard.',
      'Parties: ask to join someone\'s party from their card, and the leader can remove people. You can also block someone just until you close the tab.'
    ]},
    {date: '2026-10-28', version: '1.7', title: 'Deepword', kind: 'game', games: ['Deepword'],
     img: 'm/thumbs/deepword.jpg', tags: ['Daily word dive', 'Up to 12 online'], items: [
      'A daily word dive: eight prompts a day, the same for everyone, and the rarer your answer, the deeper you sink.',
      'Blowfish Brawl: up to 12 players get the same prompt, and an answer someone already sent puffs you up. Three puffs and you pop.'
    ]},
    {date: '2026-10-23', title: 'Four puzzle games', kind: 'game', games: ['Gridpop', '2048', 'Stackfall', 'Melon Merge'], items: [
      'Gridpop: drag blocks onto an 8 × 8 grid and pop full rows and columns. Clear again quickly to build a combo.',
      '2048: slide and join number tiles until you make 2048, then keep going.',
      'Stackfall: falling blocks in two modes, Classic line clears and Sand, where pieces crumble and any colour that links wall to wall dissolves.',
      'Melon Merge: drop fruit into a jar and squish matching pairs together, all the way up to a watermelon.'
    ]},
    {date: '2026-10-21', version: '1.6', title: 'Online panel and cabin chat', kind: 'feature', items: [
      'A new Online panel under Party shows who else has the Back Room open, and whether they\'re idle, in a party or in a game.',
      'Tap someone to send a private message, invite them to your party, or invite them into the room you\'re playing in.',
      'Cabin chat: one shared chat for everyone online, with Mute and Block if you need them.',
      'Got an idea or found a bug? The "Tell us" box at the top of the page sends it straight to us.',
      'Smoother online movement: other players glide instead of jumping around on slow school Wi-Fi, in Shell Crackers, Backrooms, Chromaflage, Odd One Out, Spire, Updraft and Coil.',
      'This What\'s new list, so you can see what changed since you last played.'
    ]},
    {date: '2026-10-20', version: '1.5', title: 'Four new games and 4v4 Backrooms', kind: 'game',
     games: ['Spire', 'Updraft', 'Odd One Out', 'Tumble Trials', 'Chromaflage'], items: [
      'New game: Spire, an obby race up a tower stacked from random sections. By the evening it got higher jumps, faster running and a fresh look.',
      'Spire first person: press V (or the eye button on a phone) to climb from your own eyes.',
      'New game: Updraft, a 1,000 m climb from a city street to the edge of space, with no checkpoints.',
      'Updraft slow motion: hold F (or Slow on a phone) in mid-air to line up a tricky landing. The clock keeps running, though.',
      'New game: Odd One Out, Props vs Hunters for up to 16. Turn into anything in the room and keep very still.',
      'New game: Tumble Trials, a wobbly knockout show for up to 16. Last bean standing wins the crown.',
      'New game: Chromaflage, hide and seek where you paint yourself to match the room.',
      'Chromaflage v2: smaller characters that can stick to walls, bigger maps and lots more to hide behind.',
      'Chromaflage v3: a rounder, softer doll and three new maps, Hollyhock Manor, Marlowe Museum and Kirinoya Inn.',
      'Backrooms now has teams: Red vs Blue from 1v1 up to 4v4, in rooms of up to 8.',
      'Rebindable keys: most keyboard games have a Controls button to change any key (and mouse buttons in some).',
      'Boostball: a landing marker shows where the ball will come down, wall driving is smoother, play goes on at 0:00 until the ball lands, kickoffs can\'t squeeze the ball through a car, and braking is softer.',
      'Parties: everyone now joins a game under their party name, and the party game list works again.',
      'Starhop, Quarry, Kartwheel, Abyssal and Hail Mary have been archived to make room for the new games.'
    ]},
    {date: '2026-10-18', version: '1.4', title: 'Parties and a training range', kind: 'feature', items: [
      'Parties: group up with up to 8 friends, and the leader takes everyone into the same game room at once.',
      'Shell Crackers Training range: bullseye boards, balloons and moving dummies to sharpen your aim, with hit and accuracy stats.',
      'Slipstream bots are faster: they brake later, boost out of corners and no longer slow down for nothing.',
      'Slipstream track limits are gentler: running wide only costs you time, and only a corner cut that gains time adds a 1-second penalty.'
    ]},
    {date: '2026-10-17', version: '1.3', title: 'The Back Room on your phone', kind: 'feature', items: [
      'A phone version of the Back Room with every game as a tile. Add it to your home screen and it opens like an app.',
      'Touch controls for Shell Crackers, Backrooms and Quarry.',
      'Touch buttons no longer overlap in Kartwheel, Slipstream and Boostball, and Rumble Karts and Abyssal fit phone screens better.'
    ]},
    {date: '2026-10-15', version: '1.2', title: 'New Shell Crackers maps', kind: 'feature', items: [
      'Shell Crackers has new, bigger maps built from blocks: Farmstead, Yolk Works and Eggsburg, with buildings to go inside, upper floors, rooftops and tunnels underneath.',
      'The Back Room now shows games three to a row on wide screens.'
    ]},
    {date: '2026-10-14', version: '1.1', title: 'Showdown poker and real circuits', kind: 'game', games: ['Showdown'], items: [
      'New game: Showdown, no-limit Texas Hold\'em for up to 8, with bots to fill the table. The bots also stopped folding to every all-in.',
      'Slipstream: real Grand Prix circuits, a V10 engine sound, DRS and F1-style track limits, plus smoother contact between cars online.',
      'Boostball: drive up the walls, with real drifting and quicker stopping.',
      'Shell Crackers ranked: the more real players in a match, the more your rating moves.',
      'Quarry: combat and XP, weather, animals and farming.'
    ]},
    {date: '2026-10-13', version: '1.0', title: 'Trivium arrives', kind: 'game', games: ['Trivium'], items: [
      'New game: Trivium, with about 1,800 questions: a Daily ten, quick play by category, Survival, Blitz and live contests with friends.',
      'The most played games now come first.',
      'Kartwheel: proper power slides, like the old-school kart games.',
      'Quarry: every overworld ore, deepslate, much bigger caves, the Nether and the End, and a smoother frame rate.'
    ]}
  ];

  // Pinned at the very top of the strip for `days` days from `from` (see "Spotlight" above).
  var SPOTLIGHT = {
    from: '2026-11-09', days: 21,
    kicker: 'New battle royale', game: 'Driftfall:drop-zone', img: 'm/thumbs/drop-zone.jpg',
    tags: ['Up to 30 players', 'Drop in · loot · build', 'Last one standing']
  };

  // The partner banner under the strip (see "Partner banner" above). To change it, edit its lines; on: false for none.
  var ADS = [
    {
      on: true,
      name: 'Flux Preformance',                               // the brand's full name ("pre-formance", on purpose); the banner has room for it
      strong: 'Pre',                                          // drawn in bold inside the name, as in their logo: Flux **Pre**formance
      line: 'Protein overnight oats in five flavours. Not out yet.',   // one short line, in our own words (60 characters at most)
      button: 'Reserve now',                                  // pre-launch: you reserve with your email, nothing is bought
      href: 'https://fluxpreformance.com/',                   // where the tile goes (https only), in a new tab; reserving is on the home page
      img: 'flux-oats.webp',      alt: 'Five pouches of Flux Preformance overnight oats, one per flavor, one held up by a hand',  // the brand's own photo, cropped
      art: 'candy',                                           // the drawing used if there's no picture
      bg: '#F8F3E9', ink: '#10233D', btn: '#246B67', btnInk: '#FFFFFF'   // the site's cream, navy and teal: used only with theme: false (or as fallbacks)
    }
  ];

  // Spanish (lang.js): this script's words, and T() for the labels put together here; dates follow the language the page opened in.
  var T = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    BackRoomLang.add({
      'What\'s new': 'Novedades', ' (new)': ' (nuevo)', 'New game': 'Juego nuevo', 'Update': 'Actualización', 'Bug fix': 'Arreglos',
      'Coming soon': 'Muy pronto', 'New look': 'Nuevo look', 'Today': 'Hoy', 'Yesterday': 'Ayer', 'New game!': '¡Juego nuevo!', 'New games!': '¡Juegos nuevos!', 'New games': 'Juegos nuevos',
      'Show older': 'Ver anteriores', 'Show older (1 more day)': 'Ver anteriores (1 día más)', 'Show older ({n} more days)': 'Ver anteriores ({n} días más)',
      'At a glance': 'De un vistazo', 'All updates': 'Ver todas', 'Next update': 'Siguiente novedad', 'Latest updates': 'Últimas novedades',
      'Update {i} of {n}': 'Novedad {i} de {n}', 'Hide this': 'Ocultar', 'Open': 'Abrir', 'Read more': 'Leer más', 'Latest': 'Lo último', 'Learn more': 'Más info',
      // The rack of covers, In brief and the story.
      'All new': 'Todo nuevo', 'Read the story': 'Leer la nota', 'Just in': 'Recién llegado', 'No. {v}': 'N.º {v}', 'Vol. {v} · No. {n}': 'Vol. {v} · N.º {n}',
      '{n} new': '{n} nuevas', '1 new': '1 nueva', 'Newer': 'Más recientes', 'Older': 'Anteriores', 'In brief': 'En breve', 'Smaller fixes and changes': 'Arreglos y cambios pequeños',
      'The small print': 'La letra chica', 'Every update': 'Todas las novedades', 'Nothing small to report.': 'Nada pequeño que contar.', 'Next story': 'Siguiente nota',
      'Also new in {g}': 'También nuevo en {g}', '{a} & {b}': '{a} y {b}', 'Also new': 'También nuevo', 'Play {g}': 'Jugar a {g}', 'Keywords': 'Palabras clave', '{n} updates': '{n} novedades',
      '{n}: {l} {b} (opens in a new tab)': '{n}: {l} {b} (se abre en una pestaña nueva)',
      '{n}. {b} (opens in a new tab)': '{n}. {b} (se abre en una pestaña nueva)',
      // The spotlight and the ads' own words (brand names stay as they are).
      'New battle royale': 'Nuevo battle royale', 'New battle royale: {g}': 'Nuevo battle royale: {g}', 'Up to 30 players': 'Hasta 30 jugadores', 'Drop in · loot · build': 'Cae · saquea · construye',
      'Last one standing': 'El último en pie',
      'Flux Preformance protein overnight oats. Not out yet.': 'Avena nocturna con proteína de Flux Preformance. Aún no está a la venta.',
      'Protein overnight oats in five flavours. Not out yet.': 'Avena nocturna con proteína en cinco sabores. Aún no está a la venta.', 'Reserve now': 'Reservar ahora',
      // Entry titles and tags shown on the strip (the entries' bullet points stay in English).
      'Something is coming': 'Algo se viene', 'Top secret': 'Alto secreto', 'Happy holidays: the cabin is open': 'Felices fiestas: la cabaña está abierta',
      'Three new daily puzzles': 'Tres puzles diarios nuevos'
    });
  })(0);
  var KIND = { game: 'New game', feature: 'Update', fix: 'Bug fix', soon: 'Coming soon' };
  var SLIDES = 8;    // the most covers in the rack (the big stories: new games, teasers, game updates), before In brief
  var BRIEFS = 8;    // the most entries In brief (the last slide) lists; it shows the ones that fit
  var PAGE = 5;      // All updates: days shown at first, and added by each "Show older"...
  var CARDS = 10;    // ...or fewer, once those days hold this many cards (a day is never split), so a busy day doesn't make a very long list
  var NEW_DAYS = 7;  // a game's story leads with its launch ("All new") for this many days, then with its newest update
  var MORE = 4;      // the most of a game's other entries its story lists under "Also new" (Every update has the rest)
  var SEEN = 'news:seen', SPOT_X = 'news:spot';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var HUES = ['#23946A', '#D9663A', '#4F74D9', '#B14FA5', '#C08D12', '#2A9D9D'];  // chip colours, in turn

  // A game named in `games`: 'Melon Merge' (folder melon-merge) or 'Name:folder'.
  function gameOf(s) {
    if (typeof s !== 'string' || !s.trim()) return null;
    var i = s.lastIndexOf(':'), n = i > 0 ? s.slice(0, i) : s, d = i > 0 ? s.slice(i + 1) : '';
    n = n.trim().slice(0, 40);
    d = (d || n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return n && /^[a-z0-9-]{1,40}$/.test(d) ? { n: n, d: d } : null;
  }
  // Archived games (README: Archived Back Room games) keep their old entries, but a game named in `games` that has been
  // archived gets no "All new" cover, no Play button and no New game chip, so nothing here opens a game that is off the
  // lists. Add a folder here when a game is archived.
  var GONE = ' starhop quarry kartwheel abyssal hail-mary top-bins crosslet outline sleight scout-report teamsheet deadline-day' +
    ' crossbar journeyman stat-duel quartets unfurl overland back-four patchwork-tower fourcast flickerwood warmer tidewick' +
    ' quizstream ';
  function gamesOf(e) { return Array.isArray(e.games) ? e.games.map(gameOf).filter(function (g) { return g && GONE.indexOf(' ' + g.d + ' ') < 0; }) : []; }
  // Snapshots: plain relative paths inside the Back Room folder only (no scheme, no //, no ..), at most 3.
  var IMG_RE = /^(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_.-]*\.(?:jpe?g|png|webp)$/i;
  function imgsOf(e) {
    var a = Array.isArray(e.img) ? e.img : e.img ? [e.img] : [];
    return a.filter(function (x) { return typeof x === 'string' && IMG_RE.test(x) && x.indexOf('..') < 0; }).slice(0, 3);
  }
  function tagsOf(e) {
    return (Array.isArray(e.tags) ? e.tags : []).filter(function (x) { return typeof x === 'string' && x.trim(); })
      .slice(0, 4).map(function (x) { return x.trim().slice(0, 28); });
  }
  // An entry's cover line (its `cover`, a short headline for its cover), or ''.
  function coverOf(e) { return typeof e.cover === 'string' && e.cover.trim() ? e.cover.trim().slice(0, 40) : ''; }

  // Keep only well-formed entries, newest first. An entry dated after today (the viewer's own date) is held back
  // until that day, so something that switches itself on at a date can have its entry written ahead of time.
  var nowD = new Date(), today = nowD.getFullYear() + '-' + ('0' + (nowD.getMonth() + 1)).slice(-2) + '-' + ('0' + nowD.getDate()).slice(-2);
  var list = NEWS.filter(function (e) {
    return e && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && typeof e.title === 'string' && Array.isArray(e.items) && e.date <= today;
  }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  // (dirs: each game's folder, in the order of games; newest.js finds the New tab's cards by it)
  window.BackRoomNews = { entries: list.map(function (e) { return { date: e.date, version: e.version, title: e.title, kind: e.kind, games: gamesOf(e).map(function (g) { return g.n; }), dirs: gamesOf(e).map(function (g) { return g.d; }), items: e.items.slice(), img: imgsOf(e), tags: tagsOf(e), cover: coverOf(e) }; }) };
  if (!list.length) return;

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  function key(e) { return e.date + '|' + (e.version || ''); }
  function local(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function daysAgo(d) {
    var t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((t - local(d)) / 864e5);
  }
  function short(d) {
    var x = local(d), s = MON[x.getMonth()] + ' ' + x.getDate();
    if (window.BackRoomLang && BackRoomLang.get() !== 'en') return BackRoomLang.date(x, x.getFullYear() === new Date().getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
    return x.getFullYear() === new Date().getFullYear() ? s : s + ', ' + x.getFullYear();
  }
  // The dates follow the language, and are redrawn when it changes (they're kept out of the automatic translation).
  function drawDate(e) { var d = e.getAttribute('data-nws-d'); e.textContent = T(rel(d)); e.title = short(d); }
  function drawDay(h) {
    var d = h.getAttribute('data-nws-day'), n = daysAgo(d), x = local(d);
    var full = window.BackRoomLang && BackRoomLang.get() !== 'en' ? BackRoomLang.date(x, { weekday: 'short' }) + ', ' + short(d) : DAY[x.getDay()] + ', ' + short(d);
    h.textContent = '';
    if (n === 0 || n === 1) h.append(el('b', '', T(n === 0 ? 'Today' : 'Yesterday')), ' · ' + full); else h.textContent = full;
  }
  // Spanish for the entries themselves (titles, tags and bullet points) lives in news-es.js, loaded only while Spanish is on.
  var esLoaded = false;
  function loadEs() {
    if (esLoaded || !window.BackRoomLang || BackRoomLang.get() !== 'es') return; esLoaded = true;
    var sc = document.createElement('script'); sc.src = BASE + 'news-es.js';
    sc.onload = function () { document.dispatchEvent(new Event('nws:es')); };   // the covers' headlines are worked out in code: redraw them
    document.head.appendChild(sc);
  }
  document.addEventListener('backroom:lang', function () {
    loadEs();
    document.querySelectorAll('[data-nws-d]').forEach(drawDate);
    document.querySelectorAll('[data-nws-day]').forEach(drawDay);
  });
  function rel(d) { var n = daysAgo(d); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : short(d); }
  function kindOf(e) { return KIND[e.kind] ? e.kind : 'feature'; }
  function shownVer(e) { return kindOf(e) === 'soon' ? '' : e.version || ''; }  // a teaser shows no version: nothing has gone out yet
  function label(e) { return T(KIND[kindOf(e)]) + (shownVer(e) ? ' ' + shownVer(e) : ''); }
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; }

  // The spotlight, when it's on today: {g: {n, d}, id, kicker, img, tags}, or null. Closed in this browser: hidden.
  // A record of closing a spotlight that has ended (or been replaced) is removed.
  var spot = (function () {
    var S = SPOTLIGHT, g = S && gameOf(S.game);
    if (!g || !/^\d{4}-\d{2}-\d{2}$/.test(S.from)) { if (store(SPOT_X)) try { localStorage.removeItem(SPOT_X); } catch (e) {} return null; }
    var n = daysAgo(S.from), id = S.from + '|' + g.d, on = n >= 0 && n < Math.max(1, +S.days || 14), x = store(SPOT_X);
    if (x && x !== id) { try { localStorage.removeItem(SPOT_X); } catch (e) {} x = null; }
    if (!on) { if (x) try { localStorage.removeItem(SPOT_X); } catch (e) {} return null; }
    return { g: g, id: id, closed: x === id, kicker: typeof S.kicker === 'string' ? S.kicker.slice(0, 40) : 'New', img: imgsOf(S)[0] || 'm/thumbs/' + g.d + '.jpg', tags: tagsOf(S).slice(0, 3) };
  })();
  window.BackRoomNews.spotlight = spot ? { game: spot.g.n, folder: spot.g.d, kicker: spot.kicker, tags: spot.tags.slice() } : null;

  // The ads that are on and well-formed: plain text, an https link, an optional picture from the site's own folders,
  // a known drawing and hex colours (a bad colour falls back to the default). Anything else: no tile. At most two.
  var ads = (Array.isArray(ADS) ? ADS : []).map(function (A) {
    var txt = function (x, n) { return typeof x === 'string' ? x.trim().slice(0, n) : ''; };
    var hex = function (x, d) { return typeof x === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(x) ? x : d; };
    if (!A || A.on !== true || !txt(A.name, 28) || typeof A.href !== 'string' || !/^https:\/\/[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:\/[\w\-./?=&%#@]*)?$/i.test(A.href)) return null;
    var strong = txt(A.strong, 28);
    return { name: txt(A.name, 28), strong: strong && txt(A.name, 28).indexOf(strong) >= 0 ? strong : '', line: txt(A.line, 60), button: txt(A.button, 18) || 'Learn more', href: A.href, img: imgsOf(A)[0] || '', alt: txt(A.alt, 120),
      art: A.art === 'car' || A.art === 'video' || A.art === 'youtube' ? A.art : 'candy',
      bg: hex(A.bg, '#FFD23F'), ink: hex(A.ink, '#2A1608'), btn: hex(A.btn, '#C2185B'), btnInk: hex(A.btnInk, '#FFFFFF'), theme: A.theme !== false };
  }).filter(Boolean).slice(0, 2);
  window.BackRoomNews.ad = ads[0] ? { name: ads[0].name, href: ads[0].href } : null;
  window.BackRoomNews.ads = ads.map(function (a) { return { name: a.name, href: a.href }; });

  // How many entries at the top haven't been opened in this browser. Nothing saved yet: just the latest.
  function unseen() {
    var s = store(SEEN);
    if (!s) return 1;
    for (var i = 0; i < list.length; i++) if (key(list[i]) === s) return i;
    var d = String(s).split('|')[0];
    return list.filter(function (e) { return e.date > d; }).length;
  }

  // Open a game: in the page's game layer when there is one (home page, phone page), else by following the link.
  var BASE = (function () {
    var me = document.currentScript;
    return (me && me.src ? new URL(me.src, location.href).pathname : '/e63334287a3deaa3/news.js').replace(/[^/]*$/, '');
  })();
  // A link that opens game g like the chips do.
  function opens(a, g) {
    a.href = BASE + g.d + '/';
    a.addEventListener('click', function (ev) {
      var br = window.BackRoom;
      if (br && typeof br.openGame === 'function' && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { ev.preventDefault(); br.openGame(a.getAttribute('href'), g.n); }
    });
    return a;
  }
  // A game's tiny picture: its phone thumbnail as a background, over the chip's colour (so a missing one is just colour).
  function thumb(g) {
    var t = el('span', 'nws-th'); t.setAttribute('aria-hidden', 'true');
    t.style.backgroundImage = 'url("' + BASE + 'm/thumbs/' + g.d + '.jpg")';
    return t;
  }
  function pic(src, cls) {
    var im = el('img', cls); im.src = BASE + src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.width = 560; im.height = 350;
    im.addEventListener('error', function () { im.remove(); });
    return im;
  }
  function chip(g, i, link) {
    var c = el(link ? 'a' : 'span', 'nws-chip', null), th = thumb(g);
    c.style.setProperty('--h', HUES[i % HUES.length]);
    if (link) {
      opens(c, g);
      var tri = el('span', 'nws-play-ic', '▶'); tri.setAttribute('aria-hidden', 'true'); th.appendChild(tri);
      c.append(th, g.n);
      c.setAttribute('aria-label', T('Play') + ' ' + g.n);
    } else c.append(th, g.n);
    return c;
  }

  // The ad tiles' stand-in pictures (art), drawn here in each ad's own colours. candy: a plain candy bar half out of its wrapper.
  var AD_ART = '<svg viewBox="0 0 200 70" aria-hidden="true" focusable="false"><g transform="rotate(-5 100 35)">' +
    '<rect x="92" y="14" width="96" height="42" rx="7" fill="#5C311A"/>' +
    '<path d="M120 14v42M143 14v42M166 14v42M108 35h80" fill="none" stroke="#3B1D0E" stroke-width="2.5"/>' +
    '<path d="M125 20h13M148 20h13M171 20h11" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M24 10h90l-7 6.25 7 6.25-7 6.25 7 6.25-7 6.25 7 6.25-7 6.25 7 6.25H24z" fill="var(--ad-btn)"/>' +
    '<path d="M24 10l-13 3 5 5.5-5 5.5 5 5.5-5 5.5 5 5.5-5 5.5 5 5.5-5 5.5 13 3z" fill="var(--ad-btn)"/>' +
    '<path d="M24 10l-13 3 5 5.5-5 5.5 5 5.5-5 5.5 5 5.5-5 5.5 5 5.5-5 5.5 13 3z" fill="#000" fill-opacity=".2"/>' +
    '<path d="M44 10h22v50H44z" fill="#fff" fill-opacity=".88"/><path d="M72 10h6v50h-6z" fill="#fff" fill-opacity=".5"/>' +
    '<path d="M28 17h74" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/></g></svg>';
  // car: a plain side-on hatchback on a road line, in the button colour (no make, no logo).
  var CAR_ART = '<svg viewBox="0 0 200 70" aria-hidden="true" focusable="false">' +
    '<path d="M14 62h172" stroke="var(--ad-ink)" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="14 9"/>' +
    '<path d="M30 50c0-9 4-14 12-16l20-4 20-15c4-3 8-4 13-4h38c6 0 11 2 15 7l13 13 12 3c6 2 9 6 9 12v6c0 3-2 5-5 5H35c-3 0-5-2-5-5z" fill="var(--ad-btn)"/>' +
    '<path d="M88 19c3-2 6-3 9-3h20v16H75zM123 16h13c4 0 8 2 11 5l10 11h-34z" fill="var(--ad-bg)" fill-opacity=".78"/>' +
    '<path d="M121 16v34" stroke="var(--ad-bg)" stroke-opacity=".35" stroke-width="2"/>' +
    '<path d="M168 38h7M34 41h8" stroke="var(--ad-bg)" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="66" cy="55" r="11" fill="#1d1d1f"/><circle cx="66" cy="55" r="4.5" fill="#c9ccd1"/>' +
    '<circle cx="152" cy="55" r="11" fill="#1d1d1f"/><circle cx="152" cy="55" r="4.5" fill="#c9ccd1"/></svg>';
  // video: a plain screen on a stand with a round play button and a progress bar (no site's logo).
  var VIDEO_ART = '<svg viewBox="0 0 200 70" aria-hidden="true" focusable="false">' +
    '<rect x="52" y="5" width="96" height="54" rx="8" fill="var(--ad-ink)" fill-opacity=".14" stroke="var(--ad-ink)" stroke-opacity=".55" stroke-width="2.5"/>' +
    '<path d="M88 66h24M100 59v7" stroke="var(--ad-ink)" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="100" cy="28" r="15" fill="var(--ad-btn)"/><path d="M95 20.5v15l12.5-7.5z" fill="var(--ad-bi)"/>' +
    '<path d="M61 51h78" stroke="var(--ad-ink)" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M61 51h34" stroke="var(--ad-btn)" stroke-width="3" stroke-linecap="round"/><circle cx="95" cy="51" r="3.5" fill="var(--ad-btn)"/>' +
    '<path d="M28 22l10 6-10 6zM164 30l8 5-8 5z" fill="var(--ad-btn)" fill-opacity=".55"/></svg>';
  // youtube: YouTube's icon (the red rounded play button), drawn to YouTube's own shape and colours, unaltered, with
  // clear space round it. YouTube's brand guidelines let a creator's channel link use it; it only ever links to a
  // YouTube channel, and never with another site's name.
  var YT_ART = '<svg viewBox="0 0 200 70" aria-hidden="true" focusable="false"><g transform="translate(58 6) scale(3)">' +
    '<path d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9z" fill="#FF0000"/>' +
    '<path d="M11.2 14.3 18.5 10l-7.3-4.3z" fill="#FFFFFF"/></g></svg>';
  var ARTS = { candy: AD_ART, car: CAR_ART, video: VIDEO_ART, youtube: YT_ART };

  // ---- Pictures for updates that have none ----
  // Every slide in the reel gets a picture. An entry's own `img`, its new game's thumbnail or a game named in its
  // tags come first; otherwise it gets one of these little drawings, made in code in one style: a miniature, flat
  // mock of the part of the site that changed (a page, a panel, a phone…) in fine lines on a ground tinted with the
  // kind's colour. They're drawn with classes (.p paper, .o line, .oa accent line, .a accent, .a2 half accent,
  // .s soft accent, .t text, .m faint text, .sh shadow, .pf paper with no line, .w a line in the paper's colour)
  // whose colours come from the page's variables, so they suit the light and dark pages by themselves.
  // 160 × 100, the reel's 16:10 picture slot. Which one an entry gets: artOf() below.
  function R(x, y, w, h, c, rx) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' class="' + c + '"/>'; }
  function C(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="' + c + '"/>'; }
  function P(d, c) { return '<path d="' + d + '" class="' + c + '"/>'; }
  // a page or window: offset shadow, paper, a hairline under its top bar and three small dots
  function WIN(x, y, w, h) { return R(x + 4, y + 4, w, h, 'sh', 2) + R(x, y, w, h, 'p', 2) + P('M' + x + ' ' + (y + 8) + 'h' + w, 'o') + C(x + 5, y + 4, 1.3, 'm') + C(x + 9.5, y + 4, 1.3, 'm') + C(x + 14, y + 4, 1.3, 'm'); }
  function CARD(x, y, w, h) { return R(x + 4, y + 4, w, h, 'sh', 2) + R(x, y, w, h, 'p', 2); }
  // n rows of text: bars of the given widths, `gap` apart
  function BARS(x, y, ws, gap, c, h) { return ws.map(function (w, i) { return R(x, y + i * gap, w, h || 2.6, c, 1); }).join(''); }
  var NEWS_ART = {
    // the home page: a page with a headline, a button and a house in its picture, over a row of cards
    home: WIN(22, 12, 116, 76) + R(44, 15.2, 50, 2.6, 'm', 1.3) + BARS(30, 28, [46, 32], 8, 't', 5) + BARS(30, 46, [42, 34], 5, 'm') + R(30, 57, 18, 6, 'a', 3) +
      R(86, 27, 44, 34, 's', 2) + P('M96 48 108 38l12 10', 'oa') + P('M99 46v11h18V46', 'oa') + R(105.5, 51, 5, 6, 'a') +
      R(30, 68, 30, 13, 'm', 1.5) + R(65, 68, 30, 13, 'm', 1.5) + R(100, 68, 30, 13, 'm', 1.5),
    // the home page's top: air flowing past a wing
    wing: WIN(22, 12, 116, 76) + R(44, 15.2, 50, 2.6, 'm', 1.3) + BARS(30, 27, [34, 22], 6, 't', 3.4) +
      P('M30 46c26 0 40-8 60-8s30 4 40 4', 'o') + P('M30 54c24 0 36-6 56-6s34 6 44 6', 'o') + P('M30 66c28 0 46 2 62 2s28-2 38-2', 'o') + P('M30 74c30 0 52 2 66 2s26-2 34-2', 'o') +
      P('M56 60c10-8 34-10 52-5-14 4-38 7-52 5z', 'a'),
    // the Back Room: its header, the one card of live panels and a grid of game cards
    backroom: WIN(16, 10, 128, 80) + R(24, 22, 28, 4, 't', 1) + R(112, 21.5, 24, 5, 'm', 2.5) + R(24, 31, 112, 17, 'p', 1.5) + P('M61.3 31v17M98.6 31v17', 'o') +
      C(30, 36.5, 2, 'a') + R(34, 35.2, 20, 2.6, 't', 1) + R(29, 41, 25, 2.4, 'm', 1) +
      C(67.5, 37, 2.6, 'a2') + C(73, 37, 2.6, 's') + R(66, 42, 26, 2.4, 'm', 1) + C(104.5, 37, 2.6, 's') + R(110, 35.6, 18, 2.6, 't', 1) + R(104, 42, 24, 2.4, 'm', 1) +
      [24, 53, 82, 111].map(function (x, i) { return R(x, 53, 25, 15, 'p', 1.5) + R(x + 1.5, 54.5, 22, 8, i === 1 ? 'a2' : 's', 1) + R(x + 2, 64.2, 14, 2, 'm', 1) + R(x, 72, 25, 15, 'p', 1.5) + R(x + 1.5, 73.5, 22, 8, 's', 1) + R(x + 2, 83.2, 12, 2, 'm', 1); }).join(''),
    // What's new itself: the masthead, a slide (picture, dateline, headline, points), the hairline and the chips
    news: R(18, 18, 132, 72, 'sh', 2) + R(14, 14, 132, 72, 'p', 2) + R(14, 14, 132, 2.6, 't') + C(21.5, 24, 1.8, 'a') + R(25.5, 22.7, 26, 2.8, 't', 1) + R(110, 22.7, 12, 2.8, 'm', 1) + R(126, 22.7, 13, 2.8, 't', 1) +
      R(21, 31, 40, 25, 's', 1) + C(31, 38, 3, 'a') + P('M21 56l12-10 7 5 9-8 12 10v3z', 'a2') +
      R(67, 32, 14, 2.4, 'a', 1) + R(85, 32, 10, 2.4, 'm', 1) + R(99, 32, 12, 2.4, 'm', 1) + BARS(67, 37.5, [64, 42], 7, 't', 4.6) +
      R(67, 52.4, 3.5, 1.2, 'a') + R(73, 51.7, 58, 2.6, 'm', 1) + P('M21 64h118', 'o') + R(21, 63.3, 46, 1.4, 't') +
      R(21, 71, 24, 8, 'm', 1) + R(21, 71, 2, 8, 'a') + R(49, 71, 26, 8, 'm', 1) + R(49, 71, 2, 8, 'a2') + R(79, 71, 21, 8, 'm', 1) + R(79, 71, 2, 8, 's'),
    // a phone held upright, tapped, in front of one held sideways
    phone: R(30, 34, 58, 34, 'sh', 5) + R(26, 30, 58, 34, 'p', 5) + R(33, 37, 20, 3, 't', 1) + R(33, 43, 14, 2.4, 'm', 1) + R(33, 48, 18, 2.4, 'm', 1) + R(56, 37, 18, 20, 's', 1.5) +
      R(84, 14, 38, 80, 'sh', 6) + R(80, 10, 38, 80, 'p', 6) + R(93, 13.5, 12, 2.6, 'm', 1.3) + R(85, 20, 18, 3.4, 't', 1) +
      R(85, 27, 28, 15, 's', 1.5) + R(85, 45, 26, 3, 't', 1) + R(85, 50, 18, 2.4, 'm', 1) + R(85, 57, 28, 15, 's', 1.5) + R(85, 75, 20, 3, 't', 1) + R(91, 85, 16, 1.6, 'm', .8) +
      C(99, 34, 2.2, 'a') + C(99, 34, 5.5, 'oa') + C(99, 34, 9.5, 'oa f'),
    // an account: avatar with a pencil, name, colour swatches and a switch
    account: CARD(30, 12, 100, 76) + R(30.5, 12.5, 99, 17, 's', 1.5) + C(52, 31, 11, 'pf') + C(52, 31, 11, 'a2') + C(52, 28, 4.2, 'pf') + P('M44.3 38.8a7.7 6.4 0 0 1 15.4 0z', 'pf') + C(52, 31, 11, 'oa') +
      C(61, 39.5, 3.6, 'a') + P('M59.6 40.9l2.8-2.8', 'w') + R(69, 33, 40, 5, 't', 1) + R(69, 41, 26, 2.6, 'm', 1) +
      R(40, 53, 24, 2.6, 'm', 1) + C(44, 63.5, 4, 'a') + C(44, 63.5, 6.2, 'oa') + C(56, 63.5, 4, 'a2') + C(67, 63.5, 4, 's') + C(78, 63.5, 4, 't') + C(89, 63.5, 4, 'm') +
      P('M38 72.5h84', 'o') + R(40, 78, 30, 2.6, 'm', 1) + R(104, 75.4, 16, 8, 'a', 4) + C(116, 79.4, 2.8, 'pf'),
    // a shop: the balance, a row of items with prices (one picked) and a button
    shop: WIN(16, 10, 128, 80) + R(24, 22, 30, 4, 't', 1) + C(119, 24, 3, 'a') + R(124, 22.7, 12, 2.6, 't', 1) +
      [24, 53, 82, 111].map(function (x, i) { return R(x, 31, 25, 34, i === 1 ? 'p pa' : 'p', 1.5) + R(x + 3, 58, 10, 2.6, 'm', 1) + C(x + 19.5, 59.3, 1.8, 'a'); }).join('') +
      C(36.5, 43, 6.5, 's') + P('M65.5 35.5l7.5 7.5-7.5 7.5-7.5-7.5z', 'a') + P('M94.5 36l7.5 13h-15z', 'a2') + C(123.5, 43, 6, 'oa') + C(123.5, 43, 2.4, 'a2') +
      R(24, 72, 36, 9, 'a', 2) + BARS(66, 73, [40, 28], 5, 'm'),
    // a partner's banner: an accent rule along its top, a picture on one side, name, line and button on the other
    ads: CARD(14, 20, 132, 60) + R(15, 23, 64, 56, 's') + R(14, 20, 132, 3, 'a') + R(27, 44, 12, 28, 'a2', 2.5) + R(41, 37, 14, 35, 'a', 2.5) + R(57, 46, 12, 26, 'a2', 2.5) + P('M22 72h52', 'o') +
      R(88, 35, 17, 6, 't', 1) + R(107, 35, 26, 6, 'm', 1) + BARS(88, 47, [46, 34], 5, 'm') + R(88, 61, 30, 9, 'a', 2),
    // speed: a frame-time trace that is spiky and then smooth and low, under a dashed target line
    speed: WIN(20, 12, 120, 76) + R(28, 27, 28, 4, 't', 1) + R(28, 34, 18, 2.6, 'm', 1) + R(104, 26, 28, 9, 's', 2) + R(108, 29.2, 14, 2.6, 'a', 1) +
      P('M28 80h104', 'o') + P('M28 56h104', 'o d') + P('M28 50l5 16 5-22 5 26 5-18 5 14 5-10 5 20 6-6h69', 'oa'),
    // online: the Online panel, live dot, a room code and players (one highlighted)
    online: CARD(26, 10, 108, 80) + C(34, 21, 2, 'a') + R(39, 19.6, 26, 2.8, 't', 1) + [98, 105.5, 113, 120.5].map(function (x) { return R(x, 16.5, 6, 8, 'm', 1); }).join('') +
      R(30, 42, 100, 13, 's', 1.5) +
      [30, 44, 58, 72].map(function (y, i) { return C(41, y + 5, 4.6, i === 1 ? 'a2' : 's') + R(51, y + 2.4, i === 1 ? 40 : 32 - i * 3, 3, 't', 1) + R(51, y + 7.4, 20, 2.4, 'm', 1) + C(123, y + 5, 2, i < 3 ? 'a' : 'm') + (i ? P('M32 ' + (y - 1.5) + 'h96', 'o f') : ''); }).join(''),
    // a leaderboard: ranks, names and scores, the climbers marked
    board: CARD(24, 10, 112, 80) + R(32, 18, 30, 3.6, 't', 1) + R(104, 18, 24, 3.6, 'm', 1) +
      [0, 1, 2, 3, 4].map(function (i) { var y = 28 + i * 11.5; return (i === 1 ? R(28, y - 2, 104, 11, 's', 1.5) : '') + R(32, y, 7, 7, i === 0 ? 'a' : 'm', 1) + R(43, y + 2.2, 30 - i * 2, 2.8, 't', 1) + R(78, y + 1.7, 34 - i * 5, 3.8, i === 1 ? 'a' : 'a2', 1) + (i === 1 || i === 3 ? P('M120 ' + (y + 5.2) + 'l3.2-3.2 3.2 3.2', 'oa') : P('M120 ' + (y + 3.5) + 'h6.4', 'o')); }).join(''),
    // a rank: a tier badge and the tiers stepping up beside it
    rank: P('M62 87c-14-6-23-17-23-31V28l23-8 23 8v28c0 14-9 25-23 31z', 'sh') + P('M58 83c-14-6-23-17-23-31V24l23-8 23 8v28c0 14-9 25-23 31z', 's') + P('M58 83c-14-6-23-17-23-31V24l23-8 23 8v28c0 14-9 25-23 31z', 'oa') +
      P('M47 53l11-9 11 9', 'oa') + P('M47 62l11-9 11 9', 'oa') + P('M58 28l4 4-4 4-4-4z', 'a') +
      R(98, 64, 9, 16, 'm', 1) + R(111, 55, 9, 25, 's', 1) + R(124, 42, 9, 38, 'a', 1) + P('M94 80.5h44', 'o'),
    // what's hot: a row of game cards with player counts, the first one busiest, and a line going up
    hot: C(24, 20, 2, 'a') + R(29, 18.6, 30, 2.8, 't', 1) + P('M110 23l7-3 6 2 8-6 7-3', 'oa') +
      [20, 62, 104].map(function (x, i) { return CARD(x, 29, 36, 52) + R(x + 2, 31, 32, 22, i ? 's' : 'a2', 1) + R(x + 3, 57, 24 - i * 4, 3, 't', 1) + R(x + 3, 63, 16, 2.4, 'm', 1) + R(x + 3, 70, 18 - i * 3, 6, i ? 'm' : 'a', 3); }).join(''),
    // a replay: a video with a play button and a scrubber
    replay: CARD(24, 14, 112, 70) + R(28, 18, 104, 50, 's', 1.5) + P('M28 60l24-16 18 10 22-18 40 24v8H28z', 'a2') + C(80, 40, 9, 'pf') + P('M77 35v10l8.5-5z', 'a') +
      P('M30 75h100', 'o') + R(30, 74.3, 56, 1.6, 'a') + C(86, 75, 2.6, 'a'),
    // a fix: a page of code, one line mended and ticked
    fix: WIN(22, 12, 116, 76) + R(27, 47.5, 106, 8, 's', 1) +
      [28, 36, 44, 52, 60, 68, 76].map(function (y, i) { var w = [46, 60, 38, 52, 70, 44, 30][i], ind = [0, 8, 8, 16, 8, 8, 0][i]; return R(30, y + 1.2, 4, 2.4, 'm', 1) + R(40 + ind, y + 1, w, 2.8, i === 3 ? 'a' : i % 2 ? 'm' : 't', 1); }).join('') +
      C(124, 51.5, 5, 'a') + P('M121.6 51.6l1.7 1.7 3.2-3.4', 'w'),
    // coming soon: a stage with its curtains drawn and a sliver of light between them
    soon: CARD(30, 12, 100, 74) + R(30.5, 12.5, 99, 6, 't') + P('M80 19v66', 'oa') +
      P('M31 18.5h47c-3 22-2 46 1 66.5H31z', 's') + P('M129 18.5H82c3 22 2 46-1 66.5h48z', 's') + P('M44 19c-1 22 0 44 2 66M58 19c-1 22 0 44 3 66M116 19c1 22 0 44-2 66M102 19c1 22 0 44-3 66', 'o f') + P('M31 80h98', 'o'),
    // a new game: its card, a play button on its picture
    game: CARD(44, 12, 72, 76) + R(46, 14, 68, 42, 's', 1.5) + P('M46 56l18-14 12 8 14-12 24 18z', 'a2') + C(80, 33, 9, 'a') + P('M77 28.5v9l7.5-4.5z', 'pf') +
      R(50, 62, 40, 5, 't', 1) + R(50, 72, 16, 6, 'm', 3) + R(70, 72, 18, 6, 'm', 3),
    // anything else: release notes, a sheet on a sheet
    generic: R(58, 10, 62, 78, 'p', 2) + R(46, 18, 62, 78, 'sh', 2) + R(42, 14, 62, 78, 'p', 2) + R(50, 22, 16, 4.4, 'a', 2.2) + BARS(50, 31, [44, 30], 7, 't', 4.6) +
      [48, 56, 64, 72].map(function (y, i) { return R(50, y + .8, 3.5, 1.2, 'a') + R(56, y, [40, 34, 38, 26][i], 2.6, 'm', 1); }).join('')
  };
  // Which drawing an entry gets, when it has no picture of its own. The first rule that matches wins: first the
  // entry's tags (except broad ones like 'Back Room' or 'Phone', which say where rather than what), then its title,
  // then its points, then those broad tags, and last its kind. Keep the rules about what changed, not the wording of
  // one entry: they pick the picture for every future entry too.
  var ART_RULES = [
    ['soon', /coming soon|\?\?\?|top secret/],
    ['news', /what['’]?s new|\bnews\b|changelog/],
    ['home', /home ?page|main site|front page/],
    ['generic', /terms of use|privacy|site rules/],  // a page of writing: the release-notes sheet
    ['ads', /partner|banner|sponsor|\bads?\b|advert/],
    ['shop', /\bshop\b|marketplace|cosmetic|\bskins?\b|\boutfits?\b/],
    ['replay', /replay|\bclips?\b|\bvideos?\b|recording/],
    ['rank', /\belo\b|\branks?\b|\btiers?\b|achievement|\bbadges?\b/],
    ['board', /leaderboard|climb|\baisles?\b|ranking|top 10|\bscores?\b/],
    ['hot', /hot right now|trending|surging|most people|popular|playing now/],
    ['account', /account|avatar|profile|sign(?:ed|s)? ?in|google|log ?in|name tile/],
    ['speed', /(?:loads?|runs?|starts?) (?:faster|quicker)|\blag(?:gy)?\b|smoother|frame rate|\bfps\b|performance|stutter|loads? quick/],
    ['online', /online|multiplayer|(?<!back )\brooms?\b|\bpart(?:y|ies)\b|invite|co-?op|\bchat\b|friends/],
    ['phone', /\bphones?\b|touch|mobile|portrait|sideways|upright|tablet/],
    ['backroom', /back ?room|layout|\bpanels?\b|game rows|\bcards?\b/]
  ];
  var ART_BROAD = /^(?:back ?room|phones?|phone page|every game|holidays|online)$/i;
  var ART_KIND = { game: 'game', feature: 'generic', fix: 'fix', soon: 'soon' };
  // a closer drawing of the same place, when the entry's words point to it (the home page's wing)
  var ART_MORE = { home: ['wing', /\bwing\b|air ?flow/] };
  function artIn(s) {
    s = String(s || '').toLowerCase();
    for (var i = 0; i < ART_RULES.length; i++) if (ART_RULES[i][1].test(s)) return ART_RULES[i][0];
    return '';
  }
  function artOf(e) {
    var tg = tagsOf(e), a = '', j;
    for (j = 0; j < tg.length && !a; j++) if (!ART_BROAD.test(tg[j])) a = artIn(tg[j]);
    a = a || artIn(e.title) || artIn(e.items.join(' \n '));
    for (j = 0; j < tg.length && !a; j++) a = artIn(tg[j]);
    a = a || ART_KIND[kindOf(e)];
    var m = ART_MORE[a];
    return m && m[1].test((e.title + ' ' + e.items.join(' ')).toLowerCase()) ? m[0] : a;
  }
  function artSvg(name) {
    return '<svg class="nws-art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + (NEWS_ART[name] || NEWS_ART.generic) + '</svg>';
  }
  // (worked out when it's asked for: going through every entry's words took a slow phone a twentieth of a second)
  window.BackRoomNews.entries.forEach(function (x, i) { Object.defineProperty(x, 'art', { enumerable: true, get: function () { return artOf(list[i]); } }); });

  function start() {
    if (document.getElementById('news')) return;
    var head = document.querySelector('header');
    if (!head || !head.parentNode) return;

    // Colours and type come from the page's variables (the light Back Room page, the dark phone page);
    // the covers bring their own, as magazine covers do. The newspaper's spot colours: --nws-red and --nws-sun.
    var DISP = 'var(--display,var(--f-d,"Arial Narrow",Impact,sans-serif))', MONO = 'var(--mono,var(--f-m,ui-monospace,monospace))', BODY = 'var(--body,var(--f-b,system-ui,sans-serif))';
    // film grain for the covers: a small noise tile drawn by the browser (no file to load)
    var GRAIN = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27180%27 height=%27180%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.85%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")';
    var BURST = 'polygon(50% 0,58% 13%,72% 5%,74% 20%,90% 17%,85% 32%,99% 38%,88% 50%,99% 62%,85% 68%,90% 83%,74% 80%,72% 95%,58% 87%,50% 100%,42% 87%,28% 95%,26% 80%,10% 83%,15% 68%,1% 62%,12% 50%,1% 38%,15% 32%,10% 17%,26% 20%,28% 5%,42% 13%)';
    var css = document.createElement('style');
    css.textContent = [
      // ---- The block: a newspaper's front page ----
      // A nameplate over a double rule (What's new, the issue number and today's date, arrows, All updates), the rack of
      // covers that scrolls sideways, and a hairline under it that shows how far along the rack you are.
      '.nws,.nws-dlg{--nws-red:#E8242B;--nws-sun:#FFD23F;--nws-g:var(--accent,#1d6a4b)}',
      '.nws{container:nws/inline-size;position:relative;margin:20px 0 0;border:1px solid var(--line,#d3dad2);border-radius:4px;overflow:hidden;',
        'background:var(--panel,#fff);color:var(--ink,#16201b);font-family:' + BODY + ';font-size:14px;line-height:1.45}',
      '#home > .nws{margin:0 0 18px}',
      '.nws *,.nws-dlg *{box-sizing:border-box}.nws [hidden],.nws-dlg [hidden]{display:none!important}',
      '.nws-np{position:relative;display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 18px;padding:15px 18px 11px;border-bottom:3px solid var(--ink,#16201b)}',
      '.nws-np::after{content:"";position:absolute;left:0;right:0;bottom:-7px;height:1px;background:var(--ink,#16201b)}',
      '.nws-np-t{margin:0;display:flex;align-items:center;gap:10px;font:800 42px/.8 ' + DISP + ';letter-spacing:.005em;text-transform:uppercase;white-space:nowrap}',
      '.nws-dot{flex:none;width:10px;height:10px;border-radius:50%;background:var(--down,#b42318);box-shadow:0 0 0 3px color-mix(in srgb,var(--down,#b42318) 22%,transparent)}',
      '.nws-np-d{margin:0 0 1px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;font:600 11px/1.3 ' + MONO + ';letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2,#4a5751)}',
      '.nws-np-d > * + *::before{content:"";display:inline-block;width:4px;height:4px;margin-right:10px;border-radius:50%;background:currentColor;opacity:.55;vertical-align:2px}',
      '.nws-np-n{color:var(--down,#b42318)}',
      '.nws-np-r{margin-left:auto;display:flex;align-items:center;gap:8px}',
      '.nws-arr{flex:none;display:grid;place-items:center;width:38px;height:38px;padding:0;border:1.5px solid var(--ink,#16201b);border-radius:50%;background:none;color:var(--ink,#16201b);cursor:pointer;',
        'transition:background .15s ease,color .15s ease,opacity .15s ease;-webkit-tap-highlight-color:transparent}',
      '.nws-arr svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
      '@media (hover:hover) and (pointer:fine){.nws-arr:hover:not(:disabled){background:var(--ink,#16201b);color:var(--panel,#fff)}}.nws-arr:disabled{opacity:.28;cursor:default}',
      '.nws-all{flex:none;min-height:38px;margin-left:6px;padding:0;border:0;background:none;color:var(--ink,#16201b);font:600 12px/1 ' + MONO + ';letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;cursor:pointer}',
      '.nws-all span{padding:2px 0;border-bottom:1.5px solid currentColor}@media (hover:hover) and (pointer:fine){.nws-all:hover span{border-bottom-width:3px}}',
      '.nws-arr:focus-visible,.nws-all:focus-visible{outline:2px solid var(--nws-g);outline-offset:3px}',
      // ---- The rack ----
      // Covers 3:4, --cw wide (from the block's width: about 290 px on a computer, three quarters of a phone), the lead
      // story twice as wide where there's room; it scrolls sideways and snaps to a cover, and its edges fade.
      '.nws-rack{--cw:clamp(220px,74cqi,288px);--gap:14px;position:relative;display:flex;gap:var(--gap);overflow-x:auto;overflow-y:hidden;padding:24px 18px 22px;scroll-padding-inline:18px;',
        'scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;outline:0;-webkit-user-select:none;user-select:none;',
        '-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 calc(100% - 16px),transparent)}',
      '.nws-rack::-webkit-scrollbar{display:none}',
      '.nws-rack.drag{scroll-snap-type:none;cursor:grabbing}.nws-rack.drag > *{pointer-events:none}',
      '@media (max-height:500px){.nws-rack{--cw:min(clamp(150px,74cqi,288px),46vh);padding-top:18px;padding-bottom:16px}}',
      '.nws-run{position:relative;height:2px;margin:0 18px 16px;background:var(--line,#d3dad2)}',
      '.nws-run i{position:absolute;left:0;top:0;height:100%;width:30%;background:var(--ink,#16201b)}',
      // ---- A cover ----
      // The game's own picture (its preview.jpg, the one on its card), zoomed in past the game's HUD and pushed like a
      // print: more colour and contrast, the cover's colour washed into the top, a light leak in its corner, a dark fade
      // at the foot with halftone dots in it, and film grain. On it: the masthead and issue line, a sticker for a new
      // game, the kicker (All new, Update, Coming soon), the headline sized to fill the width, and one line under it.
      '.nws-cv{--c1:#0E1F5B;--c2:#FF5A1F;container-type:inline-size;position:relative;flex:none;display:block;width:var(--cw);aspect-ratio:3/4;margin:0;padding:0;border:0;border-radius:3px;overflow:hidden;isolation:isolate;',
        'scroll-snap-align:start;background:var(--c1);color:#fff;text-align:left;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;',
        'box-shadow:0 1px 0 rgba(0,0,0,.08),0 22px 30px -22px rgba(0,0,0,.75);transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s ease}',
      '@container nws (min-width:720px){.nws-cv.lead{width:calc(var(--cw) * 2 + var(--gap));aspect-ratio:auto;height:calc(var(--cw) * 4 / 3)}}',
      '.nws-cv > span{display:block}',
      '@media (hover:hover) and (pointer:fine){.nws-cv:hover{transform:translateY(-5px);box-shadow:0 1px 0 rgba(0,0,0,.08),0 30px 36px -24px rgba(0,0,0,.8)}}.nws-cv:active{transform:scale(.985)}',
      '.nws-cv:focus-visible,.nws-br-go:focus-visible{outline:3px solid var(--ink,#16201b);outline-offset:3px}',
      '.nws-ph{position:absolute;inset:0;z-index:0;display:flex!important;gap:3px;background:var(--c2);filter:saturate(1.35) contrast(1.14) brightness(1.03)}',
      '.nws-ph img{display:block;flex:1 1 0;min-width:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%;transform:scale(1.16);transform-origin:50% 72%;',
        '-webkit-user-drag:none;transition:transform .9s cubic-bezier(.2,.7,.2,1)}',
      '@media (hover:hover) and (pointer:fine){.nws-cv:hover .nws-ph img{transform:scale(1.24)}}',
      '@container nws (min-width:720px){.nws-cv.lead .nws-ph img{transform:scale(1.14)}@media (hover:hover) and (pointer:fine){.nws-cv.lead:hover .nws-ph img{transform:scale(1.2)}}}',
      // the lead story's picture drifts slowly closer and back while the rack is on screen
      '@keyframes nws-kb{to{transform:scale(1.07) translate(-1.2%,-1%)}}',
      '.nws-cv.lead .nws-ph{animation:nws-kb 18s ease-in-out infinite alternate}',
      '.nws.away .nws-cv .nws-ph,.nws.away .nws-burst{animation-play-state:paused}',
      '.nws-ph.art{display:grid!important;place-items:center;background:color-mix(in srgb,var(--c2) 22%,var(--c1));filter:none}',
      '.nws-ph.art svg{width:86%;height:auto;max-height:70%}',
      '.nws-wash,.nws-leak,.nws-shade,.nws-dots,.nws-grain{position:absolute;inset:0;pointer-events:none}',
      '.nws-wash{z-index:1;background:linear-gradient(180deg,var(--c1) 0%,color-mix(in srgb,var(--c1) 70%,transparent) 13%,color-mix(in srgb,var(--c1) 25%,transparent) 24%,transparent 38%);mix-blend-mode:multiply}',
      '.nws-leak{z-index:1;background:radial-gradient(75% 55% at 100% 0%,color-mix(in srgb,var(--c2) 75%,transparent),transparent 72%);mix-blend-mode:screen;opacity:.7}',
      '.nws-shade{z-index:1;background:linear-gradient(180deg,transparent 38%,color-mix(in srgb,var(--c1) 72%,#000) 76%,color-mix(in srgb,var(--c1) 58%,#000) 100%)}',
      '.nws-dots{z-index:1;opacity:.34;background:radial-gradient(circle,color-mix(in srgb,var(--c2) 80%,#fff) 0 .9px,transparent 1.35px) 0 0/5px 5px;',
        '-webkit-mask-image:linear-gradient(180deg,transparent 48%,#000 78%,transparent 100%);mask-image:linear-gradient(180deg,transparent 48%,#000 78%,transparent 100%)}',
      '.nws-grain{z-index:2;opacity:.2;mix-blend-mode:overlay;background:' + GRAIN + ' 0 0/180px 180px}',
      '.nws-band{position:absolute;z-index:3;left:0;right:0;top:0;display:flex!important;flex-direction:column;align-items:flex-start;gap:.5em;padding:4.6cqi 4.8cqi 0;text-shadow:0 1px 8px rgba(0,0,0,.4)}',
      '.nws-mast{font:800 clamp(15px,8cqi,30px)/.9 ' + DISP + ';letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}',
      '.nws-iss{max-width:100%;font:600 clamp(7.5px,3.2cqi,10.5px)/1.35 ' + MONO + ';letter-spacing:.14em;text-transform:uppercase}',
      '@container nws (min-width:720px){.nws-cv.lead .nws-band{flex-direction:row;align-items:baseline;justify-content:space-between;gap:12px}.nws-cv.lead .nws-iss{white-space:nowrap}}',
      '.nws-iss b{font-weight:600;color:var(--nws-sun)}',
      '@keyframes nws-wob{0%,84%,100%{transform:rotate(12deg)}88%{transform:rotate(3deg) scale(1.09)}93%{transform:rotate(17deg) scale(1.03)}}',
      '.nws-burst{position:absolute;z-index:4;right:4.4cqi;top:21cqi;width:clamp(56px,29cqi,100px);aspect-ratio:1;display:grid!important;place-items:center;padding:0 9%;isolation:isolate;',
        'color:#14110a;font:800 clamp(12px,6.2cqi,21px)/.88 ' + DISP + ';text-transform:uppercase;text-align:center;transform:rotate(12deg);animation:nws-wob 6s ease-in-out infinite}',
      '.nws-burst::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--nws-sun);clip-path:' + BURST + '}',
      '@container nws (min-width:720px){.nws-cv.lead .nws-burst{width:clamp(56px,17cqi,108px);top:11cqi;right:3.4cqi;font-size:clamp(12px,3.6cqi,23px)}}',
      '.nws-tx{position:absolute;z-index:3;left:0;right:0;bottom:0;padding:0 5.2cqi 5.2cqi}',
      '.nws-kick{display:inline-block!important;max-width:100%;padding:.48em .75em .4em;background:var(--nws-red);color:#fff;font:600 clamp(8.5px,3.7cqi,11px)/1 ' + MONO + ';letter-spacing:.16em;',
        'text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:3px 3px 0 rgba(0,0,0,.35)}',
      '.nws-cv.k-feature .nws-kick,.nws-st.k-feature .nws-st-k{background:var(--nws-sun);color:#14110a}.nws-cv.k-soon .nws-kick,.nws-st.k-soon .nws-st-k{background:#8E6BFF}',
      '.nws-st.k-fix .nws-st-k{background:var(--ink,#16201b);color:var(--panel,#fff)}',
      '.nws-hl{display:block;margin-top:.15em;font:800 60px/.94 ' + DISP + ';letter-spacing:.003em;text-transform:uppercase;overflow-wrap:normal;word-break:normal;hyphens:manual;',
        'text-shadow:0 2px 0 rgba(0,0,0,.22),0 6px 24px rgba(0,0,0,.35)}',
      '.nws-deck{margin-top:.65em;max-width:34ch;font:600 clamp(11px,4.7cqi,16px)/1.3 ' + BODY + ';text-shadow:0 1px 8px rgba(0,0,0,.6);display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
      '@container nws (min-width:720px){.nws-cv.lead .nws-deck{font-size:clamp(12px,2.7cqi,17px);-webkit-line-clamp:3;max-width:40ch}}',
      '.nws-read{display:none!important}',
      '.nws-cv.lead .nws-read{display:inline-flex!important;align-items:center;gap:7px;margin-top:12px;padding:7px 11px;border:1.5px solid rgba(255,255,255,.85);border-radius:999px;',
        'font:600 clamp(9px,3.4cqi,11px)/1 ' + MONO + ';letter-spacing:.14em;text-transform:uppercase;transition:background .2s ease,color .2s ease}',
      '@media (hover:hover) and (pointer:fine){.nws-cv.lead:hover .nws-read{background:#fff;color:#14110a}}',
      '.nws-cv.k-soon .nws-ph{filter:none}',
      // ---- The last slide: In brief ----
      // Always there, always last: the latest small fixes and site-wide changes as a newspaper column on newsprint,
      // each line opening its story, and Every update for the whole list.
      '.nws-br{container-type:inline-size;position:relative;flex:none;display:flex;flex-direction:column;width:var(--cw);aspect-ratio:3/4;padding:14px 15px 15px;border-radius:3px;overflow:hidden;scroll-snap-align:start;',
        'color:#1A1712;background:#F3EEE2 linear-gradient(rgba(60,40,10,.035) 1px,transparent 1px) 0 0/100% 4px;box-shadow:0 1px 0 rgba(0,0,0,.08),0 22px 30px -22px rgba(0,0,0,.55)}',
      '@container nws (min-width:720px){.nws-br:first-child{width:calc(var(--cw) * 2 + var(--gap));aspect-ratio:auto;height:calc(var(--cw) * 4 / 3)}}',
      '.nws-br-m{display:flex;justify-content:space-between;gap:8px;padding-bottom:6px;border-bottom:1px solid currentColor;font:600 clamp(7.5px,3.3cqi,10px)/1 ' + MONO + ';letter-spacing:.14em;text-transform:uppercase;color:#5B5244}',
      '.nws-br-t{margin:.2em 0 0;font:800 clamp(30px,16cqi,48px)/.86 ' + DISP + ';text-transform:uppercase;letter-spacing:.005em;color:#1A1712}',
      '.nws-br-s{margin:6px 0 2px;padding-bottom:7px;border-bottom:3px double #1A1712;font:600 clamp(11px,4.4cqi,13px)/1.3 ' + BODY + ';color:#5B5244}',
      '.nws .nws-br ol{flex:1 1 auto;min-height:0;margin:0;padding:0;list-style:none;overflow:hidden}',
      '.nws .nws-br li{margin:0;padding:0;border-bottom:1px solid rgba(26,23,18,.16)}',
      '.nws-br li button{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:baseline;width:100%;padding:.5em 0;border:0;background:none;color:inherit;',
        'font:600 clamp(11.5px,4.6cqi,13.5px)/1.25 ' + BODY + ';text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '@media (hover:hover) and (pointer:fine){.nws-br li button:hover .nws-br-h{text-decoration:underline;text-underline-offset:2px}}',
      '.nws-br li button:focus-visible{outline:2px solid #1A1712;outline-offset:2px}',
      '.nws-br-h{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}',
      '.nws-br-dd{font:600 clamp(7.5px,3.2cqi,9.5px)/1 ' + MONO + ';letter-spacing:.1em;text-transform:uppercase;color:#7A6F5E;white-space:nowrap}',
      '.nws-br-dd.nw{color:var(--nws-red)}',
      '.nws-br-go{flex:none;margin-top:9px;align-self:flex-start;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:8px 12px;border:0;border-radius:2px;background:#1A1712;color:#F3EEE2;',
        'font:600 clamp(9px,3.7cqi,11px)/1 ' + MONO + ';letter-spacing:.12em;text-transform:uppercase;cursor:pointer}',
      '@media (hover:hover) and (pointer:fine){.nws-br-go:hover{background:var(--nws-red)}}',
      '.nws-br-none{margin:10px 0 0;font:600 13px/1.4 ' + BODY + ';color:#5B5244}',
      // ---- The story: a cover opened ----
      // A dialog over the page: the cover's picture down one side (on top on a phone) and the article beside it: the
      // kicker, the headline, the dateline, the points, the rest of that game's news, and a big Play button.
      '.nws-dlg{width:min(980px,calc(100vw - 32px));max-width:none;height:min(640px,calc(100dvh - 48px));max-height:none;margin:auto;padding:0;border:0;border-radius:6px;overflow:hidden;',
        'background:var(--panel,#fff);color:var(--ink,#16201b);font-family:' + BODY + ';font-size:15px;line-height:1.5;box-shadow:0 34px 80px -24px rgba(0,0,0,.65)}',
      '.nws-dlg::backdrop{background:rgba(8,10,14,.66);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}',
      '.nws-dlg:not([open]){display:none}',
      '.nws-dlg.fb{position:fixed;inset:0;z-index:2600;box-shadow:0 0 0 100vmax rgba(8,10,14,.66),0 34px 80px -24px rgba(0,0,0,.65)}',
      'html.nws-lock,html.nws-lock body{overflow:hidden}',
      '.nws-x{position:absolute;z-index:6;top:12px;right:12px;display:grid;place-items:center;width:42px;height:42px;padding:0;border:0;border-radius:50%;background:rgba(10,12,16,.62);color:#fff;cursor:pointer;',
        '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
      '.nws-x svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}',
      '@media (hover:hover) and (pointer:fine){.nws-x:hover{background:rgba(10,12,16,.85)}}.nws-x:focus-visible{outline:3px solid var(--nws-sun);outline-offset:2px}',
      '.nws-st{--c1:#0E1F5B;--c2:#FF5A1F;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);height:100%}',
      '.nws-st-fig{container-type:inline-size;position:relative;overflow:hidden;isolation:isolate;background:var(--c1);color:#fff}',
      '.nws-st-fig > span{display:block}',
      '.nws-st-fig .nws-ph img{transform:scale(1.1)}',
      // no words on the story's picture, so it needs only a little of the cover's dark foot
      '.nws-st-fig .nws-shade{background:linear-gradient(180deg,transparent 62%,color-mix(in srgb,var(--c1) 55%,transparent) 100%)}.nws-st-fig .nws-dots{opacity:.22}',
      '.nws-st-fig .nws-ph.art svg{width:76%}',
      '.nws-st-body{display:flex;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:30px 32px 0}',
      '.nws-st-k{align-self:flex-start;padding:.5em .8em .42em;background:var(--nws-red);color:#fff;font:600 11px/1 ' + MONO + ';letter-spacing:.16em;text-transform:uppercase;box-shadow:3px 3px 0 color-mix(in srgb,var(--ink,#16201b) 25%,transparent)}',
      '.nws-st-hl{margin:12px 0 0;font:800 clamp(34px,5.2vw,54px)/.9 ' + DISP + ';letter-spacing:.005em;text-transform:uppercase;overflow-wrap:anywhere}',
      '.nws-st-dk{margin:8px 0 0;font:600 17px/1.35 ' + BODY + ';color:var(--ink-2,#4a5751);overflow-wrap:anywhere}',
      '.nws-st-dl{margin:12px 0 0;padding:8px 0;display:flex;flex-wrap:wrap;gap:4px 10px;border-top:1px solid var(--ink,#16201b);border-bottom:1px solid var(--line,#d3dad2);',
        'font:600 11px/1.3 ' + MONO + ';letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2,#4a5751)}',
      '.nws-st-dl > * + *::before{content:"";display:inline-block;width:4px;height:4px;margin-right:10px;border-radius:50%;background:currentColor;opacity:.55;vertical-align:2px}',
      '.nws-st-tx{margin-top:14px}',
      '.nws-st-tx p{margin:0 0 .75em;font-size:16px;line-height:1.55;overflow-wrap:anywhere}',
      // the first paragraph opens with a drop cap, like a news story
      '.nws-st-tx p:first-child::first-letter{float:left;margin:.06em .1em 0 0;font:800 3.35em/.8 ' + DISP + ';color:var(--nws-red);text-transform:uppercase}',
      '.nws-st .nws-kws{margin:4px 0 0}',
      '.nws-st-more{margin-top:18px;padding-top:12px;border-top:3px double var(--ink,#16201b)}',
      '.nws-st-mh{margin:0 0 8px;font:600 11px/1.3 ' + MONO + ';letter-spacing:.14em;text-transform:uppercase;color:var(--ink-2,#4a5751)}',
      '.nws-st-mi{padding:10px 0;border-bottom:1px solid var(--line,#d3dad2)}.nws-st-mi:last-of-type{border-bottom:0}',
      '.nws-st-ev{margin:4px 0 0;padding:8px 0;border:0;background:none;color:var(--ink,#16201b);font:600 11.5px/1 ' + MONO + ';letter-spacing:.1em;text-transform:uppercase;cursor:pointer}',
      '.nws-st-ev span{padding-bottom:2px;border-bottom:1.5px solid currentColor}@media (hover:hover) and (pointer:fine){.nws-st-ev:hover span{border-bottom-width:3px}}.nws-st-ev:focus-visible{outline:2px solid var(--nws-g);outline-offset:3px}',
      '.nws-st-mt{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;font:800 21px/1 ' + DISP + ';text-transform:uppercase;letter-spacing:.01em}',
      '.nws-st-mt span{font:600 10.5px/1 ' + MONO + ';letter-spacing:.1em;color:var(--ink-2,#4a5751)}',
      '.nws-dlg .nws-st-mi ul{margin:6px 0 0;padding:0 0 0 18px;color:var(--ink-2,#4a5751);font-size:14.5px}',
      '.nws-dlg .nws-st-mi li{margin:3px 0}',
      '.nws-st-act{position:sticky;bottom:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:auto;padding:30px 0 22px;',
        'background:linear-gradient(color-mix(in srgb,var(--panel,#fff) 0%,transparent),var(--panel,#fff) 26px)}',
      '.nws-play span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nws-play{display:inline-flex;align-items:center;gap:10px;min-height:50px;padding:10px 24px 9px 20px;border-radius:4px;background:var(--nws-red);color:#fff;text-decoration:none;',
        'font:800 22px/1 ' + DISP + ';letter-spacing:.05em;text-transform:uppercase;box-shadow:0 12px 22px -14px var(--nws-red);transition:filter .15s ease,transform .15s ease}',
      '.nws-play svg{width:15px;height:15px;fill:currentColor}',
      '@media (hover:hover) and (pointer:fine){.nws-play:hover{filter:brightness(1.1);transform:translateY(-1px)}}.nws-play:active{transform:scale(.97)}',
      '.nws-play:focus-visible{outline:3px solid var(--ink,#16201b);outline-offset:3px}',
      '.nws-next,.nws-lnk{display:inline-flex;align-items:center;gap:8px;min-height:50px;padding:8px 18px;border:1.5px solid var(--ink,#16201b);border-radius:4px;background:none;color:var(--ink,#16201b);',
        'font:600 12px/1 ' + MONO + ';letter-spacing:.1em;text-transform:uppercase;text-decoration:none;cursor:pointer}',
      '@media (hover:hover) and (pointer:fine){.nws-next:hover,.nws-lnk:hover{background:var(--ink,#16201b);color:var(--panel,#fff)}}',
      '.nws-next:focus-visible,.nws-lnk:focus-visible{outline:2px solid var(--nws-g);outline-offset:3px}',
      // ---- All updates (the archive) ----
      '.nws-ar{display:flex;flex-direction:column;height:100%}',
      '.nws-ar-hd{position:relative;flex:none;display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 16px;padding:22px 70px 12px 26px;border-bottom:3px solid var(--ink,#16201b)}',
      '.nws-ar-hd::after{content:"";position:absolute;left:0;right:0;bottom:-7px;height:1px;background:var(--ink,#16201b)}',
      '.nws-ar-t{margin:0;font:800 40px/.82 ' + DISP + ';text-transform:uppercase}',
      '.nws-ar-s{margin:0 0 2px;font:600 11px/1.3 ' + MONO + ';letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2,#4a5751)}',
      '.nws-ar .nws-x{background:none;color:var(--ink,#16201b);top:14px}@media (hover:hover) and (pointer:fine){.nws-ar .nws-x:hover{background:color-mix(in srgb,var(--ink,#16201b) 10%,transparent)}}',
      '.nws-ar-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 26px 22px}',
      '.nws-day{padding:12px 0 2px}',
      '.nws-dlg h3.nws-dh{margin:0 0 9px;font-family:' + MONO + ';font-size:12px;font-weight:600;line-height:1.3;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2,#4a5751)}',
      '.nws-dh b{color:var(--nws-red);font-weight:600}',
      '.nws-e{--kc:var(--nws-g);margin:0 0 10px;padding:12px 14px 12px 15px;border-radius:3px;background:var(--panel-2,#f6f8f4);border:1px solid var(--line,#d3dad2);border-left:4px solid var(--kc)}',
      '.nws-e.k-feature{--kc:#3E5BA9}.nws-e.k-fix{--kc:#C0562F}.nws-e.k-soon{--kc:#8E6BFF}',
      '.nws-eh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 6px}',
      '.nws-tag{display:inline-flex;align-items:center;gap:6px;font-family:' + MONO + ';font-size:11.5px;font-weight:600;letter-spacing:.04em;white-space:nowrap;border-radius:999px;padding:2px 9px 2px 8px;',
        'color:color-mix(in srgb,var(--kc) 55%,var(--ink,#16201b));background:color-mix(in srgb,var(--kc) 14%,transparent);border:1px solid color-mix(in srgb,var(--kc) 35%,transparent)}',
      '.nws-tag::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--kc)}',
      '.nws-et{flex-basis:100%;order:5;min-width:0;font:800 22px/1.05 ' + DISP + ';letter-spacing:.02em;text-transform:uppercase;overflow-wrap:anywhere}',
      '.nws-new{font-family:' + MONO + ';font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:var(--down,#b42318);border-radius:999px;padding:2px 8px}',
      '.nws-eg{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}',
      '.nws-em{display:flex;gap:8px;margin:4px 0 8px;overflow:hidden}',
      '.nws-em img{display:block;flex:0 1 150px;min-width:0;width:150px;height:auto;aspect-ratio:16/10;object-fit:cover;border-radius:3px;background:color-mix(in srgb,var(--kc) 14%,var(--panel,#fff))}',
      '.nws-dlg .nws-e ul:not(.nws-kws){margin:0;padding:0 0 0 20px;color:var(--ink-2,#4a5751)}',
      '.nws-dlg .nws-e li{margin:4px 0;overflow-wrap:anywhere}.nws-dlg .nws-e li::marker{color:var(--kc)}',
      '.nws-acts{display:flex;flex-wrap:wrap;gap:10px;padding-top:6px}',
      '.nws-acts button{font:inherit;font-weight:600;font-size:14px;min-height:42px;padding:6px 18px;border-radius:999px;border:1px solid var(--line,#d3dad2);background:var(--panel-2,#f6f8f4);color:var(--ink,#16201b);cursor:pointer}',
      '@media (hover:hover) and (pointer:fine){.nws-acts button:hover{border-color:var(--ink-2,#4a5751)}}',
      // keywords and game chips (the story and the archive)
      '.nws-dlg .nws-kws{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px;padding:0;list-style:none}',
      '.nws-dlg .nws-kws li{margin:0;display:inline-flex;align-items:center;font-size:12px;font-weight:600;line-height:1.15;white-space:nowrap;padding:3px 9px;border-radius:3px;',
        'color:color-mix(in srgb,var(--kh,var(--nws-g)) 60%,var(--ink,#16201b));background:color-mix(in srgb,var(--kh,var(--nws-g)) 11%,transparent);border:1px solid color-mix(in srgb,var(--kh,var(--nws-g)) 32%,transparent)}',
      '.nws-e .nws-kws{--kh:var(--kc)}',
      '.nws-chip{--h:#1D6A4B;display:inline-flex;align-items:center;gap:7px;min-height:30px;padding:3px 10px 3px 4px;border-radius:3px;font-weight:600;font-size:13.5px;line-height:1.1;text-decoration:none;white-space:nowrap;',
        'color:var(--ink,#16201b);background:var(--panel-2,#f6f8f4);border:1px solid var(--line,#d3dad2);border-left:3px solid var(--h);transition:border-color .15s ease}',
      '@media (hover:hover) and (pointer:fine){a.nws-chip:hover{border-color:var(--ink-2,#4a5751);border-left-color:var(--h)}}a.nws-chip:focus-visible{outline:2px solid var(--h);outline-offset:2px}',
      '.nws-th{flex:none;display:inline-grid;place-items:center;width:30px;height:19px;border-radius:2px;background:var(--h) center/cover no-repeat;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}',
      '.nws-play-ic{font-size:7px;line-height:1;width:14px;height:14px;border-radius:50%;display:inline-grid;place-items:center;padding-left:1px;background:color-mix(in srgb,var(--h) 70%,rgba(0,0,0,.5));color:#fff;box-shadow:0 0 0 1.5px rgba(255,255,255,.75)}',
      // the drawings (NEWS_ART), for an update with no picture: flat shapes and hairlines in the page's own colours
      '.nws-art{--kc:var(--c2,var(--nws-g));--al:color-mix(in srgb,var(--ink,#16201b) 34%,var(--panel,#fff));--ac:color-mix(in srgb,var(--kc) 78%,var(--ink,#16201b));overflow:hidden}',
      '.nws-art .p,.nws-art .pf{fill:var(--panel,#fff)}.nws-art .p{stroke:var(--al)}.nws-art .pa{stroke:var(--ac)}',
      '.nws-art .o,.nws-art .oa,.nws-art .w{fill:none;stroke:var(--al);stroke-linecap:round;stroke-linejoin:round}.nws-art .oa{stroke:var(--ac);stroke-width:1.5}.nws-art .w{stroke:var(--panel,#fff);stroke-width:1.4}',
      '.nws-art .p,.nws-art .o,.nws-art .oa,.nws-art .w{vector-effect:non-scaling-stroke}.nws-art .p,.nws-art .o{stroke-width:1}',
      '.nws-art .a{fill:var(--ac)}.nws-art .a2{fill:color-mix(in srgb,var(--kc) 48%,var(--panel,#fff))}.nws-art .s{fill:color-mix(in srgb,var(--kc) 20%,var(--panel,#fff))}',
      '.nws-art .t{fill:color-mix(in srgb,var(--ink,#16201b) 66%,var(--panel,#fff))}.nws-art .m{fill:color-mix(in srgb,var(--ink,#16201b) 16%,var(--panel,#fff))}',
      '.nws-art .sh{fill:color-mix(in srgb,var(--kc) 17%,transparent)}.nws-art .f{opacity:.45}.nws-art .d{stroke-dasharray:3 3}',
      // a phone: the nameplate on two lines, smaller; the story fills the screen, its picture on top
      '@container nws (max-width:560px){.nws-np{padding:13px 14px 10px;gap:7px 10px;align-items:center}.nws-np-t{font-size:clamp(28px,9.4cqi,36px)}.nws-np-d{order:5;flex-basis:100%;font-size:10px;letter-spacing:.1em}',
        '.nws-arr{display:none}.nws-all{margin-left:0;font-size:11px}.nws-rack{padding:20px 14px 18px;scroll-padding-inline:14px}.nws-run{margin:0 14px 14px}}',
      '@media (max-width:640px){.nws-dlg{width:100vw;height:100dvh;max-height:none;border-radius:0}',
        '.nws-st{display:flex;flex-direction:column;height:auto;min-height:100%}.nws-dlg:has(.nws-st){overflow-y:auto;overscroll-behavior:contain}',
        '.nws-st-fig{flex:none;height:min(40vh,300px)}.nws-st-fig .nws-ph img{transform:scale(1.22)}.nws-st-body{overflow:visible;padding:20px 18px 0;flex:1 0 auto}',
        // the buttons in one row: Play across (a second game's, or the entry's own link, under it) and Next story as an arrow
        '.nws-st-act{display:grid;grid-template-columns:minmax(0,1fr);padding:26px 0 calc(14px + env(safe-area-inset-bottom,0px))}.nws-st-act:has(.nws-next){grid-template-columns:minmax(0,1fr) 50px}',
        '.nws-st-act .nws-play,.nws-st-act .nws-lnk{grid-column:1;justify-content:center;min-width:0}.nws-play{font-size:20px;padding-inline:14px}',
        '.nws-next{grid-column:2;grid-row:1;width:50px;padding:0;justify-content:center;font-size:20px}',
        '.nws-next span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
        '.nws-ar-hd{padding:18px 62px 12px 18px}.nws-ar-t{font-size:34px}.nws-ar-body{padding:10px 16px 18px}}',
      '@media (max-height:500px) and (min-width:641px){.nws-dlg{height:calc(100dvh - 16px);width:min(980px,calc(100vw - 16px))}',
        '.nws-st-body{padding:16px 22px 0}.nws-st-hl{margin-top:8px;font-size:clamp(26px,4vw,40px)}.nws-st-dl{margin-top:8px;padding:5px 0}.nws-st-tx{margin-top:10px}',
        '.nws-st-act{padding:22px 0 12px}.nws-play{min-height:44px;padding:8px 16px 7px 14px;font-size:18px}.nws-lnk{min-height:44px}',
        '.nws-next{width:44px;min-height:44px;padding:0;justify-content:center;font-size:18px}',
        '.nws-next span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.nws-x{top:10px;right:10px;width:36px;height:36px}}',
      '@media (prefers-reduced-motion:reduce){.nws-cv,.nws-ph,.nws-ph img,.nws-burst,.nws-read,.nws-play{animation:none!important;transition:none!important}@media (hover:hover) and (pointer:fine){.nws-cv:hover{transform:none}}}',
      // ---- The partner banner (ADS) under the block ----
      '.nws-row{margin:20px 0 0}#home > .nws-row{margin:0 0 18px}',
      '.nws-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.nws-cols > .nws{margin:0}',
      '.nws-ads{container:nwsads/inline-size;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}',
      '@container nwsads (min-width:1000px){.nws-ads.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}',
      '.nws-ad{container:nwsad/inline-size;position:relative;display:block;min-width:0;border-radius:6px;overflow:hidden;text-decoration:none;color:var(--ad-ink);background:var(--ad-bg);',
        'border:1px solid color-mix(in srgb,var(--ad-ink) 18%,var(--ad-bg));box-shadow:0 1px 0 color-mix(in srgb,var(--ad-ink) 10%,transparent),0 14px 30px -22px var(--ad-ink);font-family:var(--body,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}',
      '.nws-ad::before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--ad-btn);z-index:1}',
      '.nws-ad:focus-visible{outline:3px solid var(--ink,#16201b);outline-offset:3px}',
      '.nws-ad-in{display:grid;grid-template-columns:minmax(0,1fr);align-items:center}',
      '.nws-ad-pic{display:block;min-width:0;aspect-ratio:960/510;overflow:hidden}',
      '.nws-ad-pic img,.nws-ad-pic svg{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 55%;transition:transform .5s cubic-bezier(.2,.7,.2,1)}',
      '@media (hover:hover) and (pointer:fine){.nws-ad:hover .nws-ad-pic img{transform:scale(1.03)}}',
      '.nws-ad-tx{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0;padding:16px 18px 18px}',
      '.nws-ad-n{font-family:var(--body,var(--f-b,system-ui,sans-serif));font-weight:400;font-size:clamp(28px,5.4cqi,48px);line-height:1;letter-spacing:-.01em;color:var(--ad-ink);overflow-wrap:anywhere}',
      '.nws-ad-n b{font-weight:700}',
      '.nws-ad-l{font-size:15.5px;font-weight:500;line-height:1.4;color:color-mix(in srgb,var(--ad-ink) 82%,var(--ad-bg));max-width:40ch}',
      '.nws-ad-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;margin-top:6px;padding:8px 22px;border-radius:4px;background:var(--ad-btn);color:var(--ad-bi);font-weight:700;font-size:15.5px;line-height:1.1;white-space:nowrap;',
        'box-shadow:0 8px 16px -10px var(--ad-btn);transition:filter .15s ease,transform .15s ease}',
      '@media (hover:hover) and (pointer:fine){.nws-ad:hover .nws-ad-btn{filter:brightness(1.12);transform:translateY(-1px)}}.nws-ad:active .nws-ad-btn{transform:scale(.97)}',
      '@container nwsad (max-width:519.98px){.nws-ad-btn{align-self:stretch}}',
      // a banner in the page's colours: the page's card shape too (rounder, a hairline border, a pill button, no glow)
      '.nws-ad.nws-ad-th{border-radius:20px;border-color:var(--line,color-mix(in srgb,var(--ad-ink) 18%,var(--ad-bg)));box-shadow:none}',
      '.nws-ad-th::before{height:3px}.nws-ad-th .nws-ad-btn{border-radius:999px;box-shadow:none}',
      '@container nwsad (min-width:520px){.nws-ad-in{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}.nws-ad-tx{padding:22px 28px 24px 8px;gap:10px}.nws-ad-pic{height:100%;aspect-ratio:auto;min-height:220px}}',
      '@container nwsad (min-width:880px){.nws-ad-tx{padding:28px 40px 30px 12px}.nws-ad-l{font-size:17px}}',
      '@media (prefers-reduced-motion:reduce){.nws-ad-btn,.nws-ad-pic img{transition:none}@media (hover:hover) and (pointer:fine){.nws-ad:hover .nws-ad-pic img{transform:none}}}'
    ].join('');
    document.head.appendChild(css);

    var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var latest = list[0], seenUpTo = unseen();
    function fresh(e) { var i = list.indexOf(e); return i >= 0 && i < seenUpTo; }
    function svgIcon(d, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; }
    var I_L = 'M15 5l-7 7 7 7', I_R = 'M9 5l7 7-7 7', I_X = 'M6 6l12 12M18 6L6 18';

    // ---- The games on this page ----
    // Everything on the page that can open a game: links with a name, links in articles, puzzle titles, phone tiles. Kept
    // while the list is gone through (see `found`), so the page is searched once rather than once for each name.
    var cardsKept = null;
    function cardsNow() {
      if (found && cardsKept) return cardsKept;
      var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
      return cardsKept = {
        named: all('a[aria-label][href^="' + BASE + '"]'), links: all('article a[href^="' + BASE + '"]'), puzzles: all('article.pz h3'),
        tiles: all('.tile[data-path^="' + BASE + '"]').map(function (b) { return { d: b.getAttribute('data-path').slice(BASE.length).replace(/\/$/, ''), n: tileName(b) }; })
      };
    }
    // The folder of a game card on this page that opens the game called nm (its folder can differ from its name), or ''.
    // Its "Open <name>" link, else a link to the folder named like it inside a game's or a daily puzzle's <article>,
    // else the link of a puzzle's cover whose <h3> is the name (Sudoku lives in ninefold/); links outside an article
    // (the phone version, My replays, All puzzles) aren't games, so a "Replays" tag finds nothing.
    function cardOf(nm) {
      nm = String(nm).trim().replace(/["\\]/g, '');
      var slug = nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (!nm) return '';
      var on = cardsNow(), a = null, i;
      for (i = 0; i < on.named.length && !a; i++) if (on.named[i].getAttribute('aria-label').slice(-nm.length - 1) === ' ' + nm) a = on.named[i];
      for (i = 0; i < on.links.length && !a && slug; i++) if (on.links[i].getAttribute('href') === BASE + slug + '/') a = on.links[i];
      if (!a) on.puzzles.some(function (h) { if (h.textContent.trim() !== nm) return false; a = h.closest('article').querySelector('a[href^="' + BASE + '"]'); return !!a; });
      var m = a && a.getAttribute('href').slice(BASE.length).match(/^([a-z0-9-]{1,40})\/$/);
      return m ? m[1] : '';
    }
    // The phone page's game tiles are buttons, not links: <button class="tile" data-path="BASE<folder>/"> with the
    // name in <strong> (a puzzle's tile too, since its cover carries the name), not counting the "En inglés" tag
    // lang.js adds to an English-only game in Spanish. The Daily Puzzles tile (.pz-all) opens the list of puzzles, so
    // like All puzzles on the Back Room page it isn't a game.
    function tileName(b) {
      if (b.classList.contains('pz-all')) return '';
      var x = b.querySelector('strong'), s = '';
      if (x) for (var n = x.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) s += n.nodeValue;
      return s.trim();
    }
    function tileOf(nm) {
      nm = String(nm).trim();
      var slug = nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''), out = '';
      if (!nm) return '';
      cardsNow().tiles.forEach(function (t) { if (!out && /^[a-z0-9-]{1,40}$/.test(t.d) && (t.d === slug || t.n === nm)) out = t.d; });
      return out;
    }
    // While the list is gone through, each name is looked for once: the same few games come up in hundreds of entries,
    // and every look goes through the whole page. Let go once the rack is up, since cards can change after that.
    var found = {};
    function gameCard(nm) {
      if (!found) return cardOf(nm) || tileOf(nm);
      var k = 'g:' + String(nm).trim();
      return k in found ? found[k] : (found[k] = cardOf(nm) || tileOf(nm));
    }
    function nameNow(d, nm) { var k = 'n:' + d + ':' + nm; return !found ? cardName(d, nm) : k in found ? found[k] : (found[k] = cardName(d, nm)); }
    // The name game folder d has on this page today ("Open Chromeline" on its card, Chromeline on its tile), else nm.
    function cardName(d, nm) {
      var a = document.querySelector('a[aria-label^="Open "][href="' + BASE + d + '/"]');
      if (a) return a.getAttribute('aria-label').slice(5).trim() || nm;
      var t = document.querySelector('.tile[data-path="' + BASE + d + '/"]');
      return (t && tileName(t)) || nm;
    }
    // The names on this page's game cards and tiles, for spotting a game named in a title.
    var cardNames = null;
    function namesOnPage() {
      if (cardNames) return cardNames;
      cardNames = [];
      var add = function (nm) { nm = (nm || '').trim(); if (nm && cardNames.indexOf(nm) < 0) cardNames.push(nm); };
      document.querySelectorAll('a[aria-label^="Open "][href^="' + BASE + '"]').forEach(function (a) { add(a.getAttribute('aria-label').slice(5)); });
      document.querySelectorAll('article.pz h3').forEach(function (h) { add(h.textContent); });
      document.querySelectorAll('.tile[data-path^="' + BASE + '"]').forEach(function (b) { add(tileName(b)); });
      return cardNames;
    }
    function namesAt(t, nm) {
      var i = t.indexOf(nm), b = i > 0 ? t.charAt(i - 1) : '', c = t.charAt(i + nm.length);
      return i >= 0 && !/[A-Za-z0-9]/.test(b) && !/[A-Za-z0-9]/.test(c);
    }
    // The games an entry is about, each once as {n: its name on its card, d: its folder}: its tags that name a game
    // with a card here, the "Game name:" its title starts with, or else a game its title names.
    function gamesIn(e) {
      var out = [], seen = {};
      function add(nm) { nm = String(nm || '').trim(); var d = nm && gameCard(nm); if (d && !seen[d]) { seen[d] = 1; out.push({ n: nameNow(d, nm), d: d }); } }
      tagsOf(e).forEach(add);
      var c = e.title.indexOf(':'); if (c > 0) add(e.title.slice(0, c));
      if (!out.length) namesOnPage().forEach(function (nm) { if (namesAt(e.title, nm)) add(nm); });
      return out;
    }

    // ---- The stories: what gets a cover ----
    // Only the big news gets a cover: a new game, a teaser ('soon'), a new theme (a 'feature' with theme: true), or an
    // update to a game (a 'feature' about a game that has a card here). Everything else, bug fixes, small tweaks and site-wide changes, goes in the briefs on
    // the last slide. One cover per game: its other updates (and its launch) join its story as "Also new", so a busy
    // week for one game doesn't fill the rack. An update about several games (Replay clips) is a story of its own.
    var stories = [], byId = {}, inStory = {};
    list.forEach(function (e) {
      var kd = kindOf(e), gs = gamesOf(e), id, all = [];
      if (kd === 'fix') return;
      if (kd === 'soon') id = 'soon';
      else if (e.theme === true) id = 't:' + key(e);   // a new theme or look for the site: a cover of its own
      else {
        all = gs.length ? gs.map(function (g) { return { n: g.n, d: g.d }; }) : gamesIn(e);
        if (!all.length) return;   // about no game: a brief
        id = all.length === 1 ? 'g:' + all[0].d : 'e:' + key(e);
      }
      var s = byId[id];
      if (!s) { s = byId[id] = { id: id, entries: [], gs: all }; stories.push(s); }
      s.entries.push(e); inStory[key(e)] = 1;
    });
    // A story leads with its game's launch while the game is less than NEW_DAYS old ("All new"), else with its newest
    // entry; it sits in the rack by its newest entry.
    stories.forEach(function (s) {
      var launch = null;
      s.entries.forEach(function (e) { if (!launch && kindOf(e) === 'game') launch = e; });
      s.e = launch && daysAgo(launch.date) <= NEW_DAYS ? launch : s.entries[0];
      s.more = s.entries.filter(function (x) { return x !== s.e; });
    });
    // The spotlight's game leads the rack while it's on, with the spotlight's kicker and keywords.
    if (spot && !spot.closed) {
      var sid = 'g:' + spot.g.d, ss = byId[sid];
      if (ss) stories.splice(stories.indexOf(ss), 1);
      else ss = { id: sid, gs: [spot.g], more: [], entries: [], e: { date: spot.from, title: spot.g.n, kind: 'game', items: [], tags: spot.tags } };
      ss.spot = spot; stories.unshift(ss);
    }
    var covers = stories.slice(0, SLIDES);
    // The briefs: the latest entries that aren't any game's story, newest first (the last slide shows those that fit).
    var briefs = list.filter(function (e) { return !inStory[key(e)]; }).slice(0, BRIEFS).map(function (e) {
      var gs = gamesIn(e);
      return { id: 'b:' + key(e), e: e, entries: [e], more: [], gs: gs, brief: true };
    });
    // Each story's colours: a dark and a bright one, the same for a game every time (from its folder), never the same
    // pair twice in a row. A teaser is always the dark violet of the "?" picture.
    var PAL = [['#0E1F5B', '#FF5A1F'], ['#2A0E4A', '#FFB547'], ['#3A1405', '#36D6C3'], ['#062B2A', '#FF4F79'], ['#1C1F06', '#C6F432'], ['#3B0A14', '#FFD23F'], ['#0B2540', '#58D3FF'], ['#241238', '#FF7AD9']];
    var lastPal = -1;
    covers.concat(briefs).forEach(function (s) {
      var h = 0, id = s.gs.length ? s.gs[0].d : s.id;
      for (var j = 0; j < id.length; j++) h = (h * 31 + id.charCodeAt(j)) | 0;
      var p = Math.abs(h) % PAL.length;
      if (p === lastPal) p = (p + 1) % PAL.length;
      lastPal = p; s.kind = kindOf(s.e);
      s.pal = s.kind === 'soon' ? ['#0C0A1C', '#8E6BFF'] : PAL[p];
      s.fresh = s.entries.some(fresh);
    });
    var seq = covers.concat(briefs);   // the order Next story goes through
    window.BackRoomNews.covers = covers.map(function (s) { return { title: s.e.title, kind: s.kind, games: s.gs.map(function (g) { return g.n; }), more: s.more.length }; });
    window.BackRoomNews.briefs = briefs.map(function (s) { return s.e.title; });

    // ---- Words on a cover ----
    // The kicker: All new, New games, Update or Coming soon (or the spotlight's own).
    function kickOf(s) {
      if (s.spot) return s.spot.kicker;
      if (s.kind === 'game') return s.gs.length > 1 ? 'New games' : 'All new';
      if (s.e.theme === true) return 'New look';
      return s.kind === 'soon' ? 'Coming soon' : 'Update';
    }
    // The headline, in the page's language: a new game's name; else the entry's cover line (`cover`, "New levels
    // added!"); else its title less a leading "Game name:". The game's name goes next to the kicker, unless the
    // headline says it.
    function headOf(s) {
      if (s.spot || (s.kind === 'game' && s.gs.length === 1)) return { h: s.gs[0].n, g: '' };
      var cv = coverOf(s.e);
      if (cv) { cv = T(cv); return { h: cv, g: kickNames(s, cv) }; }
      var t = T(s.e.title), b = bare(s.e), g = '';
      if (b !== t && s.gs.length) g = s.gs[0].n;
      else g = kickNames(s, t);
      return { h: b, g: g };
    }
    // The games next to the kicker: one name, or two ("Flood Crew & Leaf Sweep", so "Six new stories" says whose);
    // none if headline h names one of them, or for three or more, which wouldn't fit.
    function kickNames(s, h) {
      var gs = s.gs;
      if (!gs.length || gs.length > 2) return '';
      for (var i = 0; i < gs.length; i++) if (h.indexOf(gs[i].n) >= 0) return '';
      return gs.length === 1 ? gs[0].n : T('{a} & {b}', { a: gs[0].n, b: gs[1].n });
    }
    // The masthead: the game's name (two joined: "Flood Crew & Leaf Sweep") instead of Back Room, so the kicker
    // needn't say it. A new game keeps Back Room, as its name is already the headline; so do stories about no game or
    // three or more, and the teasers.
    function mastOf(s) {
      if (s.brief || s.kind === 'soon' || !s.gs.length || s.gs.length > 2) return '';
      if (s.spot || (s.kind === 'game' && s.gs.length === 1)) return '';
      return s.gs.length === 1 ? s.gs[0].n : T('{a} & {b}', { a: s.gs[0].n, b: s.gs[1].n });
    }
    // An entry's title in the page's language, less a leading "Game name:".
    function bare(e) {
      var t = T(e.title), c = e.title.indexOf(':');
      return c > 0 && gameCard(e.title.slice(0, c)) && t.indexOf(':') > 0 ? t.slice(t.indexOf(':') + 1).trim() : t;
    }
    // A line's words, to tell whether two lines say the same thing: lower case, longer than three letters, less a
    // plural s ("Tougher jobs" and "Tougher jobs, fewer hints" share "tougher" and "job").
    function wordsOf(t) {
      return String(t).toLowerCase().split(/[^a-z0-9\u00c0-\u024f]+/).filter(function (w) { return w.length > 3; }).map(function (w) { return w.replace(/s$/, ''); });
    }
    // One line under the headline: the start of the entry's first point, up to its first colon or full stop.
    function deckOf(s) {
      var x = s.e.items && s.e.items[0];
      if (typeof x !== 'string' || !x) return s.spot ? s.spot.tags.join(' · ') : '';
      x = T(x);
      var re = /(:|\.|;|\s[\u2013\u2014])\s/g, m;
      while ((m = re.exec(x))) {
        var before = x.slice(0, m.index), last = before.split(/\s+/).pop();
        if (before.length >= 24 && !(m[1] === '.' && last.length <= 3)) { x = before; break; }
      }
      return x.length > 120 ? x.slice(0, 118).replace(/\s+\S*$/, '') + '\u2026' : x;
    }
    function issueOf(e) { return e.version && kindOf(e) !== 'soon' ? T('No. {v}', { v: e.version }) : ''; }

    // ---- Pictures ----
    // A story's picture: its entry's own when it isn't a phone thumbnail (a teaser's), else the preview.jpg of each of
    // its games (up to three side by side), falling back to the phone thumbnail, then to a drawing (NEWS_ART).
    function picsOf(s) {
      var im = imgsOf(s.e), out = [];
      if (im[0] && !/^m\/thumbs\//.test(im[0])) return [{ src: im[0] }];
      s.gs.slice(0, 3).forEach(function (g) { out.push({ src: g.d + '/preview.jpg', alt: 'm/thumbs/' + g.d + '.jpg' }); });
      if (!out.length && im[0]) out.push({ src: im[0] });
      return out;
    }
    function photo(s, eager) {
      var ph = el('span', 'nws-ph'), pics = picsOf(s), art = function () { ph.className = 'nws-ph art'; ph.innerHTML = artSvg(artOf(s.e)); };
      if (!pics.length) { art(); return ph; }
      pics.forEach(function (p) {
        var im = el('img'); im.alt = ''; im.decoding = 'async'; im.draggable = false; im.width = 1920; im.height = 1200;
        if (eager) im.setAttribute('fetchpriority', 'high'); else im.loading = 'lazy';
        im.addEventListener('error', function () {
          if (im.hasAttribute('srcset')) { im.removeAttribute('srcset'); im.removeAttribute('sizes'); return; }   // no WebP copy: the preview.jpg itself
          if (p.alt && im.getAttribute('src') !== BASE + p.alt) { im.src = BASE + p.alt; return; }
          im.remove(); if (!ph.querySelector('img')) art();
        });
        // A game's preview.jpg comes as its smaller WebP copy (preview-1280.webp, made from it) where that is sharp
        // enough: a cover crops the 16:10 shot to its height, about 720 CSS pixels of it across, so screens of up to
        // 1.75x get the copy and sharper ones the full preview.jpg. A phone always gets the copy (its covers are half
        // the size, so that is still two pixels to one), which is half the download.
        if (/(^|\/)preview\.jpg$/.test(p.src)) {
          var wb = BASE + p.src.replace(/preview\.jpg$/, 'preview-');
          im.sizes = '(max-width:700px) 426px, (max-height:500px) 426px, 720px'; im.srcset = wb + '1280.webp 1280w, ' + BASE + p.src + ' 1920w';
        }
        im.src = BASE + p.src;
        ph.appendChild(im);
      });
      return ph;
    }
    function fx(host) {
      ['nws-wash', 'nws-leak', 'nws-shade', 'nws-dots', 'nws-grain'].forEach(function (c) { var x = el('span', c); x.setAttribute('aria-hidden', 'true'); host.appendChild(x); });
    }

    // ---- The block ----
    var box = el('div', 'nws'); box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'What\'s new');
    var np = el('div', 'nws-np'), npT = el('p', 'nws-np-t'), dot = el('span', 'nws-dot'), dotTxt = el('span', '', ' (new)');
    dot.setAttribute('aria-hidden', 'true'); dotTxt.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
    npT.append(dot, 'What\'s new', dotTxt);
    // The dateline: the issue (the latest version, as Vol. 2 · No. 26), today's date and how many entries are new.
    var npD = el('p', 'nws-np-d'), npIss = el('span'), npDay = el('span'), npN = el('span', 'nws-np-n');
    [npIss, npDay, npN].forEach(function (x) { x.setAttribute('data-noi18n', ''); });
    npD.append(npIss, npDay, npN);
    var npR = el('div', 'nws-np-r'), prev = el('button', 'nws-arr'), next = el('button', 'nws-arr'), all = el('button', 'nws-all'), allT = el('span', '', 'All updates');
    prev.type = next.type = all.type = 'button'; prev.innerHTML = svgIcon(I_L); next.innerHTML = svgIcon(I_R);
    prev.setAttribute('aria-label', 'Newer'); prev.title = 'Newer'; next.setAttribute('aria-label', 'Older'); next.title = 'Older';
    all.setAttribute('aria-haspopup', 'dialog'); all.appendChild(allT);
    npR.append(prev, next, all);
    np.append(npT, npD, npR);
    function drawDateline() {
      var v = String(latest.version || '').split('.');
      // the issue number is the minor one: a fix's last number is left out (2.40.1 is still No. 40)
      npIss.textContent = v.length > 1 && Number(v[1]) >= 0 ? T('Vol. {v} · No. {n}', { v: v[0], n: String(Number(v[1])) }) : '';
      npIss.hidden = !npIss.textContent;
      var d = new Date();
      npDay.textContent = window.BackRoomLang && BackRoomLang.get() !== 'en' ? BackRoomLang.date(d, { weekday: 'short', month: 'short', day: 'numeric' }) : DAY[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate();
      npN.textContent = seenUpTo > 1 ? T('{n} new', { n: seenUpTo }) : seenUpTo === 1 ? T('1 new') : '';
      npN.hidden = dot.hidden = dotTxt.hidden = seenUpTo <= 0;
    }

    // The rack: a cover per story, then the briefs.
    var rack = el('div', 'nws-rack'); rack.setAttribute('role', 'group'); rack.setAttribute('aria-label', 'Latest updates');
    var redraws = [];   // what to redraw when the language changes (or news-es.js arrives)
    covers.forEach(function (s, i) {
      var cv = el('button', 'nws-cv k-' + s.kind + (i === 0 ? ' lead' : '') + (s.gs.length > 1 && s.kind !== 'soon' ? ' multi' : ''));
      cv.type = 'button'; cv.setAttribute('aria-haspopup', 'dialog');
      cv.style.setProperty('--c1', s.pal[0]); cv.style.setProperty('--c2', s.pal[1]);
      cv.appendChild(photo(s, i < 2)); fx(cv);
      var band = el('span', 'nws-band'), mast = el('span', 'nws-mast', 'Back Room'), iss = el('span', 'nws-iss');
      band.setAttribute('aria-hidden', 'true'); iss.setAttribute('data-noi18n', '');
      if (mastOf(s)) { mast.textContent = mastOf(s); mast.setAttribute('data-noi18n', ''); }
      mast.id = 'nws-m' + i;
      band.append(mast, iss); cv.appendChild(band);
      if (s.kind === 'game' || s.spot) { var bu = el('span', 'nws-burst', s.gs.length > 1 ? 'New games!' : 'New game!'); bu.setAttribute('aria-hidden', 'true'); cv.appendChild(bu); }
      var tx = el('span', 'nws-tx'), kick = el('span', 'nws-kick'), hl = el('span', 'nws-hl'), deck = el('span', 'nws-deck'), rd = el('span', 'nws-read');
      kick.id = 'nws-k' + i; hl.id = 'nws-h' + i; deck.id = 'nws-d' + i;
      [kick, hl, deck].forEach(function (x) { x.setAttribute('data-noi18n', ''); });
      rd.setAttribute('aria-hidden', 'true'); rd.append(el('span', '', 'Read the story'), ' \u2192');
      tx.append(kick, hl, deck, rd); cv.appendChild(tx);
      cv.setAttribute('aria-labelledby', (mastOf(s) ? mast.id + ' ' : '') + kick.id + ' ' + hl.id); cv.setAttribute('aria-describedby', deck.id);
      function draw() {
        var h = headOf(s), dk = deckOf(s);
        kick.textContent = T(kickOf(s)) + (h.g && !mastOf(s) ? ' \u00b7 ' + h.g : '');
        hl.textContent = h.h; deck.textContent = dk; deck.hidden = !dk;
        var no = issueOf(s.e);
        iss.textContent = ''; if (no) iss.append(no + ' \u00b7 ');
        if (s.fresh && seenUpTo > 0) iss.appendChild(el('b', '', T('Just in'))); else iss.append(T(rel(s.e.date)));
      }
      draw(); redraws.push(draw);
      cv.addEventListener('click', function () { openStory(i, cv); });
      rack.appendChild(cv);
    });
    // The last slide, always: In brief.
    var brief = el('div', 'nws-br'), brM = el('p', 'nws-br-m'), brT = el('p', 'nws-br-t', 'In brief'), brS = el('p', 'nws-br-s', 'Smaller fixes and changes'), brL = el('ol');
    brM.append(el('span', '', 'Back Room'), el('span', '', 'The small print'));
    brief.append(brM, brT, brS);
    if (briefs.length) {
      brief.appendChild(brL);
      briefs.forEach(function (s, j) {
        var li = el('li'), b = el('button'), dd = el('span', 'nws-br-dd' + (s.fresh && seenUpTo > 0 ? ' nw' : ''));
        b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); dd.setAttribute('data-noi18n', ''); dd.setAttribute('data-nws-d', s.e.date); drawDate(dd);
        b.append(el('span', 'nws-br-h', s.e.title), dd); li.appendChild(b); brL.appendChild(li);
        b.addEventListener('click', function () { openStory(covers.length + j, b); });
      });
    } else brief.appendChild(el('p', 'nws-br-none', 'Nothing small to report.'));
    var brGo = el('button', 'nws-br-go'); brGo.type = 'button'; brGo.setAttribute('aria-haspopup', 'dialog'); brGo.append(el('span', '', 'Every update'), ' \u2192');
    brGo.addEventListener('click', function () { openArchive(brGo); });
    brief.appendChild(brGo);
    rack.appendChild(brief);
    var runEl = el('div', 'nws-run'), runI = el('i'); runEl.setAttribute('aria-hidden', 'true'); runEl.appendChild(runI);
    box.append(np, rack, runEl);
    found = cardsKept = null;
    drawDateline(); redraws.push(drawDateline);

    // Headlines as big as their cover allows: every word fits the width, and the headline stays under its share of the
    // height. A kicker too long for its cover ("Update · Flood Crew & Leaf Sweep" on a phone) keeps just the games.
    // Redone when the size, the fonts or the words change.
    // All the covers take each step together, every size set before any is measured: one at a time, each measurement
    // made the browser lay the whole page out again (about 70 times in a pass, a third of a second on a slow phone).
    var fitQ = 0;
    function fit() {
      fitQ = 0;
      var cvs = Array.prototype.filter.call(rack.querySelectorAll('.nws-cv'), function (cv) { return cv.querySelector('.nws-hl') && cv.clientWidth; });
      fitMasts(cvs);
      var fits = cvs.map(function (cv) {
        var W = cv.clientWidth, H = cv.clientHeight, wide = cv.classList.contains('lead') && W > H;
        return { hl: cv.querySelector('.nws-hl'), maxH: H * (wide ? .42 : .36), lo: 14, hi: Math.min(wide ? 132 : 96, W * (wide ? .2 : .3)), best: 14 };
      });
      function test(size) {
        fits.forEach(function (f) { f.hl.style.fontSize = size(f) + 'px'; });
        fits.forEach(function (f) { f.ok = f.hl.scrollWidth <= f.hl.clientWidth + 1 && f.hl.offsetHeight <= f.maxH; });
      }
      // Done over and over while the page loads, nearly always with the same answer: when the sizes from last time still
      // fit and one more pixel doesn't, they stay.
      var same = fits.length > 0 && fits.every(function (f) { f.was = parseInt(f.hl.style.fontSize, 10); return f.was > 0 && f.was <= f.hi; });
      if (same) { test(function (f) { return f.was + 1; }); same = fits.every(function (f) { return !f.ok || f.was + 1 > f.hi; }); }
      if (same) { test(function (f) { return f.was; }); same = fits.every(function (f) { return f.ok; }); }
      if (!same) {
        for (var k = 0; k < 8; k++) {
          test(function (f) { return f.mid = (f.lo + f.hi) / 2; });
          fits.forEach(function (f) { if (f.ok) { f.best = f.mid; f.lo = f.mid; } else f.hi = f.mid; });
        }
        fits.forEach(function (f) { f.hl.style.fontSize = Math.floor(f.best) + 'px'; });
      }
      // In brief: as many lines as fit whole. Measured in one go and hidden after; a line left out makes room for a
      // shorter one after it.
      var lis = Array.prototype.slice.call(brief.querySelectorAll('li'));
      lis.forEach(function (li) { li.hidden = false; });
      var H = brL.clientHeight, top0 = brL.offsetTop, at = lis.map(function (li) { return { y: li.offsetTop - top0, h: li.offsetHeight }; }), up = 0;
      lis.forEach(function (li, i) { if (at[i].y - up + at[i].h > H + 1) { li.hidden = true; up += i + 1 < at.length ? at[i + 1].y - at[i].y : 0; } });
      scrolled();
    }
    // A game's name in the masthead shrinks to fit the top of its cover (beside the issue line on a wide lead cover).
    function fitMast(box) { fitMasts([box]); }
    function fitMasts(boxes) {
      var ms = [];
      boxes.forEach(function (box) {
        var m = box.querySelector('.nws-mast'), b = box.querySelector('.nws-band');
        if (m && b) { m.style.fontSize = ''; ms.push({ m: m, b: b, is: box.querySelector('.nws-iss') }); }
      });
      ms.forEach(function (x) {
        var cs = getComputedStyle(x.b), room = x.b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), w = x.m.scrollWidth;
        if (cs.flexDirection === 'row' && x.is) room -= x.is.offsetWidth + 12;
        if (w > room && room > 0) x.size = Math.max(11, Math.floor(parseFloat(getComputedStyle(x.m).fontSize) * room / w)) + 'px';
      });
      ms.forEach(function (x) { if (x.size) x.m.style.fontSize = x.size; });
    }
    function refit() { if (!fitQ) fitQ = requestAnimationFrame(fit); }
    if (window.ResizeObserver) new ResizeObserver(refit).observe(rack); else window.addEventListener('resize', refit);
    if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(refit); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refit); }
    if (window.MutationObserver) new MutationObserver(refit).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    function redraw() { redraws.forEach(function (f) { f(); }); refit(); }
    document.addEventListener('backroom:lang', redraw);
    document.addEventListener('nws:es', redraw);

    // ---- Moving along the rack ----
    // Arrows step one slide at a time; the hairline shows which part of the rack is in view. A mouse can drag the
    // rack; touch scrolls it natively. ← and → move between slides from the keyboard.
    function slides() { return Array.prototype.slice.call(rack.children); }
    function stopOf(c) { return c.offsetLeft - rack.firstElementChild.offsetLeft; }
    function go(dir) {
      var x = rack.scrollLeft, st = slides().map(stopOf), t = x, max = rack.scrollWidth - rack.clientWidth;
      if (dir > 0) { for (var i = 0; i < st.length; i++) if (st[i] > x + 4) { t = st[i]; break; } }
      else { t = 0; for (var j = st.length - 1; j >= 0; j--) if (st[j] < x - 4) { t = st[j]; break; } }
      rack.scrollTo({ left: Math.max(0, Math.min(max, t)), behavior: reduce ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    all.addEventListener('click', function () { openArchive(all); });
    var scQ = 0;
    function scrolled() {
      scQ = 0;
      var W = rack.scrollWidth, cw = rack.clientWidth, x = rack.scrollLeft, max = W - cw;
      runI.style.width = (W ? Math.min(100, cw / W * 100) : 100) + '%';
      runI.style.left = (W ? x / W * 100 : 0) + '%';
      prev.disabled = x <= 2; next.disabled = x >= max - 2;
      runEl.hidden = max <= 2;
    }
    rack.addEventListener('scroll', function () { if (!scQ) scQ = requestAnimationFrame(scrolled); }, { passive: true });
    rack.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var sl = slides(), at = -1;
      sl.forEach(function (c, i) { if (c === document.activeElement || c.contains(document.activeElement)) at = i; });
      if (at < 0) return;
      var to = sl[at + (e.key === 'ArrowRight' ? 1 : -1)]; if (!to) return;
      e.preventDefault();
      var f = to.matches('button') ? to : to.querySelector('button');
      if (f) f.focus({ preventScroll: true });
      rack.scrollTo({ left: Math.min(stopOf(to), rack.scrollWidth - rack.clientWidth), behavior: reduce ? 'auto' : 'smooth' });
    });
    var drag = null, dragged = false;
    rack.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, s: rack.scrollLeft, id: e.pointerId, on: false };
    });
    rack.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 6) { drag.on = true; rack.classList.add('drag'); try { rack.setPointerCapture(drag.id); } catch (er) {} }
      if (drag.on) rack.scrollLeft = drag.s - dx;
    });
    function dragEnd() {
      if (!drag) return;
      var was = drag.on, x0 = rack.scrollLeft; drag = null;
      if (!was) return;
      dragged = true; setTimeout(function () { dragged = false; }, 0);
      rack.classList.remove('drag');
      // settle on the nearest slide
      var best = 0, bd = 1e9;
      slides().forEach(function (c) { var d = Math.abs(stopOf(c) - x0); if (d < bd) { bd = d; best = stopOf(c); } });
      rack.scrollLeft = x0;
      rack.scrollTo({ left: Math.min(best, rack.scrollWidth - rack.clientWidth), behavior: reduce ? 'auto' : 'smooth' });
    }
    rack.addEventListener('pointerup', dragEnd);
    rack.addEventListener('pointercancel', dragEnd);
    rack.addEventListener('click', function (e) { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
    rack.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // Off screen (or in a hidden tab), the lead picture and the stickers stop moving. The first time the rack comes
    // into view, the covers arrive one after another.
    var arrived = false;
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      var on = es[es.length - 1].isIntersecting;
      box.classList.toggle('away', !on);
      if (on && !arrived) {
        arrived = true;
        if (!reduce && typeof box.animate === 'function') slides().slice(0, 5).forEach(function (c, i) {
          c.animate([{ opacity: 0, transform: 'translateY(22px) rotate(' + (i % 2 ? 1.2 : -1.2) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 80 + i * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
        });
      }
    }, { threshold: .15 }).observe(rack);

    // ---- The story and the archive: a dialog ----
    var dlg = null, opener = null, curS = -1, archive = null;
    function dialog() {
      if (dlg) return dlg;
      dlg = el('dialog', 'nws-dlg');
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
      // a click on the dimmed page around it closes it
      dlg.addEventListener('click', function (e) {
        if (e.target !== dlg) return;
        var r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut();
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && dlg.classList.contains('fb')) { e.preventDefault(); shut(); return; }
        if (curS < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
        if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        e.preventDefault(); openStory(curS + (e.key === 'ArrowRight' ? 1 : -1));
      });
      document.body.appendChild(dlg);
      return dlg;
    }
    function show(content, label) {
      var d = dialog();
      d.textContent = ''; d.appendChild(content); d.setAttribute('aria-labelledby', label);
      if (!d.open) {
        if (typeof d.showModal === 'function') { try { d.showModal(); } catch (er) { d.setAttribute('open', ''); d.classList.add('fb'); } }
        else { d.setAttribute('open', ''); d.classList.add('fb'); }
        document.documentElement.classList.add('nws-lock');
        if (!reduce && typeof d.animate === 'function') d.animate([{ opacity: 0, transform: 'translateY(16px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
      d.scrollTop = 0;
      var fg = d.querySelector('.nws-st-fig'); if (fg) fitMast(fg);
      var x = d.querySelector('[data-first]') || d.querySelector('.nws-x');
      if (x) x.focus({ preventScroll: true });
      // opening anything marks every entry seen, as opening the list always did
      if (seenUpTo > 0) {
        store(SEEN, key(latest)); seenUpTo = 0;
        covers.concat(briefs).forEach(function (s) { s.fresh = false; });
        rack.querySelectorAll('.nws-br-dd.nw').forEach(function (x) { x.classList.remove('nw'); });
        redraw();
      }
    }
    function shut(now) {
      if (!dlg || !dlg.open) return;
      var d = dlg, done = function () {
        if (typeof d.close === 'function' && !d.classList.contains('fb')) d.close(); else d.removeAttribute('open');
        d.classList.remove('fb'); document.documentElement.classList.remove('nws-lock');
        curS = -1;
        if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      };
      if (now || reduce || typeof d.animate !== 'function') { done(); return; }
      d.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.98)' }], { duration: 160, easing: 'ease-in' }).onfinish = done;
    }
    function closeBtn() {
      var x = el('button', 'nws-x'); x.type = 'button'; x.innerHTML = svgIcon(I_X); x.setAttribute('aria-label', 'Close'); x.title = 'Close';
      x.addEventListener('click', function () { shut(); });
      return x;
    }
    // A link that opens game g: in the page's game layer when there is one (the story closes first, so the game is on
    // top), else as a plain link to its folder.
    function playLink(a, g) {
      a.href = BASE + g.d + '/';
      a.addEventListener('click', function (ev) {
        var br = window.BackRoom;
        if (br && typeof br.openGame === 'function' && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { ev.preventDefault(); opener = null; shut(true); br.openGame(a.getAttribute('href'), g.n); }
      });
      return a;
    }
    function dateline(e) {
      var dl = el('p', 'nws-st-dl'), dd = el('span');
      dd.setAttribute('data-noi18n', '');
      var x = local(e.date);
      dd.textContent = window.BackRoomLang && BackRoomLang.get() !== 'en' ? BackRoomLang.date(x, { weekday: 'long', month: 'long', day: 'numeric' }) : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][x.getDay()] + ', ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][x.getMonth()] + ' ' + x.getDate();
      dl.appendChild(dd);
      return dl;
    }
    function openStory(i, from) {
      if (!seq.length) return;
      i = ((i % seq.length) + seq.length) % seq.length; curS = i;
      if (from) opener = from;
      var s = seq[i], e = s.e, art = el('article', 'nws-st k-' + s.kind);
      art.style.setProperty('--c1', s.pal[0]); art.style.setProperty('--c2', s.pal[1]);
      var fig = el('div', 'nws-st-fig'); fig.setAttribute('aria-hidden', 'true');
      fig.appendChild(photo(s, true)); fx(fig);
      var band = el('span', 'nws-band'), iss = el('span', 'nws-iss'); iss.setAttribute('data-noi18n', ''); iss.textContent = issueOf(e);
      var sm = el('span', 'nws-mast', mastOf(s) || 'Back Room'); if (mastOf(s)) sm.setAttribute('data-noi18n', '');
      band.append(sm, iss); fig.appendChild(band);
      if (s.kind === 'game') fig.appendChild(el('span', 'nws-burst', s.gs.length > 1 ? 'New games!' : 'New game!'));
      var body = el('div', 'nws-st-body');
      // the same kicker and headline as its cover: the kind (and game) in the kicker, so the headline needn't repeat them
      var hd = headOf(s), k = el('span', 'nws-st-k'), hl = el('p', 'nws-st-hl');
      k.setAttribute('data-noi18n', ''); hl.setAttribute('data-noi18n', '');
      k.textContent = (s.brief ? T(KIND[s.kind]) : T(kickOf(s))) + (hd.g && !mastOf(s) ? ' \u00b7 ' + hd.g : '');
      hl.textContent = hd.h; hl.id = 'nws-st-h'; hl.setAttribute('role', 'heading'); hl.setAttribute('aria-level', '2');
      body.append(k, hl);
      // under a cover line, the plain title says what changed ("Smarter monster" / "It hunts every hall"), unless it
      // only says the headline again ("Tougher jobs" / "Tougher jobs, fewer hints": they share a word)
      if (coverOf(e) && !(s.spot || (s.kind === 'game' && s.gs.length === 1))) {
        var dk = s.gs.length === 1 ? bare(e) : T(e.title), hw = wordsOf(hd.h);
        if (!wordsOf(dk).some(function (w) { return hw.indexOf(w) >= 0; })) {
          var sub = el('p', 'nws-st-dk');
          sub.setAttribute('data-noi18n', ''); sub.textContent = dk.charAt(0).toUpperCase() + dk.slice(1);
          body.appendChild(sub);
        }
      }
      body.appendChild(dateline(e));
      var tx = el('div', 'nws-st-tx');
      e.items.forEach(function (x) { if (typeof x === 'string' && x) tx.appendChild(el('p', '', x)); });
      body.appendChild(tx);
      var tg = tagsOf(e);
      if (tg.length) {
        var kw = el('ul', 'nws-kws'); kw.setAttribute('aria-label', 'Keywords'); kw.style.setProperty('--kh', s.pal[1]);
        tg.forEach(function (x) { kw.appendChild(el('li', '', x)); });
        body.appendChild(kw);
      }
      // the rest of this game's news, newest first (the newest MORE; Every update has them all)
      if (s.more.length) {
        var mo = el('section', 'nws-st-more'), mh = el('p', 'nws-st-mh');
        mh.setAttribute('data-noi18n', ''); mh.textContent = s.gs.length === 1 ? T('Also new in {g}', { g: s.gs[0].n }) : T('Also new');
        mo.appendChild(mh);
        s.more.slice(0, MORE).forEach(function (m) {
          var mi = el('div', 'nws-st-mi'), mt = el('p', 'nws-st-mt'), md = el('span');
          md.setAttribute('data-noi18n', ''); md.setAttribute('data-nws-d', m.date); drawDate(md);
          var mb = el('b'); mb.setAttribute('data-noi18n', ''); mb.textContent = s.gs.length === 1 ? bare(m) : T(m.title);
          mt.append(mb, md); mi.appendChild(mt);
          var ul = el('ul');
          m.items.forEach(function (x) { if (typeof x === 'string' && x) ul.appendChild(el('li', '', x)); });
          mi.appendChild(ul); mo.appendChild(mi);
        });
        if (s.more.length > MORE) {
          var ev = el('button', 'nws-st-ev'); ev.type = 'button'; ev.append(el('span', '', 'Every update'), ' \u2192');
          ev.addEventListener('click', function () { openArchive(); });
          mo.appendChild(ev);
        }
        body.appendChild(mo);
      }
      // Play (each new game of a launch with several), an entry's own link, Next story
      var act = el('div', 'nws-st-act');
      if (s.kind !== 'soon') s.gs.slice(0, 3).forEach(function (g, j) {
        var p = playLink(el('a', 'nws-play'), g);
        p.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 1.8v12.4L14 8z"/></svg>';
        var pt = el('span'); pt.setAttribute('data-noi18n', ''); pt.textContent = T('Play {g}', { g: g.n }); p.appendChild(pt);
        if (!j) p.setAttribute('data-first', '');
        act.appendChild(p);
      });
      if (e.link && typeof e.link.href === 'string' && /^\/(?!\/)[\w\-./#]*$/.test(e.link.href) && typeof e.link.text === 'string' && e.link.text.trim()) {
        var lk = el('a', 'nws-lnk', e.link.text.trim().slice(0, 40) + ' \u2192'); lk.href = e.link.href; lk.target = '_top';
        if (!act.firstChild) lk.setAttribute('data-first', '');
        act.appendChild(lk);
      }
      if (seq.length > 1) {
        var nx = el('button', 'nws-next'); nx.type = 'button'; nx.append(el('span', '', 'Next story'), ' \u2192');
        nx.addEventListener('click', function () { openStory(curS + 1); });
        if (!act.firstChild) nx.setAttribute('data-first', '');
        act.appendChild(nx);
      }
      body.appendChild(act);
      art.append(fig, body, closeBtn());
      show(art, hl.id);
    }

    // All updates: every entry as a card per release, grouped by day, PAGE days at a time (fewer once they hold CARDS
    // cards; a day is never split), with Show older for more. Built the first time it's opened, then kept.
    var groups = [];
    list.forEach(function (e, i) {
      var g = groups[groups.length - 1];
      if (!g || g.date !== e.date) groups.push(g = { date: e.date, entries: [] });
      g.entries.push({ e: e, i: i });
    });
    var shown = 0, newUpTo = seenUpTo, days = null, more = null;
    function drawMore() {
      var end = Math.min(groups.length, shown + PAGE), drawn = 0;
      for (; shown < end && drawn < CARDS; shown++) {
        var g = groups[shown], day = el('div', 'nws-day'), h = el('h3', 'nws-dh');
        drawn += g.entries.length;
        h.setAttribute('data-noi18n', ''); h.setAttribute('data-nws-day', g.date); drawDay(h);
        day.appendChild(h);
        g.entries.forEach(function (it) {
          var e = it.e, kd = kindOf(e), art = el('article', 'nws-e k-' + kd), eh = el('p', 'nws-eh');
          art.setAttribute('data-nws-k', key(e));
          var tag = el('span', 'nws-tag', label(e)); tag.setAttribute('data-noi18n', '');
          eh.append(tag, el('span', 'nws-et', e.title));
          if (it.i < newUpTo) eh.appendChild(el('span', 'nws-new', 'New'));
          art.appendChild(eh);
          var ims = imgsOf(e), tg = tagsOf(e);
          if (ims.length) {
            var em = el('div', 'nws-em');
            ims.forEach(function (src) { em.appendChild(pic(src, '')); });
            art.appendChild(em);
          }
          if (tg.length) {
            var kw = el('ul', 'nws-kws'); kw.setAttribute('aria-label', 'Keywords');
            tg.forEach(function (x) { kw.appendChild(el('li', '', x)); });
            art.appendChild(kw);
          }
          var gs = gamesOf(e);
          if (gs.length) {
            var eg = el('div', 'nws-eg'); eg.setAttribute('aria-label', gs.length === 1 ? 'New game' : 'New games');
            gs.forEach(function (gm, j) { eg.appendChild(chip(gm, j, true)); });
            art.appendChild(eg);
          }
          var ul = el('ul');
          e.items.forEach(function (s) { if (typeof s === 'string' && s) ul.appendChild(el('li', '', s)); });
          art.appendChild(ul);
          // An optional link to another page of this site (never an outside address).
          if (e.link && typeof e.link.href === 'string' && /^\/(?!\/)[\w\-./#]*$/.test(e.link.href) && typeof e.link.text === 'string' && e.link.text.trim()) {
            var lk = el('a', 'nws-link', e.link.text.trim().slice(0, 40) + ' \u2192'); lk.href = e.link.href; lk.target = '_top';
            lk.style.cssText = 'display:inline-block;margin-top:8px;font-weight:600;color:var(--accent)';
            art.appendChild(lk);
          }
          day.appendChild(art);
        });
        days.appendChild(day);
      }
      var left = groups.length - shown;
      more.hidden = left <= 0;
      more.textContent = left === 1 ? T('Show older (1 more day)') : T('Show older ({n} more days)', { n: left });
    }
    function openArchive(from) {
      if (from) opener = from;
      curS = -1;
      if (!archive) {
        archive = el('div', 'nws-ar');
        var hd = el('div', 'nws-ar-hd'), t = el('p', 'nws-ar-t', 'All updates'), sub = el('p', 'nws-ar-s');
        t.id = 'nws-ar-t'; t.setAttribute('role', 'heading'); t.setAttribute('aria-level', '2');
        sub.setAttribute('data-noi18n', ''); sub.textContent = T('{n} updates', { n: list.length });
        hd.append(t, sub);
        var bd = el('div', 'nws-ar-body'); days = el('div', 'nws-days');
        var acts = el('div', 'nws-acts'); more = el('button', 'nws-more'); more.type = 'button';
        more.addEventListener('click', function () {
          var first = shown; drawMore();
          var h = days.children[first] && days.children[first].querySelector('h3');
          if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
        });
        acts.appendChild(more); bd.append(days, acts);
        archive.append(hd, bd, closeBtn());
        drawMore();
      }
      show(archive, 'nws-ar-t');
    }

    // The ads: partner banners under the block (see ADS).
    var outer = box, adEl = null;
    function tile(ad) {
      var t = el('a', 'nws-ad'); t.href = ad.href; t.target = '_blank'; t.rel = 'noopener sponsored';
      t.referrerPolicy = 'origin';  // the advertiser sees the site's name, never the page's address
      t.setAttribute('aria-label', ad.line ? T('{n}: {l} {b} (opens in a new tab)', { n: ad.name, l: T(ad.line), b: T(ad.button) }) : T('{n}. {b} (opens in a new tab)', { n: ad.name, b: T(ad.button) }));
      // theme (the default): the banner takes the page's own colours, so it follows Dark / Light and the seasonal looks
      // (the holiday look tints --panel and makes the Back Room's maroon blue). The partner's four colours are the
      // fallbacks, for a page without those variables. theme: false keeps the partner's colours as they are.
      if (ad.theme) {
        t.classList.add('nws-ad-th');
        t.style.setProperty('--ad-bg', 'var(--panel, ' + ad.bg + ')'); t.style.setProperty('--ad-ink', 'var(--ink, ' + ad.ink + ')');
        t.style.setProperty('--ad-btn', 'var(--br-a, var(--accent, ' + ad.btn + '))'); t.style.setProperty('--ad-bi', 'var(--br-a-ink, var(--accent-ink, ' + ad.btnInk + '))');
      } else { t.style.setProperty('--ad-bg', ad.bg); t.style.setProperty('--ad-ink', ad.ink); t.style.setProperty('--ad-btn', ad.btn); t.style.setProperty('--ad-bi', ad.btnInk); }
      var aIn = el('span', 'nws-ad-in'), aPic = el('span', 'nws-ad-pic'), aTx = el('span', 'nws-ad-tx'), aBtn = el('span', 'nws-ad-btn', ad.button), aGo = el('span', '', '\u2192');
      var drawn = function () { aPic.innerHTML = ARTS[ad.art] || AD_ART; };  // no picture (or it's missing): the drawing made in code
      if (ad.img) {
        var aIm = el('img'); aIm.alt = ad.alt; aIm.decoding = 'async'; aIm.addEventListener('error', drawn); aIm.src = BASE + ad.img;
        aPic.appendChild(aIm);
      } else drawn();
      aGo.setAttribute('aria-hidden', 'true'); aBtn.appendChild(aGo);
      // the name, with the part in `strong` (if any) in bold, like the partner's logo; plain text either way
      var aN = el('span', 'nws-ad-n'), si = ad.strong ? ad.name.indexOf(ad.strong) : -1;
      aN.setAttribute('data-noi18n', '');
      if (si >= 0) aN.append(ad.name.slice(0, si), el('b', '', ad.strong), ad.name.slice(si + ad.strong.length)); else aN.textContent = ad.name;
      aTx.append(aN);
      if (ad.line) aTx.appendChild(el('span', 'nws-ad-l', ad.line));
      aTx.appendChild(aBtn);
      aIn.append(aPic, aTx); t.appendChild(aIn);
      return t;
    }
    // The ad tiles: links under the block in a row that takes the block's place under the header (so the sign-in
    // nudge and everything else still sit under "news"). No ads: the block is the row, as before.
    if (ads.length) {
      adEl = el('div', 'nws-ads' + (ads.length > 1 ? ' two' : ''));
      ads.forEach(function (ad) { adEl.appendChild(tile(ad)); });
      var cols = el('div', 'nws-cols' + (ads.length > 1 ? ' two' : '')); cols.append(box, adEl);
      outer = el('div', 'nws-row'); outer.appendChild(cols);
    }
    outer.id = 'news';

    // Sit right under the header. party.js also inserts its panel right after the header, and may
    // run after this, so move back above it whenever something lands in between.
    function place() {
      var h = document.querySelector('header');
      if (h && h.parentNode && outer.previousElementSibling !== h) h.parentNode.insertBefore(outer, h.nextSibling);
    }
    place();
    if (window.MutationObserver) new MutationObserver(place).observe(head.parentNode, { childList: true });
    refit();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  (function waitLang(n) { if (window.BackRoomLang) { loadEs(); document.querySelectorAll('[data-nws-d]').forEach(drawDate); } else if (n < 100) setTimeout(function () { waitLang(n + 1); }, 100); })(0);
})();
