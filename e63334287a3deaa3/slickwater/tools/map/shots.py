"""Makes assets/map/shots/<key>.webp from the pictures tools/map/shots.js took, and writes their list into js/map.js.   python3 tools/map/shots.py /folder/ [key ...: leave these out]"""
import sys, glob, os, re
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); out = here + '/../../assets/map/shots'; os.makedirs(out, exist_ok=True); skip = sys.argv[2:]; keys = []
for f in sorted(glob.glob(sys.argv[1] + '/*.jpg')):
    k = os.path.basename(f)[:-4]
    if k in skip: continue
    if max(b for a, b in Image.open(f).convert('RGB').getextrema()) < 90: print('BLACK, take it again:', k); continue
    Image.open(f).convert('RGB').resize((480, 270), Image.LANCZOS).save(f'{out}/{k}.webp', quality=62, method=6); keys.append(k)
keys = sorted(os.path.basename(f)[:-5] for f in glob.glob(out + '/*.webp'))   # (the ones taken earlier stay)
js = here + '/../../js/map.js'; s = open(js).read(); s = re.sub(r"Mp\.PICS = '[^']*'\.split\(' '\)|Mp\.PICS = \[\]", "Mp.PICS = '" + ' '.join(keys) + "'.split(' ')", s, count=1); open(js, 'w').write(s); print(len(keys), 'pictures', sum(os.path.getsize(f'{out}/{k}.webp') for k in keys) // 1024, 'KB')
