#!/usr/bin/env python3
"""Download the scanned surfaces the city is made of (all CC0: ambientCG and Poly Haven) for pack.py.

    python3 -I fetch.py <empty folder>

Fills <folder>/<layer>/{color,normal,rough,height,ao}.jpg at 1K for every layer of layers.json.
"""
import concurrent.futures as cf, io, json, os, sys, urllib.request, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'texture-fetch/1.0'}


def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()


def one(l, out):
    d = os.path.join(out, l['name'])
    os.makedirs(d, exist_ok=True)
    site, name = l['src'].split(':')
    if site == 'ambientcg':
        z = zipfile.ZipFile(io.BytesIO(get('https://ambientcg.com/get?file=%s_1K-JPG.zip' % name)))
        for n in z.namelist():
            for k, t in (('_Color', 'color'), ('_NormalGL', 'normal'), ('_Roughness', 'rough'), ('_Displacement', 'height'), ('_AmbientOcclusion', 'ao')):
                if n.endswith(k + '.jpg'):
                    open(d + '/' + t + '.jpg', 'wb').write(z.read(n))
    else:
        f = json.loads(get('https://api.polyhaven.com/files/' + name))
        for k, t in (('Diffuse', 'color'), ('nor_gl', 'normal'), ('Rough', 'rough'), ('Displacement', 'height'), ('AO', 'ao')):
            if f.get(k):
                v = f[k]['1k'].get('jpg') or f[k]['1k'].get('png')
                open(d + '/' + t + '.jpg', 'wb').write(get(v['url']))
    return l['name']


with cf.ThreadPoolExecutor(8) as p:
    for r in p.map(lambda l: one(l, sys.argv[1]), json.load(open(os.path.join(HERE, 'layers.json')))):
        print(r)
