# explore

`explore/` · [All notes](../../README.md)

**Explore**, real places in 3D to walk or fly around in the browser (December 2026, owner request: "hyper realistic
3D places where you can visit and explore. Start with Princetons Campus and then do Chicagos and other real
monuments"). `explore/index.html` lists the places, one card each; every place is a folder with its own page. Open
so far: `princeton/`, `chicago/` (the University of Chicago), `national-mall/` (the west end of the Mall in
Washington, with the Tidal Basin), `statue-of-liberty/` (all of Liberty Island, up to the crown and the torch, with
New York round it), `eiffel-tower/` (the tower up to the open deck, from the military school across the Seine to the
Trocadéro, with Paris out to the horizon), `giza/` (the pyramids of Giza: the whole plateau, the inside of the Great
Pyramid, the Sphinx, and Cairo out to the horizon), `taj-mahal/` (the Taj Mahal: the whole walled garden from the
bazaar gate to the river, the inside of the tomb and the mosque, the Moonlight Garden across the water, and Agra out
to the horizon) and `colosseum/` (the Colosseum: every ring and arch as it stands today, the tunnels under the
arena, the top terrace, the arches of Constantine and Titus, the Temple of Venus and Roma, the Basilica of Maxentius
and the upper end of the Forum, and Rome out to the horizon). No account, no Firebase, no ads; three.js r187 from
`lib/three/r187/`, nothing else from outside.

**What a visitor gets:** walking (W A S D or a stick for the left thumb, mouse or right thumb to look, a game
controller too), flying (F), a map to jump about on, a card with the story of each sight as they come near (found
sights are counted), a tour that flies from sight to sight, the hour and the season, a photo button, footsteps,
birds and a bell.

**Saved in the browser only:** `explore:set` (detail, turning speed, sway, sound, width of view) and
`explore:<place>` (sights found, where they were). **What is real:** the outlines, walks, lawns and names are from
OpenStreetMap through Overture Maps, and the ground, every building's height and roof and every tree's place, height
and width are from the US Geological Survey's laser survey (in the United States; for Paris, Giza, Agra and Rome see
below). Keep the credit line on each page: the map's licence asks for it.

**What is ours:** all textures, windows, trees and models are made in code; no photographs or model files. Buildings
follow a style (stone Gothic, brick, Georgian and so on), so their windows and doors are plausible, not copied one
by one; the famous ones are modelled by hand in the place's `landmarks.js` (at Chicago: Cobb Gate, Harper Library,
Rockefeller Chapel, Mitchell Tower, Bond Chapel, Mansueto Library, Robie House, the Ratner Center, Booth's Harper
Center, International House, the Law School's library tower and the Logan Center tower, plus Botany Pond, the
Midway's ice rink and the statues, in `L.extra`). On the Mall nearly everything is modelled by hand: `landmarks.js`
has the memorials and `around.js` the rest (the Tidal Basin's walls and bridges, the Capitol, the White House, the
Castle and the museum in sight of it). Its 20 figures are sculpted by code too (`statues.bin`, made by
`sculpt_ma.py`), after the look and the published size of the real ones, and `art.js` paints the two murals in the
Lincoln Memorial, the bronze panels and the faces in the Korean War wall. The Vietnam wall carries only a pattern,
not names, and the King Memorial's quotations are left out because they are under copyright: keep both that way. At
the Statue of Liberty she is sculpted by `sculpt_li.py` from her measured size and the laser points on her;
`landmarks.js` has the fort and the pedestal, `inside.js` the crown and the torch balcony, `around.js` the museum,
the dock, the boats and the plaza, and `skyline.js` One World Trade Center, Ellis Island and the big bridges.

**At the Eiffel Tower** the tower is built girder by girder in code from the plates in Eiffel's own book: `tower.js`
has the outline by height (`O`), the ironwork, the arches, the 72 names and the room at the top; `floors.js` the
three floors, the stairs up the south leg and the lifts; `around.js` the river, the bridge, the boats and the park
down to the military school; `trocadero.js` the other bank; and `skyline.js` ten landmarks from the Arc de Triomphe
to Sacré-Cœur. They share the helpers in `L.EI`, so `place.js` must list them in the order floors, tower, around,
trocadero, skyline. `sculpt_ei.py` makes its statues. No laser survey of Paris could be had, so the ground is the
Copernicus 30 m height model and known river and street levels, the buildings' heights are the map's (or their
floors), and the trees are the city's own list. The map there is turned so that the tower's axis runs straight up
it: `up: 314.24` in `place.js` says which way that is, and the sun and the map's north arrow follow it.

**After dark** it has a plain band of light at each floor and nothing more: the company that runs the tower says its
night illumination (the gold lights, the sparkle, the beacon) is protected, so don't copy it.

**At Giza** the pyramids are laid block by block in code to their published measures: `pyramids.js` has the nine of
them (`stack` lays the courses, `skin` the smooth casing where some is left; `GZ.HOLE` and `GZ.OPEN` in `inside.js`
say where the way in goes through the stones), `stones.js` the shared stonework (`GZ.block`, `GZ.mason`,
`GZ.wallOf`, and `GZ.cliff` for faces cut into living rock), `inside.js` the robbers' tunnel, the ascending passage,
the Grand Gallery and the King's and Queen's Chambers, `valley.js` the Sphinx's pit, Khafre's temples and causeway
and Khentkaus's tomb, `tombs.js` the 619 tombs, the boat pits and the camels, and `town.js` the edge of the town.
They share the helpers in `L.GIZA` (`GZ` in the code), so `place.js` must list them in that order. `sculpt_gi.py`
carves the Sphinx and the camels; it also works out how much sky each point of them sees, which is what gives the
face its depth. No laser survey of the plateau is open to everyone, so the ground is the Copernicus 30 m height
model with the pyramids taken out of it and the levels archaeologists give laid in; the tombs' outlines are the
map's, their heights and their doors are ours. A few levels inside are rounded so that people can walk it, and the
ladders and lamps are plausible, not copied. The rooms above the King’s Chamber, the unfinished one under the
pyramid and the shafts beyond their openings are not built.

**At the Taj Mahal** everything inside the walls is built in code to its published measures and exactly even about
the middle line, because the map has parts of it up to 8 m out of place. The helpers are in `L.TAJ` (`J` in the
code), so `place.js` must list the files in this order: `marble.js` (the arch, domes, niches, parapets and flower
panels everything else is made of, and `J.bake`), `art.js` (the painted flowers and `letters.webp`, the strips of
Arabic), `tomb.js` (the outside, the platform, the stairs up to it and the minarets), `inside.js` (the hall, the
rooms round it, the screen and the two cenotaphs), `terrace.js` (the river terrace, the mosque with its 569 prayer
mats, and its twin), `gate.js` (the Great Gate, the garden walls, the forecourt and its courts), `garden.js` (walks,
water, star beds, the marble pool) and `agra.js` (Agra Fort, the Friday mosque and the Moonlight Garden, seen from
afar). The verses are the real ones for each door, set in type from
[quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0, so `letters.webp` is under that licence too; keep
the credit on the page), but each band holds one row, where the real ones often have two, so ours stop sooner. The
real tomb has two rows of rooms and a crypt with the true graves; the upper rooms and the crypt are not built, and
the wings of the mosque are plausible rather than measured. The tomb is not lit at night in life, so only the moon
lights it here. Pages say they aren't connected with or endorsed by the place; keep that, and use no seals or logos.

**Files in `js/`:** `kit.js` (shapes; began as `intro/kit.js`, changed since, so the two are separate), `parts.js`
(towers, gates, steps, columns, benches for hand modelling; `P.skin`, `P.ledge`, `P.lid` and `P.bands` build walls
up in bands round a building's own outline), `build.js` (map data to buildings, ground and walks), `flora.js`
(trees, shrubs, grass), `worker.js` (runs those off the page's thread), `surfaces.js` (stone, brick, slate and the
rest as shaders, `FA` = the building styles, and the materials), `screen.js` (sky, sun, shadows, glow and film
look), `vista.js` (only for a place that asks for it: the city beyond the edge of the map, a true mirror in still
water, carved lettering, flags and fountains), `vines.js` (also only for a place that asks for it: ivy on the
walls), `world.js` (puts a place together; `W.floor` is what you stand on, `W.deep` is water too deep to walk into),
`walk.js` (moving about), `sound.js`, `ui.js` (everything on screen; `visit(s)` takes you to a sight and keeps that
sight's card up until you walk away from it, even where a neighbour's is nearer), and `explore.css`.

**A place's folder:** `place.js` (sights, where each one's map pin takes you, tour flights, seasons, start),
`landmarks.js`, `place.json` + `ground.bin` + `sky.bin` (made by the scripts in `.github/scripts/explore/`; their
README says how to add a place), and for a place with a view, `far.json` + `far.webp`, `preview.jpg` and its WebP
copies (Princeton's 1920 one is for its card on Web Apps). On the list page, each card's `sizes` says how wide the picture is really shown (about 640 px on a computer), so a
Retina screen takes the 1280 WebP and not the full `preview.jpg`. The second value, 680 px, is for ordinary screens:
at 640 they would take the 640 WebP, which looks soft there.

**Light indoors and at night:** `rooms` in `place.js` lists places under a roof, where daylight thins out away from
the door and a lamp takes over, and floodlights that come on at dusk (the fields are explained at `S.rooms` in
`surfaces.js`).

**Heights and moving things** (for the Statue of Liberty and the Eiffel Tower; each is explained at the top of its
`place.js` or where it is read): `lifts` are doors that offer to take the visitor up or down (`rides()` in `ui.js`;
keys 1 to 3, or a tap); a sight's `go` can have a fifth number, the height of the floor to stand on, and `z` says at
which heights its card counts; `T.decks` floors may lie one over another, `W.floor(x, y, z)` picks the right one,
and `T.solidWalls` can have a bottom and a top. `sea: true` makes the big water move in waves, with wakes behind the
two boats in `S.uWake`, and lets the visitor hear them. `T.mover(id)` builds a thing that `live()` in `place.js`
moves about each frame; without `live()` it sits at the middle of the map. `live()` also hides the top of her head
while someone is in the crown room and shows the room only then. A cell whose id begins `front:` is drawn from one
side only. `close` lists tight places, where the camera may come nearer to a wall. `haze` can be a pair, how thick
and how fast it thins with height. `level: true` makes the heights in tour flights count from the foot of the
monument, not from the ground under them. In `P.deck`, x runs to the right of someone looking at the deck from the
front, so with no turn it runs west. `ceiling` is how high a visitor can fly, `woods: true` paints treetops where
`far.webp` has its woods, and a building with `mz` in `place.json` gets the steep zinc or slate roof of a Paris
house (`TP.mansard` in `build.js`).

**For a desert, and for going inside a solid thing** (Giza): `earth` says what the open ground is made of instead of
grass, and turns on the light that sunlit sand throws back up into the shade; `kinds` picks the kinds of tree
(`palm` is only grown where it is asked for); `stoop(x, y, h)` is how high your eyes can be where a roof is low, and
`roofed(x, y, h)` where nobody can take off; `hulls` are the pyramids for people in the air, who are pushed out of
them, and for the map, which draws them; `outside(x, y)` moves someone who lands inside a solid thing to the open
ground beside it; `lamplit: true` makes a lamp in `rooms` bring out the relief of the stone; a lamp that carries
more than 500 m means the light is already in the walls' own colours (`J.bake` at the Taj Mahal works it out corner
by corner: daylight through the doors and the pierced screens). `T.cells[id].raw` (`EX.Raw` in `build.js`) takes
plain faces by the hundred thousand without joining them up.

**At the Colosseum** the building is laid out on two ellipses from published measures (188 by 156 m, 80 bays), not
from the map, and which bays still stand to what height was read off photographs and plans, so the broken edges are
close but not surveyed. The helpers are in `L.ROMA` (`R` in the code): `R.at(u, d)` is the spot at bay `u` (0 to 80,
counted from the south) and `d` metres in from the outer wall, and `R.standRing`, `R.wall`, `R.broken` and
`R.patches` build walls on the ring. `place.js` must list the files in this order: `amphi.js` (the geometry, the
broken edges and the paints), `outer.js` (the outer wall, the corridors behind it, the brick supports, the top
terrace and its lift, the paving with the white blocks), `inner.js` (the walls under the seats, the first floor,
stairs, the arena floor and the tunnels), `arches.js` (Constantine and Titus, and `R.fig` and `R.relief` for carved
people), `temple.js` (Venus and Roma, the church of Santa Francesca Romana, Maxentius), `ruins.js` (low walls,
fences, the fountain, the gladiator school) and `skyline.js` (the Forum, the Capitol, St Peter's and the other
domes, seen from afar). The wooden floor covers only the east end, as it did in 2026; `R.STAGE` in `amphi.js` says
where it stops. New in `place.js` for this place: `bounce` (light thrown back by pale ground), `glow` (how much
light comes through the leaves), `paving` (tint of the walks), `plan` (what it draws on the map screen), and in
`rooms` a flood can have `oval` (how much longer than deep) and `warm` (0 to 1, from white to amber).

**For lettering and paved gardens** (the Taj Mahal): `P.label` takes `art` (a picture that `art.js` paints into the
lettering sheet), `mir` (turn it round; scaling by -1 hides it) and `dim` (how much light reaches it in a baked
room); an area of the kind `paved` in `place.json` grows no grass; `bed` and `grass` in `place.js` set what flower
beds are made of and how the lawn looks; `kinds` can ask for `cypress` and `neem`. In `P.stand` and `P.frame`, x
runs west with no turn, north at 90, east at 180 and south at 270.

**Ivy on the walls** (Princeton; owner request: "for Princeton make sure you include the ivy on the buildings"):
`vines` in `place.js` names a building on the map, a plant (`english`, `boston` or `hydrangea`) and how much of the
wall it has taken; the fields are at the top of `vines.js`. The page has to load `vines.js`, and `prepare` has to
put the list on `p`, because the worker grows it. It grows up from the ground, stays off windows, doors and archways
(it repeats the sums `surfaces.js` does for the windows, so change both together), and is dropped wherever it would
hang loose. English ivy stays green, Boston ivy turns red in autumn, the hydrangea yellow. Only buildings a source
says have a climber get one: English ivy on Nassau, Stanhope, Morrison and 1879 Halls, Boston ivy on East Pyne and
Whitman College, climbing hydrangea on Henry and Foulke. The kind on Morrison and 1879 isn't given anywhere we
found, and how far it has spread on each wall is our guess. The Graduate College stays bare: most of its ivy was
taken off.

**Seasons:** the first one listed is the one a visitor starts in, and a season can have its own `noon` (what the
clock says when the sun is highest). In spring a tree of the tone `cherry` carries blossom.

**Detail:** Light, Medium or Full, picked from the graphics card and changeable in Settings; the page also lowers
its resolution by itself when frames come late. `?q=0`, `1` or `2` forces one. `?still` stops the page's own loop
and sets `window.__ex` (`W`, `A`, `draw()`, `tick()`, `startTour()`), for taking test pictures.

**How the figures load.** A place with sculpted figures has two files: `statues.bin` (every figure at its best) and
`statues-lo.bin` (the plainer copies, for the Light quality setting; `world.js` picks one). They download on their own,
so the ground, buildings and trees never wait for them. `.github/scripts/explore/meshpack.py` packs them and
`EX.readMeshes` in `parts.js` unpacks them. Nothing is rounded off, so the picture is the same as from the plain lists
they replaced, at about a third of the size. Change the packer and the reader together, or every figure breaks.

**When changing a shared file,** raise the `?v=` numbers in every place's page and `VER` in `world.js` together, so
nobody runs half of an old copy. **Tests:** `node explore/tests/places.test.mjs` (files, sights, flights, credits,
the list and the sitemap).

**Things that went wrong once:** in `landmarks.js`, a shoreline or fence in `T.solidWalls` also stops people on a
bridge above it, so leave out the pieces under the bridge; the laser survey sees rooftop machinery as trees, so a
place's table drops trees taller than any real one there; a pale statue or boulder needs a dark tint, because sunlit
pale stone goes white; a plate whose first and last corners are the same point has no direction of its own, and the
glow round bright things turns it into a white blot over half the screen. And a building the map has as one outline,
but that is modelled by hand, still grows shrubs along its walls unless its table says `nobed`. Leaf cards are
welded to four corners each, so anything in `surfaces.js` that treats a leaf as a whole counts corners in fours (it
counted in sixes until Giza, and a third of the leaves on trees at middle distance tore). A sight inside a building
needs its fifth `go` number a little above the floor it means, or the visitor drops to the floor below.

**Adding a place** also needs its card on `explore/index.html`, `sitemap.xml` and `PLACES` in `404.html` (so
ascoding11.com/<place> opens it; ascoding11.com/uchicago opens Chicago too, /mall and /washington the National Mall,
/liberty the Statue of Liberty, /eiffel and /paris the Eiffel Tower, /pyramids, /pyramid, /sphinx and /egypt Giza,
and /taj, /tajmahal, /agra and /india the Taj Mahal, and /colosseo, /coliseum, /rome, /roma and /italy the
Colosseum).

**Where the sights' facts come from:** for Princeton, Wikipedia's pages on Nassau Hall, the University Chapel,
FitzRandolph Gate, Alexander Hall, Whig and Clio, Robertson Hall, Prospect House, Lewis Library, Firestone Library,
the Art Museum, Holder Hall and Cannon Green; Princeton Alumni Weekly on the
[tigers](https://paw.princeton.edu/article/sculptor-nassau-halls-bronze-tigers-was-cowboy) and the [Mather
Sundial](https://paw.princeton.edu/article/telling-time-mccosh-courtyard-mather-sundial); the Princetoniana Museum
on Fine Hall and East Pyne; Princeton Magazine's [Underneath the
Arches](https://www.princetonmagazine.com/underneath-the-arches) on Blair Arch; and the Graduate College's own
[history](https://www.princeton.edu/~gradcol/perm/hist.htm) for Cleveland Tower. For its ivy: Princeton Alumni
Weekly on the [class ivy and stones](https://paw.princeton.edu/article/class-stones-revisited) at Nassau Hall, on
[the campus gardens](https://paw.princeton.edu/article/growing-campus) (Whitman, Henry, Foulke and the Graduate
College) and on [Morrison Hall](https://paw.princeton.edu/article/tending-campus), then called West College; the
university on [Stanhope's north
wall](https://www.princeton.edu/news/2012/09/24/video-feature-princeton-ivy-and-espalier); the Daily Princetonian on
[Nassau Hall in
2023](https://www.dailyprincetonian.com/article/2023/12/princeton-opinion-reactions-left-unsaid-big-block-cheese);
and The Paintbox Garden on [East
Pyne](https://www.thepaintboxgarden.com/princeton-universitys-grand-trees-gardens/). Whitman College's [grey
fieldstone and
slate](https://princeton.edu/news/2007/09/24/princetons-whitman-college-marks-revival-traditional-architecture) is
from the university too; the map has it as one outline with no name, so `table_pr.py` names it. For Chicago, the
university's own building pages at
[architecture.uchicago.edu/locations](https://architecture.uchicago.edu/locations/) for most of them; its news pages
on the [gargoyles](https://news.uchicago.edu/story/devils-details-gargoyles-uchicago), [Botany
Pond](https://news.uchicago.edu/story/botany-pond-restoration-revitalizes-beloved-campus-landmark), the [first chain
reaction](https://news.uchicago.edu/story/how-first-chain-reaction-changed-science), [Harper
Library](https://news.uchicago.edu/story/harper-memorial-library-first-century) and the
[carillon](https://news.uchicago.edu/story/uchicago-home-one-worlds-largest-carillons-and-it-takes-requests);
Rockefeller Chapel's [own site](https://rockefeller.uchicago.edu); UChicago's [public
art](https://publicart.uchicago.edu/art/nuclear-energy) page on Nuclear Energy; the University of Chicago Magazine
on the pond, Mitchell Tower's bells and the Law School; SAH Archipedia on [Robie
House](https://sah-archipedia.org/buildings/IL-01-031-0032) and the
[quadrangles](https://sah-archipedia.org/buildings/IL-01-031-0093); Docomomo on [Regenstein
Library](https://www.docomomo-us.org/register/joseph-regenstein-library); the Chicago Park District on the Midway
and the Linné monument; the library's page on [how Mansueto works](https://www.lib.uchicago.edu/mansueto/tech/); the
ISAC Museum; and the Hyde Park Historical Society on International House. Sources give different years for the end
of the old Stagg Field, so its card gives none. For the National Mall, the National Park Service's pages on each
memorial ([Lincoln](https://www.nps.gov/linc/), [Washington Monument](https://www.nps.gov/wamo/faqs.htm), [World War
II](https://www.nps.gov/wwii/faqs.htm), [Korean War](https://www.nps.gov/kowa/),
[King](https://www.nps.gov/mlkm/learn/building-the-memorial.htm), [Jefferson](https://www.nps.gov/thje/),
[Roosevelt](https://www.nps.gov/frde/), [D.C. War Memorial, Constitution Gardens and the cherry
trees](https://www.nps.gov/nama/), [George Mason](https://www.nps.gov/places/000/george-mason-memorial.htm),
[Memorial Bridge](https://www.nps.gov/gwmp/learn/management/history.htm)); the Vietnam Veterans Memorial Fund
([vvmf.org](https://www.vvmf.org)); the Friends of the National World War II Memorial on [its
design](https://wwiimemorialfriends.org/design); the Interior Department on [the pool's
rebuilding](https://www.doi.gov/node/14430) and WTOP on [its blue
floor](https://wtop.com/dc/2026/06/water-to-begin-flowing-in-reflecting-pool-with-blue-paint-job-complete-interior-department-says/);
the National Academy of Sciences on
[Einstein](https://www.nasonline.org/about-the-nas/locations/the-einstein-memorial/); and the Smithsonian on [its
African American museum’s design](https://nmaahc.si.edu/about/building). For the Statue of Liberty, the National
Park Service's pages at [nps.gov/stli](https://www.nps.gov/stli/): its questions and answers, facts, chronology,
pedestal tour, sculpture garden, museum, and the history of the island's landscape; its article on [Black
Tom](https://www.nps.gov/articles/black-tom-wwi.htm); and the city's [landmarks
report](https://s-media.nyc.gov/agencies/lpc/lp/0931.pdf) on Fort Wood and the pedestal. For the Eiffel Tower, the
tower's own site on its [figures](https://www.toureiffel.paris/en/the-monument/key-figures), its [press
kit](https://sete.toureiffel.paris/sites/default/files/2024-07/The%20Eiffel%20Tower%20Press%20Kit%20-%20July%202024.pdf),
the [72 women put forward in January
2026](https://www.toureiffel.paris/en/news/works/72-names-women-science-proposals-revealed) and [who sits in
Eiffel's room](https://www.toureiffel.paris/en/news/130-years/did-gustave-eiffel-live-tower); Wikipedia on the
[tower](https://en.wikipedia.org/wiki/Eiffel_Tower), the [Pont
d'Iéna](https://en.wikipedia.org/wiki/Pont_d%27I%C3%A9na), the
[fountain](https://en.wikipedia.org/wiki/Trocad%C3%A9ro_Fountain), the [golden
statues](https://en.wikipedia.org/wiki/Trocad%C3%A9ro_Esplanade), the [École
Militaire](https://en.wikipedia.org/wiki/%C3%89cole_Militaire) and [the first hydrogen
balloon](https://en.wikipedia.org/wiki/Jacques_Charles); Atlas Obscura on [the room at the
top](https://www.atlasobscura.com/places/gustave-eiffels-secret-apartment) and [the restaurant that went to New
Orleans](https://www.atlasobscura.com/places/the-eiffel-tower-of-new-orleans); and Smithsonian Magazine on [the old
stairs](https://www.smithsonianmag.com/smart-news/a-dizzying-spiral-staircase-with-a-single-guardrail-once-led-to-the-top-of-the-eiffel-tower-now-you-can-buy-14-of-the-original-steps-180988535/).
For Giza, Wikipedia on the [Great Pyramid](https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza),
[Khafre's](https://en.wikipedia.org/wiki/Pyramid_of_Khafre) and
[Menkaure's](https://en.wikipedia.org/wiki/Pyramid_of_Menkaure) pyramids, the
[Sphinx](https://en.wikipedia.org/wiki/Great_Sphinx_of_Giza), the [Khufu
ship](https://en.wikipedia.org/wiki/Khufu_ship) and [its old
museum](https://en.wikipedia.org/wiki/Giza_Solar_boat_museum), [Hetepheres's
tomb](https://en.wikipedia.org/wiki/Tomb_of_Hetepheres_I) and
[Khentkaus](https://en.wikipedia.org/wiki/Khentkaus_I); Smarthistory on [Khafre and the
Sphinx](https://smarthistory.org/pyramid-of-khafre-and-the-great-sphinx); measurements gathered on [a page about the
King's Chamber](https://home.hiwaay.net/~jalison/gpkc.html); Ancient Egypt Online on the [Queen's
Chamber](https://ancientegyptonline.co.uk/queenschambergp/) and National Geographic on [the robot sent up its
shaft](https://www.nationalgeographic.com/history/article/great-pyramid-rover-robot); the Egypt Museum and Harvard's
[Digital Giza](https://giza.fas.harvard.edu/ancientpeople/1186/full/) on
[Hemiunu](https://egypt-museum.com/Hemiunu); and University College London on [camels in
Egypt](https://www.ucl.ac.uk/museums-static/digitalegypt//foodproduction/camel.html). For the Taj Mahal, the
monument's own site on the [interiors](https://tajmahal.gov.in/the-taj-interiors.aspx),
[exteriors](https://tajmahal.gov.in/the-taj-exteriors.aspx), [other
buildings](https://tajmahal.gov.in/outlying-building.aspx) and
[calligraphy](https://tajmahal.gov.in/calligraphy.aspx); Wikipedia on the
[building](https://en.wikipedia.org/wiki/Taj_Mahal) and its [origins and
architecture](https://en.wikipedia.org/wiki/Origins_and_architecture_of_the_Taj_Mahal), which has most of the
measures; and Citizendium's [page on the
same](https://citizendium.org/wiki/Origins_and_architecture_of_the_Taj_Mahal). For the Colosseum,
[the-colosseum.net](https://the-colosseum.net/wp/en/modern-times/) and its copy of [Platner and
Ashby](https://the-colosseum.net/docs/Colosseo(Platner%20&%20Ashby,%201929).pdf); Wikipedia on the
[building](https://en.wikipedia.org/wiki/Colosseum), the arches of
[Constantine](https://en.wikipedia.org/wiki/Arch_of_Constantine) and
[Titus](https://en.wikipedia.org/wiki/Arch_of_Titus), the [Meta Sudans](https://en.wikipedia.org/wiki/Meta_Sudans),
the [Basilica of Maxentius](https://en.wikipedia.org/wiki/Basilica_of_Maxentius) and [Santa Francesca
Romana](https://en.wikipedia.org/wiki/Santa_Francesca_Romana,_Rome); the Encyclopaedia Romana on the [Temple of
Venus and Roma](https://penelope.uchicago.edu/encyclopaedia_romana/romanurbs/venusrome.html); the city's page on the
[Ludus Magnus](https://www.turismoroma.it/en/places/ludus-magnus); the park on the [south side's new
paving](https://colosseo.it/ambulacri-meridionali/); Smithsonian on [what was under the
arena](https://www.smithsonianmag.com/history/the-secrets-of-the-colosseum-75827047/); and the Public Domain Review
on [the plants](https://publicdomainreview.org/collection/richard-deakin-flora-of-the-colosseum-of-rome).

**Look (December 2026):** `explore.css` and the eight place pages use Mona Sans like the rest of the site (wide
headings), with rounder cards and controls.
