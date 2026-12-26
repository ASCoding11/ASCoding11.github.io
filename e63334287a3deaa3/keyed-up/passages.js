/*
 * Keyed Up: the passages. window.KUText in the browser, module.exports in node.
 *
 * An id is all that travels online, and it gives the same text on every machine:
 *   s:<index>      one of the sentences below. NEVER renumber, reorder or delete: add new ones at the end.
 *   w:<seed>:<len> common words made from the seed       n:<seed>:<len> numbers and symbols made from the seed
 * len is short | medium | long. kind is s | w | n (sentences | words | numbers also work).
 * get(id) gives '' for an id it doesn't know. Every passage is plain ASCII, our own words, and true where it states a fact.
 */
(function () {
'use strict';
const LENS = { short: [100, 150], medium: [200, 280], long: [380, 480] };

// ---------- the sentences. Their length class is worked out from how long they are. Add at the end only. ----------
const S = [
  // short
  "An octopus has three hearts and blue blood. It can also change color in a blink to hide on rocks, sand or coral.",
  "Sunlight takes about eight minutes to reach us, so you always see the Sun as it was a little while ago.",
  "My little brother built a rocket from a cereal box. It did not reach the Moon, but it did reach the top of the fridge.",
  "A butterfly can taste with its feet. When it lands on a leaf, it is already finding out what kind of plant it is.",
  "The goalkeeper dived the wrong way, fell over, and still stopped the ball with one boot. The crowd went wild.",
  "Press the keys gently and keep your eyes on the words. Speed comes later, after your fingers learn the way.",
  "The pancake flipped high in the air, spun twice, and stuck to the ceiling. Breakfast was going to be late.",
  "A giraffe has seven bones in its neck, the same number that you do. Each of its bones is just much longer.",
  "Our class hamster escaped on Monday. On Friday we found him asleep in a sneaker, looking very pleased.",
  "Ice floats because water takes up more room when it freezes. That is also why a full bottle can crack.",
  "The robot was asked to tidy the room. It put the socks in the freezer and the ice cream in the drawer.",
  "Hummingbirds can hover in one spot and even fly backwards. Their wings beat so fast that you can hear them hum.",
  "I told my dog a joke about a stick. He did not laugh, but he did ask me to throw it again and again.",
  "Bananas count as berries to a scientist who studies plants, but strawberries do not. Fruit can be sneaky.",
  "The last bus of the day was full of tubas. The band had won a prize and nobody wanted to carry one home.",
  "Saturn is less dense than water. If you could find a bathtub big enough, the planet would float in it.",
  "A penguin waddled into the library and asked for a book about flying. He said it was just for research.",
  "The first basketball hoops were peach baskets. After each score, somebody had to get the ball back out.",
  "Grandma's secret soup has carrots, beans, a pinch of pepper and one thing she will never ever tell us.",
  "An elephant is strong enough to push over a tree, yet it cannot jump. All four of its feet stay busy.",
  "The wizard sneezed during the spell, and now the castle has legs. It walks to the shops on Saturdays.",
  "Tennis balls are bright yellow so that people watching on television can follow them much more easily.",
  "Zip, zap, zoom! Five quick frogs jumped over the jam jars while a lazy fox just watched them from a box.",
  "A group of flamingos is called a flamboyance. Their pink color comes from the food that they like to eat.",
  "We planted one pumpkin seed by the back door. By October we had to climb over pumpkins to get inside.",
  "Owls cannot move their eyes around like we can, so they turn their heads very far to see all around.",
  "The chess match lasted so long that the players forgot whose turn it was, and then forgot who was who.",
  "Astronauts often eat tortillas instead of bread, because bread crumbs would float around the station.",
  "Every sock that goes into our washing machine comes out single. I think the other one moves far away.",
  "Koalas have fingerprints that look a lot like ours. Even an expert can find them hard to tell apart.",
  "The sandcastle had a moat, six towers and a flag made from a candy wrapper. Then the tide came to visit.",
  "Good typists rest their fingers on the home row and feel for the two little bumps on the F and J keys.",
  "My kite pulled so hard that I ran the whole length of the beach just to keep hold of the end of the string.",
  "A cat can sleep for well over twelve hours a day. Mine treats it as a serious job with no days off at all.",
  // medium
  "Venus is a strange place. It spins so slowly that one full turn takes longer than one whole trip around the Sun. It also spins the opposite way to most planets, so there the Sun would rise in the west and set in the east.",
  "The Great Red Spot on Jupiter is a giant storm that people have watched for well over a century. It is wider than our whole planet. Compared with that, a rainy school trip does not seem so bad after all.",
  "A man walked his dog through a field and came home covered in prickly burrs. Instead of just grumbling, he looked at them closely and saw tiny hooks. That idea later became the fastener we call Velcro.",
  "An engineer working near radar equipment noticed that the snack in his pocket had melted. He got curious, tried popcorn kernels next, and watched them pop. That surprise helped to create the microwave oven.",
  "The soccer final was tied with one minute left. Our smallest player slipped past two defenders, shut her eyes, and kicked as hard as she could. The ball hit the post, hit the keeper, and rolled slowly into the net.",
  "There is a rumor that our school cat can read. She sits on the newspaper, stares at the timetable and always knows when it is fish for lunch. Nobody has proved it yet, but nobody has proved that she can't.",
  "Honey bees can tell each other where to find flowers by dancing. A bee waggles in a line that shows the direction, and the length of the waggle shows how far to go. It is a whole map made out of nothing but movement.",
  "Sea otters float on their backs to eat and to rest. Some wrap themselves in strands of kelp so they do not drift away. They even have a loose pouch of skin under each arm where they can keep a favorite rock.",
  "A long time ago, most of the carrots that farmers grew were purple or yellow. Orange ones became popular later, and now they are so common that a purple carrot on your plate can look like some kind of trick.",
  "The fastest animal on land is the cheetah. It can go from standing still to highway speed in just a few seconds, using its long tail to steer. It cannot keep that up for long, so it has to choose the moment well.",
  "I decided to bake a cake without reading the recipe. I used salt instead of sugar, forgot the eggs, and set the oven to grill. The result was flat, black and very hard. Dad now uses it to hold the shed door open.",
  "Lightning can heat the air around it to temperatures several times hotter than the surface of the Sun. The air swells so suddenly that it makes a loud bang, and that bang is what we hear as a roll of thunder.",
  "An axolotl is a salamander that looks like it is always smiling. It has feathery gills around its head and an amazing talent: if it loses a leg, it can grow a new one, bones and all, in a matter of weeks or months.",
  "Sharks have been swimming in the sea for a very long time, longer than there have been trees on land. They have no bones at all. Their skeletons are made of cartilage, the same bendy stuff that shapes your ears.",
  "The museum guard swears that the dinosaur skeleton moves at night. Each morning it faces a new window, and once it was wearing a scarf. The director says it is the cleaners. The cleaners say they never go near it.",
  "Mars has a volcano called Olympus Mons that is more than twice as tall as Mount Everest. It is so wide that if you stood at the edge, the top would be hidden from you by the gentle curve of the planet.",
  "My team has a lucky mascot, a rubber duck called Captain. He has been to every match this season. We have lost most of them, but Captain still looks confident, and honestly that keeps the rest of us going.",
  "Before there were alarm clocks in every home, some towns had people whose job was to wake others up. They walked the streets early and tapped on bedroom windows with a long stick until someone woke and waved.",
  "The inventor of the sticky note did not set out to make one. A scientist created a weak glue that would not hold things firmly. Years later, a coworker used it to keep bookmarks from falling out of his book.",
  "The sleepy dragon guarding the mountain did not care about gold. His cave was full of cushions, blankets and hot water bottles. Brave knights who came to fight him usually ended up staying for a long nap.",
  "Male emperor penguins look after a single egg through the freezing winter by balancing it on their feet under a warm fold of skin. They huddle together and take turns standing on the cold outside edge of the group.",
  "We built a treehouse with a rope ladder, a bell and a strict list of rules. Rule one was that no grownups could enter. Rule two, added after it started to rain, was that grownups with snacks were very welcome.",
  "A marathon is a race of a little over forty-two kilometers. Many runners say the hardest part comes near the end, when their legs feel like wet sand and each water stop looks like a lovely place to lie down.",
  "Footprints left on the Moon could stay there for a very long time. There is no wind to blow the dust and no rain to wash it away. Only tiny space rocks and other very slow changes will ever wear them down.",
  "The Eiffel Tower is made of iron, and iron expands when it gets warm. On a hot summer day the tower can be several centimeters taller than on a cold winter one. It shrinks back again when the air cools.",
  "Our new teacher can write with both hands at once, juggle three board markers and name any bird from its song. We are fairly sure she is a secret agent. Why else would anyone know so much about ducks?",
  "A sloth moves so slowly that tiny green algae can grow in its fur. This helps it blend in with the leaves. It spends most of its life hanging upside down, eating, sleeping and not being in any hurry at all.",
  "The pirate captain had a map, a compass and a very bad sense of direction. After six weeks at sea, the crew found the treasure island at last. It turned out to be the very same one they had started from.",
  "If you look at a snowflake with a magnifying glass, you will often see six sides or six arms. That shape comes from the way water molecules join together as they freeze together high up in the clouds.",
  "The vending machine in the hall has a mind of its own. Ask it for water and it thinks for a while, hums, and drops a bag of pretzels. Kick it and it does nothing. Say please, and you might get your coin back.",
  "Dolphins use clicks to find their way. The sounds bounce off fish and rocks and come back as echoes, which tell the dolphin where things are, even in cloudy water. Bats do something similar in the dark.",
  "The story goes that a boy left a cup of sweet drink with a stick in it outside on a cold night. By morning it had frozen solid. Years later he began to sell the treat, and it grew into the ice pops that cool people down today.",
  "I joined the school orchestra to play the drums, but the only thing left was the triangle. I have practiced hard. On Friday I have just one note to play, right at the end, and I am already very nervous.",
  "The lighthouse keeper's parrot learned to shout \"fog\" whenever it saw steam. This was useful at sea but awkward at teatime, when every cup set off the alarm and half the village ran down to the harbor.",
  "Ants are tiny but mighty. Many kinds can carry loads far heavier than their own bodies, and they work together to move things that one could never shift alone. A dropped crumb can soon start a parade.",
  "Snails are not known for speed. A garden snail might take several hours to cross a tennis court. To be fair, it carries its whole house on its back and leaves a shiny path to help it find the way home.",
  "The science fair volcano was meant to give a gentle fizz. Someone doubled the baking soda, then doubled it again. The judges are fine, the gym floor has never been so clean, and we still won a ribbon.",
  "Paper was invented in China about two thousand years ago. Before that, people wrote on things like bamboo strips, silk, clay and animal skins, which were often heavy, very costly or very slow to prepare.",
  "Our bus driver sings on the way to school. He knows no real words, so he makes them up about whatever he can see: the red light, the lost glove, the man with the tall hat. Monday mornings are much better now.",
  "My neighbor keeps three hens called Waffle, Pickle and Susan. Waffle likes to sit in the watering can, Pickle chases the mail carrier and Susan lays one egg a day with a look that says you had better be grateful.",
  "The clock in our hall runs five minutes fast. Mom says it helps us leave on time. But we all know it is fast, so we all take away five minutes in our heads, and then we are late in exactly the same way as before.",
  "Some frogs can survive being partly frozen in winter. The wood frog stops breathing and its heart stops beating while ice forms in its body. When spring arrives it thaws out, takes a breath and hops away to find a pond.",
  // long
  "The night before the big race, the tortoise did something unexpected: he went to bed early. The hare stayed up telling everyone how easy it would be. In the morning the hare was yawning, the track was wet, and the tortoise had a new pair of shoes with excellent grip. He did not sprint. He simply never stopped. By lunchtime the whole meadow was cheering for him, and the hare was asking where he got the shoes.",
  "Building a good paper airplane takes patience. Start with a flat, clean sheet and make every fold sharp by running your thumbnail along it. Keep both wings the same size, or the plane will curl to one side. A gentle, level throw often works better than a hard one. If it dives, bend the back edges of the wings up a little. If it climbs and then stalls, flatten them again. Test, change one thing, and test once more.",
  "Imagine the history of the world squeezed into a single year. The Earth forms on the first of January. Simple life appears by spring, but for months very little seems to happen. Animals with shells show up in November. Dinosaurs arrive in the middle of December and are gone just after Christmas. People who look like us appear only late on the very last night. All of written history fits into the final minute.",
  "At the edge of town there is a shop that sells nothing but buttons. There are buttons shaped like stars, buttons as small as peas and buttons as wide as saucers. The owner knows where every single one lives. When I lost a button from my coat, she closed her eyes, climbed a ladder, opened the ninth drawer from the left and handed me its exact twin. Then she charged me ten cents and gave me a cup of cocoa for free.",
  "Deep in the ocean, where sunlight cannot reach, many animals make their own light. A fish may dangle a glowing lure in front of its mouth to tempt a snack closer. Some squid can puff out a cloud of sparkling goo to confuse a hunter and slip away. Tiny sea creatures flash when the water around them is disturbed, so on some warm nights the waves at the shore glow blue. It looks like magic, but it is chemistry.",
  "The school garden began with three broken pots and a packet of seeds that nobody could read. We watered them every day and argued about what they might be. Jo said sunflowers, Sam said radishes, and our teacher said we would have to wait and see. In June something tall and green appeared. In July it grew a head as big as a dinner plate. Jo has not stopped smiling since, and Sam says radishes are overrated anyway.",
  "A keyboard may seem simple, but each key is a small machine. Under a mechanical keycap sits a switch with a spring and a sliding stem. When you press down, two pieces of metal meet and the computer learns which key you chose. Some switches feel smooth, some give a little bump and some click loudly. People can spend hours choosing colors and sounds. Friends who sit nearby may prefer that you pick the quiet ones.",
  "Our camping trip started well. We found a flat spot by the river, put up the tent in only an hour and cooked beans over the stove. Then the sun went down and the noises began. There was a rustle, a snuffle and a long, low sigh right outside the door. Dad bravely took the flashlight and unzipped the flap. A very large, very friendly cow looked back at him, chewing the last of our bread with great enjoyment.",
  "The first people to fly in a hot air balloon had brave hearts, but they were not the first passengers. Before them, in France in 1783, a sheep, a duck and a rooster went up in a basket to find out whether the trip was safe. The three landed after a few minutes in good shape. Later that year two men rose over Paris and floated for more than twenty minutes, while crowds below stared up in complete amazement.",
  "If you want to get faster at typing, do not start by rushing. Sit up straight, let your wrists relax and rest your fingers on the home row. Look at the screen rather than your hands, even if it feels strange at first. Type each word smoothly and fix mistakes calmly. A short practice every day helps more than one long one each month. Before long you will notice that your fingers know the way without asking you.",
  "The mayor of Puddleton had a problem: ducks. They queued at the bakery, rode the bus without tickets and held loud meetings in the fountain at midnight. The town tried signs, but the ducks could not read. It tried a fence, but they had wings. At last a girl suggested building them a better pond with a snack bar. The ducks moved in at once. The mayor got a medal, and the girl got the job of choosing the snacks.",
  "Trees in a forest are more connected than they look. Under the soil, threads of fungus wrap around their roots and stretch out in a huge web. The fungus helps the tree gather water and minerals, and the tree pays with sugar made in its leaves. One handful of rich soil can hold a tangle of these threads that would measure many kilometers if you could lay it straight. A quiet walk in the woods passes over a busy city.",
  "Last winter our street lost power for a whole evening. At first everyone grumbled. Then someone lit candles, someone else found a pack of cards, and the family next door came over with a guitar that was missing a string. We made sandwiches in the dark and put far too much mustard on them. When the lights came back on, nobody moved for a moment. Then my little sister got up and switched them off again.",
  "Maglev trains do not roll along on wheels while they are at full speed. Powerful magnets lift the train a small distance above its track and also push it forward. With no wheels touching the rails, there is much less friction, so the ride can be very fast and surprisingly smooth. The air is still in the way, though, which is why these trains have long, pointed noses that slice through it like the bow of a boat.",
  "The detective studied the scene. One empty jar, a trail of crumbs and a single orange hair. \"Somebody has taken the last cookie,\" she said, \"and they left in a hurry.\" Her brother claimed he had been reading. Her mother claimed she had been working. The dog claimed nothing, but he had a crumb on his nose and could not meet her eye. The case was closed by four o'clock, and the dog was let off with a warning.",
  "Comets are sometimes called dirty snowballs. They are lumps of ice, dust and rock that travel around the Sun on long, stretched paths. Far out in space a comet is dark and quiet. As it comes closer to the warmth, some of its ice turns straight into gas and carries dust away with it. This makes a bright cloud and a tail that can stretch for millions of kilometers. The tail always points away from the Sun.",
  "I have been training my goldfish for the talent show. So far he can swim in a circle, ignore a small hoop and open his mouth at exactly the wrong time. My friend's rabbit can ride a skateboard, which I think is showing off. Still, the rules say that any pet may enter, and that points are given for charm. When my fish looks at the judges with his round, serious eyes, I believe that we are in with a real chance.",
  "Chocolate begins as seeds inside a large, tough pod that grows straight from the trunk of the cacao tree. Fresh from the pod, the seeds are wrapped in sweet white pulp and taste very bitter. Farmers leave them to ferment for several days and then dry them in the sun. Later the beans are roasted and ground into a thick paste. Sugar and often milk are added. It is a long journey for one small square.",
  "Grandpa says that when he was young, you had to wait for your favorite program to come on. If you missed it, that was that. Photos had to be sent away before you could see them, and half of them showed a thumb. Telephones were stuck to the wall, so private chats happened in the hallway while the whole family pretended not to listen. I asked him if it was boring. He said no, they were very good at waiting.",
  "The robot chef at the county fair could make two hundred burgers an hour. It flipped, stacked and wrapped them with perfect timing while people clapped. The trouble began when a child asked for no pickles. The robot stopped. It blinked. It took every pickle out of every burger it had made that day, lined them up by size along the counter and then politely asked whether anyone would like a salad instead.",
];

// ---------- common words: everyday English, safe for school ----------
const W = ('about above across act add after again age air all almost alone along also always among animal another answer any ' +
  'appear apple area arm around art ask away baby back bag ball band bank base bath beach bear beat bed been before began begin ' +
  'behind being below best better between big bird bit black blue board boat body book born both bottom box boy branch bread break ' +
  'bright bring brother brown build busy but buy cake call came camp can car card care carry case cat catch cause cell center chair ' +
  'chance change chart check child choose circle city class clean clear climb clock close cloud coat cold color come common cook cool ' +
  'copy corner cost could count country course cover cow crowd cry cup cut dance dark day deal dear decide deep desk did differ dinner ' +
  'direct doctor does dog done door double down draw dream dress drink drive drop dry duck during each ear early earth ease east eat edge ' +
  'egg eight either else empty end enjoy enough enter even evening ever every exact example except eye face fact fair fall family fan far ' +
  'farm fast father favor feed feel feet fell felt few field figure fill film final find fine finger finish fire first fish fit five flat ' +
  'floor flow flower fly follow food foot for force forest forget form forward found four free fresh friend frog from front fruit full fun ' +
  'game garden gate gave get gift girl give glad glass goat gold gone good got grass gray great green grew ground group grow guess guide ' +
  'hair half hall hand happen happy hard has hat have head hear heard heart heat heavy help her here high hill him his hold hole holiday ' +
  'home hope horse hot hour house how huge hundred hunt hurry idea inch include indeed inside instead interest into island its job join ' +
  'joy jump just keep kept key kind king kitchen knew know lady lake land language large last late laugh law lay lead leaf learn least ' +
  'leave left leg lemon length less lesson let letter level library lie life lift light like line lion lip list listen little live load ' +
  'local long look lose lot loud love low luck lunch machine made mail main major make man many map mark market match matter may mean ' +
  'measure meat meet melody memory men metal method middle might mile milk mind mine minute miss mix model modern moment money month ' +
  'moon more morning most mother motion mountain mouse mouth move much music must name nation nature near neck need neighbor nest never ' +
  'new next nice night nine noise noon nor north nose note nothing notice now number object ocean off offer office often old once one ' +
  'only open orange order other our out outside over own page paint pair paper parent park part party pass past path pattern pay pen ' +
  'people perhaps period person pick picture piece pilot pink place plain plan plane planet plant plate play please plenty plus pocket ' +
  'point pond pool popular position possible post pound power practice prepare present pretty print prize problem produce proper proud ' +
  'prove provide pull push put quart question quick quiet quite race radio rain raise ran range rather reach read ready real reason ' +
  'record red remember repeat reply report rest result return rice rich ride right ring rise river road rock roll roof room root rope ' +
  'rose round row rule run safe said sail salt same sand sat save saw say scale school science score sea search season seat second see ' +
  'seed seem self sell send sense sentence serve set settle seven several shape share sharp she sheep sheet shell shine ship shirt shoe ' +
  'shop shore short should shoulder shout show side sight sign silent silver similar simple since sing single sister sit six size skill ' +
  'skin sky sleep slow small smell smile snow soap soft soil some son song soon sound soup south space speak special speed spell spend ' +
  'spoke spoon sport spot spread spring square stand star start state station stay steam steel step stick still stone stood stop store ' +
  'storm story straight strange stream street stretch string strong student study subject such sudden sugar suggest suit summer sun supply ' +
  'sure surface surprise swim symbol system table tail take talk tall taste teach team tell ten term test than thank that the their them ' +
  'then there these they thick thin thing think third this those though thought thousand three through throw thus tie time tiny tire today ' +
  'together told tone too took tool top total touch toward town track trade train travel tree triangle trip trouble truck true try tube ' +
  'turn twenty two type uncle under unit until upon use usual valley value very view village visit voice vowel wait walk wall want warm ' +
  'was wash watch water wave way wear weather week weight welcome well went were west what wheel when where whether which while white who ' +
  'whole whose why wide wild will win wind window wing winter wire wise wish with within without woman wonder wood word work world would ' +
  'write wrong yard year yellow yes yesterday yet you young your').split(' ');

// ---------- the same seed gives the same text everywhere: integer maths only ----------
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const one = (r, list) => list[Math.floor(r() * list.length)];

function words(r, len) {
  const [min, max] = LENS[len], target = min + 6 + Math.floor(r() * (max - min - 16));
  let text = '', last = '';
  while (text.length < target) {
    const w = one(r, W);
    if (w === last) continue;
    text += (text ? ' ' : '') + w;
    last = w;
  }
  return text;
}

// ---------- numbers and symbols: short everyday lines ----------
const money = (cents) => '$' + Math.floor(cents / 100) + '.' + String(cents % 100).padStart(2, '0');
const clock = (r) => int(r, 1, 12) + ':' + String(int(r, 0, 11) * 5).padStart(2, '0');
const NAMES = ['Ava', 'Ben', 'Cleo', 'Dev', 'Eli', 'Fern', 'Gus', 'Hana', 'Ivy', 'Jay', 'Kit', 'Leo', 'Mia', 'Noor', 'Omar', 'Pia', 'Raj', 'Sam', 'Tess', 'Zoe'];
const LINES = [
  (r) => 'Bus ' + int(r, 2, 98) + ' leaves at ' + clock(r) + '.',
  (r) => 'Room ' + int(r, 101, 499) + ' is on floor ' + int(r, 1, 4) + '.',
  (r) => { const p = int(r, 3, 19) * 25; return 'Apples: ' + int(r, 2, 9) + ' for ' + money(p) + ' (ripe).'; },
  (r) => 'Sale! ' + int(r, 2, 14) * 5 + '% off all hats & scarves.',
  (r) => { const a = int(r, 12, 89), b = int(r, 12, 89); return a + ' + ' + b + ' = ' + (a + b) + '.'; },
  (r) => { const a = int(r, 3, 12), b = int(r, 3, 12); return a + ' x ' + b + ' = ' + a * b + '.'; },
  (r) => 'Score: ' + int(r, 0, 9) + '-' + int(r, 0, 9) + ' at half-time.',
  (r) => 'Locker #' + int(r, 10, 999) + ', code ' + int(r, 10, 99) + '-' + int(r, 10, 99) + '-' + int(r, 10, 99) + '.',
  (r) => 'Meet ' + one(r, NAMES) + ' at ' + clock(r) + ' (gate ' + int(r, 1, 30) + ').',
  (r) => { const p = int(r, 8, 60) * 25, n = int(r, 2, 6); return n + ' tickets at ' + money(p) + ' = ' + money(n * p) + '.'; },
  (r) => 'Bake at ' + int(r, 32, 44) * 5 + ' C for ' + int(r, 3, 9) * 5 + ' minutes.',
  (r) => 'Page ' + int(r, 12, 380) + ', questions ' + int(r, 1, 4) + '-' + int(r, 5, 12) + '.',
  (r) => one(r, NAMES) + ' ran ' + int(r, 2, 9) + '.' + int(r, 0, 9) + ' km in ' + int(r, 14, 55) + ' min.',
  (r) => 'Box A: ' + int(r, 12, 96) + ' pens; Box B: ' + int(r, 12, 96) + ' rulers.',
  (r) => 'Wi-Fi: Library_' + int(r, 2, 9) + ' (floor ' + int(r, 1, 3) + ').',
  (r) => 'The team scored ' + int(r, 41, 99) + ' points (' + int(r, 2, 12) + ' more!).',
  (r) => 'Open ' + int(r, 7, 10) + 'am-' + int(r, 3, 9) + 'pm, Mon-Sat.',
  (r) => 'Email: team' + int(r, 2, 88) + '@example.com',
  (r) => { const c = int(r, 2, 19) * 25; return 'Change from $5.00: ' + money(500 - c) + '.'; },
  (r) => 'Seat ' + int(r, 1, 40) + one(r, ['A', 'B', 'C', 'D']) + ', row ' + int(r, 1, 30) + '.',
  (r) => 'Water the plants every ' + int(r, 2, 6) + ' days.',
  (r) => '{red: ' + int(r, 2, 40) + ', blue: ' + int(r, 2, 40) + '} marbles [approx.]',
];
function numbers(r, len) {
  const [min, max] = LENS[len];
  let text = '';
  const used = [];
  for (let k = 0; k < 500 && text.length < min; k++) {
    const i = Math.floor(r() * LINES.length);
    if (used.indexOf(i) >= 0 && used.length < LINES.length) continue;
    const line = LINES[i](r), add = (text ? ' ' : '') + line;
    if (text.length + add.length > max) continue;
    text += add;
    used.push(i);
  }
  return text;
}

// ---------- ids ----------
const KINDS = { s: 's', sentences: 's', sentence: 's', w: 'w', words: 'w', common: 'w', n: 'n', numbers: 'n', symbols: 'n' };
const SIZES = { short: 'short', medium: 'medium', long: 'long', s: 'short', m: 'medium', l: 'long', 0: 'short', 1: 'medium', 2: 'long' };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
const sizeOf = (t) => t.length <= 175 ? 'short' : t.length <= 330 ? 'medium' : 'long';

function get(id) {
  const m = /^(?:s:(\d{1,4})|([wn]):(\d{1,10}):([a-z]+))$/.exec(typeof id === 'string' ? id : '');
  if (!m) return '';
  if (m[1] !== undefined) return S[+m[1]] || '';
  const len = own(SIZES, m[4]);
  if (!len) return '';
  return (m[2] === 'w' ? words : numbers)(rng(+m[3]), len);
}

function pick(kind, len, avoidIds, rnd) {
  const k = own(KINDS, String(kind)) || 's', l = own(SIZES, String(len)) || 'short', r = typeof rnd === 'function' ? rnd : Math.random;
  const avoid = new Set(avoidIds || []);
  const roll = () => Math.min(0.999999999, Math.max(0, +r() || 0));
  if (k !== 's') {
    let id;
    for (let i = 0; i < 9; i++) { id = k + ':' + Math.floor(roll() * 1e9) + ':' + l; if (!avoid.has(id)) break; }
    return id;
  }
  const all = [];
  for (let i = 0; i < S.length; i++) if (sizeOf(S[i]) === l) all.push('s:' + i);
  let left = all.filter((id) => !avoid.has(id));
  if (!left.length) left = all;
  return left[Math.floor(roll() * left.length)];
}

const api = { get, pick, LENS, count: S.length, WORDS: W };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.KUText = api;
})();
