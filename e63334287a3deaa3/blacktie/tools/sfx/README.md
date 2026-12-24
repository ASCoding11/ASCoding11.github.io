# How the sound effects are made

`assets/sfx/` holds every sound effect of the game: three MP3s and `sfx.json`, which says where each sound lies in them. They
are built from recordings by the four files here, never edited by hand. `js/audio.js` plays them (its top explains how);
the music isn't here, it is made while you play by `js/music.js`.

| File | What it does |
|---|---|
| `clips.txt` | which part of which recording is used: a name, the FSD50K clip, from and to in seconds, filters and fades |
| `cut.py` | cuts those parts out into one mono WAV each |
| `recipes.js` | the sounds themselves: which cuts are layered, how loud, how bright, with what added in code |
| `dsp.js` | what the recipes work with: filters, envelopes, distortion, echoes, noise and tones |
| `make.js` | runs the recipes, levels every sound and packs them: `own` (your own guns, stereo), `hi` (what is near), `lo` (loops and what is far off, half the sample rate) |

## Making them again

The recordings aren't in the repo (105 clips, about 70 MB). Fetch each clip in `clips.txt` into a folder of its own as
`<id>.wav`, from `https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/dev/<id>.wav` (or `clips/eval/`). Then,
with numpy, scipy and ffmpeg installed:

```sh
python3 -I cut.py <folder with the clips> <folder for the cuts>
node make.js <folder with the cuts> <folder for the pack>          # --wav <folder> also writes every sound as a WAV
cp <folder for the pack>/* ../../assets/sfx/
```

It takes about 15 seconds. Raise `VERSION` in `js/audio.js` afterwards, or browsers keep the old files. The result is the
same every time: nothing in it is left to chance.

## Changing or adding a sound

- A new recording must be **CC0** (each clip of FSD50K has its own licence, in the collection's metadata) and gets its place
  in the table in `CREDITS.md`. Leave out clips with words in them, and clips made from other people's sounds.
- A recipe returns a list of variants. Give everything that is heard often three to six; the player never repeats one twice running.
- Loudness is levelled here, so that every sound comes out of the files about equally loud; how loud it is *in the game* is
  its number in `MIX` at the top of `js/audio.js`. Change it there.
- `make.js --only <pattern> --wav <folder>` makes just the sounds whose names match, to listen to.
