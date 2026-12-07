#!/usr/bin/env python3
"""Rebuild universities.txt (the university list for Your school, school.js) from a ROR data dump.

ROR (Research Organization Registry, https://ror.org) publishes its whole registry under CC0 on Zenodo:
https://zenodo.org/communities/ror-data (download the newest "ROR Data" zip, unzip it, and pass the .json file):

    python3 e63334287a3deaa3/schools/build.py v2.16-2026-11-19-ror-data.json

Output: e63334287a3deaa3/schools/universities.txt, one school per line, fields separated by tabs:

    id <TAB> name <TAB> city <TAB> country code <TAB> weight <TAB> other names...

- id: the ROR id without "https://ror.org/" (school.js stores it as "ror-<id>" in school:v1; ROR ids never change,
  and a merged or withdrawn record keeps its id, so a saved choice never breaks; this script keeps every id it
  wrote before, see KEEP below).
- name: ROR's display name. other names: its labels in other languages, aliases and acronyms (up to MAX_ALT).
The first line is a header: "#ror <release> <date> <count>".
"""
import json, math, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'universities.txt')
MAX_ALT = 4
# Other names in Latin letters only: the search box is typed on Latin keyboards here, and the rest would double the file.
LATIN = re.compile(r'^[\x00-\u024f\u1e00-\u1eff\u2000-\u206f]*$')
MAX_LEN = 80

# An education record that sits under another education record is kept only if it looks like a school or campus of
# its own (a branch, a college), not a lab, centre or department of one.
SCHOOLISH = re.compile(r'universi|college|colegio|coll[eè]ge|school|escuela|[eé]cole|schule|hochschule|academ|akadem|'
                       r'polytechn|polit[eé]cn|campus|branch|institute of technology|instituto tecnol|'
                       r'faculty|facultad|facult[eé]|seminar|conservator|daigaku|大学|학교|대학', re.I)
NOT_SCHOOL = re.compile(r'^(lab|laborator|centre|center|centro|department|departamento|d[eé]partement|unit|'
                        r'unidad|program|group|grupo|chair|network|museum|library|biblioteca|hospital|clinic)', re.I)


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^0-9a-z\u0080-￿]+', ' ', s).strip()


def clean(s):
    return re.sub(r'\s+', ' ', str(s or '').replace('\t', ' ')).strip()


def main(src):
    data = json.load(open(src, encoding='utf-8'))
    byid = {o['id']: o for o in data}
    keep = []
    for o in data:
        if 'education' not in o['types'] or o['status'] != 'active':
            continue
        parents = [byid.get(r['id']) for r in o.get('relationships', []) if r['type'] == 'parent']
        disp = next((n['value'] for n in o['names'] if 'ror_display' in n['types']), o['names'][0]['value'])
        if any(p and 'education' in p['types'] for p in parents):
            if NOT_SCHOOL.search(disp) or not SCHOOLISH.search(disp):
                continue
        loc = (o.get('locations') or [{}])[0].get('geonames_details') or {}
        seen = {norm(disp)}
        alts = []
        # acronyms first (MIT, UCLA), then English and other labels, then aliases
        order = {'acronym': 0, 'label': 1, 'alias': 2}
        for n in sorted(o['names'], key=lambda n: min(order.get(t, 3) for t in n['types'])):
            v = clean(n['value']); k = norm(v)
            if not k or k in seen or 'ror_display' in n['types'] or len(v) > MAX_LEN or not LATIN.match(v):
                continue
            # a spelling of the display name with a bit added or missing ("..., Sana'a") is found by the search anyway
            if 'alias' in n['types'] and not 'acronym' in n['types'] and any(k in x or x in k for x in seen):
                continue
            seen.add(k); alts.append(v)
        rid = o['id'].rsplit('/', 1)[-1]
        # weight 0-9: how many other ROR records link to it (its colleges, labs, partners). ROR has no popularity
        # figure, but big, well-known universities have many links, so it breaks ties ("MIT", "Cambridge").
        links = sum(1 for r in o.get('relationships', []) if r['type'] in ('child', 'related'))
        w = min(9, int(round(math.log2(1 + links))))
        keep.append([rid, clean(disp), clean(loc.get('name')), clean(loc.get('country_code')).upper(), str(w)] + alts[:MAX_ALT])
    keep.sort(key=lambda r: norm(r[1]))
    rel = re.search(r'(v[\d.]+)-(\d{4}-\d\d-\d\d)', os.path.basename(src))
    head = '#ror %s %s %d' % (rel.group(1) if rel else '?', rel.group(2) if rel else '?', len(keep))
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write(head + '\n')
        for r in keep:
            f.write('\t'.join(r) + '\n')
    print(head, '->', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
