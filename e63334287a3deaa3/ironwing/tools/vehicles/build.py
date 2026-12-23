# Ironwing vehicles: build driver.  python build.py OUTDIR [what ...]   (what: fighter raider bomber torpedo dive jet ejet heron | ships | tanker | ground | all)
# Writes one GLB per group into OUTDIR; pack.mjs then compresses and merges them into ../../assets/.
# TEX=2048 (the default; TEX=0 for vertex colours only) bakes the texture sets of the two hero models, the fighter and
# the carrier (texbake.py), into OUTDIR/tex. THREADS (default 2) limits Cycles.
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, lib

TEX = int(os.environ.get('TEX', '2048'))
# how large each aircraft's texture set is, against TEX: whole for the two you fly, half for those you meet in the air
SHARE = {'fighter': 1, 'jet': 1}

def aircraft(kind, out):
    import aircraft as A
    lib.reset(); t = time.time()
    root, P = A.build(kind)
    solid = [o for o in [P['body'], P['wing'], P['hood']] + P['hero'] + P['bays'] + P['gears'] + P['props'] + P['stores'] if o]
    still = [o for o in [P['body'], P['wing'], P['hood']] + P['hero'] + P['bays'] if o]
    if TEX:
        import texbake; texbake.keep_base(solid)
    lib.ao(still + P['gears'], [P['body'], P['wing']] + P['hero'] + P['gears'] + P['bays'], dist=1.4, rays=20, strength=0.7)
    lo = A.lod(kind, root, [P['body'], P['glass'], P['wing'], P['hood']] + P['props'] + P['gears'] + P['bays'], A.TYPES[kind].get('far', 2600) / max(1, sum(lib.tris(o) for o in solid)))
    if TEX:
        from planepaint import air_painter
        lib.finish([lo], uv=1.5); hide = [lo, P['glass']]
        # what stands apart in flight (wheels, propellers, bombs) is baked with nothing near it; small things get less of the sheet
        scales = {o.name: 0.6 for o in P['props'] + P['gears'] + P['stores']}; size = int(TEX * SHARE.get(kind, 0.5))
        texbake.bake(kind, solid, size, os.path.join(out, 'tex'), hide=hide, scales=scales, edge_r=0.014, ao_near=0.07, ao_far=1.0, painter=air_painter(A.TYPES[kind], A.SCHEMES[A.TYPES[kind]['scheme']]), strength=1.0,
                     keep=('z_glass', 'z_canopy'), island_fn=A.island_scale(kind), apart=P['gears'] + P['stores'],
                     crew=['z_' + n for n in ('skin', 'lens', 'cloth', 'vest', 'web', 'leather', 'rubber')], aboard=[P['body']])
        for o in [P['glass']] + solid: A.glaze(o)
    else:
        for o in [P['glass']] + solid: A.plain(o)
        lib.finish([o for o in bpy.context.scene.objects if o.type == 'MESH'], uv=1.5)
    lib.export([root], os.path.join(out, 'air_' + kind + '.glb'))
    print('built', kind, lib.stats([root]), 'body', lib.tris(P['body']), '%.1fs' % (time.time() - t), flush=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    what = sys.argv[2:] or ['all']
    kinds = ['fighter', 'raider', 'bomber', 'torpedo', 'dive', 'jet', 'ejet', 'heron']
    for w in what:
        if w in kinds or w in ('all', 'aircraft'):
            for k in (kinds if w in ('all', 'aircraft') else [w]):
                aircraft(k, out)
        if w in ('ships', 'all'):
            import ships; ships.build_all(out, TEX, os.path.join(out, 'tex'))
        if w in ('tanker', 'all'):
            import ships; ships.build_all(out, TEX, os.path.join(out, 'tex'), kinds=('tanker',))
        if w in ('ground', 'all'):
            import ground; ground.build_all(out, TEX, os.path.join(out, 'tex'))
