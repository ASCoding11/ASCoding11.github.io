# peoplekit: the photo-real people

`e63334287a3deaa3/peoplekit/people.js` · [All notes](../../README.md)

The shared people for the site's realistic 3D games (`window.RealPeople`), used by Pitchside, Fastbreak, Blitzline, WWII: Frontline, Warzone, Golf Tour, Dark Splash and Hunger Trials so far. Owner decision
(Arjun, 26 December 2026): every person in a realistic 3D game is one of these, moved over one game at a time. Blocky and
cartoon games keep their own people. They are Longspur's people: bodies and heads cut from Microsoft Rocketbox avatars
(MIT, `peoplekit/CREDITS.md`, which has to stay with the files). They are the one exception to "everything is built in
code", so a new avatar for a realistic game's people is fine, and nothing else is.

**Using it.** Needs three r152 or newer (it does nothing on r128), and `modelkit.js` for `human()`. `await RealPeople.load({ bodies, heads,
small })` fetches the files, and the loader if the page lacks it; `small: true` for phones (half-size pictures), `'heads'`
to halve only the heads. Then `RealPeople.human(o)` takes `MK.human`'s options and gives back the same rig, so `MK.pose`,
`MK.stride`, `MK.reach`, kits painted with `MK.kit` and `extra(add, J)` all work. Extra options: `body`, `head` (names; else
picked by skin, hair and beard), `a` and `b` (dyes, for Longspur's bodies), `seed`, `fingers` (jointed fingers), `ownShoes`
(the game brings its own in `extra`). `RealPeople.pick(skin, style, beard, seed, used)` chooses a face; pass one `used`
object for a whole team so that few look alike.
**For armoured sports, on `kit`** (Blitzline is the example): `trousers { stripe, belt, glow }` (long tight trousers in the
`legs` colour instead of shorts: `tighten()` draws the shorts in to the thigh in a mesh of their own, shared by all who wear them), `armSleeves [left, right]`, `pads` (0 to 1.5: shoulder, thigh and knee pads under the
cloth), `girth [arms, belly, thighs]` in metres, `helmet [up, forward, half width, half height, half depth]` (shares of
his height, from the middle of the skull: head and hair outside that ellipsoid are drawn in above and behind the face)
and `oneMesh` (`extra` is welded into his own mesh, so there is no second draw call and no `rig.extra`). **Always keep the game's old people as the fallback**: ask
`RealPeople.ready` first, and don't wait for the files for ever (Pitchside gives them 12 seconds).

**Parts on a game's own bones** (Hunger Trials, `hemlock/js/real.js`): a game with its own skeleton, hit shapes and gear
cut from its body's triangles doesn't use `human()`. It loads the files with `RealPeople.load()`, retargets the vertices
onto its bind pose and keeps its own colours, using the pictures for shading only. `people.js` works without
`modelkit.js` for this.

**The bodies.** `swim`, a bare swimmer in trunks with no kit picture: Dark Splash paints its own suits on him and lights
him with its own material (`hush-pools/real.js`), using `human()` with `extra` and `oneMesh` for its gear. `kit`, a footballer (shirt, shorts, long socks, boots), and `hoops`, a basketball player (vest, shorts, ankle
socks, trainers). Each has its own measurements in `OWN` in `people.js` (where a kit picture goes on it). `hoops` also:
edges its arm holes and neck in `top.trim` (the arm holes are a band marked at three fifths of the kit mask, `aw` in the
cast); paints `socks.h` up the shin and, with `shoes.high` over 0.7, a collar round the ankle (left out with `ownShoes`);
draws the shorts down and lets them out (`hem`); takes `o.build`'s arm, leg and shoulder as well as chest (`builds`); and
shows `o.sleeve` from the middle of the upper arm, one arm or both. `soldier`, a man in a combat
uniform and boots with bare hands, takes no kit picture: WWII: Frontline cuts it to its own skeleton and colours it itself (`ironveil/js/real.js`), so that
game uses only `load()` and the loaded parts (`RealPeople.body`, `RealPeople.head`), not `human()`. On every body `face.band` is a headband painted on
the head, so it costs no draw call. A dark player needs a dark head: the tint only goes so far, so Fastbreak picks its
heads by skin tone itself instead of with `pick()`.

`golf`, a man in a short-sleeved buttoned shirt, long trousers and leather shoes (painted white), takes no kit picture either:
two dyes, `a` for the shirt and `b` for the trousers. Golf Tour draws its own shader over it for tops, a glove and painted
outfits (`fairwild/person.js`), and loads it with `fingers: true` to close the hands round a club. It works without
`modelkit.js`: `people.js` has its own `rgb` for a page that doesn't load it.

**The rig** adds `size(px)` (call it with how tall the person is on screen, every frame: it picks one of three levels of
detail), `shadow(cast, receive)`, and `real: true`. `dispose()` frees the person's own things only: the mesh is shared by everyone
with that body and head and is never freed. Anything `extra` adds is a second mesh, `rig.extra`: switch its shadow with
the person's.

**How a person is one draw call.** Body, throat, head and hair are joined into one mesh (`join()`), and one material looks in
the body's picture or the head's (`aPart`). The three sizes are ranges of one index list, chosen just before drawing;
shadows use the smallest and leave out the hair. A kit picture isn't looked up by the mesh's own uv but by where a point is on
the figure at rest (`vRest`): round the body like a label on a bottle for the shirt, round each leg for the shorts. What
is shirt, sleeve, shorts, sock or boot is written into the pictures and `aMat` by the build. `#define vMapUv rpKit` is what keeps
the shader effects of `sportlooks.js` (shimmer, rolling colour) landing where they did on `MK.human`; don't take it out.

**Adding a body or a head:** put it in `peoplekit/tools/cast.py`, run `tools/all.sh` (how is at its top; about 25 seconds
each), look at the `zones.jpg` it leaves, add the name to `OWN` or `HEADS` in `people.js`, bump `VERSION`, and add the file to
`CREDITS.md` and `.githooks/allowed-models.txt`. A body that takes a kit needs its garments told apart (`zone`), and its own
measurements in `uBox`, `uBox2` and `uTop`.

**Weight.** A body is about 160 KB and a head 60 to 200 KB (half that with `small`). Close up a person is about 5,000 to 9,000
triangles, far off under 1,500. Pitchside loads one body and 15 heads: 1.5 MB on computers, about half on phones.
Fastbreak loads one body and 13 heads: 1.1 MB on computers, 0.8 MB on phones. Blitzline loads one body and
10 heads: 1.1 MB. WWII: Frontline loads one body and 4 heads. Golf Tour loads one body and one head: about 0.3 MB, half on phones. Dark Splash loads one body and 8 heads. Hunger Trials loads three bodies and eight heads: about 2.6 MB on computers, 1.5 MB on phones.
