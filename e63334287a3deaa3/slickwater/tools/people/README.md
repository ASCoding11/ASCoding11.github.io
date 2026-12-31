# How the people are made

`python -I build.py <kind> <Rocketbox Assets/Avatars folder> <out>` and then `node pack.mjs <out>/<kind> ../../assets/people/<kind>.glb`. Who is who (body, face, hair, colours) is in `who.py`.

1. `fit.py` bends the MakeHuman head until it has the shape of an invented face photograph (landmarks: `marks.py`).
2. `skin.py` puts the photograph on it as skin, with its light taken out, and paints what the photograph does not show.
3. `head.py` adds eyeballs, teeth, lashes and the 21 shapes the face moves with (`MORPHS`; `js/faces.js` plays them).
4. `groom.py` grows the hair. Short, tied and curly hair is fur (`FUR`, mesh `Hair`): 5 to 13 thin layers of the scalp; which hairs of which layer show is worked out in `furOf` (`js/chars.js`),
   and closes to a solid mass where a hair is thinner than a pixel. Bobs, long and wavy hair are cards (`STYLES`, mesh `HairT`, cut from `assets/people/strands.webp`, `python groom.py strands.webp`)
   over a low fur (`under`), or the scalp shows at the parting. Tails and buns are cards too. Bodies whose own long hair stood in for a neck or a collar's back need `slim=1` (the neck stays inside
   the clothes) and, with a bare back, `yoke=1` (skin from the shirt's edge up to the neck). **Look at every body from behind: that is where the player's camera is.**
5. `build.py` takes the head off a Rocketbox body at the collar, joins the new neck to it, brings the hands and chest to the face's colour, and writes one atlas and far versions. It uses Agent 00X's `tools/chars` as they are.

Needs Python with numpy, scipy, Pillow, OpenCV and MediaPipe, plus the MakeHuman data and the packs named in `credits/people.md`.

## Why this way

Looked at side by side: Rocketbox as it comes has good bodies and cloth but faceted, waxy heads with strips for hair; ready MakeHuman hair looks like a wig. Rocketbox bodies with fitted photographic heads came out clearly ahead at 1.5 m, for about 0.8 MB a person. Whole MakeHuman bodies were not tried on the turntable.

What to do next is in `NEXT.md`.

## The crowd

`who.py` has three lists: the cast, `NY` (44 New Yorkers) and `FORCE` (City Patrol, the Bastion's guards, robbers). The last two are
`lite`: a 512 px face, about 40% of the head's triangles, fewer hair cards. Faces are chosen for even light; what light from one side is left is
taken out in `skin.py`. `plate()` paints out lettering on uniforms and puts the game's own invented names there: look for new lettering
whenever a uniform is added. In the game `js/crowd.js` draws everyone who isn't near from the `LOD1` and `LOD2` meshes of the same files,
so nothing more has to be made for it. See them: `tests/people.html?street=les&crowd=100` and `?who=nym02,nyf07&pairs=1`.

## People at work

`JOBS` in `who.py`: two doormen, scrubs (2), paramedics (2), builders (2), a parks worker. `RP.Chars.KINDS`: doorman, nurse, medic, builder, gardener;
`RP.Chars.need('medic')` fetches them. All but the doormen also walk by now and then, about one to four of any other body (`pick()` in `js/crowd.js`); a doorman
stands under the canopies of `js/city/fronts.js` (`js/idlers.js`). Their hats are made by `js/wear.js` and come along to the far shapes (`RP.Chars.hatOf`).
See them: `tests/people.html?who=door1,build2`, `tests/jobs-check.js`.

## Other clothes for the two leads

`outfit()` in `who.py` puts Mara's or Jonah's head on another Rocketbox body (`mara_suit`, `mara_guard`, `mara_works`, the same three for
Jonah). The game fetches one only when it is first worn. Masks, hats and glasses are made in the browser by `js/wear.js` from each
person's own head, so they need no files. See them: `tests/people.html?who=mara,jonah&wear=outfit:guard;mask:ski`.

## Motion

`moves.py` lists the clips `js/motion.js` plays and bakes them into `assets/people/moves.*` with Agent 00X's build scripts, for the same
skeleton. Then pack them (`pack.js`: the same numbers in two fifths of the room; its top says how, also for Agent 00X's own library, `anim.pack`), and bump
`MOVES_VERSION` in `js/chars.js`. `node tests/pack-check.js` tells whether all three are whole. See them: `tests/people.html?who=nym02,nyf07&act=sit,film&carry=bag,`,
`&gait=cool,slow`, or any one clip held at a second with `&clip=wave@1.2`. In a street in the rain: `?street=les&crowd=100&sky=rain`.

## One character each: `roles.txt`

`roles.txt` says how Mara, Jonah, guards, City Patrol, robbers and four kinds of passer-by move, in MotionKit's words. `node kit.js build`
bakes it into `assets/people/roles.*` on our own skeleton, so a player never downloads MotionKit; then bump `ROLES_VERSION` in `js/chars.js`.
`node kit.js try /tmp/x "my_walk armSwing=40"` tries one, `node kit.js audit` measures. Look at them: `node tests/strip.js out.jpg
'{"rows":[["jonah.walk","jonah"]]}'`. Who has which role is in `js/motion.js` (`ROLE`, `LOOK`). What was compared and chosen is in `MOVES.md`.

Who sits, waits, leans or plays chess is decided in `js/idlers.js`, from the benches, stoops and shelters the streets have drawn; dogs on a lead are
made and moved in `js/dogs.js` (no model file). Both say at the top how other parts use them. Check: `node tests/play.js tests/idlers-check.js`.

## People further off, and people of whom there are two

`pack.mjs` thins each body twice. `LOD1` is what a player sees most (2 to 17 m): the head keeps 1,300 triangles (1,700 for the cast), everything else is thinned further; the eyeballs are thinned by themselves (110 triangles) and the rims of the lids held, or the lids fall shut. `brow` evens out the directions of the surface over the forehead first, or the noon sun draws a line above the brows. `LOD2` (from 17 m on Medium, drawn by
`js/crowd.js`) keeps 300 for the head and holds the picture fast (`UVW`), or the dark of an eye's corner is pulled over the cheek. Hair is two layers of the fur there, not the outermost (`groom.py`, `far`), and
in the crowd a dome with rows going down from it (`shell` in `js/crowd.js`). `tests/change-check.js` shows six people just before and just after each change, enlarged.

`coat.py` finds the colour of the jacket or shirt (build.py calls it; after changing it alone: `python3 -I coat.py <out>/ny*`, then pack.mjs again). `dye` in `js/chars.js` gives that garment another colour, and
`hairOf` other hair to go with it. The fourth number of `coat` is the height where the dye stops, 0 for nowhere; `HEM`, `WIDE` and nyf15 in `coat.py` are set by eye. See them all: `tests/people.html?who=nym05,nym05,…&twins=1`.

The finest body casts no shadow of its own: `C.show` in `js/chars.js` keeps `LOD1` there as well, on layer 2, which only the sun's shadow camera sees. `RP.Chars.LEAN = false` turns that off, to compare.

Shaders: `ready` in `js/chars.js` builds what a body needs as soon as it is loaded, `C.also` in `js/wear.js` names what is put on later (pack, hat). A new material for people goes into one of the two; `tests/hitch-check.js` fails if one is first built when somebody is seen.

**Noses, necks and hairlines.** `pack.mjs` brings back noses that stand out too far (`nose()`: a fit to a picture from the front can't see it) and rounds every tip; `neck()` gives the neck the chest's normals where the two skins cross, or the light draws the crossing. `skin.py` paints the hairline soft and takes the photograph's own locks off forehead and temple; `build.py` `even()` takes straight steps out of the body's skin with a median. `tones` in the GLB (skin, then hair paint, linear) let `shadeOwn` in `js/chars.js` tell how far a point of the scalp is painted: the picture's alpha can't say it, `js/squeeze.js` drops it. Changing `skin.py` or `build.py` means building all 77 again (about 10 minutes, four at a time).

Necks, collars and long hair (version 12): `build.py` gives the lower edge of every neck a hem of 35 mm inside the clothes (a collar that stood off the neck showed the street through the gap); `pack.mjs` `meet()` lights
neck and chest from one soft field, so the crossing of the two skins draws no line; `vneck=1` in `who.py` recolours the foot of a deep neckline too. `groom.py` cuts loose hair to a hem line, and `_mat.w` = .5 on a hair card
means long hair: `js/chars.js` then lets its strands end near the end of the card. **Models built before version 12 must not be mixed with this shader.**

Far shapes: five a body, some 2900, 970, 430, 260 and 140 triangles (`Q` in `js/crowd.js` says from how far). (Version 13): `pack.mjs` `bare()` leaves out what lies wholly under other cloth before the lighter shapes are thinned (trousers came through a jacket); `js/crowd.js` `shell()` keeps the hair outside the skull and gives it lighter
and darker locks. The crowd's one buffer needs about 3500 points a body and grows if it must: full, it throws, and the whole crowd is switched off. `tests/nan-check.js` checks that, and that no body draws a pixel that is not a
number (the glow makes a white ball of it). **Run it after every change to the models.**

The walk (version 14). `js/chars.js` `_legs`: a foot counts as planted by its speed in the body's own frame against how far the body went, so a turn no longer shakes it loose. `beat()`: two passers-by in step within 4 m drift out of it (one 8 % quicker,
one 7 % slower, the stride makes up for it). Old people take shorter, quicker steps (`quick` in `js/motion.js` `take`). `pack.mjs` puts the root bone on the ground and stops if the hips are not at 0.85 to 0.98 m: nyf10 had its root 1.19 m
under the pavement, so the engine took it for a giant and it skated. `tests/walk-check.js` measures the street (at least one foot still in every moment, nobody in step for long, how often somebody moves another way than they face),
`tests/arms-check.js` forearms inside coats, in six ways of walking. **Read people near you from `RP.Peds.list`:** the position in `RP.Crowd.list` stands still while somebody has a full body.

**Lamplight on people.** Every material of a person, and of what they carry, goes through `RP.Chars.lit(material, crowd, held)`: it adds the see-through (`RP.Through.on`, not for held things) and a ceiling on the light of lamps, shops and headlights (`RP.Chars.LAMPS`: from where it is pressed together, and what it never passes). Without it a face two metres before a car was a white patch.

**Brows.** Seven faces had eyebrows that met over the nose in one dark bar (it is in their pictures). `C.BROWS` in `js/chars.js` says how much skin comes back between them; the shader does it, the models are as they were. Measured from the ground: `u.h - 0.112` is the height of the eyes (`userData.eyes` counts from the head bone).
