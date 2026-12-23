"""credits.py: writes credits/sound.md from the list of recordings in assets/sound/index.json. Run it in slickwater/ after build.py."""
import json,re
X=json.load(open('assets/sound/index.json')); by={}
for k,v in X.items():
    for f in v.get('from',[]): by.setdefault(f,[]).append(k)
def rows(pre): return sorted((f,p) for f,p in by.items() if f.startswith(pre))
def nm(f): return re.sub(r'\.(flac|wav|mp3|ogg)$','',f.split('/')[-1]).replace('_',' ').replace('  ',' ').strip()
W=open('credits/sound.md','w'); w=lambda s='':W.write(s+'\n')
w('# Credits: sound'); w(); w('Every recording here may be used, changed and shared by anyone, for anything: CC0 1.0 or the Public Domain Mark. No credit is asked. Thank you anyway. `tools/sound/get.py` fetches them again and `tools/sound/build.py` cuts them into the packs in `assets/sound/` (the pack each one went into is in brackets). Everything without a recording is made by our own code.'); w()
w('## Guns'); w(); w('**The Free Firearm Sound Library** by Ben Jaszczak and others (Still North Media), [on OpenGameArt](https://opengameart.org/content/the-free-firearm-sound-library), CC0 1.0. Recordings used:'); w()
for f,p in rows('ffsl/'): w('- %s, take %s (%s)'%(f.split('/')[-2],nm(f),', '.join(p)))
w(); w('## New York'); w(); w('Field recordings from **[radio aporee ::: maps](https://aporee.org/maps/)**, each published with the Public Domain Mark and kept by the Internet Archive. By Piotrek Zyla, Peter Stets, Carlo Patrao, David Pitt, Dia Dipasupil and others; each page names its own author. Where people can be heard, several stretches are laid over each other so that no conversation can be followed.'); w()
for f,p in rows('ny/'): i=f.split('/')[1]; w('- [%s](https://archive.org/details/aporee_%s) (%s)'%(nm(f),i,', '.join(p)))
w(); w('## Film sound libraries'); w(); w('The **University of Southern California** optical sound-effects libraries (SSE Library, Red Library, Gold Tapes), given to the public domain (CC0 1.0) and kept by the [Internet Archive](https://archive.org/search?query=SSE_Library).'); w()
for f,p in rows('usc_'): w('- %s (%s)'%(nm(f),', '.join(p)))
w(); w("## The Designer's Choice"); w(); w("By **Nicholas Judy**, CC0 1.0, [Internet Archive](https://archive.org/details/designers-choice-complete)."); w()
for f,p in rows('dc/'): w('- %s (%s)'%(re.sub(r' Nicholas Judy TDC','',nm(f)),', '.join(p)))
w(); w('## BigSoundBank'); w(); w('By **Joseph Sardin**, [bigsoundbank.com](https://bigsoundbank.com/), CC0 1.0. Sound numbers: '+', '.join('%s (%s)'%(nm(f),', '.join(p)) for f,p in rows('bsb/'))+'.'); w()
w('## The radio and the score'); w()
w('All the music was written for this game, note by note, in `tools/sound/songs.py`; no real song is played or copied. It is played by code on these instruments, and on synthesizers and a guitar amplifier written in `tools/sound/band.py`:'); w()
w('- **[University of Iowa Electronic Music Studios](https://theremin.music.uiowa.edu/MIS.html)**: piano, guitar, double bass, vibraphone, trumpet, trombone, saxophone, violin, cello, cymbals and hand percussion. "May be downloaded and used for any projects, without restrictions."')
w('- **Drums by Patrick Callan** ([one](https://archive.org/details/public_domain_drum_samples_pack_for_upcoming_2026_album), [two](https://archive.org/details/HeatDish)), Public Domain Mark. He asks to be named.'); w()
w('The hosts, the adverts, the news and what people shout in the street were written for this game in `tools/sound/words.py` and `street.py`. **Nobody is speaking: the voices are made by a computer**, [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), and are not meant to sound like any real person. The stations, their frequencies, artists and shops are invented.'); w()
w('## Looked at and left out'); w(); w('- Freesound, Kenney and Sonniss could not be reached from where this was made; copies of the Sonniss bundles elsewhere were not used, because their licence does not clearly allow the raw files in a public repository.'); w('- Files on the Internet Archive marked CC0 that are plainly parts of commercial sample products were not used, nor were clips in the USC libraries taken from named television series and studios.')
