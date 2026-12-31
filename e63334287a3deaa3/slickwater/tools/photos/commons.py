#!/usr/bin/env python3
"""Photos of real buildings, corners and streets from Wikimedia Commons, to look at while building (never copied into the game or the repo; say in credits/ which ones helped).

Commons sorts Manhattan by street, by corner and by building: "14th Street (Manhattan)", "10th Avenue and 23rd Street, Manhattan", "Buildings on Broadway (Manhattan)",
"Broadway from Canal to 14th Streets", "37 West 22nd Street (Manhattan)", "Buildings on Lexington Avenue (Manhattan)", "Corner buildings in Manhattan, New York City" ...

  python3 -B tools/photos/commons.py cat <folder> "<category>" ...              its subcategories and files
  python3 -B tools/photos/commons.py show <folder> <out.jpg> "<category>" [from] [n]   a sheet of its pictures with their numbers and names (24 at a time)
  python3 -B tools/photos/commons.py one <folder> "<category>" <number> [500|960|1280]  one picture, bigger: prints where it lies
  python3 -B tools/photos/commons.py find <word> ...                            categories whose name has all the words (tools/photos/commons.txt)

<folder> must lie outside the repo: every page and picture is kept there, so nothing is fetched twice. The rules of the site that this file keeps to, and that everybody
who changes it must keep to: only /wiki/ addresses (its API allows strangers ten questions a minute), one thing at a time with a pause, wait as long as a 429 says,
pictures only in the sizes it has ready (250, 500, 960, 1280 dots wide). Nothing about this project or its people goes into the User-Agent."""
import gzip, hashlib, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); UA = {'User-Agent': 'map-tools/1.0', 'Accept-Encoding': 'gzip'}


def fetch(url, pause):
    for i in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60); b = r.read(); time.sleep(pause)
            return gzip.decompress(b) if r.headers.get('Content-Encoding') == 'gzip' else b
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code not in (429, 503): raise
            time.sleep(max(5, int(e.headers.get('Retry-After') or 5)) * (i + 1))
    raise SystemExit('Commons asks us to wait: try again later')


def page(folder, title, hops=3):   # -> {'t': name, 'sub': [categories], 'files': [[name, '']], 'more': there are over 200}
    title = title.replace('_', ' ').strip(); d = folder + '/cat'; os.makedirs(d, exist_ok=True); f = d + '/' + re.sub(r'[^A-Za-z0-9_.,()-]', '~', title)[:180] + '.json'
    if os.path.exists(f): o = json.load(open(f))
    else:
        b = fetch('https://commons.wikimedia.org/wiki/Category:' + urllib.parse.quote(title.replace(' ', '_'), safe="(),_-.'&"), 1.0); s = (b or b'').decode('utf-8', 'replace'); un = lambda m: html.unescape(urllib.parse.unquote(m)).replace('_', ' ')
        o = {'t': title, 'sub': [un(m) for m in re.findall(r'class="CategoryTreeItem">.*?href="/wiki/Category:([^"]+)"', s, flags=re.S)], 'files': [], 'more': 'filefrom=' in s}
        for m in re.finditer(r'<li class="gallerybox".*?</li>', s, flags=re.S):
            a = re.search(r'href="/wiki/File:([^"]+)"', m.group(0))
            if a: o['files'].append([un(a.group(1)), ''])
        r = re.search(r'category-redirect-content.*?href="/wiki/Category:([^"]+)"', s, flags=re.S)
        if r and not o['sub'] and not o['files']: o = {'t': title, 'to': un(r.group(1))}
        json.dump(o, open(f, 'w'))
    return page(folder, o['to'], hops - 1) if 'to' in o and hops else o


def picture(folder, file, wide):
    name = file[0]; d = folder + '/pic'; os.makedirs(d, exist_ok=True); s = re.sub(r'[^A-Za-z0-9_.()-]', '~', name)
    if len(s) > 120: s = hashlib.md5(name.encode()).hexdigest()[:6] + '_' + s[-110:]   # (series of photos often differ in the first words only)
    f = '%s/%d_%s' % (d, wide, s)
    if not name.lower().endswith(('.jpg', '.jpeg', '.png')): return None
    if not os.path.exists(f):
        u = name.replace(' ', '_'); h = hashlib.md5(u.encode()).hexdigest(); q = urllib.parse.quote(u, safe="(),_-.!'"); b = fetch('https://thumb.wikimedia.org/wikipedia/commons/thumb/%s/%s/%s/%dpx-%s' % (h[0], h[:2], q, wide, q if len(u.encode()) <= 160 else 'thumbnail.jpg'), 0.5)
        if b is None: return None
        open(f, 'wb').write(b)
    return f


def main(a):
    if a[:1] == ['find']:
        w = [v.lower() for v in a[1:]]; print('\n'.join(l for l in open(HERE + '/commons.txt', encoding='utf-8').read().split('\n') if all(v in l.lower() for v in w))); return
    if len(a) < 3 or os.path.abspath(a[1]).startswith(os.path.abspath(HERE + '/../../../..')): raise SystemExit(__doc__)
    if a[0] == 'cat':
        for t in a[2:]:
            o = page(a[1], t); print('==', o['t'], '|', len(o['files']), 'files' + (' and more' if o.get('more') else '')); print('   categories:', ' | '.join(o['sub'])); print('\n'.join('   %3d %s' % (i, f[0]) for i, f in enumerate(o['files'])))
    elif a[0] == 'one': print(picture(a[1], page(a[1], a[2])['files'][int(a[3])], int(a[4]) if len(a) > 4 else 960))
    elif a[0] == 'show':
        from PIL import Image, ImageDraw
        o = page(a[1], a[3]); n0 = int(a[4]) if len(a) > 4 else 0; n = min(int(a[5]) if len(a) > 5 else 24, 40); L = o['files'][n0:n0 + n]; W, H = 330, 290; sheet = Image.new('RGB', (6 * W, max(1, (len(L) + 5) // 6) * H), (24, 24, 24)); d = ImageDraw.Draw(sheet)
        for i, f in enumerate(L):
            x, y = i % 6 * W, i // 6 * H
            try: im = Image.open(picture(a[1], f, 330)).convert('RGB'); im.thumbnail((W - 6, H - 30)); sheet.paste(im, (x, y))
            except Exception: pass
            d.text((x + 3, y + H - 28), '%d %s' % (n0 + i, f[0][:50]), fill=(255, 255, 255)); d.text((x + 3, y + H - 15), f[0][50:102], fill=(200, 200, 200))
        sheet.save(a[2], quality=88); print(a[2], len(L), 'of', len(o['files']), 'pictures of', o['t'])
    else: raise SystemExit(__doc__)


if __name__ == '__main__': main(sys.argv[1:])
