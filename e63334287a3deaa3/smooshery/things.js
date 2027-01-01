/* Smooshery: everything that can be made, and how.
   One line each:  id | name | group | line for the book | recipes (a+b, either way round)
   - A thing's place in this list is its number in saved games. Add new things at the END and never reorder or remove one.
   - One pair makes one thing. tests/things.test.js checks that, and that all of it can be reached from the four starters.
   - Every thing needs a picture in art.js and its Spanish in es.js. */
window.SMOOSH = (() => {
const LIST = `
water | Water | nature | Wet, and proud of it. |
fire | Fire | nature | Warm company. Terrible house guest. |
dirt | Dirt | nature | Everything ends up here sooner or later. |
wind | Wind | nature | Air in a hurry. |
pond | Pond | nature | A sea for beginners. | water+water
sea | Sea | nature | Salty, deep and full of secrets. | pond+pond pond+water wave+water wave+pond
hill | Hill | nature | A mountain that stopped trying. | dirt+dirt
mountain | Mountain | nature | Hill, the extended edition. | hill+hill hill+dirt
bonfire | Bonfire | nature | Fire with friends round it. | fire+fire wood+fire
storm | Storm | nature | The sky in a bad mood. | wind+wind cloud+wind rain+wind
mud | Mud | nature | Best enjoyed in boots. | water+dirt pond+dirt
steam | Steam | nature | Water that lost its temper. | water+fire sea+fire pond+fire
dust | Dust | nature | It was here before you cleaned. | wind+dirt dirt+storm
smoke | Smoke | nature | Somebody burned the toast. | fire+wind bonfire+wind
wave | Wave | nature | The sea saying hello. | water+wind sea+wind pond+wind
lava | Lava | nature | The floor, if you ask any kid. | fire+dirt stone+fire
stone | Stone | nature | Very patient. | lava+water lava+wind lava+sea lava+pond
sand | Sand | nature | Will be in your shoes for a year. | stone+wind stone+wave stone+sea dust+stone
cloud | Cloud | nature | Looks like a rabbit. No, a boat. | steam+wind sky+steam steam+steam
sky | Sky | nature | The biggest ceiling there is. | mountain+wind hill+wind cloud+cloud
rain | Rain | nature | Cancels picnics. | cloud+water sky+water cloud+sea
sun | Sun | nature | Do not stare. | sky+fire sky+bonfire sky+lava
moon | Moon | nature | The night shift. | sky+stone night+stone
night | Night | nature | Same place, lights off. | moon+sky sky+charcoal
star | Star | nature | A sun that is running late. | night+fire night+sun space+fire space+sun
eclipse | Eclipse | nature | The moon takes a turn in front. | sun+moon
space | Space | nature | Mostly parking. | night+sky star+star star+sky
planet | Planet | nature | A hill that went all the way round. | space+dirt space+stone space+hill space+mountain
blackhole | Black Hole | nature | Ate the rest of this sentence. | space+space star+space
lightning | Lightning | nature | The sky's camera flash. | storm+storm storm+fire storm+sky storm+cloud
rainbow | Rainbow | nature | Sun and rain shaking hands. | rain+sun
snow | Snow | nature | School might be cancelled. | rain+mountain cloud+mountain rain+ice
ice | Ice | nature | Water, paused. | snow+water snow+snow snow+pond snow+wind
desert | Desert | nature | A beach that forgot the sea. | sand+sand sand+sun dirt+sun
volcano | Volcano | nature | A mountain with hiccups. | lava+hill lava+mountain fire+mountain
island | Island | nature | A hill with a moat. | sea+dirt sea+hill sea+volcano sea+mountain
beach | Beach | nature | Where the land goes paddling. | sea+sand sea+desert wave+dirt
river | River | nature | Water with somewhere to be. | water+hill water+mountain rain+hill
waterfall | Waterfall | nature | A river that did not look down. | river+hill river+mountain river+river
geyser | Geyser | nature | The ground sneezes. | steam+dirt steam+hill lava+mud steam+stone
tornado | Tornado | nature | Wind doing a twirl. | storm+wind storm+dust storm+farm wind+dust
oasis | Oasis | nature | Worth the walk. | desert+water desert+pond desert+rain
clay | Clay | stuff | What this whole game is made of. | mud+sand mud+stone mud+mud
brick | Brick | stuff | One alone is a doorstop. | mud+fire mud+sun mud+bonfire
pot | Pot | stuff | Holds soup, flowers and spare keys. | clay+fire clay+bonfire clay+sun clay+wheel
glass | Glass | stuff | Sand with nothing to hide. | sand+fire sand+bonfire sand+lava sand+lightning
metal | Metal | stuff | Stone after a workout. | stone+bonfire stone+oven stone+volcano
charcoal | Charcoal | stuff | A tree's goth phase. | tree+fire tree+bonfire wood+bonfire
diamond | Diamond | stuff | Charcoal that handled the pressure. | charcoal+mountain charcoal+stone charcoal+planet
gold | Gold | stuff | Shiny enough to cause trouble. | metal+sun metal+rainbow rainbow+pot metal+magic
wood | Wood | stuff | Tree, lightly rearranged. | tree+tool tree+storm tree+wind tree+lightning tree+tornado tree+person
paper | Paper | stuff | Flat wood. | wood+water wood+rain wood+mud
sprout | Sprout | plants | A tree, eventually. Give it a minute. | rain+dirt life+dirt life+rain
grass | Grass | plants | Keep off. Or don't. | sprout+dirt sprout+hill sprout+sprout sprout+mud
tree | Tree | plants | A stick that believed in itself. | sprout+water sprout+rain sprout+pond sprout+sea
forest | Forest | plants | Trees having a meeting. | tree+tree tree+dirt tree+hill tree+grass
flower | Flower | plants | Shows off for bees. | sprout+sun grass+sun sprout+rainbow sprout+love
garden | Garden | plants | Flowers with a schedule. | flower+flower flower+dirt flower+grass flower+house
cactus | Cactus | plants | Not a hugger. | sprout+desert sprout+sand tree+desert flower+desert
palm | Palm Tree | plants | A tree on vacation. | beach+tree island+tree beach+sprout island+sprout
mushroom | Mushroom | plants | Popped up overnight. | sprout+night forest+rain forest+night tree+night
wheat | Wheat | plants | Bread, before the paperwork. | field+sprout field+rain field+sun field+grass
apple | Apple | plants | One a day, they say. | tree+sun tree+flower tree+garden tree+farm
pumpkin | Pumpkin | plants | Waits all year for October. | garden+rain field+flower garden+sun garden+farm
carrot | Carrot | plants | Half vegetable, half snowman nose. | garden+dirt field+dirt garden+hill
corn | Corn | plants | It is all ears. | field+gold wheat+gold farm+sprout wheat+sprout
life | Life | animals | Nobody is sure how this one works. | lightning+sea lightning+pond lightning+mud lightning+clay
worm | Worm | animals | No left, no right, no worries. | life+mud
fish | Fish | animals | Has never once been thirsty. | life+sea life+water life+river life+wave
frog | Frog | animals | Ninety percent legs. | life+pond fish+grass fish+mud
bird | Bird | animals | Wakes up at five. Tells everyone. | life+sky life+wind life+cloud
egg | Egg | animals | Came first. Probably. | life+life bird+bird chicken+chicken turtle+turtle bird+tree
chicken | Chicken | animals | Crosses roads professionally. | egg+life bird+farm bird+field egg+farm
owl | Owl | animals | Stays up late to look clever. | bird+night bird+forest bird+book bird+moon
turtle | Turtle | animals | Never has to pack. | life+island lizard+stone lizard+pond lizard+house
snail | Snail | animals | On its way. | life+stone worm+stone worm+house
lizard | Lizard | animals | Sunbathes for a living. | life+sand life+desert
crab | Crab | animals | Only goes sideways. Refuses to explain. | life+beach
bee | Bee | animals | Small, busy and dressed for work. | life+flower life+garden
butterfly | Butterfly | animals | A worm with a glow-up. | worm+flower worm+rainbow worm+garden worm+sky
wolf | Wolf | animals | Sings to the moon. The moon never sings back. | life+forest dog+forest
dog | Dog | animals | Thinks you are great. | wolf+person wolf+house wolf+bonfire wolf+love wolf+farm
cat | Cat | animals | Allows you to live with it. | life+house
monkey | Monkey | animals | Your cousin, with better balance. | life+tree life+palm
rabbit | Rabbit | animals | Here one hop, gone the next. | life+hill life+carrot
cow | Cow | animals | Moo, mostly. | life+grass
horse | Horse | animals | Nature's first sports car. | life+field cow+wind
pig | Pig | animals | Mud is a skincare routine. | life+farm cow+mud horse+mud
goat | Goat | animals | Has eaten a hat. | life+mountain cow+mountain cow+hill
sheep | Sheep | animals | A cloud with legs. | goat+cloud goat+farm cow+cloud goat+snow
bear | Bear | animals | Naps through winter like a pro. | wolf+mountain forest+honey wolf+honey dog+honey
bat | Bat | animals | Sleeps upside down on purpose. | life+night
penguin | Penguin | animals | Always dressed for a wedding. | life+ice life+snow bird+ice bird+snow
whale | Whale | animals | The sea has to make room. | fish+sea fish+hill fish+mountain fish+island
shark | Shark | animals | Just wants to chat. With teeth. | fish+wolf fish+storm
octopus | Octopus | animals | Eight arms and no chores done. | worm+sea worm+fish worm+wave worm+pond
jellyfish | Jellyfish | animals | No brain, no bones, no problem. | ghost+sea ghost+fish fish+umbrella fish+lightning
swordfish | Swordfish | animals | Takes its name very seriously. | fish+sword fish+knight
catfish | Catfish | animals | Chases itself. | cat+fish cat+sea cat+pond
crocodile | Crocodile | animals | A log with opinions. | lizard+river lizard+water lizard+sea lizard+wood
hedgehog | Hedgehog | animals | A cactus that wanted to travel. | life+cactus rabbit+cactus
dinosaur | Dinosaur | animals | Huge. Tiny arms. Don't mention it. | lizard+mountain lizard+volcano lizard+hill egg+lizard fossil+life
fossil | Fossil | animals | A dinosaur's last selfie. | dinosaur+stone dinosaur+dirt dinosaur+space dinosaur+planet fish+stone dinosaur+sand
person | Person | people | Reads descriptions in games. | life+clay monkey+tool monkey+fire monkey+house
love | Love | people | Soft in the middle. | person+person dog+person cat+person
robot | Robot | people | Beep. That means hi. | life+metal life+computer life+battery
knight | Knight | people | Brave. Clanks when walking. | person+sword person+metal person+castle horse+sword
pirate | Pirate | people | Arr you reading this? | person+boat boat+sword boat+knight person+treasure
astronaut | Astronaut | people | Commutes straight up. | person+rocket person+space person+planet
surfer | Surfer | people | Falls in the sea, but with style. | person+wave skateboard+wave skateboard+sea person+beach
snowman | Snowman | people | Hates spring. | snow+person snow+carrot snow+love
field | Field | places | Dirt in neat lines. | dirt+tool grass+tool person+grass person+dirt
house | House | places | Where your other sock is. | brick+brick wood+wood wood+brick person+wood person+brick
farm | Farm | places | Up before the chickens. | house+field person+field house+cow house+pig house+wheat
village | Village | places | Everybody knows your business. | house+house farm+farm farm+house
city | City | places | Honk. | village+village village+house village+bulb village+car village+metal
castle | Castle | places | A house that is expecting trouble. | house+stone house+knight house+crown brick+stone house+mountain
sandcastle | Sandcastle | places | Move-in ready until high tide. | sand+castle sand+house beach+castle beach+tool beach+house
igloo | Igloo | places | The coziest fridge. | ice+house snow+house ice+ice snow+brick ice+brick ice+person
treehouse | Treehouse | places | No grown-ups. See sign. | tree+house forest+house
lighthouse | Lighthouse | places | A very tall night light. | house+sea sea+bulb house+wave island+bulb house+island
school | School | places | Learning, with a bell. | house+book village+book house+pencil city+book
windmill | Windmill | places | Waves at everyone. | wind+house wind+farm wheel+wind wheel+house
bridge | Bridge | places | Gets over it. | river+stone river+brick river+metal river+city river+person
tool | Hammer | things | Makes everything look like a nail. | wood+stone person+stone wood+metal
wheel | Wheel | things | We have been going round in circles ever since. | tool+wood tool+stone wood+hill
boat | Boat | things | Wood that refuses to sink. | wood+sea wood+pond wood+river wood+wave
submarine | Submarine | things | A boat that meant to sink. | boat+fish metal+sea boat+whale boat+metal
bike | Bike | things | Two wheels and one promise about the brakes. | wheel+wheel wheel+person
skateboard | Skateboard | things | Scraped knees sold separately. | wheel+wood bike+wood
car | Car | things | Are we there yet? | wheel+metal bike+metal wheel+battery bike+fire horse+metal
train | Train | things | Right on time, give or take an hour. | car+car steam+metal steam+wheel car+steam
coaster | Roller Coaster | things | Paying to scream. | train+hill train+mountain car+mountain train+wave
plane | Plane | things | The tiny window is the best bit. | metal+bird car+sky metal+sky metal+wind car+bird metal+cloud
balloon | Hot Air Balloon | things | Steers by hoping. | boat+sky boat+cloud kite+fire kite+bonfire
rocket | Rocket | things | For when stairs are not enough. | plane+space plane+fire metal+space plane+star plane+moon
battery | Battery | things | Bottled lightning. Never the right size. | lightning+metal lightning+pot
bulb | Light Bulb | things | Appears when you have an idea. | glass+lightning glass+battery candle+lightning candle+battery
computer | Computer | things | Have you tried turning it off and on? | battery+book battery+metal robot+glass bulb+metal robot+book
videogame | Video Game | things | Just one more level. | computer+person computer+sword computer+alien computer+dragon
hourglass | Hourglass | things | A beach with a deadline. | glass+sand glass+desert glass+beach
telescope | Telescope | things | For nosy neighbours of the moon. | glass+sky glass+star glass+space glass+moon glass+night glass+planet
glasses | Glasses | things | On top of your head. You are welcome. | glass+glass glass+person glass+owl
aquarium | Aquarium | things | Fish television. | glass+fish glass+sea glass+pond glass+whale glass+shark
snowglobe | Snow Globe | things | Shake for weather. | glass+snow glass+snowman glass+ice glass+igloo
candle | Candle | things | Smells like "fresh linen". | honey+fire bee+fire honey+bonfire
book | Book | things | A movie you run in your own head. | paper+paper paper+wood paper+wizard
pencil | Pencil | things | Chewed at one end. | wood+charcoal tool+charcoal
drawing | Drawing | things | It is a horse. Obviously. | pencil+paper paper+charcoal paper+rainbow pencil+person
kite | Kite | things | A leash for the wind. | paper+wind paper+sky paper+storm
homework | Homework | things | Due tomorrow. | school+paper school+pencil school+book book+pencil school+night
excuse | The Excuse | things | The dog really did eat it. | dog+homework homework+fire homework+wind
umbrella | Umbrella | things | Left on a bus somewhere. | rain+person rain+tool rain+house rain+metal
flute | Flute | things | Blow here. | wood+wind wood+bird wood+smoke
music | Music | things | Now it is stuck in your head. | flute+person flute+flute flute+bird guitar+person flute+wind
guitar | Guitar | things | Knows exactly three chords. | wood+music music+tool music+lightning
sword | Sword | things | Pointy end goes that way. | metal+tool metal+fire metal+bonfire
crown | Crown | things | Heavier than it looks. | gold+person gold+castle gold+knight
ring | Ring | things | Comes with a big question. | gold+diamond gold+love diamond+person diamond+love
treasure | Treasure | things | X marks the spot. | pirate+island pirate+gold gold+gold gold+island pirate+beach gold+beach
fireworks | Fireworks | things | Loud flowers. | rainbow+fire rocket+city rocket+rainbow rocket+night star+fire rainbow+bonfire
oven | Oven | food | Dragon in a box. | brick+fire brick+bonfire house+fire
honey | Honey | food | Made by hand. Well, by bee. | bee+flower bee+bee bee+garden bee+tree
flour | Flour | food | Gets on everything, especially you. | wheat+stone wheat+windmill wheat+wind wheat+tool
dough | Dough | food | Another thing worth smooshing. | flour+water flour+rain flour+sea
bread | Bread | food | The ends are the best part. | dough+fire dough+oven dough+bonfire dough+sun
sandwich | Sandwich | food | Lunch with handles. | bread+bread bread+cheese bread+pig bread+carrot
burger | Burger | food | Needs two hands and a napkin. | bread+cow cow+fire cow+bonfire cow+oven
hotdog | Hot Dog | food | Not an actual dog. We checked. | dog+fire dog+bread dog+bonfire dog+sun dog+oven
milk | Milk | food | Instant moustache. | cow+person cow+tool cow+farm cow+water goat+person
cheese | Cheese | food | Milk that got interesting. | milk+moon milk+sun milk+tool milk+night
pizza | Pizza | food | Even the cold one is good. | dough+cheese oven+cheese cheese+wheel
icecream | Ice Cream | food | Eat fast. | milk+ice milk+snow milk+snowman
cake | Cake | food | There is always room. | dough+honey dough+milk flour+egg flour+milk bread+candy dough+candy dough+love
birthday | Birthday Cake | food | Make a wish. Don't say it out loud. | cake+candle cake+fire cake+person
pie | Pie | food | Cooling on a windowsill. | dough+apple dough+pumpkin bread+apple oven+apple
donut | Donut | food | Somebody took the middle. | dough+wheel dough+ring bread+wheel
friedegg | Fried Egg | food | Sunny side up. | egg+fire egg+bonfire egg+oven egg+sun
popcorn | Popcorn | food | Gone before the movie starts. | corn+fire corn+bonfire corn+oven corn+lightning
soup | Soup | food | A hug in a bowl. | pot+water pot+carrot pot+chicken pot+fish mushroom+water pot+rain
candy | Candy | food | Dinner is in an hour. | honey+rainbow honey+ice jack+person honey+pot honey+person
smores | S'mores | food | Sticky until Thursday. | candy+bonfire candy+fire honey+bread
gingerbread | Gingerbread Man | food | Run, run, as fast as you can. | dough+person dough+life bread+person
magic | Magic | magic | Nothing up this sleeve. | star+rainbow rainbow+diamond rainbow+night rainbow+moon rainbow+space
wand | Wand | magic | Swish responsibly. | magic+wood magic+tool star+wood star+tool
wizard | Wizard | magic | The beard does most of the work. | magic+person wand+person magic+owl
potion | Potion | magic | Smells purple. | magic+water magic+pot pot+mushroom wizard+pot magic+glass wizard+water
fairy | Fairy | magic | Pays cash for teeth. | magic+butterfly butterfly+person magic+flower magic+garden
mermaid | Mermaid | magic | Combs hair with a fork. | person+fish person+sea magic+fish magic+sea
frogprince | Frog Prince | magic | One kiss later and still mostly frog. | frog+crown frog+magic frog+love frog+castle
unicorn | Unicorn | magic | A horse with a point. | horse+rainbow horse+magic horse+star
dragon | Dragon | magic | A lizard with a temper and a hobby. | lizard+fire lizard+lava lizard+magic dinosaur+fire dinosaur+magic egg+lava
phoenix | Phoenix | magic | Takes "fresh start" very literally. | bird+fire bird+lava bird+bonfire bird+magic bird+sun
ghost | Ghost | magic | Forgot its keys, walks through walls. | life+smoke person+smoke night+smoke
haunted | Haunted House | magic | Great price. Suspiciously great. | house+ghost house+night house+bat castle+ghost
vampire | Vampire | magic | Never in the group photo. | bat+person bat+castle bat+magic
werewolf | Werewolf | magic | Bad hair night. | wolf+moon person+moon dog+moon wolf+magic
dream | Dream | magic | You had it a second ago. | person+night sheep+sheep sheep+night person+cloud sheep+person
xmastree | Christmas Tree | magic | The cat is already planning something. | tree+star tree+bulb tree+candle tree+snow
jack | Jack-o'-Lantern | magic | All grin, no brains. | pumpkin+candle pumpkin+fire pumpkin+ghost pumpkin+tool
gnome | Garden Gnome | magic | Blinks when you look away. | garden+person garden+wizard garden+clay garden+stone
alien | Alien | magic | Came all this way for Wi-Fi. | life+space life+planet life+moon life+star
ufo | UFO | magic | Parked over the cornfield again. | alien+metal alien+plane alien+rocket alien+sky alien+car
`;
const GROUPS = [['nature','Nature'],['stuff','Stuff'],['plants','Plants'],['animals','Animals'],['people','People'],['places','Places'],['things','Things'],['food','Food'],['magic','Magic']];
const START = ['water','fire','dirt','wind'];
const items = [], by = {}, recipes = {};
const key = (a, b) => a < b ? a + '+' + b : b + '+' + a;
LIST.trim().split('\n').forEach((line, n) => {
  const [id, name, group, about, how] = line.split('|').map(s => s.trim());
  const it = { id, n, name, group, about, ways: (how || '').split(/\s+/).filter(Boolean).map(p => p.split('+')), uses: [] };
  items.push(it); by[id] = it;
});
for (const it of items) for (const [a, b] of it.ways) { recipes[key(a, b)] = it.id; for (const x of new Set([a, b])) if (by[x]) by[x].uses.push([a, b, it.id]); }
return { items, by, recipes, key, GROUPS, START, mix: (a, b) => recipes[key(a, b)] || null };
})();
