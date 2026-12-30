"""iowa.py <folder>: fetches the instruments the radio and the score play, and into <folder>/callan the drums of Patrick Callan (Public Domain Mark, Internet Archive). (University of Iowa Electronic Music Studios: "may be downloaded and used for any projects, without restrictions")."""
import sys, os, subprocess, urllib.parse
from concurrent.futures import ThreadPoolExecutor
B = 'https://theremin.music.uiowa.edu/sound files/MIS/'; O = sys.argv[1]
F = ['Piano_Other/piano/Piano.%s.%s.aiff' % (d, n) for d in ('mf', 'ff') for n in ('C2 Eb2 Gb2 A2 C3 Eb3 Gb3 A3 C4 Eb4 Gb4 A4 C5 Eb5 Gb5 A5 C6 Eb6 Gb6' if d == 'mf' else 'C2 Gb2 C3 Gb3 C4 Eb4 Gb4 A4 C5 Eb5 Gb5 A5 C6').split()]
F += ['Piano_Other/guitar/Guitar.%s.%s.stereo.aif' % (d, s) for d in ('mf', 'ff') for s in 'sulE.E2B2 sulA.A2B2 sulA.C3B3 sulD.D3B3 sulG.G3B3 sulB.B3 sulB.C4B4 sulB.C5Gb5'.split()]
F += ['Strings/doublebass/Bass.pizz.mf.%s.aiff' % s for s in 'sulE.E1B1 sulA.A1B1 sulA.C2B2 sulD.D2B2 sulD.C3B3 sulG.G2B2 sulG.C3B3'.split()]
F += ['Percussion/Vibraphone/Vibraphone.%s.%s.aif' % (d, s) for d in ('sustain.ff',) for s in ('C3B3', 'C4B4', 'C5B5', 'C6F6')]
F += ['Brass/Bbtrumpet/Trumpet.%s.%s.aiff' % (d, s) for d in ('vib.mf', 'novib.ff') for s in ('E3B3', 'C4B4', 'C5B5')] + ['Brass/tenortrombone/TenorTrombone.ff.%s.aiff' % s for s in ('C3B3', 'C4B4')]
F += ['Woodwinds/altosaxophone/AltoSax.Vib.%s.%s.aiff' % (d, s) for d in ('mf', 'ff') for s in ('Db3B3', 'C4B4', 'C5Ab5')] + ['Strings/violin/Violin.arco.mf.%s.aiff' % s for s in ('sulG.G3B3', 'sulD.D4A4', 'sulA.A4B4', 'sulA.C5C6', 'sulE.E5B5')] + ['Strings/cello/Cello.arco.mf.%s.aiff' % s for s in ('sulD.D3B3', 'sulA.A3B3')]
F += ['Percussion/cymbals/hihat/hihat.%s.aif' % s for s in ('normal.ff', 'normal.mf', 'shoulder.ff', 'shoulder.mf', 'footclose.ff', 'footsplash.ff', 'bell.ff')] + ['Percussion/cymbals/suspended cymbals/stick/%s.aif' % s for s in ('21ride.stick.normal.mf', '21ride.stick.normal.ff', '21ride.stick.bell.mf', '18crash.stick.shoulder.ff', '18crash.stick.shoulder.mf')]
F += ['Percussion/hand percussion/claves/clave1.mf.aif', 'Percussion/hand percussion/claves/clave3.mf.aif', 'Percussion/hand percussion/guiro/guiro.away.mf.aif', 'Percussion/hand percussion/guiro/guiro.toward.mf.aif', 'Percussion/tambourines/tambourine1.normal.mf.aif', 'Percussion/tambourines/tambourine2.normal.mf.aif']
def get(f):
    o = O + '/' + os.path.basename(f)
    if not os.path.exists(o):
        r = subprocess.run(['curl', '-sf', '-m', '100', '-o', o + '.part', B.replace(' ', '%20') + urllib.parse.quote(f)]);
        if r.returncode: return 'MISSING ' + f
        os.rename(o + '.part', o)
print('\n'.join(x for x in ThreadPoolExecutor(6).map(get, F) if x)); print(len(os.listdir(O)), 'files')

import json, re
D = O + '/callan'; os.makedirs(D, exist_ok=True); L = []
for i in ('public_domain_drum_samples_pack_for_upcoming_2026_album', 'HeatDish'):
    for f in json.loads(subprocess.run(['curl', '-s', '-m', '60', 'https://archive.org/metadata/' + i], capture_output=True).stdout)['files']:
        if f['name'].lower().endswith('.wav') and not re.search('casio|-52', f['name'], re.I): L.append((i, f['name']))      # (his recordings of other makers' instruments are left alone)
def drum(a):
    o = D + '/' + re.sub(r'[^A-Za-z0-9.]+', '_', a[1]).lower(); return os.path.exists(o) or subprocess.run(['curl', '-sfL', '-m', '90', '-o', o, 'https://archive.org/download/%s/%s' % (a[0], urllib.parse.quote(a[1]))]).returncode == 0
print(sum(ThreadPoolExecutor(6).map(drum, L)), 'drums')
