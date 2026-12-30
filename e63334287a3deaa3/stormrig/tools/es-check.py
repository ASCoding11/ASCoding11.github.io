"""Lists every text the game can show that has no Spanish in js/es.js: python3 tools/es-check.py
Reads the strings out of the scripts (skipping comments and regular expressions), keeps those that look like words for people, and
compares them with es.js; spoken lines are compared by id. Prints nothing but a count when all is well; exit code 1 when something is missing."""
import glob, os, re, sys
JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js')
SKIP = {'es.js', 'render.js', 'water.js', 'mat.js', 'audio.js', 'anim.js', 'chars.js', 'rig.js', 'fx.js', 'cam.js', 'poses.js', 'props.js', 'rag.js', 'world.js'}
NOT_WORDS = {'BUTTON', 'ControlLeft', 'AltLeft', 'MetaLeft', 'scaleX(', '(prefers-reduced-motion: reduce)', '(prefers-reduced-motion:reduce)', 'Condensed', 'W A S D', 'LB', 'RB', 'LT', 'RT', 'L3', 'INPUT', 'SELECT', 'TEXTAREA', 'Stone', 'aQ', 'YXZ', 'Left_click', 'Right_click', 'Space C', 'Head', '\n', ',0px) + ', 'calc(env(safe-area-inset-right,0px) + '}


def strings(s):
    i, n, prev, out = 0, len(s), '', []
    while i < n:
        c = s[i]
        if s.startswith('/*', i): i = s.find('*/', i) + 2; continue
        if s.startswith('//', i): j = s.find('\n', i); i = n if j < 0 else j; continue
        if c in '\'"':
            j, b = i + 1, ''
            while s[j] != c:
                if s[j] == '\\': b += {'n': '\n'}.get(s[j + 1], s[j + 1]); j += 2
                else: b += s[j]; j += 1
            out.append((b, s[max(0, i - 28):i])); i, prev = j + 1, c; continue
        if c == '/' and prev in '(,=:[!&|?{};+':
            j, k = i + 1, False
            while s[j] != '/' or k:
                if s[j] == '\\': j += 2; continue
                k = True if s[j] == '[' else False if s[j] == ']' else k; j += 1
            i, prev = j + 1, '/'; continue
        if not c.isspace(): prev = c
        i += 1
    return out


es = open(os.path.join(JS, 'es.js'), encoding='utf8').read(); cut = es.index('window.SR_ES'); got = [t for t, _ in strings(es[:cut])]; keys = set(got[0::2]); ids = set(re.findall(r'\b((?:c\d|x)_\w+):', es[cut:])); miss = []
for f in sorted(glob.glob(JS + '/*.js') + glob.glob(JS + '/levels/*.js')):
    if os.path.basename(f) in SKIP: continue
    src = open(f, encoding='utf8').read()
    if f.endswith('lines.js'): src = src[src.index('SR.GIST'):src.index('SR.FEEL')]   # (what is spoken goes by its id, below; this is what the slides say)
    for t, before in strings(src):
        if t in keys or t in NOT_WORDS or len(t) > 60 and ' ' not in t or not re.search(r'[A-Za-z]{2}', t) or re.search(r'[<>;=]|gl_|vec[234]|^#|assets/|https?:|rgba|Condensed|Display', t) or re.match(r'^[a-z_][A-Za-z0-9_\-./:#%*]*$', t) or re.match(r'^(Key|Arrow|Digit|Numpad|Mouse|Shift|Enter|Escape|Space|Tab|Backspace|Mesh)[A-Za-z0-9]*$', t): continue
        if re.match(r'^[a-z0-9 _\-.#:,()\[\]%]*$', t) and not re.search(r'(SR\.T|SR\.t|txt|btn|tip|goal|toast)\($|label: $', before): continue
        miss.append(os.path.basename(f) + ': ' + t)
lines = set(re.findall(r'\b((?:c\d|x)_\w+): \[', open(os.path.join(JS, 'lines.js'), encoding='utf8').read())); miss += ['line ' + i for i in sorted(lines - ids)] + ['no such line ' + i for i in sorted(ids - lines)]
print('\n'.join(sorted(set(miss)))); print(len(keys), 'texts,', len(ids), 'lines,', len(set(miss)), 'missing'); sys.exit(1 if miss else 0)
