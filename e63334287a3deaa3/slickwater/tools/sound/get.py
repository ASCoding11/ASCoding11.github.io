"""get.py <folder> [group ...]: fetches the recordings build.py cuts (3 GB in all; every one free to use, see credits/sound.md).

Everything goes into its own folder under <folder>, outside the repo. Nothing downloaded is ever run.
The gun library is one 7z archive: unpack it with  7z x full.7z  inside <folder>/ffsl.
"""
import sys, json, re, os, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
UA = {'User-Agent': 'Mozilla/5.0'}
ARCHIVE = {   # folder: (archive.org item, which files), all CC0 1.0 (USC optical-effects tapes and The Designer's Choice)
    'usc_steps': [('Red_Library_Footsteps_3', r'R11-(01|02|03|05|06|07|08|09|11|13|14|15|17|18)'), ('Red_Library_Footsteps_4', r'R11-(35|37|39|41|42)|R16-28|R17-(11|22)|R18-15|R19-(07|18|19)|R20-06|R22-31|R26-12|R27-4|R30-17')],
    'usc_doors': [('GOLD_TAPE_31_Doors', r'G31-(01|02|04|05|06|09|10|14|15|18|19|22|26|27|28|29|44|45|42)')], 'usc_sirens': [('Red_Library_Sirens', r'R18-(27|43|55|56|42)|R16-18')],
    'usc_cars': [('GOLD_TAPE_13.2_Sports_Cars_Race_Cars', r'(04|05|09|10|11|12)-'), ('Red_Library_Cars_3', r'R04-(19|21|15|16)|R16-59|R20-(18|38)')], 'usc_trucks': [('GOLD_TAPE_14_Trucks', r'(03|05|07|08|12|22|25|11)-')],
    'usc_foley': [('Red_Library_Foley_Props_1', r'R02-47|R16-(44|38)|R17-(17|20|26)')], 'usc_trains': [('SSE_Library_TRAINS', 'BRAKE|CLACK')], 'usc_thunder': [('SSE_Library_WEATHER', 'THUNDER')], 'usc_heli': [('GOLD_TAPE_36_Helicopters', '-0[1-6]-')],
    # what single places sound like (build.py bridge, bells, water, town, things, rotor)
    'usc2/SSE_Library_WATER': [('SSE_Library_WATER', r'Steam.or.air|Fire.Hose')], 'usc2/SSE_Library_HORNS': [('SSE_Library_HORNS', r'LA.Harbor')], 'usc2/SSE_Library_AMBIENCE': [('SSE_Library_AMBIENCE', r'playground.outdoors')], 'usc2/SSE_Library_BOATS': [('SSE_Library_BOATS', r'against.dock')], 'usc2/SSE_Library_AIRCRAFT': [('SSE_Library_AIRCRAFT', r'in.hover')], 'usc2/SSE_Library_ALARMS': [('SSE_Library_ALARMS', r'Old.style')], 'usc2/SSE_Library_BELLS': [('SSE_Library_BELLS', r'Glass.bell')], 'usc2/GOLD_TAPE_53_54_Water': [('GOLD_TAPE_53_54_Water', r'G54-04')], 'usc2/GOLD_TAPE_19_20_Bells_Buzzers': [('GOLD_TAPE_19_20_Bells_Buzzers', r'G19-15|G20-07')], 'usc2/GOLD_TAPE_38_Horses': [('GOLD_TAPE_38_Horses', r'G38-10')], 'usc2/Red_Library_Bells_Horns_Whistles': [('Red_Library_Bells_Horns_Whistles', r'R28-05')], 'usc2/Red_Library_Animals_Birds': [('Red_Library_Animals_Birds', r'R01-71|R04-4[68]')], 'usc2/Red_Library_Machines_1': [('Red_Library_Machines_1', r'R09-32')], 'usc2/Red_Library_Foley_Props_2': [('Red_Library_Foley_Props_2', r'R18-29')], 'usc2/Red_Library_Doors': [('Red_Library_Doors', r'R09-4[34]')],
    'usc_guns': [('SSE_Library_GUNS', '.')], 'usc_bullets': [('SSE_Library_BULLETS', '.')], 'usc_fight': [('SSE_Library_FIGHT', '.')], 'dc': [('designers-choice-complete', 'DOORS|FIGHT|FOOTSTEPS|GLASS|METAL|VEHICLES|KEYS|COIN|LOCK|ELEVATOR|EXPL|CRASH|RAIN|PIGEON|Pigeon')],
}
SOUNDBANK = '0148 0187 0189 0257 0258 0260 0476 0534 0600 0840 0841 0967 1145 1146 1147 1289 1290 1293 1339 1357 1359 1494 1501 1511 1524 1526 1591 1985 1986 1987 2369 2371 2721 3039 3041 3593 3594'.split()   # bigsoundbank.com, CC0
APOREE = '31474_36164 45099_51239 53316_60922 56095_64135 57942_66363 15590_18143 19153_22239 21692_25215 21693_25216 33902_38997 34428_39580 39183_44758 46717_53061 48073_54680 52793_60312 56099_64139 56398_64514 58234_66787 58913_67596 59760_68605 62700_72137 62776_72222 63701_73353 63701_73367 63719_73382 63719_73383 63719_73386 63719_73408 63719_73409 63719_73411 63720_73377 63722_73379 63727_73393 63737_73417 63738_73418 63741_73423 66536_76936 66537_76937 66548_76952 66552_76956 66598_77005 66604_77012 66671_77092 67840_78527'.split()  # radio aporee maps, public domain
GUNS = 'https://opengameart.org/sites/default/files/Prepared%20SFX%20Library.7z'
def fetch(u, p):
    if os.path.exists(p) and os.path.getsize(p) > 1000: return p
    os.makedirs(os.path.dirname(p), exist_ok=True)
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120) as r, open(p + '.part', 'wb') as o:
                while b := r.read(1 << 20): o.write(b)
            os.rename(p + '.part', p); return p
        except Exception as e: err = e
    return 'FAILED %s %s' % (u, err)
def item(name, rx, out):
    d = json.load(urllib.request.urlopen('https://archive.org/metadata/' + name, timeout=60)); f = [x['name'] for x in d['files']]
    n = [x for x in f if re.search(rx, x) and x.lower().endswith('.flac')] or [x for x in f if re.search(rx, x) and x.lower().endswith('.mp3')]
    return [('https://archive.org/download/%s/%s' % (name, urllib.parse.quote(x)), os.path.join(out, re.sub(r'[^A-Za-z0-9._-]+', '_', x))) for x in n]
if __name__ == '__main__':
    D, want, L = sys.argv[1], sys.argv[2:], []
    for k, v in ARCHIVE.items():
        if not want or k in want:
            for n, rx in v: L += item(n, rx, os.path.join(D, k))
    if not want or 'ny' in want:
        for i in APOREE: L += item('aporee_' + i, '.', os.path.join(D, 'ny', i))[:1]
    if not want or 'bsb' in want: L += [('https://bigsoundbank.com/UPLOAD/%s/%s.%s' % (e, i, e), os.path.join(D, 'bsb', i + '.' + e)) for i in SOUNDBANK for e in (['ogg'] if int(i) < 850 and i not in ('0840',) else ['flac'])]
    if not want or 'ffsl' in want: L.append((GUNS, os.path.join(D, 'ffsl', 'full.7z')))
    with ThreadPoolExecutor(6) as ex: R = list(ex.map(lambda a: fetch(*a), L))
    print(len(L), 'files', [r for r in R if r.startswith('FAILED')])
