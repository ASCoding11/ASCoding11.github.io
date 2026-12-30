# stand-in: the same algorithm out of three.js (ShapeUtils), through one long-lived node process
import subprocess, json, os, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../..'))
_p = None
_JS = r"""
globalThis.self=globalThis;globalThis.window=globalThis;globalThis.document={createElementNS:()=>({style:{}})};
require('vm').runInThisContext(require('fs').readFileSync('@ROOT@/lib/three/r187/three.min.js','utf8'));
require('readline').createInterface({input:process.stdin}).on('line',l=>{const [v,e]=JSON.parse(l);let a=0;const r=e.map(q=>{const s=v.slice(a,q).map(p=>new THREE.Vector2(p[0],p[1]));a=q;return s;});
process.stdout.write(JSON.stringify(THREE.ShapeUtils.triangulateShape(r[0],r.slice(1)).flat())+'\n');});
"""
def triangulate_float64(v, e):
    global _p
    if _p is None: _p = subprocess.Popen(['node', '-e', _JS.replace('@ROOT@', ROOT)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    _p.stdin.write(json.dumps([np.asarray(v, float).tolist(), [int(q) for q in e]]) + '\n'); _p.stdin.flush()
    return np.array(json.loads(_p.stdout.readline()), dtype=np.uint32)
triangulate_float32 = triangulate_float64
