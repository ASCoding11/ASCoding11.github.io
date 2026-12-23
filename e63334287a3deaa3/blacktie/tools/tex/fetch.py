#!/usr/bin/env python3
"""Download the source scans named in layers.json (2K, CC0) for pack.py.

    python3 -I fetch.py <an empty folder>

Poly Haven files come through its public API, ambientCG ones as a zip (only plain image members are taken out).
"""
import json, os, re, subprocess, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
UA = 'asset-fetch/1.0'
MAPS = {'Diffuse': 'color', 'nor_gl': 'normal', 'Rough': 'rough', 'AO': 'ao', 'Displacement': 'height'}
ACG = {'Color': 'color', 'NormalGL': 'normal', 'Roughness': 'rough', 'AmbientOcclusion': 'ao', 'Displacement': 'height'}


def curl(url, out):
    return subprocess.run(['curl', '-sSL', '--fail', '--max-time', '280', '-A', UA, url, '-o', out]).returncode == 0


def polyhaven(i, d):
    files = json.loads(subprocess.run(['curl', '-sS', '--fail', '-A', UA, 'https://api.polyhaven.com/files/' + i],
                                      capture_output=True, check=True).stdout)
    for k, n in MAPS.items():
        if k in files:
            curl(files[k]['2k']['jpg']['url'], os.path.join(d, n + '.jpg'))


def ambientcg(i, d):
    z = os.path.join(d, 'src.zip')
    curl('https://ambientcg.com/get?file=%s_2K-JPG.zip' % i, z)
    with zipfile.ZipFile(z) as f:
        for n in f.namelist():
            m = re.match(r'^%s_2K-JPG_([A-Za-z]+)\.jpg$' % re.escape(i), n)
            if m and m.group(1) in ACG and f.getinfo(n).file_size < 60e6:
                with open(os.path.join(d, ACG[m.group(1)] + '.jpg'), 'wb') as o:
                    o.write(f.read(n))
    os.remove(z)


def main():
    root = sys.argv[1]
    for l in json.load(open(os.path.join(HERE, 'layers.json'))):
        site, i = l['src'].split(':')
        d = os.path.join(root, l['name'])
        os.makedirs(d, exist_ok=True)
        if not os.path.exists(os.path.join(d, 'normal.jpg')):
            (polyhaven if site == 'polyhaven' else ambientcg)(i, d)
        print(l['name'], sorted(os.listdir(d)))


main()
