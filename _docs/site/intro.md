# intro

`intro/` · [All notes](../../README.md)

the intro film (December 2026, owner request): about 37 seconds of the two campuses behind the site, then the
ASCoding logo, with the logo's two animals in it, a narrator and music. Five shots: Harper Memorial Library and
Rockefeller Chapel (Hyde Park, Chicago, morning light; a phoenix flies through both), Nassau Hall and Blair Arch
(Princeton, autumn; a tiger comes slantwise down the lawn in front of Nassau Hall, then runs past the camera, up the
steps and through the arch into the low sun), and the logo on a dark mirror floor, which waits unlit until the tiger
leaps into its orange half and the phoenix dives into its maroon half.

**It is a video** (since the third cut; before that it was drawn live in the browser, and its narrator was the
browser's own speaking voice, which an iPhone on silent never played). `film-wide.mp4` (1600 × 800, for ordinary
screens, shown with bars above and below) and `film-tall.mp4` (900 × 1600, for a phone held upright) are the same
film framed twice, 24 frames a second, H.264 with an AAC soundtrack: the narrator, an orchestral score and effects
(wings, the tiger's footfalls timed to its stride, the two strikes on the logo). The picture fades out at 36.6 s and
the last chord rings to 39 s.

**The player** is `player.js`: `window.ASIntro.play({ sound, patience, onEnding, onDone(why) })` puts the video over
the page with the names of the places, the narrator's lines as text (`PLACES` and `LINES`, timed in seconds of the
film; written for this site, they name the places and claim no tie to either university, and there are no seals or
logos), the closing title, and the Sound (or M) and Skip (or Esc) buttons. The words are drawn by the page, not
baked into the picture. `why` is `end`, `skip`, `slow` (it never started, or stopped arriving) or `fail` (the
browser can't play it).

**Sound:** a browser won't let a page make noise unasked, so a film started without a press is silent until the
Sound button is used; started from inside a click or tap (`sound: true`: "Watch the trailer" on the home page, and
"Watch the film" on `intro/`) it plays with its sound, on an iPhone too, silent switch or not, because the video's
`play()` is called in the tap itself. That is why the home page fetches `player.js` just after it loads: the tap
must not have to wait for it. Turning the sound off is remembered in `localStorage` as `as:intro:mute`. A hidden tab
pauses the film; nothing runs until `play()` is called, and afterwards it takes everything down again.

**On the home page:** it never plays by itself (owner request, 23 December 2026; before that it opened the page on a
browser's first visit, and `/?intro` forced it). It has a small band between the Games band and Outreach
(`.hm-film`: a still from the film, `intro/poster.webp`, and "Watch the trailer"), a link marked
`data-intro-replay`. The script in the `<head>` of `/index.html` listens for any element marked that way, plays the
film in place with its sound, rests the wind tunnel meanwhile by setting `window.__introOn` (`intro:end` on `window`
says the film is fading out), and writes a line in `#intro-note` if the film can't play; with no scripts the link
opens `intro/`. The video itself is only downloaded once it's pressed. The old `as:intro` key in `localStorage` is
no longer read. `intro/index.html` (ascoding11.com/intro, linked from the home page's footer) waits for "Watch the
film" too, then offers "Watch it again" and "Go to the site", and carries the credit line; `noindex`, not in the
sitemap. The service worker leaves the video alone (it never handles requests for part of a file), so the film is
not kept for offline use.

**How the video is made** (to change a shot, the frames are drawn again and the video encoded again; nothing is
built when the site is deployed). The Chicago shots and the logo shot are filmed from `film.js`, the live version,
which is still here for that purpose and opens at `intro/?film` (the developer mode below); visitors never load it.
It draws everything with three.js r187 (`/lib/three/r187/`) from shapes and textures made in code: `film.js` (the
shot list `SHOTS` with every camera path, the light of each shot `LOOKS`, sky, shadows, haze, lens effects and the
closing logo, built from `logo/as-logo-dark-mode.svg`), `kit.js` (`ASKit`: the shape builder, Gothic and Georgian
windows, trees, ivy, grass, leaves), `surfaces.js` (`ASSurf`: stone, slate, glass, bark and leaf textures),
`chicago.js` and `princeton.js` (the two sets, in metres; the buildings are modelled from memory of how they look,
not traced), `creatures.js` (`ASCreatures`: the phoenix, and a tiger made in code that now only marks where the real
one runs and casts its shadow in the logo shot), `worker.js` (builds each set in a Web Worker). Stepping its clock
with `__film.seek(t)` and saving the canvas gives the frames.

**The tiger** in the finished film is not that one: owners asked for a realistic animal, so the two Princeton shots
and the tiger in the logo shot are drawn offline, outside this repo, by the renderer of the site's short
tiger-and-phoenix film, which replays `film.js`'s camera and the tiger's path frame for frame over copies of the
same sets. In that copy Nassau Hall wears the ivy of the Princeton you can walk round (the growing and leaf painting
of `explore/js/vines.js`, fitted to the renderer's builder): green English ivy most of the way up the front between
the windows, in uneven fans, clear of the doorway and the balcony over it. `princeton.js` here still has the kit's
older, sparser vines, and Blair Arch keeps them in the film too, because the walk has no ivy there. Its tiger is an
outside 3D model (see `CREDITS.md`) fitted with a skeleton and 860,000 strands of fur. Its run is not animated by
hand or with sine waves: it is refitted from a second artist's run cycle (also in `CREDITS.md`), a true gallop in
which the four paws land one after another, the back folds and stretches, the head stays level and the tail trails;
each planted paw holds still on the ground (under 1.5 cm of slide in every shot, the steps under the arch included),
the stride lengthens with speed, and no two strides are quite alike. The fast legs blur as on film: each frame of a
tiger shot is drawn four to eight times across a half-open shutter and averaged.

**Only pictures of that model are published, in the video; its files must never be added to the repo.** The
soundtrack is made offline too: the narrator is the open-source Kokoro voice model, the score is written as notes
and played with the FluidR3 GM instrument set, and the effects are synthesised. `CREDITS.md` lists them all; the
credit line is also on `intro/`.

**Testing:** play it with Watch the trailer on the home page, at a wide window and a phone-shaped one (each loads
its own file), and check that nothing plays until it's pressed. `intro/?film` is the live version's developer mode:
`&t=12.5` stops on a time and sets `window.__film` (`seek(t)`, `info()`, `looks`, `relook()`,
`view('x,y,z,tx,ty,tz,fov')`, `canvas`), `&q=0|1|2` forces a quality, `&only=chicago` (or `princeton`, or `x` for
the logo alone), `&v=0` stands the tiger still and `&ph=0.3` holds its stride (`__film.actors` has both animals),
`&nopost`, `&noao`, `&nodof`, `&noworker`, `&bench`. Headless Chrome only has a software renderer, so the live
version is slow there, but a frame at a time is all filming needs.

**Look (December 2026):** the page and the video player's titles use Mona Sans and the site's colours. `film.js` (the
live camera that visitors never open) keeps its old type.
