# peoplekit: the photo-real people

`e63334287a3deaa3/peoplekit/people.js` · [All notes](../../README.md)

The shared people for the site's realistic 3D games (`window.RealPeople`), used by Pitchside, Fastbreak, Blitzline, WWII: Frontline, Warzone, Golf Tour, Dark Splash and Starving Trials so far. Owner decision
(Arjun, 26 December 2026): every person in a realistic 3D game is one of these, moved over one game at a time. Blocky and
cartoon games keep their own people. They are Longspur's people: bodies and heads cut from Microsoft Rocketbox avatars
(MIT, `peoplekit/CREDITS.md`, which has to stay with the files). They are the one exception to "everything is built in
code", so a new avatar for a realistic game's people is fine, and nothing else is.

**Using it.** Needs three r152 or newer (it does nothing on r128), and `modelkit.js` for `human()`. `await RealPeople.load({ bodies, heads,
small })` fetches the files, and the loader if the page lacks it; `small: true` for phones (half-size pictures), `'heads'`
to halve only the heads. **A game with a team of people loads `'heads'` on computers, never the full-size ones for everybody**: at the size
a player has in a match nobody can tell them apart, and ten to fifteen full-size heads cost 3 to 6 MB of download and over 100 MB of
memory. For the one person looked at close up (a Locker, a Wardrobe) call `rig.sharpen()`: it fetches that head's full-size
pictures, he wears the small ones until they come and keeps them if they can't be had. It does nothing on phones or where the full size
is already loaded. Then `RealPeople.human(o)` takes `MK.human`'s options and gives back the same rig, so `MK.pose`,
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

**The faces are alive** (`RP.face` in `people.js`; Arjun, 26 December 2026: they "look more like uncanny valley"). What made
them look like waxworks was, in this order: a face that never moved, a photographed eye staring wide, skin with one dull
shine, and a jagged cut at the neck. So now:
- *It moves.* Each head file carries five moves from the avatar's own face shapes (`_MOVE0` to `_MOVE3`: blink, jaw, smile,
  brow, and effort in the spare numbers). `face.life()` drives them: blinks, eyes that dart about, lids that follow the eyes,
  and breathing through the mouth when running hard. It needs no call: it runs just before each draw, off beyond level 1.
  `rig.look(point or null)` makes him look at something, `rig.mood({ smile, brow, jaw, effort } or null)` sets a feeling.
  It has its own random numbers, so a game's own (and its tests) are not shifted.
- *The eye is drawn*, not photographed: iris in the avatar's colour, wet front, a glint, the shade of the lid. It is worked
  out from the front of the ball, so the few flat pieces of a far head still show an eye.
- *Skin* lets light past the edge of a shadow, has pores and two layers of shine; *hair* shines in bands across its strands, and
  short hair gets six thin shells over the scalp (`shells()`, level 0 only) so its outline is hair and not a helmet.
- *The neck*: a head is moved until its joint is where the body has it (`rise()`: use the joint, not `neckY`, which depends on
  where a body was cut), both sides run into one skin colour, and the cut edge goes on down inside the collar (`skirt()`),
  or one could look in from behind.
**The heads are sculpted, and their skin is the real one with its light taken out** (`tools/sculpt.py`). Arjun, 27 December 2026: "still
looks like a face image has been pasted on a head"; then, of a skin painted wholly in code, "the faces still are not good enough" and "use
the realistic 3D model you already made as a starting point". Under its photograph a Rocketbox head is a smooth, soft shape: the photograph
drew every feature, with its own light baked in. So shape and light are parted, for each head with `sculpt` in the cast:
- *Shape.* The avatar's fine surface (its `_head_normal` picture, which has sockets, lids, nostrils, lips, folds and ears in it) is
  turned from a tilt into height, and the mesh is cut finer where that needs it and moved there. The edges of the lids and of the
  neck stay put (or eyes close, and heads stop fitting), and ears move less.
- *Skin* (`delight()`). The full-size photograph, less its light: what follows from which way the skin faces and how much sky it sees is
  worked out and divided away, then most of the broad light and dark that is left. Pores, freckles, brows, lashes, stubble and lips are
  the avatar's own. Nothing is lifted past the skin round it, or creases glow. The number after `sculpt` only says whether he has a beard (0.8 and
  up): a beard is dark because it is hair, so it is left dark.
- *Room* (`warp()`, `stretch()`). The head's picture is pulled about so the face gets some 2.5 times as many dots and the scalp and neck
  fewer, at the same file size. The uvs are moved to match, on the heads and on every body's `Collar` (`warp` in the cast), so **a body and
  the heads must come from the same build**, and numbers in shaders that ask where on the head's picture they are (`rpMouth`, `shells()`)
  are in the pulled picture's terms.
- *Shade.* How much sky each point sees is in the picture's alpha, on its own, so a game's light can use it: `rpSky`, on when the
  file says `sculpt` (`uSculpt`). Alpha on a head is this and not see-through; only the loose hair beside it uses alpha to cut.
A game's own material that ignores all this still gets the shape and the skin. At the neck the head's skin goes just
inside the body's (`join()`), or the two show through each other in patches, and the body's bit of neck takes the slant of the
head's skin beside it, or a jagged edge shows under the chin.
**Skin and cloth are physically based** (28 December 2026: "subtle subsurface scattering", "micro-surface roughness maps so skin and
clothing don't look like shiny plastic", "normal maps for fabric weave and skin pores"). All of it is in the shader and made in code:
- *The close-up pictures* (`RP.face.pores()`): one array texture, 256 dots square, five layers: 0 skin, 1 jersey knit, 2 twill, 3 rib, 4 soft
  folds. Each holds a tilt (r, g), how deep (b) and how rough (alpha), 0.5 in the middle. One array, so it costs a shader one texture
  (Starving Trials is short of them). `rpMicro(uv, layer)` reads one, `rpWeave(uv, layer, size, folds)` threads over folds. About 40 repeats
  over a body's picture makes stitches of 2 to 3 mm. `rpN.xy` is stored round 0.5, so to flatten it mix towards 0.5, don't multiply.
- *Cloth* sets `rpCloth` (0 to 1): rough, hardly any gloss, and a soft light in its fibres from the side. Cloth hangs over the chest, so
  the body's own bumps and shading are taken out there (`chest`), or a shirt looks painted on.
- *Light in skin* (`direct`): red is lit by the smooth shape and goes furthest past the shade, blue sees every pore; thin parts (`rpThin`:
  ears, sides of the nose) let light from behind through, red.
- *Shine* (`rpFace()`): forehead, nose, chin and lips are smoother (`rpOily`), cheeks and jaw rougher, uneven from pore to pore (`rpFine`).
- *A slow device* has a material that doesn't see tilts, so the weave and folds are drawn there as light and shade, two reads for each dot of cloth.
**A game with its own material** takes the pieces it needs from `RP.face`: `vpars`, `vmain`, `vend` (vertex; needs `aMat`, and
`moves(geometry)` for the attributes), `fpars` (`rpEyeball()`, `rpMouth()`, `rpMicro()`, `rpWeave()`, `rpFace()`), `direct` and `wet` (light, for a standard
material), `uniforms(head)` and `life(uniforms, seed)`. Frontline uses all of them, Dark Splash the moves, eyes and neck (it
writes colours straight to the screen, so the eye is converted; its suits are knitted and matt), Starving Trials the eyes, pores and weave. The heads now have the inside of a
mouth in them: a material that leaves out `rpMouth` shows it as skin.
Thunderwake (`thunderwake/js/skin.js`) uses only `fpars`, `direct`, `wet`, `pores` and `life`, on people whose files have no `_MOVE` data: it lays the pictures
on by place on the body, and shuts the lids by turning them round the eyeball. Its mouths are its own too (`thunderwake/js/mouth.js`): a mouth built behind the lips when a person
is loaded, moved by the recorded voice (`speech.js`).

**Parts on a game's own bones** (Starving Trials, `hemlock/js/real.js`): a game with its own skeleton, hit shapes and gear
cut from its body's triangles doesn't use `human()`. It loads the files with `RealPeople.load()`, retargets the vertices
onto its bind pose and keeps its own colours, using the pictures for shading only. `people.js` works without
`modelkit.js` for this.

**Only the head, on a game's own body** (Curb Club, `skate/heads.js`): it loads heads and no bodies, cuts the neck below the
collar, skins what is left to its own head, neck and chest bones, and gives it the skin colour of its own body, using the
picture for detail only. See "Heads" in `_docs/games/skate.md`.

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
shadows have a range of their own: the smallest, without the hair and without the head's own neck (it lies so close to the body's that the two threw jagged shadows on each other). A kit picture isn't looked up by the mesh's own uv but by where a point is on
the figure at rest (`vRest`): round the body like a label on a bottle for the shirt, round each leg for the shorts. What
is shirt, sleeve, shorts, sock or boot is written into the pictures and `aMat` by the build. `#define vMapUv rpKit` is what keeps
the shader effects of `sportlooks.js` (shimmer, rolling colour) landing where they did on `MK.human`; don't take it out.

**The fans in the stands** are photographs of these people (`assets/crowd.webp`, 257 KB: ten people, each sitting, leaning,
clapping, cheering and standing about; `tools/crowd.mjs` takes them, how is at its top; a face there is some 15 dots across, so they were not taken again when the faces changed). `MK.crowd(seats, { people: true })`
in `modelkit.js` draws them, two triangles a fan, for Pitchside, Fastbreak and Blitzline (its sideline staff too: `stand`,
and `cast` picks which of the ten). The bottom half of the picture says where the shirt is, so each fan gets a colour. If the
picture can't be had the old drawn fans are there. They are blurry nearer than about 6 m.

**Adding a body or a head:** put it in `peoplekit/tools/cast.py`, run `tools/all.sh` (how is at its top; about 25 seconds
each), look at the `zones.jpg` it leaves, add the name to `OWN`, `HEADS` or `EXTRA` in `people.js`, bump `VERSION`, and add the file to
`CREDITS.md` and `.githooks/allowed-models.txt`. A body that takes a kit needs its garments told apart (`zone`), and its own
measurements in `uBox`, `uBox2` and `uTop`.
`EXTRA` is for heads a game asks for by name (`bunf`, Curb Club's Tula): `pick()` never deals them, so adding one changes
nobody in the other games, and because no older file changed, `VERSION` stays and nobody downloads the kit again.

**Weight.** A body is about 160 KB, a head 270 to 540 KB (130 to 210 with `small`): a sculpted head has more points and a full-size
tilt picture, so heads are about twice what they were before December 27. Close up a person is about 13,000 to 16,000 triangles
(some 3,500 of them the shells of short hair, which is why the scalp isn't given the finer mesh), at a middle distance about
3,600 (4,800 with loose hair), far off about 1,350, in a shadow about 1,200. With its body and half-size heads, which is
what these games load everywhere (computers since December 28; before that some of them took the full-size heads, more than twice as
much): Pitchside (15 heads) 2.6 MB; Fastbreak (12) 2.1; Blitzline (10) 1.8; WWII: Frontline (5) 1.0; Golf Tour (1) 0.3; Starving
Trials (10) about 2.3. Each person seen close up in a Locker or Wardrobe adds one full-size head, 0.3 to 0.5 MB. Dark Splash loads one body and 8 heads.