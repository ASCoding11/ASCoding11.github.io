# jarvis

`jarvis/` · [All notes](../../README.md)

Jarvis: a 3D engineering workbench you talk to or type to (plain JavaScript, no backend, no ads). It has its own blueprint look (one
typeface, Mona Sans, in `vendor/fonts/`) and doesn't load `site.css` or `theme.js`.

**Don't edit the files in `jarvis/` by hand.** They are a copy made by `page/pack.py --site` in the `jarvis` folder of Arjun's
`miscellaneous-` repo, which also makes a private version for claude.ai. Change it there, pack it again and copy the folder over, keeping
the three `preview` pictures here. Its tests and design notes are there too.

- `main.js`: the page. `grammar.js` turns set commands ("blow it up", "zoom in on the gripper") into actions, `simple.js` makes single
  shapes ("a brass gear with 40 teeth"), and `designs.json` holds ten ready-made machines. For anything else, the page writes a question to
  paste into Claude, and builds the answer pasted back. It never sends anything to Claude itself.
- `bench.js`, `geometry.js`: the 3D view (three.js) and the solids (Manifold), both our own copies in `vendor/`.
- `flow.js` and `air.js`: the progress panel and the 3D scene while something is being made. Your words float round the model, and a ring
  fills as parts land. `rooms.js` opens other parts of this site by name ("open the games"); the list is `rooms.json`.
- `prompt.js`, `rules.js` and `sheet.js`: "make me a prompt for ..." turns rough speech into something to paste into Claude. The page never sends it.
- `alone.js`: Chrome's own speech recognition, and saving in localStorage (`jarvis-…`). In Chrome, Google turns speech into words.
- `talk.js` and `speech/`: Jarvis's voice. Every line that never changes is a recording (`spoken.mp3`, with `spoken.json` saying where each
  line starts), made with Kokoro-82M by hexgrad (https://huggingface.co/hexgrad/Kokoro-82M, Apache 2.0, voice `bm_lewis`), the same set
  the ASCoding film uses. It never asks the browser to speak: a page can ask for a voice but not make sure of it, and one visitor who should
  have heard a British man heard a woman. A line with a name in it uses a
  shorter recording, and one with no recording is only shown on the screen.
- `door.js`: lets someone with their own Jarvis page on claude.ai be taken there when the page recognises their voice. They paste a setup
  from that page once (⌘V anywhere). It's kept in localStorage (`jarvis-own`), with their voiceprint. Only then does the page start
  listening by itself, and what they say goes to their own page in its address. For everyone else, nothing changes. Nothing about anybody
  is in this repo.
- `voice/`: the voice check. It runs in a worker with ONNX Runtime Web. It has two speaker models from 3D-Speaker (Apache 2.0, shrunk
  to 8 bits) and Silero's speech detector (MIT). The biggest file is 15 MB; Cloudflare refuses anything over 25 MB. They only load
  when someone teaches it their voice or has already.

**The voice check** gives one of three answers: you (do it), not sure ("Say that again?", then **That was me**), or someone else (ignored).
On recordings of about 250 people it had never heard, it refused at least 99 in 100 commands from most other people. From the three most
similar voices, up to 5 in 100 got through. The owner was heard 97 to 100 times in 100 when speaking close up with at most one repeat, 86 in
a different recording, and 58 through a microphone across a real room. So don't call it security, or "99% accurate", on the site.

**Test me** (in the voice panel) has them say 20 short lines and sets how strict to be from their own voice. After that, the most similar
of 60 other people got 0.8 in 100 whole sentences through instead of 8.7, and the owner still 99.9. Of single words, 0.6
in 100 got through instead of 4.9, but the owner has to repeat nearly half of them.
Someone else can try to get past too (10 lines). From their scores it works out how often they'd really get past, gets stricter until it's
under 1 in 100 whole sentences, and says so if it can't promise that. Nothing of their voice is kept. All of it stays in the browser, like the voiceprint.

`where.js` can hold a link to a copy of Jarvis on claude.ai where visitors use their own Claude account (`sharedAt`). It's empty until
that copy has been shared, and until then the page doesn't mention it. This website can't offer Claude's sign-in itself: Anthropic doesn't
allow it.
